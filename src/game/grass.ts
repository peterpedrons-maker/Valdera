import * as THREE from "three";
import { animeMaterial } from "./materials";
import { campoAlto } from "./campo";
import { CELL, floraAtlas } from "./flora";
import type { Biome, RoadKind } from "../sim/data/vale";

// Grama de verdade em volta da câmera: milhares de touceiras que "andam" com o jogador. Cada
// instância mora numa célula fixa de um quadrado de L metros que se repete; o shader decide em
// que cópia do quadrado ela cai, lê no mapa se ali cresce grama (ou flor, e qual), pega a cor do
// próprio chão e dobra com o vento e quando o personagem passa por cima. A CPU não faz nada.

// o que a grama pergunta ao mapa
export interface GrassFns {
  limit(x: number, z: number): boolean; // fora do campo
  field(x: number, z: number): boolean; // plantação
  nearestRoad(x: number, z: number): { d: number; w: number; kind: RoadKind };
  waterAt(x: number, z: number): { inside: number };
  forest(x: number, z: number): number;
  biome(x: number, z: number): Biome;
  plaza(x: number, z: number): number;
  yard(x: number, z: number): number;
  flowersAt(x: number, z: number): { d: number; kind: number };
}
const L = 34;

// R = densidade de grama, G = densidade de flor, B = espécie (0..3), A = altura
export function* grassData(blocked: (x: number, z: number) => number, pe: (x: number, z: number) => number, F: GrassFns, ox: number, oz: number, R: number): Generator<void, THREE.DataTexture> {
  const S = R * 2;
  const d = new Uint8Array(S * S * 4);
  for (let j = 0; j < S; j++, j % 24 || (yield))
    for (let i = 0; i < S; i++) {
      const x = ox + i - R + 0.5, z = oz + j - R + 0.5;
      const o = (j * S + i) * 4;
      if (F.limit(x, z) || F.field(x, z)) continue;
      const rd = F.nearestRoad(x, z);
      const w = F.waterAt(x, z);
      const f = F.forest(x, z), b = F.biome(x, z);
      let g = Math.min(1, Math.max(0, (rd.d - rd.w + 0.1) / 1.1)) * Math.min(1, Math.max(0, (-w.inside - 1.25) / 0.9));
      g *= Math.max(0, 1 - F.plaza(x, z) * 5) * (1 - blocked(x, z));
      // capim só onde o chão é capim: nada em terreiro, pouco no folhiço
      // no pé de árvore, pedra, cerca e muro ninguém passa a foice: o mato cresce e a peça assenta no chão
      const alto = campoAlto(x, z) * (1 - f * 0.7), junto = Math.min(1, pe(x, z) * 1.5), terreiro = Math.max(0, 1 - F.yard(x, z) * 3.2);
      const dens = g * terreiro * Math.min(1, (0.66 + alto * 0.34) * (1 - f * 0.6) * (1 - b.autumn * 0.55) + junto * 0.45) * (1 - b.waste * 0.75);
      const fl = F.flowersAt(x, z), mata = Math.min(1, f * 1.6) * (1 - b.waste) * g * terreiro;
      d[o] = dens * 255;
      // debaixo da mata, no lugar da flor, samambaia e folha larga (espécie 4)
      const flor = g * Math.max(0, 1 - F.yard(x, z) * 4) * fl.d * (1 - Math.min(1, f * 2)) * (1 - b.waste);
      d[o + 1] = Math.max(flor, mata * (0.26 + 0.2 * campoAlto(x + 40, z))) * 255;
      d[o + 2] = (flor >= mata * 0.26 ? fl.kind : 4) * 32 + 16;
      // e na beira da estrada fica uma franja, que ninguém pisa e ninguém corta
      const franja = Math.max(0, 1 - Math.abs(rd.d - rd.w - 1.1) / 0.8) * 0.42 * (0.4 + 0.6 * campoAlto(x * 1.7 + 60, z * 1.7));
      d[o + 3] = Math.min(1, 0.05 + alto * 0.85 + franja + junto * 0.42 + b.lush * 0.12) * 255;
    }
  const t = new THREE.DataTexture(d, S, S);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

export interface Grass {
  mesh: THREE.Mesh;
  update(focus: THREE.Vector3, player: THREE.Vector3): void;
  setDensity(k: number): void; // 0..1
}

export function buildGrass(data: THREE.DataTexture, baseMap: THREE.Texture, perM2: number, ox: number, oz: number, R: number): Grass {
  // touceira: 2 cartões cruzados com 2 segmentos (dobra com o vento)
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let c = 0; c < 2; c++) {
    const a = c * 1.45, cx = Math.cos(a), sz = Math.sin(a);
    const b = pos.length / 3;
    for (let r = 0; r <= 2; r++) for (const s of [-1, 1]) {
      pos.push(cx * s * 0.5, r / 2, sz * s * 0.5);
      uv.push((s + 1) / 2, r / 2);
    }
    for (let r = 0; r < 2; r++) idx.push(b + r * 2, b + r * 2 + 1, b + r * 2 + 2, b + r * 2 + 1, b + r * 2 + 3, b + r * 2 + 2);
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(pos.map(() => 1), 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  // grade embaralhada: uma touceira por célula, deslocada ao acaso (cobre sem falhas nem fileiras)
  const n = Math.round(L * Math.sqrt(perM2)), step = L / n;
  const inst = new Float32Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    inst[i * 4] = ((i % n) + Math.random()) * step;
    inst[i * 4 + 1] = (Math.floor(i / n) + Math.random()) * step;
    inst[i * 4 + 2] = Math.random();
    inst[i * 4 + 3] = Math.random();
  }
  // embaralha as instâncias: desenhar só uma parte (qualidade menor) rareia por igual
  for (let i = n * n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    for (let k = 0; k < 4; k++) [inst[i * 4 + k], inst[j * 4 + k]] = [inst[j * 4 + k], inst[i * 4 + k]];
  }
  geo.setAttribute("inst", new THREE.InstancedBufferAttribute(inst, 4));
  geo.instanceCount = n * n;

  const uni = { uFocus: { value: new THREE.Vector2() }, uPlayer: { value: new THREE.Vector3() }, tData: { value: data }, tBase: { value: baseMap }, uMapa: { value: new THREE.Vector3(ox, oz, R) } };
  const mat = animeMaterial({ vertexColors: true, leaf: true });
  mat.map = floraAtlas();
  mat.alphaTest = 0.4;
  mat.alphaToCoverage = true;
  mat.defines = { ...mat.defines, GRASS: "" };
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    prev.call(mat, sh, r);
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = "attribute vec4 inst;\nuniform vec2 uFocus;\nuniform vec3 uPlayer;\nuniform sampler2D tData;\nuniform sampler2D tBase;\nuniform vec3 uMapa;\n" + sh.vertexShader
      .replace("#include <beginnormal_vertex>", /* glsl */ `
        vec2 gw = inst.xy + ${L.toFixed(1)} * floor((uFocus - inst.xy) / ${L.toFixed(1)} + 0.5);
        vec3 objectNormal = normalize(terrainNormal(gw) + vec3(0.0, 0.6, 0.0));`)
      .replace("#include <begin_vertex>", /* glsl */ `#include <begin_vertex>
        {
          vec2 muv = (gw - uMapa.xy + uMapa.z) / (uMapa.z * 2.0);
          vec4 gd = textureLod(tData, muv, 0.0);
          vec3 gc = textureLod(tBase, muv, 1.6).rgb;
          float esp = floor(gd.b * 8.0); // espécie: texel do meio, sem misturar com o vizinho
          esp = floor(texelFetch(tData, ivec2(muv * vec2(textureSize(tData, 0))), 0).b * 8.0);
          float dist = length(gw - uFocus);
          float r1 = inst.z, r2 = inst.w, r3 = fract(r1 * 57.3 + r2 * 13.7);
          bool fl = r2 < gd.g * 0.5;
          float keep = ((gd.r > 0.35 && r1 < gd.r * (0.3 + 0.55 * gd.a * gd.a)) || fl) ? 1.0 : 0.0; // poucas e largas: o chão pintado aparece entre elas
          keep *= 1.0 - smoothstep(${(L * 0.36).toFixed(1)}, ${(L * 0.5).toFixed(1)}, dist);
          // gramado rente, mancha alta: a altura vem do mapa, e no alto entra o capim de espiga
          bool mato = fl && esp > 3.5;
          float r4 = fract(r1 * 91.7 + r2 * 33.1), hgt = (0.19 + 0.2 * gd.a + 0.52 * gd.a * gd.a) * (0.72 + 0.56 * r3) * keep;
          bool tall = !fl && r3 > 1.02 - 0.42 * gd.a * gd.a, larga = !fl && !tall && r4 > 0.985;
          if (fl) hgt = (mato ? 0.32 + 0.3 * r3 : 0.5 + 0.44 * r3 * r3 + 0.1 * r4) * keep;
          if (tall) hgt *= 1.22;
          if (larga) hgt = (0.2 + 0.12 * r1) * keep;
          // longe do meio encolhe por inteiro: só na altura, a flor virava um risco deitado
          float wid = (mato ? 0.85 + 0.5 * r4 : fl ? 0.56 + 0.36 * r4 : tall ? 0.85 : larga ? 0.62 : 0.6 + 0.66 * r1 + 0.3 * gd.a) * keep;
          // de lado pra câmera fixa: a touceira sempre mostra a folha, nunca a quina
          float ang = 0.3 + fract(r1 * 40.0) * 0.4;
          float ca = cos(ang), sa = sin(ang), v = position.y;
          vec3 q = vec3((position.x + position.z) * ca, 0.0, (position.x - position.z) * sa) * wid;
          // flor: dois cartões de frente pra câmera, um atrás do outro, deitados um pouco pro norte
          bool tras = abs(position.z) > 0.001;
          if (fl) q = vec3((position.x + position.z) * wid * (tras ? 0.8 : 1.0) + (tras ? (r4 - 0.5) * 0.7 : 0.0), 0.0, (tras ? -0.12 - 0.2 * r1 : 0.0) - v * hgt * 0.45);
          // vento em rajadas que atravessam o campo + tremidinha de cada touceira
          float gust = sin(gw.x * 0.13 + gw.y * 0.09 - uTime * 1.5) * 0.5 + 0.5;
          vec2 bend = vec2(0.16 + 0.34 * gust, 0.08 + 0.1 * gust) * (0.6 + 0.4 * sin(uTime * 3.1 + r1 * 30.0));
          // abre passagem em volta do personagem
          vec2 dp = gw - uPlayer.xz;
          float pd = length(dp), push = (1.0 - smoothstep(0.25, 1.05, pd)) * (1.0 - smoothstep(0.3, 1.0, uPlayer.y));
          bend += dp / max(pd, 0.05) * push * 1.5;
          float vy = v * (1.0 - push * 0.55);
          q.xz += bend * v * v * hgt;
          q.y = vy * hgt - (fl ? 0.17 * step(0.05, keep) : 0.05);
          transformed = vec3(gw.x + q.x, q.y, gw.y + q.z);
          float cell = tall ? ${CELL.tall}.0 : larga ? ${CELL.broad}.0 : ${CELL.grass}.0;
          // uma flor em cada nove é de outra espécie: canteiro de verdade nunca é de uma só
          if (fl) cell = mato ? (r4 > 0.3 ? ${CELL.broad}.0 : ${CELL.tall}.0) : fract(r4 * 7.7) > 0.89 ? ${CELL.daisy}.0 : ${CELL.daisy}.0 + min(esp, 3.0);
          float vira = fract(r1 * 17.3 + (tras ? 0.5 : 0.0)) > 0.5 ? 1.0 - uv.x : uv.x; // espelhada ao acaso
          vMapUv = vec2((mod(cell, 4.0) + 0.006 + vira * 0.988) / 4.0, (floor(cell / 4.0) + 0.994 - uv.y * 0.954) / 4.0);
          // base da cor do chão (some a emenda), ponta mais clara e quente
          vec3 tip = gc * mix(vec3(1.9, 1.95, 1.4), vec3(2.75, 2.5, 1.45), gd.a * gd.a) + vec3(0.012, 0.014, 0.0);
          vColor = fl && !mato ? mix(gc * 1.8, vec3(1.0), smoothstep(0.1, 0.6, v)) : mato || larga ? mix(gc * 1.05, gc * vec3(2.0, 2.15, 1.5) + vec3(0.0, 0.012, 0.0), v) * (0.86 + 0.28 * r3) : mix(gc * mix(1.12, 0.82, gd.a), tip, mix(v * v, v * sqrt(v), gd.a)) * (0.9 + 0.2 * r3);
          vColor *= nuvem(gw);
        }`);
  };
  mat.customProgramCacheKey = () => "anime-grass-2";
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  return {
    mesh,
    setDensity(k) {
      geo.instanceCount = Math.round(n * n * k);
    },
    update(focus, player) {
      uni.uFocus.value.set(focus.x, focus.z);
      uni.uPlayer.value.copy(player);
    },
  };
}

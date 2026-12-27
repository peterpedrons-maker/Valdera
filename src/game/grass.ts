import * as THREE from "three";
import { animeMaterial } from "./materials";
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
export function* grassData(blocked: (x: number, z: number) => number, F: GrassFns, ox: number, oz: number, R: number): Generator<void, THREE.DataTexture> {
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
      const patch = Math.sin(x * 0.19 + Math.sin(z * 0.13) * 2) * Math.sin(z * 0.17 + Math.sin(x * 0.11) * 2) * 0.5 + 0.5;
      // capim só onde o chão é capim: nada em terreiro, pouco no folhiço
      const dens = g * Math.max(0, 1 - F.yard(x, z) * 3.2) * (0.72 + patch * 0.28) * (1 - f * 0.7) * (1 - b.autumn * 0.6) * (1 - b.waste * 0.75);
      const fl = F.flowersAt(x, z);
      d[o] = dens * 255;
      d[o + 1] = g * Math.max(0, 1 - F.yard(x, z) * 4) * fl.d * (1 - Math.min(1, f * 2)) * (1 - b.waste) * 255;
      d[o + 2] = fl.kind * 64 + 32;
      d[o + 3] = Math.min(1, 0.4 + patch * 0.3 + b.lush * 0.22 + b.dry * 0.18 - f * 0.12) * 255;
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
          float dist = length(gw - uFocus);
          float r1 = inst.z, r2 = inst.w, r3 = fract(r1 * 57.3 + r2 * 13.7);
          bool fl = r2 < gd.g * 0.5;
          float keep = ((gd.r > 0.35 && r1 < gd.r * 0.42) || fl) ? 1.0 : 0.0; // poucas e largas: o chão pintado aparece entre elas
          keep *= 1.0 - smoothstep(${(L * 0.36).toFixed(1)}, ${(L * 0.5).toFixed(1)}, dist);
          float hgt = (0.34 + 0.22 * gd.a) * (0.7 + 0.6 * r3) * keep;
          bool tall = !fl && r3 > 0.93;
          if (fl) hgt = (0.74 + 0.2 * r3) * keep;
          if (tall) hgt *= 1.7;
          float wid = (fl ? 0.8 : tall ? 0.7 : 0.62 + 0.8 * r1) * step(0.05, keep);
          // de lado pra câmera fixa: a touceira sempre mostra a folha, nunca a quina
          float ang = 0.3 + fract(r1 * 40.0) * 0.4;
          float ca = cos(ang), sa = sin(ang), v = position.y;
          vec3 q = vec3((position.x + position.z) * ca, 0.0, (position.x - position.z) * sa) * wid;
          // flor: dois cartões de frente pra câmera, um atrás do outro, deitados um pouco pro norte
          if (fl) q = vec3((position.x + position.z) * wid + (abs(position.z) > 0.001 ? 0.18 : 0.0), 0.0, (abs(position.z) > 0.001 ? -0.22 : 0.0) - v * hgt * 0.45);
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
          float cell = tall ? ${CELL.tall}.0 : ${CELL.grass}.0;
          if (fl) cell = ${CELL.daisy}.0 + floor(gd.b * 4.0);
          vMapUv = vec2((mod(cell, 4.0) + 0.006 + uv.x * 0.988) / 4.0, (floor(cell / 4.0) + 0.994 - uv.y * 0.988) / 4.0);
          // base da cor do chão (some a emenda), ponta mais clara e quente
          vec3 tip = gc * vec3(2.25, 2.1, 1.45) + vec3(0.012, 0.014, 0.0);
          vColor = fl ? mix(gc * 1.8, vec3(1.0), smoothstep(0.1, 0.6, v)) : mix(gc * 1.25, tip, v * v) * (0.92 + 0.16 * r3);
        }`);
  };
  mat.customProgramCacheKey = () => "anime-grass-1";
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

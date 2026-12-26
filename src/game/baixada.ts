import { fora } from "../sim/data/contornos";
import * as THREE from "three";
import { animeMaterial } from "./materials";
import { logGeo, mushroomGeo, rng, stumpGeo, tom } from "./props";
import { CELL, boulder, bush, deadTree, floraAtlas, oak, rockCluster, rosette, standing, willow } from "./flora";
import { DRAW, PINCEL, Plants, Solo, cercaViva, desenhaMini, instanced, mtx, novaLista, variants } from "./mapa";
import { buildCliffs } from "./cliffs";
import { buildMarcosBaixada } from "./baixada-marcos";
import { flameMesh } from "./flame";
import { RELEVO_GLSL } from "./relevo";
import { solidTiles } from "./solid";
import { ObstacleGrid, type Obstacle } from "../sim/collision";
import { terrainH } from "../sim/terrain";
import { BAIXADA_ZONES, BARRANCOS_B, BHALF, BZ, CHEGADA_B, LAGOA, LIMPO_B, bioma, caminho, flores, lagoa, lajes, mata, naRoca, noCaminho, salgueiro, terreiro } from "../sim/data/baixada";
import { passagem } from "../sim/data/passagens";
import type { Torch, WorldBuild } from "./world";

// Baixada dos Corvos: monta o desenho do quarto mapa (traçado em sim/data/baixada.ts, construções em baixada-marcos.ts).
// Paleta própria: capim cor de palha, terra preta, árvore sem folha, névoa baixa. A cor viva fica pra abóbora e pano.
const tmp = new THREE.Vector3();

// névoa rasteira: manchas largas e claras deitadas pouco acima do chão, que deslizam devagar
export function nevoa(g: THREE.Group, r: () => number, half: number, cz: number, grossa: (x: number, lz: number) => number, cor: string) {
  const N = 260, geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1, 8, 8).rotateX(-Math.PI / 2); // dividida pra deitar em cima do relevo
  geo.index = q.index;
  geo.setAttribute("position", q.attributes.position);
  geo.setAttribute("uv", q.attributes.uv);
  const at = new Float32Array(N * 4), sd = new Float32Array(N);
  let n = 0;
  for (let i = 0; i < 4000 && n < N; i++) {
    const x = (r() - 0.5) * half * 1.9, lz = (r() - 0.5) * half * 1.9, z = lz + cz, s = 9 + r() * 9;
    if (r() > grossa(x, lz)) continue;
    at.set([x, 0.4 + r() * 0.5, z, s], n * 4), (sd[n++] = r());
  }
  geo.instanceCount = n;
  geo.setAttribute("at", new THREE.InstancedBufferAttribute(at, 4));
  geo.setAttribute("sd", new THREE.InstancedBufferAttribute(sd, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, cor: { value: new THREE.Color(cor) } },
    vertexShader: RELEVO_GLSL + "attribute vec4 at; attribute float sd; uniform float t; varying vec2 u; varying float s; void main(){ u = uv - 0.5; s = sd; vec3 p = position * at.w; p.xz += at.xz + vec2(sin(t * 0.05 + sd * 40.0) * 3.0 + t * 0.0, cos(t * 0.043 + sd * 27.0) * 2.0); p.y = terrainH(p.xz) + at.y; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }",
    fragmentShader: "uniform float t; uniform vec3 cor; varying vec2 u; varying float s; void main(){ float a = atan(u.y, u.x), d = length(u) * 2.0 * (1.0 + 0.13 * sin(a * 3.0 + s * 20.0) + 0.09 * sin(a * 5.0 - s * 33.0)); float k = smoothstep(1.0, 0.15, d) * (0.105 + 0.04 * sin(t * 0.2 + s * 30.0)); gl_FragColor = vec4(cor, k); }",
  });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  m.renderOrder = 6;
  m.userData.soft = true;
  g.add(m);
  return mat;
}

export function buildBaixada(scene: THREE.Object3D): WorldBuild {
  const rnd = rng(83), g = new THREE.Group();
  scene.add(g);
  const grid = new ObstacleGrid(), block = (x: number, z: number, r: number) => grid.add({ x, z, r });
  const mat = animeMaterial({ vertexColors: true }), lista = novaLista();
  const solo = new Solo(0, BZ, BHALF), { shade, ao, bare } = solo;
  const torches: Torch[] = [], solids: Obstacle[] = [], lamps: [number, number, number][] = [], smokes: [number, number, number][] = [];

  buildCliffs({ g, mat, block, bare, shade }, BARRANCOS_B, "#5e5a3e");
  const leafMat = animeMaterial({ vertexColors: true, leaf: true });
  leafMat.map = floraAtlas();
  leafMat.alphaTest = 0.45;
  leafMat.alphaToCoverage = true;
  buildMarcosBaixada({
    g, mat, leaf: leafMat, shade, bare, glow: [], mist: [], lamps, smokes,
    block(x, z, r) {
      block(x, z, r);
      if (r >= 0.95) solids.push({ x, z, r });
    },
    flame(p, size, power) {
      const flame = flameMesh(), light = new THREE.PointLight("#ff9a40", power, 10, 1.6);
      flame.position.set(...p);
      flame.userData.s = size;
      light.position.set(p[0], p[1] + 0.8, p[2]);
      g.add(flame, light);
      const t: Torch = { power, light, flame, pos: flame.position.clone(), seed: p[0] };
      torches.push(t);
      return t;
    },
  });
  // tudo que é sólido no desenho vira parede
  for (const [x, z] of solidTiles(g)) if (!passagem(x, z) && grid.free(x, z, 0.27)) block(x, z, 0.45);

  // ------------------------------------------------------------------ plantas
  const low = new Plants({
    palha: () => ({ wood: null, leaves: standing(CELL.tall, 1.0, 0.95, 3, "#6e6238", "#d0c088", 3) }),
    palha2: () => ({ wood: null, leaves: standing(CELL.tall, 0.9, 0.7, 3, "#5e5a3a", "#aaa274", 5) }),
    junco: () => ({ wood: null, leaves: standing(CELL.tall, 0.7, 1.45, 3, "#6a5636", "#c4a870", 8) }),
    fernDry: () => ({ wood: null, leaves: rosette(6, CELL.fern, "dry", 8, 0.56, 0.5, 1.3) }),
    bushDry: () => ({ wood: null, leaves: bush(7, "dry", null) }),
    bushRed: () => ({ wood: null, leaves: bush(4, "dry", "#a83a2a") }),
  });
  const quieto = (x: number, lz: number, k = 1) => LIMPO_B.some(([cx, cz, r]) => Math.hypot(x - cx, lz - cz) < r * k);
  const spot = (x: number, z: number) => BAIXADA_ZONES.some((q) => q.spot && Math.hypot(x - q.x, z - q.z) < q.radius * 0.9);
  const clear = (x: number, z: number, pad: number) => !noCaminho(x, z, pad) && terreiro(x, z) < 0.12 && !naRoca(x, z) && Math.hypot(x - CHEGADA_B[0], z - CHEGADA_B[1]) > 5;

  const trees = new Plants({
    car1: () => oak(31, "dry"), car2: () => oak(32, "orange"), car3: () => oak(33, "red"),
    sal1: () => willow(3), sal2: () => willow(4),
  });
  const deads: THREE.Matrix4[] = [], stumps: THREE.Matrix4[] = [], logs: THREE.Matrix4[] = [], shrooms: THREE.Matrix4[] = [], treeAt: { x: number; z: number; s: number }[] = [];
  for (let i = 0; i < 14000; i++) {
    const x = Math.round((rnd() - 0.5) * (BHALF * 2 + 22)), lz = Math.round((rnd() - 0.5) * (BHALF * 2 + 22)), z = lz + BZ;
    const f = mata(x, z), sal = salgueiro(x, z);
    if (sal && rnd() < sal && !noCaminho(x, z, 1.4) && grid.free(x, z, 0.5, 2.4)) {
      const s = 1.25 + rnd() * 0.35;
      trees.add(rnd() < 0.5 ? "sal1" : "sal2", mtx(x, -0.05, z, s, rnd() * 6.28)), block(x, z, 0.45), shade(x, z, 1.7 * s, 0.66), bare(x, z, 0.8);
      continue;
    }
    if (rnd() > (spot(x, z) ? 0 : f < 0.3 ? 0 : f * 0.6) || quieto(x, lz) || !clear(x, z, 2)) continue;
    // aqui as folhas foram embora primeiro: duas árvores nuas pra cada uma vestida
    const b = bioma(x, z), borda = fora("baixada", x, lz) > -4, q = rnd();
    if (q < (b.autumn > 0.4 ? 0.45 : borda ? 0.4 : 0.72)) {
      const s = 1.3 + rnd() * 0.8;
      if (!grid.free(x, z, 0.5, 2.1)) continue;
      deads.push(mtx(x, -0.05, z, s, rnd() * 6.28)), block(x, z, 0.24 * s), shade(x, z, 1.5, 0.55), bare(x, z, 0.5);
      treeAt.push({ x, z, s });
      continue;
    }
    const s = 1.05 + rnd() * 0.55;
    if (!grid.free(x, z, 0.4, 1.15 * s)) continue;
    trees.add(b.autumn > 0.4 ? (rnd() < 0.5 ? "car3" : "car2") : rnd() < 0.75 ? "car1" : "car2", mtx(x, -0.05, z, s, rnd() * 6.28, s * (0.95 + rnd() * 0.2)));
    block(x, z, 0.36), shade(x, z, 1.5 * s, 0.68), shade(x, z, 1.15, 0.7), bare(x, z, 0.61);
    treeAt.push({ x, z, s });
  }
  trees.build(g, mat, leafMat, true, DRAW.big, 22);
  for (let k = 0; k < 3; k++) { const l = deads.filter((_, i) => i % 3 === k); if (l.length) g.add(instanced(deadTree(k + 1), mat, l)); }

  // ------------------------------------------------------------------ pedra: rola da encosta e foi tirada das roças pra fazer divisa
  const rocks = variants(rockCluster, [3, 4, 5, 6, 7, 8]), barro = variants((s) => boulder(s, 2, "#6a5a48", "#94806a", null, 0.45), [6, 9, 12]);
  const slope = (x: number, z: number) => Math.hypot(terrainH(x + 1, z) - terrainH(x - 1, z), terrainH(x, z + 1) - terrainH(x, z - 1)) / 2;
  for (let i = 0; i < 3600; i++) {
    const x = Math.round((rnd() - 0.5) * BHALF * 2.05), lz = Math.round((rnd() - 0.5) * BHALF * 2.05), z = lz + BZ, w = lagoa(x, z);
    if (rnd() > 0.018 + Math.max(0, slope(x, z) - 0.1) * 2.2 + mata(x, z) * 0.05 || quieto(x, lz) || !clear(x, z, 1.5)) continue;
    const s = rnd() < 0.05 ? 1.8 + rnd() * 1.1 : 0.45 + rnd() * 0.4;
    if ((s > 1 && spot(x, z)) || !grid.free(x, z, 0.7 * s, 0.8)) continue;
    (w > 0.3 ? barro : rocks).add(mtx(x, -0.08, z, s, rnd() * 6.28), rnd());
    block(x, z, Math.max(0.35, 0.68 * s)), shade(x, z, 1.5 * s, 0.75), bare(x, z, 0.7 * s);
  }
  // onde a mata da beirada deixou vão, pedra e moita fecham
  cercaViva("baixada", BZ, rnd, (x, z) => grid.free(x, z, 0.27), (x, z, pedra, s) => {
    if (pedra) rocks.add(mtx(x, -0.08, z, s, rnd() * 6.28), rnd());
    else low.add(["bushDry", "bushDry", "bushRed"][Math.floor(rnd() * 3)], mtx(x, -0.05, z, s * 1.05, rnd() * 6.28));
    block(x, z, 0.45), shade(x, z, 1.3 * s, 0.65), bare(x, z, 0.6);
  });
  rocks.build(g, mat), barro.build(g, mat, true, DRAW.mid);

  // ------------------------------------------------------------------ rasteiras
  const under = (x: number, z: number) => {
    if (!clear(x, z, 0.9) || quieto(x, z - BZ, 0.7) || lagoa(x, z) > 0.4) return;
    const q = rnd(), s = 0.8 + rnd() * 0.55, m = mtx(x, -0.05, z, s, rnd() * 6.28);
    const thick = (kind: string) => {
      const X = Math.round(x), Z = Math.round(z);
      if (spot(X, Z) || !clear(X, Z, 1.2) || !grid.free(X, Z, 0.4, 0.15)) return low.add("palha2", m);
      low.add(kind, mtx(X, -0.05, Z, s, rnd() * 6.28)), block(X, Z, 0.4), shade(X, Z, 1.1 * s, 0.6), bare(X, Z, 0.5 * s);
    };
    if (mata(x, z) > 0.35) return q < 0.42 ? low.add("fernDry", m) : q < 0.54 ? thick("bushDry") : q < 0.64 ? void shrooms.push(m) : low.add("palha2", m);
    if (q < 0.52) low.add("palha", m);
    else if (q < 0.93) low.add("palha2", m);
    else thick(q < 0.965 ? "bushDry" : "bushRed");
  };
  for (const t of treeAt) {
    for (let k = 0, n = 1 + Math.floor(rnd() * 3); k < n; k++) {
      const a = rnd() * 6.28, d = 0.45 * t.s + rnd() * 2.4;
      under(t.x + Math.cos(a) * d, t.z + Math.sin(a) * d);
    }
    if (rnd() < 0.08) {
      const a = rnd() * 6.28, x = Math.round(t.x + Math.cos(a) * 2.4), z = Math.round(t.z + Math.sin(a) * 2.4);
      if (!clear(x, z, 1.2) || quieto(x, z - BZ) || !grid.free(x, z, 0.5, 0.4)) continue;
      const st = rnd() < 0.4;
      (st ? stumps : logs).push(mtx(x, -0.05, z, 0.9 + rnd() * 0.5, rnd() * 6.28)), block(x, z, st ? 0.35 : 0.5), shade(x, z, 1.3, 0.6);
    }
  }
  for (let i = 0; i < 4400; i++) {
    const x = (rnd() - 0.5) * BHALF * 1.98, z = (rnd() - 0.5) * BHALF * 1.98 + BZ;
    if (mata(x, z) > 0.3 || rnd() > 0.42 || Math.sin(x * 0.11 + 2) * Math.sin(z * 0.09 + 1) < -0.15 || !grid.free(x, z, 0.4, 0.3)) continue;
    for (let k = 0, n = 1 + rnd() * 3; k < n; k++) under(x + (rnd() - 0.5) * 2.4, z + (rnd() - 0.5) * 2.4);
  }
  // junco seco na margem da lagoa: marca onde a água chegava
  for (let i = 0; i < 190; i++) {
    const a = rnd() * 6.28, d = 11.6 + rnd() * 2.6, x = LAGOA[0] + Math.cos(a) * d, z = BZ + LAGOA[1] + (Math.sin(a) * d) / 1.15;
    if (!noCaminho(x, z, 0.5) && grid.free(x, z, 0.3, 0.2)) low.add("junco", mtx(x, -0.05, z, 0.8 + rnd() * 0.5, rnd() * 6.28));
  }
  if (stumps.length) g.add(instanced(stumpGeo(1), mat, stumps, true, DRAW.mid));
  if (logs.length) g.add(instanced(logGeo(2), mat, logs, true, DRAW.mid));
  if (shrooms.length) g.add(instanced(mushroomGeo(5), mat, shrooms, false, DRAW.small));
  low.build(g, mat, leafMat, false, DRAW.mid);
  // mais grossa onde é baixo: lagoa, covas, vala, roça. Nenhuma na porteira, onde tem fogo aceso
  const nev = nevoa(g, rnd, BHALF, BZ, (x, lz) => {
    const z = lz + BZ;
    return Math.hypot(x + 92, lz - 66) < 24 ? -1 : 0.18 + lagoa(x, z) * 0.8 + mata(x, z) * 0.3 + (naRoca(x, z) ? 0.35 : 0) + Math.max(0, 1 - Math.hypot(x + 56, lz + 82) / 20) * 0.8 + Math.max(0, 1 - Math.hypot(x - 66, lz + 60) / 22) * 0.6 + Math.max(0, 1 - Math.hypot(x - 88, lz - 4) / 17) * 0.6;
  }, "#c8ccd0");

  // ------------------------------------------------------------------ chão, grama e minimapa
  const zero = () => 0, nada = () => false;
  const { ground, grass } = solo.fecha(
    g,
    { nearestRoad: caminho, water: () => ({ depth: 0, bank: 0 }), inWheat: naRoca, forest: mata, plaza: zero, paved: lajes, yard: terreiro, biome: bioma, ao, tons: { grass: tom("#948550"), shade: tom("#746a40"), dry: tom("#b09c60"), forest: tom("#4c4a34"), olive: tom("#7c6e40"), moss: tom("#56583a"), waste: tom("#6e5e48") } },
    { limit: nada, field: (x, z) => naRoca(x, z) || lagoa(x, z) > 0.45, nearestRoad: caminho, waterAt: () => ({ inside: -99 }), forest: mata, biome: bioma, plaza: zero, yard: (x, z) => Math.max(terreiro(x, z), lajes(x, z)), flowersAt: flores },
    { x: CHEGADA_B[0], z: CHEGADA_B[1] },
    -0.6, 146,
  );
  const { canvas: minimap, ctx } = desenhaMini(0, BZ, BHALF, (x, z) => {
    if (noCaminho(x, z, 0.5)) return caminho(x, z).kind === "road" ? [186, 170, 138] : [152, 128, 94];
    if (naRoca(x, z)) return Math.floor(z) % 3 ? [84, 64, 46] : [104, 82, 58];
    const l = lagoa(x, z);
    if (l > 0.4) return [136, 118, 94];
    if (lajes(x, z) > 0.4) return [158, 150, 136];
    if (terreiro(x, z) > 0.25) return [128, 110, 82];
    const f = mata(x, z), w = bioma(x, z), p = BARRANCOS_B.some((q) => Math.hypot((x - q.x) / q.rx, (z - q.z) / q.rz) < 0.92) ? 12 : 0;
    return [Math.round(118 - f * 48 + w.autumn * 24 + p), Math.round(110 - f * 44 - w.autumn * 10 + p), Math.round(72 - f * 28 + p)];
  });
  const casa = (x: number, lz: number, w: number, d: number, c = "#4e3e34") => { ctx.fillStyle = c; ctx.fillRect(x - w / 2 + BHALF, lz - d / 2 + BHALF, w, d); };
  for (const [x, z, w, d] of [[-14, 25, 7, 5], [16, 25, 7, 5], [24, 14, 5, 7], [-20, 3, 5, 7], [23, -7, 6, 5], [24, 62, 6, 5], [36, 65, 7, 5], [50, 60, 6, 5], [50, 43, 6, 5], [35, 38, 7, 5]]) casa(x, z, w, d);
  casa(-18, -53, 9, 15, "#5a5a68"), casa(97, 73, 6, 6, "#6a5a48"), casa(-98, 73, 7, 5, "#8a6a3a");
  ctx.strokeStyle = "#4a4650", ctx.lineWidth = 1.5, ctx.strokeRect(49 + BHALF, -74 + BHALF, 34, 28);

  let t = 0, tick = 0, drawK = 1;
  return {
    torches, grid, solids, spinners: [], mist: [], lamps, smokes, minimap,
    setQuality(grassK, dk) {
      grass.setDensity(grassK);
      drawK = dk;
    },
    larga: () => ground.larga(0, 0, -1),
    update(dt, focus, cam, player) {
      if ((tick = (tick + 1) % 6) === 0) for (const c of lista) c.mesh.visible = Math.hypot(c.x - cam.x, c.z - cam.z) < c.r * drawK;
      t += dt;
      nev.uniforms.t.value = t;
      grass.update(tmp.copy(focus).lerp(player, 0.35), player);
      ground.update(focus.x, focus.z, t < 3 && !PINCEL.voo ? 40 : PINCEL.ms, 40);
    },
  };
}

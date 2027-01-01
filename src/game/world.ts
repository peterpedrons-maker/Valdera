import { naRua, varreLuzes } from "./ruas";
import * as THREE from "three";
import { animeMaterial } from "./materials";
import {
  type GroundFns, boatGeo, lampPostGeo, lilyGeo, logGeo, merge, mushroomGeo,
  box, piece, rng, scarecrowGeo, shrineGeo, stumpGeo,
} from "./props";
import { PORTAL_GRUPO } from "../sim/data/pedras";
import { PORTAO_TERRA } from "../sim/data/terreno";
import { CELL, birch, boulder, bush, deadTree, floraAtlas, oak, pine, rockCluster, rosette, standing, willow } from "./flora";
import { DRAW, PINCEL, Plants, Solo, cercaViva, corta, desenhaMini, instanced, mesh, mtx, novaLista, tudo, variants, entrega } from "./mapa";
import { terrainH } from "../sim/terrain";
import { ObstacleGrid, type Obstacle } from "../sim/collision";
import { buildWater } from "./water";
import { buildVillage, type Site } from "./village";
import { type CasaViva, fechaCasas, montaCasas, pintaCasas, reservaChao } from "./casas";
import { CASAS, casaEm, casasDe } from "../sim/data/casas";
import { buildCliffs } from "./cliffs";
import { solidTiles } from "./solid";
import { flameMesh } from "./flame";
import { ENTRANCE_LAMPS, entranceGeo } from "./cave";
import { CAVE_ENTRANCES } from "../sim/data/caves";
import { SURF } from "./surface";
import { C, doorAt, drum, pc, spire, windowAt } from "./kit";
import {
  BRIDGE, CAMP, CIDADE_Z, FARM, LAKE, NOVOS, PONTES, riverW, riverZ, LANDMARKS, MAP_HALF, MILL, NORTH_EXIT, PLAYER_START as START, SPAWN_ZONES, STONES, WALL_Z, WHEAT_FIELDS,
  PIER, SHALLOW, biome, fieldFence, flowersAt, forest, lakeR, inWheat, nearestRoad, onPier, onRoad, paved, plaza, roadX, water, yard, waterAt,
} from "../sim/data/vale";

// Vale do Trigal: 320 × 320 m (traçado em sim/data/vale.ts). Aqui só se constrói o desenho; as peças que
// todo mapa usa estão em mapa.ts.

export { SPAWN_ZONES, type Obstacle };
export const WORLD_HALF = MAP_HALF;
export const PLAYER_START = new THREE.Vector3(START.x, 0, START.z);

export interface Torch {
  power: number;
  light: THREE.PointLight;
  flame: THREE.Mesh;
  pos: THREE.Vector3;
  seed: number;
}

const tmpF = new THREE.Vector3();
// lugares sem árvore (construções e marcos): x, z, raio
const LM = LANDMARKS;
const QUIET: [number, number, number][] = [
  [STONES.x, STONES.z, 14], [STONES.x + 17, STONES.z - 9, 6], [CAMP.x, CAMP.z, 12], [FARM.x, FARM.z, 19], [MILL.x, MILL.z, 8],
  [LM.pen[0], LM.pen[1], 16], [LM.oak[0], LM.oak[1], 16], [LM.hut[0], LM.hut[1], 9], [LM.fall[0], LM.fall[1], 13], ...Object.values(NOVOS).map((q) => [q[0], q[1], 10] as [number, number, number]), [LM.tower[0], LM.tower[1], 9],
  [48, 118, 7], [57, 65, 5], [LM.bearCave[0], LM.bearCave[1], 10], [LM.wolfDen[0], LM.wolfDen[1], 8], [LM.statue[0], LM.statue[1], 9], [0, 146 + CIDADE_Z, 21], ...CAVE_ENTRANCES.map((e) => [e.x, e.z, 4] as [number, number, number]), ...CASAS.map((c) => [c.x, c.z, Math.hypot(c.W, c.D) / 2 + 3] as [number, number, number]),
];
// ------------------------------------------------------------------ construção do mundo
export interface WorldBuild {
  torches: Torch[];
  grid: ObstacleGrid;
  solids: Obstacle[]; // construções e marcos grandes (a câmera não entra neles)
  spinners: { obj: THREE.Object3D; speed: number }[];
  mist: [number, number, number][];
  lamps: [number, number, number][]; // janelas e lampiões acesos à noite
  smokes: [number, number, number][]; // chaminés
  casas?: CasaViva[]; // casas em que se entra
  fundo?(x: number, z: number): boolean; // água em que não dá pé
  setQuality(grassK: number, drawK: number): void;
  minimap: HTMLCanvasElement;
  larga(): void; // saiu do mapa: solta o chão pintado
  solta(): void; // mapa desmontado: solta também as texturas dele
  update(dt: number, focus: THREE.Vector3, cam: THREE.Vector3, player: THREE.Vector3): void;
}

export function buildWorld(scene: THREE.Object3D): WorldBuild {
  const rnd = rng(11);
  const g = new THREE.Group();
  scene.add(g);
  const grid = new ObstacleGrid();
  const block = (x: number, z: number, r: number) => grid.add({ x, z, r });
  const spinners: WorldBuild["spinners"] = [];
  const torches: Torch[] = [];
  const mat = animeMaterial({ vertexColors: true });

  const lista = novaLista();
  const solo = new Solo(0, 0, MAP_HALF), { shade, ao, bare } = solo;

  // ---- água: rio com correnteza e lago parado (shader próprio). Quem bloqueia a água funda é
  // sim/data/vale.ts (deepWater): só a beira se pisa.
  const waterMesh = buildWater();
  g.add(waterMesh.mesh);

  // ---- as pontes de madeira sobre o Rio Manso: a da estrada e a Pinguela
  for (const BRIDGE of PONTES) {
    const parts: THREE.BufferGeometry[] = [];
    const L = BRIDGE.halfLen, W = BRIDGE.halfW + 0.2;
    for (let t = -L; t <= L; t += 0.42)
      parts.push(piece(box(W * 2, 0.12, 0.38), "#7a5634", { p: [0, 0.03 + (1 - (t / L) ** 2) * 0.25, t], top: "#94704a", seed: Math.round(t * 10) + 50, vary: 0.14 }));
    for (const sx of [-1, 1]) {
      for (let t = -L; t <= L + 0.01; t += L / 3) parts.push(piece(box(0.16, 1.1, 0.16), "#5e4129", { p: [sx * W, 0.5 + (1 - (t / L) ** 2) * 0.25, t], top: "#7a5636" }));
      parts.push(piece(box(0.1, 0.1, L * 2), "#6a4a2e", { p: [sx * W, 1.13, 0], top: "#8a6440" }));
    }
    g.add(mesh(merge(parts), mat, BRIDGE.x, 0, BRIDGE.z, BRIDGE.ang));
    // os corrimãos seguram quem anda na ponte (senão dava pra pular de lado no rio)
    const ca = Math.cos(BRIDGE.ang), sa = Math.sin(BRIDGE.ang);
    for (const sx of [-1, 1])
      for (let t = -L + 0.3; t <= L - 0.3; t += 0.45) block(BRIDGE.x + ca * sx * (W + 0.15) + sa * t, BRIDGE.z - sa * sx * (W + 0.15) + ca * t, 0.18);
  }

  buildCliffs({ g, mat, block, bare, shade });

  // ---- bocas das cavernas: a pedra de trás bloqueia, o buraco é a escada (sim/data/caves.ts)
  CAVE_ENTRANCES.forEach((e, i) => {
    const m = new THREE.Mesh(merge(entranceGeo(i + 3)), mat);
    m.position.set(e.x, -0.05, e.z);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    for (const [dx, dz] of [[-1, -1], [0, -1], [1, -1], [0, -2], [-1, -2], [1, -2]]) block(e.x + dx, e.z + dz, 0.45);
    shade(e.x, e.z - 0.8, 2.4, 0.7);
    for (let k = -1; k <= 1; k++) bare(e.x + k, e.z, 1.5);
  });

  // ---- placas nas encruzilhadas
  const signGeo = merge([
    piece(box(0.14, 1.6, 0.14), "#5e4129", { p: [0, 0.8, 0], top: "#7a5636" }),
    piece(box(1.2, 0.34, 0.07), "#9a7048", { p: [0.35, 1.4, 0], top: "#b08458" }),
    piece(new THREE.ConeGeometry(0.2, 0.25, 3), "#9a7048", { p: [1.05, 1.4, 0], r: [0, 0, -Math.PI / 2], s: [1, 1, 0.35] }),
    piece(box(1.1, 0.3, 0.07), "#8a6440", { p: [-0.3, 1.0, 0.02], top: "#a07850" }),
    piece(new THREE.ConeGeometry(0.18, 0.22, 3), "#8a6440", { p: [-0.95, 1.0, 0.02], r: [0, 0, Math.PI / 2], s: [1, 1, 0.35] }),
  ]);
  const sign = (x: number, z: number, ry: number) => {
    g.add(mesh(signGeo, mat, x, -0.05, z, ry));
    block(x, z, 0.25);
  };
  sign(roadX(458) + 2.6, 458, 0.5);
  sign(roadX(364) + 2.6, 367, -0.3);
  sign(roadX(346) - 2.6, 349, 2.6);
  sign(roadX(252) - 2.6, 249, 2.6);
  sign(roadX(206) + 2.6, 209, -0.3);
  sign(roadX(20) + 2.6, 16, -0.3);
  sign(roadX(-136) - 2.6, -139, 2.6);
  sign(roadX(-290) + 2.6, -293, -0.3);
  sign(roadX(-404) + 2.6, -407, 0.4);
  sign(BRIDGE.x + 3, BRIDGE.z + BRIDGE.halfLen + 1.5, 0.2);
  sign(NORTH_EXIT.x + 3, NORTH_EXIT.z + 6, 0.4);

  // ---- Sítio do Moleiro: casa, moinho, poço, feno e espantalhos
  {
    // moinho: torre de reboco sobre pedra, cinta de madeira, chapéu de lasca e velas de pano
    const mill = new THREE.Group();
    const tower = [
      drum(2.95, 2.8, 1.5, 20, SURF.alvenaria, "#74695e", "#a09384"),
      drum(2.72, 2.05, 6.6, 20, SURF.reboco, "#cdbf9f", "#e6dcc4", [0, 1.5, 0], 4),
      drum(2.86, 2.86, 0.22, 20, SURF.pedra, C.cut, C.cutT, [0, 1.42, 0]),
      drum(2.2, 2.2, 0.3, 20, SURF.madeira, C.dark, C.darkT, [0, 7.95, 0]),
      drum(2.5, 2.5, 0.14, 20, SURF.madeira, C.oak, C.oakT, [0, 4.6, 0]),
      spire(2.75, 3.0, 20, "telhaVelha", [0, 8.2, 0], 3),
      pc(new THREE.SphereGeometry(0.16, 10, 8), C.gold, [0, 11.3, 0], { surf: SURF.ferro, top: C.goldT }),
      ...doorAt(0, 2.72, { arched: true, w: 1.15, h: 2.1 }),
      ...windowAt(-1.15, 3.3, 2.25, { shutter: null, w: 0.6, h: 0.75 }),
      ...windowAt(0.95, 6.3, 2.0, { shutter: null, w: 0.55, h: 0.7 }),
      pc(new THREE.CylinderGeometry(0.2, 0.2, 1.3, 10).rotateX(Math.PI / 2), C.dark, [0, 7.0, 2.4], { surf: SURF.madeira, top: C.darkT }),
    ];
    for (let i = 0; i < 20; i++) tower.push(pc(box(0.1, 0.75, 0.1), C.oak, [Math.sin((i / 20) * 6.283) * 2.42, 5.05, Math.cos((i / 20) * 6.283) * 2.42], { top: C.oakT, r: [0, (i / 20) * 6.283, 0] }));
    mill.add(mesh(merge(tower), mat, 0, 0, 0));
    const bladeParts = [pc(new THREE.CylinderGeometry(0.34, 0.34, 0.4, 12).rotateX(Math.PI / 2), C.dark, [0, 0, 0], { surf: SURF.madeira, top: C.darkT })];
    for (let i = 0; i < 4; i++) {
      const q: THREE.BufferGeometry[] = [pc(box(0.2, 5.0, 0.13), C.oak, [0, 2.5, 0.05], { top: C.oakT, seed: i })];
      for (let k = 0; k < 9; k++) q.push(pc(box(1.15, 0.07, 0.06, 0.01), C.oak, [0.5, 1.0 + k * 0.48, 0.1], { top: C.oakT, seed: k }));
      q.push(pc(box(0.07, 4.0, 0.07, 0.01), C.oak, [1.06, 2.9, 0.1], { top: C.oakT }), pc(box(0.98, 3.7, 0.035, 0.01), "#d8caa8", [0.54, 2.95, 0.16], { surf: SURF.pano, top: "#eee4cc", vary: 0 }));
      const m = new THREE.Matrix4().makeRotationZ((i / 4) * Math.PI * 2);
      q.forEach((g) => bladeParts.push(g.applyMatrix4(m)));
    }
    const blades = mesh(merge(bladeParts), mat, 0, 7.0, 3.15);
    mill.add(blades);
    mill.position.set(MILL.x, -0.05, MILL.z);
    g.add(mill);
    spinners.push({ obj: blades, speed: 0.5 });
    block(MILL.x, MILL.z, 3.0);

    const crow = scarecrowGeo();
    for (const f of WHEAT_FIELDS) {
      const cx = (f.x0 + f.x1) / 2 + 3, cz = (f.z0 + f.z1) / 2;
      g.add(mesh(crow, mat, cx, -0.05, cz, rnd() * 6));
      block(cx, cz, 0.3);
    }
  }

  // cercas em volta dos trigais: moirão a cada 2 quadrados, duas varas roliças; porteira aberta nas
  // passagens e vara caída nos rombos dos javalis
  {
    const parts: THREE.BufferGeometry[] = [];
    const post = (x: number, z: number, h = 1.12, w = 0.2) => parts.push(pc(box(w, h, w, 0.05), C.dark, [x, h / 2 - 0.05, z], { surf: SURF.madeira, top: C.oakT, r: [(rnd() - 0.5) * 0.07, rnd() * 0.5, (rnd() - 0.5) * 0.07], seed: Math.round(x * 3 + z) }));
    const bar = (x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, r = 0.055) => {
      const d = Math.hypot(x1 - x0, z1 - z0) + 0.24, g = new THREE.CylinderGeometry(r, r * 1.15, d, 7).rotateX(Math.PI / 2);
      parts.push(pc(g, C.oak, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], { surf: SURF.madeira, top: C.plankT, r: [Math.atan2(y0 - y1, d), Math.atan2(x1 - x0, z1 - z0), 0], seed: Math.round(x0 * 7 + z0 + y0 * 9) }));
    };
    WHEAT_FIELDS.forEach((_, i) => {
      const f = fieldFence(i), at = (k: number) => f[(k + f.length) % f.length];
      f.forEach((q, k) => {
        const next = at(k + 1), prev = at(k - 1);
        const end = !q.gap && (next.gap || prev.gap), corner = q.side !== prev.side;
        if (!q.gap && (k % 2 === 0 || end || corner)) post(q.x, q.z, end && (next.gap === "gate" || prev.gap === "gate") ? 1.5 : 1.12, end ? 0.24 : 0.2);
        if (!q.gap && !next.gap) for (const y of [0.4, 0.78]) bar(q.x, q.z, next.x, next.z, y + (rnd() - 0.5) * 0.05, y + (rnd() - 0.5) * 0.05);
        // porteira: folha de tábuas aberta pra fora do campo, encostada no moirão
        if (next.gap === "gate" && !q.gap) {
          const [ox, oz] = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }[q.side];
          for (const y of [0.3, 0.6, 0.9]) bar(q.x + ox * 0.15, q.z + oz * 0.15, q.x + ox * 1.9, q.z + oz * 1.9, y, y, 0.05);
          bar(q.x + ox * 0.2, q.z + oz * 0.2, q.x + ox * 1.85, q.z + oz * 1.85, 0.25, 0.95, 0.045);
          post(q.x + ox * 1.95, q.z + oz * 1.95, 1.05, 0.13);
        }
        // rombo: varas no chão
        if (q.gap === "broken" && !onRoad(q.x, q.z, 1) && k % 2) {
          const a = rnd() * 6.28;
          bar(q.x - Math.cos(a) * 0.7, q.z - Math.sin(a) * 0.7, q.x + Math.cos(a) * 0.7, q.z + Math.sin(a) * 0.7, 0.07, 0.16);
        }
      });
    });
    const fm = new THREE.Mesh(merge(parts), mat);
    fm.castShadow = fm.receiveShadow = true;
    g.add(fm);
  }

  // ---- saída norte: portão de troncos aberto, a passagem pra Estrada Velha (sim/data/estrada.ts)
  {
    const parts: THREE.BufferGeometry[] = [], z0 = NORTH_EXIT.z - 4, x0 = roadX(z0);
    for (let x = -15; x <= 15; x += 0.55) {
      if (Math.abs(x) < 3.9) continue;
      const h = 2.6 + Math.sin(x * 3.1) * 0.4;
      parts.push(piece(new THREE.CylinderGeometry(0.24, 0.26, h, 6), "#6a4a2e", { p: [x, h / 2, 0], top: "#8a6440", jitter: 0.03, seed: Math.round(x * 10) }));
      parts.push(piece(new THREE.ConeGeometry(0.25, 0.6, 6), "#a8906a", { p: [x, h + 0.3, 0], seed: Math.round(x * 10) }));
    }
    for (const s of [-1, 1]) {
      for (const y of [1, 2]) parts.push(piece(box(11, 0.2, 0.15), "#4e3422", { p: [s * 9.6, y, 0.3] }));
      parts.push(pc(box(0.46, 4.2, 0.46), C.dark, [s * 3.7, 2.1, 0], { surf: SURF.madeira, top: C.oakT }));
      block(x0 + s * 3.7, z0, 0.5);
      for (let x = 4.5; x <= 15; x += 1) block(x0 + s * x, z0, 0.6);
    }
    parts.push(pc(box(8.6, 0.42, 0.5), C.dark, [0, 4.15, 0], { surf: SURF.madeira, top: C.oakT }), pc(box(3.6, 0.72, 0.12), "#8a6440", [0, 3.5, 0.3], { surf: SURF.madeira, top: "#b08a5a" }));
    g.add(mesh(merge(parts), mat, x0, -0.05, z0));
  }

  // ---- construções e marcos (village.ts)
  const leafMat = animeMaterial({ vertexColors: true, leaf: true });
  leafMat.map = floraAtlas();
  leafMat.alphaTest = 0.45;
  leafMat.alphaToCoverage = true;
  const glow: { mesh: THREE.Mesh; base: number }[] = [];
  const mist: [number, number, number][] = [], lamps: [number, number, number][] = [...ENTRANCE_LAMPS], smokes: [number, number, number][] = [];
  const solids: Obstacle[] = [];
  const site: Site = {
    g, mat, leaf: leafMat, shade: (x, z, r, k) => { if (r > 1.5 || !naRua(x, z)) shade(x, z, r, k); }, bare, glow, mist, lamps, smokes,
    block(x, z, r) {
      if (r <= 0.5 && naRua(x, z)) return; // miudeza de rua: se ficou alguma coisa ali, solidTiles acha
      block(x, z, r);
      if (r >= 0.95) solids.push({ x, z, r });
    },
    flame(p, size, power) {
      const flame = flameMesh();
      flame.position.set(...p);
      g.add(flame);
      const light = new THREE.PointLight("#ff9a40", power, 10, 1.6);
      light.position.set(p[0], p[1] + 0.8, p[2]);
      g.add(light);
      flame.userData.s = size;
      const t: Torch = { power, light, flame, pos: flame.position.clone(), seed: p[0] };
      torches.push(t);
      return t;
    },
  };
  buildVillage(site);
  const casas = montaCasas(site, casasDe(0));
  {
    const shrine = shrineGeo();
    for (const z of [372, 288, 184, -46, -152, -236, -300, -398]) {
      const x = roadX(z) + (z % 2 ? -3 : 3);
      g.add(mesh(shrine, mat, x, -0.05, z, z % 2 ? 1.4 : -1.4));
      block(x, z, 0.5);
      shade(x, z, 1.4, 0.7);
    }
  }

  // o píer não precisa de beirada: a água funda em volta já segura (deepWater em Game.ts)
  // o que foi montado até aqui e é sólido bloqueia, tenha sido marcado à mão ou não (solid.ts). Vem
  // antes das plantas e pedras, que assim já nascem em volta.
  const seal = () => {
    const mouth = (x: number, z: number) => CAVE_ENTRANCES.some((e) => Math.abs(x - e.x) < 2 && (z - e.z === 1 || (x === e.x && z === e.z))); // a boca da caverna fica livre
    fechaCasas(casas, solidTiles, (x, z) => block(x, z, 0.45));
    varreLuzes(lamps, torches);
    for (const [x, z] of solidTiles(g)) if (!mouth(x, z) && !casaEm(x, z) && grid.free(x, z, 0.27)) block(x, z, 0.45);
    entrega(g);
  };

  // lampiões ao longo da estrada perto da cidade (com luzinha que tremula)
  {
    const lamp = lampPostGeo();
    const flameGeo = new THREE.BoxGeometry(0.12, 0.14, 0.12);
    const flameMat = new THREE.MeshBasicMaterial({ color: "#ffd88a" });
    for (const z of [474, 460, 446, 432]) {
      const side = (z - 432) % 28 === 0 ? 1 : -1;
      const x = roadX(z) + side * 2.5;
      if (naRua(x, z)) continue; // dentro da cidade a rua fica livre
      const ry = side > 0 ? Math.PI : 0;
      g.add(mesh(lamp, mat, x, -0.05, z, ry));
      block(x, z, 0.25);
      const fx = x + Math.cos(ry) * 0.5, fz = z - Math.sin(ry) * 0.5;
      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.set(fx, 2.08, fz);
      g.add(flame);
      const light = new THREE.PointLight("#ffc070", 3, 6, 1.6);
      light.position.set(fx, 2.0, fz);
      g.add(light);
      torches.push({ power: 2.2, light, flame, pos: flame.position.clone(), seed: z * 0.37 });
    }
  }

  // ---- Lago Espelho: píer de madeira com um barco, juncos e nenúfares
  {
    const { x: px, z: pz, fx, fz, ry, len } = PIER;
    const parts: THREE.BufferGeometry[] = [];
    for (let t = -1.5; t < len; t += 0.4)
      parts.push(piece(box(1.6, 0.1, 0.36), "#7a5634", { p: [0, 0.08, t], top: "#94704a", seed: Math.round(t * 10) + 300, vary: 0.16 }));
    for (let t = 0; t < len; t += 2) for (const sx of [-0.75, 0.75]) parts.push(piece(new THREE.CylinderGeometry(0.1, 0.1, 1.0, 6), "#4e3422", { p: [sx, -0.2, t + 0.2], top: "#6a4a30" }));
    g.add(mesh(merge(parts), mat, px, -0.05, pz, ry));
    g.add(mesh(boatGeo(), mat, px + fx * (len - 1.5) + fz * 2.5, -0.28, pz + fz * (len - 1.5) - fx * 2.5, ry + 0.15));
  }
  seal();
  const abre = reservaChao(casas, grid); // nada nasce dentro de casa nem na soleira
  const low = new Plants({
    reed: () => ({ wood: null, leaves: standing(CELL.cattail, 1.0, 1.5, 3, "#c8c8b8", "#ffffff", 1) }),
    reed2: () => ({ wood: null, leaves: standing(CELL.cattail, 1.3, 1.15, 3, "#b8c0a8", "#f4ffe8", 2) }),
    fern: () => ({ wood: null, leaves: rosette(1, CELL.fern, "green", 9, 0.6, 0.5, 1.25) }),
    fernDark: () => ({ wood: null, leaves: rosette(2, CELL.fern, "deep", 10, 0.66, 0.5, 1.15) }),
    fernGold: () => ({ wood: null, leaves: rosette(3, CELL.fern, "gold", 8, 0.56, 0.5, 1.4) }),
    broad: () => ({ wood: null, leaves: rosette(4, CELL.broad, "green", 6, 0.42, 0.9, 1.2) }),
    broadDark: () => ({ wood: null, leaves: rosette(5, CELL.broad, "deep", 6, 0.46, 0.9, 1.0) }),
    bush: () => ({ wood: null, leaves: bush(1, "green", null) }),
    bushWhite: () => ({ wood: null, leaves: bush(2, "green", "#ffffff") }),
    bushPink: () => ({ wood: null, leaves: bush(3, "deep", "#ff8ac0") }),
    bushBerry: () => ({ wood: null, leaves: bush(4, "deep", "#e02a2a") }),
    bushRed: () => ({ wood: null, leaves: bush(5, "orange", null) }),
    bushLime: () => ({ wood: null, leaves: bush(6, "lime", "#ffe060") }),
    bushDry: () => ({ wood: null, leaves: bush(7, "dry", null) }),
    wheat: () => ({ wood: null, leaves: standing(CELL.wheat, 0.92, 1.0, 2, "#a87a2c", "#ffe08c", 1) }),
    wheat2: () => ({ wood: null, leaves: standing(CELL.wheat, 0.85, 1.12, 2, "#b0842e", "#fff0a8", 2) }),
    tall: () => ({ wood: null, leaves: standing(CELL.tall, 1.0, 1.05, 3, "#6a7a34", "#d8dc88", 3) }),
  });
  const pickOf = (list: string[]) => list[Math.floor(rnd() * list.length) % list.length];

  // um ponto perto da água: ao longo do rio ou em volta do lago
  const beira = (): [number, number] => {
    if (rnd() < 0.3) { const a = rnd() * 6.283, q = lakeR(a) + 3 - rnd() * 13; return [LAKE.x + Math.cos(a) * q, LAKE.z + Math.sin(a) * q]; }
    const x = -MAP_HALF + rnd() * (LAKE.x + MAP_HALF - 20);
    return [x, riverZ(x) + (rnd() - 0.5) * 2 * (riverW(x) + 3)];
  };
  const lilies = variants(lilyGeo, [2, 3, 4]);
  const wetRocks = variants((s) => boulder(s, 2, "#5e5a55", "#9a938a", "#56703c"), [6, 9]);
  for (let i = 0; i < 46000; i++) {
    const [x, z] = beira();
    const w = waterAt(x, z);
    if (w.inside < -1.2 || onRoad(x, z, 1.5) || PONTES.some((b) => Math.abs(z - b.z) < b.halfLen + 2 && Math.abs(x - b.x) < 4)) continue;
    if (onPier(x, z, 0.5)) continue;
    // taboas em moitas (não uma cerca contínua)
    if (w.inside < 0.6 && rnd() < 0.4 && Math.sin(x * 0.37) * Math.sin(z * 0.29 + x * 0.11) > 0.05) low.add(rnd() < 0.5 ? "reed" : "reed2", mtx(x, -0.06, z, 0.75 + rnd() * 0.5, rnd() * 6.28));
    else if (w.kind === "lake" && w.inside > 2.2 && w.inside < 8 && rnd() < 0.09) lilies.add(mtx(x, 0.0, z, 0.9 + rnd() * 0.5, rnd() * 6.28), rnd());
    else if (w.kind === "river" && w.inside > 0.2 && w.inside < SHALLOW && rnd() < 0.035 && grid.free(x, z, 0.3, 0.6)) {
      wetRocks.add(mtx(x, -0.08, z, 0.3 + rnd() * 0.35, rnd() * 6.28), rnd());
      block(x, z, 0.3);
    }
  }
  // margem: pedras roladas em grupos (deixam a beira irregular)
  for (let i = 0; i < 26000; i++) {
    const [x, z] = beira(), w = waterAt(x, z);
    if (w.inside < -0.75 || w.inside > 0.35 || onRoad(x, z, 1.2) || onPier(x, z, 0.8) || Math.sin(x * 0.61 + z * 0.23) * Math.sin(z * 0.47 - x * 0.19) < 0.1) continue;
    wetRocks.add(mtx(x, -0.1, z, 0.12 + rnd() ** 2 * 0.42, rnd() * 6.28), rnd());
  }
  lilies.build(g, mat, false, DRAW.mid);
  wetRocks.build(g, mat);

  // ---- árvores: a mata fica nas bordas e nos bosques, com espécies e cores de cada bioma
  const clear = (x: number, z: number, pad: number) => {
    if (onRoad(x, z, pad) || inWheat(x, z) || plaza(x, z) > 0 || yard(x, z) > 0.1 || CAVE_ENTRANCES.some((e) => Math.hypot(x - e.x, z - e.z) < 2.8)) return false;
    const w = water(x, z);
    if (w.depth > 0 || w.bank > 0.2) return false;
    if (Math.hypot(x - START.x, z - START.z) < 8) return false;
    if (z > WALL_Z - 3) return false;
    return true;
  };
  const inClearing = (x: number, z: number) =>
    SPAWN_ZONES.some((zn) => zn.radius > 4 && Math.hypot(x - zn.x, z - zn.z) < zn.radius * 0.75) || QUIET.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r);

  const O = (seed: number, pal: string) => () => oak(seed, pal);
  const Bi = (seed: number, pal: string) => () => birch(seed, pal);
  const trees = new Plants({
    oakG1: O(1, "green"), oakG2: O(2, "green"), oakG3: O(3, "green"), oakD1: O(4, "deep"), oakD2: O(5, "deep"), oakL: O(6, "lime"),
    oakY1: O(7, "gold"), oakY2: O(8, "gold"), oakO1: O(9, "orange"), oakO2: O(10, "orange"), oakR: O(11, "red"),
    birL1: Bi(1, "lime"), birL2: Bi(2, "lime"), birY: Bi(3, "gold"),
    pine1: () => pine(1), pine2: () => pine(2), pine3: () => pine(3), pineB: () => pine(4, "pineBlue"),
    willow1: () => willow(1), willow2: () => willow(2),
  });
  const PINES = ["pine1", "pine2", "pine3", "pineB"], GREENS = ["oakG1", "oakG2", "oakG3", "oakD1", "oakL"];
  const deads: THREE.Matrix4[] = [];
  const treeAt: { x: number; z: number; s: number; f: number }[] = [];
  const plant = (kind: string, x: number, z: number, s: number, r: number, sh: number) => {
    trees.add(kind, mtx(x, -0.05, z, s, rnd() * 6.28, s * (0.92 + rnd() * 0.16)));
    block(x, z, r);
    shade(x, z, sh, 0.62);
    shade(x, z, r * 3.2, 0.7);
    bare(x, z, r * 1.7);
  };
  // salgueiros na beira do lago
  for (const a of [0.2, 0.9, 1.35, 1.6, 1.9, 2.95, 3.3, 3.75, 4.3, 4.8, 5.1, 5.45, 5.8]) {
    const R = lakeR(a) + 2.4, x = LAKE.x + Math.cos(a) * R, z = LAKE.z + Math.sin(a) * R;
    if (waterAt(x, z).inside > -1.2 || onRoad(x, z, 2) || inWheat(x, z) || !grid.free(x, z, 0.8, 2)) continue;
    plant(rnd() < 0.5 ? "willow1" : "willow2", x, z, 1.5 + rnd() * 0.4, 0.45, 2.8);
    treeAt.push({ x, z, s: 2.6, f: 0.2 });
  }
  for (let i = 0; i < 120000; i++) {
    // tudo que bloqueia nasce no centro de um quadrado: o que se vê é exatamente o que se desvia
    const x = Math.round((rnd() - 0.5) * (MAP_HALF * 2 + 24)), z = Math.round(-MAP_HALF - 12 + rnd() * (WALL_Z - 6 + MAP_HALF + 12));
    const f = forest(x, z), field = inClearing(x, z);
    // campo aberto quase sem árvore (uma ou outra solta); a mata fica nas bordas e nos bosques
    // árvore sozinha só na beira d'água ou em fila na estrada, pra dar sombra; o resto é mata ou campo
    const ag = -waterAt(x, z).inside, es = Math.abs(x - roadX(z)), so = ag > 2.4 && ag < 6 ? 0.14 : es > 4 && es < 5.6 && z % 9 === 0 ? 0.8 : 0;
    if (rnd() > (field ? 0 : f < 0.3 ? so : f * 0.75)) continue;
    if (!clear(x, z, 2) || QUIET.some(([cx, cz, q]) => Math.hypot(x - cx, z - cz) < q) || waterAt(x, z).inside > -2.4) continue;
    const b = biome(x, z);
    const q = rnd();
    if (b.waste > 0.35 && q < 0.6) {
      const s = 1.2 + rnd() * 0.6;
      if (!grid.free(x, z, 0.5, 2.2)) continue;
      deads.push(mtx(x, -0.05, z, s, rnd() * 6.28));
      block(x, z, 0.2 * s);
      shade(x, z, 1.6, 0.5);
      continue;
    }
    // visto de cima, árvore de uns 2 a 3 quadrados de copa: grande perto do herói, sem tapar a tela
    let kind: string;
    if (b.dark > 0.4) kind = q < 0.72 ? pickOf(PINES) : pickOf(["oakD1", "oakD2", "oakG3"]);
    else if (b.autumn > 0.4) kind = q < 0.16 ? pickOf(PINES) : q < 0.34 ? "birY" : q < 0.92 ? pickOf(["oakY1", "oakY2", "oakO1", "oakO2", "oakR", "oakO1"]) : "oakL";
    else if (b.dry > 0.4) kind = q < 0.45 ? "birY" : pickOf(["oakL", "oakY1", "oakG2"]);
    else if (b.lush > 0.4) kind = q < 0.35 ? pickOf(["birL1", "birL2"]) : pickOf(["oakG1", "oakG2", "oakL"]);
    else if (f > 0.55) kind = q < 0.52 ? pickOf(PINES) : q < 0.84 ? pickOf(GREENS) : q < 0.93 ? pickOf(["birL1", "birL2"]) : pickOf(["oakY1", "oakO1"]);
    else kind = q < 0.14 ? pickOf(PINES) : q < 0.7 ? pickOf(GREENS) : q < 0.86 ? pickOf(["birL1", "birL2"]) : pickOf(["oakY2", "oakO2", "oakR"]);
    const pn = kind.startsWith("pine"), bi = kind.startsWith("bir");
    const s = pn ? 1.25 + rnd() * 0.6 : bi ? 1.15 + rnd() * 0.45 : 1.2 + rnd() * 0.55;
    const r = 0.36;
    const pad = (pn ? 0.85 : bi ? 0.75 : 1.2) * s;
    if (!grid.free(x, z, r, pad)) continue;
    plant(kind, x, z, s, r, (pn ? 1.3 : bi ? 1.0 : 1.7) * s);
    treeAt.push({ x, z, s, f });
  }
  trees.build(g, mat, leafMat, true, DRAW.big, 22);
  g.add(instanced(deadTree(1), mat, deads.filter((_, i) => i % 2 === 0)), instanced(deadTree(2), mat, deads.filter((_, i) => i % 2 === 1)));

  // ---- pedras: grupos soltos, mais na mata e nas encostas, com alguns matacões
  const rocks = variants(rockCluster, [3, 4, 5, 6, 7, 8]);
  const slope = (x: number, z: number) => Math.hypot(terrainH(x + 1, z) - terrainH(x - 1, z), terrainH(x, z + 1) - terrainH(x, z - 1)) / 2;
  for (let i = 0; i < 26000; i++) {
    const x = Math.round((rnd() - 0.5) * MAP_HALF * 2.05), z = Math.round((rnd() - 0.5) * MAP_HALF * 2.05);
    const want = 0.02 + Math.max(0, slope(x, z) - 0.12) * 2 + forest(x, z) * 0.1 + biome(x, z).waste * 0.6; // pedra solta desce da encosta
    if (rnd() > want || !clear(x, z, 1.5)) continue;
    const s = rnd() < 0.05 ? 2.2 + rnd() * 1.2 : 0.55 + rnd() * 0.35;
    if (!grid.free(x, z, 0.7 * s, 0.8)) continue;
    rocks.add(mtx(x, -0.08, z, s, rnd() * 6.28), rnd());
    block(x, z, Math.max(0.35, 0.68 * s));
    shade(x, z, 1.5 * s, 0.75);
    bare(x, z, 0.7 * s);
  }
  // onde a mata da beirada deixou vão, pedra e moita fecham
  cercaViva("vale", 0, rnd, (x, z) => grid.free(x, z, 0.27), (x, z, pedra, s) => {
    if (pedra) rocks.add(mtx(x, -0.08, z, s, rnd() * 6.28), rnd());
    else low.add(["bush", "bushBerry", "bushLime"][Math.floor(rnd() * 3)], mtx(x, -0.05, z, s * 1.05, rnd() * 6.28));
    block(x, z, 0.45), shade(x, z, 1.3 * s, 0.65), bare(x, z, 0.6);
  });
  rocks.build(g, mat);

  // ---- mata rasteira: nasce em volta das árvores (samambaia, folha larga, arbusto, cogumelo),
  // e no campo só moitas soltas
  const stumps: THREE.Matrix4[] = [], logs: THREE.Matrix4[] = [], shrooms: THREE.Matrix4[] = [];
  const noPortal = (x: number, z: number) => (Math.abs(x - PORTAO_TERRA.x) < 4.6 && Math.abs(z - PORTAO_TERRA.z) < 2.2) || PORTAL_GRUPO.some((q) => q.mapa === "vale" && Math.hypot(x - q.x, z - q.z - 0.9) < 5);
  const poe = low.add.bind(low); low.add = (k, m) => void (noPortal(m.elements[12], m.elements[14]) || poe(k, m));
  for (const q of PORTAL_GRUPO) if (q.mapa === "vale") bare(q.x, q.z + 0.9, 4.8);
  bare(PORTAO_TERRA.x, PORTAO_TERRA.z, 2.4);
  const under = (x: number, z: number, f: number) => {
    if (!clear(x, z, 0.9)) return;
    const b = biome(x, z), q = rnd();
    const s = 0.85 + rnd() * 0.6, m = mtx(x, -0.05, z, s, rnd() * 6.28);
    // arbusto é grande e fechado: fica no centro do quadrado e bloqueia. Folha baixa dá pra pisar.
    const thick = (kind: string) => {
      const X = Math.round(x), Z = Math.round(z);
      if (!clear(X, Z, 1.2) || !grid.free(X, Z, 0.4, 0.15)) return low.add("fern", m);
      const mm = mtx(X, -0.05, Z, s, rnd() * 6.28);
      if (noPortal(X, Z)) return; // o sorteio já foi feito: tirar daqui não muda o resto do mapa
      low.add(kind, mm);
      block(X, Z, 0.4);
      shade(X, Z, 1.1 * s, 0.6);
      bare(X, Z, 0.5 * s);
    };
    if (b.waste > 0.4) return q < 0.5 ? thick("bushDry") : low.add("tall", m);
    if (b.autumn > 0.4) {
      if (q < 0.34) low.add("fernGold", m);
      else if (q < 0.62) thick("bushRed");
      else if (q < 0.72) shrooms.push(m);
      else low.add(q < 0.86 ? "fern" : "tall", m);
    } else if (b.dark > 0.35 || f > 0.6) {
      if (q < 0.45) low.add("fernDark", m);
      else if (q < 0.66) low.add("broadDark", m);
      else if (q < 0.76) shrooms.push(m);
      else thick(q < 0.88 ? "bushBerry" : "bush");
    } else if (b.dry > 0.4) q < 0.55 ? low.add("tall", m) : thick(q < 0.8 ? "bushLime" : "bushDry");
    else if (q < 0.25) low.add("fern", m);
    else if (q < 0.42) low.add("broad", m);
    else if (q < 0.5) low.add("tall", m);
    else thick(pickOf(["bush", "bush", "bushWhite", "bushPink", "bushLime"]));
  };
  for (const t of treeAt) {
    const n = t.f > 0.4 ? 1 + Math.floor(rnd() * 3) : 1 + Math.floor(rnd() * 2);
    for (let k = 0; k < n; k++) {
      const a = rnd() * 6.28, d = 0.45 * t.s + rnd() * 2.4;
      under(t.x + Math.cos(a) * d, t.z + Math.sin(a) * d, t.f);
    }
    if (rnd() < 0.09) {
      const a = rnd() * 6.28, x = Math.round(t.x + Math.cos(a) * 2.4), z = Math.round(t.z + Math.sin(a) * 2.4);
      if (clear(x, z, 1.2) && grid.free(x, z, 0.5, 0.4)) {
        const st = rnd() < 0.4;
        (st ? stumps : logs).push(mtx(x, -0.05, z, 0.9 + rnd() * 0.5, rnd() * 6.28));
        block(x, z, st ? 0.35 : 0.5);
        shade(x, z, 1.3, 0.6);
      }
    }
  }
  for (let i = 0; i < 20000; i++) {
    const x = (rnd() - 0.5) * MAP_HALF * 1.98, z = (rnd() - 0.5) * MAP_HALF * 1.98;
    if (forest(x, z) < 0.3 && grid.free(x, z, 0.4, 0.4)) for (let k = 0; k < 1 + rnd() * 2; k++) under(x + (rnd() - 0.5) * 2.2, z + (rnd() - 0.5) * 2.2, 0);
  }
  g.add(instanced(stumpGeo(1), mat, stumps, true, DRAW.mid), instanced(logGeo(2), mat, logs, true, DRAW.mid), instanced(mushroomGeo(3), mat, shrooms, false, DRAW.small));

  for (const f of WHEAT_FIELDS)
    for (let z = f.z0 + 0.35; z < f.z1; z += 0.62)
      for (let x = f.x0 + 0.3; x < f.x1; x += 0.6) {
        if (!inWheat(x, z) || rnd() < 0.05) continue;
        low.add(rnd() < 0.5 ? "wheat" : "wheat2", mtx(x + (rnd() - 0.5) * 0.3, -0.05, z + (rnd() - 0.5) * 0.2, 0.9 + rnd() * 0.25, rnd() * 6.28, 0.85 + rnd() * 0.3));
      }
  low.build(g, mat, leafMat, false, DRAW.mid);

  // ---- chão: um mapa pintado do vale inteiro (visto de longe, e que dá a cor da grama) + blocos
  // detalhados em volta do jogador + a grama
  for (const [x, z, r] of [[FARM.x - 3, FARM.z, 8], [FARM.x + 3, FARM.z, 8], [MILL.x, MILL.z, 5.5]] as const) shade(x, z, r, 0.8), bare(x, z, r * 0.62);
  const trod = (x: number, z: number) => CAVE_ENTRANCES.reduce((k, e) => Math.max(k, 1 - Math.hypot((x - e.x) / 2.6, (z - e.z - 0.8) / 2.2)), yard(x, z));
  const fns: GroundFns = { nearestRoad, water, inWheat, forest, plaza, paved, yard: trod, biome, ao };
  const { ground, grass } = tudo(solo.fecha(g, fns, { limit: (x, z) => z > WALL_Z - 1.2 || !!casaEm(Math.round(x), Math.round(z)), field: inWheat, nearestRoad, waterAt, forest, biome, plaza, yard, flowersAt }, START));

  // ---- minimapa: 1 pixel por metro, mesmas regras do chão
  const { canvas: minimap, ctx } = tudo(desenhaMini(0, 0, MAP_HALF, (x, z) => {
    const w = water(x, z);
    if (w.depth > 0) return onRoad(x, z) && PONTES.some((b) => Math.abs(z - b.z) < b.halfLen) ? [150, 110, 70] : [58, 112, 150];
    if (onRoad(x, z, 0.6)) return [176, 146, 104];
    if (w.bank > 0.3) return [176, 162, 120];
    if (inWheat(x, z)) return [200, 168, 84];
    if (z > WALL_Z - 1.5) return [130, 126, 140];
    const f = forest(x, z);
    return [Math.round(84 - f * 40), Math.round(136 - f * 50), Math.round(62 - f * 22)];
  }));
  {
    ctx.fillStyle = "#b04a36";
    pintaCasas(ctx, casas, -MAP_HALF, -MAP_HALF);
    ctx.fillStyle = "#b04a36";
    ctx.fillRect(MILL.x + MAP_HALF - 2, MILL.z + MAP_HALF - 2, 4, 4);
    ctx.fillStyle = "#e8d8a8";
    ctx.fillRect(CAMP.x + MAP_HALF - 3, CAMP.z + MAP_HALF - 3, 6, 6);
    // marcos: carvalho, cabana, torre, cachoeira, tocas e telhados de Tresvias
    const dot = (x: number, z: number, r: number, c: string) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x + MAP_HALF, z + MAP_HALF, r, 0, Math.PI * 2);
      ctx.fill();
    };
    dot(...LM.oak, 6, "#2e6a2e");
    dot(...LM.oak, 3.5, "#4e9a44");
    dot(...LM.tower, 3.6, "#9a96a2");
    dot(...LM.tower, 1.8, "#5a5662");
    dot(...LM.fall, 3.4, "#dff2fa");
    dot(...LM.bearCave, 3, "#3a343c");
    dot(...LM.wolfDen, 3, "#3a343c");
    dot(...LM.statue, 1.6, "#e8e4e0");
    ctx.fillStyle = "#c8c8d4";
    ctx.beginPath();
    ctx.arc(STONES.x + MAP_HALF, STONES.z + MAP_HALF, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  abre();
  corta(lista, new THREE.Vector3(START.x, 0, START.z), 1); // já nasce só com o que está perto à vista
  let t = 0;
  let cullTick = 0;
  let drawK = 1;
  return {
    torches,
    grid,
    solids,
    spinners,
    mist,
    lamps,
    smokes,
    casas,
    minimap,
    setQuality(grassK, dk) {
      grass.setDensity(grassK);
      drawK = dk;
    },
    larga: () => ground.larga(0, 0, -1),
    solta: () => (grass.mesh.userData.tex as THREE.Texture[]).forEach((t) => t.dispose()),
    update(dt, focus, cam, player) {
      // distância de desenho (a cada poucos quadros)
      if ((cullTick = (cullTick + 1) % 6) === 0)
        corta(lista, cam, drawK);
      t += dt;
      waterMesh.update(t);
      for (const q of glow) (q.mesh.material as THREE.MeshBasicMaterial).color.setRGB(0.25, 0.8, 1.1).multiplyScalar(q.base * (0.85 + 0.35 * Math.sin(t * 1.4)));
      grass.update(tmpF.copy(focus).lerp(player, 0.35), player);
      // nos primeiros segundos pinta mais rápido (o chão em volta do início)
      ground.update(focus.x, focus.z, t < 3 && !PINCEL.voo ? 40 : PINCEL.ms, 40);
    },
  };
}

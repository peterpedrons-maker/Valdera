import type { Andar } from "./solo";
import * as THREE from "three";
import { CAVE_ENTRANCES, FLOORS, FS, type Floor, type Prop } from "../sim/data/caves";
import { flameMesh } from "./flame";
import { aguaMat } from "./water";
import { type Giro, montaMina } from "./mina";
import { boulder, placed } from "./flora";
import { C, box, pc, wall as slab, type Geo, type V3 } from "./kit";
import { animeMaterial } from "./materials";
import { barrelGeo, crateGeo, merge, mushroomGeo, rng } from "./props";
import { SURF, SURF_M, TRI } from "./surface";

// Desenho das cavernas (dados em sim/data/caves.ts). Cada andar é montado quando alguém entra:
// chão em camadas, parede (rocha orgânica ou cripta de cantaria), objetos, escadas e a lista de
// luzes — a escuridão em volta é feita na composição (render.ts).

export interface CaveLight {
  fria?: boolean; // chama azul
  x: number;
  y: number;
  z: number;
  r: number;
  seed: number;
}
export interface CaveScene {
  group: THREE.Group;
  lights: CaveLight[];
  flames: { mesh: THREE.Mesh; seed: number }[];
  map: HTMLCanvasElement; // minimapa, 1 pixel por metro
  floor: Floor;
  giros: Giro[]; // rodas e mós andando
  agua: THREE.ShaderMaterial | null;
}
const cyl = (a: number, b: number, h: number, s = 9) => new THREE.CylinderGeometry(a, b, h, s);
const ss = (a: number, b: number, t: number) => {
  const c = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return c * c * (3 - 2 * c);
};
const shift = (g: Geo, x: number, y: number, z: number) => g.applyMatrix4(new THREE.Matrix4().makeTranslation(x, y, z));

// ------------------------------------------------------------------ escadas
// de descer: buraco com degraus que somem no escuro, moldura de pedra
export function stairDown(seed = 1): Geo[] {
  const p: Geo[] = [], r = rng(seed * 7);
  for (let i = 0; i < 5; i++) p.push(pc(box(0.86, 0.02, 0.175, 0.004), ["#6f665c", "#544c45", "#393330", "#1f1b1b", "#0b090b"][i], [0, 0.035 - i * 0.002, 0.36 - i * 0.175], { ...(i < 3 ? { surf: SURF.pedra } : { tex: 0 }), vary: 0 }));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) p.push(pc(box(0.2, 0.2 + r() * 0.08, 0.36, 0.05), C.cut, [s * 0.52, 0.09, 0.33 - i * 0.34], { surf: SURF.pedra, top: C.cutT, seed: seed + i + s, r: [0, (r() - 0.5) * 0.12, 0] }));
  for (let i = 0; i < 3; i++) p.push(pc(box(0.38, 0.26 + r() * 0.08, 0.2, 0.05), C.cut, [-0.36 + i * 0.36, 0.1, -0.56], { surf: SURF.pedra, top: C.cutT, seed: seed + i + 9 }));
  return p;
}
// de subir: lance de pedra encostado no alto, com a claridade de cima
function stairUp(): Geo[] {
  const p: Geo[] = [];
  for (let i = 0; i < 6; i++) p.push(pc(box(0.95, 0.24 * (i + 1), 0.2, 0.03), "#7d746a", [0, 0.12 * (i + 1), 0.4 - i * 0.17], { surf: SURF.pedra, top: C.cutT, seed: i }));
  for (const s of [-1, 1]) p.push(pc(box(0.12, 0.16, 1.35, 0.03), C.oak, [s * 0.54, 1.05, -0.02], { r: [0.93, 0, 0], top: C.oakT }), pc(box(0.12, 0.9, 0.12), C.oak, [s * 0.54, 0.45, 0.46], { top: C.oakT }));
  return p;
}
// boca da caverna no vale: barranco de pedra atrás, esteio de madeira e o buraco na frente
export function entranceGeo(seed: number): Geo[] {
  const p = stairDown(seed), r = rng(seed * 131);
  const rock = (x: number, y: number, z: number, s: V3) => p.push(placed(boulder(seed * 9 + p.length, 3, "#766e65", "#aba195", "#6a8a3c", 1), [x, y, z], s, r() * 6));
  rock(-1.05, 0.35, -0.75, [0.62, 0.85, 0.62]);
  rock(1.08, 0.3, -0.7, [0.6, 0.75, 0.6]);
  rock(0.1, 0.65, -1.35, [1.15, 1.0, 0.6]);
  rock(-1.15, 0.12, 0.25, [0.32, 0.3, 0.34]);
  rock(1.2, 0.1, 0.4, [0.28, 0.24, 0.3]);
  for (const s of [-1, 1]) p.push(pc(box(0.17, 1.35, 0.17), C.oak, [s * 0.58, 0.62, -0.52], { r: [0, 0, s * -0.05], top: C.oakT, seed: s + 4 }));
  p.push(pc(box(1.55, 0.19, 0.2), C.dark, [0, 1.32, -0.52], { r: [0, 0, 0.03], top: C.oakT }));
  p.push(pc(box(0.03, 0.22, 0.03, 0.005), C.iron, [0.42, 1.12, -0.42], { tex: 0 }), pc(box(0.16, 0.2, 0.16, 0.03), "#ffc766", [0.42, 0.95, -0.42], { tex: 0, top: "#ffeab0" }), pc(box(0.2, 0.05, 0.2, 0.01), C.iron, [0.42, 1.07, -0.42], { tex: 0 }));
  return p;
}
export const ENTRANCE_LAMPS: V3[] = CAVE_ENTRANCES.map((e) => [e.x + 0.42, 0.95, e.z - 0.3]);

// ------------------------------------------------------------------ objetos
function propGeo(q: Prop, dark: boolean): Geo[] {
  const r = rng(Math.floor(q.s * 1e6) + 3), ry = q.s * 6.28, st = dark ? "#7d7a78" : "#80776c", stT = dark ? "#a7a29c" : "#a99e90";
  const stone = (g: Geo, color: string, p: V3, top: string, rot?: V3) => pc(g, color, p, { surf: SURF.pedra, top, r: rot });
  if (q.k === "estalagmite") {
    const p: Geo[] = [], n = 2 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const h = (i ? 0.45 : 1.05) + r() * 0.5;
      p.push(stone(cyl(0.015, 0.12 + h * 0.13, h, 8), st, [i ? (r() - 0.5) * 0.6 : 0, h / 2 - 0.03, i ? (r() - 0.5) * 0.5 : 0], stT, [(r() - 0.5) * 0.14, r() * 6, (r() - 0.5) * 0.14]));
    }
    p.push(placed(boulder(Math.floor(q.s * 900), 2, st, stT, null), [0.2, 0.02, 0.22], 0.2, ry));
    return p;
  }
  if (q.k === "cogumelo") return [placed(mushroomGeo(Math.floor(q.s * 99) + 1), [0, 0, 0], 1.6, ry)];
  if (q.k === "caixote") return [placed(crateGeo(Math.floor(q.s * 99)), [0, 0, 0], 1.05, ry), ...(q.s > 0.6 ? [placed(crateGeo(7), [0.1, 0.65, 0], 0.72, ry + 0.5)] : [])];
  if (q.k === "barril") return [placed(barrelGeo(Math.floor(q.s * 99)), [0, 0, 0], 1.05, ry)];
  if (q.k === "osso") {
    const p: Geo[] = [], b = "#a99e82", bt = "#c9be9f";
    for (let i = 0; i < 5; i++) {
      const a = r() * 6.28, d = r() * 0.3;
      p.push(pc(cyl(0.022, 0.022, 0.36, 6), b, [Math.cos(a) * d, 0.05 + i * 0.012, Math.sin(a) * d], { r: [Math.PI / 2, 0, r() * 6.28], tex: 0, top: bt }));
    }
    p.push(pc(new THREE.SphereGeometry(0.115, 12, 9), b, [0.1, 0.11, 0.08], { s: [0.9, 0.95, 1.1], tex: 0, top: bt }));
    for (const s of [-1, 1]) p.push(pc(new THREE.SphereGeometry(0.032, 8, 6), "#1a1214", [0.1 + s * 0.042, 0.12, 0.185], { tex: 0 }));
    return p;
  }
  if (q.k === "pilar") return [stone(box(0.86, 0.3, 0.86, 0.06), C.cut, [0, 0.14, 0], C.cutT), stone(cyl(0.29, 0.32, 2.0, 14), "#8a837b", [0, 1.25, 0], C.cutT), stone(cyl(0.36, 0.36, 0.1, 14), C.cut, [0, 0.36, 0], C.cutT), stone(box(0.82, 0.28, 0.82, 0.07), C.cut, [0, 2.3, 0], C.cutT)];
  if (q.k === "sarcofago") {
    const k = q.s > 0.6 ? 1 : 0;
    return [stone(box(0.82, 0.5, 1.0, 0.05), "#77716b", [0, 0.25, 0], "#968f86"), stone(box(0.92, 0.15, 1.1, 0.05), "#8b847b", [k * 0.16, 0.57, 0], "#a9a196", [0, k * 0.22, 0]), pc(cyl(0.19, 0.19, 0.03, 16), "#6c655d", [k * 0.16, 0.65, -0.1], { tex: 0 }), pc(cyl(0.11, 0.11, 0.035, 14), "#a9a196", [k * 0.16, 0.655, -0.1], { tex: 0 }), pc(box(0.1, 0.03, 0.42, 0.01), "#6c655d", [k * 0.16, 0.65, 0.26], { tex: 0 })];
  }
  if (q.k === "vela") return [0, 1, 2].map((i) => pc(cyl(0.05, 0.06, 0.16 + i * 0.09, 9), "#cfc3a2", [(i - 1) * 0.16, 0.08 + i * 0.045, (i % 2) * 0.12], { tex: 0, top: "#efe6ca" }));
  if (q.k === "trono") {
    const p = [stone(box(1.7, 0.18, 1.3, 0.05), C.cut, [0, 0.09, 0.1], C.cutT), stone(box(1.1, 0.5, 0.75, 0.05), "#77716b", [0, 0.42, 0], "#968f86"), stone(box(1.15, 1.9, 0.24, 0.06), "#77716b", [0, 1.1, -0.42], "#a9a196")];
    p.push(pc(box(0.86, 0.1, 0.62, 0.04), "#6a1f2c", [0, 0.71, 0.04], { surf: SURF.pano, top: "#8a2a38" }), pc(new THREE.ConeGeometry(0.16, 0.7, 5), C.gold, [0, 2.35, -0.42], { surf: SURF.ferro, top: C.goldT }));
    for (const s of [-1, 1]) p.push(stone(box(0.2, 0.34, 0.75, 0.05), "#8b847b", [s * 0.56, 0.82, 0.02], "#a9a196"), pc(new THREE.ConeGeometry(0.13, 0.5, 5), C.gold, [s * 0.48, 2.25, -0.42], { surf: SURF.ferro, top: C.goldT }));
    return p;
  }
  if (q.k === "ninho") return Array.from({ length: 9 }, (_, i) => pc(new THREE.SphereGeometry(0.2 + r() * 0.1, 12, 9), "#b9b2a2", [Math.cos(i * 2.4) * (0.2 + i * 0.06), 0.16, Math.sin(i * 2.4) * (0.15 + i * 0.05)], { surf: SURF.pano, top: "#dcd6c6", s: [1, 1.2, 1] }));
  return [];
}

// água de canal e tanque: funda e escura, com mureta de pedra em volta (quem separa do chão é ela)
function agua(f: Floor, group: THREE.Group): THREE.ShaderMaterial {
  const mat = aguaMat([0.07, 0.14, 0.13], [0.03, 0.1, 0.1], [0.015, 0.06, 0.07], 0.75, 0.5), open = (x: number, z: number) => x >= 0 && z >= 0 && x < FS && z < FS && f.open[Math.round(z) * FS + Math.round(x)] > 0;
  const seco: [number, number][] = [];
  const molha = (x: number, z: number) => f.agua!.some(([a, b, c, d]) => x >= a - 0.5 && x <= c + 0.5 && z >= b - 0.5 && z <= d + 0.5);
  for (let z = 0; z < FS; z++) for (let x = 0; x < FS; x++) if (open(x, z) && !molha(x, z)) seco.push([x, z]);
  const id = new Map<number, number>(), pos: number[] = [], dep: number[] = [], idx: number[] = [], P = 2;
  const v = (i: number, j: number) => {
    const k = j * 1000 + i, o = id.get(k);
    if (o !== undefined) return o;
    const x = i / P - 0.5, z = j / P - 0.5;
    let d = 1.6;
    for (const [a, b] of seco) if (Math.abs(a - x) < 2.2 && Math.abs(b - z) < 2.2) d = Math.min(d, Math.hypot(Math.max(0, Math.abs(a - x) - 0.5), Math.max(0, Math.abs(b - z) - 0.5)));
    pos.push(f.ox + x, 0.09, f.oz + z), dep.push(0.42 + Math.min(d, 1.4) * 0.34 + Math.sin(x * 1.7) * Math.sin(z * 1.3) * 0.05), id.set(k, id.size);
    return id.size - 1;
  };
  for (let j = 0; j < FS * P; j++) for (let i = 0; i < FS * P; i++) {
    const x = Math.floor(i / P), z = Math.floor(j / P);
    if (!molha(x, z) || !(open(x, z) || open(x + 1, z) || open(x - 1, z) || open(x, z + 1) || open(x, z - 1))) continue;
    const a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), d = v(i + 1, j + 1);
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry(), n = dep.length;
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), g.setAttribute("depth", new THREE.Float32BufferAttribute(dep, 1)), g.setAttribute("rc", new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2)), g.setAttribute("flow", new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, mat);
  m.renderOrder = -5, m.frustumCulled = false, m.userData.soft = true, (mat.depthWrite = false);
  group.add(m);
  return mat;
}
// ------------------------------------------------------------------ um andar
const cache = new Map<number, CaveScene>();
export const forgetCaves = () => cache.clear();

export function caveScene(i: number): CaveScene {
  const hit = cache.get(i);
  if (hit) return hit;
  const f = FLOORS[i], group = new THREE.Group(), r = rng(i * 91 + 7);
  const open = (x: number, z: number) => x >= 0 && z >= 0 && x < FS && z < FS && f.open[z * FS + x] > 0;
  const fria = f.style === "capela", quente = f.style === "carcere", cord = f.style === "cordoaria", dorme = f.style === "dormitorio", tabuado = f.style === "moinho" || f.style === "solar" || cord, mos = f.style === "mos", lev = f.style === "levada", serra = f.style === "serraria" || f.style === "sob-medida", mad = f.style === "celeiro" || serra, seco = f.style === "forte", jar = f.style === "jarras", aq = f.style === "aqueduto", cist = f.style === "cisterna" || aq, fund = f.style === "fundicao", salg = f.style === "sal-corte", scap = f.style === "sal-capela", sfun = f.style === "sal-fundo", sal = salg || scap || sfun, patio = f.style === "patio" || f.style === "armas" || seco, solar = f.style === "solar", desp = f.style === "despensa", crypt = f.style === "cripta" || f.style === "capela" || quente || mad || patio || tabuado || mos || lev || dorme || desp || jar || cist || sal || fund, porao = f.style === "porao" || f.style === "casa-roda", mina = f.style === "mina" || f.style === "rua-goblin" || f.style === "fornalha" || f.style === "cava" || f.style === "viveiro" || porao, ambar = f.id === "mina-3", rocky = f.style === "rocha";
  const mao = !!f.obras; // planta feita à mão: a passagem costuma ser um objeto dela
  const mat = animeMaterial({ vertexColors: true }), giros: Giro[] = [];
  const solo: Andar[] = [];
  group.userData.solo = solo;
  const add = (g: THREE.BufferGeometry, m: THREE.Material = mat, cast = true) => {
    const q = new THREE.Mesh(g, m);
    q.position.set(f.ox, 0, f.oz);
    q.castShadow = cast;
    q.receiveShadow = true;
    q.frustumCulled = false;
    group.add(q);
    return q;
  };
  // quantos quadrados de rocha até o chão mais perto (o miolo da pedra some no preto)
  const deep = new Uint8Array(FS * FS).fill(9);
  for (let z = 0; z < FS; z++)
    for (let x = 0; x < FS; x++)
      for (let d = 0; d <= 4 && deep[z * FS + x] === 9; d++)
        for (let a = -d; a <= d; a++) for (let b = -d; b <= d; b++) if (Math.max(Math.abs(a), Math.abs(b)) === d && open(x + a, z + b)) deep[z * FS + x] = d;
  const sample = (arr: (x: number, z: number) => number, x: number, z: number) => {
    const X = Math.floor(x), Z = Math.floor(z), u = x - X, v = z - Z;
    return (arr(X, Z) * (1 - u) + arr(X + 1, Z) * u) * (1 - v) + (arr(X, Z + 1) * (1 - u) + arr(X + 1, Z + 1) * u) * v;
  };
  const occ = (x: number, z: number) => (open(x, z) ? 1 : 0);
  const dp = (x: number, z: number) => (x < 0 || z < 0 || x >= FS || z >= FS ? 9 : deep[z * FS + x]);
  // galeria cavada a picareta tem parede quase reta; a gruta, não
  const wk = mina && !ambar ? 0.45 : 1;
  const wob = (x: number, z: number) => wk * (Math.sin(x * 1.9 + i) * Math.sin(z * 2.3 + x * 0.7) * 0.07 + Math.sin(x * 4.1 + z * 1.3) * Math.sin(z * 3.7) * 0.05);

  const chao = () => {
    // --- chão: a mesma pintura em camadas do vale (terra, cascalho, rocha), 8 pontos por metro
    const N = FS * 8, tint = new Uint8Array(N * N * 4), w1 = new Uint8Array(N * N * 4), w2 = new Uint8Array(N * N * 4);
    const b8 = (v: number) => 255 * Math.max(0, Math.min(1, v));
    for (let j = 0; j < N; j++)
      for (let k = 0; k < N; k++) {
        const x = (k + 0.5) / 8 - 0.5, z = (j + 0.5) / 8 - 0.5, o = (j * N + k) * 4, v = sample(occ, x, z);
        const n1 = Math.sin(x * 0.55 + i * 3) * Math.sin(z * 0.62 + x * 0.21) * 0.5 + 0.5, n2 = Math.sin(x * 1.7 + z * 0.8) * Math.sin(z * 1.9 - x * 0.4) * 0.5 + 0.5;
        tint[o] = 90;
        tint[o + 1] = 80;
        tint[o + 2] = 60;
        tint[o + 3] = b8(0.42 + 0.58 * ss(0.42, 1, v + wob(x, z)));
        w1[o] = 255;
        w1[o + 3] = b8(ss(0.95, 0.55, v) * 0.7 + (n2 - 0.72) * 2);
        w2[o + 1] = b8((n1 - (rocky ? 0.38 : 0.74)) * 3 + (n2 - 0.5) * 0.8);
        w2[o + 2] = b8(ss(0.62, 0.85, n1 * 0.6 + n2 * 0.4) * 0.5);
        if (!patio) continue;
        // a céu aberto: terra batida no meio, capim no pé do muro e nos becos, e o morro do lado de fora
        const d = sample(dp, x, z), pe = ss(0.72, 1, v + wob(x, z) * 2), g = 0.86 + n1 * 0.2;
        if (seco) tint[o] = 158 * g, tint[o + 1] = 126 * g, tint[o + 2] = 88 * g; else tint[o] = 104 * g, tint[o + 1] = 124 * g, tint[o + 2] = 66 * g;
        tint[o + 3] = b8(v > 0.5 ? 0.62 + 0.38 * ss(0.5, 1, v) : 0.9 - 0.4 * ss(6, 9, d));
        w1[o] = b8(v > 0.45 ? pe * (1.2 - ss(0.6, 0.9, n1 * 0.62 + n2 * 0.38) * 1.05) : (n2 - 0.62) * 1.4), w1[o + 3] = b8(v > 0.45 ? (n1 - 0.55) * 1.5 * pe : 0), w2[o + 1] = 0, w2[o + 2] = b8((n1 - 0.8) * 2 * pe);
      }
    const tx = (d: Uint8Array, srgb = false) => {
      const t = new THREE.DataTexture(d as Uint8Array<ArrayBuffer>, N, N);
      t.magFilter = t.minFilter = THREE.LinearFilter;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      return t;
    };
    const gm = animeMaterial({ vertexColors: false, ground: true, weights: [tx(w1), tx(w2)] });
    gm.map = tx(tint, true);
    if (f.style === "fornalha") gm.color.setRGB(0.8, 0.56, 0.5); else if (f.style === "cinzas") gm.color.setRGB(0.78, 0.82, 1.0);
    const plane = new THREE.PlaneGeometry(FS, FS, 1, 1).rotateX(-Math.PI / 2).translate(FS / 2 - 0.5, -0.02, FS / 2 - 0.5), uv = plane.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - uv.getY(k));
    if (!patio) {
      // só onde alguém enxerga: atrás de três quadrados de pedra não há chão, e sem isto ele aparecia do outro lado do preto
      const ps: number[] = [], us: number[] = [], ix: number[] = [];
      for (let z = 0; z < FS; z++) for (let x = 0; x < FS; x++) if (deep[z * FS + x] < 3) {
        const n = ps.length / 3;
        for (const [a, b] of [[0, 0], [0, 1], [1, 1], [1, 0]]) ps.push(x + a - 0.5, -0.02, z + b - 0.5), us.push((x + a) / FS, (z + b) / FS);
        ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
      }
      plane.setIndex(ix), plane.setAttribute("position", new THREE.Float32BufferAttribute(ps, 3)), plane.setAttribute("uv", new THREE.Float32BufferAttribute(us, 2)), plane.setAttribute("normal", new THREE.Float32BufferAttribute(ps.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3));
    } else {
      // o morro continua pra além do tabuleiro
      const M = 34, k = (FS + M * 2) / FS;
      plane.translate(0.5 - FS / 2, 0, 0.5 - FS / 2).scale(k, 1, k).translate(FS / 2 - 0.5, 0, FS / 2 - 0.5);
      for (let q = 0; q < uv.count; q++) uv.setXY(q, (uv.getX(q) - 0.5) * k + 0.5, (uv.getY(q) - 0.5) * k + 0.5);
    }
    add(plane, gm, false);
    solo.push({ mat: gm, x0: f.ox - 0.5, z0: f.oz - 0.5, l: FS, y: -0.02, so: patio && crypt ? (x, z) => !!f.ceu?.some(([a, b, c, d]) => x - f.ox >= a && x - f.ox <= c && z - f.oz >= b && z - f.oz <= d) : undefined });
  };
  if (crypt) {
    const pos: number[] = [], suv: number[] = [], col: number[] = [], tex: number[] = [], c = new THREE.Color();
    const quad = (v: V3[], uv: [number, number][], surf: number, shades: number[], tint: string) => {
      c.set(tint);
      for (const k of [0, 1, 2, 0, 2, 3]) {
        pos.push(...v[k]);
        suv.push(uv[k][0] / SURF_M[surf - 1], uv[k][1] / SURF_M[surf - 1]);
        col.push(c.r * shades[k], c.g * shades[k], c.b * shades[k]);
        tex.push(surf);
      }
    };
    // parede de pedra aparada ou, no celeiro, tábua em pé sobre a fundação antiga
    const fora = (x: number, z: number) => patio && !!f.ceu?.some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d);
    if (patio) chao();
    const H = mad ? 2.45 : 2.15, trims: Geo[] = [];
    const ao = (x: number, z: number) => 0.45 + 0.55 * ss(0.45, 1, sample(occ, x, z));
    const edge = (x: number, z: number) => (sample((q, w) => (dp(q, w) <= 1 ? 1 : 0), x, z) > 0.6 ? 1 : 0.45);
    const face = (a: [number, number], b: [number, number], u0: number, u1: number, k: number) =>
      quad([[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], H, b[1]], [a[0], H, a[1]]], mad ? [[0, u0], [0, u1], [-H, u1], [-H, u0]] : [[u0, 0], [u1, 0], [u1, -H], [u0, -H]], mad ? SURF.madeira : SURF.cantaria, [0.5 * k, 0.5 * k, k, k], sal ? (sfun ? "#9ab0ae" : scap ? "#c4b4b0" : "#b4a8ac") : fund ? "#94705c" : seco ? "#b08c6c" : jar ? "#a07a5e" : aq ? "#90a08c" : cist ? "#6e8a8c" : mad ? "#8a6a4a" : desp ? "#a09684" : solar ? "#8e97a8" : cord ? "#988c78" : dorme ? "#8a8886" : fria ? "#808898" : quente ? "#94826a" : "#8d867e");
    const noFosso = (x: number, z: number) => !!f.fosso?.some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d), corDe = (x: number, z: number) => f.pisos?.find(({ area: [a, b, c, d] }) => x >= a && x <= c && z >= b && z <= d)?.cor;
    const corPiso = sal ? (sfun ? "#8ea4a2" : scap ? "#b4a49e" : "#a4989a") : fund ? "#84705f" : seco ? "#a08468" : jar ? "#8e6e56" : aq ? "#76897c" : cist ? "#64807f" : serra ? (f.style === "serraria" ? "#9a7c56" : "#8a6242") : mad ? "#8f6f4c" : desp ? "#8c8272" : solar ? "#7d7062" : cord ? "#84735c" : dorme ? "#76726e" : tabuado ? "#8c7a62" : mos ? "#958d7e" : lev ? "#5f6e68" : fria ? "#737b8a" : quente ? "#82745f" : "#7f7972", texPiso = mad || tabuado ? SURF.madeira : SURF.lajota;
    solo.push({ mat, tex: texPiso, cor: corPiso, m: SURF_M[texPiso - 1], troca: tabuado, y: 0 });
    for (let z = 0; z < FS; z++)
      for (let x = 0; x < FS; x++) {
        const x0 = x - 0.5, x1 = x + 0.5, z0 = z - 0.5, z1 = z + 0.5;
        const uv: [number, number][] = [[x0, z0], [x0, z1], [x1, z1], [x1, z0]];
        if (open(x, z) && fora(x, z)) continue;
        if (noFosso(x, z)) {
          // o fundo lá embaixo, e as paredes do buraco de tijolo queimado
          const F = -2.5, lado = (a: [number, number], b: [number, number], k: number) => quad([[a[0], F, a[1]], [b[0], F, b[1]], [b[0], 0, b[1]], [a[0], 0, a[1]]], [[a[0] + a[1], 0], [b[0] + b[1], 0], [b[0] + b[1], F], [a[0] + a[1], F]], SURF.tijolo, [0.3 * k, 0.3 * k, k, k], "#8a5a44");
          quad([[x0, F, z0], [x0, F, z1], [x1, F, z1], [x1, F, z0]], uv, SURF.lajota, [0.42, 0.42, 0.42, 0.42], "#6a4636");
          if (!noFosso(x, z - 1)) lado([x0, z0], [x1, z0], 1);
          if (!noFosso(x - 1, z)) lado([x0, z1], [x0, z0], 0.85);
          if (!noFosso(x + 1, z)) lado([x1, z0], [x1, z1], 0.85);
          if (f.open[z * FS + x] === 2) for (const [i, j] of [[1, 0], [-1, 0], [0, 1]]) if (open(x + i, z + j) && !noFosso(x + i, z + j)) trims.push(slab(i ? 0.26 : 1.02, 0.2, i ? 1.02 : 0.26, SURF.pedra, "#6a5a50", "#a08a78", [x + i * 0.56, 0.08, z + j * 0.56], 0.04));
          continue;
        }
        if (open(x, z)) quad([[x0, 0, z0], [x0, 0, z1], [x1, 0, z1], [x1, 0, z0]], tabuado ? uv.map(([a, b]) => [b, a] as [number, number]) : uv, mad || tabuado ? SURF.madeira : SURF.lajota, uv.map((q) => ao(...q)), corDe(x, z) ?? corPiso);
        else if (dp(x, z) <= (patio ? 1 : 2) && !f.vao?.some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d)) {
          // no pátio o muro tem um quadrado de grossura e se vê também por fora
          if (patio) for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) if (dp(x + a, z + b) > 1) face(...(b > 0 ? [[x0, z1], [x1, z1], x0, x1, 0.9] : b < 0 ? [[x1, z0], [x0, z0], x1, x0, 0.7] : a > 0 ? [[x1, z1], [x1, z0], z1, z0, 0.78] : [[x0, z0], [x0, z1], z0, z1, 0.78]) as Parameters<typeof face>);
          const t = dp(x, z) === 1 ? (patio ? 0.95 : 0.62) : 0.2;
          quad([[x0, H, z0], [x0, H, z1], [x1, H, z1], [x1, H, z0]], uv, mad ? SURF.madeira : SURF.cantaria, uv.map((q) => t * (patio ? 1 : edge(...q))), sal ? (sfun ? "#6e8684" : scap ? "#948480" : "#847a80") : fund ? "#6e5344" : seco ? "#9a7a5e" : jar ? "#7a5c46" : aq ? "#5e6e5c" : cist ? "#4c6668" : mad ? "#5e4632" : dorme ? "#6a6c7c" : solar ? "#687084" : fria ? "#636a78" : lev ? "#4c5852" : tabuado || mos ? "#8a8274" : quente ? "#6c5f4e" : "#6f6963");
          const cap = (w: number, d: number, px: number, pz: number) => trims.push(mad ? slab(w, 0.2, d, SURF.madeira, "#5e4632", "#8a6a48", [px, H, pz], 0.02) : slab(w, 0.18, d, SURF.pedra, C.cut, C.cutT, [px, H, pz], 0.03));
          if (open(x, z + 1)) {
            face([x0, z1], [x1, z1], x0, x1, 1);
            cap(1.0, 0.2, x, z1 - 0.02);
            trims.push(slab(1.0, 0.24, 0.14, SURF.pedra, "#6f6860", C.cut, [x, 0.12, z1 + 0.03], 0.03));
          }
          if (open(x, z - 1)) face([x1, z0], [x0, z0], x1, x0, 0.8), cap(1.0, 0.16, x, z0 + 0.03);
          if (open(x + 1, z)) face([x1, z1], [x1, z0], z1, z0, 0.85), cap(0.16, 1.0, x1 - 0.03, z);
          if (open(x - 1, z)) face([x0, z0], [x0, z1], z0, z1, 0.85), cap(0.16, 1.0, x0 + 0.03, z);
        }
      }
    // tampa preta por cima do que está fechado e longe: a marca vermelha de um golpe não vaza no breu, do outro lado da parede
    if (!patio) {
      const breu = (x0: number, z0: number, x1: number, z1: number) => quad([[x0, H, z0], [x0, H, z1], [x1, H, z1], [x1, H, z0]], [[0, 0], [0, 1], [1, 1], [1, 0]], SURF.cantaria, [0, 0, 0, 0], "#000000");
      const longe = (x: number, z: number) => dp(x, z) > 2 && !f.vao?.some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d);
      for (let z = 0; z < FS; z++) for (let x = 0; x < FS; x++) { if (!longe(x, z)) continue; const a = x; while (x + 1 < FS && longe(x + 1, z)) x++; breu(a - 0.5, z - 0.5, x + 0.5, z + 0.5); }
      const m = -0.5, M = FS - 0.5; breu(m - 9, m - 9, M + 9, m), breu(m - 9, M, M + 9, M + 9), breu(m - 9, m, m, M), breu(M, m, M + 9, M);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("suv", new THREE.Float32BufferAttribute(suv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute("tex", new THREE.Float32BufferAttribute(tex, 1));
    g.computeVertexNormals();
    add(g);
    add(merge(trims));
  } else {
    chao();

    // --- parede: campo de altura que segue o contorno do chão, com rocha pintada por três lados
    const S = 4, M = FS * S + 1, H = 2.0;
    const hs = new Float32Array(M * M), px = new Float32Array(M * M), pz = new Float32Array(M * M);
    for (let j = 0; j < M; j++)
      for (let k = 0; k < M; k++) {
        const x = k / S - 0.5, z = j / S - 0.5, o = j * M + k, v = sample(occ, x, z) + wob(x, z) * 1.2;
        const rough = Math.sin(x * 2.7 + z * 1.1) * Math.sin(z * 3.1 - x * 0.6) * 0.16 + (r() - 0.5) * 0.12;
        const h = ss(0.55, 0.16, v);
        hs[o] = h > 0 ? h * (H + rough + 0.3 * Math.sin(x * 0.8 + z * 0.5)) - 0.03 : -0.2;
        const q = h > 0.05 && h < 0.98 ? 0.09 : 0;
        px[o] = x + (r() - 0.5) * q;
        pz[o] = z + (r() - 0.5) * q;
      }
    const pos: number[] = [], col: number[] = [], idx: number[] = [], map = new Int32Array(M * M).fill(-1);
    const tone = new THREE.Color(f.style === "rua-goblin" ? "#7c6e4e" : f.style === "fornalha" ? "#7a5648" : f.style === "cinzas" ? "#7e7880" : f.style === "viveiro" ? "#8a8272" : f.style === "cava" ? "#86684a" : ambar ? "#80683f" : porao ? "#7d654c" : mina ? "#74675a" : rocky ? "#77716a" : "#7d6c58");
    const vert = (o: number) => {
      if (map[o] >= 0) return map[o];
      const d = sample(dp, px[o], pz[o]), top = Math.max(0, hs[o]) / H;
      const k = ss(2.3, 0.7, d) * (0.5 + 0.55 * ss(0, 0.75, top)) * (1 - 0.35 * ss(0.85, 1.15, top));
      pos.push(px[o], hs[o], pz[o]);
      col.push(tone.r * k, tone.g * k, tone.b * k);
      return (map[o] = pos.length / 3 - 1);
    };
    for (let j = 0; j < M - 1; j++)
      for (let k = 0; k < M - 1; k++) {
        const o = j * M + k, q = [o, o + 1, o + M, o + M + 1];
        if (q.every((e) => hs[e] < 0) || q.every((e) => sample(dp, px[e], pz[e]) > 4.3)) continue;
        const [a, b, c, d] = q.map(vert);
        if ((j + k) % 2) idx.push(a, c, b, b, c, d);
        else idx.push(a, c, d, a, d, b);
      }
    const n = pos.length / 3, g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute("tex", new THREE.Float32BufferAttribute(new Float32Array(n).fill(TRI + SURF.rocha), 1));
    g.setAttribute("suv", new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    add(g);
    // onde não há rocha nem chão é breu (na altura da parede, porque a marca do chão vence por pouco o que está perto dela): sem esta tampa, o vermelho de um golpe do tamanho da sala aparecia do lado de fora do mapa
    {
      const bp: number[] = [], tampa = (x0: number, z0: number, x1: number, z1: number) => { for (const [x, z] of [[x0, z0], [x0, z1], [x1, z1], [x0, z0], [x1, z1], [x1, z0]]) bp.push(x, H, z); };
      for (let z = 0; z < FS; z++) for (let x = 0; x < FS; x++) { if (dp(x, z) <= 3) continue; const a = x; while (x + 1 < FS && dp(x + 1, z) > 3) x++; tampa(a - 0.5, z - 0.5, x + 0.5, z + 0.5); }
      // fora do mapa dp vale 9: a rocha some no último quarto de quadrado, então a tampa de fora entra um pouco por cima (ali já é tudo preto)
      const a0 = -0.2, a1 = FS - 0.8;
      tampa(-30, -30, a1 + 30, a0), tampa(-30, a1, a1 + 30, a1 + 30), tampa(-30, a0, a0, a1), tampa(a1, a0, a1 + 30, a1);
      const t = new THREE.BufferGeometry(), k = bp.length / 3;
      t.setAttribute("position", new THREE.Float32BufferAttribute(bp, 3)), t.setAttribute("normal", new THREE.Float32BufferAttribute(bp.map((_, q) => (q % 3 === 1 ? 1 : 0)), 3)), t.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(k * 3), 3)), t.setAttribute("tex", new THREE.Float32BufferAttribute(new Float32Array(k), 1)), t.setAttribute("suv", new THREE.Float32BufferAttribute(new Float32Array(k * 2), 2));
      add(t, mat, false);
    }
    // pedras soltas no pé da parede
    const rub: Geo[] = [];
    for (let z = 2; z < FS - 2; z++)
      for (let x = 2; x < FS - 2; x++) {
        const w = !open(x - 1, z), e = !open(x + 1, z), no = !open(x, z - 1);
        if (!open(x, z) || !(w || e || no) || r() > 0.35) continue;
        rub.push(placed(boulder(Math.floor(r() * 900), 1, "#6d6459", "#958a7c", null), [x + (w ? -0.42 : e ? 0.42 : 0), 0.02, z + (no ? -0.42 : 0.1)], 0.09 + r() * 0.16, r() * 6));
      }
    if (rub.length) add(merge(rub));
  }

  // --- objetos, luzes e escadas
  const parts: Geo[] = [], lights: CaveLight[] = [], flames: CaveScene["flames"] = [], web: number[] = [], glow: Geo[] = [];
  const flame = (x: number, y: number, z: number, radius: number, size = 1, fria = false) => {
    const m = flameMesh(fria);
    m.position.set(f.ox + x, y, f.oz + z);
    m.userData.s = size;
    group.add(m);
    flames.push({ mesh: m, seed: x * 3.1 + z });
    if (radius) lights.push({ x: f.ox + x, y, z: f.oz + z, r: radius, seed: x + z * 1.7, fria });
  };
  for (const q of f.props) {
    const x = q.x - f.ox, z = q.z - f.oz;
    if (q.k === "tocha") {
      const zz = z + (crypt ? 0.56 : 0.42);
      parts.push(pc(cyl(0.035, 0.05, 0.62, 7), C.oak, [x, 1.2, zz + 0.1], { r: [0.32, 0, 0], surf: SURF.madeira, top: C.oakT }), pc(cyl(0.085, 0.06, 0.13, 8), C.iron, [x, 1.5, zz + 0.2], { surf: SURF.ferro, top: C.ironT }), pc(box(0.16, 0.26, 0.06), C.iron, [x, 1.1, zz], { surf: SURF.ferro }));
      flame(x, 1.5, zz + 0.22, 5.8, 0.95);
    } else if (q.k === "poca") {
      // poça de contorno irregular, com o reflexo claro num canto
      for (const [k, color, op] of (aq ? [[1, "#2c5c62", 0.6], [0.86, "#4c98a0", 0.42], [0.34, "#e4fbf8", 0.4]] : [[1, "#16292e", 0.62], [0.86, "#2a4c55", 0.45], [0.3, "#a8c4c8", 0.22]]) as [number, string, number][]) {
        const R = (0.7 + q.s * 0.45) * k, sh = new THREE.Shape(Array.from({ length: 26 }, (_, a) => new THREE.Vector2(Math.cos(a / 4.138) * R * (1.3 + 0.16 * Math.sin((a / 4.138) * 3 + q.s * 9)), Math.sin(a / 4.138) * R * (0.78 + 0.1 * Math.sin((a / 4.138) * 2 + q.s * 5)))));
        const w = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false }));
        w.position.set(q.x + (k < 0.5 ? 0.3 : 0), 0.012 + (1 - k) * 0.01, q.z - (k < 0.5 ? 0.18 : 0));
        group.add(w);
      }
    } else if (q.k === "teia") {
      // raios e anéis encostados na parede do norte
      const p = (rr: number, b: number) => [x + Math.cos((b / 8) * 6.283) * rr, 0.9 + Math.sin((b / 8) * 6.283) * rr * 0.95, z - 0.38 + rr * 0.1];
      for (let a = 0; a < 8; a++) {
        web.push(...p(0, a), ...p(0.62 * (0.85 + ((a * 7) % 3) * 0.12), a));
        for (const rr of [0.2, 0.36, 0.52]) web.push(...p(rr, a), ...p(rr, a + 1));
      }
    } else if (q.k === "cristal") {
      for (let k = 0; k < 5; k++) {
        const g = new THREE.OctahedronGeometry(1, 0), h = 0.28 + ((q.s * 13 + k * 0.37) % 1) * 0.42;
        g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x + (k - 2) * 0.15, h * 0.7, z + (k % 2) * 0.14), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2 * (k % 2), k, (k - 2) * -0.24)), new THREE.Vector3(0.1, h, 0.1)));
        glow.push(g);
      }
      lights.push({ x: q.x, y: 0.5, z: q.z, r: 2.6, seed: 0 });
    } else {
      for (const g of propGeo(q, crypt)) parts.push(shift(g, x, 0, z));
      if (q.k === "vela") for (let k = 0; k < 3; k++) flame(x + (k - 1) * 0.16, 0.24 + k * 0.09, z + (k % 2) * 0.12, k === 1 ? 2.7 : 0, 0.26);
      if (q.k === "cogumelo") lights.push({ x: q.x, y: 0.3, z: q.z, r: 1.5, seed: 0 });
      if (q.k === "trono") lights.push({ x: q.x, y: 1, z: q.z + 1, r: 5, seed: 2 });
    }
  }
  const ux = f.up[0] - f.ox, uz = f.up[1] - f.oz;
  if (f.degraus?.includes("abaixo")) for (const g of stairDown(i + 5)) parts.push(shift(g, ux, 0, uz));
  if (!mao || f.degraus?.includes("sobe")) for (const g of stairUp()) parts.push(shift(g, ux, 0, uz));
  lights.push({ x: f.up[0], y: 0.8, z: f.up[1], r: 4.4, seed: 0 });
  // claridade que desce pela escada
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.4), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }".replace("modelViewMatrix", "viewMatrix * modelMatrix"), fragmentShader: "varying vec2 u; void main(){ float x = abs(u.x * 2.0 - 1.0) / mix(0.95, 0.5, u.y); float a = smoothstep(1.0, 0.1, x) * smoothstep(0.0, 0.25, u.y) * smoothstep(1.0, 0.45, u.y); gl_FragColor = vec4(vec3(0.8, 0.88, 1.0) * a * 0.3, 1.0); }" }));
  beam.position.set(f.up[0], 1.5, f.up[1] - 0.2);
  beam.rotation.x = -0.7;
  beam.renderOrder = 4;
  group.add(beam);
  if (f.id === "prova" || (mao && f.depth === -1)) beam.visible = false;
  if (mao) {
    const brilho: Geo[] = [], escuro: Geo[] = [], pp: number[] = [], pc4: number[] = [], pix: number[] = [], cor = new THREE.Color();
    montaMina(f, {
      parts, brilho, escuro,
      luz: (x, y, z, r) => void lights.push({ x: f.ox + x, y, z: f.oz + z, r, seed: 0 }),
      chama: flame,
      gira(g, p, eixo, v) {
        const m = add(merge(g));
        m.position.set(f.ox + p[0], p[1], f.oz + p[2]);
        giros.push({ obj: m, eixo, v });
      },
      espalha(x, z, w, d, c, op, sem) {
        // pó no chão: miolo cheio e beira que some, sem recorte
        const n = pp.length / 3, A = 18, anel = [[0, 1], [0.45, 0.85], [0.75, 0.4], [1, 0]];
        cor.set(c);
        for (const [R, al] of anel) for (let a = 0; a < A; a++) {
          const t = (a / A) * 6.2832, q = R * (0.82 + 0.13 * Math.sin(t * 3 + sem) + 0.09 * Math.sin(t * 5 + sem * 2.7));
          pp.push(f.ox + x + Math.cos(t) * q * w, 0.018, f.oz + z + Math.sin(t) * q * d), pc4.push(cor.r, cor.g, cor.b, al * op);
        }
        for (let k = 0; k < 3; k++) for (let a = 0; a < A; a++) { const p = n + k * A + a, o = n + k * A + ((a + 1) % A); pix.push(p, o, p + A, o, o + A, p + A); }
      },
      claro(x, z, w, d, k = 1) {
        // o dia entrando pela boca: mancha clara no chão, mais forte perto da saída
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec2 u; uniform float k; void main(){ float a = pow(clamp(1.0 - u.y, 0.0, 1.0), 1.6) * smoothstep(0.0, 0.06, u.y + (1.0 - k)) * smoothstep(0.0, 0.25, u.x) * smoothstep(1.0, 0.75, u.x); gl_FragColor = vec4(vec3(1.0, 0.94, 0.78) * a * k * 0.75, 1.0); }", uniforms: { k: { value: k } } }));
        m.position.set(f.ox + x, 0.13, f.oz + z);
        m.renderOrder = 4;
        group.add(m);
      },
    });
    if (pix.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pp, 3)), g.setAttribute("color", new THREE.Float32BufferAttribute(pc4, 4)), g.setAttribute("normal", new THREE.Float32BufferAttribute(pp.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3)), g.setIndex(pix);
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
      m.renderOrder = -4, m.frustumCulled = false, m.receiveShadow = true, m.userData.soft = true;
      group.add(m);
    }
    if (brilho.length) add(merge(brilho.map((g) => (g.index ? g.toNonIndexed() : g))), new THREE.MeshLambertMaterial(fund ? { color: "#ff7414", emissive: "#a03a04", flatShading: false } : { color: "#ffa02a", emissive: "#6a2c02", flatShading: true }), false);
    if (escuro.length) add(merge(escuro), new THREE.MeshLambertMaterial({ color: "#6a4a9a", emissive: "#2e1650", flatShading: true }), false);
  }
  if (f.down && f.degraus?.includes("acima")) {
    for (const g of stairUp()) parts.push(shift(g, f.down[0] - f.ox, 0, f.down[1] - f.oz));
    lights.push({ x: f.down[0], y: 1, z: f.down[1], r: 3.4, seed: 0 });
  }
  if (f.down && (!mao || f.degraus?.includes("desce"))) {
    for (const g of stairDown(i + 3)) parts.push(shift(g, f.down[0] - f.ox, 0, f.down[1] - f.oz));
    lights.push({ x: f.down[0], y: 0.3, z: f.down[1], r: 2.4, seed: 0 });
  }
  // mureta: uma pedra em cada lado de quadrado em que a água encontra o chão
  for (const [a, b, q, d] of f.agua ?? []) for (let z = b; z <= d; z++) for (let x = a; x <= q; x++) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const X = x + i, Z = z + j;
    if (f.open[Z * FS + X] !== 1 || f.agua!.some(([l, m, n, o]) => X >= l && X <= n && Z >= m && Z <= o)) continue;
    if (Math.abs(ux - x) < 3 && Math.abs(uz - z) < 2) continue; // a escada da chegada
    parts.push(pc(box(i ? 0.3 : 1.02, 0.24 + ((x * 7 + z * 3) % 3) * 0.02, i ? 1.02 : 0.3, 0.05), "#6f766e", [x + i * 0.42, 0.1, z + j * 0.42], { surf: SURF.pedra, top: "#a3aa9c", seed: x + z }));
  }
  add(merge(parts));
  if (glow.length) add(merge(glow), new THREE.MeshLambertMaterial({ color: "#3f8fae", emissive: "#12506e", flatShading: true }), false);
  if (web.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(web, 3));
    const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: "#d8d4c8", transparent: true, opacity: 0.55 }));
    l.position.set(f.ox, 0, f.oz);
    l.frustumCulled = false;
    group.add(l);
  }

  // --- minimapa
  const map = document.createElement("canvas");
  map.width = map.height = FS;
  const c = map.getContext("2d")!;
  c.fillStyle = "#120f12";
  c.fillRect(0, 0, FS, FS);
  for (let z = 0; z < FS; z++)
    for (let x = 0; x < FS; x++) {
      if (!open(x, z) && dp(x, z) > 1 && !patio) continue;
      c.fillStyle = patio && (open(x, z) ? f.ceu!.some(([a, b, q, d]) => x >= a && x <= q && z >= b && z <= d) : dp(x, z) > 1) ? (open(x, z) ? (seco ? "#a88a62" : "#86754f") : seco ? "#8a6c4c" : "#4e5c34") : !open(x, z) ? "#3a3436" : mad ? "#8a6c4a" : f.agua?.some(([a, b, q, d]) => x >= a && x <= q && z >= b && z <= d) ? "#3f6a68" : tabuado ? "#8a7a62" : crypt ? "#7d7770" : f.style === "terra" || f.style === "cava" || porao ? "#7a6248" : "#6d665e";
      c.fillRect(x, z, 1, 1);
    }
  c.fillStyle = "#7ad0ff";
  c.fillRect(ux, uz, 2, 2);
  c.fillStyle = "#ffb040";
  if (f.down) c.fillRect(f.down[0] - f.ox, f.down[1] - f.oz, 2, 2);

  const s: CaveScene = { group, lights, flames, map, floor: f, giros, agua: f.agua ? agua(f, group) : null };
  cache.set(i, s);
  return s;
}

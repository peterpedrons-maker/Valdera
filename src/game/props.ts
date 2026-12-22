import * as THREE from "three";
import { DETAIL } from "./detail";
import { terrainH } from "../sim/terrain";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Modelos de cenário em low-poly facetado (faces chapadas + cor por vértice). Com o cel shading
// e o contorno do render, isso vira pixel art nítida — bem melhor que as bolhas esculpidas.

type V3 = [number, number, number];
export interface PieceOpts {
  p?: V3; // posição
  r?: V3; // rotação (euler)
  s?: V3 | number; // escala
  jitter?: number; // deformação dos vértices (formas orgânicas)
  seed?: number;
  top?: string; // cor no topo da peça (gradiente vertical)
  vary?: number; // variação de tom por face
  moss?: string; // cor nas faces voltadas pra cima
  tex?: number; // camada de textura de detalhe (DETAIL.*); sem isso, escolhe pela cor
}

// textura de detalhe pela cor da peça (cinza = pedra, verde = folhagem, marrom = madeira...)
const hsl = { h: 0, s: 0, l: 0 };
function texFor(color: string): number {
  new THREE.Color(color).getHSL(hsl);
  const h = hsl.h * 360;
  if (hsl.l > 0.86) return DETAIL.plaster;
  if (hsl.s < 0.16) return DETAIL.stone;
  if (h >= 70 && h <= 170) return DETAIL.foliage;
  if (h >= 15 && h < 48) return hsl.l < 0.5 ? DETAIL.wood : DETAIL.grass;
  if (h >= 48 && h < 70) return DETAIL.grass;
  return DETAIL.cloth;
}

export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// hash de posição: vértices repetidos (geometria sem índice) se deformam igual, sem rachar a malha
function hash3(x: number, y: number, z: number, seed: number) {
  const k = Math.round(x * 1000) * 73856093 ^ Math.round(y * 1000) * 19349663 ^ Math.round(z * 1000) * 83492791 ^ seed * 2654435761;
  const r = rng(k);
  return [r() - 0.5, r() - 0.5, r() - 0.5];
}

const tmpC = new THREE.Color();
const tmpC2 = new THREE.Color();

export function piece(src: THREE.BufferGeometry, color: string, o: PieceOpts = {}): THREE.BufferGeometry {
  let g = src.index ? src.toNonIndexed() : src.clone();
  g.deleteAttribute("uv");
  g.deleteAttribute("normal");
  const pos = g.attributes.position as THREE.BufferAttribute;
  const seed = o.seed ?? 1;
  if (o.jitter) {
    for (let i = 0; i < pos.count; i++) {
      const [a, b, c] = hash3(pos.getX(i), pos.getY(i), pos.getZ(i), seed);
      pos.setXYZ(i, pos.getX(i) + a * o.jitter, pos.getY(i) + b * o.jitter, pos.getZ(i) + c * o.jitter);
    }
  }
  const s = o.s === undefined ? [1, 1, 1] : typeof o.s === "number" ? [o.s, o.s, o.s] : o.s;
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...(o.p ?? [0, 0, 0])),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r ?? [0, 0, 0]))),
    new THREE.Vector3(s[0], s[1], s[2]),
  );
  // gradiente vertical medido antes de posicionar (em coordenadas da própria peça)
  g.computeBoundingBox();
  const bb = g.boundingBox!;
  const ys = Array.from({ length: pos.count }, (_, i) => (pos.getY(i) - bb.min.y) / Math.max(1e-4, bb.max.y - bb.min.y));
  g.applyMatrix4(m);
  g.computeVertexNormals();
  const nrm = g.attributes.normal as THREE.BufferAttribute;
  const col = new Float32Array(pos.count * 3);
  const base = new THREE.Color(color);
  const top = o.top ? new THREE.Color(o.top) : null;
  const moss = o.moss ? new THREE.Color(o.moss) : null;
  const r = rng(seed * 7 + 3);
  const vary = o.vary ?? 0.08;
  for (let f = 0; f < pos.count; f += 3) {
    const k = 1 - vary / 2 + r() * vary;
    const mossy = moss && nrm.getY(f) > 0.55 && r() < 0.8;
    for (let v = f; v < f + 3; v++) {
      tmpC.copy(base);
      if (top) tmpC.lerp(tmpC2.copy(top), ys[v]);
      if (mossy) tmpC.lerp(moss!, 0.65);
      tmpC.multiplyScalar(k);
      col[v * 3] = tmpC.r;
      col[v * 3 + 1] = tmpC.g;
      col[v * 3 + 2] = tmpC.b;
    }
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setAttribute("tex", new THREE.BufferAttribute(new Float32Array(pos.count).fill(o.tex ?? texFor(color)), 1));
  return g;
}

export const merge = (parts: THREE.BufferGeometry[]) => mergeGeometries(parts, false)!;

const ico = (r: number, d = 1) => new THREE.IcosahedronGeometry(r, d);
const cyl = (rt: number, rb: number, h: number, seg = 6) => new THREE.CylinderGeometry(rt, rb, h, seg, 1);

// ------------------------------------------------------------------ árvores
// vitória-régia / nenúfar: folha redonda com um corte, às vezes com flor
export function lilyGeo(seed: number): THREE.BufferGeometry {
  const r = rng(seed);
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) {
    const x = (r() - 0.5) * 0.9, z = (r() - 0.5) * 0.9, s = 0.22 + r() * 0.12;
    const pad = new THREE.CylinderGeometry(s, s, 0.02, 9, 1, false, 0.4, Math.PI * 2 - 0.4);
    parts.push(piece(pad, "#3e7a34", { p: [x, 0, z], r: [0, r() * 6, 0], top: "#6aa848", seed: seed + i, vary: 0.12 }));
  }
  if (seed % 2 === 0) {
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * 6.28;
      parts.push(piece(new THREE.OctahedronGeometry(0.06, 0), "#f2c8dc", { p: [0.15 + Math.cos(a) * 0.06, 0.05, 0.1 + Math.sin(a) * 0.06], r: [0, -a, 0.6], s: [1.4, 0.6, 0.8], seed: k }));
    }
    parts.push(piece(ico(0.035, 0), "#ffd85a", { p: [0.15, 0.07, 0.1] }));
  }
  return merge(parts);
}

export function mushroomGeo(seed: number): THREE.BufferGeometry {
  const r = rng(seed);
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) {
    const x = (r() - 0.5) * 0.4, z = (r() - 0.5) * 0.4, s = 0.6 + r() * 0.6;
    parts.push(piece(cyl(0.035, 0.045, 0.14, 5), "#efe6d2", { p: [x, 0.07 * s, z], s, seed: i }));
    parts.push(piece(new THREE.SphereGeometry(0.11, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), "#c83a2e", { p: [x, 0.13 * s, z], s, top: "#e85a3e", seed: i }));
    parts.push(piece(ico(0.022, 0), "#fff4e4", { p: [x + 0.04 * s, 0.2 * s, z], seed: i }));
  }
  return merge(parts);
}

export function stumpGeo(seed: number): THREE.BufferGeometry {
  return merge([
    piece(cyl(0.3, 0.38, 0.45, 8), "#5e4129", { p: [0, 0.22, 0], top: "#6e4c30", jitter: 0.04, seed, tex: DETAIL.bark }),
    piece(cyl(0.27, 0.27, 0.02, 8), "#c8a06a", { p: [0, 0.455, 0], seed }),
    piece(cyl(0.14, 0.14, 0.025, 8), "#a87e4e", { p: [0, 0.46, 0], seed }),
  ]);
}

export function logGeo(seed: number): THREE.BufferGeometry {
  return merge([
    piece(cyl(0.22, 0.24, 2.2, 8), "#5e4129", { p: [0, 0.22, 0], r: [0, 0, Math.PI / 2], jitter: 0.03, seed, moss: "#6c8c44", tex: DETAIL.bark }),
    piece(cyl(0.2, 0.2, 0.02, 8), "#c8a06a", { p: [1.11, 0.22, 0], r: [0, 0, Math.PI / 2], seed }),
  ]);
}

export function hayGeo(seed: number): THREE.BufferGeometry {
  return merge([
    piece(cyl(0.55, 0.55, 1.0, 10), "#c8a24a", { p: [0, 0.55, 0], r: [Math.PI / 2, 0, 0], jitter: 0.03, seed, vary: 0.12 }),
    piece(cyl(0.56, 0.56, 0.06, 10), "#8a6a30", { p: [0, 0.55, 0.2], r: [Math.PI / 2, 0, 0], seed }),
    piece(cyl(0.56, 0.56, 0.06, 10), "#8a6a30", { p: [0, 0.55, -0.2], r: [Math.PI / 2, 0, 0], seed }),
  ]);
}

export function scarecrowGeo(): THREE.BufferGeometry {
  return merge([
    piece(new THREE.BoxGeometry(0.1, 2.0, 0.1), "#6e4c30", { p: [0, 1.0, 0] }),
    piece(new THREE.BoxGeometry(1.5, 0.08, 0.08), "#6e4c30", { p: [0, 1.45, 0] }),
    piece(new THREE.BoxGeometry(0.55, 0.62, 0.3), "#a84a3a", { p: [0, 1.32, 0], jitter: 0.03, top: "#c85a46" }),
    piece(new THREE.BoxGeometry(0.42, 0.2, 0.2), "#a84a3a", { p: [0.42, 1.45, 0], r: [0, 0, -0.1] }),
    piece(new THREE.BoxGeometry(0.42, 0.2, 0.2), "#a84a3a", { p: [-0.42, 1.45, 0], r: [0, 0, 0.1] }),
    piece(ico(0.2, 1), "#e8d8a0", { p: [0, 1.82, 0], jitter: 0.03 }),
    piece(new THREE.ConeGeometry(0.42, 0.34, 8), "#d8b45a", { p: [0, 2.03, 0], top: "#ecd078", jitter: 0.03 }),
    piece(cyl(0.42, 0.42, 0.03, 8), "#c89a44", { p: [0, 1.95, 0] }),
    piece(ico(0.06, 0), "#e8c868", { p: [0.68, 1.4, 0.05] }),
    piece(ico(0.06, 0), "#e8c868", { p: [-0.68, 1.4, 0.05] }),
  ]);
}

// ------------------------------------------------------------------ objetos de vila e estrada
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const WOOD = "#7a5634", WOOD_T = "#94704a", WOOD_D = "#5e4129", IRON = "#4a4a54";

export function crateGeo(seed: number): THREE.BufferGeometry {
  const s = 0.62;
  const parts = [piece(box(s, s, s), "#9a7048", { p: [0, s / 2, 0], top: "#b08458", seed, vary: 0.1 })];
  // ripas cruzadas e quinas escuras
  for (const z of [s / 2 + 0.01, -s / 2 - 0.01]) {
    parts.push(piece(box(0.07, s * 1.25, 0.03), WOOD_D, { p: [0, s / 2, z], r: [0, 0, 0.78] }));
    parts.push(piece(box(s + 0.02, 0.07, 0.03), WOOD_D, { p: [0, 0.04, z] }));
    parts.push(piece(box(s + 0.02, 0.07, 0.03), WOOD_D, { p: [0, s - 0.04, z] }));
  }
  return merge(parts);
}

export function barrelGeo(seed: number): THREE.BufferGeometry {
  const parts = [
    piece(new THREE.CylinderGeometry(0.3, 0.3, 0.85, 10, 3), "#8a6038", { p: [0, 0.43, 0], top: "#a87a4a", seed, vary: 0.12 }),
    piece(new THREE.CylinderGeometry(0.29, 0.29, 0.02, 10), "#6e4c30", { p: [0, 0.86, 0] }),
  ];
  // barriga do barril
  const b = parts[0].attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < b.count; i++) {
    const y = b.getY(i) - 0.43;
    const k = 1 + 0.12 * (1 - (y / 0.425) ** 2);
    b.setX(i, b.getX(i) * k);
    b.setZ(i, b.getZ(i) * k);
  }
  parts[0].computeVertexNormals();
  for (const y of [0.12, 0.74]) parts.push(piece(new THREE.CylinderGeometry(0.33, 0.33, 0.06, 10), IRON, { p: [0, y, 0], top: "#6a6a76", tex: DETAIL.metal }));
  return merge(parts);
}

export function woodpileGeo(seed: number): THREE.BufferGeometry {
  const r = rng(seed);
  const parts: THREE.BufferGeometry[] = [];
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 4 - row; i++) {
      const x = (i - (3 - row) / 2) * 0.3;
      parts.push(piece(cyl(0.14, 0.14, 1.2, 7), "#6e4c30", { p: [x, 0.14 + row * 0.25, (r() - 0.5) * 0.1], r: [Math.PI / 2, 0, 0], seed: seed + row * 5 + i }));
      parts.push(piece(cyl(0.12, 0.12, 0.02, 7), "#d0a86e", { p: [x, 0.14 + row * 0.25, 0.61], r: [Math.PI / 2, 0, 0] }));
    }
  parts.push(piece(box(0.6, 0.5, 0.6), "#7a5a3a", { p: [0.95, 0.25, 0], top: "#c8a06a" })); // cepo
  parts.push(piece(box(0.05, 0.5, 0.05), WOOD_D, { p: [0.95, 0.65, 0], r: [0, 0, 0.3] })); // cabo do machado
  parts.push(piece(box(0.18, 0.12, 0.04), "#8a8a96", { p: [1.02, 0.86, 0], r: [0, 0, 0.3] }));
  return merge(parts);
}

// poste de lampião (a chama/luz vem à parte)
export function lampPostGeo(): THREE.BufferGeometry {
  return merge([
    piece(box(0.4, 0.2, 0.4), "#7a7480", { p: [0, 0.1, 0], top: "#9a96a2" }),
    piece(cyl(0.06, 0.08, 2.4, 6), WOOD_D, { p: [0, 1.3, 0], top: WOOD }),
    piece(box(0.6, 0.06, 0.06), WOOD_D, { p: [0.25, 2.4, 0] }),
    piece(box(0.26, 0.3, 0.26), IRON, { p: [0.5, 2.15, 0], top: "#6a6a76" }),
    piece(box(0.18, 0.2, 0.18), "#ffd88a", { p: [0.5, 2.13, 0] }),
    piece(new THREE.ConeGeometry(0.22, 0.16, 4), IRON, { p: [0.5, 2.38, 0], r: [0, Math.PI / 4, 0] }),
  ]);
}

// pequeno oratório de beira de estrada
export function shrineGeo(): THREE.BufferGeometry {
  return merge([
    piece(box(0.9, 0.3, 0.7), "#7a7c88", { p: [0, 0.15, 0], top: "#9a9caa", jitter: 0.03, moss: "#6c8c44" }),
    piece(box(0.6, 1.2, 0.45), "#8a8c98", { p: [0, 0.9, 0], top: "#a8aab4", jitter: 0.02 }),
    piece(box(0.36, 0.5, 0.1), "#3a3440", { p: [0, 1.05, 0.2] }),
    piece(new THREE.OctahedronGeometry(0.1, 0), "#f0c84a", { p: [0, 1.05, 0.26], s: [1, 1.3, 0.4] }),
    piece(new THREE.ConeGeometry(0.55, 0.45, 4), "#8a3a2e", { tex: DETAIL.shingle, p: [0, 1.72, 0], r: [0, Math.PI / 4, 0], top: "#b04a36" }),
    piece(ico(0.08, 0), "#f4f2ee", { p: [0.25, 0.36, 0.3] }),
    piece(ico(0.07, 0), "#ffd65a", { p: [-0.22, 0.35, 0.28] }),
    piece(cyl(0.04, 0.04, 0.12, 5), "#efe6d2", { p: [0.05, 0.36, 0.3] }),
  ]);
}

// barco a remo virado pro lado
export function boatGeo(): THREE.BufferGeometry {
  // casco: fundo chato + costados inclinados + proa em cunha (tudo fechado)
  const parts: THREE.BufferGeometry[] = [];
  parts.push(piece(box(0.9, 0.08, 2.2), "#5e4129", { p: [0, 0.1, -0.2] }));
  for (const sx of [-1, 1]) parts.push(piece(box(0.08, 0.45, 2.3), "#7a5634", { p: [sx * 0.5, 0.32, -0.2], r: [0, 0, sx * -0.35], top: "#9a7048" }));
  parts.push(piece(box(1.1, 0.45, 0.08), "#7a5634", { p: [0, 0.32, -1.35], r: [0.3, 0, 0], top: "#9a7048" }));
  const bow = new THREE.ConeGeometry(0.62, 1.0, 4, 1);
  parts.push(piece(bow, "#7a5634", { p: [0, 0.32, 1.35], r: [Math.PI / 2, Math.PI / 4, 0], s: [1, 1, 0.75], top: "#9a7048" }));
  parts.push(piece(box(1.05, 0.06, 0.28), WOOD_T, { p: [0, 0.45, 0.2] }));
  parts.push(piece(box(1.05, 0.06, 0.28), WOOD_T, { p: [0, 0.45, -0.8] }));
  parts.push(piece(box(0.06, 0.06, 2.0), WOOD_D, { p: [0.15, 0.5, -0.2], r: [0, 0.25, 0] }));
  parts.push(piece(box(0.2, 0.04, 0.5), WOOD_D, { p: [0.37, 0.5, 0.75], r: [0, 0.25, 0] }));
  return merge(parts);
}

// ------------------------------------------------------------------ texturas pintadas pixel a pixel

function hex(c: string): [number, number, number] {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// ruído de valor suave (pra manchas grandes de cor)
function makeNoise(seed: number) {
  const r = rng(seed);
  const P = Array.from({ length: 512 }, () => r());
  const h = (i: number, j: number) => P[(((i * 157) ^ (j * 311)) >>> 0) & 511];
  const sm = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const i = Math.floor(x), j = Math.floor(y);
    const fx = sm(x - i), fy = sm(y - j);
    const a = h(i, j), b = h(i + 1, j), c = h(i, j + 1), d = h(i + 1, j + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}

export interface GroundFns {
  nearestRoad: (x: number, z: number) => { d: number; w: number; kind: string };
  water: (x: number, z: number) => { depth: number; bank: number };
  inWheat: (x: number, z: number) => boolean;
  forest: (x: number, z: number) => number; // 0..1
  plaza: (x: number, z: number) => number; // 0..1 (terra batida perto do portão)
  biome: (x: number, z: number) => { autumn: number; dark: number; dry: number; lush: number; waste: number };
  ao: (x: number, z: number) => number; // 0..1 (sombra de contato de árvores, casas e pedras)
}

const PAL = {
  grass: ["#33582b", "#416a33", "#4f7d3b", "#5e8f47", "#72a256"].map(hex),
  forestG: ["#25431f", "#2d5126", "#365e2d", "#406b33", "#4c783b"].map(hex),
  dirt: ["#644428", "#795634", "#8e6a42", "#a37e50", "#b89262"].map(hex),
  soil: ["#5e4430", "#6c5038", "#7a5c40", "#8a6a48"].map(hex),
  sand: ["#a8966a", "#b8a678", "#c8b688"].map(hex),
  bed: ["#22383e", "#2a4448", "#325050", "#3a5c58"].map(hex),
  wet: ["#5a5e48", "#6a6c52", "#7a7a5c", "#8c8a68"].map(hex),
  pebble: [hex("#8a8690"), hex("#a8a4ae"), hex("#6a6670")],
  flowers: ["#f4f2ee", "#ffd65a", "#f49ac2", "#9ab8ff"].map(hex),
  leaf: ["#b0642a", "#d08a34", "#8e4424", "#c8a03c"].map(hex),
  waste: ["#5e5648", "#746a58", "#8a7e68", "#a09478"].map(hex),
  rock: ["#5a524c", "#6e655c", "#857a6e", "#9c9184"].map(hex),
};
const NOISE = [makeNoise(3), makeNoise(7), makeNoise(11)];

// hash de texel: aleatório estável por posição no mundo (os blocos podem ser pintados em qualquer ordem)
function th(x: number, z: number) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Pinta as linhas [row0, row1) de um bloco de chão que começa em (x0, z0) e mede `size` metros.
// Pintura "à mão" lisa, na linha dos MMOs 3D antigos: manchas grandes de cor (grama mais seca ou
// mais viçosa), clareiras de terra, sombreado suave que finge ondulação do terreno, e bordas
// misturadas (estrada → grama, campo → mata) em vez de cortes secos.
const sm01 = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};
export function paintGround(d: Uint8ClampedArray, N: number, x0: number, z0: number, size: number, row0: number, row1: number, f: GroundFns) {
  const [n1, n2, n3] = NOISE;
  const tpm = N / size; // texels por metro
  const C = [0, 0, 0], T = [0, 0, 0];
  // amostra contínua da paleta (sem pontilhado)
  const samp = (pal: [number, number, number][], v: number, out: number[]) => {
    const t = Math.max(0, Math.min(0.999, v)) * (pal.length - 1);
    const i = Math.floor(t), k = t - i;
    const a = pal[i], b2 = pal[Math.min(pal.length - 1, i + 1)];
    out[0] = a[0] + (b2[0] - a[0]) * k;
    out[1] = a[1] + (b2[1] - a[1]) * k;
    out[2] = a[2] + (b2[2] - a[2]) * k;
  };
  const mixTo = (out: number[], c: ArrayLike<number>, w: number) => {
    out[0] += (c[0] - out[0]) * w;
    out[1] += (c[1] - out[1]) * w;
    out[2] += (c[2] - out[2]) * w;
  };
  const put = (i: number, c: number[], mul: number) => {
    d[i] = c[0] * mul;
    d[i + 1] = c[1] * mul;
    d[i + 2] = c[2] * mul;
    d[i + 3] = 255;
  };
  const DRY = hex("#b8a452"), LUSH = hex("#3f7a3e"), LITTER = hex("#6e5a36"), LUSH2 = hex("#4f9a3c"), MOSS = hex("#3a5a2a"), OLIVE = hex("#8a8238");
  // altura do relevo numa grade de 1 m (barato) — morro mais seco, encosta com pedra
  const GH = Math.ceil(size) + 3;
  const hg = new Float32Array(GH * GH);
  for (let j = 0; j < GH; j++) for (let k = 0; k < GH; k++) hg[j * GH + k] = terrainH(x0 - 1 + k, z0 - 1 + j);
  // biomas na mesma grade (5 pesos por ponto)
  const bg = new Float32Array(GH * GH * 5);
  let anyB = false;
  for (let j = 0; j < GH; j++)
    for (let k = 0; k < GH; k++) {
      const b = f.biome(x0 - 1 + k, z0 - 1 + j), o = (j * GH + k) * 5;
      bg[o] = b.autumn;
      bg[o + 1] = b.dark;
      bg[o + 2] = b.dry;
      bg[o + 3] = b.lush;
      bg[o + 4] = b.waste;
      anyB ||= b.autumn + b.dark + b.dry + b.lush + b.waste > 0;
    }
  const B = [0, 0, 0, 0, 0];
  const biomeAt = (x: number, z: number) => {
    const fx = x - x0 + 1, fz = z - z0 + 1;
    const k = Math.min(GH - 2, Math.max(0, Math.floor(fx))), j = Math.min(GH - 2, Math.max(0, Math.floor(fz)));
    const u = fx - k, v = fz - j, o = (j * GH + k) * 5, o2 = o + GH * 5;
    for (let q = 0; q < 5; q++) B[q] = (bg[o + q] * (1 - u) + bg[o + 5 + q] * u) * (1 - v) + (bg[o2 + q] * (1 - u) + bg[o2 + 5 + q] * u) * v;
  };
  const hAt = (x: number, z: number) => {
    const fx = x - x0 + 1, fz = z - z0 + 1;
    const k = Math.min(GH - 2, Math.max(0, Math.floor(fx))), j = Math.min(GH - 2, Math.max(0, Math.floor(fz)));
    const u = fx - k, v = fz - j;
    const a = hg[j * GH + k], b = hg[j * GH + k + 1], c = hg[(j + 1) * GH + k], d2 = hg[(j + 1) * GH + k + 1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d2) * u * v;
  };
  for (let row = row0; row < row1; row++) {
    const z = z0 + ((row + 0.5) / N) * size;
    const gz = Math.round(z * tpm);
    for (let col = 0; col < N; col++) {
      const x = x0 + ((col + 0.5) / N) * size;
      const gx = Math.round(x * tpm);
      const i = (row * N + col) * 4;
      const q = th(gx, gz);
      const grain = (q - 0.5) * 0.07;
      const big = n1(x / 7, z / 7) * 0.6 + n2(x / 2.2, z / 2.2) * 0.3 + n3(x / 0.7, z / 0.7) * 0.1;
      // sombreado suave que imita ondulação do terreno (luz e sombra largas)
      const shade = 1 + (n1(x / 19, z / 19) - 0.5) * 0.2 + (n2(x / 6.5, z / 6.5) - 0.5) * 0.12;
      const w = f.water(x, z);
      if (w.depth > 0) {
        if (w.depth < 0.42 + (n3(x * 1.5, z * 1.5) - 0.5) * 0.12) {
          samp(PAL.wet, 0.75 - w.depth * 1.2 + (big - 0.5) * 0.5 + grain, C);
          if (q < 0.04) mixTo(C, PAL.pebble[Math.floor(th(gz, gx) * 3)], 0.7);
        } else samp(PAL.bed, 0.75 - w.depth * 0.7 + (big - 0.5) * 0.4 + grain, C);
        put(i, C, 1);
        continue;
      }
      // --- grama (base de todo chão seco): mancha grande + tufos médios + grão fino
      const fe = f.forest(x, z) + (n2(x / 2.5, z / 2.5) - 0.5) * 0.35;
      samp(PAL.grass, 0.5 + (n1(x / 9, z / 9) - 0.5) * 0.9 + (n3(x / 1.3, z / 1.3) - 0.5) * 0.4 + grain, C);
      // regiões mais secas (amareladas) e mais viçosas, em escala de dezenas de metros
      const dry = sm01((n2(x / 42 + 30, z / 42 - 11) - 0.45) * 3);
      mixTo(C, DRY, dry * 0.32);
      mixTo(C, LUSH, (1 - dry) * sm01((n1(x / 33 - 7, z / 33 + 5) - 0.5) * 3) * 0.25);
      // bioma: puxa a grama inteira pra cor da área
      if (anyB) {
        biomeAt(x, z);
        mixTo(C, DRY, B[2] * (0.42 + (big - 0.5) * 0.5));
        mixTo(C, LUSH2, B[3] * 0.45);
        mixTo(C, MOSS, B[1] * 0.5);
        mixTo(C, OLIVE, B[0] * 0.4);
      }
      // chão de mata: mistura gradual, mais escuro, com folhas secas
      const fw = sm01((fe - 0.32) / 0.35);
      if (fw > 0) {
        samp(PAL.forestG, 0.5 + (big - 0.5) * 0.9 + grain, T);
        mixTo(C, T, fw);
        mixTo(C, LITTER, fw * sm01((n3(x / 1.7 + 9, z / 1.7) - 0.55) * 4) * 0.55);
      }
      // relevo: alto do morro mais seco/dourado; encosta íngreme mostra pedra e terra
      {
        const hh = hAt(x, z);
        const slope = Math.hypot(hAt(x + 0.5, z) - hAt(x - 0.5, z), hAt(x, z + 0.5) - hAt(x, z - 0.5));
        mixTo(C, DRY, sm01((hh - 2.5) / 6) * 0.35 * (1 - fw * 0.6));
        const rock = sm01((slope - 0.44) / 0.34 + (n3(x / 2, z / 2) - 0.5) * 0.6);
        if (rock > 0) {
          samp(PAL.rock, 0.45 + (big - 0.5) * 0.8 + grain, T);
          mixTo(C, T, rock * 0.85);
        }
      }
      if (anyB) {
        // tapete de folhas de outono (folhas inteiras, em grupos de texels)
        if (B[0] > 0.02) {
          const lq = th(gx >> 1, gz >> 1);
          const dens = B[0] * (0.05 + fw * 0.26) * (0.45 + n3(x / 2.4, z / 2.4) * 1.1);
          if (lq < dens) mixTo(C, PAL.leaf[Math.floor(th(gz >> 1, gx >> 1) * 4)], 0.7);
        }
        // terra pisada e cinzenta da toca
        if (B[4] > 0) {
          samp(PAL.waste, 0.45 + (big - 0.5) * 0.9 + grain, T);
          mixTo(C, T, sm01(B[4] * 1.5 + (n2(x / 3, z / 3) - 0.6) * 1.2) * 0.8);
        }
      }
      // clareiras de terra no meio do campo
      const patch = sm01((n2(x / 7 + 77, z / 7 + 13) - 0.74) * 7) * (1 - fw);
      if (patch > 0) {
        samp(PAL.dirt, 0.45 + (big - 0.5) * 0.6 + grain, T);
        mixTo(C, T, patch * 0.85);
      }
      // --- estrada / trilha com borda misturada e grama pisada em volta
      const rd = f.nearestRoad(x, z);
      const edge = rd.w - 0.1 + (n3(x * 1.3, z * 1.3) - 0.5) * (rd.kind === "path" ? 0.45 : 0.7);
      const roadW = sm01((edge + 0.25 - rd.d) / 0.5);
      if (roadW > 0) {
        let v = 0.45 + (big - 0.5) * 0.55 + (1 - Math.min(1, rd.d / edge)) * 0.15 + grain;
        if (rd.kind !== "path") v -= 0.22 * sm01(1 - Math.abs(rd.d - rd.w * 0.33) / 0.18); // sulcos das rodas
        samp(PAL.dirt, v, T);
        if (q < 0.02 * roadW) mixTo(T, PAL.pebble[Math.floor(th(gz, gx) * 3)], 0.8);
        mixTo(C, T, roadW);
      } else if (rd.d < edge + 0.9) mixTo(C, LITTER, (1 - (rd.d - edge) / 0.9) * 0.18);
      // --- margem de areia
      if (w.bank > 0) {
        samp(PAL.sand, 0.5 + (big - 0.5) * 0.8 + grain, T);
        mixTo(C, T, sm01(w.bank * 1.3 + (n3(x * 2, z * 2) - 0.5) * 0.5));
      }
      // --- terra batida em frente ao portão
      const plaza = f.plaza(x, z);
      if (plaza > 0) {
        samp(PAL.dirt, 0.5 + (big - 0.5) * 0.7 + grain, T);
        mixTo(C, T, sm01(plaza * 1.6 + (n3(x * 2, z * 2) - 0.5) * 0.6));
      }
      // --- terra arada em fileiras
      if (f.inWheat(x, z)) {
        const furrow = Math.abs(((z % 0.7) + 0.7) % 0.7 - 0.35) / 0.35;
        samp(PAL.soil, 0.25 + furrow * 0.55 + (big - 0.5) * 0.3 + grain, C);
      }
      // florzinhas soltas no campo aberto
      if (fw < 0.3 && roadW < 0.1 && q < 0.004 && n2(x / 3, z / 3) > 0.55) mixTo(C, PAL.flowers[Math.floor(th(gz, gx) * PAL.flowers.length)], 0.85);
      put(i, C, shade * (1 - f.ao(x, z) * 0.55));
    }
  }
}

// Caixa com UV em metros (a textura repete a cada `tile` metros, contínua entre peças vizinhas)
export function texturedBox(w: number, h: number, dd: number, at: THREE.Vector3, tile: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, dd);
  g.translate(at.x, at.y, at.z);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (Math.abs(n.getX(i)) > 0.5) uv.setXY(i, z / tile, y / tile);
    else if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, x / tile, z / tile);
    else uv.setXY(i, x / tile, y / tile);
  }
  return g;
}

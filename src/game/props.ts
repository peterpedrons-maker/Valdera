import { campoAlto } from "./campo";
import * as THREE from "three";
import { DETAIL } from "./detail";
import { ALONG, SURF, SURF_M } from "./surface";
import { terrainBase } from "../sim/terrain";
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
  at?: [number, number]; // deslocamento fixo da textura (peças que precisam emendar)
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

// as peças antigas falam em DETAIL; o cenário usa as superfícies do padrão visual (surface.ts)
const FROM_DETAIL: Record<number, number> = {
  [DETAIL.bark]: SURF.casca, [DETAIL.stone]: SURF.pedra, [DETAIL.wood]: SURF.madeira, [DETAIL.grass]: SURF.palha, [DETAIL.cloth]: SURF.pano, [DETAIL.leather]: SURF.pano,
  [DETAIL.metal]: SURF.ferro, [DETAIL.shingle]: SURF.telha, [DETAIL.plaster]: SURF.reboco, [DETAIL.dirt]: SURF.terra, [DETAIL.fur]: SURF.pano,
};
export const SF = 1000; // tex: SF + SURF.x pede a superfície direto
export const surfOf = (tex: number) => (tex >= SF ? tex - SF : (FROM_DETAIL[tex] ?? 0));

// UV em metros, no espaço da própria peça (antes de girar): cada triângulo é projetado pelo lado
// que ele encara, e madeira/casca correm no comprimento da peça
export function surfaceUV(pos: ArrayLike<number>, code: number, off: [number, number] = [0, 0]): Float32Array {
  const n = pos.length / 3, uv = new Float32Array(n * 2);
  if (!code) return uv;
  const m = SURF_M[code - 1];
  let grain = -1, mid: number[] = [0, 0, 0];
  if (ALONG.has(code)) {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < pos.length; i++) (lo[i % 3] = Math.min(lo[i % 3], pos[i])), (hi[i % 3] = Math.max(hi[i % 3], pos[i]));
    const e = [0, 1, 2].map((k) => hi[k] - lo[k]);
    grain = e.indexOf(Math.max(...e));
    mid = [0, 1, 2].map((k) => (hi[k] + lo[k]) / 2);
  }
  for (let f = 0; f < n; f += 3) {
    const o = f * 3;
    const ax = pos[o + 3] - pos[o], ay = pos[o + 4] - pos[o + 1], az = pos[o + 5] - pos[o + 2];
    const bx = pos[o + 6] - pos[o], by = pos[o + 7] - pos[o + 1], bz = pos[o + 8] - pos[o + 2];
    const nn = [Math.abs(ay * bz - az * by), Math.abs(az * bx - ax * bz), Math.abs(ax * by - ay * bx)];
    if (grain >= 0) nn[grain] = 0; // topo da tábua: usa o mesmo veio
    let face = nn[0] > nn[1] && nn[0] > nn[2] ? 0 : nn[1] > nn[2] ? 1 : 2;
    if (face === grain) face = (grain + 1) % 3; // topo da peça
    let u = face === 0 ? 2 : 0, v = face === 1 ? 2 : 1;
    if (grain >= 0) (u = grain), (v = 3 - grain - face);
    for (let k = 0; k < 3; k++) {
      const q = o + k * 3;
      uv[(f + k) * 2] = pos[q + u] / m + off[0];
      uv[(f + k) * 2 + 1] = (grain >= 0 ? pos[q + v] - mid[v] : v === 1 ? -pos[q + v] : pos[q + v]) / m + off[1];
    }
  }
  return uv;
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

type Geo = THREE.BufferGeometry;
// caixa de quina chanfrada: padrão de toda peça reta do jogo (a quina pega luz)
export function box(w: number, h: number, d: number, b = Math.min(0.035, Math.min(w, h, d) * 0.22)): Geo {
  const X = w / 2, Y = h / 2, Z = d / 2, pos: number[] = [];
  // cada canto vira três pontos (um por face)
  const P = (sx: number, sy: number, sz: number, a: number): V3 => [sx * (X - (a === 0 ? 0 : b)), sy * (Y - (a === 1 ? 0 : b)), sz * (Z - (a === 2 ? 0 : b))];
  const mid = new THREE.Vector3(), n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const tri = (a: V3, c: V3, d2: V3) => {
    e1.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    e2.set(d2[0] - a[0], d2[1] - a[1], d2[2] - a[2]);
    n.crossVectors(e1, e2);
    mid.set(a[0] + c[0] + d2[0], a[1] + c[1] + d2[1], a[2] + c[2] + d2[2]);
    pos.push(...a, ...(n.dot(mid) > 0 ? [...c, ...d2] : [...d2, ...c]));
  };
  const quad = (a: V3, c: V3, d2: V3, e: V3) => (tri(a, c, d2), tri(a, d2, e));
  const S = [-1, 1];
  for (const s of S) {
    quad(P(s, -1, -1, 0), P(s, 1, -1, 0), P(s, 1, 1, 0), P(s, -1, 1, 0));
    quad(P(-1, s, -1, 1), P(1, s, -1, 1), P(1, s, 1, 1), P(-1, s, 1, 1));
    quad(P(-1, -1, s, 2), P(1, -1, s, 2), P(1, 1, s, 2), P(-1, 1, s, 2));
    for (const t of S) {
      quad(P(s, t, -1, 0), P(s, t, 1, 0), P(s, t, 1, 1), P(s, t, -1, 1));
      quad(P(s, -1, t, 0), P(s, 1, t, 0), P(s, 1, t, 2), P(s, -1, t, 2));
      quad(P(-1, s, t, 1), P(1, s, t, 1), P(1, s, t, 2), P(-1, s, t, 2));
      for (const u of S) tri(P(s, t, u, 0), P(s, t, u, 1), P(s, t, u, 2));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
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
  const code = surfOf(o.tex ?? texFor(color));
  {
    const lp = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) (lp[i * 3] = pos.getX(i) * s[0]), (lp[i * 3 + 1] = pos.getY(i) * s[1]), (lp[i * 3 + 2] = pos.getZ(i) * s[2]);
    const h = rng(seed * 131 + Math.round((o.p?.[0] ?? 0) * 97 + (o.p?.[1] ?? 0) * 57 + (o.p?.[2] ?? 0) * 31));
    // tábua: cai sempre dentro de uma das 3 tábuas pintadas, em ponto sorteado
    const off: [number, number] = code === SURF.madeira ? [h(), (Math.floor(h() * 3) + 0.5) / 3] : o.at ? o.at : [h(), h()];
    g.setAttribute("suv", new THREE.BufferAttribute(surfaceUV(lp, code, off), 2));
  }
  g.applyMatrix4(m);
  g.computeVertexNormals();
  const nrm = g.attributes.normal as THREE.BufferAttribute;
  // triângulo sem área não tem normal (viraria NaN no shader): aponta pra cima
  for (let i = 0; i < nrm.count; i++) if (!(Math.abs(nrm.getX(i)) + Math.abs(nrm.getY(i)) + Math.abs(nrm.getZ(i)) > 0.1)) nrm.setXYZ(i, 0, 1, 0);
  const col = new Float32Array(pos.count * 3);
  const base = new THREE.Color(color);
  const top = o.top ? new THREE.Color(o.top) : null;
  const moss = o.moss ? new THREE.Color(o.moss) : null;
  const r = rng(seed * 7 + 3);
  const vary = o.vary ?? 0.08;
  const whole = 1 - vary / 2 + r() * vary; // peça com textura: um tom só (sem triângulo aparecendo)
  for (let f = 0; f < pos.count; f += 3) {
    const k = code ? whole : 1 - vary / 2 + r() * vary;
    const mossy = moss && nrm.getY(f) > 0.55 && r() < 0.8;
    for (let v = f; v < f + 3; v++) {
      tmpC.copy(base);
      if (top) tmpC.lerp(tmpC2.copy(top), ys[v]);
      if (mossy) tmpC.lerp(moss!, code ? 0.35 : 0.65);
      tmpC.multiplyScalar(k);
      col[v * 3] = tmpC.r;
      col[v * 3 + 1] = tmpC.g;
      col[v * 3 + 2] = tmpC.b;
    }
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setAttribute("tex", new THREE.BufferAttribute(new Float32Array(pos.count).fill(code), 1));
  return g;
}

export const PIECE_RNG = rng;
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
    parts.push(piece(new THREE.SphereGeometry(0.11, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), "#8f3226", { p: [x, 0.13 * s, z], s, top: "#b0503a", seed: i }));
    parts.push(piece(ico(0.022, 0), "#d8ccb4", { p: [x + 0.04 * s, 0.2 * s, z], seed: i }));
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
    piece(cyl(0.55, 0.55, 1.0, 10), "#c8a24a", { tex: DETAIL.grass, p: [0, 0.55, 0], r: [Math.PI / 2, 0, 0], jitter: 0.03, seed, vary: 0.12 }),
    piece(cyl(0.56, 0.56, 0.06, 10), "#8a6a30", { tex: DETAIL.grass, p: [0, 0.55, 0.2], r: [Math.PI / 2, 0, 0], seed }),
    piece(cyl(0.56, 0.56, 0.06, 10), "#8a6a30", { tex: DETAIL.grass, p: [0, 0.55, -0.2], r: [Math.PI / 2, 0, 0], seed }),
  ]);
}

export function scarecrowGeo(): THREE.BufferGeometry {
  return merge([
    piece(box(0.1, 2.0, 0.1), "#6e4c30", { p: [0, 1.0, 0] }),
    piece(box(1.5, 0.08, 0.08), "#6e4c30", { p: [0, 1.45, 0] }),
    piece(box(0.55, 0.62, 0.3), "#a84a3a", { p: [0, 1.32, 0], jitter: 0.03, top: "#c85a46" }),
    piece(box(0.42, 0.2, 0.2), "#a84a3a", { p: [0.42, 1.45, 0], r: [0, 0, -0.1] }),
    piece(box(0.42, 0.2, 0.2), "#a84a3a", { p: [-0.42, 1.45, 0], r: [0, 0, 0.1] }),
    piece(ico(0.2, 1), "#e8d8a0", { p: [0, 1.82, 0], jitter: 0.03 }),
    piece(new THREE.ConeGeometry(0.42, 0.34, 8), "#d8b45a", { p: [0, 2.03, 0], top: "#ecd078", jitter: 0.03 }),
    piece(cyl(0.42, 0.42, 0.03, 8), "#c89a44", { p: [0, 1.95, 0] }),
    piece(ico(0.06, 0), "#e8c868", { p: [0.68, 1.4, 0.05] }),
    piece(ico(0.06, 0), "#e8c868", { p: [-0.68, 1.4, 0.05] }),
  ]);
}

// ------------------------------------------------------------------ objetos de vila e estrada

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
  plaza: (x: number, z: number) => number; // 0..1 (praça calçada perto do portão)
  paved: (x: number, z: number) => number; // 0..1 (calçamento da estrada, rareando pra fora da cidade)
  yard: (x: number, z: number) => number; // 0..1 (terra pisada em volta das casas)
  biome: (x: number, z: number) => { autumn: number; dark: number; dry: number; lush: number; waste: number };
  areia?: string; // cor da camada de areia deste mapa (sal, nas Salinas)
  terra?: string; // cor da terra pisada deste mapa
  manto?: boolean; // a cobertura deita também na encosta (neve): só o mais íngreme mostra pedra
  racha?: boolean; // a areia é crosta: rachada em placas de uns dois metros
  po?: (x: number, z: number) => number; // 0..1 (pó e lasca de pedra cobrindo a terra: pedreira)
  lodo?: [number, number, number]; // beira e fundo da água são barro desta cor, e não areia (brejo)
  folha?: number; // 0..1: quanto do folhiço aparece (mata de pinheiro quase não tem folha solta, e chão calmo ajuda a ver)
  tons?: Partial<typeof TONE>; // cores próprias do gramado deste mapa
  ao: (x: number, z: number) => number; // 0..1 (sombra de contato de árvores, casas e pedras)
}

export const tom = (h: string) => hex(h);
// tons do gramado (a textura "grama" dá o desenho; aqui só a cor)
const TONE = {
  grass: hex("#64843f"), shade: hex("#50753a"), dry: hex("#95894a"), lush: hex("#55883e"), moss: hex("#426435"), olive: hex("#847c40"), forest: hex("#3f5e36"), waste: hex("#7d7452"),
};
const NOISE = [makeNoise(3), makeNoise(7), makeNoise(11)];

const sm01 = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};
// crosta de sal: placas de uns 2 m, com a rachadura fina entre uma e outra. 0 no meio da placa … 1 no risco
const sorteio = (i: number, j: number) => { const h = Math.imul(i * 374761393 + j * 668265263, 1274126177) >>> 0; return [((h & 1023) / 1023) * 0.76 + 0.12, (((h >>> 10) & 1023) / 1023) * 0.76 + 0.12] as const; };
const RCEL = new Map<number, Float32Array>();
const placa = (i: number, j: number) => { // os nove vizinhos de cada célula ficam guardados: o pintor passa milhares de vezes na mesma
  const k = (i + 4096) * 65536 + (j + 32768); let l = RCEL.get(k);
  if (!l) { if (RCEL.size > 900) RCEL.clear(); l = new Float32Array(18); for (let b = 0, o = 0; b < 3; b++) for (let a = 0; a < 3; a++, o += 2) { const [u, v] = sorteio(i + a - 1, j + b - 1); (l[o] = i + a - 1 + u), (l[o + 1] = j + b - 1 + v); } RCEL.set(k, l); }
  return l;
};
function racha(x: number, z: number, torto: number) {
  const X = x / 2.1 + (torto - 0.5) * 0.16, Z = z / 2.1 + (torto - 0.5) * 0.1, l = placa(Math.floor(X), Math.floor(Z));
  let d1 = 9, d2 = 9;
  for (let o = 0; o < 18; o += 2) { const d = (l[o] - X) ** 2 + (l[o + 1] - Z) ** 2; if (d < d1) (d2 = d1), (d1 = d); else if (d < d2) d2 = d; }
  const e = Math.sqrt(d2) - Math.sqrt(d1);
  return e < 0.028 ? 1 : e < 0.075 ? 1 - (e - 0.028) / 0.047 : 0;
}
// Pinta as linhas [row0, row1) de um bloco de chão que começa em (x0, z0) e mede `size` metros.
// `d` recebe o tom do gramado (rgb) e a sombra de contato (alfa). Com `w1`/`w2`, os materiais vão
// separados (terra, folhiço, calçada, cascalho | arada, rocha, molhado, outono) e o shader do chão
// decide a borda pela altura das texturas; sem eles, sai só o tom do gramado (cor do capim 3D).
export interface GroundMem { m?: { hg: Float32Array; bg: Float32Array; fg: Float32Array; lg: Uint8Array; lf: Uint8Array } }
export function paintGround(d: Uint8Array | Uint8ClampedArray, N: number, x0: number, z0: number, size: number, row0: number, row1: number, f: GroundFns, w1?: Uint8Array, w2?: Uint8Array, mem: GroundMem = {}) {
  const [n1, n2, n3] = NOISE, T = f.tons ? { ...TONE, ...f.tons } : TONE, crosta = f.areia ? hex(f.areia) : null;
  const C = [0, 0, 0];
  const mix = (c: ArrayLike<number>, w: number) => {
    C[0] += (c[0] - C[0]) * w;
    C[1] += (c[1] - C[1]) * w;
    C[2] += (c[2] - C[2]) * w;
  };
  // relevo e biomas numa grade de 1 m; mata, pátio, calçamento, praça e pó numa de 0,5 m. São manchas largas: o recorte
  // fino vem do ruído, pixel a pixel. As linhas da grade só são calculadas quando a pintura chega nelas, e ficam guardadas.
  const GH = Math.ceil(size) + 3, FK = N / size < 2 ? 1 : 2, FH = Math.ceil(size) * FK + 3; // no chão de longe (1 ponto por metro) a de 0,5 m não aparece
  const M = (mem.m ??= { hg: new Float32Array(GH * GH), bg: new Float32Array(GH * GH * 5), fg: new Float32Array(FH * FH * 5), lg: new Uint8Array(GH), lf: new Uint8Array(FH) });
  const { hg, bg, fg } = M;
  const linhaG = (j: number) => {
    if (j < 0 || j >= GH || M.lg[j]) return;
    M.lg[j] = 1;
    for (let k = 0; k < GH; k++) {
      const gx = x0 - 1 + k, gz = z0 - 1 + j, b = f.biome(gx, gz), o = (j * GH + k) * 5;
      hg[j * GH + k] = terrainBase(gx, gz); // sem os barrancos: eles têm parede própria (cliffs.ts)
      bg[o] = b.autumn;
      bg[o + 1] = b.dark;
      bg[o + 2] = b.dry;
      bg[o + 3] = b.lush;
      bg[o + 4] = b.waste;
    }
  };
  const linhaF = (j: number) => {
    if (j < 0 || j >= FH || M.lf[j]) return;
    M.lf[j] = 1;
    for (let k = 0; k < FH; k++) {
      const gx = x0 + (k - 1) / FK, gz = z0 + (j - 1) / FK, o = (j * FH + k) * 5;
      fg[o] = f.forest(gx, gz);
      fg[o + 1] = f.yard(gx, gz);
      fg[o + 2] = f.paved(gx, gz);
      fg[o + 3] = f.plaza(gx, gz);
      fg[o + 4] = f.po ? f.po(gx, gz) : 0;
    }
  };
  const B = [0, 0, 0, 0, 0], Q = [0, 0, 0, 0, 0];
  const cell = (x: number, z: number) => {
    const fx = x - x0 + 1, fz = z - z0 + 1;
    const k = Math.min(GH - 2, Math.max(0, Math.floor(fx))), j = Math.min(GH - 2, Math.max(0, Math.floor(fz)));
    return [j * GH + k, fx - k, fz - j] as const;
  };
  const hAt = (x: number, z: number) => {
    const [o, u, v] = cell(x, z);
    return (hg[o] * (1 - u) + hg[o + 1] * u) * (1 - v) + (hg[o + GH] * (1 - u) + hg[o + GH + 1] * u) * v;
  };
  for (let row = row0; row < row1; row++) {
    const z = z0 + ((row + 0.5) / N) * size, zg = Math.floor(z - z0 + 1), zf = (z - z0) * FK + 1, jf = Math.min(FH - 2, Math.floor(zf)), vf = zf - jf;
    for (let j = zg - 1; j <= zg + 2; j++) linhaG(j);
    linhaF(jf), linhaF(jf + 1);
    let alto = 0;
    for (let col = 0; col < N; col++) {
      const x = x0 + ((col + 0.5) / N) * size;
      const i = (row * N + col) * 4;
      const xf = (x - x0) * FK + 1, kf = Math.min(FH - 2, Math.floor(xf)), uf = xf - kf, of = (jf * FH + kf) * 5;
      for (let q = 0; q < 5; q++) Q[q] = (fg[of + q] * (1 - uf) + fg[of + 5 + q] * uf) * (1 - vf) + (fg[of + FH * 5 + q] * (1 - uf) + fg[of + FH * 5 + 5 + q] * uf) * vf;
      const a1 = n1(x / 9, z / 9), a2 = n2(x / 3.1, z / 3.1), a3 = n3(x / 0.9, z / 0.9), wide = n2(x / 42 + 30, z / 42 - 11);
      let pisa = 1, dirt = 0, leaf = 0, paved = 0, sand = 0, soil = 0, rock = 0, wet = 0, autumn = 0;
      // --- tom do gramado: manchas largas de sol, sombra, seco e viçoso
      C[0] = T.grass[0];
      C[1] = T.grass[1];
      C[2] = T.grass[2];
      mix(T.shade, sm01((a1 - 0.35) * 2.2) * 0.8);
      if (!(col & 3)) alto = campoAlto(x, z); // mancha larga: basta um ponto a cada 25 cm
      mix(T.dry, sm01((wide - 0.5) * 3) * 0.42 * (0.6 + a2 * 0.8));
      B.fill(0);
      {
        const [o, u, v] = cell(x, z);
        for (let q = 0; q < 5; q++) B[q] = (bg[o * 5 + q] * (1 - u) + bg[o * 5 + 5 + q] * u) * (1 - v) + (bg[(o + GH) * 5 + q] * (1 - u) + bg[(o + GH) * 5 + 5 + q] * u) * v;
        mix(T.dry, B[2] * (0.5 + (a2 - 0.5) * 0.5));
        mix(T.lush, B[3] * 0.7);
        mix(T.moss, B[1] * 0.7);
        mix(T.olive, B[0] * 0.6);
        mix(T.waste, B[4] * 0.8);
        autumn = sm01(B[0] * 1.4);
      }
      // --- mata: grama escura e folhas caídas em poças
      const fw = sm01((Q[0] + (a2 - 0.5) * 0.3 - 0.3) / 0.35);
      mix(T.forest, fw * 0.75);
      // embaixo do capim alto o chão é mais escuro e mais verde; no gramado rente bate sol
      { const k = sm01(alto * 1.7 - 0.35 + (a3 - 0.5) * 0.7 + (a2 - 0.5) * 0.4) * (1 - fw), l = (1 - alto) * (1 - fw) * 0.05; C[0] *= 1 - k * 0.32 + l, C[1] *= 1 - k * 0.2 + l, C[2] *= 1 - k * 0.2; }
      leaf = Math.max(fw * sm01((a2 * 0.65 + a3 * 0.35 - 0.36) * 3.2), autumn * sm01((a2 * 0.6 + a3 * 0.4 - 0.52) * 4.5) * 0.95);
      // --- relevo: alto mais dourado; encosta íngreme mostra pedra
      mix(T.dry, sm01((hAt(x, z) - 3) / 6) * 0.35 * (1 - fw * 0.6));
      const slope = Math.hypot(hAt(x + 0.5, z) - hAt(x - 0.5, z), hAt(x, z + 0.5) - hAt(x, z - 0.5));
      rock = sm01((slope - 0.62) / 0.3 + (a3 - 0.5) * 0.5);
      if (B[4] > 0) dirt = sm01(B[4] * 1.6 + (a2 - 0.62) * 1.4), (rock = Math.max(rock, sm01(B[4] * 1.2 + (n1(x / 4 + 9, z / 4) - 0.85) * 2.4)));
      // clareiras de terra no campo
      dirt = Math.max(dirt, sm01((n2(x / 7 + 77, z / 7 + 13) + a3 * 0.2 - 0.95) * 6) * (1 - fw) * 0.8);
      // --- estradas: borda larga aqui, recortada pelas pedras e touceiras no shader
      const rd = f.nearestRoad(x, z);
      const e = rd.w - rd.d + (a3 - 0.5) * 0.5 + (a2 - 0.5) * 0.35;
      const on = sm01(e / 0.9 + 0.5);
      if (on > 0) {
        const pv = Q[2];
        // calçamento rareando: some em manchas, não em degradê
        const k = pv >= 1 ? 1 : sm01((pv - 0.5) * 2.4 + (a2 - 0.5) * 1.6 + (a3 - 0.5) * 0.8 + 0.5);
        paved = on * k;
        dirt = Math.max(dirt, on * (rd.kind === "path" ? 0.85 : 1));
        leaf *= 1 - on;
        rock *= 1 - on;
        // capim no meio da trilha, entre as marcas das rodas
        if (rd.kind !== "road" && k < 0.5) dirt *= 1 - 0.55 * sm01(1 - rd.d / 0.45) * a2;
      }
      // estrada de terra tem marca de roda, e a beirada onde o capim encosta é mais úmida
      if (on > 0 && paved < 0.6) {
        const r = Math.abs(Math.abs(rd.d + (a2 - 0.5) * 0.22) - Math.min(0.62, rd.w * 0.5)), sulco = rd.kind === "path" || Q[1] > 0.3 ? 0 : Math.max(0, 1 - r / 0.2) * (0.55 + a1 * 0.6), beira = Math.max(0, 1 - Math.abs(e - 0.12) / 0.34);
        pisa = 1 - (1 - paved) * Math.min(0.34, sulco * 0.24 + beira * 0.22);
      }
      const yd = Q[1];
      if (yd > 0) (dirt = Math.max(dirt, sm01(yd * 1.7 + (a3 - 0.5) * 0.7 + (a2 - 0.5) * 0.6 - 0.25))), (leaf *= 1 - yd);
      const pz = Q[3];
      if (pz > 0) paved = Math.max(paved, sm01(pz * 2.2 + (a3 - 0.5) * 0.5 - 0.15));
      // --- água: fundo de cascalho, escurecendo; margem de areia
      const w = f.water(x, z);
      if (f.lodo && (w.depth > 0 || w.bank > 0)) {
        const k = w.depth > 0 ? 1 : sm01(w.bank * 1.5 + (a3 - 0.5) * 0.7);
        mix(f.lodo, k), (dirt = Math.max(dirt, k)), (wet = k * Math.min(1, 0.4 + w.depth * 0.9)), (leaf *= 1 - k), (rock *= 1 - k), (paved *= 1 - k);
      } else if (w.depth > 0) (sand = 1), (wet = Math.min(1, 0.35 + w.depth * 1.5)), (dirt = leaf = rock = paved = 0);
      else if (w.bank > 0) (sand = sm01(w.bank * 1.5 + (a3 - 0.5) * 0.7)), (wet = sm01((w.bank - 0.72) * 4) * 0.45);
      if (f.po) sand = Math.max(sand, sm01(Q[4] * 1.5 + (a2 - 0.5) * 1.1 + (a3 - 0.5) * 0.5 - 0.35) * (1 - on * 0.75));
      if (f.manto) rock *= 1 - sand * (slope > 1.5 ? 0.6 : 0.94);
      if (crosta && sand > 0.02) {
        mix(crosta, sand); // o chão de longe só enxerga esta cor
        if (f.racha) pisa *= 1 - racha(x, z, a2) * sand * (1 - on) * (0.12 + a1 * 0.16);
      }
      if (f.inWheat(x, z)) (soil = 1), (dirt = leaf = 0);
      const ao = (1 - f.ao(x, z) * 0.55) * pisa;
      if (w1 && w2) {
        d[i] = C[0];
        d[i + 1] = C[1];
        d[i + 2] = C[2];
        d[i + 3] = ao * 255;
        w1[i] = dirt * 255;
        w1[i + 1] = leaf * (f.folha ?? 1) * 255;
        w1[i + 2] = paved * 255;
        w1[i + 3] = sand * 255;
        w2[i] = soil * 255;
        w2[i + 1] = rock * 255;
        w2[i + 2] = wet * 255;
        w2[i + 3] = autumn * 255;
        continue;
      }
      d[i] = C[0] * ao;
      d[i + 1] = C[1] * ao;
      d[i + 2] = C[2] * ao;
      d[i + 3] = 255;
    }
  }
}

// Caixa com UV em metros (a textura repete a cada `tile` metros, contínua entre peças vizinhas)
export function texturedBox(w: number, h: number, dd: number, at: THREE.Vector3, tile: number): THREE.BufferGeometry {
  const g = box(w, h, dd);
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

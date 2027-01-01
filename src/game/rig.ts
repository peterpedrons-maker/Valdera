import { enxuga } from "./enxuga";
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { animeMaterial } from "./materials";
import { Face } from "./face";
import { buildCrossbow, buildFoe, buildKatana, buildMace, buildOrb, buildTwinAxe, buildWand } from "./armas";
import { livroTema, bainhaTema, buildEscudoTema, buildEsquerda, buildSolta, buildOrbTema, buildTema } from "./oficina-armas";
import { box, charTex, cone, ell, markShiny, mirrorPrim, paint, ring, sculpt, shineOf, type Prim, type SculptOpts, type Spread } from "./sculpt";

export type V3 = [number, number, number];

// [nome, pai, offset local em repouso, ponta (fim do osso)]. Personagem olha pra +Z; a
// esquerda dele é +X. Proporção anime "heroica atarracada": ~1,5 m, cabeça grande, ombros largos.
// Proporção de desenho animado elegante: cabeça ≈ 1/4,5 da altura (o osso da cabeça ainda é
// aumentado em hero.ts), tronco em V, mãos e pés grandes, membros curtos que afinam e abrem. Cada osso longo é dividido em 2 (X e X2): o primeiro leva a dobra, a
// segunda metade divide a torção — o membro gira sem "torcer como bala de papel" e a pele
// dobra mais suave nas juntas (4 segmentos por braço/perna pra pesar os vértices).
const BONE_DEFS: [string, string | null, V3, V3?][] = [
  ["root", null, [0, 0, 0], [0, 0.01, 0]],
  ["hips", "root", [0, 0.752, 0], [0, 0.09, 0]],
  ["spine", "hips", [0, 0.084, 0], [0, 0.09, 0]],
  ["spine2", "spine", [0, 0.084, 0], [0, 0.09, 0]],
  ["chest", "spine2", [0, 0.084, 0], [0, 0.09, 0]],
  ["chest2", "chest", [0, 0.084, 0], [0, 0.13, 0]],
  ["neck", "chest2", [0, 0.125, 0], [0, 0.035, 0]],
  ["neck2", "neck", [0, 0.035, 0], [0, 0.035, 0]],
  ["head", "neck2", [0, 0.035, 0], [0, 0.27, 0]],
  // cabelo: rabo curto (3) e mechas laterais (2 cada) com física
  ["hairB1", "head", [0, 0.2, -0.13], [0, -0.066, -0.088]],
  ["hairB2", "hairB1", [0, -0.066, -0.088], [0, -0.066, -0.088]],
  ["hairB3", "hairB2", [0, -0.066, -0.088], [0, -0.066, -0.088]],
  ["hairSL1", "head", [0.12, 0.17, 0.05], [0, -0.07, 0]],
  ["hairSL2", "hairSL1", [0, -0.07, 0], [0, -0.07, 0]],
  ["hairSR1", "head", [-0.12, 0.17, 0.05], [0, -0.07, 0]],
  ["hairSR2", "hairSR1", [0, -0.07, 0], [0, -0.07, 0]],
  ["clavicleL", "chest2", [0.06, 0.09, 0], [0.2, 0, 0]],
  ["padL", "clavicleL", [0.2, 0.04, 0], [0.09, 0, 0]],
  ["upperArmL", "clavicleL", [0.2, 0, 0], [0, -0.122, 0]],
  ["upperArmL2", "upperArmL", [0, -0.122, 0], [0, -0.122, 0]],
  ["foreArmL", "upperArmL2", [0, -0.122, 0], [0, -0.115, 0]],
  ["foreArmL2", "foreArmL", [0, -0.115, 0], [0, -0.115, 0]],
  ["handL", "foreArmL2", [0, -0.115, 0], [0, -0.09, 0]],
  ["idxL1", "handL", [0, -0.085, 0.042], [0, -0.04, 0]],
  ["idxL2", "idxL1", [0, -0.04, 0], [0, -0.035, 0]],
  ["fingL1", "handL", [0, -0.085, 0], [0, -0.04, 0]],
  ["fingL2", "fingL1", [0, -0.04, 0], [0, -0.035, 0]],
  ["thumbL", "handL", [-0.015, -0.03, 0.052], [0, -0.035, 0.03]],
  ["clavicleR", "chest2", [-0.06, 0.09, 0], [-0.2, 0, 0]],
  ["padR", "clavicleR", [-0.2, 0.04, 0], [-0.09, 0, 0]],
  ["upperArmR", "clavicleR", [-0.2, 0, 0], [0, -0.122, 0]],
  ["upperArmR2", "upperArmR", [0, -0.122, 0], [0, -0.122, 0]],
  ["foreArmR", "upperArmR2", [0, -0.122, 0], [0, -0.115, 0]],
  ["foreArmR2", "foreArmR", [0, -0.115, 0], [0, -0.115, 0]],
  ["handR", "foreArmR2", [0, -0.115, 0], [0, -0.09, 0]],
  ["idxR1", "handR", [0, -0.085, 0.042], [0, -0.04, 0]],
  ["idxR2", "idxR1", [0, -0.04, 0], [0, -0.035, 0]],
  ["fingR1", "handR", [0, -0.085, 0], [0, -0.04, 0]],
  ["fingR2", "fingR1", [0, -0.04, 0], [0, -0.035, 0]],
  ["thumbR", "handR", [0.015, -0.03, 0.052], [0, -0.035, 0.03]],
  ["thighL", "hips", [0.12, -0.05, 0], [0, -0.158, 0]],
  ["thighL2", "thighL", [0, -0.158, 0], [0, -0.158, 0]],
  ["shinL", "thighL2", [0, -0.158, 0], [0, -0.158, 0]],
  ["shinL2", "shinL", [0, -0.158, 0], [0, -0.158, 0]],
  ["footL", "shinL2", [0, -0.158, 0], [0, -0.03, 0.12]],
  ["toeL", "footL", [0, -0.03, 0.12], [0, 0, 0.07]],
  ["thighR", "hips", [-0.12, -0.05, 0], [0, -0.158, 0]],
  ["thighR2", "thighR", [0, -0.158, 0], [0, -0.158, 0]],
  ["shinR", "thighR2", [0, -0.158, 0], [0, -0.158, 0]],
  ["shinR2", "shinR", [0, -0.158, 0], [0, -0.158, 0]],
  ["footR", "shinR2", [0, -0.158, 0], [0, -0.03, 0.12]],
  ["toeR", "footR", [0, -0.03, 0.12], [0, 0, 0.07]],
  // capa única: duas cadeias de física (borda esquerda cape*, direita scarf*) — o pano é
  // pesado entre elas, então balança e torce como um tecido só
  ["cape1", "chest2", [0.11, 0.1, -0.15], [0, -0.14, 0]],
  ["cape2", "cape1", [0, -0.14, 0], [0, -0.14, 0]],
  ["cape3", "cape2", [0, -0.14, 0], [0, -0.14, 0]],
  ["cape4", "cape3", [0, -0.14, 0], [0, -0.14, 0]],
  ["cape5", "cape4", [0, -0.14, 0], [0, -0.14, 0]],
  ["scarf1", "chest2", [-0.11, 0.1, -0.15], [0, -0.14, 0]],
  ["scarf2", "scarf1", [0, -0.14, 0], [0, -0.14, 0]],
  ["scarf3", "scarf2", [0, -0.14, 0], [0, -0.14, 0]],
  ["scarf4", "scarf3", [0, -0.14, 0], [0, -0.14, 0]],
  ["scarf5", "scarf4", [0, -0.14, 0], [0, -0.14, 0]],
  ["tabardF1", "hips", [0, -0.03, 0.15], [0, -0.14, 0]],
  ["tabardF2", "tabardF1", [0, -0.14, 0], [0, -0.14, 0]],
  ["tabardB1", "hips", [0, -0.03, -0.15], [0, -0.14, 0]],
  ["tabardB2", "tabardB1", [0, -0.14, 0], [0, -0.14, 0]],
];
export const CAPE_SEG = 0.14;
export const TABARD_SEG = 0.14;
export const HAIR_SEG = 0.11;
export const LOCK_SEG = 0.08;

const BONE_INDEX = new Map(BONE_DEFS.map((b, i) => [b[0], i]));

interface RestBone {
  head: THREE.Vector3;
  tail: THREE.Vector3;
}

function restBones(): Map<string, RestBone> {
  const map = new Map<string, RestBone>();
  for (const [name, parent, off, tail] of BONE_DEFS) {
    const head = new THREE.Vector3(...off);
    if (parent) head.add(map.get(parent)!.head);
    map.set(name, { head, tail: head.clone().add(new THREE.Vector3(...(tail ?? [0, 0.05, 0]))) });
  }
  return map;
}
const REST = restBones();
export const restHead = (b: string) => REST.get(b)!.head.clone();
// altura do peito em repouso (ponto de impacto, efeitos)
export const CHEST_Y = REST.get("chest2")!.head.y - 0.02;
export const HEAD_TOP_Y = REST.get("head")!.head.y + 0.34;
// comprimentos (IK de 2 ossos da mão esquerda)
export const ARM_UPPER = REST.get("upperArmL")!.head.distanceTo(REST.get("foreArmL")!.head);
export const ARM_LOWER = REST.get("foreArmL")!.head.distanceTo(REST.get("handL")!.head) + 0.06;

// ------------------------------------------------------------------ skinning automático
export type Geo = THREE.BufferGeometry;

const tmpV = new THREE.Vector3();
const segA = new THREE.Vector3();
const segB = new THREE.Vector3();

function distToSegment(p: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3) {
  segA.subVectors(b, a);
  const len2 = segA.lengthSq();
  const t = len2 > 0 ? THREE.MathUtils.clamp(segB.subVectors(p, a).dot(segA) / len2, 0, 1) : 0;
  return tmpV.copy(a).addScaledVector(segA, t).distanceTo(p);
}

// cada vértice é influenciado pelos 2 ossos (da lista permitida) mais próximos, com peso pelo
// inverso da distância^n — as juntas dobram de forma contínua
// os ossos mais próximos de um ponto (até `n`), com peso pelo inverso da distância^sharp
const nearId = [0, 0, 0], nearW = [0, 0, 0];
function nearest(ids: number[], segs: RestBone[], px: (k: number) => THREE.Vector3, n: number, sharp: number) {
  nearW[0] = nearW[1] = nearW[2] = 0;
  for (let k = 0; k < ids.length; k++) {
    const w = Math.pow(distToSegment(px(k), segs[k].head, segs[k].tail) + 0.015, -sharp);
    let j = n - 1;
    if (w <= nearW[j]) continue;
    for (; j > 0 && nearW[j - 1] < w; j--) {
      nearW[j] = nearW[j - 1];
      nearId[j] = nearId[j - 1];
    }
    nearW[j] = w;
    nearId[j] = k;
  }
  let sum = 0;
  for (let j = 0; j < n; j++) sum += nearW[j];
  for (let j = 0; j < n; j++) nearW[j] /= sum;
}
export function skin(g: Geo, bones: string[], color: string | null, sharp = 4): Geo {
  const pos = g.attributes.position;
  const n = pos.count;
  const skinIndex = new Uint16Array(n * 4);
  const skinWeight = new Float32Array(n * 4);
  const p = new THREE.Vector3();
  const ids = bones.map((b) => BONE_INDEX.get(b)!);
  const segs = bones.map((b) => REST.get(b)!);
  const at = () => p;
  for (let i = 0; i < n; i++) {
    p.fromBufferAttribute(pos, i);
    nearest(ids, segs, at, 2, sharp);
    for (let k = 0; k < 2; k++) {
      if (nearW[k] === 0) continue;
      skinIndex[i * 4 + k] = ids[nearId[k]];
      skinWeight[i * 4 + k] = nearW[k];
    }
  }
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(skinIndex, 4));
  g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(skinWeight, 4));
  // material por vértice (traço interno e brilho); peças sem escultura (capa) ficam sem
  if (!g.attributes.mid) g.setAttribute("mid", new THREE.BufferAttribute(new Float32Array(n), 1));
  if (!g.attributes.shine) g.setAttribute("shine", new THREE.BufferAttribute(new Float32Array(n), 1));
  if (!g.attributes.tex) g.setAttribute("tex", new THREE.BufferAttribute(new Float32Array(n), 1));
  if (color) {
    const c = new THREE.Color(color);
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  }
  return g;
}

// troca o lado no nome do osso (thighL → thighR, upperArmL2 → upperArmR2)
export const LR = (s: string, side: "L" | "R") => s.replace(/L(\d?)$/, side + "$1");


// capa: um pano só, curvado nas costas, com barra (faixa de cor) e barra recortada opcional
export interface CapeStyle {
  ragged?: boolean; // barra recortada em tiras
  emblem?: string; // brasão redondo nas costas
  stars?: string; // estampa de estrelas
  hem?: number; // largura da barra (0 = sem barra)
  flare?: number; // quanto abre embaixo
  lift?: number; // afasta do corpo (camada de cima)
}

// pano paramétrico: `at(u, t)` dá a posição (u −1..1 na largura, t 0..1 na altura) e `tone(u, t)`
// a cor. As linhas da grade passam exatamente nas divisas de cor (`us`, `ts`), então a barra e
// o debrum saem com corte seco em vez de degradê.
function clothGrid(at: (u: number, t: number) => V3, tone: (u: number, t: number) => string, nu: number, nt: number, us: number[], ts: number[], layer: number): Geo {
  const line = (n: number, a: number, b: number, cuts: number[]) => {
    const v: number[] = [];
    for (let i = 0; i <= n; i++) v.push(a + ((b - a) * i) / n);
    for (const c of cuts) v.push(c - 0.0015, c + 0.0015);
    return v.filter((x) => x >= a && x <= b).sort((x, y) => x - y);
  };
  const U = line(nu, -1, 1, us), T = line(nt, 0, 1, ts);
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const c = new THREE.Color();
  T.forEach((t) => U.forEach((u) => {
    pos.push(...at(u, t));
    c.set(tone(u, t));
    col.push(c.r, c.g, c.b);
  }));
  const w = U.length;
  for (let j = 0; j + 1 < T.length; j++) for (let i = 0; i + 1 < w; i++) idx.push(j * w + i, (j + 1) * w + i, j * w + i + 1, j * w + i + 1, (j + 1) * w + i, (j + 1) * w + i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("tex", new THREE.BufferAttribute(new Float32Array(pos.length / 3).fill(layer), 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// brasão aplicado: a forma (x, y em metros a partir do centro) assenta no pano
function applique(at: (u: number, t: number) => V3, half: number, len: number, u0: number, t0: number, shape: THREE.Shape, col: string, out: number): Geo {
  const g = new THREE.ShapeGeometry(shape, 10).toNonIndexed();
  g.deleteAttribute("uv");
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const q = at(u0 + p.getX(i) / half, t0 - p.getY(i) / len);
    p.setXYZ(i, q[0], q[1], q[2] + out);
  }
  const m = mergeVertices(g);
  m.computeVertexNormals();
  const n = m.attributes.position.count, c = new THREE.Color(col);
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) arr.set([c.r, c.g, c.b], i * 3);
  m.setAttribute("color", new THREE.BufferAttribute(arr, 3));
  m.setAttribute("tex", new THREE.BufferAttribute(new Float32Array(n).fill(5), 1));
  return m;
}
// sol de 8 pontas (brasão dos sagrados e do reino)
function sunShape(r: number) {
  const s = new THREE.Shape();
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * Math.PI * 2, k = i % 4 === 0 ? 1 : i % 4 === 2 ? 0.8 : 0.5;
    const x = Math.sin(a) * r * k, y = Math.cos(a) * r * k;
    if (i) s.lineTo(x, y);
    else s.moveTo(x, y);
  }
  return s;
}
// cruz de pontas alargadas
function crossShape(r: number) {
  const s = new THREE.Shape(), a = r * 0.12, b = r * 0.34;
  const q: [number, number][] = [[a, a], [r * 0.86, b * 0.8], [r, 0], [r * 0.86, -b * 0.8], [a, -a], [b * 0.8, -r * 1.1], [0, -r * 1.3], [-b * 0.8, -r * 1.1], [-a, -a], [-r * 0.86, -b * 0.8], [-r, 0], [-r * 0.86, b * 0.8], [-a, a], [-b * 0.8, r * 0.86], [0, r], [b * 0.8, r * 0.86]];
  q.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
}
const dim = (hex: string, k: number) => "#" + new THREE.Color(hex).multiplyScalar(k).getHexString();

export function capeCloth(top: V3, width: number, length: number, main: string, trim: string, st: CapeStyle = {}): Geo {
  const hem = st.hem ?? 0.1, flare = st.flare ?? 0.35, lift = st.lift ?? 0;
  const half = width / 2;
  const at = (u: number, t: number): V3 => {
    // abre embaixo, curva em volta das costas, pregas verticais que crescem pra baixo
    const w = 1 + t * flare;
    let y = -t * length;
    if (st.ragged && t > 0.86) y -= (Math.abs(Math.sin(u * 7)) - 0.5) * 0.09 * ((t - 0.86) / 0.14);
    const fold = (Math.cos(u * Math.PI * 3) * 0.016 + Math.cos(u * Math.PI * 5 + 1) * 0.006) * Math.min(1, t * 1.6);
    return [top[0] + u * half * w, top[1] + y, top[2] + u * u * 0.1 * (1 - t * 0.5) - 0.02 * t + fold - lift];
  };
  const seed = (u: number, t: number) => Math.abs(Math.sin(u * 127.1 + t * 311.7) * 43758.5453) % 1;
  const tone = (u: number, t: number) => {
    if (hem > 0 && (t > 1 - hem || (t > 1 - hem * 1.65 && t < 1 - hem * 1.4))) return trim;
    if (hem > 0 && Math.abs(u) > 0.94) return trim;
    // fundo da prega e alto da capa mais escuros
    const f = Math.cos(u * Math.PI * 3) * 0.5 + 0.5;
    const k = (0.8 + 0.2 * f) * (0.82 + 0.18 * Math.min(1, t * 4)) * (0.96 + 0.08 * seed(Math.round(u * 5), 1));
    return dim(main, k);
  };
  const parts = [clothGrid(at, tone, 24, 26, hem > 0 ? [-0.94, 0.94] : [], hem > 0 ? [1 - hem, 1 - hem * 1.4, 1 - hem * 1.65] : [], 5)];
  if (st.emblem) parts.push(applique(at, half, length, 0, 0.52, sunShape(0.13), st.emblem, -0.012));
  if (st.stars)
    for (let i = 0; i < 34; i++) {
      const u = seed(i, 2) * 1.7 - 0.85, t = 0.1 + seed(i, 5) * 0.72;
      parts.push(applique(at, half * (1 + t * flare), length, u, t, sunShape(0.008 + seed(i, 9) * 0.014), st.stars, -0.006));
    }
  return mergeGeometries(parts)!;
}

// tabardo/saiote: painel com barra colorida e (opcional) emblema
export function panelCloth(top: V3, width: number, length: number, dirZ: number, main: string, trim: string, emblem: string | null, taper: number, curve: number, sideTrim = true): Geo {
  const half = width / 2;
  const at = (u: number, t: number): V3 => {
    const w = 1 + (taper - 1) * t;
    const fold = Math.cos(u * Math.PI * 2) * 0.009 * t;
    return [top[0] + u * half * w, top[1] - t * length, top[2] + dirZ * (-curve * u * u * 0.08 + 0.03 * t + fold)];
  };
  const e = 0.016 / half; // debrum de 1,6 cm
  const eb = 0.028 / length;
  const tone = (u: number, t: number) => (t > 1 - eb || (sideTrim && Math.abs(u) > 1 - e) ? trim : dim(main, (0.84 + 0.16 * (Math.cos(u * Math.PI * 2) * 0.5 + 0.5)) * (0.86 + 0.14 * Math.min(1, t * 4))));
  const parts = [clothGrid(at, tone, 10, 14, sideTrim ? [-1 + e, 1 - e] : [], [1 - eb], 5)];
  if (emblem) parts.push(applique(at, half, length, 0, 0.45, crossShape(half * 0.52), emblem, dirZ * 0.006));
  return mergeGeometries(parts)!;
}

// saiote em abas: gomos de um cone em volta do quadril (ângulos em rad, 0 = frente)
export function skirtCloth(y0: number, len: number, r: number, flare: number, sz: number, panels: [number, number][], main: string, edge: string, layer: number): Geo {
  return mergeGeometries(
    panels.map(([a0, a1], i) => {
      const at = (u: number, t: number): V3 => {
        const a = (a0 + a1) / 2 + ((a1 - a0) / 2) * u;
        // abre logo abaixo do cinto pra passar por cima do quadril e da coxa
        const R = r + flare * (1 - Math.pow(1 - t, 3)) + (i % 2) * 0.004 - 0.006 * u * u * t;
        const y = y0 - t * len - 0.012 * t * (1 - u * u); // ponta arredondada
        return [Math.sin(a) * R, y, Math.cos(a) * R * sz];
      };
      const e = 0.012 / (((a1 - a0) / 2) * r), eb = 0.016 / len;
      const tone = (u: number, t: number) => (t > 1 - eb || Math.abs(u) > 1 - e ? edge : dim(main, 0.8 + 0.2 * Math.min(1, t * 3)));
      return clothGrid(at, tone, Math.max(4, Math.round((a1 - a0) * 7)), 8, [-1 + e, 1 - e], [1 - eb], layer);
    }),
  )!;
}

export const P = (b: string, dx = 0, dy = 0, dz = 0): V3 => {
  const h = restHead(b);
  return [h.x + dx, h.y + dy, h.z + dz];
};

// skinning de uma malha esculpida em grupos (atributo "grp"): cada vértice só considera os
// ossos do próprio grupo — o braço nunca puxa o tronco e vice-versa, mesmo com a pele contínua
// `spread`: grupos esculpidos com o braço aberto — depois de pesar, cada vértice volta pra pose
// de repouso pelo inverso do próprio skinning (a axila sai limpa e a dobra do ombro, contínua)
// pano da saia: preso no quadril em cima, vai com a coxa do seu lado embaixo (e um pouco com a canela, se for comprida)
export function skirtWeights(p: THREE.Vector3): [string, number][] {
  const hy = REST.get("thighL")!.head.y, ky = REST.get("shinL")!.head.y, s = THREE.MathUtils.smoothstep(p.x, -0.13, 0.13);
  const sh = THREE.MathUtils.smoothstep(ky + 0.06 - p.y, 0, 0.3) * 0.42, th = THREE.MathUtils.smoothstep(hy + 0.05 - p.y, 0, 0.17) * 0.9 * (1 - sh);
  const l: [string, number][] = [["hips", 1 - th - sh], ["thighL", th * s], ["thighR", th * (1 - s)]];
  if (sh > 0) l.push(s > 0.5 ? ["shinL", sh * (s * 2 - 1)] : ["shinR", sh * (1 - s * 2)]), (l[0][1] += sh * (1 - Math.abs(s * 2 - 1)));
  return l;
}

export function skinGroups(g: Geo, boneLists: (string[] | "saia")[], sharp = 4, spread: (Spread | null)[] = [], cover?: { groups: number[]; y: number }): Geo {
  const pos = g.attributes.position, nor = g.attributes.normal;
  const grp = g.attributes.grp;
  const n = pos.count;
  const skinIndex = new Uint16Array(n * 4);
  const skinWeight = new Float32Array(n * 4);
  const p = new THREE.Vector3(), q = new THREE.Vector3();
  const moves = (b: string) => /^(upperArm|foreArm|hand|idx|fing|thumb|pad)/.test(b);
  const lists = boneLists.map((l) => (l === "saia" ? ["hips"] : l)).map((bones) => ({ ids: bones.map((b) => BONE_INDEX.get(b)!), segs: bones.map((b) => REST.get(b)!), mv: bones.map(moves) }));
  for (let i = 0; i < n; i++) {
    p.fromBufferAttribute(pos, i);
    const gi = Math.round(grp.getX(i));
    const L = lists[gi] ?? lists[0], sp = spread[gi];
    if (boneLists[gi] === "saia" || (cover && p.y > cover.y && cover.groups.includes(gi))) {
      skirtWeights(p).forEach(([b, w], k) => ((skinIndex[i * 4 + k] = BONE_INDEX.get(b)!), (skinWeight[i * 4 + k] = w)));
      continue;
    }
    if (sp) {
      const c = Math.cos(sp.ang), s = Math.sin(sp.ang), dx = p.x - sp.x, dy = p.y - sp.y;
      q.set(sp.x + dx * c + dy * s, sp.y - dx * s + dy * c, p.z);
    }
    nearest(L.ids, L.segs, (k) => (sp && L.mv[k] ? q : p), 3, sharp);
    let wm = 0;
    for (let k = 0; k < 3; k++) {
      if (nearW[k] === 0) continue;
      skinIndex[i * 4 + k] = L.ids[nearId[k]];
      skinWeight[i * 4 + k] = nearW[k];
      if (L.mv[nearId[k]]) wm += nearW[k];
    }
    if (sp && wm > 0) {
      // M = (1-w)·I + w·R(ang): matriz 2×2 [[a,-b],[b,a]], inversa direta
      const a = 1 - wm + wm * Math.cos(sp.ang), b = wm * Math.sin(sp.ang), det = a * a + b * b;
      const dx = p.x - sp.x, dy = p.y - sp.y;
      pos.setXY(i, sp.x + (a * dx + b * dy) / det, sp.y + (-b * dx + a * dy) / det);
      const nx = nor.getX(i), ny = nor.getY(i), l = Math.sqrt(det);
      nor.setXY(i, (a * nx + b * ny) / l, (-b * nx + a * ny) / l);
    }
  }
  g.deleteAttribute("grp");
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(skinIndex, 4));
  g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(skinWeight, 4));
  if (!g.attributes.mid) g.setAttribute("mid", new THREE.BufferAttribute(new Float32Array(n), 1));
  if (!g.attributes.shine) g.setAttribute("shine", new THREE.BufferAttribute(new Float32Array(n), 1));
  if (!g.attributes.tex) g.setAttribute("tex", new THREE.BufferAttribute(new Float32Array(n), 1));
  return g;
}

export function sculptBoth(out: Geo[], prims: Prim[], bones: string[], voxel: number, sharp = 4, opts: SculptOpts = {}) {
  out.push(skin(sculpt(prims, voxel, undefined, opts), bones, null, sharp));
  out.push(skin(sculpt(prims.map(mirrorPrim), voxel, undefined, opts), bones.map((b) => LR(b, "R")), null, sharp));
}

const S = {
  sack: "#dcb987",
  sackD: "#b8915a",
  straw: "#e1bf6e",
  wood: "#7d5130",
  rope: "#5e3f22",
  target: "#c83a3a",
  white: "#efe6d2",
  pot: "#c27a42",
  potD: "#8a4f26",
};

function buildDummy(): Geo {
  const g: Geo[] = [];
  const body: Prim[] = [
    ell(P("hips", 0, -0.02), [0.175, 0.12, 0.15], S.sackD, 0.05),
    ell(P("spine", 0, 0.03), [0.195, 0.13, 0.16], S.sack, 0.06),
    ell(P("chest", 0, 0.06), [0.21, 0.13, 0.16], S.sack, 0.06),
    ell(P("chest", 0, 0.16), [0.21, 0.065, 0.14], S.sack, 0.05),
    ring(P("spine", 0, -0.02), 0.188, 0.02, S.rope, 0.01, { sz: 0.82 }),
    ring(P("chest", 0, 0.15), 0.2, 0.02, S.rope, 0.01, { sz: 0.68 }),
    cone(P("neck", 0, -0.02), P("neck", 0, 0.09), 0.055, 0.052, S.sackD, 0.03),
    ell(P("neck", 0.05, 0.03, 0.03), [0.03, 0.05, 0.02], S.straw, 0.02),
    ell(P("neck", -0.04, 0.03, -0.03), [0.03, 0.05, 0.02], S.straw, 0.02),
    paint(ell(P("chest", 0, 0.05, 0.16), [0.095, 0.095, 0.07], S.white)),
    paint(ell(P("chest", 0, 0.05, 0.17), [0.052, 0.052, 0.07], S.target)),
  ];
  g.push(skin(sculpt(body, 0.024), ["hips", "spine", "spine2", "chest", "chest2", "neck"], null));
  const head: Prim[] = [
    ell(P("head", 0, 0.15), [0.145, 0.155, 0.145], S.sack, 0.04),
    ell(P("head", 0, 0.28), [0.175, 0.065, 0.175], S.pot, 0.02),
    ell(P("head", 0, 0.24), [0.19, 0.02, 0.19], S.potD, 0.01),
    ell(P("head", 0, 0.34), [0.032, 0.022, 0.032], S.pot, 0.02),
    paint(ell(P("head", 0.055, 0.16, 0.13), [0.024, 0.024, 0.06], S.rope)),
    paint(ell(P("head", -0.055, 0.16, 0.13), [0.024, 0.024, 0.06], S.rope)),
    paint(ell(P("head", 0, 0.07, 0.13), [0.055, 0.01, 0.06], S.rope)),
  ];
  g.push(skin(sculpt(head, 0.018), ["neck2", "head"], null));
  const arm: Prim[] = [
    ell(P("upperArmL", 0, -0.01), [0.09, 0.08, 0.09], S.sackD, 0.03),
    cone(P("upperArmL", 0, -0.03), P("foreArmL"), 0.036, 0.033, S.wood, 0.02),
    cone(P("foreArmL"), P("handL", 0, 0.02), 0.033, 0.03, S.wood, 0.02),
    ell(P("handL", 0, -0.05), [0.055, 0.062, 0.055], S.straw, 0.03),
    ell(P("handL", 0.02, -0.105), [0.026, 0.035, 0.022], S.straw, 0.02),
    ell(P("handL", -0.02, -0.095, 0.02), [0.022, 0.03, 0.02], S.straw, 0.02),
  ];
  sculptBoth(g, arm, ["chest2", "clavicleL", "upperArmL", "upperArmL2", "foreArmL", "foreArmL2", "handL"], 0.018);
  const leg: Prim[] = [
    cone(P("thighL", 0, 0.01), P("shinL", 0, 0.01), 0.092, 0.075, S.straw, 0.03),
    cone(P("shinL", 0, -0.01), P("footL", 0, 0.03), 0.075, 0.062, S.sackD, 0.03),
    ring(P("shinL"), 0.078, 0.018, S.rope, 0.01),
    ell(P("footL", 0, 0.015, 0.045), [0.062, 0.052, 0.105], S.wood, 0.03),
    ell(P("footL", 0.035, 0.07, -0.02), [0.026, 0.04, 0.02], S.straw, 0.02),
  ];
  sculptBoth(g, leg, ["hips", "thighL", "thighL2", "shinL", "shinL2", "footL", "toeL"], 0.02);
  return mergeGeometries(g)!;
}

export type BodyDef = () => Geo;
export const DUMMY_PARTS: BodyDef = buildDummy;

const geometryCache = new Map<BodyDef, Geo>();
function bodyGeometry(def: BodyDef) {
  let g = geometryCache.get(def);
  if (!g) {
    g = def();
    geometryCache.set(def, g);
  }
  return g;
}

// ------------------------------------------------------------------ armas
export type MainWeapon = "sword" | "greatsword" | "axe" | "bow" | "staff" | "crozier" | "lute" | "daggers";
export type WeaponId = MainWeapon | "katana" | "mace" | "axes" | "crossbow" | "wand" | "bell" | "flute" | "claws" | "longsword" | "warhammer" | "shortsword" | "halberd" | "twinswords" | "flail" | "handbows" | "club" | "scythe" | "banner" | "maracas" | "scepter";
export const PARES = new Set<WeaponId>(["axes", "daggers", "claws", "twinswords", "handbows", "maracas"]); // uma em cada mão, a esquerda espelhada
// de que classe é cada arma, dito pela primeira arma dela
export const MAIN_OF: Record<WeaponId, MainWeapon> = { greatsword: "greatsword", sword: "sword", axe: "axe", bow: "bow", staff: "staff", katana: "greatsword", mace: "sword", axes: "axe", crossbow: "bow", wand: "staff", crozier: "crozier", bell: "crozier", lute: "lute", flute: "lute", daggers: "daggers", claws: "daggers", longsword: "greatsword", warhammer: "sword", shortsword: "daggers", halberd: "greatsword", twinswords: "greatsword", flail: "sword", handbows: "bow", club: "axe", scythe: "staff", banner: "crozier", scepter: "crozier", maracas: "lute" };
const SO_TEMA = new Set<WeaponId>(["crozier", "bell", "lute", "flute", "daggers", "claws", "longsword", "warhammer", "shortsword", "halberd", "twinswords", "flail", "handbows", "club", "scythe", "banner", "maracas", "scepter"]); // só existem em tema
const faixaBaixa = (v: number) => (v >= 30 ? v : 48 + Math.min(2, v));
const BAINHA = new Set<WeaponId>(["sword", "katana", "longsword", "shortsword"]); // a bainha fica na cintura mesmo com a lâmina na mão
const chaveBainha = (id: WeaponId, v: number) => (id === "katana" ? -v : id === "longsword" ? 1e6 + v : id === "shortsword" ? 2e6 + v : v);
// a mão esquerda num número só: tipo (ordem de OFFS, sim/types.ts) × 10000 + desenho. −1 = nada, nem o orbe da varinha
export const tipoEsq = (n: number | null) => (n === null || n < 0 ? -1 : Math.floor(n / 10000));

export function paintGeo(g: Geo, hex: string): Geo {
  if (g.index) g = g.toNonIndexed();
  for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) arr.set([c.r, c.g, c.b], i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
  const sh = shineOf(hex);
  g.setAttribute("shine", new THREE.BufferAttribute(new Float32Array(n).fill(sh), 1));
  g.setAttribute("tex", new THREE.BufferAttribute(new Float32Array(n).fill(charTex(hex, sh)), 1));
  return g;
}
// escultura sem skinning (armas): mesma técnica do corpo, convertida pra não indexada
export function carved(prims: Prim[], voxel: number): Geo {
  const g = sculpt(prims, voxel).toNonIndexed();
  g.deleteAttribute("mid"); // armas se juntam com peças sem esse atributo
  return g;
}

// ------------------------------------------------------------------ armas por nível
// Cada tipo tem 3 níveis com DESENHO próprio (não só cor): o inicial é simples e enxuto,
// o intermediário ganha guarda trabalhada e acabamento, o de fim de jogo é maior, com
// silhueta marcante (lâmina ondulada, asas, gemas, runas brilhando).
export const GOLD = "#f2bd3e";
export const IRON = "#7a828e";
export const LEATH = "#4a2d18";
// metais das armas
markShiny(1, "#b9c2cc", "#d6e2ee", "#c0ccd8", "#c4ccd6", "#dfe9f3", "#f2ead8", "#cfd9e4", GOLD);
markShiny(0.7, IRON, "#8e98a4", "#8fa3b8", "#9aa8b8", "#40444f", "#ffd84a");

export function ext(s: THREE.Shape, thick: number, bevel = thick, curve = 8): Geo {
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: curve });
  g.translate(0, 0, -thick / 2);
  return g;
}
// desenho em XY (comprimento em +Y) → ao longo de +Z da mão
export function alongZ(g: Geo, z0: number) {
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, z0);
  return g;
}
// lâmina de perfil livre: meia-largura em função de t (0 = base, 1 = ponta)
function profBlade(len: number, z0: number, half: (t: number) => number, thick: number, n = 28): Geo {
  const s = new THREE.Shape();
  s.moveTo(-half(0), 0);
  for (let i = 1; i <= n; i++) s.lineTo(-half(i / n), (i / n) * len);
  for (let i = n - 1; i >= 0; i--) s.lineTo(half(i / n), (i / n) * len);
  s.closePath();
  return alongZ(ext(s, thick, thick * 0.8, 4), z0);
}
// Lâmina de desenho animado: seção em losango (fio, quilha, fio) com uma face clara e a outra
// escura já pintadas — o fio e a ponta se leem mesmo pequenos na tela.
export function blade(len: number, z0: number, half: (t: number) => number, thick: number, lit: string, dark: string, n = 26): Geo {
  const pos: number[] = [], nor: number[] = [], col: number[] = [];
  const A = new THREE.Color(lit), B = new THREE.Color(dark);
  const tri = (a: V3, b: V3, c: V3, k: THREE.Color, f: number): void => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const m = new THREE.Vector3(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]).normalize();
    if (m.y * f < 0) return tri(a, c, b, k, f); // normal sempre pra fora (senão a face se sombreia sozinha)
    for (const q of [a, b, c]) pos.push(...q), nor.push(m.x, m.y, m.z), col.push(k.r, k.g, k.b);
  };
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n, w0 = half(t0), w1 = Math.max(half(t1), 0.0004), y0 = thick * Math.min(1, w0 / half(0) + 0.15), y1 = i === n - 1 ? 0.0004 : thick * Math.min(1, w1 / half(0) + 0.15);
    const za = z0 + t0 * len, zb = z0 + t1 * len;
    for (const s of [1, -1]) for (const f of [1, -1]) {
      // face entre a quilha (x = 0) e o fio (x = ±w)
      const q0: V3 = [0, f * y0, za], q1: V3 = [0, f * y1, zb], e0: V3 = [s * w0, 0, za], e1: V3 = [s * w1, 0, zb], k = s > 0 ? A : B;
      tri(q0, q1, e0, k, f);
      tri(e0, q1, e1, k, f);
    }
  }
  const g = new THREE.BufferGeometry(), c = pos.length / 3;
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("shine", new THREE.BufferAttribute(new Float32Array(c).fill(0.35), 1));
  g.setAttribute("tex", new THREE.BufferAttribute(new Float32Array(c).fill(3), 1)); // 3 = lâmina (materials.ts)
  return g;
}
// folha: estreita na base, larga a dois terços e ponta longa
const leafHalf = (w: number, belly: number, tip: number) => (t: number) => {
  const b = w * (1 + belly * Math.sin(Math.min(1, t / (1 - tip * 0.6)) * Math.PI * 0.82) ** 2);
  return t < 1 - tip ? b : b * Math.pow(Math.max(0, (1 - t) / tip), 0.8);
};
// afunila de `w` com `taper` ao longo do comprimento e termina em ponta na fração `tip`
export const taperHalf = (w: number, taper: number, tip: number) => (t: number) => {
  const body = w * (1 - taper * t);
  return t < 1 - tip ? body : body * Math.max(0, (1 - t) / tip);
};

function buildWeapon(id: WeaponId, v = 0): Geo {
  if (v >= 900) return buildFoe(v); // arma de inimigo que não coube entre 10 e 29
  if (v >= 30) return buildTema(id, v);
  if (v >= 10) return buildFoe(v);
  if (id === "greatsword") return buildGreatsword(v);
  if (id === "sword") return buildSword(v);
  if (id === "axe") return buildAxe(v);
  if (id === "bow") return buildBow(v);
  if (id === "staff") return buildStaff(v);
  if (SO_TEMA.has(id)) return buildTema(id, faixaBaixa(v));
  return { katana: buildKatana, mace: buildMace, axes: buildTwinAxe, crossbow: buildCrossbow, wand: buildWand }[id as "katana"](v);
}

// Desenhos por faixa: 0 enferrujado · 3 bronze · 1 ferro · 2 fim de jogo.
export const RUST = "#8a6a56", RUSTD = "#5e463a", BRZ = "#c08142", BRZD = "#7d4a24", BRZG = "#e6bd66";
markShiny(0.7, BRZ, BRZG);
function buildGreatsword(v: number): Geo {
  if (v === 0) {
    // enferrujado: lâmina reta e lascada, guarda torta de ferro, cabo de trapo
    const chip = (t: number) => taperHalf(0.066, 0.12, 0.13)(t) - (Math.abs(t - 0.36) < 0.022 ? 0.016 : 0) - (Math.abs(t - 0.66) < 0.02 ? 0.014 : 0);
    return mergeGeometries([
      blade(0.98, 0.14, chip, 0.017, "#b3aaa0", "#7d6a5c", 40),
      carved([box([0, 0, 0.125], [0.155, 0.024, 0.026], RUSTD, 0.012, [0, 0.07, 0])], 0.011),
      carved([cone([0, 0, 0.1], [0, 0, -0.29], 0.029, 0.03, "#8a5a38"), ell([0, 0, 0.02], [0.037, 0.037, 0.02], "#c9a888", 0.004), ell([0, 0, -0.13], [0.037, 0.037, 0.02], "#c9a888", 0.004), ell([0, 0, -0.32], [0.045, 0.045, 0.038], RUSTD, 0.014)], 0.012),
    ])!;
  }
  if (v === 3) {
    // bronze: lâmina em folha, guarda em lua crescente e pomo redondo
    return mergeGeometries([
      blade(1.04, 0.15, leafHalf(0.06, 0.5, 0.24), 0.02, "#e3a95e", "#a0662e", 34),
      carved([
        cone([0, 0, 0.125], [0.17, 0, 0.16], 0.036, 0.024, BRZG, 0.02), cone([0, 0, 0.125], [-0.17, 0, 0.16], 0.036, 0.024, BRZG, 0.02),
        cone([0.17, 0, 0.16], [0.2, 0, 0.23], 0.024, 0.009, BRZG, 0.02), cone([-0.17, 0, 0.16], [-0.2, 0, 0.23], 0.024, 0.009, BRZG, 0.02),
        ell([0, 0, 0.135], [0.05, 0.044, 0.044], BRZD, 0.004),
      ], 0.011),
      carved([cone([0, 0, 0.1], [0, 0, -0.29], 0.029, 0.031, "#8e2a26"), ell([0, 0, -0.1], [0.036, 0.036, 0.014], BRZG, 0.004), ell([0, 0, -0.335], [0.052, 0.052, 0.046], BRZG, 0.012)], 0.012),
    ])!;
  }
  if (v === 1) {
    // ferro: lâmina larga de cavaleiro, guarda dourada com pontas viradas pra lâmina e gema azul
    return mergeGeometries([
      blade(1.14, 0.17, taperHalf(0.09, 0.2, 0.17), 0.022, "#eef4fb", "#9fb0c4"),
      carved([
        box([0, 0, 0.2], [0.094, 0.024, 0.045], GOLD, 0.014),
        cone([-0.2, 0, 0.135], [0.2, 0, 0.135], 0.033, 0.033, GOLD, 0.02),
        cone([0.2, 0, 0.135], [0.255, 0, 0.24], 0.033, 0.012, GOLD, 0.02), cone([-0.2, 0, 0.135], [-0.255, 0, 0.24], 0.033, 0.012, GOLD, 0.02),
        ell([0, 0, 0.155], [0.046, 0.05, 0.046], "#3fa8ff", 0),
      ], 0.011),
      carved([cone([0, 0, 0.1], [0, 0, -0.29], 0.03, 0.032, "#2f3f78"), ell([0, 0, -0.02], [0.038, 0.038, 0.013], GOLD, 0.004), ell([0, 0, -0.16], [0.038, 0.038, 0.013], GOLD, 0.004), box([0, 0, -0.34], [0.05, 0.05, 0.05], GOLD, 0.016, [0, 0, Math.PI / 4]), ell([0, 0, -0.34], [0.026, 0.06, 0.026], "#3fa8ff", 0)], 0.012),
    ])!;
  }
  // fim de jogo: lâmina enorme e ondulada de aço escuro com núcleo em brasa, guarda em asas
  const flame = (t: number) => {
    const w = 0.108 - 0.035 * t, tip = t < 0.84 ? 1 : (1 - t) / 0.16;
    return Math.max(0, (w + 0.016 * Math.sin(t * Math.PI * 8) * (1 - t)) * tip);
  };
  const guard: Prim[] = [ell([0, 0, 0.15], [0.078, 0.052, 0.07], "#2a2a32", 0.02), ell([0, 0, 0.15], [0.036, 0.062, 0.036], "#ff3a3a", 0)];
  for (const q of [1, -1]) guard.push(cone([q * 0.05, 0, 0.16], [q * 0.3, 0, 0.32], 0.038, 0.008, "#2a2a32", 0.02), cone([q * 0.05, 0, 0.14], [q * 0.34, 0, 0.18], 0.034, 0.006, "#2a2a32", 0.02), cone([q * 0.04, 0, 0.13], [q * 0.26, 0, 0.06], 0.028, 0.005, "#2a2a32", 0.02));
  return mergeGeometries([
    blade(1.3, 0.16, flame, 0.022, "#5a606e", "#30343e", 48),
    paintGeo(profBlade(1.05, 0.2, taperHalf(0.018, 0.5, 0.15), 0.02), "#ff7a2a"),
    carved(guard, 0.011),
    carved([cone([0, 0, 0.1], [0, 0, -0.34], 0.03, 0.032, "#4a1a1a"), ell([0, 0, 0.0], [0.038, 0.038, 0.013], GOLD, 0.004), ell([0, 0, -0.18], [0.038, 0.038, 0.013], GOLD, 0.004), ell([0, 0, -0.38], [0.052, 0.052, 0.042], "#2a2a32", 0.02), ell([0, 0, -0.38], [0.024, 0.06, 0.024], "#ff3a3a", 0)], 0.012),
  ])!;
}

function buildSword(v: number): Geo {
  if (v === 0) {
    const chip = (t: number) => taperHalf(0.047, 0.1, 0.17)(t) - (Math.abs(t - 0.5) < 0.03 ? 0.013 : 0);
    return mergeGeometries([
      blade(0.64, 0.1, chip, 0.014, "#b3aaa0", "#7d6a5c", 34),
      carved([box([0, 0, 0.095], [0.088, 0.02, 0.02], RUSTD, 0.01)], 0.01),
      carved([cone([0, 0, 0.07], [0, 0, -0.09], 0.024, 0.026, "#8a5a38"), ell([0, 0, -0.105], [0.034, 0.034, 0.03], RUSTD, 0.014)], 0.011),
    ])!;
  }
  if (v === 3) {
    // gládio de bronze: folha curta e larga
    return mergeGeometries([
      blade(0.68, 0.11, leafHalf(0.044, 0.42, 0.26), 0.016, "#e3a95e", "#a0662e", 30),
      carved([cone([0, 0, 0.1], [0.095, 0, 0.115], 0.03, 0.022, BRZG, 0.02), cone([0, 0, 0.1], [-0.095, 0, 0.115], 0.03, 0.022, BRZG, 0.02)], 0.01),
      carved([cone([0, 0, 0.07], [0, 0, -0.09], 0.025, 0.027, "#8e2a26"), ell([0, 0, -0.115], [0.042, 0.042, 0.036], BRZG, 0.008)], 0.011),
    ])!;
  }
  if (v === 1) {
    return mergeGeometries([
      blade(0.8, 0.12, taperHalf(0.056, 0.14, 0.18), 0.016, "#eef4fb", "#9fb0c4"),
      carved([cone([-0.13, 0, 0.105], [0.13, 0, 0.105], 0.024, 0.024, GOLD, 0.02), ell([0.14, 0, 0.105], [0.034, 0.03, 0.036], GOLD, 0.01), ell([-0.14, 0, 0.105], [0.034, 0.03, 0.036], GOLD, 0.01), ell([0, 0, 0.11], [0.034, 0.04, 0.034], "#3fa8ff", 0)], 0.01),
      carved([cone([0, 0, 0.07], [0, 0, -0.1], 0.025, 0.027, "#2f3f78"), ell([0, 0, -0.125], [0.044, 0.044, 0.042], GOLD, 0.01)], 0.012),
    ])!;
  }
  const guard: Prim[] = [ell([0, 0, 0.1], [0.06, 0.034, 0.06], GOLD, 0.02), ell([0, 0, 0.1], [0.03, 0.044, 0.03], "#3ab8ff", 0)];
  for (const q of [1, -1]) for (let i = 0; i < 3; i++) guard.push(cone([q * 0.04, 0, 0.1 - i * 0.01], [q * (0.15 + i * 0.03), 0, 0.17 + i * 0.03 - i * i * 0.025], 0.023 - i * 0.003, 0.005, i === 1 ? "#fff4d0" : GOLD, 0.012));
  return mergeGeometries([
    blade(0.92, 0.11, leafHalf(0.05, 0.4, 0.22), 0.018, "#fffaf0", "#e0c884", 34),
    carved(guard, 0.009),
    carved([cone([0, 0, 0.07], [0, 0, -0.11], 0.025, 0.027, "#ece4d0"), ell([0, 0, -0.035], [0.032, 0.032, 0.012], GOLD, 0.004), ell([0, 0, -0.145], [0.044, 0.044, 0.044], GOLD, 0.02)], 0.01),
  ])!;
}

// escudo (mão esquerda do Paladino): desenho no plano YZ, face pra +X (lado de fora do braço)
function shieldFace(g: Geo) {
  g.rotateY(Math.PI / 2);
  return g;
}
function heater(w: number, h: number) {
  const s = new THREE.Shape();
  s.moveTo(-w, h * 0.42);
  s.quadraticCurveTo(0, h * 0.5, w, h * 0.42);
  s.quadraticCurveTo(w * 1.02, -h * 0.12, 0, -h * 0.5);
  s.quadraticCurveTo(-w * 1.02, -h * 0.12, -w, h * 0.42);
  return s;
}
function round(r: number, main: string, rim: string, extra: Prim[], bulge: string): Geo {
  const disc = new THREE.CylinderGeometry(r, r, 0.032, 30).rotateZ(Math.PI / 2), hoop = new THREE.TorusGeometry(r, 0.023, 8, 34).rotateY(Math.PI / 2);
  return mergeGeometries([paintGeo(disc, main), paintGeo(hoop, rim), carved([...extra, ell([0.022, 0, 0], [0.048, 0.072, 0.072], bulge, 0.01)], 0.009)])!;
}
function buildShield(v: number): Geo {
  if (v === 0) {
    // broquel de tábuas com aro e umbo enferrujados
    const p: Prim[] = [];
    for (const z of [-0.09, 0, 0.09]) p.push(box([0.017, 0, z], [0.004, Math.sqrt(0.23 * 0.23 - z * z) * 0.96, 0.006], "#5c3820", 0.002));
    return round(0.23, "#b07a45", RUSTD, p, RUST);
  }
  if (v === 3) {
    // escudo redondo de bronze: campo carmesim, aro grosso e raios
    const p: Prim[] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      p.push(cone([0.016, Math.cos(a) * 0.06, Math.sin(a) * 0.06], [0.014, Math.cos(a) * 0.2, Math.sin(a) * 0.2], 0.02, 0.008, BRZG, 0.004));
    }
    return round(0.26, "#a5302a", BRZ, p, BRZG);
  }
  if (v === 1) {
    // escudo de cavaleiro: aço, campo azul e o sol dourado do reino
    const p: Prim[] = [ell([0.046, 0.05, 0], [0.022, 0.062, 0.062], GOLD, 0.004)];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, k = i % 2 ? 0.115 : 0.15;
      p.push(cone([0.044, 0.05 + Math.cos(a) * 0.055, Math.sin(a) * 0.055], [0.042, 0.05 + Math.cos(a) * k, Math.sin(a) * k], 0.018, 0.005, GOLD, 0.004));
    }
    return mergeGeometries([paintGeo(shieldFace(ext(heater(0.235, 0.66), 0.022, 0.016)), "#d8e0ea"), paintGeo(shieldFace(ext(heater(0.193, 0.555), 0.08, 0.006)), "#2f55a8"), carved(p, 0.0075)])!;
  }
  // Égide Solar: grande, borda dourada larga, sol em relevo com raios e gema, asas no topo
  // e ponta inferior em lança
  const sun: Prim[] = [ell([0.034, 0.05, 0], [0.02, 0.085, 0.085], GOLD, 0.006), ell([0.048, 0.05, 0], [0.016, 0.04, 0.04], "#3ab8ff", 0)];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    sun.push(cone([0.034, 0.05 + Math.cos(a) * 0.08, Math.sin(a) * 0.08], [0.03, 0.05 + Math.cos(a) * (i % 2 ? 0.15 : 0.19), Math.sin(a) * (i % 2 ? 0.15 : 0.19)], 0.016, 0.003, GOLD, 0.004));
  }
  for (const s of [1, -1])
    for (let i = 0; i < 3; i++) sun.push(cone([0.0, 0.28, s * (0.16 - i * 0.03)], [0.0, 0.42 - i * 0.04, s * (0.34 - i * 0.05)], 0.022, 0.004, i === 1 ? "#fff4d0" : GOLD, 0.01));
  sun.push(cone([0, -0.34, 0], [0, -0.46, 0], 0.03, 0.003, GOLD, 0.01));
  return mergeGeometries([
    paintGeo(shieldFace(ext(heater(0.27, 0.72), 0.022, 0.012)), GOLD),
    paintGeo(shieldFace(ext(heater(0.235, 0.64), 0.052, 0.006)), "#f2ead6"),
    carved(sun, 0.008),
  ])!;
}
const shieldGeoCache = new Map<number, Geo>();
// arma e escudo também perdem o triângulo que não aparece
const ARMA_LEVE = { ver: 0.25, erro: 0.004, sombra: 0.05 };
export function shieldGeometry(v: number) {
  let g = shieldGeoCache.get(v);
  if (!g) shieldGeoCache.set(v, (g = enxuga(v >= 10000 ? buildEsquerda(tipoEsq(v), faixaBaixa(v % 10000)) : v >= 30 ? buildEscudoTema(v) : buildShield(v), ARMA_LEVE)));
  return g;
}

export function axeHead(scale: number, sx: number, z: number, color: string, thick = 0.02) {
  const h = new THREE.Shape();
  h.moveTo(0, -0.12 * scale);
  h.quadraticCurveTo(0.12 * scale, -0.16 * scale, 0.26 * scale, -0.22 * scale);
  h.quadraticCurveTo(0.34 * scale, 0, 0.26 * scale, 0.22 * scale);
  h.quadraticCurveTo(0.12 * scale, 0.16 * scale, 0, 0.12 * scale);
  h.lineTo(0, -0.12 * scale);
  const g = alongZ(ext(h, thick, 0.012), 0);
  if (sx < 0) g.scale(-1, 1, 1);
  g.translate(0.02 * sx, 0, z);
  return paintGeo(g, color);
}
// lâmina em meia-lua: raiz estreita, pontas compridas e fio bem curvo
export function crescent(k: number, z: number, color: string, edge: string, drop = 0) {
  const mk = (s: number, col: string, th: number, x0: number) => {
    const h = new THREE.Shape();
    h.moveTo(x0, -0.06 * k);
    h.quadraticCurveTo(0.13 * k, -0.07 * k, 0.17 * k * s, (-0.27 - drop) * k * s);
    h.quadraticCurveTo(0.41 * k * s, -0.02 * k, 0.17 * k * s, 0.27 * k * s);
    h.quadraticCurveTo(0.13 * k, 0.07 * k, x0, 0.06 * k);
    h.lineTo(x0, -0.06 * k);
    return paintGeo(alongZ(ext(h, th, 0.01), 0).translate(0.015, 0, z), col);
  };
  return [mk(1, edge, 0.016, 0), mk(0.86, color, 0.03, 0)];
}
function buildAxe(v: number): Geo {
  if (v === 3) {
    // bronze: lâmina barbada que desce pelo cabo, espigão atrás e faixas de couro vermelho
    return mergeGeometries([
      carved([cone([0, 0, -0.35], [0, 0, 0.92], 0.025, 0.023, "#6a4a2c"), ...[-0.2, -0.12, -0.04].map((z) => ell([0, 0, z], [0.032, 0.032, 0.02], "#8e2a26", 0.006)), ell([0, 0, -0.37], [0.036, 0.036, 0.036], BRZG, 0.01)], 0.013),
      ...crescent(0.92, 0.8, "#b87a3e", "#e6b874", 0.12),
      carved([ell([0, 0, 0.79], [0.044, 0.042, 0.1], BRZD, 0.014), cone([-0.03, 0, 0.8], [-0.17, 0, 0.83], 0.032, 0.004, "#dba05a", 0.012), ell([0, 0, 0.94], [0.026, 0.026, 0.03], BRZG, 0.01)], 0.011),
    ])!;
  }
  if (v === 0) {
    // Machado de Lenhador: cunha pequena de ferro, cabo de madeira clara
    return mergeGeometries([
      carved([cone([0, 0, -0.35], [0, 0, 0.88], 0.022, 0.02, "#8a6440"), ell([0, 0, -0.36], [0.028, 0.028, 0.03], "#6a4a2a", 0.02)], 0.013),
      axeHead(0.62, 1, 0.76, "#a4aeba", 0.024),
      carved([box([0, 0, 0.76], [0.035, 0.03, 0.07], "#7a848e", 0.01), box([-0.05, 0, 0.76], [0.03, 0.022, 0.035], "#7a848e", 0.008)], 0.01),
    ])!;
  }
  if (v === 1) {
    // Machado de Guerra: lâmina em meia-lua, colar de aço, cabo longo
    return mergeGeometries([
      carved([cone([0, 0, -0.35], [0, 0, 0.95], 0.026, 0.024, "#6b4426"), ell([0, 0, -0.36], [0.035, 0.035, 0.04], LEATH, 0.02)], 0.014),
      ...crescent(1.05, 0.82, "#8493a6", "#c3ced9"),
      carved([ell([0, 0, 0.82], [0.05, 0.045, 0.1], "#6f7e92", 0.02), ell([-0.06, 0, 0.82], [0.06, 0.02, 0.03], "#6f7e92", 0.02)], 0.012),
    ])!;
  }
  // Ceifador Rúnico: duas lâminas enormes de aço escuro com runas brilhando, espinho no topo,
  // colar com gema e cabo envolto em faixas
  return mergeGeometries([
    carved([
      cone([0, 0, -0.35], [0, 0, 0.98], 0.028, 0.026, "#2e2a30"),
      ell([0, 0, -0.2], [0.034, 0.034, 0.012], "#a8783a", 0.004),
      ell([0, 0, -0.05], [0.034, 0.034, 0.012], "#a8783a", 0.004),
      ell([0, 0, 0.3], [0.034, 0.034, 0.012], "#a8783a", 0.004),
      cone([0, 0, -0.36], [0, 0, -0.48], 0.04, 0.003, "#3a3f4a", 0.01),
      cone([0, 0, 0.95], [0, 0, 1.16], 0.04, 0.003, "#3a3f4a", 0.01),
    ], 0.013),
    axeHead(1.22, 1, 0.82, "#3e4452", 0.022),
    axeHead(1.22, -1, 0.82, "#3e4452", 0.022),
    axeHead(0.78, 1, 0.82, "#5ae0ff", 0.03),
    axeHead(0.78, -1, 0.82, "#5ae0ff", 0.03),
    carved([ell([0, 0, 0.82], [0.06, 0.055, 0.12], "#2a2a32", 0.02), ell([0, 0, 0.82], [0.026, 0.064, 0.03], "#5ae0ff", 0)], 0.012),
  ])!;
}

function bowLimb(len: number, depth: number, recurve: number, r: number) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const u = 2 * t - 1;
    pts.push(new THREE.Vector3(0, -depth * (1 - u * u) + recurve * Math.pow(Math.abs(u), 5), u * len * 0.5));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, r, 6, false);
}
function bowString(len: number, color: string, r = 0.004) {
  const s = new THREE.CylinderGeometry(r, r, len, 4);
  s.rotateX(Math.PI / 2);
  s.translate(0, -0.035, 0);
  return paintGeo(s, color);
}
function buildBow(v: number): Geo {
  if (v === 3) {
    // Arco de Caça: madeira avermelhada, ponteiras e colar de bronze, punho vermelho
    return mergeGeometries([
      paintGeo(bowLimb(0.88, 0.085, 0.03, 0.0175), "#9a5228"),
      carved([cone([0, -0.08, -0.06], [0, -0.08, 0.06], 0.0255, 0.0255, "#8e2a26"), ell([0, -0.08, 0.07], [0.029, 0.029, 0.012], BRZG, 0.004), ell([0, -0.08, -0.07], [0.029, 0.029, 0.012], BRZG, 0.004), ell([0, -0.055, 0.44], [0.021, 0.024, 0.034], BRZG, 0.01), ell([0, -0.055, -0.44], [0.021, 0.024, 0.034], BRZG, 0.01)], 0.01),
      bowString(0.86, "#efe6d2"),
    ])!;
  }
  if (v === 0) {
    // Arco Curto: madeira simples, empunhadura de couro
    return mergeGeometries([
      paintGeo(bowLimb(0.76, 0.075, 0.0, 0.015), "#9a6a3a"),
      carved([cone([0, -0.07, -0.05], [0, -0.07, 0.05], 0.022, 0.022, LEATH)], 0.012),
      bowString(0.74, "#e8e0cc"),
    ])!;
  }
  if (v === 1) {
    // Arco Longo: mais alto, pontas reforçadas em ouro
    return mergeGeometries([
      paintGeo(bowLimb(0.95, 0.09, 0.04, 0.018), "#7a4a22"),
      carved([cone([0, -0.085, -0.07], [0, -0.085, 0.07], 0.026, 0.026, LEATH)], 0.012),
      bowString(0.93, "#efe6d2"),
      carved([ell([0, -0.06, 0.47], [0.02, 0.02, 0.03], GOLD, 0.01), ell([0, -0.06, -0.47], [0.02, 0.02, 0.03], GOLD, 0.01)], 0.01),
    ])!;
  }
  // Arco Élfico: recurvo de madeira clara com lâminas em folha nas pontas, corda que brilha
  const leaf = (z: number, s: number) => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.quadraticCurveTo(0.06, 0.08, 0, 0.2);
    sh.quadraticCurveTo(-0.03, 0.08, 0, 0);
    const g = ext(sh, 0.006, 0.004);
    // folha no plano Y-Z, apontando pra trás e pra ponta
    g.rotateY(Math.PI / 2);
    g.rotateX(s > 0 ? -2.3 : -0.84);
    g.translate(0, 0.03, z);
    return paintGeo(g, "#e6f0e0");
  };
  return mergeGeometries([
    paintGeo(bowLimb(1.05, 0.11, 0.07, 0.017), "#e2c48a"),
    carved([cone([0, -0.11, -0.08], [0, -0.11, 0.08], 0.027, 0.027, "#2f7a3c"), ell([0, -0.11, 0], [0.034, 0.024, 0.024], "#5ae07a", 0)], 0.011),
    bowString(1.02, "#9affc8", 0.005),
    leaf(0.5, 1),
    leaf(-0.5, -1),
    leaf(0.3, 1),
    leaf(-0.3, -1),
    carved([ell([0, 0.06, 0.52], [0.018, 0.03, 0.05], GOLD, 0.01), ell([0, 0.06, -0.52], [0.018, 0.03, 0.05], GOLD, 0.01)], 0.01),
  ])!;
}

function buildStaff(v: number): Geo {
  if (v === 3) {
    // Cajado de Bronze: haste escura, aro de bronze aberto em cima e âmbar no meio
    return mergeGeometries([
      carved([
        cone([0, 0, -0.55], [0, 0, 0.6], 0.023, 0.027, "#5a3a24", 0.02), cone([0, 0, -0.55], [0, 0, -0.62], 0.026, 0.006, BRZG, 0.01),
        ell([0, 0, -0.18], [0.033, 0.033, 0.016], BRZG, 0.006), ell([0, 0, 0.28], [0.033, 0.033, 0.016], BRZG, 0.006), ell([0, 0, 0.58], [0.04, 0.04, 0.034], BRZD, 0.01),
        ...[-1, 1].flatMap((q) => [cone([0, 0, 0.6], [q * 0.1, 0, 0.68], 0.022, 0.02, BRZG, 0.02), cone([q * 0.1, 0, 0.68], [q * 0.1, 0, 0.8], 0.02, 0.016, BRZG, 0.02), cone([q * 0.1, 0, 0.8], [q * 0.035, 0, 0.88], 0.016, 0.005, BRZG, 0.02)]),
      ], 0.011),
      carved([ell([0, 0, 0.75], [0.052, 0.052, 0.06], "#ffab3a", 0)], 0.009),
    ])!;
  }
  if (v === 0) {
    // Cajado de Carvalho: galho torto com nós e a ponta enrolada, folhinhas
    const w = "#7a5434";
    return carved([
      cone([0, 0, -0.55], [0.015, 0.01, -0.12], 0.024, 0.026, w, 0.03),
      cone([0.015, 0.01, -0.12], [-0.012, 0, 0.32], 0.026, 0.026, w, 0.03),
      cone([-0.012, 0, 0.32], [0.02, 0, 0.6], 0.026, 0.03, w, 0.03),
      cone([0.02, 0, 0.6], [0.08, 0, 0.72], 0.03, 0.024, w, 0.03),
      cone([0.08, 0, 0.72], [0.04, 0, 0.8], 0.024, 0.02, w, 0.03),
      cone([0.04, 0, 0.8], [-0.02, 0, 0.75], 0.02, 0.016, w, 0.03),
      ell([0.0, 0.02, 0.1], [0.03, 0.03, 0.035], "#6a4a2c", 0.02),
      ell([0.01, -0.02, 0.45], [0.03, 0.03, 0.035], "#6a4a2c", 0.02),
      ell([0.06, 0.03, 0.66], [0.03, 0.012, 0.022], "#5aa84a", 0.005),
      ell([-0.03, 0.02, 0.64], [0.026, 0.01, 0.02], "#5aa84a", 0.005),
    ], 0.012);
  }
  if (v === 1) {
    // Cajado de Cristal: madeira torcida com garra segurando um cristal
    const shaft: Prim[] = [cone([0, 0, -0.55], [0, 0, 0.62], 0.024, 0.03, "#5d3b20", 0.02)];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      shaft.push(cone([0, 0, 0.6], [Math.cos(a) * 0.06, Math.sin(a) * 0.06, 0.76], 0.016, 0.01, "#5d3b20", 0.03));
    }
    shaft.push(ell([0, 0, 0.25], [0.036, 0.036, 0.016], GOLD, 0.01), ell([0, 0, -0.2], [0.032, 0.032, 0.014], GOLD, 0.01));
    return mergeGeometries([carved(shaft, 0.012), carved([ell([0, 0, 0.73], [0.055, 0.055, 0.065], "#5fd0ff", 0.01)], 0.01)])!;
  }
  // Cajado do Arquimago: haste escura com anéis de ouro, aro aberto com cristal flutuando
  // no meio, pontas em chifre e dois orbes menores orbitando
  const shaft: Prim[] = [
    cone([0, 0, -0.6], [0, 0, 0.62], 0.024, 0.03, "#2e2440", 0.02),
    cone([0, 0, -0.6], [0, 0, -0.7], 0.026, 0.004, GOLD, 0.01),
    ell([0, 0, -0.25], [0.034, 0.034, 0.014], GOLD, 0.006),
    ell([0, 0, 0.1], [0.034, 0.034, 0.014], GOLD, 0.006),
    ell([0, 0, 0.45], [0.038, 0.038, 0.016], GOLD, 0.006),
    ring([0, 0, 0.8], 0.13, 0.016, GOLD, 0.01),
    cone([0, 0, 0.6], [0.14, 0, 0.66], 0.022, 0.006, GOLD, 0.02),
    cone([0, 0, 0.6], [-0.14, 0, 0.66], 0.022, 0.006, GOLD, 0.02),
    cone([0.1, 0, 0.9], [0.06, 0, 1.04], 0.018, 0.003, GOLD, 0.01),
    cone([-0.1, 0, 0.9], [-0.06, 0, 1.04], 0.018, 0.003, GOLD, 0.01),
  ];
  return mergeGeometries([
    carved(shaft, 0.011),
    carved([ell([0, 0, 0.8], [0.05, 0.05, 0.075], "#c070ff", 0)], 0.009),
    carved([ell([0.19, 0, 0.72], [0.026, 0.026, 0.026], "#5ae0ff", 0), ell([-0.19, 0, 0.72], [0.026, 0.026, 0.026], "#5ae0ff", 0)], 0.009),
  ])!;
}

// ponta do rastro, empunhadura da mão esquerda (IK) e mão onde a arma fica, por arma
export interface WeaponInfo {
  hand: "handR" | "handL";
  trail: [V3, V3] | null;
  grip: V3 | null; // ponto (local da arma) onde a mão esquerda segura, se for de duas mãos
  tip: V3; // ponta (origem de projéteis / efeitos)
}
export const WEAPON_INFO: Record<WeaponId, WeaponInfo> = {
  sword: { hand: "handR", trail: [[0, 0, 0.25], [0, 0, 0.92]], grip: null, tip: [0, 0, 0.92] },
  greatsword: { hand: "handR", trail: [[0, 0, 0.3], [0, 0, 1.26]], grip: [0, 0, -0.2], tip: [0, 0, 1.26] },
  axe: { hand: "handR", trail: [[0, 0, 0.66], [0.3, 0, 0.82]], grip: [0, 0, -0.26], tip: [0.3, 0, 0.82] },
  bow: { hand: "handL", trail: null, grip: null, tip: [0, -0.06, 0] },
  staff: { hand: "handR", trail: [[0, 0, 0.45], [0, 0, 0.78]], grip: [0, 0, -0.28], tip: [0, 0, 0.74] },
  katana: { hand: "handR", trail: [[0, 0, 0.3], [-0.16, 0, 1.16]], grip: [0, 0, -0.18], tip: [-0.16, 0, 1.16] },
  mace: { hand: "handR", trail: [[0, 0, 0.35], [0, 0, 0.68]], grip: null, tip: [0, 0, 0.68] },
  axes: { hand: "handR", trail: [[0, 0, 0.35], [0.2, 0, 0.45]], grip: null, tip: [0.15, 0, 0.45] },
  crossbow: { hand: "handR", trail: null, grip: [0, -0.02, 0.21], tip: [0, 0.03, 0.46] },
  wand: { hand: "handR", trail: null, grip: null, tip: [0, 0, 0.42] },
  crozier: { hand: "handR", trail: [[0, 0, 0.5], [0, 0, 0.92]], grip: [0, 0, -0.3], tip: [0.03, 0, 0.8] },
  bell: { hand: "handR", trail: null, grip: null, tip: [0, 0, 0.3] },
  lute: { hand: "handL", trail: null, grip: null, tip: [0, 0.05, -0.4] },
  flute: { hand: "handR", trail: null, grip: [0, 0, 0.14], tip: [0, 0, 0.36] },
  daggers: { hand: "handR", trail: [[0, 0, 0.12], [0, 0, 0.46]], grip: null, tip: [0, 0, 0.44] },
  longsword: { hand: "handR", trail: [[0, 0, 0.27], [0, 0, 0.97]], grip: null, tip: [0, 0, 0.97] },
  warhammer: { hand: "handR", trail: [[0, 0, 0.6], [0.16, 0, 0.84]], grip: [0, 0, -0.24], tip: [0.16, 0, 0.84] },
  shortsword: { hand: "handR", trail: [[0, 0, 0.15], [0, 0, 0.6]], grip: null, tip: [0, 0, 0.59] },
  halberd: { hand: "handR", trail: [[0, 0, 0.8], [0.14, 0, 1.28]], grip: [0, 0, -0.3], tip: [0, 0, 1.3] },
  twinswords: { hand: "handR", trail: [[0, 0, 0.22], [0, 0, 0.79]], grip: null, tip: [0, 0, 0.79] },
  flail: { hand: "handR", trail: [[0, 0, 0.5], [0, 0, 0.86]], grip: [0, 0, -0.17], tip: [0, 0, 0.84] },
  handbows: { hand: "handR", trail: null, grip: null, tip: [0, 0.02, 0.31] },
  club: { hand: "handR", trail: [[0, 0, 0.5], [0, 0, 1.0]], grip: [0, 0, -0.2], tip: [0, 0, 0.98] },
  scythe: { hand: "handR", trail: [[0.1, 0, 1.06], [0.56, 0, 0.72]], grip: [0, 0, -0.24], tip: [0.16, 0, 1.0] },
  scepter: { hand: "handR", trail: [[0, 0, 0.3], [0, 0, 0.56]], grip: null, tip: [0, 0, 0.44] },
  banner: { hand: "handR", trail: [[0, 0, 0.8], [0, 0, 1.18]], grip: [0, 0, -0.26], tip: [0, 0, 1.16] },
  maracas: { hand: "handR", trail: [[0, 0, 0.16], [0, 0, 0.35]], grip: null, tip: [0, 0, 0.33] },
  claws: { hand: "handR", trail: [[-0.07, 0, 0.36], [0.07, 0, 0.38]], grip: null, tip: [0, 0, 0.4] },
};

// onde a arma fica guardada fora de combate: osso, posição da empunhadura, direção da lâmina e
// a normal da face larga (encostada nas costas ou na perna)
const STOW: Partial<Record<WeaponId, { bone: string; pos: V3; dir: V3; face: V3 }>> = {
  greatsword: { bone: "chest2", pos: [-0.2, 0.17, -0.185], dir: [0.52, -0.85, -0.03], face: [0, 0, -1] },
  axe: { bone: "chest2", pos: [0.1, -0.18, -0.19], dir: [-0.45, 0.89, 0], face: [0, 0, -1] },
  bow: { bone: "chest2", pos: [0.03, -0.05, -0.25], dir: [0.5, 0.86, 0], face: [0, 0, 1] },
  staff: { bone: "chest2", pos: [0.03, -0.05, -0.2], dir: [0.42, 0.9, 0], face: [0, 0, -1] },
  sword: { bone: "hips", pos: [0.196, 0.055, 0.075], dir: [0.1, -0.74, -0.67], face: [1, 0, 0] },
  katana: { bone: "hips", pos: [0.196, 0.07, 0.13], dir: [0.14, -0.56, -0.82], face: [1, 0, 0] },
  mace: { bone: "hips", pos: [0.215, 0.05, 0.04], dir: [0.16, -0.95, -0.26], face: [1, 0, 0] },
  axes: { bone: "chest2", pos: [0.13, -0.2, -0.185], dir: [-0.42, 0.9, 0], face: [0, 0, -1] },
  crossbow: { bone: "chest2", pos: [0, -0.06, -0.2], dir: [0.3, 0.95, 0], face: [0, 0, -1] },
  wand: { bone: "hips", pos: [-0.2, 0.05, 0.05], dir: [-0.12, -0.92, -0.36], face: [1, 0, 0] },
  crozier: { bone: "chest2", pos: [0.05, -0.1, -0.2], dir: [0.4, 0.91, 0], face: [0, 0, -1] },
  lute: { bone: "chest2", pos: [0.17, 0.3, -0.225], dir: [0.42, 0.9, 0.0], face: [0, 0, -1] },
  flute: { bone: "hips", pos: [-0.2, 0.08, 0.04], dir: [-0.1, -0.97, -0.15], face: [1, 0, 0] },
  daggers: { bone: "hips", pos: [-0.188, 0.085, -0.02], dir: [-0.12, -0.86, -0.5], face: [1, 0, 0] },
  claws: { bone: "hips", pos: [-0.2, 0.07, -0.03], dir: [-0.1, -0.93, -0.36], face: [1, 0, 0] },
  bell: { bone: "hips", pos: [-0.21, 0.06, 0.05], dir: [-0.1, -0.96, -0.2], face: [1, 0, 0] },
  longsword: { bone: "hips", pos: [0.196, 0.085, 0.13], dir: [0.12, -0.58, -0.8], face: [1, 0, 0] },
  warhammer: { bone: "chest2", pos: [0.1, -0.2, -0.2], dir: [-0.42, 0.9, 0], face: [0, 0, -1] },
  shortsword: { bone: "hips", pos: [0.19, 0.07, 0.05], dir: [0.12, -0.8, -0.58], face: [1, 0, 0] },
  halberd: { bone: "chest2", pos: [0.03, -0.1, -0.205], dir: [0.4, 0.91, 0], face: [0, 0, -1] },
  twinswords: { bone: "chest2", pos: [0.15, 0.2, -0.19], dir: [-0.5, -0.86, -0.03], face: [0, 0, -1] },
  flail: { bone: "hips", pos: [0.235, 0.08, 0.0], dir: [0.12, -0.93, -0.35], face: [1, 0, 0] },
  handbows: { bone: "hips", pos: [-0.215, 0.05, 0.02], dir: [-0.12, -0.94, -0.3], face: [1, 0, 0] },
  club: { bone: "chest2", pos: [0.13, -0.24, -0.23], dir: [-0.42, 0.9, 0], face: [0, 0, -1] },
  scythe: { bone: "chest2", pos: [0.05, -0.1, -0.2], dir: [0.3, 0.95, 0], face: [0, 0, -1] },
  scepter: { bone: "hips", pos: [0.215, 0.06, 0.03], dir: [0.1, 0.96, -0.24], face: [1, 0, 0] },
  banner: { bone: "chest2", pos: [0.03, -0.08, -0.215], dir: [0.3, 0.95, 0], face: [0, 0, -1] },
  maracas: { bone: "hips", pos: [-0.2, 0.06, 0.04], dir: [-0.12, -0.95, -0.2], face: [1, 0, 0] },
};
// a adaga de aparar guardada, no outro lado da cintura
const GUARDA_ESQ: Record<number, { bone: string; pos: V3; dir: V3; face: V3 }> = { 2: { bone: "hips", pos: [-0.19, 0.07, -0.01], dir: [-0.12, -0.84, -0.52], face: [1, 0, 0] } };
export const canStow = (id: WeaponId) => !!STOW[id];
function stowQuat(dir: V3, face: V3) {
  const z = new THREE.Vector3(...dir).normalize();
  const y = new THREE.Vector3(...face);
  y.addScaledVector(z, -y.dot(z)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z));
}
// bainha da espada (na cintura mesmo com a espada na mão)
const scabbards = new Map<number, Geo>();
function scabbardGeometry(id: WeaponId, v: number): Geo {
  if (id === "longsword" || id === "shortsword") v = faixaBaixa(v);
  const T = v >= 30 && v < 900 && scabbards.get(chaveBainha(id, v));
  if (T) return T;
  if (v >= 30 && v < 900) {
    const n = bainhaTema(id, v);
    scabbards.set(chaveBainha(id, v), n);
    return n;
  }
  if (id === "katana") return saya(v);
  let g = scabbards.get(v);
  if (g) return g;
  const len = [0.66, 0.83, 0.96, 0.7][v] ?? 0.8, w = [0.054, 0.062, 0.076, 0.07][v] ?? 0.06;
  const main = ["#6a4228", "#2f3f78", "#e4dcc8", "#8e2a26"][v] ?? "#5a3a26", metal = v === 0 ? IRON : v === 3 ? BRZG : GOLD;
  g = carved([
    box([0, 0, 0.1 + len / 2], [w, 0.0165, len / 2], main, 0.014),
    box([0, 0, 0.135], [w + 0.005, 0.021, 0.034], metal, 0.012, [0, 0, 0], 0.002),
    box([0, 0, 0.32], [w + 0.003, 0.0195, 0.013], metal, 0.008, [0, 0, 0], 0.002),
    cone([0, 0, 0.02 + len], [0, 0, 0.12 + len], w * 0.8, 0.012, metal, 0.004, { sz: 1 }),
    ring([0, 0.024, 0.16], 0.016, 0.005, metal, 0.002),
  ], 0.0085);
  scabbards.set(v, g);
  return g;
}

// bainha da daikatana: laca, na mesma curva da lâmina
const sayas = new Map<number, Geo>();
function saya(v: number): Geo {
  let g = sayas.get(v);
  if (g) return g;
  const len = [0.98, 1.08, 1.2, 1.02][v]!, k = [0.13, 0.18, 0.22, 0.16][v]!, col = ["#6a4228", "#1f2748", "#5a1820", "#7a2420"][v]!, metal = v === 0 ? IRON : v === 3 ? BRZG : GOLD;
  const w = [0.046, 0.052, 0.06, 0.05][v]!, tie = v === 0 ? "#c9a888" : v === 3 ? "#f0d8a0" : "#e8e2d0", z = (t: number) => 0.11 + len * t;
  g = carved([
    box([0, 0, z(0.5)], [w, 0.021, len / 2], col, 0.016),
    box([0, 0, z(0.02)], [w + 0.006, 0.026, 0.022], metal, 0.012, [0, 0, 0], 0.002),
    box([0, 0, z(0.24)], [w + 0.005, 0.025, 0.016], tie, 0.01, [0, 0, 0], 0.002),
    box([0, 0, z(0.985)], [w + 0.003, 0.024, 0.04], metal, 0.014, [0, 0, 0], 0.002),
  ], 0.0092);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) - k * Math.max(0, (p.getZ(i) - 0.11) / len) ** 2);
  sayas.set(v, g);
  return g;
}

const weaponGeoCache = new Map<string, Geo>();
export function weaponGeometry(id: WeaponId, variant = 0) {
  const key = id + ":" + variant;
  let g = weaponGeoCache.get(key);
  if (!g) {
    g = enxuga(buildWeapon(id, variant), ARMA_LEVE);
    weaponGeoCache.set(key, g);
  }
  return g;
}
// o que vai na outra mão: o segundo machado (espelhado) ou o orbe da varinha
const offCache = new Map<string, Geo>();
function mirrored(g: Geo): Geo {
  const m = g.clone().scale(-1, 1, 1);
  if (m.index) { // malha enxuta: o triângulo mora no índice (mexer nos vértices embaralharia tudo)
    const I = m.index.array;
    for (let i = 0; i + 2 < I.length; i += 3) { const q = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = q; }
    return m;
  }
  for (const a of Object.values(m.attributes) as THREE.BufferAttribute[])
    for (let i = 0; i < a.count; i += 3) // desfaz a inversão das faces trocando dois vértices
      for (let c = 0; c < a.itemSize; c++) {
        const q = a.array[(i + 1) * a.itemSize + c];
        a.array[(i + 1) * a.itemSize + c] = a.array[(i + 2) * a.itemSize + c];
        a.array[(i + 2) * a.itemSize + c] = q;
      }
  return m;
}
export function offhandGeometry(id: WeaponId, variant = 0): Geo | null {
  if (id === "bell") {
    let g = offCache.get("bell:" + variant);
    if (!g) offCache.set("bell:" + variant, (g = enxuga(livroTema(variant >= 30 ? variant : 48 + Math.min(2, variant)), ARMA_LEVE)));
    return g;
  }
  if ((!PARES.has(id) && id !== "wand") || (id === "wand" && variant >= 10 && variant < 30) || variant === 22) return null;
  const key = id + ":" + variant;
  let g = offCache.get(key);
  if (!g) offCache.set(key, (g = id === "wand" ? (enxuga(variant >= 30 ? buildOrbTema(variant) : buildOrb(variant), ARMA_LEVE)) : mirrored(weaponGeometry(id, variant))));
  return g;
}
// Peças de arma, uma a uma. Esculpir uma bainha leva 100 a 300 ms: no meio da luta (chefe chamando reforço, gente chegando
// armada) isso parava a tela. PEDE_PECA é posto pelo escultor.ts e faz a escultura fora da linha principal; enquanto ela não
// chega, a peça existe vazia, já no lugar certo.
export type TipoPeca = "arma" | "outra" | "bainha" | "escudo" | "solta" | "corrente";
const soltas = new Map<string, Geo>();
export const PEDE_PECA: { f: null | ((t: TipoPeca, id: WeaponId, v: number, done: (g: Geo) => void, cena: boolean) => void) } = { f: null };
const temOutra = (id: WeaponId, v: number) => id === "bell" || (!((!PARES.has(id) && id !== "wand") || (id === "wand" && v >= 10 && v < 30)) && v !== 22);
const cachePeca = (t: TipoPeca, id: WeaponId, v: number): [Map<string | number, Geo>, string | number] =>
  t === "arma" ? [weaponGeoCache, id + ":" + v] : t === "outra" ? [offCache, id + ":" + v] : t === "escudo" ? [shieldGeoCache as Map<string | number, Geo>, v] : t === "solta" || t === "corrente" ? [soltas, `${t}:${id}:${v}`]
  : id === "katana" && !(v >= 30 && v < 900) ? [sayas as Map<string | number, Geo>, v] : [scabbards as Map<string | number, Geo>, chaveBainha(id, id === "longsword" || id === "shortsword" ? faixaBaixa(v) : v)];
export const fazPeca = (t: TipoPeca, id: WeaponId, v: number): Geo => (t === "arma" ? weaponGeometry(id, v) : t === "outra" ? offhandGeometry(id, v)! : t === "escudo" ? shieldGeometry(v) : t === "solta" || t === "corrente" ? soltaGeometry(t, id, v) : scabbardGeometry(id, v));
function soltaGeometry(t: TipoPeca, id: WeaponId, v: number) { const k = `${t}:${id}:${v}`; let g = soltas.get(k); if (!g) soltas.set(k, (g = buildSolta(id, v, t === "corrente" ? 1 : 0))); return g; }
export function guardaPeca(t: TipoPeca, id: WeaponId, v: number, g: Geo) { const [c, k] = cachePeca(t, id, v); c.has(k) || c.set(k, g); return c.get(k)!; }
export const pecaPronta = (t: TipoPeca, id: WeaponId, v: number) => { const [c, k] = cachePeca(t, id, v); return c.get(k); };
// as peças que uma arma (e o escudo) usa. O par de machados é o primeiro espelhado: sai na hora, da malha pronta
// orbe, livro, tomo e relicário boiam, e a lanterna pende a prumo: nenhum fica preso num osso (Hero.boia)
export const boia = (n: number | null) => tipoEsq(n) >= 3;
const naMao = (n: number | null) => n !== null && n >= 0 && !boia(n);
const SOLTAS = new Set<WeaponId>(["flail", "banner"]); // têm uma peça que mexe sozinha: a bola, o pano
type Peca = [TipoPeca, WeaponId, number];
// a segunda peça: a irmã espelhada, a solta, ou o que boia. Nos inimigos e moradores (escudo null), varinha e sineta ganham o orbe e o livro do mesmo desenho
const parDe = (id: WeaponId, v: number, esq: number | null): Peca | null =>
  boia(esq) ? ["escudo", "sword", esq!] : SOLTAS.has(id) ? ["solta", id, faixaBaixa(v)] : PARES.has(id) || ((id === "wand" || id === "bell") && esq === null) ? (temOutra(id, v) ? ["outra", id, v] : null) : null;
export const pecasDe = (id: WeaponId, v: number, escudo: number | null): Peca[] => {
  const q = parDe(id, v, escudo);
  return [["arma", id, v], ...(q && !PARES.has(id) ? [q] : []), ...(id === "flail" ? [["corrente", id, faixaBaixa(v)] as Peca] : []), ...(BAINHA.has(id) ? [["bainha", id, v] as Peca] : []), ...(naMao(escudo) ? [["escudo", "sword", escudo] as Peca] : [])];
};
const VAZIA = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(0), 3));
function malhaDe(t: TipoPeca, id: WeaponId, v: number, mat: THREE.Material): THREE.Mesh {
  if (!PEDE_PECA.f || pecaPronta(t, id, v)) return new THREE.Mesh(fazPeca(t, id, v), mat);
  const m = new THREE.Mesh(VAZIA as Geo, mat);
  if (t === "outra" && PARES.has(id)) PEDE_PECA.f("arma", id, v, () => (m.geometry = fazPeca(t, id, v)), true);
  else PEDE_PECA.f(t, id, v, (g) => (m.geometry = g), true);
  return m;
}
// a arma inteira numa malha só, pros ícones: machados cruzados, varinha com o orbe do lado
// junta malhas de origens diferentes (torno, escultura): só o que todas têm em comum
function junta(gs: Geo[]): Geo {
  const l = gs.map((g) => (g.index ? g.toNonIndexed() : g));
  for (const g of l) for (const a of Object.keys(g.attributes)) if (!l.every((q) => q.attributes[a])) g.deleteAttribute(a);
  return mergeGeometries(l)!;
}
export function weaponPhoto(id: WeaponId, variant = 0): Geo {
  const g = weaponGeometry(id, variant).clone(), off = offhandGeometry(id, variant)?.clone();
  if (!off) return g;
  // o livro aberto de frente, de pé, e a sineta na quina
  if (id === "bell") return junta([livroTema(variant >= 30 ? variant : 48 + Math.min(2, variant)).scale(1.3, 1.3, 1.3).rotateZ(-0.12), g.scale(1.1, 1.1, 1.1).rotateY(0.62).translate(0.12, 0.13, 0.03)]);
  if (id === "wand") return mergeGeometries([g.translate(-0.06, 0, 0), off.rotateX(Math.PI / 2).translate(0.13, 0, 0.16)])!;
  return mergeGeometries([g.translate(0, 0, -0.16).rotateY(0.62).translate(0, 0.03, 0), off.translate(0, 0, -0.16).rotateY(-0.62).translate(0, -0.03, 0)])!;
}

// flecha (projétil) — haste, ponta e penas
let arrowGeo: Geo | null = null;
export function arrowGeometry(): Geo {
  if (arrowGeo) return arrowGeo;
  const shaft = new THREE.CylinderGeometry(0.008, 0.008, 0.62, 5);
  shaft.rotateX(Math.PI / 2);
  const tip = new THREE.ConeGeometry(0.022, 0.07, 5);
  tip.rotateX(Math.PI / 2);
  tip.translate(0, 0, 0.34);
  const f1 = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, -0.3), new THREE.Vector3(0, 0.04, -0.24), new THREE.Vector3(0, 0, -0.18)]);
  f1.setIndex([0, 1, 2]);
  f1.computeVertexNormals();
  const f2 = f1.clone().rotateZ(Math.PI * 0.66);
  const f3 = f1.clone().rotateZ(-Math.PI * 0.66);
  arrowGeo = mergeGeometries([paintGeo(shaft, "#8a5a2a"), paintGeo(tip, "#cfd9e4"), paintGeo(f1, "#f0f0f0"), paintGeo(f2, "#cc2f3a"), paintGeo(f3, "#f0f0f0")])!;
  return arrowGeo;
}

// corpo provisório (um ponto) até o personagem de verdade ser montado
let emptyGeo: Geo | null = null;
export const EMPTY_PARTS: BodyDef = () => (emptyGeo ??= skin(paintGeo(new THREE.TetrahedronGeometry(0.001), "#000000"), ["hips"], null));

export interface RigOptions {
  parts: BodyDef;
  material?: THREE.Material;
  weapon?: WeaponId | null;
  weaponMaterial?: THREE.Material;
  face?: boolean;
}

export class Rig {
  group = new THREE.Group();
  mesh: THREE.SkinnedMesh;
  bones: Record<string, THREE.Bone> = {};
  boneList: THREE.Bone[] = [];
  weapon: THREE.Mesh | null = null;
  weaponId: WeaponId | null = null;
  weaponVariant = 0;
  // segundo machado ou orbe (o orbe flutua: quem o move é o Hero)
  off: THREE.Mesh | null = null;
  // escudo preso no antebraço esquerdo (Paladino)
  shield: THREE.Mesh | null = null;
  shieldVariant: number | null = null;
  material: THREE.Material;
  weaponMaterial: THREE.Material;
  face: Face | null = null;
  // arma e escudo guardados (costas / cintura)
  stowed = false;
  // folga extra atrás quando há capa
  backOff = 0;
  private scabbard: THREE.Mesh | null = null;

  constructor(opts: RigOptions) {
    for (const [name, parent, off] of BONE_DEFS) {
      const b = new THREE.Bone();
      b.name = name;
      b.position.set(...off);
      if (parent) this.bones[parent].add(b);
      this.bones[name] = b;
      this.boneList.push(b);
    }
    this.material =
      opts.material ?? animeMaterial({ char: true });
    this.mesh = new THREE.SkinnedMesh(bodyGeometry(opts.parts), this.material);
    this.mesh.add(this.bones.root);
    this.mesh.updateMatrixWorld(true);
    this.mesh.bind(new THREE.Skeleton(this.boneList));
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.group.add(this.mesh);
    this.weaponMaterial =
      opts.weaponMaterial ?? animeMaterial({ char: true });
    if (opts.weapon) this.setWeapon(opts.weapon);
    if (opts.face) this.face = new Face(this.bones.head);
  }

  // troca o corpo (outra classe) mantendo esqueleto, pose e materiais
  setBody(def: BodyDef) {
    this.mesh.geometry = bodyGeometry(def);
  }

  // corpo já montado (personagem com equipamentos — ver gear.ts)
  setGeometry(g: Geo) {
    this.mesh.geometry = g;
  }

  setWeapon(id: WeaponId, variant = 0) {
    if (this.weaponId === id && this.weaponVariant === variant) return;
    const wasVisible = this.weapon?.visible ?? true;
    if (this.weapon) this.weapon.removeFromParent();
    this.weaponId = id;
    this.weaponVariant = variant;
    const info = WEAPON_INFO[id];
    this.weapon = malhaDe("arma", id, variant, this.weaponMaterial);
    this.weapon.visible = wasVisible;
    this.weapon.castShadow = true;
    this.weapon.layers.mask = this.mesh.layers.mask;
    this.scabbard?.removeFromParent();
    this.scabbard = null;
    this.parFeito = "";
    this.montaPar();
    if (BAINHA.has(id)) {
      const st = STOW[id]!;
      this.scabbard = malhaDe("bainha", id, variant, this.weaponMaterial);
      this.scabbard.castShadow = true;
      this.scabbard.layers.mask = this.mesh.layers.mask;
      this.scabbard.position.set(...st.pos);
      this.scabbard.quaternion.copy(stowQuat(st.dir, st.face));
      this.bones.hips.add(this.scabbard);
    }
    this.place(info);
  }

  // a segunda arma, o que boia, ou a peça que mexe sozinha (a corrente do mangual vem junto)
  corrente: THREE.Mesh | null = null;
  private parFeito = "";
  private montaPar() {
    const id = this.weaponId, q = id && parDe(id, this.weaponVariant, this.shieldVariant), k = `${id}:${q}`;
    if (k === this.parFeito) return;
    this.parFeito = k;
    this.off?.removeFromParent(), this.corrente?.removeFromParent();
    this.off = this.corrente = null;
    if (!id || !q) return;
    const nova = (p: Peca) => { const m = malhaDe(...p, this.weaponMaterial); (m.visible = this.weapon?.visible ?? true), (m.castShadow = true), (m.layers.mask = this.mesh.layers.mask); return m; };
    this.off = nova(q);
    if (id === "flail") this.group.add((this.corrente = nova(["corrente", id, q[2]])));
    if (id === "banner") this.weapon!.add(this.off); else if (!PARES.has(id)) this.group.add(this.off);
  }

  // prende a arma na mão ou no lugar de guardar
  private place(info = this.weaponId ? WEAPON_INFO[this.weaponId] : null) {
    if (!this.weapon || !info || !this.weaponId) return;
    const st = this.stowed ? STOW[this.weaponId] : undefined;
    this.weapon.removeFromParent();
    if (st) {
      this.weapon.position.set(st.pos[0], st.pos[1], st.pos[2] - (st.bone === "chest2" ? this.backOff : 0));
      // com capa, a lâmina se afasta embaixo pra dar espaço ao pano
      const dir: V3 = st.bone === "chest2" && this.backOff > 0 ? [st.dir[0], st.dir[1], -0.33] : st.dir;
      this.weapon.quaternion.copy(stowQuat(dir, st.face));
      this.bones[st.bone].add(this.weapon);
    } else {
      this.weapon.quaternion.identity();
      this.weapon.position.set(0, info.hand === "handR" ? -0.06 : -0.055, 0.01);
      this.bones[info.hand].add(this.weapon);
    }
    if (this.off && PARES.has(this.weaponId)) {
      // o segundo machado repete o primeiro, espelhado
      this.off.removeFromParent();
      const p = this.weapon.position, q = this.weapon.quaternion;
      this.off.position.set(-p.x, p.y, p.z - (st ? 0.03 : 0));
      this.off.quaternion.set(q.x, -q.y, -q.z, q.w);
      this.bones[st ? st.bone : "handL"].add(this.off);
    }
    if (this.shield) {
      this.shield.removeFromParent();
      const k = tipoEsq(this.shieldVariant), ge = GUARDA_ESQ[k];
      if (ge && st) {
        this.shield.position.set(ge.pos[0], ge.pos[1], ge.pos[2] - (ge.bone === "chest2" ? this.backOff : 0));
        this.shield.quaternion.copy(stowQuat(ge.dir, ge.face));
        this.bones[ge.bone].add(this.shield);
      } else if (ge) {
        this.shield.position.set(0, -0.06, 0.01);
        this.shield.quaternion.identity();
        this.bones.handL.add(this.shield);
      } else if (k === 1 && !st) { // o broquel vai perto do punho, não no meio do braço
        this.shield.position.set(0.07, -0.13, 0.01);
        this.shield.rotation.set(0, 0, 0);
        this.bones.foreArmL2.add(this.shield);
      } else if (st) {
        this.shield.position.set(0, -0.03, -0.185 - this.backOff);
        this.shield.rotation.set(0, Math.PI / 2, 0);
        this.bones.chest2.add(this.shield);
      } else {
        // centro do escudo no meio do antebraço, por fora; topo do escudo pro lado do cotovelo
        this.shield.position.set(0.085, -0.02, 0.0);
        this.shield.rotation.set(0, 0, 0);
        this.bones.foreArmL2.add(this.shield);
      }
    }
  }

  stow(on: boolean, backOff = this.backOff) {
    if (this.stowed === on && this.backOff === backOff) return;
    this.stowed = on;
    this.backOff = backOff;
    this.place();
  }

  setShield(variant: number | null) {
    if (this.shieldVariant === variant) return;
    this.shield?.removeFromParent();
    this.shield = null;
    this.shieldVariant = variant;
    this.montaPar();
    if (!naMao(variant)) return this.place();
    this.shield = malhaDe("escudo", "sword", variant!, this.weaponMaterial);
    this.shield.visible = this.weapon?.visible ?? true;
    this.shield.castShadow = true;
    this.shield.layers.mask = this.mesh.layers.mask;
    this.place();
  }

  // copia a pose (ossos + transform + arma) de outro rig — usado pelas pós-imagens
  copyPoseFrom(src: Rig) {
    if (src.weaponId) this.setWeapon(src.weaponId, src.weaponVariant);
    this.setShield(src.shieldVariant);
    this.stow(src.stowed, src.backOff);
    for (const k of ["off", "corrente"] as const) { const a = this[k], b = src[k]; if (a && b && b.parent === src.group) a.position.copy(b.position), a.quaternion.copy(b.quaternion), a.scale.copy(b.scale); }
    if (this.mesh.geometry !== src.mesh.geometry) this.mesh.geometry = src.mesh.geometry;
    this.group.position.copy(src.group.position);
    this.group.quaternion.copy(src.group.quaternion);
    for (let i = 0; i < this.boneList.length; i++) {
      this.boneList[i].position.copy(src.boneList[i].position);
      this.boneList[i].quaternion.copy(src.boneList[i].quaternion);
    }
  }
}

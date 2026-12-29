import * as THREE from "three";
import { corForma, espelhaForma, pronta, sdForma, type Forma } from "./forma";

// =============================================================================
// Escultura por campo de distância (SDF): o corpo é descrito por formas que se fundem
// suavemente (smooth union), como argila, e depois vira malha contínua por Surface Nets.
// As normais saem do gradiente do campo — superfície lisa, sem facetas.
// =============================================================================

type V3 = [number, number, number];
// Math.hypot é bem mais lento (trata estouro); aqui os números são pequenos
const hyp = (a: number, b: number, c = 0) => Math.sqrt(a * a + b * b + c * c);

export type Prim =
  | { kind: "ell"; c: V3; r: V3; k?: number; color: string; paint?: boolean; sub?: boolean }
  | { kind: "cone"; a: V3; b: V3; ra: number; rb: number; k?: number; color: string; paint?: boolean; sub?: boolean; sz?: number; fac?: number; reto?: boolean; q?: number[] }
  | { kind: "ring"; c: V3; R: number; r: number; sz?: number; k?: number; color: string; paint?: boolean; sub?: boolean }
  // caixa com cantos arredondados e rotação (placas de armadura, fivelas, cintos): dá borda
  // definida onde ellipsoides ficariam "massinha"
  | { kind: "box"; c: V3; h: V3; round: number; rot?: V3; k?: number; color: string; paint?: boolean; sub?: boolean; m?: number[]; pena?: { haste: string; ponta?: string } }
  | Saia
  | Forma;

// saia maciça: nasce no cinto e abre até a barra. Vira parte do corpo, então a perna não atravessa o pano.
// `n` gomos (ou pregas, se `liso`); `faixas` são painéis de outra cor pintados nela
export interface Saia {
  kind: "saia"; c: V3; len: number; r: number; flare: number; sz: number; n: number; amp: number; liso?: boolean; hem: number;
  color: string; edge: string; fundo?: string; faixas?: [number, number, string, string, number][]; k?: number; paint?: boolean; sub?: boolean;
}
const saiaR = (p: Saia, t: number, a: number) => {
  let R = p.r + p.flare * (1 - (1 - t) ** 3);
  if (p.liso) R += p.amp * t * Math.cos(p.n * a + 0.6 * Math.sin(a * 2)) + p.amp * 0.4 * t * Math.cos(p.n * 1.7 * a + 1);
  else {
    const g = Math.abs(Math.cos((p.n * a) / 2)); // 0 na divisa entre dois gomos
    R -= p.amp * Math.max(0, 1 - g * 3.4) * (0.3 + 0.7 * t);
    R += p.amp * 0.35 * t * g;
  }
  return R;
};
function sdSaia(p: Saia, x: number, y: number, z: number) {
  const dx = x - p.c[0], dz = (z - p.c[2]) / p.sz, t = (p.c[1] - y) / p.len, a = Math.atan2(dx, dz);
  const side = (hyp(dx, dz) - saiaR(p, Math.min(1, Math.max(0, t)), a)) * 0.82;
  // barra levemente ondulada
  const low = p.c[1] - p.len - y - p.hem * Math.cos(p.n * a) * 0.5, up = y - p.c[1];
  return smax(side, Math.max(low, up), 0.014);
}
// cor do ponto: barra, divisa dos gomos e faixas
function saiaColor(p: Saia, x: number, y: number, z: number) {
  const a = Math.atan2(x - p.c[0], (z - p.c[2]) / p.sz), t = (p.c[1] - y) / p.len, eb = 0.02 / p.len;
  // avesso: por baixo só sombra
  if (p.fundo && t > 0.93 && hyp(x - p.c[0], (z - p.c[2]) / p.sz) < saiaR(p, 1, a) - 0.02) return p.fundo;
  for (const [a0, a1, col, edge, tl] of p.faixas ?? []) {
    let d = a - (a0 + a1) / 2;
    d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2;
    const h = (a1 - a0) / 2, e = 0.017 / (p.r + p.flare * 0.7);
    if (Math.abs(d) < h && t < tl) return Math.abs(d) > h - e || t > tl - eb ? edge : col;
  }
  if (t > 1 - eb) return p.edge;
  if (!p.liso && t > 0.06 && Math.abs(Math.cos((p.n * a) / 2)) < (0.0075 * p.n) / (p.r + p.flare)) return p.edge;
  return p.color;
}

export const ell = (c: V3, r: V3, color: string, k = 0.04, extra: Partial<Prim> = {}): Prim => ({ kind: "ell", c, r, color, k, ...extra }) as Prim;
export const cone = (a: V3, b: V3, ra: number, rb: number, color: string, k = 0.04, extra: Partial<Prim> = {}): Prim =>
  ({ kind: "cone", a, b, ra, rb, color, k, ...extra }) as Prim;
export const ring = (c: V3, R: number, r: number, color: string, k = 0.01, extra: Partial<Prim> = {}): Prim =>
  ({ kind: "ring", c, R, r, color, k, ...extra }) as Prim;
export const box = (c: V3, h: V3, color: string, round = 0.01, rot?: V3, k = 0.015, extra: Partial<Prim> = {}): Prim =>
  ({ kind: "box", c, h, round, rot, color, k, ...extra }) as Prim;
export const paint = (p: Prim): Prim => ({ ...p, paint: true });
export const carve = (p: Prim, k = 0.006): Prim => ({ ...p, sub: true, k });

export function mirrorPrim(p: Prim): Prim {
  if (p.kind === "saia") return p;
  if (p.kind === "forma") return espelhaForma(p);
  if (p.kind === "cone") return { ...p, a: [-p.a[0], p.a[1], p.a[2]], b: [-p.b[0], p.b[1], p.b[2]], q: undefined };
  if (p.kind === "box") return { ...p, c: [-p.c[0], p.c[1], p.c[2]], rot: p.rot ? [p.rot[0], -p.rot[1], -p.rot[2]] : undefined, m: undefined };
  return { ...p, c: [-p.c[0], p.c[1], p.c[2]] } as Prim;
}

function sdEll(px: number, py: number, pz: number, r: V3) {
  const ax = px / r[0], ay = py / r[1], az = pz / r[2];
  const k0 = Math.sqrt(ax * ax + ay * ay + az * az);
  const bx = px / (r[0] * r[0]), by = py / (r[1] * r[1]), bz = pz / (r[2] * r[2]);
  const k1 = Math.sqrt(bx * bx + by * by + bz * bz) || 1e-9;
  return (k0 * (k0 - 1)) / k1;
}

// cone arredondado entre a e b com raios ra/rb (Inigo Quilez)
function sdCone(px: number, py: number, pz: number, a: V3, b: V3, r1: number, r2: number) {
  const bax = b[0] - a[0], bay = b[1] - a[1], baz = b[2] - a[2];
  const l2 = bax * bax + bay * bay + baz * baz;
  const rr = r1 - r2;
  const a2 = l2 - rr * rr;
  const il2 = 1 / l2;
  const pax = px - a[0], pay = py - a[1], paz = pz - a[2];
  const y = pax * bax + pay * bay + paz * baz;
  const z = y - l2;
  const xx = pax * l2 - bax * y, xy = pay * l2 - bay * y, xz = paz * l2 - baz * y;
  const x2 = xx * xx + xy * xy + xz * xz;
  const y2 = y * y * l2;
  const z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}

// matriz inversa (transposta) da rotação euler XYZ, guardada na própria primitiva
function boxMatrix(p: Extract<Prim, { kind: "box" }>) {
  if (p.m) return p.m;
  const e = new THREE.Euler(...(p.rot ?? [0, 0, 0]));
  const m = new THREE.Matrix4().makeRotationFromEuler(e).elements;
  // colunas da rotação = linhas da inversa
  p.m = [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]];
  return p.m;
}

function facetas(p: Extract<Prim, { kind: "cone" }>) {
  const A = new THREE.Vector3(...p.a), D = new THREE.Vector3(...p.b).sub(A), L = D.length();
  D.divideScalar(L || 1);
  const U = new THREE.Vector3(Math.abs(D.y) > 0.9 ? 1 : 0, Math.abs(D.y) > 0.9 ? 0 : 1, 0).cross(D).normalize(), W = D.clone().cross(U), out = [D.x, D.y, D.z, L], g = Math.PI / 6;
  for (let i = 0; i < p.fac!; i++) { const a = g + (i / p.fac!) * Math.PI * 2, v = U.clone().multiplyScalar(Math.cos(a)).addScaledVector(W, Math.sin(a)); out.push(v.x, v.y, v.z); }
  return out;
}

function primDist(p: Prim, x: number, y: number, z: number): number {
  if (p.kind === "ell") return sdEll(x - p.c[0], y - p.c[1], z - p.c[2], p.r);
  if (p.kind === "forma") return sdForma(p, x, y, z);
  if (p.kind === "saia") return sdSaia(p, x, y, z);
  if (p.kind === "box") {
    const m = boxMatrix(p);
    const dx = x - p.c[0], dy = y - p.c[1], dz = z - p.c[2];
    const lx = m[0] * dx + m[1] * dy + m[2] * dz;
    const ly = m[3] * dx + m[4] * dy + m[5] * dz;
    const lz = m[6] * dx + m[7] * dy + m[8] * dz;
    const r = p.round;
    // pena (ou folha): a caixa afina na raiz e fecha em ponta redonda (a ponta fica em -z)
    if (p.pena) {
      const u = 0.5 - lz / (2 * p.h[2]), v = Math.max(0, (u - 0.5) / 0.5), w = p.h[0] * (u < 0.22 ? 0.45 + u * 2.5 : 1) * Math.sqrt(Math.max(0.0004, 1 - Math.min(1, v) ** 2.4));
      const qx = Math.abs(lx) - Math.max(w, r) + r, qy = Math.abs(ly) - p.h[1] * (1 - 0.35 * Math.abs(lx) / p.h[0]) + r * 0.5, qz = Math.abs(lz) - p.h[2] + r;
      return (hyp(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r * 0.6) * 0.85;
    }
    const qx = Math.abs(lx) - p.h[0] + r, qy = Math.abs(ly) - p.h[1] + r, qz = Math.abs(lz) - p.h[2] + r;
    return hyp(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
  }
  if (p.kind === "cone") {
    // cristal e coluna: seção de `fac` lados (e topo cortado reto, com `reto`)
    if (p.fac) {
      const f = p.q ?? (p.q = facetas(p)), t = (x - p.a[0]) * f[0] + (y - p.a[1]) * f[1] + (z - p.a[2]) * f[2];
      const ax = p.a[0] + f[0] * t, ay = p.a[1] + f[1] * t, az = p.a[2] + f[2] * t, ex = x - ax, ey = y - ay, ez = z - az, ro = hyp(ex, ey, ez);
      if (ro < 1e-5) return sdCone(x, y, z, p.a, p.b, p.ra, p.rb);
      let m = 0;
      for (let i = 4; i < f.length; i += 3) m = Math.max(m, ex * f[i] + ey * f[i + 1] + ez * f[i + 2]);
      const w = m / ro, d = sdCone(ax + ex * w, ay + ey * w, az + ez * w, p.a, p.b, p.ra, p.rb);
      return p.reto ? Math.max(d, t - f[3], -t) : d;
    }
    if (p.sz && p.sz !== 1) {
      // seção elíptica: achata o espaço em z em torno do eixo
      const cz = (p.a[2] + p.b[2]) / 2;
      return sdCone(x, y, cz + (z - cz) / p.sz, p.a, p.b, p.ra, p.rb) * Math.min(1, p.sz);
    }
    return sdCone(x, y, z, p.a, p.b, p.ra, p.rb);
  }
  const sz = p.sz ?? 1;
  const dx = x - p.c[0];
  const dz = (z - p.c[2]) / sz;
  const q = hyp(dx, dz) - p.R;
  return hyp(q, y - p.c[1]) - p.r;
}

function smin(a: number, b: number, k: number) {
  if (k <= 0) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}
function smax(a: number, b: number, k: number) {
  return -smin(-a, -b, k);
}

// esfera envolvente de cada primitiva (pra pular as que não podem mudar o resultado)
const SPHERES = new WeakMap<Prim, [number, number, number, number]>();
function sphere(p: Prim): [number, number, number, number] {
  let s = SPHERES.get(p);
  if (s) return s;
  if (p.kind === "forma") s = pronta(p).s;
  else if (p.kind === "ell") s = [p.c[0], p.c[1], p.c[2], Math.max(...p.r)];
  else if (p.kind === "saia") s = [p.c[0], p.c[1] - p.len / 2, p.c[2], hyp(p.len / 2 + p.hem, p.r + p.flare + p.amp * 1.5)];
  else if (p.kind === "box") s = [p.c[0], p.c[1], p.c[2], hyp(p.h[0], p.h[1], p.h[2])];
  else if (p.kind === "cone") {
    const z = Math.max(1, p.sz ?? 1, p.fac ? 1 / Math.cos(Math.PI / p.fac) : 1);
    s = [(p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2, (p.a[2] + p.b[2]) / 2, (hyp(p.b[0] - p.a[0], p.b[1] - p.a[1], p.b[2] - p.a[2]) / 2 + Math.max(p.ra, p.rb)) * z];
  } else s = [p.c[0], p.c[1], p.c[2], (p.R + p.r) * Math.max(1, p.sz ?? 1)];
  SPHERES.set(p, s);
  return s;
}

// lista pronta pra medir: sem as formas de pintura, com a esfera envolvente e a fusão de cada uma
interface Fast {
  n: number;
  list: { p: Prim; k: number; sub: boolean; x: number; y: number; z: number; r: number; cx?: { min: V3; max: V3 } }[];
}
const FAST = new WeakMap<Prim[], Fast>();
function fast(prims: Prim[]): Fast["list"] {
  let f = FAST.get(prims);
  if (f && f.n === prims.length) return f.list;
  f = {
    n: prims.length,
    list: prims.filter((p) => !p.paint).map((p) => {
      const s = sphere(p);
      return { p, k: p.k ?? (p.sub ? 0.02 : 0.04), sub: !!p.sub, x: s[0], y: s[1], z: s[2], r: s[3], cx: p.kind === "forma" ? pronta(p) : undefined };
    }),
  };
  FAST.set(prims, f);
  return f.list;
}

// campo pronto pra ser consultado muitas vezes
export const campo = (prims: Prim[]) => { const f = fast(prims); return (x: number, y: number, z: number) => run(f, x, y, z); };
export const field = (prims: Prim[], x: number, y: number, z: number) => run(fast(prims), x, y, z);
const longeCx = (b: { min: V3; max: V3 }, x: number, y: number, z: number) => hyp(Math.max(b.min[0] - x, 0, x - b.max[0]), Math.max(b.min[1] - y, 0, y - b.max[1]), Math.max(b.min[2] - z, 0, z - b.max[2]));
function run(list: Fast["list"], x: number, y: number, z: number) {
  let d = 1e9;
  for (let i = 0; i < list.length; i++) {
    const q = list[i], k = q.k;
    // limite inferior da distância: se nem a esfera envolvente alcança, a forma não muda nada
    // (comparado ao quadrado, sem raiz)
    const dx = x - q.x, dy = y - q.y, dz = z - q.z;
    const lim = (q.sub ? k - d : d + k) + q.r;
    if (lim < 0 || dx * dx + dy * dy + dz * dz > lim * lim) continue;
    // peça comprida: a caixa dela descarta bem mais que a esfera
    if (q.cx && longeCx(q.cx, x, y, z) > (q.sub ? k - d : d + k)) continue;
    const dp = primDist(q.p, x, y, z);
    d = q.sub ? smax(d, -dp, k) : smin(d, dp, k);
  }
  return d;
}

// cores de metal (aço, ouro): ganham brilho especular no material dos personagens
const SHINY = new Map<string, number>();
export const shineOf = (hex: string) => SHINY.get(hex.toLowerCase()) ?? 0;
export function markShiny(amount: number, ...hexes: string[]) {
  for (const h of hexes) SHINY.set(h.toLowerCase(), amount);
}

// identificador do material (cor base, antes da oclusão): o render desenha uma linha fina onde
// ele muda — separa pele, tecido, couro e metal como o traço interno da pixel art
export function materialId(hex: string) {
  const c = new THREE.Color(hex);
  const q = Math.floor(c.r * 7.99) * 64 + Math.floor(c.g * 7.99) * 8 + Math.floor(c.b * 7.99) + 1;
  return q / 513;
}

export function bounds(prims: Prim[]) {
  const min = new THREE.Vector3(1e9, 1e9, 1e9);
  const max = new THREE.Vector3(-1e9, -1e9, -1e9);
  const grow = (c: V3, r: number) => {
    min.min(new THREE.Vector3(c[0] - r, c[1] - r, c[2] - r));
    max.max(new THREE.Vector3(c[0] + r, c[1] + r, c[2] + r));
  };
  for (const p of prims) {
    if (p.paint || p.sub) continue;
    if (p.kind === "ell") grow(p.c, Math.max(...p.r));
    else if (p.kind === "forma") { const q = pronta(p); min.min(new THREE.Vector3(...q.min)), max.max(new THREE.Vector3(...q.max)); }
    else if (p.kind === "saia") {
      const R = p.r + p.flare + p.amp * 1.5;
      min.min(new THREE.Vector3(p.c[0] - R, p.c[1] - p.len - p.hem, p.c[2] - R)), max.max(new THREE.Vector3(p.c[0] + R, p.c[1], p.c[2] + R));
    }
    else if (p.kind === "box") grow(p.c, hyp(p.h[0], p.h[1], p.h[2]));
    else if (p.kind === "cone") {
      const s = Math.max(1, p.sz ?? 1);
      grow(p.a, p.ra * s);
      grow(p.b, p.rb * s);
    } else grow(p.c, (p.R + p.r) * Math.max(1, p.sz ?? 1));
  }
  return { min: min.subScalar(0.05), max: max.addScalar(0.05) };
}

// Gera a malha (indexada, normais suaves) de um grupo de primitivas, com cor por vértice.
const AO_STEPS = [0.012, 0.028, 0.055];
// Opção `groups`: cada grupo (tronco, braço esq., braço dir., perna esq., perna dir.) tem o
// próprio campo com as próprias fusões e entalhes, e os grupos se fundem entre si com uma
// junção curta (`k`) — a superfície fica contínua no ombro e no quadril sem "colar" o braço no
// tronco. O grupo dominante de cada vértice vai no atributo "grp" (pra o skinning).
export interface Spread {
  x: number;
  y: number;
  ang: number;
}
export interface SculptOpts {
  groups?: Prim[][];
  // giro de cada grupo em torno de Z na hora de esculpir (braço aberto longe do tronco); as
  // primitivas continuam descritas na pose de repouso
  spread?: (Spread | null)[];
  k?: number;
  // o que estiver nesta altura (quadril e coxa) fica vestido pela saia: a perna faz volume por baixo do pano
  cover?: { groups: number[]; saia: Saia };
  ks?: number[]; // junção de cada grupo com os anteriores (padrão: `k`)
  // camada de textura de detalhe por cor (DETAIL.*); padrão: roupa de personagem
  texFn?: (hex: string, shine: number) => number;
  // folga de empate: a peça declarada depois vence se estiver até isso mais funda
  tie?: number;
  // pelagem: dorso mais escuro, barriga e parte de dentro mais claras
  familia?: Set<string>; // tons da mesma pele: degradê em vez de borda
  counter?: number;
  // corpo em volta de uma parte esculpida à parte: escurece onde encosta, e o que ficou enterrado nele nem vira malha
  vizinhos?: Prim[][];
  // quanto a divisa entre dois materiais escurece (1 = nada)
  seam?: number;
}

// textura de detalhe da roupa pela cor: metal onde brilha, couro nos marrons escuros, pano no
// resto; pele e cabelo claro ficam lisos
const hslT = { h: 0, s: 0, l: 0 };
const tmpT = new THREE.Color();
export function charTex(hex: string, shine: number): number {
  if (shine > 0.01) return 7; // metal
  tmpT.set(hex).getHSL(hslT);
  const h = hslT.h * 360;
  if (h >= 10 && h <= 45 && hslT.s > 0.2) return hslT.l < 0.42 ? 6 : 0; // couro / pele
  if (hslT.s < 0.12) return hslT.l < 0.25 ? 6 : 5;
  return 5; // pano
}
// multiplica o tamanho do voxel de tudo que for esculpido (figurantes: malha mais leve e rápida)
export const SCULPT_LOD = { k: 1 };
export const GRADE: { max: number; mede?: (pontos: number) => void } = { max: 6e6 };
export function sculpt(prims: Prim[], voxel = 0.016, aoStrength = 0.32, opts: SculptOpts = {}): THREE.BufferGeometry {
  voxel *= SCULPT_LOD.k;
  const groups = opts.groups;
  const kx = opts.k ?? 0.025, kOf = (g: number) => opts.ks?.[g] ?? kx;
  // caixa de cada grupo: um grupo longe do ponto nem é avaliado
  const sp = groups?.map((_, i) => {
    const q = opts.spread?.[i];
    return q ? { x: q.x, y: q.y, c: Math.cos(q.ang), s: Math.sin(q.ang) } : null;
  });
  const gb = groups?.map((gp, i) => {
    const b = bounds(gp), q = sp![i];
    if (!q || !gp.length) return b;
    const min = new THREE.Vector3(1e9, 1e9, b.min.z), max = new THREE.Vector3(-1e9, -1e9, b.max.z);
    for (const x of [b.min.x, b.max.x])
      for (const y of [b.min.y, b.max.y]) {
        const X = q.x + (x - q.x) * q.c - (y - q.y) * q.s, Y = q.y + (x - q.x) * q.s + (y - q.y) * q.c;
        min.x = Math.min(min.x, X), min.y = Math.min(min.y, Y), max.x = Math.max(max.x, X), max.y = Math.max(max.y, Y);
      }
    return { min, max };
  });
  // campo de um grupo: volta o ponto pra pose de repouso antes de medir
  const gField = (g: number, x: number, y: number, z: number) => {
    const q = sp![g];
    if (!q) return field(groups![g], x, y, z);
    const dx = x - q.x, dy = y - q.y;
    return field(groups![g], q.x + dx * q.c + dy * q.s, q.y - dx * q.s + dy * q.c, z);
  };
  const slow = groups
    ? (x: number, y: number, z: number) => {
        let d = 1e9;
        for (let g = 0; g < groups.length; g++) {
          const b = gb![g];
          const dx = Math.max(b.min.x - x, 0, x - b.max.x), dy = Math.max(b.min.y - y, 0, y - b.max.y), dz = Math.max(b.min.z - z, 0, z - b.max.z);
          if (hyp(dx, dy, dz) > d + kOf(g)) continue;
          d = smin(d, gField(g, x, y, z), kOf(g));
        }
        return d;
      }
    : (x: number, y: number, z: number) => field(prims, x, y, z);
  const { min, max } = gb ? gb.reduce((a, b) => ({ min: a.min.clone().min(b.min), max: a.max.clone().max(b.max) })) : bounds(prims);
  const nx = Math.ceil((max.x - min.x) / voxel) + 1;
  const ny = Math.ceil((max.y - min.y) / voxel) + 1;
  const nz = Math.ceil((max.z - min.z) / voxel) + 1;
  // Trava: uma peça perdida longe do corpo já fez a grade pedir 1,6 GB e congelar o PC. Corpo normal fica abaixo de 3 milhões
  // de pontos (tools/confere-corpos.mjs confere todos a cada build); se um passar, sai mais grosso, nunca maior.
  const pontos = nx * ny * nz;
  const mede = GRADE.mede;
  if (mede) {
    // conferência: anota o tamanho e esculpe bem grosso, só pra seguir adiante depressa
    mede(pontos);
    GRADE.mede = undefined;
    const g = sculpt(prims, (voxel / SCULPT_LOD.k) * Math.max(6, Math.cbrt(pontos / 5e3)), aoStrength, opts);
    GRADE.mede = mede;
    return g;
  }
  if (!Number.isFinite(pontos)) throw new Error("escultura sem tamanho");
  if (pontos > GRADE.max) return sculpt(prims, (voxel / SCULPT_LOD.k) * Math.cbrt(pontos / GRADE.max) * 1.1, aoStrength, opts);
  // Blocos: cada pedaço do espaço guarda só os grupos e as formas que podem mudar o resultado ali dentro
  // (limites pela esfera envolvente e pelo valor no centro do bloco). O campo é o mesmo; a conta é bem menor.
  const BS = voxel * 6, HALF = (BS * Math.sqrt(3)) / 2, bx = Math.ceil((nx * voxel) / BS) + 1, by = Math.ceil((ny * voxel) / BS) + 1;
  const bz = Math.ceil((nz * voxel) / BS) + 1, blocks: ({ l: Fast["list"]; k: number; q: { x: number; y: number; c: number; s: number } | null }[] | undefined)[] = new Array(bx * by * bz);
  const src = (groups ?? [prims]).map((l, g) => ({ l: fast(l), k: kOf(g), q: sp?.[g] ?? null }));
  const F = (x: number, y: number, z: number) => {
    const i = Math.min(bx - 1, Math.max(0, Math.floor((x - min.x) / BS))), j = Math.min(by - 1, Math.max(0, Math.floor((y - min.y) / BS))), k = Math.min(bz - 1, Math.max(0, Math.floor((z - min.z) / BS)));
    const id = i + bx * (j + by * k);
    let b = blocks[id];
    if (!b) {
      const cx = min.x + (i + 0.5) * BS, cy = min.y + (j + 0.5) * BS, cz = min.z + (k + 0.5) * BS, c = slow(cx, cy, cz), up = c + HALF * 1.25, lo = c - HALF * 1.25;
      b = blocks[id] = [];
      for (const { l, k: kg, q } of src) {
        let px = cx, py = cy;
        if (q) (px = q.x + (cx - q.x) * q.c + (cy - q.y) * q.s), (py = q.y - (cx - q.x) * q.s + (cy - q.y) * q.c);
        let solid = false;
        const m = l.filter((e) => {
          const near = (e.cx ? longeCx(e.cx, px, py, cz) : hyp(px - e.x, py - e.y, cz - e.z) - e.r) - HALF, on = near < (e.sub ? e.k + kg - lo : up + kg + e.k);
          if (on && !e.sub) solid = true;
          return on;
        });
        if (solid) b.push({ l: m, k: kg, q });
      }
    }
    let d = 1e9;
    for (let n = 0; n < b.length; n++) {
      const e = b[n], q = e.q;
      const v = q ? run(e.l, q.x + (x - q.x) * q.c + (y - q.y) * q.s, q.y - (x - q.x) * q.s + (y - q.y) * q.c, z) : run(e.l, x, y, z);
      d = d === 1e9 ? v : smin(d, v, e.k);
    }
    return d === 1e9 ? slow(x, y, z) : d;
  };
  const f = new Float32Array(nx * ny * nz);
  const id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  // grade grossa (a cada 2 voxels) e só refina perto da superfície: longe dela, o valor da
  // amostra grossa vizinha basta (o campo muda no máximo ~1 por unidade de distância)
  const even = (i: number, n: number) => Math.min(n - 1 - ((n - 1) % 2), 2 * Math.round(i / 2));
  const q4 = (i: number, n: number) => Math.min(n - 1 - ((n - 1) % 4), 4 * Math.round(i / 4)), FAR4 = voxel * 9;
  for (let k = 0; k < nz; k += 4)
    for (let j = 0; j < ny; j += 4)
      for (let i = 0; i < nx; i += 4) f[id(i, j, k)] = F(min.x + i * voxel, min.y + j * voxel, min.z + k * voxel);
  for (let k = 0; k < nz; k += 2)
    for (let j = 0; j < ny; j += 2)
      for (let i = 0; i < nx; i += 2) {
        if (i % 4 === 0 && j % 4 === 0 && k % 4 === 0) continue;
        const c = f[id(q4(i, nx), q4(j, ny), q4(k, nz))];
        f[id(i, j, k)] = Math.abs(c) > FAR4 ? c : F(min.x + i * voxel, min.y + j * voxel, min.z + k * voxel);
      }
  const far = voxel * 3;
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        if (i % 2 === 0 && j % 2 === 0 && k % 2 === 0) continue;
        const c = f[id(even(i, nx), even(j, ny), even(k, nz))];
        f[id(i, j, k)] = Math.abs(c) > far ? c : F(min.x + i * voxel, min.y + j * voxel, min.z + k * voxel);
      }

  // Surface Nets: um vértice por célula cortada pela superfície (média dos cruzamentos nas arestas)
  const cx = nx - 1, cy = ny - 1, cz = nz - 1;
  const cellV = new Int32Array(cx * cy * cz).fill(-1);
  const cid = (i: number, j: number, k: number) => i + cx * (j + cy * k);
  const pos: number[] = [], g0: number[] = [];
  const corners = [
    [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0],
    [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1],
  ];
  const edges = [
    [0, 1], [2, 3], [4, 5], [6, 7],
    [0, 2], [1, 3], [4, 6], [5, 7],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  const v = new Float32Array(8);
  for (let k = 0; k < cz; k++)
    for (let j = 0; j < cy; j++)
      for (let i = 0; i < cx; i++) {
        let mask = 0;
        for (let c = 0; c < 8; c++) {
          v[c] = f[id(i + corners[c][0], j + corners[c][1], k + corners[c][2])];
          if (v[c] < 0) mask |= 1 << c;
        }
        if (mask === 0 || mask === 255) continue;
        let sx = 0, sy = 0, sz = 0, n = 0;
        for (const [a, b] of edges) {
          const va = v[a], vb = v[b];
          if (va < 0 === vb < 0) continue;
          const t = va / (va - vb);
          sx += corners[a][0] + (corners[b][0] - corners[a][0]) * t;
          sy += corners[a][1] + (corners[b][1] - corners[a][1]) * t;
          sz += corners[a][2] + (corners[b][2] - corners[a][2]) * t;
          n++;
        }
        cellV[cid(i, j, k)] = pos.length / 3;
        g0.push(v[1] + v[3] + v[5] + v[7] - v[0] - v[2] - v[4] - v[6], v[2] + v[3] + v[6] + v[7] - v[0] - v[1] - v[4] - v[5], v[4] + v[5] + v[6] + v[7] - v[0] - v[1] - v[2] - v[3]);
        pos.push(min.x + (i + sx / n) * voxel, min.y + (j + sy / n) * voxel, min.z + (k + sz / n) * voxel);
      }

  // faces: cada aresta da grade que cruza a superfície vira um quad entre as 4 células em volta
  const idx: number[] = [];
  const quad = (a: number, b: number, c: number, d: number) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    idx.push(a, b, c, a, c, d);
  };
  // a superfície nunca encosta na borda (há margem), então só olhamos arestas internas;
  // a orientação de cada triângulo é corrigida depois pela normal do campo
  for (let k = 1; k < cz; k++)
    for (let j = 1; j < cy; j++)
      for (let i = 0; i < cx; i++)
        if (f[id(i, j, k)] < 0 !== f[id(i + 1, j, k)] < 0)
          quad(cellV[cid(i, j - 1, k - 1)], cellV[cid(i, j, k - 1)], cellV[cid(i, j, k)], cellV[cid(i, j - 1, k)]);
  for (let k = 1; k < cz; k++)
    for (let j = 0; j < cy; j++)
      for (let i = 1; i < cx; i++)
        if (f[id(i, j, k)] < 0 !== f[id(i, j + 1, k)] < 0)
          quad(cellV[cid(i - 1, j, k - 1)], cellV[cid(i - 1, j, k)], cellV[cid(i, j, k)], cellV[cid(i, j, k - 1)]);
  for (let k = 0; k < cz; k++)
    for (let j = 1; j < cy; j++)
      for (let i = 1; i < cx; i++)
        if (f[id(i, j, k)] < 0 !== f[id(i, j, k + 1)] < 0)
          quad(cellV[cid(i - 1, j - 1, k)], cellV[cid(i, j - 1, k)], cellV[cid(i, j, k)], cellV[cid(i - 1, j, k)]);

  // projeta os vértices na superfície exata e tira a normal do gradiente
  const nv = pos.length / 3;
  const nrm = new Float32Array(nv * 3);
  const e = voxel * 0.5;
  const grad = (x: number, y: number, z: number, out: number[]) => {
    // gradiente pelo tetraedro (4 amostras em vez de 6)
    const a = F(x + e, y - e, z - e), b = F(x - e, y - e, z + e), cc = F(x - e, y + e, z - e), dd = F(x + e, y + e, z + e);
    out[0] = a - b - cc + dd;
    out[1] = -a - b + cc + dd;
    out[2] = -a + b - cc + dd;
    const l = hyp(out[0], out[1], out[2]) || 1;
    out[0] /= l;
    out[1] /= l;
    out[2] /= l;
  };
  const g = [0, 0, 0];
  for (let i = 0; i < nv; i++) {
    let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    const gl = hyp(g0[i * 3], g0[i * 3 + 1], g0[i * 3 + 2]) || 1;
    (g[0] = g0[i * 3] / gl), (g[1] = g0[i * 3 + 1] / gl), (g[2] = g0[i * 3 + 2] / gl);
    for (let it = 0; it < 3; it++) {
      const step = THREE.MathUtils.clamp(F(x, y, z), -voxel, voxel);
      if (Math.abs(step) < voxel * 0.03) break;
      if (it) grad(x, y, z, g); // a grade só dá o primeiro palpite; canto vivo pede a direção exata
      x -= g[0] * step;
      y -= g[1] * step;
      z -= g[2] * step;
    }
    grad(x, y, z, g);
    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;
    nrm.set(g, i * 3);
  }

  // orientação dos triângulos: concorda com a normal do campo
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3();
  for (let t = 0; t < idx.length; t += 3) {
    A.fromArray(pos, idx[t] * 3);
    B.fromArray(pos, idx[t + 1] * 3);
    C.fromArray(pos, idx[t + 2] * 3);
    N.subVectors(B, A).cross(C.sub(A));
    const nx2 = nrm[idx[t] * 3] + nrm[idx[t + 1] * 3] + nrm[idx[t + 2] * 3];
    const ny2 = nrm[idx[t] * 3 + 1] + nrm[idx[t + 1] * 3 + 1] + nrm[idx[t + 2] * 3 + 1];
    const nz2 = nrm[idx[t] * 3 + 2] + nrm[idx[t + 1] * 3 + 2] + nrm[idx[t + 2] * 3 + 2];
    if (N.x * nx2 + N.y * ny2 + N.z * nz2 < 0) {
      const tmp = idx[t + 1];
      idx[t + 1] = idx[t + 2];
      idx[t + 2] = tmp;
    }
  }

  // cor: forma sólida mais próxima; regiões "paint" (fendas, brasões) pintam por cima
  const texFn = opts.texFn ?? charTex;
  const solids = prims.filter((p) => !p.paint && !p.sub);
  const paints = prims.filter((p) => p.paint);
  // material de cada ponto (uma entrada por cor)
  const mats: { hex: string; r: number; g: number; b: number; shine: number; tex: number; mid: number }[] = [];
  const matOf = new Map<string, number>();
  const col = new THREE.Color();
  const matIndex = (hex: string) => {
    let m = matOf.get(hex);
    if (m === undefined) {
      const sh = SHINY.get(hex.toLowerCase()) ?? 0;
      col.set(hex);
      m = mats.length;
      mats.push({ hex, r: col.r, g: col.g, b: col.b, shine: sh, tex: texFn(hex, sh), mid: materialId(hex) });
      matOf.set(hex, m);
    }
    return m;
  };
  // cada região só é colorida pelas próprias peças: o punho da manga não pinta a cintura
  const lists = (groups ?? [prims]).map((gp) => {
    const so = groups ? gp.filter((p) => !p.paint && !p.sub) : solids, pa = groups ? gp.filter((p) => p.paint) : paints;
    return { so, pa, sm: so.map((p) => matIndex(p.color)), pm: pa.map((p) => matIndex(p.color)), ss: so.map(sphere), ps: pa.map(sphere) };
  });
  const groupAt = (x: number, y: number, z: number) => {
    if (!groups) return 0;
    let best = 0, bd = 1e9;
    for (let i = 0; i < groups.length; i++) {
      const b = gb![i];
      if (hyp(Math.max(b.min.x - x, 0, x - b.max.x), Math.max(b.min.y - y, 0, y - b.max.y), Math.max(b.min.z - z, 0, z - b.max.z)) > bd) continue;
      const d = gField(i, x, y, z);
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    return best;
  };
  // tons da mesma pele (opts.familia): não têm borda entre si, viram um degradê
  const fam = (hex: string) => (opts.familia?.has(hex) ? 1 : 0);
  const tie = opts.tie ?? 0.009;
  const matAt = (x: number, y: number, z: number, gi: number) => {
    const { so, pa, sm, pm, ss, ps } = lists[gi];
    const q = sp?.[gi];
    if (q) {
      const dx = x - q.x, dy = y - q.y;
      x = q.x + dx * q.c + dy * q.s;
      y = q.y - dx * q.s + dy * q.c;
    }
    const cv = opts.cover;
    if (cv && y > cv.saia.c[1] - cv.saia.len + 0.03 && y < cv.saia.c[1] + 0.012 && cv.groups.includes(gi)) return matIndex(saiaColor(cv.saia, x, y, z));
    let best = sm[0] ?? 0, bd = 1e9, on: Prim | null = null;
    for (let i = 0; i < so.length; i++) {
      // empate: a forma declarada depois (peça vestida por cima) ganha
      const c = ss[i], dx = x - c[0], dy = y - c[1], dz = z - c[2], lim = bd + tie + c[3];
      if (dx * dx + dy * dy + dz * dz > lim * lim) continue;
      const d = primDist(so[i], x, y, z);
      if (d <= bd + (sm[i] === best ? 0 : tie)) {
        bd = Math.min(bd, d);
        best = sm[i];
        on = so[i];
      }
    }
    if (on?.kind === "saia") best = matIndex(saiaColor(on, x, y, z));
    if (on?.kind === "forma" && on.cor) best = matIndex(corForma(on, x, y, z));
    if (on?.kind === "box" && on.pena) {
      const m = boxMatrix(on), dx = x - on.c[0], dy = y - on.c[1], dz = z - on.c[2], lx = m[0] * dx + m[1] * dy + m[2] * dz, u = 0.5 - (m[6] * dx + m[7] * dy + m[8] * dz) / (2 * on.h[2]);
      if (Math.abs(lx) < on.h[0] * 0.13 && u < 0.86) best = matIndex(on.pena.haste);
      else if (on.pena.ponta && u > 0.74 - 0.1 * Math.abs(lx / on.h[0])) best = matIndex(on.pena.ponta);
    }
    for (let i = 0; i < pa.length; i++) {
      const c = ps[i], dx = x - c[0], dy = y - c[1], dz = z - c[2];
      // tinta de pele só pega em pele: a correia por cima da barriga continua correia
      if (opts.familia?.has(pa[i].color) && !opts.familia.has(mats[best].hex)) continue;
      if (dx * dx + dy * dy + dz * dz < c[3] * c[3] * 1.05 && primDist(pa[i], x, y, z) < 0) best = pm[i];
    }
    return best;
  };
  const vm: number[] = [];
  const nor: number[] = Array.from(nrm);
  const vg: number[] = [];
  for (let i = 0; i < nv; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    vg.push(groupAt(x, y, z));
    vm.push(matAt(x, y, z, vg[i]));
  }

  // borda nítida: triângulo com 2 materiais é cortado exatamente na divisa (busca binária ao
  // longo da aresta) e cada lado fica com a sua cor — sem o serrilhado do tamanho do voxel
  const igual = (a: number, b: number) => a === b || (!!opts.familia && mats[a].tex === mats[b].tex && fam(mats[a].hex) === 1 && fam(mats[b].hex) === 1);
  const cut = new Map<string, number>();
  const seam = new Set<number>(); // vértices na divisa: escurecem de leve (costura/encaixe)
  const tCache = new Map<number, number>();
  const crossT = (a: number, b: number) => {
    const key = a * 1e6 + b;
    let t = tCache.get(key);
    if (t !== undefined) return t;
    let lo = 0, hi = 1;
    const ma = vm[a], same = vg[a] === vg[b];
    for (let i = 0; i < 6; i++) {
      const m = (lo + hi) / 2;
      const X = pos[a * 3] + (pos[b * 3] - pos[a * 3]) * m, Y = pos[a * 3 + 1] + (pos[b * 3 + 1] - pos[a * 3 + 1]) * m, Z = pos[a * 3 + 2] + (pos[b * 3 + 2] - pos[a * 3 + 2]) * m;
      // entre dois grupos (manga e ombreira, gola e peito) a divisa também é procurada
      const q = matAt(X, Y, Z, same ? vg[a] : groupAt(X, Y, Z));
      if (igual(q, ma)) lo = m;
      else hi = m;
    }
    t = THREE.MathUtils.clamp((lo + hi) / 2, 0.04, 0.96);
    tCache.set(key, t);
    return t;
  };
  const addV = (x: number, y: number, z: number, a: number, b: number, t: number, m: number) => {
    const o = vm.length;
    pos.push(x, y, z);
    const n0 = nor[a * 3] * (1 - t) + nor[b * 3] * t, n1 = nor[a * 3 + 1] * (1 - t) + nor[b * 3 + 1] * t, n2 = nor[a * 3 + 2] * (1 - t) + nor[b * 3 + 2] * t;
    const l = hyp(n0, n1, n2) || 1;
    nor.push(n0 / l, n1 / l, n2 / l);
    vm.push(m);
    vg.push(vg[a]);
    seam.add(o);
    return o;
  };
  const edgeV = (a0: number, b0: number, m: number) => {
    const a = Math.min(a0, b0), b = Math.max(a0, b0);
    const key = a + "," + b + "," + m;
    let o = cut.get(key);
    if (o === undefined) {
      const t = crossT(a, b);
      o = addV(pos[a * 3] + (pos[b * 3] - pos[a * 3]) * t, pos[a * 3 + 1] + (pos[b * 3 + 1] - pos[a * 3 + 1]) * t, pos[a * 3 + 2] + (pos[b * 3 + 2] - pos[a * 3 + 2]) * t, a, b, t, m);
      cut.set(key, o);
    }
    return o;
  };
  const out: number[] = [];
  if (mats.length < 2) for (const i of idx) out.push(i);
  else
    for (let t = 0; t < idx.length; t += 3) {
      const tri = [idx[t], idx[t + 1], idx[t + 2]];
      const [ma, mb, mc] = [vm[tri[0]], vm[tri[1]], vm[tri[2]]];
      if (igual(ma, mb) && igual(mb, mc)) {
        out.push(tri[0], tri[1], tri[2]);
        continue;
      }
      if (!igual(ma, mb) && !igual(mb, mc) && !igual(ma, mc)) {
        // 3 materiais: cada canto leva o seu pedaço até o centro
        const [a, b, c] = tri;
        const cx3 = [0, 1, 2].map((k) => (pos[a * 3 + k] + pos[b * 3 + k] + pos[c * 3 + k]) / 3);
        for (let k = 0; k < 3; k++) {
          const p0 = tri[k], p1 = tri[(k + 1) % 3], p2 = tri[(k + 2) % 3];
          const m = vm[p0];
          const e1 = edgeV(p0, p1, m), e2 = edgeV(p0, p2, m), ce = addV(cx3[0], cx3[1], cx3[2], p0, p1, 0.4, m);
          out.push(p0, e1, ce, p0, ce, e2);
        }
        continue;
      }
      // um canto sozinho contra dois iguais
      const k = igual(ma, mb) ? 2 : igual(mb, mc) ? 0 : 1;
      const a = tri[k], b = tri[(k + 1) % 3], c = tri[(k + 2) % 3];
      const m1 = vm[a], m2 = vm[b];
      const p1 = edgeV(a, b, m1), q1 = edgeV(a, c, m1), p2 = edgeV(a, b, m2), q2 = edgeV(a, c, m2);
      out.push(a, p1, q1, p2, b, c, p2, c, q2);
    }
  idx.length = 0;
  const cercas = opts.vizinhos?.filter((l) => l.length).map((l) => ({ l, b: bounds(l) }));
  const viz = cercas && ((x: number, y: number, z: number) => cercas.reduce((d, { l, b }) => (hyp(Math.max(b.min.x - x, 0, x - b.max.x), Math.max(b.min.y - y, 0, y - b.max.y), Math.max(b.min.z - z, 0, z - b.max.z)) > Math.min(d, 0.06) ? d : Math.min(d, field(l, x, y, z))), 1e9));
  if (viz) {
    const fundo = Array.from({ length: vm.length }, (_, i) => viz(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]) < -0.03);
    const fica: number[] = [];
    for (let t = 0; t < out.length; t += 3) if (!(fundo[out[t]] && fundo[out[t + 1]] && fundo[out[t + 2]])) fica.push(out[t], out[t + 1], out[t + 2]);
    out.length = 0;
    for (const i of fica) out.push(i);
  }

  const nv2 = vm.length;
  // degradê da pele: a cor escorre pros vizinhos da mesma família, algumas voltas
  let soft: Float32Array | null = null;
  if (opts.familia) {
    soft = new Float32Array(nv2 * 3);
    for (let i = 0; i < nv2; i++) soft.set([mats[vm[i]].r, mats[vm[i]].g, mats[vm[i]].b], i * 3);
    const lig: number[] = [];
    for (let t = 0; t < out.length; t += 3) for (let k = 0; k < 3; k++) { const a = out[t + k], b = out[t + ((k + 1) % 3)]; if (fam(mats[vm[a]].hex) && igual(vm[a], vm[b])) lig.push(a, b); }
    const sum = new Float32Array(nv2 * 3), cnt = new Float32Array(nv2), voltas = Math.min(14, Math.round((0.045 / voxel) ** 2));
    for (let v = 0; v < voltas; v++) {
      sum.fill(0); cnt.fill(0);
      for (let e = 0; e < lig.length; e += 2) { const a = lig[e], b = lig[e + 1]; for (let q = 0; q < 3; q++) { sum[a * 3 + q] += soft[b * 3 + q]; sum[b * 3 + q] += soft[a * 3 + q]; } cnt[a]++; cnt[b]++; }
      for (let i = 0; i < nv2; i++) if (cnt[i]) for (let q = 0; q < 3; q++) soft[i * 3 + q] = soft[i * 3 + q] * 0.35 + (sum[i * 3 + q] / cnt[i]) * 0.65;
    }
  }
  const colors = new Float32Array(nv2 * 3);
  const mids = new Float32Array(nv2);
  const shine = new Float32Array(nv2);
  const texA = new Float32Array(nv2);
  for (let i = 0; i < nv2; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    const mt = mats[vm[i]];
    mids[i] = mt.mid;
    shine[i] = mt.shine;
    texA[i] = mt.tex;
    // oclusão de cavidade assada: amostra o campo ao longo da normal — dobras, encaixes de
    // placa e o vão entre peças escurecem, dando volume que a luz chapada sozinha não dá
    const ox = nor[i * 3], oy = nor[i * 3 + 1], oz = nor[i * 3 + 2];
    let occ = 0;
    for (const d of AO_STEPS) occ += Math.max(0, d - (viz ? Math.min(viz(x + ox * d, y + oy * d, z + oz * d), F(x + ox * d, y + oy * d, z + oz * d)) : F(x + ox * d, y + oy * d, z + oz * d))) / d;
    let ao = 1 - Math.min(0.5, occ * aoStrength);
    // pintura à mão: costura escura na divisa e luz de cima assada
    if (seam.has(i)) ao *= opts.seam ?? 0.62;
    ao *= 0.93 + 0.1 * oy;
    if (opts.counter) ao *= 1 - opts.counter * (0.25 + 0.75 * oy) * (oy > 0 ? 1 : 0.8) + opts.counter * 0.25 * Math.sin(x * 17 + Math.sin(z * 11) * 2) * Math.sin(y * 13 + z * 9);
    // sombra de cavidade puxa pro quente (não fica cinza)
    const w = 1 - ao;
    const cr = soft ? soft[i * 3] : mt.r, cg = soft ? soft[i * 3 + 1] : mt.g, cb = soft ? soft[i * 3 + 2] : mt.b;
    colors.set([cr * ao * (1 + w * 0.16), cg * ao, cb * ao * (1 - w * 0.08)], i * 3);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.setAttribute("mid", new THREE.BufferAttribute(mids, 1));
  geo.setAttribute("shine", new THREE.BufferAttribute(shine, 1));
  geo.setAttribute("tex", new THREE.BufferAttribute(texA, 1));
  if (groups) geo.setAttribute("grp", new THREE.BufferAttribute(new Float32Array(vg), 1));
  geo.setIndex(out);
  return geo;
}

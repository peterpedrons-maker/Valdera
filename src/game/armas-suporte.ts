import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { formaS, pontaCabo, sinal, SINOS } from "./armas-sinos";
import type { Tema } from "./oficina-armas";
import { carved, paintGeo, type Geo, type V3 } from "./rig";
import { box, cone, ell, markShiny, ring, type Prim } from "./sculpt";

// Armas do Clérigo: báculo e livro com sineta. As cores, a pedra, a crista e o emblema vêm do mesmo tema das outras
// armas (oficina-armas.ts); a FORMA da cabeça do báculo e o corpo do sino são daqui, uma combinação por tema.
export interface TemaS { g: string; gd: string; w: string; r: string; r2: string; x: string; crista: (k: number, z: number) => Prim[]; emblema: Prim[]; baculo: number }
const PI = Math.PI, Q = [1, -1], PAG = "#f3ead2", PAG2 = "#d8caa6", TINTA = "#6a5a4a";
// cabeça do cetro (0 voluta · 1 sol · 2 cruz · 3 gancho com sininho · 4 lira · 5 lampião). Sino, livro e relicário têm a forma em armas-sinos.ts
const FORMA: Record<number, number> = { 30: 0, 31: 3, 32: 2, 33: 5, 34: 0, 35: 1, 36: 4, 37: 1, 38: 2, 39: 4, 40: 5, 41: 3, 42: 2, 43: 0, 44: 4, 45: 3, 46: 0, 47: 1, 51: 3 };
const nada = () => [] as Prim[];
// as três faixas de baixo: madeira torta e ferro, bronze com friso, ferro limpo com azul
const BASE: Record<number, TemaS> = {
  48: { g: "#8a7258", gd: "#5a4636", w: "#7a5a3a", r: "#5e4a3a", r2: "#a08a68", x: "#ffd890", crista: nada, emblema: [], baculo: 0 },
  49: { g: "#d09a4a", gd: "#8a5e28", w: "#6a4830", r: "#a04a34", r2: "#e8bc6a", x: "#ffe28a", crista: (k, z) => [ell([-0.03 * k, 0, z], [0.05 * k, 0.04 * k, 0.05 * k], "#d09a4a", 0.006)], emblema: [ell([0.045, 0.02, 0], [0.012, 0.09, 0.09], "#d09a4a", 0.003), ell([0.05, 0.02, 0], [0.014, 0.045, 0.045], "#ffe28a", 0.001)], baculo: 1 },
  50: { g: "#b8c2ce", gd: "#6a7684", w: "#4e3a2c", r: "#2f55a8", r2: "#dfe7ef", x: "#8ad0ff", crista: (k, z) => Q.map((q) => cone([0, 0, z], [q * 0.12 * k, 0, z + 0.05 * k], 0.026 * k, 0.005, "#b8c2ce", 0.006)), emblema: [box([0.045, 0.02, 0], [0.012, 0.2, 0.024], "#dfe7ef", 0.004), box([0.045, 0.08, 0], [0.012, 0.024, 0.12], "#dfe7ef", 0.004)], baculo: 2 },
};
for (const t of Object.values(BASE)) markShiny(0.7, t.g, t.gd);
export const temaS = (v: number, t: Tema): TemaS => BASE[v] ?? { g: t.g, gd: t.gd, w: t.w, r: t.r, r2: t.r2, x: t.x, crista: t.costas, emblema: t.escudo.p, baculo: FORMA[v] ?? 0 };

const fio = (p: [V3, number][], c: string, k = 0.006): Prim[] => p.slice(1).map((q, i) => cone(p[i][0], q[0], p[i][1], q[1], c, k));
const volta = (n: number, f: (c: number, s: number, i: number) => Prim | Prim[], a0 = 0): Prim[] => Array.from({ length: n }, (_, i) => f(Math.cos(a0 + (i / n) * PI * 2), Math.sin(a0 + (i / n) * PI * 2), i)).flat();
// arco no plano do báculo (x, z), de um ângulo a outro, afinando
const arco = (cx: number, cz: number, r0: number, r1: number, a0: number, a1: number, w0: number, w1: number, c: string, n = 12): Prim[] => fio(Array.from({ length: n + 1 }, (_, i): [V3, number] => { const u = i / n, a = a0 + (a1 - a0) * u, R = r0 + (r1 - r0) * u; return [[cx + Math.sin(a) * R, 0, cz + Math.cos(a) * R], w0 + (w1 - w0) * u]; }), c, 0.008);
const sininho = (x: number, z: number, k: number, t: TemaS): Prim[] => [cone([x, 0, z], [x, 0, z - 0.03 * k], 0.02 * k, 0.034 * k, t.g, 0.004), cone([x, 0, z - 0.03 * k], [x, 0, z - 0.075 * k], 0.036 * k, 0.05 * k, t.g, 0.006), ell([x, 0, z - 0.08 * k], [0.056 * k, 0.056 * k, 0.011 * k], t.gd, 0.002), ell([x, 0, z - 0.1 * k], [0.02 * k, 0.02 * k, 0.022 * k], t.x, 0)];

function cabeca(t: TemaS, z: number): Prim[] {
  const nó: Prim[] = [ell([0, 0, z], [0.042, 0.042, 0.034], t.g, 0.006), ell([0, 0, z - 0.04], [0.036, 0.036, 0.012], t.gd, 0.003), ...t.crista(0.42, z + 0.03)];
  if (t.baculo === 0) return [...nó, ...fio([[[0, 0, z], 0.027], [[-0.012, 0, z + 0.1], 0.026], [[-0.02, 0, z + 0.2], 0.025]], t.g, 0.01), ...arco(0.105, z + 0.22, 0.125, 0.042, -PI / 2 + 0.05, PI * 2.1, 0.025, 0.012, t.g, 20), ell([0.108, 0, z + 0.222], [0.034, 0.034, 0.034], t.x, 0)];
  if (t.baculo === 1) return [...nó, cone([0, 0, z], [0, 0, z + 0.08], 0.024, 0.02, t.g, 0.006), ...arco(0, z + 0.2, 0.1, 0.1, 0, PI * 2, 0.018, 0.018, t.g, 18), ...volta(10, (c, s, i) => cone([s * 0.112, 0, z + 0.2 + c * 0.112], [s * (i % 2 ? 0.155 : 0.185), 0, z + 0.2 + c * (i % 2 ? 0.155 : 0.185)], 0.017, 0.003, i % 2 ? t.r2 : t.g, 0.004)), ell([0, 0, z + 0.2], [0.058, 0.036, 0.058], t.x, 0), ...volta(4, (c, s) => cone([s * 0.05, 0, z + 0.2 + c * 0.05], [s * 0.1, 0, z + 0.2 + c * 0.1], 0.009, 0.009, t.gd, 0.003), PI / 4)];
  if (t.baculo === 2) {
    const m = z + 0.2, ponta = (x: number, k: number): Prim[] => [ell([x, 0, m + k], [0.03, 0.024, 0.03], t.g, 0.004)];
    return [...nó, cone([0, 0, z], [0, 0, m + 0.16], 0.024, 0.02, t.g, 0.005), cone([-0.13, 0, m], [0.13, 0, m], 0.02, 0.02, t.g, 0.005), ...ponta(-0.14, 0), ...ponta(0.14, 0), ...ponta(0, 0.17), ...Q.map((q) => ell([q * 0.12, 0, m + 0.026], [0.018, 0.018, 0.018], t.r2, 0.002)), ...Q.map((q) => ell([q * 0.026, 0, m + 0.15], [0.018, 0.018, 0.018], t.r2, 0.002)), ...arco(0, m, 0.08, 0.08, 0, PI * 2, 0.0105, 0.0105, t.gd, 16), ell([0, 0, m], [0.034, 0.036, 0.034], t.x, 0)];
  }
  if (t.baculo === 3) return [...nó, ...fio([[[0, 0, z], 0.027], [[0.005, 0, z + 0.14], 0.025], [[-0.008, 0, z + 0.24], 0.024]], t.g, 0.012), ...arco(0.085, z + 0.25, 0.093, 0.086, -PI / 2, PI * 0.62, 0.024, 0.014, t.g, 12), ...sininho(0.166, z + 0.2, 1.15, t), ell([0.166, 0, z + 0.206], [0.012, 0.012, 0.012], t.r2, 0)];
  if (t.baculo === 4) return [...nó, ...Q.flatMap((q) => fio([[[0, 0, z + 0.01], 0.024], [[q * 0.075, 0, z + 0.08], 0.023], [[q * 0.1, 0, z + 0.18], 0.02], [[q * 0.07, 0, z + 0.27], 0.017], [[q * 0.115, 0, z + 0.34], 0.014], [[q * 0.155, 0, z + 0.31], 0.009], [[q * 0.145, 0, z + 0.28], 0.006]], t.g, 0.01)), cone([-0.075, 0, z + 0.265], [0.075, 0, z + 0.265], 0.011, 0.011, t.gd, 0.003), cone([0, 0, z + 0.26], [0, 0, z + 0.2], 0.005, 0.005, t.r2, 0.001), ell([0, 0, z + 0.165], [0.042, 0.036, 0.052], t.x, 0), ...volta(3, (c, s) => ell([s * 0.044, 0, z + 0.165 + c * 0.052], [0.012, 0.016, 0.012], t.r2, 0.001))];
  // lampião: gaiola com a luz dentro
  return [...nó, cone([0, 0, z], [0, 0, z + 0.07], 0.024, 0.052, t.g, 0.006), ell([0, 0, z + 0.075], [0.068, 0.068, 0.014], t.gd, 0.003), ell([0, 0, z + 0.165], [0.044, 0.044, 0.066], t.x, 0), ...volta(6, (c, s) => cone([c * 0.06, s * 0.06, z + 0.075], [c * 0.06, s * 0.06, z + 0.25], 0.009, 0.009, t.gd, 0.001)), ell([0, 0, z + 0.255], [0.072, 0.072, 0.014], t.gd, 0.003), cone([0, 0, z + 0.26], [0, 0, z + 0.34], 0.06, 0.012, t.g, 0.006), ring([0, 0, z + 0.365], 0.022, 0.008, t.g, 0.002)];
}
export function buildBaculo(t: TemaS): Geo {
  return mergeGeometries([carved([
    cone([0, 0, -0.62], [0, 0, 0.56], 0.0225, 0.0255, t.w, 0.012), cone([0, 0, -0.62], [0, 0, -0.7], 0.026, 0.006, t.g, 0.006), ell([0, 0, -0.6], [0.031, 0.031, 0.012], t.gd, 0.003),
    cone([0, 0, -0.12], [0, 0, 0.13], 0.031, 0.031, t.r, 0.004), ...[-0.13, -0.02, 0.05, 0.14].map((q) => ell([0, 0, q], [0.036, 0.036, 0.011], t.r2, 0.003)), ell([0, 0, 0.36], [0.034, 0.034, 0.014], t.g, 0.004),
  ], 0.0112), carved(cabeca(t, 0.58), 0.0094)])!;
}

// CETRO: curto, de metal, numa mão só. A cabeça é a do tema; voluta e gancho eram de quem anda apoiado, e aqui viram uma coroa de garras com a pedra dentro
function coroa(t: TemaS): Prim[] {
  return [ell([0, 0, 0], [0.042, 0.042, 0.034], t.g, 0.006), cone([0, 0, 0.01], [0, 0, 0.07], 0.024, 0.05, t.g, 0.006), ell([0, 0, 0.078], [0.058, 0.058, 0.014], t.gd, 0.003), ell([0, 0, 0.165], [0.06, 0.06, 0.066], t.x, 0), ...volta(6, (c, s, i) => fio([[[c * 0.046, s * 0.046, 0.08], 0.0125], [[c * 0.078, s * 0.078, 0.14], 0.012], [[c * 0.076, s * 0.076, 0.205], 0.01], [[c * 0.05, s * 0.05, 0.262], 0.008], [[c * (i % 2 ? 0.062 : 0.07), s * (i % 2 ? 0.062 : 0.07), i % 2 ? 0.285 : 0.315], 0.003]], i % 2 ? t.gd : t.g, 0.004)), ell([0, 0, 0.252], [0.02, 0.02, 0.03], t.g, 0.003)];
}
export const cabecaCetro = (t: TemaS): Prim[] => (t.baculo === 0 || t.baculo === 3 ? coroa(t) : cabeca(t, 0)); // o ícone usa a mesma peça
export const CETRO = { cabeca: 0.3, k: 0.86 };
export function buildCetro(t: TemaS): Geo {
  const z = CETRO.cabeca, c = carved(cabecaCetro(t), 0.0093).scale(CETRO.k, CETRO.k, CETRO.k).translate(0, 0, z) as Geo;
  return mergeGeometries([carved([
    cone([0, 0, -0.17], [0, 0, z], 0.0205, 0.0185, t.g, 0.005), cone([0, 0, -0.1], [0, 0, 0.1], 0.0275, 0.0275, t.r, 0.004), ...[-0.105, -0.035, 0.035, 0.105].map((q) => ell([0, 0, q], [0.033, 0.033, 0.0105], t.r2, 0.003)),
    ell([0, 0, -0.185], [0.036, 0.036, 0.032], t.g, 0.005), ell([0, 0, -0.222], [0.021, 0.021, 0.02], t.x, 0), ell([0, 0, 0.19], [0.03, 0.03, 0.013], t.gd, 0.003), ell([0, 0, 0.225], [0.026, 0.026, 0.01], t.r2, 0.003), ell([0, 0, z - 0.015], [0.034, 0.034, 0.016], t.gd, 0.003),
  ], 0.0096), c])!;
}

// boca do sino pra ponta (+z); a mão segura o cabo. O corpo é torneado: oco de verdade, com o badalo dentro. A forma (corpo, faces e ponta do cabo) é a do conjunto
export function buildSineta(t: TemaS, v: number): Geo {
  const f = formaS(v)[0], { p, lados } = SINOS[f], z = 0.115, h = p[p.length - 1][1], R = p[p.length - 1][0], fino = 0.0075, liso = lados > 8;
  const curva = new THREE.CatmullRomCurve3(p.map(([x, y]) => new THREE.Vector3(x, y, 0))).getPoints(16);
  const torno = (l: THREE.Vector2[], cor: string) => { let n = new THREE.LatheGeometry(l, lados, PI / lados).rotateX(PI / 2).translate(0, 0, z).toNonIndexed() as THREE.BufferGeometry; if (!liso) n.computeVertexNormals(); return paintGeo(n, cor); };
  const fora = torno(curva.map((q) => new THREE.Vector2(q.x, q.y)), t.g), dentro = torno(curva.slice().reverse().map((q) => new THREE.Vector2(Math.max(0.002, q.x - fino), q.y - 0.002)), t.gd);
  const anel = (d: number, r: number, w: number, c: string) => paintGeo(new THREE.TorusGeometry(r, w, 6, lados, PI * 2).rotateZ(liso ? 0 : PI / 2 - PI / lados).translate(0, 0, z + d), c), em = (d: number) => { const i = curva.findIndex((q) => q.y >= d); return curva[Math.max(0, i)].x; };
  const ponta = pontaCabo(f, t).map((q) => desce(q));
  return mergeGeometries([fora, dentro, anel(h, R, 0.0085, t.gd), anel(h * 0.42, em(h * 0.42) + 0.002, 0.005, t.r2), anel(h * 0.78, em(h * 0.78) + 0.002, 0.005, t.x), carved([
    cone([0, 0, 0.1], [0, 0, -0.1], 0.0215, 0.0235, t.w, 0.003), cone([0, 0, 0.055], [0, 0, -0.06], 0.027, 0.027, t.r, 0.003), ...[-0.055, 0.0, 0.052].map((q) => ell([0, 0, q], [0.031, 0.031, 0.009], t.r2, 0.002)),
    ell([0, 0, 0.108], [0.033, 0.033, 0.018], t.gd, 0.004), cone([0, 0, z + 0.02], [0.012, 0, z + h * 0.8], 0.006, 0.006, t.gd, 0.001), ell([0.014, 0, z + h * 0.94], [0.024, 0.024, 0.026], t.x, 0),
  ], 0.0082), carved(ponta, 0.0068)].map((g) => (g.index ? (g.toNonIndexed() as Geo) : g)))!;
}
// a ponta do cabo, virada pra baixo da mão
const desce = (p: Prim): Prim => { const m = (v: V3): V3 => [v[0], -v[1], -0.108 - v[2]], q = { ...p } as Prim & { a?: V3; b?: V3; c?: V3 }; if (q.a) q.a = m(q.a); if (q.b) q.b = m(q.b as V3); if (q.c) q.c = m(q.c); return q; };

// emblema do escudo, em miniatura, deitado na capa: a face do escudo (+x) vira o lado de fora
const mini = (p: Prim, k: number, m: (v: V3) => V3): Prim => {
  const e = (v: V3) => m([v[0] * k * 0.6, v[1] * k, v[2] * k]);
  if (p.kind === "cone") return { ...p, a: e(p.a), b: e(p.b), ra: p.ra * k, rb: p.rb * k };
  if (p.kind === "ell") { const r = m([p.r[0] * k * 0.6, p.r[1] * k, p.r[2] * k]).map(Math.abs) as V3; return { ...p, c: e(p.c), r: r.map((q) => Math.max(0.004, q)) as V3 }; }
  if (p.kind === "box") { const h = m([p.h[0] * k * 0.6, p.h[1] * k, p.h[2] * k]).map(Math.abs) as V3; return { ...p, c: e(p.c), h: h.map((q) => Math.max(0.004, q)) as V3, rot: undefined, round: 0.002 }; }
  return { ...p, c: e((p as { c: V3 }).c) } as Prim;
};
// livro aberto, lombada ao longo de z, páginas pra cima
export function buildLivro(t: TemaS, v = -1): Geo {
  const l: Prim[] = [cone([0, -0.012, -0.135], [0, -0.012, 0.135], 0.016, 0.016, t.r, 0.004), ...[-0.08, 0.08].map((z) => ell([0, -0.014, z], [0.02, 0.018, 0.012], t.g, 0.002))];
  for (const s of Q) {
    const g: V3 = [0, 0, s * 0.16], x = (d: number, u: number, z: number): V3 => [s * d, u + d * 0.16, z];
    l.push(box(x(0.1, -0.012, 0), [0.1, 0.007, 0.138], t.r, 0.004, g), box(x(0.093, 0.008, 0), [0.088, 0.013, 0.124], PAG, 0.006, g), box(x(0.096, 0.0, 0), [0.092, 0.006, 0.128], PAG2, 0.002, g));
    for (const z of [-0.118, 0.118]) l.push(box(x(0.182, -0.01, z), [0.02, 0.011, 0.021], t.g, 0.004, g));
    for (let i = 0; i < 6; i++) l.push(box(x(0.095, 0.0215, -0.086 + i * 0.034), [i % 3 === 2 ? 0.044 : 0.064, 0.0022, 0.0045], TINTA, 0.001, g, 0));
  }
  l.push(ell([-0.1, 0.04, -0.088], [0.017, 0.004, 0.017], t.x, 0)); // letra capitular
  l.push(cone([0.012, 0.022, -0.12], [0.016, 0.026, 0.1], 0.006, 0.006, t.x, 0.001), cone([0.016, 0.026, 0.1], [0.03, -0.05, 0.15], 0.006, 0.008, t.x, 0.001)); // fita
  // o sinal do livro, feito de luz, boiando em cima das páginas
  if (v >= 0) for (const q of sinal(formaS(v)[1], t.x, t.r2)) l.push(mexe(q, 0.92, 0.095));
  return carved(l, 0.0068);
}
const mexe = (p: Prim, k: number, y: number): Prim => { const m = (v: V3): V3 => [v[0] * k, v[1] * k + y, v[2] * k], q = { ...p } as Record<string, unknown>; for (const c of ["a", "b", "c"]) if (q[c]) q[c] = m(q[c] as V3); for (const c of ["r", "h"]) if (q[c]) q[c] = (q[c] as V3).map((n) => n * k); for (const c of ["ra", "rb"]) if (q[c]) q[c] = (q[c] as number) * k; return q as unknown as Prim; };
// fechado, de frente: só pros ícones
export function buildLivroFechado(t: TemaS): Geo {
  const fr = (v: V3): V3 => [v[2], v[0], v[1]]; // frente do escudo → +y (o ícone deita a arma)
  return carved([
    box([0, 0, 0], [0.12, 0.034, 0.165], t.r, 0.01), box([0.006, 0, 0], [0.118, 0.024, 0.158], PAG, 0.004), box([0, 0.03, 0], [0.122, 0.008, 0.168], t.r, 0.006), box([0, -0.03, 0], [0.122, 0.008, 0.168], t.r, 0.006), cone([-0.118, 0, -0.165], [-0.118, 0, 0.165], 0.036, 0.036, t.r, 0.004),
    ...Q.flatMap((a) => Q.map((b) => box([a * 0.104, 0.031, b * 0.148], [0.021, 0.013, 0.021], t.g, 0.005))), ...[-0.09, 0.09].map((z) => cone([-0.12, 0, z - 0.008], [-0.12, 0, z + 0.008], 0.041, 0.041, t.g, 0.002)), box([0.118, 0, 0], [0.012, 0.03, 0.022], t.g, 0.004),
    ...t.emblema.map((p) => mini(p, 0.4, fr)).map((p) => ({ ...p, ...("c" in p ? { c: [p.c[0], p.c[1] + 0.028, p.c[2]] } : {}), ...("a" in p ? { a: [p.a[0], p.a[1] + 0.028, p.a[2]], b: [p.b[0], p.b[1] + 0.028, p.b[2]] } : {}) }) as Prim),
  ], 0.0064);
}

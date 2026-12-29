import { LEATHER, belt, handPrims, onTorso, shade, strap, type Ctx } from "./gear";
import { fur, skirtOn, vest } from "./gear-outras";
import { P } from "./rig";
import { box, carve, cone, ell, markShiny, paint, ring, type Prim } from "./sculpt";

// Oficina de roupas: moldes (calota, capuz, peitoral, ombreira…) e enfeites (corda, corrente, xadrez,
// penas, tachas…) que se combinam. Cada traje de `trajes.ts` é uma combinação própria: cabeça, peito e
// ombros nunca se repetem; luva, calça e bota partem do mesmo molde com acabamento próprio.

export interface Cores { m: string; d: string; l: string; g: string; p: string; pd: string; k: string; kd: string; x: string }
export const brilha = (C: Cores) => (markShiny(0.8, C.m, C.l), markShiny(0.5, C.d), markShiny(0.75, C.g));
export type V3 = [number, number, number];
export const H = (x: number, y: number, z: number) => P("head", x, y, z);
export const PAR = [1, -1];
const lk = (c: Ctx) => (c.fem ? 0.92 : 1), ak = (c: Ctx) => (c.fem ? 0.84 : 1);
export const faixa = (b: string, y: number, h: number, col: string) => paint(ell(P(b, 0, y), [0.24, h, 0.24], col));

// ------------------------------------------------------------------ enfeites soltos
const lerp = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// caminho de elos: corrente (elos alternados) ou contas
export function corrente(out: Prim[], pts: V3[], r: number, col: string, col2 = shade(col, 0.7)) {
  let i = 0;
  for (let s = 0; s < pts.length - 1; s++) {
    const a = pts[s], b = pts[s + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(L / (r * 1.7)));
    for (let k = 0; k < n; k++, i++) out.push(ell(lerp(a, b, (k + 0.5) / n), i % 2 ? [r * 0.62, r, r * 0.62] : [r, r * 0.8, r * 0.7], i % 2 ? col2 : col, 0));
  }
}
// corda enrolada: gomos em dois tons em volta de um osso
export function corda(out: Prim[], bone: string, y: number, R: number, r: number, col: string, sz = 1, z = 0, n = 20) {
  for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, s = Math.sin(t), k = Math.cos(t); out.push(cone(P(bone, s * R - k * r * 0.5, y - r * 0.55, z + k * R * sz + s * r * 0.5), P(bone, s * R + k * r * 0.5, y + r * 0.55, z + k * R * sz - s * r * 0.5), r, r, i % 2 ? col : shade(col, 0.76), 0.001)); }
}
// cadeia de cones: chapéu, chifre, pluma, rabo
export function cadeia(out: Prim[], pts: [V3, number][], col: string | string[], k = 0.02) {
  for (let i = 0; i < pts.length - 1; i++) out.push(cone(pts[i][0], pts[i + 1][0], pts[i][1], pts[i + 1][1], typeof col === "string" ? col : col[i % col.length], k));
}
export const pena = (out: Prim[], a: V3, b: V3, w: number, col: string, tip: string) => out.push(cone(a, lerp(a, b, 0.62), w * 0.3, w, col, 0.004, { sz: 0.45 }), cone(lerp(a, b, 0.58), b, w, w * 0.12, tip, 0.004, { sz: 0.45 }));
// chifre ou galho dos dois lados da cabeça
export const chifres = (c: Ctx, col: string, pts: [V3, number][]) => { for (const s of PAR) cadeia(c.hat, pts.map(([p, r]) => [H(p[0] * s, p[1], p[2]), r]), col, 0.008); };

// ------------------------------------------------------------------ cabeça
export const TAPA = { hair: true, tail: true, locks: true }, FRANJA = { hair: true, tail: true, locks: true, fringe: true }, FRENTE = { hair: true, tail: true, locks: true, fringe: "frente" as const };
export const calota = (c: Ctx, col: string, low = 0.17, r = 1, alto = 1) => c.hat.push(ell(H(0, 0.205, -0.014), [0.131 * r, 0.118 * r * alto, 0.143 * r], col, 0.02), carve(box(H(0, low - 0.1, 0), [0.4, 0.1, 0.5], col, 0.004), 0.004));
export const coifa = (c: Ctx, m: string) => { c.hat.push(ell(H(0, 0.172, -0.012), [0.129, 0.137, 0.144], m, 0.03), ell(H(0, 0.045, -0.012), [0.115, 0.075, 0.112], m, 0.05), carve(ell(H(0, 0.118, 0.13), [0.084, 0.088, 0.13], m), 0.01)); c.collar.push(ell(P("neck", 0, -0.045, 0), [0.155, 0.045, 0.136], m, 0.03)); };
export function elmo(c: Ctx, m: string, corte: "fenda" | "t" | "aberto" | "grade" | "barbute", bars = m) {
  // folga pro rosto mais largo (ROSTOS): a bochecha não pode furar o metal
  c.hat.push(ell(H(0, 0.18, -0.01), [0.137, 0.146, 0.155], m, 0.02), cone(H(0, 0.12, -0.002), H(0, 0.018, 0.008), 0.1385, 0.124, m, 0.02, { sz: 1.08 }), carve(ell(H(0, -0.02, 0), [0.1, 0.05, 0.11], m), 0.006), carve(box(H(0, -0.12, 0), [0.3, 0.11, 0.3], m, 0.002), 0.003));
  if (corte === "fenda") c.hat.push(carve(ell(H(0, 0.126, 0.15), [0.094, 0.0215, 0.1], m), 0.004));
  if (corte === "t" || corte === "barbute") c.hat.push(carve(ell(H(0, 0.126, 0.15), [0.09, 0.034, 0.1], m), 0.006), carve(box(H(0, 0.05, 0.15), [corte === "t" ? 0.024 : 0.042, 0.1, 0.11], m, 0.02), 0.008));
  if (corte === "aberto" || corte === "grade") c.hat.push(carve(ell(H(0, 0.094, 0.14), [0.088, 0.088, 0.13], m), 0.008));
  if (corte === "grade") {
    for (const x of [-0.054, -0.018, 0.018, 0.054]) c.hat.push(cone(H(x, 0.178, 0.122 - Math.abs(x) * 0.35), H(x * 0.9, 0.024, 0.13 - Math.abs(x) * 0.4), 0.0085, 0.0085, bars, 0.002));
    c.hat.push(cone(H(-0.085, 0.098, 0.106), H(0, 0.098, 0.146), 0.009, 0.009, bars, 0.002), cone(H(0.085, 0.098, 0.106), H(0, 0.098, 0.146), 0.009, 0.009, bars, 0.002));
  }
}
export const aro = (c: Ctx, col: string, y = 0.182, r = 0.0145, R = 0.127) => c.hat.push(ring(H(0, y, -0.012), R, r, col, 0.004, { sz: 1.1 }));
export const nasal = (c: Ctx, col: string, h = 0.045) => c.hat.push(box(H(0, 0.18 - h, 0.14), [0.0125, h, 0.009], col, 0.008, [-0.1, 0, 0], 0.004));
export const orelheiras = (c: Ctx, col: string, w = 0.045, y = 0.1) => { for (const s of PAR) c.hat.push(box(H(s * 0.114, y, 0.0), [0.012, 0.072, w], col, 0.012, [0, 0, s * 0.06], 0.004)); };
// pala de boné, só na frente
export const pala = (c: Ctx, col: string, len = 0.085, y = 0.192) => c.hat.push(ell(H(0, y - 0.004, 0.1), [0.1, 0.013, len], col, 0.006), carve(ell(H(0, y - 0.03, 0.03), [0.115, 0.024, 0.12], shade(col, 0.6)), 0.004));
export const reto = (c: Ctx, col: string, y: number) => c.hat.push(carve(box(H(0, y + 0.12, 0), [0.3, 0.12, 0.3], col, 0.002), 0.004)); // corta o topo reto
// aba: cai = quanto desce da copa até a beira (disco abaulado, oco por baixo, com a beira arredondada)
export function aba(c: Ctx, col: string, R: number, cai: number, y = 0.2, sz = 1, forro = shade(col, 0.6)) {
  const Q = Math.max(0.004, cai), h = Q + 0.014;
  c.hat.push(ell(H(0, y - Q, -0.01), [R, h, R * sz], col, 0.008), carve(ell(H(0, y - Q - 0.03, -0.01), [R * 1.02, h + 0.004, R * sz * 1.02], forro), 0.003), ring(H(0, y - Q, -0.01), R - 0.01, 0.0125, col, 0.008, { sz }));
}
export const copa = (c: Ctx, col: string, pts: [number, number, number, number][], k = 0.03) => cadeia(c.hat, pts.map(([x, y, z, r]) => [H(x, y, z), r]), col, k);
export function capuz(c: Ctx, G: string, D: string, o: { bico?: number; cauda?: number; larg?: number; gola?: boolean; aberto?: number } = {}) {
  const w = o.larg ?? 1, a = o.aberto ?? 1;
  c.hat.push(ell(H(0, 0.172, -0.03), [0.146 * w, 0.152, 0.155], G, 0.03), ell(H(0, 0.03, -0.03), [0.135 * w, 0.07, 0.13], G, 0.05));
  if (o.cauda) c.hat.push(cone(H(0, 0.26, -0.1), H(0, 0.26 - o.cauda * 0.35, -0.12 - o.cauda), 0.078, 0.014, G, 0.05));
  c.hat.push(carve(ell(H(0, 0.098, 0.13), [0.1 * a, 0.112 * a, 0.13], G), 0.012), paint(ell(H(0, 0.098, 0.13), [0.114 * a, 0.127 * a, 0.145], D)));
  if (o.bico) c.hat.push(cone(H(0, 0.285, 0.02), H(0, 0.25 - o.bico * 0.2, 0.09 + o.bico), 0.075, 0.016, G, 0.04));
  if (o.gola !== false) c.collar.push(ell(P("neck", 0, -0.045, -0.005), [0.17, 0.047, 0.142], G, 0.03));
}
export const mascara = (c: Ctx, col: string) => c.hat.push(ell(H(0, 0.038, 0.05), [0.092, 0.052, 0.09], col, 0.012), ell(H(0, -0.015, 0.045), [0.1, 0.03, 0.086], col, 0.02));
// crista em escova, da testa à nuca
export function crina(c: Ctx, cols: string[], h = 0.07, w = 0.02, a0 = -0.75, a1 = 2.0, n = 9) {
  for (let i = 0; i < n; i++) { const t = a0 + ((a1 - a0) * i) / (n - 1), s = Math.sin(t), k = Math.cos(t), q = h * (0.7 + 0.3 * Math.sin((i / (n - 1)) * Math.PI)); c.hat.push(cone(H(0, 0.19 + k * 0.115, -0.014 - s * 0.135), H(0, 0.19 + k * (0.115 + q), -0.014 - s * (0.135 + q)), w, w * 0.72, cols[i % cols.length], 0.006)); }
}
export const penacho = (c: Ctx, col: string, tip: string, x = 0) => cadeia(c.hat, [[H(x, 0.31, -0.02), 0.014], [H(x, 0.4, -0.05), 0.034], [H(x, 0.41, -0.14), 0.042], [H(x, 0.33, -0.23), 0.034], [H(x, 0.22, -0.26), 0.01]], [col, col, tip, tip], 0.02);
export const pelo = fur;
// monta por cima do que já foi pintado (a pintura do tronco vale pra tudo que é dele)
export function porCima(c: Ctx, f: () => void) { const t = c.torso; c.torso = c.trim; f(); c.torso = t; }
// corrente que segue a superfície do tronco entre pontos [osso, x, y]
export function correnteNo(c: Ctx, pts: [string, number, number][], r: number, col: string, s = 1) {
  const w: V3[] = [];
  for (let i = 0; i < pts.length - 1; i++) { const [a, ax, ay] = pts[i], [b, bx, by] = pts[i + 1], A = P(a, ax, ay), B = P(b, bx, by), o = P(a), n = Math.max(2, Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / 0.028)); for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n; w.push(onTorso(c, a, A[0] + (B[0] - A[0]) * t - o[0], A[1] + (B[1] - A[1]) * t - o[1], s, r * 0.55)); } }
  corrente(c.trim, w, r, col);
}

// ------------------------------------------------------------------ tronco
export const xadrez = (c: Ctx, a: string, b: string) => {
  for (let i = -3; i <= 3; i++) c.torso.push(paint(box(P("chest", i * 0.064, -0.02, 0), [0.0125, 0.36, 0.4], a, 0.001)));
  for (let i = 0; i <= 4; i++) c.torso.push(paint(ell(P("chest", 0, 0.12 - i * 0.062, 0), [0.32, 0.0125, 0.32], a)), ...(i ? [paint(ell(P("chest", 0, 0.151 - i * 0.062, 0), [0.32, 0.0062, 0.32], b))] : []));
};
export const metade = (c: Ctx, col: string, s = 1) => c.torso.push(paint(box(P("chest", s * 0.25, -0.05, 0), [0.25, 0.5, 0.5], col, 0.001)));
export const gomos = (c: Ctx, col: string, ys: number[], h = 0.009) => { for (const y of ys) c.torso.push(paint(ell(P("chest", 0, y, 0), [0.32, h, 0.32], col))); };
// peitorais de metal, cada um com a sua construção
export function placa(c: Ctx, m: string, d: string, l: string, tipo: "quina" | "globo" | "caixa" | "laminas" | "ganso") {
  vest(c, d, 1.03);
  if (tipo === "globo") c.torso.push(ell(P("chest", 0, 0.05, 0.026), [0.218, 0.15, 0.162], m, 0.01), ell(P("chest2", 0, 0.012, 0.006), [0.228, 0.104, 0.15], m, 0.04));
  if (tipo === "quina") c.torso.push(ell(P("chest", 0, 0.06, 0.018), [0.216, 0.118, 0.15], m, 0.01), ell(P("chest2", 0, 0.012, 0.006), [0.228, 0.106, 0.15], m, 0.04), cone(P("chest2", 0, 0.05, 0.118), P("chest", 0, -0.02, 0.152), 0.02, 0.03, m, 0.07));
  if (tipo === "caixa") c.torso.push(box(P("chest2", 0, -0.02, 0.012), [0.17, 0.1, 0.108], m, 0.05, [0, 0, 0], 0.01), box(P("spine2", 0, 0.04, 0.012), [0.128, 0.05, 0.096], m, 0.04, [0, 0, 0], 0.004));
  if (tipo === "ganso") c.torso.push(ell(P("chest2", 0, 0.012, 0.006), [0.226, 0.104, 0.148], m, 0.01), ell(P("chest", 0, 0.04, 0.02), [0.206, 0.12, 0.15], m, 0.04), cone(P("chest", 0, 0.06, 0.12), P("spine", 0, 0.03, 0.15), 0.05, 0.026, m, 0.06));
  if (tipo === "laminas") for (const [b, y, rx, rz, q] of [["spine", 0.02, 0.158, 0.128, m], ["spine2", 0.0, 0.17, 0.136, l], ["chest", -0.02, 0.194, 0.146, m], ["chest", 0.075, 0.214, 0.152, l], ["chest2", 0.03, 0.226, 0.146, m]] as [string, number, number, number, string][]) c.torso.push(ell(P(b, 0, y, 0.012), [rx, 0.066, rz], q, 0.0025));
  else c.torso.push(ell(P("spine2", 0, 0.012, 0.012), [0.17, 0.05, 0.137], l, 0.002), ell(P("spine", 0, 0.03, 0.008), [0.156, 0.05, 0.126], m, 0.002));
}
export const escarcela = (c: Ctx, cols: string[], n = 3) => { for (let i = 0; i < n; i++) c.leg.push(box(P("thighL", 0.034 + i * 0.007, 0.026 - i * 0.058, 0.067), [0.084 - i * 0.009, 0.041 - i * 0.004, 0.034], cols[i % cols.length], 0.016, [0.1 - i * 0.035, 0.34, 0], 0.003)); };
export const golaAlta = (c: Ctx, m: string, e: string, h = 0) => c.torso.push(cone(P("neck", 0, -0.06), P("neck", 0, 0.0 + h, 0.002), 0.126, 0.102 + h * 0.4, m, 0.012), carve(ell(P("neck", 0, 0.014 + h, 0.012), [0.082 + h * 0.4, 0.04 + h * 0.6, 0.086 + h * 0.3], shade(m, 0.6)), 0.004), ring(P("neck", 0, 0.0 + h, 0.002), 0.094 + h * 0.4, 0.0125, e, 0.004));
export const golaPele = (c: Ctx, a: string, b: string, len = 0.12, n = 13, abre = 0.5) => fur(c.collar, "chest2", [0, 0.122, -0.012], 0.168 * (c.fem ? 0.9 : 1), 0.138, n, len, 0.046, a, b, 0.55, abre, Math.PI * 2 - abre);
// lenço enrolado no pescoço; ponta solta de um lado
export function lenco(c: Ctx, col: string, d: string, ponta = 0.16) {
  c.collar.push(ell(P("neck", 0, -0.03, 0.006), [0.118, 0.034, 0.112], col, 0.012), ell(P("neck", 0, 0.004, 0.004), [0.1, 0.028, 0.098], d, 0.006), ell(P("neck", 0.03, -0.03, 0.108), [0.032, 0.03, 0.02], col, 0.004));
  if (ponta) for (const [x0, x1, l, q, w] of [[0.036, 0.052, 1, col, 0.034], [0.02, 0.0, 0.8, d, 0.028]] as [number, number, number, string, number][]) {
    const N = 4, p = (i: number) => onTorso(c, i < 2 ? "chest2" : "chest", x0 + ((x1 - x0) * i) / N, 0.09 - (ponta * l * i) / N + (i < 2 ? 0 : P("chest2")[1] - P("chest")[1]), 1, 0.01);
    for (let i = 0; i < N; i++) c.trim.push(cone(p(i), p(i + 1), 0.014 + (w - 0.014) * (i / N), 0.014 + (w - 0.014) * ((i + 1) / N), q, 0.003, { sz: 0.45 }));
  }
}
// lapelas de casaco fechado de lado, com botões
export function casaco(c: Ctx, m: string, d: string, bot: string, n = 4) {
  c.torso.push(paint(box(P("chest", 0.045, -0.04, 0.16), [0.005, 0.32, 0.13], d, 0.001, [0, 0, -0.08])));
  for (let i = 0; i < n; i++) for (const x of [0.018, 0.078]) c.trim.push(ell(onTorso(c, i < 2 ? "chest" : "spine2", x - i * 0.004, (i < 2 ? 0.09 : 0.13) - i * 0.06, 1, 0.003), [0.0095, 0.0095, 0.007], bot, 0));
  void m;
}
export const tachas = (c: Ctx, col: string, ys: [string, number][], xs = [-0.1, -0.05, 0.05, 0.1], r = 0.0105) => { for (const [b, y] of ys) for (const x of xs) c.trim.push(ell(onTorso(c, b, x * (c.fem ? 0.84 : 1), y, 1, 0.002), [r, r, r * 0.75], col, 0)); };
export function escamas(c: Ctx, cols: string[], rows: [string, number][], n = 5, r = 0.027) {
  const f = c.fem ? 0.84 : 1;
  rows.forEach(([b, y], j) => { for (const s of PAR) for (let i = 0; i < n; i++) { const x = ((i - (n - 1) / 2) * 1.62 + (j % 2 ? 0.4 : -0.4)) * r * f; const e = onTorso(c, b, x, y, s, -0.004); c.trim.push(ell(e, [r * 0.95, r * 1.15, 0.0125], cols[(i + j) % cols.length], 0.001)); } });
}
export const correia = (c: Ctx, col: string, r = 0.016, s = 1) => { const l: [string, number, number][] = [["chest2", -0.15 * s, 0.085], ["chest", -0.03 * s, 0.03], ["spine", 0.12 * s, 0.02]]; strap(c, l, r, col, 1), strap(c, l, r, col, -1); };
export const cinto = belt;
// coisas penduradas no cinto
export function bolsas(c: Ctx, col: string, d: string, at = [-0.6, 0.75]) { for (const t of at) { const s = Math.sin(t), k = Math.cos(t); c.trim.push(box(P("hips", s * 0.17, 0.01, k * 0.15), [0.032, 0.036, 0.02], col, 0.01, [0, t, 0], 0), box(P("hips", s * 0.178, 0.026, k * 0.157), [0.034, 0.018, 0.02], d, 0.008, [0, t, 0], 0)); } }
export const lampiao = (c: Ctx, met: string, luz: string) => { const X = -0.2, Z = 0.115, q = (y: number): V3 => P("hips", X, y, Z); c.trim.push(ell(q(-0.075), [0.028, 0.038, 0.028], luz, 0.002), cone(q(-0.112), q(-0.12), 0.032, 0.034, met, 0.002), cone(q(-0.036), q(-0.022), 0.034, 0.014, met, 0.002), cone(q(-0.02), P("hips", X * 0.86, 0.045, Z * 0.9), 0.007, 0.007, met, 0.001)); for (const [x, z] of [[0.026, 0], [-0.026, 0], [0, 0.026], [0, -0.026]]) c.trim.push(cone(P("hips", X + x, -0.11, Z + z), P("hips", X + x, -0.04, Z + z), 0.0045, 0.0045, met, 0)); };
export const chaves = (c: Ctx, col: string) => { c.trim.push(ring(P("hips", -0.135, -0.004, 0.168), 0.03, 0.0075, col, 0.001)); for (const [i, x] of [-0.165, -0.138, -0.111].entries()) { const z = 0.176 + i * 0.012, y = -0.105 + i * 0.012; c.trim.push(cone(P("hips", x, -0.026, z), P("hips", x * 1.04, y, z + 0.022), 0.0075, 0.0075, col, 0.001), box(P("hips", x * 1.04 + 0.012, y + 0.01, z + 0.022), [0.013, 0.012, 0.006], col, 0.002, [0, 0, 0], 0)); } };
export const aljava = (c: Ctx, m: string, d: string, e: string, cols: string[]) => {
  const a = P("chest2", -0.14, 0.13, -0.2), b = P("spine", 0.06, 0.02, -0.175), v = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], L = Math.hypot(...v);
  c.trim.push(cone(b, a, 0.038, 0.052, m, 0.006), ring(a, 0.05, 0.013, e, 0.004), cone(b, [b[0] - v[0] * 0.06, b[1] - v[1] * 0.06, b[2]], 0.04, 0.03, d, 0.004), ring(lerp(b, a, 0.45), 0.047, 0.009, e, 0.002));
  cols.forEach((col, i) => { const o = (i - (cols.length - 1) / 2) * 0.02, k = 0.13 + (i % 2) * 0.03, p = (u: number): V3 => [a[0] + (v[0] / L) * u + o, a[1] + (v[1] / L) * u, a[2] + (i % 2 ? 0.014 : -0.012)]; c.trim.push(cone(p(-0.02), p(k), 0.006, 0.006, "#c9a878", 0.002), ell(p(k * 0.8), [0.015, 0.034, 0.012], col, 0.002)); });
};
export const manga = (c: Ctx, col: string, edge: string, wide = 1) => { const k = ak(c); c.arm.push(ell(P("upperArmL", -0.016, -0.03), [0.074 * k, 0.062, 0.076 * k], col, 0.03), cone(P("upperArmL", 0, -0.04), P("upperArmL2", 0, -0.05), 0.066 * k, 0.062 * k * wide, col, 0.03), faixa("upperArmL2", -0.05, 0.011, edge)); };
export const mangaLonga = (c: Ctx, col: string, edge: string, boca: number, dobra?: string) => {
  const k = ak(c);
  manga(c, col, col);
  c.arm.push(cone(P("upperArmL2", 0, -0.03), P("foreArmL", 0, -0.02), 0.07 * k, 0.063 * k, col, 0.03), cone(P("foreArmL", 0, -0.02), P("foreArmL2", 0, -0.075), 0.063 * k, boca * k, col, 0.02), carve(ell(P("foreArmL2", 0, -0.112), [boca * 0.68 * k, 0.036, boca * 0.68 * k], shade(col, 0.6)), 0.01), cone(P("foreArmL2", 0, -0.03), P("handL", 0, 0), 0.04 * k, 0.036 * k, c.a.skin, 0.004), faixa("foreArmL2", -0.07, 0.013, edge));
  if (dobra) c.arm.push(cone(P("foreArmL2", 0, -0.012), P("foreArmL2", 0, -0.076), (boca + 0.004) * k, (boca + 0.012) * k, dobra, 0.003));
};
export const mangaXadrez = (c: Ctx, a: string) => { for (const [b, y] of [["upperArmL", -0.03], ["upperArmL", -0.085], ["upperArmL2", -0.04]] as const) c.arm.push(faixa(b, y, 0.011, a)); c.arm.push(paint(box(P("upperArmL", 0, -0.08, 0), [0.011, 0.2, 0.2], a, 0.001))); };
export const saiote = skirtOn;

// ------------------------------------------------------------------ ombros
// lâminas de cima pra baixo; o vão por baixo é recortado
export function laminas(c: Ctx, cols: string[], B = 1, friso?: string, passo = 0.045) {
  const n = cols.length;
  for (let i = n - 1; i >= 0; i--) c.pad.push(ell(P("padL", 0.008 + i * 0.033, -0.004 - i * passo, 0), [(0.118 - i * 0.012) * B, (0.074 - i * 0.008) * B, (0.123 - i * 0.01) * B], cols[i], 0.003));
  c.pad.push(carve(ell(P("padL", 0.012 + n * 0.012, -0.066 - n * passo * 0.72, 0), [0.092 * B, 0.062, 0.1 * B], cols[n - 1]), 0.005));
  if (friso) for (let i = 0; i < n; i++) c.pad.push(paint(ell(P("padL", 0.01 + i * 0.033, -0.03 - i * passo, 0), [0.17, 0.0095, 0.17], friso)));
}
export const rebites = (c: Ctx, col: string, y = 0.03, x = 0.03, z = 0.062, r = 0.012) => { for (const q of [z, 0, -z]) c.pad.push(ell(P("padL", x + (q ? 0 : 0.012), y + (q ? 0 : 0.012), q), [r, r, r], col, 0)); };
export const bicos = (c: Ctx, col: string, l: [V3, V3, number][]) => { for (const [a, b, r] of l) c.pad.push(cone(P("padL", ...a), P("padL", ...b), r, r * 0.13, col, 0.008)); };
export const ombroPele = (c: Ctx, a: string, b: string, B = 1, len = 0.09, n = 10) => { c.pad.push(ell(P("padL", 0.008, -0.008, 0), [0.104 * B, 0.068 * B, 0.108 * B], b, 0.012), carve(ell(P("padL", 0.018, -0.08, 0), [0.086 * B, 0.05, 0.092 * B], b), 0.006)); fur(c.pad, "padL", [0.024, 0.0, 0], 0.08 * B, 0.086 * B, n, len, 0.033, a, b, 0.82); };
// manto curto que passa pelos dois ombros
export function manto(c: Ctx, m: string, e: string, r = 1, fecho?: string) {
  c.pad.push(ell(P("padL", 0.004, -0.014, 0), [0.102 * r, 0.068 * r, 0.112 * r], m, 0.02), carve(ell(P("padL", 0.02, -0.078, 0), [0.087 * r, 0.05, 0.1 * r], m), 0.006), paint(ell(P("padL", 0.02, -0.042, 0), [0.16, 0.0115, 0.16], e)));
  c.collar.push(ell(P("chest2", 0, 0.1, -0.05), [0.19, 0.056, 0.12], m, 0.03), ell(P("chest2", 0.1, 0.1, 0.05), [0.06, 0.04, 0.075], m, 0.04), ell(P("chest2", -0.1, 0.1, 0.05), [0.06, 0.04, 0.075], m, 0.04));
  if (fecho) c.collar.push(cone(P("chest2", 0.06, 0.078, 0.128), P("chest2", -0.06, 0.078, 0.128), 0.0085, 0.0085, fecho, 0.002), ell(P("chest2", 0.07, 0.08, 0.128), [0.019, 0.019, 0.012], fecho, 0.002), ell(P("chest2", -0.07, 0.08, 0.128), [0.019, 0.019, 0.012], fecho, 0.002));
}
// franja de tiras penduradas na borda do ombro
export const franja = (c: Ctx, cols: string[], n = 7, len = 0.09, y = -0.045) => { for (let i = 0; i < n; i++) { const t = -0.35 + (i / (n - 1)) * (Math.PI + 0.7), s = Math.sin(t), k = Math.cos(t); c.pad.push(cone(P("padL", 0.02 + s * 0.082, y, k * 0.09), P("padL", 0.026 + s * 0.1, y - len, k * 0.102), 0.0155, 0.019, cols[i % cols.length], 0.003, { sz: 0.7 })); } };

// ------------------------------------------------------------------ mãos, pernas e pés
export interface Luva { m: string; e?: string; boca?: number; placa?: string; aneis?: [string, number]; pelo?: [string, string]; bico?: string; mao?: string; tiras?: string; curta?: boolean; dorso?: string }
export function luva(c: Ctx, o: Luva) {
  const k = ak(c), b = (o.boca ?? 0.068) * k;
  if (o.tiras) for (let i = 0; i < 6; i++) c.armTrim.push(ring(P("foreArmL", i % 2 ? 0.002 : -0.002, -0.055 - i * 0.023), (0.057 - i * 0.0024) * k, 0.0125, i % 2 ? o.tiras : shade(o.tiras, 0.86), 0.004));
  else if (o.curta) c.arm.push(cone(P("foreArmL2", 0, 0.03), P("handL", 0, 0.02), 0.052 * k, 0.05 * k, o.m, 0.01));
  else c.arm.push(cone(P("foreArmL", 0, -0.045), P("handL", 0, 0.026), b, 0.047 * k, o.m, 0.004));
  if (o.e) c.arm.push(...(o.curta ? [] : [faixa("foreArmL", -0.047, 0.011, o.e)]), faixa("handL", 0.028, 0.0105, o.e));
  if (o.placa) c.arm.push(box(P("foreArmL2", 0.053 * k, 0.03, 0), [0.015, 0.082, 0.038], o.placa, 0.011, [0, 0, 0.07], 0.003));
  if (o.aneis) for (let i = 0; i < o.aneis[1]; i++) c.armTrim.push(ring(P("foreArmL", 0, -0.088 - i * 0.042), (0.063 - i * 0.0055) * k * (b / k / 0.068), 0.0105, o.aneis[0], 0.002));
  if (o.pelo) fur(c.armTrim, "foreArmL", [0, -0.036, 0], 0.066 * k, 0.066 * k, 8, 0.062, 0.022, o.pelo[0], o.pelo[1], 0.7);
  if (o.bico) for (const y of [-0.09, -0.135]) c.armTrim.push(cone(P("foreArmL", 0.052 * k, y, 0), P("foreArmL", 0.105, y + 0.012, 0), 0.014, 0.002, o.bico, 0.004));
  c.hand.length = 0;
  c.hand.push(...handPrims(o.mao ?? c.a.skin, c.fem ? 0.9 : 1.08, o.dorso));
  if (!o.mao) c.hand.push(paint(box(P("handL", 0, -0.018, 0.01), [0.1, 0.05, 0.1], o.m, 0.01)));
}
export interface Calca { m: string; joelho?: string; canela?: string; coxa?: string; aneis?: [string, number]; tiras?: string; pelo?: [string, string]; bico?: string; e?: string; larga?: boolean; quadros?: string }
export function calca(c: Ctx, o: Calca) {
  const k = lk(c) * (o.larga ? 1.08 : 1);
  c.leg.push(cone(P("thighL", 0, 0.01), P("thighL2", 0, -0.02), 0.105 * k, 0.09 * k, o.m, 0.04), cone(P("thighL2", 0, -0.02), P("shinL", 0, 0.01), 0.09 * k, 0.07 * k, o.m, 0.04));
  if (o.larga) c.leg.push(cone(P("shinL", 0, 0.01), P("shinL2", 0, 0.05), 0.076 * k, 0.082 * k, o.m, 0.03));
  if (o.quadros) for (const [b, y] of [["thighL", -0.03], ["thighL", -0.09], ["thighL2", -0.02], ["shinL", 0.01]] as const) c.leg.push(paint(ell(P(b, 0, y), [0.2, 0.01, 0.2], o.quadros)));
  if (o.coxa) c.leg.push(cone(P("thighL", 0.004, -0.05, 0.008), P("thighL2", 0, -0.09, 0.004), 0.107 * k, 0.086 * k, o.coxa, 0.004), ...(o.e ? [faixa("thighL2", -0.085, 0.01, o.e)] : []));
  if (o.canela) c.leg.push(cone(P("shinL", 0, -0.045, 0.002), P("shinL2", 0, -0.075, 0), 0.082, 0.062, o.canela, 0.004), cone(P("shinL", 0, -0.05, 0.07), P("shinL2", 0, -0.06, 0.052), 0.014, 0.01, o.canela, 0.02), ...(o.e ? [faixa("shinL", -0.052, 0.011, o.e)] : []));
  if (o.joelho) c.leg.push(ell(P("shinL", 0, 0.02, 0.044), [0.078 * lk(c), 0.064, 0.064], o.joelho, 0.004));
  if (o.bico) c.leg.push(cone(P("shinL", 0, 0.014, 0.075), P("shinL", 0, 0.034, 0.135), 0.022, 0.003, o.bico, 0.006));
  if (o.aneis) for (let i = 0; i < o.aneis[1]; i++) c.legTrim.push(ring(P("thighL", 0, -0.05 - i * 0.05), (0.103 - i * 0.004) * k, 0.0125, o.aneis[0], 0.002));
  if (o.tiras) for (let i = 0; i < 5; i++) c.legTrim.push(ring(P("shinL", i % 2 ? 0.002 : -0.002, -0.05 - i * 0.027), (0.07 - i * 0.002) * k, 0.0125, i % 2 ? o.tiras : shade(o.tiras, 0.86), 0.004));
  if (o.pelo) fur(c.legTrim, "shinL", [0, 0.02, 0], 0.072 * k, 0.072 * k, 9, 0.055, 0.023, o.pelo[0], o.pelo[1], 0.9);
}
export interface Bota { m: string; sola?: string; boca?: string; ponta?: string; peito?: string; aneis?: [string, number]; pelo?: [string, string]; alta?: boolean; bico?: number; e?: string; fivela?: string }
export function bota(c: Ctx, o: Bota) {
  const k = lk(c) * 1.02, S = o.sola ?? shade(o.m, 0.48);
  c.foot.length = 0;
  c.foot.push(cone(P("shinL2", 0, 0.03), P("footL", 0, 0.03), 0.07 * k, 0.062 * k, o.m, 0.02), ell(P("footL", 0, -0.002, 0.042), [0.066 * k, 0.053, 0.11 * k], o.m, 0.03), ell(P("toeL", 0, 0.004, 0.008), [0.065 * k, 0.046, 0.066 * k], o.ponta ?? o.m, o.ponta ? 0.004 : 0.03), ell(P("footL", 0, 0, -0.02), [0.058 * k, 0.054, 0.056 * k], o.m, 0.02));
  if (o.bico) c.foot.push(cone(P("toeL", 0, 0.004, 0.02), P("toeL", 0, 0.004 + o.bico * 0.4, 0.06 + o.bico), 0.044 * k, 0.012, o.ponta ?? o.m, 0.02));
  if (o.peito) c.foot.push(ell(P("footL", 0, 0.013, 0.034), [0.071 * k, 0.05, 0.07], o.peito, 0.003));
  c.foot.push(ell(P("footL", 0, -0.05, 0.042), [0.064 * k, 0.0155, 0.107 * k], S, 0.004));
  if (o.alta) { c.leg.push(cone(P("shinL", 0, 0, 0), P("shinL2", 0, 0, 0), 0.079 * k, 0.069 * k, o.m, 0.006)); if (o.boca) c.leg.push(cone(P("shinL", 0, 0.03, 0.004), P("shinL", 0, -0.016, 0.002), 0.094 * k, 0.087 * k, o.boca, 0.004)); }
  else if (o.boca) c.foot.push(cone(P("shinL2", 0, 0.09), P("shinL2", 0, 0.035), 0.093 * k, 0.085 * k, o.boca, 0.004));
  if (o.e) c.foot.push(faixa("shinL2", 0.012, 0.011, o.e));
  if (o.aneis) for (let i = 0; i < o.aneis[1]; i++) { const y = (o.alta ? 0.05 : 0.0) - i * 0.05; c.legTrim.push(ring(P("shinL2", 0, y), (0.068 + y * 0.06) * k, 0.0115, o.aneis[0], 0.002)); if (o.fivela) c.legTrim.push(box(P("shinL2", 0.05 * k, y, 0.047 * k), [0.0145, 0.0135, 0.007], o.fivela, 0.005, [0, 0.76, 0], 0)); }
  if (o.pelo) fur(c.legTrim, o.alta ? "shinL" : "shinL2", [0, o.alta ? 0.0 : 0.07, 0], 0.074 * k, 0.074 * k, 10, 0.06, 0.026, o.pelo[0], o.pelo[1], 0.8);
}
export { LEATHER, box, carve, cone, ell, onTorso, paint, ring, shade, strap, vest };

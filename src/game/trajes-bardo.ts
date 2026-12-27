import type { Ctx } from "./gear";
import { FRANJA, H, PAR, aba, aro, bolsas, box, brilha, cadeia, calota, carve, chaves, cinto, cone, copa, corrente, correnteNo, ell, faixa, franja, golaPele, lampiao, lenco, manga, onTorso, paint, pala, pena, ring, saiote, shade, vest, xadrez, porCima, type V3 } from "./oficina";
import type { Prim } from "./sculpt";
import { P } from "./rig";
import { traje } from "./trajes";

// Roupas do BARDO: o mesmo couro da Caçadora, noutro corte. Gibão justo de abas curtas, manga bufante com cortes de outra
// cor, meia-capa jogada num ombro só e um chapéu que se vê de longe. Cada um conta por onde ele andou tocando.
const NEG = "#1d1b20", OSSO = "#eadfc6";
const mais = (p: V3, x: number, y: number, z = 0): V3 => [p[0] + x, p[1] + y, p[2] + z];
const ak = (c: Ctx) => (c.fem ? 0.84 : 1);

// manga bufante: o balão em cima, com cortes que mostram o forro, e o resto justo até o punho
function bufa(c: Ctx, m: string, corte: string, punho: string, k = 1) {
  const q = ak(c) * k;
  manga(c, m, punho, 1.02);
  c.arm.push(ell(P("upperArmL", 0.0, -0.058), [0.099 * q, 0.082, 0.101 * q], m, 0.012));
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + 0.2; c.arm.push(paint(ell(P("upperArmL", Math.sin(a) * 0.1 * q, -0.058, Math.cos(a) * 0.1 * q), [0.017, 0.062, 0.017], corte))); }
  c.arm.push(faixa("upperArmL2", -0.022, 0.011, punho));
}
// gibão: abotoado na frente, cintura marcada, abas curtas em volta
function gibao(c: Ctx, m: string, d: string, e: string, bot: string, abas = 0.17, n = 7) {
  vest(c, m);
  c.torso.push(paint(box(P("chest", 0, -0.02, 0.16), [0.0065, 0.36, 0.13], d, 0.001)));
  for (const s of PAR) c.torso.push(paint(cone(P("chest2", s * 0.12, 0.1, 0.12), P("spine", s * 0.028, 0.0, 0.16), 0.0075, 0.0075, e, 0)));
  for (const [b, y] of [["chest2", 0.03], ["chest", 0.06], ["chest", 0.0], ["spine2", 0.05], ["spine2", 0.0]] as const) c.trim.push(ell(onTorso(c, b, 0, y, 1, 0.002), [0.0115, 0.0115, 0.0085], bot, 0));
  saiote(c, m, e, abas, 0.142, n, 0.1);
}
// cadarço cruzado no peito, pra quem não tem botão
const cadarco = (c: Ctx, col: string) => { for (let i = 0; i < 4; i++) for (const s of PAR) c.trim.push(cone(onTorso(c, "chest", -0.03 * s, 0.075 - i * 0.045, 1, 0.002), onTorso(c, "chest", 0.03 * s, 0.1 - i * 0.045, 1, 0.002), 0.0055, 0.0055, col, 0.001)); };
// meia-capa: presa no ombro esquerdo, desce pelas costas até a cintura
function meiaCapa(c: Ctx, m: string, forro: string, broche: string, len = 0.44, franjada = false) {
  const N = 8;
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1), x0 = 0.165 - u * 0.24, x1 = 0.24 - u * 0.33, z0 = -0.095 - Math.sin(u * 2.4) * 0.03, z1 = -0.17 - Math.sin(u * 2.6) * 0.055 - (i % 2) * 0.016, l = len * (1 - Math.abs(u - 0.42) * 0.32);
    cadeia(c.trim, [[P("chest2", x0, 0.115, z0), 0.026], [P("chest2", (x0 + x1) / 2, 0.115 - l * 0.45, (z0 + z1) / 2 - 0.022), 0.03], [P("chest2", x1, 0.115 - l, z1), 0.032]], i % 2 ? m : shade(m, 0.9), 0.012);
    c.trim.push(ell(P("chest2", x1, 0.112 - l, z1), [0.033, 0.0125, 0.03], forro, 0.002));
    if (franjada) c.trim.push(cone(P("chest2", x1, 0.11 - l, z1), P("chest2", x1 * 1.04, 0.05 - l, z1 - 0.01), 0.013, 0.006, forro, 0.002));
  }
  // o cordão que atravessa o peito e segura a capa
  const pts: [string, number, number][] = [["chest2", 0.13, 0.085], ["chest2", 0.05, 0.03], ["chest", -0.03, 0.06], ["chest", -0.1, 0.03]];
  for (let i = 0; i < 3; i++) c.trim.push(cone(onTorso(c, pts[i][0], pts[i][1], pts[i][2], 1, 0.004), onTorso(c, pts[i + 1][0], pts[i + 1][1], pts[i + 1][2], 1, 0.004), 0.0095, 0.0095, broche, 0.002));
  c.trim.push(ell(onTorso(c, "chest2", 0.125, 0.085, 1, 0.012), [0.026, 0.026, 0.014], broche, 0.002), ell(onTorso(c, "chest2", 0.125, 0.085, 1, 0.024), [0.013, 0.013, 0.008], forro, 0));
}
// gola franzida, em volta do pescoço
const rufo = (c: Ctx, a: string, b: string, R = 0.148, n = 19) => { for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; c.collar.push(ell(P("neck", Math.sin(t) * R, 0.002 + (i % 2) * 0.016 - Math.cos(t) * 0.012, 0.012 + Math.cos(t) * R), [0.036, 0.019, 0.036], i % 2 ? a : b, 0.003)); } };
// pluma grande: nasce na fita, sobe e cai pra trás, com as barbas dos dois lados
function pluma(c: Ctx, x: number, col: string, tip: string, k = 1, y0 = 0.235) {
  const p: V3[] = [[x, y0, 0.05], [x * 1.2, y0 + 0.12 * k, 0.03], [x * 1.34, y0 + 0.2 * k, -0.05], [x * 1.4, y0 + 0.215 * k, -0.15 * k], [x * 1.38, y0 + 0.16 * k, -0.24 * k], [x * 1.3, y0 + 0.07 * k, -0.29 * k], [x * 1.22, y0 + 0.0 * k, -0.285 * k]];
  const R = [0.012, 0.028, 0.041, 0.047, 0.045, 0.034, 0.012].map((q) => q * k);
  cadeia(c.hat, p.map((q, i) => [H(...q), R[i]]), [col, col, col, col, tip, tip], 0.01);
  // tufos curtos nas duas beiras: a pluma é fofa, não um tubo
  for (let i = 1; i < 6; i++) for (let j = 0; j < 3; j++) for (const s of PAR) { const u = j / 3, a = p[i], b = p[i + 1], r = R[i] + (R[i + 1] - R[i]) * u, y = a[1] + (b[1] - a[1]) * u, z = a[2] + (b[2] - a[2]) * u, X = a[0] + (b[0] - a[0]) * u; c.hat.push(ell(H(X + s * r * 0.82, y - r * 0.35, z - r * 0.2), [r * 0.5, r * 0.4, r * 0.62], i > 3 ? tip : col, 0.005)); }
}
// fita do chapéu
const fita = (_c: Ctx, y: number, R: number, r: number, col: string): Prim => ring(H(0, y, -0.012), R - 0.004, r, col, 0.003, { sz: 1.05 });
// boina larga, caída pra um lado
function boina(c: Ctx, m: string, e: string, lado = -1, larg = 1) {
  c.hat.push(fita(c, 0.215, 0.127, 0.023, e), ell(H(lado * 0.028, 0.268, -0.022), [0.178 * larg, 0.05, 0.176 * larg], m, 0.014), ell(H(lado * 0.095 * larg, 0.236, -0.02), [0.1, 0.054, 0.13], m, 0.03), ell(H(lado * 0.02, 0.316, -0.02), [0.017, 0.017, 0.017], e, 0.003));
  c.hat.push(carve(ell(H(0, 0.12, -0.01), [0.117, 0.09, 0.125], m), 0.006));
  for (let i = 0; i < 5; i++) { const a = -1 + i * 0.5; c.hat.push(paint(cone(H(lado * 0.02, 0.33, -0.02), H(lado * 0.028 + Math.sin(a) * 0.19, 0.3, -0.02 + Math.cos(a) * 0.19), 0.004, 0.004, shade(m, 0.78), 0))); }
}
// chapéu de aba larga com um lado dobrado pra cima
function chapelao(c: Ctx, m: string, faixa0: string, R = 0.235, dobra = 1, altura = 0.1) {
  copa(c, m, [[0, 0.2, -0.012, 0.128], [0, 0.2 + altura, -0.014, 0.112]], 0.016);
  aba(c, m, R, 0.018, 0.206, 1.02);
  c.hat.push(fita(c, 0.226, 0.133, 0.017, faixa0));
  for (let i = 0; i < 17; i++) { const a = (i - 8) * 0.105, h = 0.115 * Math.cos(a * 1.2); c.hat.push(cone(H(dobra * Math.cos(a) * 0.17, 0.2, -0.012 + Math.sin(a) * 0.2), H(dobra * (Math.cos(a) * 0.17 + 0.012), 0.205 + h, -0.012 + Math.sin(a) * 0.19), 0.02, 0.0175, m, 0.02)); }
}
// chaperon: rolo de pano na testa, o tecido amontoado no alto e a tira comprida caída no ombro
function chaperon(c: Ctx, m: string, d: string, lado = -1) {
  c.hat.push(ring(H(0, 0.222, -0.012), 0.122, 0.036, m, 0.006, { sz: 1.06 }), carve(ell(H(0, 0.12, -0.01), [0.117, 0.09, 0.125], m), 0.006), ell(H(0, 0.246, -0.014), [0.105, 0.04, 0.115], d, 0.01));
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; c.hat.push(paint(cone(H(Math.sin(a) * 0.09, 0.19, -0.012 + Math.cos(a) * 0.09), H(Math.sin(a + 0.35) * 0.165, 0.25, -0.012 + Math.cos(a + 0.35) * 0.17), 0.0065, 0.0065, d, 0))); }
  for (const [a, h, z] of [[0.0, 0.1, 0.0], [0.5, 0.085, -0.03], [-0.5, 0.075, 0.02]]) cadeia(c.hat, [[H(-lado * 0.03, 0.25, z), 0.05], [H(-lado * 0.09 + a * 0.05, 0.27 + h * 0.6, z), 0.045], [H(-lado * 0.15 + a * 0.06, 0.262 + h * 0.3, z - 0.02), 0.022]], m, 0.014);
  cadeia(c.hat, [[H(lado * 0.1, 0.24, -0.02), 0.03], [H(lado * 0.165, 0.14, -0.04), 0.03], [H(lado * 0.17, 0.0, -0.05), 0.028], [H(lado * 0.155, -0.14, -0.05), 0.026], [H(lado * 0.15, -0.2, -0.045), 0.016]], [m, m, m, d], 0.008);
}
const fivela = (c: Ctx, x: number, y: number, z: number, g: string, x2: string, r = 0.026) => c.hat.push(ell(H(x, y, z), [r, r, 0.015], g, 0.002), ell(H(x * 1.03, y, z + 0.01), [r * 0.52, r * 0.52, 0.012], x2, 0));
const guizos = (c: Ctx, g: string, pts: V3[]) => { for (const p of pts) c.trim.push(ell(p, [0.0155, 0.0165, 0.0155], g, 0.002), ell(mais(p, 0, -0.008, 0.011), [0.0095, 0.004, 0.006], NEG, 0)); };
// ombreira de gibão: rolinho de gomos em duas cores
const asinha = (c: Ctx, a: string, b: string, n = 7) => { c.pad.push(ell(P("padL", 0.0, -0.016, 0), [0.088, 0.05, 0.092], a, 0.012), carve(ell(P("padL", 0.014, -0.072, 0), [0.078, 0.046, 0.084], a), 0.006)); for (let i = 0; i < n; i++) { const t = -0.3 + (i / (n - 1)) * (Math.PI + 0.6); c.pad.push(ell(P("padL", 0.012 + Math.sin(t) * 0.074, -0.024, Math.cos(t) * 0.086), [0.025, 0.03, 0.025], i % 2 ? a : b, 0.003)); } };

// ------------------------------------------------------------------ 1 · quem sai de casa com um alaúde rachado: remendos
{
  const M = "#8a6a46", D = "#5a432c", R = "#6f8a5a", V = "#a8553a", G = "#c9a35a";
  traje("couro1", "d", {
    esc: { fringe: true },
    cab: (c) => { boina(c, R, D); c.hat.push(paint(box(H(-0.1, 0.3, 0.08), [0.036, 0.05, 0.036], V, 0.001, [0, 0.4, 0]))); pena(c.hat, H(0.115, 0.22, 0.03), H(0.16, 0.36, -0.08), 0.02, "#d8cba8", "#8a7a5a"); }, sob: { shirt: "#d8cba8" },
    peito: (c) => { vest(c, M); cadarco(c, OSSO); manga(c, "#d8cba8", D, 1.08); saiote(c, M, D, 0.16, 0.142, 6, 0.1); c.torso.push(paint(box(P("chest", -0.08, 0.03, 0.14), [0.034, 0.034, 0.1], V, 0.001, [0, 0, 0.12])), paint(box(P("spine2", 0.08, 0.02, 0.14), [0.03, 0.026, 0.1], R, 0.001, [0, 0, -0.2]))); lenco(c, V, shade(V, 0.7), 0.1); cinto(c, D, G, 0.139, null); bolsas(c, D, shade(D, 0.7), [0.75]); },
    ombros: (c) => { c.pad.push(ell(P("padL", 0, -0.014, 0), [0.086, 0.052, 0.09], M, 0.014), carve(ell(P("padL", 0.014, -0.07, 0), [0.076, 0.045, 0.082], M), 0.006), paint(ell(P("padL", 0.02, 0.01, 0.03), [0.03, 0.05, 0.03], V))); },
    maos: { m: D, curta: true }, pernas: { m: "#5f6a52", aneis: [D, 1] }, pes: { m: D, aneis: [M, 1] },
  });
}
// ------------------------------------------------------------------ 10 · couro batido: o de feira, com pena de faisão
{
  const M = "#a8703c", D = "#6a4022", X = "#3f7a6a", XD = "#28524a", G = "#d8ac58", L = "#f0e2c4";
  traje("couro10", "d", {
    esc: FRANJA,
    cab: (c) => { boina(c, X, D, 1); fivela(c, -0.09, 0.216, 0.1, G, "#e8703a"); for (const [z, h] of [[0.04, 0.2], [0.0, 0.25]]) pena(c.hat, H(-0.118, 0.22, z), H(-0.17, 0.24 + h, z - 0.15), 0.021, "#c8803c", "#5a3a22"); }, sob: { shirt: L },
    peito: (c) => { gibao(c, M, D, D, G); bufa(c, L, X, D); meiaCapa(c, X, XD, G, 0.4); cinto(c, D, G, 0.141, null); bolsas(c, D, shade(D, 0.7), [-0.7]); },
    ombros: (c) => asinha(c, M, D),
    maos: { m: D, e: G, curta: true }, pernas: { m: XD, joelho: M, aneis: [D, 1] }, pes: { m: D, alta: true, boca: M, fivela: G },
  });
}
// ------------------------------------------------------------------ 20 · couro reforçado: o de salão, chapelão e pluma branca
{
  const M = "#7a2a3a", D = "#431722", X = "#f0e6d0", G = "#e0b24a", K = "#3a2430";
  brilha({ m: G, d: G, l: G, g: G, p: M, pd: D, k: K, kd: K, x: X });
  traje("couro20", "d", {
    esc: FRANJA,
    cab: (c) => { chapelao(c, K, M); pluma(c, -0.11, X, "#d8c4a0", 1.05); fivela(c, -0.12, 0.226, 0.066, G, "#c8303a"); }, sob: { shirt: X },
    peito: (c) => { gibao(c, M, D, G, G, 0.18, 8); bufa(c, M, X, G, 1.04); rufo(c, X, "#d8ccb4"); meiaCapa(c, K, M, G, 0.46); cinto(c, K, G, 0.142, K); },
    ombros: (c) => asinha(c, M, X, 8),
    maos: { m: K, e: G, boca: 0.07, mao: K }, pernas: { m: K, coxa: M, aneis: [G, 1] }, pes: { m: K, alta: true, boca: M, fivela: G, bico: 0.03 },
  });
}
// ------------------------------------------------------------------ 30 · couro fervido: meio a meio, chaperon de tira comprida
{
  const M = "#1f5f68", D = "#123a42", X = "#e08a34", XD = "#9a5418", G = "#d8b060", N = "#26222a";
  traje("couro30", "d", {
    esc: FRANJA,
    cab: (c) => { chaperon(c, M, X); fivela(c, 0.07, 0.226, 0.126, G, "#fff0c0", 0.023); }, sob: { shirt: X },
    peito: (c) => { vest(c, M); c.torso.push(paint(box(P("chest", -0.25, -0.05, 0), [0.25, 0.5, 0.5], X, 0.001))); for (const [b, y] of [["chest", 0.06], ["chest", 0.0], ["spine2", 0.04]] as const) c.trim.push(ell(onTorso(c, b, 0, y, 1, 0.002), [0.013, 0.013, 0.009], G, 0)); saiote(c, M, G, 0.2, 0.142, 5, 0.11); saiote(c, X, G, 0.2, 0.144, 5, 0.112, [[-Math.PI, 0]]); bufa(c, M, X, G); lenco(c, N, "#3a3440", 0); cinto(c, N, G, 0.142, null); guizos(c, G, [-0.12, -0.06, 0.06, 0.12].map((x) => P("hips", x, -0.03, 0.15 - Math.abs(x) * 0.35))); },
    ombros: (c) => { asinha(c, X, M, 7); c.pad.push(ell(P("padL", 0.0, 0.034, 0), [0.024, 0.012, 0.024], G, 0.002)); },
    maos: { m: N, e: X, mao: D }, pernas: { m: D, aneis: [X, 3] }, pes: { m: X, ponta: XD, bico: 0.05, e: G },
  });
}
// ------------------------------------------------------------------ 40 · couro de lagarto: verde de escama, três plumas
{
  const M = "#2f7a4c", L = "#4aa066", D = "#1a4a30", G = "#ecc04a", X = "#f4ead0", R = "#c8303c", K = "#22302a";
  brilha({ m: G, d: D, l: L, g: G, p: M, pd: D, k: K, kd: K, x: X });
  traje("couro40", "d", {
    esc: FRANJA,
    cab: (c) => { chapelao(c, D, G, 0.245, 1, 0.115); c.hat.push(fita(c, 0.239, 0.134, 0.0125, R)); pluma(c, -0.115, R, "#ff8a5a", 1.15); pluma(c, -0.075, X, G, 0.92, 0.25); fivela(c, -0.118, 0.228, 0.074, G, R, 0.031); }, sob: { shirt: X },
    peito: (c) => { gibao(c, M, D, G, G, 0.2, 9); for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const x = -0.125 + i * 0.05 + (j % 2) * 0.025; if (Math.abs(x) > 0.022) c.torso.push(ell(onTorso(c, j < 2 ? "chest2" : "chest", x, j < 2 ? 0.05 - j * 0.042 : 0.045 - (j - 2) * 0.042, 1, 0.0), [0.024, 0.026, 0.011], (i + j) % 2 ? L : M, 0.002)); } bufa(c, M, R, G, 1.06); rufo(c, X, G); meiaCapa(c, R, G, G, 0.5, true); cinto(c, K, G, 0.144, D); },
    ombros: (c) => { asinha(c, G, M, 9); for (let i = 0; i < 4; i++) c.pad.push(cone(P("padL", 0.01 + i * 0.016, 0.03 - i * 0.006, -0.05 + i * 0.03), P("padL", 0.03 + i * 0.022, 0.085 - i * 0.012, -0.06 + i * 0.034), 0.016, 0.003, G, 0.004)); },
    maos: { m: X, e: G, boca: 0.074, dorso: M, mao: X }, pernas: { m: K, coxa: M, aneis: [G, 2] }, pes: { m: D, alta: true, boca: L, fivela: G, bico: 0.055, e: G },
  });
}
// ------------------------------------------------------------------ 12 · Lenhador: canta pra serra andar no compasso
{
  const R = "#a83c2e", RD = "#43211d", M = "#4d6b34", K = "#8a5a34", KD = "#4e3120", MIOLO = "#d8b27a", F = "#6f9a48";
  traje("lenhador", "d", {
    esc: FRANJA,
    cab: (c) => { calota(c, R, 0.185, 1.05, 0.96); pala(c, KD, 0.09, 0.194); c.hat.push(paint(box(H(0, 0.28, 0), [0.008, 0.1, 0.3], RD, 0.001)), paint(box(H(0, 0.28, 0), [0.3, 0.1, 0.008], RD, 0.001)), ell(H(0, 0.334, -0.014), [0.018, 0.014, 0.018], MIOLO, 0.003)); for (const s of PAR) cadeia(c.hat, [[H(s * 0.122, 0.19, 0.0), 0.034], [H(s * 0.15, 0.13, -0.005), 0.034], [H(s * 0.152, 0.07, -0.01), 0.016]], K, 0.01); for (const [a, b] of [[0.12, 0.33], [0.155, 0.27]]) pena(c.hat, H(0.11, 0.21, 0.05), H(a + 0.03, b, 0.02), 0.022, F, M); }, sob: { shirt: R },
    peito: (c) => { vest(c, R); xadrez(c, RD, MIOLO); porCima(c, () => { for (const s of PAR) c.torso.push(cone(P("chest2", s * 0.085, 0.11, 0.1), P("spine", s * 0.07, 0.0, 0.13), 0.019, 0.019, K, 0.003, { sz: 0.5 })); c.torso.push(ell(P("spine", 0, 0.018, 0.012), [0.133, 0.045, 0.124], K, 0.006)); }); bufa(c, R, RD, KD, 0.98); saiote(c, M, KD, 0.19, 0.143, 6, 0.1); lenco(c, MIOLO, "#a8804a", 0.12); cinto(c, KD, "#b98a4a", 0.142, null); bolsas(c, K, KD, [-0.75, 0.75]); },
    ombros: (c) => { c.pad.push(ell(P("padL", 0.0, -0.014, 0), [0.086, 0.052, 0.09], "#6d5138", 0.008), carve(ell(P("padL", 0.014, -0.07, 0), [0.076, 0.045, 0.082], K), 0.006), cone(P("padL", 0.012, 0.02, 0.0), P("padL", 0.02, 0.05, 0.0), 0.045, 0.043, "#6d5138", 0.003), ell(P("padL", 0.02, 0.054, 0.0), [0.039, 0.007, 0.039], MIOLO, 0.001), ring(P("padL", 0.02, 0.058, 0.0), 0.022, 0.0035, K, 0.001)); },
    maos: { m: K, e: MIOLO, aneis: [KD, 1] }, pernas: { m: "#5a4a34", tiras: KD }, pes: { m: KD, alta: true, boca: R, aneis: [K, 2] },
  });
}
// ------------------------------------------------------------------ 15 · Batedor: aprendeu com os corvos da mina, e imita todos
{
  const M = "#2a2c36", ML = "#4a5266", D = "#1a1b22", O = "#d8902e", V = "#76803c", K = "#7b5232", G = "#c99a45";
  traje("batedor", "d", {
    esc: FRANJA,
    cab: (c) => { copa(c, M, [[0, 0.2, -0.012, 0.128], [0, 0.285, -0.02, 0.105]], 0.02); c.hat.push(fita(c, 0.222, 0.133, 0.013, O), cone(H(0, 0.216, 0.11), H(0, 0.178, 0.23), 0.046, 0.009, O, 0.006, { sz: 0.6 })); for (const s of PAR) c.hat.push(ell(H(s * 0.082, 0.262, 0.084), [0.018, 0.018, 0.012], "#f0d070", 0.002), ell(H(s * 0.085, 0.262, 0.094), [0.008, 0.01, 0.008], NEG, 0)); for (let i = 0; i < 6; i++) { const a = -0.9 + i * 0.36; pena(c.hat, H(Math.sin(a) * 0.07, 0.27, -0.09), H(Math.sin(a) * 0.23, 0.43 - Math.abs(a) * 0.06, -0.2), 0.026, i % 2 ? M : ML, D); } }, sob: { shirt: "#cbb98a" },
    peito: (c) => { gibao(c, V, D, O, G, 0.2, 7); bufa(c, "#cbb98a", M, O, 0.96); golaPele(c, M, ML, 0.095, 12, 0.7); cinto(c, K, G, 0.142, null); bolsas(c, K, D, [0.7]); for (let i = 0; i < 7; i++) { const a = 1.9 + i * 0.42; pena(c.trim, P("hips", Math.sin(a) * 0.15, 0.03, Math.cos(a) * 0.14), P("hips", Math.sin(a) * 0.24, -0.2 - (i % 2) * 0.04, Math.cos(a) * 0.23), 0.032, i % 2 ? M : ML, D); } },
    ombros: (c) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { const t = -0.2 + (i / 5) * (Math.PI + 0.4); pena(c.pad, P("padL", 0.0 + Math.sin(t) * 0.03, 0.026 - j * 0.024, Math.cos(t) * 0.05), P("padL", 0.02 + Math.sin(t) * (0.11 + j * 0.02), -0.055 - j * 0.035, Math.cos(t) * 0.12), 0.028, (i + j) % 2 ? M : ML, D); } },
    maos: { m: M, e: O, mao: K }, pernas: { m: "#454d24", aneis: [K, 2] }, pes: { m: M, alta: true, boca: O, bico: 0.045 },
  });
}
// ------------------------------------------------------------------ 18 · Milícia: o arauto, que lê a ordem em voz alta
{
  const V = "#3f7a4e", VD = "#244a33", M = "#e9e0c4", G = "#d9b14a", A = "#9fabb8", K = "#5a3f2a";
  brilha({ m: A, d: A, l: A, g: G, p: V, pd: VD, k: K, kd: K, x: M });
  const trigo = (c: Ctx, at: V3) => { for (let i = 0; i < 4; i++) for (const s of PAR) c.trim.push(ell(mais(at, s * 0.013, -0.02 + i * 0.022, 0.002), [0.011, 0.014, 0.008], G, 0.001)); c.trim.push(cone(mais(at, 0, -0.06), mais(at, 0, 0.07), 0.005, 0.005, G, 0.001), ell(mais(at, 0, 0.072), [0.01, 0.015, 0.008], G, 0.001)); };
  traje("milicia", "d", {
    esc: FRANJA,
    cab: (c) => { boina(c, V, G, -1, 1.08); for (const [i, q] of [V, M, V].entries()) pena(c.hat, H(0.105, 0.225, 0.05 - i * 0.03), H(0.17 + i * 0.016, 0.46 - i * 0.03, -0.02 - i * 0.075), 0.028, i % 2 ? G : M, q); fivela(c, 0.105, 0.222, 0.08, G, V, 0.029); }, sob: { shirt: M },
    peito: (c) => { vest(c, M); c.torso.push(paint(box(P("chest", 0.25, 0.27, 0), [0.25, 0.25, 0.5], V, 0.001)), paint(box(P("chest", -0.25, -0.23, 0), [0.25, 0.25, 0.5], V, 0.001)), paint(box(P("chest", 0, 0, 0.16), [0.0065, 0.42, 0.13], G, 0.001)), paint(ell(P("chest", 0, 0.02, 0), [0.32, 0.0065, 0.32], G))); trigo(c, onTorso(c, "chest", 0, 0.03, 1, 0.006)); bufa(c, V, M, G); saiote(c, M, G, 0.36, 0.146, 2, 0.13); saiote(c, V, G, 0.36, 0.148, 2, 0.132, [[0, Math.PI]]); rufo(c, M, "#cfc4a4"); cinto(c, K, G, 0.145, null); },
    ombros: (c) => { c.pad.push(ell(P("padL", 0.0, -0.012, 0), [0.094, 0.05, 0.098], V, 0.012), carve(ell(P("padL", 0.014, -0.068, 0), [0.082, 0.044, 0.088], VD), 0.006), paint(ell(P("padL", 0.0, 0.016, 0), [0.17, 0.006, 0.17], G))); franja(c, [G, M], 9, 0.055, -0.038); },
    maos: { m: M, e: G, boca: 0.072, mao: M }, pernas: { m: VD, coxa: M, aneis: [G, 1] }, pes: { m: K, alta: true, boca: V, fivela: G },
  });
}
// ------------------------------------------------------------------ 22 · Caminhante: tocou em cada pouso da estrada, e guardou uma fita de cada
{
  const M = "#c2b08d", D = "#857458", X = "#7a6aa4", XD = "#4a3f68", K = "#80603f", KD = "#4e3a26", O = "#efe6d2", T = "#c8704a", F = "#5f8a6a";
  const fitas = [X, T, F, O, XD, "#d8b04a"];
  traje("caminhante", "d", {
    esc: FRANJA,
    cab: (c) => { copa(c, "#cfa85e", [[0, 0.2, -0.012, 0.127], [0, 0.285, -0.014, 0.1]], 0.03); aba(c, "#cfa85e", 0.255, 0.05, 0.226, 1, "#9a7638"); for (const y of [0.252, 0.282]) c.hat.push(paint(ell(H(0, y, 0), [0.2, 0.0045, 0.2], "#a8813e"))); c.hat.push(fita(c, 0.234, 0.13, 0.0125, X)); for (let i = 0; i < 6; i++) cadeia(c.hat, [[H(-0.06 + i * 0.024, 0.232, -0.14), 0.011], [H(-0.09 + i * 0.036, 0.19, -0.27), 0.013], [H(-0.1 + i * 0.04, 0.02 - (i % 3) * 0.03, -0.29 - (i % 2) * 0.02), 0.013], [H(-0.11 + i * 0.044, -0.1 - (i % 3) * 0.045, -0.27), 0.007]], fitas[i], 0.002); c.hat.push(ell(H(0.07, 0.246, 0.114), [0.026, 0.024, 0.014], O, 0.002), ell(H(0.07, 0.24, 0.124), [0.01, 0.01, 0.008], T, 0)); }, sob: { shirt: O },
    peito: (c) => { vest(c, M); cadarco(c, KD); bufa(c, O, X, D); saiote(c, M, X, 0.24, 0.143, 5, 0.11); meiaCapa(c, X, XD, "#d8cfae", 0.48); for (const [i, x] of [-0.13, -0.09, 0.085, 0.13].entries()) cadeia(c.trim, [[P("hips", x, 0.04, 0.12 - Math.abs(x) * 0.3), 0.011], [P("hips", x * 1.2, -0.08, 0.17 - Math.abs(x) * 0.4), 0.014], [P("hips", x * 1.32, -0.2 - (i % 2) * 0.05, 0.19 - Math.abs(x) * 0.4), 0.009]], fitas[i + 1], 0.002); cinto(c, KD, "#d8cfae", 0.142, null); bolsas(c, K, KD, [-0.95, 0.95]); },
    ombros: (c) => { c.pad.push(ell(P("padL", 0.0, -0.014, 0), [0.086, 0.052, 0.09], M, 0.014), carve(ell(P("padL", 0.014, -0.07, 0), [0.076, 0.045, 0.082], M), 0.006)); for (let i = 0; i < 6; i++) { const t = 0.1 + i * 0.58; cadeia(c.pad, [[P("padL", 0.012, 0.03, 0), 0.01], [P("padL", 0.012 + Math.sin(t) * 0.08, 0.0, Math.cos(t) * 0.085), 0.013], [P("padL", 0.016 + Math.sin(t) * 0.1, -0.1 - (i % 2) * 0.03, Math.cos(t) * 0.105), 0.008]], fitas[i], 0.002); } c.pad.push(ell(P("padL", 0.012, 0.038, 0), [0.02, 0.014, 0.02], "#d8cfae", 0.002)); },
    maos: { m: K, curta: true, tiras: O }, pernas: { m: D, larga: true, tiras: X }, pes: { m: K, aneis: [X, 2] },
  });
}
// ------------------------------------------------------------------ 25 · Carcereiro: fez dez anos por uma cantiga sobre o Intendente
{
  const M = "#5a5e68", D = "#35373f", L = "#c8c4b8", F = "#b5652e", K = "#4f3d30", A = "#8a8f9a";
  brilha({ m: A, d: M, l: A, g: F, p: M, pd: D, k: K, kd: D, x: A });
  const risca = (c: Ctx) => { for (const [b, y] of [["chest2", 0.07], ["chest2", 0.01], ["chest", 0.045], ["chest", -0.015], ["spine2", 0.03], ["spine", 0.05], ["spine", -0.01]] as const) c.torso.push(paint(ell(P(b, 0, y), [0.32, 0.0135, 0.32], D))); };
  traje("carcereiro", "d", {
    esc: FRANJA,
    cab: (c) => { calota(c, L, 0.178, 1.04, 0.9); for (const y of [0.2, 0.236, 0.272, 0.306]) c.hat.push(paint(ell(H(0, y, 0), [0.2, 0.0095, 0.2], D))); aro(c, M, 0.186, 0.019, 0.129); c.hat.push(box(H(-0.085, 0.19, 0.112), [0.024, 0.021, 0.011], A, 0.005, [0, -0.6, 0]), ring(H(-0.085, 0.216, 0.11), 0.014, 0.005, A, 0.001), pena0(H(0.12, 0.2, -0.02), H(0.17, 0.36, -0.1))); corrente(c.hat, [H(0.12, 0.2, 0.05), H(0.15, 0.13, 0.03), H(0.148, 0.05, 0.02)], 0.0115, A); }, sob: { shirt: L },
    peito: (c) => { vest(c, L); risca(c); for (const s of PAR) c.torso.push(paint(box(P("chest", s * 0.22, 0, 0), [0.165, 0.42, 0.4], K, 0.001)), paint(box(P("chest", s * 0.058, 0, 0.16), [0.0055, 0.42, 0.13], D, 0.001))); bufa(c, L, D, M, 0.98); saiote(c, K, D, 0.17, 0.143, 7, 0.1); correnteNo(c, [["chest2", 0.11, 0.06], ["chest", 0.02, 0.06], ["chest", -0.09, 0.02]], 0.0125, A); cinto(c, D, F, 0.142, null); chaves(c, F); },
    ombros: (c) => { c.pad.push(ell(P("padL", 0.0, -0.014, 0), [0.088, 0.052, 0.092], K, 0.01), carve(ell(P("padL", 0.014, -0.07, 0), [0.078, 0.045, 0.084], D), 0.006), ring(P("padL", 0.01, 0.0, 0), 0.078, 0.0115, A, 0.002)); for (let i = 0; i < 3; i++) corrente(c.pad, [P("padL", 0.06, 0.0, -0.05 + i * 0.05), P("padL", 0.085, -0.05, -0.05 + i * 0.05), P("padL", 0.08, -0.1 + (i === 1 ? -0.03 : 0), -0.05 + i * 0.05)], 0.0105, A); },
    maos: { m: M, e: F, aneis: [A, 1], curta: true }, pernas: { m: L, aneis: [D, 4] }, pes: { m: K, alta: true, boca: D, aneis: [A, 1] },
  });
}
// ------------------------------------------------------------------ 28 · Forasteiro: canta na garganta, numa língua que ninguém daqui entende
{
  const M = "#d9822e", D = "#9a5418", X = "#2f8a8a", XD = "#1c5557", G = "#e2bf6a", F1 = "#a89572", F2 = "#e0d3b6", K = "#6a3f2a", R = "#b03a34";
  traje("forasteiro", "d", {
    esc: { hair: true, tail: false, locks: true, fringe: true },
    cab: (c) => { copa(c, X, [[0, 0.2, -0.012, 0.128], [0, 0.29, -0.012, 0.11], [0, 0.4, -0.02, 0.06], [0, 0.46, -0.05, 0.03]], 0.02); for (const [y, q] of [[0.27, M], [0.33, G], [0.39, R]] as const) c.hat.push(paint(ell(H(0, y, 0), [0.2, 0.011, 0.2], q))); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; c.hat.push(ell(H(Math.sin(a) * 0.14, 0.212 + (i % 2) * 0.012, -0.012 + Math.cos(a) * 0.148), [0.034, 0.03, 0.034], i % 2 ? F1 : F2, 0.008)); } cadeia(c.hat, [[H(0, 0.46, -0.05), 0.014], [H(0.05, 0.44, -0.13), 0.012], [H(0.08, 0.34, -0.17), 0.012]], G, 0.004); c.hat.push(ell(H(0.085, 0.31, -0.175), [0.026, 0.034, 0.026], R, 0.004)); }, sob: { shirt: F2 },
    peito: (c) => { vest(c, F2); for (const s of PAR) c.torso.push(paint(box(P("chest", s * 0.22, 0, 0), [0.165, 0.42, 0.4], M, 0.001)), paint(box(P("chest", s * 0.058, 0, 0.16), [0.0085, 0.42, 0.13], X, 0.001))); for (const s of PAR) for (let i = 0; i < 4; i++) { const at = onTorso(c, i < 2 ? "chest" : "spine2", s * 0.105, (i < 2 ? 0.08 : 0.06) - (i % 2) * 0.055, 1, 0.006); c.trim.push(ell(at, [0.013, 0.013, 0.007], i % 2 ? G : R, 0.001)); } bufa(c, F2, X, M, 1.04); golaPele(c, F1, F2, 0.07, 12, 0.6); saiote(c, X, G, 0.32, 0.143, 4, 0.13); c.trim.push(ell(P("spine", 0, 0.0, 0.01), [0.143, 0.042, 0.13], R, 0.004)); cadeia(c.trim, [[P("hips", -0.09, 0.06, 0.12), 0.02], [P("hips", -0.13, -0.06, 0.17), 0.024], [P("hips", -0.14, -0.18, 0.19), 0.02]], R, 0.004); },
    ombros: (c) => { c.pad.push(ell(P("padL", 0.0, -0.012, 0), [0.088, 0.054, 0.092], M, 0.012), carve(ell(P("padL", 0.014, -0.07, 0), [0.078, 0.046, 0.084], D), 0.006), paint(ell(P("padL", 0.0, 0.014, 0), [0.17, 0.0075, 0.17], X)), paint(ell(P("padL", 0.0, -0.006, 0), [0.17, 0.005, 0.17], G))); for (let i = 0; i < 9; i++) { const t = -0.3 + (i / 8) * (Math.PI + 0.6); c.pad.push(ell(P("padL", 0.012 + Math.sin(t) * 0.078, -0.044, Math.cos(t) * 0.088), [0.026, 0.022, 0.026], i % 2 ? F1 : F2, 0.006)); } },
    maos: { m: K, e: X, pelo: [F1, F2] }, pernas: { m: XD, larga: true, aneis: [G, 1] }, pes: { m: R, alta: true, boca: F2, bico: 0.055, aneis: [G, 1] },
  });
}
// ------------------------------------------------------------------ 32 · Vigia: canta as horas da torre pra cidade dormir sossegada
{
  const M = "#2c3f70", ML = "#4a62a0", D = "#18233f", G = "#e0b23e", X = "#fff0a0", K = "#3a2c28", P0 = "#dfe6f0";
  brilha({ m: G, d: G, l: ML, g: G, p: M, pd: D, k: K, kd: K, x: X });
  const estrela = (l: Ctx["trim"], at: V3, r: number, q = X) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; l.push(cone(at, mais(at, Math.sin(a) * r, Math.cos(a) * r), r * 0.34, r * 0.06, q, 0.001)); } };
  traje("vigia", "d", {
    esc: FRANJA,
    cab: (c) => { copa(c, M, [[0, 0.2, -0.012, 0.13], [0, 0.3, -0.016, 0.095], [0.03, 0.4, -0.05, 0.05], [0.09, 0.44, -0.12, 0.03], [0.14, 0.36, -0.17, 0.016]], 0.02); c.hat.push(fita(c, 0.22, 0.136, 0.017, G), ell(H(0.148, 0.31, -0.175), [0.028, 0.036, 0.028], X, 0.002), ell(H(0.146, 0.346, -0.174), [0.021, 0.01, 0.021], G, 0.002)); for (const [x, y, z, r] of [[0.0, 0.285, 0.092, 0.027], [-0.075, 0.29, 0.06, 0.018], [0.07, 0.268, 0.082, 0.018]]) estrela(c.hat, H(x, y, z), r); }, sob: { shirt: P0 },
    peito: (c) => { gibao(c, M, D, G, G, 0.24, 6); bufa(c, M, ML, G); for (const [b, x, y, r] of [["chest2", -0.09, 0.04, 0.019], ["chest", 0.09, 0.05, 0.023], ["chest", -0.085, -0.01, 0.016], ["spine2", 0.07, 0.01, 0.016]] as const) estrela(c.trim, onTorso(c, b, x, y, 1, 0.003), r); meiaCapa(c, D, G, G, 0.54); cinto(c, K, G, 0.143, null); lampiao(c, G, X); },
    ombros: (c) => { asinha(c, M, G, 7); estrela(c.pad, P("padL", 0.05, 0.026, 0.05), 0.026); c.pad.push(ell(P("padL", 0.0, 0.032, 0), [0.03, 0.012, 0.03], G, 0.002)); },
    maos: { m: K, e: G, mao: K, boca: 0.066 }, pernas: { m: D, aneis: [ML, 2] }, pes: { m: K, alta: true, boca: M, fivela: G },
  });
}
// ------------------------------------------------------------------ 35 · Caçada: a trompa que abre a caça e a modinha que fecha
{
  const M = "#355a3e", D = "#1f3626", K = "#6a4026", KD = "#38200f", G = "#c9a35a", R = "#a42e2a", RAP = "#c8662e", RL = "#f0e0c8";
  traje("cacada", "d", {
    esc: FRANJA,
    cab: (c) => { cadeia(c.hat, [[H(0, 0.22, 0.06), 0.1], [H(0, 0.27, -0.04), 0.098], [H(0, 0.25, -0.12), 0.05]], M, 0.03); c.hat.push(carve(ell(H(0, 0.12, -0.01), [0.117, 0.09, 0.125], M), 0.006), ell(H(0, 0.2, 0.06), [0.137, 0.014, 0.19], D, 0.01), fita(c, 0.215, 0.133, 0.0125, R), cone(H(0, 0.2, 0.16), H(0, 0.188, 0.27), 0.05, 0.012, M, 0.03, { sz: 0.4 })); cadeia(c.hat, [[H(-0.1, 0.22, -0.06), 0.022], [H(-0.15, 0.24, -0.16), 0.042], [H(-0.17, 0.16, -0.27), 0.052], [H(-0.16, 0.03, -0.31), 0.042], [H(-0.15, -0.06, -0.29), 0.012]], [RAP, RAP, RAP, RL], 0.01); pena(c.hat, H(0.12, 0.215, 0.02), H(0.16, 0.42, -0.1), 0.026, "#8a6a4a", RL); }, sob: { shirt: "#cfc3a0" },
    peito: (c) => { gibao(c, M, D, G, G, 0.22, 6); bufa(c, "#cfc3a0", M, K); c.torso.push(ell(P("chest2", 0, 0.06, 0.004), [0.178, 0.05, 0.15], K, 0.006)); cinto(c, KD, G, 0.143, K); /* trompa a tiracolo */ cadeia(c.trim, [[onTorso(c, "spine2", -0.07, 0.06, 1, 0.012), 0.012], [onTorso(c, "spine2", -0.02, 0.0, 1, 0.024), 0.018], [onTorso(c, "spine2", 0.05, 0.0, 1, 0.028), 0.026], [onTorso(c, "spine2", 0.095, 0.06, 1, 0.03), 0.038]], "#caa45c", 0.004); for (const [b, x, y, r] of [["spine2", -0.02, 0.0, 0.022], ["spine2", 0.05, 0.0, 0.031]] as const) c.trim.push(ell(onTorso(c, b, x, y, 1, 0.026), [r, r, r * 0.9], G, 0.001)); for (const s of PAR) c.trim.push(cone(onTorso(c, "chest2", s * 0.1, 0.09, 1, 0.006), onTorso(c, "spine2", s > 0 ? 0.095 : -0.07, 0.07, 1, 0.01), 0.0075, 0.0075, KD, 0.001)); },
    ombros: (c) => { asinha(c, K, M, 7); golpePele(c, RAP, RL); },
    maos: { m: K, e: G, aneis: [M, 1], mao: KD }, pernas: { m: D, joelho: K, aneis: [G, 1] }, pes: { m: KD, alta: true, boca: RAP, pelo: [RAP, RL], fivela: G },
  });
}
// ------------------------------------------------------------------ 38 · Desertor: tocava o tambor da marcha, e um dia parou de tocar
{
  const V = "#8a2a36", VD = "#481821", M = "#33302f", G = "#b8974c", A = "#7d7f86", L = "#d8ccb4", K = "#3a2a24";
  brilha({ m: A, d: A, l: A, g: G, p: V, pd: VD, k: K, kd: K, x: G });
  traje("desertor", "d", {
    esc: FRANJA,
    cab: (c) => { /* bicorne de través, com o topete rasgado */ for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, h = 0.16 * Math.sqrt(1 - u * u * 0.75); for (const s of PAR) c.hat.push(cone(H(u * 0.21, 0.2 - Math.abs(u) * 0.012, s * 0.07 * (1 - Math.abs(u) * 0.8) - 0.012), H(u * 0.2, 0.2 + h + (i === 2 ? -0.05 : 0), s * 0.03 - 0.012), 0.036, 0.024, M, 0.014)); } c.hat.push(calotaDe(M), carve(ell(H(0, 0.12, -0.01), [0.117, 0.09, 0.125], M), 0.006)); for (let i = 0; i < 8; i++) { const u = (i - 3.5) / 4, h = 0.16 * Math.sqrt(1 - u * u * 0.75); c.hat.push(ell(H(u * 0.2, 0.216 + h, 0.012), [0.029, 0.0105, 0.03], G, 0.002)); } c.hat.push(ell(H(0.09, 0.28, 0.062), [0.034, 0.034, 0.012], V, 0.002), ell(H(0.09, 0.28, 0.071), [0.02, 0.02, 0.01], L, 0.001), ell(H(0.09, 0.28, 0.079), [0.009, 0.009, 0.008], V, 0)); cadeia(c.hat, [[H(0.09, 0.31, 0.04), 0.014], [H(0.1, 0.42, 0.03), 0.03], [H(0.115, 0.5, 0.0), 0.026], [H(0.13, 0.51, -0.05), 0.008]], [V, V, VD], 0.006); }, sob: { shirt: L },
    peito: (c) => { vest(c, V); for (let i = 0; i < 4; i++) { const b = i < 2 ? "chest" : "spine2", y = (i < 2 ? 0.08 : 0.07) - (i % 2) * 0.06; for (const s of PAR) c.trim.push(cone(onTorso(c, b, 0.004 * s, y, 1, 0.004), onTorso(c, b, s * (0.088 - i * 0.01), y + 0.008, 1, 0.004), 0.0085, 0.0085, G, 0.001), ell(onTorso(c, b, s * (0.09 - i * 0.01), y + 0.008, 1, 0.005), [0.0125, 0.0125, 0.009], G, 0.001)); } c.torso.push(ell(P("neck", 0, -0.045, 0), [0.115, 0.036, 0.105], M, 0.008), paint(ell(P("neck", 0, -0.022, 0), [0.3, 0.006, 0.3], G))); bufa(c, V, M, G, 0.95); saiote(c, V, G, 0.34, 0.143, 2, 0.12, [[0.5, Math.PI * 2 - 0.5]]); cinto(c, L, G, 0.143, null); c.trim.push(cone(onTorso(c, "chest2", -0.12, 0.08, 1, 0.006), onTorso(c, "spine", 0.1, 0.02, 1, 0.008), 0.016, 0.016, L, 0.002, { sz: 0.5 })); /* as baquetas que sobraram */ for (const s of PAR) c.trim.push(cone(P("hips", 0.15 + s * 0.016, 0.05, 0.07), P("hips", 0.17 + s * 0.03, -0.17, 0.1), 0.0085, 0.0075, "#c99a62", 0.001), ell(P("hips", 0.15 + s * 0.016, 0.07, 0.068), [0.015, 0.018, 0.015], "#c99a62", 0.001)); },
    ombros: (c) => { c.pad.push(ell(P("padL", 0.01, 0.012, 0), [0.076, 0.022, 0.08], G, 0.006), paint(ell(P("padL", 0.01, 0.03, 0), [0.045, 0.02, 0.05], V))); franja(c, [G, shade(G, 0.75)], 11, 0.06, -0.006); },
    maos: { m: L, e: G, mao: L, boca: 0.066 }, pernas: { m: M, tiras: L, aneis: [V, 1] }, pes: { m: K, alta: true, boca: V, ponta: A },
  });
}
// ================================================================== feitos à mão
{
  const M = "#96603a", D = "#573420", P0 = "#e6d8b8", X = "#c25a34", R = "#5f7a86", GIZ = "#f4eedd", PAU = "#c99a62";
  const ponto = (c: Ctx, b: string, x: number, y: number) => { for (const s of PAR) c.trim.push(cone(onTorso(c, b, x - 0.012 * s, y - 0.012, 1, 0.002), onTorso(c, b, x + 0.012 * s, y + 0.012, 1, 0.002), 0.0045, 0.0045, GIZ, 0.001)); };
  traje("aprendiz", "d", {
    esc: FRANJA,
    cab: (c) => { boina(c, P0, X, -1, 0.96); for (let i = 0; i < 6; i++) { const a = -0.9 + i * 0.36; c.hat.push(paint(box(H(-0.02 + Math.sin(a) * 0.12, 0.3, -0.02 + Math.cos(a) * 0.12), [0.0045, 0.03, 0.016], X, 0.001, [0, a, 0]))); } c.hat.push(cone(H(0.13, 0.19, 0.06), H(0.14, 0.24, -0.12), 0.0085, 0.0075, PAU, 0.001), cone(H(0.13, 0.19, 0.06), H(0.128, 0.176, 0.105), 0.0085, 0.002, D, 0.001)); /* lápis atrás da orelha */ }, sob: { shirt: P0 },
    peito: (c) => { vest(c, M); c.torso.push(paint(box(P("chest", 0.065, 0.02, 0.14), [0.036, 0.042, 0.1], R, 0.001))); for (const y of [0.06, 0.0, -0.05]) ponto(c, "chest", -0.05, y); ponto(c, "chest", 0.105, 0.02), ponto(c, "chest", 0.027, 0.02); bufa(c, P0, M, D, 0.98); saiote(c, M, GIZ, 0.17, 0.142, 6, 0.1); lenco(c, X, shade(X, 0.7), 0); cinto(c, D, PAU, 0.141, null); bolsas(c, D, shade(D, 0.7), [0.72]); /* fita de medir no pescoço */ for (const s of PAR) cadeia(c.trim, [[onTorso(c, "chest2", s * 0.075, 0.1, 1, 0.006), 0.0115], [onTorso(c, "chest", s * 0.085, 0.03, 1, 0.006), 0.0115], [onTorso(c, "spine2", s * 0.08, s > 0 ? 0.05 : 0.0, 1, 0.008), 0.0115]], "#e8c84a", 0.001); },
    ombros: (c) => { c.pad.push(ell(P("padL", 0, -0.014, 0), [0.086, 0.052, 0.09], M, 0.014), carve(ell(P("padL", 0.014, -0.07, 0), [0.076, 0.045, 0.082], M), 0.006)); for (let i = 0; i < 6; i++) { const t = i * 0.6; c.pad.push(paint(ell(P("padL", 0.01 + Math.sin(t) * 0.08, 0.0, Math.cos(t) * 0.085), [0.0055, 0.022, 0.014], GIZ))); } },
    maos: { m: D, curta: true, tiras: GIZ }, pernas: { m: R, joelho: M, tiras: GIZ }, pes: { m: M, alta: true, boca: P0, aneis: [D, 1] },
  });
}
{
  const M = "#d9a02e", K = "#34343c", KD = "#1e1e24", G = "#d08048", X = "#f2ead8", A = "#6c7078";
  traje("oficial", "d", {
    esc: FRANJA,
    cab: (c) => { chapelao(c, K, M, 0.215, -1, 0.09); c.hat.push(fita(c, 0.306, 0.113, 0.0125, G)); pluma(c, 0.11, M, X, 0.95); fivela(c, 0.118, 0.226, 0.07, G, X, 0.027); }, sob: { shirt: X },
    peito: (c) => { gibao(c, K, KD, M, G, 0.2, 7); bufa(c, M, K, G); for (const s of PAR) c.torso.push(paint(cone(P("chest2", s * 0.15, 0.06, 0.1), P("spine2", s * 0.06, 0.03, 0.16), 0.016, 0.016, M, 0))); meiaCapa(c, M, KD, G, 0.42); cinto(c, "#5c3d2c", G, 0.142, null); bolsas(c, "#5c3d2c", "#33211a", [-0.75]); },
    ombros: (c) => { asinha(c, K, M, 9); c.pad.push(ring(P("padL", 0.004, 0.02, 0), 0.044, 0.0075, G, 0.002)); },
    maos: { m: K, e: M, aneis: [G, 1], mao: "#5c3d2c" }, pernas: { m: KD, coxa: K, aneis: [M, 1] }, pes: { m: "#5c3d2c", alta: true, boca: M, fivela: G, ponta: A },
  });
}
{
  const M = "#2b2834", D = "#17151d", G = "#e2b344", X = "#c0342e", B = "#f6f1e6", B2 = "#ded5c4", R = "#4a3040";
  brilha({ m: G, d: G, l: G, g: G, p: M, pd: D, k: R, kd: D, x: X });
  traje("mestre", "d", {
    esc: FRANJA,
    cab: (c) => { boina(c, X, G, 1, 1.14); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.hat.push(ell(H(Math.sin(a) * 0.134, 0.214, -0.012 + Math.cos(a) * 0.14), [0.024, 0.02, 0.024], i % 2 ? B : B2, 0.005)); } fivela(c, -0.095, 0.222, 0.108, G, X, 0.029); pluma(c, -0.115, B, G, 0.98); }, sob: { shirt: B },
    peito: (c) => { gibao(c, M, D, G, G, 0.22, 8); bufa(c, X, M, G, 1.06); golaPele(c, B, B2, 0.075, 13, 0.55); for (const s of PAR) for (let i = 0; i < 3; i++) c.trim.push(cone(onTorso(c, "chest", s * 0.03, 0.08 - i * 0.05, 1, 0.003), onTorso(c, "chest", s * 0.105, 0.1 - i * 0.05, 1, 0.003), 0.006, 0.006, G, 0.001)); meiaCapa(c, M, X, G, 0.52, true); cinto(c, R, G, 0.143, D); },
    ombros: (c) => { asinha(c, X, G, 8); c.pad.push(ell(P("padL", 0.002, 0.032, 0), [0.034, 0.014, 0.034], M, 0.003), ell(P("padL", 0.002, 0.045, 0), [0.014, 0.01, 0.014], G, 0.001)); },
    maos: { m: M, e: G, mao: X, boca: 0.07, pelo: [B, B2] }, pernas: { m: D, coxa: X, aneis: [G, 2] }, pes: { m: R, alta: true, boca: X, fivela: G, bico: 0.04 },
  });
}
{
  const M = "#f3efe4", P1 = "#2c5fb0", PD = "#1b3c78", G = "#e4b548", X = "#6fa4e0";
  brilha({ m: G, d: G, l: X, g: G, p: P1, pd: PD, k: M, kd: M, x: X });
  traje("obraprima", "d", {
    esc: FRANJA,
    cab: (c) => { chapelao(c, P1, G, 0.248, 1, 0.105); for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; if (Math.abs(Math.sin(a) - 1) > 0.25) c.hat.push(ell(H(Math.sin(a) * 0.244, 0.19, Math.cos(a) * 0.248), [0.014, 0.009, 0.014], G, 0.001)); } pluma(c, -0.12, M, X, 1.2); pluma(c, -0.08, X, P1, 0.95, 0.25); c.hat.push(ell(H(-0.118, 0.23, 0.076), [0.034, 0.034, 0.016], G, 0.002), ell(H(-0.12, 0.23, 0.09), [0.018, 0.022, 0.012], "#bfe0ff", 0)); }, sob: { shirt: M },
    peito: (c) => { gibao(c, M, P1, G, G, 0.22, 9); bufa(c, P1, M, G, 1.08); rufo(c, M, X); for (const s of PAR) { cadeia(c.trim, [[onTorso(c, "chest", s * 0.035, -0.02, 1, 0.003), 0.007], [onTorso(c, "chest", s * 0.09, 0.0, 1, 0.003), 0.007], [onTorso(c, "chest", s * 0.1, 0.06, 1, 0.003), 0.007], [onTorso(c, "chest", s * 0.06, 0.08, 1, 0.003), 0.007], [onTorso(c, "chest", s * 0.055, 0.045, 1, 0.003), 0.007]], P1, 0.002); c.trim.push(ell(onTorso(c, "chest", s * 0.055, 0.045, 1, 0.004), [0.0125, 0.0125, 0.008], G, 0.001)); } meiaCapa(c, P1, G, G, 0.56, true); cinto(c, PD, G, 0.144, P1); guizos(c, G, [-0.1, 0.1].map((x) => P("hips", x, -0.03, 0.13))); },
    ombros: (c) => { asinha(c, M, P1, 9); c.pad.push(ell(P("padL", 0.0, 0.03, 0), [0.036, 0.014, 0.036], G, 0.003), ell(P("padL", 0.0, 0.044, 0), [0.017, 0.012, 0.017], X, 0.001)); for (const z of [-0.05, 0.05]) c.pad.push(ell(P("padL", 0.02, 0.016, z), [0.012, 0.009, 0.012], G, 0.001)); },
    maos: { m: M, e: G, mao: M, boca: 0.074, dorso: P1 }, pernas: { m: M, coxa: P1, aneis: [G, 1] }, pes: { m: P1, alta: true, boca: M, fivela: G, bico: 0.05, e: G },
  });
}
// ajudas usadas acima (declaradas como função pra subir)
function pena0(a: V3, b: V3) { return cone(a, b, 0.012, 0.003, "#e8e2d0", 0.004, { sz: 0.45 }); }
function calotaDe(m: string) { return ell(H(0, 0.215, -0.014), [0.128, 0.075, 0.138], m, 0.02); }
function golpePele(c: Ctx, a: string, b: string) { for (let i = 0; i < 9; i++) { const t = -0.3 + (i / 8) * (Math.PI + 0.6); c.pad.push(cone(P("padL", 0.004 + Math.sin(t) * 0.03, 0.03, Math.cos(t) * 0.035), P("padL", 0.012 + Math.sin(t) * 0.085, 0.012, Math.cos(t) * 0.09), 0.026, 0.006, i % 2 ? b : a, 0.005)); } }

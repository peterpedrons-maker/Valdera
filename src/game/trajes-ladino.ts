import type { Ctx } from "./gear";
import { FRANJA, FRENTE, H, PAR, TAPA, aba, bolsas, box, brilha, cadeia, calota, capuz, carve, chaves, cone, copa, corda, corrente, correnteNo, crina, ell, faixa, golaPele, lampiao, lenco, manga, mascara, onTorso, paint, pelo, pena, porCima, ring, saiote, shade, tachas, vest, xadrez, type V3 } from "./oficina";
import type { Prim } from "./sculpt";
import { P } from "./rig";
import { traje } from "./trajes";

// Roupas do LADINO: o mesmo couro da Caçadora e do Bardo, no corte de quem não quer ser ouvido. Jaqueta curta fechada de lado, faixa larga na
// cintura com as pontas soltas, bainhas de faca onde a mão alcança e o rosto sempre meio coberto. Cada uma conta de onde ele fugiu.
const NEG = "#1d1b20", OSSO = "#eadfc6", ACO = "#c4ccd6";
const mais = (p: V3, x: number, y: number, z = 0): V3 => [p[0] + x, p[1] + y, p[2] + z];

// jaqueta: a aba atravessa o peito do ombro direito ao quadril esquerdo e fecha com fivelas
function jaqueta(c: Ctx, m: string, d: string, aba0: string, met: string, n = 3) {
  vest(c, m);
  c.torso.push(paint(box(P("chest", -0.11, -0.02, 0.16), [0.12, 0.34, 0.13], aba0, 0.001, [0, 0, 0.36])), paint(cone(P("chest2", -0.09, 0.13, 0.13), P("spine", 0.095, -0.03, 0.15), 0.0085, 0.0085, d, 0)));
  const pts: [string, number, number][] = [["chest2", -0.03, 0.02], ["chest", 0.015, 0.03], ["spine2", 0.05, 0.04], ["spine", 0.078, 0.04]];
  for (const [b, x, y] of pts.slice(0, n)) c.trim.push(cone(onTorso(c, b, x - 0.045, y - 0.012, 1, 0.003), onTorso(c, b, x + 0.04, y + 0.012, 1, 0.003), 0.0085, 0.0085, d, 0.002), box(onTorso(c, b, x + 0.012, y + 0.003, 1, 0.009), [0.014, 0.0125, 0.0055], met, 0.003, [0, 0, 0.28]));
}
// faixa enrolada na cintura, com nó de um lado e duas pontas
function faixaLarga(c: Ctx, a: string, b: string, lado = 1, len = 0.26, met?: string) {
  c.trim.push(ell(P("spine", 0, -0.012, 0.008), [0.156, 0.056, 0.142], a, 0.008));
  for (const y of [-0.034, -0.008, 0.018]) c.trim.push(paint(ell(P("spine", 0, y, 0), [0.3, 0.0055, 0.3], b)));
  c.trim.push(ell(P("hips", lado * 0.088, 0.056, 0.138), [0.034, 0.031, 0.024], a, 0.006));
  for (const [x, l, col] of [[0.102, len, a], [0.066, len * 0.72, b]] as const) cadeia(c.trim, [[P("hips", lado * x * 0.92, 0.04, 0.136), 0.017], [P("hips", lado * x * 1.15, 0.04 - l * 0.5, 0.17), 0.026], [P("hips", lado * x * 1.25, 0.04 - l, 0.176), 0.023]], col, 0.005);
  if (met) c.trim.push(ell(P("hips", lado * 0.088, 0.056, 0.162), [0.015, 0.015, 0.008], met, 0.001));
}
// uma faca na bainha: a é o cabo, b a ponta
function faca(l: Prim[], a: V3, b: V3, couro: string, met: string, cabo = "#4a3428", k = 1) {
  const m = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  l.push(cone(m(0), m(0.36), 0.0095 * k, 0.0105 * k, cabo, 0.002), ell(m(0), [0.013 * k, 0.013 * k, 0.013 * k], met, 0.001), ell(m(0.4), [0.022 * k, 0.0095 * k, 0.016 * k], met, 0.002), cone(m(0.42), m(1), 0.0175 * k, 0.0085 * k, couro, 0.003, { sz: 0.7 }));
}
// fileira de facas de arremesso na tira do peito
function bandoleira(c: Ctx, couro: string, met: string, n = 4, s = 1) {
  const at = (t: number): V3 => (t < 0.5 ? onTorso(c, "chest2", s * (0.115 - t * 0.17), 0.085 - t * 0.16, 1, 0.009) : onTorso(c, "chest", s * (0.03 - (t - 0.5) * 0.24), 0.06 - (t - 0.5) * 0.15, 1, 0.009));
  for (let i = 0; i < 8; i++) c.trim.push(cone(at(i / 8), at((i + 1) / 8), 0.0145, 0.0145, couro, 0.003, { sz: 0.6 }));
  for (let i = 0; i < n; i++) { const q = at(0.16 + (i / n) * 0.8); faca(c.trim, mais(q, 0.012 * s, 0.042, 0.012), mais(q, -0.01 * s, -0.052, 0.012), shade(couro, 0.75), met, NEG, 0.74); }
}
const coxa = (c: Ctx, couro: string, met: string) => { c.trim.push(cone(P("hips", -0.15, 0.03, 0.06), P("hips", -0.175, -0.06, 0.07), 0.013, 0.013, couro, 0.002)); faca(c.trim, P("hips", -0.182, -0.005, 0.085), P("hips", -0.2, -0.2, 0.05), shade(couro, 0.8), met, NEG, 1.25); };
// ombro de pano: dobras curtas, uma por cima da outra
const dobras = (c: Ctx, cols: string[], B = 1) => { cols.forEach((q, i) => c.pad.push(ell(P("padL", 0.004 + i * 0.01, -0.012 - i * 0.026, 0), [(0.082 + i * 0.008) * B, 0.05 - i * 0.004, (0.087 + i * 0.008) * B], q, 0.004))); c.pad.push(carve(ell(P("padL", 0.02, -0.075 - cols.length * 0.018, 0), [0.082 * B, 0.05, 0.09 * B], cols[cols.length - 1]), 0.006)); };
const casca = (c: Ctx, m: string, B = 1) => c.pad.push(ell(P("padL", 0.004, -0.012, 0), [0.086 * B, 0.053, 0.09 * B], m, 0.012), carve(ell(P("padL", 0.018, -0.07, 0), [0.075 * B, 0.046, 0.082 * B], m), 0.006));
// cachecol: voltas no pescoço e uma ponta comprida voando nas costas
function cachecol(c: Ctx, a: string, b: string, len = 0.42, lado = 1) {
  c.collar.push(ell(P("neck", 0, -0.028, 0.006), [0.124, 0.036, 0.118], a, 0.012), ell(P("neck", 0, 0.012, 0.004), [0.112, 0.03, 0.108], b, 0.006), ell(P("neck", 0, 0.044, 0.006), [0.103, 0.024, 0.104], a, 0.006));
  const p = (x: number, y: number, z: number): V3 => P("chest2", lado * x, 0.12 - y * len, -0.13 - z);
  cadeia(c.trim, [[p(0.03, -0.1, -0.02), 0.03], [p(0.07, 0.22, 0.05), 0.044], [p(0.05, 0.6, 0.1), 0.05], [p(0.1, 1, 0.16), 0.036]], [a, a, b], 0.012);
  cadeia(c.trim, [[p(-0.01, -0.08, -0.01), 0.026], [p(0.0, 0.3, 0.04), 0.036], [p(-0.04, 0.72, 0.08), 0.03]], b, 0.01);
}
const cadeiaDe = (pts: [V3, number][], col: string): Prim => cone(pts[0][0], pts[1][0], pts[0][1], pts[1][1], col, 0.02);
const olhos = (c: Ctx, col: string, x = 0.043, y = 0.112) => { for (const s of PAR) c.hat.push(paint(ell(H(s * x, y, 0.13), [0.02, 0.0085, 0.05], col))); };

// ------------------------------------------------------------------ 1 · saiu de casa sem avisar: touca puxada e uma camisa grande demais
{
  const M = "#6a5a48", D = "#3f342a", R = "#8a3f34", L = "#c8b898";
  traje("couro1", "a", {
    esc: { hair: true, tail: true, locks: true, fringe: true },
    cab: (c) => { calota(c, M, 0.168, 1.04, 1.02); c.hat.push(ring(H(0, 0.184, -0.012), 0.122, 0.02, D, 0.004, { sz: 1.1 }), paint(box(H(0.07, 0.27, 0.06), [0.026, 0.026, 0.06], R, 0.001, [0, 0, 0.3]))); for (const s of PAR) c.hat.push(paint(cone(H(0.07 + s * 0.02, 0.29, 0.1), H(0.07 + s * 0.034, 0.28, 0.1), 0.004, 0.004, OSSO, 0))); }, sob: { shirt: L },
    peito: (c) => { vest(c, M); manga(c, L, D, 1.05); c.torso.push(paint(box(P("chest", 0.02, -0.02, 0.16), [0.007, 0.36, 0.13], D, 0.001, [0, 0, 0.18])), paint(box(P("spine2", -0.07, 0.03, 0.14), [0.03, 0.03, 0.1], R, 0.001, [0, 0, 0.2]))); lenco(c, R, shade(R, 0.7), 0); faixaLarga(c, D, "#2c241d", 1, 0.16); faca(c.trim, P("hips", -0.1, 0.075, 0.135), P("hips", -0.17, -0.06, 0.12), D, "#8a7f72"); },
    ombros: (c) => { casca(c, M); c.pad.push(paint(ell(P("padL", 0.02, 0.0, 0.02), [0.026, 0.05, 0.03], R)), paint(ell(P("padL", 0.0, -0.036, 0), [0.17, 0.006, 0.17], D))); },
    maos: { m: D, tiras: L }, pernas: { m: "#4f4a44", aneis: [D, 1] }, pes: { m: D, aneis: [L, 1] },
  });
}
// ------------------------------------------------------------------ 10 · couro batido: capuz curto e lenço no rosto, o de telhado
{
  const M = "#5a4638", D = "#33271f", X = "#3a5a68", XD = "#24394a", G = "#b88a4a";
  traje("couro10", "a", {
    esc: FRENTE,
    cab: (c) => { capuz(c, X, XD, { larg: 0.96 }); mascara(c, XD); c.hat.push(paint(ell(H(0, 0.03, 0.05), [0.2, 0.0055, 0.2], X))); }, sob: { shirt: "#8a8478" },
    peito: (c) => { jaqueta(c, M, D, shade(M, 1.14), G); manga(c, "#8a8478", D); faixaLarga(c, X, XD, 1, 0.24); bandoleira(c, D, ACO, 3); },
    ombros: (c) => dobras(c, [X, XD]),
    maos: { m: D, tiras: "#a89f8c" }, pernas: { m: "#3f3a38", joelho: D, aneis: [X, 1] }, pes: { m: D, alta: true, boca: M, fivela: G },
  });
}
// ------------------------------------------------------------------ 20 · couro reforçado: capuz de bico, meia-capa de gomos, faca na coxa
{
  const M = "#2e2a38", ML = "#4a4458", D = "#17151e", V = "#8a2438", VD = "#4e1220", G = "#c8a050";
  brilha({ m: ACO, d: "#7d8592", l: ACO, g: G, p: V, pd: VD, k: M, kd: D, x: G });
  traje("couro20", "a", {
    esc: TAPA,
    cab: (c) => { capuz(c, M, D, { bico: 0.055, cauda: 0.12 }); mascara(c, V); for (const y of [0.052, 0.024, -0.004]) c.hat.push(paint(ell(H(0, y, 0.05), [0.2, 0.0045, 0.2], VD))); }, sob: { shirt: D },
    peito: (c) => { jaqueta(c, M, D, ML, G, 4); manga(c, ML, V); saiote(c, M, V, 0.2, 0.142, 3, 0.1, [[-0.3, 0.9]]); faixaLarga(c, V, VD, -1, 0.3, G); coxa(c, D, ACO); tachas(c, G, [["chest2", 0.06]], [0.06, 0.1], 0.009); },
    ombros: (c) => { for (let i = 2; i >= 0; i--) c.pad.push(ell(P("padL", 0.006 + i * 0.026, 0.0 - i * 0.034, 0), [0.092 - i * 0.006, 0.05, 0.096 - i * 0.006], i % 2 ? ML : M, 0.003)); c.pad.push(carve(ell(P("padL", 0.034, -0.12, 0), [0.08, 0.05, 0.09], M), 0.006), ell(P("padL", 0.012, 0.042, 0), [0.02, 0.012, 0.02], G, 0.002)); },
    maos: { m: M, tiras: V, mao: D }, pernas: { m: D, coxa: M, aneis: [V, 2] }, pes: { m: D, alta: true, boca: V, aneis: [ML, 2] },
  });
}
// ------------------------------------------------------------------ 30 · couro fervido: rosto de madeira pintada, corpete de lâminas de couro
{
  const M = "#7a3a24", ML = "#a8583a", D = "#3a1a12", X = "#efe4cc", T = "#2a5a54", TD = "#17383a", G = "#d8a850";
  traje("couro30", "a", {
    esc: FRENTE,
    cab: (c) => { capuz(c, T, TD, { larg: 1.02, gola: false }); c.hat.push(ell(H(0, 0.09, 0.062), [0.089, 0.108, 0.082], X, 0.008), carve(ell(H(0, 0.09, 0.02), [0.088, 0.112, 0.084], X), 0.004), paint(ell(H(0, 0.09, 0.125), [0.093, 0.112, 0.06], X))); for (const s of PAR) c.hat.push(paint(ell(H(s * 0.036, 0.114, 0.14), [0.0225, 0.0085, 0.05], NEG)), paint(cone(H(s * 0.036, 0.09, 0.15), H(s * 0.052, 0.03, 0.14), 0.0085, 0.003, "#b03028", 0)), paint(cone(H(s * 0.014, 0.142, 0.15), H(s * 0.062, 0.156, 0.13), 0.005, 0.003, NEG, 0))); c.hat.push(paint(ell(H(0, 0.042, 0.15), [0.02, 0.0045, 0.05], NEG))); }, sob: { shirt: TD },
    peito: (c) => { vest(c, D); for (const [i, [b, y]] of ([["chest2", 0.03], ["chest", 0.05], ["chest", -0.005], ["spine2", 0.03], ["spine", 0.05]] as [string, number][]).entries()) c.torso.push(ell(P(b, 0, y, 0.013), [0.196 - i * 0.013, 0.036, 0.142 - i * 0.004], i % 2 ? ML : M, 0.002)); c.torso.push(carve(box(P("chest", 0.0, -0.02, 0.19), [0.004, 0.3, 0.05], D, 0.001, [0, 0, 0.14]), 0.002)); manga(c, T, G); cachecol(c, T, TD, 0.44); faixaLarga(c, T, TD, 1, 0.28, G); },
    ombros: (c) => { for (let i = 0; i < 5; i++) { const t = -0.2 + (i / 4) * (Math.PI + 0.4); c.pad.push(box(P("padL", 0.03 + Math.sin(t) * 0.055, -0.03, Math.cos(t) * 0.075), [0.03, 0.055, 0.012], i % 2 ? M : ML, 0.008, [0, t, 0], 0.003)); } c.pad.push(ell(P("padL", 0.0, 0.012, 0), [0.076, 0.032, 0.08], D, 0.004), ell(P("padL", 0.0, 0.042, 0), [0.022, 0.012, 0.022], G, 0.002)); },
    maos: { m: M, tiras: T, dorso: G }, pernas: { m: TD, joelho: M, aneis: [G, 1] }, pes: { m: D, ponta: M, alta: true, boca: T },
  });
}
// ------------------------------------------------------------------ 40 · couro de lagarto: capuz com a crista do bicho, gola levantada
{
  const M = "#1f3f38", L = "#3a7a5a", LL = "#68b080", D = "#0f211f", G = "#e0b84a", X = "#d8e84a", K = "#2a2630";
  brilha({ m: L, d: D, l: LL, g: G, p: M, pd: D, k: K, kd: K, x: X });
  const escama = (l: Prim[], f: (i: number, j: number) => V3, ni: number, nj: number, r: number) => { for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) l.push(ell(f(i, j), [r, r * 1.1, 0.0115], (i + j) % 3 ? L : LL, 0.001)); };
  traje("couro40", "a", {
    esc: TAPA,
    cab: (c) => { capuz(c, M, D, { bico: 0.03, larg: 1.02 }); crina(c, [L, G], 0.055, 0.02, -0.6, 1.9, 8); mascara(c, K); for (const s of PAR) { c.hat.push(ell(H(s * 0.082, 0.25, 0.078), [0.024, 0.018, 0.024], G, 0.003), ell(H(s * 0.086, 0.252, 0.094), [0.013, 0.011, 0.012], X, 0.001), paint(box(H(s * 0.086, 0.252, 0.11), [0.0025, 0.012, 0.012], NEG, 0))); } }, sob: { shirt: K },
    peito: (c) => { jaqueta(c, M, G, K, G, 4); escama(c.torso, (i, j) => onTorso(c, j < 3 ? "chest2" : "chest", 0.045 + i * 0.045 + (j % 2) * 0.02 - Math.max(0, j - 2) * 0.004, j < 3 ? 0.075 - j * 0.045 : 0.055 - (j - 3) * 0.045, 1, 0), 3, 5, 0.025); manga(c, K, G); for (const s of PAR) c.collar.push(box(P("neck", s * 0.098, 0.02, -0.02), [0.012, 0.062, 0.085], M, 0.01, [0, s * 0.3, s * -0.28], 0.004)); faixaLarga(c, K, G, -1, 0.3, X); bandoleira(c, K, G, 5, -1); coxa(c, K, G); },
    ombros: (c) => { casca(c, M, 1.08); for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { const t = -0.1 + (i / 5) * (Math.PI + 0.2) + j * 0.12; c.pad.push(cone(P("padL", 0.004 + Math.sin(t) * (0.045 + j * 0.03), 0.034 - j * 0.028, Math.cos(t) * (0.05 + j * 0.028)), P("padL", 0.012 + Math.sin(t) * (0.1 + j * 0.02), 0.012 - j * 0.05, Math.cos(t) * (0.104 + j * 0.014)), 0.024, 0.004, (i + j) % 2 ? L : LL, 0.004)); } },
    maos: { m: K, e: G, placa: L, mao: D, bico: G }, pernas: { m: D, coxa: M, joelho: L, aneis: [G, 1] }, pes: { m: K, alta: true, boca: L, ponta: M, aneis: [G, 2], bico: 0.03 },
  });
}
// ------------------------------------------------------------------ 12 · Lenhador: roubava lenha da própria serraria, de noite
{
  const R = "#8a3428", RD = "#3a1a17", M = "#4d6b34", K = "#7a5232", KD = "#46301f", MIOLO = "#d8b27a", F = "#5f8a3c";
  traje("lenhador", "a", {
    esc: FRENTE,
    cab: (c) => { capuz(c, M, shade(M, 0.6), { cauda: 0.06, larg: 1.02 }); /* folhas costuradas pra sumir no mato */ for (let i = 0; i < 13; i++) { const a = -2.0 + (i * 4.0) / 12, s = Math.sin(a), k = Math.cos(a); c.hat.push(cone(H(s * 0.118, 0.12 + k * 0.128, 0.05), H(s * 0.16, 0.1 + k * 0.165, 0.02 + (i % 2) * 0.05), 0.024, 0.004, i % 3 ? F : "#8aa84a", 0.004, { sz: 0.4 })); } mascara(c, RD); }, sob: { shirt: R },
    peito: (c) => { vest(c, R); xadrez(c, RD, MIOLO); manga(c, R, KD); porCima(c, () => c.torso.push(ell(P("chest", 0, 0.03, 0.01), [0.178, 0.08, 0.143], K, 0.003), ell(P("spine2", 0, 0.02, 0.01), [0.146, 0.06, 0.13], K, 0.02))); corda(c.trim, "chest", 0.03, 0.17, 0.011, MIOLO, 0.84, 0.012, 26); faixaLarga(c, M, shade(M, 0.7), 1, 0.2); faca(c.trim, P("hips", -0.13, 0.09, 0.12), P("hips", -0.19, -0.09, 0.09), KD, "#8b929c", MIOLO, 1.3); },
    ombros: (c) => { casca(c, K); for (let i = 0; i < 7; i++) { const t = -0.3 + (i / 6) * (Math.PI + 0.6); c.pad.push(cone(P("padL", 0.01 + Math.sin(t) * 0.04, 0.02, Math.cos(t) * 0.05), P("padL", 0.02 + Math.sin(t) * 0.112, -0.05 - (i % 2) * 0.02, Math.cos(t) * 0.118), 0.026, 0.005, i % 2 ? F : M, 0.004, { sz: 0.45 })); } },
    maos: { m: KD, tiras: MIOLO }, pernas: { m: "#54452f", joelho: K, tiras: KD }, pes: { m: KD, alta: true, boca: M, aneis: [MIOLO, 1] },
  });
}
// ------------------------------------------------------------------ 15 · Batedor: entrava na mina por onde só passa corvo
{
  const M = "#26282f", ML = "#454c60", D = "#15161b", O = "#d8902e", K = "#5f4028", G = "#c99a45", V = "#6a6440";
  traje("batedor", "a", {
    esc: TAPA,
    cab: (c) => { capuz(c, M, D, { larg: 0.98, gola: false }); /* bico de corvo de couro sobre o rosto */ cadeia(c.hat, [[H(0, 0.062, 0.11), 0.052], [H(0, 0.044, 0.19), 0.034], [H(0, 0.012, 0.25), 0.008]], O, 0.012); c.hat.push(ell(H(0, 0.09, 0.075), [0.09, 0.062, 0.072], K, 0.012), paint(ell(H(0, 0.1, 0.13), [0.12, 0.066, 0.07], K)), paint(ell(H(0, 0.04, 0.19), [0.05, 0.05, 0.085], O)), ring(H(0, 0.066, 0.12), 0.05, 0.006, G, 0.002)); for (const s of PAR) c.hat.push(ring(H(s * 0.042, 0.122, 0.147), 0.024, 0.0075, G, 0.002, { sz: 1 }), paint(ell(H(s * 0.042, 0.122, 0.15), [0.02, 0.02, 0.04], "#ffcf6a"))); for (const [x, y] of [[-0.05, 0.36], [0, 0.4], [0.05, 0.36]]) pena(c.hat, H(x * 0.5, 0.3, -0.04), H(x, y, -0.12), 0.022, M, ML); }, sob: { shirt: V },
    peito: (c) => { jaqueta(c, V, D, K, G); manga(c, V, M); for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + j * 0.35; pena(c.collar, P("chest2", Math.sin(a) * 0.1, 0.13 - j * 0.02, Math.cos(a) * 0.08), P("chest2", Math.sin(a) * (0.2 + j * 0.015), 0.055 - j * 0.05, Math.cos(a) * 0.16), 0.031, (i + j) % 2 ? M : ML, D); } faixaLarga(c, M, D, 1, 0.24, O); bolsas(c, K, D, [-0.8]); },
    ombros: (c) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const t = -0.1 + (i / 4) * (Math.PI + 0.2) + (j % 2) * 0.25; pena(c.pad, P("padL", 0.0, 0.034 - j * 0.03, Math.cos(t) * 0.03), P("padL", 0.03 + Math.sin(t) * (0.075 + j * 0.014), -0.02 - j * 0.045, Math.cos(t) * (0.11 + j * 0.008)), 0.032, (i + j) % 2 ? ML : M, D); } casca(c, D, 0.9); },
    maos: { m: M, tiras: K, bico: O }, pernas: { m: "#3a3826", joelho: K, aneis: [M, 2] }, pes: { m: D, alta: true, boca: ML, aneis: [O, 1] },
  });
}
// ------------------------------------------------------------------ 18 · Milícia: o uniforme é do depósito, e ninguém deu falta
{
  const V = "#3f7a4e", VD = "#1f3f2c", M = "#d9cfae", G = "#d0a848", A = "#98a4b2", K = "#4a3526";
  brilha({ m: A, d: "#5f6a78", l: ACO, g: G, p: V, pd: VD, k: K, kd: NEG, x: M });
  traje("milicia", "a", {
    esc: FRANJA,
    cab: (c) => { /* capacete da milícia usado de lado, com lenço amarrado por baixo */ calota(c, A, 0.196, 1.02, 0.94); c.hat.push(ell(H(0.012, 0.196, -0.012), [0.158, 0.0145, 0.168], A, 0.006), paint(cone(H(-0.05, 0.31, 0.06), H(-0.08, 0.22, 0.12), 0.006, 0.004, "#5f6a78", 0)), ring(H(0, 0.174, -0.012), 0.12, 0.017, V, 0.004, { sz: 1.1 })); mascara(c, V); cadeia(c.hat, [[H(0, 0.17, -0.14), 0.022], [H(0.03, 0.1, -0.19), 0.03], [H(0.04, 0.0, -0.21), 0.02]], V, 0.008); cadeia(c.hat, [[H(0, 0.17, -0.14), 0.018], [H(-0.03, 0.12, -0.19), 0.024], [H(-0.035, 0.05, -0.2), 0.014]], VD, 0.006); }, sob: { shirt: M },
    peito: (c) => { vest(c, M); c.torso.push(paint(box(P("chest", 0.25, 0, 0), [0.25, 0.5, 0.5], V, 0.001)), paint(box(P("chest", 0, 0, 0.16), [0.0065, 0.42, 0.13], G, 0.001))); /* o trigo do brasão, riscado com faca */ const at = onTorso(c, "chest", 0.075, 0.05, 1, 0.005); for (let i = 0; i < 4; i++) for (const s of PAR) c.trim.push(ell(mais(at, s * 0.013, -0.02 + i * 0.022, 0.002), [0.011, 0.014, 0.008], G, 0.001)); for (const s of PAR) c.trim.push(cone(mais(at, -0.034 * s, -0.036, 0.008), mais(at, 0.034 * s, 0.056, 0.008), 0.0055, 0.0055, "#a8322c", 0)); manga(c, M, V); faixaLarga(c, K, NEG, -1, 0.22, G); bandoleira(c, K, A, 4, 1); saiote(c, V, G, 0.2, 0.143, 2, 0.12, [[1.4, 3.6]]); },
    ombros: (c) => { c.pad.push(ell(P("padL", 0.012, 0.004, 0), [0.1, 0.048, 0.104], A, 0.008), carve(ell(P("padL", 0.02, -0.052, 0), [0.088, 0.044, 0.094], A), 0.005), paint(ell(P("padL", 0.0, 0.0, 0), [0.17, 0.0065, 0.17], G))); for (let i = 0; i < 4; i++) c.pad.push(ring(P("padL", 0.032, -0.036, -0.054 + i * 0.036), 0.018, 0.0055, "#5f6a78", 0.001)); },
    maos: { m: K, e: G, curta: true, tiras: V }, pernas: { m: VD, joelho: K, aneis: [G, 1] }, pes: { m: K, alta: true, boca: M, fivela: A },
  });
}
// ------------------------------------------------------------------ 22 · Caminhante: conhece quem dorme em cada pouso, e onde guarda a bolsa
{
  const M = "#b8a684", D = "#6f6048", X = "#5a4a86", XD = "#352a54", K = "#6f4f34", O = "#efe6d2", P0 = "#8a98a8";
  traje("caminhante", "a", {
    esc: TAPA,
    cab: (c) => { /* pano comprido enrolado na cabeça e no rosto */ c.hat.push(ell(H(0, 0.2, -0.014), [0.135, 0.125, 0.148], M, 0.02)); for (let i = 0; i < 4; i++) c.hat.push(ring(H(0, 0.178 + i * 0.03, -0.012), 0.128 - i * 0.008, 0.021, i % 2 ? D : M, 0.006, { sz: 1.1 })); c.hat.push(carve(ell(H(0, 0.112, 0.14), [0.084, 0.034, 0.1], M), 0.008), ell(H(0.02, 0.212, 0.13), [0.02, 0.024, 0.013], X, 0.002)); mascara(c, D); cadeia(c.hat, [[H(-0.1, 0.13, -0.05), 0.026], [H(-0.15, 0.02, -0.06), 0.034], [H(-0.15, -0.12, -0.05), 0.026]], M, 0.01); }, sob: { shirt: O },
    peito: (c) => { vest(c, O); c.torso.push(paint(box(P("chest", -0.19, -0.02, 0), [0.15, 0.42, 0.4], X, 0.001, [0, 0, 0.12]))); manga(c, O, X, 1.14); /* poncho de um ombro só: três panos, um por cima do outro */ for (const [i, q] of [XD, X, "#7a68ac"].entries()) { const k = 1 - i * 0.2; for (let j = 0; j < 9; j++) { const u = j / 8, x = -0.215 + u * 0.33 * k; c.trim.push(cone(P("chest2", -0.15 + u * 0.13, 0.108, 0.055 + Math.sin(u * 2.6) * 0.03), P("chest", x, 0.02 - (1 - Math.abs(u - 0.4)) * 0.12 * k, 0.118 + Math.sin(0.5 + u * 2.4) * 0.042 + i * 0.006), 0.026, 0.034, q, 0.02, { sz: 0.5 })); } } faixaLarga(c, D, "#4d4231", 1, 0.3); bolsas(c, K, shade(K, 0.6), [-0.9, -0.4, 1.4]); },
    ombros: (c) => { dobras(c, [M, X, XD], 0.96); for (let i = 0; i < 6; i++) { const t = i * 0.6; c.pad.push(cone(P("padL", 0.028 + Math.sin(t) * 0.09, -0.074, Math.cos(t) * 0.096), P("padL", 0.03 + Math.sin(t) * 0.098, -0.115, Math.cos(t) * 0.102), 0.0095, 0.012, O, 0.002)); } },
    maos: { m: K, tiras: M }, pernas: { m: D, larga: true, tiras: O }, pes: { m: K, aneis: [P0, 3] },
  });
}
// ------------------------------------------------------------------ 25 · Carcereiro: saiu pela porta da frente, com a chave do carcereiro
{
  const M = "#54505a", D = "#2c2a31", L = "#b8b4a8", F = "#b5652e", K = "#4a3628", A = "#8a8f9a";
  brilha({ m: A, d: "#565b66", l: ACO, g: F, p: M, pd: D, k: K, kd: D, x: A });
  traje("carcereiro", "a", {
    esc: TAPA,
    cab: (c) => { /* focinheira de ferro da cela, aberta na marra */ capuz(c, D, NEG, { larg: 0.97, gola: false }); for (const x of [-0.05, -0.017, 0.017, 0.05]) cadeia(c.hat, [[H(x, 0.075, 0.13 - Math.abs(x) * 0.4), 0.0075], [H(x, 0.03, 0.15 - Math.abs(x) * 0.4), 0.0075], [H(x * 0.9, -0.022, 0.13 - Math.abs(x) * 0.4), 0.0075]], A, 0.001); for (const [y, r] of [[0.078, 0.097], [-0.018, 0.09]]) c.hat.push(ring(H(0, y, 0.028), r, 0.0095, A, 0.002, { sz: 1.12 })); mascara(c, L); corrente(c.hat, [H(0.1, 0.06, 0.03), H(0.135, 0.0, 0.02), H(0.13, -0.08, 0.04)], 0.0125, A); }, sob: { shirt: L },
    peito: (c) => { vest(c, L); for (const [b, y] of [["chest2", 0.07], ["chest2", 0.012], ["chest", 0.045], ["chest", -0.015], ["spine2", 0.03], ["spine", 0.05]] as const) c.torso.push(paint(ell(P(b, 0, y), [0.32, 0.0135, 0.32], M))); manga(c, L, D); c.arm.push(faixa("upperArmL", -0.045, 0.012, M), faixa("upperArmL2", -0.01, 0.012, M)); porCima(c, () => { for (const s of PAR) c.torso.push(cone(P("chest2", s * 0.11, 0.11, 0.09), P("spine2", -s * 0.09, 0.0, 0.125), 0.021, 0.021, K, 0.003, { sz: 0.5 }), cone(P("chest2", s * 0.11, 0.11, -0.09), P("spine2", -s * 0.09, 0.0, -0.11), 0.021, 0.021, K, 0.003, { sz: 0.5 })); }); c.trim.push(ring(onTorso(c, "chest", 0, 0.03, 1, 0.012), 0.026, 0.0085, A, 0.002)); correnteNo(c, [["chest", 0.02, 0.02], ["spine2", 0.08, 0.02], ["spine", 0.12, 0.02]], 0.0125, A); faixaLarga(c, D, NEG, -1, 0.2); chaves(c, F); },
    ombros: (c) => { casca(c, K); c.pad.push(ring(P("padL", 0.004, 0.02, 0), 0.05, 0.013, A, 0.003), ring(P("padL", 0.004, -0.018, 0), 0.08, 0.0115, A, 0.003)); corrente(c.pad, [P("padL", 0.05, 0.02, 0.03), P("padL", 0.1, -0.04, 0.04), P("padL", 0.088, -0.12, 0.03)], 0.0125, A); },
    maos: { m: D, tiras: L, aneis: [A, 1] }, pernas: { m: M, aneis: [L, 3] }, pes: { m: K, aneis: [A, 2] },
  });
}
// ------------------------------------------------------------------ 28 · Forasteiro: na terra dele isto é roupa de festa
{
  const M = "#a83a2a", D = "#5e1c16", X = "#e0a83a", T = "#2a6a70", TD = "#17404a", F1 = "#a89572", F2 = "#e0d3b6", K = "#4a2e22";
  traje("forasteiro", "a", {
    esc: { hair: true, tail: false, locks: true, fringe: true },
    cab: (c) => { /* focinho de raposa das estepes na testa, com as orelhas em pé */ c.hat.push(ell(H(0, 0.215, -0.02), [0.134, 0.108, 0.146], "#c86a2e", 0.03), cadeiaDe([[H(0, 0.232, 0.09), 0.056], [H(0, 0.205, 0.17), 0.034]], F2), ell(H(0, 0.206, 0.196), [0.017, 0.014, 0.014], NEG, 0.002)); for (const s of PAR) c.hat.push(cone(H(s * 0.07, 0.28, -0.0), H(s * 0.105, 0.39, -0.02), 0.04, 0.006, "#c86a2e", 0.008, { sz: 0.55 }), cone(H(s * 0.074, 0.285, 0.012), H(s * 0.101, 0.365, 0.0), 0.022, 0.003, NEG, 0.004, { sz: 0.5 }), paint(ell(H(s * 0.05, 0.25, 0.11), [0.018, 0.008, 0.04], NEG))); pelo(c.hat, "head", [0, 0.16, -0.02], 0.12, 0.13, 11, 0.07, 0.034, "#c86a2e", F2, 0.7, 0.9, Math.PI * 2 - 0.9); mascara(c, T); }, sob: { shirt: T },
    peito: (c) => { jaqueta(c, M, X, D, X, 3); manga(c, T, X, 1.1); for (let i = 0; i < 6; i++) c.trim.push(ell(onTorso(c, i < 3 ? "chest2" : "chest", -0.07 + i * 0.026, (i < 3 ? 0.075 : 0.105) - i * 0.03, 1, 0.006), [0.0125, 0.0125, 0.0075], i % 2 ? X : T, 0.001)); golaPele(c, F1, F2, 0.075, 12, 0.6); saiote(c, M, X, 0.26, 0.143, 2, 0.13, [[0.5, 2.6], [-2.6, -0.5]]); faixaLarga(c, X, "#a8741e", 1, 0.28); faca(c.trim, P("hips", 0.02, 0.095, 0.15), P("hips", -0.13, 0.0, 0.17), K, X, F2, 1.35); },
    ombros: (c) => { casca(c, D); pelo(c.pad, "padL", [0.01, 0.0, 0], 0.06, 0.066, 10, 0.075, 0.03, F1, F2, 0.5, 0, Math.PI * 2); c.pad.push(ell(P("padL", 0.004, 0.03, 0), [0.036, 0.014, 0.038], X, 0.002), ell(P("padL", 0.004, 0.043, 0), [0.014, 0.009, 0.014], T, 0.001)); },
    maos: { m: K, e: X, pelo: [F1, F2] }, pernas: { m: TD, larga: true, aneis: [X, 1] }, pes: { m: K, alta: true, boca: M, bico: 0.05, pelo: [F1, F2] },
  });
}
// ------------------------------------------------------------------ 32 · Vigia: conhecia o horário da ronda porque a ronda era ele
{
  const M = "#25335a", ML = "#3f5590", D = "#121a30", G = "#c8a040", X = "#fff0a0", K = "#2c2428", P0 = "#a8b4c8";
  brilha({ m: G, d: "#8a6a28", l: ML, g: G, p: M, pd: D, k: K, kd: K, x: X });
  traje("vigia", "a", {
    esc: TAPA,
    cab: (c) => { capuz(c, M, D, { bico: 0.02, larg: 1.02, cauda: 0.2 }); /* coruja de latão na testa: dois aros e o bico */ for (const s of PAR) c.hat.push(ring(H(s * 0.036, 0.232, 0.118), 0.027, 0.0085, G, 0.002, { sz: 1 }), ell(H(s * 0.036, 0.232, 0.122), [0.017, 0.017, 0.01], X, 0.001), paint(ell(H(s * 0.036, 0.232, 0.132), [0.0075, 0.0085, 0.01], NEG)), cone(H(s * 0.05, 0.256, 0.108), H(s * 0.09, 0.3, 0.06), 0.014, 0.004, G, 0.004)); c.hat.push(cone(H(0, 0.222, 0.128), H(0, 0.19, 0.145), 0.012, 0.003, G, 0.002)); mascara(c, D); }, sob: { shirt: D },
    peito: (c) => { jaqueta(c, M, D, ML, G, 4); manga(c, ML, G); /* capa de penas curtas em leque, só nas costas */ for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.05 * (1 + j * 0.12); pena(c.trim, P("chest2", x * 0.8, 0.09 - j * 0.09, -0.135 - j * 0.012), P("chest2", x * 1.15, -0.05 - j * 0.1 - (i % 2) * 0.015, -0.18 - j * 0.02), 0.036, (i + j) % 2 ? M : ML, D); } faixaLarga(c, D, "#0a0f1c", -1, 0.24, G); lampiao(c, G, X); },
    ombros: (c) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { const t = -0.2 + (i / 5) * (Math.PI + 0.4) + j * 0.16; c.pad.push(ell(P("padL", 0.014 + Math.sin(t) * (0.05 + j * 0.03), 0.006 - j * 0.034, Math.cos(t) * (0.058 + j * 0.03)), [0.032, 0.036, 0.034], (i + j) % 2 ? ML : M, 0.002)); } c.pad.push(ell(P("padL", 0.0, 0.03, 0), [0.04, 0.02, 0.044], G, 0.003), ell(P("padL", 0.0, 0.05, 0), [0.012, 0.009, 0.012], X, 0.001)); },
    maos: { m: K, e: G, tiras: P0, mao: D }, pernas: { m: D, joelho: M, aneis: [G, 1] }, pes: { m: K, alta: true, boca: ML, aneis: [G, 1] },
  });
}
// ------------------------------------------------------------------ 35 · Caçada: a raposa que ficou com o casaco do caçador
{
  const M = "#2f4a34", D = "#1a2c20", K = "#5f3c22", KD = "#33200f", G = "#b8924e", R = "#8f2a26", RAP = "#c8662e", RL = "#f0e0c8";
  traje("cacada", "a", {
    esc: FRANJA,
    cab: (c) => { copa(c, K, [[0, 0.206, -0.012, 0.128], [0, 0.29, -0.02, 0.1]], 0.02); aba(c, K, 0.215, 0.03, 0.212, 1.12, KD); c.hat.push(ell(H(0, 0.188, 0.165), [0.075, 0.0125, 0.1], K, 0.02), ring(H(0, 0.226, -0.012), 0.13, 0.013, R, 0.003, { sz: 1.06 })); mascara(c, RAP); c.hat.push(ell(H(0, 0.03, 0.115), [0.04, 0.034, 0.04], RL, 0.01), ell(H(0, 0.05, 0.152), [0.0125, 0.01, 0.01], NEG, 0.001)); for (const s of PAR) cadeia(c.hat, [[H(s * 0.12, 0.2, -0.05), 0.012], [H(s * 0.15, 0.12, -0.12), 0.02], [H(s * 0.155, 0.02, -0.14), 0.016]], [RAP, RL], 0.006); }, sob: { shirt: "#cfc3a0" },
    peito: (c) => { vest(c, M); c.torso.push(ell(P("chest2", 0, 0.035, 0.004), [0.18, 0.07, 0.148], K, 0.004), paint(box(P("chest", 0.03, -0.06, 0.16), [0.006, 0.3, 0.13], D, 0.001, [0, 0, 0.16]))); for (let i = 0; i < 4; i++) for (const x of [-0.02, 0.06]) c.trim.push(ell(onTorso(c, i < 2 ? "chest" : "spine2", x + i * 0.008, (i < 2 ? 0.05 : 0.09) - i * 0.052, 1, 0.003), [0.0115, 0.0115, 0.008], G, 0)); manga(c, M, K); saiote(c, M, G, 0.3, 0.144, 2, 0.12, [[0.6, 5.7]]); faixaLarga(c, R, "#4e1412", 1, 0.2, G); /* cauda de raposa no quadril */ cadeia(c.trim, [[P("hips", -0.12, 0.03, -0.12), 0.02], [P("hips", -0.19, -0.1, -0.18), 0.045], [P("hips", -0.22, -0.26, -0.2), 0.05], [P("hips", -0.2, -0.38, -0.18), 0.014]], [RAP, RAP, RL], 0.02); bandoleira(c, KD, ACO, 3, -1); },
    ombros: (c) => { c.pad.push(ell(P("padL", 0.0, -0.008, 0), [0.094, 0.05, 0.098], M, 0.01), ell(P("padL", 0.02, -0.044, 0), [0.1, 0.036, 0.104], K, 0.004), carve(ell(P("padL", 0.026, -0.1, 0), [0.09, 0.052, 0.096], K), 0.006), paint(ell(P("padL", 0.0, -0.02, 0), [0.17, 0.0055, 0.17], G))); for (const z of [0.045, 0, -0.045]) c.pad.push(cone(P("padL", 0.052, 0.02, z), P("padL", 0.09, 0.035, z), 0.0085, 0.003, OSSO, 0.001)); },
    maos: { m: K, e: G, mao: KD, tiras: M }, pernas: { m: D, coxa: M, joelho: K }, pes: { m: KD, alta: true, boca: K, fivela: G, pelo: [RAP, RL] },
  });
}
// ------------------------------------------------------------------ 38 · Desertor: levou recado entre dois exércitos, e cobrou dos dois
{
  const V = "#7a2430", VD = "#3f1218", M = "#2c2a2a", G = "#a8883e", A = "#6d7077", L = "#c8bca4", K = "#33251f";
  brilha({ m: A, d: "#474a50", l: "#a0a4ab", g: G, p: V, pd: VD, k: K, kd: NEG, x: G });
  traje("desertor", "a", {
    esc: FRENTE,
    cab: (c) => { capuz(c, M, NEG, { gola: false }); /* metade de um elmo, preso com faixa */ c.hat.push(ell(H(0.018, 0.2, -0.008), [0.142, 0.135, 0.158], A, 0.004), carve(box(H(-0.16, 0.2, 0), [0.15, 0.3, 0.3], A, 0.002, [0, 0, 0.22]), 0.003), carve(ell(H(0, 0.09, 0.13), [0.09, 0.075, 0.11], A), 0.006), paint(cone(H(0.05, 0.33, 0.05), H(0.11, 0.2, 0.12), 0.006, 0.003, "#474a50", 0))); mascara(c, L); for (const y of [0.056, 0.03, 0.004]) c.hat.push(paint(ell(H(0, y, 0.05), [0.2, 0.004, 0.2], shade(L, 0.72)))); c.hat.push(paint(ell(H(-0.05, 0.03, 0.12), [0.022, 0.018, 0.04], VD))); }, sob: { shirt: M },
    peito: (c) => { vest(c, V); c.torso.push(paint(box(P("chest", 0.2, -0.02, 0), [0.17, 0.42, 0.4], M, 0.001, [0, 0, -0.16]))); for (let i = 0; i < 4; i++) { const b = i < 2 ? "chest" : "spine2", y = (i < 2 ? 0.08 : 0.07) - (i % 2) * 0.06; if (i !== 2) c.trim.push(cone(onTorso(c, b, 0.012, y, 1, 0.004), onTorso(c, b, -0.085 + i * 0.01, y + 0.008, 1, 0.004), 0.0085, 0.0085, G, 0.001)); c.trim.push(ell(onTorso(c, b, 0.018, y, 1, 0.005), [0.0115, 0.0115, 0.008], i === 2 ? VD : G, 0.001)); } manga(c, M, V); c.arm.push(faixa("upperArmL", -0.07, 0.024, L)); cachecol(c, L, shade(L, 0.74), 0.36, -1); faixaLarga(c, K, NEG, 1, 0.24); coxa(c, K, A); bolsas(c, K, NEG, [0.9]); saiote(c, V, VD, 0.26, 0.143, 3, 0.11, [[1.7, 4.6]]); },
    ombros: (c) => { c.pad.push(ell(P("padL", 0.016, 0.0, 0), [0.108, 0.06, 0.112], A, 0.006), ell(P("padL", 0.042, -0.044, 0), [0.092, 0.042, 0.1], "#474a50", 0.004), carve(ell(P("padL", 0.03, -0.094, 0), [0.092, 0.05, 0.1], A), 0.005), carve(cone(P("padL", 0.02, 0.075, 0.03), P("padL", 0.13, 0.02, 0.06), 0.012, 0.018, A), 0.003)); for (const z of [-0.07, 0.07]) c.pad.push(ell(P("padL", 0.03, 0.03, z), [0.0115, 0.0115, 0.0115], G, 0)); },
    maos: { m: K, tiras: L, placa: A }, pernas: { m: M, coxa: V, tiras: L }, pes: { m: K, alta: true, boca: VD, ponta: A, aneis: [A, 1] },
  });
}
// ================================================================== feitos à mão
{
  // aprendiz: retalhos emendados à vista, com a linha branca de propósito
  const M = "#7a5a44", D = "#46322a", X = "#4f7a86", R = "#b8743a", GIZ = "#f4eedd";
  const ponto = (c: Ctx, b: string, x: number, y: number) => { for (const s of PAR) c.trim.push(cone(onTorso(c, b, x - 0.012 * s, y - 0.012, 1, 0.002), onTorso(c, b, x + 0.012 * s, y + 0.012, 1, 0.002), 0.0045, 0.0045, GIZ, 0.001)); };
  traje("aprendiz", "a", {
    esc: FRENTE,
    cab: (c) => { capuz(c, M, D, { larg: 1, gola: true }); c.hat.push(paint(box(H(0.16, 0.2, 0), [0.16, 0.3, 0.3], X, 0.001))); for (let i = 0; i < 6; i++) { const a = -0.5 + i * 0.36; c.hat.push(cone(H(-0.012, 0.172 + Math.cos(a) * 0.155, -0.03 - Math.sin(a) * 0.158), H(0.012, 0.172 + Math.cos(a + 0.1) * 0.155, -0.03 - Math.sin(a + 0.1) * 0.158), 0.005, 0.005, GIZ, 0.001)); } }, sob: { shirt: "#d8cba8" },
    peito: (c) => { vest(c, M); for (const [b, x, y, w, q] of [["chest2", 0.09, 0.02, 0.07, X], ["chest", -0.09, 0.01, 0.06, R], ["spine2", 0.07, 0.0, 0.06, R]] as const) c.torso.push(paint(box(P(b, x, y, 0.14), [w, 0.045, 0.12], q, 0.001, [0, 0, x]))); for (const [b, x, y] of [["chest2", 0.03, 0.03], ["chest2", 0.09, -0.024], ["chest", -0.03, 0.02], ["chest", -0.09, 0.056], ["spine2", 0.01, 0.0]] as const) ponto(c, b, x, y); manga(c, "#d8cba8", D); faixaLarga(c, X, shade(X, 0.65), 1, 0.2); faca(c.trim, P("hips", -0.09, 0.09, 0.14), P("hips", -0.17, -0.05, 0.13), D, "#b0a898", GIZ); },
    ombros: (c) => { casca(c, X); c.pad.push(ell(P("padL", 0.012, 0.012, 0.024), [0.062, 0.04, 0.062], R, 0.003)); for (let i = 0; i < 6; i++) { const t = i * 1.05; c.pad.push(cone(P("padL", 0.012 + Math.sin(t) * 0.05, 0.034, 0.024 + Math.cos(t) * 0.05), P("padL", 0.012 + Math.sin(t) * 0.07, 0.022, 0.024 + Math.cos(t) * 0.07), 0.0045, 0.0045, GIZ, 0.001)); } },
    maos: { m: D, tiras: GIZ }, pernas: { m: "#4f5a5e", joelho: R, tiras: GIZ }, pes: { m: D, alta: true, boca: X, aneis: [M, 1] },
  });
}
{
  // oficial: tiras largas de couro trançadas no peito, capuz de duas abas
  const M = "#33363e", ML = "#565c68", D = "#1b1d22", C = "#c87a3e", CD = "#7a4420", X = "#e8dcc0";
  brilha({ m: C, d: CD, l: "#e8a468", g: C, p: M, pd: D, k: M, kd: D, x: X });
  traje("oficial", "a", {
    esc: TAPA,
    cab: (c) => { capuz(c, M, D, { larg: 1.0, bico: 0.03 }); for (const s of PAR) c.hat.push(box(H(s * 0.118, 0.06, 0.03), [0.013, 0.12, 0.062], ML, 0.012, [0.08, s * 0.1, s * 0.05], 0.004), ell(H(s * 0.132, 0.14, 0.04), [0.012, 0.018, 0.018], C, 0.002)); c.hat.push(ring(H(0, 0.2, -0.02), 0.144, 0.011, C, 0.002, { sz: 1.06 })); mascara(c, ML); c.hat.push(paint(box(H(0, 0.02, 0.13), [0.004, 0.05, 0.05], D, 0))); }, sob: { shirt: X },
    peito: (c) => { vest(c, D); /* tiras trançadas: cada uma passa por cima da vizinha */ for (let i = 0; i < 4; i++) for (const q of PAR) { const L: [string, number, number][] = [["chest2", 0.155, 0.075], ["chest2", 0.05, 0.03], ["chest", -0.04, 0.05], ["spine2", -0.125, 0.03]], y = 0.035 - i * 0.05; for (let k = 0; k < 3; k++) { const h = 0.004 + ((i + k + (q > 0 ? 1 : 0)) % 2) * 0.009; c.trim.push(cone(onTorso(c, L[k][0], q * L[k][1], L[k][2] + y, 1, h), onTorso(c, L[k + 1][0], q * L[k + 1][1], L[k + 1][2] + y, 1, h), 0.0165, 0.0165, (i + (q > 0 ? 1 : 0)) % 2 ? ML : M, 0.003, { sz: 0.55 })); } } manga(c, X, C); tachas(c, C, [["chest2", 0.045], ["chest", 0.02], ["spine2", 0.03]], [0], 0.013); faixaLarga(c, M, D, -1, 0.24, C); bandoleira(c, CD, C, 4, 1); coxa(c, CD, C); },
    ombros: (c) => { for (let i = 3; i >= 0; i--) { const a = -0.6 + i * 0.4; c.pad.push(box(P("padL", 0.034, 0.01 - i * 0.012, Math.sin(a) * 0.07), [0.058, 0.014, 0.026], i % 2 ? M : ML, 0.008, [a, 0, -0.5], 0.003)); } c.pad.push(ell(P("padL", 0.0, -0.016, 0), [0.078, 0.046, 0.084], D, 0.006), ring(P("padL", 0.002, 0.02, 0), 0.046, 0.0085, C, 0.002)); },
    maos: { m: M, e: C, tiras: X, mao: D }, pernas: { m: D, coxa: M, joelho: ML, aneis: [C, 1] }, pes: { m: D, alta: true, boca: ML, ponta: C, fivela: C },
  });
}
{
  // mestre: gato preto. Orelhas no capuz, cauda no cinto, guizo que não toca
  const M = "#1f1c26", ML = "#3a3548", D = "#100e14", G = "#e2b344", X = "#6fd08a", B = "#e8e2d4";
  brilha({ m: G, d: G, l: G, g: G, p: M, pd: D, k: ML, kd: D, x: X });
  traje("mestre", "a", {
    esc: TAPA,
    cab: (c) => { capuz(c, M, D, { larg: 1.02 }); for (const s of PAR) c.hat.push(cone(H(s * 0.076, 0.27, -0.01), H(s * 0.112, 0.385, -0.015), 0.048, 0.006, M, 0.01, { sz: 0.5 }), cone(H(s * 0.078, 0.278, 0.01), H(s * 0.107, 0.36, 0.005), 0.027, 0.003, ML, 0.004, { sz: 0.45 }), ring(H(s * 0.1, 0.345, -0.008), 0.017, 0.0045, G, 0.001)); mascara(c, D); olhos(c, X, 0.04, 0.236); for (const s of PAR) for (const y of [0.028, 0.012]) c.hat.push(cone(H(s * 0.03, y, 0.135), H(s * 0.098, y + 0.008 - (y > 0.02 ? 0 : 0.014), 0.115), 0.0035, 0.0015, B, 0)); }, sob: { shirt: D },
    peito: (c) => { jaqueta(c, M, G, ML, G, 4); manga(c, D, G); golaPele(c, M, ML, 0.06, 14, 0.5); faixaLarga(c, ML, D, 1, 0.26, G); cadeia(c.trim, [[P("hips", 0.0, 0.03, -0.14), 0.02], [P("hips", 0.04, -0.12, -0.22), 0.024], [P("hips", 0.02, -0.28, -0.27), 0.024], [P("hips", -0.06, -0.33, -0.3), 0.022], [P("hips", -0.1, -0.26, -0.31), 0.013]], M, 0.008); c.trim.push(ell(onTorso(c, "chest2", 0, 0.085, 1, 0.022), [0.021, 0.021, 0.019], G, 0.002), paint(box(onTorso(c, "chest2", 0, 0.08, 1, 0.034), [0.014, 0.0028, 0.012], D, 0))); bandoleira(c, ML, G, 5, -1); },
    ombros: (c) => { casca(c, ML, 1.02); for (let i = 0; i < 4; i++) { const z = -0.054 + i * 0.036; c.pad.push(cone(P("padL", 0.036, 0.03, z), P("padL", 0.105, -0.02 - Math.abs(i - 1.5) * 0.008, z * 1.2), 0.0135, 0.002, G, 0.004)); } c.pad.push(ell(P("padL", 0.0, 0.03, 0), [0.044, 0.018, 0.062], M, 0.004)); },
    maos: { m: M, e: G, tiras: ML, bico: G, mao: D }, pernas: { m: D, coxa: M, aneis: [G, 2] }, pes: { m: M, alta: true, boca: ML, bico: 0.02, aneis: [G, 1] },
  });
}
{
  // obra-prima: roupa de baile. Máscara de meio rosto, casaca de cauda partida e luva branca
  const M = "#f0ece2", MD = "#c8c0b0", P1 = "#3a2a6a", PD = "#20173f", G = "#e4b548", X = "#a88af0";
  brilha({ m: G, d: G, l: X, g: G, p: P1, pd: PD, k: M, kd: MD, x: X });
  traje("obraprima", "a", {
    esc: FRENTE,
    cab: (c) => { capuz(c, P1, PD, { larg: 1.02, cauda: 0.14, gola: false }); /* meia-máscara branca com arabesco */ c.hat.push(ell(H(0, 0.128, 0.068), [0.092, 0.05, 0.074], M, 0.006), carve(ell(H(0, 0.128, 0.03), [0.09, 0.056, 0.078], M), 0.004), paint(ell(H(0, 0.13, 0.13), [0.105, 0.062, 0.07], M))); for (const s of PAR) { c.hat.push(paint(ell(H(s * 0.038, 0.122, 0.14), [0.0185, 0.0072, 0.05], NEG)), cone(H(s * 0.075, 0.15, 0.1), H(s * 0.135, 0.215, 0.055), 0.021, 0.003, M, 0.006, { sz: 0.5 }), paint(cone(H(s * 0.012, 0.15, 0.15), H(s * 0.07, 0.158, 0.125), 0.005, 0.002, G, 0)), ell(H(s * 0.074, 0.132, 0.108), [0.0095, 0.0095, 0.008], X, 0.001)); } c.hat.push(ring(H(0, 0.212, -0.02), 0.147, 0.0085, G, 0.002, { sz: 1.06 }), ell(H(0, 0.222, 0.132), [0.017, 0.021, 0.0115], X, 0.001)); }, sob: { shirt: M },
    peito: (c) => { vest(c, P1); c.torso.push(paint(cone(P("chest2", 0, 0.02, 0.16), P("spine", 0, 0.03, 0.16), 0.07, 0.022, M, 0))); for (const s of PAR) c.torso.push(paint(cone(P("chest2", s * 0.1, 0.1, 0.13), P("spine", s * 0.03, 0.02, 0.16), 0.011, 0.007, G, 0))); for (const [b, y] of [["chest2", 0.0], ["chest", 0.02], ["chest", -0.04], ["spine2", 0.02]] as const) c.trim.push(ell(onTorso(c, b, 0, y, 1, 0.003), [0.0105, 0.0105, 0.008], G, 0)); manga(c, P1, G); for (const s of PAR) c.collar.push(box(P("neck", s * 0.09, 0.024, -0.026), [0.011, 0.066, 0.078], PD, 0.01, [0, s * 0.34, s * -0.24], 0.004)); saiote(c, P1, G, 0.44, 0.145, 2, 0.15, [[1.9, 4.4]]); faixaLarga(c, M, MD, 1, 0.3, X); coxa(c, PD, G); correnteNo(c, [["chest", 0.09, 0.02], ["spine2", 0.05, 0.0], ["spine", 0.1, 0.03]], 0.0095, G); },
    ombros: (c) => { c.pad.push(ell(P("padL", 0.004, -0.004, 0), [0.092, 0.052, 0.096], P1, 0.01), carve(ell(P("padL", 0.018, -0.064, 0), [0.08, 0.046, 0.088], PD), 0.006), ell(P("padL", 0.01, 0.03, 0), [0.056, 0.0185, 0.06], M, 0.003), ell(P("padL", 0.01, 0.048, 0), [0.017, 0.0115, 0.017], X, 0.001)); for (let i = 0; i < 9; i++) { const t = -0.2 + (i / 8) * (Math.PI + 0.4); c.pad.push(cone(P("padL", 0.016 + Math.sin(t) * 0.078, -0.012, Math.cos(t) * 0.086), P("padL", 0.022 + Math.sin(t) * 0.09, -0.07, Math.cos(t) * 0.098), 0.007, 0.0085, G, 0.001)); } },
    maos: { m: M, e: G, mao: M, dorso: P1, boca: 0.07 }, pernas: { m: PD, coxa: P1, aneis: [G, 1] }, pes: { m: PD, alta: true, boca: M, fivela: G, bico: 0.035, e: G },
  });
}

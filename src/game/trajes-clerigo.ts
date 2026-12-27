import type { Ctx } from "./gear";
import { FRANJA, FRENTE, H, PAR, aba, aro, bolsas, box, brilha, cadeia, capuz, carve, chaves, chifres, cinto, coifa, cone, copa, corda, corrente, correnteNo, ell, franja, golaAlta, golaPele, lampiao, lenco, mangaLonga, manto, onTorso, ombroPele, orelheiras, paint, pena, ring, saiote, shade, vest, type V3 } from "./oficina";
import { P } from "./rig";
import { traje } from "./trajes";

// Roupas do CLÉRIGO: o mesmo item de pano do Mago, noutro corte. O corpo é sempre de quem oficia: hábito comprido,
// uma faixa que desce na frente (escapulário ou estola) e a capinha nos ombros. O que muda é de onde ela vem, e a cabeça.
const FT: [number, number][] = [[-0.36, 0.36]], TR: [number, number][] = [[Math.PI - 0.4, Math.PI + 0.4]], DUAS: [number, number][] = [[-0.46, -0.16], [0.16, 0.46]];
const NEG = "#1d1b20", OSSO = "#eadfc6", CABELO = { hair: true, locks: true, fringe: true };
const mais = (p: V3, x: number, y: number, z = 0): V3 => [p[0] + x, p[1] + y, p[2] + z];
const PZ = (y: number): V3 => P("chest", 0, y, 0.16);

function habito(c: Ctx, m: string, e: string, len = 0.62, boca = 0.098, dobra?: string) { vest(c, m); mangaLonga(c, m, e, boca, dobra); saiote(c, m, e, len, 0.146, 1, 0.16); }
// pano largo que desce na frente e atrás
function escapulario(c: Ctx, m: string, e: string, len = 0.54) {
  c.torso.push(paint(box(PZ(0), [0.084, 0.42, 0.13], e, 0.003)), paint(box(PZ(0), [0.074, 0.42, 0.13], m, 0.003)), paint(box(P("chest", 0, 0, -0.16), [0.074, 0.42, 0.13], m, 0.003)));
  saiote(c, m, e, len, 0.152, 1, 0.165, [...FT, ...TR]);
}
// duas faixas penduradas do pescoço
function estola(c: Ctx, m: string, e: string, sinal: (c: Ctx, at: V3) => void, len = 0.5) {
  for (const s of PAR) c.torso.push(paint(box(P("chest", s * 0.068, 0, 0.16), [0.036, 0.42, 0.13], e, 0.002, [0, 0, s * -0.07])), paint(box(P("chest", s * 0.068, 0, 0.16), [0.028, 0.42, 0.13], m, 0.002, [0, 0, s * -0.07])));
  saiote(c, m, e, len, 0.152, 1, 0.165, DUAS);
  for (const s of PAR) sinal(c, onTorso(c, "chest", s * 0.07, 0.015, 1, 0.003));
}
const cordao = (c: Ctx, col: string, no = true) => { for (const y of [0.04, 0.062]) c.trim.push(ring(P("hips", 0, y), 0.151, 0.0115, col, 0.002, { sz: 0.84 })); if (no) c.trim.push(ell(P("hips", -0.05, 0.048, 0.134), [0.021, 0.023, 0.017], col, 0.004), cone(P("hips", -0.05, 0.04, 0.14), P("hips", -0.062, -0.12, 0.18), 0.0085, 0.0085, col, 0.002), cone(P("hips", -0.055, 0.04, 0.138), P("hips", -0.09, -0.08, 0.17), 0.0085, 0.0085, col, 0.002), ell(P("hips", -0.062, -0.13, 0.18), [0.014, 0.018, 0.014], col, 0.002), ell(P("hips", -0.09, -0.09, 0.17), [0.014, 0.018, 0.014], col, 0.002)); };
// sol: o sinal da fé do Vale, um disco com oito raios
const sol = (r: number, g: string, x: string) => (c: Ctx, at: V3) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; c.trim.push(cone(mais(at, Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5), mais(at, Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.25), r * 0.2, r * 0.05, g, 0.001)); } c.trim.push(ell(at, [r * 0.66, r * 0.66, r * 0.3], g, 0.001), ell(mais(at, 0, 0, r * 0.16), [r * 0.38, r * 0.38, r * 0.22], x, 0)); };
// colar comprido com o sol pendurado
const colar = (c: Ctx, col: string, g: string, x: string, r = 0.012, y = -0.02) => { correnteNo(c, [["chest2", -0.085, 0.09], ["chest2", -0.06, 0.0], ["chest", 0, y]], r, col); correnteNo(c, [["chest2", 0.085, 0.09], ["chest2", 0.06, 0.0], ["chest", 0, y]], r, col); sol(0.028, g, x)(c, onTorso(c, "chest", 0, y - 0.03, 1, 0.01)); };
// mitra: duas pontas, uma na frente e outra atrás, faixa em volta e as fitas na nuca
function mitra(c: Ctx, m: string, e: string, f: string, alto = 0.25) {
  const y0 = 0.205;
  c.hat.push(cone(H(0, y0, -0.012), H(0, y0 + alto * 0.36, -0.012), 0.129, 0.136, m, 0.01, { sz: 1.02 }));
  // cada ponta é um arco: varas em leque que nascem na faixa, abrem de leve e se juntam no alto
  for (const s of PAR) for (let i = -3; i <= 3; i++) { const u = i / 3, z = (t: number) => -0.012 + s * (0.1 * Math.sqrt(1 - 0.55 * u * u * (1 - t)) - t * 0.066); cadeia(c.hat, [[H(u * 0.108, y0 + alto * 0.25, z(0)), 0.027], [H(u * 0.1, y0 + alto * 0.55, z(0.35)), 0.025], [H(u * 0.062, y0 + alto * 0.92, z(0.7)), 0.022], [H(u * 0.006, y0 + alto * 1.24, z(1)), 0.014]], m, 0.016); }
  // o forro enche o vão: de lado são duas pontas juntas, não duas orelhas
  c.hat.push(cone(H(0, y0 + alto * 0.3, -0.012), H(0, y0 + alto * 0.92, -0.012), 0.1, 0.034, f, 0.006), paint(ell(H(0, y0 + alto * 0.8, -0.012), [0.2, 0.12, 0.03], f)), carve(ell(H(0, 0.12, -0.01), [0.117, 0.075, 0.125], f), 0.006));
  c.hat.push(paint(box(H(0, y0 + alto * 0.5, 0.1), [0.0175, alto * 0.62, 0.13], e, 0.001)), ring(H(0, y0 + 0.004, -0.012), 0.13, 0.0175, e, 0.003, { sz: 1.04 }));
  for (const s of PAR) cadeia(c.hat, [[H(s * 0.04, y0, -0.145), 0.016], [H(s * 0.055, y0 - 0.13, -0.17), 0.021], [H(s * 0.06, y0 - 0.23, -0.17), 0.024]], m, 0.003), c.hat.push(ell(H(s * 0.06, y0 - 0.24, -0.17), [0.026, 0.012, 0.018], e, 0.002));
}
// solidéu: a calota pequena do cocuruto
const solideu = (c: Ctx, m: string, e: string) => c.hat.push(ell(H(0, 0.262, -0.03), [0.108, 0.066, 0.115], m, 0.01), carve(box(H(0, 0.13, 0), [0.3, 0.115, 0.3], m, 0.002), 0.003), ring(H(0, 0.25, -0.03), 0.105, 0.0095, e, 0.002, { sz: 1.06 }), ell(H(0, 0.33, -0.03), [0.012, 0.012, 0.012], e, 0.002));
// chama: cinco, em leque, atrás da cabeça
const chamas = (c: Ctx, y: number, R: number, a: string, b: string, n = 7) => { for (let i = 0; i < n; i++) { const t = -1.15 + (i / (n - 1)) * 2.3; c.hat.push(cone(H(Math.sin(t) * R, y + Math.cos(t) * R, -0.09), H(Math.sin(t) * (R + 0.075), y + Math.cos(t) * (R + 0.075), -0.1), 0.02, 0.004, i % 2 ? b : a, 0.004)); } };

// ------------------------------------------------------------------ 1 · noviço: pano cru e corda
{
  const M = "#c8b48c", D = "#8a7450", E = "#6a5238";
  traje("couro1", "l", {
    esc: { fringe: true },
    cab: (c) => { solideu(c, E, D); }, sob: { shirt: M },
    peito: (c) => { habito(c, M, D, 0.56, 0.086); escapulario(c, E, D, 0.44); cordao(c, "#e2d2a8"); },
    ombros: (c) => { c.pad.push(ell(P("padL", 0, -0.016, 0), [0.092, 0.058, 0.098], E, 0.02), carve(ell(P("padL", 0.014, -0.072, 0), [0.08, 0.045, 0.088], E), 0.006)); },
    maos: { m: E, curta: true }, pernas: { m: "#6a5a44" }, pes: { m: "#6a4e34", aneis: [D, 1] },
  });
}
// ------------------------------------------------------------------ 10 · linho: branco de capela, faixa azul-cinza
{
  const M = "#ece4d0", D = "#b8aa88", F = "#5f7f9a", G = "#c9a35a";
  traje("tecido10", "l", {
    esc: CABELO,
    cab: (c) => { coifa(c, M); aro(c, F, 0.2, 0.0145, 0.131); sol(0.02, G, "#ffe9a0")({ ...c, trim: c.hat } as Ctx, H(0, 0.205, 0.142)); }, sob: { shirt: M },
    peito: (c) => { habito(c, M, D); escapulario(c, F, shade(F, 0.7), 0.5); colar(c, "#8a6238", G, "#ffe9a0", 0.0105); cordao(c, D); },
    ombros: (c) => manto(c, M, F, 0.98),
    maos: { m: D, e: F, curta: true }, pernas: { m: "#8a7c60" }, pes: { m: "#7a5a3a", boca: D },
  });
}
// ------------------------------------------------------------------ 20 · veludo: vinho, barrete de quatro quinas
{
  const M = "#7a2f48", D = "#4a1a2c", G = "#dcae4a", B = "#efe4cc";
  brilha({ m: G, d: G, l: G, g: G, p: M, pd: D, k: D, kd: D, x: G });
  traje("tecido20", "l", {
    esc: CABELO,
    cab: (c) => { copa(c, M, [[0, 0.2, -0.012, 0.127], [0, 0.29, -0.014, 0.132]], 0.012); c.hat.push(box(H(0, 0.3, -0.014), [0.108, 0.066, 0.108], M, 0.03, undefined, 0.02), ell(H(0, 0.375, -0.014), [0.122, 0.062, 0.017], M, 0.008), ell(H(0, 0.375, -0.014), [0.017, 0.062, 0.122], M, 0.008)); c.hat.push(ell(H(0, 0.443, -0.014), [0.029, 0.027, 0.029], G, 0.004), ring(H(0, 0.206, -0.012), 0.13, 0.012, G, 0.003, { sz: 1.05 })); }, sob: { shirt: M },
    peito: (c) => { habito(c, M, G, 0.64, 0.104, B); estola(c, B, G, sol(0.022, G, M)); golaAlta(c, D, G, 0.01); cinto(c, D, G, 0.151, null); },
    ombros: (c) => { manto(c, M, G, 1.04, G); c.pad.push(paint(ell(P("padL", 0.004, 0.012, 0), [0.17, 0.006, 0.17], G))); },
    maos: { m: B, e: G, mao: B }, pernas: { m: D }, pes: { m: D, e: G },
  });
}
// ------------------------------------------------------------------ 30 · lã fina: capuz de rabicho, cru e telha
{
  const M = "#d8ccb4", D = "#a08e6e", T = "#a8553a", TD = "#6e3222", G = "#c9a35a";
  traje("tecido30", "l", {
    esc: FRENTE,
    cab: (c) => { capuz(c, T, TD, { cauda: 0.24, gola: false }); corda(c.hat, "head", 0.03, 0.13, 0.0125, M, 1.02, -0.02, 18); }, sob: { shirt: M },
    peito: (c) => { habito(c, M, D, 0.62, 0.108, T); for (const y of [0.1, 0.05, 0.0, -0.05, -0.1]) for (const s of PAR) c.trim.push(cone(onTorso(c, "chest", s * 0.125 - 0.012, y, 1, 0.002), onTorso(c, "chest", s * 0.125 + 0.012, y + 0.026, 1, 0.002), 0.0085, 0.0085, D, 0.001)); escapulario(c, T, TD, 0.52); colar(c, G, G, "#ffe9a0", 0.0115); cinto(c, "#5a3a26", G, 0.152, "#7a5236"); },
    ombros: (c) => { manto(c, T, M, 1.02); corda(c.pad, "padL", -0.045, 0.086, 0.012, M, 1.08, 0, 14); },
    maos: { m: T, e: M }, pernas: { m: "#6e5a44" }, pes: { m: "#5a3a26", boca: M },
  });
}
// ------------------------------------------------------------------ 40 · algodão real: mitra branca, roxo e ouro
{
  const M = "#f2ede0", X = "#7a3f98", XD = "#48265c", G = "#e6b647";
  traje("tecido40", "l", {
    esc: CABELO,
    cab: (c) => { mitra(c, M, G, XD); c.hat.push(ell(H(0, 0.216, 0.128), [0.02, 0.024, 0.014], X, 0)); for (const s of PAR) sol(0.02, G, X)({ ...c, trim: c.hat } as Ctx, H(s * 0.064, 0.3, 0.09)); }, sob: { shirt: M },
    peito: (c) => { habito(c, M, G, 0.68, 0.12, X); estola(c, X, G, sol(0.026, G, "#fff2c0"), 0.58); golaAlta(c, X, G, 0.02); cinto(c, XD, G, 0.152, null); },
    ombros: (c) => { manto(c, X, G, 1.08, G); franja(c, [G], 9, 0.03, -0.045); sol(0.022, G, "#fff2c0")({ ...c, trim: c.pad } as Ctx, P("padL", 0.03, 0.0, 0.106)); },
    maos: { m: M, e: G, boca: 0.074, mao: M }, pernas: { m: XD }, pes: { m: X, e: G, ponta: M },
  });
}
// ------------------------------------------------------------------ 12 · Lenhador: o capelão da serraria
{
  const M = "#e0d2b0", D = "#a08a5e", R = "#a83c2e", RD = "#43211d", CASCA = "#6d5138", MIOLO = "#d8b27a", F = "#5f8a3c";
  traje("lenhador", "l", {
    esc: FRANJA,
    cab: (c) => { copa(c, "#d9bb74", [[0, 0.21, -0.012, 0.126], [0, 0.29, -0.014, 0.1]], 0.03); aba(c, "#d9bb74", 0.23, 0.034, 0.215, 1, "#a8873e"); for (const y of [0.25, 0.28]) c.hat.push(paint(ell(H(0, y, 0), [0.2, 0.004, 0.2], "#b08f48"))); c.hat.push(ring(H(0, 0.228, -0.012), 0.127, 0.015, R, 0.003, { sz: 1.04 })); pena(c.hat, H(0.12, 0.22, 0.02), H(0.17, 0.33, -0.05), 0.024, F, shade(F, 0.8)); }, sob: { shirt: M },
    peito: (c) => { habito(c, M, D, 0.6, 0.094, R); escapulario(c, R, RD, 0.5); for (const y of [0.1, 0.03, -0.04, -0.11]) c.torso.push(paint(box(PZ(y), [0.074, 0.006, 0.1], RD, 0.001))); for (const x of [-0.036, 0.036]) c.torso.push(paint(box(P("chest", x, 0, 0.16), [0.006, 0.42, 0.1], RD, 0.001))); const e = onTorso(c, "chest", 0, 0.045, 1, 0.012); c.trim.push(ell(e, [0.036, 0.036, 0.012], CASCA, 0.002), ell(mais(e, 0, 0, 0.006), [0.029, 0.029, 0.01], MIOLO, 0.001)); sol(0.014, CASCA, MIOLO)(c, mais(e, 0, 0, 0.014)); cordao(c, "#d9c08a"); },
    ombros: (c) => { manto(c, "#8a5a34", R, 0.98); for (const z of [-0.05, 0.05]) c.pad.push(cone(P("padL", 0.05, 0.02, z), P("padL", 0.062, 0.036, z), 0.034, 0.034, CASCA, 0.003), ell(P("padL", 0.066, 0.04, z), [0.025, 0.012, 0.025], MIOLO, 0.001)); },
    maos: { m: "#8a5a34", e: R }, pernas: { m: "#5c4a38" }, pes: { m: "#4e3120", boca: "#8a5a34" },
  });
}
// ------------------------------------------------------------------ 15 · Batedor: o que enterra quem a mina levou
{
  const M = "#76803c", D = "#454d24", COR = "#26272f", CORL = "#4b5267", G = "#c99a45", K = "#7b5232", X = "#d8902e";
  traje("batedor", "l", {
    esc: FRENTE,
    cab: (c) => { capuz(c, COR, "#14151a", { bico: 0.05, gola: false }); for (let i = 0; i < 5; i++) for (const s of PAR) pena(c.hat, H(s * (0.05 + i * 0.016), 0.3 - i * 0.034, -0.06), H(s * (0.1 + i * 0.03), 0.36 - i * 0.06, -0.17), 0.026, i % 2 ? CORL : COR, "#14151a"); c.hat.push(ell(H(0, 0.268, 0.12), [0.016, 0.02, 0.012], X, 0)); }, sob: { shirt: M },
    peito: (c) => { habito(c, M, D, 0.62, 0.1, COR); escapulario(c, COR, G, 0.52); colar(c, G, G, X, 0.011); cinto(c, "#3f2a1b", G, 0.152, K); lampiao(c, G, X); },
    ombros: (c) => { c.pad.push(ell(P("padL", 0.004, -0.014, 0), [0.1, 0.064, 0.108], COR, 0.02), carve(ell(P("padL", 0.018, -0.076, 0), [0.084, 0.048, 0.096], COR), 0.006)); for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { const t = -0.5 + i * 0.75, s = Math.sin(t), k = Math.cos(t); pena(c.pad, P("padL", 0.01 + s * 0.05, 0.03 - j * 0.03, k * 0.06), P("padL", 0.02 + s * 0.12, -0.05 - j * 0.045, k * 0.13), 0.027, (i + j) % 2 ? CORL : COR, "#14151a"); } },
    maos: { m: COR, e: G, mao: "#3f2a1b" }, pernas: { m: D }, pes: { m: "#3f2a1b", alta: true, boca: K },
  });
}
// ------------------------------------------------------------------ 18 · Milícia: capelão de tropa, chapéu de ferro por cima da touca
{
  const M = "#e9e0c4", V = "#3f7a4e", VD = "#244a33", A = "#9fabb8", G = "#d9b14a";
  traje("milicia", "l", {
    cab: (c) => { coifa(c, M); c.hat.push(ell(H(0, 0.236, -0.012), [0.137, 0.09, 0.148], A, 0.01), carve(ell(H(0, 0.13, 0.13), [0.09, 0.08, 0.12], M), 0.01)); aba(c, A, 0.196, 0.03, 0.214, 1.04, "#626e7d"); c.hat.push(paint(ell(H(0, 0.232, 0), [0.2, 0.009, 0.2], G))); sol(0.022, G, V)({ ...c, trim: c.hat } as Ctx, H(0, 0.262, 0.13)); }, sob: { shirt: M },
    peito: (c) => { habito(c, V, VD, 0.6, 0.096, M); c.torso.push(paint(box(P("chest", 0.25, -0.05, 0), [0.25, 0.5, 0.5], M, 0.001))); escapulario(c, V, G, 0.52); sol(0.036, G, "#fff2c0")(c, onTorso(c, "chest", 0, 0.04, 1, 0.006)); cinto(c, "#462c1c", A, 0.153, "#7a5034"); },
    ombros: (c) => { manto(c, M, V, 1.0); c.pad.push(ell(P("padL", 0.02, 0.026, 0), [0.066, 0.034, 0.072], A, 0.003)); },
    maos: { m: "#7a5034", e: V, placa: A }, pernas: { m: VD }, pes: { m: "#462c1c", boca: "#7a5034", fivela: G, aneis: ["#7a5034", 1] },
  });
}
// ------------------------------------------------------------------ 22 · Caminhante: o peregrino que faz a estrada a pé
{
  const M = "#c2b08d", D = "#857458", X = "#7a6aa4", XD = "#4a3f68", G = "#d8cfae", K = "#80603f";
  const concha = (out: Ctx["trim"], at: V3, r: number) => { for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; out.push(cone(mais(at, 0, -r * 0.6), mais(at, Math.sin(a) * r, Math.cos(a) * r * 0.6), r * 0.16, r * 0.3, i % 2 ? "#f4e8d8" : "#e8c8b0", 0.002)); } };
  traje("caminhante", "l", {
    esc: FRANJA,
    cab: (c) => { copa(c, K, [[0, 0.21, -0.012, 0.126], [0, 0.3, -0.018, 0.108]], 0.02); aba(c, K, 0.226, 0.012, 0.212, 1, "#4a3725"); c.hat.push(ell(H(0, 0.25, 0.13), [0.12, 0.062, 0.026], K, 0.02), ring(H(0, 0.226, -0.012), 0.127, 0.0125, X, 0.003, { sz: 1.05 })); concha(c.hat, H(0, 0.262, 0.166), 0.042); }, sob: { shirt: M },
    peito: (c) => { habito(c, M, D, 0.6, 0.092); estola(c, X, G, (q, at) => concha(q.trim, at, 0.024), 0.48); lenco(c, G, "#b8ac88", 0); cordao(c, G); bolsas(c, K, "#4a3725", [0.85]); c.trim.push(ell(P("hips", -0.185, -0.06, 0.06), [0.036, 0.046, 0.036], "#c89a4a", 0.01), ell(P("hips", -0.18, 0.006, 0.055), [0.022, 0.026, 0.022], "#c89a4a", 0.012), cone(P("hips", -0.178, 0.03, 0.054), P("hips", -0.176, 0.05, 0.053), 0.01, 0.008, K, 0.001)); },
    ombros: (c) => { manto(c, X, XD, 1.02, G); concha(c.pad, P("padL", 0.03, 0.005, 0.108), 0.032); },
    maos: { m: K, tiras: G }, pernas: { m: "#6a5a44", tiras: G }, pes: { m: "#4a3725", aneis: [G, 2] },
  });
}
// ------------------------------------------------------------------ 25 · Carcereiro: quem confessa os presos
{
  const M = "#3a3640", D = "#211f26", A = "#5a5e68", L = "#8a8f9a", F = "#b5652e", K = "#4f3d30";
  traje("carcereiro", "l", {
    esc: FRENTE,
    cab: (c) => { capuz(c, M, D, { gola: false }); for (const x of [-0.07, 0.07]) c.hat.push(cone(H(x, 0.24, 0.092), H(x * 1.1, 0.02, 0.1), 0.0105, 0.0105, A, 0.002)); c.hat.push(ring(H(0, 0.226, -0.02), 0.145, 0.0145, A, 0.003, { sz: 1.06 })); for (let i = 0; i < 9; i++) { const a = -1.3 + i * 0.325; c.hat.push(ell(H(Math.sin(a) * 0.156, 0.226, -0.02 + Math.cos(a) * 0.166), [0.009, 0.009, 0.009], L, 0)); } }, sob: { shirt: M },
    peito: (c) => { habito(c, M, F, 0.62, 0.096); escapulario(c, "#6a5c48", D, 0.52); for (const s of PAR) correnteNo(c, [["chest2", s * 0.09, 0.08], ["chest", s * 0.082, 0.0], ["spine", s * 0.08, 0.05]], 0.0165, L); const e = onTorso(c, "chest", 0, 0.03, 1, 0.006); c.trim.push(box(e, [0.032, 0.028, 0.012], A, 0.006), cone(mais(e, -0.018, 0.028), mais(e, -0.016, 0.054), 0.007, 0.007, L, 0.004), cone(mais(e, 0.018, 0.028), mais(e, 0.016, 0.054), 0.007, 0.007, L, 0.004), cone(mais(e, -0.016, 0.054), mais(e, 0.016, 0.054), 0.007, 0.007, L, 0.004), ell(mais(e, 0, 0, 0.012), [0.007, 0.01, 0.004], NEG, 0)); cinto(c, "#2a211b", L, 0.153, null); chaves(c, F); },
    ombros: (c) => { manto(c, D, F, 1.0); corrente(c.pad, [P("padL", 0.04, 0.03, 0.09), P("padL", 0.1, -0.02, 0.05), P("padL", 0.108, -0.024, -0.04), P("padL", 0.05, 0.03, -0.09)], 0.0155, L); },
    maos: { m: K, e: A, aneis: [A, 2], mao: "#2a211b" }, pernas: { m: D }, pes: { m: "#2a211b", ponta: A, aneis: [A, 1] },
  });
}
// ------------------------------------------------------------------ 28 · Forasteiro: o rezador da estepe
{
  const M = "#2f8a8a", D = "#1c5557", O = "#d9822e", G = "#e2bf6a", F1 = "#a89572", F2 = "#e0d3b6", K = "#8a5a3a";
  const contas = (c: Ctx, y: number, R: number) => { for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; c.trim.push(ell(P("hips", Math.sin(a) * R, y, Math.cos(a) * R * 0.84), [0.0125, 0.0125, 0.009], [O, F2, D][i % 3], 0)); } };
  traje("forasteiro", "l", {
    esc: FRANJA,
    cab: (c) => { copa(c, O, [[0, 0.22, -0.012, 0.12], [0, 0.31, -0.014, 0.09], [0, 0.37, -0.014, 0.03]], 0.02); for (const y of [0.27, 0.32]) c.hat.push(paint(ell(H(0, y, 0), [0.2, 0.008, 0.2], y < 0.3 ? M : F2))); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; c.hat.push(cone(H(Math.sin(a) * 0.13, 0.21, -0.012 + Math.cos(a) * 0.14), H(Math.sin(a) * 0.175, 0.235, -0.012 + Math.cos(a) * 0.188), 0.032, 0.012, i % 2 ? F1 : F2, 0.006)); } orelheiras(c, F2, 0.04, 0.1); c.hat.push(ell(H(0, 0.4, -0.014), [0.02, 0.02, 0.02], G, 0.003)); }, sob: { shirt: M },
    peito: (c) => { habito(c, M, O, 0.6, 0.1, F2); escapulario(c, O, G, 0.5); for (const y of [0.08, 0.0, -0.08]) for (const s of PAR) c.torso.push(paint(cone(P("chest", 0, y + 0.024, 0.16), P("chest", s * 0.05, y, 0.16), 0.008, 0.008, y ? D : F2, 0)), paint(cone(P("chest", 0, y - 0.024, 0.16), P("chest", s * 0.05, y, 0.16), 0.008, 0.008, y ? D : F2, 0))); golaPele(c, F1, F2, 0.09, 13, 0.4); contas(c, 0.05, 0.158); },
    ombros: (c) => { ombroPele(c, F1, F2, 0.94, 0.07, 11); franja(c, [O, F2, M], 7, 0.07, -0.03); },
    maos: { m: K, e: F2, pelo: [F1, F2] }, pernas: { m: D }, pes: { m: K, pelo: [F1, F2], ponta: "#4a2e1f" },
  });
}
// ------------------------------------------------------------------ 32 · Vigia: quem reza a noite inteira com a torre acesa
{
  const M = "#2c3f70", D = "#18233f", G = "#e0b23e", X = "#fff0a0", A = "#7e8ba0";
  traje("vigia", "l", {
    esc: FRENTE,
    cab: (c) => { capuz(c, M, D, { gola: false }); chamas(c, 0.16, 0.16, G, X, 9); c.hat.push(paint(ell(H(0, 0.098, 0.13), [0.122, 0.135, 0.15], G)), paint(ell(H(0, 0.098, 0.13), [0.112, 0.125, 0.15], D)), ell(H(0, 0.262, 0.12), [0.018, 0.022, 0.012], X, 0)); }, sob: { shirt: M },
    peito: (c) => { habito(c, M, G, 0.66, 0.11, D); estola(c, D, G, (q, at) => q.trim.push(cone(mais(at, 0, -0.016), mais(at, 0, 0.03), 0.014, 0.003, X, 0.001), ell(mais(at, 0, -0.024), [0.016, 0.007, 0.01], G, 0.001)), 0.56); golaAlta(c, D, G, 0.012); cinto(c, "#261e1a", G, 0.153, null); lampiao(c, G, X); },
    ombros: (c) => { manto(c, D, G, 1.04, G); c.pad.push(cone(P("padL", 0.02, 0.05, 0), P("padL", 0.02, 0.075, 0), 0.022, 0.026, A, 0.003), cone(P("padL", 0.02, 0.075, 0), P("padL", 0.02, 0.13, 0), 0.02, 0.003, X, 0.002)); },
    maos: { m: D, e: G, mao: "#261e1a" }, pernas: { m: D }, pes: { m: "#261e1a", e: G },
  });
}
// ------------------------------------------------------------------ 35 · Caçada: benze a flecha e pede perdão ao bicho
{
  const M = "#355a3e", D = "#1f3626", G = "#c9a35a", K = "#6a4026", V = "#a42e2a", R = "#c8662e", RL = "#f0e0c8";
  traje("cacada", "l", {
    esc: { fringe: true },
    cab: (c) => { solideu(c, M, G); aro(c, K, 0.196, 0.0165, 0.128); for (const s of PAR) for (let i = 0; i < 3; i++) pena(c.hat, H(s * 0.1, 0.2, 0.08 - i * 0.05), H(s * (0.165 + i * 0.01), 0.25 + i * 0.012, 0.03 - i * 0.07), 0.02, i % 2 ? shade(M, 1.3) : M, G); chifres(c, OSSO, [[[0.08, 0.26, 0.02], 0.015], [[0.12, 0.33, 0.0], 0.012], [[0.115, 0.39, -0.03], 0.004]]); chifres(c, OSSO, [[[0.12, 0.33, 0.0], 0.0105], [[0.17, 0.355, 0.02], 0.003]]); }, sob: { shirt: M },
    peito: (c) => { habito(c, M, G, 0.62, 0.1, RL); escapulario(c, K, G, 0.52); cadeia(c.collar, [[P("chest2", 0.17, 0.1, -0.04), 0.044], [P("chest2", 0.13, 0.08, 0.1), 0.05], [P("chest", 0.07, 0.08, 0.17), 0.046], [P("chest", 0.055, -0.03, 0.18), 0.038], [P("chest", 0.05, -0.1, 0.175), 0.008]], [R, R, R, RL], 0.02); cadeia(c.collar, [[P("chest2", -0.17, 0.1, -0.04), 0.044], [P("chest2", -0.13, 0.08, 0.1), 0.05], [P("chest2", -0.06, 0.05, 0.14), 0.034]], R, 0.02); sol(0.024, OSSO, V)(c, onTorso(c, "chest", -0.02, 0.0, 1, 0.006)); cinto(c, "#38200f", G, 0.153, K); },
    ombros: (c) => { ombroPele(c, R, RL, 0.9, 0.06, 10); c.pad.push(ell(P("padL", 0.02, 0.022, 0), [0.07, 0.04, 0.076], M, 0.006), paint(ell(P("padL", 0.02, 0.008, 0), [0.17, 0.007, 0.17], G))); },
    maos: { m: K, e: G, mao: "#38200f" }, pernas: { m: D }, pes: { m: "#38200f", alta: true, boca: R, aneis: [G, 1] },
  });
}
// ------------------------------------------------------------------ 38 · Desertor: capelão do rei que ninguém quis seguir
{
  const M = "#26262c", D = "#121216", V = "#8a2a36", VD = "#481821", G = "#a88a4c", A = "#7d7f86";
  traje("desertor", "l", {
    esc: CABELO,
    cab: (c) => { mitra(c, V, G, D, 0.24); c.hat.push(carve(cone(H(0.05, 0.47, 0.1), H(0.12, 0.36, 0.06), 0.03, 0.012, D), 0.006)); for (const [a, b] of [[[-0.05, 0.34, 0.08], [-0.02, 0.29, 0.125]], [[0.05, 0.3, 0.1], [0.03, 0.26, 0.128]]] as [V3, V3][]) c.hat.push(paint(cone(H(...a), H(...b), 0.007, 0.007, D, 0))); }, sob: { shirt: M },
    peito: (c) => { habito(c, M, V, 0.62, 0.104, V); estola(c, V, G, (q, at) => { for (const s of PAR) q.trim.push(cone(mais(at, -0.02 * s, -0.02), mais(at, 0.02 * s, 0.02), 0.006, 0.006, A, 0.001)); }, 0.52); golaAlta(c, VD, G, 0.014); c.trim.push(...[0, 1, 2, 3].map((i) => cone(P("hips", -0.12 + i * 0.08, -0.5, 0.31), P("hips", -0.13 + i * 0.09, -0.58 + (i % 2) * 0.03, 0.33), 0.028, 0.006, i % 2 ? V : M, 0.004, { sz: 0.5 }))); cinto(c, "#2e2219", G, 0.153, null); },
    ombros: (c) => { manto(c, V, G, 1.02); c.pad.push(ell(P("padL", 0.022, 0.03, 0), [0.064, 0.036, 0.07], A, 0.003), carve(ell(P("padL", 0.07, 0.054, 0.04), [0.028, 0.02, 0.028], A), 0.004)); franja(c, [V, VD], 5, 0.09, -0.05); },
    maos: { m: M, e: G, mao: D }, pernas: { m: D }, pes: { m: "#2e2219", ponta: A, e: V },
  });
}
// ================================================================== feitos à mão
{
  const M = "#e6d8b8", D = "#b59f78", K = "#96603a", KD = "#573420", X = "#c25a34", GIZ = "#f4eedd", REM = "#5f7a86", PAU = "#c99a62";
  const ponto = (c: Ctx, x: number, y: number, k = 0.014) => { for (const s of PAR) c.trim.push(cone(onTorso(c, "chest", x - k * s, y - k, 1, 0.002), onTorso(c, "chest", x + k * s, y + k, 1, 0.002), 0.005, 0.005, GIZ, 0.001)); };
  traje("aprendiz", "l", {
    esc: CABELO,
    cab: (c) => { c.hat.push(ell(H(0, 0.24, -0.02), [0.132, 0.085, 0.142], M, 0.012), carve(ell(H(0, 0.12, -0.01), [0.117, 0.078, 0.125], D), 0.006), ring(H(0, 0.198, -0.012), 0.127, 0.0175, K, 0.003, { sz: 1.08 })); for (const x of [-0.05, 0.0, 0.05]) c.hat.push(cone(H(x - 0.012, 0.19, 0.14 - Math.abs(x) * 0.2), H(x + 0.012, 0.208, 0.142 - Math.abs(x) * 0.2), 0.005, 0.005, GIZ, 0.001)); }, sob: { shirt: M },
    peito: (c) => { habito(c, M, D, 0.58, 0.09); escapulario(c, K, KD, 0.48); for (const y of [0.1, 0.05, 0.0, -0.05]) ponto(c, -0.045, y); c.torso.push(paint(box(P("chest", 0.03, 0.02, 0.16), [0.028, 0.026, 0.12], REM, 0.003, [0, 0, 0.1]))); ponto(c, 0.03, 0.02, 0.01); cordao(c, GIZ); c.trim.push(cone(P("hips", 0.12, -0.02, 0.15), P("hips", 0.13, 0.12, 0.17), 0.009, 0.009, PAU, 0.001)); },
    ombros: (c) => { manto(c, X, K, 0.98); for (const z of [0.04, -0.04]) c.pad.push(cone(P("padL", 0.075, 0.022, z), P("padL", 0.09, 0.03, z), 0.015, 0.014, PAU, 0.001)); },
    maos: { m: K, e: M, curta: true }, pernas: { m: "#6f6250" }, pes: { m: KD, boca: K },
  });
}
{
  const M = "#34343c", D = "#1e1e24", P1 = "#d9a02e", PD = "#94651a", G = "#d08048", X = "#f2ead8", A = "#6c7078";
  const compasso = (c: Ctx, at: V3, k = 1) => { for (const s of PAR) c.trim.push(cone(mais(at, 0, 0.026 * k), mais(at, s * 0.022 * k, -0.026 * k), 0.007 * k, 0.003 * k, G, 0.001)); c.trim.push(ell(mais(at, 0, 0.028 * k, 0.003), [0.009 * k, 0.009 * k, 0.007 * k], G, 0)); };
  traje("oficial", "l", {
    esc: CABELO,
    cab: (c) => { c.hat.push(ell(H(0, 0.268, -0.014), [0.158, 0.04, 0.162], P1, 0.014), ell(H(0, 0.222, -0.012), [0.129, 0.045, 0.139], P1, 0.02), carve(ell(H(0, 0.135, -0.01), [0.117, 0.066, 0.125], PD), 0.006), ring(H(0, 0.206, -0.012), 0.129, 0.018, M, 0.003, { sz: 1.07 }), paint(ell(H(0, 0.268, 0), [0.25, 0.006, 0.25], PD)), cone(H(0, 0.206, 0.134), H(0, 0.206, 0.15), 0.024, 0.022, G, 0.001)); compasso({ ...c, trim: c.hat } as Ctx, H(0, 0.206, 0.156), 0.8); }, sob: { shirt: M },
    peito: (c) => { habito(c, M, G, 0.62, 0.1, P1); estola(c, P1, G, (q, at) => compasso(q, at, 0.9), 0.52); lenco(c, X, "#cfc4a8", 0); cinto(c, "#33211a", G, 0.153, "#5c3d2c"); },
    ombros: (c) => { manto(c, P1, G, 1.02, G); c.pad.push(paint(ell(P("padL", 0.004, 0.014, 0), [0.17, 0.006, 0.17], M)), ell(P("padL", 0.026, 0.046, 0), [0.022, 0.014, 0.022], A, 0.002)); },
    maos: { m: "#5c3d2c", e: G, mao: "#33211a" }, pernas: { m: D }, pes: { m: "#5c3d2c", boca: P1, aneis: ["#33211a", 1], fivela: G },
  });
}
{
  const M = "#2b2834", D = "#17151d", G = "#e2b344", X = "#c0342e", B = "#f6f1e6", B2 = "#ded5c4";
  traje("mestre", "l", {
    esc: CABELO,
    cab: (c) => { mitra(c, M, G, X, 0.26); for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; c.hat.push(cone(H(Math.sin(a) * 0.128, 0.196, -0.012 + Math.cos(a) * 0.134), H(Math.sin(a) * 0.156, 0.21, -0.012 + Math.cos(a) * 0.164), 0.022, 0.008, i % 2 ? B : B2, 0.005)); if (i % 3 === 0) c.hat.push(cone(H(Math.sin(a) * 0.152, 0.205, -0.012 + Math.cos(a) * 0.16), H(Math.sin(a) * 0.162, 0.218, -0.012 + Math.cos(a) * 0.17), 0.008, 0.003, NEG, 0)); } for (const s of PAR) c.hat.push(ell(H(s * 0.07, 0.31, 0.085), [0.017, 0.022, 0.012], X, 0)); }, sob: { shirt: M },
    peito: (c) => { habito(c, M, G, 0.68, 0.118, B); estola(c, X, G, sol(0.024, G, B), 0.58); golaPele(c, B2, B, 0.1, 14, 0.36); correnteNo(c, [["chest2", -0.12, 0.03], ["chest", -0.05, 0.02], ["chest", 0, 0.0]], 0.0155, G); correnteNo(c, [["chest2", 0.12, 0.03], ["chest", 0.05, 0.02], ["chest", 0, 0.0]], 0.0155, G); const e = onTorso(c, "chest", 0, -0.026, 1, 0.012); c.trim.push(ell(e, [0.036, 0.036, 0.013], G, 0.002), ell(mais(e, 0, 0, 0.007), [0.026, 0.026, 0.01], X, 0.001), box(mais(e, 0, -0.002, 0.016), [0.005, 0.014, 0.004], G, 0.001), box(mais(e, 0, 0.009, 0.016), [0.013, 0.006, 0.004], G, 0.001)); cinto(c, "#1b1318", G, 0.153, null); },
    ombros: (c) => { manto(c, X, G, 1.08); for (let i = 0; i < 8; i++) { const t = -0.35 + i * 0.55, s = Math.sin(t), k = Math.cos(t); c.pad.push(cone(P("padL", 0.02 + s * 0.088, -0.036, k * 0.1), P("padL", 0.026 + s * 0.11, -0.074, k * 0.12), 0.027, 0.008, i % 2 ? B : B2, 0.005)); } },
    maos: { m: M, e: G, mao: X }, pernas: { m: D }, pes: { m: "#4a3040", ponta: G, e: G },
  });
}
{
  const M = "#f3efe4", P1 = "#2c5fb0", PD = "#1b3c78", G = "#e4b548", X = "#6fa4e0";
  const flor = (out: Ctx["trim"], at: V3, r: number) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; out.push(ell(mais(at, Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62), [r * 0.42, r * 0.42, r * 0.22], P1, 0.001)); } out.push(ell(mais(at, 0, 0, r * 0.12), [r * 0.3, r * 0.3, r * 0.3], G, 0)); };
  // ramo que sobe pela mitra e pela faixa: haste em curva com folhas
  const ramo = (out: Ctx["trim"], p: (t: number) => V3, n = 9) => { for (let i = 0; i < n; i++) { const a = p(i / n), b = p((i + 1) / n); out.push(cone(a, b, 0.0058, 0.0058, P1, 0.001)); if (i % 2) out.push(cone(b, mais(b, i % 4 === 1 ? 0.022 : -0.022, 0.018, 0.002), 0.0095, 0.003, i % 4 === 1 ? X : P1, 0.001)); } };
  traje("obraprima", "l", {
    esc: CABELO,
    cab: (c) => { mitra(c, M, G, P1, 0.28); for (const s of PAR) ramo(c.hat, (t) => { const y = 0.235 + t * 0.17; return H(s * (0.095 - t * 0.066) + Math.sin(t * 9) * 0.012 * s, y, 0.076 - t * 0.05 + (1 - t) * 0.02); }); flor(c.hat, H(0, 0.216, 0.138), 0.036); }, sob: { shirt: M },
    peito: (c) => { habito(c, M, G, 0.7, 0.12, P1); c.torso.push(paint(box(PZ(0), [0.044, 0.42, 0.13], P1, 0.003))); estola(c, P1, G, (q, at) => flor(q.trim, at, 0.001), 0.6); for (const s of PAR) ramo(c.trim, (t) => onTorso(c, "chest", s * (0.125 + Math.sin(t * 8) * 0.012), -0.08 + t * 0.17, 1, 0.002), 8); flor(c.trim, onTorso(c, "chest", 0, 0.03, 1, 0.006), 0.036); golaAlta(c, P1, G, 0.024); cinto(c, PD, G, 0.153, null); },
    ombros: (c) => { manto(c, M, G, 1.08, G); c.pad.push(paint(ell(P("padL", 0.004, -0.018, 0), [0.17, 0.006, 0.17], P1))); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; c.pad.push(ell(P("padL", 0.094, 0.022 + Math.sin(a) * 0.017, 0.03 + Math.cos(a) * 0.017), [0.007, 0.0125, 0.0125], P1, 0.001)); } c.pad.push(ell(P("padL", 0.098, 0.022, 0.03), [0.008, 0.009, 0.009], G, 0)); },
    maos: { m: M, e: G, boca: 0.072, mao: M }, pernas: { m: PD }, pes: { m: P1, e: G, ponta: M },
  });
}

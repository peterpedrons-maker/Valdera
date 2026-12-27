import type { Ctx } from "./gear";
import { FRANJA, FRENTE, H, PAR, aba, aljava, aro, bicos, bolsas, box, brilha, cadeia, calota, carve, casaco, cinto, coifa, cone, copa, corda, corrente, correnteNo, correia, elmo, ell, escarcela, golaAlta, golaPele, laminas, lenco, manga, mangaLonga, manto, nasal, onTorso, ombroPele, orelheiras, paint, pena, penacho, placa, porCima, rebites, ring, saiote, shade, strap, vest, capuz, type Cores, type V3 } from "./oficina";
import { P } from "./rig";
import type { Prim } from "./sculpt";
import { traje } from "./trajes";

// Os trajes FEITOS À MÃO (sim/data/fabrico.ts): quatro obras, uma por degrau da guilda.
//   aprendiz   avental de couro, remendo e ponto torto, metal ainda com marca de martelo
//   oficial    o que viaja pra aprender: mostarda e carvão, cobre, compasso e esquadro no peito
//   mestre     veludo preto, arminho com pinta e a corrente de ouro do ofício
//   obraprima  louça: esmalte branco com ramo azul pintado a mão e filete de ouro

const FT: [number, number][] = [[-0.36, 0.36]], TR: [number, number][] = [[Math.PI - 0.55, Math.PI + 0.55]], FTT = [...FT, ...TR];
const LISO = { shirt: "pele" }, NEG = "#1d1b20";
const soma = (p: V3, x: number, y: number, z = 0): V3 => [p[0] + x, p[1] + y, p[2] + z];
// linha solta que assenta no tronco entre dois pontos do mesmo osso
const risco = (c: Ctx, b: string, a: [number, number], d: [number, number], r: number, col: string, s = 1) => c.trim.push(cone(onTorso(c, b, a[0], a[1], s, r * 0.35), onTorso(c, b, d[0], d[1], s, r * 0.35), r, r, col, 0.001));

// =================================================================== 10 · APRENDIZ
{
  const C: Cores = { m: "#8f8a84", d: "#5e5954", l: "#b9b3aa", g: "#b5793e", p: "#e6d8b8", pd: "#b59f78", k: "#96603a", kd: "#573420", x: "#c25a34" }, GIZ = "#f4eedd", REM = "#5f7a86", PAU = "#c99a62";
  brilha({ ...C, g: "#5e5954" });
  // ponto em xis, grande e torto, de quem está aprendendo
  const xis = (c: Ctx, b: string, x: number, y: number, k = 0.016, col = GIZ) => { risco(c, b, [x - k, y - k], [x + k, y + k], 0.0052, col); risco(c, b, [x - k, y + k * 1.1], [x + k, y - k * 0.9], 0.0052, col); };
  const remendo = (c: Ctx, b: string, x: number, y: number, w: number, h: number, col: string) => {
    c.torso.push(paint(box(P(b, x, y, 0.16), [w, h, 0.12], col, 0.004, [0, 0, 0.09])));
    for (const s of PAR) for (const q of PAR) risco(c, b, [x + s * w * 0.72, y + q * h * 0.5], [x + s * w * 1.25, y + q * h * 0.56], 0.0046, GIZ), risco(c, b, [x + s * w * 0.4, y + q * h * 0.78], [x + s * w * 0.44, y + q * h * 1.3], 0.0046, GIZ);
  };
  // avental: peitilho, alças e a saia da frente com bolso
  const avental = (c: Ctx, m: string, d: string, len = 0.44) => {
    c.torso.push(paint(box(P("chest", 0, -0.045, 0.16), [0.1, 0.13, 0.14], d, 0.02)), paint(box(P("chest", 0, -0.045, 0.16), [0.091, 0.121, 0.14], m, 0.016)));
    for (const s of PAR) for (const f of PAR) strap(c, [["chest2", s * 0.12, 0.1], ["chest", s * 0.075, 0.07]], 0.017, d, f);
    for (const s of PAR) c.trim.push(cone(onTorso(c, "chest", s * 0.082, 0.07, 1, 0.012), onTorso(c, "chest", s * 0.082, 0.07, 1, 0.022), 0.017, 0.016, PAU, 0.001));
    saiote(c, m, d, len, 0.153, 1, 0.13, [[-0.72, 0.72]]);
  };
  const martelo = (c: Ctx) => c.trim.push(cone(P("hips", 0.17, -0.16, 0.09), P("hips", 0.176, 0.05, 0.075), 0.0105, 0.011, PAU, 0.002), box(P("hips", 0.176, 0.065, 0.075), [0.042, 0.02, 0.02], C.d, 0.006, [0, 0.5, 0], 0));
  // marcas de martelo no ferro
  const batido = (out: Prim[], pts: V3[], r = 0.02) => { for (const p of pts) out.push(paint(ell(p, [r, r * 0.85, r], C.l))); };
  traje("aprendiz", "g", {
    esc: FRANJA,
    cab: (c) => { calota(c, C.m, 0.17, 1.04); c.hat.push(paint(box(H(0, 0.28, 0), [0.012, 0.12, 0.3], C.d))); batido(c.hat, [H(0.07, 0.27, 0.09), H(-0.06, 0.25, 0.11), H(0.1, 0.22, 0.03), H(-0.1, 0.27, 0.0), H(-0.02, 0.3, -0.1)]); aro(c, C.k, 0.18, 0.016, 0.13); for (let i = 0; i < 5; i++) { const a = -1 + i * 0.5; c.hat.push(ell(H(Math.sin(a) * 0.145, 0.18, -0.012 + Math.cos(a) * 0.158), [0.009, 0.009, 0.007], C.l, 0)); } orelheiras(c, C.k, 0.04, 0.11); },
    sob: { shirt: C.p }, peito: (c) => { vest(c, C.p); avental(c, C.k, C.kd, 0.4); remendo(c, "chest", 0.05, 0.0, 0.03, 0.026, C.x); for (const [x, y] of [[-0.055, 0.03], [-0.055, -0.02], [-0.055, -0.07]]) xis(c, "chest", x, y); cinto(c, C.kd, C.m, 0.158, null); martelo(c); saiote(c, C.p, C.pd, 0.34, 0.148, 3, 0.1); },
    ombros: (c) => { laminas(c, [C.m, C.d], 1.0, undefined, 0.05); batido(c.pad, [P("padL", 0.05, 0.05, 0.05), P("padL", 0.07, 0.04, -0.03), P("padL", 0.01, 0.065, 0.0)], 0.022); c.pad.push(paint(ell(P("padL", 0.01, -0.034, 0), [0.17, 0.0085, 0.17], C.k))); rebites(c, C.l, -0.03, 0.08, 0.055, 0.011); },
    maos: { m: C.k, e: C.kd, mao: C.kd, placa: C.m }, pernas: { m: "#6f6250", joelho: C.k, aneis: [C.kd, 1] }, pes: { m: C.kd, ponta: C.m, boca: C.k },
  });
  traje("aprendiz", "p", {
    cab: (c) => { calota(c, C.m, 0.19, 1.05, 1.02); coifa(c, "#7f7b78"); c.hat.push(ring(H(0, 0.196, -0.012), 0.146, 0.02, C.m, 0.004, { sz: 1.1 })); nasal(c, C.k, 0.04); batido(c.hat, [H(0.06, 0.29, 0.08), H(-0.08, 0.26, 0.08), H(0.1, 0.24, 0.02)]); for (const y of [0.24, 0.285]) c.hat.push(paint(ell(H(0, y, 0), [0.2, 0.0042, 0.2], C.d))); },
    sob: { shirt: "#7f7b78", pants: "#6f6250" }, peito: (c) => { vest(c, C.p, 1.02); c.torso.push(ell(P("chest2", 0, -0.004, 0.014), [0.214, 0.096, 0.152], C.k, 0.005), ell(P("chest", 0, 0.05, 0.03), [0.194, 0.085, 0.154], C.k, 0.02), paint(ell(P("chest", 0, -0.022, 0), [0.3, 0.008, 0.3], C.kd))); for (const x of [-0.11, -0.055, 0, 0.055, 0.11]) xis(c, "chest", x, 0.02, 0.013); remendo(c, "chest2", -0.075, 0.0, 0.03, 0.024, REM); saiote(c, C.p, C.x, 0.5, 0.15, 2, 0.13); saiote(c, C.k, C.kd, 0.42, 0.155, 1, 0.13, FT); cinto(c, C.kd, C.m, 0.158, null); martelo(c); lenco(c, C.x, shade(C.x, 0.72), 0); },
    ombros: (c) => { c.pad.push(ell(P("padL", 0.008, -0.008, 0), [0.108, 0.074, 0.114], C.k, 0.01), carve(ell(P("padL", 0.022, -0.085, 0), [0.09, 0.052, 0.098], C.k), 0.005), ell(P("padL", 0.028, 0.03, 0), [0.066, 0.036, 0.072], C.m, 0.003)); batido(c.pad, [P("padL", 0.05, 0.06, 0.03), P("padL", 0.06, 0.055, -0.03)], 0.018); for (let i = 0; i < 6; i++) { const t = -0.3 + i * 0.74, s = Math.sin(t), k = Math.cos(t); c.pad.push(cone(P("padL", 0.02 + s * 0.09, -0.028, k * 0.1), P("padL", 0.026 + s * 0.1, -0.055, k * 0.108), 0.006, 0.006, GIZ, 0.001)); } },
    maos: { m: C.k, e: C.p, aneis: [C.kd, 1], mao: C.k }, pernas: { m: "#6f6250", canela: C.k, joelho: C.m, e: C.kd }, pes: { m: C.kd, peito: C.m },
  });
  traje("aprendiz", "c", {
    esc: FRANJA,
    // lenço de cabeça amarrado atrás, com o giz na orelha
    cab: (c) => { calota(c, C.x, 0.16, 1.06); c.hat.push(paint(box(H(0, 0.26, 0), [0.3, 0.008, 0.3], shade(C.x, 0.8), 0.001, [0.3, 0, 0]))); for (const [x, z] of [[0.05, 0.1], [-0.06, 0.09], [0.09, 0.02], [-0.02, 0.05], [-0.1, -0.02]]) c.hat.push(paint(ell(H(x, 0.27, z), [0.012, 0.05, 0.012], GIZ))); c.hat.push(ell(H(0, 0.13, -0.17), [0.03, 0.026, 0.024], C.x, 0.004)); for (const s of PAR) cadeia(c.hat, [[H(s * 0.01, 0.13, -0.18), 0.014], [H(s * 0.05, 0.07, -0.21), 0.026], [H(s * 0.07, -0.02, -0.2), 0.006]], C.x, 0.004); c.hat.push(cone(H(0.128, 0.13, -0.03), H(0.132, 0.15, 0.09), 0.0085, 0.0085, GIZ, 0.001)); },
    sob: { shirt: C.p }, peito: (c) => { vest(c, C.p); avental(c, C.k, C.kd, 0.36); remendo(c, "chest", -0.035, 0.0, 0.026, 0.022, REM); xis(c, "chest", 0.045, 0.02, 0.013); xis(c, "chest", 0.045, -0.03, 0.013); aljava(c, C.k, C.kd, C.pd, [GIZ, C.x, GIZ]); manga(c, C.p, C.pd, 1.08); cinto(c, C.kd, C.m, 0.142, C.k); saiote(c, C.p, C.pd, 0.34, 0.136, 4, 0.1); },
    ombros: (c) => { c.pad.push(ell(P("padL", 0.004, -0.012, 0), [0.088, 0.054, 0.092], C.k, 0.012), carve(ell(P("padL", 0.018, -0.07, 0), [0.076, 0.045, 0.082], C.k), 0.006), paint(ell(P("padL", 0.02, -0.032, 0), [0.17, 0.008, 0.17], C.kd))); corda(c.pad, "padL", 0.004, 0.09, 0.0085, GIZ, 1.04, 0, 16); },
    maos: { m: C.k, tiras: C.p }, pernas: { m: "#7a6a52", joelho: C.x, aneis: [C.kd, 1] }, pes: { m: C.k, alta: true, boca: C.kd, aneis: [C.p, 2] },
  });
  traje("aprendiz", "b", {
    esc: { locks: true },
    // óculos de couro na testa e tira de pele
    cab: (c) => { c.hat.push(ring(H(0, 0.178, -0.012), 0.128, 0.0185, C.kd, 0.004, { sz: 1.12 })); for (const s of PAR) c.hat.push(cone(H(s * 0.045, 0.19, 0.12), H(s * 0.05, 0.198, 0.168), 0.036, 0.036, C.k, 0.003), cone(H(s * 0.05, 0.198, 0.16), H(s * 0.051, 0.199, 0.175), 0.027, 0.027, "#8fc4cc", 0.001), ring(H(s * 0.05, 0.198, 0.166), 0.032, 0.006, C.m, 0.001)); c.hat.push(cone(H(-0.02, 0.196, 0.15), H(0.02, 0.196, 0.15), 0.01, 0.01, C.m, 0.001)); },
    aberto: true, sob: LISO, peito: (c) => { for (const s of PAR) for (const f of PAR) strap(c, [["chest2", s * 0.12, 0.09], ["chest", s * 0.09, 0.02], ["spine", s * 0.08, 0.04]], 0.02, C.kd, f); porCima(c, () => c.torso.push(ell(P("chest", 0, -0.03, 0.05), [0.13, 0.085, 0.13], C.k, 0.003), ell(P("spine", 0, 0.04, 0.02), [0.146, 0.09, 0.13], C.k, 0.02))); remendo(c, "chest", 0.05, -0.05, 0.03, 0.026, C.x); xis(c, "chest", -0.05, -0.03, 0.016); xis(c, "spine2", -0.05, 0.01, 0.016); saiote(c, C.k, C.kd, 0.42, 0.158, 1, 0.13, [[-0.8, 0.8]]); saiote(c, "#7a6a52", C.kd, 0.24, 0.15, 5, 0.1); cinto(c, C.kd, C.m, 0.164, null); martelo(c); },
    ombros: (c) => { ombroPele(c, "#a88a62", "#7e6242", 0.98, 0.075, 10); c.pad.push(ell(P("padL", 0.02, 0.026, 0), [0.07, 0.036, 0.074], C.k, 0.003), paint(ell(P("padL", 0.02, 0.018, 0), [0.17, 0.005, 0.17], GIZ))); },
    maos: { m: C.k, e: C.kd, aneis: [C.p, 2] }, pernas: { m: "#6f6250", joelho: C.k, tiras: C.p }, pes: { m: C.kd, ponta: C.m, pelo: ["#a88a62", "#7e6242"] },
  });
  traje("aprendiz", "m", {
    esc: { hair: true, locks: true, fringe: true },
    // boina de pano com pena de escrever
    cab: (c) => { c.hat.push(ell(H(-0.02, 0.25, -0.02), [0.168, 0.05, 0.165], C.x, 0.02), ell(H(0, 0.215, -0.012), [0.128, 0.045, 0.138], C.x, 0.02), carve(ell(H(0, 0.135, -0.01), [0.116, 0.066, 0.124], C.x), 0.006), ring(H(0, 0.2, -0.012), 0.126, 0.014, C.kd, 0.003, { sz: 1.08 }), ell(H(-0.02, 0.302, -0.02), [0.014, 0.018, 0.014], C.kd, 0.004)); pena(c.hat, H(0.12, 0.2, -0.01), H(0.2, 0.41, -0.13), 0.03, GIZ, "#5f7a86"); },
    sob: { shirt: C.p }, peito: (c) => { vest(c, "#a8875c"); c.torso.push(paint(box(P("chest", 0, 0, 0.16), [0.04, 0.4, 0.1], C.p, 0.003))); for (const y of [0.08, 0.02, -0.04]) c.trim.push(cone(onTorso(c, "chest", 0.05, y, 1, 0.004), onTorso(c, "chest", 0.05, y, 1, 0.014), 0.014, 0.013, PAU, 0.001)), risco(c, "chest", [-0.04, y], [0.05, y], 0.0052, C.kd); mangaLonga(c, C.p, C.pd, 0.092, "#a8875c"); saiote(c, "#a8875c", C.kd, 0.6, 0.146, 3, 0.15); saiote(c, C.k, C.kd, 0.44, 0.152, 1, 0.14, FT); cinto(c, C.kd, C.m, 0.152, null); bolsas(c, C.k, C.kd, [-0.75]); lenco(c, C.p, C.pd, 0); c.trim.push(...[0, 1, 2].map((i) => cone(P("hips", 0.12 + i * 0.022, 0.02, 0.15 - i * 0.01), P("hips", 0.13 + i * 0.026, 0.13 + (i % 2) * 0.02, 0.17 - i * 0.012), 0.008, 0.008, [GIZ, PAU, C.x][i], 0.001))); remendo(c, "spine2", -0.085, 0.0, 0.026, 0.026, REM); },
    ombros: (c) => { manto(c, "#a8875c", C.kd, 0.98); corda(c.pad, "padL", -0.045, 0.082, 0.008, GIZ, 1.1, 0, 14); },
    maos: { m: C.k, e: C.p, curta: true }, pernas: { m: "#6f6250" }, pes: { m: C.kd, boca: C.k },
  });
}

// =================================================================== 20 · OFICIAL
{
  const C: Cores = { m: "#6c7078", d: "#3c3f47", l: "#a3a8b0", g: "#d08048", p: "#d9a02e", pd: "#94651a", k: "#5c3d2c", kd: "#33211a", x: "#f2ead8" }, CARV = "#34343c";
  brilha(C);
  // compasso aberto sobre o esquadro
  const insignia = (c: Ctx, b = "chest", y = 0.045, k = 1, x = 0) => {
    const q = (dx: number, dy: number, l = 0.006) => onTorso(c, b, x + dx * k, y + dy * k, 1, l);
    c.trim.push(cone(q(-0.055, 0.0), q(0, -0.05), 0.0095 * k, 0.0095 * k, C.x, 0.001), cone(q(0.055, 0.0), q(0, -0.05), 0.0095 * k, 0.0095 * k, C.x, 0.001));
    for (const s of PAR) c.trim.push(cone(q(0, 0.05, 0.014), q(s * 0.05, -0.05, 0.014), 0.0115 * k, 0.005 * k, C.g, 0.001));
    c.trim.push(ell(q(0, 0.054, 0.016), [0.017 * k, 0.017 * k, 0.012 * k], C.g, 0.001), ell(q(0, 0.054, 0.024), [0.007 * k, 0.007 * k, 0.007 * k], C.kd, 0));
  };
  const trouxa = (c: Ctx) => { // manta enrolada nas costas, amarrada
    const y = 0.05, z = -0.2;
    c.trim.push(cone(P("chest", -0.17, y, z), P("chest", 0.17, y, z), 0.056, 0.056, C.x, 0.01));
    for (const x of [-0.1, 0.1]) c.trim.push(cone(P("chest", x - 0.012, y, z), P("chest", x + 0.012, y, z), 0.062, 0.062, C.k, 0.002));
  };
  traje("oficial", "g", {
    cab: (c) => { elmo(c, C.m, "aberto"); aba(c, C.m, 0.19, 0.02, 0.21, 1.06, C.d); c.hat.push(paint(ell(H(0, 0.222, 0), [0.25, 0.0085, 0.25], C.g)), cone(H(0, 0.33, -0.1), H(0, 0.235, 0.12), 0.013, 0.013, C.g, 0.01)); for (const s of PAR) c.hat.push(ell(H(s * 0.132, 0.14, 0.0), [0.012, 0.024, 0.024], C.g, 0.002)); },
    sob: { shirt: C.p }, peito: (c) => { placa(c, C.m, C.d, C.l, "ganso"); insignia(c, "chest", 0.05, 1.05); c.torso.push(paint(ell(P("chest", 0, -0.052, 0), [0.3, 0.009, 0.3], C.g))); golaAlta(c, C.d, C.g); cinto(c, C.kd, C.g, 0.164, null); escarcela(c, [C.m, C.d], 2); saiote(c, C.p, C.kd, 0.42, 0.146, 5, 0.12); trouxa(c); },
    ombros: (c) => { c.pad.push(ell(P("padL", 0.012, -0.004, 0), [0.122, 0.084, 0.124], C.m, 0.01), carve(ell(P("padL", 0.026, -0.09, 0), [0.1, 0.058, 0.104], C.m), 0.005), paint(ell(P("padL", 0.012, -0.036, 0), [0.17, 0.0115, 0.17], C.g)), cone(P("padL", 0.03, 0.075, 0.075), P("padL", 0.03, 0.075, -0.075), 0.014, 0.014, C.g, 0.012)); c.pad.push(ell(P("padL", 0.06, -0.075, 0), [0.09, 0.034, 0.1], C.p, 0.002), carve(ell(P("padL", 0.045, -0.118, 0), [0.084, 0.04, 0.092], C.p), 0.004)); },
    maos: { m: C.m, e: C.g, boca: 0.078, placa: C.d, mao: C.k }, pernas: { m: CARV, coxa: undefined, canela: C.m, joelho: C.l, e: C.g }, pes: { m: C.k, peito: C.m, ponta: C.m, e: C.g },
  });
  traje("oficial", "p", {
    cab: (c) => { elmo(c, C.m, "barbute"); c.hat.push(paint(ell(H(0, 0.05, 0), [0.2, 0.011, 0.2], C.g)), paint(ell(H(0, 0.205, 0), [0.2, 0.01, 0.2], C.g)), paint(box(H(0, 0.27, 0), [0.0125, 0.065, 0.3], C.g, 0.001))); pena(c.hat, H(0.12, 0.2, -0.04), H(0.19, 0.41, -0.17), 0.034, C.p, C.x); pena(c.hat, H(0.12, 0.19, -0.06), H(0.21, 0.32, -0.19), 0.028, C.x, C.p); c.hat.push(ell(H(0.13, 0.19, -0.04), [0.012, 0.024, 0.024], C.g, 0.002)); },
    sob: { shirt: "#7b7f88", pants: "#7b7f88" }, peito: (c) => { vest(c, C.p, 1.02); c.torso.push(paint(box(P("chest", 0.25, -0.05, 0), [0.25, 0.5, 0.5], CARV, 0.001))); saiote(c, C.p, C.g, 0.54, 0.15, 2, 0.14); saiote(c, CARV, C.g, 0.48, 0.156, 2, 0.14, [[0.0, 0.7]]); insignia(c, "chest", 0.045, 1.15); cinto(c, C.kd, C.g, 0.158, C.k); lenco(c, C.x, "#cfc4a8", 0); },
    ombros: (c) => { laminas(c, [C.m, C.d, C.m], 1.02, C.g, 0.044); },
    maos: { m: C.m, e: C.g, boca: 0.074, mao: C.k, dorso: C.d }, pernas: { m: "#7b7f88", canela: C.m, joelho: C.g }, pes: { m: C.d, peito: C.m, e: C.g },
  });
  traje("oficial", "c", {
    esc: FRANJA,
    // chapéu de aba virada de um lado
    cab: (c) => { copa(c, CARV, [[0, 0.21, -0.012, 0.126], [0, 0.29, -0.016, 0.112], [0, 0.32, -0.016, 0.07]], 0.02); aba(c, CARV, 0.205, 0.012, 0.212, 1.04, C.pd); c.hat.push(ring(H(0, 0.226, -0.012), 0.126, 0.013, C.p, 0.003, { sz: 1.08 }), ell(H(0.125, 0.25, 0.02), [0.05, 0.062, 0.12], CARV, 0.02), ell(H(0.166, 0.25, 0.03), [0.01, 0.02, 0.02], C.g, 0.001)); pena(c.hat, H(0.15, 0.24, 0.0), H(0.17, 0.44, -0.18), 0.03, C.p, C.x); },
    sob: { shirt: C.x }, peito: (c) => { vest(c, C.p); casaco(c, C.p, C.pd, C.g, 4); c.torso.push(ell(P("spine", 0, 0.02, 0.01), [0.126, 0.07, 0.121], CARV, 0.004)); insignia(c, "chest2", 0.0, 0.62, -0.085); aljava(c, C.k, C.kd, C.g, [C.x, C.p, C.x]); correia(c, C.kd, 0.015); mangaLonga(c, C.p, C.g, 0.062); cinto(c, C.kd, C.g, 0.14, C.k); saiote(c, C.p, C.pd, 0.4, 0.138, 2, 0.13, [[0.45, Math.PI * 2 - 0.45]]); lenco(c, C.x, "#cfc4a8", 0.12); },
    ombros: (c) => { c.pad.push(ell(P("padL", 0.004, -0.01, 0), [0.092, 0.058, 0.097], CARV, 0.012), carve(ell(P("padL", 0.018, -0.07, 0), [0.078, 0.046, 0.084], CARV), 0.006), paint(ell(P("padL", 0.018, -0.03, 0), [0.17, 0.009, 0.17], C.g))); rebites(c, C.g, 0.026, 0.03, 0.045, 0.011); },
    maos: { m: C.k, e: C.g, mao: C.kd }, pernas: { m: CARV, joelho: C.k }, pes: { m: C.k, alta: true, boca: C.p, aneis: [C.kd, 2], fivela: C.g },
  });
  traje("oficial", "b", {
    esc: { locks: true },
    // faixa grossa na testa, ponta pro lado, e brinco de compasso
    cab: (c) => { c.hat.push(ring(H(0, 0.186, -0.012), 0.126, 0.027, C.p, 0.004, { sz: 1.12 }), ring(H(0, 0.21, -0.014), 0.12, 0.018, CARV, 0.004, { sz: 1.12 }), ell(H(0.132, 0.18, -0.03), [0.024, 0.03, 0.03], C.p, 0.004)); cadeia(c.hat, [[H(0.136, 0.17, -0.04), 0.014], [H(0.18, 0.1, -0.08), 0.03], [H(0.19, 0.0, -0.09), 0.008]], C.p, 0.004); cadeia(c.hat, [[H(0.136, 0.17, -0.05), 0.012], [H(0.15, 0.08, -0.11), 0.026], [H(0.14, 0.0, -0.13), 0.007]], CARV, 0.004); c.hat.push(cone(H(0, 0.186, 0.135), H(0, 0.186, 0.152), 0.026, 0.024, C.g, 0.001)); },
    aberto: true, sob: LISO, peito: (c) => { vest(c, CARV, 1.02); for (const q of PAR) c.torso.push(paint(cone(P("chest2", q * 0.03, 0.13, 0.12), P("spine", 0, -0.01, 0.16), 0.075, 0.062, c.a.skin, 0))); for (const s of PAR) for (const [b, y] of [["chest", 0.07], ["chest", 0.0], ["spine2", 0.02]] as const) c.trim.push(ell(onTorso(c, b, s * 0.1, y, 1, 0.005), [0.013, 0.013, 0.009], C.g, 0)); trouxa(c); correia(c, C.k, 0.021); insignia(c, "chest", 0.02, 0.85, 0.02); cinto(c, C.kd, C.g, 0.166, C.k); saiote(c, C.p, C.pd, 0.38, 0.15, 5, 0.13); saiote(c, CARV, C.g, 0.44, 0.156, 1, 0.13, FT); },
    ombros: (c) => { c.pad.push(ell(P("padL", 0.01, -0.006, 0), [0.108, 0.07, 0.114], C.k, 0.01), carve(ell(P("padL", 0.024, -0.082, 0), [0.092, 0.054, 0.098], C.k), 0.005), ell(P("padL", 0.026, 0.028, 0), [0.078, 0.04, 0.084], C.m, 0.003), paint(ell(P("padL", 0.02, -0.042, 0), [0.17, 0.01, 0.17], C.g))); bicos(c, C.g, [[[0.05, 0.05, 0.0], [0.09, 0.12, 0], 0.02]]); },
    maos: { m: C.k, e: C.g, aneis: [C.p, 2] }, pernas: { m: CARV, joelho: C.m, aneis: [C.k, 2] }, pes: { m: C.k, alta: true, boca: CARV, ponta: C.m, aneis: [C.g, 1] },
  });
  traje("oficial", "m", {
    esc: { hair: true, locks: true, fringe: true },
    // cartola mole de viagem, com régua na fita
    cab: (c) => { copa(c, C.p, [[0, 0.2, -0.012, 0.127], [0.01, 0.31, -0.02, 0.112], [0.035, 0.41, -0.035, 0.118], [0.04, 0.43, -0.035, 0.09]], 0.016); aba(c, C.p, 0.215, 0.026, 0.216, 1, CARV); c.hat.push(ring(H(0.002, 0.235, -0.013), 0.126, 0.02, CARV, 0.003, { sz: 1.06 }), box(H(0.108, 0.3, 0.07), [0.012, 0.09, 0.004], C.x, 0.002, [0, 0.95, -0.12], 0)); for (let i = 0; i < 4; i++) c.hat.push(box(H(0.106 + i * 0.0035, 0.25 + i * 0.034, 0.078), [0.007, 0.003, 0.004], C.kd, 0.001, [0, 0.95, -0.12], 0)); },
    sob: { shirt: C.x }, peito: (c) => { vest(c, CARV); c.torso.push(paint(box(P("chest", 0, 0, 0.16), [0.05, 0.4, 0.1], C.p, 0.003))); casaco(c, CARV, C.d, C.g, 4); insignia(c, "chest2", 0.0, 0.66, -0.09); mangaLonga(c, CARV, C.g, 0.096, C.p); lenco(c, C.x, "#cfc4a8", 0.14); cinto(c, C.kd, C.g, 0.15, null); bolsas(c, C.k, C.kd, [-0.7, 0.8]); saiote(c, CARV, C.g, 0.62, 0.146, 2, 0.16); saiote(c, C.p, C.pd, 0.5, 0.15, 2, 0.15, [[-0.22, 0.22]]); trouxa(c); },
    ombros: (c) => { manto(c, C.p, C.g, 1.02, C.g); c.pad.push(paint(ell(P("padL", 0.006, 0.01, 0), [0.17, 0.006, 0.17], CARV))); },
    maos: { m: C.k, e: C.g, mao: C.k }, pernas: { m: CARV }, pes: { m: C.k, boca: C.p, fivela: C.g, aneis: [C.kd, 1] },
  });
}

// =================================================================== 30 · MESTRE
{
  const C: Cores = { m: "#c9ced6", d: "#7f8896", l: "#eef2f6", g: "#e2b344", p: "#2b2834", pd: "#17151d", k: "#4a3040", kd: "#1b1318", x: "#c0342e" }, ARM = "#f6f1e6", ARM2 = "#ded5c4";
  brilha(C);
  // gola de arminho: pelo branco e as pintas pretas
  const arminho = (c: Ctx, len = 0.12, abre = 0.42) => { golaPele(c, ARM2, ARM, len, 14, abre); for (const [x, y, z] of [[0.13, 0.095, 0.1], [-0.13, 0.095, 0.1], [0.19, 0.08, 0.02], [-0.19, 0.08, 0.02], [0.08, 0.075, 0.145], [-0.08, 0.075, 0.145]] as V3[]) c.collar.push(cone(P("chest2", x, y, z), P("chest2", x * 1.06, y - 0.034, z * 1.08), 0.0095, 0.003, NEG, 0.001)); };
  // a corrente do ofício: medalhões e o selo no meio do peito
  const colar = (c: Ctx, y = 0.0) => {
    const pts: [string, number, number][] = [["chest2", -0.13, 0.05], ["chest2", -0.085, -0.02], ["chest", 0, y], ["chest2", 0.085, -0.02], ["chest2", 0.13, 0.05]];
    correnteNo(c, pts, 0.0165, C.g);
    const e = onTorso(c, "chest", 0, y - 0.024, 1, 0.012);
    c.trim.push(ell(e, [0.038, 0.038, 0.013], C.g, 0.002), ell(soma(e, 0, 0, 0.007), [0.027, 0.027, 0.01], C.x, 0.001), box(soma(e, 0, -0.002, 0.016), [0.005, 0.015, 0.004], C.g, 0.001, [0, 0, 0], 0), box(soma(e, 0, 0.01, 0.016), [0.014, 0.0065, 0.004], C.g, 0.001, [0, 0, 0], 0)); // o selo é um martelo
  };
  const pinta = (out: Prim[], b: string, l: V3[]) => { for (const p of l) out.push(cone(P(b, ...p), P(b, p[0] * 1.08, p[1] - 0.032, p[2] * 1.08), 0.0095, 0.003, NEG, 0.001)); };
  const ombroArm = (c: Ctx, B = 1, len = 0.07) => { ombroPele(c, ARM2, ARM, B, len, 11); pinta(c.pad, "padL", [[0.1, 0.01, 0.05], [0.115, 0.01, -0.02], [0.07, 0.012, 0.095], [0.08, 0.01, -0.085]]); };
  traje("mestre", "g", {
    cab: (c) => { elmo(c, C.m, "fenda"); c.hat.push(cone(H(0, 0.08, 0.1), H(0, 0.052, 0.142), 0.078, 0.05, C.m, 0.03), carve(ell(H(0, 0.13, 0.17), [0.092, 0.0125, 0.1], C.d), 0.002), paint(ell(H(0, 0.188, 0), [0.22, 0.011, 0.22], C.g)), paint(box(H(0, 0.27, -0.02), [0.013, 0.07, 0.3], C.g, 0.001))); for (const s of PAR) { c.hat.push(cone(H(s * 0.128, 0.15, 0.02), H(s * 0.148, 0.15, 0.02), 0.03, 0.026, C.g, 0.002)); for (const y of [0.04, 0.065]) c.hat.push(paint(ell(H(s * 0.03, y, 0.18), [0.006, 0.005, 0.05], NEG))); } penacho(c, C.x, C.pd); },
    sob: { shirt: C.p }, peito: (c) => { placa(c, C.m, C.d, C.l, "globo"); for (const x of [-0.09, -0.045, 0.045, 0.09]) c.torso.push(paint(cone(P("chest", x * 0.7, -0.05, 0.16), P("chest2", x * 1.5, 0.05, 0.13), 0.0045, 0.0045, C.d, 0))); colar(c, 0.01); golaAlta(c, C.m, C.g, 0.01); cinto(c, C.kd, C.g, 0.166, null); escarcela(c, [C.m, C.l, C.d], 3); saiote(c, C.p, C.g, 0.46, 0.146, 2, 0.13, FTT); },
    ombros: (c) => { laminas(c, [C.m, C.l, C.m], 1.1, C.g, 0.045); ombroGola(c); },
    maos: { m: C.m, e: C.g, boca: 0.082, placa: C.l, mao: C.p, dorso: C.m }, pernas: { m: C.p, coxa: C.m, canela: C.m, joelho: C.l, e: C.g }, pes: { m: C.d, peito: C.m, ponta: C.l, bico: 0.02, e: C.g },
  });
  // aro de arminho por dentro da ombreira de placas
  function ombroGola(c: Ctx) { for (let i = 0; i < 7; i++) { const t = -1.1 + i * 0.36; c.pad.push(cone(P("padL", -0.03, 0.055, Math.sin(t) * 0.085), P("padL", 0.01, 0.1 - Math.abs(Math.sin(t)) * 0.03, Math.sin(t) * 0.1), 0.026, 0.008, i % 2 ? ARM : ARM2, 0.006)); } }
  traje("mestre", "p", {
    cab: (c) => { elmo(c, C.m, "aberto"); c.hat.push(paint(ell(H(0, 0.196, 0), [0.2, 0.0125, 0.2], C.g))); for (let i = 0; i < 9; i++) { const a = -1.9 + i * 0.475; c.hat.push(cone(H(Math.sin(a) * 0.12, 0.21, -0.012 + Math.cos(a) * 0.13), H(Math.sin(a) * 0.15, 0.245, -0.012 + Math.cos(a) * 0.162), 0.026, 0.008, i % 2 ? ARM : ARM2, 0.006)); } c.hat.push(ell(H(0, 0.29, -0.016), [0.112, 0.062, 0.122], C.p, 0.01), cone(H(0, 0.34, -0.016), H(0, 0.37, -0.016), 0.02, 0.012, C.g, 0.002)); },
    sob: { shirt: "#7f8896", pants: "#7f8896" }, peito: (c) => { vest(c, C.p, 1.02); saiote(c, C.p, C.g, 0.58, 0.15, 2, 0.15); c.torso.push(ell(P("chest2", 0, -0.004, 0.014), [0.212, 0.096, 0.15], C.m, 0.004), ell(P("chest", 0, 0.05, 0.028), [0.19, 0.09, 0.15], C.m, 0.02), paint(ell(P("chest", 0, -0.026, 0), [0.3, 0.0095, 0.3], C.g))); arminho(c, 0.1); colar(c, 0.02); cinto(c, C.kd, C.g, 0.16, null); saiote(c, C.x, C.g, 0.5, 0.156, 2, 0.15, [[-0.18, 0.18]]); },
    ombros: (c) => { c.pad.push(ell(P("padL", 0.012, -0.004, 0), [0.122, 0.086, 0.126], C.m, 0.01), carve(ell(P("padL", 0.026, -0.092, 0), [0.1, 0.06, 0.106], C.m), 0.005), paint(ell(P("padL", 0.012, -0.042, 0), [0.17, 0.012, 0.17], C.g)), paint(ell(P("padL", 0.012, 0.03, 0), [0.17, 0.006, 0.17], C.g)), ell(P("padL", 0.06, 0.052, 0), [0.024, 0.022, 0.024], C.x, 0.002), ring(P("padL", 0.058, 0.05, 0), 0.026, 0.007, C.g, 0.002)); ombroGola(c); },
    maos: { m: C.m, e: C.g, boca: 0.078, mao: C.p, dorso: C.m }, pernas: { m: "#7f8896", canela: C.m, joelho: C.g, e: C.g }, pes: { m: C.m, peito: C.l, e: C.g },
  });
  traje("mestre", "c", {
    esc: FRENTE,
    cab: (c) => { capuz(c, C.p, C.pd, { bico: 0.02, gola: false }); for (let i = 0; i < 13; i++) { const a = -2.3 + (i * 4.6) / 12, s = Math.sin(a), k = Math.cos(a); c.hat.push(cone(H(s * 0.108, 0.1 + k * 0.122, 0.09), H(s * 0.13, 0.1 + k * 0.146, 0.122), 0.027, 0.009, i % 2 ? ARM : ARM2, 0.005)); if (i % 3 === 1) c.hat.push(cone(H(s * 0.128, 0.1 + k * 0.142, 0.118), H(s * 0.138, 0.1 + k * 0.155, 0.13), 0.008, 0.003, NEG, 0)); } c.hat.push(ell(H(0, 0.272, 0.1), [0.016, 0.02, 0.012], C.g, 0.001)); },
    sob: { shirt: C.p }, peito: (c) => { vest(c, C.p); c.torso.push(ell(P("spine2", 0, 0.015, 0.012), [0.138, 0.066, 0.129], C.k, 0.004), ell(P("spine", 0, 0.02, 0.01), [0.125, 0.06, 0.12], C.k, 0.02)); for (let i = 0; i < 4; i++) for (const s of PAR) risco(c, "spine2", [-0.026 * s, 0.06 - i * 0.04], [0.026 * s, 0.085 - i * 0.04], 0.005, C.g); colar(c, 0.02); aljava(c, C.k, C.kd, C.g, [C.x, ARM, C.x, ARM]); mangaLonga(c, C.p, C.g, 0.064); cinto(c, C.kd, C.g, 0.14, C.k); saiote(c, C.p, C.g, 0.46, 0.138, 4, 0.14, [[0.5, Math.PI * 2 - 0.5]]); },
    ombros: (c) => ombroArm(c, 0.86, 0.06),
    maos: { m: C.k, e: C.g, pelo: [ARM2, ARM], mao: C.kd }, pernas: { m: C.pd, joelho: C.k, e: C.g }, pes: { m: C.k, alta: true, boca: ARM, aneis: [C.g, 1], pelo: [ARM2, ARM] },
  });
  traje("mestre", "b", {
    esc: { hair: true, locks: true, fringe: true },
    // gorro alto de arminho com broche
    cab: (c) => { c.hat.push(ell(H(0, 0.245, -0.014), [0.128, 0.09, 0.138], C.p, 0.01), carve(ell(H(0, 0.13, -0.01), [0.118, 0.068, 0.126], C.p), 0.006)); for (const [y, R, n] of [[0.2, 0.13, 16], [0.232, 0.126, 14]] as [number, number, number][]) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + y * 9, s = Math.sin(a), k = Math.cos(a); c.hat.push(cone(H(s * R, y, -0.012 + k * R * 1.08), H(s * (R + 0.034), y + 0.022, -0.012 + k * (R * 1.08 + 0.034)), 0.026, 0.009, i % 2 ? ARM : ARM2, 0.006)); if (i % 4 === 0) c.hat.push(cone(H(s * (R + 0.03), y + 0.01, -0.012 + k * (R * 1.08 + 0.03)), H(s * (R + 0.044), y + 0.03, -0.012 + k * (R * 1.08 + 0.044)), 0.0085, 0.003, NEG, 0)); } c.hat.push(cone(H(0, 0.225, 0.16), H(0, 0.227, 0.182), 0.024, 0.021, C.g, 0.001), ell(H(0, 0.227, 0.184), [0.013, 0.013, 0.008], C.x, 0)); },
    aberto: true, sob: LISO, peito: (c) => { arminho(c, 0.15, 0.55); for (const s of PAR) for (const f of PAR) strap(c, [["chest2", s * 0.12, 0.09], ["chest", s * 0.07, 0.02], ["spine", s * 0.09, 0.04]], 0.019, C.k, f); colar(c, -0.01); c.torso.push(ell(P("spine", 0, 0.0, 0.007), [0.15, 0.08, 0.125], C.p, 0.006), paint(ell(P("spine", 0, 0.05, 0), [0.3, 0.008, 0.3], C.g))); cinto(c, C.kd, C.g, 0.168, C.k); saiote(c, C.p, C.g, 0.4, 0.152, 4, 0.13); saiote(c, C.x, C.g, 0.44, 0.157, 1, 0.13, [[-0.24, 0.24]]); },
    ombros: (c) => { ombroArm(c, 1.12, 0.1); c.pad.push(ell(P("padL", 0.03, 0.04, 0), [0.066, 0.034, 0.07], C.m, 0.003), paint(ell(P("padL", 0.03, 0.026, 0), [0.17, 0.007, 0.17], C.g))); },
    maos: { m: C.k, e: C.g, placa: C.m, pelo: [ARM2, ARM] }, pernas: { m: C.p, joelho: C.m, pelo: [ARM2, ARM] }, pes: { m: C.k, alta: true, ponta: C.m, aneis: [C.g, 2] },
  });
  traje("mestre", "m", {
    esc: { hair: true, locks: true, fringe: true },
    // barrete de mestre: quatro pontas e borla dourada
    cab: (c) => { copa(c, C.p, [[0, 0.2, -0.012, 0.127], [0, 0.28, -0.014, 0.122]], 0.012); c.hat.push(box(H(0, 0.335, -0.014), [0.165, 0.012, 0.165], C.p, 0.01, [0, Math.PI / 4, 0], 0.02), ring(H(0, 0.206, -0.012), 0.13, 0.018, C.g, 0.003, { sz: 1.06 }), ell(H(0, 0.352, -0.014), [0.018, 0.012, 0.018], C.g, 0.002)); corrente(c.hat, [H(0, 0.354, -0.01), H(0.1, 0.352, 0.08), H(0.128, 0.33, 0.106)], 0.0075, C.g); cadeia(c.hat, [[H(0.13, 0.33, 0.108), 0.012], [H(0.132, 0.29, 0.112), 0.02], [H(0.132, 0.235, 0.112), 0.024]], C.g, 0.002); },
    sob: { shirt: C.p }, peito: (c) => { vest(c, C.p); c.torso.push(paint(box(P("chest", 0, 0, 0.16), [0.04, 0.4, 0.1], C.x, 0.003))); for (const s of PAR) c.torso.push(paint(box(P("chest", s * 0.05, 0, 0.16), [0.009, 0.4, 0.1], C.g, 0.001))); arminho(c, 0.11, 0.36); colar(c, 0.01); mangaLonga(c, C.p, C.g, 0.12, ARM); cinto(c, C.kd, C.g, 0.15, null); saiote(c, C.p, C.g, 0.66, 0.146, 6, 0.17); saiote(c, C.x, C.g, 0.6, 0.151, 2, 0.17, [[-0.2, 0.2]]); },
    ombros: (c) => { manto(c, C.p, C.g, 1.06); for (let i = 0; i < 8; i++) { const t = -0.35 + i * 0.55, s = Math.sin(t), k = Math.cos(t); c.pad.push(cone(P("padL", 0.02 + s * 0.086, -0.036, k * 0.098), P("padL", 0.026 + s * 0.108, -0.075, k * 0.118), 0.027, 0.008, i % 2 ? ARM : ARM2, 0.005)); } pinta(c.pad, "padL", [[0.112, -0.045, 0.05], [0.12, -0.045, -0.03], [0.08, -0.045, 0.1]]); },
    maos: { m: C.p, e: C.g, mao: ARM }, pernas: { m: C.pd }, pes: { m: C.k, ponta: C.g, e: C.g, bico: 0.03 },
  });
}

// =================================================================== 40 · OBRA-PRIMA
{
  const C: Cores = { m: "#f3efe4", d: "#b9c4d6", l: "#fffdf6", g: "#e4b548", p: "#2c5fb0", pd: "#1b3c78", k: "#7a5238", kd: "#3c281c", x: "#6fa4e0" };
  brilha(C);
  // ramo pintado: haste curva, folhas dos dois lados e uma flor de cinco pétalas
  const ramo = (c: Ctx, b: string, s: number, pts: [number, number][], r = 0.0058) => {
    const e = (x: number, y: number) => onTorso(c, b, x * s, y, 1, 0.0015);
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], mx = (ax + bx) / 2, my = (ay + by) / 2, dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, q = i % 2 ? 1 : -1;
      c.trim.push(cone(e(ax, ay), e(bx, by), r, r, C.p, 0.001), cone(e(mx, my), e(mx + (q * -dy * 0.03) / L + dx * 0.3, my + (q * dx * 0.03) / L + dy * 0.3), 0.0095, 0.003, i % 2 ? C.x : C.p, 0.001));
    }
  };
  const flor = (out: Prim[], at: V3, r: number, n: V3 = [0, 0, 1]) => {
    const t = Math.abs(n[2]) > 0.7; // de frente ou de lado
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, u = Math.cos(a) * r * 0.62, v = Math.sin(a) * r * 0.62; out.push(ell(t ? soma(at, u, v) : [at[0], at[1] + v, at[2] + u], t ? [r * 0.42, r * 0.42, r * 0.22] : [r * 0.22, r * 0.42, r * 0.42], C.p, 0.001)); }
    out.push(ell(soma(at, n[0] * r * 0.12, 0, n[2] * r * 0.12), [r * 0.3, r * 0.3, r * 0.3], C.g, 0));
  };
  const peitoFlor = (c: Ctx, y = 0.045, r = 0.036, x = 0) => flor(c.trim, onTorso(c, "chest", x, y, 1, 0.003), r);
  const ramosPeito = (c: Ctx) => { for (const s of PAR) ramo(c, "chest", s, [[0.035, 0.045], [0.07, 0.07], [0.105, 0.06], [0.13, 0.09]]), ramo(c, "chest", s, [[0.03, 0.02], [0.055, -0.005], [0.09, 0.0], [0.115, -0.02]]); };
  // folhas de louro em ouro, de lado a lado da testa
  const louros = (c: Ctx, y: number, R: number, n = 7) => { for (const s of PAR) for (let i = 0; i < n; i++) { const a = 0.16 + i * 0.27, k = Math.cos(a), q = Math.sin(a) * s, f = i % 2 ? 0.018 : -0.004; c.hat.push(cone(H(q * R, y + f * 0.4, -0.012 + k * R * 1.08), H(q * (R + 0.024) + s * k * 0.03, y + 0.016 + f, -0.012 + k * (R * 1.08 + 0.024) - Math.sin(a) * 0.03), 0.0135, 0.003, C.g, 0.002, { sz: 0.7 })); } };
  const ombroLouca = (c: Ctx, B = 1) => {
    c.pad.push(ell(P("padL", 0.012, -0.004, 0), [0.124 * B, 0.088 * B, 0.128 * B], C.m, 0.01), carve(ell(P("padL", 0.026, -0.094 * B, 0), [0.102 * B, 0.06, 0.108 * B], C.m), 0.005), paint(ell(P("padL", 0.012, -0.044 * B, 0), [0.17, 0.0125, 0.17], C.g)), paint(ell(P("padL", 0.012, -0.022 * B, 0), [0.17, 0.0055, 0.17], C.p)));
    flor(c.pad, P("padL", 0.1 * B, 0.036 * B, 0.03), 0.034 * B, [1, 0, 0]);
    for (const s of PAR) c.pad.push(cone(P("padL", 0.098 * B, 0.04 * B, 0.03 + s * 0.034), P("padL", 0.07 * B, 0.058 * B, 0.03 + s * 0.068), 0.0065, 0.004, C.p, 0.001));
  };
  traje("obraprima", "g", {
    cab: (c) => { elmo(c, C.m, "fenda"); c.hat.push(cone(H(0, 0.08, 0.1), H(0, 0.052, 0.14), 0.078, 0.052, C.m, 0.03), carve(ell(H(0, 0.131, 0.17), [0.092, 0.0125, 0.1], C.pd), 0.002), paint(ell(H(0, 0.03, 0), [0.2, 0.011, 0.2], C.g)), paint(box(H(0, 0.06, 0.2), [0.006, 0.055, 0.1], C.g)), ring(H(0, 0.196, -0.012), 0.136, 0.011, C.g, 0.003, { sz: 1.1 })); louros(c, 0.21, 0.136, 6); flor(c.hat, H(0, 0.232, 0.136), 0.036); for (const s of PAR) c.hat.push(paint(cone(H(s * 0.05, 0.29, 0.09), H(s * 0.12, 0.25, -0.04), 0.006, 0.006, C.p, 0)), paint(cone(H(s * 0.03, 0.31, 0.06), H(s * 0.08, 0.32, -0.08), 0.0055, 0.0055, C.p, 0))); cadeia(c.hat, [[H(0, 0.32, -0.03), 0.014], [H(0, 0.4, -0.07), 0.034], [H(0, 0.39, -0.17), 0.038], [H(0, 0.26, -0.25), 0.028], [H(0, 0.12, -0.26), 0.006]], [C.p, C.p, C.pd, C.p], 0.012); },
    sob: { shirt: C.pd }, peito: (c) => { placa(c, C.m, C.d, C.l, "globo"); ramosPeito(c); peitoFlor(c, 0.045, 0.042); golaAlta(c, C.m, C.g, 0.014); c.torso.push(paint(ell(P("chest", 0, -0.055, 0), [0.3, 0.0095, 0.3], C.g))); cinto(c, C.kd, C.g, 0.166, null); escarcela(c, [C.m, C.l, C.m], 3); saiote(c, C.p, C.g, 0.48, 0.146, 2, 0.13, FTT); },
    ombros: (c) => { ombroLouca(c, 1.05); c.pad.push(ell(P("padL", 0.058, -0.08, 0), [0.096, 0.036, 0.106], C.p, 0.002), carve(ell(P("padL", 0.042, -0.125, 0), [0.088, 0.042, 0.096], C.p), 0.004)); },
    maos: { m: C.m, e: C.g, boca: 0.084, placa: C.p, mao: C.pd, dorso: C.m }, pernas: { m: C.pd, coxa: C.m, canela: C.m, joelho: C.l, e: C.g }, pes: { m: C.m, peito: C.l, ponta: C.g, bico: 0.02, e: C.g },
  });
  traje("obraprima", "p", {
    cab: (c) => { elmo(c, C.m, "t"); c.hat.push(paint(ell(H(0, 0.024, 0), [0.2, 0.012, 0.2], C.g)), paint(box(H(0, 0.29, 0), [0.011, 0.09, 0.3], C.g, 0.001)), ring(H(0, 0.196, -0.012), 0.134, 0.012, C.g, 0.003, { sz: 1.1 })); flor(c.hat, H(0, 0.226, 0.138), 0.034); for (const s of PAR) { for (let i = 0; i < 4; i++) c.hat.push(cone(H(s * 0.13, 0.17 + i * 0.012, 0.0 - i * 0.012), H(s * (0.2 - i * 0.012), 0.24 + i * 0.045, -0.05 - i * 0.03), 0.022, 0.005, i % 2 ? C.g : C.m, 0.004, { sz: 0.6 })); c.hat.push(cone(H(s * 0.128, 0.168, 0.004), H(s * 0.146, 0.17, 0.004), 0.026, 0.022, C.p, 0.002)); } },
    sob: { shirt: "#8a97ae", pants: "#8a97ae" }, peito: (c) => { vest(c, C.p, 1.02); saiote(c, C.p, C.g, 0.6, 0.15, 2, 0.15); saiote(c, C.m, C.g, 0.52, 0.157, 2, 0.145, [[-0.2, 0.2]]); c.torso.push(ell(P("chest2", 0, 0.0, 0.016), [0.215, 0.1, 0.152], C.m, 0.004), ell(P("chest", 0, 0.054, 0.03), [0.196, 0.1, 0.152], C.m, 0.02), paint(ell(P("chest", 0, -0.028, 0), [0.3, 0.011, 0.3], C.g))); ramosPeito(c); peitoFlor(c, 0.05, 0.04); golaAlta(c, C.m, C.g, 0.01); cinto(c, C.kd, C.g, 0.16, null); },
    ombros: (c) => { ombroLouca(c, 0.98); for (let i = 0; i < 5; i++) { const t = -0.8 + i * 0.4; c.pad.push(cone(P("padL", -0.01, 0.06, Math.sin(t) * 0.08), P("padL", -0.005, 0.125 - Math.abs(t) * 0.035, Math.sin(t) * 0.11), 0.02, 0.005, i % 2 ? C.p : C.g, 0.004, { sz: 0.7 })); } },
    maos: { m: C.m, e: C.g, boca: 0.08, placa: C.g, mao: C.pd, dorso: C.m }, pernas: { m: "#8a97ae", coxa: C.m, canela: C.m, joelho: C.p, e: C.g }, pes: { m: C.m, peito: C.l, e: C.g },
  });
  traje("obraprima", "c", {
    esc: { locks: true },
    // diadema de louros: cabelo à mostra
    cab: (c) => { c.hat.push(ring(H(0, 0.19, -0.012), 0.126, 0.011, C.g, 0.003, { sz: 1.1 })); louros(c, 0.2, 0.128, 7); flor(c.hat, H(0, 0.206, 0.132), 0.036); for (const s of PAR) flor(c.hat, H(s * 0.136, 0.19, 0.01), 0.028, [s, 0, 0]); },
    sob: { shirt: C.m }, peito: (c) => { vest(c, C.p); c.torso.push(ell(P("chest2", 0, -0.02, 0.02), [0.166, 0.08, 0.146], C.m, 0.005), ell(P("chest", 0, 0.03, 0.02), [0.158, 0.075, 0.142], C.m, 0.02), ell(P("spine2", 0, 0.01, 0.012), [0.138, 0.055, 0.129], C.m, 0.02), paint(ell(P("spine2", 0, -0.045, 0), [0.3, 0.008, 0.3], C.g)), paint(ell(P("chest2", 0, 0.055, 0), [0.3, 0.0075, 0.3], C.g))); for (const s of PAR) ramo(c, "chest", s, [[0.03, 0.03], [0.055, 0.0], [0.05, -0.035], [0.075, -0.06]]); peitoFlor(c, 0.035, 0.034); golaAlta(c, C.p, C.g, 0.012); aljava(c, C.m, C.p, C.g, [C.p, C.g, C.p, C.g]); manga(c, C.p, C.g, 1.02); cinto(c, C.kd, C.g, 0.14, null); saiote(c, C.p, C.g, 0.48, 0.138, 4, 0.14, [[0.55, Math.PI * 2 - 0.55]]); saiote(c, C.m, C.g, 0.22, 0.143, 5, 0.12); },
    ombros: (c) => ombroLouca(c, 0.8),
    maos: { m: C.m, e: C.g, placa: C.p, mao: C.pd }, pernas: { m: C.pd, joelho: C.m, e: C.g }, pes: { m: C.p, alta: true, boca: C.m, ponta: C.m, aneis: [C.g, 2] },
  });
  const PEL = "#dfe6f2", PEL2 = "#b4c2da";
  traje("obraprima", "b", {
    esc: FRANJA,
    // elmo de louça com chifre de carneiro em ouro
    cab: (c) => { calota(c, C.m, 0.182, 1.06); c.hat.push(ring(H(0, 0.192, -0.012), 0.137, 0.017, C.g, 0.003, { sz: 1.1 }), paint(box(H(0, 0.29, 0), [0.012, 0.08, 0.3], C.g, 0.001))); nasal(c, C.g, 0.036); for (const s of PAR) { cadeia(c.hat, [[H(s * 0.125, 0.235, -0.02), 0.036], [H(s * 0.19, 0.265, -0.06), 0.034], [H(s * 0.23, 0.2, -0.07), 0.029], [H(s * 0.215, 0.125, -0.03), 0.022], [H(s * 0.17, 0.12, 0.02), 0.014], [H(s * 0.16, 0.155, 0.045), 0.005]], [C.g, C.m, C.g, C.m, C.g], 0.006); c.hat.push(paint(cone(H(s * 0.03, 0.27, 0.12), H(s * 0.1, 0.25, 0.05), 0.006, 0.006, C.p, 0)), paint(cone(H(s * 0.04, 0.3, 0.07), H(s * 0.1, 0.29, -0.05), 0.006, 0.006, C.p, 0))); } flor(c.hat, H(0, 0.236, 0.135), 0.032); },
    aberto: true, sob: LISO, peito: (c) => { golaPele(c, PEL2, PEL, 0.15, 14, 0.6); for (const s of PAR) for (const q of PAR) strap(c, [["chest2", q * 0.14, 0.085], ["chest", q * 0.04, 0.01], ["spine", q * -0.09, 0.03]], 0.02, C.p, s); peitoFlor(c, 0.015, 0.05); c.torso.push(ell(P("spine", 0, 0.0, 0.007), [0.152, 0.082, 0.126], C.m, 0.006), paint(ell(P("spine", 0, 0.055, 0), [0.3, 0.009, 0.3], C.g))); for (const s of PAR) ramo(c, "spine", s, [[0.02, 0.0], [0.05, 0.022], [0.08, 0.0], [0.1, 0.02]]); cinto(c, C.kd, C.g, 0.168, null); saiote(c, C.p, C.g, 0.42, 0.152, 4, 0.13); saiote(c, C.m, C.g, 0.46, 0.158, 1, 0.13, FT); },
    ombros: (c) => { ombroPele(c, PEL2, PEL, 1.04, 0.1, 11); c.pad.push(ell(P("padL", 0.024, 0.03, 0), [0.088, 0.05, 0.094], C.m, 0.003), paint(ell(P("padL", 0.024, 0.006, 0), [0.17, 0.009, 0.17], C.g))); flor(c.pad, P("padL", 0.09, 0.056, 0.02), 0.03, [1, 0, 0]); bicos(c, C.g, [[[0.02, 0.07, 0], [0.03, 0.16, -0.01], 0.024]]); },
    maos: { m: C.p, e: C.g, placa: C.m, pelo: [PEL2, PEL] }, pernas: { m: C.pd, joelho: C.m, canela: undefined, pelo: [PEL2, PEL] }, pes: { m: C.p, alta: true, ponta: C.m, aneis: [C.g, 2] },
  });
  traje("obraprima", "m", {
    esc: { hair: true, locks: true, fringe: true },
    // chapéu cônico como um vaso de louça, com ramo que sobe em volta
    cab: (c) => { copa(c, C.m, [[0, 0.2, -0.012, 0.128], [0, 0.31, -0.02, 0.1], [0, 0.42, -0.04, 0.062], [0, 0.52, -0.075, 0.03], [0, 0.56, -0.1, 0.012]], 0.016); aba(c, C.p, 0.22, 0.018, 0.215, 1, C.pd); c.hat.push(ring(H(0, 0.226, -0.013), 0.126, 0.016, C.g, 0.003, { sz: 1.05 }), ring(H(0, 0.198, -0.01), 0.212, 0.0105, C.g, 0.002), ell(H(0, 0.575, -0.105), [0.02, 0.02, 0.02], C.g, 0.002)); let u: V3 | null = null; for (let i = 0; i < 15; i++) { const a = -0.5 + i * 0.55, y = 0.255 + i * 0.0165, R = 0.118 - i * 0.0058, w = H(Math.sin(a) * R, y, -0.012 - i * 0.004 + Math.cos(a) * R); if (u) c.hat.push(cone(u, w, 0.0062, 0.0062, C.p, 0.001)); if (i % 3 === 1) c.hat.push(cone(w, soma(w, Math.sin(a) * 0.012, i % 2 ? 0.03 : -0.026, Math.cos(a) * 0.012), 0.011, 0.003, C.x, 0.001)); u = w; } flor(c.hat, H(0, 0.268, 0.112), 0.036); },
    sob: { shirt: C.p }, peito: (c) => { vest(c, C.m); c.torso.push(paint(box(P("chest", 0, 0, 0.16), [0.042, 0.4, 0.1], C.p, 0.003))); for (const s of PAR) c.torso.push(paint(box(P("chest", s * 0.05, 0, 0.16), [0.0085, 0.4, 0.1], C.g, 0.001))), ramo(c, "chest", s, [[0.07, -0.05], [0.09, -0.015], [0.08, 0.025], [0.105, 0.06]]); peitoFlor(c, 0.05, 0.034); golaAlta(c, C.p, C.g, 0.03); mangaLonga(c, C.m, C.g, 0.118, C.p); cinto(c, C.kd, C.g, 0.15, null); saiote(c, C.m, C.g, 0.68, 0.146, 6, 0.17); saiote(c, C.p, C.g, 0.62, 0.151, 2, 0.17, [[-0.22, 0.22]]); },
    ombros: (c) => { ombroLouca(c, 0.86); c.torso.push(cone(P("chest2", 0, 0.1, -0.075), P("neck2", 0, 0.08, -0.13), 0.102, 0.142, C.p, 0.02, { sz: 0.5 }), carve(cone(P("chest2", 0, 0.12, -0.02), P("neck2", 0, 0.11, -0.065), 0.087, 0.13, C.pd), 0.01)); },
    maos: { m: C.m, e: C.g, boca: 0.07, mao: C.l }, pernas: { m: C.pd }, pes: { m: C.p, e: C.g, ponta: C.m, bico: 0.045 },
  });
}

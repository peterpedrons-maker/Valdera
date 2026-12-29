import type { Ctx } from "./gear";
import * as O from "./oficina";
import { FRANJA, FRENTE, H, PAR, TAPA, aba, aljava, bicos, bolsas, box, brilha, cadeia, calota, capuz, carve, casaco, cinto, coifa, cone, copa, corda, corrente, correia, ell, elmo, escamas, escarcela, faixa, franja, golaAlta, golaPele, laminas, lenco, manga, mangaLonga, manto, mascara, metade, onTorso, orelheiras, paint, pelo, pena, placa, ring, saiote, shade, strap, tachas, vest, type Cores, type V3 } from "./oficina";
import { P } from "./rig";
import { traje } from "./trajes";

// Os dois conjuntos do Forte dos Saqueadores (nível 45 e 48), um por classe.
// SAQUEADOR: cobre batido, linho cru enrolado na cabeça por causa do sol, turquesa de poço, e o caneco que cada um roubou pendurado no cinto.
// ALCATEIA: a pele do lobo cinza por cima do azul da noite; a cabeça dele na testa, presa à mostra, e nada que faça barulho andando.
const NEG = "#1d1b20", OSSO = "#eadfc6", LISO = { shirt: "pele" }, CABELO = { hair: true, locks: true, fringe: true };
const mais = (p: V3, x: number, y: number, z = 0): V3 => [p[0] + x, p[1] + y, p[2] + z];
// ================================================================== 45 · SAQUEADOR
{
  const C: Cores = { m: "#a8643c", d: "#64351f", l: "#e0a070", g: "#ecc75e", p: "#2f8086", pd: "#184a50", k: "#7a4e34", kd: "#3c261b", x: "#f0e4c8" }, XD = "#cdb58c";
  brilha(C);
  // turbante: voltas de linho cruzadas, uma por cima da outra, com a pedra na frente e a ponta solta atrás
  const turbante = (c: Ctx, m: string, d: string, k = 1, ponta = 0.24, pedra = C.p) => {
    c.hat.push(ell(H(0, 0.25, -0.02), [0.136 * k, 0.098 * k, 0.144 * k], m, 0.02), carve(ell(H(0, 0.1, 0.02), [0.112, 0.092, 0.14], m), 0.008));
    for (let i = 0; i < 4; i++) for (const s of PAR) c.hat.push(cone(H(s * 0.125 * k, 0.205 + i * 0.018, -0.06 + i * 0.012), H(-s * 0.03, 0.238 + i * 0.03, 0.118 - i * 0.024), 0.03, 0.026, (i + (s > 0 ? 0 : 1)) % 2 ? m : shade(m, 0.93), 0.006));
    c.hat.push(cone(H(0.128 * k, 0.212, -0.02), H(-0.128 * k, 0.212, -0.02), 0.034, 0.034, m, 0.02), ell(H(0, 0.262, 0.128), [0.026, 0.03, 0.014], C.g, 0.002), ell(H(0, 0.262, 0.14), [0.016, 0.019, 0.01], pedra, 0.001));
    if (ponta) cadeia(c.hat, [[H(0.05, 0.2, -0.14), 0.024], [H(0.075, 0.2 - ponta * 0.5, -0.19), 0.036], [H(0.085, 0.2 - ponta, -0.2), 0.03]], [m, d], 0.006);
  };
  // o caneco roubado, pendurado de boca pra baixo
  const caneco = (c: Ctx, x = -0.16, z = 0.1) => { c.trim.push(cone(P("hips", x, 0.04, z), P("hips", x * 1.08, -0.02, z * 1.1), 0.006, 0.006, C.x, 0.001), cone(P("hips", x * 1.08, -0.02, z * 1.1), P("hips", x * 1.12, -0.1, z * 1.15), 0.028, 0.034, "#b8bcc8", 0.002), paint(ring(P("hips", x * 1.1, -0.062, z * 1.12), 0.032, 0.006, "#d8584a", 0)), ring(P("hips", x * 1.1 - 0.04, -0.06, z * 1.12), 0.016, 0.0055, "#8a8c98", 0.001, { rot: [Math.PI / 2, 0, 0] })); };
  const sol = (c: Ctx, y = 0.05, r = 0.036) => { const e = onTorso(c, "chest", 0, y, 1, 0.004); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; c.trim.push(cone(mais(e, Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7), mais(e, Math.cos(a) * r * 1.5, Math.sin(a) * r * 1.5), r * 0.2, r * 0.05, C.g, 0.001)); } c.trim.push(ell(e, [r * 0.86, r * 0.86, r * 0.34], C.g, 0.001), ell(mais(e, 0, 0, r * 0.24), [r * 0.5, r * 0.56, r * 0.26], C.p, 0)); };
  const faixaP = (c: Ctx, a: string, b: string, len = 0.34) => { c.trim.push(ell(P("spine", 0, -0.02, 0.006), [0.162, 0.062, 0.142], a, 0.01)); for (const y of [-0.046, -0.02, 0.008]) c.trim.push(paint(ell(P("spine", 0, y, 0), [0.3, 0.0055, 0.3], b))); cadeia(c.trim, [[P("hips", -0.07, 0.05, 0.14), 0.024], [P("hips", -0.09, 0.05 - len * 0.5, 0.18), 0.034], [P("hips", -0.1, 0.05 - len, 0.19), 0.026]], [a, a, b], 0.006); };
  traje("saqueador", "g", {
    esc: TAPA,
    cab: (c) => { elmo(c, C.m, "aberto"); coifa(c, C.d); turbante(c, C.x, XD, 1.05, 0.3); c.hat.push(cone(H(0, 0.33, -0.02), H(0, 0.45, -0.03), 0.034, 0.006, C.g, 0.004)); for (const s of PAR) c.hat.push(box(H(s * 0.118, 0.1, 0.03), [0.013, 0.06, 0.05], C.m, 0.012, [0, 0, s * 0.06], 0.004)); },
    sob: { shirt: C.pd }, peito: (c) => { placa(c, C.m, C.d, C.l, "laminas"); sol(c, 0.06, 0.042); golaAlta(c, C.d, C.g); faixaP(c, C.p, C.pd, 0.42); escarcela(c, [C.m, C.d, C.l], 3); saiote(c, C.x, C.p, 0.44, 0.15, 6, 0.12); caneco(c); },
    ombros: (c) => { laminas(c, [C.l, C.m, C.d], 1.12, C.g, 0.046); bicos(c, C.g, [[[0.05, 0.05, 0.0], [0.12, 0.13, 0.0], 0.026]]); franja(c, [C.x, C.p], 6, 0.1, -0.07); },
    maos: { m: C.m, e: C.g, boca: 0.08, mao: C.kd, dorso: C.l }, pernas: { m: C.pd, coxa: C.d, canela: C.m, joelho: C.g, e: C.g }, pes: { m: C.d, peito: C.m, ponta: C.l, aneis: [C.g, 1] },
  });
  traje("saqueador", "p", {
    esc: TAPA,
    cab: (c) => { elmo(c, C.l, "t"); c.hat.push(paint(box(H(0, 0.28, 0), [0.012, 0.12, 0.3], C.g)), ring(H(0, 0.212, -0.012), 0.137, 0.02, C.x, 0.004, { sz: 1.08 }), ring(H(0, 0.23, -0.012), 0.132, 0.012, C.p, 0.003, { sz: 1.08 })); cadeia(c.hat, [[H(0.03, 0.21, -0.15), 0.024], [H(0.06, 0.08, -0.2), 0.036], [H(0.065, -0.06, -0.2), 0.03]], [C.x, C.p], 0.006); c.hat.push(ell(H(0, 0.235, 0.137), [0.026, 0.03, 0.013], C.g, 0.002), ell(H(0, 0.235, 0.148), [0.015, 0.019, 0.01], C.p, 0)); },
    sob: { shirt: C.d, pants: C.d }, peito: (c) => { vest(c, C.x, 1.02); metade(c, C.p, 1); c.torso.push(ell(P("chest2", 0, 0.0, 0.012), [0.2, 0.088, 0.148], C.m, 0.004), paint(ell(P("chest2", 0, -0.066, 0), [0.3, 0.009, 0.3], C.g))); sol(c, 0.0, 0.05); saiote(c, C.x, C.g, 0.54, 0.15, 4, 0.135); saiote(c, C.p, C.g, 0.5, 0.154, 2, 0.135, [[0.1, 1.2]]); golaAlta(c, C.m, C.g); manga(c, C.d, C.g); cinto(c, C.kd, C.g, 0.158, C.k); caneco(c); },
    ombros: (c) => { laminas(c, [C.m, C.x, C.m], 1.1, C.g, 0.05); c.pad.push(ell(P("padL", 0.05, 0.05, 0.0), [0.034, 0.034, 0.034], C.g, 0.003), ell(P("padL", 0.066, 0.064, 0.0), [0.02, 0.02, 0.022], C.p, 0.001)); },
    maos: { m: C.m, e: C.g, placa: C.l, mao: C.kd }, pernas: { m: C.d, canela: C.m, joelho: C.l, e: C.g }, pes: { m: C.kd, peito: C.m, ponta: C.l, e: C.g },
  });
  traje("saqueador", "c", {
    esc: TAPA,
    cab: (c) => { turbante(c, C.p, C.pd, 1, 0.34, "#d8584a"); mascara(c, C.x); c.hat.push(paint(ell(H(0, 0.012, 0.1), [0.12, 0.011, 0.1], XD))); pena(c.hat, H(-0.1, 0.27, 0.05), H(-0.15, 0.42, -0.06), 0.026, C.x, C.m); },
    sob: { shirt: C.x }, peito: (c) => { vest(c, C.k); c.torso.push(ell(P("chest2", 0, 0.03, 0.004), [0.182, 0.072, 0.15], C.x, 0.006), ell(P("spine2", 0, 0.0, 0.012), [0.142, 0.05, 0.13], C.m, 0.003), ell(P("spine", 0, 0.01, 0.01), [0.128, 0.05, 0.12], C.d, 0.003)); aljava(c, C.kd, NEG, C.g, [C.p, C.x, C.m]); correia(c, C.kd, 0.015); manga(c, C.x, C.p, 1.06); faixaP(c, C.p, C.pd, 0.3); saiote(c, C.x, C.p, 0.36, 0.146, 6, 0.12, [[0.8, 5.5]]); caneco(c); bolsas(c, C.kd, NEG, [0.9]); },
    ombros: (c) => { laminas(c, [C.m, C.kd], 0.92, C.g, 0.05); franja(c, [C.x, C.p, C.x], 7, 0.09, -0.05); },
    maos: { m: C.kd, e: C.g, placa: C.m, mao: C.kd }, pernas: { m: C.x, larga: true, aneis: [C.k, 2], joelho: C.k }, pes: { m: C.kd, alta: true, boca: C.k, aneis: [C.p, 2], fivela: C.g },
  });
  traje("saqueador", "b", {
    esc: { locks: true },
    cab: (c) => { for (const [y, col] of [[0.198, C.x], [0.222, C.p]] as const) c.hat.push(ring(H(0, y, -0.008), 0.123, 0.0165, col, 0.004, { sz: 1.12 })); c.hat.push(ell(H(0.03, 0.2, -0.14), [0.034, 0.03, 0.024], C.x, 0.004)); cadeia(c.hat, [[H(0.03, 0.18, -0.15), 0.02], [H(0.06, 0.06, -0.2), 0.034], [H(0.07, -0.06, -0.2), 0.026]], [C.x, C.p], 0.006); c.hat.push(ell(H(0, 0.212, 0.132), [0.034, 0.036, 0.013], C.g, 0.002), ell(H(0, 0.212, 0.143), [0.02, 0.022, 0.01], "#d8584a", 0)); },
    aberto: true, sob: LISO, peito: (c) => { strap(c, [["chest2", 0.15, 0.085], ["chest", 0.0, 0.0], ["spine", -0.12, 0.02]], 0.028, C.kd, 1); strap(c, [["chest2", 0.15, 0.085], ["chest", 0.0, 0.0], ["spine", -0.12, 0.02]], 0.028, C.kd, -1); sol(c, 0.01, 0.05); O.golaAlta === undefined || c.collar.push(ell(P("neck", 0, -0.05, 0.006), [0.15, 0.03, 0.13], C.x, 0.02), ell(P("neck", 0, -0.03, 0.01), [0.125, 0.026, 0.112], C.p, 0.01)); faixaP(c, C.x, XD, 0.44); saiote(c, C.p, C.g, 0.46, 0.15, 7, 0.13); saiote(c, C.k, C.kd, 0.22, 0.155, 5, 0.11); caneco(c, -0.17, 0.08), caneco(c, 0.17, 0.07); },
    ombros: (c) => { laminas(c, [C.l, C.m, C.d], 1.18, C.g, 0.052); bicos(c, C.g, [[[0.04, 0.05, 0.04], [0.09, 0.13, 0.06], 0.022], [[0.06, 0.05, -0.02], [0.14, 0.12, -0.03], 0.024]]); },
    maos: { m: C.m, boca: 0.078, aneis: [C.g, 2], mao: C.kd }, pernas: { m: C.x, larga: true, tiras: C.kd, joelho: C.m }, pes: { m: C.k, ponta: C.m, aneis: [C.p, 2] },
  });
  traje("saqueador", "m", {
    esc: CABELO,
    cab: (c) => { turbante(c, C.x, XD, 1.18, 0.4); c.hat.push(ell(H(0, 0.33, -0.03), [0.1, 0.07, 0.11], C.p, 0.02), cone(H(0, 0.38, -0.03), H(0.02, 0.46, -0.06), 0.03, 0.006, C.g, 0.004)); pena(c.hat, H(0, 0.28, 0.13), H(0.02, 0.45, 0.08), 0.026, C.p, C.g); },
    sob: { shirt: C.x }, peito: (c) => { vest(c, C.x); casaco(c, C.p, C.pd, C.g, 4); golaAlta(c, C.p, C.g, 0.03); mangaLonga(c, C.p, C.g, 0.112, C.x); sol(c, 0.03, 0.036); faixaP(c, C.m, C.d, 0.46); saiote(c, C.x, C.p, 0.62, 0.146, 3, 0.16); saiote(c, C.p, C.g, 0.6, 0.152, 2, 0.17, [[0.4, 5.9]]); caneco(c); },
    ombros: (c) => { manto(c, C.p, C.g, 1.04); c.pad.push(ell(P("padL", 0.014, 0.03, 0), [0.064, 0.034, 0.07], C.m, 0.003), paint(ell(P("padL", 0.01, 0.012, 0), [0.14, 0.008, 0.14], C.g))); franja(c, [C.x, C.g], 7, 0.08, -0.05); },
    maos: { m: C.p, e: C.g, boca: 0.074, mao: C.x }, pernas: { m: C.x, larga: true }, pes: { m: C.k, e: C.g, bico: 0.04 },
  });
  traje("saqueador", "l", {
    esc: CABELO,
    cab: (c) => { capuz(c, C.x, XD, { larg: 1.06, cauda: 0 }); c.hat.push(ring(H(0, 0.222, -0.012), 0.142, 0.016, C.p, 0.003, { sz: 1.08 }), ring(H(0, 0.246, -0.012), 0.138, 0.011, C.g, 0.002, { sz: 1.08 }), ell(H(0, 0.23, 0.148), [0.026, 0.028, 0.012], C.g, 0.002), ell(H(0, 0.23, 0.158), [0.015, 0.017, 0.009], C.p, 0)); },
    sob: { shirt: C.x }, peito: (c) => { vest(c, C.x); mangaLonga(c, C.x, C.p, 0.106, C.p); saiote(c, C.x, C.p, 0.64, 0.146, 1, 0.16); saiote(c, C.p, C.g, 0.56, 0.152, 1, 0.165, [[-0.36, 0.36], [Math.PI - 0.4, Math.PI + 0.4]]); c.torso.push(paint(box(P("chest", 0, 0, 0.16), [0.074, 0.42, 0.13], C.p, 0.003))); for (const s of PAR) c.torso.push(paint(box(P("chest", s * 0.08, 0, 0.16), [0.007, 0.42, 0.13], C.g, 0.001))); sol(c, 0.05, 0.036); faixaP(c, C.m, C.d, 0.2); caneco(c); },
    ombros: (c) => { manto(c, C.x, C.p, 1.05); c.pad.push(paint(ell(P("padL", 0, 0.0, 0), [0.17, 0.0085, 0.17], C.g)), ell(P("padL", 0.02, 0.034, 0), [0.056, 0.03, 0.062], C.m, 0.003)); },
    maos: { m: C.x, e: C.p, mao: XD }, pernas: { m: XD }, pes: { m: C.k, e: C.g, ponta: C.m },
  });
  traje("saqueador", "d", {
    esc: TAPA,
    cab: (c) => { turbante(c, C.m, C.d, 1.1, 0.36); for (const [x, y, z, a] of [[0.02, 0.44, 0.03, C.x], [0.06, 0.42, -0.02, C.p]] as const) pena(c.hat, H(0.0, 0.29, 0.12), H(x, y, z), 0.028, a, C.g); },
    sob: { shirt: C.x }, peito: (c) => { vest(c, C.p); for (const s of PAR) c.torso.push(paint(cone(P("chest2", s * 0.12, 0.1, 0.12), P("spine", s * 0.028, 0.0, 0.16), 0.009, 0.009, C.g, 0))); c.torso.push(paint(box(P("chest", 0, 0.02, 0.16), [0.032, 0.3, 0.13], C.x, 0.003))); tachas(c, C.g, [["chest", 0.05], ["chest", -0.01], ["spine2", 0.04]], [-0.05, 0.05], 0.011); manga(c, C.x, C.g, 1.12); c.arm.push(faixa("upperArmL", -0.06, 0.018, C.p)); faixaP(c, C.x, XD, 0.36); saiote(c, C.p, C.g, 0.34, 0.144, 5, 0.12); saiote(c, C.m, C.g, 0.24, 0.15, 7, 0.12); caneco(c); },
    ombros: (c) => { c.pad.push(ell(P("padL", 0.004, -0.01, 0), [0.094, 0.056, 0.098], C.p, 0.012), carve(ell(P("padL", 0.018, -0.072, 0), [0.082, 0.048, 0.088], C.p), 0.006), ell(P("padL", 0.016, 0.03, 0), [0.056, 0.028, 0.062], C.m, 0.003)); franja(c, [C.g, C.x], 9, 0.08, -0.04); },
    maos: { m: C.x, e: C.g, mao: C.x, boca: 0.068 }, pernas: { m: C.x, larga: true, aneis: [C.m, 1] }, pes: { m: C.m, alta: true, boca: C.p, bico: 0.04 },
  });
  traje("saqueador", "a", {
    esc: FRENTE,
    cab: (c) => { turbante(c, C.pd, NEG, 0.98, 0.42, C.g); mascara(c, C.pd); for (const y of [0.05, 0.026, 0.002]) c.hat.push(paint(ell(H(0, y, 0.05), [0.2, 0.0045, 0.2], C.p))); },
    sob: { shirt: C.pd }, peito: (c) => { vest(c, C.pd); c.torso.push(paint(box(P("chest", -0.11, -0.02, 0.16), [0.12, 0.34, 0.13], C.k, 0.001, [0, 0, 0.36])), paint(cone(P("chest2", -0.09, 0.13, 0.13), P("spine", 0.095, -0.03, 0.15), 0.0085, 0.0085, C.g, 0))); manga(c, C.pd, C.g); lenco(c, C.x, XD, 0.22); faixaP(c, C.x, XD, 0.4); saiote(c, C.k, C.g, 0.26, 0.146, 4, 0.12, [[0.8, 5.5]]); /* duas adagas curvas na faixa */ for (const s of PAR) cadeia(c.trim, [[P("spine", s * 0.03, 0.03, 0.168), 0.011], [P("spine", s * 0.075, -0.03, 0.17), 0.018], [P("hips", s * 0.13, 0.03, 0.16), 0.012], [P("hips", s * 0.17, 0.03, 0.14), 0.004]], [C.g, C.m, C.m], 0.002); caneco(c, 0.18, 0.02); },
    ombros: (c) => { [C.pd, C.p].forEach((q, i) => c.pad.push(ell(P("padL", 0.004 + i * 0.01, -0.012 - i * 0.03, 0), [0.088 + i * 0.008, 0.05 - i * 0.005, 0.093 + i * 0.008], q, 0.004))); c.pad.push(carve(ell(P("padL", 0.02, -0.108, 0), [0.086, 0.05, 0.094], C.p), 0.006), ell(P("padL", 0.02, 0.03, 0), [0.05, 0.026, 0.056], C.m, 0.003)); },
    maos: { m: C.kd, tiras: C.x, placa: C.m, mao: NEG }, pernas: { m: C.pd, larga: true, tiras: C.x }, pes: { m: C.kd, alta: true, boca: C.pd, aneis: [C.g, 1], bico: 0.03 },
  });
}
// ================================================================== 48 · ALCATEIA
{
  const C: Cores = { m: "#9aa6ba", d: "#465066", l: "#dfe7f2", g: "#c6d6ee", p: "#33457a", pd: "#1b2546", k: "#54495a", kd: "#2a2430", x: "#8fd0ff" }, LB = "#8b93a4", LBC = "#dde2ea", LBD = "#565d6e", OLHO = "#ffd24a";
  brilha(C);
  // a cabeça do lobo por cima da testa: focinho pra frente, orelha em pé, olho aceso e as presas descendo dos lados
  const lobo = (c: Ctx, k = 1, juba = true) => {
    c.hat.push(ell(H(0, 0.246, -0.02), [0.13 * k, 0.1 * k, 0.145 * k], LB, 0.03), ell(H(0, 0.25, 0.1), [0.066 * k, 0.05 * k, 0.09], LB, 0.03), cone(H(0, 0.24, 0.14), H(0, 0.216, 0.226), 0.044 * k, 0.026, LBC, 0.02), ell(H(0, 0.228, 0.25), [0.017, 0.013, 0.012], NEG, 0.003), carve(ell(H(0, 0.1, 0.01), [0.112, 0.092, 0.13], LB), 0.008), paint(ell(H(0, 0.3, 0.05), [0.026, 0.07, 0.16], LBD)));
    for (const s of PAR) c.hat.push(cone(H(s * 0.07 * k, 0.31, -0.01), H(s * 0.1 * k, 0.425, -0.035), 0.036, 0.004, LB, 0.012, { sz: 0.55 }), paint(cone(H(s * 0.072 * k, 0.325, 0.012), H(s * 0.095 * k, 0.4, -0.012), 0.02, 0.004, "#5a4a5a", 0)), ell(H(s * 0.046, 0.27, 0.148), [0.015, 0.0085, 0.01], OLHO, 0.001), paint(cone(H(s * 0.02, 0.292, 0.15), H(s * 0.075, 0.282, 0.13), 0.009, 0.006, LBD, 0)), cone(H(s * 0.034, 0.205, 0.17), H(s * 0.036, 0.155, 0.176), 0.0095, 0.0015, OSSO, 0.002), cone(H(s * 0.052, 0.208, 0.135), H(s * 0.056, 0.172, 0.142), 0.008, 0.0015, OSSO, 0.002));
    if (juba) for (let i = 0; i < 7; i++) { const a = Math.PI * (0.55 + (i / 6) * 0.9); cadeia(c.hat, [[H(Math.sin(a) * 0.11, 0.2, Math.cos(a) * 0.13), 0.036], [H(Math.sin(a) * 0.145, 0.07, Math.cos(a) * 0.17), 0.034], [H(Math.sin(a) * 0.16, -0.04 - (i % 2) * 0.03, Math.cos(a) * 0.18), 0.008]], [i % 2 ? LB : LBD, i % 2 ? LB : LBC], 0.012); }
  };
  const colar = (c: Ctx, y = -0.02) => { const pts: [string, number, number][] = [["chest2", -0.09, 0.08], ["chest2", -0.055, 0.01], ["chest", -0.02, y + 0.045], ["chest", 0.02, y + 0.045], ["chest2", 0.055, 0.01], ["chest2", 0.09, 0.08]]; for (const [i, [b, x, yy]] of pts.entries()) { const q = onTorso(c, b, x, yy, 1, 0.006); if (i) { const w = pts[i - 1]; c.trim.push(cone(onTorso(c, w[0], w[1], w[2], 1, 0.004), onTorso(c, b, x, yy, 1, 0.004), 0.0055, 0.0055, C.kd, 0.001)); } c.trim.push(cone(q, mais(q, x * 0.12, -0.046, 0.01), 0.0115, 0.002, OSSO, 0.001)); } };
  const lua = (c: Ctx, b: "chest" | "chest2", y: number, r: number) => { const e = onTorso(c, b, 0, y, 1, 0.004); for (let i = 0; i < 9; i++) { const a = 0.6 + (i / 8) * 5.1, k = 0.36 * Math.sin((i / 8) * Math.PI) + 0.06; c.trim.push(ell(mais(e, Math.cos(a) * r, Math.sin(a) * r), [r * k, r * k, r * 0.24], C.g, 0.004)); } };
  const cauda = (c: Ctx, s = 1) => cadeia(c.trim, [[P("hips", s * 0.1, 0.03, -0.12), 0.022], [P("hips", s * 0.16, -0.1, -0.2), 0.05], [P("hips", s * 0.18, -0.27, -0.23), 0.054], [P("hips", s * 0.16, -0.42, -0.2), 0.012]], [LB, LB, LBC], 0.02);
  traje("alcateia", "g", {
    cab: (c) => { elmo(c, C.m, "aberto"); lobo(c, 1.1); },
    sob: { shirt: C.pd }, peito: (c) => { placa(c, C.m, C.d, C.l, "quina"); lua(c, "chest", 0.05, 0.036); golaPele(c, LB, LBC, 0.13, 13, 0.55); cinto(c, C.kd, C.g, 0.164, C.k); escarcela(c, [C.m, C.d, C.m], 3); saiote(c, C.p, C.g, 0.46, 0.15, 5, 0.12); cauda(c); },
    ombros: (c) => { laminas(c, [C.m, C.d, C.m], 1.1, C.g, 0.046); pelo(c.pad, "padL", [0.02, 0.01, 0], 0.08, 0.086, 11, 0.09, 0.036, LB, LBC, 0.5); bicos(c, OSSO, [[[0.06, 0.05, 0.03], [0.13, 0.12, 0.05], 0.02], [[0.06, 0.05, -0.03], [0.13, 0.12, -0.05], 0.02]]); },
    maos: { m: C.m, e: C.g, bico: OSSO, mao: C.kd, dorso: C.d }, pernas: { m: C.pd, coxa: C.d, canela: C.m, joelho: C.l, bico: OSSO }, pes: { m: C.d, peito: C.m, ponta: C.l, pelo: [LB, LBC] },
  });
  traje("alcateia", "p", {
    cab: (c) => { elmo(c, C.l, "barbute"); lobo(c, 1.08, false); cadeia(c.hat, [[H(0, 0.3, -0.12), 0.05], [H(0, 0.14, -0.2), 0.06], [H(0, -0.02, -0.22), 0.05], [H(0, -0.14, -0.2), 0.012]], [LB, LBD, LBC], 0.02); },
    sob: { shirt: C.d, pants: C.d }, peito: (c) => { vest(c, C.p, 1.02); saiote(c, C.p, C.g, 0.54, 0.15, 4, 0.135); saiote(c, C.pd, C.g, 0.5, 0.154, 2, 0.135, [[-0.26, 0.26]]); c.torso.push(ell(P("chest2", 0, 0.0, 0.012), [0.2, 0.088, 0.148], C.m, 0.004), paint(ell(P("chest2", 0, -0.066, 0), [0.3, 0.009, 0.3], C.g))); lua(c, "chest", 0.03, 0.044); golaPele(c, LBC, LB, 0.12, 12, 0.6); manga(c, C.d, C.g); cinto(c, C.kd, C.g, 0.158, C.k); cauda(c, -1); },
    ombros: (c) => { laminas(c, [C.l, C.m], 1.12, C.g, 0.052); pelo(c.pad, "padL", [0.026, -0.06, 0], 0.084, 0.092, 11, 0.085, 0.032, LB, LBC, 0.9); },
    maos: { m: C.l, e: C.g, placa: C.m, mao: C.kd }, pernas: { m: C.d, canela: C.m, joelho: C.l, e: C.g }, pes: { m: C.kd, peito: C.m, ponta: C.l, pelo: [LB, LBC] },
  });
  traje("alcateia", "c", {
    esc: FRENTE,
    cab: (c) => { capuz(c, C.pd, NEG, { gola: false }); lobo(c, 1.04); mascara(c, C.pd); },
    sob: { shirt: C.pd }, peito: (c) => { vest(c, C.p); c.torso.push(ell(P("spine2", 0, 0.02, 0.012), [0.144, 0.07, 0.132], C.k, 0.003), ell(P("spine", 0, 0.01, 0.01), [0.13, 0.05, 0.122], C.kd, 0.003)); colar(c); aljava(c, C.kd, NEG, C.g, [LBC, C.x, LBC]); correia(c, C.kd, 0.014); manga(c, C.pd, C.g); golaPele(c, LB, LBC, 0.09, 10, 0.9); cinto(c, C.kd, C.g, 0.138, null); bolsas(c, C.k, C.kd, [-0.7]); saiote(c, C.pd, C.g, 0.36, 0.142, 6, 0.12, [[0.8, 5.5]]); cauda(c); },
    ombros: (c) => { pelo(c.pad, "padL", [0.02, -0.02, 0], 0.08, 0.088, 11, 0.08, 0.034, LB, LBC, 0.7); c.pad.push(ell(P("padL", 0.006, 0.0, 0), [0.088, 0.05, 0.092], LB, 0.016), ell(P("padL", 0.016, 0.034, 0), [0.05, 0.024, 0.056], C.m, 0.003)); },
    maos: { m: C.k, e: C.g, placa: C.d, mao: C.kd, pelo: [LB, LBC] }, pernas: { m: C.pd, joelho: C.k, aneis: [C.kd, 2] }, pes: { m: C.kd, alta: true, pelo: [LB, LBC], aneis: [C.g, 1] },
  });
  traje("alcateia", "b", {
    esc: { locks: true },
    cab: (c) => lobo(c, 1.16),
    aberto: true, sob: LISO, peito: (c) => { colar(c, 0.0); golaPele(c, LB, LBC, 0.15, 14, 0.45); for (const s of PAR) strap(c, [["chest2", s * 0.12, 0.07], ["chest", s * 0.05, 0.0], ["spine", s * -0.05, 0.02]], 0.022, C.kd, 1); c.torso.push(ell(P("spine", 0, -0.02, 0.006), [0.146, 0.06, 0.122], C.k, 0.006), ell(P("hips", 0, 0.05), [0.158, 0.05, 0.13], C.k, 0.01)); cinto(c, C.kd, C.g, 0.164, null); saiote(c, LB, LBC, 0.34, 0.152, 9, 0.13); saiote(c, C.p, C.g, 0.44, 0.146, 4, 0.12); cauda(c), cauda(c, -1); },
    ombros: (c) => { O.ombroPele(c, LB, LBD, 1.12, 0.1, 12); bicos(c, OSSO, [[[0.05, 0.05, 0.04], [0.12, 0.15, 0.07], 0.024], [[0.06, 0.05, -0.03], [0.14, 0.13, -0.05], 0.024]]); },
    maos: { m: C.k, tiras: LBC, pelo: [LB, LBC], bico: OSSO, mao: C.kd }, pernas: { m: C.pd, joelho: C.k, bico: OSSO, pelo: [LB, LBC] }, pes: { m: C.kd, ponta: C.m, pelo: [LB, LBC], aneis: [OSSO, 1] },
  });
  traje("alcateia", "m", {
    esc: CABELO,
    cab: (c) => { lobo(c, 1.12); c.hat.push(ell(H(0, 0.36, 0.05), [0.022, 0.026, 0.022], C.x, 0.002), ring(H(0, 0.36, 0.045), 0.03, 0.007, C.g, 0.002)); },
    sob: { shirt: C.pd }, peito: (c) => { vest(c, C.p); c.torso.push(paint(box(P("chest", 0, 0, 0.16), [0.044, 0.42, 0.13], C.pd, 0.003))); for (const s of PAR) c.torso.push(paint(box(P("chest", s * 0.05, 0, 0.16), [0.006, 0.42, 0.13], C.g, 0.001))); lua(c, "chest", 0.03, 0.036); mangaLonga(c, C.p, LBC, 0.112, C.pd); golaPele(c, LB, LBC, 0.13, 13, 0.5); cinto(c, C.kd, C.g, 0.15, null); saiote(c, C.p, C.g, 0.64, 0.146, 2, 0.17); saiote(c, C.pd, C.g, 0.6, 0.15, 1, 0.165, [[-0.3, 0.3]]); cauda(c); },
    ombros: (c) => { manto(c, C.pd, C.g, 1.02); pelo(c.pad, "padL", [0.014, 0.02, 0], 0.074, 0.08, 11, 0.08, 0.032, LB, LBC, 0.6); },
    maos: { m: C.p, e: C.g, pelo: [LB, LBC], mao: C.pd }, pernas: { m: C.pd }, pes: { m: C.kd, pelo: [LB, LBC], e: C.g },
  });
  traje("alcateia", "l", {
    esc: CABELO,
    cab: (c) => { capuz(c, LBC, LB, { larg: 1.06, cauda: 0, gola: false }); lobo(c, 1.02, false); c.hat.push(ring(H(0, 0.206, -0.012), 0.136, 0.011, C.g, 0.002, { sz: 1.1 })); },
    sob: { shirt: LBC }, peito: (c) => { vest(c, LBC); mangaLonga(c, LBC, C.p, 0.104, C.p); saiote(c, LBC, C.g, 0.62, 0.146, 1, 0.16); for (const s of PAR) c.torso.push(paint(box(P("chest", s * 0.068, 0, 0.16), [0.034, 0.42, 0.13], C.p, 0.002, [0, 0, s * -0.07]))); saiote(c, C.p, C.g, 0.52, 0.152, 1, 0.165, [[-0.46, -0.16], [0.16, 0.46]]); lua(c, "chest", 0.01, 0.034); golaPele(c, LB, LBC, 0.1, 12, 0.6); cinto(c, C.kd, C.g, 0.153, null); },
    ombros: (c) => { manto(c, C.p, C.g, 1.04); pelo(c.pad, "padL", [0.012, 0.024, 0], 0.07, 0.076, 10, 0.07, 0.03, LB, LBC, 0.6); },
    maos: { m: LBC, e: C.p, mao: C.kd }, pernas: { m: LB }, pes: { m: C.kd, pelo: [LB, LBC], ponta: C.m },
  });
  traje("alcateia", "d", {
    esc: FRANJA,
    cab: (c) => { copa(c, C.p, [[0, 0.206, -0.012, 0.128], [0, 0.28, -0.02, 0.106]], 0.02); aba(c, C.p, 0.2, 0.024, 0.212, 1.1, C.pd); lobo(c, 0.8, false); cadeia(c.hat, [[H(0.1, 0.24, -0.08), 0.024], [H(0.16, 0.2, -0.2), 0.046], [H(0.17, 0.08, -0.29), 0.044], [H(0.15, -0.03, -0.31), 0.01]], [LB, LB, LBC], 0.016); },
    sob: { shirt: LBC }, peito: (c) => { vest(c, C.p); for (const s of PAR) c.torso.push(paint(cone(P("chest2", s * 0.12, 0.1, 0.12), P("spine", s * 0.028, 0.0, 0.16), 0.008, 0.008, C.g, 0))); for (const [b, y] of [["chest", 0.06], ["chest", 0.0], ["spine2", 0.05], ["spine2", 0.0]] as const) c.trim.push(ell(onTorso(c, b, 0, y, 1, 0.002), [0.0115, 0.0115, 0.0085], C.g, 0)); colar(c, 0.01); manga(c, C.p, C.g, 1.08); c.arm.push(faixa("upperArmL", -0.06, 0.02, LBC)); saiote(c, C.p, C.g, 0.3, 0.143, 5, 0.12); golaPele(c, LB, LBC, 0.09, 11, 0.7); cinto(c, C.kd, C.g, 0.143, null); cauda(c, -1); },
    ombros: (c) => { c.pad.push(ell(P("padL", 0.004, -0.01, 0), [0.092, 0.054, 0.096], C.pd, 0.012), carve(ell(P("padL", 0.018, -0.072, 0), [0.08, 0.048, 0.088], C.pd), 0.006)); pelo(c.pad, "padL", [0.014, 0.012, 0], 0.072, 0.078, 10, 0.07, 0.03, LB, LBC, 0.6); },
    maos: { m: C.pd, e: C.g, mao: LBC, boca: 0.066 }, pernas: { m: C.pd, aneis: [C.k, 1] }, pes: { m: C.kd, alta: true, pelo: [LB, LBC], fivela: C.g },
  });
  traje("alcateia", "a", {
    esc: FRENTE,
    cab: (c) => { capuz(c, C.kd, NEG, { gola: false }); lobo(c, 0.98); mascara(c, LBD); for (const s of PAR) c.hat.push(cone(H(s * 0.03, 0.03, 0.135), H(s * 0.032, -0.012, 0.142), 0.0085, 0.0015, OSSO, 0.001)); },
    sob: { shirt: C.kd }, peito: (c) => { vest(c, C.kd); escamas(c, [C.d, C.k], [["chest", 0.07], ["chest", 0.02], ["spine2", 0.05]], 5, 0.026); colar(c, 0.02); manga(c, C.kd, C.p); golaPele(c, LBD, LB, 0.085, 11, 0.8); c.trim.push(ell(P("spine", 0, -0.012, 0.008), [0.156, 0.054, 0.142], C.p, 0.008)); cadeia(c.trim, [[P("hips", 0.08, 0.04, 0.136), 0.018], [P("hips", 0.1, -0.08, 0.17), 0.028], [P("hips", 0.11, -0.2, 0.176), 0.02]], [C.p, C.pd], 0.005); saiote(c, C.k, C.kd, 0.26, 0.143, 5, 0.12, [[0.9, 5.4]]); cauda(c); for (const x of [0.13, 0.16]) c.trim.push(cone(P("hips", x, 0.06, 0.07), P("hips", x + 0.03, -0.09, 0.06), 0.01, 0.006, OSSO, 0.002)); },
    ombros: (c) => { pelo(c.pad, "padL", [0.018, -0.01, 0], 0.078, 0.086, 11, 0.075, 0.032, LBD, LB, 0.7); c.pad.push(ell(P("padL", 0.006, 0.0, 0), [0.086, 0.048, 0.09], LBD, 0.014)); bicos(c, OSSO, [[[0.05, 0.035, 0.0], [0.11, 0.09, 0.0], 0.018]]); },
    maos: { m: C.kd, tiras: LB, bico: OSSO, mao: NEG }, pernas: { m: C.kd, coxa: C.k, tiras: C.p }, pes: { m: NEG, alta: true, pelo: [LBD, LB], ponta: C.d },
  });
}
void corda, void corrente, void orelheiras, void calota, void laminas;

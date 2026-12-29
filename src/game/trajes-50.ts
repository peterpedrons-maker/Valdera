import type { Ctx } from "./gear";
import * as O from "./oficina";
import { FRANJA, FRENTE, H, PAR, TAPA, aba, aljava, aro, bicos, bolsas, box, brilha, cadeia, capuz, carve, casaco, cinto, cone, copa, correia, crina, ell, elmo, escarcela, faixa, franja, golaAlta, golaPele, laminas, manga, mangaLonga, manto, mascara, onTorso, paint, pelo, pena, placa, ring, saiote, strap, vest, type Cores, type V3 } from "./oficina";
import { P } from "./rig";
import { traje } from "./trajes";

// A faixa do nível 50, a roupa comum de quem chegou ao topo do que existe hoje.
// AÇO DAMASCO: dobrado cem vezes na forja, com a onda do metal à mostra, vinho por baixo e ouro velho na beira.
// COURO DE FOCA: liso, cinza-azulado, feito pra água gelada; o botão é osso de baleia e a costura é grossa. LOBO BRANCO: pelo claro e pano de gelo.
// SEDA: pesada e que muda de cor na dobra; a do Mago é turquesa e violeta, a do Clérigo é pérola e rosa.
const NEG = "#1d1b20", OSSO = "#f0e6d0", LISO = { shirt: "pele" }, CABELO = { hair: true, locks: true, fringe: true };
const mais = (p: V3, x: number, y: number, z = 0): V3 => [p[0] + x, p[1] + y, p[2] + z];
const FT: [number, number][] = [[-0.36, 0.36]];
// ================================================================== Aço Damasco
{
  const C: Cores = { m: "#8492ac", d: "#434e68", l: "#dce6f4", g: "#d0a04c", p: "#7a2440", pd: "#421226", k: "#5a3428", kd: "#2e1a18", x: "#ff5a78" };
  brilha(C);
  // a onda do aço: riscos claros e finos, em zigue-zague, por cima da chapa
  const onda = (c: Ctx, b: string, y: number, w: number, n = 7, h = 0.011) => { for (let i = 0; i < n; i++) { const x0 = -w + (i / n) * 2 * w, x1 = -w + ((i + 1) / n) * 2 * w; c.trim.push(cone(onTorso(c, b, x0, y + (i % 2 ? h : -h), 1, 0.003), onTorso(c, b, x1, y + (i % 2 ? -h : h), 1, 0.003), 0.0042, 0.0042, C.l, 0)); } };
  const gema = (c: Ctx, y: number, r = 0.03) => { const e = onTorso(c, "chest", 0, y, 1, 0.006); c.trim.push(ell(e, [r, r * 1.35, r * 0.4], C.g, 0.002), ell(mais(e, 0, 0, r * 0.26), [r * 0.62, r * 0.95, r * 0.34], C.x, 0)); for (const s of PAR) c.trim.push(cone(mais(e, s * r * 0.8, 0), mais(e, s * r * 2.6, r * 0.9, -0.006), r * 0.3, r * 0.06, C.g, 0.002)); };
  traje("damasco", "g", {
    cab: (c) => {
      elmo(c, C.m, "barbute"); aro(c, C.g, 0.176, 0.012);
      c.hat.push(paint(box(H(0, 0.3, 0), [0.011, 0.1, 0.3], C.g)), cone(H(0, 0.186, 0.142), H(0, 0.255, 0.156), 0.016, 0.006, C.g, 0.004), ell(H(0, 0.19, 0.152), [0.016, 0.022, 0.012], C.x, 0));
      for (const s of PAR) { for (let i = 0; i < 4; i++) c.hat.push(paint(cone(H(s * (0.03 + i * 0.026), 0.21, 0.13 - i * 0.014), H(s * (0.045 + i * 0.026), 0.29, 0.07 - i * 0.02), 0.0045, 0.0035, C.l, 0))); cadeia(c.hat, [[H(s * 0.13, 0.2, 0.0), 0.024], [H(s * 0.19, 0.255, -0.03), 0.02], [H(s * 0.2, 0.36, -0.09), 0.004]], C.g, 0.006); }
      crina(c, [C.p, C.pd], 0.075, 0.021, -0.3, 2, 10);
    },
    sob: { shirt: C.pd }, peito: (c) => { placa(c, C.m, C.d, C.l, "quina"); onda(c, "chest2", 0.03, 0.12); onda(c, "chest2", -0.01, 0.13); onda(c, "chest", -0.02, 0.12); gema(c, 0.05); golaAlta(c, C.m, C.g, 0.016); cinto(c, C.kd, C.g, 0.166, null); escarcela(c, [C.m, C.d, C.l], 3); saiote(c, C.p, C.g, 0.5, 0.15, 4, 0.12); },
    ombros: (c) => { laminas(c, [C.m, C.d, C.m, C.l], 1.16, C.g, 0.042); bicos(c, C.g, [[[0.05, 0.055, 0.0], [0.13, 0.17, -0.02], 0.03]]); c.pad.push(ell(P("padL", 0.062, 0.046, 0.0), [0.03, 0.03, 0.03], C.x, 0.002)); },
    maos: { m: C.m, e: C.g, boca: 0.086, placa: C.l, mao: C.kd, dorso: C.m, bico: C.g }, pernas: { m: C.pd, coxa: C.m, canela: C.m, joelho: C.g, e: C.g, bico: C.l }, pes: { m: C.d, peito: C.m, ponta: C.g, bico: 0.03, e: C.g },
  });
  traje("damasco", "p", {
    cab: (c) => {
      elmo(c, C.l, "t"); c.hat.push(paint(box(H(0, 0.19, 0.14), [0.01, 0.15, 0.03], C.g)), ring(H(0, 0.214, -0.012), 0.137, 0.014, C.g, 0.003, { sz: 1.08 }));
      for (const s of PAR) for (let i = 0; i < 4; i++) cadeia(c.hat, [[H(s * 0.128, 0.2 - i * 0.022, -0.01 - i * 0.01), 0.018], [H(s * (0.2 - i * 0.012), 0.25 - i * 0.045, -0.05), 0.016], [H(s * (0.24 - i * 0.028), 0.36 - i * 0.085, -0.12), 0.003]], i % 2 ? C.g : C.l, 0.004);
      c.hat.push(ell(H(0, 0.222, 0.138), [0.018, 0.024, 0.012], C.x, 0));
    },
    sob: { shirt: C.d, pants: C.d }, peito: (c) => { vest(c, C.p, 1.02); saiote(c, C.p, C.g, 0.58, 0.15, 3, 0.14); saiote(c, C.l, C.g, 0.52, 0.156, 1, 0.14, [[-0.22, 0.22]]); c.torso.push(ell(P("chest2", 0, 0.0, 0.014), [0.212, 0.098, 0.151], C.m, 0.004), ell(P("chest", 0, 0.05, 0.028), [0.19, 0.09, 0.15], C.m, 0.02), paint(ell(P("chest", 0, -0.03, 0), [0.3, 0.01, 0.3], C.g))); onda(c, "chest2", 0.02, 0.13); onda(c, "chest2", -0.02, 0.13); gema(c, 0.03, 0.034); golaAlta(c, C.l, C.g, 0.016); manga(c, C.d, C.g); cinto(c, C.kd, C.g, 0.16, null); },
    ombros: (c) => { laminas(c, [C.l, C.m, C.l], 1.14, C.g, 0.048); for (let i = 0; i < 3; i++) c.pad.push(cone(P("padL", 0.02 + i * 0.024, 0.06 - i * 0.014, 0), P("padL", 0.05 + i * 0.05, 0.19 - i * 0.04, -0.04), 0.026, 0.005, i % 2 ? C.l : C.g, 0.004)); },
    maos: { m: C.l, e: C.g, boca: 0.084, placa: C.g, mao: C.k, dorso: C.m }, pernas: { m: C.d, coxa: C.m, canela: C.l, joelho: C.g, e: C.g }, pes: { m: C.m, peito: C.l, ponta: C.g, e: C.g },
  });
}
// ================================================================== Couro de Foca
{
  const F: Cores = { m: "#5a7488", d: "#2f4354", l: "#a4c0ce", g: "#d8b678", p: "#c85a3e", pd: "#7a2f22", k: "#6a4a38", kd: "#33241e", x: "#e8f4f6" };
  brilha({ ...F, m: "#8aa4b4" });
  // botão de osso com a presilha de corda
  const presilha = (c: Ctx, b: string, y: number, x = 0) => { const e = onTorso(c, b, x, y, 1, 0.006); c.trim.push(cone(mais(e, -0.034, 0), mais(e, 0.034, 0), 0.0065, 0.0065, F.kd, 0.001), cone(mais(e, -0.018, 0, 0.007), mais(e, 0.018, 0, 0.007), 0.0095, 0.0075, OSSO, 0.001)); };
  // a mancha clara da foca, na barriga e no lombo
  const pinta = (l: import("./sculpt").Prim[], b: string, pts: V3[]) => { for (const [i, p] of pts.entries()) l.push(paint(ell(P(b, ...p), [0.012 + (i % 3) * 0.004, 0.012, 0.018], i % 2 ? F.l : F.d))); };
  const dorso = (c: Ctx) => pinta(c.torso, "chest", [[0.13, 0.08, 0.1], [-0.14, 0.05, 0.1], [0.1, 0.0, 0.13], [-0.1, -0.02, 0.13], [0.16, 0.02, 0.04], [-0.17, 0.0, 0.03], [0.08, 0.06, -0.13], [-0.06, 0.0, -0.14], [0.02, 0.1, -0.14]]);
  // dente de morsa atravessado
  const presa = (c: Ctx, s: number) => cadeia(c.hat, [[H(s * 0.1, 0.2, 0.09), 0.017], [H(s * 0.135, 0.13, 0.12), 0.015], [H(s * 0.12, 0.06, 0.15), 0.003]], OSSO, 0.003);
  traje("couro50", "c", {
    esc: FRENTE,
    cab: (c) => { capuz(c, F.m, F.d, { bico: 0.03 }); pinta(c.hat, "head", [[0.1, 0.3, 0.03], [-0.11, 0.28, 0.0], [0.05, 0.33, -0.06], [-0.05, 0.32, 0.05], [0.13, 0.22, -0.05], [-0.13, 0.21, -0.07]]); mascara(c, F.d); c.hat.push(ring(H(0, 0.196, 0.0), 0.139, 0.016, F.x, 0.006, { sz: 1.06 })); for (const s of PAR) presa(c, s); },
    sob: { shirt: F.d }, peito: (c) => { vest(c, F.m); dorso(c); for (const [b, y] of [["chest2", 0.04], ["chest", 0.03], ["chest", -0.03], ["spine2", 0.02]] as const) presilha(c, b, y); c.torso.push(ell(P("spine", 0, 0.01, 0.01), [0.13, 0.054, 0.122], F.k, 0.004), paint(ell(P("spine", 0, 0.05, 0), [0.3, 0.006, 0.3], F.g))); golaPele(c, F.x, F.l, 0.1, 11, 0.7); aljava(c, F.d, NEG, F.g, [F.x, F.p, F.x]); correia(c, F.kd, 0.015); manga(c, F.d, F.g, 1.04); cinto(c, F.kd, F.g, 0.14, F.k); bolsas(c, F.k, F.kd, [-0.8]); saiote(c, F.p, F.g, 0.42, 0.139, 5, 0.13, [[1.0, 5.3]]); saiote(c, F.m, F.x, 0.24, 0.145, 6, 0.11); },
    ombros: (c) => { c.pad.push(ell(P("padL", 0.004, -0.004, 0), [0.094, 0.06, 0.098], F.m, 0.014), carve(ell(P("padL", 0.02, -0.078, 0), [0.084, 0.05, 0.09], F.m), 0.006), paint(ell(P("padL", 0, -0.034, 0), [0.17, 0.008, 0.17], F.g))); pinta(c.pad, "padL", [[0.05, 0.03, 0.05], [0.07, 0.02, -0.03], [0.02, 0.05, 0.0]]); pelo(c.pad, "padL", [0.0, 0.034, 0], 0.05, 0.056, 9, 0.05, 0.026, F.x, F.l, 0.5); },
    maos: { m: F.m, e: F.g, placa: F.d, mao: F.kd, pelo: [F.x, F.l] }, pernas: { m: F.d, joelho: F.m, aneis: [F.k, 2] }, pes: { m: F.m, alta: true, pelo: [F.x, F.l], ponta: F.d, aneis: [F.k, 2], fivela: OSSO },
  });
  traje("couro50", "d", {
    esc: FRANJA,
    cab: (c) => { copa(c, F.m, [[0, 0.21, -0.012, 0.13], [0.01, 0.28, -0.02, 0.112], [0.03, 0.33, -0.04, 0.08]], 0.03); aba(c, F.m, 0.205, 0.03, 0.212, 1.08, F.d); c.hat.push(ring(H(0, 0.226, -0.012), 0.13, 0.017, F.p, 0.003, { sz: 1.04 }), cone(H(-0.03, 0.226, 0.13), H(0.03, 0.232, 0.13), 0.012, 0.009, OSSO, 0.002)); for (const [x, y, z, a] of [[0.2, 0.42, -0.12, F.x], [0.24, 0.35, -0.16, F.p]] as const) pena(c.hat, H(0.09, 0.25, -0.06), H(x, y, z), 0.032, a, F.g); },
    sob: { shirt: F.x }, peito: (c) => { vest(c, F.p); for (const s of PAR) c.torso.push(paint(box(P("chest", s * 0.13, 0.0, 0.16), [0.075, 0.4, 0.13], F.m, 0.002)), paint(box(P("chest", s * 0.053, 0.0, 0.16), [0.006, 0.4, 0.13], F.g, 0.001))); for (const [b, y] of [["chest2", 0.02], ["chest", 0.02], ["spine2", 0.05]] as const) presilha(c, b, y); manga(c, F.m, F.g, 1.12); c.arm.push(faixa("upperArmL", -0.06, 0.02, F.p)); golaPele(c, F.x, F.l, 0.09, 11, 0.8); cinto(c, F.kd, F.g, 0.144, null); saiote(c, F.m, F.g, 0.36, 0.144, 4, 0.12); saiote(c, F.p, F.g, 0.22, 0.15, 6, 0.12); },
    ombros: (c) => { manto(c, F.m, F.g, 0.98, F.p); franja(c, [F.g, F.x], 9, 0.06, -0.045); },
    maos: { m: F.m, e: F.g, mao: F.x, boca: 0.07 }, pernas: { m: F.d, coxa: F.p, aneis: [F.g, 1] }, pes: { m: F.m, alta: true, boca: F.p, bico: 0.04, fivela: F.g },
  });
  traje("couro50", "a", {
    esc: TAPA,
    cab: (c) => { capuz(c, F.d, NEG, { bico: 0.036, larg: 1.02 }); mascara(c, NEG); c.hat.push(paint(ell(H(0, 0.235, 0.0), [0.3, 0.006, 0.3], F.p))); for (const s of PAR) c.hat.push(cone(H(s * 0.07, 0.27, 0.11), H(s * 0.128, 0.33, 0.02), 0.016, 0.004, F.m, 0.004, { sz: 0.6 })); c.hat.push(ell(H(0, 0.252, 0.138), [0.016, 0.02, 0.011], F.p, 0.001)); },
    sob: { shirt: F.d }, peito: (c) => { vest(c, F.d); c.torso.push(paint(box(P("chest", 0.1, 0, 0.16), [0.09, 0.42, 0.13], F.m, 0.001, [0, 0, -0.3])), paint(cone(P("chest2", 0.1, 0.13, 0.13), P("spine", -0.08, -0.03, 0.15), 0.008, 0.008, F.p, 0))); presilha(c, "chest", 0.04, 0.06), presilha(c, "chest", -0.03, 0.03); manga(c, F.d, F.p); golaAlta(c, F.d, F.p, 0.012); cinto(c, F.kd, F.g, 0.142, null); for (const s of PAR) strap(c, [["chest2", s * 0.13, 0.08], ["chest", s * 0.02, 0.0], ["spine", s * -0.11, 0.0]], 0.014, F.kd, 1); bolsas(c, F.kd, NEG, [-0.9, 0.9]); saiote(c, F.m, F.p, 0.3, 0.144, 4, 0.12, [[0.85, 5.4]]); },
    ombros: (c) => { [F.m, F.d].forEach((q, i) => c.pad.push(ell(P("padL", 0.004 + i * 0.012, -0.008 - i * 0.03, 0), [0.088 + i * 0.006, 0.05 - i * 0.005, 0.092 + i * 0.006], q, 0.004))); c.pad.push(carve(ell(P("padL", 0.02, -0.104, 0), [0.086, 0.05, 0.094], F.d), 0.006)); bicos(c, OSSO, [[[0.04, 0.03, 0.04], [0.1, 0.07, 0.06], 0.014], [[0.045, 0.03, 0.0], [0.11, 0.08, 0.0], 0.015], [[0.04, 0.03, -0.04], [0.1, 0.07, -0.06], 0.014]]); },
    maos: { m: F.d, e: F.p, placa: F.m, mao: NEG, bico: OSSO }, pernas: { m: F.d, coxa: F.m, tiras: F.kd }, pes: { m: F.d, alta: true, boca: F.m, aneis: [F.p, 1], bico: 0.03 },
  });
}
// ================================================================== Lobo Branco
{
  const B: Cores = { m: "#dfe6ee", d: "#a4b2c4", l: "#ffffff", g: "#c8d8e8", p: "#3f7fa8", pd: "#1f4a6a", k: "#5a4238", kd: "#2e221e", x: "#8ff0ff" };
  brilha({ ...B, m: "#b8c4d4" });
  traje("pele50", "b", {
    esc: { locks: true },
    cab: (c) => {
      // o focinho é uma máscara de prata; o resto é pelo
      c.hat.push(ell(H(0, 0.24, -0.02), [0.14, 0.108, 0.152], B.m, 0.03), carve(ell(H(0, 0.1, 0.05), [0.13, 0.1, 0.16], B.m), 0.012), cone(H(0, 0.27, 0.09), H(0, 0.236, 0.23), 0.058, 0.03, B.g, 0.014), ell(H(0, 0.248, 0.248), [0.02, 0.015, 0.014], B.pd, 0.003));
      for (const s of PAR) { c.hat.push(cone(H(s * 0.08, 0.3, -0.01), H(s * 0.118, 0.44, -0.04), 0.042, 0.004, B.m, 0.012, { sz: 0.55 }), paint(cone(H(s * 0.082, 0.32, 0.015), H(s * 0.112, 0.41, -0.012), 0.022, 0.004, B.p, 0)), ell(H(s * 0.05, 0.288, 0.13), [0.016, 0.009, 0.011], B.x, 0.001)); for (const [x, z] of [[0.04, 0.17], [0.026, 0.21]]) c.hat.push(cone(H(s * x, 0.232, z), H(s * x, 0.176, z + 0.006), 0.011, 0.002, B.l, 0.001)); }
      pelo(c.hat, "head", [0, 0.17, -0.02], 0.128, 0.138, 12, 0.13, 0.038, B.m, B.d, 0.9, 1, Math.PI * 2 - 1);
    },
    aberto: true, sob: LISO, peito: (c) => { golaPele(c, B.m, B.d, 0.16, 15, 0.5); for (const s of PAR) strap(c, [["chest2", s * 0.13, 0.08], ["chest", s * 0.05, 0.0], ["spine", s * -0.06, 0.02]], 0.026, B.pd, 1); const e = onTorso(c, "chest", 0, 0.02, 1, 0.02); c.trim.push(ell(e, [0.046, 0.05, 0.016], B.g, 0.003), ell(mais(e, 0, 0, 0.012), [0.026, 0.03, 0.012], B.x, 0)); c.torso.push(ell(P("spine", 0, -0.02, 0.006), [0.15, 0.06, 0.124], B.p, 0.008), ell(P("hips", 0, 0.05), [0.158, 0.05, 0.13], B.k, 0.01)); for (const y of [-0.045, -0.01]) c.torso.push(paint(ell(P("spine", 0, y, 0), [0.3, 0.006, 0.3], B.g))); cinto(c, B.kd, B.g, 0.164, null); saiote(c, B.p, B.g, 0.46, 0.148, 4, 0.12); saiote(c, B.m, B.d, 0.32, 0.156, 9, 0.13); cadeia(c.trim, [[P("hips", 0.1, 0.03, -0.12), 0.024], [P("hips", 0.16, -0.1, -0.2), 0.054], [P("hips", 0.18, -0.27, -0.23), 0.056], [P("hips", 0.15, -0.44, -0.2), 0.012]], [B.m, B.m, B.d], 0.02); },
    ombros: (c) => { O.ombroPele(c, B.m, B.d, 1.18, 0.11, 13); bicos(c, B.g, [[[0.05, 0.06, 0.04], [0.11, 0.17, 0.07], 0.022], [[0.07, 0.06, 0.0], [0.15, 0.17, 0.0], 0.026], [[0.05, 0.06, -0.04], [0.11, 0.17, -0.07], 0.022]]); },
    maos: { m: B.k, tiras: B.p, pelo: [B.m, B.d], bico: B.g, mao: B.kd }, pernas: { m: B.pd, joelho: B.k, bico: B.g, pelo: [B.m, B.d] }, pes: { m: B.k, ponta: B.g, pelo: [B.m, B.d], aneis: [B.p, 2] },
  });
}
// ================================================================== Seda
{
  const S: Cores = { m: "#2f8f9a", d: "#1a4f62", l: "#7fdcd8", g: "#e6bc5a", p: "#6a3fa0", pd: "#36205c", k: "#6a4a3a", kd: "#33221e", x: "#ffd0f0" };
  brilha({ ...S, m: "#e6bc5a" });
  // flor bordada: cinco pétalas de linha de ouro
  const flor = (c: Ctx, b: string, x: number, y: number, r: number, a: string, m: string) => { const e = onTorso(c, b, x, y, 1, 0.004); for (let i = 0; i < 5; i++) { const w = (i / 5) * 6.283 + 0.3; c.trim.push(ell(mais(e, Math.cos(w) * r, Math.sin(w) * r), [r * 0.62, r * 0.62, r * 0.2], a, 0.002)); } c.trim.push(ell(mais(e, 0, 0, r * 0.12), [r * 0.4, r * 0.4, r * 0.26], m, 0)); };
  traje("tecido50", "m", {
    esc: CABELO,
    cab: (c) => {
      // chapéu alto de seda, com a ponta caída e um véu curto atrás
      copa(c, S.m, [[0, 0.21, -0.012, 0.132], [0, 0.3, -0.03, 0.1], [0.02, 0.39, -0.07, 0.064], [0.07, 0.45, -0.13, 0.034], [0.13, 0.43, -0.18, 0.012]], 0.03); aba(c, S.m, 0.22, 0.026, 0.21, 1.02, S.p); c.hat.push(ring(H(0, 0.224, -0.012), 0.132, 0.016, S.g, 0.003, { sz: 1.04 }), ell(H(0, 0.236, 0.128), [0.024, 0.032, 0.014], S.g, 0.002), ell(H(0, 0.236, 0.138), [0.014, 0.021, 0.011], S.x, 0), ell(H(0.135, 0.41, -0.185), [0.02, 0.024, 0.02], S.g, 0.002));
      for (const y of [0.3, 0.37]) c.hat.push(paint(ell(H(0.01, y, -0.03), [0.2, 0.005, 0.2], S.l)));
    },
    sob: { shirt: S.pd }, peito: (c) => { vest(c, S.m); casaco(c, S.p, S.pd, S.g, 4); mangaLonga(c, S.p, S.g, 0.124, S.m); golaAlta(c, S.p, S.g, 0.034); flor(c, "chest", 0, 0.05, 0.028, S.g, S.x); cinto(c, S.pd, S.g, 0.15, null); saiote(c, S.l, S.g, 0.66, 0.144, 1, 0.17, FT); saiote(c, S.m, S.g, 0.64, 0.148, 2, 0.18); saiote(c, S.p, S.g, 0.56, 0.155, 2, 0.19, [[0.5, 5.78]]); for (const s of PAR) flor(c, "spine", s * 0.07, -0.05, 0.014, S.g, S.x); },
    ombros: (c) => { manto(c, S.p, S.g, 1.08, S.m); for (let i = 0; i < 3; i++) c.pad.push(cone(P("padL", 0.02 + i * 0.02, 0.03 - i * 0.02, 0), P("padL", 0.07 + i * 0.05, 0.13 - i * 0.05, -0.03), 0.03, 0.005, i % 2 ? S.l : S.m, 0.006, { sz: 1.3 })); },
    maos: { m: S.p, e: S.g, boca: 0.076, mao: S.m }, pernas: { m: S.pd }, pes: { m: S.p, e: S.g, bico: 0.045, ponta: S.m },
  });
  const L: Cores = { m: "#f6efe6", d: "#cfbfae", l: "#ffffff", g: "#d89a7a", p: "#c06a7a", pd: "#7a3444", k: "#7a5a44", kd: "#3e2a22", x: "#ffe08a" };
  brilha({ ...L, m: "#d89a7a" });
  traje("tecido50", "l", {
    esc: FRENTE,
    cab: (c) => {
      // véu de seda com um diadema em raio
      capuz(c, L.m, L.p, { larg: 1.08, cauda: 0 }); c.hat.push(ring(H(0, 0.226, -0.012), 0.144, 0.014, L.g, 0.003, { sz: 1.08 })); for (let i = 0; i < 9; i++) { const a = -1.35 + (i / 8) * 2.7, k = i % 2 ? 0.075 : 0.125 - Math.abs(i - 4) * 0.012; c.hat.push(cone(H(Math.sin(a) * 0.14, 0.235, Math.cos(a) * 0.15 - 0.012), H(Math.sin(a) * 0.17, 0.235 + k, Math.cos(a) * 0.16 - 0.03), 0.012, 0.003, i % 2 ? L.x : L.g, 0.002)); } c.hat.push(ell(H(0, 0.232, 0.148), [0.02, 0.026, 0.012], L.x, 0));
    },
    sob: { shirt: L.m }, peito: (c) => { vest(c, L.m); mangaLonga(c, L.m, L.g, 0.116, L.p); saiote(c, L.m, L.g, 0.68, 0.146, 2, 0.17); saiote(c, L.p, L.g, 0.58, 0.153, 1, 0.17, [[-0.34, 0.34], [Math.PI - 0.42, Math.PI + 0.42]]); c.torso.push(paint(box(P("chest", 0, 0, 0.16), [0.07, 0.42, 0.13], L.p, 0.003))); for (const s of PAR) c.torso.push(paint(box(P("chest", s * 0.076, 0, 0.16), [0.007, 0.42, 0.13], L.g, 0.001))); flor(c, "chest", 0, 0.05, 0.03, L.g, L.x); flor(c, "spine2", 0, 0.0, 0.017, L.g, L.x); golaAlta(c, L.p, L.g, 0.022); cinto(c, L.pd, L.g, 0.152, null); },
    ombros: (c) => { manto(c, L.p, L.g, 1.1, L.m); franja(c, [L.g], 10, 0.04, -0.05); c.pad.push(ell(P("padL", 0.03, 0.03, 0), [0.044, 0.026, 0.05], L.g, 0.003), ell(P("padL", 0.044, 0.044, 0), [0.022, 0.018, 0.026], L.x, 0)); },
    maos: { m: L.m, e: L.g, boca: 0.074, mao: L.m }, pernas: { m: L.d }, pes: { m: L.p, e: L.g, ponta: L.m },
  });
}

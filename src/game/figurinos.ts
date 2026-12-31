import { type Appearance, type Ctx, type Equipment, type Item, capeBody, naCapa, pontoCapa } from "./gear";
import type { HandPose } from "./articulation";
import {
  H, PAR, pala, strap, aba, aljava, aro, bicos, bolsas, bota, calca, calota, cadeia, casaco, chaves, cinto, copa, coifa, corda, correia, corrente, correnteNo, crina, elmo, escamas, escarcela, franja, golaAlta, golaPele, laminas, lenco, luva, manga, mangaLonga, manto, nasal, ombroPele, orelheiras, onTorso, pelo, pena, placa, rebites, saiote, shade, tachas, vest, xadrez, type V3,
} from "./oficina";
import { cara } from "./bichos/figura";
import { mvAll } from "./bichos/base";
import { P } from "./rig";
import { box, carve, cone, ell, markShiny, paint, ring, type Prim } from "./sculpt";

// Roupa dos chefes de forma humana, vestida no corpo do personagem (corpo-heroi.ts). Cada um tem a sua, montada
// com os moldes da oficina: camada de baixo, roupa, couraça ou casaco, cinto carregado, ombro, luva, calça, bota,
// capa e uma cabeça que se reconhece de longe. As cores saem do desenho de `bichos/chefes-gente.ts`.
export interface Figurino {
  app: Appearance;
  rosto?: false; // sem rosto pintado: caveira, máscara, saco
  porte?: number; // largura do peito e do ombro (1 = herói)
  cabeca?: number;
  maos?: HandPose;
  flutua?: boolean;
  veste: (c: Ctx) => void;
}
const G = "#e0b24a", GD = "#9a7028", AC = "#aeb9c6", AD = "#66707f", AL = "#dfe7f0";
markShiny(0.8, G, AC, AL, "#c8923a", "#c8a04a"), markShiny(0.5, GD, AD, "#7a5424");
const A = (o: Partial<Appearance>): Appearance => ({ female: false, skin: "#d09a70", hair: "none", hair1: "#2e1e18", hair2: "#5a4030", beard: "none", shirt: "#d8c8a0", pants: "#4a4038", ...o });
const h0 = P("head");
const peito = (c: Ctx, x: number, y: number, r: V3, col: string, lift = 0.004, b = "chest", k = 0.002) => c.trim.push(ell(onTorso(c, b, x, y, 1, lift), r, col, k));
const { sin, cos, PI, abs } = Math;
// olho aceso, por cima da pintura
const olhos = (c: Ctx, col: string, r = 0.019) => { for (const s of PAR) c.hat.push(ell(H(0.0415 * s, 0.127, 0.113), [r, r * 0.72, 0.013], col, 0)); };
// caveira no lugar da cabeça
function cranio(c: Ctx, osso: string, luz: string) {
  c.head.length = 0;
  c.hideHair = true;
  c.head.push(...mvAll(cara({ s: osso, skull: true, glow: luz }), h0));
  for (const s of PAR) c.hat.push(ell(H(0.045 * s, 0.143, 0.104), [0.0185, 0.0185, 0.012], luz, 0));
  for (const s of PAR) c.head.push(ell(H(0.078 * s, 0.09, 0.07), [0.03, 0.018, 0.034], osso, 0.02));
}
const pesc = (c: Ctx, col: string) => c.torso.push(paint(ell(P("neck", 0, 0, 0), [0.09, 0.08, 0.09], col)));
// capa pesada: gola enrolada atrás do pescoço e um broche de cada lado
const capa = (c: Ctx, m: string, t: string, len: number, st: Parameters<typeof capeBody>[5], broche = G) => {
  c.collar.push(ell(P("chest2", 0, 0.115, -0.1), [0.205, 0.05, 0.07], m, 0.03), ell(P("chest2", 0, 0.142, -0.112), [0.15, 0.026, 0.052], shade(m, 0.8), 0.01));
  for (const s of PAR) c.collar.push(cone(P("chest2", 0.17 * s, 0.112, -0.07), P("chest2", 0.125 * s, 0.095, 0.095), 0.04, 0.026, m, 0.02), ell(P("chest2", 0.118 * s, 0.084, 0.128), [0.027, 0.027, 0.012], broche, 0.003), ell(P("chest2", 0.118 * s, 0.084, 0.14), [0.012, 0.012, 0.007], shade(broche, 0.6), 0));
  capeBody(c, 0.5, len, m, t, st);
};
const coroa = (c: Ctx, y: number, r: number, col: string, gema: string, n = 8, h = 0.085, z = -0.012, torta = 0) => {
  c.hat.push(ring(H(0, y, z), r, 0.0165, col, 0.004, { sz: 1.08 }), ring(H(0, y + 0.024, z), r * 1.01, 0.008, shade(col, 0.7), 0.002, { sz: 1.08 }));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI, s = sin(a), k = cos(a), l = h * (i % 2 ? 0.66 : 1);
    c.hat.push(cone(H(s * r, y + 0.01, z + k * r * 1.08), H(s * r * 1.14 + torta * 0.1, y + l + torta * s * 0.03, z + k * r * 1.22), 0.0215, 0.005, col, 0.006), ell(H(s * r * 1.15 + torta * 0.1, y + l + torta * s * 0.03, z + k * r * 1.23), [0.0105, 0.0105, 0.0105], i % 2 ? col : gema, 0));
    if (i % 2 === 0) c.hat.push(ell(H(s * (r + 0.014), y + 0.002, z + k * (r + 0.014) * 1.08), [0.0125, 0.0125, 0.0125], gema, 0));
  }
};
const espinhaco = (c: Ctx, col: string, l: [V3, V3, number][]) => l.forEach(([a, b, r]) => c.collar.push(cone(P("chest2", ...a), P("chest2", ...b), r, r * 0.12, col, 0.008)));
// chapéu de três bicos
function tricornio(c: Ctx, m: string, d: string, friso: string, k = 1) {
  c.hat.push(ell(H(0, 0.225, -0.014), [0.128 * k, 0.098, 0.14 * k], m, 0.012), carve(box(H(0, 0.1, 0), [0.4, 0.092, 0.4], m, 0.002), 0.004), ell(H(0, 0.205, -0.01), [0.17 * k, 0.022, 0.175 * k], m, 0.01));
  const t: [V3, V3][] = [[[-0.185, 0.225, -0.08], [0, 0.262, 0.215]], [[0.185, 0.225, -0.08], [0, 0.262, 0.215]], [[-0.185, 0.225, -0.08], [0.185, 0.225, -0.08]]];
  t.forEach(([a, b], i) => {
    const q: V3 = [(a[0] + b[0]) / 2 * 1.12, 0.3, (a[2] + b[2]) / 2 * 1.02 - (i === 2 ? 0.07 : 0)], v = (p: V3, y = 0): V3 => H(p[0] * k, p[1] + y, p[2] * k);
    for (const [p, r] of [[a, q], [q, b]] as [V3, V3][]) c.hat.push(cone(v(p, -0.012), v(r, -0.03), 0.02, 0.02, m, 0.008, { sz: 0.7 }), cone(v(p, 0.006), v(r, 0.01), 0.02, 0.022, m, 0.012, { sz: 0.7 }), cone(v(p, 0.022), v(r, 0.036), 0.0095, 0.0095, friso, 0.002));
  });
  c.hat.push(paint(ell(H(0, 0.222, -0.012), [0.16 * k, 0.012, 0.17 * k], d)));
}
// dragona de oficial
const dragona = (c: Ctx, m: string, d: string) => {
  c.pad.push(ell(P("padL", 0.012, 0.012, 0), [0.104, 0.038, 0.1], m, 0.006), ring(P("padL", 0.022, 0.004, 0), 0.088, 0.013, d, 0.003));
  franja(c, [m, d], 11, 0.085, -0.004);
};
const lapela = (c: Ctx, col: string, friso: string, w = 0.07) => {
  for (const s of PAR) c.torso.push(paint(cone(P("chest2", s * w, 0.12, 0.13), P("spine", s * w * 0.9, 0.0, 0.14), 0.034, 0.024, col, 0)), paint(cone(P("chest2", s * (w + 0.036), 0.12, 0.13), P("spine", s * (w * 0.9 + 0.026), 0.0, 0.14), 0.0075, 0.0065, friso, 0)));
};
const frente = (c: Ctx, col: string, w = 0.05) => c.torso.push(paint(cone(P("chest2", 0, 0.13, 0.13), P("hips", 0, 0.05, 0.13), w, w * 0.8, col, 0)));
const alamares = (c: Ctx, col: string, n = 4, w = 0.075) => { for (let i = 0; i < n; i++) { const b = i < 2 ? "chest" : "spine2", y = (i < 2 ? 0.08 : 0.115) - i * 0.052; for (const s of PAR) { const a = onTorso(c, b, 0.016 * s, y, 1, 0.004), e = onTorso(c, b, w * s, y + 0.012, 1, 0.003); c.trim.push(cone(a, e, 0.0075, 0.0075, col, 0.003), ell(e, [0.014, 0.014, 0.009], col, 0.003), ell(a, [0.0125, 0.0125, 0.009], col, 0.002)); } } };

// ---- Fortim Abandonado: tear da estepe. Barra com dentes, e fita pendurada com a ponta em ouro
const FT = { m: "#b08a52", d: "#74562f", l: "#dcbd80", g: "#e2bf6a", p: "#2f8a8a", pd: "#1c5557", k: "#8a5a3a", kd: "#4a2e1f", x: "#d9822e", f1: "#a89572", f2: "#e6dac0" };
const tear = (c: Ctx, b: string, y: number, n = 9, base = FT.x) => {
  c.torso.push(paint(ell(P(b, 0, y, 0), [0.34, 0.023, 0.34], base)), paint(ell(P(b, 0, y + 0.025, 0), [0.34, 0.005, 0.34], FT.g)), paint(ell(P(b, 0, y - 0.025, 0), [0.34, 0.005, 0.34], FT.g)));
  for (const s of PAR) for (let i = 0; i < n; i++) c.torso.push(paint(ell(onTorso(c, b, (i - (n - 1) / 2) * 0.036, y, s, 0), [0.0115, 0.0145, 0.03], i % 2 ? FT.pd : FT.f2)));
};
const fitas = (out: Prim[], b: string, l: [number, number][], y: number, len: number, w = 0.013) => l.forEach(([x, z], i) => {
  const col = [FT.x, FT.f2, FT.p, FT.g][i % 4], q = len * (0.8 + ((i * 7) % 5) * 0.09);
  out.push(cone(P(b, x * 1.25, y, z * 1.25), P(b, x * 2.4, y - q, z * 2.4), w * 0.8, w, col, 0.004, { sz: 0.5 }), ell(P(b, x * 2.42, y - q - 0.008, z * 2.42), [w * 1.15, 0.014, w * 0.8], FT.g, 0.002));
});

const F: Record<string, Figurino> = {
  // ------------------------------------------------------------ Boldo: gibão de couraça de porta, faixa de força na cintura, pelo nos ombros, cabeça raspada
  boldo: {
    app: A({ skin: "#e0c0a4", hair: "none", hair1: "#4a3428", hair2: "#7a5a44", beard: "big", shirt: "#8d8674", pants: FT.kd }), porte: 1.36, cabeca: 1.14,
    veste: (c) => {
      calca(c, { m: "#5a4030", larga: true, joelho: FT.m, pelo: [FT.f1, FT.f2] }), bota(c, { m: FT.k, alta: true, boca: FT.f2, ponta: FT.d, aneis: [FT.kd, 3], fivela: FT.g });
      vest(c, "#8d8674", 1.03), c.torso.push(paint(cone(P("chest2", 0, 0.14, 0.14), P("chest", 0, 0.02, 0.17), 0.075, 0.02, c.a.skin, 0)));
      // tábuas da folha do portão, serradas e amarradas no peito
      for (const x of [-0.108, -0.036, 0.036, 0.108]) { const a = onTorso(c, "chest2", x, 0.005, 1, 0.012), b = onTorso(c, "spine2", x * 0.92, 0.0, 1, 0.03); c.trim.push(box([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + 0.012], [0.0345, (a[1] - b[1]) / 2 + 0.045 - abs(x) * 0.22, 0.02], abs(x) > 0.1 ? "#7a5636" : "#8f6844", 0.007, [Math.atan2(b[2] - a[2], a[1] - b[1]), x * 2, 0], 0.002)); }
      // duas cintas de ferro de dobradiça, com cravo
      for (const y of [0.025, -0.075]) { const l = [-0.15, -0.09, -0.03, 0.03, 0.09, 0.15].map((x): V3 => { const e = onTorso(c, "chest", x, y + 0.03, 1, 0.044); return [e[0], e[1], e[2] + 0.012]; }); cadeia(c.trim, l.map((q): [V3, number] => [q, 0.0165]), "#50525e", 0.003); for (const q of l) c.trim.push(ell([q[0], q[1], q[2] + 0.015], [0.0115, 0.0115, 0.009], "#a8b0bc", 0)); }
      golaPele(c, FT.f1, FT.f2, 0.17, 16, 0.4), correia(c, FT.kd, 0.024), correia(c, FT.kd, 0.024, -1);
      cinto(c, FT.kd, FT.g, 0.178, null), tear(c, "hips", 0.1, 11), tear(c, "hips", 0.045, 11, FT.p);
      saiote(c, FT.k, FT.x, 0.5, 0.172, 4, 0.13, [[0.4, PI * 2 - 0.4]]), saiote(c, FT.p, FT.g, 0.46, 0.17, 1, 0.12, [[-0.2, 0.2]]);
      ombroPele(c, FT.f1, FT.f2, 1.26, 0.14, 14), c.pad.push(ell(P("padL", 0.03, 0.055, 0), [0.075, 0.034, 0.085], FT.m, 0.004), ell(P("padL", 0.036, 0.086, 0), [0.026, 0.016, 0.026], FT.p, 0.002));
      manga(c, "#8d8674", FT.x, 1.12), luva(c, { m: FT.k, e: FT.x, boca: 0.084, mao: FT.kd, aneis: [FT.g, 2], pelo: [FT.f1, FT.f2] }), chaves(c, "#8a94a2");
      aro(c, FT.x, 0.196, 0.02, 0.13), aro(c, FT.g, 0.218, 0.007, 0.127), aro(c, FT.g, 0.174, 0.007, 0.13);
      for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI; c.hat.push(ell(H(sin(a) * 0.146, 0.196, cos(a) * 0.158 - 0.012), [0.011, 0.012, 0.011], i % 2 ? FT.f2 : FT.pd, 0)); }
      // trança comprida só no alto da cabeça raspada
      cadeia(c.hat, [[H(0, 0.315, -0.05), 0.034], [H(0, 0.33, -0.14), 0.036], [H(0, 0.22, -0.21), 0.033], [H(0.01, 0.09, -0.215), 0.029], [H(0.02, -0.05, -0.205), 0.024], [H(0.02, -0.13, -0.2), 0.008]], ["#4a3428", "#5e4434"], 0.014); for (const [y, z] of [[0.33, -0.1], [0.1, -0.216], [-0.06, -0.206]]) c.hat.push(ell(H(0.01, y, z), [0.037, 0.015, 0.037], FT.g, 0.003));
      cadeia(c.hat, [[H(0, -0.03, 0.115), 0.032], [H(0, -0.1, 0.14), 0.027], [H(0, -0.17, 0.15), 0.01]], ["#4a3428", "#5e4434"], 0.014), c.hat.push(ell(H(0, -0.075, 0.133), [0.032, 0.013, 0.032], FT.g, 0.002));
    },
  },
  // ------------------------------------------------------------ Sarnai: túnica em camadas de tear, toucado alto, uma fita por criança que viu nascer
  sarnai: {
    app: A({ female: true, skin: "#ecd2ba", hair: "medio", hair1: "#8a847c", hair2: "#cdc6ba", shirt: FT.f2, pants: FT.pd }), porte: 1.04, cabeca: 1.22,
    veste: (c) => {
      calca(c, { m: FT.pd }), bota(c, { m: FT.k, alta: true, boca: FT.f2, bico: 0.05, aneis: [FT.x, 2] });
      vest(c, FT.p), c.torso.push(paint(cone(P("chest2", 0.09, 0.13, 0.11), P("spine", -0.07, 0, 0.15), 0.03, 0.03, FT.x, 0)), paint(cone(P("chest2", 0.12, 0.14, 0.11), P("spine", -0.04, 0.01, 0.15), 0.006, 0.006, FT.g, 0)), paint(cone(P("chest2", 0.06, 0.12, 0.11), P("spine", -0.1, -0.01, 0.15), 0.006, 0.006, FT.g, 0)));
      saiote(c, FT.f2, FT.x, 0.72, 0.146, 1, 0.19), saiote(c, FT.p, FT.g, 0.6, 0.158, 1, 0.19), saiote(c, FT.x, FT.g, 0.62, 0.17, 1, 0.19, [[-0.17, 0.17]]), saiote(c, FT.pd, FT.x, 0.32, 0.172, 2, 0.19, [[0.42, PI * 2 - 0.42]]);
      cinto(c, FT.kd, FT.g, 0.15, null), tear(c, "hips", 0.1, 9), tear(c, "chest2", 0.05, 9);
      mangaLonga(c, FT.p, FT.x, 0.115, FT.f2), luva(c, { m: FT.f2, e: FT.x, curta: true });
      // fitas de nascimento: presas na cintura e nas costas, de todas as cores
      fitas(c.trim, "hips", [[-0.17, 0.02], [-0.15, 0.09], [-0.1, 0.14], [0.1, 0.14], [0.15, 0.09], [0.17, 0.02], [0.14, -0.09], [-0.14, -0.09], [0.06, -0.14], [-0.06, -0.14], [0, -0.15]], 0.01, 0.46);
      golaPele(c, FT.f1, FT.f2, 0.075, 13, 0.6), franja(c, [FT.x, FT.f2, FT.p, FT.g], 9, 0.12, -0.03), c.pad.push(ell(P("padL", 0.004, -0.004, 0), [0.1, 0.06, 0.106], FT.pd, 0.02), carve(ell(P("padL", 0.018, -0.07, 0), [0.086, 0.048, 0.096], FT.pd), 0.006), paint(ell(P("padL", 0.004, 0.01, 0), [0.17, 0.009, 0.17], FT.g)));
      capa(c, FT.pd, FT.x, 0.86, { hem: 0.05, flare: 0.45 }, FT.g);
      // toucado: coluna larga em cima, faixas, moedas e cordões que descem até o peito
      copa(c, FT.p, [[0, 0.21, -0.012, 0.132], [0, 0.33, -0.016, 0.116], [0, 0.47, -0.024, 0.146], [0, 0.49, -0.024, 0.12]], 0.012);
      for (const [y, h, col] of [[0.255, 0.014, FT.x], [0.28, 0.005, FT.g], [0.232, 0.005, FT.g], [0.36, 0.022, FT.x], [0.388, 0.005, FT.g], [0.332, 0.005, FT.g], [0.46, 0.012, FT.f2]] as const) c.hat.push(paint(ell(H(0, y, 0), [0.24, h, 0.24], col)));
      for (let i = 0; i < 11; i++) { const a = -1.25 + i * 0.25; c.hat.push(ell(H(sin(a) * 0.137, 0.206, cos(a) * 0.15 - 0.012), [0.014, 0.017, 0.006], FT.g, 0)); }
      for (const s of PAR) for (const [k, z] of [[0, 0.05], [1, 0.01], [2, -0.04]] as const) cadeia(c.hat, [[H(s * 0.132, 0.24, z), 0.011], [H(s * 0.15, 0.08, z + 0.02), 0.01], [H(s * (0.15 - k * 0.008), -0.08 - k * 0.03, z + 0.05), 0.012]], [[FT.x, FT.g], [FT.f2, FT.p], [FT.p, FT.x]][k], 0.003), c.hat.push(ell(H(s * (0.15 - k * 0.008), -0.095 - k * 0.03, z + 0.05), [0.017, 0.021, 0.014], FT.g, 0.002));
      c.hat.push(ell(H(0, 0.36, 0.1), [0.032, 0.042, 0.018], FT.g, 0.003), ell(H(0, 0.36, 0.116), [0.018, 0.026, 0.01], "#c8443a", 0));
    },
  },
  // ------------------------------------------------------------ Arslan: elmo em ponta com crina, casaco de placas costuradas, pele de lobo no ombro, doze nós na faixa
  arslan: {
    app: A({ skin: "#dcb898", hair: "medio", hair1: "#3a3432", hair2: "#a8a09a", beard: "long", shirt: FT.pd, pants: "#3a2c24" }), porte: 1.22, cabeca: 1.18,
    veste: (c) => {
      const AO = "#8e97a4", AO2 = "#c4ccd6", AO3 = "#5c6674";
      calca(c, { m: "#3a2c24", coxa: FT.m, canela: AO, joelho: AO2, e: FT.g, larga: true }), escarcela(c, [FT.m, FT.l, FT.d], 3), bota(c, { m: FT.k, alta: true, boca: FT.f2, bico: 0.05, peito: AO, aneis: [FT.kd, 2], fivela: FT.g });
      vest(c, FT.pd, 1.04), saiote(c, FT.pd, FT.x, 0.66, 0.158, 2, 0.16, [[0.32, PI * 2 - 0.32]]), saiote(c, FT.f2, FT.x, 0.6, 0.155, 1, 0.14, [[-0.22, 0.22]]);
      escamas(c, [AO, AO2, AO, AO3], [["chest2", 0.045], ["chest2", 0.0], ["chest", 0.05], ["chest", 0.005], ["spine2", 0.045]], 8, 0.0275);
      cinto(c, FT.kd, FT.g, 0.166, FT.k), tear(c, "hips", 0.105, 11);
      // doze nós: um por comandante; o último ainda está frouxo
      for (let i = 0; i < 12; i++) { const e = P("hips", 0.12 + (i % 2) * 0.012, 0.03 - i * 0.031, 0.15 + i * 0.002); c.trim.push(ell(e, i === 11 ? [0.02, 0.012, 0.012] : [0.0145, 0.0165, 0.0145], i % 2 ? FT.g : FT.x, 0.004)); }
      correia(c, FT.kd, 0.02), correnteNo(c, [["chest2", -0.12, 0.05], ["chest2", 0, -0.005], ["chest2", 0.12, 0.05]], 0.0095, FT.g);
      golaPele(c, "#6e6a66", "#a8a29a", 0.15, 15, 0.45), ombroPele(c, "#6e6a66", "#a8a29a", 1.12, 0.12, 13), laminas(c, [AO, FT.g, AO, AO3], 0.98, FT.g, 0.04);
      manga(c, FT.pd, FT.x, 1.08), luva(c, { m: AO, e: FT.g, boca: 0.08, mao: FT.kd, dorso: AO, placa: AO2, aneis: [AO3, 2] });
      capa(c, FT.pd, FT.x, 0.98, { ragged: true, hem: 0.05, flare: 0.45 }, FT.g);
      coifa(c, AO3), copa(c, AO, [[0, 0.2, -0.012, 0.137], [0, 0.29, -0.012, 0.112], [0, 0.37, -0.012, 0.05], [0, 0.46, -0.012, 0.016], [0, 0.52, -0.012, 0.007]], 0.016), nasal(c, FT.g, 0.05), orelheiras(c, AO, 0.05, 0.1);
      for (const a of [0, 1.05, 2.1]) c.hat.push(paint(box(H(0, 0.3, -0.012), [0.0075, 0.12, 0.3], FT.g, 0.001, [0, a, 0])));
      aro(c, FT.g, 0.198, 0.017, 0.136), pelo(c.hat, "head", [0, 0.216, -0.012], 0.138, 0.15, 16, 0.05, 0.03, "#6e6a66", "#a8a29a", 0.25);
      // penacho de crina branca, do último dos quarenta cavalos
      cadeia(c.hat, [[H(0, 0.5, -0.012), 0.016], [H(0, 0.55, -0.07), 0.04], [H(0, 0.48, -0.17), 0.05], [H(0.01, 0.33, -0.23), 0.046], [H(0.01, 0.16, -0.24), 0.034], [H(0.01, 0.04, -0.22), 0.008]], ["#f4ecdc", "#e0d2b4"], 0.02), c.hat.push(ell(H(0, 0.505, -0.02), [0.021, 0.014, 0.021], FT.x, 0.002));
      for (const s of PAR) c.head.push(paint(ell(H(0.044 * s, 0.103, 0.11), [0.03, 0.01, 0.05], "#a8806a")));
    },
  },
  // ------------------------------------------------------------ Varro: rei de estrada. Coroa torta, tapa-olho, pele de lobo, moeda no peito
  varro: {
    app: A({ skin: "#cf9870", hair: "wild", hair1: "#2e1e18", hair2: "#6a4632", beard: "big", shirt: "#d8c8a0", pants: "#443a34" }), porte: 1.14,
    veste: (c) => {
      const V = "#7c2a28", D = "#4c1819", K = "#4a3020", KD = "#2c1b12";
      calca(c, { m: "#4e443c", joelho: K, tiras: "#8a6a44" }), bota(c, { m: K, alta: true, boca: "#7a5636", aneis: [KD, 2], fivela: G, ponta: KD });
      vest(c, V, 1.03), frente(c, "#d8c8a0", 0.055), lapela(c, K, G, 0.066), mangaLonga(c, "#d8c8a0", "#b8a478", 0.06);
      saiote(c, V, G, 0.36, 0.152, 5, 0.12, [[0.42, 2.9], [3.38, 5.86]]), saiote(c, D, G, 0.4, 0.15, 1, 0.1, [[-0.32, 0.32]]);
      cinto(c, KD, G, 0.158, "#8a6238"), bolsas(c, "#8a6238", G, [-0.95, 1.15]), correia(c, KD, 0.021), correia(c, K, 0.015, -1);
      correnteNo(c, [["chest2", -0.12, 0.07], ["chest", 0.0, -0.02], ["chest2", 0.12, 0.07]], 0.0135, G), correnteNo(c, [["chest2", -0.09, 0.08], ["chest", 0.0, 0.045], ["chest2", 0.09, 0.08]], 0.0105, G);
      peito(c, 0, -0.045, [0.034, 0.036, 0.011], G, 0.012), peito(c, 0, -0.045, [0.02, 0.022, 0.008], "#c8302a", 0.021);
      for (let i = 0; i < 5; i++) peito(c, 0.105 - i * 0.05, 0.06 - i * 0.045, [0.0155, 0.0175, 0.007], G, 0.022);
      capa(c, V, D, 0.94, { ragged: true, hem: 0.05, flare: 0.45 });
      pelo(c.collar, "chest2", [0, 0.128, -0.02], 0.235, 0.17, 19, 0.17, 0.05, "#8d837a", "#5c534c", 0.8), pelo(c.collar, "chest2", [0, 0.155, -0.02], 0.17, 0.14, 15, 0.12, 0.042, "#b0a498", "#756a61", 0.6);
      c.pad.push(ell(P("padL", 0.01, -0.006, 0), [0.108, 0.072, 0.112], K, 0.012), ell(P("padL", 0.034, -0.05, 0), [0.1, 0.046, 0.106], KD, 0.003), paint(ell(P("padL", 0.02, -0.036, 0), [0.16, 0.011, 0.16], G))), rebites(c, G, 0.03, 0.02, 0.07, 0.014), bicos(c, AC, [[[0.05, 0.05, 0.03], [0.1, 0.14, 0.05], 0.022], [[0.06, 0.05, -0.035], [0.115, 0.13, -0.055], 0.02]]);
      luva(c, { m: K, e: G, placa: AD, aneis: [KD, 2], mao: KD, boca: 0.074 });
      coroa(c, 0.222, 0.124, G, "#c8302a", 8, 0.092, -0.012, 0.35);
      // tapa-olho e a tira que dá a volta na cabeça
      c.hat.push(ell(H(0.0415, 0.128, 0.113), [0.03, 0.026, 0.0165], "#17100e", 0.003), ring(H(0, 0.152, -0.008), 0.117, 0.0075, "#17100e", 0.002, { sz: 1.06 }), cone(H(-0.036, 0.19, 0.103), H(-0.052, 0.066, 0.1), 0.0045, 0.004, "#a8503e", 0.004));
    },
  },
  // ------------------------------------------------------------ Pavio-Curto: sapador. Avental chamuscado, barris nas costas, dinamite no peito
  pavio: {
    app: A({ skin: "#b88462", hair1: "#2a1a14", hair2: "#54362a", beard: "big", shirt: "#b88462", pants: "#4e463c" }), porte: 1.2, cabeca: 1.16,
    veste: (c) => {
      const K = "#6d4c30", KD = "#38261a", M = "#c8923a", MD = "#7a5424", R = "#c03a2a";
      calca(c, { m: "#4e463c", joelho: KD, canela: KD, larga: true }), bota(c, { m: "#35281e", ponta: "#4a4038", boca: K, aneis: [KD, 2], fivela: M, e: M });
      vest(c, "#5c4c36", 1.02);
      // avental de couro de cima a baixo, com remendo e queimado de pólvora
      c.torso.push(paint(box(P("spine2", 0, 0.01, 0.16), [0.112, 0.2, 0.1], K, 0.012)), paint(ell(P("chest", 0.06, 0.03, 0.15), [0.05, 0.04, 0.06], KD)), paint(ell(P("spine", -0.05, 0.02, 0.14), [0.04, 0.032, 0.06], KD)));
      tachas(c, M, [["chest2", 0.03], ["chest", -0.03], ["spine2", -0.01]], [-0.108, 0.108], 0.0115);
      saiote(c, K, KD, 0.44, 0.152, 1, 0.1, [[-0.85, 0.85]]), saiote(c, "#4a3b2a", KD, 0.24, 0.15, 6, 0.09);
      cinto(c, KD, M, 0.16, K), bolsas(c, K, M, [-1.0, 1.0]), correia(c, KD, 0.028);
      // bandoleira de bananas de dinamite, cada uma com o pavio
      for (let i = 0; i < 5; i++) { const e = onTorso(c, i < 2 ? "chest2" : "chest", -0.12 + i * 0.05, (i < 2 ? 0.05 : 0.125) - i * 0.045, 1, 0.034); c.trim.push(cone([e[0] - 0.012, e[1] - 0.042, e[2]], [e[0] + 0.012, e[1] + 0.042, e[2]], 0.017, 0.017, R, 0.002), ring([e[0], e[1], e[2]], 0.0165, 0.005, KD, 0.001), cone([e[0] + 0.012, e[1] + 0.042, e[2]], [e[0] + 0.026, e[1] + 0.072, e[2] + 0.012], 0.004, 0.003, "#e8d8a8", 0.001)); }
      lenco(c, "#a83a2a", "#74241c", 0.12);
      // dois barris de pólvora presos às costas
      for (const s of PAR) {
        const b = (y: number): V3 => P("spine", 0.085 * s, y, -0.235);
        c.trim.push(cone(b(-0.02), b(0.1), 0.066, 0.08, "#8a5a32", 0.004), cone(b(0.1), b(0.24), 0.08, 0.066, "#94643a", 0.004)); for (const y of [0.015, 0.1, 0.2]) c.trim.push(ring(b(y), y === 0.1 ? 0.08 : 0.072, 0.0075, "#4a4e58", 0.001)); c.trim.push(cone(b(0.24), P("spine", 0.1 * s, 0.33, -0.21), 0.006, 0.005, "#e8d8a8", 0.001), ell(P("spine", 0.1 * s, 0.335, -0.21), [0.017, 0.022, 0.017], "#ffb03a", 0.004));
      }
      c.pad.push(ell(P("padL", 0.008, -0.004, 0), [0.108, 0.076, 0.112], K, 0.012), carve(ell(P("padL", 0.02, -0.084, 0), [0.092, 0.056, 0.1], K), 0.006), paint(ell(P("padL", 0.012, -0.036, 0), [0.17, 0.012, 0.17], M))), rebites(c, M, 0.034, 0.02, 0.068, 0.0145);
      luva(c, { m: K, e: M, mao: "#5a3e28", boca: 0.08, aneis: [KD, 2] });
      calota(c, K, 0.2, 1.0, 0.9), aro(c, KD, 0.205, 0.0175), c.hat.push(paint(box(H(0, 0.3, 0), [0.006, 0.08, 0.3], KD)));
      // óculos de latão na testa e fuligem no rosto
      for (const s of PAR) { for (const [r, q, col, z] of [[0.034, 0.0095, M, 0.128], [0.026, 0.026, "#2a3a44", 0.122]] as const) c.hat.push(...(q === r ? [ell(H(0.044 * s, 0.208, z), [r, r, 0.016], col, 0.001)] : ring3(H(0.044 * s, 0.208, z), r, q, col))); c.head.push(paint(ell(H(0.066 * s, 0.085, 0.1), [0.03, 0.02, 0.05], "#7a5240"))); }
      c.hat.push(cone(H(-0.012, 0.208, 0.132), H(0.012, 0.208, 0.132), 0.008, 0.008, MD, 0.002));
    },
  },
  // ------------------------------------------------------------ Mestre Brandão: casaco de mestre, capacete com vela, âmbar brotando do ombro
  brandao: {
    app: A({ skin: "#9aa892", hair: "none", hair1: "#cfc9ba", hair2: "#f4f0e6", beard: "long", shirt: "#c8c2b0", pants: "#4a463e" }), porte: 1.12,
    veste: (c) => {
      const N = "#3c4658", ND = "#232a38", M = "#c8923a", MD = "#7a5424", AM = "#ffb63a", AMD = "#d8781a";
      calca(c, { m: "#4a463e", tiras: "#6a6456" }), bota(c, { m: "#2e2620", alta: true, boca: "#4a3a2e", aneis: ["#1e1814", 2], fivela: M });
      vest(c, N, 1.03), lapela(c, ND, M, 0.058), frente(c, "#c8c2b0", 0.034), casaco(c, N, ND, M, 4), golaAlta(c, ND, M, 0.012), mangaLonga(c, N, M, 0.076, ND);
      saiote(c, N, M, 0.56, 0.152, 2, 0.14), saiote(c, ND, M, 0.54, 0.15, 1, 0.1, [[-0.26, 0.26]]);
      cinto(c, "#221c18", M, 0.158, null), chaves(c, MD), bolsas(c, "#4a3626", M, [1.0]);
      correnteNo(c, [["spine2", -0.09, 0.03], ["spine2", -0.03, -0.005], ["spine2", 0.03, 0.03]], 0.0095, G), peito(c, -0.09, 0.02, [0.021, 0.021, 0.009], G, 0.008, "spine2");
      manto(c, ND, M, 1.04, M);
      // cristais de âmbar que cresceram nele enquanto cavava
      for (const [x, y, z, l, r] of [[-0.2, 0.09, -0.04, 0.2, 0.032], [-0.15, 0.1, -0.1, 0.25, 0.036], [-0.24, 0.05, 0.03, 0.13, 0.024], [-0.09, 0.08, -0.14, 0.17, 0.028], [-0.19, 0.02, -0.12, 0.15, 0.026]] as const) c.collar.push(cone(P("chest2", x, y, z), P("chest2", x * 1.35, y + l * 0.8, z * 1.3 - 0.02), r, r * 0.8, AMD, 0.004), cone(P("chest2", x * 1.35, y + l * 0.8, z * 1.3 - 0.02), P("chest2", x * 1.42, y + l, z * 1.36 - 0.02), r * 0.8, 0.003, AM, 0.002));
      luva(c, { m: ND, e: M, mao: "#9aa892", curta: true });
      c.hat.push(cone(H(0, 0.185, -0.012), H(0, 0.26, -0.014), 0.135, 0.12, M, 0.006, { sz: 1.08 }), ell(H(0, 0.262, -0.014), [0.12, 0.062, 0.13], M, 0.01)), aba(c, MD, 0.185, 0.02, 0.208, 1.12, "#4a3014"), aro(c, ND, 0.222, 0.012, 0.132);
      c.hat.push(cone(H(0, 0.33, 0.06), H(0, 0.318, -0.12), 0.013, 0.013, MD, 0.008), cone(H(0, 0.22, 0.15), H(0, 0.235, 0.17), 0.034, 0.038, MD, 0.004), cone(H(0, 0.235, 0.166), H(0, 0.31, 0.168), 0.02, 0.018, "#f4ecd4", 0.002), cone(H(0, 0.31, 0.168), H(0, 0.385, 0.166), 0.017, 0.002, "#ffd86a", 0.002), cone(H(0.016, 0.3, 0.178), H(0.018, 0.25, 0.184), 0.0075, 0.009, "#f4ecd4", 0.002));
      olhos(c, AM, 0.016);
    },
  },
  // ------------------------------------------------------------ João-de-Palha: saco na cabeça, roupa remendada, palha saindo por todo canto
  "joao-palha": {
    app: A({ skin: "#c89a78", shirt: "#8a4a34", pants: "#565a4a" }), rosto: false, porte: 1.0, cabeca: 1.3,
    veste: (c) => {
      const PA = "#d8b45a", PC = "#f0dc94", SA = "#c2ac7e", SD = "#8f7a52", V = "#94503a", VD = "#5e2e22", CO = "#7a5a34";
      calca(c, { m: "#565a4a", larga: true, tiras: CO }), bota(c, { m: "#4e3826", boca: "#6e5236", aneis: [CO, 2] });
      c.leg.push(paint(box(P("thighL", 0.06, -0.09, 0.06), [0.05, 0.045, 0.08], "#8a6a3a", 0.004)), paint(box(P("shinL", -0.03, 0.02, 0.07), [0.036, 0.034, 0.06], "#5a7a8a", 0.004)));
      vest(c, V, 1.0), frente(c, "#c8b488", 0.03);
      c.torso.push(paint(box(P("chest", 0.1, 0.02, 0.14), [0.048, 0.05, 0.1], "#5a7a8a", 0.003)), paint(box(P("spine2", -0.085, 0.0, 0.14), [0.05, 0.042, 0.1], "#b08a3a", 0.003)), paint(box(P("chest2", -0.12, 0.02, 0.1), [0.04, 0.034, 0.1], "#6a7a44", 0.003)));
      for (const [b, x, y, w, h] of [["chest", 0.1, 0.02, 0.048, 0.05], ["spine2", -0.085, 0.0, 0.05, 0.042]] as const) for (let i = 0; i < 4; i++) for (const s of PAR) { const e = onTorso(c, b, x + ((i - 1.5) / 1.5) * w * 0.8, y + s * h, 1, 0.002); c.trim.push(cone([e[0], e[1] - 0.009, e[2]], [e[0], e[1] + 0.009, e[2]], 0.0032, 0.0032, "#efe2c0", 0)); }
      mangaLonga(c, V, VD, 0.074);
      const palha = (o: Prim[], b: string, y: number, r: number, n: number, l: number, abre: number, z = 0) => { pelo(o, b, [0, y, z], r, r * 0.86, n, l, 0.016, PA, PC, abre); pelo(o, b, [0, y + 0.012, z], r * 0.94, r * 0.8, n, l * 0.75, 0.013, "#c09a42", PA, abre * 0.7, 0.2, 2 * PI + 0.2); };
      palha(c.collar, "neck", -0.03, 0.115, 19, 0.13, 0.35), palha(c.trim, "hips", 0.035, 0.158, 24, 0.17, 1.0), palha(c.armTrim, "handL", 0.03, 0.05, 11, 0.1, 0.95), palha(c.legTrim, "shinL2", 0.075, 0.075, 12, 0.1, 0.9), palha(c.pad, "padL", -0.02, 0.07, 13, 0.12, 0.3);
      saiote(c, VD, PA, 0.2, 0.15, 7, 0.08);
      for (const y of [0.04, 0.062]) c.trim.push(ring(P("hips", 0, y), 0.162, 0.013, CO, 0.003, { sz: 0.86 }));
      c.trim.push(ell(P("hips", 0.05, 0.05, 0.142), [0.028, 0.024, 0.018], CO, 0.004), cone(P("hips", 0.055, 0.045, 0.148), P("hips", 0.085, -0.13, 0.165), 0.012, 0.009, CO, 0.002), cone(P("hips", 0.045, 0.045, 0.148), P("hips", 0.03, -0.09, 0.165), 0.011, 0.008, CO, 0.002));
      c.pad.push(ell(P("padL", 0.004, -0.012, 0), [0.09, 0.056, 0.094], V, 0.012));
      luva(c, { m: SA, curta: true, mao: "#c89a78", tiras: undefined });
      // o saco: pregas no pescoço, boca costurada, um olho furado maior que o outro
      c.head.length = 0;
      c.hideHair = true;
      c.head.push(ell(H(0, 0.15, -0.004), [0.126, 0.15, 0.134], SA, 0.02), cone(H(0, 0.0, 0), H(0, 0.09, 0), 0.08, 0.115, SA, 0.03), cone(H(-0.006, 0.12, 0.12), H(0.0, 0.092, 0.142), 0.012, 0.018, SA, 0.02));
      for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI; c.head.push(carve(cone(H(sin(a) * 0.09, -0.005, cos(a) * 0.09), H(sin(a) * 0.128, 0.09, cos(a) * 0.132), 0.011, 0.002, SD), 0.012)); }
      c.head.push(ring(H(0, 0.012, 0), 0.084, 0.014, CO, 0.003), paint(ell(H(0.048, 0.148, 0.122), [0.032, 0.034, 0.05], "#140a0c")), paint(ell(H(-0.046, 0.146, 0.122), [0.022, 0.026, 0.05], "#140a0c")), ell(H(0.048, 0.146, 0.108), [0.012, 0.012, 0.008], "#ff9a3a", 0), ell(H(-0.046, 0.144, 0.112), [0.0085, 0.0085, 0.007], "#ff9a3a", 0));
      c.head.push(paint(cone(H(-0.07, 0.072, 0.12), H(0.074, 0.06, 0.12), 0.0085, 0.0085, "#2a1812", 0))); for (let i = -3; i <= 3; i++) c.head.push(paint(cone(H(i * 0.022, 0.044 + i * -0.0015, 0.13), H(i * 0.022 + 0.005, 0.09 - i * 0.002, 0.13), 0.0042, 0.0042, "#2a1812", 0)));
      c.head.push(paint(box(H(-0.075, 0.21, 0.09), [0.034, 0.03, 0.07], SD, 0.004)));
      aba(c, PA, 0.25, 0.03, 0.225, 1.04, "#a07c34"), copa(c, PA, [[0, 0.21, -0.012, 0.126], [0.004, 0.31, -0.02, 0.1], [0.028, 0.41, -0.05, 0.05], [0.06, 0.45, -0.075, 0.02]]);
      for (const y of [0.25, 0.29, 0.33]) c.hat.push(paint(ell(H(0, y, -0.02), [0.2, 0.0045, 0.2], "#b08c3c")));
      c.hat.push(ring(H(0, 0.232, -0.012), 0.124, 0.02, "#8a2f2a", 0.004, { sz: 1.06 })), pelo(c.hat, "head", [0, 0.2, -0.01], 0.23, 0.235, 26, 0.09, 0.013, PC, PA, 0.35);
      pena(c.hat, H(0.12, 0.24, 0.02), H(0.2, 0.42, -0.06), 0.028, "#2a2430", "#4a4458");
    },
  },
  // ------------------------------------------------------------ Sargento Rangel: uniforme repartido da milícia por cima do aço, chapéu de ferro amassado
  rangel: {
    app: A({ skin: "#b89a88", hair: "short", hair1: "#5e564e", hair2: "#a09688", beard: "short", shirt: "#7f8896", pants: "#565c6a" }), porte: 1.18,
    veste: (c) => {
      const V = "#3f7a4e", VD = "#244a33", X = "#e9e0c4", K = "#46311c";
      calca(c, { m: "#565c6a", coxa: AC, canela: AC, joelho: AL, e: G }), escarcela(c, [AC, AD, AC], 3), bota(c, { m: K, peito: AC, ponta: AD, aneis: ["#2c1e12", 2], fivela: G });
      vest(c, V, 1.04), c.torso.push(paint(box(P("chest", 0.25, -0.05, 0), [0.25, 0.5, 0.5], X, 0.001)));
      c.torso.push(ell(P("chest2", 0, 0.034, 0.0), [0.226, 0.08, 0.15], AC, 0.006), paint(ell(P("chest2", 0, -0.022, 0), [0.32, 0.0105, 0.32], G)));
      // espiga da vila, bordada, com o talho que ele levou
      const e = onTorso(c, "chest", 0, 0.0, 1, 0.006); c.trim.push(cone([e[0], e[1] - 0.075, e[2]], [e[0], e[1] + 0.06, e[2]], 0.007, 0.007, G, 0.001)); for (let i = 0; i < 5; i++) for (const s of PAR) c.trim.push(cone([e[0], e[1] - 0.02 + i * 0.02, e[2]], [e[0] + s * 0.034, e[1] + 0.012 + i * 0.02, e[2]], 0.008, 0.003, G, 0.002));
      c.torso.push(paint(cone(P("chest", 0.13, 0.05, 0.12), P("spine", 0.05, 0.02, 0.14), 0.008, 0.005, "#6a2a24", 0)));
      golaAlta(c, AC, G, 0.022), saiote(c, V, G, 0.46, 0.154, 2, 0.12), saiote(c, X, G, 0.46, 0.152, 1, 0.12, [[0.04, 1.5]]);
      cinto(c, K, G, 0.16, "#6a4a30"), correia(c, K, 0.024), correnteNo(c, [["chest2", -0.12, 0.05], ["chest2", 0.0, 0.0], ["chest2", 0.12, 0.05]], 0.0095, G);
      laminas(c, [AC, AD, AC], 1.16, G, 0.046), rebites(c, G, 0.04, 0.02, 0.075, 0.014);
      luva(c, { m: AC, e: G, boca: 0.08, mao: K, dorso: AC, aneis: [AD, 2] });
      capa(c, VD, G, 0.92, { ragged: true, hem: 0.045, flare: 0.4 });
      coifa(c, "#7f8896"), calota(c, AC, 0.2, 1.06, 1.02), aba(c, AC, 0.215, 0.036, 0.212, 1.06, AD);
      c.hat.push(paint(ell(H(0, 0.218, -0.01), [0.15, 0.011, 0.16], K)), cone(H(0, 0.33, 0.07), H(0, 0.322, -0.12), 0.013, 0.013, AL, 0.01), carve(ell(H(0.1, 0.33, 0.06), [0.05, 0.05, 0.06], AC), 0.02)); for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI; c.hat.push(ell(H(sin(a) * 0.155, 0.206, cos(a) * 0.165 - 0.01), [0.009, 0.006, 0.009], G, 0.001)); }
      for (const s of PAR) c.head.push(paint(ell(H(0.044 * s, 0.103, 0.11), [0.03, 0.011, 0.05], "#6a4658")));
    },
  },
  // ------------------------------------------------------------ O Coveiro-Mor: cartola, sobretudo comprido, corvo no ombro, chaves de todas as covas
  // farda do maior guarda que o cárcere já teve, e nem assim fecha: placa preta, gola de grilhão, molho de chaves e focinheira de ferro
  trinco: {
    app: A({ skin: "#b8805a", hair: "none", hair1: "#2a1c16", hair2: "#4a342a", beard: "big", shirt: "#4e535e", pants: "#2e2a2c" }), porte: 1.42, cabeca: 1.12,
    veste: (c) => {
      const M = "#5a5e68", D = "#33363d", L = "#8a8f9a", C = "#b5652e", X = "#aab0ba", K = "#4f3d30", KD = "#2a211b";
      calca(c, { m: "#3a363a", coxa: M, canela: M, joelho: L, e: C, larga: true }), bota(c, { m: KD, alta: true, boca: K, peito: M, ponta: D, aneis: [X, 2] });
      vest(c, "#4e535e", 1.05), placa(c, M, D, L, "caixa"), rebites(c, X, 0.05, 0.02, 0.08, 0.014);
      // grade da cela nas costelas: quatro barras presas em duas cintas
      for (const x of [-0.105, -0.035, 0.035, 0.105]) c.trim.push(cone(onTorso(c, "chest2", x, 0.04, 1, 0.03), onTorso(c, "spine2", x * 0.9, -0.02, 1, 0.034), 0.0145, 0.0145, L, 0.002));
      correnteNo(c, [["chest2", -0.17, 0.09], ["chest", 0.0, 0.02], ["spine", 0.14, 0.02]], 0.017, X, -1);
      cinto(c, KD, C, 0.182, null), chaves(c, "#a88a5a"), saiote(c, K, C, 0.46, 0.176, 4, 0.13, [[0.34, PI * 2 - 0.34]]), saiote(c, "#4e535e", C, 0.52, 0.172, 1, 0.12, [[-0.24, 0.24]]);
      laminas(c, [M, D, M], 1.3, C, 0.05), bicos(c, L, [[[0.05, 0.06, 0.05], [0.09, 0.15, 0.07], 0.024], [[0.08, 0.05, -0.02], [0.15, 0.13, -0.03], 0.024], [[0.05, 0.06, -0.07], [0.09, 0.14, -0.1], 0.02]]);
      manga(c, "#4e535e", C, 1.12), luva(c, { m: M, e: C, boca: 0.09, mao: KD, dorso: D, aneis: [X, 2] });
      // gola de grilhão com a corrente arrebentada
      c.collar.push(ring(P("neck", 0, -0.02, 0.01), 0.135, 0.03, D, 0.004), box(P("neck", 0, -0.02, 0.15), [0.03, 0.04, 0.02], C, 0.006)); corrente(c.collar, [P("neck", 0.02, -0.05, 0.16), P("chest2", 0.03, 0.02, 0.2), P("chest", 0.05, 0.05, 0.21)], 0.016, X);
      // quepe de guarda baixo na testa e a focinheira de ferro
      calota(c, D, 0.185, 1.05, 0.8), aba(c, KD, 0.17, 0.02, 0.196, 1.12, KD), c.hat.push(ring(H(0, 0.205, -0.012), 0.137, 0.013, C, 0.003, { sz: 1.08 }), box(H(0, 0.245, 0.128), [0.03, 0.032, 0.01], C, 0.006));
      for (const y of [0.075, 0.03]) cadeia(c.hat, [[H(-0.118, y + 0.02, 0.03), 0.011], [H(-0.07, y, 0.128), 0.011], [H(0, y - 0.004, 0.15), 0.011], [H(0.07, y, 0.128), 0.011], [H(0.118, y + 0.02, 0.03), 0.011]], L, 0.003); for (const x of [-0.05, 0, 0.05]) c.hat.push(cone(H(x, 0.09, 0.142 - abs(x) * 0.3), H(x, 0.01, 0.14 - abs(x) * 0.3), 0.0095, 0.0095, L, 0.002));
      c.head.push(paint(cone(H(0.03, 0.17, 0.12), H(0.075, 0.09, 0.1), 0.006, 0.005, "#8a4a3a", 0)));
    },
  },
  // avental de couro queimado, óculos de fundição na testa, colar de moedas furadas, braço nu
  cunha: {
    app: A({ skin: "#c08a66", hair: "calvo", hair1: "#7a7068", hair2: "#b8aea2", beard: "big", shirt: "#8a7a64", pants: "#3e3630" }), porte: 1.24, cabeca: 1.14,
    veste: (c) => {
      const V = "#6a3f2a", D = "#3e241a", O = "#e8c060", K = "#2c1b12", CH2 = "#8a8e98";
      calca(c, { m: "#4a403a", joelho: V, larga: true }), bota(c, { m: K, alta: true, boca: V, ponta: AD, fivela: O });
      vest(c, "#8a7a64", 1.05), c.torso.push(paint(cone(P("chest2", 0, 0.14, 0.14), P("chest", 0, 0.04, 0.17), 0.06, 0.02, c.a.skin, 0)));
      // o avental: peito alto, alça cruzada, chamuscado na barra
      for (const y of [0.05, -0.03, -0.11]) { const a = onTorso(c, "chest", 0, y, 1, 0.012); c.trim.push(box([a[0], a[1], a[2]], [0.115 - abs(y) * 0.1, 0.05, 0.022], V, 0.016)); }
      correia(c, D, 0.022), correia(c, D, 0.022, -1), cinto(c, K, O, 0.172, "#6a4a30"), bolsas(c, "#7e5c40", O, [-0.95, 1.0]);
      saiote(c, V, D, 0.66, 0.17, 2, 0.13, [[-0.85, 0.85]]); for (const [x, y] of [[-0.09, -0.3], [0.06, -0.42], [0.1, -0.24], [-0.03, -0.48]]) c.trim.push(ell(P("hips", x, y, 0.2 - y * 0.12), [0.022, 0.026, 0.008], "#1c1210", 0.004));
      // pinga de chumbo que endureceu no couro
      for (const [x, y, l] of [[0.05, 0.02, 0.08], [-0.06, -0.04, 0.06], [0.02, -0.1, 0.05]]) { const e = onTorso(c, "chest", x, y, 1, 0.034); c.trim.push(cone(e, [e[0], e[1] - l, e[2] + 0.004], 0.014, 0.007, CH2, 0.003)); }
      // colar: moeda furada em arame
      for (let i = 0; i < 11; i++) { const a = -1.25 + i * 0.25; c.collar.push(ell(P("chest2", sin(a) * 0.15, 0.09 - cos(a) * 0.075, 0.08 + cos(a) * 0.085), [0.021, 0.024, 0.007], i % 3 ? CH2 : O, 0.001)); }
      c.pad.push(ell(P("padL", 0.01, 0.0, 0), [0.1, 0.066, 0.106], D, 0.012), ell(P("padL", 0.03, -0.04, 0), [0.094, 0.045, 0.1], V, 0.004)), tachas(c, O, [["spine2", 0.02]], [-0.09, -0.03, 0.03, 0.09]);
      luva(c, { m: V, e: O, boca: 0.092, mao: K, dorso: D });
      // óculos na testa, tira de couro, fuligem
      c.hat.push(ring(H(0, 0.212, -0.008), 0.128, 0.013, K, 0.002, { sz: 1.07 })); for (const s of PAR) c.hat.push(cone(H(0.047 * s, 0.216, 0.108), H(0.05 * s, 0.224, 0.158), 0.04, 0.036, "#8a6a34", 0.003), cone(H(0.05 * s, 0.224, 0.156), H(0.05 * s, 0.225, 0.164), 0.029, 0.029, "#ff9a3a", 0.001));
      c.head.push(paint(ell(H(0.075, 0.075, 0.09), [0.02, 0.012, 0.05], "#8a6048")), paint(ell(H(-0.07, 0.16, 0.1), [0.03, 0.02, 0.05], "#6a4636")));
    },
  },
  // chapéu de aba com pena, capa curta de um ombro só, aljava de virote na coxa e um colar de moeda furada
  nalva: {
    app: A({ female: true, skin: "#a86c48", hair: "braid", hair1: "#1c1618", hair2: "#4a3a3a", shirt: "#d8c8a0", pants: "#3a322e" }), porte: 1.06, cabeca: 1.2,
    veste: (c) => {
      const V = "#3f5444", VD = "#22302a", K = "#5e402c", KD = "#2e1e16", O = G;
      calca(c, { m: "#3a322e", joelho: K, tiras: "#8a6a44" }), bota(c, { m: K, alta: true, boca: "#8a6248", aneis: [KD, 3], fivela: O, bico: 0.03 });
      vest(c, V, 0.98), casaco(c, V, VD, O, 5), saiote(c, V, O, 0.36, 0.146, 2, 0.13, [[0.4, PI * 2 - 0.4]]), mangaLonga(c, "#d8c8a0", "#b8a478", 0.066);
      c.torso.push(ell(P("spine2", 0, 0.02, 0.008), [0.128, 0.09, 0.12], K, 0.006)); for (const y of [0.065, 0.02, -0.025]) { const l = [-0.05, 0.05].map((x) => onTorso(c, "spine2", x, y, 1, 0.014)); c.trim.push(cone(l[0], l[1], 0.007, 0.007, O, 0.001)); }
      cinto(c, KD, O, 0.15, "#7a5636"), correia(c, KD, 0.02);
      // virotes na coxa, pena vermelha
      for (let i = 0; i < 6; i++) { const x = -0.18 - (i % 2) * 0.026, z = 0.05 - Math.floor(i / 2) * 0.036; c.trim.push(cone(P("hips", x, -0.2, z), P("hips", x - 0.012, 0.07, z), 0.006, 0.006, "#c79a5e", 0.001), box(P("hips", x - 0.012, 0.05, z), [0.013, 0.028, 0.003], "#c8302a", 0.002)); }
      c.trim.push(cone(P("hips", -0.185, -0.26, 0.015), P("hips", -0.195, -0.03, 0.015), 0.045, 0.058, K, 0.008), ring(P("hips", -0.194, -0.04, 0.015), 0.055, 0.009, O, 0.002));
      for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; c.collar.push(ell(P("chest2", sin(a) * 0.115, 0.1 - cos(a) * 0.075, 0.07 + cos(a) * 0.075), [0.014, 0.016, 0.005], O, 0)); }
      luva(c, { m: KD, e: O, curta: true, mao: KD, dorso: K }), manto(c, VD, O, 1.02, O);
      c.pad.push(ell(P("padL", 0.012, 0.0, 0), [0.096, 0.056, 0.102], K, 0.01), paint(ell(P("padL", 0.012, -0.012, 0), [0.16, 0.009, 0.16], O)));
      calota(c, K, 0.19, 1.04, 0.96), aba(c, K, 0.186, 0.012, 0.212, 1.0, KD), c.hat.push(paint(ell(H(0, 0.222, -0.01), [0.2, 0.016, 0.2], VD)), ell(H(0.1, 0.228, 0.085), [0.02, 0.02, 0.012], O, 0.002));
      pena(c.hat, H(0.11, 0.23, 0.05), H(0.2, 0.42, -0.2), 0.034, "#c8302a", "#7a1c1c"), pena(c.hat, H(0.11, 0.23, 0.03), H(0.22, 0.32, -0.2), 0.026, "#e8dcc0", "#b8a888");
      // um olho sempre meio fechado: risco de mira
      c.head.push(paint(ell(H(-0.043, 0.135, 0.11), [0.03, 0.009, 0.05], "#8a5234")), paint(cone(H(0.03, 0.1, 0.12), H(0.085, 0.115, 0.09), 0.004, 0.003, "#e8dcc0", 0)));
    },
  },
  // vestido de corte vinho, gola de renda armada, óculos de corrente, cinto com selo, tinteiro e a chave de tudo
  brites: {
    app: A({ female: true, skin: "#d8b498", hair: "swept", hair1: "#4a4048", hair2: "#b8b0b4", shirt: "#5a2338", pants: "#341322" }), porte: 1.06, cabeca: 1.22,
    veste: (c) => {
      const V = "#6a2a42", VD = "#3a1626", R = "#f0e8d8", O = G, P1 = "#c8bccc";
      calca(c, { m: VD }), bota(c, { m: "#1e1218", bico: 0.05, fivela: O });
      vest(c, V, 1.0), frente(c, VD, 0.052), alamares(c, O, 4, 0.066);
      saiote(c, VD, O, 0.88, 0.146, 1, 0.2), saiote(c, V, O, 0.8, 0.156, 1, 0.21, [[0.3, PI * 2 - 0.3]]), saiote(c, V, O, 0.2, 0.166, 1, 0.12, [[0.34, PI * 2 - 0.34]]);
      cinto(c, "#1e1218", O, 0.148, null), corrente(c.trim, [P("hips", 0.07, 0.02, 0.16), P("hips", 0.1, -0.16, 0.19), P("hips", 0.085, -0.3, 0.215)], 0.011, O), c.trim.push(cone(P("hips", 0.085, -0.3, 0.216), P("hips", 0.085, -0.42, 0.236), 0.009, 0.009, O, 0.001), ring(P("hips", 0.085, -0.3, 0.216), 0.02, 0.007, O, 0.001), box(P("hips", 0.1, -0.41, 0.236), [0.016, 0.01, 0.005], O, 0.002), box(P("hips", -0.12, -0.03, 0.155), [0.03, 0.042, 0.02], "#1e1218", 0.008), ell(P("hips", -0.12, 0.015, 0.155), [0.017, 0.012, 0.017], O, 0.002));
      mangaLonga(c, V, O, 0.094, R), luva(c, { m: "#1e1218", e: O, curta: true });
      c.pad.push(ell(P("padL", 0.002, -0.002, 0), [0.098, 0.074, 0.104], V, 0.016), ...[-0.05, 0, 0.05].map((z) => paint(ell(P("padL", 0.01, 0, z), [0.14, 0.14, 0.007], O))));
      // gola de renda armada: leque de pregas atrás da cabeça
      for (let i = 0; i < 19; i++) { const a = -2.0 + (i / 18) * 4.0; c.collar.push(cone(P("neck", -sin(a) * 0.075, 0.0, -cos(a) * 0.06 + 0.012), P("neck", -sin(a) * 0.215, 0.09 + cos(a) * 0.075, -cos(a) * 0.15 - 0.006), 0.02, 0.031, i % 2 ? R : P1, 0.005, { sz: 0.5 })); }
      const e = onTorso(c, "chest2", 0, 0.03, 1, 0.012); c.trim.push(ell(e, [0.026, 0.032, 0.012], O, 0.002), ell([e[0], e[1], e[2] + 0.01], [0.015, 0.02, 0.008], "#c8302a", 0));
      // óculos na ponta do nariz, corrente dos dois lados; duas penas de escrever no coque
      for (const s of PAR) c.hat.push(...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 2 * PI, b = ((i + 1) / 10) * 2 * PI; return cone(H(0.042 * s + sin(a) * 0.03, 0.112 + cos(a) * 0.026, 0.136), H(0.042 * s + sin(b) * 0.03, 0.112 + cos(b) * 0.026, 0.136), 0.0045, 0.0045, O, 0.001); })), cadeia(c.hat, [[H(0.072 * s, 0.112, 0.118), 0.004], [H(0.12 * s, 0.06, 0.04), 0.004], [H(0.1 * s, -0.04, 0.06), 0.004]], O, 0.001); c.hat.push(cone(H(-0.012, 0.114, 0.14), H(0.012, 0.114, 0.14), 0.004, 0.004, O, 0.001));
      // coque alto, bem preso
      c.hat.push(ell(H(0, 0.285, -0.085), [0.078, 0.066, 0.074], "#5a5058", 0.02), ...[-0.03, 0, 0.03].map((y) => paint(ell(H(0, 0.285 + y, -0.085), [0.1, 0.006, 0.1], "#b8b0b4"))), ring(H(0, 0.235, -0.07), 0.066, 0.012, O, 0.003));
      pena(c.hat, H(0.03, 0.26, -0.1), H(0.2, 0.44, -0.16), 0.024, R, "#c8302a"), pena(c.hat, H(-0.02, 0.27, -0.1), H(0.09, 0.5, -0.19), 0.022, "#3a3040", "#8a8090");
      c.hat.push(cone(H(-0.09, 0.3, -0.12), H(0.06, 0.24, -0.1), 0.007, 0.007, O, 0.001)); capa(c, VD, O, 0.98, { hem: 0.05, flare: 0.5 }, "#c8302a");
    },
  },
  // ------------------------------------------------------------ Serraria Velha
  // Tibúrcio: camisa xadrez arregaçada, suspensório, metade do corpo já casca; galho no ombro de cá, o ombro de lá vazio
  tiburcio: {
    app: A({ skin: "#b88a62", hair: "wild", hair1: "#8a5a34", hair2: "#e0b478", beard: "big", shirt: "#8a3a2c", pants: "#4a4436" }), porte: 1.3, cabeca: 1.16,
    veste: (c) => {
      const S = "#9a4030", SD = "#5e221a", K = "#5a3e2a", KD = "#36241a", F = "#ecca8c", C1 = "#5a4232", C2 = "#8e6c4e", M = "#6a7f3a", O = "#c8a04a";
      calca(c, { m: "#5a5240", joelho: K, larga: true }), bota(c, { m: KD, alta: true, boca: K, ponta: "#241812", aneis: [O, 1], fivela: O });
      vest(c, S, 1.05), xadrez(c, SD, "#c86a50"), saiote(c, K, F, 0.6, 0.168, 1, 0.12, [[-0.8, 0.8]]);
      for (const s of PAR) correia(c, KD, 0.02, s); cinto(c, KD, O, 0.17, null), bolsas(c, K, KD);
      // cunhas de ferro no cinto
      for (const [x, z] of [[0.13, 0.13], [0.18, 0.06], [-0.17, 0.08]]) c.trim.push(cone(P("hips", x, 0.03, z), P("hips", x * 1.06, -0.12, z * 1.06), 0.034, 0.006, AD, 0.003, { fac: 4, reto: true } as Partial<Prim>), box(P("hips", x, 0.04, z), [0.038, 0.01, 0.03], AL, 0.003));
      manga(c, S, SD, 1.1), luva(c, { m: K, mao: "#a87a54", tiras: "#c8a878" });
      // casca de pinheiro: placas do peito até o pescoço, com o galho que brotou
      for (let i = 0; i < 13; i++) { const y = 0.13 - Math.floor(i / 3) * 0.065, x = -0.05 - (i % 3) * 0.055; c.trim.push(box(onTorso(c, i < 6 ? "chest2" : "chest", x, i < 6 ? y : y + 0.12, 1, 0.01), [0.032, 0.038, 0.013], i % 2 ? C1 : C2, 0.007, [0, x * 2.6, (i % 3 - 1) * 0.16], 0.006)); }
      c.pad.push(ell(P("padL", 0, -0.006, 0), [0.108, 0.08, 0.112], C1, 0.02), ...Array.from({ length: 9 }, (_, i) => { const a = -0.2 + i * 0.44; return box(P("padL", 0.03 + sin(a) * 0.075, 0.03 - (i % 3) * 0.028, cos(a) * 0.085), [0.036, 0.02, 0.032], i % 2 ? C2 : C1, 0.008, [cos(a) * 0.5, a, -0.4], 0.008); }), ell(P("padL", 0.0, 0.07, 0.02), [0.07, 0.018, 0.06], M, 0.012));
      c.collar.push(cone(P("chest2", -0.2, 0.14, -0.04), P("chest2", -0.3, 0.36, -0.12), 0.042, 0.026, C1, 0.02), cone(P("chest2", -0.3, 0.36, -0.12), P("chest2", -0.26, 0.54, -0.16), 0.026, 0.012, C1, 0.01), cone(P("chest2", -0.28, 0.3, -0.1), P("chest2", -0.42, 0.42, -0.1), 0.022, 0.01, C1, 0.01), ...[[-0.26, 0.54, -0.16], [-0.42, 0.42, -0.1]].flatMap(([x, y, z]) => Array.from({ length: 7 }, (_, i) => { const a = i * 0.9; return cone(P("chest2", x, y, z), P("chest2", x + sin(a) * 0.08, y + 0.07 + (i % 2) * 0.03, z + cos(a) * 0.08), 0.014, 0.003, i % 2 ? "#5a8a3a" : "#8ab850", 0.004); })));
      // lenço na testa, serragem na barba
      lenco(c, "#3a5a4a", "#264036", 0.12);
      c.hat.push(ring(H(0, 0.172, -0.012), 0.128, 0.022, "#3a5a4a", 0.008, { sz: 1.12 } as Partial<Prim>), cone(H(0.02, 0.17, -0.15), H(0.09, 0.05, -0.2), 0.026, 0.01, "#3a5a4a", 0.008));
      for (const [x, y, z] of [[0.05, 0.0, 0.13], [-0.03, -0.03, 0.14], [0.02, 0.03, 0.14], [-0.06, 0.02, 0.12]]) c.hat.push(ell(H(x, y, z), [0.018, 0.011, 0.012], F, 0.004));
      for (const [x, y, z] of [[-0.105, 0.09, 0.045], [-0.112, 0.045, 0.03], [-0.1, 0.13, 0.03]]) c.hat.push(box(H(x, y, z), [0.013, 0.028, 0.026], C2, 0.006, [0, -0.4, 0.2], 0.006));
    },
  },
  // Dorvalina: a capa azul de ronda, a corneta de resposta pendurada no peito, e um lenço enfiado na boca dela
  dorvalina: {
    app: A({ female: true, skin: "#c49a78", hair: "medio", hair1: "#4a4e5a", hair2: "#a8aebc", shirt: "#3a4a62", pants: "#2e3646" }), porte: 1.16, cabeca: 1.18,
    veste: (c) => {
      const T = "#34507a", TD = "#1e3050", L = "#a8c0e0", K = "#4a3426", KD = "#2a1e18", C1 = "#5a4232";
      calca(c, { m: "#2e3646", coxa: TD, canela: AD, joelho: AC, e: G }), bota(c, { m: KD, alta: true, boca: T, ponta: AD, aneis: [G, 1], fivela: G });
      placa(c, AC, AD, AL, "ganso"), golaAlta(c, TD, G, 0.024), saiote(c, T, G, 0.62, 0.156, 2, 0.17, [[0.6, PI * 2 - 0.6]]), escarcela(c, [AC, AD, AC], 3), cinto(c, KD, G, 0.166, null), correia(c, K, 0.024);
      // molho de velas de lampião e a caderneta da ronda
      for (let i = 0; i < 4; i++) c.trim.push(cone(P("hips", 0.13 + i * 0.022, 0.0, 0.12 - i * 0.03), P("hips", 0.135 + i * 0.022, -0.12, 0.125 - i * 0.03), 0.013, 0.013, "#f0e4c4", 0.002));
      c.trim.push(box(P("hips", -0.15, -0.05, 0.1), [0.045, 0.06, 0.016], "#7a3a2a", 0.006, [0.1, -0.6, 0]));
      // corneta calada
      const q: V3[] = [onTorso(c, "chest", 0.11, 0.07, 1, 0.03), onTorso(c, "chest", 0.03, -0.03, 1, 0.045), onTorso(c, "spine2", -0.08, 0.0, 1, 0.05)];
      c.trim.push(cone(q[0], q[1], 0.012, 0.02, "#d8a83a", 0.006), cone(q[1], q[2], 0.02, 0.036, "#d8a83a", 0.01), cone(q[2], [q[2][0] - 0.07, q[2][1] - 0.005, q[2][2] + 0.012], 0.038, 0.072, "#f0c860", 0.006), ell([q[2][0] - 0.078, q[2][1] - 0.005, q[2][2] + 0.014], [0.034, 0.055, 0.055], "#b83a32", 0.012), cone([q[2][0] - 0.08, q[2][1] - 0.03, q[2][2] + 0.03], [q[2][0] - 0.12, q[2][1] - 0.13, q[2][2] + 0.03], 0.026, 0.012, "#b83a32", 0.008));
      mangaLonga(c, T, G, 0.076, L), luva(c, { m: AC, e: G, boca: 0.08, mao: KD, dorso: AC });
      laminas(c, [AC, AL, AC], 1.02, G, 0.04);
      // chapéu de ferro com aba, forro azul, e a casca no queixo
      copa(c, AC, [[0, 0.19, -0.012, 0.137], [0, 0.25, -0.014, 0.118], [0, 0.3, -0.016, 0.07]], 0.02), aba(c, AC, 0.215, 0.05, 0.2, 1.08, TD), aro(c, G, 0.2, 0.014, 0.142), c.hat.push(cone(H(0, 0.33, -0.016), H(0, 0.4, -0.02), 0.022, 0.006, G, 0.006), cone(H(0, 0.17, 0.13), H(0, 0.32, 0.03), 0.012, 0.01, AL, 0.004));
      for (const [x, y, z] of [[0.09, 0.02, 0.06], [0.1, 0.06, 0.045], [0.075, -0.015, 0.07]]) c.hat.push(box(H(x, y, z), [0.012, 0.024, 0.024], C1, 0.005, [0, 0.5, -0.2], 0.005));
      capa(c, T, G, 1.0, { hem: 0.05, flare: 0.36, ragged: true });
    },
  },
  // Mestre Olegário: colete de alfaiate da madeira, avental com bolso de ferramenta, a fita de medir no pescoço; a barba virou raiz
  olegario: {
    app: A({ skin: "#b8906c", hair: "swept", hair1: "#b8b0a0", hair2: "#f0ead8", beard: "big", shirt: "#d8ccb0", pants: "#5a4c3c" }), porte: 1.26, cabeca: 1.24,
    veste: (c) => {
      const V = "#4e5a3a", VD = "#303a22", A1 = "#7a5234", AD1 = "#4e3220", F = "#ecca8c", K = "#38261a", O = "#c8a04a", C1 = "#6a4a34", C2 = "#a87c54", AMB = "#ffb02a";
      calca(c, { m: "#5c4e3e", joelho: AD1, larga: true }), bota(c, { m: "#46301f", alta: true, boca: K, ponta: "#241812", fivela: O, aneis: [O, 1] });
      vest(c, V, 1.03), frente(c, "#d8ccb0", 0.05), alamares(c, O, 3, 0.045), saiote(c, V, O, 0.34, 0.158, 2, 0.08, [[0.5, PI * 2 - 0.5]]), saiote(c, A1, F, 0.6, 0.168, 1, 0.06, [[-0.62, 0.62]]), cinto(c, K, O, 0.172, null);
      // bolso do avental: formão, lápis, esquadro, pregos
      c.trim.push(box(P("hips", 0, -0.05, 0.19), [0.12, 0.05, 0.016], AD1, 0.008, [-0.05, 0, 0]), ...[-0.09, -0.05, 0.0].map((x, i) => cone(P("hips", x, -0.06, 0.2), P("hips", x + 0.005, 0.05 + i * 0.012, 0.21), 0.011, 0.011, i === 1 ? "#c03a2a" : "#c89a64", 0.002)), box(P("hips", 0.07, 0.02, 0.208), [0.01, 0.06, 0.006], AC, 0.002), box(P("hips", 0.09, 0.075, 0.208), [0.03, 0.009, 0.006], AC, 0.002));
      // fita de medir: volta no pescoço e cai dos dois lados, com as marcas
      const fita: V3[][] = [1, -1].map((s) => [P("neck", 0.09 * s, -0.02, 0.03), onTorso(c, "chest2", 0.095 * s, 0.05, 1, 0.012), onTorso(c, "chest", 0.085 * s, 0.0, 1, 0.014), onTorso(c, "spine2", 0.08 * s, -0.02, 1, 0.016), P("hips", 0.085 * s, -0.02 - (s > 0 ? 0.1 : 0), 0.2)]);
      for (const l of fita) for (let i = 0; i + 1 < l.length; i++) { c.trim.push(cone(l[i], l[i + 1], 0.018, 0.018, "#f0dca0", 0.002, { sz: 0.4 } as Partial<Prim>)); for (const t of [0.25, 0.75]) c.trim.push(paint(ell([l[i][0] + (l[i + 1][0] - l[i][0]) * t, l[i][1] + (l[i + 1][1] - l[i][1]) * t, l[i][2] + (l[i + 1][2] - l[i][2]) * t], [0.03, 0.005, 0.03], "#8a2a1e"))); }
      manga(c, "#d8ccb0", "#a89a78", 1.08), luva(c, { m: A1, mao: "#a87e5a", tiras: C1 });
      c.pad.push(ell(P("padL", 0.0, -0.006, 0), [0.106, 0.076, 0.11], A1, 0.016), ...Array.from({ length: 6 }, (_, i) => cone(P("padL", 0.03, 0.045, -0.07 + i * 0.028), P("padL", 0.09, 0.1 + (i % 2) * 0.05, -0.1 + i * 0.04), 0.02, 0.004, i % 2 ? C2 : C1, 0.008)));
      // barba branca que da metade pra baixo já é raiz: desce até o cinto, com gota de âmbar
      for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.019, l = 0.2 + (4 - abs(i - 4)) * 0.05, a: V3 = H(x * 1.3, -0.012, 0.1 - abs(i - 4) * 0.01), m = onTorso(c, "chest2", x * 1.8, 0.04, 1, 0.035), e = onTorso(c, l > 0.32 ? "spine2" : "chest", x * 2.2 + (i % 2 ? 0.015 : -0.015), l > 0.32 ? 0.06 : 0.0, 1, 0.035); c.hat.push(cone(a, m, 0.026, 0.021, i % 2 ? "#e8e0cc" : "#b8ae9a", 0.014), cone(m, e, 0.021, 0.006, i % 3 ? C2 : C1, 0.01)); }
      c.trim.push(ell(onTorso(c, "chest", 0.012, 0.03, 1, 0.055), [0.018, 0.024, 0.014], AMB, 0.002), ell(onTorso(c, "chest2", -0.03, 0.0, 1, 0.055), [0.014, 0.019, 0.012], AMB, 0.002));
      // boina de carpinteiro, óculos de arame na ponta do nariz, lápis na orelha, sobrancelha de musgo
      c.hat.push(ell(H(0.01, 0.235, -0.025), [0.16, 0.062, 0.165], V, 0.02), ring(H(0, 0.185, -0.012), 0.127, 0.02, VD, 0.006, { sz: 1.1 } as Partial<Prim>), ell(H(0, 0.198, 0.11), [0.1, 0.012, 0.06], VD, 0.006), cone(H(0.01, 0.29, -0.03), H(0.02, 0.33, -0.035), 0.012, 0.007, VD, 0.004), cone(H(-0.13, 0.13, 0.06), H(-0.135, 0.16, -0.08), 0.0085, 0.0085, "#c03a2a", 0.001));
      for (const s of PAR) { for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI, b = ((i + 1) / 10) * 2 * PI, q = (t: number): V3 => H(0.045 * s + sin(t) * 0.03, 0.098 + cos(t) * 0.026, 0.138); c.hat.push(cone(q(a), q(b), 0.0055, 0.0055, O, 0.001)); } c.hat.push(cone(H(0.075 * s, 0.1, 0.136), H(0.13 * s, 0.115, 0.02), 0.005, 0.005, O, 0.001), ell(H(0.046 * s, 0.15, 0.12), [0.034, 0.013, 0.016], "#8a9a5a", 0.006)); }
      c.hat.push(cone(H(-0.015, 0.1, 0.14), H(0.015, 0.1, 0.14), 0.005, 0.005, O, 0.001));
    },
  },
  // ------------------------------------------------------------ Castelo dos Desertores
  // Fabrício: gordo de guardar, não de comer. Avental com a conta riscada a carvão, queijo nas costas, chave de tudo, touca de linho
  fabricio: {
    app: A({ skin: "#d8a688", hair: "calvo", hair1: "#8a7e70", hair2: "#c8bfae", beard: "none", shirt: "#e2dac6", pants: "#4c4e58" }), porte: 1.42, cabeca: 1.14,
    veste: (c) => {
      const AV = "#cfc2a4", AVD = "#97866a", AZ = "#3f5a92", AZD = "#24375e", CD = "#46301f", QJ = "#e2a63c", QL = "#f6d684", VM = "#b03a34", CV = "#2a2622";
      calca(c, { m: "#4c4e58", joelho: CD, larga: true }), bota(c, { m: CD, alta: true, boca: AVD, ponta: "#2a2018", fivela: AC });
      vest(c, AZ, 1.06), c.torso.push(ell(P("spine", 0, 0.02, 0.05), [0.19, 0.17, 0.165], AZ, 0.05), ell(P("hips", 0, 0.06, 0.045), [0.18, 0.1, 0.155], AZ, 0.05));
      // avental de linho, peitilho e saia, com a conta em grupos de cinco
      c.torso.push(paint(box(P("chest", 0, -0.02, 0.2), [0.115, 0.17, 0.13], AV, 0.004)), paint(box(P("spine", 0, 0.0, 0.2), [0.17, 0.12, 0.14], AV, 0.004)));
      saiote(c, AV, AVD, 0.66, 0.196, 1, 0.12, [[-0.95, 0.95]]), saiote(c, AZ, AZD, 0.5, 0.19, 2, 0.12, [[0.98, PI * 2 - 0.98]]);
      for (const s of PAR) strap(c, [["chest2", 0.105 * s, 0.09], ["chest", 0.1 * s, 0.09]], 0.017, AVD, 1);
      for (const [b, x0, y] of [["chest", -0.075, 0.05], ["chest", 0.015, 0.05], ["chest", -0.075, -0.02], ["chest", 0.015, -0.02]] as [string, number, number][]) { for (let i = 0; i < 4; i++) c.trim.push(cone(onTorso(c, b, x0 + i * 0.016, y + 0.022, 1, 0.004), onTorso(c, b, x0 + i * 0.016, y - 0.02, 1, 0.004), 0.004, 0.004, CV, 0)); c.trim.push(cone(onTorso(c, b, x0 - 0.008, y - 0.016, 1, 0.006), onTorso(c, b, x0 + 0.056, y + 0.018, 1, 0.006), 0.004, 0.004, VM, 0)); }
      cinto(c, CD, AC, 0.2, null), chaves(c, AC);
      for (let i = 0; i < 4; i++) c.trim.push(ring(P("hips", 0.165 + (i % 2) * 0.02, -0.02 - i * 0.012, 0.11 - i * 0.035), 0.026, 0.007, i % 2 ? G : AC, 0.001), cone(P("hips", 0.17 + (i % 2) * 0.02, -0.04 - i * 0.012, 0.115 - i * 0.035), P("hips", 0.182 + (i % 2) * 0.02, -0.14 - i * 0.014, 0.118 - i * 0.035), 0.0085, 0.008, i % 2 ? G : AC, 0.001));
      // roda de queijo e trouxa, amarradas nas costas com corda
      const q = (x: number, y: number, z: number): V3 => P("chest", x, y, z);
      c.trim.push(cone(q(0, -0.02, -0.17), q(0, -0.01, -0.29), 0.17, 0.17, QJ, 0.008, { fac: 22, reto: true } as Partial<Prim>), cone(q(0, -0.01, -0.285), q(0, -0.01, -0.296), 0.15, 0.148, QL, 0.004, { fac: 22, reto: true } as Partial<Prim>), carve(cone(q(0.03, 0.0, -0.25), q(0.13, 0.12, -0.33), 0.035, 0.07, QL), 0.004), ...[[0.05, -0.07], [-0.07, 0.03], [-0.03, -0.09]].map(([x, y]) => paint(ell(q(x, y, -0.296), [0.02, 0.018, 0.02], "#b0761e"))), cone(q(-0.18, 0.17, -0.17), q(0.18, 0.17, -0.17), 0.075, 0.075, "#a8946c", 0.02));
      for (const x of [-0.09, 0.09]) c.trim.push(cone(q(x, 0.25, -0.17), q(x, -0.19, -0.3), 0.012, 0.012, AVD, 0.003));
      manga(c, "#e2dac6", AVD, 1.2), luva(c, { m: "#e2dac6", mao: "#d8a688", tiras: CD, curta: true });
      c.pad.push(ell(P("padL", 0.0, -0.01, 0), [0.1, 0.062, 0.104], AZD, 0.016), ell(P("padL", 0.01, 0.03, 0), [0.07, 0.036, 0.078], AZ, 0.01));
      // touca de linho com aba dobrada, toco de carvão na orelha, bigode de guidão e suíça
      copa(c, AV, [[0, 0.2, -0.014, 0.134], [0, 0.27, -0.03, 0.118], [0.05, 0.31, -0.08, 0.07], [0.1, 0.27, -0.13, 0.03]], 0.03), aro(c, AVD, 0.186, 0.021, 0.132), aro(c, AV, 0.206, 0.014, 0.132);
      c.hat.push(cone(H(0.125, 0.15, 0.06), H(0.13, 0.17, -0.06), 0.009, 0.009, CV, 0.001));
      for (const s of PAR) cadeia(c.hat, [[H(0.006 * s, 0.062, 0.138), 0.021], [H(0.05 * s, 0.048, 0.132), 0.02], [H(0.094 * s, 0.056, 0.108), 0.013], [H(0.122 * s, 0.088, 0.09), 0.004]], ["#a89c8a", "#c8bfae"], 0.005), c.hat.push(ell(H(0.108 * s, 0.085, 0.03), [0.018, 0.05, 0.036], "#a89c8a", 0.012));
      c.hat.push(ell(H(0, 0.0, 0.06), [0.088, 0.045, 0.075], c.a.skin, 0.03));
    },
  },
  // Anselma: o tambor vai no quadril; lã nos ouvidos, olheira de um ano, dedo enfaixado, casaca de tambor-mor sem um botão
  anselma: {
    app: A({ female: true, skin: "#c4957a", hair: "braid", hair1: "#7a4a34", hair2: "#b87a54", shirt: "#d8d0bc", pants: "#e0d8c4" }), porte: 1.14, cabeca: 1.2,
    veste: (c) => {
      const M = "#8e3a34", MD = "#5a2222", OU = "#d8b050", OD = "#9a7430", AZ = "#3f5a92", CO = "#e8d8b4", CD = "#46301f", FX = "#e6dfcf", LA = "#f6f0e2";
      calca(c, { m: "#c8c0ae", joelho: "#a89c88", tiras: CD }), bota(c, { m: CD, alta: true, boca: M, ponta: "#2a1c14", aneis: [OU, 1], fivela: OU });
      vest(c, M, 1.0), casaco(c, M, MD, OU, 3), alamares(c, OU, 4, 0.072), golaAlta(c, MD, OU, 0.012), saiote(c, M, OU, 0.6, 0.15, 2, 0.16, [[0.7, PI * 2 - 0.7]]), saiote(c, AZ, OU, 0.36, 0.152, 1, 0.1, [[-0.6, 0.6]]), cinto(c, CD, OU, 0.158, null);
      // talabarte largo que segura o tambor
      strap(c, [["chest2", -0.12, 0.09], ["chest", -0.02, 0.03], ["spine", 0.1, 0.0]], 0.034, CO, 1), strap(c, [["chest2", -0.12, 0.09], ["chest", -0.02, 0.03], ["spine", 0.1, 0.0]], 0.034, CO, -1);
      // o tambor: casco azul com o brasão riscado, aro vermelho, corda em V, pele com a mancha de um ano no meio
      const e = (x: number, y: number, z: number): V3 => P("hips", 0.05 + x, -0.045 + y + z * 0.18, 0.315 + z - y * 0.18), D = { fac: 24, reto: true } as Partial<Prim>;
      c.trim.push(cone(e(0, -0.17, 0), e(0, 0.1, 0), 0.158, 0.158, AZ, 0.004, D), cone(e(0, 0.085, 0), e(0, 0.125, 0), 0.172, 0.172, M, 0.003, D), cone(e(0, -0.2, 0), e(0, -0.16, 0), 0.172, 0.172, M, 0.003, D), cone(e(0, 0.12, 0), e(0, 0.131, 0), 0.156, 0.156, CO, 0.002, D), ell(e(0, 0.131, 0.01), [0.07, 0.006, 0.062], "#a88a60", 0.001));
      for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI, b = a + PI / 9, d = a + (2 * PI) / 9, r = 0.168, t = (k: number, y: number): V3 => e(sin(k) * r, y, cos(k) * r); c.trim.push(cone(t(a, 0.09), t(b, -0.165), 0.0065, 0.0065, CO, 0.001), cone(t(b, -0.165), t(d, 0.09), 0.0065, 0.0065, CO, 0.001), ell(t(b, -0.03), [0.013, 0.02, 0.013], CD, 0.001)); }
      c.trim.push(ell(e(0, -0.03, 0.155), [0.05, 0.058, 0.014], AL, 0.003)); for (const s of PAR) c.trim.push(cone(e(-0.05 * s, 0.03, 0.17), e(0.05 * s, -0.09, 0.17), 0.0065, 0.0065, "#c8352e", 0));
      manga(c, M, OU, 1.0), mangaLonga(c, M, MD, 0.07, OU), luva(c, { m: FX, mao: FX, tiras: "#b8ac94", curta: true }), dragona(c, OU, OD);
      // barretina de tambor-mor amassada, cordão, pena partida; lã no ouvido e olheira
      copa(c, MD, [[0, 0.2, -0.012, 0.13], [0.004, 0.33, -0.022, 0.122]], 0.01), c.hat.push(cone(H(0.004, 0.33, -0.02), H(0.006, 0.36, -0.024), 0.135, 0.138, M, 0.006, { fac: 22, reto: true } as Partial<Prim>), carve(ell(H(-0.12, 0.3, 0.06), [0.05, 0.05, 0.05], MD), 0.012), ell(H(0, 0.265, 0.118), [0.036, 0.042, 0.012], AL, 0.003)), pala(c, CD, 0.075, 0.196), aro(c, OU, 0.212, 0.011, 0.132);
      cadeia(c.hat, [[H(-0.12, 0.32, 0.03), 0.008], [H(-0.06, 0.24, 0.125), 0.009], [H(0.02, 0.225, 0.14), 0.009], [H(0.1, 0.27, 0.09), 0.008]], [OU, OD], 0.002);
      cadeia(c.hat, [[H(0.05, 0.35, 0.05), 0.012], [H(0.06, 0.46, 0.04), 0.03], [H(0.075, 0.52, 0.02), 0.024], [H(0.15, 0.5, 0.0), 0.022], [H(0.19, 0.43, -0.01), 0.004]], ["#f0e8d6", "#d8ccb2"], 0.01);
      for (const s of PAR) c.hat.push(ell(H(0.112 * s, 0.1, 0.0), [0.02, 0.026, 0.024], LA, 0.006), paint(ell(H(0.043 * s, 0.1, 0.12), [0.022, 0.009, 0.03], "#7a4e52")));
    },
  },
  // Tomás: gibão bordado da casa por baixo de couraça de soldado, brasão riscado, capa de baile virada do avesso, o elmo do irmão no cinto
  tomas: {
    app: A({ skin: "#d6a98c", hair: "medio", hair1: "#4a3024", hair2: "#8a5e44", beard: "short", shirt: "#e4dcca", pants: "#2e3650" }), porte: 1.16, cabeca: 1.18,
    veste: (c) => {
      const AZ = "#3a5390", AZD = "#22335c", PR = "#9fabbd", PRD = "#667184", PL = "#cfd9e6", VM = "#b03a34", VD = "#74241f", C = "#6a4630", CD = "#3c281c", FO = "#8794b4";
      calca(c, { m: "#2e3650", coxa: PRD, joelho: PR, canela: CD, e: PL }), bota(c, { m: CD, alta: true, boca: PRD, ponta: PR, aneis: [C, 2], fivela: PR });
      vest(c, AZ, 1.0), placa(c, PR, PRD, PL, "quina");
      // brasão riscado três vezes, por ele mesmo
      peito(c, 0, 0.055, [0.052, 0.062, 0.012], AZ, 0.006), peito(c, 0, 0.055, [0.016, 0.05, 0.012], PL, 0.012); for (const [a, b] of [[-0.06, 0.12], [0.06, 0.11], [-0.075, 0.075]]) c.trim.push(cone(onTorso(c, "chest", a, b, 1, 0.022), onTorso(c, "chest", -a * 0.9, b - 0.115, 1, 0.022), 0.0065, 0.004, "#c8352e", 0));
      golaAlta(c, AZD, PR, 0.016), saiote(c, AZ, PR, 0.6, 0.156, 2, 0.15, [[0.5, PI * 2 - 0.5]]), saiote(c, AZD, PRD, 0.4, 0.16, 3, 0.11, [[-0.45, 0.45]]), cinto(c, CD, PR, 0.166, null), escarcela(c, [PR, PRD, PR], 3);
      // faixa vermelha dos que voltaram, atravessada
      strap(c, [["chest2", 0.13, 0.09], ["chest", 0.0, 0.02], ["spine", -0.13, 0.0]], 0.03, VM, 1), strap(c, [["chest2", 0.13, 0.09], ["chest", 0.0, 0.02], ["spine", -0.13, 0.0]], 0.03, VM, -1);
      for (const [x, l] of [[-0.17, 0.26], [-0.145, 0.2]]) c.trim.push(cone(P("hips", x, 0.03, 0.07), P("hips", x - 0.03, 0.03 - l, 0.1), 0.026, 0.012, x < -0.16 ? VM : VD, 0.006, { sz: 0.5 } as Partial<Prim>));
      // o elmo do Rodrigo, preso no quadril
      const q = (x: number, y: number, z: number): V3 => P("hips", 0.2 + x, -0.1 + y, -0.02 + z);
      c.trim.push(ell(q(0, 0, 0), [0.075, 0.09, 0.085], PR, 0.008), box(q(0.03, -0.01, 0.075), [0.05, 0.008, 0.02], "#1c1a22", 0.002, [0, 0.4, 0]), cone(q(0, 0.08, 0.05), q(0, 0.08, -0.07), 0.01, 0.012, PL, 0.004), cone(q(-0.03, 0.05, 0), P("hips", 0.15, 0.03, 0), 0.009, 0.009, C, 0.002), carve(ell(q(0.05, 0.05, 0.04), [0.03, 0.03, 0.03], PRD), 0.006));
      mangaLonga(c, AZ, PR, 0.068, PRD), luva(c, { m: PR, e: PL, mao: CD, placa: PRD, dorso: PR }), laminas(c, [PR, PRD, PR], 1.02, PL, 0.046);
      capa(c, AZD, FO, 0.9, { hem: 0.05, flare: 0.3, ragged: true }, PR);
      // diadema de herdeiro que ele não tirou, cicatriz no queixo, cabelo caindo
      aro(c, PR, 0.186, 0.0125, 0.129), c.hat.push(ell(H(0, 0.19, 0.133), [0.016, 0.02, 0.01], "#4a78c8", 0.001), cone(H(0.055, 0.04, 0.115), H(0.03, -0.012, 0.115), 0.006, 0.004, "#a85a4a", 0.001));
      for (const s of PAR) cadeia(c.hat, [[H(0.045 * s, 0.235, 0.1), 0.03], [H(0.1 * s, 0.17, 0.095), 0.026], [H(0.122 * s, 0.08, 0.06), 0.021], [H(0.125 * s, 0.0, 0.045), 0.006]], ["#4a3024", "#6a4634"], 0.012);
    },
  },
  // ------------------------------------------------------------ Casulos do Breu
  // Gaspar: a corda dá sete voltas na cintura e sai por trás; estopa no ombro, luva de sebo, a palma gasta até o osso
  gaspar: {
    app: A({ skin: "#b48a68", hair: "wild", hair1: "#a8a296", hair2: "#e8e2d2", beard: "long", shirt: "#d2c4a0", pants: "#5a4e3c" }), porte: 1.3, cabeca: 1.18,
    veste: (c) => {
      const T = "#6a5236", TD = "#432f1e", L = "#d8c69a", LD = "#a8935e", LL = "#f6ecca", K = "#38281a", V = "#8a4a34";
      calca(c, { m: "#5a4e3c", joelho: T, larga: true }), bota(c, { m: TD, alta: true, boca: L, ponta: K, aneis: [L, 3] });
      vest(c, V, 1.03), frente(c, "#d2c4a0", 0.07), saiote(c, T, L, 0.66, 0.17, 1, 0.12, [[-0.75, 0.75]]), saiote(c, T, L, 0.5, 0.166, 1, 0.12, [[PI - 0.8, PI + 0.8]]);
      // as sete voltas de corda, e a ponta que vai embora pelas costas
      for (let i = 0; i < 7; i++) corda(c.trim, i < 3 ? "hips" : "spine", i < 3 ? 0.0 + i * 0.04 : -0.005 + (i - 3) * 0.04, 0.196 - Math.abs(i - 2) * 0.006, 0.023, i % 2 ? L : LL, 0.86, 0, 18);
      cadeia(c.trim, [[P("hips", 0.05, 0.02, -0.19), 0.025], [P("hips", 0.08, -0.14, -0.27), 0.024], [P("hips", 0.03, -0.36, -0.31), 0.022], [P("hips", 0.1, -0.56, -0.36), 0.019]], [L, LD], 0.004);
      for (let i = 0; i < 6; i++) c.trim.push(cone(P("hips", 0.1, -0.55, -0.36), P("hips", 0.1 + sin(i) * 0.06, -0.68, -0.37 + cos(i) * 0.05), 0.01, 0.003, LL, 0.004));
      // ganchos de torcer e o sebo no cinto
      for (const x of [-0.13, -0.17]) c.trim.push(cone(P("hips", x, -0.04, 0.13), P("hips", x - 0.01, -0.16, 0.14), 0.01, 0.009, AD, 0.002), ring(P("hips", x - 0.01, -0.185, 0.14), 0.026, 0.009, AC, 0.001));
      manga(c, "#d2c4a0", "#a8966e", 1.12), luva(c, { m: TD, mao: "#d89a7a", tiras: L, dorso: T });
      // meada de estopa jogada no ombro
      c.pad.push(ell(P("padL", 0.0, -0.006, 0), [0.1, 0.07, 0.108], T, 0.016)); for (let i = 0; i < 9; i++) { const z = -0.08 + i * 0.02; c.pad.push(cone(P("padL", -0.05, 0.075, z), P("padL", 0.075, 0.035, z * 1.15), 0.021, 0.022, i % 2 ? LL : L, 0.008), cone(P("padL", 0.075, 0.035, z * 1.15), P("padL", 0.1, -0.13 - (i % 3) * 0.03, z * 1.3), 0.022, 0.006, i % 3 ? L : LD, 0.008)); }
      // barba trançada feito cabo, com nó na ponta, e a faixa de estopa na testa
      cadeia(c.hat, [[H(0, -0.03, 0.11), 0.05], [onTorso(c, "chest2", 0.01, 0.05, 1, 0.045), 0.04], [onTorso(c, "chest", -0.01, 0.02, 1, 0.045), 0.032], [onTorso(c, "spine2", 0.012, 0.02, 1, 0.045), 0.02]], ["#d8d2c2", "#b0a898"], 0.012);
      for (const [b, y] of [["chest2", 0.0], ["chest", 0.045], ["chest", -0.03]] as [string, number][]) c.trim.push(ell(onTorso(c, b, 0, y, 1, 0.05), [0.042, 0.014, 0.036], V, 0.002));
      c.hat.push(ring(H(0, 0.176, -0.012), 0.129, 0.021, L, 0.004, { sz: 1.12 } as Partial<Prim>), ring(H(0, 0.198, -0.014), 0.124, 0.014, LD, 0.003, { sz: 1.12 } as Partial<Prim>)); for (let i = 0; i < 4; i++) c.hat.push(cone(H(0.05 + i * 0.01, 0.18, -0.13), H(0.09 + i * 0.025, 0.05 + (i % 2) * 0.03, -0.19), 0.013, 0.004, i % 2 ? LL : L, 0.004));
    },
  },
  // Quirino: capa de rede com peso de chumbo, dente de boca de ferro no ombro, uma perna que a própria armadilha levou
  quirino: {
    app: A({ skin: "#a87c5a", hair: "short", hair1: "#3a2a20", hair2: "#6a4c38", beard: "short", shirt: "#7a6a4c", pants: "#46402e" }), porte: 1.2, cabeca: 1.16,
    veste: (c) => {
      const C = "#6a4a30", CD = "#3e2a1a", V = "#5a6038", R0 = "#d2bf90", RD = "#a89468", FEr = "#565a66", P2 = "#c8a878";
      calca(c, { m: "#46402e", joelho: C, tiras: P2 }), bota(c, { m: CD, alta: true, boca: P2, ponta: FEr, aneis: [C, 2], fivela: AC });
      vest(c, V, 1.02), casaco(c, C, CD, AC, 3), saiote(c, C, P2, 0.5, 0.162, 2, 0.12, [[0.45, PI * 2 - 0.45]]), cinto(c, CD, AC, 0.166, null), correia(c, CD, 0.022, -1), bolsas(c, C, CD);
      // pios de madeira no peito: um pra cada bicho
      for (let i = 0; i < 4; i++) { const a = onTorso(c, "chest2", -0.09 + i * 0.03, -0.01 - i * 0.022, 1, 0.02); c.trim.push(cone(a, [a[0] + 0.004, a[1] - 0.075 + i * 0.008, a[2] + 0.006], 0.013, 0.017, [P2, "#a87848", "#e0c890", "#7a5434"][i], 0.003), ell([a[0] + 0.002, a[1] - 0.03, a[2] + 0.017], [0.006, 0.008, 0.004], "#241812", 0)); }
      manga(c, "#7a6a4c", CD, 1.06), luva(c, { m: C, mao: CD, placa: FEr, tiras: P2, dorso: FEr });
      // ombro: metade de uma boca de ferro, dentes pra cima
      c.pad.push(ell(P("padL", 0, -0.006, 0), [0.1, 0.074, 0.106], C, 0.014)); for (let i = 0; i < 7; i++) { const t = (k: number): V3 => { const a = -1.3 + k * 0.43; return P("padL", 0.02 + cos(a) * 0.085, 0.03, sin(a) * 0.12); }; if (i < 6) c.pad.push(cone(t(i), t(i + 1), 0.016, 0.016, FEr, 0.002)); const q = t(i); c.pad.push(cone(q, [q[0] + 0.03, q[1] + 0.095, q[2] * 1.02], 0.021, 0.002, AL, 0.002, { fac: 4, reto: true } as Partial<Prim>)); }
      // capa de rede: malha de corda com chumbo na barra
      const X = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1], q = (i: number, j: number): V3 => pontoCapa(X[i], j / 8, 0.52, 0.94, 0.5, 0), malha: Prim[] = [];
      for (let j = 0; j <= 8; j++) for (let i = 0; i < 9; i++) { if (j < 8) { if (i < 8 && (i + j) % 2 === 0) malha.push(cone(q(i, j), q(i + 1, j + 1), 0.0105, 0.0105, i % 3 ? R0 : RD, 0.002)); if (i > 0 && (i + j) % 2 === 0) malha.push(cone(q(i, j), q(i - 1, j + 1), 0.0105, 0.0105, i % 3 ? RD : R0, 0.002)); if (i === 0 || i === 8) malha.push(cone(q(i, j), q(i, j + 1), 0.014, 0.014, R0, 0.002)); } else { malha.push(ell(q(i, j), [0.03, 0.036, 0.03], FEr, 0.002)); if (i < 8) malha.push(cone(q(i, j), q(i + 1, j), 0.013, 0.013, R0, 0.002)); } }
      naCapa(c, malha);
      c.collar.push(ell(P("chest2", 0, 0.125, -0.1), [0.2, 0.045, 0.07], R0, 0.02), ell(P("chest2", 0, 0.14, -0.115), [0.15, 0.03, 0.05], RD, 0.01)); for (const s of PAR) c.collar.push(cone(P("chest2", 0.17 * s, 0.115, -0.06), P("chest2", 0.12 * s, 0.09, 0.1), 0.028, 0.02, R0, 0.01), ell(P("chest2", 0.115 * s, 0.08, 0.128), [0.024, 0.024, 0.012], FEr, 0.002));
      // chapéu de aba mole com pena de galinha-d'água e isca; cicatriz de mola na bochecha
      copa(c, C, [[0, 0.195, -0.012, 0.138], [0, 0.26, -0.014, 0.122], [0, 0.31, -0.03, 0.076]], 0.02), aba(c, C, 0.225, 0.045, 0.2, 1.05, CD), aro(c, P2, 0.214, 0.015, 0.142);
      pena(c.hat, H(0.13, 0.22, -0.02), H(0.2, 0.42, -0.14), 0.034, "#3e5a6a", "#e8e0cc"), c.hat.push(ell(H(0.14, 0.215, 0.02), [0.02, 0.026, 0.02], "#b8402e", 0.004), cone(H(-0.05, 0.075, 0.122), H(-0.085, 0.025, 0.105), 0.007, 0.004, "#7a3a2e", 0.001));
    },
  },
  // Mestra Leocádia: a farda da Caçada de quarenta anos atrás, remendada a fio; quarenta tampas de lampião costuradas na capa
  leocadia: {
    app: A({ female: true, skin: "#d0a888", hair: "braid", hair1: "#b8b4b0", hair2: "#f2f0ec", shirt: "#d8ceb2", pants: "#4a5236" }), porte: 1.16, cabeca: 1.2,
    veste: (c) => {
      const V = "#4e5e3c", C = "#7a5434", CD = "#46301f", O = "#d8b050", OD = "#9a7430", F = "#fffaf0", FI = "#e0d4b8", N = "#2c3348", P1 = "#8a6a4a", P2 = "#d2b88e", LA = "#a88e58";
      calca(c, { m: "#4a5236", coxa: C, joelho: CD, e: O }), bota(c, { m: CD, alta: true, boca: P2, ponta: "#241812", aneis: [O, 1], fivela: O });
      vest(c, V, 1.0), placa(c, C, CD, P1, "laminas"), saiote(c, V, O, 0.78, 0.156, 2, 0.17, [[0.55, PI * 2 - 0.55]]), saiote(c, CD, O, 0.4, 0.162, 1, 0.1, [[-0.4, 0.4]]), cinto(c, CD, O, 0.16, null), correia(c, CD, 0.02), aljava(c, C, CD, O, [F, "#b8402e", F, "#b8402e", FI]);
      // remendo de fio de casulo
      for (const [b, x, y] of [["chest", -0.09, -0.02], ["spine2", 0.07, 0.01], ["chest2", 0.11, 0.03]] as [string, number, number][]) for (let i = 0; i < 4; i++) c.trim.push(cone(onTorso(c, b, x - 0.028, y + 0.03 - i * 0.02, 1, 0.012), onTorso(c, b, x + 0.028, y + 0.022 - i * 0.02, 1, 0.012), 0.0065, 0.0055, i % 2 ? FI : F, 0.001));
      // corneta de caça e o apagador de vela na cintura
      c.trim.push(cone(P("hips", 0.16, 0.0, 0.09), P("hips", 0.19, -0.17, 0.11), 0.008, 0.008, LA, 0.001), cone(P("hips", 0.19, -0.16, 0.11), P("hips", 0.196, -0.23, 0.115), 0.012, 0.034, O, 0.002));
      manga(c, "#d8ceb2", P1, 1.04), luva(c, { m: C, e: O, mao: CD, aneis: [CD, 2], dorso: C });
      ombroPele(c, P1, P2, 1.04, 0.075, 11), laminas(c, [C, P1, C], 0.96, O, 0.036);
      capa(c, N, OD, 1.04, { hem: 0.05, flare: 0.36, ragged: true });
      // as tampas, cinco por fileira, do ombro até a barra
      naCapa(c, Array.from({ length: 40 }, (_, n) => { const j = Math.floor(n / 5), i = n % 5, u = (i - 2) * 0.37 + (j % 2 ? 0.08 : -0.08), t = 0.1 + j * 0.096, a = pontoCapa(u, t, 0.5, 1.04, 0.36, 0.018), b = pontoCapa(u, t, 0.5, 1.04, 0.36, 0.029); return [ell(a, [0.022, 0.022, 0.012], n % 3 ? LA : O, 0.001), ell(b, [0.009, 0.009, 0.007], "#3a3228", 0)]; }).flat());
      // tiara de chifre de cervo novo com lampião apagado no meio, véu de fio no lado esquerdo do rosto
      c.hat.push(ring(H(0, 0.178, -0.012), 0.128, 0.016, C, 0.004, { sz: 1.12 } as Partial<Prim>), cone(H(0, 0.17, 0.132), H(0, 0.225, 0.13), 0.021, 0.016, LA, 0.003), ell(H(0, 0.235, 0.128), [0.013, 0.013, 0.013], "#c8d0c8", 0.001));
      for (const s of PAR) { cadeia(c.hat, [[H(0.105 * s, 0.2, 0.02), 0.019], [H(0.17 * s, 0.3, -0.03), 0.015], [H(0.16 * s, 0.42, -0.07), 0.011], [H(0.11 * s, 0.5, -0.06), 0.003]], P2, 0.004); for (const [x, y, z, a, b, d] of [[0.165, 0.29, -0.025, 0.24, 0.35, 0.02], [0.164, 0.39, -0.06, 0.23, 0.46, -0.05]]) c.hat.push(cone(H(x * s, y, z), H(a * s, b, d), 0.0115, 0.002, P2, 0.003)); }
      for (let i = 0; i < 5; i++) c.hat.push(cone(H(-0.075 - i * 0.012, 0.18, 0.1 - i * 0.028), H(-0.062 - i * 0.014, -0.02 - (i % 2) * 0.05, 0.115 - i * 0.03), 0.0075, 0.004, i % 2 ? FI : F, 0.002));
    },
  },
  // ------------------------------------------------------------ Moinho Submerso
  // Balbina: tudo nela é peneirado três vezes. Touca alta engomada, camisa de manga presa com cordão de botão achado na malha
  balbina: {
    app: A({ female: true, skin: "#d8c8b4", hair: "swept", hair1: "#c8c0ae", hair2: "#f4efe2", shirt: "#e8e0cc", pants: "#5a5448" }), porte: 1.1, cabeca: 1.2,
    veste: (c) => {
      const L = "#ece4d2", LD = "#c4b89c", V = "#5f7d86", VD = "#3c545c", K = "#6a4a34", O = G;
      calca(c, { m: "#5a5448" }), bota(c, { m: "#4a3a2c", bico: 0.03, fivela: O });
      vest(c, V, 1.0), frente(c, L, 0.06), alamares(c, O, 3, 0.05);
      saiote(c, VD, LD, 0.86, 0.15, 1, 0.2), saiote(c, V, LD, 0.76, 0.158, 2, 0.2, [[0.42, PI * 2 - 0.42]]), saiote(c, L, "#fffaf0", 0.72, 0.166, 1, 0.13, [[-0.5, 0.5]]);
      cinto(c, K, O, 0.156, null);
      // fieira de botões: os que não passaram na malha grossa
      const cs = ["#c8302a", "#3a6a9a", "#e8e0cc", O, "#4a7a4a", "#7a4a8a", "#2a2a32"];
      for (let i = 0; i < 17; i++) { const t = i / 16, a = (t - 0.5) * 2.1; c.trim.push(ell(P("chest2", sin(a) * 0.15, 0.09 - cos(a) * 0.15, 0.135 + cos(a) * 0.03), [0.0155, 0.0155, 0.011], cs[i % 7], 0.001)); }
      mangaLonga(c, L, LD, 0.08, "#fffaf0"), luva(c, { m: "#d8c8b4", e: LD, curta: true });
      c.pad.push(ell(P("padL", 0.0, -0.004, 0), [0.1, 0.082, 0.106], L, 0.016), ...[-0.05, 0, 0.05].map((z) => paint(ell(P("padL", 0.01, 0, z), [0.14, 0.14, 0.006], LD))));
      // concha, espanador e o paninho na cintura
      c.trim.push(cone(P("hips", 0.15, 0.0, 0.08), P("hips", 0.17, -0.2, 0.1), 0.01, 0.011, "#a07c4e", 0.002), ell(P("hips", 0.172, -0.23, 0.105), [0.035, 0.034, 0.03], "#a07c4e", 0.004), box(P("hips", -0.15, -0.09, 0.1), [0.03, 0.09, 0.008], L, 0.006, [0.1, -0.7, 0]));
      // touca alta, pregueada, com fita azul
      c.hat.push(ell(H(0, 0.2, -0.03), [0.142, 0.1, 0.15], L, 0.02), carve(box(H(0, 0.09, 0.07), [0.3, 0.09, 0.3], L, 0.003), 0.01), cone(H(0, 0.22, -0.03), H(0, 0.39, -0.07), 0.118, 0.15, L, 0.02), ell(H(0, 0.42, -0.075), [0.17, 0.06, 0.165], "#fffaf0", 0.02));
      for (let i = 0; i < 14; i++) { const a = (i / 14) * 2 * PI; c.hat.push(cone(H(sin(a) * 0.112, 0.24, -0.03 + cos(a) * 0.118), H(sin(a) * 0.148, 0.4, -0.07 + cos(a) * 0.15), 0.014, 0.02, i % 2 ? LD : L, 0.004)); }
      aro(c, V, 0.212, 0.02, 0.13), c.hat.push(cone(H(0.1, 0.2, -0.12), H(0.17, 0.05, -0.17), 0.018, 0.026, V, 0.006), cone(H(0.1, 0.2, -0.12), H(0.11, 0.0, -0.19), 0.018, 0.026, VD, 0.006));
      // farinha na maçã do rosto
      for (const s of PAR) c.head.push(paint(ell(H(0.07 * s, 0.075, 0.09), [0.03, 0.02, 0.05], "#f8f2e6")));
    },
  },
  // Damásia: avental de lona molhado, manga arregaçada, a trança de sessenta anos enrolada no ombro feito corda de amarrar barco
  damasia: {
    app: A({ female: true, skin: "#c89a78", hair: "swept", hair1: "#b8b4ac", hair2: "#f4f2ec", shirt: "#4a5a62", pants: "#3a3e42" }), porte: 1.2, cabeca: 1.22,
    veste: (c) => {
      const T = "#3f5f66", TD = "#26404a", L = "#cfc4a8", LD = "#9a8e74", K = "#5a3e2a", KD = "#38261a", O = "#c8a04a", B = "#d8d4cc", BD = "#a8a49c", FEr = "#5a616c";
      calca(c, { m: "#3a3e42", joelho: K }), bota(c, { m: K, alta: true, boca: LD, ponta: KD, aneis: [O, 2], fivela: O });
      vest(c, T, 1.03), frente(c, L, 0.085), saiote(c, TD, LD, 0.74, 0.158, 1, 0.16), saiote(c, T, O, 0.62, 0.166, 2, 0.17, [[0.5, PI * 2 - 0.5]]), saiote(c, L, LD, 0.66, 0.172, 1, 0.12, [[-0.55, 0.55]]);
      cinto(c, KD, O, 0.17, null), correia(c, K, 0.026), correia(c, K, 0.026, -1);
      corrente(c.trim, [P("hips", -0.13, 0.03, 0.13), P("hips", -0.07, -0.07, 0.19), P("hips", 0.05, -0.08, 0.195), P("hips", 0.13, 0.02, 0.14)], 0.0165, FEr);
      manga(c, T, O, 1.12), luva(c, { m: K, e: O, boca: 0.08, mao: KD, aneis: [FEr, 2] });
      // ombreira: metade de uma roda dentada, presa com couro
      c.pad.push(ell(P("padL", 0.0, -0.004, 0), [0.108, 0.07, 0.112], K, 0.012), ring(P("padL", 0.01, 0.03, 0), 0.088, 0.02, "#7a5c3a", 0.004), ...Array.from({ length: 9 }, (_, i) => { const a = -0.35 + (i / 8) * (PI + 0.7); return box(P("padL", 0.012 + sin(a) * 0.112, 0.03, cos(a) * 0.112), [0.02, 0.022, 0.017], "#c8a06a", 0.005, [0, a, 0]); }), ell(P("padL", 0.012, 0.06, 0), [0.03, 0.02, 0.03], FEr, 0.004));
      // xale de lã no pescoço
      golaPele(c, "#7a3a34", "#a85a4c", 0.075, 17, 0.35);
      // a trança: sai da nuca, dá a volta no ombro e desce até o cinto
      const tr: [V3, number][] = [[P("head", 0, 0.1, -0.13), 0.05], [P("neck", -0.03, 0.02, -0.13), 0.048], [P("chest2", -0.13, 0.13, -0.05), 0.046], [P("chest2", -0.14, 0.12, 0.09), 0.045], [P("chest", -0.1, 0.04, 0.17), 0.043], [P("spine2", -0.085, 0.02, 0.185), 0.04], [P("spine", -0.08, 0.02, 0.19), 0.036], [P("hips", -0.085, -0.02, 0.2), 0.03]];
      for (let i = 0; i + 1 < tr.length; i++) for (let k = 0; k < 3; k++) { const t = k / 3, a = tr[i][0], b = tr[i + 1][0], r = tr[i][1] * (1 - t) + tr[i + 1][1] * t, w = ((i * 3 + k) % 2 ? 1 : -1) * r * 0.35; c.trim.push(ell([a[0] + (b[0] - a[0]) * t + w, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], [r * 0.82, r, r * 0.82], (i * 3 + k) % 2 ? B : BD, 0.006)); }
      c.trim.push(ell(P("hips", -0.085, -0.06, 0.2), [0.032, 0.018, 0.032], "#a8302a", 0.002), cone(P("hips", -0.085, -0.07, 0.2), P("hips", -0.08, -0.15, 0.205), 0.026, 0.006, B, 0.006));
      // lenço na testa e o lápis de carvão atrás da orelha
      c.hat.push(ell(H(0, 0.2, -0.02), [0.134, 0.108, 0.147], "#7a3a34", 0.02), carve(box(H(0, 0.075, 0.03), [0.3, 0.1, 0.4], "#7a3a34", 0.003), 0.01), cone(H(0.02, 0.17, -0.15), H(0.1, 0.06, -0.2), 0.026, 0.012, "#a85a4c", 0.008), cone(H(-0.02, 0.17, -0.15), H(-0.06, 0.04, -0.21), 0.026, 0.012, "#7a3a34", 0.008), cone(H(0.125, 0.14, 0.06), H(0.13, 0.17, -0.08), 0.0075, 0.0075, "#2a2624", 0.001));
      for (const [x, y] of [[-0.05, 0.225], [0.03, 0.25], [0.08, 0.215], [-0.09, 0.26]]) c.hat.push(paint(ell(H(x, y, 0.1), [0.012, 0.012, 0.05], "#f0e0c0")));
      for (const s of PAR) cadeia(c.hat, [[H(0.1 * s, 0.17, 0.05), 0.022], [H(0.115 * s, 0.08, 0.05), 0.02], [H(0.108 * s, -0.01, 0.055), 0.006]], [B, BD], 0.008);
      capa(c, TD, LD, 0.92, { ragged: true, hem: 0.05, flare: 0.36 });
    },
  },
  // hábito de sessenta anos, cera escorrida no ombro de tanto passar debaixo da vela
  elias: {
    app: A({ skin: "#c8bca8", hair: "calvo", hair1: "#8a8478", hair2: "#d4cec0", beard: "none", shirt: "#565263", pants: "#2f2c39" }), porte: 0.96,
    veste: (c) => {
      const N = "#565263", D = "#2f2c39", T = "#e2d6b2", K = "#8a7448", W = "#f4ead0";
      calca(c, { m: D }), bota(c, { m: "#4a3626", bico: 0.02 });
      vest(c, N, 1.0), mangaLonga(c, N, T, 0.096, D), saiote(c, N, T, 0.86, 0.15, 2, 0.13);
      c.torso.push(paint(box(P("spine2", 0, 0.02, 0.16), [0.075, 0.3, 0.09], D, 0.004))), saiote(c, D, T, 0.8, 0.152, 1, 0.12, [[-0.3, 0.3]]);
      cinto(c, K, "#b89c68", 0.152, null), corrente(c.trim, [P("hips", -0.05, 0.02, 0.155), P("hips", -0.075, -0.14, 0.165), P("hips", -0.06, -0.32, 0.18)], 0.012, K);
      // maço de velas na cintura, do lado
      for (let i = 0; i < 6; i++) c.trim.push(cone(P("hips", 0.13 + (i % 3) * 0.024, -0.2, 0.1 - Math.floor(i / 3) * 0.028), P("hips", 0.125 + (i % 3) * 0.026, 0.05 + (i % 2) * 0.02, 0.1 - Math.floor(i / 3) * 0.028), 0.0125, 0.0115, W, 0.001));
      manto(c, D, T, 1.02);
      // capuz caído nas costas e a cera no ombro
      c.collar.push(ell(P("chest2", 0, 0.12, -0.12), [0.15, 0.085, 0.085], N, 0.03), ell(P("chest2", 0, 0.145, -0.115), [0.1, 0.05, 0.055], D, 0.01), ...[[0.12, 0.14, 0.03, 0.12], [0.16, 0.12, 0.05, 0.17], [0.19, 0.1, 0.02, 0.1], [-0.15, 0.13, 0.04, 0.09]].map(([x, y, z, l]) => cone(P("chest2", x, y, z), P("chest2", x * 1.12, y - l, z + 0.05), 0.026, 0.012, W, 0.012)), ell(P("chest2", 0.15, 0.135, 0.02), [0.07, 0.02, 0.06], W, 0.014));
      luva(c, { m: D, e: T, mao: "#c8bca8", curta: true }), olhos(c, "#8ad8ff", 0.015);
      for (const s of PAR) c.head.push(paint(ell(H(0.044 * s, 0.098, 0.11), [0.032, 0.016, 0.05], "#6e6472")), paint(cone(H(0.06 * s, 0.07, 0.11), H(0.05 * s, 0.02, 0.1), 0.012, 0.016, "#9a8e80", 0)));
    },
  },
  // sobrepeliz branca com renda por cima da batina, corrente de regente e óculos de aro
  celestino: {
    app: A({ skin: "#d4c4b0", hair: "medio", hair1: "#c8c4bc", hair2: "#fbf8f0", beard: "none", shirt: "#e6decb", pants: "#3a3458" }), porte: 1.2,
    veste: (c) => {
      const S = "#cbc2ac", R = "#ebe4d0", B = "#3a3458", BD = "#221e38", T = "#8a9ad8";
      calca(c, { m: BD }), bota(c, { m: "#1a1826", bico: 0.03, fivela: G });
      vest(c, S, 1.06), mangaLonga(c, B, T, 0.074, BD), saiote(c, B, T, 0.86, 0.15, 2, 0.14), saiote(c, S, R, 0.44, 0.162, 1, 0.13);
      c.arm.push(cone(P("upperArmL", 0, -0.01), P("foreArmL", 0, 0.05), 0.088, 0.128, S, 0.02), paint(ell(P("foreArmL", 0, 0.05), [0.16, 0.014, 0.16], R)));
      // bico de renda na barra
      for (let i = 0; i < 22; i++) { const a = (i / 22) * 2 * PI; c.trim.push(cone(P("hips", sin(a) * 0.262, -0.375, cos(a) * 0.235), P("hips", sin(a) * 0.275, -0.425, cos(a) * 0.25), 0.026, 0.005, R, 0.005)); }
      golaAlta(c, B, T, 0.03), c.collar.push(box(P("neck", 0, -0.012, 0.075), [0.02, 0.014, 0.01], R, 0.004));
      correnteNo(c, [["chest2", -0.13, 0.05], ["chest", -0.06, 0.03], ["chest", 0.0, -0.03], ["chest", 0.06, 0.03], ["chest2", 0.13, 0.05]], 0.0105, G);
      // o diapasão pendurado
      const e = onTorso(c, "chest", 0, -0.05, 1, 0.014); c.trim.push(cone([e[0], e[1] - 0.075, e[2] + 0.004], [e[0], e[1] - 0.02, e[2]], 0.007, 0.007, G, 0.001), ...PAR.map((s) => cone([e[0] + 0.017 * s, e[1] - 0.135, e[2] + 0.008], [e[0] + 0.017 * s, e[1] - 0.075, e[2] + 0.004], 0.006, 0.006, G, 0.002)), cone([e[0] - 0.017, e[1] - 0.075, e[2] + 0.004], [e[0] + 0.017, e[1] - 0.075, e[2] + 0.004], 0.006, 0.006, G, 0.002));
      luva(c, { m: B, e: T, mao: "#d4c4b0", curta: true }), capa(c, B, T, 0.82, { hem: 0.03, flare: 0.45 }), olhos(c, "#a8b8ff", 0.014);
      for (const s of PAR) c.hat.push(ring(H(0.043 * s, 0.125, 0.128), 0.001, 0.033, G, 0.002)), c.head.push(ell(H(0.052 * s, 0.168, 0.106), [0.032, 0.012, 0.018], "#f4f0e8", 0.006)); c.hat.push(cone(H(-0.012, 0.128, 0.134), H(0.012, 0.128, 0.134), 0.004, 0.004, G, 0.001));
    },
  },
  // paramento de festa, o mesmo desde o primeiro dia: capa pesada com barra dourada, estola e barrete
  honorio: {
    app: A({ skin: "#c4b49c", hair: "short", hair1: "#c8c2b4", hair2: "#f8f4ea", beard: "long", shirt: "#ece4d2", pants: "#33131c" }), porte: 1.16,
    veste: (c) => {
      const A1 = "#cbc0a6", V = "#6a2634", VD = "#3c151f", O = G, K = "#8a7448", AM = "#ffb02a";
      calca(c, { m: VD }), bota(c, { m: "#241418", fivela: O });
      vest(c, A1, 1.04), mangaLonga(c, A1, O, 0.1, "#aea288"), saiote(c, A1, O, 0.88, 0.152, 2, 0.15);
      cinto(c, K, "#b89c68", 0.158, null), corrente(c.trim, [P("hips", 0.06, 0.02, 0.165), P("hips", 0.085, -0.16, 0.18), P("hips", 0.07, -0.36, 0.2)], 0.0125, K), chaves(c, "#8a94a2");
      // estola: duas tiras com cruz e franja, até o joelho
      for (const s of PAR) {
        const pts: V3[] = [onTorso(c, "chest2", 0.075 * s, 0.09, 1, 0.012), onTorso(c, "chest", 0.066 * s, 0.0, 1, 0.012), P("hips", 0.07 * s, 0.03, 0.182), P("hips", 0.082 * s, -0.24, 0.215), P("hips", 0.088 * s, -0.46, 0.24)];
        for (let i = 0; i < 4; i++) c.trim.push(cone(pts[i], pts[i + 1], 0.032, 0.034, V, 0.004, { sz: 0.42 }));
        const q = pts[3]; c.trim.push(box([q[0], q[1], q[2] + 0.016], [0.007, 0.042, 0.005], O, 0.002), box([q[0], q[1] + 0.01, q[2] + 0.016], [0.024, 0.007, 0.005], O, 0.002)); for (let i = -2; i <= 2; i++) c.trim.push(cone([pts[4][0] + i * 0.013, pts[4][1], pts[4][2] + 0.004], [pts[4][0] + i * 0.014, pts[4][1] - 0.055, pts[4][2] + 0.01], 0.006, 0.004, O, 0.001));
      }
      manto(c, V, O, 1.16, O), capa(c, V, O, 1.1, { hem: 0.055, flare: 0.6 }, AM);
      // cruz de âmbar no peito
      peito(c, 0, -0.02, [0.011, 0.05, 0.01], O, 0.016), peito(c, 0, -0.006, [0.034, 0.011, 0.01], O, 0.016), peito(c, 0, -0.006, [0.017, 0.019, 0.012], AM, 0.024);
      luva(c, { m: V, e: O, mao: "#c4b49c", curta: true });
      // barrete de três pontas com a borla
      c.hat.push(cone(H(0, 0.195, -0.012), H(0, 0.3, -0.014), 0.122, 0.128, VD, 0.006, { sz: 1.05 }), ell(H(0, 0.305, -0.014), [0.128, 0.016, 0.134], V, 0.006), ring(H(0, 0.205, -0.012), 0.124, 0.011, O, 0.002, { sz: 1.06 })); for (const a of [0, 2.09, 4.19]) c.hat.push(ell(H(sin(a) * 0.06, 0.332, cos(a) * 0.06 - 0.014), [0.02 + abs(sin(a)) * 0.045, 0.03, 0.02 + abs(cos(a)) * 0.045], V, 0.014)); c.hat.push(ell(H(0, 0.35, -0.014), [0.024, 0.026, 0.024], O, 0.004));
      olhos(c, AM, 0.0155); for (const s of PAR) c.head.push(paint(ell(H(0.044 * s, 0.1, 0.11), [0.032, 0.014, 0.05], "#7a5a50")));
    },
  },
  "coveiro-mor": {
    app: A({ skin: "#a8b8a0", hair: "calvo", hair1: "#8a8a84", hair2: "#d0d0c8", beard: "long", shirt: "#8a8c84", pants: "#2a2c38" }), porte: 1.02,
    veste: (c) => {
      const N = "#343748", D = "#1c1d29", T = "#7d8d6c", K = "#4a3828", M = "#8a8a84";
      calca(c, { m: "#2a2c38" }), bota(c, { m: "#26201e", alta: true, boca: K, aneis: ["#120e0e", 3], fivela: M });
      vest(c, N, 1.0), frente(c, "#8a8c84", 0.034), lapela(c, D, T, 0.055), casaco(c, N, D, "#c8a04a", 4), golaAlta(c, D, T, 0.034), mangaLonga(c, N, T, 0.082, D);
      saiote(c, N, T, 0.66, 0.15, 2, 0.15), saiote(c, D, T, 0.64, 0.148, 1, 0.1, [[-0.24, 0.24]]);
      cinto(c, K, M, 0.156, null), chaves(c, M), corrente(c.trim, [P("hips", 0.06, 0.03, 0.15), P("hips", 0.14, -0.06, 0.13), P("hips", 0.17, 0.03, 0.06)], 0.0125, M), correia(c, K, 0.02);
      manto(c, D, T, 1.12, M), pelo(c.collar, "chest2", [0, 0.09, -0.02], 0.2, 0.15, 13, 0.1, 0.03, D, N, 0.9);
      lenco(c, "#6a3a3a", "#472426", 0.17), luva(c, { m: D, e: T, mao: "#8a9a84", curta: true });
      capa(c, "#262835", D, 0.8, { ragged: true, hem: 0.03, flare: 0.35 });
      c.hat.push(cone(H(0, 0.2, -0.014), H(0.008, 0.36, -0.03), 0.122, 0.132, D, 0.006, { sz: 1.06 }), cone(H(0.008, 0.36, -0.03), H(0.03, 0.47, -0.05), 0.132, 0.126, D, 0.012, { sz: 1.06 }), carve(ell(H(0.13, 0.42, 0.06), [0.05, 0.045, 0.05], D), 0.014)), aba(c, D, 0.21, 0.016, 0.212, 1.05), c.hat.push(ring(H(0, 0.232, -0.014), 0.124, 0.022, "#5e2a2c", 0.003, { sz: 1.07 }), ell(H(0.1, 0.235, 0.095), [0.022, 0.026, 0.012], M, 0.002));
      for (const [x, h] of [[-0.05, 0.05], [-0.015, 0.07], [0.02, 0.045]] as const) c.hat.push(cone(H(x + 0.06, 0.222, 0.145), H(x + 0.06, 0.222 + h, 0.146), 0.0135, 0.012, "#efe6cc", 0.002), cone(H(x + 0.06, 0.222 + h, 0.146), H(x + 0.06, 0.262 + h, 0.146), 0.009, 0.001, "#c8ff7a", 0.001));
      olhos(c, "#d0ff7a", 0.015);
      // corvo pousado no ombro
      const q = (x: number, y: number, z: number): V3 => P("chest2", 0.2 + x, 0.17 + y, z);
      c.collar.push(ell(q(0, 0.05, 0), [0.042, 0.05, 0.075], "#17171f", 0.01), ell(q(0, 0.115, 0.05), [0.034, 0.034, 0.038], "#17171f", 0.012), cone(q(0, 0.11, 0.08), q(0, 0.1, 0.135), 0.014, 0.003, "#4a4a50", 0.002), cone(q(0, 0.04, -0.05), q(0, 0.0, -0.15), 0.03, 0.014, "#101018", 0.01), ...PAR.map((s) => ell(q(0.022 * s, 0.122, 0.068), [0.007, 0.007, 0.007], "#ffd84a", 0)), ...PAR.map((s) => cone(q(0.036 * s, 0.06, 0.02), q(0.034 * s, 0.02, -0.09), 0.022, 0.008, "#26263a", 0.006)));
    },
  },
  // ------------------------------------------------------------ O Conde sem Terra: armadura negra lascada, elmo de asa quebrada, brasão rasgado
  conde: {
    app: A({ skin: "#d8b89a", shirt: "#3a4054", pants: "#2e3244" }), porte: 1.2, cabeca: 1.12,
    veste: (c) => {
      const M = "#59637a", D = "#2f3548", L = "#93a0b6", R = "#a8303a", RD = "#641c26", O = "#d8a24a";
      markShiny(0.85, M, L), markShiny(0.5, D);
      calca(c, { m: "#2e3244", coxa: M, canela: M, joelho: L, e: O, bico: L }), escarcela(c, [M, D, M], 3), bota(c, { m: M, peito: L, e: O, bico: 0.045, ponta: L });
      placa(c, M, D, L, "quina"), golaAlta(c, M, O, 0.05), manga(c, D, D);
      peito(c, 0, 0.03, [0.052, 0.062, 0.01], RD, 0.012, "chest2"), peito(c, 0, 0.035, [0.03, 0.036, 0.009], O, 0.02, "chest2");
      saiote(c, D, O, 0.24, 0.154, 6, 0.09), saiote(c, R, O, 0.52, 0.154, 1, 0.09, [[-0.42, 0.42]]), saiote(c, RD, O, 0.5, 0.154, 1, 0.09, [[2.6, 3.7]]);
      cinto(c, "#1a1c26", O, 0.162, null), correnteNo(c, [["chest2", -0.13, 0.05], ["chest", -0.02, 0.0], ["chest2", 0.13, 0.05]], 0.0115, O);
      laminas(c, [M, D, M, D], 1.2, O, 0.044), bicos(c, L, [[[0.03, 0.06, 0.03], [0.09, 0.2, 0.05], 0.028], [[0.05, 0.05, -0.03], [0.14, 0.16, -0.07], 0.024]]);
      luva(c, { m: M, e: O, boca: 0.084, mao: D, dorso: L, aneis: [D, 2], bico: L });
      capa(c, R, O, 0.98, { ragged: true, hem: 0.05, flare: 0.5 });
      elmo(c, M, "fenda"), aro(c, O, 0.17, 0.0125, 0.137), c.hat.push(paint(ell(H(0, 0.126, 0.1), [0.09, 0.02, 0.09], "#08060a")), cone(H(0, 0.27, 0.115), H(0, 0.03, 0.155), 0.014, 0.02, L, 0.008));
      for (let i = 0; i < 4; i++) for (const s of PAR) c.hat.push(paint(ell(H(s * (0.03 + i * 0.0), 0.075 - i * 0.017, 0.15), [0.009, 0.0045, 0.05], "#08060a")));
      for (const s of PAR) c.hat.push(ell(H(0.04 * s, 0.126, 0.118), [0.017, 0.0075, 0.008], "#ff6a3a", 0));
      // asas do elmo: a direita inteira, a esquerda partida
      for (const [s, n] of [[-1, 5], [1, 2]] as const) for (let i = 0; i < n; i++) c.hat.push(cone(H(s * 0.125, 0.16 + i * 0.022, -0.01 - i * 0.008), H(s * (0.2 + i * 0.012), 0.24 + i * 0.062, -0.07 - i * 0.03), 0.026 - i * 0.002, 0.006, i % 2 ? L : AL, 0.006, { sz: 0.45 }));
      crina(c, [R, RD, R], 0.11, 0.026, -0.4, 2.3, 11);
    },
  },
  // ------------------------------------------------------------ Khaled: turbante com pluma, colete azul, ombreira de sol, calça larga, sapato de bico
  khaled: {
    app: A({ skin: "#a86c44", hair1: "#1c1210", hair2: "#3a2620", beard: "short", shirt: "pele", pants: "#e8dcc0" }), porte: 1.1,
    veste: (c) => {
      const T = "#1f7480", TD = "#124a54", W = "#f0e6cc", WD = "#cbbb94", R = "#c8362e", M = "#e0b24a", MD = "#9a7028";
      calca(c, { m: W, larga: true, aneis: [WD, 1] }), bota(c, { m: R, bico: 0.075, e: M, boca: M, ponta: M });
      c.leg.push(cone(P("thighL2", 0, 0.02), P("shinL2", 0, 0.05), 0.112, 0.094, W, 0.03), paint(ell(P("shinL2", 0, 0.045), [0.2, 0.012, 0.2], M)));
      vest(c, T, 0.98), c.torso.push(paint(cone(P("chest2", 0, 0.14, 0.14), P("hips", 0, 0.05, 0.14), 0.075, 0.085, c.a.skin, 0)));
      for (const s of PAR) { c.torso.push(paint(cone(P("chest2", 0.088 * s, 0.14, 0.13), P("spine", 0.1 * s, -0.04, 0.13), 0.0125, 0.0125, M, 0))); for (let i = 0; i < 4; i++) peito(c, (0.118 + i * 0.002) * s, 0.08 - i * 0.06, [0.0115, 0.0115, 0.007], M, 0.003); }
      correnteNo(c, [["chest2", -0.09, 0.09], ["chest2", 0, 0.03], ["chest2", 0.09, 0.09]], 0.014, M), correnteNo(c, [["chest2", -0.075, 0.085], ["chest", 0, 0.055], ["chest2", 0.075, 0.085]], 0.0105, M), peito(c, 0, 0.03, [0.028, 0.034, 0.011], M, 0.012), peito(c, 0, 0.03, [0.017, 0.021, 0.009], "#2ac0b0", 0.02);
      // faixa vermelha enrolada e a ponta caindo
      c.torso.push(ell(P("hips", 0, 0.07), [0.164, 0.062, 0.134], R, 0.012)); for (const y of [0.04, 0.07, 0.1]) c.torso.push(paint(ell(P("hips", 0, y), [0.3, 0.005, 0.3], shade(R, 0.7))));
      saiote(c, R, M, 0.42, 0.158, 1, 0.08, [[0.35, 0.95]]), saiote(c, T, M, 0.36, 0.156, 1, 0.12, [[1.1, 5.2]]), c.trim.push(ell(P("hips", 0.075, 0.07, 0.135), [0.036, 0.034, 0.018], M, 0.004), ell(P("hips", 0.075, 0.07, 0.15), [0.018, 0.017, 0.01], "#2ac0b0", 0));
      c.pad.push(ell(P("padL", 0.012, -0.002, 0), [0.108, 0.08, 0.11], M, 0.01), ell(P("padL", 0.04, -0.055, 0), [0.096, 0.044, 0.1], MD, 0.003), carve(ell(P("padL", 0.036, -0.11, 0), [0.088, 0.06, 0.094], M), 0.005)), bicos(c, M, [0, 1, 2, 3, 4].map((i) => { const a = -0.9 + i * 0.45; return [[0.03, 0.05, a * 0.075], [0.09 + cos(a) * 0.03, 0.15, a * 0.13], 0.021] as [V3, V3, number]; })), rebites(c, "#2ac0b0", 0.02, 0.05, 0.05, 0.013);
      luva(c, { m: M, e: MD, boca: 0.074, aneis: [MD, 3], placa: T });
      capa(c, TD, M, 0.86, { hem: 0.06, flare: 0.5 });
      for (let i = 0; i < 4; i++) c.hat.push(ring(H(i % 2 ? 0.014 : -0.014, 0.2 + i * 0.042, -0.016), [0.1, 0.102, 0.078, 0.046][i], [0.05, 0.05, 0.05, 0.042][i], i % 2 ? WD : W, 0.008, { sz: 1.08 })); c.hat.push(ell(H(0, 0.34, -0.016), [0.05, 0.034, 0.054], R, 0.01), ell(H(0, 0.232, 0.146), [0.03, 0.036, 0.016], M, 0.004), ell(H(0, 0.232, 0.16), [0.017, 0.022, 0.01], "#2ac0b0", 0));
      pena(c.hat, H(0, 0.25, 0.15), H(0.012, 0.5, 0.06), 0.034, T, "#2ac0b0"), pena(c.hat, H(0.012, 0.25, 0.146), H(0.07, 0.42, 0.06), 0.024, W, M), c.hat.push(cone(H(0.05, 0.17, -0.14), H(0.11, -0.04, -0.21), 0.032, 0.05, W, 0.01, { sz: 0.4 }));
      for (const s of PAR) c.hat.push(...ring3(H(0.112 * s, 0.062, 0.0), 0.018, 0.005, M));
    },
  },
  // ------------------------------------------------------------ Capitã Ferrugem: casaca azul, cabelo de fogo, chapéu de pluma, bombas no cinto
  ferrugem: {
    app: A({ female: true, skin: "#e8b48e", hair: "medio", hair1: "#c0381c", hair2: "#ff8a4a", shirt: "#f0e8d8", pants: "#3a3440" }), porte: 1.08,
    veste: (c) => {
      const N = "#27507c", D = "#183250", W = "#f4ecdc", K = "#5a3420", KD = "#33200f";
      calca(c, { m: "#3a3440", tiras: undefined }), bota(c, { m: K, alta: true, boca: "#8a5636", aneis: [KD, 2], fivela: G, ponta: KD });
      vest(c, N, 1.02), frente(c, W, 0.048), lapela(c, D, G, 0.066), alamares(c, G, 4, 0.1), mangaLonga(c, N, G, 0.076, D);
      for (let i = 0; i < 4; i++) peito(c, 0, 0.09 - i * 0.034, [0.032 - i * 0.004, 0.022, 0.016], i % 2 ? "#ddd2bc" : W, 0.006, "chest2", 0.006);
      saiote(c, N, G, 0.5, 0.15, 3, 0.15, [[0.62, 3.0], [3.28, 5.66]]), cinto(c, KD, G, 0.156, null), correia(c, K, 0.024), correia(c, KD, 0.014, -1);
      for (const t of [-0.9, 0.55, 1.15]) { const s = sin(t), k = cos(t), q = (y: number): V3 => P("hips", s * 0.18, y, k * 0.155); c.trim.push(ell(q(-0.03), [0.036, 0.036, 0.036], "#2a2830", 0.002), cone(q(0.0), q(0.02), 0.013, 0.013, G, 0.002), cone(q(0.02), P("hips", s * 0.2, 0.045, k * 0.17), 0.004, 0.003, "#e8d8a8", 0.001)); }
      dragona(c, G, GD), luva(c, { m: K, e: G, boca: 0.08, mao: KD, aneis: [KD, 1] }), lenco(c, "#c8302a", "#8a1e1c", 0);
      capa(c, D, G, 0.7, { ragged: true, hem: 0.04, flare: 0.4 });
      c.hideHair = true, c.fringe = true, tricornio(c, "#22222e", "#c8302a", G);
      for (const s of PAR) { cadeia(c.hair, [[H(0.095 * s, 0.17, -0.02), 0.04], [H(0.12 * s, 0.05, -0.02), 0.042], [H(0.13 * s, -0.06, 0.02), 0.034], [H(0.12 * s, -0.15, 0.05), 0.01]], ["#c0381c", "#da5a30"], 0.02), cadeia(c.hair, [[H(0.05 * s, 0.17, -0.09), 0.05], [H(0.07 * s, 0.02, -0.12), 0.052], [H(0.08 * s, -0.12, -0.12), 0.036], [H(0.06 * s, -0.22, -0.11), 0.01]], ["#a83018", "#c0381c"], 0.02); }
      pena(c.hat, H(-0.1, 0.27, 0.06), H(-0.2, 0.48, -0.12), 0.05, "#e84a3a", "#ff8a6a"), pena(c.hat, H(-0.09, 0.26, 0.07), H(-0.24, 0.38, -0.08), 0.036, "#c8302a", "#e84a3a"), c.hat.push(ell(H(-0.08, 0.27, 0.095), [0.026, 0.026, 0.016], G, 0.003));
      for (const s of PAR) c.hat.push(...ring3(H(0.108 * s, 0.056, 0.0), 0.02, 0.005, G));
    },
  },
  // ------------------------------------------------------------ Capitão Afogado: barba de tentáculo, casaca podre, craca e alga por cima do ouro
  "capitao-afogado": {
    app: A({ skin: "#74b4aa", shirt: "#a8c8b8", pants: "#1e3a40" }), porte: 1.18, cabeca: 1.22,
    veste: (c) => {
      const V = "#2c625e", D = "#173a38", O = "#c8a04a", OD = "#8a6a28", AL2 = "#3f8a52", CR = "#c8c8b0", TE = "#4a94a0", TD = "#357684";
      calca(c, { m: "#1e3a40", tiras: AL2 }), bota(c, { m: "#22302e", alta: true, boca: "#3a5048", aneis: [D, 2], fivela: O });
      vest(c, V, 1.05), frente(c, "#a8c8b8", 0.05), lapela(c, D, O, 0.07), mangaLonga(c, V, O, 0.084, D), casaco(c, V, D, O, 3);
      saiote(c, V, O, 0.54, 0.156, 3, 0.16, [[0.5, 3.0], [3.28, 5.78]]), cinto(c, D, O, 0.164, null), correia(c, "#3a2e22", 0.028), corrente(c.trim, [P("hips", -0.1, 0.03, 0.15), P("hips", 0.0, -0.09, 0.18), P("hips", 0.12, 0.03, 0.14)], 0.016, "#5a6a70");
      // alga pendurada e craca grudada
      for (const [b, x, y, l] of [["chest2", 0.13, 0.05, 0.2], ["chest2", -0.15, 0.06, 0.26], ["spine2", 0.1, 0.0, 0.22], ["hips", -0.09, 0.04, 0.24], ["hips", 0.15, 0.04, 0.18]] as const) { const e = b === "hips" ? P("hips", x, y, 0.15) : onTorso(c, b, x, y, 1, 0.012); cadeia(c.trim, [[e, 0.013], [[e[0] + 0.012, e[1] - l * 0.4, e[2] + 0.014], 0.02], [[e[0] - 0.008, e[1] - l * 0.75, e[2] + 0.016], 0.015], [[e[0] + 0.01, e[1] - l, e[2] + 0.01], 0.004]], [AL2, "#57a866"], 0.004); }
      const craca = (o: Prim[], p: V3, r: number) => o.push(cone([p[0], p[1] - r * 0.4, p[2]], [p[0], p[1] + r * 0.6, p[2] + r * 0.5], r, r * 0.55, CR, 0.003), ell([p[0], p[1] + r * 0.62, p[2] + r * 0.55], [r * 0.36, r * 0.3, r * 0.36], "#26383a", 0));
      for (const [b, x, y, r] of [["chest", -0.12, 0.03, 0.026], ["chest", -0.085, 0.07, 0.018], ["spine2", 0.13, 0.03, 0.024], ["chest2", 0.17, -0.02, 0.02]] as const) craca(c.trim, onTorso(c, b, x, y, 1, 0.006), r);
      dragona(c, O, OD), craca(c.pad, P("padL", 0.03, 0.06, 0.05), 0.026), craca(c.pad, P("padL", 0.06, 0.05, 0.0), 0.02);
      luva(c, { m: D, e: O, boca: 0.08, mao: "#5a9a92" });
      capa(c, D, AL2, 0.88, { ragged: true, hem: 0.03, flare: 0.45 });
      // tentáculos no lugar da barba, com ventosa clara
      for (let i = -3; i <= 3; i++) { const x = i * 0.024, l = 0.24 - abs(i) * 0.03 + (i % 2 ? 0.03 : 0), g = i % 2 ? TE : TD, w = sin(i * 2.1) * 0.03; cadeia(c.head, [[H(x, 0.052, 0.088), 0.027], [H(x * 1.5, 0.0, 0.122 - abs(i) * 0.012), 0.026], [H(x * 1.9 + w * 0.5, -l * 0.45, 0.13 - abs(i) * 0.014), 0.021], [H(x * 2.1 + w, -l * 0.8, 0.118 - abs(i) * 0.01), 0.013], [H(x * 2.2 + w * 1.9, -l, 0.142 - abs(i) * 0.01), 0.004]], g, 0.008); for (let k = 0; k < 3; k++) c.head.push(ell(H(x * (1.5 + k * 0.2) + w * k * 0.28, -0.015 - k * l * 0.22, 0.148 - abs(i) * 0.013 - k * 0.002), [0.008, 0.008, 0.006], "#a8dcd8", 0)); }
      c.head.push(paint(ell(H(0.07, 0.17, 0.08), [0.02, 0.018, 0.05], "#8accc0")), paint(ell(H(-0.08, 0.09, 0.07), [0.018, 0.022, 0.05], "#8accc0")));
      tricornio(c, "#1e2e36", "#122026", O, 1.06), craca(c.hat, H(0.1, 0.3, 0.05), 0.026), craca(c.hat, H(0.135, 0.28, 0.0), 0.018), craca(c.hat, H(-0.12, 0.29, -0.03), 0.022);
      c.hat.push(cone(H(0, 0.345, 0.17), H(0, 0.26, 0.2), 0.0095, 0.0095, O, 0.002), cone(H(-0.03, 0.33, 0.176), H(0.03, 0.33, 0.176), 0.008, 0.008, O, 0.002)); for (const s of PAR) c.hat.push(cone(H(0, 0.26, 0.2), H(0.034 * s, 0.276, 0.196), 0.0095, 0.008, O, 0.003), cone(H(0.034 * s, 0.276, 0.196), H(0.046 * s, 0.3, 0.19), 0.008, 0.002, O, 0.002));
      for (const s of PAR) cadeia(c.hat, [[H(0.115 * s, 0.2, -0.05), 0.02], [H(0.135 * s, 0.1, -0.06), 0.024], [H(0.12 * s, 0.0, -0.05), 0.016], [H(0.13 * s, -0.07, -0.05), 0.004]], [AL2, "#57a866"], 0.006);
      olhos(c, "#d8fff4", 0.017);
    },
  },
  // ------------------------------------------------------------ O Rei Queimado: manto de carvão rachado em brasa, coroa que ainda arde
  "queimado-rei": {
    app: A({ skin: "#3e2824", shirt: "#3a2220", pants: "#2a1816" }), rosto: false, porte: 1.16, cabeca: 1.22,
    veste: (c) => {
      const M = "#46281f", D = "#241312", B = "#ff7a1a", BC = "#ffd04a", CA = "#1c1012";
      calca(c, { m: "#2a1816" }), bota(c, { m: CA, e: B });
      vest(c, M, 1.06), mangaLonga(c, M, B, 0.1, D), saiote(c, M, B, 0.74, 0.156, 2, 0.2), saiote(c, D, B, 0.72, 0.154, 1, 0.12, [[-0.3, 0.3]]);
      // rachaduras acesas: riscos que se ramificam no peito e na saia
      const risco = (b: string, l: [number, number][]) => { for (let i = 0; i + 1 < l.length; i++) c.trim.push(cone(onTorso(c, b, l[i][0], l[i][1], 1, 0.0), onTorso(c, b, l[i + 1][0], l[i + 1][1], 1, 0.0), 0.0075, 0.005, i % 2 ? BC : B, 0.002)); };
      risco("chest", [[-0.13, 0.08], [-0.08, 0.04], [-0.09, -0.01], [-0.04, -0.05]]), risco("chest", [[-0.08, 0.04], [-0.02, 0.05]]), risco("chest", [[0.14, 0.05], [0.1, 0.0], [0.05, 0.01], [0.03, -0.05]]), risco("spine2", [[0.1, 0.03], [0.06, -0.02], [0.08, -0.06]]);
      cinto(c, CA, B, 0.164, null), peito(c, 0, 0.0, [0.05, 0.056, 0.02], CA, 0.004), peito(c, 0, 0.0, [0.032, 0.038, 0.018], BC, 0.014);
      c.pad.push(ell(P("padL", 0.012, 0, 0), [0.122, 0.082, 0.124], CA, 0.012), ell(P("padL", 0.044, -0.056, 0), [0.112, 0.05, 0.114], M, 0.003), paint(ell(P("padL", 0.03, -0.03, 0), [0.18, 0.0095, 0.18], B))), bicos(c, CA, [[[0.0, 0.05, 0.05], [0.05, 0.2, 0.08], 0.038], [[0.03, 0.06, 0.0], [0.13, 0.25, -0.01], 0.042], [[0.0, 0.05, -0.05], [0.07, 0.18, -0.09], 0.036]]), bicos(c, B, [[[0.04, 0.1, 0.025], [0.09, 0.2, 0.035], 0.017], [[0.06, 0.08, -0.03], [0.11, 0.17, -0.045], 0.015]]);
      luva(c, { m: D, e: B, mao: "#3e2824", curta: true });
      capa(c, D, B, 1.02, { ragged: true, hem: 0.05, flare: 0.55 });
      c.collar.push(cone(P("chest2", 0.1, 0.09, -0.1), P("chest2", 0.24, 0.3, -0.16), 0.07, 0.014, M, 0.02, { sz: 0.6 }), cone(P("chest2", -0.1, 0.09, -0.1), P("chest2", -0.24, 0.3, -0.16), 0.07, 0.014, M, 0.02, { sz: 0.6 }), cone(P("chest2", 0, 0.1, -0.13), P("chest2", 0, 0.34, -0.2), 0.08, 0.016, M, 0.02, { sz: 0.6 }));
      cranio(c, "#4a322c", BC), c.head.push(paint(cone(H(0.05, 0.24, 0.08), H(0.07, 0.17, 0.09), 0.006, 0.004, B, 0)), paint(cone(H(0.07, 0.17, 0.09), H(0.055, 0.1, 0.09), 0.004, 0.005, B, 0)), paint(cone(H(-0.03, 0.25, 0.09), H(-0.06, 0.2, 0.09), 0.006, 0.003, B, 0))), pesc(c, "#3e2824");
      c.hat.push(ring(H(0, 0.222, -0.012), 0.12, 0.021, CA, 0.004, { sz: 1.08 }), ring(H(0, 0.222, -0.012), 0.134, 0.0085, B, 0.002, { sz: 1.08 }));
      for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI, s = sin(a), k = cos(a), l = 0.13 + (i % 3) * 0.045; c.hat.push(cone(H(s * 0.115, 0.23, -0.012 + k * 0.122), H(s * 0.14 + 0.012, 0.23 + l, -0.03 + k * 0.14), 0.032, 0.003, B, 0.01), cone(H(s * 0.105, 0.23, -0.012 + k * 0.112), H(s * 0.12 + 0.01, 0.23 + l * 0.68, -0.024 + k * 0.12), 0.026, 0.004, BC, 0.004)); }
    },
  },
  // ------------------------------------------------------------ Porta-Estandarte: legionário de osso, pele de leão sobre o elmo, couraça com louros
  "porta-estandarte": {
    app: A({ skin: "#e2d3ac", shirt: "#7a2a34", pants: "#d8c8a0" }), rosto: false, porte: 1.08, cabeca: 1.22,
    veste: (c) => {
      const B = "#a8783a", BD = "#6a4820", BL = "#d8aa62", R = "#8a2a3a", RD = "#561824", O = "#e2d3ac", P1 = "#c8924e", P2 = "#8a5a2c";
      markShiny(0.7, B, BL), markShiny(0.4, BD);
      c.arm.length = 0, c.arm.push(cone(P("upperArmL", 0, -0.02), P("foreArmL", 0, 0.01), 0.038, 0.032, O, 0.02), ell(P("foreArmL", 0, 0, 0), [0.042, 0.04, 0.042], O, 0.014), cone(P("foreArmL", 0.01, 0, 0), P("handL", 0.012, 0.01), 0.026, 0.021, O, 0.006), cone(P("foreArmL", -0.012, 0, 0), P("handL", -0.012, 0.01), 0.024, 0.02, O, 0.006), ell(P("upperArmL", 0, -0.01), [0.06, 0.05, 0.06], R, 0.02));
      c.leg.length = 0, c.leg.push(cone(P("thighL", 0, 0.01), P("shinL", 0, 0.01), 0.05, 0.038, O, 0.02), ell(P("shinL", 0, 0.006, 0.01), [0.05, 0.046, 0.05], O, 0.014), cone(P("shinL", 0, 0), P("shinL2", 0, -0.08), 0.034, 0.028, O, 0.01), cone(P("shinL", 0, -0.03, 0.012), P("shinL2", 0, -0.07, 0.008), 0.056, 0.048, B, 0.004), ell(P("shinL", 0, 0.014, 0.04), [0.052, 0.054, 0.034], BL, 0.004)), bota(c, { m: "#5a3a24", aneis: ["#3a2414", 3], ponta: O });
      placa(c, B, BD, BL, "globo"), golaAlta(c, BD, BL, 0.0);
      const e = onTorso(c, "chest", 0, 0.02, 1, 0.012); for (const s of PAR) for (let i = 0; i < 5; i++) c.trim.push(ell([e[0] + s * (0.03 + i * 0.022), e[1] - 0.02 + i * i * 0.005, e[2] - i * 0.007], [0.017, 0.01, 0.007], G, 0.002)); c.trim.push(ell(e, [0.026, 0.026, 0.012], G, 0.003), ell([e[0], e[1], e[2] + 0.01], [0.014, 0.014, 0.008], R, 0));
      saiote(c, R, G, 0.24, 0.156, 11, 0.1), saiote(c, RD, G, 0.32, 0.15, 11, 0.08), cinto(c, "#4a2a1c", G, 0.162, null);
      laminas(c, [B, BD, B], 1.06, G, 0.044), luva(c, { m: B, e: G, mao: O, boca: 0.066 }), capa(c, R, G, 1.0, { ragged: true, hem: 0.05, flare: 0.45 });
      cranio(c, O, "#ff8a3a"), pesc(c, O);
      // cabeça e juba do leão por cima do crânio; as patas atadas no peito
      c.hat.push(ell(H(0, 0.235, -0.02), [0.142, 0.1, 0.152], P1, 0.02), ell(H(0, 0.262, 0.115), [0.075, 0.05, 0.075], P1, 0.03), ell(H(0, 0.268, 0.18), [0.032, 0.022, 0.02], "#2a1a14", 0.006), carve(box(H(0, 0.13, 0.08), [0.3, 0.072, 0.3], P1, 0.004), 0.008)); for (const s of PAR) c.hat.push(ell(H(0.105 * s, 0.33, -0.02), [0.034, 0.036, 0.02], P2, 0.008), ell(H(0.048 * s, 0.302, 0.105), [0.016, 0.012, 0.012], "#1a1210", 0), cone(H(0.044 * s, 0.226, 0.15), H(0.042 * s, 0.17, 0.158), 0.012, 0.002, "#fbf4e0", 0.002));
      pelo(c.hat, "head", [0, 0.22, -0.03], 0.13, 0.14, 15, 0.15, 0.036, P2, "#a87038", 0.8, 0.8, 5.5), golaPele(c, P2, "#a87038", 0.13, 15, 0.6);
      for (const s of PAR) cadeia(c.trim, [[onTorso(c, "chest2", 0.11 * s, 0.09, 1, 0.014), 0.034], [onTorso(c, "chest2", 0.06 * s, 0.03, 1, 0.02), 0.03], [onTorso(c, "chest", 0.018 * s, 0.075, 1, 0.024), 0.026]], P1, 0.01);
    },
  },
  // ------------------------------------------------------------ O Rei Ossudo: quatro braços, costelas abertas com luz dentro, coroa de osso
  "rei-ossudo": {
    app: A({ skin: "#dccda4", shirt: "#dccda4", pants: "#3a2848" }), rosto: false, porte: 1.14, cabeca: 1.3,
    veste: (c) => {
      const O = "#dccda4", OD = "#a8946a", R = "#4e3860", RD = "#2c1c38", L = "#c87aff";
      c.torso.length = 0;
      c.torso.push(cone(P("hips", 0, 0.03, -0.03), P("neck", 0, 0, -0.03), 0.046, 0.04, O, 0.01), ell(P("chest", 0, 0.0, 0.0), [0.085, 0.09, 0.075], L, 0.004), cone(P("neck", 0, -0.02, -0.02), P("neck2", 0, 0.03, 0), 0.038, 0.036, O, 0.01));
      for (let i = 0; i < 5; i++) c.torso.push(ring(P("chest", 0, 0.115 - i * 0.055, 0.0), [0.15, 0.172, 0.172, 0.156, 0.13][i], 0.0165, i % 2 ? O : "#cdbd92", 0.004, { sz: 0.76 }));
      c.torso.push(box(P("chest", 0, 0.02, 0.122), [0.02, 0.1, 0.012], O, 0.01, [0.06, 0, 0], 0.006)); for (const s of PAR) c.torso.push(cone(P("chest2", 0.02 * s, 0.06, 0.09), P("chest2", 0.2 * s, 0.085, 0.0), 0.022, 0.02, O, 0.008), ell(P("chest2", 0.12 * s, 0.03, -0.1), [0.07, 0.08, 0.02], O, 0.01));
      c.arm.length = 0, c.arm.push(ell(P("upperArmL", 0, 0), [0.052, 0.05, 0.052], O, 0.02), cone(P("upperArmL", 0, 0), P("foreArmL", 0, 0.01), 0.034, 0.03, O, 0.014), ell(P("foreArmL", 0, 0), [0.042, 0.038, 0.042], O, 0.014), cone(P("foreArmL", 0.012, 0), P("handL", 0.013, 0.01), 0.024, 0.02, O, 0.004), cone(P("foreArmL", -0.013, 0), P("handL", -0.012, 0.01), 0.022, 0.019, O, 0.004), ring(P("handL", 0, 0.03), 0.034, 0.011, L, 0.002));
      calca(c, { m: RD }), bota(c, { m: RD, e: L });
      saiote(c, R, L, 0.68, 0.15, 2, 0.22), saiote(c, RD, L, 0.66, 0.148, 1, 0.14, [[-0.34, 0.34]]), cinto(c, RD, L, 0.158, null);
      for (const s of [-0.75, 0.75, 2.2, -2.2]) { const q = P("hips", sin(s) * 0.175, 0.01, cos(s) * 0.15); c.trim.push(ell(q, [0.036, 0.038, 0.034], O, 0.004), ell([q[0], q[1] - 0.03, q[2] + 0.006], [0.02, 0.018, 0.02], O, 0.006), ...PAR.map((k) => ell([q[0] + k * 0.014 * cos(s), q[1] + 0.002, q[2] + 0.026 * Math.sign(cos(s))], [0.0095, 0.0105, 0.012], "#241430", 0))); }
      c.pad.push(ell(P("padL", 0.012, 0.016, 0), [0.092, 0.078, 0.094], O, 0.01), carve(ell(P("padL", 0.03, -0.066, 0), [0.08, 0.05, 0.086], O), 0.006), ...PAR.map((k) => paint(ell(P("padL", 0.075, 0.022, k * 0.036), [0.036, 0.024, 0.022], "#241430"))), ell(P("padL", 0.09, 0.022, 0.036), [0.011, 0.011, 0.01], L, 0), ell(P("padL", 0.09, 0.022, -0.036), [0.011, 0.011, 0.01], L, 0)), bicos(c, OD, [[[0, 0.07, 0.05], [0.03, 0.2, 0.08], 0.024], [[0.02, 0.08, 0], [0.06, 0.24, 0], 0.026], [[0, 0.07, -0.05], [0.03, 0.2, -0.09], 0.024]]);
      espinhaco(c, OD, [[[0, 0.06, -0.13], [0, 0.17, -0.25], 0.03], [[0, -0.03, -0.13], [0, 0.05, -0.27], 0.03], [[0, -0.12, -0.12], [0, -0.06, -0.25], 0.026]]);
      capa(c, RD, L, 1.0, { ragged: true, hem: 0.04, flare: 0.5 });
      cranio(c, O, "#e0a8ff"), c.hat.push(ring(H(0, 0.215, -0.01), 0.116, 0.018, OD, 0.006, { sz: 1.08 }), ell(H(0, 0.226, 0.118), [0.026, 0.034, 0.018], L, 0.002)); for (let i = 0; i < 9; i++) { const a = ((i / 8) * 2 - 1) * 2.5; c.hat.push(cone(H(sin(a) * 0.112, 0.215, cos(a) * 0.12 - 0.01), H(sin(a) * 0.19, 0.42 - abs(a) * 0.045, cos(a) * 0.17 - 0.04), 0.028, 0.004, i % 2 ? O : OD, 0.01)); }
      for (const s of PAR) cadeia(c.hat, [[H(0.1 * s, 0.13, -0.02), 0.034], [H(0.2 * s, 0.1, 0.0), 0.028], [H(0.25 * s, 0.16, 0.06), 0.018], [H(0.235 * s, 0.24, 0.1), 0.004]], OD, 0.01);
    },
  },
  // ------------------------------------------------------------ O Centurião: crista roxa atravessada, lorica de lâminas, medalhas de trezentos anos
  centuriao: {
    app: A({ skin: "#b89ac8", hair: "short", hair1: "#4a3a5a", hair2: "#8a78a0", shirt: "#7a2438", pants: "#5a2e2a" }), porte: 1.2,
    veste: (c) => {
      const M = "#a8b2c2", D = "#5e687a", L = "#e2e9f2", R = "#8a2440", RD = "#541428", V = "#6a38a8", VD = "#40206c", K = "#4a2a20";
      calca(c, { m: "#5a2e2a" }), c.leg.push(cone(P("shinL", 0, -0.03, 0.006), P("shinL2", 0, -0.075, 0.002), 0.08, 0.062, M, 0.004), ell(P("shinL", 0, 0.016, 0.03), [0.076, 0.066, 0.062], L, 0.004), paint(ell(P("shinL", 0, -0.05), [0.2, 0.01, 0.2], G))), bota(c, { m: K, aneis: ["#2c1812", 4], ponta: "#b89ac8" });
      vest(c, R, 1.03); for (let i = 0; i < 6; i++) c.torso.push(ell(P("spine", 0, 0.262 - i * 0.05, 0.008), [0.212 - i * 0.012, 0.031, 0.156 - i * 0.006], i % 2 ? D : M, 0.003)); c.torso.push(ell(P("chest2", 0, 0.036, 0), [0.232, 0.08, 0.154], M, 0.008), paint(ell(P("chest2", 0, -0.02, 0), [0.32, 0.009, 0.32], G))), golaAlta(c, D, G, 0.0);
      // arreio com discos de bronze
      correia(c, K, 0.018), correia(c, K, 0.018, -1); for (const [x, y, g] of [[0, 0.06, "#c87aff"], [-0.085, 0.045, G], [0.085, 0.045, G], [-0.06, -0.03, G], [0.06, -0.03, G]] as const) peito(c, x, y, [0.03, 0.03, 0.011], G, 0.022), peito(c, x, y, [0.017, 0.017, 0.008], g === G ? GD : g, 0.031);
      saiote(c, RD, G, 0.36, 0.158, 12, 0.11), saiote(c, R, G, 0.26, 0.162, 12, 0.12), cinto(c, K, G, 0.168, null);
      laminas(c, [M, D, M, D], 1.18, G, 0.04), rebites(c, G, 0.04, 0.02, 0.07, 0.014), manga(c, R, G, 1.05), luva(c, { m: M, e: G, boca: 0.078, mao: K, aneis: [D, 2] });
      capa(c, V, G, 1.0, { hem: 0.07, flare: 0.5, emblem: G });
      c.hat.push(ell(H(0, 0.19, -0.012), [0.134, 0.128, 0.15], M, 0.016), carve(box(H(0, 0.09, 0.1), [0.09, 0.08, 0.12], M, 0.03), 0.01), ell(H(0, 0.06, -0.1), [0.13, 0.03, 0.09], M, 0.012), box(H(0, 0.196, 0.125), [0.108, 0.013, 0.036], G, 0.008, [0.2, 0, 0], 0.004)); for (const s of PAR) c.hat.push(box(H(0.108 * s, 0.075, 0.035), [0.011, 0.062, 0.05], L, 0.016, [0, 0.25 * s, 0.05 * s], 0.006), ell(H(0.12 * s, 0.14, 0.02), [0.012, 0.022, 0.022], G, 0.003));
      for (let i = 0; i < 13; i++) { const a = -1.45 + (i / 12) * 2.9, s = sin(a), k = cos(a); c.hat.push(cone(H(s * 0.12, 0.19 + k * 0.13, -0.012), H(s * 0.24, 0.19 + k * 0.27, -0.02), 0.024, 0.032, i % 2 ? V : VD, 0.004, { sz: 0.8 })); } c.hat.push(...ring3(H(0, 0.19, -0.012), 0.138, 0.0135, G));
      olhos(c, "#f0a8ff", 0.0155);
    },
  },
  // ------------------------------------------------------------ Morvan: máscara branca chorando roxo, capuz de pontas, runas acesas na barra
  morvan: {
    app: A({ skin: "#c8c0d8", shirt: "#2e1c4c", pants: "#120a22" }), rosto: false, porte: 1.08, cabeca: 1.26, flutua: true, maos: "spread",
    veste: (c) => {
      const C = "#33205a", K = "#150c28", V = "#d866ff", VD = "#7a3cc0", W = "#e2e6f0";
      calca(c, { m: K }), bota(c, { m: K, bico: 0.05 });
      vest(c, C, 1.04), frente(c, K, 0.05), lapela(c, K, V, 0.058), mangaLonga(c, C, V, 0.112, K);
      saiote(c, C, V, 0.78, 0.154, 2, 0.17), saiote(c, K, V, 0.76, 0.152, 1, 0.1, [[-0.26, 0.26]]), saiote(c, VD, V, 0.5, 0.158, 1, 0.13, [[0.5, 1.0], [-1.0, -0.5]]);
      cinto(c, K, V, 0.162, null), corrente(c.trim, [P("hips", -0.12, 0.04, 0.14), P("hips", 0, -0.05, 0.175), P("hips", 0.12, 0.04, 0.14)], 0.0125, W);
      peito(c, 0, 0.02, [0.048, 0.055, 0.014], W, 0.006), peito(c, 0, 0.02, [0.034, 0.04, 0.013], V, 0.014), peito(c, 0, 0.02, [0.009, 0.034, 0.01], K, 0.026);
      for (const [x, y] of [[-0.1, 0.06], [0.1, 0.06], [-0.12, -0.01], [0.12, -0.01]]) { const e = onTorso(c, "chest", x, y, 1, 0.003); c.trim.push(cone([e[0] - 0.012, e[1] - 0.016, e[2]], [e[0] + 0.012, e[1] + 0.016, e[2]], 0.0042, 0.0042, V, 0), cone([e[0] + 0.012, e[1] - 0.006, e[2]], [e[0] - 0.006, e[1] + 0.02, e[2]], 0.0036, 0.0036, V, 0)); }
      c.pad.push(cone(P("padL", -0.04, 0.02, 0), P("padL", 0.2, 0.13, -0.03), 0.098, 0.008, C, 0.02), ell(P("padL", 0.01, -0.02, 0), [0.108, 0.066, 0.112], C, 0.03), paint(cone(P("padL", 0.02, 0.08, 0.02), P("padL", 0.21, 0.14, -0.03), 0.018, 0.006, V, 0)), paint(ell(P("padL", 0.02, -0.058, 0), [0.17, 0.011, 0.17], V)));
      espinhaco(c, C, [[[0.1, 0.1, -0.09], [0.27, 0.36, -0.2], 0.075], [[-0.1, 0.1, -0.09], [-0.27, 0.36, -0.2], 0.075]]), luva(c, { m: K, e: V, mao: W, curta: true }), capa(c, "#22143e", V, 1.06, { ragged: true, stars: "#a870ff", hem: 0.05, flare: 0.55 });
      c.head.length = 0, c.head.push(ell(H(0, 0.13, 0.02), [0.096, 0.122, 0.094], W, 0.01), cone(H(0, 0.14, 0.1), H(0, 0.09, 0.122), 0.01, 0.014, W, 0.014)); for (const s of PAR) c.head.push(paint(cone(H(0.018 * s, 0.132, 0.12), H(0.074 * s, 0.158, 0.09), 0.012, 0.0155, "#0c0616", 0)), ell(H(0.045 * s, 0.146, 0.1), [0.0125, 0.0095, 0.008], V, 0), paint(cone(H(0.046 * s, 0.122, 0.11), H(0.05 * s, 0.03, 0.09), 0.0065, 0.003, V, 0)), paint(cone(H(0.02 * s, 0.19, 0.11), H(0.07 * s, 0.2, 0.08), 0.004, 0.003, "#8a8098", 0))); c.head.push(paint(cone(H(-0.026, 0.066, 0.11), H(0.026, 0.066, 0.11), 0.0045, 0.0045, "#0c0616", 0)), paint(ell(H(0, 0.216, 0.1), [0.016, 0.026, 0.05], V)));
      c.hat.push(ell(H(0, 0.172, -0.03), [0.152, 0.158, 0.16], C, 0.03), ell(H(0, 0.03, -0.03), [0.146, 0.075, 0.136], C, 0.05), cone(H(0, 0.28, -0.08), H(0, 0.36, -0.3), 0.09, 0.012, C, 0.05), carve(ell(H(0, 0.11, 0.14), [0.099, 0.122, 0.13], C), 0.012), paint(ell(H(0, 0.11, 0.14), [0.113, 0.137, 0.145], VD)), cone(H(0, 0.3, 0.02), H(0, 0.3, 0.13), 0.05, 0.012, C, 0.04)); for (const s of PAR) cadeia(c.hat, [[H(0.12 * s, 0.24, -0.02), 0.036], [H(0.2 * s, 0.32, -0.04), 0.026], [H(0.22 * s, 0.43, -0.02), 0.004]], [VD, V], 0.012);
    },
  },
  // ------------------------------------------------------------ O Camareiro: peruca empoada, casaca de libré, renda, meia branca e monóculo
  camareiro: {
    app: A({ skin: "#efe0d4", hair1: "#d8d0c8", hair2: "#ffffff", shirt: "#f8f2e6", pants: "#f0e8d8" }), porte: 1.06,
    veste: (c) => {
      const V = "#7e2040", D = "#4a1024", W = "#f8f2e6", WD = "#d4cab8", K = "#1e1618";
      calca(c, { m: "#3a1420" }), c.leg.push(cone(P("shinL", 0, -0.02), P("shinL2", 0, -0.09), 0.066, 0.052, W, 0.01), paint(ell(P("shinL", 0, -0.012), [0.2, 0.013, 0.2], G))), bota(c, { m: K, sola: D }), c.foot.push(box(P("footL", 0, 0.034, 0.074), [0.03, 0.022, 0.009], G, 0.008, [-0.5, 0, 0], 0.002));
      vest(c, V, 1.02), frente(c, W, 0.042), lapela(c, D, G, 0.062), alamares(c, G, 4, 0.115), golaAlta(c, D, G, 0.02), mangaLonga(c, V, G, 0.08, D);
      for (let i = 0; i < 5; i++) peito(c, 0, 0.1 - i * 0.034, [0.036 - i * 0.003, 0.021, 0.018], i % 2 ? WD : W, 0.008, "chest2", 0.006); pelo(c.armTrim, "handL", [0, 0.032, 0], 0.055, 0.055, 11, 0.055, 0.021, W, WD, 0.8);
      saiote(c, V, G, 0.52, 0.152, 3, 0.15, [[0.72, 3.02], [3.26, 5.56]]), saiote(c, W, G, 0.16, 0.15, 6, 0.06), cinto(c, D, G, 0.156, null), corrente(c.trim, [P("hips", 0.02, 0.05, 0.142), P("hips", 0.08, -0.01, 0.142), P("hips", 0.13, 0.05, 0.115)], 0.009, G), chaves(c, G);
      dragona(c, G, GD), luva(c, { m: W, e: G, mao: W, dorso: W, curta: true });
      // peruca: rolos dos lados, topete alto e o rabo com laço preto
      c.hat.push(ell(H(0, 0.19, -0.026), [0.124, 0.115, 0.13], WD, 0.02), carve(ell(H(0, 0.11, 0.1), [0.092, 0.1, 0.1], WD), 0.012)); for (let k = 0; k < 4; k++) c.hat.push(cone(H(-0.08 + k * 0.012, 0.23 + k * 0.036, 0.055 - k * 0.026), H(0.08 - k * 0.012, 0.23 + k * 0.036, 0.055 - k * 0.026), 0.036, 0.036, k % 2 ? WD : W, 0.01)); for (const s of PAR) for (let i = 0; i < 4; i++) c.hat.push(cone(H(0.112 * s, 0.17 - i * 0.045, 0.045), H(0.124 * s, 0.165 - i * 0.045, -0.055), 0.025, 0.026, i % 2 ? WD : W, 0.004), paint(ell(H(0.112 * s, 0.17 - i * 0.045, 0.075), [0.0105, 0.0105, 0.02], "#a89c8c")));
      cadeia(c.hat, [[H(0, 0.13, -0.13), 0.034], [H(0, 0.04, -0.16), 0.036], [H(0, -0.06, -0.16), 0.026], [H(0, -0.12, -0.15), 0.006]], [W, WD], 0.008), c.hat.push(...PAR.map((s) => ell(H(0.036 * s, 0.1, -0.155), [0.036, 0.024, 0.014], K, 0.004)));
      c.hat.push(...ring3(H(0.0415, 0.127, 0.121), 0.026, 0.0045, G), cone(H(0.066, 0.122, 0.112), H(0.09, 0.0, 0.1), 0.003, 0.003, G, 0)), olhos(c, "#ffd84a", 0.0145), c.head.push(ell(H(-0.055, 0.075, 0.103), [0.0065, 0.0065, 0.005], K, 0));
    },
  },
  // ------------------------------------------------------------ Rei Sepulto: armadura de outro tempo, barba de geada, coroa sobre a caveira
  // O Rei de Bronze: a estátua que saiu do molde. Armadura, barba, pele e manto são o mesmo metal, e as rachaduras ainda estão acesas
  "rei-bronze": {
    app: A({ skin: "#c08a44", hair: "medio", hair1: "#8a5a28", hair2: "#e0ac5a", beard: "long", shirt: "#8a5826", pants: "#6e4420" }), porte: 1.3, cabeca: 1.2,
    veste: (c) => {
      const M = "#a8702e", D = "#5e3a1c", L = "#e8b860", R = "#7e4e24", RD = "#54331a", O = "#c08a44", OS = "#f4d088", W = "#e2b464", WD = "#b07c38", F = "#ff8a20", FF = "#ffd070";
      markShiny(0.85, M, L, R), markShiny(0.6, D, O, W, WD);
      calca(c, { m: D, coxa: M, canela: M, joelho: L, e: OS }), escarcela(c, [M, D, M], 3), bota(c, { m: D, peito: M, ponta: L, e: OS });
      placa(c, M, D, L, "laminas"), golaAlta(c, M, OS, 0.03), manga(c, D, OS);
      peito(c, 0, 0.0, [0.05, 0.062, 0.012], OS, 0.01, "chest2"), peito(c, 0, 0.0, [0.03, 0.038, 0.012], F, 0.019, "chest2"), correnteNo(c, [["chest2", -0.14, 0.05], ["chest", 0, 0.04], ["chest2", 0.14, 0.05]], 0.0145, OS);
      saiote(c, D, OS, 0.22, 0.158, 7, 0.09), saiote(c, R, OS, 0.62, 0.158, 1, 0.1, [[-0.4, 0.4]]), saiote(c, RD, OS, 0.48, 0.156, 1, 0.12, [[0.9, 5.38]]), cinto(c, D, OS, 0.166, null);
      laminas(c, [M, D, M], 1.24, OS, 0.05), luva(c, { m: M, e: OS, boca: 0.086, mao: O, dorso: L, aneis: [D, 2] });
      capa(c, R, OS, 1.08, { hem: 0.07, flare: 0.55 }), golaPele(c, W, WD, 0.11, 17, 0.6), golaPele(c, WD, W, 0.055, 11, 0.3);
      // rachaduras: um risco que quebra de lado, com o miolo mais claro
      for (const [b, l] of [["chest", [[-0.07, 0.07], [-0.03, 0.03], [-0.05, -0.02], [0.0, -0.06]]], ["chest", [[0.09, 0.05], [0.06, 0.0], [0.1, -0.04]]], ["chest2", [[-0.12, 0.02], [-0.08, -0.02], [-0.1, -0.06]]]] as [string, [number, number][]][]) for (const [x, y] of l) peito(c, x, y, [0.015, 0.03, 0.01], F, 0.012, b, 0.004), peito(c, x, y, [0.006, 0.02, 0.008], FF, 0.018, b, 0.002);
      olhos(c, FF, 0.021), coroa(c, 0.222, 0.13, OS, F, 10, 0.12);
    },
  },
  "rei-sepulto": {
    app: A({ skin: "#d8caa6", shirt: "#4c5870", pants: "#3a4356" }), rosto: false, porte: 1.16, cabeca: 1.26,
    veste: (c) => {
      const M = "#5e6e8a", D = "#37435a", L = "#97a8c4", R = "#6e2030", RD = "#421420", O = "#d8caa6", OS = "#c8a04a", W = "#d8dee6", WD = "#a8b4c4";
      markShiny(0.8, M, L), markShiny(0.45, D);
      calca(c, { m: D, coxa: M, canela: M, joelho: L, e: OS }), escarcela(c, [M, D, M], 3), bota(c, { m: D, peito: M, ponta: L, e: OS });
      placa(c, M, D, L, "laminas"), golaAlta(c, M, OS, 0.03), manga(c, D, OS);
      peito(c, 0, 0.0, [0.046, 0.058, 0.012], OS, 0.01, "chest2"), peito(c, 0, 0.0, [0.026, 0.035, 0.012], "#7ae0ff", 0.019, "chest2"), correnteNo(c, [["chest2", -0.14, 0.05], ["chest", 0, 0.04], ["chest2", 0.14, 0.05]], 0.0135, OS);
      saiote(c, D, OS, 0.22, 0.158, 7, 0.09), saiote(c, R, OS, 0.6, 0.158, 1, 0.1, [[-0.4, 0.4]]), saiote(c, RD, OS, 0.46, 0.156, 1, 0.12, [[0.9, 5.38]]), cinto(c, "#2a2024", OS, 0.166, null);
      laminas(c, [M, D, M], 1.18, OS, 0.048), bicos(c, OS, [[[0.03, 0.06, 0.0], [0.07, 0.19, 0.0], 0.027], [[0.01, 0.06, 0.055], [0.03, 0.15, 0.09], 0.02], [[0.01, 0.06, -0.055], [0.03, 0.15, -0.09], 0.02]]);
      luva(c, { m: M, e: OS, boca: 0.082, mao: O, dorso: L, aneis: [D, 2] }), capa(c, R, OS, 1.02, { ragged: true, hem: 0.06, flare: 0.5 }), golaPele(c, W, WD, 0.1, 17, 0.6), golaPele(c, "#2a2a32", W, 0.05, 11, 0.3);
      cranio(c, O, "#7ae8ff"), pesc(c, O);
      for (const [x, l, t] of [[-0.058, 0.13, WD], [0.058, 0.13, WD], [-0.03, 0.19, W], [0.03, 0.19, W], [0, 0.23, W]] as const) cadeia(c.head, [[H(x, 0.05, 0.07), 0.024], [H(x * 0.95, 0.0 - l * 0.3, 0.1), 0.027], [H(x * 0.6, 0.0 - l * 0.75, 0.11), 0.017], [H(x * 0.3, 0.0 - l, 0.105), 0.004]], t, 0.012);
      for (const s of PAR) cadeia(c.hat, [[H(0.095 * s, 0.17, -0.04), 0.036], [H(0.12 * s, 0.05, -0.05), 0.04], [H(0.12 * s, -0.08, -0.03), 0.028], [H(0.11 * s, -0.17, -0.01), 0.005]], [W, WD], 0.014); c.hat.push(ell(H(0, 0.18, -0.07), [0.112, 0.1, 0.09], WD, 0.02));
      coroa(c, 0.216, 0.126, OS, "#7ae0ff", 10, 0.1);
    },
  },
};
// aro em pé, virado pra frente (brinco, monóculo, óculos): a "ring" da escultura é sempre deitada, então vai em gomos
function ring3(p: V3, R: number, r: number, col: string, n = 12): Prim[] {
  const v = (i: number): V3 => [p[0] + sin((i / n) * 2 * PI) * R, p[1] + cos((i / n) * 2 * PI) * R, p[2]];
  return Array.from({ length: n }, (_, i) => cone(v(i), v(i + 1), r, r, col, 0.001));
}
export const FIGURINOS = F;
export const chefeEq = (id: string): Equipment => ({ chest: "chefe-" + id });
export const ROUPAS_CHEFES: Item[] = Object.entries(F).map(([id, f]) => ({
  id: "chefe-" + id, name: id, slot: "chest", rarity: "comum", slim: true,
  hides: f.app.hair === "none" ? { hair: true, tail: true, locks: true } : { fringe: undefined },
  build: f.veste,
}));

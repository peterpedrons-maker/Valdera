import { forma, calo, placas, soma, type Forma } from "../forma";
import { box, carve, cone, ell, paint, ring, type Prim } from "../sculpt";
import { DK, E, IV, PI, abs, add, both, grow, chain, cos, dado, entre, glowEyes, max, min, mistura, mvAll, sin, type Act, type Bone, type Def, type Pose, type V3 } from "./base";
import { mais } from "./chefes-feras";
import { biped, bracelete, chifre, cinta, curva, loin, mecha, ogre, type Tronco } from "./gigantes";
import { CO, FE, FED, LT, LTT, MD, RETO, bota, colete, gob, tubo } from "./goblins";
import { lerp, sm, solta } from "./gestos4";
import { articula, type Peso } from "./juntas";
import { quad } from "./quad";
import { lizard } from "./rasteiros";

// Corpos dos Poços de Ferrovale (sim/data/pocos.ts): os goblins que moram embaixo, os trolls de carga, os demônios que vieram pelo calor,
// as lacraias que comem o veio, e a família da Dona Cinza.
const V = (a: V3, x: number, y: number, z: number): V3 => [a[0] + x, a[1] + y, a[2] + z];
const BR = "#ff9a30", BRC = "#ffd870", TI = "#2a2428";

// aro em pé, de frente pra quem olha (o `ring` da oficina é deitado)
const aro = (c: V3, R: number, r: number, col: string, k = 0.003, n = 16): Prim[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI; return cone(V(c, sin(a) * R, cos(a) * R, 0), V(c, sin(b) * R, cos(b) * R, 0), r, r, col, k); });

// ================================================================= goblins
// pá de carvoeiro com a brasa dentro
const paBrasa = (h: V3): Prim[] => [
  cone(V(h, 0, 0, -0.26), V(h, 0, 0, 0.4), 0.019, 0.021, MD, 0.003), box(V(h, 0, 0, -0.27), [0.07, 0.016, 0.018], MD, 0.008, [0, 0, 0], 0.004), cone(V(h, 0, 0, 0.36), V(h, 0, 0.005, 0.46), 0.027, 0.034, FED, 0.004),
  box(V(h, 0, -0.012, 0.58), [0.12, 0.014, 0.13], FE, 0.01, [0.06, 0, 0], 0.004), ...both((s) => [box(V(h, 0.118 * s, 0.014, 0.57), [0.013, 0.036, 0.12], FE, 0.008, [0.06, 0, 0], 0.004)]), box(V(h, 0, 0.02, 0.455), [0.115, 0.04, 0.014], FED, 0.008, [0, 0, 0], 0.004),
  ...[[-0.05, 0.53, 0.04], [0.045, 0.55, 0.045], [0.0, 0.62, 0.042], [-0.055, 0.64, 0.034], [0.06, 0.65, 0.032]].map(([x, z, r], i) => ell(V(h, x, 0.024, z), [r, r * 0.8, r], i % 2 ? "#e2560e" : BR, 0.004)), ell(V(h, 0.01, 0.055, 0.585), [0.022, 0.018, 0.022], BRC, 0.004),
];
// porta de fornalha usada de escudo: redonda, com a grade ainda quente e a dobradiça arrancada
// (o antebraço vai dobrado: a frente do escudo é o lado de baixo da escultura)
const portaForno = (h: V3): Prim[] => {
  const o = V(h, 0.02, -0.13, 0.02), R = 0.31, q = (x: number, y: number, n: number): V3 => [o[0] + x, o[1] - n, o[2] + y], anel = (r0: number, r: number, n: number, col: string): Prim[] => Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * 2 * PI, b = ((i + 1) / 20) * 2 * PI; return cone(q(sin(a) * r0, cos(a) * r0, n), q(sin(b) * r0, cos(b) * r0, n), r, r, col, 0.003); });
  return [
    cone(q(0, 0, -0.022), q(0, 0, 0.022), R, R * 0.985, FED, 0.003, RETO), ...anel(R * 0.96, 0.028, 0, FE), cone(q(0, 0, 0.02), q(0, 0, 0.036), R * 0.66, R * 0.62, "#5a5058", 0.003, RETO),
    ...[-0.11, -0.037, 0.037, 0.11].map((x) => box(q(x, 0, 0.04), [0.018, 0.009, 0.12 - abs(x) * 0.35], BR, 0.004, [0, 0, 0], 0.001)), ...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 2 * PI; return ell(q(sin(a) * R * 0.82, cos(a) * R * 0.82, 0.028), [0.022, 0.016, 0.022], LT, 0.001); }),
    ...[0.12, -0.12].flatMap((y) => [box(q(R * 0.98, y, 0), [0.06, 0.024, 0.035], FED, 0.008), cone(q(R * 1.16, y - 0.04, 0), q(R * 1.16, y + 0.04, 0), 0.022, 0.022, LT, 0.002)]), cone(q(-R * 0.6, -0.05, 0.05), q(-R * 0.6, 0.05, 0.05), 0.016, 0.016, LTT, 0.002),
  ];
};
const foguista = (): Def => gob({
  c: "#94a04e", d: "#4e5628", l: "#d0cc88", belly: 0.55, T: [0.225, 0.38, 0.175], leg: 0.28, arm: [0.54, 0.08, 0.064], scale: 1.2, oficio: "vara", legs: bota("#3a2e2a", 0.076),
  cara: { nariz: 1.15, orelha: 0.95, olho: "#ffb03a", topo: (y) => [
    // gorro de couro grosso com protetor de nuca, e o lenço no pescoço
    ell([0, y + 0.185, -0.022], [0.158, 0.094, 0.152], "#5a4238", 0.006), ring([0, y + 0.176, -0.008], 0.154, 0.019, "#3e2c26", 0.004), ...[-0.09, 0, 0.09].map((x) => cone([x, y + 0.15, -0.15], [x * 1.25, y - 0.05, -0.2], 0.052, 0.045, "#5a4238", 0.012)), ell([0, y + 0.29, -0.03], [0.024, 0.02, 0.024], LT, 0.003),
    ...both((s) => [paint(ell([0.1 * s, y + 0.045, 0.11], [0.045, 0.034, 0.04], "#4a4830"))]), paint(ell([0.02, y + 0.17, 0.13], [0.05, 0.02, 0.03], "#4a4830")), ring([0, y - 0.075, 0.03], 0.1, 0.034, "#b8482c", 0.01), cone([0.04, y - 0.1, 0.12], [0.07, y - 0.21, 0.14], 0.036, 0.014, "#b8482c", 0.01)] },
  body: (g) => [...colete("#6a4a3a", "#c89a68", { saia: "#4a3630", barra: 0.2 })(g),
    // avental de couro queimado, com a correia no pescoço e a marca de mão
    paint(ell([0, g.hip + 0.06, g.D * 1.15], [g.W * 0.74, 0.27, g.D * 0.8], "#8a5a3c")), ...cinta(g, [[g.W * 0.4, g.sh + 0.09], [g.W * 0.5, g.hip + 0.22]], 0.014, "#8a5a3c"), ...cinta(g, [[-g.W * 0.4, g.sh + 0.09], [-g.W * 0.5, g.hip + 0.22]], 0.014, "#8a5a3c"), ...((e) => [paint(ell([e[0], e[1], e[2]], [0.035, 0.045, 0.04], TI))])(g.em(0.06, g.hip + 0.13))],
  arms: (_s, _a, e, h) => [bracelete(e, h, 0.42, 1.0, 0.078, 0.092, "#4a3630"), ring(entre(e, h, 0.44), 0.074, 0.016, "#7a5c4a", 0.003)],
  R: paBrasa,
});
const comporta = (): Def => gob({
  c: "#7e9848", d: "#425428", l: "#bcc688", belly: 0.8, T: [0.27, 0.45, 0.205], leg: 0.31, lr: 0.09, arm: [0.56, 0.092, 0.074], hand: 0.09, neck: 0.12, hs: 1.34, voxel: 0.015, scale: 1.34, peso: 1.45, legs: bota("#2e2a2e", 0.086),
  jeito: { modo: "bate", peso: 1.05, arma: true, escudo: true, orelha: true, manias: ["ombro", "espia", "nuca", "coca"] },
  cara: { nariz: 0.95, orelha: 0.8, bravo: 1.4, olho: "#ff9a3a", rasgo: true, topo: (y) => [
    // caldeirão virado na cabeça, com a alça pendurada no queixo
    cone([0, y + 0.155, -0.012], [0, y + 0.34, -0.03], 0.178, 0.15, "#4a4450", 0.004, RETO), ell([0, y + 0.34, -0.03], [0.148, 0.036, 0.146], "#4a4450", 0.006), ring([0, y + 0.158, -0.012], 0.178, 0.02, FE, 0.003), ...both((s) => [ell([0.18 * s, y + 0.19, 0], [0.024, 0.03, 0.03], LT, 0.003)]), ...tubo([[0.18, y + 0.18, 0.01], [0.15, y - 0.02, 0.08], [0, y - 0.11, 0.13], [-0.15, y - 0.02, 0.08], [-0.18, y + 0.18, 0.01]], 14, () => 0.0085, FE, 0.001),
    carve(ell([0.07, y + 0.3, 0.09], [0.04, 0.022, 0.03], "#4a4450"), 0.008)] },
  body: (g) => [...colete("#4a4048", "#a8946a", { saia: "#5a3a2e", barra: 0.19 })(g), ...both((s) => [ell([g.W * 1.0 * s, g.sh + 0.05, -0.01], [0.12, 0.075, 0.12], FED, 0.006), ell([g.W * 1.14 * s, g.sh + 0.0, -0.01], [0.09, 0.06, 0.11], "#5a5058", 0.005), ell([g.W * 1.02 * s, g.sh + 0.115, 0.03], [0.018, 0.016, 0.018], LT, 0.002)]), ...cinta(g, [[g.W * 0.7, g.sh + 0.05], [-g.W * 0.7, g.hip + 0.12]], 0.026, CO)],
  L: portaForno,
  // atiçador de ponta dobrada, vermelho de quente
  R: (h) => [cone(V(h, 0, 0, -0.2), V(h, 0, 0, 0.42), 0.017, 0.017, FED, 0.003), ring(V(h, 0, 0, -0.22), 0.036, 0.011, FED, 0.002), cone(V(h, 0, 0, 0.4), V(h, 0, 0, 0.6), 0.019, 0.017, "#c8481c", 0.004), cone(V(h, 0, 0, 0.6), V(h, 0, 0.09, 0.68), 0.017, 0.005, BR, 0.006), cone(V(h, 0, 0, 0.54), V(h, 0, -0.08, 0.6), 0.014, 0.004, BR, 0.005)],
});

// ================================================================= trolls
// viga de escora: madeira esquadrada, cinta de ferro nas pontas, uma corda enrolada onde se pega
const vigaT = (h: V3, L = 1, k = 1): Prim[] => { const m = "#7a5636", e = "#4e3420"; return [
  box(V(h, 0, 0, 0.3 * L), [0.085 * k, 0.085 * k, 0.72 * L], m, 0.012, [0, 0, 0.12], 0.004), ...[-0.36, 0.24, 0.96].map((z) => box(V(h, 0, 0, z * L), [0.096 * k, 0.096 * k, 0.032], FED, 0.008, [0, 0, 0.12], 0.002)), ...[-0.09, -0.03, 0.03, 0.09].map((z) => box(V(h, 0, 0, z), [0.094 * k, 0.094 * k, 0.018], "#b89a68", 0.016, [0, 0, 0.12], 0.002)),
  ...[[0.5, 0.09], [0.7, -0.09], [0.1, -0.09]].map(([z, y]) => paint(ell(V(h, 0.02, y * k, z * L), [0.03, 0.02, 0.09], e))), ...[0, 1, 2, 3].map((i) => cone(V(h, (i % 2 ? 0.07 : -0.07) * k, (i > 1 ? 0.07 : -0.07) * k, 1.0 * L), V(h, (i % 2 ? 0.1 : -0.1) * k, (i > 1 ? 0.1 : -0.1) * k, 1.12 * L), 0.022, 0.004, "#a8a4ac", 0.004)),
]; };
const musgo = (g: Tronco, sem: number, n: number): Prim[] => { const r = dado(sem); return Array.from({ length: n }, () => { const x = (r() * 2 - 1) * g.W * 0.8, e = g.em(x, g.sh + 0.06 - r() * 0.2, true); return ell([e[0], e[1], e[2] - 0.004], [0.05 + r() * 0.04, 0.035 + r() * 0.02, 0.03], r() < 0.5 ? "#6a7a3a" : "#8a9a4a", 0.02); }); };
const trollCarga = (): Def => { const c = "#74806e", d = "#3c463c", l = "#b2b89c"; return biped({
  c, d, l, belly: 0.4, T: [0.37, 0.64, 0.26], leg: 0.46, lr: 0.125, arm: [0.98, 0.15, 0.125], hand: 0.135, neck: 0.2, hs: 1.2, voxel: 0.019, scale: 1.46, fino: { 2: 0.62 }, verruga: 10, head: ogre(c, d, l, { tusk: 1.25, ear: 1.75, nose: 1.95, eye: "#ffe09a", iris: "#8a4a1c", ring: LT }),
  body: (g) => [...loin("#6a4a38", "#3e2c24")(g), ...musgo(g, 7, 11),
    // canga de carregar no ombro: almofada, correia e gancho
    ...cinta(g, [[g.W * 0.75, g.sh + 0.1], [0.02, g.sh - 0.22], [-g.W * 0.62, g.hip + 0.16]], 0.044, "#4e3424"), ...cinta(g, [[g.W * 0.72, g.sh + 0.1], [-g.W * 0.6, g.hip + 0.22]], 0.044, "#4e3424", true), ell([-g.W * 0.98, g.sh + 0.12, -0.01], [0.17, 0.075, 0.16], "#a88a58", 0.02),
    ...((e) => aro([e[0], e[1], e[2] + 0.04], 0.05, 0.014, FE, 0.002, 12))(g.em(0.02, g.sh - 0.22))],
  arms: (s, _a, e, h) => (s > 0 ? [bracelete(e, h, 0.5, 0.92, 0.132, 0.118, "#4e3424"), ...[0.55, 0.86].map((t) => ring(entre(e, h, t), 0.128, 0.015, FE, 0.002))] : [bracelete(e, h, 0.56, 0.9, 0.13, 0.12, "#b89a68", 0.01)]),
  R: (h) => vigaT(h, 0.92),
}); };

// ---- Dois-Turnos: um corpo, duas cabeças, nenhum acordo
const CABD = 0.265;
function doisTurnos(): Def {
  const c = "#8a8262", d = "#484230", l = "#c8be92", c2 = "#7e8074", d2 = "#3e4440", l2 = "#b8bca8";
  const b = biped({
    c, d, l, belly: 0.75, T: [0.53, 0.74, 0.34], leg: 0.5, lr: 0.165, arm: [0.92, 0.185, 0.15], hand: 0.15, neck: 0.14, hs: 1.16, voxel: 0.021, scale: 1.72, verruga: 12, fino: { 2: 0.6, 11: 0.6 }, top: 1.75, tex: { [LT]: 3, [FED]: 7, [FE]: 7 },
    // a da direita trabalha de dia: capacete, vela acesa, olho arregalado
    head: (y) => mvAll([...ogre(c, d, l, { tusk: 1.3, ear: 0.7, nose: 1.2, eye: "#fff4c0", iris: "#c8501c", scar: true })(y),
      ell([0, y + 0.2, -0.012], [0.172, 0.11, 0.172], LT, 0.006), ring([0, y + 0.172, -0.004], 0.176, 0.022, mistura(LT, "#000000", 0.28), 0.004), cone([0, y + 0.31, -0.012], [0, y + 0.21, 0.165], 0.018, 0.018, LTT, 0.004), cone([0, y + 0.24, 0.17], [0, y + 0.33, 0.172], 0.03, 0.025, "#f4ecd4", 0.004), ell([0.014, y + 0.238, 0.182], [0.042, 0.018, 0.03], "#f4ecd4", 0.006), ell([0, y + 0.37, 0.172], [0.02, 0.042, 0.02], "#ffb83a", 0.002), ell([0, y + 0.36, 0.182], [0.011, 0.024, 0.011], "#fff4b0", 0.001)], [-CABD, 0, 0]),
    body: (g) => [...loin("#7a5236", "#4a3224")(g), ...musgo(g, 19, 9),
      // os dois pescoços
      ...both((s) => [cone([0.13 * s, g.sh - 0.02, 0.02], [CABD * s, g.sh + 0.12, 0.12], 0.17, 0.135, s > 0 ? c2 : c, 0.06), ell([CABD * 0.7 * s, g.sh + 0.06, -0.1], [0.19, 0.12, 0.17], d, 0.06)]),
      // macacão de um lado só: a metade da cabeça de dia. Do outro, camisa de dormir
      paint(ell([-g.W * 0.75, g.sh - 0.36, 0], [g.W * 0.72, 0.4, g.D * 2], "#5a6a86")), paint(ell([g.W * 0.75, g.sh - 0.34, 0], [g.W * 0.72, 0.36, g.D * 2], "#d8ccb4")), ...[0, 1, 2, 3].map((i) => paint(ell([g.W * 0.75, g.sh - 0.1 - i * 0.14, 0], [g.W * 0.74, 0.024, g.D * 2.1], "#a85a4a"))),
      ...cinta(g, [[-g.W * 0.5, g.sh + 0.12], [-g.W * 0.44, g.sh - 0.3], [-g.W * 0.4, g.hip + 0.2]], 0.036, "#3e4a62"), ...((e) => [ell([e[0], e[1], e[2] + 0.03], [0.034, 0.034, 0.02], LTT, 0.002)])(g.em(-g.W * 0.45, g.sh - 0.2)),
      // a costura no meio: alguém emendou
      ...Array.from({ length: 9 }, (_, i) => { const e = g.em(0, g.sh - 0.06 - i * 0.075); return cone([e[0] - 0.035, e[1] - 0.012, e[2] + 0.01], [e[0] + 0.035, e[1] + 0.012, e[2] + 0.01], 0.008, 0.008, "#3a2a20", 0.002); })],
    arms: (s, _a, e, h) => (s > 0 ? [bracelete(e, h, 0.02, 0.5, 0.17, 0.168, "#d8ccb4", 0.01), ring(entre(e, h, 0.5), 0.17, 0.02, "#a85a4a", 0.006)] : [bracelete(e, h, 0.42, 0.95, 0.168, 0.15, "#4e3424"), ...[0.48, 0.9].map((t) => ring(entre(e, h, t), 0.162, 0.019, FE, 0.003))]),
    R: (h) => vigaT(h, 1.12, 1.3),
    // pilão de socar minério
    L: (h) => [cone(V(h, 0, 0, -0.24), V(h, 0, 0, 0.42), 0.034, 0.036, MD, 0.004), cone(V(h, 0, -0.2, 0.52), V(h, 0, 0.2, 0.52), 0.165, 0.165, "#8c8378", 0.008, RETO), ...[-0.13, 0.13].map((y) => ring(V(h, 0, y, 0.52), 0.166, 0.022, FED, 0.003)), cone(V(h, 0, -0.24, 0.52), V(h, 0, -0.19, 0.52), 0.12, 0.15, "#a89c8c", 0.008, RETO), paint(ell(V(h, 0.12, 0.05, 0.56), [0.05, 0.09, 0.05], "#6a6258"))],
    // a da esquerda trabalha de noite: touca de dormir, pálpebra no meio do olho
    mais: (cab) => [{ at: [CABD, cab[1], cab[2]], parent: 1, prims: mvAll([...ogre(c2, d2, l2, { tusk: 0.9, ear: 0.9, nose: 1.6, eye: "#f0e8d8", iris: "#5a6a9a" })(0), ...both((s) => [ell([0.065 * s, 0.138, 0.148], [0.034, 0.02, 0.026], c2, 0.006), paint(ell([0.066 * s, 0.09, 0.15], [0.034, 0.012, 0.03], "#5a5468"))]),
      ell([0, 0.2, -0.02], [0.168, 0.09, 0.166], "#6a5a8a", 0.01), ring([0, 0.165, -0.008], 0.168, 0.034, "#e8e0d0", 0.008), ...mecha([[0.02, 0.24, -0.03], [0.09, 0.35, -0.08], [0.21, 0.33, -0.1], [0.26, 0.2, -0.07]], 0.13, 0.045, "#6a5a8a", 8, 0.02), ell([0.268, 0.15, -0.065], [0.05, 0.05, 0.05], "#e8e0d0", 0.006)], [CABD, cab[1], cab[2]]) }],
  });
  b.bones[2].at = [-CABD, b.bones[2].at[1], b.bones[2].at[2]], b.big = [[2, 1.16], [11, 1.16]];
  if (b.anat?.tipo === "bi") b.anat.cab = b.bones[2].at;
  const BRACO = { cima: [[-2.75, 0, -0.35], [-0.7, 0.1, 0]] as V3[] };
  return mais(b, {
    extra: ({ t, st, k, s, B, run }) => {
      // a de dia presta atenção; a de noite cochila, leva susto, e olha pro outro lado de propósito
      const calma = st === "idle" || st === "wander", cochila = calma ? 0.5 + 0.5 * sin(t * 0.7) : 0, sono = cochila ** 2, ap = st === "hit" ? 1 - k : 0, ira = st === "windup" ? k : st === "strike" ? 1 : 0, morto = st === "dead" ? sm((s ?? 0) / 0.5) : 0;
      B[2].rotation.z += 0.12, B[2].rotation.x += 0.03 * sin(t * 2.2);
      E(B[11], 0.46 * sono + 0.05 * sin(t * 1.4) - 0.28 * ira - 0.35 * ap + 0.55 * morto + 0.07 * sin(t * 7) * run, -0.35 * (1 - sono) * (calma ? sin(t * 0.43) : 0.25) + 0.3 * ap, -0.13 - 0.22 * sono + 0.1 * ira * sin(t * 17) - 0.3 * morto);
    },
    acts: {
      brado: { dur: 1.3, b: { 1: [[-0.2, 0, 0], [0.15, 0, 0]], 2: [[-0.3, -0.7, 0.1], [0.1, -0.9, 0.1], [0, -0.8, 0.1]], 11: [[-0.3, 0.7, -0.1], [0.1, 0.9, -0.1], [0, 0.8, -0.1]], 3: [[-0.5, 0, 0.9], [-1.0, 0, 1.1]], 5: [[-0.5, 0, -0.9], [-1.0, 0, -1.1]] }, up: [0.05, -0.06, 0], wob: 0.03 },
      // a viga varre de um lado ao outro, com o corpo inteiro atrás dela
      viga: { dur: 0.8, b: { 1: [[0.05, -0.85, 0.08], [0.3, 0.75, -0.06], [0.2, 0.45, 0]], 2: [[0, 0.6, 0.1], [0, -0.5, 0.1]], 11: [[0.1, 0.5, 0], [-0.2, -0.6, -0.1]], 5: [[-0.7, -0.6, -1.35], [-1.2, 0.9, -0.2], [-0.9, 0.7, -0.1]], 6: [[-0.7, 0, 0], [0, 0, 0]], 3: [[-0.9, 0.5, 0.2], [0.3, 0, 0.8]], 4: [[-1.1, 0, 0], [-0.5, 0, 0]], 7: [[-0.4, 0, 0.12], [0.3, 0, 0.12]], 9: [[0.3, 0, -0.12], [-0.4, 0, -0.12]] }, fwd: [-0.12, 0.35, 0.25] },
      // a outra responde com o pilão, de cima
      pilao: { dur: 0.55, b: { 1: [[-0.35, 0.3, 0], [0.65, -0.2, 0], [0.5, -0.1, 0]], 11: [[-0.3, 0, -0.1], [0.4, 0, -0.1]], 2: [[0.1, -0.6, 0.1], [0, -0.3, 0.1]], 3: [[-2.9, 0, 0.35], [-0.75, 0, 0.05], [-0.65, 0, 0.1]], 4: [[-1.0, 0, 0], [-0.05, 0, 0]], 5: [[0.3, 0, -0.5], [0.5, 0, -0.6]], 6: [[-0.8, 0, 0], [-0.5, 0, 0]] }, up: [0.1, -0.12, -0.05], fwd: [-0.08, 0.28, 0.15] },
      vizinho: { dur: 0.9, b: { 1: [[-0.3, 0, 0], [0.35, 0, 0]], 9: [[-1.7, 0, -0.1], [-0.1, 0, -0.1]], 10: [[1.5, 0, 0], [0.1, 0, 0]], 7: [[0.1, 0, 0.1], [-0.3, 0, 0.14]], 3: [[-0.4, 0, 1.2], [0.1, 0, 0.7]], 5: [[-0.4, 0, -1.2], [0.1, 0, -0.7]], 2: [[0.5, 0.2, 0.1], [0.5, 0, 0.1]], 11: [[0.5, -0.2, -0.1], [0.5, 0, -0.1]] }, up: [0.12, -0.16, -0.06], wob: 0.02 },
      mudanca: { dur: 0.75, b: { 1: [[0.5, -0.3, 0], [0.4, 0.5, 0], [0.3, 0.3, 0]], 3: [[-0.9, 0, 0.4], [-1.6, 0, 0.1]], 5: [[-0.6, 0, -0.4], [-1.5, 0, -0.1]], 4: [[-1.2, 0, 0], [-0.1, 0, 0]], 6: [[-1.2, 0, 0], [-0.1, 0, 0]], 2: [[-0.3, 0, 0.1], [-0.2, 0, 0.1]], 11: [[-0.3, 0, -0.1], [-0.2, 0, -0.1]] }, up: [-0.16, 0, 0], fwd: [-0.2, 0.4, 0.2] },
      // viram uma pra outra e gritam; os braços batem por conta própria
      discussao: { dur: 1.1, b: { 2: [[-0.1, 1.05, 0.1], [0.25, 1.15, 0.1]], 11: [[-0.1, -1.05, -0.1], [0.25, -1.15, -0.1]], 1: [[-0.1, 0, 0], [0.12, 0, 0]], 3: [[-1.9, 0, 0.9], [-0.9, 0, 1.3]], 5: [[-0.9, 0, -1.3], [-1.9, 0, -0.9]], 4: [[-0.9, 0, 0], [-0.3, 0, 0]], 6: [[-0.3, 0, 0], [-0.9, 0, 0]] }, wob: 0.05, f: ({ t, B }) => { B[2].rotation.x += 0.14 * sin(t * 23), B[11].rotation.x += 0.14 * sin(t * 19 + 1); } },
      // as duas acordadas: giram o corpo inteiro com tudo na mão
      "hora-extra": { dur: 1.0, b: { 1: [[0.1, -0.6, 0], [0.2, 0.2, 0]], 3: [[-0.8, 0, 1.1], [-1.3, 0, 1.5]], 5: [[-0.8, 0, -1.1], [-1.3, 0, -1.5]], 4: [[-0.4, 0, 0], [0, 0, 0]], 6: [[-0.4, 0, 0], [0, 0, 0]], 2: BRACO.cima.map(() => [-0.1, 0, 0.1] as V3), 11: [[-0.2, 0, -0.1], [-0.2, 0, -0.1]] }, spin: [0.12, -1.4, -2], up: [-0.05, 0.02, 0] },
    },
  });
}

// ================================================================= demônios
interface Dem { c: string; d: string; l: string; k?: number; fogo?: boolean; olho?: number }
// cara de demônio: focinho curto, testa em V, bocão rasgado aceso por dentro, chifre de carneiro e, nos grandes, cabelo de fogo
export const demonio = (o: Dem) => (y: number): Prim[] => {
  const { c, d, l } = o, r = o.olho ?? 0.034, P = (v: V3): V3 => [v[0], v[1] + y, v[2]], boca: V3[] = curva([P([-0.115, 0.03, 0.09]), P([-0.07, -0.03, 0.155]), P([0, -0.045, 0.18]), P([0.07, -0.03, 0.155]), P([0.115, 0.03, 0.09])], 12);
  return [
    ell(P([0, 0.13, -0.015]), [0.142, 0.13, 0.15], c, 0.05), ell(P([0, 0.05, 0.04]), [0.13, 0.095, 0.12], c, 0.05), ell(P([0, 0.03, 0.115]), [0.09, 0.06, 0.075], c, 0.04), cone(P([0, -0.07, 0.1]), P([0, -0.13, 0.13]), 0.055, 0.016, d, 0.03),
    ...both((s) => [cone(P([0.015 * s, 0.13, 0.155]), P([0.135 * s, 0.2, 0.06]), 0.034, 0.024, d, 0.02), ell(P([0.095 * s, 0.07, 0.075]), [0.045, 0.036, 0.05], l, 0.035), cone(P([0.12 * s, 0.1, -0.02]), P([0.25 * s, 0.13, -0.09]), 0.04, 0.005, c, 0.014, { sz: 0.6 } as Partial<Prim>), ell(P([0.022 * s, 0.07, 0.185]), [0.02, 0.016, 0.018], c, 0.01), paint(ell(P([0.024 * s, 0.062, 0.196]), [0.011, 0.009, 0.01], BR))]),
    ...glowEyes(0.064, y + 0.128, 0.128, r, BRC),
    // boca: a brasa aparece atrás dos dentes
    ...boca.slice(1).map((b, i) => carve(cone(boca[i], b, 0.02 + 0.011 * sin((i / 12) * PI), 0.02 + 0.011 * sin(((i + 1) / 12) * PI), c), 0.006)), ...boca.slice(1).map((b, i) => paint(cone(V(boca[i], 0, 0, -0.014), V(b, 0, 0, -0.014), 0.026, 0.026, "#e2560e"))),
    ...boca.slice(1, 12).flatMap((b, i) => [cone([b[0], b[1] + 0.026, b[2] + 0.016], [b[0], b[1] - 0.012 - (i % 3 === 1 ? 0.02 : 0), b[2] + 0.024], 0.0125, 0.002, IV, 0.002), ...(i % 2 ? [cone([b[0], b[1] - 0.032, b[2] + 0.012], [b[0], b[1] + 0.008, b[2] + 0.022], 0.0115, 0.002, IV, 0.002)] : [])]),
    ...both((s) => chifre([P([0.085 * s, 0.2, 0.01]), P([0.19 * s, 0.3, -0.04]), P([0.27 * s, 0.27, -0.16]), P([0.29 * s, 0.13, -0.14]), P([0.3 * s, 0.09, -0.01])], 0.05, "#a89478", "#e8dcc0", 14)),
    ...(o.fogo ? Array.from({ length: 9 }, (_, i) => { const x = (i % 3 - 1) * 0.05, z = 0.05 - Math.floor(i / 3) * 0.075; return cone(P([x, 0.23, z]), P([x * 1.6, 0.4 + (i % 2) * 0.09 - abs(i % 3 - 1) * 0.05, z - 0.09]), 0.05, 0.004, i % 3 === 1 ? BRC : i % 2 ? "#ff6a1a" : BR, 0.014); }) : [cone(P([0, 0.24, 0]), P([0, 0.36, -0.06]), 0.036, 0.004, "#ff6a1a", 0.01), cone(P([0.03, 0.24, -0.03]), P([0.05, 0.33, -0.1]), 0.028, 0.004, BR, 0.01)]),
  ];
};
// rabo de três ossos com ponta de fogo
const rabo = (h: V3, L: number, r: number, c: string): Bone[] => [0, 1, 2].map((i) => { const a: V3 = [0, h[1] - i * L * 0.1, h[2] - i * L * 0.33], b: V3 = [0, h[1] - (i + 1) * L * 0.1 + (i === 2 ? L * 0.14 : 0), h[2] - (i + 1) * L * 0.33]; return { at: a, parent: i ? 10 + i : 0, prims: [cone(a, b, r * (1 - i * 0.26), r * (0.76 - i * 0.26), c, 0.02), ...(i === 2 ? [ell(b, [r * 0.9, r * 1.1, r * 1.1], "#ff6a1a", 0.02), cone(b, [0, b[1] + r * 3.4, b[2] - r * 1.4], r * 0.8, 0.004, BR, 0.02), cone(b, [0, b[1] + r * 2.2, b[2] - r * 2.6], r * 0.6, 0.003, BRC, 0.016)] : [])] }; });
const abana = (B: Pose["B"], t: number, i0: number, k = 1, morto = 0) => { for (let i = 0; i < 3; i++) E(B[i0 + i], (0.25 - i * 0.18) * (1 - morto) + 0.07 * sin(t * 2.1 - i), 0.32 * k * sin(t * 2.6 - i * 0.8) * (1 - morto), 0); };
const asaDem = (s: number, y: number, z: number, L: number): Bone[] => { const a: V3 = [0.07 * s, y, z], b: V3 = [0.4 * L * s, y + 0.22 * L, z - 0.06], e: V3 = [0.95 * L * s, y + 0.1 * L, z - 0.26 * L], m = "#8a2a1e", bk = "#4a1614", o = "#3a1c1a"; return [
  { at: a, parent: 1, prims: [cone(a, b, 0.03, 0.02, o, 0.008), cone(b, V(b, 0, 0.08, 0.02), 0.014, 0.002, IV, 0.004)], sheet: { pts: [a, b, [0.36 * L * s, y - 0.12 * L, z - 0.34 * L], [0.1 * s, y - 0.1, z - 0.14]], color: m, back: bk } },
  { at: b, parent: 0, prims: [cone(b, e, 0.018, 0.006, o, 0.004), cone(b, [0.7 * L * s, y - 0.06 * L, z - 0.42 * L], 0.013, 0.004, o, 0.004)], sheet: { pts: [b, e, [0.8 * L * s, y + 0.04 * L, z - 0.3 * L], [0.7 * L * s, y - 0.06 * L, z - 0.42 * L], [0.52 * L * s, y - 0.04 * L, z - 0.34 * L], [0.36 * L * s, y - 0.12 * L, z - 0.34 * L]], color: m, back: bk } },
]; };
function diabrete(): Def {
  const c = "#c24a2a", d = "#6e1f1a", l = "#f0a25e", b = biped({
    c, d, l, belly: 0.7, T: [0.17, 0.27, 0.135], leg: 0.23, lr: 0.058, arm: [0.37, 0.052, 0.042], hand: 0.062, garra: 0.035, neck: 0.06, hs: 1.42, voxel: 0.0138, fino: { 2: 0.55 }, verruga: 0, scale: 1.0, glow: "#3a0c00", couro: 15, head: demonio({ c, d, l, olho: 0.044 }),
    body: (g) => [ring([0, g.hip + 0.05, 0], g.W * 0.92, 0.022, "#3a2420", 0.004, { sz: 0.85 } as Partial<Prim>), ell([0, g.hip - 0.02, g.D * 0.95], [0.07, 0.09, 0.03], "#5a3428", 0.01), ...((e) => [ell([e[0], e[1], e[2] + 0.012], [0.03, 0.04, 0.012], LT, 0.003)])(g.em(0, g.hip + 0.05))],
    jeito: { modo: "punho", peso: 0.55, manias: ["coca", "espia", "nuca", "fareja"] }, mais: () => [...rabo([0, 0.24, -0.1], 0.5, 0.032, c), ...asaDem(1, 0.44, -0.09, 0.46), ...asaDem(-1, 0.44, -0.09, 0.46)],
  });
  b.bones[15].parent = 14, b.bones[17].parent = 16;
  return mais(b, { extra: ({ t, st, k, s, run, B }) => {
    const morto = st === "dead" ? sm((s ?? 0) / 0.4) : 0, raiva = st === "windup" ? k : st === "strike" || st === "charge" ? 1 : 0, bate = sin(t * (9 + raiva * 14)) * (0.12 + 0.3 * raiva + 0.2 * run) * (1 - morto), ab = 0.75 - 0.6 * raiva - 0.25 * run + 0.3 * morto;
    abana(B, t * 1.6, 11, 1.2, morto);
    for (const [i, q] of [[14, 1], [16, -1]] as const) E(B[i], 0.2, ab * q, (0.15 + bate + 0.25 * raiva - 0.5 * morto) * q), E(B[i + 1], 0, ab * 0.8 * q, bate * 0.7 * q);
  } });
}
// ---- Fornalho: a barriga é uma fornalha, com porta e tudo
function fornalho(): Def {
  const c = "#5a3630", d = "#2c1a1a", l = "#a85a3a", b = biped({
    c, d, l, belly: 0.95, T: [0.44, 0.72, 0.32], leg: 0.56, lr: 0.15, arm: [0.94, 0.17, 0.145], hand: 0.15, garra: 0.11, neck: 0.14, hs: 1.28, voxel: 0.02, fino: { 2: 0.56 }, scale: 1.72, verruga: 0, vestido: true, glow: "#4a1200", couro: 15, top: 1.95, head: demonio({ c, d, l, fogo: true, olho: 0.036 }), tex: { [FED]: 7, [FE]: 7, [LT]: 3 },
    body: (g) => {
      const e = g.em(0, g.hip + 0.25), z = e[2], y = e[1], R = 0.235, r = dado(5);
      return [
        // a boca da fornalha no lugar da barriga: aro de ferro rebitado, grade, e o fogo lá dentro
        cone([0, y, z - 0.12], [0, y, z + 0.035], R * 1.06, R, FED, 0.01, RETO), cone([0, y, z + 0.025], [0, y, z + 0.045], R * 0.78, R * 0.78, "#e2560e", 0.002, RETO), ell([0, y - 0.05, z + 0.03], [R * 0.6, R * 0.42, 0.035], BR, 0.01), ell([0, y - 0.09, z + 0.05], [R * 0.38, R * 0.22, 0.025], BRC, 0.008), ...[-0.06, 0.02, 0.08].map((x, i) => cone([x, y - 0.06, z + 0.035], [x * 1.3, y + 0.07 + (i % 2) * 0.05, z + 0.045], 0.036, 0.004, i % 2 ? BRC : BR, 0.008)),
        ...[-0.13, -0.045, 0.045, 0.13].map((x) => cone([x, y - Math.sqrt(R * R * 0.66 - x * x), z + 0.066], [x, y + Math.sqrt(R * R * 0.66 - x * x), z + 0.066], 0.0165, 0.0165, FE, 0.003)), cone([-R * 0.78, y + 0.01, z + 0.07], [R * 0.78, y + 0.01, z + 0.07], 0.014, 0.014, FE, 0.003), ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * PI; return ell([sin(a) * R * 0.9, y + cos(a) * R * 0.9, z + 0.045], [0.022, 0.022, 0.016], LT, 0.002); }),
        // a porta, aberta, pendurada numa dobradiça só
        cone([R * 1.24, y - 0.02, z + 0.06], [R * 1.27, y - 0.02, z + 0.1], R * 0.8, R * 0.76, FED, 0.004, RETO), cone([R * 1.27, y - 0.02, z + 0.1], [R * 1.28, y - 0.02, z + 0.115], R * 0.5, R * 0.48, FE, 0.003, RETO), cone([R * 1.02, y - 0.05, z + 0.05], [R * 1.02, y + 0.05, z + 0.05], 0.026, 0.026, LT, 0.003),
        // rachaduras com o fogo aparecendo, e basalto no ombro
        ...Array.from({ length: 15 }, () => { const x = (r() * 2 - 1) * g.W * 0.8, yy = g.hip + 0.3 + r() * 0.42, q = g.em(x, yy, r() < 0.45), w = g.em(x + (r() - 0.5) * 0.14, yy + 0.07 + r() * 0.06, q[2] < 0); return paint(cone(q, w, 0.02, 0.01, r() < 0.4 ? BRC : "#ff7a1a", 0)); }),
        ...both((s) => [[0.42, -0.06, 0.2, 0.11], [0.2, -0.2, 0.15, 0.09], [0.66, -0.22, 0.14, 0.1], [0.16, 0.0, 0.12, 0.07]].map(([x, yy, w, hh]) => { const q = g.em(g.W * x * s, g.sh + yy); return box([q[0], q[1], q[2] + 0.004], [w * 0.62, hh * 0.72, 0.035], d, 0.03, [-0.2, 0.5 * x * s, (x - 0.3) * -0.7 * s], 0.012); })),
        ...both((s) => [[0, 0.1, 0.26], [0.09, 0.06, 0.2], [-0.07, 0.03, 0.16], [0.03, -0.09, 0.18]].map(([x, zz, h]) => cone([(g.W * 0.92 + x) * s, g.sh + 0.05, zz], [(g.W * 1.02 + x * 1.7) * s, g.sh + 0.1 + h, zz * 1.4 - 0.05], 0.075, 0.008, d, 0.03))), ...loin("#3a2a28", "#241a1a")(g)];
    },
    arms: (s, _a, e, h) => [bracelete(e, h, 0.52, 0.86, 0.156, 0.146, FED), ...[0.56, 0.82].map((t) => ring(entre(e, h, t), 0.152, 0.02, FE, 0.003)), ...[0, 1, 2].flatMap((i) => aro(V(entre(e, h, 0.84), 0.16 * s, -0.05 - i * 0.062, 0), 0.034, 0.012, FE, 0.002, 9)), ...[0.1, 0.3].map((t) => paint(cone(V(entre(e, h, t), 0.1 * s, 0.03, 0.1), V(entre(e, h, t + 0.16), 0.11 * s, 0, 0.08), 0.013, 0.008, "#ff7a1a", 0)))],
    jeito: { modo: "punho", peso: 1.35, manias: ["ombro", "fareja", "estala"] }, mais: () => rabo([0, 0.56, -0.26], 1.25, 0.085, c),
  });
  return mais(b, {
    extra: ({ t, st, s, B }) => abana(B, t, 11, 1, st === "dead" ? sm((s ?? 0) / 0.5) : 0),
    acts: {
      brado: { dur: 1.3, b: { 1: [[-0.35, 0, 0], [-0.25, 0, 0]], 2: [[-0.35, 0, 0], [-0.55, 0, 0]], 3: [[-0.6, 0, 1.1], [-0.9, 0, 1.6]], 5: [[-0.6, 0, -1.1], [-0.9, 0, -1.6]], 4: [[-1.2, 0, 0], [-0.7, 0, 0]], 6: [[-1.2, 0, 0], [-0.7, 0, 0]] }, up: [0.06, 0, 0], wob: 0.03 },
      unhada: { dur: 0.6, b: { 1: [[-0.1, -0.8, 0.1], [0.4, 0.75, -0.08], [0.3, 0.45, 0]], 2: [[0, 0.5, 0], [0, -0.5, 0]], 5: [[-1.5, -0.6, -1.25], [-1.35, 0.9, -0.1], [-0.9, 0.7, 0]], 6: [[-1.2, 0, 0], [-0.2, 0, 0]], 3: [[-0.5, 0, 0.5], [0.5, 0, 0.9]], 4: [[-1.3, 0, 0], [-0.9, 0, 0]] }, fwd: [-0.1, 0.42, 0.3] },
      // abre a boca e joga o bafo: peito pra frente, os braços pra trás
      boca: { dur: 1.1, b: { 1: [[-0.5, 0, 0], [0.55, 0, 0], [0.5, 0, 0]], 2: [[-0.5, 0, 0], [0.05, 0, 0], [-0.05, 0, 0]], 3: [[0.3, 0, 0.6], [0.8, 0, 0.8]], 5: [[0.3, 0, -0.6], [0.8, 0, -0.8]], 4: [[-1.5, 0, 0], [-0.8, 0, 0]], 6: [[-1.5, 0, 0], [-0.8, 0, 0]] }, up: [0.08, -0.12, -0.1], fwd: [-0.15, 0.25, 0.2], wob: 0.02, f: ({ t, B }, _w, s) => { if (s > 0) B[1].rotation.y += 0.45 * sin(s * 5.2 - 1.2), B[2].rotation.y += 0.25 * sin(t * 30) * 0.1; } },
      vem: { dur: 0.8, b: { 1: [[0, -0.7, 0], [0.3, 0.5, 0], [-0.3, -0.3, 0]], 5: [[-2.5, 0, -0.7], [-1.5, 0.1, 0], [-0.8, 0, -0.2]], 6: [[-1.0, 0, 0], [0, 0, 0], [-1.7, 0, 0]], 3: [[-0.4, 0, 0.5], [0.2, 0, 0.6]], 2: [[0, 0.3, 0], [0.1, -0.2, 0]] }, fwd: [-0.1, 0.25, -0.1] },
      abraco: { dur: 0.7, b: { 1: [[-0.3, 0, 0], [0.4, 0, 0]], 3: [[-1.4, 0, 1.3], [-1.35, -0.75, 0]], 5: [[-1.4, 0, -1.3], [-1.35, 0.75, 0]], 4: [[-0.3, 0, 0], [-0.9, 0, 0]], 6: [[-0.3, 0, 0], [-0.9, 0, 0]], 2: [[-0.3, 0, 0], [0.25, 0, 0]] }, fwd: [-0.1, 0.35, 0.2] },
      salto: { dur: 0.7, b: { 1: [[0.4, 0, 0], [0.6, 0, 0], [0.35, 0, 0]], 3: [[-2.8, 0, 0.5], [-0.8, 0, 0.3]], 5: [[-2.8, 0, -0.5], [-0.8, 0, -0.3]], 7: [[-1.3, 0, 0.15], [-0.7, 0, 0.2]], 9: [[-1.3, 0, -0.15], [-0.7, 0, -0.2]], 8: [[1.5, 0, 0], [1.0, 0, 0]], 10: [[1.5, 0, 0], [1.0, 0, 0]] }, up: [-0.1, -0.28, -0.1], fwd: [0, 0.1] },
      // mete as duas mãos no chão e puxa o fogo pra cima
      linguas: { dur: 0.9, b: { 1: [[0.75, 0, 0], [-0.3, 0, 0], [-0.2, 0, 0]], 2: [[0.2, 0, 0], [-0.4, 0, 0]], 3: [[-1.0, 0, 0.15], [-2.7, 0, 0.7]], 5: [[-1.0, 0, -0.15], [-2.7, 0, -0.7]], 4: [[-0.1, 0, 0], [-0.6, 0, 0]], 6: [[-0.1, 0, 0], [-0.6, 0, 0]] }, up: [-0.26, 0.06, 0], wob: 0.02 },
      escancara: { dur: 1.2, b: { 1: [[0.25, 0, 0], [-0.45, 0, 0], [-0.4, 0, 0]], 2: [[0.4, 0, 0], [-0.5, 0, 0]], 3: [[-1.0, -0.9, 0.1], [-0.6, 0, 1.6]], 5: [[-1.0, 0.9, -0.1], [-0.6, 0, -1.6]], 4: [[-1.5, 0, 0], [-0.2, 0, 0]], 6: [[-1.5, 0, 0], [-0.2, 0, 0]] }, up: [-0.12, 0.12, 0.05], sq: [0.93, 1.05, 1], wob: 0.04 },
    },
  });
}

// ================================================================= lacraias
interface Lac { nf: number; nt: number; sl: number; R: number; c: string; d: string; l: string; b: string; olho: string; scale: number; voxel: number; rebite: boolean; passo: number }
// corpo em gomos, cada um com o seu osso e o seu par de pernas. O gomo 0 é o que anda; pra frente vai até a cabeça, pra trás até o ferrão.
// As pernas mexem em onda, de trás pra frente, e o corpo serpenteia por cima delas
function lacraia(o: Lac): { d: Def; F: number[]; T: number[]; P: [number, number]; ANT: number[] } {
  const { nf, nt, sl, R, c, d, l } = o, y = R * 0.92, bones: Bone[] = [], larg = (i: number) => R * (i >= nf ? 0.92 : i > 0 ? 1 : 1 - 0.42 * (abs(i) / nt) ** 1.6), z = (i: number) => i * sl;
  const gomo = (i: number): Prim[] => { const r = larg(i), q = z(i), e = i % 2 ? c : mistura(c, d, 0.22); return [
    ell([0, y, q], [r * 0.86, r * 0.62, sl * 0.62], d, 0.02), ell([0, y - r * 0.24, q], [r * 0.7, r * 0.4, sl * 0.56], o.b, 0.03),
    // placa: cobre o gomo de trás, com a beirada clara e gasta
    ell([0, y + r * 0.16, q - sl * 0.04], [r * 1.02, r * 0.62, sl * 0.66], e, 0.008), carve(ell([0, y - r * 0.62, q], [r * 1.3, r * 0.5, sl], e), 0.01), ell([0, y + r * 0.1, q - sl * 0.52], [r * 1.01, r * 0.58, sl * 0.14], mistura(c, "#e8b898", 0.5), 0.01), ...both((s) => [cone([r * 0.86 * s, y + r * 0.02, q - sl * 0.1], [r * 1.24 * s, y - r * 0.02, q - sl * 0.52], r * 0.2, r * 0.02, e, 0.014)]),
    paint(ell([0, y + r * 0.72, q], [r * 0.12, r * 0.2, sl * 0.6], d)), ...(o.rebite ? both((s) => [0.32, 0.68].flatMap((x) => [ell([r * x * s, y + r * (0.76 - x * x * 0.42), q + sl * 0.2], [r * 0.075, r * 0.06, r * 0.075], LTT, 0.004)])) : []), ...both((s) => [paint(ell([r * 0.9 * s, y - r * 0.12, q + sl * 0.1], [r * 0.1, r * 0.09, sl * 0.12], "#ff8a3a"))]),
  ]; };
  bones.push({ at: [0, y, 0], parent: -1, prims: gomo(0) });
  const F: number[] = [0], T: number[] = [0];
  for (let i = 1; i <= nf; i++) F.push(bones.length), bones.push({ at: [0, y, z(i) - sl * 0.5], parent: F[i - 1], prims: i < nf ? gomo(i) : cabeca() });
  for (let i = 1; i <= nt; i++) T.push(bones.length), bones.push({ at: [0, y, z(-i) + sl * 0.5], parent: T[i - 1], prims: [...gomo(-i), ...(i === nt ? both((s) => mecha([[R * 0.2 * s, y, z(-i) - sl * 0.4], [R * 0.6 * s, y + R * 0.3, z(-i) - sl * 1.3], [R * 0.7 * s, y + R * 0.1, z(-i) - sl * 2.3]], R * 0.17, R * 0.02, l, 6)) : [])] });
  function cabeca(): Prim[] { const q = z(nf), r = R; return [
    ell([0, y + r * 0.02, q], [r * 0.92, r * 0.56, sl * 0.72], c, 0.03), ell([0, y + r * 0.1, q + sl * 0.42], [r * 0.72, r * 0.4, sl * 0.4], c, 0.03), paint(ell([0, y + r * 0.6, q], [r * 0.3, r * 0.3, sl * 0.8], d)), ell([0, y - r * 0.3, q + sl * 0.2], [r * 0.6, r * 0.26, sl * 0.6], o.b, 0.03), cone([-r * 0.42, y + r * 0.36, q + sl * 0.3], [r * 0.42, y + r * 0.36, q + sl * 0.3], r * 0.12, r * 0.12, l, 0.02),
    ...both((s) => [[0.52, 0.24, 0.55, 0.15], [0.66, 0.16, 0.36, 0.11], [0.36, 0.33, 0.66, 0.1]].flatMap(([a, b, k, t]) => [ell([r * a * s, y + r * b, q + sl * k], [r * t * 1.25, r * t * 1.2, r * t], DK, 0.004), ell([r * a * 1.02 * s, y + r * b * 1.03, q + sl * k + r * 0.05], [r * t, r * t, r * t * 0.9], o.olho, 0.002)])),
    paint(ell([0, y - r * 0.16, q + sl * 0.76], [r * 0.34, r * 0.16, sl * 0.2], "#2a0e10")), ...[-0.22, -0.08, 0.08, 0.22].map((x) => cone([r * x, y - r * 0.02, q + sl * 0.76], [r * x * 0.8, y - r * 0.24, q + sl * 0.82], r * 0.055, 0.002, IV, 0.004)),
  ]; }
  // pinças: foice de ferro, com dente por dentro
  const hz = z(nf), P: [number, number] = [bones.length, bones.length + 1];
  for (const s of [1, -1]) { const a: V3 = [R * 0.62 * s, y - R * 0.14, hz + sl * 0.3], q = curva([a, [R * 1.25 * s, y - R * 0.16, hz + sl * 1.0], [R * 0.85 * s, y - R * 0.2, hz + sl * 1.75], [R * 0.12 * s, y - R * 0.24, hz + sl * 2.0]], 10); bones.push({ at: a, parent: F[nf], prims: [...q.slice(1).map((b, i) => cone(q[i], b, R * (0.27 - i * 0.023), R * (0.247 - i * 0.023), i < 6 ? c : TI, 0.01)), ...[5, 7].map((i) => cone(q[i], [q[i][0] - R * 0.26 * s, q[i][1], q[i][2] - sl * 0.1], R * 0.1, 0.003, l, 0.006)), ring(q[2], R * 0.24, R * 0.05, l, 0.004)] }); }
  const ANT: number[] = [];
  for (const s of [1, -1]) { const a: V3 = [R * 0.34 * s, y + R * 0.3, hz + sl * 0.5], m: V3 = [R * 1.1 * s, y + R * 1.1, hz + sl * 1.5], e: V3 = [R * 2.0 * s, y + R * 0.9, hz + sl * 2.9]; ANT.push(bones.length); bones.push({ at: a, parent: F[nf], prims: chain([a, entre(a, m, 0.5), m], R * 0.1, R * 0.07, l, 0.006) }, { at: m, parent: bones.length, prims: chain([m, entre(m, e, 0.5), e], R * 0.07, R * 0.012, l, 0.006) }); }
  // pernas
  const pes: { u: number; l: number; i: number; s: number }[] = [];
  for (let i = -nt; i < nf; i++) for (const s of [1, -1]) { const r = larg(i), h: V3 = [r * 0.72 * s, y - r * 0.12, z(i)], k: V3 = [r * 1.75 * s, y + r * 0.5, z(i) + sl * 0.12], f: V3 = [r * 2.75 * s, 0.01, z(i) - sl * 0.2], pai = i >= 0 ? F[i] : T[-i], u = bones.length; pes.push({ u, l: u + 1, i, s });
    bones.push({ at: h, parent: pai, prims: [cone(h, k, r * 0.2, r * 0.14, l, 0.01), ell(k, [r * 0.17, r * 0.17, r * 0.17], c, 0.008)] }, { at: k, parent: u, prims: [cone(k, entre(k, f, 0.6), r * 0.14, r * 0.1, l, 0.008), cone(entre(k, f, 0.6), f, r * 0.095, 0.004, TI, 0.006)] }); }
  const de: Def = {
    bones, voxel: o.voxel, blend: 0.02, k: 0.012, top: y + R * 1.5, scale: o.scale, lean: 0.06, stride: o.passo, pele: [c, d, l, mistura(c, d, 0.22)], dorso: 0.18, tex: (h) => (h === LTT ? 3 : [c, l, d, mistura(c, d, 0.22)].includes(h) ? 7 : 0),
    anat: { tipo: "livre", novos: [], pesos: () => (g) => [[g, 1]] },
    anim: (p) => {
      const { t, run, st, k, B, root } = p, id = p.id ?? 0, seg = p.s ?? 0, mov = sm(run / 0.12), vi = max(-1, min(1, (p.vira ?? 0) / 4)), F0 = t + id * 1.7, lado = id % 2 ? 1 : -1;
      const w = st === "windup" ? sm(k * 1.15) : 0, h = st === "strike" ? solta(k * 1.2) : 0, vai = st === "charge" ? 1 : 0, rec = st === "recover" ? Math.exp(-seg * 5) : 0, dor = st === "hit" ? (1 - k) ** 1.4 : 0, q = st === "dead" ? sm(seg / 0.55) : 0, vivo = 1 - q, erg = max(w, st === "strike" ? 1 - h : 0);
      const onda = (i: number) => (0.16 * mov + 0.055 * (1 - mov)) * sin((mov ? p.phase * 0.5 : 0) + F0 * 0.9 - i * 0.72);
      root.position.set(0, y * 0.05 * sin(F0 * 1.8) * vivo - y * 0.1 * dor, -0.25 * w + (st === "strike" ? 0.55 * h : 0) + 0.3 * rec - 0.2 * dor), root.rotation.set(0, 0, 0);
      // morta: vira de barriga pra cima e se enrola toda, perna por perna
      E(B[0], 0.12 * w, onda(0) * vivo + vi * 0.1 + 0.25 * dor * lado, 0.05 * sin(p.phase) * mov + lado * 1.7 * q);
      const u = (nf - 1) || 1;
      for (let i = 1; i <= nf; i++) { const fim = i === nf, sobe = -0.95 / u; E(B[F[i]], (fim ? 0.72 * erg - 0.05 : sobe * erg) + (st === "strike" ? (fim ? -0.1 : 0.12) * h : 0) + 0.025 * sin(F0 * 2 - i) * vivo + (fim ? 0.2 : 0.1) * rec + 0.42 * q, onda(i) * vivo + vi * 0.16 + 0.05 * w * sin(t * 13 + i) + 0.2 * dor * lado, 0); }
      for (let i = 1; i <= nt; i++) E(B[T[i]], 0.02 * sin(F0 * 1.6 + i) * vivo + 0.07 * erg * (i < 3 ? 1 : 0) - 0.46 * q, -onda(-i) * vivo - vi * 0.13 - 0.16 * dor * lado, 0);
      const abre = 0.22 + 0.06 * sin(F0 * 2.7) + 0.5 * w + vai * 0.45 + 0.35 * dor, fecha = st === "strike" ? (k < 0.35 ? 0.75 : 0.75 - 1.05 * sm((k - 0.35) / 0.15)) : abre;
      E(B[P[0]], 0, fecha * vivo + 0.3 * q, 0), E(B[P[1]], 0, -fecha * vivo - 0.3 * q, 0);
      ANT.forEach((a, j) => { const s = j ? -1 : 1; E(B[a], -0.35 * erg - 0.25 * vai + 0.18 * sin(F0 * 3.1 + j * 2) * vivo + 0.5 * q, s * (0.12 * sin(F0 * 2.3 + j) - 0.3 * vai), 0), E(B[a + 1], 0.25 * sin(F0 * 3.1 - 0.9 + j * 2) * vivo, s * 0.15 * sin(F0 * 4.3), 0); });
      for (const { u: a, l: b, i, s } of pes) {
        const f = p.phase * 1.0 - i * 0.62 + (s > 0 ? 0 : PI), ar = max(0, sin(f)), no = i > 0 ? erg * min(1, i / u) : 0, tre = 0.06 * sin(F0 * 5 + i * 1.3 + s) * (1 - mov) * (sin(F0 * 0.8 + i * 0.4) > 0.6 ? 1 : 0);
        // anda em onda; no ar, a perna da frente abre e bate; morta, dobra pra dentro
        E(B[a], 0, (0.46 * cos(f) * mov + tre + no * 0.25 * sin(t * 19 - i)) * -s, s * (0.42 * ar * mov + 0.45 * no + 0.2 * dor + 0.95 * q)), E(B[b], 0, 0, s * (-0.25 * ar * mov - 0.3 * no - 1.35 * q));
      }
    },
  };
  return { d: articula(de), F, T, P, ANT };
}
const lacraiaFerro = (): Def => lacraia({ nf: 3, nt: 5, sl: 0.2, R: 0.205, c: "#6a5a62", d: "#382e36", l: "#d07a42", b: "#c89a78", olho: "#ffd84a", scale: 1.24, voxel: 0.0135, rebite: false, passo: 0.62 }).d;
function milRebites(): Def {
  const { d, F, T, P } = lacraia({ nf: 5, nt: 9, sl: 0.29, R: 0.36, c: "#55495a", d: "#2a222c", l: "#dc7034", b: "#c88a5e", olho: "#ffb83a", scale: 1.6, voxel: 0.0195, rebite: true, passo: 1.1 });
  // ergue a frente do corpo em arco: `a` por gomo, e a cabeça olha pra frente
  const arco = (p: Pose, a: number, cab: number, y = 0) => { for (let i = 1; i < F.length; i++) p.B[F[i]].rotation.x = i === F.length - 1 ? cab : a, (p.B[F[i]].rotation.y += y); }, pinca = (p: Pose, a: number) => (E(p.B[P[0]], 0, a, 0), E(p.B[P[1]], 0, -a, 0)), solto = (s: number) => sm(s / 0.3), volta = (s: number) => 1 - sm((s - 0.62) / 0.38);
  const act = (dur: number, f: (p: Pose, w: number, s: number) => void, o: Partial<Act> = {}): Act => ({ dur, f, ...o });
  return Object.assign(d, { acts: {
    brado: act(1.4, (p, w, s) => { const v = w * volta(s); arco(p, -0.44 * v, 0.9 * v), pinca(p, 0.3 + 0.55 * v + 0.18 * sin(p.t * 26) * v); for (let i = 1; i < T.length; i++) p.B[T[i]].rotation.y += 0.12 * v * sin(p.t * 11 - i * 0.9); }, { wob: 0.03 }),
    bote: act(0.65, (p, w, s) => { const q = s > 0 ? solto(s) : 0, v = w * volta(s); arco(p, (-0.3 * (1 - q) + 0.06 * q) * v, (0.7 * (1 - q) - 0.1 * q) * v), pinca(p, (0.85 * (1 - q) - 0.15 * q) * v + 0.1); }, { fwd: [-0.5, 0.7, 0.4] }),
    pinca: act(0.6, (p, w, s) => { const q = s > 0 ? solto(s) : 0, v = w * volta(s), c = (p.id ?? 0) % 2 ? 1 : -1; arco(p, (-0.24 + 0.1 * q) * v, 0.8 * v, c * (0.2 * (1 - q) - 0.24 * q) * v), pinca(p, (1.0 * (1 - q) - 0.25 * q) * v); }, { fwd: [-0.15, 0.35, 0.2] }),
    // mergulha de cabeça: a frente dobra pra dentro do chão e o corpo vai atrás
    mergulha: act(0.7, (p, w, s) => { const q = s > 0 ? solto(s) : 0, v = w * volta(s); arco(p, (0.34 * (1 - q) - 0.46 * q) * v, (0.3 * (1 - q) + 0.7 * q) * v), pinca(p, 0.6 * v); }, { up: [-0.2, 0.15, 0], tip: [0.2, -0.12, 0], wob: 0.03 }),
    rebites: act(0.75, (p, w, s) => { const q = s > 0 ? solto(s) : 0, v = w * volta(s); arco(p, (-0.4 + 0.16 * q) * v, (1.25 - 0.5 * q) * v), pinca(p, 0.95 * v + 0.1 * sin(p.t * 40) * q); }, { fwd: [-0.2, 0.15, 0], wob: 0.02 }),
    // enfia todas as pernas no chão de uma vez, de trás pra frente
    "cem-pernas": act(0.95, (p, w, s) => { const v = w * volta(s), q = s > 0 ? solto(s) : 0; for (let i = 1; i < F.length; i++) p.B[F[i]].rotation.x += -0.12 * (1 - q) * v; for (let i = P[1] + 5, n = 0; i < p.B.length; i += 2, n++) { const l = n % 2 ? -1 : 1, x = 0.75 * (1 - q) + 0.25 * sin(p.t * 24 - n * 0.4) * (1 - q); p.B[i].rotation.z = l * x * v; } pinca(p, 0.5 * v); }, { up: [0.22, -0.08, 0], wob: 0.02 }),
    veio: act(1.1, (p, w, s) => { const v = w * volta(s), q = s > 0 ? solto(s) : 0; arco(p, -0.5 * v, (0.2 + 0.5 * q) * v, 0.1 * sin(p.t * 7) * v), pinca(p, (0.9 - 0.9 * q) * v); }, { up: [0.05, 0.1, 0], wob: 0.04 }),
  } });
}

// ================================================================= dragões
// tons da mesma pele em degraus: lombo escuro, flanco na cor, barriga clara. `pele` serve a tronco, pescoço e rabo
function tons(c: { m: string; l: string; d: string }) {
  const N = 7, lo = Array.from({ length: N }, (_, i) => mistura(c.m, c.d, i / (N - 1))), ba = Array.from({ length: N }, (_, i) => mistura(c.m, c.l, i / (N - 1))), n = (v: number) => Math.round(max(0, min(1, v)) * (N - 1));
  const esp = mistura(c.d, "#000000", 0.2), pata = mistura(c.d, c.m, 0.35);
  return { esp, pata, todos: [...lo, ...ba, pata], pele: (_: number, a: number) => { const b = abs(a); return b > 2.05 ? ba[n((b - 2.05) / 0.3)] : lo[n((1.15 - b) / 0.95)]; }, perna: (t: number, a: number) => lo[n(max(t * 0.75 - 0.2, (0.5 - abs(a)) * 0.5))], pe: () => pata };
}
// lâmina do espinhaço: chata, curva pra trás, base larga
const lamina = (p: V3, h: number, w: number, cor: string, sobe = 1): Prim => forma([[p[0], p[1] - h * 0.12 * sobe, p[2] + h * 0.04, h * 0.17, w * 1.3, w * 1.3], [p[0], p[1] + h * 0.5 * sobe, p[2] - h * 0.16, h * 0.11, w * 0.85, w * 0.95], [p[0], p[1] + h * 0.98 * sobe, p[2] - h * 0.66, 0.005, 0.006, 0.006]], cor, 0.014, { up: [0, 0, 1] });
interface Dra { c: { m: string; l: string; d: string; eye: string }; L: number; W: number; H: number; leg: number; lr: number; neck: V3; hs: number; asa: number; rabo: number; nr: number; scale: number; voxel: number; glow: string; chifre: string; velho?: boolean; brasa?: boolean; extra: (o: { y: number; L: number; W: number; H: number; cab: V3; nuca: V3 }) => Prim[]; mem: [string, string]; placa: number; peso?: number }
// quatro patas, pescoço de três juntas que faz um S de verdade, asa de três ossos (braço, antebraço e a mão com os dedos) e o rabo em
// gomos. O corpo e o passo são os de quad.ts; o resto entra aqui
function dragao(o: Dra): { d: Def; J: Record<string, number>; A: [number, number]; R: number[] } {
  const { L, W, H, leg } = o, y = leg + H * 0.55, nuca: V3 = [0, y + H * 0.42, L * 0.72], cab: V3 = [0, y + H * 0.45 + o.neck[0], L * 0.82 + o.neck[1]], OS = mistura(o.c.d, "#000000", 0.25);
  const asa = (s: number, i0: number): Bone[] => {
    const S = o.asa, X = (v: V3): V3 => [v[0] * s, v[1], v[2]], a: V3 = [W * 0.55, y + H * 0.78, L * 0.42], b: V3 = [a[0] + S * 0.3, a[1] + S * 0.17, a[2] - S * 0.14], w: V3 = [a[0] + S * 0.56, a[1] + S * 0.28, a[2] + S * 0.05], f1: V3 = [a[0] + S * 1.12, a[1] + S * 0.1, a[2] - S * 0.2], f2: V3 = [a[0] + S * 0.98, a[1] - S * 0.02, a[2] - S * 0.56], f3: V3 = [a[0] + S * 0.68, a[1] - S * 0.06, a[2] - S * 0.76], c0: V3 = [a[0] + S * 0.32, a[1] - S * 0.06, a[2] - S * 0.7], raiz: V3 = [W * 0.4, y + H * 0.7, -L * 0.7];
    const rec = (p: V3, q: V3, k = 0.2): V3 => entre(entre(p, q, 0.5), w, k), [cor, back] = o.mem, k = S / 1.3, osso = (p: V3, q: V3, r0: number, r1: number) => cone(X(p), X(q), r0 * k, r1 * k, OS, 0.008), sh = (l: V3[]) => ({ pts: l.map(X), color: cor, back });
    return [
      { at: X(a), parent: 0, prims: [osso(a, b, 0.056, 0.044), osso(b, c0, 0.018, 0.006)], sheet: sh([a, b, c0, entre(entre(c0, raiz, 0.5), a, 0.2), raiz]) },
      { at: X(b), parent: i0 + 1, prims: [ell(X(b), [0.05 * k, 0.05 * k, 0.05 * k], OS, 0.01), osso(b, w, 0.046, 0.034), cone(X(w), X([w[0] - S * 0.02, w[1] + S * 0.13, w[2] + S * 0.05]), 0.026 * k, 0.003, IV, 0.006)], sheet: sh([b, w, f3, rec(f3, c0, 0.14), c0]) },
      { at: X(w), parent: i0 + 2, prims: [osso(w, f1, 0.032, 0.007), osso(w, f2, 0.024, 0.006), osso(w, f3, 0.022, 0.006)], sheets: [sh([w, f1, rec(f1, f2), f2]), sh([w, f2, rec(f2, f3), f3])] },
    ];
  };
  const T = tons(o.c), ph = T.pele, vao = (n: number, a0: number) => (t: number, a: number) => { const f = t * n - Math.floor(t * n); return o.brasa && abs(a) > a0 && f > 0.84 ? (f > 0.92 ? BRC : "#ff7a24") : ph(t, a); };
  // rabo: uma curva só do quadril à ponta, cortada em gomos; mais alto que largo, com as placas da barriga seguindo por baixo
  const rp = (t: number): number[] => { const g = W * (0.8 * (1 - t) ** 1.25 + 0.05); return [0, y + H * 0.2 - H * 0.95 * sin(min(1, t * 1.15) * PI * 0.5), -L * 0.86 - o.rabo * t, g * 0.86, g * 1.06, g * 0.94, 2.1]; };
  const rabos = (i0: number): Bone[] => Array.from({ length: o.nr }, (_, i) => { const u = i / o.nr, v = (i + 1) / o.nr, a = rp(u), h = o.placa * (1 - u * 0.75); return { at: [a[0], a[1], a[2]] as V3, parent: i ? i0 + i : 0, prims: [
    forma([u - 0.012, u + (v - u) * 0.5, v, min(1, v + 0.02)].map(rp), o.c.m, 0.02, { cor: ph, rel: placas(3, W * 0.05 * (1 - u * 0.7)), folga: W * 0.05 }),
    ...[0.2, 0.7].map((t) => { const q = rp(lerp(u, v, t)); return lamina([0, q[1] + q[4] * 0.8, q[2]], h * (1 - t * 0.12), h * 0.3, T.esp); }),
    ...(i === o.nr - 1 ? [...both((s) => [forma([[0, rp(0.94)[1], rp(0.94)[2], 0.03, 0.02, 0.02], [h * 0.9 * s, rp(1)[1] + h * 0.1, rp(1)[2] - h * 0.2, h * 0.16, 0.022, 0.022], [h * 1.35 * s, rp(1)[1] + h * 0.1, rp(1)[2] - h * 1.5, 0.006, 0.005, 0.005]], T.esp, 0.012)]), forma([[0, rp(1)[1], rp(1)[2] + 0.03, h * 0.2, 0.03, 0.03], [0, rp(1)[1], rp(1)[2] - h * 1.2, h * 0.26, 0.022, 0.022], [0, rp(1)[1], rp(1)[2] - h * 2.9, 0.005, 0.005, 0.005]], T.esp, 0.012)] : [])] }; });
  const q0 = quad({ c: o.c, L, W, H, leg, lr: o.lr, chest: 1.3, rump: 1.0, foot: "garra", fc: mistura(o.c.d, o.c.m, 0.35), neck: o.neck, tail: "toco", pelo: 0, a: "bruto", scale: o.scale, hs: o.hs, voxel: o.voxel, manias: [],
    extra: () => [], ride: () => [...asa(1, 0), ...asa(-1, 3), ...rabos(6)], glow: o.glow });
  // tronco: peito fundo de quilha, barriga recolhida, garupa alta; o pescoço nasce grosso do ombro e afina até a nuca
  const nk = (t: number): V3 => entre(nuca, cab, t), np = (v: V3, dy: number, dz: number, w: number, hu: number, hd: number): number[] => [0, v[1] + dy, v[2] + dz, W * w, W * hu, W * hd, 2];
  const tronco = forma([
    [0, y + H * 0.3, -L * 1.14, W * 0.34, H * 0.34, H * 0.4, 2], [0, y + H * 0.22, -L * 0.92, W * 0.72, H * 0.72, H * 0.72, 2], [0, y + H * 0.14, -L * 0.6, W * 0.92, H * 0.98, H * 0.86, 2.1], [0, y + H * 0.2, -L * 0.2, W * 0.76, H * 0.82, H * 0.8, 2.1],
    [0, y + H * 0.06, L * 0.2, W * 1.0, H * 1.0, H * 1.16, 2.1], [0, y, L * 0.58, W * 1.14, H * 1.16, H * 1.5, 2.1], [0, y + H * 0.12, L * 0.9, W * 0.94, H * 0.98, H * 1.36, 2], [0, y + H * 0.3, L * 1.12, W * 0.42, H * 0.55, H * 0.7, 2]], o.c.m, 0.05,
    { cor: vao(11, 2.62), folga: W * 0.1, rel: soma(placas(11, W * 0.085, 2.5), (t, a) => { const k = Math.exp(-(((t - 0.58) / 0.14) ** 2)) * Math.exp(-(((abs(a) - 1.75) / 0.5) ** 2)); return k * W * 0.055 * sin(t * 88 + a * 0.8); }, calo(0.44, 1.7, 0.07, 0.6, -W * 0.05)) });
  const pesc = forma([np([0, y + H * 0.1, L * 0.5], 0, 0, 0.84, 0.95, 1.25), np(nk(0.08), -0.01, -0.02, 0.66, 0.74, 0.98), np(nk(0.4), 0.015, -0.05, 0.5, 0.56, 0.68), np(nk(0.7), 0.02, -0.05, 0.43, 0.48, 0.54), np(nk(0.95), 0.0, -0.03, 0.42, 0.44, 0.46), np(nk(1.1), 0.0, 0.0, 0.3, 0.3, 0.3)], o.c.m, 0.06,
    { cor: vao(10, 2.72), folga: W * 0.1, rel: soma(placas(10, W * 0.085, 2.25), calo(0.42, 1.25, 0.3, 0.35, W * 0.05)) });
  q0.bones[0].prims = [tronco, pesc, ...o.extra({ y, L, W, H, cab, nuca })];
  // pernas: ombro e coxa de músculo, canela seca, joelho e jarrete marcados, pata com dedo arqueado e garra curva
  const lr = o.lr, z3 = (v: V3, dx: number, dy: number, dz: number, w: number, f: number, b: number, n = 2): number[] => [v[0] + dx, v[1] + dy, v[2] + dz, lr * w, lr * f, lr * b, n], F: Partial<Forma> = { up: [0, 0, 1], cor: T.perna };
  if (q0.anat?.tipo === "quad") for (const q of q0.anat.pernas) {
    const s = q.s, h = q.hip, fr = q.frente;
    q.kn = fr ? [h[0] * 1.06, leg * 0.54, h[2] + 0.01] : [h[0] * 1.08, leg * 0.55, h[2] + lr * 0.75], q.an = fr ? [h[0] * 1.06, leg * 0.17, h[2] + lr * 0.12] : [h[0] * 1.08, leg * 0.2, h[2] - lr * 0.35];
    q0.bones[q.l].at = q.kn;
    const k = q.kn, a = q.an, X = a[0], Z = a[2] + lr * (fr ? 0.1 : 0.3), alto = y + H * 0.55 - h[1];
    q0.bones[q.u].prims = [fr
      ? forma([z3(h, -W * 0.18 * s, alto + H * 0.25, -lr * 0.3, 0.5, 0.7, 0.8), z3(h, 0, alto * 0.55, 0, 1.05, 1.45, 1.55), z3(h, lr * 0.12 * s, -leg * 0.02, 0, 1.18, 1.3, 1.45), z3(entre(h, k, 0.55), lr * 0.06 * s, 0, -lr * 0.05, 0.98, 0.98, 1.2), z3(k, 0, 0, 0, 0.8, 0.8, 1.05), z3(k, 0, -leg * 0.08, 0, 0.6, 0.6, 0.6)], o.c.m, 0.05, F)
      : forma([z3(h, -W * 0.2 * s, alto + H * 0.1, 0, 0.5, 0.9, 0.9), z3(h, 0, alto * 0.4, 0, 1.1, 1.75, 1.75), z3(h, lr * 0.16 * s, -leg * 0.06, lr * 0.1, 1.22, 1.75, 1.7), z3(entre(h, k, 0.6), lr * 0.06 * s, 0, 0, 1.0, 1.2, 1.35), z3(k, 0, 0, 0, 0.82, 0.86, 0.95), z3(k, 0, -leg * 0.08, 0, 0.6, 0.6, 0.6)], o.c.m, 0.05, F)];
    q0.bones[q.l].prims = [
      forma([z3(k, 0, leg * 0.06, 0, 0.6, 0.6, 0.6), z3(k, 0, 0, 0, 0.8, 0.84, 0.9), z3(entre(k, a, 0.32), lr * 0.04 * s, 0, -lr * 0.12, 0.84, 0.76, 1.05), z3(entre(k, a, 0.75), 0, 0, 0, 0.58, 0.58, 0.7), z3(a, 0, 0, 0, 0.62, 0.66, fr ? 0.72 : 0.9), z3([X, a[1] * 0.45, Z], 0, 0, 0, 0.7, 0.7, 0.6)], o.c.m, 0.03, F),
      ...(fr ? [] : [lamina([X, a[1] + lr * 0.1, a[2] - lr * 0.7], lr * 1.1, lr * 0.3, T.esp, -0.5)]),
      // palma e quatro dedos: sobe no nó e desce pra garra
      forma([[X, lr * 0.42, Z - lr * 0.75, lr * 0.5, lr * 0.3, lr * 0.3, 2.3], [X, lr * 0.46, Z, lr * 0.86, lr * 0.52, lr * 0.44, 2.4], [X, lr * 0.4, Z + lr * 0.75, lr * 0.95, lr * 0.4, lr * 0.38, 2.4], [X, lr * 0.34, Z + lr * 1.1, lr * 0.7, lr * 0.26, lr * 0.3, 2.2]], o.c.m, 0.03, { cor: T.pe }),
      ...[-1.5, -0.5, 0.5, 1.5].flatMap((i) => { const x = X + i * lr * 0.5, d = i * lr * 0.16, g = 1 - abs(i) * 0.12, z = Z + lr * (0.75 - abs(i) * 0.1); return [
        forma([[x, lr * 0.36, z, lr * 0.3, lr * 0.3, lr * 0.32, 2.2], [x + d * 0.5, lr * 0.52, z + lr * 0.5 * g, lr * 0.27, lr * 0.26, lr * 0.3, 2.2], [x + d, lr * 0.3, z + lr * 0.98 * g, lr * 0.25, lr * 0.22, lr * 0.24, 2.2]], T.pata, 0.012),
        forma([[x + d, lr * 0.34, z + lr * 0.9 * g, lr * 0.17, lr * 0.17, lr * 0.15], [x + d * 1.3, lr * 0.33, z + lr * 1.35 * g, lr * 0.12, lr * 0.12, lr * 0.1], [x + d * 1.5, lr * 0.05, z + lr * 1.8 * g, 0.004, 0.004, 0.004]], IV, 0.004)]; }),
    ];
  }
  const cd = cabDragao(o.c, o), nc = (v: V3): V3 => [cab[0] + v[0] * o.hs, cab[1] + v[1] * o.hs, cab[2] + v[2] * o.hs];
  q0.bones[1].prims = mvAll(grow(cd.cr, o.hs), cab), q0.fino = { ...q0.fino, 1: 0.58 }, q0.pele = [...(q0.pele ?? []), ...T.todos];
  if (q0.anat?.tipo === "quad") (q0.anat.mand = { at: nc(cd.dob), prims: mvAll(grow(cd.mand, o.hs), cab), abre: 1 }), (q0.anat.orelhas = undefined);
  const tx = q0.tex; q0.tex = (h) => (T.todos.includes(h) || tx(h) === 12 ? 15 : tx(h)), q0.dorso = 0.26;
  const d = articula(q0), J = d.juntas!.J, pes0 = d.juntas!.pesos, bones = d.bones, A: [number, number] = [12, 15], RB = Array.from({ length: o.nr }, (_, i) => 18 + i);
  // pescoço: mais duas juntas entre a nuca e a cabeça, e a pele dividida entre as três
  const pc = J.pescoco, n2 = bones.length, n3 = n2 + 1, nv: V3 = [0, cab[1] - nuca[1], cab[2] - nuca[2]], nl = nv[1] ** 2 + nv[2] ** 2;
  bones.push({ at: entre(nuca, cab, 0.36), parent: pc, prims: [] }, { at: entre(nuca, cab, 0.7), parent: n2, prims: [] }), d.juntas!.dono.push(-1, -1), (bones[1].parent = n3), (J.nk2 = n2), (J.nk3 = n3);
  d.juntas!.pesos = (g, x, yy, z) => { const l = pes0(g, x, yy, z); if (g !== 0) return l; const u = ((yy - nuca[1]) * nv[1] + (z - nuca[2]) * nv[2]) / nl, a = sm((u - 0.24) / 0.28), b = sm((u - 0.58) / 0.28); return l.flatMap(([i, w]): Peso[] => (i === pc ? [[pc, w * (1 - a)], [n2, w * a * (1 - b)], [n3, w * a * b]] : [[i, w]])); };
  const anda = d.anim, pe = o.peso ?? 1;
  d.anim = (p) => {
    anda(p);
    const { t, B, st, k, run } = p, id = p.id ?? 0, seg = p.s ?? 0, F = t / pe + id, q = st === "dead" ? sm(seg / 0.6) : 0, vivo = 1 - q, r = B[pc].rotation, mov = sm(run / 0.12), ira = st === "windup" ? sm(k * 1.2) : st === "strike" || st === "charge" ? 1 : 0, vi = max(-1, min(1, (p.vira ?? 0) / 4));
    // S: a base deita pra trás, o meio sobe, a ponta traz a cabeça pra frente. E uma onda lenta passa por ele o tempo todo
    const x = r.x, yy = r.y, zz = r.z, on = 0.045 * sin(F * 1.3) * vivo;
    E(B[pc], x * 0.5 - 0.2 * vivo + on, yy * 0.45, zz * 0.5), E(B[n2], x * 0.28 + 0.06 * vivo + 0.045 * sin(F * 1.3 - 0.8) * vivo + 0.16 * q, yy * 0.4 + 0.05 * sin(F * 0.7) * vivo + 0.14 * q, zz * 0.3), E(B[n3], x * 0.25 + 0.34 * vivo + 0.045 * sin(F * 1.3 - 1.6) * vivo + 0.2 * q, yy * 0.4 + 0.06 * sin(F * 0.7 - 0.8) * vivo + 0.16 * q, zz * 0.3);
    B[1].rotation.x += 0.04 * vivo;
    // asa: em repouso meio recolhida, respirando; na raiva abre e treme
    const mo = q * 0.9; asas(B, A, 0.1 + 0.1 * mov + 0.62 * ira, (0.05 * sin(F * 1.1) + 0.1 * mov * sin(p.phase * 2) + 0.2 * ira * sin(t * 9)) * vivo - 0.28 * mo);
    // rabo: pesado na base, solto na ponta
    RB.forEach((b, i) => { const u = i / o.nr; E(B[b], (0.03 * sin(F * 0.9 - i * 0.5) + (i > o.nr * 0.55 ? 0.07 : i < 2 ? 0.02 : -0.02)) * vivo - 0.05 * ira * (1 - u), (0.12 + 0.1 * u) * sin(F * 0.8 - i * 0.55) * vivo + 0.12 * mov * sin(p.phase - i * 0.6) - vi * 0.16 + 0.22 * q * (id % 2 ? 1 : -1) * u, 0); });
  };
  return { d, J, A, R: RB };
}
// abre: 0 fechada junto do corpo, 1 esticada. bate: pra cima (+) e pra baixo
const asas = (B: Pose["B"], A: [number, number], abre: number, bate: number) => { for (const [i, s] of [[A[0], 1], [A[1], -1]] as const) { const f = 1 - abre; E(B[i], -0.12 * f, 0.62 * f * s, (0.34 * f + 0.12 + bate) * s), E(B[i + 1], 0, 0.8 * f * s, (bate * 0.55 - 0.1 * f) * s), E(B[i + 2], 0, 0.62 * f * s, (bate * 0.5 - 0.16 * f) * s); } };
// chifre: `corte` = grossura que sobra na ponta quebrada
const corno = (p: V3[], r: number, cor: string, corte: number): Prim => { const n = p.length - 1, e = Array.from({ length: 6 }, (_, i) => mistura(cor, "#1e1816", i / 5)); return forma(p.map((v, i) => { const g = r * (corte ? 1 - (1 - corte) * (i / n) : max(0.05, 1 - (i / n) ** 1.5)); return [...v, g, g, g]; }), cor, 0.01, { folga: 0.006, rel: (t) => 0.0045 * (1 - t) * sin(t * 62), cor: (t) => (corte ? (t > 0.97 ? "#e8dcc4" : cor) : e[Math.round(max(0, min(1, (t - 0.55) / 0.35)) * 5)]) }); };
// cabeça de dragão: cunha curta e larga, sobrancelha de osso por cima do olho estreito, bico de ave de rapina na ponta, presa pra fora da
// boca fechada e uma coroa de espinhos na mandíbula. `velho`: um chifre quebrado e a cara riscada
function cabDragao(c: { m: string; l: string; d: string; eye: string }, o: { chifre: string; velho?: boolean }): { cr: Prim[]; mand: Prim[]; dob: V3 } {
  const { m, l, d } = c, md = mistura(m, d, 0.5), bo = "#3a0e10", os = mistura(d, "#000000", 0.2), dente = (a: V3, b: V3, k: number): Prim => cone(a, b, k, 0.003, IV, 0.003);
  const cr: Prim[] = [
    // crânio num contorno só: bochecha larga, aperto na frente do olho, focinho reto que incha na narina
    forma([[0, 0.05, -0.2, 0.07, 0.05, 0.07, 2], [0, 0.045, -0.13, 0.14, 0.095, 0.1, 2.1], [0, 0.04, -0.03, 0.172, 0.108, 0.1, 2.3], [0, 0.036, 0.06, 0.154, 0.1, 0.082, 2.4], [0, 0.03, 0.135, 0.108, 0.076, 0.066, 2.6], [0, 0.024, 0.2, 0.096, 0.058, 0.058, 2.8], [0, 0.022, 0.27, 0.108, 0.05, 0.056, 2.8], [0, 0.016, 0.318, 0.092, 0.042, 0.05, 2.6], [0, 0.006, 0.35, 0.056, 0.034, 0.036, 2.2]], m, 0.02,
      { folga: 0.02, rel: soma(calo(0.42, 1.75, 0.1, 0.3, 0.014), calo(0.7, 0.55, 0.16, 0.2, 0.007), calo(0.62, 1.25, 0.12, 0.3, -0.008)), cor: (t, a) => (abs(a) < 0.62 && t < 0.85 ? md : undefined) }),
    // ponta do focinho: arredondada, com a narina em fenda na lateral, puxada pra trás, e um esporão curto em cima
    cone([0, 0.055, 0.335], [0, 0.125, 0.325], 0.024, 0.004, os, 0.012), ...both((s) => [ell([0.05 * s, 0.046, 0.342], [0.03, 0.026, 0.042], md, 0.014), carve(ell([0.068 * s, 0.05, 0.362], [0.016, 0.009, 0.026], bo), 0.006), paint(ell([0.066 * s, 0.05, 0.36], [0.02, 0.011, 0.028], "#1c0a0a"))]),
    // olho de predador: os dois na FRENTE do crânio, olhando pra onde o focinho aponta, cada um na sua órbita debaixo de uma viga de osso
    // que desce pro meio da testa. Olho de lado é de cavalo
    ...both((s) => [carve(ell([0.1 * s, 0.074, 0.2], [0.043, 0.032, 0.045], DK), 0.012), ell([0.096 * s, 0.076, 0.146], [0.046, 0.037, 0.042], "#17100f", 0.002),
      ell([0.0965 * s, 0.075, 0.158], [0.039, 0.0285, 0.0395], c.eye, 0.001), cone([0.099 * s, 0.056, 0.184], [0.099 * s, 0.075, 0.1915], 0.0045, 0.0075, "#120806", 0), cone([0.099 * s, 0.075, 0.1915], [0.099 * s, 0.094, 0.184], 0.0075, 0.0045, "#120806", 0),
      cone([0.03 * s, 0.093, 0.225], [0.118 * s, 0.143, 0.15], 0.026, 0.034, os, 0.012), cone([0.118 * s, 0.143, 0.15], [0.17 * s, 0.172, 0.0], 0.034, 0.03, os, 0.012), cone([0.17 * s, 0.172, 0.0], [0.225 * s, 0.235, -0.13], 0.03, 0.004, os, 0.01),
      // pálpebra de baixo e o osso da face, que fecha a órbita por fora
      cone([0.07 * s, 0.036, 0.205], [0.142 * s, 0.048, 0.12], 0.016, 0.024, md, 0.012), cone([0.142 * s, 0.048, 0.12], [0.158 * s, 0.11, 0.08], 0.022, 0.024, md, 0.014),
      // leque de espinhos da bochecha
      ...([[0.13, 0.045, -0.05, 0.27, 0.085, -0.22, 0.036], [0.145, -0.01, -0.04, 0.29, -0.01, -0.2, 0.038], [0.135, -0.055, -0.02, 0.25, -0.1, -0.15, 0.032]] as const).map(([a, b, e, f, g, h, k]) => cone([a * s, b, e], [f * s, g, h], k, 0.004, os, 0.012))]),
    // chifres: um contorno só, com anéis de crescimento que somem na ponta
    ...both((s) => [corno(o.velho && s < 0 ? [[0.078 * s, 0.09, -0.02], [0.105 * s, 0.17, -0.1], [0.14 * s, 0.24, -0.2], [0.155 * s, 0.27, -0.25]] : [[0.078 * s, 0.09, -0.02], [0.11 * s, 0.19, -0.13], [0.165 * s, 0.27, -0.29], [0.19 * s, 0.35, -0.44], [0.17 * s, 0.47, -0.54]], 0.058, o.chifre, o.velho && s < 0 ? 0.6 : 0), corno([[0.11 * s, 0.075, -0.09], [0.18 * s, 0.11, -0.2], [0.225 * s, 0.17, -0.3], [0.225 * s, 0.24, -0.36]], 0.032, o.chifre, 0)]),
    // crista no meio da testa até o nariz
    ...[[0.115, 0.03, 0.075], [0.1, 0.11, 0.06], [0.08, 0.19, 0.046]].map(([y, z, h]) => cone([0, y, z], [0, y + h, z - h * 0.8], h * 0.42, 0.004, os, 0.008)),
    // boca por dentro e presas de cima: aparecem com ela fechada
    paint(ell([0, -0.05, 0.2], [0.07, 0.026, 0.17], bo)), ...both((s) => [dente([0.058 * s, -0.022, 0.338], [0.064 * s, -0.118, 0.345], 0.021), dente([0.08 * s, -0.026, 0.27], [0.084 * s, -0.082, 0.272], 0.0155), dente([0.079 * s, -0.026, 0.2], [0.084 * s, -0.1, 0.2], 0.0185), dente([0.086 * s, -0.028, 0.13], [0.09 * s, -0.08, 0.128], 0.015), dente([0.028 * s, -0.022, 0.372], [0.028 * s, -0.066, 0.378], 0.011)]),
    ...(o.velho ? [carve(cone([0.03, 0.12, 0.24], [0.13, 0.03, 0.17], 0.008, 0.012, m), 0.012), carve(cone([0.06, 0.11, 0.21], [0.15, 0.02, 0.12], 0.007, 0.011, m), 0.012)] : []),
  ];
  const mand: Prim[] = [
    forma([[0, -0.05, -0.08, 0.09, 0.05, 0.05, 2], [0, -0.068, 0.0, 0.128, 0.04, 0.062, 2.3], [0, -0.09, 0.1, 0.098, 0.028, 0.044, 2.4], [0, -0.092, 0.2, 0.076, 0.028, 0.038, 2.4], [0, -0.084, 0.275, 0.074, 0.03, 0.046, 2.4], [0, -0.076, 0.325, 0.04, 0.022, 0.032, 2]], m, 0.02, { cor: (_, a) => (abs(a) > 2.3 ? l : undefined) }),
    ...both((s) => [dente([0.07 * s, -0.062, 0.3], [0.082 * s, 0.03, 0.312], 0.02), dente([0.068 * s, -0.06, 0.235], [0.074 * s, -0.012, 0.236], 0.014), dente([0.074 * s, -0.06, 0.165], [0.08 * s, -0.006, 0.164], 0.0155), cone([0.085 * s, -0.09, 0.08], [0.13 * s, -0.17, 0.0], 0.03, 0.004, os, 0.01), cone([0.07 * s, -0.1, 0.19], [0.1 * s, -0.17, 0.12], 0.026, 0.004, os, 0.01)]),
    cone([0, -0.1, 0.32], [0, -0.21, 0.27], 0.036, 0.004, os, 0.012), paint(ell([0, -0.045, 0.17], [0.058, 0.03, 0.15], bo)), ell([0, -0.05, 0.16], [0.03, 0.014, 0.12], "#b8343a", 0.006), paint(ell([0, -0.04, 0.02], [0.06, 0.05, 0.05], "#ff6a1a")),
  ];
  // focinho curto e cabeça larga: aperta pra trás o que passa da testa
  const z = (v: number) => (v < 0.06 ? v : 0.06 + (v - 0.06) * 0.76), P = (v: V3): V3 => [v[0] * 1.14, v[1] * 1.04, z(v[2])], aperta = (l: Prim[]): Prim[] => l.map((q) => (q.kind === "cone" ? { ...q, a: P(q.a), b: P(q.b), q: undefined } : q.kind === "box" ? { ...q, c: P(q.c), h: [q.h[0] * 1.14, q.h[1] * 1.04, q.h[2] * (q.c[2] > 0.1 ? 0.78 : 1)] as V3, m: undefined } : q.kind === "ell" ? { ...q, c: P(q.c), r: [q.r[0] * 1.1, q.r[1] * 1.04, q.r[2] * (q.c[2] > 0.1 ? 0.8 : 1)] as V3 } : q) as Prim);
  return { cr: aperta(cr), mand: aperta(mand), dob: [0, -0.03, 0.0] };
}
// placas da barriga e do pescoço, espinhaço da nuca à garupa
const couraca = (n: number, c: { l: string; m: string; d: string }, alto: number) => ({ y, L, W, H, cab, nuca }: { y: number; L: number; W: number; H: number; cab: V3; nuca: V3 }): Prim[] => {
  const o: Prim[] = [], esp = mistura(c.d, "#000000", 0.2);
  void n;
  for (let i = 0; i < 6; i++) { const a = entre(nuca, cab, 0.08 + i * 0.155), t = i / 5, r = W * (0.72 - 0.26 * t); o.push(lamina([0, a[1] + r * 0.62, a[2] - r * 0.62 - 0.02], alto * (0.75 + 0.35 * sin(t * PI)), alto * 0.24, esp)); }
  for (let i = 0; i < 8; i++) { const z = L * 0.5 - i * L * 0.21; o.push(lamina([0, y + H * (1.1 - 0.02 * i), z], alto * (1.2 - abs(i - 2) * 0.08), alto * 0.32, esp)); }
  return o;
};
function dracoCinza(): Def {
  const c = { m: "#6e6066", l: "#c89478", d: "#3a3238", eye: "#ffd04a" };
  return dragao({ c, L: 0.5, W: 0.2, H: 0.19, leg: 0.48, lr: 0.085, neck: [0.36, 0.3, 0.135], hs: 1.16, asa: 1.35, rabo: 1.15, nr: 5, scale: 1.4, voxel: 0.0168, glow: "#2a0a00", mem: ["#9a4a34", "#5a2c2a"], placa: 0.14, chifre: "#b8a07a",
    extra: couraca(6, c, 0.12) }).d;
}
// ---- Dona Cinza: cinza em cima, brasa por baixo, a cara de quem não dorme há três anos
function donaCinza(): Def {
  const c = { m: "#625a60", l: "#b88a70", d: "#2c262c", eye: "#ffb01e" }, r = dado(23), CZ = "#b4acae";
  const { d, J, A, R } = dragao({ c, L: 0.68, W: 0.33, H: 0.31, leg: 0.7, lr: 0.148, neck: [0.5, 0.48, 0.2], hs: 1.62, asa: 2.15, rabo: 2.2, nr: 8, scale: 1.92, voxel: 0.025, glow: "#3a0e00", mem: ["#8a3428", "#481c1c"], placa: 0.25, peso: 1.8, chifre: "#a8957a", velho: true, brasa: true,
    extra: (q) => {
      const { y, L, W, H } = q;
      return [...couraca(8, c, 0.26)(q),
        // cinza assentada no lombo e nos ombros
        ...Array.from({ length: 12 }, () => { const x = (r() * 2 - 1) * W * 0.7; return paint(ell([x, y + H * 1.02, L * (0.7 - r() * 1.4)], [0.07 + r() * 0.07, 0.1, 0.08 + r() * 0.08], CZ)); }),
        // escamas grossas no ombro
        ...both((s) => [0, 1, 2].map((i) => forma([[W * (0.9 - i * 0.12) * s, y + H * (0.55 + i * 0.2), L * (0.6 - i * 0.2), 0.05, 0.05, 0.05], [W * (1.22 - i * 0.12) * s, y + H * (0.85 + i * 0.2), L * (0.5 - i * 0.2), 0.035, 0.035, 0.035], [W * (1.36 - i * 0.12) * s, y + H * (1.2 + i * 0.16), L * (0.34 - i * 0.2), 0.005, 0.005, 0.005]], mistura(c.d, "#000000", 0.2), 0.016)))];
    } });
  const { pescoco: pc, nk2: n2, nk3: n3, mand } = J;
  const abre = (v: (w: number, s: number, t: number) => [number, number]) => (p: Pose, w: number, s: number) => { const k = w * (s > 0.7 ? 1 - sm((s - 0.7) / 0.3) : 1), [a, b] = v(w, s, p.t); asas(p.B, A, lerp(0.15, a, k), b * k); };
  const acts: Record<string, Act> = {
    // ergue-se, abre as asas inteiras e ruge pro teto
    brado: { dur: 1.7, b: { [pc]: [[-0.75, 0, 0], [-0.9, 0, 0]], [n2]: [[-0.2, 0, 0], [-0.25, 0, 0]], [n3]: [[0.5, 0, 0], [-0.1, 0, 0]], 1: [[0.2, 0, 0], [-0.35, 0, 0]], [mand]: [[0.1, 0, 0], [0.75, 0, 0], [0.6, 0, 0]], 2: [[-0.7, 0, 0.1], [-0.9, 0, 0.12]], 3: [[0.9, 0, 0], [0.9, 0, 0]], 4: [[-0.7, 0, -0.1], [-0.9, 0, -0.12]], 5: [[0.9, 0, 0], [0.9, 0, 0]] }, tip: [-0.3, -0.34, -0.2], up: [0.12, 0.16, 0.05], wob: 0.02, f: abre((_w, _s, t) => [1.05, 0.35 + 0.12 * sin(t * 8)]) },
    // recolhe o pescoço em S e solta de lado
    mordida: { dur: 0.62, b: { [pc]: [[-0.85, 0.35, 0], [0.42, -0.3, 0], [0.25, -0.2, 0]], [n2]: [[-0.1, 0.35, 0], [0.32, -0.25, 0]], [n3]: [[0.75, 0.2, 0], [0.12, -0.25, 0]], 1: [[0.1, 0, 0.25], [-0.55, 0, -0.35], [-0.3, 0, -0.2]], [mand]: [[0.8, 0, 0], [0.02, 0, 0]] }, fwd: [-0.25, 0.42, 0.25] },
    // enche o peito (a barriga acende), e o sopro sai varrendo devagar
    sopro: { dur: 1.35, b: { [pc]: [[-0.95, 0, 0], [0.5, 0, 0], [0.45, 0, 0]], [n2]: [[-0.25, 0, 0], [0.2, 0, 0]], [n3]: [[0.9, 0, 0], [0.05, 0, 0]], 1: [[0.3, 0, 0], [-0.55, 0, 0], [-0.5, 0, 0]], [mand]: [[0.15, 0, 0], [0.8, 0, 0], [0.75, 0, 0]] }, tip: [-0.12, 0.05, 0], fwd: [-0.3, 0.2, 0.1], sq: [1.06, 0.98, 1], wob: 0.02, f: (p, w, s) => { abre(() => [0.75, 0.2])(p, w, s); if (s > 0) { const v = 0.34 * sin(s * 5.4 - 1.5) * (1 - sm((s - 0.75) / 0.25)); (p.B[n2].rotation.y += v), (p.B[n3].rotation.y += v); } } },
    // gira o corpo inteiro; o rabo vem por último, esticado
    cauda: { dur: 1.0, b: { [pc]: [[-0.2, 0.6, 0], [0.1, -0.6, 0]], [n3]: [[0.4, 0.4, 0], [0.4, -0.4, 0]] }, spin: [0.1, -0.92, -1], up: [-0.1, -0.05, 0], f: (p, w, s) => { const k = w * (s > 0.7 ? 1 - sm((s - 0.7) / 0.3) : 1), q = s > 0 ? min(1, s / 0.35) : 0; R.forEach((b, i) => (p.B[b].rotation.y = lerp(p.B[b].rotation.y, 0.2 * (1 - q) - 0.24 * q * (1 - i * 0.05), k), (p.B[b].rotation.x *= 1 - k * 0.7))); asas(p.B, A, 0.15 + 0.3 * k, 0.15 * k); } },
    // o queixo no chão, com o pescoço inteiro atrás
    queixo: { dur: 0.85, b: { [pc]: [[-1.15, 0, 0], [0.85, 0, 0], [0.8, 0, 0]], [n2]: [[-0.35, 0, 0], [0.35, 0, 0]], [n3]: [[0.4, 0, 0], [0.05, 0, 0]], 1: [[0.35, 0, 0], [-0.95, 0, 0], [-0.9, 0, 0]], [mand]: [[0.3, 0, 0], [0, 0, 0]] }, tip: [-0.2, 0.1, 0.05], fwd: [-0.15, 0.35, 0.25], up: [0.08, -0.12, -0.08], f: abre(() => [0.45, 0.25]) },
    voo: { dur: 0.95, b: { [pc]: [[0.15, 0, 0], [-0.3, 0, 0]], 2: [[0.5, 0, 0.1], [0.1, 0, 0.14]], 4: [[0.5, 0, -0.1], [0.1, 0, -0.14]], [mand]: [[0.2, 0, 0], [0.5, 0, 0]] }, up: [-0.15, -0.16, -0.05], tip: [0.05, -0.05, 0], f: abre((w, s, t) => [1.05, s > 0 ? -0.35 + 0.5 * s : 0.75 * sin(t * 11) * w]) },
    vendaval: { dur: 0.7, b: { [pc]: [[-0.6, 0, 0], [0.1, 0, 0]], [mand]: [[0.3, 0, 0], [0.5, 0, 0]] }, tip: [-0.18, 0.08, 0], f: abre((_w, s) => [1.05, s > 0 ? 0.8 - 1.5 * sm(s / 0.3) : 0.8]) },
    // empina e cospe pro teto
    chove: { dur: 1.2, b: { [pc]: [[-0.5, 0, 0], [-0.95, 0, 0]], [n2]: [[0, 0, 0], [-0.4, 0, 0]], [n3]: [[0.8, 0, 0], [-0.3, 0, 0]], 1: [[0.3, 0, 0], [-0.3, 0, 0]], [mand]: [[0.1, 0, 0], [0.8, 0, 0], [0.7, 0, 0]], 2: [[-0.6, 0, 0.1], [-1.0, 0, 0.12]], 3: [[0.8, 0, 0], [1.1, 0, 0]], 4: [[-0.6, 0, -0.1], [-1.0, 0, -0.12]], 5: [[0.8, 0, 0], [1.1, 0, 0]] }, tip: [-0.2, -0.42, -0.35], up: [0.05, 0.2, 0.15], wob: 0.02, f: abre((_w, _s, t) => [0.95, 0.3 + 0.1 * sin(t * 7)]) },
    // de parede a parede: a cabeça quase no chão, de um lado ao outro
    ponta: { dur: 1.3, b: { [pc]: [[-0.3, 0.75, 0], [0.55, -0.55, 0], [0.45, -0.75, 0]], [n2]: [[0, 0.5, 0], [0.2, -0.4, 0], [0.2, -0.5, 0]], [n3]: [[0.5, 0.4, 0], [0.05, -0.35, 0], [0.05, -0.4, 0]], 1: [[0, 0, 0], [-0.6, 0, 0]], [mand]: [[0.2, 0, 0], [0.8, 0, 0], [0.75, 0, 0]] }, fwd: [-0.2, 0.1, 0], wob: 0.02, f: abre(() => [0.85, 0.3]) },
  };
  return Object.assign(d, { acts, top: d.top * 1.02 });
}

const caldeira = (): Def => lizard({ c: "#b8502c", d: "#4a1c1a", l: "#f0b070", eye: "#fff0a0", L: 0.44, W: 0.2, H: 0.15, sn: 0.15, spots: BR, crest: "#e0a860", plates: "#8a5a3a", tail: 0.95, glow: "#7a1c00", scale: 1.42 });
void [add, chain, abs];

export const POCOS_BICHOS: Record<string, () => Def> = {
  foguista, "goblin-porta": comporta, "troll-carga": trollCarga, diabrete, "salamandra-caldeira": caldeira, "lacraia-ferro": lacraiaFerro, "draco-cinza": dracoCinza,
  "dois-turnos": doisTurnos, fornalho, "mil-rebites": milRebites, "dona-cinza": donaCinza,
};

import { calo, forma, soma } from "../forma";
import { carve, cone, ell, paint, ring, type Prim } from "../sculpt";
import { DK, E, IV, PI, abs, both, cos, dado, entre, max, mistura, sin, type Bone, type Def, type V3 } from "./base";
import { CHEFES_FERAS, mais } from "./chefes-feras";
import { thing } from "./coisas";
import { brasa, pe, type Pau } from "./floresta";
import { biped, bracelete, chifre, cinta, curva, furG, loin, mecha, ogre } from "./gigantes";
import { sm } from "./gestos4";
import { CO, FE, FED, LT, bota, gob, tubo } from "./goblins";
import { cacho, corSal, lapida, ponta } from "./salinas";

// Corpos da Subida do Passo (sim/data/passo.ts): o que desceu do alto quando a neve subiu, e o que gelou no lugar e continuou de serviço.
// Nenhum bicho de verdade. Rosto na frente, olho virado pra frente, contorno por forma.ts.
const FR: V3 = [0, 0, 1], RETO = { fac: 20, reto: true } as Partial<Prim>;
const NV = "#eef5fa", NVS = "#b4cadc", GC = "#9fd0ea", GD = "#3f7ca4", GL = "#eafaff";
const PEDRA: Pau = { c: "#8d93a0", d: "#4a4f5e", l: "#c6ccd6", rel: lapida, cor: corSal };
// neve assentada em cima de alguma coisa: monte baixo, com um tom de sombra por baixo
const neve = (p: V3, r: V3): Prim[] => [ell(p, r, NV, 0.02), ell([p[0] + r[0] * 0.25, p[1] - r[1] * 0.45, p[2] + r[2] * 0.2], [r[0] * 0.85, r[1] * 0.6, r[2] * 0.85], NVS, 0.02)];
// pingente de gelo pendurado
const pingo = (p: V3, L: number, r: number, i = 0): Prim => cone(p, [p[0], p[1] - L, p[2] + 0.004], r, 0.003, i % 2 ? GC : GL, 0.006);

// ================================================================= Goblin da Neve: roubou a roupa de todo mundo que passou, e vestiu junta
const goblin = (): Def => {
  const c = "#8fb2bc", d = "#456878", l = "#d6e6e2", CAS = "#8a4f38", CAE = "#54301f", PL = "#e6dcc8", PLS = "#b8a88c";
  const machado = (h: V3, k = 1, z0 = 0): Prim[] => [cone([h[0], h[1], h[2] - 0.12 * k + z0], [h[0], h[1], h[2] + 0.3 * k + z0], 0.0145 * k, 0.016 * k, "#8a6644", 0.003), forma([[h[0], h[1] + 0.012 * k, h[2] + 0.245 * k + z0, 0.012, 0.035 * k, 0.035 * k, 3], [h[0], h[1] + 0.07 * k, h[2] + 0.25 * k + z0, 0.0105, 0.05 * k, 0.05 * k, 2.6], [h[0], h[1] + 0.135 * k, h[2] + 0.255 * k + z0, 0.004, 0.092 * k, 0.092 * k, 2]], "#b8c4d2", 0.002, { up: FR, cor: (t) => (t > 0.84 ? "#f0f6fc" : undefined) }), ring([h[0], h[1], h[2] + 0.2 * k + z0], 0.0165 * k, 0.007 * k, CO, 0.002)];
  return gob({
    c, d, l, oficio: "joga", hs: 1.44, T: [0.215, 0.37, 0.165], belly: 0.12, scale: 1.2, glow: "#02080c",
    cara: { c, d, l, olho: "#ffb43a", orelha: 0.92, nariz: 1.15, bravo: 1, rasgo: true, topo: (y) => [
      // capuz de pele, com a borda felpuda em volta da cara e um dente pendurado
      forma([[0, y + 0.12, -0.1, 0.17, 0.09, 0.1], [0, y + 0.2, -0.07, 0.172, 0.12, 0.12], [0, y + 0.28, -0.05, 0.13, 0.1, 0.11], [0, y + 0.335, -0.09, 0.06, 0.05, 0.06], [0, y + 0.35, -0.17, 0.022, 0.022, 0.022]], CAS, 0.014, { up: FR, rel: (t, a) => 0.005 * sin(a * 7 + t * 5), folga: 0.008, cor: (_t, a) => (abs(a) > 3.02 ? CAE : undefined) }),
      ...Array.from({ length: 15 }, (_, i) => { const a = -1.95 + (i / 14) * 3.9, q: V3 = [sin(a) * 0.16, y + 0.12 + cos(a) * 0.135, 0.035 - abs(a) * 0.035]; return cone(q, [q[0] * 1.24, q[1] + cos(a) * 0.05, q[2] + 0.05], 0.034, 0.01, i % 2 ? PL : PLS, 0.018); }),
      ...both((s) => [cone([0.115 * s, y + 0.02, 0.05], [0.1 * s, y - 0.09, 0.105], 0.012, 0.01, CAE, 0.004)]),
      ...[-0.05, 0.02, 0.07].map((x, i) => pingo([x, y - 0.075, 0.118 - abs(x) * 0.3], 0.05 + (i % 2) * 0.03, 0.013, i)),
    ] },
    body: (g) => [
      // casaco acolchoado, com a costura em gomos, gola de pele, manta de xadrez e o cinto de machados
      forma([[0, g.hip - 0.1, 0, g.W * 1.24, g.D * 1.4, g.D * 1.3], [0, g.hip + 0.06, 0, g.W * 1.22, g.D * 1.46, g.D * 1.26], [0, g.sh - 0.14, 0, g.W * 1.2, g.D * 1.34, g.D * 1.28], [0, g.sh + 0.02, 0, g.W * 1.08, g.D * 1.12, g.D * 1.16], [0, g.sh + 0.085, 0, g.W * 0.5, g.D * 0.6, g.D * 0.66]], CAS, 0.014, { up: FR, rel: (t) => 0.012 * abs(sin(t * 13)) - 0.004, folga: 0.012, cor: (t, a) => (abs(sin(t * 13)) < 0.16 || abs(a) < 0.05 ? CAE : undefined) }),
      ...furG(g.sh + 0.1, g.W * 0.92, g.D * 1.0, PL, PLS, 13, 0.1), ...Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * 2 * PI; return cone([sin(a) * g.W * 1.08, g.hip - 0.085, cos(a) * g.D * 1.16], [sin(a) * g.W * 1.2, g.hip - 0.15, cos(a) * g.D * 1.3], 0.036, 0.012, i % 2 ? PL : PLS, 0.016); }),
      ...((z) => [ring([0, g.hip + 0.1, 0], g.W * 1.22, 0.022, CO, 0.004, { sz: z / (g.W * 1.22) } as Partial<Prim>), ell([0, g.hip + 0.1, z + 0.022], [0.034, 0.03, 0.012], LT, 0.003)])(g.D * 1.44), ...cinta({ ...g, em: (x, y, tras) => { const q = g.em(x, y, tras); return [q[0], q[1], (tras ? -1 : 1) * g.D * (tras ? 1.32 : 1.44)]; } }, [[-g.W * 0.72, g.sh + 0.03], [0, g.sh - 0.16], [g.W * 0.78, g.hip + 0.12]], 0.017, CO),
      // nas costas: a trouxa e dois machados de reserva
      ell([0, g.sh - 0.09, -g.D * 1.55], [0.13, 0.115, 0.085], "#6a7a52", 0.02), ring([0, g.sh - 0.09, -g.D * 1.55], 0.1, 0.012, CO, 0.004), ...both((s) => machado([0.09 * s, g.sh + 0.02, -g.D * 1.7], 0.85).map((q) => q)), ...neve([0, g.sh + 0.03, -g.D * 1.5], [0.1, 0.035, 0.07]),
    ],
    arms: (_s, a, e, h) => [bracelete(a, e, 0.0, 1.0, 0.09, 0.08, CAS, 0.02), bracelete(e, h, -0.05, 0.72, 0.08, 0.076, CAS, 0.012), ring(entre(e, h, 0.74), 0.07, 0.026, PL, 0.012)],
    legs: (s, k, f) => [...bota("#6a4a34", 0.082)(s, k, f), ring([f[0], f[1] + 0.13, f[2]], 0.08, 0.026, PL, 0.012), cone([f[0], f[1] + 0.03, f[2] - 0.05], [f[0], f[1] + 0.03, f[2] + 0.13], 0.066, 0.056, "#6a4a34", 0.02)],
    R: (h) => machado(h, 1.12),
  });
};

// ================================================================= Ogro da Serra: a testa virou pedra de tanto bater em porta
const ogro = (): Def => {
  const c = "#7f93a8", d = "#40536a", l = "#c4d0d6", PL = "#ddd2be", PLS = "#a08c70", OS = "#d8ccb0";
  return biped({
    c, d, l, belly: 0.6, T: [0.4, 0.66, 0.29], leg: 0.47, lr: 0.14, arm: [0.8, 0.165, 0.13], hand: 0.15, neck: 0.2, hs: 1.12, scale: 1.42, voxel: 0.0205, fino: { 2: 0.62 }, top: 1.55, verruga: 4,
    head: (y) => [...ogre(c, d, l, { tusk: 1.05, ear: 0.9, nose: 1.1, eye: "#fff0c0", iris: "#3a8ac0" })(y),
      ...both((s) => [carve(ell([0.07 * s, y + 0.122, 0.19], [0.036, 0.024, 0.03], d), 0.008), paint(ell([0.07 * s, y + 0.12, 0.165], [0.044, 0.031, 0.05], "#2c3a4c")), ell([0.067 * s, y + 0.119, 0.15], [0.029, 0.021, 0.018], "#ffeeb8", 0.001), paint(ell([0.067 * s, y + 0.119, 0.17], [0.029, 0.021, 0.04], "#ffeeb8")), paint(ell([0.063 * s, y + 0.118, 0.18], [0.012, 0.016, 0.04], "#2f7ab4"))]),
      // a placa da testa: casco de osso, rachado, com dois tocos de chifre que nunca cresceram
      forma([[0, y + 0.2, 0.152, 0.1, 0.018, 0.02, 2.6], [0, y + 0.23, 0.135, 0.142, 0.034, 0.03, 2.5], [0, y + 0.285, 0.07, 0.146, 0.042, 0.04, 2.4], [0, y + 0.31, -0.02, 0.118, 0.034, 0.04, 2.2], [0, y + 0.295, -0.1, 0.07, 0.024, 0.03, 2]], OS, 0.012, { up: [0, 0.6, 0.8], rel: (t, a) => 0.006 * sin(t * 17 + a * 3) - (abs(a - 0.35 + 0.3 * sin(t * 9)) < 0.05 ? 0.012 : 0), folga: 0.008, cor: (t, a) => (abs(a - 0.35 + 0.3 * sin(t * 9)) < 0.06 ? "#6a5a48" : sin(t * 17 + a * 3) < -0.7 ? "#b4a484" : undefined) }),
      ...both((s) => chifre([[0.11 * s, y + 0.27, 0.06], [0.185 * s, y + 0.32, 0.09], [0.225 * s, y + 0.4, 0.09]], 0.05, "#b8a88a", "#7a6a56", 7, 0.7)),
      // barba trançada, com o gelo da própria respiração
      ...[-2, -1, 0, 1, 2].flatMap((i) => mecha([[i * 0.045, y - 0.08, 0.14 - abs(i) * 0.02], [i * 0.055, y - 0.17, 0.17 - abs(i) * 0.02], [i * 0.05, y - 0.27 + abs(i) * 0.03, 0.15]], 0.034, 0.012, i % 2 ? "#e4e8ec" : "#b8c4d0", 5)), ...[-1, 1].map((i) => pingo([i * 0.07, y - 0.12, 0.17], 0.12, 0.018, i + 1)), pingo([0, y - 0.24, 0.17], 0.1, 0.02),
    ],
    body: (g) => [...loin("#7a5c44", "#4a3628")(g), ...furG(g.sh + 0.1, g.W * 1.04, g.D * 1.05, PL, PLS, 15, 0.24).filter((_, i) => cos((i / 15) * 2 * PI) < 0.55), ...furG(g.sh + 0.15, g.W * 0.86, g.D * 0.85, "#f2ead8", PL, 13, 0.15).filter((_, i) => cos((i / 13) * 2 * PI) < 0.35),
      // corda de carregar carroça atravessada no peito, com a argola de ferro, e uma roda nas costas
      ...cinta(g, [[g.W * 0.72, g.sh + 0.02], [0, g.sh - 0.26], [-g.W * 0.66, g.hip + 0.12]], 0.036, "#b89a68"), ...cinta(g, [[g.W * 0.66, g.sh - 0.05], [-0.03, g.sh - 0.33], [-g.W * 0.7, g.hip + 0.06]], 0.03, "#9a7c4e"), ...((q) => [ring([q[0], q[1], q[2] + 0.05], 0.058, 0.018, FED, 0.003)])(g.em(0.02, g.sh - 0.28)),
      ...((x: number, y: number, z: number, r: number) => [...Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 2 * PI, b = ((i + 1) / 16) * 2 * PI; return cone([x + sin(a) * r, y + cos(a) * r, z], [x + sin(b) * r, y + cos(b) * r, z], 0.036, 0.036, i % 4 ? "#7a5a3c" : "#5e432c", 0.004); }), ...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * 2 * PI + 0.2; return cone([x, y, z], [x + sin(a) * r, y + cos(a) * r, z], 0.024, 0.02, "#8a6a48", 0.004); }), ell([x, y, z], [0.07, 0.07, 0.05], "#5e432c", 0.004), ...neve([x, y + r + 0.02, z], [0.13, 0.036, 0.05])])(0, g.sh - 0.16, -g.D * 1.38, 0.26),
    ],
    arms: (s, _a, e, h) => [bracelete(e, h, 0.4, 0.9, 0.158, 0.146, PLS, 0.012), ...[0.45, 0.88].map((t) => ring(entre(e, h, t), 0.15, 0.03, PL, 0.014)), ...(s > 0 ? [ring(entre(e, h, 0.66), 0.158, 0.018, FED, 0.003)] : [])],
    legs: (_s, k, f) => [bracelete(k, f, 0.25, 0.95, 0.142, 0.15, PLS, 0.012), ring(entre(k, f, 0.24), 0.142, 0.032, PL, 0.014)],
    pelo: { cols: [c, d], n: 20, len: 0.09, r: 0.026, flow: [0, -1, -0.1], cor: [c, mistura(c, l, 0.4), d], ossos: [3, 5] },
    jeito: { modo: "punho", peso: 1.5, manias: ["ombro", "fareja", "peito"] },
  });
};

// ================================================================= Garra-Branca: demônio da neve. Andava em pé antes de ter gente
const garra = (): Def => {
  const c = "#dfe9f0", d = "#7d98b0", l = "#ffffff", P = "#4e6076", PD = "#2a3444", r = dado(31);
  const osso = (pts: number[][], k = 0.02, rel?: (t: number, a: number) => number, cor = "#e8dfca") => forma(pts, cor, k, { up: FR, rel, folga: 0.012 });
  const b = biped({
    c, d, l, peludo: true, T: [0.27, 0.6, 0.19], leg: 0.58, lr: 0.095, arm: [0.98, 0.115, 0.082], hand: 0.12, garra: 0.17, neck: 0.24, hs: 1.24, scale: 1.34, voxel: 0.0182, fino: { 2: 0.55, 4: 0.75, 6: 0.75 }, top: 1.6, glow: "#040c14", pele: [c, l, "#c2d4e2", d],
    pelo: [{ cols: [c, l, "#c2d4e2", d], n: 80, len: 0.17, r: 0.036, flow: [0, -1, -0.25], cor: [l, c, "#c8d8e4", "#a8c0d2"], ossos: [1], sai: 0.32 }, { cols: [c, l, "#c2d4e2", d], n: 26, len: 0.13, r: 0.032, flow: [0, -1, -0.2], cor: [l, c, "#c8d8e4"], ossos: [3, 4, 5, 6, 7, 8, 9, 10], sai: 0.3 }],
    head: (y) => [
      // cara de osso: máscara comprida, sem lábio, com a mandíbula solta e dente demais
      osso([[0, y - 0.14, 0.12, 0.034, 0.036, 0.03], [0, y - 0.08, 0.11, 0.066, 0.066, 0.06], [0, y - 0.01, 0.085, 0.082, 0.078, 0.08], [0, y + 0.07, 0.05, 0.11, 0.096, 0.1], [0, y + 0.15, 0.02, 0.122, 0.1, 0.12], [0, y + 0.22, -0.03, 0.09, 0.072, 0.1]], 0.024, soma(calo(0.42, 0.75, 0.1, 0.3, -0.026), calo(0.62, 0.7, 0.09, 0.35, 0.02), calo(0.2, 0, 0.1, 0.25, 0.008))),
      ...both((s) => [carve(forma([[0.024 * s, y + 0.062, 0.17, 0.02, 0.018, 0.02], [0.064 * s, y + 0.082, 0.145, 0.034, 0.028, 0.03], [0.1 * s, y + 0.11, 0.09, 0.016, 0.018, 0.018]], P) as unknown as Prim, 0.008), paint(forma([[0.02 * s, y + 0.06, 0.14, 0.03, 0.026, 0.028], [0.064 * s, y + 0.082, 0.12, 0.044, 0.036, 0.04], [0.104 * s, y + 0.11, 0.07, 0.022, 0.024, 0.024]], "#14202e") as unknown as Prim), ell([0.06 * s, y + 0.08, 0.13], [0.026, 0.021, 0.02], "#5ad0ff", 0.001), paint(ell([0.06 * s, y + 0.08, 0.15], [0.026, 0.02, 0.05], "#5ad0ff")), paint(ell([0.058 * s, y + 0.083, 0.16], [0.011, 0.012, 0.04], "#f0fdff")), carve(ell([0.017 * s, y + 0.008, 0.18], [0.0105, 0.024, 0.03], P), 0.004), paint(ell([0.017 * s, y + 0.008, 0.16], [0.014, 0.028, 0.03], "#14202e")),
        // sobrancelha de osso em V
        cone([0.012 * s, y + 0.108, 0.158], [0.11 * s, y + 0.158, 0.09], 0.024, 0.02, "#f4ecd8", 0.014)]),
      carve(forma([[-0.08, y - 0.03, 0.12, 0.012, 0.018, 0.018], [0, y - 0.064, 0.18, 0.02, 0.036, 0.036], [0.08, y - 0.03, 0.12, 0.012, 0.018, 0.018]], P) as unknown as Prim, 0.006), paint(forma([[-0.086, y - 0.028, 0.1, 0.018, 0.024, 0.024], [0, y - 0.064, 0.155, 0.03, 0.044, 0.044], [0.086, y - 0.028, 0.1, 0.018, 0.024, 0.024]], "#1a2434") as unknown as Prim),
      ...Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1, x = u * 0.07, z = 0.176 - u * u * 0.045, yy = y - 0.062 + u * u * 0.03; return [cone([x, yy + 0.036, z], [x, yy - (i % 2 ? 0.022 : 0.0), z + 0.008], 0.0105, 0.0015, "#ffffff", 0.002), ...(i % 2 ? [] : [cone([x, yy - 0.04, z - 0.004], [x, yy + 0.004, z + 0.006], 0.01, 0.0015, "#ffffff", 0.002)])]; }).flat(),
      // galhada de gelo, que sobe e fecha feito coroa
      ...both((s) => [...tubo([[0.08 * s, y + 0.2, -0.0], [0.17 * s, y + 0.32, -0.06], [0.2 * s, y + 0.47, -0.07], [0.13 * s, y + 0.6, -0.01]], 9, (t) => 0.036 * (1 - 0.85 * t) + 0.003, "#8ccdea", 0.01), ...ponta([0.165 * s, y + 0.33, -0.06], [0.3 * s, y + 0.4, -0.03], 0.024, 0, GC), ...ponta([0.195 * s, y + 0.45, -0.07], [0.29 * s, y + 0.55, -0.08], 0.018, 1, GC)]),
      // juba: começa atrás da máscara e desce pelas costas
      ...Array.from({ length: 24 }, (_, i) => { const a = -2.2 + (i / 23) * 4.4, k = r() * 0.05; return cone([sin(a) * 0.105, y + 0.1 + cos(a) * 0.1, -0.03], [sin(a) * (0.21 + k), y + 0.05 + cos(a) * (0.17 + k), -0.13 - k], 0.05, 0.006, [l, c, "#c2d4e2"][i % 3], 0.022); }), ...Array.from({ length: 9 }, (_, i) => cone([(i - 4) * 0.026, y + 0.02 - (i % 3) * 0.05, -0.09], [(i - 4) * 0.045, y - 0.12 - (i % 3) * 0.06, -0.2], 0.05, 0.006, [c, l, d][i % 3], 0.022)),
    ],
    body: (g) => [
      // peito descarnado: a pele azulada e a costela aparecem no meio do pelo
      ell([0, g.sh - 0.16, g.D * 0.74], [g.W * 0.5, 0.19, g.D * 0.42], P, 0.02), ...[0, 1, 2, 3].flatMap((i) => both((s) => tubo([[0.016 * s, g.sh - 0.05 - i * 0.062, g.D * 1.12], [g.W * 0.34 * s, g.sh - 0.075 - i * 0.066, g.D * 1.04], [g.W * 0.56 * s, g.sh - 0.05 - i * 0.066, g.D * 0.76]], 5, () => 0.013, mistura(P, "#a8b8c8", 0.55), 0.012))),
      ...[0, 1, 2, 3, 4].flatMap((i) => ponta([0, g.sh + 0.03 - i * 0.1, -g.D * 0.8], [0, g.sh + 0.2 - i * 0.085, -g.D * 1.9 + i * 0.04], 0.042 - i * 0.004, i, GC)),
    ],
    arms: (_s, _a, _e, h) => [ell([h[0], h[1] + 0.01, h[2]], [0.07, 0.075, 0.08], P, 0.02)],
    legs: (_s, _k, f) => [ell([f[0], 0.055, f[2] + 0.05], [0.09, 0.05, 0.13], PD, 0.02)],
    jeito: { modo: "macaco", peso: 0.85, manias: ["coca", "fareja", "espia", "estala"] },
  });
  return b;
};

// ================================================================= Gárgula do Passo: calha de capela que cansou de cuspir chuva
const asa = (s: number, y: number, z: number, L: number, c: string, m: string, bk: string): Bone[] => {
  const a: V3 = [0.09 * s, y, z], b: V3 = [0.42 * L * s, y + 0.34 * L, z - 0.1], e: V3 = [1.0 * L * s, y + 0.2 * L, z - 0.3 * L], p1: V3 = [0.86 * L * s, y - 0.2 * L, z - 0.36 * L], p2: V3 = [0.6 * L * s, y - 0.34 * L, z - 0.36 * L], p3: V3 = [0.34 * L * s, y - 0.36 * L, z - 0.3 * L];
  return [
    { at: a, parent: 1, prims: [...tubo([a, [0.24 * L * s, y + 0.24 * L, z - 0.03], b], 5, (t) => 0.046 - 0.016 * t, c, 0.012), cone(b, [b[0] + 0.02 * s, b[1] + 0.15, b[2] + 0.05], 0.02, 0.003, IV, 0.006)], sheet: { pts: [a, b, p3, [0.12 * s, y - 0.2, z - 0.12]], color: m, back: bk } },
    { at: b, parent: 0, prims: [...tubo([b, [0.74 * L * s, y + 0.35 * L, z - 0.2 * L], e], 5, (t) => 0.028 - 0.019 * t, c, 0.008), ...[p1, p2, p3].map((q) => cone(b, q, 0.017, 0.006, c, 0.006))], sheet: { pts: [b, e, [0.95 * L * s, y - 0.02 * L, z - 0.32 * L], p1, [0.72 * L * s, y - 0.2 * L, z - 0.34 * L], p2, [0.46 * L * s, y - 0.28 * L, z - 0.31 * L], p3], color: m, back: bk } },
  ];
};
const gargula = (): Def => {
  const c = PEDRA.c, d = PEDRA.d, l = PEDRA.l, liq = "#7a9a72";
  const pd = (pts: number[][], k = 0.03, cor = c, rel?: (t: number, a: number) => number) => forma(pts, cor, k, { up: FR, rel, folga: 0.012 });
  const b = biped({
    c, d, l, T: [0.26, 0.48, 0.2], leg: 0.44, lr: 0.092, arm: [0.66, 0.1, 0.082], hand: 0.105, garra: 0.075, neck: 0.18, hs: 1.3, scale: 1.3, voxel: 0.0168, fino: { 2: 0.55 }, top: 1.3, verruga: 0, couro: 9, belly: 0.1, tex: { [c]: 9, [d]: 9, [l]: 9 }, glow: "#060a10",
    head: (y) => [
      pd([[0, y - 0.1, 0.115, 0.06, 0.05, 0.045, 2.5], [0, y - 0.03, 0.12, 0.09, 0.082, 0.08, 2.4], [0, y + 0.05, 0.075, 0.118, 0.112, 0.11], [0, y + 0.14, 0.03, 0.13, 0.108, 0.125], [0, y + 0.22, -0.02, 0.09, 0.07, 0.09]], 0.03, c, calo(0.48, 0.8, 0.1, 0.3, 0.02)),
      // focinho curto e largo, beiço arregaçado, a bica por onde a água saía
      pd([[0, y + 0.1, 0.14, 0.022, 0.026, 0.02], [0, y + 0.06, 0.175, 0.032, 0.03, 0.026], [0, y + 0.03, 0.185, 0.046, 0.022, 0.022]], 0.02, mistura(c, l, 0.4)), ...both((s) => [paint(ell([0.022 * s, y + 0.026, 0.21], [0.013, 0.009, 0.02], "#2a2e3a"))]),
      carve(ell([0, y - 0.035, 0.2], [0.066, 0.036, 0.06], d), 0.01), paint(ell([0, y - 0.035, 0.17], [0.074, 0.044, 0.08], "#1e2230")), ...[-0.05, -0.03, 0.03, 0.05].map((x, i) => cone([x, y - 0.004, 0.186 - abs(x) * 0.3], [x * 1.02, y - (i % 3 ? 0.034 : 0.052), 0.196 - abs(x) * 0.3], 0.0115, 0.002, IV, 0.002)), ...both((s) => [cone([0.04 * s, y - 0.066, 0.18], [0.047 * s, y - 0.014, 0.19], 0.013, 0.002, IV, 0.002)]),
      ...both((s) => [carve(ell([0.062 * s, y + 0.105, 0.165], [0.042, 0.03, 0.04], d), 0.01), paint(ell([0.062 * s, y + 0.105, 0.14], [0.05, 0.037, 0.05], "#20242f")), ell([0.06 * s, y + 0.104, 0.128], [0.031, 0.023, 0.02], "#ffc83a", 0.001), paint(ell([0.06 * s, y + 0.104, 0.15], [0.031, 0.023, 0.04], "#ffc83a")), paint(ell([0.057 * s, y + 0.105, 0.16], [0.008, 0.02, 0.04], "#2a1606")), cone([0.014 * s, y + 0.137, 0.17], [0.13 * s, y + 0.2, 0.075], 0.026, 0.024, d, 0.012)]),
      // orelha de morcego de pedra, uma quebrada; chifre curto
      ...both((s) => [forma([[0.115 * s, y + 0.11, 0.0, 0.03, 0.045, 0.045], [0.2 * s, y + 0.2, -0.03, 0.02, 0.05, 0.05], [(s > 0 ? 0.24 : 0.3) * s, y + (s > 0 ? 0.24 : 0.31), -0.07, s > 0 ? 0.018 : 0.006, s > 0 ? 0.034 : 0.008, s > 0 ? 0.034 : 0.008]], c, 0.016, { up: FR })]), ...both((s) => chifre([[0.07 * s, y + 0.21, 0.02], [0.1 * s, y + 0.31, -0.02], [0.08 * s, y + 0.38, -0.1]], 0.036, d, "#2e323e", 7, 0.5)),
      ...neve([0, y + 0.245, -0.03], [0.07, 0.026, 0.07]),
    ],
    body: (g) => [
      // peito de laje, racha antiga, musgo e o pingente que ainda goteja
      pd([[0, g.hip + 0.02, 0.01, g.W * 0.72, g.D * 0.9, g.D * 0.8], [0, g.hip + 0.2, 0.01, g.W * 0.82, g.D * 1.0, g.D * 0.9], [0, g.sh - 0.08, 0.01, g.W * 1.1, g.D * 1.08, g.D * 1.02], [0, g.sh + 0.05, 0, g.W * 0.95, g.D * 0.8, g.D * 0.9]], 0.04, c, soma(calo(0.72, 0.42, 0.18, 0.38, 0.03), calo(0.5, 0, 0.3, 0.08, -0.016))),
      ...[[[0.04, 0.02], [0.1, -0.1], [0.05, -0.2], [0.12, -0.3]], [[0.1, -0.1], [0.19, -0.13]]].flatMap((q) => q.slice(1).map((v, i) => { const A = g.em(q[i][0], g.sh + q[i][1]), B = g.em(v[0], g.sh + v[1]); return paint(cone([A[0], A[1], A[2] + 0.02], [B[0], B[1], B[2] + 0.02], 0.012, 0.009, "#2e3240", 0)); })),
      ...both((s) => [...neve([g.W * 0.86 * s, g.sh + 0.1, -0.02], [0.1, 0.034, 0.1])]), ell([g.W * 0.5, g.sh - 0.02, g.D * 0.9], [0.06, 0.05, 0.03], liq, 0.02), ell([-g.W * 0.4, g.hip + 0.14, g.D * 0.9], [0.05, 0.06, 0.03], liq, 0.02),
      // saiote de pedra talhada
      ...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 2 * PI; return forma([[sin(a) * g.W * 0.78, g.hip + 0.06, cos(a) * g.D * 0.9, 0.07, 0.028, 0.028, 3], [sin(a) * g.W * 0.98, g.hip - 0.14, cos(a) * g.D * 1.12, 0.062, 0.022, 0.022, 3]], i % 2 ? d : mistura(c, d, 0.4), 0.006, { up: [sin(a), 0, cos(a)] }); }),
    ],
    arms: (s, _a, e, h) => [bracelete(e, h, 0.45, 0.85, 0.098, 0.092, d, 0.01), pingo([entre(e, h, 0.2)[0] + 0.02 * s, entre(e, h, 0.2)[1] - 0.05, 0], 0.13, 0.022, 0), pingo([entre(e, h, 0.5)[0], entre(e, h, 0.5)[1] - 0.06, 0], 0.09, 0.018, 1)],
    jeito: { modo: "macaco", peso: 0.9, manias: ["coca", "espia", "estala"] },
    mais: () => [...asa(1, 0.86, -0.15, 0.95, c, "#6a7284", "#3e4454"), ...asa(-1, 0.86, -0.15, 0.95, c, "#6a7284", "#3e4454")],
  });
  b.bones[12].parent = 11, b.bones[14].parent = 13;
  return mais(b, { extra: ({ t, st, k, s, run, B }) => {
    // de pé, a asa fecha nas costas; armando o mergulho ela abre inteira; morta, despenca
    const morto = st === "dead" ? sm((s ?? 0) / 0.5) : 0, ira = st === "windup" ? sm(k * 1.4) : st === "strike" || st === "charge" ? 1 : 0, bate = sin(t * (3 + ira * 13)) * (0.04 + 0.34 * ira) * (1 - morto), fe = (1 - ira) * (0.85 - 0.25 * run);
    for (const [i, q] of [[11, 1], [13, -1]] as const) E(B[i], 0.15 * fe, (0.75 * fe + 0.35 * morto) * q, (-0.25 * fe + 0.3 * ira + bate - 0.7 * morto) * q), E(B[i + 1], 0, (0.9 * fe + 0.5 * morto) * q, (bate * 0.8 - 0.25 * fe) * q);
  } });
};

// ================================================================= Sineiro de Gelo: o sino que ele tocava gelou em volta dele
const sineiro = (): Def => {
  const BZ = "#b8853c", BZD = "#6a4420", BZL = "#ecc678", HB = "#5a6e8c", HD = "#2c3a54", HL = "#a4bcd4";
  // braço em dois ossos: ombro e cotovelo. O antebraço leva a mão e o que ela segura
  const braco = (s: number): [Bone, Bone] => { const a: V3 = [0.17 * s, 1.13, 0.0], q = curva([a, [0.33 * s, 1.0, 0.08], [0.35 * s, 0.98, 0.28], [0.24 * s, 1.08, 0.44]], 9), m = q[9], manga = (de: number, ate: number): Prim => forma(q.slice(de, ate).map((v, k) => { const i = k + de; return [...v, 0.062 + i * 0.004, 0.062 + i * 0.002, 0.062 + i * 0.014]; }), HB, 0.02, { rel: (t, u) => 0.007 * sin(u * 5 + (de + t * (ate - de - 1)) * 0.9), folga: 0.01, cor: (t, u) => (ate > 9 && t > 0.88 ? HL : sin(u * 5 + (de + t * (ate - de - 1)) * 0.9) < -0.8 ? HD : undefined) }); return [{ at: a, parent: 0, prims: [
manga(0, 6), pingo([q[4][0], q[4][1] - 0.06, q[4][2]], 0.14, 0.02, s),
  ] }, { at: q[5], parent: s > 0 ? 1 : 2, prims: [
    manga(5, 10), paint(ell([m[0], m[1] - 0.05, m[2] + 0.07], [0.06, 0.09, 0.05], "#101828")),
    ...tubo([[q[8][0], q[8][1] + 0.01, q[8][2]], [m[0], m[1] + 0.01, m[2] + 0.07]], 2, () => 0.036, "#a8d8ee", 0.01), ...[-1, 0, 1, 2].flatMap((i) => tubo([[m[0] + i * 0.017 * s, m[1] - 0.005, m[2] + 0.06], [m[0] + i * 0.03 * s, m[1] - 0.005, m[2] + 0.13], [m[0] + i * 0.03 * s, m[1] - 0.06, m[2] + 0.17]], 4, (t) => 0.021 * (1 - 0.7 * t), GL, 0.004)),
    pingo([q[6][0], q[6][1] - 0.07, q[6][2]], 0.1, 0.016),
    // na direita, a sineta de chamar; na esquerda, a corda cortada
    ...(s < 0 ? [cone([m[0], m[1] - 0.02, m[2] + 0.12], [m[0], m[1] - 0.14, m[2] + 0.13], 0.014, 0.014, "#7a5436", 0.003), forma([[m[0], m[1] - 0.13, m[2] + 0.13, 0.022, 0.022, 0.022], [m[0], m[1] - 0.17, m[2] + 0.13, 0.052, 0.052, 0.052], [m[0], m[1] - 0.25, m[2] + 0.13, 0.066, 0.066, 0.066], [m[0], m[1] - 0.29, m[2] + 0.13, 0.088, 0.088, 0.088]], BZ, 0.004, { up: FR, cor: (t) => (t > 0.9 ? BZL : undefined) }), ell([m[0], m[1] - 0.31, m[2] + 0.13], [0.022, 0.026, 0.022], BZD, 0.004)]
      : [...tubo([[m[0], m[1] + 0.16, m[2] + 0.12], [m[0], m[1], m[2] + 0.13], [m[0] + 0.02, m[1] - 0.2, m[2] + 0.14], [m[0] - 0.02, m[1] - 0.42, m[2] + 0.1]], 9, () => 0.021, "#c8b088", 0.006), ...[-1, 0, 1].map((i) => cone([m[0] - 0.02, m[1] - 0.41, m[2] + 0.1], [m[0] - 0.02 + i * 0.03, m[1] - 0.52, m[2] + 0.1], 0.012, 0.004, "#e0cca4", 0.006))]),
  ] }]; };
  const badalo: Bone = { at: [0, 0.56, 0], parent: 0, prims: [cone([0, 0.56, 0], [0, 0.2, 0], 0.022, 0.026, "#4a4e5a", 0.004), ell([0, 0.13, 0], [0.085, 0.095, 0.085], "#5e6472", 0.01), ell([0, 0.05, 0], [0.04, 0.04, 0.04], "#4a4e5a", 0.01), ...ponta([0, 0.06, 0], [0, -0.05, 0], 0.03, 0, GC)] };
  const boca = (t: number) => t < 0.1;
  return thing([
    // o sino: bronze verde de tempo, com a beira larga, os frisos e a rachadura; por dentro é escuro
    forma([[0, 0.2, 0, 0.42, 0.42, 0.42], [0, 0.25, 0, 0.4, 0.4, 0.4], [0, 0.36, 0, 0.325, 0.325, 0.325], [0, 0.56, 0, 0.27, 0.27, 0.27], [0, 0.76, 0, 0.245, 0.245, 0.245], [0, 0.87, 0, 0.19, 0.19, 0.19], [0, 0.92, 0, 0.1, 0.1, 0.1]], BZ, 0.004, { up: FR, rel: (t, a) => (abs(t - 0.24) < 0.018 || abs(t - 0.31) < 0.012 || abs(t - 0.74) < 0.016 ? 0.014 : 0) - (abs(a - 0.5 - 0.22 * sin(t * 19)) < 0.035 && t < 0.62 ? 0.02 : 0), folga: 0.016, cor: (t, a) => (abs(a - 0.5 - 0.22 * sin(t * 19)) < 0.05 && t < 0.62 ? "#3a2616" : boca(t) || abs(t - 0.24) < 0.02 || abs(t - 0.74) < 0.018 ? BZL : sin(a * 5 + t * 14) + 0.6 * sin(a * 11 - t * 9) > 0.95 ? "#6a9a84" : sin(a * 3 - t * 8) < -0.8 ? BZD : undefined) }),
    carve(cone([0, 0.1, 0], [0, 0.5, 0], 0.36, 0.2, BZD), 0.004), paint(cone([0, 0.12, 0], [0, 0.5, 0], 0.355, 0.21, "#2a1a12", 0)),
    // letreiro em relevo: ninguém lê mais, mas é o nome do Passo
    ...Array.from({ length: 11 }, (_, i) => { const a = -1.0 + (i / 10) * 2.0, R0 = 0.262; return cone([sin(a) * R0, 0.6, cos(a) * R0], [sin(a) * (R0 - 0.004), 0.6 + 0.05 + (i % 3) * 0.014, cos(a) * (R0 - 0.004)], 0.009, 0.007, BZL, 0.002); }),
    // de dentro pra fora do sino, do peito pra cima, o sineiro: capote e capuz fundo
    forma([[0, 0.86, 0, 0.17, 0.16, 0.16], [0, 0.98, 0, 0.2, 0.155, 0.16], [0, 1.1, 0, 0.215, 0.145, 0.155], [0, 1.19, 0.005, 0.15, 0.115, 0.125], [0, 1.25, 0.02, 0.09, 0.08, 0.08]], HB, 0.02, { up: FR, rel: (t, a) => 0.009 * sin(a * 7 + t * 4), folga: 0.012, cor: (t, a) => (sin(a * 7 + t * 4) < -0.78 ? HD : undefined) }),
    forma([[0, 1.18, 0.03, 0.115, 0.1, 0.11], [0, 1.28, 0.03, 0.15, 0.13, 0.14], [0, 1.39, 0.015, 0.155, 0.135, 0.15], [0, 1.49, -0.03, 0.115, 0.1, 0.12], [0, 1.56, -0.1, 0.055, 0.05, 0.06], [0, 1.57, -0.19, 0.02, 0.02, 0.02]], HB, 0.02, { up: FR, rel: (t, a) => 0.006 * sin(a * 6 + t * 7), folga: 0.01, cor: (t, a) => (sin(a * 6 + t * 7) < -0.82 ? HD : undefined) }),
    carve(ell([0, 1.33, 0.17], [0.098, 0.125, 0.11], HD), 0.014), paint(ell([0, 1.33, 0.11], [0.112, 0.138, 0.13], "#0c1422")), ...tubo([[-0.1, 1.235, 0.125], [-0.118, 1.34, 0.115], [-0.075, 1.44, 0.1], [0, 1.475, 0.1], [0.075, 1.44, 0.1], [0.118, 1.34, 0.115], [0.1, 1.235, 0.125]], 14, () => 0.02, HL, 0.01),
    // dentro do capuz: rosto de gelo, olho aceso e a barba que escorreu
    forma([[0, 1.25, 0.09, 0.03, 0.03, 0.03], [0, 1.31, 0.08, 0.058, 0.05, 0.05], [0, 1.38, 0.07, 0.066, 0.052, 0.05], [0, 1.43, 0.05, 0.04, 0.04, 0.04]], "#6aa8cc", 0.01, { up: FR, rel: calo(0.45, 0.75, 0.12, 0.3, -0.008), folga: 0.006 }),
    paint(ell([0, 1.34, 0.13], [0.072, 0.11, 0.05], "#6aa8cc")), ...both((s) => [ell([0.031 * s, 1.355, 0.124], [0.024, 0.017, 0.016], "#8af0ff", 0.001), paint(ell([0.031 * s, 1.355, 0.14], [0.025, 0.017, 0.04], "#a4f6ff")), paint(ell([0.029 * s, 1.356, 0.15], [0.01, 0.01, 0.03], "#ffffff")), cone([0.008 * s, 1.374, 0.13], [0.06 * s, 1.395, 0.11], 0.012, 0.008, "#3a6a8e", 0.006), paint(cone([0.008 * s, 1.376, 0.135], [0.06 * s, 1.397, 0.115], 0.013, 0.01, "#2f5a7c", 0))]), ...[-0.045, -0.024, 0, 0.022, 0.044].map((x, i) => pingo([x, 1.285 + abs(x) * 0.5, 0.118 - abs(x) * 0.4], 0.12 - abs(x) * 0.9 + (i % 2) * 0.025, 0.017, i)),
    // canga de madeira do campanário ainda presa nas costas, com neve em cima
    cone([-0.36, 1.13, -0.15], [0.36, 1.13, -0.15], 0.044, 0.044, "#6a4a32", 0.008), ...both((s) => [cone([0.3 * s, 1.13, -0.15], [0.26 * s, 0.84, -0.1], 0.02, 0.02, FE, 0.004), ...neve([0.26 * s, 1.18, -0.15], [0.12, 0.03, 0.055]), pingo([0.35 * s, 1.1, -0.15], 0.14, 0.02, s)]),
    ...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 2 * PI + 0.25; return pingo([sin(a) * 0.405, 0.215, cos(a) * 0.405], 0.1 + (i % 3) * 0.05, 0.026, i); }), ...cacho([-0.3, 0.32, 0.12], [-0.8, 0.5, 0.3], 5, 0.16, 0.034, 21, GC), ...cacho([0.24, 0.8, -0.1], [0.7, 0.7, -0.3], 5, 0.15, 0.03, 23, GC),
  ], "flutua", { cy: 0.62, top: 1.6, scale: 1.2, voxel: 0.0162, glow: "#04101a", more: [braco(1)[0], braco(-1)[0], badalo, braco(1)[1], braco(-1)[1]], extra: ({ t, B, run, st, s: seg, root }, w, h) => {
    // morre tocando: o corpo inteiro balança uma última vez, o sino tomba e o badalo para
    if (st === "dead") { const q = seg ?? 0, a = sm(q / 0.4), e = sm((q - 0.35) / 0.45), qu = q > 0.8 ? Math.exp(-(q - 0.8) * 5) * abs(sin((q - 0.8) * 12)) : 0; root.position.set(0.25 * e, -0.16 * a - 0.16 * e + 0.05 * qu, 0), E(B[0], 0.2 * a * (1 - e), 0.4 * e, 1.32 * e - 0.12 * qu + 0.25 * a * (1 - e)); E(B[1], 0.7 * a, 0, 0.3 * a), E(B[2], 0.7 * a, 0, -0.3 * a), E(B[3], 0.7 * sin(q * 9) * Math.exp(-q * 1.8), 0, -0.6 * e), E(B[4], 0.55 * a, 0, 0.25 * a), E(B[5], 0.55 * a, 0, -0.25 * a); return; }
    const toca = w > 0 || h > 0 ? 1 : 0;
    E(B[1], 0.08 * sin(t * 1.5) - 1.15 * w + 0.35 * h + 0.25 * run, 0.1 * w, 0.06 * sin(t * 1.2)), E(B[2], 0.1 * sin(t * 1.5 + 1) + (0.35 * w - 0.7 * h) + 0.22 * toca * sin(t * 22), -0.3 * w, -0.06 * sin(t * 1.2)), E(B[3], 0.2 * sin(t * 1.9) * (1 + run) - 0.75 * w + 0.85 * h, 0, 0.12 * sin(t * 1.4));
    // o cotovelo chega um pouco depois do ombro: dobra ao armar e estica na badalada
    E(B[4], 0.1 * sin(t * 1.5 - 0.7) - 0.6 * w + 0.45 * h, 0, 0.05 * sin(t * 1.2 - 0.6)), E(B[5], 0.12 * sin(t * 1.5 + 0.3) + 0.3 * w - 0.4 * h + 0.3 * toca * sin(t * 22 - 0.9), 0, -0.05 * sin(t * 1.2 - 0.6));
  } });
};

// ================================================================= Bloco Vivo: marco de pedra empilhada. Cada viajante pôs uma; um dia ele contou
const bloco = (): Def => {
  const pedras: [number, number, number, number, number, string][] = [[0, 0.15, 0.41, 0.15, 0.35, "#7e8490"], [0.04, 0.43, 0.35, 0.145, 0.31, "#949aa6"], [-0.03, 0.7, 0.29, 0.14, 0.27, "#868c9a"], [0.03, 0.94, 0.22, 0.115, 0.21, "#a2a8b2"], [-0.01, 1.13, 0.15, 0.085, 0.145, "#8a909c"]];
  const pd = ([x, y, w, h, dz, c]: (typeof pedras)[number], i: number): Prim[] => { const P: Pau = { ...PEDRA, c, d: mistura(c, "#262a38", 0.55), l: mistura(c, "#ffffff", 0.45) }; return [
    pe(P, [[x, y - h * 0.98, 0, w * 0.7, dz * 0.7, dz * 0.7, 2.5], [x, y - h * 0.6, 0, w * 0.96, dz * 0.96, dz * 0.96, 2.6], [x + 0.01, y + h * 0.1, 0, w, dz, dz, 2.6], [x, y + h * 0.7, 0, w * 0.9, dz * 0.9, dz * 0.9, 2.5], [x, y + h * 0.98, 0, w * 0.6, dz * 0.6, dz * 0.6, 2.3]], 5 + (i % 3), 0.011, i * 1.7, 0.02),
    // a neve que ficou na aba de cada uma, e o gelo que cola uma na outra
    ...[0, 1, 2, 3, 4].map((k) => { const a = k * 1.26 + i * 0.8; return ell([x + sin(a) * w * 0.8, y + h * 0.82, cos(a) * dz * 0.8], [0.1, 0.03, 0.09], k % 2 ? NV : NVS, 0.02); }), ...[0, 1, 2, 3].map((k) => { const a = k * 1.57 + i; return pingo([x + sin(a) * w * 0.88, y - h * 0.55, cos(a) * dz * 0.88], 0.1 + (k % 2) * 0.05, 0.02, k); }),
  ]; };
  // a cara mora na terceira pedra: duas frestas acesas e a boca é o vão entre ela e a de baixo
  const cara: Prim[] = [...brasa(0.105, 0.73, 0.245, 0.04, "#7ae4ff", PEDRA, 1), ...both((s) => [forma([[0.03 * s, 0.775, 0.27, 0.02, 0.022, 0.022, 3], [0.11 * s, 0.8, 0.25, 0.05, 0.026, 0.026, 3], [0.2 * s, 0.845, 0.17, 0.02, 0.02, 0.02, 3]], "#6a707e", 0.008)])];
  const boca: Prim[] = [carve(forma([[-0.17, 0.545, 0.24, 0.02, 0.02, 0.02], [0, 0.535, 0.33, 0.03, 0.026, 0.026], [0.17, 0.545, 0.24, 0.02, 0.02, 0.02]], "#2a2e3a") as unknown as Prim, 0.006), paint(forma([[-0.18, 0.545, 0.21, 0.03, 0.03, 0.03], [0, 0.535, 0.3, 0.04, 0.036, 0.036], [0.18, 0.545, 0.21, 0.03, 0.03, 0.03]], "#141a28") as unknown as Prim), ...[-0.12, -0.07, -0.02, 0.035, 0.09, 0.135].map((x, i) => cone([x, 0.51, 0.31 - x * x * 3], [x, 0.555 + (i % 2) * 0.012, 0.32 - x * x * 3], 0.018, 0.006, "#cfd6e0", 0.004))];
  const osso = (i: number, extra: Prim[] = []): Bone => ({ at: [pedras[i][0], pedras[i][1] - pedras[i][3], 0], parent: i === 1 ? 0 : i - 1, prims: [...pd(pedras[i], i), ...extra] });
  const mao = (s: number): Bone => ({ at: [0.34 * s, 0.5, 0.02], parent: 1, prims: [pe({ ...PEDRA, c: "#8a909c" }, [[0.46 * s, 0.3, 0.06, 0.07, 0.08, 0.08, 2.6], [0.47 * s, 0.42, 0.05, 0.125, 0.13, 0.13, 2.6], [0.45 * s, 0.55, 0.03, 0.1, 0.1, 0.1, 2.5]], 5, 0.01, s, 0.02), ell([0.45 * s, 0.56, 0.03], [0.09, 0.03, 0.09], NV, 0.02), ...ponta([0.4 * s, 0.5, 0.02], [0.3 * s, 0.52, 0], 0.05, 0, GC)] });
  return thing(pd(pedras[0], 0), "pula", { cy: 0.4, top: 1.3, scale: 1.34, voxel: 0.0188, glow: "#040c12", more: [osso(1, boca), osso(2, cara), osso(3), osso(4, [...neve([-0.01, 1.215, 0], [0.12, 0.035, 0.115]), cone([0.04, 1.2, -0.02], [0.09, 1.52, -0.04], 0.018, 0.012, "#7a5a3c", 0.004), forma([[0.085, 1.47, -0.035, 0.008, 0.045, 0.045, 3], [0.2, 1.46, -0.05, 0.008, 0.04, 0.04, 3], [0.31, 1.44, -0.03, 0.006, 0.028, 0.028, 3]], "#c8503c", 0.004)]), mao(1), mao(-1)], extra: ({ t, B, st, s: seg, phase, run }, w, h) => {
    // cada pedra atrasa um pouco da de baixo; morto, a pilha escorrega e vira monte
    if (st === "dead") { const q = seg ?? 0; for (let i = 1; i < 5; i++) { const e = sm((q - 0.05 * (4 - i)) / 0.45), k = (i % 2 ? 1 : -1); E(B[i], 0.35 * e, 0.8 * k * e, 0.62 * k * e), B[i].position.y -= 0.03 * e * i; } E(B[5], 0, 0, -1.2 * sm(q / 0.4)), E(B[6], 0, 0, 1.2 * sm(q / 0.4)); return; }
    const ch = st === "strike" ? 0 : run;
    for (let i = 1; i < 5; i++) E(B[i], -0.1 * w + 0.13 * h + 0.03 * sin(phase * 2.6 - i * 0.7) * ch, 0.07 * sin(t * 0.9 - i * 0.6), 0.035 * sin(t * 1.6 - i * 0.9) + 0.05 * sin(phase * 1.3 - i * 0.8) * ch + 0.03 * w * sin(t * 40 + i));
    E(B[5], -0.6 * w + 0.5 * h, 0, 0.15 + 0.1 * sin(t * 1.7) + 0.9 * w - 0.4 * h), E(B[6], -0.6 * w + 0.5 * h, 0, -0.15 - 0.1 * sin(t * 1.7 + 1) - 0.9 * w + 0.4 * h);
  } });
};
// ================================================================= Olho Branco: o guia do Passo. Procurou três dias de olho aberto no branco
const olhoBranco = (): Def => {
  const c = "#8ba6bc", d = "#46607a", l = "#cfdde6", F = "#eaf1f6", F2 = "#c2d2e0", F3 = "#9ab0c6", CR = "#c8a870", CRD = "#8e7044", MA = "#6e5038", MAT = "#98744e", r = dado(48);
  const lis = (pts: number[][], cor = c, k = 0.03, rel?: (t: number, a: number) => number) => forma(pts, cor, k, { up: FR, rel, folga: 0.014 });
  const b = biped({
    c, d, l, belly: 0.3, T: [0.43, 0.74, 0.3], leg: 0.54, lr: 0.155, arm: [1.0, 0.175, 0.148], hand: 0.165, neck: 0.15, scale: 1.74, voxel: 0.0205, fino: { 2: 0.55 }, mode: "punho", hs: 1.34, garra: 0.03, verruga: 3, top: 2.05, pele: [c, mistura(c, l, 0.4), mistura(c, d, 0.4)],
    pelo: [{ cols: [c, mistura(c, d, 0.4)], n: 26, len: 0.15, r: 0.036, flow: [0, -1, -0.1], cor: [F, F2, F3], ossos: [3, 4, 5, 6, 8, 10] }],
    head: (y) => [
      // crânio comprido e largo no queixo, maçã alta: cara de velho, não de fera
      lis([[0, y - 0.12, 0.09, 0.09, 0.07, 0.07], [0, y - 0.05, 0.085, 0.135, 0.105, 0.1], [0, y + 0.05, 0.05, 0.15, 0.115, 0.125], [0, y + 0.15, 0.02, 0.152, 0.125, 0.14], [0, y + 0.25, -0.01, 0.13, 0.105, 0.13], [0, y + 0.32, -0.04, 0.075, 0.06, 0.08]], c, 0.03, soma(calo(0.36, 0.85, 0.1, 0.3, 0.018), calo(0.2, 0, 0.1, 0.5, 0.01))),
      // um olho só, grande, virado pra frente e branco: a íris ainda está lá, por baixo da névoa
      carve(ell([0, y + 0.175, 0.185], [0.108, 0.08, 0.07], d), 0.012), paint(ell([0, y + 0.175, 0.15], [0.125, 0.095, 0.08], "#3a5068")), ell([0, y + 0.175, 0.122], [0.086, 0.078, 0.066], "#f2f8fb", 0.002), paint(ell([0, y + 0.175, 0.17], [0.088, 0.08, 0.05], "#f2f8fb")), paint(ell([0, y + 0.173, 0.2], [0.05, 0.05, 0.05], "#cfe2ee")), paint(ell([0, y + 0.173, 0.21], [0.033, 0.034, 0.05], "#a9c8dc")), paint(ell([0, y + 0.173, 0.215], [0.012, 0.015, 0.05], "#7fa4be")), paint(ell([0.024, y + 0.2, 0.21], [0.012, 0.011, 0.04], "#ffffff")),
      ...Array.from({ length: 7 }, (_, i) => { const a = i * 0.9 + 0.5; return paint(cone([sin(a) * 0.056, y + 0.175 + cos(a) * 0.052, 0.185], [sin(a + 0.25) * 0.084, y + 0.175 + cos(a + 0.25) * 0.076, 0.16], 0.0036, 0.002, "#d8a0a4", 0)); }),
      // pálpebra pesada, meio caída; pé de galinha; e o cílio que gelou
      ...tubo([[-0.1, y + 0.185, 0.13], [-0.05, y + 0.238, 0.178], [0, y + 0.25, 0.19], [0.05, y + 0.238, 0.178], [0.1, y + 0.185, 0.13]], 12, () => 0.021, mistura(c, d, 0.35), 0.01), ...tubo([[-0.1, y + 0.165, 0.128], [-0.05, y + 0.112, 0.172], [0, y + 0.1, 0.182], [0.05, y + 0.112, 0.172], [0.1, y + 0.165, 0.128]], 12, () => 0.016, mistura(c, l, 0.25), 0.012), ...[-3, -2, -1, 0, 1, 2, 3].map((i) => cone([i * 0.026, y + 0.232 - i * i * 0.004, 0.196 - i * i * 0.004], [i * 0.031, y + 0.198 - i * i * 0.004 + (i % 2) * 0.008, 0.222 - i * i * 0.005], 0.0068, 0.0015, F, 0.002)),
      // sobrancelha: uma só, branca, de fora a fora
      ...Array.from({ length: 13 }, (_, i) => { const u = i / 6 - 1; return cone([u * 0.125, y + 0.282 - u * u * 0.04, 0.142 - u * u * 0.055], [u * 0.17, y + 0.268 - u * u * 0.075 + (i % 2) * 0.012, 0.185 - u * u * 0.07], 0.028, 0.006, i % 3 ? F : F2, 0.014); }),
      // nariz largo e quebrado, boca comprida com dente de baixo
      ...tubo([[0, y + 0.09, 0.17], [0.006, y + 0.055, 0.212], [0, y + 0.022, 0.216]], 5, (t) => 0.026 + 0.018 * t, mistura(c, "#b88a90", 0.3), 0.016), ...both((s) => [ell([0.038 * s, y + 0.02, 0.192], [0.024, 0.02, 0.024], mistura(c, "#b88a90", 0.24), 0.012), paint(ell([0.024 * s, y + 0.004, 0.214], [0.012, 0.012, 0.02], "#2c3a4a"))]),
      carve(forma([[-0.1, y - 0.03, 0.12, 0.012, 0.014, 0.014], [0, y - 0.042, 0.19, 0.02, 0.018, 0.018], [0.1, y - 0.03, 0.12, 0.012, 0.014, 0.014]], d) as unknown as Prim, 0.008), paint(forma([[-0.105, y - 0.03, 0.1, 0.018, 0.02, 0.02], [0, y - 0.042, 0.165, 0.03, 0.026, 0.026], [0.105, y - 0.03, 0.1, 0.018, 0.02, 0.02]], "#2a2230") as unknown as Prim), ...[-0.066, -0.034, 0.036, 0.068].map((x, i) => cone([x, y - 0.064, 0.17 - abs(x) * 0.4], [x * 1.03, y - (i % 3 ? 0.034 : 0.012), 0.178 - abs(x) * 0.4], 0.0145, 0.007, "#e4d8b8", 0.004)),
      // orelha enorme: é com ela que ele procura
      ...both((s) => [forma([[0.14 * s, y + 0.13, 0.0, 0.02, 0.05, 0.05], [0.23 * s, y + 0.17, 0.0, 0.026, 0.085, 0.09], [0.33 * s, y + 0.21, -0.03, 0.02, 0.07, 0.08], [0.42 * s, y + 0.25, -0.07, 0.008, 0.022, 0.026]], c, 0.016, { up: [0, 1, 0] }), paint(forma([[0.17 * s, y + 0.14, 0.035, 0.02, 0.03, 0.034], [0.25 * s, y + 0.175, 0.035, 0.02, 0.055, 0.056], [0.34 * s, y + 0.21, 0.0, 0.016, 0.04, 0.045]], mistura(c, "#c88a94", 0.45)) as unknown as Prim), pingo([0.3 * s, y + 0.125, -0.02], 0.1, 0.018, s)]),
      // cabelo e barba brancos, em trança, com guizo de carroça
      ...Array.from({ length: 19 }, (_, i) => { const a = -2.0 + (i / 18) * 4.0, k = r() * 0.05; return cone([sin(a) * 0.12, y + 0.28 + cos(a) * 0.02, -0.05 - cos(a) * 0.05], [sin(a) * (0.22 + k), y + 0.1 - k, -0.16 - cos(a) * 0.06], 0.055, 0.012, [F, F2, F3][i % 3], 0.024); }),
      ...[-3, -2, -1, 0, 1, 2, 3].flatMap((i) => mecha([[i * 0.036, y - 0.085, 0.165 - abs(i) * 0.018], [i * 0.05, y - 0.21, 0.2 - abs(i) * 0.02], [i * 0.042, y - 0.37 + abs(i) * 0.05, 0.17]], 0.044, 0.014, [F, F2, F][abs(i) % 3], 6)), ...both((s) => mecha([[0.05 * s, y - 0.01, 0.2], [0.12 * s, y - 0.04, 0.19], [0.17 * s, y - 0.13, 0.15]], 0.026, 0.01, F, 5)), ...[-1, 0, 1].flatMap((i) => [ring([i * 0.05, y - 0.27 + abs(i) * 0.03, 0.185], 0.022, 0.009, LT, 0.002), ell([i * 0.045, y - 0.39 + abs(i) * 0.05, 0.17], [0.026, 0.026, 0.026], LT, 0.002)]),
      // chifre de um lado só; o outro ele deu pra fazer berrante
      ...chifre([[0.12 * 1, y + 0.29, -0.02], [0.25, y + 0.39, -0.08], [0.37, y + 0.31, -0.06], [0.36, y + 0.15, 0.04]], 0.07, "#8d765c", "#4a3a2c", 13, 0.85), cone([-0.12, y + 0.29, -0.02], [-0.2, y + 0.35, -0.05], 0.068, 0.06, "#8d765c", 0.012), paint(ell([-0.215, y + 0.36, -0.055], [0.05, 0.05, 0.06], "#d8c8a4")), ring([-0.175, y + 0.332, -0.042], 0.062, 0.012, LT, 0.003),
    ],
    body: (g) => [...loin("#7a4a3a", "#4e2c26")(g),
      // pelo só no ombro e nas costas
      ...furG(g.sh + 0.1, g.W * 1.05, g.D * 1.05, F, F2, 17, 0.26).filter((_, i) => cos((i / 17) * 2 * PI) < 0.5), ...furG(g.sh + 0.0, g.W * 1.06, g.D * 1.1, F2, F3, 15, 0.26).filter((_, i) => cos((i / 15) * 2 * PI) < 0.1),
      // o arreio: corda grossa cruzada, argola no peito e a lanterna que ele nunca apagou
      ...cinta(g, [[g.W * 0.74, g.sh + 0.02], [0, g.sh - 0.24], [-g.W * 0.7, g.hip + 0.16]], 0.04, CR), ...cinta(g, [[-g.W * 0.74, g.sh + 0.02], [0, g.sh - 0.24], [g.W * 0.7, g.hip + 0.16]], 0.04, CRD), ...((q) => [ring([q[0], q[1], q[2] + 0.055], 0.075, 0.022, FE, 0.003), ell([q[0], q[1], q[2] + 0.05], [0.03, 0.03, 0.02], FED, 0.003)])(g.em(0, g.sh - 0.24)),
      ...((x: number, y: number, z: number) => [cone([x, y + 0.13, z], [x, y + 0.05, z], 0.008, 0.008, FED, 0.002), cone([x, y + 0.06, z], [x, y + 0.02, z], 0.02, 0.06, FED, 0.003), cone([x, y + 0.02, z], [x, y - 0.1, z], 0.05, 0.05, "#ffcf7a", 0.002, RETO), paint(cone([x, y + 0.01, z], [x, y - 0.09, z], 0.09, 0.09, "#ffdc90", 0)), ...[0, 1, 2, 3].map((i) => cone([x + sin(i * 1.57) * 0.052, y + 0.02, z + cos(i * 1.57) * 0.052], [x + sin(i * 1.57) * 0.052, y - 0.1, z + cos(i * 1.57) * 0.052], 0.008, 0.008, FED, 0.001)), cone([x, y - 0.1, z], [x, y - 0.12, z], 0.06, 0.06, FED, 0.003, RETO)])(g.W * 0.52, g.hip + 0.16, g.D * 1.42),
      // a carroça trinta e um, a última que ele pegou: caixa de tábua, roda, lona rasgada e neve
      ...[0, 1, 2, 3].map((i) => forma([[-0.36, g.sh - 0.36 + i * 0.125, -g.D * 1.5, 0.058, 0.03, 0.03, 3.4], [0, g.sh - 0.37 + i * 0.125, -g.D * 1.56, 0.058, 0.03, 0.03, 3.4], [0.36, g.sh - 0.36 + i * 0.125, -g.D * 1.5, 0.058, 0.03, 0.03, 3.4]], i % 2 ? MA : MAT, 0.004, { up: FR })), ...both((s) => [cone([0.34 * s, g.sh - 0.46, -g.D * 1.56], [0.34 * s, g.sh + 0.2, -g.D * 1.62], 0.034, 0.03, MA, 0.006), cone([0.34 * s, g.sh - 0.3, -g.D * 1.5], [0.34 * s, g.sh - 0.3, -g.D * 2.2], 0.03, 0.026, MA, 0.006), cone([0.34 * s, g.sh + 0.02, -g.D * 1.5], [0.34 * s, g.sh + 0.02, -g.D * 2.2], 0.026, 0.022, MAT, 0.006)]), cone([-0.36, g.sh - 0.3, -g.D * 2.2], [0.36, g.sh - 0.3, -g.D * 2.2], 0.028, 0.028, MAT, 0.006), cone([-0.36, g.sh + 0.02, -g.D * 2.2], [0.36, g.sh + 0.02, -g.D * 2.2], 0.024, 0.024, MA, 0.006), forma([[0, g.sh - 0.33, -g.D * 1.85, 0.34, 0.03, 0.03, 4], [0, g.sh - 0.3, -g.D * 1.85, 0.34, 0.03, 0.03, 4]], MA, 0.004, { up: FR }),
      ...((x: number, y: number, z: number, R0: number) => [...Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 2 * PI, q = ((i + 1) / 16) * 2 * PI; return cone([x, y + cos(a) * R0, z + sin(a) * R0], [x, y + cos(q) * R0, z + sin(q) * R0], 0.036, 0.036, i % 5 ? MA : "#4a3424", 0.004); }), ...Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * 2 * PI + 0.2; return cone([x, y, z], [x, y + cos(a) * R0, z + sin(a) * R0], 0.026, 0.02, MAT, 0.004); }), ell([x, y, z], [0.06, 0.07, 0.07], "#4a3424", 0.004)])(-0.43, g.sh - 0.32, -g.D * 1.85, 0.25),
      forma([[0.06, g.sh + 0.05, -g.D * 1.75, 0.3, 0.1, 0.1], [0.03, g.sh + 0.17, -g.D * 1.75, 0.29, 0.13, 0.13], [0.0, g.sh + 0.26, -g.D * 1.75, 0.22, 0.1, 0.1]], "#c8bca0", 0.02, { up: FR, rel: (t, a) => 0.012 * sin(a * 6 + t * 5), folga: 0.014, cor: (_t, a) => (sin(a * 5) > 0.72 ? "#a8584a" : undefined) }), ...neve([0.0, g.sh + 0.36, -g.D * 1.75], [0.25, 0.06, 0.13]), ...[0, 1, 2, 3, 4, 5].map((i) => pingo([-0.3 + i * 0.12, g.sh - 0.36, -g.D * 2.22], 0.14 + (i % 3) * 0.07, 0.03, i)), ...cacho([0.36, g.sh + 0.1, -g.D * 1.7], [0.6, 0.8, -0.2], 6, 0.3, 0.056, 77, GC), ...cacho([-0.34, g.sh + 0.12, -g.D * 1.6], [-0.6, 0.8, -0.2], 5, 0.24, 0.05, 79, GC),
    ],
    arms: (s, _a, e, h) => [bracelete(e, h, 0.52, 0.9, 0.152, 0.138, "#7a5a40", 0.01), ...[0.54, 0.7, 0.86].map((t) => ring(entre(e, h, t), 0.15 - t * 0.012, 0.02, CR, 0.004)), ...(s < 0 ? [...tubo([entre(e, h, 0.9), [h[0] - 0.05, h[1] - 0.2, h[2] - 0.04], [h[0] - 0.02, h[1] - 0.42, h[2]]], 6, () => 0.022, CRD, 0.006)] : [])],
    legs: (_s, k, f) => [bracelete(k, f, 0.2, 0.98, 0.152, 0.165, "#8a6a4c", 0.012), ...[0.25, 0.5, 0.75].map((t) => ring(entre(k, f, t), 0.158, 0.017, CRD, 0.004)), ring(entre(k, f, 0.14), 0.152, 0.036, F, 0.016)],
  });
  return { ...b, acts: { ...CHEFES_FERAS["olho-branco"]().acts,
    // abaixa, abre os dois braços e vem; fecha no fim, como quem pega criança que ia cair
    abraca: { dur: 0.8, b: { 1: [[0.2, 0, 0], [0.45, 0, 0], [0.3, 0, 0]], 2: [[-0.3, 0.25, 0], [-0.3, 0, 0]], 3: [[-0.7, 0, 1.25], [-1.25, 0, 0.5], [-1.3, -0.6, 0.1]], 5: [[-0.7, 0, -1.25], [-1.25, 0, -0.5], [-1.3, 0.6, -0.1]], 4: [[-0.3, 0, 0], [-0.5, 0, 0], [-1.1, 0, 0]], 6: [[-0.3, 0, 0], [-0.5, 0, 0], [-1.1, 0, 0]] }, up: [-0.12, -0.05, 0], fwd: [-0.15, 0.35, 0.1] },
    // vira de costas num tranco: quem bate é a carroça
    carroca: { dur: 0.75, b: { 1: [[0.1, 0.8, 0.05], [0.3, -0.6, -0.08], [0.2, -0.4, 0]], 2: [[0, -0.5, 0], [0, 0.4, 0]], 3: [[-0.4, 0, 0.9], [0.2, 0, 1.2]], 5: [[-0.4, 0, -0.9], [0.2, 0, -1.2]], 4: [[-0.8, 0, 0], [-0.4, 0, 0]], 6: [[-0.8, 0, 0], [-0.4, 0, 0]] }, spin: [-0.12, 0.55, 1], up: [-0.06, 0.05, 0] },
    urro: { dur: 1.0, b: { 1: [[-0.25, 0, 0], [0.4, 0, 0]], 2: [[-0.45, 0.2, 0], [-0.1, 0, 0]], 3: [[-1.9, -0.6, 0.35], [-2.1, -0.6, 0.3]], 5: [[0.2, 0, -0.5], [0.4, 0, -0.8]], 4: [[-1.6, 0, 0], [-1.6, 0, 0]] }, fwd: [-0.12, 0.2, 0.12] },
  } };
};
void DK; void max; void GD; void RETO; void cos;

export const PASSO_BICHOS: Record<string, () => Def> = { "goblin-neve": goblin, "ogro-serra": ogro, "garra-branca": garra, "gargula-passo": gargula, "sineiro-gelo": sineiro, "bloco-vivo": bloco, "olho-branco": olhoBranco };

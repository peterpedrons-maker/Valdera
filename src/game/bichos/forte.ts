import { calo, forma, soma } from "../forma";
import { carve, cone, ell, paint, ring, type Prim } from "../sculpt";
import { E, PI, abs, both, cos, dado, entre, max, mistura, mvAll, sin, type Bone, type Def, type V3 } from "./base";
import { mais } from "./chefes-feras";
import { thing } from "./coisas";
import { biped, bracelete, curva } from "./gigantes";
import { sm } from "./gestos4";
import { tubo } from "./goblins";

// Corpos do Forte dos Saqueadores (sim/data/forte.ts): o que a sede levantou. Barro que cansou de esperar, farda sem ninguém dentro, água
// presa que aprendeu a ficar em pé, e ela. Nenhuma pessoa. Turquesa é água; laranja aceso é sede.
const FR: V3 = [0, 0, 1];
const BA = "#a45c3a", BAD = "#5e2e1c", BAT = "#dc9a6c", CRU = "#ead6b0", RL = "#33497e", RLD = "#1c2848", RLT = "#6a88c4", LAT = "#c8963c", LATT = "#f4d078", AG = "#2f94a0", AGD = "#175660", AGT = "#a8f0f0", SEDE = "#ff9a3a";
const P = (l: number[][], c: string, k = 0.01, o: Parameters<typeof forma>[3] = {}): Prim => forma(l, c, k, { up: FR, ...o });
const pp = (l: number[][], c: string): Prim => paint(forma(l, c, 0) as unknown as Prim);
// barro de torno: anel fino de dedo em volta, e a cor do forno que subiu desigual
const anel = (n: number, amp = 0.004) => (t: number) => amp * sin(t * n * 2 * PI);
const forno = (s: number) => (t: number, a: number) => (sin(a * 2 + s + t * 3) > 0.72 ? mistura(BA, BAT, 0.45) : sin(a * 3 - s * 2 + t * 5) < -0.86 ? mistura(BA, BAD, 0.5) : undefined);
// número pintado de cal: `n` riscos e um traço por cima
const numero = (z: number, y: number, n: number, k = 1): Prim[] => [...Array.from({ length: n }, (_, i) => paint(cone([(i - (n - 1) / 2) * 0.034 * k, y - 0.045 * k, z], [(i - (n - 1) / 2) * 0.034 * k, y + 0.045 * k, z], 0.0085 * k, 0.0085 * k, CRU, 0))), paint(cone([-0.03 * n * k, y - 0.07 * k, z], [0.03 * n * k, y - 0.07 * k, z], 0.007 * k, 0.007 * k, CRU, 0))];
// mão de verdade: palma, quatro dedos de duas juntas, polegar e unha. `L` é o comprimento do dedo em tamanhos de mão
const dedos = (s: number, h: V3, hd: number, c: string, u: string, L = 1): Prim[] => {
  const y = h[1] - hd * 0.4, z0 = h[2] + 0.02, l: Prim[] = [ell([h[0], y - hd * 0.3, z0], [hd * 0.62, hd * 0.8, hd * 0.86], c, 0.02)];
  for (let i = 0; i < 4; i++) { const q = i - 1.5, k = (i === 0 || i === 3 ? 0.84 : 1) * L * hd, z = z0 + q * hd * 0.46, r = hd * 0.19, p0: V3 = [h[0] + hd * 0.06 * s, y - hd * 0.8, z], p1: V3 = [h[0] + hd * 0.1 * s, y - hd * 0.8 - k * 0.55, z + q * hd * 0.1], p2: V3 = [h[0] - hd * 0.12 * s, y - hd * 0.8 - k * 1.02, z + q * hd * 0.16]; l.push(cone(p0, p1, r * 1.05, r * 0.9, c, 0.008), ell(p1, [r * 1.02, r * 1.02, r * 1.02], c, 0.006), cone(p1, p2, r * 0.88, r * 0.56, c, 0.006), cone([p2[0], p2[1] + r * 0.5, p2[2]], [p2[0] - r * 0.6 * s, p2[1] - r * 1.5, p2[2]], r * 0.5, 0.003, u, 0.003)); }
  const t0: V3 = [h[0] - hd * 0.1 * s, y - hd * 0.2, z0 + hd * 0.7], t1: V3 = [h[0] - hd * 0.26 * s, y - hd * 0.72, z0 + hd * 1.12], t2: V3 = [h[0] - hd * 0.4 * s, y - hd * (0.8 + 0.4 * L), z0 + hd * 1.16];
  l.push(cone(t0, t1, hd * 0.25, hd * 0.2, c, 0.02), cone(t1, t2, hd * 0.2, hd * 0.1, c, 0.008)); return l;
};
// rachadura no barro, com o escuro de dentro (vazio: é o que dói)
const racha = (pts: V3[], w = 0.011, c = BAD): Prim[] => pts.slice(1).map((q, i) => paint(cone(pts[i], q, w, w * 0.7, c, 0)));
// olhos acesos em buraco de barro
const olhos = (x: number, y: number, z: number, r: number, c = SEDE): Prim[] => both((s) => [carve(P([[(x - r) * s, y - r * 0.2, z, r * 0.3, r * 0.4, r * 0.5], [x * s, y, z + 0.01, r * 0.62, r * 0.62, r * 0.7], [(x + r) * s, y + r * 0.45, z - 0.01, r * 0.28, r * 0.36, r * 0.5]], BAD) as unknown as Prim, 0.006), pp([[(x - r) * s, y - r * 0.2, z - 0.03, r * 0.4, r * 0.55, 0.03], [x * s, y, z - 0.025, r * 0.75, r * 0.75, 0.035], [(x + r) * s, y + r * 0.45, z - 0.035, r * 0.4, r * 0.5, 0.03]], "#2e140c"), ell([x * s, y, z - 0.022], [r * 0.62, r * 0.46, 0.014], c, 0.001), paint(ell([x * s, y, z - 0.01], [r * 0.62, r * 0.46, 0.03], c)), paint(ell([x * s * 0.95, y + r * 0.08, z], [r * 0.24, r * 0.26, 0.03], "#fff2c8"))]);

// ================================================================= Guarda de Barro: jarra 114, com lança e capacete de tampa
interface Barro { n: number; W: number; H: number; leg: number; scale: number; braco: number; topo: (y: number) => Prim[]; R?: (h: V3) => Prim[]; L?: (h: V3) => Prim[]; corpo?: (g: { hip: number; sh: number; W: number; D: number }) => Prim[]; peso: number; modo: "vara" | "bate" | "punho"; alca?: boolean }
const deBarro = (o: Barro): Def => { const r = dado(o.n * 7); return biped({
  c: BA, d: BAD, l: BAT, liso: true, vestido: true, T: [o.W, o.H, o.W * 0.82], leg: o.leg, lr: 0.082, arm: [o.braco, 0.068, 0.062], hand: 0.095, neck: 0.03, hs: 1.12, voxel: 0.0172, fino: { 2: 0.66 }, scale: o.scale, top: 1.5, glow: "#120400",
  jeito: { modo: o.modo, peso: o.peso, arma: !!o.R, escudo: !!o.L, manias: ["estala", "espia", "ombro"] },
  head: () => [
    // a boca da jarra é a cabeça: gargalo, lábio grosso, e o escuro lá dentro com dois olhos
    P([[0, -0.13, 0, 0.09, 0.09, 0.09], [0, -0.05, 0, 0.105, 0.105, 0.105], [0, 0.05, 0.004, 0.125, 0.125, 0.125], [0, 0.13, 0.004, 0.128, 0.128, 0.128], [0, 0.17, 0, 0.15, 0.15, 0.15], [0, 0.205, 0, 0.14, 0.14, 0.14]], BA, 0.01, { rel: anel(7), folga: 0.006, cor: forno(o.n) }),
    ...olhos(0.05, 0.055, 0.128, 0.036), pp([[-0.05, -0.03, 0.09, 0.012, 0.01, 0.03], [0, -0.038, 0.1, 0.016, 0.012, 0.03], [0.05, -0.03, 0.09, 0.012, 0.01, 0.03]], "#2e140c"), ...[-0.03, 0.0, 0.03].map((x) => cone([x, -0.026, 0.106], [x, -0.046, 0.108], 0.009, 0.004, CRU, 0.002)), ...o.topo(0.2),
  ],
  body: (g) => [
    // o corpo é a jarra: bojo no ombro, pé fino, faixa de cal com o número, e as duas alças de onde saem os braços
    P([[0, g.hip - 0.1, 0, g.W * 0.5, g.W * 0.46, g.W * 0.46], [0, g.hip + 0.02, 0, g.W * 0.72, g.W * 0.66, g.W * 0.66], [0, g.hip + o.H * 0.42, 0.004, g.W * 1.14, g.W * 1.06, g.W * 1.04], [0, g.sh - 0.1, 0.002, g.W * 1.2, g.W * 1.1, g.W * 1.08], [0, g.sh + 0.03, 0, g.W * 0.92, g.W * 0.84, g.W * 0.84], [0, g.sh + 0.12, 0, g.W * 0.46, g.W * 0.44, g.W * 0.44]], BA, 0.012, { rel: anel(11, 0.0045), folga: 0.012, cor: (t, a) => (t > 0.5 && t < 0.6 ? CRU : t > 0.49 && t < 0.61 ? BAD : forno(o.n + 1)(t, a)) }),
    ...numero(g.W * 1.1, g.hip + o.H * 0.44, 1 + (o.n % 4)), ...racha([[g.W * 0.5, g.sh - 0.02, g.W * 0.8], [g.W * 0.42, g.sh - 0.13, g.W * 1.0], [g.W * 0.62, g.sh - 0.2, g.W * 0.88], [g.W * 0.5, g.sh - 0.32, g.W * 0.98]]), ...racha([[g.W * 0.42, g.sh - 0.13, g.W * 1.0], [g.W * 0.2, g.sh - 0.17, g.W * 1.08]], 0.008),
    ...both((s) => tubo([[g.W * 0.55 * s, g.sh + 0.08, 0], [g.W * 1.2 * s, g.sh + 0.12, 0], [g.W * 1.42 * s, g.sh - 0.02, 0], [g.W * 1.14 * s, g.sh - 0.16, 0]], 8, () => 0.042, BA, 0.016)), ...(o.corpo?.(g) ?? []),
  ],
  // braço e perna: barro cru, enrolado feito cobrinha, ainda com a marca do dedo
  manga: (_s, a, e) => [P([[...a, 0.066, 0.066, 0.066], [...entre(a, e, 0.5), 0.062, 0.062, 0.062], [...e, 0.066, 0.066, 0.066]], mistura(BA, BAD, 0.22), 0.012, { rel: anel(7, 0.007), folga: 0.01 })],
  arms: (s, _a, e, h) => [P([[...e, 0.066, 0.066, 0.066], [...entre(e, h, 0.6), 0.062, 0.062, 0.062], [...h, 0.056, 0.056, 0.056]], mistura(BA, BAD, 0.22), 0.012, { rel: anel(6, 0.007), folga: 0.01 }), ...(s > 0 ? [bracelete(e, h, 0.62, 0.86, 0.074, 0.07, CRU, 0.003)] : [])],
  legs: (s, k, f) => [P([[k[0], k[1] + 0.12, k[2], 0.08, 0.08, 0.08], [k[0], k[1], k[2], 0.072, 0.072, 0.072], [f[0], 0.12, f[2], 0.078, 0.076, 0.078], [f[0], 0.04, f[2] + 0.02, 0.1, 0.1, 0.12]], mistura(BA, BAD, 0.22), 0.014, { rel: anel(9, 0.006), folga: 0.01 }), ...[-0.05, 0, 0.05].map((x) => ell([f[0] + x, 0.03, f[2] + 0.13 + (x ? 0 : 0.012)], [0.03, 0.026, 0.034], BA, 0.012)), ...(r() < 0.4 ? [paint(ell([f[0] + 0.03 * s, 0.1, f[2] + 0.1], [0.03, 0.04, 0.03], BAT))] : [])],
  R: o.R, L: o.L,
}); };
const lancaB = (h: V3): Prim[] => [cone([h[0], h[1], h[2] - 0.62], [h[0], h[1], h[2] + 0.78], 0.021, 0.021, "#7a5638", 0.003), cone([h[0], h[1], h[2] + 0.76], [h[0], h[1], h[2] + 0.84], 0.034, 0.06, "#c4ccd8", 0.002, { fac: 4 } as Partial<Prim>), cone([h[0], h[1], h[2] + 0.84], [h[0], h[1], h[2] + 1.12], 0.06, 0.003, "#e8eef6", 0.002, { fac: 4 } as Partial<Prim>), ring([h[0], h[1], h[2] + 0.74], 0.03, 0.014, LAT, 0.002, { rot: [PI / 2, 0, 0] } as Partial<Prim>), cone([h[0], h[1] - 0.02, h[2] + 0.7], [h[0] + 0.06, h[1] - 0.2, h[2] + 0.66], 0.028, 0.012, RLT, 0.004)];
const guarda = (): Def => deBarro({ n: 114, W: 0.24, H: 0.56, leg: 0.42, scale: 1.34, braco: 0.68, peso: 0.95, modo: "vara", R: lancaB,
  // capacete: a tampa da própria jarra, com o pino de latão e a fita azul da Coroa
  topo: (y) => [P([[0, y - 0.005, 0, 0.2, 0.2, 0.2], [0, y + 0.02, 0, 0.19, 0.19, 0.19], [0, y + 0.07, 0, 0.12, 0.12, 0.12], [0, y + 0.1, 0, 0.05, 0.05, 0.05]], mistura(BA, BAT, 0.3), 0.004, { rel: anel(5, 0.003), folga: 0.005 }), ell([0, y + 0.125, 0], [0.036, 0.032, 0.036], LAT, 0.003), ring([0, y + 0.004, 0], 0.196, 0.013, RL, 0.002)],
  L: (h) => [P([[h[0] + 0.02, h[1] - 0.24, h[2] + 0.06, 0.05, 0.03, 0.03], [h[0] + 0.035, h[1] - 0.14, h[2] + 0.075, 0.17, 0.05, 0.035], [h[0] + 0.04, h[1], h[2] + 0.085, 0.21, 0.06, 0.04], [h[0] + 0.035, h[1] + 0.14, h[2] + 0.075, 0.17, 0.05, 0.035], [h[0] + 0.02, h[1] + 0.24, h[2] + 0.06, 0.05, 0.03, 0.03]], "#94523a", 0.006, { cor: (t) => (t < 0.08 || t > 0.92 ? BAT : undefined) }), ...numero(h[2] + 0.13, h[1] + 0.02, 3, 1.3).map((q) => ({ ...q, a: [(q as { a: V3 }).a[0] + h[0] + 0.04, (q as { a: V3 }).a[1], (q as { a: V3 }).a[2]], b: [(q as { b: V3 }).b[0] + h[0] + 0.04, (q as { b: V3 }).b[1], (q as { b: V3 }).b[2]] }) as Prim)],
});
// ================================================================= Carregador de Barro: a jarra grande do pátio, com a canga no ombro
const carregador = (): Def => deBarro({ n: 27, W: 0.37, H: 0.74, leg: 0.44, scale: 1.5, braco: 0.86, peso: 1.6, modo: "bate",
  topo: (y) => [P([[0, y - 0.01, 0, 0.17, 0.17, 0.17], [0, y + 0.05, 0, 0.19, 0.18, 0.19], [0, y + 0.1, 0, 0.13, 0.12, 0.13]], "#d8c49a", 0.02, { rel: (t, a) => 0.012 * sin(a * 5 + t * 6), folga: 0.014, cor: (t, a) => (sin(a * 5 + t * 6) < -0.7 ? "#a8906a" : undefined) }), ...[-0.1, 0.07].map((x) => cone([x, y + 0.02, 0.14], [x * 1.5, y - 0.13, 0.17], 0.03, 0.016, "#d8c49a", 0.01))], // rodilha de pano
  corpo: (g) => [
    // canga com uma jarra em cada ponta; as jarras estão vazias, ele não sabe
    cone([-g.W * 2.0, g.sh + 0.2, -0.12], [g.W * 2.0, g.sh + 0.2, -0.12], 0.05, 0.05, "#7a5638", 0.006), ...both((s) => [ring([g.W * 1.95 * s, g.sh + 0.2, -0.12], 0.05, 0.016, "#c8a878", 0.003, { rot: [0, 0, PI / 2] } as Partial<Prim>), cone([g.W * 1.95 * s, g.sh + 0.18, -0.12], [g.W * 1.95 * s, g.sh - 0.06, -0.12], 0.012, 0.012, "#c8a878", 0.002), P([[g.W * 1.95 * s, g.sh - 0.42, -0.12, 0.07, 0.07, 0.07], [g.W * 1.95 * s, g.sh - 0.3, -0.12, 0.13, 0.13, 0.13], [g.W * 1.95 * s, g.sh - 0.17, -0.12, 0.12, 0.12, 0.12], [g.W * 1.95 * s, g.sh - 0.08, -0.12, 0.055, 0.055, 0.055], [g.W * 1.95 * s, g.sh - 0.045, -0.12, 0.075, 0.075, 0.075]], s > 0 ? "#2f6a74" : "#94523a", 0.004, { rel: anel(6, 0.003), folga: 0.004 })]),
    ell([0, g.sh + 0.17, -0.1], [0.16, 0.06, 0.1], "#d8c49a", 0.03),
  ],
  R: (h) => [cone([h[0], h[1], h[2] - 0.34], [h[0], h[1], h[2] + 0.86], 0.036, 0.05, "#7a5638", 0.004), ...[0.5, 0.72].map((d) => ring([h[0], h[1], h[2] + d], 0.055, 0.016, "#6a6c78", 0.003, { rot: [PI / 2, 0, 0] } as Partial<Prim>)), P([[h[0], h[1] - 0.01, h[2] + 0.74, 0.09, 0.09, 0.09], [h[0], h[1], h[2] + 0.86, 0.13, 0.13, 0.12], [h[0], h[1] + 0.01, h[2] + 0.98, 0.09, 0.09, 0.09]], "#7a6e68", 0.01, { rel: (t, a) => 0.008 * sin(a * 4 + t * 5), folga: 0.01 })], // pilão
});

// ================================================================= Sedento: sonho de soldado. Só pele, farda larga, e a boca que não fecha
const sedento = (): Def => { const c = "#b89a7a", d = "#6e5240", l = "#dcc4a0"; return biped({
  c, d, l, liso: true, T: [0.18, 0.56, 0.115], leg: 0.62, lr: 0.05, arm: [0.8, 0.044, 0.034], hand: 0.086, neck: 0.1, hs: 1.12, voxel: 0.0158, fino: { 2: 0.62 }, scale: 1.34, top: 1.55, garra: 0.02, glow: "#140800",
  jeito: { modo: "punho", peso: 0.72, manias: ["fareja", "coca", "nuca"] },
  head: () => [
    // caveira com pele por cima: órbita funda, malar que salta, lábio rachado, língua seca
    P([[0, -0.15, 0.08, 0.034, 0.036, 0.034], [0, -0.1, 0.085, 0.056, 0.06, 0.05], [0, -0.03, 0.06, 0.07, 0.082, 0.07], [0, 0.04, 0.04, 0.09, 0.094, 0.095], [0, 0.12, 0.012, 0.102, 0.096, 0.112], [0, 0.19, -0.012, 0.072, 0.066, 0.09], [0, 0.225, -0.025, 0.03, 0.03, 0.04]], c, 0.012, { rel: soma(calo(0.42, 0.85, 0.1, 0.24, 0.014), calo(0.34, 0.95, 0.08, 0.22, -0.016)), folga: 0.012 }),
    ...both((s) => [carve(ell([0.044 * s, 0.045, 0.135], [0.032, 0.026, 0.034], d), 0.008), paint(ell([0.044 * s, 0.045, 0.118], [0.042, 0.034, 0.04], "#2e1c14")), ell([0.044 * s, 0.043, 0.112], [0.017, 0.015, 0.014], SEDE, 0.001), paint(ell([0.044 * s, 0.043, 0.126], [0.018, 0.015, 0.02], SEDE)), paint(ell([0.043 * s, 0.045, 0.13], [0.007, 0.007, 0.02], "#fff0c0")), cone([0.1 * s, 0.03, 0.0], [0.135 * s, 0.05, -0.02], 0.026, 0.014, c, 0.008)]),
    P([[0, 0.02, 0.13, 0.011, 0.013, 0.012], [0, -0.012, 0.142, 0.013, 0.012, 0.01]], c, 0.006), carve(ell([0, -0.085, 0.14], [0.03, 0.034, 0.03], d), 0.008), paint(ell([0, -0.085, 0.125], [0.036, 0.042, 0.035], "#3a1612")), P([[0, -0.095, 0.11, 0.014, 0.01, 0.02], [0, -0.105, 0.14, 0.014, 0.008, 0.014], [0.004, -0.135, 0.148, 0.01, 0.012, 0.007]], "#b0705e", 0.002), ...[-0.02, -0.006, 0.009, 0.022].map((x, i) => cone([x, -0.056, 0.126], [x, -0.07 - (i % 2) * 0.006, 0.13], 0.0065, 0.004, "#ecdcb8", 0.001)),
    // barretina amassada, com o número
    P([[0, 0.13, -0.012, 0.122, 0.116, 0.126], [0, 0.18, -0.014, 0.112, 0.106, 0.116], [0.012, 0.29, -0.03, 0.118, 0.112, 0.118], [0.014, 0.32, -0.032, 0.105, 0.1, 0.105]], RL, 0.004, { rel: (t, a) => 0.006 * sin(a * 3 + t * 7), folga: 0.008, cor: (t) => (t > 0.94 ? RLD : t < 0.1 ? LAT : undefined) }), P([[-0.07, 0.125, 0.1, 0.02, 0.012, 0.02], [0, 0.118, 0.14, 0.05, 0.01, 0.03], [0.07, 0.125, 0.1, 0.02, 0.012, 0.02]], RLD, 0.004), ell([0.004, 0.22, 0.102], [0.03, 0.034, 0.012], LATT, 0.003),
  ],
  body: (g) => [
    // costela na pele, farda aberta dois números maior, cinto no último furo, e o caneco amarrado
    ...both((s) => [0, 1, 2, 3].map((i) => tubo([[0.012 * s, g.sh - 0.1 - i * 0.052, g.D * 1.02], [0.075 * s, g.sh - 0.09 - i * 0.052, g.D * 0.96], [0.135 * s, g.sh - 0.075 - i * 0.05, g.D * 0.5]], 5, () => 0.013, l, 0.01)).flat()),
    ...both((s) => [P([[0.13 * s, g.hip - 0.13, 0.0, 0.1, 0.15, 0.14], [0.125 * s, g.hip + 0.1, 0.0, 0.085, 0.13, 0.125], [0.12 * s, g.sh - 0.2, -0.005, 0.085, 0.125, 0.12], [0.12 * s, g.sh + 0.02, -0.01, 0.1, 0.1, 0.105], [0.09 * s, g.sh + 0.07, -0.01, 0.05, 0.05, 0.06]], RL, 0.014, { rel: (t, a) => 0.008 * sin(a * 5 + t * 9), folga: 0.012, cor: (t, a) => (t < 0.04 ? RLD : sin(a * 5 + t * 9) < -0.86 ? RLD : undefined) }), ...[0, 1, 2].map((i) => ell([0.062 * s, g.sh - 0.12 - i * 0.12, 0.112], [0.012, 0.012, 0.008], LATT, 0.002)), P([[0.18 * s, g.sh + 0.05, -0.01, 0.05, 0.03, 0.06], [0.235 * s, g.sh + 0.04, -0.01, 0.05, 0.03, 0.06]], LAT, 0.006), ...[-0.03, 0, 0.03].map((z) => cone([0.255 * s, g.sh + 0.035, z], [0.275 * s, g.sh - 0.03, z], 0.011, 0.007, LATT, 0.002))]),
    ring([0, g.hip + 0.05, 0], 0.16, 0.022, "#6a4a34", 0.006, { sz: 0.72 } as Partial<Prim>), ell([0.02, g.hip + 0.05, 0.12], [0.03, 0.026, 0.014], LAT, 0.002), cone([0.14, g.hip + 0.04, 0.08], [0.17, g.hip - 0.09, 0.1], 0.006, 0.006, "#c8a878", 0.002), cone([0.17, g.hip - 0.09, 0.1], [0.17, g.hip - 0.19, 0.1], 0.042, 0.046, "#9a9ca8", 0.002, { fac: 14, reto: true } as Partial<Prim>), paint(ring([0.17, g.hip - 0.14, 0.1], 0.046, 0.008, CRU, 0)),
  ],
  arms: (s, _a, _e, h) => dedos(s, h, 0.086, c, l, 1.35),
  manga: (_s, a, e) => [P([[...a, 0.07, 0.07, 0.07], [...entre(a, e, 0.5), 0.064, 0.064, 0.064], [...entre(a, e, 0.96), 0.076, 0.076, 0.076]], RL, 0.01, { rel: (t, u) => 0.007 * sin(u * 4 + t * 8), folga: 0.01, cor: (t) => (t > 0.92 ? LAT : undefined) })],
  legs: (_s, k, f) => [P([[k[0], k[1] + 0.24, k[2] - 0.01, 0.075, 0.08, 0.08], [k[0], k[1], k[2], 0.062, 0.066, 0.066], [f[0], 0.22, f[2], 0.07, 0.07, 0.072]], "#5e5446", 0.012, { rel: (t, a) => 0.006 * sin(a * 4 + t * 7), folga: 0.01, cor: (t) => (t > 0.95 ? "#3a3228" : undefined) })],
}); };

// ================================================================= Canequinho: gênio do tamanho do que lhe serviram
const canequinho = (): Def => {
  const L = "#8a8c98", LT = "#dce0ea", braco = (s: number): Bone[] => { const a: V3 = [0.11 * s, 0.56, 0.02], q = curva([a, [0.2 * s, 0.5, 0.08], [0.24 * s, 0.56, 0.16], [0.22 * s, 0.66, 0.2]], 7), m = q[7]; const tubinho = (de: number, ate: number) => P(q.slice(de, ate).map((v, k) => { const w = 0.03 - (de + k) * 0.0015; return [...v, w, w, w]; }), AG, 0.01, { cor: (t) => (de && t > 0.72 ? AGT : undefined) }); return [{ at: a, parent: 1, prims: [tubinho(0, 5)] }, { at: q[4], parent: s > 0 ? 3 : 5, prims: [tubinho(3, 8), ell(m, [0.038, 0.036, 0.034], AG, 0.01), ...[-1, 0, 1].map((i) => cone([m[0] + i * 0.018, m[1] + 0.02, m[2]], [m[0] + i * 0.034, m[1] + 0.066, m[2] + 0.012], 0.012, 0.006, AGT, 0.004)), bracelete(q[4], q[7], 0.1, 0.5, 0.036, 0.034, LAT, 0.002)] }]; };
  const tronco: Bone = { at: [0, 0.34, 0], parent: 0, prims: [
    // corpo de água que sai torcido, barriga, cabeção
    P([[0, 0.3, 0, 0.16, 0.16, 0.16], [0, 0.4, 0, 0.1, 0.095, 0.095], [0, 0.5, 0.004, 0.115, 0.1, 0.1], [0, 0.58, 0, 0.09, 0.075, 0.08], [0, 0.63, 0.006, 0.05, 0.05, 0.05]], AG, 0.014, { rel: (t, a) => 0.009 * sin(a * 3 + t * 12) * (1 - t), folga: 0.012, cor: (t, a) => (t < 0.14 ? AGT : sin(a * 3 + t * 12) > 0.8 ? mistura(AG, AGT, 0.5) : undefined) }),
  ] }, cabeca: Bone = { at: [0, 0.6, 0.01], parent: 1, prims: [
    P([[0, 0.61, 0.03, 0.055, 0.055, 0.05], [0, 0.67, 0.02, 0.115, 0.105, 0.1], [0, 0.76, 0.0, 0.138, 0.122, 0.128], [0, 0.85, -0.02, 0.1, 0.085, 0.1], [0, 0.93, -0.06, 0.045, 0.04, 0.05], [0.01, 1.0, -0.12, 0.022, 0.02, 0.024], [0.02, 1.02, -0.18, 0.006, 0.006, 0.006]], AG, 0.014, { cor: (t, a) => (t > 0.6 ? mistura(AG, AGT, (t - 0.6) * 1.6) : abs(a) < 0.5 && t < 0.3 ? mistura(AG, AGT, 0.3) : undefined) }),
    // sobrancelha brava, olhão, boca aberta mostrando que está seco
    ...both((s) => [paint(ell([0.052 * s, 0.77, 0.118], [0.04, 0.034, 0.05], AGD)), ell([0.052 * s, 0.768, 0.108], [0.03, 0.026, 0.022], "#fff4d0", 0.002), paint(ell([0.049 * s, 0.764, 0.13], [0.013, 0.016, 0.02], "#c84a1a")), P([[0.018 * s, 0.79, 0.13, 0.01, 0.01, 0.012], [0.055 * s, 0.812, 0.12, 0.014, 0.012, 0.012], [0.1 * s, 0.838, 0.085, 0.006, 0.007, 0.007]], AGD, 0.004), cone([0.12 * s, 0.75, 0], [0.225 * s, 0.81, -0.05], 0.03, 0.004, AG, 0.012), ring([0.15 * s, 0.735, -0.01], 0.022, 0.006, LATT, 0.001, { rot: [0, 0, PI / 2] } as Partial<Prim>)]),
    carve(ell([0, 0.685, 0.13], [0.04, 0.024, 0.04], AGD), 0.006), paint(ell([0, 0.685, 0.11], [0.046, 0.03, 0.04], "#0e3a42")), ...[-0.022, 0.0, 0.022].map((x) => cone([x, 0.703, 0.118], [x, 0.688, 0.12], 0.008, 0.003, "#ffffff", 0.001)),
  ] };
  return thing([
    // o caneco, com a risca do meio e a alça; ele mora daí pra cima
    P([[0, 0.02, 0, 0.165, 0.165, 0.165, 2], [0, 0.05, 0, 0.17, 0.17, 0.17], [0, 0.18, 0, 0.176, 0.176, 0.176], [0, 0.31, 0, 0.186, 0.186, 0.186], [0, 0.335, 0, 0.196, 0.196, 0.196], [0, 0.35, 0, 0.185, 0.185, 0.185]], L, 0.004, { cor: (t, a) => (t > 0.46 && t < 0.54 ? CRU : t > 0.93 ? LT : t < 0.08 ? "#5e606c" : sin(a * 2 + 0.8) > 0.9 ? LT : undefined) }), ...tubo([[-0.18, 0.28, 0], [-0.3, 0.27, 0], [-0.31, 0.13, 0], [-0.17, 0.09, 0]], 9, () => 0.022, L, 0.006), paint(ell([0.06, 0.12, 0.17], [0.03, 0.045, 0.03], "#5e606c")),
  ], "pula", { cy: 0.3, top: 0.95, scale: 1.0, voxel: 0.0125, glow: "#02181c", more: [tronco, cabeca, ...braco(1), ...braco(-1)], extra: ({ t, B, st, s: seg }, w, h) => {
    // o caneco é duro; quem dobra é o de água: cintura, cabeça, ombro e cotovelo
    if (st === "dead") { const q = seg ?? 0, a = sm(q / 0.35); E(B[1], 0.7 * a, 0, 0.2 * a), E(B[2], 0.6 * a, 0, 0), E(B[3], 1.1 * a, 0, 0.5 * a), E(B[4], 0.6 * a, 0, 0), E(B[5], 1.1 * a, 0, -0.5 * a), E(B[6], 0.6 * a, 0, 0); return; }
    E(B[1], 0.06 * sin(t * 4.3) - 0.45 * w + 0.6 * h, 0.12 * sin(t * 2.1), 0.1 * sin(t * 3.2)), E(B[2], -0.05 * sin(t * 4.3 - 0.8) - 0.3 * w + 0.25 * h, 0.2 * sin(t * 1.3), -0.08 * sin(t * 3.2 - 0.7));
    E(B[3], 0.3 * sin(t * 5) - 1.3 * w + 0.9 * h, 0, 0.3 + 0.2 * sin(t * 4)), E(B[4], 0.25 * sin(t * 5 - 0.9) - 0.6 * w + 0.4 * h, 0, 0), E(B[5], 0.3 * sin(t * 5 + 1.4) - 1.3 * w + 0.9 * h, 0, -0.3 - 0.2 * sin(t * 4 + 1)), E(B[6], 0.25 * sin(t * 5 + 0.5) - 0.6 * w + 0.4 * h, 0, 0);
  } });
};

// ================================================================= Água Presa: coluna que aprendeu a ficar em pé, com um cano de coluna vertebral
const aguaPresa = (): Def => {
  const c = AG, espuma = (t: number, a: number) => sin(a * 4 + t * 9), r = dado(61);
  const braco = (s: number): Bone[] => { const a: V3 = [0.2 * s, 1.02, 0.02], q = curva([a, [0.38 * s, 0.94, 0.08], [0.44 * s, 0.72, 0.2], [0.36 * s, 0.6, 0.38]], 9), m = q[9], pedaco = (de: number, ate: number): Prim => P(q.slice(de, ate).map((v, k) => { const i = de + k, w = 0.062 + i * 0.006; return [...v, w, w, w]; }), c, 0.02, { rel: (t, u) => 0.01 * sin(u * 3 + (de + t * (ate - de)) * 1.7), folga: 0.012, cor: (t, u) => (sin(u * 3 + (de + t * (ate - de)) * 1.7) > 0.74 ? AGT : undefined) }); return [{ at: a, parent: 0, prims: [pedaco(0, 6)] }, { at: q[5], parent: s > 0 ? 1 : 3, prims: [pedaco(5, 10), ell([m[0], m[1] - 0.02, m[2] + 0.04], [0.13, 0.11, 0.13], c, 0.03), ...[-1, 0, 1].map((i) => P([[m[0] + i * 0.055, m[1] - 0.04, m[2] + 0.12, 0.04, 0.038, 0.04], [m[0] + i * 0.08, m[1] - 0.08, m[2] + 0.22, 0.03, 0.03, 0.03], [m[0] + i * 0.085, m[1] - 0.15, m[2] + 0.26, 0.012, 0.014, 0.012]], AGT, 0.02))] }]; };
  return thing([
    // tromba larga no chão, cintura, ombro de onda que quebra pra frente
    P([[0, 0.03, 0, 0.4, 0.36, 0.36], [0, 0.1, 0, 0.33, 0.3, 0.3], [0, 0.32, 0, 0.19, 0.17, 0.17], [0, 0.6, 0, 0.17, 0.15, 0.15], [0, 0.88, 0.0, 0.25, 0.19, 0.19], [0, 1.06, 0.01, 0.27, 0.18, 0.19], [0, 1.17, 0.02, 0.15, 0.12, 0.13]], c, 0.03, { rel: (t, a) => 0.02 * espuma(t, a) * (1 - 0.6 * t) + (t < 0.08 ? 0.02 * sin(a * 11) : 0), folga: 0.03, cor: (t, a) => (t < 0.05 || (t < 0.14 && sin(a * 11) > 0.5) ? "#f0ffff" : espuma(t, a) > 0.78 ? AGT : espuma(t, a) < -0.82 ? AGD : undefined) }),
    // o cano de latão que atravessa ela: foi por aí que entrou
    ...tubo([[-0.02, 0.24, -0.1], [0.0, 0.6, -0.13], [0.01, 0.95, -0.17], [0.02, 1.24, -0.24], [0.1, 1.38, -0.26]], 10, () => 0.036, LAT, 0.006), ...[0.5, 0.86, 1.14].map((y) => ring([0.005, y, -0.13 - (y - 0.5) * 0.12], 0.044, 0.015, LATT, 0.002)), P([[0.1, 1.38, -0.26, 0.036, 0.036, 0.036], [0.17, 1.41, -0.27, 0.06, 0.06, 0.06], [0.2, 1.42, -0.27, 0.074, 0.07, 0.07]], LAT, 0.003),
    // cabeça: gota virada com crista; dois redemoinhos escuros com luz
    P([[0, 1.14, 0.06, 0.07, 0.07, 0.07], [0, 1.22, 0.07, 0.125, 0.12, 0.12], [0, 1.33, 0.05, 0.142, 0.13, 0.14], [0, 1.44, 0.01, 0.1, 0.09, 0.115], [0, 1.53, -0.06, 0.055, 0.05, 0.07], [0, 1.57, -0.16, 0.02, 0.02, 0.028]], c, 0.03, { rel: (t, a) => 0.007 * sin(a * 4 + t * 8), folga: 0.012, cor: (t, a) => (t > 0.7 ? mistura(c, AGT, 0.6) : sin(a * 4 + t * 8) > 0.86 ? AGT : undefined) }),
    ...both((s) => [paint(ell([0.056 * s, 1.315, 0.19], [0.042, 0.03, 0.05], AGD)), ell([0.056 * s, 1.312, 0.176], [0.024, 0.017, 0.016], "#f4ffff", 0.001), paint(ell([0.056 * s, 1.312, 0.195], [0.024, 0.016, 0.02], "#ffffff")), P([[0.02 * s, 1.335, 0.19, 0.008, 0.009, 0.01], [0.062 * s, 1.36, 0.176, 0.013, 0.012, 0.012], [0.11 * s, 1.358, 0.13, 0.006, 0.007, 0.007]], AGT, 0.006)]),
    pp([[-0.05, 1.225, 0.16, 0.012, 0.008, 0.03], [0, 1.215, 0.18, 0.018, 0.011, 0.03], [0.05, 1.225, 0.16, 0.012, 0.008, 0.03]], AGD),
    // gotas soltas e uma moeda, um botão e uma chave que ela engoliu
    ...Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, d = 0.36 + r() * 0.12; return ell([sin(a) * d, 0.12 + r() * 0.2, cos(a) * d], [0.022, 0.03, 0.022], AGT, 0.006); }), ell([0.08, 0.72, 0.13], [0.034, 0.034, 0.012], LATT, 0.002), ell([-0.09, 0.5, 0.13], [0.024, 0.024, 0.01], LAT, 0.002),
  ], "flutua", { cy: 0.72, top: 1.5, mole: true, scale: 1.26, voxel: 0.0162, alpha: 0.93, glow: "#03262c", more: [...braco(1), ...braco(-1)], extra: ({ t, B, st, s: seg, root, run }, w, h) => {
    // morre soltando: perde a altura, abre no chão e vira poça
    if (st === "dead") { const q = seg ?? 0, a = sm(q / 0.7), tr = 0.04 * sin(q * 22) * Math.exp(-q * 3); root.position.set(0, -0.1 * a, 0), B[0].scale.set(1 + 0.75 * a + tr, max(0.09, 1 - 0.91 * a), 1 + 0.75 * a - tr); for (const i of [1, 3]) E(B[i], 0.9 * a, 0, (i === 1 ? -0.7 : 0.7) * a); return; }
    const o = sin(t * 2.2), u = sin(t * 2.2 - 0.9);
    E(B[1], 0.12 * o - 1.2 * w + 0.9 * h + 0.3 * run, 0, 0.12 * u + 0.35 * w), E(B[2], 0.16 * u - 0.8 * w + 0.7 * h, 0, 0), E(B[3], -0.12 * o - 1.2 * w + 0.9 * h + 0.3 * run, 0, -0.12 * u - 0.35 * w), E(B[4], -0.16 * u - 0.8 * w + 0.7 * h, 0, 0);
  } });
};

export const FORTE_COMUNS: Record<string, () => Def> = { "guarda-barro": guarda, "carregador-barro": carregador, sedento, canequinho, "agua-presa": aguaPresa };
export { AG, AGD, AGT, BA, BAD, BAT, CRU, LAT, LATT, P, RL, RLD, RLT, SEDE, anel, deBarro, dedos, forno, lancaB, numero, olhos, pp, racha };
void mais, void mvAll, void cos;

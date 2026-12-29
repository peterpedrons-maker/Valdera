import { calo, forma, soma } from "../forma";
import { box, cone, ell, paint, ring, type Prim } from "../sculpt";
import { abs, add, both, cos, grow, max, mvAll, PI, sin, type Def, type V3 } from "./base";
import { mais } from "./chefes-feras";
import type { AnatQ } from "./juntas";
import { quad } from "./quad";

// CAVALOS: o da cidade, o da carroça e o que se monta são o mesmo bicho, com pelagem e arreio diferentes. O esqueleto e o passo vêm de quad.ts;
// o corpo é todo daqui, num contorno só: cernelha alta, dorso que cede, garupa redonda, ventre recolhido, pescoço arqueado e cabeça
// comprida com ganacha funda. Crina, topete e cauda são mechas curvas, uma por cima da outra.
export interface Pelagem { m: string; l: string; d: string; crina: [string, string]; casco?: string; meias?: number; frente?: "estrela" | "risca" | "lisa"; manchas?: boolean; rodelas?: string; pena?: boolean }
export const PELAGEM = {
  baio: { m: "#8c4c28", l: "#bb7c4c", d: "#2c1c18", crina: ["#2c1e1c", "#4a322c"], frente: "estrela" },
  alazao: { m: "#b2632e", l: "#dc9a5c", d: "#7c3c1c", crina: ["#f0cc92", "#d09a58"], meias: 4, frente: "risca" },
  tordilho: { m: "#a9aeba", l: "#e6e9ee", d: "#565b69", crina: ["#eef0f4", "#b4bac6"], rodelas: "#cdd2da" },
  preto: { m: "#3a3642", l: "#5c5868", d: "#1e1b22", crina: ["#24202a", "#464054"], meias: 2, frente: "estrela", pena: true },
  malhado: { m: "#f0e8dc", l: "#fffaf2", d: "#c4b4a2", crina: ["#f4ece0", "#7a4428"], manchas: true, frente: "lisa", pena: true, meias: 4 },
  palomino: { m: "#d9a552", l: "#f6dba4", d: "#a87430", crina: ["#fff6e2", "#e8d2a4"], meias: 4, frente: "risca" },
} satisfies Record<string, Pelagem>;
export type Arreio = "cabresto" | "carroca" | "viagem" | "tropa" | "guerra";
interface Pano { manta: string; barra: string; couro: string; metal: string }
const PANO: Record<Arreio, Pano> = {
  cabresto: { manta: "#8a3a2c", barra: "#e0b860", couro: "#5a3422", metal: "#c8a050" },
  carroca: { manta: "#6a4a34", barra: "#c89a5a", couro: "#4a2c1e", metal: "#b8bcc4" },
  viagem: { manta: "#8a2f3a", barra: "#e6c066", couro: "#6a3c24", metal: "#d8ae4a" },
  tropa: { manta: "#2f6a5c", barra: "#f0e0b0", couro: "#4a2e20", metal: "#a2a9b8" },
  guerra: { manta: "#2c4a86", barra: "#e8c25a", couro: "#3a2418", metal: "#8a95a8" },
};
const BRANCO = "#ece3d6", MANCHA = "#8a4a2a";
// pintura da pelagem no próprio contorno (não vaza pro arreio): t vai da garupa (0) ao peito (1); a, em volta do corpo
const borda = (t: number, a: number) => 0.18 * sin(t * 23 + a * 5) + 0.12 * sin(a * 11 - t * 31);
const pelagem = (c: Pelagem, m: [number, number, number, number][]) => (t: number, a: number): string | undefined => {
  if (c.manchas) for (const [x, y, rx, ry] of m) if (((t - x) / rx) ** 2 + ((a - y) / ry) ** 2 < 1 + borda(t, a) * 1.6) return MANCHA;
  if (c.rodelas && abs(a) < 2.2) { const u = t * 17, l = Math.floor(u), v = a * 4.4 + (l % 2) * 0.5, k = Math.floor(v), d = Math.hypot(u - l - 0.5, (v - k - 0.5) * 0.9); if (d < 0.27 + 0.08 * sin(l * 5.1 + k * 3.7)) return c.rodelas; }
  return undefined;
};
const L = 0.6, W = 0.225, H = 0.24, LEG = 0.86, Y = LEG + H * 0.55, N: V3 = [0, Y + H * 0.45 + 0.46, L * 0.82 + 0.25];
// a linha da crina, da cernelha à nuca
const CRISTA: V3[] = [[0, Y + 0.225, 0.14], [0, Y + 0.355, 0.34], [0, Y + 0.485, 0.5], [0, Y + 0.6, 0.62], [0, Y + 0.65, 0.695]];
const crista = (t: number): V3 => { const u = max(0, Math.min(3.999, t * 4)), i = Math.floor(u), k = u - i, a = CRISTA[i], b = CRISTA[i + 1]; return [0, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
// mecha de pelo: fita que começa larga e termina em ponta
const mecha = (p: V3[], w: number, cor: string, fim = 0.006): Prim => forma(p.map((q, i) => { const t = i / (p.length - 1), k = i ? 1 - t * 0.78 : 0.8; return [...q, max(fim, w * k), max(0.005, w * 0.42 * k), max(0.005, w * 0.42 * k), 2]; }), cor, 0.014, { up: [1, 0, 0] });

function tronco(c: Pelagem): Prim[] {
  const corpo = forma([
    [0, Y + 0.07, -0.7, 0.05, 0.07, 0.09], [0, Y + 0.055, -0.62, 0.15, 0.17, 0.19], [0, Y + 0.035, -0.46, 0.222, 0.225, 0.225, 2.1], [0, Y + 0.03, -0.28, 0.225, 0.2, 0.2, 2.1], [0, Y + 0.0, -0.06, 0.222, 0.185, 0.215, 2.1],
    [0, Y - 0.005, 0.14, 0.228, 0.215, 0.24, 2.1], [0, Y + 0.005, 0.32, 0.212, 0.245, 0.255, 2.05], [0, Y - 0.005, 0.47, 0.196, 0.23, 0.235, 2.1], [0, Y - 0.01, 0.57, 0.165, 0.2, 0.205, 2.1], [0, Y - 0.012, 0.635, 0.11, 0.14, 0.145, 2], [0, Y - 0.012, 0.665, 0.05, 0.07, 0.075, 2],
  ], c.m, 0.05, { folga: 0.03, rel: soma(calo(0.24, 1.2, 0.1, 0.6, 0.014), calo(0.66, 1.35, 0.07, 0.55, 0.016), calo(0.5, 1.7, 0.09, 0.6, -0.012)), cor: (t, a) => pelagem(c, [[0.2, 0.9, 0.16, 0.75], [0.62, 1.7, 0.1, 0.6], [0.44, -0.8, 0.15, 0.8], [0.8, -1.2, 0.1, 0.7], [0.13, -0.8, 0.12, 0.6], [0.7, -0.5, 0.1, 0.5]])(t, a) ?? (abs(a) > 2.55 ? c.l : undefined) });
  const pescoco = forma([[0, Y + 0.05, 0.34, 0.16, 0.25, 0.27], [0, Y + 0.2, 0.47, 0.124, 0.2, 0.215, 2], [0, Y + 0.345, 0.585, 0.094, 0.158, 0.165, 2], [0, Y + 0.475, 0.685, 0.077, 0.126, 0.125, 2], [0, Y + 0.56, 0.74, 0.062, 0.09, 0.085, 2]], c.m, 0.06, { folga: 0.012, rel: soma(calo(0.4, 1.3, 0.3, 0.3, 0.009), calo(0.5, 2.1, 0.3, 0.25, -0.01)), cor: pelagem(c, [[0.45, 1.7, 0.2, 0.6], [0.75, -1.6, 0.16, 0.6]]) });
  const p: Prim[] = [corpo, pescoco];
  // crina: um lençol cheio por baixo (nada de buraco nem de serrote) e as mechas compridas por cima. Cai quase toda pra um lado; do outro, uma franja curta
  const T = [0.02, 0.22, 0.42, 0.62, 0.82, 0.99], meio = T.map(crista);
  p.push(forma(meio.map((q, i) => [0, q[1] + 0.004, q[2], 0.036, i === 0 ? 0.016 : 0.03, 0.05]), c.crina[0], 0.02, { up: [0, 0.6, -0.8] }));
  for (const [s, lg, cai] of [[1, 0.128, 0.27], [-1, 0.104, 0.15]]) {
    p.push(forma(meio.map((q, i) => { const f = i === 0 ? 0.5 : 1, a = lg * (1 - T[i] * 0.42); return [a * 0.86 * s, q[1] - cai * 0.36 * f, q[2] + 0.04, 0.02, cai * 0.42 * f, cai * 0.42 * f, 2.4]; }), c.crina[0], 0.022, { up: [0.12 * s, 1, 0] }));
    const n = s > 0 ? 9 : 7;
    for (let cam = 0; cam < 2; cam++) for (let i = 0; i < n; i++) {
      const t = 0.05 + ((i + cam * 0.5) / n) * 0.93, q = crista(t), a = lg * (1 - t * 0.42), c2 = cai * (1 + 0.16 * sin(i * 2.7 + cam)) * (1 - 0.18 * t), f = 0.028 * sin(i * 1.9 + cam * 2);
      p.push(mecha([[0.006 * s, q[1] + 0.03, q[2] - 0.004], [a * 0.72 * s, q[1] + 0.012, q[2] + 0.014], [(a + 0.012) * s, q[1] - c2 * 0.42, q[2] + 0.04 + f * 0.5], [(a + 0.01) * s, q[1] - c2 * 0.98, q[2] + 0.028 + f]], 0.056, c.crina[(i + cam) % 3 ? 0 : 1], 0.012));
    }
  }
  return p;
}
function cabeca(c: Pelagem): Prim[] {
  const foc = c.d, p: Prim[] = [
    forma([[0, 0.05, -0.085, 0.045, 0.055, 0.06], [0, 0.058, -0.03, 0.078, 0.075, 0.1, 2.05], [0, 0.045, 0.06, 0.094, 0.08, 0.132, 2.1], [0, 0.012, 0.145, 0.088, 0.068, 0.12, 2.15], [0, -0.055, 0.245, 0.066, 0.053, 0.082, 2.25], [0, -0.122, 0.34, 0.055, 0.045, 0.058, 2.25], [0, -0.168, 0.405, 0.061, 0.05, 0.05, 2.1], [0, -0.198, 0.45, 0.042, 0.036, 0.034, 2]], c.m, 0.02, { folga: 0.014, rel: soma(calo(0.3, 1.9, 0.1, 0.45, 0.011), calo(0.5, 1.15, 0.12, 0.25, -0.009), calo(0.42, 0.75, 0.1, 0.22, 0.007)), cor: (t) => (t > 0.86 && !c.manchas ? foc : undefined) }),
    paint(ell([0, -0.19, 0.42], [0.09, 0.055, 0.075], c.manchas ? "#e8b8a4" : foc)),
    ...both((s) => [
      // olho grande e manso: a pálpebra em cima, a pestana e o brilho
      ell([0.083 * s, 0.052, 0.112], [0.018, 0.027, 0.03], "#1a1214", 0.002), ell([0.091 * s, 0.05, 0.114], [0.011, 0.019, 0.021], "#4a2a1a", 0.001), ell([0.095 * s, 0.049, 0.116], [0.008, 0.012, 0.013], "#120c0e", 0), ell([0.101 * s, 0.059, 0.122], [0.0045, 0.006, 0.006], "#ffffff", 0),
      forma([[0.074 * s, 0.062, 0.076, 0.008, 0.008, 0.008], [0.092 * s, 0.083, 0.106, 0.012, 0.01, 0.012], [0.082 * s, 0.07, 0.146, 0.008, 0.008, 0.008]], c.m, 0.01, { up: [0, 1, 0] }), forma([[0.074 * s, 0.034, 0.082, 0.006, 0.006, 0.006], [0.09 * s, 0.022, 0.112, 0.008, 0.007, 0.007], [0.08 * s, 0.03, 0.142, 0.006, 0.006, 0.006]], c.m, 0.008, { up: [0, 1, 0] }),
      // narina em vírgula e o canto da boca
      ell([0.043 * s, -0.16, 0.432], [0.014, 0.022, 0.018], "#1a1012", 0.002, { rot: [0.5, 0, 0.3 * s] } as Partial<Prim>), paint(cone([0.052 * s, -0.212, 0.41], [0.062 * s, -0.17, 0.33], 0.007, 0.004, "#2a1818", 0)),
    ]),
  ];
  if (c.frente === "estrela") p.push(paint(ell([0, 0.1, 0.12], [0.024, 0.06, 0.036], BRANCO)));
  if (c.frente === "risca") p.push(paint(ell([0, 0.1, 0.12], [0.028, 0.06, 0.04], BRANCO)), paint(cone([0, 0.075, 0.14], [0, -0.09, 0.38], 0.02, 0.026, BRANCO, 0)), paint(ell([0, -0.14, 0.44], [0.034, 0.05, 0.03], "#fff0e4")));
  if (c.manchas) p.push(paint(ell([0.09, 0.06, 0.05], [0.05, 0.12, 0.09], "#8a4a2a")));
  // topete por cima da testa
  for (let i = -2; i <= 2; i++) p.push(mecha([[i * 0.014, 0.115, -0.045], [i * 0.02, 0.15, 0.03], [i * 0.024 + 0.006, 0.105, 0.115], [i * 0.026 + 0.014, 0.03 - abs(i) * 0.012, 0.175]], 0.03, c.crina[abs(i) % 2], 0.004));
  return p;
}
// cabeçada: focinheira, faceira, testeira e cisgola, com a rédea quando tem quem segure
const cabecada = (o: Pano, redea: boolean): Prim[] => [
  ring([0, -0.082, 0.275], 0.072, 0.0085, o.couro, 0.002, { rot: [-0.95, 0, 0], sz: 1.05 } as Partial<Prim>), cone([-0.09, 0.098, 0.035], [0.09, 0.098, 0.035], 0.0095, 0.0095, o.couro, 0.003),
  ...both((s) => [cone([0.07 * s, -0.075, 0.275], [0.099 * s, 0.05, 0.055], 0.0085, 0.0085, o.couro, 0.002), cone([0.099 * s, 0.05, 0.055], [0.072 * s, 0.13, -0.02], 0.0085, 0.0085, o.couro, 0.002), cone([0.1 * s, 0.04, 0.05], [0.05 * s, -0.1, 0.04], 0.007, 0.007, o.couro, 0.002), ell([0.077 * s, -0.08, 0.276], [0.012, 0.018, 0.018], o.metal, 0.001), ell([0.103 * s, 0.05, 0.055], [0.009, 0.017, 0.017], o.metal, 0.001),
    ...(redea ? [ring([0.066 * s, -0.185, 0.36], 0.019, 0.005, o.metal, 0.001, { rot: [0, 0, PI / 2] } as Partial<Prim>), cone([0.068 * s, -0.09, 0.28], [0.066 * s, -0.17, 0.355], 0.007, 0.007, o.couro, 0.002)] : [])]),
];
const manta = (o: Pano, z0: number, z1: number, baixo: number, fora = 0): Prim[] => {
  const zm = (z0 + z1) / 2, m = (z1 - z0) / 2;
  return [
    forma([[0, Y + 0.012, z0, 0.238, 0.212, 0.0, 2.2], [0, Y + 0.012, zm, 0.241, 0.216, 0.0, 2.2], [0, Y + 0.012, z1, 0.24, 0.236, 0.0, 2.2]], o.manta, 0.012),
    ...both((s) => [box([(0.238 + fora) * s, Y - baixo / 2 + 0.02, zm], [0.012, baixo / 2 + 0.02, m], o.manta, 0.012, [0, 0, 0.05 * s], 0.006), box([(0.243 + fora) * s, Y - baixo + 0.012, zm], [0.012, 0.013, m + 0.004], o.barra, 0.004, [0, 0, 0.05 * s], 0.003), ...[z0, z1].map((z) => box([(0.243 + fora) * s, Y - baixo / 2 + 0.02, z], [0.0115, baixo / 2 + 0.02, 0.012], o.barra, 0.004, [0, 0, 0.05 * s], 0.003))]),
  ];
};
const sela = (o: Pano, S = -0.03): Prim[] => [
  // assento fundo, arção na frente, patilha atrás, abas, barrigueira e estribo
  forma([[0, Y + 0.225, S - 0.21, 0.13, 0.05, 0.03], [0, Y + 0.232, S - 0.13, 0.14, 0.035, 0.03], [0, Y + 0.225, S, 0.105, 0.028, 0.03], [0, Y + 0.245, S + 0.12, 0.1, 0.045, 0.03], [0, Y + 0.265, S + 0.17, 0.085, 0.04, 0.03]], o.couro, 0.016),
  forma([[-0.12, Y + 0.255, S - 0.205, 0.02, 0.03, 0.03], [-0.07, Y + 0.31, S - 0.225, 0.022, 0.038, 0.04], [0, Y + 0.325, S - 0.23, 0.022, 0.04, 0.045], [0.07, Y + 0.31, S - 0.225, 0.022, 0.038, 0.04], [0.12, Y + 0.255, S - 0.205, 0.02, 0.03, 0.03]], o.couro, 0.012, { up: [0, 1, 0] }), cone([0, Y + 0.27, S + 0.165], [0, Y + 0.35, S + 0.19], 0.03, 0.02, o.couro, 0.008), ell([0, Y + 0.362, S + 0.192], [0.03, 0.02, 0.028], o.metal, 0.003),
  ring([0, Y - 0.01, S + 0.1], 0.238, 0.013, o.couro, 0.003, { sz: 1 , rot: [PI / 2, 0, 0] } as Partial<Prim>),
  ...both((s) => [box([0.232 * s, Y + 0.05, S + 0.02], [0.012, 0.13, 0.1], o.couro, 0.03, [0, 0, 0.2 * s], 0.008), forma([[0.25 * s, Y + 0.04, S + 0.05, 0.014, 0.026, 0.026], [0.262 * s, Y - 0.1, S + 0.06, 0.013, 0.02, 0.02], [0.268 * s, Y - 0.225, S + 0.07, 0.013, 0.018, 0.018]], o.couro, 0.004, { up: [0, 0, 1] }), ring([0.27 * s, Y - 0.268, S + 0.072], 0.05, 0.014, o.metal, 0.002, { rot: [PI / 2, 0, 0] } as Partial<Prim>), box([0.27 * s, Y - 0.318, S + 0.075], [0.046, 0.012, 0.034], o.metal, 0.006)]),
];
const peitoral = (o: Pano, k = 1): Prim[] => [...both((s) => [forma([[0.232 * s, Y + 0.12, 0.2, 0.013, 0.018 * k, 0.018 * k], [0.215 * s, Y + 0.07, 0.4, 0.013, 0.018 * k, 0.018 * k], [0.14 * s, Y + 0.03, 0.588, 0.013, 0.018 * k, 0.018 * k], [0, Y + 0.02, 0.664, 0.013, 0.018 * k, 0.018 * k]], o.couro, 0.004)]), ell([0, Y + 0.02, 0.674], [0.034, 0.038, 0.014], o.metal, 0.003), ell([0, Y + 0.02, 0.687], [0.016, 0.02, 0.01], o.manta, 0.001)];
const alforje = (o: Pano): Prim[] => [...both((s) => [box([0.255 * s, Y + 0.0, -0.4], [0.048, 0.1, 0.1], o.couro, 0.03, [0, 0, 0.06 * s], 0.01), box([0.272 * s, Y + 0.052, -0.4], [0.042, 0.056, 0.106], "#7a4a2e", 0.024, [0, 0, 0.06 * s], 0.006), ell([0.318 * s, Y + 0.01, -0.4], [0.01, 0.016, 0.016], o.metal, 0.001)]), cone([-0.16, Y + 0.295, -0.335], [0.16, Y + 0.295, -0.335], 0.05, 0.05, "#a8885a", 0.01), ...[-0.09, 0.09].map((x) => ring([x, Y + 0.295, -0.335], 0.05, 0.008, o.couro, 0.002, { rot: [0, 0, PI / 2] } as Partial<Prim>)), ...both((s) => [paint(ring([0.162 * s, Y + 0.295, -0.335], 0.028, 0.008, "#8a7450", 0, { rot: [0, 0, PI / 2] } as Partial<Prim>))])];

export function cavalo(c: Pelagem, a: Arreio, scale = 1): Def {
  const o = PANO[a], casco = c.casco ?? "#4a3a32", q = quad({
    c: { m: c.m, l: c.l, d: c.d, eye: "#2a1a16", pk: "#c89088" }, L, W, H, leg: LEG, lr: 0.075, chest: 1.0, rump: 1.05, foot: "casco", fc: casco, neck: [0.46, 0.25, 0.13], tail: "rabicho", a: "chifre", pelo: 0, hs: 1, scale: 1.12 * scale,
    head: { r: [0.1, 0.13, 0.16], sn: [0.265, 0.088, 0.062, 0.19], ear: { t: "ponta", n: 0.72 } }, tex: { [c.m]: 5, [c.l]: 5, [c.d]: 5, [o.couro]: 0, [o.manta]: 6, [o.metal]: 7, [BRANCO]: 5, [MANCHA]: 5, ...(c.rodelas ? { [c.rodelas]: 5 } : {}) }, manias: ["pasta", "sacode", "pasta", "patada"], reto: true,
  });
  const arreio: Prim[] = [], rosto = cabecada(o, a !== "cabresto");
  if (a === "viagem") arreio.push(...manta(o, -0.3, 0.2, 0.17), ...sela(o), ...peitoral(o), ...alforje(o));
  if (a === "tropa") arreio.push(...manta(o, -0.36, 0.22, 0.24), ...sela(o), ...peitoral(o, 1.5), ...both((s) => Array.from({ length: 6 }, (_, i) => cone([0.248 * s, Y - 0.225, -0.32 + i * 0.102], [0.254 * s, Y - 0.3, -0.322 + i * 0.102], 0.018, 0.024, o.barra, 0.004))), cone([-0.16, Y + 0.3, -0.33], [0.16, Y + 0.3, -0.33], 0.052, 0.052, o.barra, 0.01));
  if (a === "carroca") arreio.push(
    // coleira de tração estofada, com as hastes de metal, e o selote com a argola da vara
    ...both((s) => [forma([[0, Y + 0.385, 0.3, 0.03, 0.034, 0.034], [0.11 * s, Y + 0.32, 0.35, 0.036, 0.04, 0.04], [0.205 * s, Y + 0.13, 0.455, 0.038, 0.046, 0.046], [0.17 * s, Y - 0.09, 0.575, 0.036, 0.044, 0.044], [0, Y - 0.2, 0.62, 0.03, 0.036, 0.036]], "#4a2c1e", 0.012, { up: [0, 0.5, 0.86] })]), ...both((s) => [forma([[0.05 * s, Y + 0.41, 0.33, 0.014, 0.018, 0.018], [0.155 * s, Y + 0.32, 0.385, 0.014, 0.018, 0.018], [0.246 * s, Y + 0.13, 0.485, 0.014, 0.02, 0.02], [0.205 * s, Y - 0.09, 0.605, 0.014, 0.018, 0.018]], o.metal, 0.004), cone([0.05 * s, Y + 0.41, 0.33], [0.07 * s, Y + 0.49, 0.3], 0.016, 0.013, o.metal, 0.003), ell([0.072 * s, Y + 0.5, 0.297], [0.024, 0.024, 0.024], o.barra, 0.001), cone([0.25 * s, Y + 0.06, 0.5], [0.245 * s, Y - 0.02, -0.6], 0.016, 0.016, o.couro, 0.004), cone([0.2 * s, Y + 0.17, -0.02], [0.24 * s, Y - 0.12, -0.02], 0.02, 0.02, o.couro, 0.004), ring([0.25 * s, Y - 0.02, -0.02], 0.024, 0.007, o.metal, 0.002, { rot: [0, 0, PI / 2] } as Partial<Prim>)]),
    ell([0, Y + 0.2, -0.02], [0.13, 0.04, 0.07], o.couro, 0.01), ring([0, Y - 0.01, -0.02], 0.232, 0.013, o.couro, 0.003, { rot: [PI / 2, 0, 0] } as Partial<Prim>), forma([[0, Y + 0.245, -0.08, 0.016, 0.01, 0.01], [0, Y + 0.245, -0.4, 0.016, 0.01, 0.01], [0, Y + 0.2, -0.66, 0.016, 0.01, 0.01]], o.couro, 0.004));
  if (a === "guerra") {
    // gualdrapa até o joelho, peito e garupa de chapa, e a testeira de ferro com espigão
    const M = o.metal, D = "#6a7488";
    arreio.push(...manta({ ...o, barra: o.barra }, -0.66, 0.18, 0.36, 0.022), ...sela({ ...o, manta: "#8a2f3a" }), forma([[0, Y + 0.05, -0.72, 0.09, 0.12, 0.1], [0, Y + 0.05, -0.62, 0.2, 0.205, 0.16], [0, Y + 0.045, -0.46, 0.246, 0.238, 0.08, 2.15], [0, Y + 0.045, -0.36, 0.246, 0.215, 0.0, 2.15]], M, 0.01), ...[-0.44, -0.56].map((z) => paint(box([0, Y + 0.1, z], [0.4, 0.3, 0.008], o.barra, 0))),
      forma([[0, Y + 0.02, 0.4, 0.232, 0.12, 0.2, 2.15], [0, Y + 0.01, 0.54, 0.2, 0.14, 0.2, 2.1], [0, Y + 0.01, 0.66, 0.13, 0.12, 0.15], [0, Y + 0.02, 0.725, 0.04, 0.05, 0.06]], M, 0.012), ell([0, Y + 0.03, 0.73], [0.05, 0.055, 0.02], o.barra, 0.004), cone([0, Y + 0.03, 0.74], [0, Y + 0.03, 0.82], 0.026, 0.004, M, 0.004),
      ...[0.2, 0.36, 0.52, 0.68, 0.84].flatMap((t, i) => { const u = crista(t); return [forma([[-0.13 + t * 0.045, u[1] - 0.09, u[2] + 0.06, 0.056, 0.01, 0.01], [-0.06, u[1] + 0.02, u[2] + 0.0, 0.06, 0.012, 0.012], [0.0, u[1] + 0.05, u[2] - 0.02, 0.06, 0.012, 0.012], [0.06, u[1] + 0.02, u[2] + 0.0, 0.06, 0.012, 0.012]], i % 2 ? D : M, 0.006, { up: [0, 0.5, -0.86] })]; }));
    rosto.push(forma([[0, 0.142, -0.02, 0.075, 0.012, 0.03], [0, 0.132, 0.06, 0.088, 0.012, 0.04, 2.4], [0, 0.092, 0.15, 0.08, 0.012, 0.035, 2.4], [0, 0.01, 0.26, 0.06, 0.012, 0.03, 2.4], [0, -0.066, 0.35, 0.05, 0.01, 0.02, 2.4]], M, 0.008), paint(cone([0, 0.15, 0.06], [0, -0.06, 0.36], 0.012, 0.012, o.barra, 0)), ell([0, 0.148, 0.09], [0.03, 0.02, 0.034], o.barra, 0.003), cone([0, 0.15, 0.09], [0, 0.29, 0.15], 0.02, 0.003, M, 0.003), ...[-1, 0, 1].map((i) => mecha([[i * 0.02, 0.15, -0.04], [i * 0.045, 0.3, -0.07], [i * 0.07, 0.36, -0.17], [i * 0.08, 0.3, -0.27]], 0.04, i ? o.manta : o.barra)));
  }
  q.bones[0].prims = [...tronco(c), ...arreio];
  q.bones[1].prims = mvAll(grow([...cabeca(c), ...rosto], 1), N);
  (q.anat as AnatQ).mand = { at: add(N, [0, -0.06, 0.1]), abre: 0.55, prims: mvAll([forma([[0, -0.062, 0.13, 0.044, 0.02, 0.04], [0, -0.118, 0.25, 0.036, 0.018, 0.034], [0, -0.176, 0.35, 0.04, 0.018, 0.026], [0, -0.204, 0.405, 0.038, 0.018, 0.022], [0, -0.212, 0.432, 0.024, 0.012, 0.014]], c.m, 0.014, { cor: (t) => (t > 0.72 ? (c.manchas ? "#e8b8a4" : c.d) : undefined) })], N) };
  // casco inteiro, meia branca e a pena de pelo em cima do casco
  const pe = (i: number): V3 => { const f = i < 2, s = i % 2 ? -1 : 1; return [W * (f ? 0.72 : 0.68) * 1.03 * s, 0, f ? L * 0.62 + 0.02 : -L * 0.7]; };
  [3, 5, 7, 9].forEach((b, i) => {
    const [x, , z] = pe(i), l: Prim[] = [forma([[x, 0.115, z - 0.01, 0.046, 0.048, 0.046], [x, 0.07, z + 0.004, 0.052, 0.056, 0.052], [x, 0.006, z + 0.018, 0.06, 0.07, 0.058]], casco, 0.006, { up: [0, 0, 1] }), paint(ring([x, 0.125, z - 0.006], 0.056, 0.01, c.l, 0))];
    if ((c.meias ?? 0) > (i + 2) % 4) l.push(paint(ell([x, 0.17, z - 0.01], [0.12, 0.13 + (i % 2) * 0.03, 0.14], BRANCO)), paint(ell([x, 0.03, z + 0.02], [0.09, 0.07, 0.1], casco)));
    if (c.pena) for (let k = 0; k < 9; k++) { const w = (k / 9) * 2 * PI; l.push(mecha([[x + sin(w) * 0.036, 0.25, z - 0.012 + cos(w) * 0.036], [x + sin(w) * 0.07, 0.16, z - 0.012 + cos(w) * 0.066], [x + sin(w) * 0.09, 0.05, z + cos(w) * 0.082]], 0.032, k % 3 ? BRANCO : c.l)); }
    q.bones[b].prims.push(...l);
  });
  // cauda: mechas longas que abrem no meio e fecham na ponta
  const ta = q.bones[10].at, cau: Prim[] = [], fim: Prim[] = [], tb = q.bones[11].at;
  for (let i = 0; i < 8; i++) { const w = (i / 8) * 2 * PI, r = 0.032; cau.push(mecha([add(ta, [sin(w) * r * 0.5, 0.02, 0.01]), add(ta, [sin(w) * r, -0.02, -0.07]), add(ta, [sin(w) * r * 1.5, -0.14, -0.12 + cos(w) * r]), add(ta, [sin(w) * r * 1.8, -0.24, -0.13 + cos(w) * r])], 0.05, c.crina[i % 3 ? 0 : 1], 0.03)); }
  for (let i = 0; i < 12; i++) { const w = (i / 12) * 2 * PI, r = 0.046 + (i % 2) * 0.014, lg = 0.46 + 0.07 * sin(i * 2.3); fim.push(mecha([add(tb, [sin(w) * r * 0.6, 0.05, cos(w) * r * 0.6]), add(tb, [sin(w) * r * 1.3, -0.12, -0.01 + cos(w) * r * 1.2]), add(tb, [sin(w) * r * 1.5, -lg * 0.62, -0.02 + cos(w) * r * 1.3]), add(tb, [sin(w) * r * 0.7, -lg, 0.0 + cos(w) * r * 0.7])], 0.05, c.crina[i % 3 ? 0 : 1])); }
  q.bones[10].prims = cau, q.bones[11].prims = fim;
  q.sela = [0, Y + 0.24 - LEG, -0.05 + L * 0.62];
  return mais(q, {});
}
// os da cidade e os da montaria. O id é o corpo que o desenho procura
export const CAVALOS: Record<string, () => Def> = {
  "cavalo-baio": () => cavalo(PELAGEM.baio, "carroca"),
  "cavalo-alazao": () => cavalo(PELAGEM.alazao, "carroca", 0.97),
  "cavalo-solto": () => cavalo(PELAGEM.tordilho, "cabresto"),
  "monta-baio": () => cavalo(PELAGEM.baio, "viagem"),
  "monta-alazao": () => cavalo(PELAGEM.alazao, "viagem"),
  "monta-tordilho": () => cavalo(PELAGEM.tordilho, "viagem"),
  "monta-malhado": () => cavalo(PELAGEM.malhado, "tropa", 1.03),
  "monta-palomino": () => cavalo(PELAGEM.palomino, "tropa"),
  "monta-guerra": () => cavalo(PELAGEM.preto, "guerra", 1.07),
};

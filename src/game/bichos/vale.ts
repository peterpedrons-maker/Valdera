import { carve, cone, ell, paint, type Prim } from "../sculpt";
import { IV, abs, both, eyes, mistura, type Bone, type Def, type Pelo } from "./base";
import type { BoneRest } from "./pele";
import { gestoQuad, type Estilo } from "./gestos4";
import type { AnatQ, Perna } from "./juntas";
import { LEAN_BEAST } from "../stance";

// As feras do Vale do Trigal (lobo, javali, urso, ratazana): os primeiros monstros do jogo, com
// mandíbula solta e cauda de três partes. O esqueleto completo sai de juntas.ts, e quem anima é gestos4.ts.
type P3 = [number, number, number];
type V3 = P3;
interface LegDef {
  hip: V3; // relativo ao corpo
  upper: Prim[]; // relativo ao quadril
  knee: V3; // relativo ao quadril
  lower: Prim[]; // relativo ao joelho
  front: boolean;
}
export interface ModelDef {
  tons: { m: string; l: string; d: string }; // pelagem
  pelo: Pelo[];
  body: Prim[];
  neck: V3;
  head: Prim[];
  jawPivot: V3; // relativo à cabeça
  jaw: Prim[];
  legs: LegDef[]; // frente-esq, frente-dir, trás-esq, trás-dir
  tailPivot: V3;
  tail: Prim[][]; // segmentos, cada um relativo ao próprio pivô
  tailSeg: V3; // deslocamento de um segmento pro próximo
  hipZ: number; // z da anca traseira (pivô da raiz)
  hipY: number;
  stride: number; // metros por ciclo de passada
  chestY: number;
  topY: number;
}


// pata com quatro dedos e unha; casco fendido
const pata = (y: number, z: number, r: number, c: string, garra = 0.35, col = IV): Prim[] => [ell([0, y, z], [r, 0.05 * (r / 0.072), r * 1.15], c, 0.025), ...[-1.5, -0.5, 0.5, 1.5].flatMap((q) => [ell([q * r * 0.5, y - 0.006, z + r * (1.08 - abs(q) * 0.13)], [r * 0.32, 0.042 * (r / 0.072), r * 0.46], c, 0.008), cone([q * r * 0.52, y - 0.004, z + r * (1.42 - abs(q) * 0.13)], [q * r * 0.56, y - 0.036, z + r * (1.5 + garra - abs(q) * 0.13)], r * 0.17, 0.003, col, 0.004)])];
const casco = (y: number, z: number, r: number, c: string): Prim[] => [-1, 1].flatMap((q) => [cone([q * r * 0.42, y + 0.05, z], [q * r * 0.5, y - 0.03, z + r * 0.34], r * 0.55, r * 0.66, c, 0.004), cone([q * r * 0.44, y + 0.06, z - r * 0.7], [q * r * 0.5, y + 0.02, z - r * 0.86], r * 0.2, r * 0.15, c, 0.004)]);

// --------------------------------------------------------------- Lobo Cinzento
function wolf(): ModelDef {
  const g = "#7d838f", gl = "#d8d2c4", gd = "#434752", dk = "#211f22", pi = "#8a5a58";
  const front = (s: number): LegDef => ({
    hip: [0.135 * s, 0.6, 0.27],
    upper: [ell([0.015 * s, 0.02, -0.01], [0.085, 0.17, 0.12], g, 0.05), cone([0, -0.02, 0], [0, -0.28, 0.02], 0.086, 0.052, g, 0.04), ell([0.02 * s, -0.13, 0.02], [0.056, 0.1, 0.07], g, 0.03)],
    knee: [0, -0.28, 0.02],
    lower: [ell([0, 0.0, 0.015], [0.048, 0.056, 0.048], g, 0.02), cone([0, 0, 0], [0, -0.24, 0], 0.05, 0.04, g, 0.02), cone([0, -0.04, -0.03], [0, -0.2, -0.03], 0.026, 0.024, g, 0.02), ...pata(-0.275, 0.02, 0.064, gl)],
    front: true,
  });
  const hind = (s: number): LegDef => ({
    hip: [0.12 * s, 0.6, -0.38],
    upper: [ell([0.02 * s, -0.03, 0.01], [0.092, 0.19, 0.155], g, 0.05), cone([0, -0.1, 0.02], [0, -0.26, 0.07], 0.086, 0.05, g, 0.04), ell([0.025 * s, -0.12, 0.06], [0.055, 0.11, 0.075], g, 0.03)],
    knee: [0, -0.26, 0.07],
    lower: [cone([0, 0, 0], [0, -0.1, -0.085], 0.05, 0.036, g, 0.02), ell([0, -0.1, -0.095], [0.036, 0.045, 0.04], g, 0.018), cone([0, -0.1, -0.085], [0, -0.265, -0.06], 0.036, 0.037, g, 0.018), ...pata(-0.292, -0.04, 0.062, gl)],
    front: false,
  });
  const body: Prim[] = [
    ell([0, 0.66, -0.14], [0.155, 0.15, 0.32], g, 0.08), ell([0, 0.66, 0.2], [0.2, 0.235, 0.25], g, 0.08), ell([0, 0.66, -0.4], [0.165, 0.165, 0.16], g, 0.07), cone([0, 0.74, 0.28], [0, 0.88, 0.42], 0.17, 0.145, g, 0.06),
    ...both((s) => [ell([0.115 * s, 0.72, 0.22], [0.1, 0.2, 0.13], g, 0.05), ell([0.075 * s, 0.6, 0.4], [0.09, 0.14, 0.08], g, 0.05), ell([0.09 * s, 0.68, -0.38], [0.1, 0.14, 0.16], g, 0.05)]), cone([0, 0.84, 0.15], [0, 0.8, -0.45], 0.035, 0.03, g, 0.05),
    paint(ell([0, 0.46, 0], [0.16, 0.09, 0.42], gl)), paint(ell([0, 0.9, -0.2], [0.13, 0.12, 0.46], gd)), paint(ell([0, 0.6, 0.47], [0.16, 0.22, 0.13], gl)),
  ];
  // juba: mechas escuras em cima e claras embaixo
  for (let i = 0; i < 13; i++) { const a = ((i / 12) * 2 - 1) * 2.2, up = Math.cos(a), R = 0.27 + (i % 2) * 0.05; body.push(cone([Math.sin(a) * 0.12, 0.8 + up * 0.1, 0.36], [Math.sin(a) * R, 0.78 + up * (R * 0.86), 0.12 - (i % 2) * 0.06], 0.075, 0.006, up > 0.55 ? gd : up > -0.1 ? g : gl, 0.03)); }
  return {
    tons: { m: g, l: gl, d: gd },
    pelo: [{ cols: [g, gl, gd], n: 78, len: 0.13, r: 0.03, flow: [0, -0.4, -1], ossos: [0], alt: gd }, { cols: [g, gd], n: 22, len: 0.075, r: 0.02, flow: [0, -0.3, -1], ossos: [1], z: [-9, 0.46] }, { cols: [g], n: 10, len: 0.08, r: 0.022, flow: [0, -1, -0.5], ossos: [2, 4, 6, 8] }, { cols: [g, gd], n: 22, len: 0.13, r: 0.026, flow: [0, -0.2, -1], ossos: [10, 11, 12], sai: 0.35, alt: gd }],
    body,
    neck: [0, 0.9, 0.44],
    head: [
      ell([0, 0.055, 0.04], [0.132, 0.125, 0.145], g, 0.05), ...both((s) => [ell([0.082 * s, 0.01, 0.07], [0.062, 0.07, 0.09], g, 0.04), ell([0.05 * s, 0.13, 0.08], [0.052, 0.045, 0.07], g, 0.04)]),
      cone([0, 0.0, 0.12], [0, -0.03, 0.32], 0.078, 0.046, gl, 0.045), cone([0, 0.06, 0.12], [0, 0.0, 0.32], 0.05, 0.03, g, 0.03), ...both((s) => [ell([0.026 * s, -0.045, 0.27], [0.03, 0.034, 0.075], gl, 0.02)]),
      paint(ell([0, 0.2, 0.05], [0.08, 0.09, 0.16], gd)), ell([0, -0.005, 0.362], [0.036, 0.029, 0.028], dk, 0.006), ...both((s) => [paint(ell([0.015 * s, -0.007, 0.386], [0.007, 0.008, 0.01], "#0a0809")), paint(cone([0.022 * s, -0.058, 0.35], [0.066 * s, -0.05, 0.18], 0.009, 0.008, "#2a1216", 0))]),
      ...both((s) => [
        cone([0.09 * s, -0.02, 0.06], [0.2 * s, -0.09, -0.05], 0.068, 0.006, gl, 0.04), cone([0.1 * s, 0.03, 0.04], [0.215 * s, 0.0, -0.08], 0.062, 0.006, g, 0.04),
        cone([0.078 * s, 0.14, 0.02], [0.125 * s, 0.335, -0.02], 0.06, 0.007, gd, 0.02, { sz: 0.6 } as Partial<Prim>), paint(cone([0.086 * s, 0.17, 0.055], [0.118 * s, 0.29, 0.015], 0.026, 0.008, pi, 0)),
        cone([0.032 * s, -0.055, 0.325], [0.034 * s, -0.115, 0.33], 0.0135, 0.002, IV, 0.003), ...[0.28, 0.24, 0.2].map((z) => cone([(0.036 + (0.32 - z) * 0.16) * s, -0.06, z], [(0.037 + (0.32 - z) * 0.16) * s, -0.083, z], 0.009, 0.002, IV, 0.002)),
      ]),
      ...eyes(0.066, 0.075, 0.158, 0.03, "#e8b03a", gd),
    ],
    jawPivot: [0, -0.07, 0.12],
    jaw: [cone([0, 0, 0], [0, -0.018, 0.19], 0.052, 0.028, gl, 0.03), paint(ell([0, 0.026, 0.12], [0.034, 0.016, 0.1], "#8a2a34")), ell([0, 0.018, 0.14], [0.02, 0.009, 0.06], "#c8626a", 0.003), ...both((s) => [cone([0.022 * s, 0.0, 0.185], [0.024 * s, 0.045, 0.19], 0.01, 0.002, IV, 0.002), ...[0.15, 0.115].map((z) => cone([0.028 * s, 0.006, z], [0.029 * s, 0.03, z], 0.008, 0.002, IV, 0.002))])],
    legs: [front(1), front(-1), hind(1), hind(-1)],
    tailPivot: [0, 0.7, -0.52],
    tail: [[cone([0, 0, 0], [0, -0.04, -0.15], 0.05, 0.078, g, 0.04)], [cone([0, 0, 0], [0, -0.03, -0.15], 0.08, 0.084, g, 0.04), paint(ell([0, 0.08, -0.06], [0.06, 0.05, 0.12], gd))], [cone([0, 0, 0], [0, 0.0, -0.2], 0.084, 0.01, gd, 0.03)]],
    tailSeg: [0, -0.035, -0.15],
    hipZ: -0.38, hipY: 0.6, stride: 1.25, chestY: 0.68, topY: 1.22,
  };
}

// --------------------------------------------------------------- Javali Selvagem
function boar(): ModelDef {
  const b = "#7e5a40", bd = "#3a2620", bl = "#b08660", pk = "#c98a7a", hoof = "#2b1f1a";
  const leg = (s: number, f: boolean): LegDef => ({
    hip: [0.2 * s, 0.4, f ? 0.26 : -0.36],
    upper: f ? [ell([0, 0.03, 0], [0.11, 0.17, 0.14], b, 0.05), cone([0, 0, 0], [0, -0.17, 0.01], 0.105, 0.066, b, 0.03)] : [ell([0, 0.01, 0], [0.12, 0.18, 0.17], b, 0.05), cone([0, -0.04, 0], [0, -0.16, 0.03], 0.1, 0.064, b, 0.03)],
    knee: [0, -0.17, f ? 0.01 : 0.03],
    lower: [ell([0, 0.0, f ? 0.012 : -0.016], [0.06, 0.056, 0.06], bd, 0.02), cone([0, 0, 0], [0, -0.13, f ? 0 : -0.03], 0.062, 0.05, bd, 0.02), ...casco(-0.2, f ? 0.01 : -0.02, 0.064, hoof)],
    front: f,
  });
  return {
    tons: { m: b, l: bl, d: bd },
    pelo: [{ cols: [b, bd], n: 90, len: 0.15, r: 0.018, flow: [0, 0.35, -1], ossos: [0], y: [0.72, 9], sai: 0.6, cor: [bd, bd, "#54382c", "#6a4a38"] }, { cols: [b, bl], n: 44, len: 0.09, r: 0.02, flow: [0, -0.7, -1], ossos: [0], y: [0, 0.74], alt: bd }, { cols: [b, bd], n: 26, len: 0.08, r: 0.017, flow: [0, 0.1, -1], ossos: [1], z: [-9, 0.44], sai: 0.35, alt: bd }],
    body: [
      ell([0, 0.58, -0.18], [0.29, 0.27, 0.4], b, 0.1), ell([0, 0.7, 0.13], [0.32, 0.33, 0.31], b, 0.1), ...both((s) => [ell([0.18 * s, 0.68, 0.18], [0.16, 0.27, 0.17], b, 0.05), ell([0.16 * s, 0.58, -0.36], [0.16, 0.22, 0.2], b, 0.06)]), cone([0, 1.0, 0.2], [0, 0.82, -0.45], 0.05, 0.04, b, 0.08),
      paint(ell([0, 0.33, -0.05], [0.28, 0.1, 0.5], bl)), paint(ell([0, 0.98, -0.05], [0.15, 0.18, 0.6], bd)),
      // crina: cerdas compridas da testa até a garupa
      ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => { const k = i / 9, z = 0.36 - i * 0.09, h = 0.25 - k * 0.14, y = 0.98 - k * k * 0.17 - (i === 0 ? 0.03 : 0); return cone([0, y - 0.05, z], [(i % 2 ? 0.02 : -0.02), y + h * 0.75, z - 0.15], 0.058 - k * 0.016, 0.004, bd, 0.025); }),
    ],
    neck: [0, 0.66, 0.4],
    head: [
      cone([0, 0.04, -0.03], [0, -0.05, 0.22], 0.22, 0.125, b, 0.06), ...both((s) => [ell([0.13 * s, -0.04, 0.06], [0.1, 0.12, 0.13], b, 0.05), ell([0.085 * s, 0.14, 0.06], [0.08, 0.07, 0.11], b, 0.05)]),
      // focinho comprido com dobras de couro e o disco do nariz
      cone([0, -0.045, 0.18], [0, -0.065, 0.32], 0.118, 0.095, b, 0.04), ...[0.22, 0.262, 0.3].map((z) => cone([-0.055, 0.045 - (z - 0.22) * 0.35, z], [0.055, 0.045 - (z - 0.22) * 0.35, z], 0.017, 0.017, b, 0.014)), paint(ell([0, 0.24, 0.02], [0.09, 0.13, 0.2], bd)), paint(ell([0, -0.1, 0.24], [0.15, 0.09, 0.16], bl)),
      ell([0, -0.055, 0.4], [0.09, 0.078, 0.036], pk, 0.006), ...both((s) => [paint(ell([0.033 * s, -0.05, 0.432], [0.017, 0.026, 0.022], "#4a201e")), paint(cone([0.05 * s, -0.125, 0.33], [0.125 * s, -0.115, 0.17], 0.011, 0.009, "#2e1414", 0)),
        // presa: gengiva, curva pra cima, ponta gasta
        ell([0.105 * s, -0.115, 0.215], [0.038, 0.034, 0.05], b, 0.02), cone([0.1 * s, -0.11, 0.23], [0.168 * s, -0.1, 0.285], 0.032, 0.03, "#d8c8a0", 0.004), cone([0.168 * s, -0.1, 0.285], [0.195 * s, -0.02, 0.325], 0.03, 0.021, IV, 0.006), cone([0.195 * s, -0.02, 0.325], [0.178 * s, 0.075, 0.33], 0.021, 0.003, IV, 0.005),
        cone([0.14 * s, 0.16, -0.05], [0.25 * s, 0.27, -0.1], 0.068, 0.062, b, 0.02, { sz: 0.55 } as Partial<Prim>), cone([0.25 * s, 0.27, -0.1], [0.32 * s, 0.31, -0.12], 0.06, 0.006, bd, 0.012, { sz: 0.55 } as Partial<Prim>), paint(cone([0.17 * s, 0.185, 0.0], [0.27 * s, 0.28, -0.06], 0.036, 0.022, "#7a4a44", 0))]),
      ...eyes(0.104, 0.1, 0.176, 0.031, "#f0a838", bd),
    ],
    jawPivot: [0, -0.14, 0.1],
    jaw: [cone([0, 0, 0], [0, -0.012, 0.18], 0.085, 0.055, bl, 0.03), paint(ell([0, 0.05, 0.12], [0.05, 0.022, 0.1], "#6a2228"))],
    legs: [leg(1, true), leg(-1, true), leg(1, false), leg(-1, false)],
    tailPivot: [0, 0.66, -0.55],
    tail: [[cone([0, 0, 0], [0, 0.03, -0.08], 0.024, 0.018, b, 0.02)], [cone([0, 0, 0], [0, -0.05, -0.05], 0.018, 0.015, b, 0.02)], [cone([0, 0, 0], [0, -0.12, -0.02], 0.03, 0.005, bd, 0.02)]],
    tailSeg: [0, -0.01, -0.07],
    hipZ: -0.36, hipY: 0.4, stride: 0.95, chestY: 0.6, topY: 1.28,
  };
}

// --------------------------------------------------------------- Urso Pardo
function bear(): ModelDef {
  const b = "#74492e", bl = "#b98e66", bd = "#432a1e", dk = "#1f1512", b2 = "#8f6040";
  const paw = (y: number, z: number): Prim[] => [ell([0, y, z], [0.165, 0.09, 0.18], bd, 0.04), ...[0, 1, 2, 3, 4].flatMap((i) => [ell([-0.12 + i * 0.06, y - 0.015, z + 0.15 - abs(i - 2) * 0.014], [0.036, 0.056, 0.055], bd, 0.012), cone([-0.122 + i * 0.061, y - 0.008, z + 0.185 - abs(i - 2) * 0.014], [-0.126 + i * 0.063, y - 0.065, z + 0.31 - abs(i - 2) * 0.014], 0.025, 0.003, "#d8ccb0", 0.005)])];
  const front = (s: number): LegDef => ({
    hip: [0.3 * s, 0.78, 0.34],
    upper: [ell([0.03 * s, 0.03, 0], [0.19, 0.29, 0.23], b, 0.08), cone([0, 0, 0], [0.01 * s, -0.36, 0.03], 0.19, 0.145, b, 0.06), ell([0.05 * s, -0.18, 0.05], [0.12, 0.17, 0.13], b, 0.05)],
    knee: [0.01 * s, -0.36, 0.03],
    lower: [cone([0, 0, 0], [0, -0.28, 0.02], 0.15, 0.13, b, 0.05), ell([0.02 * s, -0.08, -0.05], [0.11, 0.13, 0.11], b, 0.04), ...paw(-0.32, 0.05)],
    front: true,
  });
  const hind = (s: number): LegDef => ({
    hip: [0.27 * s, 0.78, -0.48],
    upper: [ell([0.03 * s, -0.06, 0], [0.19, 0.31, 0.27], b, 0.08), cone([0, -0.1, 0], [0, -0.36, 0.05], 0.18, 0.135, b, 0.06)],
    knee: [0, -0.36, 0.05],
    lower: [ell([0, 0.0, 0.05], [0.11, 0.1, 0.09], b, 0.04), cone([0, 0, 0], [0, -0.28, -0.03], 0.135, 0.12, b, 0.05), ...paw(-0.32, 0.0)],
    front: false,
  });
  return {
    tons: { m: b, l: bl, d: bd },
    pelo: [{ cols: [b, bd, bl], n: 105, len: 0.2, r: 0.05, flow: [0, -0.6, -1], ossos: [0], cor: [b, bd, b2, b] }, { cols: [b, bd], n: 38, len: 0.13, r: 0.036, flow: [0, -0.4, -1], ossos: [1], z: [-9, 0.79], cor: [b, bd, b2] }, { cols: [b], n: 28, len: 0.15, r: 0.04, flow: [0, -1, -0.3], ossos: [2, 3, 4, 5, 6, 7, 8, 9], cor: [b, bd, b2] }],
    body: [
      ell([0, 0.88, -0.18], [0.41, 0.4, 0.56], b, 0.12), ell([0, 1.05, 0.22], [0.43, 0.4, 0.4], b, 0.12), ell([0, 0.9, -0.52], [0.38, 0.37, 0.26], b, 0.1), ell([0, 1.34, 0.14], [0.24, 0.2, 0.28], b, 0.12), cone([0, 1.12, 0.36], [0, 1.18, 0.62], 0.34, 0.26, b, 0.1),
      ...both((s) => [ell([0.27 * s, 1.02, 0.3], [0.19, 0.32, 0.22], b, 0.07), ell([0.24 * s, 0.9, -0.48], [0.18, 0.3, 0.27], b, 0.08)]),
      paint(ell([0, 0.5, -0.05], [0.34, 0.14, 0.62], bl)), paint(ell([0, 1.44, -0.12], [0.24, 0.28, 0.85], bd)), paint(ell([0, 0.92, 0.62], [0.26, 0.1, 0.16], bl)), // meia-lua clara no peito
    ],
    neck: [0, 1.17, 0.62],
    head: [
      ell([0, 0.06, 0.08], [0.25, 0.235, 0.25], b, 0.08), ...both((s) => [ell([0.15 * s, -0.03, 0.12], [0.13, 0.13, 0.14], b, 0.07), ell([0.095 * s, 0.2, 0.15], [0.09, 0.075, 0.12], b, 0.05)]),
      // focinho quadrado, beiço, dentes de cima
      cone([0, -0.01, 0.24], [0, -0.05, 0.44], 0.135, 0.09, bl, 0.05), cone([0, 0.05, 0.24], [0, 0.0, 0.43], 0.075, 0.052, b2, 0.04), ...both((s) => [ell([0.05 * s, -0.09, 0.38], [0.056, 0.058, 0.09], bl, 0.03)]),
      ell([0, 0.012, 0.5], [0.062, 0.045, 0.036], dk, 0.008), ...both((s) => [paint(ell([0.027 * s, 0.008, 0.533], [0.013, 0.015, 0.016], "#080505")), paint(cone([0.04 * s, -0.128, 0.48], [0.13 * s, -0.115, 0.25], 0.014, 0.011, "#2a1010", 0)), cone([0.055 * s, -0.115, 0.44], [0.058 * s, -0.2, 0.45], 0.0215, 0.003, IV, 0.004), ...[0.4, 0.36, 0.32].map((z) => cone([0.074 * s, -0.125, z], [0.075 * s, -0.155, z], 0.0125, 0.003, IV, 0.002))]), ...[-0.026, 0, 0.026].map((x) => cone([x, -0.125, 0.475], [x, -0.15, 0.477], 0.0115, 0.004, IV, 0.002)),
      paint(ell([0, 0.3, 0.1], [0.13, 0.11, 0.22], bd)),
      ...both((s) => [ell([0.19 * s, 0.26, 0.0], [0.082, 0.085, 0.05], bd, 0.025), paint(ell([0.192 * s, 0.255, 0.05], [0.045, 0.047, 0.03], "#7a5240"))]),
      ...eyes(0.092, 0.095, 0.292, 0.031, "#c8862e", bd),
      // cicatriz de briga velha
      paint(cone([0.05, 0.24, 0.3], [0.15, 0.02, 0.3], 0.013, 0.009, "#a86a58", 0)), carve(cone([0.056, 0.226, 0.3], [0.14, 0.04, 0.31], 0.004, 0.004, b), 0.012),
    ],
    jawPivot: [0, -0.14, 0.22],
    jaw: [cone([0, 0, 0], [0, -0.02, 0.21], 0.088, 0.055, bl, 0.03), paint(ell([0, 0.045, 0.13], [0.058, 0.03, 0.12], "#8a2a34")), ell([0, 0.035, 0.15], [0.034, 0.014, 0.08], "#c8626a", 0.003), ...both((s) => [cone([0.045 * s, 0.015, 0.21], [0.047 * s, 0.08, 0.22], 0.017, 0.003, IV, 0.003), ...[0.17, 0.13].map((z) => cone([0.052 * s, 0.018, z], [0.053 * s, 0.05, z], 0.0115, 0.003, IV, 0.002))])],
    legs: [front(1), front(-1), hind(1), hind(-1)],
    tailPivot: [0, 1.0, -0.76],
    tail: [[ell([0, 0.02, -0.02], [0.1, 0.1, 0.085], bd, 0.03)], [ell([0, 0, 0], [0.02, 0.02, 0.02], bd, 0.01)], [ell([0, 0, 0], [0.02, 0.02, 0.02], bd, 0.01)]],
    tailSeg: [0, 0, -0.02],
    hipZ: -0.48, hipY: 0.78, stride: 1.5, chestY: 0.95, topY: 1.85,
  };
}

// --------------------------------------------------------------- Ratazana
function rat(): ModelDef {
  const b = "#74604f", bl = "#b8a08a", bd = "#3e312b", pk = "#c8887e", pi = "#9a625a";
  const leg = (s: number, front: boolean): LegDef => ({
    hip: [0.12 * s, 0.24, front ? 0.17 : -0.2],
    upper: [ell([0, -0.02, 0], [front ? 0.06 : 0.084, front ? 0.08 : 0.12, front ? 0.07 : 0.125], b, 0.03)],
    knee: [0.01 * s, -0.1, front ? 0.02 : 0.03],
    lower: [cone([0, 0, 0], [0, -0.09, 0.01], 0.03, 0.02, b, 0.015), ell([0, -0.118, 0.03], [0.03, 0.018, 0.045], pk, 0.012), ...[-1.5, -0.5, 0.5, 1.5].flatMap((q) => [cone([q * 0.013, -0.118, 0.05], [q * 0.021, -0.122, 0.098 - abs(q) * 0.006], 0.0105, 0.0085, pk, 0.004), cone([q * 0.021, -0.12, 0.098 - abs(q) * 0.006], [q * 0.024, -0.13, 0.124 - abs(q) * 0.006], 0.006, 0.001, IV, 0.002)])],
    front,
  });
  return {
    tons: { m: b, l: bl, d: bd },
    pelo: [{ cols: [b, bd, bl], n: 85, len: 0.085, r: 0.019, flow: [0, -0.3, -1], ossos: [0], alt: bd, sai: 0.35 }, { cols: [b, bl], n: 20, len: 0.045, r: 0.0125, flow: [0, -0.3, -1], ossos: [1], z: [-9, 0.35], alt: bd }],
    body: [
      ell([0, 0.33, -0.12], [0.185, 0.19, 0.28], b, 0.08), ell([0, 0.32, 0.12], [0.14, 0.145, 0.18], b, 0.07), ...both((s) => [ell([0.1 * s, 0.31, -0.18], [0.1, 0.14, 0.14], b, 0.05), ell([0.08 * s, 0.32, 0.15], [0.07, 0.11, 0.09], b, 0.04)]),
      paint(ell([0, 0.15, 0], [0.16, 0.08, 0.34], bl)), paint(ell([0, 0.54, -0.1], [0.11, 0.1, 0.34], bd)), ...[0, 1, 2, 3, 4].map((i) => cone([0, 0.47 - i * 0.012, 0.12 - i * 0.1], [0, 0.58 - i * 0.018, 0.0 - i * 0.1], 0.036, 0.004, bd, 0.025)),
    ],
    neck: [0, 0.37, 0.24],
    head: [
      ell([0, 0.025, 0.04], [0.105, 0.1, 0.115], b, 0.05), ...both((s) => [ell([0.06 * s, -0.005, 0.07], [0.055, 0.055, 0.07], b, 0.03)]), cone([0, 0.005, 0.1], [0, -0.03, 0.25], 0.074, 0.03, bl, 0.04), cone([0, 0.04, 0.1], [0, -0.008, 0.25], 0.044, 0.02, b, 0.025),
      ell([0, -0.015, 0.282], [0.021, 0.017, 0.017], pk, 0.006), ...both((s) => [
        ell([0.022 * s, -0.035, 0.225], [0.026, 0.024, 0.038], bl, 0.014), ell([0.105 * s, 0.125, -0.01], [0.074, 0.08, 0.02], b, 0.015), paint(ell([0.106 * s, 0.122, 0.012], [0.054, 0.06, 0.018], pi)),
        cone([0.011 * s, -0.05, 0.25], [0.012 * s, -0.105, 0.258], 0.0135, 0.008, "#d8c078", 0.003), ...[0, 1, 2].map((i) => cone([0.032 * s, -0.022, 0.235], [0.16 * s, -0.02 + (i - 1) * 0.045, 0.2], 0.0035, 0.0008, "#d8ccbc", 0.001)),
      ]),
      ...eyes(0.056, 0.05, 0.13, 0.023, "#d84a30", bd),
    ],
    jawPivot: [0, -0.05, 0.1],
    jaw: [cone([0, 0, 0], [0, -0.012, 0.12], 0.04, 0.018, bl, 0.02), ...both((s) => [cone([0.008 * s, 0.0, 0.125], [0.008 * s, 0.03, 0.13], 0.009, 0.004, "#d8c078", 0.002)])],
    legs: [leg(1, true), leg(-1, true), leg(1, false), leg(-1, false)],
    tailPivot: [0, 0.3, -0.38],
    tail: [[cone([0, 0, 0], [0, -0.04, -0.2], 0.038, 0.028, pk, 0.02)], [cone([0, 0, 0], [0, 0.0, -0.2], 0.028, 0.018, pk, 0.01), ...[0.04, 0.09, 0.14].map((z) => ell([0, 0, -z], [0.029 - z * 0.05, 0.029 - z * 0.05, 0.006], pi, 0.003))], [cone([0, 0, 0], [0, 0.07, -0.18], 0.018, 0.003, pk, 0.01)]],
    tailSeg: [0, -0.02, -0.2],
    hipZ: -0.2, hipY: 0.24, stride: 0.62, chestY: 0.32, topY: 0.72,
  };
}

export const FERAS: Record<string, () => ModelDef> = { lobo: wolf, javali: boar, urso: bear, ratazana: rat };

// desloca uma primitiva (as partes são escritas relativas ao próprio pivô)
function shift(p: Prim, o: P3): Prim {
  const add = (v: P3): P3 => [v[0] + o[0], v[1] + o[1], v[2] + o[2]];
  if (p.kind === "cone") return { ...p, a: add(p.a), b: add(p.b) };
  if (p.kind === "box") return { ...p, c: add(p.c), m: undefined };
  return { ...p, c: add(p.c) } as Prim;
}
const addV = (a: P3, b: P3): P3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// Ossos do quadrúpede em pose de descanso (coordenadas do modelo). Ordem: corpo, cabeça,
// coxa/canela de cada perna, segmentos da cauda. `parent` aponta pro índice do pai.
function restBones(d: ModelDef): BoneRest[] {
  const out: BoneRest[] = [{ at: [0, d.hipY, d.hipZ], parent: -1 }, { at: d.neck, parent: 0 }];
  for (const l of d.legs) {
    out.push({ at: l.hip, parent: 0 });
    out.push({ at: addV(l.hip, l.knee), parent: out.length - 1 });
  }
  d.tail.forEach((_, i) => out.push({ at: i === 0 ? d.tailPivot : addV(d.tailPivot, [d.tailSeg[0] * i, d.tailSeg[1] * i, d.tailSeg[2] * i]), parent: i === 0 ? 0 : out.length - 1 }));
  return out;
}

const SCULPT: Record<string, { voxel: number; k: number; blend: number }> = {
  lobo: { voxel: 0.0166, k: 0.032, blend: 0.12 },
  javali: { voxel: 0.0186, k: 0.035, blend: 0.13 },
  urso: { voxel: 0.0246, k: 0.05, blend: 0.2 },
  ratazana: { voxel: 0.0128, k: 0.025, blend: 0.07 },
};
const pelagem = (d: ModelDef) => {
  const { m, l, d: e } = d.tons, set = new Set([m, l, e, mistura(m, e, 0.45)]);
  for (const p of d.pelo) for (const c of p.cor ?? []) set.add(c);
  return set;
};
const ESTILO: Record<string, Estilo & { scale: number }> = {
  lobo: { a: "bando", peso: 0.95, galope: 1, manias: ["uiva", "fareja", "coca", "sacode", "espicha", "senta"], rabo: "abana", scale: 1.06 },
  javali: { a: "chifre", peso: 1.25, galope: 0.85, manias: ["fareja", "patada", "sacode", "fareja"], rabo: "chicote", scale: 1.06 },
  urso: { a: "bruto", peso: 1.6, galope: 0.75, manias: ["empina", "fareja", "coca", "senta", "sacode"], rabo: "toco", scale: 1.06 },
  ratazana: { a: "bando", peso: 0.6, galope: 1, manias: ["limpa", "fareja", "limpa", "empina"], rabo: "chicote", scale: 1.43 },
};
// a fera escrita em peças soltas vira um corpo igual aos outros (juntas.ts monta o esqueleto, gestos4.ts mexe)
export function corpoFera(kind: string): Def {
  const def = FERAS[kind](), cfg = SCULPT[kind], es = ESTILO[kind], bones = restBones(def), familia = pelagem(def), nk = def.neck, B: Bone[] = [];
  const prims: Prim[][] = [def.body, def.head.map((p) => shift(p, nk)), ...def.legs.flatMap((l) => [l.upper.map((p) => shift(p, l.hip)), l.lower.map((p) => shift(p, addV(l.hip, l.knee)))]), ...def.tail.map((t, i) => t.map((p) => shift(p, bones[2 + def.legs.length * 2 + i].at)))];
  bones.forEach((b, i) => B.push({ at: b.at, parent: b.parent, prims: prims[i] }));
  const zf = def.legs[0].hip[2], zh = def.hipZ, leg = def.hipY, ym = (def.hipY + def.chestY) / 2 + (def.chestY - def.hipY) * 0.7;
  const pernas: Perna[] = def.legs.map((l, i) => { const kn = addV(l.hip, l.knee), cs = l.lower.filter((p) => p.kind === "cone") as Extract<Prim, { kind: "cone" }>[], pe = cs.reduce((m, q) => (q.b[1] < m[1] && q.b[1] > -leg * 0.62 ? q.b : m), [0, -0.02, 0] as P3); return { u: 2 + i * 2, l: 3 + i * 2, hip: l.hip, kn, an: [kn[0], Math.max(0.07, Math.min(leg * 0.22, kn[1] + pe[1])), kn[2] + pe[2]], frente: l.front, s: l.hip[0] > 0 ? 1 : -1 }; });
  const cauda = def.tail.map((_, i) => 2 + def.legs.length * 2 + i), L = (zf - zh) / 1.32;
  const anat: AnatQ = {
    tipo: "quad", pel: bones[0].at, meio: [0, ym, zh + (zf - zh) * 0.4], peito: [0, ym, zh + (zf - zh) * 0.8], nuca: [0, nk[1] - (nk[1] - ym) * 0.35, zf + (nk[2] - zf) * 0.3], cab: nk, pernas, cauda, L, W: Math.abs(def.legs[0].hip[0]) * 1.35, H: leg * 0.4, leg,
    mand: { at: addV(nk, def.jawPivot), prims: def.jaw.map((p) => shift(shift(p, def.jawPivot), nk)) },
  };
  return {
    bones: B, anat, fur: true, voxel: cfg.voxel, k: cfg.k, blend: cfg.blend, top: def.topY, scale: es.scale, lean: LEAN_BEAST, stride: def.stride, big: [[1, 1.2]], cabSolta: nk, fino: { 1: 0.72 },
    tex: (h) => (familia.has(h) ? 12 : 0), pele: familia, pelo: def.pelo, dorso: 0.24, ...gestoQuad(anat, def.stride, es),
  };
}

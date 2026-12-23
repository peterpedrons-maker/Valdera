import { ENFEITES, enfeitar } from "./bichos/enfeites";
import * as THREE from "three";
import { animeMaterial } from "./materials";
import { LEAN_BEAST, turnTo } from "./stance";
import { cone, ell, paint, sculpt, type Prim } from "./sculpt";

type P3 = [number, number, number];
import type { MonsterSim } from "../sim/monsterAI";

// Apresentação dos monstros: modelo esculpido em partes articuladas e animado por código a
// partir do estado da IA (src/sim/monsterAI.ts). Nada de regra de jogo aqui.
//
// Esqueleto de quadrúpede:
//   raiz (pivô na anca traseira — assim o urso fica de pé e o lobo dá o bote)
//    └ corpo ─ pescoço/cabeça ─ mandíbula
//            ├ 4 pernas: coxa → canela (joelho/jarrete) com a pata
//            └ cauda em 3 segmentos (cada um segue o anterior com atraso)

type V3 = [number, number, number];

interface LegDef {
  hip: V3; // relativo ao corpo
  upper: Prim[]; // relativo ao quadril
  knee: V3; // relativo ao quadril
  lower: Prim[]; // relativo ao joelho
  front: boolean;
}
interface ModelDef {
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

// Traço dos bichos (VISUAL.md, seção 5): cabeça grande, formas cheias, olho com sobrancelha que mostra
// a intenção, focinho e peito claros, dorso escuro. De cima, o que se lê é orelha, cara e dorso.
// olho saltado com pupila e sobrancelha inclinada (de bravo): `in`/`out` = pontas da sobrancelha
const eye = (x: number, y: number, z: number, r: number, color: string, dark: string, brow: string): Prim[] =>
  [1, -1].flatMap((s) => [
    ell([x * s, y, z], [r, r * 1.08, r * 0.8], color, 0.004),
    ell([x * s * 0.95, y - r * 0.05, z + r * 0.62], [r * 0.44, r * 0.62, r * 0.4], dark, 0.003),
    cone([x * s * 0.42, y + r * 0.72, z + r * 0.75], [x * s * 1.5, y + r * 1.75, z - r * 0.35], r * 0.5, r * 0.36, brow, 0.012),
  ]);

// --------------------------------------------------------------- Lobo Cinzento
function wolf(alfa = false): ModelDef {
  const g = alfa ? "#5a5563" : "#8b919d", gl = alfa ? "#b7a994" : "#ece6d8", gd = alfa ? "#2c2833" : "#50545f", dk = "#211f22", pk = "#d99a90";
  const front = (s: number): LegDef => ({
    hip: [0.135 * s, 0.6, 0.27],
    upper: [ell([0.01 * s, 0.0, 0], [0.09, 0.15, 0.11], g, 0.05), cone([0, -0.02, 0], [0, -0.28, 0.02], 0.09, 0.056, g, 0.04)],
    knee: [0, -0.28, 0.02],
    lower: [cone([0, 0, 0], [0, -0.25, 0], 0.055, 0.05, g, 0.02), ell([0, -0.27, 0.035], [0.072, 0.05, 0.095], gl, 0.03)],
    front: true,
  });
  const hind = (s: number): LegDef => ({
    hip: [0.12 * s, 0.6, -0.38],
    upper: [ell([0.015 * s, -0.04, 0.01], [0.1, 0.17, 0.15], g, 0.05), cone([0, -0.1, 0.02], [0, -0.26, 0.07], 0.09, 0.052, g, 0.04)],
    knee: [0, -0.26, 0.07],
    lower: [cone([0, 0, 0], [0, -0.27, -0.07], 0.05, 0.044, g, 0.02), ell([0, -0.29, -0.03], [0.07, 0.048, 0.092], gl, 0.03)],
    front: false,
  });
  const body: Prim[] = [
    ell([0, 0.66, -0.14], [0.175, 0.165, 0.32], g, 0.08),
    ell([0, 0.67, 0.2], [0.235, 0.25, 0.25], g, 0.08),
    ell([0, 0.65, -0.4], [0.18, 0.175, 0.16], g, 0.07),
    cone([0, 0.74, 0.28], [0, 0.88, 0.42], 0.2, 0.17, g, 0.06),
    paint(ell([0, 0.46, 0], [0.16, 0.08, 0.42], gl)),
    paint(ell([0, 0.9, -0.2], [0.13, 0.12, 0.46], gd)),
    paint(ell([0, 0.6, 0.47], [0.17, 0.22, 0.13], gl)),
  ];
  // juba: poucas mechas grandes, escuras em cima e claras embaixo
  const N = alfa ? 9 : 7;
  for (let i = 0; i < N; i++) {
    const a = ((i / (N - 1)) * 2 - 1) * 2.05, R = alfa ? 0.36 : 0.31, up = Math.cos(a);
    body.push(cone([Math.sin(a) * 0.12, 0.8 + up * 0.1, 0.36], [Math.sin(a) * R, 0.78 + up * (R * 0.86), 0.08 - (alfa ? 0.05 : 0)], 0.1, 0.012, up > 0.55 ? gd : up > -0.1 ? g : gl, 0.03));
  }
  if (alfa) for (let i = 0; i < 4; i++) body.push(cone([0, 0.82 - i * 0.01, 0.02 - i * 0.12], [0, 0.99 - i * 0.03, -0.1 - i * 0.12], 0.06, 0.008, gd, 0.03));
  return {
    body,
    neck: [0, 0.9, 0.44],
    head: [
      ell([0, 0.05, 0.06], [0.165, 0.15, 0.16], g, 0.05),
      cone([0, -0.015, 0.13], [0, -0.045, 0.31], 0.1, 0.066, gl, 0.05),
      paint(ell([0, 0.075, 0.22], [0.04, 0.06, 0.15], g)),
      paint(ell([0, 0.2, 0.05], [0.07, 0.08, 0.14], gd)),
      ell([0, -0.005, 0.365], [0.046, 0.036, 0.032], dk, 0.01),
      ...[1, -1].flatMap((s) => [
        cone([0.09 * s, -0.02, 0.08], [0.235 * s, -0.07, -0.05], 0.085, 0.01, gl, 0.04),
        cone([0.11 * s, 0.05, 0.05], [0.24 * s, 0.05, -0.08], 0.075, 0.01, g, 0.04),
        cone([0.095 * s, 0.14, 0.03], [0.145 * s, 0.37, -0.01], 0.075, 0.01, gd, 0.02),
        paint(ell([0.118 * s, 0.24, 0.06], [0.03, 0.075, 0.035], pk)),
        cone([0.04 * s, -0.06, 0.32], [0.042 * s, -0.115, 0.325], 0.014, 0.002, "#fbf7ec", 0.004),
      ]),
      ...eye(0.082, 0.078, 0.185, 0.04, alfa ? "#ff5a3a" : "#ffcf3f", dk, gd),
    ],
    jawPivot: [0, -0.075, 0.13],
    jaw: [cone([0, 0, 0], [0, -0.012, 0.19], 0.06, 0.04, gl, 0.03), paint(ell([0, 0.03, 0.12], [0.034, 0.018, 0.1], "#b8404e"))],
    legs: [front(1), front(-1), hind(1), hind(-1)],
    tailPivot: [0, 0.7, -0.52],
    tail: [
      [cone([0, 0, 0], [0, -0.04, -0.15], 0.058, 0.09, g, 0.04)],
      [cone([0, 0, 0], [0, -0.03, -0.15], 0.092, 0.095, g, 0.04), paint(ell([0, 0.08, -0.06], [0.06, 0.05, 0.12], gd))],
      [cone([0, 0, 0], [0, 0.0, -0.2], 0.094, 0.014, gd, 0.03)],
    ],
    tailSeg: [0, -0.035, -0.15],
    hipZ: -0.38,
    hipY: 0.6,
    stride: 1.25,
    chestY: 0.68,
    topY: 1.22,
  };
}

// --------------------------------------------------------------- Javali Selvagem
function boar(): ModelDef {
  const b = "#9a6d4a", bd = "#4a3129", bl = "#c99b72", pk = "#e8a596", iv = "#fbf3df", hoof = "#33241d", dk = "#1c1213";
  const leg = (s: number, f: boolean): LegDef => ({
    hip: [0.2 * s, 0.4, f ? 0.26 : -0.36],
    upper: f ? [ell([0, 0.02, 0], [0.12, 0.14, 0.13], b, 0.05), cone([0, 0, 0], [0, -0.17, 0.01], 0.115, 0.08, b, 0.03)] : [ell([0, -0.01, 0], [0.125, 0.16, 0.16], b, 0.05), cone([0, -0.04, 0], [0, -0.16, 0.03], 0.1, 0.075, b, 0.03)],
    knee: [0, -0.17, f ? 0.01 : 0.03],
    lower: [cone([0, 0, 0], [0, -0.15, f ? 0 : -0.03], 0.075, 0.066, bd, 0.02), ell([0, -0.185, f ? 0.02 : -0.01], [0.08, 0.045, 0.085], hoof, 0.012)],
    front: f,
  });
  const body: Prim[] = [
    ell([0, 0.58, -0.18], [0.31, 0.28, 0.4], b, 0.1),
    ell([0, 0.7, 0.13], [0.36, 0.35, 0.31], b, 0.1),
    paint(ell([0, 0.33, -0.05], [0.28, 0.1, 0.5], bl)),
    paint(ell([0, 0.98, -0.05], [0.13, 0.16, 0.6], bd)),
  ];
  // crina: moicano de cerdas grossas da testa até a garupa
  for (let i = 0; i < 7; i++) {
    const k = i / 6, z = 0.36 - i * 0.135, h = 0.27 - k * 0.14, y = 0.98 - k * k * 0.17 - (i === 0 ? 0.03 : 0);
    body.push(cone([0, y - 0.05, z], [0, y + h * 0.75, z - 0.14], 0.085 - k * 0.025, 0.01, bd, 0.025));
  }
  return {
    body,
    neck: [0, 0.66, 0.4],
    head: [
      cone([0, 0.04, -0.03], [0, -0.06, 0.24], 0.245, 0.15, b, 0.06),
      paint(ell([0, 0.24, 0.02], [0.08, 0.12, 0.2], bd)),
      paint(ell([0, -0.02, 0.3], [0.16, 0.12, 0.08], bl)),
      ell([0, -0.055, 0.335], [0.125, 0.105, 0.05], pk, 0.012),
      ell([0.045, -0.05, 0.375], [0.022, 0.034, 0.016], "#7a3a36", 0.004),
      ell([-0.045, -0.05, 0.375], [0.022, 0.034, 0.016], "#7a3a36", 0.004),
      ...[1, -1].flatMap((s) => [
        cone([0.11 * s, -0.12, 0.2], [0.225 * s, -0.09, 0.29], 0.046, 0.038, iv, 0.008),
        cone([0.225 * s, -0.09, 0.29], [0.235 * s, 0.09, 0.35], 0.038, 0.005, iv, 0.01),
        cone([0.16 * s, 0.17, -0.04], [0.31 * s, 0.27, -0.12], 0.085, 0.014, b, 0.02),
        paint(ell([0.24 * s, 0.24, -0.06], [0.07, 0.05, 0.04], pk)),
      ]),
      ...eye(0.125, 0.1, 0.155, 0.036, "#fff0c0", dk, bd),
    ],
    jawPivot: [0, -0.14, 0.1],
    jaw: [cone([0, 0, 0], [0, -0.01, 0.17], 0.1, 0.07, bl, 0.03)],
    legs: [leg(1, true), leg(-1, true), leg(1, false), leg(-1, false)],
    tailPivot: [0, 0.66, -0.55],
    tail: [
      [cone([0, 0, 0], [0, 0.03, -0.08], 0.026, 0.022, b, 0.02)],
      [cone([0, 0, 0], [0, -0.05, -0.05], 0.022, 0.02, b, 0.02)],
      [ell([0, -0.04, -0.01], [0.04, 0.07, 0.04], bd, 0.02)],
    ],
    tailSeg: [0, -0.01, -0.07],
    hipZ: -0.36,
    hipY: 0.4,
    stride: 0.95,
    chestY: 0.6,
    topY: 1.28,
  };
}

// --------------------------------------------------------------- Urso Pardo
function bear(): ModelDef {
  const b = "#8c5c3a", bl = "#dcb48a", bd = "#573625", dk = "#1f1512", cl = "#f3ead6";
  const paw = (y: number, z: number): Prim[] => [ell([0, y, z], [0.175, 0.09, 0.2], bd, 0.04), ...[0, 1, 2, 3].map((i) => cone([-0.105 + i * 0.07, y - 0.01, z + 0.15], [-0.11 + i * 0.073, y - 0.055, z + 0.27], 0.028, 0.004, cl, 0.006))];
  const front = (s: number): LegDef => ({
    hip: [0.3 * s, 0.78, 0.34],
    upper: [ell([0.02 * s, 0, 0], [0.2, 0.26, 0.22], b, 0.08), cone([0, 0, 0], [0.01 * s, -0.36, 0.03], 0.2, 0.165, b, 0.06)],
    knee: [0.01 * s, -0.36, 0.03],
    lower: [cone([0, 0, 0], [0, -0.28, 0.02], 0.165, 0.155, b, 0.05), ...paw(-0.32, 0.05)],
    front: true,
  });
  const hind = (s: number): LegDef => ({
    hip: [0.27 * s, 0.78, -0.48],
    upper: [ell([0.02 * s, -0.08, 0], [0.2, 0.28, 0.25], b, 0.08), cone([0, -0.1, 0], [0, -0.36, 0.05], 0.18, 0.145, b, 0.06)],
    knee: [0, -0.36, 0.05],
    lower: [cone([0, 0, 0], [0, -0.28, -0.03], 0.145, 0.14, b, 0.05), ...paw(-0.32, 0.0)],
    front: false,
  });
  return {
    body: [
      ell([0, 0.88, -0.18], [0.44, 0.42, 0.56], b, 0.12),
      ell([0, 1.05, 0.22], [0.48, 0.42, 0.4], b, 0.12),
      ell([0, 0.9, -0.52], [0.4, 0.38, 0.26], b, 0.1),
      cone([0, 1.12, 0.36], [0, 1.18, 0.62], 0.36, 0.28, b, 0.1),
      paint(ell([0, 0.5, -0.05], [0.34, 0.12, 0.62], bl)),
      paint(ell([0, 1.44, -0.12], [0.2, 0.26, 0.85], bd)),
      paint(ell([0, 0.92, 0.62], [0.26, 0.1, 0.16], bl)), // meia-lua clara no peito
    ],
    neck: [0, 1.17, 0.62],
    head: [
      ell([0, 0.05, 0.1], [0.3, 0.27, 0.27], b, 0.08),
      ell([0.17, -0.05, 0.14], [0.155, 0.14, 0.15], b, 0.07),
      ell([-0.17, -0.05, 0.14], [0.155, 0.14, 0.15], b, 0.07),
      ell([0, -0.07, 0.33], [0.155, 0.115, 0.15], bl, 0.04),
      ell([0, 0.005, 0.46], [0.075, 0.052, 0.045], dk, 0.01),
      paint(ell([0, 0.3, 0.1], [0.12, 0.1, 0.2], bd)),
      ...[1, -1].flatMap((s) => [
        ell([0.225 * s, 0.26, 0.02], [0.11, 0.11, 0.065], bd, 0.03),
        ell([0.222 * s, 0.255, 0.07], [0.062, 0.062, 0.03], bl, 0.01),
        ell([0.112 * s, 0.09, 0.315], [0.036, 0.042, 0.03], dk, 0.004),
        ell([0.1 * s, 0.108, 0.34], [0.012, 0.012, 0.01], "#ffffff", 0.002),
        cone([0.045 * s, 0.13, 0.345], [0.2 * s, 0.205, 0.27], 0.034, 0.024, bd, 0.012),
      ]),
    ],
    jawPivot: [0, -0.15, 0.22],
    jaw: [
      cone([0, 0, 0], [0, -0.015, 0.2], 0.105, 0.075, bl, 0.03),
      paint(ell([0, 0.05, 0.13], [0.065, 0.03, 0.12], "#b8404e")),
      cone([0.055, 0.03, 0.18], [0.055, 0.09, 0.19], 0.018, 0.003, cl, 0.004),
      cone([-0.055, 0.03, 0.18], [-0.055, 0.09, 0.19], 0.018, 0.003, cl, 0.004),
    ],
    legs: [front(1), front(-1), hind(1), hind(-1)],
    tailPivot: [0, 1.0, -0.76],
    tail: [[ell([0, 0.02, -0.02], [0.1, 0.1, 0.085], bd, 0.03)], [ell([0, 0, 0], [0.02, 0.02, 0.02], bd, 0.01)], [ell([0, 0, 0], [0.02, 0.02, 0.02], bd, 0.01)]],
    tailSeg: [0, 0, -0.02],
    hipZ: -0.48,
    hipY: 0.78,
    stride: 1.5,
    chestY: 0.95,
    topY: 1.85,
  };
}

// --------------------------------------------------------------- Ratazana
function rat(): ModelDef {
  const b = "#8a7466", bl = "#d9c3ae", bd = "#4d3e38", pk = "#e8a79a", dk = "#1a1212";
  const leg = (s: number, front: boolean): LegDef => ({
    hip: [0.12 * s, 0.24, front ? 0.17 : -0.2],
    upper: [ell([0, -0.02, 0], [front ? 0.065 : 0.09, front ? 0.08 : 0.12, front ? 0.07 : 0.12], b, 0.03)],
    knee: [0.01 * s, -0.1, front ? 0.02 : 0.03],
    lower: [cone([0, 0, 0], [0, -0.09, 0.01], 0.034, 0.026, b, 0.015), ell([0, -0.115, 0.04], [0.042, 0.024, 0.07], pk, 0.012)],
    front,
  });
  return {
    body: [
      ell([0, 0.33, -0.12], [0.2, 0.2, 0.28], b, 0.08),
      ell([0, 0.32, 0.12], [0.155, 0.155, 0.18], b, 0.07),
      paint(ell([0, 0.15, 0], [0.16, 0.08, 0.34], bl)),
      paint(ell([0, 0.54, -0.1], [0.1, 0.09, 0.34], bd)),
      ...[0, 1, 2, 3].map((i) => cone([0, 0.47 - i * 0.012, 0.1 - i * 0.12], [0, 0.6 - i * 0.02, -0.01 - i * 0.12], 0.05, 0.008, bd, 0.025)),
    ],
    neck: [0, 0.37, 0.24],
    head: [
      ell([0, 0.02, 0.05], [0.13, 0.115, 0.13], b, 0.05),
      cone([0, 0, 0.1], [0, -0.035, 0.25], 0.09, 0.04, bl, 0.04),
      ell([0, -0.02, 0.29], [0.032, 0.026, 0.024], pk, 0.008),
      ...[1, -1].flatMap((s) => [
        ell([0.13 * s, 0.13, -0.01], [0.085, 0.09, 0.028], b, 0.02),
        ell([0.13 * s, 0.128, 0.016], [0.058, 0.062, 0.016], pk, 0.008),
        cone([0.014 * s, -0.055, 0.25], [0.014 * s, -0.115, 0.255], 0.017, 0.009, "#fdf6dc", 0.003),
      ]),
      ...eye(0.07, 0.055, 0.135, 0.03, "#ff5438", dk, bd),
    ],
    jawPivot: [0, -0.055, 0.1],
    jaw: [cone([0, 0, 0], [0, -0.012, 0.12], 0.045, 0.022, bl, 0.02)],
    legs: [leg(1, true), leg(-1, true), leg(1, false), leg(-1, false)],
    tailPivot: [0, 0.3, -0.38],
    tail: [[cone([0, 0, 0], [0, -0.04, -0.2], 0.044, 0.034, pk, 0.02)], [cone([0, 0, 0], [0, 0.0, -0.2], 0.034, 0.024, pk, 0.01)], [cone([0, 0, 0], [0, 0.07, -0.18], 0.024, 0.006, pk, 0.01)]],
    tailSeg: [0, -0.02, -0.2],
    hipZ: -0.2,
    hipY: 0.24,
    stride: 0.62,
    chestY: 0.32,
    topY: 0.72,
  };
}

const DEFS: Record<string, () => ModelDef> = { lobo: () => wolf(), javali: boar, urso: bear, ratazana: rat };
const BIG: Record<string, number> = { ratazana: 1.35 };
interface Geos {
  def: ModelDef;
  skin: THREE.BufferGeometry; // corpo, cabeça, pernas e cauda numa superfície só (com pesos por osso)
  jaw: THREE.BufferGeometry; // a mandíbula continua solta (pra boca abrir de verdade)
}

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
interface BoneRest {
  at: P3;
  parent: number;
}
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
  lobo: { voxel: 0.018, k: 0.035, blend: 0.12 },
  javali: { voxel: 0.02, k: 0.04, blend: 0.13 },
  urso: { voxel: 0.026, k: 0.06, blend: 0.2 },
  ratazana: { voxel: 0.015, k: 0.03, blend: 0.07 },
};

const geoCache = new Map<string, Geos>();
const FURHSL = { h: 0, s: 0, l: 0 };
function geometries(kind: string, id = kind): Geos {
  if (!(id in ENFEITES)) id = kind;
  let g = geoCache.get(id);
  if (!g) {
    const def = DEFS[kind]();
    enfeitar(id, [def.body, def.head]);
    const cfg = SCULPT[kind];
    const bones = restBones(def);
    // cada grupo de primitivas pertence a um osso; o SDF une tudo com uma mistura suave entre grupos
    const groups: Prim[][] = [def.body, def.head.map((p) => shift(p, def.neck))];
    def.legs.forEach((l) => {
      groups.push(l.upper.map((p) => shift(p, l.hip)));
      groups.push(l.lower.map((p) => shift(p, addV(l.hip, l.knee))));
    });
    def.tail.forEach((t, i) => groups.push(t.map((p) => shift(p, bones[2 + def.legs.length * 2 + i].at))));
    // cor chapada, como a gente do jogo; só as partes escuras (crina, dorso) levam textura de pelo
    const fur = (hex: string) => (new THREE.Color(hex).getHSL(FURHSL).l < 0.055 && FURHSL.l > 0.016 ? 12 : 0);
    const geo = sculpt(groups.flat(), cfg.voxel, 0.18, { groups, k: cfg.k, texFn: fur, counter: 0.3, tie: 0.004 });
    skinBones(geo, bones, cfg.blend);
    g = { def, skin: geo, jaw: sculpt(def.jaw, 0.014, 0.18, {}) };
    geoCache.set(id, g);
  }
  return g;
}

// Pesos: cada vértice segue o osso do seu grupo; perto de uma junta, divide o peso com o osso
// do outro lado (pai ou filho) — assim joelho, ombro, pescoço e base da cauda dobram como pele.
export function skinBones(geo: THREE.BufferGeometry, bones: BoneRest[], R: number) {
  const pos = geo.attributes.position, grp = geo.attributes.grp;
  const n = pos.count;
  const idx = new Uint16Array(n * 4), wt = new Float32Array(n * 4);
  const children = bones.map((_, i) => bones.map((b, j) => (b.parent === i && j !== i ? j : -1)).filter((j) => j >= 0));
  const sm = (t: number) => t * t * (3 - 2 * t);
  for (let v = 0; v < n; v++) {
    const x = pos.getX(v), y = pos.getY(v), z = pos.getZ(v);
    const b = Math.max(0, Math.min(bones.length - 1, Math.round(grp.getX(v))));
    const dist = (j: number) => Math.hypot(x - bones[j].at[0], y - bones[j].at[1], z - bones[j].at[2]);
    let other = -1, w = 1;
    if (b !== 0 && dist(b) < R) {
      other = bones[b].parent;
      w = 0.5 + 0.5 * sm(dist(b) / R);
    } else {
      let best = R;
      for (const c of children[b]) {
        const d = dist(c);
        if (d < best) {
          best = d;
          other = c;
        }
      }
      if (other >= 0) w = 0.5 + 0.5 * sm(best / R);
    }
    idx[v * 4] = b;
    wt[v * 4] = w;
    if (other >= 0) {
      idx[v * 4 + 1] = other;
      wt[v * 4 + 1] = 1 - w;
    }
  }
  geo.deleteAttribute("grp");
  geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(idx, 4));
  geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(wt, 4));
}

type Idle = "none" | "sniff" | "look" | "howl" | "root" | "rear";

export class MonsterView {
  group = new THREE.Group();
  sim: MonsterSim;
  private root = new THREE.Bone(); // pivô na anca traseira
  private body = new THREE.Bone();
  private head = new THREE.Bone();
  private jaw = new THREE.Group();
  private upper: THREE.Bone[] = [];
  private lower: THREE.Bone[] = [];
  private tail: THREE.Bone[] = [];
  private mat: THREE.MeshToonMaterial;
  private warn: THREE.Mesh;
  private phase = Math.random() * 10;
  private last = new THREE.Vector3();
  private lastFacing = 0;
  private face = 0;
  private turn = 0;
  private speed = 0;
  private flashT = 0;
  private t = Math.random() * 100;
  private idle: Idle = "none";
  private idleT = 0;
  private idleNext = 3 + Math.random() * 6;
  private tailLag = [0, 0, 0];
  private gaitMix = 0;
  def: ModelDef;
  size: number;

  constructor(sim: MonsterSim, scene: THREE.Scene) {
    this.sim = sim;
    const g = geometries(sim.tpl.body ?? sim.tpl.id, sim.tpl.id);
    const d = (this.def = g.def);
    const [lo, hi] = sim.tpl.levels;
    this.size = 1.06 + ((sim.level - lo) / Math.max(1, hi - lo)) * 0.18;
    this.size *= BIG[sim.tpl.id] ?? sim.tpl.scale;
    this.mat = animeMaterial({ vertexColors: true, char: true, fur: true });
    if (sim.tpl.tint) this.mat.color.set(sim.tpl.tint);
    // esqueleto: os mesmos pivôs de antes, agora como ossos de uma malha só
    this.root.position.set(0, d.hipY, d.hipZ);
    this.body.position.set(0, -d.hipY, -d.hipZ);
    this.root.add(this.body);
    this.head.position.set(...d.neck);
    this.head.scale.setScalar(1.2); // cabeça maior: mesma proporção de desenho animado da gente
    this.body.add(this.head);
    const jawMesh = new THREE.Mesh(g.jaw, this.mat);
    jawMesh.castShadow = true;
    this.jaw.position.set(...d.jawPivot);
    this.jaw.add(jawMesh);
    this.head.add(this.jaw);
    d.legs.forEach((l) => {
      const u = new THREE.Bone();
      u.position.set(...l.hip);
      const lo2 = new THREE.Bone();
      lo2.position.set(...l.knee);
      u.add(lo2);
      this.body.add(u);
      this.upper.push(u);
      this.lower.push(lo2);
    });
    let parent: THREE.Object3D = this.body;
    d.tail.forEach((_, i) => {
      const seg = new THREE.Bone();
      if (i === 0) seg.position.set(...d.tailPivot);
      else seg.position.set(...d.tailSeg);
      parent.add(seg);
      this.tail.push(seg);
      parent = seg;
    });
    // mesma ordem de restBones(): corpo, cabeça, (coxa, canela) × 4, cauda
    const order: THREE.Bone[] = [this.body, this.head];
    for (let i = 0; i < 4; i++) order.push(this.upper[i], this.lower[i]);
    order.push(...this.tail);
    const skinned = new THREE.SkinnedMesh(g.skin, this.mat);
    skinned.castShadow = true;
    skinned.frustumCulled = false;
    skinned.add(this.root);
    this.group.add(skinned);
    skinned.updateMatrixWorld(true);
    skinned.bind(new THREE.Skeleton([...order, this.root]));
    this.group.scale.setScalar(this.size);
    this.warn = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 1, 28),
      new THREE.MeshBasicMaterial({ color: "#ff3a3a", transparent: true, opacity: 0, depthWrite: false }),
    );
    this.warn.rotation.x = -Math.PI / 2;
    this.warn.position.y = 0.03;
    this.group.add(this.warn);
    scene.add(this.group);
    this.last.set(sim.pos.x, sim.pos.y, sim.pos.z);
    this.lastFacing = this.face = sim.facing;
  }

  readonly lean = LEAN_BEAST;
  get topY() {
    return this.def.topY * this.size;
  }
  get chestY() {
    return this.def.chestY * this.size;
  }

  flash() {
    this.flashT = 0.1;
  }

  update(dt: number) {
    const s = this.sim;
    const st = s.state;
    const beh = s.tpl.behavior;
    const kind = s.tpl.id === "ratazana" ? "lobo" : s.tpl.body ?? s.tpl.id;
    this.t += dt;
    this.group.position.set(s.pos.x, s.pos.y, s.pos.z);
    this.face += turnTo(this.face, s.facing, dt * 12);
    this.group.rotation.set(st === "dead" ? 0 : -LEAN_BEAST, this.face, 0);
    const moved = Math.hypot(s.pos.x - this.last.x, s.pos.z - this.last.z) / Math.max(dt, 1e-4);
    this.last.set(s.pos.x, s.pos.y, s.pos.z);
    this.speed += (Math.min(moved, 12) - this.speed) * Math.min(1, dt * 10);
    let dTurn = this.face - this.lastFacing;
    dTurn = Math.atan2(Math.sin(dTurn), Math.cos(dTurn));
    this.lastFacing = this.face;
    this.turn += (dTurn / Math.max(dt, 1e-4) - this.turn) * Math.min(1, dt * 6);
    const run = Math.min(1, this.speed / Math.max(0.5, s.tpl.speed));
    const moving = this.speed > 0.25;
    // ciclo da passada: uma volta completa a cada `stride` metros
    this.phase += dt * Math.max(0.6, (this.speed / (this.def.stride * this.size)) * Math.PI * 2) * (moving ? 1 : 0.15);
    // passo (lateral) → trote (diagonais juntas) conforme acelera
    this.gaitMix += ((run > 0.65 ? 1 : 0) - this.gaitMix) * Math.min(1, dt * 4);
    const walkOff = [0.25, 0.75, 0, 0.5];
    const trotOff = [0, 0.5, 0.5, 0];
    const amp = moving ? 0.22 + run * 0.4 : 0;
    const kneeAmp = moving ? 0.35 + run * 0.6 : 0;

    const legU = [0, 0, 0, 0];
    const legL = [0, 0, 0, 0];
    for (let i = 0; i < 4; i++) {
      const off = walkOff[i] + (trotOff[i] - walkOff[i]) * this.gaitMix;
      const p = this.phase + off * Math.PI * 2;
      legU[i] = Math.sin(p) * amp;
      // na fase de avanço (coxa indo pra frente) o joelho dobra e a pata sobe
      const swing = Math.max(0, -Math.cos(p));
      legL[i] = swing * kneeAmp * (this.def.legs[i].front ? 1 : -0.8) + (this.def.legs[i].front ? 0.05 : -0.05);
    }
    let pitch = 0, roll = 0, fwd = 0;
    let lift = Math.abs(Math.sin(this.phase * 2)) * 0.035 * run * (moving ? 1 : 0);
    let headX = Math.sin(this.phase * 2) * 0.05 * run, headY = -this.turn * 0.12, jawOpen = 0;
    const br = Math.sin(this.t * 2.4 + s.id) * (moving ? 0.004 : 0.012);
    this.body.scale.set(1, 1 + br, 1);
    let wag = Math.sin(this.t * (moving ? 7 : 2.2)) * (moving ? 0.25 : 0.18);
    let tailUp = 0.25 + run * 0.15;

    // comportamentos de quando está parado (uivar, fuçar, farejar, olhar em volta, ficar de pé)
    if (st === "idle" || st === "wander") {
      this.idleT += dt;
      if (this.idle === "none" && !moving && this.idleT > this.idleNext) {
        const r = Math.random();
        this.idle = kind === "lobo" ? (r < 0.3 ? "howl" : r < 0.65 ? "sniff" : "look") : kind === "javali" ? (r < 0.6 ? "root" : "look") : r < 0.35 ? "rear" : r < 0.7 ? "sniff" : "look";
        this.idleT = 0;
      }
      const dur = this.idle === "howl" ? 3.2 : this.idle === "rear" ? 2.6 : 2.2;
      if (this.idle !== "none") {
        const k = Math.min(1, this.idleT / 0.4, Math.max(0, (dur - this.idleT) / 0.4));
        if (moving || this.idleT > dur) {
          this.idle = "none";
          this.idleT = 0;
          this.idleNext = 4 + Math.random() * 7;
        } else if (this.idle === "sniff") {
          headX += 0.55 * k;
          headY += Math.sin(this.idleT * 3) * 0.25 * k;
          pitch += 0.06 * k;
        } else if (this.idle === "look") {
          headY += Math.sin(this.idleT * 1.6) * 0.7 * k;
          headX -= 0.1 * k;
        } else if (this.idle === "root") {
          headX += (0.55 + Math.sin(this.idleT * 10) * 0.15) * k;
          pitch += 0.1 * k;
          legU[0] += Math.sin(this.idleT * 9) * 0.35 * k;
        } else if (this.idle === "howl") {
          // senta nas patas de trás e uiva pro céu
          pitch -= 0.45 * k;
          legU[2] -= 1.0 * k;
          legU[3] -= 1.0 * k;
          legL[2] += 1.5 * k;
          legL[3] += 1.5 * k;
          legU[0] += 0.45 * k;
          legU[1] += 0.45 * k;
          headX -= 0.75 * k;
          jawOpen = 0.45 * k * (this.idleT > 0.6 ? 1 : 0);
          tailUp -= 0.4 * k;
        } else if (this.idle === "rear") {
          pitch -= 0.95 * k;
          legU[2] += 0.95 * k;
          legU[3] += 0.95 * k;
          legU[0] -= 0.5 * k;
          legU[1] -= 0.5 * k;
          legL[0] += 0.7 * k;
          legL[1] += 0.7 * k;
          headX += 0.35 * k;
          headY += Math.sin(this.idleT * 2) * 0.5 * k;
        }
      }
    } else {
      this.idle = "none";
      this.idleT = 0;
    }

    if (st === "chase" && kind === "lobo") jawOpen = 0.12 + Math.sin(this.t * 9) * 0.05; // ofegando
    if (st === "windup") {
      const k = Math.min(1, s.t / (s.cast ?? s.tpl.windup));
      if (beh === "pack") {
        // agacha, baixa a cabeça e rosna
        lift = -0.1 * k;
        pitch = 0.1 * k;
        legU[0] = legU[1] = -0.25 * k;
        legL[0] = legL[1] = 0.6 * k;
        legU[2] = legU[3] = -0.5 * k;
        legL[2] = legL[3] = -0.9 * k;
        headX = 0.3 * k;
        jawOpen = 0.35 * k;
        tailUp = -0.1;
        wag = 0;
      } else if (beh === "charger") {
        // cabeça baixa, presas à frente, pata raspando o chão
        headX = 0.45 * k;
        pitch = 0.12 * k;
        lift = -0.04 * k;
        legU[0] = Math.sin(s.t * 26) * 0.6 * k - 0.2;
        legL[0] = Math.max(0, Math.cos(s.t * 26)) * 0.6 * k;
        tailUp = 0.6;
        wag = Math.sin(this.t * 20) * 0.3;
      } else {
        // urso fica de pé nas patas de trás, braços erguidos, rugindo
        pitch = -1.05 * k;
        legU[2] = legU[3] = 1.05 * k;
        legL[2] = legL[3] = -0.1 * k;
        legU[0] = legU[1] = -1.2 * k;
        legL[0] = legL[1] = 0.9 * k;
        headX = 0.55 * k;
        jawOpen = 0.55 * k;
      }
    } else if (st === "strike") {
      const k = Math.min(1, s.t / 0.12);
      if (beh === "pack") {
        // bote: estica o corpo, patas da frente à frente, abocanha
        fwd = 0.4 * (1 - Math.abs(1 - k * 2) * 0.4);
        lift = 0.12 * Math.sin(k * Math.PI);
        pitch = -0.12;
        legU[0] = legU[1] = -1.1;
        legL[0] = legL[1] = 0.2;
        legU[2] = legU[3] = 0.8;
        legL[2] = legL[3] = -0.2;
        headX = -0.1;
        jawOpen = k < 0.6 ? 0.6 : 0.05;
      } else if (beh === "charger") {
        headX = -0.5 * k;
        jawOpen = 0.3;
      } else {
        // desce batendo as patas da frente
        pitch = -1.05 + 1.2 * k;
        legU[2] = legU[3] = 1.05 * (1 - k);
        legU[0] = -1.2 + 1.7 * k;
        legU[1] = -1.2 + 1.5 * k;
        legL[0] = legL[1] = 0.3;
        headX = 0.4 - 0.5 * k;
        jawOpen = 0.6;
      }
    } else if (st === "charge") {
      headX = 0.45;
      pitch = 0.1;
      tailUp = 0.7;
      wag = Math.sin(this.t * 22) * 0.2;
    } else if (st === "recover") {
      headX = Math.sin(Math.min(1, s.t / 0.4) * Math.PI) * -0.25;
    } else if (st === "hit") {
      const k = Math.max(0, 1 - s.t / 0.3);
      pitch = -0.2 * k;
      roll = 0.18 * k * (s.id % 2 ? 1 : -1);
      headX = -0.45 * k;
      headY = 0.3 * k;
      jawOpen = 0.45 * k;
    } else if (st === "air") {
      roll = Math.sin(this.t * 9) * 0.35;
      legU[0] = legU[1] = -0.7;
      legU[2] = legU[3] = 0.7;
      legL.fill(0.6);
      jawOpen = 0.5;
    } else if (st === "down") {
      roll = 1.35;
      lift = -0.15;
      legU[0] = legU[2] = 0.4;
      legU[1] = legU[3] = -0.3;
      legL.fill(0.5);
      headX = 0.2;
    } else if (st === "dead") {
      const k = Math.min(1, s.deadT / 0.35);
      roll = 1.5 * k;
      lift = -0.2 * k - Math.max(0, s.deadT - 2) * 0.5;
      legU[0] = legU[2] = 0.5 * k;
      legU[1] = legU[3] = -0.4 * k;
      legL.fill(0.8 * k);
      headX = 0.35 * k;
      jawOpen = 0.35 * k;
      wag = 0;
      tailUp = -0.3;
    }

    this.root.position.set(0, this.def.hipY + lift, this.def.hipZ + fwd);
    this.root.rotation.set(pitch, 0, roll);
    this.head.rotation.set(headX, THREE.MathUtils.clamp(headY, -0.8, 0.8), 0);
    this.jaw.rotation.x = jawOpen * 0.9;
    for (let i = 0; i < 4; i++) {
      this.upper[i].rotation.x = legU[i];
      this.lower[i].rotation.x = legL[i];
    }
    // cauda: cada segmento segue o anterior com atraso (e balança pro lado oposto da curva)
    const target = wag - this.turn * 0.25;
    for (let i = 0; i < this.tail.length; i++) {
      this.tailLag[i] += ((i === 0 ? target : this.tailLag[i - 1]) - this.tailLag[i]) * Math.min(1, dt * (12 - i * 3));
      this.tail[i].rotation.set(i === 0 ? tailUp : 0.12, this.tailLag[i], 0);
    }

    const wm = this.warn.material as THREE.MeshBasicMaterial;
    if (st === "windup") {
      const k = Math.min(1, s.t / (s.cast ?? s.tpl.windup));
      wm.opacity = 0; // sem aviso no chão: aqui o combate é por alvo
      const r = s.tpl.reach + 0.3;
      this.warn.scale.setScalar((r / this.size) * (0.6 + 0.4 * k));
      this.warn.position.z = beh === "charger" ? 0 : (s.tpl.reach * 0.45) / this.size;
    } else wm.opacity = 0;

    this.flashT = Math.max(0, this.flashT - dt);
    this.mat.emissive.setRGB(this.flashT > 0 ? 1 : 0, this.flashT > 0 ? 1 : 0, this.flashT > 0 ? 1 : 0);
    this.group.visible = !(st === "dead" && s.deadT > 3.2);
  }

  dispose() {
    this.group.removeFromParent();
    this.mat.dispose();
    (this.warn.geometry as THREE.BufferGeometry).dispose();
  }
}

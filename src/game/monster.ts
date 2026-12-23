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

// --------------------------------------------------------------- Lobo Cinzento
function wolf(alfa = false): ModelDef {
  const g = alfa ? "#4a4650" : "#7d7b76", gl = alfa ? "#8f8478" : "#bdb6a6", gd = alfa ? "#26232b" : "#4b4946", dk = "#25231f", pk = "#d88a8a";
  const front = (s: number): LegDef => ({
    hip: [0.1 * s, 0.57, 0.3],
    upper: [cone([0, 0.03, 0], [0, -0.26, 0.02], 0.075, 0.05, g, 0.03)],
    knee: [0, -0.26, 0.02],
    lower: [cone([0, 0, 0], [0, -0.26, -0.01], 0.045, 0.036, g, 0.02), ell([0, -0.285, 0.035], [0.05, 0.028, 0.072], gd, 0.02)],
    front: true,
  });
  const hind = (s: number): LegDef => ({
    hip: [0.1 * s, 0.57, -0.36],
    upper: [ell([0, -0.07, 0.01], [0.085, 0.12, 0.11], g, 0.04), cone([0, -0.06, 0], [0, -0.22, 0.07], 0.08, 0.05, g, 0.03)],
    knee: [0, -0.22, 0.07],
    lower: [cone([0, 0, 0], [0, -0.3, -0.06], 0.042, 0.034, g, 0.02), ell([0, -0.32, -0.02], [0.05, 0.028, 0.07], gd, 0.02)],
    front: false,
  });
  const body: Prim[] = [
    ell([0, 0.62, -0.03], [0.17, 0.18, 0.42], g, 0.07),
    ell([0, 0.65, 0.25], [0.21, 0.24, 0.22], g, 0.07),
    ell([0, 0.61, -0.36], [0.16, 0.17, 0.14], g, 0.06),
    paint(ell([0, 0.47, 0.05], [0.15, 0.06, 0.36], gl)),
    paint(ell([0, 0.79, -0.06], [0.11, 0.05, 0.38], gd)),
    paint(ell([0, 0.56, 0.42], [0.14, 0.16, 0.08], gl)),
  ];
  // juba: tufos de pelo em volta do pescoço
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI - Math.PI / 2;
    const x = Math.sin(a) * 0.17, y = 0.72 + Math.cos(a) * 0.12;
    body.push(cone([x * 0.6, y - 0.02, 0.33], [x * 1.25, y + 0.04, 0.16], 0.06, 0.008, i % 2 ? g : gd, 0.03));
  }
  return {
    body,
    neck: [0, 0.8, 0.42],
    head: [
      ell([0, 0.04, 0.07], [0.13, 0.12, 0.14], g, 0.05),
      cone([0, 0.0, 0.14], [0, -0.03, 0.37], 0.08, 0.042, g, 0.04),
      paint(ell([0, -0.05, 0.24], [0.06, 0.03, 0.12], gl)),
      ell([0, -0.005, 0.375], [0.03, 0.024, 0.024], dk, 0.01),
      cone([0.08, 0.11, 0.03], [0.1, 0.28, -0.005], 0.055, 0.006, gd, 0.02),
      cone([-0.08, 0.11, 0.03], [-0.1, 0.28, -0.005], 0.055, 0.006, gd, 0.02),
      paint(ell([0.088, 0.17, 0.045], [0.02, 0.05, 0.012], pk)),
      paint(ell([-0.088, 0.17, 0.045], [0.02, 0.05, 0.012], pk)),
      paint(ell([0.064, 0.065, 0.19], [0.022, 0.015, 0.03], "#ffd84a")),
      paint(ell([-0.064, 0.065, 0.19], [0.022, 0.015, 0.03], "#ffd84a")),
      paint(ell([0.07, 0.065, 0.205], [0.008, 0.012, 0.01], dk)),
      paint(ell([-0.07, 0.065, 0.205], [0.008, 0.012, 0.01], dk)),
      cone([0.11, -0.01, 0.05], [0.18, -0.06, -0.02], 0.05, 0.008, gl, 0.03),
      cone([-0.11, -0.01, 0.05], [-0.18, -0.06, -0.02], 0.05, 0.008, gl, 0.03),
      cone([0.025, -0.05, 0.33], [0.025, -0.085, 0.335], 0.01, 0.002, "#f4f0e4", 0.004),
      cone([-0.025, -0.05, 0.33], [-0.025, -0.085, 0.335], 0.01, 0.002, "#f4f0e4", 0.004),
    ],
    jawPivot: [0, -0.06, 0.14],
    jaw: [cone([0, 0, 0], [0, -0.012, 0.2], 0.05, 0.028, gl, 0.03), paint(ell([0, 0.02, 0.1], [0.03, 0.01, 0.08], "#a83a4a"))],
    legs: [front(1), front(-1), hind(1), hind(-1)],
    tailPivot: [0, 0.67, -0.5],
    tail: [
      [cone([0, 0, 0], [0, -0.05, -0.14], 0.055, 0.06, g, 0.03)],
      [cone([0, 0, 0], [0, -0.04, -0.14], 0.065, 0.062, gd, 0.03)],
      [cone([0, 0, 0], [0, -0.02, -0.16], 0.064, 0.02, g, 0.03), paint(ell([0, -0.015, -0.13], [0.05, 0.05, 0.05], gl))],
    ],
    tailSeg: [0, -0.045, -0.14],
    hipZ: -0.36,
    hipY: 0.57,
    stride: 1.25,
    chestY: 0.65,
    topY: 1.08,
  };
}

// --------------------------------------------------------------- Javali Selvagem
function boar(): ModelDef {
  const b = "#6b523d", bd = "#3a2b21", bl = "#8f7353", pk = "#e0a090", iv = "#f4ecdc", hoof = "#2a1e18";
  const leg = (s: number, frontLeg: boolean): LegDef =>
    frontLeg
      ? {
          hip: [0.17 * s, 0.38, 0.3],
          upper: [cone([0, 0.03, 0], [0, -0.17, 0.01], 0.1, 0.07, b, 0.03)],
          knee: [0, -0.17, 0.01],
          lower: [cone([0, 0, 0], [0, -0.17, 0.0], 0.06, 0.05, b, 0.02), ell([0, -0.19, 0.02], [0.055, 0.03, 0.06], hoof, 0.02)],
          front: true,
        }
      : {
          hip: [0.17 * s, 0.38, -0.38],
          upper: [ell([0, -0.05, 0], [0.11, 0.12, 0.12], b, 0.04), cone([0, -0.04, 0], [0, -0.15, 0.04], 0.09, 0.065, b, 0.03)],
          knee: [0, -0.15, 0.04],
          lower: [cone([0, 0, 0], [0, -0.2, -0.04], 0.055, 0.045, b, 0.02), ell([0, -0.22, -0.02], [0.055, 0.03, 0.06], hoof, 0.02)],
          front: false,
        };
  const body: Prim[] = [
    ell([0, 0.58, -0.06], [0.3, 0.29, 0.5], b, 0.1),
    ell([0, 0.72, 0.2], [0.31, 0.31, 0.29], b, 0.08),
    paint(ell([0, 0.36, 0.0], [0.24, 0.08, 0.42], bl)),
    paint(ell([0, 0.94, 0.12], [0.16, 0.07, 0.3], bd)),
  ];
  for (let i = 0; i < 8; i++) {
    const z = 0.4 - i * 0.12;
    body.push(cone([0, 0.92 - i * 0.02, z], [0, 1.07 - i * 0.025, z - 0.07], 0.05, 0.006, bd, 0.03));
  }
  return {
    body,
    neck: [0, 0.64, 0.5],
    head: [
      cone([0, 0.02, -0.02], [0, -0.07, 0.3], 0.21, 0.11, b, 0.05),
      ell([0, -0.08, 0.32], [0.085, 0.075, 0.04], pk, 0.02),
      paint(ell([0.03, -0.08, 0.36], [0.015, 0.02, 0.02], bd)),
      paint(ell([-0.03, -0.08, 0.36], [0.015, 0.02, 0.02], bd)),
      cone([0.07, -0.11, 0.22], [0.12, -0.04, 0.3], 0.028, 0.016, iv, 0.01),
      cone([0.12, -0.04, 0.3], [0.1, 0.05, 0.33], 0.016, 0.003, iv, 0.01),
      cone([-0.07, -0.11, 0.22], [-0.12, -0.04, 0.3], 0.028, 0.016, iv, 0.01),
      cone([-0.12, -0.04, 0.3], [-0.1, 0.05, 0.33], 0.016, 0.003, iv, 0.01),
      cone([0.11, 0.12, 0.0], [0.18, 0.23, -0.06], 0.055, 0.008, bd, 0.02),
      cone([-0.11, 0.12, 0.0], [-0.18, 0.23, -0.06], 0.055, 0.008, bd, 0.02),
      paint(ell([0.1, 0.06, 0.14], [0.02, 0.02, 0.03], "#1a1010")),
      paint(ell([-0.1, 0.06, 0.14], [0.02, 0.02, 0.03], "#1a1010")),
      paint(ell([0, 0.12, 0.08], [0.06, 0.03, 0.12], bd)),
    ],
    jawPivot: [0, -0.13, 0.12],
    jaw: [cone([0, 0, 0], [0, -0.01, 0.17], 0.07, 0.045, b, 0.03)],
    legs: [leg(1, true), leg(-1, true), leg(1, false), leg(-1, false)],
    tailPivot: [0, 0.62, -0.56],
    tail: [
      [cone([0, 0, 0], [0, -0.06, -0.05], 0.025, 0.02, bd, 0.02)],
      [cone([0, 0, 0], [0, -0.06, 0.0], 0.02, 0.016, bd, 0.02)],
      [ell([0, -0.04, 0], [0.03, 0.05, 0.03], bd, 0.02)],
    ],
    tailSeg: [0, -0.06, -0.03],
    hipZ: -0.38,
    hipY: 0.38,
    stride: 0.95,
    chestY: 0.6,
    topY: 1.12,
  };
}

// --------------------------------------------------------------- Urso Pardo
function bear(): ModelDef {
  const b = "#644733", bl = "#9a7753", bd = "#3f2c20", dk = "#241810", cl = "#efe6d2";
  // pata com 4 garras, centrada em (0, y, z) relativo ao joelho
  const paw = (y: number, z: number): Prim[] => {
    const p: Prim[] = [ell([0, y, z], [0.13, 0.06, 0.15], bd, 0.03)];
    for (let i = 0; i < 4; i++) p.push(cone([-0.075 + i * 0.05, y - 0.01, z + 0.12], [-0.075 + i * 0.05, y - 0.04, z + 0.2], 0.018, 0.003, cl, 0.006));
    return p;
  };
  const front = (s: number): LegDef => ({
    hip: [0.26 * s, 0.75, 0.42],
    upper: [cone([0, 0.05, 0], [0, -0.36, 0.03], 0.17, 0.14, b, 0.05)],
    knee: [0, -0.36, 0.03],
    lower: [cone([0, 0, 0], [0, -0.32, 0.02], 0.13, 0.12, b, 0.04), ...paw(-0.32, 0.04)],
    front: true,
  });
  const hind = (s: number): LegDef => ({
    hip: [0.26 * s, 0.75, -0.5],
    upper: [ell([0, -0.1, 0], [0.17, 0.25, 0.21], b, 0.06), cone([0, -0.1, 0], [0, -0.34, 0.06], 0.15, 0.12, b, 0.05)],
    knee: [0, -0.34, 0.06],
    lower: [cone([0, 0, 0], [0, -0.34, -0.04], 0.12, 0.11, b, 0.04), ...paw(-0.34, -0.02)],
    front: false,
  });
  return {
    body: [
      ell([0, 0.87, -0.1], [0.42, 0.4, 0.66], b, 0.12),
      ell([0, 1.07, 0.26], [0.42, 0.36, 0.38], b, 0.1),
      paint(ell([0, 0.55, 0.0], [0.32, 0.1, 0.52], bl)),
      paint(ell([0, 1.3, 0.12], [0.26, 0.09, 0.42], bd)),
      paint(ell([0, 0.86, 0.62], [0.22, 0.2, 0.08], bl)),
      cone([0, 1.22, 0.44], [0, 1.2, 0.68], 0.3, 0.2, b, 0.08),
    ],
    neck: [0, 1.06, 0.7],
    head: [
      ell([0, 0.02, 0.1], [0.25, 0.22, 0.24], b, 0.06),
      cone([0, -0.04, 0.22], [0, -0.08, 0.43], 0.13, 0.09, bl, 0.05),
      ell([0, -0.055, 0.445], [0.05, 0.035, 0.03], dk, 0.01),
      ell([0.16, 0.18, 0.02], [0.07, 0.07, 0.045], bd, 0.02),
      ell([-0.16, 0.18, 0.02], [0.07, 0.07, 0.045], bd, 0.02),
      paint(ell([0.16, 0.18, 0.06], [0.035, 0.035, 0.01], bl)),
      paint(ell([-0.16, 0.18, 0.06], [0.035, 0.035, 0.01], bl)),
      paint(ell([0.09, 0.075, 0.3], [0.022, 0.022, 0.03], dk)),
      paint(ell([-0.09, 0.075, 0.3], [0.022, 0.022, 0.03], dk)),
      paint(ell([0, 0.14, 0.24], [0.14, 0.03, 0.06], bd)),
    ],
    jawPivot: [0, -0.12, 0.22],
    jaw: [
      cone([0, 0, 0], [0, -0.012, 0.18], 0.085, 0.06, bl, 0.03),
      paint(ell([0, 0.03, 0.1], [0.05, 0.012, 0.08], "#a83a4a")),
      cone([0.04, 0.02, 0.15], [0.04, 0.06, 0.155], 0.012, 0.002, cl, 0.004),
      cone([-0.04, 0.02, 0.15], [-0.04, 0.06, 0.155], 0.012, 0.002, cl, 0.004),
    ],
    legs: [front(1), front(-1), hind(1), hind(-1)],
    tailPivot: [0, 0.98, -0.74],
    tail: [[ell([0, 0, -0.03], [0.07, 0.07, 0.06], bd, 0.03)], [ell([0, 0, 0], [0.02, 0.02, 0.02], bd, 0.01)], [ell([0, 0, 0], [0.02, 0.02, 0.02], bd, 0.01)]],
    tailSeg: [0, 0, -0.02],
    hipZ: -0.5,
    hipY: 0.75,
    stride: 1.5,
    chestY: 0.95,
    topY: 1.7,
  };
}

// --------------------------------------------------------------- Ratazana
function rat(): ModelDef {
  const b = "#6a5a50", bl = "#a08c7c", bd = "#43372f", pk = "#d29a90", dk = "#1a1212";
  const leg = (s: number, front: boolean): LegDef => ({
    hip: [0.1 * s, 0.24, front ? 0.2 : -0.2],
    upper: [ell([0, -0.02, 0], [0.06, front ? 0.07 : 0.1, front ? 0.06 : 0.1], b, 0.03)],
    knee: [0.01 * s, -0.1, front ? 0.02 : 0.03],
    lower: [cone([0, 0, 0], [0, -0.1, 0.01], 0.03, 0.02, b, 0.015), ell([0, -0.12, 0.035], [0.032, 0.018, 0.055], pk, 0.01)],
    front,
  });
  return {
    body: [ell([0, 0.32, -0.08], [0.17, 0.17, 0.3], b, 0.07), ell([0, 0.31, 0.16], [0.13, 0.13, 0.18], b, 0.06), paint(ell([0, 0.18, 0], [0.12, 0.05, 0.28], bl)), paint(ell([0, 0.47, -0.06], [0.08, 0.05, 0.3], bd)), ...[0, 1, 2, 3, 4].map((i) => cone([0, 0.46 - i * 0.01, 0.12 - i * 0.09], [0, 0.53 - i * 0.012, 0.05 - i * 0.09], 0.035, 0.006, bd, 0.02))],
    neck: [0, 0.34, 0.3],
    head: [ell([0, 0.02, 0.05], [0.1, 0.09, 0.12], b, 0.04), cone([0, 0, 0.1], [0, -0.04, 0.27], 0.07, 0.026, b, 0.03), ell([0, -0.035, 0.285], [0.02, 0.017, 0.017], pk, 0.008), ell([0.085, 0.1, 0.0], [0.055, 0.06, 0.02], pk, 0.015), ell([-0.085, 0.1, 0.0], [0.055, 0.06, 0.02], pk, 0.015), paint(ell([0.062, 0.045, 0.13], [0.018, 0.018, 0.022], "#ff4a2a")), paint(ell([-0.062, 0.045, 0.13], [0.018, 0.018, 0.022], "#ff4a2a")), cone([0.012, -0.06, 0.26], [0.012, -0.1, 0.265], 0.011, 0.004, "#f0e8c8", 0.003), cone([-0.012, -0.06, 0.26], [-0.012, -0.1, 0.265], 0.011, 0.004, "#f0e8c8", 0.003), paint(ell([0, -0.05, 0.27], [0.03, 0.008, 0.02], dk))],
    jawPivot: [0, -0.05, 0.1],
    jaw: [cone([0, 0, 0], [0, -0.012, 0.13], 0.035, 0.016, bl, 0.02)],
    legs: [leg(1, true), leg(-1, true), leg(1, false), leg(-1, false)],
    tailPivot: [0, 0.3, -0.36],
    tail: [[cone([0, 0, 0], [0, -0.06, -0.2], 0.035, 0.026, pk, 0.02)], [cone([0, 0, 0], [0, -0.05, -0.2], 0.026, 0.018, pk, 0.01)], [cone([0, 0, 0], [0, 0.02, -0.2], 0.018, 0.005, pk, 0.01)]],
    tailSeg: [0, -0.055, -0.2],
    hipZ: -0.2,
    hipY: 0.24,
    stride: 0.62,
    chestY: 0.32,
    topY: 0.62,
  };
}

const DEFS: Record<string, () => ModelDef> = { lobo: () => wolf(), javali: boar, urso: bear, ratazana: rat, "lobo-alfa": () => wolf(true) };
const BIG: Record<string, number> = { ratazana: 1.35, "lobo-alfa": 1.62 };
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
  "lobo-alfa": { voxel: 0.018, k: 0.035, blend: 0.12 },
};

const geoCache = new Map<string, Geos>();
const FURHSL = { h: 0, s: 0, l: 0 };
function geometries(kind: string): Geos {
  let g = geoCache.get(kind);
  if (!g) {
    const def = DEFS[kind]();
    const cfg = SCULPT[kind];
    const bones = restBones(def);
    // cada grupo de primitivas pertence a um osso; o SDF une tudo com uma mistura suave entre grupos
    const groups: Prim[][] = [def.body, def.head.map((p) => shift(p, def.neck))];
    def.legs.forEach((l) => {
      groups.push(l.upper.map((p) => shift(p, l.hip)));
      groups.push(l.lower.map((p) => shift(p, addV(l.hip, l.knee))));
    });
    def.tail.forEach((t, i) => groups.push(t.map((p) => shift(p, bones[2 + def.legs.length * 2 + i].at))));
    // pelo no corpo todo; dente, garra e olho ficam lisos
    const fur = (hex: string) => (new THREE.Color(hex).getHSL(FURHSL).l > 0.82 || FURHSL.s > 0.6 ? 0 : 12);
    const geo = sculpt(groups.flat(), cfg.voxel, 0.18, { groups, k: cfg.k, texFn: fur, counter: 0.3, tie: 0.004 });
    skinBones(geo, bones, cfg.blend);
    g = { def, skin: geo, jaw: sculpt(def.jaw, 0.014, 0.18, {}) };
    geoCache.set(kind, g);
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
    const g = geometries(sim.tpl.id);
    const d = (this.def = g.def);
    const [lo, hi] = sim.tpl.levels;
    this.size = 1.06 + ((sim.level - lo) / Math.max(1, hi - lo)) * 0.18;
    this.size *= BIG[sim.tpl.id] ?? 1;
    this.mat = animeMaterial({ vertexColors: true, char: true, fur: true });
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
    const kind = s.tpl.id === "lobo-alfa" || s.tpl.id === "ratazana" ? "lobo" : s.tpl.id;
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
      const k = Math.min(1, s.t / s.tpl.windup);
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
      const k = Math.min(1, s.t / s.tpl.windup);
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

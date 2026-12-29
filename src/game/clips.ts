import { compileClip, type Clip, type ClipDef, type PoseDef } from "./anim";

// Convenções (graus, Euler YXZ, personagem olhando pra +Z, esquerda dele = +X):
//  - braço pendurado: x negativo levanta pra frente; z abre pro lado (+ esquerdo / - direito);
//    y gira o braço em volta do eixo vertical (varrer horizontalmente).
//  - perna: x negativo leva o pé pra frente; canela x positivo dobra o joelho.
//  - tronco: x positivo inclina pra frente; y positivo gira pra esquerda.
//  - mão direita: lâmina sai no +Z da mão; handR x=90 deixa a lâmina alinhada com o antebraço.

const P = (...poses: PoseDef[]): PoseDef => Object.assign({}, ...poses);

const STANCE: PoseDef = {
  h: -0.07,
  hips: [0, -18, 0],
  spine: [6, 4, 0],
  chest: [4, 8, 0],
  head: [-6, 6, 0],
  upperArmR: [-25, 0, -12],
  foreArmR: [-70, 0, 0],
  handR: [30, 0, 0],
  upperArmL: [-20, 0, 14],
  foreArmL: [-85, 0, 0],
  thighL: [-24, 0, 6],
  shinL: [28, 0, 0],
  footL: [-4, 0, 0],
  thighR: [14, 0, -6],
  shinR: [24, 0, 0],
  footR: [-38, 0, 0],
};

const LUNGE_L: PoseDef = {
  thighL: [-45, 0, 8],
  shinL: [45, 0, 0],
  footL: [0, 0, 0],
  thighR: [25, 0, -8],
  shinR: [22, 0, 0],
  footR: [-47, 0, 0],
};
const LUNGE_R: PoseDef = {
  thighR: [-42, 0, -8],
  shinR: [42, 0, 0],
  footR: [0, 0, 0],
  thighL: [25, 0, 8],
  shinL: [22, 0, 0],
  footL: [-47, 0, 0],
};
const AIR_LEGS: PoseDef = {
  thighL: [-75, 0, 10],
  shinL: [105, 0, 0],
  footL: [-25, 0, 0],
  thighR: [-25, 0, -10],
  shinR: [100, 0, 0],
  footR: [-35, 0, 0],
};
const TUCK: PoseDef = {
  spine: [40, 0, 0],
  chest: [30, 0, 0],
  head: [20, 0, 0],
  upperArmR: [-40, 0, -20],
  foreArmR: [-70, 0, 0],
  handR: [110, 0, 0],
  upperArmL: [-45, 0, 20],
  foreArmL: [-70, 0, 0],
  thighL: [-115, 0, 6],
  shinL: [135, 0, 0],
  thighR: [-115, 0, -6],
  shinR: [135, 0, 0],
};

// corte horizontal da direita pra esquerda (base do 1º golpe e do 1º aéreo)
const SLASH1_WIND: PoseDef = {
  h: -0.1,
  hips: [4, -25, 0],
  spine: [8, -5, 0],
  chest: [0, -20, 0],
  head: [0, 40, 0],
  upperArmR: [-5, 10, -80],
  foreArmR: [-15, 0, 0],
  handR: [85, 0, 0],
  upperArmL: [-45, 0, 30],
  foreArmL: [-70, 0, 0],
  clavicleR: [0, -18, -12],
  clavicleL: [0, -8, 0],
};
const SLASH1_HIT: PoseDef = {
  h: -0.14,
  hips: [6, 10, 0],
  spine: [10, 10, 0],
  chest: [0, 30, 0],
  head: [0, -40, 0],
  upperArmR: [-5, 40, -84],
  foreArmR: [-5, 0, 0],
  handR: [88, 0, 0],
  upperArmL: [15, 0, 40],
  foreArmL: [-40, 0, 0],
  clavicleR: [0, 22, 4],
  clavicleL: [0, 10, 0],
};
const SLASH1_FOLLOW: PoseDef = {
  h: -0.14,
  hips: [6, 20, 0],
  spine: [10, 10, 0],
  chest: [0, 45, 0],
  head: [0, -60, 0],
  upperArmR: [0, 75, -76],
  foreArmR: [-10, 0, 0],
  handR: [80, 0, 0],
  upperArmL: [20, 0, 45],
  foreArmL: [-35, 0, 0],
};
// revés da esquerda pra direita
const SLASH2_WIND: PoseDef = {
  h: -0.1,
  hips: [4, 25, 0],
  spine: [8, 10, 0],
  chest: [0, 40, 0],
  head: [0, -55, 0],
  upperArmR: [-10, 100, -70],
  foreArmR: [-10, 0, 0],
  handR: [80, 0, 0],
  upperArmL: [20, 0, 30],
  foreArmL: [-40, 0, 0],
  clavicleR: [0, 24, 0],
};
const SLASH2_HIT: PoseDef = {
  h: -0.14,
  hips: [6, 0, 0],
  spine: [10, 0, 0],
  chest: [0, 0, 0],
  head: [0, 0, 0],
  upperArmR: [-10, 90, -82],
  foreArmR: [0, 0, 0],
  handR: [88, 0, 0],
  upperArmL: [-30, 0, 40],
  foreArmL: [-60, 0, 0],
};
const SLASH2_FOLLOW: PoseDef = {
  h: -0.14,
  hips: [6, -20, 0],
  spine: [10, -5, 0],
  chest: [0, -25, 0],
  head: [0, 45, 0],
  upperArmR: [-10, 0, -78],
  foreArmR: [-10, 0, 0],
  handR: [82, 0, 0],
  upperArmL: [-50, 0, 35],
  foreArmL: [-70, 0, 0],
};

const OVERHEAD: PoseDef = {
  h: 0.02,
  clavicleR: [0, 0, -16],
  clavicleL: [0, 0, 16],
  hips: [-10, 0, 0],
  spine: [-10, 0, 0],
  chest: [-12, 0, 0],
  head: [10, 0, 0],
  upperArmR: [-165, 0, -12],
  foreArmR: [-15, 0, 0],
  handR: [90, 0, 0],
  upperArmL: [-165, 0, 12],
  foreArmL: [-15, 0, 0],
  thighL: [-15, 0, 6],
  shinL: [12, 0, 0],
  thighR: [10, 0, -6],
  shinR: [12, 0, 0],
  footR: [-22, 0, 0],
};
const SLAM: PoseDef = {
  h: -0.3,
  clavicleR: [0, 14, 6],
  clavicleL: [0, -14, -6],
  hips: [22, 0, 0],
  spine: [20, 0, 0],
  chest: [15, 0, 0],
  head: [-32, 0, 0],
  upperArmR: [-45, 0, -6],
  foreArmR: [0, 0, 0],
  handR: [90, 0, 0],
  upperArmL: [-45, 0, 6],
  foreArmL: [0, 0, 0],
  thighL: [-78, 0, 10],
  shinL: [92, 0, 0],
  footL: [-14, 0, 0],
  thighR: [30, 0, -10],
  shinR: [70, 0, 0],
  footR: [-60, 0, 0],
};

const DASH: PoseDef = {
  h: -0.22,
  hips: [35, 0, 0],
  spine: [10, 0, 0],
  chest: [5, -20, 0],
  head: [-40, 20, 0],
  upperArmR: [45, -30, -50],
  foreArmR: [-10, 0, 0],
  handR: [110, 0, 0],
  upperArmL: [40, 0, 30],
  foreArmL: [-30, 0, 0],
  thighL: [-62, 0, 6],
  shinL: [55, 0, 0],
  footL: [10, 0, 0],
  thighR: [45, 0, -6],
  shinR: [62, 0, 0],
  footR: [-30, 0, 0],
};

const WHIRL: PoseDef = {
  h: -0.14,
  spine: [6, 0, 0],
  head: [-6, 0, 0],
  upperArmR: [0, 0, -88],
  foreArmR: [0, 0, 0],
  handR: [90, 0, 0],
  upperArmL: [0, 0, 75],
  foreArmL: [-25, 0, 0],
  thighL: [-12, 0, 18],
  shinL: [24, 0, 0],
  footL: [-12, 0, -18],
  thighR: [-12, 0, -18],
  shinR: [24, 0, 0],
  footR: [-12, 0, 18],
};

const RAISE_HIGH: PoseDef = {
  h: 0.02,
  hips: [-5, 0, 0],
  chest: [-10, 0, 0],
  head: [15, 0, 0],
  upperArmR: [-178, 0, -4],
  foreArmR: [0, 0, 0],
  handR: [90, 0, 0],
  upperArmL: [-150, 0, 28],
  foreArmL: [-45, 0, 0],
  thighL: [-10, 0, 15],
  shinL: [12, 0, 0],
  thighR: [-10, 0, -15],
  shinR: [12, 0, 0],
};

const GS_IDLE: PoseDef = P(STANCE, {
  h: -0.11,
  hips: [0, -12, 0],
  chest: [6, 10, 0],
  upperArmR: [-35, 25, -8],
  foreArmR: [-55, 0, 0],
  handR: [40, 0, 0],
  upperArmL: [-35, -15, 12],
  foreArmL: [-60, 0, 0],
});
const AX_IDLE: PoseDef = P(STANCE, {
  h: -0.11,
  hips: [0, -14, 0],
  chest: [8, 8, 0],
  upperArmR: [-30, 20, -10],
  foreArmR: [-70, 0, 0],
  handR: [20, 0, 0],
  upperArmL: [-35, -15, 12],
  foreArmL: [-60, 0, 0],
});
const BOW_IDLE: PoseDef = P(STANCE, {
  hips: [0, -10, 0],
  chest: [4, 4, 0],
  upperArmR: [5, 0, -12],
  foreArmR: [-25, 0, 0],
  handR: [0, 0, 0],
  upperArmL: [-25, 0, 16],
  foreArmL: [-35, 90, 0],
  handL: [0, 0, 0],
});
// arqueiro de lado: ombro esquerdo aponta pro alvo, braço esquerdo estendido segurando o arco em pé
const BOW_AIM: PoseDef = {
  h: -0.1,
  hips: [0, -45, 0],
  spine: [4, -15, 0],
  chest: [0, -30, 0],
  head: [0, 80, 0],
  upperArmL: [0, 0, 84],
  foreArmL: [0, 90, 0],
  handL: [0, 0, 0],
  clavicleL: [0, 10, 0],
  thighL: [-28, 0, 12],
  shinL: [22, 0, 0],
  thighR: [18, 0, -10],
  shinR: [16, 0, 0],
  footR: [-30, 0, 0],
};
const BOW_DRAW0: PoseDef = { upperArmR: [-40, 0, -50], foreArmR: [-80, 0, 0], handR: [0, 0, 0] };
const BOW_DRAWN: PoseDef = { upperArmR: [-8, 0, -84], foreArmR: [-140, 0, 0], handR: [0, 0, 0], clavicleR: [0, -14, 0] };
const BOW_LOOSE: PoseDef = { upperArmR: [-8, 0, -96], foreArmR: [-70, 0, 0], handR: [0, 0, 0] };
const STAFF_THRUST: PoseDef = {
  h: -0.16,
  hips: [8, 10, 0],
  spine: [12, 5, 0],
  chest: [4, 15, 0],
  head: [-10, -25, 0],
  upperArmR: [-82, 0, -5],
  foreArmR: [-4, 0, 0],
  handR: [90, 0, 0],
  clavicleR: [0, 18, 0],
};

const DEFS: Record<string, ClipDef> = {
  idle: {
    dur: 1.6,
    loop: true,
    keys: [
      { t: 0, p: STANCE },
      { t: 0.8, p: P(STANCE, { h: -0.09, chest: [8, 8, 0], handR: [34, 0, 0], foreArmL: [-90, 0, 0] }) },
      { t: 1.6, p: STANCE },
    ],
  },
  // corrida em 8 tempos: contato → amortece → passagem → impulso, pra cada perna
  run: {
    dur: 0.6,
    loop: true,
    keys: [
      { t: 0, p: runPose(1, -0.03), e: "lin" },
      { t: 0.075, p: runDown(1), e: "lin" },
      { t: 0.15, p: runPass(1), e: "lin" },
      { t: 0.225, p: runUp(1), e: "lin" },
      { t: 0.3, p: runPose(-1, -0.03), e: "lin" },
      { t: 0.375, p: runDown(-1), e: "lin" },
      { t: 0.45, p: runPass(-1), e: "lin" },
      { t: 0.525, p: runUp(-1), e: "lin" },
      { t: 0.6, p: runPose(1, -0.03), e: "lin" },
    ],
  },
  jump: {
    dur: 0.25,
    keys: [
      { t: 0, p: P(STANCE, { h: -0.2 }) },
      {
        t: 0.25,
        p: {
          spine: [-5, 0, 0],
          upperArmL: [-60, 0, 30],
          foreArmL: [-40, 0, 0],
          upperArmR: [-40, 0, -30],
          foreArmR: [-40, 0, 0],
          handR: [40, 0, 0],
          thighL: [-60, 0, 6],
          shinL: [75, 0, 0],
          thighR: [-10, 0, -6],
          shinR: [60, 0, 0],
          footR: [-20, 0, 0],
        },
        e: "out",
      },
    ],
  },
  fall: {
    dur: 0.8,
    loop: true,
    keys: [
      { t: 0, p: fallPose(0) },
      { t: 0.4, p: fallPose(1) },
      { t: 0.8, p: fallPose(0) },
    ],
  },
  flip: {
    dur: 0.4,
    keys: [
      { t: 0, p: P(TUCK, { hips: [10, 0, 0] }) },
      { t: 0.1, p: P(TUCK, { hips: [120, 0, 0] }), e: "lin" },
      { t: 0.2, p: P(TUCK, { hips: [240, 0, 0] }), e: "lin" },
      { t: 0.3, p: P(TUCK, { hips: [359, 0, 0] }), e: "lin" },
      { t: 0.4, p: fallPose(0), e: "out" },
    ],
  },
  land: {
    dur: 0.22,
    keys: [
      { t: 0, p: P(STANCE, { h: -0.28, spine: [25, 4, 0], thighL: [-55, 0, 8], shinL: [85, 0, 0], footL: [-30, 0, 0], thighR: [-20, 0, -8], shinR: [80, 0, 0], footR: [-60, 0, 0] }) },
      { t: 0.22, p: STANCE },
    ],
  },
  a1: {
    dur: 0.46,
    keys: [
      { t: 0, p: P(SLASH1_WIND, LUNGE_L) },
      { t: 0.07, p: P(SLASH1_WIND, LUNGE_L, { upperArmR: [-5, -10, -80] }), e: "out" },
      { t: 0.13, p: P(SLASH1_HIT, LUNGE_L), e: "snap" },
      { t: 0.2, p: P(SLASH1_FOLLOW, LUNGE_L), e: "out" },
      { t: 0.46, p: P(SLASH1_FOLLOW, LUNGE_L, { h: -0.1, upperArmR: [-20, 50, -60] }) },
    ],
  },
  a2: {
    dur: 0.46,
    keys: [
      { t: 0, p: P(SLASH2_WIND, LUNGE_R) },
      { t: 0.06, p: P(SLASH2_WIND, LUNGE_R, { upperArmR: [-10, 115, -70] }), e: "out" },
      { t: 0.12, p: P(SLASH2_HIT, LUNGE_R), e: "snap" },
      { t: 0.19, p: P(SLASH2_FOLLOW, LUNGE_R), e: "out" },
      { t: 0.46, p: P(SLASH2_FOLLOW, LUNGE_R, { h: -0.1 }) },
    ],
  },
  a3: {
    dur: 0.5,
    keys: [
      {
        t: 0,
        p: {
          h: -0.12,
          hips: [6, -30, 0],
          spine: [5, -10, 0],
          chest: [0, -25, 0],
          head: [0, 55, 0],
          upperArmR: [35, 0, -25],
          foreArmR: [-100, 0, 0],
          handR: [90, 0, 0],
          upperArmL: [-60, 0, 20],
          foreArmL: [-60, 0, 0],
          thighL: [-30, 0, 8],
          shinL: [50, 0, 0],
          thighR: [20, 0, -8],
          shinR: [40, 0, 0],
          footR: [-60, 0, 0],
        },
      },
      {
        t: 0.1,
        p: {
          h: -0.15,
          hips: [8, -35, 0],
          spine: [5, -10, 0],
          chest: [0, -30, 0],
          head: [0, 60, 0],
          upperArmR: [55, 0, -25],
          foreArmR: [-105, 0, 0],
          handR: [90, 0, 0],
          upperArmL: [-70, 0, 20],
          foreArmL: [-50, 0, 0],
          thighL: [-35, 0, 8],
          shinL: [55, 0, 0],
          thighR: [22, 0, -8],
          shinR: [45, 0, 0],
          footR: [-65, 0, 0],
        },
        e: "out",
      },
      {
        t: 0.16,
        p: {
          h: -0.2,
          hips: [10, 15, 0],
          spine: [15, 5, 0],
          chest: [5, 20, 0],
          head: [-12, -40, 0],
          upperArmR: [-88, 0, -5],
          foreArmR: [0, 0, 0],
          handR: [90, 0, 0],
          upperArmL: [30, 0, 30],
          foreArmL: [-30, 0, 0],
          thighL: [-72, 0, 8],
          shinL: [72, 0, 0],
          footL: [0, 0, 0],
          thighR: [42, 0, -8],
          shinR: [10, 0, 0],
          footR: [-52, 0, 0],
        },
        e: "snap",
      },
      { t: 0.28, p: thrustHold() },
      { t: 0.5, p: P(thrustHold(), { h: -0.12, upperArmR: [-60, 0, -10], foreArmR: [-20, 0, 0] }) },
    ],
  },
  a4: {
    dur: 0.82,
    keys: [
      { t: 0, p: P(STANCE, { h: -0.15 }) },
      { t: 0.22, p: OVERHEAD, e: "out" },
      { t: 0.3, p: SLAM, e: "snap" },
      { t: 0.52, p: P(SLAM, { h: -0.28, head: [-20, 0, 0] }) },
      { t: 0.82, p: STANCE },
    ],
  },
  launcher: {
    dur: 0.45,
    keys: [
      { t: 0, p: STANCE },
      {
        t: 0.1,
        p: {
          h: -0.32,
          hips: [25, -20, 0],
          spine: [15, 0, 0],
          chest: [10, -20, 0],
          head: [-30, 30, 0],
          upperArmR: [35, 0, -45],
          foreArmR: [-10, 0, 0],
          handR: [90, 0, 0],
          upperArmL: [-30, 0, 30],
          foreArmL: [-50, 0, 0],
          thighL: [-70, 0, 10],
          shinL: [100, 0, 0],
          footL: [-30, 0, 0],
          thighR: [-15, 0, -10],
          shinR: [110, 0, 0],
          footR: [-85, 0, 0],
        },
        e: "out",
      },
      { t: 0.2, p: launchUp(), e: "snap" },
      { t: 0.45, p: P(launchUp(), AIR_LEGS, { h: 0 }) },
    ],
  },
  air1: {
    dur: 0.36,
    keys: [
      { t: 0, p: P(SLASH1_WIND, AIR_LEGS, { h: 0 }) },
      { t: 0.09, p: P(SLASH1_HIT, AIR_LEGS, { h: 0 }), e: "snap" },
      { t: 0.16, p: P(SLASH1_FOLLOW, AIR_LEGS, { h: 0 }), e: "out" },
      { t: 0.36, p: P(SLASH1_FOLLOW, AIR_LEGS, { h: 0, upperArmR: [-20, 50, -60] }) },
    ],
  },
  air2: {
    dur: 0.36,
    keys: [
      { t: 0, p: P(SLASH2_WIND, AIR_LEGS, { h: 0 }) },
      { t: 0.09, p: P(SLASH2_HIT, AIR_LEGS, { h: 0 }), e: "snap" },
      { t: 0.16, p: P(SLASH2_FOLLOW, AIR_LEGS, { h: 0 }), e: "out" },
      { t: 0.36, p: P(SLASH2_FOLLOW, AIR_LEGS, { h: 0 }) },
    ],
  },
  air3: {
    dur: 0.46,
    keys: [
      { t: 0, p: P(flipSlash(), { hips: [-20, 0, 0] }) },
      { t: 0.1, p: P(flipSlash(), { hips: [100, 0, 0] }), e: "lin" },
      { t: 0.2, p: P(flipSlash(), { hips: [220, 0, 0] }), e: "lin" },
      { t: 0.3, p: P(flipSlash(), { hips: [340, 0, 0] }), e: "lin" },
      { t: 0.46, p: fallPose(0), e: "out" },
    ],
  },
  plunge: {
    dur: 0.2,
    keys: [
      { t: 0, p: P(OVERHEAD, AIR_LEGS, { h: 0, hips: [-15, 0, 0] }) },
      { t: 0.11, p: P(OVERHEAD, AIR_LEGS, { h: 0, hips: [-20, 0, 0], upperArmR: [-175, 0, -10] }), e: "out" },
      {
        t: 0.2,
        p: {
          hips: [30, 0, 0],
          spine: [10, 0, 0],
          chest: [10, 0, 0],
          head: [-38, 0, 0],
          upperArmR: [-25, 0, -5],
          foreArmR: [0, 0, 0],
          handR: [90, 0, 0],
          upperArmL: [-25, 0, 5],
          foreArmL: [0, 0, 0],
          thighL: [-40, 0, 6],
          shinL: [60, 0, 0],
          thighR: [10, 0, -6],
          shinR: [70, 0, 0],
          footR: [-30, 0, 0],
        },
        e: "snap",
      },
    ],
  },
  plungeLand: {
    dur: 0.55,
    keys: [
      { t: 0, p: P(SLAM, { h: -0.38, hips: [30, 0, 0], upperArmR: [-30, 0, -6], upperArmL: [-30, 0, 6] }) },
      { t: 0.22, p: P(SLAM, { h: -0.34, hips: [28, 0, 0], upperArmR: [-30, 0, -6], upperArmL: [-30, 0, 6] }) },
      { t: 0.55, p: STANCE },
    ],
  },
  roll: {
    dur: 0.42,
    keys: [
      { t: 0, p: P(TUCK, { h: -0.25, hips: [30, 0, 0] }) },
      { t: 0.1, p: P(TUCK, { h: -0.42, hips: [125, 0, 0] }), e: "lin" },
      { t: 0.2, p: P(TUCK, { h: -0.42, hips: [245, 0, 0] }), e: "lin" },
      { t: 0.3, p: P(TUCK, { h: -0.35, hips: [359, 0, 0] }), e: "lin" },
      { t: 0.42, p: P(STANCE, { h: -0.12 }), e: "out" },
    ],
  },
  whirl: {
    dur: 0.3,
    loop: true,
    keys: [
      { t: 0, p: WHIRL },
      { t: 0.15, p: P(WHIRL, { h: -0.1, upperArmR: [-6, 0, -86] }) },
      { t: 0.3, p: WHIRL },
    ],
  },
  dash: {
    dur: 0.3,
    loop: true,
    keys: [
      { t: 0, p: DASH },
      { t: 0.15, p: P(DASH, { h: -0.18, thighL: [40, 0, 6], shinL: [60, 0, 0], thighR: [-60, 0, -6], shinR: [55, 0, 0] }) },
      { t: 0.3, p: DASH },
    ],
  },
  dashSlash: {
    dur: 0.5,
    keys: [
      { t: 0, p: DASH },
      { t: 0.08, p: P(SLASH1_HIT, LUNGE_L, { h: -0.22, chest: [10, 40, 0], upperArmR: [-5, 60, -84] }), e: "snap" },
      { t: 0.15, p: P(SLASH1_FOLLOW, LUNGE_L, { h: -0.2, chest: [8, 55, 0], upperArmR: [0, 90, -76] }), e: "out" },
      { t: 0.5, p: STANCE },
    ],
  },
  quake: {
    dur: 0.98,
    keys: [
      { t: 0, p: STANCE },
      {
        t: 0.12,
        p: P(STANCE, {
          h: -0.28,
          spine: [25, 0, 0],
          upperArmR: [30, 0, -30],
          foreArmR: [-20, 0, 0],
          handR: [120, 0, 0],
          thighL: [-60, 0, 8],
          shinL: [90, 0, 0],
          thighR: [-10, 0, -8],
          shinR: [90, 0, 0],
          footR: [-70, 0, 0],
        }),
        e: "out",
      },
      { t: 0.3, p: P(OVERHEAD, AIR_LEGS, { h: 0.3, chest: [-18, 0, 0] }), e: "out" },
      { t: 0.38, p: P(SLAM, { h: -0.4, hips: [28, 0, 0], spine: [25, 0, 0] }), e: "snap" },
      { t: 0.62, p: P(SLAM, { h: -0.36, hips: [26, 0, 0], spine: [22, 0, 0] }) },
      { t: 0.98, p: STANCE },
    ],
  },
  celestial: {
    dur: 1.02,
    keys: [
      { t: 0, p: STANCE },
      { t: 0.16, p: RAISE_HIGH, e: "out" },
      { t: 0.5, p: P(RAISE_HIGH, { h: 0.0, chest: [-14, 0, 0], upperArmL: [-155, 0, 30] }) },
      { t: 0.6, p: P(SLAM, { h: -0.26, upperArmL: [30, 0, 40], foreArmL: [-30, 0, 0] }), e: "snap" },
      { t: 0.78, p: P(SLAM, { h: -0.24, upperArmL: [30, 0, 40], foreArmL: [-30, 0, 0] }) },
      { t: 1.02, p: STANCE },
    ],
  },

  skid: {
    dur: 0.32,
    keys: [
      {
        t: 0,
        p: {
          h: -0.14,
          hips: [-14, -10, 0],
          spine: [-10, 0, 0],
          chest: [-4, 0, 0],
          head: [14, 8, 0],
          upperArmR: [-40, 0, -35],
          foreArmR: [-40, 0, 0],
          handR: [60, 0, 0],
          upperArmL: [-55, 0, 40],
          foreArmL: [-30, 0, 0],
          thighL: [-48, 0, 8],
          shinL: [12, 0, 0],
          footL: [24, 0, 0],
          toeL: [-10, 0, 0],
          thighR: [24, 0, -8],
          shinR: [62, 0, 0],
          footR: [-30, 0, 0],
          toeR: [-30, 0, 0],
        },
      },
      { t: 0.12, p: P(STANCE, { h: -0.13, hips: [-6, -16, 0], spine: [0, 4, 0] }), e: "out" },
      { t: 0.32, p: STANCE },
    ],
  },
  taunt: {
    dur: 1.7,
    keys: [
      { t: 0, p: STANCE },
      {
        t: 0.28,
        p: P(STANCE, {
          h: -0.02,
          hips: [0, 0, 0],
          spine: [-4, 0, 0],
          chest: [-4, 0, 0],
          head: [8, 0, 0],
          upperArmR: [-55, 0, -8],
          foreArmR: [-95, 20, 0],
          handR: [-5, 0, 0],
          upperArmL: [-30, 0, 18],
          foreArmL: [-110, 0, 0],
          clavicleL: [0, 12, 0],
          thighL: [-4, 0, 6],
          shinL: [6, 0, 0],
          thighR: [4, 0, -6],
          shinR: [6, 0, 0],
          footR: [-10, 0, 0],
        }),
        e: "out",
      },
      {
        t: 0.85,
        p: P(STANCE, {
          h: -0.03,
          hips: [0, 0, 0],
          spine: [8, 0, 0],
          chest: [6, 0, 0],
          head: [22, 0, 0],
          upperArmR: [-58, 0, -8],
          foreArmR: [-95, 20, 0],
          handR: [-5, 0, 0],
          upperArmL: [-30, 0, 18],
          foreArmL: [-110, 0, 0],
          thighL: [-4, 0, 6],
          shinL: [6, 0, 0],
          thighR: [4, 0, -6],
          shinR: [6, 0, 0],
          footR: [-10, 0, 0],
        }),
      },
      {
        t: 1.15,
        p: P(STANCE, {
          h: -0.1,
          hips: [6, 10, 0],
          chest: [0, 15, 0],
          head: [-6, -20, 0],
          upperArmR: [-88, 0, -4],
          foreArmR: [0, 0, 0],
          handR: [90, 0, 0],
          clavicleR: [0, 20, 0],
          upperArmL: [30, 0, 30],
          foreArmL: [-30, 0, 0],
          thighL: [-40, 0, 8],
          shinL: [40, 0, 0],
        }),
        e: "snap",
      },
      { t: 1.4, p: P(STANCE, { h: -0.1, upperArmR: [-80, 0, -6], foreArmR: [-5, 0, 0], handR: [88, 0, 0], thighL: [-38, 0, 8], shinL: [40, 0, 0] }) },
      { t: 1.7, p: STANCE },
    ],
  },
  idleFlourish: {
    dur: 3.0,
    keys: [
      { t: 0, p: STANCE },
      { t: 0.3, p: P(STANCE, { upperArmR: [-45, 0, -30], foreArmR: [-95, 0, 0], handR: [30, 0, 0] }), e: "out" },
      { t: 0.42, p: P(STANCE, { upperArmR: [-45, 0, -32], foreArmR: [-95, 0, 0], handR: [120, 0, 0] }), e: "lin" },
      { t: 0.54, p: P(STANCE, { upperArmR: [-45, 0, -34], foreArmR: [-95, 0, 0], handR: [210, 0, 0] }), e: "lin" },
      { t: 0.66, p: P(STANCE, { upperArmR: [-45, 0, -32], foreArmR: [-95, 0, 0], handR: [300, 0, 0] }), e: "lin" },
      { t: 0.78, p: P(STANCE, { upperArmR: [-45, 0, -30], foreArmR: [-95, 0, 0], handR: [390, 0, 0] }), e: "lin" },
      { t: 0.9, p: P(STANCE, { upperArmR: [-45, 0, -30], foreArmR: [-95, 0, 0], handR: [480, 0, 0] }), e: "lin" },
      {
        t: 1.25,
        p: P(STANCE, { h: -0.04, hips: [0, -8, 0], upperArmR: [-60, 0, -22], foreArmR: [-125, 0, 0], handR: [-70, 0, 0], clavicleR: [0, 0, -8], head: [-4, 30, 0] }),
        e: "out",
      },
      { t: 1.9, p: P(STANCE, { h: -0.04, hips: [0, -8, 0], upperArmR: [-60, 0, -22], foreArmR: [-125, 0, 0], handR: [-70, 0, 0], clavicleR: [0, 0, -8], head: [-4, -30, 0] }) },
      { t: 2.4, p: P(STANCE, { h: -0.05, hips: [0, -10, 0], upperArmR: [-58, 0, -22], foreArmR: [-122, 0, 0], handR: [-68, 0, 0], clavicleR: [0, 0, -8], head: [4, 4, 0] }) },
      { t: 3.0, p: STANCE },
    ],
  },
  eHit3: {
    dur: 0.55,
    keys: [
      { t: 0, p: dummyIdle(0) },
      {
        t: 0.06,
        p: { h: -0.08, hips: [-8, -30, 6], spine: [-10, -25, 0], chest: [-12, -30, 0], head: [-20, -30, -10], upperArmL: [-60, 0, 80], upperArmR: [40, 0, -30], foreArmL: [-10, 0, 0], foreArmR: [-50, 0, 0], thighL: [-20, 0, 6], shinL: [30, 0, 0], thighR: [12, 0, 0], shinR: [10, 0, 0] },
        e: "snap",
      },
      { t: 0.22, p: { h: -0.06, hips: [-4, 10, -4], spine: [-6, 12, 0], chest: [-6, 15, 0], head: [-10, 20, 6], upperArmL: [-20, 0, 40], upperArmR: [-30, 0, -50] }, e: "out" },
      { t: 0.55, p: dummyIdle(0) },
    ],
  },

  // ---------------------------------------------------------------- montante (duas mãos)
  gsIdle: {
    dur: 1.8,
    loop: true,
    keys: [
      { t: 0, p: GS_IDLE },
      { t: 0.9, p: P(GS_IDLE, { h: -0.13, chest: [8, -6, 0] }) },
      { t: 1.8, p: GS_IDLE },
    ],
  },
  gs1: {
    dur: 0.66,
    keys: [
      { t: 0, p: P(GS_IDLE, { h: -0.12 }) },
      { t: 0.14, p: P(LUNGE_L, { h: -0.16, hips: [6, -40, 0], spine: [10, -10, 0], chest: [0, -35, 0], head: [0, 60, 0], upperArmR: [-5, -20, -76], foreArmR: [-15, 0, 0], handR: [82, 0, 0], clavicleR: [0, -18, -10] }), e: "out" },
      { t: 0.24, p: P(LUNGE_L, { h: -0.22, hips: [10, 15, 0], spine: [14, 10, 0], chest: [4, 35, 0], head: [0, -45, 0], upperArmR: [-5, 45, -84], foreArmR: [-5, 0, 0], handR: [88, 0, 0], clavicleR: [0, 25, 4] }), e: "snap" },
      { t: 0.34, p: P(LUNGE_L, { h: -0.22, hips: [10, 30, 0], spine: [14, 15, 0], chest: [4, 55, 0], head: [0, -70, 0], upperArmR: [0, 85, -74], foreArmR: [-10, 0, 0], handR: [82, 0, 0] }), e: "out" },
      { t: 0.66, p: P(GS_IDLE, { h: -0.14 }) },
    ],
  },
  gs2: {
    dur: 0.64,
    keys: [
      { t: 0, p: P(GS_IDLE, { h: -0.12 }) },
      { t: 0.12, p: P(LUNGE_R, { h: -0.24, hips: [14, 30, 0], spine: [16, 10, 0], chest: [6, 30, 0], head: [-10, -40, 0], upperArmR: [35, 70, -55], foreArmR: [-10, 0, 0], handR: [92, 0, 0] }), e: "out" },
      { t: 0.22, p: P(LUNGE_R, { h: 0.0, hips: [-8, -20, 0], spine: [-8, -10, 0], chest: [-8, -25, 0], head: [10, 30, 0], upperArmR: [-160, -20, -30], foreArmR: [-5, 0, 0], handR: [90, 0, 0], clavicleR: [0, 0, -16] }), e: "snap" },
      { t: 0.36, p: P(LUNGE_R, { h: -0.02, hips: [-8, -25, 0], chest: [-10, -30, 0], upperArmR: [-170, -30, -35], foreArmR: [-10, 0, 0], handR: [90, 0, 0] }) },
      { t: 0.64, p: P(GS_IDLE, { h: -0.14 }) },
    ],
  },
  gs3: {
    dur: 0.92,
    keys: [
      { t: 0, p: P(GS_IDLE, { h: -0.16 }) },
      { t: 0.3, p: P(OVERHEAD, { h: 0.04, chest: [-18, 0, 0] }), e: "out" },
      { t: 0.38, p: P(SLAM, { h: -0.34, hips: [26, 0, 0], spine: [22, 0, 0] }), e: "snap" },
      { t: 0.62, p: P(SLAM, { h: -0.32, hips: [24, 0, 0], spine: [20, 0, 0] }) },
      { t: 0.92, p: GS_IDLE },
    ],
  },
  gsAir1: {
    dur: 0.46,
    keys: [
      { t: 0, p: P(SLASH1_WIND, AIR_LEGS, { h: 0, chest: [0, -35, 0] }) },
      { t: 0.14, p: P(SLASH1_HIT, AIR_LEGS, { h: 0, chest: [0, 40, 0] }), e: "snap" },
      { t: 0.24, p: P(SLASH1_FOLLOW, AIR_LEGS, { h: 0, chest: [0, 60, 0] }), e: "out" },
      { t: 0.46, p: P(SLASH1_FOLLOW, AIR_LEGS, { h: 0 }) },
    ],
  },
  gsAir2: {
    dur: 0.52,
    keys: [
      { t: 0, p: P(OVERHEAD, AIR_LEGS, { h: 0, hips: [-20, 0, 0] }) },
      { t: 0.16, p: P(OVERHEAD, AIR_LEGS, { h: 0, hips: [-25, 0, 0], upperArmR: [-178, 0, -10] }), e: "out" },
      { t: 0.24, p: P(SLAM, AIR_LEGS, { h: 0, hips: [35, 0, 0] }), e: "snap" },
      { t: 0.52, p: P(SLAM, AIR_LEGS, { h: 0, hips: [20, 0, 0] }) },
    ],
  },

  // ---------------------------------------------------------------- machado (duas mãos)
  axIdle: {
    dur: 1.8,
    loop: true,
    keys: [
      { t: 0, p: AX_IDLE },
      { t: 0.9, p: P(AX_IDLE, { h: -0.13, chest: [8, -8, 0] }) },
      { t: 1.8, p: AX_IDLE },
    ],
  },
  ax1: {
    dur: 0.58,
    keys: [
      { t: 0, p: P(AX_IDLE, { h: -0.12 }) },
      { t: 0.16, p: P(LUNGE_L, { h: -0.04, hips: [-6, -25, 0], spine: [-6, -10, 0], chest: [-10, -30, 0], head: [6, 40, 0], upperArmR: [-160, -25, -45], foreArmR: [-35, 0, 0], handR: [60, 0, 0], clavicleR: [0, 0, -14] }), e: "out" },
      { t: 0.24, p: P(LUNGE_L, { h: -0.28, hips: [22, 20, 0], spine: [20, 10, 0], chest: [16, 30, 0], head: [-30, -35, 0], upperArmR: [-35, 55, -25], foreArmR: [-5, 0, 0], handR: [80, 0, 0], clavicleR: [0, 20, 6] }), e: "snap" },
      { t: 0.4, p: P(LUNGE_L, { h: -0.26, hips: [20, 22, 0], spine: [18, 10, 0], chest: [14, 32, 0], head: [-25, -35, 0], upperArmR: [-25, 60, -20], foreArmR: [-5, 0, 0], handR: [82, 0, 0] }) },
      { t: 0.58, p: P(AX_IDLE, { h: -0.14 }) },
    ],
  },
  ax2: {
    dur: 0.56,
    keys: [
      { t: 0, p: P(SLASH2_WIND, LUNGE_R, { upperArmR: [-20, 110, -60] }) },
      { t: 0.1, p: P(SLASH2_WIND, LUNGE_R, { upperArmR: [-20, 125, -60], chest: [0, 50, 0] }), e: "out" },
      { t: 0.18, p: P(SLASH2_HIT, LUNGE_R, { h: -0.2 }), e: "snap" },
      { t: 0.28, p: P(SLASH2_FOLLOW, LUNGE_R, { h: -0.2, chest: [0, -40, 0] }), e: "out" },
      { t: 0.56, p: P(AX_IDLE, { h: -0.14 }) },
    ],
  },
  ax3: {
    dur: 0.9,
    keys: [
      { t: 0, p: P(AX_IDLE, { h: -0.16 }) },
      { t: 0.12, p: P(STANCE, { h: -0.3, spine: [25, 0, 0], thighL: [-60, 0, 8], shinL: [90, 0, 0], thighR: [-10, 0, -8], shinR: [90, 0, 0], footR: [-70, 0, 0] }), e: "out" },
      { t: 0.32, p: P(OVERHEAD, AIR_LEGS, { h: 0.28, chest: [-20, 0, 0] }), e: "out" },
      { t: 0.4, p: P(SLAM, { h: -0.38, hips: [28, 0, 0], spine: [25, 0, 0] }), e: "snap" },
      { t: 0.62, p: P(SLAM, { h: -0.34, hips: [26, 0, 0], spine: [22, 0, 0] }) },
      { t: 0.9, p: AX_IDLE },
    ],
  },
  axAir1: {
    dur: 0.52,
    keys: [
      { t: 0, p: P(flipSlash(), { hips: [-20, 0, 0] }) },
      { t: 0.12, p: P(flipSlash(), { hips: [100, 0, 0] }), e: "lin" },
      { t: 0.24, p: P(flipSlash(), { hips: [220, 0, 0] }), e: "lin" },
      { t: 0.36, p: P(flipSlash(), { hips: [340, 0, 0] }), e: "lin" },
      { t: 0.52, p: fallPose(0), e: "out" },
    ],
  },

  // ---------------------------------------------------------------- arco
  bowIdle: {
    dur: 1.8,
    loop: true,
    keys: [
      { t: 0, p: BOW_IDLE },
      { t: 0.9, p: P(BOW_IDLE, { h: -0.08, chest: [6, 4, 0] }) },
      { t: 1.8, p: BOW_IDLE },
    ],
  },
  bowShot: {
    dur: 0.42,
    keys: [
      { t: 0, p: P(BOW_AIM, BOW_DRAW0) },
      { t: 0.12, p: P(BOW_AIM, BOW_DRAWN), e: "out" },
      { t: 0.16, p: P(BOW_AIM, BOW_LOOSE), e: "snap" },
      { t: 0.42, p: P(BOW_AIM, BOW_LOOSE, { h: -0.06 }) },
    ],
  },
  bowPower: {
    dur: 0.78,
    keys: [
      { t: 0, p: P(BOW_AIM, BOW_DRAW0) },
      { t: 0.2, p: P(BOW_AIM, BOW_DRAWN, { h: -0.14, chest: [-6, -40, 0] }), e: "out" },
      { t: 0.5, p: P(BOW_AIM, BOW_DRAWN, { h: -0.15, chest: [-8, -42, 0], upperArmR: [-12, 0, -82] }) },
      { t: 0.54, p: P(BOW_AIM, BOW_LOOSE, { h: -0.12 }), e: "snap" },
      { t: 0.78, p: P(BOW_AIM, BOW_LOOSE, { h: -0.08 }) },
    ],
  },
  bowSky: {
    dur: 0.8,
    keys: [
      { t: 0, p: P(BOW_AIM, BOW_DRAW0) },
      { t: 0.22, p: P(BOW_AIM, BOW_DRAWN, { h: -0.12, hips: [-14, -40, 0], spine: [-14, 0, 0], chest: [-24, -35, 0], head: [-20, 30, 0] }), e: "out" },
      { t: 0.44, p: P(BOW_AIM, BOW_DRAWN, { h: -0.12, hips: [-16, -40, 0], spine: [-16, 0, 0], chest: [-26, -35, 0], head: [-22, 30, 0] }) },
      { t: 0.48, p: P(BOW_AIM, BOW_LOOSE, { hips: [-16, -40, 0], spine: [-16, 0, 0], chest: [-26, -35, 0] }), e: "snap" },
      { t: 0.8, p: BOW_IDLE },
    ],
  },
  bowAir: {
    dur: 0.36,
    keys: [
      { t: 0, p: P(BOW_AIM, BOW_DRAW0, AIR_LEGS, { h: 0, spine: [20, 0, 0] }) },
      { t: 0.1, p: P(BOW_AIM, BOW_DRAWN, AIR_LEGS, { h: 0, spine: [22, 0, 0] }), e: "out" },
      { t: 0.14, p: P(BOW_AIM, BOW_LOOSE, AIR_LEGS, { h: 0, spine: [22, 0, 0] }), e: "snap" },
      { t: 0.36, p: P(BOW_AIM, BOW_LOOSE, AIR_LEGS, { h: 0 }) },
    ],
  },
  backflipShot: {
    dur: 0.62,
    keys: [
      { t: 0, p: P(TUCK, { hips: [-10, 0, 0] }) },
      { t: 0.12, p: P(TUCK, { hips: [-120, 0, 0] }), e: "lin" },
      { t: 0.24, p: P(TUCK, { hips: [-240, 0, 0] }), e: "lin" },
      { t: 0.34, p: P(BOW_AIM, BOW_DRAWN, AIR_LEGS, { h: 0, hips: [-350, -40, 0] }), e: "lin" },
      { t: 0.4, p: P(BOW_AIM, BOW_LOOSE, AIR_LEGS, { h: 0, hips: [0, -40, 0] }), e: "snap" },
      { t: 0.62, p: fallPose(0) },
    ],
  },

  // ---------------------------------------------------------------- cajado
  staffCast: {
    dur: 0.4,
    keys: [
      { t: 0, p: STANCE },
      { t: 0.09, p: P(STANCE, { h: -0.1, hips: [0, -25, 0], chest: [0, -25, 0], upperArmR: [25, 0, -22], foreArmR: [-105, 0, 0], handR: [85, 0, 0], clavicleR: [0, -14, 0] }), e: "out" },
      { t: 0.15, p: P(LUNGE_L, STAFF_THRUST), e: "snap" },
      { t: 0.4, p: P(STANCE, { h: -0.1 }) },
    ],
  },
  staffCast2: {
    dur: 0.4,
    keys: [
      { t: 0, p: STANCE },
      { t: 0.09, p: P(STANCE, { h: -0.1, hips: [0, 25, 0], chest: [0, 30, 0], upperArmR: [-60, 70, -40], foreArmR: [-30, 0, 0], handR: [80, 0, 0] }), e: "out" },
      { t: 0.15, p: P(LUNGE_R, STAFF_THRUST, { hips: [8, -5, 0], chest: [4, -10, 0] }), e: "snap" },
      { t: 0.4, p: P(STANCE, { h: -0.1 }) },
    ],
  },
  staffBig: {
    dur: 0.72,
    keys: [
      { t: 0, p: STANCE },
      { t: 0.28, p: P(RAISE_HIGH, { h: 0.0, chest: [-14, 0, 0] }), e: "out" },
      { t: 0.36, p: P(LUNGE_L, STAFF_THRUST, { h: -0.22, spine: [20, 5, 0] }), e: "snap" },
      { t: 0.5, p: P(LUNGE_L, STAFF_THRUST, { h: -0.2, spine: [18, 5, 0] }) },
      { t: 0.72, p: STANCE },
    ],
  },
  staffSlam: {
    dur: 0.66,
    keys: [
      { t: 0, p: STANCE },
      { t: 0.2, p: P(RAISE_HIGH, { h: 0.04 }), e: "out" },
      {
        t: 0.28,
        p: P(STANCE, { h: -0.26, spine: [20, 0, 0], chest: [10, 0, 0], head: [-20, 0, 0], upperArmR: [-40, 0, -12], foreArmR: [-40, 0, 0], handR: [-60, 0, 0], thighL: [-55, 0, 8], shinL: [80, 0, 0], thighR: [10, 0, -8], shinR: [60, 0, 0], footR: [-60, 0, 0] }),
        e: "snap",
      },
      { t: 0.46, p: P(STANCE, { h: -0.24, spine: [18, 0, 0], upperArmR: [-40, 0, -12], foreArmR: [-40, 0, 0], handR: [-60, 0, 0] }) },
      { t: 0.66, p: STANCE },
    ],
  },
  staffAir: {
    dur: 0.36,
    keys: [
      { t: 0, p: P(STANCE, AIR_LEGS, { h: 0, upperArmR: [25, 0, -22], foreArmR: [-105, 0, 0], handR: [85, 0, 0] }) },
      { t: 0.1, p: P(STAFF_THRUST, AIR_LEGS, { h: 0, upperArmR: [-60, 0, -5] }), e: "snap" },
      { t: 0.36, p: P(STAFF_THRUST, AIR_LEGS, { h: 0 }) },
    ],
  },

  // ---------------------------------------------------------------- reações
  hurt: {
    dur: 0.42,
    keys: [
      { t: 0, p: STANCE },
      {
        t: 0.05,
        p: P(STANCE, { h: -0.12, hips: [-12, 0, 0], spine: [-14, 0, 0], chest: [-16, 0, 0], head: [-24, 0, 0], upperArmL: [20, 0, 50], foreArmL: [-30, 0, 0], upperArmR: [10, 0, -45], foreArmR: [-40, 0, 0], thighL: [-30, 0, 8], shinL: [30, 0, 0] }),
        e: "snap",
      },
      { t: 0.42, p: STANCE },
    ],
  },
  eWalk: {
    dur: 0.72,
    loop: true,
    keys: [
      { t: 0, p: dummyWalk(1) },
      { t: 0.18, p: dummyPass(1) },
      { t: 0.36, p: dummyWalk(-1) },
      { t: 0.54, p: dummyPass(-1) },
      { t: 0.72, p: dummyWalk(1) },
    ],
  },
  eAttack: {
    dur: 1.05,
    keys: [
      { t: 0, p: dummyIdle(0) },
      {
        t: 0.42,
        p: { h: 0.02, hips: [-8, 0, 0], spine: [-10, 0, 0], chest: [-16, 0, 0], head: [10, 0, 0], upperArmL: [-160, 0, 25], upperArmR: [-160, 0, -25], foreArmL: [-30, 0, 0], foreArmR: [-30, 0, 0], thighL: [-15, 0, 6], shinL: [15, 0, 0], thighR: [10, 0, -6], shinR: [10, 0, 0] },
        e: "out",
      },
      {
        t: 0.52,
        p: { h: -0.12, hips: [18, 0, 0], spine: [16, 0, 0], chest: [20, 0, 0], head: [-20, 0, 0], upperArmL: [-55, 0, 12], upperArmR: [-55, 0, -12], foreArmL: [-10, 0, 0], foreArmR: [-10, 0, 0], thighL: [-40, 0, 6], shinL: [40, 0, 0], thighR: [20, 0, -6], shinR: [20, 0, 0], footR: [-30, 0, 0] },
        e: "snap",
      },
      {
        t: 0.75,
        p: { h: -0.1, hips: [14, 0, 0], spine: [12, 0, 0], chest: [16, 0, 0], head: [-14, 0, 0], upperArmL: [-50, 0, 14], upperArmR: [-50, 0, -14], thighL: [-36, 0, 6], shinL: [36, 0, 0], thighR: [18, 0, -6], shinR: [18, 0, 0], footR: [-28, 0, 0] },
      },
      { t: 1.05, p: dummyIdle(0) },
    ],
  },

  // ---------------------------------------------------------------- bonecos de treino
  eIdle: {
    dur: 2.2,
    loop: true,
    keys: [
      { t: 0, p: dummyIdle(0) },
      { t: 1.1, p: dummyIdle(1) },
      { t: 2.2, p: dummyIdle(0) },
    ],
  },
  eHit: {
    dur: 0.42,
    keys: [
      { t: 0, p: dummyIdle(0) },
      {
        t: 0.05,
        p: {
          h: -0.05,
          hips: [-10, 0, 0],
          spine: [-15, 0, 0],
          chest: [-22, 0, 0],
          head: [-28, 0, 0],
          upperArmL: [35, 0, 40],
          upperArmR: [35, 0, -40],
          foreArmL: [-30, 0, 0],
          foreArmR: [-30, 0, 0],
          thighL: [-15, 0, 0],
          shinL: [20, 0, 0],
          thighR: [10, 0, 0],
          shinR: [12, 0, 0],
        },
        e: "snap",
      },
      { t: 0.42, p: dummyIdle(0) },
    ],
  },
  eHit2: {
    dur: 0.42,
    keys: [
      { t: 0, p: dummyIdle(0) },
      {
        t: 0.05,
        p: {
          h: -0.06,
          hips: [-6, 15, 0],
          spine: [-10, 15, 0],
          chest: [-15, 25, 0],
          head: [-15, 25, 10],
          upperArmL: [-40, 0, 60],
          upperArmR: [30, 0, -20],
          foreArmL: [-20, 0, 0],
          foreArmR: [-40, 0, 0],
          thighL: [10, 0, 0],
          shinL: [15, 0, 0],
          thighR: [-15, 0, 0],
          shinR: [20, 0, 0],
        },
        e: "snap",
      },
      { t: 0.42, p: dummyIdle(0) },
    ],
  },
  eAir: {
    dur: 0.5,
    loop: true,
    keys: [
      { t: 0, p: dummyAir(0) },
      { t: 0.25, p: dummyAir(1) },
      { t: 0.5, p: dummyAir(0) },
    ],
  },
  eDown: {
    dur: 0.25,
    keys: [
      { t: 0, p: dummyAir(0) },
      {
        t: 0.25,
        p: {
          h: -0.8,
          hips: [-90, 0, 0],
          head: [-10, 0, 0],
          upperArmL: [-10, 0, 75],
          upperArmR: [-10, 0, -75],
          foreArmL: [-10, 0, 0],
          foreArmR: [-10, 0, 0],
          thighL: [8, 0, 12],
          thighR: [8, 0, -12],
          shinL: [10, 0, 0],
          shinR: [10, 0, 0],
          footL: [-60, 0, 0],
          footR: [-60, 0, 0],
        },
        e: "out",
      },
    ],
  },
  eGetup: {
    dur: 0.6,
    keys: [
      {
        t: 0,
        p: {
          h: -0.8,
          hips: [-90, 0, 0],
          upperArmL: [-10, 0, 75],
          upperArmR: [-10, 0, -75],
          thighL: [8, 0, 12],
          thighR: [8, 0, -12],
          footL: [-60, 0, 0],
          footR: [-60, 0, 0],
        },
      },
      {
        t: 0.3,
        p: {
          h: -0.45,
          hips: [20, 0, 0],
          spine: [15, 0, 0],
          upperArmL: [-30, 0, 20],
          upperArmR: [-30, 0, -20],
          thighL: [-95, 0, 6],
          shinL: [95, 0, 0],
          thighR: [-5, 0, -6],
          shinR: [95, 0, 0],
        },
        e: "out",
      },
      { t: 0.6, p: dummyIdle(0) },
    ],
  },
};

function runPose(side: 1 | -1, h: number): PoseDef {
  const front = side === 1 ? "L" : "R";
  const back = side === 1 ? "R" : "L";
  return {
    h,
    hips: [8, 0, 0],
    spine: [10, 0, 0],
    chest: [0, -8 * side, 0],
    head: [-14, 8 * side, 0],
    upperArmR: [25, 0, -18],
    foreArmR: [-35, 0, 0],
    handR: [130, 0, 0],
    upperArmL: [side === 1 ? 38 : -42, 0, 10],
    foreArmL: [side === 1 ? -35 : -65, 0, 0],
    [`thigh${front}`]: [-42, 0, 0],
    [`shin${front}`]: [15, 0, 0],
    [`foot${front}`]: [12, 0, 0],
    [`thigh${back}`]: [35, 0, 0],
    [`shin${back}`]: [72, 0, 0],
    [`foot${back}`]: [-20, 0, 0],
    [`toe${back}`]: [-35, 0, 0],
    [`toe${front}`]: [8, 0, 0],
    clavicleL: [0, side === 1 ? -10 : 10, 0],
  } as PoseDef;
}

// pé da frente acabou de pisar: joelho dobra pra amortecer, corpo desce e o quadril cai pro lado livre
function runDown(side: 1 | -1): PoseDef {
  const stance = side === 1 ? "L" : "R";
  const swing = side === 1 ? "R" : "L";
  return {
    h: -0.085,
    hips: [9, 5 * side, -4 * side],
    spine: [12, 0, 0],
    chest: [0, -6 * side, 3 * side],
    head: [-15, 5 * side, 0],
    upperArmR: [24, 0, -18],
    foreArmR: [-38, 0, 0],
    handR: [130, 0, 0],
    upperArmL: [side === 1 ? 30 : -30, 0, 10],
    foreArmL: [side === 1 ? -40 : -70, 0, 0],
    [`thigh${stance}`]: [-24, 0, 0],
    [`shin${stance}`]: [38, 0, 0],
    [`foot${stance}`]: [-8, 0, 0],
    [`thigh${swing}`]: [28, 0, 0],
    [`shin${swing}`]: [95, 0, 0],
    [`foot${swing}`]: [-25, 0, 0],
    [`toe${swing}`]: [-20, 0, 0],
    clavicleL: [0, side === 1 ? -6 : 6, 0],
  } as PoseDef;
}

// impulso: a perna de apoio empurra o chão pra trás na ponta do pé e o corpo sobe
function runUp(side: 1 | -1): PoseDef {
  const stance = side === 1 ? "L" : "R";
  const swing = side === 1 ? "R" : "L";
  return {
    h: 0.045,
    hips: [8, -3 * side, 2 * side],
    spine: [9, 0, 0],
    chest: [0, 4 * side, 0],
    head: [-13, -3 * side, 0],
    upperArmR: [22, 0, -18],
    foreArmR: [-38, 0, 0],
    handR: [130, 0, 0],
    upperArmL: [side === 1 ? -25 : 25, 0, 10],
    foreArmL: [side === 1 ? -70 : -40, 0, 0],
    [`thigh${stance}`]: [24, 0, 0],
    [`shin${stance}`]: [12, 0, 0],
    [`foot${stance}`]: [-30, 0, 0],
    [`toe${stance}`]: [-30, 0, 0],
    [`thigh${swing}`]: [-62, 0, 0],
    [`shin${swing}`]: [70, 0, 0],
    [`foot${swing}`]: [5, 0, 0],
    clavicleL: [0, side === 1 ? 6 : -6, 0],
  } as PoseDef;
}

function runPass(side: 1 | -1): PoseDef {
  const stance = side === 1 ? "L" : "R";
  const swing = side === 1 ? "R" : "L";
  return {
    h: 0.03,
    hips: [8, 0, 0],
    spine: [10, 0, 0],
    head: [-14, 0, 0],
    upperArmR: [22, 0, -18],
    foreArmR: [-38, 0, 0],
    handR: [130, 0, 0],
    upperArmL: [0, 0, 10],
    foreArmL: [-50, 0, 0],
    [`thigh${stance}`]: [2, 0, 0],
    [`shin${stance}`]: [18, 0, 0],
    [`foot${stance}`]: [-10, 0, 0],
    [`thigh${swing}`]: [-55, 0, 0],
    [`shin${swing}`]: [105, 0, 0],
    [`foot${swing}`]: [-10, 0, 0],
  } as PoseDef;
}

function fallPose(v: 0 | 1): PoseDef {
  return {
    spine: [-4, 0, 0],
    head: [8, 0, 0],
    upperArmL: [-60 - v * 10, 0, 45],
    foreArmL: [-20, 0, 0],
    upperArmR: [-50 - v * 8, 0, -40],
    foreArmR: [-30, 0, 0],
    handR: [40, 0, 0],
    thighL: [-32 + v * 6, 0, 6],
    shinL: [42, 0, 0],
    thighR: [10 - v * 6, 0, -6],
    shinR: [52, 0, 0],
    footR: [-25, 0, 0],
  };
}

function thrustHold(): PoseDef {
  return {
    h: -0.2,
    hips: [10, 15, 0],
    spine: [15, 5, 0],
    chest: [5, 20, 0],
    head: [-12, -40, 0],
    upperArmR: [-86, 0, -5],
    foreArmR: [-4, 0, 0],
    handR: [90, 0, 0],
    upperArmL: [30, 0, 30],
    foreArmL: [-30, 0, 0],
    thighL: [-70, 0, 8],
    shinL: [70, 0, 0],
    thighR: [40, 0, -8],
    shinR: [12, 0, 0],
    footR: [-52, 0, 0],
  };
}

function launchUp(): PoseDef {
  return {
    h: 0.04,
    hips: [-10, 15, 0],
    spine: [-10, 0, 0],
    chest: [-10, 15, 0],
    head: [10, -25, 0],
    upperArmR: [-175, 0, -20],
    foreArmR: [-5, 0, 0],
    handR: [90, 0, 0],
    upperArmL: [20, 0, 40],
    foreArmL: [-30, 0, 0],
    thighL: [-50, 0, 6],
    shinL: [70, 0, 0],
    thighR: [15, 0, -6],
    shinR: [20, 0, 0],
    footR: [-30, 0, 0],
  };
}

function flipSlash(): PoseDef {
  return P(AIR_LEGS, {
    spine: [20, 0, 0],
    chest: [10, 0, 0],
    upperArmR: [-75, 0, -8],
    foreArmR: [-5, 0, 0],
    handR: [90, 0, 0],
    upperArmL: [-30, 0, 35],
    foreArmL: [-40, 0, 0],
  });
}

function dummyWalk(side: 1 | -1): PoseDef {
  const f = side === 1 ? "L" : "R";
  const b = side === 1 ? "R" : "L";
  return {
    h: -0.03,
    hips: [4, 0, 6 * side],
    spine: [4, 0, -4 * side],
    chest: [0, -6 * side, 0],
    head: [0, 6 * side, 4 * side],
    upperArmL: [side === 1 ? 25 : -25, 0, 20],
    upperArmR: [side === 1 ? -25 : 25, 0, -20],
    foreArmL: [-15, 0, 0],
    foreArmR: [-15, 0, 0],
    [`thigh${f}`]: [-30, 0, 0],
    [`shin${f}`]: [10, 0, 0],
    [`foot${f}`]: [15, 0, 0],
    [`thigh${b}`]: [22, 0, 0],
    [`shin${b}`]: [30, 0, 0],
    [`foot${b}`]: [-15, 0, 0],
  } as PoseDef;
}

function dummyPass(side: 1 | -1): PoseDef {
  const st = side === 1 ? "L" : "R";
  const sw = side === 1 ? "R" : "L";
  return {
    h: 0.02,
    hips: [4, 0, 0],
    spine: [4, 0, 0],
    upperArmL: [0, 0, 22],
    upperArmR: [0, 0, -22],
    foreArmL: [-15, 0, 0],
    foreArmR: [-15, 0, 0],
    [`thigh${st}`]: [0, 0, 0],
    [`shin${st}`]: [8, 0, 0],
    [`thigh${sw}`]: [-25, 0, 0],
    [`shin${sw}`]: [50, 0, 0],
    [`foot${sw}`]: [-10, 0, 0],
  } as PoseDef;
}

function dummyIdle(v: 0 | 1): PoseDef {
  return {
    upperArmL: [0, 0, 14 + v * 4],
    upperArmR: [0, 0, -14 - v * 4],
    foreArmL: [-12, 0, 0],
    foreArmR: [-12, 0, 0],
    chest: [v * 2, 0, v ? -3 : 3],
    head: [v * -4, 0, v ? 4 : -2],
  };
}

function dummyAir(v: 0 | 1): PoseDef {
  return v === 0
    ? {
        hips: [-35, 0, 0],
        spine: [-10, 0, 0],
        chest: [-10, 0, 0],
        head: [-30, 0, 0],
        upperArmL: [-150, 0, 40],
        upperArmR: [-150, 0, -40],
        foreArmL: [-20, 0, 0],
        foreArmR: [-20, 0, 0],
        thighL: [-40, 0, 0],
        shinL: [70, 0, 0],
        thighR: [-10, 0, 0],
        shinR: [60, 0, 0],
      }
    : {
        hips: [-25, 0, 12],
        spine: [-14, 0, 0],
        chest: [-6, 0, 0],
        head: [-20, 0, 8],
        upperArmL: [-130, 0, 60],
        upperArmR: [-170, 0, -30],
        foreArmL: [-35, 0, 0],
        foreArmR: [-10, 0, 0],
        thighL: [-20, 0, 0],
        shinL: [50, 0, 0],
        thighR: [-40, 0, 0],
        shinR: [80, 0, 0],
      };
}


// olhar em volta parado (variação de idle para qualquer base de postura): desloca o peso,
// vira a cabeça pros dois lados e volta
function lookAround(base: PoseDef): ClipDef {
  const hd = base.head ?? [0, 0, 0];
  const ch = base.chest ?? [0, 0, 0];
  return {
    dur: 3.2,
    keys: [
      { t: 0, p: base },
      { t: 0.5, p: P(base, { h: (base.h ?? 0) - 0.02, hips: [0, -8, 4], chest: [ch[0], ch[1] - 12, 0], head: [hd[0] + 4, -40, -6] }) },
      { t: 1.3, p: P(base, { h: (base.h ?? 0) - 0.02, hips: [0, -8, 4], chest: [ch[0], ch[1] - 14, 0], head: [hd[0] + 8, -46, -4] }) },
      { t: 1.8, p: P(base, { h: (base.h ?? 0) - 0.01, hips: [0, -24, -4], chest: [ch[0] - 2, ch[1] + 18, 0], head: [hd[0] - 4, 44, 6] }), e: "inOut" },
      { t: 2.6, p: P(base, { h: (base.h ?? 0) - 0.01, hips: [0, -24, -4], chest: [ch[0] - 2, ch[1] + 20, 0], head: [hd[0] - 6, 40, 4] }) },
      { t: 3.2, p: base },
    ],
  };
}
DEFS.idleLook = lookAround(STANCE);
DEFS.gsLook = lookAround(GS_IDLE);
DEFS.axLook = lookAround(AX_IDLE);
DEFS.bowLook = lookAround(BOW_IDLE);

// pose de vitória anime: agacha (antecipação), salta pra pose com a arma pro alto e a outra
// mão apontando, segura e relaxa
const VICTORY: PoseDef = {
  h: 0.0,
  hips: [-4, -20, 0],
  spine: [-6, 8, 0],
  chest: [-8, 14, 0],
  neck: [0, 0, 0],
  head: [-10, -18, 8],
  clavicleR: [0, 0, -16],
  upperArmR: [-172, 0, -12],
  foreArmR: [-12, 0, 0],
  handR: [80, 0, 0],
  clavicleL: [0, 14, 0],
  upperArmL: [-88, -30, 20],
  foreArmL: [-6, 0, 0],
  handL: [0, 0, 0],
  thighL: [-20, 0, 18],
  shinL: [10, 0, 0],
  footL: [8, 0, 0],
  thighR: [8, 0, -14],
  shinR: [26, 0, 0],
  footR: [-30, 0, 0],
};
DEFS.victory = {
  dur: 2.4,
  keys: [
    { t: 0, p: STANCE },
    { t: 0.22, p: P(STANCE, { h: -0.2, spine: [20, 0, 0], chest: [14, 0, 0], head: [10, 0, 0], upperArmR: [-10, 0, -30], foreArmR: [-110, 0, 0], upperArmL: [10, 0, 30], foreArmL: [-100, 0, 0], thighL: [-50, 0, 8], shinL: [80, 0, 0], footL: [-25, 0, 0], thighR: [-40, 0, -8], shinR: [80, 0, 0], footR: [-35, 0, 0] }), e: "out" },
    { t: 0.4, p: P(VICTORY, { h: 0.08, chest: [-14, 18, 0] }), e: "snap" },
    { t: 0.55, p: VICTORY, e: "out" },
    { t: 1.7, p: P(VICTORY, { h: -0.01, chest: [-6, 12, 0], head: [-8, -14, 6] }) },
    { t: 2.4, p: STANCE },
  ],
};

// troca de arma: gira a arma nova na mão e assenta na guarda
DEFS.swap = {
  dur: 0.55,
  keys: [
    { t: 0, p: STANCE },
    { t: 0.1, p: P(STANCE, { h: -0.1, upperArmR: [-70, 0, -40], foreArmR: [-60, 0, 0], handR: [30, 0, 0], chest: [2, -10, 0] }), e: "out" },
    { t: 0.18, p: P(STANCE, { h: -0.07, upperArmR: [-74, 0, -42], foreArmR: [-56, 0, 0], handR: [130, 0, 0], chest: [2, -12, 0] }), e: "lin" },
    { t: 0.26, p: P(STANCE, { h: -0.06, upperArmR: [-75, 0, -42], foreArmR: [-55, 0, 0], handR: [230, 0, 0], chest: [2, -12, 0] }), e: "lin" },
    { t: 0.34, p: P(STANCE, { h: -0.06, upperArmR: [-72, 0, -40], foreArmR: [-58, 0, 0], handR: [330, 0, 0], chest: [2, -8, 0] }), e: "lin" },
    { t: 0.55, p: STANCE, e: "out" },
  ],
};


// ================================================================ classes: idles e skills novas
// mago: cajado em pé na mão direita, a outra mão solta, peso numa perna
const ST_IDLE: PoseDef = P(STANCE, {
  h: -0.05,
  hips: [0, -10, 0],
  spine: [2, 4, 0],
  chest: [0, 6, 0],
  head: [-4, 4, 0],
  upperArmR: [-18, 8, -12],
  foreArmR: [-72, 0, 0],
  handR: [0, 0, 6],
  upperArmL: [-12, 0, 16],
  foreArmL: [-50, 20, 0],
  handL: [10, 0, 0],
});
DEFS.stIdle = {
  dur: 2.2,
  loop: true,
  keys: [
    { t: 0, p: ST_IDLE },
    { t: 1.1, p: P(ST_IDLE, { h: -0.065, chest: [3, 6, 0], foreArmL: [-58, 24, 0], head: [-2, 2, 0] }) },
    { t: 2.2, p: ST_IDLE },
  ],
};

// grito de guerra / fúria: encolhe, estufa o peito e abre os braços rugindo
const ROAR: PoseDef = {
  h: -0.04,
  hips: [-6, 0, 0],
  spine: [-14, 0, 0],
  chest: [-16, 0, 0],
  neck: [-10, 0, 0],
  head: [-22, 0, 0],
  upperArmL: [-30, 0, 72],
  foreArmL: [-55, 0, 0],
  handL: [0, 0, 0],
  upperArmR: [-30, 0, -72],
  foreArmR: [-55, 0, 0],
  handR: [40, 0, 0],
  clavicleL: [0, 0, 14],
  clavicleR: [0, 0, -14],
  thighL: [-18, 0, 18],
  shinL: [24, 0, 0],
  thighR: [6, 0, -18],
  shinR: [20, 0, 0],
  footR: [-20, 0, 0],
};
DEFS.warcry = {
  dur: 0.95,
  keys: [
    { t: 0, p: STANCE },
    { t: 0.22, p: P(STANCE, { h: -0.18, spine: [28, 0, 0], chest: [18, 0, 0], head: [16, 0, 0], upperArmL: [-60, 0, 20], foreArmL: [-110, 0, 0], upperArmR: [-60, 0, -20], foreArmR: [-110, 0, 0], thighL: [-40, 0, 12], shinL: [70, 0, 0], thighR: [-10, 0, -12], shinR: [60, 0, 0] }), e: "out" },
    { t: 0.36, p: ROAR, e: "snap" },
    { t: 0.72, p: P(ROAR, { h: -0.05, chest: [-12, 4, 0], head: [-18, 6, 0] }) },
    { t: 0.95, p: STANCE },
  ],
};

// montante cravado no chão (escudo divino / consagração)
const PLANT: PoseDef = {
  h: -0.2,
  hips: [10, 0, 0],
  spine: [22, 0, 0],
  chest: [12, 0, 0],
  head: [10, 0, 0],
  upperArmR: [-55, 10, -14],
  foreArmR: [-40, 0, 0],
  handR: [135, 0, 0],
  upperArmL: [-58, -10, 14],
  foreArmL: [-38, 0, 0],
  thighL: [-55, 0, 8],
  shinL: [95, 0, 0],
  footL: [-30, 0, 0],
  thighR: [20, 0, -6],
  shinR: [100, 0, 0],
  footR: [-40, 0, 0],
};
DEFS.divine = {
  dur: 0.95,
  keys: [
    { t: 0, p: STANCE },
    { t: 0.26, p: P(RAISE_HIGH, { h: 0.04, handR: [70, 0, 0] }), e: "out" },
    { t: 0.42, p: PLANT, e: "snap" },
    { t: 0.8, p: P(PLANT, { h: -0.18, head: [-6, 0, 0] }) },
    { t: 0.95, p: STANCE },
  ],
};
DEFS.consecrate = {
  dur: 0.85,
  keys: [
    { t: 0, p: STANCE },
    { t: 0.18, p: P(RAISE_HIGH, { h: 0.08, handR: [80, 0, 0] }), e: "out" },
    { t: 0.32, p: P(PLANT, { h: -0.24 }), e: "snap" },
    { t: 0.66, p: PLANT },
    { t: 0.85, p: STANCE },
  ],
};
// pancada de escudo: recolhe o ombro esquerdo e empurra a face do escudo pra frente
const SHIELD_BACK: PoseDef = P(STANCE, { h: -0.13, hips: [4, 14, 0], spine: [6, 14, 0], chest: [2, 26, 0], head: [-4, -34, 0], upperArmL: [-30, -40, 24], foreArmL: [-112, 0, 0], upperArmR: [-10, 0, -34], foreArmR: [-60, 0, 0] });
const SHIELD_OUT: PoseDef = P(STANCE, LUNGE_L, { h: -0.2, hips: [6, -20, 0], spine: [14, -14, 0], chest: [8, -22, 0], head: [-14, 40, 0], upperArmL: [-88, -34, 10], foreArmL: [-62, 0, 0], upperArmR: [34, 0, -36], foreArmR: [-50, 0, 0] });
DEFS.shieldBash = {
  dur: 0.6,
  keys: [
    { t: 0, p: STANCE },
    { t: 0.13, p: SHIELD_BACK, e: "out" },
    { t: 0.21, p: SHIELD_OUT, e: "snap" },
    { t: 0.4, p: P(SHIELD_OUT, { h: -0.17 }) },
    { t: 0.6, p: STANCE },
  ],
};
// escudo arremessado: cruza o braço na frente do peito e solta de costas de mão
DEFS.shieldThrow = {
  dur: 0.72,
  keys: [
    { t: 0, p: STANCE },
    { t: 0.12, p: P(STANCE, { h: -0.14, hips: [4, -26, 0], spine: [10, -20, 0], chest: [8, -34, 0], head: [-10, 56, 0], upperArmL: [-74, -72, 0], foreArmL: [-96, 0, 0], upperArmR: [10, 0, -30], foreArmR: [-70, 0, 0] }), e: "out" },
    { t: 0.21, p: P(STANCE, LUNGE_L, { h: -0.18, hips: [4, 22, 0], spine: [8, 20, 0], chest: [4, 30, 0], head: [-8, -54, 0], upperArmL: [-84, 34, 26], foreArmL: [-8, 0, 0], upperArmR: [26, 0, -40], foreArmR: [-50, 0, 0] }), e: "snap" },
    { t: 0.46, p: P(STANCE, LUNGE_L, { h: -0.16, chest: [4, 18, 0], head: [-8, -26, 0], upperArmL: [-76, 24, 22], foreArmL: [-22, 0, 0] }) },
    { t: 0.72, p: STANCE },
  ],
};
// julgamento: aponta o montante pro céu e desce de uma vez
DEFS.judgment = {
  dur: 0.85,
  keys: [
    { t: 0, p: STANCE },
    { t: 0.3, p: P(RAISE_HIGH, { h: 0.05, chest: [-14, 0, 0], head: [-20, 0, 0], handR: [60, 0, 0] }), e: "out" },
    { t: 0.44, p: P(OVERHEAD, {}), e: "snap" },
    { t: 0.85, p: STANCE },
  ],
};
// salto devastador: agacha, voa com o machado erguido, cai esmagando
DEFS.leap = {
  dur: 1.0,
  keys: [
    { t: 0, p: STANCE },
    { t: 0.14, p: P(STANCE, { h: -0.24, spine: [30, 0, 0], chest: [15, 0, 0], upperArmR: [-20, 0, -30], foreArmR: [-90, 0, 0], thighL: [-60, 0, 10], shinL: [100, 0, 0], thighR: [-30, 0, -10], shinR: [100, 0, 0] }), e: "out" },
    { t: 0.3, p: P(RAISE_HIGH, { h: 0.0, spine: [-10, 0, 0], thighL: [-70, 0, 10], shinL: [110, 0, 0], thighR: [-20, 0, -10], shinR: [90, 0, 0] }), e: "out" },
    { t: 0.5, p: P(RAISE_HIGH, { h: 0.0, chest: [-20, 0, 0], upperArmR: [-200, 0, -6], foreArmR: [-20, 0, 0], thighL: [-50, 0, 10], shinL: [80, 0, 0], thighR: [-40, 0, -10], shinR: [70, 0, 0] }) },
    { t: 0.6, p: SLAM, e: "snap" },
    { t: 0.85, p: SLAM },
    { t: 1.0, p: STANCE },
  ],
};
// arremesso do machado: braço lá atrás e lança girando pra frente
DEFS.axeThrow = {
  dur: 0.62,
  keys: [
    { t: 0, p: STANCE },
    { t: 0.2, p: P(STANCE, { hips: [0, 30, 0], spine: [-6, 20, 0], chest: [-8, 25, 0], upperArmR: [-150, -30, -30], foreArmR: [-80, 0, 0], handR: [60, 0, 0], upperArmL: [-70, 0, 30], thighL: [-30, 0, 10], shinL: [30, 0, 0] }), e: "out" },
    { t: 0.3, p: P(STANCE, { h: -0.08, hips: [0, -30, 0], spine: [18, -20, 0], chest: [12, -25, 0], upperArmR: [-80, 10, -10], foreArmR: [-5, 0, 0], handR: [20, 0, 0], upperArmL: [-10, 0, 30], thighL: [-50, 0, 10], shinL: [40, 0, 0], thighR: [20, 0, -8], shinR: [20, 0, 0], footR: [-30, 0, 0] }), e: "snap" },
    { t: 0.62, p: STANCE },
  ],
};


// corrida por classe: pernas e tronco da corrida normal, braços carregando a arma
function runCarry(arms: (side: number, phase: number) => PoseDef): ClipDef {
  const base = DEFS.run;
  return {
    dur: base.dur,
    loop: true,
    // lado da passada contínuo (1 = perna esquerda à frente, -1 = direita), pros braços acompanharem
    keys: base.keys.map((k, i) => ({ ...k, p: P(k.p, arms(Math.round(Math.cos((i * Math.PI) / 4) * 100) / 100, i)) })),
  };
}
// montante/machado: arma deitada no ombro direito, mão esquerda segura o cabo (IK)
DEFS.runGs = runCarry((s) => ({ upperArmR: [-30, 30, -22], foreArmR: [-80, 0, 0], handR: [-42 + s * 4, 0, 0], clavicleR: [0, 6, 0], chest: [10, 6 * s, 0] }));
DEFS.runAx = runCarry((s) => ({ upperArmR: [-26, 28, -24], foreArmR: [-84, 0, 0], handR: [-48 + s * 5, 0, 0], clavicleR: [0, 4, 0], chest: [10, 5 * s, 0] }));
// cajado: braço direito leva o cajado em pé à frente, balançando pouco
DEFS.runSt = runCarry((s) => ({ upperArmR: [-28 - s * 6, 0, -10], foreArmR: [-62, 0, 0], handR: [6, 0, 4], chest: [8, 6 * s, 0] }));
// arco: braço esquerdo leva o arco baixo, o direito balança
DEFS.runBow = runCarry((s) => ({ upperArmL: [-14 + s * 8, 0, 18], foreArmL: [-34, 90, 0], handL: [0, 0, 0] }));

// ================================================================ vida de MMO: gestos, descanso, poção, coleta,
// morte e renascimento (a mão esquerda fica livre nesses clipes; ver Player.freeLeft)

// beber poção: leva o frasco à boca com a esquerda, inclina a cabeça pra trás
DEFS.drink = {
  dur: 1.0,
  keys: [
    { t: 0, p: STANCE },
    { t: 0.22, p: P(STANCE, { upperArmL: [-95, 20, 22], foreArmL: [-115, 0, 0], handL: [20, 0, 0], head: [-2, 4, 0] }), e: "out" },
    { t: 0.4, p: P(STANCE, { upperArmL: [-118, 25, 18], foreArmL: [-128, 0, 0], handL: [-30, 0, 0], head: [-28, 2, 0], chest: [-6, 8, 0], neck: [-8, 0, 0] }) },
    { t: 0.72, p: P(STANCE, { upperArmL: [-122, 25, 18], foreArmL: [-126, 0, 0], handL: [-45, 0, 0], head: [-32, 2, 0], chest: [-8, 8, 0], neck: [-10, 0, 0] }) },
    { t: 1.0, p: STANCE, e: "inOut" },
  ],
};

// pegar item do chão: agacha, alcança com a esquerda e levanta
const CROUCH: PoseDef = P(STANCE, {
  h: -0.42,
  hips: [10, -10, 0],
  spine: [34, 0, 0],
  chest: [18, 4, 0],
  head: [18, 0, 0],
  upperArmL: [-55, 0, 14],
  foreArmL: [-18, 0, 0],
  handL: [20, 0, 0],
  thighL: [-82, 0, 10],
  shinL: [112, 0, 0],
  footL: [-24, 0, 0],
  thighR: [-30, 0, -12],
  shinR: [120, 0, 0],
  footR: [-50, 0, 0],
});
DEFS.pickup = {
  dur: 0.8,
  keys: [
    { t: 0, p: STANCE },
    { t: 0.28, p: CROUCH, e: "out" },
    { t: 0.42, p: P(CROUCH, { upperArmL: [-40, 0, 10], foreArmL: [-60, 0, 0], handL: [-10, 0, 0] }) },
    { t: 0.8, p: STANCE, e: "inOut" },
  ],
};

// sentar de pernas cruzadas pra descansar (regeneração mais rápida)
const SIT: PoseDef = {
  h: -0.78,
  hips: [-8, 0, 0],
  spine: [12, 0, 0],
  chest: [4, 0, 0],
  neck: [0, 0, 0],
  head: [6, 0, 0],
  clavicleL: [0, 0, 0],
  upperArmL: [-28, 0, 24],
  foreArmL: [-58, 10, 0],
  handL: [10, 0, 0],
  clavicleR: [0, 0, 0],
  upperArmR: [-30, 0, -24],
  foreArmR: [-60, 0, 0],
  handR: [40, 0, 0],
  thighL: [-82, 0, 52],
  shinL: [148, 0, 0],
  footL: [0, 0, -30],
  thighR: [-82, 0, -52],
  shinR: [148, 0, 0],
  footR: [0, 0, 30],
};
DEFS.sitDown = {
  dur: 0.7,
  keys: [
    { t: 0, p: STANCE },
    { t: 0.3, p: P(CROUCH, { upperArmL: [-30, 0, 20], foreArmL: [-40, 0, 0] }), e: "out" },
    { t: 0.7, p: SIT, e: "inOut" },
  ],
};
DEFS.sit = {
  dur: 3.2,
  loop: true,
  keys: [
    { t: 0, p: SIT },
    { t: 1.6, p: P(SIT, { h: -0.785, chest: [0, 0, 0], spine: [10, 0, 0], head: [2, 0, 0] }) },
    { t: 3.2, p: SIT },
  ],
};
// montado (voo de grifo): perna aberta em volta da sela, tronco pra frente, as duas mãos na rédea
const MONTADO: PoseDef = {
  h: 0, hips: [6, 0, 0], spine: [10, 0, 0], chest: [6, 0, 0], neck: [0, 0, 0], head: [-10, 0, 0],
  clavicleL: [0, 0, 0], clavicleR: [0, 0, 0], upperArmL: [-34, 0, 14], foreArmL: [-52, 0, 0], handL: [6, 0, 0], upperArmR: [-34, 0, -14], foreArmR: [-52, 0, 0], handR: [6, 0, 0],
  thighL: [-52, 0, 34], shinL: [72, 0, -10], footL: [-8, 0, 0], thighR: [-52, 0, -34], shinR: [72, 0, 10], footR: [-8, 0, 0],
};
DEFS.montaria = {
  dur: 1.2,
  loop: true,
  keys: [
    { t: 0, p: MONTADO },
    { t: 0.6, p: P(MONTADO, { h: 0.02, spine: [13, 0, 0], head: [-13, 0, 0], foreArmL: [-56, 0, 0], foreArmR: [-56, 0, 0] }), e: "inOut" },
    { t: 1.2, p: MONTADO, e: "inOut" },
  ],
};
// no cavalo: mãos juntas na rédea, tronco solto que acompanha a passada
const NA_SELA: PoseDef = P(MONTADO, { hips: [4, 0, 0], spine: [6, 0, 0], chest: [4, 0, 0], head: [-8, 0, 0], upperArmL: [-22, 0, 8], foreArmL: [-68, 0, 0], handL: [10, 0, 0], upperArmR: [-22, 0, -8], foreArmR: [-68, 0, 0], handR: [10, 0, 0] });
DEFS.sela = {
  dur: 0.9,
  loop: true,
  keys: [
    { t: 0, p: NA_SELA },
    { t: 0.45, p: P(NA_SELA, { h: 0.015, spine: [9, 0, 0], head: [-11, 0, 0], foreArmL: [-73, 0, 0], foreArmR: [-73, 0, 0] }), e: "inOut" },
    { t: 0.9, p: NA_SELA, e: "inOut" },
  ],
};
// coleta: ferramenta na mão direita, a esquerda ajuda no cabo. O instante da batida está em BATIDA
const PES: PoseDef = { h: -0.09, thighL: [-30, 0, 9], shinL: [36, 0, 0], footL: [-6, 0, 0], thighR: [16, 0, -9], shinR: [30, 0, 0], footR: [-46, 0, 0] };
export const BATIDA: Record<string, number[]> = { "colher-mineracao": [0.84], "colher-lenhador": [0.68], "colher-ervas": [0.34, 0.86], "colher-couro": [0.34], "colher-pesca": [1.8] };
// as poses de batida saíram de uma busca no esqueleto de verdade: a ponta (ou o fio) chega no alvo virada pra ele, num plano só
const PIC_ALTO: PoseDef = P(PES, { h: -0.13, hips: [4, 0, 0], spine: [-8, -5, 0], chest: [-9, -5, 0], head: [8, 6, 0], clavicleR: [0, 0, 2], upperArmR: [-129, 39, 0], foreArmR: [-44, -22, 0], handR: [41, 31, -15], upperArmL: [-128, 23, -14], foreArmL: [-54, 0, 0], handL: [10, 0, 0] });
const PIC_BATE: PoseDef = P(PES, { h: -0.17, hips: [6, 0, 0], spine: [8, -10, 0], chest: [11, -6, 0], head: [-4, 0, 0], clavicleR: [0, 0, 0], upperArmR: [-40, 31, 20], foreArmR: [-78, -13, 0], handR: [75, 8, -17], upperArmL: [-63, -2, -15], foreArmL: [-46, 0, 0], handL: [10, 0, 0], thighL: [-42, 0, 9], shinL: [54, 0, 0] });
DEFS["colher-mineracao"] = { dur: 1.55, loop: true, keys: [{ t: 0, p: PIC_BATE }, { t: 0.42, p: PIC_ALTO, e: "inOut" }, { t: 0.6, p: PIC_ALTO }, { t: 0.76, p: PIC_BATE, e: "in" }, { t: 0.9, p: P(PIC_BATE, { spine: [5, -10, 0], upperArmR: [-44, 31, 20] }), e: "out" }, { t: 1.55, p: PIC_BATE, e: "inOut" }] };
const MAC_ATRAS: PoseDef = P(PES, { hips: [0, -24, 0], spine: [6, -26, 0], chest: [4, -26, 0], head: [2, 52, 0], upperArmR: [-62, -58, -18], foreArmR: [-66, 0, 0], handR: [62, 0, 0], upperArmL: [-66, -46, 6], foreArmL: [-58, 0, 0], handL: [10, 0, 0] });
const MAC_BATE: PoseDef = P(PES, { h: -0.17, hips: [4, 2, 0], spine: [11, -8, 0], chest: [0, 0, 0], head: [-2, 6, 0], clavicleR: [0, 0, 0], upperArmR: [-33, -3, -8], foreArmR: [-17, 8, 0], handR: [37, -3, -4], upperArmL: [-36, -24, -26], foreArmL: [-44, 0, 0], handL: [10, 0, 0], thighL: [-42, 0, 9], shinL: [54, 0, 0] });
DEFS["colher-lenhador"] = { dur: 1.25, loop: true, keys: [{ t: 0, p: MAC_BATE }, { t: 0.36, p: MAC_ATRAS, e: "inOut" }, { t: 0.42, p: MAC_ATRAS }, { t: 0.56, p: MAC_BATE, e: "in" }, { t: 0.72, p: P(MAC_BATE, { chest: [0, -3, 0] }), e: "out" }, { t: 1.25, p: MAC_BATE, e: "inOut" }] };
const ERV: PoseDef = { h: -0.42, hips: [12, 0, 0], spine: [30, 0, 0], chest: [14, 0, 0], head: [4, 0, 0], thighL: [-92, 0, 12], shinL: [104, 0, 0], footL: [-14, 0, 0], thighR: [-8, 0, -8], shinR: [112, 0, 0], footR: [-52, 0, 0], upperArmL: [-64, 0, 4], foreArmL: [-34, 0, 0], handL: [20, 0, 0], upperArmR: [-58, -26, -16], foreArmR: [-42, 0, 0], handR: [58, 0, 0] };
const ERV2: PoseDef = P(ERV, { spine: [34, 6, 0], upperArmR: [-62, 20, -4], foreArmR: [-26, 0, 0], handR: [70, 0, 0], foreArmL: [-44, 0, 0] });
DEFS["colher-ervas"] = { dur: 1.04, loop: true, keys: [{ t: 0, p: ERV }, { t: 0.18, p: ERV }, { t: 0.34, p: ERV2, e: "in" }, { t: 0.52, p: ERV, e: "inOut" }, { t: 0.7, p: ERV }, { t: 0.86, p: ERV2, e: "in" }, { t: 1.04, p: ERV, e: "inOut" }] };
// faca: ajoelhado, a esquerda segura a pele e a direita puxa o fio na direção do corpo
const JOE: PoseDef = { h: -0.42, hips: [12, 0, 0], head: [4, 0, 0], thighL: [-92, 0, 12], shinL: [104, 0, 0], footL: [-14, 0, 0], thighR: [-8, 0, -8], shinR: [112, 0, 0], footR: [-52, 0, 0], handL: [20, 0, 0] };
const FACA_A: PoseDef = P(JOE, { hips: [8, 0, 0], spine: [5, -8, 0], chest: [12, -3, 0], upperArmR: [-68, 18, -10], foreArmR: [-40, 8, 0], handR: [75, 30, -34], upperArmL: [-72, 19, 0], foreArmL: [-34, 0, 0] });
const FACA_B: PoseDef = P(JOE, { hips: [8, 0, 0], spine: [15, -8, 0], chest: [10, -2, 0], upperArmR: [2, 15, -11], foreArmR: [-100, 3, 0], handR: [45, 31, -40], upperArmL: [-81, 13, 5], foreArmL: [-31, 0, 0] });
DEFS["colher-couro"] = { dur: 1.3, loop: true, keys: [{ t: 0, p: FACA_A }, { t: 0.12, p: FACA_A }, { t: 0.62, p: FACA_B, e: "inOut" }, { t: 0.74, p: FACA_B }, { t: 1.3, p: FACA_A, e: "inOut" }] };
// vara: parado, as duas mãos no cabo; de vez em quando dá um puxão pra testar a linha
const PE: PoseDef = { h: -0.05, thighL: [-20, 0, 10], shinL: [24, 0, 0], footL: [-4, 0, 0], thighR: [10, 0, -10], shinR: [18, 0, 0], footR: [-28, 0, 0], handL: [10, 0, 0], head: [6, 0, 0] };
const VARA: PoseDef = P(PE, { spine: [7, -13, 0], chest: [5, -6, 0], upperArmR: [-35, 28, 15], foreArmR: [-67, 7, 0], handR: [48, -6, -33], upperArmL: [-45, -14, 6], foreArmL: [-87, 0, 0] });
const VARA_P: PoseDef = P(PE, { spine: [-1, 5, 0], chest: [-3, -6, 0], upperArmR: [-24, 25, 11], foreArmR: [-63, -1, 0], handR: [30, -5, -26], upperArmL: [-47, -31, 1], foreArmL: [-50, 0, 0] });
DEFS["colher-pesca"] = { dur: 2.6, loop: true, keys: [{ t: 0, p: VARA }, { t: 0.8, p: P(VARA, { h: -0.06, spine: [8, -13, 0], handR: [50, -6, -33] }), e: "inOut" }, { t: 1.6, p: VARA, e: "inOut" }, { t: 1.82, p: VARA_P, e: "out" }, { t: 2.15, p: VARA, e: "inOut" }, { t: 2.6, p: VARA }] };
// arremesso: leva a vara por cima do ombro e joga pra frente; a boia sai da ponta em SOLTA. Puxada: abaixa um dedo e ergue
export const SOLTA = 0.64;
const VARA_T: PoseDef = P(PE, { head: [0, 0, 0], spine: [-15, 9, 0], chest: [1, 5, 0], upperArmR: [-65, -11, 8], foreArmR: [-125, 28, 0], handR: [59, 11, -31], upperArmL: [-97, -47, -9], foreArmL: [-59, 0, 0] });
const VARA_F: PoseDef = P(PE, { h: -0.09, spine: [2, -7, 0], chest: [6, -9, 0], upperArmR: [-68, 9, 20], foreArmR: [-38, -7, 0], handR: [79, -6, -20], upperArmL: [-56, 2, -18], foreArmL: [-52, 0, 0], thighL: [-30, 0, 10], shinL: [36, 0, 0] });
const VARA_E: PoseDef = P(PE, { head: [2, 0, 0], spine: [-7, -14, 0], chest: [5, -8, 0], upperArmR: [-44, 40, 1], foreArmR: [-70, 4, 0], handR: [40, -7, -14], upperArmL: [-39, -21, 0], foreArmL: [-97, 0, 0] });
DEFS["colher-pesca-lanca"] = { dur: 1.2, keys: [{ t: 0, p: VARA }, { t: 0.4, p: VARA_T, e: "inOut" }, { t: 0.5, p: VARA_T }, { t: 0.66, p: VARA_F, e: "in" }, { t: 0.88, p: VARA_F }, { t: 1.2, p: VARA, e: "inOut" }] };
DEFS["colher-pesca-puxa"] = { dur: 1.1, keys: [{ t: 0, p: VARA }, { t: 0.1, p: VARA_F, e: "out" }, { t: 0.34, p: VARA_E, e: "out" }, { t: 0.86, p: VARA_E }, { t: 1.1, p: VARA, e: "inOut" }] };
DEFS.standUp = {
  dur: 0.55,
  keys: [
    { t: 0, p: SIT },
    { t: 0.25, p: CROUCH, e: "out" },
    { t: 0.55, p: STANCE, e: "inOut" },
  ],
};

// morrer: joelhos cedem, tomba de costas, braços abertos (fica parado na última pose)
const LYING: PoseDef = {
  h: -0.84,
  hips: [-86, 6, 4],
  spine: [-4, 0, 0],
  chest: [-4, 6, 0],
  neck: [0, 0, 0],
  head: [-6, 28, 0],
  upperArmL: [-14, 0, 74],
  foreArmL: [-20, 0, 0],
  handL: [0, 0, 0],
  upperArmR: [-20, 0, -66],
  foreArmR: [-30, 0, 0],
  handR: [60, 0, 0],
  thighL: [4, 0, 14],
  shinL: [18, 0, 0],
  footL: [-50, 0, 0],
  thighR: [-30, 0, -10],
  shinR: [60, 0, 0],
  footR: [-40, 0, 0],
};
DEFS.die = {
  dur: 1.2,
  keys: [
    { t: 0, p: STANCE },
    { t: 0.12, p: P(STANCE, { h: -0.06, spine: [-14, 0, 0], chest: [-12, -10, 0], head: [-20, 0, 0], upperArmL: [-40, 0, 40], upperArmR: [-40, 0, -40] }), e: "out" },
    { t: 0.45, p: P(STANCE, { h: -0.48, hips: [-10, 0, 0], spine: [24, 0, 0], chest: [16, 0, 0], head: [24, 0, 0], thighL: [-70, 0, 8], shinL: [120, 0, 0], thighR: [-40, 0, -8], shinR: [120, 0, 0], footR: [-40, 0, 0], upperArmL: [-20, 0, 30], upperArmR: [-10, 0, -30], foreArmR: [-40, 0, 0] }), e: "inOut" },
    { t: 0.8, p: P(LYING, { h: -0.7, hips: [-60, 4, 2] }), e: "in" },
    { t: 0.95, p: P(LYING, { h: -0.8 }), e: "out" },
    { t: 1.2, p: LYING, e: "out" },
  ],
};

// renascer: ajoelhado, cabeça baixa, levanta devagar
const KNEEL: PoseDef = P(STANCE, {
  h: -0.5,
  hips: [6, 0, 0],
  spine: [24, 0, 0],
  chest: [16, 0, 0],
  head: [32, 0, 0],
  thighL: [-88, 0, 6],
  shinL: [90, 0, 0],
  footL: [0, 0, 0],
  thighR: [8, 0, -6],
  shinR: [118, 0, 0],
  footR: [-60, 0, 0],
  upperArmL: [-30, 0, 16],
  foreArmL: [-60, 0, 0],
});
DEFS.respawn = {
  dur: 1.4,
  keys: [
    { t: 0, p: KNEEL },
    { t: 0.6, p: P(KNEEL, { head: [10, 0, 0], spine: [16, 0, 0] }) },
    { t: 1.0, p: P(STANCE, { h: -0.15, chest: [-6, 0, 0], head: [-10, 0, 0] }), e: "inOut" },
    { t: 1.4, p: STANCE, e: "out" },
  ],
};

// acenar com a mão esquerda
const WAVE_UP: PoseDef = P(STANCE, { upperArmL: [-150, 0, 34], foreArmL: [-40, 0, 0], handL: [0, 0, 0], head: [-4, -14, 0], chest: [0, -6, 0] });
DEFS.wave = {
  dur: 1.7,
  keys: [
    { t: 0, p: STANCE },
    { t: 0.25, p: WAVE_UP, e: "out" },
    { t: 0.5, p: P(WAVE_UP, { upperArmL: [-150, 0, 18], foreArmL: [-55, 0, 0] }) },
    { t: 0.75, p: WAVE_UP },
    { t: 1.0, p: P(WAVE_UP, { upperArmL: [-150, 0, 18], foreArmL: [-55, 0, 0] }) },
    { t: 1.25, p: WAVE_UP },
    { t: 1.7, p: STANCE, e: "inOut" },
  ],
};

// reverência: mão no peito, curva o tronco
DEFS.bow = {
  dur: 1.6,
  keys: [
    { t: 0, p: STANCE },
    { t: 0.3, p: P(STANCE, { upperArmL: [-40, 30, 6], foreArmL: [-118, 0, 0], handL: [0, 0, 0] }), e: "out" },
    { t: 0.65, p: P(STANCE, { hips: [10, -18, 0], spine: [32, 0, 0], chest: [18, 0, 0], head: [22, 0, 0], upperArmL: [-40, 30, 6], foreArmL: [-118, 0, 0], thighR: [26, 0, -6], footR: [-40, 0, 0] }), e: "inOut" },
    { t: 1.1, p: P(STANCE, { hips: [10, -18, 0], spine: [32, 0, 0], chest: [18, 0, 0], head: [22, 0, 0], upperArmL: [-40, 30, 6], foreArmL: [-118, 0, 0], thighR: [26, 0, -6], footR: [-40, 0, 0] }) },
    { t: 1.6, p: STANCE, e: "inOut" },
  ],
};

// dança (repete até andar): quica, balança o quadril e alterna os braços
const DANCE_A: PoseDef = P(STANCE, {
  h: -0.14,
  hips: [0, 18, 8],
  spine: [4, -8, -6],
  chest: [0, -10, -4],
  head: [-6, 12, 6],
  upperArmL: [-150, 0, 30],
  foreArmL: [-30, 0, 0],
  thighL: [-30, 0, 10],
  shinL: [50, 0, 0],
  thighR: [-6, 0, -8],
  shinR: [20, 0, 0],
});
const DANCE_B: PoseDef = P(STANCE, {
  h: -0.03,
  hips: [0, -18, -8],
  spine: [4, 8, 6],
  chest: [0, 10, 4],
  head: [-6, -12, -6],
  upperArmL: [-40, 0, 50],
  foreArmL: [-90, 0, 0],
  thighR: [-30, 0, -10],
  shinR: [50, 0, 0],
  thighL: [-6, 0, 8],
  shinL: [20, 0, 0],
});
DEFS.dance = {
  dur: 1.1,
  loop: true,
  keys: [
    { t: 0, p: DANCE_A },
    { t: 0.275, p: P(DANCE_A, { h: -0.04 }), e: "out" },
    { t: 0.55, p: DANCE_B, e: "in" },
    { t: 0.825, p: P(DANCE_B, { h: -0.13 }), e: "out" },
    { t: 1.1, p: DANCE_A, e: "in" },
  ],
};

// ================================================================ a segunda arma de cada classe
// a mesma pose do outro lado (esquerda ↔ direita)
function mirrorPose(p: PoseDef): PoseDef {
  const out: PoseDef = { h: p.h };
  for (const [b, v] of Object.entries(p) as [string, [number, number, number] | number][]) {
    if (typeof v === "number") continue;
    const o = b.replace(/([LR])(\d?)$/, (_, s: string, n: string) => (s === "L" ? "R" : "L") + n) as "handL";
    out[o] = [v[0], -v[1], -v[2]];
  }
  if (p.h === undefined) delete out.h;
  return out;
}
const mirrorClip = (d: ClipDef): ClipDef => ({ ...d, keys: d.keys.map((k) => ({ ...k, p: mirrorPose(k.p) })) });

// daikatana: guarda baixa à frente do corpo, cortes curtos que saem do quadril
const KA_IDLE: PoseDef = P(STANCE, { h: -0.13, hips: [0, -22, 0], spine: [8, 6, 0], chest: [4, 12, 0], head: [-8, 6, 0], upperArmR: [-32, 26, -6], foreArmR: [-48, 0, 0], handR: [52, 0, -50], thighL: [-34, 0, 8], shinL: [38, 0, 0], thighR: [20, 0, -10], shinR: [30, 0, 0], footR: [-44, 0, 0] });
DEFS.kaIdle = { dur: 2, loop: true, keys: [{ t: 0, p: KA_IDLE }, { t: 1, p: P(KA_IDLE, { h: -0.145, chest: [6, 11, 0], handR: [50, 0, -50] }) }, { t: 2, p: KA_IDLE }] };
// corte em diagonal, do ombro direito ao quadril esquerdo
DEFS.ka1 = {
  dur: 0.5,
  keys: [
    { t: 0, p: KA_IDLE },
    { t: 0.12, p: P(LUNGE_L, { h: -0.08, hips: [-2, -30, 0], spine: [-4, -10, 0], chest: [-6, -28, 0], head: [6, 45, 0], upperArmR: [-140, -20, -40], foreArmR: [-40, 0, 0], handR: [70, 0, 0], clavicleR: [0, 0, -12] }), e: "out" },
    { t: 0.19, p: P(LUNGE_L, { h: -0.24, hips: [16, 18, 0], spine: [14, 10, 0], chest: [10, 32, 0], head: [-22, -35, 0], upperArmR: [-48, 52, -34], foreArmR: [-4, 0, 0], handR: [86, 0, 0], clavicleR: [0, 20, 4] }), e: "snap" },
    { t: 0.29, p: P(LUNGE_L, { h: -0.25, hips: [16, 26, 0], spine: [14, 12, 0], chest: [10, 42, 0], head: [-20, -50, 0], upperArmR: [-20, 72, -28], foreArmR: [-8, 0, 0], handR: [84, 0, 0] }), e: "out" },
    { t: 0.5, p: KA_IDLE },
  ],
};
// volta rente, da esquerda pra direita
DEFS.ka2 = {
  dur: 0.48,
  keys: [
    { t: 0, p: P(KA_IDLE, { h: -0.16 }) },
    { t: 0.1, p: P(SLASH2_WIND, LUNGE_R, { h: -0.18, upperArmR: [-12, 108, -62] }), e: "out" },
    { t: 0.16, p: P(SLASH2_HIT, LUNGE_R, { h: -0.22 }), e: "snap" },
    { t: 0.25, p: P(SLASH2_FOLLOW, LUNGE_R, { h: -0.22, chest: [0, -42, 0], upperArmR: [-10, 30, -84] }), e: "out" },
    { t: 0.48, p: KA_IDLE },
  ],
};

// machados gêmeos: um braço de cada vez, e os dois juntos nos golpes fortes
const TW_IDLE: PoseDef = P(STANCE, { h: -0.13, hips: [2, -10, 0], spine: [10, 2, 0], chest: [6, 6, 0], head: [-14, 4, 0], upperArmR: [-20, 0, -26], foreArmR: [-74, 0, 0], handR: [30, 0, 0], upperArmL: [-34, 0, 26], foreArmL: [-70, 0, 0], handL: [34, 0, 0], thighL: [-34, 0, 12], shinL: [38, 0, 0], thighR: [16, 0, -14], shinR: [30, 0, 0], footR: [-40, 0, 0] });
DEFS.twIdle = { dur: 1.6, loop: true, keys: [{ t: 0, p: TW_IDLE }, { t: 0.8, p: P(TW_IDLE, { h: -0.155, chest: [9, 4, 0], handR: [24, 0, 0], handL: [40, 0, 0] }) }, { t: 1.6, p: TW_IDLE }] };
const TW_OFF: PoseDef = { upperArmL: [10, 0, 34], foreArmL: [-80, 0, 0], handL: [30, 0, 0] };
DEFS.tw1 = {
  dur: 0.44,
  keys: [
    { t: 0, p: TW_IDLE },
    { t: 0.1, p: P(LUNGE_L, TW_OFF, { h: -0.08, hips: [-2, -26, 0], spine: [-4, -8, 0], chest: [-6, -28, 0], head: [6, 42, 0], upperArmR: [-150, -15, -34], foreArmR: [-60, 0, 0], handR: [60, 0, 0], clavicleR: [0, 0, -12] }), e: "out" },
    { t: 0.17, p: P(LUNGE_L, TW_OFF, { h: -0.24, hips: [16, 18, 0], spine: [16, 8, 0], chest: [12, 30, 0], head: [-26, -32, 0], upperArmR: [-46, 40, -20], foreArmR: [-6, 0, 0], handR: [76, 0, 0], clavicleR: [0, 18, 4] }), e: "snap" },
    { t: 0.27, p: P(LUNGE_L, TW_OFF, { h: -0.24, hips: [16, 24, 0], spine: [16, 10, 0], chest: [12, 38, 0], head: [-24, -44, 0], upperArmR: [-24, 56, -18], foreArmR: [-10, 0, 0], handR: [78, 0, 0] }), e: "out" },
    { t: 0.44, p: TW_IDLE },
  ],
};
DEFS.tw2 = mirrorClip(DEFS.tw1);
// os dois de cima pra baixo
DEFS.twBoth = {
  dur: 0.66,
  keys: [
    { t: 0, p: TW_IDLE },
    { t: 0.2, p: P(OVERHEAD, { h: 0.03, chest: [-18, 0, 0], upperArmR: [-168, 0, -22], upperArmL: [-168, 0, 22], foreArmR: [-34, 0, 0], foreArmL: [-34, 0, 0], handR: [70, 0, 0], handL: [70, 0, 0] }), e: "out" },
    { t: 0.28, p: P(SLAM, { handL: [90, 0, 0], upperArmR: [-45, 0, -14], upperArmL: [-45, 0, 14] }), e: "snap" },
    { t: 0.44, p: P(SLAM, { h: -0.28, handL: [90, 0, 0], upperArmR: [-42, 0, -14], upperArmL: [-42, 0, 14] }) },
    { t: 0.66, p: TW_IDLE },
  ],
};
// os dois abertos que se cruzam na frente
DEFS.twCross = {
  dur: 0.56,
  keys: [
    { t: 0, p: TW_IDLE },
    { t: 0.14, p: P(LUNGE_L, { h: -0.08, hips: [-4, 0, 0], spine: [-8, 0, 0], chest: [-14, 0, 0], head: [12, 0, 0], upperArmR: [-10, -20, -96], foreArmR: [-20, 0, 0], handR: [88, 0, 0], upperArmL: [-10, 20, 96], foreArmL: [-20, 0, 0], handL: [88, 0, 0] }), e: "out" },
    { t: 0.22, p: P(LUNGE_L, { h: -0.24, hips: [14, 0, 0], spine: [14, 0, 0], chest: [10, 0, 0], head: [-26, 0, 0], upperArmR: [-30, 62, -70], foreArmR: [-8, 0, 0], handR: [88, 0, 0], upperArmL: [-30, -62, 70], foreArmL: [-8, 0, 0], handL: [88, 0, 0], clavicleR: [0, 20, 0], clavicleL: [0, -20, 0] }), e: "snap" },
    { t: 0.34, p: P(LUNGE_L, { h: -0.24, hips: [14, 0, 0], spine: [16, 0, 0], chest: [12, 0, 0], head: [-26, 0, 0], upperArmR: [-20, 84, -56], foreArmR: [-20, 0, 0], handR: [84, 0, 0], upperArmL: [-20, -84, 56], foreArmL: [-20, 0, 0], handL: [84, 0, 0] }), e: "out" },
    { t: 0.56, p: TW_IDLE },
  ],
};
DEFS.runTw = runCarry((s) => ({ upperArmR: [12 - s * 24, 0, -22], foreArmR: [-70, 0, 0], handR: [36, 0, 0], upperArmL: [12 + s * 24, 0, 22], foreArmL: [-70, 0, 0], handL: [36, 0, 0], chest: [12, 8 * s, 0] }));

// besta: segura com as duas mãos, a coronha vai ao ombro e dá o coice
const XB_IDLE: PoseDef = P(STANCE, { h: -0.08, hips: [0, -14, 0], chest: [5, 0, 0], upperArmR: [6, 14, -14], foreArmR: [-72, 0, 0], handR: [86, 0, 0] });
const XB_AIM: PoseDef = P(STANCE, { h: -0.11, hips: [0, -30, 0], spine: [6, -6, 0], chest: [4, -8, 0], head: [-4, 42, -8], upperArmR: [-46, 44, -42], foreArmR: [-62, 0, 0], handR: [85, 0, 0], clavicleR: [0, 8, -8], thighL: [-32, 0, 10], shinL: [30, 0, 0], thighR: [18, 0, -10], shinR: [22, 0, 0], footR: [-36, 0, 0] });
const XB_KICK: PoseDef = P(XB_AIM, { spine: [-2, -10, 0], chest: [-4, -14, 0], upperArmR: [-36, 44, -44], foreArmR: [-78, 0, 0], handR: [86, 0, 0], head: [2, 46, -8] });
DEFS.xbIdle = { dur: 2, loop: true, keys: [{ t: 0, p: XB_IDLE }, { t: 1, p: P(XB_IDLE, { h: -0.092, chest: [7, 0, 0] }) }, { t: 2, p: XB_IDLE }] };
DEFS.xbShot = {
  dur: 0.5,
  keys: [
    { t: 0, p: P(XB_AIM, { h: -0.09 }) },
    { t: 0.11, p: XB_AIM, e: "out" },
    { t: 0.145, p: XB_KICK, e: "snap" },
    { t: 0.26, p: XB_AIM, e: "out" },
    // baixa a ponta pra armar a corda de novo
    { t: 0.5, p: P(XB_IDLE, { h: -0.13, spine: [16, 4, 0], head: [8, 8, 0], handR: [104, 0, 0] }) },
  ],
};
DEFS.xbPower = {
  dur: 0.78,
  keys: [
    { t: 0, p: P(XB_AIM, { h: -0.09 }) },
    { t: 0.2, p: P(XB_AIM, { h: -0.17, spine: [10, -8, 0] }), e: "out" },
    { t: 0.5, p: P(XB_AIM, { h: -0.18, spine: [11, -8, 0] }) },
    { t: 0.54, p: P(XB_KICK, { h: -0.12, hips: [-8, -34, 0] }), e: "snap" },
    { t: 0.78, p: XB_AIM },
  ],
};
DEFS.xbSky = {
  dur: 0.8,
  keys: [
    { t: 0, p: XB_AIM },
    { t: 0.22, p: P(XB_AIM, { hips: [-10, -24, 0], spine: [-14, -4, 0], chest: [-16, -4, 0], head: [-14, 26, 0], upperArmR: [-74, 34, -30] }), e: "out" },
    { t: 0.44, p: P(XB_AIM, { hips: [-11, -24, 0], spine: [-15, -4, 0], chest: [-17, -4, 0], head: [-14, 26, 0], upperArmR: [-76, 34, -30] }) },
    { t: 0.48, p: P(XB_AIM, { hips: [-16, -26, 0], spine: [-18, -6, 0], chest: [-20, -6, 0], head: [-10, 26, 0], upperArmR: [-66, 34, -32], foreArmR: [-76, 0, 0] }), e: "snap" },
    { t: 0.8, p: XB_IDLE },
  ],
};
DEFS.xbFlip = { ...DEFS.backflipShot, keys: DEFS.backflipShot.keys.map((k, i) => (i === 3 ? { ...k, p: P(XB_AIM, AIR_LEGS, { h: 0, hips: [-350, -30, 0] }) } : i === 4 ? { ...k, p: P(XB_KICK, AIR_LEGS, { h: 0, hips: [0, -30, 0] }) } : k)) };
DEFS.runXb = runCarry((s) => ({ upperArmR: [4 - s * 4, 16, -14], foreArmR: [-78, 0, 0], handR: [92, 0, 0], clavicleR: [0, 4, 0], chest: [8, 5 * s, 0] }));

// varinha e orbe: a direita risca o ar, a esquerda sustenta o orbe com a palma pra cima
const ORB_ARM: PoseDef = { upperArmL: [-30, -14, 24], foreArmL: [-72, 0, 0], handL: [-20, 0, 0] };
const WD_IDLE: PoseDef = P(STANCE, ORB_ARM, { h: -0.05, hips: [0, -14, 0], spine: [2, 4, 0], chest: [0, 8, 0], head: [-4, 4, 0], upperArmR: [-10, 0, -16], foreArmR: [-66, 0, 0], handR: [26, 0, 0], thighL: [-16, 0, 6], shinL: [18, 0, 0], thighR: [10, 0, -6], shinR: [16, 0, 0], footR: [-26, 0, 0] });
DEFS.wdIdle = { dur: 2.4, loop: true, keys: [{ t: 0, p: WD_IDLE }, { t: 1.2, p: P(WD_IDLE, { h: -0.062, chest: [2, 6, 0], upperArmL: [-34, -14, 24], handR: [20, 0, 0] }) }, { t: 2.4, p: WD_IDLE }] };
const WD_POINT: PoseDef = P(LUNGE_L, { h: -0.13, hips: [6, 12, 0], spine: [8, 6, 0], chest: [2, 22, 0], head: [-10, -30, 0], upperArmR: [-84, 6, -8], foreArmR: [-6, 0, 0], handR: [84, 0, 0], clavicleR: [0, 18, 0], upperArmL: [14, 0, 40], foreArmL: [-70, 0, 0], handL: [-20, 0, 0] });
DEFS.wdCast = {
  dur: 0.4,
  keys: [
    { t: 0, p: WD_IDLE },
    { t: 0.09, p: P(WD_IDLE, { hips: [0, -26, 0], chest: [-4, -20, 0], head: [0, 34, 0], upperArmR: [-120, -20, -40], foreArmR: [-88, 0, 0], handR: [30, 0, 0] }), e: "out" },
    { t: 0.15, p: WD_POINT, e: "snap" },
    { t: 0.4, p: P(WD_IDLE, { h: -0.08 }) },
  ],
};
DEFS.wdCast2 = {
  dur: 0.4,
  keys: [
    { t: 0, p: WD_IDLE },
    { t: 0.09, p: P(WD_IDLE, { hips: [0, 14, 0], chest: [0, 30, 0], head: [0, -34, 0], upperArmR: [-46, 78, -30], foreArmR: [-60, 0, 0], handR: [60, 0, 0] }), e: "out" },
    { t: 0.15, p: P(WD_POINT, LUNGE_R, { hips: [6, -6, 0], chest: [2, -4, 0], head: [-10, 8, 0], upperArmR: [-78, -6, -20] }), e: "snap" },
    { t: 0.4, p: P(WD_IDLE, { h: -0.08 }) },
  ],
};
DEFS.wdBig = {
  dur: 0.72,
  keys: [
    { t: 0, p: WD_IDLE },
    { t: 0.28, p: P(RAISE_HIGH, { h: 0.0, chest: [-14, 0, 0], upperArmR: [-164, 0, -20], upperArmL: [-150, 0, 26], foreArmL: [-24, 0, 0] }), e: "out" },
    { t: 0.36, p: P(WD_POINT, { h: -0.2, spine: [18, 5, 0], upperArmL: [-76, 0, 14], foreArmL: [-10, 0, 0], chest: [4, 4, 0], head: [-16, -10, 0] }), e: "snap" },
    { t: 0.5, p: P(WD_POINT, { h: -0.19, spine: [16, 5, 0], upperArmL: [-74, 0, 14], foreArmL: [-10, 0, 0], chest: [4, 4, 0], head: [-16, -10, 0] }) },
    { t: 0.72, p: WD_IDLE },
  ],
};
// os dois braços descem abertos: a magia sai em volta
DEFS.wdSlam = {
  dur: 0.66,
  keys: [
    { t: 0, p: WD_IDLE },
    { t: 0.2, p: P(RAISE_HIGH, { h: 0.04, upperArmR: [-166, 0, -24], upperArmL: [-160, 0, 24], foreArmL: [-20, 0, 0] }), e: "out" },
    { t: 0.28, p: P(STANCE, { h: -0.26, spine: [18, 0, 0], chest: [8, 0, 0], head: [-20, 0, 0], upperArmR: [-24, 0, -62], foreArmR: [-10, 0, 0], handR: [70, 0, 0], upperArmL: [-24, 0, 62], foreArmL: [-10, 0, 0], handL: [0, 0, 0], thighL: [-55, 0, 8], shinL: [80, 0, 0], thighR: [10, 0, -8], shinR: [60, 0, 0], footR: [-60, 0, 0] }), e: "snap" },
    { t: 0.46, p: P(STANCE, { h: -0.24, spine: [16, 0, 0], upperArmR: [-22, 0, -58], foreArmR: [-14, 0, 0], handR: [70, 0, 0], upperArmL: [-22, 0, 58], foreArmL: [-14, 0, 0], thighL: [-50, 0, 8], shinL: [74, 0, 0], thighR: [10, 0, -8], shinR: [56, 0, 0], footR: [-56, 0, 0] }) },
    { t: 0.66, p: WD_IDLE },
  ],
};
DEFS.runWd = runCarry((s) => ({ ...ORB_ARM, upperArmR: [4 - s * 26, 0, -16], foreArmR: [-62, 0, 0], handR: [30, 0, 0], chest: [8, 7 * s, 0] }));

export const CLIPS: Record<string, Clip> = Object.fromEntries(Object.entries(DEFS).map(([k, d]) => [k, compileClip(k, d)]));

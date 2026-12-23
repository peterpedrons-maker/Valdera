import { compileClip, type Clip, type ClipDef, type PoseDef } from "./anim";

// =============================================================================
// Andar, correr e ficar parado: a passada é descrita por uma curva por junta (ângulo de coxa,
// canela e inclinação do pé ao longo do ciclo) e a altura do quadril sai da conta: em cada
// quadro, o pé de apoio encosta no chão. As curvas são suaves e periódicas (sem quebras entre
// poses-chave), o tronco torce contra o quadril e os braços pendulam contra as pernas.
// =============================================================================

const P = (...p: PoseDef[]): PoseDef => Object.assign({}, ...p);
const D = Math.PI / 180;

// curva periódica (Catmull-Rom) por pontos [fase 0..1, valor]
function curve(pts: [number, number][]) {
  const n = pts.length;
  return (t: number) => {
    t = ((t % 1) + 1) % 1;
    let i = n - 1;
    for (let k = 0; k < n; k++) if (pts[k][0] <= t) i = k;
    if (t < pts[0][0]) i = n - 1;
    const at = (k: number): [number, number] => {
      const w = Math.floor(k / n), q = pts[((k % n) + n) % n];
      return [q[0] + w, q[1]];
    };
    if (t < pts[0][0]) t += 1;
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    const u = (t - b[0]) / (c[0] - b[0]);
    const m1 = ((c[1] - a[1]) / (c[0] - a[0])) * (c[0] - b[0]), m2 = ((d[1] - b[1]) / (d[0] - b[0])) * (c[0] - b[0]);
    const u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * b[1] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * c[1] + (u3 - u2) * m2;
  };
}

interface Gait {
  dur: number;
  thigh: [number, number][]; // − leva pra frente
  shin: [number, number][]; // + dobra o joelho
  pitch: [number, number][]; // inclinação do pé no mundo (+ = ponta pra baixo)
  stance: number; // fração do ciclo em que o pé fica no chão
  fly: number; // altura extra no voo entre passadas (m)
  lean: number;
  yaw: number; // giro do quadril (o peito torce ao contrário)
  roll: number; // queda do quadril pro lado da perna livre
  wide: number; // abertura das pernas (graus)
}

const RUN: Gait = {
  dur: 0.56,
  thigh: [[0, -40], [0.08, -31], [0.18, -8], [0.29, 20], [0.37, 33], [0.47, 24], [0.6, -14], [0.74, -52], [0.88, -56]],
  shin: [[0, 20], [0.08, 41], [0.18, 38], [0.29, 21], [0.37, 26], [0.48, 78], [0.6, 114], [0.74, 96], [0.88, 42]],
  pitch: [[0, -9], [0.07, 0], [0.18, 4], [0.29, 36], [0.38, 74], [0.5, 112], [0.63, 98], [0.78, 34], [0.9, -8]],
  stance: 0.35,
  fly: 0.055,
  lean: 15,
  yaw: 12,
  roll: 6,
  wide: 3,
};
const WALK: Gait = {
  dur: 1.04,
  thigh: [[0, -25], [0.1, -20], [0.3, 1], [0.48, 19], [0.6, 12], [0.74, -16], [0.87, -29]],
  shin: [[0, 4], [0.11, 16], [0.3, 6], [0.46, 10], [0.6, 44], [0.73, 58], [0.88, 16]],
  pitch: [[0, -17], [0.09, 0], [0.3, 1], [0.45, 14], [0.59, 46], [0.73, 36], [0.88, -12]],
  stance: 0.58,
  fly: 0,
  lean: 2,
  yaw: 6,
  roll: 3,
  wide: 3,
};

// corpo de cada passada; `arms(s, p)`: s = quanto a perna esquerda está à frente (−1..1)
function gait(g: Gait, arms: (s: number, p: number) => PoseDef, n = 28): ClipDef {
  const th = curve(g.thigh), sh = curve(g.shin), pi = curve(g.pitch);
  const L1 = 0.36, L2 = 0.36, HIP = 0.79;
  const leg = (p: number) => {
    const a = th(p), b = Math.max(2, sh(p)), f = pi(p);
    // ponto mais baixo do pé (calcanhar, bola do pé ou ponta) em relação ao quadril
    const ay = -L1 * Math.cos(a * D) - L2 * Math.cos((a + b) * D);
    const low = Math.min(...[[-0.05, -0.065], [0.12, -0.06], [0.185, -0.045]].map(([z, y]) => y * Math.cos(f * D) - z * Math.sin(f * D)));
    return { a, b, f, y: ay + low };
  };
  const keys: ClipDef["keys"] = [];
  for (let i = 0; i <= n; i++) {
    const p = i / n;
    const l = leg(p), r = leg(p + 0.5);
    const half = (p % 0.5) / 0.5, air = g.fly > 0 ? Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (half * 0.5 - g.stance) / (0.5 - g.stance))))) : 0;
    const h = -HIP - Math.min(l.y, r.y) + air * g.fly;
    const s = (r.a - l.a) / (Math.max(...g.thigh.map((q) => q[1])) - Math.min(...g.thigh.map((q) => q[1])));
    const sup = Math.cos(2 * Math.PI * (p - g.stance * 0.45)); // +1 = apoiado na esquerda
    const toe = (f: number) => -Math.max(0, Math.min(34, (f - 18) * 0.8));
    const pose: PoseDef = {
      h,
      hips: [g.lean * 0.45, -g.yaw * s, -g.roll * sup],
      spine: [g.lean * 0.6, g.yaw * 0.7 * s, g.roll * 0.6 * sup],
      chest: [g.lean * 0.35, g.yaw * 1.85 * s, g.roll * 0.7 * sup],
      neck: [-g.lean * 0.3, -g.yaw * 0.5 * s, 0],
      head: [-g.lean * 0.75, -g.yaw * 0.8 * s, 0],
      thighL: [l.a - g.lean * 0.45, 0, g.wide + g.roll * sup],
      shinL: [l.b, 0, 0],
      footL: [l.f - l.a - l.b, 0, 0],
      toeL: [p < g.stance + 0.05 ? toe(l.f) : 0, 0, 0],
      thighR: [r.a - g.lean * 0.45, 0, -g.wide + g.roll * sup],
      shinR: [r.b, 0, 0],
      footR: [r.f - r.a - r.b, 0, 0],
      toeR: [(p + 0.5) % 1 < g.stance + 0.05 ? toe(r.f) : 0, 0, 0],
    };
    keys.push({ t: p * g.dur, p: P(pose, arms(s, p)), e: "lin" });
  }
  return { dur: g.dur, loop: true, keys };
}

// braços soltos: pendulam contra as pernas, cotovelo fecha na frente e abre atrás
const swing = (amp: number, elbow: number, elAmp: number, out: number) => (s: number): PoseDef => ({
  upperArmL: [6 + amp * s, -6, out], foreArmL: [-elbow + elAmp * s, 0, 0], handL: [0, 0, 4], clavicleL: [0, 12 * -s, -4 - 3 * Math.abs(s)],
  upperArmR: [6 - amp * s, 6, -out], foreArmR: [-elbow - elAmp * s, 0, 0], handR: [0, 0, -4], clavicleR: [0, 12 * -s, 4 + 3 * Math.abs(s)],
});
const mix = (a: PoseDef, b: PoseDef) => P(a, b);

// parado, em descanso: peso numa perna, ombros soltos
const REST: PoseDef = {
  h: -0.012, hips: [0, -7, -2.5], spine: [2, 3, 2], chest: [-1, 3, 1.5], neck: [2, 0, 0], head: [-1, 1, -1],
  clavicleL: [0, 0, -7], clavicleR: [0, 0, 7],
  upperArmL: [5, 0, 13], foreArmL: [-20, 0, 0], handL: [0, 0, 3], upperArmR: [2, 0, -12], foreArmR: [-23, 0, 0], handR: [0, 0, -3],
  thighL: [-11, 14, 9], shinL: [16, 0, 0], footL: [-5, 0, -3], thighR: [-1, -6, -2], shinR: [4, 0, 0], footR: [-3, 0, 4],
};
const REST2 = P(REST, { h: -0.018, hips: [0, 6, 2.5], spine: [2, -2, -2], chest: [-1, -3, -1.5], head: [0, -4, 1], thighL: [-2, 8, 2], shinL: [5, 0, 0], footL: [-3, 0, -4], thighR: [-10, -14, -8], shinR: [15, 0, 0], footR: [-5, 0, 3], upperArmL: [2, 0, 12], foreArmL: [-25, 0, 0], upperArmR: [6, 0, -13], foreArmR: [-18, 0, 0] });

// esquivas: Guerreiro rola por cima do ombro; Paladino desliza baixo atrás do escudo (ou salta
// pra trás com ele erguido)
const TUCK: PoseDef = {
  spine: [38, 0, 0], chest: [30, 0, 0], head: [26, 0, 0], neck: [14, 0, 0],
  upperArmR: [-62, 0, -18], foreArmR: [-96, 0, 0], upperArmL: [-62, 0, 18], foreArmL: [-96, 0, 0],
  thighL: [-112, 0, 8], shinL: [124, 0, 0], footL: [20, 0, 0], thighR: [-98, 0, -8], shinR: [132, 0, 0], footR: [20, 0, 0],
};
const DEFS: Record<string, ClipDef> = {
  jog: gait(RUN, swing(50, 84, 26, 15)),
  walk: gait(WALK, swing(24, 24, 10, 10)),
  // montante no ombro direito, esquerda no cabo (IK); a mira da lâmina é do Player.aimBlade
  jogGs: gait(RUN, (s) => ({ upperArmR: [-14 - 5 * s, 0, -15], foreArmR: [-108 + 4 * s, 0, 0], handR: [0, 0, 0], upperArmL: [-40, 0, 14], foreArmL: [-80, 0, 0], clavicleR: [0, 4, -4], chest: [5, 7 * s, 0] })),
  // espada baixa ao lado, escudo à frente do corpo
  jogSh: gait(RUN, (s) => mix(swing(30, 58, 12, 16)(s), { upperArmR: [22 - 20 * s, 0, -22], foreArmR: [-40 - 8 * s, 0, 0], handR: [34, 0, 0], upperArmL: [-24 + 8 * s, 8, 16], foreArmL: [-84, 0, 0] })),
  rest: { dur: 7, loop: true, keys: [
    { t: 0, p: REST },
    { t: 1.7, p: P(REST, { h: -0.017, head: [0, 14, -1], chest: [1, 5, 1.5] }) },
    { t: 3.4, p: REST2 },
    { t: 5.2, p: P(REST2, { h: -0.013, head: [1, -16, 1], chest: [-2, -5, -1.5] }) },
    { t: 7, p: REST },
  ] },
  // mãos na cintura, olha em volta
  restHips: { dur: 4.6, keys: [
    { t: 0, p: REST },
    { t: 0.7, p: P(REST, { hips: [0, 0, 0], chest: [-6, 0, 0], head: [-3, 0, 0], upperArmL: [22, 0, 44], foreArmL: [-96, -62, 0], handL: [0, 0, 24], upperArmR: [22, 0, -44], foreArmR: [-96, 62, 0], handR: [0, 0, -24], thighL: [-3, 6, 9], shinL: [4, 0, 0], thighR: [-3, -6, -9], shinR: [4, 0, 0] }) },
    { t: 1.6, p: P(REST, { hips: [0, 0, 0], chest: [-6, 8, 0], head: [-3, 34, 0], upperArmL: [22, 0, 44], foreArmL: [-96, -62, 0], handL: [0, 0, 24], upperArmR: [22, 0, -44], foreArmR: [-96, 62, 0], handR: [0, 0, -24], thighL: [-3, 6, 9], shinL: [4, 0, 0], thighR: [-3, -6, -9], shinR: [4, 0, 0] }) },
    { t: 2.9, p: P(REST, { hips: [0, 0, 0], chest: [-5, -8, 0], head: [-3, -34, 0], upperArmL: [22, 0, 44], foreArmL: [-96, -62, 0], handL: [0, 0, 24], upperArmR: [22, 0, -44], foreArmR: [-96, 62, 0], handR: [0, 0, -24], thighL: [-3, 6, 9], shinL: [4, 0, 0], thighR: [-3, -6, -9], shinR: [4, 0, 0] }) },
    { t: 3.7, p: P(REST, { chest: [-4, 0, 0], head: [-2, 0, 0], upperArmL: [20, 0, 36], foreArmL: [-80, -40, 0], upperArmR: [20, 0, -36], foreArmR: [-80, 40, 0] }) },
    { t: 4.6, p: REST },
  ] },
  // solta o ombro: gira o braço e estala o pescoço
  restRoll: { dur: 3.6, keys: [
    { t: 0, p: REST },
    { t: 0.6, p: P(REST, { clavicleR: [0, 0, -16], upperArmR: [-34, 0, -34], foreArmR: [-96, 0, 0], upperArmL: [-46, -30, 10], foreArmL: [-104, 0, 0], head: [2, -16, 6] }) },
    { t: 1.1, p: P(REST, { clavicleR: [0, -14, -12], upperArmR: [10, 0, -48], foreArmR: [-88, 0, 0], upperArmL: [-46, -30, 10], foreArmL: [-104, 0, 0], head: [4, -22, 8], chest: [-6, -8, 0] }) },
    { t: 1.6, p: P(REST, { clavicleR: [0, 10, 4], upperArmR: [-20, 0, -22], foreArmR: [-70, 0, 0], upperArmL: [-46, -30, 10], foreArmL: [-104, 0, 0], head: [2, -10, 4] }) },
    { t: 2.2, p: P(REST, { head: [4, 6, 20], neck: [2, 0, 8] }), e: "snap" },
    { t: 2.7, p: P(REST, { head: [4, -6, -18], neck: [2, 0, -8] }), e: "snap" },
    { t: 3.6, p: REST },
  ] },
  // freada: planta a perna da frente, corpo joga pra trás e volta
  halt: { dur: 0.46, keys: [
    { t: 0, p: { h: -0.09, hips: [-9, -10, 0], spine: [-7, 0, 0], chest: [-3, 0, 0], head: [10, 8, 0], upperArmR: [-28, 0, -24], foreArmR: [-46, 0, 0], upperArmL: [-38, 0, 26], foreArmL: [-40, 0, 0], thighL: [-38, 0, 5], shinL: [20, 0, 0], footL: [14, 0, 0], thighR: [16, 0, -5], shinR: [44, 0, 0], footR: [-24, 0, 0], toeR: [-24, 0, 0] } },
    { t: 0.17, p: P(REST, { h: -0.075, hips: [4, -12, 0], spine: [6, 2, 0], head: [-6, 4, 0], thighL: [-32, 4, 6], shinL: [38, 0, 0], footL: [-10, 0, 0], thighR: [4, -4, -4], shinR: [24, 0, 0], footR: [-30, 0, 0], upperArmL: [14, 0, 18], upperArmR: [12, 0, -18] }), e: "out" },
    { t: 0.46, p: REST },
  ] },
  rollShoulder: { dur: 0.56, keys: [
    { t: 0, p: { h: -0.16, hips: [26, 0, 0], spine: [18, -14, 0], chest: [14, -16, 0], head: [6, 0, 0], upperArmR: [-88, 0, -8], foreArmR: [-58, 0, 0], upperArmL: [-60, 0, 26], foreArmL: [-50, 0, 0], thighL: [-62, 0, 6], shinL: [78, 0, 0], thighR: [14, 0, -6], shinR: [34, 0, 0], footR: [-20, 0, 0] } },
    { t: 0.09, p: P(TUCK, { h: -0.4, hips: [88, 0, 14] }), e: "lin" },
    { t: 0.19, p: P(TUCK, { h: -0.5, hips: [178, 0, 20] }), e: "lin" },
    { t: 0.29, p: P(TUCK, { h: -0.46, hips: [270, 0, 12] }), e: "lin" },
    { t: 0.38, p: P(TUCK, { h: -0.36, hips: [338, 0, 2], spine: [24, 0, 0], chest: [16, 0, 0], head: [6, 0, 0], thighL: [-104, 0, 8], shinL: [104, 0, 0], footL: [0, 0, 0], thighR: [-58, 0, -8], shinR: [118, 0, 0], footR: [-40, 0, 0] }), e: "lin" },
    { t: 0.56, p: { h: -0.13, hips: [368, 0, 0], spine: [12, 0, 0], chest: [6, 0, 0], head: [-12, 0, 0], upperArmR: [-14, 0, -20], foreArmR: [-70, 0, 0], upperArmL: [-20, 0, 20], foreArmL: [-74, 0, 0], thighL: [-48, 0, 6], shinL: [48, 0, 0], footL: [-6, 0, 0], thighR: [12, 0, -6], shinR: [40, 0, 0], footR: [-44, 0, 0] }, e: "out" },
  ] },
  shieldRush: { dur: 0.5, keys: [
    { t: 0, p: { h: -0.12, hips: [12, 18, 0], spine: [8, 10, 0], chest: [4, 12, 0], head: [-10, -34, 0], upperArmL: [-40, 14, 22], foreArmL: [-70, 0, 0], upperArmR: [24, 0, -26], foreArmR: [-60, 0, 0], handR: [60, 0, 0], thighL: [-40, 0, 8], shinL: [52, 0, 0], thighR: [16, 0, -8], shinR: [40, 0, 0], footR: [-26, 0, 0] } },
    { t: 0.12, p: { h: -0.24, hips: [20, -26, 0], spine: [12, -10, 0], chest: [6, -14, 0], head: [-22, 44, 0], upperArmL: [-74, 18, 30], foreArmL: [-52, 0, 0], clavicleL: [0, -14, 6], upperArmR: [42, 0, -34], foreArmR: [-48, 0, 0], handR: [80, 0, 0], thighL: [-78, 10, 8], shinL: [74, 0, 0], footL: [-10, 0, 0], thighR: [38, 0, -8], shinR: [42, 0, 0], footR: [-22, 0, 0], toeR: [-30, 0, 0] }, e: "snap" },
    { t: 0.32, p: { h: -0.21, hips: [16, -22, 0], spine: [10, -8, 0], chest: [6, -12, 0], head: [-18, 38, 0], upperArmL: [-70, 18, 28], foreArmL: [-58, 0, 0], upperArmR: [34, 0, -30], foreArmR: [-52, 0, 0], handR: [76, 0, 0], thighL: [-68, 10, 8], shinL: [70, 0, 0], footL: [-8, 0, 0], thighR: [32, 0, -8], shinR: [48, 0, 0], footR: [-28, 0, 0], toeR: [-26, 0, 0] } },
    { t: 0.5, p: { h: -0.1, hips: [4, -16, 0], spine: [6, 4, 0], chest: [4, 6, 0], head: [-6, 8, 0], upperArmR: [-10, 0, -16], foreArmR: [-68, 0, 0], handR: [40, 0, 0], upperArmL: [-26, 0, 16], foreArmL: [-84, 0, 0], thighL: [-30, 0, 6], shinL: [36, 0, 0], footL: [-6, 0, 0], thighR: [12, 0, -6], shinR: [28, 0, 0], footR: [-36, 0, 0] } },
  ] },
  shieldHop: { dur: 0.46, keys: [
    { t: 0, p: { h: -0.2, hips: [16, -14, 0], spine: [12, 0, 0], chest: [6, 0, 0], head: [-18, 14, 0], upperArmL: [-60, 14, 18], foreArmL: [-76, 0, 0], upperArmR: [10, 0, -22], foreArmR: [-60, 0, 0], handR: [60, 0, 0], thighL: [-62, 0, 6], shinL: [84, 0, 0], footL: [-20, 0, 0], thighR: [-30, 0, -6], shinR: [70, 0, 0], footR: [-36, 0, 0] } },
    { t: 0.16, p: { h: 0.08, hips: [14, -18, 0], spine: [8, 0, 0], chest: [4, 0, 0], head: [-16, 18, 0], upperArmL: [-74, 16, 14], foreArmL: [-72, 0, 0], upperArmR: [26, 0, -34], foreArmR: [-50, 0, 0], handR: [60, 0, 0], thighL: [-46, 0, 8], shinL: [38, 0, 0], footL: [22, 0, 0], thighR: [-8, 0, -8], shinR: [58, 0, 0], footR: [18, 0, 0] }, e: "out" },
    { t: 0.3, p: { h: -0.18, hips: [12, -18, 0], spine: [12, 2, 0], chest: [6, 4, 0], head: [-16, 14, 0], upperArmL: [-60, 12, 16], foreArmL: [-78, 0, 0], upperArmR: [4, 0, -24], foreArmR: [-66, 0, 0], handR: [44, 0, 0], thighL: [-58, 0, 8], shinL: [62, 0, 0], footL: [-10, 0, 0], thighR: [4, 0, -8], shinR: [66, 0, 0], footR: [-56, 0, 0] }, e: "in" },
    { t: 0.46, p: { h: -0.09, hips: [2, -17, 0], spine: [6, 4, 0], chest: [4, 8, 0], head: [-6, 6, 0], upperArmR: [-20, 0, -13], foreArmR: [-70, 0, 0], handR: [32, 0, 0], upperArmL: [-26, 0, 14], foreArmL: [-85, 0, 0], thighL: [-26, 0, 6], shinL: [30, 0, 0], footL: [-4, 0, 0], thighR: [13, 0, -6], shinR: [26, 0, 0], footR: [-39, 0, 0] } },
  ] },
  // guardar a arma (só braços e peito, por cima da passada): nas costas ou na cintura
  stowBack: { dur: 0.62, keys: [
    { t: 0, p: { upperArmR: [-60, 0, -14], foreArmR: [-80, 0, 0], upperArmL: [-20, 0, 12], foreArmL: [-50, 0, 0] } },
    { t: 0.24, p: { chest: [4, -10, 0], clavicleR: [0, 0, -14], upperArmR: [-152, 10, -20], foreArmR: [-112, 0, 0], handR: [0, 0, 0], upperArmL: [0, 0, 14], foreArmL: [-30, 0, 0], head: [6, 10, 0] }, e: "out" },
    { t: 0.36, p: { chest: [2, -12, 0], clavicleR: [0, 0, -14], upperArmR: [-160, 10, -18], foreArmR: [-126, 0, 0], handR: [0, 0, 0], upperArmL: [0, 0, 14], foreArmL: [-30, 0, 0], head: [6, 10, 0] } },
    { t: 0.62, p: REST },
  ] },
  stowHip: { dur: 0.6, keys: [
    { t: 0, p: { upperArmR: [-40, 20, -10], foreArmR: [-80, 0, 0], upperArmL: [-10, 0, 12], foreArmL: [-60, 0, 0] } },
    { t: 0.24, p: { chest: [6, 18, 0], upperArmR: [-46, 62, -14], foreArmR: [-72, 0, 0], handR: [40, 0, 0], upperArmL: [10, 0, 12], foreArmL: [-40, 0, 0], head: [12, 14, 0] }, e: "out" },
    { t: 0.36, p: { chest: [8, 20, 0], upperArmR: [-34, 62, -12], foreArmR: [-66, 0, 0], handR: [50, 0, 0], upperArmL: [10, 0, 12], foreArmL: [-36, 0, 0], head: [14, 14, 0] } },
    { t: 0.6, p: REST },
  ] },
};
export const GAIT: Record<string, Clip> = Object.fromEntries(Object.entries(DEFS).map(([k, d]) => [k, compileClip(k, d)]));

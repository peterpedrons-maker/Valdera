import { box, carve, cone, ell, paint, ring, type Prim } from "../sculpt";
import { DK, E, IV, PI, abs, both, chain, cos, dado, entre, max, mistura, sin, type Act, type Bone, type Def, type Pose, type V3 } from "./base";
import { andaPatas, anatPatas } from "./gestosPatas";
import { base, legs, lunge } from "./insetos";

// Corpos do Moinho Submerso: o que a água trouxe e o que a farinha não deixou morrer. O bagre e a pedra têm cada um o seu
// chefe, feito com o mesmo molde e dez vezes mais história em cima.
const F = "#ece4d2", FD = "#c8bda4", M = "#6a4e36", MT = "#94704c", FE = "#565a64", PD = "#a09a90", PL = "#c8c2b6", PS = "#6e6a64";
const R = (n: number, f: (a: number, i: number) => Prim | Prim[]): Prim[] => Array.from({ length: n }, (_, i) => f((i / n) * 2 * PI, i)).flat();

// ================================================================= bagre que anda na nadadeira
interface BagreO { c: string; d: string; l: string; eye: string; gordo?: number; scale: number; big?: boolean; acts?: Record<string, Act>; em?: Partial<Record<number, Prim[]>>; voxel?: number }
function bagre(o: BagreO): Def {
  const g = o.gordo ?? 1, W = 0.25 * g, H = 0.22 * g, y = 0.1 + H, L = 0.46, hz = L * 0.72, pl = [o.c, o.d, o.l];
  const bones: Bone[] = [
    // tronco: lombo alto, barriga clara, manchas, e a nadadeira das costas com o ferrão
    { at: [0, y, 0], parent: -1, prims: [ell([0, y, 0.02], [W, H, L], o.c, 0.07), ell([0, y + H * 0.35, -0.12], [W * 0.72, H * 0.8, L * 0.8], o.c, 0.07), paint(ell([0, y - H * 0.95, 0.04], [W * 1.05, H * 0.95, L * 1.05], o.l)), ...R(14, (_a, i) => paint(ell([sin(i * 2.4) * W * 0.9, y + H * (0.35 + (i % 4) * 0.16), L * 0.8 - i * L * 0.12], [0.035 + (i % 3) * 0.018, 0.03, 0.045], o.d))),
      cone([0, y + H * 1.0, 0.1], [0, y + H * 1.0 + 0.2, -0.02], 0.024, 0.006, IV, 0.006), ...[0, 1, 2, 3].map((i) => cone([0, y + H * 0.98, 0.06 - i * 0.05], [0, y + H + 0.16 - i * 0.028, -0.07 - i * 0.055], 0.02, 0.012, o.d, 0.016, { sz: 1.6 } as Partial<Prim>)), ell([0, y + H * 0.86, -L * 0.72], [0.02, 0.055, 0.09], o.d, 0.012),
      ...(o.em?.[0] ?? [])] },
    // cabeça chata e larga, boca de orelha a orelha
    { at: [0, y + 0.02, hz], parent: 0, prims: [ell([0, y + 0.01, hz + 0.14], [W * 1.12, H * 0.72, 0.27], o.c, 0.06), ell([0, y - H * 0.05, hz + 0.32], [W * 0.98, H * 0.4, 0.13], o.c, 0.04), paint(ell([0, y - H * 0.75, hz + 0.2], [W * 1.2, H * 0.62, 0.36], o.l)),
      carve(ell([0, y - H * 0.16, hz + 0.44], [W * 0.86, H * 0.13, 0.16], DK), 0.008), ...chain(Array.from({ length: 9 }, (_, i): V3 => { const a = ((i / 8) - 0.5) * 2.5; return [sin(a) * W * 0.98, y - H * 0.02, hz + 0.27 + cos(a) * 0.18]; }), 0.026 * g, 0.026 * g, mistura(o.c, o.l, 0.35), 0.01),
      ...both((s) => [ell([W * 0.72 * s, y + H * 0.56, hz + 0.2], [0.058, 0.05, 0.058], o.c, 0.02), ell([W * 0.76 * s, y + H * 0.62, hz + 0.225], [0.042, 0.042, 0.04], DK, 0.003), ell([W * 0.78 * s, y + H * 0.64, hz + 0.24], [0.034, 0.036, 0.034], o.eye, 0.002), ell([W * 0.795 * s, y + H * 0.66, hz + 0.266], [0.015, 0.02, 0.012], DK, 0), ell([W * 0.2 * s, y + H * 0.42, hz + 0.4], [0.014, 0.01, 0.014], DK, 0.002),
        // bigode curto do queixo
        ...chain([[W * 0.34 * s, y - H * 0.45, hz + 0.34], [W * 0.42 * s, y - H * 0.8, hz + 0.44], [W * 0.62 * s, y - H * 0.98, hz + 0.5]], 0.018, 0.005, o.d, 0.008)]), ...(o.em?.[1] ?? [])] },
    { at: [0, y - H * 0.2, hz + 0.06], parent: 1, prims: [ell([0, y - H * 0.42, hz + 0.26], [W * 0.86, H * 0.24, 0.2], o.l, 0.03), ...chain(Array.from({ length: 7 }, (_, i): V3 => { const a = ((i / 6) - 0.5) * 2.2; return [sin(a) * W * 0.84, y - H * 0.3, hz + 0.27 + cos(a) * 0.17]; }), 0.022 * g, 0.022 * g, mistura(o.l, o.c, 0.4), 0.01), ...(o.em?.[2] ?? [])] },
  ];
  // nadadeira do peito: ferrão na frente e leque atrás; é a perna dele
  for (const s of [1, -1]) {
    const a: V3 = [W * 0.86 * s, y - H * 0.3, hz - 0.1];
    bones.push({ at: a, parent: 0, prims: [ell(a, [0.07, 0.06, 0.08], o.c, 0.03), cone(a, [a[0] + 0.24 * s, 0.03, a[2] + 0.12], 0.036, 0.012, IV, 0.012), ...[0, 1, 2, 3].map((i) => cone([a[0] + 0.02 * s, a[1], a[2] - 0.02 - i * 0.02], [a[0] + (0.26 - i * 0.03) * s, 0.035, a[2] + 0.04 - i * 0.075], 0.032, 0.02, i % 2 ? o.c : o.d, 0.022))] });
  }
  // cauda em três gomos e o leque
  const T = 0.62, t0: V3 = [0, y + 0.02, -L * 0.72];
  for (let i = 0; i < 3; i++) {
    const a: V3 = [0, t0[1] - i * 0.012, t0[2] - (i * T) / 3], b: V3 = [0, t0[1] - (i + 1) * 0.012, t0[2] - ((i + 1) * T) / 3];
    bones.push({ at: a, parent: i ? 4 + i : 0, prims: [cone(a, b, W * (0.66 - i * 0.17), W * (0.49 - i * 0.16), i === 1 ? mistura(o.c, o.d, 0.35) : o.c, 0.04), ...(i === 2 ? [-1, -0.4, 0.3, 1].map((q) => cone([0, b[1] + q * 0.03, b[2] + 0.02], [0, b[1] + q * 0.19, b[2] - 0.2 + abs(q) * 0.02], 0.026, 0.02, abs(q) > 0.5 ? o.d : o.c, 0.02)) : [])] });
  }
  // os dois bigodes compridos
  for (const s of [1, -1]) { const a: V3 = [W * 0.86 * s, y + H * 0.02, hz + 0.34], k = o.big ? 1.35 : 1; bones.push({ at: a, parent: 1, prims: [...chain([a, [a[0] + 0.14 * s * k, y + 0.05 * k, a[2] + 0.16 * k], [a[0] + 0.28 * s * k, y - 0.02, a[2] + 0.26 * k], [a[0] + 0.4 * s * k, y - H * 0.5, a[2] + 0.3 * k]], 0.022 * (o.big ? 1.5 : 1), 0.007, o.d, 0.01), ...(o.big ? [ell([a[0] + 0.4 * s * k, y - H * 0.5, a[2] + 0.3 * k], [0.022, 0.022, 0.022], "#b8f4ff", 0.002)] : [])] }); }
  return base({
    bones, top: y + H + 0.2, scale: o.scale, voxel: o.voxel ?? 0.0145, k: 0.028, pele: pl, dorso: 0.25, acts: o.acts, blend: 0.06,
    anim: (p) => {
      const { t, phase, run, st, k, B } = p, dead = st === "dead", w = st === "windup" ? k : 0, h = st === "strike" ? sin(k * PI) : 0, q = phase * 1.4;
      E(B[0], 0, sin(q) * 0.2 * run, sin(q) * 0.07 * run), E(B[1], -0.3 * w + 0.15 * h, -sin(q) * 0.22 * run + sin(t * 0.8) * 0.08), E(B[2], 0.12 + sin(t * 2.4) * 0.06 + 0.55 * w - 0.3 * h);
      for (const [i, s] of [[3, 1], [4, -1]]) E(B[i], 0, -s * sin(q + (s > 0 ? 0 : PI)) * 0.55 * run, s * (max(0, cos(q + (s > 0 ? 0 : PI))) * 0.4 * run + 0.1 * sin(t * 1.7)) - s * (dead ? 0.5 * k : 0));
      for (let i = 0; i < 3; i++) E(B[5 + i], 0, sin(q - 0.9 - i * 0.8 + t * 1.1) * (0.12 + run * 0.32) + 0.35 * w - 0.55 * h);
      for (const [i, s] of [[8, 1], [9, -1]]) E(B[i], sin(t * 1.5 + s) * 0.14 - 0.5 * w, s * (sin(t * 1.1) * 0.16 + 0.4 * w), s * sin(t * 1.9 + s) * 0.1);
      lunge(p, 0.35);
      if (dead) p.root.rotation.z = 1.5 * k;
      p.root.position.y += abs(sin(q)) * 0.03 * run;
    },
  });
}

// ================================================================= pitu: lagostim de braço comprido
function pitu(): Def {
  const c = "#3f5a68", d = "#22333e", l = "#c88a54", b: Bone[] = [
    { at: [0, 0.32, 0], parent: -1, prims: [ell([0, 0.34, 0.04], [0.17, 0.16, 0.36], c, 0.04), paint(ell([0, 0.17, 0.02], [0.2, 0.09, 0.42], l)), cone([0, 0.44, 0.3], [0, 0.52, 0.62], 0.05, 0.004, c, 0.014), ...[0, 1, 2, 3, 4].map((i) => cone([0, 0.475 + i * 0.012, 0.34 + i * 0.05], [0, 0.53 + i * 0.01, 0.37 + i * 0.05], 0.013, 0.002, l, 0.003)), carve(ell([0, 0.44, -0.1], [0.24, 0.12, 0.008], c), 0.012), ...R(13, (_a, i) => paint(ell([sin(i * 2.4) * 0.15, 0.46 - (i % 3) * 0.05, 0.26 - i * 0.045], [0.022, 0.02, 0.026], i % 2 ? d : "#6a8894"))),
      ...both((s) => [cone([0.07 * s, 0.4, 0.34], [0.11 * s, 0.46, 0.41], 0.024, 0.02, d, 0.006), ell([0.115 * s, 0.475, 0.42], [0.036, 0.036, 0.034], DK, 0.002), ell([0.118 * s, 0.48, 0.436], [0.025, 0.026, 0.022], "#ffb84a", 0.001),
        ...chain([[0.05 * s, 0.38, 0.38], [0.16 * s, 0.56, 0.6], [0.34 * s, 0.6, 0.52], [0.52 * s, 0.5, 0.2]], 0.014, 0.003, l, 0.004), ...chain([[0.03 * s, 0.36, 0.38], [0.07 * s, 0.4, 0.62], [0.12 * s, 0.34, 0.82]], 0.011, 0.003, l, 0.004), cone([0.04 * s, 0.27, 0.34], [0.05 * s, 0.16, 0.38], 0.03, 0.01, l, 0.008)])] },
  ];
  for (const s of [1, -1]) {
    const a: V3 = [0.13 * s, 0.3, 0.26], e: V3 = [0.36 * s, 0.42, 0.44], h: V3 = [0.28 * s, 0.36, 0.78], k = s > 0 ? 1.15 : 0.92, p = b.length;
    b.push({ at: a, parent: 0, prims: [cone(a, e, 0.045, 0.05, c, 0.012), ell(e, [0.056, 0.056, 0.056], l, 0.008)] });
    b.push({ at: e, parent: p, prims: [cone(e, h, 0.046, 0.062 * k, c, 0.012), ...[0.3, 0.55, 0.8].map((t) => { const q = entre(e, h, t); return cone([q[0], q[1] + 0.045, q[2]], [q[0] + 0.02 * s, q[1] + 0.085, q[2] + 0.01], 0.014, 0.002, l, 0.004); }), ell([h[0], h[1], h[2] + 0.05], [0.075 * k, 0.062 * k, 0.1 * k], c, 0.015), ...chain([[h[0] + 0.035 * s, h[1], h[2] + 0.12], [h[0] + 0.05 * s, h[1] + 0.01, h[2] + 0.28 * k], [h[0] - 0.005 * s, h[1], h[2] + 0.4 * k]], 0.035 * k, 0.008, d, 0.006), ...chain([[h[0] - 0.035 * s, h[1], h[2] + 0.12], [h[0] - 0.06 * s, h[1], h[2] + 0.26 * k], [h[0] - 0.03 * s, h[1], h[2] + 0.38 * k]], 0.03 * k, 0.007, l, 0.006), ...[0, 1, 2].map((i) => cone([h[0] + 0.02 * s, h[1], h[2] + (0.18 + i * 0.06) * k], [h[0] - 0.015 * s, h[1], h[2] + (0.185 + i * 0.06) * k], 0.014, 0.003, IV, 0.002))] });
  }
  // o rabo: anéis que se dobram pra baixo do corpo, e o leque
  let at: V3 = [0, 0.33, -0.28];
  for (let i = 0; i < 4; i++) { const n: V3 = [0, at[1] - 0.012 - i * 0.012, at[2] - 0.14], r = 0.15 - i * 0.022; b.push({ at, parent: i ? b.length - 1 : 0, prims: [ell([0, at[1], at[2] - 0.05], [r, r * 0.86, 0.095], i % 2 ? d : c, 0.006), paint(ell([0, at[1] - r, at[2] - 0.05], [r, r * 0.5, 0.12], l)), ...both((s) => [cone([r * 0.9 * s, at[1] - 0.03, at[2] - 0.05], [r * 1.15 * s, at[1] - 0.13, at[2] - 0.08], 0.03, 0.006, c, 0.008)]), ...(i === 3 ? [-1.1, -0.55, 0, 0.55, 1.1].map((q) => cone([sin(q) * 0.04, n[1] + 0.03, n[2] + 0.02], [sin(q) * 0.21, n[1] - 0.02, n[2] - cos(q) * 0.21], 0.032, 0.05, abs(q) > 0.3 ? c : l, 0.008, { sz: 1 } as Partial<Prim>)) : [])] }); at = n; }
  const patas = legs(b, 6, { y: 0.27, z: 0.02, rx: 0.13, rz: 0.2, reach: 0.3, knee: 0.36, r: 0.03, c, d: l, span: 0.8 });
  return base({ bones: b, top: 0.72, scale: 1.45, voxel: 0.0135, pele: [c, d, "#6a8894"], dorso: 0.2, tex: (h) => (h === c || h === d ? 14 : 0), stride: 0.46, anat: anatPatas(patas), anim: (p) => {
    const { t, B } = p, r = andaPatas(p, patas, { stride: 0.46, costas: 0.2, ergue: 0, pulo: 0.42 }), { w, h, rec, dor, mov, morto } = r, F = t + r.id, um = r.g % 2 ? 1 : 0;
    // braço comprido: arma recolhido atrás da cabeça e estica os dois segmentos de uma vez
    for (const [i, s] of [[1, 1], [3, -1]] as const) { const q = um && s !== r.l ? 0.35 : 1; E(B[i], (-0.75 * w + (p.st === "strike" ? -0.75 * (1 - h) + 0.3 * h : 0) + 0.2 * rec) * q + 0.06 * sin(F * 1.6 + i) - 0.4 * dor + 0.3 * morto, s * ((0.6 * w - 0.45 * h) * q + 0.09 * sin(F * 1.1 + i) + 0.4 * morto)), E(B[i + 1], (-0.6 * w + 0.35 * h) * q, s * (-0.8 * w * q + 0.6 * h * q + 0.1 * sin(F * 2.2 + i))); }
    // o rabo dá o tranco: enrola embaixo e solta
    for (let i = 0; i < 4; i++) E(B[5 + i], 0.1 + 0.05 * sin(F * 2 - i * 0.5) + 0.34 * w * (i ? 1 : 0.5) - 0.2 * h + 0.5 * dor + 0.6 * morto * (i ? 1 : 0.4), 0.1 * sin(p.phase - i * 0.6) * mov - 0.12 * r.vira);
  } });
}

// ================================================================= pedra
// disco de pedra em pé (eixo x), com os sulcos picados numa face e a cinta de ferro
const CH = { fac: 28, reto: true } as Partial<Prim>;
const disco = (x: number, y: number, r: number, w: number, s: number, seed: number, ferro = true): Prim[] => {
  const rnd = dado(seed);
  return [cone([x - w, y, 0], [x + w, y, 0], r, r, PD, 0.006, CH), cone([x + (w - 0.03) * s, y, 0], [x + (w + 0.014) * s, y, 0], r * 0.93, r * 0.93, PL, 0.003, CH),
    // gomos de três sulcos
    ...R(8, (a) => [0, 1, 2].map((j) => { const b = a + j * 0.14, r0 = r * (0.26 + j * 0.17), r1 = r * 0.9; return carve(cone([x + (w + 0.014) * s, y + cos(b) * r0, sin(b) * r0], [x + (w + 0.014) * s, y + cos(a + j * 0.2) * r1, sin(a + j * 0.2) * r1], 0.016, 0.02, PS), 0.004); })),
    ...R(9, () => { const a = rnd() * 6.28, q = 0.03 + rnd() * 0.04; return carve(ell([x + (rnd() - 0.5) * w * 1.6, y + cos(a) * (r + 0.01), sin(a) * (r + 0.01)], [q, q * 0.8, q], PS), 0.01); }),
    ...(ferro ? R(18, (a) => { const b = a + PI / 9, q = r + 0.006; return cone([x - s * w * 0.35, y + cos(a) * q, sin(a) * q], [x - s * w * 0.35, y + cos(b) * q, sin(b) * q], 0.028, 0.028, FE, 0.004); }) : [])];
};
const rebolo = (): Def => {
  const y = 0.46;
  return base({
    bones: [
      { at: [0, 0, 0], parent: -1, prims: [ell([0, y, 0], [0.04, 0.04, 0.04], FE)] },
      { at: [0, y, 0], parent: 0, prims: [...disco(0, y, 0.44, 0.09, 1, 5, false), ...disco(0, y, 0.44, 0.085, -1, 6, false), ...both((s) => [ell([0.1 * s, y, 0], [0.05, 0.1, 0.1], DK, 0.004), ell([0.135 * s, y, 0], [0.03, 0.062, 0.062], "#ffc45a", 0.002), ell([0.16 * s, y, 0], [0.016, 0.034, 0.022], DK, 0)]), ...R(10, (a, i) => paint(ell([0.0, y + cos(a) * 0.44, sin(a) * 0.44], [0.05, 0.05, 0.04 + (i % 3) * 0.02], i % 2 ? "#8a5a3a" : FD)))] },
      // o cavalete que arrebentou: dois braços de pau com o eixo de ferro
      ...[1, -1].map((s): Bone => ({ at: [0.17 * s, y, 0], parent: 0, prims: [cone([0.13 * s, y, 0], [0.24 * s, y, 0], 0.05, 0.05, FE, 0.004), box([0.24 * s, y - 0.02, -0.16], [0.032, 0.045, 0.24], M, 0.012, [0.35 * 1, 0, 0]), cone([0.24 * s, y + 0.08, -0.38], [0.25 * s, y + 0.16, -0.52], 0.045, 0.01, MT, 0.01), cone([0.24 * s, y + 0.06, -0.38], [0.23 * s, y + 0.06, -0.5], 0.03, 0.006, MT, 0.01), ...(s > 0 ? [cone([0.24, y, 0.02], [0.36, y, 0.02], 0.02, 0.02, FE, 0.003), cone([0.36, y, 0.02], [0.36, y - 0.18, 0.06], 0.02, 0.02, FE, 0.004), cone([0.34, y - 0.18, 0.06], [0.46, y - 0.18, 0.06], 0.03, 0.032, MT, 0.003)] : [])] })),
    ],
    top: 0.95, scale: 1.6, voxel: 0.0145, k: 0.004, blend: 0.004, stride: 1, tex: (h) => (h === PD || h === PL || h === PS ? 9 : 0),
    anim: ({ t, phase, run, st, k, B, root }) => {
      const dead = st === "dead", w = st === "windup" ? k : 0;
      root.position.set(sin(t * 44) * 0.012 * w, abs(sin(phase * 3)) * 0.02 * run, -0.2 * w + (st === "strike" ? 0.3 * sin(k * PI) : 0)), root.rotation.set(0, 0, dead ? 1.45 * k : sin(t * 1.3) * 0.03);
      if (dead) root.position.y = -0.2 * k;
      E(B[1], st === "charge" ? (phase * 4) % (PI * 2) : run > 0.05 ? (phase * 1.6) % (PI * 2) : w ? -w * 2.4 + t * 9 * w : sin(t * 0.9) * 0.2);
      for (const i of [2, 3]) E(B[i], sin(t * 2 + i) * 0.06 - 0.4 * w - run * 0.12);
    },
  });
};

// ================================================================= a massa que levanta a tampa sozinha
const massa = (): Def => {
  const B1 = "#9a5a3a", B2 = "#6e3e2a", B3 = "#c88a62";
  return base({
    bones: [
      // o pote, com a data do ano da cheia
      { at: [0, 0.05, 0], parent: -1, prims: [cone([0, 0.04, 0], [0, 0.26, 0], 0.2, 0.34, B1, 0.02), cone([0, 0.26, 0], [0, 0.46, 0], 0.34, 0.27, B1, 0.02), ring([0, 0.47, 0], 0.27, 0.035, B3, 0.006), ring([0, 0.3, 0], 0.33, 0.014, B2, 0.003), paint(box([0, 0.27, 0.33], [0.13, 0.05, 0.05], F, 0.002)), ...[-0.075, -0.025, 0.03, 0.08].map((x) => paint(box([x, 0.27, 0.34], [0.013, 0.03, 0.05], "#3a2a24", 0))), ...both((s) => [...chain([[0.3 * s, 0.4, 0], [0.43 * s, 0.4, 0], [0.42 * s, 0.26, 0], [0.33 * s, 0.24, 0]], 0.03, 0.03, B2, 0.008)]), carve(cone([0.18, 0.46, 0.22], [0.06, 0.3, 0.31], 0.012, 0.006, B1), 0.004)] },
      // a massa: cara afundada, bolha estourada, escorrendo pela borda
      { at: [0, 0.46, 0], parent: 0, prims: [ell([0, 0.52, 0], [0.26, 0.13, 0.26], F, 0.05), ell([0, 0.72, -0.01], [0.25, 0.22, 0.24], F, 0.07), ell([0.09, 0.9, -0.04], [0.15, 0.1, 0.14], F, 0.06), ...R(9, (a, i) => cone([sin(a) * 0.23, 0.56, cos(a) * 0.23], [sin(a) * (0.33 + (i % 2) * 0.02), 0.36 - (i % 3) * 0.07, cos(a) * (0.33 + (i % 2) * 0.02)], 0.055, 0.035 + (i % 3) * 0.008, i % 3 ? F : FD, 0.04)),
        ...[[-0.17, 0.82, 0.12, 0.06], [0.19, 0.7, 0.13, 0.05], [-0.1, 0.66, 0.21, 0.035], [0.05, 0.98, 0.04, 0.045], [-0.2, 0.62, -0.05, 0.055]].flatMap(([x, y, z, r]) => [ell([x, y, z], [r, r, r], "#f8f2e4", 0.015)]), carve(ell([0.2, 0.8, 0.12], [0.035, 0.035, 0.035], FD), 0.008),
        ...both((s) => [carve(ell([0.095 * s, 0.76, 0.24], [0.058, 0.068, 0.055], "#6a5642"), 0.014), ell([0.095 * s, 0.75, 0.215], [0.022, 0.026, 0.016], "#ffcf7a", 0.001)]), carve(ell([0, 0.62, 0.25], [0.085, 0.04, 0.06], "#5a4636"), 0.014), cone([-0.05, 0.66, 0.25], [-0.055, 0.57, 0.265], 0.014, 0.018, F, 0.008), cone([0.035, 0.66, 0.255], [0.04, 0.58, 0.27], 0.012, 0.015, F, 0.008)] },
      // a tampa vai de chapéu, com a colher de pau atravessada
      { at: [0.09, 0.96, -0.04], parent: 1, prims: [ell([0.1, 1.0, -0.05], [0.24, 0.035, 0.24], M, 0.006), ell([0.1, 1.03, -0.05], [0.2, 0.03, 0.2], MT, 0.008), cone([0.1, 1.04, -0.05], [0.1, 1.11, -0.05], 0.028, 0.045, M, 0.006), ...[-0.1, 0, 0.1].map((x) => paint(box([0.1 + x, 1.05, -0.05], [0.006, 0.05, 0.3], "#4a3424", 0)))] },
      ...[1, -1].map((s): Bone => ({ at: [0.23 * s, 0.64, 0.04], parent: 1, prims: [...chain([[0.2 * s, 0.66, 0.04], [0.4 * s, 0.6, 0.14], [0.48 * s, 0.44, 0.28]], 0.075, 0.06, F, 0.04), ...[-1, 0, 1].map((i) => cone([0.48 * s + i * 0.04, 0.44, 0.29], [0.5 * s + i * 0.055, 0.31 - (i ? 0 : 0.04), 0.34], 0.028, 0.013, FD, 0.014)), ...(s > 0 ? [cone([0.46, 0.34, 0.24], [0.5, 0.86, 0.42], 0.02, 0.022, MT, 0.004), ell([0.515, 0.93, 0.445], [0.06, 0.085, 0.03], MT, 0.01)] : [])] })),
    ],
    top: 1.12, scale: 1.2, voxel: 0.0142, k: 0.02,
    anim: ({ t, phase, run, st, k, B, root }) => {
      const dead = st === "dead", w = st === "windup" ? k : 0, h = st === "strike" ? sin(k * PI) : 0, j = abs(sin(phase * 1.2)), hit = st === "hit" ? 1 - k : 0;
      root.position.set(0, j * 0.14 * run - (dead ? 0.08 * k : 0), h * 0.35 - w * 0.1), root.rotation.set(dead ? 0 : -0.18 * w + 0.3 * h, 0, sin(phase * 1.2) * 0.13 * run + (dead ? 1.2 * k : 0));
      const q = sin(t * 2.1) * 0.03 + 0.2 * w - 0.16 * h - 0.12 * hit + (dead ? -0.55 * k : 0);
      B[1].scale.set(1 - q * 0.6, 1 + q, 1 - q * 0.6), E(B[1], -0.1 * w + 0.35 * h, 0, sin(t * 1.4) * 0.05);
      E(B[2], -0.25 * w + 0.12 * sin(t * 2.1), 0, -0.12 + sin(t * 1.7) * 0.05 + h * 0.3), E(B[3], -1.7 * w + 0.6 * h + sin(t * 1.8) * 0.08, 0, 0.5 * w), E(B[4], -1.4 * w + 0.6 * h + sin(t * 1.8 + 1) * 0.08, 0, -0.5 * w);
    },
  });
};

// ================================================================= O Casal: duas mós, o eixo entre elas e a moega em cima
function casal(): Def {
  const y = 0.92, X = 0.34, Rr = 0.88, W = 0.14, eixo: V3 = [0, y, 0];
  const dente = (c: V3, r: number): Prim[] => [cone([c[0] - 0.05, c[1], c[2]], [c[0] + 0.05, c[1], c[2]], r, r, M, 0.006, CH), ...R(10, (a) => box([c[0], c[1] + cos(a) * (r + 0.03), c[2] + sin(a) * (r + 0.03)], [0.045, 0.045, 0.034], MT, 0.008, [a, 0, 0], 0.003)), cone([c[0] - 0.075, c[1], c[2]], [c[0] + 0.075, c[1], c[2]], r * 0.36, r * 0.36, FE, 0.004, CH), ...R(4, (a) => ell([c[0] + 0.05, c[1] + cos(a + 0.4) * r * 0.64, c[2] + sin(a + 0.4) * r * 0.64], [0.02, 0.022, 0.022], FE, 0.002))];
  const bones: Bone[] = [
    // o miolo: eixo de ferro, e entre as pedras a papa de tudo que ela puxou
    { at: eixo, parent: -1, prims: [cone([-0.62, y, 0], [0.62, y, 0], 0.085, 0.085, FE, 0.004), ...both((s) => [cone([0.56 * s, y, 0], [0.68 * s, y, 0], 0.13, 0.12, FE, 0.006, CH), box([0.52 * s, y, 0], [0.02, 0.3, 0.055], FE, 0.006), box([0.52 * s, y, 0], [0.02, 0.055, 0.3], FE, 0.006)]),
      ell([0, y + 0.02, 0], [0.17, 0.46, 0.46], FD, 0.05), ell([0, y + 0.36, 0.06], [0.15, 0.3, 0.3], F, 0.05), ...R(16, (a, i) => { const r = 0.42 + (i % 3) * 0.08; return i % 4 === 1 ? cone([0.03 - (i % 2) * 0.06, y + cos(a) * 0.3, sin(a) * 0.3], [0.05 - (i % 3) * 0.05, y + cos(a + 0.2) * (r + 0.24), sin(a + 0.2) * (r + 0.24)], 0.03, 0.024, IV, 0.006) : cone([0, y + cos(a) * 0.36, sin(a) * 0.36], [(i % 2 ? 1 : -1) * 0.05, y + cos(a) * (r + 0.12), sin(a) * (r + 0.12)], 0.07, 0.03, i % 2 ? F : FD, 0.03); }),
      // botão, fivela e concha que não moeram
      ...R(7, (a, i) => ell([(i % 2 ? 0.08 : -0.08), y + cos(a) * 0.42, sin(a) * 0.42], [0.034, 0.034, 0.034], ["#c8a04a", "#5a8a9a", "#d8d0c0"][i % 3], 0.003))] },
    { at: [X, y, 0], parent: 0, prims: disco(X, y, Rr, W, -1, 21) },
    { at: [-X, y, 0], parent: 0, prims: disco(-X, y, Rr, W, 1, 22) },
    // cabeça: a moega de tábua, rachada no meio feito boca, com dois lampiões pendurados
    { at: [0, y + 0.86, 0], parent: 0, prims: [cone([0, y + 0.78, 0], [0, y + 1.0, 0], 0.09, 0.13, FE, 0.01), box([0, y + 1.0, 0], [0.24, 0.05, 0.2], M, 0.01), ...[0, 1, 2, 3].map((i) => box([0, y + 1.09 + i * 0.105, 0], [0.26 + i * 0.062, 0.048, 0.21 + i * 0.054], i % 2 ? MT : M, 0.01, undefined, 0.002)), carve(box([0, y + 1.5, 0], [0.4, 0.09, 0.32], M, 0.01), 0.004), ell([0, y + 1.42, 0], [0.42, 0.09, 0.34], FD, 0.03), ell([-0.04, y + 1.48, -0.02], [0.3, 0.12, 0.24], F, 0.06), ell([0.14, y + 1.45, 0.08], [0.16, 0.08, 0.14], F, 0.05), ...both((s) => [box([0.46 * s, y + 1.27, 0], [0.028, 0.24, 0.05], FE, 0.006, [0, 0, -0.5 * s])]),
      // a boca: fenda entre duas tábuas, com dente de pau de engrenagem
      carve(box([0, y + 1.19, 0.32], [0.24, 0.045, 0.1], DK, 0.01), 0.004), box([0, y + 1.19, 0.2], [0.23, 0.05, 0.06], DK, 0.004), ...[-2, -1, 0, 1, 2].map((i) => box([i * 0.092, y + 1.215 - abs(i % 2) * 0.05, 0.285], [0.026, 0.03, 0.022], IV, 0.006)),
      ...both((s) => [cone([0.17 * s, y + 1.37, 0.33], [0.17 * s, y + 1.36, 0.53], 0.018, 0.016, FE, 0.003), cone([0.17 * s, y + 1.35, 0.53], [0.17 * s, y + 1.32, 0.53], 0.045, 0.06, FE, 0.004), ell([0.17 * s, y + 1.24, 0.53], [0.066, 0.075, 0.066], "#ffc45a", 0.002), ell([0.17 * s, y + 1.25, 0.57], [0.036, 0.044, 0.036], "#fff4c8", 0.001), box([0.17 * s, y + 1.16, 0.53], [0.06, 0.012, 0.06], FE, 0.006)])] },
  ];
  // braços de viga presos no eixo, e no lugar da mão uma engrenagem
  for (const s of [1, -1]) {
    const a: V3 = [0.7 * s, y + 0.02, 0], e: V3 = [0.98 * s, y + 0.3, 0.12], h: V3 = [1.02 * s, y - 0.18, 0.5], p = bones.length;
    bones.push({ at: a, parent: 0, prims: [ell(a, [0.12, 0.13, 0.13], FE, 0.008), cone(a, e, 0.08, 0.078, M, 0.01), ell(e, [0.1, 0.1, 0.1], FE, 0.008), ...[0.35, 0.65].map((t) => { const q = entre(a, e, t); return ell(q, [0.09, 0.03, 0.09], FE, 0.003); })] });
    bones.push({ at: e, parent: p, prims: [cone(e, h, 0.076, 0.07, M, 0.01), cone(entre(e, h, 0.5), entre(e, h, 0.62), 0.088, 0.088, FE, 0.003)] }, { at: h, parent: p + 1, prims: dente(h, 0.23) });
  }
  const rola = (p: Pose, v: number) => { p.B[1].rotation.x = v, p.B[2].rotation.x = -v * 0.9; };
  const abre = (p: Pose, k: number) => { p.B[1].position.x = X + k, p.B[2].position.x = -X - k; };
  return base({
    bones, top: 2.45, scale: 1.42, voxel: 0.0185, k: 0.006, blend: 0.006, stride: 1.4, tex: (h) => (h === PD || h === PL || h === PS ? 9 : 0),
    anim: (p) => {
      const { t, phase, run, st, k, B, root } = p, dead = st === "dead", w = st === "windup" ? k : 0, h = st === "strike" ? sin(k * PI) : 0;
      root.position.set(0, abs(sin(phase * 2)) * 0.03 * run - (dead ? 0.3 * k : 0), -0.15 * w + 0.3 * h), root.rotation.set(-0.12 * w + 0.16 * h, 0, dead ? 0.35 * k : sin(phase) * 0.05 * run);
      rola(p, phase * 0.9 + t * 0.35), abre(p, sin(t * 1.6) * 0.012 + 0.1 * w - 0.05 * h + (dead ? 0.5 * k : 0));
      if (dead) B[1].rotation.z = -1.1 * k, B[2].rotation.z = 1.1 * k; else B[1].rotation.z = B[2].rotation.z = 0;
      E(B[0], 0), E(B[3], sin(t * 1.3) * 0.05 + run * 0.08 - 0.25 * w + 0.4 * h + (dead ? 0.7 * k : 0), sin(t * 0.7) * 0.2 * (1 - run), sin(t * 21) * 0.012);
      for (const [i, s] of [[4, 1], [7, -1]]) E(B[i], -0.9 * w + 0.5 * h + sin(phase + (s > 0 ? 0 : PI)) * 0.35 * run, 0, s * (0.1 + 0.4 * w)), E(B[i + 1], -0.5 * w + 0.2 * h), (B[i + 2].rotation.x = t * 1.8 * s + w * 6);
    },
    acts: {
      brado: { dur: 1.3, b: { 3: [[0.3, 0, 0], [-0.6, 0, 0], [-0.5, 0, 0]], 4: [[0, 0, 0.2], [-2.2, 0, 0.7]], 7: [[0, 0, -0.2], [-2.2, 0, -0.7]] }, up: [-0.1, 0.12, 0.05], wob: 0.02, f: (p, w, s) => { abre(p, 0.05 * w + 0.22 * sin(Math.min(1, s) * PI)), rola(p, p.t * 5); } },
      // deita o peso pra frente e desce rodando, os braços recolhidos
      rola: { dur: 0.9, b: { 0: [[0, 0, 0], [0.1, 0, 0]], 3: [[-0.4, 0, 0], [0.5, 0, 0], [0.2, 0, 0]], 4: [[0.7, 0, 0.1], [1.2, 0, 0]], 7: [[0.7, 0, -0.1], [1.2, 0, 0]], 5: [[-0.9, 0, 0], [-1.3, 0, 0]], 8: [[-0.9, 0, 0], [-1.3, 0, 0]] }, tip: [-0.2, 0.22, 0], fwd: [-0.35, 0.5, 0.2], wob: 0.03, f: (p, w, s) => { const v = -w * 3 + s * 26; p.B[1].rotation.x = v, p.B[2].rotation.x = v; } },
      // as duas se afastam o quanto o eixo deixa, e batem
      mordida: { dur: 0.7, b: { 3: [[-0.3, 0, 0], [0.35, 0, 0], [0, 0, 0]], 4: [[-0.2, 0, 1.1], [-0.6, 0, -0.25]], 7: [[-0.2, 0, -1.1], [-0.6, 0, 0.25]] }, sq: [1.05, 0.92, 1], f: (p, w, s) => abre(p, s <= 0 ? 0.34 * w : Math.max(-0.1, 0.34 - s * 1.6) + (s > 0.5 ? 0.1 * (s - 0.5) : 0)) },
      // roda pro lado errado, e tudo vem
      puxa: { dur: 1.0, b: { 3: [[0.4, 0, 0], [0.55, 0, 0], [0.4, 0, 0]], 4: [[-1.5, 0, 0.9], [-1.4, 0, 0.1]], 7: [[-1.5, 0, -0.9], [-1.4, 0, -0.1]], 5: [[-0.4, 0, 0], [0.6, 0, 0]], 8: [[-0.4, 0, 0], [0.6, 0, 0]] }, wob: 0.025, f: (p, w, s) => { abre(p, 0.16 * w + 0.12 * sin(Math.min(1, s) * PI)), rola(p, -p.t * 13); } },
      moi: { dur: 0.95, b: { 3: [[-0.2, 0, 0], [0.45, 0, 0], [0.3, 0, 0]], 4: [[-1.2, 0, 0.3], [-0.3, 0, 0.1]], 7: [[-1.2, 0, -0.3], [-0.3, 0, -0.1]] }, up: [0.1, -0.08, 0], spin: [0, 1, 2], f: (p, w, s) => { abre(p, s <= 0 ? 0.1 * w : -0.08), rola(p, p.t * 17); } },
      // crava as duas engrenagens no chão
      dentes: { dur: 0.95, b: { 0: [[-0.15, 0, 0], [0.25, 0, 0], [0.2, 0, 0]], 4: [[-2.6, 0, 0.2], [0.35, 0, 0.1]], 7: [[-2.6, 0, -0.2], [0.35, 0, -0.1]], 5: [[-0.5, 0, 0], [0.5, 0, 0]], 8: [[-0.5, 0, 0], [0.5, 0, 0]], 3: [[-0.4, 0, 0], [0.4, 0, 0]] }, up: [0.1, -0.12, -0.08], f: (p) => { p.B[6].rotation.x = p.t * 20, p.B[9].rotation.x = -p.t * 20; } },
      // vira a cabeça e despeja
      moega: { dur: 1.05, b: { 3: [[-0.5, 0, 0], [1.5, 0, 0], [1.35, 0, 0]], 4: [[-0.8, 0, 0.8], [-1.9, 0, 0.4]], 7: [[-0.8, 0, -0.8], [-1.9, 0, -0.4]] }, tip: [-0.12, 0.1, 0], wob: 0.02 },
    },
  });
}

// ================================================================= O Cevado
const cevado = (): Def => {
  const c = "#6e6552", d = "#3a3630", l = "#d8c89e", y = 0.1 + 0.22 * 1.5, H = 0.33, W = 0.375;
  return bagre({
    c, d, l, eye: "#ffe08a", gordo: 1.5, big: true, scale: 1.95, voxel: 0.017,
    em: {
      0: [
        // crosta de farelo no lombo, com o que ficou colado nela: tábua da calha, concha, um pé de arroz
        ...R(11, (_a, i) => ell([sin(i * 2.4) * 0.22, y + H * 1.08 - abs(sin(i * 2.4)) * 0.09, 0.22 - i * 0.055], [0.11 + (i % 3) * 0.02, 0.045, 0.1], i % 3 ? FD : F, 0.03)), box([-0.14, y + H * 1.16, -0.1], [0.05, 0.02, 0.3], M, 0.008, [0.05, 0.4, 0.25]), box([0.14, y + H * 1.16, 0.0], [0.045, 0.02, 0.16], MT, 0.008, [-0.1, -0.5, -0.3]),
        ...R(6, (a, i) => cone([0.05, y + H * 1.12, -0.24], [0.05 + sin(a) * 0.16, y + H * 1.12 + 0.24 + (i % 2) * 0.06, -0.24 + cos(a) * 0.14], 0.012, 0.004, i % 2 ? "#a8b05a" : "#d8c06a", 0.004)),
        // pregas da barriga que arrasta
        ...both((s) => [0, 1, 2].map((i) => ell([(0.3 - i * 0.03) * s, 0.15 + i * 0.015, 0.2 - i * 0.2], [0.13, 0.1, 0.13], l, 0.05))), ...both((s) => [0, 1, 2, 3].map((i) => carve(cone([W * 0.99 * s, y + 0.06, 0.22 - i * 0.09], [W * 0.9 * s, y - 0.14, 0.2 - i * 0.09], 0.008, 0.01, d), 0.012))),
      ],
      1: [
        // anzóis de quem tentou, com a linha ainda pendurada
        ...[[0.2, 0.74, 0.05], [-0.13, 0.78, 0.02], [0.02, 0.8, -0.02]].flatMap(([x, z, e], i) => [...chain([[x, y - 0.0, z], [x + 0.03, y - 0.07, z + 0.03], [x + 0.055, y - 0.03, z + 0.04]], 0.011, 0.006, "#c8d0d8", 0.002), ...chain([[x, y, z], [x + e, y - 0.16, z + 0.05], [x + e * 1.6, y - 0.32 + i * 0.03, z + 0.02]], 0.006, 0.005, "#d8ccb0", 0.002)]),
        ...both((s) => [ell([0.27 * s, y + 0.23, 0.5], [0.1, 0.05, 0.1], d, 0.02), ...chain([[0.24 * s, y - 0.02, 0.72], [0.4 * s, y - 0.12, 0.9], [0.46 * s, y - 0.3, 0.92]], 0.022, 0.007, d, 0.008), ...R(3, (_a, i) => cone([(0.1 + i * 0.09) * s, y - 0.045, 0.75 - i * 0.03], [(0.1 + i * 0.09) * s, y - 0.09, 0.755 - i * 0.03], 0.013, 0.003, IV, 0.003))]),
        ell([0.0, y + 0.235, 0.5], [0.17, 0.03, 0.14], F, 0.03),
      ],
    },
    acts: {
      brado: { dur: 1.3, tip: [0.1, -0.4, -0.3], b: { 1: [[0.2, 0, 0], [-0.4, 0, 0]], 2: [[0, 0, 0], [0.9, 0, 0], [0.8, 0, 0]], 8: [[0, 0, 0], [-0.7, 0.6, 0]], 9: [[0, 0, 0], [-0.7, -0.6, 0]], 3: [[0, 0, 0], [0, 0, 0.7]], 4: [[0, 0, 0], [0, 0, -0.7]] }, up: [0, 0.14, 0.1], wob: 0.01 },
      // abre a boca toda, incha e puxa
      chupa: { dur: 0.85, b: { 1: [[-0.45, 0, 0], [0.1, 0, 0], [0.05, 0, 0]], 2: [[1.1, 0, 0], [0.9, 0, 0], [-0.1, 0, 0]], 8: [[-0.3, 0.7, 0], [0.4, -0.5, 0]], 9: [[-0.3, -0.7, 0], [0.4, 0.5, 0]], 5: [[0, 0.3, 0], [0, -0.3, 0]] }, sq: [1.1, 0.93, 1], fwd: [-0.25, 0.4, 0.2] },
      // empina na cauda e desaba de barriga
      barriga: { dur: 0.8, tip: [-0.75, 0.12, 0], b: { 1: [[-0.3, 0, 0], [0.3, 0, 0]], 3: [[0, 0, 0.9], [0, 0, 0.3]], 4: [[0, 0, -0.9], [0, 0, -0.3]], 5: [[0.5, 0, 0], [-0.2, 0, 0]], 6: [[0.4, 0, 0], [-0.1, 0, 0]] }, up: [0.35, -0.06, 0], sq: [1.12, 0.78, 0.95] },
      // os bigodes se esticam e acendem
      bigodes: { dur: 0.95, b: { 1: [[0.25, 0, 0], [-0.25, 0, 0]], 8: [[0.4, -0.5, 0], [-0.9, 0.9, 0.3], [-0.8, 0.8, 0.2]], 9: [[0.4, 0.5, 0], [-0.9, -0.9, -0.3], [-0.8, -0.8, -0.2]], 5: [[0, 0.2, 0], [0, -0.2, 0]] }, wob: 0.03, sq: [0.94, 1.05, 1] },
      arroto: { dur: 0.95, b: { 1: [[0.35, 0, 0], [-0.4, 0, 0], [-0.3, 0, 0]], 2: [[-0.1, 0, 0], [1.2, 0, 0], [0.9, 0, 0]] }, sq: [0.86, 1.1, 1], fwd: [-0.2, 0.2, 0.1], wob: 0.012 },
      // rabo em chicote, remexendo o fundo todo
      remexe: { dur: 1.1, b: { 0: [[0, 0.5, 0], [0, -0.6, 0], [0, 0.2, 0]], 5: [[0, 0.9, 0], [0, -0.9, 0], [0, 0.4, 0]], 6: [[0, 0.7, 0], [0, -0.8, 0], [0, 0.4, 0]], 7: [[0, 0.6, 0], [0, -0.7, 0], [0, 0.3, 0]], 1: [[0, -0.5, 0], [0, 0.5, 0]] }, spin: [-0.1, 0.5, 1] },
    },
  });
};

export const MOINHO_BICHOS: Record<string, () => Def> = {
  "bagre-andejo": () => bagre({ c: "#7a745e", d: "#403e34", l: "#d8d0b0", eye: "#ffd86a", scale: 1.12 }),
  "pitu-loca": pitu, rebolo, "massa-azeda": massa, casal, cevado,
};

import { LEAN_BEAST } from "../stance";
import { box, carve, cone, ell, paint, type Prim } from "../sculpt";
import { anatVespa, gestoAr } from "./gestosAr";
import { andaPatas, anatPatas, type Pata } from "./gestosPatas";
import { lascas } from "./gigantes";
import { sm } from "./gestos4";
import { DK, E, IV, PI, abs, both, chain, cos, dado, entre, max, min, mistura, sin, type Bone, type Def, type Pose, type V3 } from "./base";

// ================================================================= insetos e parentes
// oito ou seis pernas dobradas em volta do corpo (aranha, escorpião, caranguejo, besouro)
export function legs(bones: Bone[], n: number, o: { y: number; z: number; rx: number; rz: number; reach: number; knee: number; r: number; c: string; d: string; span?: number }): Pata[] {
  const patas: Pata[] = [];
  const N = n / 2, sp = o.span ?? 1.0;
  for (const s of [1, -1]) for (let i = 0; i < N; i++) {
    const a = N === 1 ? 0 : sp - (i / (N - 1)) * sp * 2, d: V3 = [cos(a) * s, 0, sin(a)];
    const hip: V3 = [d[0] * o.rx, o.y, o.z + d[2] * o.rz], kn: V3 = [d[0] * (o.rx + o.reach * 0.45), o.knee, o.z + d[2] * (o.rz + o.reach * 0.48)], ft: V3 = [d[0] * (o.rx + o.reach), 0.02, o.z + d[2] * (o.rz + o.reach)], p = bones.length;
    patas.push({ u: p, l: p + 1, hip, kn, ft, d, s, j: i });
    // fêmur grosso com espinhos, joelho em nó, canela em dois anéis e a garra fina
    const m = entre(kn, ft, 0.5), ex: V3 = [d[0] * 0.05, 0.035, d[2] * 0.05], e = mistura(o.d, "#000000", 0.3);
    bones.push({ at: hip, parent: 0, prims: [ell(hip, [o.r * 0.95, o.r * 0.95, o.r * 0.95], o.d, 0.01), cone(entre(hip, kn, 0.12), entre(hip, kn, 0.55), o.r * 0.78, o.r * 0.98, o.c, 0.015), cone(entre(hip, kn, 0.55), kn, o.r * 0.98, o.r * 0.6, o.c, 0.015), ...[0.4, 0.68].map((t) => { const q = entre(hip, kn, t); return cone([q[0], q[1] + o.r * 0.7, q[2]], [q[0] + ex[0], q[1] + o.r * 0.7 + ex[1], q[2] + ex[2]], o.r * 0.24, 0.002, e, 0.006); })] },
      { at: kn, parent: p, prims: [ell(kn, [o.r * 0.82, o.r * 0.82, o.r * 0.82], mistura(o.c, o.d, 0.5), 0.012), cone(kn, m, o.r * 0.62, o.r * 0.52, o.d, 0.012), ell(m, [o.r * 0.6, o.r * 0.5, o.r * 0.6], o.c, 0.008), cone(m, entre(m, ft, 0.72), o.r * 0.46, o.r * 0.26, o.d, 0.01), cone(entre(m, ft, 0.72), ft, o.r * 0.25, 0.004, e, 0.006), ...[0.22, 0.4].map((t) => { const q = entre(kn, ft, t); return cone([q[0] + d[0] * o.r * 0.4, q[1], q[2] + d[2] * o.r * 0.4], [q[0] + d[0] * (o.r * 0.4 + 0.05), q[1] + 0.02, q[2] + d[2] * (o.r * 0.4 + 0.05)], o.r * 0.18, 0.002, e, 0.005); })] });
  }
  return patas;
}
export const lunge = ({ t, st, k, root }: Pose, d = 0.4) => {
  const dead = st === "dead";
  root.position.set(0, dead ? -0.1 * k : sin(t * 2.4) * 0.012 - (st === "windup" ? 0.05 * k : 0), st === "strike" ? d * sin(k * PI) : st === "windup" ? -0.12 * k : 0);
  root.rotation.set(st === "windup" ? -0.2 * k : st === "strike" ? 0.12 : st === "hit" ? -0.2 * (1 - k) : 0, 0, dead ? 0.35 * k : 0);
};
export const base = (o: Partial<Def> & Pick<Def, "bones" | "anim">): Def => ({ voxel: 0.018, blend: 0.05, top: 0.95, scale: 1.1, lean: LEAN_BEAST, stride: 0.8, tex: () => 0, ...o });
const orbs = (y: number, z: number, c: string, r = 0.055, x = 0.08): Prim[] => both((s) => [ell([x * s, y, z - r * 0.12], [r * 1.12, r * 1.16, r * 0.78], DK, 0.004), ell([x * s, y, z], [r * 0.96, r * 1.02, r * 0.78], c, 0.002), ell([x * 0.94 * s, y + 0.003, z + r * 0.56], [r * 0.36, r * 0.52, r * 0.34], DK, 0.001), ell([x * s + r * 0.28, y + r * 0.42, z + r * 0.66], [r * 0.17, r * 0.17, r * 0.12], "#ffffff", 0)]);

interface SpO { c: string; d: string; l: string; mark: string; eye?: string; ab?: V3; mk?: "flor" | "ampulheta" | "faixa" | "olhos" | "penas" | "pelo"; hairy?: boolean; thin?: number; scale?: number }
export function spider(o: SpO): Def {
  const ab = o.ab ?? [0.33, 0.3, 0.36], ay = 0.26 + ab[1], az = -0.06 - ab[2] * 0.9, bones: Bone[] = [
    { at: [0, 0.4, 0.06], parent: -1, prims: [ell([0, 0.42, 0.08], [0.215, 0.145, 0.205], o.c, 0.05), ell([0, 0.48, 0.18], [0.14, 0.12, 0.13], o.c, 0.04), carve(cone([0, 0.585, 0.06], [0, 0.56, -0.1], 0.012, 0.03, o.d), 0.02), ...both((s) => [carve(cone([0.03 * s, 0.57, 0.05], [0.2 * s, 0.5, 0.12], 0.008, 0.012, o.d), 0.02), carve(cone([0.03 * s, 0.56, 0.0], [0.2 * s, 0.48, -0.03], 0.008, 0.012, o.d), 0.02)]), paint(ell([0, 0.6, 0.06], [0.12, 0.06, 0.2], o.d)),
      ...orbs(0.545, 0.27, o.eye ?? "#ffe08a", 0.05, 0.062),
      ...both((s) => [ell([0.135 * s, 0.555, 0.225], [0.032, 0.033, 0.026], DK, 0.003), ell([0.137 * s, 0.557, 0.234], [0.024, 0.025, 0.02], o.mark, 0.001), ell([0.036 * s, 0.608, 0.232], [0.024, 0.024, 0.02], DK, 0.003), ell([0.036 * s, 0.61, 0.239], [0.018, 0.018, 0.016], o.mark, 0.001), ell([0.088 * s, 0.618, 0.19], [0.016, 0.016, 0.014], o.mark, 0.002),
        cone([0.02 * s, 0.596, 0.285], [0.125 * s, 0.628, 0.235], 0.016, 0.011, o.d, 0.01),
        // quelícera inchada com o dente curvo
        cone([0.058 * s, 0.44, 0.26], [0.07 * s, 0.33, 0.36], 0.055, 0.05, o.l, 0.02), ell([0.072 * s, 0.3, 0.375], [0.048, 0.055, 0.046], o.l, 0.015), cone([0.076 * s, 0.27, 0.395], [0.062 * s, 0.18, 0.43], 0.026, 0.016, "#2a1a16", 0.005), cone([0.062 * s, 0.18, 0.43], [0.03 * s, 0.115, 0.4], 0.016, 0.002, "#2a1a16", 0.004), ell([0.03 * s, 0.112, 0.4], [0.008, 0.012, 0.008], "#b8e85a", 0.002),
        ...chain([[0.13 * s, 0.4, 0.24], [0.2 * s, 0.42, 0.38], [0.17 * s, 0.24, 0.5]], 0.034, 0.02, o.d, 0.012), ell([0.17 * s, 0.23, 0.505], [0.028, 0.034, 0.028], o.d, 0.008)])] },
    { at: [0, 0.45, -0.1], parent: 0, prims: [ell([0, ay, az], ab, o.c, 0.07), cone([0, 0.44, -0.04], [0, 0.48, az + ab[2] * 0.7], 0.08, 0.1, o.d, 0.04)] },
  ], A = bones[1].prims, top = ay + ab[1];
  if (o.mk === "ampulheta") A.push(...[1, -1].map((s) => paint(cone([0, top, az], [0, top - 0.02, az + 0.17 * s], 0.012, 0.075, o.mark, 0))), ...both((s) => [paint(ell([ab[0] * 0.95 * s, ay, az], [0.05, 0.1, 0.12], o.d))]));
  if (o.mk === "flor") A.push(paint(ell([0, top, az + 0.07], [0.06, 0.1, 0.13], o.mark)), paint(ell([0, top - 0.03, az - 0.16], [0.045, 0.1, 0.08], o.mark)), ...both((s) => [paint(ell([0.12 * s, top - 0.03, az + 0.03], [0.055, 0.09, 0.045], o.mark)), paint(ell([0.1 * s, top - 0.05, az - 0.13], [0.045, 0.09, 0.045], o.mark))]));
  if (o.mk === "faixa") for (let i = 0; i < 3; i++) A.push(paint(ell([0, ay + 0.1, az + 0.18 - i * 0.18], [0.5, 0.4, 0.035], i % 2 ? o.d : o.mark)));
  if (o.mk === "olhos") A.push(...both((s) => [paint(ell([0.13 * s, top - 0.05, az], [0.1, 0.09, 0.11], o.mark)), paint(ell([0.13 * s, top - 0.03, az + 0.01], [0.05, 0.08, 0.06], DK))]));
  if (o.mk === "penas") for (let i = 0; i < 9; i++) { const a = ((i / 8) * 2 - 1) * 1.25; A.push(cone([sin(a) * 0.12, ay + 0.14, az - 0.18], [sin(a) * 0.5, ay + 0.22 + cos(a) * 0.36, az - 0.42], 0.075, 0.03, ["#3aa8e0", "#f0c83a", "#e0483a"][i % 3], 0.012)); }
  if (o.hairy) for (let i = 0; i < 12; i++) { const a = i * 2.4; A.push(cone([sin(a) * ab[0] * 0.7, ay + 0.1, az + cos(a) * ab[2] * 0.7], [sin(a) * ab[0] * 1.2, ay + 0.24, az + cos(a) * ab[2] * 1.15 - 0.04], 0.05, 0.006, i % 2 ? o.d : o.c, 0.02)); }
  const patas = legs(bones, 8, { y: 0.4, z: 0.1, rx: 0.15, rz: 0.14, reach: 0.72, knee: 0.76, r: 0.075 * (o.thin ?? 1), c: o.l, d: o.d, span: 0.95 });
  A.push(...both((s) => [cone([0.045 * s, ay - ab[1] * 0.3, az - ab[2] * 0.86], [0.06 * s, ay - ab[1] * 0.42, az - ab[2] * 1.2], 0.034, 0.01, o.d, 0.012)]), ell([0, ay + ab[1] * 0.12, az + ab[2] * 0.62], [ab[0] * 0.72, ab[1] * 0.7, ab[2] * 0.4], o.c, 0.05));
  const pl = [o.c, o.d, o.l, mistura(o.c, o.d, 0.5)], h = o.hairy ? 1.5 : 1;
  return base({ bones, scale: o.scale ?? 1.15, voxel: 0.0172, pele: pl, dorso: 0.2, tex: (q) => (pl.includes(q) ? 12 : 0), pelo: [{ cols: [o.c, o.d], n: 62 * h, len: 0.085 * h, r: 0.0135 * h, flow: [0, -0.1, -1], ossos: [1], sai: 0.6, cor: [o.d, pl[3]] }, { cols: [o.c, o.l], n: 24, len: 0.055, r: 0.0105, flow: [0, -0.2, -1], ossos: [0], z: [-9, 0.16], sai: 0.6, cor: [o.d, pl[3]] }], 
    stride: 0.82, anat: anatPatas(patas, { novos: [...[1, -1].flatMap((q, i) => [{ nome: "boca" + i, at: [0.06 * q, 0.43, 0.26] as V3, pai: 0 }, { nome: "palpo" + i, at: [0.13 * q, 0.41, 0.24] as V3, pai: 0 }]), { nome: "ab2", at: [0, ay, az] as V3, pai: 1 }],
      pesos: (J, g, x, y, z) => {
        if (g === 0) { const a = sm((z - 0.26) / 0.05) * sm((0.49 - y) / 0.05), i = x > 0 ? 0 : 1; return a <= 0 ? null : [[0, 1 - a], [J[(abs(x) > 0.115 ? "palpo" : "boca") + i], a]]; }
        if (g === 1) { const a = sm((az + ab[2] * 0.35 - z) / (ab[2] * 0.7)); return [[1, 1 - a], [J.ab2, a]]; }
        return null;
      } }),
    anim: (p) => {
      const { t, B } = p, J = p.J!, r = andaPatas(p, patas, { stride: 0.82, peso: (o.scale ?? 1.15) / 1.15, costas: top - 0.4, ergue: 2, pulo: 0.55 }), { w, h, rec, dor, mov, morto, seg } = r, F = t + r.id;
      // o ventre balança atrasado, pulsa, e no bote vem por baixo; a quelícera abre e morde
      const cam = 2 * PI * (p.phase / (2 * PI));
      E(B[1], 0.05 * sin(F * 2.4) - 0.05 * sin(2 * cam - 0.8) * mov + 0.3 * w - 0.4 * h - 0.25 * rec + 0.4 * dor - 0.35 * morto, -0.1 * sin(cam - 0.7) * mov - 0.25 * r.vira, 0.05 * sin(cam) * mov);
      E(B[J.ab2], 0.04 * sin(F * 2.4 - 0.7) + 0.12 * w - 0.25 * h - 0.12 * rec - 0.3 * morto, -0.1 * sin(cam - 1.4) * mov - 0.2 * r.vira);
      const ab1 = p.st === "windup" ? 0.75 * w + 0.06 * sin(t * 38) * w : p.st === "strike" ? (p.k < 0.45 ? 0.85 : 0.85 * (1 - sm((p.k - 0.45) / 0.2)) - 0.2) : 0.08 + 0.08 * sin(F * 3.1) + (p.st === "chase" ? 0.12 * abs(sin(t * 9)) : 0) + 0.35 * dor + 0.3 * morto;
      for (const [i, q] of [[0, 1], [1, -1]] as const) E(B[J["boca" + i]], -0.75 * ab1, 0.15 * q * ab1, 0.3 * q * ab1), E(B[J["palpo" + i]], -0.55 * w + 0.4 * h + 0.16 * sin(F * 5.3 + i * 2.1) * (1 - morto) + 0.5 * morto, -0.12 * q * sin(F * 2.7 + i), 0.15 * q * w);
      void seg;
    } });
}
export function crab(o: { c: string; d: string; l: string; eye: string; rock?: string; bone?: boolean; scale?: number }): Def {
  const pl = [o.c, o.d, o.l];
  const bones: Bone[] = [{ at: [0, 0.34, 0], parent: -1, prims: [ell([0, 0.36, 0], [0.4, 0.17, 0.29], o.c, 0.05), paint(ell([0, 0.2, 0], [0.4, 0.09, 0.3], o.l)), paint(ell([0, 0.53, -0.04], [0.26, 0.06, 0.18], o.d)), ...[-4, -3, -2, 2, 3, 4].map((i) => { const a = i * 0.36; return cone([sin(a) * 0.36, 0.39, 0.03 + cos(a) * 0.23], [sin(a) * 0.47, 0.42, 0.04 + cos(a) * 0.32], 0.035, 0.003, o.l, 0.012); }), ...Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, q = Math.sqrt((i + 1) / 17); return ell([sin(a) * 0.3 * q, 0.36 + 0.168 * Math.sqrt(1 - q * q * 0.62), cos(a) * 0.2 * q - 0.02], [0.022 + (i % 3) * 0.006, 0.014, 0.022 + (i % 3) * 0.006], i % 3 ? o.c : o.d, 0.008); }), carve(cone([-0.3, 0.45, 0.17], [0.3, 0.45, 0.17], 0.006, 0.006, o.c), 0.014),
    ...both((s) => [cone([0.1 * s, 0.46, 0.22], [0.12 * s, 0.63, 0.27], 0.026, 0.022, o.c, 0.01), ell([0.12 * s, 0.665, 0.275], [0.058, 0.06, 0.052], DK, 0.004), ell([0.12 * s, 0.668, 0.29], [0.05, 0.052, 0.046], o.eye, 0.002), ell([0.117 * s, 0.668, 0.327], [0.034, 0.012, 0.014], DK, 0.001), ell([0.135 * s, 0.692, 0.328], [0.009, 0.009, 0.006], "#ffffff", 0), ell([0.12 * s, 0.705, 0.27], [0.06, 0.028, 0.054], o.c, 0.004), ...chain([[0.07 * s, 0.44, 0.27], [0.11 * s, 0.5, 0.42], [0.22 * s, 0.52, 0.5]], 0.013, 0.003, o.d, 0.004), cone([0.04 * s, 0.27, 0.27], [0.05 * s, 0.2, 0.33], 0.035, 0.012, o.l, 0.01)]),
    ...(o.rock ? [box([0, 0.55, -0.06], [0.3, 0.13, 0.22], o.rock, 0.05, [0.06, 0.1, 0.03]), ...lascas(dado(5), [0, 0.6, -0.08], [0.28, 0.17, 0.2], 13, 0.11, [o.rock, mistura(o.rock, "#2a2c30", 0.35), mistura(o.rock, "#f0ece0", 0.2)]), ...[[-0.1, 0.79, 0.02], [0.14, 0.76, -0.16], [-0.05, 0.78, -0.2]].map(([x, y, z]) => ell([x, y, z], [0.1, 0.035, 0.08], "#5f8440", 0.012)), ...[[0.2, 0.62, 0.13], [0.26, 0.56, 0.08], [-0.2, 0.6, 0.14]].flatMap(([x, y, z]) => [cone([x, y, z], [x * 1.12, y + 0.05, z + 0.03], 0.034, 0.02, "#d8ccb0", 0.004), paint(ell([x * 1.13, y + 0.066, z + 0.036], [0.014, 0.02, 0.014], "#3a3028"))])] : []),
    ...(o.bone ? [ell([0, 0.62, -0.08], [0.17, 0.16, 0.18], "#efe2c0", 0.01), ...both((s) => [ell([0.06 * s, 0.63, 0.07], [0.04, 0.045, 0.03], DK, 0.002)]), box([0, 0.5, 0.06], [0.08, 0.04, 0.06], "#efe2c0", 0.02), ...[-1, 0, 1].map((i) => cone([i * 0.25, 0.48, -0.1], [i * 0.34, 0.66, -0.16], 0.04, 0.004, o.d, 0.01))] : [])] }];
  // pinças: braço e a tesoura que abre
  for (const s of [1, -1]) {
    const a: V3 = [0.32 * s, 0.36, 0.18], b: V3 = [0.56 * s, 0.44, 0.36], big = s > 0 ? 1.18 : 0.95, p = bones.length;
    bones.push({ at: a, parent: 0, prims: [cone(a, b, 0.075, 0.065, o.c, 0.02)] });
    bones.push({ at: b, parent: p, prims: [ell([b[0] * 1.02, b[1] + 0.02, b[2] + 0.14 * big], [0.13 * big, 0.115 * big, 0.17 * big], o.c, 0.03), paint(ell([b[0], b[1] + 0.13, b[2] + 0.12], [0.1, 0.05, 0.14], o.d)), ...chain([[b[0] + 0.05 * s, b[1] + 0.05, b[2] + 0.24 * big], [b[0] + 0.03 * s, b[1] + 0.09, b[2] + 0.38 * big], [b[0] - 0.05 * s, b[1] + 0.04, b[2] + 0.47 * big]], 0.075 * big, 0.012, o.c), ...chain([[b[0] - 0.05 * s, b[1] - 0.03, b[2] + 0.22 * big], [b[0] - 0.12 * s, b[1] - 0.03, b[2] + 0.34 * big], [b[0] - 0.08 * s, b[1] + 0.0, b[2] + 0.44 * big]], 0.05 * big, 0.01, o.l), ...[0, 1, 2].flatMap((i) => [cone([b[0] + (0.0 - i * 0.012) * s, b[1] + 0.03, b[2] + (0.27 + i * 0.055) * big], [b[0] - (0.045 + i * 0.012) * s, b[1] + 0.02, b[2] + (0.275 + i * 0.055) * big], 0.02 * big, 0.003, IV, 0.004)]), ...[[0.09, 0.08, 0.1], [0.12, 0.02, 0.18], [0.06, 0.12, 0.2]].map(([x, y2, z2]) => cone([b[0] + x * big * s, b[1] + y2 * big, b[2] + z2 * big], [b[0] + (x + 0.05) * big * s, b[1] + (y2 + 0.045) * big, b[2] + z2 * big], 0.024 * big, 0.003, o.d, 0.008))] });
  }
  const patas = legs(bones, 6, { y: 0.32, z: -0.03, rx: 0.3, rz: 0.16, reach: 0.42, knee: 0.5, r: 0.058, c: o.c, d: o.d, span: 0.85 });
  return base({ bones, top: 0.85, scale: o.scale ?? 1.15, voxel: 0.0145, pele: pl, dorso: 0.15, tex: (h) => (h === o.rock ? 9 : pl.includes(h) ? 14 : 0), stride: 0.6, anat: anatPatas(patas), anim: (p) => {
    const { t, B } = p, r = andaPatas(p, patas, { stride: 0.6, peso: 1.2, costas: 0.24, ergue: 0, pulo: 0.32 }), { w, h, rec, dor, mov, morto } = r, F = t + r.id, um = r.g % 2 ? 1 : 0;
    // as pinças ameaçam abertas no alto e fecham de estalo na frente, juntas ou uma de cada vez
    for (const [i, s] of [[1, 1], [3, -1]] as const) {
      const q = um && s !== r.l ? 0.3 : 1, ab = p.st === "strike" ? (p.k < 0.4 ? 0.55 : 0.55 * (1 - sm((p.k - 0.4) / 0.15))) : 0.5 * w;
      E(B[i], -0.95 * w * q + (p.st === "strike" ? -0.95 * (1 - h) * q + 0.25 * h : 0) - 0.07 * sin(F * 1.8 + i) - 0.12 * mov * sin(p.phase + i) - 0.25 * dor + 0.4 * morto, s * (0.45 * w * q - 0.4 * h * q + 0.1 * sin(F * 1.3 + i) - 0.2 * rec), s * 0.2 * w), E(B[i + 1], -0.45 * w * q + 0.35 * h + 0.06 * sin(F * 2.3 + i) + 0.5 * morto, s * (0.2 * w - 0.4 * h - ab * 0.4), s * ab * 0.5);
    }
  } });
}
export function scorpion(o: { c: string; d: string; l: string; eye: string }): Def {
  const bones: Bone[] = [{ at: [0, 0.26, 0], parent: -1, prims: [ell([0, 0.28, 0.12], [0.2, 0.12, 0.2], o.c, 0.04), ...[0, 1, 2, 3, 4].flatMap((i) => [ell([0, 0.285, -0.02 - i * 0.085], [0.212 - i * 0.017, 0.118 - i * 0.006, 0.062], i % 2 ? mistura(o.c, o.d, 0.35) : o.c, 0.005), ...both((s) => [ell([0.09 * s, 0.385 - i * 0.008, -0.03 - i * 0.085], [0.016, 0.014, 0.03], o.d, 0.006)]), cone([0, 0.392 - i * 0.008, 0.0 - i * 0.085], [0, 0.41 - i * 0.008, -0.06 - i * 0.085], 0.016, 0.006, o.d, 0.006)]), carve(cone([0, 0.405, 0.24], [0, 0.4, 0.05], 0.007, 0.012, o.c), 0.014), ...orbs(0.37, 0.25, o.eye, 0.045, 0.06), ...both((s) => [cone([0.02 * s, 0.42, 0.28], [0.12 * s, 0.45, 0.2], 0.02, 0.014, o.d, 0.006), cone([0.05 * s, 0.24, 0.28], [0.04 * s, 0.2, 0.36], 0.036, 0.014, o.l, 0.01)])] }];
  for (const s of [1, -1]) {
    const a: V3 = [0.15 * s, 0.27, 0.22], b: V3 = [0.36 * s, 0.33, 0.4], p = bones.length;
    bones.push({ at: a, parent: 0, prims: [cone(a, b, 0.05, 0.05, o.l, 0.02)] }, { at: b, parent: p, prims: [ell([b[0], b[1] + 0.01, b[2] + 0.1], [0.095, 0.08, 0.13], o.c, 0.03), ...chain([[b[0] + 0.04 * s, b[1] + 0.02, b[2] + 0.18], [b[0] + 0.02 * s, b[1] + 0.03, b[2] + 0.34]], 0.05, 0.008, o.c), ...chain([[b[0] - 0.04 * s, b[1], b[2] + 0.17], [b[0] - 0.07 * s, b[1] + 0.01, b[2] + 0.31]], 0.036, 0.006, o.d)] });
  }
  const T: V3[] = [[0, 0.32, -0.42], [0, 0.5, -0.62], [0, 0.76, -0.66], [0, 0.98, -0.5], [0, 1.06, -0.24]];
  for (let i = 0; i < 4; i++) bones.push({ at: T[i], parent: i ? bones.length - 1 : 0, prims: [cone(T[i], T[i + 1], 0.088 - i * 0.008, 0.075 - i * 0.008, i % 2 ? o.d : o.c, 0.006), ...(i === 3 ? [ell([0, 1.07, -0.2], [0.085, 0.09, 0.1], o.l, 0.01), cone([0, 1.05, -0.12], [0, 0.9, 0.04], 0.045, 0.004, DK, 0.01)] : [])] });
  const patas = legs(bones, 8, { y: 0.25, z: -0.02, rx: 0.17, rz: 0.2, reach: 0.4, knee: 0.42, r: 0.042, c: o.l, d: o.d });
  return base({ bones, top: 1.15, scale: 1.2, voxel: 0.0165, stride: 0.55, anat: anatPatas(patas), anim: (p) => {
    const { t, B } = p, r = andaPatas(p, patas, { stride: 0.55, costas: 0.16, ergue: 0, pulo: 0.35, morte: "desaba" }), { w, h, ar, rec, dor, mov, morto } = r, F = t + r.id;
    for (const [i, s] of [[1, 1], [3, -1]] as const) E(B[i], -0.3 * w + 0.1 * h - 0.06 * sin(F * 1.7 + i) + 0.3 * morto, s * (0.4 * w - 0.35 * h + 0.1 * sin(F * 1.5 + i) + 0.6 * morto)), E(B[i + 1], -0.15 * w, s * (-0.35 * w + 0.45 * h + 0.12 * sin(F * 2.1 + i)));
    // a cauda é uma mola: enrola pra trás, treme, e chicoteia por cima da cabeça, um gomo depois do outro
    const cau = (d: number) => -0.42 * w + (p.st === "strike" ? -0.42 * (1 - sm((p.k - d) / 0.25)) + 0.62 * sin(PI * max(0, min(1, (p.k - d) / 0.7))) : 0) + 0.12 * rec - 0.3 * dor + (w ? 0.02 * sin(t * 44 + d * 30) * w : 0);
    for (let i = 0; i < 4; i++) E(B[5 + i], cau(i * 0.06) * (i ? 0.75 : 1) - [0.95, 0.6, 0.55, 0.7][i] * sm((r.seg - 0.05 - i * 0.07) / 0.35) * morto + 0.05 * sin(F * 2 - i * 0.7), 0.1 * sin(F * 1.2 - i * 0.6) + 0.1 * sin(p.phase - i * 0.7) * mov + 0.35 * r.l * morto);
    void ar;
  } });
}
function beetle(o: { c: string; d: string; l: string; eye: string; horn?: "chifre" | "tenaz"; seams?: string; long?: number; glow?: string }): Def {
  const g = o.long ?? 1, bones: Bone[] = [{ at: [0, 0.3, 0], parent: -1, prims: [ell([0, 0.36, -0.14 * g], [0.32, 0.25, 0.38 * g], o.c, 0.03), ell([0, 0.34, 0.22], [0.25, 0.19, 0.16], o.d, 0.012), paint(box([0, 0.55, -0.16 * g], [0.012, 0.12, 0.4 * g], o.seams ?? o.d, 0.004)),
    ...(o.seams ? Array.from({ length: 6 }, (_, i) => paint(cone([(i % 2 ? 1 : -1) * 0.02, 0.56, 0.05 - (i >> 1) * 0.16], [(i % 2 ? 1 : -1) * 0.34, 0.42, -0.05 - (i >> 1) * 0.16], 0.022, 0.008, o.seams!, 0))) : [])] },
    { at: [0, 0.34, 0.34], parent: 0, prims: [ell([0, 0.34, 0.42], [0.17, 0.135, 0.13], o.d, 0.02), ...orbs(0.41, 0.49, o.eye, 0.048, 0.095), ...both((s) => [cone([0.07 * s, 0.45, 0.46], [0.2 * s, 0.58, 0.62], 0.014, 0.01, o.l, 0.004)]),
      ...(o.horn === "chifre" ? [...chain([[0, 0.4, 0.5], [0, 0.56, 0.66], [0, 0.8, 0.66]], 0.055, 0.02, o.l), cone([0, 0.8, 0.66], [0.08, 0.9, 0.62], 0.02, 0.005, o.l, 0.008), cone([0, 0.8, 0.66], [-0.08, 0.9, 0.62], 0.02, 0.005, o.l, 0.008)] : [])] }];
  if (o.horn === "tenaz") for (const s of [1, -1]) bones.push({ at: [0.09 * s, 0.32, 0.5], parent: 1, prims: [...chain([[0.09 * s, 0.32, 0.5], [0.3 * s, 0.33, 0.68], [0.28 * s, 0.33, 0.92], [0.09 * s, 0.33, 1.06]], 0.062, 0.022, o.l, 0.012), ...[0, 1, 2].map((i) => cone([(0.26 - i * 0.04) * s, 0.33, 0.76 + i * 0.09], [(0.17 - i * 0.04) * s, 0.33, 0.78 + i * 0.09], 0.028, 0.005, o.l, 0.006))] });
  const patas = legs(bones, 6, { y: 0.26, z: -0.03, rx: 0.22, rz: 0.22, reach: 0.34, knee: 0.4, r: 0.05, c: o.l, d: o.d, span: 0.9 });
  return base({ bones, top: 0.9, scale: 1.2, glow: o.glow, stride: 0.5, anat: anatPatas(patas), anim: (p) => {
    const { t, B } = p, r = andaPatas(p, patas, { stride: 0.5, peso: 1.2, costas: 0.28, ergue: 0, pulo: 0.42 }), { w, h, rec, dor, mov, morto } = r, F = t + r.id;
    E(B[1], -0.5 * w + 0.55 * h * (1 - rec) - 0.2 * rec + 0.05 * sin(F * 1.7) + 0.06 * sin(2 * p.phase) * mov - 0.3 * dor + 0.3 * morto, 0.18 * sin(F * 0.9) * (1 - mov) + 0.2 * r.vira);
    if (o.horn === "tenaz") { const q = p.st === "strike" ? 0.55 - 0.95 * sm(p.k / 0.4) : 0.55 * w + 0.1 + 0.06 * sin(F * 3) + 0.4 * dor - 0.35 * rec; E(B[2], 0, q), E(B[3], 0, -q); }
  } });
}
function flyer(o: { c: string; d: string; l: string; eye: string; wing: string; sting?: "ferrao" | "tromba"; ab?: [number, number]; stripe?: boolean; fuzz?: boolean; scale?: number; y?: number }): Def {
  const pz = o.stripe ? mistura(o.d, o.c, 0.42) : o.fuzz ? o.l : mistura(o.d, o.c, 0.25), y = o.y ?? 0.86, [ar, al] = o.ab ?? [0.17, 0.3], tl: V3 = [0, y - 0.2, -0.2 - al * 1.5], bones: Bone[] = [
    { at: [0, y, 0], parent: -1, prims: [ell([0, y, 0], [0.145, 0.14, 0.16], pz, 0.03), ell([0, y + 0.05, -0.07], [0.1, 0.09, 0.09], o.d, 0.02), ...both((s) => [ell([0.085 * s, y + 0.1, -0.02], [0.05, 0.04, 0.075], o.d, 0.012)]), ...both((s) => [0, 1, 2].flatMap((i) => chain([[0.08 * s, y - 0.1, 0.09 - i * 0.09], [0.19 * s, y - 0.17, 0.12 - i * 0.13], [0.15 * s, y - 0.38, 0.1 - i * 0.17]], 0.026, 0.01, o.d, 0.01)))] },
    { at: [0, y + 0.02, 0.13], parent: 0, prims: [ell([0, y + 0.03, 0.22], [0.14, 0.125, 0.11], o.c, 0.02), ...both((s) => [ell([0.092 * s, y + 0.045, 0.25], [0.066, 0.096, 0.068], DK, 0.005), ell([0.098 * s, y + 0.047, 0.258], [0.062, 0.088, 0.064], o.eye, 0.002), ...[0, 1, 2].map((i) => paint(cone([0.05 * s, y + 0.0 + i * 0.045, 0.33], [0.18 * s, y + 0.0 + i * 0.045, 0.22], 0.0045, 0.0035, mistura(o.eye, "#200808", 0.55), 0))), ell([0.112 * s, y + 0.088, 0.312], [0.013, 0.017, 0.01], "#ffffff", 0.001), cone([0.018 * s, y + 0.128, 0.31], [0.125 * s, y + 0.158, 0.25], 0.017, 0.01, o.d, 0.006), ...chain([[0.04 * s, y + 0.13, 0.27], [0.1 * s, y + 0.3, 0.32], [0.16 * s, y + 0.36, 0.42]], 0.016, 0.01, o.d, 0.004)]), ...(o.sting === "tromba" ? [cone([0, y - 0.02, 0.31], [0, y - 0.26, 0.68], 0.03, 0.006, o.d, 0.008)] : both((s) => [cone([0.045 * s, y - 0.06, 0.3], [0.015 * s, y - 0.12, 0.37], 0.026, 0.006, o.d, 0.006)]))] },
    { at: [0, y - 0.03, -0.14], parent: 0, prims: [cone([0, y, -0.1], [0, y - 0.05, -0.2], 0.05, 0.055, o.d, 0.02), ...(o.stripe ? [0, 1, 2, 3, 4, 5, 6].map((i) => { const u = (i - 2.6) / 4.4, w = Math.sqrt(max(0.06, 1 - u * u)); return ell([0, y - 0.09 - i * 0.012, -0.2 - i * al * 0.25], [ar * w * 1.02, ar * w, al * 0.2], i % 2 ? o.d : i === 0 ? o.l : o.c, 0.004); }) : [ell([0, y - 0.12, -0.2 - al * 0.75], [ar, ar, al], o.c, 0.02)]), ...(o.stripe ? [0, 1, 2].map((i) => paint(ell([0, y + 0.07 - i * 0.02, -0.2 - (i * 2) * al * 0.25], [ar * 0.3, ar * 0.3, al * 0.16], o.d))) : [paint(ell([0, y - 0.05, -0.2 - al], [ar * 0.7, ar, al * 0.7], o.d))]), ...(o.sting === "ferrao" ? [cone(tl, [0, tl[1] - 0.08, tl[2] - 0.17], 0.045, 0.003, DK, 0.01)] : [])] },
  ];
  for (const s of [1, -1]) for (const j of [0, 1]) {
    const a: V3 = [0.06 * s, y + 0.13, 0.02 - j * 0.07], L = j ? 0.42 : 0.62;
    bones.push({ at: a, parent: 0, prims: [ell(a, [0.02, 0.02, 0.02], o.d, 0.004)], sheet: { pts: [a, ...[[0.18, 0.045], [0.42, 0.075], [0.7, 0.07], [0.9, 0.03], [1.0, -0.05], [0.98, -0.13], [0.84, -0.2], [0.6, -0.235], [0.34, -0.2], [0.14, -0.11]].map(([u, v]): V3 => [a[0] + L * u * s, y + 0.13 + 0.09 * u, a[2] + v])], color: o.wing, back: "#ffffff" } });
    bones[bones.length - 1].prims.push(...[[0.95, 0.02], [0.9, -0.12], [0.6, -0.2]].map(([u, v]) => cone(a, [a[0] + L * u * s, y + 0.132 + 0.09 * u, a[2] + v], 0.009, 0.004, o.d, 0.004)), cone([a[0] + L * 0.42 * s, y + 0.17, a[2] + 0.045], [a[0] + L * 0.5 * s, y + 0.176, a[2] - 0.2], 0.005, 0.004, o.d, 0.003));
  }
  return base({ bones, top: y + 0.42, scale: o.scale ?? 1.1, stride: 1.4, lean: 0.34, voxel: 0.0118, pele: [pz, mistura(pz, "#000000", 0.25)], tex: (h) => (h === pz || h === mistura(pz, "#000000", 0.25) ? 12 : 0), pelo: { cols: [pz], n: 80, len: 0.06, r: 0.013, flow: [0, -0.3, -1], ossos: [0], sai: 0.6, cor: [pz, mistura(pz, "#000000", 0.25)] }, anat: anatVespa({ y, ab: [0, y - 0.03, -0.14], fim: tl, perY: y - 0.12 }), anim: gestoAr({ tipo: "vespa", ataque: o.sting === "tromba" ? "tromba" : "ferrao", alto: y, grosso: 0.16 }) });
}
// mariposa: peito de pelo com a caveira desenhada, antena de pluma, asa larga de pano velho
export interface MoO { c: string; d: string; l: string; wing: string; wd: string; mark: string; eye: string; scale?: number; y?: number; voxel?: number; em?: Prim[]; bate?: number }
export function moth(o: MoO): Def {
  const y = o.y ?? 0.9, d2 = mistura(o.d, "#000000", 0.3), bones: Bone[] = [
    { at: [0, y, 0], parent: -1, prims: [ell([0, y, 0], [0.19, 0.18, 0.21], o.c, 0.04), ell([0, y + 0.06, 0.1], [0.17, 0.13, 0.12], o.l, 0.04), ell([0, y + 0.09, -0.1], [0.15, 0.12, 0.12], o.d, 0.03),
      // a caveira nas costas
      paint(ell([0, y + 0.19, 0.0], [0.082, 0.07, 0.08], o.mark)), paint(ell([0, y + 0.19, -0.075], [0.05, 0.07, 0.035], o.mark)), ...both((s) => [paint(ell([0.034 * s, y + 0.19, -0.004], [0.022, 0.08, 0.026], d2))]), paint(ell([0, y + 0.19, -0.048], [0.01, 0.08, 0.014], d2)),
      ...both((s) => [0, 1, 2].flatMap((i) => chain([[0.1 * s, y - 0.12, 0.1 - i * 0.09], [0.25 * s, y - 0.16, 0.16 - i * 0.15], [0.21 * s, y - 0.4, 0.13 - i * 0.2]], 0.026, 0.009, o.d, 0.01))), ...(o.em ?? [])] },
    { at: [0, y + 0.02, 0.16], parent: 0, prims: [ell([0, y + 0.03, 0.25], [0.115, 0.105, 0.1], o.c, 0.03), ...both((s) => [ell([0.082 * s, y + 0.045, 0.29], [0.052, 0.056, 0.05], DK, 0.004), ell([0.088 * s, y + 0.05, 0.3], [0.046, 0.05, 0.045], o.eye, 0.002), ell([0.1 * s, y + 0.07, 0.335], [0.011, 0.011, 0.008], "#ffffff", 0),
      // antena de pluma
      ...chain([[0.045 * s, y + 0.12, 0.3], [0.15 * s, y + 0.25, 0.4], [0.3 * s, y + 0.3, 0.42]], 0.014, 0.006, o.d, 0.006), ...[0, 1, 2, 3, 4, 5].map((i) => { const u = i / 5, x = (0.09 + u * 0.2) * s, yy = y + 0.17 + Math.sin(u * 1.5) * 0.13, z = 0.35 + u * 0.07; return cone([x, yy, z], [x + 0.02 * s, yy - 0.075 * (1.1 - u * 0.6), z + 0.06], 0.0085, 0.002, o.l, 0.003); })]),
      ...chain([[0, y - 0.03, 0.33], [0, y - 0.1, 0.37], [0, y - 0.08, 0.33]], 0.013, 0.008, d2, 0.004)] },
    { at: [0, y - 0.03, -0.16], parent: 0, prims: [0, 1, 2, 3, 4, 5].map((i) => { const u = i / 5; return ell([0, y - 0.03 - i * 0.022, -0.2 - i * 0.085], [0.145 * (1 - u * 0.55), 0.135 * (1 - u * 0.55), 0.07], i % 2 ? o.d : o.l, 0.012); }) },
  ];
  // asa de cima larga, asa de baixo redonda; o contorno é puído, como lençol velho
  const CIMA: [number, number][] = [[0.12, 0.09], [0.5, 0.26], [0.86, 0.3], [1.04, 0.2], [0.98, 0.1], [1.02, 0.0], [0.92, -0.08], [0.93, -0.18], [0.78, -0.22], [0.52, -0.23], [0.24, -0.16]], BAIXO: [number, number][] = [[0.1, 0.02], [0.4, 0.04], [0.66, -0.06], [0.68, -0.2], [0.62, -0.26], [0.63, -0.38], [0.5, -0.42], [0.45, -0.52], [0.3, -0.5], [0.16, -0.34]];
  for (const s of [1, -1]) for (const j of [0, 1]) {
    const a: V3 = [0.09 * s, y + 0.1 - j * 0.02, 0.03 - j * 0.09], L = j ? 0.92 : 1.0, q = ([u, v]: [number, number], h = 0): V3 => [a[0] + L * u * s, a[1] + 0.07 * u + h, a[2] + v];
    bones.push({ at: a, parent: 0, prims: [
      ell(a, [0.03, 0.03, 0.04], o.d, 0.01), ...(j ? [[0.62, -0.08], [0.6, -0.3], [0.4, -0.45]] : [[0.98, 0.21], [0.95, 0.0], [0.82, -0.18]]).map((e) => cone(q([0.05, 0]), q(e as [number, number], 0.004), 0.013, 0.005, o.wd, 0.005)),
      // olho falso: aro escuro, miolo claro, pupila
      ell(q(j ? [0.42, -0.2] : [0.64, 0.05], 0.004), [j ? 0.1 : 0.125, 0.008, j ? 0.1 : 0.115], o.wd, 0.002), ell(q(j ? [0.42, -0.2] : [0.64, 0.05], 0.008), [j ? 0.068 : 0.086, 0.009, j ? 0.068 : 0.08], o.mark, 0.002), ell(q(j ? [0.42, -0.2] : [0.64, 0.05], 0.013), [j ? 0.03 : 0.04, 0.009, j ? 0.03 : 0.038], d2, 0.001),
      // costura e franja da mortalha que ela comeu
      ...[0, 1, 2, 3].map((i) => { const e = (j ? BAIXO : CIMA)[4 + i], b = q(e); return cone(b, [b[0] + 0.03 * s, b[1] - 0.09 - (i % 2) * 0.05, b[2] - 0.03], 0.014, 0.003, o.wing, 0.004); }),
    ], sheet: { pts: [a, ...(j ? BAIXO : CIMA).map((e) => q(e))], color: o.wing, back: mistura(o.wing, o.wd, 0.35) } });
  }
  const pl = [o.c, o.d, o.l, mistura(o.c, o.d, 0.5)];
  return base({ bones, top: y + 0.42, scale: o.scale ?? 1, stride: 1.3, lean: 0.3, voxel: o.voxel ?? 0.0125, pele: pl, dorso: 0.1, tex: (h) => (pl.includes(h) ? 12 : 0), pelo: { cols: [o.c, o.l], n: 90, len: 0.08, r: 0.0125, flow: [0, 0.1, -1], ossos: [0, 1], sai: 0.6, cor: [o.l, pl[3]] }, anat: anatVespa({ y, ab: [0, y - 0.03, -0.16], fim: [0, y - 0.16, -0.68], perY: y - 0.13 }), anim: gestoAr({ tipo: "mariposa", ritmo: o.bate ?? 13, ataque: "morde", alto: y, grosso: 0.18 }) });
}
export const INSETOS: Record<string, () => Def> = {
  "traca-mortalha": () => moth({ c: "#8a7a66", d: "#4e4238", l: "#d8ccb4", wing: "#cfc4ac", wd: "#6e5e4c", mark: "#e8dcc0", eye: "#3a5a8a", scale: 0.92, bate: 17 }),
  "vespa-trigal": () => flyer({ c: "#f0b83a", d: "#4a2f1c", l: "#f8e0a0", eye: "#ff7a4a", wing: "#e8f4ff", sting: "ferrao", stripe: true, scale: 0.92 }),
  "vespa-gigante": () => flyer({ c: "#e0582a", d: "#241a2a", l: "#f0a04a", eye: "#a8ff5a", wing: "#ffe0b0", sting: "ferrao", stripe: true, ab: [0.2, 0.42], scale: 1.28 }),
  mosquito: () => flyer({ c: "#8a7a9a", d: "#3e3550", l: "#c8b0c0", eye: "#ff4a6a", wing: "#d8e8f0", sting: "tromba", ab: [0.12, 0.36], scale: 1.05 }),
  "aranha-gigante": () => spider({ c: "#5a4a68", d: "#2e2438", l: "#8a789a", mark: "#a8e04a", mk: "faixa", hairy: true, scale: 1.4 }),
  "viuva-cinza": () => spider({ c: "#8f929e", d: "#3a3c48", l: "#b8bcc8", mark: "#e03a3a", eye: "#ff6a5a", ab: [0.36, 0.36, 0.36], mk: "ampulheta", thin: 0.72, scale: 1.22 }),
  "aranha-papagaio": () => spider({ c: "#2f9a5a", d: "#1a4a3a", l: "#f0c83a", mark: "#e0483a", eye: "#fff0a0", ab: [0.28, 0.25, 0.32], mk: "penas", scale: 1.3 }),
  escorpiao: () => scorpion({ c: "#e8dcc4", d: "#b89a74", l: "#f8f2e2", eye: "#ff8a3a" }),
  caranguejo: () => crab({ c: "#c8604a", d: "#7f3a30", l: "#f0c0a0", eye: "#fff4d0", rock: "#8a8f94", scale: 1.25 }),
  "caranguejo-carniceiro": () => crab({ c: "#6a5a7a", d: "#3a2e48", l: "#b8a4c0", eye: "#a8ff8a", bone: true, scale: 1.35 }),
  "besouro-brasa": () => beetle({ c: "#3a2e30", d: "#1f1719", l: "#7a5648", eye: "#ffd84a", horn: "chifre", seams: "#ff7a1a" }),
  tenaz: () => beetle({ c: "#7a8494", d: "#454e5c", l: "#c0ccd8", eye: "#ffa83a", horn: "tenaz", long: 1.25 }),
};

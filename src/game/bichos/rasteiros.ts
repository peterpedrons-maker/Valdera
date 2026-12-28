import { LEAN_BEAST } from "../stance";
import { carve, cone, ell, paint, ring, type Prim } from "../sculpt";
import { lerp, sm, solta, sorte } from "./gestos4";
import { anatCobra, gestoCobra, gestoSapo } from "./gestosChao";
import { andaPatas, anatPatas, type Pata } from "./gestosPatas";
import type { AnatL } from "./juntas";
import { DK, E, IV, PI, abs, both, chain, cos, entre, eyes, glowEyes, max, min, mistura, sin, type Bone, type Def, type Pose, type V3 } from "./base";

// ================================================================= rasteiros: cobra, lagarto, sapo, foca e gente do mar
const base = (o: Partial<Def> & Pick<Def, "bones" | "anim">): Def => ({ voxel: 0.018, blend: 0.08, top: 0.9, scale: 1.15, lean: LEAN_BEAST, stride: 1, tex: () => 0, ...o });
const fall = ({ st, k, root, t }: Pose, roll: number, lift: number, jump = 0.4) => {
  root.position.set(0, st === "dead" ? lift * k : 0, st === "strike" ? jump * sin(k * PI) : st === "windup" ? -0.12 * k : 0);
  root.rotation.set(0, st === "hit" ? 0.3 * (1 - k) : 0, st === "dead" ? roll * k : 0);
  void t;
};

interface SnakeO { c: string; d: string; l: string; eye: string; r?: number; len?: number; up?: number; mark?: "losango" | "anel" | "faixa"; hood?: boolean; fin?: string; head?: Prim[]; glow?: boolean; fang?: boolean; plume?: string[]; scale?: number; mouth?: string }
// corpo de cobra: o pescoço erguido e a cauda ondulando no chão
function snake(o: SnakeO): Def {
  const r = o.r ?? 0.1, up = o.up ?? 0.55, n = 5, L = o.len ?? 0.3, bones: Bone[] = [];
  const neck: V3[] = [[0, r, 0], [0, r + up * 0.45, 0.08], [0, r + up, 0.02]];
  const skinOf = (a: V3, b: V3, ra: number, rb: number, i: number): Prim[] => {
    const m: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    const q = [0.2, 0.5, 0.8].map((t) => entre(a, b, t));
    return [cone(a, b, ra, rb, o.c, 0.04), ...(i > 1 || i === 0 ? q.map((v) => paint(ell([v[0], v[1] - ra * 0.92, v[2]], [ra * 0.8, ra * 0.4, L * 0.13], o.l))) : []), ...(o.mark === "anel" ? [paint(ell(m, [ra * 1.6, ra * 1.6, L * 0.17], i % 2 ? o.d : o.l))] : o.mark === "losango" ? [paint(ell([m[0], m[1] + ra * 0.95, m[2]], [ra * 0.62, ra * 0.7, L * 0.3], o.d)), paint(ell([m[0], m[1] + ra * 0.98, m[2]], [ra * 0.3, ra * 0.7, L * 0.15], o.l))] : o.mark === "faixa" ? [paint(ell([m[0], m[1] + ra, m[2]], [ra * 0.4, ra * 0.6, L * 0.7], o.d))] : []), ...(o.fin ? [cone([a[0], a[1] + ra * 0.6, a[2]], [m[0], m[1] + ra * 1.9, m[2] - 0.05], ra * 0.5, 0.008, o.fin, 0.02)] : [])];
  };
  bones.push({ at: neck[0], parent: -1, prims: [ell(neck[0], [r * 1.05, r, r * 1.1], o.c, 0.04), ...skinOf(neck[0], neck[1], r, r * 0.94, 0), paint(cone([0, r, r], [0, r + up * 0.45, 0.08 + r], r * 0.7, r * 0.7, o.l, 0))] });
  bones.push({ at: neck[1], parent: 0, prims: [...skinOf(neck[1], neck[2], r * 0.94, r * 0.86, 1), paint(cone([0, neck[1][1], 0.08 + r], [0, neck[2][1], r], r * 0.6, r * 0.6, o.l, 0)), ...(o.hood ? both((s) => [ell([r * 1.0 * s, neck[2][1] - 0.1, 0.02], [r * 1.1, 0.19, r * 0.42], o.c, 0.03), paint(ell([r * 1.2 * s, neck[2][1] - 0.08, 0.09], [r * 0.5, 0.09, 0.05], o.d))]) : [])] });
  const H: V3 = [0, neck[2][1] + 0.05, 0.1], hr = r * 1.35;
  bones.push({ at: neck[2], parent: 1, prims: [ell(H, [hr, hr * 0.78, hr * 1.35], o.c, 0.04), paint(ell([0, H[1] - hr * 0.6, H[2] + 0.04], [hr, hr * 0.35, hr * 1.4], o.mouth ?? o.l)), paint(ell([0, H[1] + hr * 0.75, H[2] - 0.03], [hr * 0.6, hr * 0.4, hr * 1.1], o.d)), ...both((s) => [ell([hr * 0.5 * s, H[1] - hr * 0.12, H[2] + hr * 0.1], [hr * 0.62, hr * 0.5, hr * 0.85], o.c, 0.03), cone([hr * 0.34 * s, H[1] + hr * 0.62, H[2] + hr * 1.05], [hr * 0.82 * s, H[1] + hr * 0.6, H[2] + hr * 0.25], hr * 0.17, hr * 0.1, o.d, 0.01), paint(ell([hr * 0.24 * s, H[1] + hr * 0.12, H[2] + hr * 1.32], [hr * 0.09, hr * 0.07, hr * 0.12], DK)), paint(cone([hr * 0.3 * s, H[1] - hr * 0.3, H[2] + hr * 1.35], [hr * 1.02 * s, H[1] - hr * 0.2, H[2] + hr * 0.1], hr * 0.05, hr * 0.045, "#2a1216", 0))]), ...(o.glow ? glowEyes(hr * 0.68, H[1] + hr * 0.3, H[2] + hr * 0.75, r * 0.34, o.eye) : eyes(hr * 0.62, H[1] + hr * 0.38, H[2] + hr * 0.75, r * 0.38, o.eye, o.d, DK, true)), paint(ell([0, H[1] - hr * 0.52, H[2] + hr * 0.7], [hr * 0.5, hr * 0.3, hr * 0.75], "#7a2236")), ...both((s) => [...(o.fang === false ? [] : [cone([hr * 0.4 * s, H[1] - hr * 0.45, H[2] + hr * 1.05], [hr * 0.4 * s, H[1] - hr * 1.25, H[2] + hr * 1.1], r * 0.16, 0.002, IV, 0.004)])]), ...(o.plume ?? []).map((c, i, a) => { const q = ((i / (a.length - 1)) * 2 - 1) * 1.5; return cone([sin(q) * hr * 0.6, H[1] + hr * 0.4, H[2] - 0.06], [sin(q) * hr * 2.6, H[1] + hr * 0.4 + cos(q) * hr * 2.4, H[2] - 0.22], r * 0.42, r * 0.1, c, 0.015); }), ...(o.head ?? []).map((p) => p)] });
  const jy = H[1] - hr * 0.62, lz = H[2] + hr * 1.25;
  const mand: Prim[] = [ell([0, jy, H[2] + hr * 0.42], [hr * 0.7, hr * 0.26, hr * 0.98], o.l, 0.03), cone([0, jy, H[2] + hr * 0.7], [0, jy + hr * 0.04, H[2] + hr * 1.4], hr * 0.42, hr * 0.26, o.l, 0.04), paint(ell([0, jy + hr * 0.26, H[2] + hr * 0.7], [hr * 0.46, hr * 0.14, hr * 0.8], "#9a2c40")), ...both((s) => [cone([hr * 0.3 * s, jy + hr * 0.1, H[2] + hr * 1.25], [hr * 0.28 * s, jy + hr * 0.42, H[2] + hr * 1.3], r * 0.09, 0.002, IV, 0.002), cone([0, jy + hr * 0.2, lz + 0.1], [0.045 * s, jy + hr * 0.3, lz + 0.18], 0.0095, 0.003, "#e0405a", 0.002)]), cone([0, jy + hr * 0.2, H[2] + hr * 0.5], [0, jy + hr * 0.2, lz + 0.1], 0.014, 0.0095, "#e0405a", 0.003)], pts: V3[] = [[0, r, 0]];
  let at: V3 = [0, r, 0];
  for (let i = 0; i < n; i++) {
    const b: V3 = [0, r * (1 - i * 0.14), at[2] - L], ra = r * (1.05 - i * 0.16), rb = i === n - 1 ? 0.012 : r * (1.05 - (i + 1) * 0.16);
    bones.push({ at, parent: i ? bones.length - 1 : 0, prims: skinOf(at, b, ra, rb, i) });
    at = b, pts.push(b);
  }
  return base({ bones, top: H[1] + hr + (o.plume ? 0.15 : 0), scale: o.scale ?? 1.2, blend: r * 1.4, k: 0.03, voxel: max(0.0118, r * 0.135), pele: [o.c, o.d, o.l], dorso: 0.2, tex: (h) => ([o.c, o.d, o.l].includes(h) ? 15 : 0), stride: L * 3.4, anat: anatCobra({ nk: neck, r, cauda: pts, H, mand, at: [0, jy + hr * 0.12, H[2] - hr * 0.35] }), anim: gestoCobra({ n, up, r, peso: r / 0.1, verme: o.fang === false }) });
}

interface LizO { c: string; d: string; l: string; eye: string; L?: number; W?: number; H?: number; sn?: number; crest?: string; plates?: string; tail?: number; glow?: string; glowEye?: boolean; spots?: string; extra?: Prim[]; head?: Prim[]; scale?: number; alpha?: number; frill?: string; teeth?: boolean }
// pernas abertas pros lados, barriga perto do chão, cauda comprida
export function lizard(o: LizO): Def {
  const L = o.L ?? 0.36, W = o.W ?? 0.19, H = o.H ?? 0.13, y = 0.19 + H * 0.4, sn = o.sn ?? 0.2, hz = L + 0.14, bones: Bone[] = [
    { at: [0, y, -L * 0.4], parent: -1, prims: [ell([0, y, 0], [W, H, L], o.c, 0.06), ...both((s) => [ell([W * 0.62 * s, y + H * 0.05, L * 0.55], [W * 0.5, H * 0.85, L * 0.32], o.c, 0.05), ell([W * 0.6 * s, y + H * 0.05, -L * 0.6], [W * 0.52, H * 0.85, L * 0.32], o.c, 0.05), ...[0, 1, 2, 3, 4, 5, 6].map((i) => ell([W * 0.38 * s, y + H * 0.93, L * 0.85 - i * L * 0.28], [W * 0.11, H * 0.17, L * 0.1], o.d, 0.01))]), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => cone([0, y + H * 0.92, L * 0.9 - i * L * 0.25], [0, y + H * 1.16, L * 0.78 - i * L * 0.25], W * 0.13, W * 0.02, o.d, 0.012)), paint(ell([0, y - H * 0.95, 0], [W, H * 0.6, L * 1.1], o.l)), ...(o.crest ? [0, 1, 2, 3, 4].map((i) => cone([0, y + H * 0.8, L * 0.7 - i * L * 0.36], [0, y + H * 0.8 + 0.15, L * 0.55 - i * L * 0.36], 0.05, 0.006, o.crest!, 0.015)) : []), ...(o.plates ? [0, 1, 2, 3].flatMap((i) => both((s) => [ell([W * 0.42 * s, y + H * 0.8, L * 0.6 - i * L * 0.4], [0.075, 0.055, 0.085], o.plates!, 0.006)])) : []), ...(o.spots ? Array.from({ length: 8 }, (_, i) => paint(ell([sin(i * 2.4) * W * 0.85, y + H * 0.7, L * 0.8 - i * L * 0.23], [0.045, 0.07, 0.05], o.spots!))) : []), ...(o.extra ?? [])] },
    { at: [0, y + 0.02, L * 0.85], parent: 0, prims: [cone([0, y, L * 0.7], [0, y + 0.06, hz], W * 0.62, W * 0.62, o.c, 0.05), ell([0, y + 0.07, hz + 0.02], [W * 0.78, W * 0.6, W * 0.8], o.c, 0.04), cone([0, y + 0.05, hz + 0.05], [0, y + 0.01, hz + 0.1 + sn], W * 0.58, W * 0.36, o.c, 0.04), paint(ell([0, y - 0.03, hz + 0.1 + sn * 0.5], [W, 0.055, 0.14 + sn], o.l)), ...both((s) => [ell([W * 0.46 * s, y + 0.07 + W * 0.36, hz + 0.02], [W * 0.32, W * 0.26, W * 0.38], o.c, 0.025), ell([W * 0.5 * s, y - 0.0, hz - 0.02], [W * 0.4, W * 0.4, W * 0.55], o.c, 0.04), paint(cone([W * 0.2 * s, y + 0.004, hz + 0.1 + sn + W * 0.3], [W * 0.62 * s, y + 0.02, hz + 0.04], 0.008, 0.007, "#2a1216", 0)), ell([W * 0.17 * s, y + 0.05, hz + 0.1 + sn + W * 0.12], [W * 0.14, W * 0.13, W * 0.18], o.c, 0.012), ...[0, 1, 2, 3].map((i) => ell([W * (0.34 - i * 0.045) * s, y + 0.06 + W * (0.4 - i * 0.07), hz + 0.12 + sn * i * 0.24], [W * 0.09, W * 0.07, W * 0.12], o.d, 0.01))]), ...(o.glowEye ? glowEyes(W * 0.48, y + 0.07 + W * 0.46, hz + 0.05, W * 0.2, o.eye) : eyes(W * 0.46, y + 0.07 + W * 0.45, hz + 0.05, W * 0.24, o.eye, o.d, DK, true)), ...both((s) => [ell([W * 0.16 * s, y + 0.045, hz + 0.1 + sn + W * 0.3], [0.014, 0.014, 0.012], DK, 0.002), ...(o.teeth === false ? [] : [0, 1, 2].map((i) => cone([W * (0.46 - i * 0.05) * s, y + 0.0, hz + 0.12 + sn * (0.25 + i * 0.34)], [W * (0.48 - i * 0.05) * s, y - 0.06, hz + 0.12 + sn * (0.25 + i * 0.34)], 0.018, 0.003, IV, 0.004)))]), ...(o.frill ? Array.from({ length: 7 }, (_, i) => { const a = ((i / 6) * 2 - 1) * 1.8; return cone([sin(a) * W * 0.5, y + 0.07 + cos(a) * W * 0.3, hz - 0.04], [sin(a) * W * 1.7, y + 0.1 + cos(a) * W * 1.5, hz - 0.16], 0.055, 0.02, i % 2 ? o.frill! : o.d, 0.015); }) : []), ...(o.head ?? [])] },
  ];
  const patas: Pata[] = [];
  for (const f of [true, false]) for (const s of [1, -1]) {
    const a: V3 = [W * 0.8 * s, y, (f ? 0.6 : -0.62) * L], b: V3 = [W * 1.75 * s, y + 0.03, a[2] + (f ? 0.03 : -0.04)], c: V3 = [W * 1.95 * s, 0.03, b[2] + 0.05], p = bones.length, dl = Math.hypot(c[0] - a[0], c[2] - a[2]);
    patas.push({ u: p, l: p + 1, hip: a, kn: b, ft: c, d: [(c[0] - a[0]) / dl, 0, (c[2] - a[2]) / dl], s, j: f ? 0 : 1 });
    bones.push({ at: a, parent: 0, prims: [cone(a, b, W * 0.42, W * 0.32, o.c, 0.03)] }, { at: b, parent: p, prims: [ell(b, [W * 0.32, W * 0.3, W * 0.32], o.c, 0.02), cone(b, c, W * 0.3, W * 0.21, o.c, 0.02), ell([c[0], 0.03, c[2] + W * 0.1], [W * 0.3, 0.032, W * 0.32], o.c, 0.015), ...[-1.5, -0.5, 0.5, 1.5].flatMap((i) => { const m: V3 = [c[0] + i * W * 0.24, 0.032, c[2] + W * (0.62 - abs(i) * 0.06)]; return [cone([c[0] + i * W * 0.1, 0.035, c[2] + W * 0.15], m, W * 0.13, W * 0.1, o.d, 0.008), cone(m, [m[0] + i * W * 0.08, 0.008, m[2] + W * 0.26], W * 0.075, 0.002, IV, 0.004)]; })] });
  }
  const T = o.tail ?? 0.75, t0: V3 = [0, y - 0.01, -L * 0.85], ti = bones.length;
  for (let i = 0; i < 3; i++) { const a: V3 = [0, t0[1] - i * 0.03, t0[2] - (i * T) / 3], b: V3 = [0, t0[1] - (i + 1) * 0.03, t0[2] - ((i + 1) * T) / 3]; bones.push({ at: a, parent: i ? ti + i - 1 : 0, prims: [cone(a, b, W * (0.68 - i * 0.2), i === 2 ? 0.012 : W * (0.48 - i * 0.2), i % 2 ? o.d : o.c, 0.03), ...(o.crest ? [cone([0, a[1] + W * 0.4, a[2] - 0.05], [0, a[1] + W * 0.4 + 0.1, a[2] - 0.14], 0.04, 0.005, o.crest, 0.012)] : [])] }); }
  const pl = [o.c, o.d, o.l], pB: V3 = bones[0].at, pL: V3 = [0, y, -L * 0.02], pP: V3 = [0, y, L * 0.42], pontas = [0, 1, 2, 3].map((i): V3 => [0, t0[1] - i * 0.03, t0[2] - (i * T) / 3]), stride = W * 4.4 + L * 0.6;
  const mz = hz + 0.1 + sn, mand: Prim[] = [cone([0, y - 0.045, hz], [0, y - 0.05, mz], W * 0.5, W * 0.3, o.l, 0.03), paint(cone([0, y - 0.045 + W * 0.42, hz + 0.02], [0, y - 0.05 + W * 0.26, mz], W * 0.3, W * 0.16, "#9a2c40", 0)), cone([0, y - 0.03, hz + 0.04], [0, y - 0.035, hz + 0.08 + sn * 0.7], W * 0.2, W * 0.14, "#c84a5a", 0.01), ...(o.teeth === false ? [] : both((s) => [0, 1, 2, 3].map((i) => cone([W * (0.4 - i * 0.05) * s, y - 0.03, hz + 0.1 + sn * (0.2 + i * 0.26)], [W * (0.42 - i * 0.05) * s, y + 0.03, hz + 0.1 + sn * (0.2 + i * 0.26)], 0.015, 0.002, IV, 0.003))))];
  const anat = anatPatas(patas, {
    fino: 0.75, novos: [{ nome: "lombo", at: pL, pai: 0 }, { nome: "peito", at: pP, pai: "lombo" }, { nome: "mand", at: [0, y - 0.01, hz - W * 0.25], pai: 1, prims: mand, dono: -2 }, ...[0, 1, 2].map((i) => ({ nome: "r" + i, at: [0, (pontas[i][1] + pontas[i + 1][1]) / 2, (pontas[i][2] + pontas[i + 1][2]) / 2] as V3, pai: ti + i }))],
    filhos: [[1, "peito"], [patas[0].u, "peito"], [patas[1].u, "peito"], [ti + 1, "r0"], [ti + 2, "r1"]],
    pesos: (J, g, _x, _y, z) => {
      if (g === 0) { const a = sm((z - pB[2] - 0.02) / (pP[2] - pB[2]) / 0.5), b2 = sm((z - pL[2]) / (pP[2] - pL[2])); return [[0, 1 - a], [J.lombo, a * (1 - b2)], [J.peito, a * b2]]; }
      if (g >= ti && g < ti + 3) { const a = pontas[g - ti][2], b2 = pontas[g - ti + 1][2], q = sm(((z - a) / (b2 - a) - 0.2) / 0.6); return [[g, 1 - q], [J["r" + (g - ti)], q]]; }
      return null;
    },
  }, 0.72);
  return base({ bones, top: y + 0.3, scale: o.scale ?? 1.25, k: 0.03, glow: o.glow, alpha: o.alpha, voxel: 0.0145, pele: pl, dorso: 0.2, tex: (h) => (pl.includes(h) || h === o.plates ? 15 : 0), stride, anat, anim: (p) => {
    const { t, st, k, B } = p, J = p.J!, qL = B[J.lombo], qP = B[J.peito], c = p.phase, mov0 = sm(p.run / 0.14), vi = max(-1, min(1, (p.vira ?? 0) / 4));
    // a coluna faz um S com a passada: garupa de um lado, ombro do outro, e a cauda continua a onda
    const S = sin(c) * mov0 * 0.24, U = B[0].userData as { g?: number }, rabo = (U.g ?? 0) % 3 === 2, l0 = (p.id ?? 0) % 2 ? 1 : -1, W0 = st === "windup" ? sm(k * 1.12) : 0, H0 = st === "strike" ? solta(k * 1.15) : 0, R0 = st === "recover" ? Math.exp(-(p.s ?? 0) * 5) : 0, vivo = st === "dead" ? 0 : 1, arq = rabo ? l0 * (0.4 * W0 - (st === "strike" ? 0.5 * H0 : 0)) : 0;
    E(qL, 0.03 * W0, (-S * 1.1 + vi * 0.1 + arq) * vivo), E(qP, -0.12 * W0 + 0.1 * H0, (-S * 1.0 + vi * 0.14 + arq) * vivo);
    const elos = (q: Pata) => q.j === 0 ? [{ at: pB, q: B[0].quaternion }, { at: pL, q: qL.quaternion }, { at: pP, q: qP.quaternion }] : [{ at: pB, q: B[0].quaternion }];
    const r = andaPatas(p, patas, { stride, peso: W / 0.19, costas: H * 1.05 + (o.plates ? 0.05 : 0), ergue: 0, pulo: rabo ? 0.12 : 0.45, par: [0, 0.5, 0.5, 0], elos, corpo: (_r, m) => { m.ry += S * 1.15 * vivo; if (rabo) m.ry += l0 * (-0.35 * W0 + (st === "strike" ? -0.35 * (1 - H0) + 1.35 * H0 : 0) + 1.1 * R0); } }), { w, h, rec, dor, mov, morto, seg, l } = r, F = t + r.id, toa = st === "idle" || st === "wander" ? 1 : 0;
    const q = F / 2.4, n = Math.floor(q), olha = toa * (1 - mov) * lerp(sorte(n - 1, r.id) - 0.5, sorte(n, r.id) - 0.5, sm((q - n) * 6)), solm = toa * (1 - mov) * max(0, sin(F * 0.6)) ** 6;
    E(B[1], -0.42 * w + (st === "strike" ? -0.42 * (1 - h) - 0.16 * h : 0) + 0.04 * sin(F * 1.6) - 0.25 * solm - 0.35 * dor + 0.25 * morto, (S * 1.0 - vi * 0.1) * vivo + olha * 1.1 + 0.12 * sin(t * 26) * rec * (rabo ? 0 : 1) + 0.4 * l * morto, 0.1 * olha);
    const boca = (rabo ? 0.4 : 1) * (0.85 * sm((k - 0.25) / 0.3) * W0 + (st === "strike" ? (k < 0.4 ? 0.95 : 0.95 * (1 - sm((k - 0.4) / 0.14))) : 0)) + 0.45 * solm + 0.05 + (st === "chase" ? 0.18 : 0) + 0.6 * dor + morto * (0.25 + 0.5 * max(0, sin(seg * 9)) * Math.exp(-seg * 2));
    E(B[J.mand], min(1, boca) * 0.72);
    for (let i = 0; i < 6; i++) {
      const b = B[i % 2 ? J["r" + (i >> 1)] : ti + (i >> 1)], ond = 0.2 * sin(c - 1.2 - i * 0.62) * mov + 0.07 * sin(F * 1.2 - i * 0.6) * (1 - morto), ch = rabo ? l0 * (0.34 * w - (st === "strike" ? -0.34 * (1 - h) + 0.5 * sin(PI * min(1, k * 1.2 + 0.1 - i * 0.05)) : 0) - 0.2 * rec) : 0.12 * l0 * w - 0.12 * l0 * h;
      E(b, 0.02 * sin(F * 1.7 - i) + 0.06 * w - 0.03 * morto, ond + ch * (0.7 + i * 0.12) - vi * 0.12 + morto * l * (0.14 + 0.3 * sin(seg * 14 - i) * Math.exp(-seg * 3)));
    }
  } });
}
export interface SealO { c: string; d: string; l: string; eye: string; tusk?: boolean; spots?: string; whisk?: boolean; scale: number; fat?: number; fringe?: string }
export function seal(o: SealO): Def {
  const f = o.fat ?? 1, bones: Bone[] = [
    { at: [0, 0.25, 0], parent: -1, prims: [ell([0, 0.3, 0.05], [0.27 * f, 0.25 * f, 0.36], o.c, 0.08), ell([0, 0.42, 0.26], [0.22 * f, 0.24 * f, 0.2], o.c, 0.1), paint(ell([0, 0.25, 0.3], [0.24 * f, 0.25, 0.22], o.l)), paint(ell([0, 0.58, -0.02], [0.18, 0.12, 0.4], o.d)), ...(o.spots ? Array.from({ length: 10 }, (_, i) => paint(ell([sin(i * 2.4) * 0.24, 0.44 + cos(i * 1.7) * 0.08, 0.25 - i * 0.075], [0.035, 0.035, 0.035], o.spots!))) : [])] },
    { at: [0, 0.56, 0.32], parent: 0, prims: [cone([0, 0.5, 0.28], [0, 0.66, 0.38], 0.19 * f, 0.15 * f, o.c, 0.07), ell([0, 0.7, 0.42], [0.165 * f, 0.145 * f, 0.16], o.c, 0.05), ...both((s) => [ell([0.055 * s * f, 0.645, 0.56], [0.075 * f, 0.062 * f, 0.062], o.l, 0.02), ...(o.tusk ? chain([[0.06 * s, 0.61, 0.58], [0.075 * s, 0.42, 0.62], [0.06 * s, 0.25, 0.58]], 0.036, 0.008, IV) : [cone([0.03 * s, 0.6, 0.58], [0.03 * s, 0.53, 0.59], 0.016, 0.003, IV, 0.004)]), ...(o.whisk === false ? [] : [-1, 0, 1].map((i) => cone([0.09 * s, 0.645 + i * 0.018, 0.585], [0.24 * s, 0.63 + i * 0.05, 0.6], 0.007, 0.004, "#fbf5e8", 0.002)))]), ell([0, 0.69, 0.585], [0.042, 0.03, 0.03], DK, 0.006), ...eyes(0.085 * f, 0.745, 0.53, 0.038, o.eye, o.d), ...(o.fringe ? [ell([0, 0.83, 0.42], [0.12, 0.05, 0.12], o.fringe, 0.02)] : [])] },
  ];
  for (const s of [1, -1]) bones.push({ at: [0.2 * f * s, 0.24, 0.2], parent: 0, prims: [cone([0.2 * f * s, 0.24, 0.2], [0.46 * f * s, 0.05, 0.24], 0.085, 0.05, o.d, 0.03), ell([0.5 * f * s, 0.04, 0.26], [0.12, 0.03, 0.09], o.d, 0.02)] });
  bones.push({ at: [0, 0.22, -0.22], parent: 0, prims: [cone([0, 0.26, -0.2], [0, 0.14, -0.56], 0.2 * f, 0.1, o.c, 0.06)] }, { at: [0, 0.13, -0.55], parent: 4, prims: both((s) => [ell([0.1 * s, 0.1, -0.68], [0.1, 0.028, 0.15], o.d, 0.02)]) });
  for (const s of [1, -1]) bones[1].prims.push(ell([0.07 * s * f, 0.78, 0.5], [0.05, 0.03, 0.05], o.d, 0.015), ...[0, 1, 2].map((i) => paint(ell([(0.05 + i * 0.022) * s * f, 0.64 - (i % 2) * 0.02, 0.615 - i * 0.012], [0.006, 0.006, 0.012], o.d))));
  for (const z of [0.12, 0.2, 0.28]) bones[0].prims.push(carve(ring([0, 0.4 + z * 0.3, z], 0.3 * f, 0.008, o.c), 0.02));
  const pl = [o.c, o.d, o.l];
  return base({ bones, top: 0.95, scale: o.scale, k: 0.04, voxel: 0.0165, pele: pl, dorso: 0.2, tex: (h) => (pl.includes(h) ? 14 : 0), anim: (p) => {
    const { t, phase, run, st, k, B, root } = p, s = sin(phase * 1.4), dead = st === "dead", w = st === "windup" ? sm(k * 1.12) : 0, h = st === "strike" ? k : 0;
    E(B[0], -s * 0.1 * run - 0.35 * w + 0.35 * h), E(B[1], s * 0.12 * run - 0.3 * w + 0.45 * h + sin(t * 1.5) * 0.06 + (dead ? 0.3 * k : 0), sin(t * 0.8) * 0.3 * (1 - run));
    for (const [i, q] of [[2, 1], [3, -1]]) E(B[i], 0, q * (s * 0.5 * run - 0.3 * w), q * abs(s) * 0.2 * run);
    E(B[4], s * 0.22 * run + sin(t * 2) * 0.03), E(B[5], -s * 0.4 * run - 0.4 * w);
    fall(p, 1.5, 0.12, 0.35);
    if (!dead) root.position.y = abs(s) * 0.06 * run;
    if (st === "charge") E(B[0], 0.15), E(B[1], -0.2);
  } });
}
function frog(): Def {
  const c = "#6f9a3e", d = "#3e5a28", l = "#e8d89a", bones: Bone[] = [
    { at: [0, 0.22, 0], parent: -1, prims: [ell([0, 0.32, 0], [0.33, 0.27, 0.35], c, 0.08), paint(ell([0, 0.2, 0.2], [0.33, 0.22, 0.26], l)), ell([0, 0.27, 0.22], [0.26, 0.17, 0.15], l, 0.04), paint(ell([0, 0.6, -0.08], [0.2, 0.12, 0.3], d))] },
    { at: [0, 0.42, 0.16], parent: 0, prims: [ell([0, 0.45, 0.25], [0.29, 0.13, 0.19], c, 0.05), paint(ell([0, 0.385, 0.36], [0.4, 0.014, 0.2], "#5a2a2a")), ...both((s) => [ell([0.16 * s, 0.59, 0.24], [0.1, 0.1, 0.09], c, 0.03), ell([0.165 * s, 0.61, 0.295], [0.07, 0.075, 0.055], "#ffd84a", 0.004), paint(ell([0.165 * s, 0.61, 0.35], [0.06, 0.018, 0.04], DK)), ...chain([[0.13 * s, 0.68, 0.2], [0.2 * s, 0.77, 0.14], [0.3 * s, 0.76, 0.12]], 0.035, 0.008, IV)]), ring([0, 0.415, 0.435], 0.03, 0.01, "#e0b24a", 0.003)] },
  ];
  // braço em dois, perna em três: coxa pra frente, canela pra trás, pé comprido pra frente
  for (const s of [1, -1]) bones.push({ at: [0.2 * s, 0.25, 0.19], parent: 0, prims: [ell([0.22 * s, 0.24, 0.2], [0.085, 0.09, 0.09], c, 0.03), cone([0.21 * s, 0.24, 0.2], [0.34 * s, 0.16, 0.2], 0.075, 0.056, c, 0.03)] });
  for (const s of [1, -1]) bones.push({ at: [0.2 * s, 0.24, -0.18], parent: 0, prims: [ell([0.29 * s, 0.24, -0.06], [0.12, 0.13, 0.19], c, 0.05), cone([0.22 * s, 0.24, -0.16], [0.4 * s, 0.25, 0.1], 0.11, 0.075, c, 0.04), ell([0.4 * s, 0.25, 0.09], [0.075, 0.075, 0.075], d, 0.02)] });
  const novos: AnatL["novos"] = [
    { nome: "mand", at: [0, 0.36, 0.1], pai: 1, dono: -2, prims: [ell([0, 0.33, 0.24], [0.272, 0.062, 0.18], l, 0.03), paint(ell([0, 0.4, 0.26], [0.24, 0.03, 0.15], "#8a2c3c"))] }, { nome: "papo", at: [0, 0.27, 0.24], pai: 1, dono: -2, prims: [ell([0, 0.265, 0.29], [0.165, 0.085, 0.11], mistura(l, "#ffffff", 0.25), 0.03)] },
    { nome: "lingua", at: [0, 0.385, 0.2], pai: 1, dono: -2, prims: [cone([0, 0.385, 0.2], [0, 0.385, 1.3], 0.045, 0.03, "#e06a84", 0.01), ell([0, 0.385, 1.34], [0.075, 0.05, 0.08], "#f08aa0", 0.01)] },
    ...[1, -1].map((s, i) => ({ nome: "ante" + i, at: [0.34 * s, 0.16, 0.2] as V3, pai: 2 + i, prims: [ell([0.34 * s, 0.16, 0.2], [0.056, 0.056, 0.056], c, 0.02), cone([0.34 * s, 0.16, 0.2], [0.31 * s, 0.04, 0.32], 0.056, 0.042, c, 0.02), ...[-1, 0, 1].map((q) => cone([0.31 * s, 0.035, 0.32], [(0.31 + q * 0.085) * s, 0.02, 0.44], 0.034, 0.024, c, 0.01))], dono: 2 + i })),
    ...[1, -1].map((s, i) => ({ nome: "can" + i, at: [0.4 * s, 0.24, 0.1] as V3, pai: 4 + i, prims: [cone([0.4 * s, 0.24, 0.1], [0.38 * s, 0.075, -0.24], 0.075, 0.046, c, 0.02), paint(ell([0.45 * s, 0.17, -0.06], [0.05, 0.05, 0.07], d))], dono: 4 + i })),
    ...[1, -1].map((s, i) => ({ nome: "pes" + i, at: [0.38 * s, 0.075, -0.24] as V3, pai: "can" + i, prims: [ell([0.38 * s, 0.07, -0.24], [0.05, 0.05, 0.05], d, 0.015), cone([0.38 * s, 0.055, -0.24], [0.42 * s, 0.035, 0.05], 0.046, 0.05, d, 0.02), ...[-1, 0, 1].flatMap((q) => [cone([0.42 * s, 0.035, 0.04], [(0.43 + q * 0.095) * s, 0.02, 0.2], 0.038, 0.024, d, 0.01), ell([(0.43 + q * 0.095) * s, 0.022, 0.21], [0.03, 0.018, 0.03], d, 0.008)])], dono: "can" + i })),
  ];
  bones[0].prims.push(...Array.from({ length: 22 }, (_, i) => { const a = i * 2.4, q = 0.35 + (i % 6) * 0.11; return ell([sin(a) * 0.3 * q, 0.32 + 0.265 * Math.sqrt(max(0, 1 - q * q * 0.9)), -0.03 + cos(a) * 0.3 * q], [0.022 + (i % 3) * 0.008, 0.018, 0.022 + (i % 3) * 0.008], i % 3 ? d : c, 0.012); }));
  const pl = [c, d, l];
  return base({ bones, top: 0.8, scale: 1.25, k: 0.03, voxel: 0.0155, pele: pl, dorso: 0.18, tex: (h) => (pl.includes(h) ? 14 : 0), stride: 1.05, blend: 0.07, anat: { tipo: "livre", fino: 0.85, malha: [4, 5, "can0", "can1", "pes0", "pes1"], novos, pesos: () => (g) => [[g, 1]] }, anim: gestoSapo(0.55) });
}
function jelly(): Def {
  const bones: Bone[] = [{ at: [0, 0.5, 0], parent: -1, prims: [ell([0, 0.62, 0], [0.31, 0.23, 0.31], "#c07ae0", 0.03), ell([0, 0.52, 0], [0.33, 0.07, 0.33], "#f0b8f4", 0.02), paint(ell([0, 0.83, 0], [0.13, 0.08, 0.13], "#ffe0ff")), ...Array.from({ length: 6 }, (_, i) => paint(ell([sin(i * 1.047) * 0.24, 0.7, cos(i * 1.047) * 0.24], [0.05, 0.07, 0.05], "#ffe0ff"))), ...glowEyes(0.1, 0.58, 0.29, 0.042, "#2a1440")] }];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, q = (r: number, y: number): V3 => [sin(a) * r, y, cos(a) * r]; bones.push({ at: q(0.2, 0.47), parent: 0, prims: [...chain([q(0.2, 0.47), q(0.26, 0.33), q(0.22, 0.2)], 0.045, 0.03, i % 2 ? "#f0b8f4" : "#9a5ac0")] }, { at: q(0.22, 0.2), parent: bones.length, prims: chain([q(0.22, 0.2), q(0.3, 0.08), q(0.42, 0.03)], 0.03, 0.01, i % 2 ? "#f0b8f4" : "#9a5ac0") }); }
  return base({ bones, top: 0.95, scale: 1.2, glow: "#a040e0", alpha: 0.86, anim: (p) => {
    const { t, st, k, B, root } = p, w = st === "windup" ? sm(k * 1.12) : 0, h = st === "strike" ? sin(k * PI) : 0, b = sin(t * 2.6);
    B[0].scale.set(1 + b * 0.05 - w * 0.12 + h * 0.2, 1 - b * 0.08 + w * 0.2 - h * 0.2, 1 + b * 0.05 - w * 0.12 + h * 0.2);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, f = sin(t * 2.6 - 1 + i) * 0.22 - w * 0.5 + h * 1.1; E(B[1 + i * 2], -cos(a) * f, 0, sin(a) * f), E(B[2 + i * 2], -cos(a) * f * 0.8, 0, sin(a) * f * 0.8); }
    fall(p, 0.2, -0.3, 0.2);
    if (st !== "dead") root.position.y = 0.05 + b * 0.05; else B[0].scale.set(1.3, 1 - 0.7 * k, 1.3);
  } });
}
function starfish(): Def {
  const c = "#f0843a", d = "#b8482a", bones: Bone[] = [{ at: [0, 0.16, 0], parent: -1, prims: [ell([0, 0.19, 0], [0.26, 0.16, 0.26], c, 0.05), paint(ell([0, 0.36, 0], [0.13, 0.07, 0.13], "#ffd08a")), ...eyes(0.09, 0.3, 0.15, 0.05, "#fff4d0", d), cone([0, 0.33, 0], [0, 0.48, 0], 0.045, 0.004, "#fff0d0", 0.012)] }];
  for (let i = 0; i < 5; i++) { const a = PI + (i / 5) * 2 * PI, q = (r: number, y: number): V3 => [sin(a) * r, y, cos(a) * r]; bones.push({ at: q(0.18, 0.16), parent: 0, prims: [cone(q(0.15, 0.17), q(0.4, 0.13), 0.14, 0.095, c, 0.03), cone(q(0.28, 0.25), q(0.3, 0.4), 0.035, 0.003, "#fff0d0", 0.01)] }, { at: q(0.4, 0.13), parent: bones.length, prims: [cone(q(0.4, 0.13), q(0.66, 0.06), 0.095, 0.03, d, 0.02), cone(q(0.45, 0.2), q(0.49, 0.32), 0.03, 0.003, "#fff0d0", 0.008), cone(q(0.62, 0.08), q(0.76, 0.07), 0.024, 0.003, "#fff0d0", 0.006)] }); }
  return base({ bones, top: 0.55, scale: 1.25, anim: (p) => {
    const { t, phase, run, st, k, B, root } = p, w = st === "windup" ? sm(k * 1.12) : 0, h = st === "strike" ? k : 0;
    for (let i = 0; i < 5; i++) { const a = PI + (i / 5) * 2 * PI, f = max(0, sin(phase * 2 + i * 1.26)) * 0.35 * run + sin(t * 1.6 + i) * 0.05 + 0.7 * w - 0.1 * h; E(B[1 + i * 2], -cos(a) * f, 0, sin(a) * f), E(B[2 + i * 2], -cos(a) * f * 0.7, 0, sin(a) * f * 0.7); }
    fall(p, 0, 0, 0.1);
    root.rotation.y += st === "strike" ? k * PI * 1.2 : 0; if (st === "dead") root.rotation.x = 2.8 * k, root.position.y = 0.3 * k;
  } });
}
function octopus(): Def {
  const c = "#b0486a", d = "#6a2444", l = "#f0a8b8", bones: Bone[] = [{ at: [0, 0.36, 0], parent: -1, prims: [ell([0, 0.62, -0.08], [0.25, 0.29, 0.27], c, 0.06), ell([0, 0.4, 0.04], [0.24, 0.15, 0.22], c, 0.07), paint(ell([0, 0.86, -0.12], [0.16, 0.12, 0.2], d)), ...Array.from({ length: 6 }, (_, i) => paint(ell([sin(i * 2.4) * 0.22, 0.6 + (i % 3) * 0.1, -0.2 + cos(i) * 0.12], [0.045, 0.045, 0.045], l))), ...eyes(0.13, 0.5, 0.2, 0.062, "#ffe04a", d)] }];
  for (let i = 0; i < 6; i++) { const a = -1.9 + (i / 5) * 3.8, q = (r: number, y: number): V3 => [sin(a) * r, y, cos(a) * r]; bones.push({ at: q(0.18, 0.3), parent: 0, prims: [cone(q(0.15, 0.32), q(0.4, 0.1), 0.095, 0.08, c, 0.03)] }, { at: q(0.4, 0.1), parent: bones.length, prims: [...chain([q(0.4, 0.1), q(0.62, 0.06), q(0.78, 0.12), q(0.84, 0.25)], 0.078, 0.02, c), ...[0, 1, 2].map((j) => paint(ell(q(0.46 + j * 0.12, 0.13), [0.03, 0.04, 0.03], l)))] }); }
  return base({ bones, top: 0.98, scale: 1.3, k: 0.03, anim: (p) => {
    const { t, phase, run, st, k, B } = p, w = st === "windup" ? sm(k * 1.12) : 0, h = st === "strike" ? sin(k * PI) : 0;
    B[0].scale.set(1, 1 + sin(t * 2) * 0.03, 1), E(B[0], -0.2 * w + 0.25 * h);
    for (let i = 0; i < 6; i++) { const a = -1.9 + (i / 5) * 3.8, fr = i === 2 || i === 3 ? 1 : 0.3, f = sin(phase * 1.5 + i * 1.7) * 0.2 * run + sin(t * 1.7 + i * 1.3) * 0.1 + fr * (1.1 * w - 0.3 * h); E(B[1 + i * 2], -cos(a) * f, sin(t + i) * 0.1, sin(a) * f), E(B[2 + i * 2], -cos(a) * f * 0.9, sin(t * 1.3 + i) * 0.25, sin(a) * f * 0.9); }
    fall(p, 0.3, -0.2, 0.3);
    if (st === "dead") B[0].scale.set(1.15, 1 - 0.45 * k, 1.15);
  } });
}
function lanternfish(): Def {
  const c = "#3a4a6a", d = "#1e2840", bones: Bone[] = [
    { at: [0, 0.6, 0], parent: -1, prims: [ell([0, 0.6, 0], [0.26, 0.29, 0.33], c, 0.06), paint(ell([0, 0.38, 0.05], [0.24, 0.12, 0.3], "#8a9ac0")), paint(ell([0, 0.9, -0.05], [0.14, 0.12, 0.34], d)), ...[0, 1, 2, 3].map((i) => cone([0, 0.83 - i * 0.02, 0.05 - i * 0.12], [0, 1.03 - i * 0.04, -0.08 - i * 0.12], 0.045, 0.006, "#6a7aa8", 0.015)), ...eyes(0.15, 0.72, 0.22, 0.05, "#e8f4ff", d), ...both((s) => [ell([0.31 * s, 0.55, -0.05], [0.1, 0.025, 0.09], "#6a7aa8", 0.01)]), ...chain([[0, 0.86, 0.16], [0, 1.12, 0.3], [0, 1.1, 0.55]], 0.024, 0.014, d), paint(ell([0, 0.55, 0.34], [0.2, 0.08, 0.1], "#5a1a34")), ...[-2, -1, 0, 1, 2].map((i) => cone([i * 0.065, 0.62, 0.32 - abs(i) * 0.02], [i * 0.068, 0.52, 0.35 - abs(i) * 0.02], 0.02, 0.002, IV, 0.003))] },
    { at: [0, 0.5, 0.05], parent: 0, prims: [ell([0, 0.42, 0.2], [0.21, 0.075, 0.17], c, 0.03), ...[-2, -1, 0, 1, 2].map((i) => cone([i * 0.07, 0.46, 0.35 - abs(i) * 0.025], [i * 0.074, 0.59, 0.38 - abs(i) * 0.025], 0.022, 0.002, IV, 0.004))] },
    { at: [0, 1.08, 0.57], parent: 0, prims: [ell([0, 1.05, 0.58], [0.075, 0.08, 0.075], "#fff08a", 0.006)] },
    { at: [0, 0.6, -0.3], parent: 0, prims: [cone([0, 0.6, -0.26], [0, 0.6, -0.42], 0.11, 0.05, c, 0.03), ell([0, 0.72, -0.54], [0.022, 0.14, 0.1], "#6a7aa8", 0.012), ell([0, 0.5, -0.54], [0.022, 0.12, 0.09], "#6a7aa8", 0.012)] },
  ];
  return base({ bones, top: 1.2, scale: 1.2, lean: 0.34, anim: (p) => {
    const { t, st, k, B, root } = p, dead = st === "dead", w = st === "windup" ? sm(k * 1.12) : 0, h = st === "strike" ? k : 0;
    E(B[1], 0.12 + sin(t * 2) * 0.06 + 0.75 * w + (h ? 0.7 * (1 - h) : 0)), E(B[2], sin(t * 2.2) * 0.2), E(B[3], 0, sin(t * 6) * 0.45);
    fall(p, 1.5, 0, 0.55); root.position.y = dead ? -0.35 * k : sin(t * 1.8) * 0.06; root.rotation.x = -0.25 * w;
  } });
}
function slime(): Def {
  const c = "#7ad84a", bones: Bone[] = [{ at: [0, 0.02, 0], parent: -1, prims: [ell([0, 0.26, 0], [0.42, 0.34, 0.4], c, 0.08), ell([0, 0.07, 0], [0.52, 0.1, 0.5], c, 0.1), paint(ell([-0.13, 0.52, 0.1], [0.09, 0.08, 0.09], "#f0ffd8")), ...both((s) => [ell([0.13 * s, 0.36, 0.33], [0.07, 0.085, 0.05], "#f8ffe8", 0.004), ell([0.12 * s, 0.35, 0.37], [0.03, 0.045, 0.025], DK, 0.003)]), paint(ell([0, 0.22, 0.38], [0.11, 0.04, 0.08], "#2a5a1a")), cone([0.2, 0.42, -0.05], [0.24, 0.62, -0.08], 0.05, 0.045, "#d8e8f0", 0.006), ell([0.243, 0.64, -0.08], [0.036, 0.03, 0.036], "#a8784a", 0.004), box3([-0.2, 0.2, 0.2])] }];
  return base({ bones, top: 0.72, scale: 1.2, voxel: 0.021, alpha: 0.9, anim: (p) => {
    const { t, phase, run, st, k, B, root } = p, j = abs(sin(phase * 1.2)) * run, w = st === "windup" ? sm(k * 1.12) : 0, h = st === "strike" ? sin(k * PI) : 0, q = sin(t * 3) * 0.05 + j * 0.25 - 0.35 * w + 0.4 * h;
    B[0].scale.set(1 - q * 0.5, 1 + q, 1 - q * 0.5); fall(p, 0, 0, 0.45);
    if (st === "dead") B[0].scale.set(1.35, 1 - 0.82 * k, 1.35); else root.position.y = j * 0.18 + h * 0.2;
  } });
}
const box3 = (c: V3): Prim => ell(c, [0.06, 0.06, 0.05], "#efe2c0", 0.004);
function devourer(): Def {
  const c = "#5a3a78", d = "#2a1840", l = "#c08aff", bones: Bone[] = [];
  let at: V3 = [0, 0.32, 0.1];
  bones.push({ at, parent: -1, prims: [ell([0, 0.36, 0.05], [0.29, 0.28, 0.24], c, 0.05), ...both((s) => [cone([0.2 * s, 0.42, 0.0], [0.4 * s, 0.66, -0.12], 0.06, 0.005, l, 0.012), cone([0.24 * s, 0.2, 0.05], [0.42 * s, 0.03, 0.12], 0.05, 0.012, d, 0.012)])] });
  bones.push({ at: [0, 0.4, 0.2], parent: 0, prims: [ring([0, 0.42, 0.3], 0.001, 0.02, d), ell([0, 0.44, 0.26], [0.33, 0.32, 0.17], c, 0.03), paint(ell([0, 0.44, 0.45], [0.24, 0.23, 0.15], "#7a1a3a")), paint(ell([0, 0.44, 0.47], [0.12, 0.12, 0.14], "#1a0612")), ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * PI; return cone([sin(a) * 0.25, 0.44 + cos(a) * 0.24, 0.38], [sin(a) * 0.15, 0.44 + cos(a) * 0.14, 0.5], 0.036, 0.003, IV, 0.006); }), ...[[0.2, 0.72], [-0.2, 0.72], [0, 0.8]].map(([x, y]) => ell([x, y, 0.3], [0.045, 0.045, 0.035], "#ff5ad0", 0.004))] });
  at = [0, 0.33, -0.1];
  for (let i = 0; i < 4; i++) { const b: V3 = [0, 0.3 - i * 0.055, at[2] - 0.24]; bones.push({ at, parent: i ? bones.length - 1 : 0, prims: [ell([0, at[1], at[2] - 0.1], [0.27 - i * 0.05, 0.26 - i * 0.05, 0.17], i % 2 ? d : c, 0.012), cone([0, at[1] + 0.2 - i * 0.04, at[2] - 0.08], [0, at[1] + 0.38 - i * 0.05, at[2] - 0.2], 0.05, 0.004, l, 0.012), ...both((s) => [cone([(0.2 - i * 0.03) * s, at[1] - 0.08, at[2] - 0.1], [(0.36 - i * 0.04) * s, 0.02, at[2] - 0.06], 0.036, 0.01, d, 0.012)])] }); at = b; }
  return base({ bones, top: 0.95, scale: 1.35, glow: "#6a20a0", voxel: 0.021, anim: (p) => {
    const { t, phase, run, st, k, B } = p, w = st === "windup" ? sm(k * 1.12) : 0, h = st === "strike" ? sin(k * PI) : 0, s = sin(phase * 1.3);
    E(B[0], -0.3 * w + 0.2 * h), E(B[1], -0.2 * w + 0.3 * h + sin(t * 1.6) * 0.06, sin(t * 0.9) * 0.2), B[1].scale.setScalar(1.05 + 0.16 * w + 0.12 * h);
    for (let i = 0; i < 4; i++) E(B[2 + i], sin(phase * 1.3 - i) * 0.12 * run, sin(t * 1.4 - i * 0.9) * (0.12 + run * 0.12));
    fall(p, 1.4, 0.1, 0.55); void s;
  } });
}
export const RASTEIROS: Record<string, () => Def> = {
  "sapo-boi": frog,
  sanguessuga: () => snake({ c: "#6a3040", d: "#3e1a28", l: "#c07a80", eye: "#ffe08a", r: 0.125, len: 0.17, up: 0.34, mark: "anel", fang: false, mouth: "#e0607a", scale: 1.15 }),
  vibora: () => snake({ c: "#d8a85a", d: "#7a4a24", l: "#f4e0b0", eye: "#ffef5a", r: 0.085, up: 0.5, mark: "losango", hood: true, scale: 1.2 }),
  "serpente-mare": () => snake({ c: "#2f8a94", d: "#1a4a5a", l: "#a8f0e0", eye: "#ffb03a", r: 0.13, len: 0.36, up: 0.85, mark: "faixa", fin: "#f0704a", scale: 1.35 }),
  jiboia: () => snake({ c: "#7a9a3a", d: "#3a4a1e", l: "#e8d88a", eye: "#ff9a3a", r: 0.155, len: 0.36, up: 0.55, mark: "losango", scale: 1.25 }),
  "serpente-emplumada": () => snake({ c: "#2fa86a", d: "#c0302a", l: "#ffe07a", eye: "#fff0a0", r: 0.115, len: 0.34, up: 0.8, mark: "anel", plume: ["#2a7ad0", "#f0c83a", "#e0382e", "#f0c83a", "#2a7ad0", "#f0c83a", "#e0382e"], scale: 1.3 }),
  "lagarto-brejo": () => lizard({ c: "#6a8a4a", d: "#3e5230", l: "#d8d8a0", eye: "#ffcf3a", L: 0.42, W: 0.21, H: 0.15, sn: 0.26, plates: "#4e6a38", tail: 0.95, scale: 1.3 }),
  "lagartixa-vidro": () => lizard({ c: "#a8e8e4", d: "#5ab0c0", l: "#f0ffff", eye: "#ff7ac0", L: 0.3, W: 0.14, H: 0.1, sn: 0.1, spots: "#ffffff", tail: 0.7, teeth: false, glow: "#3a9aa8", alpha: 0.82, scale: 1.25, extra: [0, 1, 2].map((i) => cone([(i - 1) * 0.05, 0.3, 0.12 - i * 0.14], [(i - 1) * 0.1, 0.44, 0.08 - i * 0.14], 0.035, 0.004, "#ffffff", 0.006)) }),
  salamandra: () => lizard({ c: "#e0481e", d: "#5a1a14", l: "#ffc85a", eye: "#fff0a0", L: 0.4, W: 0.19, H: 0.14, sn: 0.12, spots: "#ffb02a", crest: "#ffb02a", tail: 0.85, teeth: false, glow: "#c02a00", scale: 1.35 }),
  "lagarto-lava": () => lizard({ c: "#4a3a3c", d: "#241a1c", l: "#ff8a2a", eye: "#ffd84a", glowEye: true, L: 0.44, W: 0.24, H: 0.17, sn: 0.22, plates: "#2e2426", spots: "#ff6a1a", frill: "#ff8a2a", tail: 0.85, scale: 1.4 }),
  foca: () => seal({ c: "#8a98a8", d: "#4e5a6a", l: "#e4e8ec", eye: "#ffd84a", spots: "#3e4856", scale: 1.25 }),
  morsa: () => seal({ c: "#a8705a", d: "#6a4238", l: "#dcb09a", eye: "#fff0c0", tusk: true, fat: 1.28, scale: 1.4 }),
  "agua-viva": jelly,
  "estrela-espinho": starfish,
  polvo: octopus,
  "peixe-lanterna": lanternfish,
  gosma: slime,
  devorador: devourer,
};

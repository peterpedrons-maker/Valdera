import type * as THREE from "three";
import { box, cone, ell, paint, ring, type Prim } from "../sculpt";
import { anatAve, gestoAr } from "./gestosAr";
import { DK, E, IV, PI, abs, both, chain, cos, eyes, glowEyes, max, mistura, sin, type Bone, type Def, type Pose, type V3 } from "./base";
import { quad } from "./quad";

// ================================================================= aves
interface BirdO {
  c: string; d: string; l: string; eye: string; bk: string; // penas, ponta da asa, barriga, olho, bico
  beak?: "gancho" | "reto" | "largo" | "adunco"; hd?: string; // cor da cabeça
  span?: number; body?: V3; neck?: number; tail?: number; crest?: Prim[]; extra?: Prim[];
  walk?: boolean; // anda no chão (pinguim)
  ears?: boolean; glow?: string; glowEye?: boolean; scale?: number; y?: number; ribs?: boolean; mark?: Prim[];
}
// pena deitada: nasce em (x, y, z), aponta pra trás e abre `a` pro lado de fora; `cai` baixa a ponta
const feather = (x: number, y: number, z: number, L: number, w: number, a: number, s: number, col: string, ponta?: string, cai = 0): Prim =>
  ({ ...box([x + sin(a) * L * 0.5 * s, y - sin(cai) * L * 0.5, z - cos(a) * L * 0.5], [w, 0.0105, L * 0.5], col, 0.008, [-cai, -a * s, 0], 0.006), pena: { haste: mistura(col, "#1a1210", 0.4), ponta } }) as Prim;
// asa em três camadas: rêmiges compridas embaixo, coberteiras e as penas miúdas do ombro por cima
export function wingBones(s: number, y: number, z: number, span: number, c: string, d: string, l: string, parent: number, first: number): Bone[] {
  const a: V3 = [0.11 * s, y, z], b: V3 = [(0.11 + span * 0.42) * s, y + 0.05, z + 0.05], e: V3 = [(0.11 + span * 0.8) * s, y + 0.02, z - 0.03];
  const c1 = mistura(c, "#ffffff", 0.04), c2 = mistura(c, d, 0.35), d1 = mistura(d, "#000000", 0.08), dp = mistura(d, "#000000", 0.45), l1 = mistura(l, c, 0.35);
  const sob = (i: number, n: number): V3 => { const t = i / (n - 1); return [0.09 + span * 0.42 * t, y + 0.05 * t, z + 0.05 * t]; }, fora = (i: number, n: number): V3 => { const t = i / (n - 1); return [0.11 + span * (0.4 + 0.4 * t), y + 0.05 - 0.03 * t, z + 0.05 - 0.08 * t]; };
  return [
    { at: a, parent, prims: [cone(a, b, 0.056, 0.042, c, 0.02),
      ...Array.from({ length: 7 }, (_, i) => { const q = sob(i, 7); return feather(q[0] * s, q[1] - 0.012 + (i % 2) * 0.006, q[2] - 0.01, (0.34 + i * 0.012) * span + 0.05, 0.044 * span + 0.012, 0.02 + i * 0.035, s, i % 2 ? d : d1, dp); }),
      ...Array.from({ length: 6 }, (_, i) => { const q = sob(i + 0.4, 6.4); return feather(q[0] * s, q[1] + 0.016 + (i % 2) * 0.005, q[2] + 0.012, 0.21 * span + 0.03, 0.044 * span + 0.01, 0.06 + i * 0.03, s, i % 2 ? c1 : c2, d); }),
      ...Array.from({ length: 6 }, (_, i) => { const q = sob(i, 6); return feather(q[0] * s, q[1] + 0.036 + (i % 2) * 0.004, q[2] + 0.034, 0.115 * span + 0.02, 0.04 * span + 0.008, 0.08, s, i % 2 ? l1 : l, c); })] },
    { at: b, parent: first, prims: [cone(b, e, 0.042, 0.02, c, 0.02),
      ...Array.from({ length: 8 }, (_, i) => { const q = fora(i, 8); return feather(q[0] * s, q[1] - 0.008 + (i % 2) * 0.006, q[2] - 0.004, (0.38 + 0.05 * sin(i * 0.5)) * span + 0.05, 0.032 * span + 0.011, 0.24 + i * 0.165, s, i % 2 ? d : d1, dp); }),
      ...Array.from({ length: 6 }, (_, i) => { const q = fora(i, 6); return feather(q[0] * s, q[1] + 0.018 + (i % 2) * 0.004, q[2] + 0.014, 0.2 * span + 0.02, 0.034 * span + 0.009, 0.24 + i * 0.17, s, i % 2 ? c1 : c2, d); }),
      ...Array.from({ length: 5 }, (_, i) => { const q = fora(i, 5); return feather(q[0] * s, q[1] + 0.036, q[2] + 0.026, 0.1 * span + 0.02, 0.032 * span + 0.008, 0.26 + i * 0.19, s, i % 2 ? l1 : c1, c); })] },
  ];
}
export function bird(o: BirdO): Def {
  const y = o.y ?? (o.walk ? 0.42 : 1.0), [bw, bh, bl] = o.body ?? [0.17, 0.17, 0.27], sp = o.span ?? 1, nk = o.neck ?? 0.13, hc = o.hd ?? o.c, hy = y + bh * 0.6 + nk, hz = bl * 0.85 + nk * 0.35;
  const torso: Prim[] = o.ribs
    ? [cone([0, y + 0.08, -bl], [0, y + 0.1, bl * 0.8], 0.036, 0.04, o.c, 0.01), ...[0, 1, 2, 3].map((i) => box([0, y, -bl * 0.5 + i * bl * 0.36], [bw * 0.85, bh * 0.8, 0.016], o.c, 0.02)), ell([0, y, 0], [bw * 0.6, bh * 0.6, bl * 0.7], "#2a2238", 0.002)]
    : [ell([0, y, 0], [bw, bh, bl], o.c, 0.05), ...both((s) => [ell([bw * 0.45 * s, y - bh * 0.12, bl * 0.45], [bw * 0.6, bh * 0.75, bl * 0.5], o.c, 0.04), ell([bw * 0.62 * s, y + bh * 0.35, bl * 0.12], [bw * 0.45, bh * 0.5, bl * 0.5], o.c, 0.04)]), paint(ell([0, y - bh * 0.6, bl * 0.3], [bw * 0.95, bh, bl], o.l)), paint(ell([0, y + bh * 1.1, -bl * 0.1], [bw * 0.8, bh * 0.55, bl], o.d))];
  torso.push(cone([0, y + bh * 0.35, bl * 0.6], [0, hy, hz], nk > 0.2 ? 0.06 : 0.1, nk > 0.2 ? 0.052 : 0.09, nk > 0.2 ? hc : o.c, 0.04));
  // coxa emplumada, canela escamada, três dedos na frente e um atrás, com garra curva
  if (!o.walk) torso.push(...both((s) => { const f: V3 = [0.09 * s, y - bh - 0.15, 0.035], kd = mistura(o.bk, "#2a2018", 0.35); return [cone([0.07 * s, y - bh * 0.62, -0.02], [0.084 * s, y - bh - 0.05, 0.0], 0.06, 0.026, o.ribs ? o.bk : o.c, 0.02), cone([0.084 * s, y - bh - 0.04, 0.0], f, 0.018, 0.015, kd, 0.006), ...[0.35, 0.7].map((t) => ell([0.087 * s, y - bh - 0.04 - t * 0.1, t * 0.03], [0.02, 0.007, 0.02], o.bk, 0.003)),
    ...[-0.7, 0, 0.7, PI].flatMap((a) => { const L = a === PI ? 0.06 : 0.085, m: V3 = [f[0] + sin(a) * L * s, f[1] - 0.022, f[2] + cos(a) * L], g: V3 = [f[0] + sin(a) * L * 1.5 * s, f[1] - 0.062, f[2] + cos(a) * L * 1.45]; return [cone(f, m, 0.0165, 0.0145, kd, 0.005), cone(m, g, 0.013, 0.002, DK, 0.004)]; })]; }));
  if (o.extra) torso.push(...o.extra);
  const k = o.beak ?? "gancho", B0: V3 = [0, hy - 0.005, hz + 0.09];
  const beak: Prim[] =
    k === "gancho" ? [...chain([B0, [0, hy - 0.005, hz + 0.22], [0, hy - 0.075, hz + 0.265]], 0.056, 0.01, o.bk, 0.012), cone([0, hy - 0.05, hz + 0.09], [0, hy - 0.06, hz + 0.18], 0.032, 0.014, o.bk, 0.01)]
    : k === "adunco" ? [...chain([[0, hy + 0.01, hz + 0.08], [0, hy + 0.0, hz + 0.19], [0, hy - 0.12, hz + 0.2]], 0.08, 0.014, o.bk, 0.012), ell([0, hy - 0.075, hz + 0.1], [0.05, 0.04, 0.05], o.bk, 0.01)]
    : k === "largo" ? [box([0, hy - 0.02, hz + 0.2], [0.05, 0.022, 0.11], o.bk, 0.02), box([0, hy - 0.055, hz + 0.18], [0.042, 0.012, 0.09], o.bk, 0.01)]
    : [cone([0, hy + 0.008, hz + 0.09], [0, hy - 0.024, hz + 0.32], 0.046, 0.006, o.bk, 0.012), cone([0, hy - 0.03, hz + 0.09], [0, hy - 0.04, hz + 0.29], 0.036, 0.005, mistura(o.bk, "#1a1210", 0.18), 0.006)];
  const baixo = beak.pop()!, boca = paint(ell([0, hy - 0.035, hz + 0.12], [0.045, 0.012, 0.06], "#7a2a30"));
  const pl = [o.c, o.l, o.d, hc, mistura(o.c, o.d, 0.4), mistura(hc, o.d, 0.4)];
  const bones: Bone[] = [
    { at: [0, y, 0], parent: -1, prims: torso },
    { at: [0, hy - 0.06, hz - 0.04], parent: 0, prims: [ell([0, hy, hz], [0.118, 0.115, 0.128], hc, 0.04), ...both((s) => [ell([0.055 * s, hy - 0.025, hz + 0.05], [0.058, 0.06, 0.062], hc, 0.03), cone([0.028 * s, hy + 0.062, hz + 0.118], [0.1 * s, hy + 0.092, hz + 0.035], 0.021, 0.013, k === "largo" ? hc : mistura(hc, o.d, 0.4), 0.012), paint(ell([0.03 * s, hy + 0.012, hz + 0.155], [0.0085, 0.006, 0.014], "#2a1c14"))]), ell([0, hy + 0.012, hz + 0.105], [0.05, 0.04, 0.035], mistura(o.bk, "#f0c860", 0.35), 0.008), ...beak, ...(o.walk ? [baixo] : []), ...(o.glowEye ? glowEyes(0.075, hy + 0.035, hz + 0.09, 0.034, o.eye) : eyes(0.07, hy + 0.035, hz + 0.08, 0.036, o.eye, o.d)), ...(o.ears ? both((s) => [cone([0.07 * s, hy + 0.08, hz], [0.13 * s, hy + 0.23, hz - 0.03], 0.045, 0.006, o.d, 0.015)]) : []), ...(o.crest ?? []).map((p) => p)] },
  ];
  if (o.walk) bones.push(...[1, -1].flatMap((s, i): Bone[] => [
    { at: [bw * 0.9 * s, y + bh * 0.45, 0], parent: 0, prims: [ell([bw * 1.12 * s, y - 0.02, -0.01], [0.035, bh * 0.75, 0.09], o.d, 0.01)] }, { at: [bw * 1.1 * s, y - bh * 0.4, 0], parent: 2 + i * 2, prims: [ell([bw * 1.18 * s, y - bh * 0.55, -0.01], [0.028, bh * 0.3, 0.07], o.d, 0.01)] }]));
  else bones.push(...wingBones(1, y + bh * 0.45, 0.02, sp, o.c, o.d, o.l, 0, 2), ...wingBones(-1, y + bh * 0.45, 0.02, sp, o.c, o.d, o.l, 0, 4));
  const tl = o.tail ?? 0.3, ti = bones.length;
  bones.push({ at: [0, y + 0.02, -bl * 0.85], parent: 0, prims: o.walk ? [cone([0, y - bh * 0.5, -bl * 0.9], [0, y - bh * 0.95, -bl * 1.5], 0.07, 0.02, o.d, 0.02)] : [...[-3, -2, -1, 0, 1, 2, 3].map((i) => feather(i * 0.02, y + 0.012 - abs(i) * 0.007, -bl * 0.72, tl * (1.04 - abs(i) * 0.04), 0.034, i * 0.16, 1, i % 2 ? o.d : mistura(o.d, o.c, 0.35), mistura(o.d, "#000000", 0.45))), ...[-1.5, -0.5, 0.5, 1.5].map((i) => feather(i * 0.03, y + 0.038 - abs(i) * 0.006, -bl * 0.62, tl * 0.5 + 0.03, 0.036, i * 0.2, 1, i % 1 ? mistura(o.c, o.d, 0.25) : o.c, o.d))] });
  if (o.walk) bones.push(...[1, -1].map((s): Bone => ({ at: [0.09 * s, 0.14, 0], parent: 0, prims: [cone([0.09 * s, 0.14, 0], [0.095 * s, 0.05, 0.02], 0.05, 0.04, o.bk, 0.01), ell([0.1 * s, 0.03, 0.07], [0.075, 0.028, 0.11], o.bk, 0.01)] })));
  return {
    bones, voxel: o.walk ? 0.014 : 0.0152, blend: 0.05, top: hy + 0.2, scale: o.scale ?? 1.15, lean: o.walk ? 0.3 : 0.34, stride: o.walk ? 0.6 : 1.6, tex: (h) => (o.ribs ? 0 : pl.includes(h) ? 12 : 0), pele: o.ribs ? undefined : pl, dorso: o.ribs ? undefined : 0.2,
    pelo: o.ribs ? undefined : [{ cols: [o.c, o.l, o.d], n: o.walk ? 0 : 64, len: 0.075, r: 0.027, flow: [0, -0.45, -1], ossos: [0], sai: 0.12, alt: mistura(o.c, o.d, 0.4), y: [y - bh * 1.1, 9] }, { cols: [hc], n: o.walk ? 0 : 18, len: 0.05, r: 0.018, flow: [0, -0.3, -1], ossos: [1], z: [-9, hz + 0.04], sai: 0.15 }], glow: o.glow, big: [[1, 1.15]],
    anat: o.walk ? undefined : anatAve({ y, bw, bh, bl, cab: [0, hy - 0.06, hz - 0.04], bico: [baixo, boca], at: [0, hy - 0.03, hz + 0.08], pontas: ([1, -1] as const).map((q): [V3, V3] => [[(0.11 + sp * 0.42) * q, y + bh * 0.45 + 0.05, 0.07], [(0.11 + sp * 1.12) * q, y + bh * 0.45 + 0.02, -0.01]]), pernas: true, pe: y - bh - 0.145 }),
    anim: o.walk ? anda : gestoAr({ tipo: "ave", peso: max(0.8, bw / 0.17) * (sp > 1.15 ? 1.15 : 1), ataque: k === "gancho" || k === "adunco" ? "garra" : "bico", pousa: y - bh - 0.21, alto: y, grosso: bh * 0.95 }),
  };
  function anda({ t, phase, run, st, k, B, root }: Pose) {
      const dead = st === "dead", w = st === "windup" ? k : 0, h = st === "strike" ? sin(k * PI) : 0;
      E(B[1], sin(t * 1.9) * 0.08 - 0.35 * w + 0.4 * h, run < 0.3 ? sin(t * 0.9) * 0.4 : 0);
      E(B[ti], sin(t * 3) * 0.08 + 0.25 * w, sin(t * 1.4) * 0.12);
      {
        const s = sin(phase * 1.5);
        E(B[2], 0, 0, 0.25 + 0.5 * w + run * 0.35 + sin(t * 8) * 0.12 * run), E(B[4], 0, 0, -0.25 - 0.5 * w - run * 0.35 - sin(t * 8) * 0.12 * run), E(B[3], 0), E(B[5], 0), E(B[ti + 1], s * 0.6 * run), E(B[ti + 2], -s * 0.6 * run);
        root.position.set(0, dead ? 0.05 * k : abs(s) * 0.03 * run, h * 0.4), root.rotation.set(dead ? 1.35 * k : st === "charge" ? 1.2 : -0.15 * w + 0.6 * h, 0, s * 0.12 * run);
        return;
      }
  }
}
// morcego grande de galho e morcego sem olhos da mina: asa de pele
export function batty(o: { c: string; d: string; l: string; mem: string; eye: string | null; ear: number; scale: number; extra?: Prim[] }): Def {
  const def = bird({ c: o.c, d: o.d, l: o.l, eye: o.eye ?? o.d, bk: o.l, body: [0.16, 0.18, 0.18], neck: 0.07, scale: o.scale, tail: 0.02 });
  const y = 1.0, hy = y + 0.178, hz = 0.18;
  def.bones[1].prims = [ell([0, hy, hz], [0.15, 0.135, 0.13], o.c, 0.04), ell([0, hy - 0.05, hz + 0.11], [0.075, 0.055, 0.055], o.l, 0.02), ell([0, hy - 0.02, hz + 0.155], [0.036, 0.034, 0.02], "#e39aa4", 0.006),
    ...both((s) => [...chain([[0.09 * s, hy + 0.09, hz - 0.02], [0.17 * s, hy + 0.09 + 0.2 * o.ear, hz - 0.02], [0.2 * s, hy + 0.09 + 0.34 * o.ear, hz - 0.06]], 0.085, 0.01, o.d), paint(ell([0.14 * s, hy + 0.12 + 0.12 * o.ear, hz + 0.05], [0.045, 0.12 * o.ear, 0.05], "#e39aa4")), cone([0.03 * s, hy - 0.075, hz + 0.14], [0.03 * s, hy - 0.155, hz + 0.145], 0.017, 0.002, IV, 0.003), ...(o.eye ? [] : [paint(ell([0.066 * s, hy + 0.03, hz + 0.12], [0.04, 0.009, 0.04], DK))])]), ...(o.eye ? eyes(0.068, hy + 0.025, hz + 0.1, 0.036, o.eye, o.d) : []), ...(o.extra ?? [])];
  for (const [i, s] of [[2, 1], [4, -1]] as const) {
    const a: V3 = [0.1 * s, y + 0.05, 0], b: V3 = [0.52 * s, y + 0.16, 0.05], e: V3 = [1.05 * s, y + 0.06, -0.15];
    def.bones[i] = { at: a, parent: 0, prims: [cone(a, b, 0.045, 0.028, o.d, 0.02), cone(b, [0.54 * s, y + 0.27, 0.08], 0.02, 0.004, IV, 0.006)], sheet: { pts: [[0.08 * s, y + 0.05, 0.04], b, [0.47 * s, y, -0.36], [0.28 * s, y - 0.02, -0.25], [0.1 * s, y - 0.1, -0.26]], color: o.mem, back: o.d } };
    def.bones[i + 1] = { at: b, parent: i, prims: [cone(b, e, 0.026, 0.01, o.d, 0.01), cone(b, [0.77 * s, y + 0.02, -0.4], 0.018, 0.008, o.d, 0.01)], sheet: { pts: [b, e, [0.88 * s, y + 0.03, -0.24], [0.77 * s, y + 0.02, -0.4], [0.62 * s, y + 0.02, -0.29], [0.47 * s, y, -0.36]], color: o.mem, back: o.d } };
  }
  const pl = [o.c, o.d, o.l, "#e39aa4"];
  def.pele = pl, def.tex = (h) => (pl.includes(h) ? 12 : 0), def.pelo = [{ cols: [o.c], n: 90, len: 0.08, r: 0.024, flow: [0, -1, -0.4], ossos: [0], cor: [o.c, o.c, mistura(o.c, o.d, 0.45)] }, { cols: [o.c], n: 26, len: 0.055, r: 0.018, flow: [0, -0.4, -1], ossos: [1], z: [-9, 0.24] }];
  def.pele = [...pl, mistura(o.c, o.d, 0.45)], def.tex = (h) => ([...def.pele!].includes(h) ? 12 : 0);
  def.bones[6].prims = [ell([0, y, -0.17], [0.03, 0.03, 0.03], o.d, 0.02)];
  def.anat = anatAve({ y, bw: 0.16, bh: 0.18, bl: 0.18, cab: [0, hy - 0.05, hz - 0.04], bico: [cone([0, hy - 0.085, hz + 0.06], [0, hy - 0.095, hz + 0.15], 0.05, 0.03, o.d, 0.02), paint(ell([0, hy - 0.06, hz + 0.12], [0.04, 0.014, 0.05], "#7a2438")), ...both((s) => [cone([0.02 * s, hy - 0.085, hz + 0.155], [0.02 * s, hy - 0.045, hz + 0.16], 0.009, 0.002, IV, 0.002)])], at: [0, hy - 0.07, hz + 0.04], pernas: true, pe: y - 0.18 - 0.145 });
  def.anim = gestoAr({ tipo: "morcego", ataque: "morde", alto: y, grosso: 0.2 });
  return def;
}
// corpo de fera, cabeça e asa de ave
export function griffin(o: { c: string; d: string; l: string; fur: string; furD: string; bk: string; eye: string; scale: number; crest?: string }): Def {
  let first = 0;
  const d = quad({ c: { m: o.fur, l: o.l, d: o.furD, eye: o.eye }, L: 0.42, W: 0.2, H: 0.2, leg: 0.5, lr: 0.075, foot: "garra", neck: [0.24, 0.1, 0.16], tail: "gato", ruff: false, tex: { [o.furD]: 0 }, scale: o.scale,
    head: { r: [0.155, 0.145, 0.15], sn: [0.01, 0.07, 0.06, 0.02], eye: [0.085, 0.085, 0.13, 0.042], mark: [...chain([[0, 0.05, 0.15], [0, 0.05, 0.31], [0, -0.05, 0.36]], 0.075, 0.012, o.bk, 0.012), cone([0, -0.02, 0.15], [0, -0.04, 0.27], 0.04, 0.014, o.bk, 0.01), paint(ell([0, 0.02, 0.0], [0.24, 0.24, 0.13], o.c)), ...both((s) => [cone([0.09 * s, 0.13, 0.0], [0.17 * s, 0.33, -0.12], 0.05, 0.008, o.crest ?? o.d, 0.015)]), cone([0, 0.17, 0.02], [0, 0.34, -0.14], 0.06, 0.008, o.crest ?? o.d, 0.02)] },
    extra: ({ y, L, W }) => Array.from({ length: 9 }, (_, i) => { const a = ((i / 8) * 2 - 1) * 2, u = cos(a); return cone([sin(a) * W * 0.5, y + 0.2 + u * 0.1, L * 0.85], [sin(a) * W * 1.35, y + 0.12 + u * 0.25, L * 0.45], 0.095, 0.014, i % 2 ? o.c : o.d, 0.02); }),
    ride: (y) => [...wingBones(1, y - 0.03, 0.06, 1.15, o.c, o.d, o.l, 0, 0), ...wingBones(-1, y - 0.03, 0.06, 1.15, o.c, o.d, o.l, 0, 0)] });
  // os ossos das asas são os 4 últimos; o segundo de cada par pende do primeiro
  first = d.bones.length - 4;
  d.bones[first + 1].parent = first, d.bones[first + 3].parent = first + 2;
  d.bones[first].parent = d.bones[first + 2].parent = 0;
  const walk = d.anim;
  d.anim = (p) => {
    walk(p);
    const dead = p.st === "dead", up = p.st === "windup" ? p.k : p.st === "strike" || p.st === "charge" ? 1 : 0, f = dead ? -0.3 : 0.7 + sin(p.t * 2) * 0.05 + up * (0.35 + sin(p.t * 16) * 0.5), fold = dead ? 0.6 : 0.5 * (1 - up);
    for (const [i, s] of [[first, 1], [first + 2, -1]]) E(p.B[i], 0, fold * s, f * s), E(p.B[i + 1], 0, fold * 0.7 * s, 0.1 * s);
  };
  d.top += 0.12;
  return d;
}
// grifo de montaria (viagem rápida, game/voo.ts): o mesmo bicho, criado em casa: sela, manta, peitoral e cabresto.
// Quem voa manda nas asas por aqui (só existe um grifo desses em cena)
export const MONTA = { asa: 0, bate: 0.7, fase: 0 }; // asa: 0 fechada, 1 voando · bate: amplitude · fase: da batida
function montaria(): Def {
  const d = griffin({ c: "#efe2c4", d: "#8a5a34", l: "#fff6e0", fur: "#c08a4c", furD: "#8a5a30", bk: "#e8ac38", eye: "#ffb03a", scale: 2 });
  const y = 0.61, H = 0.2, CO = "#5a3422", CO2 = "#7d4c30", MA = "#8a2f3a", OU = "#d8a83a", first = d.bones.length - 4;
  d.bones[0].prims.push(
    // manta com barra, sela com arção e patilha, barrigueira, peitoral e estribos
    ell([0, y + H * 0.62, -0.04], [0.225, 0.125, 0.2], MA, 0.006), ...both((s) => [box([0.212 * s, y + 0.0, -0.04], [0.012, 0.11, 0.165], MA, 0.006), box([0.216 * s, y - 0.1, -0.04], [0.012, 0.014, 0.168], OU, 0.004)]),
    ell([0, y + H * 1.08, -0.04], [0.12, 0.045, 0.15], CO, 0.01), cone([0, y + H * 1.1, 0.085], [0, y + H * 1.52, 0.105], 0.042, 0.03, CO2, 0.008), cone([-0.085, y + H * 1.36, -0.185], [0.085, y + H * 1.36, -0.185], 0.04, 0.04, CO2, 0.012),
    ring([0, y + 0.0, 0.03], 0.218, 0.013, CO, 0.004, { sz: 1.4 } as Partial<Prim>), ...both((s) => [cone([0.2 * s, y + 0.1, 0.12], [0.1 * s, y - 0.02, 0.47], 0.016, 0.016, CO, 0.004), cone([0.222 * s, y + 0.1, 0.0], [0.24 * s, y - 0.2, 0.02], 0.011, 0.011, CO, 0.003), ring([0.242 * s, y - 0.235, 0.02], 0.034, 0.009, OU, 0.002)]), ell([0, y - 0.03, 0.485], [0.032, 0.036, 0.02], OU, 0.004),
  );
  const n = d.bones[1].at;
  d.bones[1].prims.push(...both((s) => [cone([n[0] + 0.12 * s, n[1] + 0.02, n[2] + 0.1], [n[0] + 0.05 * s, n[1] + 0.0, n[2] + 0.2], 0.013, 0.013, CO, 0.003)]));
  const anda = d.anim, tx = d.tex;
  d.tex = (h) => ([CO, CO2, MA, OU].includes(h) ? 0 : tx(h));
  d.anim = (p) => {
    const f = MONTA.asa, { B } = p;
    anda({ ...p, st: "idle", run: p.run * (1 - f), k: 0 });
    const misto = (o: THREE.Object3D, x: number, yy = 0, z = 0) => void ((o.rotation.x += (x - o.rotation.x) * f), (o.rotation.y += (yy - o.rotation.y) * f), (o.rotation.z += (z - o.rotation.z) * f));
    const b = sin(MONTA.fase), b2 = sin(MONTA.fase - 0.95);
    // patas recolhidas, cauda estendida, pescoço pra frente
    for (const [i, x, j] of [[2, -0.55, 1.5], [4, -0.45, 1.35], [6, 0.95, 0.35], [8, 1.05, 0.3]]) misto(B[i], x + b * 0.05), misto(B[i + 1], j - b * 0.08);
    misto(B[1], 0.18 - b * 0.06), misto(B[10], 0.45 + b * 0.1);
    for (const [i, s] of [[first, 1], [first + 2, -1]]) {
      // fechada: dobrada pra trás, colada no corpo. Aberta: a ponta atrasa em relação ao ombro
      const r = sin(p.t * 1.6) * 0.03;
      E(B[i], (1 - f) * 0.12, (1.28 * (1 - f) + 0.1 * f) * s, ((-0.42 + r) * (1 - f) + (0.14 + b * MONTA.bate) * f) * s);
      E(B[i + 1], 0, (0.22 * (1 - f) + 0.16 * f * max(0, -b2)) * s, (-0.12 * (1 - f) + b2 * MONTA.bate * 0.72 * f) * s);
    }
  };
  return d;
}
export const AVES: Record<string, () => Def> = {
  "grifo-montaria": montaria,
  "gaviao-estrada": () => bird({ c: "#a86f42", d: "#5a3624", l: "#f0dcb8", eye: "#ffd84a", bk: "#e8b84a", scale: 1.05 }),
  "corvo-mina": () => bird({ c: "#46425a", d: "#2a2738", l: "#5a5570", eye: "#ffb02a", bk: "#5a5662", beak: "reto", span: 1.05, body: [0.17, 0.17, 0.29], glowEye: true, scale: 1.12 }),
  corvo: () => bird({ c: "#3a3a50", d: "#1e1e2e", l: "#4e4e6a", eye: "#ff5a4a", bk: "#6a6a78", beak: "reto", span: 1.1, body: [0.18, 0.18, 0.3], crest: [0, 1, 2].map((i) => cone([0, 1.28 - i * 0.04, 0.24 - i * 0.07], [0, 1.41 - i * 0.03, 0.1 - i * 0.08], 0.04, 0.005, "#1e1e2e", 0.015)), scale: 1.3 }),
  "morcego-tronco": () => batty({ c: "#8a6a4a", d: "#4a3524", l: "#d8bc94", mem: "#b07a4a", eye: "#ffd84a", ear: 0.8, scale: 1.25, extra: [cone([0, 1.3, 0.16], [0.03, 1.44, 0.1], 0.03, 0.01, "#6f9a4a", 0.01), ell([0.05, 1.45, 0.1], [0.06, 0.02, 0.04], "#7fb84a", 0.004)] }),
  "morcego-cego": () => batty({ c: "#c4bcc8", d: "#7a7088", l: "#ece4ea", mem: "#d89aa8", eye: null, ear: 1.5, scale: 1.12 }),
  "falcao-caca": () => bird({ c: "#7f93ac", d: "#3f4c62", l: "#f0f2f4", eye: "#ffe04a", bk: "#e8b84a", span: 0.95, hd: "#d8a83a", extra: [paint(ell([0, 1.0, 0.18], [0.2, 0.2, 0.03], "#3f6fb8")), ...both((s) => [ring([0.085 * s, 0.76, 0.02], 0.03, 0.012, "#c03a3a", 0.004)])], scale: 1.05 }),
  coruja: () => bird({ c: "#8e9298", d: "#55595f", l: "#b8bcc0", eye: "#a8ff6a", bk: "#4a4d52", body: [0.24, 0.27, 0.23], neck: 0.07, span: 1.05, ears: true, glowEye: true, crest: both((s) => [paint(ell([0.07 * s, 1.28, 0.32], [0.075, 0.085, 0.07], "#c8ccd0"))]), extra: [paint(ell([0.12, 1.15, 0.05], [0.14, 0.06, 0.16], "#6f9a4a"))], scale: 1.25 }),
  abutre: () => bird({ c: "#5e4a42", d: "#33262a", l: "#8a7060", eye: "#ffe88a", bk: "#d8b070", hd: "#e8a090", neck: 0.32, span: 1.25, body: [0.19, 0.19, 0.28], extra: Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 2 * PI; return ell([cos(a) * 0.1, 1.13 + sin(a) * 0.06, 0.24 + sin(a) * 0.05], [0.055, 0.05, 0.05], "#f4ecdc", 0.012); }), scale: 1.2 }),
  "aguia-serra": () => bird({ c: "#7a5238", d: "#3e281e", l: "#a87a50", eye: "#ffd84a", bk: "#f0b83a", hd: "#f4ead2", span: 1.2, scale: 1.2, tail: 0.34 }),
  "aguia-gigante": () => bird({ c: "#a8843c", d: "#5a3f1c", l: "#ecd08a", eye: "#fff0a0", bk: "#f4c04a", span: 1.35, body: [0.22, 0.21, 0.34], crest: [0, 1, 2, 3].map((i) => cone([0, 1.32 - i * 0.035, 0.3 - i * 0.06], [(i % 2 ? 0.05 : -0.05), 1.48 - i * 0.03, 0.1 - i * 0.08], 0.042, 0.005, "#f4e0a0", 0.015)), scale: 1.5, tail: 0.38 }),
  gaivota: () => bird({ c: "#f0f3f6", d: "#7f8fa4", l: "#ffffff", eye: "#ffe04a", bk: "#f0a03a", beak: "reto", span: 1.05, body: [0.14, 0.14, 0.24], extra: [ell([0.0, 0.72, 0.13], [0.055, 0.07, 0.055], "#c03a5a", 0.004), cone([0, 0.78, 0.13], [0, 0.85, 0.13], 0.022, 0.026, "#d8c8a0", 0.004)], scale: 1.05 }),
  "gaivota-morta": () => bird({ c: "#e2d6b8", d: "#6a7480", l: "#b8b4a4", eye: "#5ad8ff", bk: "#c8b070", beak: "reto", span: 1.05, body: [0.14, 0.14, 0.24], ribs: true, glowEye: true, scale: 1.1 }),
  papagaio: () => bird({ c: "#e0382e", d: "#2a6ad0", l: "#f8c83a", eye: "#ffffff", bk: "#2e2a30", beak: "adunco", neck: 0.1, body: [0.16, 0.18, 0.22], span: 0.9, tail: 0.5, crest: [...both((s) => [paint(ell([0.09 * s, 1.24, 0.3], [0.06, 0.07, 0.07], "#fbf4e8"))]), ell([0, 1.32, 0.18], [0.13, 0.075, 0.13], "#2e2a30", 0.004), box([0, 1.31, 0.28], [0.1, 0.035, 0.02], "#2e2a30", 0.012), ell([0, 1.335, 0.3], [0.025, 0.028, 0.012], "#fbf4e8", 0.002)], scale: 1.15 }),
  pinguim: () => bird({ c: "#2f3850", d: "#1d2336", l: "#ffffff", eye: "#ffffff", bk: "#f0a03a", beak: "reto", walk: true, y: 0.44, body: [0.24, 0.32, 0.22], neck: 0.06, crest: [...both((s) => [paint(ell([0.1 * s, 0.67, 0.27], [0.05, 0.09, 0.08], "#ffcf4a"))]), ring([0, 0.8, 0.2], 0.085, 0.018, "#f0c040", 0.003), ...[0, 1, 2, 3, 4, 5].map((i) => cone([sin(i * 1.047) * 0.085, 0.8, 0.2 + cos(i * 1.047) * 0.085], [sin(i * 1.047) * 0.1, 0.91, 0.2 + cos(i * 1.047) * 0.1], 0.022, 0.004, "#f0c040", 0.004))], scale: 1.3 }),
  "urubu-cinza": () => bird({ c: "#5a5456", d: "#262022", l: "#8a807c", eye: "#ff8a2a", bk: "#3a3032", hd: "#4a3e3e", neck: 0.24, span: 1.2, glowEye: true, extra: [ell([0, 0.7, 0.1], [0.075, 0.07, 0.075], "#ff7a1a", 0.006), paint(ell([0.02, 0.73, 0.15], [0.04, 0.03, 0.03], "#ffe08a"))], scale: 1.2 }),
  "ave-fogo": () => bird({ c: "#ff8a2a", d: "#e0381a", l: "#ffe07a", eye: "#fff8d0", bk: "#ffd04a", span: 1.2, body: [0.17, 0.17, 0.28], tail: 0.62, glow: "#ff5a10", glowEye: true, crest: [0, 1, 2, 3].map((i) => cone([0, 1.28 - i * 0.03, 0.28 - i * 0.05], [(i - 1.5) * 0.06, 1.52 - i * 0.03, 0.12 - i * 0.05], 0.045, 0.005, i % 2 ? "#ffe07a" : "#e0381a", 0.015)), scale: 1.3 }),
  harpia: () => bird({ c: "#8a7a9a", d: "#4a3e5e", l: "#c8b8d4", eye: "#ffd84a", bk: "#e8c890", hd: "#e8c0a4", beak: "reto", neck: 0.17, body: [0.19, 0.22, 0.24], span: 1.25, crest: [...Array.from({ length: 9 }, (_, i) => { const a = ((i / 8) * 2 - 1) * 2.2; return cone([sin(a) * 0.08, 1.38 + cos(a) * 0.06, 0.26], [sin(a) * 0.21, 1.36 + cos(a) * 0.24, 0.1], 0.055, 0.008, i % 2 ? "#4a3e5e" : "#7a5a9a", 0.018); })], scale: 1.35 }),
  "grifo-jovem": () => griffin({ c: "#f4ead2", d: "#a87a44", l: "#fff6e0", fur: "#d8a85a", furD: "#a87a44", bk: "#f0b83a", eye: "#ffb03a", scale: 1.15 }),
};


import * as THREE from "three";
import { LEAN } from "../stance";
import { box, carve, cone, ell, field, paint, ring, type Prim } from "../sculpt";
import { DK, E, IV, PI, abs, both, chain, cos, dado, entre, eyes, glowEyes, max, mistura, mvAll, sin, type Bone, type Def, type V3 } from "./base";

// ================================================================= duas pernas: ogro, troll, gorila, golem e estátua
// medidas do tronco e onde fica a superfície dele: `em(x, y)` na frente (ou atrás), pra correia e colar assentarem no músculo
export interface Tronco { hip: number; sh: number; W: number; D: number; em: (x: number, y: number, tras?: boolean) => V3 }
// correia que acompanha o corpo entre os pontos (x, y)
export function cinta(g: Tronco, pts: [number, number][], r: number, col: string, tras = false, sz = 0.6): Prim[] {
  const l: V3[] = [];
  for (let i = 0; i + 1 < pts.length; i++) { const n = Math.max(2, Math.round(Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) / 0.05)); for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n; l.push(g.em(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t, tras)); } }
  return l.slice(1).map((q, i) => cone(l[i], q, r, r, col, 0.004, { sz } as Partial<Prim>));
}
// curva suave por uma lista de pontos
export function curva(pts: V3[], n: number): V3[] {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  return c.getPoints(n).map((v) => [v.x, v.y, v.z]);
}
// chifre: curva lisa que afina, com anéis de crescimento e a ponta gasta
export function chifre(pts: V3[], r0: number, col: string, ponta = "#2e2620", n = 12, aneis = 0.6): Prim[] {
  const q = curva(pts, n), r = (i: number) => r0 * (1 - (i / n) ** 1.4 * 0.93), e = mistura(col, "#000000", 0.28);
  return [...q.slice(1).map((b, i) => cone(q[i], b, r(i), r(i + 1), i / n > 0.78 ? ponta : col, 0.004)), ...q.slice(1, Math.ceil(n * aneis)).map((b, i) => cone(entre(b, q[i], 0.12), entre(b, q[i], -0.1), r(i + 1) * 1.13, r(i + 1) * 1.1, e, 0.006))];
}
// mecha comprida e ondulada (barba, trança, crina)
export function mecha(pts: V3[], r0: number, r1: number, col: string, n = 6, k = 0.014): Prim[] {
  const q = curva(pts, n);
  return q.slice(1).map((b, i) => cone(q[i], b, r0 + ((r1 - r0) * i) / n, r0 + ((r1 - r0) * (i + 1)) / n, col, k));
}
// bracelete justo no braço, entre os pontos `a` e `b` do membro
export const bracelete = (a: V3, b: V3, t0: number, t1: number, r0: number, r1: number, col: string, k = 0.004): Prim => cone(entre(a, b, t0), entre(a, b, t1), r0, r1, col, k);
export interface BipO {
  c: string; d: string; l: string; // pele, sombra, barriga
  leg?: number; hip?: number; lr?: number;
  T?: [number, number, number]; // meia-largura do peito, altura do tronco, meia-profundidade
  belly?: number; // barriga: 0 nenhuma
  arm?: [number, number, number]; // comprimento, raio no ombro, raio no punho
  open?: number; // braços abertos na escultura (barriga larga)
  hand?: number;
  head: (y: number) => Prim[]; // a cabeça, com o pescoço na altura y
  neck?: number; // quanto a cabeça sai pra frente (corcunda)
  body?: (g: Tronco) => Prim[]; // roupa, placas, musgo
  legs?: (s: number, k: V3, f: V3) => Prim[];
  arms?: (s: number, a: V3, e: V3, h: V3) => Prim[];
  R?: (h: V3) => Prim[]; // na mão direita
  L?: (h: V3) => Prim[];
  rock?: boolean; // junta seca, blocos
  liso?: boolean; // boneco (palha, tronco): sem músculo nem dedo
  peludo?: boolean; // pelo em vez de couro
  verruga?: number;
  garra?: number; // comprimento da garra na mão e no pé (0 = unha)
  pele?: string[]; // outras cores que se misturam com a pele
  pelo?: Def["pelo"];
  sheet?: Bone["sheet"];
  mode?: "bate" | "joga" | "punho" | "macaco" | "duro";
  tex?: Record<string, number>;
  fino?: Def["fino"];
  vestido?: boolean; // tronco liso, pra roupa cair em cima
  couro?: number; // textura da pele (DETAIL)
  mais?: (cab: V3) => Bone[]; // ossos a mais (orelha, rabo), depois das pernas; recebe onde fica a cabeça
  gesto?: Def["anim"]; // jeito próprio de se mexer
  scale?: number; voxel?: number; glow?: string; alpha?: number; top?: number; hs?: number;
}
export function biped(o: BipO): Def {
  const leg = o.leg ?? 0.56, lr = o.lr ?? 0.12, [W, H, D] = o.T ?? [0.34, 0.62, 0.25], [al, a0, a1] = o.arm ?? [0.66, 0.13, 0.1], hd = o.hand ?? 0.12, hx = o.hip ?? W * 0.45, sh = leg + H * 0.86, k = o.rock ? 0.008 : 0.05, nz = o.neck ?? 0.06, B = o.belly ?? 0;
  const vivo = !o.rock && !o.liso, T = tons(o.c, o.d, o.l), rnd = dado(Math.round(W * 1000 + H * 77));
  const roupa = (): Prim[] => [
    // por baixo da roupa não aparece músculo: peito, corcova, pescoço, ombro e a barriga
    ell([0, leg + H * 0.66, -0.01], [W * 0.95, H * 0.34, D * 0.98], o.c, 0.08), ell([0, sh, -D * 0.4], [W * 0.84, H * 0.25, D * 0.76], T.ds, 0.09), cone([0, sh + 0.02, nz * 0.3], [0, leg + H + 0.03, nz], a0 * 0.92, a0 * 0.8, o.c, 0.06),
    ...both((s) => [cone([0.05 * s, sh + H * 0.15, nz * 0.35], [W * 0.8 * s, sh + 0.035, -0.015], a0 * 0.62, a0 * 0.72, T.ds, 0.06)]), ell([0, leg + H * 0.3, D * (0.06 + B * 0.36)], [W * (0.78 + B * 0.26), H * (0.32 + B * 0.04), D * (0.9 + B * 0.34)], T.c1, 0.09),
  ];
  const trunk: Prim[] = o.vestido ? roupa() : o.rock ? [] : o.liso ? [ell([0, leg + H * 0.68, 0], [W, H * 0.34, D], o.c, 0.09), ell([0, leg + H * 0.3, 0.02 + B * 0.1], [W * (0.78 + B * 0.4), H * 0.33, D * (0.85 + B * 0.55)], B ? o.l : o.c, 0.09), cone([W * 0.55, sh, 0], [-W * 0.55, sh, 0], a0 * 0.95, a0 * 0.95, o.c, 0.08), paint(ell([0, leg + H * 0.62, D * 1.05], [W * 0.7, H * 0.24, D * 0.4], o.l))] : [
    // caixa do peito, corcova e costas largas
    ell([0, leg + H * 0.66, -0.01], [W * 0.95, H * 0.33, D * 0.96], o.c, 0.08), ell([0, sh + 0.0, -D * 0.38], [W * 0.82, H * 0.24, D * 0.74], T.ds, 0.09), cone([0, sh + 0.02, nz * 0.3], [0, leg + H + 0.03, nz], a0 * 0.95, a0 * 0.82, o.c, 0.06),
    ...both((s) => [ell([W * 0.62 * s, leg + H * 0.5, -D * 0.12], [W * 0.35, H * 0.28, D * 0.72], o.c, 0.07), cone([0.05 * s, sh + H * 0.17, nz * 0.35], [W * 0.8 * s, sh + 0.035, -0.015], a0 * 0.62, a0 * 0.72, T.ds, 0.06),
      // peitoral: massa própria, com o sulco embaixo e no meio
      ell([W * 0.41 * s, sh - H * 0.135, D * 0.7], [W * 0.43, H * 0.17, D * 0.36], T.c1, 0.032), ell([W * 0.52 * s, sh - H * 0.2, D * 1.0], [0.02, 0.018, 0.014], T.ds, 0.006)]),
    carve(cone([0, sh - 0.02, D * 1.12], [0, sh - H * 0.27, D * 1.12], 0.014, 0.02, o.c), 0.035),
    ...(B ? [
      ell([0, leg + H * 0.29, D * (0.2 + B * 0.3)], [W * (0.74 + B * 0.32), H * (0.28 + B * 0.06), D * (0.8 + B * 0.46)], T.c1, 0.045), ell([0, leg + H * 0.07, D * (0.2 + B * 0.32)], [W * (0.68 + B * 0.26), H * 0.15, D * (0.68 + B * 0.42)], T.c1, 0.022),
      paint(ell([0, leg + H * 0.27, D * (1.0 + B * 0.85)], [W * (0.6 + B * 0.2), H * 0.27, D * 0.62], T.c2)), paint(ell([0, leg + H * 0.25, D * (1.0 + B * 0.95)], [W * (0.42 + B * 0.16), H * 0.2, D * 0.5], T.c3)),
      carve(ell([0, leg + H * 0.21, D * (1.02 + B * 0.78)], [0.024, 0.03, 0.05], T.ds), 0.022), ...both((s) => carve(cone([W * 0.5 * s, leg + H * 0.17, D * (0.95 + B * 0.55)], [W * 0.85 * s, leg + H * 0.21, D * 0.5], 0.008, 0.012, o.c), 0.02) as unknown as Prim[]),
    ] : [
      ell([0, leg + H * 0.3, 0.0], [W * 0.7, H * 0.3, D * 0.84], o.c, 0.08), ...[0, 1, 2].flatMap((i) => both((s) => [ell([W * 0.17 * s, leg + H * (0.45 - i * 0.135), D * (0.8 - i * 0.03)], [W * 0.185, H * 0.066, D * 0.16], T.c1, 0.018)])), ...both((s) => [ell([W * 0.5 * s, leg + H * 0.27, D * 0.45], [W * 0.2, H * 0.2, D * 0.4], o.c, 0.04)]),
      paint(ell([0, leg + H * 0.34, D * 1.1], [W * 0.36, H * 0.3, D * 0.4], T.c2)),
    ]),
  ];
  // verrugas e manchas nas costas, no ombro e no braço
  const verrugas = (n: number, p: (u: number, v: number) => V3, r = 0.018): Prim[] => (vivo && !o.peludo ? Array.from({ length: n }, () => { const q = p(rnd(), rnd()), k = r * (0.6 + rnd() * 0.8); return ell(q, [k, k, k], T.ds, 0.008); }) : []);
  if (vivo && !o.vestido) trunk.push(...verrugas(o.verruga ?? 7, (u, v) => { const t = (u * 2 - 1) * 1.2; return [sin(t) * W * 0.78, sh + 0.06 - v * H * 0.4, -D * 0.38 - cos(t) * D * 0.72]; }), ...(o.peludo ? [] : [paint(ell([-W * 0.6, sh - H * 0.32, D * 0.6], [0.055, 0.075, 0.12], T.ds)), paint(ell([W * 0.72, sh - H * 0.5, D * 0.3], [0.05, 0.06, 0.12], T.ds))]));
  const em = (x: number, y: number, tras = false): V3 => {
    const q = tras ? 1 : -1; let z = -q * 1.1;
    for (let i = 0; i < 60; i++) { const d = field(trunk, x, y, z); if (d < 0.003) break; z += q * Math.max(0.004, d * 0.8); if (z * q > 0) break; }
    return [x, y, z];
  };
  const bones: Bone[] = [
    { at: [0, leg, 0], parent: -1, prims: [o.rock ? box([0, leg, 0], [W * 0.55, 0.09, D * 0.7], o.d, 0.04) : ell([0, leg + 0.01, 0], [W * 0.75, 0.13, D * 0.85], o.c, 0.06), ...(vivo ? both((s) => [ell([W * 0.36 * s, leg - 0.02, -D * 0.55], [W * 0.36, 0.12, D * 0.42], o.c, 0.04)]) : [])] },
    { at: [0, leg + H * 0.15, 0], parent: 0, prims: [...trunk, ...(o.body?.({ hip: leg, sh, W, D, em }) ?? [])], sheet: o.sheet },
    { at: [0, leg + H, nz], parent: 1, prims: mvAll(o.head(0), [0, leg + H, nz]) },
  ];
  const len = al, elb = sh - len * 0.46, hy = sh - len * 0.98;
  for (const s of [1, -1]) {
    const x = W + a0 * 0.35, a: V3 = [x * s, sh, 0], e: V3 = [(x + 0.11 + (o.open ?? 0)) * s, elb, 0], h: V3 = [(x + 0.2 + (o.open ?? 0) * 1.5) * s, hy + 0.02, 0.06], p = bones.length, hold = s > 0 ? o.L : o.R;
    if (vivo) {
      const m1 = entre(a, e, 0.52), f1 = entre(e, h, 0.26), pu = entre(e, h, 0.86), hc: V3 = [h[0], h[1] - hd * 0.4, h[2] + 0.02], U = mistura(o.l, "#f4ead2", 0.45);
      bones.push({ at: a, parent: 1, prims: [
        cone(a, e, a0 * 0.86, a0 * 0.62, o.c, 0.05), // ombro em três feixes, com o sulco entre eles
        ell([a[0] - 0.004 * s, a[1], a[2]], [a0 * 0.98, a0 * 1.04, a0 * 1.0], T.ds, 0.03),
        ...[-1, 0, 1].map((q) => cone([a[0] + (q ? 0.1 : 0.42) * a0 * s, a[1] + a0 * (q ? 0.42 : 0.5), a[2] + q * a0 * 0.62], [a[0] + (q ? 0.42 : 0.62) * a0 * s, a[1] - a0 * 0.92, a[2] + q * a0 * 0.3], a0 * 0.56, a0 * 0.26, q > 0 ? o.c : T.ds, 0.016)),
        ell([m1[0] - 0.01 * s, m1[1], m1[2] + a0 * 0.36], [a0 * 0.62, len * 0.155, a0 * 0.56], o.c, 0.03), ell([m1[0] + 0.02 * s, m1[1] + 0.01, m1[2] - a0 * 0.36], [a0 * 0.62, len * 0.17, a0 * 0.56], T.ds, 0.035),
        ...verrugas(4, (u, v) => { const t = (u * 2 - 1) * 1.6; return [a[0] + cos(t) * a0 * 1.12 * s, a[1] + a0 * (0.9 - v * 1.4), a[2] + sin(t) * a0 * 1.05]; }, 0.016),
      ] });
      const lim: Prim[] = [
        ell(e, [a0 * 0.62, a0 * 0.6, a0 * 0.62], o.c, 0.03), cone(e, f1, a0 * 0.6, a1 * 1.08, o.c, 0.04), cone(f1, pu, a1 * 1.1, a1 * 0.7, o.c, 0.04), cone(pu, h, a1 * 0.7, a1 * 0.72, o.c, 0.03),
        ell([f1[0] + a1 * 0.42 * s, f1[1] + 0.01, f1[2] + 0.01], [a1 * 0.78, len * 0.14, a1 * 0.84], T.ds, 0.035),
        // palma
        box([hc[0], hc[1] + hd * 0.18, hc[2]], [hd * 0.5, hd * 0.6, hd * 0.68], o.c, hd * 0.36, [0, 0, 0], 0.03),
      ];
      if (hold) {
        // punho fechado em volta do cabo (que passa em z)
        for (let i = 0; i < 4; i++) {
          const z = hc[2] + (0.6 - i * 0.4) * hd, r = hd * 0.235, q = (t: number, R: number): V3 => [hc[0] + cos(t) * R * s, hc[1] + sin(t) * R, z];
          lim.push(cone(q(0.5, hd * 0.62), q(-0.7, hd * 0.68), r, r, o.c, 0.012), cone(q(-0.7, hd * 0.68), q(-1.9, hd * 0.62), r, r * 0.96, o.c, 0.01), cone(q(-1.9, hd * 0.62), q(-3.0, hd * 0.56), r * 0.96, r * 0.82, T.c1, 0.01), ell(q(-3.2, hd * 0.6), [r * 0.5, r * 0.62, r * 0.66], U, 0.003));
        }
        lim.push(cone([hc[0] - hd * 0.2 * s, hc[1] + hd * 0.5, hc[2] + hd * 0.42], [hc[0] - hd * 0.68 * s, hc[1] + hd * 0.18, hc[2] + hd * 0.62], hd * 0.27, hd * 0.24, o.c, 0.02), cone([hc[0] - hd * 0.68 * s, hc[1] + hd * 0.18, hc[2] + hd * 0.62], [hc[0] - hd * 0.62 * s, hc[1] - hd * 0.3, hc[2] + hd * 0.62], hd * 0.24, hd * 0.18, T.c1, 0.012));
      } else {
        // mão aberta, dedos meio dobrados pra dentro
        for (let i = 0; i < 4; i++) {
          const z = hc[2] + (0.56 - i * 0.38) * hd, r = hd * (i === 3 ? 0.2 : 0.235), l = i === 3 ? 0.82 : i === 1 ? 1.06 : 1, k0: V3 = [hc[0] + hd * 0.08 * s, hc[1] - hd * 0.3, z], k1: V3 = [hc[0] + hd * 0.04 * s, hc[1] - hd * (0.3 + 0.62 * l), z + hd * 0.05], k2: V3 = [hc[0] - hd * 0.24 * s, hc[1] - hd * (0.3 + 1.08 * l), z + hd * 0.07];
          lim.push(ell(k0, [r * 1.12, r * 1.05, r * 1.02], T.ds, 0.014), cone(k0, k1, r, r * 0.94, o.c, 0.012), cone(k1, k2, r * 0.96, r * 0.72, T.c1, 0.01), o.garra ? cone([k2[0], k2[1] + r * 0.2, k2[2]], [k2[0] - o.garra * 0.35 * s, k2[1] - o.garra, k2[2] + o.garra * 0.3], r * 0.62, 0.003, IV, 0.006) : ell([k2[0] + r * 0.3 * s, k2[1] - r * 0.28, k2[2]], [r * 0.5, r * 0.62, r * 0.55], U, 0.003));
        }
        const t0: V3 = [hc[0] - hd * 0.12 * s, hc[1] + hd * 0.34, hc[2] + hd * 0.56], t1: V3 = [hc[0] - hd * 0.3 * s, hc[1] - hd * 0.12, hc[2] + hd * 0.96], t2: V3 = [hc[0] - hd * 0.46 * s, hc[1] - hd * 0.52, hc[2] + hd * 0.98];
        lim.push(cone(t0, t1, hd * 0.29, hd * 0.25, o.c, 0.02), cone(t1, t2, hd * 0.25, hd * 0.18, T.c1, 0.012), ell([t2[0], t2[1] - hd * 0.06, t2[2] + hd * 0.08], [hd * 0.13, hd * 0.15, hd * 0.12], U, 0.003));
      }
      bones.push({ at: e, parent: p, prims: [...lim, ...(o.arms?.(s, a, e, h) ?? []), ...(hold?.(hc) ?? [])] });
      continue;
    }
    bones.push({ at: a, parent: 1, prims: o.rock ? (o.arms?.(s, a, e, h) ?? []) .slice(0, 0).concat([ell(a, [a0, a0, a0], o.c, k), cone(a, e, a0 * 0.8, a0 * 0.72, o.d, k)]) : [ell(a, [a0 * 1.12, a0 * 1.1, a0 * 1.1], o.c, 0.05), cone(a, e, a0 * 0.95, (a0 + a1) * 0.45, o.c, 0.05)] });
    bones.push({ at: e, parent: p, prims: [cone(e, h, (a0 + a1) * 0.46, a1, o.c, k), ell([h[0], h[1] - hd * 0.4, h[2] + 0.02], [hd * 0.85, hd, hd * 0.95], o.c, k), ...(o.arms?.(s, a, e, h) ?? []), ...(hold?.([h[0], h[1] - hd * 0.4, h[2] + 0.02]) ?? [])] });
  }
  for (const s of [1, -1]) {
    const a: V3 = [hx * s, leg, 0], kn: V3 = [(hx + 0.03) * s, leg * 0.5, 0.03], f: V3 = [(hx + 0.04) * s, 0.07, 0], p = bones.length;
    if (vivo) {
      const U = mistura(o.l, "#f4ead2", 0.45), ca = entre(kn, f, 0.34), x = f[0];
      bones.push({ at: a, parent: 0, prims: [cone(a, kn, lr * 1.22, lr * 0.92, o.c, 0.05), ell([a[0] + 0.01 * s, leg * 0.74, lr * 0.42], [lr * 0.86, leg * 0.2, lr * 0.7], T.c1, 0.035), ell([a[0] + lr * 0.35 * s, leg * 0.78, -lr * 0.2], [lr * 0.8, leg * 0.2, lr * 0.9], T.ds, 0.04)] });
      bones.push({ at: kn, parent: p, prims: [
        ell([kn[0], kn[1] + 0.01, kn[2] + lr * 0.42], [lr * 0.62, lr * 0.58, lr * 0.46], T.ds, 0.025), cone(kn, f, lr * 0.86, lr * 0.68, o.c, 0.04), ell([ca[0], ca[1], ca[2] - lr * 0.4], [lr * 0.86, leg * 0.16, lr * 0.74], o.c, 0.035), ...both((q) => [ell([x + lr * 0.68 * q, 0.1, -0.01], [lr * 0.22, lr * 0.22, lr * 0.22], T.ds, 0.02)]),
        // pé largo: calcanhar, peito e três dedos com unha
        ell([x, 0.055, -lr * 0.35], [lr * 0.8, 0.055, lr * 0.62], o.c, 0.03), ell([x, 0.075, lr * 0.45], [lr * 0.98, 0.075, lr * 1.05], o.c, 0.04), ...[-1, 0, 1].flatMap((i) => [ell([x + i * lr * 0.64, 0.046, lr * (1.5 - abs(i) * 0.14)], [lr * 0.37, 0.047, lr * 0.44], T.c1, 0.012), o.garra ? cone([x + i * lr * 0.66, 0.06, lr * (1.76 - abs(i) * 0.15)], [x + i * lr * 0.74, 0.012, lr * (1.8 - abs(i) * 0.15) + o.garra * 0.75], lr * 0.2, 0.003, IV, 0.004) : ell([x + i * lr * 0.66, 0.052, lr * (1.86 - abs(i) * 0.15)], [lr * 0.21, 0.026, lr * 0.15], U, 0.003)]),
        ...(o.legs?.(s, kn, f) ?? []),
      ] });
      continue;
    }
    bones.push({ at: a, parent: 0, prims: [cone(a, kn, lr * 1.12, lr * 0.9, o.c, k)] });
    bones.push({ at: kn, parent: p, prims: [cone(kn, f, lr * 0.9, lr * 0.85, o.c, k), o.rock ? box([f[0], 0.06, 0.05], [lr * 1.05, 0.06, lr * 1.45], o.d, 0.03) : ell([f[0], 0.055, 0.07], [lr * 1.05, 0.062, lr * 1.6], o.c, 0.03), ...(o.legs?.(s, kn, f) ?? [])] });
  }
  const m = o.mode ?? "bate";
  if (o.mais) bones.push(...o.mais([0, leg + H, nz]));
  return {
    bones, fino: o.fino, voxel: o.voxel ?? 0.0222, blend: o.rock ? 0.03 : a0 * 1.3, k: o.rock ? 0.008 : 0.04, top: o.top ?? leg + H + 0.4 * (o.hs ?? 1.15), scale: o.scale ?? 1.2, lean: LEAN, stride: leg * 2.4, big: [[2, o.hs ?? 1.15]], tex: (h) => o.tex?.[h] ?? (vivo && T.set.has(h) ? (o.couro ?? (o.peludo ? 12 : 14)) : 0), glow: o.glow, alpha: o.alpha, dorso: vivo ? 0.2 : undefined, abre: { 3: 0.42, 5: -0.42 }, pele: vivo ? [...T.set, ...(o.pele ?? [])] : undefined, pelo: o.pelo ?? (o.peludo ? { cols: [o.c, T.ds], n: 60, len: 0.13, r: 0.036, flow: [0, -1, -0.15], cor: [o.c, T.ds, T.ds, T.c1] } : undefined),
    anim: o.gesto ?? (({ t, phase, run, st, k, B, root }) => {
      const s = sin(phase), dead = st === "dead", w = st === "windup" ? k : 0, h = st === "strike" ? k : 0, hit = st === "hit" ? 1 - k : 0, on = st === "windup" || st === "strike", br = sin(t * 1.9), stiff = m === "duro" ? 0.6 : 1;
      const lean = m === "macaco" ? 0.42 : 0.04 + run * 0.1;
      E(B[0], 0, s * 0.1 * run * stiff, cos(phase) * 0.05 * run);
      E(B[1], lean + br * 0.02 - 0.3 * hit - 0.35 * w + (st === "strike" ? -0.35 + 0.95 * h : 0), -s * 0.18 * run * stiff);
      E(B[2], -lean * 0.8 + sin(t * 1.3) * 0.05 + (on ? 0.1 : 0) + (dead ? 0.4 * k : 0), run < 0.3 ? sin(t * 0.8) * 0.3 * stiff : 0);
      E(B[7], -s * 0.6 * run), E(B[8], max(0, cos(phase)) * 0.9 * run), E(B[9], s * 0.6 * run), E(B[10], max(0, -cos(phase)) * 0.9 * run);
      const lx = s * 0.45 * run - lean, rx = -s * 0.45 * run - lean, both2 = m === "punho" || m === "macaco" || m === "duro";
      E(B[3], lx, 0, -0.04 + br * 0.02), E(B[4], -0.35 - 0.25 * run), E(B[5], rx * (o.R ? 0.6 : 1) - (o.R ? 0.15 : 0), 0, 0.04 - br * 0.02), E(B[6], (o.R ? -0.95 : -0.35) - 0.2 * run);
      if (st === "windup") { E(B[5], -2.6 * k, 0, -0.25), E(B[6], -0.7 * k); if (both2) E(B[3], -2.6 * k, 0, 0.25), E(B[4], -0.7 * k); else E(B[3], -0.6 * k, 0, 0.35); }
      if (st === "strike") { E(B[5], -2.6 + 2.5 * k, 0, -0.2), E(B[6], -0.7 + 0.5 * k); if (both2) E(B[3], -2.6 + 2.5 * k, 0, 0.2), E(B[4], -0.7 + 0.5 * k); }
      root.position.set(0, dead ? -(leg * 0.75) * k : abs(s) * 0.04 * run - 0.05 * h, st === "strike" ? 0.2 * sin(k * PI) : 0);
      root.rotation.set(dead ? -1.35 * k : 0, 0, dead ? 0.15 * k : 0);
    }),
  };
}
// tons da pele: `ds` costas e nó, `c1` a `c3` clareando pra barriga
const tonsC = new Map<string, { ds: string; c1: string; c2: string; c3: string; set: Set<string> }>();
export function tons(c: string, d: string, l: string) {
  const k = c + d + l;
  let t = tonsC.get(k);
  if (!t) { const ds = mistura(c, d, 0.34), c1 = mistura(c, l, 0.16), c2 = mistura(c, l, 0.42), c3 = mistura(c, l, 0.66); tonsC.set(k, (t = { ds, c1, c2, c3, set: new Set([c, d, l, ds, c1, c2, c3]) })); }
  return t;
}
// cara de ogro e de troll: testa pesada, olho fundo com pálpebra, narigão, beiço de baixo e presa saindo da gengiva
export const ogre = (c: string, d: string, l: string, o: { tusk?: number; ear?: number; nose?: number; eye?: string; iris?: string; hair?: string; bald?: boolean; band?: string; scar?: boolean; ring?: string } = {}) => (y: number): Prim[] => {
  const { ds, c1, c2, c3 } = tons(c, d, l), n = o.nose ?? 1, tk = o.tusk ?? 1, er = o.ear ?? 1, eye = o.eye ?? "#fff0b0", iris = o.iris ?? "#a8401c";
  return [
    ell([0, y + 0.13, -0.01], [0.152, 0.15, 0.158], c, 0.04), ell([0, y + 0.06, 0.05], [0.142, 0.1, 0.13], c, 0.05), ell([0, y - 0.025, 0.075], [0.146, 0.088, 0.12], c1, 0.045), box([0, y - 0.078, 0.128], [0.08, 0.03, 0.045], c1, 0.026, [0.15, 0, 0], 0.04),
    // queixada, papo e papada
    ...both((s) => [ell([0.115 * s, y - 0.02, 0.035], [0.05, 0.062, 0.07], c, 0.035), ell([0.098 * s, y + 0.075, 0.108], [0.052, 0.04, 0.05], c1, 0.035)]), ell([0, y - 0.1, 0.03], [0.11, 0.05, 0.09], c1, 0.04),
    // sobrancelha de osso, inclinada pra dentro
    ...both((s) => [cone([0.014 * s, y + 0.148, 0.166], [0.126 * s, y + 0.186, 0.098], 0.036, 0.028, ds, 0.022), carve(ell([0.066 * s, y + 0.123, 0.172], [0.036, 0.024, 0.032], c), 0.018)]), carve(cone([-0.012, y + 0.2, 0.152], [0.0, y + 0.158, 0.2], 0.006, 0.01, c), 0.014), carve(cone([-0.07, y + 0.222, 0.118], [0.07, y + 0.222, 0.118], 0.006, 0.006, c), 0.014),
    // olho: globo, íris, pupila, brilho, pálpebra pesada e olheira
    ...both((s) => [ell([0.065 * s, y + 0.122, 0.143], [0.028, 0.0235, 0.02], eye, 0.002), ell([0.061 * s, y + 0.119, 0.158], [0.0135, 0.0145, 0.008], iris, 0.001), ell([0.06 * s, y + 0.119, 0.1645], [0.0066, 0.0085, 0.004], DK, 0), ell([0.066 * s, y + 0.126, 0.166], [0.0038, 0.0038, 0.003], "#ffffff", 0), ell([0.066 * s, y + 0.139, 0.146], [0.034, 0.0135, 0.0235], ds, 0.004), cone([0.034 * s, y + 0.096, 0.155], [0.1 * s, y + 0.102, 0.128], 0.0085, 0.006, ds, 0.012)]),
    // nariz: ponte torta, batata e asas com o buraco
    cone([0.003, y + 0.13, 0.158], [0, y + 0.074, 0.2], 0.022, 0.034 * n, c1, 0.02), ell([0, y + 0.062, 0.205 + 0.008 * n], [0.042 * n, 0.034 * n, 0.036 * n], c2, 0.016), ...both((s) => [ell([0.034 * s * n, y + 0.052, 0.19], [0.023 * n, 0.02 * n, 0.024 * n], c1, 0.012), paint(ell([0.021 * s * n, y + 0.037, 0.215 + 0.004 * n], [0.0115 * n, 0.012, 0.022], "#2a1412")), cone([0.05 * s * n, y + 0.045, 0.172], [0.09 * s, y - 0.012, 0.14], 0.0075, 0.005, ds, 0.014)]),
    // boca: rasgo escuro, beiço de baixo pra fora, dentes tortos
    carve(ell([0, y - 0.006, 0.205], [0.098, 0.015, 0.06], c), 0.01), paint(ell([0, y - 0.006, 0.19], [0.1, 0.0165, 0.07], "#2e1012")), ...chain([[-0.092, y - 0.016, 0.142], [-0.045, y - 0.034, 0.186], [0.045, y - 0.034, 0.186], [0.092, y - 0.016, 0.142]], 0.0175, 0.0175, c2, 0.012),
    ...[-0.034, -0.012, 0.014, 0.036].map((x, i) => box([x, y - 0.016, 0.184], [0.0085, 0.011 + (i % 2) * 0.004, 0.007], i === 2 ? "#d8c890" : IV, 0.004, [0, 0, (i - 1.5) * 0.12], 0.002)),
    ...both((s) => [ell([0.071 * s, y - 0.022, 0.172], [0.024, 0.016, 0.02], "#8a4a44", 0.006), cone([0.071 * s, y - 0.026, 0.172], [0.086 * s, y + 0.026 * tk, 0.196], 0.0205, 0.0165, "#d8c498", 0.004), cone([0.086 * s, y + 0.026 * tk, 0.196], [0.08 * s, y + 0.078 * tk, 0.184], 0.0165, 0.003, IV, 0.004)]),
    // orelha com concha, e um rasgo na ponta
    ...both((s) => [cone([0.138 * s, y + 0.095, -0.005], [(0.15 + 0.085 * er) * s, y + 0.142, -0.022], 0.046, 0.036, c, 0.018, { sz: 0.6 } as Partial<Prim>), cone([(0.15 + 0.085 * er) * s, y + 0.142, -0.022], [(0.15 + 0.19 * er) * s, y + 0.13 - 0.02 * er, -0.055], 0.036, 0.005, c, 0.012, { sz: 0.6 } as Partial<Prim>), paint(cone([0.158 * s, y + 0.108, 0.02], [(0.15 + 0.12 * er) * s, y + 0.138, 0.0], 0.019, 0.012, c3, 0))]),
    ...(o.ring ? [0, 1, 2, 3, 4, 5, 6, 7].map((i) => cone([-(0.15 + 0.07 * er) + sin(i * 0.785) * 0.022, y + 0.075 + cos(i * 0.785) * 0.022, -0.01], [-(0.15 + 0.07 * er) + sin((i + 1) * 0.785) * 0.022, y + 0.075 + cos((i + 1) * 0.785) * 0.022, -0.01], 0.0065, 0.0065, o.ring!, 0.001)) : []),
    ...(o.scar ? [paint(cone([0.02, y + 0.21, 0.14], [0.1, y + 0.05, 0.14], 0.007, 0.006, mistura(c, "#c85a4a", 0.5), 0)), ...[0, 1, 2].map((i) => paint(cone([0.022 + i * 0.026, y + 0.186 - i * 0.045, 0.15], [0.052 + i * 0.026, y + 0.196 - i * 0.045, 0.15], 0.0035, 0.0035, mistura(c, "#c85a4a", 0.5), 0)))] : []),
    ...(o.hair ? [ell([0, y + 0.262, -0.012], [0.055, 0.03, 0.06], o.hair, 0.01), ring([0, y + 0.288, -0.016], 0.03, 0.013, "#a8783a", 0.002), ...[[0, 0.2, -0.03], [0.045, 0.16, 0.0], [-0.05, 0.15, -0.03], [0.02, 0.14, -0.12], [-0.03, 0.17, -0.1]].flatMap(([x, h, z], i) => [cone([x * 0.3, y + 0.295, -0.016 + z * 0.2], [x * 0.9, y + 0.295 + h * 0.62, z - 0.01], 0.024, 0.021, i % 2 ? o.hair! : mistura(o.hair!, "#000000", 0.25), 0.008), cone([x * 0.9, y + 0.295 + h * 0.62, z - 0.01], [x * 1.9, y + 0.295 + h * 0.7, z * 2 - 0.05], 0.021, 0.003, i % 2 ? o.hair! : mistura(o.hair!, "#000000", 0.25), 0.006)])] : []),
    ...(o.band ? [ring([0, y + 0.196, -0.004], 0.15, 0.022, o.band, 0.004), ring([0, y + 0.222, -0.006], 0.142, 0.017, mistura(o.band, "#000000", 0.25), 0.004), ell([0.03, y + 0.2, -0.165], [0.03, 0.026, 0.022], o.band, 0.004), cone([0.03, y + 0.195, -0.17], [0.075, y + 0.06, -0.21], 0.014, 0.024, o.band, 0.003), cone([0.025, y + 0.195, -0.17], [0.01, y + 0.09, -0.22], 0.012, 0.02, mistura(o.band, "#000000", 0.25), 0.003)] : []),
  ];
};
// tanga: duas camadas de tira de couro, cinto grosso com tachas e um crânio de fivela
export const loin = (col: string, d: string) => ({ hip, W, D, em }: Pick<Tronco, "hip" | "W" | "D"> & Partial<Tronco>): Prim[] => { const fz = max(D * 1.1, em ? em(0, hip + 0.085)[2] + 0.012 : 0); return [
  ell([0, hip + 0.01, 0], [W * 0.97, 0.12, D * 1.1], d, 0.012),
  ...[0, 1].flatMap((k) => Array.from({ length: 9 }, (_, i) => { const a = ((i + k * 0.5) / 9) * 2 * PI, L = k ? 0.17 : 0.27 + (i % 3) * 0.035, q = k ? 1.06 : 1; return cone([sin(a) * W * 0.86 * q, hip - 0.01, cos(a) * D * 0.98 * q], [sin(a) * W * 1.06 * q, hip - L, cos(a) * D * 1.24 * q], 0.074, 0.032, (i + k) % 2 ? mistura(col, d, 0.4) : col, 0.008, { sz: 0.5 } as Partial<Prim>); })),
  ring([0, hip + 0.075, 0], W * 0.93, 0.03, "#4a3020", 0.004, { sz: (D * 1.08) / W } as Partial<Prim>), ring([0, hip + 0.115, 0], W * 0.92, 0.014, "#8a6a44", 0.003, { sz: (D * 1.08) / W } as Partial<Prim>), ring([0, hip + 0.036, 0], W * 0.95, 0.014, "#8a6a44", 0.003, { sz: (D * 1.08) / W } as Partial<Prim>),
  ...Array.from({ length: 10 }, (_, i) => { const a = ((i + 0.5) / 10) * 2 * PI; return ell([sin(a) * (W * 0.93 + 0.028), hip + 0.075, cos(a) * (W * 0.93 + 0.028) * ((D * 1.08) / W)], [0.015, 0.015, 0.015], "#b08a4a", 0.002); }),
  ell([0, hip + 0.085, fz], [0.055, 0.052, 0.045], "#e0d4b0", 0.008), ell([0, hip + 0.045, fz + 0.008], [0.036, 0.026, 0.034], "#e0d4b0", 0.012), ...both((s) => [paint(ell([0.022 * s, hip + 0.085, fz + 0.045], [0.014, 0.016, 0.022], "#241814")), cone([0.05 * s, hip + 0.11, fz - 0.005], [0.1 * s, hip + 0.15, fz - 0.02], 0.014, 0.003, "#c8b88c", 0.004)]),
]; };
// porrete: raiz de árvore com nós, cinta de ferro e cravo
export const club = (h: V3, c = "#7a5434", stud = "#8a94a4"): Prim[] => {
  const e = mistura(c, "#000000", 0.3), v = (x: number, y: number, z: number): V3 => [h[0] + x, h[1] + y, h[2] + z];
  return [
    cone(v(0, 0, -0.2), v(0, 0, 0.14), 0.034, 0.038, c, 0.004), ell(v(0, 0, -0.21), [0.05, 0.05, 0.038], e, 0.008), ...[-0.1, -0.04, 0.02, 0.08].map((z) => ell(v(0, 0, z), [0.046, 0.046, 0.02], "#5a3a24", 0.003)),
    cone(v(0, 0, 0.12), v(0.01, 0, 0.36), 0.04, 0.082, c, 0.01), cone(v(0.01, 0, 0.36), v(0, 0, 0.62), 0.082, 0.108, c, 0.02), ell(v(0, 0, 0.64), [0.112, 0.108, 0.085], c, 0.02), ...[[0.09, 0.03, 0.3, 0.035], [-0.09, 0.02, 0.47, 0.044], [0.03, 0.1, 0.55, 0.036], [0.02, -0.09, 0.38, 0.038]].map(([x, y, z, r]) => ell(v(x, y, z), [r, r, r * 1.2], e, 0.018)),
    ...[0.42, 0.58].map((z) => ell(v(0, 0, z), [0.112 + (z - 0.42) * 0.1, 0.11 + (z - 0.42) * 0.1, 0.022], mistura(stud, "#20242c", 0.45), 0.003)),
    ...Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, z = 0.4 + (i % 3) * 0.105, r = 0.09 + (z - 0.4) * 0.09; return cone(v(sin(a) * r, cos(a) * r, z), v(sin(a) * (r + 0.105), cos(a) * (r + 0.105), z + 0.02), 0.026, 0.003, stud, 0.004); }),
  ];
};
const boulder = (h: V3, c: string, d: string, r = 0.19): Prim[] => {
  const o: V3 = [h[0], h[1] - 0.02, h[2] + r * 0.9], e = mistura(c, "#000000", 0.28), g = dado(7);
  return [ell(o, [r, r * 0.95, r], c, 0.006), ...Array.from({ length: 9 }, () => { const a = g() * 6.28, b = g() * 2 - 1, q = Math.sqrt(1 - b * b); return box([o[0] + cos(a) * q * r * 0.62, o[1] + b * r * 0.62, o[2] + sin(a) * q * r * 0.62], [r * 0.4, r * 0.36, r * 0.42], g() < 0.5 ? c : mistura(c, "#ffffff", 0.16), 0.03, [g() * 3, g() * 3, g() * 3], 0.012); }), ...[0, 1, 2].map((i) => { const a = i * 2.1 + 0.4; return carve(cone([o[0] + cos(a) * r * 0.5, o[1] + r * 0.95, o[2] + sin(a) * r * 0.5], [o[0] + cos(a + 0.7) * r * 1.02, o[1] - r * 0.1, o[2] + sin(a + 0.7) * r * 1.02], 0.008, 0.014, e), 0.01); }), ell([o[0], o[1] + r * 0.82, o[2]], [r * 0.62, r * 0.2, r * 0.6], d, 0.02)];
};
export const furG = (y: number, W: number, D: number, a: string, b: string, n = 10, len = 0.18): Prim[] => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * PI; return cone([sin(t) * W * 0.8, y, cos(t) * D * 0.9], [sin(t) * W * 1.15, y - len, cos(t) * D * 1.3], 0.085, 0.012, i % 2 ? a : b, 0.02); });

// pedras empilhadas, com o brilho escapando pelas frestas
// monte de lascas em volta de um centro: blocos menores, girados, no tom da pedra
export const lascas = (rnd: () => number, c: V3, r: V3, n: number, t: number, cols: string[]): Prim[] => Array.from({ length: n }, (_, i) => {
  const a = rnd() * 2 * PI, u = rnd() * 1.6 - 0.6, q = Math.sqrt(max(0, 1 - u * u)), k = t * (0.55 + rnd() * 0.75);
  return box([c[0] + cos(a) * q * r[0], c[1] + u * r[1], c[2] + sin(a) * q * r[2]], [k, k * (0.6 + rnd() * 0.5), k * (0.7 + rnd() * 0.4)], cols[i % cols.length], k * 0.22, [rnd() * 1.6 - 0.8, rnd() * 3, rnd() * 1.6 - 0.8], 0.004);
});
export const golem = (c: string, d: string, l: string, eye: string, o: Partial<BipO> & { crack?: string; crown?: Prim[]; mossy?: string } = {}): Def => {
  const c2 = mistura(c, d, 0.4), c3 = mistura(c, "#e8dcd0", 0.16), g = c.charCodeAt(1) * 7 + d.charCodeAt(3), rnd = dado(g), tx = o.tex?.[c] ?? 9, cr = o.crack;
  return biped({ c, d, l, rock: true, leg: 0.5, lr: 0.125, T: [0.36, 0.62, 0.26], arm: [0.74, 0.15, 0.14], hand: 0.17, mode: "punho", hs: 1.1, neck: 0.08, voxel: 0.0185,
    head: (y) => [
      box([0, y + 0.08, 0.02], [0.145, 0.12, 0.135], c, 0.035, [0.06, 0, 0]), box([0, y + 0.175, -0.01], [0.12, 0.05, 0.12], c3, 0.03, [-0.1, 0.15, 0.04]), box([0, y + 0.15, 0.14], [0.145, 0.03, 0.05], c2, 0.012, [0.28, 0, 0]), ...both((s) => [box([0.14 * s, y + 0.05, 0.06], [0.04, 0.085, 0.08], c2, 0.02, [0, 0.25 * s, 0.1 * s]), carve(box([0.065 * s, y + 0.09, 0.17], [0.046, 0.029, 0.04], d, 0.008), 0.006), ell([0.065 * s, y + 0.09, 0.148], [0.038, 0.0255, 0.022], eye, 0.002), ell([0.065 * s, y + 0.09, 0.164], [0.017, 0.0125, 0.01], mistura(eye, "#ffffff", 0.7), 0.001)]),
      box([0, y + 0.055, 0.16], [0.026, 0.045, 0.024], c3, 0.012, [-0.2, 0, 0]), box([0, y - 0.045, 0.105], [0.115, 0.042, 0.085], c2, 0.02, [0.12, 0, 0]), paint(box([0, y - 0.005, 0.17], [0.09, 0.008, 0.06], cr ?? "#1e1a1c", 0.002)), ...(o.crown ?? [])],
    body: ({ hip, sh, W, D }) => [
      // peito em duas lajes, cintura de blocos encaixados e as costas em cascalho
      ...both((s) => [box([W * 0.44 * s, sh - 0.02, 0.02], [W * 0.5, 0.17, D * 0.95], s > 0 ? c : c3, 0.05, [0.05, 0.1 * s, -0.06 * s], 0.006), box([W * 0.38 * s, sh - 0.25, 0.02], [W * 0.38, 0.09, D * 0.78], s > 0 ? c2 : c, 0.03, [0, -0.08 * s, 0.05 * s], 0.006), box([W * 0.95 * s, sh + 0.1, -0.01], [0.14, 0.075, 0.16], c3, 0.035, [0.1, 0.2 * s, -0.28 * s], 0.006), box([W * 1.02 * s, sh + 0.02, 0.0], [0.11, 0.07, 0.14], c2, 0.03, [0, -0.2 * s, -0.12 * s], 0.006)]),
      box([0, sh - 0.12, -0.02], [W * 0.62, 0.2, D * 0.72], d, 0.05), box([0, sh - 0.37, 0], [W * 0.52, 0.055, D * 0.68], d, 0.02, [0, 0.12, 0]), box([-0.01, hip + 0.09, 0], [W * 0.6, 0.075, D * 0.76], c, 0.03, [0, -0.08, 0.02], 0.006), box([0, hip + 0.02, D * 0.6], [0.09, 0.075, 0.05], c2, 0.02, [0.1, 0, 0]),
      ...lascas(rnd, [0, sh + 0.02, -D * 0.6], [W * 0.8, 0.2, D * 0.5], 11, 0.085, [c, c2, c3]),
      ...(cr ? [...both((s) => chain([[0.02 * s, sh - 0.12, D * 1.0], [0.11 * s, sh - 0.02, D * 1.02], [0.17 * s, sh + 0.03, D * 0.99], [0.26 * s, sh + 0.12, D * 0.92]].slice(0, s > 0 ? 4 : 3) as V3[], 0.017, 0.007, cr, 0.002)), ...chain([[0.02, sh - 0.12, D * 1.0], [-0.03, sh - 0.22, D * 0.86], [0.05, sh - 0.31, D * 0.82]], 0.015, 0.006, cr, 0.002), ell([0, sh - 0.11, D * 0.96], [0.05, 0.062, 0.035], cr, 0.003), ell([0, sh - 0.11, D * 1.07], [0.024, 0.032, 0.014], "#ffffff", 0.002), ell([0, sh - 0.37, 0], [W * 0.5, 0.022, D * 0.66], cr, 0.002)] : []),
      ...(o.mossy ? [ell([0, sh + 0.16, -0.05], [W * 0.72, 0.045, D * 0.7], o.mossy, 0.02), ...both((s) => [ell([W * 0.95 * s, sh + 0.175, -0.01], [0.125, 0.032, 0.13], o.mossy!, 0.012), ell([W * 0.5 * s, sh + 0.1, D * 0.8], [0.09, 0.04, 0.05], o.mossy!, 0.015), ...mecha([[W * 0.8 * s, sh + 0.13, D * 0.62], [W * 0.84 * s, sh - 0.02, D * 0.86], [W * 0.8 * s, sh - 0.14, D * 0.84]], 0.024, 0.006, o.mossy!, 5)])] : [])],
    arms: (s, _a, e, h) => [
      // antebraço de blocos e punho com quatro nós
      box([(e[0] + h[0]) / 2 + 0.01 * s, (e[1] + h[1]) / 2 + 0.03, (e[2] + h[2]) / 2 + 0.01], [0.115, 0.13, 0.125], c, 0.035, [0.12, 0.2 * s, 0.1 * s], 0.006), box([e[0] + 0.05 * s, e[1] - 0.0, e[2] - 0.05], [0.07, 0.08, 0.07], c3, 0.025, [0.4, 0.3 * s, 0.2 * s], 0.006), box([h[0], h[1] - 0.07, h[2] + 0.01], [0.135, 0.115, 0.125], c2, 0.035, [0, 0.1 * s, 0], 0.006), ...[-1.5, -0.5, 0.5, 1.5].map((i) => box([h[0] + i * 0.066, h[1] - 0.09 + (i % 1 ? 0 : 0.01), h[2] + 0.13], [0.03, 0.075, 0.045], i % 3 ? c3 : c, 0.014, [0.1, i * 0.08, 0], 0.003)), box([h[0] - 0.13 * s, h[1] - 0.05, h[2] + 0.08], [0.036, 0.05, 0.07], c, 0.016, [0.3, 0.3 * s, 0], 0.004), ...(cr ? [cone([h[0] + 0.12 * s, h[1] + 0.12, h[2] + 0.06], [h[0] + 0.1 * s, h[1] + 0.27, h[2] + 0.04], 0.012, 0.008, cr, 0.002)] : [])],
    legs: (s, kn, f) => [box([kn[0], kn[1] + 0.01, kn[2] + 0.07], [0.085, 0.085, 0.055], c3, 0.025, [0.1, 0.1 * s, 0], 0.006), box([f[0], (kn[1] + f[1]) / 2, 0.02], [0.115, 0.09, 0.115], c, 0.035, [0, 0.15 * s, 0.05 * s], 0.006), ...[-1, 0, 1].map((i) => box([f[0] + i * 0.08, 0.05, 0.2], [0.036, 0.045, 0.06], i ? c2 : c3, 0.016, [0, i * 0.12, 0], 0.003))],
    scale: 1.25, ...o, tex: { [c]: tx, [d]: tx, [c2]: tx, [c3]: tx, ...(o.tex ?? {}) }, pelo: o.mossy ? { cols: [o.mossy], n: 26, len: 0.06, r: 0.02, flow: [0, -0.6, 0.3], cor: [o.mossy, mistura(o.mossy, "#1e3018", 0.3), mistura(o.mossy, "#d8d890", 0.25)] } : undefined });
};

export const GIGANTES: Record<string, () => Def> = {
  ogro: () => biped({ c: "#7f8a48", d: "#434b26", l: "#c2b884", belly: 0.75, T: [0.36, 0.64, 0.27], leg: 0.46, lr: 0.13, arm: [0.72, 0.145, 0.11], head: ogre("#7f8a48", "#434b26", "#c2b884", { hair: "#4a3020", ring: "#c8a04a" }), body: loin("#8a5c38", "#5f3c24"), R: (h) => club(h), scale: 1.3 }),
  "ogro-atirador": () => biped({ c: "#a27a48", d: "#573c20", l: "#d6b684", belly: 0.35, T: [0.38, 0.62, 0.25], leg: 0.48, lr: 0.12, arm: [0.8, 0.155, 0.125], head: ogre("#a27a48", "#573c20", "#d6b684", { tusk: 1.4, band: "#b8382c", nose: 1.25, scar: true }), body: (g) => [...loin("#6a6a72", "#45454e")(g), ...cinta(g, [[g.W * 0.72, g.sh + 0.1], [0, g.sh - 0.24], [-g.W * 0.62, g.hip + 0.14]], 0.036, "#4e3220"), ...cinta(g, [[g.W * 0.7, g.sh + 0.1], [g.W * 0.5, g.sh + 0.09], [-g.W * 0.6, g.hip + 0.2]].map((q) => q as [number, number]), 0.034, "#4e3220", true), ...[0.3, 0.55].map((t) => { const e = g.em(g.W * (0.72 - t * 0.9), g.sh + 0.1 - t * 0.46); return ell([e[0], e[1], e[2] + 0.03], [0.034, 0.034, 0.03], "#8f9296", 0.004); })], R: (h) => boulder(h, "#8f9296", "#6f9a4a", 0.21), mode: "joga", scale: 1.28 }),
  "ogro-filhote": () => biped({ c: "#94a052", d: "#4e582c", l: "#cfc88c", belly: 0.9, T: [0.26, 0.42, 0.21], leg: 0.27, lr: 0.095, arm: [0.44, 0.095, 0.075], hand: 0.085, head: ogre("#94a052", "#4e582c", "#cfc88c", { tusk: 0.6, ear: 1.3, hair: "#8a4a2a", eye: "#ffffff" }), body: loin("#d8d0bc", "#b0a488"), R: (h) => [cone([h[0], h[1], h[2] - 0.05], [h[0], h[1], h[2] + 0.24], 0.024, 0.028, IV, 0.004), ell([h[0] + 0.03, h[1], h[2] + 0.27], [0.045, 0.045, 0.04], IV, 0.01), ell([h[0] - 0.03, h[1], h[2] + 0.27], [0.045, 0.045, 0.04], IV, 0.01), ell([h[0], h[1], h[2] + 0.15], [0.07, 0.07, 0.08], "#b0583a", 0.01)], hs: 1.5, voxel: 0.0145, verruga: 0, scale: 1.05 }),
  brutamontes: () => biped({ c: "#c08a68", d: "#7a4a38", l: "#dca888", belly: 0.7, T: [0.35, 0.62, 0.26], leg: 0.5, lr: 0.115, arm: [0.66, 0.145, 0.105], head: (y) => [ell([0, y + 0.1, 0.02], [0.145, 0.155, 0.15], "#c08a68", 0.04), ell([0, y - 0.01, 0.06], [0.13, 0.095, 0.11], "#3a2620", 0.03), ell([0, y + 0.085, 0.175], [0.04, 0.036, 0.04], "#c08a68", 0.015), ...eyes(0.06, y + 0.13, 0.14, 0.03, "#ffffff", "#3a2620"), ell([0, y + 0.2, 0.0], [0.155, 0.075, 0.16], "#c0382e", 0.006), cone([0.13, y + 0.17, -0.07], [0.24, y + 0.06, -0.13], 0.035, 0.012, "#c0382e", 0.01), ...[-1, 0, 1].map((i) => paint(ell([i * 0.07, y + 0.26, 0.06], [0.018, 0.02, 0.03], "#fff4e0")))], body: ({ hip, sh, W, D }) => [paint(ell([0, sh - 0.1, 0], [W * 1.5, 0.27, D * 2.2], "#d8d2c4")), ...[0, 1, 2, 3].map((i) => paint(ell([0, sh + 0.05 - i * 0.095, 0], [W * 1.6, 0.021, D * 2.3], "#2f4f8a"))), ring([0, sh + 0.13, 0.03], 0.15, 0.022, "#2f4f8a", 0.01), ell([0, hip + 0.02, 0], [W * 0.92, 0.12, D * 1.1], "#3a4a5e", 0.012), ring([0, hip + 0.12, 0.02], W * 1.0, 0.03, "#5a3a22", 0.006, { sz: 0.85 } as Partial<Prim>)], legs: (_, __, f) => [ell([f[0], 0.06, 0.07], [0.13, 0.075, 0.19], "#3a2a22", 0.01)], R: (h) => [ell([h[0], h[1], h[2] + 0.2], [0.17, 0.17, 0.22], "#9a6238", 0.006), ...[-1, 0, 1].map((i) => paint(ell([h[0], h[1], h[2] + 0.2 + i * 0.13], [0.25, 0.25, 0.022], "#5a6470")))], scale: 1.25 }),
  "troll-gelo": () => biped({ c: "#6594b0", d: "#2f4e68", l: "#a8cad8", T: [0.36, 0.66, 0.24], leg: 0.52, lr: 0.115, arm: [0.92, 0.14, 0.115], neck: 0.16, head: ogre("#6594b0", "#2f4e68", "#a8cad8", { tusk: 1.8, ear: 1.7, nose: 1.6, eye: "#ffe08a", hair: "#f4f8fc" }), body: (g) => [...loin("#e8eef2", "#b8c8d4")(g), ...furG(g.sh + 0.12, g.W, g.D, "#ffffff", "#c4d6e2", 11, 0.2), ...[0, 1, 2].map((i) => cone([(i - 1) * 0.16, g.sh + 0.1, -g.D * 0.7], [(i - 1) * 0.22, g.sh + 0.34 - abs(i - 1) * 0.06, -g.D * 1.3], 0.06, 0.005, "#c0f0ff", 0.01))], R: (h) => club(h, "#a8d8ec", "#e8faff"), mode: "bate", scale: 1.3 }),
  "troll-arremessador": () => biped({ c: "#8480a8", d: "#423c66", l: "#c0bad8", T: [0.38, 0.6, 0.25], belly: 0.3, leg: 0.48, lr: 0.12, arm: [0.98, 0.155, 0.13], neck: 0.16, head: ogre("#8480a8", "#423c66", "#c0bad8", { tusk: 1.2, ear: 1.5, nose: 1.8, eye: "#ff9a5a", band: "#d8a83a" }), body: (g) => [...loin("#8a7460", "#5e4c3e")(g), ...cinta(g, [[-g.W * 0.72, g.sh + 0.1], [0, g.sh - 0.22], [g.W * 0.62, g.hip + 0.14]], 0.05, "#d8cfbc"), ...cinta(g, [[-g.W * 0.7, g.sh + 0.1], [g.W * 0.6, g.hip + 0.2]], 0.05, "#d8cfbc", true), ...[0.25, 0.45, 0.65].map((t) => { const e = g.em(g.W * (-0.72 + t * 1.34), g.sh + 0.1 - t * 0.44); return ell([e[0], e[1], e[2] + 0.03], [0.05, 0.04, 0.03], "#f0ebe0", 0.02); })], R: (h) => boulder(h, "#f4faff", "#c8e0ee", 0.24), mode: "joga", scale: 1.28 }),
  "xama-troll": () => biped({ c: "#4f8882", d: "#2f5a5a", l: "#94c4b8", T: [0.29, 0.6, 0.21], leg: 0.48, lr: 0.095, arm: [0.86, 0.11, 0.09], hand: 0.1, neck: 0.2, head: (y) => [...ogre("#4f8882", "#2f5a5a", "#94c4b8", { tusk: 1.5, ear: 1.5, nose: 1.5, eye: "#ff7ad0" })(y), ell([0, y + 0.21, 0.0], [0.17, 0.08, 0.17], "#e8dcc0", 0.008), ...both((s) => [...chain([[0.1 * s, y + 0.26, 0.0], [0.17 * s, y + 0.44, -0.04], [0.3 * s, y + 0.52, -0.02]], 0.04, 0.01, "#c8b088"), cone([0.17 * s, y + 0.44, -0.04], [0.12 * s, y + 0.6, 0.0], 0.024, 0.005, "#c8b088", 0.006)]), paint(ell([0, y + 0.04, 0.2], [0.02, 0.2, 0.08], "#f0f8f4"))], body: (g) => [...loin("#7a4a8a", "#4e2e5e")(g), ...furG(g.sh + 0.1, g.W, g.D, "#e8dcc0", "#b8a888", 9, 0.16), ...Array.from({ length: 7 }, (_, i) => { const a = ((i / 6) * 2 - 1) * 1.1; return ell([sin(a) * 0.19, g.sh - 0.05 - cos(a) * 0.08, g.D * 0.98], [0.03, 0.034, 0.022], i % 2 ? "#ff7ad0" : IV, 0.004); })], R: (h) => [cone([h[0], h[1] - 0.05, h[2] - 0.45], [h[0], h[1] + 0.05, h[2] + 0.6], 0.026, 0.03, "#6a4a2c", 0.004), ell([h[0], h[1] + 0.09, h[2] + 0.7], [0.1, 0.09, 0.11], IV, 0.01), ...both((s) => [ell([h[0] + 0.045 * s, h[1] + 0.16, h[2] + 0.74], [0.026, 0.022, 0.03], "#ff7ad0", 0.003)]), ...both((s) => [cone([h[0] + 0.05 * s, h[1] + 0.02, h[2] + 0.56], [h[0] + 0.14 * s, h[1] - 0.14, h[2] + 0.5], 0.02, 0.03, "#e0483a", 0.006)])], scale: 1.2 }),
  gorila: () => biped({ peludo: true, c: "#4a4654", d: "#26242e", l: "#8a8290", T: [0.39, 0.6, 0.29], leg: 0.42, lr: 0.115, arm: [0.88, 0.165, 0.135], hand: 0.145, neck: 0.2, head: (y) => [ell([0, y + 0.1, 0.0], [0.165, 0.175, 0.17], "#4a4654", 0.04), ell([0, y + 0.23, -0.06], [0.09, 0.09, 0.12], "#4a4654", 0.05), ell([0, y + 0.02, 0.13], [0.115, 0.09, 0.09], "#8a8290", 0.03), paint(ell([0, y + 0.1, 0.17], [0.11, 0.09, 0.07], "#8a8290")), box([0, y + 0.16, 0.15], [0.115, 0.024, 0.03], "#26242e", 0.02), ...eyes(0.052, y + 0.11, 0.155, 0.024, "#ffb84a", "#26242e"), ...both((s) => [ell([0.03 * s, y + 0.05, 0.215], [0.018, 0.014, 0.012], DK, 0.003), ell([0.17 * s, y + 0.1, 0.0], [0.03, 0.045, 0.035], "#8a8290", 0.01), cone([0.05 * s, y - 0.03, 0.2], [0.052 * s, y + 0.03, 0.215], 0.016, 0.003, IV, 0.004)]), paint(ell([0, y - 0.005, 0.22], [0.08, 0.01, 0.05], "#3a1a22"))], body: ({ hip, sh, W, D }) => [paint(ell([0, sh - 0.12, D], [W * 0.75, 0.2, D * 0.4], "#6a6474")), paint(ell([0, hip + 0.3, -D], [W * 0.95, 0.24, D * 0.5], "#b8b4c0"))], mode: "macaco", scale: 1.28 }),
  // ---- pedra
  "golem-ferro": () => golem("#8a6a58", "#54423c", "#b89a80", "#ffb03a", { tex: { "#8a6a58": 7, "#54423c": 7 }, crown: both((s) => [ell([0.15 * s, 0.07, 0.03], [0.035, 0.05, 0.05], "#c08a4a", 0.004)]), arms: (_, __, ___, h) => [box([h[0], h[1] - 0.07, h[2] + 0.02], [0.155, 0.13, 0.15], "#8a6a58", 0.03), ...[-1, 0, 1].map((i) => cone([h[0] + i * 0.08, h[1] - 0.08, h[2] + 0.14], [h[0] + i * 0.085, h[1] - 0.08, h[2] + 0.27], 0.036, 0.004, "#c0c8d2", 0.006)), ring([h[0], h[1] + 0.12, h[2]], 0.125, 0.028, "#c08a4a", 0.004)] }),
  "golem-sal": () => golem("#f0e8e4", "#d0b8b4", "#ffffff", "#ff7a9a", { crack: "#ffb0c0", tex: {}, crown: [cone([0.03, 0.18, 0.02], [0.06, 0.38, -0.03], 0.06, 0.006, "#ffd8dc", 0.004), cone([-0.06, 0.17, 0.0], [-0.13, 0.31, -0.03], 0.05, 0.006, "#ffffff", 0.004)], scale: 1.18 }),
  "golem-pedra": () => golem("#94969a", "#62656a", "#b8babc", "#8affd0", { mossy: "#6f9a4a", crack: "#8affd0", scale: 1.35 }),
  "golem-brasa": () => golem("#4a3c3c", "#2a2224", "#ff8a2a", "#fff0a0", { crack: "#ff7a1a", glow: "#a02a00", scale: 1.38, crown: [0, 1, 2, 3].map((i) => cone([(i - 1.5) * 0.07, 0.17, 0.0], [(i - 1.5) * 0.1, 0.34 + (i % 2) * 0.09, -0.05], 0.055, 0.004, i % 2 ? "#ffb83a" : "#ff6a1a", 0.008)) }),
  "guardiao-pedra": () => golem("#a89c80", "#6e6650", "#d0c4a0", "#5affc0", { leg: 0.36, T: [0.33, 0.7, 0.26], arm: [0.6, 0.13, 0.13], mossy: "#5a9a4a", crack: "#5affc0", mode: "duro", scale: 1.3, head: (y) => [box([0, y + 0.13, 0.02], [0.24, 0.2, 0.19], "#a89c80", 0.03), box([0, y + 0.22, 0.2], [0.21, 0.04, 0.04], "#6e6650", 0.015), box([0, y + 0.1, 0.22], [0.04, 0.09, 0.04], "#6e6650", 0.015), ...glowEyes(0.1, y + 0.15, 0.2, 0.042, "#5affc0"), box([0, y - 0.01, 0.2], [0.14, 0.035, 0.03], "#2e2a20", 0.01), ...[-2, -1, 0, 1, 2].map((i) => box([i * 0.05, y - 0.01, 0.225], [0.018, 0.028, 0.012], "#d0c4a0", 0.004)), ...[-2, -1, 0, 1, 2].map((i) => box([i * 0.095, y + 0.4 - abs(i) * 0.03, 0.0], [0.036, 0.11, 0.05], i % 2 ? "#6e6650" : "#a89c80", 0.012, [0, 0, -i * 0.14]))] }),
  "estatua-viva": () => biped({ c: "#d8d4cc", d: "#a09a92", l: "#d8d4cc", rock: false, T: [0.25, 0.6, 0.18], leg: 0.72, lr: 0.09, arm: [0.62, 0.1, 0.075], hand: 0.08, neck: 0.0, mode: "duro", tex: { "#d8d4cc": 9, "#a09a92": 9 }, head: (y) => [ell([0, y + 0.13, 0], [0.115, 0.14, 0.125], "#d8d4cc", 0.03), cone([0, y + 0.13, 0.12], [0, y + 0.1, 0.15], 0.015, 0.02, "#d8d4cc", 0.01), ...glowEyes(0.045, y + 0.145, 0.112, 0.022, "#8ad0ff"), ell([0, y + 0.23, -0.02], [0.13, 0.06, 0.14], "#a09a92", 0.01), ...Array.from({ length: 7 }, (_, i) => { const a = ((i / 6) * 2 - 1) * 1.4; return cone([sin(a) * 0.12, y + 0.24, cos(a) * 0.04], [sin(a) * 0.2, y + 0.3 + cos(a) * 0.05, cos(a) * 0.03 - 0.02], 0.026, 0.008, "#c8a850", 0.006); }), cone([0, y - 0.08, 0], [0, y + 0.02, 0], 0.06, 0.055, "#d8d4cc", 0.02)], body: ({ hip, sh, W, D }) => [...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 2 * PI; return cone([sin(a) * W * 0.7, hip + 0.06, cos(a) * D * 0.8], [sin(a) * W * 0.98, hip - 0.34, cos(a) * D * 1.2], 0.07, 0.062, i % 2 ? "#d8d4cc" : "#a09a92", 0.012); }), ...chain([[W * 0.8, sh + 0.05, 0.05], [0, sh - 0.18, D * 1.15], [-W * 0.75, hip + 0.1, D * 0.5]], 0.05, 0.05, "#a09a92", 0.012), paint(box([0.1, sh - 0.12, D * 1.05], [0.008, 0.18, 0.06], "#5a544e", 0.002, [0, 0, 0.5])), ell([-W * 0.6, hip - 0.1, D], [0.1, 0.05, 0.06], "#7a9a5a", 0.01)], R: (h) => [cone([h[0], h[1], h[2] - 0.12], [h[0], h[1], h[2] + 0.1], 0.025, 0.025, "#a09a92", 0.004), box([h[0], h[1], h[2] + 0.12], [0.11, 0.02, 0.024], "#c8a850", 0.01), box([h[0], h[1], h[2] + 0.5], [0.05, 0.016, 0.36], "#e8e4dc", 0.008)], scale: 1.32 }),
  "anjo-pedra": () => biped({ c: "#b4b8c0", d: "#7c828e", l: "#b4b8c0", T: [0.2, 0.52, 0.15], leg: 0.78, lr: 0.08, hip: 0.07, arm: [0.56, 0.075, 0.058], hand: 0.062, mode: "duro", tex: { "#b4b8c0": 9, "#7c828e": 9 }, head: (y) => [ell([0, y + 0.13, 0], [0.105, 0.125, 0.115], "#b4b8c0", 0.03), ell([0, y + 0.19, -0.03], [0.13, 0.11, 0.13], "#7c828e", 0.01), ...both((s) => [cone([0.1 * s, y + 0.17, 0.02], [0.11 * s, y - 0.06, 0.0], 0.04, 0.03, "#7c828e", 0.012), paint(cone([0.045 * s, y + 0.13, 0.11], [0.05 * s, y + 0.02, 0.11], 0.018, 0.01, "#3a3e48", 0)), ell([0.045 * s, y + 0.14, 0.1], [0.024, 0.02, 0.014], "#ff5a6a", 0.002)]), ring([0, y + 0.34, -0.02], 0.12, 0.014, "#d8dce2", 0.003), paint(ell([0, y + 0.035, 0.11], [0.035, 0.014, 0.04], "#3a3e48")), cone([0, y - 0.08, 0], [0, y + 0.02, 0], 0.05, 0.045, "#b4b8c0", 0.02)], body: ({ hip, sh, W, D }) => [...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 2 * PI; return cone([sin(a) * W * 0.6, hip + 0.1, cos(a) * D * 0.7], [sin(a) * W * 1.35, 0.06, cos(a) * D * 1.7], 0.075, 0.085, i % 2 ? "#b4b8c0" : "#7c828e", 0.012); }), ...both((s) => [...chain([[0.07 * s, sh - 0.05, -D], [0.32 * s, sh + 0.34, -D - 0.12], [0.44 * s, sh + 0.3, -D - 0.14]], 0.055, 0.04, "#b4b8c0"), ...[0, 1, 2, 3, 4].map((i) => cone([(0.16 + i * 0.07) * s, sh + 0.12 + i * 0.05, -D - 0.08], [(0.2 + i * 0.085) * s, sh - 0.5 + i * 0.16, -D - 0.13], 0.055, 0.02, i % 2 ? "#7c828e" : "#d8dce2", 0.01))])], scale: 1.3 }),
  automato: () => biped({ c: "#c08a4a", d: "#6a4a2c", l: "#e8c070", rock: true, T: [0.26, 0.56, 0.21], leg: 0.52, lr: 0.075, arm: [0.62, 0.085, 0.075], hand: 0.085, mode: "duro", tex: { "#c08a4a": 7, "#6a4a2c": 7 }, head: (y) => [ell([0, y + 0.11, 0], [0.135, 0.14, 0.135], "#c08a4a", 0.004), ring([0, y + 0.08, 0], 0.137, 0.016, "#6a4a2c", 0.003), ell([0, y + 0.12, 0.12], [0.075, 0.075, 0.03], "#6a4a2c", 0.004), ell([0, y + 0.12, 0.14], [0.052, 0.052, 0.026], "#5ae0ff", 0.003), cone([0, y + 0.24, 0], [0, y + 0.38, 0], 0.014, 0.012, "#6a4a2c", 0.003), ell([0, y + 0.4, 0], [0.034, 0.034, 0.034], "#ff6a4a", 0.003)], body: ({ hip, sh, W, D }) => [ell([0, sh - 0.12, 0], [W * 1.0, 0.27, D * 1.05], "#c08a4a", 0.006), box([0, hip + 0.09, 0], [W * 0.6, 0.06, D * 0.6], "#6a4a2c", 0.02), ell([0, sh - 0.12, D * 0.9], [0.12, 0.12, 0.05], "#6a4a2c", 0.004), ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 2 * PI; return box([sin(a) * 0.09, sh - 0.12 + cos(a) * 0.09, D * 1.12], [0.02, 0.02, 0.018], "#e8c070", 0.004, [0, 0, -a]); }), ell([0, sh - 0.12, D * 1.12], [0.05, 0.05, 0.02], "#e8c070", 0.003), ...both((s) => [cone([0.1 * s, sh + 0.05, -D * 0.9], [0.12 * s, sh + 0.32, -D * 1.1], 0.036, 0.04, "#6a4a2c", 0.006)]), ...chain([[0, sh - 0.12, -D * 1.0], [0, sh - 0.12, -D * 1.5]], 0.022, 0.022, "#e8c070", 0.003), box([0, sh - 0.12, -D * 1.55], [0.09, 0.035, 0.016], "#e8c070", 0.01)], arms: (s, _, __, h) => s > 0 ? [ell([h[0], h[1] - 0.05, h[2]], [0.105, 0.115, 0.105], "#c08a4a", 0.004)] : [cone([h[0], h[1], h[2]], [h[0], h[1] - 0.06, h[2] + 0.36], 0.075, 0.004, "#c8d0da", 0.004), ring([h[0], h[1] + 0.02, h[2]], 0.09, 0.02, "#6a4a2c", 0.003)], scale: 1.2 }),
  "armadura-vazia": () => biped({ c: "#8f98a8", d: "#4e5666", l: "#c8a84a", rock: true, T: [0.27, 0.56, 0.2], leg: 0.68, lr: 0.085, arm: [0.62, 0.095, 0.08], hand: 0.085, mode: "bate", tex: { "#8f98a8": 7, "#4e5666": 7 }, glow: "#1a3a6a", head: (y) => [ell([0, y + 0.13, 0], [0.125, 0.15, 0.135], "#8f98a8", 0.004), paint(box([0, y + 0.13, 0.13], [0.085, 0.022, 0.06], "#0c1220", 0.004)), ...glowEyes(0.042, y + 0.13, 0.132, 0.019, "#6ac0ff"), box([0, y + 0.06, 0.125], [0.012, 0.07, 0.02], "#c8a84a", 0.004), ...[0, 1, 2, 3].map((i) => cone([0, y + 0.27, 0.02 - i * 0.03], [0, y + 0.42 - i * 0.03, -0.12 - i * 0.07], 0.034, 0.012, "#7a2a4a", 0.014))], body: ({ hip, sh, W, D }) => [ell([0, sh - 0.08, 0], [W * 1.02, 0.2, D * 1.1], "#8f98a8", 0.006), ell([0, sh - 0.27, 0], [W * 0.7, 0.12, D * 0.85], "#4e5666", 0.004), paint(cone([0, sh + 0.08, D * 1.1], [0, sh - 0.26, D * 1.1], 0.02, 0.012, "#c8a84a", 0)), ...both((s) => [ell([W * 1.12 * s, sh + 0.05, 0], [0.14, 0.09, 0.13], "#8f98a8", 0.004), ring([W * 1.12 * s, sh + 0.0, 0], 0.125, 0.014, "#c8a84a", 0.003)]), ...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * 2 * PI; return box([sin(a) * W * 0.72, hip + 0.0, cos(a) * D * 0.95], [0.085, 0.11, 0.016], i % 2 ? "#8f98a8" : "#4e5666", 0.012, [0, a, 0]); })], R: (h) => [cone([h[0], h[1], h[2] - 0.14], [h[0], h[1], h[2] + 0.55], 0.022, 0.022, "#4a2f24", 0.004), ...[1, -1].map((s) => ell([h[0] + 0.09 * s, h[1], h[2] + 0.5], [0.1, 0.018, 0.14], "#c8d0da", 0.006)), cone([h[0], h[1], h[2] + 0.55], [h[0], h[1], h[2] + 0.78], 0.032, 0.003, "#c8d0da", 0.006)], scale: 1.18 }),
  espantalho: () => biped({ liso: true, c: "#d8b45a", d: "#8a5a2c", l: "#5a6a8a", T: [0.19, 0.5, 0.14], leg: 0.62, lr: 0.06, arm: [0.62, 0.065, 0.05], hand: 0.05, mode: "bate", neck: 0.02, head: (y) => [ell([0, y + 0.12, 0], [0.15, 0.155, 0.145], "#d8c08a", 0.03), paint(ell([0.055, y + 0.14, 0.13], [0.038, 0.04, 0.05], "#2a1a10")), paint(ell([-0.055, y + 0.14, 0.13], [0.038, 0.04, 0.05], "#2a1a10")), ell([0.055, y + 0.14, 0.13], [0.018, 0.018, 0.012], "#ff9a2a", 0.002), ell([-0.055, y + 0.14, 0.13], [0.018, 0.018, 0.012], "#ff9a2a", 0.002), paint(box([0, y + 0.05, 0.13], [0.075, 0.009, 0.05], "#2a1a10", 0.002, [0, 0, 0.1])), ...[-2, -1, 0, 1, 2].map((i) => paint(box([i * 0.03, y + 0.05 + i * 0.003, 0.13], [0.004, 0.022, 0.05], "#2a1a10", 0.001))), ell([0, y + 0.24, -0.01], [0.27, 0.026, 0.26], "#6a4a34", 0.01), cone([0, y + 0.25, -0.01], [0.05, y + 0.5, -0.1], 0.14, 0.02, "#6a4a34", 0.02), ring([0, y + 0.275, -0.01], 0.135, 0.02, "#a02f2a", 0.004), ...Array.from({ length: 8 }, (_, i) => { const a = i * 0.785; return cone([sin(a) * 0.08, y - 0.02, cos(a) * 0.07], [sin(a) * 0.17, y - 0.1, cos(a) * 0.16], 0.02, 0.005, "#f0dc9a", 0.006); })], body: ({ hip, sh, W, D }) => [ell([0, sh - 0.14, 0], [W * 1.12, 0.24, D * 1.15], "#5a6a8a", 0.02), ell([0, hip + 0.02, 0], [W * 1.02, 0.12, D * 1.1], "#6a4a34", 0.02), paint(box([0.08, sh - 0.12, D * 1.1], [0.05, 0.05, 0.05], "#c0803a", 0.006, [0, 0, 0.2])), cone([-0.05, hip + 0.1, D], [0.09, sh + 0.02, D * 1.1], 0.014, 0.014, "#f0dc9a", 0.004), cone([0.62, sh + 0.03, -0.03], [-0.62, sh + 0.03, -0.03], 0.025, 0.025, "#8a5a2c", 0.006)], arms: (_, __, ___, h) => Array.from({ length: 6 }, (_q, i) => { const a = i * 1.05; return cone([h[0], h[1] + 0.03, h[2]], [h[0] + sin(a) * 0.09, h[1] - 0.12, h[2] + cos(a) * 0.09], 0.02, 0.005, "#f0dc9a", 0.006); }), R: (h) => [cone([h[0], h[1], h[2] - 0.4], [h[0], h[1], h[2] + 0.5], 0.018, 0.018, "#8a5a2c", 0.004), box([h[0], h[1], h[2] + 0.5], [0.09, 0.014, 0.014], "#8a94a4", 0.006), ...[-1, 0, 1].map((i) => cone([h[0] + i * 0.08, h[1], h[2] + 0.5], [h[0] + i * 0.08, h[1], h[2] + 0.74], 0.014, 0.003, "#8a94a4", 0.004))], hs: 1.35, scale: 1.2, voxel: 0.019 }),
  "tronco-vivo": () => biped({ liso: true, c: "#7a5a3c", d: "#4e3826", l: "#7a5a3c", T: [0.29, 0.74, 0.25], leg: 0.36, lr: 0.125, arm: [0.86, 0.12, 0.09], hand: 0.1, mode: "punho", tex: { "#7a5a3c": 10, "#4e3826": 10 }, neck: 0, head: (y) => [ell([0, y - 0.1, 0.19], [0.18, 0.12, 0.06], "#7a5a3c", 0.05), ...glowEyes(0.085, y - 0.06, 0.24, 0.042, "#c8ff6a"), box([0, y - 0.005, 0.22], [0.16, 0.028, 0.05], "#4e3826", 0.02), cone([0, y - 0.1, 0.24], [0, y - 0.14, 0.38], 0.04, 0.024, "#7a5a3c", 0.02), paint(ell([0, y - 0.21, 0.24], [0.1, 0.03, 0.08], "#24160e")), ...[[0, 0.16, 0, 0.27], [0.2, 0.09, -0.05, 0.2], [-0.2, 0.1, 0.0, 0.21], [0.05, 0.12, -0.2, 0.2], [0.04, 0.33, -0.04, 0.18], [-0.08, 0.1, 0.17, 0.15]].map(([x, h, z, r], i) => ell([x, y + h, z], [r, r * 0.82, r], i % 2 ? "#5a9a3e" : "#79b850", 0.02))], arms: (_, __, ___, h) => [-1, 0, 1].map((i) => cone([h[0] + i * 0.04, h[1] - 0.06, h[2] + 0.02], [h[0] + i * 0.1, h[1] - 0.24, h[2] + 0.08], 0.038, 0.01, "#4e3826", 0.014)), legs: (_, __, f) => [-1, 0, 1].map((i) => cone([f[0], 0.08, 0.03], [f[0] + i * 0.13, 0.03, 0.22 - abs(i) * 0.05], 0.06, 0.016, "#4e3826", 0.02)), hs: 1.1, scale: 1.25, top: 1.75 }),
};

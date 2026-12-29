import { LEAN_BEAST } from "../stance";
import { calo, forma, soma, type Forma } from "../forma";
import { box, campo, cone, ell, paint, ring, type Prim } from "../sculpt";
import { chifre } from "./gigantes";
import { gestoQuad } from "./gestos4";
import type { AnatQ, Perna } from "./juntas";
import { DK, IV, abs, add, both, chain, cos, eyes, grow, max, min, mistura, mvAll, sin, type Bone, type Def, type Pelo, type V3 } from "./base";

// ================================================================= quadrúpedes
// O corpo é um só; mudam proporção, cabeça, orelha, chifre, pelo, cauda e partes extras.
interface Cor { m: string; l: string; d: string; pk?: string; eye?: string }
type Ear = { t: "ponta" | "caida" | "redonda" | "longa" | "tufo" | "folha"; n?: number };
export interface HeadO {
  r?: V3; // crânio
  sn?: [number, number, number, number]; // focinho: comprimento, raio na base, raio na ponta, queda
  nose?: [string, number];
  ear?: Ear;
  eye?: [number, number, number, number]; // x, y, z, raio
  glow?: boolean;
  cheek?: boolean;
  fang?: number; // presa de baixo pra cima (positiva) ou de cima pra baixo (negativa)
  jaw?: boolean; // queixo solto e pesado
  foot?: string;
  caveira?: boolean; // brasa no fundo da órbita
  mark?: Prim[]; // pinturas e chifres (coordenadas da cabeça)
}
const dentro = (c: Cor) => mistura(c.pk ?? "#d99a90", c.d, 0.42); // orelha por dentro
// olho de fera: amêndoa pequena e inclinada, funda, com a sobrancelha de osso por cima. `z` é a pele naquele ponto
export const olhoFera = (x: number, y: number, z: number, r: number, cor: string, testa: string, aceso: boolean, bravo: boolean): Prim[] => both((s) => { const q = bravo ? 1 : 0.35; return [
  ell([x * s, y, z - r * 0.35], [r * 1.12, r * 0.82, r * 0.72], DK, 0.003), ell([x * s, y - r * 0.05, z - r * 0.12], [r * 0.86, r * 0.6, r * 0.66], cor, 0.001),
  ...(aceso ? [] : [cone([x * s * 0.98, y - r * 0.3, z + r * 0.42], [x * s * 0.98, y + r * 0.22, z + r * 0.42], r * 0.2, r * 0.2, DK, 0), ell([x * s + r * 0.24, y + r * 0.2, z + r * 0.44], [r * 0.12, r * 0.12, r * 0.1], "#ffffff", 0)]),
  forma([[x * s * 0.42, y + r * (0.95 - q * 0.75), z + r * 0.5, r * 0.3, r * 0.3, r * 0.3], [x * s * 0.95, y + r * (0.95 - q * 0.05), z + r * 0.3, r * 0.5, r * 0.36, r * 0.42], [x * s * 1.5, y + r * (0.9 + q * 0.5), z - r * 0.75, r * 0.3, r * 0.26, r * 0.3]], testa, 0.016, { up: [0, 0, 1] }),
  forma([[x * s * 0.6, y - r * 0.72, z + r * 0.12, r * 0.2, r * 0.2, r * 0.2], [x * s * 1.02, y - r * 0.8, z - r * 0.05, r * 0.3, r * 0.24, r * 0.26], [x * s * 1.42, y - r * 0.5, z - r * 0.8, r * 0.2, r * 0.18, r * 0.2]], testa, 0.02, { up: [0, 0, 1] })]; });
// a cabeça em peças: crânio (com o focinho e o céu da boca), mandíbula e as duas orelhas, cada uma no seu osso
function headOf(c: Cor, o: HeadO): { cr: Prim[]; mand: Prim[]; dob: V3; or: { at: V3; prims: Prim[] }[] } {
  const r = o.r ?? [0.16, 0.145, 0.155], sn = o.sn ?? [0.18, 0.1, 0.062, 0.05], tip: V3 = [0, -sn[3], r[2] + 0.02 + sn[0]], pk = c.pk ?? "#d99a90";
  const z0 = r[2] * 0.55, at = (t: number): V3 => [0, tip[1] * t, z0 + (tip[2] - z0) * t], rm = (t: number) => sn[1] + (sn[2] - sn[1]) * t, bk = mistura(pk, "#2a0e12", 0.72);
  const e = o.eye ?? [0.08, 0.08, r[2] * 0.95, 0.04];
  // crânio e focinho num contorno só: nuca, bochecha cheia, o degrau da testa e o focinho reto até o nariz
  const sg = sn[0] / 0.18, B1 = at(0.12), B2 = at(0.55), B3 = at(0.95), cr = forma([
    [0, 0.05, -r[2] * 0.98, r[0] * 0.45, r[1] * 0.5, r[1] * 0.45, 2], [0, 0.05, -r[2] * 0.6, r[0] * 0.88, r[1] * 0.86, r[1] * 0.8, 2.05], [0, 0.045, r[2] * 0.02, r[0] * 1.0, r[1] * 0.98, r[1] * 0.95, 2.1], [0, 0.035, r[2] * 0.52, r[0] * 0.9, r[1] * 0.92, r[1] * 0.9, 2.15],
    [0, B1[1] + 0.012, max(r[2] * 0.95, B1[2]), max(rm(0.12) * 0.98, r[0] * 0.55), max(rm(0.12) * 0.86, r[1] * 0.55), rm(0.12) * 0.86, 2.25], [0, B2[1] + 0.004, max(r[2] * 1.12, B2[2]), rm(0.55) * 0.9, rm(0.55) * 0.82, rm(0.55) * 0.8, 2.35], [0, B3[1], max(r[2] * 1.2, B3[2]), rm(0.95) * 0.98, rm(0.95) * 0.84, rm(0.95) * 0.82, 2.35], [0, tip[1], max(r[2] * 1.24, tip[2] + sn[2] * 0.55), sn[2] * 0.8, sn[2] * 0.7, sn[2] * 0.68, 2.2]],
    c.m, 0.03, { folga: 0.02, rel: soma(calo(0.4, 1.75, 0.13, 0.4, r[0] * 0.09), calo(0.62, 1.15, 0.07, 0.35, -r[0] * 0.07 * min(1.4, sg)), calo(0.56, 0, 0.06, 0.3, -r[0] * 0.05)), cor: (t, a) => (t > 0.52 && abs(a) > 1.25 ? c.l : undefined) }), F = campo([cr]);
  // acha a pele na frente do crânio: o olho assenta nela, nunca pula pra fora
  const pele = (x: number, y: number) => { let z = r[2] * 1.5; while (z > -r[2] * 0.2 && F(x, y, z) > 0) z -= 0.004; return z; };
  const out: Prim[] = [cr,
    paint(ell([0, r[1] + 0.05, 0.03], [r[0] * 0.5, 0.07, r[2] * 0.95], c.d)), paint(ell([0, 0.07, tip[2] * 0.62], [sn[1] * 0.45, 0.06, sn[0] * 0.8], c.m)),
    // rasgo da boca, com a gengiva escura
    ...both((s) => [paint(cone([rm(1) * 0.5 * s, tip[1] - sn[2] * 0.52, tip[2] + sn[2] * 0.62], [rm(0.35) * 0.98 * s, at(0.35)[1] - rm(0.35) * 0.42, at(0.35)[2]], 0.0085 + sn[2] * 0.05, 0.007, bk, 0))]),
  ];
  if (o.nose) out.push(ell([0, tip[1] + sn[2] * 0.45, tip[2] + sn[2] * 0.72], [o.nose[1], o.nose[1] * 0.78, o.nose[1] * 0.7], o.nose[0], 0.008), ...both((s) => [paint(ell([o.nose![1] * 0.42 * s, tip[1] + sn[2] * 0.4, tip[2] + sn[2] * 0.72 + o.nose![1] * 0.62], [o.nose![1] * 0.2, o.nose![1] * 0.24, o.nose![1] * 0.3], mistura(o.nose![0], "#000000", 0.6)))]));
  const er = e[3] * 0.86, ex = min(e[0], r[0] * 0.66), ey = min(e[1], r[1] * 0.62), ez = pele(ex, ey);
  const olho = olhoFera(ex, ey, ez, er, c.eye ?? "#ffcf3f", c.d, !!o.glow, o.foot !== "casco");
  out.push(...olho);
  // por dentro: céu da boca escuro com a gengiva; a língua e os dentes de baixo vão na mandíbula
  const m0: V3 = [0, -sn[1] * 0.62, z0 * 0.9], m1: V3 = [0, tip[1] - sn[2] * 0.86, tip[2] - sn[2] * 0.2 - 0.01], mt = (q: number): V3 => [0, m0[1] + (m1[1] - m0[1]) * q, m0[2] + (m1[2] - m0[2]) * q], comp = m1[2] - m0[2];
  out.push(paint(cone([0, m0[1] - sn[1] * 0.12, m0[2]], [0, m1[1] + sn[2] * 0.12, m1[2] - sn[2] * 0.25], sn[1] * 0.62, sn[2] * 0.52, bk, 0)));
  const jw = o.jaw ? 1.18 : 1, dt = o.foot === "casco" ? "#e8e0cc" : IV, mand: Prim[] = [
    forma([[...mt(-0.3), r[0] * 0.5, sn[1] * 0.4, sn[1] * 0.4], [...mt(0.0), max(sn[1] * 0.82, r[0] * 0.55) * jw, sn[1] * 0.42, sn[1] * 0.5 * jw, 2.2], [...mt(0.5), rm(0.6) * 0.74 * jw, rm(0.6) * 0.36, rm(0.6) * 0.42 * jw, 2.3], [...mt(0.9), sn[2] * 0.76 * jw, sn[2] * 0.4, sn[2] * 0.5 * jw, 2.3], [...mt(1.12), sn[2] * 0.42 * jw, sn[2] * 0.26, sn[2] * 0.32 * jw, 2]], c.l, 0.02),
    paint(ell([0, mt(0.5)[1] + sn[1] * 0.52, mt(0.5)[2]], [sn[1] * 0.5, sn[1] * 0.34, comp * 0.62], bk)), ell([0, mt(0.55)[1] + sn[1] * 0.3, mt(0.55)[2]], [sn[2] * 0.42, sn[2] * 0.2, comp * 0.42], mistura(pk, "#e8707a", 0.5), 0.004),
  ];
  const pi = dentro(c), ear = o.ear, n = ear?.n ?? 1;
  const ouv: { at: V3; prims: Prim[] }[] = [];
  if (ear)
    ouv.push(...[1, -1].map((q) => { const s = q * (r[0] / 0.16), e0 = r[1] - 0.145; return { at: [(ear.t === "longa" ? 0.075 : 0.1) * s, 0.13 + e0, 0] as V3, prims: mvAll(
      ear.t === "ponta" || ear.t === "tufo" ? [forma([[0.088 * s, 0.105, 0.0, 0.05, 0.03, 0.03], [0.112 * s, 0.14 + 0.05 * n, 0.0, 0.056, 0.018, 0.02], [0.132 * s, 0.14 + 0.13 * n, -0.012, 0.034, 0.013, 0.013], [0.146 * s, 0.14 + 0.2 * n, -0.03, 0.004, 0.005, 0.005]], c.d, 0.018, { up: [0, 0, 1], cor: (t, q) => (abs(q) < 0.72 && t > 0.22 && t < 0.72 ? pi : undefined) }), ...(ear.t === "tufo" ? [cone([0.148 * s, 0.12 + 0.19 * n, -0.018], [0.165 * s, 0.24 + 0.19 * n, -0.04], 0.016, 0.003, DK, 0.004)] : [])]
      : ear.t === "caida" ? [cone([0.12 * s, 0.15, 0.0], [0.2 * s, 0.13, 0.0], 0.05, 0.055, c.d, 0.02), cone([0.2 * s, 0.13, 0.0], [0.225 * s, 0.13 - 0.16 * n, 0.03], 0.055, 0.03, c.d, 0.02)]
      : ear.t === "redonda" ? [forma([[0.1 * s, 0.085, 0.0, 0.034 * n, 0.024, 0.024], [0.125 * s, 0.125 + 0.02 * n, 0.0, 0.05 * n, 0.018, 0.02], [0.14 * s, 0.13 + 0.06 * n, -0.004, 0.046 * n, 0.014, 0.014], [0.147 * s, 0.13 + 0.09 * n, -0.01, 0.022 * n, 0.01, 0.01]], c.d, 0.018, { up: [0, 0, 1], cor: (t, q) => (abs(q) < 0.72 && t > 0.3 && t < 0.74 ? pi : undefined) })]
      : ear.t === "longa" ? [cone([0.07 * s, 0.16, 0.0], [0.12 * s, 0.16 + 0.17 * n, -0.03], 0.046, 0.05, c.m, 0.02), cone([0.12 * s, 0.16 + 0.17 * n, -0.03], [0.14 * s, 0.16 + 0.33 * n, -0.05], 0.05, 0.01, c.d, 0.01), paint(ell([0.105 * s, 0.17 + 0.16 * n, 0.03], [0.028, 0.12 * n, 0.04], pi))]
      : [cone([0.12 * s, 0.12, 0.0], [0.27 * s, 0.13, -0.04], 0.035, 0.05, c.m, 0.02), cone([0.27 * s, 0.13, -0.04], [0.36 * s, 0.1, -0.05], 0.05, 0.01, c.d, 0.01), paint(ell([0.24 * s, 0.125, 0.0], [0.08, 0.035, 0.03], pi))], [0, e0, 0]) }; }));
  if (o.cheek) out.push(...both((s) => [cone([0.09 * s, -0.02, 0.06], [0.24 * s, -0.08, -0.05], 0.085, 0.01, c.l, 0.04), cone([0.11 * s, 0.05, 0.04], [0.24 * s, 0.05, -0.08], 0.075, 0.01, c.m, 0.04)]));
  if (o.fang) {
    const f = o.fang;
    (f > 0 ? mand : out).push(...both((s) => [cone([sn[2] * 0.7 * s, tip[1] + (f > 0 ? -0.03 : -sn[2] * 0.5), tip[2] - 0.03], [sn[2] * (0.75 + abs(f) * 2) * s, tip[1] + (f > 0 ? f : f - sn[2] * 0.3), tip[2] + (f > 0 ? 0.03 : -0.01)], 0.015 + abs(f) * 0.06, 0.003, IV, 0.005)]));
  }
  if (o.fang && o.fang < 0) out.push(...both((s) => [0.8, 0.62, 0.46].map((t) => cone([rm(t) * 0.78 * s, at(t)[1] - rm(t) * 0.45, at(t)[2]], [rm(t) * 0.8 * s, at(t)[1] - rm(t) * 0.45 - 0.024, at(t)[2]], 0.0095, 0.002, IV, 0.002)))), mand.push(...both((s) => [0.92, 0.72, 0.52].map((q, i) => { const v = mt(q), r = sn[1] + (sn[2] - sn[1]) * q; return cone([r * 0.42 * s, v[1] + r * 0.3, v[2]], [r * 0.44 * s, v[1] + r * 0.3 + (i ? 0.02 : 0.034), v[2] + 0.002], 0.009, 0.002, dt, 0.002); })));
  // a pintura da cara (máscara, órbita de caveira) não cobre o olho
  return { cr: [...out, ...(o.mark ?? []), ...olho.filter((q) => q.kind !== "forma").map(paint), ...(o.caveira ? both((s) => [paint(ell([e[0] * s, e[1], e[2] + 0.02], [e[3] * 0.62, e[3] * 0.5, 0.14], c.eye ?? "#5ad8ff"))]) : [])], mand, dob: [0, m0[1] + sn[1] * 0.25, m0[2] - sn[1] * 0.1], or: ouv };
}
export interface QuadO {
  c: Cor;
  L?: number; W?: number; H?: number; // metade do comprimento, largura e altura do tronco
  leg?: number; lr?: number;
  chest?: number; rump?: number; // peito e garupa em relação ao tronco
  hump?: number; // corcova no ombro
  foot?: "pata" | "casco" | "garra";
  fc?: string;
  neck?: [number, number, number]; // sobe, avança, grossura
  head?: HeadO;
  hs?: number;
  tail?: "peluda" | "fina" | "toco" | "tufo" | "nenhuma" | "gato" | "rabicho";
  mane?: number; // moicano de cerdas
  ruff?: boolean; // juba no pescoço
  ribs?: string; // esqueleto à mostra
  extra?: (o: { y: number; L: number; W: number; H: number; leg: number }) => Prim[];
  ride?: (y: number, W: number) => Bone[]; // cavaleiro ou carga (ossos presos ao corpo)
  a?: "bando" | "chifre" | "bruto";
  manias?: string[]; // o que faz parado (gestos4.ts)
  reto?: boolean; // perna firme de cavalo
  scale?: number;
  voxel?: number;
  pelo?: number; // quanto pelo (1 = lobo; 0 = liso)
  pele?: string[]; // outras cores da mesma pelagem
  cerda?: boolean; // pelo duro e em pé só no lombo
  tex?: Record<string, number>;
  glow?: string; alpha?: number;
}
const lerp3 = (a: number, b: number) => (a + b) / 2;
export function quad(o: QuadO): Def {
  const { c } = o, L = o.L ?? 0.42, W = o.W ?? 0.2, H = o.H ?? 0.19, leg = o.leg ?? 0.5, lr = o.lr ?? 0.068, ch = o.chest ?? 1.12, ru = o.rump ?? 0.98, y = leg + H * 0.55, nk = o.neck ?? [0.2, 0.1, 0.16];
  const body: Prim[] = o.ribs
    ? [cone([0, y + H * 0.55, -L * 0.8], [0, y + H * 0.7, L * 0.7], 0.05, 0.05, c.m, 0.02), ...[0, 1, 2, 3, 4].map((i) => ring([0, y + 0.02, -L * 0.25 + i * L * 0.24], W * (0.78 + 0.1 * sin(i)), 0.024, c.m, 0.006, { sz: 0.35 } as Partial<Prim>)), ...[0, 1, 2, 3, 4].map((i) => box([0, y - 0.01, -L * 0.25 + i * L * 0.24], [W * 0.86, H * 0.78, 0.02], c.m, 0.02)), ell([0, y + 0.02, -L * 0.75], [W * 0.8, H * 0.75, L * 0.28], c.m, 0.03), ell([0, y + H * 0.35, L * 0.62], [W * 0.9, H * 0.6, L * 0.25], c.m, 0.03), ell([0, y, 0.02], [W * 0.62, H * 0.62, L * 0.6], o.ribs, 0.002)]
    : [
      // um contorno só: garupa, barriga recolhida, costela funda, peito de quilha
      forma([[0, y + H * 0.3, -L * 1.02, W * 0.34 * ru, H * 0.38, H * 0.45, 2], [0, y + H * 0.18, -L * 0.88, W * 0.74 * ru, H * 0.76 * ru, H * 0.74 * ru, 2], [0, y + H * 0.08, -L * 0.6, W * 1.0 * ru, H * 1.0 * ru, H * 0.92 * ru, 2.05], [0, y + H * 0.1, -L * 0.14, W * 0.9 * lerp3(ch, ru), H * 0.94 * lerp3(ch, ru), H * (o.a === "bruto" ? 0.98 : 0.82) * lerp3(ch, ru), 2.1],
        [0, y + H * 0.03, L * 0.26, W * (1 + ch) * 0.52, H * (1 + ch) * 0.53, H * (1 + ch) * 0.56, 2.1], [0, y, L * 0.58, W * ch, H * ch * 1.08, H * ch * 1.2, 2.1], [0, y + H * 0.1, L * 0.86, W * ch * 0.82, H * ch * 0.9, H * ch * 1.02, 2], [0, y + H * 0.24, L * 1.04, W * ch * 0.4, H * ch * 0.5, H * ch * 0.6, 2]], c.m, 0.05,
        { folga: W * 0.08, rel: soma(calo(0.62, 1.5, 0.05, 0.7, W * 0.05), calo(0.42, 1.8, 0.09, 0.5, -W * 0.06), calo(0.56, 0.45, 0.2, 0.22, W * 0.03)) }),
      paint(ell([0, y - H * 1.05, 0], [W * 0.85, H * 0.42, L * 1.05], c.l)), paint(ell([0, y + H * 1.22, -L * 0.1], [W * 0.62, H * 0.62, L * 1.15], c.d)), paint(ell([0, y - H * 0.1, L * 1.05], [W * 0.85, H * 0.9, L * 0.28], c.l)),
    ];
  if (o.hump) body.push(ell([0, y + H * (0.7 + o.hump * 0.5), L * 0.25], [W * 0.7, H * o.hump, L * 0.45], c.m, 0.1));
  const neckAt: V3 = [0, y + H * 0.45 + nk[0], L * 0.82 + nk[1]];
  if (o.ribs) body.push(cone([0, y + H * 0.35, L * 0.6], [0, neckAt[1] - 0.02, neckAt[2] - 0.02], nk[2] * 0.4, nk[2] * 0.35, c.m, 0.06));
  else { const n = nk[2], q = (t: number, dz: number, w: number, hu: number, hd: number): number[] => [0, y + H * 0.2 + (neckAt[1] - y - H * 0.2) * t, L * 0.5 + (neckAt[2] - L * 0.5) * t + dz, n * w, n * hu, n * hd, 2]; body.push(forma([q(0, 0, 1.25, 1.35, 1.6), q(0.4, -n * 0.08, 1.05, 1.1, 1.3), q(0.78, -n * 0.06, 0.88, 0.94, 1.05), q(1.02, 0, 0.78, 0.8, 0.85)], c.m, 0.06)); }
  if (o.mane) for (let i = 0; i < 6; i++) {
    const k = i / 5, z = L * 0.95 - i * L * 0.36, h = o.mane * (1 - k * 0.5);
    body.push(cone([0, y + H * (1.02 - k * 0.1) + (i === 0 ? nk[0] * 0.5 : 0), z], [0, y + H * 1.02 + h, z - 0.1], 0.07 - k * 0.02, 0.01, c.d, 0.025));
  }
  if (o.ruff) for (let i = 0; i < 8; i++) {
    const a = ((i / 7) * 2 - 1) * 2.1, up = cos(a);
    body.push(cone([sin(a) * W * 0.5, neckAt[1] - 0.08 + up * 0.09, neckAt[2] - 0.08], [sin(a) * W * 1.5, neckAt[1] - 0.1 + up * 0.27, neckAt[2] - 0.32], 0.095, 0.012, up > 0.5 ? c.d : up > -0.1 ? c.m : c.l, 0.03));
  }
  if (o.extra) body.push(...o.extra({ y, L, W, H, leg }));
  const hs = o.hs ?? 1, cab = headOf(c, { ...o.head, foot: o.foot, caveira: !!o.ribs }), naCab = (v: V3): V3 => [neckAt[0] + v[0] * hs, neckAt[1] + v[1] * hs, neckAt[2] + v[2] * hs], pernas: Perna[] = [];
  const bones: Bone[] = [
    { at: [0, leg, -L * 0.62], parent: -1, prims: body },
    { at: neckAt, parent: 0, prims: mvAll(grow(cab.cr, hs), neckAt) },
  ];
  const fc = o.fc ?? (o.foot === "casco" ? "#33241d" : c.l), thin = o.ribs ? 0.62 : 1;
  for (const front of [true, false]) for (const s of [1, -1]) {
    const hip: V3 = [W * (front ? 0.72 : 0.68) * s, leg * 1.02, front ? L * 0.62 : -L * 0.7], kn: V3 = [hip[0] * 1.03, leg * 0.5, hip[2] + (front ? 0.02 : 0.06)], ft: V3 = [kn[0], 0.05, kn[2] + (front ? 0 : -0.06)], p = bones.length;
    pernas.push({ u: p, l: p + 1, hip, kn, an: [ft[0], min(0.1, leg * 0.24), ft[2]], frente: front, s, r: lr * 0.7 });
    // perna de contorno: ombro ou coxa cheios, junta marcada (cotovelo e jarrete pra trás, joelho pra frente), canela seca
    const P = (v: V3, dx: number, dy: number, dz: number, w: number, f: number, t: number, e = 2): number[] => [v[0] + dx * lr * s, v[1] + dy, v[2] + dz * lr, lr * w, lr * f, lr * t, e], md = (t: number): V3 => [hip[0] + (kn[0] - hip[0]) * t, hip[1] + (kn[1] - hip[1]) * t, hip[2] + (kn[2] - hip[2]) * t], FP: Partial<Forma> = { up: [0, 0, 1] }, alto = H * 0.62;
    bones.push({ at: hip, parent: 0, prims: o.ribs ? [ell(add(hip, [0.01 * s, front ? 0 : -0.03, 0]), [lr * 1.35 * thin, (front ? 0.28 : 0.32) * leg, lr * (front ? 1.6 : 2.1) * thin], c.m, 0.05), cone(add(hip, [0, -0.04, 0]), kn, lr * 1.2 * thin, lr * 0.86 * thin, c.m, 0.04)]
      : [front ? forma([P(hip, -0.5, alto * 1.35, -0.4, 0.5, 0.8, 0.9), P(hip, 0, alto * 0.6, 0, 1.05, 1.5, 1.6), P(hip, 0.1, -leg * 0.04, 0.1, 1.2, 1.4, 1.5), P(md(0.6), 0.05, 0, -0.1, 1.0, 1.0, 1.3), P(kn, 0, 0, 0, 0.8, 0.8, 1.05), P(kn, 0, -leg * 0.09, 0, 0.6, 0.6, 0.6)], c.m, 0.045, FP)
        : forma([P(hip, -0.6, alto * 1.1, -0.1, 0.5, 1.0, 0.9), P(hip, 0, alto * 0.4, 0.05, 1.12, 1.9, 1.75), P(hip, 0.14, -leg * 0.08, 0.2, 1.25, 1.85, 1.75), P(md(0.62), 0.05, 0, 0.2, 1.0, 1.3, 1.4), P(kn, 0, 0, 0.1, 0.82, 0.95, 0.95), P(kn, 0, -leg * 0.09, 0, 0.6, 0.65, 0.6)], c.m, 0.045, FP)] });
    const pa = min(0.05, lr * 0.74), x = ft[0], z = ft[2], U = o.foot === "garra" ? IV : mistura(fc, "#1c1412", 0.7), ck = o.foot === "casco" ? c.d : c.m;
    const cx = (t: number): V3 => [kn[0] + (x - kn[0]) * t, kn[1] + (0.06 - kn[1]) * t, kn[2] + (z - kn[2]) * t], tc = (t: number) => (t > 0.45 ? ck : undefined);
    bones.push({ at: kn, parent: p, prims: [
      ...(o.ribs ? [cone(kn, ft, lr * 0.84 * thin, lr * 0.68 * thin, ck, 0.02)] : [front
        ? forma([P(kn, 0, leg * 0.06, 0, 0.6, 0.6, 0.6), P(kn, 0, 0, 0, 0.82, 0.84, 0.98), P(cx(0.25), 0, 0, -0.05, 0.84, 0.8, 0.95), P(cx(0.55), 0, 0, 0.08, 0.62, 0.68, 0.6), P(cx(0.8), 0, 0, 0, 0.54, 0.54, 0.56), P(cx(1), 0, 0, 0.05, 0.66, 0.62, 0.66)], c.m, 0.02, { ...FP, cor: tc })
        : forma([P(kn, 0, leg * 0.06, 0, 0.6, 0.6, 0.6), P(kn, 0, 0, 0.1, 0.84, 0.92, 0.95), P(cx(0.22), 0, 0, -0.25, 0.84, 0.78, 1.05), P(cx(0.48), 0, 0, -0.6, 0.62, 0.55, 0.78), P(cx(0.75), 0, 0, -0.3, 0.52, 0.52, 0.6), P(cx(1), 0, 0, 0.0, 0.64, 0.6, 0.66)], c.m, 0.02, { ...FP, cor: tc })]),
      // casco fendido numa quartela inclinada, ou pata com o dedo que sobe no nó e desce pra unha
      ...(o.foot === "casco"
        ? [forma([[x, 0.15, z - lr * 0.1, lr * 0.62, lr * 0.62, lr * 0.66], [x, 0.1, z + lr * 0.05, lr * 0.78, lr * 0.8, lr * 0.8], [x, 0.065, z + lr * 0.15, lr * 0.8, lr * 0.9, lr * 0.8]], ck, 0.015, FP), ...[-1, 1].map((q) => forma([[x + q * lr * 0.36, 0.1, z + lr * 0.1, lr * 0.38, lr * 0.66, lr * 0.62, 2.3], [x + q * lr * 0.4, 0.05, z + lr * 0.22, lr * 0.43, lr * 0.9, lr * 0.72, 2.5], [x + q * lr * 0.42, 0.012, z + lr * 0.3, lr * 0.45, lr * 1.0, lr * 0.76, 2.6]], fc, 0.004, FP)), ...[-1, 1].map((q) => cone([x + q * lr * 0.4, 0.12, z - lr * 0.6], [x + q * lr * 0.44, 0.085, z - lr * 0.8], lr * 0.2, lr * 0.15, fc, 0.004))]
        : [forma([[x, pa * 1.05, z - lr * 0.85, lr * 0.5, pa * 0.6, pa * 0.8, 2.2], [x, pa * 1.15, z - lr * 0.1, lr * 0.82, pa * 1.0, pa * 0.95, 2.3], [x, pa * 0.95, z + lr * 0.6, lr * 0.95, pa * 0.85, pa * 0.8, 2.4], [x, pa * 0.8, z + lr * 0.95, lr * 0.7, pa * 0.55, pa * 0.65, 2.2]], fc, 0.025),
          ...[-1.5, -0.5, 0.5, 1.5].flatMap((q) => { const X = x + q * lr * 0.5, d = q * lr * 0.1, g = 1 - abs(q) * 0.1, Z = z + lr * (0.7 - abs(q) * 0.12), G = o.foot === "garra" ? 1 : 0.5; return [
            forma([[X, pa * 0.8, Z, lr * 0.29, pa * 0.6, pa * 0.65, 2.2], [X + d * 0.5, pa * 1.05, Z + lr * 0.45 * g, lr * 0.28, pa * 0.6, pa * 0.75, 2.2], [X + d, pa * 0.62, Z + lr * 0.85 * g, lr * 0.24, pa * 0.45, pa * 0.5, 2.2]], fc, 0.01),
            forma([[X + d, pa * 0.75, Z + lr * 0.8 * g, lr * 0.13, pa * 0.3, pa * 0.25], [X + d * 1.2, pa * 0.72, Z + lr * (0.85 + 0.35 * G) * g, lr * 0.1, pa * 0.2, pa * 0.18], [X + d * 1.4, pa * 0.12, Z + lr * (0.95 + 0.7 * G) * g, 0.004, 0.004, 0.004]], U, 0.004)]; })]),
    ] });
  }
  const ta: V3 = [0, y + H * 0.45, -L * 1.0], tb: V3 = [0, ta[1] - 0.05, ta[2] - 0.2], T = o.tail ?? "peluda";
  const [t1, t2]: [Prim[], Prim[]] =
    T === "peluda" ? [[cone(ta, tb, 0.055, 0.092, c.m, 0.04)], [cone(tb, add(tb, [0, 0, -0.24]), 0.094, 0.014, c.d, 0.03)]]
    : T === "gato" ? [chain([ta, add(ta, [0, -0.08, -0.12]), add(ta, [0, -0.08, -0.24])], 0.036, 0.034, c.m), chain([add(ta, [0, -0.08, -0.24]), add(ta, [0, 0.02, -0.38]), add(ta, [0, 0.12, -0.42])], 0.034, 0.028, c.d)]
    : T === "fina" ? [chain([ta, add(ta, [0, -0.04, -0.2])], 0.036, 0.028, c.pk ?? c.m), chain([add(ta, [0, -0.04, -0.2]), add(ta, [0, -0.02, -0.4]), add(ta, [0, 0.06, -0.55])], 0.028, 0.006, c.pk ?? c.m)]
    : T === "tufo" ? [chain([ta, add(ta, [0, -0.14, -0.07])], 0.026, 0.022, c.m), [cone(add(ta, [0, -0.14, -0.07]), add(ta, [0, -0.26, -0.06]), 0.022, 0.02, c.m, 0.01), ell(add(ta, [0, -0.31, -0.06]), [0.046, 0.08, 0.046], c.d, 0.02)]]
    : T === "rabicho" ? [[cone(ta, add(ta, [0, -0.1, -0.12]), 0.05, 0.085, c.d, 0.03)], [cone(add(ta, [0, -0.1, -0.12]), add(ta, [0, -0.42, -0.14]), 0.085, 0.02, c.d, 0.03)]]
    : [[ell(add(ta, [0, 0.02, -0.02]), T === "toco" ? [0.06, 0.065, 0.06] : [0.02, 0.02, 0.02], c.d, 0.03)], []];
  const ti = bones.length;
  bones.push({ at: ta, parent: 0, prims: t1 }, { at: tb, parent: ti, prims: t2.length ? t2 : [ell(ta, [0.015, 0.015, 0.015], c.d, 0.01)] });
  if (o.ride) for (const b of o.ride(y + H, W)) bones.push(b.parent > 0 ? { ...b, parent: ti + 1 + b.parent } : b);
  const a = o.a ?? "bando", curta = T === "toco" || T === "nenhuma";
  const ponta: V3 | undefined = curta ? undefined : T === "peluda" ? add(tb, [0, 0, -0.24]) : T === "gato" ? add(ta, [0, 0.12, -0.42]) : T === "fina" ? add(ta, [0, 0.06, -0.55]) : T === "tufo" ? add(ta, [0, -0.36, -0.06]) : add(ta, [0, -0.42, -0.14]);
  const anat: AnatQ = {
    tipo: "quad", pel: bones[0].at, meio: [0, y + H * 0.2, -L * 0.12], peito: [0, y + H * 0.2, L * 0.4], nuca: [0, y + H * 0.42, L * 0.72], cab: neckAt, pernas, cauda: curta ? [ti] : [ti, ti + 1], ponta, L, W, H, leg,
    mand: { at: naCab(cab.dob), prims: mvAll(grow(cab.mand, hs), neckAt), abre: o.ribs ? 0.8 : 1 }, orelhas: cab.or.map((q) => ({ at: naCab(q.at), prims: mvAll(grow(q.prims, hs), neckAt) })),
  };
  const stride = 0.55 + leg * 1.35;
  const T2 = mistura(c.m, c.d, 0.45), T3 = mistura(c.m, c.l, 0.35), pele = o.ribs ? undefined : [c.m, c.l, c.d, T2, T3, dentro(c), ...(o.pele ?? [])], ks = max(0.55, min(1.7, (L * 2 + leg) / 1.4)), P = o.ribs ? 0 : (o.pelo ?? (o.foot === "casco" ? 0 : 1)), coxas = [2, 4, 6, 8];
  const pelo: Pelo[] = P <= 0 ? [] : [
    { cols: [c.m, c.d, c.l, T2, T3], n: 44 * P, len: 0.115 * ks, r: 0.03 * ks, flow: [0, -0.4, -1], ossos: [0], sai: 0.1, alt: T2 },
    { cols: [c.m, c.d, c.l], n: 26 * P, len: 0.075 * ks, r: 0.02 * ks, flow: [0, -0.35, -1], ossos: [1], z: [-9, neckAt[2] + 0.02], sai: 0.12, alt: T2 },
    { cols: [c.m, c.d], n: 12 * P, len: 0.08 * ks, r: 0.024 * ks, flow: [0, -1, -0.5], ossos: coxas, sai: 0.1, alt: T2 }, { cols: [c.m, c.d, c.l], n: 26 * P, len: 0.1 * ks, r: 0.024 * ks, flow: [0, -0.2, -1], ossos: [ti, ti + 1], sai: 0.35, alt: T2 },
  ];
  if (o.cerda) pelo.push({ cols: [c.m, c.d], n: 70, len: 0.13 * ks, r: 0.017 * ks, flow: [0, 0.3, -1], ossos: [0], y: [y + H * 0.55, 9], sai: 0.55, cor: [c.d, T2, c.d] });
  return {
    bones, fino: { 1: 0.66 }, voxel: o.voxel ? o.voxel * 0.86 : max(0.0132, 0.0162 * min(1.3, (L * 2 + leg) / 1.35)), blend: lr * 1.7, top: neckAt[1] + 0.3 * (o.hs ?? 1), scale: o.scale ?? 1.1, lean: LEAN_BEAST, stride, anat, big: [[1, 1.04]],
    k: o.ribs ? 0.012 : 0.034, tex: (h) => (pele?.includes(h) ? (o.tex?.[h] || 12) : (o.tex?.[h] ?? 0)), glow: o.glow, alpha: o.alpha, pele, pelo, dorso: o.ribs ? undefined : 0.22,
    ...gestoQuad(anat, stride, { a, reto: o.reto, peso: max(0.6, min(1.7, (L * W * H) / 0.016)), galope: a === "chifre" ? 0.85 : a === "bruto" ? 0.8 : 1, manias: o.manias ?? (a === "chifre" ? ["pasta", "pasta", "patada", "sacode"] : a === "bruto" ? ["empina", "fareja", "coca", "sacode"] : ["fareja", "senta", "coca", "espicha", "sacode"]), rabo: T === "gato" || T === "fina" ? "chicote" : T === "tufo" || curta ? "firme" : "abana" }),
  };
}

// ------------------------------------------------------------------ chifres e enfeites
const ram = (col = "#a08258"): Prim[] => both((s) => chifre([[0.07 * s, 0.17, -0.02], [0.17 * s, 0.235, -0.09], [0.27 * s, 0.15, -0.13], [0.275 * s, -0.01, -0.06], [0.22 * s, -0.045, 0.05], [0.22 * s, 0.05, 0.12]], 0.066, col, "#5a4632", 16, 0.9));
const goat = (n = 1, col = "#7a664a"): Prim[] => both((s) => chifre([[0.055 * s, 0.16, 0.03], [0.075 * s, 0.17 + 0.16 * n, 0.0], [0.105 * s, 0.17 + 0.29 * n, -0.1 * n], [0.15 * s, 0.17 + 0.3 * n, -0.25 * n]], 0.038, col, "#3a3028", 11, 0.8));
export const bull = (col = "#d8c8a4"): Prim[] => both((s) => chifre([[0.1 * s, 0.13, 0.0], [0.25 * s, 0.155, 0.0], [0.34 * s, 0.23, 0.04], [0.35 * s, 0.36, 0.09]], 0.052, col, "#3a2c24", 10, 0.3));
export const antler = (col: string, n = 1): Prim[] => both((s) => [
  ...chain([[0.06 * s, 0.16, 0.0], [0.13 * s, 0.33 * n, -0.05], [0.27 * s, 0.47 * n, -0.05], [0.3 * s, 0.66 * n, 0.0]], 0.034, 0.012, col, 0.01),
  cone([0.13 * s, 0.33 * n, -0.05], [0.09 * s, 0.47 * n, 0.09], 0.022, 0.005, col, 0.008), cone([0.25 * s, 0.45 * n, -0.05], [0.2 * s, 0.62 * n, 0.02], 0.02, 0.005, col, 0.008), cone([0.28 * s, 0.53 * n, -0.03], [0.41 * s, 0.6 * n, 0.02], 0.02, 0.005, col, 0.008),
]);
const spots = (l: V3[], r: number, col: string): Prim[] => l.map((p) => paint(ell(p, [r, r, r], col)));
const flank = (y: number, L: number, W: number, n: number, r: number, col: string): Prim[] => Array.from({ length: n * 2 }, (_, i) => paint(ell([W * (i % 2 ? 1 : -1) * 0.95, y + sin(i * 2.4) * 0.09 + 0.05, -L * 0.75 + (i >> 1) * ((L * 1.5) / max(1, n - 1))], [r * 0.9, r, r], col)));
const collar = (y: number, z: number, r: number, col: string, stud: string): Prim[] => [ring([0, y, z], r, 0.03, col, 0.006), ...Array.from({ length: 7 }, (_, i) => { const a = ((i / 6) * 2 - 1) * 2; return cone([sin(a) * r, y, z + cos(a) * r], [sin(a) * (r + 0.09), y + 0.01, z + cos(a) * (r + 0.09)], 0.022, 0.003, stud, 0.004); })];
export const canine: HeadO = { nose: ["#211f22", 0.044], ear: { t: "ponta" }, cheek: true, fang: -0.05 };
export const hoofed: HeadO = { r: [0.115, 0.12, 0.14], sn: [0.17, 0.09, 0.07, 0.1], nose: ["#4a3a38", 0.036], ear: { t: "folha" }, eye: [0.085, 0.075, 0.1, 0.034] };
const feline: HeadO = { r: [0.165, 0.14, 0.14], sn: [0.06, 0.085, 0.062, 0.03], nose: ["#c07a78", 0.03], ear: { t: "redonda", n: 0.85 }, eye: [0.075, 0.075, 0.145, 0.043], fang: -0.055 };
export const ursine: HeadO = { r: [0.21, 0.19, 0.19], sn: [0.12, 0.12, 0.085, 0.07], nose: ["#1f1512", 0.055], ear: { t: "redonda", n: 1.1 }, eye: [0.085, 0.09, 0.2, 0.034], fang: -0.05 };

export const QUADS: Record<string, () => Def> = {
  // Celeiro Abandonado: comeu grão até quase estourar
  "ratazana-inchada": () => quad({
    c: { m: "#7a675a", l: "#d0a094", d: "#463934", pk: "#d88a84", eye: "#e8a0ff" }, L: 0.42, W: 0.23, H: 0.21, leg: 0.27, lr: 0.055, chest: 0.84, rump: 1.25, foot: "garra", fc: "#d88a84", neck: [0.07, 0.1, 0.15], tail: "fina", a: "bruto", hs: 1.25, scale: 1.45, glow: "#120818",
    head: { r: [0.12, 0.105, 0.135], sn: [0.2, 0.08, 0.04, 0.055], nose: ["#e89a94", 0.028], ear: { t: "redonda" }, eye: [0.06, 0.065, 0.12, 0.022], glow: true, mark: both((s) => [cone([0.013 * s, -0.08, 0.32], [0.015 * s, -0.17, 0.335], 0.013, 0.007, "#e8d8a0", 0.003)]) },
    extra: ({ y, L: l, W, H }) => [ell([0, y - H * 0.2, -l * 0.2], [W * 1.4, H * 1.15, l * 0.95], "#d0a094", 0.08), ...both((s) => [0, 1, 2].map((i) => paint(cone([W * 1.34 * s, y - 0.05 - i * 0.05, -l * 0.5 + i * 0.15], [W * 1.36 * s, y - 0.2, -l * 0.2 + i * 0.1], 0.008, 0.004, "#8a4a6a", 0)))), ...Array.from({ length: 12 }, (_, i) => ell([sin(i * 2.4) * W * 0.8, y + H * 0.92, -l * 0.8 + i * 0.05], [0.015, 0.012, 0.034], "#241a2c", 0.003))],
  }),
  raposa: () => quad({ c: { m: "#e07a34", l: "#fbf0dc", d: "#a84a1e", eye: "#ffb02e" }, L: 0.32, W: 0.14, H: 0.135, leg: 0.34, lr: 0.046, fc: "#3a2420", neck: [0.14, 0.05, 0.11], head: { ...canine, r: [0.15, 0.125, 0.14], sn: [0.17, 0.08, 0.035, 0.05], ear: { t: "ponta", n: 0.72 } }, tail: "peluda", scale: 1.2, extra: ({ y, L }) => [ell([0, y - 0.02, L * 0.9], [0.1, 0.1, 0.08], "#fbf0dc", 0.05)] }),
  "cao-selvagem": () => quad({ c: { m: "#b58a56", l: "#ead2a4", d: "#6a4a2c", eye: "#fff0b0" }, L: 0.4, W: 0.165, H: 0.165, leg: 0.5, lr: 0.055, chest: 1.18, rump: 0.86, neck: [0.18, 0.09, 0.12], head: { ...canine, cheek: false, ear: { t: "ponta", n: 0.8 }, sn: [0.19, 0.095, 0.065, 0.05], jaw: true }, tail: "fina", tex: {}, extra: ({ y, L, W }) => [...flank(y, L, W, 3, 0.07, "#6a4a2c"), ring([0, y + 0.17, L * 0.92], 0.13, 0.022, "#8a2f24", 0.005), cone([0.05, y + 0.06, L * 1.08], [0.08, y - 0.12, L * 1.1], 0.016, 0.012, "#8a2f24", 0.004)] }),
  mula: () => quad({ pelo: 0, c: { m: "#8d8178", l: "#e2d8c8", d: "#4c4340", eye: "#ffffff", pk: "#d9b0a4" }, L: 0.46, W: 0.2, H: 0.2, leg: 0.66, lr: 0.06, foot: "casco", neck: [0.36, 0.14, 0.13], head: { r: [0.12, 0.13, 0.16], sn: [0.24, 0.11, 0.095, 0.15], nose: undefined, ear: { t: "longa", n: 1.05 }, eye: [0.09, 0.09, 0.14, 0.045], mark: [box([0, -0.21, 0.36], [0.06, 0.03, 0.03], "#fbf5e4", 0.012)] }, tail: "tufo", a: "chifre", mane: 0.09, extra: ({ y, L, W, H }) => [paint(ell([0, y + H, 0.02], [W * 1.4, H * 0.7, 0.05], "#7a3b2a")), box([W * 1.1, y - 0.02, -0.05], [0.07, 0.12, 0.13], "#a8743c", 0.04), box([-W * 1.1, y - 0.02, -0.05], [0.07, 0.12, 0.13], "#a8743c", 0.04), paint(ell([0, y, L * 0.02], [W * 1.6, 0.02, 0.2], "#6a3f1e"))] }),
  bode: () => quad({ pelo: 0.8, c: { m: "#b9ac96", l: "#f2ead8", d: "#5d5042", eye: "#ffd85a" }, L: 0.37, W: 0.18, H: 0.185, leg: 0.44, lr: 0.052, foot: "casco", neck: [0.24, 0.08, 0.12], head: { ...hoofed, mark: [...goat(1.25), cone([0, -0.13, 0.25], [0, -0.32, 0.22], 0.045, 0.006, "#f2ead8", 0.02)] }, tail: "toco", a: "chifre", extra: ({ y, L, W }) => [0, 1, 2, 3].flatMap((i) => both((s) => [cone([W * 0.8 * s, y - 0.02, -L * 0.6 + i * L * 0.42], [W * 1.12 * s, y - 0.2, -L * 0.62 + i * L * 0.42], 0.07, 0.012, i % 2 ? "#b9ac96" : "#f2ead8", 0.03)])) }),
  // Fortim: nasceu e morreu gente sem que ela visse o sol. Branca, orelha enorme, olho fechado por pele
  "cabra-cega": () => quad({ pelo: 0.95, c: { m: "#ece2d4", l: "#fffaf2", d: "#c9b8a6", eye: "#d8c0bc", pk: "#e8a8a0" }, L: 0.36, W: 0.17, H: 0.18, leg: 0.42, lr: 0.05, foot: "casco", fc: "#8a6e62", neck: [0.25, 0.09, 0.115], head: { r: [0.115, 0.12, 0.14], sn: [0.17, 0.09, 0.07, 0.1], nose: ["#e8a8a0", 0.036], ear: { t: "longa", n: 0.95 }, eye: [0.085, 0.075, 0.1, 0.02], mark: [...goat(0.85, "#b8a48c"), ...both((s) => [ell([0.082 * s, 0.075, 0.105], [0.032, 0.03, 0.03], "#e6cfc6", 0.012), paint(cone([0.1 * s, 0.07, 0.09], [0.075 * s, 0.062, 0.15], 0.006, 0.006, "#b08a80", 0))]), cone([0, -0.13, 0.25], [0, -0.36, 0.21], 0.042, 0.005, "#fffaf2", 0.02)] }, tail: "toco", a: "chifre",
    extra: ({ y, L, W }) => [ring([0, y + 0.2, L * 0.86], 0.125, 0.021, "#2f8a8a", 0.006), ...[-2, -1, 0, 1, 2].map((i) => paint(ell([sin(i * 0.55) * 0.135, y + 0.2 - 0.02, L * 0.86 + cos(i * 0.55) * 0.13], [0.015, 0.03, 0.03], "#d9822e"))), cone([0, y + 0.06, L * 0.86 + 0.135], [0, y - 0.02, L * 0.86 + 0.145], 0.018, 0.034, "#d8a83a", 0.004), ...[0, 1, 2, 3, 4].flatMap((i) => both((s) => [cone([W * 0.8 * s, y - 0.02, -L * 0.65 + i * L * 0.36], [W * 1.12 * s, y - 0.25, -L * 0.68 + i * L * 0.36], 0.062, 0.01, i % 2 ? "#ece2d4" : "#fffaf2", 0.03)]))] }),
  texugo: () => quad({ c: { m: "#8a8a92", l: "#26242a", d: "#c9c9cf", eye: "#ffe9a0" }, L: 0.4, W: 0.25, H: 0.17, leg: 0.24, lr: 0.07, foot: "garra", neck: [0.05, 0.1, 0.15], head: { r: [0.14, 0.11, 0.15], sn: [0.17, 0.085, 0.045, 0.05], nose: ["#1a1618", 0.036], ear: { t: "redonda", n: 0.6 }, eye: [0.066, 0.06, 0.15, 0.03], mark: [paint(ell([0, 0.12, 0.16], [0.045, 0.1, 0.3], "#f4f0e8")), ...both((s) => [paint(ell([0.075 * s, 0.09, 0.17], [0.036, 0.08, 0.2], "#26242a")), paint(ell([0.14 * s, 0.03, 0.1], [0.04, 0.05, 0.2], "#f4f0e8"))])] }, tail: "toco", a: "bruto", scale: 1.15 }),
  "lobo-negro": () => quad({ c: { m: "#3f3b4b", l: "#7d7488", d: "#211d2a", eye: "#c6ff6a" }, L: 0.46, W: 0.2, H: 0.2, leg: 0.58, lr: 0.062, foot: "garra", neck: [0.2, 0.12, 0.17], ruff: true, head: { ...canine, sn: [0.21, 0.1, 0.055, 0.06], fang: -0.08 }, hs: 1.08, scale: 1.14, extra: ({ y, L, H }) => [0, 1, 2, 3, 4].map((i) => cone([0, y + H * 0.95, L * 0.3 - i * 0.14], [0, y + H * 0.95 + 0.13 - i * 0.014, L * 0.3 - 0.13 - i * 0.14], 0.055, 0.007, "#211d2a", 0.02)) }),
  mastim: () => quad({ pelo: 0.4, c: { m: "#8a6548", l: "#d8b48a", d: "#4a3024", eye: "#fff0c0" }, L: 0.43, W: 0.245, H: 0.215, leg: 0.48, lr: 0.08, chest: 1.25, neck: [0.17, 0.1, 0.19], head: { r: [0.19, 0.155, 0.16], sn: [0.12, 0.125, 0.1, 0.07], nose: ["#1c1618", 0.052], ear: { t: "caida", n: 0.9 }, jaw: true, fang: 0.05, eye: [0.09, 0.085, 0.165, 0.038] }, hs: 1.1, tail: "fina", tex: {}, extra: ({ y, L, W }) => [...collar(y + 0.2, L * 0.88, 0.19, "#5a2420", "#d8dee6"), box([0, y + 0.2, 0.0], [W * 0.92, 0.035, 0.24], "#8f98a6", 0.03), paint(ell([0, y + 0.24, 0], [0.05, 0.05, 0.3], "#3f6fb8"))] }),
  "mastim-cela": () => quad({ pelo: 0.4, c: { m: "#4e4a4e", l: "#a89a8c", d: "#2a262c", eye: "#ffc84a" }, L: 0.43, W: 0.245, H: 0.215, leg: 0.48, lr: 0.08, chest: 1.25, neck: [0.17, 0.1, 0.19], head: { r: [0.19, 0.155, 0.16], sn: [0.12, 0.125, 0.1, 0.07], nose: ["#1c1618", 0.052], ear: { t: "caida", n: 0.9 }, jaw: true, fang: 0.05, eye: [0.09, 0.085, 0.165, 0.038] }, hs: 1.1, tail: "fina", tex: {}, extra: ({ y, L, W }) => [...collar(y + 0.2, L * 0.88, 0.19, "#5a2420", "#d8dee6"), box([0, y + 0.2, 0.0], [W * 0.92, 0.035, 0.24], "#5a5e68", 0.03), paint(ell([0, y + 0.24, 0], [0.05, 0.05, 0.3], "#b5652e"))] }),
  touro: () => quad({ pelo: 0.35, c: { m: "#6a3f30", l: "#a8745a", d: "#3a211c", eye: "#ff6a4a" }, L: 0.56, W: 0.3, H: 0.3, leg: 0.52, lr: 0.092, foot: "casco", chest: 1.3, hump: 0.55, neck: [0.1, 0.16, 0.22], head: { r: [0.17, 0.165, 0.17], sn: [0.14, 0.13, 0.12, 0.09], ear: { t: "folha" }, eye: [0.115, 0.08, 0.14, 0.036], mark: [...bull(), ell([0, -0.075, 0.355], [0.1, 0.07, 0.035], "#d99a90", 0.01), ring([0, -0.14, 0.375], 0.045, 0.012, "#e0b23e", 0.003), ell([0, 0.2, 0.06], [0.1, 0.06, 0.09], "#3a211c", 0.03)] }, hs: 1.15, tail: "tufo", a: "chifre", scale: 1.12 }),
  toupeira: () => quad({ pelo: 0.6, c: { m: "#5a5668", l: "#8f8898", d: "#35313f", eye: "#1c1216", pk: "#f0a69a" }, L: 0.38, W: 0.27, H: 0.22, leg: 0.17, lr: 0.075, foot: "garra", fc: "#f0a69a", neck: [0.0, 0.08, 0.2], head: { r: [0.17, 0.14, 0.17], sn: [0.13, 0.1, 0.05, 0.02], nose: ["#f0a69a", 0.058], eye: [0.075, 0.08, 0.16, 0.014], mark: [0, 1, 2, 3, 4, 5].map((i) => cone([sin(i * 1.047) * 0.05, cos(i * 1.047) * 0.05 + 0.0, 0.36], [sin(i * 1.047) * 0.11, cos(i * 1.047) * 0.11, 0.4], 0.02, 0.007, "#f0a69a", 0.006)) }, tail: "fina", a: "bruto", extra: ({ L, W }) => both((s) => [box([W * 1.15 * s, 0.13, L * 0.75], [0.1, 0.075, 0.12], "#f0a69a", 0.05), ...[-1, 0, 1].map((i) => cone([W * (1.15 + i * 0.2) * s, 0.1, L * 0.75 + 0.1], [W * (1.2 + i * 0.24) * s, 0.05, L * 0.75 + 0.27], 0.028, 0.004, IV, 0.006))]), scale: 1.2 }),
  cervo: () => quad({ pelo: 0.35, c: { m: "#7a5a4a", l: "#c0a890", d: "#40302e", eye: "#b06aff" }, L: 0.42, W: 0.175, H: 0.18, leg: 0.66, lr: 0.048, foot: "casco", neck: [0.34, 0.12, 0.11], head: { ...hoofed, sn: [0.18, 0.085, 0.055, 0.09], glow: true, mark: [...antler("#c8b8d8", 1.05), ...both((s) => [ell([0.3 * s, 0.7, 0.0], [0.03, 0.045, 0.03], "#b06aff", 0.004)])] }, tail: "toco", a: "chifre", extra: ({ y, L, W, H }) => [[0.4, 0.5], [-0.2, 0.7], [-0.6, 0.3]].flatMap(([z, h], i) => both((s) => [cone([W * 0.5 * s, y + H * 0.7, L * z], [W * (0.8 + i * 0.1) * s, y + H * 0.7 + h * 0.3, L * z - 0.05], 0.045, 0.004, "#b06aff", 0.01)])) }),
  // urso pardo: cupim alto no ombro, focinho claro, pata de garra comprida
  urso: () => quad({ c: { m: "#7d4f32", l: "#c79a6e", d: "#452b1f", eye: "#e8a040" }, L: 0.55, W: 0.33, H: 0.33, leg: 0.52, lr: 0.128, foot: "garra", fc: "#452b1f", chest: 1.15, hump: 0.42, neck: [0.12, 0.12, 0.25], head: { ...ursine, r: [0.2, 0.18, 0.19], sn: [0.14, 0.11, 0.075, 0.06] }, hs: 1.28, tail: "toco", a: "bruto", manias: ["empina", "fareja", "coca", "senta", "sacode"], scale: 1.06,
    extra: ({ y, L, H }) => [paint(ell([0, y + H * 0.05, L * 0.98], [0.24, 0.07, 0.16], "#c79a6e"))] }),
  "urso-negro": () => quad({ c: { m: "#4a4048", l: "#a88a72", d: "#2a2229", eye: "#ff7a4a" }, L: 0.6, W: 0.38, H: 0.36, leg: 0.6, lr: 0.15, foot: "garra", chest: 1.15, hump: 0.4, neck: [0.14, 0.12, 0.27], head: { ...ursine, mark: [paint(ell([0.1, 0.13, 0.2], [0.02, 0.16, 0.2], "#c06a5a"))] }, hs: 1.4, tail: "toco", a: "bruto", scale: 1.06 }),
  "javali-musgo": () => quad({ cerda: true, c: { m: "#7c6a4e", l: "#b09a72", d: "#4f7a34", eye: "#ffe58a", pk: "#d8a090" }, L: 0.46, W: 0.31, H: 0.28, leg: 0.32, lr: 0.092, foot: "casco", chest: 1.18, neck: [0.02, 0.1, 0.25], head: { r: [0.2, 0.19, 0.18], sn: [0.16, 0.15, 0.12, 0.08], nose: ["#d8a090", 0.09], ear: { t: "folha", n: 1 }, eye: [0.11, 0.1, 0.17, 0.034], fang: 0.13 }, tail: "toco", a: "chifre", mane: 0.1, extra: ({ y, L, W, H }) => [ell([0, y + H * 0.95, -0.05], [W * 0.85, 0.09, L * 0.85], "#5f8f3a", 0.03), ...[[0.12, 0.1], [-0.14, -0.12], [0.05, -0.32]].flatMap(([a, z]) => [cone([a, y + H, z], [a, y + H + 0.14, z], 0.02, 0.018, "#efe4c8", 0.004), ell([a, y + H + 0.16, z], [0.06, 0.036, 0.06], "#d8583a", 0.004)]), cone([-0.05, y + H, 0.22], [-0.09, y + H + 0.2, 0.18], 0.014, 0.01, "#4f7a34", 0.004), ell([-0.11, y + H + 0.22, 0.18], [0.05, 0.02, 0.07], "#7fb84a", 0.004)] }),
  gatodomato: () => quad({ c: { m: "#c99a58", l: "#f2e2bc", d: "#5a3f28", eye: "#a8e84a" }, L: 0.34, W: 0.145, H: 0.14, leg: 0.36, lr: 0.05, neck: [0.12, 0.07, 0.11], head: { ...feline, ear: { t: "ponta", n: 0.7 }, mark: [-1, 0, 1].map((i) => paint(ell([i * 0.045, 0.17, 0.09], [0.014, 0.06, 0.1], "#5a3f28"))) }, tail: "gato", tex: {}, scale: 1.2, extra: ({ y, L, W, H }) => [0, 1, 2, 3, 4].map((i) => paint(ell([0, y + H * 0.5, L * 0.55 - i * 0.14], [W * 1.4, H * 0.75, 0.024], "#5a3f28"))) }),
  carneiro: () => quad({ pelo: 0, c: { m: "#efe8da", l: "#fffaf0", d: "#cfc4b2", eye: "#ffcf5a", pk: "#b09a8a" }, L: 0.4, W: 0.25, H: 0.24, leg: 0.36, lr: 0.05, foot: "casco", neck: [0.14, 0.1, 0.17], head: { r: [0.12, 0.13, 0.14], sn: [0.14, 0.1, 0.075, 0.07], nose: ["#4a3a38", 0.034], eye: [0.085, 0.07, 0.105, 0.034], mark: [...ram("#c8a870"), paint(ell([0, 0, 0.22], [0.16, 0.2, 0.18], "#6a5a50")), ell([0, 0.17, 0.0], [0.11, 0.07, 0.09], "#fffaf0", 0.03)] }, tail: "toco", a: "chifre", tex: { "#cfc4b2": 0 }, extra: ({ y, L, W, H }) => Array.from({ length: 16 }, (_, i) => ell([sin(i * 2.4) * W * 0.95, y + cos(i * 2.4) * H * 0.85, -L * 0.8 + (i / 15) * L * 1.5], [0.105, 0.1, 0.105], i % 3 ? "#efe8da" : "#fffaf0", 0.012)), scale: 1.12 }),
  lince: () => quad({ c: { m: "#c8b498", l: "#fbf4e4", d: "#7c6650", eye: "#e8d84a" }, L: 0.4, W: 0.175, H: 0.175, leg: 0.5, lr: 0.066, neck: [0.17, 0.09, 0.14], head: { ...feline, cheek: true, ear: { t: "tufo", n: 0.85 } }, tail: "toco", tex: {}, extra: ({ y, L, W, H }) => [...flank(y, L, W, 5, 0.034, "#7c6650"), ...spots([[0.05, y + H, 0.1], [-0.06, y + H, -0.04], [0.03, y + H, -0.2]], 0.035, "#5a4838")], scale: 1.1 }),
  marmota: () => quad({ c: { m: "#a07a52", l: "#e0c090", d: "#6a4c34", eye: "#1c1216" }, L: 0.27, W: 0.2, H: 0.18, leg: 0.17, lr: 0.05, neck: [0.09, 0.02, 0.14], head: { r: [0.14, 0.125, 0.13], sn: [0.05, 0.085, 0.07, 0.03], nose: ["#3a2624", 0.028], ear: { t: "redonda", n: 0.6 }, eye: [0.085, 0.07, 0.12, 0.026], mark: [box([0, -0.1, 0.24], [0.024, 0.04, 0.012], "#fffaf0", 0.006)] }, tail: "peluda", scale: 1.25 }),
  rato: () => quad({ c: { m: "#6d6068", l: "#b8a4a0", d: "#3e363e", eye: "#ff5a48", pk: "#e8a79a" }, L: 0.27, W: 0.15, H: 0.145, leg: 0.17, lr: 0.04, foot: "garra", fc: "#e8a79a", neck: [0.05, 0.05, 0.1], head: { r: [0.125, 0.11, 0.12], sn: [0.14, 0.075, 0.035, 0.04], nose: ["#e8a79a", 0.03], ear: { t: "redonda", n: 1.15 }, eye: [0.066, 0.06, 0.115, 0.03], mark: [box([0, -0.085, 0.24], [0.016, 0.035, 0.01], "#fdf6dc", 0.004), paint(ell([0.1, 0.05, 0.1], [0.05, 0.07, 0.08], "#3e363e"))] }, tail: "fina", scale: 1.35, extra: ({ y, L }) => [paint(ell([0, y, L * 0.7], [0.3, 0.02, 0.05], "#9a2f2a")), ring([0, y + 0.02, L * 0.75], 0.12, 0.022, "#9a2f2a", 0.005)] }),
  "lobo-branco": () => quad({ c: { m: "#e4ebf4", l: "#ffffff", d: "#a8b8cc", eye: "#5ac8ff" }, L: 0.46, W: 0.21, H: 0.205, leg: 0.58, lr: 0.066, neck: [0.2, 0.12, 0.17], ruff: true, head: { ...canine, fang: -0.06 }, hs: 1.06, tex: {}, scale: 1.12, extra: ({ y, H }) => [0, 1, 2].map((i) => cone([(i - 1) * 0.1, y + H * 0.9, -0.05 - i * 0.08], [(i - 1) * 0.16, y + H + 0.15, -0.16 - i * 0.08], 0.042, 0.004, "#9adcff", 0.008)) }),
  mamute: () => quad({ pelo: 1.5, c: { m: "#8a5a40", l: "#b88a66", d: "#5a3828", eye: "#fff0c0" }, L: 0.6, W: 0.4, H: 0.4, leg: 0.62, lr: 0.15, fc: "#c0a084", chest: 1.12, hump: 0.45, neck: [0.24, 0.02, 0.26], head: { r: [0.26, 0.29, 0.22], sn: [0.02, 0.14, 0.12, 0.05], eye: [0.17, 0.05, 0.215, 0.034], mark: [...chain([[0, 0.0, 0.24], [0, -0.22, 0.38], [0, -0.5, 0.4], [0, -0.64, 0.5]], 0.115, 0.05, "#8a5a40", 0.03), ...both((s) => [...chain([[0.13 * s, -0.12, 0.2], [0.24 * s, -0.36, 0.4], [0.2 * s, -0.32, 0.64], [0.1 * s, -0.16, 0.74]], 0.055, 0.012, IV, 0.01), ell([0.3 * s, 0.05, -0.02], [0.07, 0.18, 0.13], "#5a3828", 0.03)]), ell([0, 0.31, 0.02], [0.17, 0.12, 0.17], "#5a3828", 0.05)] }, tail: "tufo", a: "bruto", extra: ({ y, L, W, H }) => Array.from({ length: 12 }, (_, i) => { const s = i % 2 ? 1 : -1, z = -L * 0.8 + (i >> 1) * L * 0.32; return cone([W * 0.85 * s, y - 0.05, z], [W * 1.02 * s, y - H * 1.15, z - 0.02], 0.13, 0.02, (i >> 1) % 2 ? "#5a3828" : "#8a5a40", 0.05); }), scale: 1.12 }),
  "lobo-montado": () => quad({ c: { m: "#9aa4b4", l: "#e8eef4", d: "#5a6474", eye: "#ffb84a" }, L: 0.5, W: 0.23, H: 0.22, leg: 0.6, lr: 0.075, neck: [0.18, 0.14, 0.18], ruff: true, head: canine, hs: 1.12, scale: 1.12, extra: ({ y, W, H }) => [ell([0, y + H * 0.95, -0.08], [W * 0.95, 0.075, 0.2], "#7a3a2a", 0.012), paint(ell([0, y + H * 0.6, -0.08], [W * 1.4, 0.24, 0.028], "#4a2a1c"))], ride: (y) => {
    // troll miúdo na sela, com lança
    const sk = "#7fb0c4", fur = "#e8e0d0";
    return [
      { at: [0, y + 0.05, -0.08], parent: 0, prims: [ell([0, y + 0.2, -0.08], [0.17, 0.2, 0.14], sk, 0.05), ell([0, y + 0.1, -0.08], [0.2, 0.1, 0.17], fur, 0.02), ...both((s) => [cone([0.12 * s, y + 0.08, -0.04], [0.27 * s, y - 0.1, 0.05], 0.08, 0.06, sk, 0.03), ell([0.28 * s, y - 0.14, 0.09], [0.06, 0.045, 0.09], sk, 0.02), cone([0.16 * s, y + 0.3, -0.08], [0.27 * s, y + 0.12, 0.08], 0.062, 0.05, sk, 0.03), ell([0.28 * s, y + 0.1, 0.12], [0.055, 0.055, 0.055], sk, 0.015)]), cone([-0.28, y - 0.15, -0.35], [-0.28, y + 0.42, 0.75], 0.02, 0.02, "#7a5434", 0.004), cone([-0.28, y + 0.42, 0.75], [-0.28, y + 0.55, 1.0], 0.05, 0.004, "#cfe6f4", 0.006)] },
      { at: [0, y + 0.4, -0.06], parent: 1, prims: [ell([0, y + 0.5, -0.03], [0.15, 0.14, 0.14], sk, 0.04), cone([0, y + 0.47, 0.08], [0, y + 0.4, 0.23], 0.05, 0.034, sk, 0.02), ...eyes(0.065, y + 0.535, 0.09, 0.032, "#ffe08a", "#4a7084"), ...both((s) => [cone([0.13 * s, y + 0.51, -0.03], [0.3 * s, y + 0.58, -0.08], 0.05, 0.008, sk, 0.02), cone([0.05 * s, y + 0.4, 0.09], [0.06 * s, y + 0.48, 0.13], 0.018, 0.003, IV, 0.004)]), ell([0, y + 0.6, -0.05], [0.16, 0.09, 0.15], fur, 0.012)] },
    ];
  } }),
  doninha: () => quad({ c: { m: "#f6f2ea", l: "#ffffff", d: "#d8cfc4", eye: "#1c1216", pk: "#f0b0a8" }, L: 0.38, W: 0.1, H: 0.1, leg: 0.17, lr: 0.036, neck: [0.16, 0.08, 0.085], head: { r: [0.105, 0.09, 0.1], sn: [0.07, 0.06, 0.035, 0.02], nose: ["#e8807a", 0.022], ear: { t: "redonda", n: 0.62 }, eye: [0.055, 0.055, 0.095, 0.023] }, tail: "peluda", tex: { "#d8cfc4": 0 }, scale: 1.35 }),
  "urso-branco": () => quad({ c: { m: "#f0f3f6", l: "#ffffff", d: "#c4d2de", eye: "#2a3a4a" }, L: 0.64, W: 0.37, H: 0.35, leg: 0.62, lr: 0.15, foot: "garra", neck: [0.2, 0.22, 0.24], head: { ...ursine, r: [0.19, 0.17, 0.2], sn: [0.17, 0.115, 0.08, 0.07] }, hs: 1.3, tail: "toco", a: "bruto", tex: { "#c4d2de": 0 }, scale: 1.1, extra: ({ y, L, W, H }) => [0, 1, 2, 3].flatMap((i) => both((s) => [cone([W * 0.4 * s, y + H * 0.85, L * 0.4 - i * 0.2], [W * 0.62 * s, y + H * 0.85 + 0.2 - i * 0.02, L * 0.4 - 0.1 - i * 0.2], 0.05, 0.005, "#a8e0ff", 0.01)])) }),
  "cabra-abismo": () => quad({ pelo: 1.1, c: { m: "#f4eee2", l: "#ffffff", d: "#c8beae", eye: "#ffcc4a" }, L: 0.36, W: 0.19, H: 0.2, leg: 0.42, lr: 0.06, foot: "casco", neck: [0.2, 0.08, 0.14], head: { ...hoofed, mark: [...goat(0.95, "#2a2426"), cone([0, -0.14, 0.24], [0, -0.42, 0.2], 0.06, 0.008, "#ffffff", 0.02)] }, tail: "toco", a: "chifre", tex: { "#c8beae": 0 }, extra: ({ y, L, W }) => [0, 1, 2, 3, 4].flatMap((i) => both((s) => [cone([W * 0.75 * s, y + 0.02, -L * 0.75 + i * L * 0.4], [W * 1.05 * s, y - 0.3, -L * 0.78 + i * L * 0.4], 0.095, 0.014, i % 2 ? "#ffffff" : "#f4eee2", 0.03)])), scale: 1.14 }),
  "javali-cinzas": () => quad({ cerda: true, c: { m: "#6a605e", l: "#a89a92", d: "#2e2827", eye: "#ff8a2a", pk: "#c07a5a" }, L: 0.5, W: 0.33, H: 0.31, leg: 0.36, lr: 0.1, foot: "casco", chest: 1.22, neck: [0.02, 0.12, 0.27], head: { r: [0.21, 0.2, 0.19], sn: [0.17, 0.16, 0.13, 0.08], nose: ["#c07a5a", 0.09], ear: { t: "folha" }, eye: [0.115, 0.1, 0.18, 0.036], glow: true, fang: 0.17 }, tail: "tufo", a: "chifre", extra: ({ y, L, H }) => Array.from({ length: 7 }, (_, i) => cone([0, y + H * 1.1 - i * 0.012, L * 0.85 - i * 0.16], [sin(i * 3) * 0.06, y + H + 0.34 - i * 0.018, L * 0.66 - i * 0.16], 0.105, 0.006, i % 2 ? "#ff7a1a" : "#ffb83a", 0.02)), scale: 1.12 }),
  "cao-fuligem": () => quad({ c: { m: "#2f2a2e", l: "#57504f", d: "#161316", eye: "#ff6a1a" }, L: 0.43, W: 0.165, H: 0.165, leg: 0.54, lr: 0.054, chest: 1.2, rump: 0.85, foot: "garra", neck: [0.2, 0.1, 0.13], head: { ...canine, cheek: false, glow: true, ear: { t: "ponta", n: 1.15 }, fang: -0.07 }, tail: "fina", extra: ({ y, L, W, H }) => [0, 1, 2, 3].flatMap((i) => [paint(ell([W * 0.9, y - 0.02, L * 0.5 - i * 0.2], [0.05, 0.11, 0.014], "#ff7a1a")), paint(ell([-W * 0.9, y - 0.02, L * 0.5 - i * 0.2], [0.05, 0.11, 0.014], "#ff7a1a")), cone([0, y + H * 0.95, L * 0.5 - i * 0.2], [0, y + H + 0.1, L * 0.35 - i * 0.2], 0.045, 0.004, "#5a5254", 0.02)]) }),
  pantera: () => quad({ pelo: 0.35, c: { m: "#34304a", l: "#5a5474", d: "#1a1828", eye: "#f4e83a" }, L: 0.5, W: 0.185, H: 0.175, leg: 0.48, lr: 0.07, foot: "garra", chest: 1.18, neck: [0.12, 0.13, 0.15], head: { ...feline, sn: [0.08, 0.095, 0.07, 0.035], fang: -0.08 }, hs: 1.08, tail: "gato", tex: {}, extra: ({ y, L, W }) => flank(y, L, W, 5, 0.04, "#1a1828"), scale: 1.12 }),
  macaco: () => quad({ c: { m: "#8a5c34", l: "#8a5c34", d: "#54341c", eye: "#d89a2c", pk: "#f0cc9c" }, L: 0.24, W: 0.17, H: 0.18, leg: 0.46, lr: 0.052, fc: "#54341c", chest: 1.25, rump: 0.85, neck: [0.24, 0.0, 0.12], head: { r: [0.175, 0.17, 0.15], sn: [0.02, 0.105, 0.095, 0.07], nose: ["#54341c", 0.024], eye: [0.068, 0.08, 0.155, 0.056], mark: [paint(ell([0, -0.02, 0.2], [0.15, 0.13, 0.1], "#f0cc9c")), ...both((s) => [paint(ell([0.066 * s, 0.075, 0.17], [0.075, 0.085, 0.06], "#f0cc9c")), ell([0.2 * s, 0.05, 0.0], [0.075, 0.085, 0.03], "#8a5c34", 0.01), ell([0.205 * s, 0.05, 0.024], [0.05, 0.058, 0.016], "#f0cc9c", 0.004)]), paint(ell([0, -0.09, 0.24], [0.075, 0.012, 0.06], "#7a3a30")), cone([0, 0.2, 0.04], [0, 0.32, 0.0], 0.05, 0.008, "#54341c", 0.02)] }, tail: "gato", a: "bruto", tex: { "#54341c": 0 }, scale: 1.2, extra: ({ y, L }) => [...chain([[0, y + 0.1, -L], [0, y + 0.0, -L - 0.3], [0, y + 0.25, -L - 0.42], [0, y + 0.34, -L - 0.26]], 0.03, 0.026, "#54341c"), ell([0.0, y - 0.02, 0.33], [0.1, 0.1, 0.1], "#6a4428", 0.004)] }),
  tatu: () => quad({ pelo: 0, c: { m: "#9a9484", l: "#d8c8a8", d: "#6a6658", eye: "#fff0b0" }, L: 0.42, W: 0.28, H: 0.24, leg: 0.22, lr: 0.07, foot: "garra", neck: [-0.02, 0.1, 0.13], head: { r: [0.115, 0.1, 0.14], sn: [0.17, 0.075, 0.04, 0.05], nose: ["#5a4a44", 0.028], ear: { t: "longa", n: 0.5 }, eye: [0.066, 0.05, 0.12, 0.026] }, tail: "fina", a: "chifre", tex: { "#6a6658": 9, "#9a9484": 9 }, extra: ({ y, L, W, H }) => [...Array.from({ length: 7 }, (_, i) => { const u = (i - 3) / 3, w = Math.sqrt(1 - u * u * 0.55); return ell([0, y + 0.03, u * L * 0.85], [W * 1.14 * w, H * 1.2 * w, 0.085], i % 2 ? "#8a8474" : "#aaa492", 0.004); }), ...both((s) => [ell([W * 0.6 * s, y + H * 0.85, 0.05], [0.07, 0.04, 0.09], "#6f9a4a", 0.01)])], scale: 1.18 }),
  "mastim-imperial": () => quad({ pelo: 0.35, c: { m: "#4a4452", l: "#8a8090", d: "#28242e", eye: "#ff4a4a" }, L: 0.47, W: 0.25, H: 0.22, leg: 0.56, lr: 0.08, chest: 1.28, neck: [0.2, 0.11, 0.19], head: { r: [0.185, 0.15, 0.16], sn: [0.15, 0.12, 0.09, 0.06], nose: ["#141014", 0.05], ear: { t: "ponta", n: 0.75 }, jaw: true, fang: 0.07, eye: [0.088, 0.085, 0.165, 0.038], mark: [box([0, 0.14, 0.12], [0.07, 0.018, 0.13], "#d8a83a", 0.014, [0.25, 0, 0]), cone([0, 0.16, 0.02], [0, 0.3, -0.06], 0.03, 0.005, "#d8a83a", 0.006)] }, hs: 1.1, tail: "fina", tex: {}, extra: ({ y, L, W, H }) => [ell([0, y + H * 0.42, -0.02], [W * 1.12, H * 0.8, L * 0.62], "#6a5a7a", 0.006), paint(ell([0, y - H * 0.35, -0.02], [W * 1.5, 0.028, L * 0.75], "#d8a83a")), ...[0, 1, 2].map((i) => cone([0, y + H * 1.15, 0.12 - i * 0.15], [0, y + H * 1.15 + 0.12, 0.08 - i * 0.15], 0.035, 0.004, "#d8a83a", 0.005)), ...collar(y + 0.22, L * 0.86, 0.19, "#28242e", "#d8a83a")], scale: 1.12 }),
  lebreu: () => quad({ pelo: 0, c: { m: "#c4ccd8", l: "#f2f5f8", d: "#8a94a6", eye: "#7ad0ff" }, L: 0.46, W: 0.135, H: 0.14, leg: 0.66, lr: 0.042, chest: 1.35, rump: 0.85, neck: [0.28, 0.12, 0.085], head: { r: [0.105, 0.1, 0.13], sn: [0.24, 0.075, 0.038, 0.05], nose: ["#2a2c34", 0.03], ear: { t: "caida", n: 0.5 }, eye: [0.06, 0.06, 0.11, 0.028] }, tail: "gato", tex: { "#8a94a6": 7 }, extra: ({ y, L, W }) => [ring([0, y + 0.24, L * 0.95], 0.1, 0.024, "#e0b24a", 0.005), ell([0, y + 0.14, L * 1.08], [0.036, 0.045, 0.02], "#5a9aff", 0.003), paint(ell([0, y, -0.05], [W * 1.6, 0.02, 0.4], "#e0b24a"))], scale: 1.1 }),
  // ---- mortos de quatro patas
  "cao-morto": () => quad({ pelo: 0.45, c: { m: "#8f9a80", l: "#c8c8a8", d: "#55604e", eye: "#d8ff6a" }, L: 0.4, W: 0.165, H: 0.165, leg: 0.48, lr: 0.05, neck: [0.14, 0.1, 0.12], head: { ...canine, cheek: false, glow: true, ear: { t: "caida", n: 0.8 }, jaw: true }, tail: "fina", tex: {}, extra: ({ y, L, W }) => [...both((s) => [0, 1, 2].map((i) => ell([W * 0.96 * s, y + 0.0, 0.08 - i * 0.1], [0.022, 0.095, 0.02], "#efe6cc", 0.004)).slice(s > 0 ? 0 : 3)), paint(ell([W, y, -0.03], [0.05, 0.13, 0.19], "#7a2f30")), ring([0, y + 0.13, L * 0.9], 0.125, 0.02, "#5a4030", 0.005), cone([0, y + 0.03, L * 1.0], [0.05, y - 0.25, L * 1.05], 0.014, 0.012, "#a89a78", 0.004)] }),
  "cao-ossos": () => quad({ c: { m: "#e9dcbc", l: "#e9dcbc", d: "#a08c68", eye: "#5ad8ff" }, L: 0.42, W: 0.18, H: 0.18, leg: 0.52, lr: 0.062, ribs: "#2a2238", neck: [0.2, 0.1, 0.13], head: { r: [0.145, 0.125, 0.14], sn: [0.2, 0.09, 0.055, 0.05], nose: ["#2a2238", 0.03], glow: true, jaw: true, fang: -0.06, eye: [0.075, 0.07, 0.145, 0.034], mark: both((s) => [paint(ell([0.075 * s, 0.07, 0.15], [0.055, 0.052, 0.05], "#2a2238"))]) }, tail: "fina", foot: "garra" }),
  "cavalo-ossos": () => quad({ c: { m: "#e2d4b2", l: "#e2d4b2", d: "#5a2a3a", eye: "#6affc8" }, L: 0.52, W: 0.215, H: 0.23, leg: 0.76, lr: 0.075, ribs: "#1f2a30", foot: "casco", fc: "#2a2430", neck: [0.46, 0.2, 0.16], head: { r: [0.12, 0.13, 0.16], sn: [0.26, 0.1, 0.075, 0.15], glow: true, jaw: true, eye: [0.088, 0.085, 0.13, 0.036], mark: [...both((s) => [paint(ell([0.09 * s, 0.085, 0.14], [0.055, 0.055, 0.05], "#1f2a30"))]), box([0, 0.12, 0.14], [0.075, 0.02, 0.15], "#6b7280", 0.015, [0.45, 0, 0]), cone([0, 0.18, 0.1], [0, 0.36, 0.14], 0.03, 0.004, "#6b7280", 0.006)] }, mane: 0.16, tail: "rabicho", a: "chifre", extra: ({ y, L, W, H }) => [ell([0, y + H * 0.85, -0.05], [W * 1.02, 0.06, 0.24], "#5a2a3a", 0.006), ...both((s) => [box([W * 1.0 * s, y + 0.02, -0.05], [0.014, 0.2, 0.2], "#5a2a3a", 0.01)]), paint(ell([0, y - 0.16, -0.05], [W * 1.5, 0.025, 0.3], "#c0a04a")), box([0, y + 0.02, L * 0.96], [0.13, 0.15, 0.03], "#6b7280", 0.03)], scale: 1.06 }),
};

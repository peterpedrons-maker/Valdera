import { LEAN } from "../stance";
import { box, carve, cone, ell, paint, ring, type Prim } from "../sculpt";
import { E, PI, abs, both, cos, max, mvAll, sin, type Act, type Bone, type Def, type V3 } from "./base";

// Chefe de forma humana: maior e mais desenhado que gente comum. Os 11 primeiros ossos são os mesmos do gigante
// (0 quadril, 1 tronco, 2 cabeça, 3–4 braço esquerdo, 5–6 direito, 7–10 pernas); depois vêm a arma, a capa e a
// outra mão, cada uma no seu osso, pra poder girar, bater e voar sozinha.
export const ARMA = 11, CAPA = 12, CAPA2 = 13, OUTRA = 14;
export interface FigO {
  s: string; c: string; d: string; t: string; // pele, pano, pano escuro, enfeite
  W?: number; D?: number; // meia-largura do ombro e meia-profundidade do peito
  head: Prim[]; // base do pescoço em 0; crânio perto de y = 0,16
  hs?: number;
  body?: Prim[]; // peças do tronco, em coordenadas do modelo (ombro ≈ 1,42; cintura ≈ 1,0)
  hip?: Prim[]; // cinto, tabardo
  pad?: (s: number) => Prim[]; // ombreira: 0 no ombro, x pra fora já com o lado
  sleeve?: string; // manga; senão, pele
  glove?: string;
  cuff?: string;
  robe?: { len: number; w?: number; c?: string; t?: string; open?: boolean }; // saia até o chão
  pants?: string; boot?: string;
  leg?: (s: number, k: V3, f: V3) => Prim[];
  cape?: { c: string; d: string; len?: number; w?: number; torn?: boolean; t?: string };
  R?: Prim[]; // arma: a mão em 0, a lâmina pra +z
  L?: Prim[];
  hold?: "aponta" | "ergue" | "cajado";
  bend?: number; // corcunda
  thin?: number; // grossura de braço e perna
  float?: boolean; // flutua: sem pernas
  more?: Bone[]; // ossos a mais (parent já no índice final)
  extra?: Def["anim"];
  scale?: number; voxel?: number; glow?: string; alpha?: number; top?: number;
  tex?: Record<string, number>;
  acts?: Record<string, Act>;
}
// golpe comum de chefe, em sequência: da direita pra esquerda, volta pelas costas da mão, e desce por cima com o corpo atrás
const BATE: Record<string, Act> = {
  // mecânica: braços abertos, o corpo balança e puxa o ar enquanto ela dura
  conjura: { dur: 0.9, b: { 1: [[0.2, 0, 0], [-0.22, 0, 0]], 2: [[0.2, 0, 0], [-0.3, 0, 0]], 3: [[-0.8, 0, 0.3], [-2.2, 0, 0.75]], 4: [[-1.2, 0, 0], [-0.45, 0, 0]], 5: [[-0.8, 0, -0.3], [-2.2, 0, -0.75]], 6: [[-1.2, 0, 0], [-0.45, 0, 0]], 7: [[-0.3, 0, 0.1], [-0.15, 0, 0.14]], 8: [[0.5, 0, 0], [0.3, 0, 0]], 9: [[-0.1, 0, -0.1], [0.05, 0, -0.14]], 10: [[0.4, 0, 0], [0.3, 0, 0]] }, up: [-0.08, 0.03, 0], f: ({ B, t }, _, s) => { if (s <= 0 || s > 0.7) return; const a = sin(t * 3.4); B[1].rotation.x += a * 0.09, B[3].rotation.x += a * 0.22, B[5].rotation.x -= a * 0.22, B[1].rotation.z += sin(t * 1.7) * 0.07; } },
  bate1: { dur: 0.42, b: { 1: [[0.02, -0.85, 0], [0.22, 0.75, 0], [0.12, 0.4, 0]], 2: [[0, 0.5, 0], [0, -0.35, 0]], 5: [[-1.5, -0.5, -1.15], [-1.4, 0.65, 0], [-1.1, 0.5, 0]], 6: [[-1.05, 0, 0], [-0.1, 0, 0]], 11: [[-0.2, -0.4, 0], [0.3, 0.4, 0]], 3: [[-0.8, 0.3, 0.2], [0.35, 0, 0.6]], 4: [[-0.9, 0, 0], [-0.4, 0, 0]], 7: [[-0.45, 0, 0.05], [-0.65, 0, 0.05]], 8: [[0.65, 0, 0], [0.65, 0, 0]], 9: [[0.35, 0, 0], [0.5, 0, 0]] }, fwd: [-0.08, 0.24, 0.1] },
  bate2: { dur: 0.42, b: { 1: [[0.08, 0.8, 0], [0.2, -0.7, 0], [0.1, -0.35, 0]], 2: [[0, -0.45, 0], [0, 0.35, 0]], 5: [[-1.35, 0.95, 0.1], [-1.4, -0.3, -0.95], [-1.1, -0.2, -0.7]], 6: [[-1.45, 0, 0], [-0.1, 0, 0]], 11: [[0.1, 0.4, 0], [0.2, -0.4, 0]], 3: [[-0.5, -0.2, 0.3], [-0.9, 0.3, 0.3]], 4: [[-0.8, 0, 0], [-1.0, 0, 0]], 7: [[0.3, 0, 0], [0.45, 0, 0]], 8: [[0.4, 0, 0], [0.3, 0, 0]], 9: [[-0.35, 0, -0.05], [-0.6, 0, -0.05]], 10: [[0.6, 0, 0], [0.65, 0, 0]] }, fwd: [-0.04, 0.24, 0.1] },
  bate3: { dur: 0.6, b: { 1: [[-0.42, -0.2, 0], [0.65, 0.15, 0], [0.45, 0, 0]], 2: [[-0.3, 0, 0], [0.3, 0, 0]], 5: [[-2.85, 0, -0.25], [-0.7, 0.1, 0]], 6: [[-0.75, 0, 0], [-0.05, 0, 0]], 11: [[-0.5, 0, 0], [0.5, 0, 0]], 3: [[-1.3, 0, 0.4], [0.35, 0, 0.75]], 4: [[-0.7, 0, 0], [-0.2, 0, 0]], 7: [[0, 0, 0.05], [-0.95, 0, 0.08]], 8: [[0.2, 0, 0], [1.1, 0, 0]], 9: [[-0.1, 0, -0.05], [0.5, 0, -0.05]], 10: [[0.2, 0, 0], [0.7, 0, 0]] }, up: [0.08, -0.18, -0.1], fwd: [-0.14, 0.32, 0.16] },
};
export function figura(o: FigO): Def {
  const W = (o.W ?? 0.23) * 1.1, D = (o.D ?? 0.14) * 1.08, k = (o.thin ?? 1) * 1.24,  slv = o.sleeve ?? o.s, gl = o.glove ?? o.s, pants = o.pants ?? o.d, boot = o.boot ?? o.d;
  const sh = 1.42, hand = (s: number): V3 => [(W + 0.19) * s, 0.86, 0.05];
  const trunk: Prim[] = [
    ell([0, 1.33, 0], [W * 0.98, 0.17, D * 1.05], o.c, 0.07), ell([0, 1.13, 0.01], [W * 0.76, 0.16, D * 0.92], o.c, 0.07), cone([W * 0.72, sh, 0], [-W * 0.72, sh, 0], 0.075, 0.075, o.c, 0.06), cone([0, 1.42, 0], [0, 1.54, 0.01], 0.062, 0.056, o.s, 0.03), ...(o.body ?? []),
  ];
  const bones: Bone[] = [
    { at: [0, 0.96, 0], parent: -1, prims: [ell([0, 0.98, 0], [W * 0.74, 0.115, D * 0.98], o.robe ? o.c : pants, 0.06), ...(o.hip ?? [])] },
    { at: [0, 1.02, 0], parent: 0, prims: trunk },
    { at: [0, 1.52, 0.01], parent: 1, prims: mvAll(o.head, [0, 1.52, 0.01]) },
  ];
  if (o.robe) {
    const { len, w = 0.2, c = o.c, t = o.t } = o.robe, y1 = 0.98 - len;
    bones[0].prims.push(cone([0, 0.98, 0], [0, y1 + 0.05, 0], W * 0.8, W * 0.8 + w, c, 0.05, { sz: 0.86 } as Partial<Prim>), carve(box([0, y1 - 0.24, 0], [1, 0.26, 1], c, 0.004), 0.006), ring([0, y1 + 0.05, 0], W * 0.8 + w - 0.006, 0.02, t, 0.006, { sz: 0.86 } as Partial<Prim>));
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI; bones[0].prims.push(carve(cone([sin(a) * W * 0.95, 0.86, cos(a) * W * 0.82], [sin(a) * (W * 0.8 + w + 0.03), y1, cos(a) * (W * 0.8 + w + 0.03) * 0.86], 0.008, 0.03, c), 0.03)); }
    if (o.robe.open) bones[0].prims.push(paint(cone([0, 0.96, W * 0.9], [0, y1, W * 0.8 + w], 0.035, 0.12, o.d, 0)));
  }
  for (const s of [1, -1]) {
    const a: V3 = [W * s, sh, 0], e: V3 = [(W + 0.1) * s, 1.14, 0], h = hand(s), p = bones.length;
    bones.push({ at: a, parent: 1, prims: [ell(a, [0.078 * k, 0.08 * k, 0.078 * k], slv, 0.03), cone(a, e, 0.068 * k, 0.054 * k, slv, 0.03), ...(o.pad ? mvAll(o.pad(s), a) : [])] });
    bones.push({ at: e, parent: p, prims: [cone(e, [h[0], h[1] + 0.06, h[2]], 0.055 * k, 0.045 * k, o.cuff ?? slv, 0.02), ell(h, [0.066, 0.07, 0.07], gl, 0.02), cone([h[0] - 0.02 * s, h[1] + 0.02, h[2] + 0.03], [h[0] - 0.045 * s, h[1] - 0.02, h[2] + 0.06], 0.026, 0.021, gl, 0.014)] });
  }
  for (const s of [1, -1]) {
    const x = W * 0.45 * s, a: V3 = [x, 0.94, 0], kn: V3 = [x * 1.12, 0.5, 0.015], f: V3 = [x * 1.2, 0.07, 0], p = bones.length, no = o.float || (o.robe && o.robe.len > 0.7);
    bones.push({ at: a, parent: 0, prims: no ? [ell(a, [0.05, 0.05, 0.05], pants, 0.01)] : [cone(a, kn, 0.092 * k, 0.066 * k, pants, 0.04)] });
    bones.push({ at: kn, parent: p, prims: o.float ? [ell(kn, [0.01, 0.01, 0.01], pants)] : [cone(kn, f, 0.066 * k, 0.056 * k, boot, 0.02), ell([f[0], 0.055, 0.055], [0.066, 0.056, 0.125], boot, 0.03), ...(no ? [] : (o.leg?.(s, kn, f) ?? [ring([kn[0], 0.42, 0.01], 0.066 * k, 0.018, boot, 0.01)]))] });
  }
  const hr = hand(-1), hl = hand(1);
  bones.push({ at: hr, parent: 6, prims: mvAll(o.R ?? [ell([0, 0, 0], [0.012, 0.012, 0.012], gl)], hr) });
  if (o.cape) {
    const { c, d, len = 1.2, w = 0.26, torn, t } = o.cape, y0 = 1.46, ym = y0 - len * 0.45, y1 = y0 - len, z = -D - 0.045;
    const up: Prim[] = [box([0, (y0 + ym) / 2, z - 0.03], [w * 1.04, (y0 - ym) / 2 + 0.03, 0.022], c, 0.03, [-0.14, 0, 0], 0.02)], lo: Prim[] = [box([0, (ym + y1) / 2 + 0.02, z - 0.1], [w * 1.08, (ym - y1) / 2 + 0.05, 0.022], c, 0.03, [-0.1, 0, 0], 0.02), paint(box([0, (ym + y1) / 2, z - 0.05], [w * 2, len, 0.045], d, 0.004))];
    for (let i = -1; i <= 1; i++) up.push(cone([i * w * 0.55, y0, z], [i * w * 0.86, ym, z - 0.075], 0.02, 0.032, c, 0.04)), lo.push(cone([i * w * 0.86, ym + 0.05, z - 0.08], [i * w * 1.12, y1 + 0.04, z - 0.14], 0.032, 0.036, c, 0.04));
    if (torn) for (let i = 0; i < 5; i++) lo.push(carve(cone([(i - 2) * w * 0.52, y1 - 0.1, z - 0.12], [(i - 2) * w * 0.5 + 0.02, y1 + 0.13 + (i % 2) * 0.12, z - 0.12], 0.07, 0.006, c), 0.006));
    else if (t) lo.push(paint(box([0, y1 - 0.02, z - 0.12], [w * 2, 0.05, 0.2], t, 0.002)));
    bones.push({ at: [0, y0, z], parent: 1, prims: up }, { at: [0, ym, z - 0.05], parent: CAPA, prims: lo });
  } else bones.push({ at: [0, 1.4, 0], parent: 1, prims: [ell([0, 1.33, 0], [0.02, 0.02, 0.02], o.c)] }, { at: [0, 1.2, 0], parent: CAPA, prims: [ell([0, 1.2, 0], [0.02, 0.02, 0.02], o.c)] });
  bones.push({ at: hl, parent: 4, prims: mvAll(o.L ?? [ell([0, 0, 0], [0.012, 0.012, 0.012], gl)], hl) });
  if (o.more) bones.push(...o.more);
  const H = o.hold ?? "aponta", bend = o.bend ?? 0;
  return {
    bones, voxel: o.voxel ?? 0.0165, blend: 0.055, top: o.top ?? 1.98, scale: o.scale ?? 1.45, lean: LEAN, stride: 1.5, big: [[2, o.hs ?? 1.3]], k: 0.012, glow: o.glow, alpha: o.alpha, acts: o.acts?.brado ? { ...BATE, ...o.acts } : o.acts,
    tex: (h) => o.tex?.[h] ?? (h === o.c || h === o.d ? 5 : 0),
    anim(p) {
      const { t, phase, run, st, k, B, root } = p, s = sin(phase), dead = st === "dead", w = st === "windup" ? k : 0, h = st === "strike" ? k : 0, hit = st === "hit" ? 1 - k : 0, br = sin(t * 1.7);
      E(B[0], 0, s * 0.08 * run, cos(phase) * 0.03 * run);
      E(B[1], bend + 0.04 + run * 0.12 + br * 0.018 - 0.3 * hit - 0.25 * w + (st === "strike" ? -0.25 + 0.7 * h : 0), -s * 0.13 * run - 0.5 * w + (st === "strike" ? -0.5 + h : 0));
      E(B[2], -bend * 0.8 + sin(t * 1.1) * 0.04 - 0.25 * hit + (dead ? 0.5 * k : 0), run < 0.3 ? sin(t * 0.6) * 0.22 : 0);
      E(B[3], s * 0.4 * run - (o.L ? 0.3 : 0.06), 0, 0.04 + br * 0.015), E(B[4], -(o.L ? 0.7 : 0.35) - 0.2 * run);
      if (H === "ergue") E(B[5], -s * 0.2 * run - 0.5, 0, -0.3), E(B[6], -1.5);
      else if (H === "cajado") E(B[5], -s * 0.12 * run - 0.45, 0, -0.12), E(B[6], -0.75);
      else E(B[5], -s * 0.3 * run - 0.18, 0, -0.06), E(B[6], -0.5);
      if (st === "windup") E(B[5], -2.5 * k, 0, -0.35), E(B[6], -0.9 * k);
      if (st === "strike") E(B[5], -2.5 + 2.4 * k, 0, -0.3), E(B[6], -0.9 + 0.6 * k);
      E(B[7], -s * 0.55 * run), E(B[8], max(0, cos(phase)) * 0.9 * run), E(B[9], s * 0.55 * run), E(B[10], max(0, -cos(phase)) * 0.9 * run);
      E(B[ARMA], H === "cajado" ? -0.35 : H === "ergue" ? 0.6 : 0, 0, 0);
      E(B[CAPA], 0.08 + run * 0.5 + sin(t * 2.1) * 0.03 * (1 + run * 2), 0, sin(t * 1.4) * 0.03), E(B[CAPA2], run * 0.35 + sin(t * 2.1 - 0.8) * 0.06 * (1 + run * 2), 0, sin(t * 1.4 - 0.7) * 0.04);
      E(B[OUTRA], 0);
      // em luta o peso troca de pé o tempo todo: ninguém espera parado
      if (st === "recover" && !dead) { const g = sin(t * 4.2) * (1 - run); E(B[0], 0, g * 0.07, g * 0.035), B[1].rotation.z -= g * 0.05, B[7].rotation.x -= 0.1 * max(0, g), B[8].rotation.x += 0.2 * max(0, g), B[9].rotation.x -= 0.1 * max(0, -g), B[10].rotation.x += 0.2 * max(0, -g); }
      root.position.set(0, dead ? -0.82 * k : (o.float ? 0.14 + sin(t * 1.8) * 0.06 : abs(s) * 0.03 * run), st === "strike" ? 0.2 * sin(k * PI) : 0);
      root.rotation.set(dead ? -1.35 * k : 0, 0, dead ? 0.15 * k : 0);
      o.extra?.(p);
    },
  };
}

// ------------------------------------------------------------------ cabeça de gente
export interface CaraO { s: string; eye?: string; brow?: string; glow?: string; jaw?: number; nose?: number; beard?: [string, number]; stache?: string; hair?: string; scar?: boolean; patch?: boolean; skull?: boolean; lips?: string; long?: boolean }
export function cara(o: CaraO): Prim[] {
  const dk = "#1c1216", b = o.brow ?? "#2a1a14", s = o.s, j = o.jaw ?? 1;
  const out: Prim[] = [ell([0, 0.17, -0.005], [0.108, 0.115, 0.118], s, 0.03), ell([0, 0.095, 0.02], [0.092 * j, 0.085, 0.09], s, 0.05), box([0, 0.045, 0.035], [0.062 * j, 0.032, 0.05], s, 0.03, [0.1, 0, 0], 0.04)];
  if (o.skull) {
    out.push(...both((q) => [paint(ell([0.045 * q, 0.142, 0.115], [0.036, 0.034, 0.06], dk)), ell([0.045 * q, 0.142, 0.1], [0.015, 0.015, 0.014], o.glow ?? "#ff8a2a", 0), paint(ell([0.085 * q, 0.07, 0.07], [0.022, 0.03, 0.05], "#8a7658"))]), paint(ell([0, 0.1, 0.12], [0.014, 0.02, 0.05], dk)), ...[-2, -1, 0, 1, 2].map((i) => paint(ell([i * 0.021, 0.056, 0.11], [0.005, 0.024, 0.06], dk))));
    return out;
  }
  const n = o.nose ?? 1;
  out.push(cone([0, 0.142, 0.11], [0, 0.1, 0.13 + 0.016 * n], 0.014, 0.02 * n, s, 0.018), ...both((q) => [ell([0.108 * q, 0.13, -0.005], [0.017, 0.032, 0.024], s, 0.01), ell([0.055 * q, 0.1, 0.075], [0.032, 0.026, 0.03], s, 0.04)]));
  for (const q of [1, -1]) {
    if (o.patch && q > 0) { out.push(ell([0.044, 0.146, 0.106], [0.036, 0.034, 0.016], dk, 0.003), paint(cone([-0.1, 0.23, 0.07], [0.11, 0.13, 0.06], 0.009, 0.009, dk, 0))); continue; }
    out.push(ell([0.044 * q, 0.146, 0.1], [0.027, 0.022, 0.018], o.glow ?? "#fff8ea", 0.002), ...(o.glow ? [] : [ell([0.042 * q, 0.144, 0.113], [0.012, 0.0155, 0.008], o.eye ?? "#3a2a20", 0.001)]), cone([0.016 * q, 0.17, 0.116], [0.078 * q, 0.186, 0.092], 0.0105, 0.007, b, 0.004));
  }
  out.push(paint(ell([0, 0.064, 0.11], [0.034, 0.006, 0.05], o.lips ?? "#7a3a34")));
  if (o.scar) out.push(paint(cone([-0.075, 0.2, 0.09], [-0.03, 0.07, 0.12], 0.006, 0.005, "#c8605a", 0)));
  if (o.beard) { const [c, l] = o.beard; out.push(box([0, 0.03, 0.045], [0.074, 0.036, 0.056], c, 0.03, [0.1, 0, 0], 0.02), ...both((q) => [cone([0.092 * q, 0.13, 0.02], [0.06 * q, 0.03, 0.06], 0.022, 0.034, c, 0.02), cone([0.04 * q, 0.03, 0.075], [0.03 * q, 0.02 - l * 0.75, 0.1], 0.04, 0.012, c, 0.02)]), cone([0, 0.03, 0.08], [0, 0.0 - l, 0.115], 0.048, 0.01, c, 0.02), carve(ell([0, 0.062, 0.125], [0.03, 0.009, 0.03], c), 0.006)); }
  if (o.stache) out.push(...both((q) => [cone([0.006 * q, 0.082, 0.125], [0.062 * q, 0.07, 0.1], 0.016, 0.01, o.stache!, 0.008), cone([0.062 * q, 0.07, 0.1], [0.1 * q, 0.1, 0.09], 0.01, 0.003, o.stache!, 0.008)]));
  if (o.hair) out.push(ell([0, 0.2, -0.03], [0.118, 0.1, 0.118], o.hair, 0.01), ell([0, 0.12, -0.075], [0.105, 0.11, 0.07], o.hair, 0.02), carve(ell([0, 0.12, 0.12], [0.088, 0.09, 0.09], o.hair), 0.01), ...(o.long ? [-1, 0, 1].map((i) => cone([i * 0.07, 0.14, -0.1], [i * 0.1, -0.16, -0.13], 0.055, 0.016, o.hair!, 0.02)) : []));
  // a cara volta por cima do cabelo entalhado
  if (o.hair) out.push(...cara({ ...o, hair: undefined, beard: undefined, stache: undefined }).slice(0, 3).map((p) => p));
  return out;
}
export const coroa = (y: number, r: number, col: string, gem: string, n = 8, h = 0.09): Prim[] => [ring([0, y, 0], r, 0.018, col, 0.004), ...Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return cone([sin(a) * r, y, cos(a) * r], [sin(a) * r * 1.12, y + h * (i % 2 ? 0.7 : 1), cos(a) * r * 1.12], 0.02, 0.004, col, 0.006); }), ...Array.from({ length: n / 2 }, (_, i) => { const a = (i / (n / 2)) * 2 * PI; return ell([sin(a) * (r + 0.014), y, cos(a) * (r + 0.014)], [0.014, 0.014, 0.012], gem, 0); })];
// lâmina reta ou curva a partir da mão
export const espada = (len: number, w: number, m: string, g: string, h: string, curve = 0): Prim[] => [
  cone([0, 0, -0.14], [0, 0, 0.09], 0.019, 0.019, h, 0.004), ell([0, 0, -0.16], [0.03, 0.03, 0.03], g, 0.004), box([0, 0, 0.11], [w * 2.1, 0.024, 0.024], g, 0.012),
  ...(curve ? [0, 1, 2, 3, 4].map((i) => { const a = i / 5, b = (i + 1) / 5, x0 = curve * a * a, x1 = curve * b * b, dz = len / 5; return i < 4 ? box([(x0 + x1) / 2, 0, 0.12 + len * a + dz / 2], [w * (1 + 0.45 * a), 0.012, dz * 0.62], m, 0.006, [0, Math.atan2(x1 - x0, dz), 0], 0.004) : cone([x0, 0, 0.1 + len * a], [x1 + curve * 0.1, 0, 0.14 + len], w * 1.3, 0.004, m, 0.006); }) : [box([0, 0, 0.12 + len * 0.44], [w, 0.013, len * 0.44], m, 0.006), cone([0, 0, 0.1 + len * 0.86], [0, 0, 0.12 + len], w * 0.98, 0.004, m, 0.008), paint(box([0, 0, 0.12 + len * 0.4], [w * 0.22, 0.05, len * 0.4], g, 0))]),
];

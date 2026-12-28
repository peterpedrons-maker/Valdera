import { box, carve, cone, ell, paint, ring, type Prim } from "../sculpt";
import { DK, E, IV, PI, both, chain, cos, dado, max, mistura, sin, type Bone, type Def, type V3 } from "./base";
import { mais } from "./chefes-feras";
import { sm, tombo } from "./gestos4";
import { andaPatas, anatPatas } from "./gestosPatas";
import { base, legs } from "./insetos";
import { bull, quad } from "./quad";

// Corpos da Serraria Velha: o que comeu a madeira, o que sobrou do corte, a lâmina que se soltou, o caixão que criou raiz e o oitavo boi.
const SE = "#d8ac6c", SD = "#a87c48", SL = "#f6dca8", CL = "#c49660", CD = "#8e6438", MA = "#7e4a30", MT = "#ac724a", MD = "#46281c", AC = "#aeb9c6", AL = "#eef4fa", AD = "#66707f", FE = "#50545e", BR = "#1e1714", GO = "#d8a83a", AM = "#ffb02a";
const R = (n: number, f: (a: number, i: number) => Prim | Prim[]): Prim[] => Array.from({ length: n }, (_, i) => f((i / n) * 2 * PI, i)).flat();

// ================================================================= cupim soldado: corpo mole e claro, cabeça de verniz, pinça maior que a cabeça
function cupim(): Def {
  const c = "#ecd6a4", d = "#c8a468", h = "#a8541e", hd = "#6a2e12", b: Bone[] = [
    { at: [0, 0.3, 0], parent: -1, prims: [ell([0, 0.33, 0.1], [0.17, 0.14, 0.16], h, 0.03), ell([0, 0.36, -0.02], [0.15, 0.12, 0.1], mistura(h, c, 0.4), 0.03),
      // barriga em gomos, com a serragem que comeu aparecendo
      ...[0, 1, 2, 3, 4].map((i) => ell([0, 0.34 - i * 0.008, -0.16 - i * 0.115], [0.2 + sin((i + 0.6) * 0.62) * 0.07, 0.17 + sin((i + 0.6) * 0.62) * 0.055, 0.085], i % 2 ? d : c, 0.012)), ell([0, 0.3, -0.72], [0.1, 0.09, 0.08], d, 0.03), ...R(7, (a, i) => paint(ell([sin(a) * 0.2, 0.36 + cos(a) * 0.1, -0.2 - (i % 4) * 0.12], [0.03, 0.03, 0.03], "#c08a4a")))] },
    { at: [0, 0.35, 0.24], parent: 0, prims: [ell([0, 0.38, 0.42], [0.19, 0.17, 0.21], h, 0.04), ell([0, 0.46, 0.38], [0.14, 0.1, 0.16], mistura(h, "#e08a4a", 0.4), 0.05), paint(cone([0, 0.56, 0.3], [0, 0.5, 0.6], 0.016, 0.01, hd, 0)), cone([0, 0.5, 0.56], [0, 0.55, 0.7], 0.034, 0.012, hd, 0.01),
      ...both((s) => [ell([0.15 * s, 0.42, 0.52], [0.036, 0.042, 0.034], DK, 0.004), ell([0.16 * s, 0.43, 0.53], [0.022, 0.026, 0.02], "#ffd86a", 0.001), ...chain([[0.09 * s, 0.48, 0.56], [0.2 * s, 0.58, 0.7], [0.34 * s, 0.54, 0.82]], 0.017, 0.007, d, 0.006), ell([0.1 * s, 0.31, 0.56], [0.05, 0.05, 0.05], hd, 0.015)])] },
  ];
  for (const s of [1, -1]) b.push({ at: [0.1 * s, 0.32, 0.58], parent: 1, prims: [...chain([[0.1 * s, 0.32, 0.58], [0.23 * s, 0.33, 0.74], [0.2 * s, 0.33, 0.96], [0.03 * s, 0.33, 1.08]], 0.058, 0.012, hd, 0.012), ...[0, 1, 2].map((i) => cone([(0.21 - i * 0.03) * s, 0.33, 0.78 + i * 0.09], [(0.12 - i * 0.03) * s, 0.33, 0.8 + i * 0.09], 0.024, 0.003, BR, 0.004)), paint(cone([0.24 * s, 0.37, 0.7], [0.2 * s, 0.37, 0.95], 0.012, 0.006, "#d88a4a", 0))] });
  const patas = legs(b, 6, { y: 0.26, z: 0.02, rx: 0.13, rz: 0.13, reach: 0.34, knee: 0.4, r: 0.036, c: mistura(c, h, 0.35), d: h, span: 0.9 });
  return base({ bones: b, top: 0.74, scale: 1.2, voxel: 0.0142, pele: [c, d], dorso: 0.15, stride: 0.5, anat: anatPatas(patas), anim: (p) => {
    const { t, B } = p, r = andaPatas(p, patas, { stride: 0.5, costas: 0.2, ergue: 0, pulo: 0.42 }), { w, h, rec, dor, mov, morto } = r, F = t + r.id, q = p.st === "strike" ? 0.75 - 1.05 * sm(p.k / 0.4) : 0.08 + 0.07 * sin(F * 4) + 0.7 * w - 0.28 * rec + 0.4 * dor + 0.5 * morto;
    E(B[1], -0.42 * w + 0.3 * h + 0.05 * sin(F * 1.7) - 0.3 * dor + 0.35 * morto, 0.18 * sin(F * 0.9) * (1 - mov) + 0.12 * sin(p.phase) * mov + 0.25 * r.vira, 0.1 * sin(F * 1.3)), E(B[2], 0, q), E(B[3], 0, -q);
  } });
}

// ================================================================= serragem viva: um redemoinho com prego, lasca e um dente de serra dentro
function serragem(): Def {
  const r = dado(41), anel = (y: number, R0: number, n: number, k: number): Prim[] => [ell([0, y, 0], [R0 * 0.8, 0.085, R0 * 0.8], k % 2 ? SE : SD, 0.04), ...R(n, (a, i) => { const q = R0 * (0.84 + r() * 0.2), b = a + 0.5; return cone([sin(a) * q, y + (r() - 0.5) * 0.06, cos(a) * q], [sin(b) * q * 1.12, y + 0.04 + (r() - 0.5) * 0.08, cos(b) * q * 1.12], 0.055, 0.012, [SE, SL, SD][i % 3], 0.02); })];
  const b: Bone[] = [
    { at: [0, 0.1, 0], parent: -1, prims: [ell([0, 0.05, 0], [0.34, 0.05, 0.32], SD, 0.03), cone([0, 0.04, 0], [0, 0.3, 0], 0.16, 0.1, SE, 0.04), ...R(8, (a) => cone([sin(a) * 0.2, 0.05, cos(a) * 0.2], [sin(a + 0.7) * 0.44, 0.03, cos(a + 0.7) * 0.44], 0.05, 0.01, SL, 0.02))] },
    { at: [0, 0.34, 0], parent: 0, prims: [...anel(0.34, 0.19, 8, 0), ...anel(0.48, 0.25, 9, 1), box([0.24, 0.44, 0.06], [0.1, 0.016, 0.03], CL, 0.004, [0, 0.8, 0.3]), cone([-0.22, 0.5, 0.1], [-0.36, 0.54, 0.16], 0.012, 0.004, AC, 0.002)] },
    { at: [0, 0.64, 0], parent: 0, prims: [...anel(0.62, 0.31, 10, 0), ...anel(0.76, 0.36, 11, 1), box([-0.32, 0.7, -0.1], [0.12, 0.014, 0.035], CL, 0.004, [0.3, 0.5, 0.2]), ...[0, 1, 2].map((i) => cone([0.3 + i * 0.05, 0.74, 0.14 - i * 0.1], [0.36 + i * 0.05, 0.86, 0.16 - i * 0.1], 0.03, 0.003, AL, 0.002)), box([0.37, 0.73, 0.04], [0.02, 0.03, 0.16], AC, 0.004, [0, -0.45, 0])] },
    // a cara fica parada no meio do giro
    { at: [0, 0.9, 0], parent: 0, prims: [ell([0, 0.92, 0], [0.34, 0.2, 0.3], SE, 0.05), ell([0, 1.05, -0.04], [0.2, 0.12, 0.18], SL, 0.05), cone([0, 1.1, -0.06], [0.12, 1.32, -0.16], 0.09, 0.012, SE, 0.04), ...both((s) => [carve(ell([0.12 * s, 0.95, 0.27], [0.07, 0.06, 0.09], "#5a3e22"), 0.02), ell([0.12 * s, 0.945, 0.235], [0.036, 0.034, 0.024], "#ffe28a", 0.002), ell([0.12 * s, 0.945, 0.256], [0.014, 0.022, 0.01], "#ffffff", 0)]), carve(ell([0, 0.82, 0.28], [0.13, 0.045, 0.09], "#4a321c"), 0.02), ...[-0.07, 0, 0.07].map((x) => cone([x, 0.855, 0.26], [x + 0.005, 0.81, 0.275], 0.016, 0.004, CL, 0.003))] },
    ...both2((s): Bone => ({ at: [0.3 * s, 0.8, 0.06], parent: 0, prims: [...chain([[0.28 * s, 0.8, 0.06], [0.5 * s, 0.7, 0.18], [0.56 * s, 0.54, 0.34]], 0.08, 0.05, SE, 0.04), ...[-1, 0, 1].map((i) => cone([0.56 * s + i * 0.04, 0.54, 0.35], [0.58 * s + i * 0.07, 0.42, 0.44], 0.03, 0.004, CL, 0.01))] })),
  ];
  return base({ bones: b, top: 1.34, scale: 1.12, voxel: 0.015, k: 0.02, anim: ({ t, run, st, k, s: seg, B, root }) => {
    const dead = st === "dead" ? tombo(seg) : 0, w = st === "windup" ? sm(k * 1.12) : 0, h = st === "strike" ? sin(k * PI) : 0, v = 5 + 9 * w + 6 * h;
    root.position.set(0, sin(t * 3) * 0.03 - 0.5 * dead * 0, h * 0.35 - 0.12 * w), root.rotation.set(0.14 * run - 0.2 * w + 0.2 * h, 0, sin(t * 2.2) * 0.07);
    B[0].scale.set(1 + dead * 0.75, 1 - dead * 0.84, 1 + dead * 0.75); // o vento para e ela vira um monte de serragem
    if (!dead) E(B[1], 0, t * v), E(B[2], 0, t * v * 0.72);
    E(B[3], 0.1 * h, sin(t * 1.3) * 0.16, sin(t * 2.2) * 0.06), E(B[4], -1.2 * w + 0.7 * h + sin(t * 2.6) * 0.14, 0, 0.5 * w), E(B[5], -1.2 * w + 0.7 * h + sin(t * 2.6 + 1) * 0.14, 0, -0.5 * w);
  } });
}
function both2(f: (s: number) => Bone): Bone[] { return [f(1), f(-1)]; }

// ================================================================= lâmina solta: a serra de fita rasteja de lado, com o cabo de madeira no lugar da cabeça
function lamina(): Def {
  const N = 9, L = 0.2, y = 0.12, b: Bone[] = [];
  // gomo de aço em pé, dente pra baixo; o fio de cima mais claro
  const gomo = (z0: number, i: number): Prim[] => { const h = 0.115 - max(0, i - 5) * 0.018, z = z0 - L / 2; return [box([0, y, z], [0.017, h, L / 2 + 0.008], i % 2 ? AC : "#b8c3d0", 0.006, undefined, 0.002), box([0, y + h * 0.86, z], [0.02, 0.013, L / 2 + 0.008], AL, 0.003, undefined, 0.001), ...[0, 1].map((k) => cone([0, y - h * 0.8, z0 - L * (0.26 + k * 0.5)], [0, y - h * 1.36, z0 - L * (0.16 + k * 0.5)], 0.05, 0.004, k ? "#8b97a8" : AC, 0.001, { fac: 4, reto: true, sz: 0.45 } as Partial<Prim>)), ...(i === 2 || i === 6 ? [paint(ell([0.02, y, z], [0.02, 0.03, 0.05], "#a8603a")), paint(ell([-0.02, y + 0.03, z], [0.02, 0.025, 0.04], "#8a4a2a"))] : [])]; };
  b.push({ at: [0, y, 0.3], parent: -1, prims: gomo(0.3, 0) });
  for (let i = 1; i < N; i++) b.push({ at: [0, y, 0.3 - i * L], parent: i - 1, prims: gomo(0.3 - i * L, i) });
  // pescoço de aço e a cabeça: cabo de serrote, com o vão da mão feito boca e dois pregos por olho
  b.push({ at: [0, y, 0.3], parent: 0, prims: [box([0, y, 0.42], [0.018, 0.115, 0.13], AC, 0.006, undefined, 0.002), box([0, y + 0.1, 0.42], [0.021, 0.013, 0.13], AL, 0.003, undefined, 0.001), ...[0, 1].map((k) => cone([0, y - 0.09, 0.34 + k * 0.1], [0, y - 0.155, 0.36 + k * 0.1], 0.05, 0.004, AC, 0.001, { fac: 4, reto: true, sz: 0.45 } as Partial<Prim>))] });
  const c = N;
  b.push({ at: [0, y, 0.55], parent: c, prims: [box([0, y + 0.04, 0.68], [0.05, 0.15, 0.17], CD, 0.05, [0.15, 0, 0], 0.02), box([0, y + 0.11, 0.7], [0.056, 0.07, 0.17], CL, 0.04, [0.15, 0, 0], 0.03), carve(ell([0, y - 0.02, 0.76], [0.12, 0.05, 0.13], BR), 0.02), cone([0, y + 0.16, 0.6], [0, y + 0.3, 0.5], 0.05, 0.012, CD, 0.03), ...both((s) => [ell([0.056 * s, y + 0.12, 0.74], [0.016, 0.036, 0.036], FE, 0.003), ell([0.066 * s, y + 0.12, 0.745], [0.012, 0.022, 0.022], "#ffd86a", 0.001), ell([0.034 * s, y - 0.0, 0.62], [0.02, 0.02, 0.02], GO, 0.002)]), ...[0, 1, 2].map((i) => cone([0, y + 0.045, 0.72 + i * 0.045], [0, y - 0.005, 0.735 + i * 0.045], 0.02, 0.002, AL, 0.002))] },
    { at: [0, y - 0.07, 0.6], parent: c + 1, prims: [box([0, y - 0.085, 0.71], [0.042, 0.03, 0.15], CD, 0.025, [-0.1, 0, 0], 0.012), ...[0, 1].map((i) => cone([0, y - 0.07, 0.75 + i * 0.05], [0, y - 0.025, 0.76 + i * 0.05], 0.018, 0.002, AL, 0.002))] });
  return base({ bones: b, top: 0.7, scale: 1.45, voxel: 0.0112, k: 0.002, blend: 0.004, anim: ({ t, phase, run, st, k, s: seg, B, root }) => {
    const dead = st === "dead" ? tombo(seg) : 0, w = st === "windup" ? sm(k * 1.12) : 0, h = st === "strike" ? sin(k * PI) : 0, on = 1 - dead;
    root.position.set(0, 0, h * 0.7 - 0.25 * w), root.rotation.set(0, 0, 0);
    // rasteja: a onda corre pelo corpo; armando, junta em S e ergue o pescoço
    for (let i = 0; i < N; i++) E(B[i], i === 0 ? (-0.42 * (1 - run * 0.5) - 0.5 * w + 0.4 * h) * on * 0 : 0, sin(phase * 1.7 + t * 1.6 - i * 0.85) * (0.2 + 0.24 * run + 0.4 * w) * (1 - 0.85 * h) * on, i === 0 ? 1.5 * dead : 0);
    E(B[c], (-0.75 + 0.35 * run - 0.6 * w + 0.95 * h) * on, sin(t * 1.4) * 0.25 * (1 - run)), E(B[c + 1], (0.72 - 0.3 * run + 0.5 * w - 0.9 * h) * on, sin(t * 1.9) * 0.2), E(B[c + 2], 0.08 + 0.6 * w - 0.3 * h + max(0, sin(t * 5)) * 0.08);
  } });
}

// ================================================================= caixão enraizado: fica em pé na fila; a tampa abre e a raiz anda
function caixao(): Def {
  // seis lados, em pé: ombro largo, pé estreito
  const H = 1.62, y0 = 0.2, W = (y: number) => { const t = (y - y0) / H; return t > 0.72 ? 0.34 - (t - 0.72) * 0.5 : 0.21 + t * 0.18; }, tab = (z: number, e: number, k: number, c: string): Prim[] => [0, 1, 2, 3, 4, 5].map((i) => { const a = y0 + (i / 6) * H, b2 = y0 + ((i + 1) / 6) * H, m = (a + b2) / 2; return box([0, m, z], [W(m) * k, H / 12 + 0.006, e], i % 2 ? c : mistura(c, MD, 0.12), 0.012, undefined, 0.004); });
  const r = dado(17), b: Bone[] = [
    { at: [0, 0.3, 0], parent: -1, prims: [...tab(-0.17, 0.035, 1.06, MA), ...both((s) => [0, 1, 2, 3, 4, 5].map((i) => { const m = y0 + ((i + 0.5) / 6) * H; return box([W(m) * 1.02 * s, m, 0], [0.035, H / 12 + 0.008, 0.18], i % 2 ? MT : MA, 0.01, undefined, 0.004); })), box([0, y0 + 0.02, 0], [0.24, 0.035, 0.19], MA, 0.012), box([0, y0 + H - 0.01, 0], [0.24, 0.035, 0.19], MA, 0.012),
      // por dentro: escuro, dois lumes de âmbar e a raiz que vem de baixo
      ...tab(-0.1, 0.03, 0.86, BR), ...both((s) => [ell([0.085 * s, 1.36, -0.045], [0.05, 0.036, 0.03], AM, 0.004), ell([0.085 * s, 1.36, -0.02], [0.02, 0.026, 0.014], "#fff2c0", 0.001), cone([0.03 * s, 1.44, -0.03], [0.14 * s, 1.47, -0.03], 0.02, 0.012, MD, 0.006)]), ...R(6, (_a, i) => chain([[(i - 2.5) * 0.06, 0.3, -0.03], [(i - 2.5) * 0.09, 0.62 + r() * 0.2, 0.0], [(i - 2.5) * 0.05, 0.95 + r() * 0.24, -0.02]], 0.04, 0.012, i % 2 ? MT : MA, 0.015)),
      // broto no ombro e resina escorrida
      ...chain([[0.33, 1.4, 0.05], [0.42, 1.56, 0.02], [0.4, 1.72, 0.04]], 0.03, 0.01, "#6a7a3a", 0.008), ...R(5, (a) => cone([0.4, 1.72, 0.04], [0.4 + sin(a) * 0.1, 1.79, 0.04 + cos(a) * 0.1], 0.02, 0.004, "#8ab850", 0.004)), ...[[-0.35, 1.1], [0.32, 0.8]].map(([x, y]) => cone([x, y, 0.1], [x * 0.98, y - 0.26, 0.11], 0.034, 0.014, AM, 0.008))] },
    // tampa, com a dobradiça de um lado: a cruz e o número a giz
    { at: [-0.36, 1.0, 0.19], parent: 0, prims: [...tab(0.205, 0.03, 1.1, MT), box([0, 1.1, 0.24], [0.022, 0.32, 0.012], MD, 0.004), box([0, 1.24, 0.24], [0.12, 0.022, 0.012], MD, 0.004), ...[-0.04, 0.0, 0.05].map((x, i) => paint(box([x, 0.62, 0.23], [0.007, 0.04 - (i === 1 ? 0.012 : 0), 0.02], IV, 0))), ...both((s) => [ell([0.26 * s, 1.36, 0.238], [0.016, 0.016, 0.01], AD, 0.001), ell([0.2 * s, 0.46, 0.238], [0.016, 0.016, 0.01], AD, 0.001)])] },
  ];
  // raiz-perna, seis; e duas raízes compridas que servem de braço
  const patas = legs(b, 6, { y: 0.24, z: 0, rx: 0.17, rz: 0.12, reach: 0.4, knee: 0.3, r: 0.066, c: MA, d: MD, span: 1.0 });
  const g = b.length;
  for (const s of [1, -1]) b.push({ at: [0.34 * s, 1.12, 0.02], parent: 0, prims: [...chain([[0.32 * s, 1.12, 0.02], [0.56 * s, 1.0, 0.1], [0.62 * s, 0.76, 0.26]], 0.07, 0.05, MA, 0.03), ell([0.56 * s, 1.0, 0.1], [0.075, 0.07, 0.075], MD, 0.02)] }, { at: [0.62 * s, 0.76, 0.26], parent: b.length, prims: [cone([0.62 * s, 0.76, 0.26], [0.6 * s, 0.52, 0.4], 0.052, 0.045, MA, 0.03), ...[-1.4, -0.5, 0.4, 1.3].map((q) => cone([0.6 * s, 0.53, 0.4], [(0.6 + sin(q) * 0.16) * s, 0.34, 0.44 + cos(q) * 0.12], 0.032, 0.006, MT, 0.012))] });
  return base({ bones: b, top: 1.92, scale: 1.12, voxel: 0.0165, k: 0.004, blend: 0.006, stride: 0.55, anat: anatPatas(patas), anim: (p) => {
    const { t, run, st, k, s: seg, B, root } = p, dead = st === "dead" ? tombo(seg) : 0, w = st === "windup" ? sm(k * 1.12) : 0, h = st === "strike" ? sin(k * PI) : 0, on = Math.min(1, run * 3 + w * 2 + h * 2 + (st === "hit" ? 1 : 0));
    // caixão cheio de raiz: as pernas-raiz andam plantadas, e na queda ele despenca de frente, de tampa aberta
    andaPatas(p, patas, { stride: 0.55, peso: 1.5, costas: 0.24, ergue: 0, pulo: 0.35, morte: "desaba", corpo: (r, m) => { const d = p.s ?? 0, q = sm((d - 0.18) / 0.4) * r.morto; (m.rx -= 1.35 * q), (m.y += 0.1 * q), (m.rz += 0.07 * sin(p.phase) * r.mov); } }), void root;
    // arma: a tampa escancara pro lado. Golpe: fecha de estalo, como boca
    E(B[1], 0, -(0.12 * on + sin(t * 2.6) * 0.04 * on + 2.25 * w + (st === "strike" ? 2.25 * Math.max(0, 1 - k * 2.6) : 0) + 1.9 * dead));
    for (const [i, s] of [[g, 1], [g + 2, -1]]) E(B[i], (-1.5 * w + 0.7 * h) + sin(t * 1.6 + s) * 0.08, 0, s * (0.55 * w - 0.35 * (1 - on))), E(B[i + 1], -0.7 * w + 0.4 * h + sin(t * 2 + s) * 0.08);
  } });
}

// ================================================================= Barroso: sessenta anos atrelado. Casca no lombo, breu no casco, a canga rachada no pescoço
function barroso(): Def {
  const M = "#b8895c", L = "#e6c89c", D = "#6e4a30", y = 0.8 + 0.4 * 0.55, r = dado(91);
  return mais(quad({ pelo: 0.3, c: { m: M, l: L, d: D, eye: "#ffb84a" }, L: 0.72, W: 0.41, H: 0.4, leg: 0.68, lr: 0.128, foot: "casco", fc: BR, chest: 1.24, rump: 1.06, hump: 0.62, neck: [0.08, 0.2, 0.28], hs: 1.4, tail: "tufo", a: "chifre", scale: 1.6, voxel: 0.0185,
    head: { r: [0.17, 0.165, 0.17], sn: [0.14, 0.135, 0.12, 0.092], ear: { t: "folha" }, eye: [0.115, 0.08, 0.14, 0.036], mark: [...bull("#c8b48a"), ell([0, -0.075, 0.355], [0.1, 0.07, 0.035], "#c88a80", 0.01), ring([0, -0.14, 0.375], 0.05, 0.014, FE, 0.003), ell([0, 0.2, 0.05], [0.12, 0.06, 0.1], D, 0.03), paint(ell([0, 0.1, 0.18], [0.04, 0.09, 0.09], "#f4e4c8")),
      // lampião de breu pendurado no chifre
      cone([0.355, 0.3, 0.08], [0.375, 0.16, 0.1], 0.008, 0.008, FE, 0.001), cone([0.375, 0.16, 0.1], [0.375, 0.13, 0.1], 0.02, 0.058, FE, 0.003), ell([0.375, 0.065, 0.1], [0.045, 0.06, 0.045], "#ffa83a", 0.002), ell([0.375, 0.06, 0.13], [0.026, 0.036, 0.022], "#fff0b8", 0.001), box([0.375, 0.0, 0.1], [0.05, 0.012, 0.05], FE, 0.008)] } }), {
    em: {
      0: [
        // placas de casca do lombo até a garupa, com musgo e broto
        ...R(15, (_a, i) => { const x = (r() - 0.5) * 0.5, z = 0.42 - i * 0.085; return box([x, y + 0.4 - Math.abs(x) * 0.42 + (z > 0.1 ? 0.14 : 0), z], [0.11 + r() * 0.05, 0.035, 0.09], i % 3 ? "#5a4030" : "#7a5a40", 0.02, [0.12, r() * 0.6, -x * 1.3], 0.012); }), ...[[0.12, -0.2], [-0.16, -0.42], [0.05, 0.3]].flatMap(([x, z]) => [ell([x, y + 0.44, z], [0.12, 0.045, 0.1], "#6a7a3a", 0.02), cone([x, y + 0.44, z], [x + 0.03, y + 0.66, z - 0.02], 0.016, 0.006, "#5a7a3a", 0.004), ...R(4, (a) => cone([x + 0.03, y + 0.64, z - 0.02], [x + 0.03 + sin(a) * 0.1, y + 0.72, z + cos(a) * 0.1], 0.024, 0.004, "#8ab850", 0.004))]),
        // costela marcada de quem só anda, e a correia que afundou no couro
        ...both((s) => [0, 1, 2, 3].map((i) => carve(cone([0.42 * s, y + 0.12, 0.12 - i * 0.12], [0.36 * s, y - 0.2, 0.08 - i * 0.12], 0.012, 0.016, D), 0.02))), ...R(16, (a) => { const b = a + PI / 8, q = (t: number): V3 => [sin(t) * 0.52, y + 0.06 + cos(t) * 0.49, 0.28]; return cone(q(a), q(b), 0.036, 0.036, "#4a3226", 0.008); }), ...both((s) => [ell([0.52 * s, y + 0.05, 0.28], [0.03, 0.06, 0.06], GO, 0.004), cone([0.5 * s, y, 0.24], [0.46 * s, y - 0.12, -0.6], 0.024, 0.024, "#4a3226", 0.006), ...[0, 1, 2, 3].map((i) => ring([(0.45 - i * 0.01) * s, y - 0.16 - i * 0.1, -0.66 - i * 0.02], 0.045, 0.016, FE, 0.003, { sz: i % 2 ? 0.4 : 1 } as Partial<Prim>))]),
        // breu escorrido
        ...both((s) => [0, 1, 2].map((i) => cone([(0.34 + i * 0.03) * s, y - 0.02 - i * 0.05, -0.3 - i * 0.14], [(0.36 + i * 0.02) * s, y - 0.34, -0.3 - i * 0.14], 0.04, 0.018, BR, 0.01))),
      ],
      1: [
        // a canga: um lado no pescoço dele, o outro partido no ar, com o arco vazio
        ...((): Prim[] => { const cy = y + 0.36, cz = 0.72; return [cone([-0.5, cy + 0.26, cz], [0.62, cy + 0.26, cz], 0.082, 0.086, "#6a4a30", 0.012), ell([0, cy + 0.3, cz], [0.24, 0.1, 0.11], "#7e5a3c", 0.03), cone([0.62, cy + 0.26, cz], [1.02, cy + 0.36, cz - 0.02], 0.084, 0.07, "#6a4a30", 0.012), ...[0, 1, 2, 3].map((i) => cone([1.02, cy + 0.36 + (i - 1.5) * 0.03, cz - 0.02 + (i % 2) * 0.03], [1.14 + (i % 3) * 0.04, cy + 0.38 + (i - 1.5) * 0.05, cz], 0.03, 0.003, "#d8b080", 0.004)), ...both((s) => [cone([0.27 * s, cy + 0.24, cz], [0.25 * s, cy - 0.3, cz + 0.02], 0.028, 0.026, "#8a6a48", 0.006)]), cone([-0.25, cy - 0.3, cz + 0.02], [0.25, cy - 0.3, cz + 0.02], 0.028, 0.028, "#8a6a48", 0.02), cone([0.74, cy + 0.26, cz], [0.72, cy - 0.12, cz], 0.022, 0.018, "#8a6a48", 0.006), cone([0.72, cy - 0.12, cz], [0.84, cy - 0.2, cz], 0.018, 0.006, "#8a6a48", 0.006), ring([0, cy + 0.14, cz + 0.1], 0.05, 0.02, FE, 0.003), box([-0.32, cy + 0.27, cz + 0.082], [0.12, 0.035, 0.012], BR, 0.006), ell([0, cy - 0.36, cz + 0.06], [0.065, 0.075, 0.065], GO, 0.01), ell([0, cy - 0.43, cz + 0.06], [0.022, 0.026, 0.022], FE, 0.003)]; })(),
      ],
    },
    acts: {
      brado: { dur: 1.4, tip: [0.06, -0.28, -0.22], b: { 1: [[0.5, 0, 0], [-0.7, 0, 0.12], [-0.6, 0, -0.12]], 2: [[0, 0, 0], [-0.7, 0, 0], [-0.4, 0, 0]], 3: [[0, 0, 0], [0.9, 0, 0], [0.5, 0, 0]], 10: [[0, 0, 0], [0.9, 0.3, 0]] }, up: [-0.05, 0.1, 0.06], wob: 0.012 },
      // abaixa a testa até o chão e joga de lado
      chifrada: { dur: 0.6, b: { 1: [[0.85, 0.35, 0.3], [-0.55, -0.55, -0.35], [-0.3, -0.35, -0.2]], 2: [[-0.3, 0, 0], [0.5, 0, 0]], 4: [[-0.3, 0, 0], [0.5, 0, 0]], 6: [[0.3, 0, 0], [-0.5, 0, 0]], 8: [[0.3, 0, 0], [-0.5, 0, 0]] }, tip: [0.14, -0.16, -0.05], fwd: [-0.3, 0.55, 0.25] },
      // enterra o casco e vai
      volta: { dur: 0.75, b: { 1: [[0.7, 0, 0], [0.55, 0, 0], [0.4, 0, 0]], 2: [[0.5, 0, 0], [-0.9, 0, 0], [0.7, 0, 0]], 3: [[0.8, 0, 0], [0.3, 0, 0], [0.2, 0, 0]], 4: [[-0.3, 0, 0], [0.7, 0, 0], [-0.8, 0, 0]], 6: [[-0.35, 0, 0], [0.8, 0, 0], [-0.7, 0, 0]], 8: [[-0.35, 0, 0], [-0.7, 0, 0], [0.7, 0, 0]], 10: [[0.2, 0, 0], [1.1, 0, 0]] }, tip: [0.12, -0.05, 0.04], fwd: [-0.4, 0.5, 0.2], wob: 0.02 },
      // pisa no compasso: um lado, o outro, e o chão roda
      roda: { dur: 1.0, b: { 1: [[0.2, 0, 0], [0.45, 0, 0], [0.3, 0, 0]], 2: [[-1.0, 0, 0], [0.25, 0, 0], [-0.7, 0, 0]], 3: [[1.3, 0, 0], [0.1, 0, 0], [1, 0, 0]], 4: [[0.2, 0, 0], [-0.8, 0, 0], [0.25, 0, 0]], 5: [[0, 0, 0], [1.1, 0, 0], [0.1, 0, 0]] }, up: [0.1, -0.07, 0.05], roll: [0.09, -0.09, 0.05] },
      // balança o chifre do lampião e derrama fogo
      lampiao: { dur: 0.85, b: { 1: [[-0.35, 0.75, 0.55], [0.55, -0.75, -0.45], [0.35, -0.5, -0.3]], 2: [[0, 0, 0.12], [0, 0, -0.1]], 4: [[0, 0, 0.12], [0, 0, -0.1]], 10: [[0, 0.5, 0], [0, -0.5, 0]] }, tip: [-0.1, 0.1, 0], fwd: [-0.12, 0.2, 0.1] },
      // empina com o peso dos oito e desaba
      canga: { dur: 1.1, tip: [-0.72, 0.18, 0.04], b: { 1: [[0.5, 0, 0], [0.6, 0, 0], [0.2, 0, 0]], 2: [[-1.3, 0, 0], [0.25, 0, 0]], 3: [[1.5, 0, 0], [0.1, 0, 0]], 4: [[-1.0, 0, 0], [0.3, 0, 0]], 5: [[1.7, 0, 0], [0.1, 0, 0]], 6: [[0.7, 0, 0], [0.1, 0, 0]], 8: [[0.7, 0, 0], [0.1, 0, 0]] }, up: [0.14, -0.08, 0], sq: [1.05, 0.93, 1], wob: 0.02 },
    },
  });
}
// ================================================================= boneco de treino do pátio: estaca, travessa, palha amarrada e um elmo que ninguém quis de volta
function boneco(): Def {
  const PA = "#d8b25e", PD = "#a07c38", ES = "#c9b38a", ED = "#9a845e", CO = "#7a5432", r = dado(5);
  const b: Bone[] = [
    { at: [0, 0.1, 0], parent: -1, prims: [box([0, 0.05, 0], [0.42, 0.045, 0.075], CD, 0.012), box([0, 0.052, 0], [0.075, 0.043, 0.42], CD, 0.012), ...[0, 1, 2, 3].map((i) => { const a = i * PI / 2 + PI / 4; return cone([sin(a) * 0.24, 0.08, cos(a) * 0.24], [0, 0.4, 0], 0.035, 0.035, CL, 0.004); }), cone([0, 0.06, 0], [0, 0.6, 0], 0.062, 0.056, CD, 0.004)] },
    // corpo: saco de estopa estufado de palha, com alvo pintado e costura
    { at: [0, 0.5, 0], parent: 0, prims: [cone([0, 0.5, 0], [0, 1.5, 0], 0.05, 0.045, CD, 0.004), ell([0, 0.86, 0], [0.24, 0.3, 0.19], ES, 0.04), ell([0, 1.08, 0], [0.27, 0.19, 0.19], ES, 0.05), ...[0.72, 0.98].map((y) => ring([0, y, 0], y < 0.8 ? 0.225 : 0.25, 0.017, CO, 0.004, { sz: 0.8 } as Partial<Prim>)),
      ...[[0.15, "#b83a2e"], [0.105, "#f0e6d0"], [0.06, "#b83a2e"]].map(([R0, c], i) => paint(ell([0, 0.93, 0.18], [R0 as number, R0 as number, 0.09 + i * 0.002], c as string))),
      ...R(16, (a) => cone([sin(a) * 0.17, 0.62, cos(a) * 0.13], [sin(a) * (0.24 + r() * 0.07), 0.46 - r() * 0.08, cos(a) * (0.2 + r() * 0.06)], 0.026, 0.006, r() < 0.4 ? PD : PA, 0.006)),
      // travessa com mangas de palha amarrada nas pontas
      cone([-0.66, 1.14, 0], [0.66, 1.14, 0], 0.038, 0.038, CD, 0.003), ...both((s) => [cone([0.24 * s, 1.14, 0], [0.56 * s, 1.13, 0], 0.1, 0.075, ES, 0.03), ring([0.55 * s, 1.13, 0], 0.001, 0.08, CO, 0.004), ...R(7, (a) => cone([0.56 * s, 1.13 + sin(a) * 0.04, cos(a) * 0.04], [(0.7 + r() * 0.07) * s, 1.11 + sin(a) * 0.1, cos(a) * 0.1], 0.02, 0.005, r() < 0.4 ? PD : PA, 0.004))]) ] },
    // cabeça de saco, boca costurada, elmo amassado
    { at: [0, 1.28, 0], parent: 1, prims: [ell([0, 1.42, 0], [0.155, 0.17, 0.155], ES, 0.03), ring([0, 1.28, 0], 0.1, 0.022, CO, 0.006), ...both((s) => [box([0.058 * s, 1.44, 0.148], [0.026, 0.007, 0.012], DK, 0.002, [0, 0, 0.78]), box([0.058 * s, 1.44, 0.148], [0.026, 0.007, 0.012], DK, 0.002, [0, 0, -0.78])]), box([0, 1.355, 0.142], [0.065, 0.006, 0.012], CO, 0.002), ...[-0.045, -0.015, 0.015, 0.045].map((x) => box([x, 1.355, 0.146], [0.005, 0.018, 0.01], CO, 0.001)),
      ell([0, 1.555, -0.005], [0.17, 0.09, 0.17], FE, 0.004), ring([0, 1.485, -0.005], 0.17, 0.018, AD, 0.004), cone([0, 1.6, -0.005], [0, 1.68, -0.005], 0.022, 0.006, AD, 0.004), box([0, 1.45, 0.166], [0.014, 0.05, 0.01], AD, 0.002), ...R(8, (a) => cone([sin(a) * 0.12, 1.33, cos(a) * 0.12], [sin(a) * 0.2, 1.24, cos(a) * 0.2], 0.018, 0.004, PA, 0.004)), ED ? ell([0.09, 1.55, 0.12], [0.03, 0.03, 0.02], ED, 0.004) : []].flat() },
  ];
  let bate = 0, antes = "";
  return base({ bones: b, top: 1.7, scale: 1.12, voxel: 0.0145, k: 0.01, anim: ({ t, st, s: seg, B, root }) => {
    if (st === "hit" && antes !== "hit") bate = t;
    antes = st;
    // leva a pancada, balança na estaca e assenta
    const q = Math.max(0, t - bate), w = bate ? Math.exp(-q * 3.2) * sin(q * 15) : 0, dead = st === "dead" ? tombo(seg) : 0;
    root.rotation.set(-1.4 * dead, 0, 0), E(B[1], -0.26 * w, 0.16 * w, 0.1 * Math.exp(-q * 3) * sin(q * 11)), E(B[2], -0.36 * Math.exp(-q * 2.6) * sin(q * 13 - 0.7) * (bate ? 1 : 0), 0.05 * sin(t * 0.7), 0);
  } });
}

export const SERRARIA_BICHOS: Record<string, () => Def> = { "boneco-treino": boneco, "cupim-soldado": cupim, "serragem-viva": serragem, "lamina-solta": lamina, "caixao-raiz": caixao, barroso };

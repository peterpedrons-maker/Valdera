import { calo, forma, soma } from "../forma";
import { box, carve, cone, ell, paint, ring, type Prim } from "../sculpt";
import { sm } from "./gestos4";
import { E, PI, abs, both, cos, dado, entre, max, min, mistura, sin, type Bone, type Def, type V3 } from "./base";
import { mais } from "./chefes-feras";
import { thing } from "./coisas";
import { P, dedos, pp } from "./forte";
import { anatPatas, andaPatas, type Pata } from "./gestosPatas";
import { biped } from "./gigantes";
import { tubo } from "./goblins";
import { base } from "./insetos";

// Os nove corpos da Pedreira de Salgema (sim/data/pedreira.ts). Tudo aqui foi esculpido: por gente, ou por quem gente esculpiu.
// Sal cortado tem quina e risco de cinzel; quanto mais longe do original, mais torto. A vela é o que sobrou de quem desceu.
const SA = "#d6cace", SAL = "#fbf5f0", SAD = "#968a94", MEL = "#ffc860", CERA = "#f0dcac", LA = "#b08430", LAL = "#f0cc6a", LAD = "#6a4a1c", VS = "#5fb0a6", VSL = "#c8f2ea", VSD = "#1e4a48", MA = "#6c5a48", MAL = "#a08a70", FE = "#5a5e6a", FEL = "#a8aebc", AZ = "#3a6a88";
// marca de cinzel: degrau comprido e raso, meio torto, que não dá a volta inteira
const faixa = (k: number, s: number) => (t: number, a: number) => (sin(a * 1.5 + s + Math.floor(t * k * 1.6) * 2.1) > -0.35 ? sin(t * k * 7 + a * 1.1 + s) : 0);
const corte = (k: number, s: number) => ({ rel: (t: number, a: number) => 0.004 * faixa(k, s)(t, a), folga: 0.008, cor: (t: number, a: number) => { const q = faixa(k, s)(t, a); return q > 0.9 ? SAL : q < -0.88 ? mistura(SA, SAD, 0.6) : undefined; } });
const risca = (p: V3[], w = 0.009, c = SAD): Prim[] => p.slice(1).map((q, i) => paint(cone(p[i], q, w, w * 0.7, c, 0)));
const vela = (p: V3, h = 0.12, r = 0.03): Prim[] => [cone(p, [p[0], p[1] + h, p[2]], r, r * 0.9, CERA, 0.004), cone([p[0], p[1] + h, p[2]], [p[0], p[1] + h + r * 3.4, p[2]], r * 0.62, 0.003, MEL, 0.002), paint(ell([p[0], p[1] + h + r * 1.1, p[2]], [r * 0.4, r * 0.7, r * 0.4], "#fff6d0"))];
const gomo = (a: V3, b: V3, r: number, c = SA): Prim[] => [cone(a, entre(a, b, 0.72), r * 0.8, r, c, 0.006, { fac: 5 } as Partial<Prim>), cone(entre(a, b, 0.7), b, r, 0.004, SAL, 0.004, { fac: 5 } as Partial<Prim>)];
const roar = { dur: 1.3, b: { 1: [[0.2, 0, 0], [-0.25, 0, 0]], 2: [[0.3, 0, 0], [-0.4, 0, 0]], 3: [[-0.5, 0, 0.5], [-1.0, 0, 1.4]], 5: [[-0.5, 0, -0.5], [-1.0, 0, -1.4]], 4: [[-0.6, 0, 0], [-0.3, 0, 0]], 6: [[-0.6, 0, 0], [-0.3, 0, 0]] }, up: [-0.05, 0.16, 0.05] } as NonNullable<Def["acts"]>[string];
const parede: Partial<Prim> = { fac: 4 } as Partial<Prim>;

// ================================================================= Cópia de Mineiro: feito olhando quem foi feito olhando ele
const mineiro = (): Def => { const k = corte(5, 1); return biped({
  c: SA, d: SAD, l: SAL, rock: true, T: [0.2, 0.52, 0.15], leg: 0.56, lr: 0.075, arm: [0.72, 0.068, 0.058], hand: 0.09, neck: 0.03, hs: 1.12, voxel: 0.0172, fino: { 2: 0.66 }, scale: 1.24, top: 1.5, glow: "#120c04", mode: "bate",
  jeito: { modo: "vara", peso: 1.05, arma: true, manias: ["estala", "espia"] },
  head: () => [
    P([[0, -0.13, 0.01, 0.06, 0.06, 0.06], [0, -0.07, 0.014, 0.1, 0.095, 0.09], [0, 0.02, 0.012, 0.122, 0.115, 0.115], [0, 0.1, 0.0, 0.118, 0.108, 0.118], [0, 0.15, -0.01, 0.09, 0.085, 0.1]], SA, 0.01, k),
    // um olho no lugar, o outro um dedo mais embaixo, e a boca que virou risco. Copiaram o jeito, não a cara
    ...[[0.052, 0.03, 0.026], [-0.05, 0.004, 0.022]].flatMap(([x, y, r]) => [carve(ell([x, y, 0.118], [r * 1.2, r, 0.03], SAD), 0.004), paint(ell([x, y, 0.1], [r * 1.4, r * 1.2, 0.03], "#3c2c28")), paint(ell([x, y - 0.002, 0.098], [r * 0.6, r * 0.56, 0.026], MEL))]), P([[0.004, 0.03, 0.118, 0.014, 0.014, 0.014], [0.012, -0.03, 0.134, 0.02, 0.017, 0.016]], SA, 0.008), ...risca([[-0.05, -0.066, 0.108], [0.0, -0.058, 0.124], [0.062, -0.078, 0.104]], 0.008, "#5a4c50"),
    // capacete de couro que era do original, com a vela na testa
    P([[0, 0.085, -0.002, 0.136, 0.132, 0.136], [0, 0.12, -0.004, 0.128, 0.12, 0.128], [0, 0.18, -0.012, 0.094, 0.086, 0.096], [0, 0.215, -0.02, 0.03, 0.03, 0.034]], MA, 0.006, { cor: (t) => (t < 0.14 ? MAL : undefined) }), ell([0, 0.088, 0.13], [0.09, 0.012, 0.045], MA, 0.006), ...vela([0, 0.13, 0.128], 0.075, 0.021), ell([0.012, 0.115, 0.138], [0.03, 0.02, 0.018], CERA, 0.008),
  ],
  body: (g) => [
    P([[0, g.hip - 0.04, 0, 0.15, 0.115, 0.12], [0, g.hip + 0.12, 0, 0.165, 0.125, 0.125], [0, g.hip + 0.3, 0.004, 0.205, 0.15, 0.14], [0, g.sh - 0.02, 0, 0.215, 0.14, 0.135], [0, g.sh + 0.07, 0, 0.12, 0.09, 0.09], [0, g.sh + 0.12, 0, 0.075, 0.07, 0.07]], SA, 0.014, k),
    // colete esculpido, com os botões do lado errado; e uma lasca que falta
    ...[0, 1, 2].map((i) => ell([-0.05, g.hip + 0.1 + i * 0.11, 0.14 + i * 0.006], [0.016, 0.016, 0.012], SAD, 0.002)), ...risca([[-0.02, g.hip, 0.13], [-0.015, g.sh - 0.02, 0.145]], 0.008), carve(box([0.2, g.hip + 0.34, 0.1], [0.07, 0.07, 0.07], SAD, 0.01, [0.4, 0.5, 0.2]), 0.006), ring([0, g.hip + 0.03, 0], 0.15, 0.022, MA, 0.004, { sz: 0.82 } as Partial<Prim>), ell([0, g.hip + 0.03, 0.128], [0.03, 0.026, 0.012], LA, 0.002),
  ],
  manga: (s, a, e) => [P([[...a, 0.078, 0.078, 0.078], [...entre(a, e, 0.5), 0.066, 0.066, 0.066], [...e, 0.062, 0.062, 0.062]], SA, 0.01, corte(3, s))],
  arms: (s, _a, e, h) => [P([[...e, 0.062, 0.062, 0.062], [...entre(e, h, 0.5), 0.062, 0.062, 0.062], [...h, 0.052, 0.052, 0.052]], SA, 0.01, corte(3, s + 2)), ring(entre(e, h, 0.3), 0.066, 0.014, SAL, 0.003)],
  legs: (_s, q, f) => [P([[q[0], q[1] + 0.26, q[2], 0.088, 0.088, 0.088], [q[0], q[1], q[2], 0.07, 0.07, 0.074], [f[0], 0.12, f[2], 0.066, 0.07, 0.07]], SA, 0.012, corte(4, 7)), box([f[0], 0.055, f[2] + 0.04], [0.075, 0.055, 0.12], SAD, 0.016)],
  R: (h) => [cone([h[0], h[1], h[2] - 0.34], [h[0], h[1], h[2] + 0.62], 0.022, 0.024, MA, 0.003), ...tubo([[h[0], h[1] - 0.3, h[2] + 0.42], [h[0], h[1] - 0.13, h[2] + 0.56], [h[0], h[1] + 0.13, h[2] + 0.56], [h[0], h[1] + 0.3, h[2] + 0.42]], 10, (t) => 0.034 * (1 - 0.8 * abs(t - 0.5) * 2) + 0.005, FE, 0.004), ell([h[0], h[1], h[2] + 0.57], [0.034, 0.05, 0.034], FEL, 0.004)],
}); };

// ================================================================= Saudade de Sal: a mulher de xale. O nome dela ainda está na base
const saudade = (): Def => { const xale = (t: number, a: number) => 0.012 * sin(a * 7 + t * 3) * (0.3 + t); return mais(biped({
  c: SA, d: SAD, l: SAL, rock: true, T: [0.17, 0.6, 0.13], leg: 0.6, lr: 0.05, arm: [0.76, 0.052, 0.042], hand: 0.078, neck: 0.05, hs: 1.12, voxel: 0.0172, fino: { 2: 0.6, 4: 0.75, 6: 0.75 }, scale: 1.3, top: 1.6, glow: "#140d04", mode: "bate",
  jeito: { modo: "bate", peso: 0.9, escudo: true, manias: ["espia"] },
  head: () => [
    P([[0, -0.15, 0.02, 0.045, 0.045, 0.045], [0, -0.09, 0.03, 0.068, 0.07, 0.062], [0, -0.01, 0.026, 0.094, 0.092, 0.088], [0, 0.07, 0.01, 0.1, 0.092, 0.1], [0, 0.14, -0.01, 0.07, 0.066, 0.08]], SAL, 0.01, { rel: calo(0.5, 0.9, 0.1, 0.24, 0.008), folga: 0.01 }),
    // olho fechado, de quem espera; a lágrima é salmoura, e foi cavando
    ...both((s) => [...risca([[0.018 * s, 0.012, 0.116], [0.044 * s, 0.0, 0.114], [0.072 * s, 0.014, 0.096]], 0.0075, "#5a4c50"), P([[0.014 * s, 0.05, 0.114, 0.008, 0.008, 0.008], [0.046 * s, 0.066, 0.108, 0.012, 0.009, 0.009], [0.082 * s, 0.052, 0.084, 0.006, 0.006, 0.006]], SA, 0.004), paint(cone([0.046 * s, -0.006, 0.114], [0.052 * s, -0.1, 0.09], 0.008, 0.005, VS, 0))]), P([[0, 0.02, 0.116, 0.009, 0.01, 0.01], [0, -0.03, 0.132, 0.013, 0.012, 0.012]], SAL, 0.006), ...risca([[-0.026, -0.07, 0.106], [0, -0.074, 0.114], [0.026, -0.07, 0.106]], 0.009, "#b8929a"),
    // xale por cima da cabeça, com franja de cristal
    P([[0, -0.16, -0.06, 0.13, 0.08, 0.1], [0, -0.04, -0.045, 0.142, 0.07, 0.125], [0, 0.08, -0.03, 0.142, 0.1, 0.13], [0, 0.17, -0.035, 0.1, 0.09, 0.106], [0, 0.205, -0.05, 0.04, 0.04, 0.05]], SA, 0.012, { rel: xale, folga: 0.012, cor: (t, a) => (t < 0.05 ? SAL : sin(a * 7 + t * 3) < -0.8 ? SAD : undefined) }),
  ],
  body: (g) => [
    P([[0, g.hip - 0.02, 0, 0.14, 0.12, 0.12], [0, g.hip + 0.16, 0, 0.115, 0.095, 0.095], [0, g.hip + 0.36, 0.01, 0.15, 0.13, 0.11], [0, g.sh - 0.02, 0.0, 0.17, 0.11, 0.11], [0, g.sh + 0.08, 0, 0.08, 0.07, 0.07], [0, g.sh + 0.16, 0.02, 0.045, 0.045, 0.045]], SA, 0.014, { cor: (t) => (t > 0.4 && t < 0.46 ? SAL : undefined) }),
    P([[0, g.hip + 0.24, 0.0, 0.225, 0.2, 0.17], [0, g.hip + 0.36, 0.0, 0.226, 0.176, 0.166], [0, g.sh + 0.0, -0.01, 0.2, 0.13, 0.14], [0, g.sh + 0.1, -0.02, 0.1, 0.08, 0.09]], SA, 0.014, { rel: xale, folga: 0.014, cor: (t, a) => (t < 0.08 ? SAL : sin(a * 7 + t * 3) < -0.8 ? SAD : undefined) }), ...Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * 2 * PI; return cone([sin(a) * 0.22, g.hip + 0.24, cos(a) * 0.18], [sin(a) * 0.235, g.hip + 0.16, cos(a) * 0.195], 0.013, 0.003, SAL, 0.003, parede); }),
  ],
  manga: (_s, a, e) => [P([[...a, 0.058, 0.058, 0.058], [...e, 0.05, 0.05, 0.05]], SA, 0.01)],
  arms: (s, _a, e, h) => [P([[...e, 0.05, 0.05, 0.05], [...entre(e, h, 0.8), 0.06, 0.06, 0.06], [...h, 0.034, 0.034, 0.034]], SA, 0.01, { cor: (t) => (t > 0.62 && t < 0.74 ? SAL : undefined) }), ...(s < 0 ? dedos(s, h, 0.07, SAL, SAD, 1.2) : [])],
  // o lampião que ela acende toda noite
  L: (h) => { const q = (x: number, d: number, z = 0): V3 => [h[0] + x, h[1] - 0.07 + z, h[2] - d]; return [ring(q(0, 0.01), 0.04, 0.008, LA, 0.002), cone(q(0, 0.09), q(0, 0.06), 0.075, 0.03, LA, 0.002), ell(q(0, 0.18), [0.062, 0.062, 0.085], MEL, 0.002), paint(ell(q(0, 0.18, -0.03), [0.034, 0.04, 0.05], "#fff6d0")), cone(q(0, 0.28), q(0, 0.255), 0.078, 0.072, LA, 0.002), ...[0, 1, 2, 3].map((i) => cone(q(cos(i * 1.57 + 0.8) * 0.066, 0.265, sin(i * 1.57 + 0.8) * 0.066), q(cos(i * 1.57 + 0.8) * 0.06, 0.09, sin(i * 1.57 + 0.8) * 0.06), 0.007, 0.007, LAL, 0.001))]; },
}), { extra: ({ B, st, t }) => { if (st !== "dead") { for (const i of [7, 8, 9, 10]) E(B[i], 0, 0, 0); B[0].rotation.z += 0.02 * sin(t * 1.3); } } }); };
// a saia dela: bloco inteiro, com o pedaço da base ainda grudado
const saudadeSal = (): Def => { const b = saudade(); b.bones[0].prims = [P([[0, 0.05, 0, 0.26, 0.24, 0.24], [0, 0.16, 0, 0.255, 0.232, 0.232], [0, 0.4, 0, 0.19, 0.172, 0.172], [0, 0.62, 0, 0.142, 0.122, 0.122]], SA, 0.02, { rel: (t, a) => 0.014 * sin(a * 8 + t) * (1 - t * 0.7), folga: 0.02, cor: (t, a) => (t < 0.1 ? SAL : sin(a * 8 + t) < -0.78 ? SAD : undefined) }), box([0, 0.05, 0], [0.27, 0.05, 0.25], SAD, 0.02), paint(box([0, 0.055, 0.25], [0.11, 0.022, 0.03], "#5a4c50"))]; for (const i of [7, 8, 9, 10]) b.bones[i].prims = [ell(b.bones[i].at, [0.02, 0.02, 0.02], SA, 0.01)]; return b; };

// ================================================================= Arandela e O Lustre: braço de latão que virou perna, vela em cada joelho
interface Braco { n: number; y: number; rx: number; reach: number; knee: number; r: number; span: number; c: string; l: string; vela: number }
function bracos(bones: Bone[], o: Braco): Pata[] {
  const l: Pata[] = [], N = o.n / 2;
  for (const s of [1, -1]) for (let i = 0; i < N; i++) {
    const a = o.span - (i / (N - 1)) * o.span * 2, d: V3 = [cos(a) * s, 0, sin(a)], q = (R: number, y: number): V3 => [d[0] * R, y, d[2] * R], hip = q(o.rx, o.y), kn = q(o.rx + o.reach * 0.5, o.knee), ft = q(o.rx + o.reach, 0.02), p = bones.length;
    l.push({ u: p, l: p + 1, hip, kn, ft, d, s, j: i });
    const m = q(o.rx + o.reach * 0.22, o.y - 0.1 * o.reach), pr = q(o.rx + o.reach * 0.5, o.knee + o.r * 1.5);
    bones.push({ at: hip, parent: 0, prims: [...tubo([hip, m, q(o.rx + o.reach * 0.42, (o.y + o.knee) / 2 - 0.04), kn], 10, () => o.r * 0.7, o.c, 0.006), ell(hip, [o.r * 1.4, o.r * 1.4, o.r * 1.4], o.l, 0.006), ell(q(o.rx + o.reach * 0.27, o.y - 0.07 * o.reach), [o.r * 1.15, o.r * 1.15, o.r * 1.15], o.l, 0.004)] },
      { at: kn, parent: p, prims: [ell(kn, [o.r * 1.2, o.r * 1.1, o.r * 1.2], o.l, 0.004), cone([pr[0], pr[1] - o.r, pr[2]], pr, o.r * 0.9, o.r * 2.3, o.c, 0.003), ...vela(pr, o.vela, o.r * 1.15), ...tubo([kn, q(o.rx + o.reach * 0.74, o.knee * 0.72), q(o.rx + o.reach * 0.94, o.knee * 0.3), ft], 9, (t) => o.r * (0.72 - 0.5 * t), o.c, 0.005), ...gomo(q(o.rx + o.reach * 0.68, o.knee * 0.7), q(o.rx + o.reach * 0.7, o.knee * 0.7 - 0.12 * o.reach * 1.6), o.r * 0.75)] });
  }
  return l;
}
const arandela = (): Def => {
  const bones: Bone[] = [{ at: [0, 0.4, 0], parent: -1, prims: [
    P([[0, 0.24, 0, 0.02, 0.02, 0.02], [0, 0.29, 0, 0.07, 0.07, 0.07], [0, 0.35, 0, 0.13, 0.13, 0.13], [0, 0.4, 0, 0.1, 0.1, 0.1], [0, 0.44, 0, 0.17, 0.17, 0.17], [0, 0.48, 0, 0.15, 0.15, 0.15]], LA, 0.006, { cor: (t) => (t > 0.86 || (t > 0.42 && t < 0.5) ? LAL : undefined) }), ...vela([0, 0.47, 0], 0.2, 0.058), ...Array.from({ length: 7 }, (_, i) => { const a = i * 0.9; return cone([sin(a) * 0.06, 0.49, cos(a) * 0.06], [sin(a) * 0.09, 0.4 - 0.03 * (i % 3), cos(a) * 0.09], 0.02, 0.008, CERA, 0.006); }),
    // o rosto está na cera: dois buracos e um bico
    ...both((s) => [paint(ell([0.026 * s, 0.6, 0.05], [0.016, 0.02, 0.03], "#4a2c14")), paint(ell([0.026 * s, 0.603, 0.06], [0.007, 0.009, 0.02], "#fff6d0"))]), paint(ell([0, 0.555, 0.055], [0.015, 0.012, 0.03], "#4a2c14")),
    ...Array.from({ length: 6 }, (_, i) => { const a = i * 1.047 + 0.5; return gomo([sin(a) * 0.12, 0.35, cos(a) * 0.12], [sin(a) * 0.13, 0.23, cos(a) * 0.13], 0.02); }).flat(),
  ] }], patas = bracos(bones, { n: 6, y: 0.42, rx: 0.12, reach: 0.42, knee: 0.52, r: 0.024, span: 0.95, c: LA, l: LAL, vela: 0.06 });
  return base({ bones, scale: 1.05, voxel: 0.0118, blend: 0.02, top: 0.85, stride: 0.6, glow: "#1a0e02", anat: anatPatas(patas), anim: (p) => { andaPatas(p, patas, { stride: 0.6, peso: 0.7, costas: 0.34, ergue: 1, pulo: 0.6 }); } });
};
const lustre = (): Def => {
  const r = dado(17), bones: Bone[] = [{ at: [0, 1.02, 0], parent: -1, prims: [
    // haste torneada, três coroas de cristal, uma menor que a outra, e o gancho que arrebentou
    P([[0, 0.5, 0, 0.03, 0.03, 0.03], [0, 0.6, 0, 0.13, 0.13, 0.13], [0, 0.72, 0, 0.2, 0.2, 0.2], [0, 0.8, 0, 0.12, 0.12, 0.12], [0, 0.95, 0, 0.17, 0.17, 0.17], [0, 1.06, 0, 0.3, 0.3, 0.3], [0, 1.12, 0, 0.26, 0.26, 0.26], [0, 1.24, 0, 0.1, 0.1, 0.1], [0, 1.4, 0, 0.13, 0.13, 0.13], [0, 1.5, 0, 0.07, 0.07, 0.07], [0, 1.66, 0, 0.05, 0.05, 0.05]], LA, 0.008, { cor: (t) => (sin(t * 46) > 0.72 ? LAL : sin(t * 46) < -0.86 ? LAD : undefined) }), ring([0, 1.72, 0], 0.09, 0.024, FE, 0.003, { rot: [PI / 2, 0, 0] } as Partial<Prim>), ...[0, 1, 2].map((i) => ring([0.06 * (i + 1), 1.76 - i * 0.09, -0.06 * i], 0.055, 0.016, FE, 0.002, { rot: [i % 2 ? PI / 2 : 0, 0, 0.6] } as Partial<Prim>)),
    ...[[0.42, 1.08, 18, 0.2], [0.28, 1.36, 13, 0.17], [0.26, 0.74, 12, 0.24]].flatMap(([R, y, n, h]) => [ring([0, y, 0], R, 0.026, LA, 0.003), ...Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return gomo([sin(a) * R, y - 0.02, cos(a) * R], [sin(a) * R * 1.02, y - h * (0.8 + r() * 0.4), cos(a) * R * 1.02], 0.032); }).flat()]),
    // fio de contas ligando as coroas
    ...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 2 * PI; return [0.2, 0.4, 0.6, 0.8].map((t) => ell([sin(a) * (0.28 + 0.14 * t + 0.03 * sin(t * PI)), 1.36 - 0.28 * t - 0.08 * sin(t * PI), cos(a) * (0.28 + 0.14 * t + 0.03 * sin(t * PI))], [0.017, 0.017, 0.017], SAL, 0.001)); }).flat(),
    ...Array.from({ length: 6 }, (_, i) => { const a = i * 1.047 + 0.3; return vela([sin(a) * 0.28, 1.38, cos(a) * 0.28], 0.13, 0.034); }).flat(),
    // a cara: a cera escorreu na coroa do meio e parou com jeito de cara
    P([[0, 1.0, 0.39, 0.13, 0.09, 0.05], [0, 1.1, 0.4, 0.17, 0.12, 0.06], [0, 1.2, 0.37, 0.13, 0.08, 0.05]], CERA, 0.02, { rel: (t, a) => 0.008 * sin(a * 6 + t * 5), folga: 0.012 }), ...both((s) => [carve(ell([0.06 * s, 1.125, 0.47], [0.034, 0.028, 0.04], CERA), 0.008), paint(ell([0.06 * s, 1.125, 0.44], [0.044, 0.036, 0.04], "#4a2c14")), paint(ell([0.06 * s, 1.12, 0.436], [0.018, 0.018, 0.03], MEL))]), paint(ell([0, 1.03, 0.445], [0.05, 0.016, 0.04], "#4a2c14")), ...[-0.07, -0.02, 0.05, 0.09].map((x, i) => cone([x, 1.0, 0.43], [x * 1.05, 0.9 - (i % 2) * 0.05, 0.42], 0.022, 0.008, CERA, 0.008)),
  ] }], patas = bracos(bones, { n: 8, y: 1.06, rx: 0.32, reach: 1.0, knee: 1.22, r: 0.046, span: 1.05, c: LA, l: LAL, vela: 0.13 });
  return mais(base({ bones, scale: 1.55, voxel: 0.0235, blend: 0.02, top: 1.9, stride: 1.2, glow: "#1c1004", fino: { 0: 0.8 }, anat: anatPatas(patas), anim: (p) => { const q = andaPatas(p, patas, { stride: 1.2, peso: 1.5, costas: 0.8, ergue: 1, pulo: 0.7 }); void q; } }), { acts: {
    brado: { dur: 1.3, tip: [0.1, -0.2, 0.04], up: [-0.14, 0.24, 0.05], wob: 0.02 },
    bracada: { dur: 0.6, tip: [-0.22, 0.24, 0.05], fwd: [-0.2, 0.45, 0.1], up: [0.12, -0.1, 0] },
    gira: { dur: 0.95, spin: [0, 1, 1], up: [-0.12, 0.2, 0] },
    despenca: { dur: 0.85, up: [1.1, -0.34, 0], sq: [0.1, -0.16, 0] },
    raios: { dur: 1.0, up: [-0.1, 0.3, 0.06], tip: [0.12, -0.12, 0], wob: 0.03 },
    chove: { dur: 0.95, tip: [-0.24, 0.3, 0], up: [0.12, -0.06, 0], wob: 0.05 },
    apaga: { dur: 1.2, spin: [0, 2, 2], up: [-0.2, 0.36, 0.05] } } });
};

// ================================================================= Rascunho: o bloco que ia ser alguém
const rascunho = (): Def => { const quina = (l: number[][], s: number, n = 3.4): Prim => P(l.map((q) => [...q.slice(0, 6), n]), SA, 0.014, corte(4, s)); return biped({
  c: SA, d: SAD, l: SAL, rock: true, T: [0.36, 0.72, 0.28], leg: 0.46, lr: 0.13, arm: [0.96, 0.13, 0.12], hand: 0.17, neck: 0.04, hs: 1.05, voxel: 0.0215, fino: { 2: 0.66 }, scale: 1.42, top: 1.62, glow: "#0e0a08", mode: "punho",
  jeito: { modo: "punho", peso: 1.7, manias: ["estala", "ombro"] },
  head: () => [
    // meio rosto pronto e bonito; a outra metade é pedra com o risco de onde ia ser
    quina([[0, -0.16, 0.0, 0.12, 0.12, 0.12], [0, -0.04, 0.0, 0.16, 0.15, 0.15], [0, 0.1, 0.0, 0.165, 0.15, 0.155], [0, 0.18, -0.01, 0.13, 0.12, 0.13]], 1), P([[0.05, -0.12, 0.1, 0.06, 0.06, 0.05], [0.055, -0.03, 0.11, 0.09, 0.08, 0.07], [0.05, 0.07, 0.1, 0.092, 0.08, 0.07], [0.045, 0.13, 0.07, 0.07, 0.06, 0.06]], SAL, 0.012),
    carve(ell([0.07, 0.035, 0.185], [0.034, 0.02, 0.03], SAD), 0.005), paint(ell([0.07, 0.035, 0.162], [0.042, 0.028, 0.03], "#3c2c28")), paint(ell([0.07, 0.033, 0.16], [0.018, 0.017, 0.024], MEL)), P([[0.03, 0.062, 0.182, 0.01, 0.01, 0.01], [0.075, 0.076, 0.178, 0.018, 0.012, 0.012], [0.12, 0.056, 0.148, 0.009, 0.009, 0.009]], SAL, 0.005), P([[0.012, 0.03, 0.18, 0.013, 0.013, 0.013], [0.014, -0.028, 0.2, 0.02, 0.017, 0.016]], SAL, 0.008), ...risca([[0.0, -0.075, 0.178], [0.045, -0.072, 0.176], [0.085, -0.082, 0.155]], 0.009, "#8a6a70"),
    ...risca([[-0.11, 0.05, 0.14], [-0.075, 0.066, 0.155], [-0.04, 0.05, 0.158], [-0.075, 0.03, 0.156], [-0.11, 0.05, 0.14]], 0.007), ...risca([[-0.09, -0.075, 0.146], [-0.02, -0.075, 0.156]], 0.007), ...risca([[0, -0.15, 0.13], [0, 0.17, 0.15]], 0.006),
  ],
  body: (g) => [
    quina([[0, g.hip - 0.08, 0, 0.24, 0.2, 0.2], [0, g.hip + 0.14, 0, 0.3, 0.24, 0.24], [0, g.hip + 0.44, 0, 0.4, 0.3, 0.3], [0, g.sh + 0.02, -0.01, 0.42, 0.28, 0.28], [0, g.sh + 0.12, -0.01, 0.24, 0.18, 0.18]], 4, 4.2),
    // um lado do peito já tem forma; do outro o esquadro ficou riscado, com a medida
    P([[0.08, g.hip + 0.24, 0.24, 0.12, 0.1, 0.06], [0.14, g.hip + 0.42, 0.27, 0.17, 0.12, 0.08], [0.16, g.sh - 0.02, 0.22, 0.14, 0.1, 0.07]], SAL, 0.02), ...risca([[-0.3, g.hip + 0.2, 0.3], [-0.04, g.hip + 0.2, 0.31], [-0.04, g.sh - 0.04, 0.3], [-0.34, g.sh - 0.04, 0.28], [-0.3, g.hip + 0.2, 0.3]], 0.008), ...[0, 1, 2, 3].flatMap((i) => risca([[-0.06, g.hip + 0.26 + i * 0.09, 0.31], [-0.11, g.hip + 0.26 + i * 0.09, 0.31]], 0.006)),
    // o cinzel ficou cravado no ombro
    cone([-0.3, g.sh + 0.06, 0.08], [-0.4, g.sh + 0.3, 0.16], 0.018, 0.026, FE, 0.003), cone([-0.4, g.sh + 0.3, 0.16], [-0.44, g.sh + 0.4, 0.2], 0.034, 0.036, MA, 0.003),
  ],
  manga: (s, a, e) => [quina([[...a, 0.15, 0.15, 0.15], [...entre(a, e, 0.5), 0.125, 0.125, 0.125], [...e, 0.12, 0.12, 0.12]], s + 5)],
  arms: (s, _a, e, h) => (s > 0 ? [P([[...e, 0.11, 0.11, 0.11], [...entre(e, h, 0.4), 0.105, 0.105, 0.105], [...h, 0.07, 0.07, 0.07]], SAL, 0.012), ...dedos(s, h, 0.16, SAL, SA, 1.0)] : [quina([[...e, 0.125, 0.125, 0.125], [...entre(e, h, 0.5), 0.16, 0.16, 0.16], [h[0], h[1] - 0.1, h[2] + 0.02, 0.2, 0.2, 0.2], [h[0], h[1] - 0.2, h[2] + 0.02, 0.17, 0.17, 0.17]], 9, 4.4)]),
  legs: (_s, q, f) => [quina([[q[0], q[1] + 0.22, q[2], 0.14, 0.14, 0.14], [q[0], q[1], q[2], 0.13, 0.13, 0.13], [f[0], 0.1, f[2], 0.15, 0.15, 0.16]], 12, 4.4), box([f[0], 0.06, f[2] + 0.03], [0.17, 0.06, 0.19], SAD, 0.02)],
}); };

// ================================================================= Salmoura Viva: a água que furou o teto e aprendeu a guardar coisa
const salmoura = (): Def => {
  const onda = (t: number, a: number) => sin(a * 5 + t * 7), r = dado(33), br = (s: number): Bone[] => { const a: V3 = [0.24 * s, 0.42, 0.1], e: V3 = [0.46 * s, 0.34, 0.24], h: V3 = [0.5 * s, 0.14, 0.46]; return [{ at: a, parent: 0, prims: [P([[...a, 0.1, 0.1, 0.1], [...entre(a, e, 0.6), 0.076, 0.076, 0.076], [...e, 0.08, 0.08, 0.08]], VS, 0.03)] }, { at: e, parent: s > 0 ? 1 : 3, prims: [P([[...e, 0.08, 0.08, 0.08], [...entre(e, h, 0.6), 0.085, 0.08, 0.085], [...h, 0.11, 0.09, 0.11]], VS, 0.03, { cor: (t) => (t > 0.86 ? VSL : undefined) }), ...[-1, 0, 1].map((i) => cone([h[0] + i * 0.05, h[1], h[2] + 0.06], [h[0] + i * 0.075, h[1] - 0.06, h[2] + 0.15], 0.032, 0.008, VSL, 0.012))] }]; };
  return thing([
    P([[0, 0.02, 0, 0.5, 0.46, 0.46], [0, 0.1, 0, 0.47, 0.43, 0.43], [0, 0.3, 0, 0.36, 0.34, 0.34], [0, 0.5, 0.02, 0.31, 0.28, 0.29], [0, 0.66, 0.02, 0.2, 0.18, 0.19], [0, 0.74, 0, 0.07, 0.07, 0.07]], VS, 0.04, { rel: (t, a) => 0.016 * onda(t, a) * (1.2 - t), folga: 0.02, cor: (t, a) => (t < 0.09 ? VSL : onda(t, a) > 0.78 ? VSL : onda(t, a) < -0.84 ? mistura(VS, VSD, 0.5) : undefined) }),
    ...both((s) => [paint(ell([0.1 * s, 0.52, 0.29], [0.062, 0.05, 0.07], VSD)), ell([0.1 * s, 0.515, 0.265], [0.034, 0.028, 0.024], "#fff4d8", 0.002), paint(ell([0.098 * s, 0.512, 0.288], [0.014, 0.02, 0.02], VSD))]), carve(P([[-0.13, 0.39, 0.33, 0.02, 0.018, 0.03], [0, 0.35, 0.37, 0.05, 0.034, 0.04], [0.13, 0.39, 0.33, 0.02, 0.018, 0.03]], VSD) as unknown as Prim, 0.012), pp([[-0.14, 0.39, 0.29, 0.03, 0.026, 0.03], [0, 0.35, 0.33, 0.07, 0.048, 0.03], [0.14, 0.39, 0.29, 0.03, 0.026, 0.03]], VSD), ...[-0.07, 0, 0.07].map((x, i) => cone([x, 0.385, 0.345], [x, 0.345 - 0.01 * (i % 2), 0.355], 0.014, 0.003, SAL, 0.002)),
    // o que ela guardou: cristais crescendo nas costas, a plaquinha de alguém, uma ferradura, uma colher
    ...Array.from({ length: 9 }, () => { const a = 1.9 + r() * 2.5, y = 0.3 + r() * 0.32, R = 0.3 - (y - 0.3) * 0.4, p: V3 = [sin(a) * R, y, cos(a) * R]; return gomo(p, [p[0] * 1.55, y + 0.16 + r() * 0.12, p[2] * 1.55], 0.045 + r() * 0.03); }).flat(),
    cone([0.24, 0.24, 0.25], [0.25, 0.24, 0.27], 0.05, 0.05, LAL, 0.002, { fac: 14, reto: true } as Partial<Prim>), ...tubo([[-0.28, 0.2, 0.24], [-0.33, 0.27, 0.2], [-0.3, 0.33, 0.2], [-0.23, 0.31, 0.25]], 7, () => 0.014, FE, 0.002),
    ...Array.from({ length: 8 }, (_, i) => { const a = i * 2.4, d = 0.52 + r() * 0.12; return ell([sin(a) * d, 0.03, cos(a) * d], [0.05, 0.02, 0.045], VSL, 0.01); }),
  ], "flutua", { cy: 0.3, top: 0.85, mole: true, scale: 1.36, voxel: 0.0175, alpha: 0.94, glow: "#04221e", more: [...br(1), ...br(-1)], extra: ({ t, B, st, s: seg, root, run }, w, h) => {
    // rasteja: a barra não sai do chão. Morta, espalha e deixa os cristais em pé
    if (st !== "dead") root.position.y = min(root.position.y, 0) - 0.04 + 0.02 * sin(t * 2);
    if (st === "dead") { const q = seg ?? 0, a = sm(q / 0.75); root.position.set(0, -0.06 * a, 0), root.rotation.set(0, 0, 0), B[0].scale.set(1 + 0.6 * a, max(0.12, 1 - 0.86 * a), 1 + 0.6 * a); return; }
    const o = sin(t * 1.9); E(B[1], 0.2 * o - 1.0 * w + 0.8 * h, 0, 0.1 * o + 0.4 * w), E(B[2], 0.2 * sin(t * 1.9 - 0.8) - 0.5 * w + 0.6 * h, 0, 0), E(B[3], -0.2 * o - 1.0 * w + 0.8 * h, 0, -0.1 * o - 0.4 * w), E(B[4], -0.2 * sin(t * 1.9 - 0.8) - 0.5 * w + 0.6 * h, 0, 0); void run;
  } });
};

// ================================================================= O Cabrestante: puxou gente e sal duzentos anos. Agora puxa quem passar
const cabrestante = (): Def => {
  const r = dado(41), bones: Bone[] = [{ at: [0, 0.8, 0], parent: -1, prims: [
    // tambor de corda, com a mossa de cada volta; em cima, a cruz das varas
    cone([0, 0.34, 0], [0, 0.46, 0], 0.62, 0.58, MA, 0.01, { fac: 10, reto: true } as Partial<Prim>), P([[0, 0.44, 0, 0.4, 0.4, 0.4], [0, 0.56, 0, 0.46, 0.46, 0.46], [0, 0.8, 0, 0.43, 0.43, 0.43], [0, 1.04, 0, 0.46, 0.46, 0.46], [0, 1.16, 0, 0.4, 0.4, 0.4]], "#b89a68", 0.008, { rel: (t) => 0.02 * abs(sin(t * 28)), folga: 0.022, cor: (t, a) => (abs(sin(t * 28)) < 0.22 ? "#6e5632" : sin(a * 30 + t * 28) > 0.7 ? "#dcc48e" : undefined) }), cone([0, 1.16, 0], [0, 1.28, 0], 0.56, 0.6, MA, 0.01, { fac: 10, reto: true } as Partial<Prim>), ring([0, 1.22, 0], 0.59, 0.03, FE, 0.004), ring([0, 0.4, 0], 0.61, 0.03, FE, 0.004),
    P([[0, 1.26, 0, 0.24, 0.24, 0.24], [0, 1.5, 0, 0.22, 0.22, 0.22], [0, 1.62, 0, 0.27, 0.27, 0.27], [0, 1.74, 0, 0.2, 0.2, 0.2]], MA, 0.012, { rel: (_t, a) => 0.012 * sin(a * 8), folga: 0.014, cor: (t, a) => (t > 0.7 && t < 0.78 ? FE : sin(a * 8) > 0.7 ? MAL : undefined) }),
    // a cara é a fresta do tambor: a corda abriu, e lá dentro ficou a vela de alguém
    carve(P([[-0.2, 0.92, 0.44, 0.05, 0.04, 0.08], [0, 0.86, 0.47, 0.09, 0.06, 0.1], [0.2, 0.92, 0.44, 0.05, 0.04, 0.08]], "#6e5632") as unknown as Prim, 0.02), pp([[-0.22, 0.92, 0.38, 0.06, 0.05, 0.05], [0, 0.86, 0.4, 0.11, 0.075, 0.05], [0.22, 0.92, 0.38, 0.06, 0.05, 0.05]], "#2a1a10"), ...both((s) => [ell([0.13 * s, 0.91, 0.4], [0.045, 0.036, 0.03], MEL, 0.002), paint(ell([0.13 * s, 0.91, 0.425], [0.02, 0.026, 0.02], "#fff6d0")), P([[0.04 * s, 0.965, 0.47, 0.02, 0.02, 0.022], [0.15 * s, 1.01, 0.46, 0.036, 0.024, 0.026], [0.27 * s, 1.0, 0.38, 0.018, 0.018, 0.02]], "#dcc48e", 0.01)]), ...[-0.12, -0.04, 0.05, 0.13].map((x, i) => cone([x, 0.74, 0.47 - x * x], [x * 1.1, 0.6 - (i % 2) * 0.05, 0.5 - x * x], 0.03, 0.014, "#b89a68", 0.01)),
    ...vela([0.34, 1.28, 0.34], 0.12, 0.034), ...vela([-0.38, 1.28, 0.26], 0.08, 0.03), ell([-0.1, 1.3, 0.48], [0.1, 0.02, 0.05], SAL, 0.01),
  ] },
  // a cruz: quatro varas compridas, gastas onde o peito do cavalo encostava, com a coleira ainda pendurada
  { at: [0, 1.6, 0], parent: 0, prims: [0, 1, 2, 3].flatMap((i) => { const a = i * (PI / 2) + 0.4, q = (R: number, y: number): V3 => [sin(a) * R, y, cos(a) * R]; return [cone(q(0.1, 1.6), q(1.18, 1.62), 0.07, 0.055, MA, 0.008), cone(q(0.78, 1.615), q(1.0, 1.62), 0.064, 0.062, MAL, 0.004), ring(q(1.08, 1.6), 0.09, 0.024, i % 2 ? "#8a4a38" : AZ, 0.004, { rot: [0, a, 0] } as Partial<Prim>), ...[0, 1].map((k) => cone(q(1.1, 1.54), [q(1.1, 1.54)[0] + 0.03 * k, 1.28 - 0.1 * r(), q(1.1, 1.54)[2]], 0.014, 0.01, "#8a4a38", 0.003))]; }) }];
  const patas = ((): Pata[] => { const l: Pata[] = []; for (const s of [1, -1]) for (let i = 0; i < 2; i++) { const a = 0.72 - i * 1.44, d: V3 = [cos(a) * s, 0, sin(a)], q = (R: number, y: number): V3 => [d[0] * R, y, d[2] * R], hip = q(0.5, 0.42), kn = q(0.84, 0.66), ft = q(1.02, 0.03), p = bones.length; l.push({ u: p, l: p + 1, hip, kn, ft, d, s, j: i }); bones.push({ at: hip, parent: 0, prims: [cone(q(0.42, 0.4), kn, 0.1, 0.085, MA, 0.012), ring(q(0.6, 0.52), 0.098, 0.022, FE, 0.003, { rot: [0.9, a, 0] } as Partial<Prim>), ell(kn, [0.1, 0.1, 0.1], FE, 0.01)] }, { at: kn, parent: p, prims: [cone(kn, q(1.0, 0.12), 0.085, 0.1, MA, 0.01), ell(q(1.02, 0.07), [0.14, 0.07, 0.14], FE, 0.012), ell(q(0.95, 0.34), [0.1, 0.04, 0.1], SAL, 0.02)] }); } return l; })();
  // dois braços de corda: três nós cada, com gancho numa ponta e caçamba na outra
  const no = "#c8aa76", corda = (s: number): Bone[] => { const n = bones.length + (s > 0 ? 0 : 3), a: V3 = [0.46 * s, 1.0, 0.2], b: V3 = [0.86 * s, 0.98, 0.42], c: V3 = [0.98 * s, 0.7, 0.72], d: V3 = [0.92 * s, 0.4, 0.92], f = (p: V3, q: V3): Prim => P([[...p, 0.058, 0.058, 0.058], [...entre(p, q, 0.5), 0.05, 0.05, 0.05], [...q, 0.058, 0.058, 0.058]], "#b89a68", 0.01, { rel: (t, u) => 0.012 * sin(u * 2 + t * 24), folga: 0.014, cor: (t, u) => (sin(u * 2 + t * 24) > 0.5 ? "#dcc48e" : sin(u * 2 + t * 24) < -0.72 ? "#6e5632" : undefined) });
    return [{ at: a, parent: 0, prims: [f(a, b), ell(b, [0.08, 0.08, 0.08], no, 0.01)] }, { at: b, parent: n, prims: [f(b, c), ell(c, [0.08, 0.08, 0.08], no, 0.01)] }, { at: c, parent: n + 1, prims: [f(c, d), ...(s > 0 ? tubo([[d[0], d[1], d[2]], [d[0], d[1] - 0.12, d[2] + 0.08], [d[0], d[1] - 0.3, d[2] + 0.12], [d[0], d[1] - 0.36, d[2] - 0.06], [d[0], d[1] - 0.22, d[2] - 0.14]], 10, (t) => 0.05 * (1 - 0.76 * t) + 0.004, FEL, 0.006) : [cone([d[0], d[1] - 0.36, d[2]], [d[0], d[1] - 0.04, d[2]], 0.15, 0.2, MA, 0.006), ring([d[0], d[1] - 0.1, d[2]], 0.196, 0.02, FE, 0.003), ring([d[0], d[1] - 0.3, d[2]], 0.166, 0.02, FE, 0.003), ell([d[0], d[1] - 0.05, d[2]], [0.17, 0.07, 0.17], SAL, 0.01)])] }]; };
  const k0 = bones.length; bones.push(...corda(1), ...corda(-1));
  const [a1, a2, a3, b1, b2, b3] = [0, 1, 2, 3, 4, 5].map((i) => k0 + i);
  return mais(base({ bones, scale: 1.42, voxel: 0.024, blend: 0.03, top: 1.85, stride: 0.9, glow: "#140a02", fino: { 0: 0.78 }, anat: anatPatas(patas), anim: (p) => {
    const { t, B, st } = p, q = andaPatas(p, patas, { stride: 0.9, peso: 1.6, costas: 0.8, pulo: 0.5, morte: "desaba" }), v = 1 - q.morto;
    // a cruz nunca para: devagar à toa, e depressa quando ele puxa
    B[1].rotation.set(0.02 * sin(t * 1.3), t * 0.5 * v + (st === "windup" ? -1.2 * q.w : 0) + (st === "strike" ? 2.6 * q.h : 0), 0.02 * sin(t * 1.7) + 0.3 * q.morto);
    for (const [i, j, l, s] of [[a1, a2, a3, 1], [b1, b2, b3, -1]] as const) E(B[i], 0.12 * sin(t * 1.4 + s) - 0.9 * q.w + 0.7 * q.h + 0.6 * q.morto, 0.2 * s * sin(t * 0.9), 0.1 * s * sin(t * 1.1) + 0.4 * s * q.w), E(B[j], 0.16 * sin(t * 1.4 + s - 0.8) - 0.6 * q.w + 0.6 * q.h, 0, 0), E(B[l], 0.2 * sin(t * 1.4 + s - 1.6) - 0.5 * q.w + 0.5 * q.h, 0, 0);
  } }), { acts: {
    brado: { dur: 1.3, up: [-0.12, 0.2, 0.04], tip: [0.1, -0.2, 0], b: { 1: [[0, 0, 0], [0, 6.28, 0]], [a1]: [[-0.3, 0, 0.4], [-1.2, 0, 0.9]], [b1]: [[-0.3, 0, -0.4], [-1.2, 0, -0.9]] } },
    varas: { dur: 0.8, b: { 1: [[0, -0.9, 0], [0, 5.4, 0]] }, up: [-0.08, 0.06, 0], spin: [0, 0.5, 0.5] },
    ganchada: { dur: 0.75, tip: [-0.14, 0.2, 0.04], b: { [a1]: [[-1.5, 0.4, 0.6], [-1.0, -0.5, 0]], [a2]: [[-0.8, 0, 0], [0.2, 0, 0]], [a3]: [[-0.6, 0, 0], [0.5, 0, 0]] }, fwd: [-0.1, 0.15, -0.1] },
    cacamba: { dur: 0.8, tip: [-0.2, 0.26, 0.04], b: { [b1]: [[-2.0, 0, -0.3], [-0.5, 0, 0.1]], [b2]: [[-0.9, 0, 0], [0.3, 0, 0]], [b3]: [[-0.6, 0, 0], [0.6, 0, 0]] }, up: [0.1, -0.1, 0] },
    // vira a caçamba de lado e a carga sai rolando
    carga: { dur: 0.85, tip: [0.12, 0.1, 0], spin: [0, -0.12, 0], b: { 1: [[0, 0.5, 0], [0, -1.6, 0]], [b1]: [[-0.6, -0.8, -1.2], [-0.9, 0.9, -0.1]], [b2]: [[-0.4, 0, 0], [-0.3, 0, 0]], [b3]: [[0.3, 0, 0], [-1.3, 0, 0]] }, fwd: [-0.1, 0.2, 0] },
    recolhe: { dur: 0.7, b: { 1: [[0, 0.6, 0], [0, -5, 0]], [a1]: [[-1.2, 0, 0.2], [0.3, 0, 0.5]], [b1]: [[-1.2, 0, -0.2], [0.3, 0, -0.5]] }, tip: [0.16, -0.16, 0] },
    atropela: { dur: 0.7, tip: [-0.2, 0.22, 0.04], fwd: [-0.3, 0.5, 0.1] },
    solta: { dur: 1.2, b: { 1: [[0, -1.4, 0], [0, 12.5, 0]], [a1]: [[-0.4, 0, 0.6], [-1.2, 0, 1.4]], [b1]: [[-0.4, 0, -0.6], [-1.2, 0, -1.4]] }, spin: [0, 1, 1], up: [-0.1, 0.2, 0] } } });
};

// ================================================================= Mestre Cinzel: esculpiu trinta vezes o próprio rosto, e em cada uma esqueceu um pedaço
const mestre = (): Def => { const pano = (t: number, a: number) => 0.01 * sin(a * 6 + t * 5); const b = biped({
  c: SA, d: SAD, l: SAL, rock: true, T: [0.25, 0.86, 0.17], leg: 0.98, lr: 0.075, arm: [1.18, 0.074, 0.06], hand: 0.12, neck: 0.12, hs: 1.12, voxel: 0.0225, fino: { 2: 0.56, 4: 0.72, 6: 0.72 }, scale: 1.72, top: 2.4, glow: "#0e0a06", mode: "bate",
  head: () => [
    // rosto liso: só a testa, a linha onde era o nariz e o jeito de inclinar. O risco de grafite marca onde ele acha que era o olho
    P([[0, -0.17, 0.03, 0.05, 0.05, 0.05], [0, -0.1, 0.04, 0.084, 0.086, 0.076], [0, 0.0, 0.03, 0.112, 0.108, 0.1], [0, 0.1, 0.01, 0.118, 0.106, 0.112], [0, 0.18, -0.01, 0.088, 0.08, 0.094], [0, 0.215, -0.02, 0.03, 0.03, 0.04]], SAL, 0.01, { rel: soma(calo(0.42, 0.4, 0.1, 0.3, -0.008), calo(0.36, 0, 0.12, 0.14, 0.008)), folga: 0.012 }),
    ...both((s) => [...risca([[0.026 * s, 0.03, 0.134], [0.075 * s, 0.034, 0.118]], 0.007, "#5a4c50"), ...risca([[0.05 * s, 0.01, 0.13], [0.05 * s, 0.056, 0.13]], 0.007, "#5a4c50")]), ...risca([[0, 0.17, 0.09], [0, -0.13, 0.115]], 0.0055), ...risca([[-0.045, -0.075, 0.116], [0.045, -0.075, 0.116]], 0.006),
    // cabelo e barba o cinzel ainda sabe: em ondas, trabalho fino
    ...Array.from({ length: 11 }, (_, i) => { const u = (i / 10 - 0.5) * 2; return tubo([[u * 0.1, 0.17 - u * u * 0.05, 0.03 - 0.03 * abs(u)], [u * 0.13, 0.2 - u * u * 0.08, -0.06], [u * 0.14, 0.05, -0.12], [u * 0.12, -0.1 - (i % 2) * 0.03, -0.12]], 8, (t) => 0.03 * (1 - 0.6 * t), i % 2 ? SA : mistura(SA, SAD, 0.4), 0.01); }).flat(),
    // o lápis atrás da orelha, que não tem, e a vela no alto
    cone([0.118, 0.06, 0.09], [0.128, 0.085, -0.1], 0.011, 0.011, "#c8843a", 0.001), ...vela([0, 0.2, -0.01], 0.09, 0.026),
  ],
  body: (g) => [
    P([[0, g.hip - 0.06, 0, 0.15, 0.12, 0.12], [0, g.hip + 0.2, 0, 0.14, 0.11, 0.11], [0, g.hip + 0.48, 0.01, 0.2, 0.15, 0.14], [0, g.sh - 0.04, 0, 0.25, 0.15, 0.15], [0, g.sh + 0.08, 0, 0.13, 0.1, 0.1], [0, g.sh + 0.24, 0.05, 0.055, 0.055, 0.055]], SA, 0.016, corte(5, 3)),
    // avental de couro comprido, com bolso cheio de ferro; o pó ficou nele
    P([[0, g.hip - 0.4, 0.13, 0.2, 0.05, 0.035], [0, g.hip - 0.1, 0.14, 0.19, 0.06, 0.04], [0, g.hip + 0.16, 0.125, 0.16, 0.06, 0.035], [0, g.hip + 0.46, 0.145, 0.13, 0.05, 0.03], [0, g.sh - 0.08, 0.13, 0.1, 0.03, 0.026]], "#7a5a40", 0.01, { rel: pano, folga: 0.012, cor: (t, a) => (sin(a * 5 + t * 9) > 0.965 ? SAL : t < 0.05 ? "#4e3826" : undefined) }), ...both((s) => tubo([[0.09 * s, g.sh - 0.08, 0.155], [0.13 * s, g.sh + 0.08, 0.08], [0.1 * s, g.sh + 0.1, -0.06], [0.0, g.sh - 0.1, -0.15]], 8, () => 0.014, "#4e3826", 0.003)), ring([0, g.hip + 0.12, 0], 0.15, 0.018, "#4e3826", 0.003, { sz: 0.84 } as Partial<Prim>), box([0, g.hip - 0.04, 0.2], [0.13, 0.07, 0.02], "#5c4230", 0.01), ...[-0.09, -0.03, 0.03, 0.09].map((x, i) => cone([x, g.hip - 0.02, 0.205], [x, g.hip + 0.1 + (i % 2) * 0.03, 0.21], 0.013, 0.015, i % 2 ? FEL : MA, 0.002)),
    // trinta tentativas: três máscaras penduradas na cintura
    ...[[0.18, 0.02], [-0.19, 0.0]].flatMap(([x, d], i) => [cone([x * 0.8, g.hip + 0.1, 0.08], [x, g.hip - 0.02, 0.09], 0.006, 0.006, "#4e3826", 0.001), ell([x * 1.06, g.hip - 0.12 + d, 0.09], [0.06, 0.082, 0.034], SAL, 0.004), ...(i ? [] : both((s) => [paint(ell([x * 1.06 + 0.022 * s, g.hip - 0.1 + d, 0.122], [0.01, 0.007, 0.012], "#5a4c50"))])), paint(ell([x * 1.06, g.hip - 0.155 + d, 0.12], [0.018, 0.005, 0.014], "#5a4c50"))]),
  ],
  manga: (_s, a, e) => [P([[...a, 0.084, 0.084, 0.084], [...entre(a, e, 0.5), 0.066, 0.066, 0.066], [...entre(a, e, 0.8), 0.088, 0.088, 0.088], [...e, 0.07, 0.07, 0.07]], SA, 0.012, { rel: (t, u) => 0.007 * sin(u * 4 + t * 12), folga: 0.01, cor: (t) => (t > 0.84 ? SAL : undefined) })],
  arms: (s, _a, e, h) => [P([[...e, 0.06, 0.06, 0.06], [...entre(e, h, 0.4), 0.062, 0.062, 0.062], [...h, 0.046, 0.046, 0.046]], SAL, 0.012, corte(2, s)), ...dedos(s, h, 0.115, SAL, SAD, 1.35)],
  legs: (_s, q, f) => [P([[q[0], q[1] + 0.4, q[2], 0.095, 0.095, 0.095], [q[0], q[1], q[2], 0.07, 0.07, 0.074], [f[0], 0.16, f[2], 0.056, 0.058, 0.06]], SA, 0.012, corte(5, 8)), P([[f[0], 0.08, f[2] - 0.05, 0.06, 0.06, 0.05], [f[0], 0.06, f[2] + 0.1, 0.066, 0.05, 0.05], [f[0], 0.05, f[2] + 0.2, 0.04, 0.034, 0.034]], SAD, 0.014)],
  R: (h) => [cone([h[0], h[1], h[2] - 0.2], [h[0], h[1], h[2] + 0.5], 0.026, 0.028, MA, 0.003), cone([h[0], h[1] - 0.2, h[2] + 0.56], [h[0], h[1] + 0.2, h[2] + 0.56], 0.13, 0.13, MAL, 0.008, { fac: 14, reto: true } as Partial<Prim>), ...[-0.17, 0.17].map((y) => ring([h[0], h[1] + y, h[2] + 0.56], 0.132, 0.016, FE, 0.003))],
  L: (h) => [cone([h[0], h[1], h[2] - 0.16], [h[0], h[1], h[2] + 0.1], 0.034, 0.03, MA, 0.003), cone([h[0], h[1], h[2] + 0.1], [h[0], h[1], h[2] + 0.62], 0.024, 0.03, FEL, 0.003), box([h[0], h[1], h[2] + 0.66], [0.05, 0.012, 0.07], FEL, 0.004), ring([h[0], h[1], h[2] + 0.1], 0.036, 0.01, LA, 0.002)],
  jeito: { modo: "bate", peso: 1.15, arma: true, manias: ["espia", "ombro"] } });
  return mais(b, { extra: ({ B, st, t }) => { if (st === "idle" || st === "wander") B[2].rotation.z += 0.24 + 0.05 * sin(t * 0.8); }, acts: { brado: roar,
    martelada: { dur: 0.65, b: { 1: [[-0.05, -0.75, 0], [0.32, 0.6, 0]], 2: [[0, 0.4, 0], [0.1, -0.3, 0]], 5: [[-2.4, 0, -0.5], [-0.8, 0.5, 0]], 6: [[-0.9, 0, 0], [-0.1, 0, 0]], 3: [[-1.0, 0, 0.3], [-1.1, 0, 0.1]], 4: [[-0.5, 0, 0], [-0.5, 0, 0]] }, fwd: [-0.05, 0.28, 0.05] },
    estoca: { dur: 0.6, b: { 1: [[0, 0.8, 0], [0.3, -0.7, 0]], 3: [[-0.7, 0, 0.7], [-1.55, -0.3, 0]], 4: [[-1.6, 0, 0], [-0.05, 0, 0]], 5: [[-0.3, 0, -0.6], [0.4, 0, -0.8]], 7: [[-0.3, 0, 0], [-0.8, 0, 0]], 9: [[0.2, 0, 0], [0.6, 0, 0]] }, fwd: [-0.15, 0.5, 0.1] },
    lasca: { dur: 0.8, b: { 1: [[0.1, 0, 0], [0.55, 0, 0]], 5: [[-2.7, 0, -0.2], [-0.5, 0.2, 0]], 3: [[-0.7, -0.3, 0.1], [-0.6, -0.3, 0]], 4: [[-0.4, 0, 0], [-0.3, 0, 0]], 6: [[-0.6, 0, 0], [0, 0, 0]] }, up: [0.1, -0.14, 0] },
    molde: { dur: 1.0, b: { 1: [[-0.2, 0, 0], [0.2, 0, 0]], 2: [[-0.3, 0, 0], [0.3, 0, 0]], 3: [[-0.4, 0, 0.6], [-1.7, 0, 0.7]], 5: [[-0.4, 0, -0.6], [-1.7, 0, -0.7]], 4: [[-1.0, 0, 0], [-0.2, 0, 0]], 6: [[-1.0, 0, 0], [-0.2, 0, 0]] }, up: [-0.06, 0.12, 0] },
    entalhe: { dur: 0.85, b: { 1: [[0.1, 0.6, 0], [0.4, -0.6, 0]], 3: [[-1.8, 0.4, 0.9], [-0.9, -0.7, 0.1]], 4: [[-0.7, 0, 0], [0, 0, 0]], 5: [[-0.6, 0, -0.4], [-0.2, 0, -0.6]] }, fwd: [-0.1, 0.3, 0.2] },
    rosto: { dur: 1.2, b: { 1: [[0.35, 0, 0], [-0.3, 0, 0]], 2: [[0.6, 0, 0], [-0.4, 0, 0]], 3: [[-1.9, -0.6, 0.2], [-1.1, 0, 1.4]], 5: [[-1.9, 0.6, -0.2], [-1.1, 0, -1.4]], 4: [[-1.6, 0, 0], [-0.2, 0, 0]], 6: [[-1.6, 0, 0], [-0.2, 0, 0]] }, up: [-0.1, 0.16, 0] } } });
};

// ================================================================= O Esteio: segurou o mar. Ninguém avisou que o mar foi embora
const esteio = (): Def => {
  const q = (l: number[][], s: number, c = SA, n = 3): Prim => P(l.map((x) => [...x.slice(0, 6), n]), c, 0.018, { rel: (t, a) => 0.008 * faixa(2.4, s)(t, a), folga: 0.012, cor: (t, a) => { const v = faixa(2.4, s)(t, a); return v > 0.9 ? SAL : v < -0.9 ? mistura(SA, SAD, 0.6) : undefined; } }), r = dado(77);
  const b = biped({ c: SA, d: SAD, l: SAL, rock: true, T: [0.44, 0.92, 0.3], leg: 0.74, lr: 0.16, arm: [1.12, 0.155, 0.13], hand: 0.19, neck: 0.2, hs: 1.22, voxel: 0.0265, fino: { 2: 0.6 }, scale: 2.05, top: 2.5, glow: "#0a100e", mode: "punho",
    head: () => [
      // cabeça baixa, de quem aguenta: testa larga, olho apertado, barba de estalactite
      q([[0, -0.17, 0.05, 0.1, 0.1, 0.08], [0, -0.07, 0.05, 0.135, 0.13, 0.12], [0, 0.03, 0.03, 0.15, 0.14, 0.14], [0, 0.12, 0.0, 0.14, 0.12, 0.14], [0, 0.17, -0.02, 0.1, 0.09, 0.1]], 1, SA, 2.6), P([[-0.14, 0.055, 0.12, 0.03, 0.03, 0.03], [0, 0.04, 0.18, 0.06, 0.036, 0.034], [0.14, 0.055, 0.12, 0.03, 0.03, 0.03]], SAL, 0.012),
      ...both((s) => [carve(P([[0.024 * s, -0.004, 0.18, 0.012, 0.012, 0.02], [0.066 * s, -0.004, 0.17, 0.028, 0.017, 0.028], [0.11 * s, 0.01, 0.14, 0.012, 0.012, 0.02]], SAD) as unknown as Prim, 0.006), pp([[0.02 * s, -0.004, 0.155, 0.018, 0.02, 0.026], [0.066 * s, -0.004, 0.145, 0.038, 0.026, 0.03], [0.115 * s, 0.01, 0.115, 0.018, 0.018, 0.024]], "#1e3a38"), ell([0.066 * s, -0.006, 0.142], [0.022, 0.013, 0.018], VSL, 0.001), paint(ell([0.066 * s, -0.006, 0.158], [0.022, 0.013, 0.02], VSL))]), P([[0, 0.02, 0.18, 0.02, 0.018, 0.018], [0, -0.05, 0.21, 0.032, 0.026, 0.024]], SAL, 0.012), ...risca([[-0.05, -0.1, 0.172], [0, -0.09, 0.186], [0.05, -0.1, 0.172]], 0.01, "#5a4c50"),
      ...Array.from({ length: 13 }, (_, i) => { const u = (i - 6) / 6, L = 0.3 - 0.13 * abs(u) + r() * 0.08; return cone([u * 0.13, -0.11 + 0.06 * abs(u), 0.16 - 0.07 * u * u], [u * 0.14, -0.11 - L, 0.19 - 0.09 * u * u], 0.034, 0.004, i % 3 ? SA : SAL, 0.014); }),
      // o capitel que ele carregava na nuca, com o pedaço do teto que veio junto
      box([0, 0.27, -0.09], [0.2, 0.06, 0.18], SAL, 0.018), box([0, 0.36, -0.1], [0.26, 0.05, 0.23], SA, 0.018), ...[[0.12, 0.47, 0.02, 0.17], [-0.16, 0.45, -0.1, 0.15], [0.02, 0.5, -0.2, 0.13]].map(([x, y, z, k], i) => box([x, y, z], [k, k * 0.62, k * 0.9], i % 2 ? SAD : SA, 0.03, [0.3 * i, 0.6 * i, 0.24])), ...[[-0.18, 0.32], [0.19, 0.32]].flatMap(([x, y], i) => gomo([x, y - 0.02, 0.14 - i * 0.04], [x * 1.05, y - 0.22, 0.17 - i * 0.04], 0.035)), ell([0.2, 0.46, 0.18], [0.07, 0.03, 0.05], "#4c8a5c", 0.02), ell([-0.2, 0.43, 0.16], [0.05, 0.03, 0.04], "#e8b8a8", 0.006),
    ],
    body: (g) => [
      q([[0, g.hip - 0.1, 0, 0.3, 0.24, 0.24], [0, g.hip + 0.16, 0.02, 0.31, 0.26, 0.24], [0, g.hip + 0.44, 0.02, 0.4, 0.32, 0.29], [0, g.sh - 0.06, 0, 0.5, 0.31, 0.32], [0, g.sh + 0.07, -0.03, 0.36, 0.2, 0.24], [0, g.sh + 0.24, 0.06, 0.13, 0.13, 0.13], [0, g.sh + 0.36, 0.12, 0.12, 0.12, 0.12]], 3, SA, 2.8),
      // peito e barriga de coluna: canelura por cima do músculo, e a trinca que o mar abriu e não acabou de abrir
      ...both((s) => [P([[0.06 * s, g.sh - 0.12, 0.28, 0.07, 0.08, 0.05], [0.2 * s, g.sh - 0.13, 0.3, 0.13, 0.11, 0.07], [0.36 * s, g.sh - 0.06, 0.22, 0.07, 0.08, 0.05]], SAL, 0.024), ...[0, 1, 2].map((i) => ell([0.09 * s, g.hip + 0.42 - i * 0.13, 0.27 - i * 0.012], [0.08, 0.052, 0.04], SA, 0.02))]), ...risca([[0.12, g.sh + 0.04, 0.27], [0.04, g.sh - 0.1, 0.36], [0.13, g.sh - 0.22, 0.36], [0.02, g.sh - 0.36, 0.33], [0.1, g.sh - 0.5, 0.3]], 0.016, VSD), ...risca([[0.12, g.sh + 0.04, 0.28], [0.04, g.sh - 0.1, 0.37], [0.13, g.sh - 0.22, 0.37], [0.02, g.sh - 0.36, 0.34]], 0.007, VSL),
      // saiote de pedra e a corda que os mineiros amaram na cintura dele, com um nome em cada nó
      q([[0, g.hip - 0.34, 0.0, 0.36, 0.31, 0.3], [0, g.hip - 0.14, 0.0, 0.34, 0.28, 0.28], [0, g.hip + 0.06, 0, 0.31, 0.26, 0.25]], 8, mistura(SA, SAD, 0.4), 2.4), ring([0, g.hip + 0.08, 0.01], 0.315, 0.034, "#b89a68", 0.006, { sz: 0.84 } as Partial<Prim>), ...Array.from({ length: 9 }, (_, i) => { const a = -1.2 + i * 0.3, x = sin(a) * 0.33, z = cos(a) * 0.29; return [cone([x, g.hip + 0.05, z], [x * 1.04, g.hip - 0.06 - (i % 3) * 0.03, z * 1.06], 0.007, 0.007, "#b89a68", 0.002), cone([x * 1.04, g.hip - 0.09 - (i % 3) * 0.03, z * 1.05], [x * 1.05, g.hip - 0.09 - (i % 3) * 0.03, z * 1.13], 0.036, 0.036, i % 2 ? LA : SAL, 0.002, { fac: 12, reto: true } as Partial<Prim>)]; }).flat(),
    ],
    manga: (s, a, e) => [q([[...a, 0.19, 0.19, 0.19], [...entre(a, e, 0.45), 0.17, 0.165, 0.165], [...e, 0.13, 0.13, 0.13]], s + 11, SA, 2.6), ...gomo([a[0] + 0.05 * s, a[1] + 0.12, a[2] - 0.05], [a[0] + 0.14 * s, a[1] + 0.32, a[2] - 0.12], 0.05), ...gomo([a[0] + 0.12 * s, a[1] + 0.06, a[2] + 0.04], [a[0] + 0.28 * s, a[1] + 0.18, a[2] + 0.04], 0.04)],
    arms: (s, _a, e, h) => [q([[...e, 0.13, 0.13, 0.13], [...entre(e, h, 0.35), 0.15, 0.145, 0.145], [...h, 0.1, 0.1, 0.1]], s + 14, SA, 2.6), ring(entre(e, h, 0.78), 0.12, 0.026, SAL, 0.006), ...dedos(s, h, 0.2, SA, SAD, 0.95)],
    legs: (s, k, f) => [q([[k[0], k[1] + 0.3, k[2], 0.19, 0.19, 0.19], [k[0], k[1], k[2], 0.16, 0.16, 0.165], [f[0], 0.16, f[2], 0.17, 0.17, 0.17]], s + 18, SA, 2.8), box([f[0], 0.07, f[2] + 0.06], [0.2, 0.07, 0.25], SAD, 0.03), ...gomo([k[0] + 0.12 * s, k[1], 0.06], [k[0] + 0.24 * s, k[1] + 0.1, 0.1], 0.035)],
    jeito: { modo: "punho", peso: 2.1, manias: ["estala", "ombro"] } });
  return mais(b, {
    // de braço erguido, sempre: parado, andando, apanhando. Só baixa pra bater, e volta. Morto, enfim, baixa
    extra: ({ B, st, t, k, run }) => { const m = st === "dead" ? 1 - sm(k * 1.6) : 1, g = 0.03 * sin(t * 1.1) + 0.05 * run * sin(t * 6); if (m > 0) for (const [i, j, s] of [[3, 4, 1], [5, 6, -1]] as const) { const a = B[i].rotation, c = B[j].rotation; a.set(a.x + (-2.72 + g - a.x) * m, a.y + (0.2 * s - a.y) * m, a.z + (0.42 * s - a.z) * m), c.set(c.x + (-0.75 - g - c.x) * m, c.y * (1 - m), c.z * (1 - m)); } B[2].rotation.x += 0.06 * m; },
    acts: { brado: { ...roar, dur: 1.5 },
      desaba: { dur: 0.85, b: { 1: [[-0.3, 0, 0], [0.65, 0, 0], [0.4, 0, 0]], 2: [[-0.2, 0, 0], [0.2, 0, 0]], 3: [[-2.9, 0, 0.2], [-0.7, 0, 0.1]], 5: [[-2.9, 0, -0.2], [-0.7, 0, -0.1]], 4: [[-0.9, 0, 0], [-0.05, 0, 0]], 6: [[-0.9, 0, 0], [-0.05, 0, 0]] }, up: [0.16, -0.22, -0.05], fwd: [-0.05, 0.25, 0.1] },
      pisa: { dur: 0.75, b: { 1: [[-0.12, 0, 0.12], [0.2, 0, 0]], 7: [[-1.3, 0, 0], [-0.1, 0, 0]], 8: [[1.2, 0, 0], [0.1, 0, 0]] }, up: [0.12, -0.14, 0] },
      bracada: { dur: 0.75, b: { 1: [[0, 0.8, 0], [0.25, -0.7, 0]], 3: [[-1.4, 0.4, 1.4], [-0.9, -0.9, 0.2]], 4: [[-0.8, 0, 0], [-0.1, 0, 0]], 5: [[-2.4, 0, -0.4], [-1.9, 0, -0.6]] }, fwd: [-0.1, 0.3, 0.15] },
      teto: { dur: 0.9, b: { 1: [[-0.3, 0, 0], [0.35, 0, 0]], 2: [[-0.5, 0, 0], [0.2, 0, 0]], 3: [[-3.0, 0, 0.3], [-1.6, 0, 0.2]], 5: [[-3.0, 0, -0.3], [-1.6, 0, -0.2]], 4: [[-0.5, 0, 0], [0, 0, 0]], 6: [[-0.5, 0, 0], [0, 0, 0]] }, up: [-0.12, 0.14, 0] },
      ombro: { dur: 0.7, b: { 1: [[0.1, -0.6, 0], [0.45, 0.4, 0]], 2: [[0.2, 0, 0], [0.4, 0, 0]] }, fwd: [-0.25, 0.55, 0.1] },
      // conta as braças no chão, com os dois punhos
      quarenta: { dur: 1.2, b: { 1: [[-0.35, 0, 0], [0.75, 0, 0], [0.5, 0, 0]], 2: [[-0.4, 0, 0], [0.35, 0, 0]], 3: [[-3.0, 0, 0.7], [-0.6, 0, 0.45]], 5: [[-3.0, 0, -0.7], [-0.6, 0, -0.45]], 4: [[-0.3, 0, 0], [-0.4, 0, 0]], 6: [[-0.3, 0, 0], [-0.4, 0, 0]], 7: [[-0.3, 0, 0], [-0.6, 0, 0]], 9: [[-0.3, 0, 0], [-0.6, 0, 0]] }, up: [0.1, -0.3, -0.1] },
      mar: { dur: 1.35, b: { 1: [[0.3, 0, 0], [-0.3, 0, 0]], 2: [[0.4, 0, 0], [-0.5, 0, 0]], 3: [[-1.0, 0, 0.3], [-1.5, 0, 1.5]], 5: [[-1.0, 0, -0.3], [-1.5, 0, -1.5]], 4: [[-1.2, 0, 0], [0, 0, 0]], 6: [[-1.2, 0, 0], [0, 0, 0]] }, up: [-0.2, 0.26, 0.05] } } });
};

export const PEDREIRA_BICHOS: Record<string, () => Def> = { "copia-mineiro": mineiro, "saudade-sal": saudadeSal, arandela, rascunho, "salmoura-viva": salmoura, cabrestante, "mestre-cinzel": mestre, "lustre-mor": lustre, esteio };
void forma;

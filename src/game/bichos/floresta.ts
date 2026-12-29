import { calo, forma, soma, type Forma } from "../forma";
import { carve, cone, ell, paint, type Prim } from "../sculpt";
import { DK, E, IV, PI, abs, both, copa, cos, dado, entre, folha, max, min, mistura, sin, type Bone, type Def, type V3 } from "./base";
import { mais } from "./chefes-feras";
import { thing } from "./coisas";
import { biped, curva, loin, ogre, type BipO, type Tronco } from "./gigantes";
import { sm } from "./gestos4";
import { tubo } from "./goblins";

// Corpos da Floresta Funda (sim/data/floresta.ts). Tudo por contorno (forma.ts): casca com sulco de verdade, raiz no lugar do pé,
// cara aberta no tronco e olho virado pra frente. Nenhum bicho de verdade: só o que levantou, o que ficou e o que veio morar na cova.
const FR: V3 = [0, 0, 1];
// casca: sulco comprido e torto, que nunca fecha igual, e a cor escura no fundo dele
const veio = (n: number, s: number) => (t: number, a: number) => abs(sin((a * n) / 2 + s + 0.55 * sin(t * 8 + s * 3) + 0.22 * sin(t * 21 + a * 2)));
const casca = (n: number, amp: number, s = 0) => { const v = veio(n, s); return (t: number, a: number) => amp * (0.35 - (1 - v(t, a)) ** 2.2 * 1.35 + 0.18 * sin(t * 47 + a * n)); };
const corCasca = (n: number, s: number, c: string, d: string, l: string) => { const v = veio(n, s), m = mistura(c, d, 0.5), cl = mistura(c, l, 0.45); return (t: number, a: number) => { const q = v(t, a); return q < 0.2 ? d : q < 0.38 ? m : q > 0.93 ? cl : c; }; };
export interface Pau { c: string; d: string; l: string; rel?: (n: number, amp: number, s: number) => (t: number, a: number) => number; cor?: (n: number, s: number, P: Pau) => (t: number, a: number) => string | undefined; quina?: number } // `rel`/`cor`: outro material no lugar da casca (o sal, nas Salinas)
const pau = (P: Pau, pts: number[][], n: number, amp: number, s = 0, k = 0.03, o: Partial<Forma> = {}): Forma => forma(P.quina ? pts.map((q) => (q.length > 6 ? q : [...q, P.quina!])) : pts, P.c, k, { rel: P.rel?.(n, amp, s) ?? casca(n, amp, s), folga: amp * 1.6, cor: P.cor?.(n, s, P) ?? corCasca(n, s, P.c, P.d, P.l), ...o });
export const pe = (P: Pau, pts: number[][], n: number, amp: number, s = 0, k = 0.03) => pau(P, pts, n, amp, s, k, { up: FR });
// galho que se divide: sai de `a` pra `b`, com `n` filhos, cada um mais fino
function galho(a: V3, b: V3, r: number, fundo: number, rnd: () => number, P: Pau, pontas: V3[] = [], cur = 0.16): Prim[] {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), m = entre(a, b, 0.5), q: V3 = [m[0] + (rnd() - 0.5) * L * cur * 2, m[1] - L * cur * (0.3 + rnd() * 0.5), m[2] + (rnd() - 0.5) * L * cur * 1.6], out = tubo([a, q, b], fundo > 1 ? 6 : 4, (t) => r * (1 - 0.58 * t) + 0.12 * r * abs(sin(t * 9)), P.c, 0.012);
  if (!fundo) return pontas.push(b), out;
  const l = curva([a, q, b], 8), n = fundo > 1 ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const u = 0.42 + (i / n) * 0.52, p = l[Math.round(u * 8)], d: V3 = [b[0] - q[0], b[1] - q[1], b[2] - q[2]], k = (0.62 - i * 0.08) * (0.85 + rnd() * 0.3), lado = i % 2 ? 1 : -1, w = L * 0.5;
    out.push(...galho(p, [p[0] + d[0] * k + lado * w * 0.32 * (0.5 + rnd()), p[1] + d[1] * k + w * (0.28 + rnd() * 0.34), p[2] + d[2] * k + (rnd() - 0.4) * w * 0.7], r * 0.56, fundo - 1, rnd, P, pontas, cur));
  }
  return pontas.push(b), out;
}
// ---- corpo de árvore: tronco, braços, dedos de graveto, perna de raiz
interface Arv extends Pau { bloco?: boolean; T: [number, number, number]; leg: number; lr: number; arm: [number, number, number]; hand: number; neck?: number; sulcos?: number; tronco?: [number, number, number, number][]; dedo?: number; garra?: number }
export function arvore(o: Arv, bip: Partial<BipO> & { head: BipO["head"] }): Def {
  const { c, d, l } = o, [W, H, D] = o.T, n = o.sulcos ?? 9, b = biped({ liso: true, c, d, l, T: o.T, leg: o.leg, lr: o.lr, arm: o.arm, hand: o.hand, neck: o.neck ?? 0.04, mode: "punho", ...bip, body: undefined }), y0 = o.leg, sh = o.leg + H * 0.86;
  const am = min(0.03, W * 0.085);
  // tronco: [altura (0 na bacia, 1 no ombro), largura, frente, costas]
  const T = o.tronco ?? [[-0.12, 0.62, 0.7, 0.7], [0.12, 0.78, 0.86, 0.84], [0.4, 0.7, 0.78, 0.8], [0.7, 0.92, 0.95, 1], [0.95, 1.02, 0.9, 1.05], [1.12, 0.72, 0.66, 0.85], [1.22, 0.4, 0.42, 0.5]];
  const corpo = pe(o, T.map(([t, w, f, tr]) => [W * 0.06 * sin(t * 5), y0 + (sh - y0) * t, 0.01, W * w, D * f, D * tr, 2.2]), n, am, 0.4, 0.05), em = (x: number, y: number): V3 => [x, y, D * 0.9 * Math.sqrt(max(0.05, 1 - (x / W) ** 2))];
  const g: Tronco = { hip: o.leg, sh, W, D, em } as Tronco;
  b.bones[0].prims = [pe(o, [[0, y0 - 0.14, 0, W * 0.5, D * 0.6, D * 0.6], [0, y0, 0, W * 0.72, D * 0.8, D * 0.8], [0, y0 + 0.14, 0, W * 0.7, D * 0.78, D * 0.78]], n, am, 0.4, 0.05)];
  b.bones[1].prims = [corpo, ...(bip.body?.(g) ?? [])];
  const A = b.anat; if (A?.tipo !== "bi") return b;
  const [, a0, a1] = o.arm, hd = o.hand, rnd = dado(Math.round(W * 900 + n));
  for (const q of A.bracos) {
    const s = q.s, m = entre(q.a, q.e, 0.5), f = entre(q.e, q.h, 0.5), nb = max(5, Math.round(n * 0.6));
    b.bones[q.u].prims = [pe(o, [[q.a[0] - a0 * 0.7 * s, q.a[1] + a0 * 0.2, 0, a0 * 0.9, a0, a0], [q.a[0] + a0 * 0.2 * s, q.a[1], 0, a0 * 1.02, a0 * 1.05, a0 * 1.08], [m[0] + 0.02 * s, m[1], m[2] - 0.01, a0 * 0.7, a0 * 0.72, a0 * 0.8], [q.e[0], q.e[1], q.e[2], a0 * 0.62, a0 * 0.62, a0 * 0.7]], nb, a0 * 0.12, s, 0.05),
      ell([q.a[0] + a0 * 0.75 * s, q.a[1] + a0 * 0.35, -a0 * 0.2], [a0 * 0.32, a0 * 0.3, a0 * 0.3], d, 0.03)];
    const mao: V3 = [q.h[0], q.h[1] - hd * 0.3, q.h[2] + 0.02];
    const dedos = [0, 1, 2, 3].flatMap((i) => { const z = (i - 1.5) * hd * 0.52, L = hd * (o.dedo ?? 1.7) * (i === 0 || i === 3 ? 0.82 : 1), p0: V3 = [mao[0] + hd * 0.1 * s, mao[1] - hd * 0.35, mao[2] + z], p1: V3 = [p0[0] + hd * 0.18 * s, p0[1] - L * 0.5, p0[2] + z * 0.35 + hd * 0.1], p2: V3 = [p0[0] - hd * (0.25 + rnd() * 0.15) * s, p0[1] - L, p0[2] + z * 0.5 + hd * 0.25]; return [...tubo([p0, p1, p2], 5, (t) => hd * 0.24 * (1 - 0.72 * t) + hd * 0.05 * abs(sin(t * 7)), c, 0.012), ell(p1, [hd * 0.2, hd * 0.2, hd * 0.2], mistura(c, d, 0.5), 0.012)]; });
    const po: V3[] = [[mao[0] - hd * 0.35 * s, mao[1] + hd * 0.1, mao[2] + hd * 0.4], [mao[0] - hd * 0.8 * s, mao[1] - hd * 0.35, mao[2] + hd * 0.75], [mao[0] - hd * 0.75 * s, mao[1] - hd * 1.05, mao[2] + hd * 0.85]];
    b.bones[q.l].prims = [pe(o, [[q.e[0], q.e[1] + 0.02, q.e[2], a0 * 0.62, a0 * 0.6, a0 * 0.72], [f[0] + 0.012 * s, f[1] + 0.05, f[2], a1 * 1.12, a1 * 1.05, a1 * 1.15], [q.h[0], q.h[1] + hd * 0.4, q.h[2], a1 * 0.82, a1 * 0.86, a1 * 0.82], [mao[0], mao[1] - hd * 0.15, mao[2], hd * 0.62, hd * 0.8, hd * 0.8], [mao[0], mao[1] - hd * 0.5, mao[2], hd * 0.4, hd * 0.7, hd * 0.7]], nb, a1 * 0.14, s + 2, 0.045), ...dedos, ...tubo(po, 5, (t) => hd * 0.26 * (1 - 0.66 * t), c, 0.014), ...(bip.arms?.(s, q.a, q.e, q.h) ?? [])];
  }
  for (const q of A.pernas) {
    const s = q.s, lr = o.lr, x = q.an[0], nb = max(5, Math.round(n * 0.6));
    b.bones[q.u].prims = [pe(o, [[q.hip[0] * 0.9, q.hip[1] + 0.05, 0, lr * 1.25, lr * 1.2, lr * 1.25], [entre(q.hip, q.kn, 0.5)[0], entre(q.hip, q.kn, 0.5)[1], 0.012, lr * 1.0, lr * 1.0, lr], [q.kn[0], q.kn[1], q.kn[2], lr * 0.86, lr * 0.9, lr * 0.82]], nb, lr * 0.13, s * 1.3, 0.05)];
    // raiz no lugar do pé: cinco pontas que se agarram no chão, uma comprida pra trás
    const raiz = o.bloco ? [forma([[x, 0.05, -lr * 1.1, lr * 0.9, 0.05, 0.05, 3], [x, 0.075, lr * 0.4, lr * 1.25, 0.075, 0.07, 3.2], [x, 0.05, lr * 1.8, lr * 1.0, 0.045, 0.05, 3]], c, 0.02)] : [-0.75, -0.2, 0.35, 0.95, 2.5, 3.8].flatMap((an, i) => { const L = lr * (i === 1 || i === 2 ? 2.35 : 1.8), u = sin(an * s) * L, v = cos(an) * L; return tubo([[x, 0.12, 0], [x + u * 0.5, 0.075, v * 0.5 + 0.01], [x + u, 0.022, v]], 5, (t) => lr * 0.5 * (1 - 0.8 * t) + 0.004, i % 2 ? c : mistura(c, d, 0.3), 0.02); });
    b.bones[q.l].prims = [pe(o, [[q.kn[0], q.kn[1] + 0.02, q.kn[2], lr * 0.86, lr * 0.9, lr * 0.82], [entre(q.kn, q.an, 0.5)[0], entre(q.kn, q.an, 0.5)[1], 0.012, lr * 0.72, lr * 0.74, lr * 0.8], [x, 0.1, 0.004, lr * 0.95, lr * 1.05, lr * 0.95], [x, 0.035, 0.01, lr * 1.2, lr * 1.45, lr * 1.2]], nb, lr * 0.12, s * 2.1, 0.045), ...raiz, ...(bip.legs?.(s, q.kn, q.an) ?? [])];
  }
  b.pele = [c, d, l, mistura(c, d, 0.5), mistura(c, l, 0.45), mistura(c, d, 0.3)];
  return b;
}
// olho no fundo da órbita, com a pálpebra de casca por cima: sempre na frente da cara
export const brasa = (x: number, y: number, z: number, r: number, cor: string, P: Pau, ira = 1): Prim[] => both((s) => [carve(ell([x * s, y, z + r * 0.5], [r * 1.5, r * 1.2, r * 1.5], P.d), 0.012), paint(ell([x * s, y, z], [r * 1.75, r * 1.45, r * 2], mistura(P.d, "#0c0806", 0.6))),
  ell([x * s, y - r * 0.06, z - r * 0.28], [r * 0.95, r * 0.86, r * 0.62], cor, 0.001), ell([x * 0.97 * s, y - r * 0.06, z + r * 0.1], [r * 0.48, r * 0.46, r * 0.34], mistura(cor, "#fffbe8", 0.7), 0.001), paint(ell([x * s, y - r * 0.06, z], [r * 1.02, r * 0.92, r * 1.1], cor)), paint(ell([x * 0.97 * s, y - r * 0.06, z + r * 0.2], [r * 0.5, r * 0.5, r * 0.8], mistura(cor, "#fffbe8", 0.75))),
  forma([[x * s * 0.35, y + r * (1.1 - 0.75 * ira), z + r * 0.62, r * 0.5, r * 0.55, r * 0.3], [x * s, y + r * 1.32, z + r * 0.55, r * 0.6, r * 0.62, r * 0.3], [x * s * 1.75, y + r * (1.35 + 0.75 * ira), z - r * 0.35, r * 0.35, r * 0.4, r * 0.3]], P.c, 0.012)]);

// ================================================================= Galhudo: levantou magro, sem folha, e não aceita que secou
const CIN: Pau = { c: "#8d7860", d: "#4a392c", l: "#d0bb96" };
const galhudo = (): Def => arvore({ ...CIN, T: [0.19, 0.62, 0.135], leg: 0.62, lr: 0.062, arm: [0.86, 0.068, 0.05], hand: 0.078, dedo: 2.3, sulcos: 7, neck: 0.1,
  tronco: [[-0.12, 0.6, 0.72, 0.7], [0.1, 0.82, 0.9, 0.86], [0.34, 0.5, 0.62, 0.66], [0.62, 0.86, 0.9, 0.98], [0.9, 1.08, 0.92, 1.12], [1.1, 0.66, 0.66, 0.92], [1.2, 0.36, 0.42, 0.52]] }, {
  scale: 1.42, voxel: 0.0165, hs: 1.12, top: 1.75, fino: { 2: 0.72 }, jeito: { modo: "punho", peso: 0.95, manias: ["estala", "espia", "ombro"] },
  head: () => {
    const r = dado(31), p: V3[] = [], out: Prim[] = [
      // máscara comprida de madeira rachada: testa alta, bochecha funda, queixo em cunha
      pe(CIN, [[0, -0.17, 0.1, 0.03, 0.035, 0.05], [0, -0.1, 0.085, 0.062, 0.07, 0.075], [0, 0.0, 0.05, 0.098, 0.1, 0.1], [0, 0.11, 0.025, 0.112, 0.108, 0.115], [0, 0.22, 0.0, 0.092, 0.08, 0.1], [0, 0.3, -0.03, 0.05, 0.045, 0.06]], 7, 0.012, 1.2, 0.03),
      ...brasa(0.05, 0.085, 0.122, 0.024, "#ffc04a", CIN), forma([[0, 0.11, 0.128, 0.016, 0.02, 0.016], [0, 0.03, 0.158, 0.019, 0.022, 0.02], [0, -0.012, 0.15, 0.013, 0.014, 0.014]], mistura(CIN.c, CIN.l, 0.4), 0.014, { up: FR }),
      // boca: racha em pé, com farpa
      carve(ell([0, -0.062, 0.15], [0.046, 0.02, 0.045], CIN.d), 0.01), paint(ell([0, -0.062, 0.14], [0.055, 0.027, 0.05], "#1c120c")), ...[-0.034, -0.012, 0.012, 0.034].map((x, i) => cone([x, -0.042, 0.142], [x * 0.9, -0.066 - (i % 2) * 0.008, 0.146], 0.008, 0.002, CIN.l, 0.003)), ...both((s) => [cone([0.022 * s, -0.084, 0.138], [0.022 * s, -0.062, 0.142], 0.007, 0.002, CIN.l, 0.003)]),
      ...tubo([[0, -0.16, 0.11], [0.02, -0.27, 0.13], [-0.01, -0.36, 0.1]], 5, (t) => 0.02 * (1 - 0.8 * t), CIN.c, 0.012), ...tubo([[0.02, -0.14, 0.11], [0.06, -0.23, 0.11], [0.05, -0.3, 0.09]], 4, (t) => 0.014 * (1 - 0.8 * t), CIN.c, 0.012),
    ];
    // a galhada: dois galhos secos que abrem mais que os ombros
    both((s) => (out.push(...galho([0.05 * s, 0.24, -0.01], [0.44 * s, 0.56, -0.1], 0.034, 2, r, CIN, p), ...galho([0.045 * s, 0.26, 0.02], [0.2 * s, 0.62, 0.1], 0.021, 1, r, CIN, p)), []));
    p.forEach((q, i) => { if (i % 3 === 0) out.push(folha(q, [q[0] + (r() - 0.5) * 0.06, q[1] - 0.075, q[2] + 0.03], 0.024, ["#c87a2a", "#d89a3a", "#a85a24"][i % 9 / 3 | 0])); });
    return out;
  },
  body: (g) => { const r = dado(8); return [
    // oco no peito: dá pra ver que não tem nada dentro
    carve(ell([0.02, g.sh - 0.15, g.D * 1.05], [0.062, 0.1, 0.12], CIN.d), 0.02), paint(ell([0.02, g.sh - 0.15, g.D * 0.75], [0.075, 0.115, 0.13], "#20140d")), forma([[-0.06, g.sh - 0.04, g.D * 0.92, 0.02, 0.02, 0.02], [-0.075, g.sh - 0.16, g.D * 0.95, 0.018, 0.022, 0.018], [-0.03, g.sh - 0.27, g.D * 0.86, 0.016, 0.016, 0.016]], CIN.l, 0.014, { up: FR }), forma([[0.07, g.sh - 0.03, g.D * 0.92, 0.02, 0.02, 0.02], [0.105, g.sh - 0.15, g.D * 0.86, 0.018, 0.022, 0.018], [0.05, g.sh - 0.27, g.D * 0.86, 0.016, 0.016, 0.016]], CIN.l, 0.014, { up: FR }),
    // toco de galho quebrado nas costas e musgo no ombro
    ...galho([-0.06, g.sh + 0.02, -g.D * 0.8], [-0.2, g.sh + 0.36, -g.D * 2.4], 0.032, 1, r, CIN), ...galho([0.09, g.sh - 0.08, -g.D * 0.8], [0.26, g.sh + 0.2, -g.D * 2.2], 0.026, 1, r, CIN), ...Array.from({ length: 7 }, (_, i) => ell([(r() - 0.5) * g.W * 2, g.sh + 0.05 - r() * 0.05, -0.04 - r() * 0.08], [0.05, 0.022, 0.045], i % 2 ? "#7d9440" : "#5f7a34", 0.016)),
  ]; },
});

// ================================================================= Tronco Vivo: largo, velho, com a copa ainda em cima
const ROB: Pau = { c: "#7c5b3e", d: "#38271b", l: "#b8936a" }, VD = ["#5a9a3e", "#79b850", "#48802f", "#94c85a"];
const tronco = (): Def => arvore({ ...ROB, T: [0.33, 0.82, 0.28], leg: 0.38, lr: 0.13, arm: [0.92, 0.125, 0.115], hand: 0.13, dedo: 1.15, sulcos: 11, neck: 0,
  tronco: [[-0.14, 0.95, 0.98, 0.98], [0.1, 0.86, 0.92, 0.9], [0.4, 0.8, 0.86, 0.86], [0.72, 0.9, 0.94, 0.94], [1.0, 1.0, 0.96, 1.0], [1.18, 0.86, 0.84, 0.9], [1.32, 0.7, 0.66, 0.72]] }, {
  scale: 1.5, voxel: 0.021, hs: 1.1, top: 2.0, fino: { 1: 0.8 }, jeito: { modo: "duro", peso: 1.7, manias: ["estala", "ombro"] },
  // a "cabeça" é a copa: três galhos grossos, e folha que balança com ela
  head: () => {
    const r = dado(12), p: V3[] = [], out: Prim[] = [pe(ROB, [[0, -0.14, 0, 0.2, 0.17, 0.18], [0.01, 0.02, 0, 0.19, 0.16, 0.18], [0.02, 0.12, 0, 0.1, 0.1, 0.1]], 9, 0.018, 0.8, 0.04)];
    for (const [a, b, q] of [[[0.09, 0.02, 0], [0.34, 0.34, -0.04], 0.07], [[-0.09, 0.02, 0], [-0.33, 0.38, 0.0], 0.075], [[0, 0.06, -0.05], [0.04, 0.46, -0.18], 0.065]] as [V3, V3, number][]) out.push(...galho(a, b, q, 1, r, ROB, p));
    p.forEach((q, i) => out.push(ell([q[0], q[1] + 0.03, q[2]], [0.12, 0.085, 0.115], VD[2], 0.05), ...copa([q[0], q[1] + 0.05, q[2]], 0.18, 15, 0.046, VD, 40 + i)));
    return out;
  },
  body: (g) => { const z = g.D * 0.93, y = g.sh - 0.14, r = dado(5), esc = "#1a100a"; return [
    // a cara: testa de nó, nariz de galho podado, boca que racha o tronco de lado a lado
    ...brasa(0.115, y + 0.06, z + 0.012, 0.038, "#c8ff6a", ROB), forma([[0, y + 0.06, z, 0.045, 0.05, 0.05], [0.004, y - 0.03, z + 0.075, 0.05, 0.06, 0.05], [0.006, y - 0.085, z + 0.105, 0.044, 0.04, 0.045]], mistura(ROB.c, ROB.l, 0.3), 0.03, { up: FR }), paint(ell([0.006, y - 0.092, z + 0.15], [0.03, 0.026, 0.02], ROB.l)), paint(ell([0.006, y - 0.092, z + 0.155], [0.014, 0.012, 0.02], ROB.d)),
    ...((q) => [...q.slice(1).flatMap((b, i) => [carve(cone(q[i], b, 0.026 + 0.016 * sin((i / 9) * PI), 0.026 + 0.016 * sin(((i + 1) / 9) * PI), esc), 0.01), paint(cone(q[i], b, 0.042, 0.042, esc))]), ...q.slice(1, 9).map((b, i) => cone([b[0], b[1] + (i % 2 ? 0.034 : -0.036), b[2] - 0.012], [b[0] + 0.004, b[1] + (i % 2 ? -0.004 : 0.004), b[2] - 0.004], 0.016, 0.004, ROB.l, 0.004))])(curva([[-0.2, y - 0.15, z * 0.86], [-0.1, y - 0.19, z * 1.02], [0, y - 0.185, z * 1.06], [0.1, y - 0.19, z * 1.02], [0.2, y - 0.14, z * 0.86]], 9)),
    // barba de musgo, orelha-de-pau e a hera que subiu enquanto ele dormia
    ...Array.from({ length: 15 }, (_, i) => { const x = -0.17 + (i / 14) * 0.34, L = 0.1 + r() * 0.13; return cone([x, y - 0.235, z * (1.02 - x * x * 2.2)], [x * 1.05 + (r() - 0.5) * 0.03, y - 0.235 - L, z * (1.02 - x * x * 2.2) + 0.02], 0.026, 0.006, i % 2 ? "#7d9a44" : "#5c7a34", 0.012); }),
    ...[[-0.3, 0.02, 0.1], [-0.31, -0.1, 0.07], [0.3, -0.2, 0.09]].flatMap(([x, dy, w]) => [ell([x, y + dy, z * 0.42], [w, 0.022, w * 0.8], "#d8a860", 0.004), ell([x, y + dy - 0.016, z * 0.42], [w * 0.92, 0.014, w * 0.74], "#f0e0bc", 0.002)]),
    ...Array.from({ length: 16 }, (_, i) => { const t = i / 15, a = 0.8 + t * 3.4, yy = g.hip + 0.02 + t * (g.sh - g.hip) * 0.9, x = sin(a) * g.W * 0.9, zz = cos(a) * g.D * 0.93; return folha([x, yy, zz], [x * 1.16 + 0.02, yy - 0.055, zz * 1.16], 0.032, VD[i % 4]); }),
  ]; },
});

// ================================================================= Troll da Raiz: achou a cova pronta e nunca mais saiu
const trollRaiz = (): Def => { const c = "#84724e", d = "#43361f", l = "#c4b284", R: Pau = { c: "#6a4c30", d: "#33241a", l: "#a07c54" };
  return mais(biped({
    c, d, l, belly: 0.55, T: [0.39, 0.6, 0.28], leg: 0.4, lr: 0.135, arm: [1.0, 0.165, 0.14], hand: 0.155, neck: 0.24, hs: 1.24, voxel: 0.0195, scale: 1.52, fino: { 2: 0.62 }, verruga: 14, garra: 0.075, mode: "macaco",
    head: (y) => { const r = dado(9); return [...ogre(c, d, l, { tusk: 1.5, ear: 1.5, nose: 1.7, eye: "#ffeaa0", iris: "#5a8a2a" })(y),
      // cabeleira de raiz fina, com terra ainda presa
      ...Array.from({ length: 15 }, (_, i) => { const a = -1.7 + (i / 14) * 3.4, L = 0.22 + r() * 0.16; return tubo([[sin(a) * 0.1, y + 0.255, -0.03 - cos(a) * 0.05], [sin(a) * 0.19, y + 0.27 - r() * 0.03, -0.1 - cos(a) * 0.08], [sin(a) * 0.23, y + 0.24 - L, -0.12 - cos(a) * 0.1]], 5, (t) => 0.026 * (1 - 0.78 * t), i % 3 ? R.c : R.l, 0.012); }).flat(), ell([0, y + 0.24, -0.05], [0.12, 0.05, 0.12], "#4e3a24", 0.03), folha([0.02, y + 0.28, -0.03], [0.06, y + 0.4, -0.01], 0.03, "#8ac04a"), folha([0.0, y + 0.28, -0.03], [-0.06, y + 0.37, 0.0], 0.026, "#6aa83a")]; },
    body: (g) => { const r = dado(17); return [...loin("#5e6a34", "#3a4322")(g),
      // a raiz da árvore velha cresceu nele: passa no ombro, cruza as costas e desce pelo lado
      ...tubo([[-g.W * 0.85, g.sh - 0.2, g.D * 0.9], [-g.W * 0.8, g.sh + 0.14, g.D * 0.3], [-g.W * 0.4, g.sh + 0.2, -g.D * 0.9], [g.W * 0.3, g.sh - 0.05, -g.D * 1.3], [g.W * 0.95, g.hip + 0.2, -g.D * 0.5], [g.W * 0.8, g.hip + 0.06, g.D * 0.6]], 18, (t) => 0.05 * (1 - 0.45 * t) + 0.006 * sin(t * 40), R.c, 0.018), ...tubo([[-g.W * 0.5, g.sh + 0.18, -g.D * 0.7], [0.0, g.sh + 0.16, -g.D * 1.15], [g.W * 0.7, g.sh + 0.17, -g.D * 0.55], [g.W * 0.9, g.sh - 0.1, g.D * 0.6]], 12, (t) => 0.036 * (1 - 0.5 * t), mistura(R.c, R.l, 0.4), 0.014),
      ...Array.from({ length: 10 }, () => { const x = (r() - 0.5) * g.W * 1.5, e = g.em(x, g.sh + 0.05 - r() * 0.24, true); return ell([e[0], e[1], e[2]], [0.06, 0.035, 0.034], r() < 0.5 ? "#6f8a3a" : "#8aa84a", 0.02); }), ...[[-0.2, 0.2], [-0.12, 0.23], [-0.26, 0.16]].flatMap(([x, y], i) => [cone([x, g.sh + y - 0.05, -g.D * 0.9], [x - 0.01, g.sh + y + 0.03 + i * 0.012, -g.D * 1.0], 0.012, 0.01, "#e8dcc0", 0.004), ell([x - 0.01, g.sh + y + 0.045 + i * 0.012, -g.D * 1.0], [0.036, 0.022, 0.036], "#c8603a", 0.003)])]; },
    arms: (s, _a, e, h) => [...Array.from({ length: 3 }, (_, k) => tubo(Array.from({ length: 6 }, (_, i): V3 => { const t = 0.25 + k * 0.1 + i * 0.1, q = entre(e, h, t), a = i * 1.25 + k * 2.1; return [q[0] + sin(a) * 0.145, q[1], q[2] + cos(a) * 0.145]; }), 9, () => 0.017, k % 2 ? R.l : R.c, 0.008)).flat(), ...(s > 0 ? [folha([h[0] + 0.12, h[1] + 0.16, 0.05], [h[0] + 0.2, h[1] + 0.1, 0.1], 0.03, "#8ac04a")] : [])],
  }), {});
};

// ================================================================= Vigia de Pedra: marco de divisa que ninguém esculpiu
const PED = "#a3a096", PEDD = "#5c5b56", PEDL = "#d2cebe", MUS = ["#6f9438", "#8bb048", "#557a2c"];
const vigia = (): Def => {
  const rac = (t: number, a: number) => 0.012 * sin(t * 19 + a * 3) * sin(a * 5 + t * 7) - 0.03 * max(0, 1 - abs(sin(a * 1.5 + t * 5 + 0.7)) * 14) - 0.02 * max(0, 1 - abs(t - 0.52 - 0.04 * sin(a * 3)) * 60);
  const olho = (x: number, y: number, z: number, r: number): Prim[] => [carve(ell([x, y, z + r * 0.4], [r * 1.35, r * 0.95, r], PEDD), 0.014), paint(ell([x, y, z], [r * 1.6, r * 1.2, r * 1.8], "#24221f")), ell([x, y, z - r * 0.3], [r * 1.08, r * 0.8, r * 0.7], "#ffc42e", 0.002), ell([x, y, z + r * 0.2], [r * 0.5, r * 0.56, r * 0.3], "#fff6c0", 0.001), paint(ell([x, y, z], [r * 1.12, r * 0.84, r], "#ffc42e")), paint(ell([x, y, z + r * 0.2], [r * 0.52, r * 0.58, r * 0.8], "#fff6c0")), paint(ell([x, y, z + r * 0.3], [r * 0.2, r * 0.42, r * 0.8], "#3a2408")),
    forma([[x - r * 1.5, y + r * 0.62, z - r * 0.1, r * 0.3, r * 0.3, r * 0.26], [x, y + r * 1.08, z + r * 0.42, r * 0.34, r * 0.36, r * 0.24], [x + r * 1.5, y + r * 0.62, z - r * 0.1, r * 0.3, r * 0.3, r * 0.26]], PEDL, 0.014)];
  const mandi: Bone = { at: [0, 0.42, 0.02], parent: 0, prims: [forma([[0, 0.12, 0.03, 0.1, 0.1, 0.09, 2.6], [0, 0.2, 0.03, 0.17, 0.15, 0.14, 2.8], [0, 0.34, 0.03, 0.225, 0.2, 0.18, 3], [0, 0.4, 0.03, 0.2, 0.17, 0.16, 3]], PED, 0.02, { up: FR, rel: rac, folga: 0.03 }), ...[-0.12, -0.04, 0.045, 0.125].map((x, i) => forma([[x, 0.36, 0.17, 0.032, 0.03, 0.03, 3], [x, 0.44 + (i % 2) * 0.014, 0.185, 0.026, 0.024, 0.024, 3]], PEDL, 0.006, { up: FR }))] };
  // lasca de pedra que gira em volta, sem encostar
  const lasca = (i: number): Bone => { const a = i * 2.1, R = 0.44; return { at: [0, 0.62 + (i - 1) * 0.2, 0], parent: 0, prims: [forma([[sin(a) * R, 0.54 + (i - 1) * 0.2, cos(a) * R, 0.02, 0.02, 0.02, 3], [sin(a) * R, 0.62 + (i - 1) * 0.2, cos(a) * R, 0.055, 0.045, 0.05, 3], [sin(a) * R + 0.01, 0.7 + (i - 1) * 0.2, cos(a) * R, 0.02, 0.018, 0.02, 3]], i % 2 ? PEDL : PED, 0.006, { up: FR }), ell([sin(a) * R, 0.685 + (i - 1) * 0.2, cos(a) * R], [0.04, 0.018, 0.04], MUS[i % 3], 0.01)] }; };
  return thing([
    forma([[0, 0.42, 0, 0.2, 0.17, 0.18, 3], [0, 0.55, 0, 0.27, 0.21, 0.22, 3], [0, 0.78, 0, 0.255, 0.205, 0.215, 3], [0, 1.0, 0, 0.225, 0.19, 0.2, 2.8], [0, 1.16, -0.005, 0.17, 0.15, 0.165, 2.5], [0, 1.25, -0.01, 0.085, 0.08, 0.09, 2.2]], PED, 0.02, { up: FR, rel: soma(rac, calo(0.5, 0.95, 0.1, 0.3, -0.03)), folga: 0.03, cor: (t, a) => (abs(sin(a * 1.5 + t * 5 + 0.7)) < 0.07 ? PEDD : sin(t * 31 + a * 4) > 0.985 ? PEDL : undefined) }),
    ...olho(0.108, 0.8, 0.205, 0.05), ...olho(-0.108, 0.8, 0.205, 0.05), ...olho(0, 1.02, 0.188, 0.056),
    // nariz reto de estátua velha, lascado na ponta
    forma([[0, 0.9, 0.19, 0.026, 0.022, 0.03, 2.6], [0, 0.72, 0.235, 0.036, 0.04, 0.04, 2.6], [0.006, 0.62, 0.225, 0.045, 0.035, 0.03, 2.6]], PEDL, 0.016, { up: FR }), carve(ell([0.03, 0.6, 0.27], [0.03, 0.03, 0.03], PEDD), 0.004), paint(ell([0, 0.47, 0.17], [0.17, 0.035, 0.07], "#24221f")),
    // chapéu de musgo, com samambaia e uma muda
    ell([0, 1.22, -0.02], [0.15, 0.07, 0.15], MUS[0], 0.03), ell([0.09, 1.14, 0.02], [0.1, 0.06, 0.12], MUS[1], 0.03), ell([-0.13, 1.06, -0.04], [0.09, 0.08, 0.12], MUS[2], 0.03), ell([-0.2, 0.86, -0.02], [0.06, 0.1, 0.1], MUS[0], 0.02), ...Array.from({ length: 9 }, (_, i) => cone([-0.17 + i * 0.042, 1.09 - abs(i - 4) * 0.016, 0.12], [-0.175 + i * 0.044, 1.0 - abs(i - 4) * 0.02 - (i % 3) * 0.022, 0.17], 0.022, 0.005, MUS[i % 3], 0.01)), ...Array.from({ length: 7 }, (_, i) => { const a = i * 0.9; return folha([sin(a) * 0.03, 1.28, cos(a) * 0.03 - 0.02], [sin(a) * 0.17, 1.37 - (i % 2) * 0.03, cos(a) * 0.16 - 0.02], 0.03, i % 2 ? "#7ab848" : "#5a9a3a"); }),
  ], "flutua", { cy: 0.8, top: 1.4, scale: 1.3, voxel: 0.0155, tex: (h) => (h === PED || h === PEDL ? 7 : 0), more: [mandi, lasca(0), lasca(1), lasca(2)],
    // encarando, a boca abre e as lascas param no ar
    extra: ({ t, B, st, s }, w, h) => { const m = st === "dead" ? 0.05 : 0.02 + 0.012 * sin(t * 1.6) + 0.1 * w + 0.14 * h; B[1].position.y = -0.38 - m; E(B[1], 0.12 * w, 0, 0); for (let i = 0; i < 3; i++) E(B[2 + i], 0, t * (0.7 + i * 0.25) * (i % 2 ? -1 : 1) * (1 - 0.85 * w) + h * 2, 0), (B[2 + i].position.y = -0.18 + (i - 1) * 0.2 + 0.03 * sin(t * 1.3 + i * 2) - (st === "dead" ? min(0.5, (s ?? 0) * 1.6) : 0)); } });
};

// ================================================================= Lodo de Musgo: poça que resolveu subir
const lodo = (): Def => { const c = "#5f8438", d = "#30481f", l = "#a8cc5e", r = dado(21); return thing([
  forma([[0, 0.05, -0.62, 0.05, 0.04, 0.04], [0, 0.09, -0.44, 0.24, 0.12, 0.07], [0, 0.14, -0.2, 0.37, 0.36, 0.12], [0, 0.16, 0.04, 0.41, 0.5, 0.14], [0, 0.17, 0.24, 0.36, 0.42, 0.14], [0, 0.15, 0.4, 0.26, 0.2, 0.12], [0, 0.1, 0.5, 0.12, 0.08, 0.07]], c, 0.05, { rel: (t, a) => 0.022 * sin(t * 17 + sin(a * 2) * 2) + 0.018 * sin(a * 5 + t * 6), folga: 0.045, cor: (t, a) => { const q = sin(t * 17 + sin(a * 2) * 2) + 0.7 * sin(a * 5 + t * 6); return q > 1.05 ? l : q < -0.95 ? d : undefined; } }),
  // a saia de lama que ele arrasta
  forma([[0, 0.035, -0.6, 0.12, 0.03, 0.03], [0, 0.04, -0.2, 0.45, 0.05, 0.04], [0, 0.04, 0.2, 0.47, 0.05, 0.04], [0, 0.035, 0.52, 0.2, 0.04, 0.03]], "#4c3b26", 0.04, { rel: (_t, a) => 0.03 * sin(a * 9), folga: 0.03 }),
  // olhos pra frente, cada um num calombo, com a pálpebra de musgo
  ...both((s) => [ell([0.12 * s, 0.53 + 0.02 * s, 0.25], [0.085, 0.085, 0.085], c, 0.04), ell([0.118 * s, 0.54 + 0.02 * s, 0.305], [0.056, 0.055, 0.045], "#f4f0c0", 0.003), ell([0.112 * s, 0.535 + 0.02 * s, 0.341], [0.027, 0.034, 0.018], "#2c3a10", 0.001), paint(ell([0.118 * s, 0.54 + 0.02 * s, 0.32], [0.06, 0.05, 0.05], "#f4f0c0")), paint(ell([0.112 * s, 0.535 + 0.02 * s, 0.35], [0.028, 0.036, 0.04], "#2c3a10")), paint(ell([0.124 * s, 0.553 + 0.02 * s, 0.36], [0.011, 0.011, 0.03], "#ffffff")), forma([[0.05 * s, 0.585 + 0.02 * s, 0.32, 0.02, 0.022, 0.014], [0.12 * s, 0.615 + 0.02 * s, 0.325, 0.034, 0.026, 0.014], [0.2 * s, 0.6 + 0.02 * s, 0.26, 0.02, 0.022, 0.014]], d, 0.012)]),
  // boca de lado a lado, com fio de lodo e a língua
  carve(forma([[-0.29, 0.38, 0.24, 0.02, 0.02, 0.02], [-0.17, 0.33, 0.42, 0.05, 0.05, 0.05], [0, 0.31, 0.5, 0.06, 0.062, 0.06], [0.17, 0.33, 0.42, 0.05, 0.05, 0.05], [0.29, 0.39, 0.24, 0.02, 0.02, 0.02]], "#1c2a12") as unknown as Prim, 0.012), paint(forma([[-0.3, 0.38, 0.2, 0.03, 0.03, 0.03], [-0.17, 0.33, 0.36, 0.075, 0.062, 0.062], [0, 0.31, 0.42, 0.09, 0.074, 0.074], [0.17, 0.33, 0.36, 0.075, 0.062, 0.062], [0.3, 0.39, 0.2, 0.03, 0.03, 0.03]], "#1c2a12") as unknown as Prim),
  ...[-0.14, -0.05, 0.07, 0.15].map((x, i) => cone([x, 0.385, 0.4 - x * x * 2], [x + 0.008, 0.26, 0.42 - x * x * 2], 0.014 + (i % 2) * 0.006, 0.009, l, 0.014)), ell([0.01, 0.275, 0.41], [0.1, 0.03, 0.06], "#d0806a", 0.01), paint(ell([0.01, 0.275, 0.43], [0.105, 0.028, 0.07], "#d0806a")),
  // o que ele engoliu e ficou de fora: pedra, cogumelo, samambaia, uma estaca de medição
  ell([-0.24, 0.42, -0.06], [0.09, 0.07, 0.08], PED, 0.02), ell([0.25, 0.3, -0.22], [0.07, 0.06, 0.07], PEDD, 0.02), ...[[0.13, 0.62, -0.12, 0.075], [0.21, 0.55, -0.04, 0.055], [0.05, 0.63, -0.2, 0.05]].flatMap(([x, y, z, q], i) => [cone([x, y - 0.06, z], [x + 0.01, y + 0.05, z], 0.02, 0.016, "#efe6cc", 0.008), ell([x + 0.01, y + 0.07, z], [q, q * 0.6, q], i ? "#d88a3a" : "#c8542e", 0.004), ell([x + 0.01 + q * 0.4, y + 0.07 + q * 0.42, z + q * 0.3], [q * 0.18, q * 0.1, q * 0.18], "#fff2d8", 0.002)]),
  cone([-0.12, 0.5, -0.24], [-0.24, 0.98, -0.34], 0.022, 0.02, "#a8804e", 0.004), forma([[-0.235, 0.88, -0.33, 0.008, 0.06, 0.02, 3], [-0.1, 0.9, -0.32, 0.008, 0.05, 0.03, 3], [-0.03, 0.88, -0.32, 0.006, 0.02, 0.02, 3]], "#d8462f", 0.003),
  ...Array.from({ length: 11 }, (_, i) => { const a = i * 0.62, q = 0.26 + r() * 0.1; return folha([sin(a) * 0.06 - 0.02, 0.6, -0.16 + cos(a) * 0.05], [sin(a) * q - 0.02, 0.66 - r() * 0.08, -0.18 + cos(a) * q * 0.8], 0.036, i % 2 ? "#6fae40" : "#8ac850"); }),
  ...Array.from({ length: 26 }, (_, i) => { const a = r() * 6.28, z = -0.36 + r() * 0.52, w = 0.36 * Math.sqrt(max(0.1, 1 - ((z + 0.02) / 0.55) ** 2)); return cone([sin(a) * w * 0.8, 0.2 + abs(cos(a)) * 0.34, z], [sin(a) * w * 1.12, 0.12 + abs(cos(a)) * 0.3, z - 0.05], 0.045, 0.008, [l, c, "#7a9c3e"][i % 3], 0.02); }),
], "pula", { cy: 0.3, top: 0.8, mole: true, scale: 1.35, voxel: 0.0165 }); };

// ================================================================= Sombra do Mato: a árvore foi embora e ela não soube pra onde ir
const sombra = (): Def => { const c = "#3d3760", d = "#211d38", l = "#7a70b4", olho = "#e6ff5a", r = dado(33), P: Pau = { c, d, l };
  const fiapo = (x: number, y: number, z: number, L: number, w: number, col = c): Prim[] => tubo([[x, y, z], [x * 1.18, y - L * 0.5, z - 0.03], [x * 1.1 + (r() - 0.5) * 0.1, y - L, z - 0.1 - r() * 0.05]], 4, (t) => w * (1 - 0.85 * t) + 0.003, col, 0.03);
  const braco = (s: number): Bone => { const a: V3 = [0.17 * s, 0.9, 0.0], q = curva([a, [0.4 * s, 0.76, 0.06], [0.46 * s, 0.52, 0.26], [0.4 * s, 0.4, 0.42]], 9); return { at: a, parent: 0, prims: [forma(q.map((v, i) => [...v, 0.062 - i * 0.004, 0.07 - i * 0.004, 0.062 - i * 0.004]), c, 0.03, { up: FR }), ...[-1, 0, 1, 2].flatMap((i) => tubo([[q[9][0] + i * 0.022 * s, 0.4, 0.42], [(0.4 + i * 0.05) * s, 0.33, 0.53], [(0.36 + i * 0.05) * s, 0.2, 0.6]], 5, (t) => 0.02 * (1 - 0.85 * t) + 0.002, l, 0.008)), ...[2, 4, 6].flatMap((i) => fiapo(q[i][0], q[i][1], q[i][2] - 0.02, 0.24 + r() * 0.12, 0.034, d))] }; };
  return thing([
    // corpo de pano rasgado, curvado pra frente, que afina até virar risco no chão
    forma([[0, 0.05, -0.34, 0.05, 0.03, 0.03], [0, 0.12, -0.2, 0.14, 0.08, 0.08], [0, 0.32, -0.1, 0.16, 0.12, 0.12], [0, 0.6, -0.05, 0.18, 0.14, 0.15], [0, 0.86, 0.0, 0.215, 0.16, 0.18], [0, 1.0, 0.05, 0.14, 0.13, 0.15], [0, 1.08, 0.1, 0.1, 0.1, 0.12]], c, 0.05, { up: FR, rel: (t, a) => 0.016 * sin(a * 6 + t * 5), folga: 0.025, cor: (t, a) => (sin(a * 6 + t * 5) < -0.55 ? d : sin(a * 6 + t * 5) > 0.93 ? l : undefined) }),
    ...Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * 6.28; return fiapo(sin(a) * 0.15, 0.5 + r() * 0.16, cos(a) * 0.12 - 0.06, 0.34 + r() * 0.16, 0.042, i % 3 ? c : d); }).flat(),
    // cabeça: focinho nenhum, só o vulto, dois olhos na frente e um rasgo de boca
    forma([[0, 0.98, 0.12, 0.07, 0.08, 0.07], [0, 1.06, 0.13, 0.13, 0.13, 0.13], [0, 1.18, 0.1, 0.145, 0.13, 0.15], [0, 1.3, 0.04, 0.09, 0.08, 0.12], [0, 1.38, -0.02, 0.03, 0.03, 0.05]], c, 0.04, { up: FR }),
    ...both((s) => [paint(ell([0.062 * s, 1.155, 0.23], [0.058, 0.046, 0.06], d)), forma([[0.018 * s, 1.135, 0.236, 0.008, 0.01, 0.01], [0.062 * s, 1.158, 0.232, 0.02, 0.021, 0.021], [0.115 * s, 1.195, 0.198, 0.007, 0.01, 0.009]], olho, 0.002), paint(ell([0.05 * s, 1.15, 0.24], [0.034, 0.021, 0.05], olho)), paint(ell([0.088 * s, 1.175, 0.225], [0.026, 0.015, 0.05], olho))]),
    paint(forma([[-0.075, 1.075, 0.2, 0.006, 0.006, 0.006], [0, 1.045, 0.24, 0.03, 0.03, 0.026], [0.075, 1.075, 0.2, 0.006, 0.006, 0.006]], "#120e22") as unknown as Prim), ...[-0.045, -0.02, 0.008, 0.034].map((x, i) => cone([x, 1.068 - abs(x) * 0.2, 0.238], [x * 0.9, 1.036 + (i % 2) * 0.006, 0.246], 0.007, 0.001, l, 0.001)),
    // ainda tem o contorno da copa que ela fazia
    ...both((s) => [...galho([0.05 * s, 1.32, 0], [0.27 * s, 1.62, -0.1], 0.03, 1, r, P), ...galho([0.1 * s, 0.98, -0.1], [0.38 * s, 1.22, -0.28], 0.032, 1, r, P)]),
  ], "flutua", { cy: 0.62, top: 1.45, mole: true, scale: 1.3, voxel: 0.016, alpha: 0.94, more: [braco(1), braco(-1)], extra: ({ t, B, run, st, s: seg, root, J }, w, h) => {
    // sombra não cai: estica um susto, desaba reta e se espalha no chão, que é o que ela sempre foi
    if (st === "dead") { const q = seg ?? 0, a = sm(q / 0.16) * (1 - sm((q - 0.16) / 0.12)), e = sm((q - 0.2) / 0.6); root.position.set(0, -0.62 * 1.3 * e * 0.98, 0), B[0].scale.set(1 - 0.15 * a + 1.05 * e, 1 + 0.25 * a - 0.93 * e, 1 - 0.15 * a + 1.05 * e), E(B[0], 0, 0.5 * e, 0); if (J) E(B[J.c1], -0.2 * a, 0, 0), E(B[J.c2], -0.3 * a, 0, 0); for (const [i, s] of [[1, 1], [2, -1]] as const) E(B[i], -1.6 * a, 0, (0.4 * a + 0.9 * e) * s); return; } for (const [i, s] of [[1, 1], [2, -1]] as const) E(B[i], 0.12 * sin(t * 1.7 + i) - 1.5 * w - 0.5 * h + 0.5 * run, -0.5 * h * s, 0.08 * sin(t * 1.3 + i) + 0.5 * w * s); } });
};

// ================================================================= O Galhada: a primeira
const VEL: Pau = { c: "#9a846c", d: "#443428", l: "#e0cdaa" }, ROSA = ["#ffb4d2", "#ff96be", "#ffd0e2", "#f07aa8"];
const flor = (c: V3, r: number, cor: string): Prim[] => [...Array.from({ length: 5 }, (_, i) => { const a = i * 1.257; return ell([c[0] + sin(a) * r, c[1] + cos(a) * r, c[2]], [r * 0.72, r * 0.72, r * 0.35], cor, 0.004); }), ell([c[0], c[1], c[2] + r * 0.3], [r * 0.42, r * 0.42, r * 0.35], "#ffe08a", 0.002)];
const galhada = (): Def => mais(arvore({ ...VEL, T: [0.42, 0.86, 0.32], leg: 0.74, lr: 0.145, arm: [1.16, 0.15, 0.12], hand: 0.15, dedo: 1.7, sulcos: 11, neck: 0.16,
  tronco: [[-0.12, 0.66, 0.78, 0.78], [0.1, 0.78, 0.9, 0.86], [0.34, 0.6, 0.76, 0.76], [0.64, 0.86, 0.92, 0.98], [0.9, 1.06, 0.94, 1.1], [1.1, 0.74, 0.68, 0.92], [1.2, 0.4, 0.44, 0.56]] }, {
  scale: 2.1, voxel: 0.0235, hs: 1.16, top: 2.3, fino: { 2: 0.72 }, jeito: { modo: "punho", peso: 1.5, manias: ["ombro", "estala"] },
  head: () => {
    const r = dado(77), p: V3[] = [], out: Prim[] = [
      pe(VEL, [[0, -0.2, 0.13, 0.05, 0.06, 0.07], [0, -0.1, 0.11, 0.1, 0.1, 0.11], [0, 0.03, 0.07, 0.142, 0.135, 0.14], [0, 0.16, 0.035, 0.15, 0.14, 0.155], [0, 0.27, 0.0, 0.12, 0.1, 0.13], [0, 0.35, -0.03, 0.07, 0.06, 0.08]], 9, 0.016, 0.3, 0.03),
      ...brasa(0.07, 0.11, 0.17, 0.032, "#ffd86a", VEL, 0.7), forma([[0, 0.14, 0.175, 0.024, 0.026, 0.024], [0, 0.03, 0.222, 0.031, 0.034, 0.03], [0, -0.035, 0.212, 0.025, 0.02, 0.02]], mistura(VEL.c, VEL.l, 0.35), 0.018, { up: FR }),
      carve(ell([0, -0.085, 0.215], [0.07, 0.022, 0.05], VEL.d), 0.012), paint(ell([0, -0.085, 0.2], [0.08, 0.03, 0.06], "#1c120c")),
      // rugas da testa, em anéis: dá pra contar a idade
      ...[0, 1, 2].map((i) => forma([[-0.1, 0.205 + i * 0.035, 0.105 - i * 0.012, 0.01, 0.012, 0.01], [0, 0.192 + i * 0.036, 0.16 - i * 0.016, 0.012, 0.014, 0.01], [0.1, 0.205 + i * 0.035, 0.105 - i * 0.012, 0.01, 0.012, 0.01]], VEL.l, 0.01)),
      // barba comprida de musgo
      ...Array.from({ length: 22 }, (_, i) => { const u = (i / 21) * 2 - 1, L = 0.34 * (1 - 0.55 * u * u) + r() * 0.1; return tubo([[u * 0.12, -0.1 - (1 - abs(u)) * 0.035, 0.18 - u * u * 0.09], [u * 0.14, -0.1 - L * 0.5, 0.215 - u * u * 0.09], [u * 0.1 + (r() - 0.5) * 0.04, -0.1 - L, 0.18 - u * u * 0.06]], 4, (t) => 0.026 * (1 - 0.8 * t) + 0.003, ["#7f9c48", "#93b45a", "#64803a"][i % 3], 0.012); }).flat(),
    ];
    both((s) => (out.push(...galho([0.08 * s, 0.27, -0.02], [0.62 * s, 0.74, -0.14], 0.062, 2, r, VEL, p, 0.2), ...galho([0.06 * s, 0.31, 0.03], [0.24 * s, 0.86, 0.12], 0.036, 1, r, VEL, p), ...galho([0.05 * s, 0.32, -0.06], [0.2 * s, 0.82, -0.34], 0.036, 1, r, VEL, p)), []));
    p.forEach((q, i) => out.push(...(i % 3 === 2 ? copa(q, 0.12, 8, 0.036, ["#7ab04a", "#94c85a"], 60 + i) : [ell(q, [0.075, 0.055, 0.075], ROSA[1], 0.04), ...copa(q, 0.125, 12, 0.036, ROSA, 90 + i)]), ...(i % 4 === 0 ? flor([q[0], q[1] - 0.02, q[2] + 0.12], 0.03, "#fff0f6") : [])));
    return out;
  },
  body: (g) => { const r = dado(3); return [
    // no peito, o vão onde cabia uma casa de coruja: agora tem uma muda acesa
    carve(ell([0, g.sh - 0.2, g.D * 1.05], [0.115, 0.15, 0.17], VEL.d), 0.025), paint(ell([0, g.sh - 0.2, g.D * 0.8], [0.14, 0.18, 0.2], "#2a1a10")), ell([0, g.sh - 0.28, g.D * 0.72], [0.075, 0.035, 0.05], "#5a4028", 0.01), cone([0, g.sh - 0.27, g.D * 0.78], [0.005, g.sh - 0.17, g.D * 0.82], 0.01, 0.007, "#8ac04a", 0.003), folha([0.005, g.sh - 0.18, g.D * 0.82], [0.075, g.sh - 0.12, g.D * 0.9], 0.026, "#c8ff8a"), folha([0.005, g.sh - 0.18, g.D * 0.82], [-0.065, g.sh - 0.1, g.D * 0.9], 0.026, "#e0ffa0"),
    // o ombro esquerdo é um barranco: musgo, samambaia, cogumelo. No direito cresceu galho
    ...Array.from({ length: 11 }, (_, i) => ell([0.28 + (r() - 0.5) * 0.36, g.sh + 0.08 - r() * 0.05, -0.05 + (r() - 0.5) * 0.26], [0.1, 0.045, 0.09], MUS[i % 3], 0.03)), ...Array.from({ length: 9 }, (_, i) => { const a = i * 0.7; return folha([0.34 + sin(a) * 0.04, g.sh + 0.12, -0.06], [0.34 + sin(a) * 0.26, g.sh + 0.2 - (i % 2) * 0.04, -0.06 + cos(a) * 0.22], 0.042, i % 2 ? "#6fae40" : "#8ac850"); }),
    ...galho([-0.3, g.sh + 0.04, -0.1], [-0.62, g.sh + 0.5, -0.28], 0.06, 1, r, VEL), ...galho([-0.12, g.sh + 0.06, -g.D * 0.8], [-0.2, g.sh + 0.52, -g.D * 1.9], 0.05, 1, r, VEL), ...Array.from({ length: 14 }, (_, i) => { const t = i / 13, a = 2.6 - t * 4.4, yy = g.hip + t * (g.sh - g.hip) * 0.92, x = sin(a) * g.W * 0.86, z = cos(a) * g.D * 0.95; return i % 3 === 1 ? flor([x, yy, z * 1.08 + 0.01], 0.022, ROSA[i % 4]) : folha([x, yy, z], [x * 1.13, yy - 0.06, z * 1.13], 0.036, "#7ab04a"); }).flat(),
    // saia de raiz que desce da bacia
    ...Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * 2 * PI, L = 0.24 + r() * 0.16; return tubo([[sin(a) * g.W * 0.74, g.hip + 0.06, cos(a) * g.D * 0.84], [sin(a) * g.W * 0.98, g.hip - L * 0.4, cos(a) * g.D * 1.12], [sin(a) * g.W * 0.86, g.hip - L, cos(a) * g.D * 1.05]], 5, (t) => 0.04 * (1 - 0.8 * t) + 0.004, i % 2 ? VEL.c : mistura(VEL.c, VEL.d, 0.35), 0.02); }).flat(),
  ]; },
  // o braço esquerdo é tronco inteiro, com o corte ainda à mostra na ponta
  arms: (s, _a, e, h) => (s > 0 ? [pe(VEL, [[e[0], e[1] - 0.02, e[2], 0.12, 0.12, 0.12], [entre(e, h, 0.5)[0], entre(e, h, 0.5)[1], 0.02, 0.185, 0.18, 0.18], [h[0], h[1] - 0.02, h[2], 0.205, 0.2, 0.2], [h[0], h[1] - 0.2, h[2] + 0.02, 0.2, 0.195, 0.195]], 11, 0.022, 2.2, 0.03), cone([h[0], h[1] - 0.2, h[2] + 0.02], [h[0], h[1] - 0.232, h[2] + 0.02], 0.175, 0.165, VEL.l, 0.004), ...[0.13, 0.085, 0.04].map((q) => paint(cone([h[0], h[1] - 0.226, h[2] + 0.02], [h[0], h[1] - 0.26, h[2] + 0.02], q, q, q === 0.085 ? VEL.l : mistura(VEL.l, VEL.c, 0.7), 0))), ...MUS.map((m, i) => ell([h[0] + 0.12 - i * 0.05, h[1] + 0.2 - i * 0.07, h[2] - 0.12], [0.07, 0.09, 0.05], m, 0.03))] : []),
}), {
  acts: {
    brado: { dur: 1.35, b: { 1: [[-0.3, 0, 0], [-0.2, 0, 0]], 2: [[-0.35, 0, 0], [-0.5, 0, 0]], 3: [[-0.7, 0, 1.0], [-1.0, 0, 1.7]], 5: [[-0.7, 0, -1.0], [-1.0, 0, -1.7]], 4: [[-1.0, 0, 0], [-0.4, 0, 0]], 6: [[-1.0, 0, 0], [-0.4, 0, 0]] }, up: [0.06, 0, 0], wob: 0.03 },
    // o braço-tronco desce de lado, com o corpo inteiro atrás
    tronco: { dur: 0.75, b: { 1: [[-0.05, 0.85, -0.1], [0.38, -0.7, 0.08], [0.28, -0.45, 0]], 2: [[0, -0.5, 0], [0, 0.45, 0]], 3: [[-1.7, 0.6, 1.25], [-1.25, -0.85, 0.1], [-0.8, -0.6, 0]], 4: [[-0.7, 0, 0], [-0.1, 0, 0]], 5: [[-0.5, 0, -0.6], [0.5, 0, -0.9]], 7: [[0.3, 0, 0.12], [-0.4, 0, 0.12]], 9: [[-0.4, 0, -0.12], [0.3, 0, -0.12]] }, fwd: [-0.12, 0.42, 0.3] },
    investida: { dur: 0.7, b: { 1: [[0.35, 0, 0], [0.62, 0, 0], [0.3, 0, 0]], 2: [[0.5, 0, 0], [0.4, 0, 0], [0, 0, 0]], 3: [[0.6, 0, 0.6], [0.9, 0, 0.7]], 5: [[0.6, 0, -0.6], [0.9, 0, -0.7]], 4: [[-1.3, 0, 0], [-0.8, 0, 0]], 6: [[-1.3, 0, 0], [-0.8, 0, 0]] }, fwd: [-0.3, 0.3, 0], up: [-0.1, -0.05, 0], wob: 0.025 },
    // mete as duas mãos na terra e puxa a raiz pra cima
    raizes: { dur: 1, b: { 1: [[0.75, 0, 0], [-0.2, 0, 0], [-0.1, 0, 0]], 2: [[0.1, 0, 0], [-0.35, 0, 0]], 3: [[-1.0, 0, 0.2], [-2.5, 0, 0.7]], 5: [[-1.0, 0, -0.2], [-2.5, 0, -0.7]], 4: [[-0.1, 0, 0], [-0.6, 0, 0]], 6: [[-0.1, 0, 0], [-0.6, 0, 0]] }, up: [-0.28, 0.06, 0], wob: 0.02 },
    chicote: { dur: 0.65, b: { 1: [[-0.1, -0.85, 0.08], [0.3, 0.8, -0.06], [0.2, 0.5, 0]], 2: [[0, 0.5, 0], [0, -0.5, 0]], 5: [[-1.2, -0.7, -1.4], [-1.45, 0.95, -0.1], [-0.9, 0.7, 0]], 6: [[-1.5, 0, 0], [0, 0, 0], [-0.3, 0, 0]], 3: [[-0.4, 0, 0.6], [0.5, 0, 0.9]] }, fwd: [-0.1, 0.3, 0.2] },
    // sacode a copa: a primavera cai em cima de todo mundo
    florada: { dur: 1.2, b: { 1: [[0.3, 0, 0], [-0.35, 0, 0], [-0.3, 0, 0]], 2: [[0.6, 0, 0], [-0.55, 0, 0], [-0.45, 0, 0]], 3: [[-0.5, -0.5, 0.2], [-0.7, 0, 1.5]], 5: [[-0.5, 0.5, -0.2], [-0.7, 0, -1.5]], 4: [[-1.5, 0, 0], [-0.3, 0, 0]], 6: [[-1.5, 0, 0], [-0.3, 0, 0]] }, sq: [0.95, 1.04, 1.02], f: ({ t, B }, w, s) => { B[2].rotation.z += 0.12 * sin(t * 24) * (w + (s > 0 ? 1 - s : 0)); } },
    ciclo: { dur: 1.3, b: { 1: [[0.35, -0.5, 0], [0.15, 0.6, 0]], 3: [[-1.0, 0, 0.8], [-0.5, 0, 1.5]], 5: [[-1.0, 0, -0.8], [-0.5, 0, -1.5]] }, spin: [0, 1, 1], up: [-0.12, 0.1, 0] },
  },
});

export const FLORESTA_BICHOS: Record<string, () => Def> = { galhudo, "tronco-vivo": tronco, "troll-raiz": trollRaiz, "vigia-pedra": vigia, "lodo-musgo": lodo, "sombra-mato": sombra, galhada };
void IV, DK;

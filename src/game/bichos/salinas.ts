import { calo, forma, soma } from "../forma";
import { carve, cone, ell, paint, ring, type Prim } from "../sculpt";
import { E, IV, PI, abs, both, cos, cristal, dado, entre, max, min, mistura, mvAll, sin, type Bone, type Def, type V3 } from "./base";
import { mais } from "./chefes-feras";
import { thing } from "./coisas";
import { arvore, brasa, pe, type Pau } from "./floresta";
import { biped, bracelete, cinta, curva } from "./gigantes";
import { sm } from "./gestos4";
import { tubo } from "./goblins";
import { demonio } from "./pocos";

// Corpos das Salinas Mortas (sim/data/salinas.ts): gente que o sal guardou, sal que resolveu andar, e o que o mar esqueceu no seco.
// Nenhum bicho de verdade. Rosto na frente, olho virado pra frente, contorno por forma.ts.
const FR: V3 = [0, 0, 1], RETO = { fac: 20, reto: true } as Partial<Prim>;
// ---- sal em pedra: faces chatas lado a lado, cada uma de um tom, com a quina viva entre elas
const face = (n: number, s: number, t: number, a: number) => { const w = (2 * PI) / n, u = a + s + 0.5 * t + 20 * PI, i = Math.floor(u / w); return [i, u - i * w - w / 2, w] as const; };
export const lapida = (n: number, amp: number, s = 0) => { const k = 4 + (n % 3); return (t: number, a: number) => { const [, u, w] = face(k, s, t, a); return amp * 9 * (cos(w / 2) / cos(u) - 0.94); }; };
export const corSal = (n: number, s: number, P: Pau) => { const k = 4 + (n % 3), m = mistura(P.c, P.d, 0.42), cl = mistura(P.c, P.l, 0.7); return (t: number, a: number) => { const [i, u, w] = face(k, s, t, a); return abs(u) > w * 0.455 ? P.l : [P.c, m, cl, P.c, mistura(P.c, P.d, 0.2)][((i % 5) + 5) % 5]; }; };
const SAL: Pau = { c: "#cbb8c0", d: "#8a6c86", l: "#f8ecec", rel: lapida, cor: corSal };
export const ponta = (a: V3, b: V3, r: number, i = 0, cor = "#efe4e2"): Prim[] => cristal(a, b, r, i % 2 ? cor : mistura(cor, "#d8a8b8", 0.4), "#ffffff");
// cacho de cristal saindo de um ponto, na direção `d`
export const cacho = (p: V3, d: V3, n: number, L: number, r: number, seed: number, cor?: string): Prim[] => { const q = dado(seed); return Array.from({ length: n }, (_, i) => { const w = i ? 0.75 : 0.1, k = L * (i ? 0.45 + q() * 0.4 : 1); return ponta([p[0] - d[0] * r, p[1] - d[1] * r, p[2] - d[2] * r], [p[0] + (d[0] + (q() - 0.5) * w * 2) * k, p[1] + (d[1] + (q() - 0.5) * w * 2) * k, p[2] + (d[2] + (q() - 0.5) * w * 2) * k], r * (i ? 0.5 + q() * 0.3 : 1), i, cor); }).flat(); };
// crosta: calombos baixos de sal grosso, encostados um no outro
const crosta = (l: V3[], r: number, seed: number): Prim[] => { const q = dado(seed); return l.flatMap((p, i) => [ell(p, [r * (0.8 + q() * 0.5), r * (0.6 + q() * 0.4), r * (0.8 + q() * 0.4)], i % 3 ? "#f4eeea" : "#dccfd0", 0.02)]); };

// ================================================================= Encrostado: marinheiro que o sal guardou. Levantou e voltou pro serviço
const encrostado = (): Def => {
  const c = "#a48c82", d = "#5c4850", l = "#d8c4b4", PAN = "#3f5a74", PAE = "#26384c", LI = "#d8ceb8";
  const lisa = (pts: number[][], k = 0.03, rel?: (t: number, a: number) => number, cor = c) => forma(pts, cor, k, { up: FR, rel, folga: 0.012 });
  const listra = (t: number) => (sin(t * 46) > 0.15 ? LI : "#8c3e3a");
  return biped({
    c, d, l, vestido: true, T: [0.225, 0.5, 0.155], leg: 0.52, lr: 0.075, arm: [0.62, 0.075, 0.056], hand: 0.08, neck: 0.075, hs: 1.24, voxel: 0.0165, fino: { 2: 0.55 }, scale: 1.24, verruga: 0, couro: 9, top: 1.5, garra: 0.02,
    pele: [c, d, l], tex: { [PAN]: 4, [LI]: 4 },
    head: (y) => [
      // cara chupada: maçã alta, bochecha funda, queixo pontudo
      lisa([[0, y - 0.13, 0.085, 0.036, 0.04, 0.045], [0, y - 0.075, 0.068, 0.068, 0.07, 0.075], [0, y + 0.0, 0.035, 0.1, 0.1, 0.1], [0, y + 0.07, 0.015, 0.112, 0.112, 0.118], [0, y + 0.15, 0.0, 0.108, 0.1, 0.12], [0, y + 0.215, -0.012, 0.075, 0.07, 0.085]], 0.03, soma(calo(0.3, 0.85, 0.12, 0.35, -0.024), calo(0.47, 0.8, 0.09, 0.3, 0.014))),
      ...brasa(0.044, 0.085, 0.112, 0.021, "#a8f0ff", { c: mistura(c, l, 0.25), d, l }, 0.35).map((p) => p), lisa([[0, y + 0.1, 0.115, 0.013, 0.016, 0.014], [0, y + 0.04, 0.142, 0.017, 0.02, 0.016], [0, y + 0.012, 0.136, 0.02, 0.014, 0.012]], 0.014, undefined, mistura(c, l, 0.3)),
      // boca aberta, seca, com poucos dentes
      carve(ell([0, y - 0.042, 0.14], [0.036, 0.022, 0.04], d), 0.008), paint(ell([0, y - 0.042, 0.13], [0.04, 0.026, 0.05], "#2a161a")), ...[-0.022, -0.004, 0.02].map((x, i) => cone([x, y - 0.024, 0.134], [x, y - 0.04 - (i % 2) * 0.006, 0.138], 0.0065, 0.004, IV, 0.001)), cone([0.01, y - 0.062, 0.134], [0.01, y - 0.048, 0.138], 0.0065, 0.004, IV, 0.001),
      // barba virou pingente de sal
      ...Array.from({ length: 9 }, (_, i) => { const u = (i / 8) * 2 - 1, L = 0.1 * (1 - 0.5 * u * u) + (i % 2) * 0.03; return cone([u * 0.075, y - 0.08 + u * u * 0.05, 0.105 - u * u * 0.05], [u * 0.078, y - 0.1 - L + u * u * 0.05, 0.112 - u * u * 0.05], 0.019, 0.003, i % 2 ? "#f4eeea" : "#d8ccd0", 0.008); }),
      // gorro de lã do porto, com a dobra
      lisa([[0, y + 0.13, -0.004, 0.122, 0.112, 0.132], [0, y + 0.185, -0.01, 0.12, 0.11, 0.128], [0.004, y + 0.245, -0.03, 0.09, 0.08, 0.1], [0.02, y + 0.28, -0.06, 0.045, 0.045, 0.05]], 0.008, (_t, a) => 0.0035 * sin(a * 26), "#9a4a34"), ring([0, y + 0.14, -0.008], 0.118, 0.02, "#b86a48", 0.004, { sz: 1.06 } as Partial<Prim>),
      // metade da cara o sal já tomou
      ...crosta([[-0.095, y + 0.09, 0.055], [-0.1, y + 0.03, 0.05], [-0.085, y - 0.02, 0.07], [-0.105, y + 0.05, 0.0], [-0.09, y + 0.12, 0.075]], 0.03, 4), ...cacho([-0.11, y + 0.13, 0.0], [-0.75, 0.6, 0.1], 5, 0.17, 0.028, 11),
    ],
    body: (g) => { const y0 = g.hip, y1 = g.sh, jaq = (dx: number) => forma([[0, y0 - 0.05, -0.004, g.W * 0.98, g.D * 1.16, g.D * 1.2], [0, y0 + 0.08, 0, g.W * 0.88, g.D * 1.02, g.D * 1.08], [0, y0 + 0.24, 0, g.W * 0.96, g.D * 1.06, g.D * 1.14], [0, y1 - 0.06, 0, g.W * 1.08, g.D * 1.08, g.D * 1.2], [0, y1 + 0.045, 0, g.W * 0.86, g.D * 0.84, g.D * 1.0], [0, y1 + 0.09, 0.01, g.W * 0.46, g.D * 0.56, g.D * 0.66]], PAN, 0.014, { up: FR, rel: (t, a) => 0.006 * sin(a * 5 + t * 7) - (abs(a) < dx * (0.5 + 0.7 * t) ? 0.014 : 0) + 0.004 * sin(t * 30) * (t < 0.3 ? 1 : 0), folga: 0.012, cor: (t, a) => (abs(a) < dx * (0.5 + 0.7 * t) ? listra(t) : abs(a) < dx * (0.5 + 0.7 * t) + 0.09 || t < 0.04 ? PAE : undefined) }); return [
      // japona aberta por cima da camisa listrada, puída na barra
      jaq(0.42), ...[0, 1, 2].map((i) => ell([g.W * 0.44, y1 - 0.1 - i * 0.1, g.D * 1.0], [0.014, 0.014, 0.01], "#d8b060", 0.002)), ring([0, y1 + 0.075, 0.018], 0.1, 0.026, PAE, 0.006, { sz: 0.92 } as Partial<Prim>), ...Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * 2 * PI; return cone([sin(a) * g.W * 0.94, y0 - 0.02, cos(a) * g.D * 1.12], [sin(a) * g.W * 1.0, y0 - 0.1 - (i % 3) * 0.03, cos(a) * g.D * 1.2], 0.05, 0.02, i % 2 ? PAN : PAE, 0.012, { sz: 0.6 } as Partial<Prim>); }),
      // cabo de amarrar passado no corpo, e o sal que tomou o ombro
      ...cinta(g, [[-g.W * 0.7, y1 + 0.02], [0, y0 + 0.24], [g.W * 0.72, y0 + 0.06]], 0.021, "#c8ae7c"), ...crosta([[-g.W * 0.9, y1 + 0.05, 0.03], [-g.W * 0.7, y1 + 0.085, -0.03], [-g.W * 1.02, y1 - 0.02, 0.06], [-g.W * 0.95, y1 + 0.02, -0.08], [-g.W * 0.8, y1 - 0.08, 0.13]], 0.055, 7), ...cacho([-g.W * 0.95, y1 + 0.07, -0.02], [-0.55, 0.9, -0.1], 7, 0.27, 0.042, 23), ...cacho([g.W * 0.2, y1 - 0.12, -g.D * 1.1], [0.2, 0.5, -0.9], 5, 0.2, 0.036, 31),
    ]; },
    arms: (s, _a, e, h) => [bracelete(e, h, -0.05, 0.42, 0.074, 0.07, PAN, 0.01), ring(entre(e, h, 0.42), 0.066, 0.015, PAE, 0.004), ...(s < 0 ? crosta([entre(e, h, 0.6), entre(e, h, 0.78)], 0.045, 13) : [])],
    legs: (_s, k, f) => [cone([k[0], k[1] + 0.02, k[2]], [f[0], f[1] + 0.12, f[2]], 0.082, 0.078, "#6a5a4a", 0.012), ring([f[0], f[1] + 0.12, f[2]], 0.078, 0.014, "#4a3c34", 0.004), ...crosta([[f[0], 0.06, 0.07], [f[0] + 0.04, 0.05, -0.04], [f[0] - 0.04, 0.05, 0.02]], 0.05, 17)],
    // pá de rapar salina
    R: (h) => [cone([h[0], h[1], h[2] - 0.34], [h[0], h[1], h[2] + 0.62], 0.021, 0.023, "#9a7650", 0.004), cone([h[0] - 0.07, h[1], h[2] - 0.35], [h[0] + 0.07, h[1], h[2] - 0.35], 0.018, 0.018, "#7a5a3a", 0.004), forma([[h[0], h[1], h[2] + 0.56, 0.05, 0.02, 0.02, 3], [h[0], h[1] - 0.01, h[2] + 0.68, 0.115, 0.016, 0.018, 3.2], [h[0], h[1], h[2] + 0.86, 0.13, 0.014, 0.016, 3.2], [h[0], h[1] + 0.02, h[2] + 0.92, 0.125, 0.008, 0.01, 3]], "#a87850", 0.006), ...crosta([[h[0] + 0.02, h[1] + 0.035, h[2] + 0.74], [h[0] - 0.05, h[1] + 0.03, h[2] + 0.8], [h[0] + 0.06, h[1] + 0.03, h[2] + 0.83]], 0.052, 19)],
    jeito: { modo: "bate", peso: 1, manias: ["ombro", "espia", "nuca"] },
  });
};

// ================================================================= Ferrão de Sal: lanceiro de cristal, com a lança no lugar do antebraço
const ROSA: Pau = { c: "#dcb8c6", d: "#8a5a78", l: "#fff0f4", rel: lapida, cor: corSal };
const ferrao = (): Def => arvore({ ...ROSA, bloco: true, quina: 2.3, T: [0.2, 0.52, 0.14], leg: 0.62, lr: 0.066, arm: [0.74, 0.078, 0.058], hand: 0.074, dedo: 1.25, sulcos: 7, neck: 0.05,
  tronco: [[-0.12, 0.6, 0.72, 0.7], [0.1, 0.5, 0.62, 0.6], [0.32, 0.56, 0.7, 0.7], [0.62, 0.96, 0.98, 0.98], [0.86, 1.12, 0.94, 1.08], [1.04, 0.72, 0.62, 0.8], [1.14, 0.34, 0.38, 0.44]] }, {
  scale: 1.36, voxel: 0.0165, hs: 1.12, top: 1.6, fino: { 2: 0.66 }, glow: "#1c0810", jeito: { modo: "vara", peso: 0.8, arma: true, manias: ["espia", "estala", "ombro"] },
  head: () => [
    // elmo sem dobradiça: crista alta, viseira funda e uma fresta acesa
    pe(ROSA, [[0, -0.13, 0.09, 0.03, 0.04, 0.04], [0, -0.07, 0.07, 0.07, 0.08, 0.075], [0, 0.03, 0.03, 0.105, 0.112, 0.11], [0, 0.13, 0.005, 0.108, 0.1, 0.12], [0, 0.22, -0.03, 0.07, 0.062, 0.095], [0, 0.29, -0.07, 0.025, 0.025, 0.04]], 6, 0.008, 0.2, 0.02),
    ...both((s) => [carve(forma([[0.012 * s, 0.06, 0.15, 0.012, 0.014, 0.014], [0.055 * s, 0.075, 0.135, 0.02, 0.02, 0.018], [0.1 * s, 0.105, 0.09, 0.01, 0.012, 0.012]], ROSA.d) as unknown as Prim, 0.006), paint(forma([[0.008 * s, 0.06, 0.13, 0.016, 0.02, 0.02], [0.055 * s, 0.075, 0.118, 0.026, 0.026, 0.024], [0.105 * s, 0.108, 0.075, 0.014, 0.016, 0.016]], "#3a1626") as unknown as Prim), forma([[0.02 * s, 0.06, 0.124, 0.006, 0.008, 0.008], [0.054 * s, 0.074, 0.118, 0.015, 0.014, 0.013], [0.088 * s, 0.096, 0.088, 0.006, 0.007, 0.007]], "#ff4a86", 0.001), paint(ell([0.05 * s, 0.074, 0.13], [0.024, 0.013, 0.03], "#ff4a86")), paint(ell([0.048 * s, 0.075, 0.136], [0.01, 0.007, 0.03], "#fff0f4"))]),
    ...ponta([0, 0.2, -0.02], [0, 0.47, -0.16], 0.045, 1), ...both((s) => [ponta([0.07 * s, 0.17, -0.02], [0.17 * s, 0.38, -0.13], 0.032, 0), ponta([0.09 * s, 0.09, -0.04], [0.23 * s, 0.22, -0.12], 0.026, 1)].flat()), ...ponta([0, 0.12, -0.09], [0, 0.26, -0.3], 0.036, 0),
  ],
  body: (g) => [
    // ombreira em leque de pontas; espinha de cristal nas costas; o miolo cor de vinho aparece no peito
    ...both((s) => [0, 1, 2].flatMap((i) => ponta([g.W * 0.8 * s, g.sh + 0.02, -0.02 + i * 0.03], [(g.W * 1.5 + i * 0.06) * s, g.sh + 0.26 - i * 0.11, -0.08 + i * 0.07], 0.05 - i * 0.008, i))), ...[0, 1, 2, 3].flatMap((i) => ponta([0, g.sh - 0.02 - i * 0.11, -g.D * 0.75], [0, g.sh + 0.12 - i * 0.1, -g.D * 1.9 + i * 0.03], 0.042 - i * 0.005, i)), carve(ell([0, g.sh - 0.17, g.D * 1.06], [0.05, 0.075, 0.05], ROSA.d), 0.01), paint(ell([0, g.sh - 0.17, g.D * 0.86], [0.06, 0.085, 0.07], "#6a1838")), ell([0, g.sh - 0.17, g.D * 0.82], [0.034, 0.055, 0.034], "#ff6a9a", 0.004), paint(ell([0, g.sh - 0.15, g.D * 0.9], [0.014, 0.022, 0.05], "#ffe0ea")),
  ],
  // o braço direito acaba numa lança: três faces, comprida, com o veneno escorrendo num sulco
  arms: (s, _a, e, h) => (s < 0 ? [forma([[...entre(e, h, 0.45), 0.075, 0.075, 0.075, 2.6], [h[0], h[1] - 0.02, h[2] + 0.12, 0.09, 0.085, 0.085, 2.6], [h[0], h[1] - 0.05, h[2] + 0.4, 0.062, 0.06, 0.06, 2.4], [h[0], h[1] - 0.06, h[2] + 0.98, 0.006, 0.006, 0.006, 2]], ROSA.c, 0.014, { rel: lapida(4, 0.006, 0.4), folga: 0.01, cor: (t, a) => (t > 0.42 && abs(a) < 0.35 ? "#ff5a90" : corSal(4, 0.4, ROSA)(t, a)) }), ...[0, 1, 2].flatMap((i) => ponta([h[0] + (i - 1) * 0.03, h[1] + 0.02, h[2] + 0.06], [h[0] + (i - 1) * 0.13, h[1] + 0.12 - abs(i - 1) * 0.05, h[2] + 0.02], 0.028, i))] : ponta(entre(e, h, 0.3), [e[0] + 0.12, e[1] + 0.03, e[2] - 0.2], 0.034, 0)),
  legs: (s, k, f) => [...ponta([k[0], k[1], k[2] + 0.04], [k[0] + 0.02 * s, k[1] + 0.16, k[2] + 0.12], 0.036, 0), ...[-0.4, 0, 0.4].flatMap((q, i) => ponta([f[0] + q * 0.08, 0.05, 0.05], [f[0] + q * 0.22, 0.03, 0.24 - abs(q) * 0.12], 0.036, i))],
});

// ================================================================= Diabrete Seco: secou no sol e ficou com raiva da água dos outros
const diabrete = (): Def => { const c = "#c9a07a", d = "#6e4a3c", l = "#f0dcb4"; return mais(biped({
  c, d, l, belly: 0.25, T: [0.15, 0.27, 0.115], leg: 0.27, lr: 0.046, arm: [0.44, 0.043, 0.034], hand: 0.06, garra: 0.045, neck: 0.085, hs: 1.5, voxel: 0.0138, fino: { 2: 0.55 }, verruga: 0, scale: 1.04, couro: 9, top: 0.98,
  head: (y) => [...demonio({ c, d, l, olho: 0.046 })(y),
    // chapéu de concha, amarrado com barbante de rede
    forma([[0, y + 0.2, 0.0, 0.03, 0.03, 0.03], [0, y + 0.215, -0.01, 0.17, 0.155, 0.16], [0, y + 0.265, -0.02, 0.135, 0.12, 0.13], [0, y + 0.32, -0.05, 0.05, 0.045, 0.05]], "#e8b8a4", 0.004, { up: FR, rel: (_t, a) => 0.01 * abs(sin(a * 6.5)), folga: 0.012, cor: (_t, a) => (abs(sin(a * 6.5)) < 0.22 ? "#a86a62" : undefined) }), ...both((s) => [cone([0.13 * s, y + 0.2, 0.03], [0.07 * s, y - 0.06, 0.09], 0.006, 0.006, "#e8dcc0", 0.002)])],
  body: (g) => [
    // costela à mostra, tanga de trapo de vela e lasca de sal nas costas
    ...[0, 1, 2].flatMap((i) => both((s) => [tubo([[0.02 * s, g.sh - 0.06 - i * 0.045, g.D * 1.0], [g.W * 0.7 * s, g.sh - 0.07 - i * 0.05, g.D * 0.74], [g.W * 0.98 * s, g.sh - 0.03 - i * 0.05, 0]], 4, () => 0.009, l, 0.012)].flat())), ring([0, g.hip + 0.04, 0], g.W * 0.9, 0.016, "#c8ae7c", 0.004, { sz: 0.85 } as Partial<Prim>), ...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 2 * PI; return cone([sin(a) * g.W * 0.88, g.hip + 0.03, cos(a) * g.D * 0.95], [sin(a) * g.W * 1.05, g.hip - 0.07 - (i % 3) * 0.025, cos(a) * g.D * 1.2], 0.036, 0.012, i % 2 ? "#e8e0cc" : "#b8ac98", 0.01); }),
    ...cacho([0, g.sh - 0.02, -g.D * 0.9], [0, 0.7, -0.7], 5, 0.15, 0.026, 41),
  ],
  // tridente? não: um arpão quebrado, quase do tamanho dele
  R: (h) => [cone([h[0], h[1], h[2] - 0.24], [h[0], h[1], h[2] + 0.34], 0.014, 0.015, "#8a6a48", 0.003), cone([h[0], h[1], h[2] + 0.32], [h[0], h[1], h[2] + 0.5], 0.026, 0.002, "#c8d2da", 0.002), cone([h[0], h[1] + 0.012, h[2] + 0.4], [h[0], h[1] + 0.055, h[2] + 0.32], 0.012, 0.002, "#c8d2da", 0.002), ring([h[0], h[1], h[2] + 0.31], 0.018, 0.008, "#e8dcc0", 0.002)],
  jeito: { modo: "bate", peso: 0.55, arma: true, manias: ["coca", "espia", "fareja", "nuca"] },
}), {}); };

// ================================================================= Viúva do Cais: o véu que ficou esperando na ponta do cais
const viuva = (): Def => {
  const c = "#c4d4de", d = "#7890a4", l = "#ffffff", X = "#2e3c50", r = dado(12);
  const braco = (s: number): Bone => { const a: V3 = [0.15 * s, 1.0, 0.03], q = curva([a, [0.3 * s, 0.9, 0.1], [0.32 * s, 0.86, 0.3], [0.2 * s, 0.95, 0.5]], 9); return { at: a, parent: 0, prims: [
    // manga comprida que abre no punho, e a mão fina saindo dela
    forma(q.map((v, i) => [...v, 0.05 + i * 0.005, 0.05 + i * 0.002, 0.05 + i * 0.016]), c, 0.02, { rel: (t, u) => 0.007 * sin(u * 5 + t * 8), folga: 0.01, cor: (t, u) => (t > 0.985 ? X : t > 0.9 ? l : sin(u * 5 + t * 8) < -0.8 ? d : undefined) }), paint(ell([q[9][0], q[9][1] - 0.06, q[9][2] + 0.075], [0.06, 0.1, 0.05], X)),
    ...tubo([[q[8][0], q[8][1] + 0.01, q[8][2]], [q[9][0], q[9][1] + 0.01, q[9][2] + 0.06]], 2, () => 0.036, "#f0e4e0", 0.01), ...[-1, 0, 1, 2].flatMap((i) => tubo([[q[9][0] + i * 0.016 * s, 0.955, 0.555], [q[9][0] + i * 0.03 * s, 0.965, 0.63], [q[9][0] + i * 0.034 * s, 0.92, 0.69]], 4, (t) => 0.02 * (1 - 0.68 * t), "#f0e4e0", 0.004)),
    ...(s < 0 ? [cone([q[9][0], 0.93, 0.6], [q[9][0], 0.82, 0.62], 0.005, 0.005, "#c8a050", 0.001), cone([q[9][0], 0.82, 0.62], [q[9][0], 0.79, 0.62], 0.02, 0.06, "#c8a050", 0.002), cone([q[9][0], 0.79, 0.62], [q[9][0], 0.65, 0.62], 0.052, 0.052, "#ffd890", 0.001, RETO), paint(cone([q[9][0], 0.77, 0.62], [q[9][0], 0.67, 0.62], 0.1, 0.1, "#ffe8b0", 0)), ...[0, 1, 2, 3].map((i) => cone([q[9][0] + sin(i * 1.57) * 0.052, 0.79, 0.62 + cos(i * 1.57) * 0.052], [q[9][0] + sin(i * 1.57) * 0.052, 0.65, 0.62 + cos(i * 1.57) * 0.052], 0.006, 0.006, "#a87a34", 0)), cone([q[9][0], 0.65, 0.62], [q[9][0], 0.62, 0.62], 0.062, 0.05, "#c8a050", 0.002)] : []),
  ] }; };
  const pano = (t: number, a: number) => 0.022 * sin(a * 7 + 1.4 * sin(t * 4)) * (1 - 0.6 * t);
  // cauda do vestido: segundo pedaço, que atrasa
  const cauda: Bone = { at: [0, 0.5, -0.06], parent: 0, prims: [forma([[0, 0.06, -0.72, 0.05, 0.02, 0.02], [0, 0.1, -0.5, 0.2, 0.05, 0.05], [0, 0.2, -0.28, 0.27, 0.1, 0.12], [0, 0.42, -0.1, 0.2, 0.12, 0.16], [0, 0.58, -0.04, 0.13, 0.08, 0.1]], c, 0.03, { rel: (t, a) => 0.018 * sin(a * 8 + t * 5), folga: 0.025, cor: (t, a) => (t < 0.05 ? l : sin(a * 8 + t * 5) < -0.75 ? d : undefined) }), ...Array.from({ length: 9 }, (_, i) => { const u = i / 8 - 0.5; return cone([u * 0.42, 0.09, -0.5 - (0.25 - u * u) * 0.6], [u * 0.5, 0.03, -0.62 - (0.25 - u * u) * 0.9], 0.03, 0.004, i % 2 ? l : c, 0.012); })] };
  return thing([
    // vestido molhado que secou no corpo: cintura fina, barra pesada de sal, sem pé nenhum
    forma([[0, 0.05, 0.02, 0.29, 0.25, 0.25], [0, 0.16, 0.01, 0.26, 0.22, 0.24], [0, 0.4, 0, 0.18, 0.16, 0.17], [0, 0.66, 0.0, 0.118, 0.1, 0.105], [0, 0.86, 0.0, 0.15, 0.118, 0.115], [0, 1.0, 0.0, 0.158, 0.1, 0.11], [0, 1.07, 0.015, 0.075, 0.065, 0.07], [0, 1.14, 0.03, 0.052, 0.05, 0.055]], c, 0.02, { up: FR, rel: (t, a) => pano(t, a) * (t < 0.5 ? 1 : 0.35), folga: 0.028, cor: (t, a) => { const q = sin(a * 7 + 1.4 * sin(t * 4)); return t < 0.05 || (t < 0.22 && q > 0.55) ? l : t < 0.62 && q < -0.72 ? d : t > 0.5 && t < 0.56 ? X : undefined; } }), ...crosta(Array.from({ length: 14 }, (_, i): V3 => { const a = (i / 14) * 2 * PI; return [sin(a) * 0.29, 0.05 + r() * 0.05, cos(a) * 0.25]; }), 0.045, 5),
    // rosto de estátua, calmo, com sal escorrido do olho
    forma([[0, 1.1, 0.075, 0.03, 0.034, 0.03], [0, 1.15, 0.07, 0.062, 0.066, 0.06], [0, 1.22, 0.055, 0.082, 0.082, 0.08], [0, 1.3, 0.04, 0.08, 0.074, 0.085], [0, 1.36, 0.02, 0.05, 0.05, 0.06]], "#ece2de", 0.02, { up: FR, rel: calo(0.36, 0.8, 0.12, 0.3, -0.008), folga: 0.004 }), forma([[0, 1.27, 0.115, 0.009, 0.012, 0.01], [0, 1.215, 0.142, 0.012, 0.014, 0.012], [0, 1.2, 0.137, 0.014, 0.01, 0.01]], "#f4ece8", 0.01, { up: FR }),
    ...both((s) => [paint(ell([0.034 * s, 1.247, 0.13], [0.024, 0.015, 0.03], X)), forma([[0.014 * s, 1.244, 0.126, 0.004, 0.005, 0.005], [0.034 * s, 1.249, 0.124, 0.013, 0.01, 0.01], [0.056 * s, 1.244, 0.106, 0.004, 0.005, 0.005]], "#9ae8ff", 0.001), paint(ell([0.034 * s, 1.249, 0.135], [0.013, 0.008, 0.03], "#e4fbff")), forma([[0.012 * s, 1.272, 0.124, 0.005, 0.005, 0.005], [0.036 * s, 1.282, 0.119, 0.007, 0.006, 0.006], [0.062 * s, 1.268, 0.096, 0.004, 0.005, 0.005]], "#a8b4c0", 0.004), paint(cone([0.036 * s, 1.235, 0.13], [0.042 * s, 1.16, 0.125], 0.006, 0.009, l, 0)), cone([0.042 * s, 1.17, 0.108], [0.044 * s, 1.1, 0.1], 0.007, 0.002, l, 0.004)]),
    paint(forma([[-0.026, 1.166, 0.13, 0.006, 0.005, 0.005], [0, 1.163, 0.14, 0.012, 0.008, 0.009], [0.026, 1.166, 0.13, 0.006, 0.005, 0.005]], "#8a5a68") as unknown as Prim),
    // o véu: por cima da cabeça, aberto na frente, caindo pelos ombros
    forma([[0, 0.84, -0.15, 0.2, 0.06, 0.05], [0, 1.02, -0.1, 0.175, 0.1, 0.07], [0, 1.2, -0.035, 0.125, 0.09, 0.085], [0, 1.33, -0.005, 0.112, 0.085, 0.09], [0, 1.415, -0.01, 0.062, 0.05, 0.055]], c, 0.012, { up: FR, rel: (t, a) => 0.009 * sin(a * 9 + t * 6) * (1 - t * 0.7), folga: 0.012, cor: (t, a) => (sin(a * 9 + t * 6) < -0.82 ? d : t < 0.04 ? l : undefined) }), ...both((s) => [tubo([[0.02 * s, 1.405, 0.055], [0.088 * s, 1.34, 0.082], [0.108 * s, 1.22, 0.07], [0.12 * s, 1.08, 0.06], [0.15 * s, 0.9, 0.05]], 9, (t) => 0.021 - 0.004 * t, l, 0.012)].flat()),
    // grinalda de flor de sal
    ...Array.from({ length: 7 }, (_, i) => { const u = i / 6 - 0.5; return [ell([u * 0.2, 1.425 - u * u * 0.32, 0.055 - abs(u) * 0.05], [0.02, 0.017, 0.018], i % 2 ? "#ffd8e4" : l, 0.003), ell([u * 0.2, 1.43 - u * u * 0.32, 0.072 - abs(u) * 0.05], [0.007, 0.007, 0.007], "#e8b860", 0)]; }).flat(),
  ], "flutua", { cy: 0.7, top: 1.45, mole: true, scale: 1.28, voxel: 0.0148, alpha: 0.95, glow: "#0a1420", more: [braco(1), braco(-1), cauda], extra: ({ t, B, run, st, s: seg, root, J }, w, h) => {
    // morre como tinha que ser: ajoelha, o vestido abre no chão e ela se desfaz em sal
    if (st === "dead") { const q = seg ?? 0, a = sm(q / 0.5), e = sm((q - 0.45) / 0.7); root.position.set(0, -0.5 * a - 0.42 * e, 0), B[0].scale.set(1 + 0.12 * a + 0.5 * e, 1 - 0.18 * a - 0.62 * e, 1 + 0.12 * a + 0.5 * e); E(B[0], 0.08 * a, 0, 0); if (J) E(B[J.c1], 0.22 * a, 0, 0), E(B[J.c2], 0.55 * a, 0.2 * a, 0); E(B[1], 0.9 * a, 0, 0.25 * a), E(B[2], 0.9 * a, 0, -0.25 * a), E(B[3], -0.25 * a, 0, 0); return; }
    E(B[1], 0.1 * sin(t * 1.5) - 0.75 * w - 0.55 * h + 0.35 * run, 0.35 * w - 0.4 * h, 0.06 * sin(t * 1.2) + 0.3 * w), E(B[2], 0.16 + 0.08 * sin(t * 1.5 + 1) - 0.6 * w - 0.6 * h, -0.35 * w + 0.4 * h, -0.06 * sin(t * 1.2) - 0.3 * w), E(B[3], 0.1 * sin(t * 1.9 - 1) + 0.22 * run - 0.12 * h, 0.16 * sin(t * 1.3), 0);
  } });
};

// ================================================================= Olho de Vidro: boia de rede. Passou cem anos olhando a maré, e a maré foi embora
const olho = (): Def => {
  const V = "#5ab8a8", VL = "#c8fff0", VD = "#1e5a58", CD = "#b89a64", CDD = "#7a6038", R = 0.36, cy = 0.62;
  const P = (a: number, b: number, k = 1): V3 => [sin(a) * cos(b) * R * k, cy + sin(b) * R * k, cos(a) * cos(b) * R * k];
  const corda = (l: V3[], r = 0.017): Prim[] => l.slice(1).map((b, i) => cone(l[i], b, r, r, i % 2 ? CD : mistura(CD, CDD, 0.35), 0.006));
  // malha da rede em losango, com nó em cada cruzada; na frente ela rasgou, e é por ali que ele olha
  const rede: Prim[] = [];
  for (let i = 0; i < 8; i++) for (const s of [1, -1]) { const l: V3[] = []; for (let k = 0; k <= 9; k++) { const b = 1.25 - k * 0.28, a = (i / 8) * 2 * PI + s * k * 0.2, na = Math.atan2(sin(a), cos(a)); if (abs(na) < 0.82 - abs(b - 0.05) * 0.35 && abs(b - 0.05) < 0.78) { if (l.length > 1) rede.push(...corda(l.splice(0))); l.length = 0; continue; } l.push(P(a, b, 1.03)); if (s > 0 && k % 2) rede.push(ell(P(a, b, 1.05), [0.027, 0.027, 0.027], CDD, 0.006)); } if (l.length > 1) rede.push(...corda(l)); }
  const palp = (s: number): Bone => ({ at: [0, cy, 0], parent: 0, prims: [forma(Array.from({ length: 7 }, (_, i) => { const a = -0.86 + (i / 6) * 1.72, q = 0.52 - abs(i - 3) * 0.07; return [...P(a, s * q, 1.04), 0.03, 0.045, 0.03]; }), s > 0 ? "#d8b478" : "#a88452", 0.01, { rel: (t) => 0.004 * sin(t * 60), folga: 0.005 })] });
  const cabo = (x: number, z: number, L: number, k: number): Bone => ({ at: [x, cy - R * 0.92, z], parent: 0, prims: [...tubo([[x, cy - R * 0.9, z], [x * 1.6, cy - R - L * 0.5, z * 1.4 - 0.02], [x * 1.1, cy - R - L, z * 1.2 - 0.08]], 6, () => 0.014, CD, 0.006), ...(k ? [cone([x * 1.5, cy - R - L * 0.42, z * 1.4 - 0.02], [x * 1.55, cy - R - L * 0.64, z * 1.4 - 0.03], 0.04, 0.04, k > 1 ? "#d8603a" : "#e8d0a0", 0.006, RETO)] : [ell([x * 1.1, cy - R - L, z * 1.2 - 0.08], [0.03, 0.04, 0.03], CDD, 0.008)])] });
  return thing([
    ell([0, cy, 0], [R, R, R], V, 0.004), ...both((s) => [paint(ell(P(0.9 * s, 0.7), [0.085, 0.05, 0.1], VL))]), paint(ell(P(-2.4, -0.5), [0.3, 0.24, 0.3], VD)), paint(ell(P(2.2, 0.9), [0.07, 0.04, 0.09], VL)), paint(ell([0, cy - R, 0], [R, R * 0.42, R], VD)),
    // o olho dentro do vidro: branco turvo, íris em raios, pupila deitada feito linha d'água
    paint(ell([0, cy + 0.01, R], [0.245, 0.2, 0.16], "#f4f4e0")), paint(ell([0, cy + 0.01, R], [0.15, 0.15, 0.12], "#d86a1e")), ...Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 2 * PI; return paint(cone([sin(a) * 0.06, cy + 0.01 + cos(a) * 0.06, R + 0.02], [sin(a) * 0.128, cy + 0.01 + cos(a) * 0.128, R], 0.012, 0.005, "#ffd05a", 0)); }), paint(ell([0, cy + 0.01, R + 0.02], [0.082, 0.034, 0.08], "#14100c")), paint(ell([0.065, cy + 0.085, R], [0.032, 0.026, 0.09], "#ffffff")), paint(ell([-0.07, cy - 0.06, R], [0.016, 0.013, 0.09], "#ffffff")), ...[[-0.2, 0.06], [0.2, -0.05], [-0.17, -0.1], [0.19, 0.09]].map(([x, y]) => paint(cone([x, cy + y, R * 0.8], [x * 0.72, cy + y * 0.6, R * 0.95], 0.007, 0.003, "#c84a3a", 0))),
    ...rede, ...corda(Array.from({ length: 25 }, (_, i) => P((i / 24) * 2 * PI, 1.2, 1.04)), 0.024), ell([0, cy + R * 1.04, 0], [0.07, 0.05, 0.07], CDD, 0.02), ...tubo([[0, cy + R, 0], [0.03, cy + R + 0.16, -0.05], [-0.03, cy + R + 0.24, -0.16], [0.02, cy + R + 0.13, -0.24]], 9, () => 0.02, CD, 0.008), ...cacho([-0.2, cy + R * 0.82, -0.1], [-0.6, 0.8, -0.1], 6, 0.17, 0.03, 9), ...cacho([0.12, cy - R * 0.9, -0.08], [0.2, -0.9, -0.1], 4, 0.14, 0.028, 15),
  ], "flutua", { cy, top: 1.15, scale: 1.24, voxel: 0.0148, glow: "#04181a", more: [palp(1), palp(-1), cabo(0.12, 0.05, 0.3, 1), cabo(-0.13, 0.02, 0.36, 2), cabo(0.0, -0.12, 0.26, 0), cabo(0.05, 0.14, 0.2, 0)],
    // pisca quando quer; arregala antes de atirar; morre com a tampa fechando
    extra: ({ t, B, st, s: seg }, w, h) => { const pi = (t * 0.27) % 1, pisca = pi < 0.045 ? sin((pi / 0.045) * PI) : 0, f = st === "dead" ? 0.62 * sm((seg ?? 0) / 0.4) : max(pisca * 0.55, 0.1 + 0.3 * h) - 0.32 * w; E(B[1], f, 0, 0), E(B[2], -f * 0.8, 0, 0); for (let i = 0; i < 4; i++) E(B[3 + i], 0.18 * sin(t * 1.7 + i * 1.8) - 0.4 * w + 0.7 * h, 0, 0.16 * sin(t * 1.4 + i * 2.3)); } });
};

// ================================================================= Golem de Sal: pilha da Coroa que cansou de esperar o navio
const golemSal = (): Def => arvore({ ...SAL, bloco: true, quina: 2.9, T: [0.36, 0.64, 0.27], leg: 0.4, lr: 0.125, arm: [0.9, 0.14, 0.135], hand: 0.15, dedo: 0.8, sulcos: 7, neck: 0.12,
  tronco: [[-0.12, 0.72, 0.8, 0.8], [0.1, 0.78, 0.88, 0.86], [0.36, 0.84, 0.94, 0.92], [0.7, 1.1, 1.02, 1.04], [0.96, 1.12, 0.96, 1.08], [1.12, 0.8, 0.74, 0.88], [1.22, 0.42, 0.44, 0.52]] }, {
  scale: 1.38, voxel: 0.0205, hs: 1.12, top: 1.5, fino: { 2: 0.68 }, glow: "#100a0c", jeito: { modo: "punho", peso: 1.6, manias: ["estala", "ombro"] },
  head: () => [
    pe(SAL, [[0, -0.12, 0.09, 0.09, 0.08, 0.06], [0, -0.05, 0.075, 0.135, 0.13, 0.11], [0, 0.05, 0.04, 0.142, 0.14, 0.135], [0, 0.14, 0.02, 0.118, 0.11, 0.12], [0, 0.2, 0.0, 0.07, 0.07, 0.08]], 6, 0.01, 0.5, 0.02),
    // testa em aba, dois buracos com o rosa da salmoura aceso lá dentro, boca de lasca
    forma([[-0.13, 0.1, 0.11, 0.03, 0.034, 0.026, 3], [0, 0.085, 0.17, 0.05, 0.04, 0.03, 3], [0.13, 0.1, 0.11, 0.03, 0.034, 0.026, 3]], SAL.l, 0.01), ...both((s) => [carve(ell([0.06 * s, 0.035, 0.18], [0.04, 0.026, 0.04], SAL.d), 0.008), paint(ell([0.06 * s, 0.035, 0.16], [0.05, 0.034, 0.05], "#4a2434")), ell([0.06 * s, 0.032, 0.142], [0.026, 0.019, 0.02], "#ff7a9a", 0.001), paint(ell([0.06 * s, 0.032, 0.16], [0.027, 0.02, 0.03], "#ff7a9a")), paint(ell([0.057 * s, 0.034, 0.165], [0.011, 0.01, 0.03], "#ffe8ee"))]),
    carve(forma([[-0.085, -0.05, 0.16, 0.014, 0.012, 0.012], [0, -0.062, 0.2, 0.02, 0.016, 0.016], [0.085, -0.05, 0.16, 0.014, 0.012, 0.012]], SAL.d) as unknown as Prim, 0.006), paint(forma([[-0.09, -0.05, 0.14, 0.02, 0.018, 0.018], [0, -0.062, 0.18, 0.03, 0.022, 0.022], [0.09, -0.05, 0.14, 0.02, 0.018, 0.018]], "#4a2434") as unknown as Prim), ...[-0.05, -0.018, 0.02, 0.052].map((x, i) => cone([x, -0.04 - (i % 2) * 0.03, 0.178 - x * x * 4], [x, -0.062, 0.186 - x * x * 4], 0.013, 0.004, "#ffffff", 0.002)),
    ...cacho([0.0, 0.18, -0.02], [0.0, 1, -0.2], 7, 0.2, 0.042, 51),
  ],
  body: (g) => [
    // ombro de monte de sal, com a pá que esqueceram nele e a bandeirinha da Coroa
    ...both((s) => [ell([g.W * 0.95 * s, g.sh + 0.05, -0.02], [0.19, 0.13, 0.19], "#f4eeea", 0.05), ell([g.W * 0.8 * s, g.sh + 0.14, -0.03], [0.12, 0.09, 0.12], "#ffffff", 0.05)]), ...cacho([-g.W * 1.0, g.sh + 0.12, -0.06], [-0.5, 0.9, -0.1], 6, 0.32, 0.062, 61), ...cacho([g.W * 0.5, g.sh - 0.05, -g.D * 1.0], [0.3, 0.6, -0.8], 6, 0.28, 0.055, 63),
    cone([g.W * 0.72, g.sh + 0.1, -0.06], [g.W * 1.06, g.sh + 0.62, -0.16], 0.022, 0.02, "#9a7650", 0.004), cone([g.W * 1.0, g.sh + 0.64, -0.16], [g.W * 1.13, g.sh + 0.61, -0.16], 0.02, 0.02, "#7a5a3a", 0.004),
    // rachadura cor-de-rosa no peito
    ...[[[-0.02, -0.02], [-0.1, -0.13], [-0.05, -0.23], [-0.13, -0.34]], [[-0.1, -0.13], [-0.2, -0.16]], [[-0.05, -0.23], [0.07, -0.29], [0.05, -0.37]]].flatMap((l) => l.slice(1).map((q, i) => { const a = g.em(l[i][0], g.sh + l[i][1]), b = g.em(q[0], g.sh + q[1]); return paint(cone(a, b, 0.017, 0.012, "#ff9ab4", 0)); })),
  ],
  arms: (s, _a, e, h) => cacho(entre(e, h, 0.35), [0.9 * s, 0.35, -0.2], 5, 0.2, 0.046, 70 + s),
});

// ================================================================= A Rainha do Sal: pediu que ninguém mais fosse embora. O mar obedeceu
const rainha = (): Def => {
  const c = "#e6d4d6", d = "#a07e90", l = "#fff6f4", VE = "#cfe0e6", VED = "#7a9cae", AG = "#4a8a9a", r = dado(44);
  const lis = (pts: number[][], cor = c, k = 0.02, rel?: (t: number, a: number) => number) => forma(pts, cor, k, { up: FR, rel, folga: 0.01 });
  const onda = (t: number, a: number) => sin(a * 6 + 2.2 * sin(t * 5));
  const b = biped({
    c, d, l, liso: true, vestido: true, T: [0.27, 0.62, 0.19], leg: 0.98, lr: 0.09, arm: [0.94, 0.082, 0.056], hand: 0.095, neck: 0.03, hs: 1.12, voxel: 0.0215, fino: { 2: 0.55, 4: 0.75, 6: 0.75 }, scale: 1.86, top: 2.35, glow: "#120a10", mode: "bate",
    head: () => mvAll([
      // rosto comprido e calmo, com uma racha fina de cima a baixo; o olho de quem não dorme desde aquela noite
      lis([[0, -0.15, 0.075, 0.03, 0.034, 0.032], [0, -0.1, 0.07, 0.062, 0.066, 0.062], [0, -0.02, 0.05, 0.094, 0.094, 0.09], [0, 0.08, 0.028, 0.1, 0.092, 0.1], [0, 0.17, 0.004, 0.078, 0.068, 0.088], [0, 0.22, -0.02, 0.04, 0.036, 0.05]], "#f0e2de", 0.02, soma(calo(0.32, 0.8, 0.1, 0.28, -0.012), calo(0.45, 0.75, 0.08, 0.25, 0.008))), lis([[0, 0.05, 0.112, 0.011, 0.014, 0.012], [0, -0.012, 0.146, 0.015, 0.018, 0.014], [0, -0.034, 0.14, 0.018, 0.012, 0.012]], "#f8ece8", 0.012),
      ...both((s) => [paint(ell([0.042 * s, 0.028, 0.128], [0.031, 0.02, 0.03], "#3a2434")), forma([[0.016 * s, 0.022, 0.122, 0.005, 0.006, 0.006], [0.042 * s, 0.03, 0.121, 0.017, 0.013, 0.012], [0.071 * s, 0.026, 0.1, 0.005, 0.006, 0.006]], "#ff5a8a", 0.001), paint(ell([0.042 * s, 0.03, 0.132], [0.018, 0.012, 0.03], "#ff5a8a")), paint(ell([0.041 * s, 0.032, 0.138], [0.007, 0.009, 0.03], "#fff0f4")), forma([[0.014 * s, 0.054, 0.126, 0.006, 0.007, 0.006], [0.044 * s, 0.07, 0.12, 0.009, 0.008, 0.007], [0.08 * s, 0.062, 0.092, 0.004, 0.006, 0.006]], "#a8808e", 0.004), paint(cone([0.046 * s, 0.012, 0.128], [0.052 * s, -0.1, 0.11], 0.006, 0.012, "#ffffff", 0))]),
      paint(forma([[-0.032, -0.072, 0.115, 0.006, 0.005, 0.005], [0, -0.075, 0.132, 0.014, 0.01, 0.011], [0.032, -0.072, 0.115, 0.006, 0.005, 0.005]], "#b0405e") as unknown as Prim), paint(cone([0.02, 0.2, 0.07], [0.01, 0.12, 0.12], 0.004, 0.005, "#a87a94", 0)), paint(cone([0.01, 0.12, 0.12], [0.03, 0.075, 0.125], 0.005, 0.003, "#a87a94", 0)),
      // cabelo: uma onda que quebrou pra trás e congelou na hora
      lis([[0, 0.0, -0.075, 0.115, 0.05, 0.075], [0, 0.12, -0.05, 0.128, 0.09, 0.1], [0, 0.23, -0.05, 0.1, 0.08, 0.1], [0, 0.27, -0.08, 0.05, 0.05, 0.06]], VE, 0.02, (t, a) => 0.008 * sin(a * 9 + t * 4)), ...Array.from({ length: 13 }, (_, i) => { const u = i / 12 - 0.5, L = 0.62 + r() * 0.2 - abs(u) * 0.3; return tubo([[u * 0.22, 0.16 - u * u * 0.2, -0.08], [u * 0.36, 0.05, -0.19 - r() * 0.04], [u * 0.46, -L * 0.6, -0.2], [u * 0.62, -L, -0.3 - r() * 0.06], [u * 0.7, -L + 0.05, -0.4]], 9, (t) => 0.036 * (1 - 0.75 * t) + 0.004, i % 3 === 0 ? "#ffffff" : i % 3 === 1 ? VE : VED, 0.016); }).flat(),
      // coroa: a crista da maré, em cristal
      ring([0, 0.165, -0.004], 0.106, 0.018, "#d8b46a", 0.003, { sz: 1.02 } as Partial<Prim>), ...Array.from({ length: 11 }, (_, i) => { const a = -1.9 + (i / 10) * 3.8, L = 0.3 - abs(i - 5) * 0.026 + (i % 2) * 0.06; return ponta([sin(a) * 0.1, 0.165, cos(a) * 0.1 - 0.004], [sin(a) * 0.2, 0.165 + L, cos(a) * 0.17 - 0.05], 0.022, i); }).flat(), ell([0, 0.172, 0.112], [0.022, 0.028, 0.014], "#ff5a8a", 0.002),
    ], [0, 0.11, 0.02]),
    body: (g) => [
      // corpete lapidado, pescoço comprido, gola de leque como espuma
      lis([[0, g.sh + 0.02, 0, 0.1, 0.09, 0.09], [0, g.sh + 0.13, 0.012, 0.062, 0.062, 0.066], [0, g.sh + 0.3, 0.03, 0.054, 0.056, 0.06]], c, 0.02),
      forma([[0, g.hip - 0.05, 0, g.W * 0.8, g.D * 0.88, g.D * 0.92], [0, g.hip + 0.14, 0.004, g.W * 0.8, g.D * 0.98, g.D * 0.98], [0, g.hip + 0.33, 0.012, g.W * 0.92, g.D * 1.1, g.D * 1.02], [0, g.sh - 0.05, 0.004, g.W * 1.08, g.D * 1.06, g.D * 1.08], [0, g.sh + 0.05, 0, g.W * 0.84, g.D * 0.76, g.D * 0.86], [0, g.sh + 0.11, 0.006, g.W * 0.36, g.D * 0.46, g.D * 0.5]], "#5a98a8", 0.012, { up: FR, rel: (t, a) => 0.007 * sin(a * 7) + (abs(a) < 0.5 - 0.42 * t ? 0.008 : 0), folga: 0.018, cor: (t, a) => (t > 0.965 ? "#ffffff" : abs(a) < 0.5 - 0.42 * t ? (sin(t * 60) > 0.8 ? "#ffffff" : "#dceaec") : sin(a * 7) < -0.8 ? "#3a7080" : sin(a * 7) > 0.9 ? "#8ac4cc" : undefined) }),
      ...[0, 1, 2].map((i) => ell([0, g.hip + 0.1 + i * 0.1, g.D * (0.84 + i * 0.13)], [0.022, 0.026, 0.014], i % 2 ? "#ff8aac" : "#ff5a8a", 0.003)),
      ...Array.from({ length: 15 }, (_, i) => { const a = -2.2 + (i / 14) * 4.4, L = 0.34 - abs(i - 7) * 0.014; return cone([sin(a) * 0.12, g.sh + 0.08, -cos(a) * 0.1 - 0.02], [sin(a) * (0.16 + L * 0.72), g.sh + 0.1 + L * 0.85, -cos(a) * (0.12 + L * 0.5) - 0.04], 0.036, 0.013, i % 2 ? "#ffffff" : VE, 0.01, { sz: 0.55 } as Partial<Prim>); }),
      ...both((s) => cacho([g.W * 0.95 * s, g.sh + 0.05, -0.03], [0.75 * s, 0.75, -0.2], 7, 0.32, 0.05, 80 + s)), ...cinta({ ...g, em: (x, y, tras) => { const q = g.em(x, y, tras); return [q[0], q[1], max(q[2], g.D * 1.12)]; } }, [[-g.W * 0.5, g.sh - 0.02], [0, g.sh - 0.14], [g.W * 0.5, g.sh - 0.02]], 0.01, "#d8b46a"),
    ],
    arms: (s, a, e, h) => [bracelete(e, h, 0.52, 0.86, 0.072, 0.066, "#d8b46a", 0.003), ...[0.5, 0.88].map((t) => ring(entre(e, h, t), 0.066, 0.012, "#f0d490", 0.002)),
      // manga aberta, pano de água
      forma([[...entre(a, e, 0.75), 0.075, 0.08, 0.08], [e[0], e[1] - 0.02, e[2] - 0.02, 0.095, 0.1, 0.1], [e[0] + 0.02 * s, e[1] - 0.2, e[2] - 0.1, 0.12, 0.06, 0.07], [e[0] + 0.05 * s, e[1] - 0.44, e[2] - 0.17, 0.09, 0.03, 0.04]], VE, 0.02, { up: FR, rel: (t, u) => 0.008 * sin(u * 6 + t * 4), folga: 0.01, cor: (t, u) => (t > 0.93 ? "#ffffff" : sin(u * 6 + t * 4) < -0.75 ? VED : undefined) })],
    // a âncora do último barco. Foi ela quem segurou
    R: (h) => { const z = h[2], y = h[1], x = h[0], F = "#5a6878", FL = "#98a8b8", br = curva([[x - 0.42, y, z + 0.86], [x - 0.33, y, z + 1.12], [x, y, z + 1.26], [x + 0.33, y, z + 1.12], [x + 0.42, y, z + 0.86]], 14); return [
      cone([x, y, z - 0.42], [x, y, z + 1.2], 0.034, 0.05, F, 0.006), ring([x, y, z - 0.5], 0.001, 0.001, F, 0), ...Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 2 * PI, u = ((i + 1) / 14) * 2 * PI; return cone([x + cos(a) * 0.1, y, z - 0.52 + sin(a) * 0.1], [x + cos(u) * 0.1, y, z - 0.52 + sin(u) * 0.1], 0.024, 0.024, FL, 0.004); }), cone([x - 0.24, y, z - 0.28], [x + 0.24, y, z - 0.28], 0.03, 0.03, "#8a6a48", 0.004), ...[-0.24, 0.24].map((q) => ell([x + q, y, z - 0.28], [0.045, 0.045, 0.045], "#6a4e34", 0.006)),
      ...br.slice(1).map((q, i) => cone(br[i], q, 0.034 + 0.022 * sin((i / 14) * PI), 0.034 + 0.022 * sin(((i + 1) / 14) * PI), F, 0.008)), ...[-1, 1].flatMap((s) => [cone([x + 0.42 * s, y, z + 0.88], [x + 0.44 * s, y, z + 0.68], 0.075, 0.004, FL, 0.006), cone([x + 0.42 * s, y, z + 0.9], [x + 0.27 * s, y, z + 0.84], 0.05, 0.01, FL, 0.01)]),
      ...cacho([x + 0.02, y + 0.04, z + 1.16], [0.1, 0.9, 0.3], 8, 0.3, 0.056, 91), ...cacho([x - 0.3, y + 0.03, z + 1.04], [-0.6, 0.7, 0.3], 5, 0.22, 0.042, 93), ...cacho([x + 0.32, y, z + 1.02], [0.6, 0.6, 0.2], 5, 0.2, 0.04, 95), ...crosta([[x, y + 0.03, z + 0.5], [x + 0.02, y + 0.03, z + 0.7], [x - 0.02, y - 0.03, z + 0.6]], 0.055, 97), ...tubo([[x, y, z - 0.62], [x + 0.05, y - 0.16, z - 0.74], [x + 0.02, y - 0.36, z - 0.7], [x + 0.1, y - 0.54, z - 0.62]], 10, (t) => 0.02 + 0.012 * abs(sin(t * 31)), FL, 0.004),
    ]; },
    jeito: { modo: "bate", peso: 1.35, arma: true, manias: ["ombro", "espia"] },
  });
  // a saia é o mar: três ondas, uma por cima da outra, com espuma na barra. Não tem perna: ela vem deslizando
  const y0 = 0.98, saia = (yb: number, w: number, z: number, cor: string, cl: string, fase: number) => forma([[0, yb, z, w, w * 0.86, w * 1.02], [0, yb + (y0 - yb) * 0.28, z * 0.8, w * 0.92, w * 0.78, w * 0.9], [0, yb + (y0 - yb) * 0.66, z * 0.3, w * 0.56, w * 0.5, w * 0.54], [0, y0 + 0.05, 0, 0.17, 0.145, 0.15]], cor, 0.02, { up: FR, rel: (t, a) => 0.034 * onda(t + fase, a) * (1 - t) + 0.02 * max(0, 1 - t * 16) * (1 + sin(a * 19)), folga: 0.06, cor: (t, a) => (t < 0.055 + 0.03 * sin(a * 11 + fase) ? "#ffffff" : onda(t + fase, a) > 0.72 ? cl : onda(t + fase, a) < -0.8 ? mistura(cor, "#2a5a6e", 0.35) : undefined) });
  b.bones[0].prims = [saia(0.04, 0.52, -0.05, AG, "#8ac4cc", 0), saia(0.34, 0.42, -0.03, "#7ab0bc", "#b8dce0", 1.3), saia(0.62, 0.31, -0.01, "#b8d4da", "#eaf6f6", 2.4),
    // cauda comprida, com o sal que veio junto
    forma([[0, 0.03, -1.02, 0.1, 0.03, 0.03], [0, 0.06, -0.8, 0.34, 0.07, 0.05], [0, 0.12, -0.5, 0.44, 0.14, 0.09], [0, 0.3, -0.24, 0.34, 0.2, 0.18]], AG, 0.05, { rel: (t, a) => 0.024 * sin(a * 7 + t * 6), folga: 0.03, cor: (t, a) => (t < 0.08 ? "#ffffff" : sin(a * 7 + t * 6) > 0.75 ? "#8ac4cc" : undefined) }),
    ...Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * 2 * PI + 0.2; return cacho([sin(a) * 0.5, 0.07, cos(a) * 0.45 - 0.05], [sin(a) * 0.75, 0.75, cos(a) * 0.75], 4, 0.19 + r() * 0.09, 0.038, 120 + i); }).flat()];
  for (const i of [7, 8, 9, 10]) b.bones[i].prims = [ell(b.bones[i].at, [0.02, 0.02, 0.02], c, 0.01)];
  return mais(b, { extra: ({ B, st }) => { if (st !== "dead") for (const i of [7, 8, 9, 10]) E(B[i], 0, 0, 0); },
    acts: {
      brado: { dur: 1.35, b: { 1: [[0.15, 0, 0], [-0.22, 0, 0]], 2: [[0.3, 0, 0], [-0.35, 0, 0]], 3: [[-0.4, 0, 0.5], [-0.9, 0, 1.5]], 5: [[-0.4, 0, -0.5], [-0.9, 0, -1.5]], 4: [[-0.7, 0, 0], [-0.3, 0, 0]], 6: [[-0.7, 0, 0], [-0.3, 0, 0]] }, up: [-0.06, 0.22, 0.1] },
      // varre com a âncora, o corpo inteiro atrás
      ancora: { dur: 0.75, b: { 1: [[-0.05, -0.95, 0.08], [0.25, 0.85, -0.06], [0.18, 0.55, 0]], 2: [[0, 0.6, 0], [0, -0.55, 0]], 5: [[-1.0, -0.6, -1.3], [-1.25, 0.95, -0.15], [-0.8, 0.6, 0]], 6: [[-0.6, 0, 0], [-0.1, 0, 0]], 3: [[-0.3, 0, 0.7], [0.4, 0, 0.9]] }, fwd: [-0.12, 0.4, 0.28] },
      // baixa o corpo e vem, arrastando a âncora no chão
      arrasta: { dur: 0.7, b: { 1: [[0.25, 0.4, 0], [0.5, -0.2, 0], [0.25, 0, 0]], 2: [[-0.2, -0.3, 0], [-0.35, 0.1, 0]], 5: [[0.7, 0, -0.5], [0.95, 0, -0.45], [-0.6, 0, -0.2]], 6: [[-0.2, 0, 0], [-0.1, 0, 0], [-0.5, 0, 0]], 3: [[-0.9, 0, 0.3], [-1.3, 0, 0.2]] }, fwd: [-0.3, 0.3, 0], up: [-0.08, -0.04, 0] },
      // abre a mão esquerda: o leque de cristal sai dela
      leque: { dur: 0.65, b: { 1: [[-0.05, 0.75, 0], [0.2, -0.65, 0], [0.1, -0.4, 0]], 2: [[0, -0.5, 0], [0, 0.4, 0]], 3: [[-1.0, 0.7, 0.9], [-1.4, -0.9, 0.35], [-0.9, -0.5, 0.2]], 4: [[-1.3, 0, 0], [0, 0, 0], [-0.3, 0, 0]], 5: [[0.2, 0, -0.4], [0.3, 0, -0.5]] }, fwd: [-0.08, 0.2, 0.1] },
      // ergue os dois braços e empurra: o mar vem
      mare: { dur: 1.05, b: { 1: [[-0.28, 0, 0], [0.42, 0, 0], [0.2, 0, 0]], 2: [[-0.3, 0, 0], [0.15, 0, 0]], 3: [[-2.6, 0, 0.5], [-1.25, 0, 0.5]], 5: [[-2.6, 0, -0.5], [-1.25, 0, -0.5]], 4: [[-0.5, 0, 0], [0, 0, 0]], 6: [[-0.5, 0, 0], [0, 0, 0]] }, up: [0.16, -0.05, 0], fwd: [-0.12, 0.22, 0] },
      // crava a âncora no chão
      estatua: { dur: 0.9, b: { 1: [[-0.3, 0, 0], [0.62, 0, 0], [0.4, 0, 0]], 2: [[-0.2, 0, 0], [0.1, 0, 0]], 5: [[-2.7, 0.2, -0.3], [-0.75, 0, 0.1], [-0.6, 0, 0]], 6: [[-0.7, 0, 0], [0.1, 0, 0]], 3: [[-2.4, -0.2, 0.3], [-0.8, 0, -0.1]], 4: [[-0.8, 0, 0], [0, 0, 0]] }, up: [0.2, -0.16, -0.05], fwd: [-0.1, 0.25, 0.1] },
      cheia: { dur: 1.3, b: { 1: [[0.3, -0.5, 0], [0.05, 0.4, 0]], 3: [[-0.6, 0, 0.5], [-0.7, 0, 1.45]], 5: [[-0.6, 0, -0.5], [-0.7, 0, -1.45]], 4: [[-0.8, 0, 0], [0, 0, 0]] }, spin: [0, 1, 1], up: [-0.1, 0.2, 0.05] },
    } });
};

export const SALINAS_BICHOS: Record<string, () => Def> = { encrostado, "ferrao-sal": ferrao, "diabrete-seco": diabrete, "viuva-cais": viuva, "olho-vidro": olho, "golem-sal": golemSal, "rainha-sal": rainha };
void min;

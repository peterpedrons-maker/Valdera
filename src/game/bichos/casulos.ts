import { tombo, sm } from "./gestos4";
import { box, carve, cone, ell, paint, ring, type Prim } from "../sculpt";
import { DK, E, PI, both, chain, cos, dado, max, mistura, sin, type Bone, type Def, type V3 } from "./base";
import { mais } from "./chefes-feras";
import { base, spider } from "./insetos";
import { canine, quad } from "./quad";

// Corpos dos Casulos do Breu: a criação de aranha que ficou sem tratador, o cão que ainda aponta, o caçador que
// acorda pela metade, o carretel que anda e a Rendeira.
const FI = "#ece2ca", FD = "#b8aa8a", FL = "#fffaf0", MA = "#8a6440", MD = "#54392a", ML = "#b88a5c", FE = "#555a66", GO = "#e0b24a", VM = "#b8402e";
const DISCO = { fac: 24, reto: true } as Partial<Prim>;
const R = (n: number, f: (a: number, i: number) => Prim | Prim[]): Prim[] => Array.from({ length: n }, (_, i) => f((i / n) * 2 * PI, i)).flat();
const lanca = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// volta de fio em pé, na altura y
const volta = (y: number, rx: number, rz: number, r: number, c: string, z = 0, torto = 0): Prim[] => R(12, (a) => { const b = a + PI / 6, q = (t: number): V3 => [sin(t) * rx, y + sin(t + 1) * torto, z + cos(t) * rz]; return cone(q(a), q(b), r, r, c, 0.006); });

// ================================================================= aranhiço: clara, perna curta, ainda com o fio do berço
const aranhico = (): Def => mais(spider({ c: "#d8c49a", d: "#6a5238", l: "#ecd8b0", mark: "#c8542e", eye: "#fff0c0", ab: [0.25, 0.23, 0.26], mk: "olhos", thin: 0.82, scale: 0.86 }), {
  em: { 1: [...[0, 1, 2].map((i) => cone([0.03, 0.62, -0.44 - i * 0.02], [0.12 - i * 0.1, 0.74 + i * 0.04, -0.7 - i * 0.06], 0.013, 0.004, FL, 0.006)), ...R(6, (a) => paint(ell([sin(a) * 0.2, 0.52 + cos(a) * 0.17, -0.42], [0.03, 0.03, 0.05], "#8a6a44")))] },
});

// ================================================================= cordoeira: carrega o carretel do ofício nas costas e puxa o fio com as patas da frente
const cordoeira = (): Def => mais(spider({ c: "#a8906a", d: "#4e3e2e", l: "#d0b88a", mark: "#f0e2bc", eye: "#ffd86a", ab: [0.36, 0.3, 0.42], mk: "faixa", thin: 0.94, scale: 1.42 }), {
  em: { 1: [
    // carretel atado no abdômen, com duas correias de couro
    cone([-0.23, 0.98, -0.42], [-0.18, 0.98, -0.42], 0.2, 0.2, MA, 0.004, DISCO), cone([0.18, 0.98, -0.42], [0.23, 0.98, -0.42], 0.2, 0.2, MA, 0.004, DISCO), cone([-0.18, 0.98, -0.42], [0.18, 0.98, -0.42], 0.145, 0.145, FI, 0.004, DISCO), ...[-0.14, -0.07, 0, 0.07, 0.14].map((x, i) => cone([x - 0.028, 0.98, -0.42], [x + 0.028, 0.98, -0.42], 0.156, 0.156, i % 2 ? FD : FL, 0.004, DISCO)), cone([-0.27, 0.98, -0.42], [0.27, 0.98, -0.42], 0.03, 0.03, MD, 0.004),
    ...both((s) => [ell([0.236 * s, 1.04, -0.36], [0.01, 0.034, 0.034], MD, 0.002), ell([0.236 * s, 0.92, -0.48], [0.01, 0.034, 0.034], MD, 0.002), cone([0.25 * s, 0.92, -0.42], [0.36 * s, 0.58, -0.4], 0.02, 0.024, "#5a3a26", 0.008)]),
    cone([0.1, 0.98, -0.57], [0.1, 0.56, -0.88], 0.012, 0.01, FL, 0.004), ...R(7, (a, i) => cone([sin(a) * 0.05, 0.42, -0.86], [sin(a) * (0.13 + (i % 2) * 0.05), 0.2, -1.02 - (i % 3) * 0.06], 0.012, 0.003, FL, 0.006)),
  ] },
  top: 1.2,
});

// ================================================================= perdigueiro: orelha caída, coleira de corda, o focinho branco de velho e fio de seda preso no pelo
const perdigueiro = (): Def => quad({
  c: { m: "#a8683c", l: "#f0dfc0", d: "#5e3620", eye: "#f4e8d8" }, L: 0.45, W: 0.175, H: 0.18, leg: 0.58, lr: 0.056, chest: 1.24, rump: 0.84, neck: [0.2, 0.12, 0.125],
  head: { ...canine, cheek: false, ear: { t: "caida", n: 1.3 }, sn: [0.21, 0.1, 0.085, 0.056], fang: -0.045 }, tail: "fina", scale: 1.16, tex: {},
  extra: ({ y, L, W, H }) => [
    paint(ell([0, y - H * 0.5, L * 0.55], [W * 0.8, 0.13, 0.26], "#f0dfc0")), paint(ell([W * 0.9, y + 0.05, -0.1], [0.08, 0.12, 0.17], "#f0dfc0")), paint(ell([-W * 0.9, y + 0.04, 0.12], [0.08, 0.1, 0.12], "#f0dfc0")),
    // coleira trançada e o guizo que não toca mais (entupido de fio)
    ...R(14, (a, i) => { const q = (t: number): V3 => [sin(t) * 0.15, y + 0.17 + cos(t) * 0.1, L * 0.9 + cos(t) * -0.07]; return cone(q(a), q(a + PI / 7), 0.026, 0.026, i % 2 ? "#e2cf9e" : "#b89c66", 0.005); }), ell([0, y + 0.03, L * 0.98], [0.045, 0.045, 0.045], GO, 0.003), ell([0, y - 0.005, L * 1.0], [0.03, 0.03, 0.035], FL, 0.006),
    // meada de seda grudada da cruz até a garupa
    ...[0, 1, 2, 3, 4].map((i) => cone([(i % 2 ? 0.1 : -0.12), y + H * 0.94, 0.24 - i * 0.13], [(i % 2 ? -0.13 : 0.12), y + H * 0.92, 0.1 - i * 0.13], 0.014, 0.01, i % 2 ? FL : FI, 0.006)), cone([-0.12, y + H * 0.8, -0.3], [-0.2, y + H * 0.3, -0.52], 0.012, 0.004, FL, 0.006),
  ],
});

// ================================================================= mal-acordado: da cintura pra baixo ainda é casulo; anda aos arrancos, com um braço solto e o outro preso
function malAcordado(): Def {
  const S = "#c8b09a", V = "#5e6a44", r = dado(23), raio = (y: number) => 0.27 * Math.sqrt(max(0.05, 1 - ((y - 0.62) / 0.72) ** 2)), b: Bone[] = [
    // casulo: pé estreito, bojo, boca rasgada
    { at: [0, 0.1, 0], parent: -1, prims: [ell([0, 0.12, 0], [0.17, 0.12, 0.16], FD, 0.04), ell([0, 0.52, 0], [0.27, 0.44, 0.25], FI, 0.05), ...[0.16, 0.3, 0.42, 0.55, 0.68, 0.8].flatMap((y, i) => volta(y, raio(y) + 0.012, raio(y) * 0.93 + 0.012, 0.019, i % 2 ? FL : FD, 0, i % 2 ? 0.05 : -0.05)), ...R(9, (a) => cone([sin(a) * 0.14, 0.06, cos(a) * 0.13], [sin(a) * (0.3 + r() * 0.2), 0.02, cos(a) * (0.3 + r() * 0.2)], 0.02, 0.004, FL, 0.01)),
      // ponta de bota querendo sair
      ell([0.09, 0.15, 0.2], [0.07, 0.06, 0.1], "#4a3222", 0.02)] },
    // tronco com a jaqueta de caça, saindo pela boca do casulo
    { at: [0, 0.88, 0], parent: 0, prims: [ell([0, 1.02, 0], [0.21, 0.2, 0.15], V, 0.05), ell([0, 1.22, 0], [0.25, 0.16, 0.155], V, 0.06), paint(cone([-0.2, 1.32, 0.12], [0.2, 0.9, 0.16], 0.026, 0.026, "#4a3222")), cone([0, 1.34, 0], [0, 1.45, 0.01], 0.075, 0.066, S, 0.02), ...R(11, (a, i) => cone([sin(a) * 0.24, 0.84, cos(a) * 0.2], [sin(a) * (0.27 + (i % 3) * 0.03), 1.0 + (i % 4) * 0.05, cos(a) * (0.23 + (i % 3) * 0.02)], 0.045, 0.006, i % 2 ? FL : FI, 0.012)),
      ...[[-0.2, 1.3, 0.1, 0.18, 1.06, 0.15], [-0.22, 1.16, 0.1, 0.2, 1.24, 0.14]].map((q, i) => cone([q[0], q[1], q[2]], [q[3], q[4], q[5]], 0.016, 0.012, i ? FD : FL, 0.006)),
      // o braço preso, por baixo do fio
      cone([-0.24, 1.26, 0.02], [-0.25, 1.0, 0.1], 0.075, 0.06, V, 0.03), cone([-0.25, 1.0, 0.1], [-0.05, 0.94, 0.19], 0.056, 0.05, S, 0.03), ell([-0.27, 1.12, 0.05], [0.08, 0.13, 0.1], FI, 0.03)] },
    // cabeça: olhos fechados, boca aberta, cabelo com teia
    { at: [0, 1.42, 0.01], parent: 1, prims: [ell([0, 1.6, 0.01], [0.155, 0.18, 0.165], S, 0.03), ell([0, 1.5, 0.05], [0.115, 0.08, 0.12], S, 0.04), ell([0, 1.7, -0.03], [0.165, 0.11, 0.165], "#5a4030", 0.02), ell([0, 1.62, -0.07], [0.158, 0.13, 0.125], "#4e3728", 0.03), ...R(7, (a) => cone([sin(a) * 0.12, 1.74, -0.03 + cos(a) * 0.12], [sin(a) * 0.2, 1.72 + r() * 0.12, -0.04 + cos(a) * 0.2], 0.04, 0.006, "#5a4030", 0.015)), ell([0, 1.58, 0.175], [0.03, 0.045, 0.03], mistura(S, "#c07a5a", 0.25), 0.015), carve(ell([0, 1.49, 0.17], [0.04, 0.034, 0.05], DK), 0.01),
      ...both((s) => [ell([0.062 * s, 1.61, 0.152], [0.032, 0.019, 0.016], mistura(S, "#6a4a4a", 0.35), 0.004), cone([0.034 * s, 1.601, 0.166], [0.09 * s, 1.604, 0.156], 0.007, 0.006, "#3a2420", 0.001), cone([0.03 * s, 1.655, 0.168], [0.1 * s, 1.645, 0.15], 0.012, 0.007, "#4a3226", 0.003)]),
      cone([-0.16, 1.68, 0.04], [0.12, 1.5, 0.16], 0.012, 0.01, FL, 0.004), cone([-0.13, 1.52, 0.1], [0.16, 1.7, 0.06], 0.01, 0.01, FI, 0.004), ...[0, 1, 2].map((i) => cone([-0.165, 1.6 + i * 0.05, 0.09 - i * 0.03], [-0.02, 1.8 - i * 0.02, -0.1 - i * 0.03], 0.013, 0.011, i % 2 ? FI : FL, 0.006))] },
    // o braço solto, comprido de tanto puxar
    { at: [0.24, 1.28, 0], parent: 1, prims: [ell([0.25, 1.28, 0], [0.09, 0.09, 0.09], V, 0.03), cone([0.25, 1.28, 0], [0.36, 1.02, 0.02], 0.08, 0.062, V, 0.03), cone([0.31, 1.14, 0.08], [0.36, 1.05, -0.05], 0.014, 0.012, FL, 0.005)] },
    { at: [0.36, 1.02, 0.02], parent: 3, prims: [cone([0.36, 1.02, 0.02], [0.4, 0.74, 0.1], 0.058, 0.048, S, 0.02), ell([0.405, 0.69, 0.12], [0.062, 0.07, 0.05], S, 0.02), ...[-1, 0, 1].map((i) => cone([0.405 + i * 0.034, 0.65, 0.13], [0.415 + i * 0.05, 0.54, 0.17], 0.024, 0.014, S, 0.01)), cone([0.38, 0.8, 0.1], [0.44, 0.52, 0.02], 0.014, 0.003, FL, 0.006), cone([0.39, 0.78, 0.06], [0.33, 0.56, 0.0], 0.012, 0.003, FI, 0.006)] },
  ];
  return base({ bones: b, top: 1.84, scale: 1.16, voxel: 0.0162, k: 0.012, stride: 0.6, tex: (q) => (q === V ? 5 : 0), anim: ({ t, phase, run, st, k, s: seg, B, root }) => {
    const dead = st === "dead" ? tombo(seg) : 0, w = st === "windup" ? sm(k * 1.12) : 0, h = st === "strike" ? sin(k * PI) : 0, p = sin(phase * 1.5), pulo = max(0, p) * run;
    // arrasta: pende pro lado, puxa o corpo num tranco
    root.position.set(0, pulo * 0.09, h * 0.35 - 0.1 * w), root.rotation.set(0.1 * run + 0.12 * pulo - 0.18 * w + 0.35 * h - 1.45 * dead, 0, sin(phase * 0.75) * 0.13 * run + sin(t * 0.9) * 0.02);
    E(B[1], 0.1 + 0.2 * run * (1 - pulo) + sin(t * 1.3) * 0.03 - 0.25 * w + 0.5 * h, 0.45 * w - 0.6 * h + sin(t * 0.8) * 0.06, sin(t * 0.7) * 0.05);
    E(B[2], 0.32 + sin(t * 1.3) * 0.05 - 0.5 * w - 0.3 * h + (st === "hit" ? -0.5 * (1 - k) : 0), sin(t * 0.5) * 0.18, 0.22 + sin(t * 0.7) * 0.08);
    E(B[3], -0.2 - 0.5 * run - 2.1 * w - 0.4 * h, 0, 0.12 + 0.7 * w), E(B[4], -0.3 - 0.4 * pulo - 0.6 * w);
  } });
}

// ================================================================= carretel solto: rola sozinho; o fio mal enrolado cobre o que mora dentro
function carretel(): Def {
  const y = 0.52, r = dado(77), b: Bone[] = [
    { at: [0, y, 0], parent: -1, prims: [ell([0, y, 0], [0.02, 0.02, 0.02], MD)] },
    { at: [0, y, 0], parent: 0, prims: [
      ...both((s) => [cone([0.36 * s, y, 0], [0.43 * s, y, 0], 0.5, 0.5, MA, 0.006, DISCO), ...ring2(0.438 * s, y, 0.44, 0.03, ML), ...ring2(0.438 * s, y, 0.2, 0.024, MD), ...R(6, (a) => box([0.434 * s, y + cos(a) * 0.32, sin(a) * 0.32], [0.012, 0.11, 0.034], MD, 0.004, [-a, 0, 0])), cone([0.43 * s, y, 0], [0.58 * s, y, 0], 0.085, 0.07, MD, 0.006, DISCO), ell([0.585 * s, y, 0], [0.02, 0.075, 0.075], FE, 0.004), ...R(8, (a) => ell([0.44 * s, y + cos(a) * 0.44, sin(a) * 0.44], [0.016, 0.018, 0.018], FE, 0.001))]),
      cone([-0.36, y, 0], [0.36, y, 0], 0.33, 0.33, FI, 0.004, DISCO), ...Array.from({ length: 9 }, (_, i) => { const x = -0.32 + i * 0.08; return cone([x - 0.034, y + (i % 2) * 0.008, 0], [x + 0.034, y, 0], 0.35 + (i % 3) * 0.012, 0.35 + ((i + 1) % 3) * 0.012, i % 2 ? FD : FL, 0.005, DISCO); }),
      // fio torto por cima e o buraco por onde alguém olha
      ...[0, 1, 2].flatMap((k) => R(10, (a) => { const q = (t: number): V3 => [sin(t + k * 2) * 0.26, y + cos(t) * 0.385, sin(t) * 0.385]; return cone(q(a), q(a + PI / 5), 0.02, 0.02, k % 2 ? "#d8c8a4" : FL, 0.004); })),
      carve(ell([0.04, y + 0.1, 0.38], [0.15, 0.115, 0.13], "#1c1410"), 0.012), paint(ell([0.04, y + 0.1, 0.36], [0.155, 0.12, 0.15], "#1c1410")), ...[[0.0, 0.13], [0.075, 0.13], [0.03, 0.08]].map(([x, h], i) => ell([x, y + h - 0.01, 0.285], [i === 2 ? 0.024 : 0.036, i === 2 ? 0.024 : 0.036, 0.03], "#ffd86a", 0.001)), ...both((s) => [cone([0.04 + 0.06 * s, y + 0.1, 0.34], [0.04 + 0.16 * s, y + 0.2, 0.45], 0.022, 0.016, "#c8a878", 0.004), cone([0.04 + 0.16 * s, y + 0.2, 0.45], [0.04 + 0.19 * s, y + 0.06, 0.5], 0.016, 0.003, "#6a5238", 0.003)]),
    ] },
    // ponta de fio que arrasta atrás
    { at: [0.1, 0.12, -0.3], parent: 0, prims: [...chain([[0.1, 0.12, -0.3], [0.02, 0.03, -0.6], [0.14, 0.03, -0.9], [0.02, 0.03, -1.2]], 0.024, 0.01, FL, 0.006), ...R(4, () => cone([0.02, 0.03, -1.2], [(r() - 0.5) * 0.3, 0.02, -1.35 - r() * 0.1], 0.01, 0.003, FI, 0.003))] },
  ];
  return base({ bones: b, top: 1.04, scale: 1.12, voxel: 0.0165, k: 0.003, blend: 0.004, anim: ({ t, phase, run, st, k, s: seg, B, root }) => {
    const dead = st === "dead" ? tombo(seg) : 0, w = st === "windup" ? sm(k * 1.12) : 0, h = st === "strike" ? k : 0;
    root.position.set(0, -0.0 * dead, sin(h * PI) * 0.5 - 0.16 * w), root.rotation.set(0, sin(t * 1.4) * 0.05 * (1 - run), 1.35 * dead + sin(t * 11) * 0.03 * w);
    E(B[1], phase * 1.25 + sin(t * 1.2) * 0.12 * (1 - run) - 0.9 * w + h * PI * 2), E(B[2], 0, sin(t * 2 + phase) * 0.22);
  } });
}
// argola de pé, de lado (eixo x)
function ring2(x: number, y: number, r0: number, r: number, c: string): Prim[] { return R(16, (a) => { const q = (t: number): V3 => [x, y + cos(t) * r0, sin(t) * r0]; return cone(q(a), q(a + PI / 8), r, r, c, 0.004); }); }

// ================================================================= A Rendeira: branca, cega, almofada de bilro no lugar do ventre e um guizo em cada perna da frente
function rendeira(): Def {
  const C = "#d2bcac", D = "#8e7670", L = "#f6ecdc", RO = "#c89a96", ab: V3 = [0.42, 0.36, 0.56], ay = 0.26 + ab[1], az = -0.06 - ab[2] * 0.9, top = ay + ab[1], bil: Bone[] = [];
  // renda: roda de fio sobre o ventre, com pontas em arco
  const sup = (a: number, f: number): V3 => { const x = sin(a) * ab[0] * f * 1.02, z = cos(a) * ab[2] * f * 1.02; return [x, ay + ab[1] * Math.sqrt(max(0, 1 - f * f)) + 0.014, az + z]; };
  const renda: Prim[] = [...[0.26, 0.5, 0.72, 0.9].flatMap((f, k) => R(18, (a) => cone(sup(a, f), sup(a + PI / 9, f), 0.013, 0.013, k % 2 ? FL : "#fffdf6", 0.005))), ...R(9, (a) => [0.26, 0.5, 0.72].map((f, i) => cone(sup(a + i * 0.1, f), sup(a + (i + 1) * 0.1, [0.5, 0.72, 0.9][i]), 0.011, 0.011, FL, 0.005))), ...R(18, (a) => cone(sup(a, 0.9), [sin(a) * ab[0] * 1.08, ay + 0.02, az + cos(a) * ab[2] * 1.08], 0.02, 0.006, FL, 0.006)), ell([0, top + 0.02, az], [0.07, 0.024, 0.08], RO, 0.008)];
  // alfinete de cabeça colorida
  const alf = R(13, (a, i) => { const p = sup(a * 1.9, 0.3 + (i % 5) * 0.12), q: V3 = [p[0] * 1.12, p[1] + 0.13, az + (p[2] - az) * 1.1]; return [cone(p, q, 0.006, 0.006, "#c8ccd4", 0.001), ell(q, [0.026, 0.026, 0.026], [VM, "#3a7a9a", GO][i % 3], 0.001)]; });
  // bilros pendurados na beira: cada um num osso, batem quando ela anda
  for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1, z = az + 0.34 - Math.floor(i / 2) * 0.17, x = (0.42 - Math.abs(z - az) * 0.18) * s, l = 0.2 + (i % 3) * 0.04, y0 = ay + 0.02;
    bil.push({ at: [x, y0, z], parent: 1, prims: [cone([x, y0, z], [x + 0.02 * s, y0 - l, z], 0.0075, 0.0075, FL, 0.002), cone([x + 0.02 * s, y0 - l, z], [x + 0.02 * s, y0 - l - 0.11, z], 0.017, 0.015, ML, 0.003), cone([x + 0.02 * s, y0 - l - 0.1, z], [x + 0.02 * s, y0 - l - 0.21, z], 0.022, 0.042, i % 3 ? MA : MD, 0.006), ring([x + 0.02 * s, y0 - l - 0.1, z], 0.02, 0.008, GO, 0.002)] }); }
  const P0 = 18; // 2 do corpo + 16 das pernas
  // perna i (0..3 de um lado, 4..7 do outro): joelho no osso ímpar; guizo na canela das duas da frente
  const d = spider({ c: C, d: D, l: L, mark: "#efe6da", eye: "#f4eee6", ab, thin: 0.66, scale: 1.95 });
  const guizo = (osso: number): Prim[] => { const a = d.bones[osso].at, s = a[0] > 0 ? 1 : -1, f: V3 = [a[0] * 1.62, 0.02, a[2] + (a[2] - 0.1) * 0.62], p = lanca(a, f, 0.34), q = lanca(a, f, 0.42); return [...[p, q].map((o, k) => ell(o, [0.052, 0.026, 0.052], k ? VM : "#d87a5a", 0.004)), ...[0, 1, 2].map((k) => { const t = k * 2.1 + s; return ell([q[0] + sin(t) * 0.06, q[1] - 0.05, q[2] + cos(t) * 0.06], [0.036, 0.038, 0.036], k ? GO : "#f4d88a", 0.002); })]; };
  return mais(d, {
    em: {
      0: [
        // cega: véu leitoso nos olhos grandes, e a costura do lado
        ...both((s) => [ell([0.062 * s, 0.548, 0.275], [0.056, 0.057, 0.045], "#fbf8f4", 0.006), ell([0.064 * s, 0.546, 0.302], [0.026, 0.028, 0.022], "#d8d4dc", 0.01), ell([0.136 * s, 0.556, 0.232], [0.03, 0.031, 0.026], "#f0eae4", 0.004), ell([0.036 * s, 0.609, 0.238], [0.022, 0.022, 0.02], "#f0eae4", 0.004), ...[0, 1, 2].map((i) => cone([(0.028 + i * 0.034) * s, 0.6 - i * 0.004, 0.29 - i * 0.012], [(0.034 + i * 0.034) * s, 0.5 + i * 0.004, 0.315 - i * 0.014], 0.0055, 0.0055, VM, 0.002))]),
        // touca de renda na testa
        ...R(9, (a) => cone([sin(a) * 0.1, 0.63, 0.1 + cos(a) * 0.09], [sin(a) * 0.17, 0.6, 0.1 + cos(a) * 0.15], 0.03, 0.01, FL, 0.01)), ell([0, 0.645, 0.1], [0.1, 0.035, 0.09], FL, 0.01), ell([0, 0.67, 0.1], [0.036, 0.024, 0.034], RO, 0.006),
      ],
      1: [...renda, ...alf, paint(ell([0, ay - 0.16, az], [0.6, 0.12, 0.8], D)), ...R(12, (a) => cone([sin(a) * ab[0] * 0.98, ay - 0.05, az + cos(a) * ab[2] * 0.98], [sin(a) * ab[0] * 0.8, ay - 0.27, az + cos(a) * ab[2] * 0.8], 0.02, 0.01, RO, 0.02))],
      3: guizo(3), 11: guizo(11),
    },
    ossos: bil, top: 1.12, voxel: 0.0205,
    extra: ({ t, phase, run, st, k, B }) => { const g = st === "strike" ? 1 : st === "windup" ? 0.6 * k : 0; for (let i = 0; i < 10; i++) E(B[P0 + i], sin(t * (2 + (i % 3) * 0.4) + i) * (0.07 + 0.2 * run + 0.3 * g), 0, (i % 2 ? 1 : -1) * (0.06 + 0.16 * run * Math.abs(sin(phase + i)) + 0.35 * g)); },
    acts: {
      // levanta o corpo todo sobre as pernas de trás, os guizos batendo
      brado: { dur: 1.5, tip: [0.08, -0.62, -0.5], up: [-0.08, 0.26, 0.2], b: { 2: [[0, 0, 0.2], [0, 0.5, 1.35], [0, -0.1, 1.2]], 10: [[0, 0, -0.2], [0, -0.5, -1.35], [0, 0.1, -1.2]], 3: [[0, 0, 0], [0, 0, -0.5]], 11: [[0, 0, 0], [0, 0, 0.5]], 1: [[0.1, 0, 0], [0.45, 0, 0]] }, wob: 0.02 },
      // uma perna, depois a outra, tateando devagar e cravando
      apalpa: { dur: 0.7, b: { 2: [[0, -0.5, 1.2], [0, 0.35, -0.15], [0, 0.1, 0.5]], 3: [[0, 0, -0.6], [0, 0, 0.25]], 10: [[0, 0.1, -0.2], [0, 0.4, -0.9], [0, -0.2, 0.1]], 11: [[0, 0, 0.1], [0, 0, 0.5], [0, 0, -0.2]] }, tip: [-0.12, 0.2, 0.08], fwd: [-0.14, 0.3, 0.16] },
      // ergue o ventre-almofada e sacode os bilros pra cima
      bilros: { dur: 0.5, tip: [-0.1, 0.42, 0.3], b: { 1: [[0.35, 0, 0], [-0.75, 0, 0.12], [-0.5, 0, -0.12]], 4: [[0, 0, 0.1], [0, 0, 0.4]], 12: [[0, 0, -0.1], [0, 0, -0.4]] }, up: [-0.1, 0.12, 0.04], sq: [1.06, 0.95, 1] },
      // faz ponto: as quatro da frente cruzam e descruzam, rápido
      ponto: { dur: 0.95, tip: [0.12, 0.06, 0], b: { 2: [[0, -0.7, 0.8], [0, 0.6, 0.3], [0, -0.4, 0.6]], 10: [[0, 0.7, -0.8], [0, -0.6, -0.3], [0, 0.4, -0.6]], 4: [[0, 0.4, 0.4], [0, -0.35, 0.7]], 12: [[0, -0.4, -0.4], [0, 0.35, -0.7]], 1: [[-0.2, 0, 0], [0.5, 0, 0]] }, spin: [0, 0.12, 0], up: [0.05, 0.14, 0.05] },
      // abraça o ar e balança, como quem tem nos braços
      embala: { dur: 1.1, tip: [-0.35, -0.22, -0.2], b: { 2: [[0, 0.9, 1.0], [0, -0.95, 0.7], [0, -0.8, 0.75]], 10: [[0, -0.9, -1.0], [0, 0.95, -0.7], [0, 0.8, -0.75]], 3: [[0, 0, 0], [0, 0, 0.7]], 11: [[0, 0, 0], [0, 0, -0.7]] }, roll: [0, 0.16, -0.16], up: [0.05, 0.08, 0.08] },
      cantiga: { dur: 1.2, tip: [-0.25, 0.12, 0.05], b: { 2: [[0, -0.6, 0.9], [0, 0.4, 1.3], [0, 0.6, 0.8]], 10: [[0, 0.6, -0.9], [0, -0.4, -1.3], [0, -0.6, -0.8]], 1: [[0.2, 0.2, 0], [0.7, -0.2, 0]] }, roll: [-0.2, 0.2, 0], up: [0.02, 0.16, 0.06] },
      // baixa tudo e corre no rumo do guizo
      guizo: { dur: 0.8, tip: [0.16, -0.08, 0], b: { 2: [[0, 0.7, 0.5], [0, -0.7, 0.05]], 10: [[0, -0.7, -0.5], [0, 0.7, -0.05]], 4: [[0, 0.5, 0.2], [0, -0.5, 0.1]], 12: [[0, -0.5, -0.2], [0, 0.5, -0.1]], 1: [[-0.15, 0, 0], [0.2, 0, 0]] }, up: [-0.16, -0.05, 0], fwd: [-0.35, 0.3, 0.1], wob: 0.02 },
      // gira no lugar soltando pano do ventre
      enxoval: { dur: 1.2, tip: [0.1, -0.12, 0], b: { 1: [[-0.3, 0.5, 0], [0.95, -0.6, 0], [0.8, 0.5, 0]], 2: [[0, 0, 0.3], [0, 0, 0.9]], 10: [[0, 0, -0.3], [0, 0, -0.9]] }, spin: [-0.1, 1, 1], up: [-0.08, 0.2, 0.05] },
    },
  });
}

export const CASULOS_BICHOS: Record<string, () => Def> = { aranhico, cordoeira, perdigueiro, "mal-acordado": malAcordado, "carretel-solto": carretel, rendeira };

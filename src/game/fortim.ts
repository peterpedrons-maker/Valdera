import * as THREE from "three";
import type { Obra, ObraFortim } from "../sim/data/mina";
import { DETAIL } from "./detail";
import { mv, pau, viga } from "./estrada-marcos";
import { boulder, placed, tube } from "./flora";
import { box, pc, type Geo } from "./kit";
import type { CenaMina } from "./mina";
import { mushroomGeo } from "./props";
import { SURF } from "./surface";
import { ball, cyl, lathe, smooth } from "./village";

// Desenho das coisas do Fortim Abandonado. A planta e o motivo de cada uma estão em sim/data/fortim.ts.
// Duas mãos: a pedra clara e grossa dos ogros, por fora; e o que doze gerações fizeram com o que tinham, por dentro.
type V3 = [number, number, number];
const { sin, cos, PI } = Math;
const FE = "#4b4c56", FT = "#6d6f7c", ACO = "#8f9aa8", ACT = "#c8d0da", OURO = "#c89a3e", OUT = "#ecc868", TU = "#2f8a8a", TUT = "#4fb0ac", LA = "#c8701e", LAT = "#f09a44", CR = "#d8ccb0", CRT = "#f2e8d0", CO = "#6a4630", COT = "#94684a", BL = "#8e8370", BLT = "#b3a78d", TER = "#5c4632", TERT = "#7e6448", OS = "#cfc3a4", OST = "#ece2c8", CAL = "#d8cdb8";
const CORES = [LA, TU, CR, OURO, "#8a3a2e", "#5a7a4a", "#4a4a7a", "#a8584a"], CLAR = [LAT, TUT, CRT, OUT, "#b85a48", "#86a86a", "#7474a8", "#d08070"];
const ferro = (g: Geo, p: V3, r: V3 = [0, 0, 0], c = FE, t = FT) => pc(g, c, p, { surf: SURF.ferro, top: t, r });
const pano = (w: number, h: number, d: number, c: string, p: V3, r: V3 = [0, 0, 0], t = c) => pc(box(w, h, d, Math.min(w, h, d) * 0.3), c, p, { surf: SURF.pano, top: t, r });
const chato = (g: Geo, c: string, p: V3, r: V3 = [0, 0, 0]) => pc(g, c, p, { tex: 0, top: c, vary: 0, r });
const bloco = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], seed = 1) => pc(box(w, h, d, 0.05), seed % 3 ? BL : "#857a66", p, { surf: SURF.pedra, top: seed % 4 ? BLT : "#a89c82", r, seed });
const corda = (a: V3, b: V3, r = 0.014, cai = 0): Geo => tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - cai, (a[2] + b[2]) / 2], b], [r, r, r], "#a89060", "#d0ba88", 5);

// faixa de tear deitada ou pendurada no plano (x, y): fundo, duas linhas e os dentes. `k` escolhe a família
function faixa(w: number, h: number, k: number, p: V3, r: V3 = [0, 0, 0]): Geo[] {
  const a = CORES[k % 8], b = CLAR[(k * 3 + 2) % 8], d = CORES[(k * 5 + 1) % 8], n = Math.max(3, Math.round(h / 0.11)), g: Geo[] = [pano(w, h, 0.022, a, [0, 0, 0], [0, 0, 0], CLAR[k % 8])];
  for (const s of [-1, 1]) g.push(chato(box(w * 0.07, h, 0.026, 0.002), b, [s * w * 0.36, 0, 0.001]));
  for (let i = 0; i < n; i++) g.push(chato(box(w * 0.26, w * 0.26, 0.027, 0.002), i % 2 ? b : d, [0, ((i + 0.5) / n - 0.5) * h, 0.001], [0, 0, k % 3 === 2 ? 0 : PI / 4]));
  for (let i = 0; i < 5; i++) g.push(chato(box(w * 0.05, 0.08, 0.012, 0.002), b, [(i - 2) * w * 0.21, -h / 2 - 0.035, 0]));
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1));
  return g.map((q) => q.applyMatrix4(m));
}
const tapete = (w: number, d: number, k: number): Geo[] => [chato(box(w, 0.03, d, 0.008), CORES[k % 8], [0, 0.035, 0]), chato(box(w * 0.9, 0.034, d * 0.84, 0.006), CLAR[(k + 2) % 8], [0, 0.036, 0]), chato(box(w * 0.84, 0.038, d * 0.74, 0.006), CORES[(k + 1) % 8], [0, 0.037, 0]), ...Array.from({ length: 5 }, (_, i) => chato(box(d * 0.26, 0.042, d * 0.26, 0.004), i % 2 ? CORES[(k + 3) % 8] : CLAR[k % 8], [(i - 2) * w * 0.155, 0.038, 0], [0, PI / 4, 0])), ...Array.from({ length: 18 }, (_, i) => chato(box(0.09, 0.014, 0.022, 0.003), CRT, [(i % 2 ? 1 : -1) * (w / 2 + 0.035), 0.03, (Math.floor(i / 2) / 8 - 0.5) * d * 0.94]))];
const elmo = (y: number, k: number): Geo[] => [ferro(lathe([[0.19, 0], [0.2, 0.06], [0.175, 0.16], [0.11, 0.26], [0.03, 0.36], [0.001, 0.46]], 16), [0, y, 0], [0, 0, 0], k % 3 ? "#8a7a58" : ACO, k % 3 ? "#c4ae7c" : ACT), ferro(new THREE.TorusGeometry(0.195, 0.022, 6, 20), [0, y + 0.03, 0], [PI / 2, 0, 0], OURO, OUT), ferro(box(0.03, 0.17, 0.02, 0.006), [0, y - 0.06, 0.19], [0, 0, 0], OURO, OUT), ...[-1, 1].map((s) => ferro(box(0.02, 0.2, 0.13, 0.02), [s * 0.17, y - 0.08, 0.03]))];
const cesto = (cheio: boolean, r: () => number): Geo[] => [pc(lathe([[0.17, 0], [0.24, 0.12], [0.27, 0.34], [0.29, 0.36], [0.27, 0.38], [0.22, 0.34]], 14), "#8a6a3c", [0, 0, 0], { surf: SURF.palha, top: "#c09a5c" }), ...(cheio ? [pc(ball(0.24), TER, [0, 0.36, 0], { surf: SURF.terra, top: TERT, s: [1, 0.5, 1] }), placed(boulder(700 + Math.floor(r() * 90), 1, "#6d6459", "#958a7c", null), [0.06, 0.46, 0.05], 0.07, r() * 6)] : [])];
const peixe = (k: number): Geo[] => [smooth(ball(0.1), "#d8d4d0", [0, 0, 0], [0.42, 1.7, 0.7], "#f8f4f0"), chato(new THREE.ConeGeometry(0.07, 0.12, 4), "#e8d4d0", [0, 0.2, 0], [PI, k, 0])];
// canto riscado a prego: conta de cinco em cinco
const risca = (n: number, r: () => number): Geo[] => Array.from({ length: n }, (_, k) => { const g = Math.floor(k / 5), l = Math.floor(g / 6), x = -1.25 + (g % 6) * 0.44, y = 1.72 - l * 0.24; return k % 5 < 4 ? chato(box(0.02, 0.17, 0.02, 0.003), CAL, [x + (k % 5) * 0.065, y + (r() - 0.5) * 0.02, -0.4], [0, 0, (r() - 0.5) * 0.14]) : chato(box(0.32, 0.02, 0.02, 0.003), CAL, [x + 0.1, y, -0.395], [0, 0, 0.42]); });

const DES: Record<ObraFortim, (o: Obra, c: CenaMina, r: () => number, i: number) => Geo[]> = {
  // ================================================================= o pátio
  // o vão por onde se entrou: a parede da torre aberta pra fora, pedra solta dos dois lados e o dia entrando
  "vao-torre"(o, c, r) {
    c.claro(o.x, o.z - 1.2, 5, 7, 0.9), c.luz(o.x, 1.4, o.z - 0.5, 6);
    const p: Geo[] = [];
    for (let k = 0; k < 26; k++) { const s = k % 2 ? 1 : -1, d = r(); p.push(pc(box(0.75 + r() * 0.3, 0.36, 0.5, 0.05), r() < 0.5 ? "#8a8278" : "#7a736b", [s * (1.7 + d * 0.9), 0.15 + (1 - d) * r() * 1.3, (r() - 0.3) * 1.7], { surf: SURF.cantaria, top: "#b8b0a4", r: [(r() - 0.5) * 0.7, r() * 6, (r() - 0.5) * 0.7], seed: k })); }
    // o conserto que alguém começou: três fiadas certinhas, com argamassa nova
    for (let y = 0; y < 3; y++) for (let k = 0; k < 3 - y; k++) p.push(pc(box(0.56, 0.24, 0.36, 0.03), "#948b80", [-1.75 + k * 0.58 + y * 0.28, 0.13 + y * 0.26, -0.75], { surf: SURF.cantaria, top: "#c4bbac", seed: k + y * 3 }));
    return p;
  },
  "cama-vigia": (o, _c, r) => [viga(0.82, 0.12, 1.8, [0, 0.2, 0.3], [0, 0, 0], CO, COT), ...[-0.5, 1.1].flatMap((z) => [-0.36, 0.36].map((x) => pau([x, 0.18, z], 0.36, 0.045))), pano(0.76, 0.14, 1.7, "#a8987c", [0, 0.32, 0.3], [0, 0, 0], CR), ...mv(faixa(0.78, 1.0, Math.round(o.x * 3 + o.z), [0, 0, 0], [-PI / 2, 0, 0]), 0, 0.62, (r() - 0.5) * 0.08, 0.41), pano(0.5, 0.15, 0.28, CRT, [0, 0.44, -0.36], [0, 0.1, 0])],
  // óleo de peixe num pires de barro, em cima de uma mão-francesa
  candeia(o, c) {
    const fraca = o.v === "fraca";
    c.chama(o.x, 1.52, o.z - 0.24, fraca ? 3.4 : 5.4, fraca ? 0.4 : 0.58);
    return [viga(0.1, 0.1, 0.34, [0, 1.3, -0.34], [0, 0, 0], CO, COT), viga(0.08, 0.34, 0.07, [0, 1.17, -0.42], [0.5, 0, 0], CO, COT), pc(lathe([[0.001, 0], [0.09, 0.01], [0.15, 0.06], [0.16, 0.09], [0.12, 0.07]], 12), "#a8623e", [0, 1.36, -0.24], { tex: 0, top: "#d08a5c" }), chato(cyl(0.115, 0.115, 0.012, 12), "#3a2a18", [0, 1.432, -0.24])];
  },
  // de dentro: duas folhas de tábua negra, a trave, e a pedra dos ogros estufando pelas frestas
  "portao-entupido"(_o, _c, r) {
    const p: Geo[] = [];
    for (let k = 0; k < 9; k++) p.push(viga(0.5, 2.3 + (k % 3) * 0.05, 0.12, [-2.12 + k * 0.53, 1.16, -0.02 + (k % 2) * 0.03], [k === 5 ? 0.09 : 0, 0, (r() - 0.5) * 0.02], "#4a3628", "#6e5440", k + 2));
    for (const y of [0.45, 1.85]) p.push(ferro(box(4.9, 0.13, 0.05, 0.01), [0, y, 0.1]));
    for (let k = 0; k < 14; k++) p.push(ferro(ball(0.05), [-2.2 + (k % 7) * 0.73, k < 7 ? 0.45 : 1.85, 0.14]));
    // a trave que ninguém tira desde o primeiro dia, polida no meio de tanta mão
    p.push(viga(5.3, 0.3, 0.26, [0, 1.15, 0.3], [0, 0, 0], "#6a4a30", "#a88058"), chato(box(1.5, 0.05, 0.27, 0.01), "#c49a6a", [0, 1.29, 0.31]), ...[-2.1, 2.1].flatMap((x) => [ferro(box(0.2, 0.5, 0.1, 0.02), [x, 1.12, 0.46]), ferro(box(0.2, 0.1, 0.36, 0.02), [x, 0.92, 0.3])]));
    // do lado de fora, a pilha: do tamanho de quem empilhou, mais alta que o muro
    for (let k = 0; k < 34; k++) { const y = Math.floor(k / 9), x = ((k % 9) - 4) * 0.72 * (1 - y * 0.16) + (r() - 0.5) * 0.3; p.push(bloco(1.25 + r() * 0.5, 0.78, 0.95 + r() * 0.3, [x, 0.36 + y * 0.74, -0.75 - (3 - y) * 0.42 * r() - (k % 2) * 0.5], [(r() - 0.5) * 0.3, (r() - 0.5) * 0.7, (r() - 0.5) * 0.3], k)); }
    for (const [x, z] of [[-3.1, -2.2], [2.9, -2.4], [0.6, -3.2]]) p.push(bloco(1.4, 0.8, 1, [x, 0.36, z], [0.1, r() * 3, 0.06], Math.round(z * 9)));
    // tábuas que cederam, com o bloco atrás
    p.push(bloco(0.7, 0.42, 0.5, [0.55, 1.62, 0.02], [0.05, 0.1, 0.06], 5), bloco(0.62, 0.4, 0.4, [-1.5, 0.75, 0.04], [0, -0.1, 0.1], 2), bloco(0.5, 0.36, 0.4, [1.9, 0.3, 0.12], [0.1, 0.2, 0], 7));
    for (let k = 0; k < 3; k++) p.push(...mv([pau([0, 0.75, 0], 2.0, 0.11, [0, 0, 0], "#5a4330", "#80644a")], -1.5 + k * 1.5, 0.95, 0, 0, -0.85));
    return p;
  },
  estacas: (_o, _c, r) => [viga(2.6, 0.18, 0.18, [0, 0.32, 0]), ...Array.from({ length: 6 }, (_, k) => pau([-1.1 + k * 0.44, 0.52, 0.12], 1.5, 0.05, [0.85, 0, (r() - 0.5) * 0.12])), ...Array.from({ length: 6 }, (_, k) => smooth(new THREE.ConeGeometry(0.055, 0.26, 7), "#c8a070", [-1.1 + k * 0.44, 1.08, 0.76], 1, "#e0c090", DETAIL.wood, [0.85, 0, 0]))],
  "sino-guarda": () => [...[-0.6, 0.6].map((x) => viga(0.14, 1.9, 0.14, [x, 0.95, -0.1])), viga(1.6, 0.16, 0.18, [0, 1.92, -0.1]), ferro(lathe([[0.3, 0], [0.27, 0.05], [0.2, 0.22], [0.17, 0.4], [0.08, 0.48], [0.001, 0.49]], 18), [0, 1.3, -0.1], [0, 0, 0], "#8a6a34", "#d8b060"), ferro(ball(0.07), [0, 1.3, -0.1]), corda([0, 1.28, -0.1], [0.1, 0.5, 0.15])],
  // posto da guarda: banco gasto, lança encostada e a ampulheta que marca a troca
  posto: () => [viga(1.1, 0.1, 0.4, [0, 0.46, 0], [0, 0, 0], CO, COT), ...[-0.44, 0.44].map((x) => viga(0.1, 0.44, 0.34, [x, 0.22, 0])), chato(box(0.4, 0.012, 0.3, 0.003), "#c49a6a", [-0.2, 0.516, 0]), ...mv([pau([0, 1.0, 0], 2.0, 0.028), ferro(new THREE.ConeGeometry(0.055, 0.3, 6), [0, 2.13, 0], [0, 0, 0], ACO, ACT)], 0.72, -0.16, 0, 0, -0.1), ...[0, 0.24].map((y) => viga(0.22, 0.03, 0.22, [0.3, 0.53 + y, 0])), smooth(new THREE.ConeGeometry(0.075, 0.11, 10), "#d8e4e4", [0.3, 0.6, 0], 1, "#ffffff"), smooth(new THREE.ConeGeometry(0.075, 0.11, 10), "#d8b878", [0.3, 0.71, 0], 1, "#f0d8a0", DETAIL.none, [PI, 0, 0])],
  "conta-ano": (_o, _c, r) => risca(88, r),
  poco(_o, c) {
    void c;
    const p: Geo[] = [pc(lathe([[1.15, 0], [1.2, 0.1], [1.12, 0.72], [1.16, 0.84], [0.86, 0.84], [0.84, 0.1]], 22), "#8a8278", [0, 0, 0], { surf: SURF.cantaria, top: "#c4bbac" }), chato(cyl(0.86, 0.86, 0.02, 20), "#0e1c22", [0, 0.42, 0])];
    for (const s of [-1, 1]) p.push(viga(0.16, 2.1, 0.16, [s * 1.12, 1.05, 0]));
    return [...p, smooth(cyl(0.12, 0.12, 2.2, 10), "#7a5c3e", [0, 1.78, 0], 1, "#a88456", DETAIL.wood, [0, 0, PI / 2]), ...[-0.2, -0.07, 0.06, 0.19].map((x) => smooth(new THREE.TorusGeometry(0.135, 0.028, 5, 14), "#a89060", [x, 1.78, 0], 1, "#d0ba88", DETAIL.none, [0, PI / 2, 0])), corda([0.12, 1.66, 0.1], [0.12, 1.1, 0.1]), pc(cyl(0.17, 0.13, 0.28, 12), "#7a5c3e", [0.12, 0.94, 0.1], { surf: SURF.madeira, top: "#a88456" })];
  },
  // estandarte da estepe: argola, tridente e a crina, que hoje é pelo de cabra
  tugue: (_o, _c, r) => [pau([0, 1.35, 0], 2.7, 0.05, [0, 0, 0], CO, COT), viga(0.8, 0.12, 0.8, [0, 0.06, 0]), ferro(new THREE.TorusGeometry(0.2, 0.03, 6, 20), [0, 2.32, 0], [PI / 2, 0, 0], OURO, OUT), ...[-0.13, 0, 0.13].map((x) => ferro(new THREE.ConeGeometry(0.035, x ? 0.28 : 0.42, 6), [x, 2.82 + (x ? 0 : 0.07), 0], [0, 0, -x * 1.2], OURO, OUT)), ferro(ball(0.075), [0, 2.64, 0], [0, 0, 0], OURO, OUT), ...Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * 6.283, l = 0.8 + r() * 0.35; return tube([[cos(a) * 0.19, 2.32, sin(a) * 0.19], [cos(a) * 0.26, 2.3 - l * 0.5, sin(a) * 0.26], [cos(a) * 0.15, 2.3 - l, sin(a) * 0.15]], [0.05, 0.055, 0.008], i % 3 ? "#d8ccb8" : "#a89c88", "#f4ecdc", 5); })],
  // canteiro comprido: caixa de laje, terra escura e a planta de cada um. `n` quadrados
  horta(o, _c, r) {
    const n = o.n ?? 6, p: Geo[] = [pc(box(n - 0.1, 0.24, 0.92, 0.05), "#80776c", [0, 0.1, 0], { surf: SURF.cantaria, top: "#a89d8e" }), pc(box(n - 0.36, 0.1, 0.68, 0.03), "#3e2e20", [0, 0.23, 0], { surf: SURF.terra, top: "#5c4630" })];
    const m = Math.round(n * (o.v === "cevada" ? 5 : 2.2));
    for (let k = 0; k < m; k++) {
      const x = -n / 2 + 0.35 + ((k + 0.5) / m) * (n - 0.7), z = (k % 2 ? 0.15 : -0.15) + (r() - 0.5) * 0.08, q = 0.8 + r() * 0.35;
      if (o.v === "couve") p.push(smooth(ball(0.12 * q), "#7ea05a", [x, 0.36, z], [1, 0.85, 1], "#c0d890"), ...[0, 1, 2, 3, 4].map((i) => { const a = i * 1.257 + k; return smooth(ball(0.12 * q), "#4f7a3e", [x + cos(a) * 0.13 * q, 0.33, z + sin(a) * 0.13 * q], [0.9, 0.3, 0.9], "#86b060", DETAIL.none, [sin(a) * 0.6, 0, -cos(a) * 0.6]); }));
      else if (o.v === "nabo") p.push(smooth(ball(0.075 * q), "#c87a9a", [x, 0.3, z], [1, 0.8, 1], "#f4dce4"), ...[0, 1, 2, 3].map((i) => { const a = i * 1.57 + k; return tube([[x, 0.33, z], [x + cos(a) * 0.11, 0.55, z + sin(a) * 0.11], [x + cos(a) * 0.27, 0.62 * q, z + sin(a) * 0.27]], [0.016, 0.085, 0.02], "#4f8a3e", "#9ad066", 5); }));
      else { const e: V3 = [x + (r() - 0.5) * 0.2, 0.86 * q + 0.06, z * 1.4 + 0.06]; p.push(tube([[x, 0.26, z], [x, 0.6, z * 1.2], e], [0.02, 0.018, 0.016], "#a8923e", "#dcc468", 4), smooth(ball(0.05), "#d8b050", e, [0.8, 2.2, 0.8], "#f8dc88", DETAIL.none, [0.5, 0, (r() - 0.5) * 0.8])); }
    }
    return p;
  },
  // o alvo do treino: um ogro de palha, com a cara errada de quem nunca viu um
  "espantalho-ogro": () => [pau([0, 0.7, 0], 1.4, 0.08), pau([0, 1.25, 0], 1.9, 0.05, [0, 0, PI / 2]), pc(ball(0.42), "#a8843c", [0, 1.12, 0], { surf: SURF.palha, top: "#dcb85c", s: [1.05, 1.15, 0.8] }), pc(ball(0.27), "#8a9a5a", [0, 1.78, 0.02], { surf: SURF.pano, top: "#b0c078" }), ...[-1, 1].flatMap((s) => [chato(ball(0.045), "#f4ecd8", [s * 0.1, 1.84, 0.25]), chato(ball(0.022), "#c8302a", [s * 0.1, 1.84, 0.29]), smooth(new THREE.ConeGeometry(0.06, 0.34, 7), OS, [s * 0.2, 2.02, 0], 1, OST, DETAIL.none, [0, 0, -s * 0.7]), smooth(new THREE.ConeGeometry(0.03, 0.16, 6), OS, [s * 0.09, 1.7, 0.24], 1, OST)]), chato(box(0.26, 0.03, 0.03, 0.005), "#5a2a24", [0, 1.63, 0.23]), ...[[0.1, 1.2, 0.35, 0.3], [-0.16, 1.02, 0.33, -0.4], [0.2, 0.96, 0.3, 0.6]].flatMap(([x, y, z, a]) => mv([pau([0, 0, 0.3], 0.62, 0.011, [PI / 2, 0, 0], "#b98a52", "#d8b078"), chato(box(0.07, 0.006, 0.13, 0.001), CRT, [0, 0, 0.56]), chato(box(0.006, 0.07, 0.13, 0.001), CRT, [0, 0, 0.56])], x, z, a, y))],
  fogao(o, c) {
    c.chama(o.x, 0.42, o.z + 0.12, 5.8, 0.8);
    return [pc(box(1.5, 0.7, 0.8, 0.07), "#8a6a54", [0, 0.35, -0.1], { surf: SURF.tijolo, top: "#b08a70" }), chato(box(0.62, 0.42, 0.1, 0.04), "#1c1210", [0, 0.3, 0.28]), pc(box(0.7, 1.5, 0.5, 0.06), "#8a6a54", [0, 1.4, -0.26], { surf: SURF.tijolo, top: "#b08a70" }), ferro(lathe([[0.001, 0], [0.24, 0.03], [0.3, 0.16], [0.26, 0.32], [0.29, 0.34]], 14), [-0.42, 0.7, 0.04]), chato(cyl(0.26, 0.26, 0.01, 14), "#c8b088", [-0.42, 0.99, 0.04]), ...[0, 1, 2].map((k) => pc(ball(0.13), "#b8803e", [0.36 + (k % 2) * 0.2, 0.76 + (k === 2 ? 0.13 : 0), k * 0.05], { tex: 0, top: "#e8bc78", s: [1.1, 0.62, 1.1] }))];
  },
  // peixe branco secando no varal
  peixes: (_o, _c, r) => [pau([-0.8, 0.95, -0.2], 1.9, 0.045), pau([0.8, 0.95, -0.2], 1.9, 0.045), corda([-0.8, 1.72, -0.2], [0.8, 1.72, -0.2], 0.012, 0.08), corda([-0.8, 1.2, -0.2], [0.8, 1.2, -0.2], 0.012, 0.08), ...Array.from({ length: 11 }, (_, k) => mv(peixe(k), -0.62 + (k % 6) * 0.25 + (k > 5 ? 0.12 : 0), -0.18, (r() - 0.5) * 0.8, k < 6 ? 1.42 : 0.9)).flat()],
  berco(o) {
    const p: Geo[] = [viga(0.62, 0.06, 0.95, [0, 0.28, 0], [0, 0, 0], CO, COT), ...[-1, 1].flatMap((s) => [viga(0.05, 0.3, 0.95, [s * 0.31, 0.42, 0], [0, 0, -s * 0.12], CO, COT), viga(0.62, s < 0 ? 0.52 : 0.36, 0.05, [0, s < 0 ? 0.52 : 0.44, s * 0.48], [0, 0, 0], CO, COT), smooth(new THREE.TorusGeometry(0.46, 0.035, 5, 14, 1.5), CO, [0, 0.49, s * 0.36], 1, COT, DETAIL.wood, [0, 0, -2.32])])];
    if (o.v !== "vazio") p.push(pano(0.52, 0.16, 0.8, CRT, [0, 0.42, 0]), ...mv(faixa(0.52, 0.56, Math.round(o.x), [0, 0, 0], [-PI / 2, 0, 0]), 0, 0.14, 0, 0.53));
    return p;
  },
  tapete: (o) => { const k = o.n ?? 1; return tapete(1.9 + k * 0.8, 1.2 + k * 0.5, Math.round(o.x + o.z)); },
  // o mundo inteiro cabe em quatro muros: pintura de parede a parede
  "mapa-mundo"() {
    const p: Geo[] = [chato(box(4.6, 1.35, 0.03, 0.01), "#cdbf9c", [0, 1.22, -0.44])], q = (w: number, h: number, c: string, x: number, y: number, r = 0) => p.push(chato(box(w, h, 0.034, 0.003), c, [x, y, -0.435], [0, 0, r]));
    for (let k = 0; k < 40; k++) { const a = k / 40, s = a < 0.38 ? [-2.05 + (a / 0.38) * 4.1, 1.76] : a < 0.5 ? [2.05, 1.76 - ((a - 0.38) / 0.12) * 1.08] : a < 0.88 ? [2.05 - ((a - 0.5) / 0.38) * 4.1, 0.68] : [-2.05, 0.68 + ((a - 0.88) / 0.12) * 1.08]; q(0.3, 0.16, k % 2 ? "#7a7064" : "#948a7c", s[0], s[1], 0); }
    q(3.6, 0.88, "#a8b878", 0, 1.22), q(0.5, 0.36, "#8a5a3a", -1.1, 1.4), q(0.7, 0.28, "#8a5a3a", 0.1, 1.5), q(0.4, 0.34, "#8a5a3a", 1.4, 1.38), q(0.22, 0.22, "#3a6a8a", 0, 1.15, 0.78), q(0.7, 0.07, "#5a7a3e", -0.7, 0.95), q(0.7, 0.07, "#5a7a3e", 0.7, 0.95), q(0.7, 0.07, "#5a7a3e", 0.7, 1.05), q(0.14, 0.34, "#4a3628", -1.72, 1.2);
    for (let k = 0; k < 6; k++) q(0.05, 0.12, LA, -0.5 + k * 0.2, 1.24), p.push(chato(ball(0.035), "#e8c8a8", [-0.5 + k * 0.2, 1.33, -0.42]));
    for (const [x, y] of [[-2.2, 1.2], [2.2, 1.2]]) for (let k = 0; k < 3; k++) q(0.12, 0.02, "#5a3a2a", x, y - 0.12 + k * 0.1);
    return p;
  },
  "banco-escola": (_o, _c, r) => [viga(1.5, 0.09, 0.34, [0, 0.36, 0.34], [0, 0, 0], CO, COT), viga(1.6, 0.08, 0.42, [0, 0.62, -0.18], [0.08, 0, 0], CO, COT), ...[-0.62, 0.62].flatMap((x) => [viga(0.08, 0.36, 0.3, [x, 0.18, 0.34]), viga(0.08, 0.6, 0.34, [x, 0.3, -0.18])]), ...[-0.38, 0.36].map((x) => chato(box(0.34, 0.02, 0.24, 0.004), "#3a4048", [x, 0.68, -0.18], [0.08, (r() - 0.5) * 0.3, 0])), ...[-0.42, -0.34, 0.32, 0.42].map((x, k) => chato(box(0.03, 0.022, 0.09 + (k % 2) * 0.05, 0.002), CRT, [x, 0.684, -0.18], [0.08, k, 0]))],
  // brinquedo: ogro de pano remendado
  "ogro-pano": () => [pc(ball(0.17), "#8a9a5a", [0, 0.17, 0], { surf: SURF.pano, top: "#b8c884", s: [1, 1.05, 0.8] }), pc(ball(0.125), "#8a9a5a", [0, 0.42, 0.02], { surf: SURF.pano, top: "#b8c884" }), ...[-1, 1].flatMap((s) => [pc(ball(0.07), "#7a8a4e", [s * 0.18, 0.2, 0.05], { surf: SURF.pano, top: "#a8b874", s: [0.8, 1.5, 0.8], r: [0, 0, s * 0.5] }), pc(ball(0.08), "#7a8a4e", [s * 0.09, 0.05, 0.13], { surf: SURF.pano, top: "#a8b874", s: [0.8, 0.7, 1.4] }), chato(ball(0.02), "#2a2020", [s * 0.045, 0.45, 0.13]), smooth(new THREE.ConeGeometry(0.02, 0.08, 5), CR, [s * 0.04, 0.375, 0.13], 1, CRT)]), chato(box(0.1, 0.1, 0.02, 0.004), LA, [0.04, 0.17, 0.135], [0.1, 0, 0.2])],
  // moeda, bigorna pequena e feixe de haste
  pontas(_o, _c, r) {
    const p: Geo[] = [viga(2.6, 0.1, 0.8, [0, 0.78, -0.05], [0, 0, 0], CO, COT), ...[-1.15, 1.15].map((x) => viga(0.14, 0.76, 0.66, [x, 0.38, -0.05])), ferro(box(0.34, 0.1, 0.18, 0.02), [-0.7, 0.96, 0]), ferro(box(0.16, 0.14, 0.12, 0.02), [-0.7, 0.88, 0]), ...mv([pau([0, 0, 0], 0.4, 0.02, [0, 0, PI / 2]), ferro(box(0.09, 0.09, 0.18, 0.02), [0.2, 0, 0])], -0.36, 0.14, 0.5, 0.87)];
    for (let k = 0; k < 16; k++) p.push(ferro(cyl(0.05, 0.05, 0.014, 12), [-0.1 + r() * 0.4, 0.84 + (k % 4) * 0.015, -0.25 + r() * 0.35], [(r() - 0.5) * 0.3, 0, 0], OURO, OUT));
    for (let k = 0; k < 9; k++) p.push(ferro(new THREE.ConeGeometry(0.03, 0.12, 4), [0.42 + (k % 3) * 0.1, 0.85, -0.2 + Math.floor(k / 3) * 0.13], [PI / 2, 0, 0.3], OURO, OUT));
    for (let k = 0; k < 14; k++) p.push(pau([1.0 + (k % 5) * 0.03, 0.86 + Math.floor(k / 5) * 0.03, -0.05], 0.74, 0.011, [PI / 2, 0, 0], "#b98a52", "#d8b078"));
    return p;
  },
  // arcos de chifre pendurados: curva dupla
  arcos: () => [viga(2.0, 0.1, 0.1, [0, 1.55, -0.38]), viga(2.0, 0.1, 0.24, [0, 0.14, -0.3]), ...[-0.94, 0.94].map((x) => viga(0.1, 1.7, 0.1, [x, 0.85, -0.38])), ...[-0.6, -0.12, 0.36].flatMap((x, k) => [tube([[x + 0.05, 1.62, -0.24], [x + 0.2, 1.45, -0.24], [x, 1.18, -0.24], [x, 1.0, -0.24], [x, 0.82, -0.24], [x + 0.2, 0.55, -0.24], [x + 0.05, 0.38, -0.24]], [0.014, 0.024, 0.03, 0.026, 0.03, 0.024, 0.014], k % 2 ? "#5a3a24" : "#8a6a44", OST, 6), corda([x + 0.05, 1.61, -0.23], [x + 0.05, 0.39, -0.23], 0.006)]), pc(cyl(0.11, 0.09, 0.62, 10), CO, [0.74, 0.5, -0.2], { surf: SURF.couro, top: COT, r: [-0.1, 0, 0.08] }), ...[0, 1, 2, 3, 4].map((k) => chato(box(0.05, 0.14, 0.008, 0.002), k % 2 ? LAT : CRT, [0.7 + (k % 3) * 0.04, 0.88, -0.24 + (k % 2) * 0.05]))],
  alvo: () => [...[-1, 1].map((s) => pau([s * 0.42, 0.6, 0], 1.3, 0.05, [0.12, 0, s * 0.2])), pc(cyl(0.55, 0.55, 0.16, 22), "#b8933f", [0, 0.95, 0.06], { surf: SURF.palha, top: "#dcb85c", r: [PI / 2 - 0.1, 0, 0] }), ...[[0.4, "#e8dcc0"], [0.26, TU], [0.11, LA]].map(([R, c], k) => chato(cyl(R as number, R as number, 0.01, 22), c as string, [0, 0.95 + k * 0.001, 0.145 + k * 0.008], [PI / 2 - 0.1, 0, 0])), ...mv([pau([0, 0, 0.3], 0.62, 0.011, [PI / 2, 0, 0], "#b98a52", "#d8b078"), chato(box(0.08, 0.006, 0.13, 0.001), CRT, [0, 0, 0.56])], 0.04, 0.16, 0.1, 0.98)],
  // as faixas das famílias secando; `n` muda as famílias
  "varal-tear": (o, _c, r) => [pau([-2.2, 1, 0], 2, 0.055), pau([2.2, 1, 0], 2, 0.055), corda([-2.2, 1.92, 0], [2.2, 1.92, 0], 0.014, 0.06), ...Array.from({ length: 7 }, (_, k) => mv(faixa(0.36, 1.05 + (k % 3) * 0.14, (o.n ?? 1) * 7 + k, [0, 0, 0]), -1.75 + k * 0.58, 0, (r() - 0.5) * 0.2, 1.3 - (k % 3) * 0.07, (r() - 0.5) * 0.16)).flat()],
  tina: () => [pc(lathe([[0.44, 0], [0.5, 0.42], [0.54, 0.44], [0.46, 0.44], [0.42, 0.1]], 18), "#7a5c3e", [0, 0, 0], { surf: SURF.madeira, top: "#a88456" }), ferro(new THREE.TorusGeometry(0.485, 0.018, 5, 22), [0, 0.28, 0], [PI / 2, 0, 0]), chato(cyl(0.45, 0.45, 0.01, 18), "#3a8a8a", [0, 0.36, 0]), viga(0.36, 0.06, 0.7, [0.1, 0.5, 0.2], [0.5, 0.2, 0]), pano(0.3, 0.12, 0.2, LA, [-0.1, 0.38, -0.12], [0.2, 0.5, 0], LAT)],
  // ================================================================= a cisterna
  baldes: () => [[-0.4, 0, 0.2], [0.1, 0.12, 0.17], [0.5, -0.1, 0.19]].flatMap(([x, z, R]) => [pc(lathe([[R * 0.8, 0], [R, R * 1.7], [R * 0.86, R * 1.7], [R * 0.7, R * 0.4]], 14), "#7a5c3e", [x, 0, z], { surf: SURF.madeira, top: "#a88456" }), ferro(new THREE.TorusGeometry(R * 0.95, 0.012, 5, 16), [x, R * 1.2, z], [PI / 2, 0, 0]), chato(cyl(R * 0.86, R * 0.86, 0.01, 14), "#2a5a64", [x, R * 1.4, z])]),
  // fitas de nascimento: feixes pendurados do alto. `n` = largura
  fitas(o, _c, r) {
    const n = o.n ?? 3, p: Geo[] = [viga(n * 0.62, 0.08, 0.1, [0, 2.0, -0.38], [0, 0, 0], CO, COT)];
    for (let k = 0; k < n * 5; k++) {
      const x = (-0.5 + (k + 0.5) / (n * 5)) * n * 0.58, h = 1.0 + r() * 0.55, q = k % 8;
      p.push(chato(box(0.075, h, 0.014, 0.002), CORES[q], [x, 1.96 - h / 2, -0.31 + (k % 2) * 0.03], [(r() - 0.5) * 0.05, (r() - 0.5) * 0.5, 0]), ...[0.25, 0.5, 0.75].map((t) => chato(box(0.05, 0.05, 0.018, 0.002), CLAR[(q + 3) % 8], [x, 1.96 - h * t, -0.309 + (k % 2) * 0.03], [0, 0, PI / 4])), ferro(ball(0.024), [x, 1.95 - h, -0.3 + (k % 2) * 0.03], [0, 0, 0], OURO, OUT));
    }
    return p;
  },
  "canteiro-cogumelo"(o, c, r) {
    c.luz(o.x, 0.4, o.z, 1.7);
    const p: Geo[] = [pc(box(2.86, 0.3, 0.9, 0.05), "#5e4632", [0, 0.13, 0], { surf: SURF.madeira, top: "#8a6a48" }), pc(box(2.6, 0.12, 0.66, 0.04), "#34281e", [0, 0.27, 0], { surf: SURF.terra, top: "#54422e" })];
    for (let k = 0; k < 7; k++) p.push(placed(mushroomGeo(Math.floor(r() * 90)), [-1.15 + k * 0.38 + (r() - 0.5) * 0.1, 0.32, (r() - 0.5) * 0.36], 0.75 + r() * 0.5, r() * 6));
    for (let k = 0; k < 16; k++) { const h = 0.08 + r() * 0.13, x = -1.2 + r() * 2.4, z = (r() - 0.5) * 0.5; p.push(smooth(cyl(0.018, 0.024, h, 6), "#e8dcc8", [x, 0.32 + h / 2, z], 1, "#fff6e4"), smooth(ball(0.05), "#cdbba4", [x, 0.33 + h, z], [1, 0.55, 1], "#f4e8d4")); }
    // folha de livro meio enterrada
    if (o.x < 9 && o.z < 18) for (let k = 0; k < 4; k++) p.push(chato(box(0.26, 0.008, 0.34, 0.001), k % 2 ? "#cfc09a" : "#b8a880", [-0.8 + k * 0.5, 0.345, 0.1 - (k % 2) * 0.2], [(r() - 0.5) * 0.5, r() * 3, (r() - 0.5) * 0.4]));
    return p;
  },
  // o tanque: borda de cantaria e degraus; a água é um plano à parte, com o brilho das candeias
  cisterna(o, c) {
    const p: Geo[] = [], X = 8.05, Z = 3.55;
    for (const s of [-1, 1]) {
      for (let k = 0; k < 12; k++) p.push(pc(box(1.32, 0.42, 0.5, 0.05), k % 3 ? "#8a8278" : "#7d766c", [-7.42 + k * 1.35, 0.2, s * Z], { surf: SURF.cantaria, top: "#c4bbac", seed: k + s * 20 }));
      for (let k = 0; k < 5; k++) p.push(pc(box(0.5, 0.42, 1.34, 0.05), k % 2 ? "#8a8278" : "#7d766c", [s * X, 0.2, -2.74 + k * 1.37], { surf: SURF.cantaria, top: "#c4bbac", seed: k + s * 40 }));
    }
    p.push(chato(box(16, 0.02, 7, 0.004), "#0f2a30", [0, 0.06, 0]), chato(box(15.5, 0.022, 6.5, 0.004), "#17424a", [0, 0.09, 0]));
    // reflexos compridos e aros de quem subiu pra respirar
    for (let k = 0; k < 46; k++) { const x = ((k * 0.618) % 1 - 0.5) * 14.6, z = ((k * 0.377) % 1 - 0.5) * 5.6; p.push(chato(box(0.3 + (k % 5) * 0.16, 0.008, 0.028, 0.002), k % 3 ? "#2f7078" : "#6ab0b0", [x, 0.112, z], [0, ((k % 3) - 1) * 0.05, 0])); }
    for (const [x, z, R] of [[-5.4, 1.4, 0.4], [-1.6, -1.8, 0.55], [2.9, 1.6, 0.36], [6.1, -0.8, 0.5]]) for (const q of [1, 0.6]) p.push(chato(new THREE.TorusGeometry(R * q, 0.012, 4, 26), "#7ac0bc", [x, 0.116, z], [PI / 2, 0, 0]));
    for (const [x, z, a] of [[-5.2, 1.5, 0.5], [-1.4, -1.6, 2.2], [3.1, 1.5, 4], [6.3, -0.7, 5.4], [-3.4, 0.4, 1.3], [0.9, 0.2, 3.1]]) p.push(...mv([smooth(ball(0.13), "#c8d0d0", [0, 0, 0], [0.5, 0.35, 1.7], "#f0f4f4"), chato(new THREE.ConeGeometry(0.09, 0.16, 3), "#c8d0d0", [0, 0, -0.27], [PI / 2, 0, 0])], x, z, a, 0.1));
    c.luz(o.x, 0.6, o.z, 7);
    return p;
  },
  "pilastra-agua": () => [pc(box(0.66, 2.1, 0.66, 0.05), "#857e74", [0, 1.05, 0], { surf: SURF.cantaria, top: "#b8b0a4" }), pc(box(0.92, 0.24, 0.92, 0.06), "#8a8278", [0, 2.12, 0], { surf: SURF.cantaria, top: "#c4bbac" }), chato(box(0.69, 0.5, 0.69, 0.05), "#3c4a3a", [0, 0.24, 0]), chato(box(0.7, 0.05, 0.7, 0.05), "#8ab0a0", [0, 0.52, 0])],
  "rede-peixe"(_o, _c, r) {
    const p: Geo[] = [pau([-1.1, 0.7, 0], 1.4, 0.045), pau([1.1, 0.7, 0], 1.4, 0.045)];
    for (let k = 0; k <= 12; k++) { const x = -1.1 + (k / 12) * 2.2; p.push(corda([x, 1.3 - sin((k / 12) * PI) * 0.12, 0], [x + 0.18, 0.4 + r() * 0.1, 0.1], 0.006)); }
    for (let k = 0; k < 6; k++) p.push(corda([-1.1, 1.3 - k * 0.15, k * 0.02], [1.1, 1.3 - k * 0.15, k * 0.02], 0.007, 0.13));
    return [...p, ...mv(cesto(false, r), 0.5, 0.7), ...[0, 1, 2].flatMap((k) => mv(peixe(k), 0.44 + k * 0.07, 0.7, k * 2, 0.38, 1.4))];
  },
  // riscos de seca, um embaixo do outro, com data
  "marca-agua": () => [chato(box(0.05, 1.5, 0.02, 0.004), CAL, [-1, 1.05, -0.4]), ...Array.from({ length: 9 }, (_, k) => chato(box(k % 3 === 1 ? 1.7 : 0.55, 0.03, 0.02, 0.003), k % 3 === 1 ? LA : CAL, [k % 3 === 1 ? -0.15 : -0.72, 1.7 - k * 0.16, -0.395])), ...[1, 4, 7].flatMap((k) => Array.from({ length: 7 }, (_, j) => chato(box(0.14, 0.05, 0.02, 0.003), CAL, [-0.35 + (j % 4) * 0.26, 1.7 - k * 0.16 - 0.08 - (j > 3 ? 0.07 : 0), -0.395])))],
  // tear em pé, com o pano pela metade e a lançadeira largada
  tear(o, _c, r) {
    const k = ({ a: 0, b: 3, c: 5, d: 9 } as Record<string, number>)[o.v ?? "a"], p: Geo[] = [...[-1, 1].flatMap((s) => [viga(0.14, 2.0, 0.14, [s * 0.75, 1.0, 0]), viga(0.12, 0.12, 1.1, [s * 0.75, 0.08, 0.05])]), smooth(cyl(0.08, 0.08, 1.7, 10), "#7a5c3e", [0, 1.92, 0], 1, "#a88456", DETAIL.wood, [0, 0, PI / 2]), smooth(cyl(0.1, 0.1, 1.6, 10), "#7a5c3e", [0, 0.4, 0], 1, "#a88456", DETAIL.wood, [0, 0, PI / 2]), viga(1.5, 0.07, 0.07, [0, 1.42, 0.12])];
    for (let i = 0; i < 26; i++) p.push(chato(box(0.012, 1.45, 0.01, 0.002), CRT, [-0.6 + i * 0.048, 1.16, 0.02]));
    p.push(...faixa(1.24, 0.78, k, [0, 0.86, 0.045]), ...faixa(1.24, 0.16, k + 2, [0, 1.34, 0.045]).slice(0, 1), smooth(ball(0.06), OS, [0.3, 1.36, 0.1], [2.6, 0.5, 0.7], OST), corda([0.42, 1.36, 0.1], [0.72, 0.9, 0.3], 0.006, 0.1));
    return [...p, viga(1.0, 0.08, 0.34, [0, 0.42, 0.95], [0, 0, 0], CO, COT), ...[-0.4, 0.4].map((x) => viga(0.08, 0.4, 0.28, [x, 0.2, 0.95])), ...(r() < 0.6 ? [smooth(ball(0.12), CORES[k % 8], [0.95, 0.12, 0.7], 1, CLAR[k % 8])] : [])];
  },
  novelos: (_o, _c, r) => [...cesto(false, r), ...Array.from({ length: 9 }, (_, k) => smooth(ball(0.115), CORES[k % 8], [(k % 3 - 1) * 0.16 + (k > 7 ? 0.42 : 0), k > 7 ? 0.11 : 0.36 + Math.floor(k / 3) * 0.1, (Math.floor(k / 3) - 1) * 0.12], 1, CLAR[k % 8], DETAIL.cloth))],
  manjedoura: () => [viga(1.9, 0.08, 0.5, [0, 0.5, 0]), viga(1.9, 0.34, 0.06, [0, 0.66, 0.27], [0.2, 0, 0]), viga(1.9, 0.34, 0.06, [0, 0.66, -0.27], [-0.2, 0, 0]), ...[-0.8, 0.8].map((x) => viga(0.12, 0.5, 0.5, [x, 0.25, 0])), pc(ball(0.5), "#a8a05a", [0, 0.66, 0], { surf: SURF.palha, top: "#d0c87a", s: [1.7, 0.34, 0.5] })],
  // quarenta selas em cavaletes de parede; uma só com a manta por cima
  selas(_o, _c) {
    const p: Geo[] = [], sela = (u: boolean): Geo[] => [pc(ball(0.2), u ? "#8a5a3a" : CO, [0, 0, 0], { surf: SURF.couro, top: u ? "#c08a5c" : COT, s: [1, 0.5, 1.2] }), pc(ball(0.1), CO, [0, 0.13, 0.19], { surf: SURF.couro, top: COT, s: [1.1, 1.2, 0.4] }), pc(ball(0.12), CO, [0, 0.12, -0.2], { surf: SURF.couro, top: COT, s: [1.3, 1, 0.4] }), ...[-1, 1].map((s) => ferro(new THREE.TorusGeometry(0.05, 0.01, 4, 12), [s * 0.2, -0.24, 0])), ...[-1, 1].map((s) => chato(box(0.02, 0.2, 0.05, 0.004), CO, [s * 0.19, -0.1, 0]))];
    for (let y = 0; y < 3; y++) { p.push(viga(5.2, 0.07, 0.12, [0, 0.5 + y * 0.56, -0.38])); for (let k = 0; k < 7; k++) p.push(...mv(sela(y === 1 && k === 3), -2.25 + k * 0.75, -0.22, 0, 0.66 + y * 0.56)); }
    return [...p, pano(0.4, 0.05, 0.5, TU, [0, 1.14, -0.2], [0, 0, 0], TUT)];
  },
  "baias-vazias": () => [-2.6, -0.9, 0.8, 2.5].flatMap((x) => [viga(0.13, 1.35, 0.13, [x, 0.68, 0.5]), viga(0.09, 0.9, 0.95, [x, 0.6, 0]), ...(x > 2 ? [] : [chato(box(0.4, 0.14, 0.03, 0.01), CR, [x + 0.85, 1.62, -0.42]), ...[0, 1, 2].map((k) => chato(box(0.07, 0.02, 0.034, 0.002), "#4a3628", [x + 0.73 + k * 0.12, 1.62, -0.415])), ferro(new THREE.TorusGeometry(0.09, 0.016, 5, 14, 4.6), [x + 0.85, 1.32, -0.4], [0, 0, -0.75])])]),
  // ================================================================= a cava
  cestos: (_o, _c, r) => [...mv(cesto(true, r), -0.32, 0), ...mv(cesto(true, r), 0.3, 0.14), ...mv(cesto(false, r), 0.02, 0.56, 0.4, 0.1, 1.2)],
  // o marco de cada comandante: laje com o número em riscos e a faixa da família dele
  marco(o, _c, r) {
    const n = o.n ?? 1;
    return [pc(box(0.5, 0.95, 0.2, 0.06), "#857c71", [0, 0.46, 0], { surf: SURF.pedra, top: "#aca192", r: [-0.06, 0, (r() - 0.5) * 0.08], seed: n }), ...Array.from({ length: n }, (_, k) => chato(box(0.028, 0.17, 0.02, 0.003), CAL, [-0.15 + (k % 5) * 0.075, 0.72 - Math.floor(k / 5) * 0.2, 0.128 + Math.floor(k / 5) * 0.01], [-0.06, 0, 0])), chato(box(0.53, 0.085, 0.235, 0.05), CORES[(n * 3) % 8], [0, 0.32, 0.005], [-0.06, 0, 0]), chato(box(0.535, 0.02, 0.24, 0.05), CLAR[(n + 1) % 8], [0, 0.32, 0.005], [-0.06, 0, 0])];
  },
  "monte-terra"(o, _c, r) {
    const R = o.n ?? 1.3, p: Geo[] = [[0, 0, 1], [0.5, 0.3, 0.7], [-0.55, 0.2, 0.62]].map(([x, z, k]) => pc(lathe([[R * k, 0], [R * k * 0.84, R * k * 0.18], [R * k * 0.5, R * k * 0.5], [R * k * 0.2, R * k * 0.68], [0.001, R * k * 0.72]], 18), TER, [x * R, 0, z * R], { surf: SURF.terra, top: TERT }));
    for (let k = 0; k < 12; k++) { const a = r() * 6.28, d = R * (0.7 + r() * 0.5); p.push(placed(boulder(Math.floor(r() * 900), 1, "#6d6459", "#958a7c", null), [cos(a) * d, 0.05, sin(a) * d], 0.08 + r() * 0.12, r() * 6)); }
    return [...p, ...mv([pau([0, 0.7, 0], 1.4, 0.03), ferro(box(0.24, 0.3, 0.03, 0.02), [0, 0.02, 0])], 0.2 * R, 0.5 * R, 0.4, 0.55 * R, 0.25)];
  },
  picaretas: () => [-0.5, 0, 0.5].flatMap((x, k) => mv([pau([0, 0.6, 0], 1.2, 0.028), tube([[-0.34, 1.08, 0], [0, 1.2, 0], [0.34, 1.08, 0]], [0.008, 0.05, 0.008], FE, ACT, 6)], x, -0.1, (k - 1) * 0.2, 0, -0.22)),
  "picareta-quebrada": () => [pau([0, 0.05, 0], 0.7, 0.028, [0, 0.5, PI / 2]), pau([0.5, 0.05, 0.3], 0.5, 0.028, [0, -0.7, PI / 2]), tube([[-0.34, 0.06, 0.5], [0, 0.12, 0.42], [0.18, 0.06, 0.5]], [0.01, 0.05, 0.05], FE, ACT, 6)],
  // cada elmo numa lança; a de número doze espera
  "elmo-lanca": (o) => [pau([0, 0.75, 0], 1.5, 0.032), placed(boulder(500 + (o.n ?? 1), 1, "#7a7064", "#a89c8c", null), [0, 0.06, 0], 0.26, o.n ?? 1), ...((o.n ?? 1) < 12 ? elmo(1.42, o.n ?? 1) : [ferro(new THREE.ConeGeometry(0.05, 0.28, 6), [0, 1.62, 0], [0, 0, 0], ACO, ACT)]), chato(box(0.11, 0.42, 0.015, 0.003), CORES[((o.n ?? 1) * 3) % 8], [0.05, 0.98, 0.04], [0, 0.2, 0.1]), chato(box(0.112, 0.04, 0.018, 0.003), CLAR[((o.n ?? 1) + 1) % 8], [0.05, 1.05, 0.04], [0, 0.2, 0.1])],
  // a arca enorme do soldo, com quarenta moedas em fila no fundo
  "arca-soldo"(o, c) {
    c.luz(o.x, 0.9, o.z + 0.4, 3.2);
    const p: Geo[] = [viga(2.1, 0.1, 1.0, [0, 0.12, 0], [0, 0, 0], CO, COT), ...[-1, 1].flatMap((s) => [viga(2.1, 0.6, 0.09, [0, 0.42, s * 0.48], [0, 0, 0], CO, COT), viga(0.09, 0.6, 0.95, [s * 1.02, 0.42, 0], [0, 0, 0], CO, COT)]), viga(2.1, 0.09, 0.95, [0, 1.08, -0.72], [-1.25, 0, 0], CO, COT)];
    for (const x of [-0.85, 0, 0.85]) p.push(ferro(box(0.12, 0.62, 0.03, 0.006), [x, 0.42, 0.54]), ferro(box(0.12, 0.04, 0.95, 0.006), [x, 1.12, -0.7], [-1.25, 0, 0]));
    p.push(ferro(box(0.3, 0.26, 0.05, 0.02), [0, 0.6, 0.56], [0, 0, 0], OURO, OUT), chato(box(1.9, 0.02, 0.84, 0.004), "#3a2a20", [0, 0.2, 0]));
    for (let k = 0; k < 40; k++) p.push(ferro(cyl(0.045, 0.045, 0.016, 12), [-0.8 + (k % 10) * 0.178, 0.68, -0.24 + Math.floor(k / 10) * 0.16], [0, 0, 0], OURO, OUT));
    return [...p.slice(0, -40), viga(1.86, 0.03, 0.8, [0, 0.65, 0], [0, 0, 0], "#5a2a2a", "#7a3a3a"), ...p.slice(-40)];
  },
  "livro-soldo": () => [viga(0.9, 0.08, 0.6, [0, 0.8, 0], [0.18, 0, 0], CO, COT), viga(0.14, 0.8, 0.14, [0, 0.4, 0]), viga(0.6, 0.07, 0.5, [0, 0.05, 0]), pc(box(0.7, 0.07, 0.46, 0.015), "#5a2a24", [0, 0.87, 0.0], { surf: SURF.couro, top: "#7a3a30", r: [0.18, 0, 0] }), ...[-0.17, 0.17].map((x) => chato(box(0.32, 0.03, 0.42, 0.01), "#ece0c0", [x, 0.92, 0.0], [0.18, 0, -x * 0.3])), ...Array.from({ length: 12 }, (_, k) => chato(box(0.2, 0.004, 0.012, 0.001), "#6a5a48", [k % 2 ? 0.17 : -0.17, 0.94 - (Math.floor(k / 2) - 2.5) * 0.011, -0.14 + Math.floor(k / 2) * 0.055], [0.18, 0, 0]))],
  // cadeira do comandante: a sela do primeiro, em cima de um bloco que caiu pra dentro
  "cadeira-sela": () => [bloco(1.5, 0.62, 1.2, [0, 0.31, 0], [0, 0.04, 0], 4), bloco(1.9, 0.2, 1.7, [0, 0.1, 0.1], [0, 0, 0], 5), pc(ball(0.42), "#7a4a30", [0, 0.72, 0], { surf: SURF.couro, top: "#b07a50", s: [1, 0.5, 1.15] }), pc(ball(0.26), "#7a4a30", [0, 1.02, 0.4], { surf: SURF.couro, top: "#b07a50", s: [1, 1.1, 0.35] }), pc(ball(0.32), "#7a4a30", [0, 1.02, -0.44], { surf: SURF.couro, top: "#b07a50", s: [1.2, 1.2, 0.35] }), ferro(ball(0.07), [0, 1.34, 0.42], [0, 0, 0], OURO, OUT), ...mv(faixa(1.0, 0.9, 1, [0, 0, 0]), 0, 0.62, 0, 0.36, -0.06), ...[-1, 1].flatMap((s) => [chato(box(0.04, 0.5, 0.1, 0.008), CO, [s * 0.44, 0.5, 0.05]), ferro(new THREE.TorusGeometry(0.1, 0.02, 5, 14), [s * 0.47, 0.22, 0.05], [0, PI / 2, 0])])],
  // a planta: doze traços, cada um na cor do seu; o décimo passa do muro
  "mapa-tunel"() {
    const p: Geo[] = [chato(box(2.6, 1.3, 0.03, 0.01), "#c8b890", [0, 1.18, -0.42], [0, 0, 0.01]), ...[-1.3, 1.3].map((x) => pau([x, 1.18, -0.42], 1.5, 0.035))], pts = [[-1.1, 0.7], [-0.85, 0.74], [-0.62, 0.92], [-0.35, 0.8], [-0.4, 1.1], [-0.72, 1.24], [-0.6, 1.5], [-0.2, 1.46], [0.05, 1.3], [0.36, 1.4], [0.78, 1.42]];
    for (let k = 0; k + 1 < pts.length; k++) { const [a, b] = pts[k], [d, e] = pts[k + 1]; p.push(chato(box(Math.hypot(d - a, e - b) + 0.03, 0.035, 0.036, 0.003), CORES[(k * 3 + 3) % 8], [(a + d) / 2, (b + e) / 2, -0.415], [0, 0, Math.atan2(e - b, d - a)]), chato(ball(0.03), "#4a3628", [d, e, -0.4])); }
    p.push(chato(box(0.05, 1.1, 0.036, 0.003), "#6a6058", [0.6, 1.18, -0.414]), ...[0, 1, 2, 3].map((k) => chato(box(0.2, 0.018, 0.036, 0.002), "#8a3a2e", [0.98, 1.3 - k * 0.055, -0.412])));
    return p;
  },
  // o fim do túnel: terra socada, a raiz que já passou e um fio de luz
  "saida-lacrada"(o, c, r) {
    c.claro(o.x, o.z + 1.1, 1.5, 3.4, 0.6), c.luz(o.x, 1.5, o.z + 0.2, 3.6);
    const p: Geo[] = [...[-1.05, 1.05].map((x) => viga(0.22, 2.1, 0.22, [x, 1.05, -0.3])), viga(2.6, 0.24, 0.26, [0, 2.16, -0.3])];
    for (let k = 0; k < 16; k++) p.push(pc(ball(0.36), k % 3 ? TER : "#4a3828", [-0.85 + (k % 4) * 0.56, 0.24 + Math.floor(k / 4) * 0.46, -0.52 + (r() - 0.5) * 0.1], { surf: SURF.terra, top: TERT, s: [1.15, 0.86, 0.62] }));
    p.push(chato(box(0.34, 0.07, 0.04, 0.02), "#fff6d0", [0.24, 1.86, -0.18], [0, 0, 0.2]), chato(box(0.16, 0.04, 0.04, 0.01), "#fff6d0", [-0.2, 1.74, -0.18], [0, 0, -0.3]));
    for (let k = 0; k < 9; k++) p.push(tube([[-0.8 + k * 0.2, 2.1, -0.18], [-0.84 + k * 0.21 + (r() - 0.5) * 0.2, 1.8, -0.1], [-0.8 + k * 0.2 + (r() - 0.5) * 0.3, 1.62 - r() * 0.3, -0.12]], [0.018, 0.012, 0.004], "#b8a07a", "#e0cca4", 4));
    return [...p, ...mv([pau([0, 0.6, 0], 1.2, 0.028), tube([[-0.34, 1.08, 0], [0, 1.2, 0], [0.34, 1.08, 0]], [0.008, 0.05, 0.008], FE, ACT, 6)], -1.35, 0.1, 0.4, 0, -0.2)];
  },
};
export const doFortim = (o: Obra, c: CenaMina, r: () => number, i: number): Geo[] | null => DES[o.k as ObraFortim]?.(o, c, r, i) ?? null;

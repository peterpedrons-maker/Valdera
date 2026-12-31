import * as THREE from "three";
import type { Obra, ObraFundicao } from "../sim/data/mina";
import { corda } from "./cripta";
import { DETAIL } from "./detail";
import { mv, pau, viga } from "./estrada-marcos";
import { cadinho, chato, ferro, pano, type Geo } from "./ferrovale-pecas";
import { box, pc, wall } from "./kit";
import type { CenaMina } from "./mina";
import { SURF } from "./surface";
import { cyl, lathe, smooth } from "./village";

// Desenho das coisas da Fundição do Rei Morto. A planta e o motivo de cada uma estão em sim/data/fundicao.ts.
// Quatro matérias: tijolo queimado, barro de molde, bronze (novo, velho ou ainda aceso) e a madeira de quem trabalha.
type V3 = [number, number, number];
const { sin, cos, PI } = Math;
const BZ = "#8a5826", BZT = "#e2aa56", VE = "#4c6a5a", VET = "#8cb89c", BA = "#8e5034", BAT = "#c4845c", TJ = "#7a4632", TJT = "#b47a58", FO = "#241614", MD = "#5a4030", MDT = "#8e6a4a";
const esf = (n = 18) => new THREE.SphereGeometry(1, n, Math.round(n * 0.7));
const br = (g: Geo, p: V3, s: V3 | number = 1, r: V3 = [0, 0, 0], c = BZ, t = BZT) => smooth(g, c, p, s, t, DETAIL.metal, r);
const tab = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], s = 1) => viga(w, h, d, p, r, MD, MDT, s);
const tij = (w: number, h: number, d: number, p: V3) => wall(w, h, d, SURF.tijolo, TJ, TJT, p, 0.04);
const nu = (g: Geo, p: V3, s: V3 = [1, 1, 1], r: V3 = [0, 0, 0]): Geo => (g.type === "BufferGeometry" && ((g = g.index ? g.toNonIndexed() : g), g.computeVertexNormals()), g).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
const acende = (c: CenaMina, o: Obra, g: Geo[]) => void c.brilho.push(...mv(g, o.x, o.z, o.ry ?? 0));
const gira2 = (o: Obra, x: number, z: number): [number, number] => { const a = o.ry ?? 0; return [o.x + x * cos(a) + z * sin(a), o.z - x * sin(a) + z * cos(a)]; };
const crosta = (r: () => number, w: number, d: number, n: number, y: number): Geo[] => Array.from({ length: n }, () => chato(cyl(0.05 + r() * 0.09, 0.07 + r() * 0.1, 0.02, 6), "#5a2a1a", [(r() - 0.5) * w, y, (r() - 0.5) * d], [0, r() * 6, 0], "#8a4424"));
// um cilindro de ponta redonda entre dois pontos
const osso = (a: V3, b: V3, ra: number, rb: number): { g: Geo; p: V3; r: V3 } => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  return { g: cyl(rb, ra, d.length(), 16), p: A.add(B).multiplyScalar(0.5).toArray() as V3, r: [e.x, e.y, e.z] };
};

// ---- rosto de estátua: crânio, testa, nariz, boca, orelha e o que cada um usava. `n` escolhe de quem é
function cabeca(n: number, k: number, c: string, t: string): Geo[] {
  const q: Geo[] = [], e = (p: V3, s: V3, r: V3 = [0, 0, 0], cor = c) => void q.push(smooth(esf(14), cor, p.map((v) => v * k) as V3, s.map((v) => v * k) as V3, t, DETAIL.metal, r)), gordo = [1, 1.16, 0.92, 1.08][n % 4];
  e([0, 0.62, 0], [0.36 * gordo, 0.46, 0.42]), e([0, 0.36, 0.08], [0.28 * gordo, 0.24, 0.32]), e([0, 0.12, -0.02], [0.22, 0.2, 0.22]);
  q.push(smooth(cyl(0.34 * k, 0.4 * k, 0.12 * k, 16), c, [0, 0.05 * k, 0], 1, t, DETAIL.metal));
  for (const s of [-1, 1]) e([s * 0.15, 0.74, 0.36], [0.13, 0.045, 0.08], [0, 0, s * -0.12]), e([s * 0.14, 0.655, 0.36], [0.075, 0.035, 0.05], [0, 0, 0], FO), e([s * 0.36 * gordo, 0.6, 0], [0.05, 0.12, 0.09]), e([s * 0.17, 0.5, 0.32], [0.11, 0.09, 0.08]);
  e([0, 0.58, 0.43], [0.055, 0.14, 0.08], [0.2, 0, 0]), e([0, 0.52, 0.46], [0.08, 0.06, 0.07]), e([0, 0.385, 0.385], [0.12, 0.022, 0.04], [0, 0, 0], FO), e([0, 0.345, 0.37], [0.1, 0.035, 0.05]);
  if (n % 5 === 0) for (let i = 0; i < 7; i++) e([(i - 3) * 0.075, 0.24 - (3 - Math.abs(i - 3)) * 0.045, 0.28], [0.055, 0.17, 0.07]); // barba
  if (n % 5 === 1) e([0, 0.98, -0.16], [0.36, 0.2, 0.34]), e([0, 1.18, -0.26], [0.19, 0.17, 0.19]); // coque
  if (n % 5 === 2) q.push(smooth(cyl(0.5 * k, 0.54 * k, 0.05 * k, 20), c, [0, 0.9 * k, 0], 1, t, DETAIL.metal), smooth(cyl(0.3 * k, 0.36 * k, 0.26 * k, 16), c, [0, 1.03 * k, 0], 1, t, DETAIL.metal)); // chapéu
  if (n % 5 === 3) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) e([s * (0.36 - i * 0.01), 0.62 - i * 0.13, -0.05 + i * 0.03], [0.09, 0.09, 0.09]); // tranças
  if (n % 5 === 3 || n % 5 === 4) e([0, 0.86, -0.06], [0.39, 0.25, 0.4]);
  return q;
}
// panela, sino de bicho, chave, ferradura, candelabro: o que cada casa entregou
function traste(i: number, r: () => number, p: V3, rot: V3): Geo[] {
  const [c, t] = [[BZ, BZT], ["#a8683a", "#eab078"], [VE, VET], ["#5a5a62", "#a0a0aa"]][Math.floor(r() * 4)], m = (g: Geo) => ferro(g, [0, 0, 0], [0, 0, 0], c, t), k = 0.85 + r() * 0.5;
  const q: Geo[] = i % 6 === 0 ? [m(lathe([[0.001, 0], [0.2, 0], [0.25, 0.06], [0.26, 0.24], [0.29, 0.26], [0.24, 0.26], [0.22, 0.05], [0.001, 0.03]], 16)), m(box(0.36, 0.03, 0.05, 0.01).translate(0.42, 0.2, 0))]
    : i % 6 === 1 ? [m(lathe([[0.17, 0], [0.13, 0.1], [0.1, 0.24], [0.001, 0.28]], 12)), m(new THREE.TorusGeometry(0.05, 0.015, 5, 10).translate(0, 0.32, 0))]
      : i % 6 === 2 ? [m(new THREE.TorusGeometry(0.09, 0.024, 6, 14)), m(cyl(0.022, 0.022, 0.4, 7).translate(0, -0.28, 0)), m(box(0.1, 0.05, 0.03, 0.005).translate(0.06, -0.44, 0)), m(box(0.07, 0.04, 0.03, 0.005).translate(0.05, -0.36, 0))]
        : i % 6 === 3 ? [m(new THREE.TorusGeometry(0.13, 0.034, 6, 16, 4.4))]
          : i % 6 === 4 ? [m(cyl(0.14, 0.16, 0.04, 14)), m(cyl(0.025, 0.035, 0.4, 8).translate(0, 0.2, 0)), m(cyl(0.08, 0.04, 0.06, 12).translate(0, 0.42, 0))]
            : [m(lathe([[0.001, 0], [0.3, 0.02], [0.33, 0.05], [0.001, 0.04]], 20))];
  return q.map((g) => nu(g, p, [k, k, k], rot));
}

// ---- o rei deitado, de barriga pra cima, mãos cruzadas na espada. A cara e o peito ficam rentes ao chão: é por cima dele que se passa.
// `aceso`: que partes ainda estão quentes (pernas correm com a ala do barro, o resto com a do fogo)
function rei(c: CenaMina, o: Obra, tem: (parte: "perna" | "tronco") => "nada" | "aceso" | "frio"): Geo[] {
  const q: Geo[] = [], luz: Geo[] = [];
  const p = (parte: "perna" | "tronco", g: Geo, at: V3, s: V3 = [1, 1, 1], r: V3 = [0, 0, 0], claro = false) => { const e = tem(parte); if (e === "nada") return; if (e === "aceso") luz.push(nu(g, at, s, r)); else if (g.type === "BufferGeometry" || g.type === "BoxGeometry") q.push(pc(g, claro ? "#a8742e" : BZ, at, { surf: SURF.ferro, top: claro ? "#f4cc7a" : BZT, s, r, vary: 0.03 })); else q.push(br(g, at, s, r, claro ? "#a8742e" : BZ, claro ? "#f4cc7a" : BZT)); };
  const E = (parte: "perna" | "tronco", at: V3, s: V3, r: V3 = [0, 0, 0], claro = false) => p(parte, esf(22), at, s, r, claro), T = (parte: "perna" | "tronco", a: V3, b: V3, ra: number, rb: number, claro = false) => { const k = osso(a, b, ra, rb); p(parte, k.g, k.p, [1, 1, 1], k.r, claro); };
  // manto aberto embaixo dele, com a barra de arminho
  for (const [parte, L, z] of [["perna", 5.4, 2.9], ["tronco", 4.6, -2.0]] as ["perna" | "tronco", number, number][]) { if (tem(parte) === "aceso") q.push(chato(box(4.5, 0.3, L, 0.12), "#3e1c10", [0, -0.98, z], [0, 0, 0], "#5a2814")); else p(parte, box(4.5, 0.3, L, 0.12), [0, -0.98, z]); }
  for (const s of [-1, 1]) for (let i = 0; i < 13; i++) E(i > 5 ? "perna" : "tronco", [s * 2.16, -0.84, -3.9 + i * 0.76], [0.17, 0.15, 0.34], [0, 0, 0], true);
  // saia da túnica em pregas, e as botas
  E("perna", [0, -0.86, 2.6], [1.75, 0.6, 2.9]);
  for (let i = -4; i <= 4; i++) T("perna", [i * 0.34, -0.42 - Math.abs(i) * 0.05, 0.1], [i * 0.42, -0.44 - Math.abs(i) * 0.06, 4.75], 0.21, 0.27);
  p("perna", box(3.7, 0.2, 0.26, 0.07), [0, -0.34, 4.7], [1, 1, 1], [0, 0, 0], true);
  for (const s of [-1, 1]) E("perna", [s * 0.62, -0.42, 5.2], [0.4, 0.46, 0.44]), E("perna", [s * 0.7, -0.12, 5.34], [0.3, 0.2, 0.3]);
  // tronco: peito, barriga, cinto
  E("tronco", [0, -0.64, -1.75], [1.62, 0.66, 1.5]), E("tronco", [0, -0.68, -0.4], [1.42, 0.62, 1.2]), p("tronco", box(2.7, 0.34, 0.34, 0.08), [0, -0.3, 0.42], [1, 1, 1], [0, 0, 0], true), E("tronco", [0, -0.14, 0.44], [0.3, 0.1, 0.26], [0, 0, 0], true);
  // corrente do peito e a medalha
  for (let i = -5; i <= 5; i++) E("tronco", [i * 0.2, -0.06 - Math.abs(i) * 0.03, -2.0 + (25 - i * i) * 0.024], [0.13, 0.08, 0.13], [0, 0, 0], true);
  E("tronco", [0, 0.0, -1.24], [0.27, 0.09, 0.27], [0, 0, 0], true);
  for (const s of [-1, 1]) {
    E("tronco", [s * 1.42, -0.5, -2.45], [0.74, 0.58, 0.78]); // ombro, com a ombreira
    for (const k of [0, 1, 2]) p("tronco", new THREE.TorusGeometry(0.62 - k * 0.1, 0.07, 7, 22), [s * (1.46 + k * 0.07), -0.36 - k * 0.04, -2.3 + k * 0.24], [1, 1, 0.8], [PI / 2 - 0.3, 0, s * 0.35], true);
    T("tronco", [s * 1.72, -0.42, -2.0], [s * 1.62, -0.3, -0.55], 0.36, 0.31), E("tronco", [s * 1.62, -0.3, -0.5], [0.34, 0.32, 0.34]), T("tronco", [s * 1.62, -0.28, -0.5], [s * 0.36, -0.06, -0.16], 0.3, 0.2);
    E("tronco", [s * 0.24, 0.0, -0.12 + s * 0.1], [0.3, 0.15, 0.26]); for (let i = 0; i < 4; i++) E("tronco", [s * (0.02 - i * 0.0) , 0.08, -0.3 + i * 0.12 + s * 0.1], [0.2, 0.075, 0.062]);
  }
  // a espada, do peito aos pés
  T("tronco", [0, 0.0, -0.75], [0, 0.0, 0.5], 0.09, 0.09, true), E("tronco", [0, 0.0, -0.86], [0.17, 0.12, 0.17], [0, 0, 0], true), p("tronco", box(1.5, 0.13, 0.2, 0.05), [0, -0.02, 0.62], [1, 1, 1], [0, 0, 0], true);
  p("perna", box(0.42, 0.1, 3.7, 0.045), [0, -0.1, 2.5]), p("perna", box(0.12, 0.13, 3.5, 0.03), [0, -0.09, 2.45], [1, 1, 1], [0, 0, 0], true), p("perna", new THREE.ConeGeometry(0.29, 0.5, 4).scale(1, 1, 0.25).rotateX(PI / 2), [0, -0.1, 4.55]);
  // cabeça: rosto largo, barba em gomos, olhos fechados e a coroa
  const H = -3.72;
  T("tronco", [0, -0.6, -2.9], [0, -0.5, H + 0.4], 0.5, 0.42), E("tronco", [0, -0.55, H - 0.1], [0.72, 0.64, 0.86]), E("tronco", [0, -0.3, H + 0.38], [0.56, 0.36, 0.46]);
  for (const s of [-1, 1]) E("tronco", [s * 0.28, 0.0, H - 0.3], [0.26, 0.09, 0.09], [0, s * -0.16, 0]), E("tronco", [s * 0.27, -0.01, H - 0.12], [0.15, 0.06, 0.08]), E("tronco", [s * 0.36, -0.07, H + 0.16], [0.22, 0.13, 0.2]), E("tronco", [s * 0.74, -0.52, H], [0.1, 0.2, 0.2]), E("tronco", [s * 0.2, 0.0, H + 0.38], [0.24, 0.09, 0.09], [0, s * 0.35, 0], true);
  E("tronco", [0, 0.04, H + 0.04], [0.1, 0.13, 0.26]), E("tronco", [0, 0.05, H + 0.22], [0.14, 0.11, 0.11]);
  for (let i = -4; i <= 4; i++) E("tronco", [i * 0.13, -0.1 - Math.abs(i) * 0.04, H + 0.86 - Math.abs(i) * 0.08], [0.1, 0.12, 0.42 - Math.abs(i) * 0.045], [0, i * -0.1, 0], true);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) E("tronco", [s * (0.7 + i * 0.05), -0.5, H - 0.3 + i * 0.32], [0.17, 0.2, 0.26], [0, 0, 0], true); // cabelo caído dos lados
  p("tronco", cyl(0.8, 0.74, 0.34, 24).rotateX(-PI / 2), [0, -0.52, H - 0.78], [1, 1, 1], [0, 0, 0], true);
  for (let i = 0; i < 9; i++) { const a = (i / 8) * PI; p("tronco", new THREE.ConeGeometry(0.13, 0.56, 7).rotateX(-PI / 2), [cos(a) * 0.78, -0.52 + sin(a) * 0.52, H - 1.16], [1, 1, 1], [0, 0, 0], true), E("tronco", [cos(a) * 0.78, -0.52 + sin(a) * 0.52, H - 1.46], [0.08, 0.08, 0.08], [0, 0, 0], true); }
  acende(c, o, luz);
  return q;
}
const molde = (): Geo[] => [ // a caixa de barro, com cinta de ferro
  ...[-1, 1].flatMap((s) => [pc(box(0.95, 2.3, 12.2, 0.12), BA, [s * 2.95, -1.32, 0], { surf: SURF.reboco, top: BAT }), ...[-4.4, -1.5, 1.5, 4.4].flatMap((z) => [ferro(box(0.12, 2.34, 0.34, 0.03), [s * 3.42, -1.3, z]), ferro(box(1.06, 0.07, 0.34, 0.02), [s * 2.95, -0.15, z]), ferro(cyl(0.07, 0.07, 0.08, 8), [s * 2.7, -0.1, z]), ferro(cyl(0.07, 0.07, 0.08, 8), [s * 3.2, -0.1, z])])]),
  ...[-1, 1].map((s) => pc(box(5.2, 2.3, 0.7, 0.12), BA, [0, -1.32, s * 5.78], { surf: SURF.reboco, top: BAT })), chato(box(5, 0.1, 11.2), "#3a1e14", [0, -1.3, 0], [0, 0, 0], "#4a281a"),
];

const DES: Record<ObraFundicao, (o: Obra, c: CenaMina, r: () => number, i: number) => Geo[]> = {
  // vazio, meio (pernas frias, o resto aceso), quente, frio
  "rei-molde"(o, c) {
    const v = o.v ?? "frio", est = (parte: string) => (v === "frio" ? "frio" : v === "quente" ? "aceso" : v === "meio" ? (parte === "perna" ? "frio" : "aceso") : "nada") as "frio" | "aceso" | "nada";
    if (v !== "frio" && v !== "vazio") for (const [x, z, k] of [[0, -3.6, 6], [-1.6, -1.6, 5], [1.6, -1.6, 5], [0, 0.4, 5]]) c.luz(o.x + x, 1, o.z + z, k);
    if (v === "meio" || v === "quente") acende(c, o, [-1, 1].map((s) => nu(box(0.1, 0.05, v === "meio" ? 5 : 11), [s * 2.38, -0.5, v === "meio" ? -2.8 : 0])));
    for (const [x, z] of [[-5, -3], [5, 3], [-5, 4], [5, -4]]) c.luz(o.x + x, -1.2, o.z + z, 4);
    return [...molde(), ...rei(c, o, est)];
  },
  // o mesmo molde, visto de baixo e aberto por dentro: a forma dele no barro, e um resto de metal
  "molde-vazio"(o, c, r) {
    c.luz(o.x, 0.9, o.z, 6), c.luz(o.x, 0.8, o.z + 3, 4);
    const q: Geo[] = [...[-1, 1].flatMap((s) => [pc(box(0.7, 0.66, 9.2, 0.12), BA, [s * 2.65, 0.32, 0], { surf: SURF.reboco, top: BAT }), ...[-3.4, 0, 3.4].map((z) => ferro(box(0.78, 0.72, 0.3, 0.03), [s * 2.66, 0.34, z]))]), pc(box(5.2, 0.66, 0.6, 0.1), BA, [0, 0.32, 4.4], { surf: SURF.reboco, top: BAT }), pc(box(5.2, 0.66, 0.6, 0.1), BA, [0, 0.32, -4.4], { surf: SURF.reboco, top: BAT }), pc(box(4.7, 0.3, 8.4, 0.05), BA, [0, 0.16, 0], { surf: SURF.reboco, top: "#b87850" })];
    const f = (p: V3, s: V3) => q.push(chato(esf(20), FO, p, [0, 0, 0], "#3a201a").translate(-p[0], -p[1], -p[2]).scale(...s).translate(...p));
    f([0, 0.3, -3.3], [0.62, 0.05, 0.72]), f([0, 0.3, -1.5], [1.35, 0.05, 1.3]), f([0, 0.3, -2.5], [0.5, 0.05, 0.7]), f([0, 0.3, 0.6], [1.24, 0.05, 1.7]); for (const s of [-1, 1]) f([s * 1.25, 0.3, -1.9], [0.62, 0.05, 0.66]), f([s * 1.55, 0.3, -0.6], [0.42, 0.05, 1.6]), f([s * 0.62, 0.3, 2.4], [0.6, 0.05, 1.85]);
    // por onde ele saiu: a beira partida, e cacos em volta
    for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = 3.1 + r() * 1.3; q.push(pc(box(0.24 + r() * 0.4, 0.12 + r() * 0.16, 0.2 + r() * 0.3, 0.03), BA, [sin(a) * d * 1.05, 0.1, cos(a) * d * 1.5], { surf: SURF.reboco, top: BAT, r: [r(), r() * 6, r()] })); }
    acende(c, o, [nu(esf(14), [0.5, 0.34, 2.9], [0.36, 0.03, 0.8]), nu(esf(14), [-0.62, 0.34, 1.9], [0.3, 0.03, 0.5]), nu(esf(14), [0.1, 0.34, -1.2], [0.7, 0.03, 0.5]), nu(esf(14), [0, 0.34, -3.3], [0.3, 0.03, 0.3])]);
    return q;
  },
  // canaleta de tijolo com o metal correndo. Baixa: passa-se por cima
  "canal-fogo"(o, c, r) {
    const L = o.n ?? 4; acende(c, o, [nu(box(L, 0.05, 0.42), [0, 0.035, 0]), ...Array.from({ length: Math.round(L * 1.4) }, () => nu(esf(8), [(r() - 0.5) * (L - 0.4), 0.06, (r() - 0.5) * 0.22], [0.12 + r() * 0.1, 0.025, 0.07]))]);
    for (let k = 0.8; k < L; k += 1.9) { const [x, z] = gira2(o, k - L / 2, 0); c.luz(x, 0.5, z, 3); }
    return [...[-1, 1].map((s) => tij(L + 0.2, 0.18, 0.17, [0, 0.03, s * 0.29])), ...[-1, 1].map((s) => tij(0.16, 0.18, 0.7, [s * (L / 2 + 0.04), 0.03, 0])), ...crosta(r, L - 0.4, 0.3, Math.round(L * 1.6), 0.07)];
  },
  // forno de barriga, com a boca aberta e a chaminé que some no teto
  "forno-tijolo"(o, c, r) {
    c.luz(o.x, 1.1, o.z + 1.5, 6.4), c.luz(o.x, 0.7, o.z + 2.6, 4);
    acende(c, o, [nu(new THREE.CircleGeometry(0.52, 20, 0, PI), [0, 0.52, 1.3]), nu(box(1.04, 0.3, 0.05), [0, 0.38, 1.28]), ...Array.from({ length: 9 }, () => nu(esf(8), [(r() - 0.5) * 0.9, 0.24, 1.36 + r() * 0.2], [0.1, 0.09, 0.1])), nu(cyl(0.06, 0.06, 0.05, 8), [-0.78, 1.14, 0.8], [1.4, 1, 1.4]), nu(cyl(0.06, 0.06, 0.05, 8), [0.78, 1.14, 0.8], [1.4, 1, 1.4])]);
    const q: Geo[] = [pc(lathe([[1.3, 0], [1.34, 0.5], [1.22, 1.1], [0.92, 1.6], [0.5, 1.95], [0.4, 2.1]], 26), TJ, [0, 0, -0.1], { surf: SURF.tijolo, top: TJT }), pc(cyl(0.36, 0.42, 1.2, 14), TJ, [0, 2.5, -0.2], { surf: SURF.tijolo, top: TJT }), ferro(new THREE.TorusGeometry(1.3, 0.05, 6, 30), [0, 0.86, -0.1], [PI / 2, 0, 0]), ferro(new THREE.TorusGeometry(1.0, 0.045, 6, 28), [0, 1.52, -0.1], [PI / 2, 0, 0])];
    for (let i = 0; i < 9; i++) { const a = (i / 8) * PI; q.push(pc(box(0.24, 0.22, 0.42, 0.03), "#8a5a40", [cos(a) * 0.64, 0.54 + sin(a) * 0.62, 1.32], { surf: SURF.cantaria, top: "#c08a68", r: [0, 0, a + PI / 2] })); }
    q.push(...[-1, 1].map((s) => pc(box(0.24, 0.5, 0.42, 0.03), "#8a5a40", [s * 0.64, 0.28, 1.32], { surf: SURF.cantaria, top: "#c08a68" })), tij(1.7, 0.2, 0.8, [0, 0.1, 1.5]));
    // a porta de ferro, escancarada, e a lenha
    q.push(ferro(box(0.6, 0.72, 0.06, 0.02), [-1.02, 0.66, 1.72], [0, -1.0, 0]), ...[0, 1, 2, 3, 4, 5].map((k) => pau([1.62 + (k % 3) * 0.2, 0.12 + Math.floor(k / 3) * 0.2, 0.9], 0.9, 0.1, [PI / 2, 0, 0.06 * k], "#4a3226", "#7a5a40")), ferro(cyl(0.02, 0.02, 1.7, 6), [1.34, 0.86, 1.3], [0.16, 0, -0.1]));
    return q;
  },
  // o mesmo rosto, fila por fila. n: 0 a 2, barro; 3 em diante, bronze que deu errado
  "estante-cabeca"(o, _c, r) {
    const n = o.n ?? 0, barro = n < 3, L = barro ? (n === 2 ? 1.9 : 2.0) : 3.4, D = barro && n !== 2 ? 1.5 : 0.7, q: Geo[] = [];
    for (const x of [-1, 1]) for (const z of [-1, 1]) q.push(tab(0.12, 2.0, 0.12, [x * (L / 2 - 0.06), 1, z * (D / 2 - 0.06)]));
    for (let k = 0; k < 3; k++) { const y = 0.16 + k * 0.66; q.push(tab(L, 0.07, D, [0, y, 0], [0, 0, (r() - 0.5) * 0.02], k + 2)); const F = D > 1 ? 2 : 1, N = Math.floor((L - 0.1) / 0.46); for (let f = 0; f < F; f++) for (let i = 0; i < N; i++) { if (r() < 0.12) continue; const cor = barro ? [BA, BAT] : r() < 0.55 ? [VE, VET] : [BZ, BZT]; q.push(...mv(cabeca(barro ? (k * 7 + i + n) % 11 < 7 ? 0 : i + k : i * 3 + k + n, 0.4, cor[0], cor[1]), (i - (N - 1) / 2) * 0.46, F > 1 ? (f ? 0.36 : -0.36) : 0.02, F > 1 && !f ? PI : (r() - 0.5) * 0.3, y + 0.035)); } }
    return q;
  },
  sucata(o, c, r) {
    const k = o.n ?? 1, q: Geo[] = [pc(new THREE.SphereGeometry(1, 16, 8, 0, 6.3, 0, PI / 2), "#4a3a2e", [0, -0.05, 0], { surf: SURF.cascalho, top: "#7a5e46", s: [1.25 * k, 0.72 * k, 1.05 * k] })];
    for (let i = 0; i < 46 * k; i++) { const a = r() * 6.28, d = Math.sqrt(r()), y = Math.sqrt(Math.max(0, 1 - d * d)) * 0.72 * k; q.push(...traste(i, r, [cos(a) * d * 1.25 * k, y + 0.03, sin(a) * d * 1.05 * k], [(r() - 0.5) * 2, r() * 6, (r() - 0.5) * 2])); }
    for (let i = 0; i < 7 * k; i++) { const a = r() * 6.28; q.push(...traste(i + 2, r, [cos(a) * 1.6 * k, 0.06, sin(a) * 1.35 * k], [PI / 2, 0, r() * 6])); }
    c.luz(o.x, 1.2, o.z, 2.6 * k); return q;
  },
  // fole de parede, do tamanho de uma cama, com o bico pra dentro da sala
  "fole-parede"(o, c) {
    c.gira([tab(1.5, 0.1, 2.3, [0.1, 0, 0], [0, 0, 0], 3), pau([-0.1, 0.1, 1.3], 0.8, 0.05, [PI / 2, 0, 0], MD, MDT), ...[-0.8, 0, 0.8].map((z) => ferro(box(1.54, 0.05, 0.1, 0.01), [0.1, 0.06, z]))], [o.x, 1.34, o.z], "balanca", o.n ? 0.8 : 1);
    return [tab(1.6, 0.14, 2.4, [0.1, 0.42, 0], [0, 0, 0], 5), ...[-0.9, 0.9].map((z) => tab(1.4, 0.36, 0.16, [0.1, 0.18, z])), ...Array.from({ length: 6 }, (_, k) => pc(box(1.42 - (k % 2) * 0.14, 0.13, 2.2 - (k % 2) * 0.14, 0.05), k % 2 ? "#4a2a1e" : "#7a4632", [0.1, 0.56 + k * 0.13, 0], { surf: SURF.couro, top: k % 2 ? "#6a4030" : "#b07858" })), ferro(new THREE.ConeGeometry(0.26, 1.0, 14), [-1.1, 0.72, 0], [0, 0, PI / 2]), ferro(new THREE.TorusGeometry(0.2, 0.05, 7, 16), [-0.78, 0.72, 0], [0, PI / 2, 0])];
  },
  "cabeca-refugo": (o, _c, _r, i) => mv(cabeca(i * 3 + 1, (o.n ?? 1) * 1.25, i % 2 ? VE : BZ, i % 2 ? VET : BZT), 0, 0, 0, i % 3 ? 0 : 0.1, i % 3 ? 0 : -0.35, i % 3 ? 0 : 0.2),
  // bancada: o rosto pela metade, a espátula, o balde
  "mesa-barro": (_o, _c, r) => [tab(1.9, 0.1, 0.95, [0, 0.8, 0]), ...[-0.8, 0.8].flatMap((x) => [-0.36, 0.36].map((z) => tab(0.12, 0.78, 0.12, [x, 0.39, z]))), ...mv(cabeca(0, 0.62, BA, BAT), -0.3, 0, 0.3, 0.85), smooth(esf(12), BA, [0.5, 0.94, 0.1], [0.24, 0.14, 0.2], BAT, DETAIL.plaster), ...[0, 1, 2].map((k) => pau([0.2 + k * 0.12, 0.87, -0.3], 0.34, 0.014, [PI / 2, 0, 0.3 * k])), pano(0.5, 0.03, 0.4, "#8a7a66", [0.74, 0.87, -0.2], [0, 0.4, 0], "#c0b098"), ...Array.from({ length: 7 }, () => pc(box(0.1, 0.04, 0.08, 0.01), BA, [(r() - 0.5) * 2.2, 0.02, 0.6 + r() * 0.3], { tex: 0, top: BAT }))],
  // a cabeça que estão lixando, em cima do tambor
  "mesa-cinzel": (_o, _c, r) => [tab(2, 0.14, 2, [0, 0.66, 0], [0, 0, 0], 3), ...[-0.8, 0.8].flatMap((x) => [-0.8, 0.8].map((z) => tab(0.18, 0.62, 0.18, [x, 0.31, z]))), ...mv(cabeca(4, 1.5, BZ, BZT), 0, -0.1, 0.25, 0.72), ...[0, 1, 2, 3].flatMap((k) => mv([ferro(box(0.05, 0.03, 0.34, 0.008), [0, 0, 0]), tab(0.07, 0.07, 0.16, [0, 0, -0.22])], -0.75 + k * 0.2, 0.75, (r() - 0.5) * 0.6, 0.76)), ...Array.from({ length: 24 }, () => ferro(box(0.05, 0.015, 0.03, 0.003), [(r() - 0.5) * 2.6, 0.02, (r() - 0.5) * 2.6], [0, r() * 6, 0], BZ, BZT))],
  // a abertura gradeada por onde se vê o poço
  "grade-poco"(o, c) { const [x, z] = gira2(o, 0, 0.6); c.luz(x, 1.1, z, 4.4); acende(c, o, [nu(box(1.7, 1.06, 0.03), [0, 1.2, -0.46])]); return [pc(box(2.2, 0.24, 0.3, 0.04), "#8a5a40", [0, 1.86, -0.4], { surf: SURF.cantaria, top: "#c08a68" }), pc(box(2.2, 0.2, 0.4, 0.04), "#8a5a40", [0, 0.6, -0.38], { surf: SURF.cantaria, top: "#c08a68" }), ...[-1, 1].map((s) => pc(box(0.24, 1.2, 0.3, 0.04), "#8a5a40", [s * 0.98, 1.2, -0.4], { surf: SURF.cantaria, top: "#c08a68" })), ...[-0.6, -0.3, 0, 0.3, 0.6].map((k) => ferro(cyl(0.035, 0.035, 1.16, 7), [k, 1.2, -0.36])), ferro(box(1.8, 0.07, 0.05, 0.01), [0, 1.2, -0.34])]; },
  "poca-metal"(o, c, r) { const k = o.n ?? 1; c.luz(o.x, 0.5, o.z, 3.2 * k), c.espalha(o.x, o.z, k * 1.5, k * 1.3, "#2a1512", 0.7, o.x); acende(c, o, [nu(esf(20), [0, 0.0, 0], [k, 0.05, k * 0.78]), nu(esf(14), [k * 0.8, 0, k * 0.3], [k * 0.4, 0.04, k * 0.32]), nu(esf(14), [-k * 0.7, 0, -k * 0.34], [k * 0.42, 0.04, k * 0.3])]); return crosta(r, k * 1.3, k * 0.9, 7, 0.055); },
  // cesto de brasa num braço de ferro
  "lume-forja"(o, c) { c.chama(o.x, 1.5, o.z - 0.1, 5.4, 0.8); return [pc(box(0.36, 0.5, 0.1, 0.03), "#8a5a40", [0, 1.3, -0.46], { surf: SURF.cantaria, top: "#c08a68" }), ferro(box(0.07, 0.07, 0.4, 0.01), [0, 1.3, -0.26]), ferro(lathe([[0.001, 0], [0.12, 0.02], [0.2, 0.2], [0.17, 0.2], [0.1, 0.05]], 12), [0, 1.3, -0.1]), ...[0, 1, 2, 3, 4].map((k) => ferro(box(0.025, 0.16, 0.025, 0.004), [cos(k * 1.257) * 0.19, 1.54, -0.1 + sin(k * 1.257) * 0.19]))]; },
  // o papel do rei, na tábua, com o selo
  decreto: () => [...[-0.7, 0.7].map((x) => tab(0.14, 1.9, 0.14, [x, 0.95, 0])), tab(1.7, 1.2, 0.08, [0, 1.36, 0.02], [0, 0, 0], 4), pano(1.0, 0.94, 0.02, "#d8c8a0", [0, 1.4, 0.08], [0, 0, 0.02], "#efe2c0"), ...[0, 1, 2, 3, 4].map((k) => chato(box(0.7 - (k % 3) * 0.14, 0.03, 0.01), "#4a3626", [0, 1.7 - k * 0.1, 0.1])), chato(cyl(0.1, 0.1, 0.03, 14), "#a8322a", [0.28, 1.08, 0.1], [PI / 2, 0, 0], "#dc6a50"), chato(box(0.34, 0.025, 0.01), "#2a4a6a", [-0.2, 1.1, 0.1], [0, 0, 0.06])],
  "pilar-forja": () => [tij(0.9, 0.3, 0.9, [0, 0.15, 0]), tij(0.66, 1.7, 0.66, [0, 1.1, 0]), ...[0.5, 1.6].map((y) => ferro(box(0.74, 0.12, 0.74, 0.02), [0, y, 0])), tij(0.96, 0.24, 0.96, [0, 2.06, 0])],
  // a panela de vazar, na corrente do teto
  "panela-corrente"(o, c) { c.luz(o.x, 1.4, o.z, 4); c.gira([...cadinho(0, 0, 0.62, -0.7), ...[-1, 1].map((s) => corda([[s * 0.6, 0.0, 0], [s * 0.4, 0.5, 0], [0, 0.86, 0]], 0.035)), ferro(new THREE.TorusGeometry(0.14, 0.035, 7, 14), [0, 0.96, 0]), ...Array.from({ length: 7 }, (_, k) => ferro(new THREE.TorusGeometry(0.08, 0.024, 5, 10), [0, 1.14 + k * 0.17, 0], [0, (k % 2) * (PI / 2), 0])), chato(cyl(0.44, 0.44, 0.04, 18), "#ffb84a", [0, 0.03, 0], [0, 0, 0], "#ffe49a")], [o.x, 1.0, o.z], "balanca", 0.4); return []; },
  // metal que atravessa o corredor: na hora forte sobe até a beira
  "corrente-metal"(o, c, r) { const L = o.n ?? 5, W = 1.7; acende(c, o, [nu(box(W, 0.06, L + 0.6), [0, o.v ? 0.06 : 0.02, 0]), ...Array.from({ length: 14 }, () => nu(esf(8), [(r() - 0.5) * W * 0.8, o.v ? 0.09 : 0.05, (r() - 0.5) * L], [0.16 + r() * 0.14, 0.03, 0.2]))]); for (const z of [-1.7, 0, 1.7]) c.luz(o.x, 0.6, o.z + z, o.v ? 4.6 : 3.2); return [...[-1, 1].map((s) => tij(0.2, 0.16, L + 0.2, [s * (W / 2 + 0.08), 0.03, 0])), ...crosta(r, W - 0.3, L, o.v ? 8 : 34, o.v ? 0.11 : 0.06)]; },
  // a beirada de onde a mestra ainda despeja
  "beira-aldonca"(o, c) { c.luz(o.x - 1.4, 2.2, o.z + 0.4, 4.6); return [tab(6.4, 0.14, 1.2, [0, 2.1, -0.5], [0, 0, 0], 4), ...[-2.9, 0, 2.9].map((x) => tab(0.16, 0.7, 0.16, [x, 1.85, 0.0], [0.7, 0, 0])), ...[-3, -1, 1, 3].map((x) => tab(0.1, 0.8, 0.1, [x, 2.5, 0.05])), corda([[-3, 2.84, 0.05], [-1, 2.78, 0.05], [1, 2.8, 0.05], [3, 2.84, 0.05]], 0.03), ...cadinho(-1.4, -0.1, 0.5, 2.2), chato(cyl(0.36, 0.36, 0.04, 16), "#ffb84a", [-1.4, 2.8, -0.1], [0, 0, 0], "#ffe49a")]; },
  // anel de tijolo e bronze no chão: marca o meio das salas de luta
  "piso-forja"(o) {
    const R = o.n ?? 3, N = Math.round(R * 11), anel = (a: number, b: number, cor: string, y: number) => chato(new THREE.RingGeometry(a, b, 56).rotateX(-PI / 2), cor, [0, y, 0]);
    return [anel(R - 0.5, R + 0.08, "#4e3428", 0.012), anel(R + 0.02, R + 0.1, "#a87434", 0.016), anel(R - 0.56, R - 0.48, "#a87434", 0.016), ...Array.from({ length: N }, (_, k) => { const a = (k / N) * PI * 2; return chato(box(0.36, 0.012, ((PI * 2 * R) / N) * 0.84, 0.002), k % 4 ? (k % 2 ? "#8a5238" : "#7a4630") : "#b0764e", [cos(a) * (R - 0.22), 0.016, sin(a) * (R - 0.22)], [0, -a, 0]); }),
      ...[0, 1, 2, 3].map((k) => chato(box(R * 1.7, 0.01, 0.07, 0.002), "#a87434", [0, 0.013, 0], [0, k * PI / 4, 0]))];
  },
  // metade de forma encostada na parede: barro por fora, e por dentro o rosto ao contrário
  "meia-forma"(o) {
    const k = o.n ?? 1, q: Geo[] = [pc(new THREE.SphereGeometry(1, 22, 14, 0, PI * 2, 0, PI / 2), BA, [0, 0.95 * k, -0.34], { surf: SURF.reboco, top: BAT, s: [0.82 * k, 0.4 * k, 1.0 * k], r: [-PI / 2 - 0.12, 0, 0] })];
    q.push(pc(new THREE.TorusGeometry(1, 0.11, 8, 30), BA, [0, 0.95 * k, -0.3], { surf: SURF.reboco, top: BAT, s: [0.8 * k, 0.98 * k, k], r: [-0.12, 0, 0] }), chato(new THREE.CircleGeometry(1, 28), "#4a2618", [0, 0.95 * k, -0.27], [-0.12, 0, 0], "#5a3020").translate(0, -0.95 * k, 0.27).scale(0.78 * k, 0.96 * k, 1).translate(0, 0.95 * k, -0.27));
    for (const s of [-1, 1]) q.push(chato(esf(12), FO, [s * 0.26 * k, 1.14 * k, -0.26], [0, 0, 0], "#2e1812").translate(-s * 0.26 * k, -1.14 * k, 0.26).scale(0.16 * k, 0.07 * k, 0.03).translate(s * 0.26 * k, 1.14 * k, -0.26)); q.push(chato(esf(12), FO, [0, 0, 0], [0, 0, 0], "#2e1812").scale(0.09 * k, 0.26 * k, 0.03).translate(0, 0.92 * k, -0.24), chato(esf(12), FO, [0, 0, 0], [0, 0, 0], "#2e1812").scale(0.22 * k, 0.05 * k, 0.03).translate(0, 0.56 * k, -0.23));
    return [...q, ...[-1, 1].map((s) => tab(0.14, 0.3, 0.6, [s * 0.5 * k, 0.12, -0.1]))];
  },
  "monte-barro": (_o, _c, r) => [...Array.from({ length: 6 }, (_, k) => smooth(esf(12), BA, [cos(k * 1.05) * (k ? 0.45 : 0), 0.2 + (k ? 0 : 0.25), sin(k * 1.05) * (k ? 0.4 : 0)], [0.44 + r() * 0.12, 0.34, 0.42], BAT, DETAIL.plaster)), tab(0.06, 1.1, 0.06, [0.3, 0.8, 0.3], [0.3, 0, -0.3]), ferro(box(0.26, 0.32, 0.04, 0.01), [0.46, 0.36, 0.42], [0.3, 0, -0.3])],
};
export const doFundicao = (o: Obra, c: CenaMina, r: () => number, i: number): Geo[] | null => DES[o.k as ObraFundicao]?.(o, c, r, i) ?? null;

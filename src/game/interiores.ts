import * as THREE from "three";
import { box as chanfro, C, lantern, pc, wall, windowAt } from "./kit";
import { SURF } from "./surface";
import { barrelGeo, crateGeo } from "./props";
import { placed } from "./flora";
import { ball, cyl, lathe, pot, sack, smooth } from "./village";
import { corda, ferro, lisa, pano, vela } from "./cripta";
import { type Andar, type Casa, PE_DIREITO, type TipoCasa } from "../sim/data/casas";
import { DETAIL } from "./detail";

// O LADO DE DENTRO DAS CASAS. Cada uma mostra o ofício de quem mora nela. Medidas em quadrados: X(i) e Z(j) contam do canto do fundo, à
// esquerda. A fileira 0 é a de quem atende, o balcão fica na 1, e da 2 pra frente é do freguês. Móvel encostado na parede do fundo (até
// 0,4 m) não tira o quadrado de ninguém; móvel no meio do quadrado fecha ele sozinho (solid.ts).
type V3 = [number, number, number];
type Geo = THREE.BufferGeometry;
// quina chanfrada custa 4× mais triângulo: só em peça que tem tamanho pra mostrar
const box = (w: number, h: number, d: number, b?: number) => (Math.min(w, h, d) < 0.13 && b === undefined ? new THREE.BoxGeometry(w, h, d) : chanfro(w, h, d, b));
export interface Dentro {
  c: Casa;
  andar: Andar;
  p: Geo[];
  X(i: number): number;
  Z(j: number): number;
  f: number; // face de dentro da parede do fundo (z)
  h: number; // altura da parede
  luz(x: number, y: number, z: number): void; // acende à noite
  fogo(x: number, y: number, z: number, s: number, power: number): void;
}

const MA = "#7a5838", MAT = "#9c7549", ME = "#55392a", MET = "#73503a", LA = "#c39a45", LAT = "#ecca78";
const T = (w: number, h: number, d: number, p: V3, c = MA, t = MAT, r: V3 = [0, 0, 0], seed = 1): Geo => pc(box(w, h, d), c, p, { surf: SURF.madeira, top: t, r, seed });
const mover = (g: Geo[], x: number, z: number, ry = 0, k = 1): Geo[] => {
  const m = new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(k, k, k)).setPosition(x, 0, z);
  return g.map((q) => q.applyMatrix4(m));
};
const vidro = (c: string, t: string, p: V3, s = 1): Geo[] => [
  smooth(lathe([[0.001, 0], [0.075, 0.01], [0.095, 0.07], [0.08, 0.14], [0.03, 0.19], [0.03, 0.25], [0.042, 0.26], [0.001, 0.26]], 7), c, p, s, t, DETAIL.none),
  smooth(cyl(0.024, 0.03, 0.05, 5), "#a07a4a", [p[0], p[1] + 0.27 * s, p[2]], s, undefined, DETAIL.none),
];
const livro = (c: string, p: V3, h = 0.26, r: V3 = [0, 0, 0]): Geo => pc(box(0.06, h, 0.19, 0.01), c, [p[0], p[1] + h / 2, p[2]], { surf: SURF.pano, top: c, r });
const LIVROS = ["#7a2f2a", "#2f4a6a", "#4a5a34", "#6a4a2a", "#5a3a5a", "#8a6a34"];

// ------------------------------------------------------------------ móveis
// balcão do quadrado i0 ao i1, na fileira j
function balcao(d: Dentro, i0: number, i1: number, j: number, c = MA, t = MAT) {
  const x0 = d.X(i0) - 0.48, x1 = d.X(i1) + 0.48, w = x1 - x0, x = (x0 + x1) / 2, z = d.Z(j);
  d.p.push(T(w + 0.12, 0.09, 0.82, [x, 0.98, z], c, "#b48a58"), T(w, 0.86, 0.6, [x, 0.5, z - 0.02], ME, MET));
  for (let i = 0, n = Math.round(w / 0.42); i <= n; i++) d.p.push(T(0.09, 0.82, 0.06, [x0 + (i / n) * w, 0.5, z + 0.3], c, t, [0, 0, 0], i));
  d.p.push(T(w + 0.02, 0.1, 0.08, [x, 0.14, z + 0.31], c, t), T(w + 0.02, 0.08, 0.08, [x, 0.88, z + 0.31], c, t));
}
// estante encostada no fundo; `poe` recebe o lugar de cada coisa
function estante(d: Dentro, x: number, w: number, alt: number[], poe: (x: number, y: number, z: number, k: number, n: number) => void, passo = 0.24) {
  const z = d.f + 0.2, H = alt[alt.length - 1] + 0.5;
  for (const s of [-1, 1]) d.p.push(T(0.07, H, 0.36, [x + s * (w / 2), H / 2 + 0.05, z], ME, MET));
  d.p.push(T(w, H - 0.1, 0.04, [x, H / 2 + 0.05, d.f + 0.03], "#46301f", "#5a3e2a"));
  alt.forEach((y, k) => {
    d.p.push(T(w + 0.04, 0.055, 0.38, [x, y, z], MA, MAT, [0, 0, 0], k));
    const n = Math.max(1, Math.floor((w - 0.12) / passo));
    for (let i = 0; i < n; i++) poe(x - w / 2 + 0.06 + ((i + 0.5) * (w - 0.12)) / n, y + 0.03, z + 0.02, i, k);
  });
}
function mesa(d: Dentro, x: number, z: number, w = 1.0, dd = 0.8, h = 0.78) {
  d.p.push(T(w, 0.08, dd, [x, h, z], MA, "#ac8252"));
  for (const a of [-1, 1]) for (const b of [-1, 1]) d.p.push(T(0.09, h, 0.09, [x + a * (w / 2 - 0.1), h / 2, z + b * (dd / 2 - 0.1)], ME, MET));
}
function redonda(d: Dentro, x: number, z: number, R = 0.52) {
  d.p.push(pc(cyl(R, R, 0.08, 18), MA, [x, 0.78, z], { surf: SURF.madeira, top: "#ac8252" }), pc(cyl(0.09, 0.12, 0.74, 9), ME, [x, 0.38, z], { surf: SURF.madeira, top: MET }), pc(cyl(0.3, 0.34, 0.08, 12), ME, [x, 0.08, z], { surf: SURF.madeira, top: MET }));
}
const banco = (d: Dentro, x: number, z: number) => {
  d.p.push(pc(cyl(0.22, 0.22, 0.07, 14), MA, [x, 0.46, z], { surf: SURF.madeira, top: MAT }));
  for (let i = 0; i < 3; i++) d.p.push(T(0.06, 0.46, 0.06, [x + Math.sin(i * 2.09) * 0.14, 0.23, z + Math.cos(i * 2.09) * 0.14], ME, MET));
};
const caneco = (p: V3): Geo[] => [pc(cyl(0.06, 0.065, 0.15, 10), "#8a6238", [p[0], p[1] + 0.075, p[2]], { surf: SURF.madeira, top: "#b08450" }), lisa(ball(0.058), [p[0], p[1] + 0.15, p[2]], [0, 0, 0], [1, 0.4, 1], "#e8dcc0", "#fff8e8")];
const prato = (p: V3, c = "#b8864a"): Geo[] => [lisa(cyl(0.14, 0.1, 0.03, 14), p, [0, 0, 0], [1, 1, 1], "#b0a898", "#dcd4c4"), smooth(ball(0.075), c, [p[0], p[1] + 0.05, p[2]], [1.2, 0.7, 1], "#e8bc7a", DETAIL.none)];
const castical = (d: Dentro, x: number, y: number, z: number) => {
  d.p.push(ferro(cyl(0.05, 0.08, 0.03, 10), [x, y + 0.015, z], [0, 0, 0], LA, LAT), ...vela(x, y + 0.03, z, 0.14), lisa(new THREE.ConeGeometry(0.022, 0.07, 6), [x, y + 0.22, z], [0, 0, 0], [1, 1, 1], "#ffb040", "#fff0b0"));
  d.luz(x, y + 0.3, z);
};
const lampiao = (d: Dentro, x: number, y = 1.95) => (d.p.push(...lantern(x, y, d.f)), d.luz(x, y, d.f + 0.4));
const janela = (d: Dentro, x: number, y = 1.5) => d.p.push(...windowAt(x, y, d.f, { shutter: null, seed: Math.round(x * 3) + 5 }));
// tapete com barra e franja
function tapete(d: Dentro, x: number, z: number, w: number, dd: number, c: string, barra: string) {
  d.p.push(pano(w, 0.02, dd, barra, [x, 0.082, z]), pano(w - 0.22, 0.022, dd - 0.22, c, [x, 0.088, z]), pano(w - 0.5, 0.024, dd - 0.5, barra, [x, 0.092, z]), pano(w - 0.6, 0.026, dd - 0.6, c, [x, 0.096, z]));
}
// lareira com chaminé: `x` no meio, encostada no fundo, 1 quadrado de fundo
function lareira(d: Dentro, x: number, w = 1.7, panela = true) {
  const z = d.f + 0.42, P = SURF.alvenaria, c = "#7e7468", t = "#a4998b";
  for (const s of [-1, 1]) d.p.push(wall(0.34, 1.15, 0.84, P, c, t, [x + s * (w / 2 - 0.17), 0.6, z], 0.04));
  d.p.push(wall(w, 0.12, 1.02, SURF.lajota, "#7e766b", "#9d9487", [x, 0.1, z + 0.08]), wall(w, d.h - 1.25, 0.6, P, c, t, [x, 1.25 + (d.h - 1.25) / 2, d.f + 0.3], 0.04));
  d.p.push(T(w + 0.24, 0.14, 0.98, [x, 1.22, z], ME, MET), pc(box(w - 0.6, 1.0, 0.06), "#1e1714", [x, 0.62, d.f + 0.05], { tex: 0, top: "#2a201a" }));
  for (const [dx, r] of [[-0.12, 0.3], [0.14, -0.4], [0, 1.2]] as const) d.p.push(pc(cyl(0.07, 0.07, 0.62, 7).rotateZ(Math.PI / 2), "#4a3020", [x + dx, 0.24 + Math.abs(dx) * 0.2, z], { surf: SURF.casca, r: [0, r, 0], top: "#6a4630" }));
  if (panela) d.p.push(ferro(cyl(0.012, 0.012, 0.5, 5), [x, 1.0, z]), smooth(lathe([[0.001, 0], [0.16, 0.02], [0.22, 0.14], [0.19, 0.25], [0.21, 0.27], [0.17, 0.26], [0.001, 0.22]], 14), "#2c2a30", [x, 0.52, z], 1, "#4c4a54", DETAIL.metal));
  d.fogo(x, 0.34, z + 0.02, 0.7, 3);
}
function cama(d: Dentro, x: number, z: number, c: string, t: string, ry = 0) {
  const g: Geo[] = [T(0.98, 0.26, 1.9, [0, 0.24, 0], ME, MET), T(1.04, 0.9, 0.09, [0, 0.45, -0.95], MA, MAT), T(1.04, 0.5, 0.09, [0, 0.27, 0.95], MA, MAT), pano(0.9, 0.16, 1.8, "#a89c82", [0, 0.43, 0], [0, 0, 0], "#c0b498"), pano(0.96, 0.13, 1.2, c, [0, 0.5, 0.32], [0, 0, 0], t), pano(0.96, 0.05, 0.26, "#b8ac90", [0, 0.565, -0.24]), pano(0.62, 0.15, 0.34, "#b4a88e", [0, 0.56, -0.68], [0.1, 0, 0], "#d0c4a8")];
  d.p.push(...mover(g, x, z, ry));
}
function bau(d: Dentro, x: number, z: number, ry = 0, k = 1, c = "#7a4a28", t = "#9a6438") {
  const g: Geo[] = [T(0.98, 0.46, 0.6, [0, 0.28, 0], c, t), smooth(cyl(0.3, 0.3, 0.98, 14), t, [0, 0.52, 0], [0.62, 1, 1], "#b0784a", DETAIL.wood, [0, 0, Math.PI / 2])];
  for (const s of [-0.36, 0, 0.36]) g.push(ferro(box(0.07, 0.48, 0.63), [s, 0.28, 0]), smooth(cyl(0.315, 0.315, 0.07, 14), "#5a6472", [s, 0.52, 0], [0.64, 1, 1.01], "#8a96a4", DETAIL.metal, [0, 0, Math.PI / 2]));
  g.push(ferro(box(0.15, 0.18, 0.05), [0, 0.46, 0.32], [0, 0, 0], LA, LAT));
  d.p.push(...mover(g, x, z, ry, k));
}
const barril = (d: Dentro, x: number, z: number, s = 1) => d.p.push(placed(barrelGeo(s), [x, 0.05, z], 0.95, s));
const caixa = (d: Dentro, x: number, z: number, s = 1, y = 0.05) => d.p.push(placed(crateGeo(s), [x, y, z], 0.95, (s % 5) * 0.08 - 0.16));
// arma pendurada na parede do fundo
function espada(d: Dentro, x: number, y: number, L: number, a: number) {
  const g = [ferro(box(0.085, L, 0.025), [0, L / 2, 0], [0, 0, 0], "#a8b0be", "#eef2f8"), ferro(box(0.3, 0.05, 0.06), [0, 0, 0], [0, 0, 0], LA, LAT), T(0.045, 0.24, 0.045, [0, -0.13, 0], "#3a2418", "#5a3a28"), ferro(ball(0.045), [0, -0.27, 0], [0, 0, 0], LA, LAT)];
  const m = new THREE.Matrix4().makeRotationZ(a).setPosition(x, y, d.f + 0.09);
  d.p.push(...g.map((q) => q.applyMatrix4(m)));
}
function machado(d: Dentro, x: number, y: number, a: number) {
  const g = [T(0.05, 1.05, 0.05, [0, 0, 0], "#5a3a24", "#7a5436"), ferro(cyl(0.24, 0.24, 0.035, 14, ), [0.12, 0.4, 0], [Math.PI / 2, 0, 0], "#8a92a0", "#d8dee8"), ferro(box(0.14, 0.2, 0.08), [0, 0.4, 0])];
  const m = new THREE.Matrix4().makeRotationZ(a).setPosition(x, y, d.f + 0.1);
  d.p.push(...g.map((q) => q.applyMatrix4(m)));
}
function escudo(d: Dentro, x: number, y: number, c: string, t: string, R = 0.32) {
  d.p.push(smooth(cyl(R, R, 0.06, 20), c, [x, y, d.f + 0.09], 1, t, DETAIL.wood, [Math.PI / 2, 0, 0]), pc(new THREE.TorusGeometry(R, 0.03, 6, 22), "#8a92a0", [x, y, d.f + 0.1], { surf: SURF.ferro, top: "#c8d0dc" }), smooth(ball(0.09), "#9aa2b0", [x, y, d.f + 0.13], [1, 1, 0.6], "#e0e6f0", DETAIL.metal));
}
// manequim com couraça e elmo
function manequim(d: Dentro, x: number, z: number, c: string, t: string, ry = 0) {
  d.p.push(...mover([
    T(0.5, 0.07, 0.5, [0, 0.1, 0], ME, MET), T(0.08, 1.2, 0.08, [0, 0.7, 0], ME, MET),
    smooth(lathe([[0.001, 0], [0.2, 0.0], [0.19, 0.16], [0.27, 0.4], [0.25, 0.54], [0.1, 0.62], [0.001, 0.62]], 16), c, [0, 0.72, 0], [1, 1, 0.72], t, DETAIL.metal),
    ...[-1, 1].map((s) => smooth(ball(0.13), c, [s * 0.3, 1.22, 0], [1.1, 0.8, 1], t, DETAIL.metal)),
    smooth(ball(0.17), c, [0, 1.56, 0], [0.92, 1.1, 1], t, DETAIL.metal), pc(box(0.2, 0.035, 0.05), "#16141a", [0, 1.55, 0.16], { tex: 0 }), pc(box(0.03, 0.2, 0.05), LA, [0, 1.62, 0.165], { surf: SURF.ferro, top: LAT }),
  ], x, z, ry));
}
const quadro = (d: Dentro, x: number, y: number, w: number, h: number, c: string, t: string) => d.p.push(T(w + 0.12, h + 0.12, 0.05, [x, y, d.f + 0.04], "#6a4a28", LA), pc(box(w, h, 0.02), c, [x, y, d.f + 0.075], { surf: SURF.pano, top: t }));
const papel = (d: Dentro, x: number, y: number, a: number, w = 0.24, h = 0.32) => d.p.push(pano(w, h, 0.012, "#b09c6c", [x, y, d.f + 0.05], [0, 0, a], "#ccba8c"));

function barrilDeBar(d: Dentro, x: number) {
  const { p, f } = d;
  p.push(T(0.86, 0.1, 0.5, [x, 0.5, f + 0.3], ME, MET), smooth(cyl(0.38, 0.38, 0.66, 16), "#7d5434", [x, 0.95, f + 0.38], 1, "#a87a4c", DETAIL.wood, [Math.PI / 2, 0, 0]));
  for (const z of [0.12, 0.64]) p.push(ferro(new THREE.TorusGeometry(0.385, 0.022, 6, 20), [x, 0.95, f + z]));
  p.push(ferro(cyl(0.025, 0.025, 0.14, 6), [x, 0.74, f + 0.76], [0.9, 0, 0], LA, LAT), ...[-0.32, 0.32].map((k) => T(0.07, 0.45, 0.4, [x + k, 0.25, f + 0.3], ME, MET)));
}
// poltrona de couro virada pra `ry`
function poltrona(d: Dentro, x: number, z: number, ry: number) {
  d.p.push(...mover([pano(0.66, 0.26, 0.62, "#6a3a28", [0, 0.34, 0.02], [0, 0, 0], "#935640"), pano(0.7, 0.66, 0.16, "#5e3222", [0, 0.68, -0.3], [-0.12, 0, 0], "#884c38"), ...[-1, 1].flatMap((s) => [pano(0.15, 0.3, 0.6, "#5e3222", [s * 0.36, 0.54, 0], [0, 0, 0], "#884c38"), T(0.07, 0.2, 0.07, [s * 0.3, 0.13, 0.24], ME, MET), T(0.07, 0.2, 0.07, [s * 0.3, 0.13, -0.24], ME, MET)])], x, z, ry));
}
const cadeira = (d: Dentro, x: number, z: number) => d.p.push(T(0.6, 0.07, 0.55, [x, 0.44, z], MA, MAT), T(0.6, 0.75, 0.06, [x, 0.85, z - 0.27], MA, MAT, [-0.1, 0, 0]), ...[-1, 1].flatMap((s) => [T(0.06, 0.06, 0.6, [x + s * 0.3, 0.66, z], MA, MAT), T(0.07, 0.44, 0.07, [x + s * 0.24, 0.22, z + 0.2], ME, MET), T(0.05, 0.05, 0.9, [x + s * 0.24, 0.09, z], ME, MET)]));
function chifres(d: Dentro, x: number, y: number) {
  const z = d.f + 0.66;
  d.p.push(pc(cyl(0.2, 0.2, 0.06, 16).rotateX(Math.PI / 2), ME, [x, y, z], { surf: SURF.madeira, top: MET }));
  for (const s of [-1, 1]) d.p.push(pc(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0.04], [0.22, 0.05, 0.1], [0.4, 0.22, 0.1], [0.44, 0.46, 0.06]].map((q) => new THREE.Vector3(q[0] * s, q[1], q[2]))), 10, 0.035, 6), "#a89878", [x, y, z], { tex: 0, top: "#d8ccac" }), pc(new THREE.ConeGeometry(0.03, 0.2, 6), "#a89878", [x + s * 0.3, y + 0.24, z + 0.1], { tex: 0, top: "#d8ccac" }));
}
// mesa corrida com banco comprido dos dois lados
function corrida(d: Dentro, x: number, z: number, w: number) {
  const { p } = d;
  p.push(T(w, 0.09, 0.9, [x, 0.78, z], MA, "#ac8252"));
  for (const k of [-w / 2 + 0.4, 0, w / 2 - 0.4]) p.push(T(0.14, 0.74, 0.66, [x + k, 0.38, z], ME, MET));
  for (const s of [-1, 1]) { p.push(T(w, 0.08, 0.34, [x, 0.46, z + s * 0.86], MA, MAT, [0, 0, 0], s + 3)); for (const k of [-w / 2 + 0.3, w / 2 - 0.3]) p.push(T(0.1, 0.44, 0.3, [x + k, 0.23, z + s * 0.86], ME, MET)); }
}
// pilar de madeira na quina dos quadrados: segura o andar de cima sem tomar o chão de ninguém
function coluna(d: Dentro, x: number, z: number) {
  d.p.push(T(0.24, d.h - 0.1, 0.24, [x, d.h / 2, z], ME, MET), pc(box(0.4, 0.3, 0.4, 0.05), C.cut, [x, 0.17, z], { surf: SURF.pedra, top: C.cutT }), ...[-1, 1].map((s) => T(0.1, 0.7, 0.1, [x + s * 0.24, d.h - 0.32, z], ME, MET, [0, 0, s * 0.75])));
}
// a escada que se sobe: degraus do pé ao patamar, corrimão do lado de dentro e encosto na parede
function escada(d: Dentro) {
  const { c, p } = d, e = c.cima!.escada, n = e.length - 2, x = e[0][0] - c.x, z0 = e[0][1] - c.z - 0.5, q = n * 4, lado = x > 0 ? -1 : 1;
  for (let k = 0; k < q; k++) {
    const y = ((k + 1) / q) * PE_DIREITO, z = z0 - ((k + 0.5) / q) * n;
    p.push(T(0.96, 0.06, n / q + 0.05, [x, y - 0.03, z], "#7e5c3c", "#a67e52", [0, 0, 0], k), T(0.92, 0.18, 0.04, [x, y - 0.1, z + n / q / 2], ME, MET, [0, 0, 0], k));
  }
  const L = Math.hypot(n, PE_DIREITO), a = Math.atan2(PE_DIREITO, n), zm = z0 - n / 2;
  for (const s of [-1, 1]) p.push(T(0.07, 0.3, L, [x + s * 0.48, PE_DIREITO / 2 - 0.08, zm], ME, MET, [a, 0, 0]));
  p.push(T(0.08, 0.08, L, [x + lado * 0.48, PE_DIREITO / 2 + 0.82, zm], MA, MAT, [a, 0, 0]));
  for (let k = 0; k <= n * 2; k++) { const t = k / (n * 2); p.push(T(0.06, 0.86, 0.06, [x + lado * 0.48, t * PE_DIREITO + 0.42, z0 - t * n], ME, MET)); }
  p.push(T(0.14, 1.1, 0.14, [x + lado * 0.48, 0.56, z0 + 0.04], MA, MAT), pc(new THREE.SphereGeometry(0.1, 10, 8), MA, [x + lado * 0.48, 1.16, z0 + 0.04], { surf: SURF.madeira, top: MAT }));
}
function divisoria(d: Dentro, i: number, j0: number, j1: number) {
  const z0 = d.f, z1 = d.Z(j1) + 0.45, x = d.X(i);
  d.p.push(T(0.1, 1.75, z1 - z0, [x, 0.92, (z0 + z1) / 2], "#6a4c34", "#87634a"), T(0.18, 0.1, z1 - z0 + 0.06, [x, 1.82, (z0 + z1) / 2], ME, MET), T(0.16, 1.9, 0.16, [x, 0.97, z1], ME, MET));
  for (let j = j0; j <= j1; j++) d.p.push(T(0.14, 1.5, 0.08, [x, 0.85, d.Z(j)], ME, MET));
}
const cortina = (d: Dentro, x: number, z: number, c: string) => d.p.push(ferro(box(0.95, 0.04, 0.04), [x + 0.45, 1.86, z], [0, 0, 0], LA, LAT), ...[0, 1, 2, 3].map((k) => pano(0.13, 1.7, 0.1, c, [x + 0.14 + k * 0.11, 0.98, z + (k % 2) * 0.05])));
const folhagem = (x: number, y: number, z: number): Geo[] => Array.from({ length: 9 }, (_, i) => pc(new THREE.ConeGeometry(0.07, 0.55, 4), i % 2 ? "#3e6a34" : "#4e8040", [x + Math.sin(i * 0.7) * 0.13, y + 0.16, z + Math.cos(i * 0.7) * 0.13], { tex: 0, top: "#8ab860", r: [Math.cos(i * 0.7) * 0.6, 0, -Math.sin(i * 0.7) * 0.6] }));
function beliche(d: Dentro, x: number, z: number) {
  const { p } = d;
  for (const y of [0.35, 1.3]) p.push(T(0.92, 0.1, 1.9, [x, y, z], MA, MAT), pano(0.84, 0.13, 1.8, "#a89c82", [x, y + 0.11, z], [0, 0, 0], "#b8ac90"), pano(0.88, 0.08, 1.15, "#2f4f9c", [x, y + 0.18, z + 0.3], [0, 0, 0], "#4a70c8"), pano(0.55, 0.12, 0.3, "#b4a88e", [x, y + 0.2, z - 0.68]));
  for (const a of [-1, 1]) for (const b of [-1, 1]) p.push(T(0.09, 1.75, 0.09, [x + a * 0.44, 0.9, z + b * 0.92], ME, MET));
}
function fornalha(d: Dentro, x: number) {
  const { p, f, h } = d, z = f + 0.73;
  p.push(wall(1.9, 0.9, 1.1, SURF.tijolo, C.brick, C.brickT, [x, 0.47, z], 0.05), pc(box(1.4, 0.1, 0.72, 0.03), "#a83a16", [x, 0.92, z], { tex: 0, top: "#f07a2a" }), pc(box(2.0, 0.13, 0.2, 0.04), C.cut, [x, 0.96, z + 0.52], { surf: SURF.pedra, top: C.cutT }));
  for (const s of [-1, 1]) p.push(pc(box(0.22, 0.14, 1.0, 0.04), C.cut, [x + s * 0.88, 0.96, z], { surf: SURF.pedra, top: C.cutT }));
  for (let i = 0; i < 16; i++) p.push(pc(new THREE.IcosahedronGeometry(0.085, 0), i % 3 ? "#241c1c" : "#f08a30", [x - 0.6 + (i % 8) * 0.17, 0.99, z - 0.18 + Math.floor(i / 8) * 0.34], { tex: 0 }));
  p.push(wall(1.5, h - 1.75, 0.62, SURF.tijolo, C.brick, C.brickT, [x, 1.75 + (h - 1.75) / 2, f + 0.31], 0.04), pc(box(1.75, 0.14, 0.8, 0.04), C.cut, [x, 1.72, f + 0.38], { surf: SURF.pedra, top: C.cutT }));
  d.fogo(x, 0.98, z + 0.02, 0.62, 3.2);
}
function bigorna(d: Dentro, x: number, z: number, ry: number) {
  d.p.push(...mover([
    smooth(cyl(0.3, 0.34, 0.5, 14), "#6a4a30", [0, 0.3, 0], 1, "#9a7650", DETAIL.bark), pc(box(0.66, 0.15, 0.27, 0.03), C.iron, [0, 0.79, 0], { surf: SURF.ferro, top: "#8a8e9c" }), pc(box(0.26, 0.18, 0.2), C.iron, [0, 0.63, 0], { surf: SURF.ferro }), pc(new THREE.ConeGeometry(0.11, 0.36, 8).rotateZ(-Math.PI / 2), C.iron, [0.48, 0.79, 0], { surf: SURF.ferro, top: "#8a8e9c" }),
    ferro(box(0.52, 0.03, 0.07), [-0.05, 0.885, 0], [0, 0.3, 0], "#e0622a", "#ffb060"), T(0.035, 0.42, 0.035, [0.12, 0.9, 0.18], MA, MAT, [1.45, 0.5, 0]), ferro(box(0.18, 0.09, 0.09), [0.02, 0.92, 0.02], [0, 0.5, 0]),
  ], x, z, ry));
}
function tina(d: Dentro, x: number, z: number) {
  d.p.push(smooth(cyl(0.38, 0.33, 0.62, 16), "#6e4a2c", [x, 0.36, z], 1, "#8e6540", DETAIL.wood), lisa(cyl(0.34, 0.34, 0.02, 16), [x, 0.64, z], [0, 0, 0], [1, 1, 1], "#234a58", "#4a8494"), ...[0.2, 0.52].map((y) => ferro(new THREE.TorusGeometry(0.375, 0.02, 6, 20).rotateX(Math.PI / 2), [x, y, z])), ferro(box(0.05, 0.8, 0.02), [x + 0.12, 0.85, z - 0.1], [0.2, 0, 0.25], "#a8b0be", "#eef2f8"));
}
function tacho(d: Dentro, x: number, z: number, k: number) {
  const g: Geo[] = [];
  for (let i = 0; i < 3; i++) g.push(ferro(cyl(0.025, 0.025, 0.5, 6), [Math.sin(i * 2.09) * 0.26, 0.3, Math.cos(i * 2.09) * 0.26]));
  g.push(smooth(lathe([[0.001, 0], [0.24, 0.04], [0.36, 0.22], [0.33, 0.42], [0.38, 0.46], [0.32, 0.46], [0.29, 0.38], [0.001, 0.36]], 18), "#2c2a30", [0, 0.42, 0], 1, "#55525e", DETAIL.metal), lisa(cyl(0.29, 0.29, 0.02, 18), [0, 0.8, 0], [0, 0, 0], [1, 1, 1], "#3e8a4a", "#8ae08a"));
  for (let i = 0; i < 5; i++) g.push(lisa(ball(0.045), [Math.sin(i * 2.4) * 0.17, 0.82, Math.cos(i * 2.4) * 0.17], [0, 0, 0], [1, 0.7, 1], "#6ac06a", "#d0ffc8"));
  d.p.push(...mover(g, x, z, 0, k));
  d.fogo(x, 0.1, z + 0.14, 0.34, 1.4);
}
function forno(d: Dentro, x: number, k: number) {
  const { p, f } = d, z = f + 0.62 * k;
  const g: Geo[] = [wall(1.75, 0.72, 1.15, SURF.alvenaria, "#7e7468", "#a4998b", [0, 0.4, 0], 0.05), smooth(ball(0.8), "#a8603c", [0, 0.78, -0.05], [1, 0.95, 0.68], "#cf8a5c", DETAIL.plaster), pc(new THREE.CylinderGeometry(0.33, 0.33, 0.3, 14, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), "#1c1210", [0, 0.8, 0.43], { tex: 0, top: "#5a1e0c" })];
  for (let i = 0; i < 7; i++) g.push(pc(box(0.17, 0.2, 0.2, 0.03), C.brick, [Math.cos((i / 6) * Math.PI) * 0.41, 0.82 + Math.sin((i / 6) * Math.PI) * 0.41, 0.5], { surf: SURF.pedra, top: C.brickT, r: [0, 0, (i / 6) * Math.PI - Math.PI / 2], seed: i }));
  p.push(...mover(g, x, z, 0, k), wall(0.44, d.h - 1.5, 0.44, SURF.tijolo, C.brick, C.brickT, [x, 1.5 + (d.h - 1.5) / 2, f + 0.24], 0.04));
  p.push(T(0.05, 0.05, 1.6, [x - 1.25, 0.9, z - 0.2], MA, MAT, [-1.2, 0, 0]), T(0.32, 0.03, 0.4, [x - 1.25, 1.7, z - 0.5], MA, MAT, [-1.2, 0, 0]));
  d.fogo(x, 0.76 * k, z + 0.56 * k, 0.4, 2.4);
}
const pao = (d: Dentro, x: number, y: number, z: number, s = 1, r = 0) => d.p.push(smooth(ball(0.13), "#a8683a", [x, y + 0.07 * s, z], [1.4 * s, 0.72 * s, 0.9 * s], "#dca862", DETAIL.none, [0, r, 0]), ...[-0.07, 0.02, 0.1].map((k) => smooth(new THREE.OctahedronGeometry(0.022), "#e0c48a", [x + k * s, y + 0.155 * s, z], [0.6, 0.4, 2.4], undefined, DETAIL.none, [0, r, 0])));
const GEMAS = ["#e03a4a", "#3aa8f0", "#7ae06a", "#f0c23a", "#c070ff", "#ff8a3a"];
const joia = (d: Dentro, x: number, y: number, z: number, k: number) => d.p.push(smooth(new THREE.TorusGeometry(0.06, 0.018, 4, 9), LA, [x, y + 0.05, z], 1, "#fff0b0", DETAIL.metal, [0.6, 0, 0]), smooth(new THREE.OctahedronGeometry(0.045), GEMAS[k % 6], [x, y + 0.11, z - 0.02], 1, "#ffffff", DETAIL.none));
function vitrine(d: Dentro, x: number, z: number, k: number) {
  d.p.push(T(0.9, 0.72, 0.8, [x, 0.41, z], "#5a342a", "#7a4a3c"), pano(0.8, 0.06, 0.7, "#2a2f6a", [x, 0.8, z], [0, 0, 0], "#3a4290"), ...[-1, 1].flatMap((a) => [ferro(box(0.05, 0.14, 0.82), [x + a * 0.44, 0.84, z], [0, 0, 0], LA, LAT), ferro(box(0.92, 0.14, 0.05), [x, 0.84, z + a * 0.39], [0, 0, 0], LA, LAT)]));
  for (let q = 0; q < 6; q++) joia(d, x - 0.25 + (q % 3) * 0.25, 0.83, z - 0.13 + Math.floor(q / 3) * 0.28, q + k);
}
const RUNAS = ["#8fd8ff", "#d0a0ff", "#9affc8", "#ffd87a"];
const runa = (d: Dentro, x: number, y: number, z: number, k: number, s = 1) => { const r = (k % 3) * 0.2 - 0.2, c = RUNAS[k % 4]; d.p.push(pc(box(0.2 * s, 0.32 * s, 0.1 * s), ["#5e6a84", "#6a5e84", "#547a84", "#786c60"][k % 4], [x, y + 0.16 * s, z], { surf: SURF.pedra, top: "#aab6d0", r: [-0.08, r, 0] }), pc(box(0.035 * s, 0.18 * s, 0.02), c, [x, y + 0.17 * s, z + 0.06 * s], { tex: 0, top: "#ffffff", vary: 0, r: [-0.08, r, 0.5] }), pc(box(0.035 * s, 0.13 * s, 0.02), c, [x + 0.03 * s, y + 0.13 * s, z + 0.065 * s], { tex: 0, vary: 0, r: [-0.08, r, -0.6] })); };
const livroSobre = (d: Dentro, x: number, y: number, z: number) => d.p.push(pano(0.62, 0.05, 0.42, "#6a3a24", [x, y + 0.03, z]), ...[-1, 1].map((s) => pano(0.28, 0.04, 0.38, "#b8a67e", [x + s * 0.145, y + 0.06, z], [0, 0, s * 0.06], "#d4c49c")), pot("#2a2a38", [x + 0.45, y, z - 0.1], 0.3), smooth(cyl(0.008, 0.02, 0.32, 5), "#c8c0ac", [x + 0.5, y + 0.23, z - 0.1], 1, undefined, DETAIL.none, [0, 0, -0.4]));
const livroAberto = (d: Dentro, x: number, z: number) => livroSobre(d, x, 1.02, z);
function balanca(d: Dentro, x: number, z: number) {
  d.p.push(ferro(cyl(0.02, 0.03, 0.42, 8), [x, 1.23, z], [0, 0, 0], LA, LAT), ferro(cyl(0.12, 0.15, 0.04, 12), [x, 1.04, z], [0, 0, 0], LA, LAT), ferro(box(0.62, 0.025, 0.025), [x, 1.42, z], [0, 0, 0.12], LA, LAT));
  for (const s of [-1, 1]) d.p.push(ferro(cyl(0.12, 0.05, 0.04, 12), [x + s * 0.29, 1.18 + s * 0.035, z], [0, 0, 0], LA, LAT), corda([[x + s * 0.3, 1.42 + s * 0.035, z], [x + s * 0.29, 1.2 + s * 0.035, z]], 0.006));
}
const ervasNaMesa = (d: Dentro, x: number, z: number) => { for (let i = 0; i < 6; i++) d.p.push(smooth(ball(0.1), ["#4a7a34", "#7a9a44", "#8a5a8a"][i % 3], [x - 0.28 + (i % 3) * 0.28, 0.88, z - 0.15 + Math.floor(i / 3) * 0.28], [1.1, 0.6, 1], "#b0d070", DETAIL.foliage)); };
// cor de cada cidade: tapete, barra e cortina
const COR: Record<string, [string, string, string]> = { posto: ["#2f4f8a", "#c8b078", "#2f4f8a"], canteiros: ["#7a5a3a", "#d8c49a", "#6a4a34"], lanterna: ["#2f5a44", "#c8a858", "#3a6a4e"] };
const atril = (d: Dentro, x: number, z: number) => d.p.push(T(0.12, 0.85, 0.12, [x, 0.48, z], ME, MET), T(0.5, 0.06, 0.5, [x, 0.09, z], ME, MET), T(0.66, 0.05, 0.48, [x, 0.95, z], MA, MAT, [0.4, 0, 0]), ...[-1, 1].map((s) => pano(0.27, 0.04, 0.38, "#b8a67e", [x + s * 0.14, 1.0, z], [0.4, 0, 0], "#d4c49c")));

// ------------------------------------------------------------------ a casca de dentro: assoalho, vigas, rodapé e o corte escuro das paredes
function base(d: Dentro) {
  const { c, p } = d, w = c.W - 0.3, dd = c.D - 0.3, px = c.porta - c.x;
  if (d.andar) return cima(d);
  if (c.piso === "madeira") for (let i = 0, n = Math.round(dd / 0.42); i < n; i++) p.push(T(w, 0.06, dd / n - 0.012, [0, 0.04, -dd / 2 + ((i + 0.5) * dd) / n], ["#6b5039", "#735640", "#664b35"][i % 3], ["#775a41", "#7e6048", "#70543c"][i % 3], [0, 0, 0], i * 7 + 3));
  else {
    // laje cortada no tamanho do quadrado: chão calmo, sem desenho disputando com quem está em cima
    p.push(pc(box(w, 0.04, dd), "#35302c", [0, 0.03, 0], { tex: 0 }));
    for (let i = 0; i < c.W - 1; i++) for (let j = 0; j < c.D - 1; j++) p.push(pc(box(0.975, 0.05, 0.975, 0.015), ["#5c5650", "#635c55", "#59534e", "#605a54"][(i * 5 + j * 3) % 4], [d.X(i), 0.045, d.Z(j)], { surf: SURF.pedra, top: ["#645e57", "#6b645c", "#615b55", "#68625b"][(i * 5 + j * 3) % 4], vary: 0.03, seed: i * 7 + j }));
    for (const s of [-1, 1]) p.push(pc(box(0.36, 0.05, dd), "#544e49", [s * (w / 2 - 0.17), 0.04, 0], { surf: SURF.pedra }), pc(box(w, 0.05, 0.36), "#544e49", [0, 0.041, s * (dd / 2 - 0.17)], { surf: SURF.pedra }));
  }
  p.push(pc(box(c.vao + 0.1, 0.07, 0.34, 0.015), "#5e574f", [px, 0.04, c.D / 2], { surf: SURF.pedra, top: "#746c62" }));
  arremate(d, px - c.vao / 2 - 0.05, px + c.vao / 2 + 0.05);
}
// topo escuro das paredes cortadas, vigas e rodapé
function arremate(d: Dentro, a: number, b: number) {
  const { c, p, h } = d, w = c.W - 0.3;
  const K = "#33261d", KT = "#46352a";
  p.push(T(c.W + 0.32, 0.07, 0.32, [0, h + 0.02, -c.D / 2], K, KT));
  for (const s of [-1, 1]) p.push(T(0.32, 0.07, c.D, [(s * c.W) / 2, h + 0.02, 0.15], K, KT));
  p.push(T(w, 0.2, 0.05, [0, 0.16, d.f + 0.02], ME, MET), T(w, 0.18, 0.12, [0, h - 0.12, d.f + 0.05], ME, MET));
  for (let x = -w / 2 + 0.09; x < w / 2 + 0.01; x += (w - 0.18) / Math.round(w / 2.4)) p.push(T(0.16, h, 0.1, [x, h / 2, d.f + 0.03], ME, MET));
  // topo da mureta da frente
  for (const [x0, x1] of a < b ? [[-c.W / 2, a], [b, c.W / 2]] : [[-c.W / 2, c.W / 2]]) p.push(T(x1 - x0, 0.06, 0.32, [(x0 + x1) / 2, 0.52, c.D / 2], K, KT));
}

// assoalho de cima: só onde a planta tem chão, com guarda-corpo na beira do vão
function cima(d: Dentro) {
  const { c, p, X, Z } = d, G = c.cima!.planta, tem = (i: number, j: number) => G[j]?.[i] === "#", [ex, ez] = c.cima!.escada[c.cima!.escada.length - 1], ei = ex - (c.x - c.W / 2 + 1), ej = ez - (c.z - c.D / 2 + 1);
  for (let j = 0; j < G.length; j++)
    for (let i = 0; i < G[j].length; i++) {
      if (!tem(i, j) || tem(i - 1, j)) continue;
      let k = i;
      while (tem(k + 1, j)) k++;
      const x0 = i ? X(i) - 0.5 : -c.W / 2 + 0.15, x1 = k === c.W - 2 ? c.W / 2 - 0.15 : X(k) + 0.5, z0 = j ? Z(j) - 0.5 : d.f, z1 = j === c.D - 2 ? c.D / 2 - 0.15 : Z(j) + 0.5;
      for (const s of [0, 1]) p.push(T(x1 - x0, 0.06, (z1 - z0) / 2 - 0.012, [(x0 + x1) / 2, 0.04, z0 + ((s + 0.5) * (z1 - z0)) / 2], ["#6b5039", "#735640", "#664b35"][(j * 2 + s) % 3], ["#775a41", "#7e6048", "#70543c"][(j * 2 + s) % 3], [0, 0, 0], j * 9 + s + i));
      p.push(T(x1 - x0, 0.16, z1 - z0 - 0.02, [(x0 + x1) / 2, -0.08, (z0 + z1) / 2], ME, MET));
    }
  // guarda-corpo: em toda divisa de chão com vão, menos onde a escada chega
  const grade = (x: number, z: number, deitada: boolean) => {
    const L = (a: number, b: number, y: number, h: number) => (deitada ? T(a, h, b, [x, y, z], MA, MAT) : T(b, h, a, [x, y, z], MA, MAT));
    p.push(L(1.06, 0.1, 1.02, 0.08), L(1.02, 0.06, 0.24, 0.06), L(1.04, 0.09, -0.02, 0.2));
    for (const k of [-0.375, -0.125, 0.125, 0.375]) p.push(T(0.055, 0.76, 0.055, [x + (deitada ? k : 0), 0.62, z + (deitada ? 0 : k)], ME, MET));
  };
  for (let j = 0; j < G.length; j++)
    for (let i = 0; i < G[j].length; i++) {
      if (!tem(i, j)) continue;
      if (j + 1 < G.length && !tem(i, j + 1) && !(i === ei && j === ej)) grade(X(i), Z(j) + 0.47, true);
      if (i + 1 < G[j].length && !tem(i + 1, j)) grade(X(i) + 0.47, Z(j), false);
      if (i > 0 && !tem(i - 1, j)) grade(X(i) - 0.47, Z(j), false);
    }
  arremate(d, 1, 0);
}

const FAZ: Record<TipoCasa, (d: Dentro) => void> = {
  // salão: bar comprido com barris, lareira grande, mesa corrida, mesas redondas e a escada dos quartos
  taverna(d) {
    const { p, X, Z, f } = d;
    balcao(d, 0, 8, 2);
    for (const i of [0, 1, 2, 6, 7]) barrilDeBar(d, X(i));
    estante(d, X(4), 2.8, [1.0, 1.45, 1.9], (x, y, z, i, k) => p.push(...(k ? vidro(["#4a7a3a", "#7a3a2a", "#3a5a7a", "#a87a2a"][(i + k) % 4], "#c8e0b0", [x, y, z], 0.95) : caneco([x, y, z]))), 0.24);
    for (const [i, dx] of [[0, 0.1], [2, -0.2], [3, 0.2], [5, 0.1], [6, -0.3], [8, 0]] as const) p.push(...caneco([X(i) + dx, 1.02, Z(2) + 0.12]));
    p.push(...prato([X(1) + 0.3, 1.04, Z(2)]), ...prato([X(5) + 0.4, 1.04, Z(2)]), ...prato([X(7) + 0.2, 1.04, Z(2)]));
    castical(d, X(2) + 0.35, 1.02, Z(2) - 0.15), castical(d, X(7) - 0.3, 1.02, Z(2) - 0.15);
    for (const i of [1, 3, 5, 7]) banco(d, X(i), Z(3));
    lareira(d, X(12), 3.0);
    tapete(d, X(12), Z(2) - 0.1, 4.2, 1.9, "#7a2f2a", "#c39a55");
    for (const i of [10, 14]) poltrona(d, X(i), Z(1) + 0.3, i < 12 ? 0.8 : -0.8);
    quadro(d, X(9) + 0.1, 1.7, 1.0, 0.7, "#4a6a4a", "#a8b87a"), chifres(d, X(12), 2.15);
    escada(d);
    // mesa corrida no meio do salão
    corrida(d, X(12), Z(7), 5.6);
    for (let i = 0; i < 6; i++) p.push(...(i % 2 ? prato([X(10) - 0.2 + i * 0.85, 0.84, Z(7) + 0.2]) : caneco([X(10) - 0.2 + i * 0.85, 0.82, Z(7) - 0.2])));
    p.push(smooth(ball(0.26), "#a8623a", [X(12), 0.98, Z(7)], [1.3, 0.75, 0.9], "#d8905a", DETAIL.none), lisa(cyl(0.42, 0.34, 0.04, 18), [X(12), 0.84, Z(7)], [0, 0, 0], [1, 1, 1], "#8a8478", "#b8b0a0"));
    castical(d, X(10) + 0.4, 0.82, Z(7)), castical(d, X(14) - 0.2, 0.82, Z(7));
    for (const [i, j, bs] of [[2, 6, [[-1, 0], [1, 0]]], [5, 7, [[1, 0], [0, 1]]], [2, 9, [[-1, 0], [1, 0], [0, -1]]]] as [number, number, number[][]][]) {
      redonda(d, X(i), Z(j));
      for (const [a, b] of bs) banco(d, X(i + a), Z(j + b));
      p.push(...caneco([X(i) - 0.2, 0.82, Z(j) + 0.1]), ...prato([X(i) + 0.18, 0.84, Z(j) + 0.12]));
      castical(d, X(i) + 0.02, 0.82, Z(j) - 0.2);
    }
    coluna(d, X(4) + 0.5, Z(4) + 0.5), coluna(d, X(10) + 0.5, Z(4) + 0.5);
    lampiao(d, X(8) + 0.35), lampiao(d, X(14) + 0.3);
    barril(d, X(16), Z(10), 6), barril(d, X(15) + 0.05, Z(10) + 0.05, 9);
    for (const i of [0, 1, 6, 7]) p.push(corda([[X(i) + 0.5, 2.5, f + 0.12], [X(i) + 0.5, 2.2, f + 0.14]]), smooth(ball(0.13), "#9a4a34", [X(i) + 0.5, 2.05, f + 0.16], [0.9, 1.5, 0.8], "#d08060", DETAIL.none));
  },
  // duas fornalhas, três bigornas, armas pela parede toda
  ferraria(d) {
    const { p, X, Z, f } = d;
    fornalha(d, X(0) + 0.6), fornalha(d, X(3) + 0.4);
    for (const [i, j, r] of [[1, 2, 0.1], [4, 3, -0.2], [2, 5, 0.25]] as const) bigorna(d, X(i), Z(j), r);
    tina(d, X(0), Z(3)), tina(d, X(3) - 0.05, Z(3) - 1);
    // carvão
    p.push(T(1.9, 0.46, 0.9, [X(0) + 0.45, 0.26, Z(6)], ME, MET));
    for (let i = 0; i < 34; i++) p.push(pc(new THREE.IcosahedronGeometry(0.14, 0), i % 2 ? "#2a262c" : "#1c1a20", [X(0) - 0.32 + (i % 11) * 0.155, 0.5 + (i % 4) * 0.03, Z(6) - 0.26 + Math.floor(i / 11) * 0.22], { tex: 0, top: "#4a4650", r: [i, i * 2, 0] }));
    balcao(d, 6, 10, 1, "#6a5544", "#8a7260");
    p.push(ferro(box(0.1, 0.95, 0.025), [X(8), 1.05, Z(1)], [Math.PI / 2, 0, 1.3], "#a8b0be", "#f2f6fc"), ferro(box(0.34, 0.05, 0.05), [X(7) + 0.5, 1.06, Z(1) + 0.13], [0, 1.3, 0], LA, LAT));
    for (const [x, c, t] of [[X(6) + 0.1, "#6a7280", "#b0bac8"], [X(10) - 0.1, "#8a5a34", "#c08a58"]] as const) p.push(smooth(ball(0.18), c, [x, 1.15, Z(1)], [0.95, 1.05, 1], t, DETAIL.metal), pc(box(0.18, 0.03, 0.04), "#16141a", [x, 1.15, Z(1) + 0.17], { tex: 0 }));
    p.push(...[0, 1, 2].map((i) => ferro(box(0.3, 0.06, 0.12), [X(9) + 0.05 + i * 0.1, 1.05 + i * 0.05, Z(1) + 0.1], [0, 0.2 * i, 0], "#6a6e7c", "#a4aab8")));
    // a parede de armas
    for (const y of [1.45, 2.15]) p.push(T(6.0, 0.09, 0.06, [X(9) + 0.3, y, f + 0.05], ME, MET));
    for (let i = 0; i < 5; i++) espada(d, X(6) + 0.45 + i * 0.36, 1.4, [0.95, 0.8, 1.05, 0.72, 0.88][i], 0);
    escudo(d, X(9) + 0.1, 1.82, "#2f55a8", "#5a80d0", 0.36), escudo(d, X(10) + 0.05, 1.82, "#8a3a2e", "#c06a50", 0.32), escudo(d, X(10) + 0.8, 1.82, "#4a6a3a", "#7a9a5a", 0.3);
    for (const [x, a] of [[X(11) + 0.45, 0.12], [X(12) - 0.12, -0.1], [X(12) + 0.3, 0.1]] as const) machado(d, x, 1.8, a);
    manequim(d, X(12), Z(1), "#565e6c", "#98a2b2", -0.5), manequim(d, X(12), Z(3), "#8a5a34", "#d09a62", -0.6), manequim(d, X(12), Z(5), "#7a6a3a", "#c8ac60", -0.6);
    // rebolo de afiar
    const rx = X(9), rz = Z(5);
    p.push(pc(cyl(0.36, 0.36, 0.16, 20).rotateZ(Math.PI / 2), "#8a8278", [rx, 0.72, rz], { surf: SURF.pedra, top: "#b0a89c" }), ...[-0.24, 0.24].map((k) => T(0.08, 0.75, 0.5, [rx + k, 0.4, rz], ME, MET)), ferro(cyl(0.025, 0.025, 0.75, 8).rotateZ(Math.PI / 2), [rx, 0.72, rz]), ferro(box(0.03, 0.22, 0.03), [rx + 0.38, 0.82, rz]));
    p.push(...[0, 1, 2, 3, 4, 5].map((i) => ferro(box(0.72, 0.07, 0.14), [X(7) + (i % 2) * 0.05, 0.12 + Math.floor(i / 3) * 0.08, Z(6) - 0.2 + (i % 3) * 0.17], [0, i * 0.06, 0], "#6a6e7c", "#a4aab8")));
    barril(d, X(12) + 0.05, Z(6), 3), caixa(d, X(11), Z(6) + 0.05, 2);
    coluna(d, X(5) + 0.5, Z(3) + 0.5);
    lampiao(d, X(5) + 0.5), lampiao(d, X(8) + 0.62, 1.75);
  },
  // paredes de frasco, tacho grande, ervas secando, bancos de espera
  botica(d) {
    const { p, X, Z, f } = d;
    balcao(d, 2, 8, 1, "#6f6a45", "#949060");
    const cores = [["#b8283a", "#ff8a80"], ["#2f5fc0", "#90c0ff"], ["#3e8a5a", "#a8f0b8"], ["#c08a2a", "#ffe090"]] as [string, string][];
    for (const x of [X(1) + 0.1, X(4) - 0.1]) estante(d, x, 2.5, [0.55, 1.0, 1.45, 1.88], (px, y, z, i, k) => { const [a, b] = cores[(i * (k + 1) + k) % (k > 1 ? 2 : 4)]; p.push(...vidro(a, b, [px, y, z], k === 2 ? 1.12 : 0.95)); }, 0.2);
    estante(d, X(7) + 0.1, 2.3, [0.7, 1.2, 1.7], (x, y, z, i, k) => p.push(pot(["#b8603a", "#5a7aa0", "#d8b07a", "#6a8a5a"][(i + k) % 4], [x, y, z], 0.66)), 0.3);
    p.push(corda([[X(0) - 0.3, 2.42, f + 0.4], [X(5), 2.3, f + 0.42], [X(10) + 0.3, 2.42, f + 0.4]]));
    for (let i = 0; i < 17; i++) p.push(pc(new THREE.ConeGeometry(0.1, 0.36, 7), ["#5a7a3a", "#7a8a4a", "#8a6a8a", "#a88a3a"][i % 4], [X(0) - 0.1 + i * 0.64, 2.16 - Math.sin((i / 16) * Math.PI) * 0.1, f + 0.42], { surf: SURF.palha, top: "#3e5228" }));
    p.push(smooth(lathe([[0.001, 0], [0.1, 0], [0.09, 0.04], [0.15, 0.17], [0.12, 0.17], [0.001, 0.09]], 14), "#8a8278", [X(3), 1.02, Z(1)], 1, "#b8b0a4", DETAIL.stone), smooth(cyl(0.025, 0.04, 0.28, 8), "#a8a094", [X(3) + 0.06, 1.22, Z(1)], 1, undefined, DETAIL.stone, [0, 0, -0.5]));
    for (let i = 0; i < 10; i++) p.push(...vidro(cores[i % 2][0], cores[i % 2][1], [X(6) - 0.2 + (i % 5) * 0.19, 1.02, Z(1) - 0.1 + Math.floor(i / 5) * 0.22], 1.05));
    castical(d, X(4) + 0.2, 1.02, Z(1) - 0.1), castical(d, X(8) + 0.2, 1.02, Z(1) - 0.1);
    tacho(d, X(10), Z(1) + 0.1, 1.25);
    // mesas de separar erva, no lado esquerdo
    for (const j of [3, 5]) {
      mesa(d, X(0) + 0.4, Z(j), 1.7, 0.85);
      for (let i = 0; i < 10; i++) p.push(smooth(ball(0.1), i % 3 ? "#4a7a34" : j === 3 ? "#7a9a44" : "#8a5a8a", [X(0) - 0.25 + (i % 5) * 0.3, 0.88, Z(j) - 0.17 + Math.floor(i / 5) * 0.32], [1.1, 0.6, 1], j === 3 ? "#b0d070" : "#c8a0d0", DETAIL.foliage));
    }
    p.push(sack("#9a8660", [X(10), 0.05, Z(3)], 1), sack("#8a7a54", [X(10) + 0.05, 0.05, Z(4)], 1.1), pot("#5a7aa0", [X(10) - 0.1, 0.05, Z(6)], 1.7), pot("#b8603a", [X(9) + 0.1, 0.05, Z(6) + 0.1], 1.4), pot("#6a8a5a", [X(0) - 0.1, 0.05, Z(6)], 1.6));
    tapete(d, X(5), Z(4) - 0.1, 5.2, 2.6, "#4a6a4a", "#c8b878");
    lampiao(d, X(9) - 0.25), lampiao(d, X(5) + 0.45);
  },
  // balcão comprido, prateleira numerada de fora a fora, baús nas paredes e a escada da galeria
  armazem(d) {
    const { p, X, Z } = d;
    balcao(d, 2, 10, 2);
    for (const x of [X(1) + 0.35, X(4) + 0.6, X(8) + 0.1, X(11) - 0.05]) estante(d, x, 3.0, [0.5, 1.0, 1.5, 1.98], (px, y, z, i, k) => (k % 2 ? p.push(T(0.34, 0.32, 0.3, [px, y + 0.17, z], k > 1 ? "#6a4a30" : "#7a5636", "#a88256", [0, 0, 0], i), ferro(box(0.36, 0.04, 0.32), [px, y + 0.25, z]), ferro(box(0.08, 0.1, 0.03), [px, y + 0.19, z + 0.16], [0, 0, 0], LA, LAT)) : p.push((i + k) % 3 === 1 ? sack("#9a8660", [px, y, z], 0.42) : T(0.3, 0.28 + (i % 3) * 0.03, 0.28, [px, y + 0.15, z], ["#7a5636", "#8a6440", "#6a4a30"][(i + k) % 3], "#b08a5a", [0, 0, 0], i + k * 5), pano(0.12, 0.08, 0.01, "#c8b888", [px, y + 0.16, z + 0.155]))), 0.41);
    const z = Z(2);
    livroAberto(d, X(6), z), livroAberto(d, X(9), z), balanca(d, X(4), z);
    castical(d, X(3), 1.02, z), castical(d, X(7) + 0.3, 1.02, z), castical(d, X(10) + 0.2, 1.02, z);
    escada(d);
    for (const [i, j, r] of [[0, 4, Math.PI / 2], [0, 5, Math.PI / 2], [0, 7, Math.PI / 2], [0, 8, Math.PI / 2]] as const) bau(d, X(i), Z(j), r, i === 0 && j === 5 ? 0.9 : 1, j % 3 ? "#7a4a28" : "#5a4636", j % 3 ? "#9a6438" : "#7a6450");
    // pilha da carga que acabou de chegar
    caixa(d, X(10), Z(7), 3), caixa(d, X(10) + 0.05, Z(8), 5), caixa(d, X(9), Z(8), 7), caixa(d, X(10), Z(7) + 0.3, 8, 0.7), barril(d, X(12), Z(8) + 0.05, 4);
    p.push(T(1.5, 0.08, 0.8, [X(2) + 0.5, 0.28, Z(7)], MA, MAT, [0, 0.35, 0]), ...[-0.45, 0.45].flatMap((a) => [-0.36, 0.36].map((b) => ferro(cyl(0.13, 0.13, 0.07, 12).rotateX(Math.PI / 2), [X(2) + 0.5 + a * 0.94 + b * 0.34, 0.16, Z(7) - a * 0.34 + b * 0.94], [0, 0.35, 0]))), placed(crateGeo(6), [X(2) + 0.35, 0.32, Z(7)], 0.8, 0.3), sack("#9a8660", [X(3) + 0.05, 0.32, Z(7) - 0.15], 0.8));
    coluna(d, X(2) + 0.5, Z(3) + 0.5), coluna(d, X(9) + 0.5, Z(4) - 0.5 + 0.0);
    tapete(d, X(6), Z(5) + 0.4, 3.2, 3.0, "#5a5a3a", "#b8a868");
    lampiao(d, X(3) - 0.05), lampiao(d, X(6) + 0.35), lampiao(d, X(9) + 0.62);
  },
  // o círculo de runas no chão, estantes de livro, bancadas de gravar
  gravador(d) {
    const { p, X, Z } = d;
    balcao(d, 3, 7, 1, "#5a5a6e", "#8a8aa4");
    const livros = (x: number, w: number) => estante(d, x, w, [0.55, 1.05, 1.52, 1.95], (px, y, z, i, k) => {
      if (k === 1) return void runa(d, px, y, z, i + 1, 0.95);
      if (k === 0) return void p.push(...[0.06, 0.155].map((dy) => smooth(cyl(0.05, 0.05, 0.32, 9), i % 2 ? "#ccb686" : "#b8a070", [px, y + dy, z], 1, undefined, DETAIL.cloth, [Math.PI / 2, 0, 0])));
      p.push(livro(LIVROS[(i + k) % 6], [px - 0.03, y, z], 0.24 + (i % 3) * 0.03), livro(LIVROS[(i * 2 + 1) % 6], [px + 0.05, y, z], 0.27));
    }, 0.21);
    livros(X(1) + 0.1, 2.7), livros(X(8) + 0.9, 2.7);
    for (let i = 0; i < 7; i++) papel(d, X(4) - 0.35 + i * 0.42, 1.35 + (i % 2) * 0.45, 0.06 * ((i % 3) - 1));
    // a lâmina no gabarito
    p.push(T(1.1, 0.05, 0.4, [X(5), 1.05, Z(1)], "#46301f", "#6a4a30"), ferro(box(0.1, 0.03, 0.95), [X(5), 1.09, Z(1)], [0, Math.PI / 2, 0], "#a8b0be", "#f2f6fc"));
    for (let i = 0; i < 5; i++) p.push(pc(box(0.03, 0.012, 0.07), "#8fd8ff", [X(5) - 0.3 + i * 0.14, 1.112, Z(1)], { tex: 0, vary: 0, r: [0, i % 2 ? 0.5 : -0.5, 0] }));
    runa(d, X(7), 1.02, Z(1), 0, 0.95), runa(d, X(6) + 0.45, 1.02, Z(1) + 0.1, 2, 0.8);
    castical(d, X(3), 1.02, Z(1));
    // círculo gravado no assoalho: chato, pra se pisar em cima
    const cx = X(5), cz = Z(4);
    for (const [r, t] of [[1.75, 0.03], [1.5, 0.018], [0.62, 0.022]] as const) p.push(pc(new THREE.TorusGeometry(r, t, 4, 48).rotateX(Math.PI / 2), "#4a88a8", [cx, 0.075, cz], { tex: 0, top: "#7ac0e0", s: [1, 0.4, 1] }));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; p.push(pc(box(0.05, 0.012, 0.2), "#6ab4d8", [cx + Math.sin(a) * 1.62, 0.08, cz + Math.cos(a) * 1.62], { tex: 0, r: [0, a + (i % 2 ? 0.5 : -0.4), 0] })); }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; p.push(pc(box(0.035, 0.01, 0.88), "#4a88a8", [cx + Math.sin(a) * 1.06, 0.075, cz + Math.cos(a) * 1.06], { tex: 0, r: [0, a, 0] })); }
    // as quatro pedras em pé
    for (const [i, j, k] of [[1, 3, 0], [9, 3, 1], [1, 6, 2], [9, 6, 3]] as const) {
      p.push(pc(new THREE.DodecahedronGeometry(0.4, 1), ["#5e6a84", "#6a5e84", "#547a84", "#786c60"][k], [X(i), 0.62, Z(j)], { surf: SURF.rocha, top: "#5e6a86", s: [0.85, 1.6, 0.75], jitter: 0.06, seed: k }));
      const c = ["#8fd8ff", "#d0a0ff", "#9affc8", "#ffd87a"][k];
      for (const [a, b, r] of [[-0.06, 0.95, 0.4], [0.06, 0.82, -0.5], [0, 0.6, 1.2], [-0.03, 0.42, 0.2]] as const) p.push(pc(box(0.045, 0.24, 0.02), c, [X(i) + a, b, Z(j) + 0.31], { tex: 0, vary: 0, top: "#ffffff", r: [-0.06, 0, r] }));
      d.luz(X(i), 0.8, Z(j) + 0.3);
    }
    atril(d, X(3), Z(3) - 0.05), mesa(d, X(0), Z(4) + 0.5, 0.9, 1.5);
    p.push(...[0, 1, 2, 3].map((i) => pano(0.34, 0.012, 0.46, "#b8a67e", [X(0) - 0.12 + (i % 2) * 0.26, 0.83 + i * 0.008, Z(4) + 0.1 + i * 0.24], [0, i * 0.5, 0], "#d4c49c")));
    p.push(smooth(cyl(0.26, 0.22, 0.45, 12), "#8a6238", [X(10), 0.27, Z(5)], 1, "#b08450", DETAIL.wood), ...[0, 1, 2, 3].map((i) => smooth(cyl(0.05, 0.05, 0.75, 9), i % 2 ? "#ccb686" : "#b8a070", [X(10) - 0.14 + i * 0.1, 0.46, Z(5) - 0.05 + (i % 2) * 0.12], 1, undefined, DETAIL.cloth, [0.1, 0, 0.12 * (i - 1.5)])));
    lampiao(d, X(3) - 0.1, 2.0), lampiao(d, X(7) + 0.25, 2.0);
  },
  // nave larga: três fileiras de banco de cada lado, altar alto, vela pra todo lado
  capela(d) {
    const { p, X, Z, f, h } = d, m = X(4);
    p.push(pano(2.9, 0.02, 7.2, "#c39a45", [m, 0.085, 1.0]), pano(2.6, 0.024, 7.2, "#2f4f9c", [m, 0.09, 1.0], [0, 0, 0], "#3f62b4"));
    p.push(pc(box(6.4, 0.2, 2.2, 0.04), "#6e665d", [m, 0.13, f + 1.1], { surf: SURF.pedra, top: "#857c71" }), pc(box(6.8, 0.1, 2.6, 0.04), "#5e5750", [m, 0.1, f + 1.3], { surf: SURF.pedra, top: "#736b62" }));
    p.push(wall(2.7, 0.82, 0.7, SURF.cantaria, "#8d8578", "#b8b0a2", [m, 0.64, Z(0) - 0.05], 0.04), pano(2.9, 0.05, 0.82, "#b4a88c", [m, 1.07, Z(0) - 0.05], [0, 0, 0], "#cfc4a8"), pano(0.95, 0.6, 0.02, "#2f4f9c", [m, 0.8, Z(0) + 0.35], [0, 0, 0], "#4a70c8"), ferro(cyl(0.17, 0.17, 0.02, 20).rotateX(Math.PI / 2), [m, 0.82, Z(0) + 0.37], [0, 0, 0], LA, LAT));
    p.push(ferro(lathe([[0.001, 0], [0.12, 0], [0.03, 0.05], [0.03, 0.18], [0.12, 0.24], [0.13, 0.36], [0.11, 0.36], [0.001, 0.28]], 14), [m, 1.09, Z(0) - 0.05], [0, 0, 0], LA, LAT));
    const sy = h - 1.35;
    for (const s of [-1, 1]) {
      castical(d, m + s * 1.1, 1.09, Z(0) - 0.1), castical(d, m + s * 0.7, 1.09, Z(0) - 0.15);
      const cx = m + s * 2.75, cz = Z(1);
      p.push(ferro(cyl(0.035, 0.035, 1.35, 8), [cx, 0.85, cz]), ferro(cyl(0.14, 0.24, 0.07, 12), [cx, 0.25, cz]), ferro(box(0.8, 0.035, 0.05), [cx, 1.5, cz]));
      for (const k of [-0.36, -0.12, 0.12, 0.36]) p.push(...vela(cx + k, 1.52, cz, 0.2), lisa(new THREE.ConeGeometry(0.022, 0.08, 6), [cx + k, 1.76, cz], [0, 0, 0], [1, 1, 1], "#ffb040", "#fff0b0"));
      d.luz(cx, 1.75, cz);
      p.push(pano(0.8, 2.1, 0.03, "#2f4f9c", [m + s * 2.6, h - 1.6, f + 0.07], [0, 0, 0], "#4a70c8"), ferro(box(0.94, 0.05, 0.05), [m + s * 2.6, h - 0.52, f + 0.09], [0, 0, 0], LA, LAT), ferro(cyl(0.17, 0.17, 0.03, 16).rotateX(Math.PI / 2), [m + s * 2.6, h - 1.4, f + 0.1], [0, 0, 0], LA, LAT));
      // bancos
      for (const j of [3, 5, 7]) {
        const x = m + s * 3.45, z = Z(j);
        p.push(T(2.1, 0.09, 0.44, [x, 0.5, z], MA, MAT, [0, 0, 0], j), T(2.1, 0.52, 0.07, [x, 0.82, z + 0.22], MA, MAT, [0.1, 0, 0], j + 1));
        for (const k of [-0.98, 0, 0.98]) p.push(T(0.1, 0.98, 0.48, [x + k, 0.52, z + 0.02], ME, MET));
      }
      d.luz(m + s * 2.6, 1.2, Z(6));
    }
    p.push(ferro(cyl(0.62, 0.62, 0.09, 30).rotateX(Math.PI / 2), [m, sy, f + 0.1], [0, 0, 0], LA, LAT), ferro(new THREE.TorusGeometry(0.74, 0.035, 6, 32), [m, sy, f + 0.09], [0, 0, 0], LA, LAT));
    for (let i = 0; i < 16; i++) p.push(ferro(new THREE.ConeGeometry(0.09, i % 2 ? 0.34 : 0.52, 4), [m + Math.sin(i * 0.3927) * (i % 2 ? 0.95 : 1.03), sy + Math.cos(i * 0.3927) * (i % 2 ? 0.95 : 1.03), f + 0.09], [0, 0, -i * 0.3927], LA, LAT));
    p.push(smooth(lathe([[0.001, 0], [0.3, 0], [0.15, 0.12], [0.12, 0.6], [0.36, 0.8], [0.42, 0.94], [0.33, 0.94], [0.001, 0.84]], 18), "#7e766a", [X(8), 0.05, Z(8)], 1, "#b0a89a", DETAIL.stone), lisa(cyl(0.33, 0.33, 0.01, 18), [X(8), 0.95, Z(8)], [0, 0, 0], [1, 1, 1], "#2f7288", "#6ab8cc"));
    // mesa das velas de quem não voltou
    mesa(d, X(0), Z(8), 0.9, 0.7);
    for (let i = 0; i < 8; i++) p.push(...vela(X(0) - 0.3 + (i % 4) * 0.2, 0.83, Z(8) - 0.12 + Math.floor(i / 4) * 0.24, 0.1 + (i % 3) * 0.05), lisa(new THREE.ConeGeometry(0.02, 0.07, 6), [X(0) - 0.3 + (i % 4) * 0.2, 0.98 + (i % 3) * 0.05, Z(8) - 0.12 + Math.floor(i / 4) * 0.24], [0, 0, 0], [1, 1, 1], "#ffb040", "#fff0b0"));
    d.luz(X(0), 1, Z(8));
  },
  // casa de família: camas de um lado, cozinha do outro, mesa no meio
  lar(d) {
    const { p, X, Z } = d;
    cama(d, X(0) + 0.02, Z(0) + 0.45, "#a84a4a", "#d88070"), cama(d, X(1) + 0.15, Z(0) + 0.45, "#4a7aa8", "#80b0d8"), bau(d, X(0) + 0.02, Z(3), Math.PI / 2, 0.85);
    lareira(d, X(5), 2.2);
    estante(d, X(7) + 0.4, 1.6, [0.8, 1.25, 1.7], (x, y, z, i, k) => p.push(...(k === 1 ? prato([x, y + 0.02, z]) : [pot(["#b8603a", "#5a7aa0", "#d8b07a"][(i + k) % 3], [x, y, z], 0.62)])), 0.3);
    janela(d, X(3) - 0.05), quadro(d, X(0) + 0.5, 1.65, 0.7, 0.46, "#6a8aa0", "#b8a87a");
    mesa(d, X(4), Z(4) - 0.05, 1.9, 0.95);
    for (const i of [2, 6]) banco(d, X(i) + (i === 2 ? 0.25 : -0.25), Z(4));
    p.push(...prato([X(4) - 0.55, 0.84, Z(4)]), ...prato([X(4) + 0.55, 0.84, Z(4)]), ...caneco([X(4) - 0.15, 0.82, Z(4) + 0.2]));
    castical(d, X(4), 0.82, Z(4) - 0.2);
    cadeira(d, X(6), Z(1) + 0.02);
    // roca de fiar e cesto de lã
    const rx = X(8), rz = Z(2);
    p.push(pc(new THREE.TorusGeometry(0.34, 0.03, 6, 22), MA, [rx, 0.72, rz], { surf: SURF.madeira, top: MAT }), T(0.8, 0.07, 0.24, [rx, 0.36, rz], ME, MET), ...[-0.3, 0.3].map((k) => T(0.06, 0.36, 0.2, [rx + k, 0.2, rz], ME, MET)), T(0.06, 0.7, 0.06, [rx, 0.55, rz - 0.1], ME, MET));
    for (let i = 0; i < 4; i++) p.push(pc(box(0.66, 0.02, 0.02), MA, [rx, 0.72, rz], { surf: SURF.madeira, r: [0, 0, (i * Math.PI) / 4] }));
    p.push(smooth(cyl(0.24, 0.18, 0.24, 14), "#b08a4a", [X(8), 0.17, Z(3) + 0.1], 1, "#d8b878", DETAIL.grass), ...[0, 1, 2].map((i) => smooth(ball(0.12), ["#c84a4a", "#b8ac90", "#4a7ac0"][i], [X(8) + Math.sin(i * 2.1) * 0.1, 0.32, Z(3) + 0.1 + Math.cos(i * 2.1) * 0.1], 1, undefined, DETAIL.cloth)));
    tapete(d, X(2) + 0.3, Z(2) + 0.1, 2.2, 1.1, "#8a5a7a", "#d8b8a0");
    // cavalinho de pau do menino
    p.push(T(0.1, 0.1, 0.42, [X(1), 0.36, Z(5)], "#a8623a", "#d08a5a"), T(0.09, 0.3, 0.12, [X(1), 0.5, Z(5) + 0.22], "#a8623a", "#d08a5a", [0.4, 0, 0]), ...[-0.09, 0.09].map((k) => T(0.04, 0.05, 0.6, [X(1) + k, 0.12, Z(5)], ME, MET)));
    barril(d, X(8) + 0.05, Z(6), 7), p.push(sack("#9a8660", [X(7) + 0.1, 0.05, Z(6) + 0.1], 0.95));
    lampiao(d, X(3) + 0.75, 1.9);
  },
  // vitrines em corredor, balcão de veludo, sofá pra quem espera, escada do ateliê
  joalheria(d) {
    const { p, X, Z } = d;
    balcao(d, 2, 8, 2, "#6a3f34", "#965e4c");
    for (let i = 0; i < 6; i++) {
      p.push(smooth(ball(0.26), ["#7a1f3a", "#2a2f6a", "#3a1f5a"][i % 3], [X(2) + 0.2 + i * 1.12, 1.03, Z(2)], [1.3, 0.34, 0.9], undefined, DETAIL.cloth));
      for (let k = 0; k < 3; k++) joia(d, X(2) + 0.03 + i * 1.12 + k * 0.17, 1.08, Z(2) + (k % 2) * 0.08, i * 3 + k);
    }
    for (const x of [X(2) + 0.35, X(5) + 0.45, X(8) + 0.35]) estante(d, x, 2.7, [0.75, 1.25, 1.75], (px, y, z, i, k) => {
      p.push(smooth(lathe([[0.001, 0], [0.09, 0], [0.05, 0.05], [0.05, 0.16], [0.11, 0.26], [0.09, 0.34], [0.03, 0.4], [0.001, 0.4]], 7), k % 2 ? "#3a2f5a" : "#5a2438", [px, y, z], 0.9, k % 2 ? "#6a5a9a" : "#9a4a68", DETAIL.cloth), smooth(new THREE.TorusGeometry(0.085, 0.014, 4, 10), LA, [px, y + 0.23, z + 0.05], 1, "#fff0b0", DETAIL.metal, [1.1, 0, 0]), smooth(new THREE.OctahedronGeometry(0.038), GEMAS[(i + k * 2) % 6], [px, y + 0.17, z + 0.12], 1, "#ffffff", DETAIL.none));
    }, 0.33);
    for (const [i, j, k] of [[1, 4, 0], [1, 6, 3], [8, 4, 1], [8, 6, 5]] as const) vitrine(d, X(i), Z(j), k);
    // cofre
    p.push(ferro(box(0.85, 1.15, 0.72), [X(0), 0.65, Z(0) + 0.05], [0, 0, 0], "#3e424e", "#6a7080"), ferro(new THREE.TorusGeometry(0.15, 0.025, 6, 16), [X(0), 0.7, Z(0) + 0.43], [0, 0, 0], LA, LAT), ...[0, 1].map((k) => ferro(box(0.32, 0.03, 0.03), [X(0), 0.7, Z(0) + 0.44], [0, 0, k * 1.57 + 0.4], LA, LAT)));
    castical(d, X(3) - 0.25, 1.02, Z(2) - 0.25), castical(d, X(7) + 0.2, 1.02, Z(2) - 0.25);
    tapete(d, X(4) + 0.5, Z(5) + 0.4, 4.6, 4.2, "#5a1f34", "#d8a85a");
    // sofá
    p.push(pano(2.2, 0.34, 0.75, "#7a2f44", [X(1) + 0.1, 0.32, Z(8)], [0, 0, 0], "#a84a62"), pano(2.2, 0.5, 0.2, "#6a263a", [X(1) + 0.1, 0.62, Z(8) + 0.34], [0, 0, 0], "#944058"), ...[-1, 1].map((s) => T(0.16, 0.62, 0.8, [X(1) + 0.1 + s * 1.14, 0.36, Z(8)], ME, MET)));
    escada(d);
    coluna(d, X(9) - 0.5, Z(3) + 0.5), coluna(d, X(1) - 0.5, Z(3) + 0.5);
    lampiao(d, X(4) - 0.1, 2.1), lampiao(d, X(7) - 0.1, 2.1);
  },
  // forno grande, balcão cheio, mesinhas pra comer ali mesmo
  padaria(d) {
    const { p, X, Z } = d;
    balcao(d, 1, 5, 1);
    estante(d, X(1) + 0.35, 2.9, [0.55, 1.0, 1.45, 1.88], (x, y, z, i, k) => pao(d, x, y, z, k === 1 ? 1.1 : 0.9, (i + k) % 2 ? 0.25 : -0.2), 0.36);
    estante(d, X(4) + 0.45, 1.8, [0.8, 1.3], (x, y, z, _i, k) => (k ? pao(d, x, y, z, 1, 0.3) : p.push(smooth(cyl(0.19, 0.19, 0.13, 16), "#c89a34", [x, y + 0.07, z], 1, "#ecc870", DETAIL.none))), 0.42);
    for (let i = 0; i < 9; i++) pao(d, X(1) - 0.25 + i * 0.42, 1.02, Z(1) + (i % 2) * 0.16 - 0.05, 1, i * 0.5);
    for (let i = 0; i < 2; i++) p.push(smooth(cyl(0.19, 0.19, 0.13, 16), "#c89a34", [X(5) - 0.15 + i * 0.4, 1.09, Z(1)], 1, "#ecc870", DETAIL.none));
    forno(d, X(7) + 0.4, 1.25);
    mesa(d, X(8), Z(3) + 0.1, 0.9, 1.6);
    p.push(smooth(ball(0.22), "#b8a67e", [X(8) - 0.08, 0.87, Z(3) - 0.2], [1.2, 0.5, 1], "#dccca4", DETAIL.none), smooth(ball(0.17), "#b8a67e", [X(8) + 0.1, 0.86, Z(3) + 0.35], [1.2, 0.5, 1], "#dccca4", DETAIL.none), T(0.06, 0.06, 0.55, [X(8) + 0.27, 0.86, Z(3)], MAT, "#c89a62", [0, 0.2, 0]));
    p.push(sack("#a8966c", [X(8) + 0.1, 0.05, Z(5) + 0.1], 1.15), sack("#a08c60", [X(8) - 0.15, 0.05, Z(6)], 1.05), sack("#a8966c", [X(7) + 0.1, 0.05, Z(6) + 0.05], 1));
    for (const [i, j, a] of [[1, 4, 1], [1, 6, 1]] as const) {
      redonda(d, X(i), Z(j), 0.46), banco(d, X(i - 1), Z(j)), banco(d, X(i + a), Z(j));
      pao(d, X(i) - 0.1, 0.82, Z(j), 0.8, 0.5), p.push(...caneco([X(i) + 0.2, 0.82, Z(j) + 0.12]));
    }
    castical(d, X(3), 1.02, Z(1) - 0.2);
    lampiao(d, X(3) + 0.3), lampiao(d, X(5) + 0.7);
    tapete(d, X(4) + 0.5, Z(4), 2.6, 2.2, "#a8743a", "#e8d0a0");
  },
  // dormitório, armeiro, mesa do mapa e o boneco de treino
  guarda(d) {
    const { p, X, Z, f } = d;
    for (const [i, j] of [[9, 0], [10, 0], [9, 3], [10, 3]] as const) beliche(d, X(i) + (i === 9 ? 0.05 : 0.02), Z(j) + 0.5);
    for (const y of [1.0, 1.75]) p.push(T(3.4, 0.08, 0.1, [X(1) + 0.3, y, f + 0.1], ME, MET));
    for (let i = 0; i < 6; i++) p.push(T(0.045, 2.1, 0.045, [X(0) - 0.3 + i * 0.28, 1.1, f + 0.16], "#6a4a30", "#8a6440"), ferro(new THREE.ConeGeometry(0.06, 0.28, 4), [X(0) - 0.3 + i * 0.28, 2.28, f + 0.16], [0, 0, 0], "#a8b0be", "#eef2f8"));
    for (let i = 0; i < 4; i++) espada(d, X(1) + 0.6 + i * 0.32, 1.0, 0.85, 0);
    escudo(d, X(3) + 0.2, 1.6, "#2f55a8", "#5a80d0", 0.36), escudo(d, X(4) + 0.05, 1.6, "#2f55a8", "#5a80d0", 0.36);
    quadro(d, X(6) + 0.1, 1.65, 1.9, 0.95, "#a8905a", "#ccb880");
    for (const [a, b, c] of [[-0.55, 0.15, "#b8283a"], [0.1, -0.2, "#b8283a"], [0.62, 0.22, "#2f5fc0"], [-0.2, 0.3, "#b8283a"]] as const) p.push(pc(box(0.07, 0.07, 0.02), c, [X(6) + 0.1 + a, 1.65 + b, f + 0.1], { tex: 0 }));
    p.push(tubo([[X(5) + 0.35, 1.4, f + 0.095], [X(6) - 0.2, 1.68, f + 0.095], [X(6) + 0.25, 1.6, f + 0.095], [X(7) - 0.1, 1.95, f + 0.095]]));
    mesa(d, X(5), Z(1) + 0.05, 2.6, 0.95);
    p.push(pano(1.4, 0.012, 0.72, "#ac9860", [X(5) - 0.2, 0.83, Z(1) + 0.05], [0, 0.06, 0], "#c8b47c"), smooth(ball(0.16), "#6a7280", [X(6) - 0.05, 0.95, Z(1) + 0.05], [0.95, 1.05, 1], "#b0bac8", DETAIL.metal), ...[[-0.5, 0], [0.05, 0.16], [-0.15, -0.2], [0.35, 0.05]].map(([a, b]) => lisa(cyl(0.035, 0.05, 0.12, 6), [X(5) + a, 0.9, Z(1) + b], [0, 0, 0], [1, 1, 1], "#a8283a", "#e06a6a")));
    castical(d, X(4) - 0.1, 0.82, Z(1) - 0.2);
    manequim(d, X(0), Z(2), "#565e6c", "#98a2b2", 0.6), manequim(d, X(0), Z(3) + 0.2, "#565e6c", "#98a2b2", 0.6);
    // boneco de palha pra bater
    p.push(T(0.12, 1.5, 0.12, [X(1), 0.8, Z(5)], ME, MET), T(1.1, 0.1, 0.1, [X(1), 1.2, Z(5)], ME, MET), smooth(ball(0.28), "#a88a4a", [X(1), 1.05, Z(5)], [0.95, 1.4, 0.8], "#d8b868", DETAIL.grass), smooth(ball(0.17), "#a88a4a", [X(1), 1.6, Z(5)], 1, "#d8b868", DETAIL.grass), T(0.9, 0.08, 0.9, [X(1), 0.1, Z(5)], ME, MET));
    bau(d, X(8), Z(0), 0, 0.9), barril(d, X(10) + 0.05, Z(6), 5), corrida(d, X(6), Z(5), 2.6);
    p.push(...caneco([X(6) - 0.6, 0.82, Z(5)]), ...caneco([X(6) + 0.5, 0.82, Z(5) + 0.1]), ...prato([X(6), 0.84, Z(5)]));
    lampiao(d, X(4) + 0.62), lampiao(d, X(7) + 0.65);
  },
  // ---- cidade menor: o mesmo ofício da capital, em casa de um balcão só
  estalagem(d) {
    const { p, X, Z } = d, [c, t, b] = COR[d.c.id.split("-")[0]] ?? COR.posto;
    balcao(d, 0, 4, 1);
    barrilDeBar(d, X(0)), barrilDeBar(d, X(1));
    estante(d, X(3) + 0.4, 1.9, [1.0, 1.45, 1.85], (x, y, z, i, k) => p.push(...(k ? vidro(["#4a7a3a", "#7a3a2a", "#3a5a7a"][(i + k) % 3], "#c8e0b0", [x, y, z], 0.9) : caneco([x, y, z]))), 0.24);
    p.push(...caneco([X(0) + 0.1, 1.02, Z(1) + 0.1]), ...caneco([X(3), 1.02, Z(1)]), ...prato([X(4) - 0.1, 1.04, Z(1) + 0.05]));
    castical(d, X(1) + 0.4, 1.02, Z(1) - 0.1);
    lareira(d, X(7), 2.2), tapete(d, X(7), Z(1) + 0.6, 2.8, 1.3, c, t), poltrona(d, X(5) + 0.3, Z(1) + 0.4, 0.9);
    beliche(d, X(10), Z(0) + 0.5), beliche(d, X(10), Z(3)), cortina(d, X(9) - 0.42, Z(1) + 0.52, b);
    corrida(d, X(6), Z(4), 3.8);
    for (let i = 0; i < 4; i++) p.push(...(i % 2 ? prato([X(5) - 0.4 + i * 0.9, 0.84, Z(4) + 0.15]) : caneco([X(5) - 0.4 + i * 0.9, 0.82, Z(4) - 0.15])));
    castical(d, X(6), 0.82, Z(4));
    redonda(d, X(1), Z(4)), banco(d, X(0), Z(4)), banco(d, X(2), Z(4)), banco(d, X(1), Z(5)), p.push(...caneco([X(1) - 0.2, 0.82, Z(4) + 0.1]), ...prato([X(1) + 0.2, 0.84, Z(4)]));
    lampiao(d, X(5) - 0.1), barril(d, X(10) + 0.05, Z(6), 4);
  },
  forja(d) {
    const { p, X, Z, f } = d;
    fornalha(d, X(0) + 0.6), bigorna(d, X(1), Z(2), 0.1), bigorna(d, X(3), Z(4), -0.25), tina(d, X(0), Z(3));
    p.push(T(1.0, 0.42, 0.8, [X(0), 0.24, Z(5)], ME, MET));
    for (let i = 0; i < 18; i++) p.push(pc(new THREE.IcosahedronGeometry(0.13, 0), i % 2 ? "#2a262c" : "#1c1a20", [X(0) - 0.36 + (i % 6) * 0.145, 0.48 + (i % 4) * 0.03, Z(5) - 0.24 + Math.floor(i / 6) * 0.22], { tex: 0, top: "#4a4650", r: [i, i * 2, 0] }));
    balcao(d, 3, 6, 1, "#6a5544", "#8a7260");
    p.push(ferro(box(0.1, 0.85, 0.025), [X(5), 1.05, Z(1)], [Math.PI / 2, 0, 1.3], "#a8b0be", "#f2f6fc"), smooth(ball(0.17), "#6a7280", [X(3) + 0.1, 1.14, Z(1)], [0.95, 1.05, 1], "#b0bac8", DETAIL.metal));
    for (const y of [1.4, 2.1]) p.push(T(4.0, 0.09, 0.06, [X(5) + 0.3, y, f + 0.05], ME, MET));
    for (let i = 0; i < 3; i++) espada(d, X(3) + 0.5 + i * 0.38, 1.36, [0.9, 0.75, 1.0][i], 0);
    escudo(d, X(6) - 0.1, 1.76, "#8a3a2e", "#c06a50"), escudo(d, X(6) + 0.75, 1.76, "#4a6a3a", "#7a9a5a", 0.28), machado(d, X(7) + 0.4, 1.75, 0.12);
    manequim(d, X(8), Z(1), "#565e6c", "#98a2b2", -0.5), manequim(d, X(8), Z(3), "#8a5a34", "#d09a62", -0.6);
    barril(d, X(8), Z(5) + 0.05, 3), caixa(d, X(7) + 0.05, Z(6), 2), lampiao(d, X(2) + 0.6);
  },
  mezinha(d) {
    const { p, X, Z } = d, [c, t] = COR[d.c.id.split("-")[0]] ?? COR.posto, cores = [["#b8283a", "#ff8a80"], ["#2f5fc0", "#90c0ff"]] as [string, string][];
    balcao(d, 2, 6, 1, "#6f6a45", "#949060");
    estante(d, X(1) + 0.2, 2.5, [0.55, 1.0, 1.45, 1.85], (x, y, z, i, k) => p.push(...vidro(...cores[(i + k) % 2], [x, y, z], 0.95)), 0.21);
    estante(d, X(6) + 0.2, 2.0, [0.7, 1.2, 1.7], (x, y, z, i, k) => p.push(pot(["#b8603a", "#5a7aa0", "#d8b07a", "#6a8a5a"][(i + k) % 4], [x, y, z], 0.64)), 0.3);
    for (let i = 0; i < 6; i++) p.push(...vidro(...cores[i % 2], [X(5) - 0.2 + (i % 3) * 0.2, 1.02, Z(1) - 0.1 + Math.floor(i / 3) * 0.22], 1.05));
    p.push(smooth(lathe([[0.001, 0], [0.1, 0], [0.09, 0.04], [0.15, 0.17], [0.12, 0.17], [0.001, 0.09]], 12), "#8a8278", [X(3), 1.02, Z(1)], 1, "#b8b0a4", DETAIL.stone));
    castical(d, X(4) + 0.2, 1.02, Z(1) - 0.1), tacho(d, X(8), Z(1) + 0.1, 1.05);
    cama(d, X(0) + 0.05, Z(4), "#c8bca0", "#e0d6bc"), cama(d, X(1) + 0.2, Z(4), "#c8bca0", "#e0d6bc"); // quem chega ferido deita aqui
    mesa(d, X(7) + 0.3, Z(5), 1.5, 0.8), ervasNaMesa(d, X(7) + 0.3, Z(5));
    p.push(sack("#9a8660", [X(8), 0.05, Z(3)], 1), pot("#5a7aa0", [X(0), 0.05, Z(6)], 1.4));
    tapete(d, X(4) + 0.3, Z(4), 2.8, 1.7, c, t), lampiao(d, X(3) + 0.65);
  },
  deposito(d) {
    const { p, X, Z } = d;
    balcao(d, 2, 6, 1);
    for (const x of [X(1) + 0.2, X(4), X(7) - 0.2]) estante(d, x, 2.6, [0.5, 1.0, 1.5, 1.9], (px, y, z, i, k) => p.push(k % 2 ? T(0.34, 0.3, 0.3, [px, y + 0.17, z], "#6a4a30", "#a88256", [0, 0, 0], i) : (i + k) % 3 ? T(0.3, 0.27, 0.28, [px, y + 0.15, z], "#8a6440", "#b08a5a", [0, 0, 0], i + k) : sack("#9a8660", [px, y, z], 0.42)), 0.42);
    livroAberto(d, X(4), Z(1)), balanca(d, X(3) - 0.1, Z(1)), castical(d, X(6), 1.02, Z(1));
    bau(d, X(0), Z(3), Math.PI / 2), bau(d, X(0), Z(5), Math.PI / 2, 1, "#5a4636", "#7a6450"), bau(d, X(8), Z(3), -Math.PI / 2);
    if (d.c.id.startsWith("lanterna")) for (let i = 0; i < 6; i++) p.push(smooth(cyl(0.16, 0.17, 2.0, 10), "#6a4e34", [X(7) + 0.35, 0.23 + Math.floor(i / 3) * 0.29, Z(5) - 0.3 + (i % 3) * 0.34 + Math.floor(i / 3) * 0.1], 1, "#9a7a52", DETAIL.bark, [0, 0, Math.PI / 2]));
    else caixa(d, X(8), Z(5), 3), caixa(d, X(7), Z(6), 5), caixa(d, X(8), Z(6), 7), caixa(d, X(8), Z(6), 9, 0.68);
    tapete(d, X(4), Z(4), 2.4, 1.8, "#5a5a3a", "#b8a868"), lampiao(d, X(2) + 0.6), lampiao(d, X(5) + 0.5);
  },
  // blocos a meio corte, a planta na parede e a peça que o mestre não acaba nunca
  canteiro(d) {
    const { p, X, Z, f } = d, PD = "#9a8c70", PDT = "#c8b998", bl = (w: number, h: number, dd: number, q: V3, ry = 0, s = 1) => p.push(pc(chanfro(w, h, dd, 0.05), PD, q, { surf: SURF.pedra, top: PDT, r: [0, ry, 0], seed: s }));
    for (const [i, j, ry] of [[1, 2, 0.1], [4, 2, -0.15], [8, 3, 0.05]] as const) {
      p.push(T(1.7, 0.42, 1.0, [X(i), 0.26, Z(j)], ME, MET)), bl(1.25, 0.62, 0.8, [X(i), 0.78, Z(j)], ry, i);
      p.push(ferro(cyl(0.03, 0.045, 0.32, 6), [X(i) + 0.3, 1.14, Z(j) + 0.1], [0, 0, 1.4]), T(0.045, 0.4, 0.045, [X(i) - 0.25, 1.12, Z(j) + 0.15], MA, MAT, [1.5, 0.6, 0]), ferro(box(0.2, 0.12, 0.12), [X(i) - 0.36, 1.15, Z(j) - 0.05], [0, 0.6, 0]));
    }
    for (let i = 0; i < 40; i++) bl(0.07 + (i % 3) * 0.04, 0.05, 0.08, [X(1) + ((i * 37) % 80) / 10, 0.09, Z(2) + 0.7 + ((i * 53) % 24) / 10], i, i);
    // o boi de pedra, com uma pata por fazer
    bl(1.3, 0.24, 0.8, [X(5) + 0.5, 0.17, Z(5)], 0, 3), p.push(smooth(ball(0.36), PD, [X(5) + 0.5, 0.82, Z(5)], [1.45, 0.85, 0.8], PDT, DETAIL.stone), smooth(ball(0.22), PD, [X(6) + 0.18, 1.0, Z(5)], [1.05, 1, 0.9], PDT, DETAIL.stone), ...[[-0.35, -0.16], [-0.35, 0.16], [0.32, -0.16]].map(([a, b]) => smooth(cyl(0.09, 0.1, 0.45, 8), PD, [X(5) + 0.5 + a, 0.45, Z(5) + b], 1, PDT, DETAIL.stone)), ...[-1, 1].map((s) => pc(new THREE.ConeGeometry(0.05, 0.26, 6), PDT, [X(6) + 0.2, 1.24, Z(5) + s * 0.17], { tex: 0, r: [s * 0.7, 0, 0] })));
    // ferramentas e planta
    for (const y of [1.3, 1.95]) p.push(T(3.4, 0.09, 0.06, [X(2), y, f + 0.05], ME, MET));
    for (let i = 0; i < 9; i++) p.push(i % 3 ? ferro(cyl(0.025, 0.045, 0.55 + (i % 2) * 0.15, 6), [X(1) - 0.5 + i * 0.36, 1.62, f + 0.11]) : T(0.05, 0.8, 0.05, [X(1) - 0.5 + i * 0.36, 1.6, f + 0.11], MA, MAT));
    quadro(d, X(6), 1.6, 1.7, 1.0, "#a8905a", "#ccb880");
    for (let i = 0; i < 5; i++) p.push(pc(box(1.3 - i * 0.12, 0.02, 0.012), "#5a4a34", [X(6), 1.24 + i * 0.18, f + 0.095], { tex: 0 }), pc(box(0.02, 0.18, 0.012), "#5a4a34", [X(6) - 0.4 + i * 0.2, 1.33 + (i % 2) * 0.18, f + 0.095], { tex: 0 }));
    mesa(d, X(9) + 0.3, Z(0) + 0.1, 1.6, 0.8), livroSobre(d, X(9), 0.82, Z(0) + 0.1), castical(d, X(9) + 0.75, 0.82, Z(0));
    for (let i = 0; i < 6; i++) bl(0.9, 0.42, 0.6, [X(9) + 0.2 + (i % 2) * 0.05, 0.28 + Math.floor(i / 2) * 0.43, Z(5) + (i % 2) * 0.68], 0, i + 9);
    p.push(sack("#a8a094", [X(0), 0.05, Z(5)], 1), sack("#a8a094", [X(0) + 0.1, 0.05, Z(6)], 0.95)), lampiao(d, X(4) + 0.1), lampiao(d, X(7) + 0.4);
  },
  // bancada, serra de dois, tábua empilhada e a cadeira que virou encomenda
  marcenaria(d) {
    const { p, X, Z, f } = d;
    for (const [i, j] of [[2, 1], [7, 2]] as const) {
      p.push(T(2.6, 0.14, 0.95, [X(i), 0.84, Z(j)], "#9a7448", "#c89a62"), ...[-1.1, 1.1].flatMap((a) => [-0.35, 0.35].map((b) => T(0.13, 0.78, 0.13, [X(i) + a, 0.4, Z(j) + b], ME, MET))));
      p.push(T(2.0, 0.08, 0.34, [X(i) + 0.1, 0.95, Z(j) - 0.12], "#c49a64", "#e4c08a", [0, 0.06, 0]), T(0.34, 0.14, 0.1, [X(i) + 0.4, 1.06, Z(j) - 0.1], ME, MET), T(0.32, 0.09, 0.1, [X(i) - 0.6, 0.95, Z(j) + 0.28], ME, MET));
      for (let k = 0; k < 9; k++) p.push(pc(new THREE.TorusGeometry(0.05, 0.014, 4, 8, 4.5), "#d8b27a", [X(i) - 0.9 + ((k * 37) % 20) / 10, 0.1, Z(j) + 0.5 + ((k * 13) % 7) / 10], { tex: 0, top: "#f0d4a0", r: [1.3, k, 0] }));
    }
    // cavalete com a tora e a serra atravessada
    p.push(smooth(cyl(0.3, 0.3, 2.5, 14), "#6a4e34", [X(4) + 0.5, 0.95, Z(4)], 1, "#9a7a52", DETAIL.bark, [0, 0, Math.PI / 2]), ...[-0.85, 0.85].flatMap((a) => [-1, 1].map((s) => T(0.1, 1.2, 0.1, [X(4) + 0.5 + a, 0.55, Z(4)], ME, MET, [s * 0.5, 0, 0]))), ferro(box(0.03, 0.18, 1.7), [X(5), 1.18, Z(4)], [0, 0, 0], "#98a0ae", "#d8dee8"), ...[-1, 1].map((s) => T(0.05, 0.3, 0.05, [X(5), 1.3, Z(4) + s * 0.88], MA, MAT)));
    // tábuas em pé e deitadas
    for (let i = 0; i < 7; i++) p.push(T(0.24, 2.0 + (i % 3) * 0.12, 0.05, [X(9) - 0.3 + i * 0.26, 1.08, f + 0.16 + (i % 2) * 0.05], "#b08a5a", "#d8b07c", [-0.05, 0, 0], i));
    for (let i = 0; i < 6; i++) p.push(T(2.2, 0.08, 0.34, [X(9), 0.12 + Math.floor(i / 2) * 0.1, Z(6) - 0.2 + (i % 2) * 0.38], "#b08a5a", "#d8b07c", [0, 0, 0], i + 3));
    for (const y of [1.3, 1.95]) p.push(T(3.8, 0.09, 0.06, [X(3), y, f + 0.05], ME, MET));
    for (let i = 0; i < 8; i++) p.push(i % 2 ? ferro(box(0.16, 0.6, 0.015), [X(1) + 0.4 + i * 0.44, 1.6, f + 0.1], [0, 0, 0.1 * (i % 3)], "#98a0ae", "#d8dee8") : T(0.06, 0.62, 0.06, [X(1) + 0.4 + i * 0.44, 1.62, f + 0.11], MA, MAT));
    cadeira(d, X(9), Z(4)), cadeira(d, X(1), Z(5)), mesa(d, X(0) + 0.1, Z(3), 0.9, 0.8);
    p.push(smooth(cyl(0.12, 0.1, 0.2, 10), "#8a6a3a", [X(0), 0.92, Z(3)], 1, "#c8a060", DETAIL.none)), castical(d, X(0) + 0.3, 0.82, Z(3) - 0.2);
    lampiao(d, X(5) + 0.4), lampiao(d, X(7) + 0.9);
  },
  // tudo que o vilarejo vive de vender: pendurado, moído, fervendo
  ervanario(d) {
    const { p, X, Z, f } = d;
    balcao(d, 2, 6, 1, "#6f6a45", "#949060");
    p.push(corda([[X(0) - 0.35, 2.42, f + 0.45], [X(4), 2.3, f + 0.45], [X(8) + 0.35, 2.42, f + 0.45]]));
    for (let i = 0; i < 20; i++) p.push(pc(new THREE.ConeGeometry(0.11, 0.42, 7), ["#5a7a3a", "#8a6ab0", "#7a8a4a", "#c8a83a", "#a85a7a"][i % 5], [X(0) - 0.2 + i * 0.44, 2.14 - Math.sin((i / 19) * Math.PI) * 0.12, f + 0.45], { surf: SURF.palha, top: "#3e5228" }));
    const verde = [["#3e8a5a", "#a8f0b8"], ["#8a5ab0", "#d8b0ff"], ["#b8283a", "#ff8a80"], ["#2f5fc0", "#90c0ff"]] as [string, string][];
    estante(d, X(1) + 0.3, 2.7, [0.55, 1.0, 1.45], (x, y, z, i, k) => p.push(k === 1 ? pot(["#6a8a5a", "#b8603a", "#d8b07a"][i % 3], [x, y, z], 0.56) : smooth(ball(0.1), i % 2 ? "#5a8a3a" : "#8a6ab0", [x, y + 0.08, z], [1, 0.7, 1], "#c0e080", DETAIL.foliage)), 0.24);
    estante(d, X(6) + 0.2, 2.6, [0.55, 1.0, 1.45], (x, y, z, i, k) => p.push(...vidro(...verde[(i + k) % 4], [x, y, z], 1)), 0.21);
    p.push(smooth(lathe([[0.001, 0], [0.14, 0], [0.12, 0.05], [0.2, 0.22], [0.16, 0.22], [0.001, 0.12]], 12), "#8a8278", [X(3), 1.02, Z(1)], 1, "#b8b0a4", DETAIL.stone), smooth(cyl(0.03, 0.05, 0.34, 8), "#a8a094", [X(3) + 0.07, 1.27, Z(1)], 1, undefined, DETAIL.stone, [0, 0, -0.5]));
    for (let i = 0; i < 5; i++) p.push(...vidro(...verde[i % 4], [X(5) - 0.2 + i * 0.2, 1.02, Z(1)], 1.05));
    castical(d, X(4) + 0.1, 1.02, Z(1) - 0.1), tacho(d, X(8), Z(3), 1.15), tacho(d, X(0) + 0.05, Z(3), 1);
    mesa(d, X(3), Z(5) - 0.1, 2.4, 0.9), ervasNaMesa(d, X(3) - 0.5, Z(5) - 0.1), ervasNaMesa(d, X(3) + 0.6, Z(5) - 0.1);
    for (const [i, j, c] of [[8, 5, "#8a7a54"], [8, 6, "#9a8660"], [0, 6, "#7a8a54"]] as const) p.push(sack(c, [X(i), 0.05, Z(j)], 1.05), smooth(ball(0.17), "#6a9a44", [X(i), 0.68, Z(j)], [1, 0.45, 1], "#b0d070", DETAIL.foliage));
    lampiao(d, X(4) + 0.1, 1.8);
  },
  // peixaria do porto: gelo não tem, então é sal, fumaça e panela. A rede do teto é a que o Ramiro está devendo
  peixaria(d) {
    const { p, X, Z, f } = d;
    const px = (x: number, y: number, z: number, i: number, k = 1): Geo[] => [smooth(ball(0.13 * k), ["#8aa0b0", "#a89478", "#7a9a8a"][i % 3], [x, y, z], [0.62, 0.42, 1.9], ["#e4eef4", "#ecd8b8", "#c8e4d4"][i % 3], DETAIL.none), pc(new THREE.ConeGeometry(0.08 * k, 0.14 * k, 4), "#7a90a0", [x, y, z + 0.27 * k], { tex: 0, r: [-1.57, 0, 0], s: [1, 1, 0.4] })];
    balcao(d, 2, 7, 1, "#4a6a70", "#7a9ea4");
    p.push(T(5.4, 0.05, 0.62, [X(4) + 0.5, 1.05, Z(1)], "#6e8286", "#8ea4a8"));
    for (let i = 0; i < 13; i++) p.push(...px(X(2) + 0.1 + i * 0.4, 1.14, Z(1) + (i % 2) * 0.06 - 0.06, i, 0.9 + (i % 3) * 0.12));
    // defumador: vara em cima de vara, com a brasa embaixo
    for (const s of [-1, 1]) p.push(T(0.1, 2.3, 0.1, [X(1) + s * 1.35, 1.15, f + 0.3], ME, MET));
    for (const [k, y] of [1.2, 1.65, 2.1].entries()) { p.push(T(2.8, 0.05, 0.05, [X(1), y, f + 0.3], MA, MAT)); for (let i = 0; i < 9; i++) p.push(smooth(ball(0.1), i % 2 ? "#a8703c" : "#8a5a30", [X(1) - 1.2 + i * 0.3, y - 0.2, f + 0.3], [0.42, 1.7, 0.7], "#e0a868", DETAIL.none), pc(new THREE.ConeGeometry(0.06, 0.1, 4), "#7a4e2a", [X(1) - 1.2 + i * 0.3, y - 0.41, f + 0.3], { tex: 0 })), void k; }
    lareira(d, X(5) + 0.2, 1.9);
    estante(d, X(9) - 0.1, 2.5, [0.55, 1.05, 1.55], (x, y, z, i, k) => p.push((i + k) % 2 ? pot(["#5a7a8a", "#c8b088", "#6a8a7a"][i % 3], [x, y, z], 0.6) : smooth(cyl(0.12, 0.11, 0.24, 12), "#e4dcc8", [x, y + 0.12, z], 1, "#ffffff", DETAIL.none)), 0.3);
    // rede no teto, com boia de vidro
    for (let i = 0; i < 12; i++) p.push(corda([[X(1) + i * 0.72, 2.5, Z(2) - 0.6], [X(1) + 0.3 + i * 0.72, 2.22 + Math.abs(i - 5.5) * 0.02, Z(2) + 0.1], [X(1) + i * 0.72, 2.5, Z(2) + 0.8]], 0.011));
    for (let i = 0; i < 4; i++) p.push(corda([[X(1), 2.5 - (1 - Math.abs(i - 1.5) / 1.5) * 0.24, Z(2) - 0.6 + i * 0.46], [X(5), 2.42 - (1 - Math.abs(i - 1.5) / 1.5) * 0.24, Z(2) - 0.6 + i * 0.46], [X(9), 2.5 - (1 - Math.abs(i - 1.5) / 1.5) * 0.24, Z(2) - 0.6 + i * 0.46]], 0.011));
    for (const [x, c, t] of [[X(3), "#2a7a6a", "#a8f0d8"], [X(6), "#2a5a8a", "#a8d4f8"], [X(8), "#3a8a4a", "#b8f0b0"]] as const) p.push(smooth(ball(0.13), c, [x, 2.16, Z(2) + 0.1], 1, t, DETAIL.none));
    mesa(d, X(2), Z(4), 2.2, 0.95), mesa(d, X(8), Z(4), 2.2, 0.95);
    for (const x of [X(2), X(8)]) { p.push(...[-0.5, 0.5].map((a) => smooth(lathe([[0.001, 0], [0.12, 0.01], [0.18, 0.08], [0.16, 0.08], [0.001, 0.04]], 12), "#c8bca0", [x + a, 0.83, Z(4)], 1, "#f4ecd8", DETAIL.none))), castical(d, x, 0.82, Z(4) - 0.2), cadeira(d, x - 0.5, Z(5)), cadeira(d, x + 0.5, Z(5)); }
    barril(d, X(0), Z(3), 3), barril(d, X(0), Z(4), 5), p.push(sack("#e4e0d4", [X(10), 0.05, Z(5)], 1), sack("#e4e0d4", [X(10) - 0.1, 0.05, Z(6)], 0.95));
    tapete(d, X(5), Z(4), 1.8, 2.2, "#2a5a68", "#c8b888"), lampiao(d, X(3) + 0.4), lampiao(d, X(7) + 0.2);
  },
  // casa de quem pesca: rede, varas, cama e fogareiro
  cabana(d) {
    const { p, X, Z, f } = d;
    cama(d, X(4), Z(0) + 0.45, "#3f7a8a", "#78b4c0");
    lareira(d, X(2), 1.5);
    for (let i = 0; i < 3; i++) p.push(T(0.03, 2.1, 0.03, [X(0) - 0.3 + i * 0.16, 1.1, f + 0.12], WTT, "#e0c090", [0, 0, 0.05 * (i - 1)]));
    for (let i = 0; i < 5; i++) p.push(corda([[X(0) + 0.25 + i * 0.13, 1.95, f + 0.09], [X(0) + 0.3 + i * 0.1, 1.2, f + 0.13]], 0.012), corda([[X(0) + 0.2, 1.9 - i * 0.16, f + 0.1], [X(0) + 0.85, 1.9 - i * 0.16, f + 0.1]], 0.012));
    mesa(d, X(0), Z(2) - 0.05, 0.92, 0.8);
    for (let i = 0; i < 3; i++) p.push(smooth(ball(0.1), "#8aa0b0", [X(0) - 0.2 + i * 0.2, 0.87, Z(2)], [0.6, 0.45, 1.8], "#dce8f0", DETAIL.metal), pc(new THREE.ConeGeometry(0.07, 0.12, 4), "#7a90a0", [X(0) - 0.2 + i * 0.2, 0.86, Z(2) + 0.22], { tex: 0, r: [-1.57, 0, 0], s: [1, 1, 0.4] }));
    castical(d, X(0) + 0.35, 0.82, Z(2) - 0.25);
    barril(d, X(4) + 0.05, Z(2) + 0.05, 8);
    tapete(d, X(2), Z(1) + 0.35, 1.5, 0.8, "#4a7a8a", "#d0c8a8");
  },
  // a casa grande do moleiro: cozinha de um lado, cama do outro, saco de farinha em todo canto
  sitio(d) {
    const { p, X, Z } = d;
    lareira(d, X(5), 2.0);
    cama(d, X(0) + 0.02, Z(0) + 0.45, "#8a6a34", "#d0a860"), bau(d, X(1) + 0.15, Z(0) - 0.05, 0, 0.9);
    estante(d, X(3) - 0.1, 1.5, [0.7, 1.2, 1.65], (x, y, z, i, k) => p.push(...(k === 1 ? prato([x, y + 0.02, z]) : [pot(["#b8603a", "#d8b07a", "#6a8a5a"][(i + k) % 3], [x, y, z], 0.65)])), 0.31);
    janela(d, X(7) + 0.1), janela(d, X(1) + 0.3);
    mesa(d, X(5), Z(3) - 0.05, 1.8, 0.9);
    for (const i of [3, 7]) banco(d, X(i) + (i === 3 ? 0.35 : -0.35), Z(3));
    p.push(...prato([X(5) - 0.5, 0.84, Z(3)]), ...prato([X(5) + 0.5, 0.84, Z(3)], "#d8c49a"), ...caneco([X(5) - 0.15, 0.82, Z(3) + 0.2]), smooth(ball(0.15), "#b8743a", [X(5) + 0.1, 0.9, Z(3) - 0.05], [1.4, 0.7, 0.9], "#eab46a", DETAIL.none));
    castical(d, X(5) + 0.2, 0.82, Z(3) - 0.25);
    for (const [i, j, k, s] of [[8, 0, 0, 1.15], [8, 1, 0.1, 1.1], [7, 0, 0.3, 1.0], [8, 2, 0, 1.05]] as const) p.push(sack("#a8966c", [X(i) + 0.05, 0.05, Z(j) + k], s));
    barril(d, X(8) + 0.05, Z(4), 6), caixa(d, X(0), Z(4), 4);
    quadro(d, X(0) + 0.05, 1.75, 0.55, 0.42, "#8a9a5a", "#e8d078");
    tapete(d, X(3), Z(2) - 0.1, 2.0, 1.0, "#8a4a34", "#e0b878");
    lampiao(d, X(6) + 0.35);
  },
};
// ------------------------------------------------------------------ andares de cima (y = 0 é o assoalho de lá)
const FAZ_CIMA: Partial<Record<TipoCasa, (d: Dentro) => void>> = {
  // três quartos de cortina, a varanda e a mesa de carteado que olha pro salão
  taverna(d) {
    const { p, X, Z } = d, cor = [["#a84a4a", "#d88070"], ["#4a7aa8", "#80b0d8"], ["#6a8a4a", "#a8c878"]] as const;
    for (let q = 0; q < 3; q++) {
      const i = q * 5;
      cama(d, X(i) + 0.05, Z(0) + 0.45, cor[q][0], cor[q][1]), bau(d, X(i + 2), Z(0) - 0.05, 0, 0.85);
      janela(d, X(i + 1) + 0.1), quadro(d, X(i + 2) + 0.35, 1.75, 0.55, 0.42, ["#8a9a5a", "#5a7a9a", "#a87a5a"][q], "#d8c89a");
      mesa(d, X(i + 3), Z(0) + 0.05, 0.7, 0.7), castical(d, X(i + 3), 0.82, Z(0));
      tapete(d, X(i) + 1.8, Z(2) - 0.1, 1.8, 0.9, ["#7a2f2a", "#3a4a78", "#4a6a3a"][q], "#d0b078");
      if (q < 2) divisoria(d, i + 4, 0, 2), cortina(d, X(i + 4) + 0.0, Z(2) + 0.42, ["#7a2f2a", "#3a4a78"][q]);
    }
    divisoria(d, 14, 0, 2), cortina(d, X(14), Z(2) + 0.42, "#4a6a3a");
    estante(d, X(15) + 0.5, 1.7, [0.55, 1.0, 1.45], (x, y, z, i, k) => p.push(livro(LIVROS[(i + k) % 6], [x - 0.03, y, z], 0.26), livro(LIVROS[(i * 3 + k) % 6], [x + 0.05, y, z], 0.23)), 0.2);
    // canto do carteado
    redonda(d, X(1) + 0.0, Z(7), 0.62);
    for (const [a, b] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) banco(d, X(1 + a), Z(7 + b));
    for (let i = 0; i < 6; i++) p.push(pano(0.09, 0.01, 0.13, i % 2 ? "#d4c49c" : "#a8283a", [X(1) - 0.25 + i * 0.1, 0.83, Z(7) + (i % 3) * 0.12 - 0.12], [0, i * 0.7, 0]));
    p.push(...caneco([X(1) + 0.32, 0.82, Z(7) - 0.2]));
    castical(d, X(1) - 0.05, 0.82, Z(7) - 0.32);
    poltrona(d, X(0) + 0.05, Z(10), 0.6), poltrona(d, X(3), Z(10), -0.5), tapete(d, X(2) - 0.4, Z(9) + 0.7, 3.0, 1.7, "#7a5a2a", "#d8b878");
    for (const i of [6, 11]) p.push(pot("#a8583a", [X(i), 0.05, Z(4)], 1.2), ...folhagem(X(i), 0.55, Z(4)));
    d.luz(X(7), 1.6, Z(3)), d.luz(X(12), 1.6, Z(3)), d.luz(X(3), 1.5, Z(5));
  },
  // a jaula dos cofres e a mesa das contas, com vista pro balcão
  armazem(d) {
    const { p, X, Z } = d;
    for (const x of [X(1) + 0.35, X(4) + 0.6, X(8) + 0.1]) estante(d, x, 3.0, [0.5, 1.0, 1.5, 1.98], (px, y, z, i, k) => p.push(...(k === 2 ? [livro(LIVROS[i % 6], [px - 0.05, y, z], 0.3), livro(LIVROS[(i + 2) % 6], [px + 0.04, y, z], 0.27)] : [T(0.33, 0.3, 0.3, [px, y + 0.16, z], ["#7a5636", "#6a4a30"][(i + k) % 2], "#a88256", [0, 0, 0], i + k)])), 0.41);
    mesa(d, X(8), Z(1) - 0.05, 1.8, 0.85), livroSobre(d, X(8), 0.82, Z(1) - 0.05), castical(d, X(8) + 0.7, 0.82, Z(1) - 0.2);
    p.push(...[0, 1, 2, 3, 4].map((i) => ferro(cyl(0.07, 0.07, 0.05 + (i % 3) * 0.05, 10), [X(7) + 0.35 + i * 0.13, 0.86 + (i % 3) * 0.025, Z(1) + 0.2 - (i % 2) * 0.12], [0, 0, 0], LA, LAT)));
    // grade da jaula, com a porta aberta
    for (const i of [0, 1]) for (let k = 0; k < 6; k++) p.push(ferro(cyl(0.02, 0.02, 1.9, 6), [X(i) - 0.4 + k * 0.17, 1.0, Z(3) - 0.5]));
    p.push(ferro(box(2.0, 0.06, 0.06), [X(0) + 0.45, 1.95, Z(3) - 0.5]), ferro(box(2.0, 0.06, 0.06), [X(0) + 0.45, 0.6, Z(3) - 0.5]));
    for (const [i, j, r, k] of [[0, 4, Math.PI / 2, 1], [0, 5, Math.PI / 2, 1.05], [0, 7, Math.PI / 2, 1], [0, 8, Math.PI / 2, 0.9], [2, 8, 0, 0.9]] as const) bau(d, X(i), Z(j), r, k, "#5a4636", "#7a6450");
    p.push(ferro(box(0.85, 1.25, 0.8), [X(0), 0.7, Z(3)], [0, 0, 0], "#3e424e", "#6a7080"), ferro(new THREE.TorusGeometry(0.15, 0.025, 6, 16), [X(0), 0.8, Z(3) + 0.42], [0, 0, 0], LA, LAT));
    for (let i = 0; i < 12; i++) p.push(ferro(cyl(0.05, 0.05, 0.02, 9), [X(0) + 0.55 + (i % 4) * 0.09, 0.09, Z(5) + Math.floor(i / 4) * 0.1], [0, 0, 0], LA, LAT));
    caixa(d, X(11), Z(0) + 0.1, 3), caixa(d, X(10) + 0.05, Z(0) + 0.15, 5);
    lampiao(d, X(3) - 0.05), lampiao(d, X(6) + 0.35), d.luz(X(1), 1.4, Z(5));
  },
  // bancadas de ourives, a janela boa de luz, e o quarto dela atrás do biombo
  joalheria(d) {
    const { p, X, Z } = d;
    for (const x of [X(5), X(8)]) {
      mesa(d, x, Z(1), 2.2, 0.95);
      p.push(ferro(cyl(0.05, 0.08, 0.3, 10), [x - 0.75, 0.97, Z(1)], [0, 0, 0], LA, LAT), smooth(ball(0.13), "#88b8c8", [x - 0.75, 1.22, Z(1)], 1, "#e0f4f8", DETAIL.none), ferro(box(0.26, 0.05, 0.12), [x + 0.1, 0.85, Z(1) + 0.15], [0, 0.4, 0]), T(0.035, 0.3, 0.035, [x + 0.4, 0.86, Z(1) + 0.1], MA, MAT, [1.5, 0.3, 0]), pano(0.5, 0.02, 0.4, "#2a2f6a", [x - 0.2, 0.83, Z(1) - 0.2], [0, 0, 0], "#3a4290"));
      for (let k = 0; k < 3; k++) joia(d, x - 0.35 + k * 0.17, 0.83, Z(1) - 0.2, k + Math.round(x));
      castical(d, x + 0.85, 0.82, Z(1) - 0.25), banco(d, x, Z(2));
    }
    janela(d, X(4) + 0.1), janela(d, X(6) + 0.6), janela(d, X(9) + 0.1);
    // quarto
    cama(d, X(0) + 0.05, Z(0) + 0.45, "#7a3a78", "#b878b0"), bau(d, X(1) + 0.2, Z(0) - 0.05, 0, 0.85), divisoria(d, 3, 0, 1);
    p.push(T(0.95, 1.9, 0.6, [X(0), 1.0, Z(3)], "#5a342a", "#7a4a3c"), ...[-0.22, 0.22].map((k) => T(0.42, 1.7, 0.05, [X(0) + k, 1.0, Z(3) + 0.31], "#6a3f34", "#965e4c")), ferro(ball(0.035), [X(0) - 0.05, 1.0, Z(3) + 0.35], [0, 0, 0], LA, LAT));
    tapete(d, X(1) + 0.3, Z(2), 2.0, 1.0, "#5a3a5a", "#d8b8c0");
    // mostruário das peças que não estão à venda
    vitrine(d, X(3), Z(5), 2), vitrine(d, X(6), Z(5), 4);
    p.push(smooth(lathe([[0.001, 0], [0.16, 0], [0.07, 0.08], [0.08, 0.3], [0.2, 0.5], [0.16, 0.66], [0.05, 0.76], [0.001, 0.76]], 14), "#3a2f5a", [X(1), 0.8, Z(6)], 1, "#6a5a9a", DETAIL.cloth), T(0.6, 0.72, 0.6, [X(1), 0.41, Z(6)], "#5a342a", "#7a4a3c"));
    for (let k = 0; k < 7; k++) p.push(smooth(new THREE.OctahedronGeometry(0.045), GEMAS[k % 6], [X(1) + Math.sin(-1.2 + k * 0.4) * 0.17, 1.33 - Math.cos(-1.2 + k * 0.4) * 0.1, Z(6) + 0.12 + Math.cos(-1.2 + k * 0.4) * 0.05], 1, "#ffffff", DETAIL.none));
    poltrona(d, X(8), Z(7), -0.4), poltrona(d, X(5), Z(7), 0.4), tapete(d, X(6) + 0.5, Z(6) + 0.8, 3.8, 1.9, "#5a1f34", "#d8a85a");
    d.luz(X(3), 1.3, Z(5)), d.luz(X(6), 1.3, Z(6));
  },
};
const WTT = "#a88456";
const tubo = (pts: V3[]): Geo => pc(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), 12, 0.012, 5), "#8a4a2a", [0, 0, 0], { tex: 0 });

export function interior(c: Casa, andar: Andar, h: number, luz: Dentro["luz"], fogo: Dentro["fogo"]): Geo[] {
  const p: Geo[] = [], d: Dentro = { c, andar, p, h, X: (i) => -c.W / 2 + 1 + i, Z: (j) => -c.D / 2 + 1 + j, f: -c.D / 2 + 0.15, luz, fogo };
  base(d);
  (andar ? FAZ_CIMA[c.tipo] : FAZ[c.tipo])?.(d);
  return p;
}

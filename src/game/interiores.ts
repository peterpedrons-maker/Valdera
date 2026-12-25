import * as THREE from "three";
import { box, C, lantern, pc, wall, windowAt } from "./kit";
import { SURF } from "./surface";
import { barrelGeo, crateGeo } from "./props";
import { placed } from "./flora";
import { ball, cyl, lathe, pot, sack, smooth } from "./village";
import { corda, ferro, lisa, pano, vela } from "./cripta";
import type { Casa, TipoCasa } from "../sim/data/casas";
import { DETAIL } from "./detail";

// O LADO DE DENTRO DAS CASAS. Cada uma mostra o ofício de quem mora nela. Medidas em quadrados: X(i) e Z(j) contam do canto do fundo, à
// esquerda. A fileira 0 é a de quem atende, o balcão fica na 1, e da 2 pra frente é do freguês. Móvel encostado na parede do fundo (até
// 0,4 m) não tira o quadrado de ninguém; móvel no meio do quadrado fecha ele sozinho (solid.ts).
type V3 = [number, number, number];
type Geo = THREE.BufferGeometry;
export interface Dentro {
  c: Casa;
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
  smooth(lathe([[0.001, 0], [0.075, 0.01], [0.095, 0.07], [0.08, 0.14], [0.03, 0.19], [0.03, 0.25], [0.042, 0.26], [0.001, 0.26]]), c, p, s, t, DETAIL.none),
  smooth(cyl(0.024, 0.03, 0.05, 7), "#a07a4a", [p[0], p[1] + 0.27 * s, p[2]], s, undefined, DETAIL.none),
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

// ------------------------------------------------------------------ a casca de dentro: assoalho, vigas, rodapé e o corte escuro das paredes
function base(d: Dentro) {
  const { c, p, h } = d, w = c.W - 0.3, dd = c.D - 0.3, px = c.porta - c.x;
  if (c.piso === "madeira") for (let i = 0, n = Math.round(dd / 0.42); i < n; i++) p.push(T(w, 0.06, dd / n - 0.012, [0, 0.04, -dd / 2 + ((i + 0.5) * dd) / n], ["#6b5039", "#735640", "#664b35"][i % 3], ["#775a41", "#7e6048", "#70543c"][i % 3], [0, 0, 0], i * 7 + 3));
  else {
    // laje cortada no tamanho do quadrado: chão calmo, sem desenho disputando com quem está em cima
    p.push(pc(box(w, 0.04, dd), "#35302c", [0, 0.03, 0], { tex: 0 }));
    for (let i = 0; i < c.W - 1; i++) for (let j = 0; j < c.D - 1; j++) p.push(pc(box(0.975, 0.05, 0.975, 0.015), ["#5c5650", "#635c55", "#59534e", "#605a54"][(i * 5 + j * 3) % 4], [d.X(i), 0.045, d.Z(j)], { surf: SURF.pedra, top: ["#645e57", "#6b645c", "#615b55", "#68625b"][(i * 5 + j * 3) % 4], vary: 0.03, seed: i * 7 + j }));
    for (const s of [-1, 1]) p.push(pc(box(0.36, 0.05, dd), "#544e49", [s * (w / 2 - 0.17), 0.04, 0], { surf: SURF.pedra }), pc(box(w, 0.05, 0.36), "#544e49", [0, 0.041, s * (dd / 2 - 0.17)], { surf: SURF.pedra }));
  }
  p.push(wall(1.1, 0.07, 0.32, SURF.lajota, "#8a8176", "#9d9386", [px, 0.04, c.D / 2], 0.01));
  const K = "#33261d", KT = "#46352a";
  p.push(T(c.W + 0.32, 0.07, 0.32, [0, h + 0.02, -c.D / 2], K, KT));
  for (const s of [-1, 1]) p.push(T(0.32, 0.07, c.D, [(s * c.W) / 2, h + 0.02, 0.15], K, KT));
  p.push(T(w, 0.2, 0.05, [0, 0.16, d.f + 0.02], ME, MET), T(w, 0.18, 0.12, [0, h - 0.12, d.f + 0.05], ME, MET));
  for (let x = -w / 2 + 0.09; x < w / 2 + 0.01; x += (w - 0.18) / Math.round(w / 2.4)) p.push(T(0.16, h, 0.1, [x, h / 2, d.f + 0.03], ME, MET));
  // topo da mureta da frente
  const a = px - 0.55, b = px + 0.55;
  for (const [x0, x1] of [[-c.W / 2, a], [b, c.W / 2]]) p.push(T(x1 - x0, 0.06, 0.32, [(x0 + x1) / 2, 0.52, c.D / 2], K, KT));
}

const FAZ: Record<TipoCasa, (d: Dentro) => void> = {
  // balcão com barris atrás, lareira grande, três mesas e a escada dos quartos
  taverna(d) {
    const { p, X, Z, f } = d;
    balcao(d, 0, 3, 1);
    for (const [i, s] of [[0, 1], [1, 2], [3, 4]] as const) {
      p.push(T(0.86, 0.1, 0.5, [X(i), 0.5, f + 0.3], ME, MET), smooth(cyl(0.34, 0.34, 0.62, 16), "#7d5434", [X(i), 0.92, f + 0.36], 1, "#a87a4c", DETAIL.wood, [Math.PI / 2, 0, 0]));
      for (const z of [0.12, 0.6]) p.push(ferro(new THREE.TorusGeometry(0.345, 0.022, 6, 20), [X(i), 0.92, f + z]));
      p.push(ferro(cyl(0.025, 0.025, 0.14, 6), [X(i), 0.72, f + 0.72], [0.9, 0, 0], LA, LAT), T(0.07, 0.45, 0.4, [X(i) - 0.32, 0.25, f + 0.3], ME, MET, [0, 0, 0], s), T(0.07, 0.45, 0.4, [X(i) + 0.32, 0.25, f + 0.3], ME, MET));
    }
    estante(d, X(2), 1.0, [1.35, 1.75], (x, y, z, i, k) => p.push(...(k ? vidro(["#4a7a3a", "#7a3a2a", "#3a5a7a"][i % 3], "#c8e0b0", [x, y, z], 0.95) : caneco([x, y, z]))), 0.22);
    p.push(...caneco([X(0) - 0.1, 1.02, Z(1) + 0.1]), ...caneco([X(0) + 0.15, 1.02, Z(1) - 0.05]), ...caneco([X(3) - 0.2, 1.02, Z(1) + 0.12]), ...prato([X(2) + 0.35, 1.04, Z(1) + 0.05]));
    castical(d, X(3) + 0.25, 1.02, Z(1));
    lareira(d, X(5) + 0.5, 2.0);
    quadro(d, X(5) + 0.5, 1.85, 0.8, 0.5, "#4a6a4a", "#a8b87a");
    // escada dos quartos, encostada na parede da direita
    for (let k = 0; k < 9; k++) p.push(T(0.94, 0.07, 0.34, [X(8), 0.28 + k * 0.25, Z(2) + 0.3 - k * 0.3], MA, MAT, [0, 0, 0], k), T(0.9, 0.2 + k * 0.25, 0.05, [X(8), 0.12 + k * 0.125, Z(2) + 0.45 - k * 0.3], ME, MET));
    p.push(T(0.08, 0.95, 0.08, [X(8) - 0.48, 0.55, Z(2) + 0.46], ME, MET), T(0.07, 0.07, 2.9, [X(8) - 0.48, 2.05, Z(1) - 0.05], MA, MAT, [0.69, 0, 0]));
    tapete(d, X(5) + 0.5, Z(1) + 0.55, 2.4, 1.1, "#7a2f2a", "#c39a55");
    for (const [i, j, bs] of [[1, 3, [[-1, 0], [1, 0]]], [6, 3, [[-1, 0], [1, 0], [0, -1]]], [8, 4, [[-1, 0]]]] as [number, number, number[][]][]) {
      redonda(d, X(i), Z(j));
      for (const [a, b] of bs) banco(d, X(i + a), Z(j + b));
      p.push(...caneco([X(i) - 0.2, 0.82, Z(j) + 0.1]), ...prato([X(i) + 0.18, 0.84, Z(j) + 0.12]));
      castical(d, X(i) + 0.02, 0.82, Z(j) - 0.2);
    }
    lampiao(d, X(4) - 0.35);
    // presunto e alho pendurados na viga
    for (const i of [0, 1]) p.push(corda([[X(i) + 0.5, 2.35, f + 0.12], [X(i) + 0.5, 2.1, f + 0.14]]), smooth(ball(0.13), "#9a4a34", [X(i) + 0.5, 1.95, f + 0.16], [0.9, 1.5, 0.8], "#d08060", DETAIL.none));
  },
  // fornalha com coifa, bigorna no cepo, têmpera, armas na parede
  ferraria(d) {
    const { p, X, Z, f, h } = d;
    const x = X(0) + 0.5, z = Z(0);
    p.push(wall(1.9, 0.9, 1.1, SURF.tijolo, C.brick, C.brickT, [x, 0.47, z - 0.12], 0.05), pc(box(1.4, 0.1, 0.72, 0.03), "#a83a16", [x, 0.92, z - 0.12], { tex: 0, top: "#f07a2a" }), pc(box(2.0, 0.13, 0.2, 0.04), C.cut, [x, 0.96, z + 0.4], { surf: SURF.pedra, top: C.cutT }));
    for (const s of [-1, 1]) p.push(pc(box(0.22, 0.14, 1.0, 0.04), C.cut, [x + s * 0.88, 0.96, z - 0.12], { surf: SURF.pedra, top: C.cutT }));
    for (let i = 0; i < 16; i++) p.push(pc(new THREE.IcosahedronGeometry(0.085, 0), i % 3 ? "#241c1c" : "#f08a30", [x - 0.6 + (i % 8) * 0.17, 0.99, z - 0.3 + Math.floor(i / 8) * 0.34], { tex: 0 }));
    p.push(wall(1.5, h - 1.75, 0.62, SURF.tijolo, C.brick, C.brickT, [x, 1.75 + (h - 1.75) / 2, f + 0.31], 0.04), pc(box(1.75, 0.14, 0.8, 0.04), C.cut, [x, 1.72, f + 0.38], { surf: SURF.pedra, top: C.cutT }));
    d.fogo(x, 0.98, z - 0.1, 0.62, 3.2);
    // fole
    p.push(T(0.5, 0.1, 0.8, [X(2) - 0.42, 0.62, z - 0.05], MA, MAT, [0.22, 0, 0]), smooth(ball(0.3), "#6a4028", [X(2) - 0.42, 0.52, z - 0.05], [0.75, 0.5, 1.25], "#8a5a3a"), T(0.08, 0.5, 0.08, [X(2) - 0.42, 0.25, z + 0.2], ME, MET));
    // bigorna
    const ax = X(1), az = Z(2);
    p.push(smooth(cyl(0.3, 0.34, 0.5, 14), "#6a4a30", [ax, 0.3, az], 1, "#9a7650", DETAIL.bark), pc(box(0.66, 0.15, 0.27, 0.03), C.iron, [ax, 0.79, az], { surf: SURF.ferro, top: "#8a8e9c" }), pc(box(0.26, 0.18, 0.2), C.iron, [ax, 0.63, az], { surf: SURF.ferro }), pc(new THREE.ConeGeometry(0.11, 0.36, 8).rotateZ(-Math.PI / 2), C.iron, [ax + 0.48, 0.79, az], { surf: SURF.ferro, top: "#8a8e9c" }));
    p.push(ferro(box(0.52, 0.03, 0.07), [ax - 0.05, 0.885, az], [0, 0.3, 0], "#e0622a", "#ffb060"), T(0.035, 0.42, 0.035, [ax + 0.12, 0.9, az + 0.18], MA, MAT, [1.45, 0.5, 0]), ferro(box(0.18, 0.09, 0.09), [ax + 0.02, 0.92, az + 0.02], [0, 0.5, 0]));
    // tina de têmpera
    p.push(smooth(cyl(0.38, 0.33, 0.62, 16), "#6e4a2c", [X(0), 0.36, Z(2) + 0.1], 1, "#8e6540", DETAIL.wood), lisa(cyl(0.34, 0.34, 0.02, 16), [X(0), 0.64, Z(2) + 0.1], [0, 0, 0], [1, 1, 1], "#234a58", "#4a8494"));
    for (const y of [0.2, 0.52]) p.push(ferro(new THREE.TorusGeometry(0.375, 0.02, 6, 20).rotateX(Math.PI / 2), [X(0), y, Z(2) + 0.1]));
    p.push(ferro(box(0.05, 0.8, 0.02), [X(0) + 0.12, 0.85, Z(2)], [0.2, 0, 0.25], "#a8b0be", "#eef2f8"));
    // carvão no canto
    p.push(T(1.0, 0.42, 0.8, [X(0), 0.24, Z(4)], ME, MET));
    for (let i = 0; i < 18; i++) p.push(pc(new THREE.IcosahedronGeometry(0.13, 0), i % 2 ? "#2a262c" : "#1c1a20", [X(0) - 0.36 + (i % 6) * 0.145, 0.48 + (i % 4) * 0.03, Z(4) - 0.24 + Math.floor(i / 6) * 0.22], { tex: 0, top: "#4a4650", r: [i, i * 2, 0] }));
    balcao(d, 3, 5, 1, "#6a5544", "#8a7260");
    p.push(ferro(box(0.1, 0.75, 0.025), [X(4) + 0.1, 1.05, Z(1)], [Math.PI / 2, 0, 1.3], "#a8b0be", "#f2f6fc"), ferro(box(0.3, 0.05, 0.05), [X(4) - 0.28, 1.06, Z(1) + 0.1], [0, 1.3, 0], LA, LAT), smooth(ball(0.17), "#6a7280", [X(3) + 0.05, 1.14, Z(1)], [0.95, 1.05, 1], "#b0bac8", DETAIL.metal), pc(box(0.18, 0.03, 0.04), "#16141a", [X(3) + 0.05, 1.14, Z(1) + 0.16], { tex: 0 }));
    // a parede de armas
    p.push(T(3.4, 0.09, 0.06, [X(4) + 0.1, 1.42, f + 0.05], ME, MET), T(3.4, 0.09, 0.06, [X(4) + 0.1, 2.05, f + 0.05], ME, MET));
    espada(d, X(3) - 0.35, 1.36, 0.95, 0), espada(d, X(3) + 0.05, 1.4, 0.8, 0), espada(d, X(3) + 0.42, 1.44, 0.7, 0);
    escudo(d, X(4) + 0.2, 1.75, "#2f55a8", "#5a80d0"), escudo(d, X(5) + 0.1, 1.75, "#8a3a2e", "#c06a50", 0.28);
    machado(d, X(5) + 0.62, 1.7, 0.15), machado(d, X(6) + 0.1, 1.7, -0.12);
    manequim(d, X(6), Z(0) + 0.1, "#565e6c", "#98a2b2", -0.25), manequim(d, X(6), Z(2), "#8a5a34", "#d09a62", -0.6);
    p.push(...[0, 1, 2, 3].map((i) => ferro(box(0.62, 0.07, 0.13), [X(6) - 0.1 + (i % 2) * 0.05, 0.11 + Math.floor(i / 2) * 0.08, Z(4) - 0.1 + (i % 2) * 0.17], [0, i * 0.1, 0], "#6a6e7c", "#a4aab8")));
    lampiao(d, X(2) + 0.45);
  },
  // estantes de frasco, ervas secando, pilão, tacho
  botica(d) {
    const { p, X, Z, f } = d;
    balcao(d, 1, 3, 1, "#6f6a45", "#949060");
    estante(d, X(1) - 0.1, 1.9, [0.55, 1.0, 1.45], (x, y, z, i, k) => p.push(...vidro(...([["#b8283a", "#ff8a80"], ["#2f5fc0", "#90c0ff"], ["#3e8a5a", "#a8f0b8"], ["#c08a2a", "#ffe090"]] as [string, string][])[(i * (k + 1) + k) % (k === 2 ? 2 : 4)], [x, y, z] as V3, k === 2 ? 1.15 : 0.95)), 0.2);
    estante(d, X(3) + 0.05, 1.3, [0.7, 1.2], (x, y, z, i, k) => p.push(pot(["#b8603a", "#5a7aa0", "#d8b07a", "#6a8a5a"][(i + k) % 4], [x, y, z], 0.62)), 0.3);
    // ervas de cabeça pra baixo na viga
    p.push(corda([[X(0) - 0.3, 2.25, f + 0.2], [X(2), 2.12, f + 0.22], [X(4) + 0.3, 2.25, f + 0.2]]));
    for (let i = 0; i < 9; i++) p.push(pc(new THREE.ConeGeometry(0.1, 0.36, 7), ["#5a7a3a", "#7a8a4a", "#8a6a8a", "#a88a3a"][i % 4], [X(0) - 0.1 + i * 0.5, 1.98 - Math.sin((i / 8) * Math.PI) * 0.08, f + 0.22], { surf: SURF.palha, top: "#3e5228" }));
    // pilão, balança e vidros prontos
    p.push(smooth(lathe([[0.001, 0], [0.1, 0], [0.09, 0.04], [0.15, 0.17], [0.12, 0.17], [0.001, 0.09]], 14), "#9a9288", [X(1) + 0.1, 1.02, Z(1)], 1, "#d0c8bc", DETAIL.stone), smooth(cyl(0.025, 0.04, 0.28, 8), "#c8c0b4", [X(1) + 0.16, 1.22, Z(1)], 1, undefined, DETAIL.stone, [0, 0, -0.5]));
    for (let i = 0; i < 5; i++) p.push(...vidro(i % 2 ? "#2f5fc0" : "#b8283a", i % 2 ? "#90c0ff" : "#ff8a80", [X(3) - 0.35 + i * 0.17, 1.02, Z(1) + (i % 2) * 0.13], 1.05));
    castical(d, X(2) + 0.2, 1.02, Z(1) - 0.1);
    // tacho no fogareiro, no canto
    const tx = X(5), tz = Z(0) + 0.1;
    for (let i = 0; i < 3; i++) p.push(ferro(cyl(0.025, 0.025, 0.5, 6), [tx + Math.sin(i * 2.09) * 0.26, 0.3, tz + Math.cos(i * 2.09) * 0.26]));
    p.push(smooth(lathe([[0.001, 0], [0.24, 0.04], [0.36, 0.22], [0.33, 0.42], [0.38, 0.46], [0.32, 0.46], [0.29, 0.38], [0.001, 0.36]], 18), "#2c2a30", [tx, 0.42, tz], 1, "#55525e", DETAIL.metal), lisa(cyl(0.29, 0.29, 0.02, 18), [tx, 0.8, tz], [0, 0, 0], [1, 1, 1], "#3e8a4a", "#8ae08a"));
    for (let i = 0; i < 5; i++) p.push(lisa(ball(0.045), [tx + Math.sin(i * 2.4) * 0.17, 0.82, tz + Math.cos(i * 2.4) * 0.17], [0, 0, 0], [1, 0.7, 1], "#6ac06a", "#d0ffc8"));
    d.fogo(tx, 0.1, tz + 0.12, 0.3, 1.4);
    // mesa de colher erva
    mesa(d, X(0), Z(3), 0.92, 0.8);
    for (let i = 0; i < 6; i++) p.push(smooth(ball(0.1), i % 2 ? "#4a7a34" : "#7a9a44", [X(0) - 0.28 + (i % 3) * 0.26, 0.88, Z(3) - 0.15 + Math.floor(i / 3) * 0.28], [1.1, 0.6, 1], "#b0d070", DETAIL.foliage));
    p.push(sack("#9a8660", [X(5), 0.05, Z(2) + 0.2], 0.95), pot("#5a7aa0", [X(0) - 0.1, 0.05, Z(1) + 0.4], 1.3));
    tapete(d, X(3), Z(3) - 0.1, 2.4, 1.2, "#4a6a4a", "#c8b878");
    lampiao(d, X(4) + 0.2, 1.75);
  },
  // baús ferrados, prateleiras numeradas e o livro de registro
  armazem(d) {
    const { p, X, Z } = d;
    balcao(d, 2, 4, 1);
    estante(d, X(1) - 0.05, 2.3, [0.5, 1.0, 1.5], (x, y, z, i, k) => p.push(k === 1 && i % 2 ? sack("#9a8660", [x, y, z], 0.42) : T(0.3, 0.26 + (i % 3) * 0.04, 0.28, [x, y + 0.14, z], ["#7a5636", "#8a6440", "#6a4a30"][(i + k) % 3], "#b08a5a", [0, 0, 0], i + k * 5), pano(0.12, 0.08, 0.01, "#e8dcb8", [x, y + 0.16, z + 0.155])), 0.37);
    estante(d, X(4) + 0.05, 2.0, [0.6, 1.15], (x, y, z, i, k) => p.push(T(0.34, 0.34, 0.3, [x, y + 0.18, z], k ? "#6a4a30" : "#7a5636", "#a88256", [0, 0, 0], i), ferro(box(0.36, 0.04, 0.32), [x, y + 0.26, z]), ferro(box(0.08, 0.1, 0.03), [x, y + 0.2, z + 0.16], [0, 0, 0], LA, LAT)), 0.44);
    // livro aberto, tinteiro, balança
    const z = Z(1);
    p.push(pano(0.62, 0.05, 0.42, "#6a3a24", [X(3), 1.05, z]), ...[-1, 1].map((s) => pano(0.28, 0.04, 0.38, "#b8a67e", [X(3) + s * 0.145, 1.08, z], [0, 0, s * 0.06], "#d4c49c")), pot("#2a2a38", [X(3) + 0.45, 1.02, z - 0.1], 0.3), smooth(cyl(0.008, 0.02, 0.32, 5), "#f0ece0", [X(3) + 0.5, 1.25, z - 0.1], 1, undefined, DETAIL.none, [0, 0, -0.4]));
    p.push(ferro(cyl(0.02, 0.03, 0.42, 8), [X(2), 1.23, z], [0, 0, 0], LA, LAT), ferro(cyl(0.12, 0.15, 0.04, 12), [X(2), 1.04, z], [0, 0, 0], LA, LAT), ferro(box(0.62, 0.025, 0.025), [X(2), 1.42, z], [0, 0, 0.12], LA, LAT));
    for (const s of [-1, 1]) p.push(ferro(cyl(0.12, 0.05, 0.04, 12), [X(2) + s * 0.29, 1.18 + s * 0.035, z], [0, 0, 0], LA, LAT), corda([[X(2) + s * 0.3, 1.42 + s * 0.035, z], [X(2) + s * 0.29, 1.2 + s * 0.035, z]], 0.006));
    castical(d, X(4) + 0.25, 1.02, z);
    bau(d, X(0), Z(2), 0.1), bau(d, X(5), Z(2) + 0.05, -0.15, 0.95), bau(d, X(5), Z(3) + 0.05, 0.05), bau(d, X(0) + 0.02, Z(1) - 0.1, 0, 0.85, "#5a4636", "#7a6450");
    caixa(d, X(3) + 0.1, Z(3) + 0.05, 3), caixa(d, X(3) + 0.05, Z(3), 7, 0.68);
    lampiao(d, X(2) + 0.55);
  },
  // pedras de runa acesas, pergaminhos, a bancada de gravar
  gravador(d) {
    const { p, X, Z } = d;
    balcao(d, 2, 4, 1, "#5a5a6e", "#8a8aa4");
    const runa = (x: number, y: number, z: number, k: number, s = 1) => p.push(pc(box(0.2 * s, 0.32 * s, 0.1 * s), ["#5e6a84", "#6a5e84", "#547a84", "#786c60"][k % 4], [x, y + 0.16 * s, z], { surf: SURF.pedra, top: "#aab6d0", r: [-0.08, (k % 3) * 0.2 - 0.2, 0] }), pc(box(0.035 * s, 0.18 * s, 0.02), ["#8fd8ff", "#d0a0ff", "#9affc8", "#ffd87a"][k % 4], [x, y + 0.17 * s, z + 0.06 * s], { tex: 0, top: "#ffffff", vary: 0, r: [-0.08, (k % 3) * 0.2 - 0.2, 0.5] }), pc(box(0.035 * s, 0.13 * s, 0.02), ["#8fd8ff", "#d0a0ff", "#9affc8", "#ffd87a"][k % 4], [x + 0.03 * s, y + 0.13 * s, z + 0.065 * s], { tex: 0, vary: 0, r: [-0.08, (k % 3) * 0.2 - 0.2, -0.6] }));
    estante(d, X(1) - 0.1, 2.0, [0.55, 1.05, 1.5], (x, y, z, i, k) => {
      if (k === 1) return void runa(x, y, z, i + 1, 0.95);
      if (k === 0) return void p.push(smooth(cyl(0.05, 0.05, 0.32, 9), i % 2 ? "#ecd6a2" : "#dcc188", [x, y + 0.06, z], 1, undefined, DETAIL.cloth, [Math.PI / 2, 0, 0]), smooth(cyl(0.05, 0.05, 0.32, 9), "#e4cc96", [x, y + 0.155, z], 1, undefined, DETAIL.cloth, [Math.PI / 2, 0, 0]));
      p.push(livro(LIVROS[i % 6], [x, y, z], 0.24 + (i % 3) * 0.03), livro(LIVROS[(i * 2 + 1) % 6], [x + 0.08, y, z], 0.27));
    }, 0.21);
    estante(d, X(4) + 0.15, 1.6, [0.9, 1.4], (x, y, z, i, k) => (k ? p.push(livro(LIVROS[(i + 2) % 6], [x, y, z], 0.25), livro(LIVROS[(i + 4) % 6], [x + 0.08, y, z], 0.22)) : runa(x, y, z, i, 0.85)), 0.22);
    for (let i = 0; i < 3; i++) papel(d, X(3) - 0.35 + i * 0.3, 1.35 + (i % 2) * 0.4, 0.06 * (i - 1));
    // peça no gabarito: a lâmina sendo gravada
    p.push(T(0.9, 0.05, 0.4, [X(3), 1.05, Z(1)], "#46301f", "#6a4a30"), ferro(box(0.1, 0.03, 0.78), [X(3), 1.09, Z(1)], [0, Math.PI / 2, 0], "#a8b0be", "#f2f6fc"));
    for (let i = 0; i < 4; i++) p.push(pc(box(0.03, 0.012, 0.07), "#8fd8ff", [X(3) - 0.26 + i * 0.13, 1.112, Z(1)], { tex: 0, vary: 0, r: [0, i % 2 ? 0.5 : -0.5, 0] }));
    p.push(ferro(cyl(0.012, 0.022, 0.24, 6), [X(3) + 0.32, 1.14, Z(1) + 0.18], [Math.PI / 2, 0, 0.8]));
    runa(X(4) + 0.1, 1.02, Z(1), 0, 0.9);
    castical(d, X(2), 1.02, Z(1));
    // atril com o livro grande e a pedra bruta
    const ax = X(0), az = Z(2) + 0.1;
    p.push(T(0.12, 0.85, 0.12, [ax, 0.48, az], ME, MET), T(0.5, 0.06, 0.5, [ax, 0.09, az], ME, MET), T(0.66, 0.05, 0.48, [ax, 0.95, az], MA, MAT, [0.4, 0, 0]), ...[-1, 1].map((s) => pano(0.27, 0.04, 0.38, "#b8a67e", [ax + s * 0.14, 1.0, az], [0.4, 0, 0], "#d4c49c")));
    const bx = X(5), bz = Z(3);
    p.push(pc(new THREE.DodecahedronGeometry(0.42, 1), "#5e6a84", [bx, 0.36, bz], { surf: SURF.rocha, top: "#a4b0cc", s: [1, 0.95, 0.9], jitter: 0.06 }));
    for (const [a, b, r] of [[-0.1, 0.42, 0.4], [0.08, 0.5, -0.5], [0, 0.3, 1.2]] as const) p.push(pc(box(0.04, 0.22, 0.02), "#8fd8ff", [bx + a, b, bz + 0.38], { tex: 0, vary: 0, top: "#e8faff", r: [-0.1, 0, r] }));
    d.luz(bx, 0.6, bz);
    tapete(d, X(3) - 0.2, Z(3) - 0.15, 2.3, 1.1, "#3a4468", "#b0a4d0");
    lampiao(d, X(2) + 0.55, 1.9);
    p.push(...[0, 1, 2].map((i) => smooth(cyl(0.05, 0.05, 0.7, 9), i % 2 ? "#ecd6a2" : "#dcc188", [X(5) - 0.12 + i * 0.12, 0.42, Z(1) + 0.1 + (i % 2) * 0.1], 1, undefined, DETAIL.cloth, [0.1, 0, 0.12 * (i - 1)])), smooth(cyl(0.24, 0.2, 0.42, 12), "#8a6238", [X(5), 0.26, Z(1) + 0.12], 1, "#b08450", DETAIL.wood));
  },
  // nave: tapete azul, bancos dos dois lados, altar com o sol dourado
  capela(d) {
    const { p, X, Z, f, h } = d;
    p.push(pano(1.06, 0.02, 7.6, "#c39a45", [X(2), 0.085, 0.25]), pano(0.9, 0.024, 7.6, "#2f4f9c", [X(2), 0.09, 0.25], [0, 0, 0], "#3f62b4"));
    p.push(pc(box(3.6, 0.2, 2.0, 0.04), "#6e665d", [X(2), 0.13, f + 1.0], { surf: SURF.pedra, top: "#857c71" }), pc(box(3.9, 0.1, 2.3, 0.04), "#5e5750", [X(2), 0.1, f + 1.15], { surf: SURF.pedra, top: "#736b62" }));
    // altar
    p.push(wall(1.7, 0.78, 0.62, SURF.cantaria, "#a39a8d", "#cfc6b8", [X(2), 0.62, Z(0) - 0.1], 0.04), pano(1.86, 0.05, 0.74, "#b4a88c", [X(2), 1.03, Z(0) - 0.1], [0, 0, 0], "#cfc4a8"), pano(0.6, 0.5, 0.02, "#2f4f9c", [X(2), 0.78, Z(0) + 0.235], [0, 0, 0], "#4a70c8"), ferro(cyl(0.12, 0.12, 0.02, 18).rotateX(Math.PI / 2), [X(2), 0.82, Z(0) + 0.25], [0, 0, 0], LA, LAT));
    for (const s of [-1, 1]) {
      castical(d, X(2) + s * 0.65, 1.05, Z(0) - 0.1);
      // pé de velas
      const cx = X(2) + s * 1.65, cz = Z(0);
      p.push(ferro(cyl(0.03, 0.03, 1.25, 8), [cx, 0.68, cz]), ferro(cyl(0.12, 0.2, 0.07, 12), [cx, 0.1, cz]), ferro(box(0.62, 0.035, 0.05), [cx, 1.3, cz]));
      for (const k of [-0.28, 0, 0.28]) p.push(...vela(cx + k, 1.32, cz, 0.18), lisa(new THREE.ConeGeometry(0.022, 0.08, 6), [cx + k, 1.54, cz], [0, 0, 0], [1, 1, 1], "#ffb040", "#fff0b0"));
      d.luz(cx, 1.55, cz);
      // estandartes
      p.push(pano(0.62, 1.7, 0.03, "#2f4f9c", [X(2) + s * 1.75, h - 1.35, f + 0.07], [0, 0, 0], "#4a70c8"), ferro(box(0.74, 0.05, 0.05), [X(2) + s * 1.75, h - 0.48, f + 0.09], [0, 0, 0], LA, LAT), ferro(cyl(0.13, 0.13, 0.03, 16).rotateX(Math.PI / 2), [X(2) + s * 1.75, h - 1.2, f + 0.1], [0, 0, 0], LA, LAT));
    }
    // o sol
    const sy = h - 1.35;
    p.push(ferro(cyl(0.42, 0.42, 0.09, 26).rotateX(Math.PI / 2), [X(2), sy, f + 0.1], [0, 0, 0], LA, LAT), ferro(new THREE.TorusGeometry(0.5, 0.03, 6, 28), [X(2), sy, f + 0.09], [0, 0, 0], LA, LAT));
    for (let i = 0; i < 16; i++) p.push(ferro(new THREE.ConeGeometry(0.07, i % 2 ? 0.26 : 0.4, 4), [X(2) + Math.sin(i * 0.3927) * (i % 2 ? 0.66 : 0.72), sy + Math.cos(i * 0.3927) * (i % 2 ? 0.66 : 0.72), f + 0.09], [0, 0, -i * 0.3927], LA, LAT));
    // bancos
    for (const j of [3, 5]) for (const s of [-1, 1]) {
      const x = X(2) + s * 1.55, z = Z(j);
      p.push(T(1.9, 0.08, 0.42, [x, 0.48, z], MA, MAT, [0, 0, 0], j), T(1.9, 0.5, 0.07, [x, 0.8, z + 0.22], MA, MAT, [0.1, 0, 0], j + 1));
      for (const k of [-0.88, 0.88]) p.push(T(0.09, 0.95, 0.46, [x + k, 0.5, z + 0.02], ME, MET));
    }
    // pia de água na entrada
    p.push(smooth(lathe([[0.001, 0], [0.24, 0], [0.12, 0.1], [0.1, 0.6], [0.3, 0.78], [0.34, 0.9], [0.27, 0.9], [0.001, 0.8]], 16), "#a39a8d", [X(0), 0.05, Z(7)], 1, "#d8d0c2", DETAIL.stone), lisa(cyl(0.27, 0.27, 0.01, 16), [X(0), 0.91, Z(7)], [0, 0, 0], [1, 1, 1], "#3a86a0", "#8fd0e0"));
  },
  // casa de família: cama de casal, a caminha do Pip, fogão a lenha, mesa posta
  lar(d) {
    const { p, X, Z } = d;
    cama(d, X(0) + 0.02, Z(0) + 0.45, "#a84a4a", "#d88070"), cama(d, X(1) + 0.15, Z(0) + 0.45, "#4a7aa8", "#80b0d8");
    lareira(d, X(4), 1.8);
    estante(d, X(6) - 0.1, 1.0, [0.8, 1.25], (x, y, z, i, k) => p.push(...(k ? prato([x, y + 0.02, z]) : [pot(["#b8603a", "#5a7aa0", "#d8b07a"][i % 3], [x, y, z], 0.62)])), 0.3);
    janela(d, X(2) + 0.35);
    quadro(d, X(0) + 0.5, 1.65, 0.6, 0.42, "#6a8aa0", "#d8c89a");
    mesa(d, X(3), Z(3) - 0.05, 1.3, 0.85);
    banco(d, X(2) - 0.05, Z(3)), banco(d, X(4) + 0.05, Z(3));
    p.push(...prato([X(3) - 0.35, 0.84, Z(3)]), ...prato([X(3) + 0.35, 0.84, Z(3)]), ...caneco([X(3) - 0.1, 0.82, Z(3) + 0.2]));
    castical(d, X(3), 0.82, Z(3) - 0.2);
    // roca de fiar e cesto de lã
    const rx = X(6), rz = Z(2);
    p.push(pc(new THREE.TorusGeometry(0.34, 0.03, 6, 22), MA, [rx, 0.72, rz], { surf: SURF.madeira, top: MAT }), T(0.8, 0.07, 0.24, [rx, 0.36, rz], ME, MET), ...[-0.3, 0.3].map((k) => T(0.06, 0.36, 0.2, [rx + k, 0.2, rz], ME, MET)), T(0.06, 0.7, 0.06, [rx, 0.55, rz - 0.1], ME, MET));
    for (let i = 0; i < 4; i++) p.push(pc(box(0.66, 0.02, 0.02), MA, [rx, 0.72, rz], { surf: SURF.madeira, r: [0, 0, (i * Math.PI) / 4] }));
    p.push(smooth(cyl(0.24, 0.18, 0.24, 14), "#b08a4a", [X(6) + 0.1, 0.17, Z(3) + 0.1], 1, "#d8b878", DETAIL.grass), ...[0, 1, 2].map((i) => smooth(ball(0.12), ["#c84a4a", "#e8dcc0", "#4a7ac0"][i], [X(6) + 0.1 + Math.sin(i * 2.1) * 0.1, 0.32, Z(3) + 0.1 + Math.cos(i * 2.1) * 0.1], 1, undefined, DETAIL.cloth)));
    bau(d, X(0), Z(3) + 0.1, Math.PI / 2, 0.85), tapete(d, X(1) + 0.4, Z(2) + 0.3, 1.8, 1.0, "#8a5a7a", "#d8b8a0");
    // cavalinho de pau do menino
    p.push(T(0.1, 0.1, 0.42, [X(1), 0.36, Z(4) + 0.1], "#a8623a", "#d08a5a"), T(0.09, 0.3, 0.12, [X(1), 0.5, Z(4) + 0.32], "#a8623a", "#d08a5a", [0.4, 0, 0]), T(0.04, 0.05, 0.6, [X(1) - 0.09, 0.12, Z(4) + 0.1], ME, MET), T(0.04, 0.05, 0.6, [X(1) + 0.09, 0.12, Z(4) + 0.1], ME, MET));
  },
  // vitrines forradas de veludo, bancada de ourives, cofre
  joalheria(d) {
    const { p, X, Z } = d;
    balcao(d, 2, 4, 1, "#6a3f34", "#965e4c");
    const gem = ["#e03a4a", "#3aa8f0", "#7ae06a", "#f0c23a", "#c070ff", "#ff8a3a"];
    const joia = (x: number, y: number, z: number, k: number) => p.push(smooth(new THREE.TorusGeometry(0.06, 0.018, 6, 14), LA, [x, y + 0.05, z], 1, "#fff0b0", DETAIL.metal, [0.6, 0, 0]), smooth(new THREE.OctahedronGeometry(0.045), gem[k % 6], [x, y + 0.11, z - 0.02], 1, "#ffffff", DETAIL.none));
    for (let i = 0; i < 3; i++) {
      p.push(smooth(ball(0.26), ["#7a1f3a", "#2a2f6a", "#3a1f5a"][i], [X(2 + i), 1.03, Z(1)], [1.3, 0.34, 0.9], undefined, DETAIL.cloth));
      for (let k = 0; k < 3; k++) joia(X(2 + i) - 0.17 + k * 0.17, 1.08, Z(1) + (k % 2) * 0.08, i * 3 + k);
    }
    estante(d, X(3) + 0.02, 2.7, [0.75, 1.25], (x, y, z, i, k) => {
      p.push(smooth(lathe([[0.001, 0], [0.09, 0], [0.05, 0.05], [0.05, 0.16], [0.11, 0.26], [0.09, 0.34], [0.03, 0.4], [0.001, 0.4]], 12), k ? "#3a2f5a" : "#5a2438", [x, y, z], 0.9, k ? "#6a5a9a" : "#9a4a68", DETAIL.cloth), smooth(new THREE.TorusGeometry(0.085, 0.014, 6, 16), LA, [x, y + 0.23, z + 0.05], 1, "#fff0b0", DETAIL.metal, [1.1, 0, 0]), smooth(ball(0.035), gem[(i + k * 2) % 6], [x, y + 0.17, z + 0.12], 1, "#ffffff", DETAIL.none));
    }, 0.33);
    // vitrines
    for (const [i, k] of [[0, 0], [6, 3]] as const) {
      const x = X(i), z = Z(2) + 0.1;
      p.push(T(0.9, 0.72, 0.8, [x, 0.41, z], "#5a342a", "#7a4a3c"), pano(0.8, 0.06, 0.7, "#2a2f6a", [x, 0.8, z], [0, 0, 0], "#3a4290"), ...[-1, 1].flatMap((a) => [ferro(box(0.05, 0.14, 0.82), [x + a * 0.44, 0.84, z], [0, 0, 0], LA, LAT), ferro(box(0.92, 0.14, 0.05), [x, 0.84, z + a * 0.39], [0, 0, 0], LA, LAT)]));
      for (let q = 0; q < 6; q++) joia(x - 0.25 + (q % 3) * 0.25, 0.83, z - 0.13 + Math.floor(q / 3) * 0.28, q + k);
    }
    // cofre
    p.push(ferro(box(0.85, 0.95, 0.72), [X(6), 0.55, Z(0) - 0.05], [0, 0, 0], "#3e424e", "#6a7080"), ferro(new THREE.TorusGeometry(0.14, 0.025, 6, 16), [X(6), 0.6, Z(0) + 0.34], [0, 0, 0], LA, LAT), ...[0, 1].map((k) => ferro(box(0.3, 0.03, 0.03), [X(6), 0.6, Z(0) + 0.35], [0, 0, k * 1.57 + 0.4], LA, LAT)));
    // bancada de ourives
    mesa(d, X(0), Z(0), 0.95, 0.8);
    p.push(ferro(cyl(0.05, 0.08, 0.26, 10), [X(0) - 0.2, 0.95, Z(0)], [0, 0, 0], LA, LAT), smooth(ball(0.1), "#a8d8e8", [X(0) - 0.2, 1.16, Z(0)], 1, "#f0ffff", DETAIL.none), ferro(box(0.24, 0.03, 0.04), [X(0) + 0.15, 0.84, Z(0) + 0.1], [0, 0.6, 0]));
    castical(d, X(0) + 0.25, 0.82, Z(0) - 0.2), castical(d, X(4) + 0.42, 1.02, Z(1) - 0.2);
    tapete(d, X(3), Z(3), 3.2, 1.6, "#5a1f34", "#d8a85a");
    lampiao(d, X(1) + 0.4), lampiao(d, X(5) + 0.2);
  },
  // forno de barro aceso, pão em tudo, farinha
  padaria(d) {
    const { p, X, Z, f } = d;
    balcao(d, 1, 3, 1);
    const pao = (x: number, y: number, z: number, s = 1, r = 0) => p.push(smooth(ball(0.13), "#b8743a", [x, y + 0.07 * s, z], [1.4 * s, 0.72 * s, 0.9 * s], "#eab46a", DETAIL.none, [0, r, 0]), ...[-0.07, 0.02, 0.1].map((k) => smooth(ball(0.02), "#f2d8a0", [x + k * s, y + 0.155 * s, z], [0.6, 0.4, 2.4], undefined, DETAIL.none, [0, r, 0])));
    estante(d, X(1) - 0.05, 2.4, [0.55, 1.0, 1.45], (x, y, z, i, k) => pao(x, y, z, k === 1 ? 1.1 : 0.9, (i + k) % 2 ? 0.25 : -0.2), 0.36);
    for (let i = 0; i < 5; i++) pao(X(1) - 0.25 + i * 0.42, 1.02, Z(1) + (i % 2) * 0.16 - 0.05, 1, i * 0.5);
    for (let i = 0; i < 2; i++) p.push(smooth(cyl(0.19, 0.19, 0.13, 16), "#e2b43a", [X(3) - 0.15 + i * 0.4, 1.09, Z(1)], 1, "#ffe08a", DETAIL.none));
    // forno: cúpula de barro sobre base de pedra
    const x = X(4) + 0.5, z = Z(0) - 0.05;
    p.push(wall(1.75, 0.72, 1.15, SURF.alvenaria, "#7e7468", "#a4998b", [x, 0.4, z], 0.05), smooth(ball(0.8), "#a8603c", [x, 0.78, z - 0.05], [1, 0.95, 0.68], "#cf8a5c", DETAIL.plaster));
    p.push(pc(new THREE.CylinderGeometry(0.33, 0.33, 0.3, 14, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), "#1c1210", [x, 0.8, z + 0.43], { tex: 0, top: "#5a1e0c" }));
    for (let i = 0; i < 7; i++) p.push(pc(box(0.17, 0.2, 0.2, 0.03), C.brick, [x + Math.cos((i / 6) * Math.PI) * 0.41, 0.82 + Math.sin((i / 6) * Math.PI) * 0.41, z + 0.5], { surf: SURF.pedra, top: C.brickT, r: [0, 0, (i / 6) * Math.PI - Math.PI / 2], seed: i }));
    p.push(wall(0.4, d.h - 1.4, 0.4, SURF.tijolo, C.brick, C.brickT, [x, 1.4 + (d.h - 1.4) / 2, f + 0.22], 0.04));
    d.fogo(x, 0.76, z + 0.56, 0.32, 2.4);
    // masseira e farinha
    mesa(d, X(0), Z(3), 0.95, 0.85);
    p.push(smooth(ball(0.2), "#b8a67e", [X(0) - 0.1, 0.86, Z(3)], [1.2, 0.5, 1], "#dccca4", DETAIL.none), T(0.06, 0.06, 0.55, [X(0) + 0.27, 0.86, Z(3)], MAT, "#c89a62", [0, 0.2, 0]));
    p.push(sack("#a8966c", [X(5) + 0.1, 0.05, Z(2) + 0.2], 1.1), sack("#a08c60", [X(5) - 0.15, 0.05, Z(3) + 0.05], 1.05), sack("#a8966c", [X(5) + 0.2, 0.05, Z(3) + 0.1], 0.9));
    p.push(T(0.05, 0.05, 1.6, [X(4) - 0.35, 0.9, Z(0) - 0.3], MA, MAT, [-1.2, 0, 0]), T(0.32, 0.03, 0.4, [X(4) - 0.35, 1.7, Z(0) - 0.6], MA, MAT, [-1.2, 0, 0]));
    castical(d, X(2) + 0.65, 1.02, Z(1) - 0.2);
    lampiao(d, X(3) + 0.1);
    tapete(d, X(2), Z(3) - 0.1, 1.9, 1.0, "#a8743a", "#e8d0a0");
  },
  // beliches, armeiro, mesa com o mapa do Vale
  guarda(d) {
    const { p, X, Z, f } = d;
    for (const i of [5, 6]) {
      const x = X(i) + (i === 5 ? 0.05 : 0.02), z = Z(0) + 0.5;
      for (const y of [0.35, 1.3]) p.push(T(0.92, 0.1, 1.9, [x, y, z], MA, MAT), pano(0.84, 0.13, 1.8, "#a89c82", [x, y + 0.11, z], [0, 0, 0], "#b8ac90"), pano(0.88, 0.08, 1.15, "#2f4f9c", [x, y + 0.18, z + 0.3], [0, 0, 0], "#4a70c8"), pano(0.55, 0.12, 0.3, "#b4a88e", [x, y + 0.2, z - 0.68]));
      for (const a of [-1, 1]) for (const b of [-1, 1]) p.push(T(0.09, 1.75, 0.09, [x + a * 0.44, 0.9, z + b * 0.92], ME, MET));
    }
    // armeiro
    p.push(T(2.3, 0.08, 0.1, [X(0) + 0.6, 1.0, f + 0.12], ME, MET), T(2.3, 0.08, 0.1, [X(0) + 0.6, 1.75, f + 0.08], ME, MET));
    for (let i = 0; i < 4; i++) p.push(T(0.045, 2.0, 0.045, [X(0) - 0.35 + i * 0.26, 1.05, f + 0.16], "#6a4a30", "#8a6440"), ferro(new THREE.ConeGeometry(0.06, 0.28, 4), [X(0) - 0.35 + i * 0.26, 2.18, f + 0.16], [0, 0, 0], "#a8b0be", "#eef2f8"));
    espada(d, X(1) - 0.15 + 0.1, 1.0, 0.85, 0), espada(d, X(1) + 0.3, 1.0, 0.85, 0), escudo(d, X(2) + 0.15, 1.55, "#2f55a8", "#5a80d0", 0.33);
    quadro(d, X(3) + 0.45, 1.6, 1.1, 0.7, "#c8b078", "#e8d8a8");
    for (const [a, b, c] of [[-0.3, 0.1, "#b8283a"], [0.1, -0.12, "#b8283a"], [0.32, 0.16, "#2f5fc0"]] as const) p.push(pc(box(0.05, 0.05, 0.02), c, [X(3) + 0.45 + a, 1.6 + b, f + 0.1], { tex: 0 }));
    p.push(tubo([[X(3) + 0.05, 1.45, f + 0.095], [X(3) + 0.35, 1.62, f + 0.095], [X(3) + 0.5, 1.58, f + 0.095], [X(3) + 0.85, 1.78, f + 0.095]]));
    // mesa do sargento
    mesa(d, X(3), Z(1) + 0.05, 1.5, 0.85);
    p.push(pano(0.9, 0.012, 0.6, "#ac9860", [X(3) - 0.15, 0.83, Z(1) + 0.05], [0, 0.08, 0], "#c8b47c"), smooth(ball(0.15), "#6a7280", [X(3) + 0.52, 0.94, Z(1) + 0.05], [0.95, 1.05, 1], "#b0bac8", DETAIL.metal), ...[[-0.3, 0], [0.05, 0.12], [-0.1, -0.15]].map(([a, b]) => lisa(cyl(0.03, 0.045, 0.1, 6), [X(3) + a, 0.89, Z(1) + b], [0, 0, 0], [1, 1, 1], "#a8283a", "#e06a6a")));
    castical(d, X(3) - 0.62, 0.82, Z(1) - 0.2);
    manequim(d, X(0), Z(2) + 0.1, "#565e6c", "#98a2b2", 0.5);
    bau(d, X(5) + 0.05, Z(3) + 0.05, 0.05, 0.9), barril(d, X(6) + 0.05, Z(3), 5);
    lampiao(d, X(2) - 0.35 + 0.95);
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
const WTT = "#a88456";
const tubo = (pts: V3[]): Geo => pc(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), 12, 0.012, 5), "#8a4a2a", [0, 0, 0], { tex: 0 });

export function interior(c: Casa, h: number, luz: Dentro["luz"], fogo: Dentro["fogo"]): Geo[] {
  const p: Geo[] = [], d: Dentro = { c, p, h, X: (i) => -c.W / 2 + 1 + i, Z: (j) => -c.D / 2 + 1 + j, f: -c.D / 2 + 0.15, luz, fogo };
  base(d);
  FAZ[c.tipo](d);
  return p;
}

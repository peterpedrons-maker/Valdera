import * as THREE from "three";
import { CAMPO, FLOORS, type Floor } from "../sim/data/caves";
import type { Obra, ObraTerreno } from "../sim/data/mina";
import { ARVORES_T, CASA, COVAS, MOVEIS, PORTAO_TERRA, QUINTAL, TERRENO } from "../sim/data/terreno";
import { cresceu, pronta, querAgua, type Cova, type TerraVista } from "../sim/terreno";
import { bronze, chato, corda, ferro, pano, pedra } from "./cripta";
import { DETAIL } from "./detail";
import { bau, mv, pau, viga } from "./estrada-marcos";
import { CELL, birch, boulder, bush, floraAtlas, oak, placed, rosette, standing } from "./flora";
import { box, house, lantern, pc, windowAt, type Geo } from "./kit";
import { animeMaterial } from "./materials";
import type { CenaMina } from "./mina";
import { barrelGeo, crateGeo, lampPostGeo, merge, rng, scarecrowGeo, woodpileGeo } from "./props";
import { SURF } from "./surface";
import type { VFX } from "./vfx";
import { ball, cyl, lathe, pot, sack, smooth } from "./village";

// O TERRENO PRÓPRIO (sim/data/terreno.ts). O chão, a cerca e as paredes são de todo mundo; o que é de cada um (o tamanho da casa, o que foi construído e o que está
// crescendo em cada cova) é montado aqui por cima, com o que veio do servidor, e só se refaz quando muda.
type V3 = [number, number, number];
const { sin, cos, PI } = Math, MD = "#6a4a2e", MT = "#a07a50", BR = "#d8cdb4", BRT = "#f4ecd8";
const mad = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], s = 1) => viga(w, h, d, p, r, MD, MT, s), clara = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], s = 1) => viga(w, h, d, p, r, "#8a6a48", "#c09a6c", s);
const folha = (p: V3, s: V3, c: string, t: string, r: V3 = [0, 0, 0]) => smooth(ball(1), c, p, s, t, DETAIL.none, r);
// ------------------------------------------------------------------ cerca de ripa pintada, com mourão a cada dois quadrados
function cerca(a: [number, number], b: [number, number], sem: number): Geo[] {
  const g: Geo[] = [], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = -Math.atan2(b[1] - a[1], b[0] - a[0]), r = rng(sem), n = Math.round(L / 2);
  for (let i = 0; i <= n; i++) g.push(mad(0.16, 1.15, 0.16, [(i / n) * L, 0.56, 0], [0, 0, (r() - 0.5) * 0.05], i), smooth(ball(0.11), MD, [(i / n) * L, 1.17, 0], [1, 0.7, 1], MT, DETAIL.wood));
  for (const y of [0.42, 0.86]) for (let i = 0; i < n; i++) g.push(clara(L / n, 0.09, 0.05, [((i + 0.5) / n) * L, y + (r() - 0.5) * 0.02, 0.07], [0, 0, (r() - 0.5) * 0.02], i));
  for (let x = 0.3; x < L - 0.15; x += 0.34) { const h = 0.94 + r() * 0.1; g.push(pc(box(0.14, h, 0.035, 0.01), BR, [x, h / 2 + 0.06, 0.12], { surf: SURF.madeira, top: BRT, r: [0, 0, (r() - 0.5) * 0.05], seed: i8(x) })); }
  return mv(g, a[0], a[1], ry);
}
const i8 = (x: number) => Math.round(x * 7);
// a porteira: dois esteios altos, o travessão com a placa de madeira, e as duas folhas abertas
export function porteira(nome = true): Geo[] {
  const g: Geo[] = [];
  for (const s of [-1, 1]) g.push(mad(0.3, 2.9, 0.3, [s * 1.75, 1.45, 0], [0, 0, 0], s + 3), pedra(0.56, 0.34, 0.56, [s * 1.75, 0.17, 0], [0, 0, 0]), mad(0.14, 0.9, 0.14, [s * 1.35, 2.5, 0], [0, 0, s * 0.8], s + 5), ...mv([...[0.35, 0.7, 1.05].map((y) => clara(1.3, 0.11, 0.06, [0.68, y, 0])), clara(0.1, 0.95, 0.07, [0.08, 0.7, 0]), clara(0.1, 0.95, 0.07, [1.3, 0.7, 0]), clara(1.45, 0.09, 0.05, [0.68, 0.7, 0.04], [0, 0, 0.5])], s * 1.58, 0.1, s > 0 ? -1.9 : -1.24));
  g.push(mad(4.3, 0.28, 0.3, [0, 2.86, 0]), ...[-1, 1].map((s) => mad(0.5, 0.2, 0.34, [s * 2.2, 2.9, 0], [0, 0, s * 0.3])));
  if (nome) g.push(...[-0.7, 0.7].map((x) => corda([[x, 2.74, 0.02], [x, 2.44, 0.02]], 0.022)), clara(1.9, 0.62, 0.09, [0, 2.16, 0.02]), ...[-0.42, 0, 0.42].flatMap((x) => [pc(cyl(0.022, 0.03, 0.34, 6), "#8a6a22", [x, 2.1, 0.09], { tex: 0, top: "#c8a24a" }), ...[-1, 1].flatMap((s) => [0, 1, 2].map((k) => folha([x + s * 0.045, 2.12 + k * 0.07, 0.1], [0.026, 0.05, 0.018], "#c8962e", "#ffe08a", [0, 0, -s * 0.5])))]));
  return g;
}
// ------------------------------------------------------------------ o que é igual pra todo mundo
const Q = QUINTAL;
const DES: Record<ObraTerreno, (o: Obra, c: CenaMina, r: () => number, i: number) => Geo[]> = {
  "cerca-terreno": () => { const a = Q.x0 - 0.75 - 24, b = Q.x1 + 0.75 - 24, c = Q.z0 - 0.75 - 24, d = Q.z1 + 0.85 - 24; return [...cerca([a, c], [b, c], 1), ...cerca([a, d], [a, c], 2), ...cerca([b, c], [b, d], 3), ...cerca([a, d], [-2, d], 4), ...cerca([2, d], [b, d], 5)]; },
  // o Campo de Prova: a mesma cerca, maior, e o mato do lado de fora
  "cerca-campo": (_o, _c, r) => { const a = CAMPO.x0 - 0.75 - 24, b = CAMPO.x1 + 0.75 - 24, c = CAMPO.z0 - 0.75 - 24, d = CAMPO.z1 + 0.85 - 24; return [...cerca([a, c], [b, c], 1), ...cerca([a, d], [a, c], 2), ...cerca([b, c], [b, d], 3), ...cerca([a, d], [b, d], 4), ...Array.from({ length: 30 }, (_, k) => { const g = (k / 30) * PI * 2 + r() * 0.1, e = 28 + r() * 7; return placed(boulder(300 + k, 1, "#77756e", "#a9a598", "#6a8a3c", 0.7), [cos(g) * e * 1.04, -0.05, sin(g) * e], 0.3 + r() * 0.7, r() * 6); })]; },
  "portao-terreno": () => porteira(false),
  // lajes soltas: da porteira sobe pelo vão entre as covas, e vira pra porta da casa e pro lado do moinho
  "caminho-terreno": (_o, _c, r) => { const g: Geo[] = [], p: [number, number][] = [], ate = (a: [number, number], b: [number, number]) => { const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.05); for (let k = 0; k < n; k++) p.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); }; ate([0, 11.4], [-1, 8.6]), ate([-1, 8.6], [-1, -4.6]), ate([-1, -4.6], [-9.6, -5]), ate([-0.4, -5], [8, -7.4]);
    p.forEach(([x, z], k) => { const s = k % 2 ? 0.3 : -0.3, d = Math.abs(x + 1) < 0.3 || z > 8; for (const q of k % 3 ? [s] : [s, -s]) g.push(placed(boulder(60 + k * 2 + (q > 0 ? 1 : 0), 1, "#8a847a", "#c4bcae", "#7a9a4c", 0.5), [x + (d ? q : 0) + (r() - 0.5) * 0.2, -0.03, z + (d ? 0 : q) + (r() - 0.5) * 0.2], [0.42 + r() * 0.12, 0.06, 0.36 + r() * 0.1], r() * 6)); }); return g; },
  "placa-terreno": () => [mad(0.16, 1.5, 0.16, [0, 0.75, 0]), clara(1.25, 0.72, 0.1, [0, 1.36, 0.04], [0, 0, 0.02]), pc(box(1.02, 0.5, 0.02, 0.005), "#e8d8b0", [0, 1.36, 0.1], { surf: SURF.pano, top: "#fff4d4", r: [0, 0, 0.02] }), ...[0.12, 0, -0.12].map((y, k) => chato(box(0.7 - k * 0.14, 0.035, 0.012, 0.002), "#6a4a2e", [-0.06 - k * 0.04, 1.37 + y, 0.115])), ...[[-0.46, 0.2], [0.46, 0.2]].map(([x, y]) => ferro(ball(0.03), [x, 1.36 + y, 0.12])), clara(1.5, 0.08, 0.34, [0, 1.78, 0.06], [0.3, 0, 0])],
  "arvore-terreno": () => [], // a copa é desenhada com a folha de verdade (Terreno.monta)
  // moita e pedra do lado de fora, pra cerca não dar no vazio
  "mato-terreno": (_o, _c, r) => Array.from({ length: 34 }, (_, k) => { const a = (k / 34) * PI * 2 + r() * 0.1, d = 19 + r() * 9; return placed(boulder(200 + k, 1, "#77756e", "#a9a598", "#6a8a3c", 0.7), [cos(a) * d * 1.06, -0.05, sin(a) * d], 0.3 + r() * 0.7, r() * 6); }),
  "porta-casa": () => [mad(0.18, 2.1, 0.24, [-0.62, 1.05, 0.5]), mad(0.18, 2.1, 0.24, [0.62, 1.05, 0.5]), mad(1.5, 0.2, 0.26, [0, 2.1, 0.5]), pano(1.0, 0.02, 0.66, "#8a3a2c", [0, 0.015, 0.05], [0, 0, 0], "#c8604a"), ...[-0.3, 0.3].map((z) => pano(1.0, 0.022, 0.06, "#e8c878", [0, 0.016, z + 0.05]))],
  "janela-casa": (o, c) => { c.claro(o.x, o.z + 1.6, 1.3, 2.6, 0.5); return mv(windowAt(0, 1.32, -0.42, { w: 0.9, h: 0.92, shutter: o.n ? "#4d6a78" : "#8a4a3a", flowers: !o.n, lit: true, seed: o.x }), 0, 0); },
  "viga-casa": (o, c) => { for (const x of [-4, 4]) c.chama(o.x + x, 1.72, 15.9, 6.2, 0.42); return [...[-4, 4].flatMap((x) => [ferro(box(0.06, 0.06, 0.3, 0.01), [x, 1.55, -4.28]), ferro(cyl(0.09, 0.06, 0.16, 10), [x, 1.62, -4.12])])]; },
};
export const doTerreno = (o: Obra, c: CenaMina, r: () => number, i: number): Geo[] | null => DES[o.k as ObraTerreno]?.(o, c, r, i) ?? null;

// ------------------------------------------------------------------ colheitas: nove pés por cova, em três carreiras. `k`: 0 (broto) a 4 (pronta)
type Par = { g: Geo[]; f: THREE.BufferGeometry[] }; // `f`: folha recortada, com o material dela
const PES: [number, number][] = [-0.58, 0, 0.58].flatMap((x) => [-0.58, 0, 0.58].map((z): [number, number] => [x, z]));
const lamina = (p: V3, L: number, a: number, cai: number, c: string, t: string, w = 0.05): Geo => folha([p[0] + cos(a) * L * 0.42, p[1] + L * 0.3, p[2] + sin(a) * L * 0.42], [L * 0.5, 0.012, w], c, t, [0, -a, cai]);
// árvore de fruta: uma por cova, no meio. `velha`: já deu a primeira colheita, e daí em diante só a flor e a fruta mudam
function fruteira(id: string, k: number, velha: boolean, r: () => number): Par {
  const g: Geo[] = [], f: THREE.BufferGeometry[] = [], lar = id === "laranja", e = velha ? 1 : 0.3 + k * 0.175, H = 1.15 * e, R = 0.72 * e;
  g.push(pau([0, 0.08 + H / 2, 0], H, 0.085 * e + 0.015, [0.04, 0, 0.03]));
  if (e > 0.45) for (let q = 0; q < 3; q++) { const a = q * 2.1 + 0.4; g.push(pau([cos(a) * 0.17 * e, 0.06 + H + 0.1 * e, sin(a) * 0.17 * e], 0.5 * e, 0.04 * e, [sin(a) * 0.75, 0, -cos(a) * 0.75])); }
  for (let q = 0; q < (e > 0.45 ? 5 : 1); q++) { const a = q * 1.57 + 0.3, d = q < 4 && e > 0.45 ? R * 0.42 : 0; f.push(placed(bush(q + (lar ? 40 : 30), lar ? "deep" : "green", null), [cos(a) * d, H * 0.82 + (q > 3 ? R * 0.5 : (q % 2) * 0.08), sin(a) * d], 0.62 * e + 0.12, a)); }
  const pos = Array.from({ length: 15 }, (_, q): V3 => { const a = q * 2.4, y = -0.15 + ((q * 7) % 15) / 15 * 0.95, s = Math.sqrt(Math.max(0.12, 1 - (y - 0.2) ** 2)); return [cos(a) * R * 0.74 * s, H + 0.14 * e + y * R * 0.66, sin(a) * R * 0.74 * s]; });
  if (k === 2 && e > 0.45) for (const p of pos) g.push(folha(p, [0.045, 0.03, 0.045], lar ? "#f0ead8" : "#f0b8c8", "#ffffff"));
  if (k >= 3) pos.forEach((p, q) => { const v = k > 3 ? 0.085 : 0.05; g.push(smooth(ball(v), k > 3 ? (lar ? "#e07818" : "#b8202a") : "#7a9a34", p, [1, 0.94, 1], k > 3 ? (lar ? "#ffb850" : q % 3 ? "#f0503c" : "#f0a04a") : "#c0dc70", DETAIL.none)); });
  if (k > 3) for (let q = 0; q < 3; q++) g.push(smooth(ball(0.08), lar ? "#e07818" : "#b8202a", [0.55 * cos(q * 2 + 1), 0.15, 0.55 * sin(q * 2 + 1)], 1, lar ? "#ffb850" : "#f0503c", DETAIL.none));
  if (r() < 2) f.push(placed(standing(CELL.grass, 0.4, 0.2, 3, "#4e7434", "#a8cc64", 3), [0.2, 0.08, 0.25], 1, 1));
  return { g, f };
}
function pes(id: string, k: number, r: () => number, velha = false): Par {
  if (id === "pomo" || id === "laranja") return fruteira(id, k, velha, r);
  const g: Geo[] = [], f: THREE.BufferGeometry[] = [], t = 0.25 + k * 0.19;
  // estaca e arame: a uva sobe por uma latada, uma carreira de cada vez
  if (id === "uva") for (const x of [-0.58, 0, 0.58]) { for (const z of [-0.84, 0.84]) g.push(mad(0.06, 1.1, 0.06, [x, 0.55, z])); for (const y of [0.55, 0.98]) g.push(corda([[x, y, -0.84], [x, y - 0.02, 0], [x, y, 0.84]], 0.012)); }
  PES.forEach(([x0, z0], n) => {
    const x = x0 + (r() - 0.5) * 0.14, z = z0 + (r() - 0.5) * 0.14, a = r() * 6;
    if (!k) { for (const s of [0, PI]) g.push(folha([x + cos(a + s) * 0.05, 0.16, z + sin(a + s) * 0.05], [0.06, 0.012, 0.032], "#5e9a3a", "#b4e07a", [0, -a - s, 0.5])); return; }
    if (id === "trigo") { const ouro = k >= 4, v = k === 3; f.push(placed(standing(CELL.wheat, 0.44, 0.35 + k * 0.17, 3, ouro ? "#a87c30" : v ? "#8a9a42" : "#5a8a38", ouro ? "#ffe07c" : v ? "#d8cc6a" : "#a4d468", n + k * 9), [x, 0.08, z], 1, a)); }
    else if (id === "milho") {
      const h = 0.4 + k * 0.32; g.push(pc(cyl(0.022, 0.035, h, 6), "#5a8434", [x, 0.08 + h / 2, z], { tex: 0, top: "#8ab84a" }));
      for (let q = 0; q < 3 + k; q++) g.push(lamina([x, 0.1 + (h * q) / (3 + k), z], 0.34 + k * 0.05, a + q * 2.5, 0.55 - q * 0.05, "#4c8030", "#9ad058", 0.045));
      if (k >= 3) for (const s of [0, 2.4]) g.push(smooth(lathe([[0.001, 0], [0.05, 0.03], [0.058, 0.14], [0.03, 0.25], [0.001, 0.28]], 9), k > 3 ? "#d89a24" : "#7aa83e", [x + cos(a + s) * 0.06, 0.08 + h * 0.5, z + sin(a + s) * 0.06], 1, k > 3 ? "#ffe06a" : "#b8dc70", DETAIL.none, [0, 0, 0.3 * cos(a + s) * -1]), folha([x + cos(a + s) * 0.075, 0.14 + h * 0.5, z + sin(a + s) * 0.075], [0.035, 0.11, 0.05], "#6a9a38", "#b4dc6e"));
      if (k >= 2) for (let q = 0; q < 4; q++) g.push(pc(cyl(0.006, 0.009, 0.2, 4), "#c8a050", [x + cos(q * 1.6) * 0.035, 0.16 + h, z + sin(q * 1.6) * 0.035], { tex: 0, top: "#f0d890", r: [sin(q * 1.6) * 0.3, 0, -cos(q * 1.6) * 0.3] }));
    } else if (id === "batata") {
      for (let q = 0; q < 5 + k * 2; q++) { const b = a + q * 2.4, d = 0.07 + (q % 3) * 0.06 * t * 1.6; g.push(folha([x + cos(b) * d, 0.13 + t * 0.16 + (q % 2) * 0.05, z + sin(b) * d], [0.1 * t + 0.03, 0.02, 0.07 * t + 0.02], "#3c6e30", "#86bc58", [0.2 * sin(b), -b, 0.25])); }
      if (k === 3) for (let q = 0; q < 3; q++) g.push(folha([x + cos(a + q * 2) * 0.1, 0.33, z + sin(a + q * 2) * 0.1], [0.032, 0.012, 0.032], "#e8e0f4", "#ffffff"));
      if (k > 3) for (let q = 0; q < 3; q++) g.push(folha([x + cos(a + q * 2.1) * 0.19, 0.12, z + sin(a + q * 2.1) * 0.19], [0.085, 0.06, 0.065], "#a87c46", "#e8c48a", [0, q, 0.2]));
    } else if (id === "cenoura") {
      f.push(placed(rosette(n + k * 7, CELL.fern, "lime", 6, 0.14 + k * 0.09, 0.34, 0.9), [x, 0.1, z], 1, a));
      if (k >= 3) g.push(smooth(lathe([[0.001, 0], [0.05, 0.02], [0.062, 0.08], [0.04, 0.13], [0.001, 0.135]], 10), "#d8641e", [x, k > 3 ? 0.08 : 0.03, z], k > 3 ? 1.35 : 1, "#ffae5a"));
    } else if (id === "repolho") {
      const R = 0.07 + k * 0.042; g.push(smooth(ball(R), k > 3 ? "#7eb45a" : "#5e9a48", [x, 0.1 + R * 0.7, z], [1, 0.85, 1], k > 3 ? "#d8f4a8" : "#a8d880"));
      for (let q = 0; q < 7; q++) { const b = a + (q / 7) * 6.283; g.push(folha([x + cos(b) * R * 1.05, 0.1 + R * 0.5, z + sin(b) * R * 1.05], [R * 0.62, 0.018, R * 0.6], "#3e7a40", "#8cc468", [0, -b, 0.62])); }
    } else if (id === "abobora") {
      if (n % 2 && k < 4) return;
      for (let q = 0; q < 3 + k; q++) { const b = a + q * 1.9, d = 0.12 + (q % 3) * 0.1 * t; g.push(folha([x + cos(b) * d, 0.16 + (q % 2) * 0.07, z + sin(b) * d], [0.1 * t + 0.04, 0.016, 0.1 * t + 0.04], "#3a6a2c", "#84b850", [0.15, -b, 0.1])); }
      if (k === 2 && n % 4 === 0) g.push(smooth(new THREE.ConeGeometry(0.07, 0.1, 6), "#e8a020", [x, 0.28, z], 1, "#ffe070", DETAIL.none, [PI, 0, 0]));
      if (k >= 3 && n % 2 === 0) { const R = k > 3 ? 0.2 : 0.11; for (let q = 0; q < 8; q++) g.push(folha([x + cos(q * 0.785) * R * 0.42, 0.08 + R * 0.72, z + sin(q * 0.785) * R * 0.42], [R * 0.62, R * 0.76, R * 0.5], k > 3 ? "#cc5c14" : "#8a9a34", k > 3 ? "#ffa848" : "#c8d468", [0, -q * 0.785, 0])); g.push(pc(cyl(0.018, 0.03, 0.1, 6), "#5a6a2a", [x, 0.1 + R * 1.45, z], { tex: 0, top: "#8aa04a", r: [0.2, 0, 0.2] })); }
    } else if (id === "cebola") {
      for (let q = 0; q < 5; q++) { const b = a + q * 1.256, h = 0.16 + k * 0.075; g.push(pc(cyl(0.006, 0.016, h, 5), "#3e7a3a", [x + cos(b) * 0.025, 0.1 + h / 2, z + sin(b) * 0.025], { tex: 0, top: "#9ad468", r: [sin(b) * 0.26, 0, -cos(b) * 0.26] })); }
      if (k >= 2) { const R = 0.04 + k * 0.022; g.push(smooth(lathe([[0.001, 0], [R * 0.7, R * 0.15], [R, R * 0.7], [R * 0.75, R * 1.3], [R * 0.2, R * 1.75], [0.001, R * 1.8]], 12), "#b8703a", [x, 0.07, z], 1, "#f0c890", DETAIL.none)); }
    } else if (id === "tomate") {
      const h = 0.34 + k * 0.17; g.push(mad(0.03, h + 0.2, 0.03, [x, 0.08 + (h + 0.2) / 2, z]), pc(cyl(0.012, 0.02, h, 5), "#4e7a34", [x + 0.035, 0.08 + h / 2, z], { tex: 0, top: "#86b850" }));
      for (let q = 0; q < 4 + k * 2; q++) { const b = a + q * 2.4, y = 0.16 + (h * q) / (4 + k * 2); g.push(folha([x + cos(b) * 0.1, y, z + sin(b) * 0.1], [0.085, 0.014, 0.05], "#35682c", "#82bc54", [0, -b, -0.25])); }
      if (k >= 3) for (let q = 0; q < 5; q++) { const b = a + q * 2.5, y = 0.2 + q * h * 0.16; g.push(smooth(ball(k > 3 ? 0.062 : 0.04), k > 3 ? "#c0281c" : "#7a9a34", [x + cos(b) * 0.1, y, z + sin(b) * 0.1], [1, 0.9, 1], k > 3 ? "#ff7a5a" : "#c0dc70", DETAIL.none)); }
    } else if (id === "feijao") {
      const h = 0.3 + k * 0.2; g.push(mad(0.028, h + 0.16, 0.028, [x, 0.08 + (h + 0.16) / 2, z]));
      for (let q = 0; q < 5 + k * 3; q++) { const b = a + q * 0.9, y = 0.12 + (h * q) / (5 + k * 3); g.push(folha([x + cos(b) * 0.065, y, z + sin(b) * 0.065], [0.06, 0.014, 0.05], "#3a7030", "#94cc5c", [0, -b, -0.3])); }
      if (k === 2) for (let q = 0; q < 3; q++) g.push(folha([x + cos(a + q * 2) * 0.09, 0.3 + q * 0.14, z + sin(a + q * 2) * 0.09], [0.024, 0.02, 0.024], "#c8a0e0", "#ffffff"));
      if (k >= 3) for (let q = 0; q < 6; q++) { const b = a + q * 2.2, y = 0.3 + q * h * 0.12; g.push(folha([x + cos(b) * 0.1, y, z + sin(b) * 0.1], [0.018, 0.1, 0.018], k > 3 ? "#b89a4a" : "#5a9a3a", k > 3 ? "#f0dc98" : "#b0e078", [0.15, -b, 0.15])); }
    } else if (id === "pimenta") {
      for (let q = 0; q < 6 + k * 3; q++) { const b = a + q * 2.4, d = 0.05 + (q % 3) * 0.055 * t; g.push(folha([x + cos(b) * d, 0.14 + t * 0.14 + (q % 4) * 0.06 * t, z + sin(b) * d], [0.075 * t + 0.03, 0.014, 0.045 * t + 0.012], "#2c5e2c", "#6eb04c", [0.1, -b, 0.15])); }
      if (k >= 3) for (let q = 0; q < 7; q++) { const b = a + q * 0.9, d = 0.12 + (q % 2) * 0.05; g.push(smooth(lathe([[0.001, 0], [0.012, 0.03], [0.022, 0.09], [0.016, 0.125], [0.001, 0.13]], 8), k > 3 ? "#c01818" : "#5a8a2c", [x + cos(b) * d, 0.2 + (q % 3) * 0.06, z + sin(b) * d], 1.15, k > 3 ? "#ff6a3a" : "#a8d860", DETAIL.none, [0.3 * sin(b), 0, 0.3])); }
    } else if (id === "uva") {
      const h = [0, 0.4, 0.7, 0.98, 0.98][k]; g.push(pc(cyl(0.02, 0.035, h, 6), "#5e4430", [x, 0.08 + h / 2, z], { tex: 0, top: "#8a6a48" }));
      for (let q = 0; q < 4 + k * 3; q++) { const s = q % 2 ? 1 : -1, y = k > 1 ? [0.55, 0.98][q % 4 > 1 ? 1 : 0] * (q % 4 > 1 && k < 3 ? 0.7 : 1) : 0.2 + q * 0.06; g.push(folha([x + (r() - 0.5) * 0.16, y + 0.05 + (r() - 0.5) * 0.08, z + s * (k > 1 ? (q / (4 + k * 3)) * 0.3 : 0.06)], [0.095, 0.018, 0.085], "#3e6e2e", "#96c458", [0.5 * s, r() * 6, 0.35])); }
      if (k >= 3) for (const [dx, dy, dz] of [[0.13, 0.56, 0.12], [-0.13, 0.72, -0.16], [0.13, 0.98, -0.1], [-0.12, 1.02, 0.2]] as const) for (let q = 0; q < 10; q++) { const c = q < 4 ? 0 : q < 7 ? 1 : q < 9 ? 2 : 3, e = [0.05, 0.036, 0.022, 0][c]; g.push(smooth(ball(0.044), k > 3 ? "#4a2068" : "#7a9a44", [x + dx + cos(q * 1.7) * e, dy - c * 0.062, z + dz + sin(q * 1.7) * e], 1, k > 3 ? "#b080e0" : "#c8e088", DETAIL.none)); }
    } else if (id === "melancia") {
      if (n % 2 && k < 4) return;
      for (let q = 0; q < 4 + k; q++) { const b = a + q * 1.7, d = 0.1 + (q % 3) * 0.11 * t; g.push(folha([x + cos(b) * d, 0.14 + (q % 2) * 0.05, z + sin(b) * d], [0.085 * t + 0.04, 0.014, 0.06 * t + 0.03], "#3a6e38", "#8cc064", [0.1, -b, 0.1])); }
      if (k >= 3 && n % 2 === 0) { const R = k > 3 ? 0.21 : 0.11; g.push(smooth(ball(R), "#2e6a2c", [x, 0.08 + R * 0.8, z], [1.25, 0.9, 1], "#5aa04a", DETAIL.none, [0, a, 0])); for (let q = 0; q < 7; q++) { const b = (q / 7) * 6.283; g.push(mv([folha([0, R * 0.82 + 0.08 + sin(b) * R * 0.86, cos(b) * R * 0.955], [R * 0.98, R * 0.1, R * 0.1], "#a8d078", "#e0f4b0")], x, z, a)[0]); } }
    } else {
      // ervas: a mesma touceira, na cor da faixa, e a flor quando amadurece
      const q = ["cru", "baixo", "medio", "frio", "alto", "topo"].indexOf(id.slice(5)), flor = ["#f4f0ff", "#c890e8", "#ffc04a", "#8ad8ff", "#e8f8ff", "#ffe88a"][q], pal = ["green", "funda", "orange", "breuAzul", "pinho", "gold"][q];
      f.push(placed(rosette(n + q * 20 + k, CELL.broad, pal, 5 + k, 0.13 + k * 0.05, 0.5, 0.8), [x, 0.09, z], 1, a));
      if (k > 3) g.push(pc(cyl(0.008, 0.012, 0.3, 5), "#5a8a3a", [x, 0.25, z], { tex: 0, top: "#9ac85a" }), ...Array.from({ length: 5 }, (_, j) => folha([x + cos(j * 1.256) * 0.035, 0.41, z + sin(j * 1.256) * 0.035], [0.03, 0.014, 0.022], flor, "#ffffff", [0, -j * 1.256, 0.3])), folha([x, 0.418, z], [0.016, 0.014, 0.016], "#d89a24", "#ffe070"));
    }
  });
  return { g, f };
}
// o canteiro: tábua em volta, terra afofada em três carreiras. Regada, fica escura
function canteiro(molhada: boolean, r: () => number): Geo[] {
  const t = molhada ? "#3e2818" : "#6e4a2e", tt = molhada ? "#5e4028" : "#a07448", g: Geo[] = [pc(box(1.86, 0.1, 1.86, 0.03), t, [0, 0.03, 0], { surf: SURF.terra ?? undefined, top: tt })];
  for (const x of PES.filter((_, i) => i % 3 === 0).map((p) => p[0])) for (let k = 0; k < 7; k++) g.push(smooth(ball(0.17), t, [x + (r() - 0.5) * 0.04, 0.06, -0.78 + k * 0.26], [0.95, 0.36 + r() * 0.1, 0.9], tt, DETAIL.none));
  for (const s of [-1, 1]) g.push(clara(2.02, 0.17, 0.08, [0, 0.07, s * 0.96], [0, 0, 0], s + 3), clara(0.08, 0.17, 1.9, [s * 0.97, 0.07, 0], [0, 0, 0], s + 5), ...[-1, 1].map((q) => mad(0.1, 0.24, 0.1, [s * 0.97, 0.1, q * 0.96])));
  return g;
}
const matagal = (r: () => number, n: number): Par => ({ g: Array.from({ length: 5 }, (_, k) => placed(boulder(n * 9 + k, 1, "#77736a", "#aea898", "#6a8a3c", 0.7), [(r() - 0.5) * 1.5, 0, (r() - 0.5) * 1.5], 0.16 + r() * 0.2, r() * 6)).concat([mv([pc(cyl(0.16, 0.22, 0.34, 9), "#5e4430", [0, 0.16, 0], { surf: SURF.madeira, top: "#c8a478" })], (r() - 0.5) * 0.9, (r() - 0.5) * 0.9)[0]]),
  f: [...Array.from({ length: 7 }, (_, k) => placed(standing(CELL.tall, 0.6, 0.6 + r() * 0.4, 3, "#4a6a2c", "#a4c05a", n * 3 + k), [(r() - 0.5) * 1.6, 0, (r() - 0.5) * 1.6], 1, r() * 6)), placed(bush(n + 3, "deep", null), [0.4 - r() * 0.8, 0, 0.3], 0.5, r() * 6)] });

// ------------------------------------------------------------------ as construções
function casaFora(n: number): { g: Geo[]; lamps: V3[]; smoke: V3 | null } {
  const h = n === 1 ? house({ w: 5.2, d: 4.2, h: 2.3, roof: "palha", walls: "reboco", color: "#e6d8b4", door: 0, chimney: [-1.6, -0.5], flowers: false, seed: 4, shutter: "#6a7a4a" })
    : n === 2 ? house({ w: 7, d: 4.8, roof: "telha", walls: "enxaimel", color: "#ecdfc0", door: 0, chimney: [2.2, -0.6], seed: 7, shutter: "#4d6a78", porch: { x: 0, w: 2.2, d: 0.7 }, doorColor: ["#7a3a2a", "#b8604a"] })
      : house({ w: 7, d: 4.8, floors: 2, h: 2.4, roof: "ardosia", walls: "enxaimel", color: "#f0e6cc", door: 0, chimney: [2.3, -0.6], dormers: [-1.7, 1.6], seed: 11, shutter: "#7a3a34", porch: { x: 0, w: 2.4, d: 0.7 }, doorColor: ["#2f4f6a", "#6a94b4"] });
  const cx = CASA.porta[0], z = CASA.z1 + 0.35 - (n === 1 ? 2.1 : 2.4), e: Geo[] = n === 1 ? [placed(woodpileGeo(3), [3.4, 0, 0.4], 0.9, 0.3), placed(barrelGeo(5), [-3.2, 0, 1.3], 1), placed(crateGeo(6), [-3.3, 0, 0.2], 1.1, 0.3)] : [placed(barrelGeo(5), [3.9, 0, 1.7], 0.95)];
  const mover = (l: V3): V3 => [l[0] + cx, l[1], l[2] + z];
  return { g: mv([...h.geo, ...e], cx, z), lamps: h.lamps.map(mover), smoke: h.smoke && mover(h.smoke) };
}
function poco(feito: boolean, r: () => number): Geo[] {
  const anel = (R: number, y: number, n: number, k: number): Geo[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * PI * 2 + y; return pedra((PI * 2 * R) / n - 0.02, 0.22, 0.24, [cos(a) * R, y, sin(a) * R], [0, -a + PI / 2, 0], "#857d74", "#b4aca0", i + k); });
  if (!feito) return [...anel(0.72, 0.1, 12, 1).filter((_, i) => i % 4), ...Array.from({ length: 6 }, (_, k) => placed(boulder(90 + k, 1, "#807a70", "#b0a89a", null, 0.7), [(r() - 0.5) * 1.5, 0, (r() - 0.5) * 1.5], 0.16 + r() * 0.1, r() * 6))];
  return [...[0.11, 0.33, 0.55].flatMap((y, k) => anel(0.76, y, 12, k * 5)), pc(new THREE.TorusGeometry(0.78, 0.1, 6, 24).rotateX(PI / 2), "#8d857a", [0, 0.7, 0], { surf: SURF.pedra, top: "#c0b8aa" }), chato(new THREE.CircleGeometry(0.66, 24).rotateX(-PI / 2), "#2a5a74", [0, 0.5, 0]), chato(new THREE.RingGeometry(0.3, 0.36, 20).rotateX(-PI / 2), "#8ac8e0", [0.1, 0.505, 0.06]),
    ...[-1, 1].map((s) => mad(0.13, 1.9, 0.13, [s * 0.86, 0.95, 0])), pau([0, 1.56, 0], 1.84, 0.07, [0, 0, PI / 2]), corda([[0.1, 1.5, 0.06], [0.1, 0.98, 0.06]], 0.02), smooth(lathe([[0.001, 0], [0.11, 0], [0.15, 0.24], [0.13, 0.24], [0.1, 0.03], [0.001, 0.03]], 12), "#7a5634", [0.1, 0.74, 0.06], 1, "#b08458", DETAIL.wood), ferro(new THREE.TorusGeometry(0.1, 0.018, 5, 12), [1.0, 1.56, 0], [0, PI / 2, 0]),
    ...[-1, 1].map((s) => pc(box(2.1, 0.07, 0.86, 0.02), "#873c30", [0, 2.06, s * 0.33], { surf: SURF.telha, top: "#c86a50", r: [s * 0.62, 0, 0] })), mad(2.16, 0.12, 0.12, [0, 2.3, 0])];
}
// moinho de vento: torre de pedra e reboco, chapéu de palha, e as quatro pás (que giram à parte)
function moinho(feito: boolean, r: () => number): { g: Geo[]; pas: Geo[] } {
  if (!feito) return { g: [...Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * PI * 2; return pedra(0.56, 0.3, 0.34, [cos(a) * 1.3, 0.14, sin(a) * 1.3], [0, -a + PI / 2, 0], "#857d74", "#b0a89c", i); }).filter((_, i) => i % 5), mad(2.6, 0.12, 0.16, [0.1, 0.34, 0.2], [0, 0.4, 0]), mad(2.2, 0.12, 0.16, [0, 0.46, -0.1], [0, -0.5, 0]), ...Array.from({ length: 5 }, (_, k) => placed(boulder(120 + k, 1, "#807a70", "#b0a89a", null, 0.7), [(r() - 0.5) * 2, 0, (r() - 0.5) * 2], 0.2, r() * 6))], pas: [] };
  const g: Geo[] = [pc(new THREE.CylinderGeometry(1.34, 1.5, 1.1, 20, 2), "#8d857a", [0, 0.55, 0], { surf: SURF.alvenaria, top: "#b4aa9c" }), pc(new THREE.CylinderGeometry(0.98, 1.3, 2.5, 20, 3), "#ddd0ae", [0, 2.3, 0], { surf: SURF.reboco, top: "#f6ecd0" }), ...[1.1, 3.52].map((y, k) => pc(new THREE.TorusGeometry(k ? 1.0 : 1.34, 0.07, 6, 28).rotateX(PI / 2), MD, [0, y, 0], { surf: SURF.madeira, top: MT })),
    pc(new THREE.ConeGeometry(1.32, 1.25, 20, 3), "#8f7a50", [0, 4.15, 0], { surf: SURF.palha, top: "#d0b880" }), smooth(ball(0.1), "#c39a45", [0, 4.84, 0], 1, "#ecca78"), ...Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * PI * 2 + 0.52; return mad(0.11, 2.5, 0.1, [cos(a) * 1.16, 2.3, sin(a) * 1.16], [sin(a) * 0.126, 0, -cos(a) * 0.126 * -1]); }),
    mad(0.92, 1.62, 0.1, [0, 0.82, 1.43]), clara(0.74, 1.46, 0.08, [0, 0.76, 1.5]), ferro(new THREE.TorusGeometry(0.06, 0.014, 5, 10), [0.24, 0.78, 1.55]), ...windowAt(0, 2.36, 1.14, { w: 0.5, h: 0.56, shutter: null, seed: 3 }), pau([0, 3.5, 1.1], 0.9, 0.09, [PI / 2, 0, 0]), ...mv([sack("#b8a67c", [0, 0, 0], 1), sack("#a8966c", [0.5, 0, 0.14], 0.9), sack("#c0ae84", [0.24, 0, 0.44], 0.8)], 1.3, 1.5), ...Array.from({ length: 3 }, (_, k) => pedra(1.1, 0.14, 0.3, [0, 0.07, 1.72 + k * 0.01], [0, 0, 0], "#8d857a", "#b4aa9c", k)).slice(0, 1)];
  const pas = [0, 1, 2, 3].flatMap((k) => { const p: Geo[] = [mad(0.1, 2.2, 0.08, [0, 1.16, 0]), ...[-0.02, 0.48].map((x) => clara(0.05, 1.7, 0.04, [x + 0.02, 1.34, 0.02])), ...Array.from({ length: 6 }, (_, j) => clara(0.52, 0.04, 0.035, [0.25, 0.55 + j * 0.32, 0.03])), pano(0.46, 1.62, 0.02, "#d8ccb0", [0.25, 1.34, 0.005], [0, 0.06, 0], "#fbf4e0")]; const m = new THREE.Matrix4().makeRotationZ((k * PI) / 2); p.forEach((q) => q.applyMatrix4(m)); return p; });
  pas.push(smooth(cyl(0.2, 0.2, 0.26, 12), MD, [0, 0, 0], 1, MT, DETAIL.wood, [PI / 2, 0, 0]), bronze(ball(0.1), [0, 0, 0.16]));
  return { g, pas };
}
// a casa por dentro: quem começa tem cama, mesa, fogão e baú; cada reforma troca o pobre pelo bom
function interior(n: number, bancada: boolean): { g: Geo[]; chamas: [number, number, number, number][] } {
  const g: Geo[] = [], rico = n > 1, M = MOVEIS, tinta = ["#7a6a4a", "#8a3a2c", "#2f4f6a"][n - 1], tintaT = ["#b8a67c", "#d06a50", "#6a9ac0"][n - 1];
  // tapete grande, uma cor por tamanho de casa
  g.push(pano(5.4, 0.02, 3.2, tinta, [23.5, 0.012, 22.2], [0, 0, 0], tintaT), ...[-1, 1].map((s) => pano(5.4, 0.022, 0.12, "#e8c878", [23.5, 0.014, 22.2 + s * 1.42])), ...(rico ? [-1, 1].map((s) => pano(0.12, 0.022, 2.96, "#e8c878", [23.5 + s * 2.5, 0.014, 22.2])) : []));
  // fogão de tijolo, com a boca acesa e a panela
  g.push(...mv([pc(box(1.9, 0.86, 0.9, 0.04), "#93503c", [0, 0.43, 0], { surf: SURF.tijolo, top: "#c07a5c" }), pedra(2.02, 0.12, 1.0, [0, 0.92, 0], [0, 0, 0], "#8d857a", "#c0b8aa"), chato(box(0.62, 0.44, 0.06, 0.01), "#1c1210", [-0.4, 0.36, 0.44]), pc(box(0.9, 1.6, 0.66, 0.04), "#85786a", [-0.4, 1.76, -0.12], { surf: SURF.alvenaria, top: "#b0a290" }), ferro(lathe([[0.001, 0], [0.16, 0.02], [0.21, 0.14], [0.19, 0.26], [0.2, 0.28], [0.17, 0.27], [0.001, 0.2]], 16), [0.5, 0.98, 0.05]), ferro(box(0.5, 0.03, 0.04, 0.01), [0.5, 1.26, 0.05]), ...(rico ? [pau([0.5, 1.9, -0.3], 1.0, 0.02, [0, 0, PI / 2]), ...[0.2, 0.5, 0.8].map((x, k) => bronze(new THREE.CylinderGeometry(0.11 - k * 0.015, 0.08, 0.05, 14), [x, 1.7, -0.3], [PI / 2, 0, 0]))] : [])], 18, 16.1));
  // baú: o armazém de casa
  g.push(...mv(bau(0, 0, 0), M.bau.x, 16.2, 0), ...(rico ? mv([crateGeo(4)], 30.1, 16.2, 0.2) : mv([barrelGeo(4)], 30.1, 16.2)), placed(crateGeo(9), [28, 0, 16.1], 1, 0.1));
  // mesa e bancos no meio
  g.push(...mv([clara(1.9, 0.1, 0.95, [0, 0.78, 0]), ...[[-0.8, -0.34], [0.8, -0.34], [-0.8, 0.34], [0.8, 0.34]].map(([x, z]) => mad(0.1, 0.74, 0.1, [x, 0.37, z])), ...(rico ? [pano(0.5, 0.012, 1.0, tinta, [0, 0.837, 0], [0, 0, 0], tintaT), pot("#8a4a34", [0, 0.84, 0], 0.5), folha([0, 1.14, 0], [0.12, 0.1, 0.12], "#b83a4a", "#ff9aa0")] : [pot("#9a6a44", [-0.3, 0.83, 0], 0.5)]), smooth(lathe([[0.001, 0], [0.07, 0], [0.13, 0.07], [0.12, 0.07], [0.06, 0.02], [0.001, 0.02]], 14), "#a8623e", [0.55, 0.83, 0.15], 1, "#e09a6a")], 23.5, 20));
  for (const [x, ry] of [[22.1, PI / 2], [24.9, -PI / 2]] as const) g.push(...mv([clara(0.44, 0.07, 0.42, [0, 0.46, 0]), ...[[-0.17, -0.16], [0.17, -0.16], [-0.17, 0.16], [0.17, 0.16]].map(([a, b]) => mad(0.06, 0.45, 0.06, [a, 0.22, b])), ...(rico ? [clara(0.44, 0.5, 0.05, [0, 0.8, -0.19])] : [])], x, 20, ry));
  // cama encostada na parede do oeste
  g.push(...mv([clara(1.5, 0.3, 2.3, [0, 0.24, 0]), mad(1.56, rico ? 1.05 : 0.7, 0.12, [0, rico ? 0.52 : 0.36, -1.16]), mad(1.56, 0.5, 0.1, [0, 0.28, 1.16]), pano(1.42, 0.2, 2.2, "#d8ccb0", [0, 0.46, 0], [0, 0, 0], "#fbf4e0"), pano(1.46, 0.14, 1.5, tinta, [0, 0.52, 0.36], [0, 0, 0], tintaT), pano(0.9, 0.16, 0.42, "#e8e0cc", [0, 0.62, -0.84], [0.1, 0, 0], "#ffffff"), ...(rico ? [pano(1.48, 0.15, 0.14, "#e8c878", [0, 0.525, -0.3])] : [])], 17.5, 22));
  g.push(...mv([clara(0.5, 0.5, 0.44, [0, 0.25, 0]), ...lantern(0, 0.5, 0)], 17.1, 25));
  // mesa de trabalho: pano, tesoura e vidro de boticário; ou só o canto vazio, com a tábua esperando
  g.push(...mv(bancada ? [clara(2.9, 0.1, 0.9, [0, 0.84, 0]), ...[-1.3, 0, 1.3].map((x) => mad(0.12, 0.8, 0.7, [x, 0.4, 0])), pano(0.8, 0.06, 0.5, "#6a4a7a", [-0.9, 0.92, 0], [0, 0.2, 0], "#a884c0"), smooth(cyl(0.09, 0.09, 0.7, 10), "#b8a06a", [-0.85, 0.98, -0.25], 1, "#e8d8a0", DETAIL.cloth, [0, 0, PI / 2]), ...[0.5, 0.75, 1.0].map((x, k) => smooth(lathe([[0.001, 0], [0.07, 0.01], [0.08, 0.1], [0.03, 0.16], [0.035, 0.2], [0.001, 0.2]], 12), ["#b83a3a", "#3a6ab8", "#4a9a4a"][k], [x, 0.89, -0.15], 1, ["#ff9a8a", "#9ac8ff", "#a8f09a"][k])), ferro(lathe([[0.001, 0], [0.1, 0.02], [0.13, 0.12], [0.11, 0.12], [0.001, 0.04]], 14), [0.8, 0.89, 0.2]), clara(2.9, 0.06, 0.3, [0, 1.6, -0.3]), ...[-1, -0.4, 0.3, 0.9].map((x, k) => pot(["#8a4a34", "#9a7a44", "#5a6a7a", "#8a5a6a"][k], [x, 1.63, -0.3], 0.5))] : [clara(1.8, 0.08, 0.34, [0, 0.05, 0.2], [0, 0.2, 0]), clara(1.7, 0.08, 0.3, [0.1, 0.13, 0.25], [0, 0.3, 0]), crateGeo(8)], 30.1, 21, -PI / 2));
  // parede do norte, entre as janelas; e o que só o casarão tem
  if (rico) g.push(...mv([mad(1.1, 2.0, 0.34, [0, 1.0, 0]), ...[0.35, 0.85, 1.35, 1.85].flatMap((y, k) => [clara(1.0, 0.05, 0.3, [0, y - 0.24, 0.06]), ...Array.from({ length: 7 }, (_, j) => pc(box(0.09, 0.28 + ((j * k) % 3) * 0.03, 0.2, 0.01), ["#7a2f2c", "#2f4f6a", "#4a6a3a", "#8a6a2c"][(j + k) % 4], [-0.38 + j * 0.125, y - 0.06, 0.1], { surf: SURF.pano, top: "#e8c878" }))])], 22, 15.95), ...mv([pot("#8a4a34", [0, 0, 0], 1.1), folha([0, 0.7, 0], [0.3, 0.34, 0.3], "#3e7a40", "#98cc6c")], 25, 16.1));
  else g.push(placed(barrelGeo(8), [22, 0, 16.1], 0.95), sack("#b8a67c", [25, 0, 16.1], 1));
  const chamas: [number, number, number, number][] = [[17.6, 0.34, 16.62, 0.5]];
  if (n > 2) { g.push(...mv([pano(1.5, 1.0, 0.04, "#2f4f6a", [0, 0, 0], [0, 0, 0], "#6a9ac0"), pano(1.5, 0.1, 0.05, "#e8c878", [0, 0.46, 0]), bronze(new THREE.TorusGeometry(0.2, 0.04, 8, 20), [0, 0.02, 0.04]), pau([0, 0.54, 0], 1.7, 0.03, [0, 0, PI / 2])], 30.42, 24.2, -PI / 2, 1.5), ...mv([pc(box(0.5, 0.9, 0.5, 0.03), "#8d857a", [0, 0.45, 0], { surf: SURF.pedra, top: "#c0b8aa" }), bronze(lathe([[0.001, 0], [0.1, 0], [0.05, 0.1], [0.14, 0.26], [0.17, 0.46], [0.15, 0.46], [0.001, 0.3]], 18), [0, 0.9, 0])], 30, 25)); }
  else g.push(...mv([crateGeo(3)], 30, 25, 0.3));
  return { g, chamas };
}

// do lado de fora: bosque em volta, moita e flor; e tufos de capim no quintal, longe das covas e do caminho
function fora(): THREE.BufferGeometry[] {
  const r = rng(77), f: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 34; k++) { const a = (k / 34) * 6.283 + (r() - 0.5) * 0.12, d = 20.5 + r() * 3; if (Math.abs(cos(a) * d) < 3.5 && sin(a) > 0) continue; f.push(placed(bush(k + 20, k % 3 ? "green" : "lime", k % 5 ? null : "#ffe08a"), [24 + cos(a) * d * 1.02, 0, 24 + sin(a) * d * 0.98], 0.7 + r() * 0.8, k)); }
  for (let k = 0; k < 90; k++) { const x = 11 + r() * 26, z = 18.5 + r() * 16; if (COVAS.some(([a, b]) => Math.abs(a + 0.5 - x) < 1.5 && Math.abs(b + 0.5 - z) < 1.5) || Math.abs(x - 23) < 1.3 || z < 20) continue; f.push(placed(standing(k % 9 ? CELL.grass : CELL.daisy, 0.42, 0.24 + r() * 0.14, 3, "#4e7434", k % 9 ? "#a8cc64" : "#ffffff", k), [x, 0, z], 1, r() * 6)); }
  for (let k = 0; k < 110; k++) { const a = r() * 6.283, d = 19.5 + r() * 9; f.push(placed(standing([CELL.tall, CELL.tall, CELL.mixed, CELL.poppy][k % 4], 0.6, 0.4 + r() * 0.35, 3, "#4e7434", k % 4 < 2 ? "#a8cc64" : "#ffffff", k + 200), [24 + cos(a) * d * 1.05, 0, 24 + sin(a) * d], 1, r() * 6)); }
  return f;
}
// árvores de fora da cerca: perto o bastante pra fechar a vista, sem tapar o quintal
const MATA: [number, number][] = Array.from({ length: 22 }, (_, k): [number, number] => { const a = (k / 22) * PI * 2 + 0.14; return [24 + cos(a) * (23 + (k % 3) * 2.6) * 1.06, 24 + sin(a) * (22 + (k % 4) * 2)]; }).filter(([x, z]) => !(z > 36 && Math.abs(x - 24) < 7));

// ------------------------------------------------------------------ o que vive na cena
export class Terreno {
  private g = new THREE.Group(); // o que é do dono, no chão em que se está
  private mat = animeMaterial({ vertexColors: true });
  private fol: THREE.Material;
  private rua: THREE.Object3D | null = null;
  private chaves: string[] = []; private partes: (THREE.Object3D | null)[] = [];
  private pas: THREE.Object3D | null = null; private fumo: V3 | null = null;
  private andar = -1; private t = 0;
  luzes: [number, number, number, number][] = []; // x, y, z, raio: lampiões e janelas da casa
  perto: { x: number; z: number } | null = null; // a porteira de Tresvias, quando está à vista
  constructor(private scene: THREE.Scene, private vfx: VFX) {
    const f = animeMaterial({ vertexColors: true, leaf: true }); f.map = floraAtlas(), f.alphaTest = 0.45, f.alphaToCoverage = true; this.fol = f;
    scene.add(this.g);
  }
  private obj(p: Par): THREE.Group {
    const q = new THREE.Group(), poe = (l: THREE.BufferGeometry[], m: THREE.Material) => { if (!l.length) return; const o = new THREE.Mesh(merge(l.map((k) => (k.index ? k.toNonIndexed() : k))), m); (o.castShadow = o.receiveShadow = true), q.add(o); };
    poe(p.g, this.mat), poe(p.f, this.fol); return q;
  }
  // troca uma parte só se ela mudou; a geometria velha sai da placa de vídeo
  private troca(i: number, chave: string, faz: () => THREE.Object3D | null) {
    if (this.chaves[i] === chave) return; this.larga(i); this.chaves[i] = chave;
    const o = faz(); this.partes[i] = o; if (o) this.g.add(o);
  }
  private larga(i: number) { const o = this.partes[i]; if (o) o.traverse((m) => (m as THREE.Mesh).geometry?.dispose()), this.g.remove(o); this.partes[i] = null; delete this.chaves[i]; }
  private limpa() { for (let i = 0; i < this.chaves.length; i++) this.larga(i); this.chaves = []; this.pas = null; this.fumo = null; this.luzes = []; }
  update(dt: number, f: Floor | null, v: TerraVista | null, agora: number, x: number, z: number, rua: boolean) {
    this.t += dt;
    const P = PORTAO_TERRA, perto = rua && Math.max(Math.abs(P.x - x), Math.abs(P.z - z)) < 34; this.perto = perto ? P : null;
    if (perto && !this.rua) { const q = this.obj({ g: [...porteira(), ...[-1, 1].flatMap((s) => cerca([s * 1.95, 0], [s * 3.6, 0], 7 + s))], f: [placed(standing(CELL.mixed, 0.5, 0.45, 3, "#5a7a34", "#ffffff", 4), [-2.9, 0, 0.5]), placed(standing(CELL.daisy, 0.5, 0.4, 3, "#5a7a34", "#ffffff", 5), [2.8, 0, 0.55])] }); q.position.set(P.x, 0, P.z), this.scene.add((this.rua = q)); }
    if (this.rua) this.rua.visible = perto;
    const meu = f?.name === TERRENO && !!v, andar = meu ? -f!.depth - 1 : -1;
    if (andar !== this.andar) this.limpa(), (this.andar = andar);
    this.g.visible = meu; if (!meu) return;
    this.g.position.set(f!.ox, 0, f!.oz);
    const t = v!.tem, casa = 1 + (t.casa ?? 0);
    if (andar === 1) return void this.troca(0, `dentro${casa}${t.bancada ?? 0}`, () => { const q = interior(casa, !!t.bancada); this.luzes = [[18, 0.6, 17.4, 4.5], [17.1, 0.9, 25, 3.2], ...(casa > 2 ? [[30, 1.6, 25, 2.5] as [number, number, number, number]] : [])]; return this.obj({ g: [...q.g, ...q.chamas.flatMap(([a, b, c, k]) => [pc(new THREE.ConeGeometry(0.1 * k * 2, 0.4 * k * 1.6, 7), "#ff9a2a", [a, b, c], { tex: 0, top: "#ffe88a", vary: 0 })])], f: [] }); });
    this.troca(0, `casa${casa}`, () => { const q = casaFora(casa); (this.fumo = q.smoke), (this.casaL = q.lamps.slice(0, 5)); return this.obj({ g: q.g, f: casa > 1 ? [placed(bush(5, "green", "#e86a7a"), [10.6, 0, 18.1], 0.55), placed(bush(6, "green", "#ffe08a"), [18.3, 0, 18], 0.5)] : [] }); });
    this.troca(1, `poco${t.poco ?? 0}`, () => { const q = this.obj({ g: poco(!!t.poco, rng(5)), f: [] }); q.position.set(21.5, 0, 14.5); return q; });
    this.troca(2, `moinho${t.moinho ?? 0}`, () => { const q = moinho(!!t.moinho, rng(6)), o = this.obj({ g: q.g, f: [] }); o.position.set(32, 0, 14); if (q.pas.length) { const m = this.obj({ g: q.pas, f: [] }); m.position.set(0, 3.5, 1.55), o.add((this.pas = m)); } return o; });
    this.troca(3, "arvores", () => this.obj([...ARVORES_T, ...MATA.map(([a, b], k): [number, number, number] => [a, b, k + 6])].reduce<Par>((s, [a, b, n]) => { const p = n % 2 ? oak(n + 3, "green") : birch(n + 4, "lime"); if (p.wood) s.g.push(p.wood.translate(a, 0, b)); s.f.push(p.leaves.translate(a, 0, b)); return s; }, { g: [], f: fora() })));
    this.troca(4, `flores${t.flores ?? 0}`, () => (t.flores ? this.obj({ g: [], f: Array.from({ length: 40 }, (_, k) => { const lado = k % 4, s = (k >> 2) / 10, a = Q.x0 - 0.2, b = Q.x1 + 0.2, c = Q.z0 - 0.3; return placed(standing([CELL.daisy, CELL.poppy, CELL.lavender, CELL.mixed][(k * 7) % 4], 0.55, 0.42, 3, "#5a7a34", "#ffffff", k), lado === 0 ? [a, 0, 19 + s * 14] : lado === 1 ? [b, 0, 17 + s * 16] : lado === 2 ? [19.5 + s * 11, 0, c] : [11 + s * 7.6, 0, 18 + (k % 3) * 0.1], 1, k); }) }) : null));
    const LP: [number, number][] = [[21.2, 34.9], [26.8, 32.2], [18.6, 18.6]];
    this.troca(5, `lampioes${t.lampioes ?? 0}`, () => (t.lampioes ? this.obj({ g: LP.map(([a, b], k) => placed(lampPostGeo(), [a, 0, b], 0.92, k === 1 ? PI : 0)), f: [] }) : null));
    this.troca(6, `espantalho${t.espantalho ?? 0}`, () => (t.espantalho ? this.obj({ g: [placed(scarecrowGeo(), [27, 0, 24], 1, 0.15)], f: [placed(standing(CELL.tall, 0.5, 0.4, 3, "#5a7a34", "#b8cc6a", 3), [27, 0, 24.1])] }) : null));
    this.luzes = [...this.casaL.map((l): [number, number, number, number] => [l[0], l[1], l[2], 2.6]), ...(t.lampioes ? LP.map(([a, b], k): [number, number, number, number] => [a + (k === 1 ? -0.46 : 0.46), 1.95, b, 4.2]) : [])];
    v!.covas.forEach((c, i) => {
      const k = c && c.c !== "mato" ? Math.min(4, Math.floor(cresceu(c, agora) * 4 + 1e-6)) : 0, seca = !!c && querAgua(c, agora);
      this.troca(10 + i, c ? `${c.c}${k}${seca || !c.r}${i}${c.v ? "v" : ""}` : "vazia", () => { const r = rng(i * 31 + 7), q = c?.c === "mato" ? matagal(r, i + 1) : c ? pes(c.c, k, r, !!c.v) : { g: [], f: [] }; if (c?.c !== "mato") q.g.unshift(...canteiro(!!c && !seca && c.r > 0, r)); const o = this.obj(q); o.position.set(COVAS[i][0] + 0.5, 0, COVAS[i][1] + 0.5); return o; });
    });
    for (let i = 10 + v!.covas.length; i < 22; i++) if (this.chaves[i]) this.larga(i);
    if (this.pas) this.pas.rotation.z = this.t * 0.55;
    // fumaça da chaminé, e brilho do que está pronto
    if (this.fumo && Math.random() < dt * 5) this.vfx.puff({ pos: new THREE.Vector3(f!.ox + this.fumo[0], this.fumo[1], f!.oz + this.fumo[2]), vel: new THREE.Vector3(0.15, 0.6, 0), color: "#d8d4cc", color2: "#a8a49c", life: 2.4, size: 9 });
    v!.covas.forEach((c: Cova | null, i) => { if (c && pronta(c, agora) && Math.random() < dt * 2.2) this.vfx.spark({ pos: new THREE.Vector3(f!.ox + COVAS[i][0] + Math.random() * 1.6 - 0.3, 0.3 + Math.random() * 0.6, f!.oz + COVAS[i][1] + Math.random() * 1.6 - 0.3), vel: new THREE.Vector3(0, 0.35, 0), color: "#ffffff", color2: "#ffe08a", life: 1.1, size: 3 }); });
  }
  private casaL: V3[] = [];
  // água caindo na cova
  agua(i: number) { const f = FLOORS.find((q) => q.name === TERRENO)!, c = COVAS[i]; for (let k = 0; k < 26; k++) this.vfx.spark({ pos: new THREE.Vector3(f.ox + c[0] + 0.5 + (Math.random() - 0.5) * 1.5, 0.9 + Math.random() * 0.5, f.oz + c[1] + 0.5 + (Math.random() - 0.5) * 1.5), vel: new THREE.Vector3(0, -1.6, 0), color: "#d8f4ff", color2: "#4aa0d8", life: 0.5, size: 3.2 }); }
}

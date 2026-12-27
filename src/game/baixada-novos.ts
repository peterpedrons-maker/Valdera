import * as THREE from "three";
import { abobora, casa, corvo, cova, lampiao, lapide, pa, pano, ruina } from "./baixada-marcos";
import { DETAIL } from "./detail";
import { add, barraca, caixas, caveira, cerca, fogo, mv, osso, pau, pedra, placa, sombra, viga } from "./estrada-marcos";
import { CELL, deadTree, placed, standing } from "./flora";
import { C, arch, drum, pc, wall } from "./kit";
import { casaCaida, matacao, meda, poco, sacos, telheiro, toco } from "./obras";
import { lampPostGeo, rng, scarecrowGeo, woodpileGeo } from "./props";
import { SURF } from "./surface";
import { type Site, add as addW, ball, box, carroca, cyl, den, smooth } from "./village";
import { BZ, NOVOS_B as N, baixadaX, noCaminho } from "../sim/data/baixada";

// Os lugares que nasceram com a Baixada grande. Cada um explica por que está ali (textos em sim/data/notas.ts).
type Geo = THREE.BufferGeometry;
type V3 = [number, number, number];
const LINHO = "#cfc6b4", LINHOT = "#ece6d8", LUTO = "#4a4450", BR = "#d8d0c0", BRT = "#f4eee0";
const chato = (g: Geo, c: string, p: V3, r: V3 = [0, 0, 0]) => pc(g, c, p, { tex: 0, top: c, vary: 0, r });
// caixão de tábua, fechado ou esperando tampa
const caixao = (x: number, z: number, ry: number, k = 1, aberto = false, y = 0): Geo[] => mv([pc(box(0.8 * k, 0.5 * k, 2 * k, 0.04), "#7a5a3a", [0, 0.26 * k, 0], { surf: SURF.madeira, top: "#a07a50" }), aberto ? chato(box(0.62 * k, 0.02, 1.8 * k), "#1a1410", [0, 0.52 * k, 0]) : viga(0.12 * k, 0.05, 1.5 * k, [0, 0.54 * k, 0], [0, 0, 0], "#5a4028", "#7a5a3a"), ...(aberto ? [viga(0.8 * k, 0.07, 2 * k, [0.75 * k, 0.2 * k, 0.1], [0, 0.1, 0.9], "#7a5a3a", "#a07a50")] : [viga(0.5 * k, 0.05, 0.1, [0, 0.55 * k, -0.4 * k], [0, 0, 0], "#5a4028", "#7a5a3a")])], x, z, ry, y);

function pombal(S: Site) {
  const [x, z] = N.pombal, p: Geo[] = [];
  // torre de pombal: buraco em fileira, e um corvo em cada três
  p.push(drum(1.9, 1.8, 4.2, 20, SURF.reboco, "#b8ab94", "#d8ccb4", [0, 0, -3]), smooth(new THREE.ConeGeometry(2.4, 1.6, 20), "#6b4a3a", [0, 5, -3], 1, "#94684e", DETAIL.none), chato(arch(0.9, 1.7, 0.1), "#1a1410", [0, 0, -1.22]));
  for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const a = -1.3 + i * 0.33; p.push(chato(box(0.24, 0.26, 0.08), "#1a1410", [Math.sin(a) * 1.86, 2.2 + j * 0.62, -3 + Math.cos(a) * 1.86], [0, a, 0])); if ((i + j) % 4 === 0) p.push(...corvo(Math.sin(a) * 2.05, 2.05 + j * 0.62, -3 + Math.cos(a) * 2.05, a, 0.8)); }
  p.push(viga(1.8, 0.4, 0.5, [4, 0.25, 0.6], [0, 0.2, 0], "#6b5238", "#8d7050")); const r = rng(601); for (let i = 0; i < 14; i++) p.push(smooth(ball(0.07), "#e8e4dc", [(r() - 0.5) * 12, 0.03, (r() - 0.3) * 8], [2.4, 0.2, 0.7], "#ffffff"));
  add(S, p, x, z), sombra(S, x, z - 3, 3.4, 0.8), S.block(x, z - 3 + BZ, 1.9);
}
function cera(S: Site) {
  const [x, z] = N.cera, p = casaCaida(S, BZ, x - 1, z - 4, 8, 6, { seed: 611, h: 2.6, resto: 0.75, vigas: 2 });
  // o tacho que ficou no fogo e a vara de mergulhar pavio, com doze velas penduradas
  p.push(drum(1, 0.9, 0.7, 16, SURF.alvenaria, "#7a7064", "#a0947f", [x + 5.6, 0, z + 0.4]), smooth(cyl(0.86, 0.6, 0.6, 16), C.iron, [x + 5.6, 0.95, z + 0.4], 1, C.ironT, DETAIL.metal), chato(cyl(0.78, 0.78, 0.03, 16), "#e8dcb8", [x + 5.6, 1.24, z + 0.4]));
  for (const s of [-1, 1]) p.push(pau([x - 5.6 + s * 1.5, 0.95, z + 2.6], 1.9, 0.07)); p.push(viga(3.2, 0.07, 0.07, [x - 5.6, 1.86, z + 2.6]));
  for (let i = 0; i < 12; i++) p.push(smooth(cyl(0.045, 0.055, 0.6 + (i % 3) * 0.12, 7), "#e8dcc0", [x - 7 + i * 0.26, 1.5, z + 2.6], 1, "#fff6dc", DETAIL.none));
  for (let i = 0; i < 7; i++) p.push(smooth(new THREE.SphereGeometry(0.5, 10, 5, 0, 6.28, 0, 1.571), "#857a5e", [x + 2 + Math.cos(i * 2.2) * 3.4, -0.02, z + 3 + Math.sin(i * 1.7) * 2], [1.2 + (i % 3) * 0.4, 0.22, 1], "#b8ac88", DETAIL.none));
  add(S, p), sombra(S, x + 5.6, z + 0.4, 1.8), S.flame([x + 5.6, 0.4, z + 1.5 + BZ], 0.7, 3);
}
function mortalha(S: Site) {
  const [x, z] = N.mortalha, p = casaCaida(S, BZ, x, z - 5, 9, 5, { seed: 621, h: 2.7, resto: 0.8, vigas: 2 }), r = rng(622);
  // tear com pano pela metade, e os lençóis que saíram da medida: noventa e sete
  p.push(viga(0.14, 1.9, 0.14, [x + 5, 0.95, z + 0.2]), viga(0.14, 1.9, 0.14, [x + 7.2, 0.95, z + 0.2]), viga(2.4, 0.16, 0.16, [x + 6.1, 1.8, z + 0.2]), viga(2.4, 0.16, 0.16, [x + 6.1, 0.5, z + 0.9]), pano(1.9, 1.2, 0.04, LINHO, [x + 6.1, 1.2, z + 0.5], [0.5, 0, 0], LINHOT));
  for (let k = 0; k < 3; k++) { for (const s of [-1, 1]) p.push(pau([x - 5 + s * 3.2, 1.2, z + 1 + k * 2], 2.4, 0.08)); p.push(viga(6.6, 0.04, 0.04, [x - 5, 2.3, z + 1 + k * 2])); for (let i = 0; i < 4; i++) if (r() < 0.8) p.push(pano(1.2, 1.7, 0.04, LINHO, [x - 7.3 + i * 1.5, 1.45, z + 1 + k * 2], [0.03, 0, (r() - 0.5) * 0.1], LINHOT)); }
  p.push(...[0, 1, 2, 3].map((i) => pano(0.9, 0.16, 0.6, i % 2 ? LINHO : "#beb4a0", [x + 3, 0.1 + i * 0.16, z + 3.4], [0, 0.1 * i, 0], LINHOT)));
  add(S, p), sombra(S, x + 6.1, z + 0.5, 1.8);
}
function horta(S: Site) {
  const [x, z] = N.horta, p: Geo[] = [], r = rng(631), lv: Geo[] = [];
  for (let i = 0; i < 16; i++) p.push(...abobora(-9 + r() * 18, -8.6 + r() * 7, 0.7 + r() * 0.8, i));
  // canteiro com tabuleta, almofariz do tamanho de uma tina e o alambique frio
  for (const k of [0, 2]) { p.push(viga(6, 0.26, 1.1, [-4, 0.1, 2 + k], [0, 0, 0], "#4e3a2a", "#6a5240")); for (let i = 0; i < 7; i++) lv.push(placed(standing([CELL.lavender, CELL.fern, CELL.poppy][i % 3], 0.6, 0.55, 2, "#d0d0c0", "#ffffff", i), [-6.6 + i * 0.86, 0.2, 2 + k], 1, i)); }
  p.push(drum(0.7, 0.55, 0.8, 14, SURF.pedra, "#7c746a", "#a69c8e", [3, 0, 2]), pau([3.2, 1.1, 2], 1.2, 0.07, [0, 0, -0.4]), smooth(ball(0.55), "#8a5a34", [6, 0.8, 2.6], [1, 1.1, 1], "#c88a54", DETAIL.metal), smooth(cyl(0.12, 0.2, 0.7, 10), "#8a5a34", [6, 1.6, 2.6], 1, "#c88a54", DETAIL.metal), smooth(cyl(0.05, 0.05, 1.4, 8), "#8a5a34", [6.6, 1.7, 2.6], 1, "#c88a54", DETAIL.metal, [0, 0, 1.1]));
  add(S, p, x, z), addW(S, lv, x, z + BZ, 0, S.leaf).castShadow = false, sombra(S, x + 6, z + 2.6, 1.4);
}
function lavadeiras(S: Site) {
  const [x, z] = N.lavadeiras, p: Geo[] = [...poco(S, BZ, x, z - 4, "lasca", true)];
  for (const [dx, dz, ry] of [[-4, -3, 0.2], [4.4, -2.6, -0.3], [-3, 2, 0.1]] as const) p.push(viga(2, 0.5, 0.9, [x + dx, 0.3, z + dz], [0, ry, 0], "#6b5238", "#8d7050"), viga(0.8, 0.08, 0.7, [x + dx + 0.5, 0.66, z + dz + 0.1], [0.5, ry, 0], "#8a6a48", "#b0906a"));
  for (const s of [-1, 1]) p.push(pau([x + 3 + s * 3.4, 1.1, z + 4], 2.2, 0.08)); p.push(viga(7, 0.04, 0.04, [x + 3, 2.1, z + 4]));
  for (let i = 0; i < 5; i++) p.push(pano(0.8, 1.0 + (i % 2) * 0.3, 0.04, ["#7a6a78", BR, "#6a7a80", "#8a7a5a", BR][i], [x + 0.4 + i * 1.3, 1.5, z + 4], [0, 0, 0.03], BRT));
  p.push(...sacos(x - 6, z + 4, 3, "#8a8272"));
  add(S, p);
}
function barranco(S: Site) {
  const [x, z] = N.barranco, p: Geo[] = [], r = rng(641);
  den(S, x - 5, z - 5 + BZ, 0.4, 1, 642, false), den(S, x + 4, z - 6.4 + BZ, -0.2, 0.9, 643, false);
  for (const [dx, dz] of [[-6, 3], [1, 1.4], [6, 3.6]] as const) p.push(smooth(new THREE.SphereGeometry(1, 14, 6, 0, 6.283, 0, 1.571), "#4e3a2a", [dx, -0.1, dz], [1.5, 0.5, 1.3], "#6e5640"), chato(cyl(0.4, 0.4, 0.04, 14), "#0f0b09", [dx + 0.4, 0.4, dz + 0.5], [0.5, 0, 0])), sombra(S, x + dx, z + dz, 1.8);
  // cavaram onde a terra era mais fofa: a de cima da cova
  p.push(...lapide(-2, 5.4, 3, r), ...lapide(3, 6, 1, r), ...caixao(3.4, 4.2, 0.5, 0.9, true, -0.24)); for (let i = 0; i < 5; i++) p.push(...osso((r() - 0.5) * 9, 2 + r() * 4, r() * 6));
  add(S, p, x, z), add(S, [placed(deadTree(2), [0, 0, 0], 1.3)], x + 8.6, z - 1), sombra(S, x + 8.6, z - 1, 1.6);
}
function caixoes(S: Site) {
  const [x, z] = N.caixoes, p: Geo[] = [...telheiro(x - 2, z - 5, 9, 4, "lasca", 65, 2.8, 0.24)];
  p.push(...caixao(x - 5, z - 5.4, 0, 1), ...caixao(x - 5, z - 5.4, 0, 0.95, false, 0.56), ...caixao(x - 3.6, z - 5.2, 0.1, 1), ...caixao(x - 2.2, z - 5.3, 0, 0.62), ...caixao(x - 1.2, z - 5.3, 0, 0.62), ...caixao(x + 1, z - 4.8, 1.5, 1, true));
  // a bancada, o metro na parede e a madeira que sobrou
  p.push(viga(3.2, 0.14, 1, [x + 5, 0.86, z - 2]), ...[-1.3, 1.3].map((d) => viga(0.14, 0.8, 0.8, [x + 5 + d, 0.42, z - 2])), pc(box(0.9, 0.05, 0.24, 0.01), C.iron, [x + 4.8, 0.97, z - 2.1], { surf: SURF.ferro, r: [0, 0.4, 0] }), ...mv([placed(woodpileGeo(66), [0, 0, 0], 1.2)], x + 8, z - 5.4, 0.3), ...Array.from({ length: 7 }, (_, i) => viga(3.4, 0.07, 0.34, [x - 7.4 + (i % 2) * 0.1, 0.06 + i * 0.08, z + 2.6], [0, 0.06 * (i % 3), 0], "#8a6a48", "#b0906a", i)));
  add(S, p), sombra(S, x - 2, z - 5, 5.6, 0.8), add(S, carroca(false), x + 5, z + 4.4, 0.2), add(S, [...caixao(0, 0, Math.PI / 2, 0.95, false, 0.95)], x + 4.6, z + 4.4), sombra(S, x + 5, z + 4.4, 3);
}
function paletos(S: Site) {
  const [x, z] = N.paletos, p: Geo[] = [], r = rng(651);
  // vinte e um postes em fila, cada um com a roupa de um: chapéu, vestido, farda de criança
  for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { const X = -12 + i * 4, Z = -6 + j * 5.4; if (noCaminho(x + X, z + Z + BZ, 0.9)) continue; if (r() < 0.32) { p.push(pau([X, 0.9, Z], 1.8, 0.07, [0, 0, (r() - 0.5) * 0.3]), viga(1.2, 0.08, 0.08, [X, 1.35, Z], [0, 0, 0.1])); continue; } p.push(...mv([scarecrowGeo()], X, Z, (r() - 0.5) * 0.6)); if (r() < 0.4) p.push(...corvo(X + 0.6, 1.5, Z, r() * 6, 0.9)); }
  add(S, p, x, z);
}
function coro(S: Site) {
  const [x, z] = N.coro, p: Geo[] = [];
  // três degraus em meia-lua, estante de partitura e o banco de quem regia
  for (let k = 0; k < 3; k++) for (let i = 0; i < 9 + k; i++) { const a = Math.PI * (1.08 + (0.84 * i) / (8 + k)), R = 4.6 + k * 1.2; p.push(pedra(1.5, 0.35 + k * 0.32, 1.1, [Math.cos(a) * R, 0.16 + k * 0.16, -1 + Math.sin(a) * R * 0.8], [0, -a + Math.PI / 2, 0], i + k * 9)); }
  p.push(pau([0, 0.75, 1.2], 1.5, 0.05), pc(box(0.8, 0.55, 0.05), "#6a4a30", [0, 1.55, 1.25], { surf: SURF.madeira, top: "#94704a", r: [-0.4, 0, 0] }), pc(box(0.62, 0.4, 0.02), BR, [0, 1.58, 1.3], { tex: 0, r: [-0.4, 0, 0], top: BRT }));
  for (const [dx, dz] of [[-6.4, 1.6], [6.4, 1.6], [-3, -5.8], [3, -5.8]] as const) p.push(smooth(cyl(0.05, 0.16, 1.5, 9), C.iron, [dx, 0.75, dz], 1, C.ironT, DETAIL.metal), smooth(cyl(0.09, 0.1, 0.5, 9), "#e8dcc0", [dx, 1.7, dz], 1, "#fff6dc", DETAIL.none));
  add(S, p, x, z), sombra(S, x, z - 3, 5.4, 0.55); for (const [dx, dz] of [[-6.4, 1.6], [6.4, 1.6]] as const) S.flame([x + dx, 2.05, z + dz + BZ], 0.4, 5);
}
function ossario(S: Site) {
  const [x, z] = N.ossario, p: Geo[] = [], r = rng(661);
  // parede de nicho: caveira por fileira, sem nome, na ordem em que chegaram
  p.push(wall(13, 3, 1, SURF.cantaria, "#7d766c", "#aaa292", [0, 1.5, -5], 0.05), ...[-1, 1].map((s) => wall(1, 2.6, 5, SURF.cantaria, "#7d766c", "#aaa292", [s * 6.5, 1.3, -2.6], 0.05)));
  for (let j = 0; j < 3; j++) for (let i = 0; i < 15; i++) { const X = -5.6 + i * 0.8, Y = 0.45 + j * 0.86; p.push(chato(box(0.6, 0.62, 0.06), "#1a1613", [X, Y + 0.2, -4.47])); if (r() < 0.82) p.push(...caveira(0, 0, (r() - 0.5) * 0.5, 0.85).map((g) => g.translate(X, Y, -4.36))); }
  for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = r() * 1.8; p.push(...osso(3.6 + Math.cos(a) * d, 1.4 + Math.sin(a) * d * 0.7, r() * 6, 1).map((g) => g.translate(0, Math.max(0, 0.7 - d * 0.4) * r(), 0))); }
  p.push(...pa(-3.6, 1, 0.4), ...caixao(-5, 3, 0.3, 1, true));
  add(S, p, x, z), sombra(S, x, z - 4.6, 7, 0.75), sombra(S, x + 3.6, z + 1.4, 2.4);
}
function breu(S: Site) {
  const [x, z] = N.breu, p: Geo[] = [], r = rng(671);
  // divisa: a última cerca da Baixada, com o tronco dos pinheiros começando do outro lado
  den(S, x + 3, z - 7 + BZ, -0.2, 1.4, 672, true);
  for (const [dx, dz, k] of [[-8, -4, 1.7], [9, 1, 1.5], [-6, 6, 1.3]] as const) p.push(placed(deadTree(3), [dx, 0, dz], k, dx)), sombra(S, x + dx, z + dz, 1.7);
  for (let i = 0; i < 12; i++) p.push(...osso((r() - 0.5) * 13, -1 + r() * 7, r() * 6, 1.1)); p.push(toco(-2, 3, 1.4, 7), toco(1, 5.4, 1.2, 8), ...caveira(4.6, 2, 0.4, 1.4));
  add(S, p, x, z); const q: Geo[] = []; cerca(q, S, [[x - 13, z - 9], [x - 4, z - 11], [x + 6, z - 12]], 67, 0.4); add(S, q);
}
function carretas(S: Site) {
  const [x, z] = N.carretas, p: Geo[] = [], r = rng(681);
  // três carretas em fila, com o que levavam. A fila andava sempre pro mesmo lado
  for (const [dx, dz, ry] of [[-7, -3, 0.1], [0, -4.4, -0.1], [7, -3, 0.2]] as const) { add(S, carroca(false), x + dx, z + dz, ry), sombra(S, x + dx, z + dz, 3); p.push(...mv([...caixao(0, 0, Math.PI / 2, 0.9, false, 0.92), ...(dx ? [pano(1.4, 0.14, 0.9, LINHO, [0.3, 1.5, 0.1], [0, 0.4, 0.05], LINHOT)] : [])], dx - 0.4, dz, ry)); }
  // a tina de cal, com a pá em pé
  p.push(drum(1, 0.9, 0.6, 16, SURF.madeira, "#6b4a30", "#8a6442", [1, 0, 2.6]), chato(cyl(0.88, 0.88, 0.03, 16), "#f0ece2", [1, 0.52, 2.6]), ...pa(1.2, 2.6, 0.3, 0.4)); for (let i = 0; i < 9; i++) p.push(chato(cyl(1, 1, 0.012, 12), "#a39d90", [(r() - 0.5) * 14, 0.03, 1 + r() * 5]).scale(1, 1, 1));
  p.push(...sacos(-4.6, 3, 5, "#e0dace")); add(S, p, x, z);
}
function canil(S: Site) {
  const [x, z] = N.canil, p: Geo[] = [], r = rng(691);
  for (let i = 0; i < 5; i++) { const X = -8 + i * 4; p.push(...mv([viga(1.9, 1.1, 0.12, [0, 0.55, -0.9]), viga(0.12, 1.1, 1.8, [-0.9, 0.55, 0]), viga(0.12, 1.1, 1.8, [0.9, 0.55, 0]), viga(2.2, 0.12, 2.2, [0, 1.2, 0], [0.1, 0, 0], "#5a4a3e", "#7a6858"), chato(box(0.8, 0.8, 0.05), "#120e0c", [0, 0.42, 0.9])], X, -5, (r() - 0.5) * 0.2), pau([X + 0.3, 0.4, -2.4], 0.9, 0.08)), sombra(S, x + X, z - 5, 1.8); for (let k = 0; k < 6; k++) p.push(smooth(new THREE.TorusGeometry(0.08, 0.024, 5, 8), C.iron, [X + 0.4 + k * 0.12, 0.05, -2.3 + k * 0.14], 1, C.ironT, DETAIL.metal, [k % 2 ? 1.57 : 0.3, 0, 0.6])); }
  // ele cavou uma pra cada cão também, do tamanho certo
  for (let i = 0; i < 4; i++) p.push(...cova(-6 + i * 4, 2, r, i < 1)); for (let i = 0; i < 18; i++) p.push(...osso((r() - 0.5) * 18, 0.5 + r() * 6, r() * 6));
  add(S, p, x, z), lampiao(S, x + 10, z - 1, false);
}
function estatuas(S: Site) {
  const [x, z] = N.estatuas, p: Geo[] = [], r = rng(701);
  // o pátio do lapidário: anjo encomendado e nunca buscado
  for (const [dx, dz, t, asa] of [[-7, -4, 0, 1], [-2.4, -6, 0.04, 0], [3, -5.4, -0.05, 1], [7.6, -3, 0.2, 1], [-6, 3.6, 0, 0]] as const) {
    p.push(...mv([pedra(1.2, 0.5, 1.2, [0, 0.22, 0], [0, 0, 0], 3), pc(cyl(0.24, 0.42, 1.5, 12), "#8a857c", [0, 1.2, 0], { surf: SURF.pedra, top: "#c0bab0" }), pc(box(0.8, 0.5, 0.45, 0.14), "#8a857c", [0, 2.05, 0], { surf: SURF.pedra, top: "#c0bab0" }), smooth(ball(0.24), "#8a857c", [0, 2.5, 0.05], 1, "#c0bab0"), ...(asa ? [-1, 1].map((s) => pc(box(0.75, 1.1, 0.1, 0.05), "#8a857c", [s * 0.6, 2.2, -0.26], { surf: SURF.pedra, top: "#c0bab0", r: [0, 0, s * -0.4] })) : [])], dx, dz, t * 6, 0, 0, t)), sombra(S, x + dx, z + dz, 1.5);
  }
  for (let i = 0; i < 6; i++) p.push(...lapide(1 + (i % 3) * 1.7, 2 + Math.floor(i / 3) * 2, 2 + i, r)); p.push(pedra(1.7, 0.9, 1.1, [-1.6, 0.45, 1.4], [0, 0.2, 0], 5), smooth(ball(0.26), "#8a857c", [-1.6, 1.05, 1.4], 1, "#c0bab0"));
  add(S, p, x, z);
}
// ---- Estrada dos Anjos: a encomenda de Altamonte, pronta pra sair há anos
function anjos(S: Site) {
  const x = 268, z = -354, p: Geo[] = [];
  for (const s of [-1, 1]) {
    const c = s * 0.62;
    p.push(...mv([pc(cyl(0.24, 0.42, 1.5, 12), "#a8a296", [0, 0, 0], { surf: SURF.pedra, top: "#e0dace" }), pc(box(0.8, 0.5, 0.45, 0.14), "#a8a296", [0, 0.85, 0], { surf: SURF.pedra, top: "#e0dace" }), smooth(ball(0.24), "#a8a296", [0, 1.3, 0.05], 1, "#e0dace"), ...[-1, 1].map((k) => pc(box(0.4, 1.1, 0.1, 0.05), "#a8a296", [k * 0.42, 1, -0.26], { surf: SURF.pedra, top: "#e0dace", r: [0, 0, k * -0.2] })), pano(0.94, 0.7, 0.6, LINHO, [0, -0.1, 0.06], [0, 0, 0], LINHOT), pano(0.98, 0.1, 0.64, "#2f4a94", [0, -0.1, 0.06], [0, 0, 0], "#5876c4")], c, 0.5, 0, 1.45, -Math.PI / 2));
  }
  add(S, [...carroca(false), ...p], x, z, 0.12), sombra(S, x, z, 3);
  add(S, [...sacos(x + 4, z + 3, 3), pedra(1.1, 0.9, 0.9, [x + 4, 0.4, z - 3], [0, 0.3, 0], 2), ...[0, 1, 2].map((i) => smooth(new THREE.TorusGeometry(0.34 - i * 0.05, 0.05, 5, 14), "#a89060", [x - 1.6, 0.06 + i * 0.08, z + 3.4], 1, "#d8c088", DETAIL.none, [Math.PI / 2, 0, 0]))]);
  for (const Z of [-334, -368]) add(S, [pedra(0.5, 1.1, 0.4, [258.6, 0.5, Z], [0, 0.1, 0], 3), pano(0.54, 0.24, 0.44, "#2f4a94", [258.6, 1.08, Z], [0, 0.1, 0], "#5876c4")]), sombra(S, 258.6, Z, 0.8);
  placa(S, 258, -318, [Math.PI / 2, 0]);
}
// ---- Vigília: quem voltou pra acender vela
function vigilia(S: Site) {
  const p: Geo[] = [...poco(S, BZ, 346, 66, "telhaVelha"), ...sacos(309, 59, 4)];
  // a mesa das velas: uma por nome do livro da igreja, e só vinte e duas acesas
  p.push(viga(4.4, 0.16, 1.1, [330, 0.86, 72]), ...[-1.9, 1.9].map((d) => viga(0.18, 0.8, 0.9, [330 + d, 0.42, 72])));
  for (let i = 0; i < 24; i++) p.push(smooth(cyl(0.05, 0.06, 0.16 + ((i * 7) % 5) * 0.06, 7), "#e8dcc0", [328.1 + (i % 12) * 0.34, 1.04, 71.75 + Math.floor(i / 12) * 0.46], 1, i % 5 ? "#fff0c0" : "#d8d0c0", DETAIL.none));
  p.push(placed(lampPostGeo(), [322, 0, 66]), placed(lampPostGeo(), [340, 0, 58.6])); S.lamps.push([322, 2.6, 66 + BZ], [340, 2.6, 58.6 + BZ]);
  for (let i = 0; i < 6; i++) p.push(viga(1.7, 0.09, 0.36, [326 + (i % 3) * 4, 0.44, 75.4 + Math.floor(i / 3) * 1.6]), viga(0.1, 0.4, 0.3, [325.4 + (i % 3) * 4, 0.2, 75.4 + Math.floor(i / 3) * 1.6]), viga(0.1, 0.4, 0.3, [326.6 + (i % 3) * 4, 0.2, 75.4 + Math.floor(i / 3) * 1.6]));
  add(S, p), S.flame([330, 1.3, 72 + BZ], 0.35, 7), fogo(S, 340, 70, 0.9, true), sombra(S, 330, 72, 2.6), add(S, carroca(true), 318, 72, 0.3), sombra(S, 318, 72, 3), placa(S, 319, 20, [0, Math.PI, Math.PI / 2]);
  const q: Geo[] = []; cerca(q, S, [[342, 44], [354, 45], [357, 56]], 69, 0.02), cerca(q, S, [[312, 45], [326, 43], [334, 43]], 70, 0.05); add(S, q);
}
// ---- o que se vê de um lugar pro outro
function beira(S: Site) {
  const p: Geo[] = [], r = rng(1717);
  for (const z of [300, 238, 196, 140, 88, -40, -88, -180, -226, -262]) { const x = baixadaX(z) - 3.4; if (!noCaminho(x, z + BZ, 0.4)) p.push(pedra(0.5, 1.0, 0.34, [x, 0.46, z], [0, 0.1, (r() - 0.5) * 0.2], Math.round(z + 400))), sombra(S, x, z, 0.8); }
  p.push(...lapide(baixadaX(-214) + 5, -214, 3, r), ...lapide(baixadaX(-206) + 6, -206, 1, r));
  // o que largaram na fuga: carroça, mala, berço
  p.push(...mv(caixas(711), baixadaX(214) + 5, 214, 0.5), pano(0.9, 0.1, 0.6, LUTO, [baixadaX(120) - 5, 0.07, 120], [0, 0.5, 0], "#6a6470"), viga(1.1, 0.45, 0.6, [baixadaX(120) - 6, 0.3, 121], [0, 0.4, 0]), ...caixao(baixadaX(-196) - 5, -196, 0.7, 1));
  add(S, p), add(S, carroca(false), baixadaX(248) - 7, 250, 0.8), sombra(S, baixadaX(248) - 7, 250, 3), add(S, mv(carroca(false), 0, 0, 0, 0.95, 0, 1.3), 196, 20, 0.5), sombra(S, 196, 20, 3);
  // casas soltas, longe da vila: a febre chegou nelas também
  casa(S, -84, 206, { w: 7, d: 5, h: 2.6, rise: 2, roof: "palha", walls: "reboco", door: 0, seed: 712 }), ruina(S, 150, 210, 7, 5, 713), ruina(S, 120, -40, 6, 5, 714), casa(S, -100, 20, { w: 6, d: 5, h: 2.6, rise: 2, roof: "lasca", walls: "enxaimel", door: 0, seed: 715 }), ruina(S, 230, 120, 7, 5, 716), ruina(S, -226, -210, 6, 5, 717);
  add(S, meda(S, BZ, 30, 296, 0.7, false, 718)), barraca(S, -276, 150, 0.8, "#6a6a5a", "#98967e"), fogo(S, -272, 153, 0.8), add(S, [matacao(0, 0.1, 0, [1.3, 1, 1.1], 719), matacao(1.6, 0.1, 0.8, [0.8, 0.6, 0.7], 720)], 60, -190);
  placa(S, baixadaX(170) - 3.6, 173, [Math.PI, Math.PI / 2, -Math.PI / 2]), placa(S, baixadaX(262) + 4, 259, [0, Math.PI]), placa(S, 286, -4, [0, Math.PI, Math.PI / 2]), placa(S, -226, 182, [Math.PI, 0, Math.PI / 2]);
}
export function* baixadaNovos(S: Site): Generator<void> {
  for (const f of [pombal, cera, mortalha, horta, lavadeiras, barranco, caixoes, paletos, coro, ossario, breu, carretas, canil, estatuas, anjos, vigilia, beira]) f(S), yield;
}

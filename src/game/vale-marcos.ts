import { PORAO_CASA } from "../sim/data/porao";
import * as THREE from "three";
import { casulo, teia } from "./breu-marcos";
import { DETAIL } from "./detail";
import { anel, bandeira, barraca, caixas, caveira, cerca, fogo, mv, osso, pau, pedra, palicada, sombra, usaMapa, viga } from "./estrada-marcos";
import { CELL, boulder, deadTree, placed, standing, tube } from "./flora";
import { C, drum, pc, roof, wall } from "./kit";
import { barrelGeo, crateGeo, hayGeo, rng, stumpGeo, woodpileGeo } from "./props";
import { SURF } from "./surface";
import { type Site, add, ball, box, carroca, cyl, den, ruinTower, sack, smooth } from "./village";
import { EZ, noCaminho } from "../sim/data/estrada";
import { NOVOS as N, onRoad, riverW, riverZ, roadX } from "../sim/data/vale";

// Os lugares que nasceram com o Vale grande, um por função. Cada um explica por que está ali (textos em sim/data/notas.ts).
// Só desenho: o que fica na altura do corpo vira parede sozinho (solid.ts).

type Geo = THREE.BufferGeometry;
const feno = (x: number, z: number, k: number, seed: number) => placed(hayGeo(seed), [x, 0, z], k, seed);
const toco = (x: number, z: number, k: number, seed: number) => placed(stumpGeo(seed), [x, -0.02, z], k, seed * 1.7);
const monte = (S: Site, x: number, z: number, wx: number, wz: number, r: number) => (S.block(wx + x, wz + z, r), S.shade(wx + x, wz + z, r * 2.2, 0.6), S.bare(wx + x, wz + z, r * 1.5));

// ---- Palheiros da Cidade: a palha dorme do lado de fora da muralha
function palheiros(S: Site) {
  const [x, z] = N.palheiros, p: Geo[] = [];
  for (const [dx, dz, k] of [[-9, -4, 2.3], [-4.6, -5.6, 2.0], [8.4, -5, 2.4], [10.6, 1.6, 1.8], [-11, 2, 1.7]] as const) p.push(feno(dx, dz, k, Math.round(dx + 20))), monte(S, dx, dz, x, z, k * 0.62);
  // telheiro aberto, com a escada encostada
  for (const a of [-2.6, 0, 2.6]) for (const b of [-1.5, 1.5]) p.push(pau([1.6 + a, 1.3, -6 + b], 2.7, 0.12));
  p.push(...mv(roof({ w: 6.4, d: 3.8, rise: 1.3, y: 2.6, kind: "palha", seed: 12, over: 0.5, gable: 0.4 }), 1.6, -6));
  for (let i = 0; i < 5; i++) p.push(pc(box(1.3, 0.62, 0.8, 0.12), "#a8873f", [-0.4 + (i % 3) * 1.4, 0.3 + Math.floor(i / 3) * 0.6, -6.4], { surf: SURF.palha, top: "#d0ac5a", seed: i }));
  for (const s of [-0.24, 0.24]) p.push(pau([5.4 + s, 1.6, -4.4], 3.4, 0.045, [-0.32, 0, 0]));
  for (let i = 0; i < 7; i++) p.push(pau([5.4, 0.5 + i * 0.4, -4.05 - i * 0.13], 0.52, 0.028, [0, 0, Math.PI / 2]));
  p.push(placed(barrelGeo(21), [4.2, 0, -3.6]), sack("#c8b48a", [3.4, 0, -4.2]), sack("#b8a47a", [2.8, 0, -3.7], 0.9));
  add(S, p, x, z);
  add(S, carroca(false), x - 1, z + 3.4, 1.9);
  sombra(S, x - 1, z + 3.4, 2.6), sombra(S, x + 1.6, z - 6, 4);
}
// ---- a casa de Seu Abílio, o zelador da palha: três paredes, o jantar na mesa e o alçapão aberto (sim/data/porao.ts)
function casaDoAbilio(S: Site) {
  const [x, z] = PORAO_CASA, p: Geo[] = [], r = rng(77);
  const lado = (x0: number, z0: number, x1: number, z1: number, hs: number[]) => hs.forEach((q, i) => { const t = hs.length > 1 ? i / (hs.length - 1) : 0; if (q > 0) p.push(wall(z0 === z1 ? 1.02 : 0.42, q, z0 === z1 ? 0.42 : 1.02, SURF.reboco, "#b8a486", "#cdbb9c", [x0 + (x1 - x0) * t, q / 2, z0 + (z1 - z0) * t])); });
  lado(-3.5, -3, 3.5, -3, [2.7, 2.9, 2.9, 2.4, 1.5, 1.1, 2.0, 2.6]), lado(-3.5, -2, -3.5, 2, [2.5, 1.9, 1.2, 0.7, 0.4]), lado(3.5, -2, 3.5, 2, [2.3, 1.3, 0.6, 0, 0.5]);
  // embasamento de pedra, esteio dos cantos e o que sobrou do frechal
  p.push(pedra(7.6, 0.34, 0.6, [0, 0.17, -3]), pedra(0.6, 0.34, 5.2, [-3.5, 0.17, -0.4]), pedra(0.6, 0.34, 3.2, [3.5, 0.17, -1.4]));
  for (const [X, Z, h] of [[-3.5, -3, 3.1], [3.5, -3, 2.9], [-3.5, 2.4, 1.3], [3.5, 2.4, 0.9]]) p.push(viga(0.26, h, 0.26, [X, h / 2, Z], [0, 0, (r() - 0.5) * 0.06], "#5e4430", "#866446"));
  p.push(viga(3.4, 0.2, 0.22, [-1.9, 2.98, -3], [0, 0, -0.05], "#5e4430", "#866446"), viga(3.6, 0.18, 0.2, [-1.6, 0.46, 1.7], [0.05, 0.42, 0.2], "#5e4430", "#866446"));
  // assoalho de tábua com falha, e o alçapão
  for (let i = 0; i < 13; i++) { const X = -3 + i * 0.5; if (i === 10 && r() < 2) continue; const c = X > 0.4 && X < 1.7; p.push(viga(0.46, 0.05, c ? 1.7 : 5 - r() * 0.8, [X, 0.03, c ? -2.1 : -0.4], [0, (r() - 0.5) * 0.02, 0], "#6e5238", "#96744e", i)); if (c) p.push(viga(0.46, 0.05, 2.2, [X, 0.03, 0.9], [0, 0, 0], "#6e5238", "#96744e", i + 20)); }
  p.push(pc(new THREE.PlaneGeometry(1.3, 1.1).rotateX(-Math.PI / 2), "#120c0a", [1, 0.05, -0.75], { tex: 0 }), viga(1.4, 0.1, 0.12, [1, 0.08, -1.34], [0, 0, 0], "#4e3826", "#76563a"), viga(1.4, 0.1, 0.12, [1, 0.08, -0.18], [0, 0, 0], "#4e3826", "#76563a"), viga(1.24, 0.07, 1.05, [2.05, 0.5, -0.76], [0, 0, 1.25], "#7a5a3c", "#a27c54"));
  for (const s of [-0.22, 0.22]) p.push(pau([1 + s, -0.18, -1.05], 0.7, 0.04, [-0.4, 0, 0]));
  // a mesa posta, a cadeira caída, a lareira
  p.push(viga(1.5, 0.08, 0.9, [-1.8, 0.78, -1.5], [0, 0.06, 0]), ...[[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]].map(([a, b]) => viga(0.09, 0.76, 0.09, [-1.8 + a, 0.38, -1.5 + b])), smooth(cyl(0.17, 0.12, 0.05, 14), "#d8cfc0", [-2.0, 0.85, -1.4], 1, "#efe8da"), smooth(cyl(0.05, 0.05, 0.16, 8), "#e8dcc0", [-1.5, 0.9, -1.7], 1, "#fbf4e0"), ...mv([viga(0.42, 0.06, 0.42, [0, 0.24, 0], [0, 0, 1.4]), viga(0.42, 0.5, 0.05, [0.26, 0.22, 0], [0, 0, 1.4])], -0.6, 0.4, 0.8));
  p.push(pedra(1.5, 1.5, 0.7, [-2.4, 0.75, -2.55]), pedra(0.9, 1.7, 0.56, [-2.4, 2.3, -2.7]), pc(new THREE.BoxGeometry(0.8, 0.7, 0.1), "#1a1210", [-2.4, 0.42, -2.18], { tex: 0 }));
  for (let i = 0; i < 9; i++) p.push(pedra(0.34 + r() * 0.3, 0.22, 0.3, [2.6 + r() * 2.4, 0.09, 1.8 + r() * 2], [r(), r() * 3, 0], i));
  p.push(sack("#b8a47a", [2.8, 0, -2.3], 0.9), sack("#c8b48a", [2.3, 0, -2.45], 0.8));
  add(S, p, x, z), sombra(S, x, z, 5.6, 0.45), S.bare(x, z, 5);
}
// ---- Forte dos Meninos: tábua torta, bandeira de lençol e regra na porta
function forte(S: Site) {
  const [x, z] = N.forte, p: Geo[] = [], r = rng(61);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * 6.283, da = Math.abs(Math.atan2(Math.sin(a - 1.57), Math.cos(a - 1.57)));
    if (da < 0.32 || (i > 24 && i < 28)) continue;
    const h = 0.8 + r() * 0.55, X = Math.cos(a) * 4.2, Z = Math.sin(a) * 3.4;
    p.push(viga(0.5, h, 0.09, [X, h / 2, Z], [(r() - 0.5) * 0.16, -a + 1.57, (r() - 0.5) * 0.22], r() < 0.3 ? "#8a5a3a" : "#7a5c3e", r() < 0.3 ? "#b0805a" : "#a4845e", i));
    if (i % 2) S.block(x + X, z + Z, 0.45);
  }
  // o mirante: caixote em cima de caixote
  p.push(placed(crateGeo(71), [-1.6, 0, -1.2], 1.25, 0.2), placed(crateGeo(72), [-0.4, 0, -1.5], 1.2, 0.7), placed(crateGeo(73), [-1.1, 0.82, -1.3], 1.1, 0.4), placed(barrelGeo(74), [2.0, 0, -1.2]));
  p.push(...mv(bandeira(3.6, "#e8e0cc", "#fbf6e6"), -1.1, -2.1));
  p.push(viga(1.3, 0.7, 0.06, [2.3, 1.1, 3.0], [0, -0.4, 0.06], "#94704a", "#c49a68"), pau([2.3, 0.7, 2.96], 1.5, 0.06)); // a placa das regras
  for (const [dx, dz, a] of [[0.6, 0.4, 0.5], [1.4, 0.9, 2.1]] as const) p.push(...mv([viga(0.07, 0.03, 0.95, [0, 0.05, 0], [0, 0, 0], "#a07848", "#caa06a"), viga(0.3, 0.04, 0.06, [0, 0.05, -0.32], [0, 0, 0], "#a07848", "#caa06a")], dx, dz, a)); // espadas de pau
  p.push(sack("#c8a46a", [2.7, 0, 0.2], 0.8), smooth(ball(0.12), "#b83a2a", [2.5, 0.12, 0.7], 1, "#e0604a"), smooth(ball(0.12), "#b83a2a", [2.8, 0.12, 0.8], 1, "#e0604a"));
  add(S, p, x, z), sombra(S, x, z, 5, 0.35);
}
// ---- Colmeal Bravo: o enxame que fugiu do Recanto fez casa no tronco oco
function colmeal(S: Site) {
  const [x, z] = N.colmeal, p: Geo[] = [], r = rng(14);
  p.push(tube([[0, 0, 0], [0.15, 1.5, 0.05], [0.05, 3.0, -0.1], [0.3, 4.3, 0]], [1.15, 0.92, 0.84, 0.7], "#5c4632", "#8a6a4a", 12, 0.5, DETAIL.bark, 8), pc(new THREE.SphereGeometry(0.55, 12, 9), "#1a120c", [0.02, 1.9, 0.72], { s: [0.8, 1.25, 0.35], tex: 0 }));
  for (let i = 0; i < 16; i++) p.push(smooth(ball(0.2 + r() * 0.16), i % 3 ? "#c08a30" : "#a87224", [(r() - 0.5) * 0.9, 1.35 + r() * 1.3, 0.72 + r() * 0.2], [1, 0.8, 0.6], "#f0bc54"));
  for (let i = 0; i < 6; i++) p.push(smooth(cyl(0.05, 0.02, 0.5 + r() * 0.5, 6), "#d8942c", [(r() - 0.5) * 0.7, 1.05, 0.86], 1, "#f4c05a", DETAIL.none));
  // as colmeias de palha que o Elpídio trouxe pra tentar pegar o enxame de volta
  for (const [dx, dz, t] of [[3.4, 1.2, 0], [4.4, -0.6, 1], [-3.2, 1.8, 0], [-4, -0.4, 1]] as const) for (let i = 0; i < 5; i++) p.push(smooth(cyl(0.34 - i * 0.055 - (i === 4 ? 0.06 : 0), 0.38 - i * 0.05, 0.17, 12), "#b88a3c", t ? [dx + 0.12 + i * 0.16, 0.3, dz] : [dx, 0.1 + i * 0.16, dz], 1, "#e0b45e", DETAIL.grass, t ? [0, 0, -1.57] : [0, 0, 0]));
  add(S, p, x, z), S.block(x, z, 1.2), sombra(S, x, z, 3.4);
  for (const [dx, dz] of [[3.4, 1.2], [4.6, -0.6], [-3.2, 1.8], [-3.6, -0.4]]) S.block(x + dx, z + dz, 0.45);
  const lv: Geo[] = []; for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 2.6 + r() * 6; lv.push(placed(standing([CELL.daisy, CELL.poppy, CELL.lavender][i % 3], 0.8, 0.6, 2, "#ffffff", "#ffffff", i), [Math.cos(a) * d, 0, Math.sin(a) * d], 0.9 + r() * 0.4, a)); }
  add(S, lv, x, z, 0, S.leaf).castShadow = false;
}
// ---- Moinho dos Irmãos: pegou fogo numa noite, com o trigo dentro
function irmaos(S: Site) {
  const [x, z] = N.irmaos, p: Geo[] = [], r = rng(33);
  ruinTower(S, x, z, 2.7, 5.4, 0.7, 17);
  for (const [dx, dz, ry, L] of [[4.6, 1.8, 0.4, 5], [-1.6, 5.0, 1.9, 4.4]] as const) { // as pás caídas
    p.push(viga(L, 0.16, 0.2, [dx, 0.16, dz], [0, ry, 0.03], "#2c211b", "#4e3e34"));
    for (let i = 0; i < 7; i++) p.push(viga(0.08, 0.06, 1.2, [dx + Math.cos(ry) * (i * 0.55 - 1.4), 0.2, dz - Math.sin(ry) * (i * 0.55 - 1.4)], [0, ry, r() * 0.2], "#2c211b", "#4e3e34", i));
  }
  for (let i = 0; i < 6; i++) p.push(sack(i % 2 ? "#4a4038" : "#6a5c4a", [-4 + (i % 3) * 0.7, 0, 2 + Math.floor(i / 3) * 0.7], 0.95));
  p.push(...mv([drum(0.8, 0.8, 0.3, 18, SURF.pedra, "#7c746a", "#a69c8e")], 3.4, -2.6, 0, 0, 0.12), placed(crateGeo(81), [-3.4, 0, -2.4], 1, 0.7));
  add(S, p, x, z), sombra(S, x, z, 7, 0.55), S.block(x - 3.3, z + 2.3, 0.8), S.block(x + 3.4, z - 2.6, 0.7);
}
// ---- Corte Novo: largaram a machadinha no quinto dia
function corte(S: Site) {
  const [x, z] = N.corte, p: Geo[] = [], r = rng(45);
  for (let i = 0; i < 20; i++) { const a = i * 2.4, d = 2 + i * 0.62, X = Math.round(Math.cos(a) * d), Z = Math.round(Math.sin(a) * d * 0.8); if (onRoad(x + X, z + Z, 1.2)) continue; p.push(toco(X, Z, 0.9 + r() * 0.5, i + 1)), S.block(x + X, z + Z, 0.38), S.bare(x + X, z + Z, 0.8); }
  for (const [dx, dz, y] of [[4.5, -3, 0], [4.5, -2.2, 0], [4.5, -2.6, 0.62]] as const) p.push(smooth(cyl(0.34, 0.36, 4.4, 11), "#6a4c35", [dx, 0.34 + y, dz], 1, "#8a6a4a", DETAIL.bark, [0, 0.08, Math.PI / 2]));
  p.push(placed(woodpileGeo(5), [-4.6, 0, 3], 1.1, 0.4), ...mv(teia(2.4, 2.1, 5), 6.6, 1.6, 0.4), ...mv(teia(2.0, 1.8, 9), -6.8, -2.2, -0.6), ...casulo([5.4, 0.6, 3.2], 0.8, 3, [1.4, 0.3, 0]));
  for (const [X, Z] of [[5.5, 1.9], [7.7, 1.3], [-7.7, -1.7], [-5.9, -2.8]]) p.push(pau([X, 1.15, Z], 2.4, 0.12, [0, 0, 0.05]));
  add(S, p, x, z), sombra(S, x + 4.5, z - 2.6, 2.6);
}
// ---- Vinhedo do Avesso: podaram uma vez e foram embora
function vinhedo(S: Site) {
  const [x, z] = N.vinhedo, p: Geo[] = [], lv: Geo[] = [], r = rng(9);
  for (let f = 0; f < 5; f++) for (let i = 0; i < 6; i++) {
    const X = -9 + i * 3.4, Z = -6 + f * 3.2; if (r() < 0.22 || onRoad(x + X, z + Z, 1.4)) continue;
    p.push(pau([X, 0.8, Z], 1.7, 0.07, [(r() - 0.5) * 0.16, 0, (r() - 0.5) * 0.16]), tube([[X + 0.2, 0, Z], [X + 0.35, 0.5, Z + 0.1], [X + 0.1, 1.0, Z - 0.05], [X + 0.7, 1.35, Z + 0.1]], [0.1, 0.08, 0.06, 0.03], "#4a3424", "#6e5238", 7, 0, DETAIL.bark, i + f * 7));
    if (i < 5 && r() < 0.8) p.push(viga(3.4, 0.05, 0.05, [X + 1.7, 1.3, Z], [0, 0, (r() - 0.5) * 0.06]));
    lv.push(placed(standing(CELL.tall, 0.8, 0.8, 3, "#5a5a2c", "#a8984c", i + f), [X + 0.4, 0.3, Z], 1, r() * 6));
    S.block(Math.round(x + X), Math.round(z + Z), 0.4), S.bare(x + X, z + Z, 1);
  }
  // o lagar e as pipas
  p.push(...mv([drum(1.3, 1.4, 0.8, 18, SURF.madeira, C.oak, C.oakT), pc(cyl(1.15, 1.15, 0.04, 18), "#4a1e2c", [0, 0.72, 0], { tex: 0 }), pau([0, 1.7, 0], 2.2, 0.1), viga(2.4, 0.14, 0.14, [0, 2.6, 0], [0, 0.5, 0])], 11, 5), ...mv(caixas(91), 13.4, 3), placed(barrelGeo(92), [9.2, 0.36, 7], 1.1, 0.4, Math.PI / 2), placed(barrelGeo(93), [8.6, 0, 5.4], 1.1));
  add(S, p, x, z), add(S, lv, x, z, 0, S.leaf).castShadow = false, S.block(x + 11, z + 5, 1.3), sombra(S, x + 11, z + 5, 3.4);
}
// ---- Capela do Vau: quem ia cruzar o rio rezava aqui
function capela(S: Site) {
  const [x, z] = N.capela, p: Geo[] = [], r = rng(27);
  const lado = (x0: number, z0: number, x1: number, z1: number, hs: number[]) => hs.forEach((q, i) => { const t = hs.length > 1 ? i / (hs.length - 1) : 0; if (q > 0) p.push(wall(z0 === z1 ? 1.02 : 0.5, q, z0 === z1 ? 0.5 : 1.02, SURF.cantaria, "#89827a", "#aca49a", [x0 + (x1 - x0) * t, q / 2, z0 + (z1 - z0) * t], 0.05)); });
  lado(-3, -5, 3, -5, [3.0, 3.6, 4.2, 4.4, 3.8, 2.6, 1.8]), lado(-3, -4, -3, 4, [2.8, 2.4, 1.6, 0.8, 0, 1.2, 1.8, 2.2, 1.4]), lado(3, -4, 3, 4, [1.2, 0.6, 0, 0.9, 1.9, 2.4, 2.0, 1.1, 0.6]), lado(-2, 4, -2, 4, [1.6]), lado(2, 4, 2, 4, [1.0]);
  p.push(pedra(1.8, 0.9, 0.9, [0, 0.45, -3.7]), pedra(0.24, 1.5, 0.2, [0, 1.65, -3.9]), pedra(0.9, 0.22, 0.2, [0, 1.9, -3.9]));
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { if (i === 2 && s > 0) { p.push(viga(1.7, 0.08, 0.4, [1.5, 0.2, 1.2], [0.2, 0.5, 0.3])); continue; } p.push(viga(1.7, 0.1, 0.42, [s * 1.5, 0.48, -1.8 + i * 1.5]), viga(0.1, 0.45, 0.36, [s * 1.5 - 0.7, 0.23, -1.8 + i * 1.5]), viga(0.1, 0.45, 0.36, [s * 1.5 + 0.7, 0.23, -1.8 + i * 1.5])); }
  for (let i = 0; i < 9; i++) p.push(pedra(0.5, 0.34, 0.4, [(r() - 0.5) * 9, 0.12, 5 + r() * 2.4], [r(), r() * 3, 0], i));
  add(S, p, x, z), sombra(S, x, z, 6, 0.5);
}
// ---- Pouso dos Barqueiros: a balsa em seco, a corda no mourão e o poço
function pouso(S: Site) {
  const p: Geo[] = [], bx = 48, bz = 118;
  for (let i = 0; i < 10; i++) p.push(viga(0.52, 0.16, 6.4, [-2.4 + i * 0.53, 0.42, 0], [0, 0, 0], C.plank, C.plankT, i));
  for (const s of [-1, 1]) p.push(viga(5.6, 0.34, 0.34, [0, 0.2, s * 2.4]), viga(5.4, 0.1, 0.1, [0, 1.25, s * 3.0]), ...[-2.5, 0, 2.5].map((k) => pau([k, 0.85, s * 3.0], 0.9, 0.07)));
  p.push(pau([3.6, 1.1, 0], 2.3, 0.2));
  for (let i = 0; i < 6; i++) p.push(smooth(new THREE.TorusGeometry(0.34 + (i % 2) * 0.05, 0.055, 6, 16), "#a88a58", [3.6, 0.7 + i * 0.11, 0], 1, "#d0b480", DETAIL.none, [Math.PI / 2, 0, 0]));
  p.push(placed(barrelGeo(41), [-3.6, 0, 1.4]), ...[0, 1, 2].map((i) => pau([-3.4 - i * 0.12, 1.2, -1.6 + i * 0.2], 2.7, 0.04, [0.1, 0, 0.16 + i * 0.05])));
  add(S, p, bx, bz, 0.35), sombra(S, bx, bz, 4.2);
  fogo(S, 34, 40, 1, true);
  const q: Geo[] = [];
  for (const [a, b, ry] of [[32, 38, 0.6], [36.4, 41.4, 1.9]] as const) q.push(...mv([smooth(cyl(0.27, 0.3, 1.9, 10), "#5e4632", [0, 0.24, 0], 1, "#7a5c40", DETAIL.bark, [0, 0, Math.PI / 2])], a, b, ry)), S.block(a, b, 0.5);
  // varal de rede e a horta da Josefa
  for (const s of [-1, 1]) q.push(pau([57, 1, 65 + s * 2.2], 2.1, 0.08));
  q.push(viga(0.07, 0.07, 4.5, [57, 1.95, 65])); for (let i = 0; i < 15; i++) q.push(viga(0.02, 0.9 + (i % 4) * 0.12, 0.02, [57, 1.45, 63 + i * 0.28], [0, 0, 0], "#8a9a8a", "#b4c0ae"));
  for (const k of [0, 1.6]) q.push(viga(4.2, 0.26, 0.95, [51, 0.1, 55 + k], [0, 0, 0], "#5e432e", "#73553a")), [49, 50, 51, 52, 53].forEach((i) => S.block(i, Math.round(55 + k), 0.42));
  add(S, q);
  const lv: Geo[] = []; for (let i = 0; i < 14; i++) lv.push(placed(standing(i % 2 ? CELL.lavender : CELL.daisy, 0.6, 0.6, 2, "#ffffff", "#ffffff", i), [49.2 + (i % 7) * 0.6, 0.2, 55 + (i > 6 ? 1.6 : 0)], 1, i)); add(S, lv, 0, 0, 0, S.leaf).castShadow = false;
}
// ---- Vau Velho: as pedras de passar, uma por passo, e o mourão que marcava a cheia
function vau(S: Site) {
  const [x] = N.vau, p: Geo[] = [], zc = riverZ(x), w = riverW(x);
  for (let i = 0; i < 9; i++) p.push(placed(boulder(300 + i, 2, "#7c766c", "#aaa294", null), [Math.sin(i * 1.7) * 0.7, -0.05, -w - 0.4 + i * ((w * 2 + 0.8) / 8)], [0.7, 0.34, 0.6], i));
  for (const s of [-1, 1]) { p.push(pau([2.6, 1.3, s * (w + 1.6)], 2.7, 0.16)); for (let i = 0; i < 5; i++) p.push(viga(0.36, 0.04, 0.04, [2.6, 0.6 + i * 0.4, s * (w + 1.6) + 0.16], [0, 0, 0], "#d8d0b8", "#f0ead6")); S.block(x + 2.6, zc + s * (w + 1.6), 0.4); }
  add(S, p, x, zc).userData.soft = true;
}
// ---- Pedreira Rasa: a pedra racha no segundo inverno, e o último bloco ficou no carro
function pedreira(S: Site) {
  const [x, z] = N.pedreira, p: Geo[] = [], r = rng(70);
  for (const [dx, dz, w, h, d, ry] of [[-6, -4, 2.4, 1.2, 1.4, 0.1], [-3.2, -4.6, 2.2, 1.2, 1.4, -0.1], [-4.6, -4.3, 2.0, 1.1, 1.3, 0.3], [6, -3, 2.6, 1.3, 1.5, 0.5], [7.2, 1.2, 2.0, 1.0, 1.4, -0.4], [-7.4, 2.4, 2.2, 1.2, 1.5, 1.2]] as const) p.push(pedra(w, h, d, [dx, dx === -4.6 ? 1.75 : h / 2, dz], [0, ry, 0], Math.round(dx * 3 + 40))), S.block(x + dx, z + dz, 1.1);
  for (let i = 0; i < 26; i++) p.push(pedra(0.3 + r() * 0.3, 0.22, 0.3, [(r() - 0.5) * 16, 0.08, (r() - 0.5) * 11], [r(), r() * 3, 0], i));
  // o carro de arrasto, com o último bloco ainda em cima
  p.push(...mv([viga(0.22, 0.2, 3.6, [-0.8, 0.12, 0]), viga(0.22, 0.2, 3.6, [0.8, 0.12, 0]), viga(2, 0.14, 0.3, [0, 0.28, -1]), viga(2, 0.14, 0.3, [0, 0.28, 1]), pedra(1.7, 1.1, 2.0, [0, 0.9, 0])], 1.6, 2.6, 0.7), ...caixas(77).map((g) => g.translate(4, 0, 5)));
  add(S, p, x, z), S.block(x + 1.6, z + 2.6, 1.3), sombra(S, x - 4.6, z - 4.3, 3.4), sombra(S, x + 1.6, z + 2.6, 2.6);
}
// ---- Penha do Leste: o banco de quem vinha olhar o mar
function penha(S: Site) {
  const [x, z] = N.penha, p: Geo[] = [];
  for (let i = 0; i < 6; i++) p.push(placed(boulder(410 + i, 2, "#7a746a", "#a89f92", null), [0, 0.2 + i * 0.36, 0], [0.95 - i * 0.13, 0.3, 0.9 - i * 0.12], i));
  p.push(viga(2.4, 0.12, 0.5, [2.8, 0.52, 0.8], [0, -0.5, 0]), pedra(0.3, 0.5, 0.45, [2.0, 0.25, 0.4]), pedra(0.3, 0.5, 0.45, [3.6, 0.25, 1.25]));
  add(S, p, x, z), S.block(x, z, 0.9), S.block(x + 2.8, z + 0.8, 0.8), sombra(S, x, z, 2.4);
}
// ---- Cruzeiro do Norte: quem sobe deixa uma coisa, quem volta pega
function cruzeiro(S: Site) {
  const [x, z] = N.cruzeiro, p: Geo[] = [], r = rng(88);
  for (let i = 0; i < 4; i++) p.push(pedra(4.4 - i * 0.95, 0.34, 4.4 - i * 0.95, [0, 0.16 + i * 0.32, 0], [0, 0, 0], i));
  p.push(pedra(0.5, 4.2, 0.5, [0, 3.3, 0]), pedra(2.3, 0.46, 0.46, [0, 4.5, 0]));
  // botas, chapéus, uma colher, um cajado: o que ainda não vieram buscar
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, X = Math.cos(a) * 2.7, Z = Math.sin(a) * 2.7; if (i % 3 === 0) p.push(smooth(cyl(0.12, 0.14, 0.42, 8), "#4a3426", [X, 0.21, Z], 1, "#6e5038", DETAIL.cloth), smooth(ball(0.14), "#4a3426", [X + 0.1, 0.09, Z + 0.1], [1, 0.6, 1.5], "#6e5038")); else if (i % 3 === 1) p.push(smooth(cyl(0.34, 0.36, 0.03, 14), "#8a6a3a", [X, 0.05, Z], 1, "#b8925a", DETAIL.grass), smooth(ball(0.17), "#8a6a3a", [X, 0.1, Z], [1, 0.9, 1], "#b8925a")); else p.push(pau([X, 0.7, Z], 1.5, 0.035, [0.3 - r() * 0.6, 0, 0.2])); }
  p.push(smooth(cyl(0.09, 0.1, 0.24, 8), "#e8dcc0", [0.9, 1.3, 1.0], 1, "#fff6dc", DETAIL.none), smooth(cyl(0.09, 0.1, 0.18, 8), "#e8dcc0", [-0.8, 1.28, 1.1], 1, "#fff6dc", DETAIL.none));
  add(S, p, x, z), S.block(x, z, 2.2), sombra(S, x, z, 4.2);
}
// ---- Covas da Raposa: o que sumiu da cidade está aqui
function covas(S: Site) {
  const [x, z] = N.covas, p: Geo[] = [];
  for (const [dx, dz, k] of [[-5, -3, 1.3], [1, -5, 1.6], [6, -1.6, 1.2]] as const) { p.push(placed(boulder(500 + dx, 3, "#6a5440", "#8e7658", "#64803a", 1), [dx, 0.2, dz], [1.9 * k, 1.0 * k, 1.5 * k], dx), pc(new THREE.SphereGeometry(0.6 * k, 12, 8), "#0e0a08", [dx, 0.42 * k, dz + 1.28 * k], { s: [1, 0.85, 0.4], tex: 0 })); S.block(x + dx, z + dz, 1.6 * k), sombra(S, x + dx, z + dz, 2.6 * k); }
  p.push(...osso(-2.4, 0.4, 0.5), ...osso(2.6, 0.8, 1.9), smooth(ball(0.13), "#e8e0d0", [3.4, 0.12, 0.6]), smooth(cyl(0.12, 0.14, 0.4, 8), "#4a3426", [-3.6, 0.1, 0.8], 1, "#6e5038", DETAIL.cloth, [0, 0.4, 1.5]), sack("#b08a5a", [0.2, 0, -1.6], 0.7), smooth(cyl(0.16, 0.12, 0.05, 12), "#b8a040", [1.4, 0.05, 0.2], 1, "#f0d878", DETAIL.metal));
  add(S, p, x, z);
}
// ---- Alto dos Uivos: a pedra lisa de unha
function uivos(S: Site) {
  const [x, z] = N.uivos, p: Geo[] = [], r = rng(19);
  p.push(placed(boulder(610, 3, "#75706a", "#a49d92", null, 1), [0, 0.9, 0], [2.6, 1.5, 1.8], 0.4), placed(boulder(611, 3, "#75706a", "#a49d92", null, 1), [1.0, 2.3, -0.4], [1.5, 0.8, 1.2], 1.2));
  for (let i = 0; i < 9; i++) p.push(viga(0.05, 0.9 + r() * 0.5, 0.05, [-1.5 + (i % 3) * 0.16 + Math.floor(i / 3) * 1.1, 1.2, 1.66], [0.1, 0, 0.35], "#3e3a36", "#4a4640"));
  for (let i = 0; i < 7; i++) p.push(...osso((r() - 0.5) * 9, 3 + r() * 3, r() * 6, 1 + r() * 0.5)); p.push(...caveira(3.4, 2.6, 0.5, 1.2), ...caveira(-3.8, 3.2, -0.7));
  add(S, p, x, z), S.block(x, z, 2.4), sombra(S, x, z, 4);
}
// ---- Mata Sem Trilha: a árvore dos panos do Valdir
function marcosDePano(S: Site) {
  const [x, z] = N.marcos, p: Geo[] = [], r = rng(23);
  p.push(placed(deadTree(2), [0, 0, 0], 2.4, 0.6));
  for (let i = 0; i < 18; i++) { const a = r() * 6.28, h = 0.9 + r() * 2.6; p.push(pc(box(0.09, 0.55 + r() * 0.4, 0.03, 0.01), i % 4 ? "#a8322a" : "#c8b890", [Math.cos(a) * 0.42, h, Math.sin(a) * 0.42], { surf: SURF.pano, r: [0, a, (r() - 0.5) * 0.5], top: i % 4 ? "#d85040" : "#f0e2bc", vary: 0 })); }
  for (const [dx, dz, ry] of [[7.4, -1.4, 0.3], [-3.8, 1.8, -0.5]] as const) p.push(...mv(teia(2.6, 2.3, Math.round(dx + 20)), dx, dz, ry), pau([dx - 1.3 * Math.cos(ry), 1.2, dz + 1.3 * Math.sin(ry)], 2.5, 0.12), pau([dx + 1.3 * Math.cos(ry), 1.2, dz - 1.3 * Math.sin(ry)], 2.5, 0.12));
  add(S, p, x, z), S.block(x, z, 0.8), sombra(S, x, z, 3);
}
// ---- Gruta Fria: a despensa do Valdir
function fria(S: Site) {
  const [x, z] = N.fria, p: Geo[] = [];
  den(S, x, z, 0.2, 1.3, 77, false);
  for (const s of [-1, 1]) p.push(pau([4.6 + s * 1.1, 1.1, 2.4], 2.3, 0.08)); p.push(viga(2.6, 0.08, 0.08, [4.6, 2.1, 2.4]));
  for (let i = 0; i < 4; i++) p.push(smooth(ball(0.24), "#7a3a30", [3.8 + i * 0.52, 1.55, 2.4], [0.7, 1.5, 0.6], "#a85a48"));
  p.push(placed(barrelGeo(55), [6.6, 0, 1.2]), ...osso(1.5, 4, 0.4), ...osso(2.4, 3.6, 1.8));
  add(S, p, x, z); for (let i = 0; i < 3; i++) S.mist.push([x - 0.8 + i * 0.8, 0.3, z + 1.8]); sombra(S, x + 4.6, z + 2.4, 1.8);
}
// ---- Lameiro Grande: javali se esfrega no tronco até lixar
function lama(x: number, z: number, w: number, d: number, y: number, cor: string, r: () => number): Geo {
  const g = new THREE.CircleGeometry(1, 26).rotateX(-Math.PI / 2), q = g.attributes.position, f = r() * 6, k = r() * 6;
  for (let i = 1; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), m = 1 + Math.sin(a * 3 + f) * 0.1 + Math.sin(a * 5 + k) * 0.07; q.setX(i, q.getX(i) * m), q.setZ(i, q.getZ(i) * m); }
  return pc(g, cor, [x, y, z], { s: [w, 1, d], tex: 0, vary: 0 });
}
function lameiro(S: Site) {
  const [x, z] = N.lameiro, p: Geo[] = [], r = rng(52);
  for (let i = 0; i < 8; i++) { const a = i * 0.785, X = Math.round(Math.cos(a) * 9), Z = Math.round(Math.sin(a) * 6.5); p.push(pc(cyl(0.24, 0.42, 1.5 + r(), 10), "#5a4430", [X, 0.8, Z], { surf: SURF.madeira, top: "#94704a", r: [(r() - 0.5) * 0.2, 0, (r() - 0.5) * 0.2] })); S.block(x + X, z + Z, 0.45); S.bare(x + X, z + Z, 1.4); }
  // poças de barro: beirada mole, fundo escuro e um risco de céu no molhado; em volta, o torrão que o casco jogou
  for (const [dx, dz, w, d] of [[-4.4, -1.6, 2.3, 1.3], [-1.6, -3.4, 1.7, 0.9], [2.4, -1.8, 2.0, 1.2], [5.2, 0.8, 1.6, 1.0], [-2.6, 1.9, 1.5, 0.8], [1.2, 2.6, 1.9, 0.9]] as const) {
    p.push(lama(dx, dz, w * 1.2, d * 1.26, 0.035, "#7a5a3c", r), lama(dx, dz, w, d, 0.05, "#4f3826", r), lama(dx - w * 0.22, dz - d * 0.2, w * 0.36, d * 0.2, 0.062, "#8f8a78", r));
    for (let i = 0; i < 5; i++) { const a = r() * 6.28; p.push(smooth(ball(0.09 + r() * 0.09), "#5e432d", [dx + Math.cos(a) * w * 1.3, 0.03, dz + Math.sin(a) * d * 1.4], [1.2, 0.5, 1], "#7e5c3e")); }
  }
  add(S, p, x, z).userData.soft = true;
}
// ---- Véu do Norte: a caravana que tentou o atalho
function veu(S: Site) {
  const [x, z] = N.veu, p: Geo[] = [];
  for (const [dx, dz, ry, k] of [[-5, -2, 0.5, 3.4], [5, -3, -0.4, 3.6], [6.4, 3, 1.3, 2.8], [-6, 4, -1.1, 2.8]] as const) { const c = Math.cos(ry) * k * 0.5, s = Math.sin(ry) * k * 0.5; p.push(...mv(teia(k, 2.6, Math.round(dx * 3 + 40), 1.2), dx, dz, ry), placed(deadTree(1), [dx - c, 0, dz + s], 1.2, dx), placed(deadTree(3), [dx + c, 0, dz - s], 1.2, dz)); S.block(x + dx - c, z + dz + s, 0.4), S.block(x + dx + c, z + dz - s, 0.4), S.block(x + dx, z + dz, 0.6); }
  p.push(...casulo([2, 0.7, 1.4], 1.1, 5, [1.45, 0.5, 0]), ...casulo([-2.6, 0.7, 0.4], 0.95, 8, [1.4, 2, 0]), placed(crateGeo(61), [3.6, 0, -0.6], 1, 0.6));
  add(S, p, x, z), add(S, carroca(true), x - 0.4, z - 3.4, 2.5), sombra(S, x - 0.4, z - 3.4, 3), S.block(x - 0.4, z - 3.4, 1.4);
}
// ---- à toa não tem nada: o que aparece na beira do caminho entre um lugar e outro
function beiras(S: Site) {
  const p: Geo[] = [];
  cerca(p, S, [[110, 216], [128, 222], [146, 224]], 3, 0.3); cerca(p, S, [[-30, 380], [-52, 392], [-74, 396]], 4, 0.4); cerca(p, S, [[300, 330], [312, 326], [320, 322]], 5, 0.3);
  // redil abandonado perto da várzea, e a barraca de quem mede a mata
  palicada(S, anel(-190, 44, 4.5, 3.6, 0.4, 5.2), [], 1.3);
  barraca(S, -72, -118, 0.6, "#7a8a5a", "#b0bc84"), fogo(S, -68, -116, 0.8);
  // o carro do leite, sem roda
  add(S, carroca(false), 184, 172, 0.9), S.block(184, 172, 1.3), sombra(S, 184, 172, 2.6);
  p.push(...mv(caixas(120), roadX(-60) + 6, -58, 0.4), feno(300, 316, 1.5, 6), feno(302.4, 317.6, 1.2, 7));
  add(S, p);
}
export function valeMarcos(S: Site) {
  usaMapa(0, onRoad);
  for (const f of [palheiros, casaDoAbilio, forte, colmeal, irmaos, corte, vinhedo, capela, pouso, vau, pedreira, penha, cruzeiro, covas, uivos, marcosDePano, fria, lameiro, veu, beiras]) f(S);
  usaMapa(EZ, noCaminho);
}

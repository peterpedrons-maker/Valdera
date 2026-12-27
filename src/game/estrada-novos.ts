import * as THREE from "three";
import { DETAIL } from "./detail";
import { add, anel, bandeira, barraca, bau, caveira, cerca, coluna, fogo, mv, osso, palicada, pau, pedra, pilar, placa, sombra, viga, vigia } from "./estrada-marcos";
import { CELL, deadTree, placed, standing } from "./flora";
import { C, drum, pc } from "./kit";
import { barris, casaCaida, covas, escudo, feno, lanca, matacao, meda, pilha, poco, sacos, telheiro, toco } from "./obras";
import { lampPostGeo, rng, scarecrowGeo, woodpileGeo } from "./props";
import { SURF } from "./surface";
import { type Site, add as addW, ball, box, carroca, cyl, den, smooth } from "./village";
import { EZ, NOVOS_E as N, estradaX, leitoZ, noCaminho } from "../sim/data/estrada";

// Os lugares que nasceram com a Estrada Velha grande. Cada um explica por que está ali (textos em sim/data/notas.ts).
type Geo = THREE.BufferGeometry;
const RED = "#8a2f2a", REDT = "#b04a3c";
// marco de légua do império: base, coluna quadrada e a tabuleta com os riscos
const marco = (x: number, z: number, h: number, n: number): Geo[] => mv([
  pedra(1.5, 0.4, 1.5, [0, 0.18, 0], [0, 0, 0], n), pedra(1.05, 0.34, 1.05, [0, 0.52, 0], [0, 0, 0], n + 1), pc(box(0.72, h, 0.72, 0.08), "#8f8679", [0, 0.6 + h / 2, 0], { surf: SURF.cantaria, top: "#c2b8a8" }), pedra(0.95, 0.24, 0.95, [0, h + 0.7, 0], [0, 0, 0], n + 2),
  ...Array.from({ length: Math.min(n, 10) }, (_, i) => pc(box(0.07, 0.34, 0.03), "#3a342e", [-0.22 + (i % 5) * 0.11, h * 0.72 - Math.floor(i / 5) * 0.46, 0.37], { tex: 0, vary: 0 })),
], x, z);

function legua1(S: Site) {
  const [x, z] = N.legua1, p: Geo[] = [...marco(-3, -2, 2.6, 1)], r = rng(71);
  den(S, x + 7, z - 5 + EZ, -0.5, 1.05, 171, true);
  for (let i = 0; i < 8; i++) p.push(...osso((r() - 0.5) * 12, 1 + r() * 5, r() * 6));
  p.push(...sacos(-7.6, 3.4, 4, "#a89470"), matacao(9.8, 0.2, 1.6, [1.1, 0.8, 1], 72));
  add(S, p, x, z), sombra(S, x - 3, z - 2, 2);
  add(S, mv(carroca(false), 0, 0, 0, 0.95, 0, 1.3), x - 8, z + 2, 0.5), sombra(S, x - 8, z + 2, 3);
}
function trigo(S: Site) {
  const [x, z] = N.trigo, p: Geo[] = [], lv: Geo[] = [], r = rng(83);
  cerca(p, S, [[x - 13, z - 9], [x - 4, z - 11], [x + 9, z - 10], [x + 14, z - 4]], 7, 0.35), cerca(p, S, [[x - 14, z + 8], [x - 2, z + 11]], 8, 0.4);
  add(S, p);
  for (let i = 0; i < 150; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 12, X = Math.cos(a) * d, Z = Math.sin(a) * d * 0.75; if (noCaminho(x + X, z + Z + EZ, 0.6) || Math.hypot(X - 2, Z) < 3) continue; lv.push(placed(standing(CELL.wheat, 1, 0.9, 2, "#8a6c30", "#e8d08c", i % 7), [X, -0.05, Z], 0.9 + r() * 0.4, r() * 6)); }
  addW(S, lv, x, z + EZ, 0, S.leaf).castShadow = false;
  // o arado parou no meio do rego, e o espantalho caiu olhando pra ele
  const q: Geo[] = [viga(0.14, 0.14, 2.6, [2, 0.55, 0.3], [0.16, 0.4, 0]), viga(0.1, 0.1, 1.2, [1.5, 0.85, 1.4], [-0.6, 0.4, 0.2]), viga(0.1, 0.1, 1.2, [2.6, 0.85, 1.2], [-0.6, 0.4, -0.2]), smooth(new THREE.ConeGeometry(0.24, 0.8, 5), C.iron, [2.4, 0.2, -0.9], [1, 1, 0.4], C.ironT, DETAIL.metal, [2.2, 0.4, 0]), placed(scarecrowGeo(), [-2.4, 0.3, 1.6], 1, 0.8, -1.35)];
  for (let i = 0; i < 5; i++) q.push(pc(box(0.7, 0.14, 3.4, 0.06), "#5a4430", [3.6 + i * 0.95, 0.03, -0.4], { surf: SURF.terra, top: "#7a5e42" }));
  add(S, q, x, z), sombra(S, x + 2, z, 2.4);
}
function ursos(S: Site) {
  const [x, z] = N.ursos, p: Geo[] = [], r = rng(91);
  den(S, x - 2, z - 7 + EZ, 0.2, 1.6, 191, true);
  // a armadilha, fechada por dentro
  p.push(...Array.from({ length: 14 }, (_, i) => smooth(new THREE.ConeGeometry(0.06, 0.34, 5), C.iron, [5 + Math.cos(i * 0.449) * 0.72, 0.3, 2 + Math.sin(i * 0.449) * 0.72], 1, C.ironT, DETAIL.metal, [Math.sin(i * 0.449) * 0.5, 0, -Math.cos(i * 0.449) * 0.5])), smooth(new THREE.TorusGeometry(0.76, 0.06, 6, 20), C.iron, [5, 0.12, 2], 1, C.ironT, DETAIL.metal, [Math.PI / 2, 0, 0]));
  for (const [dx, dz, k] of [[-8, 2, 1.1], [8, -3, 1], [-6, 6, 0.9]] as const) { p.push(...mv([deadTree(2)], dx, dz, dx, 0)); for (let i = 0; i < 4; i++) p.push(pc(box(0.05, 0.9 * k, 0.03), "#d8b888", [dx - 0.18 + i * 0.12, 1.3, dz + 0.27], { r: [0, 0, 0.2], tex: 0, vary: 0 })); sombra(S, x + dx, z + dz, 1.5); }
  for (let i = 0; i < 12; i++) p.push(...osso((r() - 0.5) * 11, -1 + r() * 7, r() * 6, 1.1)); p.push(...caveira(1.8, 0.4, 0.4, 1.4));
  add(S, p, x, z);
}
function matadouro(S: Site) {
  const [x, z] = N.matadouro, p: Geo[] = [...telheiro(0, -4, 7, 3.6, "lasca", 33, 2.7, 0.2)], r = rng(103);
  // ganchos na viga, cepo com o cutelo, tina e o monte de osso que foi crescendo
  p.push(viga(6.6, 0.16, 0.16, [0, 2.45, -4]));
  for (let i = 0; i < 6; i++) { const X = -2.7 + i * 1.08; p.push(smooth(cyl(0.02, 0.02, 0.7, 5), C.iron, [X, 2.05, -4]), smooth(new THREE.TorusGeometry(0.1, 0.025, 5, 10, 4.4), C.iron, [X, 1.66, -4], 1, C.ironT, DETAIL.metal)); if (i === 1 || i === 4) p.push(smooth(ball(0.3), "#8a3a32", [X, 1.25, -4], [0.6, 1.7, 0.7], "#b05848")); }
  p.push(toco(-2.4, -0.6, 1.7, 5), pc(box(0.5, 0.26, 0.04, 0.01), C.iron, [-2.3, 0.86, -0.6], { r: [0, 0.3, 0.5], surf: SURF.ferro }), pau([-2.02, 1.12, -0.7], 0.4, 0.03, [0, 0, -1]), drum(0.75, 0.62, 0.7, 14, SURF.madeira, "#6b4a30", "#8a6442", [2.6, 0, -1]), pc(cyl(0.62, 0.62, 0.03, 14), "#4a1a18", [2.6, 0.6, -1], { tex: 0 }));
  for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = r() ** 0.7 * 2.6; p.push(...(i % 7 ? osso(6.5 + Math.cos(a) * d, 2 + Math.sin(a) * d, r() * 6, 0.9 + r() * 0.5) : mv(caveira(0, 0, r() * 6, 1.1), 6.5 + Math.cos(a) * d * 0.6, 2 + Math.sin(a) * d * 0.6, 0, 0.18))); }
  add(S, p, x, z), sombra(S, x, z - 4, 5, 0.75);
  const q: Geo[] = []; cerca(q, S, [[x - 13, z + 7], [x - 13, z - 5], [x - 6, z - 9]], 13, 0.2), cerca(q, S, [[x - 13, z + 7], [x - 4, z + 9]], 14, 0.25); add(S, q);
}
function legiao(S: Site) {
  const [x, z] = N.legiao, p: Geo[] = [...covas(-5, -2, 4, 3, 41, { laje: true }), ...covas(6, -2, 3, 3, 42, { laje: true })];
  // o centurião de pedra, sem a cabeça e sem a espada
  p.push(pedra(1.9, 0.5, 1.9, [0.6, 0.22, -4], [0, 0, 0], 3), pedra(1.4, 0.5, 1.4, [0.6, 0.66, -4], [0, 0, 0], 4), pc(cyl(0.34, 0.5, 1.6, 12), "#8f8679", [0.6, 1.7, -4], { surf: SURF.pedra, top: "#c2b8a8" }), pc(box(1.15, 0.6, 0.6, 0.16), "#8f8679", [0.6, 2.6, -4], { surf: SURF.pedra, top: "#c2b8a8" }), pedra(0.28, 0.9, 0.3, [1.12, 2.1, -3.8], [0.4, 0, 0.1], 5), matacao(2.4, 0.2, -2.4, [0.32, 0.34, 0.36], 44, "#8f8679", "#c2b8a8"));
  p.push(...coluna(-11, 5, 3.2, 6), ...coluna(11, 5, 1.3, 8), ...escudo(4.4, 2.6, 0.4, "#7a2c28"), ...lanca(-1.6, -5.4, 2.4, 0.08, 0.1, "#7a2c28"));
  add(S, p, x, z), sombra(S, x + 0.6, z - 4, 2.4);
}
function carvoaria(S: Site) {
  const [x, z] = N.carvoaria, p: Geo[] = [...meda(S, EZ, x - 6, z - 4, 1.1, true, 1), ...meda(S, EZ, x + 1, z - 7, 0.95, true, 2), ...meda(S, EZ, x + 7.6, z - 2.4, 0.8, false, 3)];
  p.push(...mv([placed(woodpileGeo(15), [0, 0, 0], 1.2)], x - 9.6, z + 3.4, 1.4), ...mv([placed(woodpileGeo(16), [0, 0, 0], 1.1)], x + 10.6, z + 4, 1.7), ...barris(x + 4.6, z + 4.6, 5, 161, RED), ...sacos(x - 3, z + 4.8, 5, "#3a332e"), viga(0.9, 0.35, 1.2, [x - 1.6, 0.5, z + 2.4], [0.1, 0.5, 0]));
  add(S, p), barraca(S, x - 1, z + 8.4, 3.1, "#4a4038", "#6e6052"), fogo(S, x + 1.6, z + 1.2, 0.8);
}
function polvora(S: Site) {
  const [x, z] = N.polvora, p = casaCaida(S, EZ, x - 1, z - 4, 9, 6, { seed: 205, queimada: true, h: 3, resto: 0.55, vigas: 6 }), r = rng(207);
  // a cratera de quando estourou, e o que a quadrilha guarda agora do lado de fora
  p.push(pc(cyl(2.8, 2.2, 0.05, 20), "#1c1714", [x - 1, 0.04, z - 4], { tex: 0, top: "#2c2420", vary: 0 }));
  for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = 5 + r() * 6; p.push(pedra(0.4 + r() * 0.4, 0.3, 0.4, [x - 1 + Math.cos(a) * d, 0.12, z - 3 + Math.sin(a) * d * 0.8], [r(), r() * 3, 0], i)); }
  p.push(...barris(x + 7.4, z + 1.6, 6, 211, RED), ...barris(x - 9.6, z + 2.6, 5, 212, RED), ...telheiro(x + 7.6, z + 1.6, 4, 3.2, "lasca", 19, 2.4), ...pilha(x + 3.4, z + 5.4, 213, 0.4));
  add(S, p), barraca(S, x - 4.6, z + 6.8, 2.7, "#6a4a3a", "#9a7458"), fogo(S, x - 0.4, z + 6.2, 0.8);
  for (const s of [-1, 1]) add(S, bandeira(3.2, RED, REDT), x + s * 11, z - 1).userData.soft = true;
}
function cabras(S: Site) {
  const [x, z] = N.cabras, p: Geo[] = [], r = rng(221);
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = 8 + r() * 5; p.push(matacao(Math.cos(a) * d, 0.1, Math.sin(a) * d * 0.8, [0.8 + r(), 0.6 + r() * 0.8, 0.8 + r() * 0.8], 230 + i)); }
  // pedra de sal lambida até ficar em pé fino, e o cercado do pastor
  p.push(pc(cyl(0.2, 0.5, 1.1, 9), "#c8c0b4", [1.4, 0.5, 1], { surf: SURF.pedra, top: "#f0eae0" }), pedra(0.9, 0.2, 0.9, [1.4, 0.05, 1], [0, 0.3, 0], 2));
  add(S, p, x, z), sombra(S, x + 1.4, z + 1, 1.4);
  const q: Geo[] = []; cerca(q, S, anel(x - 3, z + 5, 6, 4.4, 0.4, 5.4, 12), 23, 0.3), q.push(...telheiro(x - 6, z + 5.4, 3, 2.4, "palha", 24, 2.1, 0.2)); add(S, q);
}
function lancas(S: Site) {
  const [x, z] = N.lancas, p: Geo[] = [], r = rng(241);
  for (let i = 0; i < 34; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 13, X = Math.cos(a) * d, Z = Math.sin(a) * d * 0.8; if (noCaminho(x + X, z + Z + EZ, 0.8)) continue; p.push(...lanca(X, Z, 2 + r() * 0.6, (r() - 0.5) * 0.7, (r() - 0.5) * 0.7, i % 9 === 0 ? "#7a2c28" : undefined)); if (i % 4 === 0) p.push(...escudo(X + 0.9, Z + 0.4, r() * 3, i % 8 ? "#7a2c28" : "#5a4a3a")); if (i % 5 === 0) p.push(...caveira(X - 0.8, Z + 0.6, r() * 6, 0.9), ...osso(X - 0.4, Z + 1, r() * 6)); }
  // o estandarte, o único que ainda está de pé direito
  p.push(...mv(bandeira(4.6, "#7a2c28", "#a84438"), 0, -2), pedra(1.3, 0.5, 1.3, [0, 0.2, -2], [0, 0, 0], 4));
  add(S, p, x, z).userData.soft = true, sombra(S, x, z - 2, 1.8);
}
function ermida(S: Site) {
  const [x, z] = N.ermida, p = casaCaida(S, EZ, x, z - 3, 6, 8, { seed: 251, surf: SURF.cantaria, c: "#8c8276", t: "#b8ad9d", h: 3.4, resto: 0.8, vigas: 2 });
  p.push(pedra(1.6, 0.85, 0.8, [x, 0.42, z - 5.6], [0, 0, 0], 2), ...[-0.5, 0.1, 0.5].map((d) => smooth(cyl(0.06, 0.07, 0.24, 8), "#e8dcc0", [x + d, 0.96, z - 5.5], 1, "#fff6dc", DETAIL.none)));
  // o sino no cavalete, e os ninhos em cima dele
  for (const s of [-1, 1]) p.push(viga(0.2, 3, 0.2, [x + 6 + s, 1.5, z + 2], [0, 0, s * -0.08]));
  p.push(viga(2.6, 0.22, 0.22, [x + 6, 3, z + 2]), pc(cyl(0.2, 0.44, 0.7, 14), "#8a6a2c", [x + 6, 2.5, z + 2], { surf: SURF.ferro, top: "#d0a850" }));
  for (const [dx, dy, dz] of [[6, 3.16, 2], [-2.8, 3.1, -6.6], [2.8, 2.7, -6.4]] as const) p.push(smooth(new THREE.TorusGeometry(0.36, 0.14, 6, 14), "#4a3a2a", [x + dx, dy, z + dz], 1, "#6e583e", DETAIL.bark, [Math.PI / 2, 0, 0]));
  add(S, p), add(S, mv([deadTree(1)], 0, 0), x - 7, z + 1), sombra(S, x + 6, z + 2, 2), sombra(S, x - 7, z + 1, 1.6);
}
function tulha(S: Site) {
  const [x, z] = N.tulha, p = casaCaida(S, EZ, x, z - 4, 13, 7, { seed: 261, surf: SURF.cantaria, c: "#8a8074", t: "#b4a998", h: 3.6, resto: 0.75, vigas: 6 }), r = rng(263);
  // o trigo que vazou: vinte anos de chuva em cima
  for (const [dx, dz, k] of [[-3, -4, 1.9], [2.6, -4.6, 1.5], [0.4, 1.6, 1.3]] as const) p.push(smooth(new THREE.SphereGeometry(1, 16, 7, 0, 6.283, 0, 1.571), "#7a6434", [x + dx, -0.08, z + dz], [k, 0.5 * k, k * 0.9], "#a88c4c"));
  p.push(...sacos(x + 7.6, z + 1.8, 8, "#8a7a52"), ...sacos(x - 8.6, z + 0.6, 6, "#9a8a5e"), ...coluna(x - 4.6, z + 1.6, 3.2, 4), ...coluna(x + 4.6, z + 1.6, 2, 6));
  for (let i = 0; i < 10; i++) p.push(...osso(x + (r() - 0.5) * 16, z + 1 + r() * 6, r() * 6, 0.6));
  add(S, p), add(S, carroca(false), x - 7, z + 6.6, 0.3), sombra(S, x - 7, z + 6.6, 2.8);
}
function muda(S: Site) {
  const [x, z] = N.muda, p: Geo[] = [...telheiro(x, z - 6, 13, 3.6, "telhaVelha", 27, 2.7, 0.24)];
  // seis baias com cocho, uma com o nome do cavalo ainda na tábua
  for (let i = 0; i <= 6; i++) p.push(viga(0.12, 1.2, 3.2, [x - 6.3 + i * 2.1, 0.6, z - 6], [0, 0, 0], "#5e4632", "#80644a", i));
  p.push(viga(12.8, 1.5, 0.12, [x, 0.75, z - 7.7]));
  for (let i = 0; i < 6; i++) p.push(viga(1.3, 0.4, 0.46, [x - 5.25 + i * 2.1, 0.5, z - 7.2], [0, 0, 0], "#6b5238", "#8d7050"));
  p.push(feno(x + 8.6, z - 5, 1.7, 9), feno(x + 9.8, z - 2.6, 1.2, 10), viga(2.8, 0.5, 0.8, [x - 8.4, 0.3, z - 1.4], [0, 1.4, 0], "#6b5238", "#8d7050"), pc(box(0.5, 0.04, 2.4), "#4a7088", [x - 8.4, 0.54, z - 1.4], { r: [0, -0.17, 0], tex: 0 }), ...pilha(x + 5.6, z + 5, 271, 0.7));
  for (let i = 0; i < 12; i++) p.push(smooth(new THREE.TorusGeometry(0.13, 0.03, 5, 10, 4.6), C.iron, [x - 4.6 + (i % 4) * 0.2, 0.05 + Math.floor(i / 4) * 0.06, z + 2.6 + (i % 3) * 0.16], 1, C.ironT, DETAIL.metal, [Math.PI / 2, 0, i]));
  add(S, p), sombra(S, x, z - 6, 7.5, 0.75), barraca(S, x + 0.6, z + 7.6, 3.3, "#6a4a3a", "#9a7458"), fogo(S, x - 3, z + 5.4, 0.8);
}
function legua10(S: Site) {
  const [x, z] = N.legua10, p: Geo[] = [], r = rng(281);
  // o marco maior da estrada, em cima de quatro degraus
  for (let i = 0; i < 4; i++) p.push(pedra(5 - i * 1.05, 0.36, 5 - i * 1.05, [0, 0.16 + i * 0.34, 0], [0, 0, 0], i));
  p.push(...mv(marco(0, 0, 5.2, 10), 0, 0, 0, 1.2));
  for (const [dx, dz, k] of [[-7, 3, 1], [7.4, 4, 0.9]] as const) { for (let i = 0; i < 40; i++) { const a = r() * 6.283; p.push(smooth(cyl(0.025, 0.05, 1.1 + r() * 0.5, 5), "#6a5238", [dx + Math.cos(a) * 1.1 * k, 0.1 + r() * 0.4, dz + Math.sin(a) * 1.1 * k], 1, "#a88c64", DETAIL.bark, [0, -a, Math.PI / 2])); } p.push(smooth(ball(0.26), "#d8ccb0", [dx, 0.3, dz], [1, 1.3, 1], "#f4ecd8", DETAIL.plaster)); sombra(S, x + dx, z + dz, 2); }
  for (let i = 0; i < 14; i++) p.push(...osso((r() - 0.5) * 15, 3 + r() * 6, r() * 6, 0.9));
  add(S, p, x, z), sombra(S, x, z, 4.4);
}
function alfandega(S: Site) {
  const [x, z] = N.alfandega, p = casaCaida(S, EZ, x, z - 6, 12, 6, { seed: 291, surf: SURF.cantaria, c: "#8a8074", t: "#b4a998", h: 3.8, resto: 0.85, vigas: 3 });
  // a balança de pesar carroça, que hoje pesa bolsa
  p.push(drum(0.5, 0.44, 0.6, 12, SURF.pedra, "#857c71", "#aca192", [x + 6.6, 0, z + 1.6]), pau([x + 6.6, 1.7, z + 1.6], 2.6, 0.11), viga(3.6, 0.16, 0.16, [x + 6.6, 2.9, z + 1.6], [0, 0, 0.1]));
  for (const s of [-1, 1]) p.push(smooth(cyl(0.018, 0.018, 1.3, 5), C.iron, [x + 6.6 + s * 1.65, 2.2 + s * 0.16, z + 1.6]), smooth(cyl(0.6, 0.45, 0.12, 14), C.iron, [x + 6.6 + s * 1.65, 1.5 + s * 0.16, z + 1.6], 1, C.ironT, DETAIL.metal));
  p.push(...pilha(x - 7.6, z + 0.4, 293, 0.3), ...pilha(x - 9.4, z + 2.6, 296, 1.4), ...barris(x + 9.4, z - 2.4, 5, 297, RED), ...bau(x - 2.6, z + 0.8, 0.3, true), viga(2, 0.1, 0.9, [x, 0.84, z + 0.4]), ...[-0.8, 0.8].map((d) => viga(0.12, 0.8, 0.7, [x + d, 0.42, z + 0.4])));
  add(S, p), vigia(S, x - 11.4, z - 5, 0.4, RED, REDT), barraca(S, x + 11, z + 5, -1.3, "#5e5648", "#8c8068"), barraca(S, x - 9.6, z + 7.4, 2.2, "#6a4a3a", "#9a7458"), fogo(S, x + 1.4, z + 5.4, 1, true);
  for (const s of [-1, 1]) add(S, bandeira(4.2, RED, REDT), x + s * 4, z - 2.6).userData.soft = true;
}
function olheiros(S: Site) {
  const [x, z] = N.olheiros, p: Geo[] = [];
  vigia(S, x - 5, z - 5, 0.3, RED, REDT), vigia(S, x + 7, z - 3, -0.4, RED, REDT);
  // espelho de sinal no tripé: três lampejos, carroça sozinha
  for (let i = 0; i < 3; i++) p.push(pau([1 + Math.cos(i * 2.09) * 0.4, 0.75, -1 + Math.sin(i * 2.09) * 0.4], 1.6, 0.045, [Math.sin(i * 2.09) * -0.45, 0, Math.cos(i * 2.09) * 0.45]));
  p.push(smooth(cyl(0.5, 0.5, 0.05, 18), "#b8c8d4", [1, 1.7, -0.9], 1, "#f0f8ff", DETAIL.metal, [1.1, 0, 0]), smooth(new THREE.TorusGeometry(0.5, 0.05, 6, 18), C.gold, [1, 1.7, -0.9], 1, C.goldT, DETAIL.metal, [1.1 - Math.PI / 2, 0, 0]), ...pilha(-1.6, 5, 311, 0.8), ...sacos(4, 4.6, 4));
  add(S, p, x, z), barraca(S, x - 7.4, z + 4, 1.9, "#6a4a3a", "#9a7458"), fogo(S, x + 0.4, z + 3, 0.8), palicada(S, anel(x, z, 12, 9, Math.PI * 1.1, Math.PI * 1.9, 14), [], 2);
}
// ---- Légua Sete: a vila que paga pra ser esquecida
function legua7(S: Site) {
  const p: Geo[] = [...marco(9.6, -199, 3.2, 7), ...poco(S, EZ, 26, -199, "telhaVelha"), ...sacos(38.4, -203, 4), ...pilha(1, -203, 331, 0.5), ...mv([placed(woodpileGeo(33), [0, 0, 0], 1)], 14.6, -213.6, 0.1)];
  // horta de repolho, e o varal
  for (const k of [0, 1.7, 3.4]) { p.push(viga(6, 0.24, 1, [38, 0.09, -222 - k], [0, 0, 0], "#5e432e", "#73553a")); for (let i = 0; i < 7; i++) p.push(smooth(ball(0.24), "#5a7a3a", [35.4 + i * 0.86, 0.3, -222 - k], [1, 0.75, 1], "#a8c070")); }
  for (const s of [-1, 1]) p.push(pau([12 + s * 2.4, 1, -219], 2, 0.07)); p.push(viga(4.8, 0.03, 0.03, [12, 1.95, -219]));
  for (let i = 0; i < 5; i++) p.push(pc(box(0.62, 0.8, 0.03, 0.01), ["#d8ccb4", "#8a4a5a", "#c8bca0", "#4a6a8a", "#d8ccb4"][i], [10.4 + i * 0.82, 1.5, -219], { surf: SURF.pano, vary: 0 }));
  p.push(placed(lampPostGeo(), [20, 0, -203.4]), placed(lampPostGeo(), [0, 0, -196.6])); S.lamps.push([20, 2.6, -203.4 + EZ], [0, 2.6, -196.6 + EZ]);
  add(S, p), sombra(S, 9.6, -199, 1.8), fogo(S, 18, -193, 0.9, true), add(S, carroca(true), 1.6, -186, 0.4), sombra(S, 1.6, -186, 3), placa(S, 6, -190, [0, Math.PI / 2, -Math.PI / 2]);
  const q: Geo[] = []; cerca(q, S, [[33, -219], [43, -219], [43, -228], [33, -228], [33, -224]], 35, 0.02); add(S, q);
}
// ---- o que se vê de um lugar pro outro: léguas, colunas, o resto do aqueduto, a caravana que não chegou
function beira(S: Site) {
  const p: Geo[] = [], r = rng(606);
  for (const z of [300, 246, 198, 88, 24, -20, -140, -168, -252, -286, -338]) {
    const x = estradaX(z) - 3.7;
    p.push(pedra(0.5, 1.1, 0.34, [x, 0.5, z], [0, 0.1, 0], Math.round(z + 400)), pc(new THREE.CylinderGeometry(0.25, 0.25, 0.34, 10, 1, false, 0, Math.PI), "#9a9184", [x, 1.04, z], { r: [Math.PI / 2, 0, Math.PI / 2], surf: SURF.pedra, top: "#c2b8a8" })), sombra(S, x, z, 0.8);
  }
  for (const [z, s, h] of [[288, 1, 3.4], [272, -1, 1.4], [232, 1, 2.4], [214, -1, 3.4], [180, 1, 1.2], [164, -1, 3.4], [96, 1, 3.4], [82, -1, 1.8], [32, 1, 2.2], [8, -1, 3.4], [-34, 1, 1.3], [-58, -1, 3.4], [-128, 1, 3.4], [-152, -1, 1.6], [-176, 1, 2.4], [-246, -1, 3.4], [-268, 1, 1.4], [-306, 1, 3.4], [-326, -1, 2.2], [-352, 1, 3.4]] as const) {
    const x = estradaX(z) + s * 4.3; p.push(...coluna(x, z, h, Math.round(z + 420))), sombra(S, x, z, 1.3);
    if (h < 2.6) for (let k = 0; k < 2; k++) p.push(...mv([drum(0.38, 0.36, 1, 12, SURF.pedra, "#9a9184", "#c2b8a8", [0, -0.5, 0])], x + s * (1.4 + k * 1.15), z + (r() - 0.5), r() * 0.6, 0.3, Math.PI / 2, 0));
  }
  // o aqueduto vinha dos arcos até a fonte da encruzilhada: sobraram os pés
  for (let i = 0; i < 9; i++) { const u = i / 9, x = 46 + u * 176, z = 114 + u * 9 + Math.sin(i * 2) * 1.2; if (!noCaminho(x, z + EZ, 1.6)) p.push(...pilar(x, z, [3.1, 1.3, 2.4, 0.9, 3.4, 1.6, 2.8, 1.1, 2.2][i], i)), sombra(S, x, z, 2.4, 0.7); }
  add(S, p);
  add(S, mv(carroca(false), 0, 0, 0, 0.95, 0, 1.3), estradaX(-20) + 7, -20, 0.7), sombra(S, estradaX(-20) + 7, -20, 3);
  add(S, carroca(true), 60, leitoZ(60) + 9, 0.6), sombra(S, 60, leitoZ(60) + 9, 3);
  // pousos de uma noite: três fogueiras frias e uma acesa
  barraca(S, -40, 280, 0.7, "#7a6a48", "#ac9a6c"), fogo(S, -36, 283, 0.8), barraca(S, 160, 20, 2, "#5e6a48", "#8c9a68"), fogo(S, 156, 24, 0.8), barraca(S, -250, -130, 1, "#6a4a3a", "#9a7458"), fogo(S, -246, -127, 0.8);
  placa(S, estradaX(300) + 4, 300, [0, Math.PI / 2]), placa(S, estradaX(4) - 4, 4, [Math.PI, Math.PI / 2]), placa(S, estradaX(-46) + 4.2, -44, [0, Math.PI / 2]), placa(S, estradaX(-298) + 4, -296, [0, Math.PI, Math.PI / 2]);
}
export function* estradaNovos(S: Site): Generator<void> {
  for (const f of [legua1, trigo, ursos, matadouro, legiao, carvoaria, polvora, cabras, lancas, ermida, tulha, muda, legua10, alfandega, olheiros, legua7, beira]) f(S), yield;
}

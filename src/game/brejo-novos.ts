import * as THREE from "three";
import { boia, bote, canoa, chapaDePreco, fecha, mole, nova, palafita, peixe, poste, rede, varalDeRede, velha, CAPIM, VE, VET } from "./brejo-marcos";
import { DETAIL } from "./detail";
import { add, caixas, caveira, cerca, fogo, mv, osso, pau, pedra, pilar, placa, sombra, viga } from "./estrada-marcos";
import { CELL, deadTree, mangue as arvoreMangue, placed, standing, tube } from "./flora";
import { C, drum, house, pc, roof } from "./kit";
import { barris, feno, sacos, telheiro } from "./obras";
import { rng, scarecrowGeo } from "./props";
import { SURF } from "./surface";
import { type Site, add as addW, ball, box, carroca, cyl, lathe, pot, smooth } from "./village";
import { FZ, NIVEL, NOVOS_F as N, VOLTAS_F, agua, noCaminho } from "../sim/data/brejo";

// Os lugares que nasceram com o Brejo grande. Cada um explica por que está ali (textos em sim/data/notas.ts).
type Geo = THREE.BufferGeometry;
type V3 = [number, number, number];
const BAR = "#a8603c", BART = "#d48e5e", CO = "#b0683a", COT = "#e8a468";
const chato = (g: Geo, c: string, p: V3, r: V3 = [0, 0, 0], t = c) => pc(g, c, p, { tex: 0, top: t, vary: 0, r });
const pano = (w: number, h: number, d: number, c: string, p: V3, r: V3 = [0, 0, 0], t = c) => pc(box(w, h, d, Math.min(w, h, d) * 0.3), c, p, { surf: SURF.pano, top: t, r });
const livre = (x: number, z: number, k = 0.8) => !noCaminho(x, z + FZ, k);
const folhas = (S: Site, l: Geo[], x: number, z: number) => { if (l.length) addW(S, l, x, z + FZ, 0, S.leaf).userData.soft = true; };
const talha = (x: number, z: number, k = 1): Geo => smooth(lathe([[0.001, 0], [0.3, 0.02], [0.5, 0.4], [0.46, 0.8], [0.26, 1.04], [0.32, 1.14], [0.26, 1.13], [0.001, 0.9]], 16), BAR, [x, 0, z], k, BART);

function canavial(S: Site) {
  const [x, z] = N.canavial, lv: Geo[] = [], p: Geo[] = [], r = rng(1201);
  for (let j = -9; j < 9; j += 1.3) for (let i = -13; i < 13; i += 1.15) { const X = i + (r() - 0.5) * 0.5, Z = j + (r() - 0.5) * 0.4; if (!livre(x + X, z + Z, 1.1) || Math.hypot(X / 7.4, (Z - 1) / 5.4) < 1 || r() < 0.18) continue; lv.push(placed(standing(CELL.tall, 0.8, 2.1 + r() * 0.7, 3, "#5a7036", "#c4cc70", i), [X, 0, Z], 1, r() * 6)); }
  folhas(S, lv, x, z);
  // a moenda parada no meio: três rolos, a almanjarra, e a cana que ainda está na boca
  p.push(viga(2.4, 0.24, 1.3, [-1, 0.4, -2], [0, 0, 0], "#6a4a30", "#94704a"), ...[-0.6, 0, 0.6].map((d) => smooth(cyl(0.3, 0.3, 1.3, 14), "#6a4a30", [-1 + d, 1.15, -2], 1, "#a07a50", DETAIL.wood)), viga(2.4, 0.24, 1.1, [-1, 1.9, -2]), viga(6.4, 0.2, 0.2, [0.6, 2.15, -1.6], [0, 0.35, 0.03]));
  for (let i = 0; i < 9; i++) p.push(tube([[-1.4 + (i % 3) * 0.1, 0.9 + (i % 4) * 0.08, -1.2 - i * 0.05], [-1.6 - (i % 3) * 0.2, 0.7, 0.6 + (i % 4) * 0.2]], [0.035, 0.03], "#8a8a44", "#c8c878", 5));
  p.push(...mv(Array.from({ length: 16 }, (_, i) => tube([[-1.3, 0.12 + Math.floor(i / 6) * 0.1, (i % 6) * 0.11], [1.3, 0.14 + Math.floor(i / 6) * 0.1, (i % 6) * 0.11 + 0.05]], [0.05, 0.045], "#7a7a3c", "#bcbc6c", 5)), 3.4, 1.6, 0.3));
  add(S, p, x, z), S.block(x - 1, z - 2 + FZ, 1.1), sombra(S, x - 1, z - 2, 2.2), sombra(S, x + 3.4, z + 1.8, 1.6);
}
function pitus(S: Site) {
  const [x, z] = N.pitus, p: Geo[] = [], r = rng(1211);
  // três rodas de estaca, uma dentro da outra: pitu entra andando de costas e não acha a saída
  for (const [R, n, a0] of [[8.4, 46, 0.4], [5.6, 32, 2.6], [3, 18, 4.4]] as const) for (let i = 0; i < n; i++) { const a = a0 + 0.35 + (i / n) * 5.6, X = Math.cos(a) * R, Z = -1 + Math.sin(a) * R * 0.72; if (!livre(x + X, z + Z, 0.7)) continue; p.push(pau([X, 0.45, Z], 1.3 + r() * 0.4, 0.06, [(r() - 0.5) * 0.1, 0, (r() - 0.5) * 0.1], VE, VET)); if (R > 8) S.block(x + X, z + Z + FZ, 0.3); }
  // covo de cipó: boca de funil
  for (let i = 0; i < 6; i++) { const X = 5 + (i % 3) * 1.2, Z = 5.4 + Math.floor(i / 3) * 1.1; p.push(...mv([smooth(cyl(0.34, 0.24, 1.0, 12), "#9a7a44", [0, 0.34, 0], 1, "#d0ac6c", DETAIL.grass, [0, 0, Math.PI / 2]), chato(cyl(0.18, 0.18, 0.02, 10), "#1a140e", [0.51, 0.34, 0], [0, 0, Math.PI / 2])], X, Z, r() * 0.6)); }
  p.push(...sacos(-6.4, 5.6, 3, "#9a9478")); add(S, p, x, z), sombra(S, x + 6.2, z + 6, 2.2), boia(S, bote("#5a6a3e", "#8c9e64"), x - 9.6, z + 4.4, 0.7);
}
function farinha(S: Site) {
  const [x, z] = N.farinha, p: Geo[] = [...telheiro(-1, -4, 9, 5, "palha", 1221, 2.7, 0.22)];
  // o forno de cobre, a roda de ralar e o tipiti pendurado, ainda pingando
  p.push(drum(1.3, 1.2, 0.7, 18, SURF.reboco, "#b0987a", "#d4c0a0", [-3, 0, -4]), smooth(cyl(1.24, 1.1, 0.14, 24), CO, [-3, 0.78, -4], 1, COT, DETAIL.metal), chato(cyl(1.0, 1.0, 0.03, 20), "#e8dcb8", [-3, 0.87, -4], [0, 0, 0], "#fff6dc"), pau([-2.2, 1.1, -3.2], 1.8, 0.03, [0.7, 0, 0.5]));
  p.push(...mv([smooth(new THREE.TorusGeometry(0.85, 0.09, 6, 26), VE, [0, 1.05, 0], 1, VET, DETAIL.wood), ...[0, 1, 2, 3].map((i) => velha(1.6, 0.08, 0.08, [0, 1.05, 0], [0, 0, i * 0.785])), viga(0.16, 1.2, 0.5, [-1.1, 0.6, 0]), viga(0.9, 0.5, 0.6, [1.2, 0.6, 0])], 1.6, -4.4, 0.2));
  for (const d of [3, 3.5]) p.push(smooth(cyl(0.13, 0.17, 1.3, 10), "#a88a4c", [d, 1.7, -3], 1, "#dcc080", DETAIL.grass));
  for (let i = 0; i < 26; i++) p.push(smooth(ball(0.13), "#6a4a34", [5.6 + ((i * 0.618) % 1) * 1.8, 0.1 + Math.floor(i / 10) * 0.16, -1.8 + ((i * 0.38) % 1) * 1.4], [2.2, 0.9, 0.9], "#9a7450"));
  p.push(...sacos(-6.6, -1, 6, "#e0d6bc"), ...barris(-7, -4.6, 2, 1222)); add(S, p, x, z), sombra(S, x - 1, z - 4, 5.6, 0.8), sombra(S, x + 6.4, z - 1.2, 1.6);
}
function ponte(S: Site) {
  const [x, z] = N.ponte, p: Geo[] = [], r = rng(1231);
  // um arco inteiro, um pela metade e o resto no chão. Atravessava o ribeirão que não existe mais
  for (const [dx, h] of [[-8, 3.2], [-2.4, 3.1], [6.8, 2]] as const) p.push(...pilar(dx, -5.4, h, Math.round(dx + 20))), S.block(x + dx, z - 5.4 + FZ, 1), sombra(S, x + dx, z - 5.4, 2);
  for (let i = 0; i < 9; i++) { const a = Math.PI * (0.06 + (i / 8) * 0.88); p.push(pedra(1.1, 0.8, 2, [-5.2 - Math.cos(a) * 2.5, 2.4 + Math.sin(a) * 1.5, -5.4], [0, 0, Math.PI / 2 - a], i)); }
  for (let i = 0; i < 4; i++) p.push(pedra(1.4, 0.4, 2.2, [-8 + i * 1.9, 4.5, -5.4], [0, 0, 0], i + 20));
  for (let i = 0; i < 9; i++) { const X = 0.6 + r() * 9, Z = -5.4 + (r() - 0.4) * 6; if (livre(x + X, z + Z, 0.9)) p.push(pedra(1.1 + r() * 0.7, 0.7, 1, [X, 0.26, Z], [r() * 0.5, r() * 3, r() * 0.4], i + 40)), S.block(x + X, z + Z + FZ, 0.6); }
  add(S, p, x, z), sombra(S, x + 5, z - 4, 4, 0.5); for (let i = -10; i <= 0; i++) S.block(x + i, z - 5.4 + FZ, 0.6);
}
function escola(S: Site) {
  const [x, z] = N.escola, p: Geo[] = [], q: Geo[] = [];
  // a água parou na altura do telhado, e a aula subiu: seis bancos na cumeeira e a lousa no oitão
  q.push(...roof({ w: 8.6, d: 5.4, rise: 1.9, y: 0.35, kind: "telhaVelha", seed: 1241, over: 0.4, gable: 0.35, sag: 0.1 }));
  boia(S, q, x - 1, z - 5.4), fecha(S, x - 1, z - 5.4, 8.6, 5), sombra(S, x - 1, z - 5.4, 5.4, 0.7);
  p.push(pc(box(2.6, 1.5, 0.12, 0.03), "#2a3a34", [5.8, 1.5, -4.4], { surf: SURF.madeira, top: "#4a5e54" }), viga(2.9, 0.12, 0.16, [5.8, 2.28, -4.4]), pau([4.7, 1, -4.5], 2.2, 0.07), pau([6.9, 1, -4.5], 2.2, 0.07)); for (let i = 0; i < 9; i++) p.push(chato(box(0.16, 0.24 - (i % 3) * 0.05, 0.02), "#e8e8dc", [4.9 + (i % 5) * 0.4, 1.8 - Math.floor(i / 5) * 0.5, -4.32], [0, 0, (i % 2) * 0.3]));
  for (let i = 0; i < 6; i++) p.push(...mv([nova(0.8, 0.07, 0.42, [0, 0.42, 0]), velha(0.8, 0.44, 0.06, [0, 0.66, -0.2]), ...[-0.3, 0.3].map((d) => velha(0.07, 0.4, 0.36, [d, 0.2, 0]))], -3 + (i % 3) * 1.7, 0.4 + Math.floor(i / 3) * 1.6, Math.PI + (i % 2) * 0.1));
  for (const s of [-0.3, 0.3]) p.push(pau([1.4 + s, 1, -2.1], 2.6, 0.05, [-0.5, 0, 0])); for (let i = 0; i < 5; i++) p.push(viga(0.7, 0.05, 0.07, [1.4, 0.2 + i * 0.42, -1.55 - i * 0.23]));
  p.push(pau([-7, 1.2, -1.6], 2.4, 0.08), viga(0.7, 0.08, 0.08, [-6.7, 2.3, -1.6]), smooth(lathe([[0.24, 0], [0.2, 0.08], [0.13, 0.3], [0.001, 0.34]], 14), "#8a6a34", [-6.45, 1.85, -1.6], 1, "#d8b868", DETAIL.metal));
  add(S, p, x, z), S.block(x + 5.8, z - 4.4 + FZ, 0.8), sombra(S, x - 1.4, z + 1.2, 3.4, 0.4);
}
function garcas(S: Site) {
  const [x, z] = N.garcas, p: Geo[] = [], q: Geo[] = [], r = rng(1251);
  // cinco galhos secos, brancos de tanto pouso, com um ninho em cada forquilha
  for (const [dx, dz, k] of [[-8, -4, 2.1], [-3, -7, 2.4], [3.6, -6.4, 2.2], [8.6, -3, 2], [-7.4, 5, 1.8]] as const) {
    if (!livre(x + dx, z + dz, 1)) continue;
    p.push(placed(deadTree(1 + (Math.abs(dx) | 0) % 3), [dx, 0, dz], k, dx)); S.block(x + dx, z + dz + FZ, 0.6), sombra(S, x + dx, z + dz, 1.9);
    for (let i = 0; i < 2; i++) { const a = r() * 6.28, X = dx + Math.cos(a) * 0.7, Y = 1.5 * k * 0.9 + i * 0.7, Z = dz + Math.sin(a) * 0.5; p.push(smooth(new THREE.TorusGeometry(0.34, 0.13, 6, 14), "#6a563c", [X, Y, Z], 1, "#a08a60", DETAIL.grass, [Math.PI / 2, 0, 0]), ...[0, 1, 2].map((e) => smooth(ball(0.09), "#c8d8d8", [X + Math.cos(e * 2.1) * 0.12, Y + 0.08, Z + Math.sin(e * 2.1) * 0.12], [0.9, 1.2, 0.9], "#f4ffff"))); }
    for (let i = 0; i < 12; i++) { const a = r() * 6.28, d = r() ** 0.7 * 2.6; q.push(chato(cyl(0.08 + r() * 0.2, 0.1, 0.015, 9), "#a8ac9c", [dx + Math.cos(a) * d, 0.03, dz + Math.sin(a) * d], [0, 0, 0], "#c8ccbc")); }
  }
  for (let i = 0; i < 12; i++) q.push(chato(box(0.06, 0.012, 0.3, 0.003), "#f0f4ec", [(r() - 0.5) * 16, 0.04, (r() - 0.5) * 11], [0, r() * 6, 0])); for (let i = 0; i < 5; i++) q.push(...peixe([(r() - 0.5) * 12, 0.08, (r() - 0.5) * 8], 0.9, i));
  add(S, p, x, z), mole(S, q, x, z);
}
function celeiro(S: Site) {
  const [x, z] = N.celeiro, p: Geo[] = [], h = house({ w: 6.4, d: 4.6, h: 2.6, roof: "palha", walls: "enxaimel", seed: 1261, dark: true, flowers: false, moss: 1, rise: 2.4, chimney: null, back: true, shutter: null });
  // soltou-se da fundação com o arroz dentro e veio parar aqui. Amarraram pra não ir embora de novo
  boia(S, [...mv(h.geo, 0, 0, 0, 0.12, 0, 0.05), ...[-2.6, -0.9, 0.9, 2.6].map((d) => placed(barris(0, 0, 1, 1262 + Math.round(d))[0], [d, 0.12, 2.7], 0.95, 0, Math.PI / 2))], x - 1, z - 5.6), fecha(S, x - 1, z - 5.6, 6.6, 5), sombra(S, x - 1, z - 5.4, 4.6, 0.75);
  for (const [a, b] of [[-6.4, -3], [4.4, -2.6]] as const) p.push(pau([a, 0.6, b], 1.6, 0.13, [0, 0, a * 0.02], VE, VET), tube([[a, 1, b], [a * 0.8, 0.5, b - 0.6], [a * 0.62, 0.9, b - 1.2]], [0.045, 0.045, 0.045], "#a89060", "#d0ba88", 6));
  // a partilha: três montes, contados grão a grão
  for (let i = 0; i < 3; i++) p.push(smooth(new THREE.ConeGeometry(0.75, 0.5, 14), "#c8b470", [-3.4 + i * 2.6, 0.22, 0.6], 1, "#f0e2a4", DETAIL.none), pot(BAR, [-2.5 + i * 2.6, 0, 1.2], 1)); p.push(...sacos(4.6, 1.4, 6, "#c8b88a"), ...mv(caixas(1263), 6.6, -0.6, 0.4));
  add(S, p, x, z);
}
function mangue(S: Site) {
  const [x, z] = N.mangue, p: Geo[] = [], lv: Geo[] = [], q: Geo[] = [], r = rng(1271);
  for (const [dx, dz, k, s] of [[-9, -5, 1.5, 3], [-4.4, -8, 1.7, 5], [1.4, -8.6, 1.5, 8], [7, -7, 1.7, 3], [10.6, -1.4, 1.5, 5], [-10.6, 3.4, 1.4, 8]] as const) {
    if (!livre(x + dx, z + dz, 1)) continue;
    const t = arvoreMangue(s, "brejo"); if (t.wood) p.push(placed(t.wood, [dx, 0, dz], k, dx)); if (t.leaves) lv.push(placed(t.leaves, [dx, 0, dz], k, dx)); S.block(x + dx, z + dz + FZ, 0.8), sombra(S, x + dx, z + dz, 2.6);
  }
  // a raiz cresceu por dentro da canoa e levantou ela do chão
  p.push(...mv(canoa(2), 3.6, -3.4, 1.1, 0.9, 0.1, 0.2)); for (let i = 0; i < 7; i++) p.push(tube([[2.4 + i * 0.4, 1.5, -3.8 + (i % 2) * 0.8], [2.2 + i * 0.46, 0.8, -3.4], [1.6 + i * 0.62, -0.05, -2.6 - (i % 3) * 0.8]], [0.07, 0.09, 0.05], "#5a4a38", "#8a765a", 6, 0, DETAIL.bark, i)); S.block(x + 3.6, z - 3.4 + FZ, 1.2);
  for (let i = 0; i < 26; i++) q.push(tube([[(r() - 0.5) * 20, -0.05, -3 + r() * 9], [(r() - 0.5) * 0.2, 0, 0]].map(([a, b, c], k, l) => (k ? [l[0][0] + a, 0.35 + r() * 0.3, l[0][2]] : [a, b, c]) as V3), [0.045, 0.02], "#5a4a38", "#8a765a", 4));
  add(S, p, x, z), folhas(S, lv, x, z), mole(S, q, x, z);
}
function sino(S: Site) {
  const [x, z] = N.sino, p: Geo[] = [], A = 0.7;
  // capela sem parede em cima de estaca: levaram o sino da vila antes de levar os móveis
  for (const a of [-3, 0, 3]) for (const b of [-7.4, -3]) p.push(pau([a, 1.6, b], 3.6, 0.14, [0, 0, 0], VE, VET));
  for (let i = 0; i < 13; i++) p.push(nova(6.8, 0.1, 0.4, [0, A, -7.7 + i * 0.41], [0, 0, 0], i)); p.push(...mv(roof({ w: 7, d: 5, rise: 1.8, y: 3.3, kind: "lasca", seed: 1281, over: 0.4, gable: 0.35 }), 0, -5.2));
  p.push(nova(1.8, 0.8, 0.7, [0, A + 0.45, -7]), viga(0.1, 1.2, 0.1, [0, A + 1.4, -7.1]), viga(0.6, 0.1, 0.1, [0, A + 1.6, -7.1])); for (let i = 0; i < 2; i++) for (const s of [-1, 1]) p.push(nova(2.2, 0.08, 0.4, [s * 1.6, A + 0.45, -5.4 + i * 1.2]));
  for (let i = 0; i < 3; i++) p.push(nova(2, 0.1, 0.5, [0, 0.16 + i * 0.2, -1.5 - i * 0.34]));
  // o campanário: quatro paus, o sino verde de limo, e a corda que some na água
  for (const s of [-1, 1]) p.push(pau([5.6 + s * 0.9, 1.7, -4.4], 3.6, 0.12, [0, 0, s * 0.07], VE, VET)); p.push(viga(2.2, 0.18, 0.18, [5.6, 3.4, -4.4]), smooth(lathe([[0.62, 0], [0.56, 0.1], [0.42, 0.5], [0.34, 0.8], [0.001, 0.92]], 20), "#4a6a50", [5.6, 2.3, -4.4], 1, "#9ab880", DETAIL.metal), tube([[5.6, 2.3, -4.4], [5.8, 1.2, -4.2], [6.8, 0.1, -3.2], [9.6, -0.1, -1.6]], [0.035, 0.035, 0.035, 0.035], "#a89060", "#d0ba88", 5));
  add(S, p, x, z), sombra(S, x, z - 5.2, 4.6, 0.75), sombra(S, x + 5.6, z - 4.4, 1.6), fecha(S, x, z - 5.4, 6.6, 4.6), S.block(x + 5.6, z - 4.4 + FZ, 1), S.flame([x - 0.6, A + 1.05, z - 6.9 + FZ], 0.3, 5);
}
function arado(S: Site) {
  const [x, z] = N.arado, q: Geo[] = [], p: Geo[] = [], r = rng(1291);
  // lavoura que ainda aparece: leira de barro, e o arado fincado onde o boi parou
  for (let j = 0; j < 8; j++) for (let i = 0; i < 9; i++) { const X = -11 + i * 2.6, Z = -8 + j * 2; if (livre(x + X, z + Z, 0.9)) q.push(smooth(new THREE.SphereGeometry(1, 10, 5, 0, 6.283, 0, 1.571), "#4c4030", [X, -0.06, Z], [1.45, 0.2 + r() * 0.08, 0.42], "#74644a", DETAIL.none)); }
  p.push(...mv([pau([0, 0.7, 0], 2.6, 0.07, [0, 0, 1.15]), viga(0.12, 1.1, 0.12, [-1.2, 0.8, 0.2], [0, 0, 0.5]), viga(0.12, 1.1, 0.12, [-1.2, 0.8, -0.2], [0, 0, 0.5]), pc(new THREE.ConeGeometry(0.26, 0.9, 4), "#5a5c66", [0.2, 0.14, 0], { surf: SURF.ferro, top: "#8a8d98", r: [0, 0, -2] }), viga(1.8, 0.2, 0.2, [2.6, 0.5, 0], [0, Math.PI / 2, 0])], -1, -3.4, 0.2));
  for (const s of [-1, 1]) p.push(...caveira(2.4, -3.6 + s * 1.1, 0.3, 1.8), ...[-1, 1].map((e) => tube([[2.4 + e * 0.3, 0.5, -3.6 + s * 1.1], [2.4 + e * 0.8, 0.7, -3.6 + s * 1.1], [2.4 + e * 0.9, 1.05, -3.6 + s * 1.1]], [0.07, 0.05, 0.015], "#b8a684", "#e8dcc0", 6)), ...osso(3.6, -3.6 + s * 1.2, s, 1.7));
  p.push(...mv([scarecrowGeo()], 7.6, 3.6, -0.4, -0.5, 0, 0.12)); add(S, p, x, z), mole(S, q, x, z), S.block(x - 1, z - 3.4 + FZ, 1), sombra(S, x - 1, z - 3.4, 1.8), sombra(S, x + 7.6, z + 3.6, 1);
}
function sangradouro(S: Site) {
  const [x, z] = N.sangradouro, p: Geo[] = [], q: Geo[] = [], r = rng(1301);
  // a vala que a vila abriu pra água sair pelo lado: três verões de pá. Faltaram cinco metros
  for (let i = 0; i < 18; i++) for (const s of [-1, 1]) { const X = -9 + i * 1.05, Z = -5.4 + s * 2.1; p.push(smooth(new THREE.SphereGeometry(1, 9, 5, 0, 6.283, 0, 1.571), "#5a4836", [X, -0.08, Z + (r() - 0.5) * 0.4], [1.1, 0.55 + r() * 0.35, 0.9], "#86705a", DETAIL.none)); if (i % 1 === 0) S.block(x + X, z + Z + FZ, 0.6); }
  q.push(chato(box(17.6, 0.03, 2.6, 0.01), "#2a241c", [-0.4, 0.03, -5.4], [0, 0, 0], "#3e362a")); for (let i = -9; i <= 8; i++) S.block(x + i, z - 5.4 + FZ, 0.6);
  for (let i = 0; i < 7; i++) p.push(...mv([pau([0, 0.7, 0], 1.3, 0.03, [0, 0, 0], "#8a6440", "#b88e5e"), pc(box(0.27, 0.36, 0.04, 0.02), "#5a5c66", [0, 0.06, 0], { surf: SURF.ferro, top: "#8a8d98" })], -6.6 + i * 2.1, -1.8 + (i % 2) * 0.5, i, 0.1, 0.1, (r() - 0.5) * 0.5));
  p.push(...mv([viga(1.2, 0.4, 0.8, [0, 0.5, 0]), smooth(new THREE.TorusGeometry(0.28, 0.07, 6, 14), VE, [0.8, 0.3, 0], 1, VET, DETAIL.wood), viga(1.4, 0.07, 0.07, [-0.9, 0.5, 0.35]), viga(1.4, 0.07, 0.07, [-0.9, 0.5, -0.35])], 3.4, 1.6, 0.5), ...sacos(-6.8, 1.6, 6, "#a89c78"), pau([9.6, 1.3, -5.4], 2.8, 0.07), pano(0.9, 0.5, 0.04, "#b8483a", [10.1, 2.4, -5.4], [0, 0, 0.05], "#e87a64"));
  add(S, p, x, z), mole(S, q, x, z);
}
function prego(S: Site) {
  const [x, z] = N.prego, p: Geo[] = [...telheiro(-4, -5, 7, 3.6, "palha", 1311, 2.6, 0.2), ...telheiro(5, -5, 6.4, 3.6, "lasca", 1312, 2.5, 0.2)], r = rng(1313);
  // porta, janela, panela, berço: tudo com preço, e o dono pode comprar de volta
  for (let i = 0; i < 9; i++) { const X = -9.6 + i * 2.4, c = ["#7a3e34", "#4a6a72", "#6a5440", "#5a6a3e", "#8a7a4a"][i % 5], t = ["#b06a5a", "#7a9ea6", "#9a8064", "#8c9e64", "#beac74"][i % 5]; if (!livre(x + X, z + 3.6, 0.9)) continue; p.push(...mv([pc(box(1.1, 2, 0.1, 0.03), c, [0, 1, 0], { surf: SURF.madeira, top: t, r: [-0.22, 0, 0] }), smooth(ball(0.06), C.iron, [0.36, 1, 0.1], 1, C.ironT), pau([0, 0.7, -0.6], 1.6, 0.05, [0.45, 0, 0]), ...chapaDePreco(0, 1.5, 0.02)], X, 3.4 + (i % 2) * 0.5, (r() - 0.5) * 0.3)); S.block(x + X, z + 3.4 + (i % 2) * 0.5 + FZ, 0.5); }
  for (let i = 0; i < 6; i++) p.push(smooth(lathe([[0.001, 0], [0.26, 0.02], [0.32, 0.26], [0.29, 0.26], [0.001, 0.06]], 14), i % 2 ? CO : C.iron, [-6.8 + i * 1.1, 0.9, -5], 0.8 + (i % 3) * 0.2, i % 2 ? COT : C.ironT, DETAIL.metal)); p.push(nova(6.4, 0.1, 1, [-4, 0.84, -5]), ...[-2.8, 2.8].map((d) => velha(0.12, 0.8, 0.8, [-4 + d, 0.42, -5])));
  for (let i = 0; i < 7; i++) p.push(talha(3 + (i % 4) * 1.1, -5.6 + Math.floor(i / 4) * 1.2, 0.7), ...chapaDePreco(3 + (i % 4) * 1.1, 0.9, -5.1 + Math.floor(i / 4) * 1.2));
  p.push(...mv([viga(1.2, 0.5, 0.7, [0, 0.5, 0], [0, 0, 0], "#8a6440", "#c09468"), ...[-0.6, 0.6].map((d) => smooth(new THREE.TorusGeometry(0.4, 0.05, 5, 14, 3.14), "#8a6440", [d, 0.42, 0], 1, "#c09468", DETAIL.wood, [Math.PI, Math.PI / 2, 0]))], 0.6, -0.6, 0.4));
  add(S, p, x, z), sombra(S, x - 4, z - 5, 4.2, 0.8), sombra(S, x + 5, z - 5, 4, 0.8), poste(S, x + 0.6, z - 3.6);
}
function casca(S: Site) {
  const [x, z] = N.casca, p: Geo[] = [], q: Geo[] = [], r = rng(1321);
  // ninho de capim do tamanho de uma sala. As cascas são de sessenta anos atrás; duas são de ontem
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; p.push(smooth(ball(0.8), "#6a6238", [Math.cos(a) * 4.6, 0.2, -4 + Math.sin(a) * 3], [1.3, 0.75 + r() * 0.4, 0.9], CAPIM, DETAIL.grass)); if (i % 2 === 0) S.block(x + Math.cos(a) * 4.6, z - 4 + Math.sin(a) * 3 + FZ, 0.8); }
  for (let i = 0; i < 8; i++) { const a = r() * 6.28, d = r() * 2.6, k = 0.7 + r() * 0.4; p.push(smooth(new THREE.SphereGeometry(0.62, 14, 8, 0, 6.283, 1.2, 1.94), "#c8c0a4", [Math.cos(a) * d, 0.42 * k, -4 + Math.sin(a) * d * 0.6], [k, k * 1.3, k], "#f4eed8", DETAIL.none, [(r() - 0.5) * 0.9, r() * 6, (r() - 0.5) * 0.9])); }
  for (const [dx, dz, k] of [[-0.8, -4.2, 0.9], [0.9, -3.4, 0.8], [0.2, -5, 0.85]] as const) p.push(smooth(ball(0.6), "#b8bc9c", [dx, 0.62 * k, dz], [k, k * 1.35, k], "#eef0d4")); for (let i = -3; i <= 3; i++) S.block(x + i, z - 4 + FZ, 0.6);
  for (let i = 0; i < 20; i++) q.push(...osso((r() - 0.5) * 18, r() * 7, r() * 6, 1 + r() * 0.5)); for (let i = 0; i < 3; i++) q.push(...caveira(-6 + i * 5, 3 + r() * 2, r() * 6, 1.2 + r() * 0.5));
  add(S, p, x, z), mole(S, q, x, z), sombra(S, x, z - 4, 5.4, 0.7);
}
function dona(S: Site) {
  const [x, z] = N.dona, p: Geo[] = [], q: Geo[] = [];
  // o tanque de quarentena: redondo, de pedra, com grade por cima. A grade foi empurrada de dentro
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; p.push(pedra(1.35, 0.9, 0.7, [Math.cos(a) * 3.6, 0.4, -4 + Math.sin(a) * 2.8], [0, -a + Math.PI / 2, 0], i)); S.block(x + Math.cos(a) * 3.6, z - 4 + Math.sin(a) * 2.8 + FZ, 0.7); }
  for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) S.block(x + i, z - 4 + j + FZ, 0.6);
  q.push(chato(cyl(3.4, 3.4, 0.04, 28), "#2a1a18", [0, 0.5, -4], [0, 0, 0], "#4a2c28").scale(1, 1, 1)); p.push(...mv([0, 1, 2, 3, 4, 5].map((i) => pc(box(0.1, 0.1, 4, 0.02), "#5a5c66", [-1.5 + i * 0.6, 0, 0], { surf: SURF.ferro, top: "#8a8d98" })), 4.6, -2.8, 0.7, 0.7, 0.5, 0.2));
  // prateleira de vidro com nome em cada um, e a régua de três marcas
  p.push(nova(3.4, 0.1, 0.5, [-6.4, 0.8, -3]), nova(3.4, 0.1, 0.5, [-6.4, 1.5, -3.1]), ...[-1.6, 1.6].map((d) => velha(0.12, 1.7, 0.4, [-6.4 + d, 0.85, -3.05]))); for (let i = 0; i < 10; i++) p.push(smooth(cyl(0.13, 0.13, 0.34, 10), "#7a9a98", [-7.7 + (i % 5) * 0.65, i < 5 ? 1.04 : 1.74, -3], 1, "#d0f0ea", DETAIL.none), chato(box(0.14, 0.1, 0.02), "#e8dcc0", [-7.7 + (i % 5) * 0.65, i < 5 ? 1.0 : 1.7, -2.86]));
  p.push(...sacos(6, 1.6, 3, "#8a8a70"), pau([-3.8, 0.9, 1.6], 1.8, 0.05)); add(S, p, x, z), mole(S, q, x, z), sombra(S, x, z - 4, 4.4, 0.7), sombra(S, x - 6.4, z - 3, 1.8), S.block(x - 6.4, z - 3 + FZ, 1.2);
}
// ---- Tabuado: quem não quis subir pro Porto nem ir embora
function tabuado(S: Site) {
  const p: Geo[] = [], X0 = 300, Z0 = 133;
  // a rua é de tábua, posta em cima do barro e trocada um pedaço por ano
  const t: Geo[] = []; for (let i = 0; i < 88; i++) { const X = 280.5 + i * 0.45; if (Math.abs(X - X0) > 2.2) t.push(nova(0.4, 0.07, 3.2, [X, 0.03, Z0 + (i % 3) * 0.05], [0, ((i * 0.618) % 1 - 0.5) * 0.04, 0], i)); } mole(S, t);
  for (const [x, z, k] of [[327, 129, 1], [328.4, 130.4, 0.9], [326.6, 131, 0.8], [279, 139, 1], [280.4, 140, 0.85]] as const) p.push(talha(x, z, k)), S.block(x, z + FZ, 0.5);
  p.push(viga(4.2, 0.12, 1, [309, 0.84, 141]), ...[-1.7, 1.7].map((d) => viga(0.16, 0.8, 0.8, [309 + d, 0.42, 141])), ...[-0.9, 0.9].map((d) => nova(3.8, 0.09, 0.4, [309, 0.46, 141 + d * 1.2])), pot("#7a8a90", [308, 0.9, 141], 0.8), ...peixe([309.6, 0.98, 141], 1.1, 1), ...peixe([310.2, 0.98, 141.1], 1, 2));
  // casco novo no cavalete: cada criança que nasce ganha uma canoa
  p.push(...mv(canoa(1), 291, 151, 1.4, 0.5), viga(1.6, 0.14, 0.14, [290.2, 0.46, 151]), viga(1.6, 0.14, 0.14, [292.2, 0.46, 151]), ...sacos(277.6, 131, 3)); S.block(291, 151 + FZ, 1), sombra(S, 291, 151, 2);
  add(S, p), sombra(S, 309, 141, 2.4), sombra(S, 327.4, 130, 1.8), fogo(S, 290, 141, 1, true), varalDeRede(S, 331, 141, 4, 1.4, 3), varalDeRede(S, 276, 146, 4, 1.7, 4);
  for (const [x, z] of [[296, 128], [305, 128], [283, 137], [319, 137], [296, 146]] as const) if (livre(x, z, 0.2)) poste(S, x, z);
  const q: Geo[] = []; cerca(q, S, [[324, 158], [332, 156], [333, 148]], 1331, 0.05); add(S, q), placa(S, 304, 116, [0, Math.PI / 2, -Math.PI / 2]), placa(S, 287, 163, [Math.PI, Math.PI / 2]), add(S, [feno(335, 135, 0.9, 1332)]);
}
// ---- Aterro e beira dos caminhos: estaca com fita até onde é firme, bote largado, o que a água trouxe
function beira(S: Site) {
  const r = rng(2161), a = VOLTAS_F[0].p;
  for (let lz = -368, i = 0; lz < 340; lz += 10, i++) {
    const k = a.findIndex((q) => q[1] > lz), t = (lz - a[k - 1][1]) / (a[k][1] - a[k - 1][1]), x = a[k - 1][0] + (a[k][0] - a[k - 1][0]) * t + (i % 2 ? 3.6 : -3.6);
    if (!livre(x, lz, 0.3) || agua(x, lz + FZ) > 0.3) continue;
    if (i % 3 === 0) poste(S, x, lz);
    else mole(S, [pau([x, 0.5, lz], 1.6, 0.075, [(r() - 0.5) * 0.12, 0, (r() - 0.5) * 0.12], VE, VET), pano(0.2, 0.34, 0.05, "#b8483a", [x + 0.12, 1.08, lz], [0, 0, 0.1], "#e87a64")]);
  }
  placa(S, -5.4, -254, [0, Math.PI, Math.PI / 2]), placa(S, 8, -80, [0, -Math.PI / 2]), placa(S, -8, 42, [Math.PI, Math.PI / 2]), placa(S, -4, 233, [0, Math.PI]), placa(S, -264, -170, [0, Math.PI, -Math.PI / 2]), placa(S, 280, -122, [0, Math.PI, Math.PI / 2]), placa(S, 290, 192, [Math.PI, -Math.PI / 2, Math.PI / 2]), placa(S, -278, 170, [-Math.PI / 2, Math.PI / 2]);
  // bote largado na beira, casa que afundou e telhado que sobrou: a Várzea era grande
  let n = 0;
  for (let i = 0; i < 900 && n < 34; i++) {
    const x = (r() - 0.5) * 700, z = (r() - 0.5) * 700, w = agua(x, z + FZ);
    if (w < 1.4 || w > 4.5 || !livre(x, z, 3.5)) continue;
    const q = n++ % 5, ry = r() * 6.28;
    if (q < 2) boia(S, mv(q ? canoa(n) : bote("#6a5a48", "#94846c"), 0, 0, 0, NIVEL - 0.1), x, z, ry), fecha(S, x, z, 0.8, 2.6, ry);
    else if (q === 2) boia(S, roof({ w: 4.6, d: 3.4, rise: 1.5, y: 0.05, kind: r() < 0.5 ? "telhaVelha" : "palha", seed: n, over: 0.3, gable: 0.3, sag: 0.16 }), x, z, ry), fecha(S, x, z, 4.4, 3, ry);
    else if (q === 3) boia(S, [-1, 0, 1].flatMap((k) => [pau([k * 1.7, 0.2, 0], 2.2 + Math.abs(k) * 0.3, 0.1, [0, 0, (r() - 0.5) * 0.2], VE, VET)]), x, z, ry), fecha(S, x, z, 3.6, 0.6, ry);
    else boia(S, [...[-1, 1].map((k) => pau([k * 2.1, 0.4, 0], 2.4, 0.08, [0, 0, k * -0.06], VE, VET)), ...rede(4, 1.3, n)], x, z, ry), fecha(S, x, z, 4, 0.6, ry);
  }
  // três casas em pé de estaca, longe de todo mundo
  for (const [x, z, a, s] of [[34, -226, 0.2, 5], [-196, -186, -0.2, 6], [62, 200, 0.1, 7]] as const) palafita(S, x, z, a, "#7a7464", "#a8a08a", s);
  add(S, carroca(false), -22, -240, 0.7), sombra(S, -22, -240, 3);
}
export function* brejoNovos(S: Site): Generator<void> {
  for (const f of [canavial, pitus, farinha, ponte, escola, garcas, celeiro, mangue, sino, arado, sangradouro, prego, casca, dona, tabuado, beira]) f(S), yield;
}

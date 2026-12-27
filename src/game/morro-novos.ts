import * as THREE from "three";
import { DETAIL } from "./detail";
import { add, anel, bandeira, barraca, bau, caveira, cerca, fogo, muro, mv, osso, palicada, pau, pedra, placa, sombra, viga, vigia } from "./estrada-marcos";
import { CELL, deadTree, placed, standing, tube } from "./flora";
import { C, drum, pc } from "./kit";
import { anta, bloco, guindaste, lascas, marreta, pilha, seco, tambor, tocha, treno } from "./morro-marcos";
import { barris, casaCaida, matacao, pilha as caixotes, poco, sacos, telheiro } from "./obras";
import { lampPostGeo, rng, woodpileGeo } from "./props";
import { SURF } from "./surface";
import { type Site, add as addW, ball, box, carroca, cyl, den, smooth } from "./village";
import { MZ, NOVOS_M as N, morroX, noCaminho } from "../sim/data/morro";

// Os lugares que nasceram com o Morro grande. Cada um explica por que está ali (textos em sim/data/notas.ts).
type Geo = THREE.BufferGeometry;
const COURO = "#7a5a3e", COUROT = "#a5825c", IMP = "#5c3f63", IMPT = "#85648c";

function urze(S: Site) {
  const [x, z] = N.urze, lv: Geo[] = [], r = rng(401), p: Geo[] = [];
  for (let i = 0; i < 90; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 14, X = Math.cos(a) * d, Z = Math.sin(a) * d * 0.8; if (!noCaminho(x + X, z + Z + MZ, 0.7)) lv.push(placed(standing(CELL.lavender, 1, 0.7, 3, "#c088a0", "#ffb8d0", i % 7), [X, -0.05, Z], 0.9 + r() * 0.5, r() * 6)); }
  addW(S, lv, x, z + MZ, 0, S.leaf).castShadow = false;
  // o cortiço de pedra do pastor e o chapéu que ficou
  for (let i = 0; i < 4; i++) p.push(drum(0.62 - i * 0.12, 0.7 - i * 0.12, 0.34, 12, SURF.alvenaria, "#7d7463", "#a0947c", [-3 + (i > 3 ? 1 : 0), i * 0.33, -2]));
  p.push(...[0, 1, 2].map((i) => matacao(5 + i * 1.6, 0.1, 3 - i, [0.8, 0.7, 0.8], 405 + i)), smooth(cyl(0.34, 0.36, 0.05, 14), "#c8a45c", [5, 0.72, 3], 1, "#e8cc84", DETAIL.cloth), smooth(cyl(0.16, 0.19, 0.2, 12), "#c8a45c", [5, 0.82, 3], 1, "#e8cc84", DETAIL.cloth));
  add(S, p, x, z), sombra(S, x - 3, z - 2, 1.6);
}
function ninhal(S: Site) {
  const [x, z] = N.ninhal, p: Geo[] = [], r = rng(411);
  for (const [dx, dz, k] of [[-6, -3, 1.1], [3, -6, 1], [7, 3, 0.9], [-2, 5, 0.8]] as const) {
    p.push(matacao(dx, 0.1, dz, [1.7 * k, 1, 1.5 * k], Math.round(dx + 420)));
    for (let i = 0; i < 34; i++) { const a = r() * 6.283; p.push(smooth(cyl(0.025, 0.05, 1 + r() * 0.5, 5), "#6a5238", [dx + Math.cos(a) * k, 0.95 + r() * 0.3, dz + Math.sin(a) * k], 1, "#a88c64", DETAIL.bark, [0, -a, Math.PI / 2])); }
    p.push(smooth(ball(0.26), "#d8ccb0", [dx + 0.1, 1.15, dz], [1, 1.3, 1], "#f4ecd8", DETAIL.plaster)), sombra(S, x + dx, z + dz, 2.4 * k), S.block(x + dx, z + dz + MZ, 1.2 * k);
  }
  for (let i = 0; i < 16; i++) p.push(...osso((r() - 0.5) * 16, (r() - 0.5) * 12, r() * 6, 0.9));
  // o gancho com corda de quem veio atrás de ovo
  p.push(tube([[0.6, 0.1, 1.4], [1.6, 0.05, 2], [2.4, 0.08, 1.4], [3.4, 0.05, 2.2]], [0.04, 0.04, 0.04, 0.04], "#a89060", "#d0ba88", 6), smooth(new THREE.TorusGeometry(0.2, 0.04, 6, 12, 4.4), C.iron, [0.5, 0.1, 1.3], 1, C.ironT, DETAIL.metal, [Math.PI / 2, 0, 0]));
  add(S, p, x, z);
}
function funda(S: Site) {
  const [x, z] = N.funda, p: Geo[] = [], r = rng(421);
  for (const [dx, dz, a, k] of [[-6, -5, 0.3, 1], [2, -7, 0, 1.1], [8, -2, -0.6, 0.95]] as const) den(S, x + dx, z + dz + MZ, a, k, Math.round(422 + dx), false);
  // as setes bocas soltam terra; numa delas, o que eles cavaram de baixo
  for (const [dx, dz] of [[-7, 3], [-1, 5], [6, 5], [1, 0.4]] as const) { p.push(smooth(new THREE.SphereGeometry(1, 14, 6, 0, 6.283, 0, 1.571), "#5a4634", [dx, -0.1, dz], [1.4, 0.55, 1.2], "#7e6448"), pc(cyl(0.42, 0.42, 0.04, 14), "#120e0b", [dx + 0.4, 0.42, dz + 0.5], { tex: 0, r: [0.5, 0, 0], vary: 0, top: "#1a1410" })); sombra(S, x + dx, z + dz, 1.8); }
  p.push(bloco(1.2, 0.5, 0.8, [3.4, 0.2, 3], [0.2, 0.5, 0.1], 3), ...caveira(-3.6, 2, 0.5, 0.9), ...sacos(3.8, -0.4, 3)); for (let i = 0; i < 8; i++) p.push(...osso((r() - 0.5) * 12, 1 + r() * 5, r() * 6));
  add(S, p, x, z);
}
function trenos(S: Site) {
  const [x, z] = N.trenos;
  treno(S, x - 6, z - 4, 0.2, 0), treno(S, x + 4.4, z - 6, -0.3, 0), treno(S, x + 8, z + 3, 1.4, 1);
  const p: Geo[] = [], r = rng(431);
  // oficina: roletes, corda em rolo e um trenó em pé, do tamanho de filhote
  for (let i = 0; i < 9; i++) p.push(smooth(cyl(0.17, 0.17, 2.7, 9), "#6a4e34", [-9 + (i % 4) * 0.36 + (i > 3 ? 0.18 : 0), 0.17 + Math.floor(i / 4) * 0.3, 3.4], 1, "#98764e", DETAIL.bark, [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 5; i++) p.push(smooth(new THREE.TorusGeometry(0.5 - (i % 2) * 0.05, 0.07, 6, 16), "#9a8250", [-3, 0.08 + i * 0.11, 4.6], 1, "#cdb680", DETAIL.none, [Math.PI / 2, 0, 0]));
  p.push(...mv([viga(1.6, 0.12, 0.12, [0, 0, -0.3]), viga(1.6, 0.12, 0.12, [0, 0, 0.3]), ...[0, 1, 2].map((i) => viga(0.18, 0.07, 0.9, [-0.5 + i * 0.5, 0.1, 0], [0, 0, 0], C.plank, C.plankT, i))], 1.4, 1.6, 0.6, 0.3, 0, 0.5));
  for (let i = 0; i < 6; i++) p.push(bloco(0.3 + r() * 0.2, 0.24, 0.3, [2.6 + i * 0.5, 0.12, 5.2 + Math.sin(i) * 0.6], [0, r() * 3, 0], i));
  add(S, p, x, z), tocha(S, x - 1, z - 7.6);
}
function brita(S: Site) {
  const [x, z] = N.brita, p: Geo[] = [], r = rng(441);
  // cone de brita: três mãos de pedra miúda jogadas do alto do barranco
  for (const [dx, dz, k] of [[-5, -2, 1.5], [3, -4, 1.9], [7.4, 2, 1.2]] as const) { p.push(smooth(new THREE.ConeGeometry(1.7 * k, 1.5 * k, 14), "#857b66", [dx, 0.7 * k, dz], 1, "#b3a78d", DETAIL.none)); for (let i = 0; i < 30; i++) { const a = r() * 6.28, d = (0.4 + r() * 0.75) * 1.7 * k; p.push(matacao(dx + Math.cos(a) * d, Math.max(0.05, (1 - d / (1.7 * k)) * 1.5 * k), dz + Math.sin(a) * d, 0.13 + r() * 0.2, i, "#8e8370", "#b3a78d")); } S.block(x + dx, z + dz + MZ, 1.3 * k), sombra(S, x + dx, z + dz, 2.4 * k); }
  p.push(...marreta(-1.4, 2.6, 0.7), viga(1.6, 0.5, 1.1, [0.8, 0.5, 4.4], [0, 0.3, 0.08]), smooth(new THREE.TorusGeometry(0.34, 0.08, 6, 14), "#5a4330", [2, 0.34, 4.6], 1, "#80644a", DETAIL.wood, [0, 0.3, 0]));
  add(S, p, x, z), lascas(S, x, z, 11, 80, 442);
}
function lavadouro(S: Site) {
  const [x, z] = N.lavadouro, p: Geo[] = [];
  // tanques de laje, um dentro do outro ladeira abaixo, e o varal de couro
  for (const [dx, dz, w, h] of [[-3, -5, 4.4, 0.9], [2.4, -3.6, 3.6, 0.7], [6.6, -1.8, 3, 0.55]] as const) {
    for (const s of [-1, 1]) p.push(bloco(w, h, 0.4, [dx, h / 2, dz + s * 1.3], [0, 0, 0], 2), bloco(0.4, h, 2.6, [dx + (s * w) / 2, h / 2, dz], [0, 0, 0], 5));
    p.push(pc(box(w - 0.3, 0.04, 2.3), "#2f5a6c", [dx, h - 0.14, dz], { tex: 0, vary: 0, top: "#4f8290" })), sombra(S, x + dx, z + dz, 2.6);
  }
  for (const s of [-1, 1]) p.push(pau([-4 + s * 3.4, 1.4, 4], 2.8, 0.12)); p.push(viga(7, 0.07, 0.07, [-4, 2.7, 4]));
  for (let i = 0; i < 4; i++) p.push(pc(box(1.4, 1.6 + (i % 2) * 0.3, 0.05, 0.02), [COURO, "#8f7352", "#5f4a3a", "#9a8262"][i], [-6.6 + i * 1.74, 1.8, 4.03], { surf: SURF.pano, top: COUROT }));
  p.push(smooth(cyl(0.6, 0.6, 0.5, 14), "#6a4e34", [3.4, 0.25, 1.6], 1, "#98764e", DETAIL.wood));
  add(S, p, x, z), fogo(S, x + 5, z + 4.6, 1.1);
}
function ponteiros(S: Site) {
  const [x, z] = N.ponteiros, p: Geo[] = [], r = rng(451);
  // forja de ogro: bloco furado, fole de couro de boi inteiro e a bigorna que já foi pedra de moinho
  p.push(bloco(3.4, 1.2, 2.2, [-3, 0.6, -5], [0, 0.05, 0], 3), bloco(3.6, 0.5, 2.4, [-3, 2.6, -5.2], [0, 0.05, 0], 4), ...[-1, 1].map((s) => bloco(0.6, 1.4, 0.7, [-3 + s * 1.3, 1.85, -5.6], [0, 0, 0], s + 5)), pc(box(2, 0.14, 1.2), "#ff7a24", [-3, 1.26, -4.8], { tex: 0, top: "#ffd070" }));
  p.push(...mv([smooth(new THREE.SphereGeometry(1, 12, 8), COURO, [0, 0, 0], [1.5, 0.6, 0.8], COUROT), viga(1.9, 0.14, 1.1, [0, 0.45, 0])], -6.4, -4.8, 0.1, 0.9), drum(1, 1, 0.7, 18, SURF.pedra, "#7c746a", "#a69c8e", [0.8, 0, -2.4]), bloco(0.9, 0.5, 0.6, [0.8, 0.95, -2.4], [0, 0.3, 0], 6), ...marreta(2.6, -1.4, 0.5));
  // ponteiro novo de um lado, rombudo do outro
  for (let i = 0; i < 22; i++) p.push(smooth(cyl(0.035, 0.07, 1.1, 6), i < 11 ? C.iron : "#6a5046", [(i < 11 ? 5.4 : 5.4) + (i % 11) * 0.2, 0.55, i < 11 ? -5 : 2.4], 1, i < 11 ? C.ironT : "#94786a", DETAIL.metal, [0, 0, (r() - 0.5) * 0.3]));
  p.push(viga(2.6, 0.12, 0.5, [6.4, 0.5, -4.8]), viga(2.6, 0.12, 0.5, [6.4, 0.5, 2.6]), ...mv([placed(woodpileGeo(45), [0, 0, 0], 1.4)], -8.4, 1.4, 1.3));
  add(S, p, x, z), sombra(S, x - 3, z - 5, 3.4, 0.8), S.flame([x - 3, 1.4, z - 4.6 + MZ], 1.1, 10), S.smokes.push([x - 3, 3.2, z - 5.2 + MZ]), S.block(x - 3, z - 5 + MZ, 1.5);
}
function curva(S: Site) {
  const [x, z] = N.guindaste;
  guindaste(S, x - 4, z - 4, 0.4, 7, 1.7), guindaste(S, x + 6, z - 2, -0.5, 5, 1.2, false), pilha(S, x + 3, z + 5, 3, 2, 2, 461, 0.2), lascas(S, x, z, 10, 70, 462);
  // munição: as pedras boas de jogar, separadas por tamanho
  const p: Geo[] = []; for (let i = 0; i < 24; i++) p.push(matacao(-7 + (i % 6) * 0.62, 0.22, 3.4 + Math.floor(i / 6) * 0.62, 0.24 + Math.floor(i / 6) * 0.05, 470 + i, "#8e8370", "#b3a78d"));
  add(S, p, x, z), tocha(S, x + 0.6, z - 7);
}
function penedo(S: Site) {
  const [x, z] = N.penedo, p: Geo[] = [], r = rng(481);
  for (const [dx, dz, k] of [[-6, -2, 2], [6, 4, 1.6], [-2, 7, 1.2]] as const) p.push(...mv([deadTree(dx > 0 ? 2 : 1)], dx, dz, dx).map((g) => g.scale(1, 1, 1))), S.block(x + dx, z + dz + MZ, 0.4), sombra(S, x + dx, z + dz, 1.4 * k);
  p.push(...mv([drum(0.9, 0.8, 0.5, 16, SURF.pedra, "#7c746a", "#a69c8e")], 1, 0, 0), smooth(new THREE.TorusGeometry(0.8, 0.22, 6, 16), "#3a2e24", [1, 0.6, 0], 1, "#5e4c3a", DETAIL.bark, [Math.PI / 2, 0, 0]));
  // o que eles trouxeram: colher, fivela, brinco. Tudo que brilha
  for (let i = 0; i < 18; i++) { const a = r() * 6.28, d = r() * 0.7; p.push(smooth(ball(0.06), i % 3 ? "#d8a83a" : "#b8c4d0", [1 + Math.cos(a) * d, 0.62, Math.sin(a) * d], [1, 0.6, 1], "#fff0c0", DETAIL.metal)); }
  for (let i = 0; i < 12; i++) p.push(...osso((r() - 0.5) * 15, (r() - 0.5) * 11, r() * 6, 1.2)); p.push(...caveira(3.6, 2.4, 0.7, 1.3));
  add(S, p, x, z), sombra(S, x + 1, z, 2);
}
function tocaia(S: Site) {
  const [x, z] = N.tocaia, p: Geo[] = casaCaida(S, MZ, x - 1, z - 4, 8, 6, { seed: 491, surf: SURF.cantaria, c: "#80776c", t: "#a89d8e", h: 2.8, resto: 0.7, vigas: 3 });
  // cofres abertos: cada um com o jeito que não deu certo antes
  p.push(...bau(x + 5, z - 3, 0.4, true), ...bau(x + 6.6, z - 1.6, -0.6, true), ...bau(x + 4.6, z - 0.6, 1.2), ...caixotes(x - 7.4, z - 1, 492, 0.4), ...barris(x + 8.4, z + 3, 4, 493));
  for (let i = 0; i < 5; i++) p.push(smooth(cyl(0.03, 0.03, 1.1, 6), C.iron, [x + 3.4 + i * 0.22, 0.6, z + 2.4], 1, C.ironT, DETAIL.metal, [0, 0, 0.16 * (i % 3)]));
  add(S, p), barraca(S, x - 6.4, z + 5, 1.8, "#4a4640", "#6e685c"), barraca(S, x + 1, z + 7.6, 3.2, "#5e5648", "#8c8068"), fogo(S, x - 1.4, z + 3, 0.8);
}
function grade(S: Site) {
  const [x, z] = N.grade, p: Geo[] = [], r = rng(501);
  // jaulas de grade de cela, arrancadas do porão do Intendente
  for (const [dx, dz, ry, aberta] of [[-6, -5, 0.2, 1], [0, -6.4, 0, 1], [6.2, -4.8, -0.25, 0]] as const) {
    const q: Geo[] = [viga(3, 0.16, 2.4, [0, 0.08, 0]), viga(3.1, 0.14, 2.5, [0, 2, 0])];
    for (let i = 0; i <= 8; i++) { q.push(smooth(cyl(0.045, 0.045, 1.9, 6), C.iron, [-1.44 + i * 0.36, 1.05, -1.12], 1, C.ironT, DETAIL.metal)); if (!aberta || i < 3 || i > 6) q.push(smooth(cyl(0.045, 0.045, 1.9, 6), C.iron, [-1.44 + i * 0.36, 1.05, 1.12], 1, C.ironT, DETAIL.metal)); }
    for (let i = 1; i < 6; i++) for (const s of [-1, 1]) q.push(smooth(cyl(0.045, 0.045, 1.9, 6), C.iron, [s * 1.44, 1.05, -1.12 + i * 0.37], 1, C.ironT, DETAIL.metal));
    p.push(...mv(q, dx, dz, ry)), sombra(S, x + dx, z + dz, 2.4);
  }
  for (let i = 0; i < 20; i++) p.push(...osso((r() - 0.5) * 16, 1 + r() * 7, r() * 6, 1.1)); p.push(viga(2.2, 0.5, 0.7, [3.4, 0.3, 1.6], [0, 0.2, 0], "#6b5238", "#8d7050"));
  add(S, p, x, z), fogo(S, x - 5, z + 4.6, 0.8), palicada(S, anel(x, z, 12.5, 9.5, Math.PI * 1.05, Math.PI * 1.95, 14), [], 2);
}
function salao(S: Site) {
  const [x, z] = N.salao, p: Geo[] = [], r = rng(511);
  // duas fileiras de laje em pé e três mesas compridas: foi feito pra quarenta
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const X = -11 + i * 4.4, Z = s * 8.6; if (noCaminho(x + X, z + Z + MZ, 1.6)) continue; p.push(bloco(1.5, 3.2 + (i % 2) * 0.4, 0.9, [X, 1.6, Z], [0, (r() - 0.5) * 0.1, (r() - 0.5) * 0.04], i + 3)), sombra(S, x + X, z + Z, 1.8, 0.75); if (i < 5 && r() < 0.6) p.push(bloco(4.6, 0.6, 1, [X + 2.2, 3.7, Z], [0, 0, (r() - 0.5) * 0.03], i)); }
  for (const dx of [-7, 0.4, 7.6]) { p.push(bloco(4.6, 0.36, 1.7, [dx, 1.05, -2.6], [0, 0, 0], 2), ...[-1.6, 1.6].map((d) => bloco(0.7, 0.9, 1.2, [dx + d, 0.45, -2.6], [0, 0, 0], 5))); for (let i = 0; i < 3; i++) p.push(smooth(cyl(0.2, 0.17, 0.4, 10), i % 2 ? "#8a6440" : "#6d6f7c", [dx - 1.4 + i * 1.3, 1.4, -2.4 + (i % 2) * 0.4], 1, "#b08a5a"), ...osso(dx - 0.6 + i * 0.7, -2.9, i, 1.5).map((g) => g.translate(0, 1.26, 0))); sombra(S, x + dx, z - 2.6, 3); }
  add(S, p, x, z), fogo(S, x - 3.4, z + 3.4, 1.6), fogo(S, x + 5, z + 3.6, 1.6), tambor(S, x + 11.4, z - 5.6, 0.8, -0.9);
}
function fenda(S: Site) {
  const [x, z] = N.fenda, p: Geo[] = [], r = rng(521);
  // a rachadura que os cavadores abriram do outro lado
  for (let i = 0; i < 9; i++) p.push(pc(cyl(1, 1, 0.04, 9), "#0c0a0c", [-6 + i * 1.5, 0.04, -4 + Math.sin(i * 1.1) * 0.9], { s: [1.1 + r() * 0.3, 1, 0.5 + r() * 0.35], tex: 0, vary: 0, top: "#141116" }));
  for (let i = 0; i < 20; i++) { const X = -7 + (i % 10) * 1.5, s = i < 10 ? -1 : 1; p.push(matacao(X + r(), 0.1, -4 + Math.sin(X) * 0.9 + s * (1.1 + r() * 0.8), 0.35 + r() * 0.5, 530 + i)); }
  den(S, x + 1, z - 8 + MZ, 0, 1.5, 523, true);
  // sinos pendurados em corda: quem mora perto descobriu que elas vêm atrás
  for (const s of [-1, 1]) p.push(pau([s * 3, 1.2, 3.6], 2.4, 0.09)); p.push(viga(6, 0.04, 0.04, [0, 2.2, 3.6]));
  for (let i = 0; i < 5; i++) p.push(pc(cyl(0.07, 0.17, 0.26, 10), "#8a6a2c", [-2 + i, 2, 3.6], { surf: SURF.ferro, top: "#d0a850" }));
  for (let i = 0; i < 10; i++) p.push(...osso((r() - 0.5) * 12, 1 + r() * 5, r() * 6));
  add(S, p, x, z), S.mist.push([x - 3, 0.2, z - 4 + MZ], [x + 3, 0.2, z - 4 + MZ]);
}
function forasteiros(S: Site) {
  const [x, z] = N.forasteiros;
  muro(S, [x - 11, z - 8], [x + 11, z - 8], 2.8, 541), muro(S, [x - 11, z - 8], [x - 11, z + 2], 2.2, 542), muro(S, [x + 11, z - 8], [x + 11, z + 2], 2.2, 543);
  // duas tendas redondas de feltro, fita na porta, lança em pé
  const p: Geo[] = [];
  for (const [dx, c, t] of [[-5, "#8a5a3a", "#c89a6a"], [5, "#6a4a5a", "#a07a8a"]] as const) {
    p.push(pc(cyl(2.1, 2.3, 1.7, 18), "#c8b898", [dx, 0.85, -3.4], { surf: SURF.pano, top: "#e8dcc0" }), pc(new THREE.ConeGeometry(2.5, 1.5, 18), c, [dx, 2.4, -3.4], { surf: SURF.pano, top: t }), pc(box(1, 1.4, 0.1), "#1e1814", [dx, 0.7, -1.16], { tex: 0 }));
    for (let i = 0; i < 5; i++) p.push(pc(box(0.06, 0.5, 0.02), ["#c83a2a", "#2a6ac8", "#e8c040", "#3a9a5a", "#e8e0d0"][i], [dx - 0.5 + i * 0.25, 1.55, -1.08], { tex: 0, vary: 0 })); sombra(S, x + dx, z - 3.4, 3.4, 0.8);
    S.block(x + dx, z - 3.4 + MZ, 2);
  }
  for (let i = 0; i < 6; i++) p.push(pau([-1.4 + i * 0.5, 1.3, -6.2], 2.6, 0.035, [0.05, 0, 0]), smooth(new THREE.ConeGeometry(0.07, 0.34, 6), "#b8c0cc", [-1.4 + i * 0.5, 2.75, -6.2 + 0.06], 1, "#f0f4fa", DETAIL.metal));
  add(S, p, x, z), fogo(S, x, z + 1.6, 1, true);
}
// ---- Meia Encosta: gente que aprendeu a morar do lado de ogro
function encosta(S: Site) {
  const p: Geo[] = [...poco(S, MZ, -40, -24, "lasca"), ...sacos(-41, -33, 4), ...caixotes(-60.6, -33.4, 551, 0.3)];
  // a mesa da troca: metade na altura de gente, metade na de ogro
  p.push(bloco(3.4, 0.3, 1.5, [-52, 0.85, -14], [0, 0.1, 0], 2), bloco(3.4, 0.4, 1.8, [-48.5, 1.9, -14.2], [0, 0.05, 0], 3), ...[-1.2, 1.2].flatMap((d) => [bloco(0.5, 0.75, 1, [-52 + d, 0.38, -14], [0, 0, 0], 4), bloco(0.6, 1.8, 1.2, [-48.5 + d, 0.9, -14.2], [0, 0, 0], 5)]));
  p.push(smooth(ball(0.24), "#b8823e", [-52.6, 1.14, -14], [1.4, 0.7, 1], "#e0b066"), smooth(ball(0.24), "#b8823e", [-51.8, 1.14, -13.8], [1.4, 0.7, 1], "#e0b066"), bloco(0.7, 0.5, 0.5, [-48.8, 2.35, -14.1], [0, 0.4, 0], 6), smooth(cyl(0.3, 0.26, 0.5, 12), "#8a6440", [-47.6, 2.35, -14.2], 1, "#b08a5a"));
  p.push(placed(lampPostGeo(), [-56, 0, -31.6]), placed(lampPostGeo(), [-68, 0, -22])); S.lamps.push([-56, 2.6, -31.6 + MZ], [-68, 2.6, -22 + MZ]);
  // horta em degrau de pedra seca
  for (const k of [0, 2.2]) for (let i = 0; i < 7; i++) p.push(smooth(ball(0.22), "#5a7a3a", [-36 + i * 0.9, 0.24, -40 - k], [1, 0.75, 1], "#a8c070"));
  add(S, p), fogo(S, -58, -18, 0.9, true), sombra(S, -50, -14, 3), add(S, carroca(true), -68, -6, 0.3), sombra(S, -68, -6, 3), placa(S, -55, 6, [0, Math.PI, -Math.PI / 2]);
  seco(S, [[-37.6, -37.6], [-29, -37.6], [-29, -44.6], [-37.6, -44.6]], 552, 0.06, 0.6), seco(S, [[-84, -46], [-60, -47], [-38, -46]], 553, 0.08, 0.8);
  guindaste(S, -34, -12, 0.5, 3.4, 0.7);
}
// ---- o que se vê de um lugar pro outro
function beira(S: Site) {
  const p: Geo[] = [], r = rng(1616);
  for (const z of [300, 250, 206, 158, 104, 58, -18, -60, -130, -170, -226]) {
    const x = morroX(z) - 3.7; if (noCaminho(x, z + MZ, 0.4)) continue;
    p.push(pedra(0.5, 1.1, 0.34, [x, 0.5, z], [0, 0.1, 0], Math.round(z + 400)), pc(new THREE.CylinderGeometry(0.25, 0.25, 0.34, 10, 1, false, 0, Math.PI), "#9a9184", [x, 1.04, z], { r: [Math.PI / 2, 0, Math.PI / 2], surf: SURF.pedra, top: "#c2b8a8" })), sombra(S, x, z, 0.8);
  }
  // o que o trenó deixou cair, sempre mais perto da pedreira
  for (const [z, s] of [[130, 1], [86, -1], [40, 1], [-30, 1], [-66, -1], [-112, 1], [-146, -1], [-196, 1], [-232, -1]] as const) p.push(bloco(1.5, 0.8, 1, [morroX(z) + s * 4.6, 0.36, z], [0.1, r() * 3, 0.08], z + 300)), sombra(S, morroX(z) + s * 4.6, z, 1.5, 0.7);
  add(S, p);
  treno(S, morroX(66) + 6, 66, 1.5, 2), treno(S, morroX(-126) - 6, -126, 1.6, 1), guindaste(S, 200, 40, 0.3, 4.6, 1), anta(S, -230, -30, 0.4, 0.9, 561), fogo(S, -225, -24, 1.2);
  barraca(S, 50, 290, 0.7, "#5e6a48", "#8c9a68"), fogo(S, 54, 293, 0.8), add(S, bandeira(4.4, IMP, IMPT), -140, 24).userData.soft = true, vigia(S, 30, 236, 0.3, "#2f55a8", "#4a74c8");
  const q: Geo[] = []; cerca(q, S, [[150, 262], [160, 256], [172, 256]], 57, 0.2), cerca(q, S, [[-140, 292], [-128, 300], [-110, 304]], 58, 0.3); q.push(...telheiro(-126, 306, 3.4, 2.6, "lasca", 59, 2.2)); add(S, q);
  placa(S, morroX(262) + 4, 262, [0, Math.PI / 2]), placa(S, morroX(176) + 4, 179, [0, Math.PI, Math.PI / 2]), placa(S, morroX(24) + 4, 27, [Math.PI, Math.PI / 2]), placa(S, morroX(-186) + 4, -184, [0, Math.PI / 2]);
}
export function* morroNovos(S: Site): Generator<void> {
  for (const f of [urze, ninhal, funda, trenos, brita, lavadouro, ponteiros, curva, penedo, tocaia, grade, salao, fenda, forasteiros, encosta, beira]) f(S), yield;
}

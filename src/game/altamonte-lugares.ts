import * as THREE from "three";
import { DETAIL } from "./detail";
import { C, drum, house, pc, roof, wall } from "./kit";
import { SURF } from "./surface";
import { barrelGeo, crateGeo, rng, scarecrowGeo, woodpileGeo } from "./props";
import { boulder, deadTree, oak, placed, tube } from "./flora";
import { type Site, add as addW, ball, box, carroca, cyl, lathe, pot, ruinTower, smooth } from "./village";
import { add, anel, barraca, bau, caixas, cerca, fogo, mv, osso, palicada, pau, pavilhao, pedra, sombra, viga } from "./estrada-marcos";
import { barris, escudo, feno, lanca, matacao, poco, sacos, telheiro, toco } from "./obras";
import { lapide } from "./baixada-marcos";
import { AZULT, CLARA, CLARAT, type Geo, OURO, OUROT, PRATA, PRATAT, VELHO, VELHOT, cadeira, chato, espada, estandarte, etiqueta, ferro, mesa, moinho, mole, pano } from "./altamonte-pecas";
import { AZ, NOVOS_A as N, noCaminho } from "../sim/data/altamonte";
import type { WorldBuild } from "./world";

// Os 26 lugares de caça dos Campos de Altamonte. Cada um explica por que está ali (textos em sim/data/notas.ts).
const no = (x: number, lz: number, pad: number) => noCaminho(x, lz + AZ, pad);

function trigo(S: Site) {
  const [x, z] = N.trigo, p: Geo[] = [];
  // espantalhos que ainda são só espantalhos: farda azul e capacete no lugar da cabeça
  for (const [dx, dz, a] of [[-11, -5, 0.4], [9, -7, -0.6], [-7, 7, 2.6]] as const) if (!no(x + dx, z + dz, 1)) p.push(...mv([scarecrowGeo(), pano(0.7, 0.6, 0.34, VELHO, [0, 1.15, 0], [0, 0, 0], VELHOT), smooth(new THREE.SphereGeometry(0.2, 10, 6, 0, 6.283, 0, 1.7), PRATA, [0, 1.78, 0], 1, PRATAT, DETAIL.metal)], x + dx, z + dz, a)), sombra(S, x + dx, z + dz, 1);
  // a colheita que começou: seis feixes amarrados, e a foice largada na leira
  for (let i = 0; i < 6; i++) p.push(smooth(lathe([[0.001, 0], [0.3, 0], [0.16, 0.5], [0.34, 1], [0.001, 1.05]], 9), "#c09a4e", [x + 3 + (i % 3) * 0.8, 0, z + 5 + Math.floor(i / 3) * 0.9], 1, "#f0d48c", DETAIL.cloth));
  p.push(ferro(new THREE.TorusGeometry(0.34, 0.03, 5, 12, 2.4), [x + 1.6, 0.06, z + 5], [Math.PI / 2, 0, 0.5], PRATA, PRATAT), pau([x + 1.2, 0.05, z + 5.4], 0.5, 0.03, [0, 0.6, Math.PI / 2]));
  const q: Geo[] = []; cerca(q, S, [[x - 26, z - 13], [x - 6, z - 14], [x + 14, z - 14], [x + 22, z - 13]], 8701, 0.25), add(S, p), add(S, q);
}
function lacre(S: Site) {
  const [x, z] = N.lacre, p: Geo[] = [];
  // porteira de fazenda grande, fechada com corrente e chumbo; a cerca de um lado foi arrancada
  for (const s of [-1, 1]) p.push(wall(0.9, 2.9, 0.9, SURF.cantaria, "#8c8880", "#bcb8ae", [x + s * 3.2, 1.45, z - 5], 0.05), smooth(ball(0.3), "#8c8880", [x + s * 3.2, 3.15, z - 5], 1, "#cac4b8", DETAIL.none));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) p.push(viga(2.6, 0.14, 0.08, [x + s * 1.38, 0.5 + i * 0.42, z - 5], [0, 0, 0], "#7a5a3a", "#a88456", i)); p.push(viga(5.6, 0.2, 0.2, [x, 3.6, z - 5]), ...estandarte(x, 3.55, z - 4.9, 1.5, 1.1, true));
  p.push(smooth(new THREE.TorusGeometry(0.22, 0.045, 6, 12), C.iron, [x, 1.2, z - 4.9], 1, C.ironT, DETAIL.metal), smooth(cyl(0.16, 0.16, 0.06, 12), "#7a7e88", [x, 0.92, z - 4.86], 1, "#b4bac4", DETAIL.metal, [Math.PI / 2, 0, 0]));
  const q: Geo[] = []; cerca(q, S, [[x + 3.8, z - 5], [x + 14, z - 5.4], [x + 22, z - 2]], 8711, 0.05), cerca(q, S, [[x - 14, z - 6], [x - 18, z - 5]], 8712, 0.1); add(S, q);
  for (let i = 0; i < 6; i++) p.push(viga(1.8, 0.12, 0.07, [x - 6 - i * 1.1, 0.06, z - 4 + Math.sin(i * 2) * 0.8], [0, i, 0.03], "#7a5a3a", "#a88456", i));
  p.push(...mesa(x + 7, z + 2, 1.6, 0.8), chato(box(0.4, 0.02, 0.3), "#f0e6cc", [x + 7, 0.87, z + 2], [0, 0.3, 0]), ...cadeira(x + 7, z + 3.1, Math.PI), ...barris(x - 7, z + 4, 3, 8713), ...etiqueta(x + 3.2, 1.9, z - 4.5));
  add(S, p), sombra(S, x, z - 5, 4, 0.6), fogo(S, x - 3, z + 5, 0.9);
}
function bivaque(S: Site) {
  const [x, z] = N.bivaque, p: Geo[] = [];
  // duas fileiras de barraca, a doze passos: doze, mesmo sem ninguém mandar
  for (let i = 0; i < 6; i++) { const X = x - 12 + (i % 3) * 11, Z = z + (i > 2 ? 8.6 : -8.4); if (!no(X, Z, 2.4)) barraca(S, X, Z, i > 2 ? Math.PI : 0, i % 2 ? VELHO : "#5a6488", i % 2 ? VELHOT : "#8c98bc"); }
  for (let i = 0; i < 5; i++) p.push(pau([x + 7 + i * 0.4, 1, z - 4.4], 2, 0.03, [0.1, 0, (i - 2) * 0.06]), smooth(new THREE.ConeGeometry(0.06, 0.28, 6), "#aab2bc", [x + 7 + i * 0.4 - (i - 2) * 0.06, 2.1, z - 4.3], 1, "#e4e8ee", DETAIL.metal));
  p.push(...escudo(x + 6, z - 3.6, 0.5, VELHO, true), ...mv(caixas(8721), x - 5.6, z - 4, 0.4), ...[0, 1, 2, 3].map((i) => toco(x + Math.cos(i * 1.57 + 0.6) * 2.4, z + 3 + Math.sin(i * 1.57 + 0.6) * 1.9, 0.75, i + 3)));
  add(S, p), fogo(S, x, z + 3.4, 1, true);
}
function justa(S: Site) {
  const [x, z] = N.justa, p: Geo[] = [];
  // a baia comprida no meio, pintada de azul e branco, e a arquibancada com toldo
  for (let i = 0; i < 13; i++) { const X = x - 15 + i * 2.5; if (!no(X, z, 1.3)) p.push(pau([X, 0.65, z], 1.3, 0.08), viga(2.4, 0.42, 0.08, [X + 1.2, 0.95, z], [0, 0, 0], i % 2 ? VELHO : "#c8c2b4", i % 2 ? VELHOT : "#f0ead8")); }
  for (let k = 0; k < 3; k++) p.push(viga(13, 0.14, 0.9, [x - 3, 0.5 + k * 0.5, z - 9 - k * 0.9]), ...[-6, -3, 0, 3, 6].map((d) => viga(0.16, 0.5 + k * 0.5, 0.7, [x - 3 + d, (0.5 + k * 0.5) / 2, z - 9 - k * 0.9])));
  for (const d of [-6.4, 6.4]) p.push(pau([x - 3 + d, 2, z - 8.6], 4, 0.09), pau([x - 3 + d, 2.2, z - 11.6], 4.4, 0.09)); for (let i = 0; i < 12; i++) p.push(pano(1.12, 0.05, 3.6, i % 2 ? VELHO : "#d8d2c4", [x - 9.2 + i * 1.12, 4.1, z - 10.1], [0.14, 0, 0], i % 2 ? VELHOT : "#f8f2e2"));
  p.push(...estandarte(x - 3, 3.9, z - 8.3, 1.8, 1.6, true));
  // o boneco que gira, lanças quebradas, o cavalete onde punham a sela
  p.push(pau([x + 11, 1.2, z + 7], 2.4, 0.1), viga(2.4, 0.12, 0.12, [x + 11, 2.1, z + 7], [0, 0.5, 0]), ...escudo(x + 10, z + 7.6, 0.5, "#8a2a24"), smooth(ball(0.24), "#a8865a", [x + 12, 1.7, z + 6.4], [1, 1.3, 1], "#d0b080", DETAIL.cloth));
  for (let i = 0; i < 9; i++) p.push(pau([x - 10 + i * 2.6, 0.06, z + 4 + Math.sin(i * 2.3) * 2.6], 0.9 + (i % 3) * 0.5, 0.045, [0, i * 1.3, Math.PI / 2], i % 2 ? "#8a2f34" : "#c8c0b0", i % 2 ? "#b85a50" : "#f0e8d8"));
  for (let i = 0; i < 3; i++) p.push(...mv([viga(1.4, 0.3, 0.3, [0, 0.9, 0]), ...[-0.5, 0.5].flatMap((a) => [-1, 1].map((b) => pau([a, 0.45, b * 0.25], 0.95, 0.045, [b * -0.25, 0, 0]))), ...(i ? [] : [pano(0.9, 0.2, 0.7, "#5a3426", [0, 1.1, 0], [0, 0, 0], "#84543c")])], x - 11 + i * 2.2, z + 9, 0.2));
  add(S, p), sombra(S, x - 3, z - 10, 6, 0.7);
}
function canil(S: Site) {
  const [x, z] = N.canil, p: Geo[] = [];
  // casinhas de pedra em fila, cada uma com o nome na verga; correntes compridas, sem ninguém na ponta
  for (let i = 0; i < 6; i++) { const X = x - 8 + i * 3.2, Z = z - 7; p.push(wall(2.2, 1.3, 1.8, SURF.alvenaria, "#8a8070", "#b0a48e", [X, 0.65, Z], 0.04), ...roof({ w: 2.4, d: 2, rise: 0.8, y: 1.3, kind: "ardosia", seed: 8740 + i, over: 0.2, gable: 0.2 }).map((g) => g.translate(X, 0, Z)), chato(box(0.8, 0.95, 0.05), "#17120f", [X, 0.48, Z + 0.92]), chato(box(0.7, 0.18, 0.03), "#d8c8a0", [X, 1.12, Z + 0.95])); p.push(tube([[X + 0.6, 0.3, Z + 1], [X + 0.9, 0.05, Z + 2], [X + 0.4 + Math.sin(i) * 0.8, 0.05, Z + 3 + (i % 2)]], [0.03, 0.03, 0.03], C.iron, C.ironT, 5, 0, DETAIL.metal)); sombra(S, X, Z, 1.8); }
  p.push(viga(2.2, 1.5, 0.08, [x + 8.6, 1.5, z - 1]), ...[-0.9, 0.9].map((d) => pau([x + 8.6 + d, 1.1, z - 1], 2.2, 0.07)), ...[0, 1, 2, 3, 4].map((i) => chato(box(1.6, 0.07, 0.02), "#e8dcc0", [x + 8.6, 2 - i * 0.24, z - 0.94])));
  p.push(viga(2.6, 0.4, 0.7, [x - 3, 0.2, z + 6], [0, 0.2, 0], "#5a4430", "#7e6246"), ...[0, 1, 2, 3, 4, 5, 6].flatMap((i) => osso(x - 6 + i * 2, z + 3 + Math.sin(i * 2.1) * 3, i, 1.1)));
  add(S, p); const q: Geo[] = []; cerca(q, S, [[x - 12, z - 9], [x - 12, z + 6], [x - 6, z + 9.6]], 8751, 0.2), cerca(q, S, [[x + 12, z - 9], [x + 12, z + 2]], 8752, 0.2); add(S, q);
}
function adega(S: Site) {
  const [x, z] = N.adega, p: Geo[] = [], r = rng(8761), h = house({ w: 9, d: 5, roof: "telhaVelha", walls: "pedra", door: null, seed: 8762, dark: true, flowers: false, moss: 0.4, shutter: null });
  add(S, h.geo, x - 1, z - 8), sombra(S, x - 1, z - 8, 6, 0.8);
  // porta dupla arrombada e os barris grandes deitados, um por ano
  p.push(chato(box(2.6, 2.1, 0.06), "#140f0c", [x - 1, 1.05, z - 5.46]), ...mv([viga(1.25, 2.1, 0.1, [0, 0, 0])], x + 1.4, z - 4.2, 0.9, 0.3, 1.2, 0.1));
  for (let i = 0; i < 5; i++) { const X = x - 9 + i * 4.4, Z = z + 5.6 + (i % 2) * 1.4; if (no(X, Z, 1.6)) continue; p.push(drum(1.05, 1.05, 2.1, 18, SURF.madeira, "#7a4e30", "#a87448").rotateX(Math.PI / 2).translate(X, 1.15, Z - 1), ...[-0.7, 0, 0.7].map((d) => smooth(new THREE.TorusGeometry(1.07, 0.05, 6, 20), C.iron, [X, 1.15, Z + d], 1, C.ironT, DETAIL.metal)), viga(1.9, 0.3, 0.3, [X, 0.15, Z - 0.6]), viga(1.9, 0.3, 0.3, [X, 0.15, Z + 0.6]), chato(cyl(0.98, 0.98, 0.04, 18), "#8a5c3a", [X, 1.15, Z + 1.06], [Math.PI / 2, 0, 0], "#b88454"), smooth(cyl(0.06, 0.06, 0.2, 7), "#4a3022", [X, 0.5, Z + 1.14], 1, "#6e4a36", DETAIL.wood, [Math.PI / 2, 0, 0])); if (i === 2) p.push(...estandarte(X, 2.1, Z + 1.08, 0.9, 0.7)); sombra(S, X, Z, 1.8); }
  for (let i = 0; i < 14; i++) p.push(smooth(cyl(0.09, 0.075, 0.16, 8), i % 3 ? "#8a6440" : PRATA, [x - 6 + r() * 13, 0.08, z - 2 + r() * 5], 1, i % 3 ? "#b89060" : PRATAT, DETAIL.wood, [r() < 0.5 ? 1.57 : 0, r() * 6, 0]));
  // parreira pisada
  for (let i = 0; i < 4; i++) for (const s of [0, 1]) { const X = x + 8 + i * 2.2, Z = z - 7 + s * 3; p.push(pau([X, 0.7, Z], 1.4, 0.05)); if (i < 3) p.push(viga(2.2, 0.04, 0.04, [X + 1.1, 1.2, Z]), ...[0, 1, 2].map((k) => smooth(ball(0.26), "#5a7a3a", [X + 0.4 + k * 0.7, 1.05, Z], [1.2, 0.8, 0.7], "#a0c060")), smooth(ball(0.12), "#5a2a5a", [X + 0.8, 0.8, Z + 0.1], [1, 1.5, 1], "#8a4a84")); }
  add(S, p), fogo(S, x + 1, z + 1.4, 0.9), mole(S, [0, 1, 2].map((i) => chato(cyl(0.7 + i * 0.2, 0.8 + i * 0.2, 0.015, 14), "#5a2030", [x - 4 + i * 3, 0.03 + i * 0.003, z + 3.4 + (i % 2)])));
}
function moinhos(S: Site, spin: WorldBuild["spinners"]) {
  const [x, z] = N.moinhos, p: Geo[] = [];
  moinho(S, spin, x - 10, z - 7, 0.95, 0.62, 3), moinho(S, spin, x + 1, z - 10, 1.08, 0.5, 5, 0.2), moinho(S, spin, x + 12, z - 6, 0.9, 0.72, 7, 0.45);
  // sacos que ninguém carregou, farinha no chão, a mó gasta encostada
  p.push(...sacos(x - 5, z - 4, 7, "#e0d4b8"), ...sacos(x + 5.4, z - 5, 5, "#e0d4b8"), pc(cyl(0.9, 0.9, 0.24, 20), "#8c867c", [x + 6, 0.8, z + 4], { surf: SURF.pedra, top: "#bcb6aa", r: [1.25, 0, 0] }), chato(cyl(0.16, 0.16, 0.26, 10), "#2a2420", [x + 6, 0.8, z + 4], [1.25, 0, 0]), ...mv(caixas(8771), x - 9, z + 4.6, 0.4));
  add(S, p), add(S, carroca(false), x - 2, z + 6.4, 1.8), sombra(S, x - 2, z + 6.4, 2.6), fogo(S, x + 9.4, z + 4.6, 0.8), mole(S, Array.from({ length: 16 }, (_, i) => chato(cyl(0.2 + (i % 4) * 0.12, 0.24 + (i % 4) * 0.12, 0.012, 10), "#94805c", [x - 5.4 + (i % 8) * 0.34 + (i > 7 ? 8 : 0), 0.03 + i * 0.001, z - 2.8 + Math.sin(i * 2.4) * 0.6], [0, i, 0], "#a4906a")));
}
function falcoaria(S: Site) {
  const [x, z] = N.falcoaria, p: Geo[] = [];
  // casa de ripa, aberta: por dentro só poleiros
  p.push(...telheiro(x - 3, z - 7, 8, 4, "lasca", 8781, 2.7)); for (let i = 0; i < 17; i++) p.push(viga(0.12, 2.2, 0.06, [x - 6.9 + i * 0.49, 1.1, z - 8.9], [0, 0, 0], "#7a6248", "#a88c66", i));
  for (let k = 0; k < 3; k++) p.push(viga(6.6, 0.09, 0.09, [x - 3, 1.1 + k * 0.4, z - 8.2 + k * 0.7]));
  // poleiros de arco no gramado, com placa de cobre e tira de couro; tigela de água limpa
  for (let i = 0; i < 9; i++) { const X = x - 8 + (i % 5) * 4 + (i > 4 ? 2 : 0), Z = z + (i > 4 ? 5.4 : 1.6); if (no(X, Z, 1)) continue; p.push(pau([X, 0.55, Z], 1.1, 0.045), smooth(new THREE.TorusGeometry(0.34, 0.05, 6, 14, Math.PI), "#7a5238", [X, 1.05, Z], 1, "#a87a54", DETAIL.none), chato(box(0.26, 0.12, 0.02), "#b8743a", [X, 0.6, Z + 0.06], [0, 0, 0], "#e8a468"), smooth(lathe([[0.001, 0], [0.2, 0.02], [0.26, 0.1], [0.22, 0.09], [0.001, 0.05]], 12), "#8a8a90", [X + 0.6, 0, Z + 0.3], 1, "#b8bcc8"), chato(cyl(0.2, 0.2, 0.01, 12), "#7ab0c8", [X + 0.6, 0.09, Z + 0.3], [0, 0, 0], "#c0e4f0")); sombra(S, X, Z, 0.7, 0.4); }
  p.push(...mesa(x + 7.4, z - 6, 1.5, 0.7), ...[0, 1, 2].map((i) => smooth(ball(0.1), "#7a4a30", [x + 7 + i * 0.4, 0.94, z - 6], [1, 1.2, 1], "#a87050", DETAIL.none)), pano(0.24, 0.06, 0.4, "#6a4630", [x + 7.8, 0.88, z - 5.8], [0, 0.4, 0], "#946a46"));
  add(S, p);
}
function estrebaria(S: Site) {
  const [x, z] = N.estrebaria, p: Geo[] = [];
  // duas alas de baias, porta aberta em todas; cocho vazio, menos um
  for (const [cx, n, s] of [[-9, 5, 1], [9, 5, -1]] as const) {
    p.push(...roof({ w: n * 2.4 + 0.6, d: 4, rise: 1.7, y: 2.7, kind: "telhaVelha", seed: 8790 + s, over: 0.5, gable: 0.3 }).map((g) => g.translate(x + cx, 0, z - 8)), wall(n * 2.4, 2.7, 0.3, SURF.reboco, "#cdbf9f", "#ece2c8", [x + cx, 1.35, z - 9.8], 0.03));
    for (let i = 0; i <= n; i++) { const X = x + cx - n * 1.2 + i * 2.4; p.push(viga(0.16, 1.6, 3.4, [X, 0.8, z - 8.1]), pau([X, 1.4, z - 6.3], 2.8, 0.1)); if (i < n) p.push(viga(1.9, 0.4, 0.5, [X + 1.2, 0.8, z - 9.3], [0, 0, 0], "#5a4430", "#7e6246"), ...mv([viga(1.9, 1.15, 0.07, [0.95, 0.7, 0], [0, 0, 0], "#7a5a3a", "#a88456", i)], X + 0.2, z - 6.2, -1.1 - (i % 3) * 0.3), chato(box(0.5, 0.18, 0.03), "#d8c8a0", [X + 1.2, 2.45, z - 6.16])); }
    sombra(S, x + cx, z - 8, 5.6, 0.75);
  }
  p.push(smooth(ball(0.09), "#b8322a", [x - 9.2, 1.06, z - 9.2], 1, "#f07a5a"), ...poco(S, AZ, x, z - 8.4, "telhaVelha"));
  // o pátio: argolas de amarrar, ferraduras penduradas, feno que virou cama de gente
  for (let i = 0; i < 4; i++) { const X = x - 9 + i * 6; if (!no(X, z + 6, 0.8)) p.push(pau([X, 0.6, z + 6], 1.2, 0.1), smooth(new THREE.TorusGeometry(0.12, 0.025, 5, 12), C.iron, [X, 1, z + 6.12], 1, C.ironT, DETAIL.metal)); }
  for (let i = 0; i < 8; i++) p.push(ferro(new THREE.TorusGeometry(0.13, 0.03, 5, 10, 4.4), [x + 5 + (i % 4) * 0.4, 1.3 + Math.floor(i / 4) * 0.4, z - 6.1], [0, 0, 2.5]));
  p.push(feno(x - 12, z + 2, 1.1, 8795), feno(x + 12, z + 1.4, 1, 8796), pano(1.6, 0.06, 0.9, VELHO, [x - 12, 0.95, z + 2], [0.1, 0.4, 0], VELHOT));
  add(S, p), fogo(S, x + 3, z + 2.4, 0.8);
}
function leiloada(S: Site) {
  const [x, z] = N.leiloada, p: Geo[] = [], h = house({ w: 11, d: 5.4, floors: 2, roof: "ardosia", walls: "reboco", color: "#d8cba8", door: 0, seed: 8801, dark: true, flowers: false, moss: 0.3, shutter: VELHO, chimney: [3, -0.6] });
  add(S, h.geo, x, z - 8.4), sombra(S, x, z - 8.4, 7, 0.8), add(S, [...etiqueta(1.1, 1.7, 0), chato(box(0.9, 1.2, 0.02), "#f0e6cc", [0, 1.4, 0]), chato(cyl(0.12, 0.12, 0.02, 12), "#a82a34", [0, 0.95, 0.02], [Math.PI / 2, 0, 0])], x, z - 5.5);
  // a sala inteira posta no terreiro, na ordem de dentro: jantar, piano, quarto, berço
  p.push(...mesa(x - 7, z + 1.4, 3, 1.2, 0, "#5a3a26", "#84583a")); for (let i = 0; i < 6; i++) p.push(...cadeira(x - 8 + (i % 3), z + (i > 2 ? 2.6 : 0.2), i > 2 ? Math.PI : 0, "#5a3a26", "#84583a", true), ...etiqueta(x - 8 + (i % 3), 1.05, z + (i > 2 ? 2.9 : 0.4)));
  p.push(...mv([viga(1.7, 0.36, 0.8, [0, 0.9, 0], [0, 0, 0], "#2e2020", "#5a4038"), viga(1.7, 0.7, 0.24, [0, 1.3, -0.28], [0, 0, 0], "#2e2020", "#5a4038"), chato(box(1.4, 0.03, 0.2), "#f4ecd8", [0, 1.09, 0.3]), ...[-0.7, 0.7].map((d) => viga(0.12, 0.8, 0.6, [d, 0.4, 0], [0, 0, 0], "#2e2020", "#5a4038"))], x - 1.4, z + 3.4, 0.3), ...etiqueta(x - 1.2, 1.7, z + 3.4), ...cadeira(x - 1, z + 4.6, 2.9));
  p.push(...mv([viga(1.7, 0.3, 2.2, [0, 0.4, 0], [0, 0, 0], "#5a3a26", "#84583a"), pano(1.6, 0.24, 2, "#d8ccb4", [0, 0.62, 0], [0, 0, 0], "#f8f0dc"), viga(1.8, 1.4, 0.12, [0, 0.8, -1.1], [0, 0, 0], "#5a3a26", "#84583a"), pano(0.6, 0.16, 0.4, "#f0e8d8", [0.3, 0.8, -0.7])], x + 5, z + 1.4, -0.2), ...etiqueta(x + 5.4, 1.1, z + 2.6));
  p.push(...mv([viga(0.8, 0.4, 0.5, [0, 0.45, 0], [0, 0, 0], "#c8b48c", "#f0dcb0"), ...[-1, 1].map((s) => smooth(new THREE.TorusGeometry(0.5, 0.04, 5, 12, 1.2), "#a88c5c", [s * 0.36, 0.55, 0], 1, "#d8bc88", DETAIL.none, [Math.PI, Math.PI / 2, 0.97]))], x + 9, z + 3.6, 0.4), ...etiqueta(x + 9.3, 0.75, z + 3.9));
  p.push(...bau(x + 8.4, z - 1.6, -0.6, true), viga(0.8, 1.5, 0.07, [x + 1.6, 0.8, z + 0.4], [-0.14, -0.2, 0], OURO, OUROT), chato(box(0.6, 1.26, 0.02), "#a8c4d4", [x + 1.61, 0.82, z + 0.46], [-0.14, -0.2, 0], "#e0f0f8"));
  add(S, p), sombra(S, x - 7, z + 1.4, 2.4, 0.5), sombra(S, x + 5, z + 1.4, 1.8, 0.5), sombra(S, x - 1.4, z + 3.4, 1.4, 0.5);
}
function recado(S: Site) {
  const [x, z] = N.recado, p: Geo[] = [];
  ruinTower(S, x + 1, z - 7 + AZ, 2.6, 8, 0.4, 88);
  // o mastro dos braços: três réguas articuladas, a mensagem ainda armada
  p.push(pau([x + 1, 9.6, z - 7], 5, 0.12), viga(3.4, 0.24, 0.1, [x + 1, 11.4, z - 6.85], [0, 0, 0.35], "#8a2a24", "#c05a44"), viga(1.6, 0.2, 0.1, [x + 2.8, 12.4, z - 6.8], [0, 0, 1.3], "#d8d0bc", "#fff8e8"), viga(1.6, 0.2, 0.1, [x - 0.8, 10.5, z - 6.8], [0, 0, -0.7], "#d8d0bc", "#fff8e8"));
  p.push(tube([[x + 1.2, 11, z - 6.7], [x + 1.6, 5, z - 4.8], [x + 2.2, 0.6, z - 3.4]], [0.025, 0.025, 0.025], "#a89060", "#d0ba88", 5), viga(0.9, 0.8, 0.5, [x + 2.2, 0.4, z - 3.4], [0, 0.2, 0]));
  p.push(...mesa(x - 5, z - 1, 1.8, 0.9), chato(box(0.9, 0.02, 0.6), "#f0e6cc", [x - 5, 0.87, z - 1], [0, 0.2, 0]), ...cadeira(x - 5, z + 0.2, Math.PI), ...mv(caixas(8811), x - 7, z - 4.6, 0.3), ...Array.from({ length: 10 }, (_, i) => pau([x + 5 + (i % 5) * 0.12, 0.6, z - 1 + Math.floor(i / 5) * 0.14], 1, 0.018, [0.1, 0, 0.1], "#c8b080", "#f0dcb0")));
  add(S, p), fogo(S, x - 1, z + 3, 0.9), palicada(S, anel(x, z, 12, 9.4, Math.PI * 1.1, Math.PI * 1.36, 5), [], 1.9);
}
function forno(S: Site) {
  const [x, z] = N.forno, p: Geo[] = [];
  // seis fornos de tijolo encostados num muro só; dois acesos, e a mesa de abrir massa do tamanho de um rancho
  p.push(wall(18, 1.4, 0.7, SURF.tijolo, "#7a4a38", "#a8705a", [x, 0.7, z - 9.4], 0.04));
  for (let i = 0; i < 6; i++) { const X = x - 7.5 + i * 3, on = i === 1 || i === 4; p.push(pc(new THREE.SphereGeometry(1.32, 16, 9, 0, 6.283, 0, 1.571), "#8a5440", [X, 0.7, z - 7.6], { surf: SURF.tijolo, top: "#c0806a" }), drum(1.4, 1.36, 0.72, 16, SURF.alvenaria, "#7c7166", "#a09384", [X, 0, z - 7.6]), chato(box(0.8, 0.6, 0.06), on ? "#ff8a30" : "#17100c", [X, 1, z - 6.32], [0, 0, 0], on ? "#ffd080" : "#2a1e18"), pc(cyl(0.2, 0.24, 0.9, 10), "#7a4a38", [X, 2.2, z - 8], { surf: SURF.tijolo, top: "#a8705a" })); sombra(S, X, z - 7.6, 2); if (on) S.lamps.push([X, 1, z - 5.8 + AZ]), S.smokes.push([X, 2.8, z - 8 + AZ]); }
  p.push(...mesa(x - 2, z - 1.4, 5.4, 1.2, 0, CL[0], CL[1]), ...Array.from({ length: 11 }, (_, i) => smooth(ball(0.2), i % 4 ? "#c08a48" : "#f0e4c8", [x - 4.3 + i * 0.46, 0.94, z - 1.6 + (i % 2) * 0.44], [1.3, 0.7, 1], i % 4 ? "#ecc07a" : "#fffaf0")));
  p.push(...sacos(x + 5.6, z - 3.4, 8, "#e0d4b8"), ...barris(x + 8.4, z - 4, 2, 8821), ...mv([placed(woodpileGeo(8822), [0, 0, 0], 1.4)], x - 10.6, z - 5, 1.4), ...[0, 1, 2].map((i) => pau([x + 2.6 + i * 0.3, 1.1, z - 5.6], 2.6, 0.03, [0.28, 0, 0])), ...[0, 1, 2].map((i) => viga(0.4, 0.04, 0.5, [x + 2.6 + i * 0.3, 2.3, z - 5.26], [0.28, 0, 0], CL[0], CL[1])));
  p.push(...[-0.9, 0.9].map((d) => pau([x + 9.6 + d, 1, z + 3.6], 2, 0.06)), viga(2, 1.1, 0.07, [x + 9.6, 1.5, z + 3.6]), chato(box(1.5, 0.8, 0.02), "#2e3230", [x + 9.6, 1.5, z + 3.65]));
  add(S, p), sombra(S, x - 2, z - 1.4, 3.2, 0.5);
}
const CL = [CLARA, CLARAT] as const;
function curral(S: Site) {
  const [x, z] = N.curral, p: Geo[] = [], q: Geo[] = [];
  // curral de pau grosso, porteira arrombada de dentro pra fora; tronco de marcar, cocho, chifre na porteira
  for (const [a, b, c, d] of [[-13, -9, 13, -9], [-13, -9, -13, 8], [13, -9, 13, 2], [-13, 8, -5, 9.6]] as const) { const L = Math.hypot(c - a, d - b), n = Math.round(L / 2.2), ry = Math.atan2(-(d - b), c - a); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, X = x + a + (c - a) * u, Z = z + b + (d - b) * u; if (no(X, Z, 1.6)) continue; q.push(...mv([pau([-L / n / 2, 0.85, 0], 1.7, 0.15), ...[0.5, 0.95, 1.4].map((y, k) => viga(L / n + 0.1, 0.16, 0.12, [0, y, 0.06], [0, 0, (k - 1) * 0.015], "#6a4e34", "#98764e", i + k))], X, Z, ry)); sombra(S, X, Z, 1.2, 0.5); } }
  for (let i = 0; i < 5; i++) p.push(viga(2.2, 0.16, 0.12, [x + 14 + (i % 3) * 0.9, 0.08, z + 4 + i * 0.8], [0, 0.4 + i, 0.04], "#6a4e34", "#98764e", i));
  p.push(viga(3.4, 0.5, 0.8, [x - 6, 0.25, z - 6.6], [0, 0, 0], "#5a4430", "#7e6246"), chato(box(3, 0.02, 0.5), "#5a8a98", [x - 6, 0.44, z - 6.6], [0, 0, 0], "#a0ccd4"), feno(x + 5, z - 6, 1.2, 8831), feno(x + 7, z - 5.4, 1, 8832));
  p.push(...[-0.5, 0.5].map((d) => pau([x + 9.6 + d, 1, z - 6.6], 2, 0.12)), viga(1.4, 0.18, 0.18, [x + 9.6, 1.9, z - 6.6]), ...[-1, 1].map((s) => tube([[x - 13 + s * 0.1, 2, z + 8.1], [x - 13 + s * 0.55, 2.15, z + 8.1], [x - 13 + s * 0.7, 2.6, z + 8.1]], [0.09, 0.07, 0.01], "#d8ccb0", "#fbf4e0", 7, 0, DETAIL.none)));
  add(S, q), add(S, p);
}
function alvos(S: Site) {
  const [x, z] = N.alvos, p: Geo[] = [], r = rng(8841);
  // alvos de palha no fundo do campo, uma linha de tiro com vara fincada, flechas por todo lado
  for (let i = 0; i < 5; i++) { const X = x - 11 + i * 5.4, Z = z - 8 - (i % 2); p.push(...[-0.5, 0.5].map((d) => pau([X + d, 0.95, Z - 0.3], 1.9, 0.06, [0.2, 0, d * -0.2])), smooth(cyl(0.95, 0.95, 0.34, 20), "#c8a054", [X, 1.3, Z], 1, "#f0d490", DETAIL.cloth, [Math.PI / 2 - 0.14, 0, 0]), ...([[0.8, "#e8e0cc"], [0.56, VELHO], [0.32, "#b83a2e"], [0.13, "#f0d060"]] as const).map(([R, c], k) => chato(cyl(R, R, 0.02, 20), c, [X, 1.32 + k * 0.004, Z + 0.18 + k * 0.012], [Math.PI / 2 - 0.14, 0, 0]))); if (i === 2) p.push(chato(box(0.5, 0.14, 0.02), OURO, [X, 1.36, Z + 0.25], [-0.14, 0, 0], OUROT), ...[-0.2, 0, 0.2].map((d) => chato(new THREE.ConeGeometry(0.07, 0.18, 4), OURO, [X + d, 1.5, Z + 0.23], [-0.14, 0, 0], OUROT))); for (let k = 0; k < 6; k++) p.push(pau([X + (r() - 0.5) * 0.9, 1.3 + (r() - 0.5) * 0.9, Z + 0.55], 0.75, 0.014, [Math.PI / 2 - 0.1, 0, (r() - 0.5) * 0.2], "#d8c8a0", "#fff0d0")); sombra(S, X, Z, 1.4); }
  for (let i = 0; i < 7; i++) if (!no(x - 11 + i * 3.6, z + 6, 0.6)) p.push(pau([x - 11 + i * 3.6, 0.5, z + 6], 1, 0.03), ...[0, 1, 2].map((k) => pau([x - 10.7 + i * 3.6 + k * 0.1, 0.4, z + 6.1], 0.8, 0.014, [0.1, 0, k * 0.06], "#d8c8a0", "#fff0d0")));
  p.push(...mv(caixas(8842), x + 13, z - 3, 0.3), ...escudo(x + 12, z - 1, 1, VELHO, true)); add(S, p);
  mole(S, Array.from({ length: 34 }, () => pau([x + (r() - 0.5) * 26, 0.24, z - 3 + (r() - 0.5) * 12], 0.7, 0.014, [0.5 + r() * 0.4, r() * 6, 0], "#d8c8a0", "#fff0d0")));
}
function arcas(S: Site) {
  const [x, z] = N.arcas, p: Geo[] = [], r = rng(8851);
  // sete arcas abertas em meia-lua, cheias de pedra de rio; a carreta que trouxe; a balança
  for (let i = 0; i < 7; i++) { const a = Math.PI * (1.08 + i * 0.14), X = x + Math.cos(a) * 7.4, Z = z + 1 + Math.sin(a) * 6; p.push(...mv([viga(1.4, 0.7, 0.9, [0, 0.35, 0], [0, 0, 0], "#5a3a26", "#84583a"), viga(1.4, 0.1, 0.9, [0, 0.9, -0.62], [-1.1, 0, 0], "#5a3a26", "#84583a"), ...[-0.45, 0.45].map((d) => ferro(box(0.12, 0.74, 0.94), [d, 0.36, 0], [0, 0, 0], "#5a606a", PRATA)), chato(cyl(0.12, 0.12, 0.03, 10), "#7a7e88", [0, 0.5, 0.47], [Math.PI / 2, 0, 0], "#c0c6d0")], X, Z, -a - Math.PI / 2)); for (let k = 0; k < 9; k++) p.push(smooth(ball(0.15 + r() * 0.07), "#8a8e90", [X + (r() - 0.5) * 0.9, 0.74, Z + (r() - 0.5) * 0.5], [1.2, 0.7, 1], "#a2a6a4", DETAIL.none)); sombra(S, X, Z, 1.2); }
  for (let i = 0; i < 40; i++) p.push(smooth(ball(0.1 + r() * 0.09), i % 3 ? "#8a8e90" : "#a09888", [x + (r() - 0.5) * 11, 0.05, z - 1 + (r() - 0.5) * 7], [1.3, 0.7, 1], "#a09e96", DETAIL.none));
  p.push(...mesa(x + 7.6, z + 4, 1.4, 0.8), pau([x + 7.6, 1.3, z + 4], 0.9, 0.03), viga(1.2, 0.05, 0.05, [x + 7.6, 1.72, z + 4], [0, 0, 0.12], OURO, OUROT), ...[-1, 1].map((s) => smooth(cyl(0.2, 0.14, 0.05, 12), OURO, [x + 7.6 + s * 0.55, 1.2 + s * 0.07, z + 4], 1, OUROT, DETAIL.metal)));
  add(S, p), add(S, carroca(false), x - 9, z + 5.6, 0.9), sombra(S, x - 9, z + 5.6, 2.6), fogo(S, x + 1, z + 5.4, 0.8);
}
function espadas(S: Site) {
  const [x, z] = N.espadas, p: Geo[] = [], r = rng(8861);
  // em fileira, como tropa: cada um fincou a sua no lugar em que marchava
  for (let j = 0; j < 9; j++) for (let i = 0; i < 17; i++) { const X = x - 14 + i * 1.75 + (r() - 0.5) * 0.3, Z = z - 8 + j * 2.1 + (r() - 0.5) * 0.3; if (no(X, Z, 0.7) || Math.hypot((X - x) / 16, (Z - z) / 10) > 1) continue; const q = r(); if (q < 0.16) p.push(chato(box(0.16, 0.02, 0.12), "#2a201a", [X, 0.03, Z], [0, r(), 0])); else if (q > 0.24) p.push(...espada(X, Z, r() * 0.5 - 0.25 + (q > 0.9 ? 1.4 : 0), (r() - 0.5) * 0.24)); }
  p.push(...espada(x + 6.2, z - 4.6, 0.1, 0.05, "#2f55a8", true), ...escudo(x - 3, z - 9.6, 0, VELHO, true), smooth(new THREE.SphereGeometry(0.2, 10, 6, 0, 6.283, 0, 1.7), PRATA, [x + 3, 0.1, z + 7], [1, 1, 1.1], PRATAT, DETAIL.metal));
  mole(S, p);
}
function capela(S: Site) {
  const [x, z] = N.capela, p: Geo[] = [], r = rng(8871);
  // capela pequena de pedra clara, com campanário vazio (o sino pagou um mês de soldo)
  p.push(...house({ w: 6.4, d: 7.6, roof: "ardosia", walls: "cantaria", turn: true, door: 0, doorColor: ["#4a5578", "#7886a8"], seed: 8872, dark: true, flowers: false, shutter: null, rise: 3.6 }).geo);
  p.push(...[-0.5, 0.5].map((d) => wall(0.4, 1.8, 0.6, SURF.cantaria, "#8c8880", "#bcb8ae", [d, 6.9, 3], 0.03)), ...roof({ w: 1.7, d: 1, rise: 0.7, y: 7.8, kind: "ardosia", seed: 8873, over: 0.15, gable: 0.15 }).map((g) => g.translate(0, 0, 3)));
  add(S, p, x, z - 8), sombra(S, x, z - 8, 5.4, 0.8);
  const q: Geo[] = [];
  // dois pedestais, com nome e nada em cima; flores frescas nos dois
  for (const s of [-1, 1]) { const X = x + s * 4.6, Z = z - 2.4; q.push(wall(1.3, 0.4, 1.3, SURF.pedra, "#9a958a", "#ccc6b8", [X, 0.2, Z], 0.04), wall(0.95, 1.3, 0.95, SURF.pedra, "#a8a296", "#d8d2c4", [X, 1.05, Z], 0.04), wall(1.15, 0.16, 1.15, SURF.pedra, "#9a958a", "#ccc6b8", [X, 1.78, Z], 0.03), chato(box(0.6, 0.12, 0.02), "#4a443c", [X, 1.2, Z + 0.49]), chato(box(0.36, 0.08, 0.02), "#4a443c", [X, 0.98, Z + 0.49])); for (let i = 0; i < 6; i++) q.push(smooth(ball(0.08), i % 2 ? "#f4ecd8" : "#f0c040", [X - 0.4 + i * 0.16, 0.5, Z + 0.72], 1, "#fffbe8")); sombra(S, X, Z, 1.2); }
  // o túmulo dos avós: tampa arrastada
  for (const [dx, dz] of [[-9, -5], [9, -5.6], [-8.4, 3.6]] as const) q.push(wall(1.5, 0.7, 2.6, SURF.pedra, "#8c8880", "#bcb8ae", [x + dx, 0.35, z + dz], 0.05), pedra(1.5, 0.2, 2.6, [x + dx + 0.7, 0.72, z + dz + 0.3], [0, 0.35, 0.1], 3), chato(box(1.1, 0.03, 2), "#120f0e", [x + dx - 0.1, 0.71, z + dz])), sombra(S, x + dx, z + dz, 1.8);
  for (let i = 0; i < 7; i++) { const X = x - 9 + i * 3.2, Z = z + 7.4 + (i % 2); if (!no(X, Z, 1)) q.push(...lapide(X, Z, i, r)); }
  add(S, q);
}
function arena(S: Site) {
  const [x, z] = N.arena, p: Geo[] = [], R = 13.5;
  // redondel de tábua: porta do pasto escorada ao norte, porta do povo ao sul; arquibancada da sombra em pé, a do sol no chão
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * 6.283, X = x + Math.cos(a) * R, Z = z + Math.sin(a) * R * 0.86; if (no(X, Z, 1.7) || Math.abs(X - x) < 1.6) continue;
    p.push(...mv([viga(1.75, 1.5, 0.14, [0, 0.75, 0], [0, 0, 0], i % 2 ? "#8a3a2c" : "#a04a36", "#c87258", i), pau([0.85, 0.95, 0], 1.9, 0.1), viga(1.8, 0.1, 0.24, [0, 1.52, 0], [0, 0, 0], "#d8c8a0", "#fff0cc")], X, Z, -a + Math.PI / 2)); sombra(S, X, Z, 1.1, 0.5);
    const lado = Math.sin(a) < -0.25 ? 1 : Math.sin(a) > 0.2 && Math.cos(a) > 0.2 ? 2 : 0;
    if (lado === 1 && i % 2) for (let k = 0; k < 3; k++) p.push(...mv([viga(3.9 + k * 0.4, 0.14, 0.8, [0, 1 + k * 0.6, 1 + k * 0.9]), viga(0.16, 1 + k * 0.6, 0.6, [0, (1 + k * 0.6) / 2, 1 + k * 0.9])], X, Z, -a + Math.PI / 2));
    if (lado === 2 && i % 2) p.push(...mv([viga(3, 0.14, 0.7, [0, 0.2, 1.6], [0.2, 0.4, 0.3]), viga(2.4, 0.14, 0.7, [0.6, 0.12, 2.6], [0, 1.2, 0.05])], X, Z, -a + Math.PI / 2));
  }
  p.push(viga(3, 1.8, 0.16, [x, 0.9, z - R * 0.86 - 0.3], [0, 0, 0], "#5a4028", "#8a6644"), viga(2.6, 0.18, 0.18, [x + 0.5, 0.8, z - R * 0.86 + 1], [0, 1.2, 0.5]), ...estandarte(x - 7, 4.6, z - 12.6, 1.6, 1.8, true), ...[-1, 1].map((s) => pau([x - 7 + s * 0.9, 2.3, z - 12.7], 4.6, 0.07)));
  for (const [dx, dz] of [[-7, -2], [7, 3], [-5, 5.6]] as const) p.push(viga(1.8, 1.4, 0.12, [x + dx, 0.7, z + dz], [0, dx, 0], "#a04a36", "#c87258"));
  add(S, p), mole(S, [pano(1, 0.03, 0.8, "#b8322a", [x + 1.4, 0.05, z + 2], [0, 0.6, 0], "#e06a50"), smooth(cyl(0.3, 0.32, 0.05, 14), "#c8a45c", [x - 2.4, 0.05, z - 3], 1, "#ecd08c", DETAIL.cloth)]);
}
function juramento(S: Site) {
  const [x, z] = N.juramento, big = oak(77, "green", true), k = 2.7;
  add(S, [placed(big.wood!, [0, 0, 0], k)], x + 1, z - 6), addW(S, [placed(big.leaves, [0, 0, 0], k)], x + 1, z - 6 + AZ, 0, S.leaf), S.block(x + 1, z - 6 + AZ, 1), sombra(S, x + 1, z - 6, 5.6, 0.7);
  const p: Geo[] = [];
  // tábua na altura do ombro, fitas azuis nos galhos de baixo, o livro aberto na pedra
  for (let i = 0; i < 16; i++) { const a = i * 0.7, d = 2 + (i % 4) * 0.5; p.push(pano(0.09, 0.8 + (i % 3) * 0.3, 0.02, i % 3 ? VELHO : AZULT, [x + 1 + Math.cos(a) * d, 3 + (i % 3) * 0.24, z - 6 + Math.sin(a) * d], [0, a, 0.08], VELHOT)); }
  p.push(pedra(1.4, 0.8, 1, [x - 4.6, 0.4, z - 3], [0, 0.3, 0], 2), viga(0.7, 0.08, 0.5, [x - 4.6, 0.86, z - 3], [0, 0.3, 0], "#4a5578", "#7886a8"), chato(box(0.64, 0.02, 0.44), "#f0e6cc", [x - 4.6, 0.92, z - 3], [0, 0.3, 0]));
  for (let i = 0; i < 9; i++) { const a = Math.PI * (0.05 + i * 0.112); if (!no(x + 1 + Math.cos(a) * 6.4, z - 4 + Math.sin(a) * 6, 0.8)) p.push(toco(x + 1 + Math.cos(a) * 6.4, z - 4 + Math.sin(a) * 6, 0.7, i)); }
  add(S, p), fogo(S, x - 6.6, z + 3.4, 0.8);
}
function nomes(S: Site) {
  const [x, z] = N.nomes, p: Geo[] = [];
  // o poste: um mastro de quatro faces, risco de cima a baixo; a trave da forca ao lado, com a corda enrolada
  p.push(wall(2.6, 0.5, 2.6, SURF.cantaria, "#8c8880", "#bcb8ae", [x, 0.25, z - 4], 0.05), viga(0.9, 4.6, 0.9, [x, 2.7, z - 4], [0, 0, 0], "#6a4e34", "#98764e")); for (let k = 0; k < 16; k++) for (let i = 0; i < 6; i++) p.push(chato(box(0.03, 0.2, 0.012), "#f0e2c4", [x - 0.35 + i * 0.14, 0.8 + k * 0.26, z - 3.54], [0, 0, i === 5 ? 0.9 : 0.06]));
  p.push(pau([x + 5, 2, z - 5], 4, 0.14), viga(2.6, 0.2, 0.2, [x + 6, 3.9, z - 5]), viga(1.4, 0.14, 0.14, [x + 5.5, 3.4, z - 5], [0, 0, 0.8]), ...[0, 1, 2, 3].map((i) => smooth(new THREE.TorusGeometry(0.22, 0.035, 5, 14), "#c0a868", [x + 6.8, 3.6 - i * 0.03, z - 5 + i * 0.05], 1, "#ecd8a0", DETAIL.none, [0, 0.2, 0])));
  p.push(...mv([deadTree(2)], x - 8, z - 5, 1), ...mesa(x - 3.6, z + 2.6, 1.2, 0.8), pot("#3a3a44", [x - 3.6, 0.85, z + 2.6], 0.4)); for (let i = 0; i < 7; i++) p.push(...osso(x - 7 + i * 2.3, z + 5 + Math.sin(i * 2) * 1.6, i, 0.8));
  add(S, p), sombra(S, x, z - 4, 1.8), sombra(S, x - 8, z - 5, 1.6);
}
function penha(S: Site) {
  const [x, z] = N.penha, p: Geo[] = [], r = rng(8901);
  for (const [dx, dz, k] of [[-7, -4, 1.2], [1, -7, 1.35], [6, 3, 1], [-4, 6, 0.9]] as const) {
    if (no(x + dx, z + dz, 1.6)) continue;
    p.push(matacao(x + dx, 0.2, z + dz, [1.8 * k, 1.9, 1.5 * k], Math.round(dx + 8910), "#7e7a72", "#b4aea2"), smooth(new THREE.TorusGeometry(0.75 * k, 0.2, 6, 16), "#6a5238", [x + dx, 1.7, z + dz], 1, "#a88c64", DETAIL.bark, [Math.PI / 2, 0, 0]), ...[0, 1, 2].map((i) => smooth(ball(0.15), "#c8a884", [x + dx - 0.2 + i * 0.22, 1.78, z + dz + (i % 2) * 0.16], [1, 1.3, 1], "#f0dcc0", DETAIL.plaster)));
    // a tira de couro com guizo, que ninguém tirou, virou forro de ninho
    p.push(tube([[x + dx + 0.6, 1.8, z + dz + 0.5], [x + dx + 0.9, 1.3, z + dz + 0.9], [x + dx + 0.8, 0.8, z + dz + 1.2]], [0.025, 0.025, 0.02], "#5a3426", "#8a5a44", 5), smooth(ball(0.07), OURO, [x + dx + 0.8, 0.74, z + dz + 1.2], 1, OUROT, DETAIL.metal)); S.block(x + dx, z + dz + AZ, 1.3 * k), sombra(S, x + dx, z + dz, 2.4 * k);
  }
  // o banco da condessa, virado pro vale
  p.push(pedra(2.4, 0.2, 0.7, [x + 1, 0.55, z + 6.6], [0, 0, 0], 2), ...[-0.8, 0.8].map((d) => pedra(0.3, 0.5, 0.6, [x + 1 + d, 0.25, z + 6.6], [0, 0, 0], 4))); for (let i = 0; i < 12; i++) p.push(...osso(x + (r() - 0.5) * 17, z + (r() - 0.5) * 12, r() * 6, 0.6));
  add(S, p);
}
function maquinas(S: Site) {
  const [x, z] = N.maquinas;
  // três trabucos: um armado, um desmontado, um sem braço
  const trab = (X: number, Z: number, ry: number, modo: 0 | 1 | 2) => {
    const p: Geo[] = [viga(5, 0.34, 0.34, [0, 0.4, 1]), viga(5, 0.34, 0.34, [0, 0.4, -1]), ...[-2, 0, 2].map((d) => viga(0.34, 0.3, 2.6, [d, 0.36, 0]))];
    for (const s of [-1, 1]) p.push(viga(0.26, 3.4, 0.26, [-0.6, 2, s * 1], [0, 0, -0.34]), viga(0.26, 3.4, 0.26, [0.6, 2, s * 1], [0, 0, 0.34])); for (const s of [-1, 1]) for (const d of [-1.9, 1.9]) p.push(smooth(cyl(0.5, 0.5, 0.18, 14), "#6a4e34", [d, 0.5, s * 1.35], 1, "#98764e", DETAIL.wood, [Math.PI / 2, 0, 0]));
    p.push(smooth(cyl(0.14, 0.14, 2.5, 10), C.iron, [0, 3.5, 0], 1, C.ironT, DETAIL.metal, [Math.PI / 2, 0, 0]));
    if (modo < 2) { const t = modo ? -0.5 : 0.62; p.push(...mv([viga(7, 0.3, 0.3, [-1.6, 0, 0]), viga(1.3, 1.3, 1.5, [2, -0.7, 0], [0, 0, 0], "#5a4430", "#7e6246"), ...[0, 1, 2, 3].map((i) => matacao(1.7 + (i % 2) * 0.6, 0, -0.4 + Math.floor(i / 2) * 0.7, 0.3, 8920 + i)), tube([[-5, 0, 0], [-5.2, -0.6, 0.2], [-4.6, -1, 0]], [0.04, 0.05, 0.04], "#a89060", "#d0ba88", 5)], 0, 0, 0, 3.5, 0, t)); }
    add(S, p, X, Z, ry), sombra(S, X, Z, 3.6, 0.7); for (const d of [-1.8, 0, 1.8]) S.block(X + Math.cos(ry) * d, Z - Math.sin(ry) * d + AZ, 1.3);
  };
  trab(x - 9, z - 6, 0.2, 0), trab(x + 4, z - 8, -0.1, 1), trab(x + 11, z + 4.6, 0.7, 2);
  const p: Geo[] = [], r = rng(8931); for (let i = 0; i < 16; i++) p.push(matacao(x - 4 + (i % 5) * 0.95, i > 9 ? 0.85 : 0.35, z + 5 + Math.floor((i % 10) / 5) * 0.95, 0.42, 8940 + i, "#7e7a72", "#b4aea2")); for (let i = 0; i < 5; i++) p.push(viga(4 + r(), 0.28, 0.28, [x + 3, 0.16 + (i % 2) * 0.3, z + 2.4 + i * 0.34], [0, 0.06 * i, 0], "#7a5a3a", "#a88456", i));
  p.push(...mv([pau([0, 1.1, 0], 2.2, 0.05), viga(0.5, 0.3, 0.3, [0, 0.2, 0])], x - 12, z + 4, 0)); add(S, p), fogo(S, x - 8.4, z + 3, 0.8);
}
function estacas(S: Site) {
  const [x, z] = N.estacas, p: Geo[] = [], r = rng(8951);
  // três linhas de estaca inclinada pro norte, com vão onde o mastim aprendeu a passar
  for (let j = 0; j < 3; j++) for (let i = 0; i < 26; i++) { const X = x - 15 + i * 1.2 + (j % 2) * 0.6, Z = z - 8 + j * 6.4; if (no(X, Z, 1.2) || Math.sin(i * 0.9 + j * 2) > 0.62) continue; p.push(smooth(cyl(0.1, 0.15, 2.3, 7), "#8a7250", [X, 0.85, Z], 1, "#c4a878", DETAIL.bark, [-0.8, 0, (r() - 0.5) * 0.1]), smooth(new THREE.ConeGeometry(0.1, 0.42, 7), "#d0b484", [X, 1.72, Z - 0.94], 1, "#f4deb0", DETAIL.bark, [-0.8, 0, 0])); if (i % 2) sombra(S, X, Z, 1, 0.45); }
  p.push(pano(0.7, 0.9, 0.04, VELHO, [x + 3.4, 1.2, z - 2.6], [0.3, 0.2, 0.2], VELHOT), ...escudo(x - 8, z + 1.6, 0.6, VELHO), ...mv([placed(woodpileGeo(8952), [0, 0, 0], 1.3)], x + 11, z + 0.6, 0.5)); for (let i = 0; i < 12; i++) p.push(...osso(x + (r() - 0.5) * 22, z + (r() - 0.5) * 11, r() * 6)); for (let i = 0; i < 5; i++) p.push(toco(x - 12 + i * 5.6, z + 8.4 + (i % 2), 0.9, i + 2));
  add(S, p);
}
function invernada(S: Site) {
  const [x, z] = N.invernada, p: Geo[] = [];
  // buraco de mourão em volta do pasto inteiro, três mourões que sobraram, cocho de sal, a árvore de coçar
  for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283, X = x + Math.cos(a) * 15.4, Z = z + Math.sin(a) * 11.6; if (no(X, Z, 0.8)) continue; if (i % 13 === 4) p.push(pau([X, 0.7, Z], 1.5, 0.12, [0.1, 0, 0.14])); else p.push(chato(cyl(0.17, 0.17, 0.02, 10), "#1c1410", [X, 0.03, Z]), smooth(ball(0.24), "#7a5c40", [X + 0.3, 0, Z + 0.1], [1, 0.4, 1], "#a4845e")); }
  p.push(...telheiro(x - 6, z - 6, 3.6, 2.4, "palha", 8961, 2.1), viga(2.4, 0.4, 0.7, [x - 6, 0.4, z - 6], [0, 0, 0], "#5a4430", "#7e6246"), chato(box(2, 0.05, 0.46), "#f0ece4", [x - 6, 0.6, z - 6], [0, 0, 0], "#ffffff"), smooth(cyl(0.34, 0.42, 2.6, 12), "#8a6a4a", [x + 6, 1.3, z - 5], 1, "#c49c70", DETAIL.none), ...mv([deadTree(1)], x + 6, z - 5, 0.6));
  for (let i = 0; i < 6; i++) p.push(smooth(ball(0.3), "#4e3c2a", [x - 9 + i * 3.4, 0, z + 5 + Math.sin(i * 2.2) * 2.4], [1.1, 0.4, 1], "#6e563c")); add(S, p), sombra(S, x + 6, z - 5, 1.6);
}
function comando(S: Site) {
  const [x, z] = N.comando, p: Geo[] = [];
  pavilhao(S, x + 1, z - 13, 9, 6, VELHO, "#b8b2a4"), barraca(S, x - 11, z - 4, 0.6, VELHO, VELHOT), barraca(S, x + 13, z - 3, -0.6, VELHO, VELHOT);
  // a mesa do mapa, com bonequinhos de madeira; o estrado de onde o general fala; o cofre vazio
  p.push(...mesa(x + 1, z - 1, 3.4, 1.8), chato(box(3, 0.02, 1.5), "#b8a478", [x + 1, 0.87, z - 1], [0, 0.04, 0], "#c8b488"), chato(box(1.6, 0.015, 0.1), "#5a8aa8", [x + 0.6, 0.89, z - 1.1], [0, 0.5, 0]), ...[0, 1, 2, 3, 4, 5, 6].map((i) => smooth(cyl(0.02, 0.06, 0.18, 8), i % 2 ? "#a83a2e" : "#2f4a94", [x - 0.2 + (i % 4) * 0.6, 0.96, z - 1.4 + (i % 3) * 0.36], 1, i % 2 ? "#e0705c" : "#6a8ad0", DETAIL.none)));
  p.push(viga(3, 0.4, 2, [x - 6, 0.2, z + 5]), viga(0.7, 1.1, 0.5, [x - 6, 0.95, z + 5]), ...estandarte(x - 6, 4, z + 4.1, 1.8, 2.2, true), ...[-1, 1].map((s) => pau([x - 6 + s, 2, z + 4], 4, 0.07)), ...bau(x + 7, z + 1, -0.5, true), placed(crateGeo(8971), [x + 8.4, 0, z + 2.2], 1), placed(barrelGeo(8972), [x + 6.6, 0, z + 3], 1), ...escudo(x + 5.6, z - 3.4, 0.3, VELHO, true)); for (let i = 0; i < 7; i++) p.push(...lanca(x - 9.4 + i * 0.36, z - 0.6, 2.2, 0.12, (i - 3) * 0.05));
  add(S, p), fogo(S, x + 1, z + 5, 1.2);
}
function cerco(S: Site) {
  const [x, z] = N.cerco, p: Geo[] = [], r = rng(8981);
  // três trincheiras em degrau, viradas pro castelo; cesto de terra, panela no fogo apagado, escada que não chegou a ser usada
  for (let j = 0; j < 2; j++) { const Z = z - 7 + j * 13; for (let i = 0; i < 9; i++) { const X = x - 13 + i * 3.2; if (no(X, Z, 2)) continue; p.push(chato(box(3.3, 0.03, 1.5), "#2a2018", [X, 0.035, Z], [0, Math.sin(i + j) * 0.12, 0], "#3e3024"), smooth(new THREE.SphereGeometry(1, 12, 6, 0, 6.283, 0, 1.571), "#6a5238", [X, -0.05, Z - 1.6], [1.8, 0.75, 0.8], "#927450", DETAIL.none)); if (i % 2) p.push(smooth(cyl(0.44, 0.4, 0.95, 12), "#8a6c44", [X + 0.8, 0.48, Z - 1.9], 1, "#b8966a", DETAIL.bark), smooth(ball(0.42), "#6a5238", [X + 0.8, 0.94, Z - 1.9], [1, 0.4, 1], "#927450")); else p.push(viga(3, 0.12, 0.3, [X, 0.6, Z + 0.9], [0.1, 0, 0], "#6a5038", "#94724e", i)); sombra(S, X, Z - 1, 1.8, 0.5); } }
  p.push(...mv([...[-0.35, 0.35].map((d) => viga(0.12, 0.12, 7, [d, 0, 0])), ...Array.from({ length: 11 }, (_, i) => viga(0.7, 0.07, 0.09, [0, 0.02, -3.2 + i * 0.64]))], x + 10, z + 1, 0.9, 0.1), ...barris(x - 10, z + 0.6, 4, 8982), ...mv(caixas(8983), x + 3, z - 1.6, 0.5), pot("#3a3a44", [x - 2, 0.1, z + 1], 1.4)); for (let i = 0; i < 20; i++) p.push(pau([x + (r() - 0.5) * 24, 0.24, z + (r() - 0.5) * 14], 0.7, 0.014, [0.5 + r() * 0.4, r() * 6, 0], "#d8c8a0", "#fff0d0"));
  for (let i = 0; i < 9; i++) p.push(placed(boulder(8990 + i, 1, "#6e6862", "#9d958b", null), [x - 2 + Math.cos(i * 0.7) * 0.8, 0.05, z + 1 + Math.sin(i * 0.7) * 0.8], 0.22, i)); add(S, p), barraca(S, x - 6, z + 1.4, 0.3, "#8a7a5a", "#b8a47c");
}
export function* altamonteLugares(S: Site, spin: WorldBuild["spinners"]): Generator<void> {
  for (const f of [trigo, lacre, bivaque, justa, canil, adega, moinhos, falcoaria, estrebaria, leiloada, recado, forno, curral, alvos, arcas, espadas, capela, arena, juramento, nomes, penha, maquinas, estacas, invernada, comando, cerco]) f(S, spin), yield;
}

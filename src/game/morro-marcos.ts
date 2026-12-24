import * as THREE from "three";
import { DETAIL } from "./detail";
import { C, drum, house, pc, roof, wall } from "./kit";
import { SURF } from "./surface";
import { barrelGeo, crateGeo, hayGeo, rng, woodpileGeo } from "./props";
import { boulder, placed, tube } from "./flora";
import { type Site, ball, box, carroca, cyl, lathe, pot, ruinTower, sack, smooth } from "./village";
import { MARCOS_M as M, MZ, morroX, noCaminho } from "../sim/data/morro";
import { add, bandeira, barraca, caixas, caveira, cerca, coluna, fogo, muro, mv, osso, palicada, pau, pedra, placa, sombra, usaMapa, viga, vigia } from "./estrada-marcos";

// Construções e marcos do Morro dos Ogros (história em sim/data/morro.ts), um grupo por lugar. Posições em z local.
// Duas mãos trabalharam aqui: a dos canteiros (pequena, com telhado e janela) e a dos ogros (bloco do tamanho deles).
type V3 = [number, number, number];
type Geo = THREE.BufferGeometry;
type P2 = readonly [number, number];
const OC = "#8e8370", OCT = "#b3a78d", COURO = "#7a5a3e", COUROT = "#a5825c", BLUE = "#2f55a8", BLUET = "#4a74c8", IMP = "#5c3f63", IMPT = "#85648c";

// ------------------------------------------------------------------ peças que se repetem
// bloco cortado: a pedra clara do morro, de quina viva
const bloco = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], seed = 1): Geo => pc(box(w, h, d, 0.05), seed % 3 ? OC : "#857a66", p, { surf: SURF.pedra, top: seed % 4 ? OCT : "#a89c82", r, seed });
// pilha de blocos em fiadas, a de cima sempre incompleta
function pilha(S: Site, x: number, lz: number, nx: number, ny: number, nz: number, seed: number, ry = 0, w = 1.5, h = 0.8, d = 1.0) {
  const p: Geo[] = [], r = rng(seed);
  for (let y = 0; y < ny; y++) for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    if (y === ny - 1 && y > 0 && r() < 0.45) continue;
    p.push(bloco(w * 0.97, h, d * 0.97, [(i - (nx - 1) / 2) * w + (y % 2) * 0.12, h / 2 + y * h, (k - (nz - 1) / 2) * d], [0, (r() - 0.5) * 0.05, 0], Math.floor(r() * 99)));
  }
  add(S, p, x, lz, ry);
  sombra(S, x, lz, Math.max(nx * w, nz * d) * 0.72, 0.75);
}
// lascas do corte espalhadas
function lascas(S: Site, x: number, lz: number, r0: number, n: number, seed: number) {
  const p: Geo[] = [], r = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * r0, s = 0.1 + r() ** 2 * 0.28, X = x + Math.cos(a) * d, Z = lz + Math.sin(a) * d;
    if (noCaminho(X, Z + MZ, 0.1) && s > 0.2) continue;
    p.push(pc(box(s * 1.6, s * 0.7, s), i % 2 ? OC : "#8d8168", [X, s * 0.25, Z], { surf: SURF.pedra, top: OCT, r: [r() * 0.5, r() * 6, r() * 0.5], seed: i }));
  }
  add(S, p).userData.soft = true;
}
// cabra de içar: três paus, roldana, corda e um bloco pendurado
function guindaste(S: Site, x: number, lz: number, ry: number, H: number, k = 1, carga = true) {
  const p: Geo[] = [], L = H * 0.34;
  for (const [a, b] of [[-L, 0.5 * L], [L, 0.5 * L], [0, -L]] as const) p.push(tube([[a, 0, b], [a * 0.05, H, b * 0.05]], [0.15 * k, 0.1 * k], "#6a4e34", "#93714c", 8));
  p.push(smooth(cyl(0.13 * k, 0.13 * k, 0.9 * k, 8), "#6a4e34", [0, H, 0], 1, "#93714c", DETAIL.wood, [0, 0, Math.PI / 2]), smooth(new THREE.TorusGeometry(0.2 * k, 0.06 * k, 6, 14), C.iron, [0, H - 0.35 * k, 0], 1, C.ironT, DETAIL.metal));
  for (const y of [H * 0.32]) p.push(viga(L * 1.5, 0.13 * k, 0.13 * k, [0, y, L * 0.36]));
  // sarilho
  p.push(smooth(cyl(0.17 * k, 0.17 * k, L * 1.1, 10), "#7a5c3e", [0, H * 0.18, L * 0.44], 1, "#a88456", DETAIL.wood, [0, 0, Math.PI / 2]), tube([[0.1, H * 0.18, L * 0.44], [0.12 * k, H - 0.4 * k, 0]], [0.03 * k, 0.03 * k], "#a89060", "#d0ba88", 5));
  if (carga) {
    const y = H * 0.36;
    p.push(tube([[0, H - 0.5 * k, 0], [0, y + 0.9 * k, 0]], [0.035 * k, 0.035 * k], "#a89060", "#d0ba88", 5), bloco(1.3 * k, 0.8 * k, 0.9 * k, [0, y, 0], [0, 0.4, 0.05], 4));
    for (const s of [-1, 1]) p.push(tube([[0, y + 0.9 * k, 0], [s * 0.62 * k, y + 0.38 * k, 0], [s * 0.62 * k, y - 0.4 * k, 0]], [0.03 * k, 0.03 * k, 0.03 * k], "#a89060", "#d0ba88", 5));
  }
  add(S, p, x, lz, ry);
  sombra(S, x, lz, L * 1.2, 0.5);
}
// marreta de ogro: tora com um bloco na ponta
const marreta = (x: number, z: number, ry: number, k = 1): Geo[] => mv([smooth(cyl(0.11 * k, 0.14 * k, 2.6 * k, 8), "#6a4e34", [0, 0.24 * k, 0], 1, "#93714c", DETAIL.wood, [0, 0, Math.PI / 2]), bloco(0.7 * k, 0.66 * k, 0.95 * k, [1.35 * k, 0.36 * k, 0], [0.06, 0, 0], 5), ...[-0.18, 0.18].map((d) => pc(box(0.09 * k, 0.7 * k, 1 * k, 0.02), C.iron, [(1.35 + d) * k, 0.37 * k, 0], { surf: SURF.ferro, top: C.ironT }))], x, z, ry);
// trenó de arrastar laje, em cima de roletes, com as cordas largadas na frente
function treno(S: Site, x: number, lz: number, ry: number, carga: number) {
  const p: Geo[] = [];
  for (let i = 0; i < 6; i++) p.push(smooth(cyl(0.17, 0.17, 2.7, 9), "#6a4e34", [-2.3 + i * 0.95, 0.17, 0], 1, "#98764e", DETAIL.bark, [Math.PI / 2, 0, 0]));
  for (const s of [-1, 1]) p.push(viga(4.4, 0.26, 0.26, [0, 0.47, s * 0.85]), smooth(ball(0.2), "#6a4e34", [2.25, 0.55, s * 0.85], 1, "#98764e", DETAIL.wood));
  for (let i = 0; i < 5; i++) p.push(viga(0.3, 0.12, 2.1, [-1.7 + i * 0.85, 0.65, 0], [0, 0, 0], C.plank, C.plankT, i));
  for (let i = 0; i < carga; i++) p.push(bloco(3.1 - i * 0.2, 0.32, 1.8, [-0.1, 0.88 + i * 0.33, 0], [0, i * 0.05, 0], i + 7));
  for (const s of [-1, 1]) p.push(tube([[2.2, 0.55, s * 0.7], [3.2, 0.1, s * 0.9], [4.4, 0.05, s * 0.5], [5.3, 0.06, s * 1.1]], [0.05, 0.05, 0.05, 0.04], "#9a8250", "#cdb680", 6));
  add(S, p, x, lz, ry);
  sombra(S, x, lz, 2.9, 0.75);
}
// muro de pedra seca dos canteiros: abre onde passa caminho e perde pedaço com o tempo
function seco(S: Site, pts: P2[], seed: number, falta = 0.05, h = 0.7) {
  const p: Geo[] = [], r = rng(seed);
  for (let k = 0; k + 1 < pts.length; k++) {
    const [ax, az] = pts[k], [bx, bz] = pts[k + 1], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az))), ry = Math.atan2(-(bz - az), bx - ax);
    for (let i = 0; i <= n; i++) {
      const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n;
      if (noCaminho(x, z + MZ, 1.1)) continue;
      if (r() < falta) {
        for (let q = 0; q < 3; q++) p.push(bloco(0.4, 0.22, 0.3, [x + (r() - 0.5) * 0.9, 0.09, z + (r() - 0.5) * 1.2], [r() * 0.3, r() * 6, 0], q));
        continue;
      }
      p.push(pc(box(1.03, h, 0.46, 0.05), i % 2 ? "#7d7463" : "#877d6a", [x, h / 2 - 0.04, z], { r: [0, ry, 0], surf: SURF.alvenaria, top: "#a0947c", seed: seed + i }), bloco(0.98, 0.14, 0.58, [x, h + 0.02, z], [0, ry + (r() - 0.5) * 0.05, (r() - 0.5) * 0.04], i));
      S.block(x, z + MZ, 0.42), S.shade(x, z + MZ, 1, 0.5), S.bare(x, z + MZ, 0.6);
    }
  }
  if (p.length) add(S, p);
}
// tocha alta de ogro
function tocha(S: Site, x: number, lz: number, h = 2.4) {
  add(S, [pau([0, h / 2, 0], h, 0.11), smooth(lathe([[0.001, 0], [0.2, 0.05], [0.32, 0.34], [0.27, 0.34], [0.001, 0.2]], 10), C.iron, [0, h - 0.1, 0], 1, C.ironT, DETAIL.metal)], x, lz);
  S.flame([x, h + 0.18, lz + MZ], 0.9, 8);
  sombra(S, x, lz, 1, 0.5);
}
const risco = (n: number, x0: number, y0: number, z: number): Geo[] => Array.from({ length: n }, (_, i) => (i % 5 === 4 ? pc(box(0.5, 0.035, 0.03), "#4a4234", [x0 + Math.floor(i / 5) * 0.62 + 0.17, y0 - 0.02, z], { r: [0, 0, 0.5], tex: 0 }) : pc(box(0.035, 0.3, 0.03), "#4a4234", [x0 + Math.floor(i / 5) * 0.62 + (i % 5) * 0.11, y0, z], { tex: 0 })));

// ------------------------------------------------------------------ Pouso dos Canteiros
function pouso(S: Site) {
  seco(S, [[-20, 97], [-20, 111], [22, 111], [22, 97]], 11, 0.03);
  seco(S, [[22, 88], [22, 83], [-20, 83], [-20, 88]], 12, 0.03);
  // a casa dos canteiros, em pé desde o tempo dos avós
  const at = (x: number, lz: number, o: Parameters<typeof house>[0]) => {
    const h = house(o);
    add(S, h.geo, x, lz);
    for (let i = Math.ceil(x - o.w / 2); i <= x + o.w / 2; i++) for (let j = Math.ceil(lz - o.d / 2); j <= lz + o.d / 2; j++) S.block(i, j + MZ, 0.45);
    sombra(S, x, lz, Math.max(o.w, o.d) * 0.72, 0.7);
    for (const l of h.lamps) S.lamps.push([x + l[0], l[1], lz + MZ + l[2]]);
    if (h.smoke) S.smokes.push([x + h.smoke[0], h.smoke[1], lz + MZ + h.smoke[2]]);
  };
  at(11, 105, { w: 6.4, d: 4.2, h: 2.4, rise: 2, roof: "lasca", walls: "pedra", door: -0.8, shutter: "#4a6a5a", chimney: [2.1, -0.7], seed: 64, moss: 0.6, flowers: false });
  // a segunda está sendo refeita: parede até a cintura, andaime e pedra nova junto da velha
  const p: Geo[] = [];
  for (const [x, z, w, d, h] of [[-13.4, 99.2, 6, 0.6, 2.3], [-16.1, 101.2, 0.6, 3.6, 1.9], [-10.7, 101.2, 0.6, 3.6, 1.2], [-15, 103, 2.6, 0.6, 1.4], [-11.4, 103, 1.6, 0.6, 0.8]] as const) p.push(wall(w, h, d, SURF.alvenaria, "#8c806a", "#b9ab8d", [x, h / 2, z], 0.05)), sombra(S, x, z, 2, 0.6);
  for (let i = 0; i < 4; i++) p.push(bloco(0.8, 0.4, 0.62, [-15.8 + i * 1.5, 2.5, 99.2], [0, 0, 0], i + 5));
  for (const x of [-16, -13.4, -10.8]) p.push(pau([x, 1.5, 98], 3, 0.07), pau([x, 1.5, 98.7], 2.6, 0.06));
  for (let i = 0; i < 4; i++) p.push(viga(1.45, 0.07, 0.8, [-15.6 + i * 1.45, 1.72, 98.3], [0, 0, (i % 2) * 0.02], C.plank, C.plankT, i));
  // banco de canteiro: bloco a meio corte, esquadro, maço e lascas
  p.push(viga(2, 0.5, 1, [-10, 0.25, 87.4]), bloco(1.3, 0.62, 0.85, [-10, 0.82, 87.4], [0, 0.06, 0], 4), viga(0.5, 0.05, 0.05, [-9.7, 1.17, 87.4], [0, 0.5, 0]), viga(0.05, 0.05, 0.4, [-9.9, 1.17, 87.5], [0, 0.5, 0]));
  // o que já está cortado e numerado, esperando carroça
  for (let i = 0; i < 5; i++) p.push(bloco(1.1, 0.55, 0.75, [-17.4 + (i % 3) * 1.2, 0.27 + Math.floor(i / 3) * 0.56, 86], [0, (i % 2) * 0.05, 0], i + 20), pc(box(0.2, 0.16, 0.02), "#a83a2a", [-17.4 + (i % 3) * 1.2, 0.3 + Math.floor(i / 3) * 0.56, 86.39], { tex: 0 }));
  // cozinha: mesa comprida, tacho e pão
  p.push(viga(3.2, 0.1, 0.95, [12.2, 0.84, 97.2]), ...[-1.3, 1.3].map((d) => viga(0.12, 0.8, 0.8, [12.2 + d, 0.42, 97.2])), viga(3, 0.09, 0.34, [12.2, 0.42, 98.2]));
  for (let i = 0; i < 5; i++) p.push(i % 2 ? smooth(ball(0.17), "#b8823e", [11 + i * 0.55, 0.98, 97.1], [1.4, 0.7, 1], "#e0b066") : pot("#a8603e", [11 + i * 0.55, 0.88, 97.3], 0.7));
  // boticária
  for (const [a, b] of [[-1.3, -0.7], [1.3, -0.7], [-1.3, 0.7], [1.3, 0.7]] as const) p.push(pau([10 + a, 1.15, 86.4 + b], 2.3, 0.06));
  p.push(...mv(roof({ w: 2.7, d: 1.7, rise: 0.55, y: 2.2, kind: "palha", seed: 9, over: 0.3, gable: 0.2 }), 10, 86.4), viga(2.7, 0.9, 0.6, [10, 0.45, 87], [0, 0, 0], C.plank, C.plankT));
  for (let i = 0; i < 7; i++) p.push(smooth(ball(0.1), ["#c8404e", "#4a8ac8", "#5aa86a"][i % 3], [8.95 + i * 0.35, 1.02, 87], [1, 1.25, 1], "#ffffff", DETAIL.none));
  // ferreiro: as pontas de talhadeira gastam num dia
  p.push(smooth(cyl(0.32, 0.36, 0.6, 12), "#5e4632", [17, 0.3, 88], 1, "#8a6a48", DETAIL.bark), pc(box(0.8, 0.22, 0.28, 0.04), "#5a5c66", [17, 0.78, 88], { surf: SURF.ferro, top: "#8a8d98" }), drum(0.55, 0.62, 0.85, 14, SURF.alvenaria, "#8c806a", "#b9ab8d", [19, 0, 86.6]));
  for (let i = 0; i < 7; i++) p.push(smooth(cyl(0.035, 0.05, 0.9, 6), C.iron, [15.2 + i * 0.13, 0.42, 85.2], 1, C.ironT, DETAIL.metal, [-0.3, 0, (i - 3) * 0.05]));
  p.push(...mv(caixas(131), 17.6, 107.6, 0.3), ...mv([placed(woodpileGeo(14), [0, 0, 0], 1)], 5.6, 108.6, 0.1), ...mv([placed(hayGeo(5), [0, 0, 0], 1)], 19.6, 104.4, 0.5));
  for (const [dx, dz, ry] of [[1.7, 1.5, 0.7], [-1.8, 1.4, 2.2], [0.1, -2.1, 0.05]] as const) p.push(bloco(1.5, 0.42, 0.55, [7 + dx, 0.2, 95 + dz], [0, ry, 0], 3));
  add(S, p);
  S.flame([19, 0.95, 86.6 + MZ], 0.8, 5);
  fogo(S, 7, 95, 1, true);
  guindaste(S, -14.2, 89.4 - 2.6, 0.3, 3.6, 0.8);
  lascas(S, -11, 88, 3.4, 50, 51);
  barraca(S, -9.6, 107.4, 0.4, "#8a8f78", "#c0c4a8");
  barraca(S, -14, 107.8, -0.2, "#a89468", "#dcc898");
  vigia(S, 6.4, 85.6 + 0, 0.2, BLUE, BLUET);
  add(S, carroca(true), 18.4, 99.2, -0.2), sombra(S, 18.4, 99.2, 3);
  placa(S, 3.4, 90.4, [0, Math.PI, Math.PI / 2]);
}
// ------------------------------------------------------------------ 1 · Subida das Cabras
function cabras(S: Site) {
  const p: Geo[] = [];
  cerca(p, S, [[-62, 97], [-49, 97], [-49, 87]], 31, 0.4), cerca(p, S, [[-49, 87], [-62, 86], [-62, 91]], 33, 0.55);
  // cocho de sal: foi o sal que trouxe os bodes do alto, e é por ele que não vão embora
  p.push(viga(2.2, 0.5, 0.7, [-55, 0.3, 94.4], [0, 0.1, 0], "#6b5238", "#8d7050"), pc(box(1.9, 0.1, 0.46), "#e8e2d8", [-55, 0.52, 94.4], { r: [0, 0.1, 0], surf: SURF.reboco }));
  for (let i = 0; i < 9; i++) p.push(...osso(-57 + ((i * 37) % 13), 84 + ((i * 53) % 9), i * 1.3, 0.8));
  add(S, p);
  const h = house({ w: 3.8, d: 3, h: 1.9, rise: 1.5, roof: "palha", walls: "pedra", door: 0.4, shutter: null, seed: 71, moss: 1, dark: true, flowers: false });
  add(S, h.geo, -45, 99);
  for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) S.block(-45 + i, 99 + j + MZ, 0.45);
  sombra(S, -45, 99, 3, 0.7);
}
// ------------------------------------------------------------------ 2 · Toca dos Texugos
function texugos(S: Site) {
  const p: Geo[] = [], r = rng(222);
  for (const [x, z, k, a] of [[56, 98, 1.3, 0.3], [70, 99.4, 1.1, -0.4], [73, 90, 1.4, -0.7], [64, 84.6, 1.2, 0.1], [52.6, 87, 1, 0.8], [62.4, 100.6, 0.9, 0]] as const) {
    p.push(...mv([pc(new THREE.SphereGeometry(1.5, 18, 9), "#6e5338", [0, 0, 0], { surf: SURF.terra, top: "#94744e", s: [1.25, 0.62, 1.05] }), smooth(ball(0.62), "#120c0a", [0, 0.2, 1.22], [1.05, 0.85, 0.72]), ...[-1, 1].map((s) => placed(boulder(520 + Math.round(x) + s, 1, "#7a705f", "#a89c84", null), [s * 0.85, 0.12, 1.4], 0.3, s))], x, z, a));
    // terra jogada pra trás, em leque
    for (let i = 0; i < 9; i++) p.push(placed(boulder(560 + i, 1, "#6e5338", "#94744e", null), [x + Math.sin(a) * 2.6 + (r() - 0.5) * 2.4, 0.04, z + Math.cos(a) * 2.6 + (r() - 0.5) * 1.4], 0.12 + r() * 0.14, r() * 6));
    S.block(x, z + MZ, 1.35), sombra(S, x, z, 2.4 * k, 0.6);
  }
  // o que sumiu da despensa do Pouso: caixas roídas, queijo, pano de saco
  p.push(placed(crateGeo(141), [60.6, 0, 88.2], 0.95, 0.4), ...mv([placed(crateGeo(142), [0, 0, 0], 0.9)], 67.4, 87.8, 1.1, 0.12, 0, 0.5), ...mv([placed(barrelGeo(14), [0, 0, 0], 0.95)], 66.4, 95.4, 0.4, 0.4, Math.PI / 2, 0));
  p.push(sack("#c8b48a", [61.6, 0, 88.8], 0.8), smooth(cyl(0.3, 0.3, 0.18, 14), "#d8a83e", [62.2, 0.09, 87.8], 1, "#f0cc6a"), smooth(cyl(0.24, 0.24, 0.16, 14, ), "#d8a83e", [68.2, 0.08, 89], 1, "#f0cc6a"));
  add(S, p);
}
// ------------------------------------------------------------------ 3 · Pomar Velho
function pomar(S: Site) {
  seco(S, [[47, 32], [78, 32], [78, 57], [47, 57], [47, 32]], 31, 0.2);
  const p: Geo[] = [], r = rng(333), [x, z] = [57.4, 52.6];
  // escada de colher ainda encostada, cestos e a colheita que os filhotes largam mordida
  for (const s of [-0.24, 0.24]) p.push(pau([x + s, 1.2, z], 2.6, 0.045, [-0.35, 0, 0]));
  for (let i = 0; i < 6; i++) p.push(pau([x, 0.25 + i * 0.38, z + 0.33 - i * 0.137], 0.5, 0.028, [0, 0, Math.PI / 2]));
  for (const [a, b] of [[52, 50.6], [69, 51.4], [74, 36]] as const) {
    p.push(smooth(lathe([[0.001, 0], [0.34, 0], [0.45, 0.45], [0.39, 0.45], [0.001, 0.3]], 12), "#9a7444", [a, 0, b], 1, "#c49a62", DETAIL.cloth));
    for (let i = 0; i < 8; i++) p.push(smooth(ball(0.11), i % 3 ? "#b83a2a" : "#c8963a", [a + Math.cos(i) * 0.2, 0.42 + (i % 2) * 0.08, b + Math.sin(i * 1.7) * 0.2], 1, "#e8785a"));
  }
  for (let i = 0; i < 60; i++) {
    const a = 48.5 + r() * 28, b = 33.5 + r() * 22;
    p.push(smooth(ball(0.085), i % 3 ? "#a83a2a" : "#7a4a2a", [a, 0.06, b], [1, i % 3 ? 1 : 0.6, 1], "#d8684a"));
  }
  add(S, p).userData.soft = true;
  // boneco de pedra empilhada: é assim que filhote de ogro brinca
  const q: Geo[] = [];
  for (const [a, b] of [[71.6, 45.6], [72.8, 46.4], [55.4, 40.6]] as const) q.push(placed(boulder(600 + Math.round(a), 1, OC, OCT, null), [a, 0.22, b], 0.42, a), placed(boulder(611, 1, OC, OCT, null), [a, 0.72, b], 0.28, 1), placed(boulder(612, 1, OC, OCT, null), [a, 1.06, b], 0.18, 2)), sombra(S, a, b, 0.9);
  add(S, q);
}
// ------------------------------------------------------------------ 4 · Encosta Solta
function encosta(S: Site) {
  const p: Geo[] = [], r = rng(444);
  // sulco de cada pedra que desceu, com ela parada no fim
  for (const [x0, z0, x1, z1, k] of [[-88, 40, -69, 37, 1.1], [-86, 50, -67, 55, 1.3], [-87, 57, -76, 64, 0.9], [-85, 34, -80, 27, 1]] as const) {
    const L = Math.hypot(x1 - x0, z1 - z0);
    for (let u = 0; u < L; u += 0.7) S.bare(x0 + ((x1 - x0) * u) / L, z0 + ((z1 - z0) * u) / L + MZ, 0.75 * k), S.shade(x0 + ((x1 - x0) * u) / L, z0 + ((z1 - z0) * u) / L + MZ, 1.1 * k, 0.35);
    if (noCaminho(x1, z1 + MZ, 1.4)) continue;
    p.push(placed(boulder(640 + Math.round(L), 3, "#8a7f6a", "#b8ab90", null, 1), [x1, 0.75 * k, z1], k, x1));
    S.block(x1, z1 + MZ, k * 0.95), sombra(S, x1, z1, 1.9 * k, 0.8);
  }
  // o anteparo de troncos que os canteiros tentaram: durou uma noite
  for (let i = 0; i < 9; i++) p.push(smooth(cyl(0.18, 0.2, 1.6 + r() * 0.8, 7), "#6a4a2e", [-70.4 + (r() - 0.5) * 5, 0.2 + r() * 0.2, 47 + (r() - 0.5) * 9], 1, "#8a6440", DETAIL.bark, [Math.PI / 2 + (r() - 0.5) * 0.2, 0, r() * 3]));
  add(S, p);
  palicada(S, [[-68, 41], [-67.4, 43.6]], [], 1.6), palicada(S, [[-66.4, 50], [-66.6, 52.6]], [], 1.7);
}
// ------------------------------------------------------------------ 5 · Estrada Nova
function nova(S: Site) {
  // lajes prontas a cada tantos passos, como no regulamento do império
  for (const [x, z, n] of [[-17, 10.4, 3], [-33, -2, 4], [-50, 9.6, 3], [-68, -2.6, 4], [-82, 10.4, 3]] as const) {
    const p: Geo[] = [];
    for (let i = 0; i < n; i++) p.push(bloco(2.4, 0.26, 1.7, [0, 0.13 + i * 0.27, 0], [0, (i % 2 ? 1 : -1) * 0.05, 0], i + n));
    add(S, p, x, z, 0.1), sombra(S, x, z, 2, 0.7);
  }
  treno(S, -41, 10, 0.12, 2), treno(S, -76, -3.4, 3.05, 1);
  const p: Geo[] = [...marreta(-54.6, 9.2, 0.5), ...marreta(-29, 9.4, 2.4, 0.9)], r = rng(555);
  // montes de brita e a linha esticada em estacas, do lado certo da estrada
  for (const [x, z] of [[-60.6, 10.6], [-24.4, -1.2]] as const) {
    for (let k = 0; k < 34; k++) { const q = Math.sqrt(r()) * 1.7, t = r() * 6.28; p.push(placed(boulder(700 + (k % 7), 1, OC, OCT, null), [x + Math.cos(t) * q, (1 - q / 1.7) * 0.9 + 0.03, z + Math.sin(t) * q * 0.8], 0.14 + r() * 0.15, r() * 6)); }
    S.block(x, z + MZ, 1), sombra(S, x, z, 2);
  }
  add(S, p);
  const q: Geo[] = [];
  for (let x = -20; x > -96; x -= 6) q.push(pau([x, 0.3, 7.2], 0.6, 0.04), tube([[x, 0.52, 7.2], [x - 3, 0.47, 7.2], [x - 6, 0.52, 7.2]], [0.012, 0.012, 0.012], "#b8a878", "#e0d0a0", 4));
  add(S, q).userData.soft = true;
  // o fim: a última laje passa da beira. Dali em diante é só vento
  const f: Geo[] = [];
  for (let i = 0; i < 3; i++) f.push(bloco(1.5, 0.24, 1.45, [-108.7 - (i === 1 ? 1 : 0), 0.14, 2.6 + i * 1.45], [0, 0.02 * i, i === 1 ? 0.06 : 0], i));
  f.push(...marreta(-104.4, 8.4, 0.9));
  add(S, f), sombra(S, -107, 4, 2.4, 0.5);
}
// ------------------------------------------------------------------ 6 · Cozinha do Morro
const costelas = (x: number, y: number, z: number, k: number): Geo[] => {
  const p: Geo[] = [smooth(cyl(0.09 * k, 0.09 * k, 2.4 * k, 7), "#8a4a34", [0, 0, 0], 1, "#c07a58", DETAIL.none, [0, 0, Math.PI / 2])];
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) p.push(tube([[(-0.9 + i * 0.36) * k, 0, 0], [(-0.9 + i * 0.36) * k, -0.3 * k, s * 0.45 * k], [(-0.88 + i * 0.36) * k, -0.8 * k, s * 0.34 * k]], [0.07 * k, 0.09 * k, 0.05 * k], i % 2 ? "#8a4632" : "#9a5640", "#d09a78", 6, 0, DETAIL.none));
  return mv(p, x, z, 0, y);
};
function cozinha(S: Site) {
  const [x, z] = M.cozinha, p: Geo[] = [];
  // o caldeirão: foi o sino de uma capela, virado de boca pra cima
  for (let i = 0; i < 4; i++) p.push(placed(boulder(740 + i, 2, "#7a705f", "#a89c84", null), [x + Math.cos(i * 1.57 + 0.78) * 1.15, 0.25, z - 6 + Math.sin(i * 1.57 + 0.78) * 1.1], 0.62, i));
  p.push(smooth(lathe([[0.001, 0], [0.5, 0.03], [0.95, 0.35], [1.2, 0.95], [1.28, 1.5], [1.5, 1.72], [1.42, 1.78], [1.16, 1.55], [0.001, 1.5]], 22), "#5e5a3e", [x, 0.6, z - 6], 1, "#8c8458", DETAIL.metal), smooth(cyl(1.15, 1.15, 0.04, 20), "#7a5a2e", [x, 2.16, z - 6], 1, "#a8803e"));
  for (let i = 0; i < 6; i++) p.push(smooth(ball(0.15), i % 2 ? "#b86a3a" : "#c8b088", [x + Math.cos(i * 1.1) * 0.7, 2.2, z - 6 + Math.sin(i * 1.7) * 0.7], [1, 0.6, 1]));
  p.push(tube([[x + 0.3, 2.1, z - 6], [x + 1.9, 3.5, z - 5.7]], [0.1, 0.07], "#6a4e34", "#a07c52", 7)); // a colher é um tronco
  // espeto com a costela inteira
  for (const s of [-1, 1]) p.push(pau([x - 7.4 + s * 1.7, 0.95, z + 2.4], 1.9, 0.12), pau([x - 7.4 + s * 1.7, 1.95, z + 2.6], 0.6, 0.07, [0.7, 0, 0]), pau([x - 7.4 + s * 1.7, 1.95, z + 2.2], 0.6, 0.07, [-0.7, 0, 0]));
  p.push(pau([x - 7.4, 1.85, z + 2.4], 4.3, 0.06, [0, 0, Math.PI / 2]), ...costelas(x - 7.4, 1.8, z + 2.4, 1));
  // mesas de laje e bancos de bloco: tudo na altura de ogro
  for (const [a, b, ry] of [[6.6, 1.6, 0.2], [2, 6.6, -0.1]] as const) {
    const q: Geo[] = [bloco(0.9, 0.95, 1, [-1.3, 0.47, 0], [0, 0, 0], 2), bloco(0.9, 0.95, 1, [1.3, 0.47, 0], [0, 0, 0], 4), bloco(4.2, 0.28, 1.6, [0, 1.08, 0], [0, 0, 0], 7), bloco(1.1, 0.6, 0.9, [-1.1, 0.3, 1.6], [0, 0.3, 0], 8), bloco(1.1, 0.6, 0.9, [1, 0.3, 1.7], [0, -0.2, 0], 5)];
    q.push(...osso(-0.8, 0, 0.4, 1.4).map((g) => g.translate(0, 1.2, 0)), smooth(cyl(0.26, 0.2, 0.42, 10), "#7a5c3e", [0.7, 1.43, 0.1], 1, "#a88456", DETAIL.wood), smooth(cyl(0.34, 0.24, 0.12, 12), OC, [1.5, 1.28, -0.2], 1, OCT, DETAIL.none));
    add(S, q, x + a, z + b, ry), sombra(S, x + a, z + b, 2.8, 0.7);
  }
  // barris com o carimbo do Posto, maçã do pomar e o monte de ossos
  p.push(...[0, 1, 2].map((i) => placed(barrelGeo(20 + i), [x + 7.6 + i * 0.85, 0, z - 6.6 + (i % 2) * 0.5], 1.05, i)), ...mv(caixas(151), x - 6.6, z - 7.4, 0.3));
  const r = rng(666);
  for (let i = 0; i < 34; i++) p.push(...(i % 7 ? osso(x - 10.6 + (r() - 0.5) * 3, z - 3 + (r() - 0.5) * 3, r() * 6, 0.9 + r() * 0.8) : caveira(x - 10.6 + (r() - 0.5) * 2.6, z - 3 + (r() - 0.5) * 2.6, r() * 6, 1.2)));
  add(S, p);
  S.block(x, z - 6 + MZ, 1.6), sombra(S, x, z - 6, 3, 0.8), sombra(S, x - 7.4, z + 2.4, 2.4, 0.6);
  S.flame([x + 0.2, 0.3, z - 4.9 + MZ], 1.5, 12), S.flame([x - 7.4, 0.35, z + 2.4 + MZ], 1.2, 9);
  S.smokes.push([x, 2.6, z - 6 + MZ]);
}
// ------------------------------------------------------------------ 7 · Posto das Fundas
function fundas(S: Site) {
  const [x, z] = M.fundas, p: Geo[] = [];
  // forquilhas de árvore com couro esticado: a pedra vai até a volta do leste
  for (const [a, b, ry] of [[-4.6, -4.6, -0.75], [-5.4, 4.4, -0.6]] as const) {
    p.push(...mv([tube([[0, 0, 0], [0, 1.3, 0], [-0.95, 2.7, 0]], [0.24, 0.2, 0.13], "#6a4e34", "#98764e", 8), tube([[0, 1.2, 0], [0.95, 2.7, 0]], [0.18, 0.13], "#6a4e34", "#98764e", 8), tube([[-0.9, 2.55, 0], [-0.3, 1.8, 1.1], [0.3, 1.8, 1.1], [0.9, 2.55, 0]], [0.04, 0.09, 0.09, 0.04], COURO, COUROT, 6), placed(boulder(761, 2, OC, OCT, null), [0, 1.75, 1.1], 0.34, 1)], x + a, z + b, ry));
    sombra(S, x + a, z + b, 1.4);
  }
  // munição em pirâmide, contada
  for (const [a, b] of [[1.6, -5.4], [2.4, 4.8]] as const) {
    let k = 0;
    for (let y = 0; y < 3; y++) for (let i = 0; i < 3 - y; i++) for (let j = 0; j < 3 - y; j++) p.push(placed(boulder(770 + (k++ % 5), 2, "#8a7f6a", "#b8ab90", null, 1), [x + a + (i - (2 - y) / 2) * 0.78, 0.36 + y * 0.6, z + b + (j - (2 - y) / 2) * 0.78], 0.42, k));
    S.block(x + a, z + b + MZ, 1.2), sombra(S, x + a, z + b, 1.9, 0.75);
  }
  // cama de couro e um osso roído: quem vigia, dorme aqui
  p.push(pc(new THREE.SphereGeometry(1.2, 14, 6), COURO, [x + 6.4, 0, z - 0.6], { surf: SURF.pano, top: COUROT, s: [1.3, 0.16, 0.95] }), ...osso(x + 5, z + 1.2, 0.6, 1.4), ...caveira(x + 7.4, z + 1.4, 2.6, 1));
  add(S, p);
  tocha(S, x - 1.6, z - 0.4, 2);
}
// ------------------------------------------------------------------ 8 e 12 · as duas pedreiras
// pedra marcada pra rachar: furos em linha, cunha de madeira molhada em cada um
function cunhas(S: Site, x: number, lz: number, ry: number) {
  const p: Geo[] = [bloco(1.75, 1.3, 1.7, [-0.93, 0.65, 0], [0, 0, 0], 3), bloco(1.75, 1.3, 1.7, [0.93, 0.65, 0.05], [0, 0.02, 0], 4)];
  for (let i = 0; i < 5; i++) p.push(pc(box(0.13, 0.42, 0.2), "#8a6440", [0, 1.42, -0.62 + i * 0.32], { surf: SURF.madeira, top: "#c49a68", r: [0, 0, (i % 2 ? 1 : -1) * 0.06] }));
  add(S, p, x, lz, ry), sombra(S, x, lz, 2.4, 0.75);
}
function baixo(S: Site) {
  pilha(S, -64, -36, 3, 3, 2, 81, 0.05), pilha(S, -42, -34.6, 4, 2, 2, 82, -0.1), pilha(S, -39, -48.6, 2, 3, 2, 83, 0.3), pilha(S, -67.4, -52.6, 3, 2, 2, 84, 0.5);
  guindaste(S, -46.6, -51, 0.2, 5.4, 1.3), guindaste(S, -70, -41.6, -0.5, 4.4, 1.1, false);
  cunhas(S, -60, -54.4, 0.15), cunhas(S, -41, -42, -0.4), treno(S, -47.6, -39.4, -0.35, 1);
  lascas(S, -52, -44, 15, 170, 85);
  const p = [...marreta(-57.8, -51.8, 0.9), ...marreta(-43.6, -45.4, 2.6)], r = rng(888);
  // refugo: o bloco que trincou fica de lado, e ninguém passa por cima
  for (let i = 0; i < 26; i++) p.push(bloco(0.5 + r() * 0.8, 0.4 + r() * 0.3, 0.5 + r() * 0.4, [-34.6 + (r() - 0.5) * 4.4, 0.2 + r() * 0.7, -54 + (r() - 0.5) * 3.4], [r() * 0.8, r() * 6, r() * 0.8], i));
  add(S, p), sombra(S, -34.6, -54, 3, 0.7), S.block(-34.6, -54 + MZ, 1.6);
}
function cima(S: Site) {
  pilha(S, -28, -78, 4, 3, 2, 121, 0.1, 1.7, 0.9, 1.1), pilha(S, 6, -78.4, 3, 4, 2, 122, -0.08, 1.7, 0.9, 1.1), pilha(S, 9.6, -90, 2, 3, 2, 123, 0.3, 1.7, 0.9, 1.1), pilha(S, -31.6, -93.6, 3, 2, 2, 124, 0.4, 1.7, 0.9, 1.1);
  guindaste(S, -24.6, -93, 0.4, 6.2, 1.5), guindaste(S, 2.6, -95.4, -0.4, 6.2, 1.5);
  cunhas(S, -34, -84.4, 0.3), cunhas(S, 13, -82.4, -0.3), treno(S, -22, -84.6, 0.15, 2);
  lascas(S, -12, -88, 19, 210, 125);
  // o arco: faltou a pedra do meio, e quem sabia desenhar o arco foi embora com o império
  const p: Geo[] = [...marreta(-1.4, -86.8, 1.2, 1.1), ...marreta(-27.6, -88.4, 2.8, 1.1)], z = -99.4, cx = morroX(z), R = 3.5, H = 3;
  for (const s of [-1, 1]) {
    for (let y = 0; y < 4; y++) p.push(bloco(1.7, 0.78, 1.7, [cx + s * (R + 0.55), 0.39 + y * 0.78, z], [0, (y % 2) * 0.04, 0], y + 2));
    for (let k = 0; k < 6; k++) {
      const a = 0.13 + k * 0.235;
      p.push(bloco(1.05, 0.84, 1.45, [cx + s * Math.cos(a) * (R + 0.4), H + Math.sin(a) * (R + 0.4), z], [0, 0, s * a], k + 3));
    }
    for (const b of [-1, 1]) p.push(pau([cx + s * 1.7, (H + 2.6) / 2, z + b * 0.6], H + 2.6, 0.1)); // cimbre de madeira que ainda segura tudo
    sombra(S, cx + s * (R + 0.55), z, 1.8, 0.8);
  }
  p.push(viga(3.9, 0.2, 1.5, [cx, H + 2.4, z], [0, 0, 0], C.plank, C.plankT), bloco(1, 1, 1.4, [cx + 6.6, 0.5, z + 2.2], [0, 0.5, 0], 11)); // e a pedra do meio, no chão, cortada torta
  add(S, p), sombra(S, cx + 6.6, z + 2.2, 1.4);
}
// ------------------------------------------------------------------ 9 · Casario dos Ogros
// casa de ogro: lajes em pé, uma laje em cima, couro por cima da laje
function anta(S: Site, x: number, lz: number, ry: number, k: number, seed: number) {
  const p: Geo[] = [], r = rng(seed), L = (w: number, h: number, d: number, a: number, b: number, t: number, q: number) => p.push(pc(box(w * k, h * k, d * k, 0.14), q % 2 ? "#7f7562" : OC, [a * k, (h / 2) * k, b * k], { surf: SURF.pedra, top: "#a69a81", r: [(r() - 0.5) * 0.08, t, (r() - 0.5) * 0.09], seed: seed + q }));
  L(0.6, 2.4, 2.6, -1.9, 0, 0.05, 1), L(0.6, 2.4, 2.6, 1.9, 0.05, -0.06, 2), L(3.6, 2.4, 0.6, 0, -1.4, 0, 3), L(0.95, 2.2, 0.55, -1.35, 1.35, 0.2, 4), L(0.95, 2.25, 0.55, 1.35, 1.35, -0.2, 5);
  p.push(pc(box(5.1 * k, 0.6 * k, 4 * k, 0.16), OC, [0, 2.65 * k, 0], { surf: SURF.pedra, top: "#aa9e84", r: [0.05, 0.03, 0.02], seed }), pc(box(1.75 * k, 2.1 * k, 0.1), "#16100e", [0, 1.05 * k, 1.05 * k], { tex: 0 }));
  // couros costurados no telhado, caindo pelas bordas, com pedra em cima
  for (const [a, b, t, c, u] of [[-1.1, 0.2, 0.2, COURO, COUROT], [1, -0.2, -0.3, "#8a6a4a", "#b8946a"], [0.1, 0.5, 0.05, "#6a4c36", "#94704e"]] as const) p.push(pc(new THREE.SphereGeometry(1.5 * k, 14, 7), c, [a * k, 2.9 * k, b * k], { surf: SURF.pano, top: u, s: [1.15, 0.13, 1.3], r: [0.05, t, 0], seed: seed + Math.round(a * 9) }));
  for (let i = 0; i < 4; i++) p.push(placed(boulder(800 + i + seed, 1, OC, OCT, null), [(-1.8 + i * 1.2) * k, 3.12 * k, (1.2 - (i % 2) * 2) * k], 0.24 * k, i));
  p.push(pc(box(0.75 * k, 1.9 * k, 0.06), COURO, [-0.52 * k, 1.1 * k, 1.5 * k], { surf: SURF.pano, top: COUROT, r: [0.06, 0.25, 0] }));
  p.push(...caveira(0, 0, 0, 1.3 * k).map((g) => g.translate(0, 2.55 * k, 2.05 * k)));
  add(S, p, x, lz, ry), sombra(S, x, lz, 3.6 * k, 0.8);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) S.block(x + i * 1.5 * k, lz + j * 1.1 * k + MZ, 0.8);
}
function casario(S: Site) {
  anta(S, 38, -46, 0.35, 1, 91), anta(S, 35.6, -57.4, 0.6, 0.95, 92), anta(S, 46.6, -64, 0.05, 1.1, 93), anta(S, 62.6, -44.6, -0.35, 0.95, 94), anta(S, 59.4, -66.4, -0.2, 0.9, 95);
  fogo(S, 45.4, -53, 1.5);
  const p: Geo[] = [], r = rng(999);
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; p.push(bloco(1.3, 0.55, 0.8, [45.4 + Math.cos(a) * 3.6, 0.27, -53 + Math.sin(a) * 3.1], [0, -a + 1.57, 0], i)); }
  // varal de couro entre dois paus
  for (const s of [-1, 1]) p.push(pau([54 + s * 2.8, 1.35, -40.6 - s * 0.2], 2.7, 0.11));
  p.push(viga(5.8, 0.07, 0.07, [54, 2.6, -40.6], [0, 0.07, 0]));
  for (let i = 0; i < 3; i++) p.push(pc(box(1.35, 1.5 + (i % 2) * 0.3, 0.05, 0.02), [COURO, "#8f7352", "#5f4a3a"][i], [52.2 + i * 1.75, 1.75, -40.55], { surf: SURF.pano, top: COUROT, r: [0.05, 0.07, (i - 1) * 0.04] }));
  // brinquedo dos filhotes: boi de pedra, roda de pedra e um castelo de blocos pequenos
  p.push(bloco(0.95, 0.45, 0.42, [51, 0.55, -58], [0, 0.4, 0], 2), bloco(0.32, 0.34, 0.34, [51.62, 0.76, -58.26], [0, 0.4, 0], 4), ...[-0.32, 0.32].flatMap((a) => [-0.13, 0.13].map((b) => pau([51 + a * 0.92 + b * 0.39, 0.17, -58 - a * 0.39 + b * 0.92], 0.36, 0.06))), smooth(cyl(0.55, 0.55, 0.2, 16), OC, [48.8, 0.5, -59.4], 1, OCT, DETAIL.none, [Math.PI / 2 - 0.25, 0, 0.2]));
  for (let y = 0; y < 4; y++) for (let i = 0; i < 4 - y; i++) p.push(bloco(0.36, 0.28, 0.32, [41.2 + i * 0.4 + y * 0.2, 0.14 + y * 0.29, -50.6], [0, (r() - 0.5) * 0.2, 0], i + y * 5));
  for (let i = 0; i < 16; i++) p.push(...osso(47 + (r() - 0.5) * 20, -53 + (r() - 0.5) * 16, r() * 6, 1.1));
  add(S, p), sombra(S, 51, -58, 1), sombra(S, 41.8, -50.6, 1);
}
// ------------------------------------------------------------------ 10 · Monte dos Blocos
function monte(S: Site) {
  // onde a pedra que não serviu foi jogada, trezentos anos. Um dia as de baixo se mexeram
  const p: Geo[] = [], r = rng(1010);
  for (const [x, z, R, n, h] of [[-108, -80, 5, 46, 2.6], [-96, -83, 3.6, 28, 1.9], [-113, -66, 4, 32, 2.2], [-101, -58, 2.6, 16, 1.2]] as const) {
    for (let i = 0; i < n; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * R, y = (1 - d / R) * h, k = 0.9 + r() * 0.7;
      p.push(bloco(1.2 * k, 0.75 * k, 0.85 * k, [x + Math.cos(a) * d, y + 0.25, z + Math.sin(a) * d * 0.8], [(r() - 0.5) * 0.9, r() * 6, (r() - 0.5) * 0.9], i));
    }
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) S.block(x + i * R * 0.55, z + j * R * 0.45 + MZ, R * 0.38);
    sombra(S, x, z, R * 1.4, 0.75);
  }
  add(S, p);
  lascas(S, -102, -71, 9, 60, 101);
}
// ------------------------------------------------------------------ 11 · Terreiro dos Tambores
function tambor(S: Site, x: number, lz: number, k: number, ry: number) {
  const p: Geo[] = [], q: Geo[] = [smooth(cyl(1.25, 1.05, 2, 20), "#7a4e30", [0, 0, 0], 1, "#a87448", DETAIL.wood), smooth(cyl(1.3, 1.3, 0.16, 20), "#7c6a4c", [0, 1.02, 0], 1, "#978362", DETAIL.none), ...[0, 1, 2, 3, 4, 5].map((k) => smooth(cyl(0.13, 0.13, 0.03, 10), "#4e2620", [Math.cos(k * 1.047) * 0.62, 1.115, Math.sin(k * 1.047) * 0.62], 1, "#6a3428", DETAIL.none)), smooth(cyl(0.3, 0.3, 0.03, 14), "#5a4a36", [0, 1.112, 0], 1, "#6e5c44", DETAIL.none)];
  for (const y of [0.84, -0.82]) q.push(smooth(new THREE.TorusGeometry(y > 0 ? 1.3 : 1.1, 0.07, 6, 22), "#4e3422", [0, y, 0], 1, "#7a5838", DETAIL.wood, [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * 6.283, b = a + 0.157, [s, t] = i % 2 ? [a, b] : [b, a];
    q.push(tube([[Math.cos(s) * 1.33, 0.86, Math.sin(s) * 1.33], [Math.cos(t) * 1.13, -0.8, Math.sin(t) * 1.13]], [0.028, 0.028], "#b8a070", "#e0cc98", 4));
  }
  p.push(...mv(q, 0, 0, 0, 1.75, 0.62)); // deitado pra frente, na altura do braço
  for (const s of [-1, 1]) p.push(bloco(0.6, 1.1, 1.8, [s * 1.25, 0.55, -0.2], [0, 0, 0], s + 4));
  p.push(bloco(1.9, 0.7, 0.7, [0, 0.35, 0.9], [0, 0, 0], 3), ...mv([smooth(cyl(0.06, 0.08, 1.7, 7), "#6a4e34", [0, 0, 0], 1, "#98764e", DETAIL.wood, [0, 0, 1.3]), smooth(ball(0.26), "#c8b48a", [0.8, 0.22, 0], 1, "#ecdcb8", DETAIL.cloth)], 1.9, 1.3, 0.5, 0.3));
  add(S, p.map((g) => g.scale(k, k, k)), x, lz, ry), sombra(S, x, lz, 2.4 * k, 0.8);
  S.block(x, lz + MZ, 1.5 * k);
}
function tambores(S: Site) {
  const [x, z] = M.tambores;
  tambor(S, x - 6.6, z - 8.6, 0.95, 0.35), tambor(S, x + 0.4, z - 10.4, 1.25, 0), tambor(S, x + 7.2, z - 8, 0.95, -0.35);
  const p: Geo[] = [];
  for (let i = 0; i < 9; i++) {
    const a = -0.25 + (i / 8) * (Math.PI + 0.5), X = x + Math.cos(a) * 13, Z = z + Math.sin(a) * 10.4;
    if (noCaminho(X, Z + MZ, 1.4)) continue;
    p.push(pc(box(1.1, 2.3 + (i % 3) * 0.4, 0.7, 0.16), i % 2 ? "#7f7562" : OC, [X, 1.05, Z], { surf: SURF.pedra, top: "#aa9e84", r: [(i % 3 - 1) * 0.06, -a + 1.57, (i % 2 - 0.5) * 0.1], seed: i }));
    sombra(S, X, Z, 1.4, 0.75);
  }
  add(S, p);
  // o chão gasto em roda, de tanto pisar no compasso
  for (let i = 0; i < 40; i++) S.bare(x + Math.cos(i * 0.157) * 6.4, z + Math.sin(i * 0.157) * 5 + MZ, 1), S.shade(x + Math.cos(i * 0.157) * 6.4, z + Math.sin(i * 0.157) * 5 + MZ, 1.3, 0.22);
  tocha(S, x - 11, z - 6.6), tocha(S, x + 11.6, z - 5.4);
}
// ------------------------------------------------------------------ Alto do Capataz
function trono(S: Site) {
  const [x, z] = M.trono, p: Geo[] = [], y = -4.4;
  // cadeira feita com os melhores blocos de cada ano
  p.push(bloco(5.4, 0.4, 3, [0, 0.2, y + 0.2], [0, 0, 0], 2), bloco(2.6, 0.95, 1.7, [0, 0.85, y], [0, 0, 0], 4), bloco(2.9, 2.9, 0.75, [0, 1.8, y - 1.15], [-0.05, 0, 0], 5), bloco(0.75, 1.1, 1.8, [-1.6, 1, y], [0, 0, 0], 7), bloco(0.75, 1.1, 1.8, [1.6, 1, y], [0, 0, 0], 8), bloco(3.5, 0.5, 1, [0, 3.45, y - 1.2], [-0.05, 0, 0.02], 1));
  p.push(pc(new THREE.SphereGeometry(1.2, 14, 6), COURO, [0, 1.36, y + 0.1], { surf: SURF.pano, top: COUROT, s: [1.05, 0.12, 0.85] }));
  // duas lajes com a conta dos dias, de cinco em cinco: ninguém nunca veio conferir
  for (const s of [-1, 1]) p.push(...mv([bloco(2.7, 2.3, 0.4, [0, 1.15, 0], [-0.06, 0, 0], 6 + s), ...[1.8, 1.35, 0.9, 0.45].flatMap((h) => risco(18 - (h < 0.5 && s > 0 ? 7 : 0), -1.12, h, 0.24 + (1.15 - h) * 0.06))], s * 5, y + 0.6, s * -0.3));
  add(S, p, x, z), sombra(S, x, z + y, 4, 0.75), sombra(S, x - 5, z + y + 0.6, 1.8, 0.7), sombra(S, x + 5, z + y + 0.6, 1.8, 0.7);
  // a bandeira do império, que ele remenda com couro
  for (const s of [-1, 1]) add(S, [...bandeira(4.6, IMP, IMPT), pc(box(0.4, 0.34, 0.03), COURO, [0.62, 4.2, 0.05], { surf: SURF.pano, top: COUROT })], x + s * 7.6, z - 2.4).userData.soft = true;
  tocha(S, x - 8.4, z + 1.6), tocha(S, x + 8.4, z + 1.6);
}
// ------------------------------------------------------------------ Casa do Intendente, Grilhões, Fortim
function intendente(S: Site) {
  const [x, z] = M.intendente, p: Geo[] = [], r = rng(1313);
  for (const [a, b, w, d, h] of [[0, -2.6, 6.4, 0.6, 2.7], [-3.1, -0.4, 0.6, 4.4, 1.9], [3.1, -1.2, 0.6, 2.8, 1.3], [-2, 1.9, 2.2, 0.6, 1.1]] as const) p.push(wall(w, h, d, SURF.cantaria, "#7f7562", "#a69a81", [a, h / 2, b], 0.06));
  for (let i = 0; i < 6; i++) p.push(bloco(0.85, 0.45, 0.6, [-2.7 + i * 1.07, 2.85 - Math.abs(i - 1) * 0.1, -2.6], [0, 0, (r() - 0.5) * 0.12], i));
  for (let i = 0; i < 12; i++) { const a = 2.4 + (r() - 0.5) * 3, b = 1.8 + (r() - 0.5) * 2.4, g = bloco(0.6, 0.36, 0.45, [a, 0.14, b], [r() * 0.5, r() * 6, r() * 0.4], i); if (a > 3) p.push(g); } // a quadrilha tirou o entulho da frente do cofre
  // escrivaninha, livro de contas e o cofre sem fundo; na parede, a tábua com a cota do dia
  p.push(viga(1.9, 0.1, 0.9, [-0.4, 0.82, -0.9]), ...[-0.8, 0.8].map((d) => viga(0.12, 0.78, 0.75, [-0.4 + d, 0.4, -0.9])), pc(box(0.62, 0.09, 0.44), "#6a2f28", [-0.6, 0.92, -0.9], { r: [0, 0.2, 0], surf: SURF.pano, top: "#e8dcc0" }), viga(0.55, 0.5, 0.5, [-0.3, 0.26, 0.1], [0, 0.4, 0]), pc(box(0.8, 0.6, 0.6, 0.03), C.iron, [1.7, 0.3, -1.6], { surf: SURF.ferro, top: C.ironT, r: [0, -0.3, 0] }));
  p.push(viga(2.2, 1.1, 0.08, [0.4, 1.7, -2.25], [0, 0, 0.03], "#8a6440", "#b89468"), ...risco(20, -0.45, 1.86, -2.18), ...risco(20, -0.45, 1.44, -2.18));
  // o cofre grande, no canto: a porta arrancada, o fundo tirado e a escada larga demais pra gente
  const f = (g: Geo, c: string, q: V3, t: string, r: V3 = [0, 0, 0]) => pc(g, c, q, { surf: SURF.ferro, top: t, r });
  p.push(chatoM(box(2.0, 0.06, 1.5, 0.01), "#0b0a0c", [1.5, 0.04, 1.0]), ...["#b3a78d", "#80765f", "#4c453a", "#28241f"].map((q, i) => chatoM(box(1.86, 0.03, 0.26, 0.006), q, [1.5, 0.065, 1.58 - i * 0.35])));
  for (const s of [-1, 1]) p.push(f(box(0.12, 0.34, 1.7, 0.02), "#4b4c56", [1.5 + s * 1.08, 0.17, 1.0], "#7d808e")); p.push(f(box(2.28, 0.34, 0.12, 0.02), "#4b4c56", [1.5, 0.17, 0.18], "#7d808e"));
  p.push(f(box(2.0, 1.5, 0.12, 0.03), "#565864", [1.5, 0.82, -0.02], "#8a8d9c", [-0.2, 0, 0]), smooth(new THREE.TorusGeometry(0.26, 0.04, 7, 20), "#8a6a34", [1.5, 0.95, 0.1], 1, "#d2ac5c", DETAIL.metal, [-0.2, 0, 0]), ...[0, 1, 2].map((i) => f(box(0.05, 0.62, 0.05, 0.01), "#8a6a34", [1.5, 0.95, 0.12], "#d2ac5c", [-0.2, 0, i * 1.05])), ...[-0.8, 0.8].flatMap((a) => [0.25, 1.35].map((b) => f(box(0.14, 0.14, 0.05, 0.02), "#8a6a34", [1.5 + a, b, 0.06 - (b - 0.8) * 0.2], "#d2ac5c"))));
  // o banco de quem espera, com o saco do resgate do lado
  p.push(viga(1.3, 0.09, 0.42, [-3.4, 0.42, 3.3], [0, 0.3, 0]), ...[-0.5, 0.5].map((d) => viga(0.1, 0.4, 0.36, [-3.4 + d, 0.2, 3.3 - d * 0.3], [0, 0.3, 0])), pc(box(0.42, 0.4, 0.34, 0.14), "#a8895c", [-3.7, 0.66, 3.38], { surf: SURF.pano, top: "#d8bc88" }));
  add(S, p, x, z), sombra(S, x, z - 0.6, 4.4, 0.7);
}
function grilhoes(S: Site) {
  const [x, z] = M.grilhoes, p: Geo[] = [], r = rng(1414), F = "#5a4a42", FT = "#8a6e5c";
  // trinta e nove pares abertos a marreta, num monte só
  for (let i = 0; i < 39; i++) {
    const q = Math.sqrt(r()) * 1.7, a = r() * 6.28, h = (1 - q / 1.7) * 0.75 + 0.08, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q * 0.85, ry = r() * 6;
    for (const s of [-1, 1]) p.push(...mv([smooth(new THREE.TorusGeometry(0.27, 0.065, 6, 14, 5.2), F, [s * 0.36, 0, 0], 1, FT, DETAIL.metal, [Math.PI / 2 + (r() - 0.5), 0, r() * 6])], X, Z, ry, h));
    for (let k = 0; k < 3; k++) p.push(...mv([smooth(new THREE.TorusGeometry(0.085, 0.026, 5, 8), F, [-0.12 + k * 0.12, 0, 0], 1, FT, DETAIL.metal, [k % 2 ? 1.57 : 0.3, 0, 0])], X, Z, ry, h));
  }
  // o mourão com quarenta argolas de prender, e a corrente cortada de cada uma
  p.push(bloco(0.8, 2.5, 0.8, [x, 1.25, z - 2.8], [0, 0.1, 0], 2), ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap((j) => [0, 1, 2, 3, 4].map((k) => [0.5 + j * 0.26, -0.28 + k * 0.14] as const).map(([y, d]) => smooth(new THREE.TorusGeometry(0.052, 0.018, 5, 8), F, [x + d, y, z - 2.36], 1, FT, DETAIL.metal))));
  add(S, p, 0, 0), S.block(x, z + MZ, 1.4), sombra(S, x, z, 2.8, 0.75), sombra(S, x, z - 2.8, 1.4, 0.7);
}
const chatoM = (g: Geo, c: string, p: V3, r: V3 = [0, 0, 0]) => pc(g, c, p, { tex: 0, top: c, vary: 0, r });
function fortim(S: Site) {
  const x0 = 105, x1 = 121, z0 = 51, z1 = 66;
  muro(S, [x0 + 2.8, z0], [x1, z0], 3.8, 1501), muro(S, [x0 + 2.8, z1], [x1, z1], 2.8, 1502), muro(S, [x0, z0 + 2.8], [x0, 55.4], 3.4, 1503), muro(S, [x0, 60.6], [x0, z1 - 2.8], 3.2, 1504), muro(S, [x1, z0], [x1, z1], 3.4, 1505);
  ruinTower(S, x0, z0 + MZ, 2.5, 6.6, 0.6, 76), ruinTower(S, x0, z1 + MZ, 2.5, 5.0, 2.5, 77);
  // o portão entupido de bloco: foi por fora que fecharam
  const p: Geo[] = [], r = rng(1515);
  for (let i = 0; i < 30; i++) p.push(bloco(1.4 + r() * 0.5, 0.85, 1 + r() * 0.3, [x0 + (r() - 0.5) * 3.2, 0.3 + r() * 2, 58 + (r() - 0.5) * 4.6], [(r() - 0.5) * 0.7, r() * 6, (r() - 0.5) * 0.7], i));
  for (let b = 55; b <= 61; b++) S.block(x0, b + MZ, 0.9), S.block(x0 + 1, b + MZ, 0.9);
  // lá dentro: o alojamento sem telhado e o mastro sem bandeira
  p.push(wall(6, 2.2, 0.6, SURF.cantaria, "#80776c", "#a89d8e", [114, 1.1, 54.6], 0.06), wall(0.6, 1.8, 4, SURF.cantaria, "#80776c", "#a89d8e", [111, 0.9, 56.4], 0.06), pau([110.4, 2.6, 61], 5.2, 0.12), viga(4.4, 0.24, 0.24, [115, 0.5, 58], [0, 0.6, 0.12], "#4e3a2a", "#6e563e"));
  // a torre do sul caiu no fim do inverno: o vão por onde se entra, escuro, com a pedra ainda clara de quebrada
  p.push(chatoM(box(2.3, 2.3, 0.5, 0.2), "#0d0b0c", [x0 + 0.6, 1.0, z1 + 1.7]));
  for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1; p.push(pc(box(0.8, 0.46, 0.55, 0.05), "#9a9286", [x0 + 0.3 + s * (2.0 + r() * 0.7), 0.16 + (i % 3) * 0.32, z1 + 2.5 + r() * 0.9], { surf: SURF.cantaria, top: "#cfc6b6", r: [(r() - 0.5) * 0.6, r() * 6, (r() - 0.5) * 0.5], seed: i })); }
  sombra(S, x0 + 0.4, z1 + 3.4, 1.9, 0.8);
  // e o buraco no capim que ninguém entendeu: o outro lado dos dois palmos de terra
  const bx = 114, bz = 72.2;
  p.push(placed(boulder(1717, 3, "#6d6357", "#8f8474", "#64843a"), [bx - 1.2, 0.2, bz - 0.2], 0.62, 1), placed(boulder(1718, 3, "#6d6357", "#8f8474", "#64843a"), [bx + 1.2, 0.2, bz - 0.3], 0.54, 2.4), placed(boulder(1719, 3, "#5e4a36", "#7e6a4c", "#64843a"), [bx, 0.3, bz - 0.7], [1.3, 0.75, 0.7], 0.3), chatoM(cyl(0.52, 0.52, 0.03, 18), "#120d0a", [bx, 0.36, bz + 0.02], [1.15, 0, 0]));
  for (let i = 0; i < 5; i++) p.push(tube([[bx - 0.45 + i * 0.22, 0.82, bz - 0.15], [bx - 0.42 + i * 0.21, 0.6, bz + 0.2], [bx - 0.4 + i * 0.2 + (r() - 0.5) * 0.2, 0.38, bz + 0.24]], [0.022, 0.016, 0.006], "#8a744e", "#b89c70", 4));
  S.block(bx - 1.1, bz + MZ, 0.6), S.block(bx + 1.1, bz + MZ, 0.6), S.block(bx, bz + MZ - 0.6, 0.6), sombra(S, bx, bz, 1.8, 0.7);
  add(S, p), sombra(S, x0, 58, 3.4, 0.8);
}
// ------------------------------------------------------------------ beira da estrada: o império embaixo, os ogros em cima
function beira(S: Site) {
  const p: Geo[] = [], r = rng(1616);
  for (const z of [118, 76, 50, 26, -18, -44, -70]) {
    const x = morroX(z) - 3.7;
    if (noCaminho(x, z + MZ, 0.4) && z !== 118) continue;
    p.push(pedra(0.5, 1.1, 0.34, [x, 0.5, z], [0, 0.1, 0], Math.round(z + 200)), pc(new THREE.CylinderGeometry(0.25, 0.25, 0.34, 10, 1, false, 0, Math.PI), "#9a9184", [x, 1.04, z], { r: [Math.PI / 2, 0, Math.PI / 2], surf: SURF.pedra, top: "#c2b8a8" })), sombra(S, x, z, 0.8);
  }
  // na parte velha sobraram as colunas; daqui pra cima os ogros usaram todas
  for (const [z, s, h] of [[80, 1, 3.4], [72, -1, 1.6], [66, 1, 2.2]] as const) p.push(...coluna(morroX(z) + s * 4.4, z, h, Math.round(z))), sombra(S, morroX(z) + s * 4.4, z, 1.3);
  // e o que o trenó deixou cair no caminho
  for (const [z, s] of [[36, 1], [-12, -1], [-36, 1], [-56, -1]] as const) p.push(bloco(1.5, 0.8, 1, [morroX(z) + s * 4.6, 0.36, z], [0.1, r() * 3, 0.08], z + 90)), sombra(S, morroX(z) + s * 4.6, z, 1.5, 0.7);
  add(S, p);
  placa(S, morroX(60) + 4, 63, [0, Math.PI, Math.PI / 2]);
}

export function buildMarcosMorro(S: Site) {
  usaMapa(MZ, noCaminho);
  pouso(S), cabras(S), texugos(S), pomar(S), encosta(S), nova(S), cozinha(S), fundas(S), baixo(S), cima(S), casario(S), monte(S), tambores(S), trono(S), intendente(S), grilhoes(S), fortim(S), beira(S);
}

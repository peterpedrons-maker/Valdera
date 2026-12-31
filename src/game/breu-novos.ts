import * as THREE from "three";
import { caixao, casulo, chapeu, lampiao, lume, machado, mancha, manta, mole, teia, tora, pilha as pilhaDeTora, toco as cepo, troncoMarcado, AMB, AMBT } from "./breu-marcos";
import { DETAIL } from "./detail";
import { add, barraca, caixas, caveira, cerca, fogo, mv, osso, pau, pedra, placa, sombra, viga } from "./estrada-marcos";
import { deadTree, pine, placed, tube } from "./flora";
import { C, pc } from "./kit";
import { barris, covas, feno, matacao, poco, sacos, telheiro } from "./obras";
import { rng, stumpGeo } from "./props";
import { SURF } from "./surface";
import { type Site, add as addW, ball, box, carroca, cyl, den, lathe, pot, smooth } from "./village";
import { estaca, marco } from "./floresta-pecas";
import { DZ, NOVOS_D as N, breuX, noCaminho } from "../sim/data/breu";

// Os lugares que nasceram com a Mata do Breu grande. Cada um explica por que está ali (textos em sim/data/notas.ts).
type Geo = THREE.BufferGeometry;
type V3 = [number, number, number];
const FIO = "#b4bcc4", FIOT = "#e8eef2", BREU = "#14100e", BREUT = "#3a302a";
const chato = (g: Geo, c: string, p: V3, r: V3 = [0, 0, 0], t = c) => pc(g, c, p, { tex: 0, top: t, vary: 0, r });
const pano = (w: number, h: number, d: number, c: string, p: V3, r: V3 = [0, 0, 0], t = c) => pc(box(w, h, d, Math.min(w, h, d) * 0.3), c, p, { surf: SURF.pano, top: t, r });
const livre = (x: number, z: number, k = 0.8) => !noCaminho(x, z + DZ, k);

function tocos(S: Site) {
  const [x, z] = N.tocos, p: Geo[] = [], q: Geo[] = [], r = rng(801);
  // a primeira derrubada: toco em fileira, um cogumelo em cima de cada um que apodreceu
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) {
    const X = x - 12.5 + i * 5 + (r() - 0.5) * 1.4, Z = z - 9 + j * 5.6 + (r() - 0.5) * 1.2, k = 0.45 + r() * 0.3;
    if (!livre(X, Z, 1.1) || r() < 0.12) continue;
    p.push(...cepo(X, Z, k, 0.5 + r() * 0.25, i + j * 7)), S.block(X, Z + DZ, 0.5), sombra(S, X, Z, 1.2);
    if (r() < 0.55) q.push(...mv(chapeu(0, 0, 0.35 + r() * 0.35, i + j), X, Z, 0, 0.6));
  }
  p.push(...mv(pilhaDeTora(3, 4.4, 0.3, 805), x + 9.5, z - 12.4, 0.1)), sombra(S, x + 9.5, z - 12.4, 2.6);
  add(S, p), mole(S, q);
}
function cervo(S: Site) {
  const [x, z] = N.cervo, p: Geo[] = [], r = rng(811);
  // pedra de sal lambida até virar cuia, e o jirau de quem esperava em cima
  p.push(...mancha(0, 1, 3.4, 812, "#5a4a3a", "#7c6a54"), matacao(0, 0.35, 0.6, [1.1, 0.7, 0.9], 813, "#c8bcb0", "#f0e8de"), matacao(1.7, 0.2, 1.5, [0.6, 0.45, 0.6], 814, "#c8bcb0", "#f0e8de"));
  for (const a of [-1.3, 1.3]) for (const b of [-1.1, 1.1]) p.push(pau([-7.5 + a, 1.5, -4.5 + b], 3, 0.1));
  for (let i = 0; i < 7; i++) p.push(viga(0.42, 0.1, 2.6, [-8.8 + i * 0.43, 2.9, -4.5], [0, 0, 0], C.plank, C.plankT, i));
  for (const s of [-0.3, 0.3]) p.push(pau([-7.5 + s, 1.4, -2.7], 3.1, 0.05, [-0.32, 0, 0])); for (let i = 0; i < 6; i++) p.push(viga(0.66, 0.06, 0.06, [-7.5, 0.35 + i * 0.44, -2.27 - i * 0.145]));
  // galhada trocada a cada ano, empilhada por quem achou bonito
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, X = 6.5 + Math.cos(a) * 1.1, Z = -3 + Math.sin(a) * 0.9; for (const s of [-1, 1]) p.push(tube([[X, 0.1, Z], [X + s * 0.3, 0.5 + r() * 0.3, Z + 0.1], [X + s * 0.65, 0.95 + r() * 0.3, Z]], [0.05, 0.035, 0.012], "#8a7354", "#c8b088", 5), tube([[X + s * 0.3, 0.5, Z + 0.1], [X + s * 0.2, 0.95, Z + 0.35]], [0.03, 0.01], "#8a7354", "#c8b088", 4)); }
  add(S, p, x, z), sombra(S, x - 7.5, z - 4.5, 2.2), sombra(S, x + 6.5, z - 3, 1.8);
  // tronco descascado na altura do chifre
  add(S, [placed(deadTree(2), [0, 0, 0], 1.6), chato(cyl(0.3, 0.33, 0.8, 10), "#c89a64", [0, 1.1, 0], [0, 0, 0], "#ecc894")], x + 8.6, z + 5), S.block(x + 8.6, z + 5 + DZ, 0.5), sombra(S, x + 8.6, z + 5, 1.7);
}
function busca(S: Site) {
  const [x, z] = N.busca, p: Geo[] = [], r = rng(821);
  // as famílias que vieram procurar: barraca em meia-lua, e a janta posta pra quem voltasse
  for (const [dx, dz, ry, c, t] of [[-7, -4, 0.5, "#5a5f6a", "#868c98"], [-2.4, -6.4, 0.15, "#6a5a4a", "#988672"], [2.8, -6.4, -0.15, "#5f6a55", "#8c9880"], [7.4, -4, -0.5, "#6a5560", "#98808c"]] as const) barraca(S, x + dx, z + dz, ry, c, t);
  p.push(...mancha(0, 0.6, 1.1, 822, "#1c1815", "#3a322c"), ...[0, 1, 2, 3, 4, 5, 6].map((i) => pedra(0.4, 0.3, 0.34, [Math.cos(i * 0.9) * 1.1, 0.12, 0.6 + Math.sin(i * 0.9) * 1.1], [0, i, 0], i)));
  p.push(viga(4.4, 0.1, 0.7, [0, 0.42, 4.6]), ...[-1.8, 1.8].map((d) => viga(0.12, 0.4, 0.6, [d, 0.2, 4.6]))); for (let i = 0; i < 9; i++) p.push(chato(cyl(0.16, 0.12, 0.06, 10), "#8a6a4a", [-1.9 + i * 0.47, 0.5, 4.6 + (i % 2) * 0.14], [0, 0, 0], "#b8946a"));
  // a corda com um trapo por nome chamado
  for (const s of [-1, 1]) p.push(pau([s * 7.6, 1.1, 3], 2.2, 0.07)); p.push(viga(15.2, 0.03, 0.03, [0, 2.05, 3])); for (let i = 0; i < 13; i++) p.push(pano(0.26, 0.4 + r() * 0.2, 0.03, ["#8a4a3a", "#4a6a8a", "#8a7a3a", "#5a7a4a"][i % 4], [-6.8 + i * 1.13, 1.82, 3], [0, 0, (r() - 0.5) * 0.2]));
  add(S, p, x, z), lampiao(S, x - 9.6, z + 1.6, false, 0.2), lampiao(S, x + 9.4, z + 1.8, false, -0.15);
}
function boiada(S: Site) {
  const [x, z] = N.boiada, p: Geo[] = [], q: Geo[] = [];
  cerca(p, S, [[x - 13, z - 8], [x + 12, z - 9], [x + 14, z + 1]], 831, 0.12), cerca(p, S, [[x - 13, z - 8], [x - 14, z + 3], [x - 9, z + 9]], 832, 0.2);
  // canga pendurada, cocho, e a tora ainda no arrasto
  q.push(...telheiro(-7, -5, 6, 3, "lasca", 833, 2.4, 0.2), viga(4.2, 0.45, 0.8, [5, 0.3, -5.6], [0, 0.05, 0], "#6b5238", "#8d7050"), feno(8.4, -5.4, 0.9, 834));
  for (let i = 0; i < 4; i++) q.push(viga(1.5, 0.2, 0.16, [-9 + i * 1.5, 1.5 + (i % 2) * 0.1, -3.4], [0, 0, (i % 2 ? 1 : -1) * 0.08], "#6a4a30", "#94704a"), ...[-0.4, 0.4].map((d) => smooth(new THREE.TorusGeometry(0.2, 0.03, 5, 12), "#6a4a30", [-9 + i * 1.5 + d, 1.25, -3.4], 1, "#94704a", DETAIL.none)));
  q.push(...mv(tora(6, 0.42, [0, 0.42, 0], 0.1, 835), 3.4, 3.8), tube([[0.4, 0.4, 3.6], [-1.6, 0.1, 3.2], [-3.4, 0.12, 3.8]], [0.05, 0.05, 0.05], "#5a5c66", "#8a8d98", 6), viga(1.7, 0.2, 0.18, [-3.8, 0.12, 3.9], [0, 1.3, 0]));
  for (const [dx, dz, a] of [[-4.6, 4.6, 0.4], [7.6, -1.6, 2], [-9.4, 1.4, 4]] as const) q.push(...caveira(dx, dz, a, 1.8), ...[-1, 1].map((s) => tube([[dx + s * 0.3, 0.5, dz], [dx + s * 0.75, 0.62, dz], [dx + s * 0.9, 0.95, dz]], [0.07, 0.05, 0.015], "#b8a684", "#e8dcc0", 6)), ...osso(dx + 0.9, dz + 0.6, a, 1.7), ...osso(dx - 0.8, dz + 0.9, a + 1, 1.7));
  add(S, p), add(S, q, x, z), sombra(S, x - 7, z - 5, 3.8, 0.75), sombra(S, x + 3.4, z + 3.8, 3);
  for (let i = -3; i <= 3; i++) S.block(x + 3.4 + i, z + 3.8 + DZ - Math.round(i * 0.1), 0.5);
}
function atravessada(S: Site) {
  const [x, z] = N.tora, p: Geo[] = [], r = rng(841);
  // a maior que já desceu: entalou na curva, com corda, cunha e quatro alavancas em volta
  p.push(...tora(15, 1.15, [0, 1.1, -5], 0.08, 842)); for (let i = -7; i <= 7; i++) S.block(x + i, z - 5 + DZ, 1.05);
  for (const [dx, a] of [[-5, 0.3], [-1.6, -0.2], [2.2, 0.25], [5.6, -0.3]] as const) p.push(pau([dx, 0.95, -3.2], 2.9, 0.06, [-0.95, 0, a]), pc(box(0.4, 0.3, 0.6), "#7a5a3a", [dx + 0.8, 0.14, -3.6], { surf: SURF.madeira, top: "#a88456", r: [0.3, a, 0] }));
  for (const dx of [-3.4, 3.8]) p.push(smooth(new THREE.TorusGeometry(1.2, 0.07, 6, 20), "#a08a58", [dx, 1.1, -5], 1, "#d0b880", DETAIL.none, [0, Math.PI / 2, 0]), tube([[dx, 0.3, -3.9], [dx + 0.8, 0.06, -1.6], [dx + 0.3, 0.06, 1.6]], [0.07, 0.07, 0.07], "#a08a58", "#d0b880", 6));
  p.push(...mv(pilhaDeTora(3, 5, 0.32, 843), -7, 3.6, 0.5)); for (let i = 0; i < 5; i++) p.push(...machado((r() - 0.5) * 10, 0.6 + r() * 3.4, 0.05, r() * 6, 0.6));
  add(S, p, x, z), sombra(S, x - 5, z - 4.6, 4, 0.8), sombra(S, x + 4, z - 4.6, 4.6, 0.8), sombra(S, x - 7, z + 3.6, 2.8);
}
function tanque(S: Site) {
  const [x, z] = N.tanque, p: Geo[] = [], q: Geo[] = [], r = rng(851);
  // cova forrada de pedra onde o breu esfriava. Quem veio beber achando que era água ainda está lá
  for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283; p.push(pedra(1.5, 0.6 + r() * 0.2, 0.7, [Math.cos(a) * 4.4, 0.26, -2.6 + Math.sin(a) * 3.1], [0, -a + Math.PI / 2, 0], i)); S.block(x + Math.cos(a) * 4.4, z - 2.6 + Math.sin(a) * 3.1 + DZ, 0.6); }
  q.push(smooth(cyl(4.1, 4.1, 0.05, 30), BREU, [0, 0.14, -2.6], [1, 1, 0.7], BREUT, DETAIL.none)); for (let i = 0; i < 5; i++) q.push(chato(cyl(0.5 + r() * 0.5, 0.5, 0.02, 14), "#2a2420", [(r() - 0.5) * 5, 0.18, -2.6 + (r() - 0.5) * 2.8], [0, 0, 0], "#5a4c42"));
  for (const [dx, dz, a, k] of [[-1.6, -2.2, 0.5, 1.5], [1.5, -3.2, 2.4, 1.1], [0.6, -1.4, 4, 0.9]] as const) q.push(...caveira(dx, dz, a, k).map((g) => g.translate(0, 0.05, 0)), ...osso(dx + 0.6, dz + 0.4, a, k).map((g) => g.translate(0, 0.16, 0)));
  for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) if (Math.hypot(i / 3.6, j / 2.4) < 1) S.block(x + i, z - 3 + j + DZ, 0.5);
  p.push(...barris(7.4, -1.6, 5, 852, "#2a2420"), ...barris(-7.6, 0.6, 3, 853, "#2a2420"), pau([3.2, 0.9, 1.4], 2.8, 0.05, [1.1, 0, 0.4]), smooth(lathe([[0.001, 0], [0.26, 0.02], [0.32, 0.28], [0.28, 0.28], [0.001, 0.08]], 12), C.iron, [3.7, 0.05, 2.8], 1, C.ironT, DETAIL.metal));
  p.push(...mv(teia(3.6, 2.6, 854, 1.1), -5.6, -6.2, 0.3)); for (const s of [-1, 1]) p.push(placed(deadTree(s > 0 ? 1 : 3), [-5.6 + s * 2, 0, -6.2 - s * 0.6], 1.3));
  add(S, p, x, z), add(S, q, x, z), sombra(S, x + 7.4, z - 1.6, 1.8), sombra(S, x - 7.6, z + 0.6, 1.5);
}
function marcas(S: Site) {
  const [x, z] = N.marcas, p: Geo[] = [];
  // nove trilhas chegam aqui, e todo tronco diz que a volta é por ali
  for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2, X = Math.cos(a) * 7.4, Z = Math.sin(a) * 5.6; if (!livre(x + X, z + Z, 1)) continue; p.push(...mv(troncoMarcado(i + 1, 7 + (i % 4)), X, Z, a)); S.block(x + X, z + Z + DZ, 0.45), sombra(S, x + X, z + Z, 1.3); }
  p.push(pau([0.4, 1.3, -1.8], 2.6, 0.09)); for (let i = 0; i < 6; i++) p.push(viga(1.2, 0.2, 0.06, [0.4 + Math.cos(i * 1.1) * 0.4, 1.1 + i * 0.24, -1.8 + Math.sin(i * 1.1) * 0.4], [0, -i * 1.1, 0.04 * (i % 2 ? 1 : -1)], "#8a6a48", "#bc9668", i));
  p.push(...machado(-1.6, 0.6, 0.1, 2, 0.4), ...machado(2.8, 1.6, 0.1, 0.4, 0.7), pc(box(0.5, 0.4, 0.3, 0.1), "#6a5040", [-2.6, 0.2, 1.4], { surf: SURF.couro, top: "#94745a" }));
  add(S, p, x, z), S.block(x + 0.4, z - 1.8 + DZ, 0.4), lume(S, x - 4, z + 2, 861, 3), lume(S, x + 5, z - 1.4, 862, 3);
}
function fio(S: Site) {
  const [x, z] = N.fio, p: Geo[] = [], q: Geo[] = [];
  // do tronco pro barranco: a teia cresceu até virar caminho
  for (const [dx, dz, k] of [[-7, -5, 2], [-2.6, -6.4, 1.7], [2.8, -6.2, 2], [7.4, -4.4, 1.8]] as const) p.push(placed(deadTree(1 + ((dx + 9) % 3 | 0)), [dx, 0, dz], k, dx)), S.block(x + dx, z + dz + DZ, 0.6), sombra(S, x + dx, z + dz, 1.8);
  for (const [dx, dz, w, ry, s] of [[-4.8, -5.7, 4.4, 0.32, 871], [0.1, -6.3, 5.2, -0.03, 872], [5.1, -5.3, 4.8, -0.38, 873]] as const) p.push(...mv(teia(w, 3.4, s, 1.3), dx, dz, ry));
  for (const [a, b] of [[-7, -2.6], [-2.6, 2.8], [2.8, 7.4]] as const) for (let i = 0; i < 3; i++) p.push(tube([[a, 3.4 + i * 0.3, -5.6], [(a + b) / 2, 2.9 + i * 0.3, -5.9 + i * 0.2], [b, 3.4 + i * 0.3, -5.4]], [0.05, 0.04, 0.05], FIO, FIOT, 5));
  p.push(...casulo([-4.7, 1.9, -5.2], 0.7, 1), ...casulo([1.2, 1.7, -5.8], 0.9, 2), ...casulo([5.8, 2, -4.8], 0.6, 3)); q.push(...manta(-3.6, 2.6, 2.6, 874), ...manta(4.4, 3.4, 2.2, 875), ...osso(1, 2.4, 1), ...caveira(2, 3, 2));
  add(S, p, x, z), mole(S, q, x, z);
}
function urso(S: Site) {
  const [x, z] = N.urso, p: Geo[] = [], r = rng(881);
  den(S, x - 4, z - 6 + DZ, 0.2, 1.5, 882, true);
  // as colmeias do resineiro, trazidas uma a uma até a porta
  for (let i = 0; i < 6; i++) { const X = 3 + (i % 3) * 1.9 + r() * 0.5, Z = -3 + Math.floor(i / 3) * 2.8 + r() * 0.6, t = i % 2 ? 1.4 : 0; p.push(...mv([smooth(cyl(0.42, 0.46, 0.9, 12), "#8a6a40", [0, 0.45, 0], 1, "#bc9660", DETAIL.bark), chato(cyl(0.34, 0.34, 0.02, 12), i % 2 ? "#d89a2a" : "#3a2a1a", [0, 0.91, 0], [0, 0, 0], i % 2 ? "#ffd060" : "#4a3826")], X, Z, i, t ? 0.42 : 0, t)); }
  for (let i = 0; i < 5; i++) p.push(chato(cyl(0.3 + r() * 0.4, 0.3, 0.02, 12), "#c8881e", [3 + r() * 4.6, 0.03, -1.6 + r() * 3], [0, 0, 0], "#f0b848"));
  // tronco de coçar, com a marca mais alta que uma pessoa
  p.push(...mv([...troncoMarcado(4, 0), ...[0, 1, 2, 3].map((k) => chato(box(0.05, 1.1, 0.04), "#d8ae74", [(k - 1.5) * 0.12, 1.6, 0.34], [0, 0, 0.12]))], -8.4, 3.4)); for (let i = 0; i < 8; i++) p.push(...osso((r() - 0.5) * 9, 1 + r() * 5, r() * 6, 1.2));
  add(S, p, x, z), S.block(x - 8.4, z + 3.4 + DZ, 0.45), sombra(S, x - 8.4, z + 3.4, 1.3), sombra(S, x + 5, z - 1.8, 3);
}
function raizes(S: Site) {
  const [x, z] = N.raizes, p: Geo[] = [], q: Geo[] = [], r = rng(891);
  // tocos que se levantaram: ficou o buraco onde estavam e o rastro da raiz
  for (const [dx, dz, k] of [[-7, -5, 1], [-1.6, -7, 1.2], [5.6, -5.4, 1.1], [-8, 4.4, 0.9], [7.6, 4, 1]] as const) {
    if (!livre(x + dx, z + dz, 1.5)) continue;
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + dx; p.push(tube([[dx + Math.cos(a) * 0.3, 1.1 * k, dz + Math.sin(a) * 0.3], [dx + Math.cos(a) * 0.95 * k, 0.8 * k, dz + Math.sin(a) * 0.95 * k], [dx + Math.cos(a) * 1.35 * k, -0.05, dz + Math.sin(a) * 1.35 * k]], [0.2 * k, 0.13 * k, 0.05], "#4c3626", "#7a5c40", 7, 0, DETAIL.bark, i)); }
    p.push(placed(stumpGeo(Math.round(dx + 20)), [dx, 0.85 * k, dz], 1.25 * k, dx)), S.block(x + dx, z + dz + DZ, 0.95), sombra(S, x + dx, z + dz, 2);
    q.push(...mancha(dx + 2.4, dz + 1.8, 0.95 * k, Math.round(dx + 30), "#2a1e16", "#4a382a")); for (let i = 0; i < 4; i++) q.push(chato(box(0.1, 0.02, 0.8), "#3a2c20", [dx + 1.5 + (r() - 0.5) * 0.9, 0.05, dz + 1.1 + (r() - 0.5) * 0.7], [0, 0.9 + (r() - 0.5) * 0.4, 0]));
  }
  p.push(...machado(1.4, 1.6, 0.4, 1, 0.1), ...machado(-3.4, 2.4, 0.05, 3, 0.8));
  add(S, p, x, z), mole(S, q, x, z);
}
function capela(S: Site) {
  const [x, z] = N.capela, p: Geo[] = [], r = rng(901);
  // quatro esteios e um telhado, feita num domingo. Quarenta pregos na trave: tirava-se o chapéu pra entrar
  p.push(...telheiro(0, -4.6, 9, 5.4, "lasca", 902, 2.9, 0.1));
  for (const s of [-1, 1]) for (const d of [3.4, 8.6]) p.push(pau([s * d, 0.8, 0.9], 1.7, 0.08));
  for (const s of [-1, 1]) for (const y of [0.75, 1.4]) p.push(viga(5.4, 0.16, 0.08, [s * 6, y, 0.9], [0, 0, 0], "#6a4a30", "#94704a"));
  for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1, k = i >> 1, X = s * (3.7 + (k % 10) * 0.51), Y = k < 10 ? 1.42 : 0.78, [c, t] = [["#8a6a3a", "#d8b478"], ["#5a4a40", "#8a7868"], ["#9a7a48", "#e8c888"], ["#6a3e2c", "#a8684a"]][(i * 7) % 4]; p.push(smooth(cyl(0.25, 0.26, 0.03, 12), c, [X, Y, 1.04], 1, t, DETAIL.none, [0.9, 0, 0]), smooth(ball(0.15), c, [X, Y + 0.05, 1.08], [1, 0.9, 1], t)); }
  p.push(viga(2, 0.9, 0.7, [0, 0.45, -6.3], [0, 0, 0], "#6b5238", "#94744e"), viga(0.12, 1.3, 0.12, [0, 1.5, -6.4]), viga(0.7, 0.12, 0.12, [0, 1.75, -6.4]));
  for (let j = 0; j < 3; j++) for (const s of [-1, 1]) p.push(viga(3, 0.1, 0.5, [s * 2.2, 0.45, -4.6 + j * 1.5], [0, (r() - 0.5) * 0.14, 0]), ...[-1.1, 1.1].map((d) => viga(0.12, 0.42, 0.4, [s * 2.2 + d, 0.2, -4.6 + j * 1.5])));
  add(S, p, x, z), add(S, covas(x, z + 5.2, 5, 1, 903, { falta: 0.2 })), sombra(S, x, z - 4.6, 5.8, 0.8);
  for (let i = -1; i <= 1; i++) S.block(x + i, z - 6 + DZ, 0.45); for (const s of [-1, 1]) for (let i = 4; i <= 8; i++) S.block(x + s * i, z + 1 + DZ, 0.45); S.flame([x + 0.7, 1.05, z - 6.2 + DZ], 0.3, 5);
}
function ambar(S: Site) {
  const [x, z] = N.ambar, p: Geo[] = [], q: Geo[] = [], r = rng(911);
  // a raiz do Pinheiro-Mãe chega até aqui, e ainda sangra
  for (let i = 0; i < 6; i++) { const a = 2.7 + i * 0.36; p.push(tube([[Math.cos(a) * 9.4, -0.6, -3.2 - Math.sin(a) * 5.6], [Math.cos(a) * 8, 0.45, -3 - Math.sin(a) * 4.8], [Math.cos(a) * 5.6, 0.7 + r() * 0.3, -2.6 - Math.sin(a) * 3.4], [Math.cos(a) * 2.9, 0.05, -1.8 - Math.sin(a) * 1.6]], [0.5, 0.48, 0.36, 0.12], "#4c3626", "#7a5c40", 9, 0, DETAIL.bark, i)); }
  q.push(smooth(cyl(2.9, 2.9, 0.05, 28), "#8a4a10", [0, 0.05, -1], [1, 1, 0.72], "#c87a20", DETAIL.none), smooth(cyl(1.9, 1.9, 0.05, 24), "#a8601a", [0.2, 0.08, -1], [1, 1, 0.7], "#e8a040", DETAIL.none));
  for (let i = 0; i < 11; i++) { const a = r() * 6.28, d = 2.6 + r() * 1.2; p.push(smooth(ball(0.16 + r() * 0.24), AMB, [Math.cos(a) * d, 0.12, -1 + Math.sin(a) * d * 0.72], [1, 0.8, 1], AMBT)); }
  // o que caiu e ficou: besouro, folha, uma aliança
  q.push(smooth(ball(0.12), "#2a1a10", [0.8, 0.12, -0.6], [1, 0.4, 1.4], "#5a3a20"), chato(box(0.3, 0.012, 0.12), "#6a7a3a", [-0.7, 0.115, -1.5], [0, 0.6, 0]), smooth(new THREE.TorusGeometry(0.09, 0.02, 5, 14), "#f0d060", [-0.2, 0.12, -0.4], 1, "#fff0a0", DETAIL.none, [Math.PI / 2, 0, 0]));
  for (const [dx, dz, k] of [[-4.6, 2, 0.9], [4.8, 1.6, 1.1], [3.4, -4.6, 0.8]] as const) p.push(...chapeu(dx, dz, k, Math.round(dx + 9)));
  add(S, p, x, z), mole(S, q, x, z), S.lamps.push([x, 0.6, z - 1 + DZ], [x + 1.6, 0.6, z - 0.4 + DZ]);
  for (let i = -2; i <= 2; i++) S.block(x + i, z - 1 + DZ, 0.5); for (let i = -4; i <= 4; i++) S.block(x + i * 1.6, z - 5.4 + Math.abs(i) * 0.5 + DZ, 0.6);
}
function fiacao(S: Site) {
  const [x, z] = N.fiacao, p: Geo[] = [], q: Geo[] = [], r = rng(921);
  // pinheiros amarrados pelas pontas, e a despensa pendurada: bicho, gente, sino de vaca
  for (let i = 0; i < 6; i++) { const X = -11 + i * 4.4, Z = -6.6 - Math.sin(i * 0.63) * 2; p.push(...mv([smooth(cyl(0.2, 0.32, 5.4, 10), "#4c3626", [0, 2.7, 0], 1, "#7a5c40", DETAIL.bark)], X, Z, i, 0, 0.12, 0)); S.block(x + X, z + Z + DZ, 0.45), sombra(S, x + X, z + Z, 1.5); if (i < 5) p.push(...mv(teia(4.2, 3.8, 930 + i, 1.2), X + 2.2, Z - 0.4, i < 2 ? 0.28 : i > 2 ? -0.28 : 0)); }
  for (let i = 0; i < 9; i++) { const X = -9.4 + i * 2.3, k = 0.6 + (i % 3) * 0.35; p.push(tube([[X, 5, -7.4], [X, 1.7 + k * 0.9 + (i % 2) * 0.5, -6.4]], [0.025, 0.025], FIO, FIOT, 4), ...casulo([X, 1.5 + (i % 2) * 0.5, -6.3], k, i)); }
  for (const [dx, dz, k, a] of [[-6, 1.4, 1.5, 0.4], [5.6, 0.6, 1.7, 2], [1.4, 4.4, 1.1, 1.1]] as const) p.push(...casulo([dx, 0.34 * k, dz], k, Math.round(dx + 20), [Math.PI / 2, 0, a])), S.block(x + dx, z + dz + DZ, 0.7), sombra(S, x + dx, z + dz, 1.7);
  q.push(...manta(-2, 1, 3.4, 925), ...manta(7, 4.6, 2.4, 926)); for (let i = 0; i < 12; i++) q.push(...osso((r() - 0.5) * 18, r() * 7, r() * 6));
  add(S, p, x, z), mole(S, q, x, z);
}
function muda(S: Site) {
  const [x, z] = N.muda, p: Geo[] = [];
  // uma pinha do Pinheiro-Mãe pegou aqui. Alguém cercou, regou e pôs nome
  const t = pine(945, "pine"), k = 0.62; if (t.wood) p.push(placed(t.wood, [0, 0, -2], k)); addW(S, [placed(t.leaves!, [0, 0, -2], k)], x, z + DZ, 0, S.leaf);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; p.push(pau([Math.cos(a) * 2.6, 0.4, -2 + Math.sin(a) * 2.2], 0.9, 0.05), viga(1.05, 0.08, 0.06, [Math.cos(a + 0.196) * 2.55, 0.62, -2 + Math.sin(a + 0.196) * 2.15], [0, -a - 0.196 + Math.PI / 2, 0], "#8a6a48", "#bc9668", i)); S.block(x + Math.cos(a) * 2.6, z - 2 + Math.sin(a) * 2.2 + DZ, 0.45); }
  p.push(pot("#7a5a3e", [3.6, 0, 0.6], 1.5), pot("#6a6a5a", [4.2, 0, 0.1], 1.2), pau([-3.4, 0.5, 0.6], 1, 0.05), viga(1.1, 0.5, 0.06, [-3.4, 0.95, 0.66], [0, 0.1, 0], "#a08058", "#d0ac7c"), viga(1.8, 0.1, 0.5, [0, 0.42, 3.4]), viga(0.12, 0.4, 0.4, [-0.7, 0.2, 3.4]), viga(0.12, 0.4, 0.4, [0.7, 0.2, 3.4]));
  add(S, p, x, z), S.block(x, z - 2 + DZ, 1), sombra(S, x, z - 2, 2.6), den(S, x + 9, z - 7 + DZ, -0.4, 1.2, 946, true);
}
// ---- Boa Volta: parente dos quarenta, que cansou de esperar de longe
function volta(S: Site) {
  const p: Geo[] = [...poco(S, DZ, 213, -112, "lasca"), ...sacos(171, -121, 4)];
  // a mesa comprida: quarenta pratos, e ninguém senta antes
  p.push(viga(13.4, 0.14, 1.2, [190, 0.82, -106]), ...[-6, -2, 2, 6].map((d) => viga(0.18, 0.8, 1, [190 + d, 0.4, -106]))); for (const s of [-1, 1]) p.push(viga(12.6, 0.1, 0.45, [190, 0.44, -106 + s * 1.3]), ...[-5, 0, 5].map((d) => viga(0.12, 0.4, 0.38, [190 + d, 0.2, -106 + s * 1.3])));
  for (let i = 0; i < 40; i++) { const X = 183.7 + (i % 20) * 0.66, Z = -106 + (i < 20 ? -0.36 : 0.36); p.push(chato(cyl(0.17, 0.12, 0.05, 12), "#a89878", [X, 0.92, Z], [0, 0, 0], "#e0d4b8")); }
  for (let i = -6; i <= 6; i++) S.block(190 + i, -106 + DZ, 0.5);
  add(S, p), sombra(S, 186, -106, 3.6), sombra(S, 194, -106, 3.6), fogo(S, 178, -107, 1, true);
  for (const [a, b] of [[173, -113], [184, -113], [198, -113], [208, -119], [200, -101], [180, -100]] as const) if (livre(a, b, 0.2)) lampiao(S, a, b, true);
  add(S, carroca(true), 214, -103, -0.4), sombra(S, 214, -103, 3), add(S, mv(pilhaDeTora(3, 3.6, 0.26, 951), 170, -92, 0.2)), sombra(S, 170, -92, 2.4), placa(S, 221, -118.4, [0, Math.PI, Math.PI / 2]);
  const q: Geo[] = []; cerca(q, S, [[176, -138], [196, -140], [212, -137]], 952, 0.03), cerca(q, S, [[221, -110], [223, -100], [216, -93]], 953, 0.05); add(S, q);
}
// ---- beira dos caminhos: lampião apagado, carga caída, o que os quarenta largaram
// a picada dos medidores: estaca com trapo vermelho, uma a cada tantos passos, até onde a Floresta Funda começa
function picada(S: Site) {
  const p: Geo[] = [];
  for (const [i, z] of [-318, -330, -342, -354, -366].entries()) p.push(...estaca((i ? 112 : 106) + (i % 2 ? 3.4 : -3.6), z, 1.5, i, (i - 2) * 0.1));
  // da torre até aqui: a placa na virada da estrada, e uma estaca a cada tantos passos
  placa(S, 6, -297, [0]);
  for (const [i, x] of [16, 32, 48, 64, 80, 94].entries()) p.push(...estaca(x, -307.5 - x * 0.05, 1.5, i, (i % 3 - 1) * 0.1));
  p.push(...marco(116.6, -337, 1, { ry: -0.4, olho: 1 })), S.block(116.6, -337 + DZ, 0.5), add(S, p), placa(S, 103, -314, [Math.PI / 2]), sombra(S, 116.6, -337, 0.9);
}
function beira(S: Site) {
  const p: Geo[] = [], r = rng(1051);
  for (let i = 0, z = 330; z > -300; z -= 21, i++) { const x = breuX(z) + (i % 2 ? 1 : -1) * 3.3; if (livre(x, z, 0.3) && Math.hypot(x - 24, z + 102) > 12) lampiao(S, x, z, false, (r() - 0.5) * 0.3); }
  for (const [x, z, a, k] of [[-11, 210, 0.4, 4], [14, -170, -0.5, 3], [274, 60, 1.3, 3], [-232, -170, 0.2, 3], [-160, 98, 0.1, 4], [150, 272, 0.3, 3]] as const) if (livre(x, z, 1.4)) p.push(...mv(pilhaDeTora(k, 4.4, 0.3, k), x, z, a)), sombra(S, x, z, 2.5);
  // encomendas que não chegaram
  p.push(...caixao([breuX(230) + 5, 0, 230], 0.5, 961), ...caixao([breuX(228) + 6.4, 0, 228], 0.9, 962), ...mv(caixas(963), -20, 128, 0.4)); add(S, carroca(false), breuX(236) + 6, 236, 0.9), sombra(S, breuX(236) + 6, 236, 3);
  add(S, p), placa(S, breuX(100) - 3.6, 101.6, [Math.PI, 0, Math.PI / 2, -Math.PI / 2]), placa(S, breuX(-286) + 3.8, -285, [0, Math.PI]), placa(S, breuX(-70) + 3.8, -68, [0, Math.PI / 2, -Math.PI / 2]), placa(S, 270, -126, [Math.PI, Math.PI / 2, -Math.PI / 2]), placa(S, 188, 258, [0, Math.PI, Math.PI / 2]), placa(S, -288, 126, [Math.PI, 0, Math.PI / 2, -Math.PI / 2]);
  // cogumelo de luz que a Celina plantou nas curvas
  let s = 971; for (const [x, z] of [[-140, 104], [-226, 118], [-254, 76], [-240, -128], [-150, -240], [-86, -270], [-6, 180], [-3, 150], [14, 60], [-15, -20], [14, -160], [16, -240], [96, 262], [256, 206], [292, 100], [282, 40], [278, -30], [268, -146], [216, -196], [150, -230], [90, -262], [-300, 196], [-150, 262], [100, 118], [230, 128], [60, 6], [-100, -46], [-200, -24], [160, -120], [100, -114], [240, -126]]) if (livre(x, z, 0.6)) lume(S, x, z, s++, 3);
}
export function* breuNovos(S: Site): Generator<void> {
  for (const f of [tocos, cervo, busca, boiada, atravessada, tanque, marcas, fio, urso, raizes, capela, ambar, fiacao, muda, volta, picada, beira]) f(S), yield;
}

import * as THREE from "three";
import { C, drum, pc, roof, wall } from "./kit";
import { SURF } from "./surface";
import { rng } from "./props";
import { deadTree, placed, tube } from "./flora";
import { type Site, box, cyl } from "./village";
import { add, barraca, bau, caixas, cerca, fogo, mv, pau, sombra, viga } from "./estrada-marcos";
import { barris, matacao, sacos, telheiro, toco } from "./obras";
import { guindaste, lascas } from "./morro-marcos";
import { GZ, NOVOS_G as N, noCaminho } from "../sim/data/ferrovale";
import { CV, CVT, DM, DMT, FE, FET, FG, FGT, GB, GBT, MO, MOT, TJ, TJT, type Geo, aviso, barraco, brasa, cadinho, cano, carreta, chamine, chato, correia, engrenagem, ferro, lampG, lingotes, mole, monte, muroT, ovo, pano, picareta, ponto, pote, quente, rubro, torrePoco, vagao } from "./ferrovale-pecas";
import { paredao } from "./ferrovale-marcos";
import type { WorldBuild } from "./world";

// Os 27 lugares de caça das Minas de Ferrovale. Cada um explica por que está ali (textos em sim/data/notas.ts).
const no = (x: number, lz: number, pad: number) => noCaminho(x, lz + GZ, pad);
const OR = "#6a4034", ORT = "#b87850"; // minério de ferro
type Spin = WorldBuild["spinners"];

function lavra(S: Site) {
  const [x, z] = N.lavra, p: Geo[] = [], r = rng(9601);
  // valas em fila, cada uma com a plaquinha de quem cavou, e a pá de prata fincada na do funcionário do mês
  for (let i = 0; i < 6; i++) { const X = x - 13 + i * 5, Z = z - 7.4 + (i % 2) * 1.6; if (no(X, Z, 1.8)) continue; p.push(pc(box(3, 0.05, 1.7), "#3a2820", [X, 0.04, Z], { surf: SURF.terra, top: "#54392c" }), ...monte(S, X + 0.4, Z - 2.2, 1.3, 0.9, OR, ORT, 9602 + i), viga(0.4, 0.3, 0.05, [X - 1.4, 0.5, Z + 1.1], [0, 0, 0.05]), pau([X - 1.4, 0.25, Z + 1.07], 0.5, 0.03)); if (i % 2) p.push(...picareta(X + 0.8, Z + 0.6, i)); }
  p.push(pau([x + 3.4, 0.75, z - 5.2], 1.5, 0.035), chato(box(0.36, 0.44, 0.05), "#c8d0dc", [x + 3.4, 0.24, z - 5.2], [0, 0, 0], "#ffffff"), pano(0.5, 0.3, 0.03, GB, [x + 3.7, 1.3, z - 5.2], [0, 0, 0], GBT));
  p.push(...vagao(x - 10, z + 6.4, 1.3, "ferro"), ...vagao(x + 9, z + 7, 1.8, "vazio"), ...ponto(x + 11, z - 1.6, -0.3), ...lingotes(x - 13, z + 4, 6, 0.4)); add(S, p), fogo(S, x + 5, z + 6.6, 0.8), lampG(S, x - 6, z + 5), void r;
}
function refugo(S: Site) {
  const [x, z] = N.refugo, p: Geo[] = [], r = rng(9611);
  // o que a Liga jogou fora em trinta anos: três montes, com bota, lampião, cadeira e um piano
  p.push(...monte(S, x - 9, z - 8, 4.6, 3.6, "#5a4c46", "#94827a", 9612), ...monte(S, x + 1, z - 11, 5.4, 4.6, "#524440", "#8a7870", 9613), ...monte(S, x + 11, z - 7, 4, 2.9, OR, ORT, 9614));
  for (let i = 0; i < 16; i++) { const a = r() * 3.1 + 0.02, X = x - 1 + Math.cos(a) * (6 + r() * 7), Z = z - 7 + Math.sin(a) * 3.4; if (no(X, Z, 0.8)) continue; p.push([() => rubro(cyl(0.24, 0.24, 0.5, 10), [X, 0.22, Z], [1.4, r() * 3, 0]), () => viga(0.9, 0.07, 0.3, [X, 0.1, Z], [0, r() * 6, 0.2]), () => ferro(new THREE.TorusGeometry(0.3, 0.05, 5, 12), [X, 0.08, Z], [1.5, 0, 0])][i % 3]()); }
  // o piano, de lado, com três teclas boas: os goblins tocam na folga
  p.push(...mv([viga(1.9, 1.4, 0.7, [0, 0.72, 0], [0, 0, 0], "#3a2420", "#6a443a"), viga(1.9, 0.12, 0.5, [0, 0.72, 0.52], [0, 0, 0], "#3a2420", "#6a443a"), chato(box(1.6, 0.05, 0.3), "#f0e6d0", [0, 0.8, 0.56]), ...[0, 1, 2, 3, 4].map((i) => chato(box(0.07, 0.04, 0.18), "#1a1416", [-0.6 + i * 0.3, 0.84, 0.5]))], x - 3, z - 5.4, 0.2, 0, 0, 0.06), ...mv(caixas(9615), x + 6, z + 6, 0.4), ...aviso(x - 11, z + 4, 0.4, "moeda"), ...barris(x + 12, z + 3, 3, 9616)); add(S, p), lampG(S, x + 3, z - 5.6);
}
function barragem(S: Site) {
  const [x, z] = N.barragem, p: Geo[] = [], q: Geo[] = [];
  // a barragem segurava lama vermelha. Rachou, a lama secou, e virou o melhor chão de toupeira da região
  for (let i = 0; i < 9; i++) { const X = x - 14 + i * 3.4, h = i > 3 && i < 6 ? 1.2 : 3.4; p.push(wall(3.44, h, 1.5, SURF.alvenaria, "#6e6258", "#a89a8a", [X, h / 2, z - 9.6], 0.06), wall(3.44, 0.24, 1.9, SURF.pedra, C.cut, C.cutT, [X, h + 0.08, z - 9.6], 0.05)); if (i % 2 && h > 2) p.push(wall(0.9, 3, 1.4, SURF.alvenaria, "#6e6258", "#a89a8a", [X, 1.4, z - 8.4], 0.08)); }
  // lama seca, rachada em placas: marrom e quebrada, pra ninguém confundir com aviso de golpe
  for (let i = 0; i < 46; i++) { const u = i / 46, X = x - 1 + Math.sin(u * 5) * 3.4 + Math.sin(i * 12.9) * (1 + u * 3), Z = z - 7.6 + u * 11; if (no(X, Z, 0.4)) continue; q.push(pc(box(1 + (i % 3) * 0.3, 0.07, 0.8 + (i % 4) * 0.16, 0.03), i % 2 ? "#4e342a" : "#5a3c30", [X, 0.02, Z], { surf: SURF.terra, top: i % 2 ? "#7a5442" : "#86604a", r: [Math.sin(i) * 0.05, i * 0.7, Math.cos(i * 2) * 0.05] })); } mole(S, q);
  // montinhos de toupeira em linha reta: elas também seguem o turno
  for (let i = 0; i < 6; i++) { const X = x - 12 + i * 4.8, Z = z + 6 + (i % 2) * 0.8; if (!no(X, Z, 1)) p.push(...monte(S, X, Z, 0.9, 0.55, "#6a3a2a", "#a06048", 9622 + i)); }
  p.push(...aviso(x + 11, z - 4, -0.3, "toupeira"), ...cano([[x + 8, 2.3, z - 9], [x + 8, 2.2, z - 7.4], [x + 8, 0.5, z - 6.6]], 0.24)); add(S, p), sombra(S, x, z - 9, 7, 0.6);
}
function polvora(S: Site) {
  const [x, z] = N.polvora, p: Geo[] = [], r = rng(9631);
  // casa de paredes grossas e teto leve, que é como se faz: já voou duas vezes, e o teto está na árvore
  p.push(...muroT(S, [x - 6, z - 11], [x + 6, z - 11], 2.6), ...muroT(S, [x - 6, z - 11], [x - 6, z - 5], 2.6, 0.3), ...muroT(S, [x + 6, z - 11], [x + 6, z - 5], 2.6, 0.5)); for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = 1 + r() * 7; if (!no(x + Math.cos(a) * d, z - 5 + Math.sin(a) * d * 0.6, 0.8)) p.push(wall(0.4, 0.24, 0.3, SURF.tijolo, TJ, TJT, [x + Math.cos(a) * d, 0.1, z - 5 + Math.sin(a) * d * 0.6], 0.04)); }
  p.push(...barris(x - 3, z - 8, 4, 9632, "#c23a24"), ...barris(x + 2, z - 8.6, 3, 9633, "#c23a24"), ...aviso(x - 7.6, z - 3, 0.3, "bomba", 1.7), ...aviso(x + 8, z - 3, -0.3, "mao", 1.5)); p.push(placed(deadTree(3), [x + 11, 0, z - 8], 1.6), ferro(box(2.2, 0.06, 1.3), [x + 11.2, 3.6, z - 7.6], [0.5, 0.4, 0.3], FG, FGT), ferro(box(1.6, 0.06, 1.1), [x + 10, 4.6, z - 8.2], [-0.4, 0, 0.6], FG, FGT)); S.block(x + 11, z - 8 + GZ, 0.4);
  // bancada de fazer bomba: pavio em carretel, bola de ferro, e o balde de água (de enfeite)
  p.push(viga(2.6, 0.12, 0.9, [x + 6, 0.8, z + 6]), ...[-1.1, 1.1].flatMap((a) => [-0.3, 0.3].map((b) => pau([x + 6 + a, 0.4, z + 6 + b], 0.8, 0.05))), ...[0, 1, 2].map((i) => chato(new THREE.SphereGeometry(0.17, 10, 8), "#1e1c22", [x + 5.3 + i * 0.44, 1.02, z + 6], [0, 0, 0], "#5a5662")), pc(cyl(0.16, 0.16, 0.3, 10), "#c8a04a", [x + 6.9, 1, z + 6], { surf: SURF.pano, top: "#f0d890" }), ferro(cyl(0.24, 0.18, 0.34, 10), [x + 8, 0.17, z + 6.4])); add(S, p), lampG(S, x - 9, z + 5);
}
function desvio(S: Site) {
  const [x, z] = N.desvio, p: Geo[] = [];
  // quatro caminhos, e a fila de carretas esperando a vez desde aquela manhã. As mulas foram embora; as carretas são educadas
  carreta(S, x - 9, z - 6.4, 1.5), carreta(S, x - 4.4, z - 6.6, 1.6), carreta(S, x + 8, z - 7.4, 1.4, false), carreta(S, x + 12, z + 6, 0.5);
  p.push(...vagao(x - 11, z + 6, 0.4, "ferro", 0.5), ...vagao(x - 13, z + 4.4, 1.2, "vazio", 1.2), ...aviso(x + 4, z - 4.6, 0, "seta"), ...aviso(x - 13.6, z - 2, 0.4, "mao"));
  // coleira de mula pendurada, cocho seco e a roda de reserva
  p.push(pau([x + 1, 0.9, z - 6.6], 1.8, 0.08), viga(0.9, 0.08, 0.08, [x + 1, 1.6, z - 6.6]), pc(new THREE.TorusGeometry(0.3, 0.09, 6, 14), "#5a3426", [x + 1.3, 1.24, z - 6.5], { surf: SURF.couro, top: "#8a5a42" }), viga(2.4, 0.5, 0.8, [x + 14, 0.25, z - 6]), chato(box(2.1, 0.03, 0.56), "#2a2220", [x + 14, 0.5, z - 6]), pc(new THREE.TorusGeometry(0.62, 0.08, 6, 18), C.dark, [x + 11.4, 0.6, z - 8.2], { surf: SURF.madeira, top: C.darkT, r: [-0.3, 0, 0] }), ...[0, 1, 2].map((i) => viga(0.07, 1.2, 0.06, [x + 11.4, 0.6, z - 8.2], [-0.3, 0, i * 1.05])));
  add(S, p), lampG(S, x - 1, z - 4), lampG(S, x + 8, z + 5);
}
function falsa(S: Site) {
  const [x, z] = N.falsa, p: Geo[] = [];
  // a Liga cavou uma boca só pro investidor ver: tem lampião de ouro, tapete, e três metros de fundo
  paredao(S, x, z - 8, 22, 6.4, 9651, 2.4);
  p.push(chato(box(4, 3.8, 0.3), "#0e0a0a", [x, 1.9, z - 9]), ...[-1, 1].map((s) => wall(0.8, 4, 1, SURF.cantaria, "#b8b0a0", "#ece4d2", [x + s * 2.2, 2, z - 8.4], 0.05)), wall(5.8, 0.8, 1.1, SURF.cantaria, "#b8b0a0", "#ece4d2", [x, 4.3, z - 8.4], 0.05), ...[0, 1, 2, 3, 4, 5].map((i) => chato(box(0.4, 0.42, 0.06), MO, [x - 1.6 + i * 0.64, 4.3, z - 7.82], [0, 0, i === 3 ? 0.6 : 0], MOT)), pano(2, 0.04, 6.6, "#3e2a4a", [x, 0.05, z - 5], [0, 0, 0], "#6a4a78"));
  for (const s of [-1, 1]) { p.push(pau([x + s * 3.8, 1.1, z - 5.4], 2.2, 0.07, [0, 0, 0], MO, MOT), chato(new THREE.OctahedronGeometry(0.24), "#ffe08a", [x + s * 3.8, 2.4, z - 5.4], [0, 0, 0], "#fff8d8")); S.lamps.push([x + s * 3.8, 2.4, z - 5.4 + GZ]); }
  p.push(viga(5, 0.5, 2, [x + 10, 0.25, z + 3], [0, 0.2, 0], "#6a4a34", "#94704c"), ...[0, 1, 2].map((i) => mv([viga(0.5, 0.07, 0.5, [0, 0.46, 0]), viga(0.5, 0.6, 0.06, [0, 0.8, -0.22]), pau([0, 0.23, 0], 0.46, 0.06)], x + 8.6 + i * 1.3, z + 3 - i * 0.26, Math.PI, 0.5)).flat(), ...picareta(x - 6, z - 4, 0.3), ...barris(x - 9, z - 3, 2, 9652)); add(S, p); lascas(S, x - 8, z + 4, 2, 6, 9653);
}
function britador(S: Site, spin: Spin) {
  const [x, z] = N.britador, p: Geo[] = [];
  // a queixada: duas chapas dentadas que mastigam pedra, correia que sobe de um lado e funil do outro
  p.push(...[-1, 1].flatMap((a) => [-1, 1].map((b) => viga(0.6, 5, 0.6, [x + a * 2.6, 2.5, z - 9 + b * 1.6], [0, 0, a * 0.05], DM, DMT, a + b + 3))), viga(6.6, 0.5, 4, [x, 5, z - 9]), viga(6, 0.4, 0.5, [x, 2.4, z - 7.3])); for (const s of [-1, 1]) p.push(ferro(box(0.4, 3, 2.6), [x + s * 0.95, 3.4, z - 9], [0, 0, s * 0.28]), ...[0, 1, 2, 3].map((i) => ferro(new THREE.ConeGeometry(0.18, 0.4, 4), [x + s * (0.6 + i * 0.06), 2.4 + i * 0.62, z - 7.7], [0, 0, s * 1.6], "#8a8690", "#d0cad4")));
  p.push(pc(new THREE.CylinderGeometry(2.4, 0.9, 1.8, 4, 1, true).rotateY(0.785), FG, [x, 6.2, z - 9], { surf: SURF.ferro, top: FGT }), ...correia(S, [x + 13, 0.5, z - 4], [x + 2.4, 6.6, z - 9], 1.2, OR, ORT), ...monte(S, x + 14.6, z - 3.4, 2.2, 1.5, OR, ORT, 9661), ...monte(S, x - 6, z - 7, 2.8, 2, "#6a5c54", "#a8968a", 9662)); for (let i = -3; i <= 3; i++) S.block(x + i, z - 9 + GZ, 1.4);
  const volante = add(S, engrenagem(1.7, 0.3, [0, 0, 0]), x - 3.7, z - 7.2, 0); volante.position.y = 2.6, volante.userData.soft = true, spin.push({ obj: volante, speed: 0.7 });
  p.push(...ponto(x - 11, z + 4, 0.3), ...aviso(x + 6, z + 6, -0.2, "mao")); add(S, p), sombra(S, x, z - 8, 5, 0.75), lascas(S, x + 2, z - 4, 3, 10, 9663), lampG(S, x - 4.6, z + 6);
}
function coque(S: Site) {
  const [x, z] = N.coque, p: Geo[] = [], q: Geo[] = [];
  // cinco fornos de abóbada em bateria; três acesos. O fogo solto daqui é que virou lampião andando
  p.push(wall(23, 1.9, 5, SURF.tijolo, "#5e3428", TJ, [x, 0.95, z - 9.6], 0.06), wall(23.4, 0.3, 5.4, SURF.pedra, C.cut, C.cutT, [x, 1.95, z - 9.6], 0.05));
  for (let i = 0; i < 5; i++) { const X = x - 9 + i * 4.5, a = i !== 1 && i !== 4; p.push(pc(new THREE.SphereGeometry(2, 16, 7, 0, 6.283, 0, 1.571).scale(1, 0.86, 1), TJ, [X, 2, z - 9.6], { surf: SURF.tijolo, top: TJT }), drum(0.42, 0.36, 0.7, 10, SURF.tijolo, "#5e3428", TJT, [X, 3.5, z - 9.6]), chato(cyl(0.72, 0.72, 0.1, 14), "#140c0a", [X, 1, z - 7.08], [Math.PI / 2, 0, 0]), rubro(new THREE.TorusGeometry(0.78, 0.1, 5, 16), [X, 1, z - 7.02])); if (a) q.push(brasa(cyl(0.6, 0.6, 0.06, 14), [X, 0.94, z - 7], [Math.PI / 2, 0, 0], "#ff5a10", "#ffc040")), S.smokes.push([X, 4.4, z - 9.6 + GZ]), S.lamps.push([X, 1.2, z - 6 + GZ]); }
  p.push(...monte(S, x - 12, z + 5, 2.6, 1.7, CV, CVT, 9671), ...monte(S, x + 12, z + 5.4, 2.2, 1.4, CV, CVT, 9672), ...vagao(x + 7, z - 4.6, 1.57, "ferro"), ...mv([ferro(box(0.6, 0.1, 0.5), [0, 0.1, 0]), pau([0, 0.7, -0.4], 1.5, 0.03, [0.6, 0, 0])], x - 4, z - 4.8)); for (let i = -11; i <= 11; i += 2) S.block(x + i, z - 9.6 + GZ, 1.6);
  add(S, p), quente(S, q), sombra(S, x, z - 8, 8, 0.7);
}
function balanca(S: Site) {
  const [x, z] = N.balanca, p: Geo[] = [];
  // a balança grande: de um lado o minério, do outro o peso da Liga (oco) e o goblin que fecha a conta
  p.push(...[-1, 1].map((s) => tube([[x + s * 1.5, 0, z - 8], [x, 5.6, z - 8.4]], [0.2, 0.14], DM, DMT, 7)), viga(9.4, 0.3, 0.3, [x, 5.4, z - 8.2], [0, 0, 0.1], MO, MOT), chato(cyl(0.34, 0.34, 0.4, 14), MO, [x, 5.5, z - 8.1], [Math.PI / 2, 0, 0], MOT)); for (const s of [-1, 1]) { const y = 5.4 + s * 0.46, X = x + s * 4.4; for (let i = 0; i < 3; i++) p.push(tube([[X, y, z - 8.2], [X + Math.cos(i * 2.09) * 1.2, y - 3.4, z - 8.2 + Math.sin(i * 2.09) * 1.2]], [0.03, 0.03], FE, FET, 4)); p.push(ferro(cyl(1.4, 1.1, 0.24, 18), [X, y - 3.5, z - 8.2])); if (s < 0) for (let i = 0; i < 7; i++) p.push(matacao(X + Math.cos(i * 0.9) * 0.6, y - 3.1, z - 8.2 + Math.sin(i * 0.9) * 0.6, 0.42, 9680 + i, OR, ORT)); else p.push(ferro(cyl(0.5, 0.7, 1, 12), [X, y - 2.9, z - 8.2]), ferro(new THREE.TorusGeometry(0.2, 0.06, 5, 12), [X, y - 2.3, z - 8.2])); S.block(X, z - 8.2 + GZ, 0.9); }
  p.push(viga(1.8, 0.1, 0.8, [x + 7, 0.85, z + 5], [0, -0.2, 0]), viga(1.5, 0.8, 0.5, [x + 7, 0.4, z + 5], [0, -0.2, 0]), chato(box(0.5, 0.06, 0.36), "#f0e6cc", [x + 6.8, 0.94, z + 5]), ...[0, 1, 2, 3].map((i) => chato(cyl(0.1, 0.1, 0.05 + i * 0.05, 9), MO, [x + 7.4 + (i % 2) * 0.24, 0.96, z + 4.9 + Math.floor(i / 2) * 0.2], [0, 0, 0], MOT)), ...aviso(x - 8, z + 5, 0.3, "moeda", 1.7), ...sacos(x + 9.4, z + 4.6, 4, "#a88a5a"), ...bau(x + 5, z + 6.2, 0.4)); add(S, p), sombra(S, x, z - 8, 4.6, 0.6), barraco(S, x + 12, z - 6, -0.6, 0.9, 9681), lampG(S, x - 5, z + 6);
}
function escoras(S: Site) {
  const [x, z] = N.dormentes, p: Geo[] = [], r = rng(9691);
  // pilhas cruzadas de escora, serra de dois cabos, tacho de piche
  for (const [dx, dz, n] of [[-11, -7, 24], [-4, -9, 32], [4, -8, 20], [11, -7, 28], [-12, 6, 12]] as const) { if (no(x + dx, z + dz, 1.6)) continue; for (let i = 0; i < n; i++) { const y = Math.floor(i / 6), k = i % 6; p.push(viga(y % 2 ? 0.34 : 2.5, 0.24, y % 2 ? 2.5 : 0.34, y % 2 ? [x + dx - 1.05 + k * 0.42, 0.13 + y * 0.25, z + dz] : [x + dx, 0.13 + y * 0.25, z + dz - 1.05 + k * 0.42], [0, (r() - 0.5) * 0.05, 0], DM, DMT, i)); } sombra(S, x + dx, z + dz, 1.8, 0.6); }
  p.push(...[-0.8, 0.8].flatMap((d) => [pau([x + 8 + d, 0.5, z + 5.6], 1.3, 0.06, [0.6, 0, 0]), pau([x + 8 + d, 0.5, z + 5.6], 1.3, 0.06, [-0.6, 0, 0])]), pc(cyl(0.3, 0.32, 3, 12), "#5e4632", [x + 8, 1, z + 5.6], { surf: SURF.casca, top: "#c49a64", r: [0, 0, Math.PI / 2] }), ferro(box(0.05, 0.3, 2.2), [x + 8.4, 1.36, z + 5.6], [0, 0, 0], "#8a8690", "#dcd6e0"), ...cadinho(x + 2, z + 6.6, 0.8, 0.25), ...vagao(x - 6, z + 6, 1.2, "vazio"), ...vagao(x + 14, z, 0.2, "vazio", 1.2)); add(S, p), fogo(S, x + 2, z + 6.6, 0.6), lampG(S, x - 1, z - 5.4);
}
function alojamento(S: Site) {
  const [x, z] = N.alojamento, p: Geo[] = [];
  // os três barracões da Liga, um caído. Os goblins acharam o beliche alto demais e serraram as pernas
  for (const [dx, dz, k] of [[-9, -11, 0], [7, -11, 1]] as const) { p.push(...mv([wall(12, 2.6, 5, SURF.madeira, "#6a5038", "#94744e", [0, 1.3, 0], 0.04), wall(12.3, 0.4, 5.3, SURF.pedra, C.cut, C.cutT, [0, 0.2, 0], 0.05), ...roof({ w: 12, d: 5, rise: 1.7, y: 2.6, kind: "lasca", seed: 9701 + k, over: 0.4, gable: 0.4, sag: 0.2 }), ...[-4.4, -1.6, 1.6, 4.4].map((d, i) => chato(box(0.8, 0.8, 0.06), i % 3 ? "#1c1614" : "#e8a83c", [d, 1.6, 2.53], [0, 0, 0], i % 3 ? "#2a2220" : "#ffe08a")), chato(box(1, 1.9, 0.08), "#1a1210", [0, 0.95, 2.53]), chato(cyl(0.3, 0.3, 0.04, 14), "#f0e6cc", [0.9, 2.2, 2.56], [Math.PI / 2, 0, 0])], x + dx, z + dz)); for (let i = -6; i <= 6; i += 2) for (const j of [-1.2, 1.2]) S.block(x + dx + i, z + dz + j + GZ, 1.2); sombra(S, x + dx, z + dz, 6, 0.7); S.lamps.push([x + dx + 4.4, 1.6, z + dz + 3 + GZ]); }
  for (let i = 0; i < 5; i++) { const X = x - 12 + i * 5.4, Z = z + 6.4 + (i % 2) * 0.7; if (no(X, Z, 1.4)) continue; p.push(viga(2, 0.12, 0.9, [X, 0.24, Z], [0, 0.1 * i, 0]), pano(1.9, 0.12, 0.84, "#b8a884", [X, 0.36, Z], [0, 0.1 * i, 0], "#e0d4b0"), pano(0.4, 0.14, 0.6, "#e0d4b0", [X - 0.72, 0.46, Z], [0, 0.1 * i, 0], "#fff6dc"), pano(1.1, 0.06, 0.88, GB, [X + 0.4, 0.45, Z], [0, 0.1 * i, 0], GBT)); }
  p.push(...ponto(x + 15.4, z - 6, -0.4), viga(4.6, 0.1, 0.8, [x - 1, 0.7, z - 5.6]), ...[-2, 0, 2].map((d) => viga(0.12, 0.7, 0.7, [x - 1 + d, 0.35, z - 5.6])), ...[0, 1, 2, 3, 4, 5].map((i) => pote(x - 2.8 + i * 0.7, 0.75, z - 5.6, 0.5, "#8a5a3a", "#c08a5c"))); add(S, p);
}
function guindasteT(S: Site) {
  const [x, z] = N.guindaste, p: Geo[] = [], a: [number, number, number] = [x + 3, 0, z - 8];
  // o guindaste da Liga entortou erguendo a Broca. Ficou assim, com o caixote no ar e o feitor marcando a demora
  p.push(wall(5, 1, 4, SURF.cantaria, C.cut, C.cutT, [a[0], 0.5, a[2]], 0.06), tube([[a[0], 1, a[2]], [a[0] - 0.6, 5, a[2]], [a[0] - 2, 9, a[2]]], [0.42, 0.36, 0.28], FG, FGT, 9), tube([[a[0] - 1.9, 8.6, a[2]], [a[0] - 5, 10.4, a[2] + 0.6], [a[0] - 9.4, 9.4, a[2] + 1.4]], [0.26, 0.22, 0.14], FG, FGT, 8), tube([[a[0] + 2, 1.2, a[2]], [a[0] - 1.4, 7.4, a[2]]], [0.1, 0.1], FE, FET, 6), tube([[a[0] - 9.2, 9.3, a[2] + 1.4], [a[0] - 9.2, 4.4, a[2] + 1.4]], [0.04, 0.04], CV, CVT, 4), ferro(new THREE.TorusGeometry(0.26, 0.08, 5, 12, 4.4), [a[0] - 9.2, 4.2, a[2] + 1.4]), viga(2, 1.4, 1.4, [a[0] - 9.2, 3, a[2] + 1.4], [0.06, 0.5, 0.1], "#8a6a44", "#b89464"), ...engrenagem(0.9, 0.2, [a[0] + 1.6, 1.9, a[2] + 1.8]));
  p.push(...ponto(x + 9, z - 5, -0.2), ...aviso(x - 9, z - 2.6, 0.3, "mao"), ...lingotes(x - 11, z + 6, 14, 0.3), ...mv(caixas(9711), x + 10, z + 6, 0.5), pc(cyl(2.4, 2.4, 0.03, 18), "#3a2a24", [a[0] - 9.2, 0.03, a[2] + 1.4], { surf: SURF.terra, top: "#5a4438" })); add(S, p), sombra(S, a[0], a[2], 3.4, 0.7), lampG(S, x + 5, z + 5.6);
}
function ferrugem(S: Site) {
  const [x, z] = N.ferrugem, p: Geo[] = [], q: Geo[] = [], r = rng(9721);
  // chuva em cima de ferro velho por trinta anos: poças duras, cor de laranja, com casca
  for (const [dx, dz, R] of [[-7, -7, 4], [5, -8, 3.4], [11, 4, 2.6], [-11, 5, 2.4], [0, 7, 2.2]] as const) { // a poça é de beira torta e uma cor só; a casca por cima vem em lascas
    { const g = new THREE.CircleGeometry(R, 26).rotateX(-Math.PI / 2), a = g.attributes.position; for (let i = 1; i < a.count; i++) { const t = Math.atan2(a.getZ(i), a.getX(i)), k = 1 + Math.sin(t * 3 + dx) * 0.16 + Math.sin(t * 5 + dz) * 0.1; a.setXYZ(i, a.getX(i) * k, 0, a.getZ(i) * k * 0.8); } q.push(pc(g, "#5a3624", [x + dx, 0.05, z + dz], { tex: 0, top: "#7a4c30", vary: 0.1 })); for (let i = 0; i < R * 5; i++) { const t = r() * 6.28, d = R * r() * 0.78; q.push(pc(box(0.5 + r() * 0.7, 0.04, 0.4 + r() * 0.4, 0.02), i % 2 ? "#7a5236" : "#946a44", [x + dx + Math.cos(t) * d, 0.08, z + dz + Math.sin(t) * d * 0.75], { surf: SURF.rocha, top: i % 2 ? "#a07450" : "#b89064", r: [0, r() * 6, 0] })); } } for (let i = 0; i < 5; i++) { const a = r() * 6.28; p.push(matacao(x + dx + Math.cos(a) * R, 0.05, z + dz + Math.sin(a) * R, 0.36 + r() * 0.3, 9722 + i, FG, FGT)); } }
  p.push(...vagao(x - 6.6, z - 7, 0.6, "vazio", 0.9), ...cano([[x + 4, 1.9, z - 13], [x + 4.4, 1.8, z - 10.6], [x + 4.6, 0.7, z - 9.4]], 0.4), ...engrenagem(1.5, 0.3, [x - 12, 0.5, z - 3], [-1.1, 0.3, 0]), ...aviso(x + 9, z - 4, -0.2, "toupeira")); for (let i = 0; i < 4; i++) p.push(...monte(S, x - 5 + i * 5, z + 11.6 + (i % 2), 0.9, 0.55, "#8a4a2a", "#c07a48", 9730 + i)); mole(S, q), add(S, p);
}
function ponte(S: Site) {
  const [x, z] = N.ponte, p: Geo[] = [];
  // o viaduto de madeira passava por cima da estrada. Falta o meio, e a carreta de sexta ainda não foi avisada
  for (let i = 0; i < 11; i++) { const X = x - 17 + i * 3.4, meio = i === 5 || i === 6; if (!meio) { for (const s of [-1, 1]) p.push(pau([X, 2.2, z - 8 + s * 1], 4.5, 0.17, [s * 0.1, 0, 0])); p.push(viga(0.22, 0.26, 3, [X, 4.4, z - 8]), viga(0.12, 0.12, 3.4, [X, 2.2, z - 8], [0.7, 0, 0])); S.block(X, z - 8 + GZ, 0.5); } if (i < 10 && i !== 5 && i !== 6) for (const s of [-1, 1]) p.push(viga(3.44, 0.26, 0.22, [X + 1.7, 4.62, z - 8 + s * 0.8]), viga(3.44, 0.1, 0.1, [X + 1.7, 5.5, z - 8 + s * 1.15]), pau([X + 0.2, 5.15, z - 8 + s * 1.15], 0.8, 0.05)); if (!meio) for (let k = 0; k < 8; k++) if ((i * 5 + k * 3) % 11) p.push(viga(0.38, 0.1, 2.5, [X + k * 0.425, 4.8, z - 8], [0, ((k * 7) % 5) * 0.01 - 0.02, 0], "#6a4e36", "#947050", k)); }
  // o vagão pendurado na ponta, e o que caiu embaixo
  p.push(...mv(vagao(0, 0, 0, "vazio"), x + 5, z - 8, 1.57, 4.3, 0, 0).map((g) => g), viga(3, 0.24, 0.24, [x - 0.6, 3.4, z - 8.6], [0, 0, -0.9]), viga(3, 0.24, 0.24, [x + 1, 0.3, z - 6.6], [0, 0.6, 0.08]), viga(2.6, 0.1, 0.38, [x - 1.4, 3.7, z - 7.6], [0, 0, -0.7]), ...vagao(x + 1.6, z - 4.6, 0.8, "ferro", 1.3), ...mv(caixas(9741), x - 4, z - 4.4, 0.7), ...aviso(x + 13, z + 5, -0.3, "seta")); add(S, p), sombra(S, x - 8, z - 8, 6, 0.45), sombra(S, x + 11, z - 8, 5, 0.45), lampG(S, x - 9, z + 5);
}
function respiros(S: Site) {
  const [x, z] = N.respiros, p: Geo[] = [];
  // canos que levam ar pros poços: sai vento, sai morcego, e às vezes sai cantoria
  for (const [dx, dz, h] of [[-9, -7, 2.6], [-2, -9, 3.6], [6, -7, 2.9], [11, 3, 2.2], [-11, 5, 2]] as const) { if (no(x + dx, z + dz, 1.4)) continue; p.push(drum(1.3, 1.2, 0.7, 14, SURF.alvenaria, "#6e6258", "#a89a8a", [x + dx, 0, z + dz]), ...cano([[x + dx, 0.5, z + dz], [x + dx, h, z + dz], [x + dx + 0.2, h + 0.5, z + dz + 0.6], [x + dx + 0.3, h + 0.5, z + dz + 1.3]], 0.55), chato(cyl(0.86, 0.86, 0.05, 16), "#120c0c", [x + dx + 0.3, h + 0.62, z + dz + 1.78], [Math.PI / 2 - 0.35, 0, 0]), rubro(new THREE.CylinderGeometry(0.98, 0.56, 0.6, 16, 1, true), [x + dx + 0.3, h + 0.6, z + dz + 1.6], [Math.PI / 2 - 0.35, 0, 0])); S.block(x + dx, z + dz + GZ, 1.2), sombra(S, x + dx, z + dz, 2, 0.7); if (dz < -8) S.smokes.push([x + dx + 0.3, h + 0.8, z + dz + 2 + GZ]); }
  p.push(...aviso(x + 3, z + 6, 0, "mao"), ...ponto(x - 6, z + 6.6, 0.2)); add(S, p);
}
function ferramentaria(S: Site) {
  const [x, z] = N.ferramentaria, p: Geo[] = [];
  // telheiro comprido com a silhueta de cada ferramenta pintada na parede, e a multa de quem não devolve
  p.push(...telheiro(x - 1, z - 9, 14, 4, "lasca", 9751, 2.9), viga(13, 2.2, 0.16, [x - 1, 1.3, z - 10.6], [0, 0, 0], "#7a5a3e", "#a8845a")); for (let i = 0; i < 9; i++) p.push(chato(box(0.7, 0.9, 0.02), "#3a2a20", [x - 6.4 + i * 1.35, 1.5, z - 10.5], [0, 0, (i % 3) * 0.2 - 0.2]), ...(i % 3 === 1 ? [] : [ferro(box(0.5, 0.12, 0.08), [x - 6.4 + i * 1.35, 1.8, z - 10.42]), pau([x - 6.4 + i * 1.35, 1.4, z - 10.42], 0.8, 0.03)]));
  p.push(...mv([viga(3, 0.14, 1, [0, 0.86, 0]), ...[-1.3, 1.3].map((d) => viga(0.2, 0.8, 0.8, [d, 0.4, 0])), ferro(box(0.5, 0.3, 0.3), [-0.8, 1.06, 0]), ...engrenagem(0.3, 0.1, [0.5, 1, 0.1], [-1.4, 0, 0], false), ferro(box(0.9, 0.05, 0.12), [1, 0.96, 0.1], [0, 0.4, 0])], x - 2, z - 7.6), ...engrenagem(1.3, 0.24, [x + 10, 1.2, z - 7], [-0.2, -0.4, 0]), ...engrenagem(0.8, 0.2, [x + 12, 0.8, z - 6], [-0.3, 0.3, 0], false), ...mv(caixas(9752), x + 8, z + 6, 0.5), ...mv(caixas(9754), x - 9, z + 5.6, -0.3), ...ponto(x + 7, z - 9.6, -0.1), ...picareta(x - 9.4, z - 7, 0.2), ...picareta(x - 9.9, z - 6.8, 0.6)); add(S, p), sombra(S, x - 1, z - 9, 6, 0.6), lampG(S, x + 5, z - 5.4), lampG(S, x - 6, z + 5);
}
function fundicao(S: Site) {
  const [x, z] = N.fundicao, p: Geo[] = [], q: Geo[] = [];
  // alto-forno de tijolo, casa de vazamento e os moldes no chão. Parou no meio de uma corrida: o último ferro endureceu na calha
  p.push(drum(3.1, 2.5, 5.2, 18, SURF.tijolo, TJ, TJT, [x + 2, 0, z - 11], 4), drum(2.6, 1.7, 2.6, 18, SURF.tijolo, "#5e3428", TJ, [x + 2, 5.2, z - 11], 2), chato(cyl(1.6, 1.6, 0.06, 16), "#140c0a", [x + 2, 7.82, z - 11]), ...[1.2, 3, 4.8].map((y) => rubro(new THREE.TorusGeometry(3.05 - y * 0.1, 0.09, 5, 22), [x + 2, y, z - 11], [Math.PI / 2, 0, 0])), chato(cyl(0.8, 0.8, 0.1, 14), "#140c0a", [x + 2, 0.9, z - 7.95], [Math.PI / 2, 0, 0]), ...cano([[x + 5, 3, z - 11], [x + 8, 3.4, z - 11], [x + 8.6, 1, z - 10.6]], 0.36), ...chamine(S, x - 6, z - 12, 11, 1.2, false)); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) S.block(x + 2 + i, z - 11 + j + GZ, 0.8);
  p.push(ferro(box(0.6, 0.12, 3.4), [x + 2, 0.08, z - 6.2]), ...Array.from({ length: 8 }, (_, i) => mv([ferro(box(0.24, 0.1, 1.9), [0, 0.06, 0]), pc(box(0.7, 0.08, 2.1), "#4a3830", [0, 0.02, 0], { surf: SURF.terra, top: "#6a5044" })], x - 2.6 + i * 1.3, z - 3.6, 0)).flat(), ...cadinho(x + 10, z - 5.4, 1.1), ...cadinho(x - 10, z - 5, 0.9), ...lingotes(x + 10, z + 6, 24, 0.2), ...monte(S, x - 12, z + 5, 2.2, 1.4, CV, CVT, 9761)); q.push(brasa(box(0.9, 0.24, 0.08), [x + 2, 0.5, z - 7.88], [0, 0, 0], "#8a2a10", "#d85a20")); add(S, p), quente(S, q), sombra(S, x + 2, z - 10, 5, 0.8);
}
function terracos(S: Site) {
  const [x, z] = N.terracos, p: Geo[] = [];
  // a cava em degraus: no pé de cada um, o guindaste que descia o bloco e o número do degrau
  guindaste(S, x - 14, z + 2, 0.4, 6, 1.1), p.push(...correia(S, [x + 15, 0.5, z + 3], [x + 9, 4, z - 8], 1.1, OR, ORT), ...monte(S, x + 15.6, z + 4.4, 2, 1.3, OR, ORT, 9771), ...vagao(x + 7, z + 7, 1.4, "ferro"), ...vagao(x - 7, z + 7.6, 1.8, "ferro"), ...aviso(x - 10, z - 5, 0.3, "seta"), ...picareta(x + 4, z + 6.4, 0.4)); for (let i = 0; i < 8; i++) { const X = x - 10 + i * 3; if (!no(X, z - 9, 1)) p.push(matacao(X, 0.1, z - 8 - (i % 3), 0.7 + (i % 3) * 0.3, 9772 + i, "#6a4e42", "#a8846c")); } add(S, p), lascas(S, x - 2, z + 5, 4, 12, 9773), lampG(S, x + 11, z + 6), lampG(S, x - 9, z + 5);
}
function fole(S: Site) {
  const [x, z] = N.fole, p: Geo[] = [], q: Geo[] = [], prega = (i: number) => 1 + (i % 2) * 0.12;
  // o fole do tamanho de uma casa, de couro remendado; quem pula em cima é o turno da tarde. O bico sopra num canal de brasa
  p.push(viga(9, 0.4, 6, [x - 2, 0.6, z - 9.6], [0, 0, 0], DM, DMT), viga(9, 0.4, 6, [x - 2, 3.9, z - 9.6], [0, 0, 0.16], DM, DMT)); for (let i = 0; i < 6; i++) p.push(pc(box(8.2 * prega(i) * 0.94, 0.52, 5.2 * prega(i), 0.2), i % 2 ? "#6a4030" : "#4e2e24", [x - 2, 1.1 + i * 0.5, z - 9.6], { surf: SURF.couro, top: i % 2 ? "#9a6448" : "#6e4434", r: [0, 0, 0.024 * i] })); p.push(pano(1.4, 1.1, 0.06, GB, [x - 4, 2.2, z - 6.66], [0, 0, 0.2], GBT), pano(1, 0.8, 0.06, "#c8a04a", [x - 0.4, 2.8, z - 6.62], [0, 0, -0.2], "#f0cc7a"), ferro(new THREE.CylinderGeometry(0.3, 1, 3, 12), [x + 4.2, 1.9, z - 9.6], [0, 0, -Math.PI / 2]), viga(0.4, 5.6, 0.4, [x - 7, 2.8, z - 9.6]), viga(8, 0.34, 0.34, [x - 4, 5.6, z - 9.6], [0, 0, 0.1])); for (let i = -6; i <= 3; i++) for (let j = -3; j <= 3; j += 2) S.block(x + i, z - 9.6 + j + GZ, 1);
  for (let i = 0; i < 6; i++) { p.push(...[-1, 1].map((s) => wall(1.3, 0.6, 0.4, SURF.tijolo, "#5e3428", TJ, [x + 6.6 + i * 1.3, 0.3, z - 9.6 + s * 0.85], 0.05))), q.push(brasa(box(1.3, 0.1, 1.3), [x + 6.6 + i * 1.3, 0.2, z - 9.6], [0, 0, 0], i % 2 ? "#dc500c" : "#c43c08", i % 2 ? "#ffa238" : "#f07a1e")); } S.lamps.push([x + 9, 1, z - 8 + GZ]);
  p.push(...ponto(x - 9, z - 4.6, 0.3), ...monte(S, x + 11, z + 5, 2.2, 1.4, CV, CVT, 9781), ...aviso(x + 5, z + 6, 0, "relogio")); add(S, p), quente(S, q), sombra(S, x - 2, z - 9, 6, 0.8), fogo(S, x + 14.6, z - 9.6, 1);
}
function sucata(S: Site) {
  const [x, z] = N.sucata, p: Geo[] = [], r = rng(9791);
  // pilha de máquina morta, e no meio um golem pela metade: só falta a perna, e o goblin que lembrava como se faz
  p.push(...monte(S, x - 10, z - 8, 4, 3, FG, FGT, 9792), ...monte(S, x + 10, z - 8, 4.4, 3.4, "#54484a", "#8a7c80", 9793)); for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, X = x + s * (7 + r() * 6), Z = z - 9 + r() * 5, y = 0.6 + r() * 2.2; p.push(...(i % 3 ? [ferro(box(1 + r(), 0.1, 0.8), [X, y, Z], [r() * 2, r() * 6, r()], i % 2 ? FG : FE, i % 2 ? FGT : FET)] : engrenagem(0.5 + r() * 0.5, 0.16, [X, y, Z], [r(), r() * 3, 0]))); }
  p.push(...mv([ferro(box(1.9, 1.9, 1.3, 0.2), [0, 2.4, 0], [0, 0, 0], "#6a4a3c", "#a87a60"), ferro(cyl(0.5, 0.62, 0.7, 12), [0, 3.7, 0], [0, 0, 0], "#6a4a3c", "#a87a60"), ...[-0.2, 0.2].map((d) => chato(box(0.16, 0.1, 0.04), "#2a2024", [d, 3.76, 0.6])), ferro(box(0.6, 1.5, 0.6, 0.1), [-0.55, 0.75, 0]), ferro(cyl(0.3, 0.36, 1.7, 9), [-1.4, 2.2, 0], [0, 0, -0.2]), ferro(box(0.8, 0.8, 0.8, 0.12), [-1.6, 1.1, 0]), pau([0.6, 0.8, 0], 1.6, 0.12), pau([1.6, 1.2, 0.6], 2.6, 0.06, [0.2, 0, 0.3])], x, z - 8), ...aviso(x + 4, z - 5, -0.1, "mao"), ...lingotes(x - 11, z + 6, 10, 0.2), ...mv(caixas(9794), x + 11, z + 6, 0.8)); S.block(x, z - 8 + GZ, 1.4); add(S, p), sombra(S, x, z - 8, 2.4, 0.7), lampG(S, x - 4, z - 5);
}
function veio(S: Site) {
  const [x, z] = N.veio, p: Geo[] = [], q: Geo[] = [], r = rng(9801);
  // a parede aberta com o veio à mostra: listra de ferro e, no meio dela, um fio de ouro da grossura de um dedo
  paredao(S, x, z - 8, 28, 6, 9802); for (let i = 0; i < 22; i++) { const u = i / 21, X = x - 12 + u * 24, y = 1.5 + Math.sin(u * 7) * 0.7 + u; p.push(matacao(X, y, z - 6.9 - Math.abs(u - 0.5) * 1.6, [0.7, 0.34 + r() * 0.2, 0.44], 9803 + i, FG, "#d88a5c")); if (i % 2) q.push(chato(new THREE.OctahedronGeometry(0.16 + r() * 0.12), "#e8b83c", [X, y + 0.24, z - 6.3 - Math.abs(u - 0.5) * 1.6], [r(), r(), 0], "#fff0a0")); }
  p.push(...[-1, 1].map((s) => pau([x + 6 + s * 1.6, 1.7, z - 5], 3.4, 0.09)), viga(4, 0.12, 1, [x + 6, 2.6, z - 5.1]), ...[0, 1, 2, 3, 4].map((i) => viga(0.6, 0.06, 0.08, [x + 8.2, 0.4 + i * 0.5, z - 4.6 - i * 0.06])), ...picareta(x + 6, z - 4.2, 0.2), ...bau(x - 8, z + 5.6, 0.4), ...sacos(x - 6, z + 6, 3, "#a88a5a"), ...vagao(x + 10, z + 6, 1.4, "ferro")); add(S, p), mole(S, q), lampG(S, x - 4, z - 4), lampG(S, x + 11, z - 3);
}
function torre(S: Site) {
  const [x, z] = N.torre, p: Geo[] = [];
  // a torre mais alta da mina, e a casa da máquina com o livro de ponto: dois feitores, dois livros, duas contas
  p.push(...torrePoco(S, x - 1, z - 9, 12), wall(5.4, 3, 4, SURF.tijolo, TJ, TJT, [x + 10, 1.5, z - 9], 0.05), ...roof({ w: 5.6, d: 4.2, rise: 1.6, y: 3, kind: "ardosia", seed: 9811, over: 0.3, gable: 0.3 }).map((g) => g.translate(x + 10, 0, z - 9)), chato(box(1.6, 1.6, 0.06), "#1a1212", [x + 10, 1.4, z - 6.97]), drum(1.9, 1.9, 0.6, 16, SURF.alvenaria, "#6e6258", "#a89a8a", [x - 1, 0, z - 9]), chato(cyl(1.5, 1.5, 0.05, 16), "#0c0808", [x - 1, 0.62, z - 9])); for (let i = -2; i <= 2; i++) for (const j of [-1, 1]) S.block(x + 10 + i, z - 9 + j + GZ, 1); S.block(x - 1, z - 9 + GZ, 1.8);
  for (const s of [-1, 1]) p.push(...mv([viga(0.9, 0.08, 0.6, [0, 1.05, 0], [0.3, 0, 0]), pau([0, 0.5, 0], 1, 0.06), chato(box(0.7, 0.06, 0.44), "#f0e6cc", [0, 1.13, 0], [0.3, 0, 0])], x - 9 + s * 1.2, z + 5, 0.2)); p.push(...ponto(x + 5, z - 6, 0), ...vagao(x + 11, z + 6, 0.8, "vazio")); add(S, p), sombra(S, x + 10, z - 9, 3.6, 0.7), lampG(S, x + 6, z + 5);
}
function ninhada(S: Site) {
  const [x, z] = N.ninhada, p: Geo[] = [], q: Geo[] = [];
  // ninho feito de barra de ferro torcida, em volta de seis ovos. Dois já abriram
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, R = 4.4 + (i % 3) * 0.3; if (Math.sin(a) > 0.86) continue; p.push(rubro(box(2, 0.14, 0.14), [x + Math.cos(a) * R, 0.25 + (i % 4) * 0.2, z - 8 + Math.sin(a) * R * 0.75], [((i * 7) % 5) * 0.08 - 0.16, -a + Math.PI / 2, ((i * 3) % 5) * 0.1 - 0.2])); }
  for (const [dx, dz, k, ab] of [[-1.7, -1, 1, 0], [0.2, -1.6, 1.2, 0], [1.9, -0.8, 0.95, 1], [-0.6, 0.6, 0.9, 1], [1.2, 0.7, 1, 0], [-2.4, 0.6, 0.8, 0]] as const) ovo(p, q, x + dx, z - 8 + dz, k, !!ab, 9821 + Math.round(dx * 10)); for (let i = -2; i <= 2; i++) S.block(x + i, z - 8.4 + GZ, 0.8);
  for (let i = 0; i < 12; i++) { const a = i * 0.9, d = 7 + (i % 4) * 2, X = x + Math.cos(a) * d, Z = z - 2 + Math.sin(a) * d * 0.6; if (!no(X, Z, 0.9)) p.push(matacao(X, 0.05, Z, 0.4 + (i % 3) * 0.24, 9830 + i, CV, CVT)); } p.push(...aviso(x + 9, z + 5, -0.3, "dragao", 1.7), ...vagao(x - 10, z + 5, 0.6, "vazio", 1.2)); add(S, p), quente(S, q), sombra(S, x, z - 8, 5, 0.8), S.lamps.push([x, 1.4, z - 7 + GZ]);
}
function rampa(S: Site) {
  const [x, z] = N.trilhoalto, p: Geo[] = [];
  // a rampa sobe em curva e acaba no ar. No fim tem uma placa, e embaixo o monte de quem não leu
  for (let i = 0; i < 9; i++) { const a = -0.5 + i * 0.2, X = x - 14 + i * 2.9, Z = z - 9 + Math.cos(a * 1.6) * 1.4 - 1, y = 1 + i * 0.5; for (const s of [-1, 1]) p.push(pau([X, y / 2, Z + s * 0.8], y, 0.13, [s * 0.08, 0, 0]), viga(2.96, 0.22, 0.18, [X + 1.45, y + 0.28, Z + s * 0.6], [0, 0, 0.17])); for (let k = 0; k < 7; k++) p.push(viga(0.38, 0.1, 2.1, [X + k * 0.42, y + 0.42 + k * 0.072, Z], [0, 0, 0.17], "#6a4e36", "#947050", k)); if (y > 1.9) p.push(viga(0.12, 0.12, 2, [X, y * 0.5, Z], [0.8, 0, 0])); S.block(X, Z + GZ, 0.8), sombra(S, X, Z, 1.6, 0.35); }
  p.push(...mv(aviso(0, 0, 0, "mao", 1.3), x + 11.6, z - 9.4, 0, 5.6), ...vagao(x + 14, z - 4.6, 0.4, "ferro", 1.4), ...vagao(x + 12, z - 3.8, 1.8, "vazio", 2.6), ...vagao(x + 15, z - 2.6, 1, "vazio", 0.6), viga(1.8, 0.1, 0.38, [x + 11, 0.1, z - 3], [0, 0.6, 0.1]), ...ponto(x - 9, z + 5.6, 0.2)); add(S, p), lampG(S, x + 4, z + 5);
}
function cinzeiro(S: Site) {
  const [x, z] = N.cinzeiro, p: Geo[] = [], q: Geo[] = [], r = rng(9841);
  // onde os filhotes trocam a casca: dunas de cinza, e as mudas inteiras largadas, como roupa de quem cresceu
  for (const [dx, dz, R, h] of [[-9, -8, 4.6, 1.9], [3, -10, 5.4, 2.4], [12, -6, 3.6, 1.5], [-12, 6, 2.6, 1], [11, 7, 2.4, 0.9]] as const) p.push(...monte(S, x + dx, z + dz, R, h, "#6e6664", "#b4aaa4", 9842 + dx)); for (const [dx, dz, ry] of [[-4, -4.6, 0.4], [7, -4, -0.6]] as const) { for (let i = 0; i < 6; i++) p.push(pc(new THREE.TorusGeometry(0.62 - Math.abs(i - 2) * 0.09, 0.09, 5, 12, 3.3), "#4a4446", [x + dx + Math.cos(ry) * (i - 2.5) * 0.62, 0.1, z + dz - Math.sin(ry) * (i - 2.5) * 0.62], { surf: SURF.couro, top: "#8a8084", r: [0, ry + Math.PI / 2, 0] })); p.push(pc(new THREE.ConeGeometry(0.36, 0.9, 7), "#4a4446", [x + dx + Math.cos(ry) * 2.3, 0.3, z + dz - Math.sin(ry) * 2.3], { surf: SURF.couro, top: "#8a8084", r: [0, ry, -Math.PI / 2] })); }
  for (let i = 0; i < 9; i++) { const X = x + (r() - 0.5) * 26, Z = z + (r() - 0.5) * 16; if (!no(X, Z, 0.6)) q.push(brasa(box(0.3 + r() * 0.3, 0.05, 0.12), [X, 0.05, Z], [0, r() * 3, 0])); } p.push(placed(deadTree(2), [x - 3, 0, z - 11], 1.3)); S.block(x - 3, z - 11 + GZ, 0.4); p.push(...aviso(x - 8, z + 7, 0.3, "dragao")); add(S, p), quente(S, q), S.smokes.push([x + 3, 2.6, z - 10 + GZ]);
}
function escoria(S: Site) {
  const [x, z] = N.escoria, p: Geo[] = [], q: Geo[] = [], r = rng(9851);
  // o ferro derretido vaza do fundo da mina e escorre aqui fora, atrás das pedras: ainda anda, bem devagar
  for (let i = 0; i < 16; i++) { const X = x - 17 + i * 2.2, Z = z - 9 + Math.sin(i * 0.55) * 1.7; q.push(brasa(box(2.7, 0.1, 2.2, 0.04), [X, 0.09, Z], [0, Math.cos(i * 0.55) * -0.4, 0], i % 3 ? "#c83c08" : "#e05a0e", i % 3 ? "#ee7a1c" : "#ffa238")); for (let k = 0; k < 2; k++) q.push(pc(box(0.7 + r() * 0.5, 0.06, 0.5 + r() * 0.4, 0.03), "#241a18", [X + (r() - 0.5) * 1.6, 0.17, Z + (r() - 0.5) * 1.4], { surf: SURF.rocha, top: "#4a3a34", r: [0, r() * 3, 0] })); for (const s of [-1, 1]) p.push(matacao(X, 0.1, Z + s * 1.7, [0.9, 0.5 + r() * 0.5, 0.7], 9852 + i * 2 + s, CV, CVT)); S.block(X, Z + GZ, 1.5); if (i % 4 === 1) S.lamps.push([X, 1, Z + 1 + GZ]); }
  p.push(...cadinho(x - 11, z + 5, 1.1), ...cano([[x - 14, 2.6, z - 14], [x - 14, 2.4, z - 11.6], [x - 14, 1, z - 10.6]], 0.6), ...ponto(x + 13, z + 5, -0.3), ...aviso(x + 6, z - 4.6, 0, "mao"), ...lingotes(x + 10, z + 6.4, 8, 0.4)); add(S, p), quente(S, q), S.smokes.push([x - 6, 1, z - 9 + GZ], [x + 9, 1, z - 9 + GZ]);
}
function turno(S: Site) {
  const [x, z] = N.turno, p: Geo[] = [];
  // o salão: oito colunas de ferro, cobertura de chapa, mesa comprida e a ata pregada na parede, com emendas
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { p.push(rubro(box(0.3, 3.6 + (s < 0 ? 0.9 : 0), 0.3), [x - 9 + i * 6, 1.8 + (s < 0 ? 0.45 : 0), z - 10 + (s > 0 ? 5 : 0)])); S.block(x - 9 + i * 6, z - 10 + (s > 0 ? 5 : 0) + GZ, 0.4); } for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) p.push(ferro(box(2.5, 0.07, 2.2), [x - 8.8 + i * 2.5, 4.6 - j * 0.36 + (i % 2) * 0.05, z - 9.9 + j * 2], [0.18, 0, ((i * 5) % 3) * 0.02], (i + j) % 3 ? FG : FE, (i + j) % 3 ? FGT : FET));
  p.push(viga(17, 2.6, 0.2, [x, 1.4, z - 11.4], [0, 0, 0], "#6a4a34", "#94704c"), ...Array.from({ length: 14 }, (_, i) => pano(0.6, 0.8, 0.03, i % 6 === 4 ? "#c23a24" : "#efe4c8", [x - 7 + i * 1.08, 1.7 + (i % 3) * 0.24, z - 11.26], [0, 0, ((i * 7) % 5) * 0.05 - 0.1], "#fff8e4")), viga(8, 0.14, 1.1, [x, 0.8, z - 8.4]), ...[-3.4, 0, 3.4].map((d) => viga(0.2, 0.8, 0.9, [x + d, 0.4, z - 8.4])), ...[0, 1, 2, 3, 4].map((i) => pote(x - 3 + i * 1.5, 0.87, z - 8.4, 0.6, "#8a5a3a", "#c08a5c")), pau([x, 1.05, z - 8.2], 0.4, 0.06, [0, 0, 1.4]), chato(cyl(0.12, 0.12, 0.28, 9), "#5a3422", [x + 0.3, 1.02, z - 8.2], [Math.PI / 2, 0, 0], "#8a5638"));
  for (let i = 0; i < 6; i++) { const X = x - 11 + i * 4.6; if (!no(X, z + 7.4, 1.2)) p.push(viga(3, 0.26, 0.5, [X, 0.2, z + 7.4], [0, (i % 3) * 0.1 - 0.1, 0], DM, DMT, i)); } p.push(...ponto(x + 12.4, z - 8, -0.2), ...aviso(x - 12.6, z - 5, 0.3, "relogio", 1.8), ...barris(x + 12, z - 3.6, 3, 9861)); add(S, p), sombra(S, x, z - 9, 8, 0.7); for (const s of [-1, 1]) lampG(S, x + s * 6, z - 6, 1.2); fogo(S, x - 14, z + 2, 0.9);
}
function soltos(S: Site) {
  // miudezas entre um lugar e outro: acampamento de quem fugiu, toco de escora, cerca da Liga
  const q: Geo[] = []; barraca(S, 60, 306, 0.5, "#8a5a44", "#c08a6c"), fogo(S, 64, 309, 0.7), barraca(S, 300, 104, -0.7, "#8a5a44", "#c08a6c");
  for (const [x, z] of [[246, 206], [60, 190], [-30, 260], [-120, 230], [300, 20], [130, 6], [-200, 260], [-180, 110], [26, 80], [200, -40]] as const) for (let i = 0; i < 4; i++) { const X = x + Math.cos(i * 2.4) * (2 + i), Z = z + Math.sin(i * 2.4) * (2 + i); if (!no(X, Z, 1)) q.push(toco(X, Z, 0.9 + (i % 3) * 0.2, i + 2)); }
  cerca(q, S, [[278, 330], [290, 342], [300, 344]], 9901, 0.3), cerca(q, S, [[130, 300], [124, 290], [110, 286]], 9902, 0.35); add(S, q);
}
export function* ferrovaleLugares(S: Site, spin: Spin): Generator<void> {
  for (const f of [lavra, refugo, barragem, polvora, desvio, falsa, britador, coque, balanca, escoras, alojamento, guindasteT, ferrugem, ponte, respiros, ferramentaria, fundicao, terracos, fole, sucata, veio, torre, ninhada, rampa, cinzeiro, escoria, turno, soltos]) f(S, spin), yield;
}

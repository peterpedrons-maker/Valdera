import * as THREE from "three";
import { DETAIL } from "./detail";
import { C, drum, pc, roof, wall, windowAt } from "./kit";
import { SURF } from "./surface";
import { crateGeo, lampPostGeo, rng } from "./props";
import { boulder, placed, tube } from "./flora";
import { type Site, box, carroca, cyl, lathe, poleiro, pot, smooth } from "./village";
import { add, bandeira, caixas, cerca, fogo, mv, palicada, pau, pedra, placa, sombra, usaMapa, viga, vigia } from "./estrada-marcos";
import { barris, matacao, poco, sacos } from "./obras";
import { FIM_G, GZ, NOVOS_G as N, ferroX, noCaminho } from "../sim/data/ferrovale";
import { ferrovaleLugares } from "./ferrovale-lugares";
import { CV, CVT, DM, DMT, FE, FET, FG, FGT, GB, GBT, MO, MOT, TJ, TJT, type Geo, aviso, barraco, brasa, cadinho, cano, carreta, chamine, chato, comecaBrasa, engrenagem, ferro, lampG, lingotes, mole, monte, muroT, pano, picareta, ponto, pote, quente, rubro, torrePoco, vagao } from "./ferrovale-pecas";
import type { WorldBuild } from "./world";

// Cidade, vilarejo e os lugares grandes das Minas de Ferrovale (história em sim/data/ferrovale.ts). Posições em z local. Os lugares de
// caça ficam em ferrovale-lugares.ts. Vermelho de tijolo e latão são da Liga; verde e amarelo, dos goblins.
const LIGA = "#8a2a24", LIGAT = "#c04a3a";
const poste = (S: Site, x: number, lz: number) => { add(S, [placed(lampPostGeo(), [0, 0, 0])], x, lz), S.lamps.push([x, 2.6, lz + GZ]), sombra(S, x, lz, 0.7); };

// a Broca: cone de aço em rosca, corpo de caldeira, esteira. Aqui vai a número dois, que nunca saiu do caixote
export function brocaPeca(k: number): Geo[] {
  const q: Geo[] = [];
  for (let i = 0; i < 6; i++) q.push(ferro(cyl(0.9 - i * 0.14, 1.04 - i * 0.14, 0.42, 14), [0, 0, 1.2 + i * 0.42], [Math.PI / 2, 0, 0], i % 2 ? "#6a666e" : "#807a84", i % 2 ? "#a8a2ac" : "#d0cad4"), ferro(new THREE.TorusGeometry(1.02 - i * 0.14, 0.07, 5, 18), [0, 0, 1.08 + i * 0.42], [0, 0.16, 0], "#8a8690", "#dcd6e0"));
  q.push(ferro(new THREE.ConeGeometry(0.2, 0.6, 10), [0, 0, 3.9], [Math.PI / 2, 0, 0], "#8a8690", "#e4dee8"), ferro(cyl(1.15, 1.15, 2.2, 16), [0, 0, 0], [Math.PI / 2, 0, 0], LIGA, LIGAT), ...[-0.9, 0, 0.9].map((z) => ferro(new THREE.TorusGeometry(1.17, 0.07, 6, 20), [0, 0, z], [0, 0, 0], MO, MOT)));
  return q.map((g) => g.scale(k, k, k));
}

// ------------------------------------------------------------------ Bocaferro: a cidade que a Liga ergueu do lado de fora do portão
function bocaferro(S: Site) {
  let p: Geo[] = []; const r = rng(9101);
  const solta = () => { add(S, p); p = []; };
  // o arco da Liga por cima da estrada, na chegada: letras de latão, uma caída
  const ax = ferroX(352);
  for (const s of [-1, 1]) { p.push(wall(1.7, 5.4, 1.7, SURF.tijolo, TJ, TJT, [ax + s * 4.6, 2.7, 352], 0.05), wall(2.1, 0.4, 2.1, SURF.pedra, C.cut, C.cutT, [ax + s * 4.6, 5.5, 352], 0.05), wall(2.1, 0.7, 2.1, SURF.pedra, C.cut, C.cutT, [ax + s * 4.6, 0.35, 352], 0.05)); S.block(ax + s * 4.6, 352 + GZ, 1.1), sombra(S, ax + s * 4.6, 352, 2.2, 0.75); S.lamps.push([ax + s * 4.6, 6.2, 352 + GZ]); }
  p.push(ferro(new THREE.TorusGeometry(4.6, 0.12, 6, 26, Math.PI).scale(1, 0.42, 1), [ax, 5.7, 352]), ferro(new THREE.TorusGeometry(4.6, 0.09, 6, 26, Math.PI).scale(1, 0.24, 1), [ax, 5.7, 352]), ferro(box(9.4, 0.16, 0.2), [ax, 5.76, 352]));
  for (let i = 0; i < 9; i++) if (i !== 6) p.push(chato(box(0.34, 0.5, 0.08), MO, [ax - 2.9 + i * 0.72, 6.35 + Math.sin(((i + 0.5) / 9) * 3.14) * 0.62, 352.12], [0, 0, (4 - i) * 0.06], MOT)); p.push(chato(box(0.34, 0.5, 0.08), MO, [ax + 2.9, 0.06, 353.6], [Math.PI / 2, 0, 0.5], MOT));
  p.push(...muroT(S, [ax - 6.4, 352], [ax - 28, 352], 2.1), ...muroT(S, [ax + 6.4, 352], [ax + 28, 352], 2.1)); solta();
  // o caixote no meio da praça: "Broca nº 2, não abrir". Alguém arrancou duas tábuas pra olhar, e depois pregou uma corrente
  const cx = 223, cz = 319.6;
  p.push(viga(5.4, 0.3, 3.6, [cx, 0.15, cz], [0, 0, 0], DM, DMT));
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) if (!(s > 0 && (i === 6 || i === 7))) p.push(viga(0.56, 3, 0.1, [cx - 2.4 + i * 0.6, 1.75, cz + s * 1.6], [0, 0, 0], "#8a6a44", "#b89464", i));
  for (let i = 0; i < 5; i++) p.push(viga(0.1, 3, 0.6, [cx - 2.65, 1.75, cz - 1.25 + i * 0.62], [0, 0, 0], "#8a6a44", "#b89464", i)); for (let i = 0; i < 6; i++) p.push(viga(5.5, 0.1, 0.58, [cx, 3.3, cz - 1.45 + i * 0.58], [0, 0, 0], "#8a6a44", "#b89464", i + 9));
  for (const y of [0.6, 2.8]) p.push(viga(5.6, 0.24, 0.1, [cx, y, cz + 1.7], [0, 0, 0], "#6a4e34", "#94704c")); for (const s of [-1, 1]) p.push(viga(0.24, 3, 0.12, [cx + s * 2.6, 1.75, cz + 1.7], [0, 0, 0], "#6a4e34", "#94704c"), tube([[cx + s * 2.8, 2.9, cz + 1.76], [cx, 1.5, cz + 1.95], [cx - s * 2.8, 0.5, cz + 1.76]], [0.06, 0.06, 0.06], FE, FET, 6, 0, DETAIL.metal));
  p.push(...mv(brocaPeca(0.92), cx + 0.55, cz, Math.PI / 2, 1.7), ...aviso(cx - 4, cz + 2.4, 0.3, "mao", 1.4)); sombra(S, cx, cz, 4, 0.7); solta();
  // escritório da Liga: guichê fechado, e o banco comprido de quem espera a indenização (tem travesseiro)
  const ex = 192.6, ez = 322;
  p.push(wall(7, 4.4, 4.6, SURF.tijolo, TJ, TJT, [ex, 2.2, ez - 1.4], 0.05), wall(7.4, 0.5, 5, SURF.pedra, C.cut, C.cutT, [ex, 0.25, ez - 1.4], 0.05), ...roof({ w: 7.2, d: 4.8, rise: 2.1, y: 4.4, kind: "ardosia", seed: 9102, over: 0.4, gable: 0.3 }).map((g) => g.translate(ex, 0, ez - 1.4)));
  p.push(...windowAt(ex - 2.2, 1.7, ez + 0.92, { shutter: null, w: 0.8, h: 1.2 }), chato(box(1.7, 1.2, 0.06), "#1c1614", [ex + 1.2, 1.7, ez + 0.94]), ...[0, 1, 2, 3, 4].map((i) => ferro(cyl(0.035, 0.035, 1.2, 6), [ex + 0.52 + i * 0.34, 1.7, ez + 1])), viga(2, 0.12, 0.5, [ex + 1.2, 1.04, ez + 1.1]), chato(box(0.9, 0.3, 0.03), "#f0e6cc", [ex + 1.2, 2.55, ez + 0.98], [0, 0, 0.04]), chato(box(4.2, 0.5, 0.08), LIGA, [ex, 3.6, ez + 0.96], [0, 0, 0], LIGAT), ...[0, 1, 2, 3, 4, 5].map((i) => chato(box(0.3, 0.26, 0.04), MO, [ex - 1.5 + i * 0.6, 3.6, ez + 1.02], [0, 0, 0], MOT)));
  p.push(viga(4.4, 0.1, 0.5, [ex, 0.5, ez + 3.2]), ...[-2, 0, 2].map((d) => viga(0.12, 0.46, 0.44, [ex + d, 0.24, ez + 3.2])), pano(0.7, 0.18, 0.42, "#d8ccb4", [ex - 1.7, 0.64, ez + 3.2], [0, 0.1, 0], "#fff6e0"), pano(1.7, 0.08, 0.5, "#4a5a7a", [ex - 0.4, 0.58, ez + 3.24], [0, 0.04, 0], "#7a8ab0"), pot("#8a5a3a", [ex + 1.9, 0.55, ez + 3.2], 0.5)); sombra(S, ex, ez - 1, 4.6, 0.7);
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 0; j++) S.block(ex + i, ez + j + GZ, 0.5); S.lamps.push([ex, 3, ez + 1.6 + GZ]); solta();
  // armazém de minério vazio, chaminé fria e a caixa d'água de pernas altas: dá pra ver a cidade de longe por elas
  p.push(...chamine(S, 158, 318, 12, 1.2, false), ...chamine(S, 252, 304, 10.5, 1.1, true)); solta();
  { const wx = 256, wz = 290; for (const a of [-1, 1]) for (const b of [-1, 1]) p.push(tube([[wx + a * 1.5, 0, wz + b * 1.5], [wx + a * 1.2, 5.2, wz + b * 1.2]], [0.17, 0.15], DM, DMT, 7)), S.block(wx + a * 1.5, wz + b * 1.5 + GZ, 0.45); p.push(viga(3.4, 0.2, 3.4, [wx, 5.2, wz]), drum(1.75, 1.7, 2.5, 18, SURF.madeira, "#7a5a3a", "#a88456", [wx, 5.3, wz], 2), ...[5.7, 6.6, 7.5].map((y) => rubro(new THREE.TorusGeometry(1.77, 0.05, 5, 20), [wx, y, wz], [Math.PI / 2, 0, 0])), pc(new THREE.ConeGeometry(2, 1.1, 18), "#5a4a3c", [wx, 8.3, wz], { surf: SURF.lasca, top: "#8b765e" }), ...cano([[wx, 5.2, wz], [wx, 2.2, wz], [wx, 1.6, wz + 1.6]], 0.13), viga(2.9, 0.1, 0.1, [wx, 2.6, wz + 1.4], [0, 0, 0.6]), viga(2.9, 0.1, 0.1, [wx, 2.6, wz + 1.38], [0, 0, -0.6])); sombra(S, wx, wz, 3, 0.65); solta(); }
  // o mural: turnos riscados, e as quarenta plaquinhas de latão. As de quem voltou estão viradas
  p.push(...[-1.9, 1.9].map((d) => pau([196 + d, 1.3, 308.6], 2.6, 0.09)), viga(4, 1.7, 0.12, [196, 1.7, 308.6], [0, 0, 0], "#5a3a28", "#86603f"), ...roof({ w: 4.2, d: 0.9, rise: 0.4, y: 2.6, kind: "lasca", seed: 3, over: 0.12, gable: 0.1 }).map((g) => g.translate(196, 0, 308.6)));
  for (let i = 0; i < 40; i++) p.push(chato(box(0.13, 0.17, 0.02), i % 7 === 2 ? "#4a3a30" : MO, [194.5 + (i % 10) * 0.33, 2.24 - Math.floor(i / 10) * 0.34, 308.68], [0, 0, (r() - 0.5) * 0.2], i % 7 === 2 ? "#6a5444" : MOT)); sombra(S, 196, 308.6, 2.2, 0.5);
  // poço, bigorna de rua, pilha de lingote sem comprador, carroça da família que vai embora amanhã, faz seis meses
  p.push(...poco(S, GZ, 180, 312, "lasca"), ...lingotes(238.6, 311, 26, 0.2), ...lingotes(241, 311.6, 14, -0.3), ...mv(caixas(9110), 232, 309, 0.4), ...barris(244.8, 310, 3, 9111)); add(S, carroca(true), 172, 341, 0.3), sombra(S, 172, 341, 2.8);
  p.push(viga(0.9, 0.7, 0.5, [174.6, 0.35, 343], [0, 0.3, 0]), pano(1.2, 0.3, 0.7, "#8a5a4a", [174.6, 0.84, 343], [0, 0.3, 0], "#c08a70"), ...sacos(169, 343.4, 4), ...mv([viga(0.5, 0.07, 0.5, [0, 0.46, 0]), viga(0.5, 0.6, 0.06, [0, 0.8, -0.22]), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => pau([a * 0.2, 0.23, b * 0.2], 0.46, 0.03)))], 176.6, 341.6, 2.6));
  poleiro(S, 238, 340 + GZ, LIGA, LIGAT); fogo(S, 214.6, 333, 0.9, true); solta();
  // barricada do norte: o que a cidade tinha de madeira virou muro, virado pra mina
  const bz = 266, bx = ferroX(bz); palicada(S, [[bx - 34, bz + 8], [bx - 20, bz + 1], [bx - 4.4, bz]], [], 2.6), palicada(S, [[bx + 4.4, bz], [bx + 24, bz + 1], [bx + 42, bz + 8]], [], 2.6); vigia(S, bx - 7.6, bz + 4.4, 0.2, LIGA, LIGAT), vigia(S, bx + 8.4, bz + 4.4, -0.2, LIGA, LIGAT);
  p.push(...vagao(bx + 13, bz + 4.4, 1.3, "vazio", 0.5), ...vagao(bx - 14, bz + 5, 1.8, "vazio"), ...mv(caixas(9112), bx + 17, bz + 5.6, 0.7), ...aviso(bx + 5.4, bz + 3, 0, "mao"), ...picareta(bx - 11, bz + 5.4, 0.4), ...picareta(bx - 10.4, bz + 5.6, 0.1)); solta();
  for (const [x, z] of [[198, 340], [218, 340]] as const) add(S, bandeira(4.2, LIGA, LIGAT), x, z).userData.soft = true;
  for (const [x, z] of [[162, 299.6], [177, 299.6], [194, 299.6], [216, 299.6], [234, 299.6], [250, 299.6], [176, 331], [201, 331.6], [217, 330], [244, 331.6], [186, 312]] as const) if (!noCaminho(x, z + GZ, 0.4)) poste(S, x, z);
  const q: Geo[] = []; cerca(q, S, [[160, 334], [160, 346], [168, 347]], 9120, 0.05), cerca(q, S, [[258, 316], [260, 334], [250, 347]], 9121, 0.05); add(S, q); placa(S, 196, 278, [Math.PI / 2, -Math.PI / 2, 0]);
}
// ------------------------------------------------------------------ Toco Aceso: o vilarejo dos goblins que saíram do turno
function tocoAceso(S: Site) {
  const p: Geo[] = [], [cx, cz] = N.toco, r = rng(9201), X = cx, Z = cz - 20;
  // o toco: a maior árvore da serra, cortada pela Liga pra uma escora só. Oco, com lareira dentro, três andares de janela
  const R = 4.3, H = 6.6, g = new THREE.CylinderGeometry(R * 0.86, R * 1.12, H, 26, 5), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const y = a.getY(i) / H + 0.5, an = Math.atan2(a.getZ(i), a.getX(i)), k = 1 + Math.sin(an * 7) * 0.05 + Math.sin(an * 3 + 1) * 0.04 + (1 - y) ** 4 * 0.3 * (0.6 + 0.4 * Math.sin(an * 6)); a.setX(i, a.getX(i) * k), a.setZ(i, a.getZ(i) * k); if (y > 0.98 && Math.hypot(a.getX(i), a.getZ(i)) > 1) a.setY(i, a.getY(i) + Math.sin(an * 4) * 0.35 + Math.sin(an * 9) * 0.16); }
  g.computeVertexNormals(); p.push(pc(g, "#4e3828", [X, H / 2, Z], { surf: SURF.casca, top: "#8a6a4a", vary: 0.06 }));
  p.push(chato(cyl(R * 0.72, R * 0.72, 0.1, 22), "#c49a64", [X, H + 0.1, Z], [0, 0, 0], "#e8c890"), ...[0.5, 0.34, 0.16].map((k, i) => chato(new THREE.TorusGeometry(R * k, 0.05, 4, 22), "#9a7448", [X, H + 0.17 + i * 0.002, Z], [Math.PI / 2, 0, 0])));
  // porta redonda, janelas de roda de carrinho, escada de fora que dá a volta, e a chaminé que é um funil virado
  p.push(chato(cyl(0.95, 0.95, 0.2, 18), "#1c1214", [X, 0.95, Z + R * 1.07], [Math.PI / 2, 0, 0]), rubro(new THREE.TorusGeometry(1, 0.12, 6, 20), [X, 0.95, Z + R * 1.09]), pc(cyl(0.88, 0.88, 0.1, 18), "#7a8a3a", [X, 0.95, Z + R * 1.09], { surf: SURF.madeira, top: GBT, r: [Math.PI / 2, 0, 0] }), chato(cyl(0.09, 0.09, 0.08, 8), MO, [X + 0.5, 0.95, Z + R * 1.12], [Math.PI / 2, 0, 0], MOT));
  for (const [an, y] of [[0.62, 2.4], [-0.66, 3.1], [0.1, 4.4], [1.1, 4.6], [-1.15, 5]] as const) { const rr = R * (1.05 - y * 0.026), qx = X + Math.sin(an) * rr, qz = Z + Math.cos(an) * rr; p.push(...engrenagem(0.46, 0.12, [qx, y, qz], [0, an, 0]), chato(cyl(0.36, 0.36, 0.08, 14), "#ffc850", [qx, y, qz], [Math.PI / 2, 0, -an], "#fff0a0")); S.lamps.push([qx + Math.sin(an) * 0.6, y, qz + Math.cos(an) * 0.6 + GZ]); }
  for (let i = 0; i < 16; i++) { const an = 1.5 + i * 0.13, y = 0.35 + i * 0.36, rr = R * 1.16; p.push(viga(1.1, 0.1, 0.42, [X + Math.sin(an) * rr, y, Z + Math.cos(an) * rr], [0, an + Math.PI / 2, 0], DM, DMT, i), pau([X + Math.sin(an) * (rr + 0.5), y + 0.4, Z + Math.cos(an) * (rr + 0.5)], 0.85, 0.035)); }
  p.push(...cano([[X - 1.4, H, Z - 1], [X - 1.4, H + 1.6, Z - 1]], 0.28), rubro(cyl(0.7, 0.28, 0.6, 12), [X - 1.4, H + 1.9, Z - 1])); S.smokes.push([X - 1.4, H + 2.4, Z - 1 + GZ]);
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) if (Math.hypot(i, j) < 4.7) S.block(X + i, Z + j + GZ, 0.5); sombra(S, X, Z, 7, 0.8);
  p.push(...ponto(X + 2.3, Z + R * 1.18, 0.12)); add(S, p); p.length = 0;
  // barracos em volta, um mais torto que o outro
  barraco(S, cx - 27, cz + 9, 0.5, 1, 9211), barraco(S, cx + 37, cz - 13, -0.6, 0.95, 9212), barraco(S, cx + 27, cz + 8, -0.9, 1, 9213), barraco(S, cx - 12, cz + 17, 2.9, 0.9, 9214);
  // sopa pro turno todo: caldeirão que era cadinho, colher que era pá, bancos que eram escora
  p.push(...cadinho(cx + 6, cz + 9.5, 1, 0.3), pau([cx + 6.5, 1.8, cz + 9.4], 1.6, 0.04, [0.2, 0, -0.4]), ferro(box(0.3, 0.36, 0.05), [cx + 6.2, 1.2, cz + 9.4])); for (let i = 0; i < 5; i++) { const an = i * 1.1 + 0.2; p.push(viga(1.5, 0.3, 0.34, [cx + 6 + Math.cos(an) * 3, 0.16, cz + 10 + Math.sin(an) * 2.4], [0, -an + 1.57, 0], DM, DMT, i)); } fogo(S, cx + 6, cz + 10.6, 0.7);
  // horta de cogumelo em carrinho velho (com etiqueta, e fila: aqui não se fura fila)
  for (let i = 0; i < 3; i++) { p.push(...vagao(cx - 13 + i * 2.1, cz + 6.4, 0.1 * i, "vazio")); for (let k = 0; k < 7; k++) { const x = cx - 13 + i * 2.1 + (r() - 0.5) * 0.6, z = cz + 6.4 + (r() - 0.5) * 1.1; p.push(pau([x, 1.24, z], 0.24, 0.035, [0, 0, 0], "#d8ccb4", "#fff4e0"), smooth(new THREE.SphereGeometry(0.13, 9, 5, 0, 6.283, 0, 1.571), ["#c23a24", "#d8903a", "#7a5a9a"][i], [x, 1.34, z], 1, ["#ff7a5a", "#ffd070", "#b89ae0"][i])); } }
  // varal de roupa miúda, meia furada pra três dedos
  p.push(pau([cx + 10, 1.1, cz + 1], 2.2, 0.06), pau([cx + 18, 1.1, cz + 2], 2.2, 0.06), viga(8.1, 0.03, 0.03, [cx + 14, 2.1, cz + 1.5], [0, -0.124, 0])); for (let i = 0; i < 7; i++) p.push(pano(0.5, 0.42 + (i % 3) * 0.18, 0.03, [GB, "#c8a04a", "#8a5a3a", GB, "#d8ccb4", "#9a3a2a", GB][i], [cx + 11 + i * 1.02, 1.82, cz + 1.13 + i * 0.126], [0, 0, 0], [GBT, "#f0cc7a", "#c08a5c", GBT, "#fff6e0", "#d0604a", GBT][i]));
  p.push(...aviso(cx + 17, cz + 12, -0.4, "relogio"), ...barris(cx - 20, cz + 1, 3, 9221), ...mv(caixas(9222), cx + 15, cz - 11, 0.4), ...engrenagem(1.1, 0.22, [cx - 17.4, 1, cz - 6], [0, 0.5, 0.1]), ...lingotes(cx + 12, cz - 12.4, 10, 0.4)); add(S, p);
  for (const [x, z] of [[-8, -8], [9, -9], [-20, -3], [-5, 11], [15, 5], [22, -4], [-17, 13]] as const) if (!noCaminho(cx + x, cz + z + GZ, 0.3)) lampG(S, cx + x, cz + z);
  for (const s of [-1, 1]) add(S, [...bandeira(3.6, GB, GBT)], cx + s * 7.4, cz - 15).userData.soft = true;
}
// ------------------------------------------------------------------ parede de rocha com degrau, pra boca de mina e pedreira
export function paredao(S: Site, x: number, z: number, w: number, H: number, seed: number, vao = 0): void {
  const r = rng(seed), p: Geo[] = [];
  for (let i = 0; i < w / 2.3; i++) for (let j = 0; j < 3; j++) {
    const X = x - w / 2 + 1.1 + i * 2.3 + (j % 2) * 1.1 + (r() - 0.5) * 1.1, u = Math.abs(X - x) / (w / 2), h = H * (1 - u * u * 0.55) * [0.62, 0.92, 1.1][j] * (0.72 + r() * 0.5); if (j === 0 && Math.abs(X - x) < vao) continue;
    p.push(placed(boulder(seed + i * 3 + j, 2, j % 2 ? "#5e4c44" : "#6a4e42", "#a0806c", null, 0.9, 1), [X, h * 0.34, z - 1.2 - j * 1.9 - r() * 0.9], [1.5 + r() * 1.1, h * 0.62, 1.5 + r() * 0.7], (r() - 0.5) * 1.6)); S.block(X, z - 1.4 - j * 2 + GZ, 1.35);
  }
  add(S, p), sombra(S, x, z - 2, w * 0.4, 0.6);
}
// ------------------------------------------------------------------ boca dos poços: fim da estrada
function boca(S: Site) {
  const p: Geo[] = [], [cx] = N.pocos, z = FIM_G - 4;
  paredao(S, cx, z - 1, 46, 11, 9301, 4.2), paredao(S, cx - 27, z + 3, 16, 7, 9302), paredao(S, cx + 27, z + 3, 16, 7.5, 9303);
  // o portal: três quadros de viga, cada um maior que o de trás, e o ferro da Liga por cima
  p.push(chato(box(7.4, 6.4, 0.4), "#0c0808", [cx, 3.2, z - 0.6])); for (let k = 0; k < 3; k++) { const w = 3.3 + k * 0.45, h = 5.6 + k * 0.55, Z = z + k * 0.7; for (const s of [-1, 1]) p.push(viga(0.6, h, 0.6, [cx + s * w, h / 2, Z], [0, 0, s * 0.05], DM, DMT, k)), S.block(cx + s * w, Z + GZ, 0.6); p.push(viga(w * 2 + 1.4, 0.62, 0.64, [cx, h, Z], [0, 0, 0], DM, DMT, k + 5)); }
  p.push(ferro(box(6.4, 0.9, 0.16), [cx, 7.7, z + 1.7], [0, 0, 0], LIGA, LIGAT), ...Array.from({ length: 8 }, (_, i) => chato(box(0.36, 0.5, 0.06), MO, [cx - 2.5 + i * 0.72, 7.7, z + 1.82], [0, 0, i === 5 ? 0.5 : 0], MOT)), pano(5.4, 1.1, 0.05, GB, [cx, 6.1, z + 1.85], [0, 0, 0.03], GBT), ...[0, 1, 2, 3, 4].map((i) => chato(box(0.5, 0.1, 0.03), "#f0e2b8", [cx - 1.8 + i * 0.9, 6.1 + (i % 2) * 0.12, z + 1.9], [0, 0, i * 0.5])));
  // grade erguida até a altura de um troll. Do outro lado, a luz da fornalha
  for (let i = 0; i < 9; i++) p.push(ferro(cyl(0.08, 0.08, 2.4, 7), [cx - 2.8 + i * 0.7, 4.5, z + 0.3]), ferro(new THREE.ConeGeometry(0.11, 0.3, 6), [cx - 2.8 + i * 0.7, 3.18, z + 0.3], [Math.PI, 0, 0])), i < 2 && p.push(ferro(box(6.2, 0.14, 0.12), [cx, 3.8 + i * 1.15, z + 0.34])); // quem ergueu escorou com um barril, e escreveu no barril: não tirar
  p.push(...mv([smooth(lathe([[0.001, 0], [0.34, 0], [0.42, 0.4], [0.42, 0.62], [0.34, 1.02], [0.001, 1]], 14), "#7a5236", [0, 0, 0], 1, "#b08258", DETAIL.wood), pau([0, 2.2, 0], 2.4, 0.1)], cx + 2.7, z + 0.9)); S.block(cx + 2.8, z + 0.8 + GZ, 0.5);
  // degraus que descem no escuro, e o vermelho lá do fundo nas paredes de dentro
  for (let i = 0; i < 6; i++) p.push(viga(6.4 - i * 0.16, 0.05, 0.34, [cx, 0.08 - i * 0.004, z + 1.25 - i * 0.34], [0, 0, 0], ["#6a5442", "#54402f", "#3e2e24", "#2a1f1a", "#1c1413", "#120c0c"][i], ["#8a7058", "#6e553f", "#523c2e", "#382920", "#251a18", "#170f0f"][i], i));
  quente(S, [-1, 1].flatMap((s) => [0, 1, 2, 3].map((i) => brasa(box(0.05, 1.5 - i * 0.2, 0.09), [cx + s * (2.96 - i * 0.05), 0.9, z + 0.05 - i * 0.16], [0, 0, 0], ["#5a1c0a", "#8a2c0c", "#b43e10", "#e2560e"][i], ["#7a2a10", "#b04014", "#e0601c", "#ff9a34"][i]))).concat([brasa(box(5.7, 0.05, 0.12), [cx, 0.06, z - 0.5], [0, 0, 0], "#e2560e", "#ffb04a")])); S.lamps.push([cx, 1.2, z + 0.6 + GZ], [cx, 0.8, z + 1.8 + GZ]); add(S, p); p.length = 0;
  // de cada lado: guarita de tíquete, sino do turno, a fila marcada no chão, e o tributo do mês esperando ser contado
  const [bx, bz] = N.boca; barraco(S, cx - 11, z + 9, 0.3, 1, 9311), p.push(...ponto(cx + 6.6, z + 4.4, -0.1), ...aviso(cx - 5.8, z + 5, 0.2, "dragao", 1.8), ...aviso(cx + 11, z + 8.4, -0.3, "moeda", 1.6));
  p.push(...vagao(cx + 13, z + 13, 0.4, "saque"), ...vagao(cx + 15.6, z + 12.4, 0.5, "ferro"), ...lingotes(cx + 17.6, z + 9.6, 30, 0.2), ...lingotes(cx + 19.8, z + 11, 18, -0.4), ...barris(cx - 16, z + 14, 4, 9321), ...mv(caixas(9322), cx + 13.4, z + 16.6, 0.8)); for (let i = 0; i < 5; i++) p.push(pote(cx + 9.4 + (i % 3) * 0.55, 0, z + 11 + Math.floor(i / 3) * 0.6, 1, MO, MOT));
  p.push(...torrePoco(S, cx + 21, z + 19, 9.5, -0.6), ...monte(S, cx - 21, z + 20, 4.4, 3.2, CV, CVT, 9331)); fogo(S, cx - 7, z + 12, 1), fogo(S, cx + 8.6, z + 7.6, 1); add(S, p); for (const [x, zz] of [[-13, 3], [12, 8], [-8, 14], [17, -2]] as const) if (!noCaminho(bx + x, bz + zz + GZ, 0.3)) lampG(S, bx + x, bz + zz, 1.1);
  S.smokes.push([cx - 1.6, 5.4, z + GZ], [cx + 1.8, 5.2, z + GZ]);
}
// ------------------------------------------------------------------ cratera da Broca: ela dá a volta aqui desde então
function cratera(S: Site) {
  const p: Geo[] = [], q: Geo[] = [], [cx, cz] = N.cratera, r = rng(9401);
  // sulcos em rosca no chão, terra virada na beirada, e o aço que ela perdeu
  for (let i = 0, a = 0; i < 420; i++) { const R = 5 + (a / 6.283) * 3.8; a += 0.5 / R; if (R > 16.6) break; for (let k = 0; k < 2; k++) { const d = (r() + r() - 1) * 0.95, q = 0.22 + r() * 0.34; p.push(placed(boulder(9440 + ((i * 2 + k) % 9), 1, i % 3 ? "#54402f" : "#5e4838", i % 3 ? "#7c5e44" : "#8a6a4e", null), [cx + Math.cos(a) * (R + d), -0.04, cz + Math.sin(a) * (R + d) * 0.8], [q * 1.25, q * 0.5, q], r() * 6)); } }
  mole(S, p); p.length = 0;
  for (let i = 0; i < 30; i++) { const a = (i / 30) * 6.283, x = cx + Math.cos(a) * 18.4, z = cz + Math.sin(a) * 14.6; if (noCaminho(x, z + GZ, 2)) continue; p.push(matacao(x, 0.1, z, [1 + r() * 0.8, 0.8 + r() * 1.2, 1 + r() * 0.5], 9410 + i, "#5e4c44", "#a0806c")); }
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.4, R = 11 + r() * 5; p.push(ferro(box(0.9 + r(), 0.08, 0.6 + r() * 0.5), [cx + Math.cos(a) * R, 0.08, cz + Math.sin(a) * R * 0.8], [r() * 0.3, r() * 6, r() * 0.3], "#48424a", "#7c747e")); }
  p.push(...engrenagem(1.2, 0.26, [cx + 13, 0.7, cz - 8.6], [-0.9, 0.4, 0.2]), ...cano([[cx - 14, 0.3, cz + 7.6], [cx - 12, 0.4, cz + 8.6], [cx - 9.6, 0.2, cz + 8.8]], 0.2));
  // o andaime de quem tentou desligar: a escada chega onde ficava a alavanca
  p.push(...[-1, 1].flatMap((a) => [-1, 1].map((b) => pau([cx - 15 + a * 1.1, 1.7, cz - 8 + b * 0.9], 3.4, 0.09))), viga(2.6, 0.12, 2.2, [cx - 15, 3.3, cz - 8]), ...[0, 1, 2, 3, 4, 5, 6].map((i) => viga(0.7, 0.07, 0.1, [cx - 15, 0.4 + i * 0.45, cz - 6.4 + i * -0.09])), ...[-1, 1].map((s) => pau([cx - 15 + s * 0.38, 1.7, cz - 6.6], 3.5, 0.045, [-0.2, 0, 0])), ferro(box(0.1, 0.9, 0.1), [cx - 14.4, 3.8, cz - 8], [0, 0, 0.6], MO, MOT), ...aviso(cx + 9, cz + 13.6, 0.1, "mao", 1.6), ...picareta(cx - 6, cz + 12.4, 0.8, true));
  add(S, p), quente(S, q);
}
// ------------------------------------------------------------------ o que se vê de um lugar pro outro, ao longo da estrada do minério
function beira(S: Site) {
  const p: Geo[] = [], r = rng(9501), ao = (lz: number, d: number): [number, number] => [ferroX(lz) + d, lz];
  // marco de cem passos, com o número da Liga riscado e o dos goblins (maior) por cima
  for (const z of [244, 188, 132, 76, 16, -44, -96, -150, -206]) { const [x] = ao(z, z % 3 ? -4 : 4); if (noCaminho(x, z + GZ, 0.4)) continue; p.push(wall(0.44, 1.2, 0.36, SURF.cantaria, C.cut, C.cutT, [x, 0.6, z], 0.05), chato(box(0.3, 0.3, 0.03), LIGA, [x, 0.92, z + 0.19], [0, 0, 0], LIGAT), chato(box(0.36, 0.09, 0.03), GBT, [x, 0.92, z + 0.21], [0, 0, 0.7])); }
  // carretas de minério largadas na beira, e escora de sobra, empilhada
  for (const [z, d, v, t] of [[214, 5.6, "vazio", 0.9], [152, -5.8, "ferro", 0], [58, 5.8, "ferro", 0], [-20, -5.8, "vazio", 1.1], [-132, 5.8, "ferro", 0], [-228, -6, "ferro", 0.2]] as const) { const [x] = ao(z, d); if (!noCaminho(x, z + GZ, 1.6)) carreta(S, x, z, 0.2 + r() * 0.5 + (t ? 2 : 0), v === "ferro"); }
  for (const z of [262, 120, 34, -64, -176]) { const [x] = ao(z, 5.4); if (noCaminho(x, z + GZ, 1.4)) continue; for (let i = 0; i < 9; i++) p.push(viga(2, 0.2, 0.28, [x + (i > 5 ? 0.1 : 0), 0.11 + Math.floor(i / 4) * 0.21, z - 0.6 + (i % 4) * 0.36], [0, (r() - 0.5) * 0.1, 0], DM, DMT, i)); }
  add(S, p);
  for (const z of [232, 168, 96, 44, -8, -58, -118, -164, -196, -240]) { const [x] = ao(z, z % 4 ? 3.8 : -3.8); if (!noCaminho(x, z + GZ, 0.3)) lampG(S, x, z, 1.15); }
  placa(S, ferroX(224) + 4.6, 224, [Math.PI, Math.PI / 2]), placa(S, ferroX(112) - 4.6, 114, [Math.PI, Math.PI / 2]), placa(S, ferroX(2) - 4.6, 2, [Math.PI, Math.PI / 2]), placa(S, ferroX(-112) + 4.6, -114, [0, Math.PI / 2]), placa(S, -240, -50, [0, -Math.PI / 2]);
}
export function* buildMarcosFerrovale(S: Site, spin: WorldBuild["spinners"]): Generator<void> {
  usaMapa(GZ, noCaminho), comecaBrasa();
  for (const f of [bocaferro, tocoAceso, boca, cratera]) f(S), yield;
  yield* ferrovaleLugares(S, spin);
  beira(S);
}
void [cyl, crateGeo, lathe, pedra, FG, FGT];

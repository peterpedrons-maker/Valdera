import * as THREE from "three";
import { DETAIL } from "./detail";
import { C, arch, drum, pc, roof, spire, wall, windowAt } from "./kit";
import { SURF } from "./surface";
import { crateGeo, lampPostGeo, rng, woodpileGeo } from "./props";
import { CELL, placed, standing, tube } from "./flora";
import { type Site, ball, box, carroca, cyl, lathe, poleiro, pot, smooth } from "./village";
import { add, bandeira, barraca, bau, caixas, cerca, fogo, muro, mv, palicada, pau, pedra, placa, sombra, usaMapa, viga, vigia } from "./estrada-marcos";
import { barris, escudo, feno, lanca, matacao, poco, sacos, telheiro } from "./obras";
import { AZ, NOVOS_A as N, altaX, noCaminho } from "../sim/data/altamonte";
import { altamonteLugares } from "./altamonte-lugares";
import { AZUL, AZULT, OURO, OUROT, PRATA, PRATAT, VELHO, VELHOT, CLARA, CLARAT, cadeira, chato, espada, estandarte, etiqueta, ferro, mesa, mole, pano } from "./altamonte-pecas";
import type { WorldBuild } from "./world";

// Vila, castelo e vilarejo dos Campos de Altamonte (história em sim/data/altamonte.ts). Posições em z local. Os lugares de caça ficam
// em altamonte-lugares.ts. Azul e prata são as cores da Coroa: inteiras na vila, desbotadas no que ficou pra trás.
type Geo = THREE.BufferGeometry;
const bauL = (x: number, z: number): Geo[] => [...bau(x, z, 0.3), ...bau(x + 0.1, z - 0.9, -0.2)];
// lampião de parede da vila: o poste comum, com etiqueta
const poste = (S: Site, x: number, lz: number) => { add(S, [placed(lampPostGeo(), [0, 0, 0]), ...etiqueta(0.1, 1.2, 0.16)], x, lz), S.lamps.push([x, 2.6, lz + AZ]), sombra(S, x, lz, 0.7); };

// ------------------------------------------------------------------ Vila da Penhora: nasceu em volta do martelo
function penhora(S: Site) {
  const p: Geo[] = [], r = rng(8101);
  // o estrado: três degraus, a mesa do leiloeiro com martelo e livro, e o pano da Coroa atrás
  p.push(viga(8.4, 0.36, 4, [187, 0.18, 319], [0, 0, 0], "#7a5a3a", "#a88456")); for (let i = 0; i < 14; i++) p.push(viga(0.56, 0.06, 4.1, [183.1 + i * 0.6, 0.39, 319], [0, 0, 0], C.plank, C.plankT, i));
  p.push(viga(1.8, 0.2, 0.6, [187, 0.1, 321.4]), ...[183.4, 190.6].map((x) => pau([x, 1.9, 317.4], 3.8, 0.1)), ...estandarte(187, 3.6, 317.5, 5.6, 2.3));
  p.push(...mv(mesa(0, 0, 1.7, 0.8), 187, 319.4, 0, 0.4), smooth(cyl(0.09, 0.09, 0.2, 10), "#5a3422", [186.6, 1.4, 319.5], 1, "#8a5638", DETAIL.wood, [0, 0, Math.PI / 2]), pau([186.6, 1.33, 319.72], 0.34, 0.02, [Math.PI / 2, 0, 0]), viga(0.5, 0.07, 0.36, [187.4, 1.3, 319.4], [0, 0.15, 0], "#7a2a34", "#a84a54"), chato(box(0.44, 0.02, 0.32), "#f0e6cc", [187.4, 1.35, 319.4], [0, 0.15, 0]));
  p.push(...cadeira(184.6, 319, 0.3, "#6a4630", "#946a46", true), ...etiqueta(184.7, 1.3, 319.1, 0.3));
  // as cadeiras de quem vem dar lance: nenhuma igual à outra, todas com número
  for (let i = 0; i < 12; i++) { const x = 182.6 + (i % 6) * 1.7 + (i > 5 ? 0.5 : 0), z = i > 5 ? 328.4 : 326.6, c = [["#6a4630", "#946a46"], ["#8a6a44", "#b89464"], ["#4e3a30", "#765a48"]][i % 3]; if (noCaminho(x, z + AZ, 0.6)) continue; p.push(...cadeira(x, z, Math.PI + (r() - 0.5) * 0.5, c[0], c[1], i % 5 === 0), ...etiqueta(x, 0.95, z + 0.3)); }
  sombra(S, 187, 319, 5.4, 0.6), sombra(S, 186, 327.6, 5, 0.3);
  // pilha de lotes que ainda não têm dono: relógio, espelho, baú, gaiola, berço
  const lote = (x: number, z: number) => p.push(...etiqueta(x, 0.9, z, 0.1));
  p.push(viga(0.7, 2.1, 0.44, [215.4, 1.05, 312.8], [0, -0.2, 0], "#5a3a26", "#84583a"), chato(cyl(0.22, 0.22, 0.03, 16), "#f0e8d4", [215.36, 1.72, 313.05], [Math.PI / 2, 0, -0.2]), chato(box(0.02, 0.15, 0.02), "#2a2020", [215.36, 1.77, 313.08])); lote(215.2, 313.1);
  p.push(viga(0.9, 1.7, 0.07, [217.6, 0.9, 313], [-0.12, 0.25, 0], OURO, OUROT), chato(box(0.7, 1.46, 0.02), "#a8c4d4", [217.62, 0.92, 313.06], [-0.12, 0.25, 0], "#e0f0f8")); lote(217.4, 313.4);
  p.push(...mv(caixas(8111), 220.4, 313.4, 0.4), placed(crateGeo(8112), [213.4, 0, 314.6], 1, 0.6)); lote(220.6, 314.2);
  for (let i = 0; i < 9; i++) p.push(ferro(cyl(0.012, 0.012, 0.8, 5), [213.4 + Math.cos(i * 0.7) * 0.26, 1.2, 314.6 + Math.sin(i * 0.7) * 0.26])); p.push(ferro(new THREE.SphereGeometry(0.27, 10, 5, 0, 6.283, 0, 1.571), [213.4, 1.6, 314.6]));
  sombra(S, 217, 313.2, 3.4, 0.55);
  // o monumento do primeiro conde: a estátua foi vendida a peso de bronze, e as botas não saíram do pedestal
  p.push(wall(2.6, 0.4, 2.6, SURF.cantaria, "#8c8880", "#c4beb0", [213.6, 0.2, 320.6], 0.05), wall(1.7, 1.5, 1.7, SURF.cantaria, "#96918a", "#d0cabc", [213.6, 1.15, 320.6], 0.05), wall(2, 0.2, 2, SURF.cantaria, "#8c8880", "#c4beb0", [213.6, 1.98, 320.6], 0.04), chato(box(1, 0.5, 0.03), OURO, [213.6, 1.2, 321.47], [0, 0, 0], OUROT));
  for (const s of [-1, 1]) p.push(smooth(cyl(0.17, 0.14, 0.62, 10), "#7a5a34", [213.6 + s * 0.3, 2.38, 320.5], 1, "#c49a5c", DETAIL.metal), smooth(ball(0.17), "#7a5a34", [213.6 + s * 0.32, 2.16, 320.72], [0.9, 0.7, 1.7], "#c49a5c", DETAIL.metal)); lote(214.5, 321.6); sombra(S, 213.6, 320.6, 2.2);
  // mais lotes: tapete enrolado, sinos sem badalo, selas, remos de uma lagoa que nem tem mais, a porta do quarto
  p.push(...[0, 1, 2, 3].map((i) => smooth(cyl(0.18, 0.18, 2.2, 10), ["#8a2a34", "#2f4a94", "#7a5a2a", "#4a6a4a"][i], [180 + (i % 2) * 0.1, 0.18 + (i > 2 ? 0.32 : 0), 314 + (i % 3) * 0.38], 1, ["#c0505a", "#6a8ad0", "#c49a5c", "#84a87c"][i], DETAIL.cloth, [0, 0.1, Math.PI / 2]))); lote(180.6, 315.4);
  for (const [i, k] of [[0, 1], [1, 0.7], [2, 0.5]] as const) p.push(smooth(lathe([[0.62, 0], [0.5, 0.2], [0.38, 0.7], [0.2, 0.95], [0.001, 1]], 16), "#8a6a34", [194.6 - i * 1.3, 0, 314.6], k, "#d8b468", DETAIL.metal)); lote(194.8, 315.3);
  p.push(viga(1.1, 2.1, 0.1, [220.6, 1, 321], [-0.2, -0.3, 0], "#4a5578", "#7886a8"), smooth(ball(0.06), OURO, [220.95, 1.05, 321.2], 1, OUROT, DETAIL.metal), ...mv(caixas(8113), 222.6, 322.4, 0.9), ...barris(219.4, 324, 3, 8114), ...bauL(224.6, 321.2)); lote(220.4, 321.4), lote(224.6, 321.8);
  sombra(S, 180.2, 314.4, 1.4, 0.5), sombra(S, 193.4, 314.6, 1.8, 0.5), sombra(S, 222, 321.8, 3, 0.45);
  // carroça de quem arrematou: a cama com dossel não coube
  add(S, carroca(false), 230, 327, 1.4), sombra(S, 230, 327, 2.6);
  p.push(viga(2, 0.3, 1.5, [230, 1.25, 327], [0, 1.4, 0], "#e0d4bc", "#fff6e0"), ...[[-0.6, -0.8], [0.6, -0.8], [-0.6, 0.8], [0.6, 0.8]].map(([a, b]) => pau([230 + a, 1.9, 327 + b], 1.9, 0.05, [0, 0, 0], "#5a3a26", "#84583a"))); lote(231, 327.9);
  // poço (lote onze), o poste da vila com o edital, panelão da Custódia
  p.push(...poco(S, AZ, 198, 345, "telha"), ...etiqueta(198.1, 1, 346));
  p.push(...mesa(228.6, 332.6, 2.4, 0.9), ...[0, 1, 2, 3].map((i) => pot(i % 2 ? "#8a5a3a" : "#a8744a", [227.7 + i * 0.55, 0.85, 332.6], 0.55)), ...cadeira(230.6, 332.4, -1.2), ...cadeira(227, 334, 2.6)); fogo(S, 224.4, 333, 0.9, true);
  p.push(...[-0.7, 0.7].map((d) => pau([210.8 + d, 1.1, 335], 2.2, 0.07)), viga(1.8, 1.2, 0.08, [210.8, 1.5, 335]), chato(box(0.7, 0.9, 0.02), "#f0e6cc", [210.4, 1.5, 335.06]), chato(box(0.5, 0.6, 0.02), "#e0d2b0", [211.2, 1.6, 335.06], [0, 0, 0.06]), chato(cyl(0.08, 0.08, 0.02, 10), "#a82a34", [210.4, 1.14, 335.08], [Math.PI / 2, 0, 0]));
  poleiro(S, 236, 342 + AZ, AZUL, AZULT);
  add(S, carroca(true), 188, 344.4, 0.2), sombra(S, 188, 344.4, 2.8);
  // horta, lenha e varal atrás das casas; bandeiras no portão da vila
  for (let i = 0; i < 18; i++) p.push(smooth(ball(0.2), i % 3 ? "#5a7a3a" : "#7a9a4a", [242 + (i % 6) * 0.9, 0.2, 334 + Math.floor(i / 6) * 1.1], [1, 0.75, 1], "#b0c870"));
  p.push(placed(woodpileGeo(8120), [163.6, 0, 341], 1.1, 0.2), ...sacos(178.6, 309.4, 4), ...barris(238.6, 309, 3, 8121), feno(191.4, 346.4, 0.9, 8122));
  for (const s of [-1, 1]) p.push(pau([160 + (s > 0 ? 7 : 0), 1.1, 328.6], 2.2, 0.06)); p.push(viga(7, 0.03, 0.03, [163.5, 2.1, 328.6])); for (let i = 0; i < 5; i++) p.push(pano(0.9, 1 + (i % 2) * 0.3, 0.03, ["#e8e0d0", VELHO, "#e8e0d0", "#c8a07a", VELHO][i], [161.2 + i * 1.15, 1.5, 328.62], [0, 0, 0], "#fff8e8"));
  add(S, p);
  for (const [x, z] of [[212.4, 352], [224.8, 352], [192.6, 296], [206.4, 296]] as const) add(S, [...bandeira(4.2, AZUL, AZULT), ...etiqueta(0.06, 1.2, 0.08)], x, z).userData.soft = true;
  for (const [x, z] of [[176, 309.6], [193, 310], [214.6, 309.4], [237, 309.6], [202, 340], [181, 331], [214, 326.4], [221, 343.6]] as const) if (!noCaminho(x, z + AZ, 0.4)) poste(S, x, z);
  const q: Geo[] = []; cerca(q, S, [[156, 294], [156, 316], [158, 350], [176, 354]], 8131, 0.05), cerca(q, S, [[258, 296], [260, 314]], 8132, 0.05), cerca(q, S, [[258, 330], [256, 350], [236, 356]], 8133, 0.05); add(S, q);
  vigia(S, 256, 312, -0.4, AZUL, AZULT), placa(S, 199, 291, [0, Math.PI, Math.PI / 2]), placa(S, 222.6, 360, [Math.PI / 2, -Math.PI / 2]);
}
// ------------------------------------------------------------------ Seara: a lança virou cabo de foice
function seara(S: Site) {
  const p: Geo[] = [], [cx, cz] = N.seara;
  // a eira: chão batido, medas de palha, trigo por debulhar, a carroça de feno
  for (const [x, z, k] of [[-176, -160, 1.5], [-180, -156.4, 1.1], [-172, -157, 1.2], [-232, -132, 1.3]] as const) { p.push(smooth(lathe([[0.001, 0], [1.1, 0], [1.3, 0.8], [1.0, 1.6], [0.3, 2.4], [0.001, 2.6]], 14), "#c09a4e", [x, 0, z], k * 0.75, "#ecd08a", DETAIL.cloth), pau([x, 1.6 * k, z], 1.4, 0.04)); sombra(S, x, z, 1.8 * k), S.block(x, z + AZ, 0.8 * k); }
  p.push(...[0, 1, 2, 3].map((i) => feno(cx + 9 + i * 1.3, cz + 8 + (i % 2), 0.9, 8200 + i)), ...sacos(cx - 7, cz + 5, 7, "#d8c08a"), ...sacos(cx - 9.4, cz + 5.4, 5));
  // cabideiro das foices: o cabo é lança, a ponta ainda tem o anel de ferro
  p.push(viga(3, 0.1, 0.1, [cx - 4, 1.5, cz + 11]), ...[-1.4, 1.4].map((d) => pau([cx - 4 + d, 0.8, cz + 11], 1.6, 0.06)));
  for (let i = 0; i < 6; i++) { const x = cx - 5.2 + i * 0.48; p.push(pau([x, 1, cz + 11.2], 2, 0.03, [-0.12, 0, 0], "#7a2f34", "#a85a50"), ferro(new THREE.TorusGeometry(0.34, 0.035, 5, 12, 2.4), [x + 0.1, 1.95, cz + 11.05], [0, 0, 0.3], PRATA, PRATAT)); }
  // mesa comprida, forno de barro, poço, espantalho de farda com chapéu de palha (o único que não anda)
  p.push(...mesa(cx - 1, cz - 5, 3.6, 1), ...[-1, 0, 1].flatMap((i) => [...cadeira(cx - 1 + i * 1.2, cz - 6, 0, CLARA, CLARAT), ...cadeira(cx - 1 + i * 1.2, cz - 4, Math.PI, CLARA, CLARAT)]), ...[0, 1, 2].map((i) => smooth(ball(0.2), "#b8823e", [cx - 2 + i, 0.95, cz - 5], [1.4, 0.7, 1], "#e0b066")));
  p.push(pc(new THREE.SphereGeometry(1.1, 14, 8, 0, 6.283, 0, 1.571), "#a87a52", [-206, 0.4, -140], { surf: SURF.reboco, top: "#d0a478" }), drum(1.25, 1.2, 0.42, 14, SURF.alvenaria, "#7c7166", "#a09384", [-206, 0, -140]), chato(arch(0.6, 0.5, 0.1), "#1a100c", [-206, 0.45, -139]), ...poco(S, AZ, -190, -139, "palha"));
  p.push(...telheiro(-176, -186, 5, 3, "palha", 8210, 2.3), feno(-177, -186, 1.1, 8211), feno(-175, -185.6, 1, 8212));
  add(S, p), sombra(S, -206, -140, 1.8), sombra(S, cx - 1, cz - 5, 2.8, 0.4), S.smokes.push([-206, 1.8, -140 + AZ]), S.lamps.push([-206, 0.8, -138 + AZ]);
  add(S, carroca(true), -184, -150, 1.2), sombra(S, -184, -150, 2.8);
  for (const [x, z] of [[-208, -177], [-196, -152], [-172, -165], [-216, -141]] as const) if (!noCaminho(x, z + AZ, 0.4)) add(S, [placed(lampPostGeo(), [0, 0, 0])], x, z), S.lamps.push([x, 2.6, z + AZ]), sombra(S, x, z, 0.7);
  // restolho: palha cortada em fileira
  const lv: Geo[] = [], r = rng(8221);
  for (const [a, b, w, h] of [[-246, -122, 12, 10], [-166, -131, 10, 10]] as const) for (let i = 0; i < 150; i++) { const x = a + (r() * 2 - 1) * w, z = b + Math.round(r() * h * 2 - h); if (!noCaminho(x, z + AZ, 1)) lv.push(placed(standing(CELL.wheat, 0.6, 0.32, 2, "#a88040", "#e8cc88", i % 7), [x, -0.05, z], 1, r() * 6)); }
  const m = add(S, lv); m.material = S.leaf, m.castShadow = false, m.userData.soft = true;
  const q: Geo[] = []; cerca(q, S, [[-259, -133], [-233, -133], [-233, -111]], 8231, 0.05), cerca(q, S, [[-177, -120], [-155, -120], [-155, -142]], 8232, 0.05); add(S, q);
}

// ------------------------------------------------------------------ o castelo: ninguém arrematou
const PE = "#8c8880", PET = "#bcb8ae", TELHA = "ardosia" as const;
function torre(S: Site, x: number, z: number, R: number, H: number, seed: number, luz: boolean): Geo[] {
  const p: Geo[] = [drum(R * 1.18, R * 1.04, 1.2, 20, SURF.cantaria, "#76726a", "#a29e94", [x, 0, z]), drum(R, R * 0.94, H - 1.2, 20, SURF.cantaria, PE, PET, [x, 1.2, z], 5), drum(R * 1.16, R * 1.16, 0.9, 20, SURF.cantaria, PE, PET, [x, H, z]), spire(R * 1.34, R * 1.9, 20, TELHA, [x, H + 0.9, z], seed), smooth(ball(0.14), PRATA, [x, H + 0.95 + R * 1.9, z], 1, PRATAT, DETAIL.metal)];
  for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39; p.push(chato(box(0.18, 0.8, 0.1), "#17120f", [x + Math.sin(a) * R * 1.0, H * 0.45 + (i % 2) * H * 0.22, z + Math.cos(a) * R * 1.0], [0, a, 0])); }
  if (luz) p.push(...windowAt(x, H - 1.9, z + R * 0.96, { shutter: null, w: 0.6, h: 0.9 })), S.lamps.push([x, H - 1.4, z + R + 0.6 + AZ]);
  sombra(S, x, z, R * 1.9, 0.8), S.block(x, z + AZ, R);
  return p;
}
function castelo(S: Site) {
  const [cx] = N.castelo, zf = -306, zb = -334, x0 = -48, x1 = 8, BR = -3, p: Geo[] = [], r = rng(8301);
  // muralha com ameias; a da frente é a que se vê
  const lado = (ax: number, az: number, bx: number, bz: number, H: number) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 2), ry = Math.atan2(-(bz - az), bx - ax);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, x = ax + (bx - ax) * u, z = az + (bz - az) * u;
      if ((Math.abs(x - cx) < 3.4 || Math.abs(x - BR) < 3) && az === zf && bz === zf) continue;
      p.push(...mv([wall(L / n + 0.03, H, 1.7, SURF.cantaria, PE, PET, [0, H / 2, 0], 0.04), wall(L / n + 0.03, 0.8, 1.95, SURF.cantaria, "#76726a", "#a29e94", [0, 0.4, 0], 0.05), pedra(L / n + 0.03, 0.24, 2, [0, H + 0.08, 0], [0, 0, 0], 2), wall(0.95, 0.85, 0.5, SURF.cantaria, PE, PET, [0, H + 0.6, 0.68], 0.05)], x, z, ry));
      S.block(x, z + AZ, 1), sombra(S, x, z, 2.4, 0.75);
    }
  };
  lado(x0, zf, x1, zf, 5.6), lado(x0, zb, x0, zf, 5.6), lado(x1, zf, x1, zb, 5.6), lado(x1, zb, x0, zb, 5.6);
  add(S, p); p.length = 0;
  p.push(...torre(S, x0, zf, 3, 8.4, 1, true), ...torre(S, x1, zf, 3, 8.4, 2, false), ...torre(S, x0, zb, 3, 8, 3, false), ...torre(S, x1, zb, 3, 8, 4, true), ...torre(S, cx - 6, zf + 0.6, 2.6, 9.6, 5, true), ...torre(S, cx + 6, zf + 0.6, 2.6, 9.6, 6, true));
  add(S, p); p.length = 0;
  // a casa grande e a torre de dentro, por cima da muralha
  p.push(wall(26, 8.6, 11, SURF.cantaria, "#96928a", "#c4c0b6", [cx - 4, 4.3, -322], 0.05), ...roof({ w: 26.4, d: 11.4, rise: 5, y: 8.6, kind: TELHA, seed: 8310, over: 0.5, gable: 0.4 }).map((g) => g.translate(cx - 4, 0, -322)));
  for (let i = 0; i < 7; i++) p.push(...windowAt(cx - 14.6 + i * 3.5, 6.3, -316.4, { shutter: null, w: 0.8, h: 1.5, lit: i % 3 !== 1 }));
  p.push(...torre(S, cx + 14, -324, 3.6, 14, 7, true));
  for (let i = -12; i <= 12; i += 2) for (let j = -326; j <= -317; j += 2) S.block(cx - 4 + i, j + AZ, 1.2);
  add(S, p); p.length = 0;
  S.smokes.push([cx - 12, 13.4, -322 + AZ], [cx + 3, 13, -323 + AZ]);
  // o portão: arco, ponte levadiça erguida, corrente esticada e a grade por trás
  p.push(wall(7.2, 3.2, 2, SURF.cantaria, PE, PET, [cx, 6.2, zf], 0.05), chato(arch(4.8, 5, 0.3), "#120e0c", [cx, 0, zf + 0.76]));
  for (let i = 0; i < 9; i++) p.push(viga(0.52, 4.9, 0.2, [cx - 2.08 + i * 0.52, 2.5, zf + 1.16], [-0.06, 0, 0], i % 3 ? "#5a4028" : "#664a30", "#8a6644", i));
  for (const y of [0.8, 2.5, 4.2]) p.push(ferro(box(4.8, 0.24, 0.08), [cx, y, zf + 1.42 - y * 0.06]));
  for (const s of [-1, 1]) { p.push(tube([[cx + s * 2, 4.7, zf + 1.2], [cx + s * 2.1, 6.1, zf + 1.1]], [0.07, 0.07], C.iron, C.ironT, 6, 0, DETAIL.metal)); for (let i = 0; i < 6; i++) p.push(ferro(new THREE.ConeGeometry(0.06, 0.12, 5), [cx + s * (0.5 + (i % 3) * 0.7), 0.8 + Math.floor(i / 3) * 1.7, zf + 1.5 - 0.06 * (0.8 + Math.floor(i / 3) * 1.7)], [Math.PI / 2, 0, 0])); }
  // a madeira gasta onde ele bate, na altura do rosto
  p.push(chato(cyl(0.3, 0.3, 0.02, 14), "#c49a68", [cx, 1.62, zf + 1.42], [Math.PI / 2 - 0.06, 0, 0], "#e8c494"));
  // no alto do portão: estandartes da casa, arriados pela metade, e a roupa lavada dos novos moradores
  p.push(...estandarte(cx - 12, 5.2, zf + 0.96, 2, 3, true), ...estandarte(cx + 12, 4.4, zf + 0.96, 2, 2.3, true), ...estandarte(cx - 20, 5.2, zf + 0.96, 1.7, 2.6, true));
  p.push(tube([[cx + 9, 7.4, zf + 1.4], [cx + 16, 6.9, zf + 1.5], [cx + 25, 7.8, zf + 1.4]], [0.02, 0.02, 0.02], "#a89060", "#d0ba88", 5)); for (let i = 0; i < 7; i++) p.push(pano(0.7, 0.8 + (i % 3) * 0.25, 0.03, ["#e0d4bc", VELHO, "#c8a07a", "#e8e0d0"][i % 4], [cx + 10.6 + i * 1.8, 6.7 - Math.sin(i * 0.5) * 0.2, zf + 1.5], [0, 0, (r() - 0.5) * 0.1], "#f4ecd8"));
  add(S, p); p.length = 0;
  // fosso seco: borda de pedra e o fundo escuro, com o que jogaram da muralha
  for (const s of [-1, 1]) { const X = cx + s * 16.6; p.push(pc(box(25, 0.03, 3), "#42342a", [X, 0.03, zf + 5], { surf: SURF.terra, top: "#5a4838" }), chato(box(25, 0.02, 0.9), "#241c18", [X, 0.045, zf + 3.9])); for (let i = 0; i < 17; i++) p.push(pedra(1.5, 0.34, 0.5, [X - 12 + i * 1.5, 0.14, zf + 6.7], [0, (r() - 0.5) * 0.12, 0], i)); for (let i = 0; i < 6; i++) p.push(matacao(X - 10 + i * 4 + r(), 0, zf + 4.6 + r(), 0.35 + r() * 0.3, 8320 + i)); p.push(...barris(X - 6, zf + 5, 2, 8330 + s), ...cadeira(X + 4, zf + 5.2, 2.4)); for (let i = -12; i <= 12; i++) if (Math.abs(X + i - BR) > 2.4) S.block(X + i, zf + 5 + AZ, 1.1); }
  mole(S, p), brecha(S, BR, zf);
}
// a brecha: a pedra da catapulta entrou aqui e parou lá dentro, na cozinha. É a porta do Castelo dos Desertores (data/castelo.ts). A muralha
// desce em degrau quebrado dos dois lados, o entulho encheu o fosso, e quem mora dentro escorou, varreu a passagem e pendurou uma lanterna
function brecha(S: Site, bx: number, zf: number) {
  const p: Geo[] = [], r = rng(8377), PE = "#8e8a82", PET = "#bab6ac", D = "#100c0a";
  // o miolo do muro: escuro no fundo, e pedra partida em volta, cada fiada mais curta que a de baixo
  p.push(chato(box(5.2, 3.7, 0.5), D, [bx, 1.85, zf - 0.7]), wall(6.2, 1.2, 1.5, SURF.cantaria, PE, PET, [bx, 4.2, zf - 0.1], 0.05));
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const w = [1.5, 1.05, 1.62, 1.2, 0.8, 1.5, 1.0][(i + (s > 0 ? 3 : 0)) % 7] + r() * 0.2, h = 0.62; p.push(wall(w, h - 0.03, 1.6 + r() * 0.24, SURF.cantaria, i % 2 ? PE : "#827e76", PET, [bx + s * (3.2 - w / 2 - (i > 3 ? (i - 3) * 0.42 : 0)), h / 2 + i * h, zf + r() * 0.3], 0.07)); }
  for (let i = 0; i < 6; i++) p.push(wall(0.7 + r() * 0.5, 0.4 + r() * 0.7, 1.4, SURF.cantaria, PE, PET, [bx - 2.6 + i * 1.04, 4.9 + Math.abs(i - 2.5) * 0.2, zf + (r() - 0.5) * 0.2], 0.08));
  // rachadura subindo do buraco
  p.push(tube([[bx + 1.2, 3.6, zf + 0.86], [bx + 1.7, 4.1, zf + 0.9], [bx + 1.5, 4.6, zf + 0.9], [bx + 2.1, 5.2, zf + 0.9]], [0.05, 0.045, 0.035, 0.015], "#3a3430", "#4a423c", 5));
  // escoras de porta velha, e a verga de viga
  p.push(viga(4.4, 0.34, 0.5, [bx, 3.4, zf + 0.75], [0, 0, 0.04], "#5a4028", "#8a6644")); for (const s of [-1, 1]) p.push(viga(0.3, 3.4, 0.34, [bx + s * 1.95, 1.7, zf + 0.82], [0, 0, s * -0.05], "#664a30", "#946e48"), viga(0.22, 2.2, 0.22, [bx + s * 2.5, 1.05, zf + 1.2], [0.2, 0, s * 0.45], "#5a4028", "#8a6644"));
  // entulho por cima do fosso: rampa de terra batida no meio, bloco caído dos lados
  p.push(pc(box(4.4, 0.16, 7.6), "#54443a", [bx, 0.07, zf + 3.1], { surf: SURF.terra, top: "#7c6a58" }));
  for (let i = 0; i < 12; i++) p.push(chato(cyl(0.7 + r() * 0.5, 0.8 + r() * 0.5, 0.14, 9), "#7c6a58", [bx + (i % 2 ? 1 : -1) * (1.9 + r() * 0.5), 0.066, zf + 1.4 + i * 0.5], [0, i, 0], "#7c6a58"));
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, z = zf + 1 + r() * 6.6, x = bx + s * (2.1 + r() * 2), k = 0.3 + r() * 0.42; p.push(...mv([wall(k * 1.6, k, k * 1.1, SURF.cantaria, i % 3 ? PE : "#7a766e", PET, [0, k * 0.36, 0], 0.09).rotateZ((r() - 0.5) * 0.5)], x, z, r() * 6)); }
  for (let i = 0; i < 9; i++) p.push(matacao(bx + (i % 2 ? 1 : -1) * (2.5 + r() * 1.7), 0, zf + 1.4 + r() * 5.4, 0.3 + r() * 0.3, 8380 + i));
  // o pavês de campainha: tranca de quem não tem porta. E a contagem dos dias, riscada na escora
  p.push(...mv(escudo(0, 0, 0, AZUL), bx - 2.9, 0.72, zf + 1.5, 0.25)); for (let i = 0; i < 12; i++) p.push(chato(box(0.02, 0.16, 0.01), "#e8dcc4", [bx + 1.83 + (i % 4) * 0.06, 2.3 - Math.floor(i / 4) * 0.24, zf + 1.0]));
  p.push(ferro(cyl(0.02, 0.02, 0.5, 5), [bx + 1.1, 3.05, zf + 0.98]), chato(cyl(0.12, 0.12, 0.24, 8), "#ffb648", [bx + 1.1, 2.7, zf + 0.98], [0, 0, 0], "#fff0b8"), ferro(cyl(0.05, 0.15, 0.1, 8), [bx + 1.1, 2.87, zf + 0.98]));
  S.lamps.push([bx + 1.1, 2.6, zf + 1.6 + AZ]);
  add(S, p), sombra(S, bx, zf + 1.4, 3.4, 0.6);
  for (const x of [-3, -2.4, 2.4, 3]) for (let z = 0; z <= 5; z++) S.block(bx + x, zf + 1 + z + AZ, 0.6);
  for (let x = -3; x <= 3; x++) S.block(bx + x, zf + AZ, 1.1);
}
// ------------------------------------------------------------------ Portão do Conde: onde ele espera que abram
function portao(S: Site) {
  const [cx, cz] = N.portao, p: Geo[] = [], r = rng(8401);
  // laje grande em roda, com o nome gasto
  for (let k = 0; k < 6; k++) { const R = k * 1.45, n = k ? Math.round((6.283 * R) / 1.5) : 1; for (let i = 0; i < n; i++) { if (k > 3 && r() < 0.14) continue; const a = (i / n) * 6.283 + k * 0.4; p.push(pc(box(1.42, 0.07, 1.38, 0.05), (i + k) % 3 ? "#6e6a64" : "#7c776e", [cx + Math.sin(a) * R * 1.12, 0.015, cz + 2 + Math.cos(a) * R], { surf: SURF.pedra, top: "#8e887e", r: [0, a, 0], seed: i + k * 9 })); } }
  mole(S, p); p.length = 0;
  // a poltrona do salão trazida pra fora, a mesinha com a vela, a bacia e a luva boa
  p.push(viga(0.9, 0.4, 0.8, [cx - 9, 0.42, cz + 4], [0, 0.7, 0], "#7a2a34", "#a84a54"), viga(0.95, 1.5, 0.2, [cx - 9.3, 1.05, cz + 3.7], [0, 0.7, 0], "#7a2a34", "#a84a54"), smooth(ball(0.1), OURO, [cx - 9.6, 1.86, cz + 4], 1, OUROT, DETAIL.metal), smooth(ball(0.1), OURO, [cx - 9, 1.86, cz + 3.4], 1, OUROT, DETAIL.metal));
  p.push(...mesa(cx - 7.6, cz + 5.2, 0.9, 0.7, 0.3), smooth(cyl(0.05, 0.06, 0.24, 8), "#f0e6cc", [cx - 7.7, 0.96, cz + 5.2], 1, "#fff8e0"), pano(0.24, 0.05, 0.14, "#e8e0d0", [cx - 7.3, 0.88, cz + 5.3], [0, 0.5, 0], "#fffaf0"));
  p.push(...espada(cx + 8.6, cz + 4.4, 0.3), ...espada(cx + 9.4, cz + 3.6, -0.4, 0.14), ...escudo(cx + 9.8, cz + 5, -0.6, AZUL, true)); S.lamps.push([cx - 7.7, 1.2, cz + 5.4 + AZ]);
  // onze riscos na laje: um por dia que veio desde que parou de voltar pra casa
  for (let i = 0; i < 11; i++) p.push(chato(box(0.05, 0.02, 0.5), "#4a443c", [cx - 6 + i * 0.22, 0.09, cz + 8 + (r() - 0.5) * 0.06], [0, (r() - 0.5) * 0.2, 0]));
  add(S, p), sombra(S, cx - 9, cz + 4, 1.4), sombra(S, cx - 7.6, cz + 5.2, 1);
  for (const s of [-1, 1]) { const q = [ferro(cyl(0.42, 0.24, 0.3, 10), [0, 1.3, 0]), ...[0, 1, 2].map((i) => tube([[Math.cos(i * 2.09) * 0.4, 0, Math.sin(i * 2.09) * 0.4], [0, 1.2, 0]], [0.035, 0.035], C.iron, C.ironT, 5, 0, DETAIL.metal))]; add(S, q, cx + s * 5, -297), S.flame([cx + s * 5, 1.45, -297 + AZ], 1.1, 9), S.block(cx + s * 5, -297 + AZ, 0.4), sombra(S, cx + s * 5, -297, 1); }
}
// ------------------------------------------------------------------ Barreira: do lado de lá é Ferrovale. A guerra não acabou: o porteiro é que cansou
function barreira(S: Site) {
  const [cx, cz] = N.barreira, X = cx - 9, p: Geo[] = [];
  muro(S, [X, cz - 14], [X, cz - 4.4], 3, 8501), muro(S, [X, cz + 4.4], [X, cz + 14], 3, 8502);
  for (const s of [-1, 1]) p.push(wall(1.8, 4.4, 1.6, SURF.cantaria, PE, PET, [X, 2.2, cz + s * 3.9], 0.05));
  // porta dupla: tábua de cá, chapa de ferro de lá. Uma folha aberta de cada lado, e a barra que trancava virou banco
  for (const s of [-1, 1]) { const f: Geo[] = []; for (let i = 0; i < 6; i++) f.push(viga(0.5, 3.3, 0.16, [0.28 + i * 0.5, 1.75, 0.06], [0, 0, 0], "#5a4028", "#8a6644", i)); f.push(chato(box(3, 3.4, 0.08), "#2a2628", [1.5, 1.75, -0.08], [0, 0, 0], "#4a4246"), ferro(box(2.9, 0.22, 0.08), [1.5, 0.8, 0.18]), ferro(box(2.9, 0.22, 0.08), [1.5, 2.7, 0.18])); p.push(...mv(f, X + 0.8, cz + s * 3.2, s * 0.18)); }
  p.push(ferro(box(4.8, 0.3, 0.3), [cx + 2, 0.5, cz + 6.4], [0, 0.1, 0]), pedra(0.6, 0.4, 0.6, [cx + 0.2, 0.2, cz + 6.6]), pedra(0.6, 0.4, 0.6, [cx + 3.8, 0.2, cz + 6.2], [0, 0, 0], 2), ...estandarte(cx - 5.6, 3.1, cz - 6.4, 1.3, 1.8), viga(1.6, 0.08, 0.08, [cx - 3.4, 3.1, cz - 6.4]), pano(1.3, 1.8, 0.05, "#8a2a24", [cx - 3.4, 2.15, cz - 6.38], [0, 0, 0], "#b8483a"), ...[-5.6, -3.4].map((d) => pau([cx + d, 1.55, cz - 6.5], 3.1, 0.07)), chato(box(0.5, 0.12, 0.02), "#1e1a1c", [cx - 3.4, 2.3, cz - 6.33]));
  p.push(...barris(cx + 7, cz - 5.4, 3, 8511), ...mv(caixas(8512), cx + 3, cz - 6.6, 0.3), ...lanca(cx - 6.6, cz + 5.6, 2.4, 0.06, 0));
  add(S, p), fogo(S, cx + 4, cz + 9, 0.8), placa(S, cx + 1, cz + 3.4, [Math.PI, 0]);
}
// ------------------------------------------------------------------ o que se vê de um lugar pro outro
function beira(S: Site) {
  const p: Geo[] = [], r = rng(8601);
  // marco de légua da estrada real: pedra caiada, topo azul
  for (const z of [280, 226, 170, 118, 60, 4, -56, -110, -164, -226]) { const x = altaX(z) - 3.8; if (noCaminho(x, z + AZ, 0.4)) continue; p.push(pedra(0.5, 1.1, 0.4, [x, 0.5, z], [0, 0.1, 0], 3), pano(0.54, 0.24, 0.44, z > 60 ? AZUL : VELHO, [x, 1.08, z], [0, 0.1, 0], z > 60 ? AZULT : VELHOT)), sombra(S, x, z, 0.8); }
  // o que caiu da fuga: escudo, capacete, bota, sempre mais longe do castelo
  for (const [z, s] of [[-140, 1], [-96, -1], [-30, 1], [30, -1], [88, 1], [150, -1]] as const) p.push(...escudo(altaX(z) + s * 4.4, z, r() * 6, r() < 0.5 ? AZUL : VELHO), ...lanca(altaX(z) + s * 5.8, z + 1, 1.8, 1.3, r() * 2));
  add(S, p).userData.soft = true;
  const q: Geo[] = [];
  cerca(q, S, [[120, 316], [128, 322], [128, 344], [112, 351]], 8611, 0.3), cerca(q, S, [[-190, 257], [-160, 257], [-146, 262]], 8612, 0.35), cerca(q, S, [[250, 72], [250, 96], [268, 97]], 8613, 0.3), cerca(q, S, [[-82, 146], [-60, 146], [-42, 150]], 8614, 0.3), cerca(q, S, [[36, 214], [38, 238], [60, 240]], 8615, 0.3), cerca(q, S, [[-236, 98], [-200, 97], [-196, 118]], 8616, 0.3);
  q.push(...telheiro(-34, 118, 4, 3, "palha", 8621, 2.3), feno(-35, 118, 1.1, 8622), feno(-33, 118.4, 0.9, 8623), ...telheiro(232, -28, 3.6, 2.8, "lasca", 8624, 2.2), ...sacos(231, -28, 3));
  add(S, q);
  barraca(S, 66, -40, 0.7, VELHO, VELHOT), fogo(S, 70, -37, 0.8), barraca(S, -118, -128, -0.5, "#8a7a5a", "#b8a47c");
  palicada(S, [[-70, -240], [-56, -236], [-44, -238]], [], 2.1), palicada(S, [[6, -238], [18, -236], [30, -240]], [], 2.1);
  placa(S, altaX(262) + 4.4, 266, [0, Math.PI, Math.PI / 2]), placa(S, altaX(188) - 4.4, 192, [Math.PI, Math.PI / 2]), placa(S, altaX(66) - 4.4, 70, [Math.PI, Math.PI / 2]), placa(S, altaX(24) + 4.4, 28, [0, Math.PI / 2]), placa(S, altaX(-94) + 4.4, -90, [0, Math.PI / 2]), placa(S, altaX(-214) + 4.4, -210, [0, Math.PI / 2]);
}
export function* buildMarcosAltamonte(S: Site, spin: WorldBuild["spinners"]): Generator<void> {
  usaMapa(AZ, noCaminho);
  for (const f of [penhora, seara, castelo, portao, barreira]) f(S), yield;
  yield* altamonteLugares(S, spin);
  beira(S);
}

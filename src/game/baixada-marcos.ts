import * as THREE from "three";
import { CRIPTA_ENTRADA } from "../sim/data/cripta";
import { DETAIL } from "./detail";
import { C, arch, house, pc, roof, spire, wall } from "./kit";
import { SURF } from "./surface";
import { barrelGeo, hayGeo, rng, woodpileGeo } from "./props";
import { boulder, deadTree, placed, tube } from "./flora";
import { type Site, ball, box, carroca, cyl, lathe, pot, sack, smooth } from "./village";
import { BZ, MARCOS_B as M, ROCAS, baixadaX, noCaminho } from "../sim/data/baixada";
import { add, barraca, caixas, cerca, fogo, mv, osso, pau, pedra, placa, sombra, usaMapa, viga, vigia } from "./estrada-marcos";

// Construções e marcos da Baixada dos Corvos (história em sim/data/baixada.ts), um grupo por lugar. Posições em z local.
// Duas épocas: a vila que parou numa noite, sessenta anos atrás; e a porteira, onde Tresvias acampou este mês.
type V3 = [number, number, number];
type Geo = THREE.BufferGeometry;
type P2 = readonly [number, number];
const PR = "#17141d", PRT = "#332c42", ABO = "#c8641c", ABOT = "#f0a03c", TER = "#3e2e20", TERT = "#5e4832", RB = "#b8a684", BR = "#d8d0c0", BRT = "#f4eee0", LUTO = "#4a4450", AZ = "#3f5f88", AZT = "#6a8ab0";
const chato = (g: Geo, c: string, p: V3, r: V3 = [0, 0, 0]) => pc(g, c, p, { tex: 0, top: c, vary: 0, r });
const pano = (w: number, h: number, d: number, c: string, p: V3, r: V3 = [0, 0, 0], t = c) => pc(box(w, h, d, Math.min(w, h, d) * 0.3), c, p, { surf: SURF.pano, top: t, r });

// ------------------------------------------------------------------ peças que se repetem
// corvo pousado
const corvo = (x: number, y: number, z: number, ry: number, k = 1): Geo[] => mv([smooth(ball(0.12), PR, [0, 0.14, 0], [0.85, 0.8, 1.5], PRT), smooth(ball(0.08), PR, [0, 0.27, 0.14], 1, PRT), smooth(new THREE.ConeGeometry(0.03, 0.13, 6), "#6a5a3a", [0, 0.26, 0.26], 1, "#9a8a5a", DETAIL.none, [Math.PI / 2, 0, 0]), smooth(new THREE.ConeGeometry(0.07, 0.24, 5), PR, [0, 0.13, -0.24], [1, 1, 0.4], PRT, DETAIL.none, [-Math.PI / 2 - 0.2, 0, 0])].map((g) => g.scale(k, k, k)), x, z, ry, y);
const abobora = (x: number, z: number, k: number, s = 0): Geo[] => mv([...[0, 1, 2, 3, 4, 5].map((i) => smooth(ball(0.2), i % 2 ? ABO : "#b4540f", [Math.cos(i * 1.047) * 0.13, 0.19, Math.sin(i * 1.047) * 0.13], [0.8, 0.95, 0.8], ABOT)), tube([[0, 0.34, 0], [0.03, 0.44, 0], [0.09, 0.48, 0.02]], [0.035, 0.028, 0.02], "#5a6a34", "#8a9a54", 5)].map((g) => g.scale(k, k, k)), x, z, s);
// cruz de pau ou lápide; `v` escolhe o desenho e o tanto que tombou
function lapide(x: number, z: number, v: number, r: () => number): Geo[] {
  const t = (r() - 0.5) * 0.26, a = (r() - 0.5) * 0.3, p: Geo[] = v % 5 < 2
    ? [pau([0, 0.5, 0], 1.0, 0.045), viga(0.62, 0.09, 0.07, [0, 0.7, 0])]
    : v % 5 === 4 ? [pc(box(0.62, 0.24, 0.3, 0.05), "#7a7670", [0, 0.1, 0], { surf: SURF.pedra, top: "#a8a298" }), pc(box(0.16, 1.05, 0.14, 0.03), "#86827a", [0, 0.72, 0], { surf: SURF.pedra, top: "#b8b2a6" }), pc(box(0.58, 0.16, 0.14, 0.03), "#86827a", [0, 0.92, 0], { surf: SURF.pedra, top: "#b8b2a6" })]
    : [pc(arch(0.62, 0.92, 0.16), "#85817a", [0, 0, -0.08], { surf: SURF.pedra, top: "#b4aea2", seed: v }), ...[0.6, 0.48, 0.36].map((y, i) => chato(box(0.36 - i * 0.07, 0.03, 0.02), "#4e4a46", [0, y, 0.09]))];
  return mv(p, x, z, a, 0, 0.05, t);
}
const cova = (x: number, z: number, r: () => number, cheia: boolean): Geo[] => cheia
  ? [pc(new THREE.SphereGeometry(0.5, 12, 6), TER, [x, 0, z + 0.95], { surf: SURF.terra, top: TERT, s: [1, 0.42, 1.75] })]
  : [chato(box(0.92, 0.03, 1.86), "#0d0a08", [x, 0.03, z + 1.05]), ...[-1, 1].map((s) => pc(box(0.16, 0.1, 2.05, 0.03), TER, [x + s * 0.54, 0.05, z + 1.05], { surf: SURF.terra, top: TERT })), pc(box(1.2, 0.1, 0.16, 0.03), TER, [x, 0.05, z + 2.06], { surf: SURF.terra, top: TERT }), pc(new THREE.SphereGeometry(0.55, 12, 6), TER, [x + 1.12, 0, z + 1.1], { surf: SURF.terra, top: TERT, s: [0.7, 0.72, 1.4] }), ...[0, 1, 2].map((i) => placed(boulder(900 + i, 1, "#5a4a3a", "#7e6a52", null), [x + 1 + (r() - 0.5) * 0.7, 0.3, z + 0.6 + r()], 0.12, i))];
const pa = (x: number, z: number, ry: number, y = 0): Geo[] => mv([pau([0, 0.75, 0], 1.3, 0.028), pau([0, 1.4, 0], 0.26, 0.024, [0, 0, Math.PI / 2]), pc(box(0.27, 0.36, 0.035, 0.02), "#5a5c66", [0, 0.06, 0], { surf: SURF.ferro, top: "#9a9da8" })], x, z, ry, y, 0.16);
// lampião de poste, apagado há muito tempo ou aceso
function lampiao(S: Site, x: number, lz: number, aceso: boolean) {
  add(S, [pau([0, 1.15, 0], 2.3, 0.06), viga(0.5, 0.07, 0.07, [0.2, 2.2, 0]), pc(box(0.2, 0.28, 0.2, 0.03), aceso ? "#ffd070" : "#5a564e", [0.4, 1.94, 0], { tex: 0, top: aceso ? "#fff0b0" : "#7a766c" }), pc(box(0.26, 0.05, 0.26, 0.02), C.iron, [0.4, 2.11, 0], { surf: SURF.ferro, top: C.ironT })], x, lz), sombra(S, x, lz, 0.7, 0.5);
  if (aceso) S.lamps.push([x + 0.4, 1.94, lz + BZ]);
}
// casa largada: a do kit, apagada; o telhado de umas cedeu e mostra o caibro
function casa(S: Site, x: number, lz: number, o: Parameters<typeof house>[0], cruz = true) {
  const h = house({ dark: true, flowers: false, moss: 1, shutter: "#4e4a44", ...o });
  add(S, h.geo, x, lz);
  for (let i = Math.ceil(x - o.w / 2); i <= x + o.w / 2; i++) for (let j = Math.ceil(lz - o.d / 2); j <= lz + o.d / 2; j++) S.block(i, j + BZ, 0.45);
  sombra(S, x, lz, Math.max(o.w, o.d) * 0.74, 0.72);
  // risco de cal na porta de onde teve febre: um traço por pessoa
  if (cruz && typeof o.door === "number") add(S, [chato(box(0.5, 0.05, 0.02), "#e8e0d0", [o.door, 1.5, 0]), chato(box(0.05, 0.62, 0.02), "#e8e0d0", [o.door, 1.42, 0])], x, lz + o.d / 2 + 0.2).userData.soft = true;
  add(S, corvo(o.w * 0.18, h.top - 0.12, 0, x, 1.1), x, lz).userData.soft = true;
}
// ruína: só as paredes, com os caibros caídos dentro
function ruina(S: Site, x: number, lz: number, w: number, d: number, seed: number) {
  const p: Geo[] = [], r = rng(seed);
  const pr = (W: number, H: number, D: number, q: V3) => p.push(wall(W, H, D, SURF.alvenaria, "#7a7064", "#a0947f", [q[0], H / 2, q[2]], 0.05));
  pr(w, 2.3, 0.45, [0, 0, -d / 2]), pr(0.45, 1.7, d, [-w / 2, 0, 0]), pr(0.45, 1.1, d * 0.7, [w / 2, 0, -d * 0.15]), pr(w * 0.32, 1.3, 0.45, [-w * 0.34, 0, d / 2]), pr(w * 0.26, 0.7, 0.45, [w * 0.37, 0, d / 2]);
  for (let i = 0; i < 6; i++) p.push(viga(d * 0.9, 0.15, 0.17, [(r() - 0.5) * w * 0.6, 0.3 + r() * 0.8, (r() - 0.5) * d * 0.5], [(r() - 0.5) * 0.3, r() * 3, (r() - 0.5) * 0.8], "#3a2c24", "#5e4a3a", i));
  for (let i = 0; i < 9; i++) p.push(pedra(0.5, 0.3, 0.4, [(r() - 0.5) * (w + 2), 0.12, d / 2 + (r() - 0.4) * 1.6], [r(), r() * 6, r()], i));
  add(S, p, x, lz), add(S, corvo(-w / 2, 1.72, d * 0.2, 1.2), x, lz).userData.soft = true, sombra(S, x, lz, Math.max(w, d) * 0.7, 0.7);
}

// ------------------------------------------------------------------ Porteira da Baixada: o acampamento de Tresvias
function porteira(S: Site) {
  const p: Geo[] = [];
  // a porteira de verdade, aberta, e a cerca que nunca foi até o fim
  for (const s of [-1, 1]) p.push(viga(0.34, 2.9, 0.34, [-111, 1.4, 64 + s * 2.6]));
  p.push(viga(0.3, 0.26, 6.2, [-111, 2.9, 64]), ...mv([viga(2.4, 0.1, 0.07, [1.2, 0.4, 0]), viga(2.4, 0.1, 0.07, [1.2, 0.85, 0]), viga(2.4, 0.1, 0.07, [1.2, 1.3, 0]), viga(2.6, 0.1, 0.06, [1.2, 0.85, 0.02], [0, 0, 0.38]), viga(0.12, 1.2, 0.09, [2.35, 0.85, 0])], -110.8, 61.4, -0.5));
  cerca(p, S, [[-111, 58], [-104, 54], [-92, 52], [-80, 54]], 81, 0.18), cerca(p, S, [[-111, 70], [-106, 78], [-96, 81]], 82, 0.18);
  // mesa do livro: quem entra assina, pra dar por falta de quem não voltar
  p.push(viga(1.3, 0.08, 0.7, [-104.4, 0.82, 67.4]), ...[-0.5, 0.5].map((d) => viga(0.1, 0.8, 0.55, [-104.4 + d, 0.4, 67.4])), pc(box(0.5, 0.05, 0.36, 0.01), "#5a2a24", [-104.4, 0.88, 67.4], { surf: SURF.couro, top: "#e8dcbc" }), smooth(cyl(0.04, 0.05, 0.1, 8), "#2a2a30", [-104, 0.91, 67.3]));
  // cruzes prontas, encostadas: vieram trazer os nomes de volta
  for (let i = 0; i < 9; i++) p.push(...mv([pau([0, 0.5, 0], 1.1, 0.04, [0, 0, 0], "#a88058", "#d0a878"), viga(0.55, 0.08, 0.05, [0, 0.72, 0], [0, 0, 0], "#a88058", "#d0a878")], -99.8 + (i % 5) * 0.3, 77.4 + Math.floor(i / 5) * 0.3, 0.05, 0, -0.3));
  p.push(viga(2, 0.1, 0.1, [-99.2, 0.62, 76.9]));
  // boticária e ferreiro debaixo do mesmo toldo
  for (const [a, b] of [[-2.7, -0.8], [2.7, -0.8], [-2.7, 0.8], [2.7, 0.8]] as const) p.push(pau([-88 + a, 1.15, 57.4 + b], 2.4, 0.06));
  p.push(...mv(roof({ w: 5.6, d: 1.9, rise: 0.6, y: 2.25, kind: "palha", seed: 12, over: 0.35, gable: 0.2 }), -88, 57.4), viga(2.3, 0.88, 0.6, [-89.5, 0.44, 58], [0, 0, 0], C.plank, C.plankT));
  for (let i = 0; i < 6; i++) p.push(smooth(ball(0.1), ["#c8404e", "#4a8ac8", "#5aa86a"][i % 3], [-90.4 + i * 0.35, 1.0, 58], [1, 1.25, 1], "#ffffff", DETAIL.none));
  p.push(smooth(cyl(0.3, 0.34, 0.56, 12), "#5e4632", [-86.4, 0.28, 58], 1, "#8a6a48", DETAIL.bark), pc(box(0.78, 0.2, 0.26, 0.04), "#5a5c66", [-86.4, 0.68, 58], { surf: SURF.ferro, top: "#8a8d98" }));
  p.push(...mv(caixas(151), -83.6, 78.2, 0.4), ...mv([placed(woodpileGeo(16), [0, 0, 0], 1)], -98.6, 58.8, 0.2), ...mv([placed(hayGeo(6), [0, 0, 0], 1)], -78.4, 75.6, 0.5), placed(barrelGeo(5), [-84.6, 0, 58.2], 1));
  for (const [dx, dz, ry] of [[1.8, 1.4, 0.7], [-1.8, 1.5, 2.3], [0.2, -2, 0.05]] as const) p.push(smooth(cyl(0.2, 0.22, 1.7, 9), "#6a4e36", [-92 + dx, 0.2, 69.4 + dz], 1, "#94714e", DETAIL.bark, [0, ry, Math.PI / 2]));
  add(S, p);
  fogo(S, -92, 69.4, 1.05, true);
  barraca(S, -97.6, 73, 0.4, "#9a8a64", "#d0c094"), barraca(S, -88, 76.4, -0.15, "#7a8a94", "#b0c0c8"), barraca(S, -83.4, 71.6, -0.7, "#9a7a5a", "#d0ac84");
  vigia(S, -103.4, 73.6, 0.4, AZ, AZT);
  add(S, carroca(true), -79.4, 70.2, 0.5), sombra(S, -79.4, 70.2, 3);
  lampiao(S, -107.6, 60.4, true), lampiao(S, -80.4, 61.2, true);
  placa(S, -75.4, 67.6, [0, 0.6, Math.PI]);
}
// ------------------------------------------------------------------ 1 e 9 · roças com espantalho; 3 · aboboral
function sulcos(S: Site, i: number, seed: number, planta: (x: number, z: number, r: () => number) => Geo[]) {
  const [cx, cz, w, h] = ROCAS[i], p: Geo[] = [], r = rng(seed);
  for (let z = -h + 1; z < h; z += 1.6) for (let x = -w + 1; x < w; x += 1.1) if (!noCaminho(cx + x, cz + z + BZ, 0.7) && r() < 0.62) p.push(...planta(cx + x + (r() - 0.5) * 0.4, cz + z + (r() - 0.5) * 0.3, r));
  if (p.length) add(S, p).userData.soft = true;
}
// divisa de pedra tirada da terra, baixa e com falha
function divisa(S: Site, pts: P2[], seed: number) {
  const p: Geo[] = [], r = rng(seed);
  for (let k = 0; k + 1 < pts.length; k++) {
    const [ax, az] = pts[k], [bx, bz] = pts[k + 1], n = Math.round(Math.hypot(bx - ax, bz - az) / 0.62);
    for (let i = 0; i < n; i++) {
      const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n;
      if (noCaminho(x, z + BZ, 0.6) || r() < 0.14) continue;
      p.push(placed(boulder(700 + (i % 9), 1, "#6e685e", "#9c9486", i % 3 ? null : "#6a6c3c", 0.8, 0.6), [x + (r() - 0.5) * 0.12, 0.16, z + (r() - 0.5) * 0.12], 0.34 + r() * 0.12, r() * 6));
      if (r() < 0.55) p.push(placed(boulder(710 + (i % 7), 1, "#767066", "#a8a090", null, 0.8, 0.6), [x, 0.5, z], 0.25 + r() * 0.08, r() * 6));
      if (i % 2 === 0) S.block(x, z + BZ, 0.4), S.shade(x, z + BZ, 0.9, 0.5), S.bare(x, z + BZ, 0.6);
    }
  }
  if (p.length) add(S, p);
}
const toco = (alto: number) => (x: number, z: number, r: () => number): Geo[] => [tube([[x, 0, z], [x + (r() - 0.5) * 0.2, alto * (0.6 + r() * 0.4), z + (r() - 0.5) * 0.2]], [0.035, 0.018], "#8a7444", "#c8ac6c", 4), ...(alto > 0.8 && r() < 0.6 ? [tube([[x, alto * 0.5, z], [x + 0.22, alto * 0.62, z + 0.06], [x + 0.36, alto * 0.4, z + 0.1]], [0.012, 0.045, 0.008], "#a08a50", "#d8c07c", 4)] : [])];
function roca(S: Site) {
  sulcos(S, 0, 801, toco(0.62));
  divisa(S, [[-73, 87], [-73, 107], [-43, 107], [-43, 88]], 811);
  const p: Geo[] = [];
  // o varal do quintal: a roupa que ia pros espantalhos
  p.push(pau([-48, 1, 109.4], 2, 0.06), pau([-42.4, 1, 109.4], 2, 0.06), pau([-45.2, 1.86, 109.4], 5.6, 0.012, [0, 0, Math.PI / 2], "#b89a68", "#d8c090"));
  for (const [i, c] of ["#8a4a3a", "#4a5a78", "#b8a888", "#5a6a4a"].entries()) p.push(pano(0.8, 0.95, 0.05, c, [-47 + i * 1.2, 1.36, 109.4], [0.06, 0.05 * i, 0.03 * (i - 1)]), pano(0.24, 0.5, 0.05, c, [-47.5 + i * 1.2, 1.5, 109.42], [0, 0, 0.35]), pano(0.24, 0.5, 0.05, c, [-46.5 + i * 1.2, 1.5, 109.42], [0, 0, -0.35]));
  // arado parado no meio do sulco, com o arreio ainda preso
  p.push(...mv([viga(2.1, 0.13, 0.13, [0, 0.52, 0], [0, 0, 0.12]), pc(new THREE.ConeGeometry(0.2, 0.75, 4), "#5a5c66", [-0.75, 0.15, 0], { surf: SURF.ferro, top: "#8a8d98", r: [0, 0, 2.2] }), pau([-1.15, 0.8, 0.2], 1.1, 0.04, [0.25, 0, 0.7]), pau([-1.15, 0.8, -0.2], 1.1, 0.04, [-0.25, 0, 0.7])], -66, 102.4, 0.1));
  add(S, p), sombra(S, -66, 102.4, 1.2);
}
function aboboral(S: Site) {
  sulcos(S, 1, 802, (x, z, r) => (r() < 0.42 ? abobora(x, z, 0.75 + r() * 0.7, r() * 6) : [tube([[x - 0.4, 0.05, z], [x, 0.16, z + 0.15], [x + 0.45, 0.06, z - 0.05]], [0.022, 0.026, 0.014], "#4e6a34", "#7a9450", 5), ...[-0.25, 0.2].map((d) => smooth(ball(0.17), "#4e6a34", [x + d, 0.17, z + d], [1.1, 0.24, 1], "#8aa058", DETAIL.none, [0.2, d * 9, 0.2]))]));
  divisa(S, [[-27, 81], [-27, 98], [0, 98]], 812);
  const p: Geo[] = [];
  // a primeira vala da febre foi aqui. Depois plantaram em cima, e nunca deu tanto
  for (const [x, z] of [[-24.6, 95.6], [-22.4, 96], [-20.2, 95.7]] as const) p.push(...lapide(x, z, 0, rng(Math.round(x * 9))));
  p.push(...mv([...abobora(0, 0, 3.1)], -4.6, 95.2, 0.4)), S.block(-4.6, 95.2 + BZ, 0.95), sombra(S, -4.6, 95.2, 1.6);
  p.push(...mv([placed(barrelGeo(9), [0, 0, 0], 0.9)], -1.6, 80.6), smooth(lathe([[0.001, 0], [0.34, 0], [0.45, 0.45], [0.39, 0.45], [0.001, 0.3]], 12), "#9a7444", [-2.8, 0, 81], 1, "#c49a62", DETAIL.cloth), ...abobora(-2.8, 81, 0.85));
  add(S, p);
}
// pé de milho morto em pé: colmo, folha caída que o vento rasgou, pendão e, às vezes, a espiga que ninguém colheu
const milho = (x: number, z: number, r: () => number): Geo[] => {
  if (r() < 0.2) return toco(0.5)(x, z, r); // este já quebrou
  const h = 1.55 + r() * 0.75, lx = (r() - 0.5) * 0.45, lz = (r() - 0.5) * 0.3, a0 = r() * 6.28, at = (k: number): V3 => [x + lx * k * k, h * k, z + lz * k * k];
  const p: Geo[] = [tube([at(0), at(0.5), at(1)], [0.05, 0.042, 0.02], "#8a7040", "#cdb06c", 5)];
  for (let i = 0; i < 5; i++) {
    const [bx, by, bz] = at(0.26 + i * 0.15), a = a0 + i * 2.5, c = Math.cos(a), s = Math.sin(a), L = 0.42 + r() * 0.22;
    p.push(tube([[bx, by, bz], [bx + c * L * 0.55, by + 0.2, bz + s * L * 0.55], [bx + c * L, by - 0.02, bz + s * L], [bx + c * L * 1.12, by - 0.42, bz + s * L * 1.12]], [0.02, 0.062, 0.05, 0.008], i % 2 ? "#a08848" : "#8c7846", i % 2 ? "#e0c67e" : "#c8ae6a", 4));
  }
  const [tx, ty, tz] = at(1);
  for (let i = 0; i < 3; i++) p.push(tube([[tx, ty - 0.02, tz], [tx + Math.cos(i * 2.1) * 0.13, ty + 0.26, tz + Math.sin(i * 2.1) * 0.13]], [0.016, 0.009], "#7a5e34", "#b89458", 3));
  if (r() < 0.3) { const [ex, ey, ez] = at(0.5); p.push(tube([[ex + 0.04, ey, ez + 0.04], [ex + 0.13, ey + 0.13, ez + 0.1], [ex + 0.2, ey + 0.29, ez + 0.14]], [0.05, 0.075, 0.02], "#b8a058", "#ecd890", 6)); }
  return p;
};
function milharal(S: Site) {
  sulcos(S, 2, 803, milho);
  divisa(S, [[-93, -9], [-93, -32], [-66, -32]], 813);
  // silo de vara, aberto, só com sabugo
  const p: Geo[] = [];
  for (let i = 0; i < 16; i++) if (i !== 4 && i !== 5) p.push(pau([Math.cos(i * 0.393) * 1.5, 1.2, Math.sin(i * 0.393) * 1.5], 2.4, 0.06));
  p.push(spire(2.1, 1.3, 14, "palha", [0, 2.3, 0], 5), smooth(new THREE.TorusGeometry(1.5, 0.05, 5, 22), "#6a4e36", [0, 1.2, 0], 1, "#94714e", DETAIL.wood, [Math.PI / 2, 0, 0]));
  add(S, p, -90.4, -35.4), S.block(-90.4, -35.4 + BZ, 1.5), sombra(S, -90.4, -35.4, 2.4);
}
// ------------------------------------------------------------------ 2 · Viveiro Aberto
function viveiro(S: Site) {
  const p: Geo[] = [], r = rng(822), [cx, cz] = M.viveiro;
  // três gaiolões de vara, com a porta escancarada: abriram todas na mesma manhã
  for (const [x, z, w, a] of [[-10.4, -5.6, 5.4, 0.15], [6.6, -8, 6.2, -0.08], [-9.6, 7.4, 4.8, -0.2]] as const) {
    const q: Geo[] = [], d = 3, h = 2.7;
    for (let i = 0; i <= Math.round(w / 0.34); i++) for (const s of [-1, 1]) if (s < 0 || Math.abs(i * 0.34 - w / 2) > 0.75) q.push(pau([-w / 2 + i * 0.34, h / 2, (s * d) / 2], h, 0.028, [0, 0, (r() - 0.5) * 0.03]));
    for (let i = 1; i < Math.round(d / 0.34); i++) for (const s of [-1, 1]) q.push(pau([(s * w) / 2, h / 2, -d / 2 + i * 0.34], h, 0.028));
    for (const y of [0.12, 1.4, h]) for (const s of [-1, 1]) q.push(viga(w + 0.15, 0.11, 0.11, [0, y, (s * d) / 2]), viga(0.11, 0.11, d, [(s * w) / 2, y, 0]));
    for (let i = 0; i < 5; i++) q.push(viga(0.08, 0.08, d, [-w / 2 + ((i + 0.5) * w) / 5, h + 0.06, 0]));
    // folha da porta caída, poleiros, e penas no chão
    q.push(...mv([...[0, 1, 2, 3].map((i) => pau([i * 0.32, 1, 0], 2, 0.026)), viga(1.1, 0.09, 0.07, [0.48, 0.3, 0]), viga(1.1, 0.09, 0.07, [0.48, 1.7, 0])], 0.7, d / 2 + 0.2, -1.1), pau([-w * 0.2, 1.7, 0], d, 0.035, [Math.PI / 2, 0, 0]), pau([w * 0.24, 1.2, 0], d, 0.035, [Math.PI / 2, 0, 0]));
    for (let i = 0; i < 14; i++) q.push(chato(box(0.05, 0.012, 0.24, 0.003), i % 3 ? PR : PRT, [(r() - 0.5) * w, 0.03, (r() - 0.5) * d], [0, r() * 6, 0]));
    add(S, [...q, ...corvo(-w * 0.3, h + 0.1, 0, 2, 1.1), ...(w > 5 ? corvo(w * 0.35, h + 0.1, 0.4, -0.6) : [])], cx + x, cz + z, a), sombra(S, cx + x, cz + z, w * 0.62, 0.6);
  }
  // gaiolas de descer pra mina, empilhadas e nunca entregues
  for (const [x, y, z] of [[0, 0, 0], [0.7, 0, 0.1], [1.4, 0, -0.05], [0.35, 0.62, 0], [1.05, 0.62, 0.05], [2.4, 0, 0.6]] as const) {
    const o: V3 = [cx + 5 + x, y, cz + 6.4 + z];
    for (let i = 0; i < 9; i++) p.push(tube([[o[0] + Math.cos(i * 0.698) * 0.24, y + 0.04, o[2] + Math.sin(i * 0.698) * 0.24], [o[0] + Math.cos(i * 0.698) * 0.24, y + 0.4, o[2] + Math.sin(i * 0.698) * 0.24], [o[0], y + 0.56, o[2]]], [0.012, 0.012, 0.01], "#8a7a4a", "#c8b478", 4));
    p.push(smooth(cyl(0.26, 0.26, 0.04, 14), "#7a5c3e", [o[0], y + 0.03, o[2]], 1, "#a88456"));
  }
  p.push(pot("#8a6a50", [cx + 1.6, 0, cz + 8], 1.2), sack("#a89468", [cx + 8.4, 0, cz + 7.4], 1), sack("#b8a478", [cx + 9, 0, cz + 6.9], 0.9), viga(1.6, 0.3, 0.4, [cx - 1.4, 0.16, cz + 8.2], [0, 0.3, 0]));
  add(S, p);
  for (const x of [-0, 1, 2]) S.block(cx + 5 + x, cz + 6.5 + BZ, 0.45);
}
// ------------------------------------------------------------------ Lagoa seca: o bote onde a água deixou
function lagoaSeca(S: Site) {
  const p: Geo[] = [], r = rng(833), [x, z] = [-29, 34];
  // barro rachado em placas
  for (let i = 0; i < 330; i++) {
    const a = i * 2.39996, d = Math.sqrt((i + 0.5) / 330) * 12.2;
    p.push(pc(cyl(0.36 + r() * 0.16, 0.42 + r() * 0.16, 0.07, 5 + (i % 3)), i % 4 ? "#86745a" : "#7a684e", [x + Math.cos(a) * d, 0.0, z + (Math.sin(a) * d) / 1.15], { surf: SURF.terra, top: i % 4 ? "#b8a484" : "#a89474", r: [(r() - 0.5) * 0.1, r() * 6, (r() - 0.5) * 0.1] }));
  }
  add(S, p).userData.soft = true;
  const b: Geo[] = [], casco = (t: number, s: number): V3 => { const w = 0.72 * Math.sin(Math.PI * (0.12 + t * 0.8)) ** 0.7; return [-1.7 + t * 3.4, 0.62 + (t - 0.5) ** 2 * 0.7, s * w]; };
  for (const s of [-1, 1]) for (let y = 0; y < 3; y++) b.push(tube([0, 0.25, 0.5, 0.75, 1].map((t) => { const q = casco(t, s); return [q[0], q[1] - y * 0.19, q[2] * (1 - y * 0.24)] as V3; }), [0.08, 0.11, 0.11, 0.11, 0.08], y % 2 ? "#5e6a72" : "#4e5a64", "#8a98a0", 5, 0, DETAIL.wood));
  b.push(viga(3, 0.08, 0.5, [0, 0.16, 0], [0, 0, 0], "#5a4a3a", "#7e6a54"), ...[-0.7, 0.5].map((q) => viga(0.26, 0.06, 1.2, [q, 0.5, 0])), pau([0.4, 0.62, 0.5], 2.6, 0.035, [0, 0.3, Math.PI / 2 + 0.1]));
  add(S, mv(b, 0, 0, 0, 0, 0.22), x + 1.4, z + 1.6, 0.6), S.block(x + 0.6, z + 2.1 + BZ, 0.8), S.block(x + 2.2, z + 1.1 + BZ, 0.8), sombra(S, x + 1.4, z + 1.6, 2);
  // trapiche que hoje dá no seco
  const t: Geo[] = [];
  for (let i = 0; i < 6; i++) t.push(viga(1.3, 0.08, 0.6, [0, 0.62, i * 0.66], [0, 0, (r() - 0.5) * 0.07], C.plank, "#9a8468", i)), i % 2 || t.push(pau([-0.55, 0.25, i * 0.66], 1.1, 0.07), pau([0.55, 0.25, i * 0.66], 1.1, 0.07));
  add(S, t, x + 2.6, z - 13.4), sombra(S, x + 2.6, z - 11.6, 1.7);
  for (let i = 0; i < 4; i++) S.block(x + 2.6, z - 13 + i + BZ, 0.6);
}
// ------------------------------------------------------------------ 4 · Curral da Espera
function curral(S: Site) {
  const p: Geo[] = [], r = rng(844), [cx, cz] = M.curral;
  cerca(p, S, [[28, 108], [28, 90], [40, 88.6]], 84, 0.22), cerca(p, S, [[44, 88.6], [56, 89], [57, 108], [28, 108]], 85, 0.2);
  // casinhas em fila, cada uma com a corrente; nome em cima da porta
  for (let i = 0; i < 6; i++) {
    const x = 31 + i * 4.2, z = 105.4;
    p.push(...mv([viga(1.2, 0.85, 1.2, [0, 0.42, 0], [0, 0, 0], "#6a5038", "#94724e", i), chato(arch(0.6, 0.62, 0.04), "#120d0b", [0, 0.03, 0.6]), ...roof({ w: 1.2, d: 1.3, rise: 0.5, y: 0.84, kind: "lasca", seed: i, over: 0.16, gable: 0.12, turn: true }), pc(box(0.62, 0.16, 0.03), "#c8b48c", [0, 0.84, 0.66], { tex: 0 })], x, z, (r() - 0.5) * 0.16));
    for (let k = 0; k < 7; k++) p.push(smooth(new THREE.TorusGeometry(0.07, 0.02, 4, 8), "#5a4a42", [x + 0.75 + Math.sin(k) * 0.12, 0.05, z + 0.7 - k * 0.32], 1, "#8a6e5c", DETAIL.metal, [k % 2 ? 1.5 : 0.3, 0, k]));
    p.push(smooth(lathe([[0.001, 0.02], [0.2, 0], [0.24, 0.12], [0.19, 0.1]], 12), "#7a7468", [x - 0.8, 0, z - 1.3], 1, "#a8a090"));
    S.block(x, z + BZ, 0.85), sombra(S, x, z, 1.3);
  }
  for (let i = 0; i < 16; i++) p.push(...osso(cx + (r() - 0.5) * 22, cz + (r() - 0.6) * 12, r() * 6, 0.8));
  add(S, p);
  ruina(S, 64.4, 101, 5.6, 4.4, 1844);
}
// ------------------------------------------------------------------ 5 · Casas de Baixo
function casas(S: Site) {
  casa(S, 24, 62, { w: 5.6, d: 4.2, roof: "palha", walls: "reboco", color: RB, door: 0.6, seed: 501, h: 2.4 });
  casa(S, 36, 65, { w: 6.4, d: 4.4, roof: "telhaVelha", walls: "enxaimel", color: "#b09c7c", door: -1, seed: 502 });
  casa(S, 50.4, 60.4, { w: 5.4, d: 4.4, roof: "lasca", walls: "pedra", door: 0.4, seed: 503 });
  ruina(S, 50, 43, 6, 4.6, 1851);
  casa(S, 35, 37.6, { w: 6, d: 4.2, roof: "telhaVelha", walls: "reboco", color: "#a89078", door: 1, seed: 505 });
  const p: Geo[] = [], r = rng(855);
  // três mesas postas do lado de fora: jantavam na rua, de calor. Pratos no lugar
  for (const [x, z, a] of [[29.6, 57.4, 0.1], [43, 57, -0.15], [40.4, 44, 0.3]] as const) {
    p.push(...mv([viga(1.7, 0.08, 0.8, [0, 0.76, 0], [0, 0, 0], C.plank, "#a08a6c"), ...[-0.65, 0.65].map((q) => viga(0.09, 0.74, 0.65, [q, 0.37, 0])), ...[-0.5, 0, 0.5].flatMap((q) => [-0.24, 0.24].map((b) => smooth(cyl(0.12, 0.08, 0.03, 12), "#b8b0a0", [q, 0.82, b], 1, "#e4dccc"))), viga(1.5, 0.07, 0.26, [0, 0.42, 0.78]), viga(1.5, 0.07, 0.26, [0.1, 0.2, -0.85], [0.9, 0.1, 0])], x, z, a));
    S.block(x, z + BZ, 0.8), sombra(S, x, z, 1.4, 0.6);
  }
  for (let i = 0; i < 5; i++) p.push(pot(i % 2 ? "#8a5a40" : "#9a7a5a", [22 + r() * 30, 0, 58.6 + r() * 1.4], 0.8 + r() * 0.4));
  add(S, p);
  lampiao(S, 30, 48.4, false), lampiao(S, 45.4, 52.6, false);
}
// ------------------------------------------------------------------ 6 · Moinho do Noivo
function moinho(S: Site) {
  const x = 98, z = 74, p: Geo[] = [];
  p.push(pc(lathe([[2.9, 0], [2.95, 0.5], [2.6, 0.6], [2.1, 5.6], [2.15, 5.7]], 18), "#a89a80", [0, 0, 0], { surf: SURF.reboco, top: "#cabd9e" }), pc(lathe([[3.05, 0], [3.0, 0.9], [2.75, 1]], 18), "#7a7064", [0, 0, 0], { surf: SURF.alvenaria, top: "#a0947f" }), spire(2.75, 2.5, 18, "lasca", [0, 5.6, 0], 7), chato(arch(1.05, 1.95, 0.16), "#2a1f18", [0, 0, 2.72]), viga(1.4, 0.18, 0.2, [0, 2.05, 2.8]), chato(box(0.6, 0.7, 0.1), "#1c1614", [0, 3.7, 2.36]));
  // duas pás inteiras, uma pela metade, uma no chão
  const eixo: V3 = [0, 5.1, 2.6], pas = (a: number, L: number, pn: number) => mv([viga(0.14, L, 0.1, [0, L / 2, 0]), ...Array.from({ length: Math.floor(L / 0.42) }, (_, i) => viga(0.95, 0.05, 0.05, [0.42, 0.7 + i * 0.42, 0.03])), viga(0.05, L - 0.6, 0.05, [0.88, L / 2 + 0.3, 0.03]), ...(pn ? [pano(0.8, L * pn, 0.04, BR, [0.44, L * 0.52, 0.08], [0.05, 0, 0.03], BRT)] : [])], 0, 0, 0, 0, 0, a);
  p.push(smooth(cyl(0.2, 0.2, 1.1, 10), "#4e3a2a", eixo, 1, "#7a5c42", DETAIL.wood, [Math.PI / 2, 0, 0]));
  for (const [a, L, q] of [[0.5, 3.9, 0.5], [2.07, 3.9, 0], [3.64, 2.1, 0]] as const) p.push(...pas(a, L, q).map((g) => g.translate(0, eixo[1], eixo[2] + 0.45)));
  add(S, p, x, z, -0.4);
  add(S, mv(pas(0, 3.8, 0), 0, 0, 0, 0.12, Math.PI / 2 - 0.05), x - 6.4, z - 4.4, 1.9);
  for (let a = 0; a < 6; a++) S.block(x + Math.cos(a * 1.047) * 1.7, z + BZ + Math.sin(a * 1.047) * 1.7, 1.25);
  S.block(x, z + BZ, 1.6), sombra(S, x, z, 4.4, 0.75);
  // a mó encostada, com as iniciais dos dois, e os sacos do dote
  const q: Geo[] = [smooth(cyl(0.85, 0.85, 0.24, 22), "#8a857a", [0, 0.82, 0], 1, "#b8b2a4", DETAIL.none, [Math.PI / 2 - 0.2, 0, 0]), smooth(cyl(0.17, 0.17, 0.26, 12), "#1c1814", [0, 0.82, 0.02], 1, "#2a241e", DETAIL.none, [Math.PI / 2 - 0.2, 0, 0])];
  for (let i = 0; i < 6; i++) q.push(sack(i % 2 ? "#a89878" : "#b8a888", [1.6 + (i % 3) * 0.55, i > 2 ? 0.45 : 0, (i > 2 ? 0.1 : 0) - 0.2], 1), pano(0.1, 0.5, 0.03, BR, [1.6 + (i % 3) * 0.55, (i > 2 ? 0.45 : 0) + 0.38, 0.08], [0.2, 0, 0.3], BRT));
  add(S, q, x - 5.8, z + 1.6, 0.3), S.block(x - 5.8, z + 1.6 + BZ, 0.8), S.block(x - 3.8, z + 1 + BZ, 0.8), sombra(S, x - 5, z + 1.4, 2);
}
// ------------------------------------------------------------------ 7 · Praça: a mesa do casamento e o poço
function praca(S: Site) {
  casa(S, -14, 25, { w: 7, d: 4.8, floors: 2, h: 2.4, roof: "telhaVelha", walls: "enxaimel", color: "#b8a27e", door: 1, seed: 701 });
  casa(S, 17, 25.4, { w: 6.8, d: 4.6, roof: "telhaVelha", walls: "reboco", color: "#a8937a", door: -1.4, seed: 702, chimney: [2.2, -0.6] });
  casa(S, 26, 14.4, { w: 5, d: 5.6, roof: "lasca", walls: "enxaimel", color: "#a89474", door: 0.2, seed: 703, turn: true });
  casa(S, -21, 2.4, { w: 5.2, d: 5.8, roof: "telhaVelha", walls: "reboco", color: RB, door: 0.4, seed: 704, turn: true });
  casa(S, 26.4, -8.2, { w: 6, d: 4.6, roof: "palha", walls: "pedra", door: -0.6, seed: 705 });
  const p: Geo[] = [], r = rng(877), [mx, mz] = M.mesa;
  // a mesa comprida: toalha branca puída, jarras, o bolo que virou pedra, bancos tombados pra trás
  for (let i = 0; i < 4; i++) p.push(viga(2.3, 0.09, 1.15, [mx - 3.5 + i * 2.32, 0.8, mz], [0, 0, 0], C.plank, C.plankT, i), ...[-0.8, 0.8].map((q) => viga(0.12, 0.76, 0.9, [mx - 3.5 + i * 2.32 + q, 0.4, mz])));
  p.push(pano(9.1, 0.03, 1.34, BR, [mx, 0.87, mz], [0, 0, 0], BRT));
  for (let i = 0; i < 13; i++) p.push(pano(0.66, 0.24 + r() * 0.32, 0.03, BR, [mx - 4.2 + i * 0.7, 0.74 - r() * 0.06, mz + 0.68], [0.05, 0, (r() - 0.5) * 0.1], BRT));
  for (let i = 0; i < 18; i++) { const X = mx - 4.1 + (i % 9) * 1.02, Z = mz + (i < 9 ? -0.36 : 0.38); p.push(smooth(cyl(0.14, 0.1, 0.03, 14), "#a8a090", [X, 0.9, Z], 1, "#dcd4c4")); if (r() < 0.75) p.push(smooth(lathe([[0.001, 0], [0.05, 0], [0.065, 0.13], [0.05, 0.13], [0.001, 0.03]], 10), "#8a7a5a", [X + 0.24, 0.89, Z], 1, "#c8b488", DETAIL.none, [0, 0, r() < 0.3 ? 1.5 : 0])); }
  p.push(...[0.34, 0.25, 0.15].map((R, i) => smooth(cyl(R, R, 0.17, 18), "#bcb4a4", [mx + 0.1, 0.98 + i * 0.17, mz], 1, "#e8e0d0")), ...[-2.6, 2.4].map((d) => pot("#7a5240", [mx + d, 0.88, mz], 0.8)));
  for (const [d, s, a] of [[-3, 1, 1.45], [0.4, 1, 0.05], [3.2, 1, 1.5], [-1.6, -1, 0.03], [2, -1, 1.4]] as const) p.push(...mv([viga(2.1, 0.08, 0.32, [0, 0.44, 0]), ...[-0.8, 0.8].map((q) => viga(0.09, 0.42, 0.28, [q, 0.21, 0]))], mx + d, mz + s * 1.15, 0, a > 1 ? 0.18 : 0, a > 1 ? s * a : 0));
  for (let i = 0; i <= 9; i++) S.block(mx - 4.5 + i, mz + BZ, 0.65);
  sombra(S, mx - 2.4, mz, 2.6, 0.6), sombra(S, mx + 2.4, mz, 2.6, 0.6);
  // bandeirinhas de um telhado ao outro
  for (const [a, b] of [[[-11, 4.6, 22.4], [14, 3.4, 23]], [[-18.2, 3.4, 5.2], [mx + 5, 2.7, mz + 5]]] as [V3, V3][]) {
    const n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.75), at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 1.1, a[2] + (b[2] - a[2]) * t];
    p.push(tube([0, 0.25, 0.5, 0.75, 1].map(at), [0.014, 0.014, 0.014, 0.014, 0.014], "#8a7a5a", "#b8a478", 4));
    for (let i = 1; i < n; i++) if (r() < 0.72) { const q = at(i / n); p.push(pano(0.26, 0.34, 0.02, ["#8a4a44", "#a89468", "#5a6a7a"][i % 3], [q[0], q[1] - 0.18, q[2]], [(r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.4])); }
  }
  p.push(pau([mx + 5, 1.35, mz + 5], 2.7, 0.07));
  // o poço: caiado depois, com a tampa pregada e arrancada
  const [px, pz] = M.poco;
  p.push(pc(lathe([[1.15, 0], [1.2, 0.1], [1.12, 0.78], [1.16, 0.9], [0.84, 0.9], [0.82, 0.1]], 22), "#c8c0ae", [px, 0, pz], { surf: SURF.reboco, top: "#eae4d4" }), chato(cyl(0.84, 0.84, 0.02, 20), "#07090c", [px, 0.4, pz]), ...[-1, 1].map((s) => viga(0.17, 2.2, 0.17, [px + s * 1.12, 1.1, pz])), smooth(cyl(0.12, 0.12, 2.2, 10), "#5e4632", [px, 1.9, pz], 1, "#8a6a48", DETAIL.wood, [0, 0, Math.PI / 2]), ...mv(roof({ w: 2.4, d: 1.7, rise: 0.75, y: 2.25, kind: "lasca", seed: 9, over: 0.25, gable: 0.15 }), px, pz));
  for (let i = 0; i < 4; i++) p.push(viga(1.9, 0.07, 0.36, [px + 1.5 + i * 0.12, 0.08 + i * 0.05, pz + 1.7 - i * 0.2], [0.06 * i, 0.4 + i * 0.3, 0.05], "#7a6248", "#a08464", i));
  // o véu preso na corda do balde
  p.push(tube([[px + 0.2, 1.8, pz], [px + 0.2, 1.0, pz + 0.1]], [0.014, 0.014], "#8a7a5a", "#b8a478", 4), pano(0.34, 1.0, 0.03, "#e8ecec", [px + 0.42, 0.74, pz + 0.98], [0.1, 0.2, 0.12], "#ffffff"), pano(0.5, 0.03, 0.5, "#e8ecec", [px + 0.4, 0.93, pz + 0.72], [0.1, 0.2, 0], "#ffffff"));
  S.block(px, pz + BZ, 1.25), sombra(S, px, pz, 1.9, 0.75);
  add(S, p);
  lampiao(S, -4.6, 18.4, false), lampiao(S, 13.6, 8.6, false), lampiao(S, -8.6, -4.6, false);
}
// ------------------------------------------------------------------ 8 · Vala da Febre
function vala(S: Site) {
  const p: Geo[] = [], r = rng(888), [cx, cz] = M.vala;
  // vala comprida, meio coberta: cal, pano enrolado, e a pilha de terra do lado
  for (const [z, L] of [[-6.4, 15], [6.8, 12]] as const) {
    p.push(chato(box(L, 0.03, 2), "#15100c", [cx, 0.03, cz + z]), ...[-1, 1].map((s) => pc(box(L + 0.4, 0.16, 0.3, 0.06), TER, [cx, 0.06, cz + z + s * 1.1], { surf: SURF.terra, top: TERT })));
    for (let i = 0; i < L * 0.75; i++) p.push(pc(new THREE.SphereGeometry(0.8, 10, 6), TER, [cx - L / 2 + i * 1.33, 0, cz + z - 2.2 + (r() - 0.5) * 0.4], { surf: SURF.terra, top: TERT, s: [1.1, 0.5 + r() * 0.35, 0.8] }));
    for (let i = 0; i < L * 0.6; i++) if (r() < 0.62) p.push(...mv([pc(new THREE.CapsuleGeometry(0.2, 0.95, 4, 9), "#a89e8c", [0, 0.12, 0], { surf: SURF.pano, top: "#d4cab6", r: [Math.PI / 2, 0, 0] }), ...[-0.35, 0.1, 0.45].map((q) => smooth(new THREE.TorusGeometry(0.2, 0.022, 4, 10), "#7a6a4a", [0, 0.12, q]))], cx - L / 2 + 0.8 + i * 1.6, cz + z, (r() - 0.5) * 0.3));
    for (let i = 0; i < 26; i++) p.push(chato(box(0.2 + r() * 0.3, 0.012, 0.16 + r() * 0.2), "#dcd6c8", [cx + (r() - 0.5) * L, 0.05, cz + z + (r() - 0.5) * 1.7], [0, r() * 6, 0]));
    for (let x = -L / 2 + 0.5; x <= L / 2; x++) S.block(cx + x, cz + z + BZ, 0.75), S.block(cx + x, cz + z - 2 + BZ, 0.6);
    for (let x = -L / 2; x <= L / 2; x += 2.4) sombra(S, cx + x, cz + z - 0.8, 2.1, 0.7);
  }
  // carroça de levar, com uma roda só, e as barricas de cal
  add(S, [...p, placed(barrelGeo(21), [cx + 9.6, 0, cz - 3.4], 1), placed(barrelGeo(22), [cx + 10.5, 0, cz - 2.8], 1), ...pa(cx + 8.4, cz - 4, 0.6), ...pa(cx - 9, cz + 4.6, -0.5)]);
  add(S, mv(carroca(false), 0, 0, 0, -0.1, 0, 0.16), cx + 10.4, cz + 3.6, 1.2), sombra(S, cx + 10.4, cz + 3.6, 2.6);
}
// ------------------------------------------------------------------ 10 · Igreja sem Sino
function igreja(S: Site) {
  const [x, z] = M.igreja, h = house({ w: 8, d: 12, h: 4.4, rise: 4, roof: "ardosia", walls: "cantaria", turn: true, door: null, shutter: null, dark: true, back: true, flowers: false, seed: 1001, moss: 1 });
  const p: Geo[] = [];
  // portal, rosácea e a torre com a janela do sino vazia
  p.push(chato(arch(2, 3.3, 0.2), "#221a16", [0, 0, 6.0]), ...[-1.25, 1.25].map((s) => wall(0.4, 3, 0.5, SURF.pedra, "#8a8378", "#bab2a2", [s, 1.5, 6.1])), pc(new THREE.TorusGeometry(1.2, 0.22, 7, 18, Math.PI), "#8a8378", [0, 3.0, 6.1], { surf: SURF.pedra, top: "#bab2a2" }), smooth(new THREE.TorusGeometry(0.75, 0.13, 7, 22), "#8a8378", [0, 5.7, 6.12], 1, "#bab2a2"), chato(new THREE.CircleGeometry(0.72, 20), "#3a3040", [0, 5.7, 6.1]));
  for (let i = 0; i < 6; i++) p.push(chato(box(0.05, 1.4, 0.04), "#8a8378", [0, 5.7, 6.15], [0, 0, (i * Math.PI) / 6]));
  p.push(wall(3.2, 9.4, 3.2, SURF.cantaria, "#7d766c", "#aaa292", [-5.2, 4.7, 4.2], 0.05), spire(2.7, 3.6, 4, "ardosia", [-5.2, 9.4, 4.2], 3, Math.PI / 4), chato(arch(1.2, 2.1, 0.1), "#0e0c10", [-5.2, 6.7, 5.78]), chato(arch(1.2, 2.1, 0.1), "#0e0c10", [-3.56, 6.7, 4.2], [0, Math.PI / 2, 0]), viga(1.5, 0.16, 0.18, [-5.2, 8.7, 5.76]));
  for (const s of [-1, 1]) for (const q of [-3.4, 0, 3.2]) if (s > 0 || q < 2) p.push(chato(arch(0.8, 2.1, 0.06), "#2e2838", [s * 4.02, 1.4, q], [0, (s * Math.PI) / 2, 0]));
  add(S, [...h.geo, ...p], x, z);
  for (let i = -5; i <= 5; i++) for (let j = -6; j <= 6; j++) if (Math.abs(i) <= 4) S.block(x + i, z + j + BZ, 0.5);
  for (const [a, b] of [[-6, 3], [-6, 5], [-5, 4]] as const) S.block(x + a, z + b + BZ, 1);
  sombra(S, x, z, 7.4, 0.75), sombra(S, x, z + 5, 5, 0.6), sombra(S, x - 5.2, z + 4.2, 3, 0.7);
  // o sino caiu da torre e tapou a escada da cripta. Damião levantou: três paus, uma talha e a corda amarrada na torre
  const sx = CRIPTA_ENTRADA[0], sz = CRIPTA_ENTRADA[1] - BZ, q: Geo[] = [], topo: V3 = [0, 4.5, -0.1];
  for (const [a, b, w, d] of [[0, -1.55, 4.1, 0.5], [-1.85, 0, 0.42, 3.4], [1.85, 0, 0.42, 3.4]] as const) q.push(wall(w, 0.62, d, SURF.cantaria, "#7d766c", "#b0a898", [a, 0.31, b]));
  // degraus que somem no escuro, com claridade azul no fundo
  for (let k = 0; k < 6; k++) q.push(pc(box(3.3, 0.03, 0.5, 0.006), ["#8f8679", "#716960", "#544e4a", "#33333c", "#1e2436", "#121a30"][k], [0, 0.07 - k * 0.004, 1.4 - k * 0.5], k < 3 ? { surf: SURF.pedra, vary: 0 } : { tex: 0, vary: 0 }));
  // o sino, pendurado torto; a boca amassada por dentro
  q.push(...mv([smooth(lathe([[1.25, 0], [1.18, 0.14], [0.86, 0.8], [0.74, 1.35], [0.4, 1.62], [0.001, 1.66]], 28), "#6a5a3a", [0, 0, 0], 1, "#a89460", DETAIL.metal), smooth(new THREE.TorusGeometry(1.22, 0.07, 6, 28), "#7a6844", [0, 0.08, 0], 1, "#b8a470", DETAIL.metal, [Math.PI / 2, 0, 0]), smooth(new THREE.TorusGeometry(0.79, 0.03, 5, 26), "#7a6844", [0, 1.1, 0], 1, "#b8a470", DETAIL.metal, [Math.PI / 2, 0, 0]), chato(cyl(1.16, 1.16, 0.02, 24), "#120e0c", [0, 0.06, 0]), smooth(new THREE.TorusGeometry(0.2, 0.06, 6, 14), "#6a5a3a", [0, 1.8, 0], 1, "#a89460", DETAIL.metal), chato(box(0.035, 0.9, 0.03), "#2a2218", [0.98, 0.55, 0.2], [0.1, 0.2, 0.42]), smooth(new THREE.SphereGeometry(0.17, 10, 8), "#4a4238", [0.06, -0.12, 0.05], [1, 1.2, 1], "#7a7060", DETAIL.metal)], 0, -0.1, 0.4, 1.95, 0.05, -0.1));
  for (const [a, b] of [[-2.7, 0.9], [2.7, 1.1], [0.2, -3.1]]) { const L = Math.hypot(a, topo[1], b + 0.1); q.push(smooth(cyl(0.1, 0.13, L + 0.5, 9), "#6a4c32", [a / 2, topo[1] / 2 + 0.1, (b - 0.1) / 2], 1, "#9a7650", DETAIL.bark, [Math.atan2(-(b + 0.1), topo[1]), 0, Math.atan2(a, topo[1])])); }
  q.push(smooth(new THREE.TorusGeometry(0.24, 0.07, 6, 16), "#a08a58", [topo[0], topo[1], topo[2]], 1, "#d0b880", DETAIL.none, [Math.PI / 2, 0, 0]), ...[0.02, -0.12].map((e) => smooth(cyl(0.13, 0.13, 0.09, 14), "#6a4a30", [e, 4.12 - (e < 0 ? 0.1 : 0), -0.1], 1, "#9a7450", DETAIL.wood, [0, 0, Math.PI / 2])), tube([[0.04, 4.1, -0.1], [0.02, 3.85, -0.1]], [0.03, 0.03], "#8a7a5a", "#c8b080", 5), tube([[-0.12, 4.02, -0.1], [2.4, 2.4, 0.4], [4.6, 0.75, 1.1]], [0.026, 0.026, 0.026], "#8a7a5a", "#c8b080", 5), viga(0.2, 1.0, 0.2, [4.7, 0.42, 1.15], [0, 0, -0.2]), ...[0, 1, 2].map((k) => smooth(new THREE.TorusGeometry(0.15, 0.03, 5, 14), "#8a7a5a", [4.68, 0.5 + k * 0.07, 1.15], 1, "#c8b080", DETAIL.none, [Math.PI / 2, 0, 0])));
  // a alavanca, a marreta e o lampião dele
  q.push(pau([-2.7, 0.14, 2.3], 2.6, 0.06, [Math.PI / 2, 0, 0.6]), viga(0.5, 0.2, 0.3, [-2.4, 0.1, 1.5], [0, 0.3, 0]));
  add(S, q, sx, sz);
  for (let k = -1; k <= 1; k++) S.block(sx - 2.1, sz + k * 1.2 + BZ, 0.45), S.block(sx + 2.1, sz + k * 1.2 + BZ, 0.45), S.block(sx + k * 1.3, sz - 1.75 + BZ, 0.45);
  S.block(sx + 0.2, sz - 3.1 + BZ, 0.4), S.block(sx + 4.7, sz + 1.15 + BZ, 0.4), sombra(S, sx, sz, 3, 0.7), lampiao(S, sx + 3.2, sz + 3.2, true);
  // bancos carregados pra fora: era onde deitavam os doentes
  const e: Geo[] = [], r = rng(1010);
  for (const [a, b, c] of [[6.8, 8.4, 0.1], [7.2, 10.2, -0.06], [6.9, 12, 0.15]] as const) e.push(...mv([viga(2.4, 0.09, 0.42, [0, 0.45, 0]), viga(2.4, 0.5, 0.07, [0, 0.78, -0.22], [-0.1, 0, 0]), ...[-1, 1].map((s) => viga(0.09, 0.9, 0.5, [s, 0.45, 0])), ...(r() < 0.7 ? [pano(1.7, 0.07, 0.44, "#8a8478", [0.1, 0.53, 0.02], [0, 0, 0], "#b8b0a2")] : [])], x + a, z + b, c)), S.block(x + a, z + b + BZ, 0.5), S.block(x + a + 0.9, z + b + BZ, 0.45), S.block(x + a - 0.9, z + b + BZ, 0.45), sombra(S, x + a, z + b, 1.5, 0.6);
  add(S, e);
  add(S, [...corvo(-5.2, 9.3, 5.9, 0.4, 1.3), ...corvo(-3.9, 9.3, 3.4, 1.8, 1.2), ...corvo(0.4, 8.5, 5, 0, 1.2)], x, z).userData.soft = true;
}
// ------------------------------------------------------------------ 11 · Cemitério
function cemiterio(S: Site) {
  const p: Geo[] = [], r = rng(1111), x0 = 49, x1 = 83, z0 = -74, z1 = -46;
  // muro baixo de pedra com portão de ferro no lado do caminho
  const lado = (a: P2, b: P2) => {
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.4), ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u;
      if (noCaminho(x, z + BZ, 1.1) || r() < 0.06) continue;
      const h = 0.95 + (r() - 0.5) * 0.24;
      p.push(...mv([wall(1.44, h, 0.5, SURF.alvenaria, "#767066", "#a09888", [0, h / 2, 0], 0.05), pedra(1.44, 0.13, 0.66, [0, h + 0.04, 0], [0, 0, (r() - 0.5) * 0.06], i)], x, z, ry));
      S.block(x, z + BZ, 0.62), sombra(S, x, z, 1.4, 0.6);
    }
  };
  lado([x0, z0], [x1, z0]), lado([x0, z0], [x0, z1]), lado([x1, z0], [x1, z1]), lado([x0, z1], [x1, z1]);
  // as filas dele: noventa e sete, no prumo e na mesma distância
  for (let j = 0; j < 7; j++) for (let i = 0; i < 12; i++) {
    const x = x0 + 3 + i * 2.6, z = z0 + 2.6 + j * 3.7;
    if (noCaminho(x, z + BZ, 1.2) || noCaminho(x, z + 1.4 + BZ, 1) || r() < 0.08) continue;
    p.push(...lapide(x, z, Math.floor(r() * 10), r), ...cova(x, z, r, true));
    if (r() < 0.12) p.push(...[0, 1, 2, 3].map((k) => smooth(ball(0.06), ["#c8b8c8", "#a87a8a", "#d8d0b8"][k % 3], [x + (r() - 0.5) * 0.5, 0.12, z + 0.35], 1, "#ffffff")));
    S.block(x, z + BZ, 0.42), S.shade(x, z + 0.7 + BZ, 1.1, 0.45);
  }
  add(S, p);
  // jazigo da família do moleiro: a única porta de pedra, com o nome da noiva
  const j: Geo[] = [wall(3.6, 2.6, 3, SURF.cantaria, "#807a70", "#b0a898", [0, 1.3, 0], 0.05), ...roof({ w: 3.6, d: 3, rise: 1.1, y: 2.6, kind: "ardosia", seed: 4, over: 0.3, gable: 0.3, turn: true }), chato(arch(1.2, 2, 0.1), "#4a4640", [0, 0, 1.52]), ...[-0.85, 0.85].map((s) => pc(cyl(0.16, 0.18, 2.2, 12), "#96907f", [s, 1.1, 1.62], { surf: SURF.pedra, top: "#c4bcac" })), pc(box(1.5, 0.26, 0.06), "#b8b0a0", [0, 2.32, 1.54], { surf: SURF.pedra }), pano(0.7, 0.5, 0.05, BR, [0, 1.5, 1.66], [0.05, 0, 0.1], BRT)];
  add(S, j, 78.6, -70.2), S.block(78.6, -70.2 + BZ, 1.7), S.block(77.6, -70.2 + BZ, 1), S.block(79.6, -70.2 + BZ, 1), sombra(S, 78.6, -70.2, 2.8, 0.75);
  lampiao(S, 60, -48.4, false), lampiao(S, 58.4, -72, false);
}
// ------------------------------------------------------------------ 12 · Covas Abertas
function covas(S: Site) {
  const p: Geo[] = [], r = rng(1212), [cx, cz] = M.covas;
  // cento e quinze à espera, em fila; as da frente ainda são de quem mora em Tresvias
  for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) {
    const x = cx - 12.6 + i * 3.6, z = cz - 12.4 + j * 4.2;
    if (noCaminho(x, z + BZ, 1.4) || noCaminho(x, z + 2 + BZ, 1.2) || Math.hypot(x - cx, (z + 1 - cz) * 1.1) > 15.6) continue;
    p.push(...cova(x, z, r, false), ...mv([pau([0, 0.4, 0], 0.8, 0.035), pc(box(0.58, 0.28, 0.05, 0.02), "#a88a60", [0, 0.72, 0.04], { surf: SURF.madeira, top: "#d0b080" }), ...[0, 1].map((k) => chato(box(0.36 - k * 0.1, 0.03, 0.02), "#3a2a20", [0, 0.77 - k * 0.09, 0.075]))], x, z - 0.15, (r() - 0.5) * 0.2, 0, 0, (r() - 0.5) * 0.14));
    S.block(x, z + 0.6 + BZ, 0.55), S.block(x, z + 1.6 + BZ, 0.55), S.block(x + 1.1, z + 1.1 + BZ, 0.45), sombra(S, x + 0.4, z + 1, 1.6, 0.6);
    if (r() < 0.16) p.push(...pa(x + 1.1, z + 0.8, r() * 3, 0.3));
  }
  p.push(...mv([...pa(0, 0, 0.2), ...pa(0.4, 0.1, 0.1), ...pa(0.8, 0, -0.1)], cx + 15, cz + 8), viga(1.8, 0.1, 0.1, [cx + 15.4, 0.9, cz + 7.8]));
  add(S, p);
}
// ------------------------------------------------------------------ A última cova
function ultima(S: Site) {
  const [x, z] = M.ultima, p: Geo[] = [], r = rng(1313);
  // a dele: a mais funda, forrada de tábua, pronta há sessenta anos
  p.push(...cova(0, -5.4, r, false).map((g) => g), viga(1.0, 0.06, 1.9, [0, 0.05, -4.35], [0, 0, 0], "#4a3426", "#6a4e3a"), pc(arch(1.1, 1.75, 0.24), "#77736c", [0, 0, -5.95], { surf: SURF.pedra, top: "#b0aaa0" }), ...[1.3, 1.1, 0.7].map((y, i) => chato(box([0.6, 0.44, 0.3][i], 0.05, 0.02), "#3a3632", [0, y, -5.69])));
  // a mesa dele, com o livro da igreja aberto e a lanterna
  p.push(...mv([viga(1.7, 0.09, 0.85, [0, 0.82, 0], [0, 0, 0], C.dark, C.darkT), ...[-0.7, 0.7].map((q) => viga(0.12, 0.8, 0.7, [q, 0.4, 0])), pc(box(0.86, 0.1, 0.58, 0.02), "#4a2420", [-0.1, 0.91, 0], { surf: SURF.couro, top: "#6a3a32" }), ...[-0.21, 0.21].map((q) => chato(box(0.4, 0.04, 0.52, 0.01), "#e4d8b8", [-0.1 + q, 0.97, 0], [0, 0, -q * 0.3])), ...Array.from({ length: 14 }, (_, k) => chato(box(0.26, 0.004, 0.012, 0.001), k < 9 ? "#8a3a2e" : "#5a4a3a", [-0.1 + (k % 2 ? 0.21 : -0.21), 0.994, -0.19 + Math.floor(k / 2) * 0.06]))], 6.4, -3.6, -0.5));
  add(S, p, x, z), S.block(x, z - 4.4 + BZ, 0.9), S.block(x, z - 5.9 + BZ, 0.8), S.block(x + 6.4, z - 3.6 + BZ, 0.9), sombra(S, x, z - 4.6, 2, 0.75), sombra(S, x + 6.4, z - 3.6, 1.5);
  S.flame([x + 7, 1.06, z - 3.9 + BZ], 0.4, 5);
  for (const s of [-1, 1]) {
    add(S, [placed(deadTree(s > 0 ? 2 : 3), [0, -0.05, 0], 2.1, s), ...corvo(0.5, 3.4, 0.2, 0.6, 1.3), ...corvo(-0.9, 2.6, 0.1, -1, 1.2)], x + s * 9.4, z - 4.6).userData.soft = true;
    S.block(x + s * 9.4, z - 4.6 + BZ, 0.6), sombra(S, x + s * 9.4, z - 4.6, 2);
    lampiao(S, x + s * 4.4 - 0.2, z + 3.6, true);
  }
}
// ------------------------------------------------------------------ Figueira dos Corvos e o muro que Tresvias fez
function figueira(S: Site) {
  const [x, z] = M.figueira, p: Geo[] = [], r = rng(1414), c = "#5e544c", t = "#94877a";
  p.push(tube([[0, -0.2, 0], [0.2, 1, 0.1], [0.1, 2.6, 0], [0.4, 4, 0.2]], [1.3, 0.92, 0.75, 0.5], c, t, 12, 1.2, DETAIL.bark, 3));
  for (let i = 0; i < 9; i++) p.push(tube([[Math.cos(i * 0.7) * 0.8, 0.5, Math.sin(i * 0.7) * 0.8], [Math.cos(i * 0.7) * 1.8, 0.14, Math.sin(i * 0.7) * 1.8], [Math.cos(i * 0.7 + 0.2) * 3, -0.1, Math.sin(i * 0.7 + 0.2) * 3]], [0.34, 0.2, 0.05], c, t, 7));
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, y = 2.4 + (i % 5) * 0.5, o = 2.6 + r() * 1.6, e: V3 = [Math.cos(a) * o, y + 1.4 + r() * 0.9, Math.sin(a) * o], m: V3 = [Math.cos(a) * o * 0.5, y + 0.5, Math.sin(a) * o * 0.5];
    p.push(tube([[0.2, y - 0.3, 0.1], m, e], [0.3, 0.17, 0.04], c, t, 6, 0, DETAIL.bark, i), ...[0.7, -0.6].map((d) => tube([m, [m[0] + Math.cos(a + d) * 1.1, m[1] + 0.9, m[2] + Math.sin(a + d) * 1.1]], [0.1, 0.02], c, t, 5)));
    // fita e gaiola: cada corvo que voltou da mina tinha a sua
    if (i % 3 === 0) p.push(tube([m, [m[0], m[1] - 0.9, m[2]]], [0.01, 0.01], "#8a7a5a", "#b8a478", 4), smooth(new THREE.SphereGeometry(0.22, 8, 6), "#8a7a4a", [m[0], m[1] - 1.1, m[2]], [1, 1.25, 1], "#c8b478"));
  }
  add(S, p, x, z);
  const q: Geo[] = [];
  for (let i = 0; i < 17; i++) { const a = i * 2.4, o = 1.4 + r() * 2.2; q.push(...corvo(Math.cos(a) * o, 3.1 + (i % 5) * 0.52 + r() * 0.3, Math.sin(a) * o, r() * 6, 1.1 + r() * 0.4)); }
  for (let i = 0; i < 40; i++) q.push(chato(box(0.05, 0.012, 0.26, 0.003), i % 3 ? PR : PRT, [(r() - 0.5) * 9, 0.03, (r() - 0.5) * 9], [0, r() * 6, 0]));
  add(S, q, x, z).userData.soft = true;
  S.block(x, z + BZ, 1.5), sombra(S, x, z, 4.6, 0.8);
}
function muroFebre(S: Site) {
  // cinco fiadas atravessadas na estrada, feitas às pressas e pelo lado de lá
  const [x, z] = M.muro, p: Geo[] = [], r = rng(1515);
  for (let y = 0; y < 4; y++) for (let i = 0; i < 13; i++) if (y < 3 || r() < 0.55) p.push(pedra(1.05, 0.62, 1.0 - y * 0.1, [x - 6.4 + i * 1.07 + (y % 2) * 0.5, 0.3 + y * 0.6, z + (r() - 0.5) * 0.16], [(r() - 0.5) * 0.08, (r() - 0.5) * 0.12, (r() - 0.5) * 0.08], i + y * 9));
  for (let i = 0; i < 13; i++) S.block(x - 6.4 + i * 1.07, z + BZ, 0.75);
  p.push(chato(box(1.7, 0.09, 0.03), "#e4dccc", [x, 1.4, z - 0.5]), chato(box(0.09, 1.1, 0.03), "#e4dccc", [x, 1.25, z - 0.5]));
  add(S, p), sombra(S, x - 3, z, 3.6, 0.7), sombra(S, x + 3, z, 3.6, 0.7);
}
// ------------------------------------------------------------------ beira da rua velha: marco de légua e o que largaram na fuga
function beira(S: Site) {
  const p: Geo[] = [], r = rng(1616);
  for (const z of [100, 74, 40, -20, -74]) {
    const x = baixadaX(z) - 3.4;
    if (!noCaminho(x, z + BZ, 0.4)) p.push(pedra(0.5, 1.0, 0.34, [x, 0.46, z], [0, 0.1, (r() - 0.5) * 0.2], Math.round(z + 200))), sombra(S, x, z, 0.8);
  }
  for (const [z, s, k] of [[96, 1, 0], [70, -1, 1], [44, 1, 2]] as const) {
    const x = baixadaX(z) + s * 4.2;
    p.push(...(k === 0 ? mv(carroca(false), x, z, 0.8, -0.1, 0, 0.2) : k === 1 ? [placed(barrelGeo(31), [x, 0, z], 0.95), sack("#a89468", [x + 0.8, 0, z + 0.3], 1), pano(0.9, 0.1, 0.6, LUTO, [x - 0.9, 0.07, z + 0.5], [0, 0.5, 0], "#6a6470")] : [viga(0.8, 0.45, 0.5, [x, 0.22, z], [0, 0.4, 0]), viga(0.8, 0.06, 0.5, [x - 0.5, 0.2, z - 0.4], [0.9, 0.4, 0]), pot("#8a5a40", [x + 0.9, 0, z + 0.2], 0.9)])), S.block(x, z + BZ, 0.6), sombra(S, x, z, 1.5, 0.6);
  }
  add(S, p);
  placa(S, baixadaX(58) - 3.4, 61, [Math.PI, 0.4, Math.PI / 2]);
}

export function buildMarcosBaixada(S: Site) {
  usaMapa(BZ, noCaminho);
  porteira(S), roca(S), viveiro(S), lagoaSeca(S), aboboral(S), curral(S), casas(S), moinho(S), praca(S), vala(S), milharal(S), igreja(S), cemiterio(S), covas(S), ultima(S), figueira(S), muroFebre(S), beira(S);
}

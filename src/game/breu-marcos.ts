import * as THREE from "three";
import { DETAIL } from "./detail";
import { C, arch, house, pc, roof, wall } from "./kit";
import { SURF } from "./surface";
import { barrelGeo, rng, woodpileGeo } from "./props";
import { boulder, placed, tube } from "./flora";
import { type Site, ball, box, carroca, cyl, den, lathe, poleiro, pot, sack, smooth } from "./village";
import { DZ, MARCOS_D as M, breuX0 as breuX, noCaminho as noCaminho0 } from "../sim/data/breu";
import { ILHAS } from "../sim/data/ilhas";
import { breuNovos } from "./breu-novos";
import { add, bandeira, caixas, caveira, cerca, fogo, mv, naIlha, osso, pau, pedra, placa, sombra, usaMapa, viga } from "./estrada-marcos";

// Construções e marcos da Mata do Breu (história em sim/data/breu.ts), um grupo por lugar. Posições em z local.
// Três épocas: o breu dos resineiros; os quarenta lenhadores, que pararam numa noite; e o pouso, que é deste mês.
// Tudo que tem machado encostado é dos quarenta. Tudo que tem teia é de depois.
type V3 = [number, number, number];
type Geo = THREE.BufferGeometry;
export const AMB = "#c8721a", AMBT = "#ffb648";
const CS = "#4c3626", CST = "#7a5c40", CORTE = "#c89a5c", CORTET = "#e8c48a", FIO = "#b4bcc4", FIOT = "#e8eef2", FE = "#5a5c66", FET = "#8a8d98";
const chato = (g: Geo, c: string, p: V3, r: V3 = [0, 0, 0], t = c) => pc(g, c, p, { tex: 0, top: t, vary: 0, r });
const pano = (w: number, h: number, d: number, c: string, p: V3, r: V3 = [0, 0, 0], t = c) => pc(box(w, h, d, Math.min(w, h, d) * 0.3), c, p, { surf: SURF.pano, top: t, r });
const ferro = (g: Geo, p: V3, r: V3 = [0, 0, 0]) => pc(g, FE, p, { surf: SURF.ferro, top: FET, r });
export const mole = (S: Site, p: Geo[], x = 0, lz = 0, ry = 0) => void (add(S, p, x, lz, ry).userData.soft = true);

// caminho visto das medidas antigas da ilha que se está desenhando
let IX = 0, IZ = 0;
const noCaminho = (x: number, z: number, pad = 0) => noCaminho0(x + IX, z + IZ, pad);

// ------------------------------------------------------------------ peças que se repetem
// tora deitada ao longo de x, com os dois cortes claros e o anel
export const tora = (L: number, r: number, p: V3, ry = 0, seed = 1): Geo[] => {
  const R: V3 = [0, ry, Math.PI / 2], c = Math.cos(ry), s = Math.sin(ry), q: Geo[] = [smooth(cyl(r * 0.94, r, L, 11), seed % 2 ? CS : "#553c2a", p, 1, CST, DETAIL.bark, R)];
  for (const k of [-1, 1]) {
    const at = (d: number): V3 => [p[0] + c * k * (L / 2 + d), p[1], p[2] - s * k * (L / 2 + d)];
    q.push(smooth(cyl(r * 0.86, r * 0.86, 0.03, 12), CORTE, at(0.01), 1, CORTET, DETAIL.none, R), smooth(cyl(r * 0.42, r * 0.42, 0.03, 10), "#a87a44", at(0.02), 1, "#c89a5c", DETAIL.none, R));
  }
  return q;
};
export const pilha = (n: number, L: number, r: number, seed = 1): Geo[] => {
  const q: Geo[] = [];
  for (let y = 0; y < n; y++) for (let i = 0; i < n - y; i++) q.push(...tora(L * (0.96 + ((i * 7 + y * 3 + seed) % 5) * 0.02), r, [0, r + y * r * 1.72, (i - (n - y - 1) / 2) * r * 2], 0, i + y + seed));
  return q;
};
// machado fincado de cima pra baixo
export const machado = (x: number, z: number, y: number, ry: number, tomba = 0.5): Geo[] => mv([pau([0, 0.42, 0], 0.95, 0.03, [0, 0, 0], "#8a6440", "#b88e5e"), ferro(box(0.3, 0.2, 0.05, 0.02), [0.09, 0.02, 0]), ferro(box(0.05, 0.28, 0.02, 0.008), [0.25, 0.02, 0])], x, z, ry, y, tomba);
// toco de derrubada, largo, com o corte claro; `velho` já escureceu
export const toco = (x: number, z: number, r: number, h: number, seed: number, velho = true): Geo[] => [
  smooth(cyl(r, r * 1.22, h, 12), CS, [x, h / 2, z], 1, CST, DETAIL.bark, [0, seed, 0]), smooth(cyl(r * 0.93, r * 0.93, 0.04, 14), velho ? "#8a7050" : CORTE, [x, h + 0.01, z], 1, velho ? "#b49a74" : CORTET, DETAIL.none),
  smooth(cyl(r * 0.5, r * 0.5, 0.05, 12), velho ? "#6e5840" : "#a87a44", [x, h + 0.015, z], 1, velho ? "#94795a" : "#c89a5c", DETAIL.none),
  ...[0, 1, 2, 3].map((i) => tube([[x + Math.cos(seed + i * 1.6) * r * 0.8, h * 0.45, z + Math.sin(seed + i * 1.6) * r * 0.8], [x + Math.cos(seed + i * 1.6) * r * 1.7, -0.05, z + Math.sin(seed + i * 1.6) * r * 1.7]], [r * 0.28, r * 0.1], CS, CST, 6, 0, DETAIL.bark, i + 1)),
];
// tronco nu, de copa quebrada, com as marcas de quem tentou achar a volta (também usado em volta dos caminhos)
export function troncoMarcado(seed: number, n: number): Geo[] {
  const r = rng(seed * 57 + 11), H = 2.1 + r() * 0.9, R = 0.27 + r() * 0.08, q: Geo[] = [smooth(cyl(R * 0.72, R * 1.15, H, 10), CS, [0, H / 2, 0], 1, CST, DETAIL.bark, [0, r() * 6, 0])];
  for (let i = 0; i < 5; i++) { const a = i * 1.256 + r(), L = 0.25 + r() * 0.4; q.push(smooth(new THREE.ConeGeometry(R * 0.32, L, 4), "#8a6a48", [Math.cos(a) * R * 0.42, H + L * 0.42, Math.sin(a) * R * 0.42], 1, "#b48e62", DETAIL.wood, [(r() - 0.5) * 0.4, a, (r() - 0.5) * 0.4])); }
  // cada marca é um V de machado, claro; as antigas já escureceram
  for (let i = 0; i < n; i++) {
    const a = 1.57 + (r() - 0.5) * 2.5, y = 0.55 + ((i * 0.618) % 1) * (H - 0.9), rr = R * (1.12 - (y / H) * 0.4), velha = i % 3 === 2;
    for (const s of [-1, 1]) q.push(...mv([chato(box(0.24, 0.06, 0.05), velha ? "#9a7a54" : "#d8ae74", [s * 0.09, 0, 0], [0, 0, s * 0.6], velha ? "#b4946a" : "#f0d09a")], Math.cos(a) * rr, Math.sin(a) * rr, Math.PI / 2 - a, y));
  }
  return q;
}
// pinheiro sangrado até secar: espinha de cortes, resina que escorreu, cumbuca
const sangrado = (x: number, z: number, seed: number, S: Site) => {
  const r = rng(seed * 31 + 3), H = 2.9 + r() * 0.8, R = 0.4, q: Geo[] = [smooth(cyl(R * 0.7, R * 1.2, H, 12), "#54402e", [0, H / 2, 0], 1, "#84664a", DETAIL.bark, [0, r() * 6, 0])];
  q.push(chato(box(0.46, 1.5, 0.05), "#b4864e", [0, 1.35, R * 0.94], [-0.05, 0, 0], "#dcb07a"));
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) q.push(chato(box(0.27, 0.05, 0.04), i % 3 ? AMB : "#8a4a12", [s * 0.1, 0.78 + i * 0.19, R * 0.99], [0, 0, s * 0.62], AMBT));
  for (let i = 0; i < 3; i++) q.push(smooth(ball(0.05 + r() * 0.04), AMB, [(r() - 0.5) * 0.24, 0.72 + r() * 0.8, R * 1.02], [1, 1.8, 0.7], AMBT));
  q.push(smooth(lathe([[0.001, 0], [0.12, 0.01], [0.16, 0.16], [0.13, 0.15], [0.001, 0.09]], 12), "#7a4a30", [0, 0.46, R * 1.14], 1, "#a87050"), smooth(cyl(0.115, 0.115, 0.02, 12), AMB, [0, 0.58, R * 1.14], 1, AMBT));
  add(S, q, x, z, (r() - 0.5) * 0.7), sombra(S, x, z, 1.1);
};
// teia em pé, entre dois paus: raios e voltas de fio, com falha
export const teia = (w: number, h: number, seed: number, k = 1): Geo[] => {
  const r = rng(seed * 19 + 1), q: Geo[] = [], n = 11, cx = (r() - 0.5) * w * 0.2, cy = h * (0.5 + (r() - 0.5) * 0.14), fio = (x0: number, y0: number, x1: number, y1: number, e: number) => {
    const L = Math.hypot(x1 - x0, y1 - y0);
    q.push(chato(box(L, e, e), FIO, [(x0 + x1) / 2, (y0 + y1) / 2, (r() - 0.5) * 0.03], [0, 0, Math.atan2(y1 - y0, x1 - x0)], FIOT));
  };
  const at = (i: number, f: number): [number, number] => { const a = (i / n) * Math.PI * 2 + 0.2, c = Math.cos(a), s = Math.sin(a), L = Math.min(w / 2 / Math.max(0.05, Math.abs(c)), h / 2 / Math.max(0.05, Math.abs(s))) * f; return [cx * (1 - f) + c * L, cy + s * L * (s > 0 ? (h - cy) / (h / 2) : cy / (h / 2))]; };
  for (let i = 0; i < n; i++) fio(cx, cy, ...at(i, 1), 0.022 * k);
  for (let v = 1; v < 6; v++) for (let i = 0; i < n; i++) if (r() < 0.88) { const a = at(i, v / 6.2), b = at(i + 1, v / 6.2); fio(a[0], a[1], b[0], b[1], 0.016 * k); }
  return q;
};
// manta de teia rente ao chão
export const manta = (x: number, z: number, R: number, seed: number): Geo[] => {
  const r = rng(seed + 400), q: Geo[] = [];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28 + r() * 0.3, L = R * (0.7 + r() * 0.5); q.push(chato(box(L, 0.012, 0.03), FIO, [x + (Math.cos(a) * L) / 2, 0.075, z + (Math.sin(a) * L) / 2], [0, -a, 0], FIOT)); }
  for (let v = 1; v < 4; v++) for (let i = 0; i < 9; i++) if (r() < 0.8) { const a = ((i + 0.5) / 9) * 6.28, d = (R * v) / 4.4, L = d * 0.7; q.push(chato(box(L, 0.012, 0.022), FIO, [x + Math.cos(a) * d, 0.08, z + Math.sin(a) * d], [0, -a + 1.57, 0], FIOT)); }
  return q;
};
// casulo pendurado ou no chão; do tamanho de quem está dentro
export const casulo = (p: V3, k: number, seed: number, r: V3 = [0, 0, 0]): Geo[] => {
  const q: Geo[] = [smooth(lathe([[0.001, -0.78], [0.13, -0.66], [0.24, -0.42], [0.3, -0.05], [0.33, 0.24], [0.26, 0.42], [0.2, 0.52], [0.2, 0.66], [0.1, 0.8], [0.03, 0.98], [0.001, 1.0]], 14), "#8c9090", [0, 0, 0], 1, "#c4cac8", DETAIL.cloth)];
  // voltas de fio, cada uma num rumo; a largura segue o corpo de dentro
  for (let i = 0; i < 10; i++) { const y = -0.6 + i * 0.135, R = y < -0.4 ? 0.2 : y < 0 ? 0.29 : y < 0.34 ? 0.325 : 0.235; q.push(smooth(new THREE.TorusGeometry(R, 0.017, 4, 16), i % 2 ? "#6c7478" : FIO, [0, y, 0], 1, i % 2 ? "#949c9e" : FIOT, DETAIL.none, [Math.PI / 2 + Math.sin(i * 2.1 + seed) * 0.42, Math.cos(i * 1.7 + seed) * 0.36, 0])); }
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(k, k, k));
  return q.map((g) => g.applyMatrix4(m));
};
// cogumelo grande: chapéu redondo, lâmina clara embaixo; `luz` = o de miolo aceso
export const chapeu = (x: number, z: number, k: number, seed: number, luz = false): Geo[] => {
  const r = rng(seed * 13 + 5), t = (r() - 0.5) * 0.25, c = luz ? ["#2a8a86", "#8af0dc"] : [["#7a3026", "#b4523c"], ["#6a5a44", "#a8926e"], ["#4c3a5a", "#7c6490"]][seed % 3], q: Geo[] = [
    smooth(lathe([[0.17, 0], [0.12, 0.2], [0.1, 0.6], [0.13, 0.76]], 10), "#c4b89c", [0, 0, 0], 1, "#ece2cc"), smooth(new THREE.TorusGeometry(0.15, 0.035, 5, 12), "#c4b89c", [0, 0.5, 0], 1, "#f4ecd8", DETAIL.none, [Math.PI / 2, 0, 0]), smooth(cyl(0.56, 0.14, 0.12, 18), luz ? "#6ad8c8" : "#a89878", [0, 0.72, 0], 1, luz ? "#c8fff0" : "#d8ccb0"),
    // chapéu largo e baixo, com bico no meio e aba que cai
    smooth(lathe([[0.6, 0.68], [0.63, 0.74], [0.54, 0.84], [0.36, 0.92], [0.19, 1.0], [0.11, 1.09], [0.001, 1.13]], 20), c[0], [0, 0, 0], 1, c[1])];
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + r(), d = 0.2 + (i % 3) * 0.13; q.push(smooth(ball(0.05 + (i % 2) * 0.022), luz ? "#c8fff0" : "#d8ccb4", [Math.cos(a) * d, 1.03 - d * 0.34, Math.sin(a) * d], [1.2, 0.35, 1.2], luz ? "#f0fffa" : "#fbf4e2")); }
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(t, r() * 6, t)), new THREE.Vector3(k, k, k));
  return q.map((g) => g.applyMatrix4(m));
};
// mancha no chão (breu endurecido, lama, sombra de córrego): gomos sobrepostos, nunca um círculo perfeito
export const mancha = (x: number, z: number, k: number, seed: number, c: string, t: string, y = 0.045): Geo[] => {
  const r = rng(seed * 23 + 9);
  return Array.from({ length: 7 }, (_, i) => { const a = i * 2.39996 + seed, d = i ? k * (0.35 + r() * 0.5) : 0, q = k * (i ? 0.34 + r() * 0.3 : 0.62); return pc(cyl(q, q * 1.08, 0.02, 14), c, [x + Math.cos(a) * d, y + i * 0.002, z + Math.sin(a) * d * 0.8], { surf: SURF.terra, top: t, vary: 0.02, s: [1, 1, 0.8] }); });
};
// moita de cogumelo aceso: enfeite que também é luz
export function lume(S: Site, x: number, lz: number, seed: number, n = 4) {
  const r = rng(seed * 7 + 2), p: Geo[] = [];
  for (let i = 0; i < n; i++) p.push(...chapeu((r() - 0.5) * 1.1, (r() - 0.5) * 0.9, 0.22 + r() * 0.28, seed + i, true));
  mole(S, p, x, lz), S.lamps.push([x, 0.5, lz + DZ]), sombra(S, x, lz, 0.8, 0.4);
}
// lampião de breu num poste: aceso no pouso, apagado mata adentro
export function lampiao(S: Site, x: number, lz: number, aceso: boolean, torto = 0) {
  add(S, mv([pau([0, 1.2, 0], 2.4, 0.07, [0, 0, 0], "#5a4632", "#86684a"), viga(0.62, 0.07, 0.07, [0.26, 2.3, 0]), pau([0.1, 2.08, 0], 0.42, 0.025, [0, 0, 0.8]), ferro(cyl(0.17, 0.13, 0.07, 6), [0.5, 1.82, 0]), chato(cyl(0.12, 0.12, 0.26, 8), aceso ? "#ffc860" : "#3a3630", [0.5, 1.98, 0], [0, 0, 0], aceso ? "#fff0b0" : "#5a544a"), ...[0, 1, 2, 3].map((i) => ferro(box(0.02, 0.3, 0.02), [0.5 + Math.cos(i * 1.57) * 0.13, 1.98, Math.sin(i * 1.57) * 0.13])), ferro(new THREE.ConeGeometry(0.2, 0.16, 6), [0.5, 2.19, 0])], 0, 0, 0, 0, torto, torto * 0.7), x, lz);
  sombra(S, x, lz, 0.7);
  if (aceso) S.lamps.push([x + 0.5, 1.95, lz + DZ]);
}
// caixão simples de pinho, no prumo; `tampa` solta do lado
export const caixao = (p: V3, ry: number, seed: number, cruz = true): Geo[] => mv([viga(0.66, 0.36, 1.9, [0, 0.18, 0], [0, 0, 0], "#a47c50", "#d0a874", seed), viga(0.72, 0.06, 1.96, [0, 0.39, 0], [0, 0, 0], "#b08858", "#dcb684", seed + 1), ...(cruz ? [chato(box(0.06, 0.02, 0.6), "#5a3c24", [0, 0.43, -0.3]), chato(box(0.3, 0.02, 0.06), "#5a3c24", [0, 0.43, -0.42])] : [])], p[0], p[2], ry, p[1]);

// ------------------------------------------------------------------ Pouso da Lanterna: Tresvias voltou pra buscar madeira
function pouso(S: Site) {
  const p: Geo[] = [], [cx, cz] = M.pouso;
  // a lanterna grande: três paus, uma caixa de vidro do tamanho de um barril e fogo de breu, que não se apaga com chuva
  for (let i = 0; i < 3; i++) p.push(tube([[cx + Math.cos(i * 2.09 + 0.5) * 1.5, 0, cz + Math.sin(i * 2.09 + 0.5) * 1.5], [cx, 4.7, cz]], [0.13, 0.09], "#6a4e34", "#9a7650", 8));
  p.push(ferro(cyl(0.62, 0.5, 0.12, 8), [cx, 2.0, cz]), ferro(new THREE.ConeGeometry(0.72, 0.5, 8), [cx, 3.3, cz]), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ferro(box(0.05, 1.05, 0.05), [cx + Math.cos(i * 0.785) * 0.52, 2.55, cz + Math.sin(i * 0.785) * 0.52])), tube([[cx, 3.5, cz], [cx, 4.6, cz]], [0.03, 0.03], FE, FET, 5));
  for (let i = 0; i < 9; i++) p.push(placed(boulder(520 + i, 1, "#6a665e", "#98948a", null), [cx + Math.cos(i * 0.7) * 0.85, 0.05, cz + Math.sin(i * 0.7) * 0.85], 0.26, i));
  S.flame([cx, 2.05, cz + DZ], 1.6, 13), S.block(cx, cz + DZ, 0.9), S.lamps.push([cx, 2.6, cz + DZ], [cx + 2, 1.6, cz + 1 + DZ], [cx - 2, 1.6, cz - 1 + DZ]), sombra(S, cx, cz, 2.2, 0.5);
  // paliçada baixa do lado da mata, com sino de lata na corda: quem encosta faz barulho
  cerca(p, S, [[-113, 36], [-112, 25], [-92, 23], [-69, 24.6], [-65, 32]], 401, 0.05), cerca(p, S, [[-111, 49], [-108, 64], [-98, 67], [-86, 66]], 402, 0.05), cerca(p, S, [[-62, 51], [-61, 63], [-66, 67], [-76, 67]], 403, 0.05);
  poleiro(S, -89, 58 + DZ, "#2f6a52", "#5a9a7c");
  for (const [x, z] of [[-99, 23.7], [-84, 23.6], [-109.6, 56.6], [-94, 66.6], [-61.5, 57]]) p.push(smooth(cyl(0.07, 0.11, 0.18, 8), FE, [x, 0.72, z], 1, FET, DETAIL.metal));
  // madeira nova, já serrada, com o carimbo do carpinteiro; e a carga pronta pra descer
  p.push(...mv(pilha(3, 4.2, 0.27, 5), -66.5, 38.4, 0.35), ...[0, 1, 2, 3, 4].map((i) => viga(3, 0.09, 0.34, [-66 + (i % 2) * 0.1, 0.1 + i * 0.1, 50.6 + (i % 2) * 0.06], [0, 0.1, 0], "#b08a5a", "#deba86", i)), ...mv([placed(woodpileGeo(33), [0, 0, 0], 1)], -106.4, 49.6, 0.4), ...mv(caixas(610), -101.4, 45.6, 1.2));
  // a corneta de reserva, na mesa da Otília, e a cadeira virada pra mata
  p.push(viga(1.2, 0.08, 0.7, [-83, 0.8, 47.8]), ...[-0.45, 0.45].map((d) => viga(0.09, 0.78, 0.5, [-83 + d, 0.4, 47.8])), tube([[-83.35, 0.92, 47.8], [-83, 0.98, 47.7], [-82.66, 1.14, 47.8]], [0.035, 0.06, 0.13], "#a88a4a", "#e0c480", 9, 0, DETAIL.metal));
  p.push(viga(0.5, 0.08, 0.5, [-81.4, 0.46, 49.2]), viga(0.08, 0.9, 0.5, [-81.66, 0.7, 49.2]), ...[[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].map(([a, b]) => pau([-81.4 + a, 0.22, 49.2 + b], 0.46, 0.03)));
  // a sepultura vazia, com flor: trinta e nove nomes numa tábua só
  p.push(viga(1.9, 0.9, 0.08, [-106.6, 0.95, 60.4], [-0.06, 0, 0], "#8a6844", "#b89266"), pau([-107.4, 0.5, 60.4], 1, 0.06), pau([-105.8, 0.5, 60.4], 1, 0.06), ...[0, 1, 2, 3, 4].flatMap((i) => [-0.45, 0, 0.45].map((d) => chato(box(0.32, 0.035, 0.02), "#3a281a", [-106.6 + d, 1.26 - i * 0.14, 60.46 + i * 0.008]))));
  add(S, p), sombra(S, -66.5, 38.4, 2.4), sombra(S, -66, 50.6, 1.8);
  fogo(S, -86.6, 43.2, 0.95, true);
  add(S, mv(carroca(false), 0, 0), -78, 48.6, 1.9), add(S, mv(tora(3.6, 0.26, [0, 1.3, 0], Math.PI / 2, 3), 0, 0), -78, 48.6, 1.9), sombra(S, -78, 48.6, 2.8);
  // os lampiões que Irineu já acendeu: do pouso até a estrada de arrasto. Dali pra frente estão todos apagados
  for (const [x, z] of [[-112, 43.6], [-103, 45.4], [-97, 38], [-83, 38], [-94, 51.4], [-76, 51.6], [-72, 47.4], [-60, 44.6], [-46, 41.4], [-33, 38.8], [-20, 37]]) lampiao(S, x, z, true);
  add(S, bandeira(3.4, "#2f6a52", "#5a9a7c"), -106.4, 38.4);
  placa(S, -73.6, 41.4, [0, 1.3, -1.2]);
}
// ------------------------------------------------------------------ 1 · Casa do Resineiro
function resineiro(S: Site) {
  const [cx, cz] = M.resineiro, h = house({ w: 5.4, d: 4.2, roof: "palha", walls: "pedra", door: 0.8, seed: 921, dark: true, flowers: false, moss: 1, shutter: "#4e4a3a" }), p: Geo[] = [];
  add(S, h.geo, cx - 2, cz - 4.6), sombra(S, cx - 2, cz - 4.6, 4.2, 0.75);
  // o cogumelo entrou pela porta e saiu pelo telhado
  for (const [x, z, y, k, s] of [[-3.6, -4.2, 3.5, 1.7, 1], [-0.6, -5, 3.9, 1.2, 2], [-2.2, -3.2, 2.9, 0.9, 4]] as const) p.push(...mv(chapeu(0, 0, k, s), cx + x, cz + z, 0, y - 0.3));
  for (const [x, z, k, s] of [[1.6, -2, 1.1, 5], [2.6, -3, 0.75, 7], [-5.6, -2.2, 0.95, 8], [-6.4, -4, 0.7, 10], [5.4, 1.4, 0.8, 11]] as const) p.push(...chapeu(cx + x, cz + z, k, s));
  // prateleira de cumbucas, empilhadas pela boca; o cocho onde a resina esperava
  p.push(viga(2.6, 0.08, 0.5, [cx + 3.8, 0.5, cz - 4.8]), viga(2.6, 0.08, 0.5, [cx + 3.8, 1.1, cz - 4.8]), ...[-1.2, 1.2].map((d) => viga(0.1, 1.5, 0.5, [cx + 3.8 + d, 0.75, cz - 4.8])));
  for (let i = 0; i < 12; i++) p.push(smooth(lathe([[0.001, 0], [0.12, 0.01], [0.16, 0.16], [0.13, 0.15], [0.001, 0.09]], 12), i % 3 ? "#7a4a30" : "#8a5a3a", [cx + 2.8 + (i % 6) * 0.38, i > 5 ? 1.14 : 0.54, cz - 4.8], 1, "#a87050"));
  p.push(viga(2.4, 0.5, 0.8, [cx - 6.4, 0.25, cz + 1.8], [0, 0.5, 0], "#5a4430", "#7e6246"), smooth(box(2.1, 0.03, 0.56), AMB, [cx - 6.4, 0.51, cz + 1.8], 1, AMBT, DETAIL.none, [0, 0.5, 0]), placed(barrelGeo(41), [cx - 7.8, 0, cz - 0.4], 1));
  p.push(...machado(cx + 6.2, cz - 1.8, 0.52, 0.6), ...toco(cx + 6.2, cz - 1.8, 0.4, 0.5, 3));
  add(S, p), sombra(S, cx - 6.4, cz + 1.8, 1.5), sombra(S, cx + 3.8, cz - 4.8, 1.6);
  lume(S, cx + 4.6, cz + 5, 31), lume(S, cx - 5, cz + 6.2, 32, 3);
}
// ------------------------------------------------------------------ 2 · Pinhal das Cumbucas
function cumbucas(S: Site) {
  const [cx, cz] = M.cumbucas, r = rng(931);
  for (let i = 0; i < 17; i++) {
    const a = i * 2.39996, d = 3.4 + 9.4 * Math.sqrt((i + 0.5) / 17), x = Math.round(cx + Math.cos(a) * d), z = Math.round(cz + Math.sin(a) * d * 0.9);
    if (!noCaminho(x, z + DZ, 1.1)) sangrado(x, z, 40 + i, S);
  }
  // carrinho de mão com o pote grande, largado na metade da volta, e a escada curta
  const p: Geo[] = [viga(1.3, 0.1, 0.8, [cx + 5.4, 0.5, cz - 4.4], [0, 0.4, 0.1]), smooth(cyl(0.3, 0.3, 0.08, 14), "#5a4430", [cx + 4.7, 0.3, cz - 4.1], 1, "#7e6246", DETAIL.wood, [Math.PI / 2, 0, 0.4]), pot("#7a4a30", [cx + 5.5, 0.55, cz - 4.4], 1.5), smooth(cyl(0.2, 0.2, 0.03, 12), AMB, [cx + 5.5, 1.14, cz - 4.4], 1, AMBT)];
  for (let i = 0; i < 5; i++) p.push(pot(i % 2 ? "#7a4a30" : "#8a5a3a", [cx - 4 + r() * 8, 0, cz + 7 + r() * 1.4], 0.7 + r() * 0.3));
  add(S, p), sombra(S, cx + 5.4, cz - 4.4, 1.2), lume(S, cx - 7, cz - 6.4, 33);
}
// ------------------------------------------------------------------ 4 · Fornos de Breu
function fornos(S: Site) {
  const [cx, cz] = M.fornos, p: Geo[] = [];
  // três fornos redondos de tijolo. Só um continua aceso: ele ainda põe lenha
  for (const [dx, dz, k, on] of [[-6.4, -6, 1, false], [0, -7.4, 1.18, true], [6.6, -5.6, 0.95, false]] as const) {
    const x = cx + dx, z = cz + dz;
    add(S, [pc(lathe([[2.05 * k, 0], [2.1 * k, 0.8 * k], [1.7 * k, 1.8 * k], [0.9 * k, 2.5 * k], [0.42 * k, 2.7 * k], [0.4 * k, 3.1 * k], [0.28 * k, 3.1 * k]], 20), "#7a4a38", [0, 0, 0], { surf: SURF.tijolo, top: "#a8705a" }), pc(lathe([[2.2 * k, 0], [2.24 * k, 0.4], [2.06 * k, 0.5]], 20), "#6a6058", [0, 0, 0], { surf: SURF.alvenaria, top: "#968a7e" }), chato(arch(0.95 * k, 1.05 * k, 0.24), on ? "#e8701a" : "#120c0a", [0, 0, 1.98 * k], [0, 0, 0], on ? "#ffc04a" : "#120c0a"), pc(new THREE.TorusGeometry(0.52 * k, 0.12, 6, 14, Math.PI), "#6a6058", [0, 0.62 * k, 2.06 * k], { surf: SURF.pedra, top: "#968a7e" }), tube([[1.7 * k, 0.35, 0.8], [2.4 * k, 0.24, 1.3], [2.9 * k, 0.16, 1.7]], [0.12, 0.1, 0.09], "#4a4a4e", "#6e6e74", 8, 0, DETAIL.metal), chato(cyl(0.36, 0.36, 0.03, 14), "#140e0a", [3.1 * k, 0.52, 1.9], [0, 0, 0], "#3a2a1c"), smooth(cyl(0.42, 0.36, 0.52, 14), "#5a4430", [3.1 * k, 0.26, 1.9], 1, "#7e6246", DETAIL.wood)], x, z);
    S.block(x, z + DZ, 1.7 * k), sombra(S, x, z, 3 * k, 0.75);
    if (on) S.flame([x, 0.2, z + 2.2 * k + DZ], 0.9, 8), S.smokes.push([x, 3.2 * k, z + DZ]), S.lamps.push([x, 1, z + 3 + DZ]);
  }
  // barris de breu selados, com a marca do império; lenha rachada hoje
  for (let i = 0; i < 9; i++) p.push(placed(barrelGeo(60 + i), [cx + 9.4 + (i % 3) * 0.95, i > 5 ? 0.92 : 0, cz + 3.6 + (i % 2) * 0.8 - (i > 5 ? 0.3 : 0)], 1), chato(box(0.3, 0.3, 0.02), "#2a1c14", [cx + 9.4 + (i % 3) * 0.95, (i > 5 ? 0.92 : 0) + 0.5, cz + 4.06 + (i % 2) * 0.8 - (i > 5 ? 0.3 : 0)]));
  p.push(...mv([placed(woodpileGeo(44), [0, 0, 0], 1.2)], cx - 9.6, cz - 0.6, 0.5), ...toco(cx - 6.8, cz + 3.4, 0.5, 0.55, 5, false), ...machado(cx - 6.8, cz + 3.4, 0.57, 1.1));
  for (let i = 0; i < 9; i++) p.push(viga(0.6, 0.12, 0.16, [cx - 7.8 + Math.sin(i * 2.3) * 1.5, 0.08, cz + 4.2 + Math.cos(i * 1.7) * 1.2], [0, i, 0.1], "#a47c50", "#d8b07c", i));
  add(S, p), sombra(S, cx + 10.4, cz + 4, 2.2), sombra(S, cx - 9.6, cz - 0.6, 1.9);
  // breu derramado que endureceu no chão
  mole(S, [[-2.6, 0.6, 1.3], [4.2, -0.6, 1], [1, 4.8, 0.8]].flatMap(([a, b, k], i) => mancha(cx + a, cz + b, k, i + 1, "#2a1e18", "#4a362a")));
}
// ------------------------------------------------------------------ Serraria Velha: a porta está pregada por dentro; entra-se pela bica da serragem (sim/data/serraria.ts)
function serraria(S: Site) {
  const [cx, cz] = M.serraria, p: Geo[] = [], r = rng(951);
  // galpão comprido, telhado de lasca, tábua pregada em tudo que é vão
  p.push(wall(15, 0.7, 7.4, SURF.alvenaria, "#6e665c", "#978c7e", [0, 0.35, -1], 0.05));
  for (let i = 0; i < 25; i++) p.push(viga(0.6, 3.2, 0.12, [-7.2 + i * 0.6, 2.2, 2.6], [0, 0, (r() - 0.5) * 0.015], i % 3 ? "#5e4a36" : "#6a5440", "#8c7056", i));
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) p.push(viga(0.12, 3.2, 0.6, [s * 7.35, 2.2, -4.3 + i * 0.6], [0, 0, 0], i % 3 ? "#5e4a36" : "#6a5440", "#8c7056", i));
  p.push(viga(14.8, 3.2, 0.14, [0, 2.2, -4.6], [0, 0, 0], "#5e4a36", "#8c7056"), ...roof({ w: 15, d: 7.6, rise: 2.7, y: 3.8, kind: "lasca", seed: 88, over: 0.6, gable: 0.5 }).map((g) => g.translate(0, 0, -1)));
  // porta de correr, pregada por dentro: as pontas dos pregos saem pra fora
  p.push(chato(box(3.4, 2.7, 0.06), "#17100c", [0, 1.8, 2.66]), ...[-0.85, 0.85].map((d) => viga(1.62, 2.6, 0.1, [d, 1.8, 2.74], [0, 0, 0], "#6a5038", "#94724e", 3)), ...[0.9, 1.8, 2.6].map((y) => viga(3.5, 0.2, 0.07, [0, y, 2.83], [0, 0, (y - 1.8) * 0.05], "#7a6044", "#a4845e")));
  for (let i = 0; i < 18; i++) p.push(ferro(new THREE.ConeGeometry(0.025, 0.12, 4), [-1.55 + (i % 9) * 0.39, i > 8 ? 2.6 : 0.9, 2.9], [Math.PI / 2, 0, 0]));
  // uma fresta de luz amarela que não deveria ter
  p.push(chato(box(0.05, 2.2, 0.02), "#ffb040", [0.02, 1.8, 2.81], [0, 0, 0], "#ffe09a"));
  // a bica: vão baixo na parede, rampa de tábua e a serragem fresca que ainda escorre. Larga o bastante pra uma pessoa agachada
  p.push(chato(box(2.1, 1.35, 0.06), "#120c09", [5.5, 0.72, 2.68]), chato(box(1.7, 0.5, 0.02), "#c8782a", [5.5, 0.4, 2.72], [0, 0, 0], "#ffb860"), ...[-1, 1].map((s) => viga(0.18, 1.5, 0.2, [5.5 + s * 1.12, 0.75, 2.74], [0, 0, 0], "#4e3a2a", "#7a5c42")), viga(2.6, 0.2, 0.24, [5.5, 1.5, 2.74], [0, 0, 0.02], "#4e3a2a", "#7a5c42"));
  add(S, p, cx, cz), S.lamps.push([cx, 1.6, cz + 3.4 + DZ], [cx + 5.5, 0.7, cz + 3.3 + DZ]);
  mole(S, [viga(1.9, 0.07, 1.7, [cx + 5.5, 0.12, cz + 3.5], [0.14, 0, 0], "#6a5038", "#94724e"), ...[[5.5, 3.6, 1.0, 0.16, 0.9], [5.9, 4.7, 1.3, 0.2, 0.8], [6.9, 5.3, 1.2, 0.26, 0.8]].map(([x, z, a, h, b]) => smooth(ball(1), "#c89a60", [cx + x, 0.05, cz + z], [a, h, b], "#f0d09a", DETAIL.none))]);
  for (let i = -7; i <= 7; i++) for (let j = -5; j <= 2; j++) S.block(cx + i, cz + j + DZ, 0.5);
  sombra(S, cx - 4, cz, 5, 0.75), sombra(S, cx + 4, cz, 5, 0.75);
  // cento e quinze caixões, empilhados no prumo, com o número a giz
  const q: Geo[] = [];
  for (const [bx, n, k] of [[-11.6, 3, 5], [11.4, 3, 6]] as const) for (let i = 0; i < n; i++) for (let y = 0; y < k - i; y++) q.push(...caixao([cx + bx + (i - 1) * 0.86, y * 0.44, cz + 3.4], (r() - 0.5) * 0.06, i * 7 + y, y === k - i - 1));
  q.push(...caixao([cx - 7.4, 0, cz + 6.2], 1.2, 91, false), ...mv([viga(0.72, 0.06, 1.96, [0, 0, 0], [0, 0, 0], "#b08858", "#dcb684")], cx - 5.8, cz + 6.6, 1.5, 0.35, 0, 0.5));
  // o monte de serragem, a serra de dois cabos e as toras que não chegaram a entrar
  q.push(pc(new THREE.ConeGeometry(1.7, 1.2, 16), "#b08e5e", [cx + 8.5, 0.56, cz + 6.2], { surf: SURF.terra, top: "#e0c08c" }), ...mv(pilha(4, 5.4, 0.36, 9), cx - 15.4, cz - 1.6, 1.57));
  add(S, q), sombra(S, cx - 11.6, cz + 3.4, 2, 0.7), sombra(S, cx + 11.4, cz + 3.4, 2, 0.7), sombra(S, cx - 15.4, cz - 1.6, 3, 0.7), sombra(S, cx + 8.5, cz + 6.2, 1.9, 0.4);
  lampiao(S, cx + 3.4, cz + 5, false, 0.1), lampiao(S, cx - 3.8, cz + 5.2, false);
}
// ------------------------------------------------------------------ 3 · Toca do Barranco
function toca(S: Site) {
  const [cx, cz] = M.toca, r = rng(961), p: Geo[] = [];
  den(S, cx - 6.4, cz - 4 + DZ, 1.1, 1.25, 77, true);
  for (let i = 0; i < 15; i++) p.push(...osso(cx + (r() - 0.4) * 15, cz + (r() - 0.4) * 12, r() * 6, 0.8 + r() * 0.4));
  // capacete e bota: comem o que acham. E o arreio do cavalo de arrasto, inteiro
  p.push(...caveira(cx + 2.4, cz - 4.6, 0.5, 1.5), smooth(ball(0.2), "#6a4a30", [cx - 1.4, 0.1, cz + 3.6], [1, 0.8, 1.2], "#94704c", DETAIL.none), tube([[cx + 4, 0.06, cz + 3], [cx + 4.7, 0.1, cz + 3.4], [cx + 5.2, 0.06, cz + 2.8], [cx + 4.4, 0.08, cz + 2.4]], [0.05, 0.05, 0.05, 0.05], "#4a3020", "#7a5438", 6), smooth(new THREE.TorusGeometry(0.4, 0.09, 6, 14), "#5a3a26", [cx + 4.6, 0.12, cz + 2], 1, "#8a6040", DETAIL.none, [1.4, 0, 0.3]));
  mole(S, p);
}
// ------------------------------------------------------------------ 5 · Pinguela das Teias
function pinguela(S: Site) {
  const [cx, cz] = M.pinguela, p: Geo[] = [], w: Geo[] = [];
  // córrego seco que cruza a volta do leste; a ponte de troncos ainda aguenta
  mole(S, [...Array.from({ length: 15 }, (_, i) => mancha(cx - 13 + i * 1.86, cz - 1 + (13 - i * 1.86) * 0.12, 1.5, i + 31, "#3a2e22", "#5c4a36", 0.03 + (i % 3) * 0.003)).flat(), ...Array.from({ length: 11 }, (_, i) => viga(0.44, 0.14, 4.2, [cx - 1.4 + i * 0.46 - 1, 0.12, cz - 1 + (i % 2) * 0.1], [0, 0.04 * ((i % 3) - 1), 0], "#6a5038", "#94724e", i))]);
  for (let i = 0; i < 20; i++) { const x = cx - 12 + i * 1.26; if (Math.abs(x - cx) > 3) p.push(pedra(0.5, 0.3, 0.4, [x, 0.1, cz - 1 + (i % 2 ? 1.5 : -1.5) - (x - cx) * 0.12], [0, i, 0], i)); }
  // troncos mortos com teia de um lado ao outro
  for (const [ax, az, bx, bz, s] of [[-6.4, -5.4, -2.8, -6, 1], [3.6, -6.2, 7, -5, 2], [-8, 3.8, -4.6, 4.6, 3], [4.4, 5, 8.2, 4, 4], [8.6, -1.8, 9.6, 1.6, 5]] as const) {
    const L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax);
    for (const [x, z] of [[ax, az], [bx, bz]]) p.push(smooth(cyl(0.12, 0.2, 3.1, 8), "#5a5048", [cx + x, 1.5, cz + z], 1, "#867a6c", DETAIL.bark, [0.03 * s, s, 0.04])), sombra(S, cx + x, cz + z, 0.8);
    w.push(...mv(teia(L - 0.2, 2.6, s + 10), cx + (ax + bx) / 2, cz + (az + bz) / 2, ry, 0.25));
  }
  w.push(...manta(cx - 5, cz - 3, 1.7, 1), ...manta(cx + 6, cz + 1.6, 1.5, 2), ...casulo([cx - 4.6, 1.5, cz - 5.6], 0.55, 1), ...casulo([cx + 5.4, 1.2, cz - 5.5], 0.45, 2, [0.2, 0, 0.2]));
  add(S, p), mole(S, w);
  lampiao(S, cx - 3.4, cz + 3, false, 0.14);
}
// ------------------------------------------------------------------ 6 · Derrubada Velha
function derrubada(S: Site) {
  const [cx, cz] = M.derrubada, r = rng(971), p: Geo[] = [];
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996 + 0.6, d = 2.5 + 13 * Math.sqrt((i + 0.5) / 26), x = Math.round(cx + Math.cos(a) * d), z = Math.round(cz + Math.sin(a) * d * 0.85);
    if (noCaminho(x, z + DZ, 1.1)) continue;
    const k = 0.36 + r() * 0.24;
    p.push(...toco(x, z, k, 0.42 + r() * 0.2, i)), sombra(S, x, z, 1.1);
    if (i % 5 === 1) p.push(...machado(x, z, 0.55, r() * 6));
  }
  // tora que ficou no meio do corte, com a serra de dois cabos presa nela
  p.push(...tora(6.2, 0.5, [cx - 7.4, 0.5, cz + 7.4], 0.35, 2), ...mv([ferro(box(0.05, 0.42, 2.7, 0.01), [0, 0.86, 0]), pau([0, 1.12, 1.36], 0.5, 0.035), pau([0, 1.12, -1.36], 0.5, 0.035)], cx - 6.6, cz + 7.1, 0.35), ...tora(4.6, 0.42, [cx + 8.4, 0.42, cz - 7.4], -0.5, 3), ...tora(3.4, 0.3, [cx + 4.6, 0.3, cz + 9.6], 0.1, 4));
  // corrente de arrasto e a canga
  for (let i = 0; i < 15; i++) p.push(smooth(new THREE.TorusGeometry(0.11, 0.03, 4, 9), FE, [cx + 5 + i * 0.17, 0.06, cz - 5.4 - Math.sin(i * 0.4) * 0.5], 1, FET, DETAIL.metal, [i % 2 ? 1.5 : 0.2, 0, 0]));
  add(S, p), sombra(S, cx - 7.4, cz + 7.4, 3), sombra(S, cx + 8.4, cz - 7.4, 2.4);
  lampiao(S, cx - 2.4, cz + 4, false, -0.12), lampiao(S, cx + 10, cz + 4.6, false);
}
// ------------------------------------------------------------------ 7 · Roda de Cogumelos
function roda(S: Site) {
  const [cx, cz] = M.roda, p: Geo[] = [];
  // doze em roda, do mesmo tamanho; embaixo de cada um, um cabo de machado
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26, x = Math.round(cx + Math.cos(a) * 9), z = Math.round(cz + Math.sin(a) * 7.6);
    if (noCaminho(x, z + DZ, 1)) continue;
    p.push(...chapeu(x, z, 1.75, i + 3), pau([x + Math.cos(a) * 0.55, 0.12, z + Math.sin(a) * 0.55], 0.6, 0.032, [0, -a, 1.35], "#8a6440", "#b88e5e")), S.block(x, z + DZ, 0.42), sombra(S, x, z, 1.4);
  }
  add(S, p);
  for (const [x, z, s] of [[-5, 1.6, 41], [4.4, -2, 42], [1, 4.4, 43], [-2, -4.6, 44], [10.6, 5, 45]]) lume(S, cx + x, cz + z, s, 3);
}
// ------------------------------------------------------------------ 8 · Tronco Oco
function oco(S: Site) {
  const [cx, cz] = [M.oco[0], M.oco[1] - 5], p: Geo[] = [], L = 13, R = 2.1;
  // tronco caído há mais tempo que o império, oco de ponta a ponta. A casca é um tubo; dentro, escuro
  const casca = new THREE.CylinderGeometry(R, R * 1.12, L, 20, 6, true), miolo = new THREE.CylinderGeometry(R * 0.82, R * 0.92, L * 0.99, 18, 1, true), ps = casca.attributes.position, r = rng(981);
  for (let i = 0; i < ps.count; i++) { const k = 1 + Math.sin(ps.getY(i) * 1.3 + Math.atan2(ps.getZ(i), ps.getX(i)) * 5) * 0.045; ps.setX(i, ps.getX(i) * k), ps.setZ(i, ps.getZ(i) * k); }
  casca.computeVertexNormals();
  p.push(smooth(casca, "#4e3c2c", [0, R * 0.8, 0], 1, "#80664c", DETAIL.bark, [0, 0, Math.PI / 2]), smooth(miolo, "#120d0a", [0, R * 0.8, 0], 1, "#1e1610", DETAIL.none, [0, 0, Math.PI / 2]));
  for (const s of [-1, 1]) p.push(smooth(new THREE.TorusGeometry(R * (s < 0 ? 1.02 : 0.92), 0.2, 7, 22), "#6a523a", [(s * L) / 2, R * 0.8, 0], 1, "#a08060", DETAIL.wood, [0, Math.PI / 2, 0]), smooth(cyl(R * 0.86, R * 0.86, 0.04, 18), "#0a0706", [s * (L / 2 - 0.5), R * 0.8, 0], 1, "#0a0706", DETAIL.none, [0, 0, Math.PI / 2]));
  // raiz arrancada numa ponta, musgo e cogumelo de prateleira no dorso
  for (let i = 0; i < 9; i++) { const a = i * 0.7; p.push(tube([[-L / 2, R * 0.8 + Math.sin(a) * R * 0.9, Math.cos(a) * R * 0.9], [-L / 2 - 1.1 - r() * 0.8, R * 0.8 + Math.sin(a) * R * 1.5, Math.cos(a) * R * 1.4], [-L / 2 - 1.7 - r(), Math.max(0, R * 0.7 + Math.sin(a) * R * 1.8), Math.cos(a) * R * 1.8]], [0.26, 0.15, 0.04], "#4a3828", "#7a604a", 6, 0, DETAIL.bark, i + 1)); }
  for (let i = 0; i < 16; i++) p.push(smooth(ball(0.5), i % 2 ? "#3e5a34" : "#4e6a3a", [(r() - 0.5) * L * 0.9, R * 1.78, (r() - 0.5) * 1.5], [1.4, 0.22, 1], "#7a9a54", DETAIL.none));
  for (let i = 0; i < 7; i++) p.push(smooth(cyl(0.34, 0.2, 0.1, 12), "#8a6a44", [-4.4 + i * 1.4, R * (1.1 + (i % 2) * 0.24), R * (0.98 - (i % 2) * 0.12)], [1, 1, 0.7], "#d0ac74"));
  add(S, p, cx, cz, 0.12);
  for (let i = -6; i <= 6; i++) for (const d of [-1, 0, 1]) S.block(cx + i, Math.round(cz + d - i * 0.12) + DZ, 0.6);
  for (const d of [-4, 0, 4]) sombra(S, cx + d, cz, 3.2, 0.7);
  // o que cai de quem dorme de cabeça pra baixo
  mole(S, Array.from({ length: 22 }, () => chato(cyl(0.12 + r() * 0.14, 0.16, 0.02, 9), "#1e1812", [cx + (r() - 0.5) * 17, 0.05, cz + 3 + r() * 6], [0, 0, 0], "#4a4034")));
  lume(S, cx + 8.4, cz + 3, 51), lume(S, cx - 6, cz + 5.6, 52, 3);
}
// ------------------------------------------------------------------ 9 · Rancho dos Quarenta
function rancho(S: Site) {
  const [cx, cz] = M.rancho, p: Geo[] = [], r = rng(991);
  // dois alojamentos abertos: telhado em cima de esteio, rede armada, nada fora do lugar
  for (const [dx, dz, s] of [[-7, -7.6, 1], [6.4, -8.2, 2]] as const) {
    const q: Geo[] = [], W = 9;
    for (const a of [-4.3, -1.45, 1.45, 4.3]) for (const b of [-1.8, 1.8]) q.push(pau([a, 1.25, b], 2.5, 0.1));
    q.push(...roof({ w: W, d: 3.8, rise: 1.4, y: 2.45, kind: "lasca", seed: 70 + s, over: 0.4, gable: 0.3 }));
    for (let i = 0; i < 3; i++) for (const b of [-0.8, 0.8]) { const x0 = -4.2 + i * 2.86, c = ["#7a7058", "#6a7468", "#80684e"][(i + (b > 0 ? 1 : 0)) % 3]; q.push(...[0, 1, 2, 3].map((k) => pano(0.62, 0.05, 0.6, c, [x0 + 0.5 + k * 0.6, 0.72 + Math.abs(k - 1.5) * 0.16, b], [0, 0, (k - 1.5) * 0.24], "#b0a68c"))); }
    add(S, q, cx + dx, cz + dz), sombra(S, cx + dx - 2.2, cz + dz, 3, 0.65), sombra(S, cx + dx + 2.2, cz + dz, 3, 0.65);
  }
  // a parede das canecas: quarenta pregos, quarenta canecas
  p.push(viga(5.4, 1.5, 0.1, [cx - 9.4, 1.35, cz + 6.8], [0, 0.35, 0], "#6a5038", "#94724e"), ...[-2.5, 2.5].map((d) => pau([cx - 9.4 + d * Math.cos(0.35), 1, cz + 6.8 - d * Math.sin(0.35)], 2.1, 0.08)));
  for (let i = 0; i < 40; i++) { const u = -2.35 + (i % 10) * 0.52, y = 0.86 + Math.floor(i / 10) * 0.33; p.push(...mv([smooth(cyl(0.07, 0.065, 0.13, 9), "#8a8d94", [u, y, 0.13], 1, "#c4c8d0", DETAIL.metal), smooth(new THREE.TorusGeometry(0.045, 0.012, 4, 8), "#8a8d94", [u + 0.08, y, 0.13], 1, "#c4c8d0", DETAIL.metal)], cx - 9.4, cz + 6.8, 0.35)); }
  // mesas compridas, com prato pra todos; o caldeirão no meio
  for (const [dx, dz] of [[-2.6, 5.4], [3.8, 5.8]] as const) {
    p.push(...mv([viga(4.6, 0.09, 0.95, [0, 0.78, 0], [0, 0, 0], C.plank, "#a08a6c"), ...[-1.8, 1.8].map((q) => viga(0.12, 0.76, 0.8, [q, 0.38, 0])), ...[-0.85, 0.85].flatMap((b) => [viga(4.4, 0.08, 0.3, [0, 0.44, b]), ...[-1.7, 1.7].map((q) => viga(0.09, 0.42, 0.26, [q, 0.21, b]))]), ...Array.from({ length: 10 }, (_, i) => smooth(cyl(0.15, 0.1, 0.04, 13), "#8a7050", [-1.9 + (i % 5) * 0.95, 0.85, i > 4 ? 0.28 : -0.28], 1, "#b89a70"))], cx + dx, cz + dz, dx * 0.02));
    sombra(S, cx + dx, cz + dz, 2.6, 0.6);
  }
  for (let i = 0; i < 9; i++) p.push(placed(boulder(560 + i, 1, "#5e5a54", "#8a847a", null), [cx + 9.6 + Math.cos(i * 0.7) * 0.9, 0.05, cz + 1 + Math.sin(i * 0.7) * 0.9], 0.24, i));
  p.push(...[0, 1, 2].map((i) => tube([[cx + 9.6 + Math.cos(i * 2.09) * 1.1, 0, cz + 1 + Math.sin(i * 2.09) * 1.1], [cx + 9.6, 2.1, cz + 1]], [0.05, 0.04], "#5a4632", "#86684a", 6)), smooth(lathe([[0.001, 0], [0.34, 0.04], [0.52, 0.32], [0.46, 0.64], [0.53, 0.7], [0.45, 0.68], [0.001, 0.6]], 16), "#33333a", [cx + 9.6, 0.5, cz + 1], 1, "#54545e", DETAIL.metal));
  // machados no cavalete, na ordem; faltam os quarenta. E a tábua do turno
  p.push(viga(3, 0.12, 0.12, [cx + 9.4, 1, cz - 2.6], [0, 0.2, 0]), ...[-1.3, 1.3].map((d) => pau([cx + 9.4 + d, 0.5, cz - 2.6 - d * 0.2], 1, 0.06)), viga(1.5, 1.1, 0.08, [cx + 1.4, 1.5, cz - 4.6], [-0.05, 0, 0], "#4a3a2c", "#6a543e"), ...[-0.65, 0.65].map((d) => pau([cx + 1.4 + d, 0.9, cz - 4.62], 1.8, 0.06)), ...Array.from({ length: 24 }, (_, i) => chato(box(0.03, 0.14, 0.02), "#e0d8c4", [cx + 0.82 + (i % 12) * 0.1, i > 11 ? 1.36 : 1.68, cz - 4.54], [0, 0, i % 5 === 4 ? 0.9 : 0])));
  for (let i = 0; i < 6; i++) p.push(sack(i % 2 ? "#8a7c5e" : "#9a8a68", [cx + 11.4 + (i % 3) * 0.55, i > 2 ? 0.45 : 0, cz + 6 + r() * 0.3], 1));
  add(S, p), sombra(S, cx - 9.4, cz + 6.8, 2.4), sombra(S, cx + 9.6, cz + 1, 1.8);
  for (const [x, z, t] of [[-3, -3, 0.1], [4.6, 1.8, -0.08], [-11.4, 1.8, 0]]) lampiao(S, cx + x, cz + z, false, t);
}
// ------------------------------------------------------------------ 10 · Véu das Viúvas
function veu(S: Site) {
  const [cx, cz] = M.veu, p: Geo[] = [], w: Geo[] = [], R = 9.4;
  // roda de troncos secos, com pano de teia de um pro outro
  const pts = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 6.283 + 0.35; return [Math.cos(a) * R, Math.sin(a) * R * 0.8] as const; });
  pts.forEach(([x, z], i) => {
    if (noCaminho(cx + x, cz + z + DZ, 0.8)) return;
    p.push(smooth(cyl(0.13, 0.24, 3.5, 8), "#5a5450", [cx + x, 1.7, cz + z], 1, "#8a8278", DETAIL.bark, [Math.sin(i) * 0.08, i, Math.cos(i * 2) * 0.08])), sombra(S, cx + x, cz + z, 0.9);
    const [bx, bz] = pts[(i + 1) % 9], L = Math.hypot(bx - x, bz - z);
    if (i % 3 !== 1 && !noCaminho(cx + (x + bx) / 2, cz + (z + bz) / 2 + DZ, 1.6)) w.push(...mv(teia(L - 0.2, 3, i + 21, 1.15), cx + (x + bx) / 2, cz + (z + bz) / 2, Math.atan2(-(bz - z), bx - x), 0.2));
  });
  for (const [x, z, k, s] of [[-6.6, -5.2, 0.7, 3], [5.8, -5.4, 0.9, 4], [7.6, 2.4, 0.6, 5]] as const) w.push(...casulo([cx + x, 1.6, cz + z], k, s), tube([[cx + x, 1.6 + k * 0.7, cz + z], [cx + x, 3.3, cz + z]], [0.02, 0.02], FIO, FIOT, 4));
  for (const [x, z, k] of [[-2, 1, 2.4], [3.4, -2.4, 1.9], [1, 4.4, 1.5]] as const) w.push(...manta(cx + x, cz + z, k, Math.round(k * 10)));
  // a bota de alguém, e só
  p.push(smooth(box(0.18, 0.42, 0.2, 0.05), "#4a3020", [cx + 2.4, 0.21, cz + 1.8], 1, "#7a5438"), smooth(box(0.18, 0.14, 0.4, 0.05), "#4a3020", [cx + 2.4, 0.07, cz + 1.92], 1, "#7a5438"));
  add(S, p), mole(S, w), lume(S, cx - 4.4, cz + 4.4, 61, 3);
}
// ------------------------------------------------------------------ 11 · O toco do Pinheiro-Mãe
function mae(S: Site) {
  const [cx, cz] = [M.mae[0], M.mae[1] - 1], p: Geo[] = [], R = 3.7, H = 1.5, r = rng(1011);
  p.push(smooth(cyl(R, R * 1.16, H, 26), "#4a3626", [0, H / 2, 0], 1, "#7c6046", DETAIL.bark));
  // o corte: anéis, um por quarto de século, e o miolo de âmbar
  for (const [k, c, t] of [[0.95, "#a8804c", "#d8b47c"], [0.8, "#96703f", "#c4a06a"], [0.72, "#a8804c", "#d8b47c"], [0.55, "#96703f", "#c4a06a"], [0.47, "#a8804c", "#d8b47c"], [0.3, "#7a4a1e", "#a8703a"]] as const) p.push(smooth(cyl(R * k, R * k, 0.04, 26), c, [0, H + 0.02 + (1 - k) * 0.05, 0], 1, t, DETAIL.none));
  for (let i = 0; i < 9; i++) { const a = i * 0.698, d = i % 2 ? 0.5 : 0.26, h = 0.35 + r() * 0.6; p.push(pc(new THREE.OctahedronGeometry(0.24, 0), AMB, [Math.cos(a) * d, H + h * 0.5, Math.sin(a) * d], { tex: 0, top: AMBT, vary: 0, s: [0.7, h * 2.3, 0.7], r: [Math.sin(a) * 0.25, a, -Math.cos(a) * 0.25] })); }
  // raízes que ainda seguram o chão, com âmbar nas rachaduras
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283 + (r() - 0.5) * 0.3, L = R * (1.7 + r() * 0.8), c = Math.cos(a), s = Math.sin(a);
    if (noCaminho(cx + c * L * 0.9, cz + s * L * 0.9 + DZ, 0.6)) continue;
    p.push(tube([[c * R * 0.9, H * 0.62, s * R * 0.9], [c * R * 1.3, H * 0.34, s * R * 1.3], [c * L, -0.05, s * L]], [0.62, 0.42, 0.12], "#4a3626", "#7c6046", 8, 0, DETAIL.bark, i + 1));
    if (i % 3 === 0) p.push(smooth(ball(0.13), AMB, [c * R * 1.28, H * 0.66, s * R * 1.28], [1.6, 0.6, 0.8], AMBT));
  }
  // cunhas, marreta e a serra maior que já fizeram; quarenta machados deitados em volta, largados na mesma hora
  p.push(...mv([ferro(box(5.4, 0.5, 0.05, 0.01), [0, 0, 0], [0, 0, 0.05]), pau([2.86, 0.1, 0], 0.9, 0.05), pau([-2.86, -0.1, 0], 0.9, 0.05)], -1.2, R * 1.32, 0.12, 0.55, -0.35), ...[0.6, 1.4, 2.3].map((a) => ferro(new THREE.ConeGeometry(0.16, 0.6, 4), [Math.cos(a) * R * 1.02, H * 0.72, Math.sin(a) * R * 1.02], [0, 0, 0.3])));
  add(S, p, cx, cz);
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) if (Math.hypot(i, j) < R * 1.12) S.block(cx + i, cz + j + DZ, 0.55);
  const q: Geo[] = [];
  for (let i = 0; i < 26; i++) { const a = i * 2.39996, d = 6.4 + (i % 4) * 1.7; q.push(...mv([pau([0, 0, 0], 0.95, 0.03, [0, 0, 1.57], "#7a5a3c", "#a47e56"), ferro(box(0.05, 0.2, 0.3, 0.02), [0.45, 0, 0.09])], cx + Math.cos(a) * d, cz + Math.sin(a) * d * 0.85, a * 1.7, 0.07)); }
  mole(S, q);
  sombra(S, cx, cz, 5.6, 0.75), S.lamps.push([cx, H + 0.6, cz + DZ], [cx, H + 0.4, cz + 1.5 + DZ]);
}
// ------------------------------------------------------------------ 12 · Boca dos Casulos: a cortina tem um rasgo, e por ele se entra (sim/data/casulos.ts)
function casulos(S: Site) {
  const [cx, cz] = M.casulos, p: Geo[] = [], w: Geo[] = [], r = rng(1021);
  // a garganta: dois paredões e, no fundo, a cortina de teia grossa que fecha a passagem
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) p.push(placed(boulder(800 + i + (s > 0 ? 9 : 0), 2, "#56524e", "#847e78", i % 2 ? "#4e5a3a" : null, 1.15, 0.5), [cx + 1.6 + s * (3.3 + i * 0.5), 0.9 + (i % 2) * 0.5, cz - 6.4 - i * 0.9 + (i % 2)], 1.7 + r() * 0.7, r() * 6));
  p.push(chato(arch(4.6, 3.9, 0.3), "#07080a", [cx + 1.6, 0, cz - 8.6]));
  for (let i = 0; i < 2; i++) w.push(...mv(teia(5.2, 4.2, 80 + i, 1.8), cx + 1.6, cz - 8.3 + i * 0.3, 0, 0));
  // cortina aberta no meio, uma folha pra cada lado, costurada e recosturada; dentro, a claridade verde dos vidros
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const d = 0.75 + i * 0.36, h = 3.3 - i * 0.24; w.push(smooth(cyl(0.1, 0.2, h, 7), FIO, [cx + 1.6 + s * (d + 0.12), h / 2 + 0.1, cz - 7.7 + (i % 2) * 0.12], [1, 1, 0.4], FIOT, DETAIL.cloth, [0, 0, s * (0.2 - i * 0.05)])); }
  p.push(chato(box(1.1, 1.5, 0.02), "#6a8a3a", [cx + 1.6, 0.8, cz - 8.2], [0, 0, 0], "#c8e07a"));
  S.lamps.push([cx + 1.6, 0.9, cz - 7.4 + DZ]);
  for (const i of [-3, -2, 2, 3]) S.block(cx + i + 1, cz - 7 + DZ, 0.6);
  for (let i = -2; i <= 5; i++) S.block(cx + i, cz - 9 + DZ, 0.6);
  // casulos do tamanho de gente, de pé, deitados e pendurados. Um tem um lampião dentro, ainda aceso
  for (const [x, z, k, s, a] of [[-7, -5.4, 1.15, 1, 0.1], [-8.2, -3, 1.05, 2, -0.12], [8.4, -4.2, 1.2, 3, 0.08], [9, -1.6, 0.95, 4, 0.14], [-6, 5.4, 1.1, 5, 1.5], [6.6, 5, 1, 6, -1.45]] as const) p.push(...casulo([cx + x, Math.abs(a) > 1 ? 0.34 : 0.78 * k, cz + z], k, s, [0, s, a])), sombra(S, cx + x, cz + z, 1.1, 0.6);
  p.push(...casulo([cx - 4.6, 0.85, cz - 7], 1.15, 7), chato(ball(0.16), "#ffb040", [cx - 4.6, 0.9, cz - 6.62], [0, 0, 0], "#fff0b0"));
  S.lamps.push([cx - 4.6, 0.9, cz - 6.5 + DZ]);
  for (const [x, z, k] of [[0, 0, 2.8], [-5, 1.6, 2], [5.4, 0.8, 2.1], [1.4, 5.8, 1.7], [1.6, -5, 2.4]] as const) w.push(...manta(cx + x, cz + z, k, Math.round(k * 10) + 3));
  for (let i = 0; i < 10; i++) w.push(...osso(cx + (r() - 0.5) * 15, cz + (r() - 0.35) * 11, r() * 6, 0.8));
  add(S, p), mole(S, w), sombra(S, cx + 1.6, cz - 7.6, 5, 0.75), lume(S, cx + 7.4, cz + 1.4, 71, 3);
}
// ------------------------------------------------------------------ a Torre da Corneta
function torre(S: Site) {
  const x = M.torre[0], z = M.torre[1] - 6, p: Geo[] = [], r = rng(1031), H = 6.2;
  // quatro esteios, escada em volta, plataforma; a corneta, do tamanho de um homem, virada pra mata
  for (const a of [-1, 1]) for (const b of [-1, 1]) p.push(pau([a * 1.75, H / 2, b * 1.75], H + 0.2, 0.17, [b * -0.09, 0, a * 0.09], "#5e4a36", "#8a6e52"));
  for (const y of [1.6, 3.4, 5]) for (const s of [-1, 1]) p.push(viga(3.5, 0.15, 0.13, [0, y, s * (1.95 - y * 0.08)], [0, 0, s * 0.42]), viga(0.13, 0.15, 3.5, [s * (1.95 - y * 0.08), y, 0], [s * 0.42, 0, 0]));
  for (let i = 0; i < 9; i++) p.push(viga(0.44, 0.11, 3.9, [-1.76 + i * 0.44, H, 0], [0, 0, 0], C.plank, C.plankT, i));
  for (const s of [-1, 1]) p.push(viga(3.9, 0.1, 0.1, [0, H + 0.85, s * 1.85]), viga(0.1, 0.1, 3.9, [s * 1.85, H + 0.85, 0]));
  for (const a of [-1, 1]) for (const b of [-1, 1]) p.push(pau([a * 1.8, H + 0.95, b * 1.8], 2, 0.09));
  p.push(...roof({ w: 3.8, d: 4, rise: 1.4, y: H + 1.9, kind: "lasca", seed: 91, over: 0.4, gable: 0.3 }));
  p.push(tube([[-0.7, H + 0.7, -1], [-0.35, H + 0.62, 0.2], [0.1, H + 0.8, 1.3], [0.5, H + 1.15, 2.5]], [0.07, 0.13, 0.24, 0.52], "#8a6e34", "#e0c070", 14, 0, DETAIL.metal), chato(cyl(0.44, 0.44, 0.03, 16), "#1a120a", [0.52, H + 1.17, 2.54], [1.25, 0, -0.15]), pau([-0.2, H + 0.35, 0.4], 0.7, 0.06));
  // marca de garra subindo pelos esteios: ele ainda sobe
  for (let i = 0; i < 8; i++) for (let k = 0; k < 3; k++) p.push(chato(box(0.05, 0.42, 0.03), "#d0a870", [(i % 2 ? 1.86 : -1.86) + (k - 1) * 0.09 - (i % 2 ? 1 : -1) * i * 0.03, 0.7 + i * 0.66, 1.98 - i * 0.07], [0, 0, 0.25], "#f0d09a"));
  add(S, p, x, z), sombra(S, x, z, 4, 0.7);
  for (const a of [-2, 2]) for (const b of [-2, 2]) S.block(x + a, z + b + DZ, 0.45);
  // a cama do vigia no pé da torre; em volta, trinta e nove machados fincados, um por um que ele trouxe
  const q: Geo[] = [viga(0.9, 0.3, 2, [x - 5.4, 0.2, z + 1], [0, 0.2, 0]), pano(0.95, 0.14, 1.7, "#5a4a5a", [x - 5.4, 0.4, z + 1.1], [0, 0.2, 0], "#8a768a"), pano(0.6, 0.16, 0.34, "#b0a890", [x - 5.55, 0.44, z + 0.2], [0, 0.2, 0], "#dcd4bc")];
  for (let i = 0; i < 20; i++) { const a = 0.35 + (i / 19) * 2.45, d = 9.6 + (i % 2) * 1.1, X = x + Math.cos(a) * d, Z = z + 3 + Math.sin(a) * d * 0.62; if (!noCaminho(X, Z + DZ, 0.7)) q.push(...machado(X, Z, 0.16, a * 3, 0.2)); }
  for (let i = 0; i < 14; i++) q.push(...osso(x + (r() - 0.5) * 14, z + 3 + r() * 6, r() * 6, 0.9));
  add(S, q.slice(0, 3)), mole(S, q.slice(3));
  lampiao(S, x + 4.4, z + 2.4, false, 0.2);
}
// ------------------------------------------------------------------ Estrada Afundada: o brejo comeu a saída do sul
function atoleiro(S: Site) {
  const [x, z] = M.atoleiro, p: Geo[] = [], r = rng(1041);
  for (let i = 0; i < 13; i++) p.push(...tora(3.6 + r() * 0.8, 0.15, [breuX(z - 7 + i * 0.62) + (r() - 0.5) * 0.6, 0.04 - i * 0.012, z - 7 + i * 0.62], (r() - 0.5) * 0.16, i));
  mole(S, p);
  // a carroça da nonagésima oitava entrega, até o eixo no barro
  add(S, [...mv(carroca(false), 0, 0, 0, -0.62, 0.1, 0.2), ...caixao([0.1, 0.5, -0.4], 0.08, 3), ...caixao([1.9, 0.02, 1.2], 0.9, 4)], x + 5.4, z + 3.4, 0.35), sombra(S, x + 5.4, z + 3.4, 2.8);
  // passagem de tábua, nova: quem mora lá embaixo pôs pra poder sair
  mole(S, Array.from({ length: 32 }, (_, i) => viga(2.7 + (i % 3) * 0.12, 0.08, 0.36, [breuX(z - 3 + i * 0.44) + (r() - 0.5) * 0.12, 0.1, z - 3 + i * 0.44], [0, (r() - 0.5) * 0.08, 0], i % 4 ? "#8a7252" : "#a08660", i % 4 ? "#b49a74" : "#c8ae86", i)));
  mole(S, [[-3, 0.6, 1.8], [2.8, -1.4, 1.6], [0.4, 6, 2.8], [-2.6, 4.4, 1.9], [5, 2.6, 1.6]].flatMap(([a, b, k], i) => mancha(x + a, z + b, k, i + 11, "#33291e", "#55452f")));
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) p.push(tube([[x + s * (4.5 + r() * 2.5), 0, z - 3 + i], [x + s * (4.4 + r() * 2.6), 1.1 + r() * 0.5, z - 3 + i]], [0.03, 0.012], "#5e5a34", "#94905a", 4));
  placa(S, breuX(z - 8) + 3.6, z - 8, [-Math.PI / 2, Math.PI / 2]);
}
export function* buildMarcosBreu(S: Site): Generator<void> {
  const na = (id: string, ...f: ((S: Site) => void)[]) => { [IX, IZ] = ILHAS.breu.desl(id); naIlha(S, "breu", DZ, noCaminho0, id, ...f); IX = IZ = 0; };
  usaMapa(DZ, noCaminho0);
  na("pouso", pouso); yield; na("resineiro", resineiro); yield; na("cumbucas", cumbucas); yield; na("fornos", fornos); yield; na("serraria", serraria); yield; na("toca", toca); yield; na("pinguela", pinguela); yield; na("derrubada", derrubada); yield; na("roda", roda);
  na("oco", oco); yield; na("rancho", rancho); yield; na("veu", veu); yield; na("mae", mae); yield; na("casulos", casulos); yield; na("torre", torre); yield; na("sul", atoleiro);
  yield;
  yield* breuNovos(S);
}

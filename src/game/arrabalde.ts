import * as THREE from "three";
import { ARRABALDE as A } from "../sim/data/arrabalde";
import { DETAIL } from "./detail";
import { bandeira, barraca, caixas, cerca, fogo, mv, pau, sombra, viga } from "./estrada-marcos";
import { CELL, boulder, placed, rosette, standing } from "./flora";
import { C, pc, roof, wall } from "./kit";
import { DRAW, instanced } from "./mapa";
import { barrelGeo, crateGeo, hayGeo, lampPostGeo, merge, rng, scarecrowGeo, shrineGeo, woodpileGeo } from "./props";
import { SURF } from "./surface";
import { type Site, add, ball, box, carroca, cyl, lathe, lowWall, pot, sack, smooth } from "./village";

// O arrabalde de Tresvias, lugar por lugar. O porquê de cada um está em sim/data/arrabalde.ts; a planta também.
// Desenho só: cerca, muro e o que fica na altura do corpo vira parede sozinho (solid.ts), e o resto se pisa.
type Geo = THREE.BufferGeometry;
type V3 = [number, number, number];
const { sin, cos, PI } = Math;
// bolinha de planta repetida centenas de vezes: 36 triângulos em vez de 90
const bo = (r: number) => new THREE.SphereGeometry(r, 6, 4);
const TE = "#6b4a30", TET = "#8a6242", PA = "#c89a4a", PAT = "#eccb78", BR = "#7d5644", BRT = "#a67c64";
const lugar = (x: number, z: number, s = 1, ry = 0, sy = s) => new THREE.Matrix4().compose(new THREE.Vector3(x, -0.05, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, sy, s));
const planta = (S: Site, g: Geo, l: THREE.Matrix4[], folha = false, sombraDela = false) => void S.g.add(instanced(g, folha ? S.leaf : S.mat, l, sombraDela, DRAW.mid));
const feno = (x: number, z: number, k: number, s: number) => placed(hayGeo(s), [x, 0, z], k, s);
// telheiro: quatro paus e um telhado de palha ou lasca
function telheiro(S: Site, p: Geo[], x: number, z: number, w: number, d: number, h: number, kind: "palha" | "lasca", seed: number) {
  for (const a of [-1, 1]) for (const b of [-1, 1]) p.push(pau([x + (a * w) / 2, h / 2, z + (b * d) / 2], h + 0.1, 0.12)), S.block(x + (a * w) / 2, z + (b * d) / 2, 0.3);
  p.push(...mv(roof({ w: w + 0.6, d: d + 0.6, rise: 1.1, y: h, kind, seed, over: 0.4, gable: 0.35 }), x, z)), sombra(S, x, z, Math.max(w, d) * 0.7);
}
const balde = (x: number, z: number, c = "#8a6440", k = 1): Geo[] => [smooth(lathe([[0.001, 0], [0.2, 0], [0.27, 0.4], [0.23, 0.4], [0.001, 0.32]], 12), c, [x, 0, z], k, "#c49a62", DETAIL.wood)];
const cesto = (x: number, z: number, cs: string[], k = 1): Geo[] => [smooth(lathe([[0.001, 0], [0.34, 0], [0.45, 0.42], [0.39, 0.42], [0.001, 0.3]], 12), "#9a7444", [x, 0, z], k, "#c49a62", DETAIL.cloth), ...Array.from({ length: 7 }, (_, i) => smooth(ball(0.12), cs[i % cs.length], [x + cos(i * 0.9) * 0.2 * k, (0.42 + (i % 2) * 0.07) * k, z + sin(i * 0.9) * 0.2 * k], k, "#f0c8a0"))];
const escada = (x: number, z: number, h: number, ry = 0): Geo[] => mv([...[-0.24, 0.24].map((s) => pau([s, h / 2 - 0.1, 0], h, 0.045, [-0.33, 0, 0])), ...Array.from({ length: Math.floor(h / 0.42) }, (_, i) => pau([0, 0.25 + i * 0.4, h * 0.155 - i * 0.137], 0.5, 0.028, [0, 0, PI / 2]))], x, z, ry);
// lençol na corda: a barriga do vento fica no pano
function varal(S: Site, p: Geo[], x: number, z: number, L: number, ry: number, cores: string[], seed: number) {
  const r = rng(seed), q: Geo[] = [pau([-L / 2, 1.05, 0], 2.2, 0.07), pau([L / 2, 1.05, 0], 2.2, 0.07), viga(L, 0.025, 0.025, [0, 2.02, 0], [0, 0, 0], "#c8b48c", "#e8d8b4")];
  let a = -L / 2 + 0.35;
  for (let i = 0; a < L / 2 - 0.5; i++) { const w = 0.7 + r() * 0.8, h = 1.0 + r() * 0.55, cor = cores[i % cores.length]; if (a + w > L / 2 - 0.2) break; q.push(pc(box(w, h, 0.035), cor, [a + w / 2, 2.0 - h * 0.46, 0.2], { surf: SURF.pano, r: [-0.42 - r() * 0.2, 0, (r() - 0.5) * 0.05], top: cor, vary: 0.02 })); a += w + 0.12; }
  p.push(...mv(q, x, z, ry));
  for (const s of [-1, 1]) S.block(x + (s * cos(ry) * L) / 2, z - (s * sin(ry) * L) / 2, 0.25);
}
const poco = (S: Site, x: number, z: number): Geo[] => (S.block(x, z, 0.95), sombra(S, x, z, 2), [...Array.from({ length: 12 }, (_, i) => pc(box(0.52, 0.72, 0.3, 0.06), i % 2 ? "#857b6f" : "#968c80", [x + cos(i * 0.5236) * 0.82, 0.36, z + sin(i * 0.5236) * 0.82], { surf: SURF.pedra, r: [0, -i * 0.5236 + PI / 2, 0], top: "#b8ada0", seed: i })), smooth(cyl(0.68, 0.68, 0.04, 14), "#1e3a48", [x, 0.42, z], 1, "#3a6a7c"), pau([x - 0.95, 1.1, z], 2.3, 0.09), pau([x + 0.95, 1.1, z], 2.3, 0.09), pau([x, 1.75, z], 2.0, 0.08, [0, 0, PI / 2]), ...mv(roof({ w: 2.3, d: 1.5, rise: 0.6, y: 2.15, kind: "lasca", seed: 9, over: 0.2, gable: 0.2 }), x, z), ...balde(x + 1.3, z + 0.7)]);
const cocho = (S: Site, x: number, z: number, L: number, ry: number, agua = true): Geo[] => { for (let i = -L / 2 + 0.4; i <= L / 2 - 0.4; i += 0.8) S.block(x + cos(ry) * i, z - sin(ry) * i, 0.4); return mv([viga(L, 0.12, 0.7, [0, 0.3, 0]), ...[-0.33, 0.33].map((d) => viga(L, 0.42, 0.09, [0, 0.46, d])), ...[-L / 2, L / 2].map((d) => viga(0.09, 0.42, 0.7, [d, 0.46, 0])), ...[-L / 3, L / 3].map((d) => viga(0.14, 0.3, 0.6, [d, 0.14, 0])), pc(box(L - 0.12, 0.03, 0.58), agua ? "#3f8496" : PA, [0, 0.58, 0], { tex: agua ? 0 : undefined, surf: agua ? undefined : SURF.palha, top: agua ? "#8ac6d0" : PAT })], x, z, ry); };

// ================================================================= largo dos carroceiros: quem chega depois do portão fechar dorme aqui
function largo(S: Site) {
  const [x, z] = A.largo.c, p: Geo[] = [];
  for (const [dx, dz, ry, c] of [[-9.6, -5.4, 0.5, 1], [-3.2, -7.4, 0.1, 0], [4.6, -7.0, -0.25, 1], [11.6, -4.2, -0.8, 1]] as const) { add(S, carroca(!!c), x + dx, z + dz, ry); for (const k of [-1, 0, 1]) S.block(x + dx + sin(ry) * k * 1.2, z + dz + cos(ry) * k * 1.2, 0.85); sombra(S, x + dx, z + dz, 2.8); }
  fogo(S, x, z - 1, 1, true);
  for (const [dx, dz, ry] of [[-2.6, 0.4, 0.4], [2.5, 0.6, -0.5], [0.3, 1.9, 0]] as const) p.push(...mv([pau([0, 0.24, 0], 1.9, 0.24, [0, 0, PI / 2], "#5c4632", "#8a6a4a")], x + dx, z - 0.4 + dz, ry)), S.block(x + dx, z - 0.4 + dz, 0.5);
  barraca(S, x - 12.4, z + 2.4, 0.9, "#a8623a", "#d8945c");
  // a carroça do Brás no cavalete: a roda no chão, o eixo novo por cima do cepo
  add(S, mv(carroca(false), 0, 0, 0, 0.26, 0, 0.09), x + 9.2, z + 3.4, 1.35), S.block(x + 8.4, z + 3.4, 0.9), S.block(x + 10, z + 3.6, 0.9), sombra(S, x + 9.2, z + 3.4, 2.8);
  const roda = (a: number, b: number, h: number, r: V3): Geo[] => [smooth(new THREE.TorusGeometry(0.55, 0.07, 7, 20), "#6a4a2e", [a, h, b], 1, "#a88456", DETAIL.wood, r), smooth(ball(0.12), "#4e3422", [a, h, b], 1, "#8a6440")];
  p.push(...roda(x + 11.6, z + 5.2, 0.52, [0.35, 0.5, 0]), ...roda(x + 6.4, z + 5.6, 0.1, [PI / 2, 0, 0]), placed(crateGeo(301), [x + 7, 0, z + 1.6], 1, 0.4), pau([x + 9.2, 0.35, z + 5.8], 2.3, 0.07, [0, 0.2, PI / 2]));
  // varão de amarrar, cocho e a lenha que cada um deixa pro próximo
  p.push(...mv([pau([-2.2, 0.55, 0], 1.2, 0.09), pau([0, 0.55, 0], 1.2, 0.09), pau([2.2, 0.55, 0], 1.2, 0.09), pau([0, 1.0, 0], 4.8, 0.07, [0, 0, PI / 2])], x - 6.4, z + 5.2), ...cocho(S, x - 6.4, z + 7.2, 3.2, 0), placed(woodpileGeo(302), [x + 3.6, 0, z + 5.4], 1, 0.2), ...mv(caixas(303), x - 13, z - 1.6, 0.5), sack("#c8b48a", [x - 0.6, 0, z - 4.4]), sack("#b8a47a", [x + 0.2, 0, z - 4.8], 0.9), placed(barrelGeo(304), [x + 1.4, 0, z - 4.6]));
  S.block(x + 3.6, z + 5.4, 0.8), S.block(x - 13, z - 1.6, 0.9); for (const d of [-2.2, 0, 2.2]) S.block(x - 6.4 + d, z + 5.2, 0.25);
  // placa: preço de pernoite, riscado e escrito de novo
  p.push(pau([x - 10.6, 0.9, z + 8], 1.9, 0.08), viga(1.5, 0.8, 0.08, [x - 10.6, 1.6, z + 8.06], [0, 0, 0.03], "#94704a", "#c49a68")), S.block(x - 10.6, z + 8, 0.25);
  add(S, p);
}
// ================================================================= horta: o que a Zilda serve no Caneco
function horta(S: Site) {
  const [x0, z0, x1, z1] = A.horta.caixa, p: Geo[] = [], r = rng(411), couve: THREE.Matrix4[] = [], folha: THREE.Matrix4[] = [], alho: THREE.Matrix4[] = [], mor: THREE.Matrix4[] = [];
  cerca(p, S, [[-48, z0], [x0, z0], [x0, z1], [x1, z1], [x1, z0], [-44, z0]], 5, 0.02);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    const cx = x0 + 4.4 + i * 6.6, cz = z0 + 3.6 + j * 5, w = 5.2, d = 2.2;
    if (i === 3 && j === 1) continue; // o canto do poço
    p.push(pc(box(w, 0.2, d, 0.06), TE, [cx, 0.08, cz], { tex: DETAIL.none, top: "#57391f", seed: i }), ...[-1, 1].map((s) => viga(w + 0.2, 0.26, 0.1, [cx, 0.13, cz + (s * d) / 2], [0, 0, 0], "#7a5c3e", "#a4845e", i)), ...[-1, 1].map((s) => viga(0.1, 0.26, d, [cx + (s * w) / 2, 0.13, cz], [0, 0, 0], "#7a5c3e", "#a4845e", i)));
    const q = (i + j * 2) % 4;
    for (let a = 0; a < 8; a++) for (let b = 0; b < 3; b++) { const X = cx - w / 2 + 0.4 + a * 0.63, Z = cz - 0.72 + b * 0.72, m = lugar(X + (r() - 0.5) * 0.1, Z + (r() - 0.5) * 0.1, 0.85 + r() * 0.3, r() * 6.28); m.elements[13] = 0.12; (q === 0 ? couve : q === 1 ? alho : q === 2 ? mor : folha).push(m); }
    // feijão de estaca: três varas amarradas em cima
    if (q === 3) for (let a = 0; a < 3; a++) for (let k = 0; k < 3; k++) p.push(pau([cx - 1.7 + a * 1.7 + cos(k * 2.09) * 0.25, 0.95, cz + sin(k * 2.09) * 0.25], 1.8, 0.03, [sin(k * 2.09) * -0.2, 0, cos(k * 2.09) * 0.2]));
  }
  p.push(...poco(S, x1 - 4, z1 - 3.4), ...cesto(-45, z0 + 1.6, ["#8ab84a", "#a8c860"], 0.9), ...cesto(-47.4, z0 + 1.4, ["#d8783a", "#c84a3a"], 0.8), placed(scarecrowGeo(), [x0 + 14.3, 0, z0 + 6.1], 0.95, 0.4));
  S.block(x0 + 14.3, z0 + 6.1, 0.3);
  add(S, p);
  const cab = merge([smooth(bo(0.2), "#8ab858", [0, 0.2, 0], [1, 0.85, 1], "#c8e08a"), ...[0, 1, 2, 3, 4, 5].map((k) => smooth(bo(0.17), "#5a8a48", [cos(k * 1.047) * 0.2, 0.13, sin(k * 1.047) * 0.2], [1, 0.42, 1], "#9ac070"))]);
  const mrg = merge([...[0, 1, 2].map((k) => smooth(bo(0.075), "#c8382c", [cos(k * 2.09) * 0.17, 0.09, sin(k * 2.09) * 0.17], [1, 1.2, 1], "#f08a6a")), smooth(bo(0.14), "#4a7a38", [0, 0.14, 0], [1.2, 0.7, 1.2], "#8ab85a")]);
  planta(S, cab, couve), planta(S, mrg, mor), planta(S, rosette(31, CELL.grass, "lime", 7, 0.5, 0.2, 0.5), alho, true), planta(S, rosette(32, CELL.broad, "green", 7, 0.62, 0.4, 0.7), folha, true);
}
// ================================================================= lavadouro: a bica sai da muralha velha, e a segunda-feira inteira passa por aqui
function lavadouro(S: Site) {
  const [x, z] = A.lavadouro.c, p: Geo[] = [];
  const tanque = (cx: number, cz: number, w: number, d: number) => {
    for (const s of [-1, 1]) p.push(pc(box(w + 0.5, 0.62, 0.36, 0.06), "#8c857c", [cx, 0.3, cz + (s * d) / 2], { surf: SURF.pedra, top: C.cutT }), pc(box(0.36, 0.62, d, 0.06), "#8c857c", [cx + (s * w) / 2, 0.3, cz], { surf: SURF.pedra, top: C.cutT }));
    p.push(pc(box(w, 0.03, d), "#3f8496", [cx, 0.5, cz], { tex: 0, top: "#9ad4dc" }), ...[0, 1, 2].map((i) => smooth(ball(0.16), "#e8f4f4", [cx - w * 0.3 + i * w * 0.28, 0.52, cz + 0.3 - (i % 2) * 0.5], [1.6, 0.25, 1.1], "#ffffff")));
    for (let a = -w / 2; a <= w / 2; a += 0.8) for (const s of [-1, 1]) S.block(cx + a, cz + (s * d) / 2, 0.42); S.block(cx, cz, d / 2); sombra(S, cx, cz, w * 0.75);
    // tábua de bater encostada na beira
    p.push(viga(0.6, 0.07, 1.0, [cx - w * 0.22, 0.66, cz + d / 2 + 0.15], [0.42, 0, 0]), viga(0.6, 0.07, 1.0, [cx + w * 0.24, 0.66, cz + d / 2 + 0.15], [0.42, 0, 0]));
  };
  tanque(x - 1.4, z - 1.6, 5.4, 2.0), tanque(x + 4.4, z - 1.6, 2.6, 2.0);
  // a bica: carranca de pedra gasta e o fio d'água
  p.push(wall(2.2, 1.9, 0.6, SURF.cantaria, "#8c857c", C.cutT, [x - 1.4, 0.95, z - 3.4], 0.06), smooth(ball(0.36), "#a1988c", [x - 1.4, 1.35, z - 3.02], [1, 1.05, 0.6], "#c9bfb0", DETAIL.none), smooth(cyl(0.05, 0.09, 0.9, 8), "#9ad4dc", [x - 1.4, 0.95, z - 2.7], 1, "#e8fbff"));
  for (const a of [-0.8, 0, 0.8]) S.block(x - 1.4 + a, z - 3.4, 0.45);
  varal(S, p, x - 5.4, z + 3.2, 7, 0.25, ["#f4ece0", "#e8dcc4", "#8ab0c8", "#f4ece0"], 21), varal(S, p, x + 3.6, z + 5.2, 7.4, -0.12, ["#c86a5a", "#f4ece0", "#d8b860", "#f4ece0", "#6a8a6a"], 22), varal(S, p, x - 4.4, z + 6.8, 6.4, 0.1, ["#f4ece0", "#f4ece0", "#b8a0c8"], 23);
  p.push(...cesto(x + 1.4, z + 0.9, ["#f4ece0", "#e0d4c0", "#8ab0c8"], 1.05), ...cesto(x - 4.6, z + 0.6, ["#c86a5a", "#f4ece0"], 1), ...balde(x + 2.5, z + 0.6), placed(barrelGeo(41), [x + 6.9, 0, z - 3], 1.05)), S.block(x + 6.9, z - 3, 0.5);
  add(S, p);
}
// ================================================================= pomar: a maçã da banca da Dalva
function pomar(S: Site) {
  const [x0, z0, x1, z1] = A.pomar.caixa, p: Geo[] = [], r = rng(733), maca: THREE.Matrix4[] = [];
  lowWall(p, S, [[-45, z1], [x0, z1], [x0, z0], [x1, z0], [x1, z1], [-39, z1]], 61);
  for (const x of [-56, -49.5, -35.5, -29]) for (const z of [401, 406, 411, 416]) {
    for (let i = 0; i < 5; i++) { const a = r() * 6.28, d = 0.5 + r() * 1.3; maca.push(lugar(x + cos(a) * d, z + sin(a) * d, 1, r() * 6)); }
    for (let i = 0; i < 9; i++) { const a = r() * 6.28, m = lugar(x + cos(a) * (0.75 + r() * 0.5), z + sin(a) * (0.75 + r() * 0.5), 1.15, r() * 6); m.elements[13] = 1.75 + r() * 1.0; maca.push(m); }
  }
  planta(S, smooth(bo(0.1), "#c0382a", [0, 0.09, 0], 1, "#f09a6a"), maca);
  p.push(...escada(-47.8, 407.4, 2.6, 0.5), ...cesto(-46.6, 408.4, ["#c0382a", "#d86a3a"]), ...cesto(-37.4, 412.6, ["#c0382a", "#e0a040"], 1.05), ...cesto(-38, 404, ["#c0382a"], 0.95), ...mv(caixas(62), -32.4, 403.4, 0.4)), S.block(-32.4, 403.4, 0.9), S.block(-47.8, 407.4, 0.35);
  add(S, p), add(S, carroca(false), -42.2, 402.4, 1.5), S.block(-43.4, 402.4, 0.9), S.block(-41.2, 402.4, 0.9), sombra(S, -42.2, 402.4, 2.6);
  add(S, Array.from({ length: 16 }, (_, i) => smooth(ball(0.16), i % 3 ? "#c0382a" : "#e0a040", [-43.2 + (i % 6) * 0.42, 1.1 + (i > 9 ? 0.16 : 0), 402.0 + (i % 3) * 0.4], 1, "#f4a878")));
}
// ================================================================= pasto do leite: cinco vacas, uma teimosa
function pasto(S: Site) {
  const [x0, z0, x1, z1] = A.pasto.caixa, p: Geo[] = [], zc = z0 + 9;
  cerca(p, S, [[-107, zc], [x0, zc], [x0, z1], [x1, z1], [x1, zc], [-101, zc]], 7, 0.03);
  telheiro(S, p, -112, z0 + 4, 8, 4, 2.6, "palha", 71);
  p.push(viga(8, 1.2, 0.1, [-112, 0.7, z0 + 2.1], [0, 0, 0], "#7a5c3e", "#a4845e"), feno(-114.6, z0 + 3.6, 1.25, 8), feno(-113, z0 + 4.6, 1.0, 9), viga(1.0, 0.1, 0.4, [-110.4, 0.42, z0 + 4.6]), pau([-110.4, 0.2, z0 + 4.6], 0.4, 0.07));
  for (let a = -4; a <= 4; a += 0.9) S.block(-112 + a, z0 + 2.1, 0.45); S.block(-114.4, z0 + 4, 1);
  // latão de leite: estanho, com a tampa de pano
  for (const [a, b, k] of [[-108.6, z0 + 5.6, 1], [-107.9, z0 + 5.0, 1], [-109.3, z0 + 6.2, 0.85]] as const) p.push(smooth(lathe([[0.001, 0], [0.24, 0], [0.26, 0.5], [0.15, 0.68], [0.18, 0.8], [0.001, 0.8]], 14), "#9aa4ae", [a, 0, b], k, "#dce4ec", DETAIL.metal), smooth(ball(0.17), "#f4ece0", [a, 0.8 * k, b], [1, 0.35, 1], "#ffffff"));
  p.push(...cocho(S, -96, zc + 2.4, 3.4, 0), ...cocho(S, x0 + 2.2, 442, 3, PI / 2, false), feno(-93, 452, 1.7, 10), feno(-95.4, 453.6, 1.4, 11), pau([-104, 0.7, 446], 1.5, 0.12), smooth(ball(0.26), "#e8e0d4", [-104, 1.2, 446], [1, 0.8, 1], "#ffffff"));
  S.block(-93, 452, 1.1), S.block(-95.4, 453.6, 0.9), S.block(-104, 446, 0.3), sombra(S, -94, 452.6, 3);
  add(S, p);
}
// ================================================================= campo santo: a muralha não guarda morto
function campoSanto(S: Site) {
  const [x0, z0, x1, z1] = A.campoSanto.caixa, [cx] = A.campoSanto.c, p: Geo[] = [], r = rng(909), flor: THREE.Matrix4[] = [];
  lowWall(p, S, [[cx - 2.4, z0], [x0, z0], [x0, z1], [x1, z1], [x1, z0], [cx + 2.4, z0]], 91);
  for (const s of [-1, 1]) p.push(wall(0.8, 2.3, 0.8, SURF.cantaria, "#8c857c", C.cutT, [cx + s * 2.4, 1.15, z0], 0.06), pc(box(1.0, 0.24, 1.0, 0.06), C.cut, [cx + s * 2.4, 2.4, z0], { surf: SURF.pedra, top: C.cutT }));
  for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) {
    const x = x0 + 4 + i * 3.5, z = z0 + 7 + j * 5; if (Math.abs(x - cx) < 1.6) continue;
    const t = (i * 2 + j) % 5, rz = (r() - 0.5) * 0.1, m = (r() - 0.5) * 0.06;
    if (t < 3) p.push(pc(box(0.86, 0.9 + (t % 2) * 0.2, 0.2, 0.07), t ? "#8a8c94" : "#9a948a", [x, 0.42, z], { surf: SURF.pedra, r: [m, 0, rz], top: "#b8b4ae", seed: i + j * 9 }), smooth(cyl(0.43, 0.43, 0.2, 14), t ? "#8a8c94" : "#9a948a", [x, 0.88 + (t % 2) * 0.1, z], 1, "#b8b4ae", DETAIL.none, [PI / 2, 0, 0]));
    else p.push(viga(0.14, 1.25, 0.12, [x, 0.6, z], [m, 0, rz], "#6a4a2e", "#a88456"), viga(0.72, 0.14, 0.12, [x, 0.86, z], [m, 0, rz], "#6a4a2e", "#a88456"));
    p.push(pc(box(0.95, 0.14, 1.7, 0.06), "#6a5638", [x, 0.04, z + 1.15], { tex: DETAIL.none, top: "#7f9a4a", seed: i }));
    S.block(x, z, 0.42); if (r() < 0.7) for (let k = 0; k < 3; k++) flor.push(lugar(x - 0.3 + k * 0.3, z + 0.5 + r() * 0.3, 0.7 + r() * 0.3, r() * 6));
  }
  // a cova que o Horácio deixa sempre pronta, com a pá de pé na terra
  p.push(pc(box(1.1, 0.03, 2.0), "#1a120c", [cx + 13, 0.03, z1 - 3.4], { tex: 0 }), ...[0, 1, 2].map((i) => smooth(ball(0.5), TE, [cx + 14.4, 0.12, z1 - 4.2 + i * 0.7], [1, 0.6, 0.9], TET)), pau([cx + 14.5, 0.8, z1 - 3.4], 1.4, 0.04, [0.12, 0, 0.1]));
  p.push(placed(shrineGeo(), [cx, 0, z1 - 3], 1.25, 0), viga(2.2, 0.12, 0.5, [cx - 4, 0.5, z1 - 2.4]), viga(0.14, 0.5, 0.44, [cx - 4.8, 0.25, z1 - 2.4]), viga(0.14, 0.5, 0.44, [cx - 3.2, 0.25, z1 - 2.4])), S.block(cx, z1 - 3, 0.8), S.block(cx - 4, z1 - 2.4, 0.7);
  add(S, p), planta(S, standing(CELL.daisy, 0.5, 0.5, 2, "#ffffff", "#ffffff", 3), flor, true);
}
// ================================================================= redil: a parede é alta porque a Campina dos Lobos é logo ali
function redil(S: Site) {
  const [cx, cz] = A.redil.c, p: Geo[] = [], N = 30, R = [10.4, 8.4];
  for (let i = 0; i < N; i++) {
    const a = PI / 2 + ((i + 0.5) / N) * 2 * PI, x = cx + cos(a) * R[0], z = cz + sin(a) * R[1]; if (Math.abs(x - cx) < 1.5 && z > cz) continue;
    p.push(pc(box(2.0, 1.0, 0.7, 0.08), i % 2 ? "#857b6f" : "#7c7368", [x, 0.5, z], { surf: SURF.alvenaria, r: [0, -a + PI / 2, 0], top: "#a3988a", seed: i }), pau([x, 1.35, z], 0.9, 0.05, [cos(a) * 0.35, 0, -sin(a) * 0.35 + 0.2 * (i % 2)])), S.block(x, z, 0.8), S.block(cx + cos(a + 0.1) * R[0], cz + sin(a + 0.1) * R[1], 0.7), S.shade(x, z, 1.4, 0.5);
  }
  telheiro(S, p, cx - 4, cz - 4.4, 6, 3, 2.1, "palha", 77);
  p.push(...cocho(S, cx + 3.4, cz - 4.6, 3, 0.2), feno(cx - 5, cz - 4.4, 1.2, 12), feno(cx - 3.2, cz - 4.8, 1.0, 13)), S.block(cx - 4.4, cz - 4.5, 1);
  // do lado de fora: o banco do pastor, a fogueira da noite e o sino de chamar a Guarda
  p.push(pau([cx + 4.6, 1.3, cz + 10.4], 2.7, 0.1), pau([cx + 5.1, 2.5, cz + 10.4], 1.2, 0.07, [0, 0, PI / 2]), smooth(lathe([[0.001, 0.42], [0.1, 0.42], [0.16, 0.2], [0.27, 0], [0.22, 0], [0.001, 0.3]], 14), "#c8963a", [cx + 5.5, 1.98, cz + 10.4], 1, "#f4d88a", DETAIL.metal), pau([cx - 4.2, 0.24, cz + 11], 1.9, 0.22, [0, 0, PI / 2], "#5c4632", "#8a6a4a")), S.block(cx + 4.6, cz + 10.4, 0.3), S.block(cx - 4.2, cz + 11, 0.6);
  add(S, p), fogo(S, cx - 1.4, cz + 11.4, 0.75);
}
// ================================================================= olaria: toda telha de Tresvias saiu deste buraco
function olaria(S: Site) {
  const [cx, cz] = A.olaria.c, p: Geo[] = [], r = rng(1207);
  // forno de barro em cúpula, com a boca acesa
  p.push(smooth(lathe([[2.3, 0], [2.3, 0.9], [2.1, 1.7], [1.55, 2.5], [0.75, 3.0], [0.5, 3.05], [0.5, 3.9], [0.62, 4.0], [0.36, 4.0], [0.36, 3.0]], 22), BR, [cx - 7, 0, cz - 4.6], 1, BRT, DETAIL.none), pc(box(1.3, 1.5, 0.6, 0.12), "#6a3a28", [cx - 7, 0.7, cz - 2.4], { surf: SURF.pedra, top: BRT }), pc(box(0.8, 0.95, 0.2), "#ff8a2a", [cx - 7, 0.6, cz - 2.12], { tex: 0, top: "#ffd070" }));
  for (let i = 0; i < 26; i++) { const a = i * 0.62, y = 0.3 + (i % 5) * 0.42, R = y < 1 ? 2.32 : 2.32 - (y - 1) * 0.42; p.push(pc(box(0.62, 0.24, 0.1, 0.04), i % 3 ? "#8a4a30" : "#b06a48", [cx - 7 + cos(a) * R, y, cz - 4.6 + sin(a) * R], { surf: SURF.pedra, r: [0, -a + PI / 2, 0], seed: i })); }
  S.block(cx - 7, cz - 4.6, 2.3), S.block(cx - 7, cz - 2.5, 0.7), sombra(S, cx - 7, cz - 4.6, 4.4), S.smokes.push([cx - 7, 4.1, cz - 4.6]), S.flame([cx - 7, 0.5, cz - 1.95], 0.8, 8);
  // o barreiro: três degraus e o fundo molhado
  for (const [k, c, ct] of [[1, "#7d6048", "#93745a"], [0.74, "#684c38", "#7e604a"], [0.48, "#54392a", "#6c5040"]] as const) p.push(smooth(cyl(4.2 * k, 4.2 * k, 0.03, 18), c, [cx + 8.4, 0.05 + (1 - k) * 0.06, cz - 5], [1.15, 1, 0.8], ct, DETAIL.none)); p.push(smooth(cyl(1.2, 1.2, 0.03, 14), "#6a8a88", [cx + 8.8, 0.12, cz - 4.8], [1.2, 1, 0.7], "#a8c4bc"));
  for (let i = 0; i < 12; i++) { const a = i * 0.55 + 2.4; p.push(placed(boulder(1210 + (i % 5), 1, "#7d6048", "#a08468", null), [cx + 8.4 + cos(a) * 5, 0.05, cz - 5 + sin(a) * 3.7], 0.5 + r() * 0.35, i)); }
  telheiro(S, p, cx + 0.6, cz - 1, 7, 4, 2.6, "lasca", 121);
  // torno, prateleira de secar e a fila do que já saiu
  p.push(smooth(cyl(0.55, 0.55, 0.1, 16), "#8a6440", [cx - 0.8, 0.72, cz - 0.6], 1, "#c49a62"), pau([cx - 0.8, 0.36, cz - 0.6], 0.7, 0.09), smooth(cyl(0.7, 0.7, 0.09, 16), "#6a4a2e", [cx - 0.8, 0.14, cz - 0.6], 1, "#a88456"), pot("#b8683f", [cx - 0.8, 0.78, cz - 0.6], 0.8), viga(0.7, 0.1, 0.4, [cx - 0.8, 0.45, cz + 0.4])), S.block(cx - 0.8, cz - 0.6, 0.6);
  for (const y of [0.35, 0.95, 1.55]) p.push(viga(3.0, 0.08, 0.6, [cx + 2.2, y, cz - 2.6])); for (const s of [-1.45, 1.45]) p.push(viga(0.1, 1.9, 0.6, [cx + 2.2 + s, 0.95, cz - 2.6]));
  for (let i = 0; i < 15; i++) p.push(pot(["#b8683f", "#c47e4e", "#8f4e34"][i % 3], [cx + 1.0 + (i % 5) * 0.6, 0.4 + Math.floor(i / 5) * 0.6, cz - 2.6], 0.68 + r() * 0.2)); for (const a of [-1, 0, 1]) S.block(cx + 2.2 + a, cz - 2.6, 0.5);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) p.push(pot(["#b8683f", "#a85a38", "#c88858", "#d8a070"][(i * 3 + j) % 4], [cx - 9.6 + i * 1.0 + (j % 2) * 0.3, 0, cz + 4 + j * 0.95], 0.9 + r() * 0.5));
  // telha empilhada e deitada no sol
  for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) p.push(smooth(new THREE.CylinderGeometry(0.17, 0.21, 0.6, 8, 1, false, 0, PI), i % 4 ? "#b05a38" : "#c87048", [cx + 3.4 + i * 0.5, 0.06, cz + 3.6 + j * 0.8], 1, "#d88a60", DETAIL.none, [PI / 2, PI, 0]));
  for (let k = 0; k < 3; k++) p.push(pc(box(1.9 - k * 0.3, 0.36, 0.8, 0.05), k % 2 ? "#a85236" : "#b8623f", [cx + 10, 0.18 + k * 0.36, cz + 2.2], { surf: SURF.telha, top: "#d08460", seed: k })); S.block(cx + 10, cz + 2.2, 0.95);
  p.push(placed(woodpileGeo(122), [cx - 10.6, 0, cz - 1.2], 1.25, 1.4), placed(woodpileGeo(123), [cx - 11, 0, cz + 1], 1.1, 1.6)), S.block(cx - 10.6, cz - 1.2, 0.9), S.block(cx - 11, cz + 1, 0.9);
  add(S, p);
}
// ================================================================= eira: bate, joga pro alto, o vento leva a palha
function eira(S: Site) {
  const [cx, cz] = A.eira.c, p: Geo[] = [], r = rng(1301);
  p.push(smooth(cyl(4.6, 4.75, 0.12, 30), "#9a8f7e", [cx, 0.06, cz], 1, "#bcae98", DETAIL.none));
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; if (sin(a) > 0.86) continue; p.push(pc(box(1.16, 0.34, 0.34, 0.06), i % 2 ? "#857b6f" : "#968c80", [cx + cos(a) * 4.75, 0.17, cz + sin(a) * 4.75], { surf: SURF.pedra, r: [0, -a + PI / 2, 0], top: "#bdb2a4", seed: i })); }
  const feixe = (x: number, z: number, t: number, k = 1): Geo[] => mv([smooth(cyl(0.2, 0.32, 0.8, 9), "#a07c3c", [0, 0.4, 0], k, "#c49c54", DETAIL.cloth), smooth(cyl(0.42, 0.18, 0.5, 9), "#a88040", [0, 0.98 * k, 0], k, "#caa35a", DETAIL.cloth), smooth(cyl(0.23, 0.23, 0.08, 9), "#8a6430", [0, 0.72 * k, 0], k, PA)], x, z, t, 0, t ? 1.4 : 0, 0);
  for (const [x, z] of [[-6, -4.6], [-5.2, -5.4], [-6.3, -3.4], [5.4, -5], [6.1, -4.1], [-6.4, 3.6]]) p.push(...feixe(cx + x, cz + z, 0)), S.block(cx + x, cz + z, 0.4);
  for (let i = 0; i < 7; i++) p.push(...feixe(cx - 1.6 + cos(i * 0.9) * 1.5, cz - 0.6 + sin(i * 0.9) * 1.1, 0.4 + i * 0.9, 0.9));
  p.push(smooth(lathe([[1.5, 0], [1.1, 0.4], [0.5, 0.85], [0.001, 1.0]], 16), "#a87c34", [cx + 2, 0.1, cz + 1], 1, "#cfa654", DETAIL.none), pau([cx + 0.4, 0.2, cz + 2.2], 1.7, 0.03, [0, 0.4, PI / 2]), pau([cx + 1.4, 0.2, cz + 2.7], 0.6, 0.045, [0, -0.5, PI / 2]), viga(0.55, 0.05, 0.6, [cx + 3.3, 0.5, cz + 0.2], [0.8, 0.4, 0]), pau([cx + 3.6, 0.9, cz - 0.4], 1.5, 0.035, [-0.6, 0.4, 0]));
  S.block(cx + 2, cz + 1, 1.0); for (const [x, z] of [[5.6, 2], [6.2, 2.7], [5.4, 3.1]]) p.push(sack(r() < 0.5 ? "#c8b48a" : "#b8a47a", [cx + x, 0, cz + z], 1.05)); S.block(cx + 5.8, cz + 2.6, 0.7);
  add(S, p);
}
// ================================================================= campo da Guarda: o Quirino mandou pra fora porque o barulho não deixava ler
function treino(S: Site) {
  const [x0, z0, x1, z1] = A.treino.caixa, [cx, cz] = A.treino.c, p: Geo[] = [];
  cerca(p, S, [[cx - 2, z0], [x0, z0], [x0, z1], [x1, z1], [x1, z0], [cx + 2, z0]], 15, 0.06);
  // boneco de palha com elmo amassado
  for (const [x, z, a] of [[-5, -5.4, 0.3], [-5.4, -1.4, -0.2], [-5, 2.6, 0.1]] as const) { p.push(...mv([pau([0, 0.8, 0], 1.7, 0.09), pau([0, 1.25, 0], 1.5, 0.07, [0, 0, PI / 2]), smooth(ball(0.36), PA, [0, 1.05, 0], [0.9, 1.25, 0.8], PAT, DETAIL.cloth), smooth(ball(0.2), "#c9b38a", [0, 1.72, 0], 1, "#e8d8b0", DETAIL.cloth), smooth(ball(0.22), "#7a8492", [0, 1.8, 0], [1, 0.7, 1], "#c8d4e2", DETAIL.metal), smooth(cyl(0.3, 0.3, 0.05, 14), "#b83a2e", [0, 1.1, 0.26], 1, "#e8806a", DETAIL.none, [PI / 2, 0, 0]), smooth(cyl(0.16, 0.16, 0.06, 12), "#f4ece0", [0, 1.1, 0.27], 1, "#ffffff", DETAIL.none, [PI / 2, 0, 0])], cx + x, cz + z, a)); S.block(cx + x, cz + z, 0.45), sombra(S, cx + x, cz + z, 1.2); }
  // três alvos de arco, no fundo, com o feno atrás e a flecha que passou
  for (const [i, x] of [-0.6, 3, 6.6].entries()) { p.push(...mv([pau([-0.45, 0.7, 0], 1.6, 0.06, [0.12, 0, 0]), pau([0.45, 0.7, 0], 1.6, 0.06, [0.12, 0, 0]), smooth(cyl(0.78, 0.78, 0.24, 20), PA, [0, 1.0, 0.1], 1, PAT, DETAIL.cloth, [PI / 2 - 0.12, 0, 0]), ...[[0.72, "#f4ece0"], [0.52, "#2f55a8"], [0.32, "#c8382c"], [0.13, "#ffd070"]].map(([q, c], k) => smooth(cyl(q as number, q as number, 0.03, 20), c as string, [0, 1.0 + k * 0.003, 0.24 + k * 0.012], 1, c as string, DETAIL.none, [PI / 2 - 0.12, 0, 0])), ...[0, 1, 2].slice(0, 1 + i).map((k) => pau([-0.2 + k * 0.22, 1.1 - k * 0.12, 0.6], 0.75, 0.018, [PI / 2 - 0.15, 0, 0], "#c9a878", "#f4e8cc"))], cx + x, z1 - 2.4)); S.block(cx + x, z1 - 2.4, 0.75), sombra(S, cx + x, z1 - 2.4, 1.5); p.push(feno(cx + x, z1 - 1.2, 1.1, 20 + i)); }
  // estafermo: escudo de um lado, saco de areia do outro
  p.push(pau([cx + 5.6, 1.1, cz - 4], 2.3, 0.12), pau([cx + 5.6, 1.9, cz - 4], 2.6, 0.08, [0, 0.4, PI / 2]), pc(box(0.7, 0.85, 0.09, 0.05), "#2f55a8", [cx + 4.5, 1.6, cz - 3.5], { surf: SURF.madeira, r: [0, 0.4, 0], top: "#4a74c8" }), sack("#a8926a", [cx + 6.7, 1.0, cz - 4.45], 0.9)), S.block(cx + 5.6, cz - 4, 0.5);
  // cavalete com as espadas de pau, a tenda e a bandeira
  p.push(...mv([pau([-1.1, 0.6, 0], 1.3, 0.07), pau([1.1, 0.6, 0], 1.3, 0.07), pau([0, 1.0, 0], 2.4, 0.055, [0, 0, PI / 2]), ...[0, 1, 2, 3, 4].flatMap((i) => [viga(0.08, 1.1, 0.035, [-0.8 + i * 0.4, 0.62, 0.14], [0.16, 0, 0], "#a07848", "#caa06a"), viga(0.26, 0.05, 0.06, [-0.8 + i * 0.4, 0.98, 0.1], [0.16, 0, 0], "#7a5634", "#a88456")])], cx + 7.2, cz + 1.6, -PI / 2), ...mv(bandeira(4.4, "#2f55a8", "#4a74c8"), cx + 3.6, z0 + 1.4), placed(barrelGeo(151), [cx + 7.8, 0, cz + 4], 1)), S.block(cx + 7.2, cz + 1.6, 0.7), S.block(cx + 3.6, z0 + 1.4, 0.3);
  add(S, p);
}
// ================================================================= linhal: azul de manhã, camisa no inverno
function linhal(S: Site) {
  const [x0, z0, x1, z1] = A.linhal.caixa, p: Geo[] = [], r = rng(1409), l: THREE.Matrix4[] = [], l2: THREE.Matrix4[] = [];
  for (let z = z0 + 1; z < z1 - 1; z += 0.72) for (let x = x0 + 1; x < x1 - 1; x += 0.72) { if (Math.abs(x - 88) < 1.5 && z > z0 + 8 || Math.abs(z - 383) < 1.0) continue; (r() < 0.5 ? l : l2).push(lugar(x + (r() - 0.5) * 0.4, z + (r() - 0.5) * 0.4, 0.85 + r() * 0.35, r() * 6.28)); }
  planta(S, standing(CELL.lavender, 0.62, 0.62, 2, "#7ab4e8", "#c8e4ff", 5), l, true), planta(S, standing(CELL.lavender, 0.62, 0.7, 2, "#6aa0dc", "#b8d8ff", 6), l2, true);
  lowWall(p, S, [[x0, z1], [x0, z0], [x1, z0], [x1, 381]], 141), lowWall(p, S, [[x1, 385], [x1, z1], [91, z1]], 142), lowWall(p, S, [[86, z1], [x0, z1]], 143);
  // medas de linho secando em pé, no corredor
  for (const [x, z] of [[84.8, 383], [81.6, 383], [78.4, 383], [92.4, 383], [95.8, 383]]) p.push(...[0, 1, 2, 3, 4].map((i) => pau([x + cos(i * 1.257) * 0.24, 0.5, z + sin(i * 1.257) * 0.24], 1.1, 0.12, [sin(i * 1.257) * -0.3, 0, cos(i * 1.257) * 0.3], "#a89a58", "#d8cc8a"))), S.block(x, z, 0.4);
  add(S, p);
}
function girassol(S: Site) {
  const r = rng(1511), l: THREE.Matrix4[] = [], G = "#5a8a3a";
  const petala = new THREE.ShapeGeometry(new THREE.Shape([[0.12, -0.055], [0.24, -0.075], [0.38, 0], [0.24, 0.075], [0.12, 0.055]].map(([x, y]) => new THREE.Vector2(x, y))), 1), flor = (q: THREE.BufferGeometry) => q.applyMatrix4(new THREE.Matrix4().makeRotationX(-0.72)).applyMatrix4(new THREE.Matrix4().makeTranslation(0, 1.56, 0.06));
  const g = merge([smooth(cyl(0.035, 0.05, 1.5, 4), G, [0, 0.75, 0], 1, "#8ab85a"), ...[[0.5, 0], [0.85, 2.4], [1.1, 4.4]].map(([y, a]) => smooth(bo(0.2), G, [cos(a) * 0.2, y, sin(a) * 0.2], [1, 0.22, 0.7], "#9ac86a", DETAIL.none, [0, -a, 0])),
    ...Array.from({ length: 12 }, (_, i) => flor(smooth(petala.clone(), "#f0b020", [0, 0, 0.02 * (i % 2)], 1, "#ffe06a", DETAIL.none, [0, 0, (i / 12) * 6.283]))), flor(smooth(cyl(0.16, 0.18, 0.09, 9), "#5a3418", [0, 0, 0.04], 1, "#8a5a2c", DETAIL.none, [PI / 2, 0, 0]))]);
  // cinco talhões: entre um e outro se passa, e é de lá que saem as vespas
  for (const [x0, z0, n, m] of [[34, 374, 7, 7], [46, 373, 10, 5], [34, 385, 6, 8], [44, 382, 8, 5], [49, 390, 8, 5]]) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if (r() > 0.07) l.push(lugar(x0 + i * 1.12 + (r() - 0.5) * 0.3, z0 + j * 1.2 + (r() - 0.5) * 0.3, 0.85 + r() * 0.3, (r() - 0.5) * 0.7));
  planta(S, g, l);
}
// ================================================================= tanque dos patos
function tanque(S: Site) {
  const [cx, cz] = A.tanque.c, p: Geo[] = [], r = rng(1607), l: THREE.Matrix4[] = [], disco = (k: number, y: number, c: string, t: string) => { const s = new THREE.Shape(Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * 6.283, R = (1 + sin(a * 3 + 1) * 0.09 + sin(a * 5) * 0.05) * k; return new THREE.Vector2(cos(a) * 6.4 * R, sin(a) * 5 * R); })); p.push(smooth(new THREE.ShapeGeometry(s).rotateX(-PI / 2), c, [cx, y, cz], 1, t)); };
  disco(1.12, 0.055, "#8a7248", "#a88c5c"), disco(1, 0.075, "#3a7888", "#5a9caa"), disco(0.72, 0.09, "#2c6476", "#4488a0"), disco(0.4, 0.1, "#24566a", "#3a7890");
  for (let i = 0; i < 34; i++) { const a = i * 0.185, R = 1.1 + sin(a * 3 + 1) * 0.09 + r() * 0.06; if (i % 9 === 4) continue; p.push(placed(boulder(1600 + (i % 6), 1, "#7c766e", "#aaa296", "#6a8a3c"), [cx + cos(a) * 6.4 * R, 0.06, cz - sin(a) * 5 * R], 0.24 + r() * 0.26, i)); }
  for (let i = 0; i < 40; i++) { const a = (i < 24 ? 0.6 : 3.6) + r() * 1.1, R = 0.98 + r() * 0.12; l.push(lugar(cx + cos(a) * 6.4 * R, cz - sin(a) * 5 * R, 0.8 + r() * 0.4, r() * 6.28)); }
  for (let a = -5; a <= 5; a++) for (let b = -4; b <= 4; b++) if (Math.hypot(a / 5.9, b / 4.6) < 0.95) S.block(cx + a, cz + b, 0.5);
  // tábua de lavar bota, banco e o barquinho dos meninos
  p.push(viga(2.6, 0.12, 1.1, [cx - 5.4, 0.3, cz + 2.4], [0, 0.5, 0]), viga(2.0, 0.12, 0.5, [cx + 1, 0.5, cz + 7.4]), viga(0.14, 0.5, 0.44, [cx + 0.3, 0.25, cz + 7.4]), viga(0.14, 0.5, 0.44, [cx + 1.7, 0.25, cz + 7.4]), smooth(ball(0.2), "#8a6440", [cx - 2.4, 0.14, cz + 2.4], [1.7, 0.5, 0.8], "#c49a62"), pc(box(0.03, 0.42, 0.3), "#f4ece0", [cx - 2.4, 0.4, cz + 2.4], { surf: SURF.pano, top: "#ffffff" })), S.block(cx + 1, cz + 7.4, 0.6);
  add(S, p), planta(S, standing(CELL.cattail, 0.8, 1.5, 2, "#ffffff", "#ffffff", 7), l, true);
}
// ================================================================= rancho: cavalo de carroça descansa um mês por ano
function cavalos(S: Site) {
  const [x0, z0, x1, z1] = A.cavalos.caixa, [cx, cz] = A.cavalos.c, p: Geo[] = [];
  cerca(p, S, [[cx - 2, z1], [x0, z1], [x0, z0], [x1, z0], [x1, z1], [cx + 2, z1]], 23, 0.03);
  telheiro(S, p, cx - 9, z0 + 4.4, 10, 4.4, 2.9, "lasca", 171);
  p.push(viga(10.2, 1.7, 0.12, [cx - 9, 0.95, z0 + 2.2], [0, 0, 0], "#7a5c3e", "#a4845e")); for (const d of [-1.7, 1.7]) p.push(viga(0.12, 1.3, 3.6, [cx - 9 + d, 0.75, z0 + 4.2], [0, 0, 0], "#7a5c3e", "#a4845e")); for (let a = -5; a <= 5; a += 0.9) S.block(cx - 9 + a, z0 + 2.2, 0.45); for (const d of [-1.7, 1.7]) for (const b of [3, 4, 5, 6]) S.block(cx - 9 + d, z0 + b, 0.4);
  for (const d of [-3.4, 0, 3.4]) p.push(pc(box(2.8, 0.08, 3.2), PA, [cx - 9 + d, 0.05, z0 + 4.2], { surf: SURF.palha, top: PAT }));
  p.push(...cocho(S, cx + 6, z0 + 3.4, 4, 0), feno(cx - 2, z0 + 3.4, 1.7, 31), feno(cx - 0.4, z0 + 4.4, 1.4, 32), placed(barrelGeo(172), [cx - 2.6, 0, z0 + 5.6], 1.05)), S.block(cx - 1.6, z0 + 3.8, 1.4);
  // varas de saltar e as ferraduras na estaca
  for (const [x, z, a] of [[5, 2, 0.3], [9.6, 7, -0.4]] as const) p.push(...mv([pau([-1.5, 0.5, 0], 1.1, 0.08), pau([1.5, 0.5, 0], 1.1, 0.08), pau([0, 0.55, 0], 3.0, 0.07, [0, 0, PI / 2], "#b8402e", "#f4ece0")], cx + x, cz + z, a)), S.block(cx + x, cz + z, 0.9);
  p.push(pau([cx + 2.8, 0.8, z1 - 0.4], 1.7, 0.09), viga(1.3, 0.6, 0.07, [cx + 2.8, 1.4, z1 - 0.32], [0, 0, 0.03], "#94704a", "#c49a68"), smooth(new THREE.TorusGeometry(0.16, 0.035, 6, 14, 4.4), "#5a5a66", [cx + 2.8, 1.42, z1 - 0.26], 1, "#c8d0dc", DETAIL.metal, [0, 0, -0.6]));
  add(S, p);
}
// ================================================================= aboboral
function aboboral(S: Site) {
  const [x0, z0, x1, z1] = A.aboboral.caixa, p: Geo[] = [], r = rng(1709), l: THREE.Matrix4[] = [], f: THREE.Matrix4[] = [];
  const gomo = (c: string, t: string) => merge([...Array.from({ length: 7 }, (_, i) => smooth(bo(0.24), c, [cos(i * 0.898) * 0.17, 0.24, sin(i * 0.898) * 0.17], [0.85, 1, 0.85], t)), smooth(cyl(0.035, 0.05, 0.16, 6), "#5a7a34", [0.02, 0.52, 0], 1, "#8aa850")]);
  for (let j = 0; j < 7; j++) for (let i = 0; i < 12; i++) { const x = x0 + 2.4 + i * 2.3 + (r() - 0.5) * 0.7, z = z0 + 2.2 + j * 2.8; if (Math.abs(x - 142) < 1.3) continue; p.push(smooth(bo(0.8), TE, [x, -0.12, z], [1.25, 0.3, 0.8], TET, DETAIL.none)); f.push(lugar(x, z, 1 + r() * 0.3, r() * 6.28), lugar(x + 0.6, z + 0.3, 0.8 + r() * 0.3, r() * 6.28)); if (r() < 0.75) l.push(lugar(x + (r() - 0.5) * 0.9, z + 0.35 + r() * 0.3, 0.8 + r() * 0.75, r() * 6.28)); }
  planta(S, gomo("#d8741e", "#ffb04a"), l), planta(S, rosette(41, CELL.broad, "green", 6, 0.8, 0.55, 0.9), f, true);
  cerca(p, S, [[140, z0], [x0, z0], [x0, z1], [x1, z1], [x1, z0], [144, z0]], 33, 0.08);
  // o espantalho perdeu a cabeça de saco: a de agora é da casa
  p.push(placed(scarecrowGeo(), [148.5, 0, 371.6], 1, -0.4), placed(gomo("#e08228", "#ffc060"), [148.5, 1.78, 371.6], 0.95, 0.3)), S.block(148.5, 371.6, 0.3);
  add(S, p), add(S, [...carroca(false), ...[0, 1, 2, 3, 4, 5, 6].map((i) => placed(gomo("#d8741e", "#ffb04a"), [-0.5 + (i % 3) * 0.5, 1.02 + (i > 5 ? 0.3 : 0), -1 + Math.floor(i / 3) * 0.8], 0.95 + (i % 2) * 0.2, i))], 135, 364.6, 1.2), S.block(134, 364.4, 0.9), S.block(136, 364.8, 0.9), sombra(S, 135, 364.6, 2.6);
}
// ================================================================= campo de feno: cortado na quarta, virado na quinta, empilhado se não chover
function campoDeFeno(S: Site) {
  const [x0, z0, x1, z1] = A.feno.caixa, p: Geo[] = [], r = rng(1901), palha: THREE.Matrix4[] = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const x = x0 + 4 + i * 5.6 + (j % 2) * 2, z = z0 + 3 + j * 4.6; if (x > x1 - 2 || Math.abs(x + 98) < 1.6) continue;
    { const k = 0.95 + r() * 0.25, g = r() * 6; // meda em camadas: cada uma deitada um pouco pra fora da de cima
      for (const [y, a, h, c, t] of [[0, 1.25, 0.75, "#7d6a38", "#a8904e"], [0.55, 1.02, 0.7, "#8a7440", "#b89c58"], [1.05, 0.72, 0.7, "#927c46", "#c4a862"], [1.55, 0.4, 0.75, "#8a7440", "#c8ac66"]] as const) p.push(pc(new THREE.CylinderGeometry(a * 0.62, a, h, 11), c, [x, (y + h / 2) * k, z], { surf: SURF.palha, r: [0, g + y, 0], s: k, top: t, seed: i + j * 6, jitter: 0.07 }));
      p.push(pau([x, 2.1 * k, z], 1.0, 0.04)); } S.block(x, z, 0.85), sombra(S, x, z, 1.8); }
  // as leiras que ainda secam no chão
  for (let z = z0 + 1; z < z1; z += 1.9) for (let x = x0 + 1; x < x1 - 1; x += 0.75) if (r() > 0.25) palha.push(lugar(x + r() * 0.3, z + (r() - 0.5) * 0.4, 0.8 + r() * 0.5, r() * 3.14));
  planta(S, standing(CELL.grass, 0.9, 0.3, 3, "#a89858", "#d8c884", 12), palha, true);
  p.push(...mv([pau([0, 0.8, 0], 1.7, 0.035, [0.25, 0, 0]), viga(0.7, 0.06, 0.08, [0, 0.03, 0.2])], x0 + 5.6, z1 - 2.6), ...cesto(-96, z1 - 2.4, ["#d8b860"], 0.9));
  add(S, p), add(S, [...carroca(false), feno(0, 0, 1.25, 41).applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0.95, -0.2))], x1 - 5, z1 - 2.6, 1.3), S.block(x1 - 6, z1 - 2.6, 0.9), S.block(x1 - 4, z1 - 2.4, 0.9), sombra(S, x1 - 5, z1 - 2.6, 2.6);
}
function milharal(S: Site) {
  const [x0, z0, x1, z1] = A.milharal.caixa, p: Geo[] = [], r = rng(2003), l: THREE.Matrix4[] = [], G = "#5f8a3a";
  const g = merge([smooth(cyl(0.03, 0.05, 1.9, 4), G, [0, 0.95, 0], 1, "#a8c05a"), ...[[0.5, 0.4], [0.8, 2.6], [1.1, 4.6], [1.4, 1.4]].map(([y, a]) => smooth(bo(0.36), G, [cos(a) * 0.28, y, sin(a) * 0.28], [1, 0.16, 0.24], "#a0c860", DETAIL.none, [0, -a, 0.35])), smooth(bo(0.13), "#e0b030", [0.1, 1.05, 0.1], [0.7, 1.7, 0.7], "#ffe07a"), smooth(cyl(0.02, 0.12, 0.34, 5), "#c8a850", [0, 2.02, 0], 1, "#ecd890")]);
  for (let x = x0 + 1.4; x < x1 - 1; x += 1.25) for (let z = z0 + 1; z < z1 - 0.8; z += 1.05) if (Math.abs(x - 88) > 1.3 && Math.abs(z - 346) > 0.8 && r() > 0.05) l.push(lugar(x + (r() - 0.5) * 0.2, z + (r() - 0.5) * 0.25, 0.85 + r() * 0.3, r() * 6.28));
  planta(S, g, l), cerca(p, S, [[90, z1], [x1, z1], [x1, z0], [x0, z0], [x0, z1], [86, z1]], 43, 0.12);
  p.push(...cesto(89.6, 351.4, ["#e0b030", "#ecd06a"], 1.05), placed(crateGeo(201), [86, 0, 351.6], 1, 0.3), placed(scarecrowGeo(), [95.4, 0, 346], 1, 0.2)), S.block(86, 351.6, 0.5), S.block(95.4, 346, 0.3);
  add(S, p);
}
// ================================================================= carvoeira: duas medas acesas, uma aberta, e o machado de quem ouviu uivo e não voltou pra buscar
function carvoeira(S: Site) {
  const [cx, cz] = A.carvoeira.c, p: Geo[] = [], r = rng(2111);
  for (const [dx, dz, k, quente] of [[-6, -2.6, 1, 1], [0.4, -4.2, 0.9, 1], [6.4, -1.6, 0.8, 0]] as const) {
    p.push(smooth(lathe([[2.3, 0], [2.2, 0.7], [1.6, 1.5], [0.7, 2.0], [0.25, 2.1], [0.001, 2.0]], 18), "#4e4236", [cx + dx, 0, cz + dz], k, "#6e6452"), ...Array.from({ length: 9 }, (_, i) => pau([cx + dx + cos(i * 0.7) * 2.0 * k, 0.5, cz + dz + sin(i * 0.7) * 2.0 * k], 1.3, 0.08, [sin(i * 0.7) * -0.45, 0, cos(i * 0.7) * 0.45], "#3a2c22", "#5e4a3a"))), S.block(cx + dx, cz + dz, 2.1 * k), sombra(S, cx + dx, cz + dz, 3.4 * k);
    if (quente) S.smokes.push([cx + dx, 2.2 * k, cz + dz]); else for (let i = 0; i < 14; i++) p.push(placed(boulder(2110 + (i % 4), 1, "#26221f", "#4a4440", null), [cx + dx + cos(i) * (2.4 + r() * 0.8), 0.06, cz + dz + sin(i) * (2 + r() * 0.8)], 0.22 + r() * 0.2, i)); }
  for (const [dx, dz, k, ry] of [[-9.6, 3.6, 1.35, 0.2], [-6.4, 4.8, 1.2, 0.1], [9.6, 3.4, 1.3, 1.4]] as const) p.push(placed(woodpileGeo(211 + dx), [cx + dx, 0, cz + dz], k, ry)), S.block(cx + dx, cz + dz, 1);
  p.push(pau([cx + 1.4, 0.3, cz + 3.4], 0.6, 0.42, [0, 0, 0], "#6a4a2e", "#c8a070"), ...mv([pau([0, 0.4, 0], 0.95, 0.03), pc(box(0.3, 0.18, 0.05), "#8a94a2", [0.12, 0, 0], { tex: 0, top: "#d8e0ea" })], cx + 1.6, cz + 3.4, 0.4, 0.62, 0, -0.5), ...[[4.2, 4.4], [4.9, 3.8], [5.0, 4.8]].map(([a, b]) => sack("#4a4038", [cx + a, 0, cz + b], 1.05))), S.block(cx + 1.4, cz + 3.4, 0.45), S.block(cx + 4.7, cz + 4.3, 0.7);
  add(S, p);
}
function colmeias(S: Site) {
  const [x0, z0] = A.colmeias.caixa, p: Geo[] = [], r = rng(2203), flor: THREE.Matrix4[] = [];
  lowWall(p, S, [[-15, 381], [-15, z0], [x0, z0], [x0, 393], [-15, 393], [-15, 389]], 221);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const x = x0 + 3.4 + i * 3.8, z = z0 + 4 + j * 6.4; p.push(viga(1.1, 0.1, 0.9, [x, 0.42, z]), ...[-0.4, 0.4].map((a) => pau([x + a, 0.2, z], 0.42, 0.06)), ...[0, 1, 2, 3, 4].map((k) => smooth(cyl(0.36 - k * 0.055 - (k === 4 ? 0.07 : 0), 0.4 - k * 0.05, 0.17, 12), "#a87c34", [x, 0.55 + k * 0.15, z], 1, "#d8b05c")), pc(box(0.16, 0.1, 0.05), "#2a1a10", [x, 0.56, z + 0.4], { tex: 0 })), S.block(x, z, 0.55), S.shade(x, z, 1.2, 0.6); }
  for (let i = 0; i < 150; i++) { const x = x0 + 1.4 + r() * 15.4, z = z0 + 1.6 + r() * 13; if (Math.abs(z - 385) < 0.9) continue; flor.push(lugar(x, z, 0.75 + r() * 0.45, r() * 6.28)); }
  planta(S, standing(CELL.lavender, 0.55, 0.6, 2, "#ffffff", "#ffffff", 9), flor.filter((_, i) => i % 2 === 0), true), planta(S, standing(CELL.daisy, 0.55, 0.5, 2, "#ffffff", "#ffffff", 10), flor.filter((_, i) => i % 2 === 1), true), add(S, p);
}
// ================================================================= conserto da muralha: pediram mais dois metros por causa do que uiva ali fora
function muralha(S: Site) {
  const [cx, cz] = A.muralha.c, p: Geo[] = [], r = rng(2309), PE = "#8c857c";
  // trecho em obra: fiadas subindo em escada, com o andaime na frente
  for (let i = 0; i < 9; i++) for (let y = 0; y < Math.min(4, 1 + Math.floor((9 - i) / 2)); y++) p.push(pc(box(1.86, 0.78, 1.5, 0.08), (i + y) % 3 ? PE : "#988f84", [cx - 8 + i * 1.9 + (y % 2) * 0.5, 0.39 + y * 0.8, cz + 9], { surf: SURF.pedra, top: C.cutT, seed: i * 5 + y }));
  for (let a = -9; a <= 8.4; a += 0.9) S.block(cx + a, cz + 9, 0.8); sombra(S, cx, cz + 9, 6);
  for (let i = 0; i < 4; i++) p.push(pau([cx - 8 + i * 2.6, 1.8, cz + 7.2], 3.7, 0.08)), S.block(cx - 8 + i * 2.6, cz + 7.2, 0.25); for (const y of [1.5, 2.9]) p.push(viga(8.6, 0.1, 0.9, [cx - 4.1, y, cz + 7.6]), pau([cx - 4.1, y + 0.4, cz + 7.2], 8.6, 0.05, [0, 0, PI / 2])); p.push(...escada(cx + 1.6, cz + 6.2, 3, 0));
  // guindaste de roda: mastro, braço, corda e a pedra suspensa
  p.push(pau([cx + 5, 2.6, cz + 3], 5.4, 0.16), pau([cx + 6.7, 4.7, cz + 4.4], 5.0, 0.12, [0.75, 0, -0.95]), ...[0, 1, 2].map((k) => pau([cx + 5 + cos(k * 2.09) * 0.9, 0.9, cz + 3 + sin(k * 2.09) * 0.9], 2.2, 0.09, [sin(k * 2.09) * -0.75, 0, cos(k * 2.09) * 0.75])), smooth(new THREE.TorusGeometry(0.85, 0.08, 7, 20), "#6a4a2e", [cx + 5, 1.2, cz + 2.5], 1, "#a88456", DETAIL.wood), viga(1.6, 0.08, 0.08, [cx + 5, 1.2, cz + 2.5]), viga(0.08, 1.6, 0.08, [cx + 5, 1.2, cz + 2.5]), viga(0.04, 3.4, 0.04, [cx + 8.5, 4.2, cz + 5.8], [0, 0, 0], "#c8b48c", "#e8d8b4"), pc(box(1.2, 0.7, 0.9, 0.07), PE, [cx + 8.5, 2.2, cz + 5.8], { surf: SURF.pedra, top: C.cutT })), S.block(cx + 5, cz + 3, 1.1);
  // pilhas de bloco, o monte de areia e o tanque de cal
  for (const [dx, dz, n] of [[-9, -5, 3], [-5.4, -6.4, 2], [9, -4.4, 3]] as const) { for (let y = 0; y < n; y++) for (let i = 0; i < 3 - y; i++) p.push(pc(box(1.15, 0.6, 0.85, 0.07), (i + y) % 2 ? PE : "#a1988c", [cx + dx - 1.2 + i * 1.22 + y * 0.6, 0.3 + y * 0.62, cz + dz], { surf: SURF.pedra, r: [0, (r() - 0.5) * 0.1, 0], top: C.cutT, seed: i + y * 4 })); S.block(cx + dx - 1, cz + dz, 0.8), S.block(cx + dx + 0.6, cz + dz, 0.8), sombra(S, cx + dx, cz + dz, 2.4); }
  p.push(...([[0, 0, 1, 1.15], [1.3, 0.5, 0.62, 0.7], [-1.25, 0.35, 0.55, 0.55], [0.4, 1.0, 0.5, 0.42]] as const).map(([dx, dz, k, h], i) => pc(lathe([[2.1 * k, 0], [1.5 * k, 0.2 * h], [0.95 * k, 0.62 * h], [0.4 * k, 1.05 * h], [0.001, 1.2 * h]], 11), "#8a7450", [cx + 1.4 + dx, 0, cz - 6 + dz], { tex: DETAIL.none, top: "#b89c6c", seed: 71 + i, jitter: 0.12 })), pau([cx + 0.5, 0.95, cz - 5.2], 1.7, 0.04, [0.45, 0, 0.3]), viga(0.1, 0.3, 4.4, [cx - 0.9, 0.15, cz - 5.8], [0, 0.12, 0]), viga(0.1, 0.3, 4.4, [cx + 3.9, 0.15, cz - 5.8], [0, -0.1, 0]), viga(2.6, 0.4, 1.7, [cx - 2, 0.2, cz - 1], [0, 0.2, 0]), pc(box(2.3, 0.04, 1.4), "#dcd8cc", [cx - 2, 0.42, cz - 1], { tex: 0, r: [0, 0.2, 0], top: "#f0ece2" }), pau([cx - 0.8, 0.9, cz - 0.6], 1.9, 0.035, [0.5, 0, -0.5]), ...caixas(231).map((g) => g.applyMatrix4(new THREE.Matrix4().makeTranslation(cx + 10.4, 0, cz + 1)))), S.block(cx + 1.4, cz - 6, 1.5), S.block(cx - 2, cz - 1, 1.2), S.block(cx + 10.4, cz + 1, 1);
  add(S, p);
}
function arado(S: Site) {
  const [x0, z0, x1, z1] = A.arado.caixa, p: Geo[] = [], r = rng(2411);
  // cada leira são torrões emendados, tortos e de altura diferente: inteiriça ela parecia um cano
  for (let z = z0 + 1; z < z1 - 0.5; z += 1.15) for (let x = x0 + 1.8 + r() * 0.8, fim = x0 + (z > 425 ? 17 : 24.3); x < fim; x += 1.5) p.push(pc(box(1.9 + r() * 0.3, 0.2 + r() * 0.12, 0.82 + r() * 0.2, 0.1), r() < 0.5 ? "#54391f" : "#5e4226", [x, 0.0, z + (r() - 0.5) * 0.16], { tex: DETAIL.none, r: [0, (r() - 0.5) * 0.14, 0], top: r() < 0.5 ? "#74532f" : "#806038", seed: Math.round(z * 7 + x), jitter: 0.06 }));
  // o arado parado no meio do rego, com a canga no chão
  p.push(...mv([viga(0.12, 0.12, 2.4, [0, 0.5, 0], [0.12, 0, 0]), pau([-0.3, 0.85, -1.2], 1.2, 0.05, [-0.6, 0, 0.2]), pau([0.3, 0.85, -1.2], 1.2, 0.05, [-0.6, 0, -0.2]), pc(box(0.09, 0.5, 0.6, 0.03), "#7a8492", [0, 0.2, 0.1], { tex: 0, r: [0.5, 0, 0], top: "#c8d0dc" }), pau([0, 0.2, 2.2], 1.7, 0.08, [0, 0, PI / 2])], 211, 425.2, 1.57)), S.block(211, 425.2, 0.7);
  cerca(p, S, [[x0 + 4, z0], [x1, z0], [x1, z1]], 53, 0.2), add(S, p).userData.soft = true;
}
function repolhal(S: Site) {
  const [x0, z0, x1, z1] = A.repolhal.caixa, p: Geo[] = [], r = rng(2503), l: THREE.Matrix4[] = [], l2: THREE.Matrix4[] = [];
  const cab = (a: string, at: string, b: string, bt: string) => merge([smooth(bo(0.24), a, [0, 0.22, 0], [1, 0.85, 1], at), ...[0, 1, 2, 3, 4].map((k) => smooth(bo(0.2), b, [cos(k * 1.257) * 0.23, 0.13, sin(k * 1.257) * 0.23], [1, 0.4, 1], bt))]);
  for (let j = 0; j < 11; j++) { const z = z0 + 2 + j * 1.35; for (const s of [-1, 1]) p.push(pc(box(15, 0.2, 0.7, 0.09), "#5c4028", [-161 + s * 8.9, 0.0, z], { tex: DETAIL.none, top: "#7a5836", seed: j, jitter: 0.03 })); for (let x = x0 + 1.8; x < x1 - 1.4; x += 1.05) if (Math.abs(x + 161) > 1.2 && r() > 0.08) (j % 4 === 3 ? l2 : l).push(lugar(x, z + (r() - 0.5) * 0.12, 0.85 + r() * 0.35, r() * 6.28)); }
  planta(S, cab("#8ab858", "#c8e08a", "#5a8a48", "#9ac070"), l), planta(S, cab("#7a4a80", "#b88ac0", "#5a5a7a", "#8a8aa8"), l2);
  cerca(p, S, [[-163, z0], [x0, z0], [x0, z1], [x1, z1], [x1, z0], [-159, z0]], 63, 0.06), p.push(...cesto(-157.6, z0 + 1.2, ["#8ab858", "#c8e08a"], 1.1), ...cesto(-164.4, z0 + 1.2, ["#7a4a80"], 1)), add(S, p);
}
// ================================================================= quintal das quatro casas, e o muro seco que separa uma roça da outra
function quintais(S: Site) {
  const p: Geo[] = [], flor: THREE.Matrix4[] = [], r = rng(1801);
  for (const [x, z] of [[-88, 400], [62, 410], [146, 414], [16, 352]]) {
    p.push(placed(woodpileGeo(180 + (x & 7)), [x - 6.4, 0, z - 1], 1, 1.57), placed(barrelGeo(181), [x + 5.9, 0, z + 3.4], 0.95), viga(1.6, 0.1, 0.44, [x + 2.6, 0.48, z + 5]), viga(0.12, 0.46, 0.4, [x + 2, 0.24, z + 5]), viga(0.12, 0.46, 0.4, [x + 3.2, 0.24, z + 5])); S.block(x - 6.4, z - 1, 0.8), S.block(x + 5.9, z + 3.4, 0.45), S.block(x + 2.6, z + 5, 0.55);
    for (let i = 0; i < 16; i++) flor.push(lugar(x + (i % 2 ? 1.4 : -4.4) + r() * 3, z + 4.7 + r() * 0.4, 0.8 + r() * 0.4, r() * 6));
  }
  planta(S, standing(CELL.mixed, 0.6, 0.55, 2, "#ffffff", "#ffffff", 8), flor, true);
  varal(S, p, -96.4, 399, 5, 1.4, ["#f4ece0", "#c86a5a", "#8ab0c8"], 31), varal(S, p, 23.6, 351, 5, 1.5, ["#f4ece0", "#f4ece0", "#d8b860"], 32);
  // o Brás guarda roda, a Serena planta camomila, a Marilda cria galinha
  for (let i = 0; i < 4; i++) p.push(smooth(new THREE.TorusGeometry(0.55, 0.07, 7, 20), "#6a4a2e", [68.4, 0.55, 409 + i * 0.35], 1, "#a88456", DETAIL.wood, [0, PI / 2, 0.2])); S.block(68.4, 409.6, 0.8);
  p.push(placed(crateGeo(183), [-81.4, 0, 402.4], 1.3, 0.1), ...mv(roof({ w: 1.7, d: 1.4, rise: 0.5, y: 1.0, kind: "palha", seed: 18, over: 0.15, gable: 0.15 }), -81.4, 402.4)), S.block(-81.4, 402.4, 0.8);
  lowWall(p, S, [[-68, 412], [-74, 408.5]], 191), lowWall(p, S, [[-126, 396], [-134, 398]], 192), lowWall(p, S, [[112, 421], [122, 420]], 193), lowWall(p, S, [[44, 420], [50, 421]], 194), lowWall(p, S, [[-2, 388], [4, 392], [10, 393]], 195), lowWall(p, S, [[110, 372], [112, 380], [111, 388]], 197), lowWall(p, S, [[158, 406], [160, 412]], 198);
  // na beira da Campina dos Lobos a cerca não durou
  cerca(p, S, [[-172, 398], [-166, 402], [-160, 400]], 71, 0.55), cerca(p, S, [[-140, 420], [-134, 424], [-130, 430]], 72, 0.5), cerca(p, S, [[-184, 414], [-190, 410]], 73, 0.6);
  add(S, p);
}
// ================================================================= a chegada: lampião até onde a cidade paga o óleo, e a banca de quem não pagou lugar na feira
function chegada(S: Site) {
  const p: Geo[] = [];
  for (const [x, z] of [[-11, 432], [-20, 421], [-3, 414], [-7, 397], [18, 429.6], [36, 423.4], [54, 426], [-34, 432], [-54, 422], [-80, 412]]) p.push(placed(lampPostGeo(), [x, 0, z])), S.block(x, z, 0.25), S.lamps.push([x, 2.4, z]);
  // banca: caixote, toldo listrado e o que sobrou da colheita
  const [x, z] = [-3.4, 424];
  for (const a of [-1.5, 1.5]) for (const b of [-0.9, 0.9]) p.push(pau([x + a, 1.2, z + b], 2.5, 0.06));
  for (let i = 0; i < 6; i++) p.push(pc(box(0.56, 0.05, 2.3), i % 2 ? "#f4ece0" : "#b8402e", [x - 1.4 + i * 0.56, 2.42, z], { surf: SURF.pano, r: [0.16, 0, 0], top: i % 2 ? "#fbf6ea" : "#d8604a" }));
  p.push(viga(3.2, 0.12, 1.0, [x, 0.85, z + 0.5]), viga(3.1, 0.7, 0.08, [x, 0.45, z + 0.95], [0, 0, 0], "#7a5c3e", "#a4845e"), ...mv(caixas(311), x + 2.8, z - 0.4, 0.3), sack("#c8b48a", [x - 2.2, 0, z + 0.4], 0.95));
  for (let i = 0; i < 14; i++) p.push(smooth(ball(0.15), ["#c0382a", "#d8841e", "#8ab84a", "#e0b040"][i % 4], [x - 1.3 + (i % 7) * 0.42, 1.02, z + 0.3 + Math.floor(i / 7) * 0.4], [1, 0.9, 1], "#f4d0a0"));
  for (const a of [-1.2, 0, 1.2]) S.block(x + a, z + 0.5, 0.55); S.block(x + 2.8, z - 0.4, 0.8), sombra(S, x, z, 2.6);
  add(S, p);
}
export function arrabalde(S: Site) { for (const f of [largo, horta, lavadouro, pomar, pasto, campoSanto, redil, olaria, eira, treino, linhal, girassol, tanque, cavalos, aboboral, campoDeFeno, milharal, carvoeira, colmeias, muralha, arado, repolhal, quintais, chegada]) f(S); }

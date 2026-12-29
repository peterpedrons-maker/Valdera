import * as THREE from "three";
import { DETAIL } from "./detail";
import { drum, lantern, pc, wall } from "./kit";
import { SURF } from "./surface";
import { rng } from "./props";
import { boulder, deadTree, placed, pine } from "./flora";
import { type Site, ball, box, cyl, lathe, smooth } from "./village";
import { add, mv, pau, sombra, viga } from "./estrada-marcos";
import { type Geo, type V3, chato, corda, cristal, estatua, ferro, pano, tube } from "./salinas-pecas";
import { NZ, noCaminho } from "../sim/data/passo";

// Peças da Subida do Passo: neve assentada, gelo, trenó, fogueira de vigília, sino e gente que gelou andando. Madeira escura de tanto molhar;
// o que tem cor é fogo ou é pano de quem espera.
export const MD = "#5a4434", MDT = "#8a6c50", MV = "#443428", MVT = "#6e5642", NV = "#94aec6", NVT = "#e2ecf6", GL = "#86bedc", GLT = "#e6f8ff", LR = "#b85a26", LRT = "#f0984a", AZ = "#2f5564", AZT = "#5c8c9c", BZ = "#8a6a34", BZT = "#d4a858", PD = "#6e7480", PDT = "#a8b0bc", CO = "#a8895c", COT = "#d8bc88";
export { type Geo, type V3, chato, corda, cristal, ferro, pano, tube };
export const livre = (x: number, lz: number, k = 0.8) => !noCaminho(x, lz + NZ, k);
export const mole = (S: Site, p: Geo[], x = 0, lz = 0, ry = 0) => void (p.length && (add(S, p, x, lz, ry).userData.soft = true));
export const fecha = (S: Site, x: number, lz: number, w: number, d: number, ry = 0) => { const c = Math.cos(ry), s = Math.sin(ry); for (let i = -w / 2; i <= w / 2 + 0.01; i += 0.7) for (let j = -d / 2; j <= d / 2 + 0.01; j += 0.7) S.block(x + i * c + j * s, lz - i * s + j * c + NZ, 0.45); };
export const velha = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], s = 1) => viga(w, h, d, p, r, s % 3 ? MD : MV, s % 3 ? MDT : MVT, s);
export const estaca = (p: V3, h: number, r = 0.09, rot: V3 = [0, 0, 0]) => pau(p, h, r, rot, MV, MVT);
export const rocha = (x: number, y: number, z: number, s: V3 | number, seed: number): Geo => placed(boulder(seed, 2, PD, PDT, null, 0.8), [x, y, z], s, seed);
// monte de neve; `capa` é a mesma neve em cima de telhado, tábua ou pedra
export const monte = (x: number, z: number, R: number, H: number, seed: number, y = 0): Geo => placed(boulder(seed, 2, NV, NVT, null, 0.75), [x, y + H * 0.1, z], [R, H, R * 0.9], seed);
export const capa = (x: number, y: number, z: number, w: number, d: number, ry = 0, h = 0.14): Geo => pc(box(w, h, d, h * 0.48), NV, [x, y + h * 0.35, z], { tex: 0, top: NVT, r: [0, ry, 0], vary: 0.02 });
export const pingos = (x0: number, x1: number, y: number, z: number, seed: number, L = 0.5): Geo[] => { const r = rng(seed), n = Math.max(2, Math.round(Math.abs(x1 - x0) / 0.32)); return Array.from({ length: n }, (_, i) => { const h = L * (0.35 + r() * 0.9); return pc(new THREE.ConeGeometry(0.035 + h * 0.06, h, 5), i % 3 ? GL : NV, [x0 + ((x1 - x0) * (i + 0.5)) / n, y - h / 2, z], { tex: 0, top: GLT, r: [Math.PI, 0, 0], vary: 0.03 }); }); };
export const gelo = (x: number, z: number, h: number, seed: number, n = 6, abre = 1): Geo[] => cristal(x, z, h, seed, { n, abre, c: GL, t: GLT });
// gelo no chão, de pisar: a neve entra pela beira, o azul escurece pro meio em seis passos, e as rachaduras brancas se dividem
export function espelho(S: Site, x: number, z: number, rx: number, rz: number, seed: number): Geo[] {
  const r = rng(seed * 3 + 1), q: Geo[] = [], onda = (an: number) => 1 + 0.08 * Math.sin(an * 3 + seed) + 0.05 * Math.sin(an * 7 + seed * 2) + 0.02 * Math.sin(an * 17 + seed);
  const disco = (k: number, y: number, cor: string, t: string, gira: number) => { const g = new THREE.RingGeometry(0.001, 1, 56, Math.max(3, Math.round(rx * k * 0.9))), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const w = onda(Math.atan2(a.getY(i), a.getX(i)) + gira * (1 - k)); a.setXY(i, a.getX(i) * w, a.getY(i) * w); } g.rotateX(-Math.PI / 2).scale(rx * k, 1, rz * k); return smooth(g, cor, [x, y, z], 1, t, DETAIL.none); };
  for (const [i, [k, c, t]] of ([[1.08, "#a9c0d4", "#c2d4e4"], [1, "#a4c6dc", "#b8d6e8"], [0.88, "#94bdd6", "#a9cde2"], [0.74, "#84b2cf", "#98c2da"], [0.58, "#76a7c7", "#88b6d2"], [0.4, "#6a9cbe", "#7aabca"]] as const).entries()) q.push(disco(k, 0.03 + i * 0.012, c, t, 1.6));
  // risco de patim e de garra, e a rachadura que se abre em duas
  const risca = (X: number, Z: number, a: number, L: number, w: number, n: number): void => { for (let k = 0; k < n; k++) { const l = L * (0.6 + r() * 0.8), X2 = X + Math.cos(a) * l, Z2 = Z + Math.sin(a) * l; if (Math.hypot((X2 - x) / rx, (Z2 - z) / rz) > 0.93) return; q.push(chato(box(l + w, 0.012, w), "#d8ecf6", [(X + X2) / 2, 0.112, (Z + Z2) / 2], [0, -a, 0])); (X = X2), (Z = Z2); if (n > 2 && r() < 0.35) risca(X, Z, a + (r() < 0.5 ? 0.9 : -0.9), L * 0.7, w * 0.6, 2); a += (r() - 0.5) * 0.9; } };
  for (let i = 0; i < 2 + rx * 0.35; i++) risca(x + (r() - 0.5) * rx * 1.2, z + (r() - 0.5) * rz * 1.2, r() * 6.28, 0.9 + r() * 0.5, 0.05 + r() * 0.03, 5);
  // neve soprada por cima, em língua
  for (let i = 0; i < rx * 0.7; i++) { const a = r() * 6.28, d = 0.3 + r() * 0.6; q.push(placed(boulder(seed + i, 1, "#a9c0d4", "#ccdcea", null, 0.3), [x + Math.cos(a) * rx * d, 0.07, z + Math.sin(a) * rz * d], [0.8 + r() * 1.3, 0.09, 0.26 + r() * 0.2], 0.3)); }
  for (let i = 0; i < (rx + rz) * 1.5; i++) { const a = r() * 6.28, d = 1.04 + r() * 0.1, X = x + Math.cos(a) * rx * d, Z = z + Math.sin(a) * rz * d; if (livre(X, Z, 0.5)) q.push(i % 3 ? monte(X, Z, 0.5 + r() * 0.6, 0.18 + r() * 0.16, seed + i) : rocha(X, 0, Z, [0.24 + r() * 0.3, 0.16 + r() * 0.2, 0.24 + r() * 0.2], seed + (i % 7))); }
  void S; return q;
}
// gente que gelou andando: a estátua das Salinas, na cor de quem ficou na neve, com neve no ombro
export function parado(S: Site | null, x: number, z: number, ry: number, k: number, seed: number, jeito: "anda" | "reza" | "acena" | "puxa" = "anda"): Geo[] {
  const l = estatua(null, x, z, ry, k, seed, jeito);
  for (const g of l) { const c = g.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * 0.62, c.getY(i) * 0.86, Math.min(1, c.getZ(i) * 1.12)); }
  if (S) S.block(x, z + NZ, 0.45), sombra(S, x, z, 0.8 * k, 0.6);
  return [...l, monte(x, z, 0.62 * k, 0.24, seed), capa(x, 1.36 * k, z, 0.5 * k, 0.34 * k, ry, 0.12), placed(boulder(seed + 1, 1, NV, NVT, null, 0.5), [x, 1.84 * k, z], [0.17 * k, 0.1 * k, 0.17 * k], seed)];
}
export const seca = (x: number, z: number, k: number, s: number) => placed(deadTree(1 + (s % 3)), [x, 0, z], k, s);
export function pinheiro(S: Site, x: number, z: number, k: number, seed: number) {
  const o = pine(seed, "pinhoNeve"), m = new THREE.Mesh(o.leaves!.clone().scale(k, k, k), S.leaf); m.position.set(x, 0, z + NZ); m.castShadow = true; m.userData.soft = true; S.g.add(m);
  if (o.wood) add(S, [placed(o.wood, [0, 0, 0], k)], x, z); S.block(x, z + NZ, 0.45), sombra(S, x, z, 1.9 * k, 0.65);
}
// fogueira de vigília: base de pedra, cesto de ferro na altura do olho e a lenha que cada um traz. `fogo` acende uma luz de verdade
export function vigilia(S: Site, x: number, z: number, k = 1, fogo = true): Geo[] {
  const p: Geo[] = [drum(0.95 * k, 0.8 * k, 0.5 * k, 12, SURF.pedra, PD, PDT, [x, 0, z]), pc(cyl(0.81 * k, 0.81 * k, 0.04, 12), PD, [x, 0.49 * k, z], { surf: SURF.pedra, top: PDT }), ...[0, 1, 2].map((i) => { const a = i * 2.094 + 0.5; return tube([[x + Math.cos(a) * 0.5 * k, 0.45 * k, z + Math.sin(a) * 0.5 * k], [x + Math.cos(a) * 0.18 * k, 1.1 * k, z + Math.sin(a) * 0.18 * k], [x + Math.cos(a) * 0.62 * k, 1.9 * k, z + Math.sin(a) * 0.62 * k]], [0.05 * k, 0.045 * k, 0.04 * k], "#3a3a44", "#6a6c78", 6, 0, DETAIL.metal, i); })];
  for (const [y, R] of [[1.25, 0.42], [1.6, 0.56]] as const) p.push(ferro(new THREE.TorusGeometry(R * k, 0.035 * k, 5, 16), [x, y * k, z], [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 6; i++) p.push(smooth(cyl(0.06 * k, 0.075 * k, 0.8 * k, 6), "#3a2618", [x + Math.cos(i * 1.05) * 0.14 * k, 1.5 * k, z + Math.sin(i * 1.05) * 0.14 * k], 1, "#7a4424", DETAIL.bark, [Math.sin(i * 1.05) * -0.75, 0, Math.cos(i * 1.05) * 0.75]));
  S.block(x, z + NZ, 0.6 * k + 0.2), sombra(S, x, z, 2 * k, 0.6); if (fogo) S.flame([x, 1.62 * k, z + NZ], 1.7 * k, 12); else S.lamps.push([x, 1.8 * k, z + NZ]);
  return p;
}
export function lampada(S: Site, x: number, z: number, ry = 0) { const c = Math.cos(ry), s = Math.sin(ry); add(S, [estaca([0, 1.2, 0], 2.5, 0.08), velha(0.6, 0.07, 0.07, [0.24, 2.3, 0]), ...lantern(0.48, 1.96, 0), capa(0.1, 2.4, 0, 0.5, 0.2, 0, 0.1)], x, z, ry); S.block(x, z + NZ, 0.3), S.lamps.push([x + 0.48 * c, 2.06, z - 0.48 * s + NZ]); }
// mourão de estrada: a neve cobre o chão, e o pano laranja diz por onde a estrada vai
export const mourao = (x: number, z: number, seed: number): Geo[] => mv([estaca([0, 1.35, 0], 2.9, 0.075, [0, 0, 0.04]), pano(0.06, 0.5, 0.3, LR, [0.06, 2.3, 0.16], [0, 0.2, 0.1], LRT), pano(0.05, 0.34, 0.24, LR, [0.05, 1.98, 0.14], [0, 0.3, 0.16], LRT), monte(0, 0, 0.45, 0.4, seed), chato(box(0.17, 0.05, 0.17), NVT, [0, 2.82, 0])], x, z, seed * 0.7);
// trenó de carga: patim curvo, estrado e o que couber em cima
export function treno(S: Site, x: number, z: number, ry: number, seed: number, carga: "lenha" | "saco" | "vazio" | "caixa" = "saco", tomba = 0) {
  const r = rng(seed), p: Geo[] = [];
  for (const s of [-1, 1]) p.push(tube([[s * 0.55, 0.1, -1.5], [s * 0.55, 0.08, 0.9], [s * 0.55, 0.22, 1.5], [s * 0.55, 0.72, 1.8]], [0.06, 0.065, 0.06, 0.05], MD, MDT, 6, 0, DETAIL.wood, seed), ...[-1, 0, 0.9].map((k) => estaca([s * 0.52, 0.28, k], 0.42, 0.05)));
  for (let i = 0; i < 6; i++) p.push(velha(1.35, 0.07, 0.4, [0, 0.52, -1.25 + i * 0.47], [0, 0, 0], i)); p.push(velha(1.3, 0.1, 0.1, [0, 0.72, 1.76], [0, 0, 0], 1));
  if (carga === "lenha") for (let i = 0; i < 9; i++) p.push(smooth(cyl(0.13, 0.14, 2.1, 7), MV, [((i % 4) - 1.5 + (i > 3 ? 0.5 : 0)) * 0.29 + (i > 6 ? 0.5 : 0), 0.7 + Math.floor(i / 4) * 0.24, 0], 1, "#a07a54", DETAIL.bark, [Math.PI / 2, 0, 0]));
  if (carga === "caixa") p.push(viga(1, 0.7, 0.9, [0, 0.9, -0.6], [0, 0.1, 0], "#7a5c40", "#a8855c", 2), viga(0.8, 0.56, 0.8, [0.08, 0.84, 0.44], [0, -0.2, 0], "#6a5038", "#98764e", 3), capa(0, 1.24, -0.6, 1, 0.9, 0.1));
  if (carga === "saco") for (let i = 0; i < 5; i++) p.push(smooth(ball(0.36), ["#a08a68", "#8a7a66", AZ][i % 3], [((i % 2) - 0.5) * 0.6, 0.78 + (i > 3 ? 0.36 : 0), -0.95 + i * 0.42], [1.1, 0.8, 0.9], ["#d0b88e", "#b8a88e", AZT][i % 3], DETAIL.none));
  p.push(capa(0, carga === "vazio" ? 0.56 : 1.02, 0.1, 0.9, 1.5, r() * 0.3, 0.12), corda([-0.5, 0.7, 1.8], [0.5, 0.7, 1.8], 0.4), monte(0.8, -0.8, 0.7, 0.36, seed + 1), monte(-0.8, 0.6, 0.6, 0.3, seed + 2));
  add(S, tomba ? p.map((g) => g.rotateZ(tomba).translate(0, Math.abs(Math.sin(tomba)) * 0.5, 0)) : p, x, z, ry), fecha(S, x, z, 1, 3, ry), sombra(S, x, z, 2, 0.65);
}
// sino de bronze: a boca em `y`, `k` = 1 dá um sino de um metro e tanto
export const sino = (x: number, y: number, z: number, k: number, rx = 0): Geo[] => mv([pc(lathe([[0.001, 1.9], [0.3, 1.88], [0.52, 1.5], [0.66, 0.8], [1.04, 0.12], [1.1, 0], [0.96, 0.04], [0.001, 1.2]].map(([a, b]) => [a * k * 0.7, b * k * 0.7] as [number, number]), 22), BZ, [0, 0, 0], { surf: SURF.ferro, top: BZT }), ferro(new THREE.TorusGeometry(0.72 * k, 0.035 * k, 5, 22), [0, 0.2 * k, 0], [Math.PI / 2, 0, 0], BZ, "#f0cc80"), smooth(ball(0.15 * k), "#3e424e", [0, 0.0, 0], 1, "#6a6e7a", DETAIL.metal), ferro(new THREE.TorusGeometry(0.13 * k, 0.05 * k, 5, 10), [0, 1.42 * k, 0])], x, z, 0, y, rx);
// cavalete de sino com telhadinho de tábua
export function campanario(S: Site, x: number, z: number, k: number, seed: number, caido = false): Geo[] {
  const p: Geo[] = []; for (const s of [-1, 1]) p.push(pau([x + s * 1.35 * k, 1.9 * k, z], 3.8 * k, 0.15 * k, [0, 0, s * 0.05], MD, MDT), estaca([x + s * 1.3 * k, 1.1 * k, z + 0.6 * k], 2.4 * k, 0.09 * k, [-0.5, 0, 0])), S.block(x + s * 1.35 * k, z + NZ, 0.45 * k);
  p.push(velha(3.4 * k, 0.26 * k, 0.28 * k, [x, 3.6 * k, z], [0, 0, 0], 1), ...[-1, 1].map((s) => velha(3.7 * k, 0.09, 1.2 * k, [x, 4.15 * k, z + s * 0.46 * k], [s * 0.62, 0, 0], 2)), ...[-1, 1].map((s) => pc(box(3.75 * k, 0.16, 1.15 * k, 0.07), NV, [x, 4.28 * k, z + s * 0.44 * k], { tex: 0, top: NVT, r: [s * 0.62, 0, 0] })), ...pingos(x - 1.7 * k, x + 1.7 * k, 3.85 * k, z + 0.92 * k, seed, 0.5 * k));
  p.push(...(caido ? sino(x + 0.3, 0.24 * k, z + 1.5 * k, k, 1.25) : sino(x, 2.0 * k, z, k)), monte(x - 1.4 * k, z, 0.8 * k, 0.4, seed), monte(x + 1.5 * k, z, 0.9 * k, 0.44, seed + 1)); if (caido) S.block(x + 0.3, z + 1.5 * k + NZ, 0.8 * k); sombra(S, x, z, 2.2 * k, 0.65);
  return p;
}
// parede de gelo do degrau: cortina de colunas que desceu e parou
export function cortina(S: Site, x: number, z: number, w: number, H: number, seed: number): Geo[] {
  const r = rng(seed), p: Geo[] = [], n = Math.round(w / 0.55);
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n - 0.5, h = H * (1 - u * u * 1.5) * (0.8 + r() * 0.35), X = x + u * w, Z = z + Math.abs(u) * 1.4 + r() * 0.5, R = 0.3 + r() * 0.26; p.push(pc(lathe([[R * 1.5, 0], [R * 0.9, h * 0.12], [R * 0.7, h * 0.5], [R * 0.95, h * 0.85], [R * 1.15, h], [0.001, h * 1.04]], 7), i % 3 ? GL : "#a8d4e8", [X, -0.05, Z], { tex: 0, top: GLT, vary: 0.05 })); S.block(X, Z + NZ, 0.55); }
  for (let i = 0; i < w * 1.2; i++) p.push(monte(x + (r() - 0.5) * w, z + 1.2 + r() * 0.9, 0.4 + r() * 0.4, 0.3 + r() * 0.2, seed + i)); p.push(...pingos(x - w * 0.44, x + w * 0.44, H * 0.96, z + 0.9, seed, 1.5)); sombra(S, x, z, w * 0.5, 0.5);
  return p;
}
// pedras empilhadas, uma por viajante
export const pilha = (x: number, z: number, k: number, seed: number): Geo[] => { const r = rng(seed * 5 + 2); let y = 0; return Array.from({ length: 5 }, (_, i) => { const h = (0.3 - i * 0.035) * k, g = placed(boulder(seed + i, 2, i % 2 ? "#747a86" : "#868c98", "#bcc4ce", null, 0.6, 0.6), [x + (r() - 0.5) * 0.1 * k, y + h * 0.8, z + (r() - 0.5) * 0.1 * k], [(0.6 - i * 0.09) * k, h * 1.25, (0.52 - i * 0.08) * k], r() * 3); y += h * 1.5; return g; }).concat([monte(x, z, 0.27 * k, 0.13 * k, seed + 9, y - 0.03 * k)]); };
export { wall };

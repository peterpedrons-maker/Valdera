import * as THREE from "three";
import { DETAIL } from "./detail";
import { pc, wall } from "./kit";
import { SURF } from "./surface";
import { rng } from "./props";
import { boulder, deadTree, placed, tube } from "./flora";
import { type Site, ball, box, cyl, smooth } from "./village";
import { add, mv, pau, sombra, viga } from "./estrada-marcos";
import { HZ, noCaminho } from "../sim/data/floresta";

// Peças da Floresta Funda: raiz, cova, tronco de setecentos anos, marco de medição, estaca com trapo e corrente. O resto é musgo.
export type Geo = THREE.BufferGeometry;
export type V3 = [number, number, number];
export const CS = "#40301f", CST = "#6c533a", CR = "#7a6450", CRT = "#ab947a", MU = "#52702c", MUT = "#8aae4c", TE = "#4a3524", TET = "#745438", PD = "#66645a", PDT = "#96938a", VM = "#b8382a", VMT = "#e8624a", CORTE = "#c89a5c", CORTET = "#ecca90";
export const chato = (g: Geo, c: string, p: V3, r: V3 = [0, 0, 0], t = c) => pc(g, c, p, { tex: 0, top: t, vary: 0, r });
export const pano = (w: number, h: number, d: number, c: string, p: V3, r: V3 = [0, 0, 0], t = c) => pc(box(w, h, d, Math.min(w, h, d) * 0.3), c, p, { surf: SURF.pano, top: t, r });
export const ferro = (g: Geo, p: V3, r: V3 = [0, 0, 0], c = "#4c4e58", t = "#8a8d98") => pc(g, c, p, { surf: SURF.ferro, top: t, r });
export const livre = (x: number, lz: number, k = 0.8) => !noCaminho(x, lz + HZ, k);
export const mole = (S: Site, p: Geo[], x = 0, lz = 0, ry = 0) => void (add(S, p, x, lz, ry).userData.soft = true);
const curvo = (p: V3[], n = 4): V3[] => { const g = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))], o: V3[] = []; for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; o.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)) as V3); } return o.push(p[p.length - 1]), o; };
// raiz e galho: a linha passa pelos pontos em curva, com nó aqui e ali
export const raiz = (pts: V3[], r0: number, r1 = r0 * 0.3, seed = 1, c = CS, t = CST): Geo => { const q = curvo(pts); return tube(q, q.map((_, i) => (r0 + ((r1 - r0) * i) / (q.length - 1)) * (1 + 0.12 * Math.sin(i * 2.3 + seed))), c, t, 8, 0, DETAIL.bark, seed); };
// almofada de musgo: gomos baixos, um encostado no outro, em três verdes
const VERDES: [string, string][] = [["#33491f", "#54722c"], ["#3a5424", "#617f34"], ["#2c421c", "#4a6828"]];
export const musgo = (x: number, y: number, z: number, k: number, i = 0): Geo => placed(boulder(300 + (Math.abs(Math.round(i)) % 9), k > 0.45 ? 2 : 1, ...VERDES[Math.abs(Math.round(i)) % 3], null, 0.6), [x, y - k * 0.12, z], [k * 1.2, k * 0.55, k * 1.05], i * 1.7);
// copinha de muda: folhas em roda, umas por cima das outras
export const folhinhas = (x: number, y: number, z: number, k: number, i = 0): Geo[] => Array.from({ length: 9 }, (_, j) => { const a = j * 2.4 + i, d = k * (j < 5 ? 0.7 : 0.35), c = (i + j) % 3; return smooth(ball(k * 0.5), ["#2f5a24", "#3f6e2a", "#527c30"][c], [x + Math.cos(a) * d, y + (j < 5 ? 0 : k * 0.4), z + Math.sin(a) * d], [1.3, 0.34, 0.75], ["#4f8034", "#648f3c", "#7a9c44"][c], DETAIL.none, [0, -a, 0.35]); });
// tronco de setecentos anos, cortado pela vista: raiz que abre no chão, casca funda, musgo do lado da sombra e hera
export function gigante(S: Site, x: number, lz: number, R: number, H: number, seed: number, o: { oco?: boolean; c?: string; t?: string } = {}) {
  const r = rng(seed * 31 + 7), p: Geo[] = [], g = new THREE.CylinderGeometry(R * 0.72, R * 1.05, H, 40, 8), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const y = a.getY(i) / H + 0.5, an = Math.atan2(a.getZ(i), a.getX(i)), k = 1 - (1 - Math.abs(Math.sin(an * 7 + y * 2.4 + seed))) ** 2 * 0.17 + Math.sin(an * 3 + seed) * 0.05 + (1 - y) ** 4 * 0.42 * (0.55 + 0.45 * Math.sin(an * 6 + seed)); a.setX(i, a.getX(i) * k), a.setZ(i, a.getZ(i) * k); if (y > 0.98) a.setY(i, a.getY(i) + (Math.sin(an * 5 + seed) * 0.5 + r() * 0.5) * R * 0.34); }
  g.computeVertexNormals(); p.push(pc(g, o.c ?? CS, [0, H / 2, 0], { surf: SURF.casca, top: o.t ?? CST, vary: 0.05 }), chato(cyl(R * 0.66, R * 0.66, 0.1, 18), "#2a1c14", [0, H - R * 0.12, 0]));
  for (let i = 0; i < 8; i++) { const an = i * 0.785 + r() * 0.4, L = R * (1.7 + r() * 0.9); if (o.oco && Math.abs(an - 1.57) < 0.6) continue; p.push(raiz([[Math.cos(an) * R * 0.75, R * 0.9, Math.sin(an) * R * 0.75], [Math.cos(an) * R * 1.3, R * 0.32, Math.sin(an) * R * 1.3], [Math.cos(an + 0.2) * L, -0.08, Math.sin(an + 0.2) * L]], R * 0.3, R * 0.07, i + seed, o.c ?? CS, o.t ?? CST)); }
  for (let i = 0; i < 9; i++) { const an = 1 + r() * 4.6, y = r() * H * 0.7; p.push(musgo(Math.cos(an) * R * 0.98, 0.3 + y, Math.sin(an) * R * 0.98, R * (0.2 + r() * 0.16), i)); }
  // lasca e galho morto na ponta quebrada
  for (let i = 0; i < 7; i++) { const an = i * 0.9 + r(), h = R * (0.4 + r() * 0.9); p.push(pc(new THREE.ConeGeometry(R * 0.17, h, 5), o.c ?? CS, [Math.cos(an) * R * 0.6, H + h * 0.3, Math.sin(an) * R * 0.6], { surf: SURF.casca, top: CORTET, r: [Math.sin(an) * 0.16, an, -Math.cos(an) * 0.16] })); }
  if (H > 4) for (let i = 0; i < 3; i++) { const an = 0.4 + i * 2.1 + r() * 0.6, y = H * (0.62 + r() * 0.28), L = R * (1 + r() * 0.8); p.push(raiz([[Math.cos(an) * R * 0.6, y, Math.sin(an) * R * 0.6], [Math.cos(an) * (R + L * 0.5), y + L * 0.3, Math.sin(an) * (R + L * 0.5)], [Math.cos(an + 0.3) * (R + L), y + L * 0.95, Math.sin(an + 0.3) * (R + L)]], R * 0.17, R * 0.04, i + seed, o.c ?? CS, o.t ?? CST)); }
  if (o.oco) p.push(chato(cyl(R * 0.42, R * 0.5, R * 1.5, 14), "#150e0a", [0, R * 0.72, R * 0.72], [0.06, 0, 0]), raiz([[-R * 0.56, 0, R * 1.12], [-R * 0.5, R * 1.1, R * 1.06], [0, R * 1.62, R * 0.98], [R * 0.5, R * 1.1, R * 1.06], [R * 0.56, 0, R * 1.12]], R * 0.12, R * 0.11, seed));
  add(S, p, x, lz); sombra(S, x, lz, R * 2.2, 0.8);
  for (let i = -Math.ceil(R); i <= R; i++) for (let j = -Math.ceil(R); j <= R; j++) if (Math.hypot(i, j) < R * 1.02) S.block(x + i, lz + j + HZ, 0.5);
}
// a beira de uma cova: terra revirada, raiz arrebentada apontando pra cima e pedra que veio junto
export function beiraCova(S: Site, x: number, lz: number, R: number, seed: number, cheia = 1) {
  const r = rng(seed * 17 + 3), p: Geo[] = [], q: Geo[] = [], n = Math.round(R * 3.2 * cheia);
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + r() * 0.3, d = R * (0.98 + r() * 0.24), X = Math.cos(a) * d, Z = Math.sin(a) * d; if (!livre(x + X, lz + Z, 0.9)) continue; q.push(placed(boulder(seed + (i % 7), 1, i % 2 ? TE : "#54402c", TET, null, 0.8), [X, 0.05, Z], [0.5 + r() * 0.5, 0.26 + r() * 0.26, 0.45 + r() * 0.4], r() * 6)); }
  for (let i = 0; i < Math.round(7 * cheia); i++) { const a = i * 0.9 + r() * 0.5, X = Math.cos(a) * R * 0.92, Z = Math.sin(a) * R * 0.92; if (!livre(x + X, lz + Z, 1.1)) continue; const h = 0.6 + r() * 1.1; p.push(raiz([[X * 0.7, -0.5, Z * 0.7], [X, h * 0.6, Z], [X * 1.12 + (r() - 0.5) * 0.5, h, Z * 1.1], [X * 1.02 + (r() - 0.5), h * 1.25, Z * 0.96]], 0.16 + r() * 0.08, 0.03, i + seed)); }
  mole(S, q, x, lz), add(S, p, x, lz); for (let k = 0; k < 6; k++) S.shade(x + Math.cos(k) * R * 0.32, lz + Math.sin(k) * R * 0.32 + HZ, R * 0.62, 0.42); S.shade(x, lz + HZ, R * 0.6, 0.34);
}
// marco de medição: pedra talhada com o número. `olho` = 0 nenhum, 1 fechado, 2 aberto
export function marco(x: number, z: number, n: number, o: { ry?: number; tomba?: number; olho?: 0 | 1 | 2; k?: number } = {}): Geo[] {
  const k = o.k ?? 1, q: Geo[] = [wall(0.7, 1.15, 0.46, SURF.pedra, PD, PDT, [0, 0.57, 0], 0.08), pc(cyl(0.35, 0.35, 0.44, 16), PD, [0, 1.12, 0], { surf: SURF.pedra, top: PDT, r: [Math.PI / 2, 0, 0] }), musgo(0.1, 1.44, -0.05, 0.2, n), musgo(-0.3, 0.12, 0.1, 0.18, n + 1)];
  for (let i = 0; i < Math.min(5, 1 + (n % 5)); i++) q.push(chato(box(0.05, 0.24, 0.03), "#3a3832", [-0.16 + i * 0.08, 0.5, 0.235], [0, 0, i === 4 ? 1 : 0]));
  if (o.olho === 1) q.push(chato(box(0.3, 0.035, 0.04), "#3a3832", [0, 0.98, 0.236], [0, 0, 0.05]));
  if (o.olho === 2) q.push(smooth(ball(0.17), "#2a2822", [0, 0.98, 0.21], [1, 0.8, 0.4]), smooth(ball(0.13), "#e8a81e", [0, 0.98, 0.22], [1, 0.7, 0.6], "#ffd860"), chato(ball(0.05), "#2a1a08", [0, 0.98, 0.295], [0, 0, 0]));
  return mv(q.map((g) => g.scale(k, k, k)), x, z, o.ry ?? 0, 0, o.tomba ?? 0);
}
// estaca de medir, com a faixa vermelha e o trapo
export const estaca = (x: number, z: number, h = 1.5, ry = 0, tomba = 0): Geo[] => mv([pau([0, h / 2, 0], h, 0.05, [0, 0, 0], "#a8885a", "#d8bc88"), chato(cyl(0.062, 0.062, 0.2, 8), VM, [0, h - 0.14, 0], [0, 0, 0], VMT), pano(0.42, 0.24, 0.02, VM, [0.23, h - 0.28, 0], [0, 0, -0.1], VMT)], x, z, ry, 0, 0, tomba);
// corrente de agrimensor esticada entre dois pontos
export const corrente = (a: V3, b: V3, cai = 0.25): Geo => tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - cai, (a[2] + b[2]) / 2], b], [0.03, 0.03, 0.03], "#6a6c76", "#a8abb8", 5, 0, DETAIL.none, 1);
// tripé de mirar, com a luneta de latão
export const tripe = (x: number, z: number, ry: number): Geo[] => mv([...[0, 1, 2].map((i) => tube([[Math.cos(i * 2.09) * 0.55, 0, Math.sin(i * 2.09) * 0.55], [0, 1.25, 0]], [0.04, 0.035], "#7a5636", "#b08858", 6)), chato(cyl(0.12, 0.12, 0.06, 12), "#b8903a", [0, 1.28, 0], [0, 0, 0], "#f0cc6a"), smooth(cyl(0.07, 0.09, 0.62, 12), "#a87a2a", [0, 1.42, 0.05], 1, "#f0cc6a", DETAIL.metal, [1.5, 0, 0]), chato(cyl(0.085, 0.085, 0.03, 12), "#bfe4f0", [0, 1.4, 0.38], [1.5, 0, 0])], x, z, ry);
// folha de mapa aberta em mesa ou pregada
export const mapa = (x: number, y: number, z: number, w: number, d: number, ry = 0, seed = 1): Geo[] => { const r = rng(seed * 5 + 1); return mv([chato(box(w, 0.02, d), "#d8c79c", [0, y, 0], [0, 0, 0], "#f2e6c4"), ...Array.from({ length: 7 }, (_, i) => chato(box(w * (0.2 + r() * 0.4), 0.012, 0.03), i % 3 ? "#7a6a4a" : "#b8382a", [(r() - 0.5) * w * 0.5, y + 0.013, (r() - 0.5) * d * 0.8], [0, r() * 3, 0])), chato(cyl(0.05, 0.05, 0.02, 8), "#b8382a", [w * 0.2, y + 0.02, d * 0.1])], x, z, ry); };
// tronco deitado: comprido, com musgo em cima e a raiz virada pra cima numa ponta
export function deitado(S: Site, x: number, lz: number, L: number, R: number, ry: number, seed: number) {
  const r = rng(seed * 13 + 1), q: Geo[] = [], g = new THREE.CylinderGeometry(R * 0.82, R, L, 16, 8), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const an = Math.atan2(a.getZ(i), a.getX(i)), k = 1 + Math.sin(an * 7 + seed) * 0.05; a.setX(i, a.getX(i) * k), a.setZ(i, a.getZ(i) * k); }
  g.computeVertexNormals(); q.push(pc(g, CS, [0, R * 0.86, 0], { surf: SURF.casca, top: CST, r: [0, 0, Math.PI / 2] }), chato(cyl(R * 0.62, R * 0.62, 0.05, 16), "#1c130d", [-L / 2 - 0.01, R * 0.86, 0], [0, 0, Math.PI / 2]));
  for (let i = 0; i < L * 1.6; i++) q.push(musgo((r() - 0.5) * L * 0.94, R * 1.72, (r() - 0.5) * R * 0.9, R * (0.26 + r() * 0.2), i));
  for (let i = 0; i < 9; i++) { const an = i * 0.7, d = R * (1.3 + r() * 0.8); q.push(raiz([[L / 2 - 0.3, R * 0.9 + Math.sin(an) * R * 0.4, Math.cos(an) * R * 0.4], [L / 2 + 0.5, R * 0.95 + Math.sin(an) * d * 0.8, Math.cos(an) * d * 0.8], [L / 2 + 0.3 + r() * 0.6, Math.max(0.05, R + Math.sin(an) * d * 1.3), Math.cos(an) * d * 1.25]], R * 0.24, R * 0.05, i + seed)); }
  add(S, q, x, lz, ry); const c = Math.cos(ry), s = Math.sin(ry);
  for (let i = -L / 2; i <= L / 2 + 0.6; i += 0.9) for (const w of R > 1.2 ? [-0.6, 0.6] : [0]) S.block(Math.round(x + c * i + s * w), Math.round(lz - s * i + c * w) + HZ, 0.5), i % 2 < 1 && sombra(S, x + c * i, lz - s * i, R * 1.4, 0.75);
}
// lampião pequeno de latão num gancho de ferro: o vidro é verde, que árvore não estranha
export function lampada(S: Site, x: number, lz: number, ry = 0) {
  add(S, mv([pau([0, 1.15, 0], 2.3, 0.065, [0, 0, 0], "#6a5238", "#9a7c54"), ferro(box(0.5, 0.05, 0.05), [0.22, 2.2, 0]), ferro(cyl(0.05, 0.15, 0.12, 8), [0.42, 2.08, 0], [0, 0, 0], "#a87a2a", "#f0cc6a"), chato(cyl(0.11, 0.11, 0.24, 10), "#c8e87a", [0.42, 1.9, 0], [0, 0, 0], "#f4ffb8"), ferro(cyl(0.14, 0.12, 0.06, 8), [0.42, 1.76, 0], [0, 0, 0], "#a87a2a", "#f0cc6a")], 0, 0, ry), x, lz);
  S.lamps.push([x + 0.42 * Math.cos(ry), 1.95, lz + HZ - 0.42 * Math.sin(ry)]), sombra(S, x, lz, 0.6);
}
export const seco = (x: number, z: number, k: number, s: number) => placed(deadTree(1 + (s % 3)), [x, 0, z], k, s);
void viga;

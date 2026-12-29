import * as THREE from "three";
import { DETAIL } from "./detail";
import { drum, lantern, pc } from "./kit";
import { SURF } from "./surface";
import { rng } from "./props";
import { boulder, deadTree, placed } from "./flora";
import { type Site, ball, box, cyl, lathe, smooth } from "./village";
import { add, mv, pau, sombra, viga } from "./estrada-marcos";
import { type Geo, type V3, chato, corda, ferro, pano, tube } from "./salinas-pecas";
import { KZ, noCaminho } from "../sim/data/garganta";

// Peças da Garganta dos Saqueadores: arenito em camada, tenda, toldo, poço tampado, jarra e tapete. A pedra é vermelha e o resto é pano: neste
// lugar ninguém constrói, só arma e desarma. Turquesa é sempre água, ou promessa dela.
export const RO = "#86503c", ROT = "#c48c6c", RE = "#6e4030", RET = "#a4705a", AR = "#aa845c", ART = "#dcbe94", MD = "#65452c", MDT = "#9a7249", MV = "#4c3424", MVT = "#7c5c40", VM = "#96281f", VMT = "#d0523c", TQ = "#1c6470", TQT = "#4cacb4", OC = "#bd7c26", OCT = "#f0be5c", CR = "#c0a67c", CRT = "#f0e0bc", BZ = "#8a6428", BZT = "#dca84e", BA = "#a8603a", BAT = "#d8915e", OS = "#cdbb98", OST = "#f6ecd4";
export { type Geo, type V3, chato, corda, ferro, pano, tube };
export const livre = (x: number, lz: number, k = 0.8) => !noCaminho(x, lz + KZ, k);
export const mole = (S: Site, p: Geo[], x = 0, lz = 0, ry = 0) => void (p.length && (add(S, p, x, lz, ry).userData.soft = true));
export const fecha = (S: Site, x: number, lz: number, w: number, d: number, ry = 0) => { const c = Math.cos(ry), s = Math.sin(ry); for (let i = -w / 2; i <= w / 2 + 0.01; i += 0.7) for (let j = -d / 2; j <= d / 2 + 0.01; j += 0.7) S.block(x + i * c + j * s, lz - i * s + j * c + KZ, 0.45); };
export const velha = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], s = 1) => viga(w, h, d, p, r, s % 3 ? MD : MV, s % 3 ? MDT : MVT, s);
export const estaca = (p: V3, h: number, r = 0.09, rot: V3 = [0, 0, 0]) => pau(p, h, r, rot, MV, MVT);
export const rocha = (x: number, y: number, z: number, s: V3 | number, seed: number): Geo => placed(boulder(seed, 2, seed % 3 ? RO : RE, seed % 3 ? ROT : RET, null, 0.8), [x, y, z], s, seed);
export const pedra = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0]): Geo => pc(box(w, h, d, 0.08), RO, p, { surf: SURF.cantaria, top: ROT, r });
export const duna = (x: number, z: number, R: number, H: number, seed: number, y = 0): Geo => placed(boulder(seed, 2, AR, ART, null, 0.4), [x, y + H * 0.05, z], [R, H, R * 0.7], seed % 2 ? 0.3 : -0.2);

// AGULHA: arenito em camada, uma faixa clara e outra escura, comida pelo vento na cintura
export function agulha(S: Site | null, x: number, z: number, R: number, H: number, seed: number, y0 = 0): Geo[] {
  const r = rng(seed * 7 + 3), n = Math.max(4, Math.round(H / 0.62)), p: Geo[] = [];
  let dx = 0, dz = 0;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), k = R * (1.1 - 0.42 * Math.sin(Math.min(1, t * 1.35) * Math.PI) - 0.12 * t + (r() - 0.5) * 0.14), h = (H / n) * 0.62;
    dx += (r() - 0.5) * R * 0.1, dz += (r() - 0.5) * R * 0.08;
    p.push(placed(boulder(seed + (i % 5), 2, i % 3 === 1 ? RE : RO, i % 3 === 1 ? RET : i % 3 ? ROT : "#d8a888", null, 0.55), [x + dx, y0 + (H * (i + 0.45)) / n, z + dz], [k, h, k * 0.88], r() * 6));
  }
  if (S) S.block(x, z + KZ, Math.max(0.5, R * 0.95)), sombra(S, x, z, R * 1.5, 0.75);
  return p;
}
// ARCO de pedra: dois pés de agulha e a ponte em camada por cima; `parte` tira o meio
export function arco(S: Site, x: number, z: number, W: number, H: number, seed: number, parte = false): Geo[] {
  const p: Geo[] = [...agulha(S, x - W / 2, z, 1.9, H * 0.78, seed), ...agulha(S, x + W / 2, z, 1.7, H * 0.72, seed + 3)], n = Math.round(W / 0.95);
  for (let i = 0; i <= n; i++) { const t = i / n, a = Math.PI * t; if (parte && t > 0.42 && t < 0.68) continue; p.push(placed(boulder(seed + i, 2, i % 3 ? RO : RE, i % 3 ? ROT : RET, null, 0.6), [x - Math.cos(a) * W * 0.5, H * (0.68 + 0.32 * Math.sin(a)), z], [1.05, 0.72 + 0.25 * Math.sin(i * 1.7), 1.35], i)); }
  for (const s of [-1, 1]) for (const d of [-1, 1]) S.block(x + (s * W) / 2 + d * 0.9, z + KZ, 0.9);
  sombra(S, x, z + 1, W * 0.4, 0.5);
  return p;
}
// TENDA: pau no meio, pano esticado em gomos de duas cores, saia baixa e a boca aberta pro sul
export function tenda(S: Site, x: number, z: number, R: number, H: number, ry: number, a: [string, string], b: [string, string], o: { abre?: number; topo?: [string, string]; rasga?: number } = {}) {
  const n = 14, abre = o.abre ?? 1, p: Geo[] = [], beira = H * 0.46;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2 + Math.PI / 2 + Math.PI / n, a1 = a0 + (Math.PI * 2) / n, boca = i < abre || i >= n - abre, [c, t] = i % 2 ? b : a, fura = o.rasga && (i * 7) % 5 < o.rasga;
    const V = (an: number, r: number, y: number): V3 => [Math.cos(an) * r, y, Math.sin(an) * r];
    const gomo = (q: V3[], l: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(q.flat(), 3)); g.setIndex([...l, ...l.slice().reverse()]); const h = g.toNonIndexed(); h.computeVertexNormals(); h.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((h.attributes.position.count) * 2), 2)); return h; };
    const m = (a0 + a1) / 2;
    if (!fura) p.push(pc(gomo([[0, H, 0], V(a0, R * 0.42, H * 0.74), V(a1, R * 0.42, H * 0.74), V(a0, R * 1.02, beira), V(a1, R * 1.02, beira), V(m, R * 0.72, H * 0.555)], [0, 2, 1, 1, 2, 5, 1, 5, 3, 2, 4, 5, 3, 5, 4]), c, [0, 0, 0], { surf: SURF.pano, top: t }));
    p.push(pc(box(R * 0.44, 0.34, 0.04, 0.012), b[0], [Math.cos(m) * R * 1.01, beira - 0.15, Math.sin(m) * R * 1.01], { surf: SURF.pano, top: b[1], r: [0, -m + Math.PI / 2, 0] }));
    if (!boca) p.push(pc(box(R * 0.455, beira, 0.05, 0.015), i % 2 ? CR : a[0], [Math.cos(m) * R * 0.98, beira / 2, Math.sin(m) * R * 0.98], { surf: SURF.pano, top: i % 2 ? CRT : a[1], r: [0, -m + Math.PI / 2, 0] }));
    if (i % 2 === 0) { const e = V(a0, R * 1.4, 0.06); p.push(corda(V(a0, R, beira), e, 0.02), estaca([e[0], 0.14, e[2]], 0.4, 0.045, [0, 0, 0.3])); }
  }
  p.push(pau([0, H / 2 + 0.2, 0], H + 0.5, 0.09, [0, 0, 0], MD, MDT), smooth(ball(0.15), BZ, [0, H + 0.5, 0], 1, BZT, DETAIL.none), pano(0.03, 0.34, 0.8, (o.topo ?? b)[0], [0, H + 0.24, 0.42], [0, 0.2, 0.05], (o.topo ?? b)[1]));
  add(S, p, x, z, ry);
  const c = Math.cos(ry), s = Math.sin(ry);
  for (let i = 0; i < 26; i++) { const an = (i / 26) * Math.PI * 2, X = Math.cos(an) * R, Z = Math.sin(an) * R; if (Math.abs(an - Math.PI / 2) < (abre * Math.PI * 2) / n + 0.05) continue; S.block(x + X * c + Z * s, z - X * s + Z * c + KZ, 0.5); }
  sombra(S, x, z, R * 1.1, 0.5);
}
// TOLDO de feira: quatro paus e um pano que faz barriga
export function toldo(S: Site, x: number, z: number, w: number, d: number, ry: number, a: [string, string], b: [string, string], h = 2.5, rasga = false): void {
  const p: Geo[] = [], n = Math.max(4, Math.round(w / 0.55));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.push(estaca([(sx * w) / 2, (h + (sz < 0 ? 0.5 : 0)) / 2, (sz * d) / 2], h + (sz < 0 ? 0.5 : 0), 0.07));
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, X = (u - 0.5) * w, y = h + 0.22 - 0.3 * Math.sin(u * Math.PI), [c, t] = i % 2 ? b : a; if (rasga && (i * 5) % 7 < 2) continue; p.push(pano(w / n + 0.015, 0.05, d * (rasga && i % 3 === 0 ? 0.6 : 1) + 0.1, c, [X, y, 0], [Math.atan2(0.5, d), 0, (0.5 - u) * -0.36], t), pano(w / n + 0.01, 0.26, 0.04, c, [X, y - 0.36 + (i % 2) * 0.03, d / 2 + 0.05], [0, 0, 0], t)); }
  add(S, p, x, z, ry); const c = Math.cos(ry), s = Math.sin(ry); for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.block(x + (sx * w * c) / 2 + (sz * d * s) / 2, z - (sx * w * s) / 2 + (sz * d * c) / 2 + KZ, 0.35);
  sombra(S, x, z, Math.max(w, d) * 0.6, 0.55);
}
export const jarra = (x: number, z: number, k = 1, s = 0, y = 0, tomba = 0): Geo => smooth(lathe([[0.001, 0], [0.17 * k, 0.01], [0.3 * k, 0.26 * k], [0.29 * k, 0.46 * k], [0.13 * k, 0.66 * k], [0.12 * k, 0.76 * k], [0.18 * k, 0.82 * k], [0.13 * k, 0.8 * k], [0.001, 0.6 * k]], 14), s % 3 === 1 ? TQ : s % 3 ? BA : "#8a5236", [x, y + tomba * 0.2 * k, z], 1, s % 3 === 1 ? TQT : s % 3 ? BAT : "#c08058", DETAIL.none, [tomba * 1.4, s, 0]);
export const jarras = (S: Site | null, x: number, z: number, n: number, seed = 1): Geo[] => Array.from({ length: n }, (_, i) => { const X = x + (i % 3) * 0.62 - 0.6, Z = z + Math.floor(i / 3) * 0.55 + (i % 2) * 0.12; if (S && !(i % 2)) S.block(X, Z + KZ, 0.35); return jarra(X, Z, 0.8 + ((i * 7 + seed) % 5) * 0.1, i + seed); });
export const tapete = (x: number, z: number, w: number, d: number, ry: number, a: string, b: string, y = 0.03): Geo[] => mv([chato(box(w, 0.03, d), a, [0, y, 0]), chato(box(w * 0.86, 0.032, d * 0.8), b, [0, y + 0.004, 0]), chato(box(w * 0.74, 0.034, d * 0.62), a, [0, y + 0.008, 0]), ...[-0.24, 0, 0.24].map((t) => chato(box(d * 0.26, 0.036, d * 0.26), b, [w * t, y + 0.012, 0], [0, Math.PI / 4, 0])), ...[-1, 1].flatMap((s) => Array.from({ length: 6 }, (_, i) => chato(box(0.14, 0.02, 0.03), CRT, [s * (w / 2 + 0.05), y, (i / 5 - 0.5) * d * 0.9])))], x, z, ry);
// POÇO dos quatro irmãos: boca larga de pedra. Tampado, leva a laje com o lacre da Coroa, corrente em cruz e a marca do dono na mureta
export function pocao(S: Site, x: number, z: number, cor: [string, string], tampa = true, k = 1): Geo[] {
  const p: Geo[] = [drum(2.0 * k, 1.85 * k, 0.86, 18, SURF.pedra, RE, RET, [x, 0, z], 2), drum(2.12 * k, 2.06 * k, 0.2, 18, SURF.cantaria, RO, ROT, [x, 0.82, z])];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; p.push(chato(box(0.42, 0.42, 0.05), i % 2 ? cor[0] : CR, [x + Math.sin(a) * 1.96 * k, 0.46, z + Math.cos(a) * 1.96 * k], [0, a, 0], i % 2 ? cor[1] : CRT)); }
  if (tampa) p.push(pc(cyl(1.75 * k, 1.85 * k, 0.34, 18), "#6e6a70", [x, 1.16, z], { surf: SURF.pedra, top: "#a4a0a6" }), ...[0.6, -0.9].map((a) => mv([ferro(box(3.9 * k, 0.09, 0.16), [0, 1.36, 0], [0, 0, 0])], x, z, a)).flat(), pc(cyl(0.5, 0.56, 0.12, 14), "#8a1f1c", [x, 1.42, z], { tex: 0, top: "#d84a3a" }), pc(cyl(0.3, 0.3, 0.04, 10), "#b8322a", [x, 1.5, z], { tex: 0, top: "#f07a5a" }));
  else p.push(chato(cyl(1.62 * k, 1.62 * k, 0.05, 20), "#2a7c88", [x, 0.74, z], [0, 0, 0], "#6ccad0"));
  for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.8, 0.8], [-0.8, 0.8], [0.8, -0.8], [-0.8, -0.8]]) S.block(x + a * 1.4 * k, z + b * 1.4 * k + KZ, 0.7);
  sombra(S, x, z, 2.6 * k, 0.7);
  return p;
}
// cavalete de tirar água: dois paus, travessa e roldana, corda e balde
export const cavalete = (x: number, z: number, H = 3): Geo[] => [...[-1, 1].flatMap((s) => [estaca([x + s * 1.9, H / 2, z - 0.4], H + 0.1, 0.11, [0.14, 0, s * 0.1]), estaca([x + s * 1.9, H / 2, z + 0.4], H + 0.1, 0.11, [-0.14, 0, s * 0.1])]), velha(4.4, 0.18, 0.18, [x, H, z]), ferro(new THREE.TorusGeometry(0.26, 0.07, 6, 14), [x, H - 0.34, z]), corda([x + 0.24, H - 0.3, z], [x + 0.24, 1.5, z], 0), pc(cyl(0.24, 0.19, 0.36, 12), MD, [x + 0.24, 1.34, z], { surf: SURF.madeira, top: MDT })];
export const costela = (x: number, z: number, h: number, abre: number, seed: number): Geo[] => [-1, 1].map((s) => tube([[x + s * 0.12, 0.5, z], [x + s * abre, h * 0.42, z + 0.1], [x + s * abre * 1.02, h * 0.78, z + 0.24], [x + s * abre * 0.5, h, z + 0.4 + (seed % 3) * 0.06]], [0.19, 0.17, 0.12, 0.04], OS, OST, 7));
export function caveira(x: number, y: number, z: number, k: number, ry: number): Geo[] { return mv([smooth(ball(0.42), OS, [0, 0.4, 0], [1, 0.8, 1.1], OST, DETAIL.none), smooth(ball(0.26), OS, [0, 0.26, 0.5], [0.9, 0.7, 1.5], OST, DETAIL.none), ...[-1, 1].flatMap((s) => [smooth(ball(0.1), "#3a2418", [s * 0.2, 0.42, 0.34], 1, "#4a3020", DETAIL.none), tube([[s * 0.32, 0.56, -0.05], [s * 0.8, 0.72, -0.1], [s * 1.08, 1.1, 0.1]], [0.13, 0.1, 0.02], OS, OST, 6)])], x, z, ry, 0, y).map((g) => g.scale(1, 1, 1)).map((g) => (k === 1 ? g : g.translate(-x, -y, -z).scale(k, k, k).translate(x, y, z))); }
// ESTANDARTE do Khaled: quatro lâminas em leque sobre pano vermelho, com a borda turquesa
export const estandarte = (x: number, z: number, ry = 0, h = 4.4): Geo[] => mv([estaca([0, h / 2, 0], h, 0.08), velha(1.3, 0.09, 0.09, [0, h - 0.24, 0]), pano(1.14, 1.9, 0.05, VM, [0, h - 1.28, 0.05], [0.03, 0, 0], VMT), pano(1.14, 0.18, 0.06, TQ, [0, h - 2.2, 0.06], [0.03, 0, 0], TQT), ...[-0.6, -0.2, 0.2, 0.6].map((a) => chato(box(0.08, 0.8, 0.03), OC, [Math.sin(a) * 0.4, h - 1.42 + Math.cos(a) * 0.4, 0.1], [0, 0, -a], OCT)), smooth(ball(0.13), BZ, [0, h + 0.1, 0], 1, BZT, DETAIL.none)], x, z, ry);
// CACTO de braço e PALMA baixa; TAMAREIRA junto de água
export const cacto = (x: number, z: number, k: number, s: number): Geo[] => mv([smooth(cyl(0.24, 0.27, 2.1, 10), "#4c6a3a", [0, 1.05, 0], 1, "#8caa62", DETAIL.none), smooth(ball(0.24), "#4c6a3a", [0, 2.1, 0], 1, "#9aba6c", DETAIL.none), ...[-1, 1].filter((q) => s % 3 || q > 0).flatMap((q) => [tube([[q * 0.18, 0.9 + (q > 0 ? 0.3 : 0), 0], [q * 0.62, 0.96 + (q > 0 ? 0.3 : 0), 0], [q * 0.68, 1.4 + (q > 0 ? 0.34 : 0), 0], [q * 0.67, 1.9 + (q > 0 ? 0.2 : 0), 0]], [0.13, 0.16, 0.16, 0.1], "#4c6a3a", "#8caa62", 8)]), ...[0, 1, 2].map((i) => smooth(ball(0.08), "#c83a5a", [Math.sin(i * 2) * 0.12, 2.34, Math.cos(i * 2) * 0.12], 1, "#ff9ab0", DETAIL.none))], x, z, s).map((g) => g.translate(-x, 0, -z).scale(k, k, k).translate(x, 0, z));
export function tamareira(S: Site, x: number, z: number, k: number, seed: number) {
  const r = rng(seed), p: Geo[] = [], tx = (r() - 0.5) * 1.2, H = 4.6 * k;
  const em = (t: number): V3 => [tx * t * t, H * t, 0.2 * t * t];
  for (let i = 0; i < 9; i++) { const [a, y, b] = em((i + 0.5) / 9); p.push(pc(new THREE.CylinderGeometry(0.17 * k * (1.25 - i * 0.05), 0.14 * k * (1.25 - i * 0.05), H / 8.4, 9), i % 2 ? "#6e4e34" : "#7c5a3c", [a, y, b], { surf: SURF.casca, top: "#b08a5e", r: [0, i, -tx * 0.06] })); }
  const [cx, cy, cz] = em(1);
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, up = i < 5 ? 0.9 : 0.35, L = (1.7 + r() * 0.5) * k, pts = [0, 0.33, 0.66, 1].map((t): V3 => [cx + Math.sin(a) * L * t, cy + 0.1 + up * Math.sin(t * 2.5) * 0.9 * k - t * t * 1.25 * k, cz + Math.cos(a) * L * t]);
    p.push(tube(pts, [0.04, 0.034, 0.02, 0.006], "#5c6a2c", "#8c9c46", 5));
    // folha: fita larga que desce do talo dos dois lados, mais curta no pé e na ponta, com a beira rasgada
    for (const s of [-1, 1]) {
      const n = 12, q: number[] = [], P = (t: number): V3 => { const u = Math.min(2.999, t * 3), k = Math.floor(u), f = u - k, A = pts[k], B = pts[k + 1]; return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f]; };
      for (let j = 0; j < n; j++) {
        const t0 = j / n, t1 = (j + 0.86) / n, a0 = P(t0), a1 = P(t1), w = (0.2 + 0.42 * Math.sin(Math.min(1, t0 * 1.15 + 0.12) * Math.PI)) * k, ox = Math.sin(a + s * 1.25) * w, oz = Math.cos(a + s * 1.25) * w, m = P(Math.min(1, t1 + 0.07));
        q.push(...a0, ...a1, m[0] + ox, m[1] - w * 0.62, m[2] + oz, ...a1, ...a0, m[0] + ox, m[1] - w * 0.62, m[2] + oz);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(q, 3)), g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((q.length / 3) * 2), 2)), g.computeVertexNormals();
      const nr = g.attributes.normal as THREE.BufferAttribute; for (let v = 0; v < nr.count; v++) nr.setXYZ(v, nr.getX(v) * 0.4, 1, nr.getZ(v) * 0.4);
      p.push(chato(g, i % 2 ? "#4a5e30" : "#56693a", [0, 0, 0], [0, 0, 0], i % 2 ? "#7c9250" : "#8a9c58"));
    }
  }
  for (let i = 0; i < 7; i++) p.push(smooth(ball(0.1 * k), "#8a3a1c", [cx + Math.sin(i * 1.9) * 0.26 * k, cy - 0.16 * k - (i % 3) * 0.12 * k, cz + Math.cos(i * 1.9) * 0.26 * k], 1, "#d87a3c", DETAIL.none));
  add(S, p, x, z); S.block(x, z + KZ, 0.4), sombra(S, x, z, 1.8 * k, 0.6);
}
export const seca = (x: number, z: number, k: number, s: number) => placed(deadTree(1 + (s % 3)), [x, 0, z], k, s);
export function lampada(S: Site, x: number, z: number, ry = 0) { const c = Math.cos(ry), s = Math.sin(ry); add(S, [estaca([0, 1.2, 0], 2.5, 0.07), velha(0.6, 0.07, 0.07, [0.24, 2.3, 0]), ...lantern(0.48, 1.8, 0)], x, z, ry); S.lamps.push([x + 0.48 * c, 2, z - 0.48 * s + KZ]), S.block(x, z + KZ, 0.3); }
// cerca de osso e pau, meio torta
export const cercado = (S: Site, a: [number, number], b: [number, number], seed: number): Geo[] => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.3)), p: Geo[] = [], r = rng(seed), P = (i: number): V3 => [a[0] + ((b[0] - a[0]) * i) / n, 1 + r() * 0.2, a[1] + ((b[1] - a[1]) * i) / n]; let u = P(0); for (let i = 0; i <= n; i++) { const v = P(i); if (livre(v[0], v[2], 0.9)) { p.push(i % 3 ? estaca([v[0], 0.65, v[2]], 1.4, 0.08, [0, 0, (r() - 0.5) * 0.2]) : tube([[v[0], 0, v[2]], [v[0] + 0.1, 0.8, v[2]], [v[0] - 0.05, 1.6, v[2]]], [0.11, 0.09, 0.03], OS, OST, 6)), S.block(v[0], v[2] + KZ, 0.5); if (i && livre(u[0], u[2], 0.9)) p.push(corda([u[0], 1.05, u[2]], [v[0], 1.05, v[2]], 0.08), corda([u[0], 0.6, u[2]], [v[0], 0.6, v[2]], 0.06)), S.block((u[0] + v[0]) / 2, (u[2] + v[2]) / 2 + KZ, 0.5); } u = v; } return p; };

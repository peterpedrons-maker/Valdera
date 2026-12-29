import * as THREE from "three";
import { DETAIL } from "./detail";
import { drum, lantern, pc, wall } from "./kit";
import { SURF } from "./surface";
import { rng } from "./props";
import { boulder, deadTree, placed, tube as tubeCasca } from "./flora";
import { type Site, ball, box, cyl, lathe, smooth } from "./village";
import { add, mv, pau, sombra, viga } from "./estrada-marcos";
import { casco, rede } from "./brejo-marcos";
import type { WorldBuild } from "./world";
import { SZ, noCaminho } from "../sim/data/salinas";

// Peças das Salinas Mortas: casco no seco, cais por cima de nada, monte de sal, cristal, âncora e gente que virou sal. Madeira aqui é
// cinza, de tanto sol; o que tem cor foi pintado por alguém que ainda espera o mar.
export type Geo = THREE.BufferGeometry;
export type V3 = [number, number, number];
export const MD = "#6c6054", MDT = "#a39684", MV = "#544a42", MVT = "#857a6c", SA = "#d8ccca", SAT = "#fbf5f0", RS = "#c898a8", RST = "#f4d4dc", FE = "#4a4e5a", FET = "#828896", CO = "#b89a68", COT = "#e4cc98", AZ = "#3a6a88", AZT = "#6aa2bc", VR = "#a84a38", VRT = "#d87a5c", LAT = "#b08430", LATT = "#f0cc6a";
export const chato = (g: Geo, c: string, p: V3, r: V3 = [0, 0, 0], t = c) => pc(g, c, p, { tex: 0, top: t, vary: 0, r });
export const pano = (w: number, h: number, d: number, c: string, p: V3, r: V3 = [0, 0, 0], t = c) => pc(box(w, h, d, Math.min(w, h, d) * 0.3), c, p, { surf: SURF.pano, top: t, r });
export const ferro = (g: Geo, p: V3, r: V3 = [0, 0, 0], c = FE, t = FET) => pc(g, c, p, { surf: SURF.ferro, top: t, r });
export const velha = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], s = 1) => viga(w, h, d, p, r, s % 3 ? MD : MV, s % 3 ? MDT : MVT, s);
export const estaca = (p: V3, h: number, r = 0.09, rot: V3 = [0, 0, 0]) => pau(p, h, r, rot, MV, MVT);
export const livre = (x: number, lz: number, k = 0.8) => !noCaminho(x, lz + SZ, k);
export const mole = (S: Site, p: Geo[], x = 0, lz = 0, ry = 0) => void (p.length && (add(S, p, x, lz, ry).userData.soft = true));
export const fecha = (S: Site, x: number, lz: number, w: number, d: number, ry = 0) => { const c = Math.cos(ry), s = Math.sin(ry); for (let i = -w / 2; i <= w / 2 + 0.01; i += 0.7) for (let j = -d / 2; j <= d / 2 + 0.01; j += 0.7) S.block(x + i * c + j * s, lz - i * s + j * c + SZ, 0.45); };
export const corda = (a: V3, b: V3, cai = 0.25, r = 0.032): Geo => tube([a, [(a[0] * 2 + b[0]) / 3, (a[1] * 2 + b[1]) / 3 - cai * 0.9, (a[2] * 2 + b[2]) / 3], [(a[0] + b[0] * 2) / 3, (a[1] + b[1] * 2) / 3 - cai * 0.9, (a[2] + b[2] * 2) / 3], b], [r, r, r, r], CO, COT, 5, 0, DETAIL.none, 1);

// o tubo de tronco (flora.ts) tem a face virada pra dentro, que em casca escura não se nota e em osso e cristal deixa tudo cinza: aqui ela vira
export function tube(...a: Parameters<typeof tubeCasca>): Geo {
  const g = tubeCasca(...a);
  for (const q of Object.values(g.attributes) as THREE.BufferAttribute[]) { const n = q.itemSize, v = q.array; for (let i = 0; i + n * 3 <= v.length; i += n * 3) for (let k = 0; k < n; k++) { const t = v[i + n + k]; (v[i + n + k] = v[i + n * 2 + k]), (v[i + n * 2 + k] = t); } }
  return g;
}

// ---- sal
// cacho de cristal: prisma de seis lados com a ponta lapidada, um alto no meio e os outros deitando pra fora
export function cristal(x: number, z: number, h: number, seed: number, o: { n?: number; c?: string; t?: string; y?: number; abre?: number } = {}): Geo[] {
  const r = rng(seed * 17 + 5), q: Geo[] = [], c = o.c ?? SA, t = o.t ?? SAT, n = o.n ?? 6;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r(), k = i ? 0.36 + r() * 0.4 : 1, H = h * k, R = h * (0.13 - 0.004 * n) * (0.6 + k * 0.5), d = i ? h * (0.12 + r() * 0.16) : 0, w = (i ? 0.28 + r() * 0.42 : 0.05) * (o.abre ?? 1), rot: V3 = [Math.sin(a) * w, a, -Math.cos(a) * w], cc = i % 3 === 1 ? RS : c, tt = i % 3 === 1 ? RST : t;
    const e = new THREE.Euler(rot[0], 0, rot[2]), sobe = (y: number): V3 => { const v = new THREE.Vector3(0, y, 0).applyEuler(e); return [x + Math.cos(a) * d + v.x, (o.y ?? 0) - 0.08 + v.y, z + Math.sin(a) * d + v.z]; };
    q.push(pc(new THREE.CylinderGeometry(R, R * 0.82, H * 0.72, 6, 1), cc, sobe(H * 0.36), { tex: 0, top: tt, vary: 0.05, r: [rot[0], 0, rot[2]] }), pc(new THREE.ConeGeometry(R, H * 0.28, 6), tt, sobe(H * 0.86), { tex: 0, top: "#ffffff", vary: 0.03, r: [rot[0], 0, rot[2]] }));
  }
  return q;
}
// monte de sal rapado: cone liso, com a pazada marcada e o sal que escorregou na barra
export function monte(S: Site | null, x: number, z: number, R: number, H: number, seed: number, rosa = false): Geo[] {
  const r = rng(seed * 7 + 3), pos: [number, number][] = [[R * 1.1, -0.1], [R * 0.94, H * 0.1], [R * 0.62, H * 0.46], [R * 0.26, H * 0.88], [R * 0.1, H * 0.98], [0.001, H]], g = new THREE.LatheGeometry(pos.map((q) => new THREE.Vector2(...q)), 26), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const an = Math.atan2(a.getZ(i), a.getX(i)), y = a.getY(i) / H, k = 1 + (0.07 * Math.sin(an * 3 + seed) + 0.05 * Math.sin(an * 7 + y * 5 + seed)) * (1 - y); a.setX(i, a.getX(i) * k), a.setZ(i, a.getZ(i) * k * 0.9); }
  g.computeVertexNormals(); const p: Geo[] = [smooth(g, rosa ? RS : SA, [x, -0.05, z], 1, rosa ? RST : SAT, DETAIL.plaster)];
  for (let i = 0; i < R * 4; i++) { const an = r() * 6.28, d = R * (0.96 + r() * 0.3); p.push(placed(boulder(seed + (i % 5), 1, SA, SAT, null, 0.7), [x + Math.cos(an) * d, 0, z + Math.sin(an) * d * 0.9], 0.14 + r() * 0.18, r() * 6)); }
  if (S) { sombra(S, x, z, R * 1.35, 0.5); const n = Math.ceil(R * 0.72); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (Math.hypot(i, j) < R * 0.76) S.block(x + i, z + j + SZ, 0.5); }
  return p;
}
export const rocha = (x: number, y: number, z: number, s: V3 | number, seed: number, rosa = false): Geo => placed(boulder(seed, 2, rosa ? "#a87e8a" : "#b4a6a4", rosa ? "#ecc4cc" : "#f2e8e2", null, 0.8), [x, y, z], s, seed);
// gente que virou sal andando: corpo de manto, cabeça baixa, e a mão que levava alguma coisa
export function estatua(S: Site | null, x: number, z: number, ry: number, k: number, seed: number, jeito: "anda" | "reza" | "acena" | "puxa" = "anda"): Geo[] {
  const m = seed % 3, C0 = "#a2929a", C1 = "#ddd0ce", manto = (pts: [number, number][], dobra: number): THREE.BufferGeometry => { const g = lathe(pts, 24), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const an = Math.atan2(a.getZ(i), a.getX(i)), y = a.getY(i), w = 1 + dobra * Math.sin(an * 7 + y * 2 + seed) * Math.max(0, 1 - y * 0.55); a.setX(i, a.getX(i) * w), a.setZ(i, a.getZ(i) * w); } g.computeVertexNormals(); return g; };
  const L = (p: V3, s: V3, t = C1): Geo => smooth(ball(1), C0, p, s, t, DETAIL.none), q: Geo[] = [
    smooth(manto([[0.46, -0.05], [0.4, 0.14], [0.27, 0.66], [0.19, 1.0], [0.22, 1.24], [0.25, 1.36], [0.13, 1.47], [0.06, 1.52]], 0.12), C0, [0, 0, 0], [1, 1, 0.8], C1, DETAIL.none, [jeito === "reza" ? 0.12 : 0.05, 0, 0]),
    // rosto fundo no capuz, com a ponta caída pra trás
    L([0, 1.6, 0.075], [0.085, 0.115, 0.085], "#c8bcbc"), smooth(manto([[0.2, 1.36], [0.155, 1.5], [0.15, 1.64], [0.1, 1.78], [0.03, 1.87]], 0), C0, [0, 0, -0.04], [1, 1, 1.1], C1, DETAIL.none, [-0.06, 0, 0]), tube([[-0.11, 1.46, 0.11], [-0.115, 1.64, 0.1], [0, 1.77, 0.09], [0.115, 1.64, 0.1], [0.11, 1.46, 0.11]], [0.03, 0.03, 0.032, 0.03, 0.03], C0, C1, 6, 0, DETAIL.none, 1)];
  const br = (s: number, e: V3, h: V3): void => void q.push(tube([[s * 0.28, 1.3, 0.02], e, h], [0.085, 0.09, 0.075], C0, C1, 7, 0, DETAIL.none, seed), L(h, [0.05, 0.055, 0.05]));
  if (jeito === "reza") br(1, [0.3, 1.02, 0.2], [0.04, 1.14, 0.36]), br(-1, [-0.3, 1.02, 0.2], [-0.04, 1.14, 0.36]);
  else if (jeito === "acena") br(1, [0.46, 1.5, 0.04], [0.44, 1.88, 0.08]), br(-1, [-0.36, 1.0, 0.06], [-0.32, 0.74, 0.14]);
  else if (jeito === "puxa") br(1, [0.26, 1.08, 0.28], [0.12, 1.06, 0.56]), br(-1, [-0.26, 1.14, 0.3], [-0.06, 1.12, 0.64]);
  else br(1, [0.38, 1.02, 0.0], [0.34, 0.76, 0.1]), br(-1, [-0.34, 1.02, 0.1], [-0.18, 0.92, 0.32]);
  if (jeito === "anda" && m === 0) q.push(pc(box(0.42, 0.3, 0.2, 0.04), "#8a6a50", [0.38, 0.58, 0.12], { surf: SURF.couro, top: "#b89478" }));
  if (jeito === "anda" && m === 1) q.push(...lantern(-0.18, 0.66, 0.36));
  for (let i = 0; i < 5; i++) q.push(placed(boulder(seed + i, 1, SA, SAT, null, 0.6), [Math.cos(i * 1.3) * 0.42, 0.02, Math.sin(i * 1.3) * 0.36], 0.1 + (i % 3) * 0.04, i));
  if (S) S.block(x, z + SZ, 0.45), sombra(S, x, z, 0.8 * k, 0.6);
  return mv(q.map((g) => g.scale(k, k, k)), x, z, ry);
}
// lâmina d'água parada (salmoura): três anéis de cor, do raso pro fundo, e a crosta em volta
export function salmoura(S: Site, x: number, z: number, rx: number, rz: number, seed: number, c: [string, string, string] = ["#d4b0c0", "#b48aa4", "#8a6088"], anda = false): Geo[] {
  const r = rng(seed), q: Geo[] = [], disco = (k: number, y: number, cor: string, t: string) => { const g = new THREE.RingGeometry(0.001, 1, 48, Math.max(3, Math.round(rx * k * 0.9))), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const an = Math.atan2(a.getY(i), a.getX(i)), w = 1 + 0.08 * Math.sin(an * 3 + seed) + 0.05 * Math.sin(an * 7 + seed * 2); a.setXY(i, a.getX(i) * w, a.getY(i) * w); } g.rotateX(-Math.PI / 2).scale(rx * k, 1, rz * k); return smooth(g, cor, [x, y, z], 1, t, DETAIL.none); };
  q.push(disco(1.12, 0.03, "#ece0dc", "#ffffff"), disco(1, 0.05, c[0], "#ead4dc"), disco(0.8, 0.065, c[1], c[0]), disco(0.52, 0.08, c[2], c[1]));
  for (let i = 0; i < (rx + rz) * 1.7; i++) { const a = r() * 6.28, d = 1.02 + r() * 0.12, X = x + Math.cos(a) * rx * d, Z = z + Math.sin(a) * rz * d; if (livre(X, Z, 0.5)) q.push(rocha(X, 0.0, Z, [0.24 + r() * 0.3, 0.14 + r() * 0.2, 0.24 + r() * 0.2], seed + (i % 7), i % 3 === 0)); }
  if (!anda) for (let i = -Math.ceil(rx); i <= rx; i++) for (let j = -Math.ceil(rz); j <= rz; j++) if (Math.hypot(i / rx, j / rz) < 0.94) S.block(x + i, z + j + SZ, 0.45);
  return q;
}

// ---- barco e porto
export interface Barco { c?: string; t?: string; tomba?: number; mastro?: number; vela?: string; nome?: boolean; costelas?: boolean; y?: number; cabine?: boolean }
// casco em pé no seco, escorado; comprimento em z. A linha d'água ainda está pintada, dois metros acima de qualquer água
export function barco(S: Site, x: number, z: number, ry: number, L: number, W: number, H: number, seed: number, o: Barco = {}) {
  const r = rng(seed * 11 + 1), c = o.c ?? AZ, t = o.t ?? AZT, q: Geo[] = [], tb = o.tomba ?? 0, u = (i: number, n: number) => (i + 0.5) / n - 0.5;
  if (o.costelas) {
    // só o esqueleto: quilha, cavernas e meia dúzia de tábua que ninguém levou
    q.push(velha(0.3, 0.34, L * 0.96, [0, 0.16, 0], [0, 0, 0], 2)); for (let i = 0; i < 11; i++) { const v = u(i, 11), w = W * 0.5 * Math.cos(v * 2.7) ** 0.6, h = H * (1 + v * v * 1.5); for (const s of [-1, 1]) if ((i + (s > 0 ? 3 : 0)) % 6) q.push(tube([[0, 0.24, v * L], [s * w * 0.66, H * 0.22, v * L], [s * w, H * 0.62, v * L], [s * w * 0.98, h * (0.8 + r() * 0.3), v * L]], [0.13, 0.12, 0.1, 0.07], MD, MDT, 6, 0, DETAIL.wood, i)); }
    for (const s of [-1, 1]) for (const k of [0.36, 0.62]) q.push(tube([-0.42, -0.2, 0.05, 0.3].map((v): V3 => [s * W * 0.5 * Math.cos(v * 2.7) ** 0.6 * (k < 0.5 ? 0.86 : 1.02), H * k, v * L]), [0.1, 0.1, 0.1, 0.06], MD, MDT, 5, 0, DETAIL.wood, 3)); q.push(tube([[0, 0.2, L * 0.48], [0, H * 0.8, L * 0.55], [0, H * 1.6, L * 0.57]], [0.18, 0.16, 0.1], MV, MVT, 7, 0, DETAIL.wood, 5));
  } else {
    q.push(...casco(L, W, H, c, t, "#5a4a3c", 0.56)); const conv = (yy: number): number => 1 - Math.max(0, (0.5 - yy) * 0.5);
    for (const s of [-1, 1]) for (const [yy, cor, tt, g] of [[0.5, "#e8dcc4", "#fff6e0", 0.09], [0.34, VR, VRT, 0.12]] as const) q.push(tube([-0.44, -0.25, 0, 0.22, 0.38, 0.47].map((v): V3 => [s * W * 0.5 * conv(yy) * (v < 0 ? 0.56 + 0.44 * Math.sin((v + 0.5) * Math.PI) : Math.max(0.05, Math.cos(v * Math.PI)) ** 0.62) * 1.0, H * yy + H * 0.2 * (v + 0.05) ** 2 * 4, v * L]), [g, g, g, g, g, g * 0.7], cor, tt, 5, 0, DETAIL.wood, 2));
    // convés, amurada da popa, escotilha, leme e o cabo da âncora
    for (let i = 0; i < 7; i++) { const v = u(i, 7); q.push(velha(W * 0.88 * Math.cos(v * 2.2) ** 0.7, 0.07, L * 0.125, [0, H * 0.74 + v * v * H * 0.6, v * L * 0.9], [0, 0, 0], i)); } q.push(velha(W * 0.3, 0.24, L * 0.14, [0, H * 0.86, L * 0.08], [0, 0, 0], 2), velha(0.12, H * 1.1, 0.5, [0, H * 0.5, -L * 0.52], [0.06, 0, 0], 3), corda([0.1, H * 1.25, L * 0.46], [0.6, 0.05, L * 0.66], 0.1, 0.05));
    if (o.cabine) q.push(velha(W * 0.56, H * 0.72, L * 0.24, [0, H * 1.1, -L * 0.26], [0, 0, 0], 1), pc(box(W * 0.66, 0.12, L * 0.28), c, [0, H * 1.5, -L * 0.26], { surf: SURF.madeira, top: t }), ...[-1, 1].map((s) => chato(cyl(0.2, 0.2, 0.06, 14), "#ffd890", [s * W * 0.285, H * 1.16, -L * 0.24], [0, 0, Math.PI / 2], "#fff0c0")), chato(box(W * 0.18, H * 0.5, 0.05), "#4a3628", [0, H * 1.02, -L * 0.138]));
    if (o.nome) for (const s of [-1, 1]) q.push(velha(0.06, H * 0.2, L * 0.2, [s * W * 0.46, H * 0.94, L * 0.2], [0, s * 0.24, 0], 1), ...[0, 1, 2, 3].map((i) => chato(box(0.03, H * 0.1, 0.07), "#f4e6c0", [s * (W * 0.485 - i * 0.015), H * 0.94, L * (0.14 + i * 0.04)])));
  }
  if (o.mastro) { const M = o.mastro, cheia = !!o.vela; q.push(pau([0, M / 2 + H * 0.5, L * 0.06], M, 0.13 + M * 0.008, [0, 0, 0], MD, MDT), pau([0, M * 0.86 + H * 0.4, L * 0.06], W * 1.9, 0.08, [0, 0, Math.PI / 2], MD, MDT), ...[-1, 1].flatMap((s) => [corda([0, M + H * 0.4, L * 0.06], [s * W * 0.5, H, -L * 0.12], 0.08), corda([0, M + H * 0.4, L * 0.06], [s * W * 0.44, H, L * 0.26], 0.08)]), corda([0, M + H * 0.4, L * 0.06], [0, H * 1.3, L * 0.5], 0.1));
    if (cheia) for (let i = 0; i < 6; i++) q.push(pano(W * 0.31, M * (0.5 - (i % 3) * 0.05), 0.05, i % 2 ? o.vela! : "#e4d8be", [(i - 2.5) * W * 0.3, M * 0.6 + H * 0.36 + (i % 3) * 0.12, L * 0.06 + 0.12 + 0.2 * Math.sin((i / 5) * Math.PI)], [0.08, 0, 0], i % 2 ? undefined : "#fbf2dc")); else q.push(pc(cyl(0.2, 0.2, W * 1.7, 8), "#d8ccb0", [0, M * 0.86 + H * 0.4 - 0.24, L * 0.06], { surf: SURF.pano, top: "#f6ecd2", r: [0, 0, Math.PI / 2] })); }
  // escora dos dois lados, sal acumulado na quilha
  if (!tb && !o.costelas) for (const s of [-1, 1]) for (const v of [-0.22, 0.18]) q.push(estaca([s * W * 0.66, H * 0.4, v * L], H * 1.1, 0.09, [0, 0, s * 0.42]));
  const g = q.map((m) => m.rotateZ(tb).translate(-Math.sin(tb) * H * 0.4, o.y ?? (tb ? Math.abs(Math.sin(tb)) * W * 0.32 : 0.12), 0));
  add(S, g, x, z, ry); const p: Geo[] = [], cs = Math.cos(ry), sn = Math.sin(ry);
  for (let i = 0; i < L * 1.4; i++) { const v = r() - 0.5, s = r() < 0.5 ? -1 : 1, a = s * W * (0.24 + r() * 0.2), b = v * L * 0.9; p.push(rocha(x + a * cs + b * sn, -0.02, z - a * sn + b * cs, [0.3 + r() * 0.5, 0.16 + r() * 0.24, 0.3 + r() * 0.4], seed + (i % 6), i % 4 === 0)); }
  mole(S, p); fecha(S, x, z, W * 0.72, L * 0.9, ry); for (let i = -2; i <= 2; i++) sombra(S, x + (i / 4) * L * 0.8 * sn, z + (i / 4) * L * 0.8 * cs, W * 0.8, 0.6);
}
// cais: tábua em cima de estaca, com argola. `alto` = o quanto fica acima do chão (o mar que falta)
export function cais(S: Site, ax: number, az: number, bx: number, bz: number, w: number, alto: number, seed: number, quebra = 0) {
  const r = rng(seed), L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az), q: Geo[] = [], n = Math.round(L / 0.5);
  for (let i = 0; i < n; i++) { if (quebra && i > n * (1 - quebra) && r() < 0.55) continue; q.push(velha(w * (0.94 + r() * 0.12), 0.09, 0.44, [(r() - 0.5) * 0.08, alto + (r() - 0.5) * 0.03, (i + 0.5) * 0.5 - L / 2], [0, (r() - 0.5) * 0.05, 0], i)); }
  for (let z = -L / 2 + 0.4, i = 0; z <= L / 2; z += 2.6, i++) for (const s of [-1, 1]) { const h = alto + 0.5 + r() * 0.5; q.push(estaca([s * w * 0.5, h / 2 - 0.1, z], h, 0.13, [0, 0, s * 0.03]), placed(boulder(seed + i, 1, SA, SAT, null, 0.6), [s * w * 0.5, 0, z], 0.36)); if (i % 2) q.push(corda([s * w * 0.5, h - 0.2, z], [s * w * 0.5, h - 0.3, Math.min(L / 2, z + 2.6)], 0.25)); const c = Math.cos(ry), sn = Math.sin(ry); S.block((ax + bx) / 2 + s * w * 0.5 * c + z * sn, (az + bz) / 2 - s * w * 0.5 * sn + z * c + SZ, 0.4); }
  add(S, q, (ax + bx) / 2, (az + bz) / 2, ry); fecha(S, (ax + bx) / 2, (az + bz) / 2, w * 0.8, L * 0.96, ry); for (let i = 0; i <= L; i += 2) sombra(S, ax + ((bx - ax) * i) / L, az + ((bz - az) * i) / L, w * 0.7, 0.5);
}
export function ancora(x: number, z: number, k: number, ry: number, tomba = 0.5, y = 0): Geo[] {
  const arc = Array.from({ length: 11 }, (_, i): V3 => { const a = Math.PI + (i / 10) * Math.PI; return [Math.cos(a) * 0.72, 0.5 + Math.sin(a) * 0.52, 0]; }), q: Geo[] = [tube([[0, 0, 0], [0, 1, 0], [0, 2, 0]], [0.12, 0.09, 0.08], FE, FET, 8, 0, DETAIL.metal, 1), tube(arc, arc.map((_, i) => 0.07 + 0.05 * Math.sin((i / 10) * Math.PI)), FE, FET, 7, 0, DETAIL.metal, 2), pau([0, 1.78, 0], 1.3, 0.07, [Math.PI / 2, 0, 0], MD, MDT), ferro(new THREE.TorusGeometry(0.2, 0.05, 6, 16), [0, 2.18, 0]), ...[-1, 1].map((s) => ferro(new THREE.ConeGeometry(0.2, 0.46, 4), [s * 0.74, 0.68, 0], [0, 0, s * 0.3]))];
  return mv(q.map((g) => g.scale(k, k, k)), x, z, ry, y + (tomba > 1 ? 0.14 * k : 0), tomba);
}
export const argola = (x: number, z: number): Geo[] => [ferro(lathe([[0.001, 0], [0.22, 0], [0.17, 0.12], [0.15, 0.5], [0.26, 0.58], [0.24, 0.7], [0.001, 0.72]], 12), [x, 0, z]), pc(new THREE.TorusGeometry(0.22, 0.05, 5, 14), CO, [x, 0.34, z], { surf: SURF.palha, top: COT, r: [Math.PI / 2, 0, 0] })];
export const boiaV = (p: V3, c = VR, t = VRT): Geo[] => [smooth(ball(0.26), c, p, [1, 1.1, 1], t, DETAIL.none), chato(cyl(0.268, 0.268, 0.1, 16), "#f0e6d0", p, [0, 0, 0], "#fffaf0")];
export const redeSolta = (S: Site, x: number, z: number, w: number, ry: number, seed: number) => { const c = Math.cos(ry), s = Math.sin(ry); add(S, [-1, 1].map((k) => estaca([k * (w / 2 + 0.05), 1.05, 0], 2.3, 0.08, [0, 0, k * -0.05])), x, z, ry), mole(S, rede(w, 1.7, seed), x, z, ry); for (let i = -w / 2; i <= w / 2; i += 0.7) S.block(x + i * c, z - i * s + SZ, 0.35); sombra(S, x, z, w * 0.45, 0.4); };
// farol: torre caiada com faixa, varanda e a luz, que não se apaga por causa de um detalhe desses
export function farol(S: Site, x: number, z: number, R: number, H: number) {
  const q: Geo[] = [drum(R * 1.25, R * 1.15, 0.8, 22, SURF.pedra, "#7a746c", "#b0a898", [x, 0, z])]; for (let i = 0; i < 6; i++) { const a = R * (1.05 - i * 0.055), b = R * (1.05 - (i + 1) * 0.055); q.push(drum(a, b, H / 6, 22, SURF.reboco, i % 2 ? VR : "#e4dccb", i % 2 ? VRT : "#fbf6ea", [x, 0.8 + (i * H) / 6, z], 2)); }
  const y = 0.8 + H; q.push(pc(cyl(R * 1.1, R * 0.85, 0.3, 22), "#5a5a62", [x, y + 0.1, z], { surf: SURF.ferro, top: "#9a9aa4" }), ...Array.from({ length: 12 }, (_, i) => ferro(cyl(0.035, 0.035, 0.7, 5), [x + Math.cos(i * 0.5236) * R, y + 0.55, z + Math.sin(i * 0.5236) * R])), ferro(new THREE.TorusGeometry(R, 0.045, 5, 26), [x, y + 0.9, z], [Math.PI / 2, 0, 0]), chato(cyl(R * 0.52, R * 0.52, 1.3, 14), "#ffe08a", [x, y + 0.95, z], [0, 0, 0], "#fff6c8"), ...Array.from({ length: 8 }, (_, i) => ferro(box(0.06, 1.4, 0.06), [x + Math.cos(i * 0.785) * R * 0.56, y + 0.95, z + Math.sin(i * 0.785) * R * 0.56])), pc(new THREE.ConeGeometry(R * 0.82, 1.0, 16), VR, [x, y + 2.1, z], { surf: SURF.ferro, top: VRT }), smooth(ball(0.16), LAT, [x, y + 2.7, z], 1, LATT, DETAIL.metal));
  q.push(chato(box(1.0, 1.9, 0.12), "#4a5a68", [x, 1.55, z + R * 1.12], [-0.04, 0, 0], "#7a909e"), viga(1.3, 0.16, 0.2, [x, 2.56, z + R * 1.1]), ...[2.6, 4.6].map((h) => chato(box(0.42, 0.66, 0.1), "#5a3a2a", [x, h + 1.2, z + R * (1.0 - h * 0.03)], [-0.05, 0, 0], "#ffd890")));
  add(S, q); S.lamps.push([x, y + 1, z + SZ]); const n = Math.ceil(R * 1.2); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (Math.hypot(i, j) < R * 1.24) S.block(x + i, z + j + SZ, 0.5); sombra(S, x, z, R * 2.2, 0.75);
}
// catavento de bombear salmoura: torre de treliça e pá de lona que ainda roda
export function catavento(S: Site, spin: WorldBuild["spinners"], x: number, z: number, H: number, k: number, vel: number, seed: number) {
  const q: Geo[] = []; for (const a of [-1, 1]) for (const b of [-1, 1]) q.push(tube([[x + a * 1.1 * k, 0, z + b * 1.1 * k], [x + a * 0.3 * k, H, z + b * 0.3 * k]], [0.11, 0.08], MD, MDT, 6, 0, DETAIL.wood, seed)), S.block(x + a * 1.1 * k, z + b * 1.1 * k + SZ, 0.4);
  for (let i = 1; i < 5; i++) { const u = i / 5, w = (1.1 - 0.8 * u) * 2 * k; for (const s of [-1, 1]) q.push(velha(w, 0.09, 0.09, [x, H * u, z + (s * w) / 2], [0, 0, i % 2 ? 0.24 : -0.24], i), velha(0.09, 0.09, w, [x + (s * w) / 2, H * u, z], [i % 2 ? 0.24 : -0.24, 0, 0], i)); }
  q.push(velha(0.7 * k, 0.5, 1.5 * k, [x, H + 0.2, z], [0, 0, 0], 1), pau([x, H * 0.46, z], H * 0.9, 0.05, [0, 0, 0], FE, FET), pano(0.06, 0.9 * k, 1.3 * k, VR, [x, H + 0.4, z - 1.3 * k], [0, 0, 0], VRT)); add(S, q); sombra(S, x, z, 2 * k, 0.55);
  const p: Geo[] = [ferro(cyl(0.2, 0.2, 0.5, 10), [0, 0, 0], [Math.PI / 2, 0, 0])]; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283, c = Math.cos(a), s = Math.sin(a), R = 2.1 * k; p.push(pau([c * R * 0.5, s * R * 0.5, 0], R, 0.05, [0, 0, a - Math.PI / 2], MD, MDT)); if (i !== seed % 6) p.push(pano(0.62 * k, R * 0.62, 0.04, i % 2 ? "#d8ccb0" : "#c8b898", [c * R * 0.64 - s * 0.26 * k, s * R * 0.64 + c * 0.26 * k, 0.03], [0.16, 0, a - Math.PI / 2], "#f6ecd2")); }
  const m = add(S, p, x, z + 0.95 * k); m.position.y = H + 0.24, (m.userData.soft = true), spin.push({ obj: m, speed: vel });
}
// tanque de evaporar: mureta de barro, água rasa de uma cor e o rodo atravessado
export function tanque(S: Site, x: number, z: number, w: number, d: number, cor: number, seed: number): Geo[] {
  const C: [string, string][] = [["#b48e9e", "#d4b4c0"], ["#94b4b4", "#c0dad4"], ["#d0c4c0", "#ece4de"], ["#9a7892", "#bc9cb4"]], [c, t] = C[cor % 4], q: Geo[] = [chato(box(w - 0.4, 0.04, d - 0.4), c, [x, 0.08, z], [0, 0, 0], t), chato(box(w * 0.5, 0.045, d * 0.4), t, [x - w * 0.12, 0.085, z + d * 0.08], [0, 0.2, 0])];
  for (const s of [-1, 1]) q.push(wall(w + 0.3, 0.34, 0.42, SURF.reboco, "#a8988c", "#e0d4c8", [x, 0.16, z + (s * d) / 2], 0.08), wall(0.42, 0.34, d, SURF.reboco, "#a8988c", "#e0d4c8", [x + (s * w) / 2, 0.16, z], 0.08)); for (let i = 0; i < 6; i++) q.push(rocha(x - w / 2 + ((i * 0.37 + seed * 0.13) % 1) * w, 0.1, z + (i % 2 ? d / 2 : -d / 2) * 0.86, [0.3, 0.16, 0.26], seed + i, cor === 0));
  fecha(S, x, z, w, d); return q;
}
export const rodo = (x: number, z: number, ry: number, y = 0.12): Geo[] => mv([pau([0, 0.06, 0], 2.4, 0.035, [Math.PI / 2, 0, 0], "#8a6a4a", "#bc9468"), viga(0.9, 0.2, 0.06, [0, 0.04, 1.2], [0.3, 0, 0], "#7a5a3c", "#a8845a")], x, z, ry, y);
export const seca = (x: number, z: number, k: number, s: number) => placed(deadTree(1 + (s % 3)), [x, 0, z], k, s);
// costela branca de coisa grande
export const costela = (x: number, z: number, h: number, abre: number, k: number, seed: number): Geo[] => [-1, 1].flatMap((s) => {
  const quebrou = (seed + (s > 0 ? 1 : 0)) % 7 === 0, n = quebrou ? 5 : 11, P = Array.from({ length: n }, (_, i): V3 => { const t = i / 10, a = -1.45 + t * 2.75; return [x + s * abre * (0.1 + 0.9 * Math.cos(a * 0.92)) * (t < 0.06 ? 0.3 : 1), 0.25 + h * (0.5 + 0.52 * Math.sin(a)), z + 0.5 * t * t]; });
  return [tube(P, P.map((_, i) => (0.72 - 0.052 * i) * k), "#d8ccb8", "#fffaf0", 9, 0, DETAIL.none, seed), smooth(ball(1), "#fffaf0", P[n - 1], (0.72 - 0.052 * (n - 1)) * k * 1.02, "#fffaf0", DETAIL.none)];
});
export const peixeSeco = (p: V3, k = 1, s = 0): Geo[] => [pc(box(0.24 * k, 0.5 * k, 0.05, 0.02), s % 2 ? "#c8b08a" : "#b8a89a", p, { tex: 0, top: s % 2 ? "#ecd8b0" : "#e0d4c4" }), chato(new THREE.ConeGeometry(0.12 * k, 0.18 * k, 4), "#a08a6a", [p[0], p[1] - 0.32 * k, p[2]], [0, 0, 0], "#d0b88e")];
export function lampada(S: Site, x: number, z: number, ry = 0) { const c = Math.cos(ry), s = Math.sin(ry); add(S, [estaca([0, 1.2, 0], 2.5, 0.08), velha(0.6, 0.07, 0.07, [0.24, 2.3, 0]), ...lantern(0.48, 1.96, 0)], x, z, ry); S.lamps.push([x + 0.48 * c, 2.0, z + SZ - 0.48 * s]), S.block(x, z + SZ, 0.3), sombra(S, x, z, 0.6); }

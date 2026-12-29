import * as THREE from "three";
import { DETAIL } from "./detail";
import { C, arch, house, lantern, pc, roof, spire, wall } from "./kit";
import { SURF } from "./surface";
import { barrelGeo, hayGeo, merge, rng, woodpileGeo } from "./props";
import { CELL, placed, standing, tube } from "./flora";
import { type Site, ball, box, cyl, lathe, poleiro, pot, sack, smooth } from "./village";
import { DRAW, instanced, repete } from "./mapa";
import { CAIS, CAIS0, FZ, MARCOS_F as M, NIVEL, BEIRA, VOLTAS_F, agua as agua0, noCaminho as noCaminho0, tabua } from "../sim/data/brejo";
import { ILHAS } from "../sim/data/ilhas";
import { brejoNovos } from "./brejo-novos";
import { terrainH } from "../sim/terrain";
import type { WorldBuild } from "./world";
import { add, barraca, bau, caixas, caveira, cerca, fogo, mv, naIlha, osso, pau, pedra, placa, sombra, usaMapa, viga } from "./estrada-marcos";

// Construções e marcos do Brejo Fundo (história em sim/data/brejo.ts), um grupo por lugar. Posições em z local.
// Três épocas: a Várzea, que está debaixo d'água; o que a vila inventou pra viver em cima dela; e o que os catadores tiram de lá.
// Madeira cinza é velha e molhada. Madeira clara é do porto, e deste ano.
type V3 = [number, number, number];
type Geo = THREE.BufferGeometry;
export const VE = "#5c5548", VET = "#8a8270", CAPIM = "#a89a5c";
const NO = "#76674f", NOT = "#a08e70", FE = "#5a5c66", FET = "#8a8d98", BAR = "#a8603c", BART = "#d48e5e", CO = "#b0683a", COT = "#e8a468";
const chato = (g: Geo, c: string, p: V3, r: V3 = [0, 0, 0], t = c) => pc(g, c, p, { tex: 0, top: t, vary: 0, r });
const pano = (w: number, h: number, d: number, c: string, p: V3, r: V3 = [0, 0, 0], t = c) => pc(box(w, h, d, Math.min(w, h, d) * 0.3), c, p, { surf: SURF.pano, top: t, r });
const ferro = (g: Geo, p: V3, r: V3 = [0, 0, 0]) => pc(g, FE, p, { surf: SURF.ferro, top: FET, r });
export const velha = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], s = 1) => viga(w, h, d, p, r, VE, VET, s);
export const nova = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], s = 1) => viga(w, h, d, p, r, s % 3 ? NO : "#837257", s % 3 ? NOT : "#ae9b7a", s);
export const mole = (S: Site, p: Geo[], x = 0, lz = 0, ry = 0) => void (add(S, p, x, lz, ry).userData.soft = true);

// caminho e água vistos das medidas antigas da ilha que se está desenhando
let IX = 0, IZ = 0;
const noCaminho = (x: number, z: number, pad = 0) => noCaminho0(x + IX, z + IZ, pad), agua = (x: number, z: number) => agua0(x + IX, z + IZ);
// etiqueta de catador: quantas moedas
export const chapaDePreco = (x: number, y: number, z: number): Geo[] => [chato(box(0.26, 0.18, 0.02), "#e8dcc0", [x, y, z + 0.1], [0, 0, 0.1]), chato(box(0.12, 0.03, 0.01), "#4a3a2a", [x, y, z + 0.115], [0, 0, 0.1])];

// ------------------------------------------------------------------ o que boia: a placa de vídeo soma o relevo a tudo, e aqui o relevo é o fundo.
// A altura do fundo é descontada ponto a ponto; y = 0 é o chão seco, e a água fica em NIVEL.
export function nivela(x: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j;
  return (terrainH(i, j) * (1 - u) + terrainH(i + 1, j) * u) * (1 - v) + (terrainH(i, j + 1) * (1 - u) + terrainH(i + 1, j + 1) * u) * v;
}
export function boia(S: Site, p: Geo[], x = 0, lz = 0, ry = 0) {
  const m = add(S, p, x, lz, ry), a = m.geometry.attributes.position, c = Math.cos(ry), s = Math.sin(ry);
  for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) - nivela(IX + x + a.getX(i) * c + a.getZ(i) * s, IZ + m.position.z - a.getX(i) * s + a.getZ(i) * c));
  m.geometry.computeBoundingSphere();
  m.userData.soft = true;
  return m;
}
export const fecha = (S: Site, x: number, lz: number, w: number, d: number, ry = 0) => {
  const c = Math.cos(ry), s = Math.sin(ry);
  for (let i = -w / 2; i <= w / 2 + 0.01; i += 0.7) for (let j = -d / 2; j <= d / 2 + 0.01; j += 0.7) S.block(x + i * c + j * s, lz - i * s + j * c + FZ, 0.45);
};

// ------------------------------------------------------------------ peças que se repetem
// casco de tábua, da canoa ao barco: seção em U que fecha na proa e na popa. Comprimento em z
export function casco(L: number, W: number, H: number, c: string, t: string, dentro = "#4a3a2a", popa = 0.5): Geo[] {
  const N = 14, K = 9, pos: number[] = [], idx: number[] = [], larg = (u: number) => Math.max(0.03, u < 0.5 ? popa + (1 - popa) * Math.sin(u * Math.PI) : Math.cos((u - 0.5) * Math.PI) ** 0.62);
  for (let i = 0; i <= N; i++) for (let k = 0; k <= K; k++) {
    const u = i / N, a = (k / K - 0.5) * Math.PI, w = larg(u) * W * 0.5, sobe = H * (0.34 * (u - 0.45) ** 2 * 4 + 1);
    pos.push(Math.sin(a) * w * (Math.abs(Math.sin(a)) > 0.98 ? 1.05 : 1), H * 0.9 - Math.cos(a) ** 0.6 * H * 0.86 + (1 - Math.cos(a) ** 0.6) * (sobe - H) + 0.02, (u - 0.5) * L);
  }
  for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k, b = a + 1, d = a + K + 1, e = d + 1; idx.push(a, d, b, b, d, e); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)), g.setIndex(idx), g.computeVertexNormals();
  // a mesma casca virada do avesso é o lado de dentro
  const v = g.clone(); v.setIndex(idx.map((_, i) => idx[i - (i % 3) + [0, 2, 1][i % 3]])), v.scale(0.94, 0.96, 0.98), v.translate(0, H * 0.05, 0), v.computeVertexNormals();
  const q = [smooth(g, c, [0, 0, 0], 1, t, DETAIL.wood), smooth(v, dentro, [0, 0, 0], 1, "#7a6248", DETAIL.wood)];
  for (const s of [-1, 1]) q.push(tube(Array.from({ length: 9 }, (_, i): V3 => { const u = 0.02 + (i / 8) * 0.96; return [s * larg(u) * W * 0.53, H * 0.92 + H * 0.34 * (u - 0.45) ** 2 * 4, (u - 0.5) * L]; }), Array(9).fill(0.035 * Math.min(1.6, W)), t, t, 5, 0, DETAIL.wood));
  return q;
}
export const canoa = (seed: number): Geo[] => { const c = [["#6a5440", "#9a8064"], ["#5a5a4a", "#8c8c74"], ["#6e4a34", "#a07656"]][seed % 3]; return [...casco(3.2, 0.92, 0.36, c[0], c[1], "#3e3024", 0.25), viga(0.8, 0.05, 0.2, [0, 0.3, -0.7]), viga(0.8, 0.05, 0.2, [0, 0.3, 0.5])]; };
export const bote = (c: string, t: string): Geo[] => [...casco(3.3, 1.25, 0.46, c, t), viga(1.12, 0.06, 0.26, [0, 0.34, -0.55]), viga(1.05, 0.06, 0.26, [0, 0.34, 0.45]), pau([0.2, 0.46, -0.1], 2.2, 0.03, [1.45, 0.25, 0], "#8a6440", "#b88e5e"), viga(0.17, 0.03, 0.5, [0.44, 0.44, 0.98], [0.08, 0.25, 0])];
// peixe pendurado
export const peixe = (p: V3, k = 1, s = 0): Geo[] => [smooth(ball(0.12 * k), s % 2 ? "#8a9aa0" : "#a08e78", p, [0.42, 1.9, 0.8], s % 2 ? "#d4e0e4" : "#dcc8a8", DETAIL.none), chato(new THREE.ConeGeometry(0.075 * k, 0.13 * k, 4), s % 2 ? "#7a8a90" : "#907e68", [p[0], p[1] - 0.26 * k, p[2]])];
// rede em pé entre dois paus: malha larga, com barriga e boia de cortiça
export function rede(w: number, h: number, seed: number, c = "#b8ac88"): Geo[] {
  const q: Geo[] = [], nx = Math.round(w / 0.34), ny = Math.round(h / 0.3), at = (i: number, j: number): V3 => { const u = i / nx, v = j / ny; return [(u - 0.5) * w, 0.3 + h * (1 - v) - Math.sin(u * Math.PI) * 0.42 * (1 - v * 0.6), Math.sin(u * 5 + seed) * 0.06 * v]; };
  const fio = (a: V3, b: V3) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); q.push(chato(new THREE.BoxGeometry(L, 0.017, 0.017), c, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])], "#e0d6b4")); };
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if ((i * 7 + j * 5 + seed) % 11) (i + j) % 2 ? fio(at(i, j), at(i + 1, j + 1)) : fio(at(i + 1, j), at(i, j + 1));
  for (let i = 0; i < nx; i++) fio(at(i, 0), at(i + 1, 0));
  for (let i = 1; i < nx; i += 2) q.push(smooth(ball(0.07), "#a87848", at(i, 0), [1.3, 0.8, 0.8], "#d8ac78", DETAIL.none));
  return q;
}
export function varalDeRede(S: Site, x: number, lz: number, w: number, ry: number, seed: number) {
  const c = Math.cos(ry), s = Math.sin(ry);
  add(S, [-1, 1].map((k) => pau([k * (w / 2 + 0.05), 1.05, 0], 2.3, 0.075, [0, 0, k * -0.05], VE, VET)), x, lz, ry), mole(S, rede(w, 1.7, seed), x, lz, ry);
  for (let i = -w / 2; i <= w / 2; i += 0.7) S.block(x + i * c, lz - i * s + FZ, 0.35);
  sombra(S, x, lz, w * 0.45, 0.4);
}
// luminária de óleo de peixe num poste baixo
export function poste(S: Site, x: number, lz: number, aceso = true) {
  add(S, [pau([0, 1.1, 0], 2.3, 0.075, [0, 0, 0], VE, VET), viga(0.5, 0.06, 0.06, [0.2, 2.16, 0]), ...lantern(0.4, 1.86, 0)], x, lz), sombra(S, x, lz, 0.6);
  if (aceso) S.lamps.push([x + 0.4, 1.8, lz + 0.1 + FZ]);
}
// touceira num canteiro
const mato = (S: Site, l: [number, number][], cel: number, w: number, h: number, a: string, b: string, r: () => number) => { const g = l.map(([x, z], i) => placed(standing(cel, w, h * (0.85 + r() * 0.3), 3, a, b, i), [x, 0, z], 1, r() * 6)); if (!g.length) return; const m = add(S, g); (m.material = S.leaf), (m.castShadow = false); };

// ------------------------------------------------------------------ passarelas: a tábua segue o caminho e só existe onde ele cruza água
function passarelas(S: Site) {
  const r = rng(2001), L: THREE.Matrix4[][] = [[], [], []], est: THREE.Matrix4[] = [], e = new THREE.Euler(), q = new THREE.Quaternion(), um = new THREE.Vector3(1, 1, 1);
  const poe = (x: number, lz: number, a: number, w: number) => {
    // no meio do caminho o chão é quase zero: a tábua fica um dedo acima dele
    q.setFromEuler(e.set((r() - 0.5) * 0.03, a + (r() - 0.5) * 0.07, (r() - 0.5) * 0.03));
    L[Math.floor(r() * 3)].push(new THREE.Matrix4().compose(new THREE.Vector3(x + (r() - 0.5) * 0.1, 0.045 - nivela(x, lz + FZ) * 0.6 + r() * 0.015, lz + FZ), q, um.clone().setX(w * 2 + 0.3 + r() * 0.25)));
  };
  for (const v of VOLTAS_F) {
    const p = v.p, g = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))], pts: [number, number][] = [];
    for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 40; k++) {
      const t = k / 40, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], f = (n: 0 | 1) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t);
      pts.push([f(0), f(1)]);
    }
    let anda = 0, lado = 1, n = 0;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], D = Math.hypot(bx - ax, bz - az), a = Math.atan2(bx - ax, bz - az);
      for (anda += D; anda > 0.4; anda -= 0.4) {
        const k = 1 - (anda - 0.4) / Math.max(D, 0.01), x = ax + (bx - ax) * k, lz = az + (bz - az) * k;
        if (!tabua(x, lz + FZ)) continue;
        poe(x, lz, a, v.w);
        // estaca de um lado e do outro, a cada tantas tábuas
        if (++n % 7 === 0) { const X = x + Math.cos(a) * lado * (v.w + 0.28), Z = lz - Math.sin(a) * lado * (v.w + 0.28); lado = -lado; if (!noCaminho(X, Z + FZ, 0.1)) est.push(new THREE.Matrix4().compose(new THREE.Vector3(X, 0.1 - nivela(X, Z + FZ), Z + FZ), q.setFromEuler(e.set((r() - 0.5) * 0.16, r() * 6, (r() - 0.5) * 0.16)), um)); }
      }
    }
  }
  for (const [ax, az, bx, bz, w] of CAIS) {
    const D = Math.hypot(bx - ax, bz - az), a = Math.atan2(bx - ax, bz - az);
    for (let d = 0; d <= D; d += 0.4) poe(ax + ((bx - ax) * d) / D, az + ((bz - az) * d) / D, a, w);
    for (let d = 0.5; d <= D + 0.1; d += 2.6) for (const s of [-1, 1]) { const X = ax + ((bx - ax) * d) / D + Math.cos(a) * s * (w + 0.25), Z = az + ((bz - az) * d) / D - Math.sin(a) * s * (w + 0.25); est.push(new THREE.Matrix4().compose(new THREE.Vector3(X, 0.1 - nivela(X, Z + FZ), Z + FZ), q.identity(), um)); }
  }
  [[NO, NOT], ["#695d49", "#8f8066"], ["#7f6f55", "#ad997a"]].forEach(([c, t], i) => L[i].length && S.g.add(instanced(viga(1, 0.09, 0.36, [0, 0, 0], [0, 0, 0], c, t, i), S.mat, L[i], true, DRAW.mid)));
  if (est.length) S.g.add(instanced(pau([0, -0.1, 0], 1.7, 0.085, [0, 0, 0], VE, VET), S.mat, est, true, DRAW.mid));
}
// ------------------------------------------------------------------ Porto das Estacas: a única terra que sobrou, e a vila que se mudou pra cima da água
export function palafita(S: Site, x: number, lz: number, ry: number, cor: string, corT: string, seed: number) {
  const p: Geo[] = [], A = 1.15, W = 3.5, D = 2.9, H = 2.0;
  for (const a of [-1.9, 0, 1.9]) for (const b of [-1.55, 1.9]) p.push(pau([a, -0.2, b], 2.9, 0.12, [0, 0, (a + b) * 0.01], VE, VET));
  for (const s of [-1, 1]) p.push(velha(4.2, 0.09, 0.09, [0, 0.3, s * 1.72], [0, 0, s * 0.42]));
  for (let i = 0; i < 11; i++) p.push(nova(4.4, 0.09, 0.4, [0, A, -1.8 + i * 0.41], [0, 0, 0], i + seed));
  p.push(wall(W, H, D, SURF.madeira, cor, corT, [0, A + H / 2, -0.25]));
  for (let i = 0; i < 9; i++) p.push(viga(0.09, H, 0.05, [-W / 2 + 0.2 + i * 0.39, A + H / 2, D / 2 - 0.23], [0, 0, 0], cor, corT, i));
  p.push(viga(0.8, 1.6, 0.08, [-0.7, A + 0.84, D / 2 - 0.18], [0, 0, 0], "#4a3626", "#6e5238"), viga(0.75, 0.62, 0.06, [0.85, A + 1.15, D / 2 - 0.18], [0, 0, 0], "#4a3626", "#6e5238"), chato(box(0.58, 0.46, 0.05), "#f0c060", [0.85, A + 1.15, D / 2 - 0.15], [0, 0, 0], "#ffe8a0"), viga(0.05, 0.46, 0.05, [0.85, A + 1.15, D / 2 - 0.11]));
  p.push(...roof({ w: W, d: D + 0.1, rise: 1.25, y: A + H, kind: "palha", seed, over: 0.45, gable: 0.35 }).map((g) => g.translate(0, 0, -0.25)));
  // escada pro bote de cada um
  for (const s of [-0.28, 0.28]) p.push(pau([1.5 + s, 0.4, 2.15], 1.7, 0.045, [0.2, 0, 0]));
  for (let i = 0; i < 4; i++) p.push(viga(0.6, 0.05, 0.08, [1.5, 0.05 + i * 0.32, 2.23 - i * 0.065]));
  p.push(...mv(bote(["#4a6a72", "#7a3e34", "#5a6a3e"][seed % 3], ["#7a9ea6", "#b06a5a", "#8c9e64"][seed % 3]), 2.6, 2.9, 1.2, NIVEL - 0.14));
  boia(S, p, x, lz, ry), fecha(S, x, lz, 4.4, 4, ry), S.lamps.push([x + 0.85, A + 1.1, lz + 1.5 + FZ]);
}
function porto(S: Site) {
  const p: Geo[] = [], r = rng(2011);
  palafita(S, 32, -55, 0.12, "#7a8a86", "#a8b8b0", 1), palafita(S, 40, -47.5, -0.1, "#9a7a54", "#c8a478", 2), palafita(S, 74, -57, -0.14, "#8a6a5c", "#b89280", 3), palafita(S, 83, -51, 0.1, "#7c8464", "#a8b088", 4);
  // o barco das Ilhas: pronto, de vela enrolada. Faz três anos que não sai
  boia(S, [...casco(8.2, 2.7, 1.05, "#4e5e6a", "#7c909c", "#5a4632", 0.62), nova(2.3, 0.08, 2, [0, 0.62, -2.4]), nova(2.4, 0.08, 1.2, [0, 0.62, 1.4]), pau([0, 3.0, 0.2], 5.2, 0.11, [0, 0, 0], NO, NOT), pau([0, 3.9, 0.2], 3.8, 0.07, [0, 0, 1.57], NO, NOT), pano(3.4, 0.34, 0.36, "#c8b88c", [0, 3.74, 0.24], [0, 0, 0], "#f0e4c0"), ...[-1.3, -0.4, 0.5, 1.4].map((a) => chato(box(0.05, 0.4, 0.42), "#7a5a38", [a, 3.74, 0.24])), ...[-1, 1].map((s) => tube([[0, 5.4, 0.2], [s * 1.2, 1.1, -1.6]], [0.02, 0.02], "#a89468", "#d8c89c", 4)), tube([[0, 5.4, 0.2], [0, 1.5, 4]], [0.02, 0.02], "#a89468", "#d8c89c", 4), ...mv(caixas(2020), 0, -2.6, 0.2, 0.66), pano(1.4, 0.7, 0.04, "#a83a2e", [0, 0.86, -4.1], [0.2, 0, 0], "#d8604c")], 60.6, -49.5, 0.04);
  for (const [x, z, a, c, t] of [[52.6, -58.4, 0.3, "#7a3e34", "#b06a5a"], [54, -48.6, 1.3, "#5a6a3e", "#8c9e64"], [60.2, -62.4, 0.2, "#8a7a4a", "#beac74"]] as const) boia(S, bote(c, t), x, z, a).position.y += NIVEL - 0.1;
  // a estacada: a beira inteira da vila é segura por pau, e dá nome ao lugar
  const E: Geo[] = [];
  for (let x = 30; x < 86; x += 0.36) for (let z = -72; z < -56; z += 0.25) if (agua(x, z + FZ) > 0.5) {
    if (CAIS0.every(([ax]) => Math.abs(x - ax) > 2.2)) E.push(pau([x, 0.08, z], 1.2 + r() * 0.35, 0.1 + r() * 0.03, [(r() - 0.5) * 0.12, 0, (r() - 0.5) * 0.12], r() < 0.3 ? NO : VE, r() < 0.3 ? NOT : VET));
    break;
  }
  mole(S, E);
  // peixe secando no sol, cesto, rede e barril: a rua do porto
  for (const [x, z] of [[53, -68.6], [80.4, -70]] as const) {
    for (const s of [-1, 1]) p.push(pau([x + s * 1.7, 0.95, z], 2.0, 0.07, [0, 0, 0], VE, VET));
    p.push(viga(3.7, 0.07, 0.07, [x, 1.78, z]), viga(3.7, 0.06, 0.06, [x, 1.2, z])), sombra(S, x, z, 1.8, 0.5);
    for (let i = 0; i < 10; i++) p.push(...peixe([x - 1.45 + i * 0.32, 1.5, z], 1, i), ...(i % 2 ? peixe([x - 1.4 + i * 0.32, 0.92, z], 0.9, i + 1) : []));
  }
  for (const [x, z, s] of [[62.2, -71, 1], [50.4, -70.2, 2], [32.6, -94, 3], [78, -96, 4]] as const) p.push(...mv([smooth(cyl(0.36, 0.27, 0.4, 14), "#a8843e", [0, 0.2, 0], 1, "#d8b46c", DETAIL.grass), ...[0, 1, 2, 3, 4].map((i) => smooth(ball(0.1), i % 2 ? "#8a9aa0" : "#a08e78", [Math.cos(i * 1.4) * 0.15, 0.42, Math.sin(i * 1.4) * 0.15], [0.7, 0.45, 1.7], "#dce8ec", DETAIL.none)), placed(barrelGeo(s + 40), [0.9, 0, 0.1], 0.95)], x, z, s)), sombra(S, x + 0.4, z, 1.1);
  p.push(...mv(caixas(2030), 34, -71, 0.4), ...mv(caixas(2031), 49, -92.6, 1.4), placed(woodpileGeo(35), [64, 0, -93.4], 0.9, 0.1)), sombra(S, 34, -71, 1.5), sombra(S, 49, -92.6, 1.5), sombra(S, 64, -93.4, 1.5);
  // a régua: até onde a água já veio, ano por ano
  p.push(viga(0.34, 3.0, 0.12, [59.6, 1.4, -67], [0, 0, 0], "#d8d0b8", "#f4eeda"), ...Array.from({ length: 13 }, (_, i) => chato(box(i % 4 ? 0.14 : 0.26, 0.035, 0.02), i === 9 ? "#b8382c" : "#3a342a", [59.6 - (i % 4 ? 0.07 : 0), 0.3 + i * 0.2, -66.93]))), sombra(S, 59.6, -67, 0.8);
  // a mesa do Januário, separada das outras; e a praça com fogo, onde o resto da vila se junta
  p.push(nova(1.0, 0.08, 0.8, [33, 0.72, -81.4]), pau([33, 0.36, -81.4], 0.7, 0.09), nova(0.5, 0.07, 0.5, [32, 0.4, -81]), ...[[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].map(([a, b]) => pau([32 + a, 0.2, -81 + b], 0.4, 0.03)), pot("#7a8a90", [33.2, 0.76, -81.3], 0.5)), sombra(S, 32.6, -81.4, 1.4, 0.5);
  for (const [x, z, a] of [[56, -80.4, 0.1], [61.4, -80.6, -0.1]] as const) p.push(...mv([nova(2.4, 0.09, 0.42, [0, 0.46, 0]), ...[-0.95, 0.95].map((d) => velha(0.12, 0.44, 0.36, [d, 0.22, 0]))], x, z, a)), sombra(S, x, z, 1.4, 0.5);
  add(S, p), fogo(S, 58.6, -82.2, 0.95, true);
  varalDeRede(S, 82.6, -88.6, 4.2, 1.2, 1), varalDeRede(S, 36, -76.6, 3.4, 1.4, 2);
  for (const [x, z] of [[34, -84.4], [48, -90.6], [64, -90.4], [77, -84], [50, -84], [59.4, -70.2], [54.6, -61], [59.4, -52]] as const) poste(S, x, z);
  poleiro(S, 85, -96 + FZ, "#2a6a78", "#5aa0ac"), placa(S, 28, -84.6, [0, Math.PI]);
}
// ------------------------------------------------------------------ 1 · Arrozal Afogado
function arrozal(S: Site) {
  const [cx, cz] = M.arrozal, r = rng(2021), t: Geo[] = [], pe: [number, number][] = [], p: Geo[] = [];
  // taipas: os quadros de arroz ainda estão marcados, com a água um palmo acima deles
  const qx = [-13, -6.5, 0, 6.5, 13], qz = [-9, -4, 4, 9.5];
  const seg = (x0: number, z0: number, x1: number, z1: number) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.1)); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, x = cx + x0 + (x1 - x0) * k, z = cz + z0 + (z1 - z0) * k; if (!noCaminho(x, z + FZ, 0.7) && r() > 0.06) t.push(smooth(ball(0.5), "#6a5638", [x, -0.02, z], x1 === x0 ? [0.55, 0.42, 1.45] : [1.45, 0.42, 0.55], "#9a845a", DETAIL.dirt ?? DETAIL.none)); } };
  for (const a of qx) for (let j = 0; j < 3; j++) seg(a, qz[j], a, qz[j + 1]);
  for (const b of qz) for (let i = 0; i < 4; i++) seg(qx[i], b, qx[i + 1], b);
  mole(S, t);
  for (let x = -12; x < 13; x += 0.95) for (let z = -8.2; z < 9; z += 1.05) if (Math.abs(((x + 13) % 6.5) - 0.2) > 0.6 && !noCaminho(cx + x, cz + z + FZ, 0.5) && r() < 0.55) pe.push([cx + x + (r() - 0.5) * 0.2, cz + z]);
  mato(S, pe, CELL.wheat ?? CELL.tall, 0.5, 0.62, "#8a8a44", "#dcd07c", r);
  // onze chapéus: quem acabava o serviço pendurava o seu
  for (let i = 0; i < 11; i++) { const x = cx - 7 + i * 1.35, z = cz - 5.4 + Math.sin(i * 1.7) * 0.18; if (noCaminho(x, z + FZ, 0.6)) continue; p.push(pau([x, 0.6, z], 1.3 + (i % 3) * 0.1, 0.045, [0, 0, (r() - 0.5) * 0.1], VE, VET), smooth(cyl(0.05, 0.34, 0.14, 14), "#b8963e", [x, 1.3 + (i % 3) * 0.05, z], 1, "#e8cc7c", DETAIL.grass), smooth(cyl(0.36, 0.38, 0.03, 14), "#b8963e", [x, 1.22 + (i % 3) * 0.05, z], 1, "#e8cc7c", DETAIL.grass)); }
  p.push(...mv([pau([0, 0.7, 0], 1.7, 0.035, [0, 0, 0.3], "#8a6440", "#b88e5e"), ferro(box(0.3, 0.05, 0.2), [-0.36, 1.46, 0.05], [0, 0, 0.3])], cx + 5, cz + 3, 0.4), ...mv(canoa(1), cx - 9, cz + 6.4, 0.7, -0.24));
  add(S, p), sombra(S, cx - 9, cz + 6.4, 1.6, 0.5);
}
// ------------------------------------------------------------------ 2 · Poço das Talhas
const talha = (k: number, s: number, cheia = true): Geo[] => [smooth(lathe([[0.001, 0], [0.24, 0], [0.42, 0.32], [0.46, 0.62], [0.36, 0.9], [0.25, 1.0], [0.29, 1.08], [0.23, 1.07], [0.2, 0.98]], 16), s % 3 ? BAR : "#8e5a40", [0, 0, 0], k, s % 3 ? BART : "#c08464", DETAIL.plaster), chato(cyl(0.21 * k, 0.21 * k, 0.02, 14), cheia ? "#2e4a3e" : "#2a1a12", [0, 0.97 * k, 0], [0, 0, 0], cheia ? "#6a9a82" : "#2a1a12"), chato(new THREE.TorusGeometry(0.44 * k, 0.02, 4, 18), "#e8d0a0", [0, 0.58 * k, 0], [Math.PI / 2, 0, 0])];
function talhas(S: Site) {
  const [cx, cz] = M.talhas, r = rng(2031), p: Geo[] = [];
  // água limpa ficou rara: a vila guardou a da chuva em talha. Duzentas, uma por casa
  for (let i = 0; i < 34; i++) {
    const a = i * 2.39996, d = 3.2 + 7 * Math.sqrt((i + 0.5) / 34), x = Math.round(cx + Math.cos(a) * d), z = Math.round(cz + Math.sin(a) * d * 0.8), k = 0.85 + r() * 0.4;
    if (noCaminho(x, z + FZ, 0.9)) continue;
    const vira = r() * 6;
    if (i % 6 === 4) p.push(...talha(k, i, false).map((g) => g.rotateX(1.45).rotateY(vira).translate(x, 0.42 * k, z)));
    else p.push(...talha(k, i).map((g) => g.translate(x, -0.03, z)));
    sombra(S, x, z, 0.95 * k, 0.6);
  }
  // o poço, tapado: a água salobra subiu por dentro dele
  for (let i = 0; i < 12; i++) p.push(pedra(0.62, 0.7, 0.36, [cx + Math.sin(i * 0.5236) * 1.15, 0.33, cz - 6 + Math.cos(i * 0.5236) * 1.15], [0, i * 0.5236, 0], i));
  p.push(...[-0.5, 0, 0.5].map((d, i) => velha(2.5, 0.09, 0.46, [cx, 0.72, cz - 6 + d], [0, 0.04 * i, 0], i)), viga(2.3, 0.08, 0.12, [cx, 0.8, cz - 6], [0, 0.9, 0]));
  add(S, p), sombra(S, cx, cz - 6, 2);
}
// ------------------------------------------------------------------ 3 · Curral Alagado
function curral(S: Site) {
  const [cx, cz] = M.curral, p: Geo[] = [], q: Geo[] = [];
  cerca(p, S, [[cx - 12, cz - 6], [cx - 9, cz - 10], [cx, cz - 11.4], [cx + 9, cz - 10], [cx + 12, cz - 5]], 2042, 0.22), cerca(p, S, [[cx - 12, cz + 4], [cx - 10, cz + 9], [cx - 3, cz + 10.4], [cx + 6, cz + 10]], 2043, 0.3);
  // o cocho, cheio de água; o gado que esperou a porteira abrir
  p.push(...mv([velha(3.2, 0.12, 0.9, [0, 0.24, 0]), ...[-1, 1].map((s) => velha(3.2, 0.5, 0.09, [0, 0.42, s * 0.42], [s * 0.18, 0, 0])), ...[-1, 1].map((s) => velha(0.09, 0.5, 0.9, [s * 1.58, 0.42, 0])), chato(box(3, 0.02, 0.76), "#3a5a4c", [0, 0.54, 0], [0, 0, 0], "#7aa48c")], cx + 5, cz - 6, 0.2)), sombra(S, cx + 5, cz - 6, 1.9);
  for (const [x, z, a] of [[-6, -4, 0.6], [6.4, 4.6, 2.2], [-3.4, 6.2, 4.1]] as const) {
    // costelas em arco saindo da lama, com o crânio de chifre na frente
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) q.push(...mv([tube([[0, 0.5 - i * 0.02, i * 0.26], [s * 0.36, 0.42, i * 0.26], [s * 0.42, 0.05, i * 0.27], [s * 0.24, -0.12, i * 0.28]], [0.035, 0.04, 0.035, 0.02], "#b9ae96", "#e4dac2", 5, 0, DETAIL.none, i)], cx + x, cz + z, a));
    q.push(...mv([tube([[0, 0.5, -0.1], [0, 0.42, 1.6]], [0.06, 0.04], "#b9ae96", "#e4dac2", 6, 0, DETAIL.none), ...caveira(0, -0.75, Math.PI, 1.1), ...[-1, 1].map((s) => tube([[s * 0.14, 0.34, -0.75], [s * 0.46, 0.46, -0.7], [s * 0.58, 0.72, -0.78]], [0.06, 0.045, 0.012], "#8a7a5c", "#d8ccac", 6, 0, DETAIL.none))], cx + x, cz + z, a)), sombra(S, cx + x, cz + z, 1.3, 0.45);
  }
  // a porteira, aberta pra fora: abriram, e nenhum boi quis entrar na água
  p.push(...mv([...[0.35, 0.7, 1.05].map((y) => velha(2.6, 0.11, 0.07, [1.3, y, 0])), velha(0.12, 1.1, 0.09, [0.05, 0.6, 0]), velha(0.12, 1.1, 0.09, [2.55, 0.6, 0]), velha(2.7, 0.09, 0.06, [1.3, 0.7, 0.05], [0, 0, 0.28])], cx + 9.4, cz + 7.6, -0.9), pau([cx + 9.3, 0.75, cz + 7.7], 1.7, 0.12, [0, 0, 0], VE, VET));
  add(S, p), mole(S, q);
}
// ------------------------------------------------------------------ 4 · Varal das Redes: acampamento de quem vive do que a água cobriu
function varal(S: Site) {
  const [cx, cz] = M.varal, r = rng(2051), p: Geo[] = [];
  varalDeRede(S, cx - 6, cz - 6.6, 5, 0.1, 3), varalDeRede(S, cx + 1.4, cz - 7.6, 5, -0.06, 4), varalDeRede(S, cx + 8.4, cz - 5, 4.4, -0.5, 5);
  barraca(S, cx - 8.4, cz + 4.6, 0.5, "#5a6a54", "#8a9a7c"), barraca(S, cx + 8, cz + 5.4, -0.6, "#7a5a3a", "#b08a5e");
  // tudo separado por tipo: portas, sinos, panelas. É assim que eles vendem
  for (let i = 0; i < 7; i++) p.push(viga(0.92, 0.09, 1.9, [cx - 2.4 + (r() - 0.5) * 0.12, 0.06 + i * 0.1, cz + 6.2], [0, (r() - 0.5) * 0.14, 0], ["#7a3e34", "#4a6a72", "#8a7a4a", "#5a6a3e"][i % 4], ["#a86a5c", "#7a9ea6", "#beac74", "#8c9e64"][i % 4], i), chato(ball(0.05), "#c8a04a", [cx - 2.05, 0.12 + i * 0.1, cz + 6.9], [0, 0, 0], "#ffe08a"));
  for (let i = 0; i < 5; i++) p.push(smooth(lathe([[0.001, 0.42], [0.1, 0.4], [0.15, 0.2], [0.24, 0.02], [0.21, 0]], 12), "#8a7034", [cx + 0.6 + (i % 3) * 0.55, i > 2 ? 0.4 : 0.02, cz + 6 + (i % 2) * 0.35], 0.9 + (i % 2) * 0.25, "#d8b45c", DETAIL.metal));
  for (let i = 0; i < 7; i++) p.push(smooth(lathe([[0.001, 0], [0.22, 0.02], [0.27, 0.2], [0.24, 0.2], [0.001, 0.05]], 12), i % 2 ? "#4a4a52" : "#9a5a34", [cx + 3.4 + (i % 4) * 0.5, i > 3 ? 0.2 : 0.02, cz + 6.6 + (i % 2) * 0.4], 1, i % 2 ? "#84848e" : "#d8905e", DETAIL.metal));
  p.push(...mv(bau(0, 0, 0, true), cx - 5, cz + 1.6, 0.6), ...mv(caixas(2052), cx + 5.6, cz - 1.8, 0.3), ...mv(canoa(2).map((g) => g.rotateZ(Math.PI).translate(0, 0.42, 0)), cx - 10.4, cz - 1, 0.3));
  add(S, p), fogo(S, cx + 1, cz + 2.4, 0.8, true);
  for (const [x, z, k] of [[-2.4, 6.2, 1.5], [1.2, 6.2, 1.2], [4.2, 6.8, 1.3], [5.8, -1.8, 1.5], [-10.4, -1, 1.7]] as const) sombra(S, cx + x, cz + z, k);
  poste(S, cx - 3.6, cz - 3.2);
}
// ------------------------------------------------------------------ 5 · Eira de Pedra: a única coisa da Várzea feita pra ficar quente e seca
function eira(S: Site) {
  const [cx, cz] = M.eira, r = rng(2061), l: Geo[] = [], p: Geo[] = [];
  l.push(pc(cyl(0.95, 0.95, 0.12, 14), "#8a8270", [cx, 0.06, cz], { surf: SURF.pedra, top: "#c0b69c" }));
  for (let k = 0; k < 4; k++) { const n = 8 + k * 6, r0 = 1.05 + k * 1.75, r1 = r0 + 1.65; for (let i = 0; i < n; i++) {
    const a0 = (i / n) * 6.283 + k * 0.2, a1 = ((i + 0.94) / n) * 6.283 + k * 0.2;
    if (r() < 0.05) continue;
    const s = new THREE.Shape(); s.moveTo(Math.cos(a0) * r0, Math.sin(a0) * r0); s.lineTo(Math.cos(a0) * r1, Math.sin(a0) * r1); s.lineTo(Math.cos((a0 + a1) / 2) * r1 * 1.006, Math.sin((a0 + a1) / 2) * r1 * 1.006); s.lineTo(Math.cos(a1) * r1, Math.sin(a1) * r1); s.lineTo(Math.cos(a1) * r0, Math.sin(a1) * r0);
    l.push(pc(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false }).rotateX(-Math.PI / 2), ["#8f8772", "#9a917a", "#857e6c"][(i * 3 + k) % 3], [cx, 0.01 + r() * 0.015, cz], { surf: SURF.pedra, top: ["#b9b098", "#c4baa0", "#aea68e"][(i * 3 + k) % 3], vary: 0.03 }));
  } }
  mole(S, l), S.bare(cx, cz + FZ, 9);
  // a medida do arroz, a pedra de debulhar e a palha que ninguém tirou
  p.push(...mv([smooth(cyl(0.42, 0.42, 1.5, 16), "#8a8474", [0, 0.44, 0], 1, "#bcb49e", DETAIL.stone, [0, 0, Math.PI / 2]), pau([0, 0.5, 0.9], 1.9, 0.05, [1.5, 0, 0])], cx - 5.4, cz - 4.4, 0.5), placed(hayGeo(3), [cx + 8.2, 0, cz - 5.4], 1.1, 0.4), placed(hayGeo(4), [cx + 9.6, 0, cz - 3.6], 0.9, 1.4), ...mv([velha(0.7, 0.5, 0.7, [0, 0.27, 0]), chato(box(0.56, 0.02, 0.56), "#c8a85a", [0, 0.5, 0], [0, 0, 0], "#ecd48c")], cx + 6.2, cz - 6.2, 0.3), ...[0, 1, 2].map((i) => sack("#a89668", [cx - 8.4 + i * 0.6, 0, cz - 4 + (i % 2) * 0.3], 1)), ...mv([pau([0, 0.8, 0], 1.7, 0.035, [0.25, 0, 0], "#8a6440", "#b88e5e"), smooth(cyl(0.05, 0.2, 0.4, 8), CAPIM, [0, 0.12, -0.18], 1, "#d8c888", DETAIL.grass)], cx - 7, cz + 6, 0.4));
  // casca de ovo, do tamanho de uma cabeça
  for (let i = 0; i < 6; i++) p.push(smooth(new THREE.SphereGeometry(0.2, 10, 6, 0, 6.283, 1.1, 2), "#d8d0b4", [cx + 7 + Math.cos(i * 1.1) * 0.7, 0.16, cz + 5.6 + Math.sin(i * 1.1) * 0.6], 1, "#f8f2dc", DETAIL.none, [r(), r(), r()]));
  add(S, p);
  for (const [x, z, k] of [[-5.4, -4.4, 1.3], [8.6, -4.8, 1.8], [6.2, -6.2, 0.8], [-7.8, -4, 1.1]] as const) sombra(S, cx + x, cz + z, k);
}
// ------------------------------------------------------------------ 6 · Enterro das Canoas
function canoas(S: Site) {
  const [cx, cz] = M.canoas, r = rng(2071), est: Geo[] = [];
  let n = 0;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) {
    const x = Math.round(cx - 11 + i * 4.4 + (j % 2) * 1.8), z = Math.round(cz - 9.4 + j * 6), a = 0.12 * Math.sin(i * 2 + j);
    if (noCaminho(x, z + FZ, 1.7) || agua(x, z + FZ) > BEIRA + 2) continue;
    n++;
    const solta = n % 6 === 3, y = agua(x, z + FZ) > 0.2 ? NIVEL - 0.12 : -0.02;
    est.push(pau([x + Math.sin(a) * 1.9, 0.5, z - 1.95], 1.9, 0.08, [0, 0, (r() - 0.5) * 0.14], VE, VET));
    if (solta) { boia(S, [tube([[x, 0.7, z - 1.95], [x + 0.3, 0.02, z - 1.3], [x + 0.1, NIVEL, z - 0.4]], [0.025, 0.025, 0.02], "#a89468", "#d8c89c", 4)]); continue; } // a corda arrebentou por dentro
    const c = [["#8a8a94", "#c8c8d4"], ["#a8946a", "#e0d0a4"], ["#7a8a6e", "#b4c4a4"]][n % 3];
    boia(S, [...canoa(n), pano(0.68, 0.2, 2.2, c[0], [0, 0.32, -0.1], [0, 0, 0], c[1]), ...[-0.7, 0.1, 0.8].map((d) => chato(box(0.74, 0.03, 0.05), "#7a6444", [0, 0.43, d])), ...[0, 1, 2, 3].map((k) => smooth(ball(0.07), ["#d8607a", "#f0d060", "#f4f0e8"][(k + n) % 3], [-0.12 + (k % 2) * 0.24, 0.45, 0.35 + k * 0.16], 1, "#ffffff", DETAIL.none)), tube([[0, 0.4, -1.5], [0.05, 0.5, -1.75], [0, 0.95 - y, -1.95]], [0.022, 0.022, 0.022], "#a89468", "#d8c89c", 4)], x, z, a).position.y += y;
    fecha(S, x, z, 0.7, 2.4, a), sombra(S, x, z, 1.5, 0.35);
  }
  mole(S, est);
  // a bancada onde se arruma cada um, e a pilha de canoa que ainda não tem dono
  add(S, [nova(2.6, 0.1, 1, [cx + 7, 0.8, cz + 2.4]), ...[-1.1, 1.1].flatMap((a) => [-0.36, 0.36].map((b) => velha(0.11, 0.78, 0.11, [cx + 7 + a, 0.39, cz + 2.4 + b]))), pano(0.9, 0.16, 0.6, "#c8c0a8", [cx + 6.4, 0.92, cz + 2.4], [0, 0.2, 0], "#f0ead4"), pot("#6a7a8a", [cx + 7.7, 0.85, cz + 2.3], 0.7), ...mv(canoa(4), cx + 10.4, cz + 3, 0.3, 0), ...mv(canoa(6), cx + 10.5, cz + 3, 0.42, 0.34)]), sombra(S, cx + 7, cz + 2.4, 1.6), sombra(S, cx + 10.4, cz + 3, 1.8), poste(S, cx + 4.6, cz + 3.4);
}
// ------------------------------------------------------------------ 7 · Várzea Velha: a vila inteira, do beiral pra cima
function varzea(S: Site) {
  const [cx, cz] = M.varzea, r = rng(2081);
  // telhado com a ponta da parede: o resto da casa está embaixo
  for (const [x, z, w, d, k, a, cor] of [[-10, -8, 5.6, 3.8, "telhaVelha", 0.06, "#a89878"], [8.4, 9.4, 5.8, 4.2, "telhaVelha", -0.1, "#b0a084"], [-10.4, 9, 5.2, 3.8, "palha", 0.14, "#9a8a6a"], [12, -7.4, 4.8, 3.6, "lasca", -0.05, "#a4947a"]] as const) {
    const g: Geo[] = [wall(w, 1.1, d, SURF.reboco, cor, "#d8ccb0", [0, 0.25, 0]), ...roof({ w, d, rise: 1.7, y: 0.72, kind: k, seed: Math.round(x + z) + 40, over: 0.4, gable: 0.35, sag: 0.16 })];
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) g.push(smooth(ball(0.24), i % 2 ? "#4e6032" : "#5c7038", [-w / 2 + 0.6 + r() * (w - 1), 0.75, s * (d / 2 + 0.28)], [1.5, 0.35, 0.7], "#7a8c4a", DETAIL.none));
    if (k === "telhaVelha") g.push(pc(box(0.7, 1.9, 0.7, 0.05), "#8a7a6c", [w * 0.28, 2.0, -0.5], { surf: SURF.alvenaria, top: "#b4a494" }), pc(box(0.86, 0.16, 0.86, 0.04), C.cut, [w * 0.28, 2.95, -0.5], { surf: SURF.pedra, top: C.cutT }));
    // ninho de garça na chaminé
    if (x < 0 && k === "telhaVelha") g.push(...Array.from({ length: 14 }, (_, i) => chato(cyl(0.03, 0.03, 0.9, 4), i % 2 ? "#8a7850" : "#a8946a", [w * 0.28 + Math.cos(i) * 0.3, 3.08 + (i % 3) * 0.05, -0.5 + Math.sin(i) * 0.3], [1.5, 0, i * 0.9])), ...[0, 1, 2].map((i) => smooth(ball(0.12), "#d8e0dc", [w * 0.28 + (i - 1) * 0.16, 3.2, -0.5 + (i % 2) * 0.14], [1, 1.25, 1], "#ffffff", DETAIL.none)));
    boia(S, g, cx + x, cz + z, a), fecha(S, cx + x, cz + z, w + 0.4, d + 0.4, a), sombra(S, cx + x, cz + z, w * 0.55, 0.5);
  }
  // o campanário, torto; o sino está na altura da água e ela é que toca
  const t: Geo[] = [];
  for (const a of [-1, 1]) for (const b of [-1, 1]) t.push(pc(box(0.42, 3.0, 0.42, 0.05), "#8c857c", [a * 0.95, 1.1, b * 0.95], { surf: SURF.cantaria, top: C.cutT }));
  t.push(pc(box(2.5, 0.3, 2.5, 0.05), C.cut, [0, 2.7, 0], { surf: SURF.pedra, top: C.cutT }), spire(1.9, 2.4, 4, "ardosia", [0, 2.8, 0], 7, Math.PI / 4), smooth(lathe([[0.001, 0.86], [0.18, 0.84], [0.28, 0.6], [0.36, 0.24], [0.52, 0], [0.46, 0]], 16), "#8a7034", [0, 0.12, 0], 1, "#dcb860", DETAIL.metal), pau([0, 1.1, 0], 2, 0.08, [0, 0, 1.57]), pau([0, 5.5, 0], 0.9, 0.04, [0, 0, 0], FE, FET), pau([0, 5.6, 0], 0.5, 0.035, [0, 0, 1.57], FE, FET));
  boia(S, mv(t, 0, 0, 0.3, 0, 0.05, 0.09), cx + 1, cz - 8.4), fecha(S, cx + 1, cz - 8.4, 2.4, 2.4), sombra(S, cx + 1, cz - 8.4, 2, 0.5);
  // o que ficou pra fora: ponta de lampião da rua, varal de roupa, porta que soltou e boia
  boia(S, [pau([cx - 4, 0.4, cz + 5.4], 1.5, 0.07, [0.06, 0, 0.1], FE, FET), ...lantern(cx - 4.1, 1.1, cz + 5.4), ...mv([viga(0.92, 0.09, 1.9, [0, 0, 0], [0, 0, 0], "#4a6a72", "#7a9ea6"), chato(ball(0.05), "#c8a04a", [0.34, 0.07, 0.1])], cx + 4.6, cz + 6.4, 0.7, NIVEL + 0.02), ...mv([smooth(cyl(0.3, 0.3, 0.7, 12), "#6a4e34", [0, 0, 0], 1, "#9a7a52", DETAIL.wood, [0, 0, 1.57])], cx - 6.4, cz + 1, 0.4, NIVEL)]);
}
// ------------------------------------------------------------------ 8 · Alambique
function alambique(S: Site) {
  const [cx, cz] = M.alambique, p: Geo[] = [], r = rng(2091);
  for (const a of [-3.2, 0, 3.2]) for (const b of [-2, 2]) p.push(pau([cx + a, 1.3, cz - 6.4 + b], 2.6, 0.12, [0, 0, 0], VE, VET));
  p.push(...mv(roof({ w: 7, d: 4.6, rise: 1.5, y: 2.55, kind: "palha", seed: 92, over: 0.5, gable: 0.4 }), cx, cz - 6.4)), sombra(S, cx - 1.8, cz - 6.4, 2.6, 0.6), sombra(S, cx + 1.8, cz - 6.4, 2.6, 0.6);
  // a caldeira de cobre, o pescoço e a serpentina, que ainda pinga
  const cobre = (g: Geo, q: V3, rr: V3 = [0, 0, 0]) => smooth(g, CO, q, 1, COT, DETAIL.metal, rr);
  p.push(...Array.from({ length: 10 }, (_, i) => pedra(0.6, 0.55, 0.34, [cx - 1.6 + Math.sin(i * 0.628) * 0.95, 0.26, cz - 6.2 + Math.cos(i * 0.628) * 0.95], [0, i * 0.628, 0], i)), cobre(lathe([[0.001, 0], [0.7, 0.04], [0.92, 0.42], [0.8, 0.86], [0.42, 1.12], [0.24, 1.3], [0.34, 1.6], [0.2, 1.84], [0.001, 1.9]], 20), [cx - 1.6, 0.5, cz - 6.2]), tube([[cx - 1.6, 2.32, cz - 6.2], [cx - 0.9, 2.42, cz - 6.1], [cx + 0.7, 1.62, cz - 6], [cx + 1.3, 1.3, cz - 6]], [0.13, 0.11, 0.08, 0.06], CO, COT, 9, 0, DETAIL.metal), smooth(cyl(0.7, 0.62, 1.15, 18), "#6a4e34", [cx + 1.5, 0.58, cz - 6], 1, "#9a7a52", DETAIL.wood), ...[0.25, 0.95].map((y) => ferro(new THREE.TorusGeometry(0.69, 0.03, 5, 22), [cx + 1.5, y, cz - 6], [Math.PI / 2, 0, 0])), ...[0, 1, 2].map((i) => cobre(new THREE.TorusGeometry(0.42, 0.045, 6, 18), [cx + 1.5, 1.16 + i * 0.1, cz - 6], [Math.PI / 2, 0, 0])));
  sombra(S, cx - 1.6, cz - 6.2, 1.5), sombra(S, cx + 1.5, cz - 6, 1.2);
  // tanque de melaço, aberto há sessenta anos: é ele que chama os mosquitos
  p.push(...mv([...[-1, 1].map((s) => velha(3.6, 0.7, 0.14, [0, 0.35, s * 1.05])), ...[-1, 1].map((s) => velha(0.14, 0.7, 2.1, [s * 1.8, 0.35, 0])), smooth(box(3.5, 0.05, 2), "#3e1c0a", [0, 0.56, 0], 1, "#8a4a18", DETAIL.none), ...[0, 1, 2, 3, 4].map((i) => smooth(ball(0.12), "#5a2c10", [-1.3 + i * 0.6, 0.59, Math.sin(i * 2) * 0.6], [1.2, 0.4, 1.2], "#b06a28", DETAIL.none))], cx + 5.6, cz + 5, 0.12)), sombra(S, cx + 5.6, cz + 5, 2.6);
  for (let i = 0; i < 9; i++) p.push(placed(barrelGeo(60 + i), [cx + 6 + (i % 3) * 0.95, 0, cz - 7.6 + Math.floor(i / 3) * 1.0], 1, i)), sombra(S, cx + 6 + (i % 3) * 0.95, cz - 7.6 + Math.floor(i / 3), 0.7);
  // cana cortada em feixe, e a moenda parada com uma dentro
  for (let k = 0; k < 3; k++) for (let i = 0; i < 9; i++) p.push(smooth(cyl(0.05, 0.05, 2.4, 6), i % 3 ? "#8a8a44" : "#a07a4a", [cx - 7 + (i % 5) * 0.12, 0.08 + Math.floor(i / 5) * 0.1, cz + 4 + k * 1.1 + (r() - 0.5) * 0.1], 1, "#d4cc84", DETAIL.none, [0, 0.1 * (i % 3), 1.57]));
  p.push(...[-0.5, 0, 0.5].map((d) => smooth(cyl(0.24, 0.24, 1.0, 14), "#7a5e40", [cx - 7 + d, 0.95, cz - 1.4], 1, "#a88a64", DETAIL.wood)), velha(2, 0.2, 0.8, [cx - 7, 0.36, cz - 1.4]), velha(2, 0.18, 0.7, [cx - 7, 1.54, cz - 1.4]), ...[-0.9, 0.9].map((d) => velha(0.18, 1.6, 0.6, [cx - 7 + d, 0.8, cz - 1.4])), viga(3.6, 0.12, 0.12, [cx - 7, 1.74, cz - 1.4], [0, 0.6, 0.06]));
  sombra(S, cx - 7, cz - 1.4, 1.6), sombra(S, cx - 7, cz + 5, 1.8, 0.5), add(S, p);
}
// ------------------------------------------------------------------ 9 · Jangada dos Catadores: feita só de porta alheia
function jangada(S: Site) {
  const [cx, cz] = M.jangada, r = rng(2101), q: Geo[] = [], p: Geo[] = [], COR = [["#6a443a", "#946a5c"], ["#54666a", "#82969a"], ["#786e50", "#a69a76"], ["#5a624a", "#868e70"], ["#7a6658", "#a48c7c"], ["#625444", "#8e7e68"]];
  for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const [c, t] = COR[(i * 5 + j * 3) % 6], x = -4.1 + i * 1.0, z = -2.9 + j * 1.95; q.push(viga(0.94, 0.1, 1.86, [x + (r() - 0.5) * 0.05, 0.07 + r() * 0.03, z], [0, (r() - 0.5) * 0.05, 0], c, t, i + j), chato(ball(0.055), "#b8904a", [x + 0.34, 0.16, z + 0.1], [0, 0, 0], "#ffe08a")); }
  for (let i = 0; i < 5; i++) q.push(smooth(cyl(0.3, 0.3, 0.75, 12), "#6a4e34", [-3.8 + i * 1.9, -0.12, 4.75], 1, "#9a7a52", DETAIL.wood, [0, 0, 1.57]));
  boia(S, q, cx, cz - 7, 0.06);
  // barraco com o leme do primeiro barco das Ilhas pregado na parede
  p.push(...mv([wall(3.2, 2, 2.2, SURF.madeira, "#7c6a50", "#a8947a", [0, 1.1, 0]), ...[0, 1, 2, 3].map((i) => viga(0.72, 1.7, 0.06, [-1.2 + i * 0.8, 1.05, 1.13], [0, 0, (i % 2 ? 0.03 : -0.02)], COR[(i * 2 + 1) % 6][0], COR[(i * 2 + 1) % 6][1], i)), viga(3.9, 0.1, 2.9, [0, 2.24, 0.1], [0.12, 0, 0], "#6a5a48", "#94826a"), pano(3.4, 0.06, 1.3, "#8a4a34", [0, 2.42, 0.3], [0.14, 0, 0], "#c07a5c"), ...[0, 1, 2, 3].map((i) => pau([0, 1.4, 1.22], 1.3, 0.035, [0, 0, i * 0.785], "#8a6440", "#c89a64")), smooth(new THREE.TorusGeometry(0.46, 0.055, 6, 20), "#8a6440", [0, 1.4, 1.22], 1, "#c89a64", DETAIL.wood)], cx - 1, cz - 8.2, 0.06)), sombra(S, cx - 1, cz - 8.2, 2.4);
  // a corrente do lagarto, a gamela dele, e o que não coube no varal
  for (let i = 0; i < 13; i++) p.push(ferro(new THREE.TorusGeometry(0.1, 0.03, 4, 9), [cx + 6 + i * 0.16, 0.07, cz + 4.6 + Math.sin(i * 0.5) * 0.4], [i % 2 ? 1.5 : 0.2, 0, 0]));
  p.push(pau([cx + 5.9, 0.5, cz + 4.6], 1.2, 0.14, [0, 0, 0], VE, VET), ...bau(cx + 3.6, cz - 6.6, -0.3), ...bau(cx - 7.4, cz + 3.4, 0.5, true), ...mv(caixas(2102), cx + 7.6, cz - 3, 0.7), ...[0, 1, 2, 3].map((i) => smooth(cyl(0.24, 0.24, 0.05, 14), "#b8b0a0", [cx - 6 + i * 0.12, 0.06 + i * 0.06, cz - 3.4], 1, "#ece6d8")), ...osso(cx + 8, cz + 5.6, 1), ...osso(cx + 7, cz + 6.2, 2.4), ...caveira(cx + 8.6, cz + 4.4, 2.2, 0.8));
  sombra(S, cx + 3.6, cz - 6.6, 1), sombra(S, cx - 7.4, cz + 3.4, 1), sombra(S, cx + 7.6, cz - 3, 1.5);
  add(S, p), poste(S, cx + 4.4, cz + 2.6), poste(S, cx - 4.6, cz - 2.8);
}
// ------------------------------------------------------------------ 10 · Tanque das Sanguessugas: a botica da Várzea criava aqui
function tanques(S: Site) {
  const [cx, cz] = M.tanques, p: Geo[] = [], r = rng(2111);
  for (const [x, z, a] of [[-7, -6.4, 0], [0, -7.6, 0.04], [7, -6, -0.05], [-6.6, 6.2, 0.05], [7.4, 5.6, 0]] as const) {
    if (noCaminho(cx + x, cz + z + FZ, 2)) continue;
    const g: Geo[] = [];
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.push(pedra(0.86, 0.6, 0.34, [-1.3 + i * 0.87, 0.28, s * 1.15], [0, 0, 0], i + Math.round(x))), i < 3 && g.push(pedra(0.34, 0.6, 0.74, [s * 1.58, 0.28, -0.75 + i * 0.75], [0, 0, 0], i + 7));
    g.push(smooth(box(2.9, 0.04, 2), "#2c1a18", [0, 0.44, 0], 1, "#5c3028", DETAIL.none));
    for (let i = 0; i < 6; i++) g.push(smooth(ball(0.09), "#1e1214", [(r() - 0.5) * 2.4, 0.46, (r() - 0.5) * 1.5], [2.2, 0.4, 0.8], "#5a3a38", DETAIL.none, [0, r() * 6, 0]));
    p.push(...mv(g, cx + x, cz + z, a)), sombra(S, cx + x, cz + z, 2.3);
  }
  // a prateleira de potes com pano na boca; todos furados de dentro pra fora
  p.push(...[0.5, 1.1].map((y) => velha(3, 0.08, 0.5, [cx - 1, y, cz + 7.2])), ...[-1.4, 1.4].map((d) => velha(0.1, 1.5, 0.5, [cx - 1 + d, 0.75, cz + 7.2])));
  for (let i = 0; i < 12; i++) p.push(smooth(lathe([[0.001, 0], [0.12, 0], [0.15, 0.1], [0.14, 0.26], [0.09, 0.32]], 10), i % 3 ? "#7a9a94" : "#8a7a5c", [cx - 2.2 + (i % 6) * 0.48, i > 5 ? 1.14 : 0.54, cz + 7.2], 1, i % 3 ? "#bcd8d0" : "#c4b490", DETAIL.none), ...(i % 4 ? [smooth(cyl(0.1, 0.13, 0.05, 10), "#c8c0a8", [cx - 2.2 + (i % 6) * 0.48, i > 5 ? 1.47 : 0.87, cz + 7.2], 1, "#f0ead4", DETAIL.cloth)] : []));
  add(S, p), sombra(S, cx - 1, cz + 7.2, 1.8);
}
// ------------------------------------------------------------------ 11 · Coreto
function coreto(S: Site) {
  const [x, z] = [M.coreto[0], M.coreto[1] - 7], p: Geo[] = [], q: Geo[] = [], r = rng(2121);
  p.push(pc(cyl(3.3, 3.45, 0.7, 8), "#8c857c", [0, 0.33, 0], { surf: SURF.cantaria, top: "#c0b8a8", r: [0, Math.PI / 8, 0] }), pc(cyl(3.2, 3.2, 0.06, 8), NO, [0, 0.71, 0], { surf: SURF.madeira, top: NOT, r: [0, Math.PI / 8, 0] }));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283, c = Math.sin(a) * 2.9, d = Math.cos(a) * 2.9;
    p.push(pc(cyl(0.1, 0.12, 2.6, 8), "#c8c0a8", [c, 2.0, d], { surf: SURF.madeira, top: "#f0e8d0" }));
    if (i !== 0) { const b = a + Math.PI / 8 * 2, e = [(Math.sin(a) + Math.sin(b)) * 1.45, (Math.cos(a) + Math.cos(b)) * 1.45], L = 2.2; if (i < 7) for (const y of [1.0, 1.5]) p.push(viga(L, 0.08, 0.08, [e[0], y, e[1]], [0, (a + b) / 2, 0], "#c8c0a8", "#f0e8d0")); }
  }
  p.push(spire(3.9, 2.0, 8, "telha", [0, 3.25, 0], 9, 0), pc(cyl(3.3, 3.3, 0.2, 8), "#c8c0a8", [0, 3.24, 0], { surf: SURF.madeira, top: "#f0e8d0" }), smooth(ball(0.2), C.gold, [0, 5.35, 0], [1, 1.2, 1], C.goldT, DETAIL.metal));
  // estante de partitura e a tuba, onde o músico largou
  p.push(pau([0.6, 1.2, 0.9], 1, 0.03, [0, 0, 0], FE, FET), viga(0.5, 0.36, 0.03, [0.6, 1.75, 0.94], [-0.4, 0, 0]), tube([[-0.9, 0.86, 0.6], [-1.2, 1.1, 0.6], [-1.0, 1.5, 0.6], [-0.7, 1.2, 0.62], [-0.8, 1.0, 0.7], [-0.6, 1.7, 0.75]], [0.05, 0.07, 0.08, 0.1, 0.13, 0.32], "#a8863c", "#f0cc70", 10, 0, DETAIL.metal));
  add(S, p, x, z), fecha(S, x, z, 5.8, 5.8), sombra(S, x, z, 4.6, 0.7);
  // as cadeiras da plateia, em fila, com água na canela
  for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) {
    const X = M.coreto[0] - 7.2 + i * 1.8, Z = M.coreto[1] + 3.4 + j * 2;
    if (noCaminho(X, Z + FZ, 0.6) || r() < 0.24) continue;
    const cai = r() < 0.2, g = [nova(0.46, 0.06, 0.44, [0, 0.44, 0], [0, 0, 0], i), nova(0.46, 0.52, 0.05, [0, 0.74, 0.21], [0.1, 0, 0], i), ...[-0.18, 0.18].flatMap((a) => [-0.17, 0.17].map((b) => velha(0.05, 0.44, 0.05, [a, 0.22, b])))];
    q.push(...mv(g, X, Z, (r() - 0.5) * 0.4, cai ? 0.25 : 0, cai ? 1.4 : 0)), S.block(Math.round(X), Math.round(Z) + FZ, 0.3);
  }
  mole(S, q);
}
// ------------------------------------------------------------------ 12 · Dique Rompido
function dique(S: Site) {
  const [cx, cz] = M.dique, r = rng(2131), sacos: THREE.Matrix4[] = [], p: Geo[] = [];
  // onze mil sacos de areia, uma noite. Aguentou até de manhã
  for (let x = cx - 19; x <= cx + 17; x += 0.62) {
    const z = cz - 9.6 + Math.sin(x * 0.16) * 1.4, vao = Math.abs(x - cx - 1), alt = vao < 3.4 ? 0 : vao < 5 ? 1 : vao < 6.4 ? 2 : 4;
    for (let y = 0; y < alt; y++) for (const d of [-0.42, 0.42]) if (y < 3 || d < 0) sacos.push(new THREE.Matrix4().compose(new THREE.Vector3(x + (y % 2) * 0.3 + (r() - 0.5) * 0.08, 0.06 + y * 0.25, z + d * (1 - y * 0.18) + FZ), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (r() - 0.5) * 0.3, 0)), new THREE.Vector3(1, 1, 1)));
    if (alt > 1) S.block(x, z + FZ, 0.6), sombra(S, x, z, 1.1, 0.35);
  }
  for (let i = 0; i < 26; i++) sacos.push(new THREE.Matrix4().compose(new THREE.Vector3(cx + 1 + (r() - 0.5) * 8, 0.02, cz - 6 + r() * 5 + FZ), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 6, (r() - 0.5) * 0.4)), new THREE.Vector3(1, 0.9, 1)));
  S.g.add(repete(merge([smooth(ball(0.36), "#94835e", [0, 0.1, 0], [1.05, 0.42, 0.66], "#cfc096", DETAIL.cloth), smooth(ball(0.08), "#94835e", [0.36, 0.12, 0], [1, 0.8, 1.6], "#cfc096", DETAIL.cloth)]), S.mat, sacos));
  // pás fincadas, uma por pessoa; o carrinho; a estaca-mestra que quebrou
  for (let i = 0; i < 9; i++) { const x = cx - 13 + i * 1.5, z = cz - 6.4 + Math.sin(i * 2) * 0.4; if (Math.abs(x - cx - 1) > 3 && !noCaminho(x, z + FZ, 0.5)) p.push(...mv([pau([0, 0.75, 0], 1.3, 0.035, [0, 0, (r() - 0.5) * 0.3], "#8a6440", "#b88e5e"), ferro(box(0.24, 0.36, 0.04), [0, 0.08, 0]), pau([0, 1.4, 0], 0.26, 0.03, [0, 0, 1.57], "#8a6440", "#b88e5e")], x, z, r() * 3)); }
  p.push(...mv([velha(0.9, 0.09, 1.2, [0, 0.5, 0]), ...[-1, 1].map((s) => velha(0.07, 0.36, 1.3, [s * 0.46, 0.66, 0], [0, 0, s * -0.3])), ...[-1, 1].map((s) => pau([s * 0.36, 0.5, 1.1], 1.4, 0.035, [1.5, 0, 0])), smooth(new THREE.TorusGeometry(0.28, 0.06, 6, 16), VE, [0, 0.3, -0.85], 1, VET, DETAIL.wood, [0, Math.PI / 2, 0])], cx + 9, cz - 5.6, 0.7), pau([cx - 2.6, 0.7, cz - 9.6], 1.7, 0.22, [0, 0, -0.35], VE, VET), pau([cx + 4.8, 0.55, cz - 9.2], 1.4, 0.22, [0, 0, 0.4], VE, VET));
  for (let i = 0; i < 10; i++) p.push(...osso(cx + (r() - 0.5) * 18, cz + 3 + r() * 6, r() * 6, 0.9));
  add(S, p), sombra(S, cx + 9, cz - 5.6, 1.2);
}
// ------------------------------------------------------------------ Moinho Submerso (masmorra que ainda vem): o térreo já é brejo
function moinho(S: Site, spin: WorldBuild["spinners"]) {
  const [x, z] = M.moinho, W = 9.4, D = 6.6, h = house({ w: W, d: D, floors: 2, h: 2.5, roof: "telhaVelha", walls: "pedra", seed: 2141, dark: true, flowers: false, moss: 1, shutter: "#4a5a4e", rise: 3.2, chimney: null, door: 1.4 });
  // afundado até o meio do primeiro andar, um tanto torto
  boia(S, mv(h.geo, 0, 0, 0, -1.35, 0, 0.022), x, z), fecha(S, x, z, W, D), sombra(S, x, z, 6, 0.6);
  // a roda: três metros de raio, e gira. Pro lado errado
  const g: Geo[] = [], R = 2.7;
  for (const s of [-0.55, 0.55]) g.push(smooth(new THREE.TorusGeometry(R, 0.1, 6, 40), VE, [0, 0, s], 1, VET, DETAIL.wood), smooth(new THREE.TorusGeometry(R * 0.72, 0.07, 6, 32), VE, [0, 0, s], 1, VET, DETAIL.wood));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; for (const s of [-0.55, 0.55]) g.push(velha(R, 0.13, 0.1, [Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5, s], [0, 0, a])); }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; g.push(velha(0.66, 0.06, 1.24, [Math.cos(a) * R * 0.88, Math.sin(a) * R * 0.88, 0], [0, 0, a + 0.5], i)); if (i % 3 === 0) g.push(smooth(ball(0.2), "#5a7038", [Math.cos(a) * R, Math.sin(a) * R, 0], [1.2, 0.6, 2.4], "#9ab060", DETAIL.none)); }
  g.push(smooth(cyl(0.24, 0.24, 1.9, 12), "#6a543a", [0, 0, 0], 1, "#9a8060", DETAIL.wood, [Math.PI / 2, 0, 0]));
  // instância de uma só: assim o relevo é somado pelo meio da roda, e ela gira sem entortar
  const m = new THREE.InstancedMesh(merge(g), S.mat, 1), pai = new THREE.Group(), wx = x - 3, wz = z + D / 2 + 1 + FZ;
  m.setMatrixAt(0, new THREE.Matrix4()), m.frustumCulled = false;
  pai.position.set(wx, 1.25 - nivela(wx + IX, wz + IZ), wz), m.castShadow = m.receiveShadow = true, m.userData.soft = true, pai.add(m), S.g.add(pai), spin.push({ obj: m, speed: -0.32 });
  fecha(S, x - 3, z + D / 2 + 1, 5.4, 1.4);
  // o portal que se vê: a água bate na verga
  boia(S, [chato(arch(1.9, 1.5, 0.2), "#0a100e", [x + 2.6, -0.5, z + D / 2 + 0.12]), ...[-1, 1].map((s) => pc(box(0.4, 1.9, 0.5, 0.05), C.cut, [x + 2.6 + s * 1.15, 0.3, z + D / 2 + 0.2], { surf: SURF.pedra, top: C.cutT })), pc(box(2.9, 0.42, 0.55, 0.05), C.cut, [x + 2.6, 1.32, z + D / 2 + 0.2], { surf: SURF.pedra, top: C.cutT }), ...mv(bote("#5a4a3a", "#8a765e"), x + 6.8, z + 5.2, 0.5, NIVEL - 0.1)]);
  // corda nova de catador: do mourão no seco até a soleira, debaixo d'água
  mole(S, [pau([x + 1.2, 0.55, z + 8.6], 1.3, 0.09, [0, 0, 0.06], VE, VET), smooth(new THREE.TorusGeometry(0.13, 0.03, 6, 14), "#b89c68", [x + 1.2, 0.85, z + 8.6], 1, "#e0c890", DETAIL.none, [Math.PI / 2, 0, 0]), tube([[x + 1.24, 0.85, z + 8.5], [x + 1.4, 0.34, z + 7.6], [x + 1.7, 0.12, z + 6.6], [x + 2.0, 0.02, z + 5.4], [x + 2.3, -0.1, z + 4.4], [x + 2.5, -0.35, z + 3.6]], [0.034, 0.034, 0.034, 0.034, 0.034, 0.034], "#b89c68", "#e0c890", 6)]);
  for (let i = 0; i < 5; i++) add(S, [sack("#a89c78", [0, 0, 0], 1)], x + 4.4 + (i % 3) * 0.55, z + 9.4 + Math.floor(i / 3) * 0.5);
  sombra(S, x + 5, z + 9.6, 1.4);
}
// ------------------------------------------------------------------ Comporta do Moinho: a saída do brejo, e quem deita nela
function comporta(S: Site) {
  const [cx, cz] = [M.comporta[0], 113], p: Geo[] = [], r = rng(2151);
  for (const s of [-1, 1]) {
    // muralha baixa que vem da encosta e o pilar de cada lado
    for (let i = 0; i < 5; i++) for (let y = 0; y < 3; y++) p.push(pedra(1.7, 0.72, 1.1, [cx + s * (5.4 + i * 1.7 + (y % 2) * 0.5), 0.2 + y * 0.66, cz + (r() - 0.5) * 0.12], [0, (r() - 0.5) * 0.05, 0], i * 3 + y));
    for (let y = 0; y < 5; y++) p.push(pedra(1.5, 0.86, 1.6, [cx + s * 3.6, 0.2 + y * 0.82, cz], [0, y * 0.03, 0], y + 3));
    p.push(pc(box(1.8, 0.3, 1.9, 0.06), C.cut, [cx + s * 3.6, 4.0, cz], { surf: SURF.pedra, top: C.cutT }));
    for (let i = 0; i < 9; i++) S.block(cx + s * (3 + i * 1.1), cz + FZ, 0.8);
    sombra(S, cx + s * 4, cz, 2.2);
  }
  // a porta de água, erguida: ele abriu, sim
  p.push(viga(8.4, 0.4, 0.5, [cx, 4.35, cz], [0, 0, 0], VE, VET), ...Array.from({ length: 6 }, (_, i) => velha(0.92, 2.1, 0.2, [cx - 2.35 + i * 0.94, 3.05, cz], [0, 0, 0], i)), ...[2.4, 3.6].map((y) => ferro(box(5.7, 0.16, 0.06), [cx, y, cz + 0.13])), ...[-1.6, 1.6].map((d) => ferro(cyl(0.07, 0.07, 1.6, 8), [cx + d, 4.6, cz])));
  // a manivela, com marca de mão na ferrugem
  p.push(ferro(cyl(0.3, 0.3, 0.3, 14), [cx + 3.6, 4.4, cz + 0.4], [Math.PI / 2, 0, 0]), ferro(new THREE.TorusGeometry(0.62, 0.06, 6, 20), [cx + 3.6, 4.4, cz + 0.62]), ...[0, 1, 2].map((i) => ferro(box(1.2, 0.07, 0.07), [cx + 3.6, 4.4, cz + 0.62], [0, 0, i * 1.047])));
  add(S, p);
  for (let i = -3; i <= 3; i++) S.block(cx + i, cz + FZ, 0.6);
  // o que sobrou de quem foi olhar por que a água não descia
  const q: Geo[] = [];
  for (let i = 0; i < 16; i++) q.push(...osso(cx + (r() - 0.5) * 15, cz - 11 + r() * 8, r() * 6, 1 + r() * 0.3));
  q.push(...caveira(cx - 5, cz - 6, 0.5), ...caveira(cx + 6.4, cz - 8, -0.8), ...caveira(cx + 5.2, cz - 4.6, 2));
  mole(S, q);
  // a coleirinha do filhote e a gamela com nome
  add(S, mv([velha(0.9, 0.1, 0.5, [0, 0.06, 0]), ...[-1, 1].map((s) => velha(0.9, 0.22, 0.07, [0, 0.16, s * 0.24])), ...[-1, 1].map((s) => velha(0.07, 0.22, 0.5, [s * 0.44, 0.16, 0])), chato(box(0.5, 0.08, 0.02), "#e8dcc0", [0, 0.18, 0.285])], cx - 7, cz - 12, 0.3));
  boia(S, mv(canoa(5), cx + 8.6, cz - 6, 0.9, NIVEL - 0.1, 0, 0.5)), fecha(S, cx + 8.6, cz - 6, 0.8, 2.6, 0.9);
}
// ------------------------------------------------------------------ Aterro Velho e beira dos caminhos
function aterro(S: Site) {
  const p: Geo[] = [];
  // pedra do aqueduto, que desceu com a água lá da Estrada Velha: uma aduela inteira e o cano de barro
  p.push(...mv([pc(arch(2.6, 1.7, 0.9), C.cut, [0, 0, 0], { surf: SURF.cantaria, top: C.cutT })].map((g) => g.rotateX(-1.25)), 1.2, -108.6, 0.5, 0.35), pedra(1.5, 0.8, 1, [3.6, 0.3, -110.4], [0.2, 0.5, 0.1], 2), pedra(1.1, 0.7, 0.9, [4.6, 0.25, -108.2], [0, 1.1, 0.2], 4), smooth(new THREE.CylinderGeometry(0.42, 0.42, 1.8, 14, 1, true), BAR, [3.2, 0.36, -107.4], 1, BART, DETAIL.plaster, [0, 0.7, 1.57]));
  add(S, p), sombra(S, 1.6, -108.8, 1.9), sombra(S, 3.9, -109, 1.9);
}
export function* buildMarcosBrejo(S: Site, spin: WorldBuild["spinners"]): Generator<void> {
  const na = (id: string, ...f: ((S: Site) => void)[]) => { [IX, IZ] = ILHAS.brejo.desl(id); naIlha(S, "brejo", FZ, noCaminho0, id, ...f); IX = IZ = 0; };
  usaMapa(FZ, noCaminho0);
  passarelas(S);
  na("norte", aterro); yield; na("porto", porto); yield; na("arrozal", arrozal); yield; na("talhas", talhas); yield; na("curral", curral); yield; na("varal", varal); yield; na("eira", eira); yield; na("canoas", canoas); yield; na("varzea", varzea); yield; na("alambique", alambique);
  na("jangada", jangada); yield; na("tanques", tanques); yield; na("coreto", coreto); yield; na("dique", dique); yield; na("sul", (D) => moinho(D, spin), comporta);
  yield;
  yield* brejoNovos(S);
}

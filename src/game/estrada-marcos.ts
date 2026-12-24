import * as THREE from "three";
import { DETAIL } from "./detail";
import { C, arch, drum, house, pc, roof, wall } from "./kit";
import { SURF } from "./surface";
import { barrelGeo, crateGeo, hayGeo, rng, woodpileGeo } from "./props";
import { boulder, deadTree, placed, tube } from "./flora";
import { type Site, add as addW, ball, box, carroca, cyl, den, lathe, lowWall, pot, ruinTower, sack, smooth, tenda } from "./village";
import { ATERRO, EZ as EZ0, MARCOS as M, estradaX, noCaminho as noCaminho0 } from "../sim/data/estrada";

// Construções e marcos da Estrada Velha, um grupo por lugar de caça. Posições em z local (o meio do mapa é OZ).
// Aqui só se desenha: o que fica na altura do corpo vira parede sozinho (solid.ts).
// Os ajudantes (paliçada, fogo, barraca, muro…) servem a outro mapa também: `usaMapa` diz onde fica o meio dele.
let OZ = EZ0, noCaminho = noCaminho0;
export const usaMapa = (oz: number, nc: typeof noCaminho0) => void ((OZ = oz), (noCaminho = nc));
type V3 = [number, number, number];
type Geo = THREE.BufferGeometry;
type P2 = readonly [number, number];
const WD = "#5a4330", WDT = "#80644a", RED = "#8a2f2a", REDT = "#b04a3c", BLUE = "#2f55a8", BLUET = "#4a74c8", CAL = "#b9ae96", CALT = "#d2c8b0";

export const add = (S: Site, p: Geo[], x = 0, lz = 0, ry = 0) => addW(S, p, x, lz + OZ, ry);
export const mv = (g: Geo[], x: number, z: number, ry = 0, y = 0, rx = 0, rz = 0): Geo[] => {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), new THREE.Vector3(1, 1, 1));
  return g.map((q) => q.applyMatrix4(m));
};
export const sombra = (S: Site, x: number, lz: number, r: number, k = 0.65) => (S.shade(x, lz + OZ, r, k), S.bare(x, lz + OZ, r * 0.62));
export const pau = (p: V3, h: number, r = 0.08, rot: V3 = [0, 0, 0], c = WD, t = WDT) => smooth(cyl(r * 0.9, r * 1.1, h, 7), c, p, 1, t, DETAIL.wood, rot);
export const viga = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], c = WD, t = WDT, seed = 1) => pc(box(w, h, d, 0.03), c, p, { surf: SURF.madeira, top: t, r, seed });
export const pedra = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0], seed = 1) => pc(box(w, h, d, 0.06), "#857c71", p, { surf: SURF.pedra, top: "#aca192", r, seed, moss: seed % 3 ? undefined : "#7a7c40" });

// ------------------------------------------------------------------ peças que se repetem
// paliçada: troncos apontados ao longo de uma linha; onde passa caminho (ou em `vaos`), abre
export function palicada(S: Site, pts: P2[], vaos: [number, number, number][] = [], h = 2.3, c = "#6a4a2e", t = "#8a6440") {
  const p: Geo[] = [], r = rng(Math.round(pts[0][0] * 31 + pts[0][1] * 7) + 5);
  for (let k = 0; k + 1 < pts.length; k++) {
    const [ax, az] = pts[k], [bx, bz] = pts[k + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 0.5));
    for (let i = 0; i < n; i++) {
      const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n;
      if (noCaminho(x, z + OZ, 0.9) || vaos.some(([vx, vz, vr]) => Math.hypot(x - vx, z - vz) < vr)) continue;
      const H = h + (r() - 0.5) * 0.4, tilt = (r() - 0.5) * 0.07;
      p.push(smooth(cyl(0.21, 0.24, H, 7), c, [x, H / 2, z], 1, t, DETAIL.bark, [tilt, r() * 6, tilt]), smooth(new THREE.ConeGeometry(0.215, 0.5, 7), "#a8906a", [x, H + 0.24, z], 1, "#c4aa80", DETAIL.wood, [tilt, 0, tilt]));
      if (i % 2 === 0) S.shade(x, z + OZ, 1, 0.5), S.bare(x, z + OZ, 0.7);
    }
  }
  if (p.length) add(S, p);
}
export const anel = (cx: number, cz: number, rx: number, rz: number, a0 = 0, a1 = Math.PI * 2, n = 26): P2[] => Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(a0 + ((a1 - a0) * i) / n) * rx, cz + Math.sin(a0 + ((a1 - a0) * i) / n) * rz]);
// bandeira num mastro
export function bandeira(h: number, c: string, t: string): Geo[] {
  const f = new THREE.PlaneGeometry(1.25, 0.8, 8, 1), ps = f.attributes.position;
  for (let i = 0; i < ps.count; i++) ps.setZ(i, Math.sin(ps.getX(i) * 4.4) * 0.1);
  return [pau([0, h / 2, 0], h, 0.055), pc(f, c, [0.66, h - 0.5, 0], { surf: SURF.pano, top: t, vary: 0 }), smooth(ball(0.09), C.gold, [0, h + 0.05, 0])];
}
// torre de vigia de madeira
export function vigia(S: Site, x: number, lz: number, ry: number, c: string, t: string) {
  const p: Geo[] = [];
  for (const a of [-1, 1]) for (const b of [-1, 1]) p.push(pau([a * 0.92, 1.75, b * 0.92], 3.6, 0.11, [b * -0.07, 0, a * 0.07]));
  for (const y of [0.9, 2.3]) for (const s of [-1, 1]) p.push(viga(2, 0.1, 0.1, [0, y, s * 0.95], [0, 0, s * 0.5 * (y > 1 ? 1 : -1)]), viga(0.1, 0.1, 2, [s * 0.95, y, 0], [s * 0.5, 0, 0]));
  for (let i = 0; i < 7; i++) p.push(viga(0.31, 0.09, 2.3, [-0.96 + i * 0.32, 3.45, 0], [0, 0, 0], C.plank, C.plankT, i));
  for (const s of [-1, 1]) p.push(viga(2.3, 0.09, 0.08, [0, 4.2, s * 1.08]), viga(0.08, 0.09, 2.3, [s * 1.08, 4.2, 0]), viga(2.3, 0.4, 0.05, [0, 3.85, s * 1.1], [0, 0, 0], c, t));
  for (const a of [-1, 1]) for (const b of [-1, 1]) p.push(pau([a * 1.05, 4.35, b * 1.05], 1.9, 0.06));
  p.push(...roof({ w: 2.2, d: 2.4, rise: 0.8, y: 5.2, kind: "lasca", seed: Math.round(x + 50), over: 0.3, gable: 0.25 }));
  for (const s of [-0.22, 0.22]) p.push(pau([s, 1.75, 1.35], 3.7, 0.04, [-0.12, 0, 0]));
  for (let i = 0; i < 9; i++) p.push(pau([0, 0.35 + i * 0.38, 1.53 - i * 0.045], 0.5, 0.025, [0, 0, Math.PI / 2]));
  p.push(...mv(bandeira(2.2, c, t), 0, 0, 0, 5.9));
  add(S, p, x, lz, ry);
  sombra(S, x, lz, 2.2);
}
// fogueira com pedras em volta
export function fogo(S: Site, x: number, lz: number, k = 1, panela = false) {
  const p: Geo[] = [];
  for (let i = 0; i < 11; i++) p.push(placed(boulder(170 + i, 1, "#6e6862", "#9d958b", null), [Math.cos(i * 0.571) * 0.8 * k, 0.05, Math.sin(i * 0.571) * 0.8 * k], (0.2 + (i % 3) * 0.03) * k, i));
  for (let i = 0; i < 6; i++) p.push(smooth(cyl(0.07, 0.09, 1.05 * k, 7), "#3a2618", [Math.cos(i * 1.047) * 0.2, 0.26 * k, Math.sin(i * 1.047) * 0.2], 1, "#6a3a1e", DETAIL.bark, [Math.sin(i * 1.047) * -0.9, 0, Math.cos(i * 1.047) * 0.9]));
  if (panela) {
    for (let i = 0; i < 3; i++) p.push(tube([[Math.cos(i * 2.09) * 0.95, 0, Math.sin(i * 2.09) * 0.95], [0, 1.9, 0]], [0.045, 0.035], WD, WDT, 6));
    p.push(smooth(lathe([[0.001, 0], [0.2, 0.03], [0.32, 0.2], [0.29, 0.42], [0.33, 0.46], [0.28, 0.45], [0.001, 0.4]], 14), "#3a3a44", [0, 0.88, 0], 1, "#5a5a66", DETAIL.metal));
  }
  add(S, p, x, lz);
  S.block(x, lz + OZ, 0.6);
  sombra(S, x, lz, 2.4 * k, 0.6);
  S.flame([x, 0.42 * k, lz + OZ], 1.5 * k, 11);
}
export function barraca(S: Site, x: number, lz: number, ry: number, c: string, t: string) {
  add(S, tenda(c, t), x, lz, ry);
  for (const d of [-0.9, 0.9]) S.block(x + d * Math.sin(ry), lz + OZ + d * Math.cos(ry), 0.95);
  sombra(S, x, lz, 2.9, 0.7);
}
// tenda grande de campanha: planta quadrada, pano listrado, beiral
export function pavilhao(S: Site, x: number, lz: number, w: number, d: number, c1: string, c2: string) {
  const p: Geo[] = [], H = 2.3, n = Math.round(w / 0.55);
  for (let i = 0; i < n; i++) p.push(pc(box(w / n + 0.02, H, 0.08), i % 2 ? c1 : c2, [-w / 2 + ((i + 0.5) * w) / n, H / 2, -d / 2], { surf: SURF.pano, vary: 0.02 }));
  const m = Math.round(d / 0.55);
  for (const s of [-1, 1]) for (let i = 0; i < m; i++) p.push(pc(box(0.08, H, d / m + 0.02), i % 2 ? c1 : c2, [(s * w) / 2, H / 2, -d / 2 + ((i + 0.5) * d) / m], { surf: SURF.pano, vary: 0.02 }));
  for (const s of [-1, 1]) p.push(pc(box(w * 0.27, H, 0.08), c1, [s * w * 0.365, H / 2, d / 2], { surf: SURF.pano, top: c2 }));
  // teto de quatro águas
  const top = 1.35, o = 0.35;
  for (let k = 0; k < 4; k++) {
    const W = (k % 2 ? d : w) + o * 2, D = (k % 2 ? w : d) / 2 + o, L = Math.hypot(D, top), q = Math.round(W / 0.55);
    for (let i = 0; i < q; i++) {
      const u0 = (i / q - 0.5) * W, u1 = ((i + 1) / q - 0.5) * W, g = new THREE.BufferGeometry();
      const V = [u0, 0, D, u1, 0, D, 0, top, 0];
      g.setAttribute("position", new THREE.Float32BufferAttribute(V, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, L], 2));
      g.computeVertexNormals();
      p.push(...mv([pc(g, i % 2 ? c1 : c2, [0, 0, 0], { surf: SURF.pano, vary: 0.02 })], 0, 0, (k * Math.PI) / 2, H));
    }
    p.push(...mv([pc(box(W, 0.32, 0.05), c1, [0, H - 0.14, D], { surf: SURF.pano, top: c2 })], 0, 0, (k * Math.PI) / 2));
  }
  p.push(smooth(ball(0.13), C.gold, [0, H + top + 0.08, 0]), pc(box(1.1, 1.9, 0.05), "#1e1814", [0, 0.95, d / 2 - 0.4], { tex: 0 }));
  add(S, p, x, lz);
  for (let i = Math.ceil(-w / 2); i <= w / 2; i++) for (let j = Math.ceil(-d / 2); j <= d / 2; j++) S.block(x + i, lz + OZ + j, 0.45);
  sombra(S, x, lz, Math.max(w, d) * 0.8, 0.7);
}
export const bau = (x: number, z: number, ry: number, aberto = false): Geo[] => {
  const p = [pc(box(0.95, 0.5, 0.6, 0.04), "#6a4226", [0, 0.25, 0], { surf: SURF.madeira, top: "#8a5c36" })];
  const lid = [smooth(new THREE.CylinderGeometry(0.31, 0.31, 0.95, 12, 1, false, 0, Math.PI), "#70482a", [0, 0, 0], 1, "#94643a", DETAIL.wood, [0, 0, Math.PI / 2])];
  p.push(...mv(lid, 0, aberto ? -0.3 : 0, 0, aberto ? 0.72 : 0.48, aberto ? -1.2 : 0));
  for (const s of [-0.36, 0, 0.36]) p.push(pc(box(0.09, 0.54, 0.64, 0.01), C.gold, [s, 0.26, 0], { surf: SURF.ferro, top: C.goldT }));
  if (aberto) for (let i = 0; i < 14; i++) p.push(smooth(ball(0.075), "#d8a83a", [((i * 37) % 17) / 17 * 0.76 - 0.38, 0.5 + (i % 4) * 0.03, ((i * 53) % 13) / 13 * 0.44 - 0.22], [1, 0.45, 1], "#ffe08a"));
  return mv(p, x, z, ry);
};
export const osso = (x: number, z: number, ry: number, k = 1): Geo[] => mv([smooth(cyl(0.035 * k, 0.035 * k, 0.5 * k, 6), CAL, [0, 0, 0], 1, CALT, DETAIL.none, [0, 0, Math.PI / 2]), ...[-1, 1].flatMap((s) => [-1, 1].map((b) => smooth(ball(0.055 * k), CALT, [s * 0.26 * k, 0, b * 0.035 * k])))], x, z, ry, 0.05 * k);
export const caveira = (x: number, z: number, ry: number, k = 1): Geo[] => mv([smooth(ball(0.24 * k), CAL, [0, 0.2 * k, 0], [1, 0.9, 1.2], CALT), smooth(ball(0.13 * k), CAL, [0, 0.12 * k, 0.3 * k], [0.9, 0.7, 1.4], CALT), ...[-1, 1].map((s) => smooth(ball(0.065 * k), "#1a1418", [s * 0.1 * k, 0.24 * k, 0.2 * k]))], x, z, ry);
export const caixas = (seed: number): Geo[] => [placed(crateGeo(seed), [0, 0, 0], 1.05, 0.2), placed(crateGeo(seed + 1), [0.95, 0, 0.2], 0.95, 0.9), placed(crateGeo(seed + 2), [0.35, 0.66, 0.05], 0.8, 0.5), placed(barrelGeo(seed), [-0.85, 0, 0.35], 1)];
// placa de madeira de encruzilhada, com braços apontados
export function placa(S: Site, x: number, lz: number, bracos: number[]) {
  const p = [pau([0, 1.2, 0], 2.5, 0.1)];
  bracos.forEach((a, i) => p.push(...mv([viga(1.15, 0.27, 0.07, [0.62, 0, 0.09], [0, 0, 0], "#8a6440", "#b08a5a", i), pc(new THREE.ConeGeometry(0.19, 0.22, 3), "#8a6440", [1.3, 0, 0.09], { r: [0, 0, -Math.PI / 2], s: [1, 1, 0.36], surf: SURF.madeira, top: "#b08a5a" })], 0, 0, a, 2.15 - i * 0.34)));
  add(S, p, x, lz);
  sombra(S, x, lz, 0.9);
}
// coluna do império: inteira, quebrada ou deitada
export function coluna(x: number, z: number, h: number, seed: number): Geo[] {
  const p = [pedra(1.15, 0.3, 1.15, [0, 0.13, 0], [0, seed * 0.13, 0], seed), drum(0.42, 0.36, h, 14, SURF.pedra, "#9a9184", "#c2b8a8", [0, 0.26, 0], 3)];
  if (h > 2.6) p.push(pedra(1.0, 0.26, 1.0, [0, h + 0.38, 0], [0, 0, 0], seed + 1));
  else p.push(placed(boulder(seed + 300, 1, "#8f8679", "#b8ad9d", null), [0, h + 0.2, 0], [0.38, 0.22, 0.38], seed));
  return mv(p, x, z);
}

// ------------------------------------------------------------------ Posto da Estrada (milícia de Tresvias)
function posto(S: Site) {
  palicada(S, anel(2, 97, 20, 16.5, 0, Math.PI * 2, 34), [[M.celeiro[0], 0, 0]]);
  for (const [x, z] of [[8.6, 81.6], [16.6, 82.4], [-0.4, 114.2], [8.2, 113.4]] as const) {
    add(S, [pau([0, 1.7, 0], 3.4, 0.2), smooth(ball(0.24), C.iron, [0, 3.45, 0])], x, z);
    add(S, mv(bandeira(2, BLUE, BLUET), 0, 0, 0, 3.3), x, z).userData.soft = true;
  }
  vigia(S, 17.5, 88.5, -0.4, BLUE, BLUET);
  vigia(S, -5, 111, 0.3, BLUE, BLUET);
  pavilhao(S, -8.5, 102.5, 5, 4, "#3a5a9a", "#d8d2c2");
  barraca(S, -14.5, 97, 1.3, "#8a8f78", "#c0c4a8");
  barraca(S, -13, 86.8, 0.5, "#a89468", "#dcc898");
  barraca(S, -2.6, 84.2, -0.2, "#8a8f78", "#c0c4a8");
  fogo(S, -1, 98, 1, true);
  const p: Geo[] = [];
  for (const [dx, dz, ry] of [[1.6, 1.6, 0.7], [-1.9, 1.4, 2.2], [0.1, -2.1, 0.05]] as const) p.push(smooth(cyl(0.25, 0.28, 1.8, 10), "#5e4632", [-1 + dx, 0.24, 98 + dz], 1, "#7a5c40", DETAIL.bark, [0, ry, Math.PI / 2]));
  // ferreiro de campanha: bigorna, cepo e braseiro
  p.push(smooth(cyl(0.32, 0.36, 0.6, 12), "#5e4632", [5.4, 0.3, 87], 1, "#8a6a48", DETAIL.bark), pc(box(0.8, 0.22, 0.28, 0.04), "#5a5c66", [5.4, 0.78, 87], { surf: SURF.ferro, top: "#8a8d98" }), pc(new THREE.ConeGeometry(0.12, 0.35, 8), "#5a5c66", [5.95, 0.8, 87], { r: [0, 0, -Math.PI / 2], surf: SURF.ferro, top: "#8a8d98" }));
  p.push(drum(0.55, 0.62, 0.85, 14, SURF.alvenaria, "#74695e", "#a09384", [7.4, 0, 86.2]));
  // boticária: balcão coberto com frascos
  for (const [a, b] of [[-1.3, -0.7], [1.3, -0.7], [-1.3, 0.7], [1.3, 0.7]] as const) p.push(pau([4 + a, 1.15, 106.5 + b], 2.3, 0.06));
  p.push(...mv(roof({ w: 2.7, d: 1.7, rise: 0.55, y: 2.2, kind: "palha", seed: 4, over: 0.3, gable: 0.2 }), 4, 106.5), viga(2.7, 0.9, 0.6, [4, 0.45, 107.2], [0, 0, 0], C.plank, C.plankT));
  for (let i = 0; i < 7; i++) p.push(smooth(ball(0.1), ["#c8404e", "#4a8ac8", "#5aa86a"][i % 3], [2.95 + i * 0.35, 1.02, 107.2], [1, 1.25, 1], "#ffffff", DETAIL.none));
  // carga da milícia
  p.push(...mv(caixas(21), 12.8, 106.4, 0.4), ...mv(caixas(31), -16, 91.6, 1.4), ...mv([placed(woodpileGeo(8), [0, 0, 0], 1)], -3.4, 104.6, 0.3), ...mv([placed(hayGeo(4), [0, 0, 0], 1.1)], 17.6, 104, 0.2));
  // mesa comprida com canecas, e as macas dos feridos junto da boticária
  p.push(viga(3.4, 0.1, 0.95, [-9.4, 0.84, 89.6], [0, 0.12, 0]), ...[-1.4, 1.4].map((d) => viga(0.12, 0.8, 0.8, [-9.4 + d, 0.42, 89.6 - d * 0.12])));
  for (const s of [-1, 1]) p.push(viga(3.2, 0.09, 0.34, [-9.4, 0.42, 89.6 + s * 0.95], [0, 0.12, 0]));
  for (let i = 0; i < 6; i++) p.push(smooth(cyl(0.085, 0.075, 0.2, 9), i % 2 ? "#8a6440" : "#6d6f7c", [-10.8 + i * 0.56, 1, 89.5 + (i % 3) * 0.16], 1, "#b08a5a"));
  for (const [x, z] of [[8.6, 108.6], [10.4, 109.4]] as const) p.push(viga(0.9, 0.14, 2, [x, 0.3, z], [0, 0.2, 0]), pc(box(0.8, 0.1, 1.9, 0.03), "#d8ccb4", [x, 0.42, z], { r: [0, 0.2, 0], surf: SURF.pano }), smooth(ball(0.24), "#efe6d2", [x - 0.14, 0.52, z - 0.7], [1.3, 0.5, 0.8]));
  // alvo de treino
  p.push(smooth(cyl(0.62, 0.62, 0.22, 18), "#c8a85c", [-15.4, 1.15, 103], 1, "#e8cc84", DETAIL.cloth, [1.35, 0, 0.5]), smooth(cyl(0.3, 0.3, 0.24, 14), "#b0362a", [-15.38, 1.16, 103.02], 1, "#d8584a", DETAIL.cloth, [1.35, 0, 0.5]), pau([-15.7, 0.7, 102.6], 1.6, 0.06, [0.3, 0, 0.1]), pau([-15.1, 0.7, 102.6], 1.6, 0.06, [0.3, 0, -0.1]));
  // cavalete de lanças
  for (const s of [-1, 1]) p.push(pau([-4.8, 0.6, 93.7 + s * 0.9], 1.2, 0.05));
  p.push(viga(0.08, 0.08, 2, [-4.8, 1.15, 93.7]));
  for (let i = 0; i < 4; i++) p.push(pau([-4.65, 1.1, 93 + i * 0.45], 2.3, 0.03, [0, 0, 0.14]), smooth(new THREE.ConeGeometry(0.07, 0.32, 6), "#b8c0cc", [-4.82, 2.36, 93 + i * 0.45], 1, "#f0f4fa", DETAIL.metal, [0, 0, 0.14]));
  add(S, p);
  S.flame([7.4, 0.95, 86.2 + OZ], 0.8, 5);
  add(S, carroca(true), 17.4, 97.6, -0.25); // a carroça de Jonas
  sombra(S, 17.4, 97.6, 3);
  sombra(S, 6.5, 86.7, 2.4), sombra(S, 4, 106.6, 2.2);
  placa(S, 8.6, 95.6, [0, Math.PI, Math.PI / 2]);
}

// ------------------------------------------------------------------ 1 · Vala dos Ossos
function vala(S: Site) {
  den(S, -74, 80 + OZ, 0.5, 1.15, 88, true);
  const r = rng(61), p: Geo[] = [];
  // costelas de um bicho enorme, meio enterrado
  for (let i = 0; i < 7; i++) {
    const k = 1 - Math.abs(i - 3) * 0.13;
    for (const s of [-1, 1]) if (!(i === 5 && s > 0)) p.push(...mv([tube([[s * 0.15, -0.2, 0], [s * 1.25 * k, 0.9 * k, 0], [s * 1.0 * k, 2.1 * k, 0.1], [s * 0.2 * k, 2.6 * k, 0.15]], [0.13, 0.12, 0.09, 0.04], CAL, CALT, 7, 0, DETAIL.none)], -57 + i * 0.75, 90.6, Math.PI / 2 + 0.1));
  }
  p.push(...caveira(-51, 90.4, 1.6, 2.4));
  for (let i = 0; i < 70; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * 14, x = -62 + Math.cos(a) * d, z = 88 + Math.sin(a) * d;
    p.push(...(i % 6 ? osso(x, z, r() * 6, 0.8 + r() * 0.6) : caveira(x, z, r() * 6, 0.7 + r() * 0.4)));
  }
  add(S, p);
  sombra(S, -55, 90.6, 3.4, 0.5);
}
// ------------------------------------------------------------------ 2 · Pasto e Celeiro Abandonado
export function cerca(p: Geo[], S: Site, pts: P2[], seed: number, falta = 0.2) {
  const r = rng(seed);
  for (let k = 0; k + 1 < pts.length; k++) {
    const [ax, az] = pts[k], [bx, bz] = pts[k + 1], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 2)), ry = Math.atan2(-(bz - az), bx - ax);
    for (let i = 0; i <= n; i++) {
      const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n;
      if (noCaminho(x, z + OZ, 0.6)) continue;
      p.push(pau([x, 0.55, z], 1.2, 0.1, [(r() - 0.5) * 0.2, 0, (r() - 0.5) * 0.2]));
      S.bare(x, z + OZ, 0.5);
      if (i === n) continue;
      const mx = x + (bx - ax) / n / 2, mz = z + (bz - az) / n / 2;
      if (noCaminho(mx, mz + OZ, 1)) continue;
      if (r() < falta) p.push(viga(1.8, 0.1, 0.1, [mx + 0.3, 0.08, mz + 0.4], [0, ry + 0.6, 0]));
      else for (const y of [0.42, 0.85]) p.push(viga(2.05, 0.1, 0.09, [mx, y + (r() - 0.5) * 0.08, mz], [0, ry, (r() - 0.5) * 0.06]));
    }
  }
}
function pasto(S: Site) {
  const p: Geo[] = [];
  cerca(p, S, [[40, 84], [40, 106], [56, 109], [72, 106]], 5, 0.35);
  cerca(p, S, [[44, 81], [58, 80], [72, 83]], 9, 0.35);
  p.push(...mv([placed(hayGeo(7), [0, 0, 0], 1.2)], 47, 86.6, 0.4), ...mv([placed(hayGeo(8), [0, 0, 0], 1)], 63.6, 103.6, 1.2));
  // cocho e poço
  p.push(viga(2.2, 0.5, 0.7, [57, 0.3, 84], [0, 0.1, 0], "#6b5238", "#8d7050"), pc(box(1.9, 0.04, 0.46), "#4a7088", [57, 0.54, 84], { r: [0, 0.1, 0], tex: 0 }));
  p.push(drum(0.95, 0.95, 0.85, 16, SURF.alvenaria, "#7c7166", "#a09384", [67, 0, 98.5]), pc(cyl(0.72, 0.72, 0.03, 16), "#16222a", [67, 0.8, 98.5], { tex: 0 }));
  for (const s of [-1, 1]) p.push(pau([67 + s * 0.95, 1.1, 98.5], 2.2, 0.08));
  p.push(...mv(roof({ w: 2, d: 1.5, rise: 0.6, y: 2.1, kind: "lasca", seed: 6, over: 0.25, gable: 0.2 }), 67, 98.5));
  // o celeiro: grande e torto. A milícia pregou a porta por fora; hoje cedo a dona arrancou as tábuas
  const [cx, cz] = M.celeiro, h = house({ w: 12, d: 8, h: 3.7, rise: 4.1, roof: "lasca", walls: "enxaimel", color: "#8a6a4a", turn: true, door: null, back: true, flowers: false, shutter: null, seed: 41, moss: 1, dark: true });
  const q = [...h.geo, pc(box(3.4, 3.05, 0.34), "#060405", [0, 1.52, 4.14], { tex: 0, top: "#060405", vary: 0 }), viga(3.9, 0.28, 0.3, [0, 3.14, 4.18])];
  for (const s of [-1, 1]) {
    q.push(viga(0.28, 3.2, 0.3, [s * 1.8, 1.6, 4.18]));
    // folha aberta, com os tocos do que estava pregado
    q.push(...mv([...[0, 1, 2, 3].map((k) => viga(0.41, 2.9, 0.09, [s * (0.2 + k * 0.42), 1.48, 0], [0, 0, 0], "#5a3e28", "#7a583a", k + 2)), viga(1.7, 0.18, 0.08, [s * 0.84, 0.6, 0.08]), viga(1.7, 0.18, 0.08, [s * 0.84, 2.3, 0.08]), viga(0.5, 0.2, 0.08, [s * 0.3, 1.55, 0.1], [0, 0, 0.1], "#8a6f4c", "#b8966a")], s * 1.86, 4.36, s * -0.75));
  }
  for (const [x, z, l, t] of [[-2.6, 6.3, 1.8, 0.4], [-3.2, 5.6, 1.5, -0.5], [2.9, 5.7, 1.9, 0.9], [-2.2, 7, 1.2, 1.3], [3.4, 6.5, 1.3, -0.2]] as const) q.push(viga(l, 0.07, 0.22, [x, 0.06, z], [0, t, 0.03], "#8a6f4c", "#b8966a", l * 9));
  add(S, q, cx, cz - 1);
  // o que a família não conseguiu levar: a carroça carregada e largada, e os sacos pretos que ninguém quis
  add(S, [...mv(carroca(true), 0, 0, 0.5), sack("#8a7a5a", [1.6, 0, -0.4]), sack("#7a6a4c", [1.9, 0, 0.2], 0.9)], cx + 9.6, cz + 5.4);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) S.block(cx + 9.6 + i, cz + 5.4 + j + OZ, 0.5);
  for (let i = -6; i <= 6; i++) for (let j = -5; j <= 2; j++) S.block(cx + i, cz + j + OZ, 0.45);
  sombra(S, cx, cz - 1, 8.4, 0.8);
  add(S, p);
}
// ------------------------------------------------------------------ 3 · Arcos Partidos (aqueduto do império)
function aqueduto(S: Site) {
  const [[ax, az], [bx, bz]] = M.aqueduto, L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax), n = 8, W = L / n, H = 4.2;
  const p: Geo[] = [], r = rng(303);
  const at = (u: number): P2 => [ax + ((bx - ax) * u) / L, az + ((bz - az) * u) / L];
  const perto = (u: number) => noCaminho(at(u)[0], at(u)[1] + OZ, 1.3);
  const caiu = new Set([2, 5]); // vãos que ruíram
  for (let i = 0; i <= n; i++) {
    const u = i * W, [x, z] = at(u);
    if (perto(u)) continue;
    const inteiro = !(caiu.has(i) && caiu.has(i - 1)), h = inteiro ? H : 2.2;
    p.push(...mv([wall(1.7, h, 1.9, SURF.cantaria, "#9a8f80", "#bdb2a0", [0, h / 2, 0], 0.06), pedra(2.1, 0.4, 2.3, [0, 0.18, 0], [0, 0, 0], i), pedra(2.05, 0.3, 2.2, [0, h, 0], [0, 0, 0], i + 3)], x, z, ry));
    sombra(S, x, z, 2.6, 0.7);
  }
  const vao = (W - 1.7) / 2, sh = new THREE.Shape();
  sh.moveTo(-W / 2, 0), sh.lineTo(-vao, 0), sh.absarc(0, 0, vao, Math.PI, 0, true), sh.lineTo(W / 2, 0), sh.lineTo(W / 2, vao + 0.75), sh.lineTo(-W / 2, vao + 0.75), sh.closePath();
  for (let i = 0; i < n; i++) {
    const [x, z] = at((i + 0.5) * W);
    if (caiu.has(i) || perto(i * W) || perto((i + 1) * W)) {
      for (let k = 0; k < 13; k++) {
        const [qx, qz] = at((i + r()) * W), o = (r() - 0.5) * 4.6, X = qx + Math.sin(ry) * o, Z = qz + Math.cos(ry) * o;
        if (!noCaminho(X, Z + OZ, 0.8)) p.push(pedra(0.6 + r() * 0.7, 0.45 + r() * 0.3, 0.6 + r() * 0.4, [X, 0.15, Z], [r() * 0.7, r() * 6, r() * 0.5], k));
      }
      continue;
    }
    const g = new THREE.ExtrudeGeometry(sh, { depth: 1.5, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, -0.75);
    const q = [pc(g, "#968b7c", [0, H + 0.15, 0], { surf: SURF.cantaria, top: "#bdb2a0", vary: 0 })];
    for (let k = 0; k < 11; k++) {
      const a = (k / 10) * Math.PI;
      q.push(pedra(0.5, 0.55, 1.62, [Math.cos(a) * (vao + 0.18), H + 0.15 + Math.sin(a) * (vao + 0.18), 0], [0, 0, a - Math.PI / 2], k));
    }
    for (const s of [-1, 1]) q.push(wall(W + 0.02, 0.6, 0.3, SURF.cantaria, "#8c8274", "#b3a897", [0, H + vao + 1.15, s * 0.68]));
    q.push(pedra(W, 0.16, 1.8, [0, H + vao + 0.92, 0], [0, 0, 0], i));
    p.push(...mv(q, x, z, ry));
  }
  // o que sobrou dos pilares: de um lado até a fonte da estrada, do outro até a serra de onde a água vinha
  for (const [x, z, h] of [[51.6, 31, 2.6], [43, 30.4, 1.5], [34.4, 30.8, 3.1], [26.4, 31, 1.2], [119.6, 61.6, 3.6], [126.6, 65, 2.4]] as const) {
    if (noCaminho(x, z + OZ, 1.3)) continue;
    p.push(...mv([wall(1.7, h, 1.9, SURF.cantaria, "#9a8f80", "#bdb2a0", [0, h / 2, 0], 0.06), pedra(2.1, 0.4, 2.3, [0, 0.18, 0], [0, 0, 0], 3), pedra(1.2, 0.5, 1.4, [0.15, h + 0.12, 0], [0.1, 0.3, 0.12], 8)], x, z, x > 100 ? ry : 0));
    for (let k = 0; k < 5; k++) p.push(pedra(0.6 + r() * 0.6, 0.45, 0.6, [x + (r() - 0.5) * 5, 0.15, z + 1.2 + r() * 1.8], [r() * 0.6, r() * 6, r() * 0.4], k));
    sombra(S, x, z, 2.6, 0.7);
  }
  add(S, p);
}
// ------------------------------------------------------------------ 4 · Encruzilhada da Forca
function forca(S: Site) {
  const [x, z] = M.forca, p: Geo[] = [];
  for (const s of [-1, 1]) p.push(viga(0.26, 4, 0.26, [s * 1.7, 2, 0], [0, 0, s * 0.02], "#4e3a2a", "#6e563e"), viga(0.16, 1.3, 0.16, [s * 1.3, 3.5, 0], [0, 0, s * -0.75], "#4e3a2a", "#6e563e"));
  p.push(viga(4.4, 0.28, 0.28, [0, 4.05, 0], [0, 0, 0.015], "#4e3a2a", "#6e563e"));
  // gaiola de ferro com quem não pagou
  const g: Geo[] = [smooth(cyl(0.02, 0.02, 0.9, 5), C.iron, [0, 2.05, 0]), smooth(new THREE.SphereGeometry(0.42, 10, 5, 0, 6.283, 0, 1.57), C.iron, [0, 1.35, 0], [1, 0.55, 1], C.ironT, DETAIL.metal), smooth(cyl(0.45, 0.45, 0.08, 12), C.iron, [0, 0, 0], 1, C.ironT, DETAIL.metal)];
  for (let i = 0; i < 9; i++) g.push(smooth(cyl(0.022, 0.022, 1.36, 5), C.iron, [Math.cos(i * 0.698) * 0.41, 0.68, Math.sin(i * 0.698) * 0.41], 1, C.ironT, DETAIL.metal));
  g.push(...mv(caveira(0, 0.05, 0.3, 0.75), 0, 0, 0, 0.55), ...mv(osso(0, 0, 1.2, 1), 0, 0, 0, 0.1), ...mv(osso(0.05, 0.1, 0.2, 1), 0, 0, 0, 0.14), smooth(cyl(0.13, 0.1, 0.45, 8), CAL, [0, 0.33, 0], 1, CALT));
  p.push(...mv(g, -0.75, 0, 0.3, 1.6), pau([0.85, 3.4, 0], 1.1, 0.018, [0, 0, 0], "#b89a68", "#d8c090"), smooth(new THREE.TorusGeometry(0.16, 0.025, 6, 14), "#b89a68", [0.85, 2.72, 0], [1, 1.35, 1], "#d8c090"));
  for (let i = 0; i < 5; i++) p.push(viga(0.55, 0.1, 1.5, [-1.1 + i * 0.56, 0.42, 0.1], [0, 0, 0], "#5e4632", "#80644a", i));
  for (const s of [-1, 1]) p.push(viga(2.6, 0.4, 0.14, [0, 0.2, s * 0.6 + 0.1]));
  add(S, p, x, z, 0.12);
  sombra(S, x, z, 3, 0.65);
  placa(S, 18.2, 47.4, [Math.PI, 0, Math.PI / 2, -Math.PI / 2]);
}
// ------------------------------------------------------------------ 5 · Caravana Queimada
const carvao = (g: Geo[]) => {
  for (const q of g) {
    const c = q.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * 0.22 + 0.012, c.getY(i) * 0.19 + 0.01, c.getZ(i) * 0.18 + 0.01);
  }
  return g;
};
function caravana(S: Site) {
  add(S, carvao(carroca(false)), -76, 36.6, 1.1), sombra(S, -76, 36.6, 3.6, 0.9);
  add(S, mv(carvao(carroca(false)), 0, 0, 0, 1.0, 0, 1.35), -63.5, 29.4, -0.5), sombra(S, -63.5, 29.4, 3.4, 0.9);
  add(S, carroca(true), -65, 40.2, 0.35), sombra(S, -65, 40.2, 3);
  const p: Geo[] = [], r = rng(515);
  for (let i = 0; i < 11; i++) p.push(...mv(carvao([viga(1.4 + r(), 0.12, 0.2, [0, 0, 0])]), -70 + (r() - 0.5) * 15, 34 + (r() - 0.5) * 10, r() * 6, 0.08));
  p.push(...mv(caixas(61), -70.4, 30.6, 0.4), ...bau(-67.6, 35.2, 0.8, true), ...mv([sack("#c8b48a", [0, 0, 0]), sack("#b8a478", [0.55, 0, 0.2]), sack("#d8c49a", [0.2, 0, -0.45])], -73.2, 31.6));
  for (const [x, z, c] of [[-72.4, 38.8, "#8a3a5a"], [-66.8, 32.6, "#3a6a8a"], [-61, 34.6, "#b08a3a"]] as const) p.push(smooth(cyl(0.17, 0.17, 1.4, 10), c, [x, 0.17, z], 1, "#e8d8b8", DETAIL.cloth, [0, x, Math.PI / 2]));
  // roda solta
  p.push(...mv([smooth(new THREE.TorusGeometry(0.5, 0.07, 6, 18), WD, [0, 0, 0], 1, WDT, DETAIL.wood), ...[0, 1, 2, 3].map((k) => viga(0.06, 0.95, 0.06, [0, 0, 0], [0, 0, k * 0.785]))], -69, 37.6, 0.4, 0.1, Math.PI / 2 - 0.1));
  add(S, p);
  fogo(S, -70.2, 35.6 + 5, 0.8);
}
// ------------------------------------------------------------------ 6 · Olaria Velha
function forno(S: Site, x: number, lz: number, ry: number, aceso: boolean) {
  const p: Geo[] = [drum(1.75, 1.7, 0.9, 20, SURF.tijolo, "#8a4a36", "#a8644a")];
  const dome = new THREE.SphereGeometry(1.7, 20, 8, 0, 6.283, 0, 1.571);
  p.push(pc(dome, "#94503a", [0, 0.9, 0], { surf: SURF.tijolo, top: "#b87458", s: [1, 0.95, 1], vary: 0 }), drum(0.42, 0.36, 1.3, 12, SURF.tijolo, "#7a4030", "#a05c46", [0, 2.2, -0.2]), drum(0.5, 0.5, 0.18, 12, SURF.pedra, C.cut, C.cutT, [0, 3.4, -0.2]));
  p.push(pc(arch(1.25, 1.35, 0.5, 10), "#7c7166", [0, 0.02, 1.4], { surf: SURF.pedra, top: C.stoneT }), pc(arch(0.85, 1.05, 0.06, 10), aceso ? "#ff8a2a" : "#140e0c", [0, 0.06, 1.9], { tex: 0, top: aceso ? "#ffd070" : "#1c1410", vary: 0 }));
  add(S, p, x, lz, ry);
  sombra(S, x, lz, 3, 0.8);
  S.block(x, lz + OZ, 1.5);
  if (aceso) S.flame([x + Math.sin(ry) * 2, 0.3, lz + OZ + Math.cos(ry) * 2], 0.7, 7), S.smokes.push([x, 3.7, lz + OZ - 0.2]);
}
function olaria(S: Site) {
  forno(S, 58, -8.4, 0.3, true);
  forno(S, 63.4, -10.6, 0.05, false);
  forno(S, 72, -9.2, -0.4, false);
  const p: Geo[] = [], r = rng(717);
  // telheiro com o barro secando
  for (const a of [-3, 0, 3]) for (const b of [-1.7, 1.7]) p.push(pau([56 + a, 1.3, 2.6 + b], 2.6, 0.12));
  p.push(...mv(roof({ w: 6.6, d: 4, rise: 1.3, y: 2.55, kind: "telhaVelha", seed: 17, over: 0.45, gable: 0.4, sag: 0.2 }), 56, 2.6));
  for (const y of [0.5, 1.15]) p.push(viga(5.4, 0.08, 0.7, [56, y, 1.7], [0, 0, 0], C.plank, C.plankT));
  const cor = ["#b0603e", "#c07850", "#9a5236", "#c8946a"];
  for (let i = 0; i < 12; i++) p.push(pot(cor[i % 4], [53.6 + (i % 6) * 0.9, i < 6 ? 0.54 : 1.19, 1.7], 0.85));
  // montes de vasos e cacos
  for (const [x, z] of [[67.5, 3], [60.5, 6.4], [69.2, -4]] as const) for (let i = 0; i < 9; i++) p.push(pot(cor[(i * 7) % 4], [x + (r() - 0.5) * 2.2, 0, z + (r() - 0.5) * 1.8], 0.9 + r() * 0.9));
  for (let i = 0; i < 46; i++) p.push(pc(box(0.2 + r() * 0.2, 0.05, 0.18 + r() * 0.12), cor[i % 4], [64 + (r() - 0.5) * 17, 0.03, -1 + (r() - 0.5) * 15], { r: [r() * 0.4, r() * 6, 0], surf: SURF.reboco }));
  // pilhas de tijolo
  for (const [x, z, n, h] of [[74.6, 0.4, 5, 5], [66.6, 8, 4, 3], [53.2, -5, 4, 4]] as const) for (let y = 0; y < h; y++) for (let i = 0; i < n; i++) p.push(pc(box(0.42, 0.2, 0.84, 0.02), i % 2 ? "#9a5038" : "#a85e42", [x + (i - n / 2) * 0.44, 0.1 + y * 0.2, z + (y % 2) * 0.05], { surf: SURF.tijolo, top: "#c07c5c", seed: y * 7 + i }));
  // carrinho de mão e poço de barro
  p.push(viga(0.9, 0.35, 1.2, [61.6, 0.5, 1.6], [0.1, 0.5, 0]), smooth(new THREE.TorusGeometry(0.28, 0.06, 6, 14), WD, [61.9, 0.3, 2.4], 1, WDT, DETAIL.wood, [0, 0.5 + Math.PI / 2, 0]));
  add(S, p);
  sombra(S, 56, 2.6, 4.4, 0.75);
}
// ------------------------------------------------------------------ 7 · Canil
function canil(S: Site) {
  const p: Geo[] = [], r = rng(818);
  for (let i = 0; i < 5; i++) {
    const x = -100 + i * 3.9, z = -31.4 + Math.sin(i * 2) * 0.6;
    const q: Geo[] = [viga(1.7, 1, 0.1, [0, 0.55, -0.75]), viga(0.1, 1, 1.5, [-0.8, 0.55, 0]), viga(0.1, 1, 1.5, [0.8, 0.55, 0]), viga(0.45, 1, 0.1, [-0.6, 0.55, 0.75]), viga(0.45, 1, 0.1, [0.6, 0.55, 0.75]), pc(box(0.8, 0.85, 0.04), "#120e0c", [0, 0.45, 0.6], { tex: 0 }), ...roof({ w: 1.7, d: 1.6, rise: 0.6, y: 1.05, kind: "lasca", seed: i + 3, over: 0.2, gable: 0.18 })];
    p.push(...mv(q, x, z, (r() - 0.5) * 0.3));
    sombra(S, x, z, 1.7);
    // estaca com corrente
    p.push(pau([x + 0.4, 0.35, z + 3], 0.8, 0.09));
    for (let k = 0; k < 7; k++) p.push(smooth(new THREE.TorusGeometry(0.075, 0.022, 5, 8), C.iron, [x + 0.4 - k * 0.1, 0.05, z + 3 - k * 0.13], 1, C.ironT, DETAIL.metal, [k % 2 ? 1.57 : 0.3, 0, 0.6]));
  }
  // varal de carne
  for (const s of [-1, 1]) p.push(pau([-103.6, 1.1, -18 + s * 1.5], 2.2, 0.08));
  p.push(viga(0.1, 0.1, 3.4, [-103.6, 2.15, -18]));
  for (let i = 0; i < 4; i++) p.push(smooth(ball(0.24), i % 2 ? "#8a3a32" : "#a04c3e", [-103.6, 1.55, -19.1 + i * 0.75], [0.6, 1.7, 0.8], "#c87a66", DETAIL.none));
  for (let i = 0; i < 26; i++) p.push(...osso(-92 + (r() - 0.5) * 18, -21 + (r() - 0.5) * 14, r() * 6));
  p.push(...mv(caixas(71), -82, -17.4, 1.2));
  add(S, p);
  barraca(S, -101.4, -12.6, 2.2, "#6a4a3a", "#9a7458");
  palicada(S, [[-105, -34], [-80, -34.6]], [], 2);
  palicada(S, [[-105, -34], [-106.5, -12]], [], 2);
  fogo(S, -98, -17, 0.8);
}
// ------------------------------------------------------------------ 8 · Pedágio
function pedagio(S: Site) {
  const z = -30, x = estradaX(z), p: Geo[] = [];
  // cancela erguida, com contrapeso
  for (const s of [-1, 1]) p.push(drum(0.62, 0.55, 1.5, 12, SURF.alvenaria, "#7c7166", "#a99d8e", [x + s * 4.2, 0, z]), pedra(1.4, 0.24, 1.4, [x + s * 4.2, 1.56, z], [0, 0, 0], s + 4));
  p.push(...mv([viga(7.4, 0.2, 0.2, [2.6, 0, 0], [0, 0, 0], "#7a2f28", "#b04a3c"), ...[0, 2, 4].map((i) => viga(0.75, 0.215, 0.215, [1 + i * 1.1, 0, 0], [0, 0, 0], "#d8ccb0", "#efe6d0")), pedra(0.7, 0.7, 0.7, [-1.3, -0.1, 0], [0, 0, 0], 7)], x - 4.2, z, 0, 2.0, 0, 0.62));
  // mesa do cobrador: cofre, balança e moedas
  p.push(viga(1.8, 0.09, 0.9, [x + 6.4, 0.86, z + 2.2]), ...[-0.75, 0.75].flatMap((a) => [-0.32, 0.32].map((b) => pau([x + 6.4 + a, 0.42, z + 2.2 + b], 0.85, 0.05))));
  for (let i = 0; i < 9; i++) p.push(smooth(cyl(0.07, 0.07, 0.05 + (i % 3) * 0.05, 10), "#d8a83a", [x + 5.9 + (i % 5) * 0.17, 0.94, z + 2 + Math.floor(i / 5) * 0.2], 1, "#ffe08a", DETAIL.metal));
  p.push(...bau(x + 7.4, z + 3.9, -0.3), ...mv(caixas(81), x + 6.6, z - 3.6, 0.5), ...mv(caixas(84), x - 7.4, z + 2.6, 2.1));
  // cavaletes de estacas afiadas fechando os lados
  for (const [dx, dz, ry] of [[7.6, 0, 0], [10.4, 0.6, 0.15], [-7.8, 0, 0], [-10.6, -0.4, -0.12]] as const) {
    const q: Geo[] = [viga(2.6, 0.16, 0.16, [0, 0.62, 0])];
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) q.push(smooth(cyl(0.02, 0.075, 1.9, 6), WD, [-1.1 + i * 0.44, 0.66, 0], 1, "#b89a70", DETAIL.wood, [s * 0.85, 0, 0]));
    p.push(...mv(q, x + dx, z + dz, ry));
    sombra(S, x + dx, z + dz, 1.7);
  }
  add(S, p);
  vigia(S, x - 9, z - 7, 0.4, RED, REDT);
  barraca(S, x + 10.6, z - 6.4, -0.7, "#6a4a3a", "#9a7458");
  barraca(S, x - 10.4, z + 7.6, 2.4, "#7a6a48", "#ac9a6c");
  fogo(S, x + 6.6, z - 8.6, 0.9);
  for (const s of [-1, 1]) add(S, mv(bandeira(2.6, RED, REDT), 0, 0, 0, 1.6), x + s * 4.2, z).userData.soft = true;
}
// ------------------------------------------------------------------ 9 · Ninho Alto
function ninho(S: Site) {
  const [x, z] = M.ninho, p: Geo[] = [], r = rng(919);
  for (let i = 0; i < 120; i++) {
    const a = r() * 6.283, R = 1.5 + r() * 0.65, y = 0.12 + r() * 0.62;
    p.push(smooth(cyl(0.025, 0.055, 1.3 + r() * 0.8, 5), r() < 0.5 ? "#6a5238" : "#8a7050", [x + Math.cos(a) * R, y, z + Math.sin(a) * R], 1, "#a88c64", DETAIL.bark, [(r() - 0.5) * 0.5, -a + (r() - 0.5) * 0.6, Math.PI / 2 + (r() - 0.5) * 0.5]));
  }
  p.push(smooth(cyl(1.5, 1.3, 0.22, 16), "#a08c5a", [x, 0.12, z], 1, "#c8b47c", DETAIL.cloth));
  for (const [dx, dz] of [[-0.45, 0.1], [0.4, 0.35], [0.1, -0.5]] as const) p.push(smooth(ball(0.36), "#d8ccb0", [x + dx, 0.5, z + dz], [1, 1.3, 1], "#f4ecd8", DETAIL.plaster, [0.2, 0, dx]));
  for (let i = 0; i < 16; i++) p.push(...osso(x + (r() - 0.5) * 12, z + 3 + (r() - 0.5) * 9, r() * 6, 0.9));
  for (const [dx, dz] of [[-6.4, -3], [7.4, 3.6], [-3.4, 8.4]] as const) p.push(...mv([deadTree(dx > 0 ? 2 : 1)], x + dx, z + dz, dx)), S.block(x + dx, z + dz + OZ, 0.4), sombra(S, x + dx, z + dz, 1.4);
  add(S, p);
  sombra(S, x, z, 3.2, 0.7);
}
// ------------------------------------------------------------------ 10 · Curral dos Roubados
function curral(S: Site) {
  const p: Geo[] = [], x0 = -55, x1 = -33, z0 = -80, z1 = -60;
  cerca(p, S, [[x0, z1], [x0, z0], [x1, z0], [x1, z1], [-42, z1]], 21, 0.12), cerca(p, S, [[-47, z1], [x0, z1]], 22, 0.1);
  p.push(viga(2.4, 0.5, 0.7, [-52.4, 0.3, -66], [0, 1.57, 0], "#6b5238", "#8d7050"), pc(box(0.46, 0.04, 2.1), "#4a7088", [-52.4, 0.54, -66], { tex: 0 }));
  for (const [x, z, k] of [[-36.4, -76.6, 1.2], [-37.6, -73.6, 1], [-51.6, -76.8, 1.1]] as const) p.push(...mv([placed(hayGeo(Math.round(-x)), [0, 0, 0], k)], x, z, x)), sombra(S, x, z, 1.8);
  // coxia coberta
  for (const a of [-2.8, 0, 2.8]) for (const b of [-1.3, 1.3]) p.push(pau([-44 + a, 1.2, -77 + b], 2.4, 0.11));
  p.push(...mv(roof({ w: 6.2, d: 3, rise: 1, y: 2.35, kind: "palha", seed: 23, over: 0.4, gable: 0.3, sag: 0.16 }), -44, -77), viga(6, 1.1, 0.1, [-44, 0.6, -78.3]));
  p.push(...mv(caixas(91), -58.4, -64, 0.2), ...mv([sack("#c8b48a", [0, 0, 0]), sack("#b8a478", [0.55, 0, 0.2])], -58, -67));
  add(S, p);
  sombra(S, -44, -77, 4, 0.7);
  add(S, carroca(false), -60, -72, 0.2), sombra(S, -60, -72, 2.8);
}
// ------------------------------------------------------------------ 11 · Acampamento da Quadrilha
function quadrilha(S: Site) {
  const [x, z] = M.acampamento;
  palicada(S, anel(x, z, 17, 14, -Math.PI * 1.02, 0.12, 24), [], 2.1);
  pavilhao(S, x + 1, z - 9, 5.4, 4, "#7a2c28", "#4a3a34");
  barraca(S, x - 9.4, z - 5, 0.9, "#6a4a3a", "#9a7458"), barraca(S, x - 11, z + 1.6, 1.5, "#7a6a48", "#ac9a6c"), barraca(S, x + 10.4, z - 3.4, -1.1, "#5e5648", "#8c8068"), barraca(S, x + 11, z + 3.6, -1.6, "#6a4a3a", "#9a7458");
  fogo(S, x, z - 0.4, 1.35, true);
  const p: Geo[] = [];
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.5; p.push(smooth(cyl(0.25, 0.28, 1.8, 10), "#5e4632", [x + Math.cos(a) * 3.2, 0.24, z - 0.4 + Math.sin(a) * 2.8], 1, "#7a5c40", DETAIL.bark, [0, -a + 1.57, Math.PI / 2])); }
  p.push(...mv(caixas(101), x + 6, z - 8.6, 0.4), ...mv(caixas(104), x - 5.4, z - 9, 1.7), ...bau(x + 4.6, z - 6.2, 0.4, true), ...bau(x - 2.6, z - 6.2, -0.5), ...mv([placed(woodpileGeo(12), [0, 0, 0], 1)], x - 6.4, z + 5.6, 0.7));
  // alvo e boneco de treino
  p.push(pau([x + 7, 0.95, z + 7.4], 1.9, 0.09), viga(1.5, 0.12, 0.12, [x + 7, 1.35, z + 7.4]), smooth(cyl(0.3, 0.26, 0.9, 10), "#b89a5c", [x + 7, 1.15, z + 7.4], 1, "#d8bc7c", DETAIL.cloth), smooth(ball(0.22), "#c8aa6c", [x + 7, 1.85, z + 7.4]));
  // jaula vazia
  p.push(viga(2, 0.12, 2, [x - 7.8, 0.3, z + 9]), viga(2, 0.12, 2, [x - 7.8, 1.9, z + 9]));
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) p.push(smooth(cyl(0.035, 0.035, 1.6, 6), C.iron, [x - 8.7 + i * 0.36, 1.1, z + 9 + s * 0.9], 1, C.ironT, DETAIL.metal), smooth(cyl(0.035, 0.035, 1.6, 6), C.iron, [x - 7.8 + s * 0.9, 1.1, z + 8.1 + i * 0.36], 1, C.ironT, DETAIL.metal));
  add(S, p);
  for (const [dx, dz] of [[-3.4, -11.6], [5.6, -11.8]] as const) add(S, bandeira(4, RED, REDT), x + dx, z + dz).userData.soft = true;
  vigia(S, x + 14, z - 9, -0.6, RED, REDT);
}
// ------------------------------------------------------------------ 12 · Forte de Varro
export function muro(S: Site, a: P2, b: P2, H: number, seed: number) {
  const p: Geo[] = [], r = rng(seed), L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 1.5), ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
  let h = H;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u;
    h = Math.max(H * 0.45, Math.min(H, h + (r() - 0.46) * 1.7));
    p.push(...mv([wall(L / n + 0.04, h, 1.3, SURF.cantaria, "#80776c", "#a89d8e", [0, h / 2, 0], 0.05), ...(h > H - 0.5 && i % 2 ? [pedra(0.8, 0.7, 1.2, [0, h + 0.33, 0], [0, 0, 0], i)] : [pedra(L / n, 0.18, 1.45, [0, h + 0.05, 0], [0, 0, (r() - 0.5) * 0.1], i)])], x, z, ry));
    if (r() < 0.4) p.push(pedra(0.8, 0.5, 0.6, [x + Math.sin(ry) * 1.6, 0.15, z + Math.cos(ry) * 1.6], [r() * 0.6, r() * 6, r() * 0.4], i));
    S.block(x, z + OZ, 0.75);
    sombra(S, x, z, 1.9, 0.7);
  }
  add(S, p);
}
function forte(S: Site) {
  const [cx, cz] = M.forte, x0 = cx - 18, x1 = cx + 18, z0 = cz - 16, z1 = cz + 6;
  muro(S, [x0, z0], [x1, z0], 4.2, 1201), muro(S, [x0, z0], [x0, z1], 3.6, 1202), muro(S, [x1, z0], [x1, z1], 3.6, 1203);
  muro(S, [x0, z1], [cx - 5, z1], 2.6, 1204), muro(S, [cx + 5, z1], [x1, z1], 2.6, 1205);
  ruinTower(S, x0, z1 + OZ, 2.7, 6, 1.6, 71), ruinTower(S, x1, z1 + OZ, 2.7, 7, 1.4, 72), ruinTower(S, x0, z0 + OZ, 3, 8, 0.7, 73), ruinTower(S, x1, z0 + OZ, 3, 7.4, 2.4, 74);
  const p: Geo[] = [];
  // arco do portão
  for (const s of [-1, 1]) p.push(wall(1.6, 3.4, 1.9, SURF.cantaria, "#857c70", "#aea393", [cx + s * 4.3, 1.7, z1], 0.06), pedra(2, 0.3, 2.2, [cx + s * 4.3, 3.45, z1], [0, 0, 0], s + 5));
  p.push(...mv(coluna(0, 0, 3.4, 3), cx - 8, cz - 9), ...mv(coluna(0, 0, 1.7, 5), cx + 8, cz - 9), ...mv(coluna(0, 0, 3.4, 7), cx - 8, cz - 3), ...mv(coluna(0, 0, 2.2, 9), cx + 8, cz - 3));
  // o trono de Varro: cadeira de juiz roubada, em cima de um estrado, com o saque em volta
  p.push(pedra(5, 0.3, 3, [cx, 0.12, cz - 12.6], [0, 0, 0], 2));
  p.push(viga(1.3, 0.55, 1, [cx, 0.55, cz - 12.9], [0, 0, 0], "#5a2a24", "#8a4a3a"), viga(1.5, 2.2, 0.22, [cx, 1.35, cz - 13.45], [0, 0, 0], "#4e2a20", "#7a4634"), ...[-1, 1].flatMap((s) => [viga(0.2, 0.75, 1, [cx + s * 0.68, 0.9, cz - 12.9], [0, 0, 0], "#4e2a20", "#7a4634"), smooth(ball(0.15), C.gold, [cx + s * 0.68, 2.52, cz - 13.45], 1, C.goldT, DETAIL.metal)]));
  p.push(...bau(cx - 2.6, cz - 12.2, 0.4, true), ...bau(cx + 2.7, cz - 12.4, -0.5, true), ...bau(cx + 3.8, cz - 11.4, 0.2), ...mv(caixas(111), cx - 4.6, cz - 13, 0.2), ...mv(caixas(114), cx + 12, cz - 13.4, 0.8), ...mv(caixas(117), cx - 14.4, cz - 2, 2));
  const r = rng(1212);
  for (let i = 0; i < 60; i++) p.push(smooth(cyl(0.07, 0.07, 0.03, 8), "#d8a83a", [cx + (r() - 0.5) * 7, 0.29 * (r() < 0.6 ? 1 : 0.1), cz - 12.3 + (r() - 0.5) * 3], 1, "#ffe08a", DETAIL.metal, [(r() - 0.5) * 0.5, 0, 0]));
  add(S, p);
  for (const s of [-1, 1]) {
    add(S, mv(bandeira(3, RED, REDT), 0, 0, 0, 3.4), cx + s * 4.3, z1).userData.soft = true;
    add(S, bandeira(4.4, RED, REDT), cx + s * 4.2, cz - 14.2).userData.soft = true;
  }
  fogo(S, cx - 10.6, cz - 6, 1.1), fogo(S, cx + 10.8, cz - 6.4, 1.1);
  barraca(S, cx - 13, cz - 11, 0.9, "#6a4a3a", "#9a7458"), barraca(S, cx + 13, cz - 2, -1.6, "#5e5648", "#8c8068");
}
// ------------------------------------------------------------------ Mina do Corvo: a boca, o pátio de carga e as cruzes
function mina(S: Site) {
  const [x, z] = M.mina, p: Geo[] = [], r = rng(414);
  const pedrao = (dx: number, y: number, dz: number, s: V3, k: number) => p.push(placed(boulder(k, 3, "#6b655e", "#a0988c", "#7a7c40", 1), [x + dx, y, z + dz], s, k));
  pedrao(-3.3, 1.1, -1.2, [1.7, 2.4, 1.9], 401), pedrao(3.3, 1.1, -1.2, [1.7, 2.2, 1.9], 402), pedrao(0, 4.5, -2.2, [3.4, 1.25, 1.9], 403), pedrao(0, 1.4, -3.8, [3.4, 2.8, 1.6], 404), pedrao(-5, 0.4, 0.6, [1.1, 1, 1.1], 405), pedrao(5.1, 0.4, 0.4, [1.2, 0.9, 1], 406);
  // a galeria sumindo no escuro, com duas escoras à vista
  p.push(pc(box(3.2, 2.9, 0.2), "#0a0809", [x, 1.4, z - 0.9], { tex: 0 }));
  for (const [d, h] of [[0.55, 3], [-0.5, 2.75]] as const) { for (const s of [-1, 1]) p.push(viga(0.3, h, 0.3, [x + s * 1.75, h / 2, z + d], [0, 0, s * -0.04])); p.push(viga(4.2, 0.36, 0.36, [x, h + 0.04, z + d], [0, 0, 0.015])); }
  // as tábuas do lacre, arrancadas e jogadas de lado
  for (const [a, b, t] of [[-2.5, 2.4, 0.4], [-3, 3.1, -0.3], [2.7, 2.2, 1.9], [-2.1, 3.5, 1.1]] as const) p.push(viga(2.4, 0.09, 0.28, [x + a, 0.07, z + b], [0, t, 0.03], "#6b5238", "#93754f", a * 5));
  // trilho até a rampa de carga
  for (const s of [-0.36, 0.36]) p.push(pc(box(0.07, 0.09, 8.4), C.iron, [x + s, 0.1, z + 3.8], { surf: SURF.ferro, top: "#a8a0a0" }));
  for (let i = 0; i < 13; i++) p.push(viga(1.2, 0.08, 0.22, [x, 0.04, z + 0.2 + i * 0.64], [0, 0, 0], WD, WDT, i));
  p.push(...mv([viga(1.05, 0.7, 1.5, [0, 0.76, 0]), pc(box(0.9, 0.05, 1.35), "#1e1814", [0, 1.12, 0], { tex: 0 }), pc(box(1.12, 0.08, 1.6), C.iron, [0, 1.12, 0], { surf: SURF.ferro, top: C.ironT }), pc(box(0.9, 0.06, 1.3), "#1e1814", [0, 1.14, 0], { tex: 0 }), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => smooth(cyl(0.21, 0.21, 0.1, 12), C.iron, [a * 0.4, 0.24, b * 0.45], 1, C.ironT, DETAIL.metal, [0, 0, Math.PI / 2])))], x, z + 7));
  // rampa: o vagonete despejava daqui pra carroça, no fim do caminho
  p.push(viga(3, 0.16, 1.6, [x, 0.42, z + 8.9], [0, 0, 0], C.plank, C.plankT), ...[-1.3, 1.3].flatMap((a) => [-0.6, 0.6].map((b) => pau([x + a, 0.2, z + 8.9 + b], 0.45, 0.1))), ...mv(caixas(231), x + 3.4, z + 8.2, 0.5));
  // rejeito antigo do lado de baixo da boca: pedra sem ferro, que não valia o frete
  for (let k = 0; k < 40; k++) { const q = Math.sqrt(r()) * 2, t = r() * 6.28; p.push(placed(boulder(850 + (k % 9), 1, "#6b5a4e", "#a08a78", null), [x - 6.4 + Math.cos(t) * q, (1 - q / 2) * 1.05 + 0.04, z + 6.2 + Math.sin(t) * q * 0.8], 0.17 + r() * 0.2, r() * 6)); }
  add(S, p);
  add(S, carroca(true), x + 7.6, z + 10, 1.25), sombra(S, x + 7.6, z + 10, 3); // a quadrilha carregando
  // as quatorze cruzes, em duas fileiras viradas pra boca, com flor e vela
  const c: Geo[] = [];
  for (let k = 0; k < 14; k++) {
    const X = x + 8.4 + (k % 7) * 1.05, Z = z - 1.6 + Math.floor(k / 7) * 1.9, t = (r() - 0.5) * 0.14;
    c.push(viga(0.1, 1.05, 0.08, [X, 0.5, Z], [0, 0, t]), viga(0.56, 0.1, 0.08, [X, 0.76, Z], [0, 0, t + (r() - 0.5) * 0.06]), placed(boulder(440 + (k % 5), 1, "#7a7268", "#a89e90", null), [X, 0.05, Z + 0.12], 0.2, k));
    if (k % 3 !== 1) c.push(...[0, 1, 2].map((q) => smooth(ball(0.055), ["#d8c04a", "#e8e2d8", "#c85a5a"][(k + q) % 3], [X - 0.1 + q * 0.1, 0.12 + (q % 2) * 0.05, Z + 0.32])));
    if (k % 5 === 0) S.lamps.push([X, 0.3, Z + OZ + 0.3]);
  }
  add(S, c);
  for (let k = 0; k < 7; k++) S.bare(x + 8.4 + k * 1.05, z + OZ - 0.6, 1.5);
  // Nuno acampou onde dá pra ver as cruzes e a boca ao mesmo tempo
  barraca(S, x + 11.8, z + 4.6, -0.5, "#8a7a5a", "#b8a880"), fogo(S, x + 8.6, z + 4.4, 0.75);
  for (const dx of [-4, -3, -2, -1, 0, 1, 2, 3, 4]) S.block(x + dx, z + OZ, 0.45);
  sombra(S, x, z - 0.4, 5, 0.8);
}
// fonte seca: bacia redonda, coluna quebrada e a bica por onde a água do aqueduto chegava
function fonte(S: Site) {
  const [x, z] = M.fonte, p: Geo[] = [drum(1.75, 1.65, 0.62, 18, SURF.cantaria, "#8f8679", "#b8ad9d"), pc(cyl(1.4, 1.4, 0.05, 18), "#7a6a4e", [0, 0.6, 0], { surf: SURF.terra, top: "#94805e" })];
  for (let k = 0; k < 16; k++) if (k !== 3 && k !== 4 && k !== 11) p.push(pedra(0.68, 0.2, 0.42, [Math.cos(k * 0.3927) * 1.62, 0.68, Math.sin(k * 0.3927) * 1.62], [0, -k * 0.3927 + Math.PI / 2, 0], k));
  p.push(...coluna(0, 0, 1.5, 4), pedra(0.8, 0.45, 0.5, [2.3, 0.2, 1.1], [0.3, 0.7, 0.2], 5), pedra(0.7, 0.4, 0.5, [-1.6, 0.18, 1.9], [0, 1.9, 0.3], 7));
  add(S, p, x, z);
  sombra(S, x, z, 2.8, 0.7);
}
function aterro(S: Site) {
  // muretas dos dois lados do aterro, com bueiro em arco por onde passava o ribeirão
  const p: Geo[] = [];
  for (const s of [-1, 1]) {
    const pts: P2[] = [-7, -3.5, 0, 3.5, 7].map((d) => [estradaX(ATERRO.z + d) + s * 3.4, ATERRO.z + d]);
    lowWall(p, S, pts as [number, number][], 40 + s, 0, OZ);
    p.push(...mv([pc(arch(2.1, 1.3, 0.3, 10), C.cut, [0, -0.7, 0], { surf: SURF.pedra, top: C.cutT }), pc(arch(1.5, 1, 0.34, 10), "#0e0c0c", [0, -0.7, 0.02], { tex: 0 })], estradaX(ATERRO.z) + s * 3.5, ATERRO.z, (s * Math.PI) / 2));
  }
  add(S, p);
}
function beira(S: Site) {
  const p: Geo[] = [], r = rng(606);
  // marcos de légua e colunas do império ladeando a estrada
  for (const z of [118, 70, 56, 4, -10, -52, -88, -112]) {
    const x = estradaX(z) - 3.7;
    p.push(pedra(0.5, 1.1, 0.34, [x, 0.5, z], [0, 0.1, 0], Math.round(z + 200)), pc(new THREE.CylinderGeometry(0.25, 0.25, 0.34, 10, 1, false, 0, Math.PI), "#9a9184", [x, 1.04, z], { r: [Math.PI / 2, 0, Math.PI / 2], surf: SURF.pedra, top: "#c2b8a8" }));
    sombra(S, x, z, 0.8);
  }
  for (const [z, s, h] of [[74, 1, 3.4], [66, 1, 1.4], [62, -1, 2.4], [32, 1, 3.4], [-2, 1, 1.2], [-6, -1, 3.4], [-44, -1, 1.8], [-58, 1, 3.4], [-82, 1, 2.2], [-94, 1, 3.4], [-106, -1, 1.3]] as const) {
    const x = estradaX(z) + s * 4.3;
    p.push(...coluna(x, z, h, Math.round(z + 220)));
    sombra(S, x, z, 1.3);
    if (h < 2.6) for (let k = 0; k < 2; k++) p.push(...mv([drum(0.38, 0.36, 1, 12, SURF.pedra, "#9a9184", "#c2b8a8", [0, -0.5, 0])], x + s * (1.4 + k * 1.15), z + (r() - 0.5), r() * 0.6, 0.3, Math.PI / 2, 0));
  }
  add(S, p);
  // carroça largada no meio do caminho de quem sobe
  add(S, mv(carroca(false), 0, 0, 0, 0.95, 0, 1.3), estradaX(-18) + 6.5, -18, 0.7), sombra(S, estradaX(-18) + 6.5, -18, 3);
  // o desabamento que fechava o norte: os ogros levaram o miolo numa noite, arrastando. Ficou o que não prestava, dos lados
  const q: Geo[] = [], [nx, nz] = M.norte;
  for (let i = 0; i < 34; i++) {
    const x = nx + (r() - 0.5) * 17, z = nz + (r() - 0.5) * 4.5, k = 0.8 + r() * 1.3;
    if (Math.abs(x - estradaX(z)) < 3 + k) continue;
    q.push(placed(boulder(500 + i, 2, "#6d675f", "#a39a8d", r() < 0.4 ? "#7a7c40" : null), [x, 0.3 + r() * 0.9, z], [k, k * 0.85, k], r() * 6));
    S.block(x, z + OZ, k * 0.85);
  }
  for (let x = Math.ceil(nx - 9); x <= nx + 9; x++) if (Math.abs(x - estradaX(nz)) > 3.6) S.block(x, nz + OZ, 0.6), S.block(x, nz - 1 + OZ, 0.6);
  // sulcos do arrasto, sumindo na garganta, e os troncos que serviram de rolete
  for (const d of [-1.3, 0.2, 1.5]) for (let z = nz + 5; z > nz - 8; z -= 0.6) S.bare(estradaX(z) + d, z + OZ, 0.35), S.shade(estradaX(z) + d, z + OZ, 0.6, 0.45);
  for (const [a, b, t] of [[3.9, 3.4, 0.4], [4.6, 4.2, 0.7], [-4.2, 4.6, -0.5]] as const) q.push(smooth(cyl(0.16, 0.18, 2.4, 8), "#6a4e34", [nx + a, 0.16, nz + b], 1, "#98764e", DETAIL.bark, [Math.PI / 2, 0, t]));
  add(S, q);
  for (let i = -8; i <= 8; i += 2) if (Math.abs(i) > 3) sombra(S, nx + i, nz, 3, 0.7);
  placa(S, nx + 4.6, nz + 6.4, [-Math.PI / 2]);
  // juncos secos e pedras do leito são postos junto com as plantas (estrada.ts)
}

export function buildMarcos(S: Site) {
  usaMapa(EZ0, noCaminho0);
  posto(S), vala(S), pasto(S), aqueduto(S), forca(S), caravana(S), olaria(S), canil(S), pedagio(S), ninho(S), curral(S), quadrilha(S), forte(S), mina(S), fonte(S), aterro(S), beira(S);
}

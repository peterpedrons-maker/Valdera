import * as THREE from "three";
import { DETAIL } from "./detail";
import { caixas, mv, pau, pedra, viga } from "./estrada-marcos";
import { boulder, placed } from "./flora";
import { type RoofKind, C, drum, pc, roof, wall } from "./kit";
import { barrelGeo, hayGeo, rng, stumpGeo } from "./props";
import { SURF } from "./surface";
import { type Site, ball, box, cyl, sack, smooth } from "./village";

// Peças de lugar largado que servem a qualquer mapa: casa caída, cova, telheiro, lança fincada, poço, monte de carvão.
// Devolvem geometria (quem chama junta com `add`) ou desenham direto no Site. Medidas locais; `oz` é o meio do mapa.
type Geo = THREE.BufferGeometry;
type V3 = [number, number, number];
export interface Caida { h?: number; surf?: number; c?: string; t?: string; porta?: number; resto?: number; seed: number; vigas?: number; queimada?: boolean }

// casa sem telhado: parede que sobe e desce, porta na frente (+z), vigas caídas dentro. `resto`: quanto sobrou, 0 a 1
export function casaCaida(S: Site, oz: number, x: number, lz: number, w: number, d: number, o: Caida): Geo[] {
  const { h = 2.8, surf = SURF.alvenaria, c = "#80776a", t = "#aba08e", porta = 0, resto = 0.7, vigas = 3 } = o, r = rng(o.seed), p: Geo[] = [];
  const cor = o.queimada ? ["#3a342f", "#5a5148"] : [c, t];
  const lado = (ax: number, az: number, bx: number, bz: number, frente = false) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L)), ry = Math.atan2(-(bz - az), bx - ax); let q = h * (0.5 + r() * 0.5);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, X = ax + (bx - ax) * u, Z = az + (bz - az) * u;
      q = Math.max(0, Math.min(h, q + (r() - 0.5) * h * 0.9)); if (i === 0 || i === n - 1) q = Math.max(q, h * 0.6);
      const alt = r() > resto ? q * 0.25 : q;
      if ((frente && Math.abs(X - x - porta) < 1.3) || alt < 0.3) { if (r() < 0.6) p.push(pedra(0.5, 0.3, 0.45, [X + (r() - 0.5), 0.12, Z + (r() - 0.5) * 1.6], [r(), r() * 3, 0], i)); continue; }
      p.push(...mv([wall(L / n + 0.03, alt, 0.42, surf, cor[0], cor[1], [0, alt / 2, 0], 0.05)], X, Z, ry));
      S.block(Math.round(X), Math.round(Z) + oz, 0.45);
    }
  };
  lado(x - w / 2, lz - d / 2, x + w / 2, lz - d / 2), lado(x - w / 2, lz - d / 2, x - w / 2, lz + d / 2), lado(x + w / 2, lz - d / 2, x + w / 2, lz + d / 2), lado(x - w / 2, lz + d / 2, x + w / 2, lz + d / 2, true);
  const [vc, vt] = o.queimada ? ["#2c211b", "#4e3e34"] : ["#5a4330", "#80644a"];
  for (let i = 0; i < vigas; i++) p.push(viga(2 + r() * w * 0.4, 0.2, 0.22, [x + (r() - 0.5) * w * 0.6, 0.35 + r() * 0.5, lz + (r() - 0.6) * d * 0.5], [0, r() * 3, 0.16 + r() * 0.25], vc, vt, i));
  for (let i = 0; i < w; i++) p.push(pedra(0.3 + r() * 0.4, 0.26, 0.4, [x + (r() - 0.5) * w * 1.3, 0.1, lz + (r() - 0.5) * d * 1.4], [r(), r() * 3, 0], i));
  S.shade(x, lz + oz, Math.max(w, d) * 0.8, 0.6), S.bare(x, lz + oz, Math.min(w, d) * 0.5);
  return p;
}
// telheiro aberto: quatro ou seis pés e um telhado
export function telheiro(x: number, z: number, w: number, d: number, kind: RoofKind, seed: number, y = 2.5, sag = 0.12): Geo[] {
  const p: Geo[] = [];
  for (const a of w > 4.5 ? [-w / 2, 0, w / 2] : [-w / 2, w / 2]) for (const b of [-d / 2, d / 2]) p.push(pau([x + a, y / 2, z + b], y, 0.12));
  p.push(...mv(roof({ w: w + 0.6, d: d + 0.6, rise: Math.max(0.9, d * 0.33), y, kind, seed, over: 0.4, gable: 0.35, sag }), x, z));
  return p;
}
// covas em fileira, com cruz de pau ou laje. Não fecha passagem: é cova
export function covas(x: number, z: number, cols: number, filas: number, seed: number, o: { laje?: boolean; dx?: number; dz?: number; falta?: number } = {}): Geo[] {
  const { laje = false, dx = 2.3, dz = 3, falta = 0.12 } = o, r = rng(seed), p: Geo[] = [];
  for (let j = 0; j < filas; j++) for (let i = 0; i < cols; i++) {
    if (r() < falta) continue;
    const X = x + (i - (cols - 1) / 2) * dx, Z = z + (j - (filas - 1) / 2) * dz, t = (r() - 0.5) * 0.16;
    p.push(pc(box(0.9, 0.22, 1.7, 0.09), "#5c4632", [X, 0.05, Z], { surf: SURF.terra, top: "#7a6046", seed: i + j * 9 }));
    if (laje) p.push(pedra(0.72, 0.95, 0.18, [X, 0.46, Z - 0.95], [t, 0, t], i + j * 7));
    else p.push(pau([X, 0.55, Z - 0.95], 1.15, 0.05, [t, 0, t]), viga(0.6, 0.09, 0.07, [X, 0.78, Z - 0.95], [0, 0, t]));
  }
  return p;
}
export const lanca = (x: number, z: number, h: number, tx: number, tz: number, trapo?: string): Geo[] => mv([
  pau([0, h / 2, 0], h, 0.032), smooth(new THREE.ConeGeometry(0.075, 0.34, 6), "#aab2bc", [0, h + 0.15, 0], 1, "#e4e8ee", DETAIL.metal),
  ...(trapo ? [pc(box(0.62, 0.42, 0.03, 0.01), trapo, [0.33, h - 0.42, 0], { surf: SURF.pano, vary: 0 }), pc(box(0.3, 0.3, 0.03, 0.01), trapo, [0.72, h - 0.5, 0.02], { surf: SURF.pano, vary: 0, r: [0, 0.3, 0.2] })] : []),
], x, z, x * 1.3, 0, tx, tz);
export const escudo = (x: number, z: number, ry: number, c: string, pe = false): Geo[] => mv([
  smooth(cyl(0.44, 0.44, 0.07, 16), c, [0, 0, 0], 1, undefined, DETAIL.wood), smooth(new THREE.TorusGeometry(0.44, 0.045, 6, 18), C.iron, [0, 0, 0], 1, C.ironT, DETAIL.metal, [Math.PI / 2, 0, 0]), smooth(ball(0.12), C.iron, [0, 0.05, 0], [1, 0.6, 1], C.ironT, DETAIL.metal),
], x, z, ry, pe ? 0.4 : 0.05, pe ? 1.25 : 0.1);
export function poco(S: Site, oz: number, x: number, z: number, kind: RoofKind = "lasca", seco = false): Geo[] {
  const p = [drum(0.95, 0.95, 0.85, 16, SURF.alvenaria, "#7c7166", "#a09384", [x, 0, z]), pc(cyl(0.72, 0.72, 0.03, 16), seco ? "#2a2018" : "#16222a", [x, 0.8, z], { tex: 0 })];
  for (const s of [-1, 1]) p.push(pau([x + s * 0.95, 1.1, z], 2.2, 0.08));
  p.push(...mv(roof({ w: 2, d: 1.5, rise: 0.6, y: 2.1, kind, seed: Math.round(x * 3 + z), over: 0.25, gable: 0.2 }), x, z));
  S.block(x, z + oz, 0.9), S.shade(x, z + oz, 2.2, 0.7), S.bare(x, z + oz, 1.6);
  return p;
}
// medas de carvão: lenha coberta de terra, queimando por dentro
export function meda(S: Site, oz: number, x: number, z: number, k: number, acesa: boolean, seed: number): Geo[] {
  const p = [smooth(new THREE.SphereGeometry(1.7 * k, 18, 8, 0, 6.283, 0, 1.571), "#2e2620", [x, -0.05, z], [1, 0.82, 1], "#4e4238", DETAIL.none), smooth(cyl(0.2 * k, 0.26 * k, 0.4, 10), "#1a1512", [x, 1.38 * k, z], 1, "#3a2e26")];
  const r = rng(seed); for (let i = 0; i < 14; i++) { const a = r() * 6.28; p.push(smooth(cyl(0.07, 0.08, 0.7, 6), "#241c17", [x + Math.cos(a) * 1.85 * k, 0.08, z + Math.sin(a) * 1.85 * k], 1, "#443830", DETAIL.bark, [Math.PI / 2, 0, r() * 3])); }
  if (acesa) S.smokes.push([x, 1.8 * k, z + oz]), p.push(smooth(ball(0.13), "#ff7a2a", [x + 1.45 * k, 0.32, z + 0.7 * k], [1, 0.6, 1], "#ffc060"));
  S.block(x, z + oz, 1.5 * k), S.shade(x, z + oz, 2.7 * k, 0.75), S.bare(x, z + oz, 2.3 * k);
  return p;
}
export const barris = (x: number, z: number, n: number, seed: number, marca?: string): Geo[] => Array.from({ length: n }, (_, i) => {
  const a = i * 1.9 + seed, d = i ? 0.55 + (i % 3) * 0.32 : 0, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d;
  return [placed(barrelGeo(seed + i), [X, 0, Z], 1, a), ...(marca ? [pc(box(0.3, 0.2, 0.03, 0.01), marca, [X, 0.5, Z + 0.4], { tex: 0, vary: 0 })] : [])];
}).flat();
export const sacos = (x: number, z: number, n: number, c = "#c8b48a", seed = 1): Geo[] => Array.from({ length: n }, (_, i) => sack(c, [x + (i % 3) * 0.52 + (i > 2 ? 0.24 : 0), i > 4 ? 0.42 : 0, z + Math.floor((i % 5) / 3) * 0.44], 0.88 + ((i * 7 + seed) % 5) * 0.05));
export const toco = (x: number, z: number, k: number, seed: number) => placed(stumpGeo(seed), [x, -0.02, z], k, seed * 1.7);
export const feno = (x: number, z: number, k: number, seed: number) => placed(hayGeo(seed), [x, 0, z], k, seed);
export const matacao = (x: number, y: number, z: number, s: V3 | number, seed: number, c = "#756f66", t = "#a89f92") => placed(boulder(seed, 2, c, t, null), [x, y, z], s, seed);
export const pilha = (x: number, z: number, seed: number, ry = 0) => mv(caixas(seed), x, z, ry);

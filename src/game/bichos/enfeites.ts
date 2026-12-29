import { box, cone, ell, field, paint, type Prim } from "../sculpt";
import type { V3 } from "./base";

// Marca de cada raro: peças que assentam na superfície do corpo do parente (o ponto sai de um raio que
// bate na escultura), pra ele ser reconhecido de longe pela forma e não só pela cor.
const { sin, cos, abs, PI } = Math;
type Part = Prim[][]; // formas por osso
const ends = (p: Prim): [V3, V3][] => (p.kind === "cone" ? [[p.a, [p.ra, p.ra, p.ra]], [p.b, [p.rb, p.rb, p.rb]]] : p.kind === "ring" ? [[p.c, [p.R + p.r, p.r, p.R + p.r]]] : p.kind === "saia" ? [[p.c, [p.r, p.len, p.r]]] : p.kind === "forma" ? p.pts.map((v): [V3, V3] => [[v[0], v[1], v[2]], [v[3], Math.max(v[4], v[5]), v[3]]]) : [[p.c, p.kind === "ell" ? p.r : p.h]]);

class Kit {
  private lo: V3[] = [];
  private hi: V3[] = [];
  private base: Prim[][];
  constructor(private parts: Part) {
    this.base = parts.map((l) => l.filter((p) => !p.paint));
    parts.forEach((l, i) => {
      const lo: V3 = [9, 9, 9], hi: V3 = [-9, -9, -9];
      for (const p of l) if (!p.paint && !p.sub) for (const [c, r] of ends(p)) for (let k = 0; k < 3; k++) (lo[k] = Math.min(lo[k], c[k] - r[k])), (hi[k] = Math.max(hi[k], c[k] + r[k]));
      this.lo[i] = lo, this.hi[i] = hi;
    });
  }
  add(b: number, ...p: Prim[]) { this.parts[b].push(...p); }
  // fração da caixa do osso → posição (x: -1..1; y e z: 0..1)
  pos(b: number, x: number, y: number, z: number): V3 {
    const l = this.lo[b], h = this.hi[b];
    return [x * Math.max(abs(l[0]), abs(h[0])), l[1] + (h[1] - l[1]) * y, l[2] + (h[2] - l[2]) * z];
  }
  private march(b: number, o: V3, d: V3): V3 {
    let t = 0;
    for (let i = 0; i < 60; i++) { const q = field(this.base[b], o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t); if (q < 0.002) break; t += Math.max(0.002, q * 0.8); if (t > 1.6) { t = 0.35; break; } }
    return [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t];
  }
  up(b: number, x: number, z: number): V3 { const p = this.pos(b, x, 1, z); return this.march(b, [p[0], p[1] + 0.05, p[2]], [0, -1, 0]); }
  side(b: number, s: number, y: number, z: number): V3 { const p = this.pos(b, s, y, z); return this.march(b, [p[0] + s * 0.05, p[1], p[2]], [-s, 0, 0]); }
  front(b: number, x: number, y: number): V3 { const p = this.pos(b, x, y, 1); return this.march(b, [p[0], p[1], p[2] + 0.05], [0, 0, -1]); }
  back(b: number, x: number, y: number): V3 { const p = this.pos(b, x, y, 0); return this.march(b, [p[0], p[1], p[2] - 0.05], [0, 0, 1]); }
}
type K = Kit;
const o = (p: V3, x: number, y: number, z: number): V3 => [p[0] + x, p[1] + y, p[2] + z];
const two = (f: (s: number) => void) => (f(1), f(-1));

// ------------------------------------------------------------------ motivos
// crista de pontas da frente pra trás
const crista = (k: K, b: number, z0: number, z1: number, n: number, len: number, r: number, c: string[], lay = 0.5) => {
  for (let i = 0; i < n; i++) { const t = i / (n - 1), p = k.up(b, 0, z0 + (z1 - z0) * t), l = len * (0.62 + 0.38 * sin(PI * (0.15 + t * 0.75))); k.add(b, cone(o(p, 0, -r * 0.6, 0), o(p, 0, l, -l * lay), r, r * 0.14, c[i % c.length], 0.006)); }
};
const cristal = (k: K, b: number, p: V3, d: V3, len: number, c: string[]) => {
  for (const [i, [x, z, q]] of ([[0, 0, 1], [0.45, 0.2, 0.66], [-0.4, -0.3, 0.72], [0.05, 0.5, 0.5]] as V3[]).entries()) {
    const e: V3 = [p[0] + (d[0] + x) * len * q, p[1] + d[1] * len * q, p[2] + (d[2] + z) * len * q];
    k.add(b, cone(o(p, x * len * 0.2, -0.02, z * len * 0.2), e, len * 0.2 * (0.6 + q * 0.4), len * 0.02, c[i % c.length], 0.003));
  }
};
const chifres = (k: K, b: number, x: number, z: number, pts: V3[], r: number, c: string, tip = c) => two((s) => {
  let a = o(k.up(b, x * s, z), 0, -r * 0.5, 0);
  pts.forEach((q, i) => { const e = o(a, q[0] * s, q[1], q[2]), r0 = r * (1 - i / pts.length), r1 = r * (1 - (i + 1) / pts.length) + 0.004; k.add(b, cone(a, e, r0, r1, i === pts.length - 1 ? tip : c, 0.006)); a = e; });
});
const coroa = (k: K, b: number, z: number, R: number, h: number, c: string, n = 7, gem?: string) => {
  const p = k.up(b, 0, z);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2; k.add(b, ell([p[0] + sin(a) * R, p[1] + 0.012, p[2] + cos(a) * R], [R * 0.24, h * 0.24, R * 0.24], c, 0.01)); }
  for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2; k.add(b, cone([p[0] + sin(a) * R, p[1] + 0.02, p[2] + cos(a) * R], [p[0] + sin(a) * R * 1.25, p[1] + h * (i % 2 ? 0.75 : 1), p[2] + cos(a) * R * 1.25], R * 0.2, R * 0.05, c, 0.004)); }
  if (gem) k.add(b, ell([p[0], p[1] + h * 0.2, p[2] + R * 1.15], [R * 0.2, R * 0.24, R * 0.14], gem, 0.002));
};
const flecha = (k: K, b: number, p: V3, d: V3, c = "#d8483a", len = 0.34) => {
  const e: V3 = [p[0] + d[0] * len, p[1] + d[1] * len, p[2] + d[2] * len];
  k.add(b, cone(o(p, -d[0] * 0.04, -d[1] * 0.04, -d[2] * 0.04), e, 0.013, 0.013, "#a8804e", 0.002), ell(o(e, -d[0] * 0.03, -d[1] * 0.03, -d[2] * 0.03), [0.032, 0.05, 0.032], c, 0.002));
};
const musgo = (k: K, b: number, n: number, c: string[], r = 0.07, z0 = 0.1, z1 = 0.85) => {
  for (let i = 0; i < n; i++) { const x = sin(i * 7.3) * 0.55, z = z0 + ((i * 0.618) % 1) * (z1 - z0), p = k.up(b, x, z), q = r * (0.7 + 0.5 * abs(sin(i * 3.1))); k.add(b, ell(p, [q, q * 0.5, q], c[i % c.length], 0.012)); }
};
const cogumelo = (k: K, b: number, x: number, z: number, h: number, c: string) => { const p = k.up(b, x, z), t = o(p, x * h * 0.5, h, 0); k.add(b, cone(o(p, 0, -0.02, 0), t, h * 0.2, h * 0.16, "#f0e6cc", 0.004), ell(t, [h * 0.52, h * 0.3, h * 0.52], c, 0.002), ell(o(t, h * 0.22, h * 0.2, h * 0.2), [h * 0.1, h * 0.07, h * 0.1], "#fff4dc", 0.001), ell(o(t, -h * 0.24, h * 0.2, h * 0.04), [h * 0.09, h * 0.07, h * 0.09], "#fff4dc", 0.001)); };
// chapas de metal rebitadas no lombo
const chapas = (k: K, b: number, zs: number[], w: number, c: string, d: string, tilt = 0) => zs.forEach((z, i) => { const p = k.up(b, 0, z); k.add(b, ell(o(p, 0, -0.02, 0), [w, 0.05, w * 0.42], i % 2 ? d : c, 0.003)); two((s) => { const q = k.up(b, s * 0.55, z); k.add(b, box(q, [w * 0.42, 0.018, w * 0.34], i % 2 ? d : c, 0.012, [tilt, 0, -s * 0.7], 0.003), ell(o(q, 0, 0.022, 0), [0.016, 0.014, 0.016], "#f0d890", 0.001)); }); });
// coleira ou cinta em volta de um eixo inclinado (tilt: 0 = em pé, PI/2 = deitado)
const cinta = (k: K, b: number, c: V3, R: [number, number], tilt: number, r: number, col: string, studs?: string) => {
  for (let i = 0; i < 26; i++) { const a = (i / 26) * PI * 2, x = sin(a) * R[0], u = cos(a) * R[1], p: V3 = [c[0] + x, c[1] + u * sin(tilt), c[2] + u * cos(tilt)]; k.add(b, ell(p, [r * 1.25, r * 1.25, r * 1.25], col, 0.012)); if (studs && i % 3 === 0) k.add(b, cone(p, [c[0] + x * 1.32, c[1] + u * 1.32 * sin(tilt), c[2] + u * 1.32 * cos(tilt)], r * 0.8, r * 0.1, studs, 0.002)); }
};
const elos = (k: K, b: number, a: V3, n: number, col: string, r = 0.026, dx = 0) => { for (let i = 0; i < n; i++) k.add(b, ell(o(a, dx * i, -i * r * 1.7, 0), i % 2 ? [r * 0.55, r * 1.15, r] : [r, r * 1.15, r * 0.55], col, 0.002)); };
// caveira de enfeite
const caveira = (k: K, b: number, p: V3, r: number) => k.add(b, ell(p, [r, r * 0.95, r * 1.05], "#efe4c8", 0.004), box(o(p, 0, -r * 0.8, r * 0.35), [r * 0.55, r * 0.35, r * 0.5], "#efe4c8", r * 0.2), paint(ell(o(p, r * 0.4, -r * 0.05, r * 0.95), [r * 0.3, r * 0.3, r * 0.5], "#1c1216")), paint(ell(o(p, -r * 0.4, -r * 0.05, r * 0.95), [r * 0.3, r * 0.3, r * 0.5], "#1c1216")));
const lanterna = (k: K, b: number, p: V3, h: number, c = "#ffd25a") => k.add(b, box(p, [h * 0.36, h * 0.44, h * 0.36], c, h * 0.08), box(o(p, 0, h * 0.5, 0), [h * 0.46, h * 0.07, h * 0.46], "#4a4650", 0.01), box(o(p, 0, -h * 0.5, 0), [h * 0.46, h * 0.07, h * 0.46], "#4a4650", 0.01), cone(o(p, 0, h * 0.55, 0), o(p, 0, h * 0.8, 0), h * 0.3, h * 0.06, "#4a4650", 0.004), ...[1, -1].flatMap((s) => [1, -1].map((q) => box(o(p, s * h * 0.36, 0, q * h * 0.36), [h * 0.05, h * 0.46, h * 0.05], "#4a4650", 0.004))));
const olhos = (k: K, b: number, at: [number, number][], r: number, c: string) => at.forEach(([x, y]) => { const p = k.front(b, x, y); k.add(b, ell(p, [r, r, r * 0.8], c, 0.003), ell(o(p, 0, 0, r * 0.62), [r * 0.4, r * 0.55, r * 0.3], "#1c1216", 0)); });
const listra = (k: K, b: number, z: number, w: number, c: string) => { const p = k.pos(b, 0, 0.5, z); k.add(b, paint(box(p, [2, 2, w], c, 0))); };

// ------------------------------------------------------------------ quem leva o quê
export const ENFEITES: Record<string, (k: K) => void> = {
  // Vale (lobo e javali)
  "orelha-cortada": (k) => { crista(k, 0, 0.92, 0.35, 8, 0.17, 0.05, ["#e8e0d8", "#a89c94"], 0.7); flecha(k, 0, k.up(0, 0.35, 0.5), [0.35, 0.85, -0.3]); flecha(k, 0, k.up(0, -0.3, 0.3), [-0.4, 0.8, -0.35], "#f0ead8"); },
  "roi-corda": (k) => { crista(k, 0, 0.8, 0.3, 7, 0.1, 0.04, ["#4a3a30", "#2a201c"], 0.8); cinta(k, 1, k.pos(1, 0, 0.42, 0.3), [0.14, 0.15], 0.9, 0.026, "#c8a874"); },
  "presa-de-ferro": (k) => { chapas(k, 0, [0.72, 0.54, 0.36], 0.19, "#aab6c6", "#7a889c"); two((s) => { const p = k.pos(1, s * 0.5, 0.3, 0.86); k.add(1, cone(p, o(p, s * 0.09, 0.1, 0.08), 0.034, 0.026, "#c8d2de", 0.004), cone(o(p, s * 0.09, 0.1, 0.08), o(p, s * 0.07, 0.24, 0.1), 0.026, 0.004, "#eef4fa", 0.004)); }); },
  "mula-sem-dono": (k) => { crista(k, 0, 0.95, 0.5, 6, 0.2, 0.05, ["#5ae0ff", "#2a7ab8"], 0.8); crista(k, 1, 0.75, 0.05, 6, 0.24, 0.05, ["#a8f4ff", "#5ae0ff", "#2a7ab8"], 0.9); cinta(k, 1, k.pos(1, 0, 0.42, 0.3), [0.14, 0.15], 0.9, 0.018, "#4a3020"); elos(k, 1, k.side(1, 0.9, 0.3, 0.6), 7, "#8a94a2"); },
  "panela-funda": (k) => { const p = k.up(2, 0, 0.4); k.add(2, cone(o(p, 0, -0.1, 0), o(p, 0, 0.16, 0), 0.25, 0.23, "#4a4e58", 0.004), cone(o(p, 0.22, 0.06, 0), o(p, 0.52, 0.1, 0.02), 0.028, 0.034, "#7a4a2a", 0.004), ell(o(p, 0, -0.08, 0), [0.27, 0.028, 0.27], "#6a7080", 0.003), ell(o(p, -0.1, 0.05, 0.2), [0.05, 0.03, 0.02], "#c88a3a", 0.003)); two((s) => { const q = k.front(1, s * 0.4, 0.72); k.add(1, cone(o(q, 0, 0.12, -0.05), o(q, 0, -0.14, 0.02), 0.012, 0.012, "#c8a060", 0.002), ell(o(q, 0, -0.2, 0.03), [0.055, 0.08, 0.05], s > 0 ? "#d84a3a" : "#e8c860", 0.004)); }); },
  "chifre-torto": (k) => { chifres(k, 1, 0.3, 0.35, [[0.14, 0.13, -0.06], [0.17, 0.02, 0.06], [0.05, -0.1, 0.14], [-0.08, -0.05, 0.1]], 0.062, "#6a5a7a", "#e8dcf0"); musgo(k, 0, 6, ["#8a7a9a", "#c8b8d8"], 0.08); elos(k, 1, k.side(1, 0.6, 0.2, 0.7), 5, "#c8a04a"); },
  "penas-negras": (k) => { crista(k, 1, 0.55, 0.05, 6, 0.17, 0.03, ["#2a1e3a", "#8a5ae0"], 0.9); coroa(k, 1, 0.42, 0.065, 0.1, "#e0b84a", 6, "#d84a6a"); crista(k, 0, 0.7, 0.15, 5, 0.12, 0.035, ["#3a2a52", "#2a1e3a"], 1.3); },
  "oito-olhos": (k) => { olhos(k, 0, [[0.3, 0.85], [-0.3, 0.85], [0.62, 0.72], [-0.62, 0.72], [0.12, 0.98], [-0.12, 0.98]], 0.042, "#ffd23a"); crista(k, 1, 0.9, 0.15, 6, 0.2, 0.045, ["#d83a4a", "#5a1420"], 0.4); two((s) => { for (const z of [0.3, 0.6]) { const p = k.side(1, s, 0.6, z); k.add(1, cone(p, o(p, s * 0.16, 0.12, 0), 0.036, 0.004, "#5a1420", 0.004)); } }); },
  "dona-lama": (k) => { musgo(k, 0, 5, ["#5a4028", "#8a6440"], 0.09, 0.2, 0.9); coroa(k, 2, 0.35, 0.09, 0.13, "#a8884a", 7, "#7ad05a"); two((s) => { const p = k.side(2, s, 0.55, 0.3); k.add(2, cone(p, o(p, s * 0.1, -0.05, 0.02), 0.03, 0.012, "#5a4028", 0.004), ell(o(p, s * 0.1, -0.09, 0.02), [0.026, 0.034, 0.026], "#e8c860", 0.002)); }); },
  "papo-verde": (k) => { const p = k.front(0, 0, 0.55); k.add(0, ell(o(p, 0, 0.02, -0.02), [0.24, 0.17, 0.16], "#d8ff7a", 0.03)); for (let i = 0; i < 9; i++) k.add(0, ell(k.up(0, sin(i * 5) * 0.7, 0.1 + i * 0.07), [0.045, 0.04, 0.045], i % 2 ? "#e8ff9a" : "#4a8a2a", 0.006)); cogumelo(k, 0, 0.3, 0.3, 0.17, "#d84a6a"), cogumelo(k, 0, -0.25, 0.18, 0.13, "#d84a6a"); },
  "chifre-de-prata": (k) => { chifres(k, 1, 0.45, 0.4, [[0.2, 0.04, 0.04], [0.1, 0.12, 0.12], [-0.02, 0.16, 0.1]], 0.07, "#e4ecf6", "#ffffff"); cinta(k, 0, k.pos(0, 0, 0.6, 0.8), [0.33, 0.36], 1.35, 0.026, "#8a2f34"); two((s) => { const p = k.pos(0, s * 0.45, 0.32, 0.92); k.add(0, ell(p, [0.055, 0.06, 0.055], "#e0b84a", 0.004)); }); listra(k, 0, 0.4, 0.09, "#8a2f34"); },
  vagoneiro: (k) => { for (const [x, z, c] of [[0.3, 0.3, "#ffb03a"], [-0.35, 0.5, "#5ad0ff"], [0.1, 0.7, "#d85ae0"], [-0.1, 0.25, "#7ae05a"], [0.42, 0.62, "#ff5a5a"]] as [number, number, string][]) cristal(k, 0, k.up(0, x, z), [x * 0.5, 1, 0], 0.26, [c, "#fff4dc"]); lanterna(k, 0, o(k.front(0, 0, 0.8), 0, 0.06, 0.1), 0.17); two((s) => { const p = k.front(0, s * 0.7, 0.35); k.add(0, cone(p, o(p, 0, 0, 0.18), 0.05, 0.006, "#8a94a2", 0.004)); }); },
  "veio-vivo": (k) => { cristal(k, 1, k.up(1, 0.5, 0.4), [0.5, 1, -0.1], 0.36, ["#ffd23a", "#fff0a0"]); cristal(k, 1, k.up(1, -0.5, 0.35), [-0.5, 1, -0.1], 0.28, ["#ffd23a", "#fff0a0"]); cristal(k, 1, k.back(1, 0, 0.7), [0, 0.6, -0.8], 0.34, ["#ffc02a", "#fff0a0"]); coroa(k, 2, 0.5, 0.12, 0.15, "#ffd23a", 6); },
  "musgo-velho": (k) => { musgo(k, 0, 16, ["#6a9a3a", "#8aba4a", "#4a7a2a"], 0.12); cogumelo(k, 0, 0.35, 0.55, 0.2, "#e0503a"), cogumelo(k, 0, -0.3, 0.35, 0.16, "#e8a03a"), cogumelo(k, 0, 0.05, 0.2, 0.24, "#e0503a"); const p = k.up(0, 0, 0.68); k.add(0, cone(o(p, 0, -0.03, 0), o(p, 0.02, 0.3, -0.02), 0.03, 0.018, "#6a4a30", 0.006), ell(o(p, 0.02, 0.38, -0.02), [0.13, 0.12, 0.13], "#7ab03e", 0.02), ell(o(p, 0.1, 0.33, 0.05), [0.08, 0.07, 0.08], "#96cc52", 0.01)); },
  "dama-da-raiz": (k) => { const p = k.up(2, 0, 0.5); for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2, q = o(p, sin(a) * 0.26, 0.0, cos(a) * 0.26); k.add(2, ell(q, [0.075, 0.06, 0.075], i % 2 ? "#ff9ac8" : "#ffd0e4", 0.006), ell(o(q, 0, 0.05, 0), [0.028, 0.02, 0.028], "#ffe07a", 0.002)); } two((s) => { let a = k.side(1, s, 0.75, 0.5); for (let i = 0; i < 4; i++) { const e = o(a, s * 0.02, -0.12, 0.04 * (i % 2 ? -1 : 1)); k.add(1, cone(a, e, 0.024, 0.02, "#4e7a34", 0.004), ell(e, [0.038, 0.03, 0.038], "#ff9ac8", 0.003)); a = e; } }); },
  // barba até o joelho, sobrancelha e coroa de gelo, geada no ombro
  "barba-de-gelo": (k) => { for (let i = -4; i <= 4; i++) { let a = k.front(2, i * 0.13, 0.3 - abs(i) * -0.02); for (const [n, d] of ([[i * 0.012, -0.2, 0.05], [i * 0.008, -0.22, 0.0], [i * -0.004, -0.2 + abs(i) * 0.03, -0.03]] as V3[]).entries()) { const e = o(a, ...d); k.add(2, cone(a, e, 0.06 - n * 0.015, 0.045 - n * 0.017, (i + n) % 2 ? "#eaf4fa" : "#b8d0e2", 0.016)); a = e; } k.add(2, cone(a, o(a, 0, -0.13, 0), 0.02, 0.003, "#a8e0f8", 0.004)); } coroa(k, 2, 0.6, 0.13, 0.24, "#a8e4fa", 9); two((s) => { for (const [x, z, h] of [[0.62, 0.5, 0.26], [0.8, 0.4, 0.2], [0.45, 0.35, 0.18]]) cristal(k, 1, k.up(1, s * x, z), [s * 0.5, 1, -0.1], h, ["#8ccdea", "#f0fcff"]); }); },
  "capitao-vela": (k) => { const p = k.up(2, 0, 0.5); k.add(2, box(o(p, 0, 0.0, 0.0), [0.21, 0.018, 0.13], "#22344a", 0.012), ell(o(p, 0, 0.05, -0.01), [0.12, 0.075, 0.12], "#22344a", 0.01), box(o(p, 0, 0.03, 0.115), [0.05, 0.04, 0.01], "#f0cc6a", 0.01)); two((s) => { const q = k.up(1, s * 0.75, 0.5); k.add(1, box(q, [0.09, 0.02, 0.07], "#d8a848", 0.012, [0, 0, -s * 0.25]), ...[-1, 0, 1].map((i) => cone(o(q, s * 0.07, -0.01, i * 0.04), o(q, s * 0.1, -0.09, i * 0.045), 0.014, 0.008, "#f0cc6a", 0.002))); }); const q = k.back(1, 0, 0.75); k.add(1, box(o(q, 0, -0.16, -0.05), [0.2, 0.3, 0.012], "#efe6cc", 0.01, [0.14, 0, 0.03]), box(o(q, 0, -0.16, -0.066), [0.035, 0.22, 0.006], "#b8402e", 0.004, [0.14, 0, 0.03]), cone(o(q, -0.24, 0.13, -0.02), o(q, 0.24, 0.15, -0.02), 0.018, 0.018, "#7a5a3a", 0.004)); },
  "riso-seco": (k) => { const p = k.front(2, 0, 0.3); k.add(2, ...[-0.05, 0, 0.05].map((x) => paint(cone(o(p, x, 0.02, 0.03), o(p, x * 1.2, -0.06, 0.03), 0.012, 0.004, "#d8483a", 0)))); crista(k, 2, 0.3, 0.0, 7, 0.2, 0.04, ["#d8483a", "#2a1a18"], 0.6); cinta(k, 1, k.pos(1, 0, 0.8, 0.5), [0.13, 0.12], 0, 0.02, "#5a3420", "#efe4c8"); two((s) => caveira(k, 1, o(k.side(1, s, 0.3, 0.5), s * 0.03, -0.05, 0.02), 0.045)); },
  "serpente-do-poco": (k) => { crista(k, 2, 0.45, 0.02, 5, 0.18, 0.032, ["#e0b84a", "#8a2f34"], 0.8); two((s) => { for (let i = 0; i < 4; i++) { const p = k.side(2, s * 0.7, 0.75 - i * 0.16, 0.2); k.add(2, cone(p, o(p, s * 0.19, 0.09 - i * 0.07, -0.05), 0.028, 0.006, i % 2 ? "#e0b84a" : "#8a2f34", 0.006)); } }); cinta(k, 1, k.pos(1, 0, 0.5, 0.5), [0.12, 0.13], 0.4, 0.02, "#e0b84a"); },
  "pinca-de-coral": (k) => { for (const [x, z, h] of [[0.3, 0.4, 0.26], [-0.35, 0.5, 0.22], [0.05, 0.25, 0.32], [-0.1, 0.7, 0.18]]) { const p = k.up(0, x, z); for (const q of [-1, 0, 1]) { const m = o(p, q * 0.05, h * 0.55, 0), e = o(p, q * 0.11, h * (1 - abs(q) * 0.2), q * 0.03); k.add(0, cone(o(p, 0, -0.02, 0), m, 0.03, 0.024, "#ff7a8a", 0.008), cone(m, e, 0.024, 0.02, "#ffb0b8", 0.008)); } } two((s) => k.add(0, ell(k.up(0, s * 0.65, 0.3), [0.05, 0.03, 0.05], "#8ae0d8", 0.004))); },
  "sete-mastros": (k) => { const p = k.up(0, 0, 0.4); k.add(0, cone(o(p, 0, -0.05, 0), o(p, 0.03, 0.5, -0.04), 0.03, 0.022, "#6a4a30", 0.004), box(o(p, 0.02, 0.36, -0.02), [0.2, 0.014, 0.014], "#6a4a30", 0.006), box(o(p, 0.02, 0.24, 0.0), [0.17, 0.11, 0.013], "#e8dcc0", 0.01, [0.1, 0, 0.04]), box(o(p, 0.05, 0.52, -0.04), [0.06, 0.035, 0.012], "#2a2430", 0.004)); cinta(k, 0, k.pos(0, 0, 0.42, 0.48), [0.24, 0.27], 0, 0.02, "#c8b48a"); two((s) => { const q = k.front(0, s * 0.45, 0.5); k.add(0, ell(q, [0.02, 0.02, 0.02], "#e0b84a", 0)); }); },
  "bigode-branco": (k) => { two((s) => { let a = k.front(1, s * 0.25, 0.36); for (const d of [[0.13, -0.06, 0.03], [0.1, -0.12, -0.02], [0.03, -0.13, -0.03]] as V3[]) { const e = o(a, d[0] * s, d[1], d[2]); k.add(1, cone(a, e, 0.05, 0.036, "#ffffff", 0.012)); a = e; } }); two((s) => { const p = k.front(1, s * 0.28, 0.82); k.add(1, box(p, [0.075, 0.024, 0.03], "#ffffff", 0.018, [0, 0, s * 0.3])); }); flecha(k, 0, k.up(0, 0.4, 0.35), [0.45, 0.8, -0.3], "#8a94a2", 0.42); flecha(k, 0, k.up(0, -0.35, 0.5), [-0.4, 0.85, -0.2], "#8a94a2", 0.36); },
  "nariz-de-pedra": (k) => { const p = k.front(2, 0, 0.42); k.add(2, box(o(p, 0, 0, 0.03), [0.075, 0.085, 0.09], "#8a8690", 0.025, [0.3, 0, 0]), box(o(p, 0.03, -0.07, 0.09), [0.04, 0.035, 0.04], "#a8a4ae", 0.012, [0.2, 0.4, 0])); for (const [x, z] of [[0.6, 0.45], [-0.6, 0.45], [0.35, 0.15], [-0.35, 0.15], [0, 0.1]]) { const q = k.up(1, x, z); k.add(1, box(q, [0.1, 0.075, 0.09], x > 0 ? "#8a8690" : "#74707c", 0.02, [x, x * 2, z])); } musgo(k, 1, 5, ["#e8f4fa"], 0.07, 0.1, 0.5); },
  "mae-troll": (k) => { const p = k.back(1, 0, 0.72); k.add(1, cone(o(p, 0.2, -0.28, -0.08), o(p, 0.16, 0.12, -0.12), 0.13, 0.13, "#8a5a38", 0.02), cone(o(p, -0.2, -0.28, -0.08), o(p, -0.16, 0.12, -0.12), 0.13, 0.13, "#8a5a38", 0.02), ell(o(p, 0, -0.05, -0.1), [0.24, 0.24, 0.14], "#a86a42", 0.02)); two((s) => { const h = o(p, s * 0.12, 0.25, -0.12); k.add(1, ell(h, [0.095, 0.1, 0.095], "#9ac0d0", 0.004), ell(o(h, s * 0.1, 0.02, 0), [0.05, 0.028, 0.02], "#9ac0d0", 0.006), paint(ell(o(h, 0.035, 0.015, -0.09), [0.018, 0.02, 0.03], "#1c1216")), paint(ell(o(h, -0.035, 0.015, -0.09), [0.018, 0.02, 0.03], "#1c1216"))); }); coroa(k, 2, 0.35, 0.13, 0.12, "#e87a9a", 8); },
  "pena-de-prata": (k) => { crista(k, 1, 0.55, 0.02, 7, 0.24, 0.034, ["#f4f8ff", "#a8b8d8"], 0.8); cinta(k, 0, k.pos(0, 0, 0.66, 0.78), [0.2, 0.22], 1.2, 0.02, "#a8b8d8"); const p = k.front(0, 0, 0.62); k.add(0, ell(p, [0.06, 0.07, 0.03], "#5ab0ff", 0.003)); crista(k, 0, 0.8, 0.3, 5, 0.12, 0.04, ["#e4ecfa", "#a8b8d8"], 1); },
  "casca-quente": (k) => { for (const [x, z, h] of [[0, 0.35, 0.24], [0.42, 0.5, 0.17], [-0.42, 0.5, 0.17], [0.35, 0.2, 0.14], [-0.35, 0.2, 0.14]]) { const p = k.up(0, x, z); k.add(0, cone(o(p, 0, -0.04, 0), o(p, x * 0.12, h, 0), h * 0.55, h * 0.3, "#3a2420", 0.012), ell(o(p, x * 0.12, h + 0.005, 0), [h * 0.24, h * 0.13, h * 0.24], "#ffb02a", 0.002), cone(o(p, x * 0.12, h, 0), o(p, x * 0.12, h * 1.6, 0), h * 0.16, h * 0.02, "#ff6a1a", 0.004)); } chifres(k, 1, 0.3, 0.6, [[0.05, 0.12, 0.08], [0.02, 0.12, 0.02]], 0.04, "#5a2a1a", "#ffb02a"); },
  "primeira-forja": (k) => { coroa(k, 0, 0.35, 0.15, 0.2, "#e0a03a", 8, "#ff5a2a"); two((s) => { const p = k.side(0, s, 0.6, 0.35); k.add(0, cone(p, o(p, s * 0.14, 0.05, 0), 0.05, 0.045, "#5a4a44", 0.006), cone(o(p, s * 0.14, 0.03, 0), o(p, s * 0.16, 0.36, 0), 0.052, 0.042, "#5a4a44", 0.006), cone(o(p, s * 0.16, 0.36, 0), o(p, s * 0.16, 0.52, -0.03), 0.04, 0.006, "#ff8a2a", 0.004)); }); chapas(k, 0, [0.6, 0.75], 0.16, "#c88a3a", "#8a5a28"); },
  "lingua-de-fogo": (k) => { crista(k, 0, 0.98, 0.02, 11, 0.2, 0.042, ["#ff7a1a", "#ffd23a", "#ff4a1a"], 0.75); crista(k, 1, 0.5, 0.05, 4, 0.16, 0.034, ["#ffd23a", "#ff7a1a"], 0.9); const p = k.front(1, 0, 0.3); k.add(1, cone(p, o(p, 0.01, -0.03, 0.18), 0.03, 0.022, "#ff4a5a", 0.004), cone(o(p, 0.01, -0.03, 0.18), o(p, 0.06, 0.02, 0.29), 0.02, 0.005, "#ffd23a", 0.004), cone(o(p, 0.01, -0.03, 0.18), o(p, -0.05, 0.02, 0.29), 0.02, 0.005, "#ffd23a", 0.004)); },
  "ave-que-nao-morre": (k) => { crista(k, 1, 0.6, 0.02, 8, 0.27, 0.03, ["#fff4c0", "#ffd23a", "#ff8a1a"], 0.85); coroa(k, 1, 0.45, 0.06, 0.1, "#fff0a0", 7); crista(k, 0, 0.55, 0.02, 6, 0.24, 0.036, ["#ffd23a", "#ff6a1a", "#fff4c0"], 1.5); },
  "sombra-pintada": (k) => { for (let i = 0; i < 7; i++) listra(k, 0, 0.16 + i * 0.105, 0.012, "#ffd23a"); cinta(k, 1, k.pos(1, 0, 0.3, 0.15), [0.13, 0.14], 0.9, 0.018, "#c8483a", "#ffe8b0"); chifres(k, 1, 0.55, 0.25, [[0.05, 0.16, -0.08], [0.02, 0.12, -0.08]], 0.02, "#3ab0a0", "#e8483a"); const p = k.front(1, 0, 0.72); k.add(1, ell(p, [0.03, 0.04, 0.018], "#5affc8", 0.002)); },
  "cipo-vivo": (k) => { coroa(k, 1, 0.45, 0.17, 0.16, "#e0508a", 9); two((s) => { let a = k.up(1, s * 0.5, 0.3); for (const d of [[0.14, 0.2, 0], [0.16, 0.08, 0.06], [0.1, -0.1, 0.1], [-0.02, -0.12, 0.08]] as V3[]) { const e = o(a, d[0] * s, d[1], d[2]); k.add(1, cone(a, e, 0.032, 0.026, "#5a9a34", 0.008), cone(e, o(e, 0, 0.07, 0), 0.016, 0.003, "#f0e8c0", 0.002)); a = e; } k.add(1, ell(a, [0.055, 0.06, 0.055], "#ffd23a", 0.004)); }); },
  "costas-de-prata": (k) => { two((s) => { for (const [x, z] of [[0.45, 0.6], [0.62, 0.45], [0.75, 0.6], [0.55, 0.3]]) { const p = k.up(1, s * x, z); k.add(1, cone(o(p, 0, 0.02, 0), o(p, s * 0.07, -0.08, 0.06), 0.075, 0.012, x > 0.6 ? "#ffffff" : "#c0c8d8", 0.01)); } const q = k.front(2, s * 0.4, 0.78); k.add(2, box(q, [0.05, 0.02, 0.025], "#ffffff", 0.014, [0, 0, s * 0.3])); }); for (let i = 0; i < 13; i++) { const x = ((i % 5) - 2) / 2.6, p = k.back(1, x, 0.92 - Math.floor(i / 5) * 0.2); k.add(1, cone(o(p, 0, 0.03, 0.02), o(p, x * 0.06, -0.14, -0.06), 0.065, 0.012, i % 2 ? "#ffffff" : "#c0c8d8", 0.008)); } cinta(k, 1, k.pos(1, 0, 0.86, 0.6), [0.24, 0.22], 0.25, 0.016, "#6a4a30"); for (const x of [-0.34, -0.12, 0.12, 0.34]) { const p = k.front(1, x, 0.76); k.add(1, cone(o(p, 0, 0.02, 0), o(p, 0, -0.11, 0.02), 0.026, 0.004, "#efe4c8", 0.003)); } },
  "quilha-partida": (k) => { for (const [i, z] of [0.3, 0.55, 0.8].entries()) { const p = k.back(1, 0, z); k.add(1, box(o(p, 0, 0, -0.03), [0.2 - i * 0.03, 0.04, 0.02], i % 2 ? "#7a5a3a" : "#5a4028", 0.008, [0, 0, 0.12 * (i - 1)])); } const q = k.back(1, 0, 0.9); k.add(1, cone(o(q, 0, -0.3, -0.06), o(q, 0.05, 0.5, -0.12), 0.026, 0.018, "#5a4028", 0.004), box(o(q, 0.04, 0.32, -0.11), [0.17, 0.12, 0.013], "#8ab8b8", 0.01, [0, 0, 0.12])); musgo(k, 1, 4, ["#3a7a6a", "#5aa08a"], 0.05); },
  "viuva-de-marmore": (k) => { coroa(k, 2, 0.4, 0.1, 0.12, "#2a2432", 9, "#c83a5a"); const p = k.front(1, 0, 0.62); for (let i = 0; i < 5; i++) { const q = o(p, sin(i * 2.4) * 0.07, cos(i * 2.4) * 0.06 + 0.02, 0.03); k.add(1, ell(q, [0.042, 0.042, 0.035], i % 2 ? "#c83a5a" : "#8a1e3a", 0.003)); } two((s) => { const e = k.front(2, s * 0.35, 0.52); k.add(2, cone(e, o(e, 0, -0.13, -0.005), 0.012, 0.007, "#2a2432", 0.001)); }); },
  "cadela-do-imperador": (k) => { chapas(k, 0, [0.8, 0.63, 0.46, 0.29], 0.17, "#e0b84a", "#7a4ab0"); cinta(k, 1, k.pos(1, 0, 0.25, 0.14), [0.17, 0.18], 0.9, 0.026, "#7a4ab0", "#ffe08a"); coroa(k, 1, 0.4, 0.075, 0.1, "#ffe08a", 5, "#d85ae0"); },
  "a-lasca": (k) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2, p = k.pos(0, 0, 0.62, 0.5), q: V3 = [p[0] + sin(a) * 0.12, p[1], p[2] + cos(a) * 0.12]; k.add(0, cone(q, o(q, sin(a) * 0.3, 0.16, cos(a) * 0.3), 0.045, 0.004, i % 2 ? "#ffffff" : "#5ae0ff", 0.003)); } coroa(k, 0, 0.5, 0.09, 0.22, "#c8f8ff", 5); },
};
export function enfeitar(id: string, parts: Part): boolean {
  const f = ENFEITES[id];
  if (f) f(new Kit(parts));
  return !!f;
}

// Pinta os três andares do mapa-múndi (src/sim/data/mundo.ts): o mundo, cada terra e a volta de cada região pronta.
// Estrada, rio e água das regiões prontas são lidos dos dados do próprio jogo: o mapa mostra o que existe, no lugar em que existe.
import { PEDRAS } from "@/sim/data/pedras";
import { PORTOS, REGIOES_M, ROTAS, TERRAS_M, TRILHAS, VISTA_MUNDO, contornoM, meioDe, quadro, regiaoDe, type BiomaM, type RegiaoM } from "@/sim/data/mundo";
import { fora } from "@/sim/data/contornos";
import type { Mapa } from "@/sim/data/passagens";
import { onRoad, waterAt } from "@/sim/data/vale";
import { EZ, leitoZ, LEITO_W, noCaminho as nE } from "@/sim/data/estrada";
import { MZ, noCaminho as nM } from "@/sim/data/morro";
import { BZ, noCaminho as nB } from "@/sim/data/baixada";
import { DZ, noCaminho as nD } from "@/sim/data/breu";
import { KZ, noCaminho as nK } from "@/sim/data/garganta";
import { NZ, noCaminho as nN } from "@/sim/data/passo";
import { SZ, noCaminho as nS } from "@/sim/data/salinas";
import { HZ, noCaminho as nH } from "@/sim/data/floresta";
import { GZ, noCaminho as nG } from "@/sim/data/ferrovale";
import { AZ, noCaminho as nA } from "@/sim/data/altamonte";
import { FZ, agua, noCaminho as nF } from "@/sim/data/brejo";

const CZ: Record<Mapa, number> = { vale: 0, estrada: EZ, morro: MZ, baixada: BZ, breu: DZ, brejo: FZ, altamonte: AZ, ferrovale: GZ, floresta: HZ, salinas: SZ, passo: NZ, garganta: KZ };
const via: Record<Mapa, (x: number, z: number, p?: number) => boolean> = { vale: onRoad, estrada: nE, morro: nM, baixada: nB, breu: nD, brejo: nF, altamonte: nA, ferrovale: nG, floresta: nH, salinas: nS, passo: nN, garganta: nK };
const molhado = (m: Mapa, x: number, z: number) => (m === "vale" ? waterAt(x, z).inside > 0 : m === "brejo" ? agua(x, z) > 0.2 : false);
const MEIO = REGIOES_M.map(meioDe);
let sd = 11;
const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const G = Array.from({ length: 65536 }, () => R()), h = (i: number, j: number) => G[((i * 73856093) ^ (j * 19349663)) & 65535], sm = (t: number) => t * t * (3 - 2 * t);
const N = (a: number, b: number) => { const i = Math.floor(a), j = Math.floor(b), u = sm(a - i), v = sm(b - j); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
const F = (a: number, b: number) => N(a, b) * 0.55 + N(a * 2.1 + 9, b * 2.1) * 0.27 + N(a * 4.3, b * 4.3 + 5) * 0.18;
const COR: Record<BiomaM, number[]> = { campo: [150, 178, 78], estrada: [198, 170, 92], morro: [150, 146, 104], corvo: [134, 130, 98], breu: [50, 84, 66], funda: [40, 76, 58], brejo: [108, 132, 82], altamonte: [132, 168, 100], ferro: [146, 118, 96], sal: [230, 216, 184], seco: [212, 172, 120], neve: [218, 228, 236], mar: [184, 176, 144], navio: [134, 148, 142], brasa: [112, 72, 62], cinza: [126, 114, 108], selva: [74, 138, 68], osso: [142, 138, 156], aurem: [128, 98, 132], ferida: [96, 64, 118], guerra: [140, 130, 118] };
const GAP: Record<BiomaM, number> = { campo: 25, estrada: 27, morro: 27, corvo: 27, breu: 14, funda: 14, brejo: 24, altamonte: 28, ferro: 27, sal: 36, seco: 30, neve: 27, mar: 34, navio: 38, cinza: 29, brasa: 27, selva: 17, osso: 24, aurem: 22, ferida: 20, guerra: 42 };
// a serra e a mata que ficam entre uma região e outra
const DIVISA: Record<BiomaM, "mata" | "pinho" | "serra" | "neve" | "rubra" | "fuligem"> = { campo: "mata", estrada: "mata", morro: "serra", corvo: "serra", breu: "pinho", funda: "pinho", brejo: "mata", altamonte: "mata", ferro: "serra", sal: "serra", seco: "rubra", neve: "neve", mar: "serra", navio: "serra", brasa: "fuligem", cinza: "fuligem", selva: "mata", osso: "fuligem", aurem: "fuligem", ferida: "fuligem", guerra: "serra" };

// distância até o contorno de cada região, numa grade de 3 m
const PG = 3, FOLGA = 150;
const campos = REGIOES_M.map((r) => {
  const l = contornoM(r), x0 = Math.min(...l.map((q) => q[0])) - FOLGA, z0 = Math.min(...l.map((q) => q[1])) - FOLGA, W = Math.ceil((Math.max(...l.map((q) => q[0])) + FOLGA - x0) / PG) + 2, H = Math.ceil((Math.max(...l.map((q) => q[1])) + FOLGA - z0) / PG) + 2, g = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = x0 + i * PG, z = z0 + j * PG; let d = 1e9, dentro = false;
    for (let k = 0, q = l.length - 1; k < l.length; q = k++) {
      const [ax, az] = l[q], [bx, bz] = l[k], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      d = Math.min(d, (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2);
      if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) dentro = !dentro;
    }
    g[j * W + i] = Math.sqrt(d) * (dentro ? -1 : 1);
  }
  return { r, x0, z0, W, H, g };
});
const dist = (c: (typeof campos)[number], x: number, z: number) => {
  const fx = (x - c.x0) / PG, fz = (z - c.z0) / PG; if (fx < 0 || fz < 0 || fx >= c.W - 1 || fz >= c.H - 1) return 999;
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, o = j * c.W + i;
  return (c.g[o] * (1 - u) + c.g[o + 1] * u) * (1 - v) + (c.g[o + c.W] * (1 - u) + c.g[o + c.W + 1] * u) * v;
};
interface Ponto { q: number; d: number; q2: number; d2: number; mar: number } // região mais perto, a segunda, e metros mar adentro (negativo = terra)
const le = (x: number, z: number): Ponto => {
  let q = -1, d = 999, q2 = -1, d2 = 999;
  campos.forEach((c, i) => { const e = dist(c, x, z); if (e < d) (q2 = q), (d2 = d), (q = i), (d = e); else if (e < d2) (q2 = i), (d2 = e); });
  if (q < 0) return { q, d, q2, d2, mar: 120 };
  const junto = q2 >= 0 && REGIOES_M[q].terra === REGIOES_M[q2].terra, costa = 4 + 34 * F(x / 70 + 3, z / 70) + 7 * N(x / 11, z / 11);
  return { q, d, q2, d2, mar: Math.min(d - costa, junto ? (d + d2 - 88 - 50 * F(x / 80, z / 80 + 7)) * 0.5 : 999) };
};

// o cais: da região pro lado pedido até achar o mar
const cais = (id: string): [number, number] => {
  const [q, dx, dz] = PORTOS[id], r = REGIOES_M.find((e) => e.id === q)!, L = Math.hypot(dx, dz), [mx, mz] = meioDe(r); let t = 40;
  while (t < 260 && le(mx + (dx / L) * t, mz + (dz / L) * t).mar < -4) t += 2;
  return [mx + (dx / L) * t, mz + (dz / L) * t];
};
type C = CanvasRenderingContext2D;
export function pinta(vista: [number, number, number], S: number, k: number, so?: Mapa): HTMLCanvasElement {
  sd = 77;
  const [X0, Z0, L] = vista, e = S / L, cv = document.createElement("canvas"); cv.width = cv.height = S;
  const x = cv.getContext("2d")! as C, id = x.createImageData(S, S), D = id.data, grade: Ponto[] = [], GP = 4, GS = Math.ceil(S / GP) + 1;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const a = X0 + (i + 0.5) / e, b = Z0 + (j + 0.5) / e, p = le(a, b); let c: number[];
    if (i % GP === 0 && j % GP === 0) grade[(j / GP) * GS + i / GP] = p;
    if (p.mar < 0) {
      const r = REGIOES_M[p.q], bi = r.bioma, f = 34, sh = (F(a / f, b / f) - F((a - 2.4) / f, (b - 2.4) / f)) * (bi === "neve" || bi === "brasa" ? 420 : bi === "sal" ? 110 : 220);
      c = COR[bi].map((v) => v * (0.92 + 0.16 * F(a / 10, b / 10)) + sh);
      if (p.d > 0) {
        // divisa: a cor das duas se mistura, mais escura
        const v = p.q2 >= 0 && p.d2 < 200 ? COR[REGIOES_M[p.q2].bioma] : COR[bi], m = Math.max(0, Math.min(0.5, 0.5 - (p.d2 - p.d) / 50)), sombra = 0.72 - 0.1 * Math.min(1, p.d / 14);
        c = c.map((w, n) => (w * (1 - m) + (v[n] + sh) * m) * sombra);
      } else if (r.mapa) {
        const g = r.e ?? 1, lx = (a - r.x) * g, lz = (b - r.z) * g, z = lz + CZ[r.mapa];
        if (molhado(r.mapa, lx, z)) c = [74, 128, 150].map((v) => v + (F(a / 9, b / 4) - 0.5) * 22);
        else if (via[r.mapa](lx, z, (e < 0.8 ? 1.6 : 0.5) + (g - 1) * 1.7)) c = [226, 200, 148].map((v) => v * (0.94 + 0.1 * F(a / 5, b / 5)));
        else if (r.mapa === "estrada" && Math.abs(lz - leitoZ(lx)) < LEITO_W) c = [224, 200, 152].map((v) => v * (0.94 + 0.08 * F(a / 5, b / 5)));
      }
      if (p.mar > -9) { const t = 1 + p.mar / 9; c = c.map((v, n) => v * (1 - t * 0.7) + [226, 206, 156][n] * t * 0.7); }
      const l = Math.abs(p.d) * e; if (l < 1.7 * Math.max(1, k * 0.8)) c = c.map((v) => v * 0.42); // o contorno da região
    } else {
      const dp = Math.min(1, p.mar / 92), w = (F(a / 22, b / 8) - 0.5) * 8; c = [98 - 60 * dp, 150 - 74 * dp, 156 - 62 * dp].map((v) => v + w);
      if (p.mar < 5) c = c.map((v) => v + 34); else if (p.mar > 20 && p.mar < 24) c = c.map((v) => v + 13); else if (p.mar > 42 && p.mar < 45) c = c.map((v) => v + 7);
    }
    const o = (j * S + i) * 4; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255;
  }
  x.putImageData(id, 0, 0);
  const at = (i: number, j: number) => grade[Math.max(0, Math.min(GS - 2, Math.round(j / GP))) * GS + Math.max(0, Math.min(GS - 2, Math.round(i / GP)))];
  const px = (q: [number, number]): [number, number] => [(q[0] - X0) * e, (q[1] - Z0) * e];

  // ---- enfeites
  const tri = (w: number, hh: number, a: string, b: string) => { x.fillStyle = a; x.beginPath(); x.moveTo(-w, 0); x.lineTo(0, -hh); x.lineTo(w * 0.15, 0); x.fill(); x.fillStyle = b; x.beginPath(); x.moveTo(w, 0); x.lineTo(0, -hh); x.lineTo(w * 0.15, 0); x.fill(); };
  const tree = (r: number, c: string, q = 1) => { x.fillStyle = "#4e3420"; x.fillRect(-1.5, -6, 3, 7); x.fillStyle = c; x.beginPath(); x.arc(0, -12 * q, (7 + r * 3) * q, 0, 7); x.fill(); x.fillStyle = "#00000028"; x.beginPath(); x.arc(2, -10 * q, (6 + r * 3) * q, 0.1, 2.2); x.fill(); x.fillStyle = "#ffffff28"; x.beginPath(); x.arc(-3, -14 * q, 3.5, 0, 7); x.fill(); };
  const hut = (q: number, t = "#b8452f") => { x.fillStyle = "#e6d6b4"; x.fillRect(-5 * q, -7 * q, 10 * q, 7 * q); x.fillStyle = t; x.beginPath(); x.moveTo(-7 * q, -7 * q); x.lineTo(0, -14 * q); x.lineTo(7 * q, -7 * q); x.fill(); };
  const nevado = (r: number) => { const w = 16 + r * 9, hh = 28 + r * 18; tri(w, hh, "#f2f7fc", "#a3b4c8"); };
  const DEC: Record<BiomaM, (r: number) => void> = {
    campo: (r) => { if (r < 0.45) { x.fillStyle = "#e8c85e"; for (let q = 0; q < 4; q++) x.fillRect(-11 + q * 6, -7 - (q % 2) * 2, 3, 8); } else tree(r, "#6c9640"); },
    estrada: (r) => (r < 0.2 ? ((x.fillStyle = "#8d8574"), x.fillRect(-3, -11, 6, 11)) : tree(r, r < 0.6 ? "#c07a34" : "#a8923e", 0.9)),
    morro: (r) => (r < 0.3 ? tri(7, 18, "#5c7a56", "#3c5640") : tri(13 + r * 6, 12 + r * 9, "#c0b58c", "#857a58")),
    corvo: () => { x.strokeStyle = "#40382e"; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -15); x.moveTo(0, -8); x.lineTo(6, -14); x.moveTo(0, -10); x.lineTo(-5, -16); x.stroke(); },
    breu: (r) => tri(7.5, 19 + r * 9, "#3f7258", "#234438"), funda: (r) => tri(9, 25 + r * 10, "#2f604c", "#193a2e"),
    brejo: (r) => { x.strokeStyle = "#4c5c30"; x.lineWidth = 2.4; for (let q = -1; q < 2; q++) { x.beginPath(); x.moveTo(q * 4, 0); x.lineTo(q * 7, -11 - r * 5); x.stroke(); } },
    altamonte: (r) => { if (r < 0.3) { x.fillStyle = "#d9dfe8"; x.fillRect(-4, -15, 8, 15); x.fillStyle = "#3f6fb8"; x.beginPath(); x.moveTo(-6, -15); x.lineTo(0, -24); x.lineTo(6, -15); x.fill(); } else tree(r, "#5f9a5a"); },
    ferro: (r) => { if (r < 0.28) { x.fillStyle = "#2a201a"; x.beginPath(); x.arc(0, 0, 8, Math.PI, 0); x.fill(); } else tri(12 + r * 6, 13 + r * 10, "#b4937a", "#6c5344"); },
    sal: (r) => { x.fillStyle = "#fffaf0"; x.beginPath(); x.ellipse(0, -2, 12, 5 + r * 4, 0, Math.PI, 0); x.fill(); x.fillStyle = "#c8b89055"; x.beginPath(); x.ellipse(4, -2, 8, 4 + r * 3, 0, -1.2, 0); x.fill(); },
    seco: (r) => { if (r < 0.35) { x.fillStyle = "#7d8a4a"; x.fillRect(-2, -15, 4, 15); x.fillRect(-8, -11, 3, 6); x.fillRect(-8, -7, 8, 3); } else tri(10 + r * 5, 16 + r * 10, "#dcae7e", "#9c6c46"); },
    neve: (r) => (r < 0.3 ? tri(8, 21, "#86a4a2", "#526f74") : nevado(r * 0.7)),
    mar: (r) => { if (r < 0.5) { x.fillStyle = "#8a8578"; x.beginPath(); x.ellipse(0, -3, 9, 6, 0, 0, 7); x.fill(); } else hut(1.1); },
    navio: () => { x.fillStyle = "#59463a"; x.beginPath(); x.moveTo(-13, -4); x.quadraticCurveTo(0, 7, 13, -6); x.lineTo(8, 2); x.lineTo(-8, 2); x.fill(); x.strokeStyle = "#59463a"; x.lineWidth = 2.5; x.beginPath(); x.moveTo(0, 0); x.lineTo(5, -20); x.stroke(); },
    cinza: (r) => (r < 0.45 ? ((x.fillStyle = "#3c3230"), x.fillRect(-1.5, -14, 3, 14), x.fillRect(-5, -10, 5, 2)) : tri(12, 14 + r * 8, "#978983", "#5a4e4c")),
    brasa: (r) => { const t = 24 + r * 18; tri(16 + r * 8, t, "#85564a", "#4a2e2c"); if (r > 0.45) { x.fillStyle = "#ff9a3a"; x.beginPath(); x.ellipse(0, -t, 5, 3, 0, 0, 7); x.fill(); } },
    selva: (r) => { if (r < 0.2) { x.fillStyle = "#b9ad86"; x.fillRect(-9, -8, 18, 8); x.fillRect(-5, -15, 10, 8); } else tree(r, r < 0.6 ? "#3f8a44" : "#57a24c", 1.1); },
    osso: () => { x.fillStyle = "#dcd8e4"; x.beginPath(); x.roundRect(-5, -13, 10, 13, [5, 5, 0, 0]); x.fill(); x.fillStyle = "#85809a"; x.fillRect(2, -10, 3, 10); },
    aurem: (r) => { x.fillStyle = "#d3c4d5"; x.fillRect(-7, -12 - r * 18, 6, 12 + r * 18); x.fillStyle = "#8a6f90"; x.fillRect(1, -8 - r * 9, 6, 8 + r * 9); },
    ferida: (r) => tri(5 + r * 3, 18 + r * 16, "#d8a0ff", "#7a3ab8"),
    guerra: (r) => { x.fillStyle = "#e6ddd0"; x.fillRect(-1.5, -19, 3, 19); x.fillStyle = r < 0.5 ? "#3f6fb8" : "#b8382f"; x.beginPath(); x.moveTo(1, -19); x.lineTo(14, -14); x.lineTo(1, -9); x.fill(); },
  };
  const SERRA: Record<string, (r: number, bi: BiomaM) => void> = {
    mata: (r, bi) => (r < 0.22 ? tri(15 + r * 20, 17 + r * 20, "#a39c84", "#6b654f") : tree(r * 0.7, bi === "estrada" ? (r < 0.6 ? "#b06a2c" : "#8f7c34") : bi === "selva" ? "#2f7038" : bi === "brejo" ? "#55703c" : r < 0.55 ? "#48733a" : "#5a8440", 0.95)),
    pinho: (r) => (r < 0.12 ? tri(17, 22, "#7f8a86", "#4c5856") : tri(8, 22 + r * 9, "#2f5e4a", "#183228")),
    serra: (r) => tri(14 + r * 8, 19 + r * 17, "#b8ae94", "#766d58"), neve: (r) => nevado(r), rubra: (r) => tri(14 + r * 7, 20 + r * 15, "#d09a68", "#8c5c3a"), fuligem: (r) => tri(13 + r * 8, 20 + r * 18, "#8d8088", "#4c424c"),
  };
  const pts: [number, number, number, boolean, number][] = [], A = (S / k) ** 2;
  for (let t = 0; t < A / 95; t++) {
    const i = R() * S, j = R() * S, r = R(), p = at(i, j); if (!p || p.mar > -3 || p.q < 0) continue;
    const reg = REGIOES_M[p.q], div = p.d > 1.5;
    if (!div && (so || p.d > -8 * Math.min(1, k) - 2)) continue; // o desenho não atravessa o contorno
    if (!div && reg.mapa) { const g = reg.e ?? 1, a = (X0 + i / e - reg.x) * g, z = (Z0 + j / e - reg.z) * g + CZ[reg.mapa]; if ([[0, 0], [0, -6 / e], [7 / e, 0], [-7 / e, 0], [0, -13 / e]].some(([u, w]) => via[reg.mapa!](a + u * k * g, z + w * k * g, 1.5 * g) || molhado(reg.mapa!, a + u * k * g, z + w * k * g))) continue; }
    if (so) { const q = regiaoDe(so), f = (jj: number) => fora(so, (X0 + i / e - q.x) * (q.e ?? 1), (Z0 + jj / e - q.z) * (q.e ?? 1)) / (q.e ?? 1); if ((f(j) < 5 + (13 * k) / e && f(j - 34 * k) < 2) || f(j - 20 * k) < 1.5) continue; }
    if (p.mar > -6 / Math.max(1, e)) continue;
    // o nome da região fica limpo
    if (!so && !div) { const [cx, cy] = px(MEIO[p.q]); if (Math.abs(i - cx) < 78 * k && j - cy > -26 * k && j - cy < 44 * k) continue; }
    pts.push([i, j, r, div, p.q]);
  }
  const cel = new Map<string, [number, number][]>(), keep = pts.filter(([i, j, , div, q]) => {
    const g = (div ? 13 : GAP[REGIOES_M[q].bioma]) * k, ci = Math.floor(i / 48 / k), cj = Math.floor(j / 48 / k);
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (cel.get(`${ci + a},${cj + b}`)?.some((u) => Math.hypot(u[0] - i, (u[1] - j) * 1.5) < g)) return false;
    const c = `${ci},${cj}`; (cel.get(c) ?? cel.set(c, []).get(c)!).push([i, j]); return true;
  }).sort((a, b) => a[1] - b[1]);
  const poe = (l: typeof keep) => { for (const [i, j, r, div, q] of l) { const bi = REGIOES_M[q].bioma; x.save(); x.translate(i, j); x.scale(k, k); x.fillStyle = "#0000002c"; x.beginPath(); x.ellipse(4, 1, 10, 3.6, 0, 0, 7); x.fill(); if (div) x.scale(0.82, 0.82), SERRA[DIVISA[bi]](r, bi); else DEC[bi](r); x.restore(); } };
  poe(keep);

  // ---- caminhos que faltam, rotas, portos e capitais
  const linha = (a: [number, number], b: [number, number], c: number, w: number, cor: string, dash: number[]) => {
    const [ax, ay] = px(a), [bx, by] = px(b), dx = bx - ax, dy = by - ay; x.setLineDash(dash.map((v) => v * k)); x.lineCap = "round";
    for (const [q, y] of [[w + 3, "#0005"], [w, cor]] as const) { x.lineWidth = q * k; x.strokeStyle = y; x.beginPath(); x.moveTo(ax, ay); x.quadraticCurveTo((ax + bx) / 2 - dy * c, (ay + by) / 2 + dx * c, bx, by); x.stroke(); }
    x.setLineDash([]); return [(ax + bx) / 2 - (dy * c) / 2, (ay + by) / 2 + (dx * c) / 2];
  };
  if (!so) {
    for (const [a, b] of TRILHAS) { const A2 = MEIO[REGIOES_M.findIndex((r) => r.id === a)], B = MEIO[REGIOES_M.findIndex((r) => r.id === b)], m = (u: number): [number, number] => [A2[0] + (B[0] - A2[0]) * u, A2[1] + (B[1] - A2[1]) * u]; linha(m(0.34), m(0.66), 0.1, 3.6, "#f6e2b0", [9, 9]); }
    for (const [a, b, c] of ROTAS) {
      const [i, j] = linha(cais(a), cais(b), c, 3.2, "#d8f2ff", [2, 10]);
      x.save(); x.translate(i, j); x.scale(k, k);
      for (const [f, l] of [["#6a3f22", [[-15, 0], [15, 0], [9, 8], [-9, 8]]], ["#fff6dc", [[0, -24], [13, -4], [0, -4]]], ["#d8462f", [[-2, -19], [-11, -4], [-2, -4]]]] as [string, number[][]][]) { x.fillStyle = f; x.beginPath(); l.forEach((q) => x.lineTo(q[0], q[1])); x.fill(); }
      x.restore();
    }
    for (const q of Object.keys(PORTOS)) {
      const [i, j] = px(cais(q)); x.save(); x.translate(i, j); x.scale(k * 0.9, k * 0.9); x.fillStyle = "#4a1712"; x.strokeStyle = "#ffe7a8"; x.lineWidth = 2.5; x.beginPath(); x.arc(0, 0, 11, 0, 7); x.fill(); x.stroke();
      x.lineWidth = 2; x.beginPath(); x.moveTo(0, -6); x.lineTo(0, 6); x.moveTo(-4, -2); x.lineTo(4, -2); x.moveTo(-6, 2); x.quadraticCurveTo(0, 10, 6, 2); x.stroke(); x.restore();
    }
    // Tresvias e as cidades prontas
    for (const [m, cx, cz, q] of [["vale", 0, 455, 1.7], ["vale", 30, 44, 0.9], ["estrada", 2, 357, 1.05], ["morro", 2, 357, 1.05], ["breu", -348, 126, 1.05], ["brejo", 174, -242, 1.05], ["altamonte", 206, 320, 1.05], ["ferrovale", 206, 306, 1.05], ["floresta", -40, 300, 1.05], ["salinas", 294, 200, 1.05], ["passo", 60, 296, 1.05], ["garganta", 30, -286, 1.05]] as [Mapa, number, number, number][]) { const r = regiaoDe(m), [i, j] = px([r.x + cx / (r.e ?? 1), r.z + cz / (r.e ?? 1)]); for (const [u, w, s] of [[-13, 0, 0.75], [13, 0, 0.75], [0, 3, 1]]) { x.save(); x.translate(i + u * q * k, j + w * k); x.scale(k, k); hut(q * s, m === "breu" ? "#8a6a3c" : undefined); x.restore(); } }
  }
  return cv;
}
// a região pronta: a foto de cima do próprio jogo, recortada no contorno, com a vizinhança pintada em volta
export async function regiao(m: Mapa, foto: string, meia: number, S: number): Promise<HTMLCanvasElement> {
  const r = regiaoDe(m), [x0, z0, L] = quadro(m), g = r.e ?? 1, cv = pinta([x0 / g + r.x, z0 / g + r.z, L / g], S, 2.1, m), x = cv.getContext("2d")!, e = S / L;
  const im = new Image(); im.src = foto; await im.decode();
  const p = new Path2D(); contornoM(r).forEach(([a, b], i) => p[i ? "lineTo" : "moveTo"](((a - r.x) * g - x0) * e, ((b - r.z) * g - z0) * e)); p.closePath();
  x.save(); x.clip(p); x.filter = "brightness(1.14) saturate(.88) contrast(.96)"; x.imageSmoothingQuality = "high"; x.drawImage(im, (-meia - x0) * e, (-meia - z0) * e, meia * 2 * e, meia * 2 * e); x.filter = "none";
  x.shadowColor = "#1a0f06"; x.shadowBlur = 16; x.lineWidth = 6; x.strokeStyle = "#2a1a0c"; x.stroke(p); x.restore();
  x.lineJoin = "round"; x.lineWidth = 3; x.strokeStyle = "#2a1a0c"; x.stroke(p);
  return cv;
}
// a cidade de perto, pra quando se aproxima o mapa: mesma tinta da região, recortada no contorno e sumindo na beirada, pra emendar na folha
export async function cidade(m: Mapa, foto: string, cx: number, cz: number, meia: number, S: number): Promise<HTMLCanvasElement> {
  const r = regiaoDe(m), g = r.e ?? 1, e = S / (meia * 2), cv = document.createElement("canvas"), x = cv.getContext("2d")!, im = new Image(); cv.width = cv.height = S; im.src = foto; await im.decode();
  const p = new Path2D(); contornoM(r).forEach(([a, b], i) => p[i ? "lineTo" : "moveTo"](((a - r.x) * g - cx + meia) * e, ((b - r.z) * g - cz + meia) * e)); p.closePath();
  x.save(); x.clip(p); x.filter = "brightness(1.14) saturate(.88) contrast(.96)"; x.drawImage(im, 0, 0, S, S); x.filter = "none"; x.shadowColor = "#1a0f06"; x.shadowBlur = 60; x.lineWidth = 16; x.strokeStyle = "#2a1a0c"; x.stroke(p); x.restore();
  x.globalCompositeOperation = "destination-in"; for (const [a, b, c, d] of [[0, 0, S, 0], [0, 0, 0, S]]) { const q = x.createLinearGradient(a, b, c, d); q.addColorStop(0, "#0000"); q.addColorStop(0.1, "#000"); q.addColorStop(0.9, "#000"); q.addColorStop(1, "#0000"); x.fillStyle = q; x.fillRect(0, 0, S, S); }
  return cv;
}
Object.assign(window, { mundo: { TERRAS_M, VISTA_MUNDO, pinta, regiao, cidade, PEDRAS } });
if (new URLSearchParams(location.search).has("ver")) document.body.append(pinta(VISTA_MUNDO, 1400, 0.62), ...Object.values(TERRAS_M).map((t) => pinta(t.vista, 1200, 1)));

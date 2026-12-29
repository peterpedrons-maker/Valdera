// ARTE DE ARMADURA pros ícones. Não é foto da peça que veste o boneco (essa é redonda de propósito, pra ler de longe, e de perto parece massinha):
// é ilustração. Cada peça é desenhada em camadas (chapa, couro, pele ou pano), com a paleta do item e os enfeites do conjunto. Só o item, nunca um corpo.
import { Rng } from "../src/sim/rng";
type Ctx = CanvasRenderingContext2D;
export type Mat = "placas" | "couro" | "pele" | "tecido";
export interface Paleta { a: string; b: string; c: string }
interface Jeito { v: number; t: number; o: string }
// v: forma da peça · t: quão trabalhada · o: enfeites
const JEITO: Record<string, Jeito> = {
  enferrujado: { v: 0, t: 0, o: "ferrugem" }, bronze: { v: 0, t: 1, o: "" }, ferro: { v: 1, t: 1, o: "" }, aco: { v: 1, t: 2, o: "pluma" }, temperado: { v: 2, t: 3, o: "gema" },
  "10": { v: 0, t: 0, o: "" }, "20": { v: 1, t: 1, o: "dente" }, "30": { v: 2, t: 2, o: "gema" }, "40": { v: 1, t: 3, o: "gema espinho" },
  lenhador: { v: 0, t: 1, o: "folha" }, batedor: { v: 1, t: 1, o: "pena" }, milicia: { v: 1, t: 1, o: "pluma" }, caminhante: { v: 0, t: 1, o: "folha" }, carcereiro: { v: 1, t: 2, o: "corrente" },
  forasteiro: { v: 2, t: 1, o: "pena" }, vigia: { v: 2, t: 2, o: "asa" }, cacada: { v: 0, t: 2, o: "chifre dente" }, desertor: { v: 2, t: 2, o: "espinho" }, aprendiz: { v: 0, t: 1, o: "" },
  oficial: { v: 1, t: 2, o: "pluma gema" }, mestre: { v: 2, t: 3, o: "gema asa" }, obraprima: { v: 1, t: 3, o: "gema chifre coroa" },
};
const jeito = (id: string): Jeito => { const n = id.replace(/^[a-z]+-/, ""), f = /^(couro|pele|tecido)(\d+)$/.exec(n); return JEITO[f ? f[2] : n.replace(/-(placas|couro|pele|tecido)$/, "")] ?? { v: 0, t: 1, o: "" }; };
export const materialDe = (id: string): Mat => (/-?(couro)(\d+)?$/.test(id) ? "couro" : /-?(pele)(\d+)?$/.test(id) ? "pele" : /-?(tecido)(\d+)?$/.test(id) ? "tecido" : "placas");

// ---------------------------------------------------------------- cor
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (v: number[]) => "#" + v.map((q) => Math.max(0, Math.min(255, Math.round(q))).toString(16).padStart(2, "0")).join("");
const mix = (a: string, b: string, k: number) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => v + (q[i] - v) * k)); };
const luz = (c: string, k: number) => mix(c, "#fff3d6", k), som = (c: string, k: number) => mix(c, "#0f0b1c", k);
const TRACO = "#0e0a0c", OSSO = "#e6d8b4";

// ---------------------------------------------------------------- pincel
type P = Path2D | string;
const path = (p: P) => (typeof p === "string" ? new Path2D(p) : p);
let R = new Rng(1);
const contorno = (x: Ctx, p: P, w = 9) => { x.save(), (x.lineJoin = "round"), (x.strokeStyle = TRACO), (x.lineWidth = w), x.stroke(path(p)), x.restore(); };
const dentro = (x: Ctx, p: P, f: () => void) => { x.save(), x.clip(path(p)), f(), x.restore(); };
// luz na beira de cima à esquerda, sombra na de baixo à direita: é o que dá grossura
function volume(x: Ctx, p: P, k = 1, claro = "#fff6e0") {
  const q = path(p);
  dentro(x, q, () => {
    x.lineJoin = "round";
    (x.shadowColor = "#05030ccc"), (x.shadowBlur = 22), (x.shadowOffsetX = -9), (x.shadowOffsetY = -11), (x.strokeStyle = "#05030c"), (x.lineWidth = 8), (x.globalAlpha = 0.75 * k), x.stroke(q);
    (x.shadowColor = claro), (x.shadowBlur = 5), (x.shadowOffsetX = 5), (x.shadowOffsetY = 6), (x.strokeStyle = "#0000"), (x.globalAlpha = 0.9 * k);
    // fio de luz: o traço vai fora da vista, só a sombra clara dele entra
    x.shadowOffsetX = 2005, (x.strokeStyle = claro), (x.lineWidth = 5), x.translate(-2000, 0), x.stroke(q);
  });
}
function chapa(x: Ctx, p: P, c: string, o: { x0?: number; y0?: number; x1?: number; y1?: number; brilho?: number; linha?: number } = {}) {
  const q = path(p), { x0 = 60, y0 = 40, x1 = 320, y1 = 350, brilho = 1, linha = 9 } = o, g = x.createLinearGradient(x0, y0, x1, y1);
  // metal: não escurece por igual; tem faixa clara, queda seca, e a luz que volta do chão
  for (const [u, k] of [[0, luz(c, 0.5)], [0.16, luz(c, 0.78)], [0.27, luz(c, 0.22)], [0.45, som(c, 0.12)], [0.6, som(c, 0.5)], [0.72, som(c, 0.66)], [0.86, som(c, 0.32)], [1, som(c, 0.55)]] as [number, string][]) g.addColorStop(u, k);
  contorno(x, q, linha), (x.fillStyle = g), x.fill(q);
  dentro(x, q, () => {
    // martelado e risco de uso
    for (let i = 0; i < 46; i++) (x.globalAlpha = 0.07), (x.fillStyle = i % 2 ? "#ffffff" : "#000000"), x.beginPath(), x.ellipse(R.range(20, 364), R.range(20, 364), R.range(5, 20), R.range(4, 12), R.range(0, 3), 0, 7), x.fill();
    for (let i = 0; i < 9; i++) { const a = R.range(20, 340), b = R.range(20, 340), l = R.range(10, 34); (x.globalAlpha = 0.3), (x.strokeStyle = i % 3 ? "#ffffff" : "#000000"), (x.lineWidth = 1.3), x.beginPath(), x.moveTo(a, b), x.lineTo(a + l, b - l * R.range(0.1, 0.9)), x.stroke(); }
  });
  volume(x, q, brilho);
}
function couro(x: Ctx, p: P, c: string, linha = 9) {
  const q = path(p), g = x.createLinearGradient(80, 40, 300, 350);
  g.addColorStop(0, luz(c, 0.3)), g.addColorStop(0.35, c), g.addColorStop(0.75, som(c, 0.42)), g.addColorStop(1, som(c, 0.62));
  contorno(x, q, linha), (x.fillStyle = g), x.fill(q);
  dentro(x, q, () => { for (let i = 0; i < 230; i++) { const a = R.range(10, 374), b = R.range(10, 374), l = R.range(3, 12); (x.globalAlpha = R.range(0.05, 0.2)), (x.strokeStyle = i % 2 ? luz(c, 0.5) : som(c, 0.8)), (x.lineWidth = R.range(1, 3)), x.beginPath(), x.moveTo(a, b), x.quadraticCurveTo(a + l, b + R.range(-6, 6), a + l * 2, b + R.range(-8, 8)), x.stroke(); } });
  volume(x, q, 0.72, luz(c, 0.7));
}
function pano(x: Ctx, p: P, c: string, dobras: string[] = [], linha = 9) {
  const q = path(p), g = x.createLinearGradient(90, 40, 290, 360);
  g.addColorStop(0, luz(c, 0.34)), g.addColorStop(0.4, c), g.addColorStop(1, som(c, 0.52));
  contorno(x, q, linha), (x.fillStyle = g), x.fill(q);
  dentro(x, q, () => {
    x.lineCap = "round";
    for (const d of dobras) { const k = path(d); for (const [w, a, cor, dx] of [[26, 0.3, som(c, 0.8), 5], [11, 0.5, som(c, 0.85), 2], [7, 0.5, luz(c, 0.6), -8]] as [number, number, string, number][]) x.save(), x.translate(dx, 0), x.filter = `blur(${w > 20 ? 7 : 2.5}px)`, (x.globalAlpha = a), (x.strokeStyle = cor), (x.lineWidth = w), x.stroke(k), x.restore(); }
    for (let i = 0; i < 60; i++) { const a = R.range(0, 384); (x.globalAlpha = 0.05), (x.strokeStyle = i % 2 ? "#fff" : "#000"), (x.lineWidth = 1.5), x.beginPath(), x.moveTo(a, 0), x.lineTo(a + R.range(-30, 30), 384), x.stroke(); }
  });
  volume(x, q, 0.62, luz(c, 0.7));
}
// pele de bicho: tufo por tufo, de baixo pra cima, cada um com ponta clara. `ang`: pra onde o pelo cai
function pelo(x: Ctx, pts: [number, number][], c: string, r = 26, ang = Math.PI / 2, n = 5) {
  const tufo = (a: number, b: number, g: number, l: number, w: number, cor: string) => { x.save(), x.translate(a, b), x.rotate(g), (x.fillStyle = cor), x.beginPath(), x.moveTo(0, -w), x.quadraticCurveTo(l * 0.6, -w * 0.9, l, R.range(-3, 3)), x.quadraticCurveTo(l * 0.5, w, 0, w), x.fill(), x.restore(); };
  const l: [number, number, number, number, number][] = [];
  for (const [a, b] of pts) for (let i = 0; i < n; i++) l.push([a + R.range(-r * 0.6, r * 0.6), b + R.range(-r * 0.5, r * 0.5), ang + R.range(-0.7, 0.7), r * R.range(0.8, 1.5), r * R.range(0.18, 0.32)]);
  for (const [a, b, g, t, w] of l) tufo(a, b, g, t + 6, w + 5, TRACO);
  l.forEach(([a, b, g, t, w], i) => { const k = i / l.length; tufo(a, b, g, t, w, som(c, 0.5 - 0.35 * ((i * 7) % 5) / 5)), tufo(a - 1, b - 1, g, t * 0.8, w * 0.6, mix(c, luz(c, 0.45), ((i * 3) % 4) / 4)), k > 0.4 && i % 2 && tufo(a - 2, b - 2, g, t * 0.55, w * 0.25, luz(c, 0.7)); });
}
const linhaDe = (n: number, f: (u: number) => [number, number]) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
// friso de metal: escuro, cor e fio de luz
function friso(x: Ctx, p: P, c: string, w = 11) {
  const q = path(p);
  x.save(), (x.lineJoin = x.lineCap = "round");
  for (const [k, cor, dx, dy] of [[w + 6, TRACO, 0, 0], [w, som(c, 0.45), 0, 0], [w * 0.62, c, -1, -1], [w * 0.24, luz(c, 0.75), -2, -2]] as [number, string, number, number][]) x.save(), x.translate(dx, dy), (x.lineWidth = k), (x.strokeStyle = cor), x.stroke(q), x.restore();
  x.restore();
}
const risco = (x: Ctx, p: P, w = 4, a = 0.75, claro = true) => { const q = path(p); x.save(), (x.lineCap = "round"), (x.lineWidth = w), (x.globalAlpha = a), (x.strokeStyle = TRACO), x.stroke(q), claro && (x.translate(-2.5, 3), (x.lineWidth = w * 0.45), (x.globalAlpha = 0.5), (x.strokeStyle = "#fff4dc"), x.stroke(q)), x.restore(); };
const bola = (x: Ctx, a: number, b: number, r: number, c: string) => { const g = x.createRadialGradient(a - r * 0.35, b - r * 0.4, r * 0.1, a, b, r); g.addColorStop(0, luz(c, 0.85)), g.addColorStop(0.45, c), g.addColorStop(1, som(c, 0.62)); (x.fillStyle = TRACO), x.beginPath(), x.arc(a, b, r + 3.5, 0, 7), x.fill(), (x.fillStyle = g), x.beginPath(), x.arc(a, b, r, 0, 7), x.fill(); };
function gema(x: Ctx, a: number, b: number, r: number, c: string, aro: string) {
  bola(x, a, b, r * 1.42, aro);
  const g = x.createRadialGradient(a - r * 0.3, b + r * 0.45, r * 0.1, a, b, r * 1.1);
  g.addColorStop(0, luz(c, 0.6)), g.addColorStop(0.5, c), g.addColorStop(1, som(c, 0.7)), (x.fillStyle = TRACO), x.beginPath(), x.arc(a, b, r + 2, 0, 7), x.fill(), (x.fillStyle = g), x.beginPath(), x.arc(a, b, r, 0, 7), x.fill();
  (x.fillStyle = "#ffffffd8"), x.beginPath(), x.ellipse(a - r * 0.34, b - r * 0.4, r * 0.3, r * 0.17, -0.6, 0, 7), x.fill();
  x.save(), (x.globalCompositeOperation = "lighter"), (x.globalAlpha = 0.4); const h = x.createRadialGradient(a, b, r, a, b, r * 3); h.addColorStop(0, c), h.addColorStop(1, "#0000"), (x.fillStyle = h), x.fillRect(a - r * 3, b - r * 3, r * 6, r * 6), x.restore();
}
const pontos = (x: Ctx, l: [number, number][], c: string, r = 5) => l.forEach(([a, b]) => bola(x, a, b, r, c));
function costura(x: Ctx, p: P, c = "#e8d2a0") { const q = path(p); x.save(), (x.lineCap = "round"), x.setLineDash([9, 8]), (x.lineWidth = 6), (x.strokeStyle = "#0a0608b0"), x.stroke(q), (x.lineWidth = 3), (x.strokeStyle = c), x.translate(-1, -1), x.stroke(q), x.restore(); }
// chifre, dente ou espinho: cone curvo de ponta
function ponta(x: Ctx, a: number, b: number, g: number, l: number, w: number, c: string, curva = 0.4) {
  const p = new Path2D(); p.moveTo(0, -w), p.quadraticCurveTo(l * 0.6, -w * 1.1 - l * curva * 0.35, l, -l * curva), p.quadraticCurveTo(l * 0.62, w * 0.25 - l * curva * 0.2, 0, w), p.closePath();
  x.save(), x.translate(a, b), x.rotate(g), contorno(x, p, 8);
  const q = x.createLinearGradient(0, -w, 0, w); q.addColorStop(0, luz(c, 0.6)), q.addColorStop(0.45, c), q.addColorStop(1, som(c, 0.65)), (x.fillStyle = q), x.fill(p);
  x.clip(p), (x.strokeStyle = som(c, 0.6)), (x.globalAlpha = 0.55), (x.lineWidth = 2.5); for (let i = 1; i < 5; i++) x.beginPath(), x.ellipse(l * i * 0.15, -l * curva * 0.05 * i, w * 0.28, w * 1.2, 0.1 * i, -1.6, 1.6), x.stroke();
  x.restore();
}
function pluma(x: Ctx, a: number, b: number, g: number, l: number, w: number, c: string) {
  x.save(), x.translate(a, b), x.rotate(g);
  const p = new Path2D(`M0 0 C ${l * 0.2} ${-w * 1.5} ${l * 0.8} ${-w * 1.2} ${l} ${-w * 0.1} C ${l * 0.8} ${w * 0.9} ${l * 0.3} ${w} 0 0 Z`);
  contorno(x, p, 8); const q = x.createLinearGradient(0, -w, l * 0.3, w); q.addColorStop(0, luz(c, 0.45)), q.addColorStop(0.5, c), q.addColorStop(1, som(c, 0.6)), (x.fillStyle = q), x.fill(p);
  x.clip(p); for (let i = 0; i < 26; i++) { const u = i / 26; (x.globalAlpha = 0.45), (x.strokeStyle = i % 2 ? luz(c, 0.6) : som(c, 0.75)), (x.lineWidth = 2.2), x.beginPath(), x.moveTo(l * u, 0), x.lineTo(l * (u + 0.17), (i % 2 ? -1 : 1) * w * 1.1), x.stroke(); }
  (x.globalAlpha = 0.8), (x.strokeStyle = luz(c, 0.7)), (x.lineWidth = 3), x.beginPath(), x.moveTo(0, 0), x.quadraticCurveTo(l * 0.5, -w * 0.2, l, -w * 0.1), x.stroke(), x.restore();
}
const asa = (x: Ctx, a: number, b: number, s: number, c: string, k = 1) => { x.save(), x.translate(a, b), x.scale(s * k, k); for (let i = 4; i >= 0; i--) ponta(x, 0, i * 9, -1.05 + i * 0.27, 104 - i * 13, 12, mix(c, "#ffffff", 0.12 * i), 0.18); bola(x, 2, 18, 10, c), x.restore(); };
const folha = (x: Ctx, a: number, b: number, g: number, l: number, c: string) => { x.save(), x.translate(a, b), x.rotate(g); const p = new Path2D(`M0 0 C ${l * 0.3} ${-l * 0.42} ${l * 0.8} ${-l * 0.3} ${l} 0 C ${l * 0.75} ${l * 0.3} ${l * 0.3} ${l * 0.36} 0 0 Z`); contorno(x, p, 7), (x.fillStyle = c), x.fill(p), volume(x, p, 0.6), risco(x, `M0 0 L ${l * 0.86} 0`, 2.5, 0.6), x.restore(); };
const fivela = (x: Ctx, a: number, b: number, w: number, h: number, c: string) => { const p = `M${a - w} ${b - h} H${a + w} V${b + h} H${a - w} Z`; friso(x, p, c, 8), (x.strokeStyle = luz(c, 0.5)), (x.lineWidth = 5), x.beginPath(), x.moveTo(a - w, b), x.lineTo(a + w * 0.4, b), x.stroke(); };
const corrente = (x: Ctx, l: [number, number][], c: string) => l.forEach(([a, b], i) => { x.save(), x.translate(a, b), x.rotate(i % 2 ? 0.5 : -0.4); friso(x, `M-9 0 A 9 ${i % 2 ? 5 : 7} 0 1 1 9 0 A 9 ${i % 2 ? 5 : 7} 0 1 1 -9 0`, c, 5), x.restore(); });
const escuro = (x: Ctx, p: P) => { const q = path(p); contorno(x, q, 6); const g = x.createLinearGradient(0, 120, 0, 340); g.addColorStop(0, "#050307"), g.addColorStop(1, "#241a1c"), (x.fillStyle = g), x.fill(q), dentro(x, q, () => { (x.shadowColor = "#000"), (x.shadowBlur = 24), (x.lineWidth = 12), (x.strokeStyle = "#000"), x.stroke(q); }); };
const espelha = (x: Ctx, f: () => void) => { f(), x.save(), x.translate(384, 0), x.scale(-1, 1), f(), x.restore(); };
const ferrugem = (x: Ctx, p: P) => dentro(x, p, () => { for (let i = 0; i < 42; i++) (x.globalAlpha = R.range(0.1, 0.4)), (x.fillStyle = i % 3 ? "#8a4a22" : "#4a2412"), x.beginPath(), x.ellipse(R.range(50, 330), R.range(50, 350), R.range(4, 26), R.range(3, 15), R.range(0, 3), 0, 7), x.fill(); });

// ---------------------------------------------------------------- as peças
interface D { x: Ctx; a: string; b: string; c: string; g: string; j: Jeito; tem: (q: string) => boolean }
type Desenho = (d: D) => void;
const CABECA: Record<Mat, Desenho> = {
  placas({ x, a, b, c, g, j, tem }) {
    const casco = "M78 214 C70 104 128 46 196 46 C268 46 318 106 310 214 L300 292 C282 322 246 340 222 346 L206 246 L180 246 L166 346 C138 340 104 322 88 292 Z";
    if (tem("pluma")) for (let i = 0; i < 6; i++) pluma(x, 200, 62, -2.75 + i * 0.16, 176 - i * 12, 26, i % 2 ? b : mix(b, "#000000", 0.18));
    if (tem("chifre")) espelha(x, () => ponta(x, 86, 140, Math.PI + 0.35, 92, 23, OSSO, -0.75));
    if (tem("asa")) espelha(x, () => asa(x, 78, 122, -1, luz(c, 0.3), 0.92));
    if (tem("coroa")) for (let i = -2; i <= 2; i++) ponta(x, 194 + i * 38, 74 + Math.abs(i) * 15, -Math.PI / 2 + i * 0.24, 62 - Math.abs(i) * 8, 13, c, 0);
    if (tem("espinho")) for (let i = -1; i <= 1; i++) ponta(x, 194 + i * 62, 62 + Math.abs(i) * 24, -Math.PI / 2 + i * 0.5, 66, 14, luz(a, 0.2), 0.12 * i);
    chapa(x, casco, a), tem("ferrugem") && ferrugem(x, casco);
    if (j.v === 1) {
      // elmo fechado de grade
      escuro(x, "M112 176 Q194 150 280 176 L274 216 Q194 200 118 216 Z");
      for (let i = 0; i < 7; i++) friso(x, `M${124 + i * 23.5} ${168 - Math.sin((i / 6) * 3.14) * 12} L${126 + i * 23} 210`, luz(a, 0.1), 5);
      const queixo = "M96 222 Q194 200 296 222 L286 292 C262 326 224 344 194 350 C162 344 124 326 100 292 Z"; chapa(x, queixo, mix(a, c, 0.12), { y0: 200, y1: 370 });
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) (x.fillStyle = "#070408"), x.beginPath(), x.ellipse(194 + s * (30 + i * 17), 262 + (i % 2) * 20, 4.5, 11, 0, 0, 7), x.fill();
      risco(x, "M194 206 V346", 5);
    } else {
      // barbuta: rasgo em T
      escuro(x, j.v ? "M116 168 L180 196 L208 196 L276 168 L270 214 Q242 232 214 230 L210 350 L178 350 L174 230 Q146 232 122 214 Z" : "M112 184 Q194 158 282 184 L276 222 Q242 234 214 230 L208 350 L180 350 L174 230 Q146 234 118 222 Z");
      ponta(x, 194, 176, Math.PI / 2, 66, 12, luz(a, 0.12), 0);
    }
    risco(x, "M196 50 C190 90 190 130 194 158", 5), j.t > 0 && friso(x, "M88 176 Q194 128 304 176", c, j.t > 1 ? 15 : 10);
    if (j.t > 1) espelha(x, () => friso(x, "M92 288 C112 318 140 334 164 342", c, 9));
    pontos(x, [[104, 170], [138, 156], [250, 156], [286, 170], [100, 250], [292, 250]], luz(c, 0.1), 5.5);
    if (tem("gema")) gema(x, 194, 142, 14, g, c);
  },
  couro({ x, a, b, c, g, j, tem }) {
    if (j.v === 2) {
      // chapéu de aba larga
      if (tem("pena")) pluma(x, 236, 178, -2.35, 190, 24, b);
      couro(x, "M26 236 C60 196 118 206 192 208 C268 208 328 190 362 226 C350 286 270 304 190 304 C106 304 40 286 26 236 Z", a), couro(x, "M106 226 C92 128 132 72 190 78 C256 72 294 128 280 222 C234 246 152 248 106 226 Z", mix(a, "#ffffff", 0.05));
      risco(x, "M150 92 C176 120 210 118 236 90", 6), friso(x, "M106 214 C160 238 226 236 280 210", b, 17), fivela(x, 158, 224, 15, 13, c), costura(x, "M46 246 C90 288 292 290 342 238", luz(a, 0.5));
      return;
    }
    // capuz: bico no alto, rosto fundo na sombra e a pala caindo nos ombros
    const fora = "M196 26 C262 40 314 112 302 214 C304 246 326 282 350 318 C312 356 252 366 192 366 C132 366 72 356 34 318 C58 282 82 246 84 214 C74 112 130 44 196 26 Z";
    if (tem("pena")) pluma(x, 112, 128, -2.0, 128, 20, b);
    if (tem("folha")) folha(x, 104, 134, -2.3, 80, "#6f9a48"), folha(x, 108, 138, -1.75, 70, "#8ab85a");
    pano(x, fora, a, ["M196 40 C150 70 116 120 112 190", "M240 62 C276 104 290 150 286 206", "M96 250 C90 286 76 312 58 326", "M296 250 C300 286 314 312 330 324", "M150 296 C146 322 142 342 136 358", "M236 296 C240 322 246 342 252 358"]);
    escuro(x, "M194 98 C240 114 268 160 262 220 C252 262 224 284 193 290 C160 284 134 262 124 220 C118 160 148 114 194 98 Z");
    couro(x, "M94 226 C116 282 154 306 193 308 C234 306 272 282 294 226 L306 262 C280 318 236 338 193 340 C150 338 106 318 82 262 Z", mix(a, b, 0.4), 7), friso(x, "M194 98 C240 114 268 160 262 220 C252 262 224 284 193 290 C160 284 134 262 124 220 C118 160 148 114 194 98 Z", j.t > 1 ? c : mix(a, "#000000", 0.35), j.t > 1 ? 9 : 7);
    costura(x, "M88 262 C112 312 152 328 193 330 C236 328 276 312 300 262", luz(a, 0.55)), costura(x, "M194 70 C254 88 288 142 284 210", luz(a, 0.45));
    if (j.v) espelha(x, () => bola(x, 98, 250, 9, c));
    if (tem("espinho")) for (let i = -1; i <= 1; i++) ponta(x, 196 + i * 44, 60 + Math.abs(i) * 14, -Math.PI / 2 + i * 0.4, 46, 11, OSSO, 0.1);
    if (tem("chifre")) espelha(x, () => ponta(x, 90, 128, Math.PI + 0.6, 82, 16, OSSO, -0.6));
    if (tem("gema")) gema(x, 193, 320, 14, g, c); else fivela(x, 193, 324, 13, 12, c);
  },
  pele({ x, a, b, c, g, j, tem }) {
    if (j.v === 0 || tem("chifre")) espelha(x, () => ponta(x, 92, 170, Math.PI + 0.5, 104, 26, OSSO, -0.7));
    else espelha(x, () => (pelo(x, linhaDe(6, (u) => [96 + u * 26, 132 - Math.sin(u * 3.1) * 40 - u * 10]), a, 28, -1.9, 5), (x.fillStyle = som(a, 0.72)), x.beginPath(), x.moveTo(106, 134), x.lineTo(100, 74), x.lineTo(138, 112), x.fill()));
    const casco = "M86 224 C82 120 134 66 194 66 C256 66 306 120 302 224 Q194 262 86 224 Z";
    j.v === 0 ? chapa(x, casco, mix(b, "#8a8f98", 0.55)) : couro(x, casco, a);
    if (j.v !== 0) pelo(x, linhaDe(30, (u) => [108 + ((u * 7) % 1) * 172, 84 + u * 116]), a, 25, Math.PI / 2, 4);
    else friso(x, "M194 68 V232", c, 13), pontos(x, [[194, 100], [194, 140], [194, 180], [130, 176], [258, 176]], c, 7);
    pelo(x, linhaDe(15, (u) => [78 + u * 232, 226 + Math.sin(u * Math.PI) * 26]), mix(a, "#fff2dc", j.v ? 0.28 : 0.05), 30, Math.PI / 2, 6);
    espelha(x, () => pelo(x, linhaDe(7, (u) => [92 + u * 8, 244 + u * 76]), a, 27, Math.PI / 2, 5));
    if (tem("dente") || j.v === 1) for (let i = -2; i <= 2; i++) ponta(x, 194 + i * 34, 246 + (2 - Math.abs(i)) * 9, Math.PI / 2, 40 - Math.abs(i) * 5, 9, OSSO, 0);
    if (tem("espinho")) for (let i = -1; i <= 1; i++) ponta(x, 194 + i * 54, 82 + Math.abs(i) * 18, -Math.PI / 2 + i * 0.4, 52, 13, OSSO, 0);
    if (tem("gema")) gema(x, 194, 210, 15, g, c); if (tem("pena")) pluma(x, 292, 220, 1.2, 116, 17, b), pluma(x, 282, 226, 1.5, 100, 15, luz(b, 0.3)); if (tem("folha")) folha(x, 284, 226, 0.9, 70, "#6f9a48");
  },
  tecido({ x, a, b, c, g, j, tem }) {
    if (j.v === 1) {
      // mitra/capelo alto
      pano(x, "M94 300 C84 196 116 92 194 40 C274 92 304 196 294 300 Q194 330 94 300 Z", a, ["M150 110 C136 180 134 240 138 300", "M244 110 C256 180 258 240 252 300"]);
      friso(x, "M194 52 V304", c, 15), friso(x, "M94 290 Q194 322 294 290", c, 19), espelha(x, () => friso(x, "M108 244 C104 180 138 100 186 66", c, 6));
      if (tem("gema")) gema(x, 194, 176, 19, g, c); else bola(x, 194, 176, 13, c);
      pano(x, "M126 312 L156 318 L148 366 L112 358 Z", b), pano(x, "M262 312 L232 318 L240 366 L276 358 Z", b);
      return;
    }
    if (tem("asa")) espelha(x, () => asa(x, 104, 214, -1, luz(c, 0.3), 0.72));
    // chapéu de ponta caída
    pano(x, "M30 288 C64 244 132 252 196 252 C262 252 324 240 358 276 C346 332 276 346 194 346 C110 346 44 336 30 288 Z", a, ["M80 300 C140 328 250 330 312 296"]);
    pano(x, "M102 276 C112 196 138 112 188 52 C214 26 266 34 300 74 C266 70 242 84 240 110 C262 160 276 216 284 270 C230 296 156 298 102 276 Z", a, ["M196 78 C168 140 150 200 146 270", "M222 118 C232 170 238 220 236 274", "M190 62 C220 58 250 60 284 72"]);
    friso(x, "M104 262 C156 288 232 286 282 256", b, 24), risco(x, "M104 252 C156 276 232 274 280 246", 3, 0.5), friso(x, "M44 298 C90 342 300 342 346 290", c, j.t > 1 ? 9 : 5);
    if (tem("gema")) gema(x, 190, 274, 17, g, c); else fivela(x, 190, 276, 17, 15, c);
    if (tem("pena")) pluma(x, 252, 262, -1.0, 118, 18, luz(b, 0.3)); if (tem("folha")) folha(x, 244, 262, -0.8, 66, "#6f9a48"), folha(x, 240, 264, -0.2, 58, "#8ab85a"); if (j.t > 0) bola(x, 300, 78, 12, c);
  },
};
const PEITO: Record<Mat, Desenho> = {
  placas({ x, a, b, c, g, j, tem }) {
    const corpo = "M118 52 C128 78 154 92 192 92 C230 92 256 78 266 52 L316 70 C304 108 306 140 322 168 C300 200 290 232 292 268 L92 268 C94 232 84 200 62 168 C78 140 80 108 68 70 Z";
    pano(x, "M122 44 Q192 84 262 44 L254 26 Q192 52 130 26 Z", b);
    // escarcela
    for (let i = 0; i < 2; i++) espelha(x, () => chapa(x, `M192 ${286 + i * 26} L${86 - i * 5} ${280 + i * 26} L${76 - i * 5} ${322 + i * 26} Q130 ${352 + i * 20} 192 ${334 + i * 24} Z`, mix(a, "#000000", i ? 0 : 0.12), { y0: 260, y1: 390 }));
    chapa(x, corpo, a), tem("ferrugem") && ferrugem(x, corpo);
    // peitoral em duas chapas, e barriga em lâminas
    espelha(x, () => (chapa(x, "M190 104 C150 104 110 92 92 78 C96 116 96 142 84 168 C110 206 158 212 190 192 Z", mix(a, "#ffffff", 0.05), { x0: 70, y0: 60, x1: 210, y1: 230, linha: 7 })));
    for (let i = 0; i < 3; i++) risco(x, `M${94 + i * 2} ${206 + i * 20} Q192 ${232 + i * 20} ${290 - i * 2} ${206 + i * 20}`, 5);
    if (j.v === 2) espelha(x, () => friso(x, "M188 118 C150 120 118 134 108 164 C132 190 164 192 188 178", c, 8));
    friso(x, "M118 56 C128 82 154 98 192 98 C230 98 256 82 266 56", c, j.t > 1 ? 14 : 9), friso(x, "M84 272 H300", "#7a4a28", 24), fivela(x, 192, 272, 21, 17, c);
    j.t > 1 && espelha(x, () => friso(x, "M70 74 C82 110 80 142 66 168", c, 9)), pontos(x, [[104, 96], [280, 96], [98, 160], [286, 160], [112, 252], [272, 252]], luz(c, 0.15), 5.5);
    if (tem("gema")) gema(x, 192, 140, 20, g, c); else if (j.t) bola(x, 192, 142, 13, c), risco(x, "M192 160 V262", 5);
    if (tem("asa") || tem("coroa")) espelha(x, () => asa(x, 166, 132, -1, c, 0.62)); if (tem("espinho")) espelha(x, () => (ponta(x, 76, 78, -2.5, 44, 13, luz(a, 0.2), 0), ponta(x, 72, 132, Math.PI, 40, 12, luz(a, 0.2), 0)));
    if (tem("corrente")) corrente(x, linhaDe(13, (u) => [102 + u * 180, 118 + Math.sin(u * Math.PI) * 92]), "#9aa2ac"); if (tem("pluma")) pano(x, "M96 280 L130 284 L122 366 L84 352 Z", b), friso(x, "M86 350 L122 364", c, 5);
    if (tem("chifre")) espelha(x, () => ponta(x, 88, 74, -2.6, 74, 17, OSSO, 0.45));
  },
  couro({ x, a, b, c, g, j, tem }) {
    pano(x, "M116 40 Q192 96 268 40 L304 58 L296 90 Q192 130 88 90 L80 58 Z", b, ["M150 66 L160 104", "M236 64 L226 104"]);
    espelha(x, () => couro(x, "M190 300 L94 296 C88 322 82 344 72 362 Q130 378 186 352 Z", mix(a, "#000000", 0.12)));
    const corpo = "M126 58 C142 92 166 118 192 140 C218 118 242 92 258 58 L312 76 C300 112 304 146 316 172 C298 212 290 250 294 300 L90 300 C94 250 86 212 68 172 C80 146 84 112 72 76 Z"; couro(x, corpo, a);
    espelha(x, () => (couro(x, "M84 82 L122 66 C138 98 160 124 182 144 L176 206 C142 200 106 188 82 164 C94 134 90 108 84 82 Z", mix(a, j.v ? b : "#ffffff", j.v ? 0.45 : 0.08), 6), costura(x, "M96 94 L118 82 C132 108 152 130 170 150 L166 192 C138 186 112 178 94 158", luz(a, 0.6)), costura(x, "M104 212 C104 240 104 262 106 286", luz(a, 0.55))));
    risco(x, "M192 142 V296", 6); for (let i = 0; i < 5; i++) friso(x, `M176 ${166 + i * 24} L208 ${178 + i * 24}`, "#d8c090", 4), friso(x, `M208 ${166 + i * 24} L176 ${178 + i * 24}`, "#d8c090", 4);
    friso(x, "M92 292 H292", mix("#5a341c", b, 0.15), 27), fivela(x, 192, 292, 22, 18, c), couro(x, "M246 298 L288 296 L290 338 Q268 350 248 338 Z", mix(a, "#000000", 0.25)), bola(x, 268, 314, 5, c);
    if (j.v === 1) friso(x, "M96 88 L290 262", mix("#5a341c", a, 0.3), 20), fivela(x, 150, 136, 13, 14, c), costura(x, "M104 96 L284 256");
    if (tem("gema")) gema(x, 192, 136, 15, g, c); if (tem("folha")) espelha(x, () => (folha(x, 108, 78, 2.6, 60, "#6f9a48"), folha(x, 112, 84, 2.1, 52, "#8ab85a"))); if (tem("pena")) pluma(x, 262, 88, 1.0, 96, 15, luz(b, 0.35));
    if (tem("espinho")) pontos(x, [[106, 122], [128, 142], [150, 162], [278, 122], [256, 142], [234, 162]], c, 7); if (tem("dente") || tem("chifre")) for (let i = -2; i <= 2; i++) ponta(x, 192 + i * 19, 104 + (2 - Math.abs(i)) * 11, Math.PI / 2, 32, 8, OSSO, 0); if (tem("corrente")) corrente(x, linhaDe(9, (u) => [112 + u * 70, 306 + Math.sin(u * 3.14) * 30]), "#9aa2ac");
  },
  pele({ x, a, b, c, g, j, tem }) {
    const corpo = "M122 70 L192 110 L262 70 L312 92 C300 124 304 150 314 176 C298 214 292 252 294 306 L90 306 C92 252 86 214 70 176 C80 150 84 124 72 92 Z"; couro(x, corpo, mix(b, "#6a4428", 0.55));
    risco(x, "M192 112 V300", 6); espelha(x, () => (friso(x, "M96 130 L276 246", mix(b, "#4a2c18", 0.5), 21), costura(x, "M102 134 L270 242")));
    pelo(x, linhaDe(13, (u) => [84 + u * 216, 306 + Math.sin(u * 9) * 5]), a, 30, Math.PI / 2, 6), espelha(x, () => pelo(x, linhaDe(9, (u) => [78 + Math.sin(u * 3) * 12, 100 + u * 170]), a, 24, Math.PI * 0.62, 5));
    pelo(x, linhaDe(17, (u) => [62 + u * 260, 74 + Math.sin(u * Math.PI) * 34]), mix(a, "#fff2dc", 0.16), 34, Math.PI / 2, 7);
    friso(x, "M96 280 H288", mix("#4a2c18", b, 0.2), 25), j.t > 1 ? bola(x, 192, 280, 19, c) : fivela(x, 192, 280, 20, 17, c), bola(x, 192, 188, j.t ? 19 : 14, c), tem("gema") && gema(x, 192, 188, 14, g, c);
    if (tem("dente") || tem("chifre")) for (let i = -3; i <= 3; i++) ponta(x, 192 + i * 26, 138 + (3 - Math.abs(i)) * 9, Math.PI / 2, 44 - Math.abs(i) * 5, 9, OSSO, 0); if (tem("espinho")) espelha(x, () => ponta(x, 92, 74, -2.2, 58, 14, OSSO, 0.2));
    if (tem("pena")) espelha(x, () => pluma(x, 110, 282, 1.75, 92, 15, luz(b, 0.3))); if (tem("folha")) folha(x, 122, 276, 1.4, 64, "#6f9a48"); if (tem("corrente")) corrente(x, linhaDe(11, (u) => [110 + u * 164, 226 + Math.sin(u * 3.14) * 26]), "#9aa2ac");
  },
  tecido({ x, a, b, c, g, j, tem }) {
    espelha(x, () => (pano(x, "M106 72 C68 104 40 178 30 266 C56 294 92 296 112 276 C112 214 122 170 142 138 Z", a, ["M98 104 C72 160 62 214 62 276", "M116 134 C98 180 92 226 92 278"]), friso(x, "M32 262 C58 290 92 292 112 272", c, j.t > 1 ? 13 : 9)));
    pano(x, "M118 54 C140 84 168 96 192 96 C216 96 244 84 266 54 L290 78 C280 140 278 190 284 230 C296 280 304 320 308 356 Q192 380 76 356 C80 320 88 280 100 230 C106 190 104 140 94 78 Z", a, ["M132 236 C122 290 116 330 114 366", "M252 236 C262 290 268 330 270 366", "M160 100 C150 150 148 190 152 222", "M226 100 C236 150 236 190 232 222"]);
    pano(x, j.v === 1 ? "M160 96 L224 96 L230 228 L244 368 L140 368 L154 228 Z" : "M170 98 L214 98 L212 228 L226 370 L158 370 L172 228 Z", b, ["M192 240 V360"], 6), espelha(x, () => friso(x, j.v === 1 ? "M160 100 L154 228 L140 366" : "M170 100 L172 228 L158 368", c, 7));
    pano(x, "M96 60 C120 104 160 124 192 126 C224 124 264 104 288 60 L306 90 C280 140 230 160 192 162 C154 160 104 140 78 90 Z", j.v ? b : mix(a, "#ffffff", 0.1), [], 8), friso(x, "M78 90 C104 140 154 160 192 162 C230 160 280 140 306 90", c, j.t > 1 ? 11 : 6);
    friso(x, "M98 226 Q192 246 286 226", j.v === 2 ? c : mix(b, "#2a1420", 0.35), 27), friso(x, "M206 240 L220 300", c, 7), bola(x, 221, 306, 8, c); tem("gema") ? gema(x, 192, 144, 17, g, c) : bola(x, 192, 146, 10, c), bola(x, 192, 236, 13, c);
    if (j.t > 1) for (let i = 0; i < 4; i++) (x.fillStyle = luz(c, 0.3)), x.beginPath(), x.moveTo(192, 266 + i * 25), x.lineTo(200, 276 + i * 25), x.lineTo(192, 286 + i * 25), x.lineTo(184, 276 + i * 25), x.fill();
    if (tem("folha")) espelha(x, () => folha(x, 134, 126, 2.7, 46, "#6f9a48")); if (tem("pena")) espelha(x, () => pluma(x, 104, 80, 2.7, 70, 13, luz(b, 0.35))); if (tem("asa") || tem("coroa")) espelha(x, () => asa(x, 104, 62, -1, luz(c, 0.3), 0.55)); if (tem("espinho") || tem("chifre")) espelha(x, () => ponta(x, 96, 70, -2.3, 56, 12, tem("chifre") ? OSSO : c, 0.3)); if (tem("corrente")) corrente(x, linhaDe(9, (u) => [122 + u * 140, 172 + Math.sin(u * 3.14) * 22]), "#9aa2ac");
  },
};
// uma ombreira só, grande, em três quartos: é a vista que mostra que é ombreira (aba do pescoço, cúpula e lâminas descendo no braço)
const OMBRO: Record<Mat, Desenho> = {
  placas({ x, a, b, c, g, j, tem }) {
    if (tem("pluma")) for (let i = 0; i < 3; i++) pluma(x, 118, 106, -2.2 + i * 0.3, 104, 20, i % 2 ? b : som(b, 0.15));
    if (tem("asa")) asa(x, 92, 92, -1, luz(c, 0.3), 0.9);
    for (let i = 2; i >= 0; i--) { const y = 206 + i * 38, l = 96 - i * 16; chapa(x, `M${l} ${y} C${l + 60} ${y + 42} ${270 - i * 6} ${y + 46} ${336 - i * 8} ${y - 6} L${344 - i * 14} ${y + 40} C${276 - i * 8} ${y + 94} ${l + 66} ${y + 92} ${l + 10} ${y + 46} Z`, mix(a, "#000000", 0.05 * i), { x0: 70, y0: y - 20, x1: 330, y1: y + 110 }), j.t > 1 && friso(x, `M${l + 12} ${y + 46} C${l + 66} ${y + 90} ${276 - i * 8} ${y + 92} ${342 - i * 14} ${y + 38}`, c, 8), pontos(x, [[l + 34, y + 36], [310 - i * 10, y + 30]], luz(c, 0.15), 5.5); }
    const cup = "M52 176 C54 88 134 42 214 52 C300 62 356 130 352 214 C290 262 150 268 84 226 C62 212 52 196 52 176 Z";
    if (tem("espinho")) for (const [p, q, r, l] of [[140, 74, -2.05, 74], [218, 60, -1.5, 86], [294, 96, -0.9, 72]]) ponta(x, p, q, r, l, 18, luz(a, 0.2), 0.08);
    if (tem("chifre")) ponta(x, 176, 72, -1.9, 128, 27, OSSO, 0.6);
    chapa(x, cup, a), tem("ferrugem") && ferrugem(x, cup);
    // aba que protege o pescoço
    chapa(x, "M52 178 C40 120 70 70 122 50 C108 86 106 138 122 184 C98 200 70 196 52 178 Z", mix(a, "#ffffff", 0.08), { x0: 40, y0: 40, x1: 150, y1: 210, linha: 7 });
    friso(x, "M84 226 C150 268 290 262 352 214", c, j.t > 0 ? 14 : 8), j.t > 1 && friso(x, "M122 52 C106 92 106 140 122 184", c, 9); if (j.v === 2) friso(x, "M152 200 C164 130 214 92 276 92", c, 8), friso(x, "M196 214 C206 164 244 134 304 132", c, 6); else risco(x, "M206 54 C196 110 198 180 212 248", 5);
    tem("gema") || tem("coroa") ? gema(x, 226, 164, 24, g, c) : j.t && bola(x, 226, 168, 16, c); pontos(x, [[78, 172], [330, 186], [150, 226], [290, 226]], luz(c, 0.15), 6); if (tem("corrente")) corrente(x, linhaDe(10, (u) => [128 + u * 190, 200 + Math.sin(u * 3.14) * 40]), "#9aa2ac");
  },
  couro({ x, a, b, c, g, j, tem }) {
    for (let i = 3; i >= 0; i--) { const y = 116 + i * 56, l = 62 + i * 12, r = 336 - i * 10; couro(x, `M${l} ${y} C${l + 40} ${y + 34} ${r - 60} ${y + 34} ${r} ${y - 8} L${r + 6} ${y + 46} C${r - 50} ${y + 100} ${l + 60} ${y + 104} ${l - 4} ${y + 54} Z`, mix(a, i % 2 && j.v ? b : "#000000", i % 2 && j.v ? 0.5 : 0.04 * i)), costura(x, `M${l + 14} ${y + 52} C${l + 64} ${y + 86} ${r - 56} ${y + 84} ${r - 10} ${y + 40}`, luz(a, 0.6)); }
    const cup = "M52 142 C70 70 146 38 214 50 C286 60 340 100 346 158 C286 206 130 210 52 142 Z"; if (tem("espinho")) for (const [p, q, r] of [[150, 64, -1.9], [222, 58, -1.45], [288, 88, -0.95]]) ponta(x, p, q, r, 58, 14, OSSO, 0.05); if (tem("chifre")) ponta(x, 170, 66, -2, 110, 22, OSSO, 0.55);
    couro(x, cup, mix(a, "#ffffff", 0.06)), costura(x, "M72 138 C92 88 150 62 212 70 C270 78 314 108 324 148", luz(a, 0.6)), friso(x, "M196 48 C184 110 186 220 200 330", mix("#4a2c18", b, 0.25), 25), fivela(x, 193, 232, 21, 20, c), pontos(x, [[192, 92], [189, 142], [190, 186], [196, 286]], c, 6);
    j.t > 1 && friso(x, "M52 142 C130 210 286 206 346 158", c, 8); if (tem("gema")) gema(x, 264, 130, 17, g, c); if (tem("pena")) pluma(x, 262, 140, 0.9, 130, 19, luz(b, 0.35)), pluma(x, 244, 146, 1.2, 116, 17, b); if (tem("folha")) for (const [p, q, r] of [[262, 118, 0.5], [250, 130, 1.1], [270, 106, -0.1]]) folha(x, p, q, r, 78, r > 0.8 ? "#8ab85a" : "#6f9a48"); if (tem("asa")) asa(x, 96, 92, -1, luz(c, 0.2), 0.75); if (tem("corrente")) corrente(x, linhaDe(9, (u) => [214 + u * 110, 176 + Math.sin(u * 3.14) * 40]), "#9aa2ac");
  },
  pele({ x, a, b, c, g, j, tem }) {
    if (tem("chifre")) ponta(x, 150, 96, -2.15, 122, 26, OSSO, 0.55); if (tem("espinho")) for (const [p, q, r] of [[130, 90, -2.1], [206, 72, -1.55], [282, 100, -0.95]]) ponta(x, p, q, r, 70, 17, OSSO, 0.1);
    couro(x, "M70 240 C120 292 280 290 330 226 L322 308 C274 356 128 358 84 312 Z", mix(b, "#5a3a22", 0.55)), costura(x, "M92 302 C140 338 268 336 312 292");
    for (let k = 0; k < 5; k++) pelo(x, linhaDe(13 - k, (u) => [62 + k * 9 + u * (268 - k * 14), 226 - k * 38 + Math.sin(u * Math.PI) * 30]), mix(a, "#fff2dc", k * 0.075), 36, Math.PI / 2 + 0.1, 5);
    friso(x, "M98 116 C160 176 240 236 318 262", mix("#4a2c18", b, 0.25), 22), costura(x, "M106 124 C164 180 240 234 310 256"), tem("gema") ? gema(x, 204, 196, 21, g, c) : bola(x, 204, 196, 23, c), pontos(x, [[140, 150], [270, 236]], c, 7);
    if (tem("dente") || j.v === 1) for (let i = 0; i < 6; i++) ponta(x, 104 + i * 40, 262 + Math.sin((i / 5) * 3.1) * 26, Math.PI / 2, 52, 11, OSSO, 0.05); if (tem("pena")) pluma(x, 260, 236, 1.0, 126, 19, luz(b, 0.3)), pluma(x, 240, 240, 1.3, 116, 17, b); if (tem("folha")) folha(x, 230, 210, 0.7, 84, "#6f9a48"); if (tem("asa")) asa(x, 112, 100, -1, luz(c, 0.2), 0.75); if (tem("corrente")) corrente(x, linhaDe(10, (u) => [104 + u * 190, 286 + Math.sin(u * 3.14) * 34]), "#9aa2ac");
  },
  tecido({ x, a, b, c, g, j, tem }) {
    if (tem("asa") || tem("coroa")) asa(x, 116, 96, -1, luz(c, 0.3), 0.95); if (tem("chifre") || tem("espinho")) ponta(x, 160, 74, -1.95, 104, 20, tem("chifre") ? OSSO : c, 0.5);
    // franja
    for (let i = 0; i < 13; i++) { const u = i / 12, p = 72 + u * 258, q = 282 + Math.sin(u * Math.PI) * 44; friso(x, `M${p} ${q - 12} l${(u - 0.5) * 8} 44`, i % 2 ? c : som(c, 0.2), 9); }
    pano(x, "M54 178 C60 90 138 46 214 54 C300 62 350 128 346 214 C348 244 344 268 336 292 C268 344 130 342 68 296 C56 262 52 220 54 178 Z", a, ["M130 84 C108 160 108 240 124 318", "M206 62 C196 150 198 240 206 330", "M276 90 C290 160 290 236 278 316"]);
    pano(x, "M74 146 C92 80 150 48 214 56 C286 62 330 104 338 164 C272 210 136 208 74 146 Z", j.v ? b : mix(a, "#ffffff", 0.12), ["M160 74 C150 110 150 150 158 186", "M250 74 C262 110 262 150 254 186"], 7), friso(x, "M74 146 C136 208 272 210 338 164", c, j.t > 1 ? 14 : 9), friso(x, "M66 286 C130 336 268 336 336 284", c, j.t ? 14 : 8);
    if (j.t > 0) for (let i = 0; i < 6; i++) { const u = (i + 0.5) / 6, p = 82 + u * 240, q = 250 + Math.sin(u * Math.PI) * 38; (x.fillStyle = luz(c, 0.2)), (x.strokeStyle = TRACO), (x.lineWidth = 3), x.beginPath(), x.moveTo(p, q - 13), x.lineTo(p + 9, q), x.lineTo(p, q + 13), x.lineTo(p - 9, q), x.closePath(), x.stroke(), x.fill(); }
    tem("gema") ? gema(x, 206, 190, 21, g, c) : bola(x, 206, 192, 16, c); if (tem("pena")) pluma(x, 214, 186, 0.7, 128, 18, luz(b, 0.4)); if (tem("folha")) folha(x, 214, 190, 0.5, 76, "#6f9a48"), folha(x, 204, 194, 1.6, 66, "#8ab85a"); if (tem("corrente")) corrente(x, linhaDe(10, (u) => [96 + u * 220, 206 + Math.sin(u * 3.14) * 40]), "#9aa2ac");
  },
};
// a mão: punho aberto em sino, costas da mão e quatro dedos dobrados. `f` desenha cada parte no material da peça
function mao(x: Ctx, f: (p: P, k: number) => void, junta: (a: number, b: number, i: number) => void, punho: () => void) {
  x.save(), x.translate(200, 196), x.rotate(0.42), x.translate(-200, -196);
  f("M118 196 C84 186 66 152 78 120 C92 108 112 114 118 134 C124 154 138 166 152 176 Z", 0.1);
  for (let i = 0; i < 4; i++) { const a = 136 + i * 36, t = [58, 40, 44, 66][i]; f(`M${a - 16} 156 L${a - 15} ${t + 20} Q${a} ${t - 6} ${a + 15} ${t + 20} L${a + 17} 156 Z`, 0.04 * i); junta(a, t + 44, i), junta(a, t + 78, i); }
  f("M118 150 C160 132 224 132 266 152 C272 186 264 214 250 236 L132 236 C118 212 112 184 118 150 Z", 0); punho(), x.restore();
}
const MAO: Record<Mat, Desenho> = {
  placas({ x, a, b, c, g, j, tem }) {
    mao(x, (p, k) => chapa(x, p, mix(a, "#000000", k), { x0: 90, y0: 30, x1: 280, y1: 250, linha: 7 }), (p, q) => risco(x, `M${p - 15} ${q} Q${p} ${q + 9} ${p + 15} ${q}`, 5), () => {
      for (let i = 0; i < 4; i++) bola(x, 137 + i * 36, 158 - Math.sin((i / 3) * 3.1) * 7, 11, j.t > 1 ? c : luz(a, 0.1)), tem("espinho") && ponta(x, 137 + i * 36, 154, -Math.PI / 2, 32, 9, luz(a, 0.3), 0);
      const p = "M122 228 Q192 246 262 228 L302 336 Q192 380 82 336 Z"; chapa(x, p, mix(a, "#ffffff", 0.04), { x0: 90, y0: 220, x1: 290, y1: 370 }), tem("ferrugem") && ferrugem(x, p), friso(x, "M122 232 Q192 250 262 232", c, 12), friso(x, "M84 332 Q192 376 300 332", c, j.t > 0 ? 14 : 8), risco(x, "M192 248 V352", 5), pontos(x, [[134, 262], [250, 262], [112, 318], [272, 318]], luz(c, 0.15), 6);
      if (tem("gema")) gema(x, 192, 192, 18, g, c); else if (j.v === 2) friso(x, "M150 200 L192 172 L234 200", c, 8); if (tem("asa") || tem("coroa")) espelha(x, () => asa(x, 104, 300, -1, luz(c, 0.3), 0.5)); if (tem("chifre")) espelha(x, () => ponta(x, 96, 312, 2.7, 56, 14, OSSO, 0.4)); if (tem("corrente")) corrente(x, linhaDe(9, (u) => [112 + u * 160, 288 + Math.sin(u * 3.14) * 14]), "#9aa2ac"); if (tem("pluma")) pano(x, "M96 338 Q192 378 288 338 L292 362 Q192 400 92 362 Z", b);
    });
  },
  couro({ x, a, b, c, g, j, tem }) {
    mao(x, (p, k) => couro(x, p, mix(a, "#000000", k), 7), (p, q, i) => i !== 9 && risco(x, `M${p - 13} ${q} Q${p} ${q + 7} ${p + 13} ${q}`, 3.5, 0.55), () => {
      couro(x, "M142 160 Q192 146 246 162 L236 222 L148 222 Z", mix(a, b, 0.45), 5), costura(x, "M152 168 Q192 156 236 170 L228 214 L156 214 Z", luz(a, 0.6)); tem("espinho") && pontos(x, [[150, 158], [178, 152], [208, 152], [236, 158]], c, 8);
      couro(x, "M126 230 Q192 244 258 230 L292 336 Q192 368 92 336 Z", mix(a, "#ffffff", 0.05)), couro(x, "M92 316 Q192 350 292 316 L300 350 Q192 388 84 350 Z", j.v ? b : mix(a, "#000000", 0.25)), costura(x, "M94 338 Q192 372 290 338", luz(a, 0.6));
      for (const y of j.t ? [256, 292] : [262]) friso(x, `M${120 - (y - 240) * 0.3} ${y} Q192 ${y + 18} ${264 + (y - 240) * 0.3} ${y}`, mix("#4a2c18", b, 0.2), 17), fivela(x, 214, y + 13, 14, 13, c);
      if (tem("gema")) gema(x, 192, 190, 14, g, c); if (tem("pena")) pluma(x, 252, 256, 0.6, 92, 14, luz(b, 0.35)); if (tem("folha")) folha(x, 252, 258, 0.4, 62, "#6f9a48"); if (tem("dente") || tem("chifre")) for (let i = -2; i <= 2; i++) ponta(x, 192 + i * 34, 344 + (2 - Math.abs(i)) * 5, Math.PI / 2, 32, 8, OSSO, 0); if (tem("corrente")) corrente(x, linhaDe(8, (u) => [120 + u * 140, 316 + Math.sin(u * 3.14) * 14]), "#9aa2ac");
    });
  },
  pele({ x, a, b, c, g, j, tem }) {
    const k0 = mix(b, "#5a3a22", 0.5); mao(x, (p, k) => couro(x, p, mix(k0, "#000000", k), 7), (p, q) => risco(x, `M${p - 13} ${q} Q${p} ${q + 7} ${p + 13} ${q}`, 3.5, 0.55), () => {
      if (tem("dente") || tem("espinho") || j.v === 1) for (let i = 0; i < 4; i++) ponta(x, 137 + i * 36, 158, -Math.PI / 2, 46, 10, OSSO, 0.05); friso(x, "M118 176 Q192 192 268 176", mix("#3a2214", b, 0.25), 17), friso(x, "M122 206 Q192 222 262 206", mix("#3a2214", b, 0.25), 17);
      couro(x, "M126 230 Q192 244 258 230 L288 320 Q192 350 96 320 Z", k0); for (const y of [330, 290, 252]) pelo(x, linhaDe(9, (u) => [96 + (y < 270 ? 16 : 0) + u * (192 - (y < 270 ? 32 : 0)), y + Math.sin(u * 3.14) * 14]), mix(a, "#fff2dc", y < 270 ? 0.2 : 0.05), 27, Math.PI / 2, 6);
      if (tem("gema")) gema(x, 192, 192, 16, g, c); else bola(x, 192, 192, 14, c); if (tem("pena")) pluma(x, 250, 270, 0.7, 100, 15, luz(b, 0.3)); if (tem("folha")) folha(x, 246, 262, 0.5, 64, "#6f9a48"); if (tem("chifre")) espelha(x, () => ponta(x, 104, 290, 2.7, 64, 15, OSSO, 0.4)); if (tem("corrente")) corrente(x, linhaDe(9, (u) => [112 + u * 160, 258 + Math.sin(u * 3.14) * 14]), "#9aa2ac");
    });
  },
  tecido({ x, a, b, c, g, j, tem }) {
    mao(x, (p, k) => pano(x, p, mix(j.v ? b : a, "#000000", k), [], 7), (p, q) => risco(x, `M${p - 12} ${q} Q${p} ${q + 6} ${p + 12} ${q}`, 3, 0.4), () => {
      espelha(x, () => friso(x, "M160 226 C166 196 176 176 192 160", c, 5)); pano(x, "M124 228 Q192 244 260 228 L318 344 Q192 396 66 344 Z", a, ["M150 244 L128 356", "M192 248 V372", "M234 244 L258 356"]), pano(x, "M120 222 Q192 240 264 222 L268 250 Q192 270 116 250 Z", b, [], 6);
      friso(x, "M68 340 Q192 392 316 340", c, j.t > 0 ? 15 : 9), j.t > 1 && friso(x, "M84 312 Q192 356 300 312", c, 5), pontos(x, [[134, 240], [250, 240]], c, 5); tem("gema") ? gema(x, 192, 190, 16, g, c) : j.t && bola(x, 192, 250, 9, c);
      if (tem("pena")) pluma(x, 254, 250, 0.5, 96, 14, luz(b, 0.4)); if (tem("folha")) folha(x, 252, 246, 0.3, 58, "#6f9a48"); if (tem("asa") || tem("coroa")) espelha(x, () => asa(x, 116, 256, -1, luz(c, 0.3), 0.45)); if (tem("espinho") || tem("chifre")) for (let i = -1; i <= 1; i++) ponta(x, 192 + i * 62, 352 - Math.abs(i) * 10, Math.PI / 2, 34, 9, tem("chifre") ? OSSO : c, 0); if (tem("corrente")) corrente(x, linhaDe(9, (u) => [104 + u * 176, 290 + Math.sin(u * 3.14) * 18]), "#9aa2ac");
    });
  },
};
const PERNA: Record<Mat, Desenho> = {
  placas({ x, a, b, c, g, j, tem }) {
    pano(x, "M96 46 H288 L306 170 L208 176 L192 130 L176 176 L78 170 Z", mix(b, "#2a2028", 0.25), ["M150 70 L140 160", "M234 70 L244 160"]);
    espelha(x, () => {
      chapa(x, "M92 74 C74 116 72 160 80 206 Q126 226 172 200 C180 156 182 112 176 84 Q132 96 92 74 Z", a, { x0: 60, y0: 60, x1: 200, y1: 230 }), risco(x, "M130 92 C122 130 122 170 128 208", 4.5);
      chapa(x, "M88 252 C84 294 92 330 104 366 Q132 380 158 366 C168 330 172 294 168 252 Z", a, { x0: 70, y0: 240, x1: 190, y1: 390 }), risco(x, "M128 262 V370", 5);
      if (j.v) chapa(x, "M66 226 C48 214 44 240 60 262 C74 258 82 250 88 244 Z", c, { x0: 40, y0: 210, x1: 90, y1: 270, linha: 6 });
      chapa(x, "M78 210 C96 190 158 190 174 208 C182 234 174 256 160 264 Q128 278 94 264 C78 254 72 234 78 210 Z", j.t > 1 ? mix(a, c, 0.45) : mix(a, "#ffffff", 0.1), { x0: 70, y0: 190, x1: 190, y1: 280 });
      tem("espinho") ? ponta(x, 126, 236, 2.5, 46, 15, luz(a, 0.3), 0.1) : tem("gema") ? gema(x, 126, 234, 13, g, c) : bola(x, 126, 234, 11, c), j.t && friso(x, "M82 202 Q126 222 172 196", c, 8), friso(x, "M104 362 Q132 376 158 362", c, 8), pontos(x, [[92, 268], [162, 268], [98, 96], [166, 100]], luz(c, 0.15), 5);
    });
    friso(x, "M92 56 H292", "#6a3e22", 27), fivela(x, 192, 56, 22, 17, c); if (tem("corrente")) corrente(x, linhaDe(9, (u) => [206 + u * 84, 76 + Math.sin(u * 3.14) * 46]), "#9aa2ac"); if (tem("pluma") || tem("asa")) pano(x, "M166 72 H218 L224 186 L192 212 L160 186 Z", b, ["M192 84 V200"], 7), friso(x, "M160 184 L192 210 L224 184", c, 6);
  },
  couro({ x, a, b, c, g, j, tem }) {
    couro(x, "M88 48 H296 L318 352 L210 360 L192 168 L174 360 L66 352 Z", a); espelha(x, () => { risco(x, "M170 172 C156 226 152 290 154 350", 4, 0.5), costura(x, "M96 90 C86 180 82 260 82 340", luz(a, 0.55)), couro(x, "M84 196 L166 200 L162 270 Q122 288 78 266 Z", j.v ? mix(a, b, 0.5) : mix(a, "#000000", 0.28), 7), costura(x, "M96 208 L154 212 L150 258 Q122 270 90 256 Z", luz(a, 0.6)); if (j.t) friso(x, "M80 304 Q120 318 158 308", mix("#4a2c18", b, 0.2), 15), fivela(x, 120, 312, 12, 12, c); if (j.v === 1) friso(x, "M90 132 L170 142", mix("#4a2c18", b, 0.2), 15), fivela(x, 126, 137, 12, 12, c); if (tem("espinho")) pontos(x, [[104, 222], [140, 224], [102, 248], [138, 250]], c, 6); if (tem("dente") || tem("chifre")) for (let i = 0; i < 3; i++) ponta(x, 98 + i * 26, 270, Math.PI / 2, 32, 8, OSSO, 0); });
    risco(x, "M192 72 V168", 5), friso(x, "M86 60 H298", mix("#4a2c18", b, 0.2), 28), fivela(x, 192, 60, 23, 18, c), couro(x, "M232 72 L282 72 L286 122 Q258 136 232 122 Z", mix(a, "#000000", 0.25)), couro(x, "M230 70 L284 70 L280 96 Q256 106 234 96 Z", mix(a, "#ffffff", 0.05), 6), tem("gema") ? gema(x, 257, 98, 9, g, c) : bola(x, 257, 98, 6, c);
    if (tem("pena")) pluma(x, 110, 78, 1.8, 104, 15, luz(b, 0.35)); if (tem("folha")) folha(x, 112, 78, 1.6, 68, "#6f9a48"), folha(x, 118, 76, 1.0, 56, "#8ab85a"); if (tem("corrente")) corrente(x, linhaDe(9, (u) => [98 + u * 84, 82 + Math.sin(u * 3.14) * 46]), "#9aa2ac");
  },
  pele({ x, a, b, c, g, j, tem }) {
    const k0 = mix(b, "#5a3a22", 0.5); couro(x, "M90 48 H294 L312 352 L212 360 L192 176 L172 360 L72 352 Z", k0); espelha(x, () => { for (let i = 0; i < 4; i++) friso(x, `M${80 - i * 1} ${238 + i * 30} L162 ${254 + i * 30}`, mix("#3a2214", b, 0.25), 10), friso(x, `M162 ${238 + i * 30} L${80 - i} ${254 + i * 30}`, mix("#3a2214", b, 0.25), 10); pelo(x, linhaDe(7, (u) => [76 + u * 90, 346 + Math.sin(u * 3) * 5]), a, 21, Math.PI / 2, 5); if (tem("dente") || tem("espinho")) ponta(x, 122, 222, 2.6, 46, 15, OSSO, 0.2); });
    for (let k = 0; k < 3; k++) pelo(x, linhaDe(12, (u) => [88 + u * 212, 170 - k * 38 + Math.abs(Math.sin(u * Math.PI * 2)) * 16]), mix(a, "#fff2dc", k * 0.1), 34, Math.PI / 2, 6);
    friso(x, "M90 58 H294", mix("#3a2214", b, 0.25), 29), tem("gema") ? gema(x, 192, 60, 19, g, c) : bola(x, 192, 60, 21, c), pontos(x, [[122, 58], [152, 58], [232, 58], [262, 58]], c, 6); if (tem("pena")) pluma(x, 252, 76, 1.4, 110, 16, luz(b, 0.3)); if (tem("chifre") || j.v === 1) for (let i = -2; i <= 2; i++) i && ponta(x, 192 + i * 38, 78, Math.PI / 2, 40, 9, OSSO, 0); if (tem("folha")) folha(x, 128, 74, 1.3, 66, "#6f9a48"); if (tem("corrente")) corrente(x, linhaDe(9, (u) => [208 + u * 84, 80 + Math.sin(u * 3.14) * 42]), "#9aa2ac");
  },
  tecido({ x, a, b, c, g, j, tem }) {
    if (j.v === 1) pano(x, "M98 48 H286 C296 130 326 250 340 344 Q266 376 192 366 Q118 376 44 344 C58 250 88 130 98 48 Z", a, ["M132 74 C118 170 100 270 88 352", "M172 74 C166 180 156 280 146 366", "M222 74 C230 180 240 280 250 362", "M256 74 C272 170 288 270 300 350"]), friso(x, "M46 340 Q118 372 192 362 Q266 372 338 340", c, j.t > 1 ? 15 : 9);
    else pano(x, "M94 48 H290 C304 150 322 250 316 344 C286 372 238 368 214 346 L192 180 L170 346 C146 368 98 372 68 344 C62 250 80 150 94 48 Z", a, ["M126 80 C112 170 104 260 108 350", "M154 90 C148 180 142 260 146 344", "M256 80 C272 170 280 260 276 350", "M230 90 C236 180 242 260 238 344"]), espelha(x, () => (pano(x, "M66 326 C100 352 146 350 172 328 L170 358 C142 378 98 380 70 356 Z", b, [], 7), friso(x, "M68 326 C100 350 146 348 172 328", c, 7)));
    pano(x, "M160 62 H224 L230 230 L192 262 L154 230 Z", b, ["M192 78 V244"], 7), friso(x, "M160 66 L154 230 L192 260 L230 230 L224 66", c, 8); if (j.t > 0) for (let i = 0; i < 3; i++) (x.fillStyle = luz(c, 0.25)), x.beginPath(), x.moveTo(192, 120 + i * 34), x.lineTo(204, 134 + i * 34), x.lineTo(192, 148 + i * 34), x.lineTo(180, 134 + i * 34), x.fill();
    friso(x, "M92 60 Q192 78 292 60", j.v === 2 ? c : mix(b, "#20101c", 0.35), 27), friso(x, "M238 76 L250 156", c, 8), friso(x, "M252 74 L272 146", som(c, 0.15), 8), bola(x, 251, 162, 9, c), bola(x, 273, 152, 9, c); tem("gema") ? gema(x, 192, 72, 17, g, c) : bola(x, 192, 72, 13, c);
    if (tem("pena")) pluma(x, 116, 78, 1.75, 100, 14, luz(b, 0.4)); if (tem("folha")) folha(x, 118, 76, 1.4, 62, "#6f9a48"); if (tem("corrente")) corrente(x, linhaDe(9, (u) => [102 + u * 84, 84 + Math.sin(u * 3.14) * 42]), "#9aa2ac"); if (tem("espinho") || tem("chifre") || tem("coroa")) for (const q of [-1, 1]) ponta(x, 192 + q * 44, 78, Math.PI / 2, 36, 9, tem("espinho") ? c : OSSO, 0);
  },
};
// par de botas de perfil: a de trás mais escura
function botas(x: Ctx, f: (tras: boolean) => void) { x.save(), x.translate(-34, -26), f(true), x.restore(), x.save(), x.translate(52, 12), f(false), x.restore(); }
const CANO = "M104 60 C100 130 104 190 98 240 C92 268 88 292 90 320 L300 322 C312 292 292 266 256 256 C222 246 206 226 204 196 C202 150 208 104 212 62 Q158 80 104 60 Z", SOLA = "M86 314 L302 316 C306 330 304 340 300 344 L196 344 L186 334 L160 334 L156 348 L90 348 Q82 330 86 314 Z";
const PE: Record<Mat, Desenho> = {
  placas({ x, a, b, c, g, j, tem }) {
    botas(x, (tras) => {
      const k = tras ? mix(a, "#000000", 0.3) : a, m = tras ? som(c, 0.3) : c; chapa(x, SOLA, "#4a3a34"), chapa(x, CANO, k), tem("ferrugem") && ferrugem(x, CANO);
      for (let i = 0; i < 4; i++) risco(x, `M${212 + i * 20} ${250 + i * 5} C${204 + i * 20} ${276 + i * 3} ${206 + i * 20} ${300} ${214 + i * 20} 318`, 5); chapa(x, "M98 206 C120 188 176 188 206 204 C214 232 206 250 196 256 Q146 272 100 254 Z", mix(k, "#ffffff", 0.08), { x0: 90, y0: 190, x1: 220, y1: 270, linha: 7 }), risco(x, "M160 74 C158 120 156 160 156 196", 5);
      if (tem("asa")) asa(x, 112, 176, -1, luz(m, 0.3), 0.6); if (tem("espinho") || tem("chifre")) ponta(x, 108, 230, Math.PI + 0.2, 50, 13, tem("chifre") ? OSSO : luz(k, 0.2), 0.3); chapa(x, "M92 46 Q158 74 224 46 L218 96 Q158 122 98 96 Z", j.t > 1 ? mix(k, m, 0.35) : mix(k, "#ffffff", 0.06), { x0: 90, y0: 40, x1: 230, y1: 120 }), friso(x, "M98 94 Q158 120 218 94", m, 9), pontos(x, [[112, 78], [204, 78], [112, 236], [194, 236]], luz(m, 0.15), 5.5);
      if (tem("gema") || tem("coroa")) gema(x, 154, 226, 13, g, m); else j.t && bola(x, 154, 228, 10, m); if (tem("corrente")) corrente(x, linhaDe(7, (u) => [108 + u * 92, 146 + Math.sin(u * 3.14) * 18]), "#9aa2ac"); if (tem("pluma")) pluma(x, 104, 78, 2.5, 60, 13, b);
    });
  },
  couro({ x, a, b, c, g, j, tem }) {
    botas(x, (tras) => {
      const k = tras ? mix(a, "#000000", 0.3) : a, m = tras ? som(c, 0.3) : c; couro(x, SOLA, "#3a241a"), couro(x, CANO, k), couro(x, "M236 252 C278 258 306 284 302 318 L236 318 C224 296 224 272 236 252 Z", mix(k, "#000000", 0.22), 6), costura(x, "M232 258 C222 276 222 298 232 314", luz(k, 0.6)), costura(x, "M116 110 C112 170 116 210 106 256", luz(k, 0.55));
      for (const y of j.t ? [168, 216, 262] : [232]) friso(x, `M${y > 240 ? 96 : 102} ${y} Q150 ${y + 14} ${y > 240 ? 236 : 204} ${y - 2}`, mix("#40240f", b, 0.2), 15), fivela(x, 152, y + 7, 12, 12, m); couro(x, "M86 48 Q158 76 230 48 L222 110 Q190 128 158 116 Q124 130 92 110 Z", j.v ? mix(b, "#000000", tras ? 0.3 : 0) : mix(k, "#ffffff", 0.1)), costura(x, "M100 100 Q126 116 158 104 Q188 116 214 100", luz(k, 0.6));
      if (tem("gema")) gema(x, 158, 82, 11, g, m); if (tem("pena")) pluma(x, 104, 92, 2.6, 78, 13, luz(b, 0.3)); if (tem("folha")) folha(x, 108, 90, 2.7, 54, "#6f9a48"); if (tem("espinho")) pontos(x, [[256, 276], [276, 288], [288, 304]], m, 6); if (tem("dente") || tem("chifre")) for (let i = 0; i < 4; i++) ponta(x, 108 + i * 32, 116, Math.PI / 2, 28, 7, OSSO, 0); if (tem("corrente")) corrente(x, linhaDe(7, (u) => [108 + u * 92, 140 + Math.sin(u * 3.14) * 16]), "#9aa2ac");
    });
  },
  pele({ x, a, b, c, g, j, tem }) {
    const k0 = mix(b, "#5a3a22", 0.5); botas(x, (tras) => {
      const k = tras ? mix(k0, "#000000", 0.3) : k0, m = tras ? som(c, 0.3) : c, p = tras ? som(a, 0.32) : a; couro(x, SOLA, "#3a241a"), couro(x, CANO, k), costura(x, "M230 260 C220 278 222 298 232 314", luz(k, 0.6)); for (let i = 0; i < 4; i++) friso(x, `M102 ${142 + i * 30} L204 ${158 + i * 30}`, mix("#3a2214", b, 0.2), 9), friso(x, `M204 ${142 + i * 30} L102 ${158 + i * 30}`, mix("#3a2214", b, 0.2), 9);
      if (tem("dente") || tem("espinho") || j.v === 1) for (let i = 0; i < 3; i++) ponta(x, 262 + i * 15, 306 - (2 - i) * 13, 0.15, 36, 8, OSSO, -0.15); for (let q = 0; q < 2; q++) pelo(x, linhaDe(8, (u) => [92 + u * 132, 108 - q * 38 + Math.sin(u * 3.14) * 12]), mix(p, "#fff2dc", 0.05 + q * 0.12), 29, Math.PI / 2, 6); pelo(x, linhaDe(8, (u) => [92 + u * 150, 262 + u * 6]), p, 20, Math.PI / 2, 4);
      if (tem("gema")) gema(x, 152, 196, 12, g, m); else bola(x, 152, 198, 10, m); if (tem("pena")) pluma(x, 104, 110, 2.4, 80, 13, luz(b, 0.3)); if (tem("folha")) folha(x, 106, 112, 2.6, 54, "#6f9a48"); if (tem("chifre")) ponta(x, 104, 98, -2.6, 58, 14, OSSO, 0.4); if (tem("corrente")) corrente(x, linhaDe(7, (u) => [108 + u * 92, 172 + Math.sin(u * 3.14) * 14]), "#9aa2ac");
    });
  },
  tecido({ x, a, b, c, g, j, tem }) {
    const cano = j.v === 1 ? "M104 60 C100 130 104 190 98 240 C92 268 88 292 90 320 L262 322 C292 322 326 304 332 262 C308 276 282 268 256 256 C222 246 206 226 204 196 C202 150 208 104 212 62 Q158 80 104 60 Z" : CANO; botas(x, (tras) => {
      const k = tras ? mix(a, "#000000", 0.3) : a, m = tras ? som(c, 0.3) : c; couro(x, j.v === 1 ? "M86 314 L262 316 C280 316 296 310 306 302 C304 326 290 340 270 344 L90 346 Q82 330 86 314 Z" : SOLA, "#3a2430"), pano(x, cano, k, ["M126 110 C122 170 126 220 116 300", "M188 90 C182 150 184 210 204 250", "M150 262 C190 272 220 284 240 306"]);
      friso(x, "M96 236 C130 256 170 254 204 206", m, 8), j.t > 1 && friso(x, "M112 300 C170 306 220 300 270 280", m, 6), pano(x, "M88 46 Q158 76 228 46 L222 104 L190 92 L158 120 L126 92 L94 104 Z", tras ? mix(b, "#000000", 0.3) : b, [], 8), friso(x, "M94 104 L126 92 L158 120 L190 92 L222 104", m, 7); j.v === 1 && bola(x, 332, 258, 11, m); tem("gema") ? gema(x, 158, 240, 12, g, m) : bola(x, 158, 244, 9, m);
      if (tem("asa") || tem("coroa")) asa(x, 112, 214, -1, luz(m, 0.3), 0.6); if (tem("pena")) pluma(x, 104, 90, 2.6, 76, 12, luz(b, 0.4)); if (tem("folha")) folha(x, 106, 92, 2.6, 52, "#6f9a48"); if (tem("espinho") || tem("chifre")) ponta(x, 104, 232, Math.PI + 0.2, 46, 11, tem("chifre") ? OSSO : m, 0.4); if (tem("corrente")) corrente(x, linhaDe(7, (u) => [108 + u * 92, 156 + Math.sin(u * 3.14) * 16]), "#9aa2ac");
    });
  },
};
const PECAS: Record<string, Record<Mat, Desenho>> = { head: CABECA, chest: PEITO, shoulders: OMBRO, hands: MAO, legs: PERNA, feet: PE };
const GEMAS = ["#e0304a", "#3a8cf0", "#38c070", "#b058f0", "#f0a030", "#30c8d0"];
export function ilustra(x: Ctx, id: string, slot: string, p: Paleta) {
  const j = jeito(id), n = [...id].reduce((s, q) => (s * 33 + q.charCodeAt(0)) >>> 0, 11); R = new Rng(n % 9973);
  // a gema contrasta com a cor da peça
  const [r, , b] = rgb(p.a), g = GEMAS[(n % 3) * 2 + (r > b ? 1 : 0)];
  const desenha = (q = p) => (R = new Rng(n % 9973), PECAS[slot][materialDe(id)]({ x, ...q, g, j, tem: (e) => j.o.split(" ").includes(e) }));
  x.save(), x.translate(192, 192), x.scale(0.94, 0.94), x.translate(-192, -192);
  if (slot !== "shoulders") desenha();
  else {
    // ombreiras em par, uma de cada lado: sozinha ela parece elmo
    const s2 = 0.6; x.save(), x.translate(396, 14), x.rotate(0.16), x.scale(-s2, s2), desenha({ a: mix(p.a, "#000000", 0.2), b: mix(p.b, "#000000", 0.2), c: mix(p.c, "#000000", 0.14) }), x.restore();
    x.save(), x.translate(-10, 112), x.rotate(-0.12), x.scale(s2 * 1.14, s2 * 1.14), desenha(), x.restore();
  }
  x.restore();
}

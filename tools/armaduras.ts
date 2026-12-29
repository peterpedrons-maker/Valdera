// ARTE DE ARMADURA pros ícones. Não é foto da peça que veste o boneco (essa é redonda de propósito, pra ler de longe, e de perto parece massinha):
// é ilustração. Cada peça é desenhada em camadas (chapa, couro, pele ou pano), com a paleta do item e os enfeites do conjunto. Só o item, nunca um corpo.
import { Rng } from "../src/sim/rng";
type Ctx = CanvasRenderingContext2D;
export type Mat = "placas" | "couro" | "pele" | "tecido";
export interface Paleta { a: string; b: string; c: string }
interface Jeito { v: number; t: number; o: string }
// v: forma da peça · t: quão trabalhada · o: enfeites
const JEITO: Record<string, Jeito> = {
  enferrujado: { v: 0, t: 0, o: "ferrugem" }, bronze: { v: 0, t: 1, o: "" }, ferro: { v: 1, t: 1, o: "" }, aco: { v: 1, t: 2, o: "pluma" }, temperado: { v: 2, t: 3, o: "gema" }, damasco: { v: 2, t: 3, o: "gema coroa asa" }, saqueador: { v: 1, t: 2, o: "corrente gema" }, alcateia: { v: 0, t: 3, o: "dente pena" },
  "10": { v: 0, t: 0, o: "" }, "20": { v: 1, t: 1, o: "dente" }, "30": { v: 2, t: 2, o: "gema" }, "40": { v: 1, t: 3, o: "gema espinho" }, "50": { v: 2, t: 3, o: "gema pena" },
  lenhador: { v: 0, t: 1, o: "folha" }, batedor: { v: 1, t: 1, o: "pena" }, milicia: { v: 1, t: 1, o: "pluma" }, caminhante: { v: 0, t: 1, o: "folha" }, carcereiro: { v: 1, t: 2, o: "corrente" },
  forasteiro: { v: 2, t: 1, o: "pena" }, vigia: { v: 2, t: 2, o: "asa" }, cacada: { v: 0, t: 2, o: "chifre dente" }, desertor: { v: 2, t: 2, o: "espinho" }, aprendiz: { v: 0, t: 1, o: "" },
  oficial: { v: 1, t: 2, o: "pluma gema" }, mestre: { v: 2, t: 3, o: "gema asa" }, obraprima: { v: 1, t: 3, o: "gema chifre coroa" },
};
export const jeitoDe = (id: string) => jeito(id);
const jeito = (id: string): Jeito => { const n = id.replace(/^[a-z]+-/, ""), f = /^(couro|pele|tecido)(\d+)$/.exec(n); return JEITO[f ? f[2] : n.replace(/-(placas|couro|pele|tecido)$/, "")] ?? { v: 0, t: 1, o: "" }; };
export const materialDe = (id: string): Mat => (/-?(couro)(\d+)?$/.test(id) ? "couro" : /-?(pele)(\d+)?$/.test(id) ? "pele" : /-?(tecido)(\d+)?$/.test(id) ? "tecido" : "placas");

// ---------------------------------------------------------------- cor
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (v: number[]) => "#" + v.map((q) => Math.max(0, Math.min(255, Math.round(q))).toString(16).padStart(2, "0")).join("");
export const mix = (a: string, b: string, k: number) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => v + (q[i] - v) * k)); };
export const luz = (c: string, k: number) => mix(c, "#fff3d6", k);
export const som = (c: string, k: number) => mix(c, "#0f0b1c", k);
const OSSO = "#e6d8b4";

// ---------------------------------------------------------------- relevo
// Cada camada vira uma chapa de verdade: a distância até a beira dá a altura (chanfro na quina, barriga no meio), a altura dá a inclinação, e a
// inclinação dá a luz. Sem traço preto: quem separa uma peça da outra é a sombra que ela faz na de baixo.
type P = Path2D | string;
const path = (p: P) => (typeof p === "string" ? new Path2D(p) : p);
let R = new Rng(1);
const T = 384, dentro = (x: Ctx, p: P, f: () => void) => { x.save(), x.clip(path(p)), f(), x.restore(); };
const tela = () => { const c = document.createElement("canvas"); c.width = c.height = T; return [c, c.getContext("2d", { willReadFrequently: true })!] as const; };
const RUIDO = (() => { const r = new Rng(77), g = Float32Array.from({ length: 64 * 64 }, () => r.range(-1, 1)); return (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (m: number, n: number) => g[((n & 63) << 6) | (m & 63)]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; })();
export type Tipo = "metal" | "ouro" | "couro" | "pano" | "osso" | "joia";
interface Feito { chanfro: number; barriga: number; grao: number; passo: number }
const FEITO: Record<Tipo, Feito> = { metal: { chanfro: 9, barriga: 27, grao: 0.2, passo: 21 }, ouro: { chanfro: 5, barriga: 4, grao: 0.15, passo: 9 }, couro: { chanfro: 8, barriga: 22, grao: 0.62, passo: 3.4 }, pano: { chanfro: 7, barriga: 18, grao: 0.35, passo: 2.6 }, osso: { chanfro: 4, barriga: 16, grao: 0.4, passo: 6 }, joia: { chanfro: 7, barriga: 30, grao: 0, passo: 9 } };
// o que o metal reflete, de baixo (0) pra cima (1): chão morno, horizonte escuro, céu claro
const reflexo = (t: number) => { const P0 = [[0, 0.5], [0.24, 0.62], [0.42, 0.2], [0.5, 0.16], [0.6, 0.55], [0.72, 1.05], [0.84, 1.5], [1, 0.95]]; for (let i = 1; i < P0.length; i++) if (t <= P0[i][0]) { const u = (t - P0[i - 1][0]) / (P0[i][0] - P0[i - 1][0]); return P0[i - 1][1] + (P0[i][1] - P0[i - 1][1]) * u * u * (3 - 2 * u); } return 0.95; };
export function relevo(x: Ctx, desenha: (y: Ctx) => void, cor: string, tipo: Tipo, sulcos: string[] = [], o: Partial<Feito> = {}) {
  const f = { ...FEITO[tipo], ...o }, [mc, m] = tela(), t = x.getTransform();
  m.setTransform(t), (m.fillStyle = m.strokeStyle = "#fff"), desenha(m), m.setTransform(1, 0, 0, 1, 0, 0);
  const M = m.getImageData(0, 0, T, T).data, D = new Float32Array(T * T), H = new Float32Array(T * T);
  // distância até a beira (duas passadas)
  for (let i = 0; i < D.length; i++) D[i] = M[i * 4 + 3] > 127 ? 1e4 : 0;
  for (let j = 1; j < T; j++) for (let i = 1; i < T - 1; i++) { const k = j * T + i; if (D[k]) D[k] = Math.min(D[k], D[k - 1] + 1, D[k - T] + 1, D[k - T - 1] + 1.414, D[k - T + 1] + 1.414); }
  let mx = 1; for (let j = T - 2; j >= 0; j--) for (let i = T - 2; i > 0; i--) { const k = j * T + i; if (D[k]) (D[k] = Math.min(D[k], D[k + 1] + 1, D[k + T] + 1, D[k + T + 1] + 1.414, D[k + T - 1] + 1.414)), D[k] < 1e3 && D[k] > mx && (mx = D[k]); }
  for (let i = 0; i < D.length; i++) if (D[i]) { const u = 1 - Math.min(1, D[i] / f.chanfro), v = 1 - Math.min(1, D[i] / mx); H[i] = f.chanfro * 0.62 * Math.sqrt(1 - u * u) + f.barriga * Math.min(1, mx / 46) * Math.sqrt(1 - v * v); }
  // vinco de pano, gravação no metal: rebaixa
  if (sulcos.length) { const [, y] = tela(); y.setTransform(t), (y.lineCap = "round"), (y.strokeStyle = "#fff"); for (const [w, b, al] of tipo === "pano" ? [[24, 7, 0.55], [8, 2.5, 0.6]] : [[5, 1.2, 0.9]]) (y.lineWidth = w), (y.filter = `blur(${b}px)`), (y.globalAlpha = al), sulcos.forEach((q) => y.stroke(new Path2D(q))); const S = y.getImageData(0, 0, T, T).data, k = tipo === "pano" ? 15 : 5; for (let i = 0; i < H.length; i++) H[i] -= (S[i * 4 + 3] / 255) * k; }
  // a crista do meio some num borrão; a quina fica
  const borra = (r: number) => { const B = new Float32Array(T * T); for (const [dx, dy] of [[1, T], [T, 1]]) { for (let j = 0; j < T; j++) { let q = 0; const at = (i: number) => Math.max(0, Math.min(T - 1, i)) * dx + j * dy; for (let i = -r; i <= r; i++) q += H[at(i)]; for (let i = 0; i < T; i++) (B[i * dx + j * dy] = q / (2 * r + 1)), (q += H[at(i + r + 1)] - H[at(i - r)]); } H.set(B); } };
  borra(tipo === "ouro" ? 1 : 2), borra(1);
  const [oc, y] = tela(), im = y.createImageData(T, T), q = im.data, [cr, cg, cb] = rgb(cor), n0 = R.range(0, 60), met = tipo === "metal" || tipo === "ouro";
  for (let j = 1; j < T - 1; j++) for (let i = 1; i < T - 1; i++) {
    const k = j * T + i, a = M[k * 4 + 3]; if (!a) continue;
    const g = f.grao, e = (p: number, r: number) => RUIDO(p / f.passo + n0, r / f.passo) * g;
    let nx = -(H[k + 1] - H[k - 1]) * 0.5 - (e(i + 1, j) - e(i - 1, j)), ny = -(H[k + T] - H[k - T]) * 0.5 - (e(i, j + 1) - e(i, j - 1)), nz = 1; const l = Math.hypot(nx, ny, nz); (nx /= l), (ny /= l), (nz /= l);
    const dif = Math.max(0, nx * -0.46 + ny * -0.6 + nz * 0.65), contra = Math.max(0, nx * 0.62 + ny * 0.52 + nz * 0.1), hs = Math.max(0, nx * -0.27 + ny * -0.36 + nz * 0.89);
    // sombra geral de cima pra baixo: a peça tem um lado da luz e um lado do chão
    const alto = 1.3 - 0.42 * (j / T) - 0.14 * (i / T); let v: number, br: number;
    if (met) { const r = 0.5 - (2 * nz * ny) * 0.5; (v = (0.3 * dif + 0.2 + 0.72 * reflexo(Math.max(0, Math.min(1, r - nx * 0.16)))) * alto), (br = Math.pow(hs, 46) * (tipo === "ouro" ? 0.75 : 0.62) + Math.pow(hs, 9) * 0.12); }
    else if (tipo === "couro") (v = (0.24 + 1.0 * dif) * alto), (br = Math.pow(hs, 22) * 0.24);
    else if (tipo === "joia") (v = 0.42 + 0.62 * dif + 0.75 * contra), (br = Math.pow(hs, 60) * 0.95 + Math.pow(hs, 12) * 0.16); // vidro e pedra: a luz atravessa e acende do outro lado
    else if (tipo === "osso") (v = (0.38 + 0.86 * dif) * alto), (br = Math.pow(hs, 30) * 0.3);
    else (v = (0.3 + 0.95 * dif) * alto), (br = Math.pow(hs, 6) * 0.05);
    const s = (c: number, quente: number, frio: number) => { const base = c * v; const esc = Math.max(0, 0.42 - v); return base + 255 * br * quente + contra * frio * (met ? 0.5 : 0.26) + esc * frio * 0.12; };
    (q[k * 4] = s(cr, 1, 74)), (q[k * 4 + 1] = s(cg, 0.94, 96)), (q[k * 4 + 2] = s(cb, 0.8, 150)), (q[k * 4 + 3] = a);
  }
  y.putImageData(im, 0, 0);
  // no desenho: sombra na camada de baixo, um fio da própria cor bem escura, e a peça
  x.save(), x.setTransform(1, 0, 0, 1, 0, 0), (x.shadowColor = "#04020ae6"), (x.shadowBlur = tipo === "ouro" ? 6 : 15), (x.shadowOffsetX = tipo === "ouro" ? 2 : 4), (x.shadowOffsetY = tipo === "ouro" ? 3 : 8), x.drawImage(oc, 0, 0), x.restore();
  void mc;
  const w = tipo === "ouro" ? 1.2 : 2; x.save(), x.setTransform(1, 0, 0, 1, 0, 0), (x.globalCompositeOperation = "source-over");
  const [bc, z] = tela(); for (let i = 0; i < 10; i++) z.drawImage(mc, Math.cos(i * 0.628) * w, Math.sin(i * 0.628) * w); (z.globalCompositeOperation = "source-in"), (z.fillStyle = som(cor, 0.86)), z.fillRect(0, 0, T, T), x.drawImage(bc, 0, 0), x.drawImage(oc, 0, 0), x.restore();
}
export const chapa = (x: Ctx, p: P, c: string, _o: object = {}, sulcos: string[] = []) => { relevo(x, (y) => y.fill(path(p)), c, "metal", sulcos); dentro(x, p, () => { for (let i = 0; i < 12; i++) { const a = R.range(20, 340), b = R.range(20, 340), l = R.range(8, 30); (x.globalAlpha = 0.22), (x.strokeStyle = i % 3 ? "#ffffff" : "#000000"), (x.lineWidth = 1.2), x.beginPath(), x.moveTo(a, b), x.lineTo(a + l, b - l * R.range(0.1, 0.9)), x.stroke(); } }); };
export const couro = (x: Ctx, p: P, c: string, _w = 9) => relevo(x, (y) => y.fill(path(p)), c, "couro");
export const pano = (x: Ctx, p: P, c: string, dobras: string[] = [], _w = 9) => relevo(x, (y) => y.fill(path(p)), c, "pano", dobras);
// pele de bicho: fio por fio, das pontas de baixo pras de cima, do escuro pro claro. `ang`: pra onde o pelo cai
export function pelo(x: Ctx, pts: [number, number][], c: string, r = 26, ang = Math.PI / 2, n = 5) {
  const l: [number, number, number, number, number, number][] = [];
  for (const [a, b] of pts) for (let i = 0; i < n * 11; i++) { const e = R.range(-1, 1); l.push([a + e * r * 0.75, b + R.range(-r * 0.75, r * 0.45), ang + e * 0.35 + R.range(-0.28, 0.28), r * R.range(0.75, 1.35), R.range(1.6, 3.6), R.range(0, 1)]); }
  x.save(), (x.shadowColor = "#04020ad0"), (x.shadowBlur = 11), (x.shadowOffsetY = 6), (x.fillStyle = som(c, 0.72)); for (const [a, b] of pts) x.beginPath(), x.ellipse(a, b, r * 0.8, r * 0.72, 0, 0, 7), x.fill(); x.restore();
  l.sort((p, q) => p[1] + p[5] * 9 - q[1] - q[5] * 9);
  x.lineCap = "round";
  for (const camada of [0, 1]) for (const [a, b, g, t, w, k] of l) { if (camada && k < 0.5) continue; const m = camada ? 0.62 : 1, dx = Math.cos(g) * t * m, dy = Math.sin(g) * t * m, cv = (k - 0.5) * t * 0.5; (x.strokeStyle = camada ? luz(c, 0.12 + 0.42 * (k - 0.5) * 2) : som(c, 0.6 - 0.42 * k)), (x.lineWidth = w * (camada ? 0.6 : 1.25)), (x.globalAlpha = camada ? 0.8 : 1), x.beginPath(), x.moveTo(a, b), x.quadraticCurveTo(a + dx * 0.5 - dy * 0.12 + cv * 0.3, b + dy * 0.5 + dx * 0.12, a + dx + cv * 0.2, b + dy), x.stroke(); }
  x.globalAlpha = 1;
}
export const linhaDe = (n: number, f: (u: number) => [number, number]) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
// friso de metal: um tubo de verdade
export const friso = (x: Ctx, p: P, c: string, w = 11) => { const [r, g, b] = rgb(c), couroSim = Math.max(r, g, b) < 150 && r > b; relevo(x, (y) => ((y.lineJoin = y.lineCap = "round"), (y.lineWidth = w * 0.92), y.stroke(path(p))), c, couroSim ? "couro" : "ouro", [], { chanfro: Math.max(2, w * 0.46), barriga: 0 }); };
// gravação e emenda: linha funda, com um fio de luz do lado de baixo
export const risco = (x: Ctx, p: P, w = 4, a = 0.75, claro = true) => { const q = path(p); x.save(), (x.lineCap = "round"), (x.filter = "blur(0.8px)"), (x.globalCompositeOperation = "multiply"), (x.lineWidth = w * 0.85), (x.globalAlpha = a * 0.85), (x.strokeStyle = "#2a2230"), x.stroke(q), claro && ((x.globalCompositeOperation = "screen"), x.translate(1.6, 2.2), (x.lineWidth = w * 0.42), (x.globalAlpha = 0.4), (x.strokeStyle = "#ffeccc"), x.stroke(q)), x.restore(); };
export const bola = (x: Ctx, a: number, b: number, r: number, c: string) => { const g = x.createRadialGradient(a - r * 0.35, b - r * 0.4, r * 0.1, a, b, r); g.addColorStop(0, luz(c, 0.9)), g.addColorStop(0.35, c), g.addColorStop(0.8, som(c, 0.62)), g.addColorStop(1, som(c, 0.35)); x.save(), (x.shadowColor = "#000c"), (x.shadowBlur = 5), (x.shadowOffsetY = 3), (x.fillStyle = som(c, 0.85)), x.beginPath(), x.arc(a, b, r + 1.4, 0, 7), x.fill(), x.restore(), (x.fillStyle = g), x.beginPath(), x.arc(a, b, r, 0, 7), x.fill(); };
export function gema(x: Ctx, a: number, b: number, r: number, c: string, aro: string) {
  bola(x, a, b, r * 1.42, aro);
  const g = x.createRadialGradient(a - r * 0.3, b + r * 0.45, r * 0.1, a, b, r * 1.1);
  g.addColorStop(0, luz(c, 0.6)), g.addColorStop(0.5, c), g.addColorStop(1, som(c, 0.7)), (x.fillStyle = som(aro, 0.85)), x.beginPath(), x.arc(a, b, r + 1.5, 0, 7), x.fill(), (x.fillStyle = g), x.beginPath(), x.arc(a, b, r, 0, 7), x.fill();
  (x.fillStyle = "#ffffffd8"), x.beginPath(), x.ellipse(a - r * 0.34, b - r * 0.4, r * 0.3, r * 0.17, -0.6, 0, 7), x.fill();
  x.save(), (x.globalCompositeOperation = "lighter"), (x.globalAlpha = 0.4); const h = x.createRadialGradient(a, b, r, a, b, r * 3); h.addColorStop(0, c), h.addColorStop(1, "#0000"), (x.fillStyle = h), x.fillRect(a - r * 3, b - r * 3, r * 6, r * 6), x.restore();
}
const pontos = (x: Ctx, l: [number, number][], c: string, r = 5) => l.forEach(([a, b]) => bola(x, a, b, r, c));
export function costura(x: Ctx, p: P, c = "#e8d2a0") { const q = path(p); x.save(), (x.lineCap = "round"), (x.globalAlpha = 0.55), (x.lineWidth = 3.4), (x.strokeStyle = "#0a0608"), (x.filter = "blur(1px)"), x.stroke(q), (x.filter = "none"), (x.globalAlpha = 0.9), x.setLineDash([7, 6]), (x.lineWidth = 2.2), (x.strokeStyle = mix(c, "#8a7050", 0.3)), x.translate(-0.6, -0.8), x.stroke(q), x.restore(); }
// chifre, dente ou espinho: cone curvo de ponta
export function ponta(x: Ctx, a: number, b: number, g: number, l: number, w: number, c: string, curva = 0.4) {
  const p = new Path2D(); p.moveTo(0, -w), p.quadraticCurveTo(l * 0.6, -w * 1.1 - l * curva * 0.35, l, -l * curva), p.quadraticCurveTo(l * 0.62, w * 0.25 - l * curva * 0.2, 0, w), p.closePath();
  x.save(), x.translate(a, b), x.rotate(g), relevo(x, (y) => y.fill(p), c, c === OSSO ? "osso" : "metal", [], { barriga: w * 0.9, chanfro: 3 });
  x.clip(p), (x.strokeStyle = som(c, 0.6)), (x.globalAlpha = c === OSSO ? 0.4 : 0), (x.lineWidth = 1.6); for (let i = 1; i < 5; i++) x.beginPath(), x.ellipse(l * i * 0.15, -l * curva * 0.05 * i, w * 0.28, w * 1.2, 0.1 * i, -1.6, 1.6), x.stroke();
  x.restore();
}
export function pluma(x: Ctx, a: number, b: number, g: number, l: number, w: number, c: string) {
  x.save(), x.translate(a, b), x.rotate(g);
  const p = new Path2D(`M0 0 C ${l * 0.2} ${-w * 1.5} ${l * 0.8} ${-w * 1.2} ${l} ${-w * 0.1} C ${l * 0.8} ${w * 0.9} ${l * 0.3} ${w} 0 0 Z`);
  relevo(x, (y) => y.fill(p), c, "pano", [], { barriga: w * 0.5, chanfro: 4 });
  x.clip(p); for (let i = 0; i < 26; i++) { const u = i / 26; (x.globalAlpha = 0.45), (x.strokeStyle = i % 2 ? luz(c, 0.6) : som(c, 0.75)), (x.lineWidth = 2.2), x.beginPath(), x.moveTo(l * u, 0), x.lineTo(l * (u + 0.17), (i % 2 ? -1 : 1) * w * 1.1), x.stroke(); }
  (x.globalAlpha = 0.8), (x.strokeStyle = luz(c, 0.7)), (x.lineWidth = 3), x.beginPath(), x.moveTo(0, 0), x.quadraticCurveTo(l * 0.5, -w * 0.2, l, -w * 0.1), x.stroke(), x.restore();
}
const asa = (x: Ctx, a: number, b: number, s: number, c: string, k = 1) => { x.save(), x.translate(a, b), x.scale(s * k, k); for (let i = 4; i >= 0; i--) ponta(x, 0, i * 9, -1.05 + i * 0.27, 104 - i * 13, 12, mix(c, "#ffffff", 0.12 * i), 0.18); bola(x, 2, 18, 10, c), x.restore(); };
const folha = (x: Ctx, a: number, b: number, g: number, l: number, c: string) => { x.save(), x.translate(a, b), x.rotate(g); const p = new Path2D(`M0 0 C ${l * 0.3} ${-l * 0.42} ${l * 0.8} ${-l * 0.3} ${l} 0 C ${l * 0.75} ${l * 0.3} ${l * 0.3} ${l * 0.36} 0 0 Z`); relevo(x, (y) => y.fill(p), c, "couro", [], { barriga: l * 0.12, chanfro: 3, grao: 0.3 }), risco(x, `M0 0 L ${l * 0.86} 0`, 2.5, 0.7), x.restore(); };
export const fivela = (x: Ctx, a: number, b: number, w: number, h: number, c: string) => { const p = `M${a - w} ${b - h} H${a + w} V${b + h} H${a - w} Z`; friso(x, p, c, 8), (x.strokeStyle = luz(c, 0.5)), (x.lineWidth = 5), x.beginPath(), x.moveTo(a - w, b), x.lineTo(a + w * 0.4, b), x.stroke(); };
const corrente = (x: Ctx, l: [number, number][], c: string) => l.forEach(([a, b], i) => { x.save(), x.translate(a, b), x.rotate(i % 2 ? 0.5 : -0.4); friso(x, `M-9 0 A 9 ${i % 2 ? 5 : 7} 0 1 1 9 0 A 9 ${i % 2 ? 5 : 7} 0 1 1 -9 0`, c, 5), x.restore(); });
const escuro = (x: Ctx, p: P) => { const q = path(p); const g = x.createLinearGradient(0, 120, 0, 340); g.addColorStop(0, "#050307"), g.addColorStop(1, "#241a1c"), (x.fillStyle = g), x.fill(q), dentro(x, q, () => { (x.shadowColor = "#000"), (x.shadowBlur = 24), (x.lineWidth = 12), (x.strokeStyle = "#000"), x.stroke(q); }); };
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
    const elmo = true; if (j.v !== 1 || tem("chifre")) espelha(x, () => ponta(x, 92, 170, Math.PI + 0.5, 104, 26, OSSO, -0.7));
    else espelha(x, () => (pelo(x, linhaDe(6, (u) => [96 + u * 26, 132 - Math.sin(u * 3.1) * 40 - u * 10]), a, 28, -1.9, 5), (x.fillStyle = som(a, 0.72)), x.beginPath(), x.moveTo(106, 134), x.lineTo(100, 74), x.lineTo(138, 112), x.fill()));
    const casco = "M86 224 C82 120 134 66 194 66 C256 66 306 120 302 224 Q194 262 86 224 Z";
    elmo ? chapa(x, casco, mix(b, "#8a8f98", 0.6)) : couro(x, casco, a);
    if (!elmo) pelo(x, linhaDe(30, (u) => [108 + ((u * 7) % 1) * 172, 84 + u * 116]), a, 25, Math.PI / 2, 4);
    else friso(x, "M194 68 V232", c, 13), pontos(x, [[194, 100], [194, 140], [194, 180], [130, 176], [258, 176]], c, 7);
    pelo(x, linhaDe(15, (u) => [78 + u * 232, 226 + Math.sin(u * Math.PI) * 26]), mix(a, "#fff2dc", elmo ? 0.08 : 0.28), 30, Math.PI / 2, 6);
    espelha(x, () => pelo(x, linhaDe(6, (u) => [96 + u * 12, 244 + u * 58]), a, 25, Math.PI / 2, 5));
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
// ombreira: cúpula, aba do pescoço e lâminas em arco, abertas pro braço
const CUPULA = "M56 222 C44 122 118 46 214 46 C306 46 362 114 358 216 C322 184 266 172 210 178 C150 184 98 200 56 222 Z", LAMINA = "M60 220 C100 198 150 182 210 176 C266 170 322 182 358 214 L352 262 C316 232 262 222 210 228 C156 234 112 246 78 266 Z", BEIRA = "M58 220 C100 198 150 182 210 176 C266 170 322 182 357 214", PE_L = "M78 264 C112 244 156 232 210 226 C262 220 316 230 351 260";
// lâminas de baixo pra cima, cada uma menor e mais pra fora
const laminas = (x: Ctx, n: number, f: (i: number) => void) => { for (let i = n - 1; i >= 0; i--) x.save(), x.translate(8 + i * 11, i * 39), x.scale(1 - i * 0.06, 1), f(i), x.restore(); };
const OMBRO: Record<Mat, Desenho> = {
  placas({ x, a, b, c, g, j, tem }) {
    if (tem("pluma")) for (let i = 0; i < 3; i++) pluma(x, 118, 96, -2.2 + i * 0.3, 104, 20, i % 2 ? b : som(b, 0.15));
    if (tem("asa")) asa(x, 92, 104, -1, luz(c, 0.3), 0.9);
    laminas(x, 3, (i) => (chapa(x, LAMINA, mix(a, "#000000", 0.06 * i)), (j.t > 1 || i === 2) && friso(x, PE_L, c, 8), pontos(x, [[96, 232], [326, 224]], luz(c, 0.1), 5)));
    if (tem("espinho")) for (const [p, q, r, l] of [[136, 74, -2.05, 74], [214, 54, -1.55, 88], [294, 80, -1.0, 72]]) ponta(x, p, q, r, l, 19, luz(a, 0.15), 0.05);
    if (tem("chifre")) ponta(x, 176, 66, -1.9, 124, 27, OSSO, 0.6);
    chapa(x, CUPULA, a), tem("ferrugem") && ferrugem(x, CUPULA), chapa(x, "M56 222 C44 122 104 52 178 48 C146 82 128 134 132 188 C104 196 78 208 56 222 Z", mix(a, "#ffffff", 0.06));
    friso(x, BEIRA, c, j.t > 0 ? 14 : 9), j.t > 1 && friso(x, "M178 50 C146 84 128 134 132 188", c, 9); if (j.v === 2) friso(x, "M170 172 C176 116 226 84 286 92", c, 7), friso(x, "M214 170 C220 134 252 114 306 120", c, 5); else risco(x, "M252 52 C262 90 266 132 262 172", 5);
    tem("gema") || tem("coroa") ? gema(x, 226, 118, 24, g, c) : j.t && bola(x, 214, 118, 15, c); pontos(x, [[82, 190], [340, 178]], luz(c, 0.15), 6); if (tem("corrente")) corrente(x, linhaDe(10, (u) => [132 + u * 190, 148 + Math.sin(u * 3.14) * 34]), "#9aa2ac");
  },
  couro({ x, a, b, c, g, j, tem }) {
    laminas(x, 3, (i) => (couro(x, LAMINA, mix(a, i % 2 && j.v ? b : "#000000", i % 2 && j.v ? 0.45 : 0.08 * i)), costura(x, "M88 252 C118 234 160 222 210 216 C262 210 312 220 344 246", luz(a, 0.55)), pontos(x, [[100, 226], [322, 220]], c, 5)));
    if (tem("espinho")) for (const [p, q, r] of [[138, 72, -2], [212, 52, -1.55], [288, 74, -1.05]]) ponta(x, p, q, r, 60, 15, OSSO, 0.05); if (tem("chifre")) ponta(x, 170, 62, -2, 106, 22, OSSO, 0.55);
    couro(x, CUPULA, mix(a, "#ffffff", 0.05)), costura(x, "M76 196 C78 122 134 64 212 62 C290 62 338 114 342 188", luz(a, 0.55)), couro(x, "M178 47 C156 90 148 140 152 186 L196 180 C192 134 198 88 214 46 Z", mix(a, j.v ? b : "#000000", 0.35)), costura(x, "M188 56 C170 96 160 140 163 180", luz(a, 0.5));
    friso(x, BEIRA, j.t > 1 ? c : mix("#4a2c18", b, 0.25), j.t > 1 ? 11 : 15), fivela(x, 252, 122, 17, 16, c), friso(x, "M270 122 L330 140", mix("#4a2c18", b, 0.25), 15), pontos(x, [[92, 190], [334, 184]], c, 6);
    if (tem("gema")) gema(x, 182, 122, 18, g, c); if (tem("pena")) pluma(x, 262, 130, 0.9, 130, 19, luz(b, 0.35)), pluma(x, 244, 136, 1.2, 116, 17, b); if (tem("folha")) for (const [p, q, r] of [[258, 108, 0.5], [246, 120, 1.1], [266, 96, -0.1]]) folha(x, p, q, r, 78, r > 0.8 ? "#8ab85a" : "#6f9a48"); if (tem("asa")) asa(x, 100, 104, -1, luz(c, 0.2), 0.75); if (tem("corrente")) corrente(x, linhaDe(9, (u) => [214 + u * 110, 150 + Math.sin(u * 3.14) * 40]), "#9aa2ac");
  },
  pele({ x, a, b, c, g, j, tem }) {
    if (tem("chifre")) ponta(x, 150, 90, -2.15, 118, 26, OSSO, 0.55); if (tem("espinho")) for (const [p, q, r] of [[136, 84, -2.1], [212, 62, -1.55], [290, 88, -1]]) ponta(x, p, q, r, 66, 17, OSSO, 0.1);
    laminas(x, 2, () => (couro(x, LAMINA, mix(b, "#5a3a22", 0.55)), costura(x, "M88 252 C118 234 160 222 210 216 C262 210 312 220 344 246")));
    couro(x, CUPULA, mix(a, "#000000", 0.25)); for (let k = 0; k < 4; k++) pelo(x, linhaDe(9 - k, (u) => { const w = -2.95 + u * 2.76, r = 150 - k * 34; return [208 + Math.cos(w) * r, 208 + Math.sin(w) * r * 1.02 + (k ? 0 : 6)]; }), mix(a, "#fff2dc", k * 0.07), 33, Math.PI / 2 + 0.05, 5);
    friso(x, "M70 158 C140 128 262 128 350 176", mix("#4a2c18", b, 0.25), 19), costura(x, "M78 156 C144 130 260 130 342 172"), tem("gema") ? gema(x, 208, 138, 21, g, c) : bola(x, 208, 138, 21, c), pontos(x, [[122, 138], [292, 146]], c, 7);
    if (tem("dente") || j.v === 1) for (let i = 0; i < 6; i++) ponta(x, 100 + i * 46, 214 - Math.sin((i / 5) * 3.1) * 20, Math.PI / 2, 50, 11, OSSO, 0.05); if (tem("pena")) pluma(x, 262, 160, 1.0, 126, 19, luz(b, 0.3)), pluma(x, 242, 164, 1.3, 116, 17, b); if (tem("folha")) folha(x, 230, 150, 0.7, 84, "#6f9a48"); if (tem("asa")) asa(x, 112, 100, -1, luz(c, 0.2), 0.75); if (tem("corrente")) corrente(x, linhaDe(10, (u) => [104 + u * 200, 168 + Math.sin(u * 3.14) * 34]), "#9aa2ac");
  },
  tecido({ x, a, b, c, g, j, tem }) {
    if (tem("asa") || tem("coroa")) asa(x, 108, 100, -1, luz(c, 0.3), 0.95); if (tem("chifre") || tem("espinho")) ponta(x, 160, 70, -1.95, 100, 20, tem("chifre") ? OSSO : c, 0.5);
    for (let i = 0; i < 12; i++) { const u = i / 11, p = 98 + u * 248, q = 300 - Math.sin(u * Math.PI) * 34 + (1 - u) * 12; friso(x, `M${p} ${q} l${(u - 0.4) * 10} 40`, i % 2 ? c : som(c, 0.2), 8); }
    laminas(x, 2, (i) => (pano(x, "M60 220 C100 198 150 182 210 176 C266 170 322 182 358 214 L356 282 C318 250 262 238 210 244 C156 250 112 264 76 288 Z", i ? a : j.v ? b : mix(a, "#000000", 0.14), ["M130 200 L124 262", "M206 182 L206 238", "M282 180 L290 244"]), friso(x, "M77 286 C112 262 156 248 210 242 C262 236 318 248 355 280", c, j.t ? 11 : 7)));
    pano(x, CUPULA, a, ["M130 90 C112 130 106 166 108 194", "M214 56 C206 100 204 140 206 172", "M296 88 C312 124 318 156 318 184"]), friso(x, BEIRA, c, j.t > 1 ? 15 : 10), friso(x, "M96 156 C130 116 176 98 222 98 C270 98 310 120 334 152", c, 5);
    if (j.t > 0) for (let i = 0; i < 5; i++) { const u = (i + 0.5) / 5, p = 104 + u * 226, q = 196 - Math.sin(u * Math.PI) * 38 + (1 - u) * 8 - 16; bola(x, p, q, 5, luz(c, 0.3)); }
    tem("gema") ? gema(x, 214, 122, 22, g, c) : bola(x, 214, 124, 16, c); if (tem("pena")) pluma(x, 222, 128, 0.7, 124, 18, luz(b, 0.4)); if (tem("folha")) folha(x, 222, 128, 0.5, 76, "#6f9a48"), folha(x, 210, 132, 1.6, 66, "#8ab85a"); if (tem("corrente")) corrente(x, linhaDe(10, (u) => [96 + u * 220, 150 + Math.sin(u * 3.14) * 40]), "#9aa2ac");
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
export const gemaDe = (id: string, p: Paleta) => { const n = [...id].reduce((s, q) => (s * 33 + q.charCodeAt(0)) >>> 0, 11), [r, , b] = rgb(p.a); return GEMAS[(n % 3) * 2 + (r > b ? 1 : 0)]; };
export function ilustra(x: Ctx, id: string, slot: string, p: Paleta) {
  const j = jeito(id), n = [...id].reduce((s, q) => (s * 33 + q.charCodeAt(0)) >>> 0, 11); R = new Rng(n % 9973);
  // a gema contrasta com a cor da peça
  const [r, , b] = rgb(p.a), g = GEMAS[(n % 3) * 2 + (r > b ? 1 : 0)];
  const desenha = (q = p) => (R = new Rng(n % 9973), PECAS[slot][materialDe(id)]({ x, ...q, g, j, tem: (e) => j.o.split(" ").includes(e) }));
  x.save(), x.translate(192, 192), x.scale(1.03, 1.03), x.translate(-192, -192);
  if (slot !== "shoulders") desenha();
  else {
    // ombreiras em par, uma de cada lado: sozinha ela parece elmo
    const s2 = 0.6; x.save(), x.translate(400, 6), x.rotate(0.2), x.scale(-s2 * 1.04, s2 * 1.04), desenha({ a: mix(p.a, "#000000", 0.2), b: mix(p.b, "#000000", 0.2), c: mix(p.c, "#000000", 0.14) }), x.restore();
    x.save(), x.translate(-22, 122), x.rotate(-0.1), x.scale(s2 * 1.22, s2 * 1.22), desenha(), x.restore();
  }
  x.restore();
}

// luz de escultura por cima de uma foto pronta (arma, minério, ferramenta): a mesma chave de luz, chanfro e grão das armaduras, pra tudo parecer da mesma mão
export function lapida(im: HTMLCanvasElement) {
  const [c, x] = tela(), [, y] = tela(); R = new Rng(5); y.drawImage(im, 0, 0);
  const o = y.getImageData(0, 0, T, T), q = o.data, D = new Float32Array(T * T), H = new Float32Array(T * T);
  for (let i = 0; i < D.length; i++) D[i] = q[i * 4 + 3] > 127 ? 1e4 : 0;
  for (let j = 1; j < T; j++) for (let i = 1; i < T - 1; i++) { const k = j * T + i; if (D[k]) D[k] = Math.min(D[k], D[k - 1] + 1, D[k - T] + 1, D[k - T - 1] + 1.414, D[k - T + 1] + 1.414); }
  for (let j = T - 2; j >= 0; j--) for (let i = T - 2; i > 0; i--) { const k = j * T + i; if (D[k]) D[k] = Math.min(D[k], D[k + 1] + 1, D[k + T] + 1, D[k + T + 1] + 1.414, D[k + T - 1] + 1.414); }
  // a beira chanfra; por dentro, o claro e o escuro da própria foto viram relevo
  for (let i = 0; i < D.length; i++) if (D[i]) { const u = 1 - Math.min(1, D[i] / 9), l = (q[i * 4] * 0.3 + q[i * 4 + 1] * 0.59 + q[i * 4 + 2] * 0.11) / 255; H[i] = 7 * Math.sqrt(1 - u * u) + l * 5; }
  const B = H.slice(); for (let j = 2; j < T - 2; j++) for (let i = 2; i < T - 2; i++) { let v = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) v += H[(j + a) * T + i + b]; B[j * T + i] = v / 25; }
  for (let j = 1; j < T - 1; j++) for (let i = 1; i < T - 1; i++) {
    const k = j * T + i; if (!q[k * 4 + 3]) continue; const e = (a: number, b: number) => RUIDO(a / 4, b / 4) * 0.13;
    let nx = -(B[k + 1] - B[k - 1]) * 0.55 - (e(i + 1, j) - e(i - 1, j)), ny = -(B[k + T] - B[k - T]) * 0.55 - (e(i, j + 1) - e(i, j - 1)); const l = Math.hypot(nx, ny, 1); (nx /= l), (ny /= l); const nz = 1 / l;
    const dif = Math.max(0, nx * -0.46 + ny * -0.6 + nz * 0.65), contra = Math.max(0, nx * 0.62 + ny * 0.52 + nz * 0.1), hs = Math.max(0, nx * -0.27 + ny * -0.36 + nz * 0.89), v = (0.42 + 0.98 * dif) * (1.12 - 0.26 * (j / T)), br = Math.pow(hs, 40) * 70;
    for (const [n, m] of [[0, 34], [1, 44], [2, 72]]) { const w = q[k * 4 + n]; q[k * 4 + n] = w * v + br + contra * m * 0.6; }
  }
  y.putImageData(o, 0, 0), x.save(), (x.shadowColor = "#04020ae6"), (x.shadowBlur = 14), (x.shadowOffsetX = 4), (x.shadowOffsetY = 8), x.drawImage(y.canvas, 0, 0), x.restore();
  return c;
}

// ---------------------------------------------------------------- joia, capa, poção e pedra: desenhados
const roda = (a: number, b: number, r: number, k = 1) => `M${a - r} ${b} A${r} ${r * k} 0 1 1 ${a + r} ${b} A${r} ${r * k} 0 1 1 ${a - r} ${b}`;
const joia = (x: Ctx, p: P, c: string, o: Partial<Feito> = {}) => relevo(x, (y) => y.fill(path(p)), c, "joia", [], o);
const facetada = (x: Ctx, a: number, b: number, r: number, c: string) => {
  const n = 8, em = (i: number, k: number): [number, number] => [a + Math.sin((i / n) * 6.283 + 0.39) * r * k, b - Math.cos((i / n) * 6.283 + 0.39) * r * k];
  x.save(), (x.shadowColor = "#000c"), (x.shadowBlur = 8), (x.shadowOffsetY = 4); for (let i = 0; i < n; i++) { const [p, q] = [em(i, 1), em(i + 1, 1)], [s, t] = [em(i, 0.55), em(i + 1, 0.55)], k = [0.62, 0.2, -0.25, -0.6, -0.35, 0.05, 0.4, 0.75][i]; (x.fillStyle = k > 0 ? luz(c, k) : som(c, -k)), x.beginPath(), x.moveTo(...p), x.lineTo(...q), x.lineTo(...t), x.lineTo(...s), x.fill(); }
  x.shadowColor = "#0000"; const g = x.createLinearGradient(a - r * 0.5, b - r * 0.5, a + r * 0.5, b + r * 0.5); g.addColorStop(0, luz(c, 0.7)), g.addColorStop(0.4, c), g.addColorStop(1, luz(c, 0.25)), (x.fillStyle = g), x.beginPath(); for (let i = 0; i < n; i++) x.lineTo(...em(i, 0.55)); x.fill(), (x.fillStyle = "#ffffffd0"), x.beginPath(), x.ellipse(a - r * 0.3, b - r * 0.36, r * 0.17, r * 0.09, -0.7, 0, 7), x.fill();
  (x.globalCompositeOperation = "lighter"), (x.globalAlpha = 0.45); const h = x.createRadialGradient(a, b, r * 0.4, a, b, r * 2.4); h.addColorStop(0, c), h.addColorStop(1, "#0000"), (x.fillStyle = h), x.fillRect(a - r * 3, b - r * 3, r * 6, r * 6), x.restore();
};
const anel = (x: Ctx, m: string, g: string, extra?: () => void) => { friso(x, roda(192, 236, 96, 1.02), m, 40), risco(x, roda(192, 236, 96, 1.02), 4, 0.5), extra?.(), relevo(x, (y) => y.fill(path("M136 122 L248 122 L236 176 L148 176 Z")), m, "ouro", [], { chanfro: 8, barriga: 8 }), facetada(x, 192, 104, 54, g); for (const q of [-1, 1]) ponta(x, 192 + q * 44, 140, -Math.PI / 2 + q * 0.5, 40, 9, m, 0); };
const colar = (x: Ctx, m: string, f: () => void) => { for (let i = 0; i < 25; i++) { const u = -2.45 + (i / 24) * 4.9; bola(x, 192 + Math.sin(u) * 124, 158 - Math.cos(u) * 116, 12, i % 2 ? m : luz(m, 0.12)); } f(); };
const frasco = (x: Ctx, c: string, grande: boolean, reto = false) => {
  const p = reto ? "M118 156 Q118 138 150 134 V104 H234 V134 Q266 138 266 156 V318 Q266 344 238 344 H146 Q118 344 118 318 Z" : "M156 76 H228 V140 C286 160 314 208 306 262 C298 320 246 350 192 350 C138 350 86 320 78 262 C70 208 98 160 156 140 Z";
  relevo(x, (y) => y.fill(path(p)), "#a9c4cc", "joia", [], { barriga: 14 }); const l = reto ? "M132 190 Q192 178 252 190 V316 Q252 330 236 330 H148 Q132 330 132 316 Z" : "M92 222 Q142 206 192 216 Q246 226 293 214 C304 280 262 336 192 336 C122 336 82 284 92 222 Z";
  joia(x, l, c, { barriga: 26 }); x.save(), (x.globalCompositeOperation = "lighter"); for (let i = 0; i < 9; i++) (x.globalAlpha = 0.5), (x.strokeStyle = luz(c, 0.6)), (x.lineWidth = 2.5), x.beginPath(), x.arc(R.range(130, 256), R.range(236, 316), R.range(3, 9), 0, 7), x.stroke(); (x.globalAlpha = 0.75), (x.fillStyle = "#ffffff"), (x.filter = "blur(3px)"), x.beginPath(), x.ellipse(reto ? 142 : 118, reto ? 226 : 226, 8, 38, reto ? 0 : 0.25, 0, 7), x.fill(), x.restore();
  couro(x, "M160 46 Q192 36 224 46 L220 92 H164 Z", "#a8754a"), friso(x, "M152 96 H232", grande ? "#e0b04a" : "#9fb0b8", 17); if (grande) friso(x, reto ? "M122 176 H262" : "M112 172 Q192 196 272 172", "#e0b04a", 12), friso(x, reto ? "M122 338 H262" : "M118 332 Q192 360 266 332", "#e0b04a", 12), facetada(x, 192, reto ? 178 : 186, 17, luz(c, 0.3));
};
const pedra = (x: Ctx, c: string) => relevo(x, (y) => y.fill(path("M120 42 Q196 26 274 48 Q312 62 316 128 Q326 236 304 312 Q290 346 214 350 Q126 356 92 326 Q66 290 72 188 Q70 66 120 42 Z")), c, "osso", [], { chanfro: 16, barriga: 22, grao: 1.1, passo: 5 });
const manto = (x: Ctx, a: string, b: string, c: string, g: string) => { pano(x, "M138 66 C96 130 64 236 54 338 Q92 366 124 340 Q158 368 192 342 Q226 368 260 340 Q292 366 330 338 C320 236 288 130 246 66 Q192 96 138 66 Z", a, ["M152 110 C126 190 104 270 92 346", "M178 116 C168 200 160 280 156 350", "M206 116 C216 200 224 280 228 350", "M232 110 C258 190 280 270 292 346"]), friso(x, "M56 334 Q92 360 124 336 Q158 364 192 338 Q226 364 260 336 Q292 360 328 334", c, 11); pano(x, "M130 60 Q192 30 254 60 L268 112 Q192 146 116 112 Z", b), friso(x, "M116 112 Q192 146 268 112", c, 11), friso(x, "M140 92 Q192 134 244 92", c, 8), gema(x, 192, 116, 17, g, c); };
const OURO = "#e0ac3e", PRATA = "#c2ccd8";
const OBJETO: Record<string, (x: Ctx) => void> = {
  "anel-critico": (x) => anel(x, OURO, "#e0243a", () => { for (const q of [-1, 1]) ponta(x, 192 + q * 40, 152, -Math.PI / 2 + q * 1.1, 62, 11, OURO, 0.2 * q); }), "anel-mira": (x) => anel(x, PRATA, "#f0b428", () => friso(x, roda(192, 104, 76), PRATA, 9)), "anel-combatente": (x) => anel(x, "#7d8796", "#f07a22", () => chapa(x, "M112 128 L272 128 L254 188 L130 188 Z", "#8b95a4")),
  "anel-arcano": (x) => anel(x, "#8a78c0", "#a44cf4", () => { for (const q of [-1, 1]) facetada(x, 192 + q * 82, 154, 19, "#48d0f4"); }), "anel-muralha": (x) => anel(x, "#b07f48", "#3d72b8", () => chapa(x, "M120 60 H148 V76 H178 V60 H206 V76 H236 V60 H264 L252 178 H132 Z", "#8c939e")),
  "colar-vida": (x) => colar(x, OURO, () => { relevo(x, (y) => y.fill(path("M192 360 C96 300 108 210 154 214 Q182 216 192 240 Q202 216 230 214 C276 210 288 300 192 360 Z")), "#d8203a", "joia"), friso(x, "M192 360 C96 300 108 210 154 214 Q182 216 192 240 Q202 216 230 214 C276 210 288 300 192 360 Z", OURO, 9); }), "colar-fonte": (x) => colar(x, PRATA, () => { joia(x, "M192 200 C224 252 252 284 246 314 C238 348 212 360 192 360 C172 360 146 348 138 314 C132 284 160 252 192 200 Z", "#2f7cf0"), friso(x, "M192 200 C224 252 252 284 246 314 C238 348 212 360 192 360 C172 360 146 348 138 314 C132 284 160 252 192 200 Z", PRATA, 9); }),
  "brinco-sabio": (x) => { for (const [a, b] of [[122, 30], [262, 0]]) friso(x, roda(a, 84 + b, 32), PRATA, 11), joia(x, `M${a} ${116 + b} C${a + 56} ${190 + b} ${a + 46} ${262 + b} ${a} ${270 + b} C${a - 46} ${262 + b} ${a - 56} ${190 + b} ${a} ${116 + b} Z`, "#3486f0"), friso(x, `M${a - 26} ${148 + b} Q${a} ${166 + b} ${a + 26} ${148 + b}`, PRATA, 10), facetada(x, a, 306 + b, 21, "#9ad8ff"); },
  "brinco-raposa": (x) => { for (const [a, b] of [[122, 30], [262, 0]]) friso(x, roda(a, 80 + b, 30), OURO, 11), couro(x, `M${a - 46} ${128 + b} L${a - 30} ${148 + b} H${a + 30} L${a + 46} ${128 + b} C${a + 60} ${210 + b} ${a + 26} ${272 + b} ${a} ${306 + b} C${a - 26} ${272 + b} ${a - 60} ${210 + b} ${a - 46} ${128 + b} Z`, "#e06a24"), couro(x, `M${a} ${308 + b} L${a - 22} ${262 + b} Q${a} ${276 + b} ${a + 22} ${262 + b} Z`, "#f6ead8"), gema(x, a, 200 + b, 11, "#38c070", OURO); },
  "bracelete-furia": (x) => { friso(x, "M70 168 C70 104 314 104 314 168", som(OURO, 0.4), 30), chapa(x, "M58 162 C60 220 324 220 326 162 L320 250 C300 306 84 306 64 250 Z", "#8c2a24"), friso(x, "M58 164 C64 222 320 222 326 164", OURO, 17), friso(x, "M64 248 C86 304 298 304 320 248", OURO, 17); for (const [a, b] of [[122, 234], [192, 246], [262, 234]]) gema(x, a, b, 18, "#ff5230", OURO); }, "bracelete-pedra": (x) => { friso(x, "M70 168 C70 104 314 104 314 168", "#585a5c", 30), chapa(x, "M58 162 C60 220 324 220 326 162 L320 250 C300 306 84 306 64 250 Z", "#83868a"), friso(x, "M58 164 C64 222 320 222 326 164", PRATA, 15), friso(x, "M64 248 C86 304 298 304 320 248", PRATA, 15); for (const [a, b] of [[122, 234], [192, 246], [262, 234]]) facetada(x, a, b, 21, "#7f98b8"); },
  "capa-guardiao": (x) => manto(x, "#2f4f92", "#27407a", PRATA, "#38a0f0"), "capa-andarilho": (x) => manto(x, "#56683a", "#6a4a2c", "#b88a4a", "#e0a030"), "capa-arcanista": (x) => manto(x, "#4a2a7c", "#382060", OURO, "#5ae0ff"),
  "pocao-vida-p": (x) => frasco(x, "#d8202e", false), "pocao-vida-m": (x) => frasco(x, "#e6263a", true), "pocao-mana-p": (x) => frasco(x, "#2a58e0", false), "pocao-mana-m": (x) => frasco(x, "#3a6cf6", true), "pocao-vida-g": (x) => (frasco(x, "#f02c40", true), friso(x, "M96 300 Q192 326 288 300", "#e0b04a", 13)), "pocao-mana-g": (x) => (frasco(x, "#3f78ff", true), friso(x, "M96 300 Q192 326 288 300", "#e0b04a", 13)),
  "pocao-vida-f": (x) => (frasco(x, "#ff3a4a", true), friso(x, "M96 300 Q192 326 288 300", "#e0b04a", 13), facetada(x, 192, 250, 30, "#ffd040")), "pocao-mana-f": (x) => (frasco(x, "#4a90ff", true), friso(x, "M96 300 Q192 326 288 300", "#e0b04a", 13), facetada(x, 192, 250, 30, "#ffd040")),
  "elixir-p": (x) => frasco(x, "#9040c8", false, true), "elixir-m": (x) => frasco(x, "#b450ec", true, true), "solvente-baixo": (x) => frasco(x, "#4cc862", false, true), "solvente-medio": (x) => frasco(x, "#38b8a0", false, true),
};
export function desenhaObjeto(id: string, medio: boolean): HTMLCanvasElement | null {
  const f = OBJETO[id] ?? (id.startsWith("gravacao") ? (x: Ctx) => pedra(x, medio ? "#5a74a0" : "#7c786e") : null); if (!f) return null;
  R = new Rng([...id].reduce((s, q) => (s * 33 + q.charCodeAt(0)) >>> 0, 11) % 9973); const [c, x] = tela(); f(x); return c;
}

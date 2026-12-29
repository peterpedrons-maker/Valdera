// A mão de pintura dos ícones (icones.ts): fundo, ladrilho do item, pincelada por cima de tudo e bisel. As texturas são as do jogo
// (src/assets/fx/particulas.webp, Kenney, CC0).
import folha from "../src/assets/fx/particulas.webp";
import { Rng } from "../src/sim/rng";
type Ctx = CanvasRenderingContext2D;
export const FX = { fumo: 1, fogo: 4, veu: 5, chama: 6, terra: 8, eletrico: 10, estrela: 11, estouro: 12, risco: 13, halo: 14, giro: 15 };
const [CEL] = [256];
let IM: HTMLImageElement | null = null;
export const carregaFx = async () => { if (IM) return; const i = new Image(); i.src = folha; await i.decode(); IM = i; };
const novo = (w: number, h = w) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d", { willReadFrequently: true })!] as const; };
const TINTA = new Map<string, HTMLCanvasElement>();
// uma pintura da folha, na cor pedida, com o preto virando transparente
export function tinge(i: number, cor: string) {
  const k = i + cor, ok = TINTA.get(k);
  if (ok) return ok;
  const [c, x] = novo(CEL), [p, y] = novo(1);
  x.drawImage(IM!, (i % 4) * CEL, Math.floor(i / 4) * CEL, CEL, CEL, 0, 0, CEL, CEL);
  (y.fillStyle = cor), y.fillRect(0, 0, 1, 1);
  const [r, g, b] = y.getImageData(0, 0, 1, 1).data, d = x.getImageData(0, 0, CEL, CEL), q = d.data; void p;
  // o miolo mais claro puxa pro branco: luz, não cor chapada
  for (let n = 0; n < q.length; n += 4) { const l = q[n] / 255, w = Math.max(0, l - 0.62) * 1.6; (q[n] = r + (255 - r) * w), (q[n + 1] = g + (255 - g) * w), (q[n + 2] = b + (255 - b) * w), (q[n + 3] = 255 * l); }
  x.putImageData(d, 0, 0);
  TINTA.set(k, c);
  return c;
}
// fundo de tela pintada: luz vindo de cima à esquerda, névoa e pinceladas largas
export function fundo(x: Ctx, P: number, a: string, b: string, semente = 5) {
  const g = x.createRadialGradient(P * 0.4, P * 0.32, 8, P * 0.5, P * 0.52, P * 0.8);
  g.addColorStop(0, a), g.addColorStop(0.45, `color-mix(in srgb, ${a} 48%, ${b})`), g.addColorStop(1, b);
  x.save();
  (x.fillStyle = g), x.fillRect(0, 0, P, P);
  const r = new Rng(semente);
  x.globalCompositeOperation = "overlay";
  for (let i = 0; i < 5; i++) { x.save(), (x.globalAlpha = 0.5), x.translate(r.range(0, P), r.range(0, P)), x.rotate(r.range(0, 6)); const t = P * r.range(0.7, 1.2); x.drawImage(tinge(FX.fumo + (i % 3) - 1 + (i % 2), i % 2 ? "#ffffff" : "#000000"), -t / 2, -t / 2, t, t), x.restore(); }
  x.globalCompositeOperation = "source-over";
  for (let i = 0; i < 26; i++) {
    (x.globalAlpha = 0.06), (x.strokeStyle = i % 2 ? "#ffffff" : "#000000"), (x.lineWidth = r.range(8, 26)), (x.lineCap = "round");
    const px = r.range(-20, P), py = r.range(0, P + 40), l = r.range(60, 170);
    x.beginPath(), x.moveTo(px, py), x.quadraticCurveTo(px + l * 0.5, py - l * 0.6, px + l, py - l * 0.7), x.stroke();
  }
  x.restore();
}
// Kuwahara: cada ponto toma a média do quadrante mais liso em volta. Apaga o grão de plástico do 3D e deixa mancha de pincel com borda viva
export function pincel(c: HTMLCanvasElement, R = 3) {
  const W = c.width, H = c.height, x = c.getContext("2d")!, im = x.getImageData(0, 0, W, H), d = im.data, S = (W + 1) * (H + 1), I = [0, 1, 2, 3].map(() => new Float64Array(S)), L = W + 1;
  for (let j = 0; j < H; j++) for (let i = 0, s = [0, 0, 0, 0]; i < W; i++) {
    const o = (j * W + i) * 4, l = d[o] * 0.3 + d[o + 1] * 0.59 + d[o + 2] * 0.11, v = [d[o], d[o + 1], d[o + 2], l * l];
    for (let k = 0; k < 4; k++) (s[k] += v[k]), (I[k][(j + 1) * L + i + 1] = I[k][j * L + i + 1] + s[k]);
  }
  const out = x.createImageData(W, H), q = out.data, soma = (k: number, a: number, b: number, e: number, f: number) => I[k][f * L + e] - I[k][b * L + e] - I[k][f * L + a] + I[k][b * L + a];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let best = 1e18, br = 0, bg = 0, bb = 0;
    for (const [a, b] of [[i - R, j - R], [i, j - R], [i - R, j], [i, j]]) {
      const x0 = Math.max(0, a), y0 = Math.max(0, b), x1 = Math.min(W, a + R + 1), y1 = Math.min(H, b + R + 1), n = (x1 - x0) * (y1 - y0);
      const r = soma(0, x0, y0, x1, y1) / n, g = soma(1, x0, y0, x1, y1) / n, z = soma(2, x0, y0, x1, y1) / n, l = r * 0.3 + g * 0.59 + z * 0.11, v = soma(3, x0, y0, x1, y1) / n - l * l;
      if (v < best) (best = v), (br = r), (bg = g), (bb = z);
    }
    // contraste e cor um pouco acima, pra ler em 40 pontos de tela
    const o = (j * W + i) * 4, l = br * 0.3 + bg * 0.59 + bb * 0.11, s = 1.16, k = (v: number) => { const u = (l + (v - l) * s) / 255, t = u < 0 ? 0 : u > 1 ? 1 : u; return 255 * (t + (t * t * (3 - 2 * t) - t) * 0.42); };
    (q[o] = k(br)), (q[o + 1] = k(bg)), (q[o + 2] = k(bb)), (q[o + 3] = 255);
  }
  x.putImageData(out, 0, 0);
  return c;
}
// quina: fio claro em cima e à esquerda, escuro embaixo e à direita
export function bisel(c: HTMLCanvasElement) {
  const x = c.getContext("2d")!, P = c.width, w = P * 0.02;
  x.save(), (x.lineWidth = w);
  (x.strokeStyle = "#ffffff38"), x.beginPath(), x.moveTo(w / 2, P), x.lineTo(w / 2, w / 2), x.lineTo(P, w / 2), x.stroke();
  (x.strokeStyle = "#00000070"), x.beginPath(), x.moveTo(P - w / 2, 0), x.lineTo(P - w / 2, P - w / 2), x.lineTo(0, P - w / 2), x.stroke();
  x.restore();
  return c;
}
// item sobre um fundo da cor oposta à dele: aço quente no frio, couro no azul. É o contraste que faz ler
export function ladrilho(im: HTMLCanvasElement, id: string) {
  const P = im.width, [c, x] = novo(P), d = im.getContext("2d")!.getImageData(0, 0, P, P).data;
  let r = 0, g = 0, b = 0, n = 0, claro = 0;
  for (let i = 0; i < d.length; i += 52) if (d[i + 3] > 200 && d[i] + d[i + 1] + d[i + 2] > 90) (r += d[i]), (g += d[i + 1]), (b += d[i + 2]), n++, (claro += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11);
  (r /= n || 1), (g /= n || 1), (b /= n || 1), (claro /= n || 1);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = (mx - mn) / (mx || 1), quente = r - b;
  const [a, e] = sat < 0.14 ? ["#7a5a3c", "#1d130c"] : quente > 22 ? ["#48688a", "#0e1620"] : quente < -22 ? ["#8a6238", "#20130a"] : g > r ? ["#7a4a5a", "#1c0e14"] : ["#4c7068", "#0e1a18"], semente = [...id].reduce((s, q) => (s * 31 + q.charCodeAt(0)) % 997, 7);
  fundo(x, P, a, e, semente);
  // auréola atrás do objeto e sombra no pé dele
  x.save(), (x.globalCompositeOperation = "lighter"), (x.globalAlpha = claro > 150 ? 0.35 : 0.62), x.drawImage(tinge(FX.halo, a), -P * 0.12, -P * 0.14, P * 1.24, P * 1.24), x.restore();
  const v = x.createRadialGradient(P / 2, P / 2, P * 0.36, P / 2, P / 2, P * 0.74); v.addColorStop(0, "#0000"), v.addColorStop(1, "#000a"), (x.fillStyle = v), x.fillRect(0, 0, P, P);
  x.drawImage(im, 0, 0);
  return bisel(pincel(c, 2));
}

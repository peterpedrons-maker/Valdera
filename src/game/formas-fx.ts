import * as THREE from "three";
import { FEITIO, type Aro, type Clarao } from "./feitio";
import { circ, em, fill, line, type C } from "./selos";

// Desenha o feitio de cada habilidade: o anel que corre no chão (geometria) e o clarão da pancada (textura). Feitos na primeira vez, guardados.
const { sin, cos, PI, abs, max, min, floor } = Math;
const T = 2 * PI, serra = (u: number) => 1 - abs(u * 2 - 1);
// raio de dentro, raio de fora e luz, por ângulo (u = fração dentro do gomo)
const ARO: Record<Aro, (u: number, a: number, n: number) => [number, number, number]> = {
  partido: (u) => [0.84, 1, u < 0.76 ? 1 : 0],
  tracejo: (u) => [0.93, 1, u < 0.42 ? 1 : 0],
  dente: (u) => [0.74, 0.8 + 0.2 * (1 - u), 1],
  raio: (u) => [0.76, 0.82 + 0.18 * max(0, serra(u) * 3 - 2), 0.5 + 0.5 * max(0, serra(u) * 2 - 1)],
  onda: (_u, a, n) => { const r = 0.88 + 0.08 * sin(a * n); return [r - 0.07, r + 0.04, 1]; },
  conta: (u) => { const h = Math.sqrt(max(0, 1 - ((u - 0.5) / 0.3) ** 2)) * 0.09; return [0.91 - h, 0.91 + h, h > 0.005 ? 1 : 0]; },
  poligono: (u, _a, n) => { const r = cos(PI / n) / cos((u - 0.5) * (T / n)); return [r * 0.86, r, 1]; },
  petala: (u) => { const s = sin(u * PI); return [0.6 + 0.2 * s, 0.68 + 0.32 * s, 0.35 + 0.65 * s]; },
  lua: (u) => { const s = sin(min(1, u / 0.8) * PI); return [0.96 - 0.26 * s, 0.98, u < 0.8 ? 0.3 + 0.7 * s : 0]; },
  garra: (u) => [0.62 + 0.3 * u, 0.62 + 0.3 * u + 0.16 * (1 - u) * min(1, u * 5), u < 0.95 ? 1 : 0],
  estrela: (u) => { const r = 0.7 + 0.3 * (1 - serra(u)); return [r - 0.12, r, 1]; },
  folha: (u) => { const s = sin(u * PI) ** 0.7 || 0, m = 0.86 + 0.05 * sin(u * T); return [m - 0.09 * s, m + 0.09 * s, s > 0.06 ? 1 : 0]; },
};
const AROS = new Map<string, THREE.BufferGeometry>();
export function aro(id: string): THREE.BufferGeometry | undefined {
  const q = FEITIO[id];
  if (!q) return;
  const ok = AROS.get(id);
  if (ok) return ok;
  // gomos inteiros por divisão, pra ponta cair sempre no vértice
  const k = max(6, Math.ceil(144 / q.n)), N = q.n * k, pos: number[] = [], cor: number[] = [], idx: number[] = [], f = ARO[q.aro];
  for (let i = 0; i < N; i++) for (const e of [0, 1]) {
    const u = ((i % k) + (e ? 0.999 : 0.001)) / k, a = ((floor(i / k) + u) / q.n) * T, [ri, ro, luz] = f(u, a, q.n), b = pos.length / 3;
    for (const [r, l] of [[ri, 0], [ri + (ro - ri) * 0.55, 0.42 * luz], [ro, luz]]) pos.push(cos(a) * r, sin(a) * r, 0), cor.push(l, l, l);
    if (e) for (const j of [0, 1]) idx.push(b - 3 + j, b - 2 + j, b + j, b - 2 + j, b + 1 + j, b + j);
  }
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)).setAttribute("color", new THREE.Float32BufferAttribute(cor, 3)).setIndex(idx);
  AROS.set(id, g);
  return g;
}

const elipse = (c: C, x: number, y: number, a: number, b: number, g = 0, cheio = true) => { c.beginPath(); c.ellipse(x, y, a, b, g, 0, 7); cheio ? c.fill() : c.stroke(); };
const CLARAO: Record<Clarao, (c: C, n: number) => void> = {
  // aço: lascas tortas, cada uma de um tamanho
  lasca: (c, n) => em(c, n, (i) => { const l = 0.6 + ((i * 5) % 7) * 0.06; fill(c, -0.09, -0.12, 0.1, -0.16, 0.04 * (i % 2 ? 1 : -1), -l); }),
  lamina: (c, n) => { for (let i = 0; i < n; i++) { c.save(); c.rotate((i / n) * PI + 0.3); elipse(c, 0, 0, 0.98 - i * 0.05, 0.055); c.restore(); } },
  cruz: (c, n) => { em(c, 4, (i) => fill(c, -0.09, 0, 0, i % 2 ? -0.7 : -0.98, 0.09, 0)); c.lineWidth = 0.035; em(c, n, () => line(c, 0.3, -0.3, 0.52, -0.52)); },
  sol: (c, n) => { circ(c, 0, 0, 0.26, true); em(c, n, () => fill(c, -0.07, -0.34, 0.07, -0.34, 0, -0.94)); },
  seta: (c, n) => em(c, n, () => { fill(c, 0, -0.96, 0.13, -0.68, 0, -0.74, -0.13, -0.68); c.lineWidth = 0.04; line(c, 0, -0.7, 0, -0.24); }),
  folha: (c, n) => em(c, n, () => elipse(c, 0.06, -0.56, 0.1, 0.34, 0.35)),
  garra: (c, n) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (1.5 / n); c.beginPath(); c.moveTo(x + 0.3, -0.9); c.quadraticCurveTo(x + 0.12, 0, x - 0.3, 0.9); c.quadraticCurveTo(x - 0.08, 0, x + 0.3, -0.9); c.fill(); } },
  brasa: (c, n) => { circ(c, 0, 0, 0.3, true); em(c, n, (i) => circ(c, 0, -0.52 - (i % 3) * 0.17, 0.13 - (i % 3) * 0.03, true)); },
  gelo: (c, n) => em(c, n, () => { c.lineWidth = 0.06; line(c, 0, -0.1, 0, -0.95); c.lineWidth = 0.045; line(c, -0.16, -0.78, 0, -0.6, 0.16, -0.78); }),
  runa: (c, n) => { c.lineWidth = 0.05; for (const g of [0, PI / n]) { c.beginPath(); for (let i = 0; i < n; i++) { const a = (i / n) * T + g; c.lineTo(cos(a) * 0.9, sin(a) * 0.9); } c.closePath(); c.stroke(); } circ(c, 0, 0, 0.2, true); },
  petala: (c, n) => em(c, n, () => elipse(c, 0, -0.5, 0.15, 0.42)),
  halo: (c, n) => { c.lineWidth = 0.055; circ(c, 0, 0, 0.5); em(c, n, () => line(c, 0, -0.62, 0, -0.92)); circ(c, 0, 0, 0.16, true); },
  corda: (c, n) => { c.lineWidth = 0.045; for (let i = 0; i < n; i++) { const y = ((i + 0.5) / n - 0.5) * 1.3, w = Math.sqrt(max(0, 1 - y * y)) * 0.95; c.beginPath(); c.moveTo(-w, y); for (let k = 1; k <= 12; k++) c.lineTo(-w + (k / 12) * 2 * w, y + sin(k * 1.57 + i) * 0.09 * sin((k / 12) * PI)); c.stroke(); } },
  nota: (c, n) => em(c, n, (i) => { elipse(c, 0, -0.62 - (i % 2) * 0.14, 0.14, 0.1, -0.4); c.lineWidth = 0.04; line(c, 0.12, -0.66 - (i % 2) * 0.14, 0.12, -0.24); }),
  foice: (c, n) => em(c, n, () => { c.beginPath(); c.moveTo(0.08, -0.1); c.quadraticCurveTo(0.56, -0.5, 0.1, -0.98); c.quadraticCurveTo(0.3, -0.5, 0.08, -0.1); c.fill(); }),
  agulha: (c, n) => { em(c, n, (i) => fill(c, -0.03, -0.06, 0.03, -0.06, 0, i % 2 ? -0.98 : -0.62)); circ(c, 0, 0, 0.1, true); },
};
const LUZES = new Map<string, THREE.Texture>();
export function clarao(id: string): THREE.Texture | undefined {
  const q = FEITIO[id];
  if (!q) return;
  const ok = LUZES.get(id);
  if (ok) return ok;
  const cv = document.createElement("canvas"), S = 128, c = cv.getContext("2d")!;
  cv.width = cv.height = S;
  c.translate(S / 2, S / 2), c.scale(S / 2 - 3, S / 2 - 3);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 0.8);
  g.addColorStop(0, "rgba(255,255,255,.85)"), g.addColorStop(0.3, "rgba(255,255,255,.28)"), g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g, c.fillRect(-1, -1, 2, 2);
  c.fillStyle = c.strokeStyle = "#fff", (c.lineCap = c.lineJoin = "round"), (c.shadowColor = "rgba(255,255,255,.8)"), (c.shadowBlur = 5);
  CLARAO[q.clarao](c, q.m);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  LUZES.set(id, t);
  return t;
}

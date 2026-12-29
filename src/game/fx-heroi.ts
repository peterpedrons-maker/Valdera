import * as THREE from "three";
import { RELEVO_GLSL } from "./relevo";
import { circ, em, fill, line, SELOS, type Pen } from "./selos";
import { folhaFx, type VFX } from "./vfx";

// Peças de efeito dos golpes do jogador: rastro de corte, lança de luz, símbolo no chão, brasão sobre a cabeça,
// onda de grito, luz que junta e luz que sobe. Cada golpe (golpes-heroi.ts) monta o seu com elas.
export type V3 = THREE.Vector3;
export const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const { sin, cos, PI, random: rnd, max, min } = Math;
const DEG = PI / 180;
const CL = new Map<string, string>();
// a cor puxada pro branco (o miolo da fagulha), sem estourar
const claro = (c: string) => CL.get(c) ?? (CL.set(c, "#" + new THREE.Color(c).lerp(new THREE.Color("#ffffff"), 0.5).getHexString()), CL.get(c)!);
export const sorte = (k: number) => (rnd() - 0.5) * k;

const VERT = `${RELEVO_GLSL}\nvarying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * viewMatrix * tW(modelMatrix * vec4(position,1.0)); }`;
// Na beirada suavizada (MSAA) a placa lê o vUv um tiquinho fora de 0 a 1. Potência de número negativo não existe: no Windows virava preto, e
// o brilho espalhava. Por isso aqui ele já chega preso entre 0 e 1.
const luz = (frag: string, u: Record<string, THREE.IUniform>) =>
  new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uE: { value: 0 }, ...u }, vertexShader: VERT, fragmentShader: `uniform vec3 uC; uniform float uK; uniform float uS; uniform float uE; varying vec2 vUv;\n#define UV clamp(vUv, 0.0, 1.0)\n${frag.replace(/vUv/g, "UV")}` });
// corte: a cabeça corre pelo arco e deixa a cauda; branco no fio, cor pra dentro, riscos finos
const CORTE = `uniform sampler2D uN; void main(){ float head = min(1.0, uK * 2.6), u = vUv.x, v = vUv.y;
  float tail = smoothstep(head - 0.75 + max(0.0, uK - 0.38) * 1.5, head, u) * step(u, head);
  float edge = pow(v, 2.2) * smoothstep(1.0, 0.93, v), ends = smoothstep(0.0, 0.12, u) * smoothstep(1.0, 0.9, u);
  float st = 0.72 + 0.28 * sin(v * 46.0 + uS * 9.0 + sin(u * 7.0) * 1.5);
  // 1: luz em raios (Paladino) · 2: ferro bruto, beirada comida (Bárbaro) · 3: dois fios finos (Ladino)
  float e1 = step(0.5, uE) * step(uE, 1.5), e2 = step(1.5, uE) * step(uE, 2.5), e3 = step(2.5, uE);
  st = mix(st, 0.45 + 0.75 * smoothstep(0.2, 0.9, 0.5 + 0.5 * sin(u * 84.0 + uS)), e1);
  float come = 0.16 + 0.12 * sin(u * 37.0 + uS * 5.0) + 0.08 * sin(u * 91.0 - uS * 3.0);
  edge = mix(edge, pow(v, 1.4) * smoothstep(1.0 - come * 0.2, 0.9 - come, v), e2);
  edge = mix(edge, smoothstep(0.07, 0.0, abs(v - 0.94)) + 0.7 * smoothstep(0.06, 0.0, abs(v - 0.66)), e3);
  // pincelada: a cauda se desfaz em fiapos seguindo a pintura, em vez de só clarear por igual
  float n = texture2D(uN, vec2(fract(u * 0.9 + uS) * 0.2 + 0.025, 0.05 + v * 0.15)).r;
  float some = smoothstep(uK * 1.5 - 0.55, uK * 1.5 - 0.1, n * 0.8 + 0.12 + v * 0.2);
  float a = tail * edge * ends * st * some * (0.75 + 0.6 * n) * (1.0 - smoothstep(0.7, 1.0, uK));
  gl_FragColor = vec4(mix(uC, vec3(1.0), smoothstep(0.8, 0.95, v) * 0.85) * 1.1, a); }`;
const LANCA = `void main(){ float u = vUv.x, y = abs(vUv.y - 0.5) * 2.0, head = min(1.0, uK * 4.0);
  float w = (1.0 - pow(u / max(head, 0.01), 3.0)) * step(u, head) * smoothstep(0.0, 0.3, u + uK * 0.2);
  w = max(w, 0.001);
  float a = smoothstep(w, w * 0.2, y) * step(0.01, w) * (1.0 - smoothstep(0.35, 1.0, uK));
  gl_FragColor = vec4(mix(uC, vec3(1.0), smoothstep(w * 0.3, 0.0, y) * 0.8), a * 0.9); }`;
const ONDA = `void main(){ float u = abs(vUv.x - 0.5) * 2.0, v = vUv.y;
  float a = smoothstep(1.0, 0.6, u) * smoothstep(0.0, 0.7, v) * smoothstep(1.0, 0.86, v) * (1.0 - uK) * (0.75 + 0.25 * sin(vUv.x * 60.0 + uS));
  gl_FragColor = vec4(mix(uC, vec3(1.0), smoothstep(0.6, 0.85, v) * 0.6), a); }`;

// ------------------------------------------------------------------ símbolos desenhados
const cabeca = (c: CanvasRenderingContext2D, x: number, y: number, r = 0.32) => { c.save(); c.translate(x, y); c.rotate(-0.38); c.beginPath(); c.ellipse(0, 0, r, r * 0.72, 0, 0, 7); c.fill(); c.restore(); }, haste = (c: CanvasRenderingContext2D, x: number, y0: number, y1: number) => { c.lineWidth = 0.09; line(c, x - 0.03, y0, x - 0.03, y1); };
const aro: Pen = (c) => { circ(c, 0, 0, 0.94); c.lineWidth = 0.02; circ(c, 0, 0, 0.84); };
const DESENHO: Record<string, Pen> = {
  desafio: (c) => { for (const s of [1, -1]) { c.save(); c.scale(s, 1); c.rotate(0.72); fill(c, 0, -0.98, 0.1, -0.8, 0.1, 0.34, -0.1, 0.34, -0.1, -0.8); fill(c, -0.32, 0.34, 0.32, 0.34, 0.28, 0.46, -0.28, 0.46); fill(c, -0.06, 0.46, 0.06, 0.46, 0.06, 0.74, -0.06, 0.74); circ(c, 0, 0.8, 0.1, true); c.restore(); } },
  boca: (c) => { c.lineWidth = 0.13; c.beginPath(); c.moveTo(-0.82, 0); c.quadraticCurveTo(0, 0.2, 0.82, 0); c.stroke(); c.lineWidth = 0.085; for (let i = -2; i <= 2; i++) line(c, i * 0.29 - 0.07, 0.36 - Math.abs(i) * 0.04, i * 0.29 + 0.07, -0.2 - Math.abs(i) * 0.02); c.lineWidth = 0.05; circ(c, 0, 0.03, 0.93); },
  folha: (c) => { c.beginPath(); c.moveTo(0.1, -0.95); c.bezierCurveTo(0.85, -0.3, 0.6, 0.45, -0.1, 0.62); c.bezierCurveTo(-0.75, 0.2, -0.55, -0.55, 0.1, -0.95); c.fill(); c.lineWidth = 0.08; line(c, -0.1, 0.55, -0.28, 0.95); c.globalCompositeOperation = "destination-out"; c.lineWidth = 0.06; line(c, 0.04, -0.66, -0.12, 0.6); for (let i = 0; i < 3; i++) (line(c, 0.02 - i * 0.03, -0.24 + i * 0.27, 0.32, -0.46 + i * 0.27), line(c, 0.02 - i * 0.03, -0.18 + i * 0.27, -0.3, -0.36 + i * 0.27)); },
  coracao: (c) => { c.beginPath(); c.moveTo(0, 0.86); c.bezierCurveTo(-1.25, 0.05, -0.85, -0.95, -0.3, -0.76); c.quadraticCurveTo(-0.08, -0.68, 0, -0.42); c.quadraticCurveTo(0.08, -0.68, 0.3, -0.76); c.bezierCurveTo(0.85, -0.95, 1.25, 0.05, 0, 0.86); c.fill(); },
  sol: (c) => { aro(c); c.lineWidth = 0.035; circ(c, 0, 0, 0.34); circ(c, 0, 0, 0.2, true); em(c, 16, (i) => fill(c, -0.05, -0.4, 0.05, -0.4, 0, i % 2 ? -0.6 : -0.8)); },
  asas: (c) => { for (const s of [1, -1]) { c.save(); c.scale(s, 1); for (let i = 0; i < 6; i++) { c.save(); c.translate(0.12, 0.12 - i * 0.03); c.rotate(-1.28 + i * 0.3); c.beginPath(); c.ellipse(0.46 + (5 - i) * 0.03, 0, 0.44 + (5 - i) * 0.02, 0.1, 0, 0, 7); c.fill(); c.restore(); } c.restore(); } c.lineWidth = 0.05; c.beginPath(); c.ellipse(0, -0.72, 0.24, 0.08, 0, 0, 7); c.stroke(); },
  vela: (c) => { c.beginPath(); c.moveTo(0, -0.95); c.bezierCurveTo(0.26, -0.55, 0.24, -0.3, 0, -0.26); c.bezierCurveTo(-0.24, -0.3, -0.26, -0.55, 0, -0.95); c.fill(); c.lineWidth = 0.05; line(c, 0, -0.26, 0, -0.1); fill(c, -0.2, -0.1, 0.2, -0.1, 0.2, 0.66, -0.2, 0.66); fill(c, -0.46, 0.66, 0.46, 0.66, 0.34, 0.82, -0.34, 0.82); },
  balanca: (c) => { aro(c); c.lineWidth = 0.07; line(c, 0, -0.62, 0, 0.56); line(c, -0.26, 0.6, 0.26, 0.6); line(c, -0.56, -0.3, 0.56, -0.54); c.lineWidth = 0.035; for (const [x, y] of [[-0.56, -0.3], [0.56, -0.54]]) { line(c, x, y, x - 0.2, y + 0.48); line(c, x, y, x + 0.2, y + 0.48); c.beginPath(); c.arc(x, y + 0.48, 0.24, 0, PI); c.fill(); } },
  cruz: (c) => { aro(c); fill(c, -0.09, -0.72, 0.09, -0.72, 0.09, -0.2, 0.46, -0.2, 0.46, -0.02, 0.09, -0.02, 0.09, 0.72, -0.09, 0.72, -0.09, -0.02, -0.46, -0.02, -0.46, -0.2, -0.09, -0.2); em(c, 4, () => line(c, 0.5, 0.5, 0.62, 0.62)); },
  mais: (c) => fill(c, -0.24, -0.8, 0.24, -0.8, 0.24, -0.24, 0.8, -0.24, 0.8, 0.24, 0.24, 0.24, 0.24, 0.8, -0.24, 0.8, -0.24, 0.24, -0.8, 0.24, -0.8, -0.24, -0.24, -0.24),
  // ---- Bardo: notas, clave, pausa, repetição, tambor, careta e roda
  nota: (c) => { cabeca(c, -0.3, 0.6); haste(c, 0.02, 0.52, -0.78); c.beginPath(); c.moveTo(0.02, -0.82); c.bezierCurveTo(0.14, -0.4, 0.66, -0.34, 0.42, 0.24); c.bezierCurveTo(0.46, -0.1, 0.2, -0.2, 0.02, -0.3); c.closePath(); c.fill(); },
  nota2: (c) => { cabeca(c, -0.56, 0.6, 0.27); cabeca(c, 0.4, 0.44, 0.27); haste(c, -0.28, 0.54, -0.6); haste(c, 0.68, 0.38, -0.76); fill(c, -0.34, -0.62, 0.74, -0.84, 0.74, -0.52, -0.34, -0.3); },
  nota3: (c) => { cabeca(c, -0.1, 0.56, 0.34); haste(c, 0.26, 0.5, -0.84); },
  torta: (c) => { c.save(); c.rotate(0.5); cabeca(c, -0.2, 0.5); c.restore(); c.lineWidth = 0.13; line(c, -0.02, 0.5, 0.2, 0.18, -0.06, -0.06, 0.24, -0.36, 0.02, -0.56, 0.3, -0.86); c.lineWidth = 0.1; line(c, -0.8, -0.7, -0.5, -0.4); line(c, -0.5, -0.7, -0.8, -0.4); },
  clave: (c) => { aro(c); c.lineWidth = 0.018; for (let i = -2; i <= 2; i++) line(c, -0.72, i * 0.16, 0.72, i * 0.16); c.lineWidth = 0.075; c.beginPath(); c.moveTo(0.02, 0.1); c.bezierCurveTo(0.2, 0.0, 0.3, 0.28, 0.06, 0.32); c.bezierCurveTo(-0.3, 0.36, -0.36, -0.02, -0.06, -0.2); c.bezierCurveTo(0.24, -0.4, 0.2, -0.72, 0.06, -0.7); c.bezierCurveTo(-0.1, -0.66, -0.06, -0.3, 0.0, 0.0); c.lineTo(0.09, 0.52); c.bezierCurveTo(0.1, 0.72, -0.16, 0.72, -0.16, 0.56); c.stroke(); c.beginPath(); c.arc(-0.12, 0.56, 0.07, 0, 7); c.fill(); },
  bis: (c) => { c.lineWidth = 0.09; line(c, 0.5, -0.7, 0.5, 0.7); c.lineWidth = 0.2; line(c, 0.74, -0.7, 0.74, 0.7); for (const y of [-0.24, 0.24]) c.beginPath(), c.arc(0.24, y, 0.11, 0, 7), c.fill(); c.lineWidth = 0.1; c.beginPath(); c.arc(-0.36, 0, 0.36, -1.2, 3.6); c.stroke(); fill(c, -0.42, -0.62, -0.02, -0.4, -0.4, -0.12); },
  fermata: (c) => { aro(c); c.lineWidth = 0.13; line(c, -0.14, -0.62, 0.16, -0.26, -0.1, -0.02, 0.18, 0.3); c.lineWidth = 0.11; c.beginPath(); c.moveTo(0.18, 0.3); c.bezierCurveTo(-0.24, 0.14, -0.26, 0.44, 0.04, 0.64); c.stroke(); },
  tambor: (c) => { aro(c); c.lineWidth = 0.05; for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; line(c, cos(a) * 0.4, sin(a) * 0.4, cos(a + 0.2) * 0.78, sin(a + 0.2) * 0.78), line(c, cos(a) * 0.4, sin(a) * 0.4, cos(a - 0.2) * 0.78, sin(a - 0.2) * 0.78); } c.lineWidth = 0.06; circ(c, 0, 0, 0.38); c.beginPath(); c.arc(0, 0, 0.16, 0, 7); c.fill(); },
  avante: (c) => { for (const y of [-0.62, -0.08, 0.46]) fill(c, 0, y - 0.24, 0.66, y + 0.26, 0.66, y + 0.52, 0, y + 0.04, -0.66, y + 0.52, -0.66, y + 0.26); },
  mascara: (c) => { c.beginPath(); c.moveTo(-0.72, -0.62); c.quadraticCurveTo(0, -0.4, 0.72, -0.62); c.bezierCurveTo(0.8, 0.2, 0.44, 0.8, 0, 0.86); c.bezierCurveTo(-0.44, 0.8, -0.8, 0.2, -0.72, -0.62); c.fill(); c.globalCompositeOperation = "destination-out"; for (const s of [1, -1]) { c.beginPath(); c.moveTo(s * 0.16, -0.12); c.quadraticCurveTo(s * 0.34, -0.42, s * 0.54, -0.18); c.quadraticCurveTo(s * 0.34, -0.2, s * 0.16, -0.12); c.fill(); } c.beginPath(); c.moveTo(-0.46, 0.14); c.quadraticCurveTo(0, 0.34, 0.46, 0.14); c.quadraticCurveTo(0.24, 0.68, 0, 0.66); c.quadraticCurveTo(-0.24, 0.68, -0.46, 0.14); c.fill(); c.globalCompositeOperation = "source-over"; },
  roda: (c) => { aro(c); for (let i = 0; i < 7; i++) { c.save(); c.rotate((i / 7) * 2 * PI); c.beginPath(); c.arc(0, -0.6, 0.085, 0, 7); c.fill(); c.lineWidth = 0.075; line(c, 0, -0.5, 0.02, -0.28); c.lineWidth = 0.05; line(c, -0.24, -0.5, 0, -0.44, 0.24, -0.5); line(c, 0.02, -0.28, -0.1, -0.12); line(c, 0.02, -0.28, 0.14, -0.14); c.restore(); } },
  // ---- Ladino: adaga em pé, a brecha (losango partido) e a ampulheta
  adaga: (c) => { fill(c, 0, -0.92, 0.17, -0.6, 0.13, 0.22, -0.13, 0.22, -0.17, -0.6); fill(c, -0.42, 0.22, 0.42, 0.22, 0.34, 0.38, -0.34, 0.38); fill(c, -0.09, 0.38, 0.09, 0.38, 0.09, 0.74, -0.09, 0.74); c.beginPath(); c.arc(0, 0.83, 0.12, 0, 7); c.fill(); },
  brecha: (c) => { fill(c, -0.1, -0.86, 0.02, -0.3, -0.12, 0.02, 0.0, 0.34, -0.12, 0.86, -0.62, 0); fill(c, 0.1, -0.86, 0.62, 0, 0.08, 0.86, 0.2, 0.34, 0.08, 0.02, 0.22, -0.3); },
  ampulheta: (c) => { aro(c); c.lineWidth = 0.07; line(c, -0.42, -0.62, 0.42, -0.62), line(c, -0.42, 0.62, 0.42, 0.62); fill(c, -0.34, -0.56, 0.34, -0.56, 0.04, 0, 0.34, 0.56, -0.34, 0.56, -0.04, 0); c.globalCompositeOperation = "destination-out"; fill(c, -0.2, -0.49, 0.2, -0.49, 0.1, -0.3, -0.1, -0.3); fill(c, -0.09, 0.2, 0.09, 0.2, 0.2, 0.34, -0.2, 0.34); c.globalCompositeOperation = "source-over"; },
  escudo: (c) => { c.lineWidth = 0.09; c.beginPath(); c.moveTo(-0.66, -0.7); c.quadraticCurveTo(0, -0.52, 0.66, -0.7); c.quadraticCurveTo(0.74, 0.3, 0, 0.88); c.quadraticCurveTo(-0.74, 0.3, -0.66, -0.7); c.stroke(); c.globalAlpha = 0.35; c.fill(); c.globalAlpha = 1; fill(c, -0.07, -0.42, 0.07, -0.42, 0.07, 0.5, -0.07, 0.5); fill(c, -0.36, -0.2, 0.36, -0.2, 0.36, -0.06, -0.36, -0.06); },
  quebrado: (c) => { DESENHO.escudo(c); c.globalCompositeOperation = "destination-out"; c.lineWidth = 0.11; line(c, 0.2, -0.9, -0.1, -0.3, 0.22, 0.0, -0.14, 0.4, 0.06, 0.95); },
  espada: (c) => { fill(c, 0, -0.95, 0.11, -0.74, 0.11, 0.3, -0.11, 0.3, -0.11, -0.74); fill(c, -0.42, 0.3, 0.42, 0.3, 0.36, 0.44, -0.36, 0.44); fill(c, -0.06, 0.44, 0.06, 0.44, 0.06, 0.78, -0.06, 0.78); circ(c, 0, 0.84, 0.1, true); },
  mira: (c) => { circ(c, 0, 0, 0.8); c.lineWidth = 0.025; circ(c, 0, 0, 0.45); em(c, 4, () => { fill(c, -0.06, -0.98, 0.06, -0.98, 0, -0.5); line(c, 0.24, -0.5, 0.5, -0.5, 0.5, -0.24); }); circ(c, 0, 0, 0.08, true); },
  olho: (c) => { c.lineWidth = 0.08; c.beginPath(); c.moveTo(-0.9, 0); c.quadraticCurveTo(0, -0.78, 0.9, 0); c.quadraticCurveTo(0, 0.78, -0.9, 0); c.stroke(); circ(c, 0, 0, 0.27); circ(c, 0, 0, 0.13, true); em(c, 3, (i) => i < 3 && line(c, -0.26 + i * 0.001, -0.62, -0.32, -0.88)); },
  pata: (c) => { c.beginPath(); c.ellipse(0, 0.28, 0.46, 0.4, 0, 0, 7); c.fill(); for (const [x, y, r] of [[-0.56, -0.14, 0.17], [-0.2, -0.42, 0.19], [0.2, -0.42, 0.19], [0.56, -0.14, 0.17]]) { circ(c, x, y, r, true); fill(c, x - 0.06, y - r, x + 0.06, y - r, x * 1.14, y - r - 0.24); } },
  gota: (c) => { c.beginPath(); c.moveTo(0, -0.88); c.bezierCurveTo(0.2, -0.4, 0.58, -0.02, 0.58, 0.34); c.arc(0, 0.34, 0.58, 0, PI); c.bezierCurveTo(-0.58, -0.02, -0.2, -0.4, 0, -0.88); c.fill(); },
  floco: (c) => { c.lineWidth = 0.05; em(c, 6, () => { line(c, 0, 0, 0, -0.92); line(c, -0.18, -0.74, 0, -0.56, 0.18, -0.74); line(c, -0.14, -0.46, 0, -0.32, 0.14, -0.46); }); c.lineWidth = 0.025; circ(c, 0, 0, 0.5); },
  runa: (c) => { aro(c); c.lineWidth = 0.03; em(c, 3, () => line(c, 0, -0.8, 0.69, 0.4, -0.69, 0.4, 0, -0.8)); c.rotate(PI / 3); line(c, 0, -0.8, 0.69, 0.4, -0.69, 0.4, 0, -0.8); c.rotate(-PI / 3); em(c, 12, (i) => { c.lineWidth = 0.022; line(c, -0.03, -0.92, 0.03, -0.87); if (i % 2) line(c, 0, -0.92, 0, -0.86); }); circ(c, 0, 0, 0.26); circ(c, 0, 0, 0.07, true); },
  estrela: (c) => em(c, 4, () => fill(c, 0, -0.95, 0.14, -0.14, 0, 0, -0.14, -0.14)),
  chama: (c) => { c.beginPath(); c.moveTo(0.02, -0.95); c.bezierCurveTo(0.16, -0.45, 0.62, -0.3, 0.58, 0.24); c.bezierCurveTo(0.54, 0.7, 0.24, 0.86, 0, 0.86); c.bezierCurveTo(-0.34, 0.86, -0.6, 0.6, -0.56, 0.2); c.bezierCurveTo(-0.52, -0.06, -0.34, -0.14, -0.3, -0.42); c.bezierCurveTo(-0.12, -0.3, -0.08, -0.16, -0.06, -0.02); c.bezierCurveTo(0.1, -0.3, 0.1, -0.6, 0.02, -0.95); c.fill(); },
};
const TEX = new Map<string, THREE.Texture>();
export function simbolo(id: string) {
  const ok = TEX.get(id);
  if (ok) return ok;
  const cv = document.createElement("canvas"), n = 256;
  cv.width = cv.height = n;
  const c = cv.getContext("2d")!;
  c.translate(n / 2, n / 2);
  c.scale(n / 2 - 14, n / 2 - 14);
  c.strokeStyle = c.fillStyle = "#fff";
  c.lineWidth = 0.05;
  c.lineJoin = c.lineCap = "round";
  c.shadowColor = "rgba(255,255,255,.75)";
  c.shadowBlur = 9;
  (id[0] === "@" ? SELOS[id.slice(1)] : DESENHO[id])(c); // @ = selo próprio de uma habilidade
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  TEX.set(id, t);
  return t;
}

export class FxHeroi {
  private fila: { t: number; f: () => void }[] = [];
  corte = 0; // feitio do rastro de corte: 0 aço · 1 luz · 2 bruto · 3 fio duplo
  constructor(readonly V: VFX) {}
  // agenda no tempo do jogo (segundos)
  em(t: number, f: () => void) {
    this.fila.push({ t, f });
  }
  update(dt: number) {
    for (const q of [...this.fila]) if ((q.t -= dt) <= 0) this.fila.splice(this.fila.indexOf(q), 1), q.f();
  }
  limpa() {
    this.fila = [];
  }

  // corte em arco: de `de` até `ate` graus (0 = frente, + = esquerda), com o plano tombado em `tilt`
  lua(p: V3, yaw: number, cor: string, o: { r?: number; de?: number; ate?: number; tilt?: number; y?: number; dur?: number; larg?: number; follow?: V3 } = {}) {
    const { r = 1.7, de = -95, ate = 95, tilt = 0, y = 0.85, dur = 0.34, larg = 0.55 } = o, n = 56, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, a = (de + (ate - de) * u) * DEG, w = larg * (0.35 + 0.65 * sin(u * PI));
      for (const k of [0, 1]) pos.push(sin(a) * (r - w * (1 - k)), 0, cos(a) * (r - w * (1 - k))), uv.push(u, k);
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)).setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)).setIndex(idx);
    const m = luz(CORTE, { uN: { value: folhaFx() }, uE: { value: this.corte }, uC: { value: new THREE.Color(cor) }, uK: { value: 0 }, uS: { value: rnd() * 9 } }), q = new THREE.Mesh(g, m), box = new THREE.Group();
    q.rotation.set(0, yaw, tilt * DEG, "YXZ");
    q.position.y = y;
    q.frustumCulled = false;
    box.add(q);
    box.position.copy(p);
    return this.V.addTimed(box, dur, (_o, k) => (m.uniforms.uK.value = k), o.follow);
  }
  // estocada, flecha ou raio de luz reto
  lanca(p: V3, dir: V3, cor: string, len = 2.6, larg = 0.42, dur = 0.3) {
    const g = new THREE.Group(), m = luz(LANCA, { uC: { value: new THREE.Color(cor) }, uK: { value: 0 }, uS: { value: 0 } });
    for (const a of [0, PI / 2]) g.add(new THREE.Mesh(new THREE.PlaneGeometry(len, larg).translate(len / 2, 0, 0).rotateX(a), m));
    g.position.copy(p);
    g.quaternion.setFromUnitVectors(v(1, 0, 0), dir.clone().normalize());
    this.V.addTimed(g, dur, (_o, k) => (m.uniforms.uK.value = k));
  }
  // onda de grito: arcos que saem da boca e abrem pra frente
  onda(p: V3, yaw: number, cor: string, alcance = 3, abre = 70, y = 1.1, n = 3) {
    for (let i = 0; i < n; i++) this.em(i * 0.09, () => {
      const g = new THREE.RingGeometry(0.72, 1, 30, 1, PI / 2 - abre * DEG, abre * 2 * DEG), uv = g.getAttribute("uv"), ps = g.getAttribute("position");
      for (let k = 0; k < uv.count; k++) { const x = ps.getX(k), z = ps.getY(k), r = Math.hypot(x, z); uv.setXY(k, 0.5 + (Math.atan2(x, z) / DEG / abre) * 0.5, (r - 0.72) / 0.28); }
      g.rotateX(PI / 2);
      const m = luz(ONDA, { uC: { value: new THREE.Color(cor) }, uK: { value: 0 }, uS: { value: rnd() * 6 } }), q = new THREE.Mesh(g, m), box = new THREE.Group();
      q.rotation.y = yaw;
      box.add(q);
      box.position.copy(p).setY(y);
      this.V.addTimed(box, 0.42, (o, k) => (o.scale.setScalar(0.35 + (alcance - 0.35) * (1 - (1 - k) ** 2)), (m.uniforms.uK.value = k), (o.position.y = y * (1 - k * 0.6))));
    });
  }
  // símbolo aceso no chão
  glifo(p: V3, id: string, cor: string, r = 1.2, dur = 0.9, o: { gira?: number; follow?: V3; op?: number; yaw?: number } = {}) {
    const mk = (c: string) => new THREE.MeshBasicMaterial({ map: simbolo(id), color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
    const m = mk(cor), h = mk("#ffffff"), g = new THREE.Group(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), m), w = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), h);
    w.position.y = 0.01;
    g.add(q, w);
    g.position.copy(p).setY(0.07);
    return this.V.addTimed(g, dur, (x, k, t) => {
      const s = r * (1 - (1 - min(1, t / 0.16)) ** 3) * (1 + k * 0.06), a = min(1, t * 12) * (k > 0.7 ? (1 - k) / 0.3 : 1) * (o.op ?? (/^(pata|chama|@machadada|@teimosia|@furia|@agua-benta)$/.test(id) ? 0.5 : 1));
      x.position.y = 0.07;
      x.scale.setScalar(max(0.01, s));
      x.rotation.y = (o.yaw ?? 0) + t * (o.gira ?? 0.5);
      m.opacity = a * (0.56 + 0.1 * sin(t * 9)), (h.opacity = a * max(0, 1 - t / 0.3) * 0.32 + a * 0.05); // selo é tinta de luz no chão, não holofote
    }, o.follow);
  }
  // um desenho pequeno solto no ar: anda, balança e some (notas de música)
  voa(p: V3, id: string, cor: string, vel: V3, dur = 0.9, tam = 0.2, o: { reto?: boolean; op?: number } = {}) {
    const mk = (c: string) => new THREE.Sprite(new THREE.SpriteMaterial({ map: simbolo(id), color: c, transparent: true, depthWrite: false })), g = new THREE.Group(), b = mk("#120c1c"), a = mk(cor), s = rnd() * 6.28, y0 = p.y;
    b.scale.setScalar(1.3), (a.position.z = 0.01), g.add(b, a), g.position.copy(p);
    g.children.forEach((c, i) => (c.renderOrder = 12 + i));
    this.V.addTimed(g, dur, (x, k, t) => {
      x.position.set(p.x + vel.x * t + (o.reto ? 0 : sin(t * 5 + s) * 0.1), y0 + vel.y * t, p.z + vel.z * t);
      x.scale.setScalar(tam * min(1, 0.4 + t * 8));
      const al = (o.op ?? 1) * (o.reto ? 1 : min(1, t * 10) * (k > 0.55 ? (1 - k) / 0.45 : 1));
      (b.material.opacity = al * 0.55), (a.material.opacity = al), (a.material.rotation = b.material.rotation = sin(t * 4 + s) * 0.25);
    });
  }
  // brasão que aparece sobre a cabeça e acompanha o personagem
  brasao(follow: V3, id: string, cor: string, dur = 1, tam = 0.62) {
    const mk = (c: string, b: THREE.Blending) => new THREE.Sprite(new THREE.SpriteMaterial({ map: simbolo(id), color: c, transparent: true, blending: b, depthWrite: false, depthTest: false }));
    const g = new THREE.Group(), back = mk("#1a1008", THREE.NormalBlending), a = mk(cor, THREE.NormalBlending), b = mk("#ffffff", THREE.AdditiveBlending);
    back.scale.setScalar(1.18), g.add(back, a, b);
    g.children.forEach((c, i) => (c.renderOrder = 20 + i));
    this.V.addTimed(g, dur, (o, k, t) => {
      const pop = t < 0.12 ? (t / 0.12) * 1.25 : 1 + 0.25 * max(0, 1 - (t - 0.12) / 0.12), al = k > 0.7 ? (1 - k) / 0.3 : 1;
      o.position.y += 2.75 + k * 0.28;
      o.scale.setScalar(tam * pop);
      back.material.opacity = al * 0.55, (a.material.opacity = al), (b.material.opacity = max(0, 1 - t / 0.3) * 0.9);
    }, follow);
  }
  // fagulhas pra todo lado (ou num jato)
  jorro(p: V3, cor: string, n = 14, vel = 3, dir?: V3, o: { size?: number; grav?: number; life?: number; branco?: string } = {}) {
    for (let i = 0; i < n; i++) {
      const d = v(sorte(1), rnd() * 0.8 - 0.1, sorte(1)).normalize();
      if (dir) d.multiplyScalar(0.45).add(dir).normalize();
      this.V.spark({ pos: p.clone().add(v(sorte(0.2), sorte(0.2), sorte(0.2))), vel: d.multiplyScalar(vel * (0.5 + rnd())), color: o.branco ?? claro(cor), color2: cor, life: (o.life ?? 0.45) * (0.7 + rnd() * 0.6), size: o.size ?? 3, drag: 2.4, gravity: o.grav ?? 4 });
    }
  }
  // luz que sobe em volta
  sobe(p: V3, cor: string, n = 18, r = 0.7, vel = 1.6, o: { size?: number; life?: number; branco?: string } = {}) {
    for (let i = 0; i < n; i++) { const a = rnd() * 2 * PI, q = r * (0.5 + rnd() * 0.5); this.V.spark({ pos: v(p.x + cos(a) * q, 0.1 + rnd() * 0.5, p.z + sin(a) * q), vel: v(-sin(a) * 0.7, vel * (0.6 + rnd() * 0.8), cos(a) * 0.7), color: o.branco ?? "#ffffff", color2: cor, life: (o.life ?? 0.8) * (0.7 + rnd() * 0.6), size: o.size ?? 3.4, drag: 0.7 }); }
  }
  // luz que vem de fora e se junta num ponto
  junta(p: () => V3, cor: string, t = 0.16, n = 14, r = 0.8, size = 3.2) {
    for (let i = 0; i < n; i++) this.em(rnd() * t * 0.6, () => { const q = p(), d = v(sorte(1), sorte(1), sorte(1)).normalize().multiplyScalar(r * (0.6 + rnd() * 0.6)); this.V.spark({ pos: q.clone().add(d), vel: d.clone().multiplyScalar(-1 / t), color: cor, color2: "#ffffff", life: t, size, drag: 0 }); });
  }
  fumaca(p: V3, cor: string, n = 10, vel = 1, size = 6, o: { sobe?: number; r?: number; cor2?: string; life?: number; dir?: V3 } = {}) {
    for (let i = 0; i < Math.ceil(n * 0.75); i++) { const a = rnd() * 2 * PI, d = v(cos(a) * vel * rnd(), (o.sobe ?? 0.7) * (0.4 + rnd()), sin(a) * vel * rnd()); if (o.dir) d.add(o.dir); this.V.puff({ pos: v(p.x + cos(a) * (o.r ?? 0.3) * rnd(), max(0.08, p.y + sorte(0.3)), p.z + sin(a) * (o.r ?? 0.3) * rnd()), vel: d, color: cor, color2: o.cor2 ?? cor, life: (o.life ?? 0.7) * (0.7 + rnd() * 0.6), size: size * (1.15 + rnd() * 0.9), drag: 1.6, fumo: true }); }
  }
  // fumaça de magia: corpo colorido, miolo claro e fagulha. Fumaça escura no chão de pedra parece sujeira, não efeito
  nevoa(p: V3, clara: string, funda: string, n = 12, vel = 1, size = 8, o: { sobe?: number; r?: number; life?: number } = {}) {
    this.fumaca(p, funda, Math.ceil(n * 0.6), vel, size, { ...o, cor2: funda });
    this.fumaca(p, clara, Math.ceil(n * 0.7), vel * 0.8, size * 0.6, { ...o, cor2: funda, r: (o.r ?? 0.3) * 0.7 });
    for (let i = 0; i < n * 0.6; i++) { const a = rnd() * 6.28, q = (o.r ?? 0.3) * 1.4; this.V.spark({ pos: v(p.x + cos(a) * q, p.y + sorte(0.4), p.z + sin(a) * q), vel: v(cos(a) * vel, 0.8 + rnd(), sin(a) * vel), color: "#ffffff", color2: clara, life: 0.35 + rnd() * 0.3, size: 3.6, drag: 1.6 }); }
  }
  // folhas, penas, lascas: pedacinhos com peso
  lascas(p: V3, cores: string[], n = 12, vel = 3, o: { grav?: number; size?: number; life?: number; dir?: V3 } = {}) {
    for (let i = 0; i < n; i++) { const d = v(sorte(2) * vel, vel * (0.5 + rnd()), sorte(2) * vel); if (o.dir) d.addScaledVector(o.dir, vel); this.V.puff({ pos: p.clone().add(v(sorte(0.3), sorte(0.3), sorte(0.3))), vel: d, color: cores[i % cores.length], life: (o.life ?? 0.7) * (0.7 + rnd() * 0.6), size: (o.size ?? 3) * (0.7 + rnd() * 0.6), gravity: o.grav ?? 9, drag: 1.4 }); }
  }
  // espada de luz que despenca do céu
  espadaDoCeu(p: V3, cor: string, cai = 0.19, fica = 0.5) {
    const g = new THREE.Group(), mk = (c: string, op: number, s: number) => {
      const sh = new THREE.Shape();
      for (const [i, [x, y]] of [[0, 0], [0.17, 0.4], [0.17, 2.1], [0.6, 2.1], [0.6, 2.28], [0.09, 2.28], [0.09, 2.85], [-0.09, 2.85], [-0.09, 2.28], [-0.6, 2.28], [-0.6, 2.1], [-0.17, 2.1], [-0.17, 0.4]].entries()) i ? sh.lineTo(x * s, y) : sh.moveTo(x, y);
      return new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }));
    };
    const parts = [mk(cor, 0.8, 1.5), mk("#fffbe8", 1, 0.8), mk(cor, 0.5, 1.5)];
    parts[2].rotation.y = PI / 2;
    g.add(...parts);
    g.position.copy(p);
    const op = parts.map((m) => (m.material as THREE.MeshBasicMaterial).opacity);
    this.V.addTimed(g, cai + fica, (o, _k, t) => {
      o.position.y = t < cai ? 7 * (1 - (t / cai) ** 2) : 0;
      const a = t < cai ? 1 : 1 - (t - cai) / fica;
      parts.forEach((m, i) => ((m.material as THREE.MeshBasicMaterial).opacity = op[i] * a));
    });
  }
  // placas de luz rodando em volta do corpo
  // rede com pesos: voa se abrindo até o ponto, cai em cima e fica
  rede(de: V3, a: V3, voa: number, fica: number, r = 1.45) {
    const g = new THREE.Group(), pts: number[] = [], N = 12, R = 5, at = (i: number, k: number) => { const u = (i / N) * 2 * PI + (k % 2) * 0.13; return [sin(u) * (k / R), 0, cos(u) * (k / R)]; };
    for (let i = 0; i < N; i++) for (let k = 0; k < R; k++) pts.push(...at(i, k), ...at(i, k + 1), ...at(i, k + 1), ...at(i + 1, k + 1));
    const seg = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 5).rotateX(PI / 2), new THREE.MeshStandardMaterial({ color: "#d8c094", roughness: 1, transparent: true }), pts.length / 6), o = new THREE.Object3D();
    for (let i = 0; i < pts.length; i += 6) { const p = v(pts[i], 0, pts[i + 2]), q = v(pts[i + 3], 0, pts[i + 5]); o.position.copy(p).add(q).multiplyScalar(0.5); o.lookAt(q); o.scale.set(1, 1, p.distanceTo(q)); o.updateMatrix(); seg.setMatrixAt(i / 6, o.matrix); }
    const peso = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshStandardMaterial({ color: "#5a5048", roughness: 0.8, transparent: true }), N);
    for (let i = 0; i < N; i++) { const [x, , z] = at(i, R); o.position.set(x, 0, z), o.scale.setScalar(1), o.rotation.set(0, 0, 0), o.updateMatrix(), peso.setMatrixAt(i, o.matrix); }
    for (const m of [seg, peso]) (m.frustumCulled = false), (m.castShadow = true);
    g.add(seg, peso);
    g.position.copy(de);
    const s0 = de.clone(), end = voa + fica;
    this.V.addTimed(g, end, (x, _k, t) => {
      const u = min(1, t / voa), cai = min(1, max(0, t - voa) / 0.14);
      x.position.lerpVectors(s0, a, u).setY((s0.y + 0.55) * (1 - u) + 0.75 * u + sin(u * PI) * 0.6 - 0.66 * cai);
      x.scale.set(0.2 + (r - 0.2) * u, 1, 0.2 + (r - 0.2) * u);
      x.rotation.set((1 - u) * 1.1, u * 5, 0);
      const al = min(1, (end - t) / 0.35);
      (seg.material as THREE.MeshStandardMaterial).opacity = al, ((peso.material as THREE.MeshStandardMaterial).opacity = al);
    });
  }
  roda(follow: V3, id: string, cor: string, n = 3, dur = 1.2, r = 0.85, y = 0.95, tam = 0.5) {
    const g = new THREE.Group(), ms: THREE.MeshBasicMaterial[] = [];
    for (let i = 0; i < n; i++) {
      const m = new THREE.MeshBasicMaterial({ map: simbolo(id), color: cor, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.AdditiveBlending }), q = new THREE.Mesh(new THREE.PlaneGeometry(tam * 2, tam * 2), m), a = (i / n) * 2 * PI;
      q.position.set(sin(a) * r, y, cos(a) * r), (q.rotation.y = a), ms.push(m), g.add(q);
    }
    this.V.addTimed(g, dur, (o, k, t) => ((o.rotation.y = t * 4.2), o.scale.setScalar(0.6 + 0.4 * min(1, t * 6)), ms.forEach((m) => (m.opacity = min(1, t * 8) * (k > 0.7 ? (1 - k) / 0.3 : 1)))), follow);
  }
}

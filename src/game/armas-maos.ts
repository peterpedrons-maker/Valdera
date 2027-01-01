import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { TemaS } from "./armas-suporte";
import type { Tema } from "./oficina-armas";
import { alongZ, blade, carved, ext, paintGeo, type Geo, type V3 } from "./rig";
import { box, cone, ell, markShiny, ring, type Prim } from "./sculpt";

// As armas que vieram depois da oficina (ARMAS-MAOS.md) e o que vai na mão esquerda quando a arma é um conjunto. Metal, pano, pedra, guarda e enfeite vêm do tema das outras
// armas; a FORMA é daqui. As Espadas Gêmeas são a Espada Longa mais curta, e as Bestas Leves saem da besta grande (oficina-armas.ts).
const PI = Math.PI, Q = [1, -1];
const FIO: Record<number, [string, string]> = { 48: ["#b0a290", "#75675a"], 49: ["#eec078", "#a8733a"], 50: ["#eef3f8", "#a9b6c5"] };
for (const l of Object.values(FIO)) markShiny(0.8, ...l);
const une = (l: Geo[]): Geo => { const g = l.map((q) => (q.index ? (q.toNonIndexed() as Geo) : q)); for (const q of g) for (const a of Object.keys(q.attributes)) if (!g.every((o) => o.attributes[a])) q.deleteAttribute(a); return mergeGeometries(g)!; };
const cadeia = (p: [V3, number][], c: string, k = 0.006): Prim[] => p.slice(1).map((q, i) => cone(p[i][0], q[0], p[i][1], q[1], c, k));
const roda = (n: number, f: (c: number, s: number, i: number) => Prim | Prim[], a0 = 0): Prim[] => Array.from({ length: n }, (_, i) => f(Math.cos(a0 + (i / n) * PI * 2), Math.sin(a0 + (i / n) * PI * 2), i)).flat();
const cabo = (s: TemaS, a: number, b: number, r: number, n: number): Prim[] => [cone([0, 0, a], [0, 0, b], r, r * 1.06, s.r, 0.004), ...Array.from({ length: n }, (_, i) => ell([0, 0, b + ((i + 0.6) / n) * (a - b)], [r * 1.24, r * 1.24, 0.0095], s.r2, 0.003))];
const fioDe = (v: number, t?: Tema): [string, string] => (t ? (t.lam ?? t.fio) : FIO[v] ?? FIO[50]);
const reta = (t: number) => (1 - 0.16 * t) * (t < 0.84 ? 1 : Math.max(0, (1 - t) / 0.16));
const pomo = (s: TemaS, z: number, k: number, t?: Tema): Prim[] => (t ? t.pomo(z, k) : [ell([0, 0, z], [0.034 * k, 0.032 * k, 0.032 * k], s.g, 0.006), ell([0, 0, z - 0.026 * k], [0.013 * k, 0.013 * k, 0.013 * k], s.x, 0.001)]);
const guarda = (s: TemaS, W: number, z: number, k: number, t?: Tema): Prim[] => (t ? t.guarda(W, z, k) : [box([0, 0, z], [W * 0.92, 0.02 * k, 0.016 * k], s.g, 0.007), ...Q.map((q) => ell([q * W * 0.92, 0, z + 0.004], [0.021 * k, 0.021 * k, 0.023 * k], s.g, 0.005)), ell([0, 0, z], [0.022 * k, 0.03 * k, 0.022 * k], s.x, 0.001)]);
// risco no meio da lâmina
const canal = (s: TemaS, z0: number, len: number, r: number): Prim => cone([0, 0, z0], [0, 0, z0 + len], r, r * 0.4, s.gd, 0.001, { sz: 2.1 });

// ESPADA LONGA: entre a espada do Paladino e o montante. Lâmina comprida e fina, guarda de cruz
export function buildLonga(s: TemaS, v: number, t?: Tema, len = 0.86): Geo {
  const f = fioDe(v, t);
  return une([blade(len, 0.115, (q) => (t ? t.meia(q) : reta(q)) * 0.047, 0.0155, f[0], f[1], 50), carved([canal(s, 0.12, 0.46, 0.008), ...guarda(s, 0.145, 0.1, 0.8, t)], 0.0088), carved([...cabo(s, 0.075, -0.13, 0.0245, 3), ...pomo(s, -0.165, 0.95, t)], 0.0092)]);
}
// ESPADA CURTA: folha larga e curta, pra fincar
export function buildCurta(s: TemaS, v: number, t?: Tema): Geo {
  const f = fioDe(v, t), folha = (q: number) => (0.86 + 0.3 * Math.sin(Math.min(1, q * 1.3) * PI * 0.7)) * (q < 0.72 ? 1 : Math.max(0, (1 - q) / 0.28));
  return une([blade(0.5, 0.095, (q) => (v % 2 && t ? t.meia(q) : folha(q)) * 0.046, 0.015, f[0], f[1], 44), carved([canal(s, 0.1, 0.26, 0.009), ...guarda(s, 0.088, 0.08, 0.62, t)], 0.0074), carved([...cabo(s, 0.062, -0.082, 0.0215, 3), ...pomo(s, -0.108, 0.78, t)], 0.0072)]);
}
// ADAGA DE APARAR: lâmina fina e dois ganchos compridos na guarda, que prendem a arma do outro
export function buildAparo(s: TemaS, v: number, t?: Tema): Geo {
  const f = fioDe(v, t), g: Prim[] = [box([0, 0, 0.066], [0.05, 0.019, 0.014], s.g, 0.006), ell([0, 0.012, 0.066], [0.018, 0.018, 0.018], s.x, 0.001), ring([0, 0.034, 0.04], 0.026, 0.006, s.g, 0.002)];
  for (const q of Q) g.push(...cadeia([[[q * 0.045, 0, 0.066], 0.0125], [[q * 0.088, 0, 0.08], 0.0115], [[q * 0.1, 0, 0.13], 0.01], [[q * 0.082, 0, 0.19], 0.0075], [[q * 0.092, 0, 0.222], 0.002]], s.g), ell([q * 0.1, 0, 0.128], [0.0125, 0.0125, 0.0085], s.r2, 0.002));
  return une([blade(0.36, 0.075, (q) => (1 - 0.35 * q) * (q < 0.8 ? 1 : (1 - q) / 0.2) * 0.025, 0.012, f[0], f[1], 34), carved([canal(s, 0.08, 0.22, 0.0055), ...g], 0.0066), carved([...cabo(s, 0.056, -0.072, 0.0185, 3), ...pomo(s, -0.092, 0.64, t)], 0.0066)]);
}
// bainha das faixas de baixo (as de tema saem de bainhaTema)
export function bainhaSimples(s: TemaS, len: number, w: number): Geo {
  const z = (q: number) => 0.1 + len * q;
  return carved([box([0, 0, z(0.5)], [w, 0.0175, len / 2], s.r, 0.013), box([0, 0, z(0.03)], [w + 0.005, 0.0225, 0.028], s.g, 0.011, [0, 0, 0], 0.002), box([0, 0, z(0.3)], [w + 0.003, 0.0205, 0.012], s.r2, 0.007, [0, 0, 0], 0.002), cone([0, 0, z(0.96)], [0, 0, z(1.06)], w * 0.85, 0.01, s.g, 0.004, { sz: 0.5 })], 0.0082);
}
// MARTELO DE GUERRA: cabeça larga de duas faces. 0 bloco · 1 face redonda de um lado e bico do outro · 2 duas bocas redondas
export function buildMarreta(s: TemaS, v: number, t?: Tema): Geo {
  const z = 0.82, k = (v - (v >= 48 && v <= 50 ? 48 : 30)) % 3, face = fioDe(v, t)[0], l: Prim[] = [box([0, 0, z], [0.075, 0.072, 0.078], s.g, 0.016)];
  if (k === 0) for (const q of Q) l.push(box([q * 0.12, 0, z], [0.05, 0.084, 0.09], s.g, 0.014), box([q * 0.172, 0, z], [0.014, 0.088, 0.094], face, 0.008), ...Q.flatMap((a) => Q.map((b) => ell([q * 0.186, a * 0.056, z + b * 0.06], [0.012, 0.014, 0.014], s.gd, 0.002))));
  else for (const q of Q) {
    if (k === 1 && q < 0) l.push(...cadeia([[[-0.06, 0, z], 0.066], [[-0.14, 0, z - 0.008], 0.044], [[-0.225, 0, z - 0.035], 0.018], [[-0.27, 0, z - 0.06], 0.003]], face, 0.01), ring([-0.09, 0, z], 0.062, 0.012, s.r2, 0.003, { rot: [0, 0, PI / 2] }));
    else l.push(box([q * 0.105, 0, z], [0.05, 0.062, 0.062], s.g, 0.022), ring([q * 0.12, 0, z], 0.066, 0.011, s.r2, 0.002, { rot: [0, 0, PI / 2] }), box([q * 0.168, 0, z], [0.02, 0.086, 0.086], face, 0.016), box([q * 0.19, 0, z], [0.006, 0.054, 0.054], s.gd, 0.004));
  }
  l.push(...Q.map((q) => ell([0, q * 0.07, z], [0.034, 0.016, 0.034], s.x, 0.001)), ...Q.map((q) => ring([0, q * 0.066, z], 0.04, 0.0085, s.r2, 0.002)), ell([0, 0, z + 0.09], [0.034, 0.034, 0.026], s.gd, 0.006), cone([0, 0, z + 0.1], [0, 0, z + 0.165], 0.022, 0.004, face, 0.004), ...s.crista(0.4, z + 0.075));
  const cabeca = carved(l, 0.0104).translate(0, 0, -z).scale(1.2, 1.2, 1.14).translate(0, 0, z) as Geo;
  return une([carved([cone([0, 0, -0.36], [0, 0, 0.78], 0.0235, 0.026, s.w, 0.006), cone([0, 0, 0.6], [0, 0, 0.76], 0.031, 0.036, s.gd, 0.006), ...[0.6, 0.48].map((q) => ell([0, 0, q], [0.036, 0.036, 0.012], s.g, 0.003)), ...cabo(s, 0.1, -0.3, 0.0275, 6), ...pomo(s, -0.385, 0.9, t)], 0.0112), cabeca]);
}
// BROQUEL: disco pequeno com a bossa que empurra. A face olha pra +x, como a do escudo
export function buildBroquel(s: TemaS, v: number, t?: Tema): Geo {
  const R = 0.178, campo = t?.escudo.campo ?? (v === 48 ? "#7a5a3a" : v === 49 ? "#a8682e" : "#5a6c80"), borda = t?.escudo.borda ?? s.g;
  const disco = (r: number, h: number, b: number) => { const f = new THREE.Shape(); f.absarc(0, 0, r, 0, PI * 2); return ext(f, h, b, 20).rotateY(PI / 2); }, k = v % 3;
  const l: Prim[] = [ell([0.03, 0, 0], [0.038, 0.058, 0.058], s.g, 0.006), ring([0.022, 0, 0], 0.064, 0.009, s.gd, 0.003, { rot: [0, 0, PI / 2] }), ell([0.068, 0, 0], [0.013, 0.019, 0.019], s.x, 0.001)];
  if (k === 0) l.push(...roda(8, (c, n) => ell([0.022, c * 0.146, n * 0.146], [0.013, 0.0125, 0.0125], s.g, 0.002)));
  else if (k === 1) l.push(...roda(4, (c, n) => cone([0.02, c * 0.062, n * 0.062], [0.02, c * 0.16, n * 0.16], 0.014, 0.008, s.g, 0.004)), ...roda(4, (c, n) => ell([0.02, c * 0.125, n * 0.125], [0.012, 0.016, 0.016], s.r2, 0.002), PI / 4));
  else l.push(ring([0.02, 0, 0], 0.12, 0.0085, s.g, 0.002, { rot: [0, 0, PI / 2] }), ...roda(6, (c, n) => cone([0.02, c * 0.13, n * 0.13], [0.026, c * 0.19, n * 0.19], 0.014, 0.004, s.g, 0.003)));
  return une([paintGeo(disco(R, 0.02, 0.01), borda), paintGeo(disco(R * 0.88, 0.032, 0.005), campo), carved(l, 0.0074)]);
}

// chapa de machado, foice ou alabarda: recorte (x pra fora, z no cabo), com o fio claro por baixo e a chapa por cima
type Pts = [number, number][];
function chapa(P: Pts, cor: [string, string], z: number, curvo = true, dentro = 0.8): Geo[] {
  const mk = (k: number, c: string, th: number) => {
    const h = new THREE.Shape(), cx = P.reduce((q, p) => q + p[0], 0) / P.length, cy = P.reduce((q, p) => q + p[1], 0) / P.length, L = P.map(([x, y]): [number, number] => (k === 1 ? [x, y] : [cx * 0.25 + (x - cx * 0.25) * k, cy + (y - cy) * k]));
    h.moveTo(...L[0]);
    for (let i = 1; i < L.length; i++) { const q = L[i], n = L[i + 1]; if (!curvo || !n || i === L.length - 1) h.lineTo(...q); else h.quadraticCurveTo(q[0], q[1], (q[0] + n[0]) / 2, (q[1] + n[1]) / 2); }
    return paintGeo(alongZ(ext(h, th, 0.008), 0).translate(0, 0, z), c);
  };
  return [mk(1, cor[0], 0.012), mk(dentro, cor[1], 0.026)];
}
const GUME: Record<number, Pts> = { 48: [[0, 0.1], [0.12, 0.13], [0.24, 0.15], [0.27, 0], [0.22, -0.16], [0.1, -0.1], [0, -0.08]], 49: [[0, 0.09], [0.1, 0.14], [0.25, 0.2], [0.31, 0.02], [0.25, -0.18], [0.1, -0.12], [0, -0.08]], 50: [[0, 0.1], [0.14, 0.12], [0.28, 0.2], [0.29, 0], [0.28, -0.2], [0.14, -0.1], [0, -0.08]] };
const hasteM = (s: TemaS, a: number, b: number, r: number, aneis: number[] = []): Prim[] => [cone([0, 0, a], [0, 0, b], r, r * 0.95, s.w, 0.005), cone([0, 0, a], [0, 0, a - 0.07], r * 1.12, 0.006, s.g, 0.005), ...aneis.flatMap((z) => [ell([0, 0, z], [r * 1.4, r * 1.4, 0.014], s.g, 0.004), ell([0, 0, z - 0.026], [r * 1.28, r * 1.28, 0.008], s.r2, 0.002)])];

// ALABARDA: machado de um lado, bico do outro e a ponta de lança em cima. O cabo é o mais comprido do jogo
export function buildAlabarda(s: TemaS, v: number, t?: Tema): Geo {
  const f = fioDe(v, t), z = 0.84, P: Pts = (t ? t.gume : GUME[v] ?? GUME[50]).map(([x, y]) => [x * 0.86, y * 0.9]);
  const ponta = (q: number) => (q < 0.16 ? 0.55 + q * 2.8 : Math.max(0, (1 - q) / 0.84)) * 0.05;
  return une([...chapa(P, t ? t.fio : f, z).map((g) => g.translate(0.014, 0, 0)), blade(0.34, z + 0.12, ponta, 0.016, f[0], f[1], 30),
    carved([...cadeia([[[-0.02, 0, z + 0.02], 0.03], [[-0.1, 0, z + 0.03], 0.022], [[-0.17, 0, z + 0.0], 0.012], [[-0.215, 0, z - 0.05], 0.003]], f[0], 0.008), box([0, 0, z], [0.032, 0.034, 0.105], s.g, 0.012), ...[-0.07, 0.07].map((q) => ell([0, 0.034, z + q], [0.0095, 0.007, 0.0095], s.gd, 0.001)), ell([0, 0.036, z], [0.017, 0.011, 0.017], s.x, 0.001), cone([0, 0, z + 0.1], [0, 0, z + 0.15], 0.03, 0.022, s.gd, 0.006), ...s.crista(0.34, z + 0.02)], 0.0098),
    carved([...hasteM(s, -0.62, z - 0.04, 0.0225, [0.66, 0.34]), ...cabo(s, 0.16, -0.34, 0.0255, 6), ...Q.flatMap((q) => cadeia([[[q * 0.015, 0, 0.7], 0.008], [[q * 0.05, 0.012, 0.63], 0.0095], [[q * 0.038, 0.016, 0.55], 0.004]], q > 0 ? s.r : s.r2, 0.003))], 0.0108)]);
}
// MANGUAL: cabo de duas mãos com a argola na ponta. A bola e a corrente são peças soltas, que balançam (Hero.mangual)
export const MANGUAL = { boca: 0.5, corda: 0.34 };
export function buildMangual(s: TemaS, _v: number, t?: Tema): Geo {
  const b = MANGUAL.boca;
  return une([carved([...hasteM(s, -0.34, b - 0.06, 0.0235, [0.3]), cone([0, 0, b - 0.13], [0, 0, b - 0.03], 0.033, 0.029, s.g, 0.006), ring([0, 0, b], 0.026, 0.0078, s.gd, 0.002, { rot: [PI / 2, 0, 0] }), ell([0, 0.032, b - 0.08], [0.013, 0.008, 0.013], s.x, 0.001)], 0.0098), carved([...cabo(s, 0.16, -0.28, 0.0265, 6), ...pomo(s, -0.35, 0.85, t)], 0.0098)]);
}
// a bola: 0 cravos · 1 gomos · 2 estrela de pontas compridas
export function buildBola(s: TemaS, v: number, t?: Tema): Geo {
  const f = fioDe(v, t)[0], k = v % 3, l: Prim[] = [ell([0, 0, 0], [0.092, 0.092, 0.092], s.g, 0.006), ring([0, 0, 0], 0.092, 0.0135, s.gd, 0.004, { rot: [PI / 2, 0, 0] }), ring([0, 0, 0.108], 0.018, 0.0065, s.gd, 0.001)];
  for (let i = 0; i < 14; i++) { // pontos espalhados por igual na bola
    const y = 1 - (i / 13) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996, d: V3 = [Math.cos(a) * r, Math.sin(a) * r, y]; if (d[2] > 0.9) continue;
    const em = (q: number): V3 => [d[0] * q, d[1] * q, d[2] * q];
    if (k === 1) l.push(ell(em(0.088), [0.024, 0.024, 0.024], i % 2 ? s.gd : f, 0.004)); else l.push(cone(em(0.082), em(k === 2 ? 0.168 : 0.138), k === 2 ? 0.02 : 0.024, 0.002, f, 0.004));
  }
  return carved(l, 0.0086);
}
// corrente reta, da argola (0) à bola (1 em z): o jogo estica
export function buildCorrente(s: TemaS): Geo {
  const n = 7, g: Geo[] = [];
  for (let i = 0; i < n; i++) g.push(paintGeo(new THREE.TorusGeometry(0.0165, 0.0052, 6, 12).scale(1, 1.9, 1).rotateX(PI / 2).rotateZ(i % 2 ? PI / 2 : 0).translate(0, 0, ((i + 0.5) / n) * 1), i % 2 ? s.gd : s.g));
  // o elo é desenhado no tamanho certo e só depois vai pro lugar: z vai de 0 a 1 e o resto fica em metro
  for (const [i, q] of g.entries()) { const p = q.attributes.position, c = (i + 0.5) / n; for (let k = 0; k < p.count; k++) p.setZ(k, c + (p.getZ(k) - c) / MANGUAL.corda); q.computeVertexNormals(); }
  return une(g);
}
// CLAVA: um tronco que engrossa, com cinta de ferro e cravos. 0 cravos · 1 pedra amarrada · 2 dentes
export function buildClava(s: TemaS, v: number, t?: Tema): Geo {
  const f = fioDe(v, t)[0], k = v % 3, l: Prim[] = [cone([0, 0, 0.34], [0, 0, 0.84], 0.046, 0.098, s.w, 0.02), ell([0, 0, 0.86], [0.1, 0.1, 0.085], s.w, 0.02), ell([0.035, 0.03, 0.56], [0.045, 0.04, 0.05], s.w, 0.02), ell([-0.04, -0.02, 0.7], [0.05, 0.045, 0.05], s.w, 0.02)];
  for (const [z, r] of [[0.48, 0.072], [0.66, 0.092], [0.86, 0.108]]) l.push(ring([0, 0, z], r - 0.004, 0.0125, s.g, 0.004, { rot: [PI / 2, 0, 0] }));
  if (k === 1) l.push(ell([0, 0, 0.95], [0.085, 0.078, 0.06], s.gd, 0.01), ...roda(4, (c, n) => cone([c * 0.095, n * 0.095, 0.84], [c * 0.04, n * 0.04, 1.0], 0.012, 0.01, s.r, 0.004)));
  const n = k === 2 ? 4 : 6;
  for (const [i, z] of [0.57, 0.76].entries()) l.push(...roda(n, (c, q) => cone([c * 0.07, q * 0.07, z], [c * (0.145 + i * 0.025), q * (0.145 + i * 0.025), z + (k === 2 ? 0.05 : 0)], 0.021, 0.0025, k === 2 ? "#e8dcc0" : f, 0.004), i * 0.5));
  if (k !== 1) l.push(...roda(5, (c, q) => cone([c * 0.045, q * 0.045, 0.9], [c * 0.07, q * 0.07, 1.0], 0.02, 0.0025, k === 2 ? "#e8dcc0" : f, 0.004)));
  l.push(ell([0, 0.098, 0.67], [0.02, 0.012, 0.02], s.x, 0.001), ...s.crista(0.3, 0.9));
  return une([carved(l, 0.0125), carved([cone([0, 0, -0.34], [0, 0, 0.36], 0.0275, 0.047, s.w, 0.01), ...cabo(s, 0.14, -0.3, 0.031, 6), ...pomo(s, -0.37, 1, t)], 0.0112)]);
}
// FOICE ARCANA: lâmina de cristal em meia-lua, presa num cabo que serve de cajado
export function buildFoice(s: TemaS, v: number, t?: Tema): Geo {
  const f = fioDe(v, t), z = 0.78, k = v % 2, N = 18, fora: Pts = [], dentro: Pts = [];
  for (let i = 0; i <= N; i++) { const q = i / N, a = 1.72 - q * 1.62, R0 = 0.52; fora.push([Math.cos(a) * R0 + 0.06, Math.sin(a) * R0 * 0.9 - 0.36]); const e = 0.1 * (1 - q) ** 0.75 * (1 + (k ? 0.25 * Math.sin(q * 9) : 0)); dentro.unshift([Math.cos(a) * (R0 - e) + 0.06, Math.sin(a) * (R0 - e) * 0.9 - 0.36]); }
  const P: Pts = [...fora, ...dentro], cristal = s.x, mk = (esc: number, c: string, th: number) => { const h = new THREE.Shape(), g = (p: [number, number]): [number, number] => [p[0], p[1]]; const L = esc === 1 ? P : P.map(([x, y], i): [number, number] => { const o = P[P.length - 1 - i]; return [x + (o[0] - x) * 0.22, y + (o[1] - y) * 0.22]; }); h.moveTo(...g(L[0])); for (const q of L.slice(1)) h.lineTo(...g(q)); return paintGeo(alongZ(ext(h, th, 0.006), 0).translate(0, 0, z + 0.18), c); };
  return une([mk(1, f[0], 0.01), mk(0.8, cristal, 0.022),
    carved([ell([0, 0, z + 0.1], [0.04, 0.036, 0.055], s.g, 0.012), cone([0, 0, z + 0.14], [-0.02, 0, z + 0.25], 0.026, 0.006, s.g, 0.008), cone([-0.01, 0, z + 0.1], [-0.13, 0, z + 0.06], 0.022, 0.003, s.g, 0.008), ell([0, 0.036, z + 0.1], [0.021, 0.013, 0.025], s.x, 0.001), ell([0, -0.036, z + 0.1], [0.021, 0.013, 0.025], s.x, 0.001), ...s.crista(0.32, z + 0.08)], 0.0096),
    carved([cone([0, 0, -0.6], [0.018, 0, -0.1], 0.0215, 0.024, s.w, 0.01), cone([0.018, 0, -0.1], [0, 0, z + 0.08], 0.024, 0.024, s.w, 0.01), cone([0, 0, -0.6], [0, 0, -0.68], 0.025, 0.005, s.g, 0.005), ...[0.5, 0.28].map((q) => ell([0.006, 0, q], [0.032, 0.032, 0.013], s.g, 0.004)), ...[0.04, -0.06, -0.16, -0.26].map((q) => ell([0.014, 0, q], [0.031, 0.031, 0.0105], s.r2, 0.003)), cone([0.016, 0, 0.07], [0.012, 0, -0.29], 0.0275, 0.0265, s.r, 0.004)], 0.0108)]);
}
// ESTANDARTE: o mastro com a travessa. O pano é peça solta, que ondula (Hero.pano)
export const ESTANDARTE = { z: 0.92, larg: 0.17, alt: 0.5 };
export function buildEstandarte(s: TemaS, v: number): Geo {
  const E = ESTANDARTE, k = v % 3, topo: Prim[] = k === 0 ? [cone([0, 0, E.z + 0.07], [0, 0, E.z + 0.27], 0.033, 0.003, s.g, 0.005), ...Q.map((q) => cone([0, 0, E.z + 0.08], [q * 0.085, 0, E.z + 0.14], 0.018, 0.003, s.g, 0.005))]
    : k === 1 ? [ring([0, 0, E.z + 0.17], 0.062, 0.0125, s.g, 0.004, { rot: [PI / 2, 0, 0] }), ell([0, 0, E.z + 0.17], [0.03, 0.024, 0.03], s.x, 0.001), ...roda(8, (c, n) => cone([c * 0.07, 0, E.z + 0.17 + n * 0.07], [c * 0.115, 0, E.z + 0.17 + n * 0.115], 0.0115, 0.002, s.g, 0.003))]
    : [box([0, 0, E.z + 0.17], [0.0155, 0.0155, 0.1], s.g, 0.006), box([0, 0, E.z + 0.19], [0.066, 0.0155, 0.0155], s.g, 0.006), ell([0, 0.012, E.z + 0.19], [0.019, 0.015, 0.019], s.x, 0.001)];
  return une([carved([...hasteM(s, -0.66, E.z + 0.06, 0.0215, [0.6, 0.3]), ...cabo(s, 0.15, -0.16, 0.0255, 4)], 0.0108),
    carved([cone([-E.larg - 0.025, 0, E.z], [E.larg + 0.025, 0, E.z], 0.0125, 0.0125, s.w, 0.003), ...Q.map((q) => ell([q * (E.larg + 0.035), 0, E.z], [0.021, 0.021, 0.021], s.g, 0.003)), ell([0, 0, E.z], [0.034, 0.03, 0.03], s.g, 0.006), ell([0, 0, E.z + 0.06], [0.03, 0.03, 0.018], s.gd, 0.005), ...topo, ...Q.flatMap((q) => cadeia([[[q * (E.larg + 0.02), 0.006, E.z - 0.01], 0.0062], [[q * (E.larg + 0.03), 0.012, E.z - 0.1], 0.007], [[q * (E.larg + 0.024), 0.01, E.z - 0.17], 0.011]], s.r2, 0.003))], 0.0088)]);
}
// o pano: pendurado de z = E.z pra baixo, duas pontas embaixo, com barra e emblema. Malha leve: o jogo mexe nos pontos
export function buildPano(s: TemaS, v: number, t?: Tema): Geo {
  const E = ESTANDARTE, nx = 8, nz = 12, campo = t?.escudo.campo ?? s.r, barra = s.g, g: Geo[] = [];
  const folha = (x0: number, x1: number, a: number, b: number, c: string, y: number, corte = false) => { const q = new THREE.PlaneGeometry(1, 1, nx, nz), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, w = 0.5 - p.getY(i), x = x0 + (x1 - x0) * u, fim = corte ? b - (1 - Math.abs(x) / E.larg) * 0.12 * (b > E.alt * 0.9 ? 1 : 0) : b; p.setXYZ(i, x, y, E.z - (a + (fim - a) * w)); } return paintGeo(q, c); };
  for (const q of Q) {
    g.push(folha(-E.larg, E.larg, 0.006, E.alt, barra, 0.0, true), folha(-E.larg * 0.87, E.larg * 0.87, 0.02, E.alt * 0.955, campo, q * 0.0022, true));
    // emblema: losango com pedra, sol ou cruz
    const m = E.z - 0.2, disco = (r: number, c: string, n: number, y: number, sz = 1) => paintGeo(new THREE.CircleGeometry(r, n).rotateX(-PI / 2).scale(1, 1, sz).translate(0, q * y, m), c);
    if (v % 3 === 0) g.push(disco(0.09, s.g, 4, 0.0036, 1.35), disco(0.058, s.x, 4, 0.0048, 1.35)); else if (v % 3 === 1) g.push(...Array.from({ length: 8 }, (_, i) => paintGeo(new THREE.CircleGeometry(0.03, 3).scale(1, 0.42, 1).translate(0.075, 0, 0).rotateZ((i / 8) * PI * 2).rotateX(-PI / 2).translate(0, q * 0.0036, m), s.g)), disco(0.05, s.g, 18, 0.0042), disco(0.03, s.x, 18, 0.0052));
    else g.push(paintGeo(new THREE.PlaneGeometry(0.036, 0.22).rotateX(-PI / 2).translate(0, q * 0.0036, m), s.g), paintGeo(new THREE.PlaneGeometry(0.15, 0.036).rotateX(-PI / 2).translate(0, q * 0.0036, m + 0.03), s.g), disco(0.024, s.x, 14, 0.005));
  }
  const r = une(g); r.computeVertexNormals(); return r;
}
// MARACA: cabo curto e cabeça redonda com faixa pintada, sementes e fita. Uma em cada mão
export function buildMaraca(s: TemaS, v: number, t?: Tema): Geo {
  const cab = v === 48 ? "#b8763a" : t ? t.escudo.campo : v === 49 ? "#c8843a" : "#8a9ab0", k = v % 3, z = 0.25, l: Prim[] = [ell([0, 0, z], [0.078, 0.078, 0.092], cab, 0.008), cone([0, 0, z - 0.1], [0, 0, z - 0.05], 0.024, 0.04, s.g, 0.01), ring([0, 0, z], 0.0775, 0.0115, s.g, 0.003), ring([0, 0, z + 0.045], 0.066, 0.0075, s.r2, 0.002), ring([0, 0, z - 0.04], 0.068, 0.0075, s.r2, 0.002), ell([0, 0, z + 0.092], [0.02, 0.02, 0.015], s.g, 0.004)];
  l.push(...roda(k === 0 ? 8 : 6, (c, n, i) => (k === 1 ? cone([c * 0.07, n * 0.07, z], [c * 0.112, n * 0.112, z], 0.0165, 0.003, s.g, 0.003) : ell([c * 0.079, n * 0.079, z + (k === 2 ? (i % 2 ? 0.02 : -0.02) : 0)], [0.0125, 0.0125, 0.0155], i % 2 ? s.x : s.r, 0.001))));
  return une([carved(l, 0.0084), carved([cone([0, 0, -0.1], [0, 0, z - 0.06], 0.0165, 0.018, s.w, 0.004), ...cabo(s, 0.05, -0.08, 0.0195, 3), ell([0, 0, -0.112], [0.025, 0.025, 0.019], s.g, 0.004), ...Q.flatMap((q) => cadeia([[[0, 0, -0.12], 0.007], [[q * 0.02, 0.01, -0.17], 0.0085], [[q * 0.034, 0.004, -0.23], 0.003]], q > 0 ? s.r : s.r2, 0.002))], 0.0074)]);
}
// TOMO: maior e mais escuro que o livro do Clérigo, com cantos de cristal e um anel de runas em volta. Boia aberto
export function buildTomo(s: TemaS, aberto: Geo): Geo {
  const l: Prim[] = [...Q.flatMap((a) => Q.map((b) => cone([a * 0.19, 0.022, b * 0.13], [a * 0.225, 0.05, b * 0.155], 0.017, 0.003, s.x, 0.002))), ell([0, 0.05, 0], [0.024, 0.032, 0.024], s.x, 0.001)];
  const runas = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * PI * 2; return paintGeo(new THREE.BoxGeometry(i % 2 ? 0.012 : 0.03, 0.03, 0.006).rotateY(-a + PI / 2).translate(Math.cos(a) * 0.255, 0.05 + Math.sin(a * 3) * 0.012, Math.sin(a) * 0.255), s.x); });
  return une([aberto.clone().scale(1.18, 1.18, 1.18) as Geo, carved(l, 0.0074), ...runas]);
}
// RELICÁRIO: casinha de metal com telhado, janela acesa nos quatro lados e a cruz em cima
export function buildRelicario(s: TemaS, v: number): Geo {
  const l: Prim[] = [box([0, -0.07, 0], [0.085, 0.012, 0.062], s.gd, 0.005), box([0, 0, 0], [0.072, 0.062, 0.05], s.g, 0.006), ...Q.flatMap((a) => Q.map((b) => cone([a * 0.072, -0.065, b * 0.05], [a * 0.072, 0.066, b * 0.05], 0.0105, 0.0105, s.gd, 0.002)))];
  for (const q of Q) l.push(box([0, 0.0, q * 0.05], [0.034, 0.04, 0.006], s.x, 0.012), ell([0, 0.04, q * 0.05], [0.034, 0.022, 0.006], s.x, 0.002), box([q * 0.072, 0, 0], [0.006, 0.036, 0.022], s.x, 0.008), box([q * 0.044, 0.1, 0], [0.056, 0.0075, 0.062], s.r, 0.003, [0, 0, -q * 0.72]));
  l.push(cone([0, 0.136, -0.06], [0, 0.136, 0.06], 0.0105, 0.0105, s.g, 0.002), box([0, 0.19, 0], [0.0075, 0.045, 0.0075], s.g, 0.002), box([0, 0.2, 0], [0.027, 0.0075, 0.0075], s.g, 0.002));
  if (v % 2) l.push(...Q.map((q) => ell([0, 0.143, q * 0.062], [0.013, 0.013, 0.013], s.g, 0.002)), ...Q.flatMap((q) => cadeia([[[q * 0.08, -0.07, 0], 0.005], [[q * 0.088, -0.13, 0], 0.006], [[q * 0.088, -0.16, 0], 0.011]], s.r2, 0.002)));
  return carved(l, 0.0066);
}
// LANTERNA: pendurada pela argola (0, 0, 0), corpo de metal e vidro aceso. Pende sempre a prumo (Hero.pendura)
export function buildLanterna(s: TemaS, v: number): Geo {
  const y = -0.19, l: Prim[] = [ring([0, -0.018, 0], 0.024, 0.0062, s.g, 0.002, { rot: [PI / 2, 0, 0] }), cone([0, -0.045, 0], [0, -0.075, 0], 0.011, 0.014, s.gd, 0.003), cone([0, -0.07, 0], [0, -0.115, 0], 0.022, 0.072, s.g, 0.006), ell([0, -0.118, 0], [0.076, 0.011, 0.076], s.gd, 0.003), ell([0, y - 0.078, 0], [0.072, 0.014, 0.072], s.gd, 0.004), cone([0, y - 0.085, 0], [0, y - 0.115, 0], 0.045, 0.014, s.g, 0.006)];
  l.push(...roda(v % 2 ? 4 : 6, (c, n) => cone([c * 0.064, -0.118, n * 0.064], [c * 0.064, y - 0.078, n * 0.064], 0.0075, 0.0075, s.g, 0.002)), ell([0, y, 0], [0.04, 0.056, 0.04], s.x, 0.001), ell([0, y + 0.01, 0], [0.018, 0.034, 0.018], "#fff8e0", 0.001));
  return carved(l, 0.0066);
}

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { TemaS } from "./armas-suporte";
import { carved, paintGeo, type Geo, type V3 } from "./rig";
import { box, carve, cone, ell, paint, ring, type Prim } from "./sculpt";

// Instrumentos do Bardo: alaúde (na mão esquerda, pelo braço) e flauta (na direita, com a esquerda ajudando). Cor, pedra e
// crista vêm do tema das outras armas; a FORMA da caixa e do tubo é daqui, uma combinação por tema.
const PI = Math.PI, Q = [1, -1], CORDA = "#f6ecd2", FURO = "#1e1612";
// caixa do alaúde (0 pera · 1 redonda · 2 cintura · 3 folha · 4 lira) e flauta (0 doce · 1 dupla · 2 charamela · 3 corneta curva)
const FORMA: Record<number, [number, number]> = { 30: [1, 0], 31: [3, 2], 32: [2, 1], 33: [0, 3], 34: [0, 0], 35: [3, 1], 36: [4, 3], 37: [1, 2], 38: [2, 0], 39: [4, 1], 40: [1, 3], 41: [0, 0], 42: [2, 2], 43: [3, 0], 44: [4, 2], 45: [1, 1], 46: [3, 3], 47: [4, 2], 48: [0, 0], 49: [1, 2], 50: [2, 1], 51: [4, 0] };
// madeira do tampo: clara, menos onde o tema pede outra coisa
const TAMPO: Record<number, string> = { 32: "#b8c4bc", 33: "#a89a78", 35: "#b88a5a", 36: "#d8d0e0", 40: "#3a3448", 46: "#aab2c4", 47: "#f0e2c4", 48: "#b8946a", 51: "#f0dcb0" };
const fio = (p: [V3, number][], c: string, k = 0.006): Prim[] => p.slice(1).map((q, i) => cone(p[i][0], q[0], p[i][1], q[1], c, k));
const Z = -0.42; // meio da caixa, contado da mão que segura o braço
// contorno da caixa: elipses [x, z, meia largura, meio comprimento]
const CAIXA: [number, number, number, number][][] = [
  [[0, -0.045, 0.142, 0.135], [0, 0.05, 0.098, 0.15]],
  [[0, 0, 0.158, 0.158]],
  [[0, -0.075, 0.142, 0.108], [0, 0.095, 0.108, 0.088]],
  [[0, -0.075, 0.15, 0.09], [0, 0.01, 0.11, 0.12], [0, 0.1, 0.06, 0.11]],
  [[0, -0.06, 0.135, 0.115], [0, 0.03, 0.09, 0.09]],
];

export function buildAlaude(t: TemaS, v: number): Geo {
  const f = FORMA[v]?.[0] ?? 0, l = CAIXA[f], tampo = TAMPO[v] ?? "#e4bf84", fundo = f === 1 ? 0.052 : 0.088, base = Math.min(...l.map((q) => q[1] - q[3])) + Z, topo = Math.max(...l.map((q) => q[1] + q[3])) + Z;
  // bojo atrás, em gomos de duas madeiras; aro; tampo claro na frente
  const caixa: Prim[] = [
    ...l.map(([x, z, a, b]) => ell([x, -0.006, Z + z], [a, fundo, b], t.w, 0.03)), carve(box([0, 0.15, Z], [0.4, 0.15, 0.4], t.w, 0.001), 0.003),
    ...[-0.09, -0.045, 0, 0.045, 0.09].map((x) => paint(box([x, -0.1, Z], [0.0075, 0.09, 0.3], t.r, 0.001))),
    ...l.map(([x, z, a, b]) => ell([x, 0, Z + z], [a + 0.006, 0.015, b + 0.006], t.gd, 0.012)), ...l.map(([x, z, a, b]) => ell([x, 0.01, Z + z], [a - 0.004, 0.012, b - 0.004], tampo, 0.012)),
    paint(box([0, 0.055, Z], [0.3, 0.05, 0.4], t.gd, 0.001)), ...l.map(([x, z, a, b]) => paint(ell([x, 0.055, Z + z], [a - 0.004, 0.05, b - 0.004], tampo))),
  ];
  const boca = Z + (f === 2 ? 0.045 : f === 3 ? 0.03 : 0.02);
  caixa.push(paint(ell([0, 0.03, boca], [0.04, 0.03, 0.04], FURO)), ring([0, 0.02, boca], 0.043, 0.0075, t.g, 0.002), ...Array.from({ length: 8 }, (_, i) => ell([Math.cos((i / 8) * PI * 2) * 0.056, 0.021, boca + Math.sin((i / 8) * PI * 2) * 0.056], [0.007, 0.005, 0.007], i % 2 ? t.x : t.g, 0.001)));
  caixa.push(box([0, 0.026, Z - 0.095], [0.05, 0.0075, 0.0115], t.r, 0.004), ...Q.map((q) => ell([q * 0.053, 0.026, Z - 0.095], [0.013, 0.01, 0.013], t.g, 0.002)), ell([0, -0.002, base - 0.008], [0.018, 0.018, 0.016], t.g, 0.003));
  // desenhos no tampo: folhas dos dois lados
  for (const q of Q) caixa.push(paint(ell([q * 0.082, 0.025, Z - 0.055], [0.024, 0.02, 0.0085], t.r)), paint(ell([q * 0.095, 0.025, Z - 0.03], [0.0085, 0.02, 0.02], t.r)));
  // lira: dois chifres que sobem da caixa e seguram a travessa
  if (f === 4) for (const q of Q) caixa.push(...fio([[[q * 0.08, 0, Z + 0.06], 0.026], [[q * 0.128, 0, Z + 0.17], 0.022], [[q * 0.1, 0, Z + 0.28], 0.018], [[q * 0.045, 0, Z + 0.33], 0.014]], t.g, 0.01), ell([q * 0.13, 0, Z + 0.17], [0.03, 0.026, 0.014], t.r2, 0.003));
  // braço, trastes e a cabeça dobrada pra trás com as cravelhas
  const braco: Prim[] = [cone([0, -0.012, topo - 0.05], [0, -0.008, 0.17], 0.026, 0.021, t.w, 0.01), box([0, 0.012, (topo - 0.06 + 0.17) / 2], [0.021, 0.0075, (0.17 - topo + 0.06) / 2], t.r, 0.003), ell([0, -0.02, topo + 0.01], [0.034, 0.03, 0.03], t.w, 0.014)];
  for (let i = 0; i < 5; i++) braco.push(box([0, 0.0205, 0.13 - i * 0.055], [0.0215, 0.0028, 0.004], t.g, 0.001, undefined, 0.001));
  braco.push(ell([0, 0.004, 0.176], [0.028, 0.02, 0.012], t.g, 0.003), cone([0, -0.008, 0.18], [0, -0.095, 0.29], 0.025, 0.021, t.w, 0.01));
  for (const [i, u] of [0.25, 0.55, 0.85].entries()) for (const q of Q) { const y = -0.008 - 0.087 * u, z = 0.18 + 0.11 * u; braco.push(cone([0, y, z], [q * 0.052, y, z], 0.0075, 0.0075, t.gd, 0.002), ell([q * 0.06, y, z], [0.011, 0.016, 0.013], (i + (q > 0 ? 1 : 0)) % 2 ? t.g : t.r2, 0.002)); }
  braco.push(ell([0, -0.112, 0.308], [0.03, 0.026, 0.026], t.g, 0.005), ell([0, -0.122, 0.326], [0.0165, 0.0165, 0.0165], t.x, 0));
  const crista = t.crista(0.26, 0).map((p) => sobe(p, -0.1, 0.3));
  // cordas esticadas de verdade (finas demais pra escultura)
  const cordas = [-0.0135, -0.0045, 0.0045, 0.0135].map((x) => { const a = new THREE.Vector3(x * 1.7, 0.034, Z - 0.095), b = new THREE.Vector3(x, 0.027, 0.178), g = new THREE.CylinderGeometry(0.0022, 0.0022, a.distanceTo(b), 4).rotateX(PI / 2); g.lookAt(b.clone().sub(a)); return paintGeo(g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), CORDA); });
  return une([carved(caixa, 0.0086), carved([...braco, ...crista], 0.0076), ...cordas]);
}
// põe um enfeite feito pra ponta de uma lâmina noutro lugar
const sobe = (p: Prim, y: number, z: number): Prim => { const m = (v: V3): V3 => [v[0], v[1] + y, v[2] + z]; return ("c" in p ? { ...p, c: m(p.c) } : "a" in p ? { ...p, a: m(p.a), b: m(p.b) } : p) as Prim; };
const une = (l: Geo[]): Geo => { const g = l.map((q) => (q.index ? (q.toNonIndexed() as Geo) : q)); for (const q of g) for (const a of Object.keys(q.attributes)) if (!g.every((o) => o.attributes[a])) q.deleteAttribute(a); return mergeGeometries(g)!; };

// a boca fica em −z, a ponta em +z; os furos olham pra cima (+y)
export function buildFlauta(t: TemaS, v: number): Geo {
  const f = FORMA[v]?.[1] ?? 0, l: Prim[] = [], a = -0.21, b = 0.32;
  const tubo = (x0: number, x1: number, r = 0.0225) => {
    const at = (z: number): number => x0 + ((x1 - x0) * (z - a)) / (b - a);
    l.push(cone([x0, 0, a + 0.05], [x1, 0, b], r, r * 1.12, t.w, 0.004), cone([x0, 0, a], [x0, 0, a + 0.055], r * 0.72, r * 1.1, t.gd, 0.004), paint(box([x0, 0.03, a + 0.075], [0.0085, 0.02, 0.012], FURO, 0.001)));
    for (const [i, z] of [-0.135, -0.02, 0.09, 0.2].entries()) l.push(ell([at(z), 0, z], [r * 1.42, r * 1.42, i % 2 ? 0.008 : 0.0125], i % 2 ? t.r2 : t.g, 0.003));
    for (const z of [-0.09, -0.055, 0.02, 0.055, 0.125, 0.16]) l.push(paint(ell([at(z), 0.026, z], [0.0085, 0.016, 0.0095], FURO)));
    l.push(cone([at(-0.012), 0, -0.012], [at(0.01), 0, 0.01], r * 1.22, r * 1.22, t.r, 0.002));
  };
  if (f === 1) {
    // duas flautas que nascem da mesma boca e se abrem
    tubo(-0.012, -0.062, 0.018), tubo(0.012, 0.062, 0.018), l.push(ell([0, 0, a + 0.04], [0.04, 0.026, 0.03], t.g, 0.006), box([0, 0, 0.12], [0.05, 0.0085, 0.011], t.gd, 0.004), ell([0, 0.012, 0.12], [0.016, 0.013, 0.016], t.x, 0.001));
    for (const q of Q) l.push(ell([q * 0.063, 0, b], [0.03, 0.03, 0.014], t.g, 0.004));
  } else if (f === 3) {
    // corneta: curva pro lado e termina numa boca facetada
    l.push(...fio([[[0, 0, a], 0.014], [[0, 0, a + 0.06], 0.021], [[0, 0, 0.02], 0.024], [[0.012, 0, 0.14], 0.028], [[0.045, 0, 0.25], 0.034], [[0.1, 0, 0.34], 0.044]], t.w, 0.008), ell([0, 0, a], [0.022, 0.022, 0.013], t.g, 0.003), cone([0.09, 0, 0.326], [0.112, 0, 0.36], 0.05, 0.054, t.g, 0.003), carve(cone([0.098, 0, 0.345], [0.13, 0, 0.395], 0.03, 0.046, FURO), 0.003), paint(ell([0.108, 0, 0.36], [0.042, 0.042, 0.042], FURO)));
    for (const [x, z, r] of [[0, -0.12, 0.03], [0, 0.0, 0.032], [0.016, 0.15, 0.036], [0.05, 0.258, 0.043]]) l.push(ell([x, 0, z], [r, r, 0.0095], t.r2, 0.003));
    for (const [x, z] of [[0, -0.08], [0, -0.045], [0.002, 0.045], [0.006, 0.085], [0.014, 0.12]]) l.push(paint(ell([x, 0.03, z], [0.0085, 0.018, 0.0095], FURO)));
    l.push(ell([0.078, 0.036, 0.302], [0.014, 0.011, 0.014], t.x, 0.001));
  } else {
    tubo(0, 0);
    if (f === 2) l.push(cone([0, 0, 0.27], [0, 0, 0.4], 0.028, 0.068, t.g, 0.006), ell([0, 0, 0.402], [0.077, 0.077, 0.012], t.gd, 0.003), carve(cone([0, 0, 0.32], [0, 0, 0.44], 0.014, 0.066, FURO), 0.003), paint(cone([0, 0, 0.33], [0, 0, 0.43], 0.016, 0.066, FURO, 0)), ell([0, 0, 0.29], [0.036, 0.036, 0.0095], t.r2, 0.003), ell([0, 0.052, 0.345], [0.012, 0.011, 0.014], t.x, 0.001));
    else l.push(ell([0, 0, 0.27], [0.034, 0.034, 0.03], t.g, 0.008), cone([0, 0, 0.29], [0, 0, 0.345], 0.025, 0.034, t.g, 0.005), carve(cone([0, 0, 0.32], [0, 0, 0.38], 0.02, 0.022, FURO), 0.002), ell([0, 0.034, 0.27], [0.0115, 0.0095, 0.0115], t.x, 0.001));
  }
  // cordão com uma pluma, que balança embaixo
  l.push(...fio([[[0, -0.02, 0.235], 0.0065], [[-0.02, -0.06, 0.24], 0.006], [[-0.026, -0.1, 0.225], 0.006]], t.r2, 0.002), cone([-0.026, -0.1, 0.225], [-0.034, -0.15, 0.205], 0.0095, 0.02, t.r, 0.003), cone([-0.034, -0.15, 0.205], [-0.038, -0.2, 0.185], 0.02, 0.004, t.r, 0.003));
  return carved(f === 3 ? l : [...l, ...t.crista(0.16, 0.24)], 0.0074);
}

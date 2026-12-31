import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { TemaS } from "./armas-suporte";
import type { Tema } from "./oficina-armas";
import { blade, carved, ext, paintGeo, type Geo, type V3 } from "./rig";
import { box, carve, cone, ell, markShiny, paint, ring, type Prim } from "./sculpt";

// Armas de uma mão, o martelo de guerra e o que vai na mão esquerda (broquel, adaga de aparar, aljava, tamboril). Metal, pano, pedra, guarda e
// enfeite vêm do tema das outras armas; a FORMA é daqui. O machado de mão, a machadinha e a besta de mão saem das irmãs maiores (oficina-armas.ts).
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
export function buildLonga(s: TemaS, v: number, t?: Tema): Geo {
  const f = fioDe(v, t);
  return une([blade(0.86, 0.115, (q) => (t ? t.meia(q) : reta(q)) * 0.047, 0.0155, f[0], f[1], 50), carved([canal(s, 0.12, 0.46, 0.008), ...guarda(s, 0.145, 0.1, 0.8, t)], 0.0088), carved([...cabo(s, 0.075, -0.13, 0.0245, 3), ...pomo(s, -0.165, 0.95, t)], 0.0092)]);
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
// TROMPA: chifre curvo. A boca fica em −z, e o som sai pra frente e pra cima
export function buildTrompa(s: TemaS, v: number): Geo {
  const osso = v % 2 ? s.w : "#e6d6b4", p: [V3, number][] = [[[0, -0.02, -0.17], 0.0135], [[0, -0.034, -0.08], 0.02], [[0, -0.03, 0.02], 0.028], [[0, 0.0, 0.12], 0.038], [[0, 0.055, 0.2], 0.049], [[0, 0.13, 0.255], 0.063]];
  const l: Prim[] = [...cadeia(p, osso, 0.01), cone([0, 0.13, 0.255], [0, 0.17, 0.278], 0.069, 0.076, s.g, 0.004), carve(cone([0, 0.11, 0.244], [0, 0.2, 0.296], 0.032, 0.07, "#2a1c14"), 0.003), paint(cone([0, 0.115, 0.247], [0, 0.185, 0.287], 0.034, 0.064, "#2a1c14", 0.001)), ell([0, -0.018, -0.18], [0.02, 0.02, 0.013], s.g, 0.003)];
  for (const [i, [c, r]] of ([[p[1][0], 0.026], [p[2][0], 0.035], [p[3][0], 0.045], [p[4][0], 0.057]] as [V3, number][]).entries()) l.push(ell(c, [r, r, 0.0125], i % 2 ? s.r2 : s.g, 0.003));
  l.push(ell([0, 0.042, 0.115], [0.0135, 0.011, 0.0135], s.x, 0.001), ...cadeia([[[0, -0.06, -0.075], 0.006], [[0.012, -0.115, -0.01], 0.0055], [[0.008, -0.12, 0.08], 0.0055], [[0, -0.05, 0.14], 0.006]], s.r, 0.002), cone([0.012, -0.118, 0.03], [0.018, -0.185, 0.03], 0.0095, 0.021, s.r2, 0.003));
  return carved(l, 0.0076);
}
// TAMBORIL: tambor pequeno preso no cinto. Boca pra +z, corda em zigue-zague no corpo e as alças do lado de dentro (−x)
export function buildTamboril(s: TemaS, v: number): Geo {
  const R = 0.105, A = 0.095, n = 8, l: Prim[] = [cone([0, 0, -A], [0, 0, A], R - 0.004, R + 0.002, s.w, 0.008)];
  for (const q of Q) l.push(ring([0, 0, q * A], R + 0.007, 0.0125, s.g, 0.003, { rot: [PI / 2, 0, 0] }), ring([0, 0, q * (A - 0.026)], R + 0.004, 0.0065, s.r2, 0.002, { rot: [PI / 2, 0, 0] }));
  for (let i = 0; i < n; i++) { const p = (k: number, z: number): V3 => [Math.cos((k / n) * PI * 2) * (R + 0.007), Math.sin((k / n) * PI * 2) * (R + 0.007), z]; l.push(cone(p(i, A - 0.02), p(i + 0.5, -A + 0.02), 0.0058, 0.0058, "#e8dcc0", 0.001), cone(p(i + 0.5, -A + 0.02), p(i + 1, A - 0.02), 0.0058, 0.0058, "#e8dcc0", 0.001), ell(p(i, 0.05), [0.0115, 0.0115, 0.016], s.r, 0.002)); }
  l.push(...Q.flatMap((q) => cadeia([[[-R, q * 0.05, 0.05], 0.011], [[-R - 0.035, q * 0.045, 0.12], 0.012], [[-R - 0.06, q * 0.03, 0.15], 0.012]], s.r, 0.004)), ell([R + 0.012, 0, 0], [0.012, 0.03, 0.03], s.g, 0.003), ell([R + 0.021, 0, 0], [0.008, 0.017, 0.017], s.x, 0.001));
  const pele = (z: number) => paintGeo(new THREE.CylinderGeometry(R, R, 0.012, 32).rotateX(PI / 2).translate(0, 0, z), "#efe2c2");
  return une([pele(A + 0.004), pele(-A - 0.004), carved([...l, ell([0, 0, A + 0.0105], v % 2 ? [0.045, 0.045, 0.003] : [0.03, 0.03, 0.003], s.r, 0.001)], 0.0076)]);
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
// ALJAVA: tubo de couro com boca de metal e as flechas de pé (+z)
export function buildAljava(s: TemaS, v: number): Geo {
  const l: Prim[] = [cone([0, 0, -0.21], [0, 0, 0.15], 0.044, 0.06, s.r, 0.012), ell([0, 0, -0.215], [0.047, 0.047, 0.02], s.gd, 0.006), cone([0, 0, 0.125], [0, 0, 0.165], 0.066, 0.069, s.g, 0.004), carve(cone([0, 0, 0.05], [0, 0, 0.21], 0.048, 0.057, "#2a1c14"), 0.003), ...[-0.12, 0.03].map((z) => ell([0, 0, z], [0.058, 0.058, 0.013], s.r2, 0.003))];
  l.push(ell([0, 0.056, 0.085], [0.017, 0.013, 0.017], s.x, 0.001), ring([0, 0.05, 0.085], 0.023, 0.006, s.g, 0.002), ...cadeia([[[-0.05, -0.02, 0.14], 0.0085], [[-0.09, -0.035, 0.0], 0.0085], [[-0.045, -0.02, -0.17], 0.0085]], s.w, 0.003));
  const pena = [s.r2, "#f0e8d4", s.r, "#f0e8d4", s.r2, "#e8dcc0"];
  for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + v, x = Math.cos(a) * 0.028, y = Math.sin(a) * 0.028, z = 0.24 + (i % 3) * 0.02; l.push(cone([x * 0.7, y * 0.7, 0.02], [x, y, z], 0.0062, 0.0062, "#c79a5e", 0.001), box([x, y, z - 0.012], [0.0175, 0.0032, 0.034], pena[i], 0.002, [0, 0, a]), box([x, y, z - 0.012], [0.0032, 0.0175, 0.034], pena[i], 0.002, [0, 0, a]), ell([x, y, z + 0.026], [0.008, 0.008, 0.008], s.gd, 0.001)); }
  return carved(l, 0.0074);
}

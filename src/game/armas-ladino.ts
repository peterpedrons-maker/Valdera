import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { TemaS } from "./armas-suporte";
import type { Tema } from "./oficina-armas";
import { blade, carved, type Geo, type V3 } from "./rig";
import { box, cone, ell, markShiny, ring, type Prim } from "./sculpt";

// Armas do Ladino, sempre aos pares (a da esquerda é esta, espelhada): adagas e garras de punho. O recorte da lâmina, a guarda e a
// cor vêm do tema das outras armas; a FORMA (reta, curva, ondulada, folha, gancho · quantas lâminas tem a garra) é daqui.
const PI = Math.PI, Q = [1, -1];
// adaga (0 reta · 1 curva · 2 ondulada · 3 folha larga · 4 gancho na ponta) e garra (lâminas, curva)
const FORMA: Record<number, [number, number, number]> = { 30: [1, 3, 1], 31: [4, 3, 0.4], 32: [0, 3, 0.3], 33: [3, 2, 0.6], 34: [0, 3, 0.5], 35: [3, 4, 0.2], 36: [2, 4, 1], 37: [1, 3, 0.8], 38: [0, 2, 0.2], 39: [2, 3, 1.3], 40: [4, 4, 0.9], 41: [0, 3, 0.4], 42: [3, 3, 0.6], 43: [1, 4, 0.6], 44: [2, 3, 0.9], 45: [4, 3, 1.2], 46: [1, 2, 1.1], 47: [3, 4, 0.5], 51: [2, 3, 0.7], 48: [0, 2, 0.4], 49: [3, 3, 0.4], 50: [1, 3, 0.7] };
const FIO: Record<number, [string, string]> = { 48: ["#b0a290", "#75675a"], 49: ["#eec078", "#a8733a"], 50: ["#eef3f8", "#a9b6c5"] };
for (const l of Object.values(FIO)) markShiny(0.8, ...l);
const reta = (t: number) => (1 - 0.2 * t) * (t < 0.78 ? 1 : Math.max(0, (1 - t) / 0.22)), folha = (t: number) => (0.62 + 0.62 * Math.sin(Math.min(1, t * 1.25) * PI * 0.72)) * (t < 0.7 ? 1 : Math.max(0, (1 - t) / 0.3));

// entorta a lâmina ao longo do comprimento
function dobra(g: Geo, z0: number, len: number, f: (k: number) => [number, number]): Geo {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = Math.max(0, (p.getZ(i) - z0) / len), [x, y] = f(k); p.setX(i, p.getX(i) + x), p.setY(i, p.getY(i) + y); }
  g.computeVertexNormals();
  return g;
}
const une = (l: Geo[]): Geo => { const g = l.map((q) => (q.index ? (q.toNonIndexed() as Geo) : q)); for (const q of g) for (const a of Object.keys(q.attributes)) if (!g.every((o) => o.attributes[a])) q.deleteAttribute(a); return mergeGeometries(g)!; };
const cabo = (t: TemaS, a: number, b: number, r: number, n: number): Prim[] => [cone([0, 0, a], [0, 0, b], r, r * 1.08, t.r, 0.004), ...Array.from({ length: n }, (_, i) => ell([0, 0, b + ((i + 0.6) / n) * (a - b)], [r * 1.24, r * 1.24, 0.0085], t.r2, 0.003))];

export function buildAdaga(s: TemaS, v: number, t?: Tema): Geo {
  const f = FORMA[v]?.[0] ?? 0, z0 = 0.085, len = f === 3 ? 0.31 : f === 1 ? 0.375 : 0.34, w = f === 3 ? 0.052 : 0.036, fio = t ? (t.lam ?? t.fio) : FIO[v] ?? FIO[50];
  const meia = f === 3 ? folha : t ? t.meia : reta, curva = (k: number): [number, number] => (f === 1 ? [-0.085 * k * k, 0] : f === 2 ? [Math.sin(k * PI * 3.2) * 0.013 * Math.min(1, k * 4), 0] : f === 4 ? [k > 0.62 ? 0.07 * ((k - 0.62) / 0.38) ** 2 : 0, 0] : [0, 0]);
  const out: Geo[] = [dobra(blade(len, z0, (q) => meia(q) * w, 0.0125, fio[0], fio[1], 44), z0, len, curva)];
  // canal escuro no meio e o enfeite do tema, no pé da lâmina
  const p: Prim[] = [cone([0, 0, z0], [curva(0.42)[0], 0, z0 + len * 0.42], 0.0065, 0.0025, s.gd, 0.001, { sz: 2.1 })];
  if (t) out.push(carved(t.guarda(0.074, 0.075, 0.52), 0.0068), carved([...t.pomo(-0.092, 0.68)], 0.0066));
  else p.push(box([0, 0, 0.072], [0.066, 0.017, 0.013], s.g, 0.006), ...Q.map((q) => ell([q * 0.066, 0, 0.076], [0.015, 0.016, 0.017], s.g, 0.004)), ell([0, 0, -0.09], [0.024, 0.022, 0.022], s.g, 0.006), ell([0, 0, -0.108], [0.011, 0.011, 0.011], s.x, 0.001), ell([0, 0, 0.074], [0.017, 0.024, 0.017], v === 48 ? s.gd : s.x, 0.001));
  // anel pro dedo no gancho, farpa na ondulada
  if (f === 4) p.push(ring([0.036, 0, 0.05], 0.019, 0.0055, s.g, 0.002));
  if (f === 2) p.push(...Q.map((q) => cone([q * 0.02, 0, z0 + 0.03], [q * 0.06, 0, z0 + 0.075], 0.0095, 0.002, s.g, 0.003)));
  out.push(carved([...p, ...cabo(s, 0.062, -0.076, 0.0195, 3)], 0.0068));
  return une(out);
}

// a mão fecha numa barra; a placa cobre as costas da mão e as lâminas saem por cima dos dedos
export function buildGarra(s: TemaS, v: number, t?: Tema): Geo {
  const [, n, c] = FORMA[v] ?? [0, 3, 0.5], fio = t ? (t.lam ?? t.fio) : FIO[v] ?? FIO[50], out: Geo[] = [], meia = t ? (q: number) => Math.min(1.15, t.meia(q)) : reta;
  const p: Prim[] = [cone([0, 0, -0.055], [0, 0, 0.055], 0.0185, 0.0185, s.r, 0.004), ell([0, 0, 0.066], [0.066, 0.034, 0.026], s.g, 0.01), ell([0, 0, -0.062], [0.026, 0.024, 0.016], s.gd, 0.004)];
  // placa em escamas, do pulso até as lâminas
  for (const [i, [y, z]] of ([[0.046, 0.058], [0.058, 0.02], [0.058, -0.022]] as const).entries()) p.push(ell([0, y, z], [0.058 - i * 0.006, 0.017, 0.03], i % 2 ? s.gd : s.g, 0.006));
  p.push(ell([0, 0.074, 0.02], [0.017, 0.0115, 0.017], s.x, 0.001), ring([0, 0, 0.052], 0.041, 0.0085, s.r2, 0.003));
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, len = 0.34 - Math.abs(u) * 0.045, x0 = u * (n === 2 ? 0.032 : 0.05), g = blade(len, 0.075, (q) => meia(q) * 0.0165, 0.0095, fio[0], fio[1], 30);
    out.push(dobra(g, 0.075, len, (k) => [x0 + u * 0.03 * k, 0.012 + 0.03 * Math.sin(k * PI * 0.8) * c - 0.075 * k * k * c]));
    p.push(cone([x0, 0.008, 0.055], [x0 + u * 0.005, 0.014, 0.115], 0.0175, 0.012, s.g, 0.005), ell([x0, 0.024, 0.078], [0.0085, 0.008, 0.0085], s.r2, 0.002));
  }
  // a crista do tema, pequena, em cima da placa
  const crista = s.crista(0.2, 0).map((q): Prim => { const m = (a: V3): V3 => [a[0], a[1] + 0.066, a[2] - 0.022]; return ("c" in q ? { ...q, c: m(q.c) } : "a" in q ? { ...q, a: m(q.a), b: m(q.b) } : q) as Prim; });
  out.push(carved([...p, ...crista], 0.0068));
  return une(out);
}
export const facaDeArremesso = (): Geo => une([blade(0.2, 0.0, (q) => reta(q) * 0.021, 0.0085, "#f2f6fa", "#9aa8b8", 20), carved([cone([0, 0, 0], [0, 0, -0.07], 0.0095, 0.008, "#4a3428", 0.002), ring([0, 0, -0.085], 0.013, 0.0042, "#8a96a4", 0.001)], 0.0062)]).translate(0, 0, -0.06) as Geo;

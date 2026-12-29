import { type Prim, box, cone, ell, paint, ring } from "../sculpt";
import { forma } from "../forma";
import { E, both, sin, type Bone, type Def, type V3 } from "./base";
import { chifre } from "./gigantes";
import { olhoFera, quad } from "./quad";

// Corpos da Garganta dos Saqueadores que não são gente: a SERPE DE AREIA (dragão que nunca teve asa: no lugar dela, uma gola que se abre) e a
// BESTA DE CARGA (couraça em placa, seis olhos, e a mercadoria dos outros nas costas).

const f3 = (l: number[][], c: string, k = 0.01): Prim => forma(l, c, k);
// ------------------------------------------------------------------ serpe
function gola(s: number, y: number, z: number, cor: string, verso: string, osso: string): Bone {
  const a: V3 = [0.07 * s, y, z], p1: V3 = [0.2 * s, y + 0.26, z - 0.06], p2: V3 = [0.33 * s, y + 0.13, z - 0.09], p3: V3 = [0.34 * s, y - 0.05, z - 0.09], p4: V3 = [0.22 * s, y - 0.17, z - 0.05];
  return { at: a, parent: 1, prims: [p1, p2, p3, p4].map((q) => cone(a, q, 0.017, 0.006, osso, 0.004)), sheet: { pts: [[0.05 * s, y + 0.12, z], p1, [0.29 * s, y + 0.2, z - 0.06], p2, [0.36 * s, y + 0.04, z - 0.08], p3, [0.3 * s, y - 0.12, z - 0.06], p4, [0.05 * s, y - 0.12, z]], color: cor, back: verso } };
}
interface SerpeO { m?: string; l?: string; d?: string; faixa?: string; veneno?: string; gola?: [string, string]; scale?: number; extra?: (o: { y: number; L: number; W: number; H: number }) => Prim[]; mark?: Prim[] }
function serpe(o: SerpeO = {}): Def {
  const c = { m: o.m ?? "#bb8448", l: o.l ?? "#ecd2a0", d: o.d ?? "#6e3a22", eye: "#fff04a" }, fx = o.faixa ?? "#8a4a28", vn = o.veneno ?? "#a8d83a", L = 0.52, H = 0.135, leg = 0.2, nk: [number, number, number] = [0.17, 0.19, 0.105];
  const d = quad({ c, L, W: 0.17, H, leg, lr: 0.062, chest: 1.12, rump: 0.96, foot: "garra", fc: "#4a2a1c", neck: nk, tail: "fina", pelo: 0, a: "bando", scale: o.scale ?? 1.5, hs: 1.12,
    head: { r: [0.128, 0.098, 0.15], sn: [0.25, 0.092, 0.05, 0.04], eye: [0.076, 0.07, 0.125, 0.034], glow: true, jaw: true, fang: -0.06, mark: [
      ...both((s) => [
        ...chifre([[0.07 * s, 0.09, -0.02], [0.1 * s, 0.15, -0.12], [0.11 * s, 0.16, -0.24], [0.09 * s, 0.21, -0.33]], 0.03, "#ead6ac"),
        cone([0.105 * s, 0.03, 0.02], [0.17 * s, 0.04, -0.09], 0.032, 0.004, c.d, 0.01), cone([0.1 * s, -0.03, 0.02], [0.155 * s, -0.05, -0.08], 0.028, 0.004, c.d, 0.01), // espinho de queixo
        paint(ell([0.032 * s, 0.022, 0.375], [0.014, 0.012, 0.022], "#3a1a10")), paint(ell([0.07 * s, -0.075, 0.12], [0.05, 0.035, 0.09], vn)), // a bolsa do veneno aparece por baixo
      ]),
      ...[0.1, 0.18, 0.26].map((z, i) => cone([0, 0.085 - i * 0.02, z], [0, 0.125 - i * 0.022, z - 0.03], 0.02, 0.004, c.d, 0.006)), ...(o.mark ?? []),
    ] },
    extra: (q) => [
      // vela baixa no lombo: placa comprida, uma encostada na outra
      ...Array.from({ length: 9 }, (_, i) => { const z = q.L * 1.0 - i * q.L * 0.27, h = 0.13 - Math.abs(i - 3) * 0.015; return f3([[0, q.y + q.H * 0.9, z, 0.022, 0.05, 0.06], [0, q.y + q.H + h * 0.6, z - 0.05, 0.014, 0.03, 0.05], [0, q.y + q.H + h, z - 0.1, 0.006, 0.01, 0.02]], i % 2 ? fx : c.d, 0.008); }),
      ...both((s) => Array.from({ length: 6 }, (_, i) => paint(cone([q.W * 0.35 * s, q.y + q.H * 1.02, q.L * (0.9 - i * 0.34)], [q.W * 1.05 * s, q.y - q.H * 0.15, q.L * (0.72 - i * 0.34)], 0.03, 0.012, fx)))), // listra
      ...both((s) => [0, 1, 2, 3, 4].map((i) => cone([q.W * 0.98 * s, q.y + q.H * 0.2, q.L * (0.7 - i * 0.34)], [q.W * 1.32 * s, q.y + q.H * 0.28, q.L * (0.5 - i * 0.34)], 0.024, 0.004, c.d, 0.01))),
      ...Array.from({ length: 6 }, (_, i) => paint(ell([0, q.y - q.H * 0.9, q.L * (0.9 - i * 0.34)], [q.W * 0.62, 0.05, 0.035], "#d8b478"))),
      ...(o.extra?.(q) ?? []),
    ],
    ride: (y) => [gola(1, y + H * 0.45 + nk[0] + 0.01, L * 0.82 + nk[1] - 0.09, ...(o.gola ?? ["#d8542a", "#f0a040"]), c.d), gola(-1, y + H * 0.45 + nk[0] + 0.01, L * 0.82 + nk[1] - 0.09, ...(o.gola ?? ["#d8542a", "#f0a040"]), c.d)],
  });
  const f = d.bones.length - 2; d.bones[f].parent = d.bones[f + 1].parent = 1;
  const anda = d.anim;
  d.anim = (p) => {
    anda(p);
    // a gola: fechada pra trás quando anda, aberta e tremendo quando vai dar o bote
    const morto = p.st === "dead", k = morto ? 0 : p.st === "windup" ? p.k : p.st === "strike" || p.st === "charge" ? 1 : 0.12 + 0.05 * sin(p.t * 1.7), treme = k > 0.5 ? sin(p.t * 34) * 0.05 : 0;
    for (const [i, s] of [[f, 1], [f + 1, -1]]) E(p.B[i], 0, (1.25 - k * 1.2 + treme) * s, 0);
    if (p.st === "windup") p.B[1].rotation.x -= 0.42 * p.k; else if (p.st === "strike") p.B[1].rotation.x += 0.3;
  };
  return d;
}
// a do poço: caiu pequena, cresceu lá dentro, e subiu com a corda e o balde
const doPoco = (): Def => serpe({ m: "#9aa88c", l: "#e8ecd4", d: "#3e4c42", faixa: "#5c7466", veneno: "#6ae0b0", gola: ["#2f8a86", "#8ae0c8"], scale: 2.1,
  extra: (q) => [0, 1, 2].map((i) => ring([0, q.y + 0.03 + i * 0.012, q.L * (0.98 - i * 0.12)], q.W * (1.02 + i * 0.05), 0.022, i % 2 ? "#a8845a" : "#c8a878", 0.006, { rot: [1.35, 0, 0] } as Partial<Prim>)).concat([cone([0.13, q.y - 0.08, q.L * 0.98], [0.16, q.y - 0.2, q.L * 1.0], 0.012, 0.012, "#c8a878", 0.003), cone([0.16, q.y - 0.2, q.L], [0.165, q.y - 0.31, q.L], 0.062, 0.05, "#8a5c38", 0.006), ring([0.16, q.y - 0.21, q.L], 0.062, 0.01, "#6a6e74", 0.002)]),
});

// ------------------------------------------------------------------ besta de carga
function besta(): Def {
  const c = { m: "#8a6a54", l: "#c8a888", d: "#4a342c", eye: "#ffc83a" }, PL = "#6e5a52", PLT = "#9a8474", IVO = "#ead8b4", L = 0.56, W = 0.29, H = 0.28;
  const pano = "#a83428", pano2 = "#e0b04a", saco = "#c8a46a", corda = "#7a5a38";
  const d = quad({ c, L, W, H, leg: 0.4, lr: 0.118, chest: 1.16, rump: 1.02, foot: "garra", fc: "#3a2c28", neck: [0.02, 0.24, 0.205], tail: "tufo", pelo: 0, a: "bruto", scale: 1.62, voxel: 0.02, hs: 1.2,
    head: { r: [0.185, 0.15, 0.19], sn: [0.2, 0.135, 0.105, 0.07], eye: [0.122, 0.04, 0.158, 0.03], glow: true, jaw: true, fang: 0.07, mark: [
      ...olhoFera(0.098, 0.095, 0.165, 0.024, "#ffc83a", c.d, true, true), ...olhoFera(0.145, 0.1, 0.105, 0.021, "#ffc83a", c.d, true, true), // seis olhos: dois pra estrada, quatro pra carga
      f3([[0, 0.12, 0.1, 0.13, 0.05, 0.1], [0, 0.155, 0.0, 0.17, 0.06, 0.12], [0, 0.14, -0.13, 0.19, 0.07, 0.09]], PL, 0.012), // testeira
      ...chifre([[0, 0.05, 0.3], [0, 0.16, 0.35], [0, 0.27, 0.34], [0, 0.35, 0.29]], 0.052, IVO), ...chifre([[0, 0.1, 0.2], [0, 0.17, 0.22], [0, 0.22, 0.2]], 0.03, IVO),
      ...both((s) => [cone([0.17 * s, 0.03, -0.02], [0.3 * s, -0.02, 0.05], 0.05, 0.008, IVO, 0.012), paint(ell([0.04 * s, 0.0, 0.42], [0.02, 0.016, 0.02], "#2a1a16"))]),
    ] },
    extra: ({ y, L, W, H }) => [
      // couraça: cinta por cima de cinta, da nuca à garupa, com a quina clara
      ...Array.from({ length: 6 }, (_, i) => { const z = L * (0.86 - i * 0.36), k = 1.13 - Math.abs(i - 1.5) * 0.045; return f3([[0, y + H * 0.42, z + 0.1, W * k * 0.97, H * 0.84, 0.05, 2.3], [0, y + H * 0.45, z, W * k * 1.03, H * 0.9, 0.06, 2.3], [0, y + H * 0.47, z - 0.075, W * k * 1.09, H * 0.95, 0.03, 2.3]], i % 2 ? PL : "#7a655a", 0.012); }),
      ...both((s) => Array.from({ length: 6 }, (_, i) => cone([W * 1.08 * s, y + H * 0.1, L * (0.78 - i * 0.36)], [W * 1.34 * s, y - H * 0.12, L * (0.66 - i * 0.36)], 0.042, 0.008, PLT, 0.012))),
      ...both((s) => [0, 1].map((i) => ring([W * 0.62 * s, 0.2, L * (0.6 - i * 1.2)], 0.125, 0.02, "#5a4a44", 0.006))),
    ],
    ride: (y, W) => [{ at: [0, y + H, 0], parent: 0, prims: [
      // manta, dois fardos, a arca com ferragem, o tapete enrolado e a jarra: tudo dos outros
      f3([[0, y + H * 1.2, 0.2, W * 1.0, 0.05, 0.05, 2.6], [0, y + H * 1.28, 0, W * 1.08, 0.06, 0.2, 2.6], [0, y + H * 1.2, -0.24, W * 1.0, 0.05, 0.05, 2.6]], pano, 0.01), ...both((s) => [box([W * 1.12 * s, y + H * 0.45, -0.02], [0.02, 0.2, 0.2], pano, 0.012), paint(box([W * 1.12 * s, y + H * 0.24, -0.02], [0.04, 0.028, 0.22], pano2)), f3([[W * 1.18 * s, y + H * 0.35, 0.1, 0.09, 0.12, 0.05], [W * 1.28 * s, y + H * 0.4, -0.02, 0.13, 0.17, 0.12], [W * 1.18 * s, y + H * 0.35, -0.15, 0.09, 0.12, 0.05]], saco, 0.012), ring([W * 1.26 * s, y + H * 0.42, -0.02], 0.135, 0.013, corda, 0.004, { rot: [1.57, 0, 0] } as Partial<Prim>)]),
      box([0, y + H * 1.75, 0.02], [0.17, 0.1, 0.12], "#7a4c2c", 0.012), box([0, y + H * 2.12, 0.02], [0.175, 0.03, 0.125], "#94603a", 0.02), ...[-0.1, 0.1].map((x) => box([x, y + H * 1.86, 0.02], [0.016, 0.14, 0.132], "#c89a3a", 0.004)), ell([0, y + H * 1.86, 0.15], [0.028, 0.034, 0.014], "#f0c850", 0.003),
      cone([-W * 0.95, y + H * 1.62, -0.2], [W * 0.95, y + H * 1.62, -0.2], 0.08, 0.08, "#3a6a7a", 0.008), ...[-0.6, 0, 0.6].map((t) => ring([W * t, y + H * 1.62, -0.2], 0.082, 0.012, pano2, 0.003, { rot: [0, 0, 1.57] } as Partial<Prim>)),
      ell([0.12, y + H * 2.45, 0.02], [0.055, 0.075, 0.055], "#b8643a", 0.006), cone([0.12, y + H * 2.66, 0.02], [0.12, y + H * 2.78, 0.02], 0.024, 0.032, "#d0845a", 0.004),
    ] }],
  });
  const f = d.bones.length - 1, anda = d.anim;
  d.anim = (p) => { anda(p); const v = p.st === "dead" ? 0 : 0.03 + p.run * 0.07 + (p.st === "charge" ? 0.08 : 0); E(p.B[f], sin(p.t * (3 + p.run * 6)) * v * 0.6, 0, p.st === "dead" ? 0.35 : sin(p.t * (2.2 + p.run * 5)) * v); };
  return d;
}
export const GARGANTA_BICHOS: Record<string, () => Def> = { "serpe-areia": () => serpe(), "serpe-do-poco": doPoco, "besta-carga": besta };

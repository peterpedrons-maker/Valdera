import { ARCO, BESTA } from "./coreo-cacadora";
import type { Coreo } from "./coreo";
import { C, D0, E0, X, canhota } from "./coreo-50";
import { seg } from "./coreo-guerreiro";
import type { WeaponId } from "./rig";

// Os gestos das habilidades do molde clássico (sim/data/classico.ts)
// assobia com dois dedos e aponta pro lado, chamando
const chama = C(1.02, [
  X(0.14, { h: -0.05, c: [-4, -10, 0], o: [0, -8], L: [0.34, 0.9, 0.12], bL: [0.1, 1, 0.3], R: [-0.06, 1.35, 0.26], pR: [0, 0, -1], cR: [-1, -0.3, 0], e: E0, d: D0, w: "pausa" }),
  X(0.4, { h: -0.07, c: [6, -6, 0], o: [0, -4], L: [0.34, 0.9, 0.12], bL: [0.1, 1, 0.3], R: [-0.06, 1.33, 0.27], pR: [0, 0, -1], cR: [-1, -0.3, 0] }),
  X(0.56, { h: -0.12, z: 0.06, q: [4, -10, 0], c: [12, -16, 0], o: [14, 0], L: [0.34, 0.86, 0.08], bL: [0.1, 1, 0.3], R: [-0.5, 0.86, 0.44], pR: [0, -1, 0.1], dR: [-0.5, -0.4, 0.7], w: "seco" }), seg(0.84),
]);
// o corpo se abre pra trás, o peito pro céu: ele uiva junto
const uiva = C(1.16, [
  X(0.14, { h: -0.2, z: 0.05, q: [10, 0, 0], c: [26, 0, 0], o: [18, 0], L: [0.36, 0.8, 0.26], bL: [0.1, 1, 0.3], R: [-0.36, 0.72, 0.26], e: E0, d: D0 }),
  X(0.34, { h: 0.01, z: -0.05, q: [-8, 0, 0], c: [-28, 0, 0], o: [-34, 0], L: [0.56, 0.86, -0.12], bL: [0.1, 1, 0.3], R: [-0.58, 0.92, -0.14], w: "seco" }),
  X(0.74, { h: 0, z: -0.05, q: [-7, 0, 0], c: [-25, 4, 0], o: [-31, 4], L: [0.56, 0.88, -0.12], bL: [0.1, 1, 0.3], R: [-0.58, 0.94, -0.14], w: "pausa" }), seg(0.96),
]);
// o braço corta o ar e aponta: é ali
const manda = (k: number): Coreo => C(0.82 + k * 0.14, [
  X(0.1, { h: -0.08, z: -0.05, q: [0, -14, 0], c: [-6, -26, 0], o: [0, 10], L: [0.34, 0.88, 0.1], bL: [0.1, 1, 0.3], R: [-0.42, 1.44, -0.12], e: E0, d: D0 }),
  X(0.22, { h: -0.18 - k * 0.04, z: 0.12, q: [8, 12, 0], c: [14, 22, 0], o: [0, -8], L: [0.4, 0.8, -0.04], bL: [0.1, 1, 0.3], R: [-0.24, 1.18, 0.66], pR: [0, -1, 0.1], dR: [0, 0.05, 1], w: "seco" }),
  X(0.5 + k * 0.14, { h: -0.16, z: 0.1, c: [12, 18, 0], L: [0.4, 0.82, -0.02], bL: [0.1, 1, 0.3], R: [-0.24, 1.17, 0.64], pR: [0, -1, 0.1], dR: [0, 0.05, 1], w: "pausa" }), seg(0.66 + k * 0.14),
], { mR: "point" });
const mirado = (c: Coreo): Coreo => ({ ...c, dur: 0.9, passos: c.passos.filter((p) => p.t >= 0.15).map((p) => ({ ...p, t: Math.max(0.03, p.t - 0.12) })) }); // a mira já foi na conjuração: aqui é só a solta
const L: Record<string, Coreo> = { lobo: chama, uivo: uiva, bote: manda(0), matilha: manda(1) };
export const CLASSICO: Record<string, Coreo> = { ...L, mirado: mirado(ARCO.certeiro), praga: C(0.94, [
  X(0.07, { h: -0.16, z: -0.06, q: [0, 26, 0], c: [6, 34, 0], o: [0, -20], R: [0.16, 1.1, 0.34], b: [0.8, 0.3, 0.3], g: 1, e: E0, d: D0 }),
  X(0.17, { h: -0.28, z: 0.2, q: [10, -12, 0], c: [20, -26, 0], o: [0, 14], R: [-0.46, 0.84, 0.44], b: [-0.7, -0.1, 0.7], g: 1, e: [0.16, 0.34, 8], d: [-0.18, -0.3, -24, 0.06], w: "seco" }),
  X(0.3, { h: -0.24, z: 0.16, c: [14, -20, 0], o: [0, 10], R: [-0.3, 1.0, 0.56], b: [-0.2, 0.5, 0.84], g: 1, e: [0.16, 0.34, 8], d: [-0.18, -0.3, -24, 0.06] }),
  X(0.48, { h: -0.22, z: 0.16, c: [10, -14, 0], R: [-0.26, 1.12, 0.56], b: [-0.1, 0.8, 0.6], g: 1, w: "pausa" }), seg(0.7),
]) };
export const CLASSICO_ARMA: Partial<Record<WeaponId, Record<string, Coreo>>> = { crossbow: { ...Object.fromEntries(Object.entries(L).map(([k, c]) => [k, canhota(c)])), mirado: mirado(BESTA.certeiro) } };

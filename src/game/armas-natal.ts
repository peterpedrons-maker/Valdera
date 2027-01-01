import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Tema } from "./oficina-armas";
import { carved, paintGeo, type Geo, type V3, type WeaponId } from "./rig";
import { box, cone, ell, markShiny, ring, type Prim } from "./sculpt";

// ARMAS DE NATAL: o tema 60 da oficina (oficina-armas.ts). Só aparece com a fantasia vestida (fantasias.ts). O que é de fio vira bastão doce; o resto sai do tema
export const V_NATAL = 60;
const VERM = "#c9222c", NEVE = "#fbf6ef", VERDE = "#2f8a4a", VERDED = "#1d5c34", OURO = "#f2c04a", OUROD = "#b07f22", PI = Math.PI, Q = [1, -1];
markShiny(0.9, OURO, VERM);
const roda = (n: number, f: (c: number, s: number, i: number) => Prim | Prim[], a0 = 0): Prim[] => Array.from({ length: n }, (_, i) => f(Math.cos(a0 + (i / n) * PI * 2), Math.sin(a0 + (i / n) * PI * 2), i)).flat();
const E = (z: number, y: number, x = 0.045): V3 => [x, y, z];
const limpa = (g: Geo): Geo => (g.index ? (g.toNonIndexed() as Geo) : g);
const une = (l: Geo[]): Geo => mergeGeometries(l.map(limpa))!;
// laço de presente, com duas orelhas e duas pontas, no plano xz
const laco = (p: V3, k: number, c = VERM): Prim[] => [ell(p, [0.02 * k, 0.018 * k, 0.02 * k], c, 0.002), ...Q.flatMap((q) => [ell([p[0] + q * 0.042 * k, p[1], p[2] + 0.014 * k], [0.032 * k, 0.014 * k, 0.022 * k], c, 0.004), cone(p, [p[0] + q * 0.04 * k, p[1], p[2] - 0.062 * k], 0.01 * k, 0.018 * k, c, 0.003, { sz: 0.5 })])];
const estrela = (p: V3, r: number, c = OURO): Prim[] => [ell(p, [r * 0.42, r * 0.28, r * 0.42], c, 0.004), ...Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * PI * 2; return cone(p, [p[0] + Math.sin(a) * r, p[1], p[2] + Math.cos(a) * r], r * 0.34, r * 0.04, c, 0.004, { sz: 0.7 }); })];
const guizo = (p: V3, r: number): Prim[] => [ell(p, [r, r, r], OURO, 0.001), ring(p, r * 0.97, r * 0.17, OUROD, 0.001)];

// BASTÃO DOCE: um tubo listrado que segue o caminho `p`, com raio `r(t)`; `chato` achata de lado (vira lâmina). A listra é por face, então sai nítida
function bastao(p: V3[], r: (t: number) => number, chato = 1, listras = 9, cores: [string, string] = [VERM, NEVE]): Geo {
  const cur = new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), M = Math.max(40, listras * 10), N = 20, C = cores.map((h) => new THREE.Color(h)), pos: number[] = [], nor: number[] = [], col: number[] = [];
  const pt: THREE.Vector3[][] = [], ce: THREE.Vector3[] = [];
  for (let i = 0; i <= M; i++) { const t = i / M, c = cur.getPointAt(t), d = cur.getTangentAt(t), y = new THREE.Vector3(0, 1, 0), x = y.clone().cross(d).normalize(), k = Math.max(0.0006, r(t)); ce.push(c); pt.push(Array.from({ length: N }, (_, j) => { const a = (j / N) * PI * 2; return c.clone().addScaledVector(x, Math.cos(a) * k).addScaledVector(y, Math.sin(a) * k * chato); })); }
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, o: THREE.Vector3, k: THREE.Color) => { const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(), v = n.dot(a.clone().sub(o)) < 0 ? [a, c, b] : [a, b, c]; if (v[1] === c) n.negate(); for (const q of v) pos.push(q.x, q.y, q.z), nor.push(n.x, n.y, n.z), col.push(k.r, k.g, k.b); };
  for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const k = C[Math.floor(((i / M) * listras + j / N) * 2) % 2 ? 1 : 0], l = (j + 1) % N; tri(pt[i][j], pt[i + 1][j], pt[i + 1][l], ce[i], k), tri(pt[i][j], pt[i + 1][l], pt[i][l], ce[i], k); }
  const g = new THREE.BufferGeometry() as Geo, n = pos.length / 3; g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3)), g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(nor), 3)), g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(col), 3)), g.setAttribute("shine", new THREE.BufferAttribute(new Float32Array(n).fill(0.55), 1)), g.setAttribute("tex", new THREE.BufferAttribute(new Float32Array(n), 1));
  return g;
}
// lâmina de bastão: reta, e a ponta dobra num gancho
const espada = (len: number, z0: number, w: number, gancho: number): Geo => bastao([[0, 0, z0], [0, 0, z0 + len * 0.35], [0, 0, z0 + len * 0.7], [0, 0, z0 + len - gancho], [gancho * 0.35, 0, z0 + len], [gancho * 1.15, 0, z0 + len - gancho * 0.1], [gancho * 1.45, 0, z0 + len - gancho * 0.85]], (t) => w * (t < 0.04 ? 0.6 + t * 10 : t > 0.97 ? Math.sqrt(Math.max(0, (1 - t) / 0.03)) : 1), 0.62, Math.round(len * 11));
const punho = (z0: number, z1: number, r: number): Prim[] => [cone([0, 0, z0], [0, 0, z1], r, r * 1.05, VERDED, 0.004), ...Array.from({ length: 4 }, (_, i) => ring([0, 0, z0 + ((i + 0.6) / 4) * (z1 - z0)], r * 1.04, r * 0.24, VERDE, 0.002, { rot: [PI / 2, 0, 0] })), ...guizo([0, 0, z1 - r * 1.5], r * 1.45)];
const guarda = (z: number, W: number, k: number): Prim[] => [cone([-W, 0, z], [W, 0, z], 0.018 * k, 0.018 * k, OURO, 0.006), ...Q.map((q) => ell([q * W, 0, z], [0.027 * k, 0.025 * k, 0.027 * k], VERM, 0.001)), ...laco([0, 0.024 * k, z], 1.15 * k), ...laco([0, -0.024 * k, z], 1.15 * k)];

export function armaNatal(id: WeaponId): Geo | null {
  if (id === "greatsword") return une([espada(1.14, 0.14, 0.052, 0.13), carved([...guarda(0.13, 0.17, 1.25), ...punho(0.1, -0.29, 0.029)], 0.0098)]);
  if (id === "longsword" || id === "sword") return une([espada(0.84, 0.11, 0.04, 0.1), carved([...guarda(0.1, 0.11, 0.95), ...punho(0.07, -0.1, 0.0245)], 0.0084)]);
  if (id === "twinswords") return une([espada(0.7, 0.1, 0.034, 0.085), carved([...guarda(0.09, 0.085, 0.8), ...punho(0.06, -0.1, 0.0225)], 0.0078)]);
  if (id === "shortsword") return une([espada(0.58, 0.09, 0.034, 0.08), carved([...guarda(0.08, 0.08, 0.78), ...punho(0.055, -0.09, 0.0225)], 0.0076)]);
  if (id === "daggers") return une([espada(0.34, 0.07, 0.026, 0.055), carved([...guarda(0.06, 0.058, 0.62), ...punho(0.045, -0.085, 0.0195)], 0.0066)]);
  // alabarda: haste listrada, pinheirinho nevado de machado e a estrela na ponta
  if (id === "halberd") return une([bastao([[0, 0, -0.66], [0, 0, 0.2], [0, 0, 1.0]], () => 0.0215, 1, 15), carved([...[0, 1, 2].map((i) => cone([0, 0, 0.74 + i * 0.09], [0, 0, 0.9 + i * 0.09], 0.13 - i * 0.032, 0.012, i % 2 ? VERDED : VERDE, 0.006, { sz: 0.5 })), ...[0, 1, 2].flatMap((i) => Q.map((q) => ell([q * (0.1 - i * 0.026), 0, 0.752 + i * 0.09], [0.019, 0.019, 0.019], [VERM, OURO, NEVE][i], 0.001))), ...estrela([0, 0, 1.14], 0.082), ...laco([0, 0.03, 0.7], 1.3), ...guizo([0, 0, -0.68], 0.03)], 0.0092)]);
  // martelo de guerra: a cabeça é um presente embrulhado
  if (id === "warhammer") { const z = 0.82; return une([bastao([[0, 0, -0.36], [0, 0, 0.2], [0, 0, 0.72]], () => 0.0255, 1, 10), carved([box([0, 0, z], [0.205, 0.105, 0.115], VERDE, 0.014), box([0, 0, z], [0.03, 0.111, 0.121], VERM, 0.006), box([0, 0, z], [0.211, 0.03, 0.121], VERM, 0.006), ...laco([0, 0.0, z + 0.135], 2.3), ...Q.flatMap((q) => roda(4, (c, s) => ell([q * 0.205, c * 0.06, z + s * 0.066], [0.006, 0.014, 0.014], NEVE, 0.001), 0.78)), ...guizo([0, 0, -0.39], 0.036), ring([0, 0, 0.69], 0.032, 0.012, OURO, 0.003, { rot: [PI / 2, 0, 0] })], 0.0112)]); }
  // maça do Paladino: sino de Natal com azevinho
  if (id === "mace") { const z = 0.5; return une([bastao([[0, 0, -0.14], [0, 0, 0.2], [0, 0, 0.44]], () => 0.022, 1, 7), carved([cone([0, 0, z - 0.02], [0, 0, z + 0.12], 0.05, 0.112, OURO, 0.012), ell([0, 0, z - 0.02], [0.056, 0.056, 0.04], OURO, 0.01), ring([0, 0, z + 0.125], 0.112, 0.016, OUROD, 0.003, { rot: [PI / 2, 0, 0] }), ell([0, 0, z + 0.145], [0.036, 0.036, 0.036], VERM, 0.002), ...roda(4, (c, s, i) => ell([c * 0.062, s * 0.062, z + 0.0], [0.03, 0.03, 0.017], i % 2 ? VERDE : VERDED, 0.004)), ...roda(3, (c, s) => ell([c * 0.064, s * 0.064, z + 0.022], [0.013, 0.013, 0.013], VERM, 0.001)), ...guizo([0, 0, -0.16], 0.03)], 0.0096)]); }
  // clava: um tronco de bolo de Natal, com calda e cerejas
  if (id === "club") return une([bastao([[0, 0, -0.36], [0, 0, 0.0], [0, 0, 0.36]], () => 0.031, 1, 8), carved([cone([0, 0, 0.34], [0, 0, 0.84], 0.07, 0.108, "#6a3c22", 0.02), ell([0, 0, 0.86], [0.108, 0.108, 0.07], "#6a3c22", 0.02), ell([0, 0, 0.9], [0.112, 0.112, 0.05], NEVE, 0.012), ...roda(9, (c, s, i) => cone([c * 0.1, s * 0.1, 0.9], [c * 0.108, s * 0.108, 0.74 - (i % 3) * 0.05], 0.024, 0.014, NEVE, 0.012)), ...roda(3, (c, s) => ell([c * 0.045, s * 0.045, 0.965], [0.026, 0.026, 0.026], VERM, 0.001)), ...roda(3, (c, s) => ell([c * 0.05, s * 0.05, 0.95], [0.03, 0.03, 0.01], VERDE, 0.002), 1), ring([0, 0, 0.42], 0.078, 0.014, OURO, 0.003, { rot: [PI / 2, 0, 0] }), ...guizo([0, 0, -0.39], 0.036)], 0.0118)]);
  // cajado: bastão doce inteiro, com o gancho lá em cima e uma estrela pendurada
  if (id === "staff") return une([bastao([[0, 0, -0.62], [0, 0, 0], [0, 0, 0.5], [0, 0, 0.72], [0.05, 0, 0.84], [0.15, 0, 0.84], [0.2, 0, 0.74], [0.2, 0, 0.66]], (t) => 0.028 * (t > 0.985 ? 0.6 : 1), 1, 17), carved([cone([0.13, 0, 0.82], [0.13, 0, 0.7], 0.004, 0.004, OURO, 0.001), ...estrela([0.13, 0, 0.64], 0.07), ...laco([0, 0.03, 0.46], 1.7), ...laco([0, -0.03, 0.46], 1.7)], 0.0084)]);
  if (id === "wand") return une([bastao([[0, 0, -0.12], [0, 0, 0.1], [0, 0, 0.32]], () => 0.0185, 1, 8), carved([...estrela([0, 0, 0.39], 0.078), ...laco([0, 0.018, 0.29], 0.85), ell([0, 0, -0.13], [0.022, 0.022, 0.022], OURO, 0.002)], 0.0068)]);
  // foice: meia-lua de gelo no cabo listrado
  if (id === "scythe") return une([bastao([[0, 0, -0.6], [0, 0, 0], [0, 0, 0.84]], () => 0.0225, 1, 15), bastao([[-0.02, 0, 0.84], [0.16, 0, 0.9], [0.34, 0, 0.82], [0.47, 0, 0.62], [0.5, 0, 0.48]], (t) => 0.07 * (1 - t) ** 0.7 + 0.002, 0.24, 1, ["#dff4ff", "#a8dcf8"]), carved([...roda(4, (c, s) => cone([0.05 + c * 0.02, s * 0.02, 0.88], [0.05 + c * 0.05, s * 0.03, 0.99], 0.02, 0.002, "#dff4ff", 0.003)), ...laco([0, 0.028, 0.78], 1.5), ...laco([0, -0.028, 0.78], 1.5), ...guizo([0, 0, -0.62], 0.03)], 0.0088)]);
  if (id === "scepter") return une([bastao([[0, 0, -0.16], [0, 0, 0.1], [0, 0, 0.32]], () => 0.0205, 1, 8), carved([...estrela([0, 0, 0.47], 0.125), ell([0, 0, 0.47], [0.032, 0.03, 0.032], "#fff6d0", 0.001), cone([0, 0, 0.3], [0, 0, 0.37], 0.026, 0.05, VERDE, 0.006), ...roda(5, (c, s, i) => ell([c * 0.05, s * 0.05, 0.365], [0.015, 0.015, 0.015], i % 2 ? OURO : VERM, 0.001)), ...guizo([0, 0, -0.18], 0.027)], 0.0084)]);
  return null;
}
// bola e maraca: enfeite de árvore, com a tampinha dourada
export const bolaNatal = (): Geo => carved([ell([0, 0, 0], [0.108, 0.108, 0.108], VERM, 0.001), ring([0, 0, 0], 0.106, 0.013, OURO, 0.002, { rot: [PI / 2, 0, 0] }), ...Q.map((q) => ring([0, 0, q * 0.05], 0.094, 0.008, NEVE, 0.001, { rot: [PI / 2, 0, 0] })), cone([0, 0, 0.095], [0, 0, 0.125], 0.032, 0.028, OURO, 0.002), ring([0, 0, 0.138], 0.016, 0.005, OUROD, 0.001), ...roda(6, (c, s) => ell([c * 0.108, s * 0.108, 0.024], [0.012, 0.012, 0.012], NEVE, 0.001))], 0.0078);
export const maracaNatal = (): Geo => une([bastao([[0, 0, -0.13], [0, 0, 0.04], [0, 0, 0.18]], () => 0.0185, 1, 6), carved([ell([0, 0, 0.26], [0.084, 0.084, 0.09], VERDE, 0.001), ring([0, 0, 0.26], 0.083, 0.012, OURO, 0.002, { rot: [PI / 2, 0, 0] }), cone([0, 0, 0.16], [0, 0, 0.185], 0.026, 0.04, OURO, 0.004), ...roda(7, (c, s, i) => ell([c * 0.083, s * 0.083, 0.285 - (i % 2) * 0.05], [0.0125, 0.0125, 0.0125], i % 2 ? NEVE : VERM, 0.001)), ...estrela([0, 0, 0.365], 0.035), ...laco([0, 0.02, 0.15], 0.9)], 0.0074)]);

export const TEMA_NATAL: Tema = {
  fio: [NEVE, VERDE], lam: [NEVE, "#e0cfc8"], g: OURO, gd: OUROD, w: VERDED, r: VERM, r2: NEVE, x: VERM,
  meia: (t) => (t < 0.8 ? 1 - 0.1 * t : 0.92 * Math.sqrt(Math.max(0, (1 - t) / 0.2))), veio: [VERM, 0.34, 0.9],
  guarda: (W, z, s) => guarda(z, W, s), pomo: (z, s) => guizo([0, 0, z], 0.038 * s),
  // machado: um pinheirinho deitado, de borda nevada
  gume: [[0, 0.1], [0.14, 0.17], [0.13, 0.11], [0.27, 0.16], [0.25, 0.08], [0.41, 0.02], [0.27, -0.06], [0.28, -0.15], [0.14, -0.1], [0.15, -0.18], [0, -0.1]],
  costas: (k, z) => [...estrela([-0.085 * k, 0, z], 0.085 * k)],
  maca: (z) => [ell([0, 0, z], [0.09, 0.09, 0.09], VERM, 0.002)],
  topo: (z, s) => estrela([0, 0, z + 0.1 * s], 0.11 * s), joia: (z, s) => [ell([0, 0, z + 0.1 * s], [0.03 * s, 0.034 * s, 0.03 * s], "#fff6d0", 0)],
  arco: { r: 0.05, d: 0.1, c: VERM, seg: NEVE, pontas: (z, y, q) => [...guizo([0, y, z + q * 0.02], 0.022)], meio: [cone([0, -0.095, -0.08], [0, -0.095, 0.08], 0.026, 0.026, VERDE), ...Q.map((q) => ring([0, -0.095, q * 0.082], 0.027, 0.008, OURO, 0.002, { rot: [PI / 2, 0, 0] })), ...laco([0, -0.125, 0.1], 1.1)] },
  besta: { sweep: 0.12, pontas: (p) => guizo(p, 0.026), frente: (z) => [...laco([0, 0.045, z - 0.02], 1.25), ell([0, 0.0, z - 0.14], [0.034, 0.034, 0.014], NEVE, 0.004), ell([0, 0.0, z - 0.22], [0.034, 0.034, 0.014], NEVE, 0.004)] },
  // orbe: globo de neve com o pinheirinho dentro e base vermelha
  orbe: { core: "#bfe4f8", lit: "#ffffff", aros: [[0, 1.16]], mais: (r) => [cone([0, -r * 1.05, 0], [0, -r * 1.5, 0], r * 0.72, r * 0.9, VERM, 0.004), ring([0, -r * 1.5, 0], r * 0.9, 0.011, OURO, 0.002, { rot: [0, 0, 0] }), ...[0, 1, 2].map((i) => cone([0, -r * 0.5 + i * r * 0.42, r * 0.62], [0, r * 0.15 + i * r * 0.42, r * 0.62 - i * r * 0.12], r * (0.52 - i * 0.12), r * 0.05, i % 2 ? VERDED : VERDE, 0.003)), ...roda(7, (c, s) => ell([c * r * 1.04, s * r * 0.9, r * 0.35], [0.0085, 0.0085, 0.0085], "#ffffff", 0))] },
  // escudo: guirlanda de pinheiro com bolinhas e laço
  escudo: { forma: [[-0.2, 0.24], [0, 0.31], [0.2, 0.24], [0.27, 0], [0.19, -0.25], [0, -0.34], [-0.19, -0.25], [-0.27, 0]], curva: true, borda: VERDED, campo: VERM, k: 0.7, p: [
    ...roda(16, (c, s, i) => ell(E(c * 0.215, s * 0.255 - 0.015, 0.045), [0.034, 0.055, 0.055], i % 2 ? VERDE : VERDED, 0.012)), ...roda(8, (c, s, i) => ell(E(c * 0.215, s * 0.255 - 0.015, 0.083), [0.022, 0.024, 0.024], [OURO, VERM, NEVE][i % 3], 0.001), 0.3),
    ...Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * PI * 2; return cone(E(0, 0.02, 0.05), E(Math.sin(a) * 0.12, 0.02 + Math.cos(a) * 0.12, 0.045), 0.04, 0.005, OURO, 0.004); }), ell(E(0, 0.02, 0.055), [0.028, 0.045, 0.045], OURO, 0.004),
    ...Q.flatMap((q) => [ell(E(q * 0.055, -0.27, 0.085), [0.02, 0.026, 0.045], VERM, 0.004), cone(E(0, -0.27, 0.085), E(q * 0.05, -0.37, 0.075), 0.012, 0.024, VERM, 0.003)]), ell(E(0, -0.27, 0.09), [0.022, 0.022, 0.022], VERM, 0.002)] },
};
void paintGeo;

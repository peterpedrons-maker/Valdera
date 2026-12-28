import * as THREE from "three";
import { E, PI, abs, cos, max, min, sin, type Def, type Pose, type V3 } from "./base";
import type { AnatL } from "./juntas";
import type { Prim } from "../sculpt";
import { lerp, sm, solta, sorte } from "./gestos4";

// QUEM RASTEJA: cobra e sanguessuga, sapo, bagre e ganso. Aqui o movimento é uma onda que corre o corpo de ponta a ponta.
const QI = new THREE.Quaternion();
const meioDe = (a: V3, b: V3, t = 0.5): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const doido = (p: Pose) => { const { st, k } = p, seg = p.s ?? 0; return { w: st === "windup" ? sm(k * 1.12) : 0, h: st === "strike" ? solta(k * 1.2) : 0, ar: st === "strike" ? sin(PI * min(1, k * 1.05)) : 0, rec: st === "recover" ? Math.exp(-seg * 5) : 0, dor: st === "hit" ? (1 - k) ** 1.4 : 0, seg, id: p.id ?? 0, l: (p.id ?? 0) % 2 ? 1 : -1, vira: max(-1, min(1, (p.vira ?? 0) / 4)), mov: sm(p.run / 0.14), toa: p.st === "idle" || p.st === "wander" ? 1 : 0 }; };
const giraGolpe = (p: Pose) => { const U = p.B[0].userData as { g?: number; st?: string; c?: number; t?: number }; if (p.st === "windup" && U.st !== "windup") U.g = (U.g ?? p.id ?? 0) + 1; U.st = p.st; const dt = max(0, min(0.1, p.t - (U.t ?? p.t))); U.t = p.t; return { U, dt }; };

// ================================================================= cobra: pescoço em quatro, cauda em dez, a boca que desencaixa
export function anatCobra(o: { nk: V3[]; r: number; cauda: V3[]; H: V3; mand: Prim[]; at: V3 }): AnatL {
  const mc = o.cauda.slice(0, -1).map((a, i) => meioDe(a, o.cauda[i + 1]));
  return {
    tipo: "livre", fino: 0.75,
    novos: [{ nome: "n0", at: meioDe(o.nk[0], o.nk[1]), pai: 0 }, { nome: "n1", at: meioDe(o.nk[1], o.nk[2]), pai: 1 }, ...mc.map((at, i) => ({ nome: "c" + i, at, pai: 3 + i })), { nome: "mand", at: o.at, pai: 2, prims: o.mand, dono: -2 }],
    filhos: [[1, "n0"], [2, "n1"], ...mc.slice(1).map((_, i): [number, string] => [4 + i, "c" + i])],
    pesos: (J) => (g, _x, y, z) => {
      if (g < 2) { const a = o.nk[g], b = o.nk[g + 1], t = sm(((y - a[1]) / (b[1] - a[1]) - 0.2) / 0.6); return [[g, 1 - t], [J["n" + g], t]]; }
      if (g >= 3 && g < 3 + mc.length) { const a = o.cauda[g - 3], b = o.cauda[g - 2], t = sm(((z - a[2]) / (b[2] - a[2]) - 0.2) / 0.6); return [[g, 1 - t], [J["c" + (g - 3)], t]]; }
      return [[g, 1]];
    },
  };
}
export const gestoCobra = (o: { n: number; up: number; peso?: number; verme?: boolean; r: number }): Def["anim"] => (p) => {
  const { t, phase, run, st, k, B, root } = p, J = p.J!, { U, dt } = giraGolpe(p), { w, h, ar, rec, dor, seg, id, l, vira, mov, toa } = doido(p), pe = o.peso ?? 1, N = o.n * 2, F = (t + id * 1.7) / pe;
  U.c = max(0, min(1, (U.c ?? 0) + dt * (toa && run < 0.08 && !o.verme ? 0.9 : -2.6)));
  const c = sm(U.c), on = phase * 1.25, A = (0.5 + 0.22 * run) * (1 - c);
  // cauda: a onda nasce no pescoço e corre até a ponta. Parada, enrola em volta de si
  const rumo = (s: number) => (0.12 + 0.88 * mov) * A * cos(on + F * 0.8 * (1 - mov) - s * 0.92) * (0.45 + 0.55 * min(1, s / 3)) + (st === "strike" || rec ? -0.4 * (h * (1 - rec)) * cos(s) : 0);
  root.position.set(0, 0, 0), root.rotation.set(0, 0, 0);
  if (st === "dead") {
    // debate-se cada vez mais fraca, o pescoço despenca, e ela para de barriga pra cima, torta
    const q = sm(seg / 0.38), fr = Math.exp(-seg * 2.6), z = sm((seg - 0.25) / 0.6), qu = seg > 0.34 ? abs(sin((seg - 0.34) * 12)) * Math.exp(-(seg - 0.34) * 7) : 0;
    E(B[0], 1.35 * q - 0.12 * qu, 0.5 * l * z + 0.35 * sin(seg * 17) * fr), E(B[J.n0], 0.12 * q, 0.3 * l * z, 0), E(B[1], 0.12 * q - 0.25 * qu, -0.35 * l * z + 0.4 * sin(seg * 17 - 1) * fr, 0.8 * l * z), E(B[J.n1], 0.1 * q, -0.3 * l * z, 0.7 * l * z), E(B[2], -0.45 * (1 - q) - 0.2 * qu, 0.2 * l * z, 0.9 * l * z), E(B[J.mand], 0.75 * q * (1 - 0.35 * z));
    for (let i = 0; i < N; i++) { const b = B[i % 2 ? J["c" + (i >> 1)] : 3 + (i >> 1)]; E(b, 0, 0.42 * sin(i * 1.05 + 0.5) * z * l + 0.55 * sin(seg * 15 - i * 0.9) * fr * (0.4 + i * 0.09), i ? 0.32 * l * z : 0.2 * l * z); }
    B[3].quaternion.premultiply(QI.copy(B[0].quaternion).invert());
    return;
  }
  const chao = () => void B[3].quaternion.premultiply(QI.copy(B[0].quaternion).invert()); // a cauda pende da base do pescoço, mas não sobe com ele
  for (let i = 0; i < N; i++) {
    const b = B[i % 2 ? J["c" + (i >> 1)] : 3 + (i >> 1)], onda = rumo(i + 1) - (i ? rumo(i) : 0), rol = (0.5 + 0.035 * i) * l * c, tr = c * 0.03 * sin(F * 1.3 - i * 0.5);
    E(b, i > N - 3 ? -0.05 - 0.25 * max(0, sin(F * 2.2)) * c : 0, onda + rol + tr - vira * 0.06 + (w ? 0.02 * sin(t * 38 - i) * w * (i > N - 4 ? 3 : 0) : 0), 0);
  }
  // pescoço: anda erguido e ondula; arma num S puxado pra trás, com a cabeça baixa; o bote estica tudo de uma vez rente ao alvo
  const bx = o.verme ? 0.5 : 1, res = 0.03 * sin(F * 2.1), ging = 0.14 * sin(F * 1.35) * (toa ? 1 : 0.5) + 0.16 * cos(on) * mov;
  let a0 = 0.16 * mov * run * bx + res + 0.18 * c, a1 = 0.1 * mov * run - 0.05 * c, a2 = -0.05 * mov, a3 = -0.05, ca = -0.12 * run - res * 1.4 - 0.2 * c, ny = ging, boca = 0.04 + 0.04 * max(0, sin(F * 3.3)), hy = 0;
  { const q = F / 2.1, n = Math.floor(q), f = sm((q - n) * 4); hy = toa * lerp(sorte(n - 1, id) - 0.5, sorte(n, id) - 0.5, f) * 0.9; }
  if (w) a0 += -0.55 * w, a1 += -0.62 * w, a2 += 0.55 * w, a3 += 0.62 * w, ca += (0.18 + 0.02 * sin(t * 42)) * w, boca += 0.55 * sm((k - 0.3) / 0.3), ny += 0.1 * sin(t * 6) * w;
  if (st === "strike") { const x = 1 - h; a0 += -0.55 * x + 0.85 * h * (o.up > 0.6 ? 1.1 : 0.9), a1 += -0.62 * x + 0.35 * h, a2 += 0.55 * x + 0.1 * h, a3 += 0.62 * x - 0.15 * h, ca += 0.18 * x - 0.95 * h, boca += k < 0.45 ? 1.0 : 1.0 * (1 - sm((k - 0.45) / 0.18)), ny *= x; root.position.z = 0.42 * h; void ar; }
  if (rec) a0 += 0.6 * rec, a1 += 0.2 * rec, ca -= 0.6 * rec, ny += 0.3 * sin(seg * 24) * rec, root.position.z = 0.25 * rec;
  if (st === "charge") a0 += 0.95, ca -= 0.8, boca += 0.5;
  if (dor) a0 -= 0.45 * dor, a1 -= 0.5 * dor, ny += 0.6 * l * dor, ca -= 0.35 * dor, boca += 0.8 * dor, root.position.z -= 0.15 * dor;
  E(B[0], a0, ny * 0.5 + vira * 0.15), E(B[J.n0], a1, ny * 0.4 + vira * 0.12), E(B[1], a2, -ny * 0.35 + vira * 0.1), E(B[J.n1], a3, -ny * 0.4 + vira * 0.1), E(B[2], ca - (a0 + a1 + a2 + a3) * 0.55, hy - ny * 0.2, 0.12 * sin(F * 0.9) * toa), E(B[J.mand], min(1.15, boca) * 0.95), chao();
};

// ================================================================= sapo: senta dobrado em três, pula esticando tudo, e a língua é um chicote
export interface Sapo { hip: V3; kn: V3; tor: V3; omb: V3; cot: V3 }
export const gestoSapo = (alto: number): Def["anim"] => (p) => {
  const { t, phase, st, k, B, root } = p, J = p.J!, { U } = giraGolpe(p), { w, h, rec, dor, seg, id, l, vira, mov, toa } = doido(p), F = t + id * 1.9;
  const lingua = (U.g ?? 0) % 2 === 0, c = phase / (2 * PI) - Math.floor(phase / (2 * PI)); // um pulo por ciclo: agacha, estica, voa, amortece
  const pr = mov * (c < 0.22 ? sm(c / 0.22) : 1 - sm((c - 0.22) / 0.1)), v = mov * (c > 0.24 && c < 0.8 ? sin(((c - 0.24) / 0.56) * PI) : 0), es = mov * (c > 0.24 ? 1 - sm((c - 0.3) / 0.32) : sm((c - 0.2) / 0.04)), cai = mov * (c > 0.76 ? sin(((c - 0.76) / 0.24) * PI) : 0);
  let y = v * alto * 0.62 + 0.24 * es * mov - 0.05 * pr - 0.05 * cai, z = 0, rx = -0.42 * es * (c < 0.6 ? 1 : 0) + 0.3 * v * (c > 0.55 ? 1 : 0) + 0.06 * cai, perna = es, braco = 0.7 * v, boca = 0, lin = 0, hx = 0, papo = toa ? max(0, sin(F * 1.1)) ** 2 * 0.55 : 0.1, sy = 1 - 0.08 * pr - 0.1 * cai + 0.05 * es;
  sy += 0.02 * sin(F * 3);
  if (w) y -= 0.05 * w, sy -= 0.12 * w, rx -= (lingua ? 0.22 : 0.1) * w, z -= 0.12 * w, papo = lerp(papo, 1, w), boca += lingua ? 0 : 0.15 * w, hx -= 0.18 * w;
  if (st === "strike") { if (lingua) boca = k < 0.9 ? 0.85 : 0.4, lin = sin(PI * min(1, k * 1.15)), rx += 0.18 * h, z += 0.12 * h, hx += 0.1; else y += 0.55 * alto * sin(PI * min(1, k * 1.1)), z += -0.12 * (1 - h) + 0.55 * h, perna = max(perna, 1 - k), rx += -0.3 * (1 - h) + 0.25 * h, boca = 0.7 * (1 - k); papo = 0; }
  if (rec) sy -= 0.14 * rec * cos(seg * 13), boca += 0.25 * rec, z += lingua ? 0.05 * rec : 0.35 * rec;
  if (dor) y += 0.12 * dor, z -= 0.25 * dor, rx -= 0.35 * dor, boca += 0.7 * dor, perna += 0.4 * dor;
  let rz = 0;
  if (st === "dead") { // dá um último pulo torto, cai de costas com a perna esticada, e ela encolhe devagar
    const q = sm((seg - 0.05) / 0.38), qu = seg > 0.42 ? abs(sin((seg - 0.42) * 10)) * Math.exp(-(seg - 0.42) * 6.5) : 0, f = sm((seg - 0.8) / 0.9);
    y = 0.3 * sin(PI * min(1, seg / 0.42)) + 0.25 * q + 0.07 * qu, z = -0.25 * q, rx = -0.2 * q, rz = 3.0 * l * q, perna = q * (0.42 - 0.3 * f) + (seg > 0.6 && seg < 1.3 ? 0.15 * sin(seg * 40) * (1.3 - seg) : 0), braco = 0.9 * q, boca = 0.55 * q, lin = 0.16 * sm((seg - 0.35) / 0.3), papo = 0, sy = 1 - 0.1 * qu;
  }
  root.position.set(0, y, z), root.rotation.set(0, 0, 0);
  E(B[0], rx, -vira * 0.1, rz), B[0].scale.set(1 + (1 - sy) * 0.5, sy, 1 + (1 - sy) * 0.5);
  const q = F / 2.7, n = Math.floor(q); E(B[1], hx - rx * 0.4 + 0.03 * sin(F * 2.2), toa * 0.35 * lerp(sorte(n - 1, id) - 0.5, sorte(n, id) - 0.5, sm((q - n) * 6)) + vira * 0.2, 0);
  E(B[J.mand], boca * 0.7), B[J.papo].scale.setScalar(1 + 0.55 * papo), B[J.lingua].scale.set(1, 1, max(0.03, lin)), E(B[J.lingua], -0.05 + 0.1 * lin);
  for (const [i, s] of [[2, 1], [3, -1]] as const) E(B[i], 0.75 * braco - 0.35 * pr - 0.25 * w - rx * 0.6 * (v ? 0 : 1), 0, s * 0.35 * braco), E(B[J["ante" + (i - 2)]], -0.6 * braco + 0.3 * pr);
  // perna de trás: coxa, canela e pé, cada um solta depois do anterior
  for (const [i, s] of [[4, 1], [5, -1]] as const) { const e = max(0, min(1, perna)); E(B[i], 1.15 * e - 0.1 * pr, -s * 0.35 * e, 0), E(B[J["can" + (i - 4)]], -1.55 * e, s * 0.5 * e, 0), E(B[J["pes" + (i - 4)]], 1.5 * e + 0.2 * pr - 0.1 * v); }
};

// ================================================================= bagre andejo: anda fincando um ferrão de cada vez, e o corpo vai atrás em S
export const gestoBagre = (y0: number): Def["anim"] => (p) => {
  const { t, phase, st, k, B, root } = p, J = p.J ?? {}, { U } = giraGolpe(p), { w, h, rec, dor, seg, id, l, vira, mov, toa } = doido(p), F = t + id * 1.4, q = phase * 1.2, s = sin(q), rabo = (U.g ?? 0) % 2 === 1;
  let y = abs(s) * 0.05 * mov, z = 0.05 * sin(q * 2) * mov, rx = 0, ry = 0.2 * s * mov, rz = 0.13 * s * mov, hy = -0.26 * s * mov + 0.18 * sin(F * 0.8) * toa, hx = 0.03 * sin(F * 1.6), boca = 0.14 + 0.1 * sin(F * 2.4), cv = 0, amp = 0.12 + 0.3 * mov;
  if (w) rx -= (rabo ? -0.05 : 0.3) * w, z -= 0.14 * w, boca += (rabo ? 0.15 : 0.75) * w, cv += (rabo ? 0.6 : 0.12) * l * w, hx -= 0.2 * w, y += 0.04 * w;
  if (st === "strike") { if (rabo) cv += 0.6 * l - 1.35 * l * h, ry += 1.5 * -l * sin(PI * 0.5 * h) * (1 - rec), rz += 0.15 * l; else y += 0.16 * sin(PI * k), z += -0.14 * (1 - h) + 0.5 * h, rx += -0.3 * (1 - h) + 0.2 * h, boca += k < 0.45 ? 0.95 : 0.95 * (1 - sm((k - 0.45) / 0.15)); }
  if (rec) cv -= 0.5 * l * rec * (rabo ? 1 : 0.3), z += rabo ? 0 : 0.3 * rec, y -= 0.03 * rec, ry -= rabo ? 1.4 * l * rec : 0;
  if (dor) z -= 0.2 * dor, rz += 0.4 * l * dor, boca += 0.7 * dor, cv += 0.5 * l * dor, y += 0.08 * dor;
  if (st === "dead") { // peixe fora d'água: se debate três vezes, cada uma menor, e fica de lado
    const e = Math.exp(-seg * 1.9), b = sin(seg * 13), tb = sm(seg / 0.25); y = 0.32 * abs(b) * e * tb - 0.02 * tb, z = 0, rx = 0, ry = 0.5 * l * tb + 0.3 * b * e, rz = 1.45 * l * tb + 0.25 * b * e, hy = 0.55 * b * e, hx = 0, boca = 0.35 + 0.5 * max(0, sin(seg * 7)) * Math.exp(-seg * 0.8), cv = 0.75 * b * e + 0.18 * l * tb, amp = 0;
    root.position.set(0, y + (0.24 - y0) * tb * 0.6, 0), root.rotation.set(0, 0, 0);
  } else root.position.set(0, y, z), root.rotation.set(0, 0, 0);
  E(B[0], rx, ry, rz), E(B[1], hx - rx * 0.5, hy + vira * 0.25, -rz * 0.6), E(B[2], max(0, boca) * 0.75);
  for (const [i, m] of [[3, 1], [4, -1]] as const) { const f = q + (m > 0 ? 0 : PI), no = max(0, cos(f)) * mov; E(B[i], -0.25 * no - 0.3 * w, -m * (sin(f) * 0.65 * mov + 0.12 * sin(F * 1.7) * toa), m * (no * 0.55 + 0.35 * w - (st === "dead" ? 0.4 : 0))); }
  for (let i = 0; i < 3; i++) { const e = sin(q - 1.0 - i * 0.85) * amp + 0.06 * sin(F * 1.3 - i * 0.8) * toa; E(B[5 + i], 0, e + cv * (0.6 + i * 0.25) - vira * 0.15), J["m" + i] !== undefined && E(B[J["m" + i]], 0, e * 0.8 + cv * (0.5 + i * 0.25) - vira * 0.12); }
  for (const [i, m] of [[8, 1], [9, -1]] as const) E(B[i], 0.16 * sin(F * 1.5 + m) - 0.6 * w + 0.5 * h + 0.4 * dor, m * (0.18 * sin(F * 1.1) + 0.45 * w - 0.5 * h) - s * 0.2 * mov, m * 0.12 * sin(F * 1.9 + m));
};

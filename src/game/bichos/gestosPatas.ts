import * as THREE from "three";
import { E, PI, abs, cos, max, min, sin, type Pose, type V3 } from "./base";
import type { AnatL } from "./juntas";
import { alcanca, lerp, sm, solta, sorte, type Elo } from "./gestos4";

// QUEM TEM PERNA PROS LADOS (aranha, escorpião, caranguejo, besouro, lagarto): cada pata fica plantada onde pisou até a vez dela, e o
// corpo se mexe por cima. A perna acha o chão sozinha, no plano dela: gira no quadril pra apontar e dobra o joelho pra alcançar.
export interface Pata { u: number; l: number; hip: V3; kn: V3; ft: V3; d: V3; s: number; j: number }
export interface CfgPatas {
  stride: number; peso?: number;
  costas: number; // do meio do corpo ao alto das costas (pra cair de barriga pra cima)
  ergue?: number; // quantos pares da frente levanta pra ameaçar
  pulo?: number; // avanço do bote (metros do modelo)
  morte?: "vira" | "desaba";
  par?: number[]; // fase de cada pata, se não for a alternada
  elos?: (p: Pata) => { at: V3; q: THREE.Quaternion }[]; // corpo que dobra (lagarto): por quais juntas a perna passa
  corpo?: (r: Ritmo, m: Corpo) => void; // o que o bicho acrescenta ao próprio corpo, antes de achar o chão
}
export interface Ritmo { w: number; h: number; ar: number; rec: number; dor: number; mov: number; l: number; g: number; morto: number; seg: number; vira: number; id: number }
export interface Corpo { x: number; y: number; z: number; rx: number; ry: number; rz: number }

const Y = new THREE.Vector3(0, 1, 0), ax = new THREE.Vector3(), v = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qi = new THREE.Quaternion();
const elos = new WeakMap<Pata, Elo>();
const eloDe = (p: Pata): Elo => {
  let e = elos.get(p);
  if (!e) { const h = (a: V3, b: V3) => (b[0] - a[0]) * p.d[0] + (b[2] - a[2]) * p.d[2], uy = p.kn[1] - p.hip[1], ur = h(p.hip, p.kn), ly = p.ft[1] - p.kn[1], lr = h(p.kn, p.ft); elos.set(p, (e = { lu: Math.hypot(uy, ur), ll: Math.hypot(ly, lr), au: Math.atan2(ur, uy), al: Math.atan2(lr, ly) })); }
  return e;
};
export function andaPatas(p: Pose, P: Pata[], o: CfgPatas): Ritmo {
  const { t, run, st, k, B, root } = p, J = p.J ?? {}, id = p.id ?? 0, seg = p.s ?? 0, pe = o.peso ?? 1, U = B[0].userData as { g?: number; st?: string }, l = id % 2 ? 1 : -1, vira = max(-1, min(1, (p.vira ?? 0) / 4));
  if (st === "windup" && U.st !== "windup") U.g = (U.g ?? id) + 1;
  U.st = st;
  const w = st === "windup" ? sm(k * 1.12) : 0, h = st === "strike" ? solta(k * 1.15) : 0, ar = st === "strike" ? sin(PI * min(1, k * 1.05)) : 0, rec = st === "recover" ? Math.exp(-seg * 5.5) : 0, dor = st === "hit" ? (1 - k) ** 1.4 : 0, mov = sm(run / 0.14), g = U.g ?? 0, erg = o.ergue ?? 1;
  const c = p.phase / (2 * PI), be = 0.6, S = o.stride * be, at0 = [B[0].position.x, B[0].position.y, B[0].position.z] as V3, reach = Math.hypot(P[0].ft[0] - P[0].hip[0], P[0].ft[2] - P[0].hip[2]), hb = at0[1], r: Ritmo = { w, h, ar, rec, dor, mov, l, g, morto: 0, seg, vira, id };
  const m: Corpo = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 }, tre = w > 0.4 ? sin(t * 46) * 0.012 * w : 0;
  // o corpo por cima das pernas: respira, ginga, abaixa pra armar, ergue a frente e se atira
  m.y = hb * (0.025 * sin((t * 2) / pe + id) * (1 - mov) + 0.05 * abs(sin(2 * PI * c)) * mov - 0.08 * mov), m.x = hb * 0.05 * sin(2 * PI * c) * mov, m.rz = 0.035 * sin(2 * PI * c) * mov, m.ry = 0.05 * sin(2 * PI * c + 1) * mov, m.rx = 0.03 * run;
  if (st === "idle" || st === "wander") { const q = (t + id) / 2.2, n = Math.floor(q), f = sm((q - n) * 5); m.ry += (1 - mov) * 0.22 * (lerp(sorte(n - 1, id), sorte(n, id), f) - 0.5), m.x += (1 - mov) * hb * 0.12 * (lerp(sorte(n - 1, id + 4), sorte(n, id + 4), f) - 0.5); }
  m.y += hb * (0.22 * w * (erg ? 1 : -1.4) + 0.12 * sin(ar * PI * 0.5) - 0.35 * h * (1 - ar) * 0.6 - 0.35 * rec * cos(seg * 11)), m.z += -0.2 * reach * w + (st === "strike" ? -0.2 * reach * (1 - h) + (o.pulo ?? 0.4) * h : 0) + (o.pulo ?? 0.4) * 0.6 * rec, m.rx += -0.34 * w * (erg ? 1 : -0.3) + (st === "strike" ? -0.34 * (1 - h) + 0.24 * h : 0) + 0.12 * rec + tre;
  if (st === "strike") m.y += (o.pulo ?? 0.4) * (erg ? 0.45 : 0.18) * ar;
  if (st === "charge") (m.y -= hb * 0.14), (m.rx += 0.1);
  if (dor) (m.y -= hb * 0.3 * dor), (m.z -= 0.22 * reach * dor), (m.rx -= 0.25 * dor), (m.rz += 0.22 * l * dor), (m.ry += 0.2 * l * dor);
  let enrola = 0, abre = 0;
  if (st === "dead") {
    if ((o.morte ?? "vira") === "vira") { // pula do susto, roda no ar, cai de costas; a perna enrola pra dentro e ainda chuta
      const q = sm((seg - 0.08) / 0.36), qu = seg > 0.44 ? abs(sin((seg - 0.44) * 10)) * Math.exp(-(seg - 0.44) * 7) : 0;
      m.x = 0.12 * l * q, m.y = (o.costas * 0.9 - hb) * q + hb * 0.55 * sin(PI * min(1, seg / 0.44)) + qu * 0.12 * hb, m.z = -0.1 * q, m.rx = 0.12 * q - 0.05, m.ry = 0.3 * l * q, m.rz = l * (PI * 0.96 * q + 0.1 * qu), enrola = q;
    } else { // a perna escorrega pros lados e o corpo desaba em cima
      const q = sm(seg / 0.32), qu = seg > 0.3 ? abs(sin((seg - 0.3) * 11)) * Math.exp(-(seg - 0.3) * 7) : 0; abre = q; m.x = 0, m.y = -(hb - o.costas * 0.55) * q * q + qu * 0.1 * hb, m.rx = 0.1 * q, m.rz = l * 0.2 * sm((seg - 0.2) / 0.3), m.ry = 0.15 * l * q;
    }
    r.morto = max(enrola, abre);
  }
  o.corpo?.(r, m);
  root.position.set(m.x, m.y, m.z), root.rotation.set(0, 0, 0), E(B[0], m.rx, m.ry, m.rz);
  const N = P.length / 2;
  P.forEach((q, i) => {
    const e = eloDe(q), f0 = c + (o.par ? o.par[i] : ((q.j + (q.s > 0 ? 0 : 1)) % 2) * 0.5 + q.j * 0.05), f = f0 - Math.floor(f0);
    let dz = 0, dx = 0, dy = 0, curl = 0;
    if (mov) {
      let a = 0;
      if (f < be) a = 0.5 - f / be; else { const u = (f - be) / (1 - be), s2 = u * u * (3 - 2 * u); (a = -0.5 + s2), (dy = reach * 0.24 * sin(PI * u ** 0.85) * mov), (curl = 0.45 * sin(PI * u) * mov); }
      dz = S * a * mov, dx = -vira * q.ft[2] * a * 0.5;
    }
    // de vez em quando, parada, muda uma pata de lugar ou tateia com a da frente
    if (!mov && (st === "idle" || st === "wander")) { const x = (t * 0.9 + i * 1.37 + id) % 5.3; if (x < 0.4) (dy = reach * 0.2 * sin((x / 0.4) * PI)), (curl = 0.3 * sin((x / 0.4) * PI)); }
    if (dor && (i + g) % 3 === 0) dy += reach * 0.3 * dor;
    if (st === "strike" || rec) dz += (o.pulo ?? 0.4) * (st === "strike" ? h : 0.6 * rec) * (q.j === 0 ? 1.15 : 0.55);
    dx += q.d[0] * reach * (0.35 * abre - 0.04 * w), dz += q.d[2] * reach * 0.35 * abre;
    // pé no espaço do osso em que a perna nasce
    v.set(q.ft[0] + dx - m.x, q.ft[1] + dy - m.y, q.ft[2] + dz - m.z);
    for (const a of o.elos?.(q) ?? [{ at: at0, q: B[0].quaternion }]) v.set(v.x - a.at[0], v.y - a.at[1], v.z - a.at[2]).applyQuaternion(qi.copy(a.q).invert()), v.set(v.x + a.at[0], v.y + a.at[1], v.z + a.at[2]);
    const hx = v.x - q.hip[0], hy = v.y - q.hip[1], hz = v.z - q.hip[2];
    let dl = Math.atan2(hx, hz) - Math.atan2(q.d[0], q.d[2]); if (dl > PI) dl -= 2 * PI; if (dl < -PI) dl += 2 * PI;
    let gi = max(-1.1, min(1.1, dl)), [a1, a2] = alcanca(e, 0, 0, hy, Math.hypot(hx, hz), 1);
    a2 -= a1;
    // ameaça: as da frente sobem abertas e tremem; no bote descem cravando
    if (erg && q.j < erg && (w || (st === "strike" && k < 0.5))) {
      const so = g % 3 === 2 && erg === 1 ? (q.s === l ? 1 : 0.15) : 1, x = (w || 1 - sm(k / 0.45)) * so * (q.j ? 0.7 : 1), a = -0.95 + 0.1 * sin(t * 21 + q.s) * w;
      gi = lerp(gi, -q.s * q.d[2] * 0.3, x), a1 = lerp(a1, a, x), a2 = lerp(a2, -0.75, x), curl = lerp(curl, 0.55, x);
    }
    if (enrola) { const x = sm((seg - 0.12 - (i % N) * 0.035) / 0.4), z = seg > 0.7 && seg < 1.5 ? sin(seg * (31 + i)) * (1.5 - seg) * 0.22 : 0; gi = lerp(gi, 0, x), a1 = lerp(a1, 0.62 + 0.1 * sin(i * 2.3) + z, x), a2 = lerp(a2, 0.95 + 0.12 * sin(i * 3.1) + z, x), curl = lerp(curl, 0.85, x); }
    ax.set(q.d[2], 0, -q.d[0]);
    B[q.u].quaternion.copy(qa.setFromAxisAngle(Y, gi)).multiply(qb.setFromAxisAngle(ax, a1));
    B[q.l].quaternion.setFromAxisAngle(ax, a2);
    const ta = J["tar" + i]; if (ta !== undefined) B[ta].quaternion.setFromAxisAngle(ax, curl);
  });
  return r;
}
// a terceira junta de cada perna, e o que mais o bicho tiver
export function anatPatas(P: Pata[], mais: Partial<Omit<AnatL, "tipo" | "pesos">> & { pesos?: (J: Record<string, number>, g: number, x: number, y: number, z: number) => [number, number][] | null } = {}, meio = 0.5): AnatL {
  const de = new Map(P.map((q, i) => [q.l, { q, i }] as const));
  return {
    tipo: "livre", fino: mais.fino, filhos: mais.filhos,
    novos: [...P.map((q, i) => ({ nome: "tar" + i, at: [lerp(q.kn[0], q.ft[0], meio), lerp(q.kn[1], q.ft[1], meio), lerp(q.kn[2], q.ft[2], meio)] as V3, pai: q.l })), ...(mais.novos ?? [])],
    pesos: (J) => (g, x, y, z) => {
      const a = de.get(g);
      if (a) { const { kn, ft } = a.q, w = [ft[0] - kn[0], ft[1] - kn[1], ft[2] - kn[2]], t = sm((((x - kn[0]) * w[0] + (y - kn[1]) * w[1] + (z - kn[2]) * w[2]) / (w[0] ** 2 + w[1] ** 2 + w[2] ** 2) - meio + 0.09) / 0.18); return t <= 0 ? [[g, 1]] : [[g, 1 - t], [J["tar" + a.i], t]]; }
      return mais.pesos?.(J, g, x, y, z) ?? [[g, 1]];
    },
  };
}

import { E, PI, abs, cos, max, min, sin, type Def, type Pose, type V3 } from "./base";
import type { AnatL } from "./juntas";
import { lerp, sm, solta, sorte } from "./gestos4";
import type { Prim } from "../sculpt";

// QUEM VOA: ave, morcego, vespa e mariposa. A asa desce aberta e sobe dobrada (ombro, cotovelo e ponta, cada um atrasado em relação ao
// anterior), o corpo sobe quando ela desce, e entre umas batidas e outras o bicho plana. Ave parada pousa, fecha a asa, bica o chão e ajeita a pena.
export interface EstiloAr { tipo: "ave" | "morcego" | "vespa" | "mariposa"; ritmo?: number; peso?: number; ataque?: "garra" | "bico" | "ferrao" | "tromba" | "morde"; pousa?: number /* quanto desce pra ficar de pé */; alto: number /* altura do corpo no ar */; grosso: number /* corpo deitado no chão */ }

const lag = (a: number) => Math.cos(a);
export function gestoAr(o: EstiloAr, rabo = 6): Def["anim"] {
  const pe = o.peso ?? 1, bat = o.tipo === "morcego", ins = o.tipo === "vespa" || o.tipo === "mariposa";
  return (p: Pose) => {
    const { t, run, st, k, B, root } = p, J = p.J ?? {}, id = p.id ?? 0, seg = p.s ?? 0, vira = max(-1, min(1, (p.vira ?? 0) / 4)), l = id % 2 ? 1 : -1, U = B[0].userData as { f?: number; t?: number; c?: number; g?: number; st?: string }, dt = max(0, min(0.1, t - (U.t ?? t)));
    U.t = t;
    if (st === "windup" && U.st !== "windup") U.g = (U.g ?? id) + 1;
    U.st = st;
    const w = st === "windup" ? sm(k * 1.12) : 0, h = st === "strike" ? solta(k * 1.1) : 0, ar = st === "strike" ? sin(PI * min(1, k * 1.05)) : 0, rec = st === "recover" ? Math.exp(-seg * 5) : 0, dor = st === "hit" ? (1 - k) ** 1.4 : 0, corre = st === "chase" || st === "windup" ? 1 : 0;
    // no chão ou no ar: pousa quando fica à toa e parado
    const quer = o.pousa && (st === "idle" || st === "wander") && run < 0.08 ? 1 : 0;
    U.c = max(0, min(1, (U.c ?? 0) + dt * (quer ? 1.5 : -3.2)));
    const c = sm(U.c), vo = 1 - c;
    // batida: rajada e planada
    const q = (t + id * 2.1) / 2.7, n = Math.floor(q), plana = !corre && !dor && !w && sorte(n, id) > 0.45 ? sm((q - n) * 6) * sm((1 - (q - n)) * 6) * sm(run * 4) : 0, bv = (o.ritmo ?? 1) * (bat ? 11.5 : ins ? 1 : lerp(8, 11, corre) / Math.sqrt(pe)) * (w ? 1.3 : 1) * (quer && c > 0.05 ? 1.5 : 1);
    U.f = (U.f ?? id) + dt * bv;
    const F = U.f, amp = (bat ? 0.8 : 0.68) * (1 - plana) * (st === "charge" ? 0.12 : 1) * (1 - 0.5 * ar);
    const f0 = sin(F) * amp, sobe = max(0, lag(F)), desce = max(0, -lag(F)), sobe1 = max(0, lag(F - 0.75)), desce1 = max(0, -lag(F - 0.75)), sobe2 = max(0, lag(F - 1.3)), desce2 = max(0, -lag(F - 1.3));
    const mergulho = st === "charge" ? 1 : st === "strike" && o.ataque === "bico" ? ar * 0.8 : 0;
    // --------------------------------------------------- queda
    if (st === "dead") {
      // a asa para no meio da batida, o corpo despenca rodando, bate, quica e uma asa ainda treme
      const T = 0.42 + 0.06 * o.alto, z = min(1, seg / T), dep = max(0, seg - T), qu = abs(sin(dep * 11)) * Math.exp(-dep * 6.5), fim = sm(dep / 0.45), c0 = c * (o.pousa ?? 0), y0 = -c0, treme = dep > 0.5 && dep < 1.15 ? sin(dep * 55) * (1.15 - dep) * 0.35 : 0;
      root.position.set(0.1 * l * z, lerp(y0, -(o.alto - o.grosso), z * z) + qu * 0.1, 0.12 * z);
      root.rotation.set(0, 0, 0), E(B[0], lerp(0, ins ? 0.35 : 0.55, sm(z)) * (1 - fim) + 0.12 * fim, 0.9 * l * z, l * (2.4 * sm(z) + 0.62 * fim) + qu * 0.12 * l);
      if (J.pesc !== undefined) E(B[J.pesc], -0.5 * z * (1 - fim) + 0.35 * fim, 0.4 * fim * l, 0);
      E(B[1], -0.35 * (1 - fim) + 0.3 * fim, 0.35 * fim * l, 0.25 * fim), J.bico !== undefined && E(B[J.bico], 0.45 * z * (1 - 0.5 * fim));
      if (!ins) for (const [i, s] of [[2, 1], [4, -1]] as const) { // de barriga pra cima, asas abertas e caídas
        const v = i === 2 ? 1 : 0.6; E(B[i], 0, s * (0.25 + 0.5 * z * (1 - fim) + 0.2 * fim), s * (0.95 * z * (1 - fim) + 0.1 * v * fim + treme * (i === 2 ? 1 : 0.2))), E(B[i + 1], 0, s * 0.75 * v * fim, s * (0.5 * z * (1 - fim) - 0.25 * fim + treme));
        const pt = J["pta" + (i === 2 ? 0 : 1)]; if (pt !== undefined) E(B[pt], 0, s * 0.35 * fim, s * (0.5 * z * (1 - fim) - 0.12 * fim));
      } else for (let i = 0; i < 4; i++) { const s = i < 2 ? 1 : -1; E(B[3 + i], 0, s * (0.5 * fim * (i % 2 ? 1 : 0.6)), s * (0.7 * z * (1 - fim) + 0.06 * fim + (treme + sin(seg * 60) * 0.25 * (1 - z)) * (i % 2 ? 1 : 0.7))); }
      E(B[ins ? 2 : rabo], ins ? -0.35 * z - 0.7 * fim - treme : -0.2 * fim, 0.25 * l * fim, 0), J.ab2 !== undefined && E(B[J.ab2], -0.4 * z - 0.6 * fim - treme);
      if (!ins) B[2].scale.setScalar(1), B[4].scale.setScalar(1);
      for (const i of [0, 1]) { const a = J["per" + i]; if (a !== undefined) E(B[a], (ins ? 0.1 : -0.55) * z - 0.5 * fim + treme * (i ? 0.6 : 1), 0, (i ? -1 : 1) * (ins ? -0.45 : 0.18) * fim); const g = J["gar" + i]; if (g !== undefined) E(B[g], 0.9 * fim); }
      return;
    }
    if (ins) return inseto(p, o, { w, h, ar, rec, dor, l, vira, J, U });
    // --------------------------------------------------- asa
    for (const [i, s] of [[2, 1], [4, -1]] as const) {
      const pt = J["pta" + (i === 2 ? 0 : 1)];
      // aberta: sobe dobrada, desce esticada. No preparo abre inteira pra trás e pra cima; no bote varre pra frente
      const z1 = 0.16 + f0 + 0.5 * w * (o.ataque === "garra" || bat ? 1 : 0.6) - 0.3 * ar + 0.12 * plana + vira * 0.25 * s, y1 = 0.24 * sobe * (1 - plana) - 0.14 * desce - 0.18 * w + 0.35 * ar + 0.95 * mergulho, z2 = (-0.62 * sobe1 + 0.14 * desce1) * (1 - plana) * (bat ? 1.15 : 1) - 0.06, y2 = (0.55 * sobe1 * (1 - plana) + 0.1 * plana + 0.7 * mergulho) * (bat ? 0.8 : 1), z3 = (-0.55 * sobe2 + 0.32 * desce2) * (1 - plana) + 0.16 * plana, y3 = 0.32 * sobe2 * (1 - plana) + 0.35 * mergulho;
      // fechada: colada no corpo, com a ponta cruzando sobre a cauda. De vez em quando ajeita
      const aj = c * max(0, sin(t * 0.7 + id)) ** 12 * sin(t * 19) * 0.1, res = c * sin(t * 2 + id) * 0.02;
      E(B[i], lerp(0, 0.16, c), s * lerp(y1, 1.3, c), s * lerp(z1, -0.22 + res + aj, c)), B[i].scale.setScalar(1 - 0.42 * c), E(B[i + 1], 0, s * lerp(y2, bat ? 0.4 : 0.3, c), s * lerp(z2, -0.14, c));
      if (pt !== undefined) E(B[pt], 0, s * lerp(y3, 0.06, c), s * lerp(z3, 0.05, c));
    }
    // --------------------------------------------------- corpo
    const garra = o.ataque === "garra" && (U.g ?? 0) % 3 !== 2, ba = -lag(F - 0.35) * 0.075 * (1 - plana) * (st === "charge" ? 0.1 : 1);
    let y = vo * (ba + 0.05 * sin(t * 1.7 + id)) - c * (o.pousa ?? 0), z = 0, rx = 0, rz = -vira * 0.5 * vo, nx = 0, ny = vira * 0.3, hx = 0, hy = vira * 0.25, hz = 0, bico = 0, px = vo * (0.35 + 0.35 * run), gx = vo * 0.5, tx = 0.06 * sin(t * 2.3) + 0.12 * desce * (1 - plana) * vo, ty = 0.08 * sin(t * 1.3) - vira * 0.3;
    rx += vo * (0.05 + 0.3 * run) + c * -0.16 + 0.06 * sin(F - 0.6) * vo;
    // no chão: anda a cabeça em trancos, bica, coça, olha de lado com um olho só
    if (c > 0.2) {
      const g = (t + id * 1.9) / 1.15, m = Math.floor(g), a = (sorte(m - 1, id) - 0.5) * 2, b = (sorte(m, id) - 0.5) * 2, v = sm((g - m) * 7); hy += c * lerp(a, b, v) * 0.75, hz += c * lerp(sorte(m - 1, id + 5) - 0.5, sorte(m, id + 5) - 0.5, v) * 0.5;
      const T = 5.2, u = (t + id * 1.3) % T, qual = sorte(Math.floor((t + id * 1.3) / T), id + 2);
      if (qual < 0.45) { const e = sm(u / 0.35) * sm((2.4 - u) / 0.35) * c, x = max(0, sin(u * 9)) ** 3; rx += 0.5 * e, nx += (0.6 + 0.4 * x) * e, hx += (0.25 + 0.35 * x) * e, bico += 0.4 * max(0, cos(u * 9)) * e, hy *= 1 - e, y -= 0.02 * e, tx -= 0.35 * e; }
      else if (qual < 0.7) { const e = sm(u / 0.4) * sm((2.6 - u) / 0.4) * c; ny += 1.0 * e * l, hy = lerp(hy, 1.1 * l, e), hx += (0.5 + 0.12 * sin(t * 21)) * e, nx += 0.15 * e, bico += 0.2 * (0.5 + 0.5 * sin(t * 21)) * e; } // ajeita a pena
      else if (qual < 0.82) { const e = sm(u / 0.2) * sm((1.0 - u) / 0.3) * c; for (const [i, s] of [[2, 1], [4, -1]] as const) B[i].rotation.z += s * e * (0.5 + 0.35 * sin(t * 24)), B[i].rotation.y -= s * e * 0.5; y += 0.05 * e; bico += 0.5 * e; } // sacode a asa sem sair do lugar
    }
    if (w) { y += (0.34 * w + 0.02 * sin(t * 40) * w) * (bat ? 0.8 : 1), rx -= (garra ? 0.75 : 0.45) * w, z -= 0.18 * w, nx += 0.3 * w, hx += 0.25 * w, px = lerp(px, garra ? -0.9 : 0.6, w), gx = lerp(gx, garra ? -0.5 : 0.5, w), bico += 0.75 * sm((k - 0.35) / 0.2) * w, tx += 0.55 * w; }
    if (st === "strike") {
      y += 0.34 * (1 - h) - 0.4 * ar, z += -0.18 * (1 - h) + 0.62 * h;
      if (garra) rx -= 0.75 * (1 - h) + 0.35 * h, px = lerp(-0.9, -1.5, h), gx = lerp(-0.5, 0.8, h), nx += 0.35, bico += 0.5, tx += 0.6;
      else rx += -0.45 * (1 - h) + 0.55 * h, nx += 0.3 * (1 - h) - 0.35 * h, hx += 0.25 * (1 - h) + 0.35 * h, bico += k < 0.5 ? 0.9 : 0.9 * (1 - sm((k - 0.5) / 0.15)), px = 0.9, tx -= 0.2;
    }
    if (rec) y -= 0.14 * rec * cos(seg * 10), z += 0.3 * rec, rx += 0.15 * rec, garra && (px -= 0.9 * rec), bico += 0.2 * rec;
    if (st === "charge") rx += 0.5, px = 1.1, nx -= 0.2, tx -= 0.15;
    if (dor) y -= 0.18 * dor, z -= 0.3 * dor, rx -= 0.35 * dor, rz += 0.6 * l * dor, hx -= 0.5 * dor, hz += 0.4 * l * dor, bico += 0.8 * dor, px -= 0.4 * dor;
    // morcego não se ajeita no ar: treme de um lado pro outro
    if (bat) rz += 0.16 * sin(t * 3.7 + id) * vo, y += 0.06 * sin(t * 5.3 + id) * vo, root.position.x = 0.1 * sin(t * 2.9 + id) * vo; else root.position.x = 0;
    root.position.y = y, root.position.z = z, root.rotation.set(0, 0, 0), E(B[0], rx, 0, rz);
    if (J.pesc !== undefined) E(B[J.pesc], nx - rx * 0.45, ny, -rz * 0.3), E(B[1], hx - rx * 0.4, hy, hz - rz * 0.35);
    else E(B[1], nx + hx - rx * 0.7, ny + hy, hz - rz * 0.5);
    if (J.bico !== undefined) E(B[J.bico], max(0, min(1, bico)) * 0.6);
    E(B[rabo], tx, ty, -rz * 0.4);
    for (const i of [0, 1]) { const s = i ? -1 : 1, a = J["per" + i], g = J["gar" + i]; if (a !== undefined) E(B[a], px * (1 - 0) - rx * c + (vo * 0.05 * sin(F * 0.5 + i)), 0, s * (0.1 * w + 0.18 * ar)), g !== undefined && E(B[g], gx + (c ? -px * c : 0)); }
  };
}

// vespa, mosquito e mariposa: a asa é um borrão; quem fala é o corpo, que dança no ar, encurva o ferrão e recolhe a perna
function inseto(p: Pose, o: EstiloAr, x: { w: number; h: number; ar: number; rec: number; dor: number; l: number; vira: number; J: Record<string, number>; U: { f?: number } }) {
  const { t, run, st, B, root, k } = p, { w, h, ar, rec, dor, l, vira, J } = x, id = p.id ?? 0, mar = o.tipo === "mariposa", seg = p.s ?? 0, q = t + id * 1.7;
  // dança no ar: figura de oito com pequenas arrancadas
  const arr = (() => { const g = q / 1.9, n = Math.floor(g), v = sm((g - n) * 5), a = (sorte(n - 1, id) - 0.5) * 2, b = (sorte(n, id) - 0.5) * 2; return lerp(a, b, v); })(), calmo = st === "idle" || st === "wander" ? 1 : 0.35;
  const F = mar ? (x.U.f = (x.U.f ?? 0)) * (o.ritmo ?? 13) : t * 52, bate = mar ? sin(F) : sin(F), pl = mar && calmo === 1 ? sm(sin(q * 1.1) * 2 - 0.6) : 0;
  for (let i = 0; i < 4; i++) {
    const s = i < 2 ? 1 : -1, tras = i % 2, a = mar ? (sin(F - tras * 0.45) * 0.72 * (1 - pl * 0.8) + 0.24 + 0.55 * w - 0.45 * ar + 0.2 * pl) * (tras ? 0.82 : 1) : bate * 0.75 * (tras ? 0.8 : 1) + 0.28 + 0.2 * w;
    E(B[3 + i], 0, -s * (mar ? 0.12 * cos(F - tras * 0.45) + 0.4 * ar : 0.25 * w), s * a);
  }
  const fer = o.ataque === "ferrao", tro = o.ataque === "tromba";
  let y = 0.07 * sin(q * 3.1) + 0.05 * sin(q * 1.3) - (mar ? bate * 0.05 * (1 - pl) : 0), z = 0, rx = 0.06 + 0.3 * run, rz = -vira * 0.55 - arr * 0.16 * calmo, ab = 0.1 * sin(q * 3) + 0.12 * run, hx = -0.1 * run + 0.05 * sin(q * 2.3), px = 0.12 * sin(q * 2.6) + 0.35 * run;
  if (w) y += 0.24 * w + 0.012 * sin(t * 60) * w, z -= 0.2 * w, rx -= (fer ? 0.55 : 0.3) * w, ab += (fer ? 1.0 : -0.25) * w, hx += (tro ? -0.5 : 0.3) * w, px -= 0.7 * w;
  if (st === "strike") y += 0.24 * (1 - h) - 0.34 * ar, z += -0.2 * (1 - h) + 0.6 * h, rx += fer ? -0.55 * (1 - h) - 0.75 * h : -0.3 * (1 - h) + 0.55 * h, ab += fer ? 1.0 + 0.45 * h : 0.2 * h, hx += tro ? -0.5 + 0.9 * h : 0.35 * h, px -= 0.8;
  if (rec) z += 0.35 * rec, ab += (fer ? 0.9 : 0.1) * rec, y += 0.1 * rec * cos(seg * 12), rx -= fer ? 0.4 * rec : 0;
  if (dor) z -= 0.35 * dor, y -= 0.1 * dor, rx -= 0.4 * dor, rz += 0.7 * l * dor, ab += 0.6 * dor, px += 0.5 * dor;
  if (st === "charge") rx += 0.35, ab += 0.2;
  root.position.set((0.07 * sin(q * 1.9) + 0.11 * arr) * calmo, y, z), root.rotation.set(0, 0, 0), E(B[0], rx, 0.1 * arr * calmo, rz);
  E(B[1], hx - rx * 0.6, 0.35 * arr * calmo + vira * 0.3, -rz * 0.5), E(B[2], -ab, -0.12 * arr * calmo - vira * 0.25);
  if (J.ab2 !== undefined) E(B[J.ab2], -ab * 0.8 + 0.08 * sin(q * 3 - 0.9), -0.12 * arr * calmo - vira * 0.2);
  for (const i of [0, 1]) if (J["per" + i] !== undefined) E(B[J["per" + i]], px + 0.08 * sin(q * 4 + i * 2), 0, (i ? -1 : 1) * (0.1 + 0.25 * w + 0.2 * ar - 0.08 * run));
  void k;
}

// ------------------------------------------------------------------ esqueleto que falta: pescoço, bico, ponta da asa, perna e garra
export function anatAve(o: { y: number; bw: number; bh: number; bl: number; cab: V3; bico?: Prim[]; at?: V3; pontas?: [V3, V3][]; pernas: boolean; pe: number }): AnatL {
  const { y, bw, bh, bl, cab } = o, n0: V3 = [0, y + bh * 0.35, bl * 0.55], nd = [cab[1] - n0[1], cab[2] - n0[2]], nl = nd[0] ** 2 + nd[1] ** 2 || 1;
  return {
    tipo: "livre",
    novos: [{ nome: "pesc", at: n0, pai: 0 }, ...(o.bico && o.at ? [{ nome: "bico", at: o.at, pai: 1, prims: o.bico, dono: -2 }] : []), ...(o.pontas ?? []).map(([a, b], i) => ({ nome: "pta" + i, at: [lerp(a[0], b[0], 0.52), lerp(a[1], b[1], 0.52), lerp(a[2], b[2], 0.52)] as V3, pai: 3 + i * 2 })),
      ...(o.pernas ? [1, -1].flatMap((s, i) => [{ nome: "per" + i, at: [0.075 * s, y - bh * 0.7, -0.02] as V3, pai: 0 }, { nome: "gar" + i, at: [0.09 * s, o.pe, 0.03] as V3, pai: "per" + i }]) : [])],
    filhos: [[1, "pesc"]],
    pesos: (J) => (g, x, yy, z) => {
      if (g === 0) {
        if (o.pernas && yy < y - bh * 0.72) { const d = sm((y - bh * 0.78 - yy) / (bh * 0.22)) * sm((abs(x) - 0.018) / 0.03), i = x > 0 ? 0 : 1, f = sm((o.pe + 0.03 - yy) / 0.03); return [[0, 1 - d], [J["per" + i], d * (1 - f)], [J["gar" + i], d * f]]; }
        const t = sm((((yy - n0[1]) * nd[0] + (z - n0[2]) * nd[1]) / nl - 0.05) / 0.8); return t <= 0 ? [[0, 1]] : [[0, 1 - t], [J.pesc, t]];
      }
      const p = o.pontas && (g === 3 || g === 5) ? o.pontas[g === 3 ? 0 : 1] : null;
      if (p) { const t = sm(((abs(x) - abs(p[0][0])) / (abs(p[1][0]) - abs(p[0][0])) - 0.3) / 0.45); return t <= 0 ? [[g, 1]] : [[g, 1 - t], [J["pta" + (g === 3 ? 0 : 1)], t]]; }
      void bw;
      return [[g, 1]];
    },
  };
}
// inseto que voa: abdome em dois pedaços e as pernas de cada lado
export const anatVespa = (o: { y: number; ab: V3; fim: V3; perY: number }): AnatL => ({
  tipo: "livre", novos: [{ nome: "ab2", at: [0, lerp(o.ab[1], o.fim[1], 0.45), lerp(o.ab[2], o.fim[2], 0.45)], pai: 2 }, ...[1, -1].map((s, i) => ({ nome: "per" + i, at: [0.09 * s, o.perY, 0.02] as V3, pai: 0 }))],
  pesos: (J) => (g, x, y, z) => {
    if (g === 0) { const d = sm((o.perY + 0.02 - y) / 0.05) * sm((abs(x) - 0.03) / 0.03); return d <= 0 ? [[0, 1]] : [[0, 1 - d], [J["per" + (x > 0 ? 0 : 1)], d]]; }
    if (g === 2) { const t = sm(((z - o.ab[2]) / (o.fim[2] - o.ab[2]) - 0.25) / 0.45); return t <= 0 ? [[2, 1]] : [[2, 1 - t], [J.ab2, t]]; }
    return [[g, 1]];
  },
});

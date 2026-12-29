import { E, PI, abs, cos, max, min, sin, type Def, type V3 } from "./base";
import type { AnatQ, Perna } from "./juntas";

// COMO UM BICHO DE QUATRO PATAS SE MEXE. Primeiro decide onde vai cada pata e o que faz a coluna; depois a perna se dobra sozinha pra
// alcançar (cinemática inversa). Por isso a pata não escorrega: o corpo abaixa, recua, respira e vira, e ela fica onde pisou.
export interface Estilo {
  a: "bando" | "chifre" | "bruto"; // bote · cabeçada · fica de pé e bate
  peso?: number; // 0.6 miúdo e nervoso … 1.6 pesadão
  galope?: number; // 1 galopa quando corre, 0 só trota
  manias?: string[]; // o que faz parado
  rabo?: "abana" | "firme" | "chicote" | "toco";
  reto?: boolean; // perna comprida e firme (cavalo): pasta e cheira esticando o pescoço, sem agachar
}
export const sm = (t: number) => { const x = max(0, min(1, t)); return x * x * (3 - 2 * x); };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const sorte = (a: number, b: number) => { const s = sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
// queda de quem não tem junta: tomba acelerando, bate, quica e assenta
export const tombo = (s = 0) => sm(s / 0.4) ** 1.5 - (s > 0.4 ? abs(sin((s - 0.4) * 11)) * Math.exp(-(s - 0.4) * 6.5) * 0.12 : 0);
export const solta = (t: number) => 1 - (1 - max(0, min(1, t))) ** 3;
const norm = (a: number) => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };

// ------------------------------------------------------------------ perna que alcança o chão (plano de lado: y e z)
export interface Elo { lu: number; ll: number; au: number; al: number }
export const elo = (q: Perna): Elo => {
  const uy = q.kn[1] - q.hip[1], uz = q.kn[2] - q.hip[2], ly = q.an[1] - q.kn[1], lz = q.an[2] - q.kn[2];
  return { lu: Math.hypot(uy, uz), ll: Math.hypot(ly, lz), au: Math.atan2(uz, uy), al: Math.atan2(lz, ly) };
};
// ângulos (no mundo) da coxa e da canela pra levar o tornozelo de `hip` até o ponto pedido. `jo`: +1 joelho pra frente, −1 pra trás
export function alcanca(e: Elo, hy: number, hz: number, ty: number, tz: number, jo: number): [number, number] {
  const dy = ty - hy, dz = tz - hz, D = max(abs(e.lu - e.ll) + 0.004, min((e.lu + e.ll) * 0.9985, Math.hypot(dy, dz))), ar = Math.atan2(dz, dy);
  const A = Math.acos(max(-1, min(1, (e.lu * e.lu + D * D - e.ll * e.ll) / (2 * e.lu * D)))), aU = ar - jo * A;
  const ky = cos(aU) * e.lu, kz = sin(aU) * e.lu, fy = cos(ar) * D - ky, fz = sin(ar) * D - kz;
  return [norm(aU - e.au), norm(Math.atan2(fz, fy) - e.al)];
}
// gira um ponto (y, z) em volta de outro
export const gira = (y: number, z: number, py: number, pz: number, a: number): [number, number] => { const c = cos(a), s = sin(a), dy = y - py, dz = z - pz; return [py + dy * c - dz * s, pz + dy * s + dz * c]; };
// uma passada: `f` de 0 a 1; no chão até `b`, depois no ar. Devolve avanço, altura e a ponta do pé (positivo = calcanhar no alto)
export function passada(f: number, b: number, S: number, h: number): [number, number, number] {
  f -= Math.floor(f);
  if (f < b) { const u = f / b; return [S * (0.5 - u), 0, sm((u - 0.72) / 0.28) * 0.5]; }
  const v = (f - b) / (1 - b), e = v * v * (3 - 2 * v);
  return [S * (-0.5 + e), h * sin(PI * min(1, v * 1.12) ** 0.85), v < 0.25 ? lerp(0.5, 0.85, v / 0.25) : lerp(0.85, -0.22, sm((v - 0.25) / 0.6))];
}

const ANDA = [0.25, 0.75, 0, 0.5], TROTA = [0, 0.5, 0.5, 0], GALOPA = [0.5, 0.63, 0, 0.13];
export function gestoQuad(A: AnatQ, stride: number, o: Estilo): Pick<Def, "anim" | "passo"> {
  const { pernas: P, leg } = A, EL = P.map(elo), pe = o.peso ?? 1, ga = o.galope ?? 1, manias = o.manias ?? ["olha", "fareja"], rabo = o.rabo ?? "abana";
  const passo = (run: number) => 1 + sm((run - 0.72) / 0.2) * ga * 0.95;
  return { passo, anim: (p) => {
    const { t, run, st, k, B, root } = p, J = p.J!, id = p.id ?? 0, seg = p.s ?? 0, vira = max(-1, min(1, (p.vira ?? 0) / 4)), c = p.phase / (2 * PI), par = 1 - sm(run / 0.12), mov = 1 - par;
    const tr = sm((run - 0.4) / 0.2), gl = sm((run - 0.72) / 0.2) * ga, be = lerp(lerp(0.66, 0.5, tr), 0.36, gl), S = stride * passo(run) * be, h = leg * (0.2 + 0.08 * tr + 0.16 * gl);
    // ---- o que o corpo quer fazer
    let py = 0, pz = 0, th = 0, f1 = 0, f2 = 0, y0 = 0, y1 = vira * 0.12, y2 = vira * 0.16, ro = 0, nx = 0, ny = vira * 0.25, nr = 0, hx = 0, hy = vira * 0.22, hr = 0, boca = 0, or = 0, tx = 0.05, ty = 0, tk = 1, cai = 0;
    const F: [number, number, number][] = P.map((_, i) => { const f = passada(c + lerp(lerp(ANDA[i], TROTA[i], tr), GALOPA[i], gl), be, S, h); return [f[0] * mov, f[1] * mov, f[2] * mov]; });
    const solto: ([number, number, number, number?] | null)[] = [null, null, null, null]; // perna fora do chão: coxa, canela, pata (e quanto)
    const w1 = 2 * PI * c, res = sin((t * 2) / pe + id);
    // passo: a cabeça cumprimenta, o quadril e o ombro rebolam em contratempo
    const an = mov * (1 - tr);
    py += an * leg * 0.022 * cos(2 * w1), ro += an * 0.045 * sin(w1), y0 += an * 0.05 * sin(w1), y1 -= an * 0.07 * sin(w1), y2 -= an * 0.05 * sin(w1), nx += an * (0.2 + 0.07 * cos(2 * w1 + 0.6)), hx -= an * (0.14 + 0.05 * cos(2 * w1));
    // trote: duas batidas por ciclo, corpo firme e quicado
    const tt = mov * tr * (1 - gl);
    py += tt * leg * 0.07 * abs(sin(w1 + 0.5)), th += tt * 0.02 * sin(2 * w1), ro += tt * 0.025 * sin(w1), nx += tt * (0.08 + 0.05 * sin(2 * w1 + 0.8));
    // galope: junta as quatro embaixo da barriga e estica inteiro. É a coluna que faz a corrida
    const gg = mov * gl, fl = cos(w1 - 2 * PI * 0.94);
    f1 += gg * 0.24 * fl / Math.sqrt(pe), f2 += gg * 0.2 * fl / Math.sqrt(pe), th += gg * (0.13 * sin(w1 - 1.25) - 0.2 * fl / Math.sqrt(pe)), py += gg * leg * (0.02 + 0.1 * cos(2 * w1 - 0.4)), nx += gg * (0.46 - 0.24 * fl), hx += gg * (0.12 * fl - 0.3), or -= gg * (0.45 + 0.12 * fl), tx += gg * (0.25 + 0.2 * fl);
    // parado: respira, troca o peso de lado
    f2 += par * 0.014 * res, nx += par * 0.02 * sin((t * 2) / pe + id - 0.6), py += par * leg * 0.008 * res;
    { const tp = sin((t * 0.45) / pe + id * 2); ro += par * 0.022 * tp, y0 += par * 0.02 * tp, y1 -= par * 0.03 * tp; }
    // olhar que muda de alvo de vez em quando, e a orelha que gira sozinha
    { const q = (t + id * 1.3) / 2.6, n = Math.floor(q), de = sorte(n - 1, id) - 0.5, pa = sorte(n, id) - 0.5, v = lerp(de, pa, sm((q - n) * 6)); ny += par * v * 0.55, hy += par * v * 0.6, hx += par * (sorte(n, id + 9) - 0.6) * 0.16; }
    const tq = (cada: number, dura: number, f: number) => { const x = (t + f + id * 0.37) % cada; return x < dura ? sin((x / dura) * PI) : 0; }, oe = tq(3.1, 0.22, 0) + 0.7 * tq(7.3, 0.3, 2), od = tq(4.3, 0.22, 1.2);
    // ---- manias de quando não está fazendo nada
    if ((st === "idle" || st === "wander") && par > 0.5 && manias.length) {
      const T = 6.4, q = t + id * 1.7, n = Math.floor(q / T), u = q - n * T, qual = sorte(n, id + 3) < 0.62 ? manias[Math.floor(sorte(n + 0.5, id) * manias.length)] : "", D = 4.6, v = sm(u / 0.55) * sm((D - u) / 0.6) * par;
      if (v > 0) {
        if (qual === "fareja") nx += 0.95 * v, hx -= (0.35 + 0.05 * sin(t * 13)) * v, f2 += 0.1 * v, py -= leg * 0.07 * v, ny += sin(u * 2.1) * 0.3 * v, hy += sin(u * 2.1 + 0.5) * 0.2 * v, or += 0.1 * v;
        else if (qual === "pasta") nx += (o.reto ? 1.35 : 1.15) * v, hx -= (o.reto ? -0.12 : 0.2) * v, f2 += (o.reto ? 0.1 : 0.14) * v, py -= leg * (o.reto ? 0.012 : 0.08) * v, (o.reto ? (F[0][0] += leg * 0.13 * v, F[1][0] -= leg * 0.1 * v) : 0), boca += (0.16 + 0.14 * sin(t * 7.5)) * v, hr += 0.05 * sin(t * 7.5) * v, ny += sin(u * 1.1) * 0.22 * v;
        else if (qual === "uiva") { // senta, estica o pescoço pro céu, e a boca abre devagar
          const uv = sm((u - 0.7) / 0.5) * sm((D - 0.4 - u) / 0.5);
          th -= 0.66 * v, py -= leg * 0.4 * v, pz -= 0.02 * v, f1 += 0.12 * v, f2 += 0.1 * v, nx -= (0.1 + 0.5 * uv) * v, hx -= (0.1 + 0.62 * uv) * v + 0.02 * sin(t * 21) * uv, boca += 0.5 * uv, or -= 0.7 * uv, tx -= 0.3 * v, F[0][0] -= leg * 0.24 * v, F[1][0] -= leg * 0.2 * v, F[2][0] += leg * 0.16 * v, F[3][0] += leg * 0.16 * v;
        } else if (qual === "senta") th -= 0.62 * v, py -= leg * 0.4 * v, f1 += 0.16 * v, f2 += 0.12 * v, nx += 0.1 * v, hx += 0.18 * v, tx -= 0.25 * v, F[0][0] -= leg * 0.24 * v, F[1][0] -= leg * 0.2 * v, F[2][0] += leg * 0.16 * v, F[3][0] += leg * 0.16 * v, (boca += 0.14 * v);
        else if (qual === "coca") { // sentado, a pata de trás atrás da orelha
          const x = sin(t * 27) * sm((u - 0.7) / 0.3) * sm((D - 0.7 - u) / 0.3);
          th -= 0.5 * v, py -= leg * 0.4 * v, ro += 0.16 * v, f1 += 0.2 * v, y2 += 0.25 * v, ny += 0.55 * v, hr += 0.45 * v, hx += 0.2 * v + 0.03 * x, or -= 0.3 * v, F[0][0] -= leg * 0.2 * v, F[1][0] -= leg * 0.24 * v, F[3][0] += leg * 0.12 * v, (solto[2] = [-1.75 - 0.12 * x, 1.05 + 0.3 * x, 0.4 + 0.3 * x, v]);
        } else if (qual === "sacode") { const x = sin(t * 25) * sm((u - 0.3) / 0.3) * sm((1.7 - u) / 0.4); ro += 0.2 * x, y1 += 0.1 * x, nr -= 0.32 * x, hr -= 0.35 * x, or -= 0.2 * abs(x), ty += 0.6 * x, py -= leg * 0.05 * abs(x); }
        else if (qual === "espicha") th += 0.2 * v, f1 -= 0.16 * v, f2 -= 0.12 * v, py -= leg * 0.24 * v, pz -= leg * 0.3 * v, nx -= 0.35 * v, hx -= 0.2 * v, boca += 0.75 * sm((u - 1) / 0.6) * sm((D - 1 - u) / 0.6), or -= 0.4 * v, tx += 0.7 * v, F[0][0] += leg * 0.3 * v, F[1][0] += leg * 0.34 * v;
        else if (qual === "patada") { const x = (u * 1.5) % 1, e = sm(x / 0.35), s2 = sm((x - 0.4) / 0.45); nx += 0.6 * v, hx -= 0.1 * v, F[0][0] += leg * (0.42 * e - 0.62 * s2) * v, F[0][1] += leg * 0.3 * sin(PI * min(1, x / 0.4)) * v, f2 += 0.06 * v; }
        else if (qual === "empina") { // fica de pé pra ver mais longe
          const x = sm((u - 0.2) / 0.8) * sm((D - 0.2 - u) / 0.7) * par; th -= 1.08 * x, f1 -= 0.05 * x, nx += 0.45 * x, hx += 0.3 * x, ny += sin(u * 1.7) * 0.5 * x, F[2][0] += leg * 0.1 * x, F[3][0] += leg * 0.02 * x, (solto[0] = [-0.35 - 0.06 * sin(t * 2), 0.95, 1.1, x]), (solto[1] = [-0.28 + 0.06 * sin(t * 2 + 1), 0.85, 1.1, x]);
        } else if (qual === "limpa") { const x = sin(t * 19) * v; th -= 0.95 * v, py -= leg * 0.12 * v, f1 += 0.22 * v, f2 += 0.2 * v, nx += 0.5 * v, hx += (0.25 + 0.06 * x) * v, F[2][0] += leg * 0.14 * v, F[3][0] += leg * 0.14 * v, (solto[0] = [-1.35 + 0.22 * x, 1.0 - 0.2 * x, 0.5, v]), (solto[1] = [-1.35 - 0.22 * x, 1.0 + 0.2 * x, 0.5, v]); }
      }
    }
    if (st === "chase" && o.a === "bando") boca += 0.14 + 0.05 * sin(t * 10);
    // ---- luta
    if (st === "windup") {
      const v = sm(k * 1.15), tre = k > 0.45 ? sin(t * 41) * 0.014 * k : 0;
      if (o.a === "bruto") { // ergue-se inteiro e ruge
        th -= 1.02 * v, f1 -= 0.06 * v, f2 -= 0.08 * v, nx += (0.42 - 0.5 * sm((k - 0.35) / 0.3)) * v, hx += (0.3 + 0.03 * sin(t * 30)) * v, hr += 0.12 * sin(t * 9) * v, boca += 0.85 * sm((k - 0.3) / 0.25), or -= 0.5 * v, ro += tre, F[2][0] += leg * 0.12 * v, F[3][0] += leg * 0.04 * v;
        solto[0] = [-0.95 * v, 0.75 * v, 1.0 * v, v], solto[1] = [-1.7 * v, 0.95 * v, 1.05 * v, v];
      } else if (o.a === "chifre") { // raspa o chão, cabeça baixa, o corpo todo pra trás
        const x = (t * 1.9) % 1, e = sm(x / 0.3), s2 = sm((x - 0.35) / 0.5);
        py -= leg * 0.1 * v, pz -= leg * 0.24 * v, f2 += 0.12 * v, nx += 0.75 * v, hx += (0.28 + 0.05 * sin(t * 12)) * v, or -= 0.4 * v, tx += 0.55 * v, ro += tre, boca += 0.1 * v;
        F[0][0] += leg * (0.36 * e - 0.6 * s2) * v, F[0][1] += leg * 0.32 * sin(PI * min(1, x / 0.35)) * v;
      } else { // encolhe a mola: peito no chão, garupa no alto, dente de fora
        py -= leg * 0.27 * v, pz -= leg * 0.3 * v, th += 0.1 * v, f1 -= 0.08 * v, f2 += 0.08 * v, nx += 0.42 * v, hx -= 0.42 * v, boca += (0.3 + 0.05 * sin(t * 33)) * v, or -= 0.75 * v, tx += 0.05 * v, tk *= 1 - 0.8 * v, y0 += sin(t * 15) * 0.045 * v, y1 -= sin(t * 15) * 0.04 * v, ro += tre, F[0][0] += leg * 0.16 * v, F[1][0] += leg * 0.04 * v;
      }
    } else if (st === "strike") {
      if (o.a === "bruto") {
        const v = solta(k), x = 1 - v; th -= 1.02 * x - 0.1 * v, f1 += 0.12 * v, f2 += 0.16 * v, nx += 0.35 * x + 0.12 * v, hx += 0.2 * v, boca += 0.85 * (1 - sm((k - 0.5) / 0.3)), pz += leg * 0.35 * v, py -= leg * 0.12 * v, y1 -= 0.22 * v, y2 -= 0.26 * v, F[0][0] += leg * 0.3 * v, F[2][0] += leg * 0.12 * x, F[3][0] -= leg * 0.1 * v;
        solto[1] = [-1.9 + 2.35 * v, 0.9 - 0.75 * v, 1.05 - 1.2 * v, 1 - sm((k - 0.4) / 0.4)], (solto[0] = [-0.95 * x, 0.75 * x, 1.0 * x, 1 - sm((k - 0.45) / 0.4)]);
      } else if (o.a === "chifre") { // mergulha a testa e joga pra cima
        const m = sm(k / 0.4), j = solta((k - 0.32) / 0.68); pz += leg * (-0.24 * (1 - m) + 0.62 * m), py -= leg * 0.1 * (1 - j), f2 += 0.12 * (1 - j) - 0.16 * j, th -= 0.1 * j, nx += 0.85 - 1.5 * j, hx += 0.3 - 0.55 * j, hr += 0.22 * j, or -= 0.5, tx += 0.6, F[0][0] += leg * 0.42 * m, F[0][1] += leg * 0.2 * sin(PI * m), F[1][0] += leg * 0.18 * m, F[2][0] -= leg * 0.22 * m, F[3][0] -= leg * 0.3 * m;
      } else { // o bote: solta a mola, voa esticado, fecha a boca no alvo
        const v = solta(k * 1.1), ar = sin(PI * min(1, k * 1.05)); pz += leg * (-0.3 + 1.25 * v), py += leg * (0.32 * ar - 0.1 * (1 - v)), th += -0.2 * ar + 0.06 * v, f1 -= 0.14 * ar, f2 -= 0.14 * ar, nx += 0.42 * (1 - v) - 0.08, hx += -0.42 * (1 - v) - 0.2 * ar + 0.1 * v, boca += k < 0.55 ? 0.95 * sm(k / 0.3) : 0.95 * (1 - sm((k - 0.55) / 0.14)), or -= 0.85, tx += 0.3 * ar;
        solto[0] = [-1.2 * ar - 0.1, 0.2 + 0.25 * (1 - ar), 0.3 * ar, sm(k / 0.15) * (1 - sm((k - 0.72) / 0.28))], solto[1] = [-1.02 * ar - 0.1, 0.32, 0.4 * ar, sm(k / 0.2) * (1 - sm((k - 0.72) / 0.28))];
        for (const i of [2, 3]) F[i][0] -= leg * 0.35 * v, (solto[i] = [0.95 * ar, -0.18 * ar, 0.6 * ar, sm((k - 0.3) / 0.25) * (1 - sm((k - 0.8) / 0.2))]);
      }
    } else if (st === "recover" || st === "chase" || st === "idle") {
      // volta do golpe: o peso chega depois. Afunda, sacode a presa e levanta
      if (st === "recover") { const r = Math.exp(-seg * 5.5) * cos(seg * 11), z = Math.exp(-seg * 4); py -= leg * 0.24 * r, f2 += 0.1 * r, nx += 0.3 * z, or -= 0.5 * z; if (o.a === "bando") ny += sin(seg * 31) * 0.34 * z, hy += sin(seg * 31 + 0.6) * 0.3 * z, hr += sin(seg * 31 + 1) * 0.2 * z, boca += 0.1 * z; else if (o.a === "bruto") boca += 0.35 * z, ro += 0.05 * sin(seg * 14) * z; else nx -= 0.5 * z, hr += 0.2 * sin(seg * 13) * z; }
    } else if (st === "charge") nx += 0.62, hx += 0.3, or -= 0.8, tx += 0.5, f2 += 0.08, py -= leg * 0.05;
    else if (st === "hit") { // encolhe pro lado de onde doeu
      const v = (1 - k) ** 1.4, l = id % 2 ? 1 : -1; pz -= leg * 0.3 * v, py -= leg * 0.16 * v, th -= 0.1 * v, y1 += 0.3 * l * v, y2 += 0.26 * l * v, ro += 0.12 * l * v, nx -= 0.35 * v, ny -= 0.4 * l * v, hx -= 0.25 * v, hr -= 0.35 * l * v, boca += 0.7 * v, or -= 1.0 * v, tx -= 0.5 * v; const i = l > 0 ? 0 : 1; F[i][1] += leg * 0.4 * v, F[i][0] += leg * 0.12 * v, (F[i][2] += 0.6 * v);
    }
    // ---- queda: a perna falha, o corpo desce, vira de lado, bate, quica um dedo; a cabeça e a cauda chegam por último
    if (st === "dead") {
      const j = sm(seg / 0.24), q = sm((seg - 0.14) / 0.4), b2 = seg > 0.5 ? abs(sin((seg - 0.5) * 10)) * Math.exp(-(seg - 0.5) * 6.5) : 0, ca = sm((seg - 0.32) / 0.42), l = id % 2 ? 1 : -1, esp = seg > 0.95 && seg < 1.6 ? sin((seg - 0.95) * 30) * (1.6 - seg) * 0.4 : 0;
      cai = 1;
      // metade tropeça: a frente cede primeiro, o queixo risca o chão e só então tomba
      const tro = id % 3 === 1 ? j * (1 - q) : 0;
      root.position.set(0, -leg * 0.42 * j * (1 - q) + (A.W * 0.9 + b2 * 0.05 * leg) * q - tro * leg * 0.12, tro * leg * 0.3 + (id % 3 === 1 ? q * leg * 0.45 : 0)), root.rotation.set(0.42 * tro, 0, 1.5 * q * l - b2 * 0.05 * l);
      E(B[0], -0.06 * j, 0, 0), E(B[J.lombo], 0.1 * q, 0.1 * q * l, 0), E(B[J.peito], 0.14 * q, 0.08 * q * l, 0);
      E(B[J.pescoco], -0.4 * j * (1 - ca) + 0.22 * ca, -0.1 * l * ca, -0.35 * l * (1 - ca) * q + 0.14 * l * ca), E(B[1], -0.3 * j * (1 - ca) + 0.15 * ca, 0, 0.12 * l * ca + b2 * 0.1);
      const R: [number, number, number][] = [[-0.5, 0.75, 0.4], [-0.1, 0.45, 0.5], [0.42, -0.5, 0.35], [0.1, -0.75, 0.5]];
      P.forEach((w, i) => { const e = sm((seg - 0.05 - i * 0.03) / 0.4), r = R[i]; E(B[w.u], (-0.35 * (w.frente ? 1 : -1) * j * (1 - e) + r[0] * e + (i === 2 ? esp : 0)), 0, 0.06 * w.s * q), E(B[w.l], (w.frente ? 1 : -1) * 0.9 * j * (1 - e) + r[1] * e + (i === 2 ? esp * 1.4 : 0)), E(B[J["pe" + i]], r[2] * e); });
      if (J.mand !== undefined) E(B[J.mand], (0.5 * j * (1 - ca) + 0.2 * ca) * (A.mand?.abre ?? 1));
      for (const i of [0, 1]) if (J["orelha" + i] !== undefined) E(B[J["orelha" + i]], -0.5 * j + 0.2 * ca, 0, (i ? 1 : -1) * 0.25 * ca);
      A.cauda.concat(J.ponta ?? []).forEach((b, i) => E(B[b], 0.5 * j * (1 - ca) - 0.2 * ca, 0.18 * l * ca, 0.1 * sin(seg * 9 - i) * Math.exp(-seg * 3)));
    }
    if (cai) return;
    // ---- escreve nos ossos
    root.position.set(0, py, pz), root.rotation.set(0, 0, 0);
    E(B[0], th, y0, ro), E(B[J.lombo], f1, y1, -ro * 0.45), E(B[J.peito], f2, y2, -ro * 0.45);
    const tronco = th + f1 + f2;
    E(B[J.pescoco], nx - tronco * 0.45, ny, nr), E(B[1], hx - tronco * 0.4 - nx * 0.35, hy, hr);
    if (J.mand !== undefined) E(B[J.mand], max(0, min(1, boca)) * 0.72 * (A.mand?.abre ?? 1));
    if (J.orelha0 !== undefined) E(B[J.orelha0], or + oe * 0.25, 0, -oe * 0.3 - or * 0.12), E(B[J.orelha1], or + od * 0.25, 0, od * 0.3 + or * 0.12);
    P.forEach((q, i) => {
      // onde ficou o quadril (ou o ombro) depois que a coluna se mexeu
      let [y, z] = [q.hip[1], q.hip[2]], pai = th;
      if (q.frente) [y, z] = gira(y, z, A.peito[1], A.peito[2], f2), ([y, z] = gira(y, z, A.meio[1], A.meio[2], f1)), (pai = tronco);
      [y, z] = gira(y, z, A.pel[1], A.pel[2], th);
      const pt = F[i][2], alto = sin(max(0, pt)) * leg * 0.13;
      let [au, al] = alcanca(EL[i], y + py, z + pz, q.an[1] + F[i][1] + alto, q.an[2] + F[i][0], q.frente ? 1 : -1), pata = pt;
      let cx = au - pai, cl = al - au;
      const s = solto[i];
      const lim = o.a === "bruto" ? 0.62 : 0.95; // tornozelo dobra só até onde dobra de verdade
      let px = lim * Math.tanh((pata - al) / lim);
      if (s) { const v = s[3] ?? 1; (cx = lerp(cx, s[0], v)), (cl = lerp(cl, s[1], v)), (px = lerp(px, s[2], v)); }
      E(B[q.u], cx, 0, -ro * 0.55 - (q.frente ? 0 : 0)), E(B[q.l], cl), E(B[J["pe" + i]], px);
    });
    // cauda: cada pedaço repete o anterior com atraso
    const w = rabo === "chicote" ? 5.5 : rabo === "firme" ? 1.6 : 2.4, am = (rabo === "chicote" ? 0.16 : rabo === "firme" ? 0.12 : 0.26) * tk;
    A.cauda.concat(J.ponta ?? []).forEach((b, i) => E(B[b], (i ? 0.25 : 1) * tx + 0.04 * sin(t * 1.7 - i) - (i ? 0 : th * 0.5) + gg * 0.12 * sin(w1 - i * 0.8), am * sin(t * (w + mov * 3) - i * 0.95) * (0.6 + i * 0.22) - vira * 0.22 + ty * (0.5 + i * 0.3), 0));
  } };
}
export type { V3 };

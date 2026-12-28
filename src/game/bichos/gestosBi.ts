import * as THREE from "three";
import { E, PI, abs, cos, max, min, sin, type Def } from "./base";
import type { AnatB } from "./juntas";
import { alcanca, elo, gira, lerp, sm, solta, sorte } from "./gestos4";

// COMO SE MEXE QUEM ANDA EM DUAS PERNAS (e não é gente): ogro, goblin, golem, esqueleto, gorila, boneco.
// O pé fica onde pisou e a perna se dobra pra alcançar; o quadril cai pro lado do pé que está no ar, o peito gira ao contrário e o
// braço atrasa. Cada golpe tem a pose armada e a pose final do corpo inteiro (tronco, os dois braços, punho, peso e pés), e quem
// ataca alterna entre dois ou três golpes diferentes.
export type Modo = "bate" | "joga" | "punho" | "macaco" | "duro" | "vara" | "espada" | "arco" | "remo";
export interface EstiloB {
  modo: Modo; peso?: number; // 0.7 miúdo e elétrico … 1.7 pesadão
  arma?: boolean; escudo?: boolean;
  manias?: ("coca" | "nuca" | "estala" | "ombro" | "peito" | "fareja" | "espia")[];
  orelha?: boolean; // ossos logo depois das pernas
  desmonta?: boolean; // osso e pedra: morre aos pedaços, e a cabeça sai rolando
}
// braço: balanço (− pra frente), giro pra dentro, abertura, cotovelo, punho
type Br = [number, number, number, number, number];
interface Corpo { f: [number, number]; y: [number, number]; r: number; n: [number, number]; h: [number, number]; R: Br; L: Br; p: [number, number, number]; pe: [number, number] }
const C = (f: [number, number], y: [number, number], r: number, n: [number, number], h: [number, number], R: Br, L: Br, p: [number, number, number], pe: [number, number]): Corpo => ({ f, y, r, n, h, R, L, p, pe });
const mix = <T extends number[]>(a: T, b: T, t: number) => a.map((v, i) => v + (b[i] - v) * t) as T;
const junta = (a: Corpo, b: Corpo, t: number): Corpo => ({ f: mix(a.f, b.f, t), y: mix(a.y, b.y, t), r: lerp(a.r, b.r, t), n: mix(a.n, b.n, t), h: mix(a.h, b.h, t), R: mix(a.R, b.R, t), L: mix(a.L, b.L, t), p: mix(a.p, b.p, t), pe: mix(a.pe, b.pe, t) });
// [armado, meio do caminho (ou nada), fim]. p e pe em pernas (1 = o comprimento da perna)
type Golpe = [Corpo, Corpo | null, Corpo];
const CIMA: Golpe = [
  C([-0.12, -0.24], [-0.2, -0.35], 0.1, [0.1, 0.35], [0.12, 0.15], [-2.55, 0, 0.42, -1.25, -0.4], [-0.95, 0, 0.3, -0.75, 0], [-0.05, -0.16, -0.16], [0.16, -0.24]), null,
  C([0.3, 0.42], [0.2, 0.34], -0.06, [-0.22, -0.3], [-0.2, -0.12], [-0.72, 0, -0.05, -0.22, 0.05], [0.55, 0, 0.42, -0.85, 0], [0.05, -0.32, 0.4], [0.62, -0.3])];
const LADO: Golpe = [
  C([0.04, 0.02], [-0.42, -0.58], 0.06, [0.05, 0.5], [0.05, 0.36], [0.05, -0.65, 1.2, -0.75, 0.5], [-0.75, 0, 0.45, -1.1, 0], [-0.07, -0.18, -0.1], [0.14, -0.26]), null,
  C([0.14, 0.18], [0.36, 0.52], -0.08, [-0.05, -0.38], [-0.1, -0.2], [-0.25, 1.25, 1.1, -0.18, 1.2], [0.6, 0, 0.6, -1.0, 0], [0.07, -0.24, 0.3], [0.46, -0.3])];
const FURA: Golpe = [
  C([-0.06, -0.06], [-0.36, -0.5], 0.05, [0.05, 0.45], [0.05, 0.3], [0.62, 0, 0.18, -1.75, 1.1], [-1.0, 0, 0.15, -0.9, 0], [-0.04, -0.2, -0.2], [0.2, -0.24]), null,
  C([0.2, 0.2], [0.3, 0.42], -0.04, [-0.15, -0.3], [-0.12, -0.2], [-1.38, 0, 0.02, -0.08, 1.02], [0.5, 0, 0.5, -0.9, 0], [0.04, -0.34, 0.5], [0.74, -0.38])];
const MARTELO: Golpe = [
  C([-0.2, -0.32], [0, 0], 0, [-0.05, 0], [-0.22, 0], [-2.75, 0, 0.18, -0.75, -0.2], [-2.75, 0, 0.18, -0.75, -0.2], [0, -0.08, -0.12], [0.14, -0.16]), null,
  C([0.42, 0.5], [0, 0], 0, [-0.3, 0], [-0.25, 0], [-1.05, 0, -0.06, -0.16, 0.1], [-1.05, 0, -0.06, -0.16, 0.1], [0, -0.4, 0.26], [0.36, -0.22])];
const SOCO: Golpe = [
  C([0.02, -0.06], [-0.36, -0.52], 0.08, [0.1, 0.45], [0.1, 0.3], [0.72, 0, 0.4, -2.05, 0], [-1.15, 0, 0.18, -1.25, 0], [-0.07, -0.2, -0.18], [0.2, -0.26]), null,
  C([0.16, 0.24], [0.34, 0.52], -0.1, [-0.1, -0.4], [-0.15, -0.25], [-1.55, 0, 0.04, -0.1, 0.05], [0.42, 0, 0.35, -1.55, 0], [0.06, -0.24, 0.44], [0.6, -0.34])];
const JOGA: Golpe = [
  C([-0.14, -0.24], [-0.34, -0.5], 0.14, [0.1, 0.4], [0.1, 0.3], [-1.45, 0, 0.95, -1.8, -0.2], [-1.5, 0, 0.1, -0.12, 0], [-0.08, -0.18, -0.24], [0.4, -0.22]),
  C([0.06, 0.08], [0.0, 0.05], 0, [0, 0], [-0.05, 0], [-2.7, 0, 0.42, -0.9, -0.3], [-0.6, 0, 0.3, -0.5, 0], [0, -0.12, 0.12], [0.5, -0.2]),
  C([0.34, 0.44], [0.3, 0.44], -0.1, [-0.2, -0.36], [-0.22, -0.18], [-0.85, 0, -0.12, -0.18, 0.2], [0.75, 0, 0.35, -0.55, 0], [0.06, -0.28, 0.36], [0.6, -0.1])];
const VARA: Golpe = [
  C([-0.1, -0.16], [-0.1, -0.16], 0.03, [-0.05, 0.15], [-0.2, 0.1], [-2.1, 0, 0.3, -0.55, 0.15], [-1.25, 0, 0.95, -0.8, -0.3], [0, 0.02, -0.12], [0.12, -0.16]), null,
  C([0.14, 0.3], [0.12, 0.2], 0, [-0.12, -0.15], [-0.15, -0.1], [-1.35, 0, 0.1, -0.14, 0.55], [-1.4, 0, 0.3, -0.12, -0.5], [0, -0.18, 0.22], [0.4, -0.2])];
const ARCO: Golpe = [
  C([0, -0.06], [-0.32, -0.42], 0, [0, 0.4], [0, 0.32], [-1.42, 0, 0.72, -2.2, 0], [-1.5, 0, 0.72, -0.04, 1.5], [-0.02, -0.08, -0.06], [0.26, -0.24]), null,
  C([0, -0.1], [-0.36, -0.46], 0.02, [0, 0.44], [0, 0.34], [-1.3, 0, 1.3, -1.5, 0.2], [-1.54, 0, 0.76, -0.02, 1.55], [-0.02, -0.1, -0.12], [0.26, -0.26])];
const REMO: Golpe = [
  C([0, -0.05], [-0.45, -0.6], 0.06, [0.05, 0.55], [0.05, 0.36], [-0.2, -0.5, 0.95, -0.9, 0.3], [-1.3, 0, -0.35, -0.5, 0], [-0.07, -0.2, -0.12], [0.16, -0.28]), null,
  C([0.18, 0.2], [0.4, 0.58], -0.08, [-0.05, -0.42], [-0.1, -0.24], [-0.6, 1.1, 0.7, -0.2, 0.9], [-0.5, 0, 0.75, -0.9, 0], [0.07, -0.26, 0.3], [0.5, -0.32])];
const GOLPES: Record<Modo, Golpe[]> = { bate: [CIMA, LADO], joga: [JOGA], punho: [MARTELO, SOCO], macaco: [MARTELO, SOCO, MARTELO], duro: [MARTELO, LADO], vara: [VARA], espada: [CIMA, LADO, FURA], arco: [ARCO], remo: [REMO, CIMA] };

export function gestoBi(A: AnatB, stride: number, o: EstiloB): Pick<Def, "anim" | "passo"> {
  const { pernas: P, leg } = A, EL = P.map(elo), EB = A.bracos.map((q) => elo({ hip: q.a, kn: q.e, an: q.h } as never)), pe = o.peso ?? 1, m = o.modo, duro = m === "duro" ? 0.55 : 1, macaco = m === "macaco", manias = o.manias ?? ["coca", "nuca", "espia"], lista = GOLPES[m], rp = P[0].r ?? 0.08;
  const passo = (run: number) => 1 + sm((run - 0.55) / 0.35) * 0.42, ANT = sm((1.7 - pe) / 1) * 0.3 + 0.85;
  return { passo, anim: (p) => {
    const { t, run, st, k, B, root } = p, J = p.J!, id = p.id ?? 0, seg = p.s ?? 0, vira = max(-1, min(1, (p.vira ?? 0) / 4)), c = p.phase / (2 * PI), w1 = 2 * PI * c, par = 1 - sm(run / 0.14), mov = 1 - par, cr = sm((run - 0.55) / 0.35), l = id % 2 ? 1 : -1;
    const be = lerp(0.6, 0.4, cr), S = stride * passo(run) * be, h = leg * (0.13 + 0.17 * cr), tr = t / pe + id * 1.7, res = sin(tr * 2);
    // --------------------------------------------------- andar e parar
    const pes = P.map((q): [number, number, number] => {
      let f = c + (q.s > 0 ? 0 : 0.5); f -= Math.floor(f);
      if (f < be) { const u = f / be; return [S * (0.5 - u) * mov, 0, (sm((u - 0.62) / 0.38) * 0.62 - (1 - sm(u / 0.16)) * 0.26 * (1 - cr)) * mov]; }
      const v = (f - be) / (1 - be), e = v * v * (3 - 2 * v);
      return [S * (-0.5 + e) * mov, h * sin(PI * min(1, v * 1.1) ** 0.8) * mov, (v < 0.3 ? lerp(0.62, 0.8 + 0.3 * cr, v / 0.3) : lerp(0.8 + 0.3 * cr, -0.26, sm((v - 0.3) / 0.6))) * mov] as [number, number, number];
    });
    const sw = sin(w1), cw = cos(w1), g = duro, tp = sin(tr * 0.52), quica = lerp(-cos(2 * w1 - 0.75), -cos(2 * w1 - 2.4), cr);
    let px = (0.05 * pe * sw * mov * (1 - cr * 0.6) + 0.045 * tp * par) * leg, py = leg * (-0.075 * mov - 0.03 * cr + (0.026 + 0.05 * cr) * quica * mov + 0.006 * res * par - 0.012 * par), pz = 0;
    let rx = 0.03 * cr, ry = -0.15 * cw * mov * g, rz = (0.055 * pe * sw * mov - 0.03 * tp * par) * g;
    const b: Corpo = {
      f: [0.03 + 0.03 * mov + 0.1 * cr + 0.012 * res * par, 0.03 + 0.03 * mov + 0.12 * cr + (0.03 * res + 0.01) * par + 0.025 * cos(2 * w1 - 1.1) * mov],
      y: [(0.13 * cw * mov - vira * 0.1) * g, (0.2 * cw * mov + 0.03 * tp * par - vira * 0.14) * g], r: (-0.05 * pe * sw * mov + 0.035 * tp * par) * g, n: [-0.04 - 0.08 * cr, vira * 0.2 - 0.09 * cw * mov], h: [-0.02 - 0.05 * cr - 0.02 * cos(2 * w1 - 1.7) * mov - 0.012 * res * par, vira * 0.2 - 0.05 * cw * mov],
      L: [cw * (0.42 + 0.36 * cr) * mov - 0.04, 0, 0.1 + 0.02 * res * par + 0.08 * cr, -0.3 - (0.18 + 0.75 * cr) * mov + 0.2 * cos(w1 - 0.5) * mov, 0.1 * cos(w1 - 0.9) * mov], R: [-cw * (0.42 + 0.36 * cr) * mov - 0.04, 0, 0.1 + 0.02 * res * par + 0.08 * cr, -0.3 - (0.18 + 0.75 * cr) * mov - 0.2 * cos(w1 - 0.5) * mov, -0.1 * cos(w1 - 0.9) * mov], p: [0, 0, 0], pe: [0, 0],
    };
    let hr = 0.05 * tp * par, joelho = 0.06 * par, cai = -0.1 * run + 0.05 * sin(t * 1.3) + cos(2 * w1 - 0.9) * 0.2 * mov, vai = 0.25 * run, tri = 0;
    // a arma pesa: braço dela quase não balança. O pesadão descansa ela no ombro enquanto passeia
    if (o.arma) {
      const cal = st === "idle" || st === "wander" ? 1 : 0, om = m === "bate" && pe > 1.05 ? cal : 0;
      if (m === "arco") b.L = [-0.35 - 0.12 * cw * mov, 0, 0.14, -0.5 + 0.03 * res, 0.5];
      else b.R = om ? [-0.42 + 0.06 * cw * mov, 0, 0.14, -1.95 + 0.03 * res, 0.1 * sin(2 * w1) * mov] : [-0.2 - 0.18 * cw * mov, 0, 0.12 + 0.06 * cr, -0.92 - 0.1 * cr + 0.04 * res, 0.08 * cos(2 * w1) * mov];
      if (m === "remo") b.R = [-0.5, 0, 0.12, -0.7, 0.2], (b.L = [-0.75, 0, -0.2, -0.9, 0]);
    }
    if (o.escudo) b.L = [-0.5 + 0.08 * cw * mov, 0, 0.12, -1.0 + 0.04 * res, 0];
    // olhar que troca de alvo
    { const q = (tr * 1.1 + 5) / 2.8, n = Math.floor(q), de = sorte(n - 1, id) - 0.5, pa = sorte(n, id) - 0.5, v = lerp(de, pa, sm((q - n) * 5)) * par * g; b.n[1] += v * 0.6, b.h[1] += v * 0.7, b.h[0] += par * (sorte(n, id + 9) - 0.5) * 0.18, b.y[1] += v * 0.16; }
    // manias de quem está à toa
    if ((st === "idle" || st === "wander") && par > 0.5 && manias.length) {
      const T = 6.8, q = t + id * 2.3, n = Math.floor(q / T), u = q - n * T, qual = sorte(n, id + 3) < 0.6 ? manias[Math.floor(sorte(n + 0.5, id) * manias.length)] : "", D = 3.6, v = sm(u / 0.5) * sm((D - u) / 0.5) * par, z = sin(t * 15);
      if (v > 0) {
        if (qual === "coca") (b.L = mix(b.L, [-0.42 + 0.06 * z, 0.35, -0.12, -1.55 + 0.12 * z, 0.1], v)), (b.h[0] += 0.2 * v), (b.f[1] += 0.06 * v), (hr -= 0.12 * v);
        else if (qual === "nuca") (b.L = mix(b.L, [-2.35, 0, 0.55, -2.15 + 0.14 * z, 0.3], v)), (b.h[0] += 0.24 * v), (hr -= 0.2 * v), (b.r += 0.08 * v);
        else if (qual === "estala") { const e = sm((u - 0.4) / 0.3) - 2 * sm((u - 1.7) / 0.14) + sm((u - 2.7) / 0.5); (hr += 0.55 * e * v), (b.h[1] += 0.3 * e * v), (b.r -= 0.1 * e * v); }
        else if (qual === "ombro") { const e = sin(u * 5) * v; (b.r += 0.12 * e), (b.L[2] += 0.25 * abs(e)), (b.f[1] -= 0.14 * v), (b.h[0] -= 0.1 * v), (b.L[0] += 0.3 * e); }
        else if (qual === "peito") { const e = sin(u * 17) * sm((u - 0.6) / 0.2) * sm((D - 0.8 - u) / 0.2); (b.f = mix(b.f, [-0.25, -0.3], v)), (b.L = mix(b.L, [-0.75 + 0.35 * e, 0.4, 0.05, -1.85 - 0.3 * e, 0], v)), (b.R = mix(b.R, [-0.75 - 0.35 * e, 0.4, 0.05, -1.85 + 0.3 * e, 0], v)), (b.h[0] -= 0.35 * v); }
        else if (qual === "fareja") (b.f[0] += 0.3 * v), (b.f[1] += 0.3 * v), (b.n[0] += 0.2 * v), (b.h[0] += (0.05 + 0.06 * sin(t * 11)) * v), (b.h[1] += 0.4 * sin(u * 2) * v), (joelho += 0.25 * v);
        else if (qual === "espia") (b.R = o.arma ? b.R : mix(b.R, [-1.75, 0.3, 0.35, -1.75, 0.5], v)), (b.f[1] += 0.14 * v), (b.n[1] += 0.5 * sin(u * 1.6) * v), (b.y[1] += 0.25 * sin(u * 1.6 - 0.3) * v), (py -= leg * 0.03 * v);
      }
    }
    // gorila: anda nos nós dos dedos; de pé só pra bater
    let nos = macaco && st !== "windup" && st !== "strike" && st !== "luta" ? 1 : 0;
    if (nos && manias.includes("peito") && b.f[1] < -0.12) nos = 0;
    if (nos) (b.f = [0.42 + 0.06 * cr, 0.36 + 0.03 * res * par + 0.08 * sin(w1) * cr]), (b.n[0] -= 0.34), (b.h[0] -= 0.34), (joelho += 0.18);
    // --------------------------------------------------- luta
    let co = b, amp = 0;
    const U = B[0].userData as { g?: number; st?: string };
    if (st === "windup" && U.st !== "windup") U.g = ((U.g ?? id) + 1) % lista.length;
    U.st = st;
    const [G0, G1, G2] = lista[(U.g ?? 0) % lista.length], esc = (q: Corpo): Corpo => (o.escudo ? { ...q, L: q === G2 ? [-0.15, 0, 0.45, -1.05, 0] : [-0.95, 0, 0.02, -1.0, 0] } : q);
    if (st === "windup") { // recolhe, carrega o peso atrás e treme no fim
      const v = sm(k * 1.12), tre = k > 0.5 ? sin(t * 43) * 0.018 * k : 0; co = junta(b, esc(G0), v), (co.r += tre), (co.f[1] -= abs(tre)), (cai += 0.4 * v), (vai -= 0.3 * v), (amp = v), (joelho += 0.12 * v);
    } else if (st === "strike") { // o corpo inteiro vai junto e passa do ponto
      const v = solta(k * ANT * 1.15), q = v < 0.4 ? v / 0.4 : (v - 0.4) / 0.6; co = G1 ? (v < 0.4 ? junta(esc(G0), esc(G1), q) : junta(esc(G1), esc(G2), q)) : junta(esc(G0), esc(G2), v), (cai -= 0.35 * v), (vai += 0.55 * v), (amp = 1), (joelho += 0.12);
      // a pancada: afunda e volta um dedo
      const z = max(0, k - 0.45) / 0.55; co.f[1] += 0.08 * sin(z * PI), co.p[1] -= 0.06 * sin(z * PI);
    } else if (st === "recover") { const v = 1 - sm((seg - 0.08) / (0.42 * Math.sqrt(pe))), z = Math.exp(-seg * 6) * cos(seg * 15); co = junta(b, esc(G2), v), (co.f[1] += 0.07 * z), (co.p[1] -= 0.05 * z), (amp = v); }
    else if (st === "luta") (co.f[1] += 0.04), (joelho += 0.1), (co.p[1] -= 0.03);
    if (st === "hit") { const v = (1 - k) ** 1.5 * (0.5 + 0.5 / pe); (co.f[0] -= 0.2 * v), (co.f[1] -= 0.32 * v), (co.y[0] += 0.2 * l * v), (co.y[1] += 0.3 * l * v), (co.r += 0.14 * l * v), (co.n[0] -= 0.25 * v), (co.h[0] -= 0.25 * v), (hr -= 0.35 * l * v), (co.L[2] += 0.75 * v), (co.R[2] += 0.55 * v), (co.L[3] -= 0.5 * v), (co.R[0] -= 0.3 * v), (co.p[2] -= 0.16 * v), (co.p[1] -= 0.12 * v), (co.pe[l > 0 ? 0 : 1] -= 0.3 * v), (cai -= 0.9 * v); }
    const orelhas = () => { if (!o.orelha) return; const a = tri + max(0, 1 - ((t + id) % 3.7) / 0.28) * sin((((t + id) % 3.7) / 0.28) * PI), e = max(0, 1 - ((t + id * 2 + 1.4) % 4.9) / 0.28); E(B[11], 0, -vai - a * 0.4, cai + a * 0.3), E(B[12], 0, vai + e * 0.4, -cai - e * 0.3); };
    // --------------------------------------------------- queda
    const cab = B[2], c0 = (cab.userData.c0 ??= cab.position.clone()) as THREE.Vector3;
    if (st !== "dead" && o.desmonta) cab.position.copy(c0);
    if (st === "dead") {
      const z = (seg * 1.05) / Math.sqrt(pe), quica = (de: number, f = 10, a = 7) => (z > de ? abs(sin((z - de) * f)) * Math.exp(-(z - de) * a) : 0), punho = o.arma ? 1.35 : 0.35;
      if (o.desmonta) { // sem músculo pra segurar: desaba no lugar, um pedaço por vez, e a cabeça se solta e sai rolando
        const d1 = sm(z / 0.34), d2 = sm((z - 0.16) / 0.34), d3 = sm((z - 0.42) / 0.4), qu = quica(0.36) * 0.06 * leg, ch = leg * 0.2 + A.D * 0.25, bl = o.arma ? 1 : 0.2; // o de pedra desce reto: braço pesado de um lado só virava o monte
        root.position.set(0, (ch - leg) * d1 * d1 + qu, 0), root.rotation.set(0, 0.3 * l * d2, 0);
        E(B[0], -0.25 * d1, 0, 0.12 * l * d2 * bl), E(B[1], 0.35 * d2 + 0.55 * d3 * lerp(0.5, 1, bl), 0.3 * l * d3 * bl, 0.2 * l * d3 * bl), E(B[J.peito], 0.45 * d2 + 0.5 * d3 * lerp(0.3, 1, bl), 0.25 * l * d3 * bl, 0.25 * l * d3 * bl), E(B[J.pescoco], 0.4 * d2, 0, 0);
        P.forEach((w, i) => { const e = sm((z - 0.03 * i) / 0.32); E(B[w.u], -1.35 * e - (i ? 0.1 : 0.25) * d2, 0, w.s * (0.3 * e + 0.45 * d2)), E(B[w.l], (2.3 + (i ? 0.2 : -0.5) * d2) * e), E(B[J["pe" + i]], 0.5 * e); });
        // sem arma, o braço procura o chão: do ombro até onde a mão encosta
        const t1 = 0.35 * d2 + 0.55 * d3 * lerp(0.5, 1, bl) - 0.25 * d1, t2 = t1 + 0.45 * d2 + 0.5 * d3 * lerp(0.3, 1, bl); let [oy, oz] = gira(A.sh, 0, A.peito[1], A.peito[2], t2 - t1); [oy, oz] = gira(oy, oz, leg, 0, t1);
        const cp = EB[0].lu + EB[0].ll, acha = -Math.acos(max(-0.2, min(1, (oy + root.position.y - A.mao * 1.1) / cp))) - t2;
        A.bracos.forEach((a, i) => { const e = sm((z - 0.1 - 0.08 * i) / 0.4); if (!o.arma) { E(B[a.u], acha * e, 0, a.s * (0.15 + 0.2 * e)), E(B[a.l], -0.12 * e), E(B[J["mao" + i]], 0.3 * e); return; } E(B[a.u], -0.7 * e - 0.5 * d3, 0, a.s * (0.25 + lerp(0.35, 0.75, bl) * e)), E(B[a.l], -0.35 - 0.5 * e), E(B[J["mao" + i]], punho * e - 0.3 * quica(0.5)); });
        // a cabeça: pula do pescoço, quica duas vezes e rola até parar de lado
        const v = max(0, z - 0.2), rola = 1 - Math.exp(-v * 2.6), alto = A.cab[1] + leg * 0.06, r = A.W * 0.45, cai2 = v < 0.42 ? alto + v * 0.9 * leg - ((alto + 0.38 * leg - r) / 0.1764) * v * v : r + abs(sin((v - 0.42) * 8.5)) * Math.exp(-(v - 0.42) * 4.5) * leg * 0.35;
        if (v > 0 && root.parent) {
          const pai = cab.parent!; pai.updateWorldMatrix(true, false);
          const k0 = sm(v / 0.12), alvo = new THREE.Vector3(l * A.H * 0.55 * rola, max(r, cai2), A.cab[2] + A.H * 1.25 * rola).applyMatrix4(root.parent.matrixWorld);
          pai.worldToLocal(alvo), cab.position.lerpVectors(c0, alvo, k0);
          const qr = new THREE.Quaternion().setFromEuler(new THREE.Euler(rola * 6.9, 0.5 * l * rola, 1.1 * l * rola)), qp = pai.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(root.parent.getWorldQuaternion(new THREE.Quaternion())).multiply(qr);
          cab.quaternion.slerpQuaternions(new THREE.Quaternion(), qp, k0);
        } else cab.position.copy(c0), E(cab, -0.3 * d1, 0, 0);
        return;
      }
      // o joelho cede, o corpo desce, roda e cai. Três jeitos: de costas, de cara, ou primeiro de joelhos e só depois de lado
      const jeito = macaco ? id % 2 ? 0 : 2 : id % 3, aj = jeito === 2 ? 1 : 0, cara = jeito === 0 ? -1 : 1, q0 = aj ? 0.72 : 0.16, j = sm(z / 0.24), q = sm((z - q0) / 0.36) ** 1.4, qu = quica(q0 + 0.36), fim = sm((z - q0 - 0.2) / 0.42), tr2 = z > q0 + 0.8 && z < q0 + 1.35 ? sin((z - q0 - 0.8) * 32) * (q0 + 1.35 - z) * 0.3 : 0;
      const bam = aj * j * (1 - q), lado = aj ? 0.5 * l : 0;
      root.position.set(-lado * A.W * q, -leg * (0.45 + 0.05 * aj) * j * (1 - q) + (A.D * (cara > 0 ? 0.95 : 0.85) + qu * 0.06) * q + 0.02 * leg * quica(0.22, 12, 8) * aj, -0.12 * leg * j - cara * 0.06 * q), root.rotation.set((1.5 * q - qu * 0.1) * cara, 0, 0.14 * q * l + lado * q);
      E(B[0], 0, 0, 0), E(B[1], -0.24 * j * (1 - q) * (1 - aj) + (0.22 + 0.05 * sin(z * 9)) * bam + 0.06 * q * -cara, 0.16 * q * l, 0.1 * l * bam), E(B[J.peito], -0.2 * j * (1 - q) * (1 - aj) + 0.3 * bam + 0.1 * q * -cara, 0.14 * q * l, 0.08 * l * bam);
      E(B[J.pescoco], -0.25 * j * (1 - fim) * (1 - aj) + 0.3 * bam + 0.12 * fim * -cara, 0.3 * fim * l, 0), E(B[2], -0.3 * j * (1 - fim) * (1 - aj) + 0.35 * bam - 0.12 * fim * cara, 0.45 * fim * l, 0.15 * fim);
      A.bracos.forEach((a, i) => {
        const e = sm((z - q0 + 0.06 - i * 0.05) / 0.5), y = i ? 0.65 : 1, sus = aj ? -0.25 : -1.5; // de cara: um braço à frente da cabeça; de costas: abertos no chão
        E(B[a.u], sus * j * (1 - e) + (cara > 0 ? -2.3 * y : 0.36) * e, 0, a.s * ((aj ? 0.2 : 0.5) * j * (1 - e) + (cara > 0 ? 0.45 : 0.75 + 0.35 * y) * e)), E(B[a.l], (aj ? -0.3 : -0.7) * (1 - e) - (cara > 0 ? 0.35 + 0.3 * i : 0.12) * e), E(B[J["mao" + i]], (cara > 0 ? 0.2 : i && o.arma ? punho : 0.3) * e - 0.35 * qu);
      });
      P.forEach((w, i) => { const e = sm((z - q0 + 0.04 - i * 0.04) / 0.42), d = i ? 0.5 : 0.15; E(B[w.u], (aj ? 0.05 : -0.95) * j * (1 - e) - (cara > 0 ? -0.1 * d : 0.6 * d - 0.12) * e + (i ? tr2 : 0), 0, w.s * (0.2 * e + 0.12 * bam)), E(B[w.l], (aj ? 1.5 : 1.4) * j * (1 - e) + d * e), E(B[J["pe" + i]], (aj ? 0.9 : 0) * j * (1 - e) + 0.35 * e); });
      cai = 0.55 * (1 - fim) - 0.5 * fim, vai = -0.4 * q; orelhas(); return;
    }
    // --------------------------------------------------- escreve nos ossos
    px += co.p[0] * leg, py += co.p[1] * leg - joelho * leg * 0.35, pz += co.p[2] * leg;
    root.position.set(px, py, pz), root.rotation.set(0, 0, 0);
    const par2 = 1 - 0.6 * amp; ry *= par2, rz *= par2;
    // quem dobra a coluna pra frente joga o quadril pra trás
    const [f1, f2] = [co.f[0] * lerp(1, g, 0.5), co.f[1] * lerp(1, g, 0.5)], bac = (f1 + f2) * 0.22;
    rx += bac, root.position.z -= bac * leg * 0.5;
    E(B[0], rx, ry, rz), E(B[1], f1, co.y[0], -rz * 0.6 + co.r * 0.4), E(B[J.peito], f2, co.y[1], -rz * 0.4 + co.r * 0.6);
    const tronco = rx + f1 + f2, giro = ry + co.y[0] + co.y[1];
    // a cabeça continua olhando pra frente, com o tronco pra onde for
    E(B[J.pescoco], co.n[0] - tronco * 0.4, co.n[1] - (amp ? 0 : giro * 0.35), -co.r * 0.4), E(B[2], co.h[0] - tronco * 0.34, co.h[1] - (amp ? 0 : giro * 0.35), hr - co.r * 0.3);
    A.bracos.forEach((a, i) => {
      const q = a.s > 0 ? co.L : co.R;
      if (nos && !(o.arma && a.s < 0)) {
        // punho no chão: mesma conta da perna, com o cotovelo pra trás
        let f = c + (a.s > 0 ? 0.55 : 0.05); f -= Math.floor(f);
        const u = f < be ? [S * (0.5 - f / be), 0] : (() => { const v = (f - be) / (1 - be), e = v * v * (3 - 2 * v); return [S * (-0.5 + e), h * 1.2 * sin(PI * v)]; })();
        let [y, z] = gira(a.a[1], a.a[2], A.peito[1], A.peito[2], f2); [y, z] = gira(y, z, leg + A.H * 0.15, 0, f1), ([y, z] = gira(y, z, leg, 0, rx));
        const [au, al] = alcanca(EB[i], y + py, z + root.position.z, A.mao * 1.35 + u[1] * mov, A.H * 0.95 + u[0] * mov + (a.s > 0 ? 0.04 : -0.03) * par, -1);
        E(B[a.u], au - tronco, 0, a.s * 0.02), E(B[a.l], al - au), E(B[J["mao" + i]], -al * 0.6 + 0.25); return;
      }
      let [sx, , , el, wx] = q;
      if (amp || run > 0.3) {
        // nem a mão nem a arma entram no chão
        let [y, z] = gira(a.a[1], a.a[2], A.peito[1], A.peito[2], f2); [y, z] = gira(y, z, leg + A.H * 0.15, 0, f1), ([y, z] = gira(y, z, leg, 0, rx));
        const ca = cos(min(1.5, abs(q[2]))), e = EB[i], mao = (x: number) => y + py + (e.lu * cos(e.au + tronco + x) + e.ll * cos(e.al + tronco + x + el)) * ca;
        for (let n = 0; n < 10 && mao(sx) < A.mao * 1.2; n++) sx -= 0.09;
        if (o.arma && a.s < 0) { const lim = Math.asin(min(1, max(0, mao(sx) - 0.04) / (A.H * 0.95))), W = tronco + sx + el + wx; if (W > lim && W < 2) wx -= (W - lim) * ca; }
      }
      E(B[a.u], sx, -a.s * q[1], a.s * q[2]), E(B[a.l], el), E(B[J["mao" + i]], wx);
    });
    const qz = root.position.z, ab = -px / leg - rz;
    P.forEach((q, i) => {
      const f = pes[i], pt = f[2], hy = q.hip[1] + q.hip[0] * sin(rz) + py, hz = q.hip[2] - q.hip[0] * sin(ry) + qz;
      const alvo = q.an[2] + f[0] + co.pe[i] * leg, [au, al] = alcanca(EL[i], hy, hz, q.an[1] + f[1] + sin(max(0, pt)) * rp * 1.5, alvo + (1 - cos(max(0, pt))) * rp, 1);
      // pé de trás na passada do golpe levanta o calcanhar
      const cal = amp && co.pe[i] < -0.12 ? min(0.7, -co.pe[i] * 1.6) * amp : 0;
      E(B[q.u], au - rx, -ry * 0.6, ab + q.s * 0.03 * par), E(B[q.l], al - au), E(B[J["pe" + i]], max(-0.9, min(1, pt + cal - al)));
    });
    orelhas();
  } };
}

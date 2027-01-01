import * as THREE from "three";
import { ANIM_BONES, BONE_IDX, type Clip, type V3 } from "./anim";
import type { HandPose } from "./articulation";
import { PARES, WEAPON_INFO, type WeaponId } from "./rig";

// Coreógrafo: um golpe é descrito como se dirige um dublê — por onde passa a mão da arma, pra onde a lâmina
// aponta, onde o peso está e onde cada pé pisa. Daqui sai o corpo inteiro, 40 poses por segundo: os pés ficam
// presos no chão enquanto não dão um passo, o cotovelo e o joelho são resolvidos, e o fio corta pro lado em
// que a arma anda. Medidas em metros a partir do meio dos pés (x = esquerda dele, y = altura, z = frente),
// ângulos em graus. As mãos e a lâmina andam junto com o quadril (x, z, h).

export type Pe = [number, number, number?, number?]; // x, z, giro, altura
export interface Passo {
  t: number;
  h?: number; // sobe ou desce o quadril
  x?: number;
  z?: number;
  giro?: number; // corpo inteiro rodando (pés juntos)
  vira?: number; // cambalhota: o corpo inteiro roda em volta do quadril (negativo = pra trás)
  q?: V3; // quadril: inclina, vira, tomba
  c?: V3; // tronco: idem, por cima do quadril
  o?: [number, number]; // olhar: vira, baixa
  R?: V3; // punho direito
  L?: V3;
  b?: V3; // direção da arma da mão direita
  bL?: V3; // direção da arma da mão esquerda (arco, segundo machado)
  cR?: V3; // pra onde o cotovelo aponta
  cL?: V3;
  pR?: V3; // mão livre: pra onde a palma olha
  pL?: V3;
  dR?: V3; // mão livre: pra onde os dedos apontam
  dL?: V3;
  sh?: V3; // escudo: pra onde a face olha
  g?: number; // mão esquerda no cabo (0 solta · 1 segura)
  corda?: number; // arco: 1 = corda e flecha na mão direita
  e?: Pe; // pé esquerdo
  d?: Pe; // pé direito
  // seco: chega com tudo e trava (pancada) · pausa: para um instante · nada: passa direto, sem parar
  w?: "seco" | "pausa";
  seg?: boolean; // segura tudo como estava no passo anterior
}
export interface Coreo {
  dur: number;
  passos: Passo[];
  solta?: boolean; // não começa nem termina em guarda
  loop?: boolean;
  nua?: boolean; // de mãos vazias: ignora a guarda da arma
  mL?: HandPose; // dedos da mão livre
  mR?: HandPose;
  crava?: boolean; // a lâmina entra na terra (sem isso ela para no chão)
}

const HZ = 40, DEG = Math.PI / 180;
const { min, max, abs, sin, cos, PI } = Math;
const v3 = (a: ArrayLike<number>) => new THREE.Vector3(a[0], a[1], a[2]);
const Q = () => new THREE.Quaternion();
const I = Q(), AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0), AZ = new THREE.Vector3(0, 0, 1), DOWN = new THREE.Vector3(0, -1, 0);
const eul = (a: ArrayLike<number>, k = 1) => Q().setFromEuler(new THREE.Euler(a[0] * k * DEG, a[1] * k * DEG, a[2] * k * DEG, "YXZ"));
const smooth = (u: number) => u * u * (3 - 2 * u);

// ------------------------------------------------------------------ guarda de cada arma
const DOIS_PES: Pick<Passo, "e" | "d"> = { e: [0.15, 0.19, 10], d: [-0.17, -0.19, -34] };
export const GUARDA: Record<WeaponId, Omit<Passo, "t">> = {
  greatsword: { h: -0.075, q: [2, -14, 0], c: [7, 4, 0], o: [2, 3], R: [-0.07, 0.95, 0.33], b: [0.16, 0.78, 0.6], g: 1, ...DOIS_PES },
  katana: { h: -0.1, q: [3, -26, 0], c: [6, 2, 0], o: [2, 3], R: [-0.2, 1.08, 0.24], b: [-0.12, 0.93, -0.3], cR: [-1, -0.45, -0.1], g: 1, e: [0.15, 0.25, 8], d: [-0.17, -0.24, -48] },
  axe: { h: -0.085, q: [3, -16, 0], c: [9, 2, 0], o: [2, 3], R: [-0.2, 0.93, 0.27], b: [0.5, 0.8, 0.28], g: 1, e: [0.18, 0.18, 14], d: [-0.2, -0.18, -36] },
  axes: { h: -0.11, q: [4, -10, 0], c: [12, 2, 0], o: [1, 2], R: [-0.33, 0.95, 0.24], b: [0.12, 0.62, 0.7], L: [0.33, 0.99, 0.28], bL: [-0.12, 0.66, 0.66], g: 0, e: [0.18, 0.18, 14], d: [-0.2, -0.18, -30] },
  sword: { h: -0.07, q: [2, -20, 0], c: [5, 4, 0], o: [1, 3], R: [-0.31, 0.96, 0.18], b: [0.12, 0.62, 0.72], L: [0.17, 1.0, 0.32], sh: [0.22, 0.05, 1], cL: [1, -0.7, 0], g: 0, ...DOIS_PES },
  mace: { h: -0.07, q: [2, -20, 0], c: [5, 4, 0], o: [1, 3], R: [-0.32, 1.0, 0.14], b: [0.05, 0.95, 0.12], L: [0.17, 1.0, 0.32], sh: [0.22, 0.05, 1], cL: [1, -0.7, 0], g: 0, ...DOIS_PES },
  bow: { h: -0.055, q: [1, -24, 0], c: [4, 2, 0], o: [2, 3], L: [0.27, 0.93, 0.27], bL: [-0.4, 0.9, 0.12], R: [-0.16, 0.92, 0.25], pR: [0.6, 0, -0.3], g: 0, e: [0.13, 0.17, 6], d: [-0.15, -0.17, -48] },
  crossbow: { h: -0.07, q: [2, -18, 0], c: [7, 2, 0], o: [2, 4], R: [-0.17, 0.97, 0.2], b: [0.3, -0.16, 0.94], cR: [-1, -0.5, -0.3], g: 1, e: [0.13, 0.18, 6], d: [-0.15, -0.17, -42] },
  staff: { h: -0.045, q: [0, -16, 0], c: [4, 6, 0], o: [2, 3], R: [-0.27, 1.0, 0.26], b: [0.06, 1, 0.1], L: [0.27, 0.92, 0.24], pL: [-0.3, -1, 0.2], dL: [0, -0.1, 1], g: 0, e: [0.12, 0.13, 8], d: [-0.14, -0.13, -32] },
  wand: { h: -0.05, q: [1, -18, 0], c: [4, 8, 0], o: [2, 3], R: [-0.29, 0.98, 0.24], b: [0.12, 0.55, 0.82], L: [0.25, 1.0, 0.29], pL: [0, 1, 0.1], dL: [0.2, 0.1, 1], g: 0, e: [0.12, 0.14, 8], d: [-0.14, -0.14, -32] },
  crozier: { h: -0.03, q: [0, -14, 0], c: [2, 6, 0], o: [2, 1], R: [-0.28, 1.04, 0.26], b: [0.04, 1, 0.06], L: [0.2, 1.06, 0.3], pL: [-0.4, 0.8, 0.2], dL: [-0.2, 0.3, 1], g: 0, e: [0.11, 0.1, 8], d: [-0.13, -0.11, -28] },
  bell: { h: -0.04, q: [1, -16, 0], c: [4, 6, 0], o: [2, 5], R: [-0.31, 1.12, 0.28], b: [-0.12, -0.5, 0.85], cR: [-1, -0.5, -0.1], L: [0.24, 1.0, 0.32], pL: [0, 1, 0], dL: [0.1, 0.1, 1], g: 0, e: [0.11, 0.12, 8], d: [-0.13, -0.12, -30] },
  lute: { h: -0.045, q: [1, -14, 0], c: [4, 8, 0], o: [2, 3], L: [0.36, 1.13, 0.34], bL: [0.86, 0.46, 0.1], cL: [1, -0.7, -0.2], R: [-0.11, 1.0, 0.36], pR: [0.15, 0, -1], dR: [0.85, -0.45, 0.1], cR: [-1, -0.5, -0.1], g: 0, e: [0.12, 0.13, 8], d: [-0.14, -0.13, -30] },
  daggers: { h: -0.13, q: [5, -16, 0], c: [11, -2, 0], o: [3, 2], R: [-0.3, 0.98, 0.26], b: [0.12, 0.4, 0.9], L: [0.3, 1.02, 0.34], bL: [-0.06, 0.62, 0.78], g: 0, e: [0.17, 0.2, 14], d: [-0.19, -0.2, -32] },
  longsword: { h: -0.075, q: [2, -20, 0], c: [6, 4, 0], o: [1, 3], R: [-0.3, 0.98, 0.22], b: [0.18, 0.7, 0.68], L: [0.2, 1.02, 0.3], sh: [0.3, 0.05, 1], cL: [1, -0.7, 0], g: 0, ...DOIS_PES },
  warhammer: { h: -0.08, q: [2, -16, 0], c: [8, 4, 0], o: [2, 3], R: [-0.12, 0.96, 0.31], b: [0.3, 0.86, 0.36], g: 1, ...DOIS_PES },
  shortsword: { h: -0.12, q: [5, -22, 0], c: [10, -2, 0], o: [3, 2], R: [-0.3, 1.0, 0.24], b: [0.12, 0.42, 0.9], L: [0.24, 1.06, 0.38], bL: [-0.12, 0.72, 0.68], g: 0, e: [0.17, 0.2, 14], d: [-0.19, -0.2, -34] },
  halberd: { h: -0.075, q: [2, -24, 0], c: [6, 2, 0], o: [2, 3], R: [-0.16, 1.0, 0.3], b: [0.3, 0.6, 0.74], g: 1, e: [0.16, 0.22, 10], d: [-0.18, -0.22, -44] },
  twinswords: { h: -0.1, q: [4, -14, 0], c: [9, 2, 0], o: [1, 2], R: [-0.32, 0.97, 0.22], b: [0.16, 0.6, 0.78], L: [0.31, 1.03, 0.3], bL: [-0.26, 0.78, 0.56], g: 0, e: [0.17, 0.2, 12], d: [-0.19, -0.2, -34] },
  flail: { h: -0.08, q: [2, -18, 0], c: [7, 4, 0], o: [2, 3], R: [-0.16, 1.02, 0.3], b: [0.22, 0.84, 0.48], g: 1, ...DOIS_PES },
  handbows: { h: -0.075, q: [2, -10, 0], c: [7, 2, 0], o: [2, 3], R: [-0.24, 1.04, 0.32], b: [0.1, 0.1, 0.99], cR: [-1, -0.6, -0.2], L: [0.24, 1.0, 0.36], bL: [-0.1, 0.06, 0.99], cL: [1, -0.6, -0.2], g: 0, e: [0.14, 0.18, 8], d: [-0.16, -0.17, -38] },
  club: { h: -0.1, q: [3, -14, 0], c: [11, 2, 0], o: [2, 3], R: [-0.18, 0.92, 0.28], b: [0.42, 0.82, 0.16], g: 1, e: [0.19, 0.18, 14], d: [-0.21, -0.18, -36] },
  scythe: { h: -0.055, q: [1, -20, 0], c: [5, 6, 0], o: [2, 3], R: [-0.18, 1.02, 0.3], b: [-0.18, 0.94, 0.26], g: 1, e: [0.13, 0.16, 8], d: [-0.15, -0.15, -36] },
  scepter: { h: -0.04, q: [0, -14, 0], c: [3, 6, 0], o: [2, 1], R: [-0.27, 1.06, 0.3], b: [0.04, 0.9, 0.42], L: [0.22, 1.08, 0.3], pL: [-0.4, 0.8, 0.2], dL: [-0.2, 0.3, 1], g: 0, e: [0.12, 0.16, 8], d: [-0.15, -0.14, -36] },
  banner: { h: -0.035, q: [0, -14, 0], c: [2, 6, 0], o: [2, 0], R: [-0.27, 1.08, 0.27], b: [0.03, 1, 0.05], L: [0.2, 1.06, 0.3], pL: [-0.4, 0.8, 0.2], dL: [-0.2, 0.3, 1], g: 0, e: [0.12, 0.1, 8], d: [-0.14, -0.11, -28] },
  maracas: { h: -0.07, q: [2, -8, 0], c: [7, 2, 0], o: [1, 2], R: [-0.3, 1.1, 0.28], b: [0.16, 0.86, 0.46], L: [0.3, 1.02, 0.34], bL: [-0.16, 0.72, 0.66], g: 0, e: [0.14, 0.14, 12], d: [-0.16, -0.13, -28] },
  claws: { h: -0.14, q: [6, -14, 0], c: [13, -2, 0], o: [3, 2], R: [-0.32, 1.0, 0.28], b: [0.1, 0.62, 0.78], L: [0.31, 1.06, 0.36], bL: [0.0, 0.72, 0.68], g: 0, e: [0.18, 0.2, 14], d: [-0.2, -0.2, -32] },
  flute: { h: -0.045, q: [1, -14, 0], c: [4, 4, 0], o: [2, 3], R: [-0.1, 1.08, 0.33], b: [0.28, 0.12, 0.9], cR: [-1, -0.75, 0], cL: [1, -0.8, 0], g: 1, e: [0.12, 0.14, 8], d: [-0.14, -0.14, -30] },
};
const BASE: Omit<Passo, "t"> = { h: 0, x: 0, z: 0, giro: 0, vira: 0, corda: 0, q: [0, 0, 0], c: [0, 0, 0], o: [0, 0], cR: [-0.62, -1, -0.28], cL: [0.62, -1, -0.28], e: [0.12, 0.02, 6, 0], d: [-0.12, -0.02, -6, 0], R: [-0.3, 0.9, 0.12], L: [0.3, 0.9, 0.12], g: 0 };
const SIGNED = new Set<WeaponId>(["axe", "axes", "katana", "halberd", "scythe"]); // um gume só: o fio tem lado

// ------------------------------------------------------------------ curvas
interface Pt { t: number; v: number[]; w?: Passo["w"] }
// curva que passa por todos os pontos sem inventar volta: onde o valor vira, vira no ponto marcado
function curva(pts: Pt[]) {
  const n = pts.length, dim = pts[0].v.length, sl = (k: number, i: number) => (pts[k + 1].v[i] - pts[k].v[i]) / (pts[k + 1].t - pts[k].t);
  const IN: number[][] = [], OUT: number[][] = [];
  for (let k = 0; k < n; k++) {
    const a: number[] = [], b: number[] = [], w = pts[k].w;
    for (let i = 0; i < dim; i++) {
      const s0 = k ? sl(k - 1, i) : 0, s1 = k < n - 1 ? sl(k, i) : 0;
      if (w === "seco") a.push(s0 * 1.75), b.push(0);
      else if (w === "pausa" || !k || k === n - 1 || s0 * s1 <= 0) a.push(0), b.push(0);
      else {
        const h0 = pts[k].t - pts[k - 1].t, h1 = pts[k + 1].t - pts[k].t, m = (s0 * h1 + s1 * h0) / (h0 + h1), top = 3 * min(abs(s0), abs(s1));
        const q = Math.sign(m) * min(abs(m), top);
        a.push(q), b.push(q);
      }
    }
    IN.push(a), OUT.push(b);
  }
  return (t: number): number[] => {
    if (t <= pts[0].t || n === 1) return pts[0].v;
    if (t >= pts[n - 1].t) return pts[n - 1].v;
    let k = 0;
    while (pts[k + 1].t < t) k++;
    const h = pts[k + 1].t - pts[k].t, u = (t - pts[k].t) / h, u2 = u * u, u3 = u2 * u;
    return pts[k].v.map((p, i) => (2 * u3 - 3 * u2 + 1) * p + (u3 - 2 * u2 + u) * h * OUT[k][i] + (3 * u2 - 2 * u3) * pts[k + 1].v[i] + (u3 - u2) * h * IN[k + 1][i]);
  };
}
// direções andam pelo arco, na mesma curva de tempo
function arco(pts: Pt[]) {
  const f = curva(pts);
  return (t: number) => v3(f(t)).normalize();
}
// pé: preso até a hora do passo; no passo, sobe e desce
function pisada(pts: Pt[]) {
  return (t: number): number[] => {
    if (t <= pts[0].t) return pts[0].v;
    if (t >= pts[pts.length - 1].t) return pts[pts.length - 1].v;
    let k = 0;
    while (pts[k + 1].t < t) k++;
    const a = pts[k].v, b = pts[k + 1].v, u = smooth((t - pts[k].t) / (pts[k + 1].t - pts[k].t)), far = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u + (far > 0.03 ? sin(u * PI) * min(0.13, 0.03 + far * 0.26) : 0)];
  };
}

// ------------------------------------------------------------------ ossos
const SPINE = 0.084, UP = 0.244, LOW = 0.23, LEG = 0.316, HIP_Y = 0.752;
interface Quadro { q: THREE.Quaternion[]; h: number; x: number; z: number; r: number; rl: number; g: number; giro: number; vira: number; corda: number }
// o que o braço fez na pose anterior: cotovelo e torção mudam aos poucos, nunca num quadro só
interface Memo { perp?: THREE.Vector3; tw?: number; y?: THREE.Vector3; mao?: THREE.Quaternion }
interface Mao { p: THREE.Vector3; q: THREE.Quaternion }
// 2 ossos: devolve o cotovelo (ou joelho) e o alvo possível
function dobra(S: THREE.Vector3, T: THREE.Vector3, a: number, b: number, pole: THREE.Vector3) {
  const n = T.clone().sub(S), d = min(max(n.length(), abs(a - b) + 0.06), a + b - 0.004);
  n.normalize();
  const c = min(1, max(-1, (a * a + d * d - b * b) / (2 * a * d))), s = Math.sqrt(1 - c * c);
  const perp = pole.clone().addScaledVector(n, -pole.dot(n));
  if (perp.lengthSq() < 1e-5) perp.set(0, -1, 0.01).addScaledVector(n, n.y);
  perp.normalize();
  return { m: S.clone().addScaledVector(n, a * c).addScaledVector(perp, a * s), t: S.clone().addScaledVector(n, d), perp };
}
const basis = (x: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3) => Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
// Y = contra o osso, Z = `z` acertado
function osso(dir: THREE.Vector3, z: THREE.Vector3) {
  const y = dir.clone().negate(), zz = z.clone().addScaledVector(y, -z.dot(y)).normalize();
  return basis(new THREE.Vector3().crossVectors(y, zz), y, zz);
}

export function coreografar(name: string, c: Coreo, w: WeaponId): Clip {
  const guard: Passo = { ...BASE, ...(!c.nua && GUARDA[w]), t: 0 }, first = { ...guard, ...c.passos[0], t: 0 };
  const list: Passo[] = c.passos[0].t === 0 ? [first, ...c.passos.slice(1)] : [guard, ...c.passos];
  const last = list[list.length - 1];
  if (c.loop) list.push({ ...first, t: c.dur });
  else if (!c.solta && last.t < c.dur - 0.01) list.push({ ...guard, giro: Math.round((last.giro ?? lastOf(list, "giro") ?? 0) / 360) * 360, vira: Math.round(((lastOf(list, "vira") as number) ?? 0) / 360) * 360, t: c.dur, w: undefined });
  const twin = PARES.has(w);
  const seen: Record<string, unknown> = {};
  list.forEach((p, i) => {
    if (p.seg) list[i] = { ...(seen as object), w: "pausa", ...p } as Passo;
    const { t: _t, w: _w, seg: _s, ...rest } = list[i];
    Object.assign(seen, rest);
  });
  const has = (k: keyof Passo) => list.some((p) => p[k] !== undefined);
  // dois machados: sem ordem própria pra esquerda, ela bate junto com a direita
  if (twin && !c.passos.some((p) => p.L || p.bL)) for (const p of list) if (c.passos.some((q) => q.t === p.t)) {
    if (p.R) p.L = [p.R[0] + 0.34, p.R[1] + 0.02, p.R[2]];
    if (p.b) p.bL = p.b;
  }
  const pts = (k: keyof Passo): Pt[] => {
    const out: Pt[] = [];
    for (const p of list) {
      const v = p[k] as number | number[] | undefined;
      if (v === undefined) {
        // pausa e pancada seguram também o que não foi dito
        continue;
      }
      out.push({ t: p.t, v: typeof v === "number" ? [v] : (k === "e" || k === "d") ? [v[0], v[1], v[2] ?? 0, v[3] ?? 0] : k === "o" ? [v[0], v[1]] : v, w: p.w });
    }
    return out;
  };
  const sc = (k: keyof Passo) => { const f = curva(pts(k)); return (t: number) => f(t)[0]; }, ve = (k: keyof Passo) => curva(pts(k)), di = (k: keyof Passo) => (has(k) ? arco(pts(k)) : null);
  const fh = sc("h"), fx = sc("x"), fz = sc("z"), fg = sc("giro"), fv = sc("vira"), fq = ve("q"), fc = ve("c"), fo = ve("o"), fR = ve("R"), fL = ve("L"), fgr = sc("g");
  const fb = di("b"), fbL = di("bL"), fcR = di("cR")!, fcL = di("cL")!, fpR = di("pR"), fpL = di("pL"), fdR = di("dR"), fdL = di("dL"), fsh = di("sh");
  const fe = pisada(pts("e")), fd = pisada(pts("d"));
  const info = WEAPON_INFO[w], n = max(2, Math.ceil(c.dur * HZ)), out: Quadro[] = [], tips: THREE.Vector3[] = [], tipsL: THREE.Vector3[] = [], handQ: THREE.Quaternion[] = [], handLQ: THREE.Quaternion[] = [], bs: THREE.Vector3[] = [], bls: THREE.Vector3[] = [];
  const wrap = (t: number) => (c.loop ? ((t % c.dur) + c.dur) % c.dur : t);
  const mR: Memo = {}, mL: Memo = {};
  const drops: number[] = [];
  // 1º: quanto o quadril tem que descer pros dois pés alcançarem o chão
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * c.dur, th = wrap(t + 0.02);
    let drop = 0;
    const hq = Q().setFromAxisAngle(AY, fg(th) * DEG).multiply(eul(fq(th)));
    for (const s of [1, -1]) {
      const f = (s > 0 ? fe : fd)(t), J = new THREE.Vector3(0.12 * s, -0.05, 0).applyQuaternion(hq).add(new THREE.Vector3(fx(th), HIP_Y + fh(th), fz(th)));
      const A = pe(f, fg(th), fx(th), fz(th));
      for (let k = 0; k < 60 && J.distanceTo(calcanhar(A, J).p) > 0.627; k++) (J.y -= 0.008), (drop = max(drop, (k + 1) * 0.008));
    }
    drops.push(drop);
  }
  const dropAt = (i: number) => { let s = 0, k = 0; for (let j = -4; j <= 4; j++) { let m = 0; for (let l = -3; l <= 3; l++) m = max(m, drops[min(n, max(0, i + j + l))]); s += m; k++; } return s / k; };

  for (let i = 0; i <= n; i++) {
    const t = (i / n) * c.dur, th = wrap(c.solta ? t : t + 0.02), tc = wrap(t + 0.01), q = ANIM_BONES.map(() => Q());
    const set = (b: (typeof ANIM_BONES)[number], v: THREE.Quaternion) => q[BONE_IDX[b]].copy(v);
    const giro = fg(tc), h = fh(th) - dropAt(i), x = fx(th), z = fz(th), GQ = Q().setFromAxisAngle(AY, giro * DEG);
    const hq = GQ.clone().multiply(eul(fq(th))), hp = new THREE.Vector3(x, HIP_Y + h, z);
    set("hips", hq);
    // tronco: um terço na cintura, o resto no peito (que se divide em três)
    const tr = fc(tc), sp = eul(tr, 0.34), ch = eul(tr, 0.66), c3 = I.clone().slerp(ch, 1 / 3);
    set("spine", sp), set("chest", ch);
    const P = hp.clone(), R = hq.clone(), go = (q: THREE.Quaternion) => { P.add(new THREE.Vector3(0, SPINE, 0).applyQuaternion(R)); R.multiply(q); };
    go(sp), go(c3), go(c3), go(c3);
    // cabeça: olha pro alvo, não pro lado em que o peito virou
    const ol = fo(wrap(t + 0.03)), look = GQ.clone().multiply(eul([ol[1], ol[0], 0])), rel = R.clone().invert().multiply(look), e = new THREE.Euler().setFromQuaternion(rel, "YXZ");
    const lim = (a: number, m: number) => max(-m, min(m, a));
    const hx = lim(e.x, 0.7), hy = lim(e.y, 1.25), hz = lim(e.z, 0.4);
    set("neck", Q().setFromEuler(new THREE.Euler(hx * 0.4, hy * 0.35, hz * 0.4, "YXZ")));
    set("head", Q().setFromEuler(new THREE.Euler(hx * 0.6, hy * 0.65, hz * 0.6, "YXZ")));
    // mãos no espaço do corpo: andam com o quadril e rodam com ele
    const at = (v: ArrayLike<number>) => v3(v).applyQuaternion(GQ).add(new THREE.Vector3(x, h, z));
    const tR = at(fR(t)), b = fb ? fb(t).applyQuaternion(GQ) : null, gr = fgr(t);
    const right = braco(-1, P, R, tR, fcR(t).applyQuaternion(GQ), (F, f) => (b ? empunha(f, b, F, mR) : livre(f, F, fpR?.(t).applyQuaternion(GQ), fdR?.(t).applyQuaternion(GQ), -1)), mR);
    set("upperArmR", right.up), set("foreArmR", right.fore), set("handR", right.hand);
    const tL = at(fL(t));
    if (info.grip && gr > 0) {
      // a mão esquerda vai pro cabo (o ajuste fino é feito na hora, com a arma de verdade)
      const g = right.w.p.clone().add(new THREE.Vector3(info.grip[0], info.grip[1] - 0.02, info.grip[2]).applyQuaternion(right.w.q));
      tL.lerp(g, gr);
    }
    const bl = fbL ? fbL(t).applyQuaternion(GQ) : null, sh = fsh?.(t).applyQuaternion(GQ);
    const left = braco(1, P, R, tL, fcL(t).applyQuaternion(GQ), (F, f) => (bl ? empunha(f, bl, F, mL) : sh ? face(f, sh) : livre(f, F, fpL?.(t).applyQuaternion(GQ), fdL?.(t).applyQuaternion(GQ), 1)), mL);
    set("upperArmL", left.up), set("foreArmL", left.fore), set("handL", left.hand);
    // pernas
    for (const s of [1, -1]) {
      const L = s > 0 ? "L" : "R", f = (s > 0 ? fe : fd)(t), J = new THREE.Vector3(0.12 * s, -0.05, 0).applyQuaternion(hq).add(hp), A = calcanhar(pe(f, giro, x, z), J), yaw = A.yaw;
      const hipYaw = Math.atan2(2 * (hq.w * hq.y + hq.x * hq.z), 1 - 2 * (hq.y * hq.y + hq.x * hq.x)), dy = Math.atan2(sin(yaw - hipYaw), cos(yaw - hipYaw)), ky = hipYaw + dy * 0.62;
      const D = dobra(J, A.p, LEG, LEG, new THREE.Vector3(sin(ky), 0.12, cos(ky)));
      const u = D.m.clone().sub(J).normalize(), l = D.t.clone().sub(D.m).normalize();
      const tq = osso(u, D.perp), bend = Math.acos(min(1, max(-1, u.dot(l)))), sq = tq.clone().multiply(Q().setFromAxisAngle(AX, bend));
      const fq2 = Q().setFromAxisAngle(AY, yaw).multiply(Q().setFromAxisAngle(AX, A.pitch));
      set(`thigh${L}`, hq.clone().invert().multiply(tq)), set(`shin${L}`, Q().setFromAxisAngle(AX, bend)), set(`foot${L}`, sq.invert().multiply(fq2)), set(`toe${L}`, Q().setFromAxisAngle(AX, -A.pitch * 0.85));
    }
    out.push({ q, h, x, z, r: 0, rl: 0, g: gr, giro, vira: fv(t), corda: list.reduce((a, p) => (p.t <= t + 1e-3 && p.corda !== undefined ? p.corda : a), 0) });
    const L = info.tip[2] || 0.6;
    if (b) tips.push(right.w.p.clone().addScaledVector(b, L)), handQ.push(right.w.q), bs.push(b);
    if (bl && twin) tipsL.push(left.w.p.clone().addScaledVector(bl, L)), handLQ.push(left.w.q), bls.push(bl);
  }
  const vel: number[] = out.map(() => 0);
  // besta: os braços do arco ficam deitados
  const deita = (dirs: THREE.Vector3[], mao: THREE.Quaternion[], k: "r" | "rl") => dirs.forEach((b, i) => {
    const x = new THREE.Vector3(0, 1, 0).cross(b).applyQuaternion(mao[i].clone().invert());
    out[i][k] = Math.atan2(x.y, x.x);
    if (i) while (out[i][k] - out[i - 1][k] > PI) out[i][k] -= 2 * PI;
    if (i) while (out[i][k] - out[i - 1][k] < -PI) out[i][k] += 2 * PI;
  });
  if (w === "crossbow" || w === "handbows") deita(bs, handQ, "r");
  else if (b0(tips, n)) fio(tips, handQ, bs, SIGNED.has(w), c.dur / n, (i, r, v) => ((out[i].r = r), (vel[i] = v)));
  if (w === "handbows" && b0(tipsL, n)) deita(bls, handLQ, "rl");
  else if (b0(tipsL, n)) fio(tipsL, handLQ, bls, true, c.dur / n, (i, r) => (out[i].rl = r));
  return { name, dur: c.dur, loop: !!c.loop, exact: true, crava: c.crava, mL: c.mL, mR: c.mR, vel, keys: out.map((o, i) => ({ t: (i / n) * c.dur, e: "lin" as const, ...o })) };
}
const b0 = (a: unknown[], n: number) => a.length === n + 1;
function lastOf(l: Passo[], k: "giro" | "vira") {
  for (let i = l.length - 1; i >= 0; i--) if (l[i][k] !== undefined) return l[i][k];
}

// o pé no mundo do personagem: gira junto com o corpo quando ele roda
function pe(f: number[], giro: number, x: number, z: number) {
  const a = giro * DEG, dx = f[0] - x, dz = f[1] - z;
  return { p: new THREE.Vector3(x + dx * cos(a) + dz * sin(a), 0.07 + f[3], z - dx * sin(a) + dz * cos(a)), yaw: (f[2] + giro) * DEG };
}
// perna esticada demais: o calcanhar sai do chão e o pé roda na ponta
function calcanhar(A: { p: THREE.Vector3; yaw: number }, J: THREE.Vector3) {
  const T = A.p.clone().add(new THREE.Vector3(sin(A.yaw) * 0.12, -0.03, cos(A.yaw) * 0.12));
  let p = A.p, pitch = 0;
  for (let k = 1; k <= 14 && J.distanceTo(p) > 0.622; k++) {
    pitch = k * 4 * DEG;
    const y = 0.03 * cos(pitch) + 0.12 * sin(pitch), b = 0.12 * cos(pitch) - 0.03 * sin(pitch);
    p = T.clone().add(new THREE.Vector3(-sin(A.yaw) * b, y, -cos(A.yaw) * b));
  }
  return { p, yaw: A.yaw, pitch };
}

// braço: ombro (com a clavícula que sobe sozinha), cotovelo pro lado pedido, e o giro da mão repartido com o antebraço
function braco(s: number, P: THREE.Vector3, R: THREE.Quaternion, T: THREE.Vector3, pole: THREE.Vector3, mao: (F: THREE.Quaternion, f: THREE.Vector3) => THREE.Quaternion, memo: Memo) {
  const base = P.clone().add(new THREE.Vector3(0.06 * s, 0.09, 0).applyQuaternion(R));
  let cq = R.clone(), up = Q(), D!: ReturnType<typeof dobra>, uq = Q();
  for (let k = 0; k < 4; k++) {
    const S = base.clone().add(new THREE.Vector3(0.2 * s, 0, 0).applyQuaternion(cq));
    const n = T.clone().sub(S).normalize();
    let alvo = pole.clone().addScaledVector(n, -pole.dot(n));
    if (memo.perp) {
      const was = memo.perp.clone().addScaledVector(n, -memo.perp.dot(n)).normalize();
      if (alvo.lengthSq() < 1e-4) alvo = was;
      else {
        alvo.normalize();
        const a = Math.atan2(new THREE.Vector3().crossVectors(was, alvo).dot(n), was.dot(alvo));
        alvo = was.applyAxisAngle(n, min(0.42, max(-0.42, a)));
      }
    }
    D = dobra(S, T, UP, LOW, alvo);
    uq = osso(D.m.clone().sub(S).normalize(), D.perp.clone().negate());
    up = cq.clone().invert().multiply(uq);
    const va = DOWN.clone().applyQuaternion(up), lift = max(0, Math.acos(min(1, max(-1, -va.y))) - 55 * DEG) * 0.32, fwd = min(1, max(-1, va.z)) * 0.22;
    cq = R.clone().multiply(Q().setFromAxisAngle(AZ, s * lift)).multiply(Q().setFromAxisAngle(AY, -s * fwd));
  }
  memo.perp = D.perp.clone();
  const f = D.t.clone().sub(D.m).normalize(), u = new THREE.Vector3(0, -1, 0).applyQuaternion(uq), bend = Math.acos(min(1, max(-1, u.dot(f))));
  const hinge = Q().setFromAxisAngle(AX, -bend), F = uq.clone().multiply(hinge);
  const want = mao(F, f), loc = F.clone().invert().multiply(want);
  // a torção em volta do antebraço fica nele; o resto dobra no punho
  let tw = 2 * Math.atan2(loc.y, loc.w);
  tw = Math.atan2(sin(tw), cos(tw));
  const lim = (a: number) => min(2.5, max(-2.5, a)), was = memo.tw ?? lim(tw), custo = (a: number) => abs(lim(a) - was) + 1.2 * abs(a - lim(a));
  const want2 = lim([tw, tw + 2 * PI, tw - 2 * PI].reduce((a, b) => (custo(b) < custo(a) ? b : a))), use = memo.tw === undefined ? want2 : was + min(0.6, max(-0.6, want2 - was)), T2 = Q().setFromAxisAngle(AY, use);
  memo.tw = use;
  const hand = T2.clone().invert().multiply(loc);
  if (memo.mao && !memo.y) hand.copy(memo.mao.clone().rotateTowards(hand, 0.7));
  memo.mao = hand.clone();
  return { up, fore: hinge.clone().multiply(T2), hand, w: { p: D.t, q: want } as Mao };
}
// mão fechada no cabo: o punho só dobra no próprio plano; a lâmina pode ficar de pé ou seguir o antebraço
function empunha(f: THREE.Vector3, b: THREE.Vector3, F: THREE.Quaternion, memo: Memo) {
  const z0 = AZ.clone().applyQuaternion(F), side = b.clone().addScaledVector(f, -b.dot(f)), m = side.length();
  // quase em linha com o braço: usa a dobra natural do cotovelo pra não rodar à toa
  const k = smooth(min(1, m / 0.42)), Zf = z0.clone().multiplyScalar(1 - k).addScaledVector(side, k / max(m, 1e-3));
  Zf.addScaledVector(f, -Zf.dot(f)).normalize();
  const ph = Math.atan2(b.dot(f), max(1e-4, m)), y = f.clone().multiplyScalar(-cos(ph)).addScaledVector(Zf, sin(ph));
  y.addScaledVector(b, -y.dot(b)).normalize();
  if (memo.y) {
    // a mão roda em volta do cabo aos poucos (a lâmina não sente: o fio é acertado depois)
    const was = memo.y.clone().addScaledVector(b, -memo.y.dot(b)).normalize(), a = Math.atan2(new THREE.Vector3().crossVectors(was, y).dot(b), was.dot(y));
    y.copy(was.applyAxisAngle(b, min(0.45, max(-0.45, a))));
  }
  memo.y = y.clone();
  return basis(new THREE.Vector3().crossVectors(y, b), y, b);
}
function livre(f: THREE.Vector3, F: THREE.Quaternion, palm: THREE.Vector3 | undefined, dir: THREE.Vector3 | undefined, s: number) {
  if (!palm && !dir) return F.clone();
  const y = (dir ?? f).clone().negate(), x = palm ? palm.clone().multiplyScalar(-s) : AX.clone().applyQuaternion(F);
  x.addScaledVector(y, -x.dot(y));
  if (x.lengthSq() < 1e-4) return F.clone();
  x.normalize();
  return basis(x, y, new THREE.Vector3().crossVectors(x, y));
}
// escudo: a face (lado de fora do antebraço) olha pra `n`
function face(f: THREE.Vector3, n: THREE.Vector3) {
  const y = f.clone().negate(), x = n.clone().addScaledVector(y, -n.dot(y)).normalize();
  return basis(x, y, new THREE.Vector3().crossVectors(x, y));
}
// roda a arma no próprio cabo pro fio ir na frente do movimento
function fio(tips: THREE.Vector3[], hand: THREE.Quaternion[], b: THREE.Vector3[], signed: boolean, dt: number, put: (i: number, r: number, v: number) => void) {
  const n = tips.length, ang: number[] = [], W: number[] = [], V: number[] = [];
  let prev = 0;
  for (let i = 0; i < n; i++) {
    const d = tips[min(n - 1, i + 1)].clone().sub(tips[max(0, i - 1)]).divideScalar(dt * (i && i < n - 1 ? 2 : 1)), v = d.length();
    const m = d.addScaledVector(b[i], -d.dot(b[i])), k = m.length();
    m.applyQuaternion(hand[i].clone().invert());
    let a = Math.atan2(m.y, m.x);
    const per = signed ? 2 * PI : PI;
    while (a - prev > per / 2) a -= per;
    while (a - prev < -per / 2) a += per;
    const w = smooth(min(1, max(0, (k - 1.6) / 3.2)));
    prev += (a - prev) * w;
    ang.push(prev), W.push(w), V.push(v);
  }
  // antes do primeiro golpe a arma já vem se ajeitando; depois do último, volta
  const per = signed ? 2 * PI : PI, first = W.findIndex((w) => w > 0.6), lastI = n - 1 - [...W].reverse().findIndex((w) => w > 0.6);
  if (first < 0) return V.forEach((v, i) => put(i, 0, v));
  const r0 = Math.round(ang[first] / per) * per, r1 = Math.round(ang[lastI] / per) * per;
  const raw = ang.map((a, i) => (i < first ? r0 + (ang[first] - r0) * smooth(i / max(1, first)) : i > lastI ? a + (r1 - a) * smooth((i - lastI) / max(1, n - 1 - lastI)) : a));
  for (let i = 0; i < n; i++) {
    let s = 0, k = 0;
    for (let j = -2; j <= 2; j++) if (i + j >= 0 && i + j < n) (s += raw[i + j] * (3 - abs(j))), (k += 3 - abs(j));
    put(i, s / k, V[i]);
  }
}

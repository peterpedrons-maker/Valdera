import { BONE_IDX, type Clip, type V3 } from "./anim";
import type { HandPose } from "./articulation";
import { coreografar, GUARDA, type Coreo, type Passo } from "./coreo";
import { DOIS, MACHADO } from "./coreo-barbaro";
import { ARCO, BESTA } from "./coreo-cacadora";
import { C50, C50_ARMA } from "./coreo-50";
import { LEVA2, LEVA2_ARMA } from "./coreo-leva2";
import { GERAL } from "./coreo-geral";
import { GUERREIRO, KATANA } from "./coreo-guerreiro";
import { GAIT } from "./gait";
import { CAJADO, VARINHA } from "./coreo-mago";
import { ALAUDE, FLAUTA } from "./coreo-bardo";
import { ADAGAS, GARRAS } from "./coreo-ladino";
import { BACULO, SINETA } from "./coreo-clerigo";
import { MACA, PALADINO } from "./coreo-paladino";
import { APARA, DESCANSO, emPaz, FLOREIO, GESTO, JEITO, QUEDA, REACAO } from "./coreo-vida";
import { MAIN_OF, type WeaponId } from "./rig";

// Qual coreografia cada arma usa em cada golpe. A segunda arma da classe herda as da primeira e troca só as que
// pedem outro gesto. Montadas na primeira vez que aparecem e guardadas.
const TABELA: Record<WeaponId, Record<string, Coreo>> = {
  greatsword: GUERREIRO,
  katana: { ...GUERREIRO, ...KATANA },
  sword: PALADINO,
  mace: { ...PALADINO, ...MACA },
  bow: ARCO,
  crossbow: BESTA,
  axe: MACHADO,
  axes: DOIS,
  staff: CAJADO,
  wand: VARINHA,
  crozier: BACULO,
  bell: SINETA,
  lute: ALAUDE,
  flute: FLAUTA,
  daggers: ADAGAS,
  claws: GARRAS,
  longsword: GUERREIRO,
  warhammer: PALADINO,
  handaxe: DOIS,
  shortsword: ADAGAS,
  handbow: BESTA,
  horn: FLAUTA,
};
// ---- as armas de uma mão e o martelo de duas repetem o gesto da irmã, com a mão esquerda refeita. Vale pra toda habilidade, a que veio e a que vier
type T3 = [number, number, number];
const cada = (f: (p: Passo) => Passo) => (c: Coreo): Coreo => ({ ...c, passos: c.passos.map((p) => (p.seg ? p : f(p))) });
const IRMA: Partial<Record<WeaponId, { de: WeaponId; auto?: WeaponId; f?: (c: Coreo) => Coreo; fa?: (c: Coreo) => Coreo }>> = {
  // solta o cabo: a direita abre pro lado, e a esquerda fica na guarda do escudo
  longsword: { de: "greatsword", auto: "sword", f: cada(({ g: _g, L, cL, pL: _p, dL: _d, bL: _b, ...p }) => ({ ...p, g: 0, ...(p.R && { R: [p.R[0] - 0.09, p.R[1], p.R[2]] as T3 }), ...(L && !_g && { L, ...(cL && { cL }) }) })) },
  // as duas mãos no cabo: a direita vem pro meio, e o escudo que havia some do gesto
  warhammer: { de: "sword", auto: "greatsword", f: cada(({ L: _l, sh: _s, cL: _c, pL: _p, dL: _d, bL: _b, ...p }) => ({ ...p, g: 1, ...(p.R && { R: [p.R[0] * 0.66 + 0.03, p.R[1], Math.max(p.R[2], 0.12)] as T3 }) })) },
  handaxe: { de: "axes" },
  shortsword: { de: "daggers" },
  // atira de braço esticado
  handbow: { de: "crossbow", f: cada(({ g: _g, L, ...p }) => ({ ...p, g: 0, ...(p.R && { R: [p.R[0] - 0.05, p.R[1], p.R[2] + 0.14] as T3 }), ...(L && { L }) })) },
  // a direita na boca, e a esquerda bate no tamboril do cinto, no tempo do sopro
  horn: { de: "flute", f: cada(({ g: _g, L: _l, pL: _p, dL: _d, ...p }) => ({ ...p, g: 0, L: (p.w === "seco" ? [0.35, 1.02, 0.17] : [0.38, 1.24, 0.22]) as T3, pL: [0, -1, 0.1] as T3, dL: [-0.1, p.w === "seco" ? -0.35 : 0.3, 1] as T3, cL: [1, -0.6, -0.4] as T3 })) },
};
const LIVRE = new Set<WeaponId>(["staff", "wand", "crozier", "bell", "horn"]); // a mão esquerda anda solta
const feitas = new Map<string, Clip>();
export const AUTOS: Record<WeaponId, string[]> = { greatsword: ["auto1", "auto2", "auto3"], katana: ["auto1", "auto2"], sword: ["auto1", "auto2", "auto3"], mace: ["auto1", "auto2", "auto3"], axe: ["auto1", "auto2"], axes: ["auto1", "auto2"], bow: ["auto1"], crossbow: ["auto1"], staff: ["auto1", "auto2"], wand: ["auto1", "auto2"], crozier: ["auto1", "auto2"], bell: ["auto1", "auto2"], lute: ["auto1", "auto2"], flute: ["auto1", "auto2"], daggers: ["auto1", "auto2", "auto3"], claws: ["auto1", "auto2", "auto3"], longsword: ["auto1", "auto2", "auto3"], warhammer: ["auto1", "auto2", "auto3"], handaxe: ["auto1", "auto2"], shortsword: ["auto1", "auto2", "auto3"], handbow: ["auto1"], horn: ["auto1", "auto2"] };

export function coreo(id: string, w: WeaponId): Clip | null {
  const k = `${w}/${id}`, ok = feitas.get(k);
  if (ok) return ok;
  // golpe de outra classe na mão de um inimigo: o mesmo gesto, com a guarda da arma dele
  const ir = IRMA[w], auto = id.startsWith("auto"), q = (auto && ir?.auto) || ir?.de || w;
  let c = TABELA[q][id] ?? C50_ARMA[q]?.[id] ?? C50[id] ?? LEVA2_ARMA[q]?.[id] ?? LEVA2[id] ?? GERAL[id] ?? Object.values(TABELA).find((t) => t[id])?.[id];
  if (!c) return null;
  if (ir?.f && !(auto && ir.auto)) c = ir.f(c);
  const clip = coreografar(k, { ...c, mL: c.mL ?? MAOS[id]?.[0] ?? (LIVRE.has(w) ? "open" : undefined), mR: c.mR ?? MAOS[id]?.[1] }, w);
  feitas.set(k, clip);
  return clip;
}
const MAOS: Record<string, [HandPose?, HandPose?]> = { raios: ["spread"], prisao: ["spread"], foco: ["point"], "pele-urso": ["spread"], marca: ["point", "point"], aguia: ["open", "open"], espinhos: ["relax", "relax"], retorno: ["open", "open"], socorros: ["relax", "relax"], fio: ["open"], pele: ["grip"] };
const floreioDe = (w: WeaponId) => { const l = FLOREIO[w === "longsword" ? "sword" : w === "warhammer" ? "axe" : IRMA[w]?.de ?? w]; return l && w === "handbow" ? IRMA[w]!.f!(l) : l; };
// o que o corpo faz fora dos golpes (coreo-vida.ts): descansos, floreio da arma, reações, gestos e quedas
export function vida(id: string, w: WeaponId, paz = false): Clip | null {
  const k = `${w}/${paz ? "paz" : "vida"}/${id}`, ok = feitas.get(k);
  if (ok) return ok;
  const d = id === "jeito" ? JEITO[MAIN_OF[w]] : id === "floreio" ? floreioDe(w) : id === "apara" ? APARA[w] : DESCANSO[id] ?? REACAO[id] ?? GESTO[id] ?? QUEDA[id];
  if (!d) return null;
  const c = paz && !QUEDA[id] ? emPaz(d) : d;
  const clip = coreografar(k, { ...c, mL: c.mL ?? (c.nua ? "relax" : LIVRE.has(w) ? "open" : undefined), mR: c.mR ?? (c.nua ? "relax" : undefined) }, w);
  feitas.set(k, clip);
  return clip;
}
export const DESCANSOS = Object.keys(DESCANSO);
// parado com a arma na mão: a própria guarda, com a ponta da arma vagando devagar
export function guarda(w: WeaponId): Clip {
  const k = `${w}/guarda`, ok = feitas.get(k);
  if (ok) return ok;
  const g = GUARDA[w], R = g.R!, b = g.b;
  const clip = coreografar(k, { dur: 3.6, loop: true, passos: [
    { t: 0, ...g },
    { t: 0.9, R: [R[0] + 0.012, R[1] + 0.014, R[2] + 0.01], b: b && [b[0] + 0.05, b[1] + 0.03, b[2] + 0.02] },
    { t: 1.9, R: [R[0] - 0.008, R[1] - 0.012, R[2] + 0.016], b: b && [b[0] - 0.04, b[1] - 0.03, b[2] + 0.05] },
    { t: 2.8, R: [R[0] + 0.004, R[1] - 0.004, R[2] - 0.008], b: b && [b[0] - 0.02, b[1] + 0.03, b[2] - 0.03] },
  ], mL: w === "staff" || w === "crozier" ? "relax" : LIVRE.has(w) ? "open" : undefined }, w);
  feitas.set(k, clip);
  return clip;
}

// correndo com a arma na mão: o tronco e os braços da guarda balançam no ritmo da passada (as pernas vêm do GAIT.jog)
export function correr(w: WeaponId): Clip {
  const k = `${w}/correr`, ok = feitas.get(k);
  if (ok) return ok;
  const J = GAIT.jog, g = GUARDA[w], arm = BONE_IDX.upperArmR, D = J.dur;
  // instante em que o braço direito está mais à frente
  const t0 = J.keys.reduce((a, b) => (b.q[arm].x < a.q[arm].x ? b : a)).t, N = 8;
  const soma = (a: V3 | undefined, b: V3): V3 | undefined => a && [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const passos: Passo[] = Array.from({ length: N }, (_, i) => {
    const t = (i / N) * D, s = Math.cos(((t - t0) / D) * 2 * Math.PI), y = Math.cos(((t - t0) / D) * 4 * Math.PI), firme = w === "lute" ? 0.2 : w === "crossbow" || w === "axe" || w === "flute" || w === "daggers" || w === "claws" || w === "handbow" || w === "horn" ? 0.5 : 1;
    return { t, ...g, h: 0, q: [6, 0, 0], c: [10 - y * 1.5, 9 * s, -2 * s], o: [0, 2], e: [0.12, 0, 0], d: [-0.12, 0, 0],
      R: soma(g.R, [0.02 * s, 0.018 * y - 0.02, 0.07 * s * firme]), L: soma(g.L, [0.02 * s, 0.018 * y - 0.02, -0.07 * s * firme]),
      b: soma(g.b, [0, -0.05 * y, 0.08 * s]), bL: soma(g.bL, [0, -0.05 * y, -0.08 * s]) } as Passo;
  });
  for (const p of passos) for (const q of ["R", "L", "b", "bL"] as const) if (!p[q]) delete p[q];
  const clip = coreografar(k, { dur: D, loop: true, passos, mL: w === "staff" || w === "crozier" ? "relax" : LIVRE.has(w) ? "open" : undefined }, w);
  feitas.set(k, clip);
  return clip;
}

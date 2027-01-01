import { BONE_IDX, type Clip, type V3 } from "./anim";
import type { HandPose } from "./articulation";
import { coreografar, GUARDA, type Coreo, type Passo } from "./coreo";
import { DOIS, MACHADO } from "./coreo-barbaro";
import { ARCO, BESTA } from "./coreo-cacadora";
import { PROPRIO } from "./coreo-armas";
import { C50, C50_ARMA, par } from "./coreo-50";
import { LEVA2, LEVA2_ARMA } from "./coreo-leva2";
import { CLASSICO, CLASSICO_ARMA } from "./coreo-classico";
import { LEVA3, LEVA3_ARMA } from "./coreo-leva3";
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
  longsword: GUERREIRO, halberd: GUERREIRO, twinswords: GUERREIRO, warhammer: PALADINO, flail: PALADINO, handbows: BESTA, club: MACHADO, scythe: CAJADO, banner: BACULO, scepter: BACULO, maracas: FLAUTA, shortsword: ADAGAS,
};
// ---- as armas que vieram depois repetem o gesto da irmã, com as mãos refeitas. Vale pra toda habilidade, a que veio e a que vier. O golpe automático próprio mora em coreo-armas.ts
type T3 = [number, number, number];
const cada = (f: (p: Passo, i: number) => Passo) => (c: Coreo): Coreo => ({ ...c, passos: c.passos.map((p, i) => (p.seg ? p : f(p, i))) });
// solta o cabo: a direita abre pro lado, e a esquerda fica na guarda do escudo
const umaMao = cada(({ g: _g, L, cL, pL: _p, dL: _d, bL: _b, ...p }) => ({ ...p, g: 0, ...(p.R && { R: [p.R[0] - 0.09, p.R[1], p.R[2]] as T3 }), ...(L && !_g && { L, ...(cL && { cL }) }) }));
// as duas mãos no cabo: a direita vem pro meio, e o escudo que havia some do gesto
const duasMaos = cada(({ L: _l, sh: _s, cL: _c, pL: _p, dL: _d, bL: _b, ...p }) => ({ ...p, g: 1, ...(p.R && { R: [p.R[0] * 0.66 + 0.03, p.R[1], Math.max(p.R[2], 0.12)] as T3 }) }));
// atira de braço esticado, as duas juntas
const esticado = cada(({ g: _g, L: _l, ...p }) => ({ ...p, ...(p.R && { R: [p.R[0] - 0.08, p.R[1], p.R[2] + 0.14] as T3 }) }));
// chacoalha: uma sobe enquanto a outra desce, e na pancada as duas vão pra frente
const chacoalha = cada(({ g: _g, L: _l, bL: _b, pL: _p, dL: _d, pR: _q, dR: _e, cR: _c, cL: _k, ...p }, i) => { const s = i % 2 ? 1 : -1, seco = p.w === "seco"; return { ...p, R: (seco ? [-0.14, 1.12, 0.5] : [-0.34, 1.26 + s * 0.2, 0.2]) as T3, b: (seco ? [0.16, 0.1, 0.98] : [-0.1, 0.9, 0.3 - s * 0.3]) as T3, L: (seco ? [0.14, 1.18, 0.46] : [0.34, 1.26 - s * 0.2, 0.2]) as T3, bL: (seco ? [-0.16, 0.24, 0.96] : [0.1, 0.9, 0.3 + s * 0.3]) as T3, cR: [-1, -0.4, -0.2] as T3, cL: [1, -0.4, -0.2] as T3 }; });
// uma mão só, e curto: não se apoia nem se crava. O que era fincar o cabo no chão vira erguer o cetro, e a esquerda fica solta pra abençoar
const cetro = (c: Coreo): Coreo => { const q = cada(({ g: _g, ...p }) => { const baixo = (p.b?.[1] ?? 1) < -0.4; return { ...p, g: 0, ...(baixo && { b: [0.06, 0.96, 0.26] as T3, ...(p.R && { R: [p.R[0] - 0.14, Math.max(p.R[1], 1.22), p.R[2]] as T3 }) }) }; })(c); return { ...q, crava: undefined }; };
const IRMA: Partial<Record<WeaponId, { de: WeaponId; auto?: WeaponId; f?: (c: Coreo) => Coreo }>> = {
  longsword: { de: "greatsword", auto: "sword", f: umaMao },
  halberd: { de: "greatsword" },
  twinswords: { de: "greatsword", auto: "axes", f: (c) => par(umaMao(c)) },
  warhammer: { de: "sword", auto: "greatsword", f: duasMaos },
  flail: { de: "sword", f: duasMaos },
  shortsword: { de: "daggers" },
  handbows: { de: "crossbow", f: (c) => par(esticado(c)) },
  club: { de: "axe" },
  scythe: { de: "staff", f: duasMaos },
  banner: { de: "crozier" },
  scepter: { de: "crozier", f: cetro },
  maracas: { de: "flute", f: chacoalha },
};
const LIVRE = new Set<WeaponId>(["staff", "wand", "crozier", "bell", "banner", "scepter"]); // a mão esquerda anda solta
const feitas = new Map<string, Clip>();
export const AUTOS: Record<WeaponId, string[]> = { greatsword: ["auto1", "auto2", "auto3"], katana: ["auto1", "auto2"], sword: ["auto1", "auto2", "auto3"], mace: ["auto1", "auto2", "auto3"], axe: ["auto1", "auto2"], axes: ["auto1", "auto2"], bow: ["auto1"], crossbow: ["auto1"], staff: ["auto1", "auto2"], wand: ["auto1", "auto2"], crozier: ["auto1", "auto2"], bell: ["auto1", "auto2"], lute: ["auto1", "auto2"], flute: ["auto1", "auto2"], daggers: ["auto1", "auto2", "auto3"], claws: ["auto1", "auto2", "auto3"], longsword: ["auto1", "auto2", "auto3"], warhammer: ["auto1", "auto2", "auto3"], shortsword: ["auto1", "auto2", "auto3"], halberd: ["auto1", "auto2", "auto3"], twinswords: ["auto1", "auto2"], flail: ["auto1", "auto2"], handbows: ["auto1", "auto2"], club: ["auto1", "auto2"], scythe: ["auto1", "auto2"], banner: ["auto1", "auto2"], scepter: ["auto1", "auto2"], maracas: ["auto1", "auto2", "auto3"] };

export function coreo(id: string, w: WeaponId): Clip | null {
  const k = `${w}/${id}`, ok = feitas.get(k);
  if (ok) return ok;
  // golpe de outra classe na mão de um inimigo: o mesmo gesto, com a guarda da arma dele
  const ir = IRMA[w], auto = id.startsWith("auto"), q = (auto && ir?.auto) || ir?.de || w;
  const seu = PROPRIO[w]?.[id] ?? (w === "maracas" && id === "chacoalhada" ? LEVA3.chacoalhada : undefined);
  let c = seu ?? TABELA[q][id] ?? C50_ARMA[q]?.[id] ?? C50[id] ?? LEVA2_ARMA[q]?.[id] ?? LEVA2[id] ?? LEVA3_ARMA[q]?.[id] ?? LEVA3[id] ?? CLASSICO_ARMA[q]?.[id] ?? CLASSICO[id] ?? GERAL[id] ?? Object.values(TABELA).find((t) => t[id])?.[id];
  if (!c) return null;
  if (ir?.f && !seu && !(auto && ir.auto)) c = ir.f(c);
  const clip = coreografar(k, { ...c, mL: c.mL ?? MAOS[id]?.[0] ?? (LIVRE.has(w) ? "open" : undefined), mR: c.mR ?? MAOS[id]?.[1] }, w);
  feitas.set(k, clip);
  return clip;
}
const MAOS: Record<string, [HandPose?, HandPose?]> = { raios: ["spread"], prisao: ["spread"], foco: ["point"], "pele-urso": ["spread"], marca: ["point", "point"], aguia: ["open", "open"], espinhos: ["relax", "relax"], retorno: ["open", "open"], socorros: ["relax", "relax"], fio: ["open"], pele: ["grip"] };
const floreioDe = (w: WeaponId) => FLOREIO[w === "longsword" ? "sword" : w === "warhammer" || w === "flail" || w === "club" || w === "halberd" ? "axe" : w === "twinswords" || w === "maracas" ? "axes" : w === "scythe" ? "staff" : w === "handbows" ? "daggers" : IRMA[w]?.de ?? w];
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
    const t = (i / N) * D, s = Math.cos(((t - t0) / D) * 2 * Math.PI), y = Math.cos(((t - t0) / D) * 4 * Math.PI), firme = w === "lute" ? 0.2 : w === "crossbow" || w === "axe" || w === "flute" || w === "daggers" || w === "claws" || w === "handbows" || w === "maracas" || w === "twinswords" ? 0.5 : 1;
    return { t, ...g, h: 0, q: [6, 0, 0], c: [10 - y * 1.5, 9 * s, -2 * s], o: [0, 2], e: [0.12, 0, 0], d: [-0.12, 0, 0],
      R: soma(g.R, [0.02 * s, 0.018 * y - 0.02, 0.07 * s * firme]), L: soma(g.L, [0.02 * s, 0.018 * y - 0.02, -0.07 * s * firme]),
      b: soma(g.b, [0, -0.05 * y, 0.08 * s]), bL: soma(g.bL, [0, -0.05 * y, -0.08 * s]) } as Passo;
  });
  for (const p of passos) for (const q of ["R", "L", "b", "bL"] as const) if (!p[q]) delete p[q];
  const clip = coreografar(k, { dur: D, loop: true, passos, mL: w === "staff" || w === "crozier" ? "relax" : LIVRE.has(w) ? "open" : undefined }, w);
  feitas.set(k, clip);
  return clip;
}

import { ACCS, ENGRAVE, RARITY_W, accId, scrollId, tierOf, type Rarity } from "./data/extras";
import { EQUIP_TPLS, ITEM_TPL, tpl } from "./data/items";
import { CHANCE_LENDA, LENDAS, type Lenda } from "./data/fabrico";
import type { MonsterTpl } from "./data/monsters";
import { DROP_PENALTY_DIFF } from "./progression";
import { Rng } from "./rng";
import { GRADE_BONUS, GRADE_MULT, GRADE_VARIA, PCT_STATS } from "./stats";
import type { ClassId, EquipSlot, Grade, ItemInstance, Mod, StatKey } from "./types";

export type Drop = { kind: "gold"; amount: number } | { kind: "item"; item: ItemInstance };

// valor do modificador no grau Comum, no nível de item 50 (escala com o nível)
const MOD_BASE50: Record<StatKey, number> = {
  hpMax: 20, mpMax: 12, atk: 4, atkPct: 1, matk: 4, def: 3, mres: 2, acc: 4, eva: 3,
  critRate: 1, critDmg: 3, atkSpd: 1, moveSpd: 1, pen: 1, hpRegen: 2, mpRegen: 1, block: 1, critCap: 0, skillDmg: 0, buffPow: 0,
};

// cada espaço sorteia só da sua lista
export const MOD_POOL: Partial<Record<EquipSlot, StatKey[]>> = {
  weapon: ["atk", "atkPct", "acc", "critRate", "critDmg", "pen", "atkSpd"],
  offhand: ["block", "def", "hpMax", "mres"],
  head: ["hpMax", "def", "mres", "hpRegen"],
  chest: ["hpMax", "def", "mres", "hpRegen"],
  legs: ["hpMax", "def", "mres", "hpRegen"],
  shoulders: ["eva", "moveSpd", "mres"],
  hands: ["eva", "atkSpd", "acc", "mres"],
  feet: ["eva", "moveSpd", "mres"],
};
// ombro e pé têm só três tipos de runa; no sorteio entram mais dois, pro Lendário poder chegar a quatro bônus
const MAIS: Partial<Record<EquipSlot, StatKey[]>> = { shoulders: ["hpMax", "def"], feet: ["hpMax", "def"] };

export function modValue(stat: StatKey, grade: Grade, itemLevel: number, rng: Rng): number {
  // percentuais escalam pouco com o nível; os planos escalam bastante
  const scale = PCT_STATS.has(stat) ? 0.6 + (0.4 * itemLevel) / 50 : Math.max(itemLevel, 5) / 50;
  const v = MOD_BASE50[stat] * GRADE_MULT[grade] * scale * rng.range(1 - GRADE_VARIA[grade], 1 + GRADE_VARIA[grade]);
  return PCT_STATS.has(stat) ? Math.max(0.5, Math.round(v * 10) / 10) : Math.max(1, Math.round(v));
}

export function rollGrade(rng: Rng, boss = false): Grade {
  if (boss) return rng.weighted({ encantado: 45, raro: 35, heroico: 16, lendario: 4 }) as Grade;
  return rng.weighted({ comum: 60, encantado: 25, raro: 10, heroico: 4, lendario: 1 });
}

export function makeEquip(tplId: string, slot: EquipSlot, itemLevel: number, rng: Rng, uid: string, boss = false): ItemInstance {
  const grade = rollGrade(rng, boss);
  const mods = sorteia(slot, tplId, grade, itemLevel, rng.int(...GRADE_BONUS[grade]), rng);
  const sockets = Number(rng.weighted({ 0: 50, 1: 35, 2: 15 }));
  return { uid, tpl: tplId, qty: 1, grade, mods, sockets, refine: 0 };
}
function sorteia(slot: EquipSlot, tplId: string, grade: Grade, itemLevel: number, n: number, rng: Rng, ja: Mod[] = []): Mod[] {
  // cajado sorteia ataque mágico no lugar do físico
  const pool = [...(MOD_POOL[slot] ?? []), ...(MAIS[slot] ?? [])].map((k) => (k === "atk" && tpl(tplId).base?.matk ? "matk" : k)).filter((k) => !ja.some((m) => m.stat === k));
  const mods: Mod[] = [];
  for (let i = 0; i < n && pool.length; i++) {
    const k = pool.splice(Math.floor(rng.next() * pool.length), 1)[0];
    mods.push({ stat: k, value: modValue(k, grade, itemLevel, rng) });
  }
  return mods;
}

// Item de antes de a raridade decidir a quantidade de bônus: ganha os que faltam pro mínimo dela, e nunca perde nada.
// O sorteio sai do próprio item (uid), então dá sempre o mesmo resultado, mesmo que o personagem não chegue a ser salvo.
export function completa(it: ItemInstance): boolean {
  const t = tpl(it.tpl), g = it.grade, n = g ? GRADE_BONUS[g][0] - (it.mods?.length ?? 0) : 0;
  if (n <= 0 || !t.slot || !["weapon", "armor", "shield"].includes(t.kind)) return false;
  let h = 2166136261;
  for (const c of it.uid + it.tpl) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  it.mods = [...(it.mods ?? []), ...sorteia(t.slot, it.tpl, g!, t.level, n, new Rng(h >>> 0), it.mods)];
  return true;
}
const frasco = (n: number) => (n >= 42 ? "f" : n >= 28 ? "g" : n >= 10 ? "m" : "p"); // o tamanho do frasco acompanha o nível do monstro
function pesado<T>(l: T[], w: (t: T) => number, rng: Rng): T {
  let k = rng.next() * l.reduce((s, q) => s + w(q), 0);
  for (const q of l) if ((k -= w(q)) <= 0) return q;
  return l[l.length - 1];
}
// Feito à mão: nunca sai comum, e já vem com um encaixe. `folga`: quantos níveis de ofício a mais do que a receita pede
export const chanceObra = (folga: number) => ({ raro: Math.min(45, 15 + folga * 1.5), heroico: Math.min(10, 1 + folga * 0.45), dois: Math.min(50, 20 + folga * 1.5) });
export function fabrica(tplId: string, folga: number, rng: Rng, uid: string, por: string): ItemInstance {
  const t = tpl(tplId), c = chanceObra(folga), x = rng.next() * 100, grade: Grade = x < c.heroico ? "heroico" : x < c.heroico + c.raro ? "raro" : "encantado";
  return { uid, tpl: tplId, qty: 1, grade, mods: sorteia(t.slot!, tplId, grade, t.level, rng.int(...GRADE_BONUS[grade]), rng), sockets: rng.chance(c.dois / 100) ? 2 : 1, refine: 0, por };
}
// a lendária vem na forma de uma das armas da classe, adormecida
export function lendaria(l: Lenda, cls: ClassId, rng: Rng, uid: string): ItemInstance {
  const t = rng.pick(Object.values(ITEM_TPL).filter((q) => q.fonte === "lenda" && q.kind === "weapon" && q.id.endsWith(`-${l.id}`) && q.classes!.includes(cls)));
  return { uid, tpl: t.id, qty: 1, grade: "lendario", mods: sorteia("weapon", t.id, "lendario", t.level, rng.int(...GRADE_BONUS.lendario), rng), sockets: 1, refine: 0, desp: 0 };
}
// Drop de um monstro. O nível do equipamento acompanha a fonte (N−5 a N+3; às vezes N+5).
export function rollDrops(m: MonsterTpl, mLevel: number, pLevel: number, cls: ClassId, rng: Rng, uid: () => string, ess = 1): Drop[] {
  const out: Drop[] = [];
  const d = m.drops;
  if (rng.chance(d.gold)) out.push({ kind: "gold", amount: Math.round((3 + mLevel * 2.2) * rng.range(0.6, 1.5) * (m.boss ? 9 : 1)) });
  const penalty = mLevel - pLevel <= DROP_PENALTY_DIFF;
  if (penalty) return out;
  if (rng.chance(d.potHp)) out.push({ kind: "item", item: { uid: uid(), tpl: `pocao-vida-${frasco(mLevel)}`, qty: m.boss ? rng.int(4, 8) : rng.int(1, 2) } });
  if (rng.chance(d.potMp)) out.push({ kind: "item", item: { uid: uid(), tpl: `pocao-mana-${frasco(mLevel)}`, qty: 1 } });
  // garimpo: mais que o dobro de equipamento e de pedra, e o metal da faixa de baixo entra no sorteio
  const farto = m.garimpo ? 2.4 : 1;
  if (rng.chance(d.refine * farto)) out.push({ kind: "item", item: { uid: uid(), tpl: `pedra-refino-${ITEM_TPL[`pedra-refino-${tierOf(mLevel)}`] ? tierOf(mLevel) : "medio"}`, qty: m.boss ? rng.int(2, 4) : 1 } });
  // progressão: tudo do tier da fonte (REGRAS.md, seção 12)
  const tier = tierOf(mLevel), mat = (id: string, p: number, qty = 1) => void (ITEM_TPL[id] && rng.chance(p) && out.push({ kind: "item", item: { uid: uid(), tpl: id, qty } }));
  const B = m.boss ? 1 + Math.min(2, Math.max(0, (mLevel - 8) / 5.5)) : 0; // chefe: 1 na Aranha-Mãe, 3 no Rei Sepulto
  mat(`essencia-${tier}`, B ? 1 : 0.035 * ess, B ? rng.int(2, 3 + Math.round(B)) : 1);
  // desafio: runa garantida (e puxado pros raros) e bem mais Cinzel, também o da faixa de baixo
  const D = B && m.desafio;
  if (rng.chance(D ? 1 : B ? 0.75 : m.desafio ? 0.02 : 0.012)) {
    // runa pronta: o atributo sai pela raridade; no chefe os raros aparecem mais
    const l = Object.entries(ENGRAVE) as [StatKey, { r: Rarity }][];
    const w = Object.fromEntries(l.map(([k, e]) => [k, Math.pow(RARITY_W[e.r], D ? 0.38 : B ? 0.62 : 1)])) as Record<string, number>;
    mat(scrollId(rng.weighted(w) as StatKey, tier), 1);
  }
  // Relíquia: só de chefe, raro e líder de spot. É o que segura as runas de crítico
  mat(`reliquia-${tier}`, D ? 0.7 : B ? 0.3 + 0.1 * B : m.rare ? 0.25 : m.lider ? 0.1 : 0);
  mat(`bencao-${tier}`, B ? 0.18 : 0.0025);
  mat(`solvente-${tier}`, B ? 0.18 : 0.0025);
  mat(`precisao-${tier}`, B ? 0.08 : 0.0004);
  mat(`cinzel-${tier}`, D ? 0.2 : B ? 0.04 * B : mLevel >= 15 ? 0.0008 : 0);
  if (D && tier !== "baixo") mat("cinzel-baixo", 0.35);
  mat(`essencia-pura-${tier}`, B ? 0.05 * B : 0);
  const lenda = m.boss && LENDAS.find((l) => l.chefe === m.id);
  if (lenda && rng.chance(CHANCE_LENDA)) out.push({ kind: "item", item: lendaria(lenda, cls, rng, uid()) });
  // acessórios e capas: cada fonte tem os seus, na versão certa
  for (const q of m.relics ?? []) if (rng.chance(q.p)) mat(accId(rng.pick(ACCS.filter((a) => a.from === q.from)).id, q.v), 1);
  for (let k = 0; k < (m.boss ? (m.garimpo ? 3 : 2) : 1); k++) {
    if (!rng.chance(d.equip * farto)) continue;
    const hi = rng.chance(0.05) ? mLevel + 5 : mLevel + 3;
    let cands = EQUIP_TPLS.filter((t) => t.level >= mLevel - (m.garimpo ? 10 : 5) && t.level <= hi);
    // 70% das vezes, algo que a própria classe usa (os outros servem pra vender/trocar)
    const mine = cands.filter((t) => !t.classes || t.classes.includes(cls));
    if (mine.length && rng.chance(0.7)) cands = mine;
    if (!cands.length) cands = EQUIP_TPLS.filter((t) => t.level <= hi).slice(-6);
    // peça de conjunto e arma de masmorra ou covil caem bem menos que o comum da faixa; no chefe, mais
    const t = pesado(cands, (q) => (m.tesouro && (q.set === m.tesouro[1] || (q.fonte && q.id.endsWith(`-${m.tesouro[0]}`))) ? (m.boss ? 5 : 1.6) * ((m.tesouro[0] === "cordoaria" && /bow/.test(q.weaponVisual?.type ?? "")) || (m.tesouro[0] === "castelo" && q.slot === "offhand") || (m.tesouro[0] === "ferrovale" && /greatsword|axe|mace|bell/.test(q.weaponVisual?.type ?? "")) ? 2.5 : 1) : q.set && q.level > 1 ? (m.boss ? 0.6 : 0.16) : q.fonte === "covil" ? (m.boss ? 0.4 : 0.05) : q.fonte ? (m.boss ? 0.6 : 0.12) : 1), rng);
    out.push({ kind: "item", item: makeEquip(t.id, t.slot!, t.level, rng, uid(), !!m.boss) });
  }
  return out;
}

import { EQUIP_TPLS, tpl } from "./data/items";
import type { MonsterTpl } from "./data/monsters";
import { DROP_PENALTY_DIFF } from "./progression";
import type { Rng } from "./rng";
import { GRADE_MULT, PCT_STATS } from "./stats";
import type { ClassId, EquipSlot, Grade, ItemInstance, Mod, StatKey } from "./types";

export type Drop = { kind: "gold"; amount: number } | { kind: "item"; item: ItemInstance };

// valor do modificador no grau Comum, no nível de item 50 (escala com o nível)
const MOD_BASE50: Record<StatKey, number> = {
  hpMax: 20, mpMax: 12, atk: 4, atkPct: 1, matk: 4, def: 3, mres: 2, acc: 4, eva: 3,
  critRate: 1, critDmg: 3, atkSpd: 1, moveSpd: 1, pen: 1, hpRegen: 2, mpRegen: 1, block: 1,
};

// cada espaço sorteia só da sua lista
const MOD_POOL: Record<EquipSlot, StatKey[]> = {
  weapon: ["atk", "atkPct", "acc", "critRate", "critDmg", "pen", "atkSpd"],
  offhand: ["block", "def", "hpMax", "mres"],
  head: ["hpMax", "def", "mres", "hpRegen"],
  chest: ["hpMax", "def", "mres", "hpRegen"],
  legs: ["hpMax", "def", "mres", "hpRegen"],
  shoulders: ["eva", "moveSpd", "mres"],
  hands: ["eva", "atkSpd", "acc", "mres"],
  feet: ["eva", "moveSpd", "mres"],
};

export function modValue(stat: StatKey, grade: Grade, itemLevel: number, rng: Rng): number {
  // percentuais escalam pouco com o nível; os planos escalam bastante
  const scale = PCT_STATS.has(stat) ? 0.6 + (0.4 * itemLevel) / 50 : Math.max(itemLevel, 5) / 50;
  const v = MOD_BASE50[stat] * GRADE_MULT[grade] * scale * rng.range(0.85, 1.15);
  return PCT_STATS.has(stat) ? Math.max(0.5, Math.round(v * 10) / 10) : Math.max(1, Math.round(v));
}

export function rollGrade(rng: Rng, boss = false): Grade {
  if (boss) return rng.weighted({ encantado: 45, raro: 35, heroico: 16, lendario: 4 }) as Grade;
  return rng.weighted({ comum: 60, encantado: 25, raro: 10, heroico: 4, lendario: 1 });
}

export function makeEquip(tplId: string, slot: EquipSlot, itemLevel: number, rng: Rng, uid: string, boss = false): ItemInstance {
  const grade = rollGrade(rng, boss);
  const n = rng.weighted({ 0: 40, 1: 45, 2: 15 });
  // cajado sorteia ataque mágico no lugar do físico
  const pool = MOD_POOL[slot].map((k) => (k === "atk" && tpl(tplId).base?.matk ? "matk" : k));
  const mods: Mod[] = [];
  for (let i = 0; i < Number(n) && pool.length; i++) {
    const k = pool.splice(Math.floor(rng.next() * pool.length), 1)[0];
    mods.push({ stat: k, value: modValue(k, grade, itemLevel, rng) });
  }
  const sockets = Number(rng.weighted({ 0: 50, 1: 35, 2: 15 }));
  return { uid, tpl: tplId, qty: 1, grade, mods, sockets, refine: 0 };
}

// Drop de um monstro. O nível do equipamento acompanha a fonte (N−5 a N+3; às vezes N+5).
export function rollDrops(m: MonsterTpl, mLevel: number, pLevel: number, cls: ClassId, rng: Rng, uid: () => string): Drop[] {
  const out: Drop[] = [];
  const d = m.drops;
  if (rng.chance(d.gold)) out.push({ kind: "gold", amount: Math.round((3 + mLevel * 2.2) * rng.range(0.6, 1.5) * (m.boss ? 9 : 1)) });
  const penalty = mLevel - pLevel <= DROP_PENALTY_DIFF;
  if (penalty) return out;
  if (rng.chance(d.potHp)) out.push({ kind: "item", item: { uid: uid(), tpl: mLevel >= 10 ? "pocao-vida-m" : "pocao-vida-p", qty: m.boss ? rng.int(4, 8) : rng.int(1, 2) } });
  if (rng.chance(d.potMp)) out.push({ kind: "item", item: { uid: uid(), tpl: mLevel >= 10 ? "pocao-mana-m" : "pocao-mana-p", qty: 1 } });
  if (rng.chance(d.refine)) out.push({ kind: "item", item: { uid: uid(), tpl: "pedra-refino-baixo", qty: m.boss ? rng.int(2, 4) : 1 } });
  for (let k = 0; k < (m.boss ? 2 : 1); k++) {
    if (!rng.chance(d.equip)) continue;
    const hi = rng.chance(0.05) ? mLevel + 5 : mLevel + 3;
    let cands = EQUIP_TPLS.filter((t) => t.level >= mLevel - 5 && t.level <= hi);
    // 70% das vezes, algo que a própria classe usa (os outros servem pra vender/trocar)
    const mine = cands.filter((t) => !t.classes || t.classes.includes(cls));
    if (mine.length && rng.chance(0.7)) cands = mine;
    if (!cands.length) cands = EQUIP_TPLS.filter((t) => t.level <= hi).slice(-6);
    const t = rng.pick(cands);
    out.push({ kind: "item", item: makeEquip(t.id, t.slot!, t.level, rng, uid(), !!m.boss) });
  }
  return out;
}

import { CLASSES } from "./data/classes";
import { tpl } from "./data/items";
import { bonus } from "./data/conjuntos";
import { DESPERTAR_BASE } from "./data/fabrico";
import { ENGRAVE } from "./data/extras";
import { TRAIN_ACC, TRAIN_DMG, trainSpeed } from "./data/skills";
import { forcaDoNivel } from "./progression";
import type { ClassId, EquipSlot, Grade, ItemInstance, Primary, StatKey, Stats } from "./types";

// ------------------------------------------------------------------ nomes e formatação
export const STAT_NAMES: Record<StatKey, string> = {
  hpMax: "HP máx.",
  mpMax: "MP máx.",
  atk: "Ataque",
  atkPct: "Ataque total",
  matk: "Ataque mágico",
  def: "Defesa",
  mres: "Resistência mágica",
  acc: "Precisão",
  eva: "Esquiva",
  critRate: "Taxa crítica",
  critDmg: "Dano crítico",
  atkSpd: "Velocidade de ataque",
  moveSpd: "Velocidade de movimento",
  pen: "Penetração",
  hpRegen: "Regeneração de HP",
  mpRegen: "Regeneração de MP",
  block: "Bloqueio",
  critCap: "Limite de crítico",
  skillDmg: "Dano de habilidade",
  buffPow: "Força de buff e cura",
};
export const PCT_STATS = new Set<StatKey>(["atkPct", "mres", "critRate", "critDmg", "atkSpd", "moveSpd", "pen", "block", "critCap", "skillDmg", "buffPow"]);
export const fmtStat = (k: StatKey, v: number) => `+${PCT_STATS.has(k) ? (Math.round(v * 10) / 10).toString() + "%" : Math.round(v)} ${STAT_NAMES[k]}`;

// limites dos secundários (seção 7 do documento de design)
export const CAPS: Partial<Record<StatKey, number>> = {
  critRate: 55,
  critDmg: 150,
  atkSpd: 100,
  moveSpd: 60,
  pen: 40,
  mres: 60,
  block: 40,
  critCap: 15,
};
// teto da soma dos 4 anéis (só deles)
export const RING_CAP: Partial<Record<StatKey, number>> = { critDmg: 33, critRate: 10 };
// valor de uma gravação: pelo nível dela e pelo nível do item
export function engraveValue(stat: StatKey, lv: number, itemLevel: number) {
  const k = PCT_STATS.has(stat) ? 0.6 + (0.4 * itemLevel) / 50 : Math.max(itemLevel, 5) / 50, v = (ENGRAVE[stat]?.v[lv - 1] ?? 0) * k;
  return PCT_STATS.has(stat) ? Math.round(v * 10) / 10 : Math.max(1, Math.round(v));
}

// ------------------------------------------------------------------ grau
export const GRADES: Grade[] = ["comum", "encantado", "raro", "heroico", "lendario"];
export const GRADE_NAME: Record<Grade, string> = { comum: "Comum", encantado: "Encantado", raro: "Raro", heroico: "Heroico", lendario: "Lendário" };
// o nome como aparece pro jogador: a raridade vem na frente. O comum não leva nada, e é assim que se reconhece
export const nomeItem = (it: { tpl: string; grade?: Grade; refine?: number }) => (it.grade && it.grade !== "comum" ? `[${GRADE_NAME[it.grade]}] ` : "") + tpl(it.tpl).name + (it.refine ? ` +${it.refine}` : "");
// a maestria de quem fez (o atributo a mais da peça feita à mão) usa as mesmas raridades e cores dos itens. Não entra no nome da peça (dono, 01/01/2027)
export const NOME_MAE: Record<Grade, string> = { comum: "Comum", encantado: "Encantada", raro: "Rara", heroico: "Heroica", lendario: "Lendária" };
// item citado na conversa: ‹Espada de Ferro +3›. A ficha dele vai junto da mensagem, e quem confere que é seu é o servidor
export const citado = (it: Parameters<typeof nomeItem>[0]) => `‹${nomeItem({ ...it, grade: undefined })}›`;
export const corItem = (it: { grade?: Grade }) => GRADE_COLOR[it.grade ?? "comum"];
export const GRADE_COLOR: Record<Grade, string> = { comum: "#e8e8e8", encantado: "#6ee07a", raro: "#4aa8ff", heroico: "#c070ff", lendario: "#ffa53a" };
export const GRADE_MULT: Record<Grade, number> = { comum: 1, encantado: 2.5, raro: 4.5, heroico: 6.5, lendario: 7.9 };
// quanto o sorteio de cada bônus varia. O Lendário varia mais: o pior dele encosta num bom Heroico (no nível 20, 5 a 7% contra 4,2 a 5,7%)
export const GRADE_VARIA: Record<Grade, number> = { comum: 0.15, encantado: 0.15, raro: 0.15, heroico: 0.15, lendario: 0.17 };
// quantos bônus cada raridade traz, no mínimo e no máximo. Lendário são sempre quatro, um a mais que o melhor Heroico (dono, 01/01/2027); o antigo de três ganha o que falta ao entrar (`completa`). Nunca zero: raridade sem bônus não vale o nome
export const GRADE_BONUS: Record<Grade, [number, number]> = { comum: [0, 0], encantado: [1, 1], raro: [1, 2], heroico: [2, 3], lendario: [4, 4] };
// o grau também melhora a base
export const GRADE_BASE_BONUS: Record<Grade, number> = { comum: 0, encantado: 0.04, raro: 0.08, heroico: 0.14, lendario: 0.22 };

// refino: multiplicador da base
// até o +8 cada passo pesa; dali em diante, menos (dono, 01/01/2027: "o melhor equipamento tá duas vezes melhor que o bom, tem que ser mais contido"). +5: 1,40 · +8: 1,74 · +10: 1,82 · +15: 2,02
export const refineMult = (r = 0) => { const n = Math.min(r, 8); return 1 + n * 0.08 + (n >= 7 ? (n - 6) * 0.05 : 0) + Math.max(0, r - 8) * 0.04; };

export function emptyStats(): Stats {
  return { hpMax: 0, mpMax: 0, atk: 0, atkPct: 0, matk: 0, def: 0, mres: 0, acc: 0, eva: 0, critRate: 0, critDmg: 0, atkSpd: 0, moveSpd: 0, pen: 0, hpRegen: 0, mpRegen: 0, block: 0, critCap: 0, skillDmg: 0, buffPow: 0 };
}

// requisitos: item sem requisito cumprido não conta (fica "inativo")
export function meetsReq(item: ItemInstance, prim: Record<Primary, number>, level: number, cls: ClassId) {
  const t = tpl(item.tpl);
  if (t.level > level) return false;
  if (t.classes && !t.classes.includes(cls)) return false;
  for (const [k, v] of Object.entries(t.req ?? {}) as [Primary, number][]) if (prim[k] < v) return false;
  return true;
}

// atributos que o item adiciona (base × refino × bônus do grau + modificadores)
// a BASE: o que o modelo da peça dá, já com reforço, despertar e raridade por cima
export function itemBase(item: ItemInstance): Partial<Stats> {
  const t = tpl(item.tpl), out: Partial<Stats> = {};
  const mult = refineMult(item.refine) * (1 + (item.desp ?? 0) * DESPERTAR_BASE) * (1 + (item.grade ? GRADE_BASE_BONUS[item.grade] : 0));
  for (const [k, v] of Object.entries(t.base ?? {}) as [StatKey, number][]) out[k] = (out[k] ?? 0) + (k === "block" ? v : v * mult);
  return out;
}
// o BÔNUS: o que só esta peça tem, da raridade, da maestria de quem fez e das runas
export function itemBonus(item: ItemInstance): Partial<Stats> {
  const t = tpl(item.tpl), out: Partial<Stats> = {};
  for (const m of item.mods ?? []) out[m.stat] = (out[m.stat] ?? 0) + m.value;
  if (item.mae) out[item.mae.stat] = (out[item.mae.stat] ?? 0) + item.mae.value;
  for (const g of item.engr ?? []) {
    if (!g) continue;
    const k = g.stat === "atk" && t.base?.matk ? "matk" : g.stat; // no cajado, ataque é ataque mágico
    out[k] = (out[k] ?? 0) + engraveValue(g.stat, g.lv, t.level);
  }
  return out;
}
export function itemStats(item: ItemInstance): Partial<Stats> {
  const out = itemBase(item); for (const [k, v] of Object.entries(itemBonus(item)) as [StatKey, number][]) out[k] = (out[k] ?? 0) + v;
  return out;
}

// o mesmo item, visto por quem usa: pro Guerreiro, mana é vida
export const VIRA: Partial<Record<StatKey, StatKey>> = { mpMax: "hpMax", mpRegen: "hpRegen" };
export const statDe = (cls: ClassId, k: StatKey): StatKey => (cls === "guerreiro" && VIRA[k]) || k;
export function statsDe(cls: ClassId, st: Partial<Stats>): Partial<Stats> {
  if (cls !== "guerreiro") return st;
  const o: Partial<Stats> = {}; for (const [k, v] of Object.entries(st) as [StatKey, number][]) { const q = statDe(cls, k); o[q] = (o[q] ?? 0) + v; }
  return o;
}

// o que mais um ponto dá agora, nesta classe e neste nível
export function umPonto(cls: ClassId, level: number, prim: Record<Primary, number>, k: Primary): Partial<Stats> {
  const a = computeStats(cls, level, prim, {}).stats, b = computeStats(cls, level, { ...prim, [k]: prim[k] + 1 }, {}).stats, o: Partial<Stats> = {};
  for (const q of ["hpMax", "atk", "matk", "def", "mpMax", "acc", "eva"] as StatKey[]) if (b[q] - a[q] > 0.04) o[q] = b[q] - a[q];
  return o;
}

// ------------------------------------------------------------------ cálculo completo
// Ordem fixa: base da classe + primários → secundários base → equipamento → modificadores →
// buffs → limites. Os primários nunca entram direto no dano.
export function computeStats(
  cls: ClassId,
  level: number,
  prim: Record<Primary, number>,
  equip: Partial<Record<EquipSlot, ItemInstance>>,
  train: { weapon: number; armor: number; shield: number; crit?: number; hp?: number; eva?: number; mres?: number } = { weapon: 0, armor: 0, shield: 0 }, // crit: % a mais de crítico; hp: % a mais de vida; nível do treino da arma e do escudo; % a mais na armadura
): { stats: Stats; inactive: EquipSlot[]; sets: Record<string, number> } {
  const c = CLASSES[cls];
  const s = emptyStats();
  const { vit, int, des } = prim;
  const fr = prim.for;
  s.hpMax = c.hpBase + level * c.hpPerLevel + vit * c.hpPerVit;
  s.mpMax = c.mpBase + level * c.mpPerLevel + int * c.mpPerInt;
  // no arco e nas lâminas curtas, quem manda é a Destreza
  s.atk = des * c.ponto.des + fr * c.ponto.for + level * 1.5;
  s.matk = int * c.ponto.int + level;
  s.def = vit * 0.5 + level * 0.8;
  s.mres = int * 0.2;
  s.acc = 50 + des * 1.2 + level * 2 + train.weapon * TRAIN_ACC;
  s.eva = 10 + des * 0.8 + level;
  s.critRate = 5 + des * 0.15 + (train.crit ?? 0);
  s.critDmg = 50;
  s.atkSpd = des * 0.2 + trainSpeed(train.weapon);
  s.hpRegen = 1 + vit * 0.12 + level * 0.3;
  s.mpRegen = 1 + int * 0.15 + level * 0.2;

  const mana = s.mpMax, volta = s.mpRegen; // sem o que vem do equipamento

  const inactive: EquipSlot[] = [], ring: Partial<Stats> = {}, sets: Record<string, number> = {};
  for (const [slot, it] of Object.entries(equip) as [EquipSlot, ItemInstance][]) {
    if (!it) continue;
    if (!meetsReq(it, prim, level, cls)) {
      inactive.push(slot);
      continue;
    }
    const set = tpl(it.tpl).set;
    if (set) sets[set] = (sets[set] ?? 0) + 1;
    for (const [k, v] of Object.entries(itemStats(it)) as [StatKey, number][])
      if (slot.startsWith("ring") && RING_CAP[k]) ring[k] = (ring[k] ?? 0) + v;
      else s[k] += k === "def" && tpl(it.tpl).kind === "armor" ? v * (1 + train.armor / 100) : v;
  }
  // conjuntos: soma os degraus já alcançados de cada um
  for (const [id, n] of Object.entries(sets)) for (const [k, v] of Object.entries(bonus(id, n, !!c.magic && !(equip.weapon && tpl(equip.weapon.tpl).arm?.fisico))) as [StatKey, number][]) s[k] += v;
  for (const [k, v] of Object.entries(ring) as [StatKey, number][]) s[k] += Math.min(v, RING_CAP[k]!);
  if (s.block) s.block += train.shield * 0.1;
  s.eva *= 1 + (train.eva ?? 0) / 100;
  s.mres += train.mres ?? 0;
  const up = (1 + s.atkPct / 100) * (1 + (train.weapon * TRAIN_DMG) / 100);
  s.atk *= up;
  s.matk *= up;
  for (const [k, cap] of Object.entries(CAPS) as [StatKey, number][]) s[k] = Math.min(s[k], cap + (k === "critRate" ? Math.min(s.critCap, CAPS.critCap!) : 0));
  // o Guerreiro não tem mana: a do equipamento vira vida (statsDe), e a barra dele vai sempre até 100
  if (cls === "guerreiro") (s.hpMax += s.mpMax - mana), (s.hpRegen += s.mpRegen - volta), (s.mpMax = 100), (s.mpRegen = 0);
  s.hpMax = Math.round(s.hpMax * (1 + (train.hp ?? 0) / 100));
  s.mpMax = Math.round(s.mpMax);
  s.corte = forcaDoNivel(level);
  const gv = forcaDoNivel(level, c.cresce.vida), ga = forcaDoNivel(level, c.cresce.ataque);
  (s.hpMax = Math.round(s.hpMax * gv)), (s.hpRegen *= gv), (s.atk *= ga), (s.matk *= ga), (s.def *= forcaDoNivel(level, c.cresce.defesa));
  return { stats: s, inactive, sets };
}

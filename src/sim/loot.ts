import { aj } from "./data/aj";
import { ACCS, ENGRAVE, RARITY_W, accId, accVer, scrollId, tierOf, type Rarity } from "./data/extras";
import { EQUIP_TPLS, ITEM_TPL, tpl, type ItemTpl } from "./data/items";
import { CHANCE_LENDA, LENDAS, type Lenda } from "./data/fabrico";
import { LISO, conjuntoDe } from "./data/conjuntos";
import type { MonsterTpl } from "./data/monsters";
import { DROP_PENALTY_DIFF } from "./progression";
import { Rng } from "./rng";
import { DUPLA, DUPLA_LARGA } from "./data/calibre";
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

// Cai mais equipamento do que caía (FARTURA vezes; o chefe, três peças em vez de duas), e o que veio a mais é quase todo comum e encantado: por monstro morto, o comum caía 3,4 vezes
// menos, o encantado 2,8, o raro 1,6; o heroico desceu 15% e o lendário ficou onde estava. Mexeu num número, refaça a conta do outro (e a de `precoVenda`, em acoes.ts: comum e encantado
// vendem por menos de propósito, senão a fartura virava chuva de ouro)
const FARTURA = 2.94;
export function rollGrade(rng: Rng, boss = false): Grade {
  if (boss) return rng.weighted({ encantado: 163, raro: 90, heroico: 28.5 * aj("g/raros"), lendario: 8 * aj("g/raros") }) as Grade;
  return rng.weighted({ comum: 204, encantado: 70, raro: 16, heroico: 3.4 * aj("g/raros"), lendario: aj("g/raros") });
}

// quem vence uma masmorra de grupo leva, na primeira vez do dia, uma peça que a própria classe usa: rara ou melhor, do nível do lugar (ou do seu, se for menor)
export function premioDaMasmorra(nv: number, cls: ClassId, nivel: number, rng: Rng, uid: string): ItemInstance {
  const teto = Math.min(nv + 3, Math.max(nivel, 1)), serve = (de: number) => EQUIP_TPLS.filter((t) => t.slot && t.level <= teto && t.level >= de && (!t.classes || t.classes.includes(cls))), l = serve(teto - 6), t = rng.pick(l.length ? l : serve(0));
  return makeEquip(t.id, t.slot!, t.level, rng, uid, true, rng.weighted({ raro: 80, heroico: 16, lendario: 4 }) as Grade);
}
export function makeEquip(tplId: string, slot: EquipSlot, itemLevel: number, rng: Rng, uid: string, boss = false, fixa?: Grade): ItemInstance {
  const grade = fixa ?? rollGrade(rng, boss);
  const mods = sorteia(slot, tplId, grade, itemLevel, rng.int(...GRADE_BONUS[grade]), rng);
  const sockets = Number(rng.weighted({ 0: 50, 1: 35, 2: 15 }));
  return { uid, tpl: tplId, qty: 1, grade, mods, sockets, refine: 0 };
}
// bloqueio só em quem bloqueia: escudo e broquel. Nas outras peças da mão esquerda ele não faria nada
export const bonusDe = (slot: EquipSlot, tplId: string): StatKey[] => (MOD_POOL[slot] ?? []).filter((k) => k !== "block" || !!tpl(tplId).base?.block);
function sorteia(slot: EquipSlot, tplId: string, grade: Grade, itemLevel: number, n: number, rng: Rng, ja: Mod[] = []): Mod[] {
  // cajado sorteia ataque mágico no lugar do físico
  const pool = [...bonusDe(slot, tplId), ...(MAIS[slot] ?? [])].map((k) => (k === "atk" && tpl(tplId).base?.matk ? "matk" : k)).filter((k) => !ja.some((m) => m.stat === k));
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
  // peça feita antes de existir a maestria: ganha a dela, verde
  if (it.por && !it.mae && t.slot) { let h = 7; for (const c of it.uid + it.tpl) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (it.mae = maestria(t.slot, t.level, 0, 0, new Rng(h >>> 0), "encantado")), completa(it), true; }
  if (n <= 0 || !t.slot || !["weapon", "armor", "shield"].includes(t.kind)) return false;
  let h = 2166136261;
  for (const c of it.uid + it.tpl) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  it.mods = [...(it.mods ?? []), ...sorteia(t.slot, it.tpl, g!, t.level, n, new Rng(h >>> 0), it.mods)];
  return true;
}
// Ouro que cai, no meio da faixa. Cresce mais que o nível porque o preço das peças também cresce: quando era só `3 + 2,2 × nível`, no 20 a venda de item já dava quase
// cinco vezes o ouro caído, e no 50, nove. Junto com `precoVenda` pela metade, os dois ficaram parecidos. Em 01/01/2027 a venda caiu pela metade de novo (dono), e a moeda passou a ser a maior parte (npm run itens mede)
export const ouroDe = (n: number) => (3 + 2.6 * n * (1 + n / 20)) * aj("g/ouro");
const frasco = (n: number) => (n >= 42 ? "f" : n >= 28 ? "g" : n >= 18 ? "r" : n >= 10 ? "m" : "p"); // o tamanho do frasco acompanha o nível do monstro
function pesado<T>(l: T[], w: (t: T) => number, rng: Rng): T {
  let k = rng.next() * l.reduce((s, q) => s + w(q), 0);
  for (const q of l) if ((k -= w(q)) <= 0) return q;
  return l[l.length - 1];
}
// ------------------------------------------------------------------ maestria
// Toda peça feita à mão traz a maestria de quem fez: um atributo a mais, por fora dos bônus da raridade da peça, com raridade própria. É o que o monstro não larga.
// `folga`: níveis de ofício acima da receita. `capricho` (0 a 3): achados raros gastos na hora. Os dois melhoram a chance; a folga, também a força
export const MAE_POOL: Partial<Record<EquipSlot, StatKey[]>> = {
  weapon: ["atkPct", "atkPct", "critRate", "critDmg", "pen", "atkSpd"], head: ["hpMax", "def", "mres"], chest: ["hpMax", "hpMax", "def", "mres"],
  legs: ["hpMax", "def", "mres"], shoulders: ["atkPct", "critDmg", "hpMax"], hands: ["atkPct", "critRate", "atkSpd"], feet: ["moveSpd", "eva", "hpMax"],
};
export const CAPRICHO = [0, 1, 3, 6]; // achados raros que cada grau de capricho pede
export const chanceMaestria = (folga: number, capricho: number) => {
  const p = Math.min(30, Math.max(0, folga)) + capricho * 14, lendario = Math.round((0.5 + p * 0.06) * 10) / 10, heroico = Math.round(4 + p * 0.3), raro = Math.round(20 + p * 0.45);
  return { encantado: Math.round((100 - lendario - heroico - raro) * 10) / 10, raro, heroico, lendario };
};
export const forcaMaestria = (folga: number) => 1 + 0.01 * Math.min(25, Math.max(0, folga)); // até 25% acima de um bônus comum da mesma raridade
export function maestria(slot: EquipSlot, nivel: number, folga: number, capricho: number, rng: Rng, fixa?: Grade): NonNullable<ItemInstance["mae"]> {
  const grade = fixa ?? (rng.weighted(chanceMaestria(folga, capricho)) as Grade), stat = rng.pick(MAE_POOL[slot] ?? (["hpMax"] as StatKey[])), v = modValue(stat, grade, nivel, rng) * forcaMaestria(folga);
  return { stat, grade, value: PCT_STATS.has(stat) ? Math.round(v * 10) / 10 : Math.round(v) };
}
// Feito à mão: nunca sai comum, e já vem com um encaixe. `folga`: quantos níveis de ofício a mais do que a receita pede
export const chanceObra = (folga: number) => ({ raro: Math.min(45, 15 + folga * 1.5), heroico: Math.min(10, 1 + folga * 0.45), dois: Math.min(50, 20 + folga * 1.5) });
export function fabrica(tplId: string, folga: number, rng: Rng, uid: string, por: string, capricho = 0): ItemInstance {
  const t = tpl(tplId), c = chanceObra(folga), x = rng.next() * 100, grade: Grade = x < c.heroico ? "heroico" : x < c.heroico + c.raro ? "raro" : "encantado";
  return { uid, tpl: tplId, qty: 1, grade, mods: sorteia(t.slot!, tplId, grade, t.level, rng.int(...GRADE_BONUS[grade]), rng), sockets: rng.chance(c.dois / 100) ? 2 : 1, refine: 0, por, mae: maestria(t.slot!, t.level, folga, capricho, rng) };
}
// a lendária vem na forma de uma das armas da classe, adormecida
export function lendaria(l: Lenda, cls: ClassId, rng: Rng, uid: string): ItemInstance {
  const t = rng.pick(Object.values(ITEM_TPL).filter((q) => q.fonte === "lenda" && q.kind === "weapon" && q.id.endsWith(`-${l.id}`) && q.classes!.includes(cls)));
  return { uid, tpl: t.id, qty: 1, grade: "lendario", mods: sorteia("weapon", t.id, "lendario", t.level, rng.int(...GRADE_BONUS.lendario), rng), sockets: 1, refine: 0, desp: 0 };
}
// As peças que ficaram pra trás: espaço vazio, ou com coisa de uns cinco níveis abaixo do dono e do bicho. O sorteio puxa pra elas, pra ninguém chegar no 20 vestido de 10 por azar
export function atrasadas(equip: Partial<Record<EquipSlot, ItemInstance | null>>, nivel: number, mLevel: number, cls: ClassId): EquipSlot[] {
  const alvo = Math.min(nivel, mLevel) - 4;
  return (["weapon", "head", "chest", "shoulders", "hands", "legs", "feet"] as EquipSlot[]).filter((s) => (equip[s] ? tpl(equip[s]!.tpl).level : 0) < alvo && EQUIP_TPLS.some((t) => t.slot === s && (!t.classes || t.classes.includes(cls))));
}
// quantas vezes o sorteio fica só na classe (`cls`). Contando o que já viria dela por acaso, dá umas 6 em 10 sozinho e 5 em 10 em grupo (com peça atrasada, 7 em 10):
// ajuda, mas sempre cai coisa dos outros, pra trocar e vender. Foi pedido do dono que não passasse disso
export const DA_CLASSE = { so: 0.5, grupo: 0.4 };
const ARMA_CAI = 0.6; // eram 17 armas e escudos por nível, e agora são 28: cada uma cai menos, e a parte das armaduras continua a mesma
const PUXA = 0.3; // quantas vezes o sorteio vai pra uma peça atrasada, quando há
// Chance por abate: [no mapa, dentro de masmorra e gruta, raro e líder, chefe]. Baixa de propósito: mata-se de 200 a 550 por hora (dono, 01/01/2027: "o nosso jogo tem que ter números extremamente baixos")
export const NUCLEO_CAI: [number, number, number, number] = [0.001, 0.003, 0.03, 0.1], ACC_CAI: [number, number, number, number] = [0.0005, 0.002, 0.03, 0.08], ACC_DESDE = 8;
// Drop de um monstro. O nível do equipamento acompanha a fonte (N−5 a N+3; às vezes N+5).
export function rollDrops(m: MonsterTpl, mLevel: number, pLevel: number, cls: ClassId, rng: Rng, uid: () => string, ess = 1, falta: EquipSlot[] = [], daClasse = DA_CLASSE.grupo, dentro = false): Drop[] {
  const out: Drop[] = [];
  const d = m.drops;
  if (rng.chance(d.gold)) out.push({ kind: "gold", amount: Math.round(ouroDe(mLevel) * rng.range(0.6, 1.5) * (m.boss ? 9 : 1)) });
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
  const raroL = m.rare || m.lider, chance = (q: [number, number, number, number]) => q[B ? 3 : raroL ? 2 : dentro ? 1 : 0];
  mat(`nucleo-${tier}`, chance(NUCLEO_CAI));
  mat(`bencao-${tier}`, B ? 0.18 : 0.0025);
  mat(`solvente-${tier}`, B ? 0.18 : 0.0025);
  mat(`precisao-${tier}`, B ? 0.08 : 0.0004);
  mat(`cinzel-${tier}`, D ? 0.2 : B ? 0.04 * B : mLevel >= 15 ? 0.0008 : 0);
  if (D && tier !== "baixo") mat("cinzel-baixo", 0.35);
  mat(`essencia-pura-${tier}`, B ? 0.05 * B : 0);
  const lenda = m.boss && LENDAS.find((l) => l.chefe === m.id);
  if (lenda && rng.chance(CHANCE_LENDA)) out.push({ kind: "item", item: lendaria(lenda, cls, rng, uid()) });
  // acessórios e capas: cada fonte tem os seus, na versão certa
  if (mLevel >= ACC_DESDE) mat(accId(rng.pick(ACCS).id, accVer(mLevel)), chance(ACC_CAI));
  for (const q of m.relics ?? []) if (rng.chance(q.p)) mat(accId(rng.pick(ACCS.filter((a) => a.from === q.from)).id, q.v), 1);
  const pecas = d.equip * farto * FARTURA * aj("g/itens"), quantas = m.boss ? (m.garimpo ? 4 : 3) : Math.floor(pecas) + (rng.chance(pecas % 1) ? 1 : 0);
  for (let k = 0; k < quantas; k++) {
    if (m.boss && !rng.chance(d.equip)) continue;
    const hi = rng.chance(0.05) ? mLevel + 5 : mLevel + 3;
    let cands = EQUIP_TPLS.filter((t) => t.level >= mLevel - (m.garimpo ? 10 : 5) && t.level <= hi);
    // o conjunto da casa: boa parte do que cai é dele, pra dar pra fechar as seis peças caçando no mesmo lugar
    const casa = m.tesouro && m.tesouro[1] !== "-" ? m.tesouro[1] : conjuntoDe(mLevel), da = EQUIP_TPLS.filter((t) => (casa ? t.set === casa && t.level <= mLevel + 5 : t.level === LISO && !t.set && !t.fonte));
    if (da.length && rng.chance(m.tesouro ? 0.55 : 0.4)) cands = da;
    // o que falta em quem matou, e que já dá pra vestir
    if (falta.length && rng.chance(PUXA)) { const s = rng.pick(falta), serve = (l: ItemTpl[]) => l.filter((t) => t.slot === s && t.level <= pLevel && (!t.classes || t.classes.includes(cls))), q = serve(cands).length ? serve(cands) : serve(EQUIP_TPLS.filter((t) => t.level >= mLevel - 5 && t.level <= hi)); if (q.length) cands = q; }
    // quase sempre, algo que a própria classe usa (os outros servem pra vender/trocar)
    const mine = cands.filter((t) => !t.classes || t.classes.includes(cls));
    if (mine.length && rng.chance(daClasse)) cands = mine;
    if (!cands.length) cands = EQUIP_TPLS.filter((t) => t.level <= hi).slice(-6);
    // peça de conjunto e arma de masmorra ou covil caem bem menos que o comum da faixa; no chefe, mais
    const t = pesado(cands, (q) => (q.slot === "weapon" ? ARMA_CAI : 1) * (m.tesouro && (q.set === m.tesouro[1] || (q.fonte && q.id.endsWith(`-${m.tesouro[0]}`))) ? (m.boss ? 5 : 1.6) * ((m.tesouro[0] === "cordoaria" && /bow/.test(q.weaponVisual?.type ?? "")) || (m.tesouro[0] === "castelo" && q.weaponVisual?.esq !== undefined) || (m.tesouro[0] === "ferrovale" && /greatsword|axe|mace|bell/.test(q.weaponVisual?.type ?? "")) ? 2.5 : 1) : q.set && q.level > 1 ? (m.boss ? 0.6 : 0.16) : q.fonte === "covil" ? (m.boss ? 0.4 : 0.05) : q.fonte ? (m.boss ? 0.6 : 0.12) : 1), rng);
    out.push({ kind: "item", item: makeEquip(t.id, t.slot!, t.level, rng, uid(), !!m.boss, DUPLA.has(m.id) ? (rng.weighted(DUPLA_LARGA) as Grade) : undefined) });
  }
  return out;
}

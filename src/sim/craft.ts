import { aj } from "./data/aj";
import type { Character } from "./character";
import { ENGRAVE, ONLY_ENGRAVED, tierOf } from "./data/extras";
import { DESPERTAR, LENDA, type Lenda } from "./data/fabrico";
import { ITEM_TPL, tpl } from "./data/items";
import { gasta, quanto } from "./coleta";
import { GRAUS, NIVEL_T, RECURSO, materia } from "./data/oficios";
import { MOD_POOL, bonusDe } from "./loot";
import type { Rng } from "./rng";
import { engraveValue } from "./stats";
import type { EquipSlot, ItemInstance, StatKey, Tier } from "./types";

// Ferreiro e Gravador (REGRAS.md, seção 12). O item nunca quebra: no refino ele pode voltar de
// nível; na runa só se perde o material.

// Até o +5 quase não falha, até o +10 é teimosia, e dali pra cima é o fim do jogo: cada passo é um acontecimento, e o +15 leva em média umas
// 190 tentativas protegidas só do +10 em diante. Quem chegou ao +10 não desce mais dele.
export const REFINE_MAX = 15, REFINE_PISO = 10;
const CHANCE = [100, 100, 95, 85, 75, 60, 40, 30, 22, 15, 10, 7, 4.5, 2.5, 1];
export const STONES = [1, 1, 2, 2, 3, 4, 5, 6, 8, 10, 12, 15, 18, 22, 26];
export const refinable = (it: ItemInstance) => ["weapon", "armor"].includes(tpl(it.tpl).kind);
// pra onde volta quando falha, sem a Bênção
export const fallTo = (r: number) => (r <= 2 ? r : r <= REFINE_PISO ? (r === REFINE_PISO ? r : r - 1) : REFINE_PISO);
// quantas Bênçãos seguram o nível nesta tentativa (0: não precisa)
export const bencaosPra = (r: number) => (fallTo(r) === r ? 0 : r > REFINE_PISO ? 3 : 1);
// Precisão e Óleo somam pontos até o +10; dali em diante aumentam a chance em proporção (10 pontos em cima de 1% acabariam com a graça)
export const chanceRefino = (r: number, o: { precise?: boolean; oil?: boolean } = {}) => Math.min(100, (r < REFINE_PISO ? (CHANCE[r] ?? 0) + (o.precise ? 10 : 0) + (o.oil ? 3 : 0) : (CHANCE[r] ?? 0) * (o.precise ? 1.3 : 1) * (o.oil ? 1.1 : 1)) * aj("g/refino"));
export const stoneOf = (it: ItemInstance) => `pedra-refino-${tierOf(tpl(it.tpl).level)}`;
export function refineCost(it: ItemInstance, r = it.refine ?? 0) {
  const L = tpl(it.tpl).level;
  return { chance: CHANCE[r] ?? 0, stones: STONES[r] ?? 0, gold: Math.round((30 + L * 12 + L * L * 0.5) * (1 + r * 0.6)) };
}
// Do +7 em diante, ouro não basta: cada tentativa pede Núcleo de Reforço, que só cai de inimigo (dono, 01/01/2027: "se ele tiver muito ouro, ele consegue colocar tudo até o infinito").
// Do +13 em diante, também dois achados raros do material da peça e uma Relíquia. Dando certo ou não, gasta
const NUCLEOS = [0, 0, 0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 3, 3, 3];
export const RARO_DE = 12;
export const nucleoOf = (it: ItemInstance) => `nucleo-${tierOf(tpl(it.tpl).level)}`;
export const achadoOf = (it: ItemInstance) => { const t = tpl(it.tpl); return `${materia(t.id, t.slot!, t.classes).achado}-${[...GRAUS].reverse().find((g) => NIVEL_T[g] <= t.level) ?? "cru"}`; };
export function extraRefino(it: ItemInstance, r = it.refine ?? 0): [string, number][] {
  const l: [string, number][] = NUCLEOS[r] ? [[nucleoOf(it), NUCLEOS[r]]] : [];
  return r >= RARO_DE ? [...l, [achadoOf(it), 2], [reliquiaDe(it), 1]] : l;
}
export const faltaTxt = (id: string) => (id.startsWith("nucleo-") ? "Falta Núcleo de Reforço." : id.startsWith("reliquia-") ? "Falta Relíquia." : `Falta ${RECURSO[id]?.nome ?? "material"}.`);
export type CraftResult = { ok: false; reason: string } | { ok: true; done: boolean; text: string };
const no = (reason: string): CraftResult => ({ ok: false, reason });

export function refine(ch: Character, uid: string, o: { bless?: boolean; precise?: boolean; oil?: boolean }, rng: Rng): CraftResult {
  const it = ch.find(uid);
  if (!it || !refinable(it)) return no("Isto não se refina.");
  const r = it.refine ?? 0, c = refineCost(it), stone = stoneOf(it), t = tierOf(tpl(it.tpl).level);
  if (r >= REFINE_MAX) return no("Já está no máximo.");
  if (!ITEM_TPL[stone] || quanto(ch, stone) < c.stones) return no("Faltam Pedras de Refino.");
  if (ch.d.gold < c.gold) return no("Ouro insuficiente.");
  const mais = extraRefino(it), falta = mais.find(([id, n]) => quanto(ch, id) < n);
  if (falta) return no(faltaTxt(falta[0]));
  const nb = bencaosPra(r);
  if (o.bless && quanto(ch, `bencao-${t}`) < nb) return no(nb > 1 ? `Neste nível são ${nb} Pergaminhos de Bênção.` : "Você não tem Pergaminho de Bênção.");
  if (o.precise && !quanto(ch, `precisao-${t}`)) return no("Você não tem Pergaminho de Precisão.");
  if (o.oil && !quanto(ch, `oleo-tempera-${t}`)) return no("Você não tem Óleo de Têmpera.");
  ch.d.gold -= c.gold;
  gasta(ch, stone, c.stones);
  for (const [id, n] of mais) gasta(ch, id, n);
  if (o.oil) gasta(ch, `oleo-tempera-${t}`, 1);
  if (o.bless && nb) gasta(ch, `bencao-${t}`, nb);
  if (o.precise) gasta(ch, `precisao-${t}`, 1);
  const done = rng.chance(chanceRefino(r, o) / 100);
  const to = done ? r + 1 : o.bless ? r : fallTo(r);
  it.refine = to;
  ch.recompute();
  const n = tpl(it.tpl).name;
  return { ok: true, done, text: done ? `${n} agora é +${to}!` : to < r ? `Falhou. ${n} voltou para +${to}.` : `Falhou. ${n} continua +${to}.` };
}

// ------------------------------------------------------------------ passar o reforço
// A arma nova não obriga a recomeçar: o reforço da velha vai pra ela, mais fraco (2 níveis; 3 a partir do +11), e a velha volta pra +0. Custa o
// ouro, as pedras e os Núcleos de todos os passos até ali, no nível da peça nova, e do +8 em diante uma Relíquia por nível (e os achados raros do +13 em diante). Só entre peças do mesmo lugar do
// corpo, e pra uma até 10 níveis acima: senão se reforçava barato a peça do nível 1 e se passava tudo pra do 50.
export const PASSA_PERDE = 2, PASSA_SALTO = 10;
export const reliquiaDe = (it: ItemInstance) => `reliquia-${tierOf(tpl(it.tpl).level)}`;
export const custoPassa = (de: ItemInstance, para: ItemInstance) => {
  const r = (de.refine ?? 0) - PASSA_PERDE - ((de.refine ?? 0) > REFINE_PISO ? 1 : 0);
  let stones = 0, gold = 0; const mais = new Map<string, number>(), rel = Math.max(0, r - 7);
  for (let k = 0; k < r; k++) { const c = refineCost(para, k); (stones += c.stones), (gold += c.gold); for (const [id, n] of extraRefino(para, k)) if (id !== reliquiaDe(para)) mais.set(id, (mais.get(id) ?? 0) + n); }
  if (rel) mais.set(reliquiaDe(para), rel);
  return { r, stones, gold, reliquias: rel, mais: [...mais] };
};
export function impedePassar(ch: Character, de: ItemInstance, para: ItemInstance): string | null {
  const a = tpl(de.tpl), b = tpl(para.tpl);
  if (de.uid === para.uid || !refinable(de) || !refinable(para) || a.slot !== b.slot) return "As duas peças têm que ser do mesmo lugar do corpo.";
  if (custoPassa(de, para).r <= (para.refine ?? 0)) return "A outra peça não ganharia nada.";
  if (b.level > a.level + PASSA_SALTO) return `Só passa pra uma peça até ${PASSA_SALTO} níveis acima.`;
  const c = custoPassa(de, para);
  if (!ITEM_TPL[stoneOf(para)] || quanto(ch, stoneOf(para)) < c.stones) return "Faltam Pedras de Refino.";
  const falta = c.mais.find(([id, n]) => quanto(ch, id) < n);
  if (falta) return faltaTxt(falta[0]);
  return ch.d.gold < c.gold ? "Ouro insuficiente." : null;
}
export function passaReforco(ch: Character, deUid: string, paraUid: string): CraftResult {
  const de = ch.find(deUid), para = ch.find(paraUid), nao = de && para ? impedePassar(ch, de, para) : "Você não tem essa peça.";
  if (!de || !para || nao) return no(nao!);
  const c = custoPassa(de, para);
  ch.d.gold -= c.gold;
  gasta(ch, stoneOf(para), c.stones);
  for (const [id, n] of c.mais) gasta(ch, id, n);
  (para.refine = c.r), (de.refine = 0);
  ch.recompute();
  return { ok: true, done: true, text: `${tpl(para.tpl).name} agora é +${c.r}!` };
}

// ------------------------------------------------------------------ encaixes
export const socketed = (it: ItemInstance) => refinable(it);
// quais atributos este item aceita gravar ("atk" vira ataque mágico no cajado)
export function engravable(it: ItemInstance): StatKey[] {
  const s = tpl(it.tpl).slot;
  return s ? ([...new Set([...bonusDe(s, it.tpl), ...(ONLY_ENGRAVED[s] ?? [])])] as StatKey[]).filter((k) => ENGRAVE[k]) : [];
}
// o que uma runa dá, dito antes de gravar: em que peças entra, e quanto dá em item deste nível, do nível 1 ao 4 da runa
export const ondeEntra = (k: StatKey): EquipSlot[] => (["weapon", "head", "shoulders", "chest", "hands", "legs", "feet"] as EquipSlot[]).filter((s) => (MOD_POOL[s] ?? []).includes(k) || (ONLY_ENGRAVED[s] ?? []).includes(k));
export const NIVEIS_RUNA: Partial<Record<Tier, [number, number]>> = { baixo: [1, 19], medio: [20, 39], alto: [40, 50] };
export const daRuna = (k: StatKey, nivel: number) => [1, 2, 3, 4].map((lv) => engraveValue(k, lv, nivel));
export const ESS_MAX = 10;
export const engraveChance = (ess: number) => 35 + 6 * ess; // 1 → 41%, 10 → 95%
// chance de cada nível quando dá certo
export function levelOdds(ess: number, pure: boolean): [number, number, number, number] {
  const w = [12 - ess, 2 + ess * 0.8, ess * 0.55], s = w[0] + w[1] + w[2];
  return pure ? [0, 0, 65, 35] : [(w[0] / s) * 100, (w[1] / s) * 100, (w[2] / s) * 100, 0];
}
export const engraveGold = (it: ItemInstance) => Math.round(80 + tpl(it.tpl).level * 22);

export function engrave(ch: Character, uid: string, i: number, scroll: string, ess: number, pure: boolean, rng: Rng): CraftResult {
  const it = ch.find(uid), s = ITEM_TPL[scroll], g = it && engraveGold(it);
  if (!it || !s?.engrave || !socketed(it)) return no("Isto não recebe runa.");
  const t = tierOf(tpl(it.tpl).level), e = `essencia-${t}`, p = `essencia-pura-${t}`;
  if (i >= (it.sockets ?? 0) || i < 0) return no("Este encaixe não existe.");
  if (it.engr?.[i]) return no("Este encaixe já tem runa. Use o Solvente antes.");
  if (s.tier !== t) return no("Esta runa é de outro nível de item.");
  if (!engravable(it).includes(s.engrave)) return no("Este atributo não entra neste tipo de item.");
  if (it.engr?.some((q) => q?.stat === s.engrave)) return no("Este item já tem essa runa.");
  ess = Math.max(1, Math.min(ESS_MAX, Math.round(ess)));
  if (!quanto(ch, scroll)) return no("Você não tem essa runa.");
  if (quanto(ch, e) < ess) return no("Falta Essência Rúnica.");
  if (pure && !quanto(ch, p)) return no("Você não tem Essência Pura.");
  if (ch.d.gold < g!) return no("Ouro insuficiente.");
  ch.d.gold -= g!;
  gasta(ch, scroll, 1);
  gasta(ch, e, ess);
  if (pure) gasta(ch, p, 1);
  if (!rng.chance(engraveChance(ess) / 100)) return { ok: true, done: false, text: "A runa trincou. Ela e a essência se perderam." };
  const o = levelOdds(ess, pure);
  let roll = rng.next() * 100, lv = 1;
  for (let k = 0; k < 4; k++) if ((roll -= o[k]) <= 0 && o[k] > 0) { lv = k + 1; break; }
  it.engr ??= [];
  while (it.engr.length < it.sockets!) it.engr.push(null);
  it.engr[i] = { stat: s.engrave, lv };
  ch.recompute();
  return { ok: true, done: true, text: `A runa pegou, no nível ${lv}!` };
}
export function chisel(ch: Character, uid: string): CraftResult {
  const it = ch.find(uid);
  if (!it || !socketed(it)) return no("O Cinzel não serve nisto.");
  const c = `cinzel-${tierOf(tpl(it.tpl).level)}`;
  if (it.chis) return no("Este item já foi cinzelado.");
  if (!quanto(ch, c)) return no("Você não tem um Cinzel.");
  gasta(ch, c, 1);
  it.chis = true;
  it.sockets = (it.sockets ?? 0) + 1;
  return { ok: true, done: true, text: `${tpl(it.tpl).name} ganhou um encaixe.` };
}
// ------------------------------------------------------------------ despertar (armas lendárias): nunca falha, custa trabalho
export const lendaDe = (id: string): Lenda | null => (tpl(id).fonte === "lenda" ? LENDA[id.slice(id.lastIndexOf("-") + 1)] ?? null : null);
export function impedeDespertar(ch: Character, it: ItemInstance): string | null {
  const p = DESPERTAR[it.desp ?? 0];
  if (!lendaDe(it.tpl)) return "Só arma lendária desperta.";
  if (!p) return "Ela já está desperta por inteiro.";
  if (p.custa.some(([id, n]) => quanto(ch, id) < n)) return "Falta material.";
  return ch.d.gold < p.ouro ? "Ouro insuficiente." : null;
}
export function desperta(ch: Character, uid: string): CraftResult {
  const it = ch.find(uid), nao = it ? impedeDespertar(ch, it) : "Você não tem essa arma.";
  if (!it || nao) return no(nao!);
  const n = it.desp ?? 0, p = DESPERTAR[n], l = lendaDe(it.tpl)!;
  for (const [id, q] of p.custa) gasta(ch, id, q);
  ch.d.gold -= p.ouro;
  it.desp = n + 1;
  if (n === 2) it.sockets = (it.sockets ?? 0) + 1;
  ch.recompute();
  return { ok: true, done: true, text: n + 1 >= DESPERTAR.length ? `${l.nome} despertou por inteiro!` : `${tpl(it.tpl).name}: ${n + 1}º passo do despertar.${n === 2 ? " Um encaixe se abriu." : ""}` };
}
export function dissolve(ch: Character, uid: string, i: number): CraftResult {
  const it = ch.find(uid);
  if (!it?.engr?.[i]) return no("Este encaixe já está vazio.");
  const c = `solvente-${tierOf(tpl(it.tpl).level)}`;
  if (!quanto(ch, c)) return no("Você não tem Solvente.");
  gasta(ch, c, 1);
  it.engr[i] = null;
  ch.recompute();
  return { ok: true, done: true, text: "O encaixe está limpo." };
}

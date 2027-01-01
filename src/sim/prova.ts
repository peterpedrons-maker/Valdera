import type { TileWorld } from "./tiles";
import { Character, newCharacter, type CharacterData } from "./character";
import { CONJUNTO } from "./data/conjuntos";
import { ITEM_TPL, type ItemTpl } from "./data/items";
import { ehClassica, SUB_NV } from "./data/classico";
import { LEVA_2 } from "./data/skills-leva2";
import { LEVA_3 } from "./data/skills-leva3";
import { donsDe, pontosDom } from "./data/talentos";
import { PATHS, isPath, SKILL, SKILL_MAX, classSkills } from "./data/skills";
import { makeEquip } from "./loot";
import { Rng } from "./rng";
import type { ClassId, EquipSlot, Primary, Stats } from "./types";

// Campo de Prova: monta um personagem pronto de qualquer classe e nível, pra experimentar os monstros antes de
// existirem os mapas e os equipamentos deles. Nada aqui vai pro save.

// peça de um nível que ainda não tem item próprio (depois do 40): a reta das fórmulas de items.ts levada adiante
function ahead(a: ItemTpl, b: ItemTpl, L: number): ItemTpl {
  const id = `prova-${b.id}-${L}`;
  if (ITEM_TPL[id]) return ITEM_TPL[id];
  const base: Partial<Stats> = {};
  for (const [k, v] of Object.entries(b.base ?? {}) as [keyof Stats, number][]) base[k] = k === "block" ? Math.min(40, v + (L - b.level) * 0.3) : Math.round(v + ((v - (a.base?.[k] ?? 0)) / Math.max(1, b.level - a.level)) * (L - b.level));
  return (ITEM_TPL[id] = { ...b, id, icon: b.icon ?? b.id, level: L, base, req: {}, price: 0, name: `${b.name.replace(/ (de|do|da) .*$/, "")} de Prova`, set: undefined, desc: `Peça de treino do nível ${L}: só existe no Campo de Prova.` });
}
const WANT: Record<ClassId, Partial<Record<Primary, number>>> = {
  guerreiro: { for: 5, vit: 4, des: 1 }, paladino: { for: 4, vit: 5, des: 1 }, cacador: { des: 6, vit: 3, for: 1 }, barbaro: { for: 5, vit: 4, des: 1 }, mago: { int: 6, vit: 4 }, clerigo: { int: 5, vit: 5 }, bardo: { int: 5, vit: 3, des: 2 }, ladino: { des: 6, vit: 3, for: 1 },
};

const daClasse = (cls: ClassId) => Object.values(ITEM_TPL).filter((t) => t.slot && t.kind !== "acc" && !t.id.startsWith("prova-") && (!t.classes || t.classes.includes(cls)));
const tipo = (id: string) => id.replace(/-.*/, "");
export const armasDe = (cls: ClassId) => daClasse(cls).filter((t) => t.arm && t.level === 1).map((t) => tipo(t.id));
export interface Opcao { id: string; nome: string; nivel: number }
// o que dá pra vestir no Campo de Prova: cada faixa e cada conjunto; cada arma do tipo escolhido
export const roupasDe = (cls: ClassId): Opcao[] => daClasse(cls).filter((t) => t.slot === "chest").map((t) => ({ id: t.id.replace("chest-", ""), nome: t.set ? `Conjunto ${CONJUNTO[t.set].de}` : t.faixa!, nivel: t.level })).sort((a, b) => a.nivel - b.nivel);
export const laminasDe = (cls: ClassId, second: boolean | number = false): Opcao[] => daClasse(cls).filter((t) => t.arm && tipo(t.id) === armasDe(cls)[Number(second)]).map((t) => ({ id: t.id.replace(/^[^-]+-/, ""), nome: t.name, nivel: t.level })).sort((a, b) => a.nivel - b.nivel);

// `o` escolhe a roupa e a arma (sem ele, as do nível mais alto que o personagem alcança) e o caminho (0 ou 1)
export const PROVA = { dons: true, leva3: true, dois: true }; // as medidas desligam pra comparar com o que era antes
export function fighter(cls: ClassId, L: number, second: boolean | number = false, o: { roupa?: string; arma?: string; via?: number; livre?: boolean; medio?: boolean } = {}): CharacterData {
  const d = newCharacter("Aprendiz", cls), ch = new Character(d);
  d.prova = true;
  if (o.livre) d.livre = true;
  for (let i = 1; i < L; i++) ch.gainXp(ch.xpNeed);
  const via0 = PATHS[cls]![o.via ?? 0].id; // em que caminho ele põe os pontos. As habilidades dos dois chegam igual
  if (ehClassica(cls) && (o.livre || L >= SUB_NV)) ch.poeSub(via0);
  // equipamento da classe: o de verdade até o 40, projetado daí pra frente
  const arm = armasDe(cls)[Number(second)] ?? armasDe(cls)[0], tudo = daClasse(cls);
  const need: Partial<Record<Primary, number>> = {};
  for (const slot of ["weapon", "head", "chest", "shoulders", "hands", "legs", "feet"] as EquipSlot[]) {
    const l = tudo.filter((t) => t.slot === slot && t.level <= L && (!o.medio || !t.set) && (slot !== "weapon" || tipo(t.id) === arm)).sort((a, b) => a.level - b.level);
    if (!l.length) continue;
    let t = l[l.length - 1];
    const quer = slot === "weapon" ? o.arma : o.roupa, sua = quer && l.find((q) => q.id === `${slot === "weapon" ? arm : slot}-${quer}`);
    if (sua) t = sua;
    else if (L > 40 && !o.medio) t = ahead(l.find((q) => q.level === 10) ?? l[0], t, L);
    for (const [k, v] of Object.entries(t.req ?? {}) as [Primary, number][]) need[k] = Math.max(need[k] ?? 0, v);
    // MÉDIO (mundo de teste): peça rara comum do nível, com os bônus que costumam vir e um reforço de meio de caminho
    if (o.medio) d.equip[slot] = { ...makeEquip(t.id, slot, t.level, new Rng(77 + L * 13 + slot.length), ch.uid(), false, L < 10 ? "encantado" : "raro"), sockets: 0, refine: Math.min(5, Math.floor(L / 8)) };
    else d.equip[slot] = { uid: ch.uid(), tpl: t.id, qty: 1, grade: L >= 40 ? "raro" : L >= 15 ? "encantado" : "comum", mods: [], sockets: 0, refine: Math.min(8, Math.floor(L / 11)) };
  }
  for (const [k, v] of Object.entries(need) as [Primary, number][]) while (ch.prim[k] < v && ch.allocate(k));
  // o resto dos pontos na proporção da classe
  const w = Object.entries(WANT[cls]) as [Primary, number][];
  while (d.points > 0) {
    const [k] = w.sort((a, b) => d.alloc[a[0]] / a[1] - d.alloc[b[0]] / b[1])[0];
    if (!ch.allocate(k)) break;
  }
  // divide os pontos entre as de sempre; as das levas 2 e 3 ficam no nível 1. Repartir com todas deixava cada uma mais fraca, e quem joga põe ponto no que usa
  const own = classSkills(cls).filter((s) => ch.skillLv(s.id) && !s.fixed && (ehClassica(cls) || (!LEVA_2.includes(s) && !LEVA_3.includes(s))) && (!isPath(s.group) || s.group === via0));
  for (let go = true; go && d.sp > 0; ) {
    go = false;
    for (const s of own) if (ch.skillLv(s.id) < SKILL_MAX && ch.raise(s.id)) go = true;
  }
  // passivas de caminho: o da pessoa primeiro, e o que sobrar no outro
  if (PROVA.dons && !ehClassica(cls)) { const r: Record<string, number> = {}; let n = pontosDom(L); for (const via of [via0, ...PATHS[cls]!.map((q) => q.id).filter((q) => q !== via0)]) for (const t of donsDe(cls).filter((q) => q.via === via && q.lv <= L)) { const g = Math.min(n, t.val.length); if (g) (r[t.id] = g), (n -= g); } ch.poeDons(r); }
  if (!PROVA.leva3) for (const s of LEVA_3) delete d.skills[s.id];
  if (!PROVA.dois) for (const s of classSkills(cls)) if (isPath(s.group) && s.group !== via0) delete d.skills[s.id];
  const T = Math.min(100, 5 + L);
  d.train[ch.weaponTrain] = [T, 0];
  if (cls === "paladino") d.train.escudo = [T, 0];
  for (const s of classSkills(cls)) if (s.kind === "passive" && ch.passive(s.id)) d.train[s.id] = [Math.max(1, T - 15), 0];
  if (o.medio) {
    for (const slot of ["neck", "ring1", "ear1", "wrist1"] as EquipSlot[]) { const t = Object.values(ITEM_TPL).filter((q) => q.kind === "acc" && q.slot === slot && q.level <= L && (!q.classes || q.classes.includes(cls))).sort((a, b) => b.level - a.level)[0]; if (t && L >= 10) d.equip[slot] = { ...makeEquip(t.id, slot, t.level, new Rng(5 + L), ch.uid(), false, "encantado"), sockets: 0 }; }
    ch.recompute(), (d.inv = []), (d.gold = 0), (d.bar = d.bar.map((b) => (b?.startsWith("i:") ? null : b)));
    const ult = (q: string) => Object.values(ITEM_TPL).filter((t) => t.id.startsWith(`pocao-${q}-`) && t.level <= L).sort((a, b) => b.level - a.level)[0];
    for (const q of ch.impeto ? ["vida"] : ["vida", "mana"]) { const t = ult(q); ch.pickUp({ uid: ch.uid(), tpl: t.id, qty: 99 }); const i = d.bar.indexOf(null); if (i >= 0) d.bar[i] = "i:" + t.id; }
    (d.hp = ch.stats.hpMax), (d.mp = ch.impeto ? 0 : ch.stats.mpMax), ch.takeEvents(), delete d.prova;
    return d;
  }
  // poção que acompanha a vida do nível
  ch.recompute();
  const hp = `pocao-prova-vida-${L}`, mp = `pocao-prova-mana-${L}`;
  ITEM_TPL[hp] ??= { ...ITEM_TPL["pocao-vida-m"], id: hp, icon: "pocao-vida-m", name: "Poção de Vida de Prova", level: 1, price: 0, heal: { hp: Math.round(ch.stats.hpMax * 0.22) }, desc: "Recupera 22% da vida." };
  ITEM_TPL[mp] ??= { ...ITEM_TPL["pocao-mana-m"], id: mp, icon: "pocao-mana-m", name: "Poção de Mana de Prova", level: 1, price: 0, heal: { mp: Math.round(ch.stats.mpMax * 0.4) }, desc: "Recupera 40% da mana." };
  d.inv = [];
  ch.pickUp({ uid: ch.uid(), tpl: hp, qty: 200 });
  if (!ch.impeto) ch.pickUp({ uid: ch.uid(), tpl: mp, qty: 200 });
  d.bar = d.bar.map((b) => (b?.startsWith("i:") ? null : b));
  for (const id of ch.impeto ? [hp] : [hp, mp]) {
    const i = d.bar.indexOf(null);
    if (i >= 0) d.bar[i] = "i:" + id;
  }
  d.gold = 5000;
  d.hp = ch.stats.hpMax;
  d.mp = ch.impeto ? 0 : ch.stats.mpMax;
  ch.takeEvents();
  return d;
}

// Quando uma habilidade cabe: os robôs de teste (duelo, bando, masmorra) perguntam antes de usar, como faria quem joga. `n`: inimigos na luta
export function cabe(W: TileWorld, id: string, n = 1): boolean {
  const t = W.target, ex = SKILL[id]?.exec;
  if (ex && t && t.sim.hp > t.sim.stats.hpMax * ex) return false; // execução é pro fim
  switch (id) {
    case "estouro-furia": return W.mec.n >= 60;
    case "peso-ferro": return W.ch.d.mp >= 60;
    case "contagio": return !!t?.elem && n > 1;
    case "prisma": return !!t && !((t.reageT ?? 0) > 0);
    case "laminas-inquietas": return false; // serve pra trocar de alvo, e os robôs lutam com um até o fim
    case "acorde-final": return !!W.cancao;
    case "coro-povo": return !!W.cancao;
    case "luz-severa": return W.ch.d.hp > W.ch.stats.hpMax * 0.6;
    default: return true;
  }
}

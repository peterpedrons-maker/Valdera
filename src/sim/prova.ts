import { Character, newCharacter, type CharacterData } from "./character";
import { ITEM_TPL, type ItemTpl } from "./data/items";
import { PATHS, SKILL_MAX, classSkills } from "./data/skills";
import type { ClassId, EquipSlot, Primary, Stats } from "./types";

// Campo de Prova: monta um personagem pronto de qualquer classe e nível, pra experimentar os monstros antes de
// existirem os mapas e os equipamentos deles. Nada aqui vai pro save.

// peça de um nível que ainda não tem item próprio: a reta das fórmulas de items.ts (nível 10 → 20) levada adiante
function ahead(a: ItemTpl, b: ItemTpl, L: number): ItemTpl {
  const id = `prova-${b.id}-${L}`;
  if (ITEM_TPL[id]) return ITEM_TPL[id];
  const base: Partial<Stats> = {};
  for (const [k, v] of Object.entries(b.base ?? {}) as [keyof Stats, number][]) base[k] = k === "block" ? Math.min(40, v + (L - 20) * 0.3) : Math.round(v + ((v - (a.base?.[k] ?? 0)) / 10) * (L - 20));
  return (ITEM_TPL[id] = { ...b, id, icon: b.icon ?? b.id, level: L, base, req: {}, price: 0, name: `${b.name.replace(/ de (Ferro|Couro Reforçado|Urso|Veludo|Cristal)/, "")} de Prova`, desc: `Peça de treino do nível ${L}: só existe no Campo de Prova.` });
}
const WANT: Record<ClassId, Partial<Record<Primary, number>>> = {
  guerreiro: { for: 5, vit: 4, des: 1 }, paladino: { for: 4, vit: 5, des: 1 }, cacador: { des: 6, vit: 3, for: 1 }, barbaro: { for: 5, vit: 4, des: 1 }, mago: { int: 6, vit: 4 },
};

export function fighter(cls: ClassId, L: number, second = false): CharacterData {
  const d = newCharacter("Aprendiz", cls), ch = new Character(d);
  d.prova = true;
  for (let i = 1; i < L; i++) ch.gainXp(ch.xpNeed);
  if (ch.canChoose) ch.choosePath(PATHS[cls]![0].id);
  // equipamento da classe: o de verdade até o 20, projetado daí pra frente
  const arms = Object.values(ITEM_TPL).filter((t) => t.arm && t.level === 1 && t.classes!.includes(cls)).map((t) => t.id.replace(/-.*/, "")), arm = arms[second ? 1 : 0];
  const need: Partial<Record<Primary, number>> = {};
  for (const slot of ["weapon", "offhand", "head", "chest", "shoulders", "hands", "legs", "feet"] as EquipSlot[]) {
    const l = Object.values(ITEM_TPL).filter((t) => t.slot === slot && t.kind !== "acc" && !t.id.startsWith("prova-") && t.level <= L && (!t.classes || t.classes.includes(cls)) && (slot !== "weapon" || t.id.replace(/-.*/, "") === arm)).sort((a, b) => a.level - b.level);
    if (!l.length) continue;
    let t = l[l.length - 1];
    if (L > 20) t = ahead(l.find((q) => q.level === 10) ?? l[0], t, L);
    for (const [k, v] of Object.entries(t.req ?? {}) as [Primary, number][]) need[k] = Math.max(need[k] ?? 0, v);
    d.equip[slot] = { uid: ch.uid(), tpl: t.id, qty: 1, grade: L >= 40 ? "raro" : L >= 15 ? "encantado" : "comum", mods: [], sockets: 0, refine: Math.min(8, Math.floor(L / 11)) };
  }
  for (const [k, v] of Object.entries(need) as [Primary, number][]) while (ch.prim[k] < v && ch.allocate(k));
  // o resto dos pontos na proporção da classe
  const w = Object.entries(WANT[cls]) as [Primary, number][];
  while (d.points > 0) {
    const [k] = w.sort((a, b) => d.alloc[a[0]] / a[1] - d.alloc[b[0]] / b[1])[0];
    if (!ch.allocate(k)) break;
  }
  const own = classSkills(cls).filter((s) => ch.skillLv(s.id) && !s.fixed);
  for (let go = true; go && d.sp > 0; ) {
    go = false;
    for (const s of own) if (ch.skillLv(s.id) < SKILL_MAX && ch.raise(s.id)) go = true;
  }
  const T = Math.min(100, 5 + L);
  d.train[ch.weaponTrain] = [T, 0];
  if (cls === "paladino") d.train.escudo = [T, 0];
  for (const s of classSkills(cls)) if (s.kind === "passive" && ch.passive(s.id)) d.train[s.id] = [Math.max(1, T - 15), 0];
  // poção que acompanha a vida do nível
  ch.recompute();
  const hp = `pocao-prova-vida-${L}`, mp = `pocao-prova-mana-${L}`;
  ITEM_TPL[hp] ??= { ...ITEM_TPL["pocao-vida-m"], id: hp, icon: "pocao-vida-m", name: "Poção de Vida de Prova", level: 1, price: 0, heal: { hp: Math.round(ch.stats.hpMax * 0.22) }, desc: "Recupera 22% da vida." };
  ITEM_TPL[mp] ??= { ...ITEM_TPL["pocao-mana-m"], id: mp, icon: "pocao-mana-m", name: "Poção de Mana de Prova", level: 1, price: 0, heal: { mp: Math.round(ch.stats.mpMax * 0.4) }, desc: "Recupera 40% da mana." };
  d.inv = [];
  ch.pickUp({ uid: ch.uid(), tpl: hp, qty: 200 });
  ch.pickUp({ uid: ch.uid(), tpl: mp, qty: 200 });
  d.bar = d.bar.map((b) => (b?.startsWith("i:") ? null : b));
  for (const id of [hp, mp]) {
    const i = d.bar.indexOf(null);
    if (i >= 0) d.bar[i] = "i:" + id;
  }
  d.gold = 5000;
  d.hp = ch.stats.hpMax;
  d.mp = ch.stats.mpMax;
  ch.takeEvents();
  return d;
}

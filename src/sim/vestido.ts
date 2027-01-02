// TRÊS VIDAS DE EQUIPAMENTO: serve ao mundo de teste (a pessoa escolhe) e às medidas (npm run teto). A mesma classe e o mesmo nível em três vidas de equipamento, e o que isso faz com a luta.
//   médio  = o do mundo de teste: raro, +5, sem runa
//   bom    = heroico +8, duas runas de nível 2 por peça, acessório em todo lugar
//   melhor = lendário +15 com os quatro bônus no alto, três runas de nível 4, maestria lendária de mestre, acessórios lendários, treino 100, prato de comida
import { Character } from "./character";
import { fighter, armasDe } from "./prova";
import { ITEM_TPL, tpl, type ItemTpl } from "./data/items";
import { MAE_POOL, bonusDe, forcaMaestria, modValue } from "./loot";
import { engravable } from "./craft";
import { GRADE_BONUS, PCT_STATS } from "./stats";
import { DONS } from "./data/talentos";
import { PATHS } from "./data/skills";
import type { ClassId, EquipSlot, Grade, ItemInstance, StatKey } from "./types";

export type Vida = "medio" | "bom" | "melhor";
export const VIDAS: Vida[] = ["medio", "bom", "melhor"];
const TANQUE = new Set(["guerreiro:1", "paladino:1"]);
// o que cada um prefere, em ordem
const QUER_ARMA: StatKey[] = ["atkPct", "critRate", "critDmg", "skillDmg", "pen", "atk", "matk", "atkSpd", "critCap"], QUER_CORPO: StatKey[] = ["hpMax", "def", "mres", "hpRegen", "atkPct", "critRate", "critDmg", "atkSpd", "eva", "acc", "moveSpd"];
const sorte = (k: number) => ({ range: (a: number, b: number) => a + (b - a) * k }) as never;
export function armaDaVia(cls: ClassId, via: number) { return Math.max(0, armasDe(cls).indexOf(DONS.find((d) => d.via === PATHS[cls]![via].id)!.armas![0] as never)); }
export function vestido(cls: ClassId, L: number, via: number, vida: Vida, arma = armaDaVia(cls, via)): Character {
  const ch = new Character(fighter(cls, L, arma, { via, livre: true, medio: true })), d = ch.d;
  if (vida === "medio") return ch;
  const top = vida === "melhor", grade: Grade = top ? "lendario" : "heroico", magico = ch.magico, prefixo = armasDe(cls)[arma], rng = sorte(top ? 1 : 0.5), ordem = (slot: EquipSlot) => (slot === "weapon" ? QUER_ARMA : QUER_CORPO);
  const serve = (t: ItemTpl) => t.level <= L && (!t.classes || t.classes.includes(cls)) && !t.id.startsWith("prova-") && t.fonte !== "lenda";
  const peca = (t: ItemTpl, slot: EquipSlot): ItemInstance => {
    const it: ItemInstance = { uid: ch.uid(), tpl: t.id, qty: 1, grade, sockets: 0, refine: top ? 15 : 8, mods: [] }, tem = bonusDe(slot, t.id).map((k) => (k === "atk" && t.base?.matk ? "matk" : k) as StatKey), rk = (k: StatKey) => { const i = ordem(slot).indexOf(k); return i < 0 ? 99 : i; };
    it.mods = tem.sort((a, b) => rk(a) - rk(b)).slice(0, top ? 4 : GRADE_BONUS.heroico[1]).map((stat) => ({ stat, value: modValue(stat, grade, t.level, rng) }));
    if (top) { const m = [...new Set(MAE_POOL[slot] ?? [])].sort((a, b) => rk(a) - rk(b))[0]; if (m) { const v = modValue(m, "lendario", t.level, rng) * forcaMaestria(25); it.mae = { stat: m, grade: "lendario", value: PCT_STATS.has(m) ? Math.round(v * 10) / 10 : Math.round(v) }; } }
    const r = engravable(it).sort((a, b) => rk(a) - rk(b)), n = top ? 3 : 2; it.sockets = n; it.engr = Array.from({ length: n }, (_, i) => ({ stat: r[Math.min(i, r.length - 1)], lv: top ? 4 : 2 }));
    return it;
  };
  const melhor = (slot: EquipSlot) => Object.values(ITEM_TPL).filter((t) => t.slot === slot && serve(t) && (t.kind === "armor" || t.kind === "weapon") && (slot !== "weapon" || t.id.replace(/-.*/, "") === prefixo)).sort((a, b) => b.level - a.level || (b.base?.def ?? b.base?.atk ?? b.base?.matk ?? 0) - (a.base?.def ?? a.base?.atk ?? a.base?.matk ?? 0))[0];
  const corpo = ["head", "chest", "shoulders", "hands", "legs", "feet"] as EquipSlot[], topo = melhor("weapon"), c0 = melhor("chest");
  if (topo) d.equip.weapon = peca(topo, "weapon");
  for (const s of corpo) { const t = (c0?.set && Object.values(ITEM_TPL).find((q) => q.slot === s && q.set === c0.set && serve(q))) || melhor(s); if (t) d.equip[s] = peca(t, s); }
  // acessórios: dois do crítico e dois da mira (o teto dos anéis é baixo) pra quem bate; de defesa e vida pra quem segura
  const t0 = TANQUE.has(`${cls}:${via}`), ver = (id: string) => Object.values(ITEM_TPL).filter((t) => (t.id === id || t.id.startsWith(id + "-")) && t.kind === "acc" && t.level <= L).sort((a, b) => b.level - a.level)[0];
  const lista: [EquipSlot, string][] = t0 ? [["neck", "colar-vida"], ["ring1", "anel-muralha"], ["ring2", "anel-muralha"], ["ring3", "anel-combatente"], ["ring4", "anel-combatente"], ["ear1", "brinco-raposa"], ["ear2", "brinco-raposa"], ["wrist1", "bracelete-pedra"], ["wrist2", "bracelete-pedra"], ["back", "capa-guardiao"]]
    : [["neck", "colar-vida"], ["ring1", "anel-critico"], ["ring2", "anel-mira"], ["ring3", magico ? "anel-arcano" : "anel-combatente"], ["ring4", magico ? "anel-arcano" : "anel-combatente"], ["ear1", magico ? "brinco-sabio" : "brinco-raposa"], ["ear2", magico ? "brinco-sabio" : "brinco-raposa"], ["wrist1", magico ? "bracelete-pedra" : "bracelete-furia"], ["wrist2", magico ? "bracelete-pedra" : "bracelete-furia"], ["back", "capa-guardiao"]];
  for (const [s, id] of lista) { const t = ver(id); if (t) d.equip[s] = { uid: ch.uid(), tpl: t.id, qty: 1, grade, mods: [], sockets: 0, refine: 0 }; }
  if (top) {
    for (const k of Object.keys(d.train)) d.train[k] = [100, 0];
    const p = Object.values(ITEM_TPL).filter((t) => t.comida && t.level <= L && ((t0 ? t.comida.def ?? t.comida.hpMax : t.comida.atk) ?? 0) > 0).sort((a, b) => ((t0 ? b.comida!.hpMax : b.comida!.atk) ?? 0) - ((t0 ? a.comida!.hpMax : a.comida!.atk) ?? 0))[0];
    if (p) d.comida = { id: p.id, t: 3600 };
  }
  ch.recompute();
  // o que pede atributo que a distribuição não deu: passa pontos de onde sobra
  for (let i = 0; i < 400 && ch.inactive.length; i++) { const t = tpl(d.equip[ch.inactive[0]]!.tpl), [k] = Object.entries(t.req ?? {}).find(([k, v]) => ch.prim[k as "for"] < v!) ?? []; if (!k) break; const de = (["vit", "des", "int", "for"] as const).filter((q) => q !== k && d.alloc[q] > 0).sort((a, b) => d.alloc[b] - d.alloc[a])[0]; if (!de) break; d.alloc[de]--, d.alloc[k as "for"]++, ch.recompute(); }
  (d.hp = ch.stats.hpMax), (d.mp = ch.impeto ? 0 : ch.stats.mpMax), ch.takeEvents();
  return ch;
}

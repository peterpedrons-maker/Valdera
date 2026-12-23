import { EXTRAS } from "./extras";
import type { ClassId, EquipSlot, ArmorSlot, Primary, StatKey, Stats, Tier, WeaponModel } from "../types";

// Modelos de item (os dados fixos). Uma instância (ItemInstance) aponta pra um destes e
// guarda só o que foi sorteado (grau, modificadores, encaixes, refino).

export type ItemKind = "weapon" | "armor" | "shield" | "acc" | "potion" | "material";

export interface ItemTpl {
  id: string;
  name: string;
  kind: ItemKind;
  slot?: EquipSlot;
  level: number;
  faixa?: string; // faixa de material (Enferrujado, Bronze, Ferro…)
  size: [number, number]; // largura × altura no inventário
  classes?: ClassId[];
  base?: Partial<Stats>;
  req?: Partial<Record<Primary, number>>;
  stack?: number;
  price: number; // valor de venda ao NPC (loja vem na etapa 2)
  heal?: { hp?: number; mp?: number };
  tier?: Tier;
  // aparência no personagem (ids do sistema visual em game/gear.ts e game/rig.ts)
  visual?: string;
  weaponVisual?: { type: WeaponModel; variant: number };
  shieldVisual?: number;
  desc?: string;
  icon?: string; // ícone de outro item (as versões +N usam o mesmo)
  ver?: number; // versão +N de acessório e capa
  engrave?: StatKey; // pergaminho de gravação: qual atributo
}

const T: ItemTpl[] = [...EXTRAS];
const add = (t: ItemTpl) => T.push(t);

// ------------------------------------------------------------------ faixas (por enquanto até Ferro)
interface Band {
  key: string; // usado no id
  faixa: string;
  level: number;
  armorNames: Record<"head" | "chest" | "shoulders" | "hands" | "legs" | "feet", string>;
  visuals: Record<"head" | "chest" | "shoulders" | "hands" | "legs" | "feet", string | undefined>;
  gsVariant: number;
  swVariant: number;
  shieldVariant: number;
}

const BANDS: Band[] = [
  {
    key: "enferrujado",
    faixa: "Enferrujado",
    level: 1,
    // a faixa mais baixa de armadura é de couro gasto (o metal enferrujado fica nas armas)
    armorNames: { head: "Chapéu Gasto", chest: "Gibão Gasto", shoulders: "Ombreiras Gastas", hands: "Luvas Gastas", legs: "Calça Gasta", feet: "Botas Gastas" },
    visuals: { head: "gorro-couro", chest: "gibao-couro", shoulders: "ombreiras-couro", hands: "bracadeiras-couro", legs: "calca-couro", feet: "botas-couro" },
    gsVariant: 0,
    swVariant: 0,
    shieldVariant: 0,
  },
  {
    key: "bronze",
    faixa: "Bronze",
    level: 10,
    armorNames: { head: "Elmo de Bronze", chest: "Peitoral de Bronze", shoulders: "Ombreiras de Bronze", hands: "Manoplas de Bronze", legs: "Grevas de Bronze", feet: "Botas de Bronze" },
    visuals: { head: "elmo-bronze", chest: "couraca-bronze", shoulders: "ombreiras-bronze", hands: "manoplas-bronze", legs: "grevas-bronze", feet: "botas-bronze" },
    gsVariant: 3,
    swVariant: 3,
    shieldVariant: 3,
  },
  {
    key: "ferro",
    faixa: "Ferro",
    level: 20,
    armorNames: { head: "Elmo de Ferro", chest: "Peitoral de Ferro", shoulders: "Ombreiras de Ferro", hands: "Manoplas de Ferro", legs: "Grevas de Ferro", feet: "Botas de Ferro" },
    visuals: { head: "elmo-cavaleiro", chest: "couraca-cavaleiro", shoulders: "ombreiras-aco", hands: "manoplas-aco", legs: "grevas-aco", feet: "botas-aco" },
    gsVariant: 1,
    swVariant: 1,
    shieldVariant: 1,
  },
];

const r = (v: number) => Math.round(v);

for (const b of BANDS) {
  const L = b.level;
  const wName = b.key === "enferrujado" ? (n: string) => `${n} Enferrujad${n === "Espada" ? "a" : "o"}` : (n: string) => `${n} de ${b.faixa}`;
  // Montante (Guerreiro): arma "pesada" — mais ataque, menos precisão, pede muita Força
  add({
    id: `montante-${b.key}`, name: wName("Montante"), kind: "weapon", slot: "weapon", level: L, faixa: b.faixa, size: [1, 1],
    classes: ["guerreiro"], base: { atk: r(16 + L * 4.2), acc: r(6 + L * 0.6) }, req: { for: r(10 + L * 1.05) },
    price: r(20 + L * L * 3), weaponVisual: { type: "greatsword", variant: b.gsVariant },
  });
  // Espada (Paladino): uma mão, mais precisa; o escudo compensa a defesa
  add({
    id: `espada-${b.key}`, name: wName("Espada"), kind: "weapon", slot: "weapon", level: L, faixa: b.faixa, size: [1, 1],
    classes: ["paladino"], base: { atk: r(13 + L * 3.9), acc: r(10 + L * 0.9) }, req: { for: r(8 + L * 0.7), des: r(4 + L * 0.4) },
    price: r(18 + L * L * 2.6), weaponVisual: { type: "sword", variant: b.swVariant },
  });
  // Arco: Destreza na frente, um pouco de Força
  add({
    id: `arco-${b.key}`, name: b.key === "enferrujado" ? "Arco Gasto" : b.key === "bronze" ? "Arco de Caça" : "Arco Longo", kind: "weapon", slot: "weapon", level: L, faixa: b.faixa, size: [1, 1],
    classes: ["cacador"], base: { atk: r(12 + L * 3.7), acc: r(10 + L * 0.9) }, req: { des: r(9 + L * 0.8), for: r(4 + L * 0.3) },
    price: r(18 + L * L * 2.8), weaponVisual: { type: "bow", variant: b.swVariant },
  });
  // Machado grande: o golpe mais pesado e mais lento
  add({
    id: `machado-${b.key}`, name: wName("Machado"), kind: "weapon", slot: "weapon", level: L, faixa: b.faixa, size: [1, 1],
    classes: ["barbaro"], base: { atk: r(18 + L * 4.6), acc: r(5 + L * 0.5) }, req: { for: r(11 + L * 1.08) },
    price: r(20 + L * L * 3), weaponVisual: { type: "axe", variant: b.gsVariant },
  });
  // Cajado: ataque mágico
  add({
    id: `cajado-${b.key}`, name: b.key === "enferrujado" ? "Cajado de Galho" : b.key === "bronze" ? "Cajado de Bronze" : "Cajado de Cristal", kind: "weapon", slot: "weapon", level: L, faixa: b.faixa, size: [1, 1],
    classes: ["mago"], base: { matk: r(16 + L * 4.5), acc: r(14 + L * 1.4) }, req: { int: r(12 + L * 1.05) },
    price: r(20 + L * L * 3), weaponVisual: { type: "staff", variant: b.gsVariant },
  });
  add({
    id: `escudo-${b.key}`, name: b.key === "enferrujado" ? "Broquel Enferrujado" : `Escudo de ${b.faixa}`, kind: "shield", slot: "offhand", level: L, faixa: b.faixa, size: [1, 1],
    classes: ["paladino"], base: { def: r(6 + L * 1.8), block: r(8 + L * 0.3) }, req: { for: r(6 + L * 0.6) },
    price: r(15 + L * L * 2.2), shieldVisual: b.shieldVariant,
  });
  const pieces: [ArmorSlot, Partial<Stats>][] = [
    ["head", { def: r(5 + L * 1.6) }],
    ["chest", { def: r(10 + L * 3), hpMax: r(20 + L * 8) }],
    ["shoulders", { def: r(4 + L * 1.4) }],
    ["hands", { def: r(3 + L * 1.1), acc: r(2 + L * 0.3) }],
    ["legs", { def: r(6 + L * 2) }],
    ["feet", { def: r(3 + L * 1.1) }],
  ];
  for (const [slot, base] of pieces) {
    add({
      id: `${slot}-${b.key}`, name: b.armorNames[slot], kind: "armor", slot, level: L, faixa: b.faixa, size: [1, 1],
      classes: L < 10 ? undefined : ["guerreiro", "paladino"], base, req: { vit: r(5 + L * 0.7) },
      price: r(10 + L * L * 1.8), visual: b.visuals[slot],
    });
  }
}

// ------------------------------------------------------------------ roupas das outras classes (nível 10 e 20)
// A faixa 1 é de couro gasto e serve em todo mundo; daqui em diante cada classe tem a sua roupa.
interface Family { key: string; cls: ClassId; names: Record<ArmorSlot, string>; tiers: { level: number; of: string; faixa: string }[]; def: number; req: (L: number) => Partial<Record<Primary, number>>; plus: Partial<Record<ArmorSlot, (L: number) => Partial<Stats>>> }
const FAMILIES: Family[] = [
  {
    // couro: menos defesa, mais esquiva
    key: "couro", cls: "cacador", def: 0.74, req: (L) => ({ des: r(6 + L * 0.6) }),
    names: { head: "Capuz", chest: "Colete", shoulders: "Ombreiras", hands: "Braçadeiras", legs: "Calça", feet: "Botas" },
    tiers: [{ level: 10, of: "Couro Batido", faixa: "Couro Batido" }, { level: 20, of: "Couro Reforçado", faixa: "Couro Reforçado" }],
    plus: { head: (L) => ({ acc: 2 + L * 0.25 }), chest: (L) => ({ hpMax: 14 + L * 6, eva: 2 + L * 0.3 }), shoulders: (L) => ({ eva: 1 + L * 0.2 }), hands: (L) => ({ acc: 3 + L * 0.35 }), legs: (L) => ({ eva: 1 + L * 0.25 }), feet: (L) => ({ eva: 1 + L * 0.2 }) },
  },
  {
    // peles: quase a defesa das placas, com mais vida
    key: "pele", cls: "barbaro", def: 0.86, req: (L) => ({ vit: r(5 + L * 0.7) }),
    names: { head: "Gorro", chest: "Colete", shoulders: "Ombreiras", hands: "Braçadeiras", legs: "Calça", feet: "Botas" },
    tiers: [{ level: 10, of: "Javali", faixa: "Pele de Javali" }, { level: 20, of: "Urso", faixa: "Pele de Urso" }],
    plus: { head: (L) => ({ hpMax: 6 + L * 2.5 }), chest: (L) => ({ hpMax: 24 + L * 10 }), shoulders: (L) => ({ hpMax: 5 + L * 2 }), hands: (L) => ({ acc: 2 + L * 0.3 }), legs: (L) => ({ hpMax: 6 + L * 2.5 }), feet: (L) => ({ hpMax: 4 + L * 1.5 }) },
  },
  {
    // tecido: pouca defesa, mais mana e resistência mágica
    key: "tecido", cls: "mago", def: 0.52, req: (L) => ({ int: r(8 + L * 0.7) }),
    names: { head: "Chapéu", chest: "Túnica", shoulders: "Mantelete", hands: "Luvas", legs: "Calça", feet: "Sapatos" },
    tiers: [{ level: 10, of: "Linho", faixa: "Linho" }, { level: 20, of: "Veludo", faixa: "Veludo" }],
    plus: { head: (L) => ({ mpMax: 8 + L * 1.6 }), chest: (L) => ({ hpMax: 14 + L * 6, mpMax: 12 + L * 2.4 }), shoulders: (L) => ({ mres: 2 + L * 0.1 }), hands: (L) => ({ matk: 1 + L * 0.35 }), legs: (L) => ({ mpMax: 6 + L * 1.2 }), feet: (L) => ({ mpMax: 4 + L }) },
  },
];
const DEF: Record<ArmorSlot, (L: number) => number> = { head: (L) => 5 + L * 1.6, chest: (L) => 10 + L * 3, shoulders: (L) => 4 + L * 1.4, hands: (L) => 3 + L * 1.1, legs: (L) => 6 + L * 2, feet: (L) => 3 + L * 1.1 };
for (const f of FAMILIES)
  for (const { level: L, of, faixa } of f.tiers)
    for (const slot of Object.keys(DEF) as ArmorSlot[])
      add({
        id: `${slot}-${f.key}${L}`, name: `${f.names[slot]} de ${of}`, kind: "armor", slot, level: L, faixa, size: [1, 1],
        classes: [f.cls], base: { def: r(DEF[slot](L) * f.def), ...Object.fromEntries(Object.entries(f.plus[slot]!(L)).map(([k, v]) => [k, r(v)])) }, req: f.req(L),
        price: r(10 + L * L * 1.8), visual: `${slot}-${f.key}${L}`,
      });

// ------------------------------------------------------------------ consumíveis e materiais
add({ id: "pocao-vida-p", name: "Poção de Vida Pequena", kind: "potion", level: 1, size: [1, 1], stack: 200, price: 4, heal: { hp: 160 }, desc: "Recupera 160 de HP." });
add({ id: "pocao-mana-p", name: "Poção de Mana Pequena", kind: "potion", level: 1, size: [1, 1], stack: 200, price: 4, heal: { mp: 70 }, desc: "Recupera 70 de MP." });
add({ id: "pocao-vida-m", name: "Poção de Vida Média", kind: "potion", level: 10, size: [1, 1], stack: 200, price: 12, heal: { hp: 420 }, desc: "Recupera 420 de HP." });
add({ id: "pocao-mana-m", name: "Poção de Mana Média", kind: "potion", level: 10, size: [1, 1], stack: 200, price: 12, heal: { mp: 180 }, desc: "Recupera 180 de MP." });
add({ id: "pedra-refino-baixo", name: "Pedra de Refino (Baixo)", kind: "material", level: 1, tier: "baixo", size: [1, 1], stack: 200, price: 6, desc: "Material de refino do Ferreiro, pra itens até o nível 20." });

export const ITEM_TPL: Record<string, ItemTpl> = Object.fromEntries(T.map((t) => [t.id, t]));
// o que cai sorteado (acessório e capa são fixos e têm lugar certo pra cair)
export const EQUIP_TPLS = T.filter((t) => t.slot && t.kind !== "acc");
// espaços onde um item pode ir: 4 anéis, 2 brincos, 2 braceletes
export const slotsOf = (s: EquipSlot): EquipSlot[] => (s === "ring1" ? ["ring1", "ring2", "ring3", "ring4"] : s === "ear1" ? ["ear1", "ear2"] : s === "wrist1" ? ["wrist1", "wrist2"] : [s]);
export const iconOf = (id: string) => ITEM_TPL[id]?.icon ?? id;
export const tpl = (id: string) => {
  const t = ITEM_TPL[id];
  if (!t) throw new Error("item desconhecido: " + id);
  return t;
};

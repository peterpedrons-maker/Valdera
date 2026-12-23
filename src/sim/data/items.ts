import type { ClassId, EquipSlot, Primary, Stats, Tier } from "../types";

// Modelos de item (os dados fixos). Uma instância (ItemInstance) aponta pra um destes e
// guarda só o que foi sorteado (grau, modificadores, encaixes, refino).

export type ItemKind = "weapon" | "armor" | "shield" | "potion" | "material";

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
  weaponVisual?: { type: "greatsword" | "sword"; variant: number };
  shieldVisual?: number;
  desc?: string;
}

const T: ItemTpl[] = [];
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
  add({
    id: `escudo-${b.key}`, name: b.key === "enferrujado" ? "Broquel Enferrujado" : `Escudo de ${b.faixa}`, kind: "shield", slot: "offhand", level: L, faixa: b.faixa, size: [1, 1],
    classes: ["paladino"], base: { def: r(6 + L * 1.8), block: r(8 + L * 0.3) }, req: { for: r(6 + L * 0.6) },
    price: r(15 + L * L * 2.2), shieldVisual: b.shieldVariant,
  });
  const pieces: [Exclude<EquipSlot, "weapon" | "offhand">, Partial<Stats>][] = [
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
      classes: ["guerreiro", "paladino"], base, req: { vit: r(5 + L * 0.7) },
      price: r(10 + L * L * 1.8), visual: b.visuals[slot],
    });
  }
}

// ------------------------------------------------------------------ consumíveis e materiais
add({ id: "pocao-vida-p", name: "Poção de Vida Pequena", kind: "potion", level: 1, size: [1, 1], stack: 200, price: 4, heal: { hp: 160 }, desc: "Recupera 160 de HP." });
add({ id: "pocao-mana-p", name: "Poção de Mana Pequena", kind: "potion", level: 1, size: [1, 1], stack: 200, price: 4, heal: { mp: 70 }, desc: "Recupera 70 de MP." });
add({ id: "pocao-vida-m", name: "Poção de Vida Média", kind: "potion", level: 10, size: [1, 1], stack: 200, price: 12, heal: { hp: 420 }, desc: "Recupera 420 de HP." });
add({ id: "pocao-mana-m", name: "Poção de Mana Média", kind: "potion", level: 10, size: [1, 1], stack: 200, price: 12, heal: { mp: 180 }, desc: "Recupera 180 de MP." });
add({ id: "pedra-refino-baixo", name: "Pedra de Refino (Baixo)", kind: "material", level: 1, tier: "baixo", size: [1, 1], stack: 200, price: 6, desc: "Material de refino do Ferreiro, pra itens até o nível 20." });

export const ITEM_TPL: Record<string, ItemTpl> = Object.fromEntries(T.map((t) => [t.id, t]));
export const EQUIP_TPLS = T.filter((t) => t.slot);
export const tpl = (id: string) => {
  const t = ITEM_TPL[id];
  if (!t) throw new Error("item desconhecido: " + id);
  return t;
};

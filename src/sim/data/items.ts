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
  arm?: { train: string; time: number; range: number }; // arma: treino, segundos entre golpes automáticos e alcance em quadrados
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
    shieldVariant: 0,
  },
  {
    key: "bronze",
    faixa: "Bronze",
    level: 10,
    armorNames: { head: "Elmo de Bronze", chest: "Peitoral de Bronze", shoulders: "Ombreiras de Bronze", hands: "Manoplas de Bronze", legs: "Grevas de Bronze", feet: "Botas de Bronze" },
    visuals: { head: "elmo-bronze", chest: "couraca-bronze", shoulders: "ombreiras-bronze", hands: "manoplas-bronze", legs: "grevas-bronze", feet: "botas-bronze" },
    gsVariant: 3,
    shieldVariant: 3,
  },
  {
    key: "ferro",
    faixa: "Ferro",
    level: 20,
    armorNames: { head: "Elmo de Ferro", chest: "Peitoral de Ferro", shoulders: "Ombreiras de Ferro", hands: "Manoplas de Ferro", legs: "Grevas de Ferro", feet: "Botas de Ferro" },
    visuals: { head: "elmo-cavaleiro", chest: "couraca-cavaleiro", shoulders: "ombreiras-aco", hands: "manoplas-aco", legs: "grevas-aco", feet: "botas-aco" },
    gsVariant: 1,
    shieldVariant: 1,
  },
];

const r = (v: number) => Math.round(v);

for (const b of BANDS) {
  const L = b.level;
  const tier = b.key === "enferrujado" ? 0 : b.key === "bronze" ? 1 : 2;
  const rust = (n: string, end = "o") => (tier ? `${n} de ${b.faixa}` : `${n} Enferrujad${end}`);
  // Cada classe tem duas armas: uma pesada (mais ataque, erra mais, bate devagar, pede só o atributo principal)
  // e uma precisa (menos ataque, acerta mais, bate mais rápido, divide o requisito com a Destreza).
  // Sem efeito especial: a diferença está nos números e em como o jogador distribui os pontos.
  const arm = (o: { id: string; name: string; cls: ClassId; type: WeaponModel; train: string; time: number; range?: number; base: Partial<Stats>; req: Partial<Record<Primary, number>>; price?: number; desc?: string }) =>
    add({
      id: `${o.id}-${b.key}`, name: o.name, kind: "weapon", slot: "weapon", level: L, faixa: b.faixa, size: [1, 1], classes: [o.cls],
      base: Object.fromEntries(Object.entries(o.base).map(([k, v]) => [k, r(v)])), req: Object.fromEntries(Object.entries(o.req).map(([k, v]) => [k, r(v)])),
      price: r(20 + L * L * (o.price ?? 3)), arm: { train: o.train, time: o.time, range: o.range ?? 1 }, weaponVisual: { type: o.type, variant: b.gsVariant }, desc: o.desc,
    });
  arm({ id: "montante", name: rust("Montante"), cls: "guerreiro", type: "greatsword", train: "montante", time: 1.7, base: { atk: 16 + L * 4.2, acc: 6 + L * 0.6 }, req: { for: 10 + L * 1.05 } });
  arm({ id: "daikatana", name: rust("Daikatana", "a"), cls: "guerreiro", type: "katana", train: "daikatana", time: 1.45, base: { atk: 14 + L * 3.75, acc: 10 + L }, req: { for: 8 + L * 0.7, des: 6 + L * 0.5 } });
  arm({ id: "espada", name: rust("Espada", "a"), cls: "paladino", type: "sword", train: "espada", time: 1.5, base: { atk: 13 + L * 3.9, acc: 10 + L * 0.9 }, req: { for: 8 + L * 0.7, des: 4 + L * 0.4 }, price: 2.6 });
  arm({ id: "maca", name: rust("Maça", "a"), cls: "paladino", type: "mace", train: "maca", time: 1.7, base: { atk: 14 + L * 4.3, acc: 6 + L * 0.6 }, req: { for: 9 + L }, price: 2.6 });
  arm({ id: "arco", name: ["Arco Gasto", "Arco de Caça", "Arco Longo"][tier], cls: "cacador", type: "bow", train: "arco", time: 1.7, range: 6, base: { atk: 12 + L * 3.7, acc: 10 + L * 0.9 }, req: { des: 9 + L * 0.8, for: 4 + L * 0.3 }, price: 2.8 });
  arm({ id: "besta", name: ["Besta Gasta", "Besta de Bronze", "Besta de Ferro"][tier], cls: "cacador", type: "crossbow", train: "besta", time: 2, range: 6, base: { atk: 14 + L * 4.05, acc: 6 + L * 0.6 }, req: { des: 11 + L * 1.05 }, price: 2.8 });
  arm({ id: "machado", name: rust("Machado"), cls: "barbaro", type: "axe", train: "machado", time: 1.9, base: { atk: 18 + L * 4.6, acc: 5 + L * 0.5 }, req: { for: 11 + L * 1.08 } });
  arm({ id: "machados", name: tier ? `Machados Gêmeos de ${b.faixa}` : "Machados Gêmeos Enferrujados", cls: "barbaro", type: "axes", train: "machados", time: 1.55, base: { atk: 15 + L * 4.15, acc: 9 + L * 0.9 }, req: { for: 9 + L * 0.72, des: 5 + L * 0.42 }, desc: "Um machado em cada mão." });
  arm({ id: "cajado", name: ["Cajado de Galho", "Cajado de Bronze", "Cajado de Cristal"][tier], cls: "mago", type: "staff", train: "cajado", time: 1.7, range: 5, base: { matk: 16 + L * 4.5, acc: 14 + L * 1.4 }, req: { int: 12 + L * 1.05 } });
  arm({ id: "varinha", name: ["Varinha de Galho e Orbe", "Varinha de Bronze e Orbe", "Varinha de Cristal e Orbe"][tier], cls: "mago", type: "wand", train: "varinha", time: 1.45, range: 5, base: { matk: 14 + L * 4.2, acc: 18 + L * 1.8 }, req: { int: 9 + L * 0.75, des: 4 + L * 0.42 }, desc: "Varinha numa mão, orbe flutuando na outra." });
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
// treinos das duas armas de cada classe, na ordem: a inicial e a outra
export const CLASS_ARMS = {} as Record<ClassId, string[]>;
for (const t of T) if (t.arm && t.level === 1) (CLASS_ARMS[t.classes![0]] ??= []).push(t.arm.train);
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

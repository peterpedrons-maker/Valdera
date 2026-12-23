// Tipos da lógica do jogo. Nada aqui depende de Three.js nem do navegador: esta pasta
// (src/sim) é a parte que, no online, roda no servidor.

export type ClassId = "guerreiro" | "paladino" | "cacador" | "barbaro" | "mago";
// modelo de arma (game/rig.ts) de cada classe
export type WeaponModel = "greatsword" | "sword" | "axe" | "bow" | "staff";
export type Primary = "vit" | "int" | "for" | "des";

// atributos secundários (os únicos que itens, modificadores e buffs alteram)
export type StatKey =
  | "hpMax"
  | "mpMax"
  | "atk"
  | "atkPct"
  | "matk"
  | "def"
  | "mres"
  | "acc"
  | "eva"
  | "critRate"
  | "critDmg"
  | "atkSpd"
  | "moveSpd"
  | "pen"
  | "hpRegen"
  | "mpRegen"
  | "block";

export type Stats = Record<StatKey, number>;

export type Grade = "comum" | "encantado" | "raro" | "heroico" | "lendario";
export type Tier = "baixo" | "medio" | "alto" | "altissimo" | "supremo";

export type EquipSlot = "weapon" | "offhand" | "head" | "chest" | "shoulders" | "hands" | "legs" | "feet";

export interface Mod {
  stat: StatKey;
  value: number;
}

// um item "de verdade" (instância), com o que foi sorteado no drop
export interface ItemInstance {
  uid: string;
  tpl: string; // id do modelo (data/items.ts)
  qty: number;
  grade?: Grade;
  mods?: Mod[];
  sockets?: number; // encaixes (0–2 no drop; o Cinzel chega a 3)
  refine?: number; // +0 a +9
}

// item no inventário em grade: posição da célula superior esquerda
export interface InvEntry {
  item: ItemInstance;
  x: number;
  y: number;
}

// Tipos da lógica do jogo. Nada aqui depende de Three.js nem do navegador: esta pasta
// (src/sim) é a parte que, no online, roda no servidor.

export type ClassId = "guerreiro" | "paladino" | "cacador" | "barbaro" | "mago" | "clerigo" | "bardo" | "ladino";
// modelo de arma (game/rig.ts) de cada classe
// (a segunda linha é a outra arma de cada classe: daikatana, maça, dois machados, besta, varinha com orbe)
export type WeaponModel = "greatsword" | "sword" | "axe" | "bow" | "staff"
  | "katana" | "mace" | "axes" | "crossbow" | "wand" | "crozier" | "bell" | "lute" | "flute" | "daggers" | "claws"
  // as que vieram depois (ARMAS-MAOS.md): espada longa, martelo de guerra, espada curta, alabarda, duas espadas, mangual, duas bestas leves, clava, foice, estandarte, maracas
  // (a katana ficou guardada pro Samurai: nenhum item usa)
  | "longsword" | "warhammer" | "shortsword" | "halberd" | "twinswords" | "flail" | "handbows" | "club" | "scythe" | "banner" | "maracas" | "scepter";
// como a arma ocupa as mãos
export type Maos = "uma" | "duas" | "par" | "conjunto";
// o que vai na mão esquerda quando a arma é um conjunto (ou a adaga da Espada e Adaga)
export type OffModel = "escudo" | "broquel" | "aparo" | "orbe" | "livro" | "tomo" | "relicario" | "lanterna";
export const OFFS: OffModel[] = ["escudo", "broquel", "aparo", "orbe", "livro", "tomo", "relicario", "lanterna"];
// o desenho da mão esquerda num número só: o tipo vezes dez mil, mais a variante do tema (o escudo é o zero, como sempre foi)
export const offDe = (m: OffModel, v: number) => OFFS.indexOf(m) * 10000 + v;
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
  | "block"
  | "critCap" // aumenta o teto da taxa crítica
  | "skillDmg" // dano de habilidade
  | "buffPow"; // força de buff e cura

export type Stats = Record<StatKey, number> & { corte?: number }; // `corte`: força do nível (progression.ts)

export type Grade = "comum" | "encantado" | "raro" | "heroico" | "lendario";
export type Tier = "baixo" | "medio" | "alto" | "altissimo" | "supremo";
// material que se coleta: seis graus, um a cada dez níveis (data/oficios.ts). `baixo`, `medio` e `alto` já existiam, e quem tinha guardado continua tendo
export type Grau = "cru" | "baixo" | "medio" | "frio" | "alto" | "topo";

export type EquipSlot = "weapon" | "head" | "chest" | "shoulders" | "hands" | "legs" | "feet" | "back" | "neck" | "ring1" | "ring2" | "ring3" | "ring4" | "ear1" | "ear2" | "wrist1" | "wrist2";
// as peças de armadura, que mudam o corpo e têm refino e encaixe
export type ArmorSlot = "head" | "chest" | "shoulders" | "hands" | "legs" | "feet";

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
  refine?: number; // +0 a +15
  engr?: ({ stat: StatKey; lv: number } | null)[]; // o que foi gravado em cada encaixe (nível 1 a 4)
  chis?: boolean; // já levou o Cinzel
  desp?: number; // arma lendária: quantos passos já despertou (0 a 5)
  por?: string; // feito à mão: quem fez
  nv?: number; // bolsinha de conquista: o nível de quem ganhou
  mae?: { stat: StatKey; value: number; grade: Grade }; // a maestria de quem fez: toda peça feita à mão tem uma
}

// item no inventário em grade: posição da célula superior esquerda
export interface InvEntry {
  item: ItemInstance;
  x: number;
  y: number;
}

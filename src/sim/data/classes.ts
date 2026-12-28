import type { ClassId, Primary, WeaponModel } from "../types";

export interface ClassDef {
  id: ClassId;
  name: string;
  weapon: WeaponModel;
  train: string; // treino da arma
  range: number; // alcance do golpe automático, em quadrados
  magic?: boolean; // bate com o ataque mágico
  desc: string;
  base: Record<Primary, number>; // primários iniciais
  hpBase: number;
  hpPerLevel: number;
  hpPerVit: number;
  mpBase: number;
  mpPerLevel: number;
  mpPerInt: number;
  attackTime: number; // segundos entre golpes automáticos, sem bônus
  start: { equip: string[]; inv: [string, number][] };
}

export const CLASSES: Record<ClassId, ClassDef> = {
  guerreiro: {
    id: "guerreiro",
    name: "Guerreiro",
    weapon: "greatsword",
    train: "montante",
    range: 1,
    desc: "Montante de duas mãos. Golpes largos e pesados, muito dano em área.",
    base: { vit: 10, int: 3, for: 12, des: 7 },
    hpBase: 140,
    hpPerLevel: 20,
    hpPerVit: 14,
    mpBase: 40,
    mpPerLevel: 5,
    mpPerInt: 8,
    attackTime: 1.7,
    start: { equip: ["montante-enferrujado", "chest-enferrujado", "feet-enferrujado"], inv: [["pocao-vida-p", 10], ["pocao-mana-p", 5]] },
  },
  paladino: {
    id: "paladino",
    name: "Paladino",
    weapon: "sword",
    train: "espada",
    range: 1,
    desc: "Espada, escudo e luz. Bloqueia, se cura e fica de pé quando a luta aperta.",
    base: { vit: 11, int: 6, for: 10, des: 5 },
    hpBase: 150,
    hpPerLevel: 21,
    hpPerVit: 15,
    mpBase: 55,
    mpPerLevel: 5,
    mpPerInt: 9,
    attackTime: 1.5,
    start: { equip: ["espada-enferrujado", "escudo-enferrujado", "chest-enferrujado", "feet-enferrujado"], inv: [["pocao-vida-p", 10], ["pocao-mana-p", 5]] },
  },
  cacador: {
    id: "cacador",
    name: "Caçadora",
    weapon: "bow",
    train: "arco",
    range: 6,
    desc: "Arco e pés leves. Atira de longe e não deixa ninguém chegar perto.",
    base: { vit: 7, int: 5, for: 7, des: 13 },
    hpBase: 125,
    hpPerLevel: 17,
    hpPerVit: 12,
    mpBase: 45,
    mpPerLevel: 5,
    mpPerInt: 8,
    attackTime: 1.7,
    start: { equip: ["arco-enferrujado", "chest-enferrujado", "feet-enferrujado"], inv: [["pocao-vida-p", 10], ["pocao-mana-p", 5]] },
  },
  barbaro: {
    id: "barbaro",
    name: "Bárbaro",
    weapon: "axe",
    train: "machado",
    range: 1,
    desc: "Machado enorme e nenhum medo. Fica mais perigoso quanto mais apanha.",
    base: { vit: 12, int: 2, for: 13, des: 5 },
    hpBase: 160,
    hpPerLevel: 23,
    hpPerVit: 15,
    mpBase: 40,
    mpPerLevel: 4,
    mpPerInt: 8,
    attackTime: 1.9,
    start: { equip: ["machado-enferrujado", "chest-enferrujado", "feet-enferrujado"], inv: [["pocao-vida-p", 10], ["pocao-mana-p", 5]] },
  },
  mago: {
    id: "mago",
    name: "Mago",
    weapon: "staff",
    train: "cajado",
    range: 5,
    magic: true,
    desc: "Fogo, gelo e raio de longe. Derruba grupos inteiros, mas cai fácil.",
    base: { vit: 7, int: 15, for: 3, des: 7 },
    hpBase: 110,
    hpPerLevel: 14,
    hpPerVit: 11,
    mpBase: 60,
    mpPerLevel: 6,
    mpPerInt: 8,
    attackTime: 1.7,
    start: { equip: ["cajado-enferrujado", "chest-enferrujado", "feet-enferrujado"], inv: [["pocao-vida-p", 8], ["pocao-mana-p", 12]] },
  },
  clerigo: {
    id: "clerigo",
    name: "Clérigo",
    weapon: "crozier",
    train: "baculo",
    range: 5,
    magic: true,
    desc: "Luz que cura e luz que queima. Bate menos que os outros, e é o único que levanta quem caiu.",
    base: { vit: 10, int: 13, for: 3, des: 6 },
    hpBase: 130,
    hpPerLevel: 17,
    hpPerVit: 13,
    mpBase: 65,
    mpPerLevel: 6,
    mpPerInt: 8,
    attackTime: 1.7,
    start: { equip: ["baculo-enferrujado", "chest-enferrujado", "feet-enferrujado"], inv: [["pocao-vida-p", 6], ["pocao-mana-p", 12]] },
  },
  bardo: {
    id: "bardo",
    name: "Bardo",
    weapon: "lute",
    train: "alaude",
    range: 5,
    magic: true,
    desc: "Luta tocando. Mantém uma canção no ar, troca na hora certa, e todo mundo em volta bate mais.",
    base: { vit: 8, int: 12, for: 3, des: 9 },
    hpBase: 132,
    hpPerLevel: 15,
    hpPerVit: 13,
    mpBase: 60,
    mpPerLevel: 5,
    mpPerInt: 8,
    attackTime: 1.7,
    start: { equip: ["alaude-enferrujado", "chest-enferrujado", "feet-enferrujado"], inv: [["pocao-vida-p", 8], ["pocao-mana-p", 10]] },
  },
  ladino: {
    id: "ladino",
    name: "Ladino",
    weapon: "daggers",
    train: "adagas",
    range: 1,
    desc: "Duas lâminas curtas e paciência. Chama um de longe com a adaga, abre brechas e acaba com ele antes que os outros vejam.",
    base: { vit: 8, int: 4, for: 7, des: 13 },
    hpBase: 135,
    hpPerLevel: 18,
    hpPerVit: 13,
    mpBase: 50,
    mpPerLevel: 5,
    mpPerInt: 8,
    attackTime: 1.25,
    start: { equip: ["adagas-enferrujado", "chest-enferrujado", "feet-enferrujado"], inv: [["pocao-vida-p", 10], ["pocao-mana-p", 5]] },
  },
};

export const PRIMARY_NAMES: Record<Primary, string> = { vit: "Vitalidade", int: "Inteligência", for: "Força", des: "Destreza" };
export const POINTS_PER_LEVEL = 3;
// custo crescente: subir de v pra v+1 (REGRAS.md, seção 3)
export const attrCost = (v: number) => (v < 60 ? 1 : v < 100 ? 2 : 3);

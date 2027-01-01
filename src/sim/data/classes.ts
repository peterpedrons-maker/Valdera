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
  // CADA UM CRESCE NO QUE É BOM (pedido do dono, 31/12). `cresce`: quanto a força do nível soma por nível em vida, ataque e defesa (a média do jogo, e a dos bichos, é 8).
  // `ponto`: quanto um ponto de Força, de Destreza e de Inteligência dá de ataque e de ataque mágico nesta classe
  cresce: { vida: number; ataque: number; defesa: number };
  ponto: { for: number; des: number; int: number };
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
    desc: "Aço pesado e técnica. Golpes largos e pesados, muito dano em área.",
    base: { vit: 10, int: 3, for: 12, des: 7 },
    hpBase: 140,
    hpPerLevel: 20,
    hpPerVit: 16,
    cresce: { vida: 8.8, ataque: 7.8, defesa: 9.0 },
    ponto: { for: 2, des: 0.5, int: 0.8 },
    mpBase: 40,
    mpPerLevel: 5,
    mpPerInt: 8,
    attackTime: 1.7,
    start: { equip: ["montante-enferrujado", "chest-enferrujado", "feet-enferrujado"], inv: [["pocao-vida-p", 15]] },
  },
  paladino: {
    id: "paladino",
    name: "Paladino",
    weapon: "mace",
    train: "maca",
    range: 1,
    desc: "Maça, escudo e luz. Bloqueia, se cura e fica de pé quando a luta aperta.",
    base: { vit: 11, int: 6, for: 10, des: 5 },
    hpBase: 150,
    hpPerLevel: 21,
    hpPerVit: 17,
    cresce: { vida: 8.6, ataque: 7.6, defesa: 9.0 },
    ponto: { for: 2, des: 0.5, int: 1.2 },
    mpBase: 55,
    mpPerLevel: 5,
    mpPerInt: 9,
    attackTime: 1.6,
    start: { equip: ["maca-enferrujado", "chest-enferrujado", "feet-enferrujado"], inv: [["pocao-vida-p", 10], ["pocao-mana-p", 5]] },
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
    hpPerVit: 13,
    cresce: { vida: 8.4, ataque: 8.8, defesa: 8.3 },
    ponto: { for: 0.8, des: 1.7, int: 1 },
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
    hpPerVit: 17,
    cresce: { vida: 9.0, ataque: 8.3, defesa: 7.2 },
    ponto: { for: 2.1, des: 0.4, int: 0.6 },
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
    hpPerVit: 13,
    cresce: { vida: 8.8, ataque: 8.4, defesa: 8.5 },
    ponto: { for: 0.8, des: 0.4, int: 2.45 },
    mpBase: 60,
    mpPerLevel: 6,
    mpPerInt: 8,
    attackTime: 1.7,
    start: { equip: ["cajado-enferrujado", "chest-enferrujado", "feet-enferrujado"], inv: [["pocao-vida-p", 8], ["pocao-mana-p", 12]] },
  },
  clerigo: {
    id: "clerigo",
    name: "Clérigo",
    weapon: "scepter",
    train: "baculo",
    range: 5,
    magic: true,
    desc: "Luz que cura e luz que queima. Bate menos que os outros, e é o único que levanta quem caiu.",
    base: { vit: 10, int: 13, for: 3, des: 6 },
    hpBase: 130,
    hpPerLevel: 17,
    hpPerVit: 13,
    cresce: { vida: 8.0, ataque: 7.9, defesa: 7.8 },
    ponto: { for: 1, des: 0.4, int: 2.4 },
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
    cresce: { vida: 8.1, ataque: 8.1, defesa: 8.0 },
    ponto: { for: 1, des: 2, int: 2.4 } /* a Destreza só conta com as maracas, que batem com o ataque físico */,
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
    hpPerVit: 12,
    cresce: { vida: 7.6, ataque: 8.7, defesa: 7.6 },
    ponto: { for: 0.8, des: 1.7, int: 0.8 },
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

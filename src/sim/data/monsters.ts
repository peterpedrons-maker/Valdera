// Monstros: atributos saem do nível × multiplicadores da espécie. Cada espécie tem uma
// esquiva diferente (lobo ágil, urso lento) — é isso que faz a precisão importar.

export type Behavior = "pack" | "charger" | "brute";

export interface MonsterTpl {
  id: string;
  name: string;
  levels: [number, number];
  behavior: Behavior;
  hp: number;
  atk: number;
  def: number;
  acc: number;
  eva: number;
  xp: number;
  speed: number; // velocidade andando/perseguindo (m/s)
  aggro: number; // distância em que nota o jogador
  reach: number; // alcance do ataque
  attackCd: [number, number];
  windup: number; // aviso antes do golpe (s)
  power: number; // força do golpe normal
  radius: number;
  scale: number;
  drops: { gold: number; potHp: number; potMp: number; equip: number; refine: number };
}

export const MONSTERS: Record<string, MonsterTpl> = {
  lobo: {
    id: "lobo", name: "Lobo Cinzento", levels: [2, 6], behavior: "pack",
    hp: 0.8, atk: 0.9, def: 0.7, acc: 1.05, eva: 1.6, xp: 1,
    speed: 3.6, aggro: 7, reach: 1.25, attackCd: [1.4, 2.4], windup: 0.42, power: 1, radius: 0.45, scale: 1,
    drops: { gold: 0.75, potHp: 0.1, potMp: 0.05, equip: 0.06, refine: 0.04 },
  },
  javali: {
    id: "javali", name: "Javali Selvagem", levels: [5, 10], behavior: "charger",
    hp: 1.25, atk: 1.1, def: 1.15, acc: 1, eva: 0.8, xp: 1.15,
    speed: 2.3, aggro: 6.5, reach: 1.3, attackCd: [2.2, 3.4], windup: 0.7, power: 1.35, radius: 0.55, scale: 1,
    drops: { gold: 0.8, potHp: 0.12, potMp: 0.06, equip: 0.08, refine: 0.05 },
  },
  urso: {
    id: "urso", name: "Urso Pardo", levels: [10, 15], behavior: "brute",
    hp: 2.3, atk: 1.45, def: 1.45, acc: 0.95, eva: 0.5, xp: 1.9,
    speed: 2.0, aggro: 6, reach: 1.7, attackCd: [2.4, 3.6], windup: 0.75, power: 1.6, radius: 0.8, scale: 1,
    drops: { gold: 0.9, potHp: 0.16, potMp: 0.08, equip: 0.12, refine: 0.08 },
  },
};

export interface MonsterStats {
  hpMax: number;
  atk: number;
  def: number;
  acc: number;
  eva: number;
  xp: number;
}

export function monsterStats(t: MonsterTpl, L: number): MonsterStats {
  return {
    hpMax: Math.round((50 + L * 34) * t.hp),
    atk: Math.round((10 + L * 5) * t.atk),
    def: Math.round((4 + L * 3) * t.def),
    acc: Math.round((60 + L * 3) * t.acc),
    eva: Math.round((8 + L * 1.6) * t.eva),
    xp: Math.round((8 + L * 9 + L * L * 0.8) * t.xp),
  };
}

import type { ClassId } from "../types";

// Magias e golpes especiais do modo em quadrados.
//  melee: alvo encostado · rush: corre até o alvo · ring: os 8 quadrados em volta
//  ground: área 3×3 que fica no chão · heal: cura · buff: efeito em si mesmo
export interface Spell {
  id: string;
  name: string;
  kind: "melee" | "rush" | "ring" | "ground" | "heal" | "buff";
  mp: number;
  cd: number;
  power: number; // × ataque (na cura: fração do HP máximo)
  range: number;
  dur?: number;
  stun?: number;
  color: string;
  desc: string;
}
export const SPELLS: Record<ClassId, Spell[]> = {
  guerreiro: [
    { id: "brutal", name: "Golpe Brutal", kind: "melee", mp: 10, cd: 4, power: 2.2, range: 1, color: "#ffb060", desc: "Um golpe com todo o peso do montante: 220% de dano no alvo." },
    { id: "giro", name: "Giro de Aço", kind: "ring", mp: 16, cd: 6, power: 1.3, range: 1, color: "#9fe0ff", desc: "Gira o montante e acerta os 8 quadrados em volta (130%)." },
    { id: "investida", name: "Investida", kind: "rush", mp: 12, cd: 8, power: 1.4, range: 5, stun: 1.4, color: "#ffd47f", desc: "Corre até o alvo (até 5 quadrados), causa 140% e atordoa." },
    { id: "grito", name: "Grito de Guerra", kind: "buff", mp: 20, cd: 25, power: 0, range: 0, dur: 12, color: "#ff7a4a", desc: "+30% de dano por 12 segundos." },
  ],
  paladino: [
    { id: "sagrado", name: "Golpe Sagrado", kind: "melee", mp: 10, cd: 4, power: 1.9, range: 1, color: "#ffe28a", desc: "Lâmina de luz: 190% de dano no alvo." },
    { id: "cura", name: "Luz Curativa", kind: "heal", mp: 18, cd: 8, power: 0.28, range: 0, color: "#9cffb0", desc: "Recupera 28% do HP máximo." },
    { id: "consagrar", name: "Consagração", kind: "ground", mp: 20, cd: 10, power: 0.6, range: 1, dur: 5, color: "#ffd04a", desc: "Solo sagrado de 3×3: 60% de dano por segundo, por 5 segundos." },
    { id: "escudo", name: "Escudo da Fé", kind: "buff", mp: 22, cd: 28, power: 0, range: 0, dur: 6, color: "#8fc8ff", desc: "Recebe só 25% do dano por 6 segundos." },
  ],
};

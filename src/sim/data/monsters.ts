import { BESTIARIO, RAROS, rarify } from "./bestiario";

// Monstros: atributos saem do nível × multiplicadores da espécie. Cada espécie tem uma
// esquiva diferente (lobo ágil, urso lento) — é isso que faz a precisão importar.

export type Special = "arrancada" | "patada" | "bote" | "teia";
// ---------------------------------------------------------------- jeito de lutar (bestiário)
// Todo golpe forte é um desenho de quadrados que avisa antes de cair. O que muda de um monstro pro outro é o
// desenho, o que o golpe faz em quem é pego, e as manias (`Traits`).
//  alvo: 1 quadrado, embaixo de você · area: 3 × 3 embaixo de você · linha: reta de r quadrados · leque: abre à frente
//  arco: os 3 da frente · volta: em volta dele, raio r · cruz: 4 braços de r · tabuleiro: xadrez em volta de você
//  curva: meia-lua na sua distância · x: as 4 diagonais
export type Shape = "alvo" | "area" | "linha" | "leque" | "arco" | "volta" | "cruz" | "tabuleiro" | "curva" | "x";
export type Pool = "fogo" | "veneno" | "gelo" | "sombra";
export type Status = "slow" | "root" | "stun" | "blind" | "weak" | "noheal" | "expose" | "confuse";
// o que o golpe deixa em você (em segundos)
export interface Fx extends Partial<Record<Status, number>> {
  dot?: [string, number, number]; // nome (veneno, sangue, fogo, febre), força total e duração
  push?: number;
  pull?: boolean;
  steal?: "ouro" | "poção" | "bênção";
  leech?: number; // cura o monstro nesta parte do dano
}
export interface Move {
  s: Shape;
  r?: number; // alcance ou raio, conforme o desenho
  w: number; // aviso (s)
  p: number; // força
  every: [number, number];
  go?: "corre" | "pula" | "cava" | "some"; // o corpo vai junto: atropela, salta, surge do chão, teleporta
  fx?: Fx;
  pool?: [Pool, number]; // o chão fica assim por n segundos
  name?: string; // aparece em cima dele
  c?: string; // cor do efeito
}
export interface Traits {
  range?: number; // golpe normal de longe, neste alcance
  shot?: string; // cor do que ele atira
  kite?: boolean; // recua se você encosta
  still?: boolean; // não anda
  calm?: number; // fica parado feito estátua até você chegar a esta distância
  flee?: boolean; // roubou, foge
  alarm?: boolean; // apanhou: chama todo mundo em volta
  boom?: { p: number; w: number; fx?: Fx; pool?: [Pool, number] }; // explode ao morrer
  split?: [string, number]; // ao morrer, aparecem estes
  revive?: [number, number]; // levanta uma vez, com esta parte da vida, depois de n segundos
  smash?: boolean; // ...a não ser que caia com uma habilidade
  bond?: boolean; // levanta enquanto houver outro do bando de pé
  leave?: [Pool, number]; // deixa uma poça ao morrer
  trail?: Pool; // deixa rastro por onde passa
  heal?: number; // cura os outros nesta parte da vida
  war?: number; // grita: os outros batem este tanto mais forte
  raise?: string; // levanta um destes de cada corpo caído
  eat?: boolean; // come os caídos e cresce
  rage?: [number, number]; // abaixo desta parte da vida, bate e corre este tanto mais
  regen?: number; // parte da vida que recupera por segundo
  moss?: number; // idem, encostado em árvore ou pedra
  hide?: number; // invisível até bater; o primeiro golpe multiplica por isto
  guard?: [number, number, number]; // segundos aberto, segundos fechado, e % que segura fechado
  wall?: number; // quem está do lado dele leva este % a menos
  form?: number; // cada igual do lado: este % a menos
  counter?: number; // a cada n golpes seguidos, revida na hora
  gaze?: "anda" | "costas"; // só anda quando você anda · só anda quando você não está olhando
  copy?: "habilidade" | "classe"; // luta com o que você usou por último · com a sua classe
  turn?: string; // na metade da vida, vira isto
  twin?: boolean; // quando a luta começa, são dois
  combo?: number; // golpes por ataque
  back?: number; // pelas costas, multiplica por isto
  hungry?: number; // com você ferido, multiplica por isto
  scent?: boolean; // percebe de longe quem está com pouca vida, e não perde o rastro
  seq?: boolean; // usa os golpes sempre na mesma ordem
}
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
  body?: string; // desenho usado (senão, o próprio id)
  tint?: string; // raro: o corpo do parente, com outra luz
  drops: { gold: number; potHp: number; potMp: number; equip: number; refine: number };
  // golpe especial: avisa com quadrados vermelhos antes de cair, e dá pra sair andando
  //  arrancada: dispara em linha reta; se errar, fica tonto · patada: os 3 quadrados da frente
  //  bote: salta de longe em cima · teia: prende o passo de longe
  special?: { kind: Special; every: [number, number]; warn: number; power: number; from?: number }; // from = nível em que passa a usar
  map?: string; // em que mapa vive
  rare?: boolean; // raro, com nome próprio
  how?: string; // como luta, em uma linha
  bite?: Fx & { p: number }; // o golpe normal, com esta chance, também faz isto
  moves?: Move[];
  t?: Traits;
  relics?: { from: string; v: number; p: number }[]; // acessórios que derruba: de que caverna, versão +N e chance
  retreat?: boolean; // morde e se afasta
  summon?: [string, number]; // chefe: chama ajuda na metade da vida
  undead?: boolean; // morto-vivo: a luz do Paladino pega mais forte
  boss?: boolean; // chefe: golpe de área avisado no chão e saque garantido
}

export const MONSTERS: Record<string, MonsterTpl> = {
  lobo: {
    id: "lobo", name: "Lobo Cinzento", levels: [2, 14], behavior: "pack",
    hp: 0.8, atk: 0.9, def: 0.7, acc: 1.05, eva: 1.6, xp: 1,
    speed: 3.6, aggro: 7, reach: 1.25, attackCd: [1.4, 2.4], windup: 0.42, power: 1, radius: 0.45, scale: 1,
    special: { kind: "bote", every: [7, 11], warn: 0.6, power: 1.3, from: 6 },
    drops: { gold: 0.75, potHp: 0.1, potMp: 0.05, equip: 0.06, refine: 0.04 },
  },
  javali: {
    id: "javali", name: "Javali Selvagem", levels: [5, 10], behavior: "charger",
    hp: 1.25, atk: 1.1, def: 1.15, acc: 1, eva: 0.8, xp: 1.15,
    speed: 2.3, aggro: 6.5, reach: 1.3, attackCd: [2.2, 3.4], windup: 0.7, power: 1.35, radius: 0.55, scale: 1,
    special: { kind: "arrancada", every: [7, 11], warn: 0.85, power: 1.6 },
    drops: { gold: 0.8, potHp: 0.12, potMp: 0.06, equip: 0.08, refine: 0.05 },
  },
  urso: {
    id: "urso", name: "Urso Pardo", levels: [10, 15], behavior: "brute",
    hp: 2.3, atk: 1.45, def: 1.45, acc: 0.95, eva: 0.5, xp: 1.9,
    speed: 2.0, aggro: 6, reach: 1.7, attackCd: [2.4, 3.6], windup: 0.75, power: 1.6, radius: 0.8, scale: 1,
    special: { kind: "patada", every: [6, 9], warn: 0.95, power: 1.7 },
    drops: { gold: 0.9, potHp: 0.16, potMp: 0.08, equip: 0.12, refine: 0.08 },
  },

  // ---- cavernas
  ratazana: {
    id: "ratazana", name: "Ratazana", levels: [2, 5], behavior: "pack",
    hp: 0.6, atk: 0.75, def: 0.6, acc: 1, eva: 1.3, xp: 0.8,
    speed: 3.1, aggro: 5, reach: 1.2, attackCd: [1.3, 2.2], windup: 0.35, power: 0.9, radius: 0.35, scale: 1,
    drops: { gold: 0.7, potHp: 0.12, potMp: 0.05, equip: 0.06, refine: 0.04 },
  },
  morcego: {
    id: "morcego", name: "Morcego da Gruta", levels: [2, 16], behavior: "pack",
    hp: 0.5, atk: 0.8, def: 0.5, acc: 1.1, eva: 2.1, xp: 0.8,
    speed: 4.0, aggro: 6, reach: 1.2, attackCd: [1.1, 2.0], windup: 0.3, power: 0.85, radius: 0.35, scale: 1,
    retreat: true,
    drops: { gold: 0.55, potHp: 0.08, potMp: 0.1, equip: 0.05, refine: 0.05 },
  },
  aranha: {
    id: "aranha", name: "Aranha das Fendas", levels: [4, 14], behavior: "charger",
    hp: 0.95, atk: 1.05, def: 0.9, acc: 1.1, eva: 1.1, xp: 1.15,
    speed: 2.8, aggro: 5, reach: 1.25, attackCd: [1.5, 2.6], windup: 0.45, power: 1.15, radius: 0.45, scale: 1,
    special: { kind: "teia", every: [7, 11], warn: 0.75, power: 0.5 },
    drops: { gold: 0.75, potHp: 0.12, potMp: 0.08, equip: 0.09, refine: 0.06 },
    relics: [{ from: "Gruta do Carvalho", v: 0, p: 0.004 }, { from: "Gruta do Carvalho", v: 1, p: 0.0012 }],
  },
  esqueleto: {
    id: "esqueleto", name: "Esqueleto da Guarda", levels: [14, 18], behavior: "brute", undead: true,
    hp: 1.35, atk: 1.2, def: 1.3, acc: 1.05, eva: 0.8, xp: 1.5,
    speed: 2.5, aggro: 6, reach: 1.3, attackCd: [1.6, 2.6], windup: 0.5, power: 1.25, radius: 0.45, scale: 1,
    special: { kind: "patada", every: [6, 9], warn: 0.85, power: 1.5 },
    drops: { gold: 0.9, potHp: 0.14, potMp: 0.1, equip: 0.13, refine: 0.09 },
    relics: [{ from: "Gruta do Urso-Rei", v: 0, p: 0.006 }, { from: "Gruta do Urso-Rei", v: 1, p: 0.002 }],
  },
  "aranha-mae": {
    id: "aranha-mae", name: "Aranha-Mãe", levels: [8, 8], behavior: "charger", boss: true,
    hp: 14, atk: 1.35, def: 1.2, acc: 1.15, eva: 0.8, xp: 9,
    speed: 2.6, aggro: 7, reach: 1.6, attackCd: [1.5, 2.2], windup: 0.5, power: 1.35, radius: 0.9, scale: 1,
    special: { kind: "teia", every: [8, 12], warn: 0.75, power: 0.5 },
    summon: ["aranha", 2],
    drops: { gold: 1, potHp: 1, potMp: 0.6, equip: 1, refine: 0.8 },
    relics: [{ from: "Gruta do Carvalho", v: 0, p: 0.3 }, { from: "Gruta do Carvalho", v: 1, p: 0.1 }],
  },
  "lobo-alfa": {
    id: "lobo-alfa", name: "Lobo Alfa", levels: [14, 14], behavior: "pack", boss: true,
    hp: 19, atk: 1.4, def: 1.25, acc: 1.15, eva: 1.3, xp: 10,
    speed: 3.8, aggro: 7, reach: 1.5, attackCd: [1.2, 2.0], windup: 0.42, power: 1.3, radius: 0.7, scale: 1,
    special: { kind: "bote", every: [7, 10], warn: 0.6, power: 1.3 },
    summon: ["lobo", 2],
    drops: { gold: 1, potHp: 1, potMp: 0.6, equip: 1, refine: 0.9 },
    relics: [{ from: "Toca da Alcateia", v: 0, p: 0.25 }, { from: "Toca da Alcateia", v: 1, p: 0.18 }, { from: "Toca da Alcateia", v: 2, p: 0.04 }],
  },
  "rei-sepulto": {
    id: "rei-sepulto", name: "Rei Sepulto", levels: [19, 19], behavior: "brute", undead: true, boss: true,
    hp: 25, atk: 1.6, def: 1.5, acc: 1.15, eva: 0.8, xp: 13,
    speed: 2.3, aggro: 7, reach: 1.7, attackCd: [1.6, 2.4], windup: 0.6, power: 1.45, radius: 0.8, scale: 1,
    special: { kind: "patada", every: [7, 10], warn: 0.9, power: 1.4 },
    summon: ["esqueleto", 2],
    drops: { gold: 1, potHp: 1, potMp: 0.8, equip: 1, refine: 1 },
    relics: [{ from: "Gruta do Urso-Rei", v: 1, p: 0.3 }, { from: "Gruta do Urso-Rei", v: 2, p: 0.12 }],
  },
};

Object.assign(MONSTERS, BESTIARIO);
for (const id of ["lobo", "javali", "urso"]) MONSTERS[id].map = "Vale do Trigal";
MONSTERS.lobo.how = "Em bando; bote";
MONSTERS.javali.how = "Arrancada em linha";
MONSTERS.urso.how = "Patada larga";
for (const r of RAROS) MONSTERS[r.id] = rarify(MONSTERS[r.from], r);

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
    hpMax: Math.round((120 + L * 112) * t.hp),
    atk: Math.round((10 + L * 3.6 + L * L * 0.1 + 0.2 * Math.max(0, L - 20) ** 2) * t.atk), // depois do 20 o equipamento refinado pesa mais: o monstro acompanha
    def: Math.round((4 + L * 3) * t.def),
    acc: Math.round((18 + L) * t.acc),
    eva: Math.round((70 + L * 3.4) * (1 + 0.4 * (t.eva - 1))),
    xp: Math.round((8 + L * 9 + L * L * 0.8) * t.xp),
  };
}

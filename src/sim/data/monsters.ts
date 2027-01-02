import { aj } from "./aj";
import { CALIBRE } from "./calibre";
import { BESTIARIO, RAROS, rarify } from "./bestiario";
import { CHEFES } from "./chefes";
import { alivio, forcaDoNivel } from "../progression";

// Monstros: atributos saem do nível × multiplicadores da espécie. Cada espécie tem uma
// esquiva diferente (lobo ágil, urso lento) — é isso que faz a precisão importar.

export type Special = "arrancada" | "patada" | "bote" | "teia";
// ---------------------------------------------------------------- jeito de lutar (bestiário)
// Todo golpe forte é uma forma no chão (../formas.ts) que avisa antes de cair. O que muda de um monstro pro outro é o
// desenho, o que o golpe faz em quem é pego, e as manias (`Traits`).
//  alvo: 1 quadrado, embaixo de você · area: 3 × 3 embaixo de você · linha: reta de r quadrados · leque: abre à frente
//  arco: os 3 da frente · volta: em volta dele, raio r · cruz: 4 braços de r · tabuleiro: xadrez em volta de você
//  curva: meia-lua na sua distância · x: as 4 diagonais
// Desenhos de chefe — anel: tudo até r, menos encostado nele · estrela: as 8 direções · corredor: linha de 3 de largura
//  meia: meio círculo à frente · chuva: n pancadas espalhadas em volta de você · faixas: linhas alternadas do chão
//  gaiola: um anel fechado em volta de você, com uma saída
export type Shape = "alvo" | "area" | "linha" | "leque" | "arco" | "volta" | "cruz" | "tabuleiro" | "curva" | "x" | "anel" | "estrela" | "corredor" | "meia" | "chuva" | "faixas" | "gaiola";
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
  // ---- só chefe
  id?: string; // pose própria do golpe (src/game/chefes) e chave do efeito
  v?: string; // efeito próprio (src/game/golpes-fx.ts), com objeto depois dos dois pontos: "cai:ancora"
  wave?: [number, number]; // cai em n vezes, com este intervalo: a volta se abre, a cruz vira x, a chuva pinga
  again?: number; // repete mirando de novo em você, cada vez mais rápido
  then?: Move; // emenda outro golpe
  f?: [number, number]; // só nestas fases
  call?: [string, number]; // chama ajuda junto
  solto?: boolean; // cai enquanto ele faz outra coisa: não mexe na pose dele
}
export interface Traits {
  range?: number; // golpe normal de longe, neste alcance
  shot?: string; // cor do que ele atira
  seta?: boolean; // atira flecha, pedra ou bala (o resto é magia: a resistência mágica segura)
  kite?: boolean; // recua se você encosta
  still?: boolean; // não anda
  boneco?: boolean; // boneco de treino: apanha, não revida e se refaz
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
  pulso?: { cada: number; k: number; nome: string; c: string }; // chefe de masmorra de grupo: a cada tantos segundos, esta parte da vida de todo o grupo (sim/salas.ts)
  seq?: boolean; // usa os golpes sempre na mesma ordem
}
export type Behavior = "pack" | "charger" | "brute";

// virada de fase de um chefe: abaixo desta parte da vida ele brada, e a luta muda
export interface Phase {
  at: number;
  say: string;
  rage?: number; // bate e corre este tanto mais dali em diante
  call?: [string, number];
  shut?: number; // segundos fechado: não leva dano
}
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
  ver?: number; // que versão da espécie é (versoes.ts)
  vk?: number; // o tamanho dela em relação à espécie
  det?: string; // e o detalhe que leva no corpo (game/bichos/marcas.ts); "@" é roupa própria (pessoas.ts)
  tint?: string; // raro: o corpo do parente, com outra luz
  drops: { gold: number; potHp: number; potMp: number; equip: number; refine: number };
  // golpe especial: avisa com quadrados vermelhos antes de cair, e dá pra sair andando
  //  arrancada: dispara em linha reta; se errar, fica tonto · patada: os 3 quadrados da frente
  //  bote: salta de longe em cima · teia: prende o passo de longe
  special?: { kind: Special; every: [number, number]; warn: number; power: number; from?: number }; // from = nível em que passa a usar
  map?: string; // em que mapa vive
  rare?: boolean; // raro, com nome próprio
  feroz?: boolean; // inimigo isolado (spots.ts): mais vida, defesa e força, e mais experiência
  lider?: boolean; // líder de um spot: o mesmo bicho, maior e com nome
  how?: string; // como luta, em uma linha
  bite?: Fx & { p: number }; // o golpe normal, com esta chance, também faz isto
  moves?: Move[];
  t?: Traits;
  title?: string; // chefe: o que aparece embaixo do nome quando a luta começa
  phases?: Phase[];
  relics?: { from: string; v: number; p: number }[]; // acessórios que derruba: de que caverna, versão +N e chance
  tesouro?: [string, string]; // masmorra: as armas (chave do tema) e o conjunto que se vem buscar aqui
  garimpo?: boolean; // masmorra de garimpo: cai muito mais equipamento e pedra, também do metal de baixo
  deGrupo?: true; // chefe de masmorra de grupo que se pode encontrar fora da cópia (Campo de Prova): vale com ele tudo que vale na masmorra de portal
  desafio?: boolean; // masmorra de desafio: luta mais dura, Cinzel e pergaminho raro; cada chefe só aparece uma vez por dia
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
    id: "javali", name: "Javali Selvagem", levels: [4, 14], behavior: "charger",
    hp: 1.25, atk: 1.1, def: 1.15, acc: 1, eva: 0.8, xp: 1.15,
    speed: 2.3, aggro: 6.5, reach: 1.3, attackCd: [2.2, 3.4], windup: 0.7, power: 1.35, radius: 0.55, scale: 1,
    special: { kind: "arrancada", every: [7, 11], warn: 0.85, power: 1.6 },
    drops: { gold: 0.8, potHp: 0.12, potMp: 0.06, equip: 0.08, refine: 0.05 },
  },
  urso: {
    id: "urso", name: "Urso Pardo", levels: [9, 15], behavior: "brute",
    hp: 2.3, atk: 1.45, def: 1.45, acc: 0.95, eva: 0.5, xp: 1.9,
    speed: 2.0, aggro: 6, reach: 1.7, attackCd: [2.4, 3.6], windup: 0.75, power: 1.6, radius: 0.8, scale: 1,
    special: { kind: "patada", every: [6, 9], warn: 0.95, power: 1.7 },
    drops: { gold: 0.9, potHp: 0.16, potMp: 0.08, equip: 0.12, refine: 0.08 },
  },

  // ---- cavernas
  ratazana: {
    id: "ratazana", name: "Ratazana", levels: [1, 5], behavior: "pack",
    hp: 0.6, atk: 0.75, def: 0.6, acc: 1, eva: 1.3, xp: 0.8,
    speed: 3.1, aggro: 5, reach: 1.2, attackCd: [1.3, 2.2], windup: 0.35, power: 0.9, radius: 0.35, scale: 1,
    drops: { gold: 0.7, potHp: 0.12, potMp: 0.05, equip: 0.06, refine: 0.04 },
  },
  morcego: {
    id: "morcego", name: "Morcego da Gruta", levels: [2, 16], behavior: "pack",
    hp: 0.5, atk: 0.8, def: 0.5, acc: 1.1, eva: 2.1, xp: 0.8,
    speed: 2.9, aggro: 6, reach: 1.2, attackCd: [1.1, 2.0], windup: 0.3, power: 0.85, radius: 0.35, scale: 1,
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
};

Object.assign(MONSTERS, BESTIARIO, CHEFES);
for (const id of ["lobo", "javali", "urso"]) MONSTERS[id].map = "Vale do Trigal";
MONSTERS.lobo.how = "Em bando; bote";
MONSTERS.javali.how = "Arrancada em linha";
MONSTERS.urso.how = "Patada larga";
for (const r of RAROS) MONSTERS[r.id] = rarify(MONSTERS[r.from], r);

export interface MonsterStats {
  hpMax: number;
  atk: number;
  def: number; // armadura: segura arma
  res: number; // resistência mágica: segura magia. Mesma régua da armadura
  acc: number;
  eva: number;
  xp: number;
  corte?: number;
}

// Vida a mais, por cima da régua do nível. Comum: nada no nível 1, 20% do 10 em diante. Chefe: de 30 a 60%, mais nos altos, porque lá se chega de
// Heroico e Lendário, que passaram a valer de verdade (stats.ts). Luta de chefe é longa de propósito; o ataque dele não subiu.
// `DUROS`: os de desafio e o último de cada masmorra grande, do 22 em diante. Chefe é o desafio do jogo (pedido do dono, 01/01/2027: o Capitão Afogado caía em minuto e meio, sem poção).
// O de masmorra de grupo (`pulso`) tem a régua dele, medida com a tríade (tools/triade.ts): fica como era.
const DUROS = new Set(["honorio", "brites", "olegario", "leocadia", "tomas", "esteio", "dona-cinza", "a-sede", "khaled"]);
const sobe = (L: number, a: number, b: number) => Math.max(0, Math.min(1, (L - a) / (b - a)));
export const chefeDuro = (t: { id: string; desafio?: boolean }) => !!t.desafio || DUROS.has(t.id);
export const vidaDeChefe = (L: number, duro = true, grupo = false) => (grupo ? (duro ? 1.3 + 0.3 * sobe(L, 10, 40) : 0.7) : (duro ? 1.8 + 0.4 * sobe(L, 22, 45) : 0.85 + 0.75 * sobe(L, 8, 32)) * (1 + 0.25 * sobe(L, 20, 45)));
// o golpe comum do chefe: no começo leve, e do 20 em diante pesado de verdade
export const maoDeChefe = (t: MonsterTpl, L: number) => (t.deGrupo ? 5.6 : t.t?.pulso ? 1 : degrau(L)); // o de grupo é pancada de tanque
// a régua sai da medida (npm run solo): de peça média, qualquer classe vence sozinha jogando com atenção. Do 20 em diante o ataque base já sobe mais que a vida de quem joga, por isso ela desce
const REGUA: [number, number][] = [[1, 0.85], [8, 0.95], [14, 1.75], [20, 2], [26, 1.5], [36, 1.1], [50, 0.95]];
function degrau(L: number) { for (let i = 1; i < REGUA.length; i++) { const [a, x] = REGUA[i - 1], [b, y] = REGUA[i]; if (L <= b) return x + (y - x) * Math.max(0, (L - a) / (b - a)); } return REGUA[REGUA.length - 1][1]; }
// CALIBRE (dono, 01/01/2027; npm run teto): o chefe é medido contra peça BOA (heroico +8, runa 2), não contra a média. Só a vida subia; a defesa e a pancada ficavam pra trás,
// e de peça boa em diante ninguém sentia o chefe. A defesa dobra até o 45, e a armadura rende cada vez menos contra ele: peça melhor continua valendo, mas ninguém fica imortal.
export const defesaDeChefe = (L: number) => 1 + sobe(L, 10, 45);
// a esquiva de quem usa couro cresce bem mais depressa que a precisão dele: no 50 metade dos golpes passava no vazio
const miraDeChefe = (L: number) => 1 + sobe(L, 15, 50);
const FURA = 1000; // a defesa (sem a força do nível) em que o chefe ignora metade dela
export const furaDeChefe = (def: number) => (100 * def) / (def + FURA);
// bicho comum: do 25 em diante acompanha um pouco mais quem já tem peça boa
const maoDeComum = (L: number) => 1 + 0.2 * sobe(L, 12, 25) + 1 * sobe(L, 22, 48), defesaDeComum = (L: number) => 1 + 0.4 * sobe(L, 25, 50);
export const vidaDeComum = (L: number) => 1 + 0.2 * Math.min(1, (L - 1) / 9);
// bicho gordo paga o que custa: o tempo pra derrubar segue a vida e a defesa (medido nas 91 espécies), e a XP nunca fica abaixo disso. O urso levava 2,4 vezes o tempo e pagava 1,65
export const xpJusta = (t: MonsterTpl) => (t.boss || t.rare || t.phases || t.feroz ? t.xp : Math.max(t.xp, 1.2 * t.hp ** 0.72 * t.def ** 0.52));
// ARMADURA E RESISTÊNCIA (dono, 02/01/2027: "precisam ser diferentes e fazer sentido com o inimigo"). Quem é de corpo duro (ogro, golem, cavaleiro, casco) tem muito mais armadura; quem vive
// de magia (xamã, fantasma, chama) tem muito mais resistência; bicho e gente comum ficam no meio. `def` da ficha é o tanto que ele segura no total; isto diz como se divide.
// Nos chefes a diferença é menor, pra nenhuma classe ficar de fora.
const MISTICO = new Set(("sombra-mato lampiao diabrete diabrete-seco vulto-nevasca vulto-partido vela cera-viva frasco estilhaco bolha-enxofre agua-viva medusa-tanque golem-brasa ave-fogo salamandra salamandra-caldeira eco-imperio homunculo arandela " +
  "salmoura-viva gosma gosma-menor lodo-musgo encrostado queimado canhoneiro-fantasma lanterna-funda " + "joao-palha elias mortalha celestino honorio sarnai balbina lustre-mor mae-jarras farda a-sede rainha-sal galhada").split(" "));
export type Feitio = "magia" | "mistico" | "duro" | "comum";
export const feitio = (t: MonsterTpl): Feitio => (t.t?.range && !t.t.seta ? "magia" : MISTICO.has(t.id) || MISTICO.has(t.body ?? "") ? "mistico" : t.def >= 1.15 ? "duro" : "comum");
const DIVIDE: Record<Feitio, [number, number]> = { magia: [0.85, 1.9], mistico: [0.8, 1.35], duro: [1.25, 0.65], comum: [1, 0.95] }, DIVIDE_CHEFE: Record<Feitio, [number, number]> = { magia: [0.85, 1.25], mistico: [0.85, 1.25], duro: [1.15, 0.8], comum: [1, 1] };
export const divide = (t: MonsterTpl) => (t.boss ? DIVIDE_CHEFE : DIVIDE)[feitio(t)];
export function monsterStats(t: MonsterTpl, L: number): MonsterStats {
  const g = forcaDoNivel(L), [arm, res] = divide(t), def = g * (4 + L * 3) * t.def * (!t.boss ? defesaDeComum(L) : t.t?.pulso && !t.deGrupo ? 1 : defesaDeChefe(L));
  const k = (c: string, geral = 1) => aj(`m/${t.id}/${c}`) * geral, forte = t.boss ? "chefe" : "comum"; // o que o dono mudou no modo admin
  return {
    corte: g,
    hpMax: Math.round(k("hp", aj(`g/${forte}-vida`)) * g * (120 + L * 112) * t.hp * (t.boss ? (CALIBRE[t.id]?.[1] ?? 1) * vidaDeChefe(L, chefeDuro(t), !!t.t?.pulso) : vidaDeComum(L))),
    atk: Math.round(k("atk", aj(`g/${forte}-atk`)) * g * (10 + L * 3.6 + L * L * 0.1 + 0.2 * Math.max(0, L - 20) ** 2) * t.atk * (t.boss ? CALIBRE[t.id]?.[0] ?? 1 : maoDeComum(L))), // depois do 20 o equipamento refinado pesa mais: o monstro acompanha
    def: Math.round(k("def") * def * arm),
    res: Math.round(k("res") * def * res),
    acc: Math.round(k("acc") * (18 + L) * t.acc * (t.boss && (!t.t?.pulso || t.deGrupo) ? miraDeChefe(L) : 1)),
    eva: Math.round(k("eva") * (70 + L * 3.4) * (1 + 0.4 * (t.eva - 1))),
    xp: Math.round(k("xp", aj("g/xp-inimigo")) * (8 + L * 9 + L * L * 0.8) * xpJusta(t) * (t.boss || t.rare ? alivio(L) : 1)), // chefe e raro acompanham o alívio da curva: valem sempre a mesma parte do nível
  };
}

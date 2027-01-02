import { aj } from "./data/aj";
import { FE_AMIGO } from "./data/mecanicas";
import { NOME_MAPA, NV_MAPA, entraEm, type Mapa } from "./data/passagens";
import { GOLE, type Tonico, type TonicoId } from "./data/cozinha";
import { GUERRA, PVP, emDuelo, forcaPvp, hostil, limpa, naMira, passaVulto, rivalDe, vultoDe, type Disputa, type Duelo } from "./pvp";
import { regraDoMapa } from "./regra-mapa";
import { quedaDe, repDe } from "./faccoes";
import { DE_DENTRO } from "./data/calibre";
import { CAVERNA_X } from "./data/faixas";
import { passaPulso, passaSalas, type SalaViva } from "./salas";
import { AVISADO, GRUPO_FORA, esmaga, porte, porteEspecial, esperaPocao, goleDe, VERMELHO, SEM_PLACA, VERMELHO_SO, vermelhoSo, MANA_S, POCAO_CHEFE_S, MANA_CHEFE_S } from "./data/grupo";
import { Apoios, monta, type Recebido } from "./apoio";
import { APOIO, APOIO_LONGE, CURA_ALIADO, CURA_LONGE, type TipoApoio } from "./data/apoio";
import type { MecDef } from "./data/mec-chefes";
import { pulsa, zeraMec, type MecViva } from "./mec-chefe";
import { FLOORS, floorAt } from "./data/caves";
import { disco, faixa, fatia, type Forma } from "./formas";
import { Jazidas, type Ponto } from "./coleta";
import { rota } from "./rota";
import { pelesDe, temCouro, tierCouro } from "./data/oficios";
import { ITEM_TPL, tpl as itemTpl } from "./data/items";
import { ACORDE, PULSOS, SINO, BOLA_LARGA, ELEMENTO, LEVA2, LUZ_VIVA, MARCA_DURA, NA_FURIA, NOTA, RUFO_ECO, SINAL, type Aviso, type Postura, type Elemento, type SinalId } from "./data/mecanicas";
import { Mec } from "./mecanica";
import { COMUM_S, COMUNS } from "./data/reforcos";
import * as B from "./bicho";
import { ROUPA, hoje, type Character } from "./character";
import { GRADE_NAME, CAPS } from "./stats";
import { rollHit, type HitResult } from "./combat";
import { DOM } from "./data/talentos";
import { type Fx, type Move, type Pool, type Special, type Status } from "./data/monsters";
import { ESPERA_SELA, GOLPES_CAIR, JANELA_CAIR, TEMPO_MONTAR, montariaDe, type Montaria } from "./data/montarias";
import { PAPEL_DE, SORTE_GRUPO } from "./social/regras";
import { LOBO } from "./data/classico";
import { DE_GRUPO, FIRME, firma, LIMPA, forteEm, LARGO, LARGO_MAX, largo, reparte, ECO, TREINO_HAB, SKILL, classSkills, skillDot, saltos, skillCd, skillConj, skillMp, skillPower, skillVal, trainCap, type Skill, type SkillKind } from "./data/skills";
import { DA_CLASSE, atrasadas, rollDrops, type Drop } from "./loot";
import { spawnMonster, type MState, type MonsterSim, type Vec3 } from "./monsterAI";
import { meio, verDe } from "./data/versoes";
import { MONSTERS, furaDeChefe, monsterStats } from "./data/monsters";
import { FEROZ_CONTA, MAX_LEVEL, acima, xpPorNivel } from "./progression";
import type { Rng } from "./rng";
import { feroz, LIDER_A_CADA, RENDA, alcance, desgarrados, ninhos, type Renda, type SpawnZone, type Spot } from "./data/spots";
import type { ItemInstance, Stats } from "./types";

// =============================================================================
// Mundo em quadrados (1 quadrado = 1 m). Tudo que anda ocupa UM quadrado e passa de um pro
// outro em 8 direções; o combate é por alvo (marca, chega perto e bate sozinho no ritmo da
// arma) e as magias acertam quadrados. Nada aqui desenha nem lê teclado: é a parte que, no
// online, roda no servidor. O desenho lê as posições e os eventos (`events`).
// =============================================================================

export interface TileMap {
  blocked(x: number, z: number): boolean;
  portal?(x: number, z: number): { to: [number, number]; dir: "up" | "down"; floor: number; mapa?: Mapa } | null; // escada, ou passagem pra outro `mapa`
  movel?(x: number, z: number): boolean | null; // fechado por um objeto, não por parede (null: a céu aberto o chão não diz)
  casa?(x: number, z: number): boolean; // chão de casa: bicho não entra
  passa?(ax: number, az: number, bx: number, bz: number): boolean; // escada de casa: só por cima e por baixo
}
export const cheb = (ax: number, az: number, bx: number, bz: number) => Math.max(Math.abs(ax - bx), Math.abs(az - bz));
export const key = (x: number, z: number) => (x + 8192) * 16384 + (z + 8192);
// leque de 3 quadrados à frente: 3, 3 e 5 de largura; na diagonal, o canto
export const fan = (dx: number, dz: number) => {
  const out: [number, number][] = [];
  for (let i = 1; i <= 3; i++)
    if (dx && dz) for (let j = 1; i + j <= 5 && j <= 3; j++) out.push([dx * i, dz * j]);
    else for (let w = i < 3 ? 1 : 2, j = -w; j <= w; j++) out.push([dx * i + dz * j, dz * i + dx * j]);
  return out;
};
export const DIRS: [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];

// uma ação do jogador (golpe automático ou habilidade) treina a arma uma vez só, mesmo acertando vários
export type Act = { done: boolean; crit?: number; id?: string }; // crit: a mira da Caçadora gasta neste golpe; id: a habilidade de onde veio
type HitOpts = { praga?: number; area?: boolean; largo?: number; vaza?: boolean; isca?: boolean; tint?: string; dot?: [number, number]; root?: number; sure?: boolean; skill?: boolean; stun?: number; slow?: number; weak?: [number, number]; push?: number; dull?: [number, number]; heal?: number; auto?: boolean; act?: Act; crit?: number; eco?: boolean; elem?: Elemento; abre?: number; suga?: number; gasta?: boolean; final?: boolean; punhal?: boolean; odio?: number; exec?: string; n?: number; prisma?: boolean; sinal?: { id: SinalId; dur: number; v: number }; contagio?: boolean; dreno?: number; sono?: boolean; corta?: boolean };

// andarilho: o quadrado de destino é ocupado na hora; `pos` desliza até ele
export type Presa = Walker & { dead?: boolean };
export interface Walker {
  x: number;
  z: number;
  fx: number;
  fz: number;
  t: number; // 0..1 dentro do passo atual (1 = parado no quadrado)
  dur: number;
  facing: number;
  pos: Vec3;
}
const walker = (x: number, z: number, pos: Vec3): Walker => {
  pos.x = x;
  pos.y = 0;
  pos.z = z;
  return { x, z, fx: x, fz: z, t: 1, dur: 0.3, facing: 0, pos };
};

export interface Sinal { id: SinalId; t: number; v: number; n?: number; de: string } // v: a força; n: o número no ícone; de: quem pôs
export interface Mob extends Walker {
  id: number;
  gente?: TileWorld; // é o vulto de um jogador (pvp.ts)
  quem?: string; // no jogo de quem vê: o id desse jogador
  sim: MonsterSim;
  volta?: boolean; // foi levado longe demais: desistiu e está voltando pra casa
  ferida?: { ate: number; hp: number }; // com que vida ficou quando derrubou alguém, e até quando ela vale: fugir depois disso não faz ele esquecer
  lembra?: number; // matou quem lutava com ele: até esta hora do mundo fica com a vida que está, sem se curar
  folga?: number; // chefe de masmorra que voltou pra sala: segundos até esquecer a luta e começar a se curar
  born?: number; // recém-nascido: até esta hora ainda não reparou em ninguém
  zone: number;
  group: number; // bando: quem nasceu junto luta junto
  home: [number, number];
  wait: number;
  repath: number;
  path: [number, number][];
  cd: number;
  stun: number;
  angry: boolean;
  hurtT: number;
  slam: number; // chefe: tempo até o próximo golpe de área
  spec: number; // tempo até o próximo golpe especial
  busy: number; // preparando um golpe marcado no chão: não anda nem morde
  rush: boolean; // no meio da arrancada ou do bote
  away: number; // se afastando depois de morder
  longe?: number; // segundos atrás de alguém sem alcançar
  achou?: boolean; // o último caminho procurado existia: se acabou, procura outro na hora
  arranca?: number; // segundos de arrancada que ainda tem
  bote?: boolean; // a mordida que fecha a arrancada: sai depressa e ainda pega quem deu dois passos
  called: boolean; // chefe já chamou ajuda
  slowT: number; // segundos 40% mais lento (passo e golpes)
  weakT: number; // segundos com menos defesa
  weakV: number; // % de defesa tirada
  rootT: number; // segundos preso no lugar
  dots: { t: number; tick: number; power: number; tint: string; fio?: number; brasa?: boolean; passou?: boolean }[]; // veneno e sangramento (fio: quantas doses da Lâmina Verde)
  brecha?: number; // Ladino: brechas abertas, até 5
  brechaT?: number; // segundos até elas fecharem
  elem?: Elemento; // Mago: marca do elemento que o acertou por último
  elemT?: number;
  elemFraco?: boolean; // pegou por Contágio: a reação sai com metade da força e não respinga
  sinais?: Sinal[]; // o que as habilidades deixaram preso nele: armadura furada, selo, flecha, ferida
  reageT?: number; // segundos até poder reagir de novo
  sono?: boolean; // dormindo com a Canção de Ninar: o primeiro golpe acorda
  costasT?: number; // Passo nas Costas: ainda está se virando
  markT: number; // guarda aberta (Abrir a Guarda): recebe mais dano
  markV: number;
  dullT: number; // segundos causando menos dano
  dullV: number;
  porte?: { hp: number; atk: number; xp: number }; // o quanto cresceu na masmorra de grupo
  foco?: Aliado | null; // em quem do grupo está batendo (nulo = em você)
  dono?: TileWorld | null; // com vários jogadores: quem ele persegue, e quem faz as contas dele
  deu?: Map<string, number>; // quanto cada jogador já tirou dele: decide de quem é o saque
  odio?: Map<string, number>; // quanto cada um o irritou ("" = você)
  lutaT?: number; // chefe de grupo: há quanto tempo está nesta luta
  pulso?: number; // chefe de masmorra de grupo: segundos até o próximo golpe no grupo todo
  preso?: number; // segundos provocado por alguém: não larga essa pessoa
  tauntT: number; // provocado: vem pra perto e não foge nem guarda distância
  lureT: number; // foi atrás do assobio: esqueceu de você
  convocou?: string; // mundo de teste: quem invocou este aqui
  engodo?: [number, number]; // está batendo na cópia que o Bardo deixou aqui
  bateu?: number; // quanto já tirou da sua vida nesta luta
  muteT: number; // calado: não usa golpes especiais
  // manias do bestiário (ver bicho.ts)
  next?: Move; // golpe que vai emendar
  emenda?: boolean; // este golpe é continuação do anterior
  segue?: number; // já deu este tanto de passo pra alcançar você no meio da sequência
  combo?: number; // chefe: em que golpe da sequência comum está (0, 1, 2)
  forca?: number; // força do golpe comum desta vez
  mecFeita?: Set<string>; // mecânicas que já fez nesta luta
  mecT?: number; // respiro até poder a próxima
  mole?: boolean; // vem atrás devagar (a bomba está em você)
  pulou?: boolean; // já abriu distância pra correr: não pula de novo
  roda?: boolean; // acabou a sequência: vai mudar de lado
  hold?: number; // ondas de um golpe de chefe ainda caindo
  mv?: number[]; // recarga de cada golpe
  seq?: number;
  calm?: number; // respiro entre golpes fortes
  echo?: string; // habilidade que vai repetir
  under?: boolean; // debaixo da terra: não leva golpe
  sneak?: boolean; // o próximo golpe sai do escondido
  flee?: number;
  fugaDe?: [number, number]; // de onde a ladra saiu correndo
  recuoT?: number; // antes desta hora ele não recua pra dar o bote
  fugiuT?: number; // antes desta hora ela não corre de novo
  stole?: number;
  guardT?: number;
  trailT?: number;
  helpT?: number;
  warT?: number;
  warV?: number;
  took?: number;
  alarmed?: boolean;
  risen?: boolean;
  ups?: number;
  down?: number; // caído, mas vai levantar
  up?: number;
}
export interface Corpse {
  chao?: boolean; // não é de monstro: alguém largou estas coisas aqui, e qualquer um pega
  pele?: number; // quantas vezes ainda se tira couro dele
  couro?: Ponto; // o corpo visto como ponto de coleta
  used?: boolean; // já foi comido ou levantado
  id: number;
  mob: Mob;
  name: string;
  x: number;
  z: number;
  t: number;
  gold: number;
  items: ItemInstance[];
  de?: string[]; // com vários jogadores: quem pode mexer no saque (sem isto, qualquer um)
  partes?: Map<string, Parte>; // cada um com a sua sacolinha (grupo e chefe): `gold` e `items` do corpo ficam vazios
  idade?: number; // segundos desde que caiu
  dono?: string; // no jogo de quem só vê: de quem é a sacolinha
}
export interface Parte { gold: number; items: ItemInstance[] }
// o corpo fica deitado uns segundos e afunda; a sacolinha é que espera. Fera com couro espera a faca
export function jaz(c: Corpse, dt: number, inteiro = true) {
  c.idade = (c.idade ?? 0) + dt;
  c.mob.sim.deadT = inteiro && (c.pele || c.idade < 7) ? Math.min(1.95, c.mob.sim.deadT + dt) : c.mob.sim.deadT + dt;
}
// o corpo ainda está ali, ou só ficou a sacolinha?
export const temCorpo = (c: Corpse) => !c.chao && (c.idade ?? 0) < (c.pele ? COURO_S : CORPO_S);
// quem faz as vezes de monstro numa sacolinha que alguém largou
export const ninguem = (id: number, x: number, z: number) => ({ id: -1e6 - id, x, z, fx: x, fz: z, t: 1, pos: { x, y: 0, z }, dots: [], home: [x, z], sim: { tpl: { id: "saco", name: "", levels: [1, 1], scale: 1 }, level: 1, state: "dead", hp: 0, t: 0, deadT: 9, stats: { hpMax: 1 } } }) as unknown as Mob;
// o que `eu` pode tirar daqui, e se ainda sobrou alguma coisa pra alguém
// o que cada enfraquecimento em área faz com quem está em volta (`k`: chefe sofre a metade do tempo de prisão, silêncio e sono). Nunca encurta nem enfraquece um mais forte
const PRAGA: Record<string, (m: Mob, v: number, dur: number, k: number, W: TileWorld) => void> = {
  "abrir-guarda": (m, v, dur, _k, W) => { if (!(m.markT > 0) || m.markV <= v) [m.markT, m.markV] = [dur, v]; W.chamaPraSi(m, 4); },
  "peso-lei": (m, v, dur, _k, W) => { if (!(m.dullT > 0) || m.dullV <= v) [m.dullT, m.dullV] = [dur, v]; W.chamaPraSi(m, 4); },
  "rede-cipo": (m, v, _d, k) => void (m.rootT = Math.max(m.rootT, v * k)),
  "peso-ar": (m, v) => void (m.slowT = Math.max(m.slowT, v)),
  "po-vidro": (m, v, _d, _k, W) => (W.abre(m, 3), void (m.slowT = Math.max(m.slowT, v))),
  quietude: (m, v, _d, k) => { (m.muteT = Math.max(m.muteT, v * k)), (m.next = undefined); },
  "olho-pesado": (m, v, _d, k, W) => { (m.stun = Math.max(m.stun, v * k)), W.interrupt(m); },
};
const IGUAL_PRA_TODOS = new Set(DE_GRUPO.map((s) => s.id));
export const SAQUE_R = 5;
export const parteDe = (c: Corpse, eu: string): Parte | null => (c.partes ? c.partes.get(eu) ?? null : !c.de || c.de.includes(eu) ? c : null);
export const temSaque = (c: Corpse) => c.gold > 0 || c.items.length > 0 || (!!c.partes && [...c.partes.values()].some((p) => p.gold > 0 || p.items.length > 0));
export type Ev =
  | { k: "guerra"; fase: "caiu" | "venceu"; com: string; honra?: number; rep?: number; itens?: number; ajuda?: 1 } // fora de duelo: derrubou alguém, ou foi derrubado
  | { k: "duelo"; fase: "conta" | "vale" | "venceu" | "perdeu" | "empate"; com: string; n: number }
  | { k: "costas"; mob: Mob } // o Ladino pegou o alvo desprevenido
  | { k: "pulso"; id: string; x: number; z: number; mob?: Mob; r?: number; n?: number } // uma habilidade que continua (giro, brasa, totem, névoa) fez efeito agora
  | { k: "triz"; mob: Mob } // o Por um Triz agiu
  | { k: "silencio" } // a canção parou
  | { k: "mec"; id: Aviso | "cheia"; mob?: Mob; x?: number; z?: number } // a mecânica da classe agiu, ou encheu
  | { k: "eco"; mob: Mob } // a Cantiga do Eco repetiu o golpe
  | { k: "anjo" } // o Anjo da Guarda agiu
  | { k: "poder"; id: string; mob: Mob } // arma lendária desperta
  | { k: "dmg"; who: "me" | number; n: number; crit: boolean; miss: boolean; blocked: boolean; parry?: boolean; soaked?: number; tipo?: "hab" | "raspa" | "dot" }
  | { k: "swing"; spell?: string }
  | { k: "apoio"; id: string; em: string | null; de?: string; n?: number } // habilidade que chegou num amigo (em) ou em você (null)
  | { k: "heal"; n: number; small?: boolean; pot?: boolean } // pot: bebeu uma poção
  | { k: "spell"; id: string; tiles: [number, number][]; at?: [number, number]; al?: number } // al: o inimigo que ela segue
  | { k: "deoutro"; de: string; e?: Ev; estado?: EstadoOutro | null } // habilidade de outro jogador, e o que está ligado nele (null: saiu de vista)
  | { k: "bite"; id: number }
  | { k: "shot"; id: number; t: number; kind: string; n?: number } // algo voa até o inimigo e chega em t segundos
  | { k: "burst"; id: string; x: number; z: number; r?: number } // o golpe de área caiu
  | { k: "trap"; x: number; z: number }
  | { k: "kill"; mob: Mob; xp: number; corpse: Corpse }
  | { k: "loot"; text: string }
  | { k: "log"; text: string; color?: string }
  | { k: "warn"; text: string }
  | { k: "mecboss"; id: number; d: MecDef; fase: "comeca" | "estoura" | "pisou" | "puxou" | "cortou" | "certo" | "errou" | "acaba"; x?: number; z?: number; n?: number }
  | { k: "abalo"; id: number; nome: string; c: string } // o golpe do chefe que pega o grupo inteiro (salas.ts)
  | { k: "portao"; id: string; nome: string; fim: boolean } // a sala ficou limpa: o portão sobe
  | { k: "apaga"; id: number } // some com os avisos dele
  | { k: "conta"; text: string } // recado calmo, na conversa
  | { k: "die"; by: string; loss: number; gente?: boolean; itens?: number; arena?: boolean }
  | { k: "arena"; fase: "conta" | "vale" | "rodada" | "fim"; n: number; placar: [number, number]; venceu?: boolean | null; dp?: number; p?: number; marcas?: number }
  | { k: "despawn"; id: number }
  | { k: "nasce"; id: number } // voltou pro ninho
  | { k: "lider"; id: number; name: string } // o líder do spot apareceu
  | { k: "train"; id: string; lv: number }
  | { k: "riposte"; id: number } // revidou na hora
  | { k: "endure" } // ia cair e não caiu
  | { k: "home" }
  | { k: "monta"; fase: "chama" | "sobe" | "desce" | "cai"; id: string }
  | { k: "open"; id: number }
  | { k: "npc"; id: string }
  | { k: "mark"; id: number; tiles: [number, number][]; formas?: Forma[]; t: number; name?: string; color?: string; move?: Move } // aviso de onde um golpe vai cair
  | { k: "unmark"; id: number } // o golpe foi interrompido
  | { k: "slam"; x: number; z: number; r: number }
  | { k: "special"; kind: Special; id: number; tiles: [number, number][]; hit: boolean }
  | { k: "golpe"; id: number; tiles: [number, number][]; formas?: Forma[]; hit: boolean; move: Move; onda?: boolean } // onda: segunda queda em diante de um golpe em série
  | { k: "mshot"; id: number; t: number; color: string } // o monstro atirou
  | { k: "status"; id: string } // algo pegou no jogador
  | { k: "burn"; n: number } // veneno, sangue ou fogo comendo a vida
  | { k: "mend"; id: number; n: number } // monstro se curou
  | { k: "cry"; id: number; text: string }
  | { k: "morph"; id: number }
  | { k: "phase"; id: number; n: number } // chefe virou de fase
  | { k: "boss"; id: number } // a luta com o chefe começou
  | { k: "summon"; id: number }
  | { k: "floor"; dir: "up" | "down"; floor: number }
  | { k: "comeu"; id: string; de?: string } // de: quem pôs o banquete
  | { k: "tonico"; id: string }
  | { k: "fome"; id: string } // o efeito do prato acabou
  | EvColeta;

export type EvColeta = { k: "colheu"; ponto: Ponto; id: string; n: number; achado: boolean; subiu: number; cheio: boolean; fim: boolean; bau: number; xp: number; carne?: number; peixe?: { id: string; cm: number; novo: boolean; recorde: boolean } };
// o que os outros veem ligado em alguém: efeitos, canção no ar, em luta, escondido, canalizando, fúria do Bárbaro e o que fincou no chão
export interface EstadoOutro { b: string[]; can?: string; luta?: 1; some?: 1; chan?: string; furia?: number; props: { id: number; kind: string; x: number; z: number; t: number; age: number }[] }
// a sacolinha fica bem mais que o corpo: SACO_S segundos ao todo, e depois de SACO_S - SOBRA_S quem passar pode levar. O corpo some em CORPO_S (com couro, em COURO_S)
export const SACO_S = 300, CORPO_S = 25, COURO_S = 75;
export const GCD = 1, SOBRA_S = 200; // SOBRA_S: nos últimos segundos do corpo, o que o dono não pegou é de qualquer um // intervalo entre habilidades
export const BRECHAS = 5; // o máximo num alvo
// masmorra e gruta se enchem de novo tantos minutos depois que o jogador sai (chefe espera também o descanso dele, em `respawn` da zona)
const VOLTA_SAIU = 3;
const VOLTA_MORTO = 10; // saiu carregado: dá tempo de voltar andando e seguir de onde parou
// masmorra comum a todos: nunca esvazia, então cada bando volta por conta própria, e só onde ninguém está vendo
const VOLTA_BANDO = 480, VOLTA_CHEFE = 900, LONGE_DA_VISTA = 14;
const REVIVE_SO = 600; // o Clérigo se levanta sozinho a cada tantos segundos
export const SUGA_BRECHA = 0.05; // Sangue por Sangue: parte do dano que volta a mais, por brecha
export const POR_BRECHA = 0.25; // Dança das Lâminas: dano a mais por brecha que o alvo já tinha
const FECHA = 12; // segundos sem apanhar até as brechas fecharem
export const SEMPRE = 1e6; // buff que não acaba sozinho (canção)
const SLOW = 0.6;
const LEASH = 15;
// Bicho bravo segue até 26 quadrados da casa, e ninguém desiste antes disso: juntar bando pode, mas sai caro. Persegue um pouco mais devagar que o passo dele (`CORRE`, sempre bem
// menos que uma pessoa a pé), e com `BANDO` em cima de alguém todos batem mais depressa
const CORRE = 0.9, CORRE_MAX = 3.8, BANDO = 4, AFOITO = 0.82;
const RECUA_ATIRADOR = 6; // segundos entre um recuo e outro de quem atira
export const JUNTOS = 8; // deste nível em diante, todo bicho chama o próprio bando
// ARRANCADA: ficou esse tanto de segundos atrás de alguém sem alcançar? Dispara, mais depressa que uma pessoa a pé, até morder (ou perder o fôlego).
// Sem isso, quem bate de longe e recua matava bicho de qualquer nível sem levar um arranhão. Lentidão, raiz e atordoamento continuam segurando.
export const ARRANCA = { espera: 6, acima: 3, vel: 5.2, dura: 3, bote: 0.35, passo: 2.2, pesado: 1.8 };
// ódio: quem segura irrita bem mais; cura irrita metade; e o monstro só troca de alvo se o outro passar com folga
export const DOI_EM_GRUPO = 1.07; // masmorra de grupo: o bicho bate mais, pela Postura Defensiva do tanque e pela Luz Viva do Clérigo (medido em npm run triade)
export const ODIO_TANQUE = 5, ODIO_CURA = 0.5, ODIO_TROCA = 1.2;
// que tipo de habilidade precisa de inimigo, e qual serve pra sair de perto dele
export const ATACA = new Set<SkillKind>(["melee", "rush", "bolt", "line", "cone", "arc", "blast", "leap", "curse", "flank", "hook", "plow", "ring"]);
const ATRAS = 2; // esquiva com todo o alcance tomado de inimigo: quantos passos a mais ela anda pra achar chão livre
const ESCAPE = new Set<SkillKind>(["back", "blink", "channel"]);
const EM_AREA = new Set<SkillKind>(["blast", "leap", "ring", "cone", "arc", "line", "plow", "ground", "trap"]), RASPAO = 0.35;
// matou quem estava lutando: ele guarda a vida que está por este tempo, pra dar pra voltar correndo. Vale pra chefe e pra bicho comum. Passou, se cura aos
// poucos. Levado pra longe de casa (mais que LONGE_DE_CASA) recomeça na hora, e na cópia de um grupo só (masmorra de portal) também.
// Chefe de masmorra do mapa lembra por bem mais tempo, e esteja onde estiver: quem caiu volta da cidade, desce três andares e abre caminho de novo
const LEMBRA = 300, LEMBRA_CHEFE = 1500, LONGE_DE_CASA = 12;
// Arqueiro atirando sem parar de andar: por um segundo anda mais devagar, e a flecha tira menos (dono, 02/01/2027: "no PVP nenhuma classe consegue nem chegar perto dele"). O Passo de
// Caça, que é de correr atirando, corta a penalidade pela metade
const SEM_MARCAR = new Set(["line", "cone", "trap", "shout", "buff"]); // estas podem ser miradas sem inimigo marcado
const TIRO_ANDANDO = { dura: 1, passo: 0.7, dano: 0.75, passoCaca: 0.85, danoCaca: 0.875 };
// golpe de perto contra gente sai a até dois quadrados: quem corre está sempre um passo à frente, e sem isto o golpe nem começava. Saiu, acerta mesmo que a pessoa ande
const PERTO_GENTE = 2;
// dividem a recarga: duas fugas seguidas, ninguém alcançava
const MESMA_RECARGA: Record<string, string> = { recuo: "recuo-leque", "recuo-leque": "recuo" };
const CORRENDO = 1.5; // o Caçador atirando enquanto corre: uma flecha a cada uma vez e meia o tempo de quem está parado
const VIEW = 26; // monstros mais longe que isso dormem
const NINGUEM: TileWorld[] = [], NENHUM: Mob[] = [];

// ninho: uma vaga fixa de um spot (ou uma zona comum, sem `in`)
type Nest = SpawnZone & { in?: SpotState; solto?: true };
export interface SpotState extends Spot {
  zone: SpawnZone;
  kills: number; // abates desde o último líder
  due: boolean; // o próximo bando traz o líder
  boss: Mob | null;
}
// habilidades que tiram você da vista: ninguém persegue, ninguém percebe, até você bater ou o tempo acabar
const SOME = new Set(["sumico", "cortina"]), CALOR = "#ff7a3a";
const CURAM = new Set(["graca", "agua-benta", "poco", "chuva-mansa", "mao-estendida", "lume-chao", "anel-sol", "sino-vigilia"]), CURA_CHAO = new Set(["poco", "chuva-mansa", "lume-chao"]); // a Vontade aumenta a cura delas
const SEM_VONTADE = new Set(["dois-gumes", "corda-solta", "nevoa", "muralha", "compasso", "eco", "laminas-inquietas", "nao-acabou", "passo-caca", "luz-severa", "coro-povo", "falcao"]); // número fechado: não cresce com atributo
export interface Mira { tipo: "area" | "corre" | "salta" | "some"; x: number; z: number; r: number; R: number; mob: Mob | null; ok: boolean }
// que tipo de mira a habilidade tem (null = não se escolhe lugar)
export const tipoMira = (s: { kind: string; range?: number }): Mira["tipo"] | null => (s.kind === "blast" || (s.kind === "ground" && s.range) ? "area" : s.kind === "leap" ? "salta" : s.kind === "blink" ? "some" : s.kind === "rush" ? "corre" : null);
// alguém do mesmo grupo no mesmo chão: jogador de ensaio hoje, gente pela rede depois
export interface Aliado {
  id: string;
  w: Walker;
  leva(m: Mob, power: number): void;
  grupo(): boolean;
  vida(): { hp: number; max: number; caido: boolean };
  cura(k: number): number; // fração da vida máxima; devolve quanto entrou
  recebe(r: Recebido): void;
  anjo(k: number): void;
  levanta(k: number): void;
}
// ARENA: o que é de todos num mesmo chão (monstros, corpos, avisos, quadrados ocupados, renascimento). Cada jogador tem o seu TileWorld, com alvo,
// recargas e reforços, e todos apontam pra mesma arena. Sozinho, a arena é só sua e nada muda. Com vários (`varios`, no servidor):
//   - quem faz as contas de um monstro é o mundo do jogador que ele persegue (`dono`); sem ninguém, o de quem está mais perto;
//   - golpe no chão acerta todo mundo que estiver nele; o saque é de quem mais bateu, e do grupo dele;
//   - quem anda, bate e sofre continua sendo o mesmo código de sempre, no TileWorld de cada um.
export class Arena {
  mobs: Mob[] = [];
  corpses: Corpse[] = [];
  marks: Marca[] = [];
  spots: SpotState[] = [];
  zones: Nest[] = [];
  respawns: { zone: number; at: number }[] = [];
  occ = new Set<number>();
  pes = new Map<number, number>(); // com vários: onde tem gente, e quanta. Gente não tranca o caminho de gente (senão um parado na porta prende todo mundo), mas monstro não entra em cima de ninguém
  fora = new Map<string, number>();
  mecs: { W: TileWorld; v: MecViva }[] = [];
  jaz!: Jazidas;
  time = 0;
  // masmorra de grupo (salas.ts)
  salas: SalaViva[] = [];
  chefes: Mob[] = []; // os que estão soltos no mundo (fora da cópia), vistos de meio em meio segundo
  private tick = 0;
  fechado = new Set<number>();
  saida: [number, number] | null = null;
  tSala = 0;
  corpseId = 1;
  groupId = 0;
  jogadores: TileWorld[] = [];
  private vultos = new Map<TileWorld, Mob>();
  derrubou: ((quem: TileWorld, caiu: TileWorld) => void) | null = null; // gente derrubou gente fora de duelo: honra, reputação e domínio são com a Central. Vem antes de cair qualquer coisa
  vulto(W: TileWorld): Mob { let m = this.vultos.get(W); if (!m) this.vultos.set(W, (m = vultoDe(W))); return m; }
  // `isolada`: cópia de um grupo só (masmorra especial, por portal). As que têm entrada no mapa são uma só, com todo mundo dentro
  constructor(readonly varios = false, readonly isolada = false) {}
  get comum() { return this.varios && !this.isolada; }
  entra(W: TileWorld) { if (!this.jogadores.includes(W)) this.jogadores.push(W); }
  // foi embora (saiu do jogo, trocou de chão): quem corria atrás dele acha outro, ou volta pra casa
  sai(W: TileWorld) {
    if (W.duelo) W.fimDoDuelo(rivalDe(W));
    this.vultos.delete(W);
    const i = this.jogadores.indexOf(W);
    if (i >= 0) this.jogadores.splice(i, 1), W.levantaPe(W.me);
    this.esquece(W);
    this.mecs = this.mecs.filter((q) => q.W !== W);
  }
  guarda(m: Mob, hora: number) {
    if (this.isolada || m.zone < 0) return;
    const chefe = !!m.sim.tpl.boss && m.home[0] >= 1000;
    if (!chefe && cheb(m.x, m.z, ...m.home) > LONGE_DE_CASA) return;
    (m.lembra = hora + (chefe ? LEMBRA_CHEFE : LEMBRA)), (m.ferida = { ate: m.lembra, hp: m.sim.hp });
  }
  // minutos que o chefe que acabou de derrubar esta pessoa ainda fica ferido
  feridos(l: Mob[]) { return l.filter((m) => m.sim.tpl.boss && m.lembra !== undefined && m.sim.hp < m.sim.stats.hpMax * 0.98); }
  esquece(W: TileWorld, morreu = false) {
    for (const m of this.mobs) {
      m.odio?.delete(W.eu);
      if (m.dono === W && !this.escolhe(m, true)) (m.dono = null), (m.angry = false), (m.path = []), morreu && this.guarda(m, this.time);
    }
  }
  // em quem este monstro vai bater. `solta`: o de agora não vale mais
  escolhe(m: Mob, solta = false): TileWorld | null {
    if (!m.angry) {
      m.odio?.clear();
      let p: TileWorld | null = null, d = VIEW;
      for (const W of this.jogadores) { const k = cheb(m.x, m.z, W.me.x, W.me.z); if (k < d) (d = k), (p = W); }
      return (m.dono = p);
    }
    const vivo = (W: TileWorld) => W.A === this && !W.me.dead && cheb(W.me.x, W.me.z, m.x, m.z) <= LEASH, agora = solta ? null : m.dono ?? null, ok = !!agora && vivo(agora);
    if (ok && ((m.preso ?? 0) > 0 || m.busy > 0 || m.rush || this.mecs.some((q) => q.v.m === m))) return agora; // provocado, ou no meio de um golpe: não troca
    let melhor: TileWorld | null = ok ? agora : null, n = ok ? (m.odio?.get(agora!.eu) ?? 0) * ODIO_TROCA : -1;
    for (const W of this.jogadores) { const o = m.odio?.get(W.eu); if (o !== undefined && W !== agora && o > n && vivo(W)) (n = o), (melhor = W); }
    if (melhor && melhor !== agora) this.vira(m, melhor);
    return melhor ?? agora;
  }
  // troca de alvo. Se era um chefe no meio da fúria, ela continua, agora com o novo
  vira(m: Mob, W: TileWorld) {
    (m.dono = W), (m.repath = 0), (m.path = []);
    const q = this.mecs.find((k) => k.v.m === m);
    if (q && q.W !== W) this.mecs.some((k) => k.W === W) ? (this.mecs = this.mecs.filter((k) => k !== q)) : (q.W = W);
  }
  // de quem é o que ele deixou: o jogador (ou o grupo) que mais tirou vida
  vencedor(m: Mob): TileWorld | null {
    let melhor: TileWorld | null = null, n = 0;
    for (const W of this.jogadores) {
      const meu = m.deu?.get(W.eu) ?? 0;
      if (!meu) continue;
      let t = meu;
      for (const o of this.jogadores) if (o !== W && W.companheiro(o)) t += m.deu?.get(o.eu) ?? 0;
      if (t > n || (t === n && melhor && meu > (m.deu?.get(melhor.eu) ?? 0))) (n = t), (melhor = W);
    }
    return melhor;
  }
  // quem lutou com ele, do que mais tirou vida pro que menos: quem bateu, e quem é do grupo de quem bateu (o Clérigo cura, não bate) e está ali
  participou(m: Mob): TileWorld[] {
    const deu = (W: TileWorld) => m.deu?.get(W.eu) ?? 0, ali = this.jogadores.filter((W) => cheb(W.me.x, W.me.z, m.x, m.z) <= VIEW);
    return ali.filter((W) => deu(W) || ali.some((o) => o !== W && deu(o) && o.companheiro(W))).sort((a, b) => deu(b) - deu(a));
  }
  // um instante do mundo com todo mundo dentro (servidor)
  passa(dt: number) {
    const l = [...this.jogadores], rege = l[0];
    if (!rege) return;
    this.time += dt;
    this.jaz.update(dt);
    for (const d of new Set(l.flatMap((W) => W.duelo ?? []))) d.a.passaDuelo(dt);
    for (const W of l) W.minhaVez(dt);
    // o que um jogador deixou pegando em outro, fora de duelo, corre daqui: quem bateu por último é quem fere
    if (this.comum || l.some((W) => W.disputa)) for (const W of l) { const m = !W.duelo && this.vultos.get(W); if (m) passaVulto(m, W.algoz, dt, (p) => W.algoz!.hitVulto(m, p)); }
    for (const m of [...this.mobs]) {
      const W = this.escolhe(m);
      if (!W) { m.angry = false; continue; } // ficou sozinho no meio da briga
      // quieto: qualquer um que chegue perto chama a atenção dele, não só quem está fazendo as contas
      if (!m.angry) for (const o of l) if (o !== W && o.repara(m)) { m.dono = o; break; }
      (m.dono ?? W).vezDele(m, dt);
    }
    for (const W of l) W.meusGolpes(dt);
    for (const q of [...this.marks]) (q.mob.dono && l.includes(q.mob.dono) ? q.mob.dono : rege).cai(q, dt);
    for (const W of l) W.meuChao(dt);
    rege.corposEVagas(dt, l);
    if (this.isolada) passaSalas(this, dt);
    else { if (this.tick++ % 10 === 0) this.chefes = this.mobs.filter((m) => m.sim.tpl.boss); for (const m of this.chefes) if (m.sim.tpl.deGrupo) passaPulso(this, m, dt); }
  }
}
type Marca = { mob: Mob; tiles: [number, number][]; formas?: Forma[]; t: number; kind: Special | "area" | "golpe" | "onda" | "boom"; power: number; move?: Move };
export class TileWorld {
  events: Ev[] = [];
  // ---- o que é de todos mora na arena
  get mobs() { return this.A.mobs; }
  // ---- gente contra gente (pvp.ts)
  duelo: Duelo | null = null;
  disputa: Disputa | null = null; // está na arena
  guildaId: string | null = null; // quem diz é a Central
  protT = 0; // acabou de chegar: ninguém bate nele até isto passar, ou até ele bater em alguém
  pvpT = 0; // está em briga com gente (fora de duelo)
  bateuEm = new Map<string, number>(); // em quem bateu, e quando
  algoz: TileWorld | null = null; // quem bateu nele por último
  private get rivaisW(): TileWorld[] { return this.duelo || this.disputa || (this.A.comum && this.A.jogadores.length > 1 && regraDoMapa(this.me.x, this.me.z) !== "seguro") ? this.A.jogadores.filter((o) => cheb(o.me.x, o.me.z, this.me.x, this.me.z) <= GUERRA.vista && hostil(this, o)) : []; }
  // todo mundo em quem dá pra bater agora. O golpe em área só pega quem está na mira (pvp.ts)
  get rivais(): Mob[] { const l = this.rivaisW; return l.length ? l.map((o) => this.A.vulto(o)) : NENHUM; }
  get emGente() { return this.pvpT > 0 || (!!this.duelo && this.duelo.conta <= 0) || this.disputa?.fase === "luta"; }
  // bateu (ou tentou) em gente fora de duelo: os dois estão em briga, e a proteção de chegada acaba
  private briga(o: TileWorld) { (this.protT = 0), this.bateuEm.set(o.eu, this.time), (this.pvpT = o.pvpT = GUERRA.briga), (o.algoz = this), (o.combatT = Math.max(o.combatT, 6)); }
  hitVulto(m: Mob, power: number) { this.hitMob(m, power, { sure: true }); }
  // tudo em que esta pessoa pode bater
  get alvos(): Mob[] { const r = this.rivaisW.filter((o) => naMira(this, o)).map((o) => this.A.vulto(o)); return r.length ? [...this.A.mobs, ...r] : this.A.mobs; }
  sofre(m: Mob, fx: Fx) { if (!this.me.dead) B.apply(this, m, fx, 1); }
  // um golpe de outro jogador chegando: passa pelas mesmas defesas de um golpe de monstro. Devolve o que tirou de verdade
  private apanhaDe(de: TileWorld, r: HitResult): number {
    r.dmg = Math.max(r.miss ? 0 : 1, Math.round(r.dmg * forcaPvp(de.ch.d.cls, de.ch.d.level) * (this.st.expose ? 1.25 : 1)));
    return Math.max(0, this.golpeado(this.A.vulto(de), r, de.ch.magico));
  }
  passaDuelo(dt: number) {
    const d = this.duelo!, dois = [d.a, d.b];
    if (d.conta > 0) {
      const era = Math.ceil(d.conta);
      d.conta -= dt;
      const n = Math.max(0, Math.ceil(d.conta));
      if (n < era) for (const W of dois) W.events.push({ k: "duelo", fase: n ? "conta" : "vale", com: rivalDe(W)!.ch.d.name, n }), !n && (W.target = this.A.vulto(rivalDe(W)!));
      return;
    }
    for (const W of dois) { const o = rivalDe(W)!, m = this.A.vulto(o); passaVulto(m, W, dt, (p) => W.hitMob(m, p, { sure: true })); if (!W.duelo) return; if (W.target === m && m.sim.hide) W.target = null; }
    if ((d.t -= dt) <= 0) return this.fimDoDuelo(null);
    for (const W of dois) if (cheb(W.me.x, W.me.z, d.x, d.z) > PVP.raio) return this.fimDoDuelo(rivalDe(W));
  }
  // acabou: os dois param, os efeitos saem, e quem perdeu fica de pé, fraco. Ninguém morre nem perde nada
  fimDoDuelo(venceu: TileWorld | null) {
    const d = this.duelo;
    if (!d) return;
    for (const W of [d.a, d.b]) {
      const o = rivalDe(W)!, m = this.A.vulto(o);
      if (W.target?.gente) W.target = null;
      W.pendingHit = W.pendingHit.filter((h) => !h.mob.gente), W.calm(), W.stop(), (W.combatT = 0), limpa(m);
      if (!W.me.dead && W.ch.d.hp < W.ch.stats.hpMax * PVP.fica) W.ch.d.hp = Math.round(W.ch.stats.hpMax * PVP.fica);
      if (venceu === W && W.ch.passive("sangue-quente") && !W.me.dead) W.heal(skillVal(SKILL["sangue-quente"], W.ch.trainLv("sangue-quente")) / 100); // derrubou alguém: vale igual
      if (venceu === W) { const f = (W.ch.d.feitos ??= { a: 0, c: 0 }); f.v = (f.v ?? 0) + 1; }
      W.events.push({ k: "duelo", fase: venceu ? (venceu === W ? "venceu" : "perdeu") : "empate", com: o.ch.d.name, n: venceu === W ? W.ch.d.feitos!.v! : 0 });
    }
    d.a.duelo = d.b.duelo = null;
  }
  get corpses() { return this.A.corpses; }
  get spots() { return this.A.spots; }
  get marks() { return this.A.marks; }
  set marks(l) { this.A.marks = l; }
  get jaz() { return this.A.jaz; }
  private get zones() { return this.A.zones; }
  private get respawns() { return this.A.respawns; }
  private get occ() { return this.A.occ; }
  get time() { return this.A.time; }
  A: Arena; // o chão em que se está
  eu = ""; // quem é este jogador na conta de ódio dos monstros
  // com vários jogadores: os outros que estão no mesmo chão
  get outros() { return this.A.varios ? this.A.jogadores.filter((o) => o !== this) : NINGUEM; }
  companheiro: (o: TileWorld) => boolean = () => false; // é do meu grupo?
  me: Walker & { path: [number, number][]; dir: [number, number]; atk: number; swing: number; dead: boolean; goal: (() => void) | null; reach: { x: number; z: number; r: number } | null };
  target: Mob | null = null;
  follow = true;
  deixa: Mob | null = null; // o alvo de quem você se afastou (andando ou com uma habilidade de fuga): continua marcado, mas ninguém volta andando sozinho pra ele até você atacar de novo ou voltar pra perto por conta própria
  guiado: ((dt: number) => void) | null = null; // no servidor quem escolhe o caminho é o jogo da pessoa; aqui só se confere cada passo
  private finca = 0; // batendo em volta: ele só volta a ir sozinho até o alvo depois que o golpe cai (andar por conta própria continua livre)
  private isca: { m: Mob; t: number } | null = null; // quem vem vindo pela adaga: até chegar, o Ladino não corre atrás
  cds: Record<string, number> = {};
  gcd = 0;
  chan: { id: string; t: number; max: number; conj?: { at?: [number, number]; alvo?: Mob }; ponto?: Ponto } | null = null; // parado, usando algo que leva tempo (`ponto`: coletando)
  private queued: string | null = null;
  private solta = false; // a conjuração terminou: a magia está saindo
  private queuedAt: [number, number] | undefined;
  private taught = new Set<string>();
  potCd = 0;
  combatT = 0;
  // ---- montaria (data/montarias.ts): a escolhida vem quando chama, e lutar, colher ou entrar em algum lugar faz descer
  montado: Montaria | null = null;
  montando: { t: number; m: Montaria } | null = null;
  podeMontar = true; // o desenho diz: dentro de casa, masmorra e arena não
  private pancadas: number[] = [];
  buffs: { id: string; name: string; t: number; max: number; v: number; tick?: number; pool?: number; pw?: number; n?: number; pt?: number }[] = []; // tick: o que recupera aos poucos; pool: dano que ainda segura
  mec = new Mec(this); // a mecânica da classe
  private zoneFx: { x: number; z: number; t: number; tick: number; power: number; r: number; slow: number; cura?: number; elem?: Elemento; act?: Act; id?: string; v?: number; pisa?: Map<Mob, number>; pulsa?: { cada: number; segue?: boolean; cresce?: boolean }; cruz?: boolean }[] = []; // v: o que a área faz sem ferir (névoa, cercado de luz)
  // masmorra e gruta: enquanto o jogador está lá dentro ninguém volta; `fora` guarda a hora em que cada uma se enche de novo depois que ele sai
  private lugar: string | null = null;
  private get fora() { return this.A.fora; }
  private caiu = false; // saiu porque morreu: ganha mais tempo pra voltar de onde parou
  // fúria de chefe acontecendo agora (mec-chefe.ts): a que é com você, ou a do chefe em que você está batendo com os outros
  get mecMinha(): MecViva | null { return this.A.mecs.find((q) => q.W === this)?.v ?? null; }
  get mecBoss(): MecViva | null { return this.mecMinha ?? (this.A.varios ? this.A.mecs.find((q) => q.v.m.odio?.has(this.eu) && cheb(q.v.m.x, q.v.m.z, this.me.x, this.me.z) < LEASH)?.v ?? null : null); }
  set mecBoss(v: MecViva | null) { this.A.mecs = this.A.mecs.filter((q) => q.W !== this), v && this.A.mecs.push({ W: this, v }); }
  mecDe(m: Mob): MecViva | null { return this.A.mecs.find((q) => q.v.m === m)?.v ?? null; }
  // todo mundo que está nesta briga com o chefe (sozinho, só você)
  gente(m?: Mob): TileWorld[] { return m && this.A.varios ? [this, ...this.outros.filter((o) => !o.me.dead && m.odio?.has(o.eu) && cheb(o.me.x, o.me.z, m.x, m.z) <= LEASH)] : [this]; }
  // dano de mecânica: não tem defesa que segure. `leve`: machuca mas não derruba
  castigo(n: number, m: Mob, leve: boolean) {
    if (this.me.dead) return;
    if (leve) n = Math.min(n, Math.max(0, this.ch.d.hp - 1));
    this.events.push({ k: "dmg", who: "me", n, crit: true, miss: false, blocked: false });
    this.combatT = 6, this.ultimo = m;
    if (this.ch.takeDamage(n) && !this.endure()) this.fall(m.sim.tpl.name);
  }
  // machuca um monstro sem ser golpe do jogador
  fere(m: Mob, n: number) {
    m.sim.hp -= Math.round(n);
    this.events.push({ k: "dmg", who: m.id, n: Math.round(n), crit: true, miss: false, blocked: false });
    if (m.sim.hp <= 0) this.hitMob(m, 0.01, { sure: true });
  }
  slowT = 0; // jogador preso na teia: anda 40% mais devagar
  st: Partial<Record<Status, number>> = {}; // o que os monstros deixaram no jogador, em segundos
  stMax: Partial<Record<Status, number>> = {};
  imm: Partial<Record<Status, number>> = {}; // resistência depois de preso ou atordoado
  bleed: { name: string; t: number; max: number; tick: number; n: number; by: string }[] = [];
  pools: { id: number; kind: Pool; x: number; z: number; t: number; tick: number; atk: number; corte?: number; by: string }[] = [];
  hurts: { mob: Mob; em?: Aliado; t: number; power: number; fx?: Fx; magic?: boolean }[] = []; // golpes normais a caminho do jogador
  // golpes de área a caminho, e o que está fincado no chão
  private blasts: { id: string; x: number; z: number; t: number; power: number; o: HitOpts; mob?: Mob; r?: number }[] = []; // `mob`: mirada nele, ela vai atrás
  // bola lenta que atravessa a linha: quem ela toca se decide quando ela passa, não quando sai da mão
  private esferas: { tiles: [number, number][]; i: number; t: number; pace: number; power: number; o: HitOpts; vistos: Set<Mob> }[] = [];
  props: { id: number; kind: "espinhos" | "totem-brasa" | "totem-guerra" | "sino-vigilia" | "totem-pedra" | "historia-pescador"; x: number; z: number; t: number; age: number; tick: number; power: number; root: number }[] = [];
  private propId = 1;
  golpeM = 0; // de quanto é a recarga do golpe básico que está correndo (o giro no botão de atacar)
  private tiroT = 0; // atirou andando agora há pouco (só o arqueiro)
  // quanto a flecha perde por sair correndo, e liga a lentidão. 1 pra quem está parado e pras outras classes
  private naCorrida(): number {
    if (this.ch.d.cls !== "cacador" || this.solta || this.stillT > 0.12) return 1; // habilidade sai da mirada, de pé firme
    this.tiroT = TIRO_ANDANDO.dura; return this.buff("passo-caca") ? TIRO_ANDANDO.danoCaca : TIRO_ANDANDO.dano;
  }
  // no meio de uma mirada curta: o pé não sai do lugar, e a tecla segurada volta a valer assim que a flecha sai
  get fincado() { return !!this.chan && firma(SKILL[this.chan.id]); }
  stillT = 0; // parado há quanto tempo (o cajado só atira parado; o Caçador atira correndo, mais devagar)
  private presoT = 0; // há quanto tempo o alvo está fora de alcance e sem caminho
  private famT = 0;
  private pulsoT = 0; // giro, rajada e brasa: o próximo golpe
  private passos4 = 0; // Compasso: golpes contados
  private leech = 0;
  private pesoT = 0;
  passaPeso(dt: number) {
    if (!this.buff("peso-ar") || (this.pesoT -= dt) > 0) return;
    this.pesoT = 0.25;
    for (const o of this.alvos) if ((o.angry || o.gente) && o.sim.state !== "dead" && !o.under && cheb(o.x, o.z, this.me.x, this.me.z) <= SKILL["peso-ar"].range!) o.slowT = Math.max(o.slowT, 0.9);
  }
  private leechT = 0;
  private turno = 0; // golpes automáticos desde o último dobro
  pendingHit: ({ mob: Mob; t: number; power: number } & HitOpts)[] = [];

  constructor(public ch: Character, public map: TileMap, public rng: Rng, zones: SpawnZone[], start: [number, number], pos: Vec3, private mkPos: () => Vec3, private npcAt: (x: number, z: number) => boolean, arena?: Arena) {
    const A = (this.A = arena ?? new Arena());
    this.me = { ...walker(start[0], start[1], pos), path: [], dir: [0, 0], atk: 0, swing: 0, dead: false, goal: null, reach: null };
    this.mec.lembra();
    const falta = SKILL.retorno.cd - (Date.now() - (ch.d.retornou ?? 0)) / 1000;
    if (falta > 0 && falta <= SKILL.retorno.cd) this.cds.retorno = falta;
    this.poePe(this.me);
    A.entra(this);
    A.jaz ??= new Jazidas(rng, (x, z, on) => void (on ? A.occ.add(key(x, z)) : A.occ.delete(key(x, z))));
    A.jaz.visto = (x, z) => A.jogadores.some((W) => cheb(W.me.x, W.me.z, x, z) < 30);
    this.addZones(zones);
  }
  // entra um mapa: cada spot vira os seus ninhos, e tudo nasce
  addZones(zones: SpawnZone[]) {
    const from = this.zones.length;
    for (const z of zones) {
      if (!z.spot) this.zones.push(z);
      else {
        const s: SpotState = { ...z.spot, zone: z, kills: 0, due: false, boss: null };
        this.spots.push(s);
        for (const [x, y] of ninhos(z)) this.zones.push({ ...z, x, z: y, radius: 0, groups: 1, spot: undefined, in: s });
        for (const [x, y] of desgarrados(z)) this.zones.push({ ...z, monster: z.mix ? z.mix[0][0] : z.monster, mix: undefined, x, z: y, radius: 0, groups: 1, groupSize: [1, 1], respawn: z.respawn * 1.5, levels: [z.levels[0], z.levels[0]], spot: undefined, in: s, solto: true });
      }
    }
    for (let i = from; i < this.zones.length; i++) for (let g = 0; g < this.zones[i].groups; g++) if (!this.spawnGroup(i, true) && this.folgou(this.zones[i])) this.respawns.push({ zone: i, at: this.time + 60 });
  }
  // chefe de masmorra de desafio já vencido hoje: o lugar fica vazio até amanhã
  folgou = (z: SpawnZone) => !!MONSTERS[z.monster].desafio && !this.ch.d.prova && this.ch.d.dia?.[z.monster] === hoje();
  // de que spot este monstro é
  zoneSpot = (m: Mob) => this.zones[m.zone]?.in ?? null;
  // o desenho fechou quadrados novos: quem estava em cima de um deles vai pro livre mais perto
  desatola() {
    for (const m of this.mobs)
      if (this.map.blocked(m.x, m.z))
        busca: for (let r = 1; r < 5; r++)
          for (let i = -r; i <= r; i++)
            for (let j = -r; j <= r; j++)
              if (Math.max(Math.abs(i), Math.abs(j)) === r && this.free(m.x + i, m.z + j)) {
                this.occ.delete(key(m.x, m.z));
                m.x = m.fx = m.pos.x = m.x + i;
                m.z = m.fz = m.pos.z = m.z + j;
                m.home = [m.x, m.z];
                m.t = 1;
                this.occ.add(key(m.x, m.z));
                break busca;
              }
  }
  // em que spot este quadrado está
  spotAt(x: number, z: number): SpotState | null {
    let best: SpotState | null = null, bd = 1;
    for (const s of this.spots) {
      const d = Math.hypot(x - s.zone.x, z - s.zone.z) / alcance(s.zone);
      if (d < bd) (bd = d), (best = s);
    }
    return best;
  }

  // ------------------------------------------------------------------ quadrados
  free(x: number, z: number) {
    return !this.map.blocked(x, z) && !this.occ.has(key(x, z)) && !this.A.pes.has(key(x, z)) && !this.npcAt(x, z);
  }
  // cabe um jogador aqui? (outro jogador não atrapalha)
  cabe(x: number, z: number) {
    return !this.map.blocked(x, z) && !this.occ.has(key(x, z)) && !this.npcAt(x, z);
  }
  poePe(w: Walker) {
    const k = key(w.x, w.z), P = this.A.pes;
    this.A.varios && w === this.me ? P.set(k, (P.get(k) ?? 0) + 1) : this.occ.add(k);
  }
  levantaPe(w: Walker) {
    const k = key(w.x, w.z), P = this.A.pes, n = P.get(k) ?? 0;
    if (this.A.varios && w === this.me) n > 1 ? P.set(k, n - 1) : P.delete(k);
    else this.occ.delete(k);
  }
  mobAt(x: number, z: number) {
    return this.alvos.find((m) => m.x === x && m.z === z && m.sim.state !== "dead") ?? null;
  }
  corpseAt(x: number, z: number) {
    return this.corpses.filter((c) => c.x === x && c.z === z).pop() ?? null;
  }
  // linha de visão: nenhum quadrado de cenário no meio
  sees(ax: number, az: number, bx: number, bz: number) {
    const n = cheb(ax, az, bx, bz);
    for (let i = 1; i < n; i++) if (this.map.blocked(Math.round(ax + ((bx - ax) * i) / n), Math.round(az + ((bz - az) * i) / n))) return false;
    return true;
  }
  // diagonal só passa se não "cortar" a quina de dois obstáculos
  open(x: number, z: number, dx: number, dz: number) {
    if (this.map.passa && !this.map.passa(x, z, x + dx, z + dz)) return false;
    return !dx || !dz || !this.map.blocked(x + dx, z) || !this.map.blocked(x, z + dz);
  }

  // A* em 8 direções; `near` = para quando estiver a essa distância do destino
  path(sx: number, sz: number, tx: number, tz: number, near = 0, max = 900, ignoreMobs = false): [number, number][] {
    // longe: a busca de mapa inteiro. Bicho no caminho só conta perto: até chegar lá, ele já saiu
    if (max >= 60000 && cheb(sx, sz, tx, tz) > 40) return rota(this.map, (x, z) => cheb(x, z, sx, sz) < 14 && (this.occ.has(key(x, z)) || !!this.npcAt(x, z)), sx, sz, tx, tz, near);
    const h = (x: number, z: number) => {
      const a = Math.abs(x - tx), b = Math.abs(z - tz);
      return Math.max(a, b) + 0.42 * Math.min(a, b);
    };
    type N = { x: number; z: number; g: number; f: number; p: N | null };
    const toPortal = !!this.map.portal?.(tx, tz), eu = sx === this.me.x && sz === this.me.z;
    const openL: N[] = [{ x: sx, z: sz, g: 0, f: h(sx, sz), p: null }];
    const best = new Map<number, number>([[key(sx, sz), 0]]);
    let close: N = openL[0], ch = h(sx, sz), n = 0;
    // fila de prioridade (heap binário): atravessar o vale inteiro custa poucos milissegundos
    const push = (e: N) => {
      let i = openL.push(e) - 1;
      while (i && openL[(i - 1) >> 1].f > e.f) (openL[i] = openL[(i - 1) >> 1]), (i = (i - 1) >> 1);
      openL[i] = e;
    };
    const pop = () => {
      const top = openL[0], e = openL.pop()!, len = openL.length;
      if (!len) return top;
      for (let i = 0; ; ) {
        let k = 2 * i + 1;
        if (k + 1 < len && openL[k + 1].f < openL[k].f) k++;
        if (k >= len || openL[k].f >= e.f) return (openL[i] = e), top;
        openL[i] = openL[k];
        i = k;
      }
    };
    while (openL.length && n++ < max) {
      const c = pop();
      if (c.g > (best.get(key(c.x, c.z)) ?? 1e9)) continue; // já saiu por um caminho melhor
      const hc = h(c.x, c.z);
      if (hc < ch) {
        ch = hc;
        close = c;
      }
      if (cheb(c.x, c.z, tx, tz) <= near) {
        close = c;
        break;
      }
      for (const [dx, dz] of DIRS) {
        const x = c.x + dx, z = c.z + dz;
        if (this.map.blocked(x, z) || !this.open(c.x, c.z, dx, dz)) continue;
        if (!toPortal && this.map.portal?.(x, z)) continue; // escada e passagem só se for pra lá que se vai
        if (!ignoreMobs && (this.occ.has(key(x, z)) || (!eu && this.A.pes.has(key(x, z))) || this.npcAt(x, z)) && !(x === tx && z === tz)) continue;
        const g = c.g + (dx && dz ? 1.45 : 1), k = key(x, z);
        if ((best.get(k) ?? 1e9) <= g) continue;
        best.set(k, g);
        push({ x, z, g, f: g + h(x, z), p: c });
      }
    }
    const out: [number, number][] = [];
    for (let c: N | null = close; c && c.p; c = c.p) out.unshift([c.x, c.z]);
    return out;
  }

  step(w: Walker, dx: number, dz: number, speed: number): boolean {
    if (w === this.me && this.st.confuse && this.rng.chance(0.45)) [dx, dz] = this.rng.pick(DIRS); // tonto: o pé vai pra onde quer
    const x = w.x + dx, z = w.z + dz;
    if (!(w === this.me ? this.cabe(x, z) : this.free(x, z)) || !this.open(w.x, w.z, dx, dz)) return false;
    if (w !== this.me && (this.map.portal?.(x, z) || this.map.casa?.(x, z))) return false; // bicho não usa escada nem entra em casa
    this.levantaPe(w);
    w.fx = w.x;
    w.fz = w.z;
    w.x = x;
    w.z = z;
    this.poePe(w);
    // guarda a sobra do passo anterior: andar segurando a tecla sai contínuo
    w.t = w.t > 1 ? Math.min(0.5, w.t - 1) : 0;
    w.dur = (dx && dz ? 1.35 : 1) / speed;
    w.facing = Math.atan2(dx, dz);
    return true;
  }
  glide(w: Walker, dt: number) {
    if (w.t < 1) w.t += dt / w.dur;
    const k = Math.min(1, w.t);
    w.pos.x = w.fx + (w.x - w.fx) * k;
    w.pos.z = w.fz + (w.z - w.fz) * k;
  }
  face(w: Walker, x: number, z: number) {
    if (x !== w.x || z !== w.z) w.facing = Math.atan2(x - w.x, z - w.z);
  }

  // ------------------------------------------------------------------ os outros jogadores
  // Andam no mesmo chão sem ocupar quadrado: ninguém fecha a passagem de ninguém. Quem os comanda está fora daqui (hoje o ensaio, no
  // online a rede); aqui fica só o que mexe com os monstros
  // em grupo (ou doando pra guilda) o que cada um leva de um monstro é a Central do social que diz: experiência e peça rara
  reparte: ((xp: number, nv: number) => number) | null = null;
  sorteia: ((it: ItemInstance) => boolean) | null = null;
  sorteiaEntre: ((quem: string[], it: ItemInstance) => boolean) | null = null; // chefe: o dado é de quem lutou, seja ou não do mesmo grupo
  livre: (() => boolean) | null = null; // o grupo escolheu saque livre: uma sacolinha só, de quem chegar primeiro
  aliados: Aliado[] = [];
  amigo: string | null = null; // quem se escolheu no quadro do grupo: cura e guarda vão pra ele
  apoios = new Apoios(); // o que os amigos estão dando pra você
  doGrupo(R: number) { return this.aliados.filter((a) => a.grupo() && cheb(a.w.x, a.w.z, this.me.x, this.me.z) <= R); }
  // a habilidade também vale pro grupo em volta (sim/data/apoio.ts)
  private apoia(id: string, v: number, dur: number, quieto = false) {
    if (!APOIO[id] || !this.aliados.length) return;
    for (const a of this.doGrupo(APOIO_LONGE + (SKILL[id]?.kind === "song" ? this.ch.dom("voz-estandarte") : 0))) if (!a.vida().caido) a.recebe({ ...monta(id, v, dur, this.ch.d.name), quieto: quieto || undefined }), !quieto && this.events.push({ k: "apoio", id, em: a.id });
  }
  // um amigo passou a habilidade dele pra você
  recebe(r: Recebido) {
    if (this.me.dead) return;
    if (r.da.veu) {
      const pool = Math.round(this.ch.stats.hpMax * r.da.veu), b = this.buff("veu");
      if (!b || (b.pool ?? 0) < pool) this.buffs = [...this.buffs.filter((q) => q !== b), { id: "veu", name: SKILL.veu.name, t: r.max, max: r.max, v: 0, pool }];
      else if (Object.keys(r.da).length === 1) return;
    }
    // véu com cura junto (Refrão): a cura entra na conta dos apoios, o véu já está posto
    const { veu, ...da } = r.da;
    if ((!veu || Object.keys(da).length) && !this.apoios.recebe({ ...r, da })) return;
    if (r.limpa) (this.st = {}), (this.bleed = []), (this.slowT = 0);
    if (!r.quieto) this.events.push({ k: "apoio", id: r.id, em: null, de: r.de });
  }
  // ---------------------------------------------------------------- em quem o monstro bate (só conta em grupo; sozinho é sempre você)
  tanque = false; // seu papel no grupo é segurar
  odeia(m: Mob, quem: string, n: number) {
    if ((!this.aliados.length && !this.A.varios) || n <= 0) return;
    quem ||= this.eu;
    (m.odio ??= new Map()).set(quem, (m.odio.get(quem) ?? 0) + n);
  }
  // cura também irrita, e irrita todo mundo que está brigando com vocês
  odeiaCura(quem: string, n: number) {
    const l = this.aliados.length || this.A.varios ? this.mobs.filter((m) => m.angry && m.sim.state !== "dead" && (!this.A.varios || cheb(m.x, m.z, this.me.x, this.me.z) <= LEASH)) : [];
    for (const m of l) this.odeia(m, quem, (n * ODIO_CURA) / l.length);
  }
  // os gritos em área do tanque: o bando inteiro larga quem estava e vem pra ele, quem atira de longe também
  chamaPraSi(m: Mob, seg: number) { if (m.gente) return; (m.tauntT = Math.max(m.tauntT, seg)), (m.lureT = m.away = m.repath = 0), (m.flee &&= 0), this.provoca(m, "", seg); }
  provoca(m: Mob, quem: string, seg: number) {
    if (!this.aliados.length && !this.A.varios) return;
    if (this.A.varios) (quem = this.eu), this.A.vira(m, this);
    const topo = Math.max(1, ...(m.odio?.values() ?? []));
    (m.odio ??= new Map()).set(quem, topo * 1.1), (m.foco = this.A.varios ? null : this.aliados.find((a) => a.id === quem) ?? null), (m.preso = seg);
  }
  foco(m: Mob): Aliado | null { return m.foco ?? null; }
  presa(m: Mob): Presa { return m.foco ? m.foco.w : this.me; }
  private escolhe(m: Mob) {
    if (!this.aliados.length) return void (m.foco = null);
    if (!m.angry) return void ((m.foco = null), m.odio?.clear());
    const vivo = (id: string) => (id === "" ? !this.me.dead : this.aliados.some((a) => a.id === id && a.grupo() && !a.vida().caido && cheb(a.w.x, a.w.z, m.x, m.z) <= LEASH)), agora = m.foco?.id ?? "", ok = vivo(agora);
    if (ok && ((m.preso ?? 0) > 0 || m.busy > 0 || m.rush || this.mecBoss?.m === m)) return; // provocado, ou no meio de um golpe: não troca
    let melhor = ok ? agora : null, n = ok ? (m.odio?.get(agora) ?? 0) * ODIO_TROCA : -1;
    for (const id of ["", ...this.aliados.map((a) => a.id)]) if (id !== agora && vivo(id)) { const o = m.odio?.get(id) ?? 0; if (o > n) (n = o), (melhor = id); }
    if (melhor === null || melhor === agora) return;
    (m.foco = this.aliados.find((a) => a.id === melhor) ?? null), (m.repath = 0), (m.path = []);
  }
  private ap(t: TipoApoio) { return this.apoios.v(t, (id) => !!this.buff(id)); }
  // quem recebe a cura: o amigo escolhido, senão quem está pior (você incluído, e o empate é seu)
  private quemCura(): Aliado | null {
    const l = this.doGrupo(CURA_LONGE).filter((a) => !a.vida().caido && this.sees(this.me.x, this.me.z, a.w.x, a.w.z)), k = (a: Aliado) => a.vida().hp / a.vida().max, quer = l.find((a) => a.id === this.amigo);
    if (quer) return quer;
    const p = l.sort((a, b) => k(a) - k(b))[0];
    return p && k(p) < 0.98 && k(p) < this.ch.d.hp / this.ch.stats.hpMax - 0.02 ? p : null;
  }
  private curaAmigo(a: Aliado, k: number, id: string) {
    k *= CURA_ALIADO[this.ch.d.cls] ?? 1;
    if (this.ch.passive("devocao")) {
      k *= 1 + skillVal(SKILL.devocao, this.ch.trainLv("devocao")) / 100;
      if (this.combatT > 0 && this.ultimo) for (let i = 0; i < 3; i++) this.teach("devocao", this.ultimo);
    }
    this.face(this.me, a.w.x, a.w.z);
    const n = a.cura(k);
    this.odeiaCura("", n), this.events.push({ k: "apoio", id, em: a.id, n });
  }
  // Reviver de pé: levanta um amigo caído ali perto
  private levanta(warn: (t: string) => void) {
    const a = this.doGrupo(6).filter((q) => q.vida().caido).sort((p, q) => +(q.id === this.amigo) - +(p.id === this.amigo))[0];
    if (!a) return warn("Ninguém do grupo caiu por perto.");
    if ((this.cds.reviver ?? 0) > 0) return warn("Reviver ainda está em recarga.");
    if (this.montado || this.montando) this.apeia();
    (this.cds.reviver = skillCd(SKILL.reviver, this.ch.skillLv("reviver"))), (this.gcd = 1);
    this.face(this.me, a.w.x, a.w.z);
    a.levanta(Math.min(0.9, (skillVal(SKILL.reviver, this.ch.skillLv("reviver")) * this.will) / 100));
    this.events.push({ k: "spell", id: "reviver", tiles: [[a.w.x, a.w.z]] });
  }
  andaOutro(w: Walker & { path: [number, number][] }, dt: number, speed: number): boolean {
    if (w.t >= 1 && w.path.length) {
      const [x, z] = w.path[0], dx = x - w.x, dz = z - w.z;
      if (cheb(x, z, w.x, w.z) !== 1 || this.map.blocked(x, z) || !this.open(w.x, w.z, dx, dz)) w.path = [];
      else (w.path.shift(), (w.fx = w.x), (w.fz = w.z), (w.x = x), (w.z = z), (w.t = w.t > 1 ? Math.min(0.5, w.t - 1) : 0), (w.dur = (dx && dz ? 1.35 : 1) / speed), (w.facing = Math.atan2(dx, dz)));
    }
    this.glide(w, dt);
    return w.t < 1;
  }
  nosAliados(tiles: [number, number][], m: Mob, power: number, fx?: Fx, magic = false) {
    // no servidor cada um leva o golpe inteiro no seu mundo: defesa, esquiva, bloqueio e o que mais ele tiver
    for (const o of this.outros) if (!o.me.dead && tiles.some(([x, z]) => x === o.me.x && z === o.me.z)) { const n = o.hitMe(m, power, true, magic); if (n >= 0 && fx) B.apply(o, m, fx, n); }
    if (this.A.varios) return;
    if ((m.porte?.atk ?? 1) > 1) power *= AVISADO;
    for (const a of this.aliados) if (tiles.some(([x, z]) => x === a.w.x && z === a.w.z)) a.leva(m, power);
  }
  bateAliado(m: Mob, st: Stats, power: number, quem = "", odio = 1): number {
    if (m.sim.state === "dead" || m.sim.hp <= 0 || m.under) return 0;
    const r = rollHit(st, m.sim.stats, power, this.rng), v = this.mecBoss?.m === m && this.mecBoss.d.k === "escudo" ? this.mecBoss : null;
    if (r.miss) return 0;
    if (v) v.esc -= r.dmg;
    else m.sim.hp -= r.dmg;
    this.odeia(m, quem, r.dmg * odio);
    m.hurtT = 0.28;
    if (m.sim.hp <= 0 && !B.onFall(this, m, false)) this.bury(m);
    return r.dmg;
  }

  // ------------------------------------------------------------------ comandos do jogador
  setDir(dx: number, dz: number) {
    this.me.dir = [Math.sign(dx), Math.sign(dz)];
    if (dx || dz) {
      this.me.path = [];
      this.me.goal = this.me.reach = null;
    }
  }
  walkTo(x: number, z: number, near = 0, then: (() => void) | null = null) {
    const m = this.me;
    if (m.dead) return;
    // clicou em lugar fechado (água, telhado, pedra): vai até o quadrado livre mais perto dele
    if (!then && this.map.blocked(x, z)) {
      let to: [number, number] | null = null;
      for (let r = 1; r <= 24 && !to; r++)
        for (let i = -r; i <= r; i++)
          for (let j = -r; j <= r; j++)
            if (Math.max(Math.abs(i), Math.abs(j)) === r && !this.map.blocked(x + i, z + j) && !this.map.portal?.(x + i, z + j) && (!to || Math.hypot(x + i - m.x, z + j - m.z) < Math.hypot(to[0] - m.x, to[1] - m.z))) to = [x + i, z + j];
      if (to) [x, z] = to;
    }
    m.goal = then;
    m.reach = then ? { x, z, r: near } : null;
    if (cheb(m.x, m.z, x, z) <= near) m.path = [];
    else {
      m.path = this.path(m.x, m.z, x, z, near, 60000);
      if (!m.path.length) {
        m.goal = m.reach = null;
        this.events.push({ k: "warn", text: "Não há caminho até lá." });
      }
    }
  }
  stop() {
    this.me.path = [];
    this.me.goal = this.me.reach = null;
  }
  // SÓ MARCADO: o alvo fica escolhido pras habilidades, sem golpe automático e sem correr atrás. Liga com o botão direito e desliga clicando pra atacar
  manso = false;
  marca(m: Mob) {
    if (m.sim.state === "dead" || m.sim.hide) return;
    this.manso = true, this.target = m, this.largou = false, this.deixa = null;
    this.pendingHit = this.pendingHit.filter((h) => !h.auto);
  }
  poePostura(p: Postura) { return this.mec.troca(p); }
  mudaManso(v: boolean) { this.manso = v; if (!v) this.deixa = null; if (v) this.pendingHit = this.pendingHit.filter((h) => !h.auto); }
  attack(m: Mob | null) {
    if (m && (m.sim.state === "dead" || m.sim.hide)) return;
    const retoma = this.manso || (!!m && this.deixa === m); if (m) this.manso = false; // de quem você tinha se afastado, clicar de novo é voltar pra briga, não desmarcar
    this.target = this.target === m && !retoma ? null : m;
    this.largou = !this.target;
    this.deixa = null;
    this.stop();
  }
  // largou o alvo de propósito (ESC): fica parado, e apanhar não faz revidar sozinho até você atacar de novo ou a briga acabar
  largou = false;
  soltaAlvo() { (this.target = null), (this.largou = true), (this.pendingHit = this.pendingHit.filter((h) => !h.auto)), this.stop(); }
  nextTarget() {
    const m = this.me;
    const l = this.alvos.filter((q) => q.sim.state !== "dead" && !q.sim.hide && cheb(q.x, q.z, m.x, m.z) <= 8 && this.sees(m.x, m.z, q.x, q.z)).sort((a, b) => cheb(a.x, a.z, m.x, m.z) - cheb(b.x, b.z, m.x, m.z) || a.id - b.id);
    if (!l.length) return;
    this.deixa = null;
    this.target = l[(l.indexOf(this.target!) + 1) % l.length];
  }

  buff(id: string) {
    return this.buffs.find((b) => b.id === id);
  }
  // força de buffs e curas: +0,2% por ponto de Inteligência
  private get will() {
    return 1 + this.ch.prim.int * 0.002 + this.ch.stats.buffPow / 100;
  }
  // alcance do golpe automático
  get range() {
    const r = this.ch.arm.range;
    return r > 1 && this.buff("aguia") ? r + 1 : r;
  }
  private val(id: string) {
    return ((this.buff(id)?.v ?? 0) / 100) * (SKILL[id]?.kind === "song" ? this.coro : 1);
  }
  private get coro() { return 1 + (this.buff("coro-povo")?.v ?? 0) / 100; } // todo mundo canta junto: a canção fica mais forte
  // ---------------------------------------------------------------- o que fica preso no inimigo
  sinal(m: Mob, id: SinalId) { return m.sinais?.find((q) => q.id === id); }
  private prende(m: Mob, id: SinalId, t: number, v: number, n?: number) { m.sinais = [...(m.sinais ?? []).filter((q) => q.id !== id), { id, t, v, n, de: this.eu }]; }

  // Totem de Guerra: só vale perto dele
  private get war() {
    const p = this.props.find((q) => q.kind === "totem-guerra");
    return p && cheb(p.x, p.z, this.me.x, this.me.z) <= SKILL["totem-guerra"].range! ? p.power / 100 : 0;
  }

  // quanto falta pra poder usar (a recarga dela ou o intervalo entre habilidades)
  wait(id: string) {
    if (id === "laminas-inquietas" && this.buff(id)) return 0; // já estão girando: falta só cravar
    return Math.max(SKILL[id]?.free ? 0 : this.gcd, this.cds[id] ?? 0);
  }
  // ---------------------------------------------------------------- mira livre (REGRAS.md, "Mira livre")
  // onde a habilidade cairia se fosse solta em (x, z): o lugar preso ao alcance e à vista, e o inimigo que ela pegaria numa corrida
  // golpe em linha reta tem três quadrados de largura: a fileira do meio e uma de cada lado. Devolve as de lado, com o passo da linha em que cada uma está
  private lados(tiles: [number, number][], dx: number, dz: number): [number, number, number][] {
    const [a, b] = Math.abs(dx) >= Math.abs(dz) ? [0, 1] : [1, 0], vistos = new Set(tiles.map(([x, z]) => key(x, z))), l: [number, number, number][] = [];
    tiles.forEach(([x, z], i) => { for (const k of [-1, 1]) { const p = x + a * k, q = z + b * k; if (vistos.has(key(p, q)) || (p === this.me.x && q === this.me.z) || this.map.blocked(p, q) || !this.sees(this.me.x, this.me.z, p, q)) continue; vistos.add(key(p, q)), l.push([p, q, i]); } });
    return l;
  }
  mira(id: string, x: number, z: number): Mira | null {
    const s = SKILL[id], me = this.me, tipo = s && tipoMira(s);
    if (!tipo) return null;
    const R = s.range!;
    if (tipo === "corre") {
      // em cima (ou do lado) de um inimigo, é investida nele. No chão vazio, é só a corrida: pra frente, pro lado ou pra fugir
      const m = this.alvos.filter((q) => q.sim.state !== "dead" && !q.sim.hide && Math.hypot(q.x - x, q.z - z) <= 1.05 && cheb(q.x, q.z, me.x, me.z) <= R && this.sees(me.x, me.z, q.x, q.z)).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
      if (m) return { tipo, x: m.x, z: m.z, r: 0.6, R, mob: m, ok: true };
    }
    let to = this.reta(x, z, R, tipo);
    // sumindo, inimigo nenhum atrapalha, nem mesa ou barril: só parede segura
    if (tipo === "some") {
      to = this.some(x, z, R);
    }
    return { tipo, x: to?.[0] ?? me.x, z: to?.[1] ?? me.z, r: tipo === "area" ? (s.r ?? 1) + 0.6 : tipo === "salta" ? 1.6 : 0.55, R, mob: null, ok: !!to };
  }
  // onde se aparece sumindo daqui até (x, z): o livre mais perto do lugar apontado. Com inimigo colado, cair ali do lado não adianta nada
  // (a roda fecha de novo): o salto vai até o fim naquela direção, e só cai perto se não houver outro lugar
  private some(x: number, z: number, R: number): [number, number] | null {
    const me = this.me, cerco = this.alvos.some((m) => m.angry && m.sim.state !== "dead" && !m.sim.hide && cheb(m.x, m.z, me.x, me.z) <= 1);
    let dx = x - me.x, dz = z - me.z, d = Math.max(Math.abs(dx), Math.abs(dz));
    if (!d) { if (!cerco) return null; (dx = Math.sin(me.facing)), (dz = Math.cos(me.facing)), (d = Math.max(Math.abs(dx), Math.abs(dz))); }
    const k = d > R || (cerco && d <= 2) ? R / d : 1, gx = me.x + dx * k, gz = me.z + dz * k, l: [number, number, number][] = [];
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) {
      const p = me.x + i, q = me.z + j, c = cheb(p, q, me.x, me.z);
      if (!c || !this.free(p, q) || this.map.portal?.(p, q) || this.map.casa?.(p, q)) continue;
      l.push([p, q, Math.hypot(p - gx, q - gz) - Math.hypot(i, j) * 0.01 + (cerco && c <= 2 ? 100 : 0)]);
    }
    for (const [p, q] of l.sort((a, b) => a[2] - b[2])) if (this.atravessa(p, q)) return [p, q];
    return null;
  }
  // dá pra sumir daqui e aparecer em (x, z)? Por cima de objeto, sim, se também dá pra chegar lá andando em volta dele (porta fechada não é atalho)
  private atravessa(x: number, z: number): boolean {
    const me = this.me, n = cheb(x, z, me.x, me.z), solto = (p: number, q: number) => !this.map.blocked(p, q) || !!this.map.movel?.(p, q);
    let a = me.x, b = me.z, pulou = 0, fora = 0;
    for (let i = 1; i <= n; i++) {
      const p = Math.round(me.x + ((x - me.x) * i) / n), q = Math.round(me.z + ((z - me.z) * i) / n);
      if (this.map.portal?.(p, q) || this.map.casa?.(p, q)) return false;
      if (this.map.blocked(p, q)) { const m = this.map.movel?.(p, q); if (m === false || (m !== true && ++fora > 1)) return false; pulou++; } // a céu aberto, um quadrado só
      if (this.map.passa && !this.map.passa(a, b, p, q)) return false;
      if (p !== a && q !== b && !solto(p, b) && !solto(a, q)) return false;
      (a = p), (b = q);
    }
    if (!pulou) return true;
    const volta = this.path(me.x, me.z, x, z, 0, 400, true), f = volta[volta.length - 1];
    return !!f && f[0] === x && f[1] === z && volta.length <= n + 9;
  }
  escapou(kind: SkillKind) { ESCAPE.has(kind) ? (this.deixa = this.target) : ATACA.has(kind) && (this.deixa = null); }
  // anda em linha reta até (x, z), sem passar do alcance nem de parede. Inimigo no caminho não segura: a pessoa passa por dentro dele (dono, 01/01/2027) e para no quadrado livre. Com o
  // fim ocupado, para no último livre antes dele; sem nenhum livre no alcance, sai até ATRAS passos depois do bando
  private reta(x: number, z: number, R: number, tipo: Mira["tipo"]): [number, number] | null {
    const me = this.me, dx = x - me.x, dz = z - me.z, d = Math.max(Math.abs(dx), Math.abs(dz)), n = Math.min(R, Math.round(d));
    let to: [number, number] | null = null, a = me.x, b = me.z;
    if (tipo === "area" && n === 0) return [me.x, me.z];
    for (let i = 1; i <= (tipo === "area" ? n : n + ATRAS) && (i <= n || !to); i++) {
      const p = Math.round(me.x + (dx * i) / d), q = Math.round(me.z + (dz * i) / d);
      if (this.map.blocked(p, q) || !this.open(a, b, p - a, q - b)) break;
      if (tipo !== "area" && (this.map.portal?.(p, q) || this.map.casa?.(p, q))) break;
      if (tipo === "area" || this.free(p, q)) to = [p, q];
      (a = p), (b = q);
    }
    return to;
  }
  // chamou: ela vem com você andando ou parado. Em luta, fica chamada e vem assim que a luta acabar (até ESPERA_SELA segundos)
  chamou = 0;
  monta() {
    const warn = (text: string) => this.events.push({ k: "warn", text }), d = this.ch.d;
    if (this.me.dead) return;
    if (this.montado) return this.apeia();
    if (this.montando) return; // já vem vindo: apertar de novo não manda embora
    const m = montariaDe(d.montaria ?? d.montarias?.[0]);
    if (!m) return warn("Você ainda não tem montaria. Os tratadores de grifo vendem, a partir do nível 10.");
    if (!this.podeMontar) return warn("Aqui não cabe montaria.");
    if (this.combatT > 0) return void ((this.chamou = ESPERA_SELA), warn("Ela vem assim que a luta acabar."));
    this.stopChan();
    this.target = null;
    if (this.me.goal) this.me.goal = null; // o que ia fazer ao chegar (bater, colher) ficou pra trás; o caminho continua
    this.montando = { t: 0, m };
    this.events.push({ k: "monta", fase: "chama", id: m.id });
  }
  apeia(cai = false) {
    this.montando = null, this.chamou = 0;
    if (!this.montado) return;
    this.events.push({ k: "monta", fase: cai ? "cai" : "desce", id: this.montado.id });
    this.montado = null;
    this.pancadas = [];
  }
  private naSela(dt: number) {
    if (this.chamou > 0 && (this.chamou -= dt) > 0 && this.combatT <= 0) (this.chamou = 0), this.monta();
    const m = this.me, q = this.montando;
    if (this.montado && (m.dead || !this.podeMontar || this.st.stun)) this.apeia(!!this.st.stun);
    if (!q) return;
    if (m.dead || !this.podeMontar || this.combatT > 0) return void ((this.montando = null), this.events.push({ k: "monta", fase: "desce", id: q.m.id }));
    if ((q.t += dt) < TEMPO_MONTAR) return;
    this.montando = null, this.montado = q.m, this.pancadas = [];
    this.events.push({ k: "monta", fase: "sobe", id: q.m.id });
  }
  // De perto, tanto faz pra onde o corpo está virado, ou se o marcado ficou longe: a habilidade vai em quem está ao alcance dela.
  // Com alvo marcado, só troca por quem já está na luta (não acorda bicho quieto), e a marca continua onde estava
  private aoAlcance(s: Skill): Mob | null {
    const t = this.target && this.target.sim.state !== "dead" ? this.target : null, me = this.me, R = s.kind === "arc" ? 1 : s.range ?? 1;
    const dentro = (q: Mob) => q.sim.state !== "dead" && !q.sim.hide && cheb(q.x, q.z, me.x, me.z) <= R && (cheb(q.x, q.z, me.x, me.z) <= 1 || this.sees(me.x, me.z, q.x, q.z));
    if ((t && dentro(t)) || this.ch.arm.range > 1 || !s.power || s.kind === "ring" || !ATACA.has(s.kind)) return t;
    const q = this.alvos.filter((m) => dentro(m) && (!t || m.angry)).sort((a, b) => (s.final ? +!!b.brecha - +!!a.brecha : 0) || cheb(a.x, a.z, me.x, me.z) - cheb(b.x, b.z, me.x, me.z) || Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0];
    if (q && !t) (this.target = q), (this.largou = false);
    return q ?? t;
  }
  // `at`: o lugar escolhido (mira livre). Sem ele, vale o alvo marcado
  cast(id: string, at?: [number, number]) {
    const s = SKILL[id] && this.ch.comArma(SKILL[id]), n = this.ch.skillLv(id), me = this.me;
    if (!s || !n || me.dead) return;
    if (this.disputa && (id === "retorno" || id === "montar" || id === "reviver")) return void this.events.push({ k: "warn", text: "Na arena, não." });
    const warn = (text: string) => this.events.push({ k: "warn", text });
    if (s.kind === "monta") return this.monta(); // o mesmo que a tecla R: sobe ou desce, sem espera nem alvo
    if (s.kind === "revive") return this.aliados.some((a) => a.grupo()) ? this.levanta(warn) : warn("Só depois de cair. Você ainda está de pé.");
    if (this.montado || this.montando) this.apeia(); // de cima da sela ninguém luta
    if (this.chan?.conj) {
      if (this.chan.id === id) return; // apertar de novo não cancela
      if (s.conj) return void ((this.queued = id), (this.queuedAt = at)); // a próxima sai quando esta terminar
      this.stopChan(); // fuga, escudo, gelo: larga a conjuração e age
    }
    if (this.chan?.id === id) return this.stopChan();
    if (this.st.stun && id !== "lavar") return;
    if (this.st.root && (s.kind === "rush" || s.kind === "leap" || s.kind === "back" || s.kind === "plow" || s.kind === "flank")) return warn("Você está preso no lugar.");
    const wait = this.wait(id);
    if (wait > 0) {
      if (wait <= 0.6) (this.queued = id), (this.queuedAt = at); // apertou um pouquinho antes: sai assim que puder
      return;
    }
    if (!this.solta) this.queued = null; // a que saiu da conjuração não apaga a que está esperando
    this.escapou(s.kind);
    const lugar = at && this.mira(id, ...at);
    if (at && lugar && !lugar.ok) return warn("Não tem espaço pra isso.");
    if (lugar?.mob) this.target = lugar.mob;
    // correr sem alvo é fuga: não bate em ninguém e não prende você na luta
    const livre = !!lugar && !lugar.mob, fuga = livre && s.kind === "rush";
    let t = livre ? this.target : this.aoAlcance(s);
    if (s.kind === "song") return this.song(s, n, warn);
    if (s.power && this.buff("pausa")) this.buffs = this.buffs.filter((b) => b.id !== "pausa"); // quem ataca volta a ser alvo
    if (s.kind === "channel") {
      if (this.combatT > 0) return warn("Só fora de luta.");
      if (id === "socorros" && this.ch.d.hp >= this.ch.stats.hpMax) return warn("Você está inteiro.");
      this.stop();
      this.target = null;
      this.chan = { id, t: 0, max: s.dur ?? 0 };
      return;
    }
    if (s.calm && this.combatT > 0) return warn("Só fora de luta.");
    const cheia = id === "abalo" && this.mec.cheia, mp = skillMp(s, n), v = skillVal(s, n) * (this.buff("luz-severa") && (s.kind === "heal" || LUZ_VIVA.queima[id]) ? LEVA2.severa.cura : 1) * (s.unit !== "s" && !s.power && !SEM_VONTADE.has(id) && (s.kind === "heal" || s.kind === "buff" || CURAM.has(id)) ? this.will : 1);
    const solta = id !== "corda-solta" ? this.buff("corda-solta") : undefined, gumes = s.power && !fuga ? this.buff("dois-gumes") : undefined;
    const paga = gumes ? 0 : id === "peso-ferro" ? Math.max(mp, this.ch.d.mp) : Math.round(mp * (solta ? 1 - Math.min(0.9, solta.v / 100) : 1));
    if (this.ch.d.mp < paga && !this.bebeMana(paga)) return warn(this.ch.impeto ? "Falta Ímpeto. Bata mais." : this.semMana());
    if (s.exec) {
      const q = t;
      if (q && q.sim.state !== "dead" && q.sim.hp > q.sim.stats.hpMax * s.exec) return warn("Ele ainda aguenta. Só com menos de um quarto da vida.");
    }
    if (id === "laminas-inquietas") return this.laminas(s, n, v, paga, t, warn);
    if (id === "estouro-furia" && this.mec.n < LEVA2.furia) return warn("Falta Fúria. Bata mais.");
    if (id === "acorde-final" && !this.cancao) return warn("Só com uma canção no ar.");
    if (id === "contagio" && t && t.sim.state !== "dead" && !t.elem) return warn("O alvo não tem elemento nenhum. Acerte uma magia nele antes.");
    // CONJURAÇÃO (as magias e os tiros fortes): confere tudo antes, fica parado, e só então a magia sai (e só então gasta mana e recarga)
    if (s.conj && !this.solta) {
      const semAlvo = livre || SEM_MARCAR.has(s.kind);
      if (!semAlvo) {
        if (!t || t.sim.state === "dead") this.nextTarget(), (t = this.target);
        if (!t) return warn("Marque um alvo primeiro.");
        if (cheb(me.x, me.z, t.x, t.z) > s.range!) return warn("O alvo está longe demais.");
        if (!this.sees(me.x, me.z, t.x, t.z)) return warn("Não dá pra ver o alvo.");
      }
      if (!firma(s)) this.stop();
      const q = lugar ?? t; if (q && (q.x !== me.x || q.z !== me.z)) this.face(me, q.x, q.z);
      this.chan = { id, t: 0, max: skillConj(s, n), conj: { at, alvo: semAlvo ? undefined : t! } };
      return;
    }
    const doBlast: HitOpts = s.kind === "blast" ? { stun: id === "ninar" ? v : s.stun, sono: id === "ninar" || undefined, dot: s.dot ? [skillDot(s, n), s.dur!] : undefined, tint: s.color } : {};
    const tiles: [number, number][] = [], act: Act = { done: false, id }, nota = id === "nota" ? NOTA[this.cancao ?? ""] : undefined;
    let pw = skillPower(s, n) * (gumes ? 1 + gumes.v / 100 : 1) * (nota?.pw ?? 1) * (1 + ((NA_FURIA[id] ?? 0) * this.mec.n) / 100) * (s.power ? this.donsNoGolpe(id) : 1);
    if (s.exec && (!t || t.sim.state === "dead")) return warn("Marque um alvo primeiro.");
    // Peso do Ferro e Estouro de Fúria: a barra inteira num golpe
    const barra = id === "peso-ferro" ? this.ch.d.mp / 100 : id === "estouro-furia" ? this.mec.n / 100 : 1, jeito = id === "peso-ferro" ? this.mec.postura : null, acorde = id === "acorde-final" ? ACORDE[this.cancao ?? ""] ?? {} : null;
    pw *= (jeito ? LEVA2.ferro.min + (1 - LEVA2.ferro.min) * barra : barra) * (acorde?.pw ?? 1);
    // Confissão: quanto mais ele bateu, mais ele apanha
    if (id === "confissao" && t) pw *= 1 + Math.min(v / 100, ((t.bateu ?? 0) / this.ch.stats.hpMax) * 1.6);
    // golpe final do Ladino: o dano é por brecha aberta no alvo
    let gasto: Mob | null = null;
    if (s.final) {
      if (s.kind === "ring") gasto = this.alvos.filter((m) => m.sim.state !== "dead" && m.brecha && cheb(m.x, m.z, me.x, me.z) <= 1).sort((a, b) => b.brecha! - a.brecha!)[0] ?? null;
      else {
        if (!t || t.sim.state === "dead") this.nextTarget(), (t = this.target);
        if (!t) return warn("Marque um alvo primeiro.");
        gasto = t.brecha ? t : null;
      }
      if (!gasto) return warn("Nenhuma brecha aberta. Cada golpe seu que acerta abre uma.");
      if (s.kind === "cone" && (cheb(me.x, me.z, gasto.x, gasto.z) > s.range! || !this.sees(me.x, me.z, gasto.x, gasto.z))) return warn("O alvo está longe demais.");
      pw *= gasto.brecha! * (1 + this.val("dose-certa"));
    }
    // Colheita: o que ainda ia doer, dói agora
    if (id === "colheita" && t) pw += t.dots.reduce((k, q) => k + q.power * Math.max(0, Math.floor(q.t)), 0) * (1 + v / 100);
    const far = s.kind === "flank" || s.kind === "hook" || s.kind === "blast" || s.kind === "leap" || s.kind === "curse" || (s.kind === "ground" && !!s.range);
    if (far && !livre) {
      if (!t || t.sim.state === "dead") this.nextTarget(), (t = this.target);
      if (!t) return warn("Marque um alvo primeiro.");
      if (!this.solta && cheb(me.x, me.z, t.x, t.z) > s.range!) return warn("O alvo está longe demais."); // conjurada, ela persegue quem se afastou
      if (!this.solta && !this.sees(me.x, me.z, t.x, t.z)) return warn("Não dá pra ver o alvo.");
    }
    if (s.power && !fuga && this.escondido) pw *= 1 + this.strike();
    // Prender o Fôlego: tudo que sair desta habilidade é crítico certo
    const aimed = s.power && s.kind !== "ground" && s.kind !== "trap" && s.kind !== "buff" ? this.buff("folego-arq") : undefined, had = [this.pendingHit.length, this.blasts.length, this.zoneFx.length, this.esferas.length];
    // frenesi: até 50% mais forte conforme a vida que falta
    if (id === "frenesi") pw *= 1 + 0.5 * (1 - this.ch.d.hp / this.ch.stats.hpMax);
    if (fuga) {
      const d = cheb(me.x, me.z, lugar!.x, lugar!.z);
      this.stop(), this.face(me, lugar!.x, lugar!.z);
      tiles.push([lugar!.x, lugar!.z]);
      this.slide(me, lugar!.x, lugar!.z, 0.045 * d + 0.1);
    } else if (far && livre) {
      // no lugar escolhido: a área é em volta dele, com ou sem inimigo
      const q = lugar!, k = s.kind === "ground" || s.kind === "blast" ? s.r ?? 1 : 1, d = cheb(me.x, me.z, q.x, q.z);
      if (d) this.face(me, q.x, q.z);
      me.atk = Math.max(me.atk, 0.6);
      const cruz = id === "cruz-fogo";
      for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) if ((!cruz || !i || !j) && !this.map.blocked(q.x + i, q.z + j)) tiles.push([q.x + i, q.z + j]);
      if (s.kind === "ground") {
        this.zoneFx.push({ id, v, x: q.x, z: q.z, t: s.dur!, tick: 0.5, power: pw, r: k, slow: s.slow ?? 0, cruz, cura: CURA_CHAO.has(id) ? v : undefined });
      } else if (s.kind === "leap") {
        if (d) this.slide(me, q.x, q.z, 0.4);
        this.stop();
        this.blasts.push({ id, x: q.x, z: q.z, t: 0.4, power: pw, o: { slow: s.slow, skill: true, act } });
      } else {
        // soltou em cima de um inimigo (ou colado nele, que na tela ele está um passo atrasado): é nele
        const m = this.alvos.filter((o) => o.sim.state !== "dead" && !o.sim.hide && cheb(o.x, o.z, q.x, q.z) <= 1).sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0];
        this.blasts.push({ id, x: q.x, z: q.z, t: s.delay ?? 0.26 + d * 0.045, power: pw, mob: m, r: s.r, o: { ...doBlast, root: s.root, skill: true, act, heal: id === "agua-benta" ? v : undefined } });
      }
    } else if (far) {
      const q = t!, area = () => { const k = s.kind === "blast" ? s.r ?? 1 : 1; for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) if (!this.map.blocked(q.x + i, q.z + j)) tiles.push([q.x + i, q.z + j]); };
      this.face(me, q.x, q.z);
      me.atk = Math.max(me.atk, 0.6);
      const d = cheb(me.x, me.z, q.x, q.z);
      if (s.kind === "curse") {
        if (s.fx === "corta" && !this.marks.some((k) => k.mob === q && k.kind !== "boom")) return warn("Ele não está preparando nada.");
        tiles.push([q.x, q.z]);
        this.curse(q, s, v);
      } else if (s.kind === "ground") {
        const R = s.r ?? 1, cruz = id === "cruz-fogo";
        for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) if ((!cruz || !i || !j) && !this.map.blocked(q.x + i, q.z + j)) tiles.push([q.x + i, q.z + j]);
        this.zoneFx.push({ id, v, x: q.x, z: q.z, t: s.dur!, tick: 0.5, power: pw, r: R, slow: s.slow ?? 0, cruz, cura: CURA_CHAO.has(id) ? v : undefined });
        this.anger(q);
      } else if (s.kind === "flank" && s.bounce) {
        // Passo entre Sombras: corta um, outro e outro, e termina atrás do último
        const l = [q];
        while (l.length <= s.bounce) { const de = l[l.length - 1], m = this.alvos.filter((m) => !l.includes(m) && (m.angry || m.gente || m.group === q.group) && m.sim.state !== "dead" && !m.sim.hide && !m.under && cheb(m.x, m.z, de.x, de.z) <= 4 && this.sees(de.x, de.z, m.x, m.z)).sort((a, b) => Math.hypot(a.x - de.x, a.z - de.z) - Math.hypot(b.x - de.x, b.z - de.z))[0]; if (!m) break; l.push(m); }
        const u = l[l.length - 1], to = this.costasDe(u);
        if (!to) return warn("Não tem lugar atrás dele.");
        tiles.push([me.x, me.z], ...l.map((m): [number, number] => [m.x, m.z]), to);
        this.slide(me, ...to, 0.1 + l.length * 0.1), this.stop(), this.face(me, u.x, u.z);
        l.forEach((m, i) => this.pendingHit.push({ mob: m, t: 0.1 + i * 0.1, power: pw, skill: true, tint: s.color, abre: s.abre, act: { done: false, id } }));
        (u.costasT = u.sim.tpl.boss ? 0.7 : 1.4), (me.atk = Math.max(me.atk, 0.5));
      } else if (s.kind === "flank") {
        // o quadrado livre mais atrás dele
        const to = this.costasDe(q);
        if (!to) return warn("Não tem lugar atrás dele.");
        tiles.push([me.x, me.z], to);
        this.slide(me, ...to, 0.07);
        this.stop();
        this.face(me, q.x, q.z);
        q.costasT = q.sim.tpl.boss ? 0.7 : 1.4;
        me.atk = 0.28; // já chega batendo
      } else if (s.kind === "hook") {
        const perto = (a: Walker, b: Walker) => DIRS.map(([i, j]): [number, number] => [a.x + i, a.z + j]).filter(([x, z]) => this.free(x, z) && !this.map.portal?.(x, z) && !this.map.casa?.(x, z)).sort((c, e) => Math.hypot(c[0] - b.x, c[1] - b.z) - Math.hypot(e[0] - b.x, e[1] - b.z))[0];
        const pesado = q.sim.tpl.boss || q.sim.tpl.t?.still || q.under;
        if (d > 1) {
          const to = pesado ? perto(q, me) : perto(me, q);
          if (!to) return warn("Não tem espaço pra isso.");
          this.slide(pesado ? me : q, ...to, 0.12 + d * 0.04);
          pesado ? this.stop() : ((q.path = []), (q.away = 0));
        }
        tiles.push([q.x, q.z]);
        this.pendingHit.push({ mob: q, t: 0.2, power: pw, skill: true, tint: s.color, abre: s.abre, act });
      } else if (s.kind === "leap") {
        const to = d <= 1 ? [me.x, me.z] : DIRS.map(([a, b]) => [q.x + a, q.z + b]).filter(([x, z]) => this.free(x, z)).sort((a, b) => cheb(a[0], a[1], me.x, me.z) - cheb(b[0], b[1], me.x, me.z) || Math.hypot(a[0] - me.x, a[1] - me.z) - Math.hypot(b[0] - me.x, b[1] - me.z))[0];
        if (!to) return warn("Não tem lugar pra cair ali.");
        area();
        if (d > 1) this.slide(me, to[0], to[1], 0.4);
        this.stop();
        this.blasts.push({ id, x: q.x, z: q.z, t: 0.4, power: pw, o: { slow: s.slow, skill: true, act } });
      } else {
        area();
        this.blasts.push({ id, x: q.x, z: q.z, t: s.delay ?? 0.26 + d * 0.045, power: pw, mob: q, r: s.r, o: { ...doBlast, root: s.root, skill: true, act, heal: id === "agua-benta" ? v : undefined } });
      }
    } else if (s.kind === "melee" || s.kind === "rush" || s.kind === "bolt") {
      if (!t || t.sim.state === "dead") {
        this.nextTarget();
        t = this.target;
      }
      if (!t) return warn("Marque um alvo primeiro.");
      const d = cheb(me.x, me.z, t.x, t.z);
      if (!this.solta && d > (t.gente && s.kind === "melee" ? Math.max(PERTO_GENTE, s.range!) : s.range!)) return warn("O alvo está longe demais.");
      if (this.solta && s.kind === "melee" && d > 2) return warn("Ele saiu do alcance.");
      if (d > 1) {
        if (!this.sees(me.x, me.z, t.x, t.z)) return warn("Não dá pra ver o alvo.");
      }
      if (d > 1 && s.kind === "rush") {
        // investida: percorre o caminho livre até encostar
        const p = this.path(me.x, me.z, t.x, t.z, 1, 300);
        if (!p.length || p.length > s.range! + 1 || cheb(...p[p.length - 1], t.x, t.z) > 1) return warn("O caminho está bloqueado.");
        this.slide(me, ...p[p.length - 1], 0.045 * p.length + 0.1);
        this.stop();
      }
      this.face(me, t.x, t.z);
      tiles.push([t.x, t.z]);
      // flecha e magia levam um instante pra chegar
      const shot = s.kind === "bolt" && !s.bounce && this.ch.arm.range > 1, fly = shot ? 0.24 + d * 0.045 : id === "adaga" ? 0.18 + d * 0.045 : 0.2;
      if (shot) this.events.push({ k: "shot", id: t.id, t: fly, kind: id, n: s.hits });
      // isca do Ladino: chama um só, e ele espera no lugar
      const isca = id === "adaga" && !t.angry && this.combatT <= 0 && d > 2;
      if (isca) this.isca = { m: t, t: 5 }, this.stop();
      const o: HitOpts = { skill: true, tint: s.color, suga: s.suga ? v / 100 : undefined, dot: s.dot ? [skillDot(s, n), s.dur!] : nota?.sangra ? [pw * nota.sangra, 5] : undefined, stun: s.stun, slow: s.slow, weak: id === "quebra" ? [s.dur!, v] : undefined, push: s.push, heal: id === "graca" ? v : undefined, dull: id === "peso-culpa" ? [s.dur!, v] : nota?.dull ? [4, nota.dull] : undefined, act, abre: s.abre, final: s.final, punhal: id === "punhalada", isca, exec: s.exec ? id : undefined, largo: jeito ? +(jeito === "ofensiva") : largo(s), vaza: !!s.vaza, sinal: id in SINAL ? { id: id as SinalId, dur: s.dur!, v } : undefined, contagio: id === "contagio", dreno: id === "dreno-arcano" ? v : undefined };
      if (jeito === "oportunista") o.slow = LEVA2.ferro.lento;
      if (id === "praga") o.praga = v / 100;
      if (id === "bote" && !this.buff("lobo")) this.chamaLobo();
      if (gasto && o.dot) o.dot[0] *= gasto.brecha!;
      for (let i = 0; i < (s.hits ?? 1); i++) this.pendingHit.push({ mob: t, t: (s.kind === "rush" ? me.dur : fly) + i * (id === "chacoalhada" ? 0.12 : 0.2), power: pw, ...o });
      if (nota?.eco) this.pendingHit.push({ mob: t, t: fly + 0.25, power: pw * nota.eco, skill: true, act: { done: true }, eco: true }), this.events.push({ k: "eco", mob: t });
      // escudo arremessado: salta pro mais perto de quem já está na luta
      let from = t;
      const hit = new Set([t]);
      for (let i = 0; i < saltos(s, n); i++) {
        const q = this.alvos.filter((m) => (m.angry || (s.bounceMax && m.zone === t!.zone)) && !m.sim.hide && !hit.has(m) && m.sim.state !== "dead" && cheb(m.x, m.z, from.x, from.z) <= 4 && this.sees(from.x, from.z, m.x, m.z)).sort((a, b) => cheb(a.x, a.z, from.x, from.z) - cheb(b.x, b.z, from.x, from.z))[0];
        if (!q) break;
        hit.add((from = q));
        tiles.push([q.x, q.z]);
      }
      // muitos saltos correm mais depressa (o desenho em golpes-heroi.ts usa o mesmo passo)
      [...hit].slice(1).forEach((q, i) => this.pendingHit.push({ mob: q, t: 0.2 + (i + 1) * (hit.size > 3 ? 0.1 : 0.16), power: pw, skill: true, act }));
      me.atk = Math.max(me.atk, 0.6);
    } else if (s.kind === "line") {
      // na direção do alvo, mesmo que ele esteja longe demais; sem alvo, pra onde está olhando
      if (t && t.sim.state !== "dead" && cheb(me.x, me.z, t.x, t.z) <= VIEW) this.face(me, t.x, t.z);
      // reta até o alvo, em qualquer ângulo: nas oito direções certinhas, quem estava um pouco de lado nunca era pego
      const a = Math.round(me.facing / (Math.PI / 4)) * (Math.PI / 4), mira = !!t && t.sim.state !== "dead" && cheb(me.x, me.z, t.x, t.z) <= VIEW, L = mira ? cheb(me.x, me.z, t!.x, t!.z) || 1 : 1, dx = mira ? (t!.x - me.x) / L : Math.round(Math.sin(a)), dz = mira ? (t!.z - me.z) / L : Math.round(Math.cos(a));
      for (let i = 1; i <= s.range!; i++) { const x = me.x + Math.round(dx * i), z = me.z + Math.round(dz * i); if (this.map.blocked(x, z)) break; tiles.push([x, z]); }
      const lados = this.lados(tiles, dx, dz), pegos = new Set<Mob>();
      // Sol a Pino: o raio sai pra todos os lados
      const pino = id === "raio-sol" ? this.buff("sol-a-pino") : undefined;
      if (pino) {
        this.buffs = this.buffs.filter((b) => b !== pino);
        for (const m of this.alvos) if (m.sim.state !== "dead" && cheb(m.x, m.z, me.x, me.z) <= 4 && this.sees(me.x, me.z, m.x, m.z)) this.pendingHit.push({ mob: m, t: 0.22 + cheb(m.x, m.z, me.x, me.z) * 0.03, power: pw * (1 + pino.v / 100), skill: true, act });
        this.events.push({ k: "pulso", id: "sol-a-pino", x: me.x, z: me.z, r: 4 });
      }
      if ((s.pace ?? 0) >= 0.1) this.esferas.push({ tiles, i: 0, t: 0.18, pace: s.pace!, power: pw, o: { skill: true, act }, vistos: new Set() });
      else [...tiles.map(([x, z], i): [number, number, number] => [x, z, i]), ...lados].forEach(([x, z, i]) => {
        const m = this.mobAt(x, z);
        if (!m || pegos.has(m) || (pino && cheb(m.x, m.z, me.x, me.z) <= 4)) return;
        pegos.add(m);
        this.pendingHit.push({ mob: m, t: 0.18 + i * (s.pace ?? 0.05), power: pw, skill: true, act });
        if (s.hits === 2) this.pendingHit.push({ mob: m, t: 0.18 + (tiles.length * 2 - i) * 0.07 + 0.1, power: pw, act }); // e na volta
      });
      me.atk = Math.max(me.atk, 0.6);
    } else if (s.kind === "cone") {
      if (t && t.sim.state !== "dead" && cheb(me.x, me.z, t.x, t.z) <= VIEW) this.face(me, t.x, t.z);
      const a = Math.round(me.facing / (Math.PI / 4)) * (Math.PI / 4), dx = Math.round(Math.sin(a)), dz = Math.round(Math.cos(a));
      for (const [i, j] of fan(dx, dz)) {
        const x = me.x + i, z = me.z + j;
        if (this.map.blocked(x, z) || !this.sees(me.x, me.z, x, z)) continue;
        tiles.push([x, z]);
        const m = this.mobAt(x, z);
        if (m) this.pendingHit.push({ mob: m, t: 0.16 + cheb(x, z, me.x, me.z) * 0.07, power: pw, slow: s.slow, final: s.final, act: s.cls === "ladino" ? { done: false } : act });
      }
      me.atk = Math.max(me.atk, 0.6);
    } else if (s.kind === "plow") {
      const go = this.plow(s.range!, t);
      if (!go) return warn("Não tem espaço pra correr.");
      tiles.push(...go.tiles);
      for (const m of go.hit) this.pendingHit.push({ mob: m, t: go.dur, power: pw, skill: true, stun: s.stun, act });
      me.atk = Math.max(me.atk, 0.6);
    } else if (s.kind === "arc") {
      if (t && t.sim.state !== "dead" && cheb(me.x, me.z, t.x, t.z) <= VIEW) this.face(me, t.x, t.z);
      for (const k of [-1, 0, 1]) {
        const a = Math.round(me.facing / (Math.PI / 4) + k) * (Math.PI / 4), x = me.x + Math.round(Math.sin(a)), z = me.z + Math.round(Math.cos(a)), m = this.mobAt(x, z);
        tiles.push([x, z]);
        if (m) this.pendingHit.push({ mob: m, t: 0.22 + k * 0.04, power: pw, skill: true, suga: s.suga ? v / 100 : undefined, act });
      }
      me.atk = Math.max(me.atk, 0.6);
    } else if (s.kind === "back" || s.kind === "blink") {
      const [dx, dz] = this.away(s.kind === "blink");
      let to: [number, number] | null = s.kind === "blink" && !lugar ? this.some(me.x + dx * s.range!, me.z + dz * s.range!, s.range!) : null;
      if (s.kind === "back") for (let i = 1; i <= s.range! + ATRAS && (i <= s.range! || !to); i++) {
        const x = me.x + dx * i, z = me.z + dz * i;
        if (this.map.blocked(x, z) || this.map.portal?.(x, z)) break;
        if (this.free(x, z)) to = [x, z];
      }
      if (lugar) to = [lugar.x, lugar.z]; // Passo Arcano: aparece onde você apontou
      if (!to) return warn("Não tem espaço pra isso.");
      tiles.push([me.x, me.z], to);
      if (s.slow) for (const m of this.alvos) if (m.angry && cheb(m.x, m.z, me.x, me.z) <= 1) m.slowT = Math.max(m.slowT, s.slow);
      // Recuo com Leque: as flechas saem de onde você estava, em quem ficou na frente
      if (s.power) {
        const l = this.alvos.filter((m) => m.sim.state !== "dead" && !m.sim.hide && !m.under && cheb(m.x, m.z, me.x, me.z) <= s.range! && (m.x - me.x) * dx + (m.z - me.z) * dz <= 0 && this.sees(me.x, me.z, m.x, m.z));
        for (const m of l) this.pendingHit.push({ mob: m, t: 0.2 + cheb(m.x, m.z, me.x, me.z) * 0.04, power: pw, skill: true, area: true, n: l.length, tint: s.color, act });
      }
      const look = me.facing;
      if (id === "mao-estendida") this.heal(v / 100);
      this.slide(me, ...to, s.kind === "blink" ? 0.06 : 0.3);
      this.stop();
      if (t) this.face(me, t.x, t.z);
      else me.facing = look;
    } else if (s.kind === "trap" || s.kind === "totem") {
      let x = me.x, z = me.z;
      if (s.kind === "totem") {
        const c = DIRS.map(([a, b]): [number, number] => [me.x + a, me.z + b]).filter(([a, b]) => !this.map.blocked(a, b) && !this.mobAt(a, b)).sort((a, b) => (t ? cheb(...a, t.x, t.z) - cheb(...b, t.x, t.z) : 0) || a[1] - b[1])[0]; // de preferência atrás, pra não tapar ninguém
        if (c) [x, z] = c;
      }
      this.props = this.props.filter((q) => q.kind !== id); // uma de cada vez
      this.props.push({ id: this.propId++, kind: id as "espinhos", x, z, t: s.dur!, age: 0, tick: 0.4, power: s.power ? pw : v, root: s.root ?? 0 });
      tiles.push([x, z]);
      if (id === "historia-pescador") {
        // quem estava atrás de você corre pra cópia
        const q = this.props[this.props.length - 1];
        q.t = v;
        for (const m of this.mobs) if (m.angry && m.sim.state !== "dead" && !(m.tauntT > 0) && cheb(m.x, m.z, x, z) <= 8) {
          m.lureT = v * (m.sim.tpl.boss ? 0.5 : 1);
          m.engodo = [x, z];
          m.path = this.path(m.x, m.z, x, z, 1, 260);
          if (this.target === m) this.target = null;
        }
      }
    } else if (s.kind === "shout") {
      for (const m of this.alvos) if (m.sim.state !== "dead" && cheb(m.x, m.z, me.x, me.z) <= s.range!) {
        if (id === "chamado") (!(m.dullT > 0) || m.dullV <= v) && ([m.dullT, m.dullV] = [s.dur!, v]), this.chamaPraSi(m, s.dur!);
        else PRAGA[id] ? PRAGA[id](m, v, s.dur!, m.sim.tpl.boss ? 0.5 : 1, this) : ([m.weakT, m.weakV] = [s.dur!, v]);
        this.anger(m);
      }
      if (id === "abrir-guarda") this.firma(s.dur!, 0.25);
      if (id === "peso-ar") (this.buffs = this.buffs.filter((b) => b.id !== id)), this.buffs.push({ id, name: s.name, t: v, max: v, v: 0 }); // e o ar continua pesado em volta de quem usou
      for (let i = -s.range!; i <= s.range!; i++) for (let j = -s.range!; j <= s.range!; j++) if (i || j) tiles.push([me.x + i, me.z + j]);
    } else if (s.kind === "ring") {
      const R = s.range ?? 1;
      for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) if (i || j) tiles.push([me.x + i, me.z + j]);
      for (const m of this.alvos) if (m.sim.state !== "dead" && cheb(m.x, m.z, me.x, me.z) <= R) this.pendingHit.push({ mob: m, t: s.delay ?? (s.slow ? 0.32 : 0.2), power: pw, skill: true, stun: id === "abalo" && cheia ? 1 : s.stun, slow: s.slow, root: s.root, dull: id === "clarao" || id === "rugido" || id === "rufo" ? [s.dur!, v] : undefined, push: s.push, final: s.final, gasta: s.gasta, act, ...(acorde?.sangra && { dot: [pw * acorde.sangra, 5] as [number, number], tint: s.color }), ...(acorde?.dull && { dull: [5, acorde.dull] as [number, number] }) });
      if (acorde?.eco) for (const h of this.pendingHit.filter((h) => h.act === act)) this.pendingHit.push({ ...h, t: h.t + 0.3, power: h.power * acorde.eco, act: { done: true }, eco: true });
      // o gelo fica: cada um toma o pisão uma vez só. Quem já levou o golpe tem um segundo pra sair de cima (`pisa`: a partir de quando vale)
      if (id === "nova") this.zoneFx.push({ id, x: me.x, z: me.z, t: s.dur!, tick: 0.35, power: pw * 0.5, r: R, slow: 1.5, pisa: new Map(this.pendingHit.filter((h) => h.act === act).map((h) => [h.mob, s.dur! - 1.3])) });
      if (s.pulsa) this.zoneFx.push({ id, x: me.x, z: me.z, t: (s.delay ?? 0.2) + s.pulsa.n * s.pulsa.cada + 0.06, tick: (s.delay ?? 0.2) + s.pulsa.cada, power: pw * (s.pulsa.power / s.power!), r: R, slow: s.pulsa.slow ?? 0, act: { done: true }, pulsa: s.pulsa });
      if (id === "lamina-cravada") for (const m of this.alvos) if (m.sim.state !== "dead" && !m.sim.hide && cheb(m.x, m.z, me.x, me.z) <= R) this.anger(m), this.chamaPraSi(m, s.dur!);
      if (id === "anel-sol") { this.heal(v / 100); for (const a of this.aliados) if (a.grupo() && !a.vida().caido && cheb(a.w.x, a.w.z, me.x, me.z) <= R) a.cura((v / 100) * (CURA_ALIADO.clerigo ?? 1)), this.events.push({ k: "apoio", id, em: a.id }); }
      if (id === "giro") (this.buffs = this.buffs.filter((b) => b.id !== id && b.id !== "redemoinho")), this.buffs.push({ id, name: s.name, t: s.dur! - 0.2, max: s.dur!, v: 0, pw }), (this.pulsoT = 0.7);
    } else if (s.kind === "ground") {
      const R = s.r ?? 1;
      for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) tiles.push([me.x + dx, me.z + dz]);
      this.zoneFx.push({ id, v, x: me.x, z: me.z, t: s.dur!, tick: 0.2, power: pw, r: R, slow: 0, cura: CURA_CHAO.has(id) ? v : undefined });
    } else if (s.kind === "heal") {
      const a = this.quemCura();
      tiles.push(a ? [a.w.x, a.w.z] : [me.x, me.z]);
      a ? this.curaAmigo(a, v / 100, id) : this.heal(v / 100);
      const fica = this.ch.dom("luz-fica"), canto = this.ch.dom("cantico");
      if (fica) this.fica.push({ a, f: ((v / 100) * fica) / 100 / 4, n: 4, t: 1 });
      if (canto) this.conta("cantico", canto, 6);
    } else {
      tiles.push([me.x, me.z]);
      this.buffs = this.buffs.filter((b) => b.id !== id);
      this.apoia(id, v, s.dur!);
      if (IGUAL_PRA_TODOS.has(id)) this.apoios.recebe(monta(id, v, s.dur!, "")); // quem usa entra na mesma conta de quem recebe
      const guarda = id === "anjo" ? this.quemCura() : null;
      if (guarda) guarda.recebe({ id, de: this.ch.d.name, t: s.dur!, max: s.dur!, da: { vida: 0 } }), this.events.push({ k: "apoio", id, em: guarda.id }), guarda.anjo(v / 100);
      else if (!IGUAL_PRA_TODOS.has(id)) this.buffs.push({ id, name: s.name, t: s.dur! + (s.hot ? 0.05 : 0), max: s.dur!, v, tick: s.hot && 1, pw: s.power ? pw : undefined, pool: id === "manto" || id === "veu" ? Math.round((this.ch.stats.hpMax * v) / 100) : undefined });
      if (id === "lavar") this.lava(v);
      if (id === "redemoinho" || id === "rajada" || id === "brasa") this.pulsoT = id === "brasa" ? 0.4 : 0.2;
      if (id === "compasso") this.passos4 = 0;
      if (PULSOS[id]) this.buff(id)!.pt = id === "falcao" ? 0.7 : 0.25;
      if (id === "espiritos") this.famT = 0.6;
      if (id === "vela") this.velaT = 3;
      if (id === "pausa") { const b = this.buff("pausa")!; b.t = b.max = v; }
      if (id === "bis") for (const k of Object.keys(this.cds)) if (k !== "bis" && !k.startsWith("pocao-")) this.cds[k] *= 1 - Math.min(90, v) / 100;
      if (id === "pele-urso") this.bear(v);
      if (SOME.has(id)) {
        if (this.A.varios) this.A.esquece(this);
        else for (const m of this.mobs) (m.angry = false), (m.path = []);
        this.combatT = 0;
        // fumaça é pra fugir: larga o alvo e a batida que ia sair, senão a própria mão entregava onde ele está
        if (id === "cortina") (this.target = null), (this.pendingHit = this.pendingHit.filter((h) => !h.auto));
      }
    }
    const elem = ELEMENTO[id], meus = this.pendingHit.slice(had[0]);
    if (meus.length && s.kind !== "back") { const k = this.naCorrida(); if (k < 1) for (const h of meus) h.power *= k; }
    // golpe em área que erra ainda pega de raspão (hitMob)
    if (EM_AREA.has(s.kind) || s.bounce) for (const h of meus) h.n = new Set(meus.filter((q) => q.act === act).map((q) => q.mob)).size;
    if (EM_AREA.has(s.kind)) {
      for (const h of meus) h.area = true;
      for (const b of [...this.blasts.slice(had[1]), ...this.esferas.slice(had[3])]) b.o.area = true;
    }
    // outro ataque interrompe o giro e a rajada
    if (s.power && s.kind !== "buff") this.buffs = this.buffs.filter((b) => (b.id !== "giro" || id === "giro") && b.id !== "redemoinho" && b.id !== "rajada" && !PULSOS[b.id]?.gira);
    else if (PULSOS[id]?.gira) this.buffs = this.buffs.filter((b) => b.id === id || (b.id !== "giro" && b.id !== "redemoinho" && b.id !== "rajada" && !PULSOS[b.id]?.gira));
    if (elem) {
      for (const h of meus) h.elem = elem;
      for (const b of this.blasts.slice(had[1])) b.o.elem = elem;
      for (const b of this.esferas.slice(had[3])) b.o.elem = elem;
      for (const z of this.zoneFx.slice(had[2])) z.elem = elem;
    }
    const prisma = elem ? this.buff("prisma") : undefined;
    if (prisma && (meus.length || this.blasts.length > had[1] || this.esferas.length > had[3])) {
      this.buffs = this.buffs.filter((b) => b !== prisma);
      for (const h of meus) h.prisma = true;
      for (const b of [...this.blasts.slice(had[1]), ...this.esferas.slice(had[3])]) b.o.prisma = true;
      this.events.push({ k: "pulso", id: "prisma", x: me.x, z: me.z, mob: t ?? undefined });
    }
    if (this.ch.d.cls === "cacador") for (const z of this.zoneFx.slice(had[2])) z.act = act; // a chuva também firma a mira, e a gasta
    if (cheia) this.events.push({ k: "mec", id: "impeto" });
    this.mec.queima(id, ...(s.kind === "heal" && tiles[0] ? tiles[0] : ([me.x, me.z] as [number, number])));
    // Eco: tudo de novo, um instante depois
    const eco = s.power && id !== "eco" ? this.buff("eco") : undefined, novas = this.blasts.slice(had[1]), bolas = this.esferas.slice(had[3]);
    if (eco && (meus.length || novas.length || bolas.length)) {
      this.buffs = this.buffs.filter((b) => b !== eco);
      for (const h of meus) this.pendingHit.push({ ...h, t: h.t + 0.45, power: h.power * (eco.v / 100), act: { done: true } });
      for (const b of novas) this.blasts.push({ ...b, t: b.t + 0.5, power: b.power * (eco.v / 100), o: { ...b.o, act: { done: true } } });
      for (const b of bolas) this.esferas.push({ ...b, t: b.t + 0.45, power: b.power * (eco.v / 100), o: { ...b.o, act: { done: true } }, vistos: new Set() });
      this.events.push({ k: "pulso", id: "eco", x: me.x, z: me.z, mob: t ?? undefined });
    }
    if (aimed) {
      for (const h of this.pendingHit.slice(had[0])) h.crit = aimed.v;
      for (const b of this.blasts.slice(had[1])) b.o.crit = aimed.v;
      this.buffs = this.buffs.filter((b) => b !== aimed);
    }
    if (gasto) {
      if (gasto.brecha === BRECHAS && this.ch.passive("mao-ligeira")) for (let i = 0; i < 3; i++) this.teach("mao-ligeira", gasto);
      const dose = this.buff("dose-certa");
      if (dose) (this.buffs = this.buffs.filter((b) => b !== dose)), (gasto.brechaT = FECHA), this.events.push({ k: "pulso", id: "dose-certa", x: gasto.x, z: gasto.z, mob: gasto });
      else gasto.brecha = 0;
    }
    if (id === "colheita" && t) t.dots = [];
    this.stopChan();
    this.ch.spendMp(paga), this.mec.usou(id, fuga);
    if (id === "estouro-furia") this.mec.n = 0;
    if (jeito === "defensiva") (this.buffs = this.buffs.filter((b) => b.id !== id)), this.buffs.push({ id, name: s.name, t: LEVA2.ferro.dura, max: LEVA2.ferro.dura, v: 0, pool: Math.round(this.ch.stats.hpMax * LEVA2.ferro.escudo * barra) });
    if (id === "luz-purificada") (this.buffs = this.buffs.filter((b) => b.id !== id)), this.buffs.push({ id, name: s.name, t: s.dur!, max: s.dur!, v });
    if (acorde) {
      if (acorde.recarga) for (const k of Object.keys(this.cds)) if (!k.startsWith("pocao-")) this.cds[k] = Math.max(0.1, this.cds[k] - acorde.recarga);
      this.buffs = this.buffs.filter((b) => SKILL[b.id]?.kind !== "song"), this.events.push({ k: "silencio" });
      for (const k of classSkills(this.ch.d.cls)) if (k.kind === "song" && this.ch.skillLv(k.id)) this.cds[k.id] = Math.max(this.cds[k.id] ?? 0, LEVA2.silencio);
    }
    if (gumes) (this.ch.d.hp = Math.max(1, Math.round(this.ch.d.hp - this.ch.stats.hpMax * 0.03))), this.events.push({ k: "pulso", id: "dois-gumes", x: me.x, z: me.z });
    if (solta) (this.buffs = this.buffs.filter((b) => b !== solta)), this.events.push({ k: "pulso", id: "corda-solta", x: me.x, z: me.z });
    else this.cds[id] = skillCd(s, n) * (nota?.cd ?? 1);
    if (MESMA_RECARGA[id]) this.cds[MESMA_RECARGA[id]] = Math.max(this.cds[MESMA_RECARGA[id]] ?? 0, this.cds[id] ?? 0);
    if (id === "rufo") for (const b of this.buffs) if (SKILL[b.id]?.kind === "song" && b.max <= ECO) (b.t += RUFO_ECO), (b.max = ECO); // a canção que saiu ecoa mais
    if (!s.free) this.gcd = GCD;
    if (s.kind === "ring") this.finca = 0.55;
    if (s.kind === "blink") delete this.st.root;
    this.donsAoUsar(id, s, elem);
    B.onCast(this, id);
    if (s.power && !fuga) this.combatT = 6, (this.contra = true);
    this.events.push({ k: "spell", id, tiles, at: livre ? [lugar!.x, lugar!.z] : undefined, al: (this.blasts.slice(had[1])[0]?.mob ?? (livre ? null : t))?.id });
  }
  // ---------------------------------------------------------------- as brechas do Ladino
  // desprevenido: de costas, atordoado, ainda se virando, ou nem viu você
  desprevenido(m: Mob) {
    if (m.gente && (this.escondido || this.time < this.sombra)) return true; // gente está sempre atenta: "não viu você" é quem apanha de quem saiu das sombras
    if (!m.angry || m.stun > 0 || (m.costasT ?? 0) > 0 || this.buff("hora-certa")) return true;
    const a = Math.atan2(this.me.x - m.x, this.me.z - m.z) - m.facing;
    return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 1.7;
  }
  // Lâminas Inquietas: a primeira vez guarda as brechas do último alvo; a segunda crava no de agora as que sobraram
  private ultBr: { m: Mob; t: number } | null = null;
  guardadas() { const b = this.buff("laminas-inquietas"); return b ? Math.ceil(b.t / b.v - 0.001) : 0; }
  private laminas(s: Skill, n: number, v: number, paga: number, t: Mob | null, warn: (q: string) => void) {
    const me = this.me, id = s.id, tem = this.guardadas();
    if (tem) {
      if (!t || t.sim.state === "dead") this.nextTarget(), (t = this.target);
      if (!t) return warn("Marque um alvo primeiro.");
      if (cheb(me.x, me.z, t.x, t.z) > s.range! || !this.sees(me.x, me.z, t.x, t.z)) return warn("O alvo está longe demais.");
      this.buffs = this.buffs.filter((b) => b.id !== id), (this.cds[id] = skillCd(s, n));
      this.face(me, t.x, t.z), this.abre(t, tem), (this.ultBr = { m: t, t: this.time });
      if (!t.gente) this.anger(t);
      this.combatT = 6;
      return void this.events.push({ k: "pulso", id, x: t.x, z: t.z, mob: t, n: tem });
    }
    const u = this.ultBr, k = u && this.time - u.t < 8 ? u.m.brecha ?? 0 : 0;
    if (!k) return warn("O seu último alvo não tem brecha aberta.");
    (u!.m.brecha = 0), this.ch.spendMp(paga);
    this.buffs.push({ id, name: s.name, t: k * v, max: k * v, v });
    this.events.push({ k: "spell", id, tiles: [[me.x, me.z]] });
  }
  abre(m: Mob, n: number) {
    m.brecha = Math.min(BRECHAS, (m.brecha ?? 0) + n);
    m.brechaT = FECHA;
  }
  // ---------------------------------------------------------------- as canções do Bardo
  private contra = false; // Contratempo: usou uma habilidade e ainda não bateu
  private songT = 0;
  private apoioT = 0;
  // a que está tocando agora (a que ficou ecoando não conta)
  get cancao() {
    return this.buffs.find((b) => SKILL[b.id]?.kind === "song" && b.max > ECO)?.id ?? null;
  }
  private song(s: Skill, n: number, warn: (t: string) => void) {
    const now = this.cancao, some = (id: string) => { const b = this.buff(id); if (b) b.t = b.max = ECO; };
    if (now === s.id) return some(s.id), void this.events.push({ k: "silencio" }); // tocar de novo é parar de tocar
    const mp = skillMp(s, n);
    if (this.ch.d.mp < mp && !this.bebeMana(mp)) return warn(this.semMana());
    this.ch.spendMp(mp);
    if (now) some(now);
    this.buffs = this.buffs.filter((b) => b.id !== s.id);
    const v = skillVal(s, n) * this.will * (this.ch.passive("ouvido") ? 1 + skillVal(SKILL.ouvido, this.ch.trainLv("ouvido")) / 100 : 1);
    this.buffs.push({ id: s.id, name: s.name, t: SEMPRE, max: SEMPRE, v });
    this.gcd = 0.4; // trocar de canção quase não quebra o ritmo
    for (const k of classSkills(this.ch.d.cls)) if (k.kind === "song" && this.ch.skillLv(k.id)) this.cds[k.id] = s.cd; // dá tempo do eco acabar
    this.stopChan();
    this.events.push({ k: "spell", id: s.id, tiles: [[this.me.x, this.me.z]] });
  }
  // ---------------------------------------------------------------- passivas de caminho na luta (data/talentos.ts)
  private fica: { a: Aliado | null; f: number; n: number; t: number }[] = []; // Luz que Fica
  private seq: string[] = []; // Três Elementos
  private mesmo: { m: Mob; n: number } | null = null; // Cadência
  // passiva que vai juntando: mora na fileira dos reforços, com a conta à vista
  private conta(id: string, v: number, dura: number) { const b = this.buff(id); b ? ((b.n = Math.min(5, (b.n ?? 1) + 1)), (b.t = dura), (b.v = v)) : this.buffs.push({ id, name: DOM[id].name, t: dura, max: dura, v, n: 1 }); }
  private larga1(id: string) { this.buffs = this.buffs.filter((b) => b.id !== id); }
  private soma(id: string) { const b = this.buff(id); return b ? (b.v * (b.n ?? 1)) / 100 : 0; }
  // o que se gasta ao usar uma habilidade de ataque
  private donsNoGolpe(id: string) {
    if (!this.ch.d.dons) return 1;
    let k = 1;
    if (this.buff("cicatrizes")) (k *= 1 + this.soma("cicatrizes")), this.larga1("cicatrizes");
    if (ELEMENTO[id] && this.buff("tres-elementos")) (k *= 1 + this.val("tres-elementos")), this.larga1("tres-elementos"), (this.seq = []);
    return k;
  }
  private donsNoAcerto(m: Mob, o: HitOpts) {
    if (!this.ch.d.dons) return 1;
    return (1 + this.soma("ritmo-batalha")) * (this.mesmo?.m === m ? 1 + this.soma("cadencia") : 1) * (m.sim.hp < m.sim.stats.hpMax / 2 && o.act ? 1 + this.ch.dom("sem-perdao") / 100 : 1);
  }
  private donsDepois(m: Mob, o: HitOpts, r: { dmg: number; crit: boolean }) {
    const d = (id: string) => this.ch.dom(id);
    if (o.sure) { if (this.ch.d.cls === "ladino" && d("antidoto")) this.leech += (r.dmg * d("antidoto")) / 100; return; }
    if (o.area && d("passo-gigante")) m.slowT = Math.max(m.slowT, d("passo-gigante"));
    if (r.crit && !o.auto && d("calor")) m.dots = [...m.dots.filter((q) => q.tint !== CALOR), { t: 4.2, tick: 1, power: d("calor") / 400, tint: CALOR }];
    if (!o.act || o.act.done) return;
    if (d("ritmo-batalha")) this.conta("ritmo-batalha", d("ritmo-batalha"), 4);
    if (d("cadencia")) { if (this.mesmo?.m !== m) this.larga1("cadencia"); this.mesmo = { m, n: 0 }; this.conta("cadencia", d("cadencia"), 6); }
    if (d("ferida-aberta")) for (const q of m.dots) q.t = Math.max(q.t, Math.min(8, q.t + d("ferida-aberta")));
  }
  private donsSegura() {
    const d = (id: string) => this.ch.dom(id), c = d("cercado");
    return (c ? 1 - (c * Math.min(5, this.alvos.filter((m) => m.angry && m.sim.state !== "dead" && cheb(m.x, m.z, this.me.x, this.me.z) <= 2).length)) / 100 : 1) * (this.cancao ? 1 - d("corpo-fechado") / 100 : 1);
  }
  private donsAoUsar(id: string, s: (typeof SKILL)[string], elem?: Elemento) {
    if (!this.ch.d.dons) return;
    const d = (k: string) => this.ch.dom(k), anda = (k: string) => { this.larga1(k); this.buffs.push({ id: k, name: DOM[k].name, t: 3, max: 3, v: d(k) }); };
    if (d("pes-leves")) anda("pes-leves");
    if (d("vulto") && (s.kind === "flank" || SOME.has(id))) anda("vulto");
    if (elem && elem !== "arcano" && d("tres-elementos") && !this.buff("tres-elementos")) { this.seq = [...this.seq.filter((e) => e !== elem), elem]; if (this.seq.length >= 3) (this.seq = []), this.buffs.push({ id: "tres-elementos", name: DOM["tres-elementos"].name, t: 12, max: 12, v: d("tres-elementos") }); }
  }
  private donsNoAbate(m: Mob) {
    const d = (k: string) => this.ch.dom(k), volta = d("sem-descanso"), passo = d("embalo-sombra"), viva = d("viva"), praga = d("verso-praga");
    if (volta) for (const k of Object.keys(this.cds)) if (!k.startsWith("pocao-")) this.cds[k] = Math.max(0, this.cds[k] - volta);
    if (passo && this.cds["passo-costas"]) this.cds["passo-costas"] *= 1 - passo / 100;
    if (viva) for (const b of this.buffs) if (b.max < 1e5 && SKILL[b.id]) b.t = Math.min(b.max, b.t + viva);
    const q = praga && m.dots.find((q) => q.tint === SKILL.satira.color), perto = q && this.alvos.filter((o) => o !== m && o.sim.state !== "dead" && !o.under && (o.angry || o.group === m.group) && cheb(o.x, o.z, m.x, m.z) <= 5).sort((a, b) => cheb(a.x, a.z, m.x, m.z) - cheb(b.x, b.z, m.x, m.z))[0];
    if (q && perto) perto.dots = [...perto.dots.filter((k) => k.tint !== q.tint), { ...q, t: (SKILL.satira.dur! * praga) / 100 + 0.2, tick: 1 }], this.anger(perto), this.events.push({ k: "pulso", id: "verso-praga", x: m.x, z: m.z, mob: perto });
  }
  // acordou: quem dormia com a Canção de Ninar levou um golpe
  private acorda(m: Mob) { (m.sono = undefined), m.gente ? delete m.gente.st.stun : (m.stun = 0); }
  // o quadrado livre mais atrás dele
  private costasDe(q: Mob): [number, number] | undefined {
    const me = this.me, s0 = Math.sin(q.facing), c0 = Math.cos(q.facing), k = ([x, z]: [number, number]) => ((x - q.x) * s0 + (z - q.z) * c0) / Math.hypot(x - q.x, z - q.z);
    return DIRS.map(([a, b]): [number, number] => [q.x + a, q.z + b]).filter(([x, z]) => (this.free(x, z) || (x === me.x && z === me.z)) && this.sees(x, z, q.x, q.z)).sort((a, b) => k(a) - k(b))[0];
  }
  // os reforços que ferem em volta enquanto duram (PULSOS). Devolve se algum deles ocupa a arma
  private pulsa(dt: number, q: Mob | null): boolean {
    for (const c of [...this.fica]) if ((c.t -= dt) <= 0) { (c.t = 1), c.a ? c.a.vida().caido || c.a.cura(c.f * (CURA_ALIADO.clerigo ?? 1)) : this.heal(c.f, true); if (--c.n <= 0) this.fica.splice(this.fica.indexOf(c), 1); }
    let gira = false;
    const me = this.me, vivos = (r: number) => this.alvos.filter((o) => o.sim.state !== "dead" && !o.sim.hide && !o.under && cheb(o.x, o.z, me.x, me.z) <= r);
    for (const b of this.buffs) {
      const P = PULSOS[b.id];
      if (!P) continue;
      gira ||= !!P.gira;
      if ((b.pt = (b.pt ?? 0) - dt) > 0) continue;
      b.pt = P.cada;
      const bom = q && q.sim.state !== "dead" && cheb(q.x, q.z, me.x, me.z) <= P.r && this.sees(me.x, me.z, q.x, q.z);
      if (P.mergulha) { if (bom && this.combatT > 0) this.events.push({ k: "pulso", id: b.id, x: q!.x, z: q!.z, mob: q! }), this.pendingHit.push({ mob: q!, t: 0.3, power: b.v / 100, skill: true }); continue; }
      if (P.leque && bom && me.t >= 0.5) this.face(me, q!.x, q!.z);
      const a = me.facing, l = vivos(P.r).filter((o) => !P.leque || (this.sees(me.x, me.z, o.x, o.z) && Math.cos(Math.atan2(o.x - me.x, o.z - me.z) - a) > 0.78));
      this.events.push({ k: "pulso", id: b.id, x: me.x, z: me.z, r: P.r });
      if (P.puxa) for (const o of vivos(P.r + 1)) if (!o.gente && !o.sim.tpl.boss && !o.sim.tpl.t?.still && o.angry && cheb(o.x, o.z, me.x, me.z) === P.r + 1) { const x = o.x - Math.sign(o.x - me.x), z = o.z - Math.sign(o.z - me.z); if (this.free(x, z) && this.open(o.x, o.z, Math.sign(x - o.x), Math.sign(z - o.z))) this.slide(o, x, z, 0.22), (o.path = []); }
      const corre = P.leque && l.length ? this.naCorrida() : 1;
      for (const o of l) this.pendingHit.push({ mob: o, t: P.leque ? 0.1 + cheb(o.x, o.z, me.x, me.z) * 0.04 : 0.1, power: b.pw! * corre, skill: true, area: !o.gente, n: l.length, act: { done: true, id: b.id } });
      if (l.length) this.combatT = 6;
    }
    return gira;
  }
  // habilidades que mexem com a cabeça do alvo
  private curse(q: Mob, s: (typeof SKILL)[string], v: number) {
    const half = q.sim.tpl.boss ? 0.5 : 1;
    if (s.fx === "atrai") {
      // vai ver o que foi, uns passos pra lá
      const dx = Math.sign(q.x - this.me.x), dz = Math.sign(q.z - this.me.z);
      this.anger(q);
      q.lureT = v * half;
      q.engodo = undefined;
      q.tauntT = 0;
      q.path = this.path(q.x, q.z, q.x + dx * 5, q.z + dz * 5, 0, 220);
      if (this.target === q) this.target = null;
      this.events.push({ k: "cry", id: q.id, text: "Hã?" });
      return;
    }
    if (s.fx === "provoca") {
      q.tauntT = s.unit === "s" ? v : s.dur!;
      this.provoca(q, "", q.tauntT);
      if (s.unit === "s") this.firma(v, 0.15); // Provocar e Palavra Dura
      q.lureT = q.away = 0;
      q.repath = 0;
      if (q.flee) q.flee = 0;
      if (s.unit !== "s") [q.markT, q.markV] = [s.dur!, v];
      this.events.push({ k: "cry", id: q.id, text: "Provocado!" });
    } else if (s.fx === "cala") {
      q.muteT = v * half;
      q.next = undefined;
      this.events.push({ k: "cry", id: q.id, text: "Calado" });
    } else if (s.fx === "corta") {
      this.interrupt(q);
      q.stun = Math.max(q.stun, v * half);
    } else [q.markT, q.markV] = [s.dur!, v];
    this.anger(q);
  }
  // o golpe que ele preparava não sai mais
  interrupt(m: Mob) {
    if (m.gente) return m.gente.stopChan();
    if (!this.marks.some((q) => q.mob === m)) return;
    this.marks = this.marks.filter((q) => q.mob !== m);
    m.hold = 0;
    m.next = undefined;
    this.events.push({ k: "unmark", id: m.id });
  }
  // Arranque: em linha reta, quem estiver na frente vai junto. Chefe e quem está debaixo da terra seguram a corrida.
  private plow(range: number, t: Mob | null) {
    const me = this.me;
    if (t && t.sim.state !== "dead" && cheb(me.x, me.z, t.x, t.z) <= range + 2) this.face(me, t.x, t.z);
    const a = Math.round(me.facing / (Math.PI / 4)) * (Math.PI / 4), dx = Math.round(Math.sin(a)), dz = Math.round(Math.cos(a));
    const load: Mob[] = [], hit: Mob[] = [], tiles: [number, number][] = [[me.x, me.z]];
    let x = me.x, z = me.z, n = 0;
    while (n < range) {
      const k = load.length, fx = x + dx * (k + 1), fz = z + dz * (k + 1);
      if (this.map.blocked(fx, fz) || this.npcAt(fx, fz) || this.map.portal?.(fx, fz) || !this.open(fx - dx, fz - dz, dx, dz)) break;
      const m = this.mobAt(fx, fz);
      if (m) {
        if (m.sim.tpl.boss || m.sim.tpl.t?.still || m.under || k >= 6) {
          hit.push(m);
          break;
        }
        load.push(m);
        continue;
      }
      (x += dx), (z += dz), n++;
      tiles.push([x, z]);
    }
    // alvo fora das oito direções certinhas: passou raspando nele, pegou
    if (t && t.sim.state !== "dead" && !load.includes(t) && !hit.includes(t) && tiles.some(([a, b]) => cheb(a, b, t.x, t.z) <= 1)) hit.push(t);
    // e quem estava de um lado ou do outro do caminho também apanha, sem ser levado junto
    for (const [a, b] of this.lados(tiles.slice(1), dx, dz)) { const m = this.mobAt(a, b); if (m && !load.includes(m) && !hit.includes(m)) hit.push(m); }
    if (!n && !load.length && !hit.length) return null;
    const dur = 0.05 * n + 0.12;
    // o da ponta primeiro, pra ninguém pisar no quadrado do outro
    for (let i = load.length - 1; i >= 0; i--) if (n) (load[i].path = []), this.slide(load[i], x + dx * (i + 1), z + dz * (i + 1), dur);
    if (n) this.slide(me, x, z, dur);
    this.stop();
    return { tiles, dur, hit: [...load, ...hit] };
  }
  // Prender o Fôlego: gasta o efeito e devolve quanto a mais o crítico bate
  private aim(): number | undefined {
    const b = this.buff("folego-arq");
    if (b) this.buffs = this.buffs.filter((q) => q !== b);
    return b?.v;
  }
  // fora da vista de todo mundo (Sumiço da Caçadora, Cortina de Fumaça do Ladino)
  get escondido() {
    return this.ton?.id === "sombra" || this.buffs.some((b) => SOME.has(b.id));
  }
  // o golpe que sai das sombras gasta o efeito
  private sombra = 0; // até quando o golpe que saiu das sombras ainda está no ar
  private strike() {
    const v = [...SOME].reduce((k, id) => Math.max(k, this.buff(id) ? this.val(id) : 0), 0);
    const dela = this.buffs.some((b) => SOME.has(b.id));
    this.buffs = this.buffs.filter((b) => !SOME.has(b.id));
    if (this.ton?.id === "sombra") this.soltaTonico();
    if (dela) this.sombra = this.time + 0.9; // o Tônico da Sombra esconde, mas o bote das sombras é só de quem treinou
    return v;
  }
  // Pele de Urso: mais vida máxima enquanto dura (a vida que veio junto não some de uma vez)
  private bear(v: number) {
    const k = this.ch.d.hp / this.ch.stats.hpMax;
    this.ch.hpPct = v;
    this.ch.recompute();
    if (v) this.ch.d.hp = Math.round(k * this.ch.stats.hpMax);
  }
  // pra que lado escapar: pra onde está andando (passo arcano) ou pra longe do alvo
  private away(walk: boolean): [number, number] {
    const m = this.me, t = this.target;
    if (walk && (m.dir[0] || m.dir[1])) return [...m.dir];
    if (walk && m.path.length) return [Math.sign(m.path[0][0] - m.x), Math.sign(m.path[0][1] - m.z)];
    if (t && t.sim.state !== "dead") {
      const a = Math.round(Math.atan2(m.x - t.x, m.z - t.z) / (Math.PI / 4)) * (Math.PI / 4);
      // encurralado de um lado: tenta os vizinhos
      const opts = [0, 1, -1, 2, -2].map((k): [number, number] => [Math.round(Math.sin(a + (k * Math.PI) / 4)), Math.round(Math.cos(a + (k * Math.PI) / 4))]);
      const room = ([x, z]: [number, number]) => { let n = 0; while (n < 3 && !this.map.blocked(m.x + x * (n + 1), m.z + z * (n + 1))) n++; return n; };
      return opts.sort((p, q) => Math.min(3, room(q)) - Math.min(3, room(p)))[0];
    }
    const a = Math.round(m.facing / (Math.PI / 4)) * (Math.PI / 4), k = walk ? 1 : -1;
    return [Math.round(Math.sin(a)) * k, Math.round(Math.cos(a)) * k];
  }
  // Lavar a Alma: tira tudo que puseram em você, e por um tempo nada disso pega de novo
  private lava(seg: number) {
    const b = this.buff("lavar")!;
    b.t = b.max = seg;
    this.st = {};
    this.bleed = [];
    this.slowT = 0;
  }
  // Reviver (só o Clérigo), caído: quanto falta pra poder se levantar sozinho, ou −1 se não sabe. Levantar os outros tem a recarga da habilidade
  reviverEm() {
    return this.ch.skillLv("reviver") ? Math.max(0, REVIVE_SO - (Date.now() - (this.ch.d.reviveu ?? 0)) / 1000) : -1;
  }
  reviver(perda: number) {
    if (!this.me.dead || this.reviverEm() !== 0) return false;
    const v = Math.min(90, skillVal(SKILL.reviver, this.ch.skillLv("reviver")) * this.will);
    this.me.dead = false;
    this.ch.d.reviveu = Date.now();
    this.cds.reviver = skillCd(SKILL.reviver, this.ch.skillLv("reviver"));
    this.ch.d.xp += perda;
    this.ch.d.hp = Math.round((this.ch.stats.hpMax * v) / 100);
    if (!this.ch.impeto) this.ch.d.mp = Math.max(this.ch.d.mp, Math.round(this.ch.stats.mpMax * 0.3));
    this.buffs.push({ id: "veu", name: SKILL.veu.name, t: 6, max: 6, v: 0, pool: Math.round(this.ch.stats.hpMax * 0.25) }); // tempo de respirar
    this.moveTo(this.me.x, this.me.z);
    this.events.push({ k: "spell", id: "reviver", tiles: [[this.me.x, this.me.z]] });
    return true;
  }
  private ultimo: Mob | null = null; // último inimigo com quem trocou golpe: é ele que ensina as passivas de cura
  private velaT = 3;
  // cura que vem de outra pessoa: no Paladino com Fé no Escudo rende mais. Tanque se segura em quem cura, não em si mesmo (dono, 01/01/2027)
  curado(k: number) { this.heal(k * (this.ch.passive("fe") ? 1 + FE_AMIGO : 1)); }
  heal(k: number, small = false) {
    if (this.emGente) k *= PVP.cura;
    if (this.ch.passive("devocao")) k *= 1 + skillVal(SKILL.devocao, this.ch.trainLv("devocao")) / 100;
    if (!small && this.combatT > 0 && this.ultimo) for (const id of ["devocao", "transbordo"]) if (this.ch.passive(id)) for (let i = 0; i < 3; i++) this.teach(id, this.ultimo);
    if (!this.st.noheal && this.ch.passive("transbordo")) {
      const sobra = this.ch.d.hp + this.ch.stats.hpMax * k - this.ch.stats.hpMax, teto = this.ch.stats.hpMax * 0.1;
      if (sobra > 1 && this.combatT > 0) {
        const n = sobra * (skillVal(SKILL.transbordo, this.ch.trainLv("transbordo")) / 100), b = this.buff("veu");
        if (b) (b.pool = Math.max(b.pool ?? 0, Math.min(teto, (b.pool ?? 0) + n))), (b.t = Math.max(b.t, 4));
        else this.buffs.push({ id: "veu", name: SKILL.veu.name, t: 6, max: 6, v: 0, pool: Math.min(teto, n) });
      }
    }
    if (this.st.noheal) return void (!small && this.events.push({ k: "warn", text: "O sal na ferida não deixa curar." }));
    const n = Math.round(Math.min(this.ch.stats.hpMax - this.ch.d.hp, this.ch.stats.hpMax * k));
    this.ch.d.hp += n;
    if (n) this.odeiaCura("", n);
    if (n || !small) this.events.push({ k: "heal", n, small });
  }
  stopChan() {
    this.chan = null;
  }
  // leva alguém pra outro quadrado num deslize só (investida, empurrão)
  slide(w: Walker, x: number, z: number, dur: number): void {
    const g = (w as Mob).gente;
    if (g) return g.st.root ? undefined : void (g.stop(), g.slide(g.me, x, z, dur));
    this.levantaPe(w);
    w.fx = w.pos.x;
    w.fz = w.pos.z;
    w.x = x;
    w.z = z;
    this.poePe(w);
    w.t = 0;
    w.dur = dur;
  }
  // treina uma arma, o escudo ou uma passiva; cada monstro só ensina até certo ponto
  private teach(id: string, m: Mob, vale = 1) {
    if (m.gente) return; // treino é com monstro: duelo de brincadeira não ensina
    const cap = trainCap(m.sim.level), lv = this.ch.addTrain(id, cap, vale);
    if (lv) this.events.push({ k: "train", id, lv });
    else if (this.ch.trainLv(id) >= cap && cap < 100 && !this.taught.has(id + cap)) {
      this.taught.add(id + cap);
      this.events.push({ k: "log", text: `Monstros de nível ${m.sim.level} não ensinam mais nada sobre ${id === "escudo" || id === "aparar" || id === "fe" ? "defesa" : id === "contragolpe" ? "defesa" : id === ROUPA[this.ch.d.cls] ? "a sua roupa" : id === "purificar" ? "mortos-vivos" : "a sua arma"}. Procure um mais forte.`, color: "#ffb060" });
    }
  }

  // na masmorra de grupo e na briga com gente, poção tem recarga de verdade: senão ninguém cai nunca
  // as regras da masmorra de grupo valem pra este inimigo?
  private pesado(m: Mob) { return !m.gente && (this.A.isolada || !!m.sim.tpl.deGrupo); }
  // lutando com chefe de grupo fora da cópia
  private comChefe(grupo: boolean) { return this.combatT > 0 && this.A.chefes.some((m) => (!grupo || !!m.sim.tpl.deGrupo) && m.angry && m.sim.state !== "dead" && cheb(m.x, m.z, this.me.x, this.me.z) <= 16); }
  get comChefeDeGrupo() { return this.comChefe(true); }
  private esperaDaPocao(k: "pocao-vida" | "pocao-mana") { return !this.pocaoPesa && this.comChefe(false) ? (k === "pocao-vida" ? aj("g/pocao-chefe", POCAO_CHEFE_S) : MANA_CHEFE_S) : esperaPocao(k, this.pocaoPesa); }
  get pocaoPesa() { return this.A.isolada || this.emGente || this.comChefeDeGrupo; }
  potion(tplId: string) {
    if (this.me.dead || this.potCd > 0) return;
    const it = ITEM_TPL[tplId], warn = (text: string) => void this.events.push({ k: "warn", text });
    if (this.disputa && (it?.tonico || it?.comida || it?.petisco)) return warn("Na arena, comida e tônico não valem.");
    if (it?.tonico) return this.bebeTonico(tplId, it.tonico);
    if (it?.comida || it?.petisco) {
      if (this.combatT > 0) return warn("Comida, só fora de luta.");
      if (this.ch.impeto && it.comida?.mpRegen) return warn("Guerreiro não usa mana. Dá pra vender ou trocar este prato.");
      if (!this.ch.come(tplId)) return warn("Acabou esse prato.");
      this.potCd = 1;
      if (it.banquete) for (const o of this.outros) if (this.companheiro(o) && !o.me.dead && cheb(o.me.x, o.me.z, this.me.x, this.me.z) <= VIEW) o.ch.serve(tplId), o.events.push({ k: "comeu", id: tplId, de: this.ch.d.name });
      return void this.events.push({ k: "comeu", id: tplId });
    }
    const hp = this.ch.d.hp;
    if (this.st.noheal && tplId.includes("vida")) return void this.events.push({ k: "warn", text: "O sal na ferida não deixa curar." });
    if (this.ch.impeto && ITEM_TPL[tplId]?.heal?.mp && !ITEM_TPL[tplId].heal!.hp) return void this.events.push({ k: "warn", text: "Guerreiro não usa mana. Dá pra vender essa poção." });
    const gole = goleDe(ITEM_TPL[tplId]?.heal), cheia = gole ? this.esperaDaPocao(gole) : 0, falta = gole ? Math.ceil(this.cds[gole] ?? 0) : 0;
    if (falta > 0 && cheia <= MANA_S) return; // fora da masmorra de grupo é um piscar: nem avisa
    if (falta > 0) return void this.events.push({ k: "warn", text: `Outra poção de ${gole === "pocao-vida" ? "vida" : "mana"}, só daqui a ${falta} s.` });
    if (!this.ch.count(tplId)) return void this.events.push({ k: "warn", text: "Acabou essa poção." });
    if (this.ch.usePotion(tplId)) {
      this.potCd = 1;
      if (gole) this.cds[gole] = cheia;
      if (gole !== "pocao-mana") this.events.push({ k: "heal", n: Math.round(this.ch.d.hp - hp), pot: true }); // mana é gole quieto
    }
  }

  // MANA SOZINHA (dono, 01/01/2027): usou habilidade sem mana, bebe a melhor poção da mochila e a habilidade sai na hora. Sem gesto, sem número e sem som.
  // Gole misto (elixir) não entra: ele gasta a recarga da vida, e quem escolhe a hora dela é a pessoa
  private frascoDeMana() { return ["f", "g", "r", "m", "p"].map((t) => `pocao-mana-${t}`).find((id) => this.ch.count(id) > 0); }
  private bebeMana(falta: number): boolean {
    const id = this.frascoDeMana(); if (!id || this.ch.impeto || this.cds["pocao-mana"] > 0 || !this.ch.usePotion(id)) return false;
    this.cds["pocao-mana"] = this.esperaDaPocao("pocao-mana");
    return this.ch.d.mp >= falta;
  }
  private semMana() { return !this.frascoDeMana() ? "Sem mana. Acabaram as poções de mana." : this.cds["pocao-mana"] > 1 ? `Sem mana. Outra poção daqui a ${Math.ceil(this.cds["pocao-mana"])} s.` : "Sem mana."; }

  // ---- tônico (data/cozinha.ts): um de cada vez, bebe-se até no meio da luta, e a espera é a mesma pra todos
  ton: { id: TonicoId; t: number; max: number; tick: number; v: number; tpl: string } | null = null;
  tonCd = 0;
  protected bebeTonico(tplId: string, q: Tonico) {
    const warn = (text: string) => void this.events.push({ k: "warn", text });
    if (this.tonCd > 0) return warn(`Outro tônico, só daqui a ${Math.ceil(this.tonCd)} s.`);
    if (!this.ch.consume(tplId, 1)) return warn("Acabou esse tônico.");
    this.soltaTonico();
    this.tonCd = q.espera, this.potCd = 1;
    if (q.id === "limpeza") (this.st = {}), (this.bleed = []), (this.slowT = 0);
    else if (q.id === "veu") (this.buffs = this.buffs.filter((b) => b.id !== "veu" || (b.pool ?? 0) > this.ch.stats.hpMax * (q.v / 100))), this.buff("veu") || this.buffs.push({ id: "veu", name: "Tônico do Véu", t: q.dur, max: q.dur, v: 0, pool: Math.round(this.ch.stats.hpMax * (q.v / 100)) });
    else this.ton = { id: q.id, t: q.dur, max: q.dur, tick: 1, v: q.v, tpl: tplId };
    if (q.id === "vento") this.slowT = 0;
    if (GOLE.has(q.id)) { const era = this.ch.stats.hpMax; (this.ch.gole = { id: q.id, v: q.v }), this.ch.recompute(); if (q.id === "gigante") this.ch.d.hp += this.ch.stats.hpMax - era; }
    if (q.id === "sombra") {
      if (this.A.varios) this.A.esquece(this);
      else for (const m of this.mobs) (m.angry = false), (m.path = []);
      (this.combatT = 0), (this.target = null), (this.pendingHit = this.pendingHit.filter((h) => !h.auto));
    }
    this.events.push({ k: "tonico", id: tplId });
  }
  private soltaTonico() { if (this.ch.gole) (this.ch.gole = null), this.ch.recompute(); this.ton = null; }
  private passaTonico(dt: number) {
    this.tonCd = Math.max(0, this.tonCd - dt);
    const q = this.ton;
    if (!q) return;
    if (this.me.dead) return this.soltaTonico();
    q.t -= dt;
    if (q.id === "regen" && (q.tick -= dt) <= 1e-6) (q.tick += 1), this.heal(q.v / 1000, true);
    if (q.id === "mente" && (q.tick -= dt) <= 1e-6) (q.tick += 1), (this.ch.d.mp = Math.min(this.ch.stats.mpMax, this.ch.d.mp + (this.ch.stats.mpMax * q.v) / 1000));
    if (q.t <= 0) this.soltaTonico();
  }
  // quanto o prato e o Tônico Pele de Pedra seguram de qualquer dano
  private firme = { t: 0, v: 0 }; // quem chama a briga vem preparado: menos dano enquanto o grito ou a provocação dura. Fica o maior, não soma
  private firmeza(m: Mob) { return this.firme.t > this.A.time ? 1 - this.firme.v * (m.gente ? 0.35 : 1) : 1; } // contra gente vale um terço: duelo não é contra bando
  private firma(seg: number, v: number) { const f = this.firme, vale = f.t > this.A.time; if (!vale || v >= f.v) this.firme = { t: this.A.time + seg, v }; }
  private get couraca() { return (1 - this.ch.casca) * (this.ton?.id === "pele" ? 1 - this.ton.v / 100 : 1); }

  // ------------------------------------------------------------------ saque
  openCorpse(c: Corpse) {
    this.walkTo(c.x, c.z, 1, () => this.events.push({ k: "open", id: c.id }));
    if (!this.me.path.length) this.arrive();
  }
  // o braço do saque: tudo que é seu, está à vista e a até 5 passos entra na mesma sacola (REGRAS.md, "No chão")
  alcanca(c: Corpse) { return cheb(c.x, c.z, this.me.x, this.me.z) <= SAQUE_R && (cheb(c.x, c.z, this.me.x, this.me.z) <= 1 || this.sees(this.me.x, this.me.z, c.x, c.z)); }
  porPerto(): Corpse[] { return this.corpses.filter((c) => { const s = parteDe(c, this.eu); return !!s && (s.gold > 0 || s.items.length > 0) && this.alcanca(c); }).sort((a, b) => cheb(a.x, a.z, this.me.x, this.me.z) - cheb(b.x, b.z, this.me.x, this.me.z)); }
  // tudo de uma vez: o ouro, e os itens do mais raro pro mais comum, que é o que importa se a mochila encher
  takeTodos() {
    const l = this.porPerto(), raro = Object.keys(GRADE_NAME), nota = (i: ItemInstance) => raro.indexOf(i.grade ?? "comum");
    for (const c of l) this.take(c, "gold");
    for (const [c, it] of l.flatMap((c) => parteDe(c, this.eu)!.items.map((it) => [c, it] as const)).sort((a, b) => nota(b[1]) - nota(a[1]))) this.take(c, it.uid);
  }
  take(c: Corpse, uid: string | "gold" | "all") {
    if (!this.alcanca(c)) return void this.events.push({ k: "warn", text: "Chegue mais perto." });
    const s = parteDe(c, this.eu);
    if (!s) return;
    if ((uid === "gold" || uid === "all") && s.gold) {
      this.ch.addGold(s.gold);
      s.gold = 0;
    }
    for (const it of [...s.items]) {
      if (uid !== "all" && uid !== it.uid) continue;
      it.qty = this.ch.pickUp(it);
      if (it.qty <= 0) s.items.splice(s.items.indexOf(it), 1);
    }
  }
  // larga no chão, aos pés: vira sacolinha, e o primeiro que pegar leva
  larga(it: ItemInstance) {
    const { x, z } = this.me, soltas = this.corpses.filter((c) => c.chao);
    let c = soltas.find((q) => !q.de && q.x === x && q.z === z && q.items.length < 24);
    if (!c) {
      if (soltas.length >= 300) this.corpses.splice(this.corpses.indexOf(soltas[0]), 1);
      const id = this.A.corpseId++;
      this.corpses.push((c = { id, mob: ninguem(id, x, z), name: "Largado no chão", x, z, t: SACO_S, gold: 0, items: [], chao: true }));
    }
    c.items.push(it), (c.t = SACO_S);
  }
  // dá pra tirar couro deste corpo com o que se tem no cinto?
  daCouro(c: Corpse) {
    return !!c.pele && !!c.couro && !this.jaz.impede(this.ch, c.couro);
  }
  // G: pega tudo que está por perto; se não há o que pegar, tira o couro
  takeNear() {
    if (this.porPerto().length) return this.takeTodos();
    const c = this.corpses.find((c) => cheb(c.x, c.z, this.me.x, this.me.z) <= 1 && this.daCouro(c));
    if (c && !this.chan) this.coleta(c.couro!);
  }

  // ------------------------------------------------------------------ monstros
  private spawnGroup(zone: number, first = false): boolean {
    const z = this.zones[zone], had = this.mobs.length;
    if (z.in || z.mix) return this.spawnNest(zone, first);
    const n = this.rng.int(...z.groupSize), gid = ++this.A.groupId;
    const a = this.rng.range(0, Math.PI * 2), r = Math.sqrt(this.rng.next()) * z.radius;
    const cx = Math.round(z.x + Math.cos(a) * r), cz = Math.round(z.z + Math.sin(a) * r);
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 24; k++) {
        const x = cx + this.rng.int(-3, 3), y = cz + this.rng.int(-3, 3);
        if (!this.free(x, y) || cheb(x, y, this.me.x, this.me.z) < 9 || this.outros.some((o) => cheb(x, y, o.me.x, o.me.z) < 9)) continue;
        const pos = this.mkPos(), sim = spawnMonster(z.monster, this.rng.int(...z.levels), x, y, zone, pos, this.mkPos(), this.rng, verDe(z.monster, meio(z)));
        this.enlist(this.mk(sim, x, y, pos, zone, gid));
        break;
      }
    return this.mobs.length > had;
  }
  private fracos = new Set<number>(); // de que níveis já se avisou que rende pouco
  // ninho de um spot: o bando inteiro no mesmo lugar de sempre, mesmo com o jogador por perto
  private spawnNest(zone: number, first: boolean): boolean {
    const z = this.zones[zone], s = z.in, gid = ++this.A.groupId;
    if (!this.A.comum && this.folgou(z)) return false;
    if (!first && this.A.comum && z.dentro && this.A.jogadores.some((o) => cheb(z.x, z.z, o.me.x, o.me.z) < LONGE_DA_VISTA)) return false;
    if (!first && [this as TileWorld, ...this.outros].some((o) => !o.me.dead && cheb(z.x, z.z, o.me.x, o.me.z) < (o.combatT > 0 ? 7 : 4))) return false; // no meio da briga não nasce em cima
    const who = z.mix ? z.mix.flatMap(([id, n]) => Array<string>(n).fill(id)) : Array<string>(this.rng.int(...z.groupSize)).fill(z.monster);
    const lead = !first && !!s?.due && !s.boss;
    let k = 0;
    // do meio pra fora, em anéis; o sorteio só embaralha dentro do anel
    for (let r = 0; r < 9 && k < who.length; r++) {
      const ring: [number, number][] = [];
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && !((i + j) & 1)) ring.push([z.x + i, z.z + j]);
      while (ring.length && k < who.length) {
        const [x, y] = ring.splice(this.rng.int(0, ring.length - 1), 1)[0];
        if (!this.free(x, y) || this.map.portal?.(x, y)) continue;
        const pos = this.mkPos(), sim = spawnMonster(who[k], this.rng.int(...z.levels), x, y, zone, pos, this.mkPos(), this.rng, verDe(who[k], meio(z)));
        const boss = lead && !k;
        if (boss && s) {
          const t = sim.tpl;
          sim.tpl = { ...t, name: s.lider, rare: true, lider: true, hp: t.hp * 4, atk: t.atk * 1.2, scale: t.scale * 1.22, xp: t.xp * 6, how: `Líder de ${s.name}. ${t.how ?? ""}`, drops: { gold: 1, potHp: 1, potMp: 0.6, equip: 1, refine: 1 }, relics: t.relics?.map((q) => ({ ...q, p: Math.min(1, q.p * 6) })) };
          sim.level = z.levels[1] + 1;
          sim.stats = monsterStats(sim.tpl, sim.level);
          sim.hp = sim.stats.hpMax;
        }
        if (z.feroz) {
          sim.tpl = feroz(sim.tpl, sim.level);
          sim.stats = monsterStats(sim.tpl, sim.level), (sim.hp = sim.stats.hpMax);
        }
        const m = this.enlist(this.mk(sim, x, y, pos, zone, gid));
        if (boss && s) (s.boss = m), (s.due = false), (s.kills = 0), this.events.push({ k: "lider", id: m.id, name: s.lider });
        if (!first) (m.born = this.time + 1.5), this.events.push({ k: "nasce", id: m.id });
        k++;
      }
    }
    return k > 0;
  }
  // caiu alguém de um ninho: a hora do próximo só corre com o bando inteiro no chão
  private vaga(m: Mob, killed: boolean) {
    const z = this.zones[m.zone];
    if (!z || this.A.isolada) return; // na cópia de um grupo, o que caiu fica caído
    const s = z.in;
    // gruta de todos espera como a masmorra, e o bando inteiro: sem isto ela caía aqui, com descanso zero, e o monstro voltava na hora
    if (!s && !z.mix && !(this.A.comum && z.dentro)) return void this.respawns.push({ zone: m.zone, at: this.time + z.respawn * (killed ? (m.sim.tpl.boss ? 1 : 1.8) * this.rng.range(0.9, 1.5) : 1) });
    if (!s) void 0;
    else if (s.boss === m) (s.boss = null), (s.due ||= !killed);
    else if (killed && !s.boss && !s.due && s.lider && ++s.kills >= LIDER_A_CADA) s.due = true;
    if (!this.mobs.some((q) => q.zone === m.zone)) this.respawns.push({ zone: m.zone, at: this.time + (this.A.comum && z.dentro ? (m.sim.tpl.boss ? VOLTA_CHEFE : VOLTA_BANDO) : z.respawn) * this.rng.range(0.9, 1.2) });
  }
  private cheia(d?: string) {
    if (this.A.comum) return true;
    return !d || (d !== this.lugar && !this.outros.some((o) => o.lugar === d) && this.time >= (this.fora.get(d) ?? 0));
  }
  // tenta começar o golpe especial da espécie; marca os quadrados e devolve se deu
  private special(m: Mob, dist: number): boolean {
    const sp = m.sim.tpl.special, me = this.presa(m);
    if (!sp || (sp.from ?? 0) > m.sim.level) return false;
    if (m.rootT > 0 && (sp.kind === "arrancada" || sp.kind === "bote")) return false;
    const dx = Math.sign(me.x - m.x), dz = Math.sign(me.z - m.z), tiles: [number, number][] = [];
    const far = dist >= 2 && this.sees(m.x, m.z, me.x, me.z);
    if (sp.kind === "arrancada") {
      const straight = me.x === m.x || me.z === m.z || Math.abs(me.x - m.x) === Math.abs(me.z - m.z);
      if (!far || dist > 5 || !straight) return false;
      for (let i = 1; i <= dist + 1 && !this.map.blocked(m.x + dx * i, m.z + dz * i) && this.open(m.x + dx * (i - 1), m.z + dz * (i - 1), dx, dz); i++) tiles.push([m.x + dx * i, m.z + dz * i]);
      if (tiles.length < dist) return false;
    } else if (sp.kind === "patada") {
      if (dist !== 1) return false;
      const a = Math.atan2(dx, dz);
      for (const k of [-1, 0, 1]) tiles.push([m.x + Math.round(Math.sin(a + (k * Math.PI) / 4)), m.z + Math.round(Math.cos(a + (k * Math.PI) / 4))]);
    } else {
      if (!far || dist > (sp.kind === "bote" ? 3 : 5)) return false;
      tiles.push([me.x, me.z]);
    }
    m.spec = this.rng.range(...sp.every);
    m.busy = sp.warn;
    m.path = [];
    this.face(m, me.x, me.z);
    this.setState(m, "windup");
    this.marks.push({ mob: m, tiles, t: sp.warn, kind: sp.kind, power: sp.power });
    const a = Math.atan2(me.x - m.x, me.z - m.z), L = tiles[tiles.length - 1];
    const formas = [sp.kind === "arrancada" ? faixa(m.x, m.z, a, Math.hypot(L[0] - m.x, L[1] - m.z) + 0.5) : sp.kind === "patada" ? fatia(m.x, m.z, 1.5, a, 0.95) : disco(me.x, me.z, 0.62)];
    this.events.push({ k: "mark", id: m.id, tiles, formas, t: sp.warn });
    return true;
  }
  // o golpe marcado cai: acerta quem ainda está nos quadrados
  private land(q: (typeof this.marks)[number]) {
    if (q.kind === "golpe") return B.landMove(this, q.mob, q.move!, q.tiles, q.formas);
    if (q.kind === "onda") return B.landWave(this, q.mob, q.move!, q.tiles, q.formas);
    if (q.kind === "boom") return B.boom(this, q.mob, q.move!, q.tiles);
    const m = q.mob, me = this.me, hit = !me.dead && q.tiles.some(([x, z]) => x === me.x && z === me.z);
    this.nosAliados(q.tiles, m, q.power);
    if (q.kind === "area") {
      const [x, z] = q.tiles[q.tiles.length >> 1];
      this.events.push({ k: "slam", x, z, r: 1 });
      if (hit) this.hitMe(m, q.power);
      return;
    }
    m.busy = 0;
    this.events.push({ k: "special", kind: q.kind, id: m.id, tiles: q.tiles, hit });
    if (q.kind === "arrancada" || q.kind === "bote") {
      // corre até o último quadrado livre do caminho; no bote, cai do lado do alvo
      let to: [number, number] | null = null;
      if (q.kind === "arrancada") for (const [x, z] of q.tiles) if (this.free(x, z)) to = [x, z]; else break;
      if (q.kind === "bote") to = this.free(...q.tiles[0]) ? q.tiles[0] : (DIRS.map(([a, b]): [number, number] => [this.presa(m).x + a, this.presa(m).z + b]).filter(([x, z]) => this.free(x, z)).sort((a, b) => cheb(...a, m.x, m.z) - cheb(...b, m.x, m.z))[0] ?? null);
      if (to) {
        this.slide(m, ...to, 0.05 * cheb(m.x, m.z, ...to) + 0.12);
        m.rush = true;
      }
      if (!hit && q.kind === "arrancada") m.stun = Math.max(m.stun, 1.6); // passou direto: fica tonto
    } else {
      this.setState(m, "strike");
      this.events.push({ k: "bite", id: m.id });
    }
    if (!hit) return;
    this.hitMe(m, q.power);
    if (q.kind === "teia") this.slowT = 3;
  }
  // um monstro que veio pronto de fora (o espelho do servidor)
  protected criaBicho(sim: MonsterSim, x: number, z: number, pos: Vec3): Mob { return this.mk(sim, x, z, pos, 0, 0); }
  private mk(sim: MonsterSim, x: number, z: number, pos: Vec3, zone: number, group: number): Mob {
    return { ...walker(x, z, pos), id: sim.id, sim, zone, group, home: [x, z], wait: this.rng.range(0, 4), repath: 0, path: [], cd: 1, stun: 0, angry: false, hurtT: 0, slam: 5, spec: this.rng.range(0, 4), busy: 0, rush: false, away: 0, called: false, slowT: 0, weakT: 0, weakV: 0, dullT: 0, tauntT: 0, lureT: 0, muteT: 0, dullV: 0, rootT: 0, dots: [], markT: 0, markV: 0, took: 0, facing: sim.facing };
  }
  // masmorra de grupo: quem está lá dentro (ou solto no Campo de Prova) cresce com o número de pessoas. Quem já está brigando fica como estava
  nGrupo = 0;
  poeGrupo(n: number) {
    if (n === this.nGrupo) return;
    this.nGrupo = n;
    for (const m of this.mobs) if (!m.angry && m.sim.state !== "dead") this.cresce(m);
  }
  private cresce(m: Mob) {
    const era = m.porte ?? { hp: 1, atk: 1, xp: 1 }, p = m.sim.tpl.deGrupo && !this.A.isolada ? porteEspecial(Math.max(GRUPO_FORA, this.nGrupo), true) : this.A.isolada && this.nGrupo ? porteEspecial(this.nGrupo, !!m.sim.tpl.boss, m.called && m.zone === -1) : m.home[0] >= CAVERNA_X || m.zone === -2 ? porte(this.nGrupo, !!m.sim.tpl.boss) : porte(0, false), s = m.sim.stats, k = m.sim.hp / s.hpMax;
    if (p.hp === era.hp && p.atk === era.atk) return;
    m.sim.stats = { ...s, hpMax: Math.round((s.hpMax / era.hp) * p.hp), atk: (s.atk / era.atk) * p.atk, xp: (s.xp / era.xp) * p.xp };
    m.sim.hp = m.sim.stats.hpMax * k, (m.porte = p);
  }
  private enlist(m: Mob) {
    B.dress(this, m);
    // dentro de masmorra do mapa, o comum é um pouco mais forte que o de fora, e paga por isso. Os chefes têm a régua deles (calibre.ts), e a masmorra de portal também
    if (!this.A.isolada && m.home[0] >= CAVERNA_X && !m.sim.tpl.boss) { const s = m.sim.stats; m.sim.stats = { ...s, hpMax: Math.round(s.hpMax * DE_DENTRO.hp), atk: Math.round(s.atk * DE_DENTRO.atk), xp: Math.round(s.xp * DE_DENTRO.xp) }; m.sim.hp = m.sim.stats.hpMax; }
    if (this.nGrupo || m.sim.tpl.deGrupo) this.cresce(m);
    this.mobs.push(m);
    this.occ.add(key(m.x, m.z));
    return m;
  }
  // gente nova no meio da luta (ajuda, metades, mortos levantados): some se a luta acabar
  bring(m: Mob, id: string, n: number, k: number, at: [number, number] = [m.x, m.z]) {
    n = Math.min(n, 4 - this.mobs.filter((q) => q.group === m.group && q !== m && q.called).length); // no máximo quatro ajudantes de cada vez
    let c = 0;
    for (const [dx, dz] of [[0, 0], ...DIRS, ...DIRS.map(([a, b]) => [a * 2, b * 2])]) {
      const x = at[0] + dx, z = at[1] + dz;
      if (c >= n || !this.free(x, z)) continue;
      const pos = this.mkPos(), sim = spawnMonster(id, Math.max(1, m.sim.level - (m.sim.tpl.boss ? 2 : 0)), x, z, m.zone, pos, this.mkPos(), this.rng);
      sim.hp = sim.stats.hpMax = Math.round(sim.stats.hpMax * k);
      this.enlist({ ...this.mk(sim, x, z, pos, -1, m.group), home: [...m.home], angry: true, called: true, ...(this.A.varios && { dono: m.dono ?? this, odio: new Map(m.odio) }) });
      c++;
    }
  }
  // põe monstros onde se quiser (Campo de Prova)
  place(id: string, level: number, x: number, z: number, n = 1) {
    const g = ++this.A.groupId;
    for (let r = 0, c = 0; r < 9 && c < n; r++)
      for (let i = -r; i <= r && c < n; i++)
        for (let j = -r; j <= r && c < n; j++) {
          if (Math.max(Math.abs(i), Math.abs(j)) !== r || !this.free(x + i, z + j) || cheb(x + i, z + j, this.me.x, this.me.z) < 3) continue;
          const pos = this.mkPos(), sim = spawnMonster(id, level, x + i, z + j, -2, pos, this.mkPos(), this.rng);
          this.enlist(this.mk(sim, x + i, z + j, pos, -2, g));
          c++;
        }
  }
  // chefe larga a luta: da próxima vez começa do começo
  private esquece(m: Mob) {
    const p = m.sim;
    zeraMec(this, m);
    if (this.lembrado(m)) return; // já derrubou alguém nesta luta: a conta de cada um e a fase continuam
    if (p.phase) (p.phase = 0), (m.called = false), (m.warT = 0), (m.next = undefined);
    m.deu = undefined;
    p.rage = false;
  }
  private lembrado(m: Mob) { return !!m.ferida && this.time < m.ferida.ate; }
  drop(m: Mob) {
    if (this.target === m) this.target = null;
    for (const o of this.outros) if (o.target === m) o.target = null;
  }
  // some sem morrer (fugiu)
  remove(m: Mob) {
    this.occ.delete(key(m.x, m.z));
    this.mobs.splice(this.mobs.indexOf(m), 1);
    this.drop(m);
    this.vaga(m, false);
    this.events.push({ k: "despawn", id: m.id });
  }
  clear() {
    for (const m of [...this.mobs]) if (m.zone === -2 || m.zone === -1) this.remove(m);
    this.pools = [];
    this.marks = [];
  }
  // chefe na metade da vida: dois ajudantes aparecem do lado dele
  private summon(m: Mob) {
    const [id, n] = m.sim.tpl.summon!;
    m.called = true;
    this.bring(m, id, n, 0.6);
    this.events.push({ k: "summon", id: m.id });
  }
  setState(m: Mob, s: MState) {
    if (m.sim.state === s) return;
    m.sim.state = s;
    m.sim.t = 0;
  }
  // de quão longe percebe o jogador: bicho do começo só de perto, e fraco demais nem se mete
  private notice(m: Mob) {
    if (this.escondido || (m.convocou !== undefined && m.convocou !== this.eu && !this.outros.some((o) => o.eu === m.convocou && this.companheiro(o)))) return 0; // invocado no mundo de teste: só vai em quem chamou, no grupo dele, ou em quem bater
    const t = m.sim.tpl.t;
    if (m.zone === -2) return t?.calm ?? 7; // Campo de Prova
    if (t?.calm) return t.calm;
    if (t?.scent && this.ch.d.hp < this.ch.stats.hpMax * 0.6) return 10;
    if (m.sim.tpl.boss || m.sim.tpl.rare) return 6;
    if (m.sim.level <= this.ch.d.level - 10) return 0;
    return m.sim.level < 5 ? 3 : m.sim.level < 10 ? 5 : m.sim.tpl.feroz ? 6 : 7;
  }
  // quantos já estão atrás deste jogador (conta uma vez por instante: quem pergunta é cada bicho parado do mapa)
  private cercoT = -1; private cercoN = 0;
  private get atras() {
    if (this.cercoT !== this.time) (this.cercoT = this.time), (this.cercoN = this.mobs.filter((m) => m.angry && m.sim.state !== "dead" && (!this.A.varios || m.dono === this) && cheb(m.x, m.z, this.me.x, this.me.z) <= LEASH).length);
    return this.cercoN;
  }
  // `so`: puxado com jeito, sem o bando dar por falta
  anger(m: Mob, so = false) {
    if (m.angry || (m.volta && cheb(m.x, m.z, ...m.home) > 12)) return;
    m.volta = false;
    m.lembra = undefined;
    m.angry = true;
    m.repath = 0;
    if (!m.sim.tpl.phases) m.cd = Math.min(m.cd, 0.5); // quem passou encostado não sai de graça
    if (this.A.varios) this.A.vira(m, this), (m.odio ??= new Map()).set(this.eu, m.odio.get(this.eu) ?? 0);
    B.onAnger(this, m);
    // mexeu com um, vem o bando dele inteiro (só o bando: senão um chama o outro e vem a campina toda). Nos primeiros níveis, só alcateia
    if (!so && (m.sim.tpl.behavior === "pack" || this.zones[m.zone]?.mix || (!this.A.isolada && m.sim.level >= JUNTOS))) for (const q of this.mobs) if (q.group === m.group && !q.angry && cheb(q.x, q.z, m.x, m.z) <= 7) this.anger(q);
  }

  private hitMob(m: Mob, power: number, o: HitOpts = {}) {
    if (m.sim.state === "dead" || m.under) return;
    const eles = m.gente;
    if (eles && !hostil(this, eles)) return; // o duelo acabou, ou ele correu pra cidade, com o golpe no ar
    if (eles && !emDuelo(this, eles)) this.briga(eles);
    const cru = power; // antes das contas: é o que ecoa
    if (o.n && !eles && !m.sim.tpl.boss) power *= reparte(this.ch.d.cls, o.n);
    if (!eles && !m.sim.tpl.boss && !m.sim.tpl.feroz) power *= forteEm(o.area ? LIMPA : FIRME, this.ch.d.cls, this.ch.d.level);
    const s = this.ch.stats, magia = this.ch.magico, st = magia && m.sim.stats.res !== undefined ? { ...m.sim.stats, def: m.sim.stats.res } : m.sim.stats, boss = m.sim.tpl.boss; // magia bate na resistência, arma bate na armadura
    // luz: arma acesa no golpe automático
    power *= 1 + (o.auto ? this.val("fulgor") : 0);
    const held = m.slowT > 0 || m.rootT > 0 || m.stun > 0, soft = held && this.ch.passive("ponto-fraco");
    power *= this.mec.causa(held);
    if (soft) power *= 1 + skillVal(SKILL["ponto-fraco"], this.ch.trainLv("ponto-fraco")) / 100;
    if (o.skill) power *= 1 + s.skillDmg / 100;
    if (!o.sure) power *= this.donsNoAcerto(m, o);
    if (!o.sure && (o.auto || o.act?.id === "sagrado" || o.act?.id === "pancada" || o.act?.id === "julgamento") && this.ch.passive("purificar")) power *= 1 + skillVal(SKILL.purificar, this.ch.trainLv("purificar")) / 100;
    if ((o.skill || o.area) && !o.auto && o.act?.id !== "luz-purificada") power *= 1 + this.val("luz-purificada");
    if (this.ch.poder === "trono" && m.sim.hp < m.sim.stats.hpMax * 0.3) power *= 1.18;
    if (m.markT > 0) power *= 1 + m.markV / 100;
    // Contratempo: o golpe automático logo depois da habilidade
    if (o.auto && this.contra) {
      this.contra = false;
      if (this.ch.passive("contratempo")) (power *= 1 + skillVal(SKILL.contratempo, this.ch.trainLv("contratempo")) / 100), this.teach("contratempo", m);
    }
    const lad = this.ch.d.cls === "ladino", tras = lad && !o.sure && this.desprevenido(m);
    if (tras) power *= (1.15 + (this.ch.passive("pelas-costas") ? skillVal(SKILL["pelas-costas"], this.ch.trainLv("pelas-costas")) / 100 : 0)) * (o.punhal ? 1.6 : 1);
    if (o.gasta && m.brecha) power *= 1 + POR_BRECHA * m.brecha; // Dança das Lâminas: quem está mais exposto sofre mais
    power *= B.taken(this, m) * (this.st.weak ? 0.75 : 1);
    if (!eles && !this.A.isolada) power *= acima(this.ch.d.level, m.sim.level).tira; // bicho muito acima do nível
    const base = this.ch.magico ? s.matk : s.atk;
    const firme = o.act && !o.sure && o.crit === undefined ? this.mec.firme(m, o.act) : undefined;
    if (firme !== undefined) o = { ...o, crit: firme };
    // Compasso: cada quarto golpe. Ponto Vital: golpe final em quem está desprevenido
    if (o.act && !o.act.done && o.crit === undefined && this.buff("compasso") && ++this.passos4 >= 4) (this.passos4 = 0), (o = { ...o, crit: this.buff("compasso")!.v }), this.events.push({ k: "pulso", id: "compasso", x: m.x, z: m.z, mob: m });
    if (o.final && tras && this.buff("ponto-vital")) (o = { ...o, crit: this.buff("ponto-vital")!.v }), this.events.push({ k: "pulso", id: "ponto-vital", x: m.x, z: m.z, mob: m });
    const r = rollHit({ atk: base * (1 + this.val("grito") + this.val("fio") + this.val("aguia") + this.val("marca") + this.val("foco") + this.val("voto") + this.val("zelo") + this.val("marcha") + this.val("avancar") + this.val("hora-certa") + this.val("bencao-coragem") + this.val("sangue-ferve") + this.val("uivo") + this.war + this.ap("dano")), acc: o.sure || o.crit !== undefined ? Infinity : s.acc * (eles ? PVP.mira : 1) * (this.st.blind ? 0.45 : 1), critRate: o.sure ? 0 : o.crit !== undefined ? 100 : s.critRate + (this.val("hino-lamina") + this.val("sangue-frio") + (this.val("bencao-coragem") + this.val("fervor")) / 2 + this.ap("critico")) * 100 + (o.skill || o.area ? this.ch.dom("mao-justica") : 0), critDmg: s.critDmg + (this.mec.n >= 100 ? this.ch.dom("ultima-furia") : 0) + (o.crit ?? 0) + (this.buff("hino-lamina") ? 20 : 0) + this.ap("critdano") * 100, pen: s.pen, corte: s.corte }, { def: st.def * (m.weakT > 0 ? 1 - m.weakV / 100 : 1) * (1 - (this.sinal(m, "fura-couraca")?.v ?? 0) / 100), eva: st.eva, block: eles?.bloqueio }, power, this.rng);
    // em área ninguém escapa inteiro: quem desviaria leva um raspão, sem crítico e sem o efeito que vem junto (prender, atordoar, empurrar)
    const raspa = r.miss && !!o.area;
    if (raspa) {
      Object.assign(r, { miss: false, crit: false, dmg: Math.max(1, Math.round(rollHit({ atk: base, acc: Infinity, critRate: 0, critDmg: 0, pen: s.pen, corte: s.corte }, st, power * RASPAO, this.rng).dmg)) });
      o = { area: true, skill: o.skill, act: o.act, elem: o.elem, isca: o.isca, sure: o.sure };
    }
    if (eles) r.dmg = eles.apanhaDe(this, r);
    this.events.push({ k: "dmg", who: m.id, n: r.dmg, crit: r.crit, miss: r.miss, blocked: false, tipo: raspa ? "raspa" : o.sure ? "dot" : o.skill || o.area ? "hab" : undefined });
    if (!eles) this.anger(m, o.isca);
    this.combatT = 6;
    if (r.miss || (eles && !hostil(this, eles))) return;
    // fechado no escudo da mecânica: o golpe gasta o escudo, não a vida
    const v = this.mecDe(m), fechado = v?.d.k === "escudo" ? v : null;
    if (fechado) fechado.esc -= r.dmg;
    else if (!eles) m.sim.hp -= r.dmg;
    if (this.A.varios && !eles) (m.deu ??= new Map()).set(this.eu, (m.deu.get(this.eu) ?? 0) + r.dmg);
    if (!eles) this.odeia(m, "", r.dmg * (this.tanque ? ODIO_TANQUE : o.odio ?? 1) * this.mec.odio);
    m.hurtT = 0.28;
    if (m.sono && r.dmg > 0 && !o.sono) this.acorda(m);
    if (this.ch.d.dons) this.donsDepois(m, o, r);
    if (o.dreno && o.act && !o.act.done) this.ch.ganhaMp((this.ch.stats.mpMax * o.dreno) / 100), this.events.push({ k: "pulso", id: "dreno-arcano", x: m.x, z: m.z, mob: m });
    // O Último Turno: o quinto golpe automático bate de novo
    if (o.auto && this.ch.poder === "turno" && ++this.turno >= 5) (this.turno = 0), this.events.push({ k: "poder", id: "turno", mob: m }), this.pendingHit.push({ mob: m, t: 0.14, power: 1, act: { done: true } });
    if (m.lureT > 0) (m.lureT = 0), (m.repath = 0); // doeu: lembrou de você
    if (!o.sure && !eles) B.onHurt(this, m, !!o.act, o.isca);
    if (r.crit && this.ch.passive("olho")) this.teach("olho", m);
    if (this.buff("sede-guerra")) this.leech += r.dmg * this.val("sede-guerra");
    if (this.buff("sede")) this.leech += r.dmg * 0.06;
    if (this.ton?.id === "sanguessuga") this.leech += (r.dmg * this.ton.v) / 100;
    if (o.suga) this.leech += r.dmg * (o.suga + SUGA_BRECHA * (m.brecha ?? 0)); // Sangue por Sangue: quanto mais aberto, mais ele devolve
    if (this.buff("expiacao")) this.leech += r.dmg * this.val("expiacao");
    this.ultimo = m;
    this.mec.acertou(m, o, !!o.act && !o.act.done, r.dmg);
    this.leech += r.dmg * this.mec.suga(held);
    const ferida = this.sinal(m, "ferida-luz");
    if (ferida && (ferida.de === this.eu || this.outros.some((w) => w.eu === ferida.de && this.companheiro(w)))) this.leech += (r.dmg * ferida.v) / 100;
    // Flecha Cravada: o crítico de quem cravou arranca, e ela explode
    const flecha = r.crit && o.act && o.act.id !== "flecha-cravada" ? this.sinal(m, "flecha-cravada") : undefined;
    if (flecha && flecha.de === this.eu) {
      m.sinais = m.sinais!.filter((q) => q !== flecha);
      for (const q of this.alvos) if (q.sim.state !== "dead" && !q.under && (q === m || q.angry || q.gente || q.group === m.group) && cheb(q.x, q.z, m.x, m.z) <= 1) this.pendingHit.push({ mob: q, t: 0.12, power: flecha.v / 100, skill: true, area: true, odio: 0.5, act: { done: true } });
      this.events.push({ k: "pulso", id: "flecha-cravada", x: m.x, z: m.z, mob: m, r: 1 });
    }
    // Contágio: o elemento do alvo pula pra quem está em volta
    if (o.contagio && m.elem && (m.elemT ?? 0) > 0) {
      const l = this.alvos.filter((q) => q !== m && q.sim.state !== "dead" && !q.under && (q.angry || q.gente || q.group === m.group) && cheb(q.x, q.z, m.x, m.z) <= LEVA2.contagio.longe).sort((a, b) => cheb(a.x, a.z, m.x, m.z) - cheb(b.x, b.z, m.x, m.z)).slice(0, LEVA2.contagio.quantos);
      for (const q of l) (q.elem = m.elem), (q.elemT = MARCA_DURA), (q.elemFraco = true), this.pendingHit.push({ mob: q, t: 0.16, power: cru * 0.25, skill: true, area: true, odio: 0.4, n: l.length + 1 }), this.events.push({ k: "pulso", id: "contagio", x: m.x, z: m.z, mob: q });
    }
    // Cantiga do Eco: o golpe volta mais fraco (o eco não ecoa)
    if (o.act && !o.eco && this.buff("cantiga-eco") && this.rng.chance(this.val("cantiga-eco"))) this.pendingHit.push({ mob: m, t: 0.24, power: cru * 0.6, act: { done: true }, eco: true }), this.events.push({ k: "eco", mob: m });
    // Sombra Dupla: a sombra repete o golpe (e não repete a si mesma)
    if (o.act && !o.eco && this.buff("sombra-dupla")) this.pendingHit.push({ mob: m, t: 0.18, power: cru * this.val("sombra-dupla"), act: { done: true }, eco: true }), this.events.push({ k: "pulso", id: "sombra-dupla", x: m.x, z: m.z, mob: m });
    // Brasa Viva: o fogo fica no alvo
    if (o.elem === "fogo" && this.buff("brasa-viva")) m.dots = [...m.dots.filter((q) => !q.brasa), { t: 4.2, tick: 1, power: (this.val("brasa-viva") / 4) * (o.n && !eles && !boss ? reparte(this.ch.d.cls, o.n) : 1), tint: SKILL["brasa-viva"].color, brasa: true }];
    if (lad && o.act && !o.act.done) {
      if (tras) this.events.push({ k: "costas", mob: m }), this.ch.passive("pelas-costas") && this.teach("pelas-costas", m);
      if (o.gasta) m.brecha = 0; // gastou as que tinha; o golpe ainda abre a dele
      if (!o.final) this.abre(m, (o.abre ?? 1) + (o.punhal && tras ? 2 : 0) + (o.auto && this.ch.passive("mao-ligeira") && this.rng.chance(skillVal(SKILL["mao-ligeira"], this.ch.trainLv("mao-ligeira")) / 100) ? 1 : 0) + (r.crit && this.buff("sangue-frio") ? 1 : 0));
      // Lâmina Verde: mais uma dose, até 5
      const verde = this.val("lamina-verde"), q = m.dots.find((k) => k.fio);
      if (verde) { const n = Math.min(5, (q?.fio ?? 0) + 1); q ? ((q.fio = n), (q.t = 5.2), (q.power = verde * n)) : m.dots.push({ t: 5.2, tick: 1, power: verde, tint: SKILL["lamina-verde"].color, fio: 1 }); }
    }
    if (lad && o.act) this.ultBr = { m, t: this.time };
    if (o.sinal) { const f = o.sinal.id === "fura-couraca" ? m.brecha ?? 0 : undefined; this.prende(m, o.sinal.id, o.sinal.dur, f === undefined ? o.sinal.v : f * LEVA2.fura, f); }
    if (o.act && !o.act.done) {
      o.act.done = true;
      if (this.cancao && this.ch.passive("ouvido")) this.teach("ouvido", m);
      this.teach(this.ch.weaponTrain, m, o.auto ? 1 : TREINO_HAB[this.ch.d.cls] ?? 1);
      if (this.ch.passive("purificar")) this.teach("purificar", m);
      if (soft) this.teach("ponto-fraco", m);
      if (o.skill && this.ch.passive("concentracao")) this.teach("concentracao", m);
      if (o.heal) { this.heal(o.heal / 100); const a = this.quemCura(); if (a) this.curaAmigo(a, o.heal / 100, "agua-benta"); }
    }
    if (o.praga) this.passaVeneno(m, 3, o.praga, "praga");
    if (o.stun) {
      m.stun = Math.max(m.stun, o.stun * (boss ? 0.5 : 1)); // chefe se recupera na metade do tempo
      m.sono = o.sono || undefined;
      this.interrupt(m);
    }
    if (o.slow) m.slowT = Math.max(m.slowT, o.slow);
    if (o.weak) [m.weakT, m.weakV] = o.weak;
    if (o.root) m.rootT = Math.max(m.rootT, o.root * (boss ? 0.5 : 1));
    if (o.dot) m.dots = [...(lad ? m.dots.filter((q) => q.fio) : []), { t: o.dot[1] + 0.2, tick: 1, power: o.dot[0] / o.dot[1], tint: o.tint ?? "#ffffff" }];
    if (o.dot && this.ch.dom("sangue-ruim") && (!(m.dullT > 0) || this.ch.dom("sangue-ruim") >= m.dullV)) [m.dullT, m.dullV] = [o.dot[1], this.ch.dom("sangue-ruim")];
    if (o.dull && (!(m.dullT > 0) || o.dull[1] >= m.dullV)) [m.dullT, m.dullV] = o.dull; // o fraco não apaga o forte
    if (o.push && !boss && m.sim.hp > 0) {
      const dx = Math.sign(m.x - this.me.x), dz = Math.sign(m.z - this.me.z);
      let x = m.x, z = m.z;
      for (let i = 0; i < o.push && (dx || dz) && this.free(x + dx, z + dz) && this.open(x, z, dx, dz); i++) (x += dx), (z += dz);
      if (x !== m.x || z !== m.z) this.slide(m, x, z, 0.2), (m.path = []);
    }
    if (eles) return;
    if (m.sim.hp > 0) {
      if (m.sim.tpl.summon && !m.called && m.sim.hp < m.sim.stats.hpMax / 2) this.summon(m);
      return;
    }
    if (B.onFall(this, m, !!o.skill)) return;
    if (o.exec && this.cds[o.exec]) this.cds[o.exec] *= 0.5; // executou: metade da recarga volta
    this.bury(m);
  }
  // morreu: vira corpo com o saque dentro
  bury(m: Mob): void {
    const meu = this.A.varios ? this.A.vencedor(m) : null;
    if (meu && meu !== this) return meu.bury(m);
    const st = m.sim.stats;
    m.sim.hp = 0;
    this.setState(m, "dead");
    m.sim.deadT = 0;
    this.occ.delete(key(m.x, m.z));
    m.pos.x = m.x;
    m.pos.z = m.z;
    const lv = this.ch.d.level;
    const renda = this.zones[m.zone]?.in?.renda, bom = (q: Renda) => (renda === q ? RENDA[q].k : 1), time = this.outros.filter((o) => this.companheiro(o) && cheb(o.me.x, o.me.z, m.x, m.z) <= VIEW), junto = time.length ? 1 + SORTE_GRUPO : 1, pra = time.length ? this.rng.pick([this, ...time]) : this; // `pra`: em grupo, a peça sai pensada pra um deles
    const bruto = Math.max(1, Math.round(st.xp * bom("xp"))), dr = m.sim.tpl.drops;
    const tpl = renda || junto > 1 ? { ...m.sim.tpl, drops: { ...dr, equip: dr.equip * bom("equip") * junto, refine: dr.refine * bom("pedra") * junto, potHp: dr.potHp * bom("pocao") * junto, potMp: dr.potMp * bom("pocao") * junto } } : m.sim.tpl;
    const c: Corpse = { id: this.A.corpseId++, mob: m, name: m.sim.tpl.name, x: m.x, z: m.z, t: SACO_S, gold: m.stole ?? 0, items: [] };
    // chefe: todo mundo que lutou concorre, do que mais tirou vida pro que menos tirou
    const falta = atrasadas(pra.ch.d.equip, pra.ch.d.level, m.sim.level, pra.ch.d.cls);
    const dentro = this.A.isolada || m.home[0] >= CAVERNA_X, chefe = this.A.varios && !!m.sim.tpl.boss, lutou = chefe ? this.A.participou(m) : [], paraQuem = () => (lutou.length > 1 ? this.rng.pick(lutou).ch.d.cls : pra.ch.d.cls);
    for (const d of rollDrops(tpl, m.sim.level, lv, paraQuem(), this.rng, () => this.ch.uid(), bom("essencia") * junto, lutou.length > 1 ? [] : falta, time.length ? DA_CLASSE.grupo : DA_CLASSE.so, dentro) as Drop[]) d.kind === "gold" ? (c.gold += Math.round(d.amount * bom("ouro"))) : c.items.push(d.item);
    // chefe da masmorra de grupo larga em dobro
    if (m.sim.tpl.boss && (m.porte?.hp ?? 1) > 1) for (const d of rollDrops(tpl, m.sim.level, lv, paraQuem(), this.rng, () => this.ch.uid(), bom("essencia") * junto, lutou.length > 1 ? [] : falta, time.length ? DA_CLASSE.grupo : DA_CLASSE.so, dentro) as Drop[]) d.kind === "gold" ? (c.gold += d.amount) : c.items.push(d.item);
    if (temCouro(m.sim.tpl)) {
      c.pele = pelesDe(m.sim.tpl);
      c.couro = { id: -c.id, reg: -1, of: "couro", tier: tierCouro(m.sim.level), x: c.x, z: c.z, resta: c.pele, seed: c.id, corpo: c };
    }
    if (m.convocou !== undefined) (c.items = []), (c.gold = 0), delete c.pele, delete c.couro; // invocado no mundo de teste não larga nada
    if (this.A.varios) c.de = [this.eu, ...this.outros.filter((o) => this.companheiro(o) && cheb(o.me.x, o.me.z, m.x, m.z) <= VIEW).map((o) => o.eu)];
    this.corpses.push(c);
    this.mobs.splice(this.mobs.indexOf(m), 1);
    this.drop(m);
    this.vaga(m, true);
    // Maré Verde: o veneno de quem caiu procura outro
    if (m.dots.length && this.buff("mare-verde")) this.passaVeneno(m, 2, this.val("mare-verde"), "mare-verde");
    if (this.ch.d.dons) this.donsNoAbate(m);
    if (this.buff("nao-acabou")) this.mec.ganha(this.buff("nao-acabou")!.v);
    const ferve = this.buff("sangue-ferve");
    if (ferve) for (const b of this.buffs) if (b === ferve || b.id === "furia") b.t = Math.min(b.max, b.t + 3);
    if (this.ch.passive("sangue-quente") && !this.me.dead) {
      this.heal(skillVal(SKILL["sangue-quente"], this.ch.trainLv("sangue-quente")) / 100, true);
      for (let i = 0; i < 6; i++) this.teach("sangue-quente", m); // abate é bem mais raro que golpe
    }
    if (this.ch.poder === "calada" && !this.me.dead) {
      this.heal(0.06, true);
      this.ch.impeto ? (this.ch.d.mp = Math.min(100, this.ch.d.mp + 6)) : this.ch.ganhaMp(this.ch.stats.mpMax * 0.06);
      this.events.push({ k: "poder", id: "calada", mob: m });
    }
    // saque: no chefe, equipamento vai no dado entre quem lutou. No grupo, o raro pra cima. O resto se divide, começando por quem mais tirou vida
    const juntos = lutou.length > 1 ? lutou : this.A.varios ? [this, ...this.outros.filter((o) => c.de!.includes(o.eu))].sort((a, b) => (m.deu?.get(b.eu) ?? 0) - (m.deu?.get(a.eu) ?? 0)) : [this];
    if (lutou.length > 1) c.items = c.items.filter((it) => !(itemTpl(it.tpl).slot && this.sorteiaEntre?.(lutou.map((W) => W.eu), it)));
    else if (this.sorteia) c.items = c.items.filter((it) => !(it.grade && it.grade !== "comum" && it.grade !== "encantado" && this.sorteia!(it)));
    if (juntos.length > 1 && (lutou.length > 1 || !this.livre?.())) {
      const l = juntos.map((W): [string, Parte] => [W.eu, { gold: Math.floor(c.gold / juntos.length), items: [] }]);
      l[0][1].gold += c.gold % juntos.length;
      c.items.forEach((it, i) => l[i % l.length][1].items.push(it));
      (c.partes = new Map(l)), (c.de = undefined), (c.gold = 0), (c.items = []);
    }
    for (const o of this.outros) {
      const p = juntos.includes(o) ? c.partes?.get(o.eu) : null;
      if (p && (p.gold || p.items.length)) o.events.push({ k: "log", text: `Sua parte de ${c.name}: ${[...(p.gold ? [`${p.gold} de ouro`] : []), ...p.items.map((i) => itemTpl(i.tpl).name + (i.qty > 1 ? ` ×${i.qty}` : ""))].join(", ")}.`, color: "#5ae85a" });
      else if (!juntos.includes(o) && m.deu?.get(o.eu) && temSaque(c)) o.events.push({ k: "log", text: `A sacolinha de ${c.name} é de ${this.ch.d.name}, que causou mais dano.`, color: "#cfc4a8" });
    }
    const nvXp = m.sim.level - (m.sim.tpl.feroz ? FEROZ_CONTA : 0), rende = xpPorNivel(lv, nvXp);
    if (rende < 1 && !this.fracos.has(nvXp) && lv < MAX_LEVEL) this.fracos.add(nvXp), this.events.push({ k: "log", text: `${m.sim.tpl.name} está abaixo do seu nível: rende só ${Math.round(rende * 100)}% da experiência.`, color: "#cfc4a8" });
    const xp = Math.round((this.reparte ? this.reparte(bruto, nvXp) : Math.max(1, bruto * rende)) * (1 + (this.ch.petisco?.xp ?? 0) / 100));
    this.ch.gainXp(xp);
    if (m.sim.tpl.boss && m.sim.tpl.desafio) (this.ch.d.dia ??= {})[m.sim.tpl.id] = hoje();
    this.events.push({ k: "kill", mob: m, xp, corpse: c.partes ? { ...c, ...c.partes.get(this.eu)! } : c });
    B.onDeath(this, m);
  }

  // veneno que pula pra quem está perto e ainda não tem
  // o Bote sem o lobo por perto: ele vem, salta e vai embora
  private chamaLobo() { const s = SKILL.lobo, n = this.ch.skillLv("lobo"); if (n) this.buffs.push({ id: "lobo", name: s.name, t: LOBO.bote, max: LOBO.bote, v: skillVal(this.ch.comArma(s), n), pt: LOBO.cada }); }
  // o lobo e a matilha: mordem o alvo. Não são bichos do mapa: ninguém os ataca, e eles não seguram ninguém
  private lobos(dt: number, q: Mob | null) {
    const b = this.buff("lobo"), M = this.buff("matilha"), me = this.me, bom = (r: number) => !!q && q.sim.state !== "dead" && !q.sim.hide && !q.under && this.combatT > 0 && cheb(q.x, q.z, me.x, me.z) <= r;
    if (b && (b.pt = (b.pt ?? 0) - dt) <= 0) {
      if (!bom(LOBO.longe)) b.pt = 0.25;
      else {
        b.pt = LOBO.cada * (this.buff("uivo") ? 0.5 : 1);
        this.events.push({ k: "pulso", id: "lobo", x: q!.x, z: q!.z, mob: q! });
        this.pendingHit.push({ mob: q!, t: 0.28, power: b.v / 100, skill: true, odio: 0.3 });
      }
    }
    if (M && (M.pt = (M.pt ?? 0) - dt) <= 0) {
      if (!bom(LOBO.longe)) M.pt = 0.25;
      else {
        M.pt = LOBO.matilha;
        const l = this.alvos.filter((o) => o.sim.state !== "dead" && !o.sim.hide && !o.under && (o === q || o.angry || o.gente || o.group === q!.group) && cheb(o.x, o.z, q!.x, q!.z) <= LOBO.volta);
        this.events.push({ k: "pulso", id: "matilha", x: q!.x, z: q!.z, mob: q!, r: LOBO.volta });
        for (const o of l) this.pendingHit.push({ mob: o, t: 0.26, power: M.pw!, skill: true, area: !o.gente, n: l.length, act: { done: true, id: "matilha" } });
      }
    }
  }
  private passaVeneno(m: Mob, R: number, k: number, id: string) {
    const l = m.dots.filter((q) => !q.brasa && !q.passou && q.t > 1);
    if (!l.length) return;
    for (const q of this.alvos) if (q !== m && q.sim.state !== "dead" && !q.under && q.angry && !q.dots.some((d) => !d.brasa) && cheb(q.x, q.z, m.x, m.z) <= R) {
      for (const d of l) q.dots.push({ ...d, t: Math.max(3.2, d.t), tick: 1, power: d.power * k, fio: undefined });
      this.events.push({ k: "pulso", id, x: m.x, z: m.z, mob: q });
    }
    if (id === "peconha") for (const d of l) d.passou = true;
  }

  // dano que passa pela defesa (veneno, fogo no chão)
  soak(n: number, magic = false, corte = 1) {
    return ((n * 100) / (100 + this.ch.stats.def / corte)) * (magic ? 1 - this.ch.stats.mres / 100 : 1);
  }
  // vida que some aos poucos: não erra nem bloqueia
  burn(n: number, by: string) {
    if (this.me.dead) return;
    this.combatT = Math.max(this.combatT, 3);
    if (!this.chan?.conj) this.stopChan();
    n = this.ward(Math.max(1, Math.round(n * this.couraca)));
    if (!n) return;
    this.events.push({ k: "burn", n });
    if (this.ch.takeDamage(n) && !this.endure()) this.fall(by);
  }
  // Muralha de Fé: dentro do cercado de luz
  private cercado() {
    const z = this.zoneFx.find((q) => q.id === "muralha-fe" && cheb(this.me.x, this.me.z, q.x, q.z) <= q.r);
    return z ? Math.min(0.75, z.v! / 100) : 0;
  }
  // Manto de Luz: segura o dano até acabar a força dele
  private ward(n: number) {
    const b = this.buff("peso-ferro") ?? this.buff("manto") ?? this.buff("veu");
    if (!b?.pool || n <= 0) return n;
    const k = Math.min(b.pool, n);
    if ((b.pool -= k) <= 0) this.buffs = this.buffs.filter((q) => q !== b);
    return n - k;
  }
  // Teimosia: ia cair, ficou de pé com um resto de vida
  private endure() {
    const v = this.val("teimosia");
    if (!v) return false;
    this.buffs = this.buffs.filter((b) => b.id !== "teimosia");
    this.ch.d.hp = Math.max(1, Math.round(this.ch.stats.hpMax * v));
    this.events.push({ k: "endure" });
    return true;
  }
  // devolve o golpe na hora
  private riposte(m: Mob, power: number, t: number) {
    this.pendingHit.push({ mob: m, t, power, act: { done: false } });
    this.events.push({ k: "riposte", id: m.id });
  }
  // devolve o dano, ou −1 se não pegou; `mark` = golpe avisado no chão: ficou, levou; `magic` = a resistência mágica segura
  hitMe(m: Mob, k = 1, mark = false, magic = false): number {
    const s = this.ch.stats, me = this.me;
    if (me.dead) return -1;
    this.ultimo = m;
    const k0 = k;
    if (mark && (m.porte?.atk ?? 1) > 1) k *= AVISADO;
    if (this.pesado(m) && !mark) k *= esmaga(m.sim.level, (s.def / (s.corte ?? 1)) * (PAPEL_DE[this.ch.d.cls] === "tanque" ? 1 : SEM_PLACA), m.sim.tpl.deGrupo ? 4 : 6);
    k *= B.dealt(this, m) * (this.st.expose ? 1.25 : 1) * (this.pesado(m) || m.gente ? 1 : acima(this.ch.d.level, m.sim.level).leva);
    if (mark && m.sim.tpl.boss && !m.gente && !this.pesado(m)) k *= VERMELHO_SO; // no chefe do mapa o peso da luta é o golpe comum
    const vermelho = mark && m.sim.tpl.boss && !m.gente ? s.hpMax * (this.pesado(m) ? VERMELHO : vermelhoSo(m.sim.level)) * k0 * Math.min(1, (m.sim.level + 1) / this.ch.d.level) ** 2 : 0;
    const r = rollHit({ atk: m.sim.stats.atk, acc: mark && m.sim.tpl.moves ? m.sim.stats.acc * 1.5 : m.sim.stats.acc, critRate: 5, critDmg: 50, pen: m.sim.tpl.boss && (!m.sim.tpl.t?.pulso || m.sim.tpl.deGrupo) ? furaDeChefe(s.def / (s.corte ?? 1)) : 0, corte: m.sim.stats.corte }, { def: s.def, eva: s.eva, block: this.bloqueio }, m.sim.tpl.power * k, this.rng);
    if (vermelho && (r.miss || r.dmg < vermelho)) (r.miss = false), (r.dmg = Math.round(vermelho)); // chefe de masmorra de grupo: ficou no aviso, sente, com qualquer armadura
    return this.golpeado(m, r, magic);
  }
  // chance de segurar no escudo (0 sem escudo)
  get bloqueio() { const b = this.ch.stats.block; return b && Math.min(CAPS.block!, b + this.val("bencao") * 100); }
  // o golpe (de monstro ou de gente) contra tudo que esta pessoa tem pra se defender
  private golpeado(m: Mob, r: HitResult, magic: boolean): number {
    const s = this.ch.stats, me = this.me;
    // Pausa: nada acerta
    if (this.buff("pausa") || (this.buff("corpo-mole") && this.rng.chance(Math.min(0.8, this.val("corpo-mole"))))) (r.miss = true), (r.dmg = 0), (r.blocked = false);
    // Passo do Vento e Névoa: o golpe passa longe
    if (!r.miss && ((this.buff("vento") && this.rng.chance(this.val("vento"))) || this.zoneFx.some((z) => z.id === "nevoa" && cheb(m.x, m.z, z.x, z.z) <= z.r && this.rng.chance(z.v! / 100)))) (r.miss = true), (r.dmg = 0), (r.blocked = false);
    // passo leve: desvia de qualquer golpe
    if (this.ch.passive("passo")) {
      this.teach("passo", m);
      if (!r.miss && this.rng.chance(skillVal(SKILL.passo, this.ch.trainLv("passo")) / 100)) (r.miss = true), (r.dmg = 0), (r.blocked = false);
    }
    // Por um Triz: passa de raspão, e quem bateu se abriu todo
    const triz = !r.miss && this.buff("por-um-triz");
    if (triz) {
      (r.miss = true), (r.dmg = 0), (r.blocked = false);
      this.buffs = this.buffs.filter((b) => b !== triz);
      this.heal(triz.v / 100);
      this.abre(m, BRECHAS);
      this.events.push({ k: "triz", mob: m });
    }
    // casca grossa: ferido, aguenta mais
    if (this.ch.passive("casca") && !r.miss) {
      if (this.ch.d.hp < s.hpMax / 2) r.dmg = Math.round(r.dmg * (1 - skillVal(SKILL.casca, this.ch.trainLv("casca")) / 100));
      this.teach("casca", m);
    }
    if (this.buff("furia")) r.dmg = Math.round(r.dmg * 1.1);
    if (this.ch.d.dons && !r.miss) r.dmg = Math.round(r.dmg * this.donsSegura()), this.ch.dom("cicatrizes") && this.conta("cicatrizes", this.ch.dom("cicatrizes"), 10);
    // aparar: chance de cortar o golpe pela metade
    const parry = !r.miss && !r.blocked && this.ch.passive("aparar") && this.rng.chance(skillVal(SKILL.aparar, this.ch.trainLv("aparar")) / 100);
    r.dmg = Math.round(r.dmg * this.mec.leva * (this.pesado(m) ? DOI_EM_GRUPO : 1) * this.couraca * this.firmeza(m) * (parry ? 0.5 : 1) * (1 - this.val("pele")) * (1 - Math.min(0.75, this.val("muralha"))) * (1 - Math.min(0.5, this.val("hino-muralha"))) * (1 - Math.min(0.5, this.ap("defesa"))) * (1 - this.cercado()) * (1 - Math.min(0.75, this.val("escudo"))) * (m.dullT > 0 ? 1 - m.dullV / 100 : 1) * (magic ? 1 - s.mres / 100 : 1));
    // escudo de mana: parte do dano sai da mana
    if (this.buff("escudo-magico") && r.dmg > 0) {
      const take = Math.min(r.dmg * Math.min(0.8, this.val("escudo-magico")), this.ch.d.mp * 2);
      this.ch.d.mp -= take / 2;
      r.dmg = Math.round(r.dmg - take);
      if (this.ch.d.mp < 1) this.buffs = this.buffs.filter((b) => b.id !== "escudo-magico");
    }
    m.bateu = (m.bateu ?? 0) + r.dmg; // a Confissão cobra
    const full = r.dmg;
    r.dmg = this.ward(r.dmg);
    this.events.push({ k: "dmg", who: "me", n: r.dmg, crit: r.crit, miss: r.miss, blocked: r.blocked, parry, soaked: full - r.dmg || undefined });
    this.combatT = 6;
    if (!this.chan?.conj) this.stopChan(); // apanhar não atrapalha a conjuração
    if (this.montado && !r.miss) {
      this.pancadas = [...this.pancadas.filter((t) => this.time - t < JANELA_CAIR), this.time];
      if (this.pancadas.length >= GOLPES_CAIR) this.apeia(true);
    }
    if (r.blocked) this.teach("escudo", m);
    if (!r.miss && this.ch.passive("aparar")) this.teach("aparar", m);
    const cloth = ROUPA[this.ch.d.cls], soft = cloth === "couro-leve" || cloth === "casaco-estrada" || cloth === "couro-silencioso" || cloth === "tecido-runico" || cloth === "vestes-bentas"; // couro e tecido treinam até quando o golpe passa
    if ((soft || !r.miss) && this.ch.passive(cloth) && this.ch.d.equip.chest) this.teach(cloth, m);
    // troco: a habilidade responde a todo golpe de perto; a passiva, só quando apara
    if (!r.miss && cheb(m.x, m.z, me.x, me.z) <= 1 && m.sim.state !== "dead") {
      if (this.buff("contra")) this.riposte(m, this.val("contra"), 0.16);
      if (parry && this.ch.passive("contragolpe")) {
        this.teach("contragolpe", m);
        if (this.rng.chance(skillVal(SKILL.contragolpe, this.ch.trainLv("contragolpe")) / 100)) this.riposte(m, 1, 0.22);
      }
    }
    if (!this.target && !this.largou && !this.buff("cortina") && this.ton?.id !== "sombra" && !me.path.length && !me.dir[0] && !me.dir[1]) this.target = m; // revida
    if (r.miss) return -1;
    if (r.blocked && r.dmg < this.ch.d.hp && this.ch.passive("fe")) {
      this.teach("fe", m);
      this.heal(skillVal(SKILL.fe, this.ch.trainLv("fe")) / 100, true);
    }
    this.mec.apanhou();
    if (this.ch.takeDamage(r.dmg) && !this.endure()) m.gente && emDuelo(this, m.gente) ? ((this.ch.d.hp = 1), this.fimDoDuelo(m.gente)) : this.fall(m.sim.tpl.name, m.gente); // no duelo ninguém morre
    return r.dmg;
  }
  // sair do jogo no meio de uma briga com gente é cair pra quem estava batendo
  foge() { if (!this.me.dead && this.pvpT > 0 && this.algoz && this.algoz.A === this.A) (this.ch.d.hp = 0), this.fall(this.algoz.ch.d.name, this.algoz); }
  // caiu pra outro jogador com o nome sujo: parte do que leva fica no chão, e quem derrubou tem a vez
  private perde(quem: TileWorld): number {
    const d = this.ch.d, q = quedaDe(d.rep ?? 0, d.inv.length, () => this.rng.next()), itens: ItemInstance[] = [];
    if (!repDe(d.rep)) return 0;
    for (let i = 0; i < q.itens && d.inv.length; i++) itens.push(d.inv.splice(Math.floor(this.rng.next() * d.inv.length), 1)[0].item);
    const veste = Object.keys(d.equip) as (keyof typeof d.equip)[];
    if (q.peca && veste.length) { const k = this.rng.pick(veste); itens.push(d.equip[k]!), delete d.equip[k], this.ch.recompute(); }
    if (!itens.length) return 0;
    const { x, z } = this.me, id = this.A.corpseId++;
    this.corpses.push({ id, mob: ninguem(id, x, z), name: `Pertences de ${d.name}`, x, z, t: SACO_S, gold: 0, items: itens, chao: true, de: [quem.eu, ...quem.outros.filter((o) => quem.companheiro(o) && cheb(o.me.x, o.me.z, x, z) <= VIEW).map((o) => o.eu)] });
    return itens.length;
  }
  private fall(by: string, quem?: TileWorld) {
    const jogo = !!this.disputa; // na arena ninguém perde nada, e não conta pra honra nem reputação
    if (quem && !jogo) this.A.derrubou?.(quem, this);
    const levou = quem && !jogo ? this.perde(quem) : 0;
    if (this.duelo) this.fimDoDuelo(rivalDe(this)); // um monstro se meteu
    this.me.dead = true;
    this.stop();
    this.target = null;
    this.buffs = this.buffs.filter((b) => COMUNS.has(b.id)); // o reforço comum passa pela morte
    this.apoios.cai();
    this.mec.zera();
    this.bear(0);
    this.props = [];
    this.blasts = [], this.esferas = [];
    this.queued = null;
    this.zoneFx = [];
    this.pendingHit = [];
    this.calm();
    const brigavam = this.mobs.filter((q) => q.angry && q.sim.tpl.boss && (q.dono === this || !this.A.varios));
    if (this.A.varios) this.A.esquece(this, true);
    else for (const q of this.mobs) if (q.angry) (q.angry = false), this.A.guarda(q, this.time);
    for (const q of this.A.feridos(brigavam)) this.events.push({ k: "conta", text: `${q.sim.tpl.name} continua com a vida que ficou por ${Math.round((q.lembra! - this.time) / 60)} minutos. Dá tempo de voltar.` });
    (this.pvpT = 0), (this.algoz = null), limpa(this.A.vulto(this));
    this.events.push({ k: "die", by, loss: quem || jogo ? 0 : this.ch.die(), ...((quem || jogo) && { gente: true, itens: levou }), ...(jogo && { arena: true }) }); // pra jogador não se perde experiência
    if (quem?.ch.passive("sangue-quente") && !quem.me.dead) quem.heal(skillVal(SKILL["sangue-quente"], quem.ch.trainLv("sangue-quente")) / 100);
  }
  // tira do jogador tudo que os monstros deixaram
  calm() {
    this.st = {};
    this.imm = {};
    this.bleed = [];
    this.pools = [];
    this.hurts = [];
    this.slowT = 0;
  }
  // sair do jogo não gasta o reforço comum: volta com o tempo que faltava
  guardaReforcos() { this.ch.d.reforcos = [...this.buffs, ...this.apoios.l.filter((q) => !q.de)].filter((b) => COMUNS.has(b.id) && b.t > 5).map((b) => [b.id, Math.round(b.t)]); }
  voltaReforcos() {
    for (const [id, t] of this.ch.d.reforcos ?? []) { const s = SKILL[id], n = s && COMUNS.has(id) ? this.ch.skillLv(id) : 0, v = n && skillVal(this.ch.comArma(s), n), q = Math.min(t, COMUM_S); if (n > 0 && !this.buff(id)) IGUAL_PRA_TODOS.has(id) ? this.apoios.recebe({ ...monta(id, v, COMUM_S, ""), t: q }) : this.buffs.push({ id, name: s.name, t: q, max: COMUM_S, v }); }
    delete this.ch.d.reforcos;
  }
  // rodada nova da arena: de pé, inteiro, sem recarga nem nada que tenha ficado da outra
  rodada(x: number, z: number) {
    this.stop(), this.stopChan(), this.soltaAlvo(), this.calm();
    (this.me.dead = false), (this.buffs = []), this.apoios.zera(), this.mec.zera(), (this.props = []), (this.blasts = []), (this.esferas = []), (this.zoneFx = []), (this.pendingHit = []), (this.queued = null), (this.ton = null), (this.ch.gole = null), this.bear(0);
    for (const k of Object.keys(this.cds)) delete this.cds[k];
    (this.gcd = this.potCd = this.tonCd = this.combatT = this.pvpT = 0), (this.algoz = null), limpa(this.A.vulto(this));
    this.ch.recompute(), (this.ch.d.hp = this.ch.stats.hpMax), (this.ch.d.mp = this.ch.d.cls === "guerreiro" ? 0 : this.ch.stats.mpMax);
    this.moveTo(x, z);
  }
  respawn(x: number, z: number) {
    this.caiu = floorAt(this.me.x, this.me.z) >= 0;
    this.me.dead = false;
    this.me.facing = Math.PI;
    this.ch.revive();
    this.moveTo(x, z);
  }
  // o quadrado livre mais perto, a pé, até 3 passos: quem chega não cai em cima de morador, inimigo ou outro jogador (dono, 02/01/2027: pedras com gente empilhada).
  // Tudo cheio de jogador em volta: aí sim divide o quadrado, mas nunca com parede ou morador
  private vagaPerto(x: number, z: number): [number, number] {
    const outro = (a: number, b: number) => this.A.jogadores.some((w) => w !== this && !w.me.dead && w.me.x === a && w.me.z === b), q: [number, number][] = [[x, z]], foi = new Set([x + "," + z]);
    let serve: [number, number] | null = null;
    for (let h = 0; h < q.length; h++) {
      const [a, b] = q[h];
      if (this.cabe(a, b) && (!h || !this.map.portal?.(a, b))) { if (!outro(a, b)) return [a, b]; serve ??= [a, b]; }
      for (const [dx, dz] of DIRS) { const c = a + dx, d = b + dz, k = c + "," + d; if (foi.has(k) || cheb(c, d, x, z) > 3 || this.map.blocked(c, d) || this.map.portal?.(c, d) || (!this.map.blocked(a, b) && !this.open(a, b, dx, dz))) continue; foi.add(k), q.push([c, d]); }
    }
    return serve ?? [x, z];
  }
  // põe o jogador num quadrado na hora (escada, renascimento, retorno); se tiver alguém lá, ao lado
  moveTo(x: number, z: number) {
    const m = this.me;
    if (this.A.jogadores.includes(this)) this.levantaPe(m); // voltando de fora, aquele quadrado já pode ser de outro
    else this.A.entra(this);
    [x, z] = this.vagaPerto(x, z);
    m.x = m.fx = x;
    m.z = m.fz = z;
    m.t = 1;
    this.poePe(m);
    this.stop();
    this.target = null;
    if (!this.A.varios) this.marks = [];
    this.calm();
    if (!this.A.varios) for (const q of this.mobs) if (cheb(q.x, q.z, x, z) > VIEW) q.angry = false;
    this.glide(m, 0);
  }

  // ------------------------------------------------------------------ um tique
  // Sozinho, roda tudo na ordem de sempre. No servidor quem chama as mesmas partes é a Arena, uma vez por jogador
  update(dt: number) {
    this.A.time += dt;
    pulsa(this, dt);
    this.jaz.update(dt);
    this.mec.update(dt);
    this.updateMe(dt);
    for (const m of [...this.mobs]) {
      const d = cheb(m.x, m.z, this.me.x, this.me.z);
      if (d < VIEW || m.angry) this.escolhe(m), this.updateMob(m, dt, m.foco ? cheb(m.x, m.z, m.foco.w.x, m.foco.w.z) : d);
    }
    this.meusGolpes(dt);
    for (const q of [...this.marks]) this.cai(q, dt);
    this.meuChao(dt);
    this.corposEVagas(dt, [this]);
  }
  minhaVez(dt: number) {
    if (this.protT > 0) this.protT = Math.max(0, this.protT - dt);
    if (this.pvpT > 0) this.pvpT = Math.max(0, this.pvpT - dt);
    { const o = this.target?.gente; if (o && !this.duelo && (o.escondido || !hostil(this, o))) this.target = null; } // correu pra cidade, sumiu ou caiu
    if (!this.pocaoPesa) for (const g of ["pocao-vida", "pocao-mana"] as const) if (this.cds[g] > MANA_S) this.cds[g] = Math.min(this.cds[g], this.esperaDaPocao(g)); // acabou a briga: volta a ser um piscar
    pulsa(this, dt);
    this.mec.update(dt);
    this.updateMe(dt);
  }
  vezDele(m: Mob, dt: number) {
    const d = cheb(m.x, m.z, this.me.x, this.me.z);
    if (d < VIEW || m.angry) this.updateMob(m, dt, d);
  }
  // este monstro quieto notaria você daqui?
  repara(m: Mob) {
    const d = cheb(m.x, m.z, this.me.x, this.me.z);
    return d <= 10 && !this.me.dead && !m.volta && d <= this.notice(m) && this.sees(m.x, m.z, this.me.x, this.me.z);
  }
  // o que já saiu da mão (dele e sua) e está pra acertar
  private pegos(x: number, z: number, r: number) { return this.alvos.filter((m) => m.sim.state !== "dead" && cheb(m.x, m.z, x, z) <= r); }
  meusGolpes(dt: number) {
    for (const h of [...this.hurts]) {
      if ((h.t -= dt) > 0) continue;
      this.hurts.splice(this.hurts.indexOf(h), 1);
      if (h.em) { h.em.leva(h.mob, h.power * h.mob.sim.tpl.power); continue; }
      const n = this.hitMe(h.mob, h.power, false, h.magic);
      if (n >= 0 && h.fx) B.apply(this, h.mob, h.fx, n);
    }
    for (const h of [...this.pendingHit]) {
      if ((h.t -= dt) > 0) continue;
      this.pendingHit.splice(this.pendingHit.indexOf(h), 1);
      this.hitMob(h.mob, h.power, h);
      // golpe largo: quem está colado no alvo (e já está na briga, ou é do bando dele) leva uma parte
      if (h.largo) for (const m of this.alvos.filter((q) => q !== h.mob && !q.gente && q.sim.state !== "dead" && !q.sim.hide && cheb(q.x, q.z, h.mob.x, h.mob.z) <= 1 && (h.vaza || cheb(q.x, q.z, this.me.x, this.me.z) <= 2) && (q.angry || q.group === h.mob.group)).slice(0, LARGO_MAX)) this.hitMob(m, h.power * h.largo, { area: true, skill: !h.auto, tint: h.tint });
    }
    for (const b of [...this.esferas]) {
      if ((b.t -= dt) > 0) continue;
      const [x, z] = b.tiles[b.i] ?? [1e9, 1e9]; b.t += b.pace;
      // toca quem está no quadrado, ou passando rente a ele
      for (const m of [...this.alvos]) if (m.sim.state !== "dead" && !b.vistos.has(m) && (cheb(m.x, m.z, x, z) === 0 || Math.hypot(m.pos.x - x, m.pos.z - z) < 1.35)) b.vistos.add(m), this.hitMob(m, b.power, { ...b.o, n: b.vistos.size });
      if (++b.i >= b.tiles.length) this.esferas.splice(this.esferas.indexOf(b), 1);
    }
    for (const b of [...this.blasts]) {
      // o inimigo anda enquanto ela vem: sem ir atrás, caía onde ele estava, e quem corre pra cima do mago nunca era pego
      if (b.mob && b.mob.sim.state !== "dead" && cheb(b.mob.x, b.mob.z, b.x, b.z) <= 3) (b.x = b.mob.x), (b.z = b.mob.z);
      if ((b.t -= dt) > 0) continue;
      this.blasts.splice(this.blasts.indexOf(b), 1);
      const R = b.r ?? (b.id === "bola" && this.alvos.some((m) => m.sim.state !== "dead" && m.elem && m.elem !== "fogo" && cheb(m.x, m.z, b.x, b.z) <= 1) ? BOLA_LARGA : 1);
      this.events.push({ k: "burst", id: b.id, x: b.x, z: b.z, r: R });
      const pega = this.pegos(b.x, b.z, R);
      for (const m of pega) this.hitMob(m, b.power, { ...b.o, n: pega.length });
    }
    this.updateProps(dt);
  }
  cai(q: Marca, dt: number) {
    if ((q.t -= dt) > 0) return;
    this.marks.splice(this.marks.indexOf(q), 1);
    if (q.kind !== "boom" && (q.mob.sim.state === "dead" || q.mob.stun > 0)) return; // atordoar corta o golpe
    this.land(q);
  }
  // o que você deixou no chão
  meuChao(dt: number) {
    for (const z of this.zoneFx) {
      z.t -= dt;
      if (z.pulsa?.segue) this.me.dead ? (z.t = 0) : ((z.x = this.me.x), (z.z = this.me.z));
      if ((z.tick -= dt) > 0) continue;
      if (z.pisa) {
        z.tick = 0.1;
        for (const m of [...this.alvos]) {
          if (m.sim.state === "dead" || m.under || cheb(m.x, m.z, z.x, z.z) > z.r || z.t > (z.pisa.get(m) ?? 1e9)) continue;
          z.pisa.set(m, -1), (m.slowT = Math.max(m.slowT, z.slow));
          this.events.push({ k: "pulso", id: z.id!, x: m.x, z: m.z, mob: m }), this.hitMob(m, z.power, { area: true, elem: z.elem, n: z.pisa.size });
        }
        continue;
      }
      // área que fere bate duas vezes por segundo (cada uma com metade); a que cura, uma. A de pulso tem o ritmo dela
      const meia = !!z.power && !z.cura && !z.pulsa;
      z.tick = z.pulsa ? z.pulsa.cada : meia ? 0.5 : 1;
      if (z.pulsa?.cresce) z.r++;
      if (z.pulsa) this.events.push({ k: "pulso", id: z.id!, x: z.x, z: z.z, r: z.r, n: z.pulsa.cresce ? z.r : undefined });
      if (z.cura && !this.me.dead && cheb(this.me.x, this.me.z, z.x, z.z) <= z.r) this.heal(z.cura / 100, true);
      if (z.cura) for (const a of this.aliados) if (a.grupo() && !a.vida().caido && cheb(a.w.x, a.w.z, z.x, z.z) <= z.r) a.cura((z.cura / 100) * (CURA_ALIADO[this.ch.d.cls] ?? 1));
      const pega = this.pegos(z.x, z.z, z.r).filter((m) => !z.cruz || m.x === z.x || m.z === z.z);
      for (const m of pega) {
        if (z.slow && !m.under) m.slowT = Math.max(m.slowT, z.slow);
        if (z.power) this.hitMob(m, z.power * (meia ? 0.5 : 1), { area: true, elem: z.elem, act: z.act, n: pega.length });
      }
      if (z.act?.done && !z.pulsa) z.act = undefined; // só a primeira leva que pega alguém
    }
    this.zoneFx = this.zoneFx.filter((z) => z.t > 0);
  }
  // corpos somem, masmorra esvazia e enche, quem morreu volta pro ninho
  corposEVagas(dt: number, l: TileWorld[]) {
    for (const c of [...this.corpses]) {
      if (l.some((W) => W.chan?.ponto?.corpo === c)) c.t = Math.max(c.t, 6); // com a faca nele, o corpo espera
      if (c.de && c.t < SOBRA_S) c.de = undefined; // ninguém veio buscar: fica pra quem passar
      if (!temSaque(c)) c.t = Math.min(c.t, c.chao ? 1 : COURO_S);
      c.t -= temSaque(c) || c.chao ? dt : c.pele ? dt * 2 : dt * 9; // vazio some logo
      jaz(c, dt, c.t > 1.4 && temCorpo(c));
      if (c.t <= 0) {
        this.corpses.splice(this.corpses.indexOf(c), 1);
        this.events.push({ k: "despawn", id: c.mob.id });
      }
    }
    for (const W of l) W.ondeEstou();
    for (const r of [...this.respawns])
      if (this.time >= r.at && this.cheia(this.zones[r.zone].dentro)) {
        this.respawns.splice(this.respawns.indexOf(r), 1);
        const z = this.zones[r.zone];
        if ((z.in || z.mix || z.dentro ? !this.mobs.some((m) => m.zone === r.zone) : this.mobs.filter((m) => m.zone === r.zone).length < z.groups * z.groupSize[1]) && !this.spawnGroup(r.zone)) this.respawns.push({ zone: r.zone, at: this.time + (z.in || z.mix ? 3 : 5) }); // jogador em cima do lugar: tenta de novo
      }
  }
  private ondeEstou() {
    const f = floorAt(this.me.x, this.me.z), aqui = f < 0 ? null : FLOORS[f].name;
    if (aqui === this.lugar) return;
    if (this.lugar) {
      const min = this.caiu ? VOLTA_MORTO : VOLTA_SAIU;
      this.fora.set(this.lugar, this.time + min * 60);
      if (!this.A.comum && this.respawns.some((r) => this.zones[r.zone].dentro === this.lugar)) this.events.push({ k: "conta", text: `${this.lugar}: o que você limpou continua limpo por ${min} minutos. Depois disso, tudo volta.` });
    }
    if (aqui) this.fora.delete(aqui);
    (this.lugar = aqui), (this.caiu = false);
  }

  // armadilha e totem
  private updateProps(dt: number) {
    for (const p of [...this.props]) {
      p.t -= dt;
      p.age += dt;
      const near = (R: number) => this.alvos.filter((m) => m.sim.state !== "dead" && cheb(m.x, m.z, p.x, p.z) <= R);
      if (p.kind === "espinhos") {
        const l = p.age > 0.8 ? near(1) : [];
        if (l.length) {
          p.t = 0;
          this.events.push({ k: "trap", x: p.x, z: p.z });
          const act: Act = { done: false };
          for (const m of l) this.hitMob(m, p.power, { root: p.root, skill: true, act });
          const volta = this.ch.dom("mao-armadilha"); if (volta && this.cds.sumico) this.cds.sumico = Math.max(0.1, this.cds.sumico - volta);
        }
      } else if (p.kind === "sino-vigilia" && (p.tick -= dt) <= 0) {
        p.tick = SINO.cada;
        const R = SKILL["sino-vigilia"].range!;
        this.events.push({ k: "pulso", id: "sino-vigilia", x: p.x, z: p.z, r: R });
        if (!this.me.dead && cheb(this.me.x, this.me.z, p.x, p.z) <= R) this.heal(p.power / 100, true);
        for (const a of this.aliados) if (a.grupo() && !a.vida().caido && cheb(a.w.x, a.w.z, p.x, p.z) <= R) a.cura((p.power / 100) * (CURA_ALIADO.clerigo ?? 1));
      } else if (p.kind === "totem-pedra" && (p.tick -= dt) <= 0) {
        p.tick = 3;
        this.events.push({ k: "pulso", id: "totem-pedra", x: p.x, z: p.z, r: 2 });
        for (const m of near(2)) this.pendingHit.push({ mob: m, t: 0.16, power: p.power, skill: true, act: { done: true }, ...(m.sim.tpl.boss ? { slow: 2 } : { stun: SKILL["totem-pedra"].stun }) });
      } else if (p.kind === "totem-brasa" && (p.tick -= dt) <= 0) {
        p.tick = 1;
        for (const m of near(2)) this.events.push({ k: "shot", id: m.id, t: 0.18, kind: "totem-brasa", n: p.id }), this.hitMob(m, p.power);
        const v = SKILL["totem-brasa"].val ? skillVal(SKILL["totem-brasa"], this.ch.skillLv("totem-brasa")) / 100 : 0; // no molde clássico, o calor dele também cura
        if (v && !this.me.dead && cheb(this.me.x, this.me.z, p.x, p.z) <= 2) this.heal(v, true);
        if (v) for (const a of this.aliados) if (a.grupo() && !a.vida().caido && cheb(a.w.x, a.w.z, p.x, p.z) <= 2) a.cura(v);
      }
    }
    this.props = this.props.filter((p) => p.t > 0);
  }

  private arrive() {
    const m = this.me, g = m.goal, r = m.reach;
    m.goal = m.reach = null;
    if (g && r && cheb(m.x, m.z, r.x, r.z) <= Math.max(1, r.r)) {
      this.face(m, r.x, r.z);
      g();
    }
  }

  // parado usando algo: andar, marcar alvo ou apanhar interrompe
  // já do lado dele: começa a trabalhar
  colheAqui(p: Ponto) {
    if (p.corpo ? !this.corpses.includes(p.corpo as Corpse) || !p.corpo.pele : !this.jaz.pontos.includes(p)) return;
    if (this.combatT > 0) return;
    this.apeia();
    this.stop();
    this.face(this.me, p.x, p.z);
    this.chan = { id: "colher-" + p.of, t: 0, max: this.jaz.tempo(this.ch, p), ponto: p };
  }
  // vai até o ponto e trabalha nele até se esgotar
  coleta(p: Ponto) {
    const m = this.me, warn = (text: string) => this.events.push({ k: "warn", text });
    if (m.dead) return;
    const nao = this.jaz.impede(this.ch, p);
    if (nao) return warn(nao);
    // a briga acabou se ninguém por perto está atrás do jogador
    if (this.combatT > 0 && this.mobs.some((q) => q.angry && q.sim.state !== "dead" && cheb(q.x, q.z, m.x, m.z) < 12)) return warn("Só fora de luta.");
    this.combatT = 0;
    if (this.chan?.ponto === p) return;
    this.target = null;
    const comeca = () => this.colheAqui(p);
    // trabalha de lado sempre que dá: de costas pra câmera, o corpo taparia a ferramenta. Na pesca a linha alcança 3 quadrados
    // couro: ajoelha no flanco do bicho, e a dois quadrados se ele for grande
    const bicho = p.corpo && (p.corpo as Corpse).mob, longe = bicho && bicho.sim.tpl.radius * bicho.sim.tpl.scale >= 0.55 ? 2 : 1, R = p.of === "pesca" ? 3 : longe;
    const custo = (x: number, z: number) => (bicho ? 5 * Math.abs((x - p.x) * Math.sin(bicho.facing) + (z - p.z) * Math.cos(bicho.facing)) / Math.hypot(x - p.x, z - p.z) + (z > p.z ? 2.5 : 0) + (cheb(x, z, p.x, p.z) < longe ? 9 : 0) : z === p.z ? 0 : R > 2 ? (z < p.z ? 0.5 : 2.5) + (Math.abs(x - p.x) > 1 ? 0 : 2.5) : x !== p.x ? 2.5 : 6) + Math.hypot(m.x - x, m.z - z) * (R > 2 ? 1.2 : 0.5);
    const l: [number, number][] = [];
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) if ((i || j) && ((m.x === p.x + i && m.z === p.z + j) || this.free(p.x + i, p.z + j))) l.push([p.x + i, p.z + j]);
    l.sort((a, b) => custo(...a) - custo(...b));
    if (p.of === "pesca" && l.length && !(cheb(m.x, m.z, p.x, p.z) <= R && this.free(m.x, m.z))) {
      // rio: a outra margem parece perto, mas é uma volta pela ponte. Fica com o primeiro lugar a que se chega logo
      const perto = (q: [number, number]) => {
        const c = this.path(m.x, m.z, q[0], q[1], 0, 700), f = c[c.length - 1]; // sem saída, `path` devolve até onde deu
        return f ? f[0] === q[0] && f[1] === q[1] : q[0] === m.x && q[1] === m.z;
      };
      const q = l.slice(0, 24).find(perto);
      if (!q) return warn("Daqui a linha não alcança. Tente da outra margem.");
      l.unshift(q);
    }
    for (const [x, z] of l.slice(0, 3)) {
      const aqui = m.x === x && m.z === z;
      if (aqui && m.t >= 1) return comeca();
      this.walkTo(x, z, 0, comeca);
      if (aqui || m.path.length) return;
      this.events.pop(); // sem caminho por este lado: tenta o próximo
    }
    warn("Não há caminho até lá.");
  }
  private channel(dt: number) {
    const c = this.chan, m = this.me;
    if (!c) return;
    if (c.conj) {
      const q = c.conj.alvo, some = !!q && (q.sim.state === "dead" || !!q.sim.hide || (!!q.gente && !hostil(this, q.gente))); // o duelo acabou no meio da conjuração
      if (((m.dir[0] || m.dir[1] || m.path.length) && !this.fincado) || this.st.stun || m.dead || some) return this.stopChan();
      if ((c.t += dt) < c.max) return;
      this.stopChan();
      this.gcd = 0;
      const era = this.target; if (q) this.target = q;
      this.solta = true;
      this.cast(c.id, c.conj.at);
      this.solta = false;
      if (q && era && era !== q && this.target === q && era.sim.state !== "dead") this.target = era; // marcou outro enquanto conjurava: a marca fica nele
      this.gcd = Math.max(0.15, this.gcd - c.max); // o tempo parado já conta como intervalo: quem não anda, bate no mesmo ritmo de antes
      return;
    }
    if (m.dir[0] || m.dir[1] || m.path.length || this.target || this.combatT > 0) return this.stopChan();
    c.t += dt;
    if (!c.max || c.t < c.max) return;
    if (c.ponto) {
      const r = this.jaz.colhe(this.ch, c.ponto);
      this.events.push({ k: "colheu", ponto: c.ponto, ...r });
      if (r.bau) this.ch.addGold(r.bau);
      if (r.fim || r.cheio) return this.stopChan();
      c.t = 0;
      c.max = this.jaz.tempo(this.ch, c.ponto);
      return;
    }
    this.stopChan();
    this.cds[c.id] = SKILL[c.id].cd;
    if (c.id === "retorno") this.ch.d.retornou = Date.now();
    if (c.id === "socorros") this.heal(0.25 * this.will);
    else this.events.push({ k: "home" });
  }

  // quadrados por segundo, agora
  get vel() {
    return 4.5 * (1 + this.ch.stats.moveSpd / 100) * Math.max(this.buff("corrida") || this.buff("vento") ? 1.3 : 1, this.ton?.id === "vento" ? 1 + this.ton.v / 100 : 1, 1 + this.val("passo-caca"), 1 + this.val("pes-leves"), 1 + this.val("vulto"), 1 + (this.montado?.vel ?? 0) / 100) * (this.slowT > 0 && this.ton?.id !== "vento" ? SLOW : 1) * (this.tiroT > 0 ? (this.buff("passo-caca") ? TIRO_ANDANDO.passoCaca : TIRO_ANDANDO.passo) : 1);
  }
  // o passo: pra onde a tecla manda, pelo caminho marcado, ou atrás do alvo
  // um passo que VOCÊ mandou dar: pra longe do alvo é fuga, e parar não faz correr de volta pro meio do bando; chegando perto dele de novo, a briga segue
  private porVontade(x: number, z: number) {
    const m = this.me, a = this.target; if (!a || (m.x === x && m.z === z)) return;
    const antes = cheb(a.x, a.z, x, z), agora = cheb(a.x, a.z, m.x, m.z);
    if (agora > antes) this.deixa = a; else if (this.deixa === a && agora < antes && agora <= this.range) this.deixa = null;
  }
  protected anda(dt: number) {
    const m = this.me;
    if (this.guiado) return void this.guiado(dt);
    const x0 = m.x, z0 = m.z, manda = !!(m.dir[0] || m.dir[1] || m.path.length);
    this.passa(dt); if (manda) this.porVontade(x0, z0);
  }
  // a passagem pra um mapa acima do nível dele: não pisa, e diz por quê
  private barrT = 0;
  barrado(x: number, z: number): boolean {
    const p = this.map.portal?.(x, z); if (!p?.mapa || entraEm(this.ch.d, p.mapa)) return false;
    if (this.time > this.barrT) (this.barrT = this.time + 2.5), this.events.push({ k: "warn", text: `${NOME_MAPA[p.mapa]} abre no nível ${NV_MAPA[p.mapa]}.` });
    return true;
  }
  private passa(dt: number) {
    const m = this.me;
    if (m.t >= 1 && this.fincado) return;
    if (m.t >= 1 && !this.st.root && this.map.portal) { const q: [number, number] | null = m.dir[0] || m.dir[1] ? [m.x + m.dir[0], m.z + m.dir[1]] : m.path[0] ?? null; if (q && this.barrado(...q)) { this.stop(), (m.dir = [0, 0]), (m.t = 1); return; } }
    if (m.t >= 1 && this.st.root) {
      if (m.path.length || m.goal) this.stop();
      if (m.dir[0] || m.dir[1]) m.facing = Math.atan2(m.dir[0], m.dir[1]);
    } else if (m.t >= 1) {
      const speed = this.vel;
      const [dx, dz] = m.dir;
      if (dx || dz) {
        // tenta a direção pedida; na diagonal bloqueada, escorrega pelo eixo livre
        if (!this.step(m, dx, dz, speed) && !(dx && dz && (this.step(m, dx, 0, speed) || this.step(m, 0, dz, speed)))) {
          // um objeto bem na frente (mesa, barril, tronco): passa de lado em vez de ficar batendo nele
          const lado = !(dx && dz) && this.map.blocked(m.x + dx, m.z + dz) ? [1, -1].find((k) => !this.map.blocked(m.x + dz * k, m.z + dx * k) && this.free(m.x + dx + dz * k, m.z + dz + dx * k)) : undefined;
          if (lado === undefined || !this.step(m, dx + dz * lado, dz + dx * lado, speed)) (m.facing = Math.atan2(dx, dz)), (m.t = 1);
        }
      } else if (m.path.length) {
        const [x, z] = m.path[0];
        if (this.step(m, x - m.x, z - m.z, speed)) m.path.shift();
        else {
          const [ex, ez] = m.path[m.path.length - 1];
          // alguém parou na frente: contorna e volta pro mesmo caminho; só refaz tudo se não houver volta por perto
          const k = Math.min(14, m.path.length - 1), [vx, vz] = m.path[k], volta = k > 5 ? this.path(m.x, m.z, vx, vz, 0, 500) : [], f = volta[volta.length - 1];
          m.path = f && f[0] === vx && f[1] === vz ? volta.concat(m.path.slice(k + 1)) : m.reach ? this.path(m.x, m.z, m.reach.x, m.reach.z, m.reach.r, 60000) : this.path(m.x, m.z, ex, ez, 0, 60000);
          if (!m.path.length || !this.free(m.path[0][0], m.path[0][1])) m.path = [];
          m.t = 1;
        }
        if (!m.path.length && m.goal) this.arrive();
      } else {
        m.t = 1;
        if (m.goal) this.arrive();
        else if (this.target && this.follow && !this.chan?.conj && !this.manso && this.target !== this.deixa && !this.finca && (!this.mecBoss || (this.mecBoss.d.k !== "bomba" && this.mecBoss.d.k !== "redemoinho")) /* fugindo, ele não volta andando sozinho pra cima do chefe */ && this.isca?.m !== this.target && (cheb(this.target.x, this.target.z, m.x, m.z) > this.range || !this.sees(m.x, m.z, this.target.x, this.target.z))) {
          const p = this.path(m.x, m.z, this.target.x, this.target.z, 1, 500);
          if (p.length && this.step(m, p[0][0] - m.x, p[0][1] - m.z, speed)) this.presoT = 0;
          else if ((this.presoT += dt) > 0.8) {
            // cercado e sem passagem até o alvo: bate em quem está na frente
            this.presoT = 0;
            const l = this.alvos.filter((o) => o.angry && !o.sim.hide && cheb(o.x, o.z, m.x, m.z) <= this.range && this.sees(m.x, m.z, o.x, o.z)).sort((a, b) => a.sim.hp - b.sim.hp);
            if (l.length) this.target = l[0];
          }
        }
      }
      if (m.t < 1) this.glide(m, 0); // a sobra do passo já conta neste quadro: anda sem engasgar
    }
  }
  private updateMe(dt: number) {
    const m = this.me, ch = this.ch;
    this.combatT = Math.max(0, this.combatT - dt);
    if (!this.combatT) this.largou = false;
    this.potCd = Math.max(0, this.potCd - dt);
    this.slowT = Math.max(0, this.slowT - dt), (this.tiroT = Math.max(0, this.tiroT - dt));
    this.gcd = Math.max(0, this.gcd - dt), (this.finca = Math.max(0, this.finca - dt));
    const anda = dt * (1 + this.val("hino-tempestade") + this.ap("velocidade")); // o Hino da Tempestade apressa as recargas
    for (const k of ["pocao-vida", "pocao-mana"] as const) if (this.cds[k]) this.cds[k] = Math.min(this.cds[k], this.esperaDaPocao(k)); // saiu da masmorra de grupo: a recarga encolhe na hora
    for (const k of Object.keys(this.cds)) if ((this.cds[k] -= k.startsWith("pocao-") ? dt : anda * (this.ton?.id === "foco" ? 1 + this.ton.v / 100 : 1)) <= 0) delete this.cds[k];
    for (const b of this.buffs) if (b.max < SEMPRE) b.t -= dt;
    // canção em luta gasta fôlego: 1% da mana por segundo
    if (this.combatT > 0 && this.cancao && !this.buff("coro-povo") && (this.songT -= dt) <= 0) {
      this.songT = 1;
      const n = Math.round(ch.stats.mpMax * 0.01);
      if (ch.d.mp >= n) ch.d.mp -= n;
      else {
        this.buffs = this.buffs.filter((b) => b.max < SEMPRE);
        this.events.push({ k: "warn", text: "Sem mana, a canção parou." }, { k: "silencio" });
      }
    }
    { const b = this.buff("laminas-inquietas"); if (b && b.t <= 0) this.cds[b.id] = skillCd(SKILL[b.id], ch.skillLv(b.id)); }
    this.buffs = this.buffs.filter((b) => b.t > 0);
    const volta = this.apoios.passa(dt), corpo = this.apoios.v("vidamax") * 100, urso = Math.max(this.buff("pele-urso")?.v ?? 0, corpo);
    if (Math.abs(ch.hpPct - urso) > 0.01) this.bear(urso);
    // canção é pra quem está em volta agora: quem entra no alcance já ouve, quem sai para de ouvir logo depois
    if (this.aliados.length && (this.apoioT -= dt) <= 0) { this.apoioT = 1; const c = this.cancao; if (c && !m.dead) this.apoia(c, this.buff(c)!.v * this.coro, 2.5, true); }
    for (const id of ch.digere(dt)) this.events.push({ k: "fome", id });
    this.passaTonico(dt);
    if (m.dead) return;
    B.status(this, dt);
    if (m.dead) return;
    // sede de guerra: a vida volta de segundo em segundo
    if ((this.leechT -= dt) <= 0) {
      this.leechT = 1;
      if (this.leech >= 1) this.heal(this.leech / ch.stats.hpMax, true);
      this.leech = 0;
    }
    // Vela Acesa: um pouco de vida a cada 3 segundos
    if (volta > 0) this.heal(volta, true);
    if (this.buff("vela") && (this.velaT -= dt) <= 0) (this.velaT = 3), this.heal(this.val("vela"), true);
    // Anjo da Guarda: espera a hora do aperto
    if (this.buff("anjo") && ch.d.hp < ch.stats.hpMax * 0.3 && !this.st.noheal) {
      const v = this.val("anjo");
      this.buffs = this.buffs.filter((b) => b.id !== "anjo");
      this.heal(v);
      this.events.push({ k: "anjo" });
    }
    // Segundo Fôlego, Ervas do Mato, Clamor e Fonte de Mana: um tanto a cada segundo
    for (const b of [...this.buffs]) {
      if (b.tick === undefined || (b.tick -= dt) > 0) continue;
      b.tick += 1;
      if (SKILL[b.id].hot === "hp") this.heal(b.v / b.max / 100, true);
      else ch.ganhaMp((ch.stats.mpMax * b.v) / b.max / 100);
    }
    if (this.queued && !this.chan?.conj && this.wait(this.queued) <= 0) this.cast(this.queued, this.queuedAt);
    this.channel(dt);
    this.naSela(dt);
    if (this.buff("clareza")) ch.ganhaMp(ch.stats.mpRegen * dt * this.val("clareza"));
    const fonte = this.ap("mana");
    if (fonte) ch.ganhaMp(ch.stats.mpRegen * dt * fonte);
    ch.regen(dt * 0.8 * (this.chan?.id === "descansar" ? 3 : 1), this.combatT > 0);
    if (this.combatT > 0 && ch.passive("concentracao")) ch.ganhaMp(ch.stats.mpRegen * 0.4 * dt * (skillVal(SKILL.concentracao, ch.trainLv("concentracao")) / 100));
    this.glide(m, dt);
    m.atk = Math.max(0, m.atk - dt);
    m.swing = Math.max(0, m.swing - dt);
    const t = this.target;
    if (t && (t.sim.state === "dead" || cheb(t.x, t.z, m.x, m.z) > 14)) this.target = null;

    if (this.st.stun) return; // atordoado: nem anda nem bate
    // terminou o passo em cima de uma escada: troca de andar
    if (m.t >= 1 && this.map.portal) {
      const p = this.map.portal(m.x, m.z);
      if (p) {
        this.moveTo(...p.to);
        this.events.push({ k: "floor", dir: p.dir, floor: p.floor });
        return;
      }
    }
    this.anda(dt);
    // golpe automático no alvo encostado
    const q = this.target, R = this.range;
    if (this.isca && ((this.isca.t -= dt) <= 0 || q !== this.isca.m || cheb(q.x, q.z, m.x, m.z) <= 2)) this.isca = null;
    this.stillT = m.t >= 1 && !m.dir[0] && !m.dir[1] ? this.stillT + dt : 0;
    const d = q ? cheb(q.x, q.z, m.x, m.z) : 99;
    // Peso do Ar: quem chega perto enquanto ele dura também fica lento. Não chama quem está quieto
    this.passaPeso(dt);
    const gira = this.pulsa(dt, q);
    if (ch.d.cls === "cacador") this.lobos(dt, q);
    // giro, rajada e brasa: continuam batendo enquanto duram
    const giro = this.buff("redemoinho") ?? this.buff("giro"), raj = this.buff("rajada"), brasa = this.buff("brasa"), cont = giro ?? raj ?? brasa;
    if (cont && (this.pulsoT -= dt) <= 0) {
      const R = cont === brasa || cont.id === "redemoinho" ? 2 : 1;
      this.pulsoT = cont === giro ? 0.5 : cont === raj ? 0.35 : 1;
      if (cont === raj) {
        if (q && d <= Math.max(6, this.range) && this.sees(m.x, m.z, q.x, q.z)) {
          const fly = 0.2 + d * 0.04;
          if (m.t >= 1) this.face(m, q.x, q.z);
          this.events.push({ k: "shot", id: q.id, t: fly, kind: "rajada" });
          this.pendingHit.push({ mob: q, t: fly, power: raj.pw! * this.naCorrida(), skill: true, act: { done: true } });
          this.combatT = 6;
        }
      } else {
        this.events.push({ k: "pulso", id: cont.id, x: m.x, z: m.z, r: R });
        for (const o of this.alvos) if (o.sim.state !== "dead" && cheb(o.x, o.z, m.x, m.z) <= R) this.pendingHit.push({ mob: o, t: 0.1, power: cont.pw!, skill: true, area: !o.gente, act: { done: true } });
      }
    }
    if (q && !this.manso && m.atk <= 0 && !giro && !raj && !gira && !this.chan?.conj && d <= (R === 1 && q.gente ? PERTO_GENTE : R) && (R === 1 ? m.t >= 0.55 && (d < 2 || this.sees(m.x, m.z, q.x, q.z)) : (this.stillT > 0.12 || ch.d.cls === "cacador") && this.sees(m.x, m.z, q.x, q.z))) {
      this.apeia();
      this.face(m, q.x, q.z);
      m.atk = ch.arm.time / (1 + ch.stats.atkSpd / 100 + this.val("furia") + this.val("sede") + this.val("fervor") + this.val("hino-tempestade") + this.ap("velocidade") + this.mec.pressa + (this.cancao ? this.ch.dom("pe-ritmo") / 100 : 0)) * (R > 1 && this.stillT <= 0.12 && !this.buff("passo-caca") ? CORRENDO : 1);
      m.swing = 0.5, (this.golpeM = m.atk);
      this.events.push({ k: "swing" });
      const fly = R > 1 ? 0.26 + d * 0.05 : 0.24, corre = R > 1 ? this.naCorrida() : 1;
      if (R > 1) this.events.push({ k: "shot", id: q.id, t: fly, kind: "auto" });
      this.pendingHit.push({ mob: q, t: fly, power: (this.escondido ? 1 + this.strike() : 1) * corre, auto: true, act: { done: false }, crit: this.aim(), largo: R === 1 ? LARGO[ch.d.cls] : undefined });
    }
    // Espíritos do Mato: um de cada vez
    if (this.buff("espiritos") && q && (this.famT -= dt) <= 0 && this.combatT > 0 && d <= 6) {
      this.famT = 0.9;
      this.events.push({ k: "pulso", id: "espiritos", x: q.x, z: q.z, mob: q });
      this.pendingHit.push({ mob: q, t: 0.22, power: this.val("espiritos") });
    }
    // familiar: atira no alvo de quem o chamou
    if (this.buff("familiar") && q && (this.famT -= dt) <= 0 && this.combatT > 0 && d <= 7 && this.sees(m.x, m.z, q.x, q.z)) {
      this.famT = 2;
      this.events.push({ k: "shot", id: q.id, t: 0.3, kind: "familiar" });
      this.pendingHit.push({ mob: q, t: 0.3, power: this.val("familiar") });
    }
  }

  private updateMob(m: Mob, dt: number, dist: number) {
    const s = m.sim, me = this.presa(m), T = s.tpl.t;
    s.t += dt;
    if (m.down !== undefined) return B.rise(this, m, dt);
    if (m.busy <= 0) s.cast = undefined;
    const pace = (m.slowT > 0 ? SLOW : 1) * B.pace(m);
    m.cd -= dt * pace;
    m.slowT -= dt;
    if (m.away > 0 || (s.tpl.t?.kite && m.angry)) m.away -= dt; // o relógio do recuo anda sempre: contado só entre um passo e outro, meio segundo virava dez passos
    if ((m.arranca ?? 0) > 0) m.arranca! -= dt;
    else if (m.angry && !s.tpl.boss && !s.tpl.phases && !this.A.isolada && !me.dead && (m.longe = (m.longe ?? 0) + dt) >= (acima((m.dono ?? this).ch.d.level, s.level).tira < 1 ? ARRANCA.acima : ARRANCA.espera)) (m.longe = 0), (m.arranca = ARRANCA.dura), (m.repath = 0), (m.away = 0);
    if (m.brecha && (m.brechaT! -= dt) <= 0) m.brecha = 0;
    if (m.elem && (m.elemT! -= dt) <= 0) m.elem = undefined;
    if (m.reageT) m.reageT = Math.max(0, m.reageT - dt);
    if (m.sinais) m.sinais = m.sinais.filter((q) => (q.t -= dt) > 0);
    m.weakT -= dt;
    m.dullT -= dt;
    m.rootT -= dt;
    m.markT -= dt;
    m.tauntT -= dt;
    if (m.preso) m.preso = Math.max(0, m.preso - dt);
    m.lureT -= dt;
    m.muteT -= dt;
    for (const q of m.dots) {
      q.t -= dt;
      if ((q.tick -= dt) > 0) continue;
      q.tick = 1;
      this.hitMob(m, q.power, { sure: true });
      if (m.sim.hp <= 0) return;
    }
    if (m.dots.length && this.buff("peconha")) this.passaVeneno(m, 2, this.val("peconha"), "peconha");
    m.dots = m.dots.filter((q) => q.t > 0.01);
    m.hurtT = Math.max(0, m.hurtT - dt);
    this.glide(m, dt);
    s.facing += Math.atan2(Math.sin(m.facing - s.facing), Math.cos(m.facing - s.facing)) * Math.min(1, dt * 12);
    if (m.stun > 0) {
      if (m.rush && m.t < 1) return void this.setState(m, "charge"); // termina a corrida antes de cair tonto
      m.rush = false;
      m.busy = 0;
      m.under = false;
      s.hide = false;
      m.stun -= dt;
      this.setState(m, "hit");
      return;
    }
    // golpe em andamento
    const enganado = m.lureT > 0 && m.engodo;
    if (s.state === "windup" && m.busy <= 0 && !enganado) {
      if (s.t < (s.prep ?? s.tpl.windup)) return;
      this.setState(m, "strike");
      this.events.push({ k: "bite", id: m.id });
      B.strike(this, m);
      if (m.bote) (m.bote = false), (s.prep = undefined);
      if (s.tpl.retreat && this.time >= (m.recuoT ?? 0) && this.rng.chance(0.2)) (m.away = 0.5), (m.recuoT = this.time + 7); // de vez em quando, e pouco: fugindo a cada mordida, quem luta de perto só corria atrás
      return;
    }
    if (s.state === "strike" && s.t < 0.22) return;
    // o Ladino sumiu da frente: leva um instante pra se virar
    if ((m.costasT ?? 0) > 0 && m.busy <= 0 && !m.rush) {
      m.costasT! -= dt;
      return void this.setState(m, m.hurtT > 0 ? "hit" : "recover");
    }

    if (!m.angry) {
      if (!me.dead && !m.volta && this.time > (m.born ?? 0) && dist <= this.notice(m) && this.sees(m.x, m.z, me.x, me.z)) this.anger(m);
    } else if (me.dead || (this.mecBoss?.m !== m /* em fúria ele não larga a briga */ && !(T?.scent && dist < 24 && !s.tpl.feroz) && ((dist > LEASH && cheb(m.x, m.z, ...m.home) > 6) || cheb(m.x, m.z, ...m.home) > 26 || (s.tpl.boss && this.zones[m.zone]?.mix && cheb(me.x, me.z, ...m.home) > 21)))) { // chefe de masmorra não sai da sala dele
      m.angry = false;
      m.volta = cheb(m.x, m.z, ...m.home) > 5;
      if (m.volta && this.target === m) this.target = null; // desistiu: o jogador também larga
      m.hold = 0;
      // a briga escorregou pro corredor? quem volta logo encontra o chefe como deixou
      if (s.tpl.boss && this.zones[m.zone]?.mix && !me.dead) m.folga = 12;
      else this.esquece(m);
      s.shut = false;
      m.alarmed = false;
      if (T?.hide) s.hide = true;
      m.path = [];
    }
    // foi atrás do assobio: anda até lá, olha em volta, e só depois lembra de você
    if (m.lureT > 0 && m.busy <= 0 && !m.rush && !((m.hold ?? 0) > 0)) {
      if (m.t < 1) return void this.setState(m, "wander");
      const n = m.path[0];
      if (n && m.rootT <= 0 && !B.held(this, m) && cheb(n[0], n[1], m.x, m.z) === 1 && this.step(m, n[0] - m.x, n[1] - m.z, s.tpl.speed * 0.6)) return m.path.shift(), void this.setState(m, "wander");
      m.path = [];
      m.t = 1;
      // bate na cópia que o Bardo deixou
      if (m.engodo) {
        const [x, z] = m.engodo;
        if (!this.props.some((p) => p.kind === "historia-pescador")) return void ((m.lureT = 0), (m.engodo = undefined), (m.repath = 0), this.setState(m, "recover"));
        this.face(m, x, z);
        if (cheb(m.x, m.z, x, z) > Math.max(2, (T?.range ?? 1))) return void this.setState(m, "chase");
        if (s.state === "strike") return void (s.t > 0.5 && this.setState(m, "windup"));
        if (s.state !== "windup") return void this.setState(m, "windup");
        if (s.t >= s.tpl.windup) this.setState(m, "strike"), this.events.push({ k: "bite", id: m.id });
        return;
      }
      if (this.rng.chance(dt * 1.4)) m.facing += this.rng.range(-1.4, 1.4);
      return void this.setState(m, "idle");
    }
    if (T?.boneco) {
      s.hp = Math.min(s.stats.hpMax, s.hp + s.stats.hpMax * 0.12 * dt);
      return void this.setState(m, m.hurtT > 0 ? "hit" : "idle");
    }
    if (B.habits(this, m, dt, dist)) return;
    // preparando um golpe marcado, ou no meio dele
    if (m.busy > 0) {
      m.busy -= dt;
      return void this.setState(m, "windup");
    }
    if (m.rush) {
      if (m.t < 1) return void this.setState(m, "charge");
      m.rush = false;
    }
    const mute = m.muteT > 0;
    if (m.angry && !mute && m.t >= 1 && (m.spec -= dt) <= 0 && !me.dead && this.special(m, dist)) return;
    if (m.angry && !mute && m.t >= 1 && !me.dead && s.tpl.moves && B.tryMove(this, m, dist)) return;
    if (m.angry && !mute && m.t >= 1 && m.echo && B.tryMove(this, m, dist)) return;
    // chefe: de tempos em tempos marca 3 × 3 quadrados embaixo do jogador; dá pra sair andando
    if (s.tpl.boss && !mute && !s.tpl.moves && m.angry && (m.slam -= dt) <= 0 && dist <= 5) {
      m.slam = this.rng.range(6, 9);
      const T = 1.25, tiles: [number, number][] = [];
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (!this.map.blocked(me.x + i, me.z + j)) tiles.push([me.x + i, me.z + j]);
      this.marks.push({ mob: m, tiles, t: T, kind: "area", power: 1.9 });
      this.events.push({ k: "mark", id: m.id, tiles, formas: [disco(me.x, me.z, 1.5)], t: T });
    }
    if (m.t < 1) return void this.setState(m, m.angry ? "chase" : "wander");

    if (m.tauntT > 0) m.away = 0;
    else if (T?.kite && m.angry && dist <= 2 && m.away <= -RECUA_ATIRADOR) m.away = 1.1; // atirador: se você encosta, ele recua, e depois fica um bom tempo lutando de perto
    if (m.away > 0 && m.angry && m.rootT <= 0) {
      // morcego: morde e abre distância, dando uma volta
      const dx = Math.sign(m.x - me.x), dz = Math.sign(m.z - me.z), side = m.id % 2 ? 1 : -1;
      const foge = s.tpl.speed * (s.tpl.retreat ? 0.8 : 1);
      if (dist < 3 && (this.step(m, dx, dz, foge) || this.step(m, dz * side || dx, -dx * side || dz, foge) || this.step(m, dx || side, 0, foge))) return void this.setState(m, "chase");
      if (s.tpl.retreat && dist === 3) return void ((m.t = 1), this.setState(m, "recover")); // já abriu distância: respira, e não fica num vaivém
    }
    if (m.angry) {
      const R = B.reach(m);
      if (dist <= R && (R === 1 || this.sees(m.x, m.z, me.x, me.z))) {
        this.face(m, me.x, me.z);
        if ((m.arranca ?? 0) > 0) (m.bote = true), (m.cd = 0), (s.prep = Math.min(s.tpl.windup, ARRANCA.bote)); // chegou correndo: morde na hora, no embalo
        m.longe = m.arranca = 0;
        if (m.cd <= 0) {
          if (s.tpl.phases) B.bate(this, m);
          else m.cd = this.rng.range(...s.tpl.attackCd) * (!this.A.isolada && (m.dono ?? this).atras >= BANDO ? AFOITO : 1);
          this.setState(m, "windup");
        } else if (s.tpl.phases && B.rodeia(this, m)) return void this.setState(m, "chase");
        else this.setState(m, m.hurtT > 0 && !s.tpl.phases ? "hit" : "recover");
        m.t = 1;
        return;
      }
      if (m.rootT > 0 || B.held(this, m)) return void this.setState(m, "recover"); // preso: só bate em quem encostar
      if ((m.repath -= dt) <= 0 || (m.achou && !m.path.length)) {
        m.path = this.path(m.x, m.z, me.x, me.z, 1, 260);
        m.achou = m.path.length > 0;
        m.repath = 0.4;
      }
      const n = m.path.shift();
      if (n && Math.abs(n[0] - m.x) <= 1 && Math.abs(n[1] - m.z) <= 1 && this.step(m, n[0] - m.x, n[1] - m.z, (s.tpl.boss || this.A.isolada ? s.tpl.speed * 0.95 : (m.arranca ?? 0) > 0 ? ARRANCA.vel : Math.max(s.tpl.speed < 2.2 ? ARRANCA.pesado : ARRANCA.passo, Math.min(CORRE_MAX, s.tpl.speed * CORRE))) * pace)) return void this.setState(m, "chase");
      m.t = 1;
      m.path = [];
      this.setState(m, "recover");
      return;
    }
    if (m.zone === -1) {
      // ajudante de chefe: acabou a luta, some
      this.occ.delete(key(m.x, m.z));
      this.mobs.splice(this.mobs.indexOf(m), 1);
      this.events.push({ k: "despawn", id: m.id });
      return;
    }
    if (m.called && s.hp >= s.stats.hpMax) m.called = false;
    // passeia pelo território (volta pra casa se saiu de longe; cura aos poucos)
    if (m.lembra !== undefined) {
      if (this.time >= m.lembra) (m.lembra = m.ferida = undefined), this.esquece(m);
    } else if ((m.folga ?? 0) > 0) {
      if ((m.folga! -= dt) <= 0) this.esquece(m);
    } else {
      // quem fugiu vivo não ganha nada com isso: ele se cura, mas só até a vida que tinha quando derrubou o último
      const teto = this.lembrado(m) ? Math.max(s.hp, m.ferida!.hp) : s.stats.hpMax;
      if (!this.lembrado(m)) m.ferida = undefined;
      s.hp = Math.min(teto, s.hp + s.stats.hpMax * (m.volta ? 0.2 : 0.05) * dt);
    }
    m.t = 1;
    this.setState(m, "idle");
    if (T?.still) return void (m.volta = false);
    // estátua e espantalho não passeiam, mas voltam pro lugar deles
    const far = cheb(m.x, m.z, ...m.home) > (T?.calm ? 0 : this.A.isolada ? 1 : 5); // na masmorra de grupo o bando espera junto: é ele inteiro que o tanque puxa
    if (!far) m.volta = false;
    if ((m.wait -= dt) > 0 || (T?.calm && !far)) return;
    m.wait = far ? 0 : this.rng.chance(0.55) ? 0.02 : this.rng.range(1.5, 5);
    const d = far ? this.path(m.x, m.z, ...m.home, 0, 300, !m.volta)[0] : null;
    if (T?.calm && !d) return void ((m.volta = false), (m.wait = 2)); // tem alguém no lugar
    const [dx, dz] = d ? [d[0] - m.x, d[1] - m.z] : this.rng.pick(DIRS.slice(0, 4));
    if (this.step(m, dx, dz, s.tpl.speed * (m.volta ? 1.15 : far ? 0.8 : 0.42))) this.setState(m, "wander");
  }
}

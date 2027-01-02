import { DUPLA } from "@/sim/data/calibre";
import { corpoDe } from "./lobos";
import { VEZ } from "../sim/data/aj";
import { Terreno } from "./terreno";
import { CHEGA_T, COVAS, CULTURA, MELHORA, MOVEIS, TERRENO, type Movel, type ObraT } from "../sim/data/terreno";
import { HORA, cresceu, horasDe, pronta, querAgua, type Cova, type TerraVista } from "../sim/terreno";
import { lendaDe as peixeLenda } from "@/sim/data/peixes";
import { DISPUTA } from "@/sim/pvp";
import type { Patio } from "@/sim/rede/espelho";
import { DOM } from "@/sim/data/talentos";
import type { TonicoId } from "../sim/data/cozinha";
import { type Bolsinha, CONQUISTAS, NOME_B, abateu, cumpriu, pegou, semeia, tituloDe } from "../sim/conquistas";
import { frase } from "@/sim/desmanche";
import { poeAndar } from "./solo";
import { POSTURA, POSTURAS, type Postura, REACAO, type Elemento, type Reacao } from "../sim/data/mecanicas";
import { noMapa } from "../sim/data/contornos";
import { MEIO } from "../sim/data/faixas";
import { Avisos } from "./avisos";
import { pingo } from "../sim/formas";
import * as THREE from "three";
import { Character, hoje, saveCharacter, type CharacterData } from "../sim/character";
import { iconOf, ITEM_TPL, tpl } from "../sim/data/items";
import { MEC_CHEFE } from "../sim/data/mec-chefes";
import { MONSTERS, type MonsterTpl } from "../sim/data/monsters";
import { VERSOES, doNivel, meio } from "../sim/data/versoes";
import { nvMin, type Service, type Viagem, PEOPLE, QUESTS, cadeia, contaNa, donoDe, estadoDe, missaoDe, passoAgora, type Feitas } from "../sim/data/people";
import { alvoDe, areasDaMissao, type Area, dizPasso, lugarDaMissao, objetivo, pedraDoPasso } from "../sim/data/objetivo";
import { NOTAS } from "../sim/data/notas";
import { firma, SKILL, classSkills, TRAIN_NAME, skillCd, skillMp } from "../sim/data/skills";
import { MAP_HALF, SHALLOW, WALL_Z, areaAt, deepWater, onBridge, onPier, waterAt } from "../sim/data/vale";
import { MANA_CHEFE_S, POCAO_CHEFE_S, esperaPocao, goleDe } from "../sim/data/grupo";
import { NOME_MAPA, NV_MAPA, entraEm, mapaDe, passagem, type Mapa } from "../sim/data/passagens";
import { LIDER_A_CADA, RENDA } from "../sim/data/spots";
import { ZONAS } from "../sim/data/lugares";
import { ANDAR, TEMPLE, TERRAS, VILAS, VOLTA, type Montada } from "./terras";
import { type Floor, FLOORS, FS, PORTALS, PROVA, PROVA_AT, caveBlocked, caveMovel, floorAt, inCave, solidify } from "../sim/data/caves";
import { Rng } from "../sim/rng";
import * as F from "../sim/data/brejo";
import { terrainH } from "../sim/terrain";
import { flood } from "../sim/collision";
import { GCD, TileWorld, cheb, key as chaveQ, CORPO_S, COURO_S, tipoMira, type Corpse, type Ev, type EvColeta, type Mob, type TileMap } from "../sim/tiles";
import type { ClassId, EquipSlot, ItemInstance } from "../sim/types";
import { Ambient } from "./ambient";
import { GOLPE, aqueceChefe, daClasse, golpeDeChefe, sfx, som, toca, unlockAudio } from "./audio";
import { CRIPTA_ENTRADA } from "../sim/data/cripta";
import { vinheta } from "./musica";
import { Sonoplasta, piso } from "./sonoplasta";
import { fala, falaHeroi, material, vozesDe } from "./vozes";
import { GolpesHeroi } from "./golpes-heroi";
import { caveScene, forgetCaves, type CaveScene } from "./cave";
import { CreatureView, isCreature, prebuild } from "./creature";
import { GolpesFx } from "./golpes-fx";
import { MecFx } from "./mec-fx";
import { MiraFx } from "./mira";
import { novaLeva } from "./escultor";
import { PersonView, isPessoa, prebuildPessoa, vesteDe } from "./pessoas";
import { Ground, ILLS, ills } from "./perigo";
import { fighter } from "../sim/prova";
import { Esqueleto } from "./esqueleto";
import { colorOf, respiro } from "../sim/bicho";
import { Critters } from "./critters";
import { brilhaDe, trajeDe } from "./aparencia";
import { nomeClasse } from "../sim/data/aparencia";
import { HERO_SCALE, Hero } from "./hero";
import { malesDe, type Mal } from "../sim/males";
import { ladoDe } from "../sim/lado";
import { Arremessos, encena } from "./arremessos";
import { Sacolinhas } from "./sacolinhas";
import { SalasFx } from "./salas-fx";
import { PedraRetorno } from "./pedra-retorno";
import { PEDRAS, VIAGEM, pedraDe, pedraPerto, temPedra } from "../sim/data/pedras";
import { PARES, WEAPON_INFO } from "./rig";
import { acende, tinge } from "./reforco-fx";
import { REGRA_MAPA, REGRA_TEXTO, regraAqui, type RegraPvp } from "../sim/pvp";
import { LADOS, NV_FACCAO, PATENTES, REPUTACAO, patenteDe, repDe, type Lado } from "../sim/faccoes";
import { PLACAS, SAIDAS, regiaoDe } from "../sim/data/mundo";
import { atalhoAgora, doMouse, esperaSoltar, sozinha, usaCtrl } from "../ui/atalhos";
import { Shots } from "./shots";
import { GRADES, GRADE_NAME, GRADE_COLOR, corItem, nomeItem } from "@/sim/stats";
import { DESPERTAR_MAX, LENDA } from "@/sim/data/fabrico";
import { lendaDe, type CraftResult } from "@/sim/craft";
import { loadVault, saveVault, type Vault } from "@/sim/vault";
import { LOOK, setSmoothLook } from "./materials";
import { Npcs } from "./npcs";
import { Overlay, type NumKind, type Junto } from "./overlay";
import { CINE, Cinema, type Hora } from "./cine";
import { conhecePlaca, graficos, marcaEntrada, Medidor, NIVEIS, nivelAtual, placa, salvaGraficos, type Modo } from "./qualidade";
import { PixelRenderer } from "./render";
import { solidTiles } from "./solid";
import { headAt } from "./stance";
import { aquecimento } from "./aquecimento";
import { arvoreLeve } from "./arvore";
import { Luzes } from "./luzes";
import { preparaRelevoAosPoucos } from "./relevo";
import { Doll } from "./doll";
import seta from "@/assets/ui/cursor-seta.png";
import nao from "@/assets/ui/cursor-nao.png";
import ataque from "@/assets/ui/cursor-ataque.png";
import saque from "@/assets/ui/cursor-saque.png";
import conversa from "@/assets/ui/cursor-conversa.png";
import escada from "@/assets/ui/cursor-escada.png";
import coleta from "@/assets/ui/cursor-coleta.png";
import { VFX } from "./vfx";
import { buildWorld, type WorldBuild } from "./world";
import { Casas } from "./casas";
import { desmonta, PINCEL, tudo } from "./mapa";
import { Nuvem } from "./nuvem";
import { Cavalgada } from "./montada";
import { Social } from "./social";
import type { Canal, Pedido, Visao } from "../sim/social/tipos";
import type { Linha } from "../rede/linha";
import { fazAcao, precoCompra, precoVenda, vendeMontaria, type Quem, type Resposta } from "@/sim/acoes";
import { Espelho } from "@/sim/rede/espelho";
import { Voo } from "./voo";
import { MONTARIAS, TEMPO_MONTAR, montariaDe } from "../sim/data/montarias";
import { ALTURA, Coleta, GIRO, PONTA_VARA, type FasePesca, ferramentaGeo } from "./coleta";
import { BATIDA, SOLTA } from "./clips";
import { ferrLv, nomeDe, type Feito, type Ponto } from "../sim/coleta";
import { FERRAMENTA, NIVEL_T, NOME_F, OFICIOS, RECURSO, REGIOES, coletavel, type Oficina, type OficioId, type Receita, type Regiao } from "../sim/data/oficios";
import { poleiroDe } from "../sim/data/voo";
import { type Andar, CASAS, type Casa, casaEm, chaoDeCima, degrau, frente, passa, PE_DIREITO } from "../sim/data/casas";

const PITCH = THREE.MathUtils.degToRad(57);
const FOV = 9; // teleobjetiva de longe: quase sem perspectiva, como um mapa de quadrados
const SUN_OFFSET = new THREE.Vector3(15, 17, 9);
const CAVE_SUN = new THREE.Vector3(7, 20, 9); // na caverna é só um claro fraco de cima, pra dar volume
// ponteiro do mouse: diz o que o clique vai fazer
const CURSOR = { terra: `url(${coleta}) 6 6, pointer`, walk: `url(${seta}) 3 3, default`, no: `url(${nao}) 3 3, not-allowed`, mob: `url(${ataque}) 4 4, crosshair`, corpse: `url(${saque}) 20 20, pointer`, outro: `url(${conversa}) 6 34, pointer`, npc: `url(${conversa}) 6 34, pointer`, ponto: `url(${coleta}) 6 6, pointer`, pedra: `url(${conversa}) 6 34, pointer`, portal: `url(${escada}) 20 34, pointer`, stairs: `url(${escada}) 20 34, pointer` };
const DAY = 14 * 60; // segundos de um dia inteiro

export interface LogLine {
  id: number;
  time: string;
  text: string;
  color: string;
  ch: "combate" | Canal;
  itens?: ItemInstance[]; // citados na fala: clicar abre a ficha
  de?: string; // quem falou: clicar no nome abre o menu dele
}
export const ANUNCIO = 9; // segundos que um anúncio fica na tela
const COR_TONICO: Record<TonicoId, string> = { limpeza: "#e8f6ff", regen: "#7fe08a", pele: "#c9b28a", vento: "#a8ecff", furia: "#ff7a4a", sombra: "#a88cff", olho: "#ffe24a", carrasco: "#e03a4a", pressa: "#ffa83a", fura: "#c8d4e4", gigante: "#e0905a", veu: "#ffe8b0", espelho: "#8ab8ff", sanguessuga: "#c8284a", mente: "#5a8aff", foco: "#8ae8d8" };
export interface Hud {
  name: string;
  cls: string;
  classe: ClassId;
  level: number;
  ping: number | null; // milissegundos até o servidor; null fora do online
  xp: number;
  xpNeed: number;
  hp: number;
  hpMax: number;
  mp: number;
  mpMax: number;
  gold: number;
  points: number;
  x: number;
  z: number;
  facing: number;
  area: string;
  clock: string;
  fps: number; // 0: não mostra
  night: number;
  combat: boolean;
  follow: boolean;
  manso: boolean; // o alvo está só marcado: sem golpe automático
  dead: { by: string; loss: number; reviver: number; gente?: boolean; itens?: number } | null; // reviver: segundos até poder; −1 se não sabe
  sp: number; // pontos de habilidade livres
  pedra: string | null; // a pedra ao alcance: dá pra viajar pelo mapa
  golpe: { cd: number; max: number }; // a recarga do ataque básico
  bar: ({ ref: string; kind: "s" | "i"; id: string; name: string; mp: number; cd: number; max: number; n: number } | null)[];
  cast: { id: string; name: string; k: number } | null; // parado usando algo
  buffs: { id: string; name: string; left: number; max: number; de?: string; n?: number }[]; // de: o amigo que deu; n: conta no lugar do tempo
  mesa: { id: string; t: number }[]; // prato, petisco e tônico que ainda fazem efeito
  ills: { id: string; left: number; n: number }[]; // o que os monstros deixaram em você
  battle: { id: number; kind: string; name: string; level: number; frac: number; target: boolean; d: number }[];
  grupo: { id: string; nome: string; x: number; z: number; mapa: string; aqui: boolean }[]; // os companheiros, estejam onde estiverem (aqui: no mesmo mapa ou andar que você)
  dots: { x: number; z: number; dia?: boolean; k: "mob" | "angry" | "npc" | "offer" | "ready" | "outro" | "grupo" | OficioId }[];
  target: { em: string | null; id: number; kind: string; name: string; level: number; hp: number; hpMax: number; boss: boolean; rare: boolean; how: string; brechas: number | null; elem: Elemento | null; males: Mal[] } | null;
  mec: { cls: ClassId; n: number; postura?: Postura; cheia: boolean } | null; // a mecânica da classe, quando ela mora em quem luta
  toasts: { id: number; icon: string; sheet: "itens" | "golpes"; text: string; color: string; t: number }[];
  corpse: { id: number; name: string; n: number; gold: number; items: ItemInstance[] } | null;
  arena: (Patio & { resta: number }) | null; // a luta da arena em que se está
  duelo: string | null; // com quem você está duelando
  lista: { x: number; y: number; itens: Opcao[] } | null; // várias coisas no mesmo lugar: escolha uma
  perto: (Opcao & { n: number }) | null; // o que o botão de agir faz agora (celular)
  talk: Talk | null;
  quests: { num: number; areas: Partial<Record<Mapa, Area[]>>; id: string; title: string; name: string; alvos?: { nome: string; ok: boolean }[]; n: number; need: number; ready: boolean; done: boolean; dia: boolean; nv: number; onde?: string; falta: string; lugar: { mapa: Mapa; x: number; z: number; nome: string } | null; passos?: { txt: string; ok: boolean; agora: boolean }[]; giver: string; gx: number; gz: number; gmapa: Mapa | null; giverId: string }[];
  log: LogLine[];
  banner: { text: string; sub: string; k: number; tom?: Tom; regra?: RegraPvp } | null;
  paz: boolean; // o mapa tem PvP, mesmo que aqui, na cidade, não
  faccao: { lado: Lado | null; honra: number; rep: number; chama: boolean; prot: number; briga: number }; // chama: já pode escolher um lado e não escolheu
  regra: RegraPvp | null; // a regra de PvP daqui (null: masmorra, onde só há duelo de regra própria)
  anuncio: { text: string; k: number } | null;
  luta: { em: string | null; id: number; kind: string; name: string; level: number; hp: number; hpMax: number; fases: number[]; fechado: boolean; furia: boolean; alvo: boolean; brechas: number | null; elem: Elemento | null; males: Mal[]; golpe: { nome: string; k: number } | null; esc: number | null; pede: string } | null; // barra de vida do chefe, no topo
  emote: { text: string; k: number } | null; // o que o chefe está fazendo, no alto da tela (nunca o que o jogador deve fazer)
  warn: string;
  version: number;
  fade: number;
  nota: { titulo: string; texto: string } | null; // o que dá pra ler aqui do lado
  voando: boolean; // no grifo: a tela fica limpa
  social: Visao; espera: number; alvoJog: string | null; ensaio: boolean; prova: boolean;
  conquistas: number; // prêmios esperando
  montaria: { tem: string[]; usa: string | null; montado: string | null; vende: boolean }; // vende: tem tratador do lado
  viagem: string | null; // montando o mapa novo (nome dele)
  mapa: Mapa;
  vila: string | null; // caindo aqui, acorda no vilarejo: o que vai no botão
  spot: { name: string; lv: [number, number]; renda: string; dica: string; kills: number; need: number; lider: string; vivo: boolean } | null; // lugar de caça em que se está
}
export type Tom = "mapa" | "marco";
export const BANNER: Record<Tom | "", number> = { "": 3.4, mapa: 5.5, marco: 7 }; // segundos na tela
export interface Talk {
  id: string;
  name: string;
  role: string;
  text: string;
  objetivo?: string; // o que fazer, onde e pra que lado
  sells: string[];
  buys: boolean;
  service: Service | null;
  oficina: Oficina | null; // faz coisas de ofício
  quest: "offer" | "wait" | "ready" | null;
  dia?: boolean; // a missão que ele tem é trabalho do dia
  nv?: number; // e de que nível ela é
  cedo?: number; // tem missão, mas só a partir deste nível
  pediu?: boolean; // já ouviu o pedido: agora é aceitar ou não
  viagem: Viagem[]; // carroceiro
  montarias: boolean; // vende cavalo (data/montarias.ts)
}

const viewOf = (m: Mob, scene: THREE.Scene) => {
  const id = m.sim.tpl.body ?? m.sim.tpl.id;
  try { return isPessoa(id) ? new PersonView(m.sim, scene) : new CreatureView(m.sim, scene); }
  catch (e) { // corpo com defeito não para o jogo: entra um lobo no lugar, e o erro vai pro registro
    console.error("corpo", m.sim.tpl.id, e);
    return new CreatureView(Object.create(m.sim, { tpl: { value: { ...m.sim.tpl, body: "lobo" } } }), scene);
  }
};
const CONTA = new Set(["bomba", "escudo", "persegue"]); // fúrias com hora marcada: os três últimos segundos batem
const faceOf = (t: MonsterTpl) => (t.id === "jogador" ? `classe:${(t as unknown as { cls: string }).cls}` : t.body?.startsWith("eco-") ? "eco-imperio" : t.rare && !t.lider ? t.id : t.body ?? t.id);
// embaixo da barra de vida cabe pouco: "Golem de Ferro", mas "Lobo"
const shortName = (n: string) => (n.length <= 14 ? n : n.split(" ").slice(0, 2).join(" ").replace(/ (de|do|da|dos|em|sem|que|a)$/, ""));

// habilidades em que a arma corta o ar: só nelas (e no golpe comum) a lâmina deixa rastro
// o que no online já aparece feito antes de o servidor responder
const NA_HORA = new Set("equipa tira move arruma atributo sobe barra trocaBarra joga guarda retira ouro usaMontaria viu fantasia presente".split(" "));
type Volta = (r: CraftResult) => void;
const CORTAM = new Set("sangria revide totem-guerra brutal giro rasteira quebra triplo linha sagrado aurora graca machadada ceifada salto dilacerar frenesi machado-voa talho arremate rasgo colheita punhalada".split(" "));

/** Uma linha da lista que abre quando há mais de uma coisa no mesmo lugar. */
export interface Opcao { of: "itens" | "menu" | "retratos" | "classes"; icone: string; nome: string; sub: string }
type Alvo = "terra" | "mob" | "npc" | "corpse" | "ponto" | "outro" | "pedra" | "portal";
const LONGE = new THREE.Vector3(9e3, 0, 9e3); // em voo ninguém está atrás de telhado: nada a recortar
// de que cor o chão quebra, conforme o que se pisa ali
const CHAO = { capim: "capim", terra: "terra", pedra: "pedra", madeira: "madeira", agua: "terra", folhas: "capim", palha: "areia" } as const;
export class Game {
  ch: Character;
  world: TileWorld;
  doll = new Doll(); // o personagem fora do mundo: retrato e janela de equipamento
  portrait = "";
  private pr: PixelRenderer;
  private canvas: HTMLCanvasElement;
  private overlay: Overlay;
  private scene = new THREE.Scene();
  private outdoor = new THREE.Group(); // tudo do vale: some de uma vez quando se entra numa caverna
  private cave: CaveScene | null = null;
  private sealed = new Set<number>(); // andares cuja colisão já foi conferida com o desenho
  private fade = 0; // tela preta que abre depois de trocar de andar
  private avisos!: Avisos; // onde o golpe vai cair
  private camera = new THREE.PerspectiveCamera(FOV, 1, 20, 200);
  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  // os mapas ao ar livre: cada um com o seu desenho; só o de agora aparece
  private vale = new THREE.Group();
  private landV!: WorldBuild;
  private montadas: Partial<Record<Mapa, Montada>> = {}; // os que estão de pé agora (terras.ts)
  private chaos: Partial<Record<Mapa, Pick<Montada, "abertos"> & { grid: WorldBuild["grid"] }>> = {}; // o chão de cada mapa já visitado: fica mesmo com o desenho desmontado
  private trilho: Mapa[] = []; // por onde se andou, do mais novo pro mais velho
  private region: Mapa = "vale";
  private viagem: { t: number; to: Exclude<Mapa, "vale">; obra: Generator<void> } | null = null;
  private luzes: Luzes;
  private vfx: VFX;
  private ambient: Ambient;
  private casas: Casas; // as casas em que se entra
  private nuvem = new Nuvem();
  private foco = new THREE.Vector3(); // de quem se olha: o personagem, ou o ponto debaixo de quem voa
  social!: Social;
  private montada: Cavalgada; // o cavalo de quem joga
  private voo: Voo; // o grifo do poleiro, e quem viaja nele
  private noTerreo: (x: number, z: number) => boolean = () => true; // quadrado fechado no mapa de sempre, sem contar andar de cima
  private colheita: Coleta; // veios, árvores marcadas e ervas
  private ferrs = new Map<string, THREE.BufferGeometry>();
  private critters: Critters;
  private npcs: Npcs;
  private hero: Hero;
  private shots!: Shots;
  private ground!: Ground;
  private golpes!: GolpesFx;
  private cena!: GolpesHeroi;
  private voam!: Arremessos;
  private sacos!: Sacolinhas;
  private pedra!: PedraRetorno;
  private pedraV!: PedraRetorno; // a Pedra de Viagem mais perto
  private investigou = 0;
  private salas!: SalasFx;
  private terreno!: Terreno;
  private abalou = 0; // a última vez que o golpe no grupo todo foi contado na conversa
  private chanId = "";
  private shake = 0; // tremor da câmera nas pancadas de chefe
  private pos = new THREE.Vector3();
  private views = new Map<number, CreatureView | PersonView>();
  private camAt = new THREE.Vector3();
  private rows = 11.4; // altura da vista em metros (roda do mouse muda)
  private rowsT = 11.4;
  private hover: THREE.Mesh;
  private aimSq: THREE.Mesh;
  private goalSq: THREE.Mesh;
  private keys = new Set<string>();
  private ptr: { x: number; y: number; down: boolean; t: number; moved: boolean } | null = null;
  private log: LogLine[] = [];
  private logId = 1;
  private cursor = "";
  private warnText = "";
  private warnT = 0;
  private banner: { text: string; sub: string; t: number; tom?: Tom; regra?: RegraPvp } = { text: "", sub: "", t: 99 };
  private anuncio = { text: "", de: -1e9 }; // no relógio de verdade: aparelho lento não segura o recado na tela
  // recado de quem cuida do servidor: grande, no meio da tela, por uns nove segundos
  anuncia(text: string) { this.anuncio = { text, de: performance.now() }; toca("sino-grande"); }
  private mecFx!: MecFx;
  private miraFx!: MiraFx;
  private mecConta = 9;
  private emote = { text: "", t: 99 };
  private area = "";
  private areaKey = "";
  private dead: { by: string; loss: number; gente?: boolean; itens?: number } | null = null;
  private corpse: Corpse | null = null; // a sacola aberta: a primeira clicada; as outras por perto entram junto
  private saqueEm: [number, number] = [0, 0];
  private talk: Talk | null = null;
  private bubble: { text: string; t: number } | null = null;
  private sono = new Sonoplasta();
  private clock = 9.2 / 24; // começa de manhã
  private time = 0;
  private last = 0;
  private raf = 0;
  private toasts: Hud["toasts"] = [];
  private toastId = 1;
  private saveT = 0;
  private version = 0;
  private cssW = 1;
  private cssH = 1;
  private ro: ResizeObserver;
  private off: (() => void)[] = [];
  private quality = 0;

  constructor(private container: HTMLElement, data: CharacterData, private linha?: { l: Linha; rev: number }) {
    if (this.linha) data.cofre ??= { inv: [], gold: 0, seq: 1 }; // no online o armazém viaja com o personagem
    else this.cofre = loadVault();
    this.canvas = document.createElement("canvas");
    this.canvas.className = "game-canvas";
    container.appendChild(this.canvas);
    this.pr = new PixelRenderer(this.canvas);
    conhecePlaca(this.pr.placa);
    marcaEntrada(true);
    // a placa de vídeo desistiu: para tudo, avisa e, na próxima vez, abre leve
    this.canvas.addEventListener("webglcontextlost", (e) => {
      if (this.fim) return;
      e.preventDefault();
      marcaEntrada(true);
      this.fim = true;
      cancelAnimationFrame(this.raf);
      this.save();
      const m = document.createElement("div");
      m.className = "sem-placa";
      m.textContent = "A placa de vídeo parou de responder. O seu personagem está salvo. Recarregue a página: o jogo vai abrir em gráfico leve.";
      const d = document.createElement("small"), b = document.createElement("button");
      d.textContent = `Parou em ${this.pronto ? "jogo" : Math.round(this.carga * 100) + "%"} · ${placa.nome || "placa desconhecida"} · ${NIVEIS[this.quality].nome}`;
      (b.textContent = "Abrir de novo"), (b.onclick = () => location.reload());
      m.append(d, b), container.appendChild(m);
    });
    this.overlay = new Overlay(container);
    semeia(data);
    this.ch = new Character(data);
    setSmoothLook(true);
    this.pr.smooth = true;
    this.pr.grade = 1;
    this.pr.artPx = 1100;
    this.scene.background = new THREE.Color("#31402a");
    this.scene.fog = new THREE.Fog("#31402a", 1e5, 2e5);
    this.hemi = new THREE.HemisphereLight("#cfdcff", "#8a7050", 1.6);
    this.sun = new THREE.DirectionalLight("#fff0d2", 2.25);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = sc.bottom = -17;
    sc.right = sc.top = 17;
    sc.near = 1;
    sc.far = 60;
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.hemi, this.sun, this.sun.target);
    if (CINE) this.pr.cinema = new Cinema(this.scene, this.sun);
    this.scene.add(this.outdoor);
    this.outdoor.add(this.vale);
    this.landV = buildWorld(this.vale);
    this.casas = new Casas(this.landV.casas ?? []);
    this.voo = new Voo(this.outdoor);
    this.montada = new Cavalgada(this.outdoor, (x, z) => !this.world.map.blocked(x, z));
    this.scene.add(this.nuvem.mesh);
    this.luzes = new Luzes(this.scene);
    this.luzes.adota(this.vale);
    arvoreLeve(this.scene);
    this.vfx = new VFX(this.scene);
    this.colheita = new Coleta(this.scene, this.vfx);
    this.ambient = new Ambient(this.outdoor, this.land.mist, this.land.smokes);
    this.critters = new Critters(this.outdoor, (x, z, r) => { const m = mapaDe(z); return noMapa(m, x, z - MEIO[m]) && (this.chaos[m]?.grid ?? this.landV.grid).free(x, z, r); });
    this.npcs = new Npcs(this.outdoor, this.overlay, (id) => this.questMark(id));
    this.hero = new Hero(this.scene);

    // mapa de quadrados: livre se um corpo cabe no centro do quadrado e dá pra chegar lá a pé
    const S = MAP_HALF * 2 + 1;
    const open = flood((i, j) => {
      const x = i - MAP_HALF, z = j - MAP_HALF;
      return i >= 3 && j >= 3 && i < S - 3 && j < S - 3 && z <= WALL_Z - 2 && noMapa("vale", x, z) && this.land.grid.free(x, z, 0.27) && !deepWater(x, z);
    }, S, TEMPLE[0] + MAP_HALF, TEMPLE[1] + MAP_HALF);
    const blocked = (x: number, z: number) => {
      if (inCave(x)) return caveBlocked(x, z) || (!!this.espelho && this.espelho.fechado.size > 0 && this.espelho.fechado.has(chaveQ(x, z)));
      return this.casas.fechado(x, z) ?? this.noTerreo(x, z);
    };
    this.noTerreo = (x, z) => {
      const mp = mapaDe(z);
      if (mp !== "vale") {
        const { half, cz } = TERRAS[mp], q = this.chaos[mp]?.abertos, S2 = half * 2 + 1, a = x + half, b = z - cz + half;
        return !q || a < 0 || b < 0 || a >= S2 || b >= S2 || !q[b * S2 + a];
      }
      const i = x + MAP_HALF, j = z + MAP_HALF;
      return i < 0 || j < 0 || i >= S || j >= S || !open[j * S + i];
    };
    const stairs = new Map(PORTALS.map((p) => [`${p.x},${p.z}`, p]));
    const portal = (x: number, z: number) => {
      const p = !inCave(x) && passagem(x, z);
      return p ? { to: p.to, dir: "up" as const, floor: ANDAR[p.map], mapa: p.map } : stairs.get(`${x},${z}`) ?? null;
    };
    const chao: TileMap = { blocked, portal, movel: (x, z) => inCave(x) ? caveMovel(x, z) : null, casa: (x, z) => !!casaEm(x, z), passa: (a, b, c, d) => passa(this.casas.andar, a, b, c, d) }, sorte = new Rng(Date.now() >>> 0), V3 = () => new THREE.Vector3(), morador = (x: number, z: number) => temPedra(x, z) || this.npcs.occupies(x, z, this.casas.andar);
    if (this.linha && !this.linha.l.ensaio) {
      const l = this.linha.l, W = (this.espelho = new Espelho(this.ch, chao, sorte, TEMPLE, this.pos, V3, morador, { pisa: (e, q) => l.manda({ t: "pisa", e, l: q }), quer: (q) => l.manda({ t: "quer", q }) }));
      (W.saltou = () => (this.setFloor(floorAt(this.world.me.x, this.world.me.z)), (this.fade = 1))), (this.world = W);
      this.off.push(l.ouve((m) => {
        if (m.t === "q") W.quadro(m.q);
        else if (m.t === "feito") { const f = this.esperam.get(m.n); this.esperam.delete(m.n), f?.(m.r); }
        else if (m.t === "dentro") this.esperam.clear(), this.mundoNovo(); // caiu e voltou: o que estava no ar se perdeu, e o mundo vem todo de novo
      }));
    } else this.world = new TileWorld(this.ch, chao, sorte, data.prova ? [] : [...ZONAS.vale, ...FLOORS.flatMap((f) => f.zones)], TEMPLE, this.pos, V3, morador);
    this.shots = new Shots(this.scene, this.vfx, this.world, this.pos);
    this.shots.origem = (id) => this.cena.saida(id);
    this.golpes = new GolpesFx(this.scene, this.vfx), (this.mecFx = new MecFx(this.scene, this.vfx, this.golpes)), (this.miraFx = new MiraFx(this.scene));
    this.golpes.chao = (x, z) => CHAO[piso(x, z, this.region, FLOORS[floorAt(x, z)] ?? null)];
    this.avisos = new Avisos(this.scene);
    this.golpes.lotado = () => this.avisos.tem;
    this.aquecer.add(this.avisos.molde());
    this.cena = new GolpesHeroi(this.vfx, this.golpes, this.hero, (k) => (this.shake = Math.max(this.shake, k)));
    (this.sacos = new Sacolinhas(this.scene, this.vfx)), (this.pedra = new PedraRetorno(this.scene, this.vfx)), (this.pedraV = new PedraRetorno(this.scene, this.vfx, true)), (this.salas = new SalasFx(this.scene, this.vfx)), (this.terreno = new Terreno(this.scene, this.vfx)), this.salas.aquece((o) => this.aquecer.add(o));
    this.voam = new Arremessos(this.scene, this.vfx, this.hero, this.pos);
    this.cena.aquece(this.ch.d.cls);
    daClasse([...classSkills(this.ch.d.cls).map((k) => k.id), "auto-" + this.hero.weapon], this.hero.weapon);
    this.shots.aquece(this.ch.d.cls);
    this.cena.prepara((g) => void this.aquecer.add(g));
    { const n = this.nuvem.mesh.clone(); (n.visible = true), this.aquecer.add(n); } // o programa da nuvem fica pronto na tela de carregar
    this.ground = new Ground(this.scene, this.vfx, this.world);
    this.social = new Social({
      linha: this.linha, poe: (x, z) => this.world.moveTo(Math.round(x), Math.round(z)), livre: (x, z) => !this.world.map.blocked(x, z),
      me: () => { const m = this.world.me; return { x: m.pos.x, z: m.pos.z, facing: m.facing, t: m.t, montaria: this.world.montado?.id ?? null, bate: this.hero.busy && this.world.combatT > 0 }; },
      ch: this.ch, W: this.world, cena: this.scene, vfx: this.vfx, golpes: this.golpes, overlay: this.overlay, prova: () => this.prova,
      onde: () => ({ mapa: this.prova ? "prova" : this.cave ? "masmorra" : this.region, lugar: this.area, cidade: this.prova || (!this.cave && this.npcs.spots().filter((n) => Math.abs(n.x - this.world.me.x) < 30 && Math.abs(n.z - this.world.me.z) < 30).length >= 3) }),
      diz: (t, c, k, de, itens) => this.say(t, c, k, de, itens), anuncia: (t) => this.anuncia(t), warn: (t) => this.warn(t), bolsa: () => this.version++, bolha: (text) => void (this.bubble = { text, t: 4.5 }),
    });
    if (!data.prova && !this.espelho) this.abreColeta((r) => r.mapa === "vale");
    if (data.prova) this.world.moveTo(...PROVA_AT), this.setFloor(PROVA);
    else if (data.mapa && data.mapa !== "vale") this.world.moveTo(...VOLTA[data.mapa]), this.viaja(data.mapa);
    if (!data.prova && (data.mapa ?? "vale") === "vale") this.adianta(ZONAS.vale);
    this.camAt.copy(this.pos);
    this.applyLook();

    const square = (color: string, w: number, op: number) => {
      const s = new THREE.Shape([new THREE.Vector2(-0.5, -0.5), new THREE.Vector2(0.5, -0.5), new THREE.Vector2(0.5, 0.5), new THREE.Vector2(-0.5, 0.5)]);
      const i = 0.5 - w;
      s.holes.push(new THREE.Path([new THREE.Vector2(-i, -i), new THREE.Vector2(-i, i), new THREE.Vector2(i, i), new THREE.Vector2(i, -i)]));
      const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.13;
      m.visible = false;
      m.renderOrder = 3;
      this.scene.add(m);
      return m;
    };
    this.hover = square("#ffffff", 0.04, 0.55);
    this.aimSq = square("#ff2a1a", 0.075, 1);
    this.goalSq = square("#ffe28a", 0.05, 0.8);
    this.listen();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    this.poeQualidade();
    if (placa.semAceleracao) this.say("O navegador está sem usar a placa de vídeo, e assim o jogo fica lento. Ligue a “aceleração gráfica” nas configurações do navegador (Sistema) e abra de novo.", "#ff9a6a");
    if (data.prova) this.say("Campo de Prova: escolha um monstro na janela e solte. Nada daqui vai pro seu personagem.", "#ffd47f");
    else if (!data.mapa || data.mapa === "vale") this.say(`Bem-vindo a Tresvias, ${data.name}. Fale com o Tobias, o padeiro da feira: ele tem trabalho pra quem começa.`, "#ffd47f");
  }

  // ------------------------------------------------------------------ entrada
  private listen() {
    const on = <K extends keyof WindowEventMap>(t: EventTarget, k: K | string, f: (e: never) => void, o?: AddEventListenerOptions) => {
      t.addEventListener(k as string, f as EventListener, o);
      this.off.push(() => t.removeEventListener(k as string, f as EventListener));
    };
    on(window, "keydown", (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      unlockAudio();
      if (e.code.startsWith("Arrow") || e.code === "Space" || e.code === "Tab" || atalhoAgora(e, this.ch.d.bar) >= 0) e.preventDefault(); // tecla de atalho é do jogo: o navegador não faz nada com ela
      const n = atalhoAgora(e, this.ch.d.bar); this.ctrl = e.ctrlKey && !e.altKey;
      // Shift, Ctrl ou Alt posto num botão: se ele também é par de outro, só vale ao soltar, e se nada foi apertado no meio
      if (!e.repeat) this.solo = null;
      if (n >= 0 && sozinha(e.code) && esperaSoltar(e.code, this.ch.d.bar)) return void (e.repeat || (this.solo = e.code));
      if (n < 0) this.keys.add(e.code);
      if (e.repeat) return;
      if (this.voo.ativo) return;
      if (n >= 0) return this.hotkey(n, e.code); // a barra vem primeiro: a tecla posta nela não faz mais nada
      if (e.code === "Space" || e.code === "Tab") this.world.nextTarget();
      if (e.code === "KeyR") this.montaria();
      if (e.code === "KeyX") this.postura();
      if (e.code === "KeyF") this.world.follow = !this.world.follow;
      if (e.code === "KeyG" || e.code === "KeyZ") this.world.takeNear();
    });
    on(window, "keyup", (e: KeyboardEvent) => {
      this.keys.delete(e.code), (this.ctrl = e.ctrlKey && !e.altKey);
      if (this.solo === e.code) { const n = atalhoAgora({ code: e.code, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false }, this.ch.d.bar); e.preventDefault(), (this.solo = null); if (n >= 0 && !this.voo.ativo) this.hotkey(n, e.code); }
      if (this.mirando?.tecla === e.code) this.solta();
    });
    // andando com W e com o Ctrl na mão, o navegador entende "fechar a aba": ele pergunta antes
    on(window, "beforeunload", (e: BeforeUnloadEvent) => { if (this.ctrl && usaCtrl(this.ch.d.bar)) e.preventDefault(); });
    // botões do lado do mouse: só mexem no jogo se estiverem na barra, e aí não fazem o navegador voltar de página
    on(window, "mousedown", (e: MouseEvent) => { this.solo = null; const t = doMouse(e), n = t ? atalhoAgora(t, this.ch.d.bar) : -1; if (n >= 0) e.preventDefault(), !this.voo.ativo && this.hotkey(n, t!.code); });
    on(window, "mouseup", (e: MouseEvent) => { const t = doMouse(e); if (t && atalhoAgora(t, this.ch.d.bar) >= 0) e.preventDefault(); if (t && this.mirando?.tecla === t.code) this.solta(); });
    on(window, "blur", () => (this.keys.clear(), (this.solo = null), (this.ctrl = false), (this.mirando = null), this.ptr && (this.ptr.down = false)));
    const at = (e: PointerEvent) => {
      const r = this.canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };
    // dois dedos no mapa: aproxima e afasta a câmera
    const dedos = new Map<number, readonly [number, number]>(), vao = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    let abre = 0;
    on(this.canvas, "pointerdown", (e: PointerEvent) => {
      unlockAudio();
      const [x, y] = at(e);
      if (e.pointerType === "touch") {
        dedos.set(e.pointerId, [x, y]);
        if (dedos.size === 2) return (abre = vao()), this.world.stop(), void (this.ptr = null);
      }
      if (this.mirando) {
        // mirando: o clique (ou o dedo) escolhe o lugar; botão direito desiste
        if (e.button === 2) return void (this.mirando = null);
        this.ptr = { x, y, down: false, t: 0, moved: false };
        this.solta();
        if (e.pointerType === "touch") this.ptr = null;
        return;
      }
      this.ptr = { x, y, down: true, t: 0, moved: false };
      (document.activeElement as HTMLElement)?.blur?.();
      this.click(x, y, e.pointerType === "touch", e.button === 2);
    });
    on(this.canvas, "pointermove", (e: PointerEvent) => {
      const [x, y] = at(e);
      if (dedos.has(e.pointerId)) dedos.set(e.pointerId, [x, y]);
      if (dedos.size >= 2) {
        const v = vao();
        if (abre) this.rowsT = THREE.MathUtils.clamp((this.rowsT * abre) / Math.max(20, v), 7.5, 17);
        return void (abre = v);
      }
      if (this.ptr) (this.ptr.x = x), (this.ptr.y = y);
      else this.ptr = { x, y, down: false, t: 0, moved: false };
      if (e.pointerType === "touch" && !this.ptr.down) this.ptr = null;
    });
    on(window, "pointercancel", (e: PointerEvent) => void dedos.delete(e.pointerId));
    on(window, "pointerup", (e: PointerEvent) => {
      dedos.delete(e.pointerId);
      if (this.ptr) this.ptr.down = false;
      if (e.pointerType === "touch") this.ptr = null;
    });
    on(this.canvas, "pointerleave", () => (this.ptr = this.ptr?.down ? this.ptr : null));
    on(this.canvas, "contextmenu", (e: Event) => e.preventDefault());
    on(this.canvas, "wheel", (e: WheelEvent) => {
      e.preventDefault();
      this.zoom(Math.sign(e.deltaY));
    }, { passive: false });
  }
  zoom(d: number) {
    this.rowsT = THREE.MathUtils.clamp(this.rowsT * (1 + d * 0.1), 7.5, 17);
  }
  escape() {
    if (this.mirando) return void (this.mirando = null);
    this.world.stop();
    this.dropTarget();
    this.corpse = this.lista = null;
    this.talk = null;
  }
  // largar o alvo avisa o servidor: sem isso, lá você continuava batendo
  duelo: string | null = null; // com quem é o duelo de agora
  toque = false; // celular: só ele tem o botão de agir
  dropTarget() {
    this.world.soltaAlvo();
  }
  // ---- mira livre (REGRAS.md): na tecla, segurar mostra onde vai cair e soltar dispara ali (um toque rápido já sai no cursor). Clicando
  // na barra, ou no celular, o próximo toque no chão é que escolhe; tocar de novo na habilidade solta no alvo
  private solo: string | null = null; // Shift, Ctrl ou Alt segurado, esperando soltar
  private ctrl = false;
  private mirando: { id: string; tecla: string | null } | null = null;
  hotkey(i: number, tecla: string | null = null) {
    if (this.voo.ativo) return;
    const ref = this.ch.d.bar[i];
    if (!ref) return;
    if (ref[0] !== "s") return void this.world.potion(ref.slice(2));
    const id = ref.slice(2), s = SKILL[id], W = this.world, era = this.mirando;
    this.mirando = null;
    if (!s || !tipoMira(s) || W.me.dead || !this.ch.skillLv(id)) return W.cast(id);
    if (era?.id === id && !tecla) return W.cast(id, this.semCursor(id)); // segundo toque: no alvo (ou logo à frente)
    if (tecla && !this.ptr) return W.cast(id, this.semCursor(id));
    if (W.wait(id) > 0.6 || this.ch.d.mp < skillMp(s, this.ch.skillLv(id))) return W.cast(id); // ela mesma diz por que não dá
    this.mirando = { id, tecla };
  }
  // sem mouse: no alvo marcado, se ele alcança; senão, à frente de quem usa
  private semCursor(id: string): [number, number] | undefined {
    const W = this.world, t = W.target, me = W.me, R = this.ch.comArma(SKILL[id]).range ?? 1;
    if (t && t.sim.state !== "dead" && cheb(t.x, t.z, me.x, me.z) <= R && SKILL[id].kind !== "blink") return undefined;
    return [Math.round(me.x + Math.sin(me.facing) * R), Math.round(me.z + Math.cos(me.facing) * R)];
  }
  // o lugar debaixo do cursor (em cima de um inimigo, é ele)
  private sobCursor(): [number, number] | undefined {
    if (this.dedo && this.mirando) { const m = this.world.me, R = SKILL[this.mirando.id].range ?? 1, k = Math.min(1, Math.hypot(...this.dedo)), a = Math.atan2(this.dedo[1], this.dedo[0]); return [Math.round(m.x + Math.cos(a) * k * R), Math.round(m.z + Math.sin(a) * k * R)]; }
    if (!this.ptr) return this.mirando ? this.semCursor(this.mirando.id) ?? (this.world.target ? [this.world.target.x, this.world.target.z] : undefined) : undefined;
    const { hit, tile } = this.pick(this.ptr.x, this.ptr.y), m = hit?.kind === "mob" ? this.world.mobs.find((q) => q.id === hit.id) : null;
    return m ? [m.x, m.z] : tile;
  }
  private solta() {
    const q = this.mirando, at = this.sobCursor();
    this.mirando = null;
    if (!q) return;
    // corrida com alvo marcado e o cursor pro lado dele: é nele
    const W = this.world, t = W.target, me = W.me;
    if (at && SKILL[q.id].kind === "rush" && t && t.sim.state !== "dead" && cheb(t.x, t.z, me.x, me.z) <= SKILL[q.id].range!) {
      const a = Math.atan2(at[0] - me.x, at[1] - me.z) - Math.atan2(t.x - me.x, t.z - me.z);
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 1.05 || cheb(at[0], at[1], me.x, me.z) <= 1) return W.cast(q.id); // cursor em cima de si mesmo também
    }
    W.cast(q.id, at);
  }
  setBar(i: number, ref: string | null) {
    this.age("barra", [i, ref]);
  }
  swapBar(a: number, b: number) {
    this.age("trocaBarra", [a, b]);
  }
  raise(id: string) {
    this.age("sobe", [id], (r) => r.ok && sfx.treino());
  }
  devolve(p: "vit" | "int" | "for" | "des" | "tudo") {
    this.age("devolve", [p], (r) => { if (!r.ok) return void (r.reason && this.warn(r.reason)); if (p === "tudo") sfx.treino(), this.show("Atributos refeitos", "Todos os pontos voltaram"); });
  }
  largaMissao(id: string) { this.age("largaMissao", [id], (r) => { if (r.ok) sfx.click(), this.version++, this.save(); else if (r.reason) this.warn(r.reason); }); }
  descarta(id: string, n: number) { this.age("descarta", id.startsWith("ferr-") ? [id] : [id, n], (r) => { if (r.ok) sfx.click(), this.version++, this.save(); else if (r.reason) this.warn(r.reason); }); }
  desce(id: string) { this.age("desce", [id], (r) => !r.ok && r.reason && this.warn(r.reason)); }
  poeDons(r: Record<string, number>) { this.age("dons", [Object.entries(r).map(([id, n]) => `${id}:${n}`).join(",")], (q) => (q.ok ? (sfx.treino(), this.version++, this.save()) : q.reason && this.warn(q.reason))); }
  escolheSub(sub: string, feito?: () => void) { this.age("subclasse", [sub], (q) => (q.ok ? (sfx.treino(), this.version++, this.save(), feito?.()) : q.reason && this.warn(q.reason))); }
  refazHabilidades() {
    this.age("refazer", [], (r) => (r.ok ? (sfx.treino(), this.show("Habilidades refeitas", "Todos os pontos voltaram")) : r.reason && this.warn(r.reason)));
  }

  // o que está embaixo do cursor: bicho, morador ou corpo (pelo corpo na tela) — senão, o quadrado
  private v = new THREE.Vector3();
  private toScreen(x: number, y: number, z: number): [number, number] {
    this.v.set(x, y + terrainH(x, z), z).project(this.camera);
    return [(this.v.x * 0.5 + 0.5) * this.cssW, (0.5 - this.v.y * 0.5) * this.cssH];
  }
  private pick(px: number, py: number, folga = 1) {
    const unit = this.cssH / this.rows;
    let best: { kind: Alvo; id: number | string } | null = null, bd = folga;
    const todos: { kind: Alvo; id: number | string; d: number }[] = [];
    const test = (x: number, z: number, h: number, w: number, kind: Alvo, id: number | string, bias = 0, base = 0) => {
      const [sx, sy] = this.toScreen(x, base + h * 0.45, z);
      const d = Math.hypot((px - sx) / (w * unit), (py - sy) / (h * 0.5 * unit)) + bias;
      if (d < folga) todos.push({ kind, id, d });
      if (d < bd) (bd = d), (best = { kind, id });
    };
    const me = this.world.me;
    for (const m of this.world.mobs) if (cheb(m.x, m.z, me.x, me.z) < 16 && !m.sim.hide && m.sim.state !== "dead") test(m.pos.x, m.pos.z, 1.3, 0.62, "mob", m.id);
    for (const n of this.npcs.spots()) if (this.mesmaCasa(n) && Math.abs(n.x - me.x) < 16 && Math.abs(n.z - me.z) < 14) test(n.x, n.z, 1.9, 0.45, "npc", n.id, 0, n.andar * PE_DIREITO);
    for (const o of this.social.outros) test(o.x, o.z, 1.8, 0.42, "outro", o.id, 0.15);
    for (const c of this.world.corpses) {
      const s = this.sacos.onde(c.id);
      if (s) test(s.x, s.z, 0.75, 0.5, "corpse", c.id, 0.1);
      if (c.gold || c.items.length || (!c.dono && this.world.daCouro(c))) test(c.x, c.z, 0.7, 0.6, "corpse", c.id, 0.25);
    }
    for (const { perto: p } of [this.pedra, this.pedraV]) if (p) test(p.x, p.z, 3, 0.7, "pedra", p.id, 0.1);
    for (const q of this.coisasT()) test(q.x, q.z, q.h, q.w, "terra", q.id, 0.05);
    if (this.salas.perto) test(this.salas.perto.x, this.salas.perto.z, 2.8, 1.1, "portal", "portal", 0.1);
    if (!this.casas.dentro) for (const q of this.world.jaz.pontos) if (Math.abs(q.x - me.x) < 16 && Math.abs(q.z - me.z) < 14) test(q.x, q.z, ALTURA[q.of] ?? 1, q.of === "lenhador" ? 0.6 : 0.68, "ponto", q.id, 0.12);
    const dir = this.v.set((px / this.cssW) * 2 - 1, 1 - (py / this.cssH) * 2, 0.5).unproject(this.camera).sub(this.camera.position).normalize();
    const chao = (alt: number): [number, number] => {
      const k = (terrainH(this.pos.x, this.pos.z) + alt - this.camera.position.y) / dir.y;
      return [Math.round(this.camera.position.x + dir.x * k), Math.round(this.camera.position.z + dir.z * k)];
    };
    const c = this.casas.dentro?.c, a = this.casas.andar;
    let tile = chao(a * PE_DIREITO), andar: Andar = a;
    if (c?.cima) {
      // de cima, o que não é assoalho de lá é o térreo
      if (a && !chaoDeCima(c, ...tile)) (tile = chao(0)), (andar = 0);
      // degrau: fica mais alto que o chão, então conta pelo lugar na tela. Clicou na escada, vai pro outro andar
      const e = c.cima.escada, n = e.length - 2;
      for (let q = 1; q <= n; q++) {
        const [sx, sy] = this.toScreen(e[q][0], ((q - 0.5) / n) * PE_DIREITO, e[q][1]);
        if (Math.hypot(px - sx, (py - sy) * 1.15) < unit * 0.62) (tile = a ? e[0] : e[n + 1]), (andar = a ? 0 : 1);
      }
    }
    return { andar, hit: best as { kind: Alvo; id: number | string } | null, tile, todos };
  }
  // vai até um quadrado que pode estar no outro andar da casa: primeiro a escada, depois o resto
  private vaiPara(x: number, z: number, andar: Andar, r = 0, then: (() => void) | null = null) {
    const w = this.world, c = this.casas.dentro?.c, a = this.casas.andar;
    if (!c?.cima || a === andar) return w.walkTo(x, z, r, then);
    const e = c.cima.escada, [sx, sz] = a ? e[1] : e[e.length - 2];
    if (w.me.x === sx && w.me.z === sz) return w.walkTo(x, z, r, then);
    w.walkTo(sx, sz, 0, () => (this.casas.confere(w.me.x, w.me.z), w.walkTo(x, z, r, then)));
  }
  // gente dentro de casa só existe pra quem está na mesma casa
  private mesmaCasa(n: { x: number; z: number; andar?: Andar }) {
    return casaEm(Math.round(n.x), Math.round(n.z)) === (this.casas.dentro?.c ?? null) && this.casas.ve(Math.round(n.x), Math.round(n.z), n.andar ?? 0);
  }
  // casa embaixo do cursor (parede, telhado ou porta), vista por fora
  private casaSob(px: number, py: number): Casa | null {
    if (this.cave) return null;
    const c = this.camera.position, chao = terrainH(this.pos.x, this.pos.z);
    const d = new THREE.Vector3((px / this.cssW) * 2 - 1, 1 - (py / this.cssH) * 2, 0.5).unproject(this.camera).sub(c).normalize();
    return this.casas.raio(new THREE.Vector3(c.x, c.y - chao, c.z), d);
  }
  // ---- várias coisas no mesmo lugar: abre uma lista, e quem joga escolhe
  private lista: { x: number; y: number; de: [number, number]; l: (Opcao & { faz: () => void })[] } | null = null;
  private opcoes(q: { kind: Alvo; id: number | string }): (Opcao & { faz: () => void })[] {
    const w = this.world;
    if (q.kind === "corpse") {
      const c = w.corpses.find((k) => k.id === q.id), l: (Opcao & { faz: () => void })[] = [];
      if (!c) return l;
      const n = c.items.length;
      if (c.gold || n) l.push({ of: "menu", icone: "mochila", nome: c.chao ? c.name : `Sacolinha: ${c.name}`, sub: [n && (n === 1 ? nomeItem(c.items[0]) : `${n} itens`), c.gold && `${c.gold.toLocaleString("pt-BR")} de ouro`].filter(Boolean).join(", "), faz: () => w.openCorpse(c) });
      if (c.couro && !c.dono && w.daCouro(c)) l.push({ of: "itens", icone: "ferr-couro-1", nome: `Esfolar: ${c.name}`, sub: "Tirar o couro", faz: () => w.coleta(c.couro!) });
      return l;
    }
    if (q.kind === "npc") { const n = this.npcs.spots().find((k) => k.id === q.id); return n ? [{ of: "retratos", icone: n.id, nome: n.name, sub: n.role, faz: () => this.approach(n.id) }] : []; }
    if (q.kind === "pedra") { const p = VIAGEM.find((k) => k.id === q.id)!, viaja = { of: "menu" as const, icone: "sv-pedra", nome: "Viajar", sub: "Escolher outra pedra deste mapa", faz: () => this.vaiViajar(p.id) }; return !PEDRAS.includes(p) ? [viaja] : [viaja, { of: "itens", icone: "ferr-mineracao-1", nome: "Pedra de Retorno", sub: p.id === pedraDe(this.ch.d.lar).id ? "Ir pro meu terreno" : `Marcar ${p.nome}`, faz: () => this.vaiMarcar(p.id) }]; }
    if (q.kind === "terra") { const c = this.coisasT().find((k) => k.id === q.id); return c ? [{ of: "itens", icone: "ferr-ervas-1", nome: c.nome, sub: c.sub, faz: () => this.vaiNaTerra(c.id) }] : []; }
    if (q.kind === "portal") return [{ of: "menu", icone: "masmorras", nome: "Portal das masmorras", sub: "Achar grupo e entrar", faz: () => this.abreMasmorras() }];
    if (q.kind === "outro") { const o = this.social.quem(q.id as string); const r = this.rival(q.id as string); return o ? [{ of: "classes", icone: o.d.cls, nome: o.nome, sub: r ? (this.duelo ? "Seu rival no duelo" : "Inimigo") : "Jogador", faz: () => (r ? w.attack(r) : this.social.escolhe(o.id)) }] : []; }
    if (q.kind === "ponto") { const p = w.jaz.pontos.find((k) => k.id === q.id)!, o = OFICIOS[p.of]; return [{ of: "itens", icone: `ferr-${p.of}-1`, nome: o.ponto[p.tier], sub: o.nome, faz: () => w.coleta(p) }]; }
    return [];
  }
  // no duelo, tocar no rival é mirar nele (não abrir as opções de conversa)
  // e fora dele, tocar em alguém do outro lado, ou procurado, é atacar. Quem é neutro (mapa aberto) só se ataca de propósito, pelo botão
  private vultoDe(id: string) { return this.world.mobs.find((m) => m.quem === id) ?? null; }
  private rival(id: string) {
    const o = this.social.quem(id), m = o && this.vultoDe(id);
    return m && (!!this.espelho?.arena || o.nome === this.duelo || this.social.relacao(o) === "inimigo" || (o.rep ?? 0) >= 2 || this.world.target === m) ? m : null;
  }
  // o servidor ainda é o de antes das facções
  get semGuerra() { return !!this.linha && !this.linha.l.faccoes; }
  podeAtacar(id: string) { return !!this.vultoDe(id); }
  atacaGente(id: string) { const m = this.vultoDe(id); if (m) this.world.attack(m), this.social.escolhe(null); }
  private abreLista(x: number, y: number, l: (Opcao & { faz: () => void })[]) {
    const w = this.world;
    this.lista = { x, y, de: [w.me.x, w.me.z], l };
    sfx.click();
  }
  escolheDaLista(i: number) {
    const q = this.lista?.l[i];
    this.lista = null;
    q?.faz();
  }
  fechaLista() { this.lista = null; }
  // o que dá pra fazer sem sair do lugar: é o botão de agir do celular
  // sacolinhas perto uma da outra abrem todas juntas: na lista elas são uma linha só
  private junta(l: (Opcao & { faz: () => void })[]) {
    const sacos = l.filter((q) => q.icone === "mochila"); if (sacos.length < 2) return l;
    return l.flatMap((q) => (q === sacos[0] ? [{ ...q, nome: `${sacos.length} sacolinhas`, sub: "Abrir todas juntas" }] : q.icone === "mochila" ? [] : [q]));
  }
  private aoAlcance() {
    const w = this.world, m = w.me, l: { d: number; q: { kind: Alvo; id: number | string } }[] = [], junto = (x: number, z: number, r: number, q: { kind: Alvo; id: number | string }) => { const d = Math.hypot(x - m.x, z - m.z); if (d <= r) l.push({ d, q }); };
    if (m.dead || this.voo.ativo || this.talk || this.corpse) return [];
    for (const c of w.corpses) if (c.gold || c.items.length || (!c.dono && w.daCouro(c))) junto(c.x, c.z, 4.5, { kind: "corpse", id: c.id });
    if (w.combatT <= 0) {
      for (const n of this.npcs.spots()) if (this.mesmaCasa(n) && n.andar === this.casas.andar) junto(n.x, n.z, 3.2, { kind: "npc", id: n.id });
      for (const { perto: p } of [this.pedra, this.pedraV]) if (p) junto(p.x, p.z, 3.5, { kind: "pedra", id: p.id });
      for (const q of this.coisasT()) junto(q.x, q.z, 2.6 + q.w, { kind: "terra", id: q.id });
      if (this.salas.perto) junto(this.salas.perto.x, this.salas.perto.z, 3.5, { kind: "portal", id: "portal" });
      if (!this.casas.dentro) for (const q of w.jaz.pontos) junto(q.x, q.z, 3.2, { kind: "ponto", id: q.id });
    }
    return this.junta(l.sort((a, b) => a.d - b.d).flatMap((q) => this.opcoes(q.q)));
  }
  agir(x: number, y: number) {
    const l = this.aoAlcance();
    if (l.length > 1) this.abreLista(x, y, l);
    else l[0]?.faz();
  }
  /** Botão de atacar do celular: bate no mais perto; com alvo, troca pro seguinte. */
  ataca() { this.world.nextTarget(); }
  // só marcar, ou voltar a atacar (o quadro do alvo e as opções têm o botão)
  // Guerreiro: esta postura, ou a próxima
  postura(p?: Postura) {
    const W = this.world, m = W.mec;
    if (this.ch.d.cls !== "guerreiro" || W.me.dead) return;
    if (m.trocaT > 0 && p !== m.postura) return void this.say("Espere um instante pra trocar de postura.");
    W.poePostura(p ?? POSTURAS[(POSTURAS.indexOf(m.postura) + 1) % POSTURAS.length]);
  }
  alternaManso() { this.world.mudaManso(!this.world.manso); }
  // ---- o direcional do celular, e a habilidade mirada com o dedo: segurar e arrastar escolhe o lugar, soltar dispara
  private ana: [number, number] = [0, 0];
  direcional(x: number, z: number) {
    if (Math.hypot(x, z) < 0.28) return void (this.ana = [0, 0]);
    const a = Math.round(Math.atan2(z, x) / (Math.PI / 4)) * (Math.PI / 4);
    this.ana = [Math.round(Math.cos(a)), Math.round(Math.sin(a))];
    this.lista = null;
  }
  private dedo: [number, number] | null = null;
  seguraHab(i: number): boolean {
    const ref = this.ch.d.bar[i], id = ref?.slice(2) ?? "", s = ref?.[0] === "s" ? SKILL[id] : null, W = this.world;
    this.dedo = null;
    if (!s || !tipoMira(s) || W.me.dead || this.voo.ativo || !this.ch.skillLv(id) || W.wait(id) > 0.6 || this.ch.d.mp < skillMp(s, this.ch.skillLv(id))) return false;
    this.mirando = { id, tecla: "dedo" };
    return true;
  }
  arrastaHab(x: number, z: number) { this.dedo = Math.hypot(x, z) < 0.18 ? null : [x, z]; }
  soltaHab(vale: boolean) {
    const q = this.mirando;
    if (!q || q.tecla !== "dedo") return;
    if (!vale) this.mirando = null;
    else if (this.dedo) this.solta();
    else (this.mirando = null), this.world.cast(q.id, this.semCursor(q.id));
    this.dedo = null;
  }
  // `so`: botão direito em cima de um inimigo só marca, sem atacar
  private click(px: number, py: number, toque = false, so = false) {
    if (this.voo.ativo) return;
    if (this.world.me.dead) return;
    if (this.lista) return void (this.lista = null);
    const { hit, tile, andar, todos } = this.pick(px, py, toque ? 1.35 : 1), w = this.world;
    if (hit && hit.kind !== "mob") {
      const l = this.junta(todos.filter((q) => q.kind !== "mob").sort((a, b) => a.d - b.d).flatMap((q) => this.opcoes(q))).filter((q, i, t) => t.findIndex((k) => k.nome === q.nome && k.sub === q.sub) === i).slice(0, 7);
      if (l.length > 1) return this.abreLista(px, py, l);
      if (l.length === 1 && l[0].icone === "mochila") return l[0].faz();
    }
    if (hit?.kind === "mob") { const m = w.mobs.find((q) => q.id === hit.id) ?? null; return so && m ? w.marca(m) : w.attack(m); }
    if (hit?.kind === "corpse") {
      const c = w.corpses.find((c) => c.id === hit.id)!;
      if (!c.gold && !c.items.length && c.dono) return this.warn(`Esta sacolinha é de ${c.dono}, que causou mais dano.`);
      return c.gold || c.items.length || !c.couro ? w.openCorpse(c) : w.coleta(c.couro);
    }
    if (hit?.kind === "npc") return this.approach(hit.id as string);
    if (hit?.kind === "pedra") return this.vaiViajar(hit.id as string);
    if (hit?.kind === "terra") return this.vaiNaTerra(hit.id as string);
    this.talk = null;
    if (hit?.kind === "outro") {
      const rival = this.rival(hit.id as string);
      return rival ? (so ? w.marca(rival) : w.attack(rival)) : this.social.escolhe(hit.id as string);
    }
    this.social.escolhe(null);
    if (hit?.kind === "ponto") return w.coleta(w.jaz.pontos.find((q) => q.id === hit.id)!);
    // clicou na casa: entra nela
    const c = this.casaSob(px, py);
    if (c) return this.vaiPara(c.porta, frente(c) - 2, 0);
    this.vaiPara(...tile, andar);
  }
  // a janela da fila das masmorras de grupo. Do portal da cidade, chega-se perto antes
  // quanto falta pra beber de novo, e o total, pro relógio do ícone
  private recarga(id: string): { cd: number; max: number } {
    const W = this.world, t = tpl(id), g = goleDe(t.heal), cheia = g ? esperaPocao(g, !!this.espelho?.masm || !!this.espelho?.arena || W.pvpT > 0 || !!this.duelo) : 0, resta = (g && W.cds[g]) || 0, falta = this.espelho ? resta : Math.min(cheia, resta);
    if (t.tonico) return { cd: Math.max(W.potCd, W.tonCd), max: W.tonCd > 0 ? t.tonico.espera : 1 };
    return falta > W.potCd ? { cd: falta, max: falta > cheia ? (falta > POCAO_CHEFE_S ? esperaPocao(g!, true) : g === "pocao-vida" ? POCAO_CHEFE_S : Math.max(MANA_CHEFE_S, falta)) : cheia } : { cd: W.potCd, max: 1 };
  }
  abreMasmorras() { const p = this.salas.perto, abre = () => window.dispatchEvent(new CustomEvent("aurem-masmorras")); p ? this.vaiPara(p.x, p.z, 0, 3, abre) : abre(); }
  // Pedra de Viagem: chega perto e o mapa abre, com todas acesas. Escolheu uma, já está lá (`teleporta`, em acoes.ts)
  private vaiViajar(id: string) {
    const p = VIAGEM.find((q) => q.id === id)!, w = this.world, abre = () => (w.combatT > 0 ? this.warn("Só fora de luta.") : void window.dispatchEvent(new CustomEvent("aurem-mapa")));
    if (cheb(w.me.x, w.me.z, p.x, p.z) <= 3) return abre();
    this.vaiPara(p.x, p.z, 0, 2, abre);
  }
  teleporta(id: string) {
    const p = VIAGEM.find((q) => q.id === id); if (!p) return;
    this.vfx.pillar(this.pos.clone(), "#8fd0ff", 1.4, 0.6);
    this.age("teleporta", [id], (r) => {
      if (!r.ok) return void (r.reason && this.warn(r.reason));
      this.world.stop(), (this.world.target = null), toca("sagrado*.6 harpa@.1*.5"), (this.fade = 1);
      this.show(p.nome, "Pedra de Viagem");
    });
  }
  // Pedra de Retorno: chega perto e marca
  private vaiMarcar(id: string) {
    const p = PEDRAS.find((q) => q.id === id)!, w = this.world, marca = () => {
      if (this.espelho) this.janelaT("ida"); // daqui também se vai pro terreno próprio
      if (pedraDe(this.ch.d.lar).id === id) return this.warn(`O Retorno já traz você pra ${p.nome}.`);
      this.age("marca", [id], (r) => {
        if (!r.ok) return;
        this.vfx.pillar(new THREE.Vector3(p.x, 0, p.z), "#8fd0ff", 1.4, 0.7), this.vfx.ring(new THREE.Vector3(p.x, 0, p.z), 2, 0.6, "#8fd0ff", 0.4);
        toca("sagrado*.6 harpa@.1*.5"), this.hero.gesto("acena", 0.15, true);
        this.say(`Retorno marcado: ${p.nome}.`, "#8fd0ff"), this.toast("retorno", `Retorno marcado: ${p.nome}`, "#bfe4ff", "golpes");
      });
    };
    this.vaiPara(p.x, p.z, 0, 2, marca);
    if (!w.me.path.length && cheb(w.me.x, w.me.z, p.x, p.z) <= 2) (w.me.goal = null), marca();
  }
  // ------------------------------------------------------------------ terreno próprio (sim/terreno.ts)
  // de quem é o terreno em que se está. Sozinho, só existe o seu, e serve pra testar
  terraV(): TerraVista | null {
    if (this.espelho) return this.espelho.terra;
    const t = this.ch.d.terra; return t && this.cave?.floor.name === TERRENO ? { dono: "eu", nome: this.ch.d.name, meu: true, covas: t.covas, tem: t.tem, visita: t.visita, em: 0 } : null;
  }
  get agoraT() { return Date.now() + (this.espelho?.relogioT ?? 0); }
  private get balcao() { return this.talk?.id ?? (this.terraV()?.meu ? "casa" : undefined); }
  private janelaT(tela: string) { window.dispatchEvent(new CustomEvent("aurem-terra", { detail: tela })); }
  // o que dá pra clicar no terreno, com o que dizer de cada coisa
  private coisasT(): { id: string; x: number; z: number; h: number; w: number; nome: string; sub: string }[] {
    if (this.terreno.perto) return [{ id: "porteira", ...this.terreno.perto, h: 2.9, w: 1.3, nome: "Porteira do Campo Novo", sub: "Ir pro meu terreno" }];
    const v = this.terraV(), f = this.cave?.floor; if (!v || f?.name !== TERRENO) return [];
    const andar = -f.depth - 1, t = { ...v.tem, fogao: 1, bau: 1, placa: 1 } as Record<string, number | undefined>, NOME: Record<Movel, [string, string, number, number]> = { placa: ["Placa do terreno", "Construir e receber visita", 1.6, 0.8], poco: ["Poço", "Regar tudo", 2, 1], moinho: ["Moinho", "Moer trigo", 3.6, 1.6], fogao: ["Fogão", "Cozinhar", 1.4, 0.9], bau: ["Baú de casa", "O seu armazém", 0.9, 0.7], bancada: ["Mesa de trabalho", "Costurar e fazer poções", 1.2, 1] };
    const l = (Object.keys(MOVEIS) as Movel[]).filter((k) => MOVEIS[k].andar === andar && (v.meu || k === "poco") && (t[k] || (v.meu && MELHORA[k as ObraT]))).map((k) => { const [nome, sub, h, w] = NOME[k]; return { id: k as string, x: f.ox + MOVEIS[k].x, z: f.oz + MOVEIS[k].z, h, w, nome, sub: t[k] ? sub : "Ainda não construído" }; });
    if (andar === 0) v.covas.forEach((c, i) => l.push({ id: "cova:" + i, x: f.ox + COVAS[i][0] + 0.5, z: f.oz + COVAS[i][1] + 0.5, h: 0.9, w: 1, nome: !c ? "Cova vazia" : c.c === "mato" ? "Mato e pedra" : CULTURA[c.c].nome, sub: this.dizCova(c, v.meu) }));
    return l;
  }
  private dizCova(c: Cova | null, meu: boolean): string {
    const n = this.agoraT; if (!c) return meu ? "Plantar" : ""; if (c.c === "mato") return meu ? "Limpar" : "";
    if (pronta(c, n)) return meu ? "Colher" : "Pronta";
    const min = Math.max(1, Math.ceil(((1 - cresceu(c, n)) * horasDe(c) * HORA) / 60e3)), falta = min >= 60 ? `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ""}` : `${min} min`;
    return querAgua(c, n) ? `Regar. Pronta em ${falta}` : `Regada. Pronta em ${falta}`;
  }
  private vaiNaTerra(id: string) {
    const q = this.coisasT().find((k) => k.id === id); if (!q) return;
    const w = this.world, x = Math.round(q.x), z = Math.round(q.z), R = id === "porteira" || id === "moinho" ? 3 : 2, faz = () => this.usaTerra(id);
    this.vaiPara(x, z, 0, R, faz);
    if (!w.me.path.length && cheb(w.me.x, w.me.z, x, z) <= R) (w.me.goal = null), faz();
  }
  private usaTerra(id: string) {
    const v = this.terraV(); if (id === "porteira") return this.janelaT("ida"); if (!v) return;
    if (id === "poco" && v.tem.poco) return this.terra("terraRega", [null]);
    if (!id.startsWith("cova:")) return this.janelaT(id === "placa" || (v.tem[id as ObraT] ?? (id === "fogao" || id === "bau" ? 1 : 0)) ? id : "placa");
    const i = +id.slice(5), c = v.covas[i], n = this.agoraT;
    if (!c) return v.meu ? this.janelaT(id) : undefined;
    if (c.c === "mato") return v.meu ? this.terra("terraLimpa", [i]) : undefined;
    if (pronta(c, n)) return v.meu ? this.terra("terraColhe", [i]) : this.warn("Só quem plantou pode colher.");
    if (querAgua(c, n)) return this.terra("terraRega", [i]);
    this.warn(this.dizCova(c, v.meu) + ".");
  }
  // toda ação do terreno passa por aqui: pede, e mostra o que aconteceu
  terra(a: string, args: unknown[], pronto: (r: Resposta) => void = () => {}) {
    const i = typeof args[0] === "number" ? args[0] : -1, v = this.terraV();
    this.age(a, args, (r) => {
      if (!r.ok) return;
      const sobe = (r.subiu as number) || 0;
      if (a === "terraPlanta") toca("passo-terra*1.2 passo-folhas@.12"), this.hero.gesto("pega", 0.15, true);
      else if (a === "terraRega") { toca("agua-jorra*.7^1.1 goteira@.25"), this.hero.gesto("pega", 0.15, true); (v?.covas ?? []).forEach((c, k) => { if (c && (i < 0 || i === k) && c.c !== "mato" && !pronta(c, this.agoraT)) this.terreno.agua(k); }); if (i < 0) this.say(`Regou ${r.n} ${r.n === 1 ? "cova" : "covas"}.`, "#9fe0ff"); }
      else if (a === "terraLimpa") { toca("passo-terra*1.3 pedrinha@.15 passo-folhas@.25"), this.hero.gesto("pega", 0.15, true); this.show(r.falta ? "Uma a menos" : "O terreno é seu!", r.falta ? `Falta limpar ${r.falta}` : "Clique numa cova vazia pra plantar"); if (!r.falta) vinheta("missao"); }
      else if (a === "terraColhe") { toca("tesoura*.5^.9 passo-folhas@.04*1.2 pega-pano@.16"), this.hero.gesto("pega", 0.15, true); for (const [id, n] of r.vem as [string, number][]) this.toast(id, `${nomeDe(id)} ×${n}`, "#d8f0b0"), this.say(`Colheu ${nomeDe(id)} ×${n}.`, "#d8f0b0"); if (r.resta) this.say(`A árvore continua: ainda dá ${r.resta} ${r.resta === 1 ? "colheita" : "colheitas"}.`, "#d8f0b0"); this.overlay.damage(this.head(this.pos, 2.3), `+${r.xp} XP`, "xp"); }
      else if (a === "terraMelhora") sfx.forge(), vinheta("missao"), this.show(String(r.nome), "Pronto, e é seu");
      if (sobe) this.subiuOficio("plantio", sobe);
      pronto(r), this.save();
    });
  }
  approach(id: string) {
    const n = this.npcs.spots().find((q) => q.id === id);
    if (!n) return;
    const w = this.world, x = Math.round(n.x), z = Math.round(n.z), c = casaEm(x, z);
    let to: [number, number] = [x, z], r = 2;
    if (c) {
      // atrás do balcão: o freguês para do lado de cá, dentro da mesma casa
      let bd = 1e9;
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
        const d = Math.hypot(i, j - 2) + (Math.hypot(i, j) < 0.5 ? 9 : 0);
        if (d < bd && casaEm(x + i, z + j) === c && !degrau(c, x + i, z + j) && !this.casas.tomado(c, x + i, z + j, n.andar, this.noTerreo) && !this.npcs.occupies(x + i, z + j, n.andar)) (bd = d), (to = [x + i, z + j]), (r = 0);
      }
    }
    this.vaiPara(...to, n.andar, r, () => w.events.push({ k: "npc", id }));
    // já do lado dele: fala na hora, e a chegada não fala de novo
    if (!w.me.path.length && this.casas.andar === n.andar && cheb(w.me.x, w.me.z, x, z) <= 3) (w.me.goal = null), w.events.push({ k: "npc", id });
  }

  // ------------------------------------------------------------------ mochila, loja, conversa
  // Toda ação passa por aqui (src/sim/acoes.ts). Sozinho, a conta é feita na hora. No online quem faz é o servidor: `NA_HORA` já aparece feita enquanto a
  // resposta vem, porque só depende do que já está na sua mochila; o resto espera a resposta (um piscar).
  private espelho: Espelho | null = null;
  private esperam = new Map<number, (r: Resposta) => void>();
  private pedidoN = 0;
  // diz ao servidor "cheguei, conta o que há aqui". No meio do voo ou da viagem ainda não dá: fica devendo, e sai assim que der (sem isso o servidor
  // esperava 90 segundos sem ouvir os passos, e loja, missão e pedra diziam "chegue mais perto")
  private deve = false;
  private mundoNovo() { this.deve = !!this.espelho; this.cobra(); }
  private cobra() { if (this.deve && this.espelho && this.pronto && !this.viagem && !this.voo.ativo) (this.deve = false), this.espelho.zera(); }
  // jogando sozinho (fora do online): o terreno é um chão como os outros, e a volta é pra onde se estava
  private voltaT: [number, number] | null = null;
  private terraSo(): Pick<Quem, "terra" | "viagem"> {
    const f = this.cave?.floor, m = this.world.me, aqui = f?.name === TERRENO ? { dono: this.ch, meu: true, andar: -f.depth - 1, x: m.x - f.ox, z: m.z - f.oz } : null;
    return { terra: aqui, viagem: { vai: () => { const q = FLOORS.find((k) => k.name === TERRENO)!; if (!aqui) this.voltaT = [m.x, m.z]; this.world.moveTo(q.ox + CHEGA_T[0], q.oz + CHEGA_T[1]), this.changeFloor(FLOORS.indexOf(q), "down"); }, sai: () => { this.world.moveTo(...(this.voltaT ?? VOLTA.vale)), this.changeFloor(-1, "up"); }, lista: () => [] } };
  }
  noMapa: string | null = null; // a missão escolhida pro mapa (ui/foco.ts)
  teste(a: string, args: unknown[], pronto: (r: Resposta) => void) { this.age(a, args, pronto); } // mundo de teste (ui/Teste.tsx)
  admin(k: string, v: number | string | null, pronto: (r: Resposta) => void) { this.age("admin", [k, v], pronto); } // modo admin (ui/Admin.tsx): o servidor confere se é a conta do dono
  private age(a: string, args: unknown[], pronto: (r: Resposta) => void = () => {}) {
    const faz = () => fazAcao({ ch: this.ch, W: this.world, cofre: this.vault, rng: this.rng, perto: () => true, onde: () => this.onde, ...this.terraSo() }, a, args), fim = (r: Resposta) => { if (!r.ok && r.reason) this.warn(r.reason); pronto(r), this.version++; };
    if (!this.espelho) return fim(faz());
    const l = this.linha!.l, n = ++this.pedidoN;
    if (l.estado !== "ligada") return this.warn("Sem ligação com o servidor.");
    l.manda({ t: "faz", n, a, args: args.map((q) => q ?? null) });
    if (!NA_HORA.has(a)) return void this.esperam.set(n, fim);
    const evs = this.ch.events.length, r = faz();
    this.ch.events.length = evs, fim(r);
    if (r.ok) this.esperam.set(n, (q) => { if (!q.ok && q.reason) this.warn(q.reason); });
  }
  applyLook() {
    this.doll.brilha(this.doll.hero, () => tinge(this.doll.hero, brilhaDe(this.ch.d)));
    this.cena?.aquece(this.ch.d.cls);
    this.shots?.aquece(this.ch.d.cls);
    const d = this.ch.d, { w, app, look, shield } = trajeDe(d);
    this.hero.setOutfit(w.type, app, look, w.variant, shield, 1, !this.hero.ready);
    daClasse([...classSkills(d.cls).map((k) => k.id), "auto-" + w.type], w.type); // a flauta e o alaúde têm sons próprios
    // retrato e janela de equipamento só trocam quando a malha nova chega
    this.doll.hero.setOutfit(w.type, app, look, w.variant, shield, 1, !this.doll.hero.ready, () => {
      this.portrait = this.doll.portrait();
      this.version++;
    });
    this.version++;
  }
  use(uid: string, to?: EquipSlot) {
    const e = this.ch.d.inv.find((q) => q.item.uid === uid);
    if (!e) return;
    const t = tpl(e.item.tpl);
    if (this.social.visao.troca && !to) return this.pedeSocial({ t: "troca.poe", uid }); // com a mesa de troca aberta, botão direito põe na mesa
    if (this.talk?.service === "armazem") return this.deposit(uid);
    if (t.kind === "potion") this.world.potion(t.id);
    else if (t.bolsa) this.abreBolsa(uid);
    else if (t.slot) this.age("equipa", to ? [uid, to] : [uid], (r) => { if (r.ok) this.applyLook(), sfx.veste(!!t.weaponVisual || /ferro|bronze|aco|placas|malha/.test(t.id)); });
    this.version++;
  }
  unequip(slot: EquipSlot) {
    this.age("tira", [slot], (r) => { if (r.ok) this.applyLook(), sfx.veste(false); });
  }
  moveItem(uid: string, x: number, y: number) {
    this.age("move", [uid, x, y]);
  }
  allocate(p: "vit" | "int" | "for" | "des") {
    this.age("atributo", [p]);
  }
  buyPrice = (id: string) => precoCompra(id, this.talk?.id ?? "");
  sellPrice = precoVenda;
  buy(id: string, n = 1) { this.age("compra", [this.talk?.id, id, n]); }
  sell(uid: string) {
    this.age("vende", [this.talk?.id, uid], (r) => {
      const it = r.item as ItemInstance | undefined;
      if (r.ok && it) this.say(`Vendeu ${nomeItem(it)}${it.qty > 1 ? ` ×${it.qty}` : ""} por ${this.sellPrice(it) * it.qty} de ouro. Se foi sem querer, está em Recomprar.`, "#ffd84a");
    });
  }
  sellMany(uids: string[], fim: () => void) {
    this.age("vendeLote", [this.talk?.id, uids.join(",")], (r) => { if (r.ok) sfx.coin(), this.say(`Vendeu ${r.n} ${r.n === 1 ? "coisa" : "coisas"} por ${(r.ouro as number).toLocaleString("pt-BR")} de ouro. Se foi sem querer, dá pra recomprar ali mesmo.`, "#ffd84a"); fim(); });
  }
  buyBack(uid: string) {
    this.age("recompra", [this.talk?.id, uid], (r) => { const it = r.item as ItemInstance | undefined; if (r.ok && it) sfx.coin(), this.say(`Recomprou ${nomeItem(it)}${it.qty > 1 ? ` ×${it.qty}` : ""} por ${r.preco} de ouro.`, "#ffd84a"); });
  }
  // ---- conquistas: o que acabou de se cumprir aparece na tela; o prêmio espera na janela
  private jaFez: Set<string> | null = null;
  private conferiuEm = 0;
  private conquistou() {
    if (this.ch.d.livre || (this.time - this.conferiuEm < 1 && this.jaFez)) return; // no mundo de teste não há conquista
    this.conferiuEm = this.time;
    const l = CONQUISTAS.filter((c) => cumpriu(this.ch.d, c));
    if (!this.jaFez) return void (this.jaFez = new Set(l.map((c) => c.id)));
    for (const c of l) if (!this.jaFez.has(c.id)) this.jaFez.add(c.id), this.marco("Conquista", c.titulo ? `${c.nome}. Título: ${c.titulo}` : c.nome);
  }
  premio(id: string) {
    this.age("premio", [id], (r) => { if (r.ok) sfx.coin(), this.say(`Conquista: ganhou ${r.ouro} de ouro e uma ${NOME_B[r.bolsa as Bolsinha]}. Está na mochila.`, "#ffd84a"); });
  }
  escolheTitulo(id: string | null) { this.age("titulo", [id], (r) => { if (r.ok) sfx.click(); }); }
  abreBolsa(uid: string) {
    this.age("abre", [uid], (r) => {
      if (!r.ok) return;
      const veio = r.veio as ItemInstance[]; sfx.open(); if (veio.some((i) => i.grade === "heroico" || i.grade === "lendario")) vinheta("raro");
      for (const i of veio) this.toast(iconOf(i.tpl), nomeItem(i) + (i.qty > 1 ? ` ×${i.qty}` : ""), corItem(i));
      this.say(`Dentro da bolsinha: ${veio.map((i) => nomeItem(i) + (i.qty > 1 ? ` ×${i.qty}` : "")).join(", ")}.`, "#ffd84a");
    });
  }
  desmancha(uids: string[], fim: (r: Resposta) => void = () => {}) {
    this.age("desmancha", [this.talk?.id ?? "", uids.join(",")], (r) => {
      if (r.ok) sfx.desmancha(), this.say(`Desmanchou ${r.n === 1 ? "1 peça" : `${r.n} peças`}: ${frase(r.veio as [string, number][])}.`, "#ffd84a");
      fim(r);
    });
  }
  discard(uid: string) {
    const it = this.ch.find(uid);
    this.age("joga", [uid], (r) => { if (r.ok && it) this.say(`Largou no chão: ${nomeItem(it)}. Quem passar pode pegar.`, "#b8a88a"), this.hero.gesto("pega", 0.1, true); });
  }
  take(uid: string | "gold" | "all") {
    const w = this.world, l = w.porPerto();
    if (uid === "all") w.takeTodos();
    else if (uid === "gold") for (const c of l) w.take(c, "gold");
    else {
      // o que se junta na mochila já aparece junto na sacola: um toque pega todos os iguais
      const it = l.flatMap((c) => c.items).find((i) => i.uid === uid);
      if (it) for (const c of l) for (const i of c.items.filter((i) => i.uid === uid || (!!tpl(it.tpl).stack && i.tpl === it.tpl))) w.take(c, i.uid);
    }
    this.version++;
  }
  // tudo que está por perto numa sacola só: o que se junta vira uma pilha, e o mais raro vem na frente
  private sacola(aberta: Corpse) {
    const l = this.world.porPerto(), raro = Object.keys(GRADE_NAME), nota = (i: ItemInstance) => raro.indexOf(i.grade ?? "comum") * 10 + (tpl(i.tpl).slot ? 5 : 0), pilhas = new Map<string, ItemInstance>();
    for (const i of l.flatMap((c) => c.items)) { const k = tpl(i.tpl).stack ? i.tpl : i.uid, q = pilhas.get(k); pilhas.set(k, q ? { ...q, qty: q.qty + i.qty } : i); }
    return { id: aberta.id, name: l.length > 1 ? `Saque de ${l.length} sacolinhas` : (l[0] ?? aberta).name, n: l.length, gold: l.reduce((s, c) => s + c.gold, 0), items: [...pilhas.values()].sort((a, b) => nota(b) - nota(a)) };
  }
  closeCorpse() {
    this.corpse = null;
  }
  private questState(id: string): Talk["quest"] {
    const q = missaoDe(id, this.ch.d.quests!, hoje());
    if (!q) return null;
    const e = estadoDe(q, this.ch.d.quests!);
    return e === "offer" && this.ch.d.level < nvMin(q) ? null : e; // ainda não é do nível dele: o morador diz quando voltar
  }
  private doDia(id: string) { return !!missaoDe(id, this.ch.d.quests!, hoje())?.dia; }
  private questMark(id: string) {
    const s = this.questState(id);
    return s === "offer" || s === "ready" ? (s === "offer" ? "!" : "?") + (this.doDia(id) ? "~" : "") : ""; // "~": trabalho do dia, em azul
  }
  private open(id: string) {
    const p = PEOPLE[id], n = this.npcs.spots().find((q) => q.id === id);
    if (!p || !n) return;
    const q = this.questState(id);
    const pro = missaoDe(id, this.ch.d.quests!, hoje());
    // uma missão mandou falar com esta pessoa: é disso que ela fala, e a etapa conta
    const conta = QUESTS.map((k) => passoAgora(k, this.ch.d.quests?.[k.id])).find((k) => k?.k === "fala" && k.quem === id) as { diz: string } | undefined;
    if (conta) this.age("conversa", [id], (r) => { if (r.ok && !this.espelho) for (const k of r.andou as string[]) this.contou(QUESTS.find((e) => e.id === k)!, this.ch.d.quests![k].n); });
    this.talk = { id, name: n.name, cedo: pro && estadoDe(pro, this.ch.d.quests!) === "offer" && this.ch.d.level < nvMin(pro) ? nvMin(pro) : undefined, role: n.role, dia: this.doDia(id), nv: missaoDe(id, this.ch.d.quests!, hoje())?.nv, objetivo: pro && q !== "ready" && (q === "wait" || this.ch.d.level >= nvMin(pro)) ? this.ondeDa(pro, this.ch.d.quests![pro.id], n).falta : undefined, text: conta ? conta.diz : q === "wait" ? `${pro!.wait || "Ainda falta terminar o trabalho."} (${this.ch.d.quests![pro!.id].n} de ${pro!.n})` : q === "ready" ? missaoDe(id, this.ch.d.quests!, hoje())!.thanks : p.fim && cadeia(p).every((k) => k.off || this.ch.d.quests?.[k.id]?.done) ? p.fim : p.hello, sells: p.sells ?? [], buys: !!p.buys, service: p.service ?? null, oficina: p.oficina ?? null, quest: q, viagem: (p.viagem ?? []).filter((v) => !v.visto || this.ch.d.viu?.includes(v.visto)), montarias: id === "rui" || !!p.viagem?.some((v) => v.voo) };
    if (p.service === "leilao" && this.ch.d.quests?.["aprende-leilao"]?.done === false) this.age("visita", [id]);
    this.say(`${n.name}: ${this.talk.text}`, "#8fd8ff", "local");
    if (this.talk.viagem.some((v) => v.voo)) PINCEL.rumo = this.voo.rumo(this.region); // já vai pintando o que se vai ver lá de cima
    this.npcs.lookAt(id, this.pos);
  }
  // passagem de carroça ou de grifo
  leva(v: Viagem) {
    const to = v.to;
    if (!this.talk?.viagem.includes(v) || this.voo.ativo) return;
    if (this.ch.d.gold < v.cost) return this.warn("Ouro insuficiente.");
    if (this.world.combatT > 0) return this.warn(v.voo ? "Em combate o grifo não sai." : "Em combate a carroça não sai.");
    const quem = this.talk.id;
    if (v.voo) {
      const p = poleiroDe(this.region);
      if (!p) return;
      this.talk = null;
      // vai até o pé do estrado, paga e monta
      this.world.walkTo(...p.desce, 0, () => {
        if (this.voo.ativo || this.ch.d.gold < v.cost || this.world.combatT > 0) return;
        const de = this.region, aqui = this.pos.clone(), [mx, mz] = [this.world.me.x, this.world.me.z];
        this.age("viaja", [quem, to, true], (r) => {
          if (!r.ok) return;
          if (this.espelho) this.espelho.segura = true;
          else this.world.moveTo(mx, mz), this.pos.copy(aqui); // a conta já pôs no destino: ele ainda vai voando
          this.world.stop();
          this.world.target = null;
          this.world.apeia();
          this.voo.parte(this.pos, de, to);
          PINCEL.rumo = this.voo.rumo();
          this.show(`Voando para ${v.nome}`, `Saindo de ${p.nome}`);
        });
      });
      return;
    }
    this.age("viaja", [quem, to, false], (r) => {
      if (!r.ok) return;
      this.talk = null;
      sfx.viagem();
      if (this.espelho) return; // quem muda de lugar é o servidor: o jogo segue quando ele avisar
      if (to !== "vale" && to !== this.region) this.viaja(to);
      else this.setFloor(-1), this.say(`A carroça deixou você em ${v.nome}.`, "#cfc4a8");
      this.fade = 1;
    });
  }
  // quem tem missão e balcão: um botão leva pro balcão
  soBalcao() { if (this.talk) this.talk = { ...this.talk, quest: null }; }
  questAnswer() {
    const t = this.talk, q = t && missaoDe(t.id, this.ch.d.quests!, hoje());
    if (!t || !q) return;
    if (t.quest === "offer") {
      if (t.text !== q.ask) return void ((t.text = q.ask), (t.pediu = true));
      this.age("missao", [t.id], (r) => {
        if (!r.ok) return;
        this.say(`Missão aceita: ${q.title} (${this.ch.d.quests![q.id]?.n ?? 0}/${q.n}).`, "#ffd84a");
        vinheta("aceita");
      });
      this.talk = null;
    } else if (t.quest === "ready") {
      this.age("missao", [t.id], (r) => {
        if (!r.ok) return;
        this.show("Missão concluída", q.title);
        if (q.id === "m-cripta") this.tresToques();
        else vinheta("missao");
      });
      this.talk = null;
    }
  }
  // Damião toca o sino da Vila Velha, sessenta anos atrasado
  private tresToques() {
    const s = new THREE.Vector3(CRIPTA_ENTRADA[0], 0, CRIPTA_ENTRADA[1]);
    toca("sino-grande sino-grande@2.4 sino-grande@4.8");
    for (let i = 0; i < 3; i++) setTimeout(() => { this.vfx.ring(s, 9, 1.6, "#ffd890", 0.5, 0.6), this.vfx.light(s.clone().setY(2), "#ffd890", 8, 0.8, 12), (this.shake = Math.max(this.shake, 0.25)); }, i * 2400);
    setTimeout(() => vinheta("missao"), 7400);
  }
  // ------------------------------------------------------------------ ferreiro, gravador e armazém
  private cofre!: Vault;
  get vault(): Vault { return this.linha ? this.ch.d.cofre! : this.cofre; }
  private rng = new Rng((Date.now() ^ 0x5bd1e995) >>> 0);
  private made(a: string, args: unknown[], color: string, volta: Volta, depois: (r: CraftResult) => void = () => {}) {
    this.age(a, [this.talk?.id, ...args], (q) => {
      const r = q as unknown as CraftResult;
      if (r.ok) {
        this.applyLook();
        this.say(r.text, r.done ? "#8fe08f" : "#ff9a7a");
        r.done ? sfx.forge() : sfx.crack();
        if (r.done) this.vfx.ring(this.pos, 1.6, 0.5, color, 0.3), this.hero.glow(color);
        this.save();
      }
      volta(r), depois(r);
    });
  }
  refine(uid: string, bless: boolean, precise: boolean, oil: boolean, volta: Volta) {
    this.made("refina", [uid, bless, precise, oil], "#ffb84a", volta, (r) => { const it = this.ch.find(uid); if (r.ok && r.done && (it?.refine ?? 0) >= 7) this.show(`+${it!.refine}`, tpl(it!.tpl).name); });
  }
  engrave(uid: string, i: number, scroll: string, ess: number, pure: boolean, volta: Volta) { this.made("grava", [uid, i, scroll, ess, pure], "#9ab8ff", volta); }
  passaReforco(de: string, para: string, volta: Volta) { this.made("passa", [de, para], "#ffb84a", volta); }
  desperta(uid: string, volta: Volta) {
    const antes = this.ch.find(uid), l = antes && lendaDe(antes.tpl);
    this.made("desperta", [uid], l?.luz ?? "#ffa53a", volta, (r) => {
      if (!r.ok || !l) return;
      this.vfx.pillar(this.pos.clone().setY(0), l.luz, 2.4, 0.35, 0.9);
      if ((this.ch.find(uid)?.desp ?? 0) >= DESPERTAR_MAX) vinheta("raro"), this.show(l.nome, "despertou por inteiro");
    });
  }
  chisel(uid: string, volta: Volta) { this.made("cinzela", [uid], "#ffe07a", volta); }
  dissolve(uid: string, i: number, volta: Volta) { this.made("dissolve", [uid, i], "#c8ffb0", volta); }
  // ofícios: receita no balcão e ferramenta com o Nilo
  fazReceita(r: Receita, vezes: number, capricho: number, volta: (f: Feito) => void) {
    this.age("receita", [this.balcao, r.id, vezes, capricho], (q) => {
      const f = q as unknown as Feito;
      if (f.ok) {
        this.say(`Fez ${f.text} +${f.xp.toLocaleString("pt-BR")} de experiência.`, "#8fe08f");
        this.overlay.damage(this.head(this.pos, 2.3), `+${f.xp} XP`, "xp");
        if (f.peca) {
          // saiu melhor que o esperado: a peça se anuncia
          const m = f.peca.mae?.grade ?? "encantado", g = GRADES.indexOf(m) > GRADES.indexOf(f.peca.grade!) ? m : f.peca.grade!, cor = GRADE_COLOR[g];
          this.toast(f.peca.tpl, nomeItem(f.peca), cor);
          this.hero.glow(cor);
          if (g !== "encantado") this.vfx.ring(this.pos, 1.8, 0.6, cor, 0.3), (g === "heroico" || g === "lendario") && (vinheta("raro"), this.show("Obra caprichada", nomeItem({ ...f.peca, grade: undefined })));
        }
        r.em === "forja" ? sfx.forge() : r.em === "costura" ? sfx.costura() : r.em === "runas" ? toca("pedrinha papel@.12") : r.em === "cozinha" ? toca("fogo-arde*.6 talheres@.25") : toca("vidro pote@.12");
        if (f.subiu) this.subiuOficio(f.of, f.subiu);
        this.save();
      }
      volta(f);
    });
  }
  pegaFerramenta(of: OficioId, n: number) {
    this.age("ferramenta", ["nilo", of, n], (r) => { if (r.ok) this.say(r.text as string, "#8fe08f"), sfx.forge(), this.toast(`ferr-${of}-${ferrLv(this.ch, of)}`, r.text as string), this.save(); });
  }
  private subiuOficio(of: OficioId, lv: number) {
    const abriu = Object.entries(NIVEL_T).some(([t, n]) => n === lv && REGIOES.some((r) => r.of === of && r.tier === t)), nova = coletavel(of) ? FERRAMENTA[of].findIndex((p) => p.nivel === lv) + 1 : 0;
    this.say(`${OFICIOS[of].nome}: nível ${lv}.`, "#9fe0ff");
    if (lv % 5 && !abriu) return void (sfx.treino(), this.toast(`ferr-${of}-1`, `${OFICIOS[of].nome} ${lv}`, "#9fe0ff"));
    this.show(`${OFICIOS[of].nome} ${lv}`, nova ? `${NOME_F(of, nova)} liberada: o ferreiro já vende` : "");
    this.vfx.ring(this.pos, 2, 0.5, "#9fe0ff");
    vinheta("nivel");
  }
  private colheu(e: EvColeta) {
    const q = RECURSO[e.id], p = e.ponto;
    this.version++;
    if (e.cheio) return this.warn(`O saco não aguenta mais ${q.nome}.`);
    this.say(`Coletou ${q.nome}${e.n > 1 ? ` ×${e.n}` : ""}.`, "#cfe8ff");
    if (e.xp) this.overlay.damage(this.head(this.pos, 2.3), `+${e.xp} XP`, "xp");
    this.toast(e.id, q.nome + (e.n > 1 ? ` ×${e.n}` : ""), e.achado ? "#ffd84a" : undefined);
    if (p.of === "pesca") this.colheita.fisga(p, e.id), sfx.fisga(p), (this.pesca = { fase: "puxa", t: 0, ponto: p });
    if (e.carne) { const c = RECURSO[`carne-${p.tier}`].nome; this.say(`E ${c.toLowerCase()}${e.carne > 1 ? ` ×${e.carne}` : ""}.`, "#cfe8ff"), this.toast(`carne-${p.tier}`, c + (e.carne > 1 ? ` ×${e.carne}` : "")); }
    if (e.peixe) {
      const l = peixeLenda(e.peixe.id), nome = l?.nome ?? RECURSO[e.peixe.id].nome;
      if (l) this.show(nome, `Peixe lendário, ${e.peixe.cm} centímetros`), this.say(`${nome}, ${e.peixe.cm} cm! ${l.fala} Você tirou a medida e soltou: está no seu álbum.`, "#ffd84a"), vinheta("raro"), this.vfx.pillar(new THREE.Vector3(p.x, 0, p.z), "#8ad8ff", 1.6, 0.4, 0.9);
      else if (e.peixe.novo) this.say(`${nome} de ${e.peixe.cm} cm: espécie nova no seu álbum.`, "#bfe89a"); else if (e.peixe.recorde) this.say(`${nome} de ${e.peixe.cm} cm: o seu maior até agora.`, "#bfe89a");
    }
    if (e.bau) {
      this.say(`Um baú enroscado na linha! +${e.bau} de ouro.`, "#ffd84a");
      this.show("Um baú!", `${e.bau.toLocaleString("pt-BR")} de ouro no fundo d'água`);
      sfx.coin(), vinheta("raro");
    }
    if (e.achado) sfx.achado(), this.vfx.pillar(new THREE.Vector3(p.x, 0, p.z), "#ffd84a", 1.4, 0.3, 0.7);
    if (e.fim) this.colheita.acaba(p), sfx.esgota(p.of, p);
    if (e.subiu) this.subiuOficio(p.of, e.subiu);
  }
  // sorteia o lugar de cada ponto. A regra é de quem conhece o lugar: erva no verde, árvore na beira da mata, minério encostado na pedra
  private abreColeta(quais: (r: Regiao) => boolean, andar?: Floor) {
    const W = this.world, J = W.jaz, rnd = Math.random;
    const chao: [number, number][] = [];
    if (andar) for (let z = 0; z < FS; z++) for (let x = 0; x < FS; x++) if (!caveBlocked(andar.ox + x, andar.oz + z) || andar.id === "fortim-2") chao.push([andar.ox + x, andar.oz + z]);
    const fixo = (x: number, z: number) => W.map.blocked(x, z);
    const longe = (l: { x: number; z: number }[], x: number, z: number, d: number) => l.every((q) => cheb(q.x, q.z, x, z) >= d);
    const gente = this.npcs.spots();
    // pesca: água funda, com um lugar de pé a no máximo três quadrados
    const agua = (r: Regiao, x: number, z: number) => {
      if (!longe(J.pontos, x, z, 3) || cheb(x, z, W.me.x, W.me.z) < 3) return false;
      if (andar) { const a = x - andar.ox, b = z - andar.oz; if (a < 23 || a > 36 || b < 10 || b > 14) return false; } // o tanque da cisterna
      else if (r.mapa === "brejo") {
        if (F.agua(x, z) < F.BEIRA + 0.4 || F.tabua(x, z)) return false;
        let margem = 0;
        for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) margem += +W.free(x + i, z + j);
        return margem > 4 && longe(gente, x, z, 4);
      } else if (!deepWater(x, z) || waterAt(x, z).inside < SHALLOW + 0.4) return false;
      let pe = false, pier = false;
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
        pe ||= W.free(x + i, z + j);
        pier ||= !andar && onPier(x + i, z + j);
      }
      return pe && (!!andar || pier === (r.tier === "medio")) && (andar ? true : !onBridge(x, z + 3) && !onBridge(x, z - 3));
    };
    const serve = (r: Regiao, x: number, z: number, folga: boolean) => {
      if (r.of === "pesca") return agua(r, x, z);
      if (!W.free(x, z) || !longe(J.pontos, x, z, 3) || cheb(x, z, W.me.x, W.me.z) < 4 || !longe(PORTALS, x, z, 3)) return false;
      let livres = 0;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if ((i || j) && !fixo(x + i, z + j)) livres++;
      if (livres < 5 || fixo(x, z + 1)) return false; // não tapa passagem, e a frente dele fica livre
      // minério sai da rocha: encostado num paredão, não num banco ou numa moita
      const parede = (a: number, b: number) => (andar ? andar.open[(b - andar.oz) * FS + a - andar.ox] === 0 : fixo(a, b)), atras = +parede(x - 1, z - 1) + +parede(x, z - 1) + +parede(x + 1, z - 1);
      if (andar) return parede(x, z - 1) && atras > 1 && longe((andar.obras ?? []).map((q) => ({ x: q.x + andar.ox, z: q.z + andar.oz })), x, z, folga ? 2 : 3) && !(andar.trilhos ?? []).some((l) => l.some(([a, b]) => cheb(a + andar.ox, b + andar.oz, x, z) < 2));
      if (!longe(gente, x, z, 3)) return false;
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (casaEm(x + i, z + j) || W.map.portal?.(x + i, z + j)) return false;
      const c = piso(x, z, r.mapa!, null);
      if (c !== "capim" && c !== "folhas" && !(c === "palha" && r.mapa === "baixada") && !(r.of === "mineracao" && (c === "terra" || (c === "pedra" && r.mapa === "morro")))) return false;
      if (r.of === "ervas") return true;
      if (r.of === "mineracao") {
        if (atras < (folga ? 2 : 3)) return false;
        let rocha = 0;
        for (let i = -3; i <= 3; i++) for (let j = -4; j < 0; j++) rocha += +fixo(x + i, z + j);
        return rocha >= (folga ? 7 : 9);
      }
      // árvore boa fica na beira: mata por perto, mas nada na frente dela tapando a vista
      for (let j = 1; j <= 5; j++) for (let i = -2; i <= 2; i++) if (fixo(x + i, z + j) && (!folga || j < 4)) return false;
      if (c === "folhas") return true;
      for (let i = -4; i <= 4; i++) for (let j = -4; j <= 1; j++) if (fixo(x + i, z + j)) return true;
      return false;
    };
    for (const r of REGIOES) if (quais(r)) J.abre(r, () => {
      const n = !andar && r.of === "mineracao" ? 1800 : 500; // ao ar livre pé de paredão é raro: procura mais
      for (let k = 0; k < n; k++) {
        const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r.r, [x, z] = andar ? chao[Math.floor(rnd() * chao.length)] : [Math.round(r.x + Math.cos(a) * d), Math.round(r.z + Math.sin(a) * d)];
        if (serve(r, x, z, k > n * 0.52)) return [x, z];
      }
      return null;
    });
  }
  private cofrou = (r: Resposta) => {
    if (r.ok) sfx.close();
    if (!this.linha) saveVault(this.vault);
    this.save();
  };
  deposit(uid: string) { this.age("guarda", [this.balcao, uid], this.cofrou); }
  withdraw(uid: string) { this.age("retira", [this.balcao, uid], this.cofrou); }
  moveGold(n: number) { this.age("ouro", [this.balcao, n], this.cofrou); }
  sortVault() { sfx.open(), this.age("arrumaCofre", [this.balcao], this.cofrou); }
  // guardar ou tirar várias coisas de uma vez
  cofreLote(tira: boolean, uids: string[], fim: () => void) {
    this.age("cofreLote", [this.balcao, tira, uids.join(",")], (r) => {
      if (r.ok) { const n = r.n as number; if (n) sfx.pega("pano"), this.say(`${tira ? "Tirou" : "Guardou"} ${n === 1 ? "1 item" : `${n} itens`}.`, "#ffd84a"); if (r.erro) this.warn(r.erro as string); }
      this.cofrou(r), fim();
    });
  }
  sortBag() { this.age("arruma", []); }
  closeTalk() {
    this.talk = null;
  }
  speak(text: string, canal: Canal = "geral", itens?: string[]) {
    text = text.trim();
    if (!text) return;
    this.social.fala(text, canal, itens);
    if ((canal !== "local" && canal !== "geral") || text.startsWith("/")) return;
    // "oi" perto de alguém abre a conversa, como nos antigos
    if (/^(oi|ol[aá]|hi|bom dia|boa tarde|boa noite)\b/i.test(text)) {
      const n = this.npcs.spots().filter((q) => this.mesmaCasa(q)).map((q) => ({ q, d: Math.hypot(q.x - this.pos.x, q.z - this.pos.z) })).filter((q) => q.d < 4.5).sort((a, b) => a.d - b.d)[0];
      if (n) this.open(n.q.id);
    }
  }
  // onde se acorda depois de cair: na cidade ou no vilarejo do mapa, conforme o lado (dentro de gruta, conta onde fica a boca dela)
  private get vila() {
    const v = VILAS[this.onde], c = this.cave;
    if (!v) return null;
    const i = c ? FLOORS.indexOf(c.floor) + c.floor.depth + 1 : -1, q = c ? PORTALS.find((p) => p.dir === "down" && p.floor === i) : this.world.me;
    return q && v.la(q.x, q.z) ? v : null;
  }
  private get acorda(): [number, number] {
    return this.vila?.em ?? VOLTA[this.onde];
  }
  // o Clérigo que caiu se levanta onde está
  reviver() {
    if (!this.dead || !this.world.reviver(this.dead.loss) || this.espelho) return;
    this.dead = null;
    this.hero.revive();
    this.say("Você se levantou.", SKILL.reviver.color);
    this.save();
    this.version++;
  }
  respawn() {
    if (this.espelho) return this.espelho.respawn(); // levanta quando o servidor disser
    this.dead = null;
    this.world.respawn(...(this.prova ? PROVA_AT : this.acorda));
    if (this.cave && !this.prova) this.setFloor(-1), (this.fade = 1);
    this.camAt.copy(this.pos);
    this.hero.revive();
    sfx.renasce();
    this.save();
  }

  // ------------------------------------------------------------------ mensagens
  say(text: string, color = "#ffffff", ch: LogLine["ch"] = "combate", de?: string, itens?: ItemInstance[]) {
    const h = this.clock * 24, time = `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;
    this.log.push({ id: this.logId++, time, text, color, ch, de, itens });
    if (this.log.length > 120) this.log.shift();
  }
  /** o chefe da vez: o que está marcado, ou o mais perto que já entrou na briga (mesmo que o alvo seja um ajudante) */
  // em quem o monstro está batendo; só interessa em grupo
  private batendo(m: Mob): string | null {
    return this.social.visao.grupo && m.angry ? (m.foco ? this.social.C.contas.get(m.foco.id)?.f.nome ?? null : "você") : null;
  }
  private luta(): Hud["luta"] {
    const W = this.world, me = W.me, d = (m: Mob) => cheb(m.x, m.z, me.x, me.z), vivo = (m: Mob | null) => !!m && !!m.sim.tpl.boss && m.sim.hp > 0 && (!m.sim.hide || W.mecBoss?.m === m);
    const m = vivo(W.target) ? W.target! : W.mobs.filter((q) => vivo(q) && q.angry && d(q) < 18).sort((a, b) => d(a) - d(b))[0];
    if (!m) return null;
    const s = m.sim, t = s.tpl;
    const v = W.mecBoss?.m === m ? W.mecBoss : null;
    return { pede: t.deGrupo ? "só em grupo" : DUPLA.has(t.id) ? "pra duas pessoas" : "", id: m.id, em: this.batendo(m), kind: faceOf(t), name: t.name, level: s.level, hp: Math.max(0, Math.ceil(s.hp)), hpMax: s.stats.hpMax, fases: (t.phases ?? []).map((p) => p.at), fechado: !!s.shut, furia: !!s.rage, alvo: W.target === m, brechas: this.noAlvo(m), elem: m.elem ?? null, males: malesDe(m), golpe: v && { nome: v.d.nome, k: Math.min(1, v.t / Math.max(0.1, v.dur)) }, esc: v?.d.k === "escudo" ? Math.max(0, v.esc / Math.max(1, v.escMax)) : null };
  }
  // como nos MMOs antigos: a mensagem conta o que ELE faz, e quem luta descobre o que fazer
  private conta(text: string) {
    this.emote = { text, t: 0 };
    this.say(text, "#ffb060");
  }
  private warn(t: string) {
    this.warnText = t;
    this.warnT = 2.2;
  }
  private toast(icon: string, text: string, color = "#f2e6c8", sheet: "itens" | "golpes" = "itens") {
    this.toasts.push({ id: this.toastId++, icon, sheet, text, color, t: 0 });
    if (this.toasts.length > 6) this.toasts.shift();
  }
  // `tom`: "mapa" é a placa de quem chega num mapa, com a regra de PvP dele; "marco" é o que o jogador não pode deixar passar (algo novo se abriu)
  private show(text: string, sub = "", tom?: Tom, regra?: RegraPvp) {
    if (this.banner.t < BANNER[this.banner.tom ?? ""] && this.banner.tom && !tom) return; // recado comum não apaga um importante
    this.banner = { text, sub, t: 0, tom, regra };
  }
  // coisa grande: placa dourada, fanfarra e uma linha que fica na conversa
  marco(titulo: string, texto: string) { this.show(titulo, texto, "marco"), this.say(`${titulo}. ${texto}`, "#ffd84a"), vinheta("nivel"), this.vfx.pillar(this.pos.clone(), "#ffe28a", 1.6, 1.2); }
  private mapaDito: Mapa | null = null;
  private placaDoMapa() {
    if (this.prova || this.cave || this.voo.ativo || this.viagem || this.region === this.mapaDito) return false;
    const r = regiaoDe(this.region), regra = REGRA_MAPA[this.region];
    this.mapaDito = this.region;
    this.show(r.nome, `Níveis ${r.niveis.replace("–", " a ")}`, "mapa", regra);
    this.say(`${r.nome}: ${REGRA_TEXTO[regra].nome.toLowerCase()}. ${REGRA_TEXTO[regra].diz}`, REGRA_TEXTO[regra].cor);
    if (regra !== "seguro") toca(regra === "aberto" ? "trompa*.9^.8 sino-grande*.7" : "trompa*.7");
    return true;
  }

  // ------------------------------------------------------------------ eventos da regra → efeitos
  private head = (p: THREE.Vector3, y: number) => new THREE.Vector3(p.x, y, p.z);
  private onEvent(e: Ev) {
    const W = this.world, me = this.pos;
    if (e.k === "dmg") {
      const mine = e.who === "me", m = mine ? null : W.mobs.find((q) => q.id === e.who) ?? W.corpses.find((c) => c.mob.id === e.who)?.mob;
      const p = mine ? me : (m?.pos as THREE.Vector3 | undefined);
      if (!p) return;
      const kind: NumKind = e.miss ? "miss" : mine ? (e.blocked || e.parry ? "block" : "player") : e.crit ? (e.tipo === "hab" ? "crithab" : "crit") : e.tipo ?? "normal";
      this.overlay.damage(this.head(p, mine ? 1.7 : 1.1), e.miss ? "errou" : e.parry ? `aparou ${e.n}` : e.soaked && !e.n ? "absorveu" : e.n, e.soaked && !e.n ? "block" : kind);
      const quem = W.target && (W.target.pos as THREE.Vector3);
      if (e.miss) return (mine ? this.hero.esquiva() : undefined), void sfx.errou(p);
      this.vfx.hitBurst(this.head(p, 0.8), new THREE.Vector3(0, 0.4, 0), e.crit, mine ? "#ff5a4a" : this.cena.corBatida, mine ? undefined : this.cena.batida);
      if (mine && (e.blocked || e.parry)) sfx.apara(!e.parry);
      else if (mine) sfx.hit(false, "carne", null, "pancada"), e.n > this.ch.stats.hpMax * 0.07 && falaHeroi(this.ch.d.cls, "dor", this.ch.d.ap?.fem);
      else if (m) sfx.hit(e.crit, material(m.sim.tpl), p, GOLPE[this.hero.weapon]), Math.random() < (e.crit ? 0.75 : 0.3) && fala(m.sim.tpl, "dor", p);
      if (mine) e.blocked || e.parry ? this.hero.apara(quem) : this.hero.hurt(quem, e.crit || e.n > this.ch.stats.hpMax * 0.11);
      else this.views.get(e.who as number)?.flash();
      const nm = m?.sim.tpl.name ?? "";
      if (!mine) this.say(`Você causou ${e.n} de dano em ${nm}${e.crit ? " (crítico!)" : ""}.`, "#d8d2c4");
    } else if (e.k === "monta") {
      const p = this.pos, f = W.me.facing;
      e.fase === "chama" ? this.montada.chama(e.id, p, f) : e.fase === "sobe" ? this.montada.sobe(p) : this.montada.desce(p, f);
      sfx.montaria(e.fase, p);
      if (e.fase === "cai") this.warn("Derrubaram você da sela.");
    } else if (e.k === "swing") {
      { const q = W.target, viva = q && q.sim.state !== "dead"; if (viva) W.face(W.me, q.x, q.z); this.hero.swing(undefined, 1, viva ? Math.atan2(q.x - W.me.x, q.z - W.me.z) : null); }
      this.cena.automatico();
      som("auto-" + this.hero.weapon);
    } else if (e.k === "spell") this.castFx(e.id, e.tiles, e.at, e.al);
    else if (e.k === "deoutro") this.social.deOutro(e);
    else if (e.k === "riposte") {
      const m = W.mobs.find((q) => q.id === e.id);
      if (!m) return;
      if (!this.hero.busy) this.hero.swing("revide");
      this.cena.revida(me.clone().setY(0), (m.pos as THREE.Vector3).clone().setY(0));
    } else if (e.k === "endure") {
      this.cena.resiste(me);
      this.say("Você se recusou a cair.", SKILL.teimosia.color);
      this.warn("Teimosia: você não caiu!");
    }
    else if (e.k === "apoio") {
      const o = e.em ? this.social.corpo(e.em) : null;
      if (e.em && !o) return;
      this.cena.apoio(e.id, o ?? me, !e.em);
      if (e.n) this.overlay.damage(this.head(o ?? me, 1.9), "+" + e.n, "heal");
    } else if (e.k === "costas") this.cena.costas(e.mob.pos as THREE.Vector3);
    else if (e.k === "pulso") (e.id === "lobo" || e.id === "matilha") && e.mob && this.shots.morde(() => e.mob!.pos as THREE.Vector3, e.id === "matilha", corpoDe(e.mob)), e.id === "falcao" && e.mob && this.shots.mergulha(() => e.mob!.pos as THREE.Vector3), this.cena.pulso(e.id, this.pos, new THREE.Vector3(e.x, 0, e.z), e.mob ? (e.mob.pos as THREE.Vector3) : null, W.me.facing, e.n);
    else if (e.k === "triz") {
      this.cena.triz(me, (e.mob.pos as THREE.Vector3).clone().setY(0));
      this.overlay.damage(this.head(me, 1.9), "por um triz!", "miss");
    } else if (e.k === "eco") this.cena.eco(new THREE.Vector3(e.mob.x, 0, e.mob.z));
    else if (e.k === "silencio") som("pausa", 0.8);
    else if (e.k === "apaga") this.avisos.tira(e.id);
    else if (e.k === "abalo") {
      // o chefe bate, e o lugar inteiro sente: a onda sai dele e passa por você
      const m = W.mobs.find((q) => q.id === e.id), p = ((m?.pos as THREE.Vector3 | undefined) ?? me).clone().setY(0);
      this.vfx.ring(p, 5, 0.6, e.c, 0.35), this.vfx.ring(me.clone().setY(0), 1.5, 0.45, e.c, 0.3), (this.shake = Math.max(this.shake, 0.45)), toca("onda*.7^.8 chao@.06*.5");
      if (performance.now() - this.abalou > 40e3) this.conta(`${e.nome}.`), (this.abalou = performance.now());
    } else if (e.k === "portao") {
      if (e.fim) this.show("Masmorra vencida", "O portal de volta se acendeu"), vinheta("nivel"), this.conta("O portal leva cada um de volta pra onde estava. Sem pisar nele, a volta acontece sozinha em 3 minutos.");
      else this.show("Caminho aberto", e.nome), toca("ferro-cai*.6^.7 corrente@.1*.7 porta@.3*.6^.7");
    }
    else if (e.k === "mecboss") {
      const m = W.mobs.find((q) => q.id === e.id), p = (m?.pos as THREE.Vector3 | undefined) ?? me, id = m?.sim.tpl.id ?? "";
      this.mecFx.evento(e.fase, e.d, id, e.x ?? p.x, e.z ?? p.z, p.clone().setY(0));
      if (e.fase === "comeca" && m) this.golpes.baixa(), fala(m.sim.tpl, "alerta", m), this.conta(e.d.emote), e.d.diz && this.overlay.damage(this.above(m), e.d.diz, "cry"), sfx.mec("comeca");
      else if (e.fase === "certo" || e.fase === "errou") m && e.fase === "certo" && this.conta(`${m.sim.tpl.name} perde o equilíbrio.`), sfx.mec(e.fase);
      else if (e.fase === "pisou" || e.fase === "puxou") sfx.mec(e.fase), e.fase === "puxou" && (this.shake = 0.35);
      else if (e.fase === "cortou") (this.shake = 0.35), sfx.slam(m);
      else if (e.fase === "estoura") (this.shake = 0.9), sfx.mec("estoura");
    }
    else if (e.k === "mec") {
      const p = e.mob ? new THREE.Vector3(e.mob.x, 0, e.mob.z) : e.x !== undefined ? new THREE.Vector3(e.x, 0, e.z) : me.clone().setY(0), q = e.id === "conducao" ? W.mobs.filter((m) => m !== e.mob && m.angry && m.sim.state !== "dead" && cheb(m.x, m.z, p.x, p.z) <= 3).sort((a, b) => cheb(a.x, a.z, p.x, p.z) - cheb(b.x, b.z, p.x, p.z)).slice(0, 3).map((m) => new THREE.Vector3(m.x, 0, m.z)) : [];
      this.cena.mec(e.id, this.ch.d.cls, me.clone().setY(0), p, q, POSTURA[W.mec.postura].cor);
      if (e.id === "postura") this.say(POSTURA[W.mec.postura].nome, POSTURA[W.mec.postura].cor);
      if (e.id in REACAO) this.overlay.damage(this.head(p, 2), REACAO[e.id as Reacao].nome, "reage");
    }
    else if (e.k === "anjo") {
      this.cena.anjo(me);
      this.say("O Anjo da Guarda segurou você.", SKILL.anjo.color);
    } else if (e.k === "duelo") {
      this.duelo = e.fase === "conta" || e.fase === "vale" ? e.com : null;
      if (e.fase === "conta") this.social.escolhe(null), this.show(String(e.n), `Duelo com ${e.com}`), sfx.click();
      else if (e.fase === "vale") this.show("Lutem!", e.com), sfx.forge();
      else if (e.fase === "venceu") this.show("Você venceu!", `Duelo com ${e.com}. É a sua ${e.n}ª vitória`), vinheta("nivel"), this.vfx.pillar(this.pos.clone(), "#ffe28a", 1.2, 0.9), this.hero.gesto("nivel", 0.1);
      else if (e.fase === "perdeu") this.show("Você perdeu", `${e.com} venceu o duelo`), sfx.errou();
      else this.show("Empate", `O duelo com ${e.com} passou do tempo`);
    } else if (e.k === "arena") {
      const [a, b] = e.placar;
      if (e.fase === "conta") { if (e.n === DISPUTA.conta) this.social.escolhe(null), (this.dead = null); this.show(String(e.n), a || b ? `Rodada seguinte, ${a} a ${b}` : "Melhor de três"), sfx.click(); }
      else if (e.fase === "vale") this.show("Lutem!", `Rodada ${e.n}`), sfx.forge();
      else if (e.fase === "rodada") this.show(e.venceu === null ? "Rodada empatada" : e.venceu ? "A rodada é sua" : "A rodada é deles", `${a} a ${b}`), e.venceu ? sfx.treino() : sfx.errou();
      else { const dp = e.dp ?? 0; this.show(e.venceu === null ? "Empate" : e.venceu ? "Vitória!" : "Derrota", [`${a} a ${b}`, dp ? `${dp > 0 ? "+" : "−"}${Math.abs(dp)} pontos` : "sem pontos", e.marcas ? `${e.marcas} Marcas` : ""].filter(Boolean).join(" · ")); if (e.venceu) vinheta("nivel"), this.vfx.pillar(this.pos.clone(), "#ffe28a", 1.2, 0.9), this.hero.gesto("nivel", 0.1); else sfx.errou(); this.say(`Arena: ${e.venceu === null ? "empate" : e.venceu ? "vitória" : "derrota"} por ${a} a ${b}.${dp ? ` ${dp > 0 ? "Ganhou" : "Perdeu"} ${Math.abs(dp)} pontos e tem ${e.p}.` : " Sem pontos desta vez."}`, "#ffd84a"); }
    } else if (e.k === "guerra") {
      const rep = e.rep ?? 0, pat = patenteDe(this.ch.d.honra);
      if (e.ajuda) this.say(`O grupo derrubou ${e.com}: ${e.honra} de honra.`, "#ffd84a");
      else {
        this.show(`Você derrubou ${e.com}`, [e.honra ? `${e.honra} de honra` : "", rep ? `${rep > 0 ? "+" : "−"}${Math.abs(rep)} de reputação` : ""].filter(Boolean).join(" · "));
        this.say(`Você derrubou ${e.com}.${e.honra ? ` Ganhou ${e.honra} de honra.` : ""}${rep < 0 ? ` Perdeu ${-rep} de reputação: ${REPUTACAO[repDe(this.ch.d.rep)].nome.toLowerCase()}.` : rep > 0 ? ` A sua reputação subiu ${rep}.` : ""}`, rep < 0 ? "#ff9a6a" : "#ffd84a");
        e.honra ? toca("trompa*.8 tambor@.12*.7") : sfx.baque(1, 0.5);
      }
      if (this.pat !== null && pat > this.pat) this.marco(`Patente nova: ${PATENTES[pat][1]}`, `A sua honra subiu você em ${this.ch.d.fac ? LADOS[this.ch.d.fac].nome : "batalha"}`);
      this.pat = pat;
    } else if (e.k === "poder") {
      // arma lendária desperta: o quinto golpe que dobra, ou o silêncio que cura
      const p = e.mob.pos as THREE.Vector3, cor = LENDA[e.id].luz;
      sfx.poder(e.id, e.mob);
      if (e.id === "turno") this.vfx.ring(p, 1.1, 0.25, cor, 0.35);
      for (let i = 0; i < 12; i++) this.vfx.spark({ pos: p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.7, 0.5 + Math.random() * 0.6, (Math.random() - 0.5) * 0.7)), vel: new THREE.Vector3((Math.random() - 0.5) * 2, 1 + Math.random() * 1.6, (Math.random() - 0.5) * 2), color: "#ffffff", color2: cor, life: 0.5, size: 3, drag: 1.5 });
    } else if (e.k === "heal") {
      if (e.n > 0) this.overlay.damage(this.head(me, 1.9), "+" + e.n, "heal");
      if (e.small) return; // a cada bloqueio: só o número
      this.hero.glow("#2aff6a");
      for (let i = 0; i < 14; i++) this.vfx.spark({ pos: me.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.9, 0.1 + Math.random(), (Math.random() - 0.5) * 0.9)), vel: new THREE.Vector3(0, 1.4 + Math.random(), 0), color: "#e0ffe8", color2: "#3adf6a", life: 0.7, size: 3, drag: 1 });
      if (e.pot) this.hero.gesto("bebe");
      e.pot ? sfx.bebe() : sfx.cura();
    } else if (e.k === "bite") {
      const m = W.mobs.find((q) => q.id === e.id);
      if (m) this.vfx.ring(m.pos as THREE.Vector3, 0.7, 0.18, "#ffffff", 0.3), Math.random() < 0.55 && fala(m.sim.tpl, "ataque", m);
    } else if (e.k === "kill") {
      this.overlay.damage(this.head(me, 2.3), `+${e.xp} XP`, "xp");
      const c = e.corpse, l = [...(c.gold ? [`${c.gold} de ouro`] : []), ...c.items.map((i) => nomeItem(i) + (i.qty > 1 ? ` ×${i.qty}` : ""))];
      this.say(`Saque de ${c.name}: ${l.length ? l.join(", ") : "nada"}.`, "#5ae85a");
      this.vfx.dustBurst(e.mob.pos as THREE.Vector3, 14, 2.6);
      const rare = c.items.find((i) => i.grade === "lendario") ?? c.items.find((i) => /^(cinzel|essencia-pura|gravacao-crit)/.test(i.tpl) || (tpl(i.tpl).ver ?? 0) >= 2) ?? c.items.find((i) => i.grade === "heroico");
      if (rare) {
        const col = rare.grade ? GRADE_COLOR[rare.grade] : "#ffd84a";
        this.vfx.pillar(new THREE.Vector3(c.x, 0, c.z), col, 2.6, 0.32, 0.8);
        this.say(`Um achado: ${nomeItem(rare)}!`, col);
        this.toast(tpl(rare.tpl).icon ?? rare.tpl, nomeItem(rare), col);
        vinheta("raro");
      }
      fala(e.mob.sim.tpl, "morte", e.mob);
      if (e.mob.sim.tpl.boss) setTimeout(() => (vinheta("vitoria"), this.hero.gesto("vence", 0.15)), 900);
      if (e.mob.sim.tpl.boss && e.mob.sim.tpl.desafio) this.say(`${e.mob.sim.tpl.name} só volta amanhã.`, "#cfc4a8");
      for (const q of QUESTS) {
        const s = this.ch.d.quests![q.id];
        if (this.espelho || !contaNa(q, s, e.mob.sim.tpl.id, e.mob.sim.tpl.ver)) continue; // no online o servidor conta (contaMissoes)
        this.contou(q, s.n);
      }
      if (!this.espelho) { const f = (this.ch.d.feitos ??= { a: 0, c: 0 }); f.a++; if (e.mob.sim.tpl.boss) f.c++; abateu(this.ch.d, e.mob.sim.tpl.id, true, (e.mob.porte?.hp ?? 1) > 1); }
    } else if (e.k === "train") {
      this.version++;
      sfx.treino();
      this.say(`${TRAIN_NAME[e.id]}: treino ${e.lv}.`, "#9fe0ff");
      if (e.lv % 5 === 0) this.toast(e.id, `${TRAIN_NAME[e.id]} ${e.lv}`, "#9fe0ff", "golpes");
    } else if (e.k === "colheu") this.colheu(e);
    else if (e.k === "comeu") {
      this.version++;
      this.say(`${e.de ? `${e.de} pôs a mesa. ` : ""}${tpl(e.id).name}: ${tpl(e.id).desc!.split(". ")[0]}.`, "#ffd0a0");
      this.hero.glow("#ffb060");
      sfx.come();
    } else if (e.k === "tonico") {
      this.version++;
      const cor = COR_TONICO[tpl(e.id).tonico!.id];
      this.say(`${tpl(e.id).name}: ${tpl(e.id).desc!.split(". ")[0]}.`, cor);
      this.hero.glow(cor), this.vfx.ring(this.pos, 1.5, 0.5, cor, 0.3), sfx.bebe(), sfx.tonico(tpl(e.id).tonico!.id);
    } else if (e.k === "fome") this.version++, this.say(`O efeito de ${tpl(e.id).name} acabou.`, "#cfc4a8");
    else if (e.k === "log") this.say(e.text, e.color);
    else if (e.k === "home") {
      if (this.prova) return void W.moveTo(...PROVA_AT);
      // no online quem muda você de lugar é o servidor, e o mapa troca quando a posição chega (Espelho.muda)
      const lar = pedraDe(this.ch.d.lar);
      if (!this.espelho) {
        W.moveTo(...lar.volta);
        if (this.cave || this.region !== lar.mapa) lar.mapa === "vale" ? this.setFloor(-1) : (this.cave && this.setFloor(-1), this.viaja(lar.mapa));
      }
      this.say(`Você voltou pra ${lar.nome}.`, "#c8b0ff");
      this.fade = 1;
      this.camAt.copy(this.pos);
      this.vfx.pillar(this.pos.clone(), "#c8b0ff", 1, 0.9);
      sfx.renasce();
    } else if (e.k === "floor") this.changeFloor(e.floor, e.dir);
    else if (e.k === "mark") {
      const formas = e.formas ?? e.tiles.map(([x, z]) => pingo(x, z));
      // em série: a chuva mostra as duas próximas; o golpe que alterna (faixa sim, faixa não) só mostra a outra metade quando a primeira cai,
      // senão fica tudo vermelho e parece que não há saída
      const serie = e.move?.wave && e.t > e.move.w ? e.move : null, vista = serie && Math.min(serie.w, serie.s === "chuva" ? Math.max(0.75, respiro(serie) * 2) : Math.max(0.55, respiro(serie)));
      this.avisos.poe(formas, e.t, e.id, vista ?? undefined);
      if (e.move?.v) this.golpes.warn(e.move, formas, e.t, W.mobs.find((q) => q.id === e.id)?.pos);
      const by = e.name && (W.mobs.find((q) => q.id === e.id) ?? W.corpses.find((c) => c.mob.id === e.id)?.mob);
      if (by) this.overlay.damage(this.above(by), e.name!, "cry");
      sfx.aviso(by || undefined);
      if (by) fala(by.sim.tpl, "ataque", by);
    } else if (e.k === "unmark") {
      this.avisos.tira(e.id);
      const m = W.mobs.find((q) => q.id === e.id);
      if (m) this.overlay.damage(this.head(m.pos as THREE.Vector3, 1.5), "interrompido", "block");
    } else if (e.k === "special") this.specialFx(e);
    else if (e.k === "golpe") this.moveFx(e);
    else if (e.k === "mshot") this.shots.foe(e);
    else if (e.k === "burn") {
      this.overlay.damage(this.head(me, 1.5), e.n, "player");
      this.hero.glow("#ff5a3a");
      sfx.mal();
    } else if (e.k === "status") {
      const q = ILLS[e.id];
      if (q) this.overlay.damage(this.head(me, 2.1), q.name, e.id === "resistiu" ? "block" : "ill");
      if (q?.text) this.warn(`${q.name}: ${q.text}`);
      if (e.id === "roubo") sfx.coin(), this.version++;
      else if (e.id !== "resistiu") sfx.mal();
    } else if (e.k === "mend" || e.k === "cry") {
      const m = W.mobs.find((q) => q.id === e.id);
      if (!m) return;
      const p = m.pos as THREE.Vector3;
      if (e.k === "cry") return fala(m.sim.tpl, "alerta", m), void this.overlay.damage(this.above(m), e.text, "cry");
      if (e.n > 0) this.overlay.damage(this.head(p, 1.5), "+" + e.n, "heal");
      for (let i = 0; i < 6; i++) this.vfx.spark({ pos: new THREE.Vector3(p.x + (Math.random() - 0.5) * 0.7, 0.3, p.z + (Math.random() - 0.5) * 0.6), vel: new THREE.Vector3(0, 1.3, 0), color: "#e0ffe8", color2: "#3adf6a", life: 0.6, size: 3, drag: 1 });
    } else if (e.k === "boss" || e.k === "phase") {
      const m = W.mobs.find((q) => q.id === e.id), t = m?.sim.tpl;
      if (!m || !t) return;
      const p = m.pos as THREE.Vector3;
      if (e.k === "boss") {
        this.golpes.warm(t.moves ?? []), aqueceChefe(t);
        if (t.title) this.show(t.name, t.title);
        return fala(t, "alerta", m);
      }
      fala(t, "alerta", m);
      const f = t.phases![e.n - 1];
      this.conta(f.rage ? `${t.name} se enfurece!` : f.call ? `${t.name} chama reforços!` : f.shut ? `${t.name} se fecha.` : `${t.name}: “${f.say}”`);
      // o brado é dele: nada de clarão por cima, que escondia o chefe na hora mais importante. O ar empurra, a poeira corre, ele aparece inteiro
      for (let i = 0; i < 2; i++) setTimeout(() => this.vfx.ring(p, 3.4 + i * 1.8, 0.5, "#ffb08a", 0.35, 0.6), 160 + i * 150);
      this.golpes.poeira(p, 2.6);
      this.shake = 0.7;
      sfx.slam();
    } else if (e.k === "morph") {
      const m = W.mobs.find((q) => q.id === e.id);
      this.dropView(e.id);
      if (m) this.vfx.pillar((m.pos as THREE.Vector3).clone(), "#a8ff8a", 0.8, 0.8), this.vfx.dustBurst(m.pos as THREE.Vector3, 26, 3);
      sfx.slam();
    }
    else if (e.k === "shot") this.shots.shot(e);
    else if (e.k === "burst") this.cena.estoura(e.id, new THREE.Vector3(e.x, 0, e.z), e.r);
    else if (e.k === "trap") {
      this.cena.estoura("espinhos", new THREE.Vector3(e.x, 0, e.z));
      sfx.slam();
    }
    else if (e.k === "nasce") {
      const m = W.mobs.find((q) => q.id === e.id);
      if (m && cheb(m.x, m.z, W.me.x, W.me.z) < 14) sfx.baque(0.8, 0.22, m), this.vfx.dustBurst(m.pos as THREE.Vector3, 12, 2.2);
    } else if (e.k === "lider") {
      const m = W.mobs.find((q) => q.id === e.id);
      if (!m || cheb(m.x, m.z, W.me.x, W.me.z) > 45) return;
      this.show(e.name, "O líder do lugar apareceu");
      this.say(`${e.name} apareceu por perto!`, "#ffd84a");
      this.vfx.pillar(new THREE.Vector3(m.x, 0, m.z), "#ffd84a", 2.2, 0.3, 0.8);
      fala(m.sim.tpl, "alerta", m), sfx.aviso(m);
    } else if (e.k === "summon") {
      const m = W.mobs.find((q) => q.id === e.id);
      if (m) {
        this.vfx.ring(m.pos as THREE.Vector3, 3, 0.7, "#ff8a5a", 0.4);
        this.vfx.dustBurst(m.pos as THREE.Vector3, 30, 4);
        this.say(`${m.sim.tpl.name} chamou ajuda!`, "#ffb060");
        this.warn(`${m.sim.tpl.name} chamou ajuda!`);
      }
      sfx.slam();
    } else if (e.k === "slam") {
      const p = new THREE.Vector3(e.x, 0, e.z);
      this.vfx.ring(p, 1.9, 0.4, "#ff7a3a", 0.2);
      this.vfx.dustBurst(p, 26, 3.4);
      sfx.slam();
    } else if (e.k === "open") sfx.open(), this.hero.gesto("pega", 0.1, true), (this.corpse = W.corpses.find((c) => c.id === e.id) ?? null), (this.saqueEm = [W.me.x, W.me.z]);
    else if (e.k === "npc") this.open(e.id), this.hero.gesto(Math.random() < 0.3 ? "acena" : "fala", 0.15, true), sfx.papel();
    else if (e.k === "despawn") this.dropView(e.id);
    else if (e.k === "warn") this.warn(e.text);
    else if (e.k === "conta") this.say(e.text, "#cfc4a8");
    else if (e.k === "die") {
      this.dead = { by: e.by, loss: e.loss, gente: e.gente, itens: e.itens };
      this.hero.die();
      this.corpse = this.talk = null;
      this.say(e.arena ? `${e.by} derrubou você.` : e.gente ? `${e.by} derrubou você. Pra outro jogador não se perde experiência.${e.itens ? ` Pelo nome sujo, ${e.itens === 1 ? "caiu 1 coisa sua" : `caíram ${e.itens} coisas suas`} no chão.` : ""}` : `Você foi morto por ${e.by}. Perdeu ${e.loss} de experiência.`, "#ff6a5a");
      sfx.baque(1.2, 0.6), falaHeroi(this.ch.d.cls, "morte", this.ch.d.ap?.fem), vinheta("morte");
    }
  }

  // golpe do bestiário caindo: o efeito segue o desenho dos quadrados e a cor do que ele deixa
  private moveFx(e: Extract<Ev, { k: "golpe" }>) {
    const m = this.world.mobs.find((q) => q.id === e.id), q = e.move, c = colorOf(q);
    if (!m) return;
    const from = m.pos as THREE.Vector3;
    if (q.v) {
      this.golpes.hit(q, e.tiles, from.clone(), m.facing, e.formas);
      golpeDeChefe(m.sim.tpl, q, !e.onda, m);
      if (this.near(from, 12)) this.shake = Math.max(this.shake, q.p >= 1.4 ? 0.5 : q.p >= 1 ? 0.3 : 0.12);
      if (q.go === "corre" && m.stun > 0) this.overlay.damage(this.head(from, 1.6), "tonto", "miss");
      return;
    }
    this.golpes.comum(q, e.tiles, from.clone(), c, e.formas);
    if (q.go === "corre" && m.stun > 0) this.overlay.damage(this.head(from, 1.6), "tonto", "miss");
    if (q.s === "leque" || q.s === "curva") sfx.release(m);
    else if (q.go) sfx.dash(m);
    else if (q.p >= 1.2) sfx.slam(m);
    else sfx.release(m);
  }
  // acima do nome dele, pra não ficar atrás da barra de vida
  private above(m: Mob) {
    return this.head(m.pos as THREE.Vector3, (this.views.get(m.id)?.topY ?? 1.5) + 0.55);
  }
  private near(p: THREE.Vector3, r: number) {
    return Math.abs(p.x - this.pos.x) < r && Math.abs(p.z - this.pos.z) < r;
  }

  // ------------------------------------------------------------------ Campo de Prova
  get prova() {
    return !!this.ch.d.prova;
  }
  // solta n monstros; `match` deixa o seu personagem no nível deles
  release(id: string, level: number, n: number, match: boolean) {
    if (match && this.ch.d.level !== level) this.become(this.ch.d.cls, level);
    this.refresh();
    prebuild(MONSTERS[id].body ?? id, id);
    this.golpes.warm(MONSTERS[id].moves ?? []), aqueceChefe(MONSTERS[id]);
    this.golpes.clear();
    this.cena.limpa();
    this.world.clear();
    const [x, z] = PROVA_AT;
    this.world.place(id, level, x, z - (MONSTERS[id].t?.still ? 4 : 9), n);
    this.world.moveTo(x, z);
    this.show(MONSTERS[id].name, `Nível ${level}${n > 1 ? ` · ${n} de uma vez` : ""}`);
  }
  // Campo de Prova: troca o corpo do personagem pelo esqueleto colorido
  private ossos: Esqueleto | null = null;
  verEsqueleto(on: boolean) {
    (this.ossos ??= new Esqueleto(this.hero.rig, this.scene)).ver(on);
  }
  clearMobs() {
    this.world.clear();
  }
  provaVeste: { roupa?: string; arma?: string; outra?: boolean | number; via?: number } = {}; // o que se escolheu vestir no Campo de Prova
  become(cls: ClassId, level: number) {
    const { roupa, arma, outra, via } = this.provaVeste;
    Object.assign(this.ch.d, fighter(cls, level, outra, { roupa, arma, via }));
    this.world.buffs = [];
    this.world.cds = {};
    this.ch.hpPct = 0;
    this.ch.recompute();
    this.refresh();
    this.applyLook();
  }
  // o que a classe junta em si: Fúria, Ímpeto cheio, Juramento, Mira. As brechas do Ladino moram no inimigo, e só nele aparecem (dono, 01/01/2027)
  private junto(): Junto | null {
    const c = this.ch.d.cls, W = this.world, q = W.mec.hud();
    if (c === "barbaro") return { cls: c, k: W.mec.n / 100, cheia: W.mec.n >= 90 };
    if (c === "guerreiro") return W.mec.cheia ? { cls: "impeto", k: 1, cheia: true } : null; // a barra dele é a do lugar da mana: aqui só o aviso de cheia
    if (c === "paladino") return { cls: c, n: q?.n ?? 0, cheia: (q?.n ?? 0) >= 4 };
    if (c === "cacador") return { cls: c, n: q?.n ?? 0, cheia: (q?.n ?? 0) >= 5 };
    return null;
  }
  private vultos = new Set<number>(); // os rivais à vista
  private pat: number | null = null; // patente da última vez, pra festejar quando sobe
  private marcas(m: Mob, vivo: boolean) {
    const c = this.ch.d.cls;
    this.overlay.sinais(m.id, vivo ? m.sinais ?? [] : []);
    if (c === "ladino") this.overlay.brechas(m.id, vivo ? m.brecha ?? 0 : 0);
    else if (c === "mago") this.overlay.elemento(m.id, vivo ? m.elem ?? null : null);
  }
  // o que está pegando em alguém: tontura, lentidão, guarda quebrada, veneno, sangue, marca, corrente, clarão
  private sinais(m: Mob, topo: number, dt: number) {
    // tonto: estrelinhas girando na cabeça
    if (m.stun > 0.2 && Math.random() < dt * 14) {
      const a = this.time * 7 + m.id;
      this.vfx.spark({ pos: new THREE.Vector3(m.pos.x + Math.cos(a) * 0.35, topo + 0.1, m.pos.z + Math.sin(a) * 0.35), vel: new THREE.Vector3(0, 0.2, 0), color: "#ffffff", color2: "#ffd84a", life: 0.45, size: 3.2, drag: 1 });
    }
    // lento: poeira azul nos pés · guarda quebrada: lascas claras no corpo
    if ((m.slowT > 0 || m.weakT > 0) && Math.random() < dt * 12) {
      const slow = m.slowT > 0 && (m.weakT <= 0 || Math.random() < 0.5);
      if (slow) for (let i = 0; i < 2; i++) this.vfx.spark({ pos: new THREE.Vector3(m.pos.x + (Math.random() - 0.5) * 0.9, topo * (0.5 + Math.random() * 0.6), m.pos.z + (Math.random() - 0.5) * 0.7), vel: new THREE.Vector3(0, -2.4, 0), color: "#ffffff", color2: "#6aa8ff", life: 0.4, size: 4, drag: 0.3 });
      this.vfx.spark({ pos: new THREE.Vector3(m.pos.x + (Math.random() - 0.5) * 0.8, slow ? 0.12 : 0.8, m.pos.z + (Math.random() - 0.5) * 0.7), vel: new THREE.Vector3(0, slow ? 0.4 : -0.7, 0), color: "#ffffff", color2: slow ? "#6aa8ff" : "#ffb45a", life: 0.6, size: 2.6, drag: 1 });
    }
    // veneno e sangue pingando, marca da caça em cima da cabeça, preso nas correntes
    {
      for (const q of m.dots) if (Math.random() < dt * 12) this.vfx.spark({ pos: new THREE.Vector3(m.pos.x + (Math.random() - 0.5) * 0.6, 0.7, m.pos.z + (Math.random() - 0.5) * 0.5), vel: new THREE.Vector3(0, q.tint === "#e03a2a" ? -0.6 : 0.5, 0), color: q.tint, color2: q.tint, life: 0.6, size: 3.4, drag: 1 });
      if (m.markT > 0 && Math.random() < dt * 16) {
        const a = this.time * 4;
        this.vfx.spark({ pos: new THREE.Vector3(m.pos.x + Math.cos(a) * 0.6, 0.12, m.pos.z + Math.sin(a) * 0.6), vel: new THREE.Vector3(0, 0.3, 0), color: "#fff0d0", color2: "#ff7a2a", life: 0.5, size: 3.4, drag: 1 });
      }
      if (m.rootT > 0 && Math.random() < dt * 16) this.vfx.spark({ pos: new THREE.Vector3(m.pos.x + (Math.random() - 0.5) * 0.9, 0.1, m.pos.z + (Math.random() - 0.5) * 0.9), vel: new THREE.Vector3(0, 0.9, 0), color: "#ffffff", color2: "#c08aff", life: 0.4, size: 3, drag: 1 });
    }
    // ofuscado pelo Clarão: pontos de luz na frente dos olhos
    if (m.dullT > 0 && Math.random() < dt * 9) this.vfx.spark({ pos: new THREE.Vector3(m.pos.x + (Math.random() - 0.5) * 0.5, topo - 0.15, m.pos.z + 0.3), vel: new THREE.Vector3(0, 0.25, 0), color: "#ffffff", color2: "#fff0a0", life: 0.5, size: 3.4, drag: 1 });
  }
  // o que a mecânica da classe marcou neste inimigo: brechas do Ladino
  private noAlvo(m: Mob) { return this.ch.d.cls === "ladino" ? m.brecha ?? 0 : null; }
  private refresh() {
    if (this.world.me.dead) this.respawn();
    this.ch.d.hp = this.ch.stats.hpMax;
    this.ch.ganhaMp(this.ch.stats.mpMax);
  }

  private specialFx(e: Extract<Ev, { k: "special" }>) {
    const m = this.world.mobs.find((q) => q.id === e.id), at = (t: [number, number]) => new THREE.Vector3(t[0], 0, t[1]);
    if (!m) return;
    if (e.kind === "patada") {
      for (const t of e.tiles) this.vfx.dustBurst(at(t), 7, 1.8);
      this.vfx.ring(at(e.tiles[1]), 1.5, 0.3, "#ffd0a0", 0.3);
      sfx.slam();
    } else if (e.kind === "teia") {
      // fios brancos abertos no chão, que somem quando o passo solta
      const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: "#f4f0ff", transparent: true, opacity: 0.85, depthWrite: false });
      for (let i = 0; i < 6; i++) g.add(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.035).rotateX(-Math.PI / 2).rotateY((i / 6) * Math.PI), mat));
      for (const r of [0.22, 0.44, 0.68]) g.add(new THREE.Mesh(new THREE.RingGeometry(r, r + 0.035, 12).rotateX(-Math.PI / 2), mat));
      g.position.copy(at(e.tiles[0])).setY(0.12);
      this.scene.add(g);
      setTimeout(() => (this.scene.remove(g), mat.dispose()), 3000);
      if (e.hit) this.warn("Preso na teia! Você anda mais devagar.");
      sfx.release();
    } else {
      this.vfx.dustBurst(m.pos as THREE.Vector3, e.kind === "arrancada" ? 18 : 9, 2.6);
      if (e.kind === "arrancada") for (const t of e.tiles) this.vfx.dustBurst(at(t), 3, 1.2);
      if (!e.hit && e.kind === "arrancada") this.overlay.damage(this.head(m.pos as THREE.Vector3, 1.6), "tonto", "miss");
      sfx.dash();
    }
  }

  // a cena de cada habilidade (luz, poeira, símbolo e som) está em golpes-heroi.ts; o gesto, nos coreo-*.ts
  private castFx(id: string, tiles: [number, number][], at?: [number, number], al?: number) {
    const s = SKILL[id], m = this.world.me, t = this.world.target, q = tiles.map(([x, z]) => new THREE.Vector3(x, 0, z));
    const marcado = al === undefined ? (at ? null : t) : this.world.mobs.find((o) => o.id === al) ?? null, lado = ladoDe(id, tiles, m, at ?? null, marcado);
    if (lado !== null) m.facing = lado;
    // investida: o corpo chega junto com a pancada, longa ou curta
    this.hero.swing(id, s.kind === "rush" ? THREE.MathUtils.clamp(0.21 / Math.max(0.1, m.dur), 0.65, 1.4) : s.kind === "plow" ? THREE.MathUtils.clamp(0.38 / Math.max(0.12, m.dur), 0.9, 1.6) : 1, lado);
    this.say(`Você usou ${s.name}.`, s.color);
    this.bubble = { text: s.name + "!", t: 1.4 };
    const vivo = al === undefined ? null : this.world.mobs.find((o) => o.id === al) ?? null, copia = this.world.props.find((x) => x.kind === id);
    encena({ cena: this.cena, shots: this.shots, voa: this.voam, hero: this.hero, vfx: this.vfx }, id, q, this.pos, m, at ?? null, vivo ?? (at ? null : t), copia?.t);
  }

  // rastro da lâmina: segue a arma de verdade enquanto ela corta
  private rastro() {
    const h = this.hero, w = h.rig.weapon, seg = WEAPON_INFO[h.weapon].trail, T = this.vfx.trail, U = this.vfx.trail2, fast = h.tipSpeed > 9 && !!seg && !!w?.visible && (!h.golpe || CORTAM.has(h.golpe));
    T.active = U.active = fast;
    if (!fast || !w || !seg) return;
    const s = h.golpe && SKILL[h.golpe], cor = s ? s.color : "#dfeaf6";
    T.color.set(cor), U.color.set(cor);
    T.life = U.life = s ? 0.2 : 0.14;
    h.rig.group.updateMatrixWorld(true);
    const at = (m: THREE.Object3D, p: number[]) => m.localToWorld(new THREE.Vector3(p[0], p[1], p[2]));
    T.push(at(w, seg[0]), at(w, seg[1]), this.time);
    if (PARES.has(h.weapon) && h.rig.off) U.push(at(h.rig.off, seg[0]), at(h.rig.off, seg[1]), this.time);
  }
  // arma acesa: a lâmina brilha e solta fagulhas enquanto o efeito dura
  private litBlade(dt: number) {
    const B = (id: string) => !!this.world.buff(id), lua = this.ch.poder ? LENDA[this.ch.poder] : null;
    const luz = B("fulgor") || B("foco") ? "#ffb83a" : B("lamina-verde") ? "#8ad04a" : B("fio") || B("sangue-frio") ? "#6ac0ff" : B("furia") || B("sede-guerra") ? "#ff4a2a" : B("aguia") ? "#ffe07a" : lua ? lua.luz : null;
    acende(this.hero, this.vfx, this.pos, this.time, dt, brilhaDe(this.ch.d), luz);
  }

  // onde está o alvo de cada missão: a conta é a mesma a cada quadro, então fica guardada até a missão andar
  private ondesV = 0;
  private ondes = new Map<string, { areas: Partial<Record<Mapa, Area[]>>; onde?: string; falta: string; lugar: Hud["quests"][number]["lugar"]; passos?: { txt: string; ok: boolean; agora: boolean }[] }>();
  private ondeDa(q: (typeof QUESTS)[number], s: Feitas[string] | undefined, g?: { x: number; z: number }) {
    if (this.ondesV !== VEZ.n) this.ondes.clear(), (this.ondesV = VEZ.n); // mudaram as missões ou os lugares no modo admin
    const ch = `${q.id}:${q.passos ? s?.n : ""}`, ja = this.ondes.get(ch);
    if (ja) return ja;
    const de = g ?? { x: 0, z: 0 }, l = lugarDaMissao(q, de), gente = (id: string) => { const n = this.npcs.spots().find((k) => k.id === id); return n && { nome: n.name, x: n.x, z: n.z }; };
    const agora = passoAgora(q, s), quem = agora?.k === "fala" ? gente(agora.quem) : undefined, pedra = agora?.k === "vai" ? pedraDoPasso(agora.pedra) : undefined, alvo = quem ?? pedra;
    const passos = q.passos?.map((p) => ({ txt: dizPasso(q, p, de, gente), ok: !!s?.done || !!s?.por?.includes(p.id), agora: p === agora }));
    const onde = alvo ? { mapa: mapaDe(alvo.z), x: alvo.x, z: alvo.z } : l, areas = Object.fromEntries((Object.keys(ZONAS) as Mapa[]).flatMap((m) => { const a = areasDaMissao(q, m, agora, onde); return a.length ? [[m, a]] : []; })) as Partial<Record<Mapa, Area[]>>;
    const v = { areas, onde: l?.txt, falta: agora ? `${dizPasso(q, agora, de, gente)}${agora.k === "mata" && l ? ` ${l.txt}` : ""}.` : objetivo(q, de), lugar: alvo ? { mapa: mapaDe(alvo.z), x: alvo.x, z: alvo.z, nome: alvo.nome } : l && { mapa: l.mapa, x: l.x, z: l.z, nome: l.nome }, passos };
    return this.ondes.set(ch, v), v;
  }
  private contou(q: (typeof QUESTS)[number], n: number) {
    if (q.passos) {
      const s = this.ch.d.quests![q.id], p = q.passos.find((k) => k.id === s.por?.[s.por.length - 1]), falta = this.ondeDa(q, s, this.npcs.spots().find((k) => k.id === donoDe(q))).falta;
      if (p?.k === "vai") this.show(pedraDoPasso(p.pedra)!.nome, p.ve);
      this.say(p?.k === "vai" ? p.ve : `${q.title}: etapa ${n} de ${q.n} concluída.`, "#ffd84a"), vinheta("aceita");
      if (n < q.n) this.say(`Próxima etapa: ${falta}`, "#ffd84a");
      else this.show("Objetivo cumprido", `Volte e fale com ${this.npcs.spots().find((k) => k.id === donoDe(q))?.name ?? "quem pediu"}`);
      return;
    }
    this.say(`${q.faz || q.partes ? q.title : alvoDe(q)}: ${n}/${q.n}`, "#ffd84a");
    if (n === q.n) this.show("Objetivo cumprido", `Volte e fale com ${this.npcs.spots().find((k) => k.id === donoDe(q))?.name ?? "quem pediu"}`);
  }
  // online: o que mudou na ficha desde o último instante
  private vi = { mudou: -1, roupa: 0, q: {} as Record<string, number> };
  private confere() {
    const W = this.espelho, v = this.vi;
    if (!W) return;
    if (this.dead && !W.me.dead) (this.dead = null), this.hero.revive(), sfx.renasce(), this.camAt.copy(this.pos);
    if (W.roupa !== v.roupa) (v.roupa = W.roupa), this.applyLook();
    if (W.mudou === v.mudou) return;
    const primeira = v.mudou < 0;
    (v.mudou = W.mudou), this.version++;
    for (const q of QUESTS) { const s = this.ch.d.quests?.[q.id]; if (!s) continue; if (!primeira && !s.done && s.n > (v.q[q.id] ?? 0)) this.contou(q, s.n); v.q[q.id] = s.n; }
  }

  // ------------------------------------------------------------------ cavernas
  private changeFloor(i: number, dir: "up" | "down") {
    const outro = (Object.keys(TERRAS) as Exclude<Mapa, "vale">[]).find((m) => ANDAR[m] === i);
    if (outro) return this.viaja(outro);
    const vim = this.region !== "vale", antes = this.cave?.floor;
    if (antes?.name === TERRENO) this.janelaT("fecha"); // saiu de perto: a janela do fogão ou da placa não fica aberta
    this.setFloor(i);
    this.fade = 1;
    sfx.escada();
    const f = FLOORS[i];
    if (f?.id === "patio-1") return this.say("Você entrou no Pátio das Armas. No fim da luta, volta pra onde estava.", "#cfc4a8");
    if (f?.name === TERRENO) { if (antes?.name !== TERRENO) { const v = this.terraV(); this.show(v && !v.meu ? `Terreno de ${v.nome}` : "Seu terreno", "Campo Novo"); this.say(v && !v.meu ? "Você está de visita: dá pra regar, e a saída é a porteira." : this.ch.d.terra?.covas.some((c) => c?.c === "mato") ? "Limpe o mato das quatro covas pra começar a plantar. A saída é a porteira." : "A saída é a porteira, e a placa ao lado dela mostra o que dá pra construir.", "#cfc4a8"); } return; }
    if (antes?.name === TERRENO) return this.say("Você voltou pra onde estava.", "#cfc4a8");
    if (antes?.id === "patio-1") return this.say("Você voltou da arena.", "#cfc4a8");
    if (f?.salas && antes?.name !== f.name) return this.say(`Vocês entraram em ${f.name}, masmorra de grupo. Cada portão se abre quando a sala dele fica limpa.`, "#cfc4a8");
    if (antes?.salas && !f?.salas) return this.say("Você voltou pra onde estava antes da masmorra.", "#cfc4a8");
    if (f?.id === "fortim-1" && dir === "down") return this.say("Você entrou no Fortim Abandonado (masmorra de desafio, níveis 25 a 28). Cada chefe aparece uma vez por dia.", "#cfc4a8");
    if (f?.id === "moinho-1" && dir === "down") return this.say("Você prendeu o ar e entrou no Moinho Submerso (masmorra de desafio, níveis 34 a 37). Cada chefe aparece uma vez por dia.", "#cfc4a8");
    if (f?.id === "pedreira-1" && dir === "down") return this.say("Você desceu pela boca de sal à Pedreira de Salgema (masmorra de garimpo, níveis 43 a 45).", "#cfc4a8");
    if (f?.id === "forte-1" && dir === "down") return this.say("Você passou pelo portão aberto e entrou no Forte dos Saqueadores (masmorra, níveis 47 a 50).", "#cfc4a8");
    if (f?.id === "pocos-1" && dir === "down") return this.say("Você passou por baixo da grade e desceu aos Poços de Ferrovale (masmorra, níveis 45 a 48).", "#cfc4a8");
    if (f?.id === "castelo-1" && dir === "down") return this.say("Você passou pela brecha e entrou no Castelo dos Desertores (masmorra, níveis 38 a 40).", "#cfc4a8");
    if (f?.id === "casulos-1" && dir === "down") return this.say("Você passou pela cortina e entrou nos Casulos do Breu (masmorra, níveis 33 a 35).", "#cfc4a8");
    if (f?.id === "serraria-1" && dir === "down") return this.say("Você entrou na Serraria Velha pela bica da serragem (masmorra de garimpo, níveis 30 a 32).", "#cfc4a8");
    if (f?.id === "esconderijo-1" && dir === "down") return this.say("Você entrou no Esconderijo dos Bandidos (masmorra, níveis 23 a 25).", "#cfc4a8");
    if (f?.id === "cripta-1" && dir === "down") return this.say("Você entrou na Cripta da Vila Velha (masmorra, níveis 20 a 22).", "#cfc4a8");
    if (f?.id === "celeiro-1" && dir === "down") return this.say("Você entrou no Celeiro Abandonado (masmorra, níveis 17 a 20).", "#cfc4a8");
    if (f?.id === "mina-1" && dir === "down") return this.say("Você entrou na Mina do Corvo (masmorra, níveis 14 a 18).", "#cfc4a8");
    this.say(f ? `Você ${(dir === "down") !== !!f.degraus?.includes(dir === "down" ? "abaixo" : "acima") ? "desceu" : "subiu"} para ${f.name}, ${-f.depth}º andar (níveis ${f.levels[0]} a ${f.levels[1]}).` : vim ? "Você voltou ao Vale do Trigal." : "Você voltou para a luz do dia.", "#cfc4a8");
  }
  // do outro lado da nuvem: o grifo já vem voando, e a câmera começa em cima dele
  private pousa() {
    this.voo.chega(this.pos);
    PINCEL.rumo = this.voo.rumo();
    this.camAt.copy(this.voo.olho);
  }
  // muda de mapa. A primeira vez monta o mapa inteiro: a tela mostra a viagem enquanto isso
  private viaja(to: Exclude<Mapa, "vale">) {
    if (this.montadas[to]) return this.chega(to);
    if (this.viagem?.to === to) return; // já está sendo montado (entrar no jogo nesse mapa pedia duas vezes): a segunda montagem largava a primeira pela metade
    if (this.obra) desmonta(this.obra, [this.scene]), (this.obra = null); // mudou de destino no meio do caminho
    this.viagem = { t: 0, to, obra: this.monta(to) };
    this.espelho?.fecha();
  }
  private obra: THREE.Group | null = null; // o mapa que está sendo montado agora
  // monta um mapa aos pedaços: entre um e outro a página respira
  private *monta(to: Exclude<Mapa, "vale">): Generator<void> {
    const T = TERRAS[to];
    const g = (this.obra = new THREE.Group());
    this.outdoor.add(g);
    yield* preparaRelevoAosPoucos(T.cz);
    const land = yield* T.build(g);
    yield;
    this.casas.junta(land.casas);
    this.luzes.adota(g);
    const S = T.half * 2 + 1;
    const abertos = flood((i, j) => i >= 2 && j >= 2 && i < S - 2 && j < S - 2 && noMapa(to, i - T.half, j - T.half) && land.grid.free(i - T.half, j - T.half + T.cz, 0.27) && !land.fundo?.(i - T.half, j - T.half + T.cz), S, T.chegada[0] + T.half, T.chegada[1] - T.cz + T.half);
    yield;
    this.montadas[to] = { g, land, abertos }, (this.obra = null);
    // de volta a um mapa que tinha sido desmontado: só o desenho é novo, bicho, morador e coleta continuam onde estavam
    if (this.chaos[to]) return void (this.chaos[to] = { grid: land.grid, abertos }), yield;
    this.chaos[to] = { grid: land.grid, abertos };
    yield;
    T.povoa(this.critters);
    this.ambient.junta(land.smokes);
    if (!this.espelho) this.world.addZones(ZONAS[to]), this.abreColeta((r) => r.mapa === to);
    this.adianta(ZONAS[to]);
  }
  private chega(to: Exclude<Mapa, "vale">) {
    this.viagem = null;
    const T = TERRAS[to];
    if (!this.montadas[to]) tudo(this.monta(to));
    this.montadas[to]!.land.setQuality(NIVEIS[this.quality].grama, 1);
    this.world.moveTo(this.world.me.x, this.world.me.z);
    this.setFloor(-1);
    this.arruma(to);
    if (!this.voo.ativo) this.fade = 1; // voando, quem esconde a troca é a nuvem
    if (!this.ch.d.viu?.includes(to)) this.age("viu", [to]), vinheta("lugar");
    this.say(T.ola, "#cfc4a8");
    this.save();
  }
  // ficam de pé só o mapa onde se está, o de antes (dá pra voltar na hora) e o Vale; os outros são desmontados
  private arruma(aqui: Mapa) {
    this.trilho = [aqui, ...this.trilho.filter((m) => m !== aqui)].slice(0, 2);
    for (const id of Object.keys(this.montadas) as Mapa[]) {
      if (this.trilho.includes(id)) continue;
      const { g, land } = this.montadas[id]!;
      delete this.montadas[id];
      land.larga();
      land.solta();
      this.casas.tira(land.casas);
      this.luzes.larga(g);
      desmonta(g, [this.scene]);
    }
  }
  // em que mapa se está (dentro de uma masmorra, o da entrada dela)
  get onde(): Mapa {
    return this.cave ? this.cave.floor.mapa ?? "vale" : mapaDe(this.world.me.z);
  }
  private get land(): WorldBuild {
    return this.montadas[this.region]?.land ?? this.landV;
  }
  // esculpe em segundo plano os bichos do lugar, dos mais perto pros mais longe, pra já estarem prontos ao chegar neles
  private adianta(zones: { monster: string; x: number; z: number; levels: [number, number]; mix?: [string, number][] }[]) {
    novaLeva();
    vozesDe(zones.flatMap((q) => (q.mix ? q.mix.map((e) => MONSTERS[e[0]]) : [MONSTERS[q.monster]])));
    const { x, z } = this.world.me, d = (q: { x: number; z: number }) => Math.hypot(q.x - x, q.z - z);
    // quem o chefe chama no meio da luta também: chegar sem corpo e sem arma prontos parava a tela
    const chama = (id: string) => { const t = MONSTERS[id]; return [...(t.moves ?? []).flatMap((m) => [m.call, m.then?.call]), ...(t.phases ?? []).map((f) => f.call)].flatMap((c) => (c ? [c[0]] : [])); };
    const roupas = new Set(zones.flatMap((q) => (q.mix ? q.mix.map((e) => e[0]) : [q.monster]).map((id) => vesteDe(doNivel(id, meio(q)))))); // a versão que mora aqui, e não a da espécie
    for (const id of new Set([...zones].sort((a, b) => d(a) - d(b)).flatMap((q) => (q.mix ? q.mix.map((e) => e[0]) : [q.monster])).flatMap((id) => [id, ...chama(id)]))) {
      const t = MONSTERS[id], body = t.body ?? id;
      if (isCreature(body)) prebuild(body, id);
      else if (isPessoa(id) || isPessoa(body)) [...roupas].filter((r) => r.startsWith(id + "@")).concat(VERSOES[id] && !roupas.has(body) ? [] : t.rare && isPessoa(id) ? id : body).forEach(prebuildPessoa);
      if (t.boss) this.golpes.warm(t.moves ?? [], MEC_CHEFE[id]?.flatMap((m) => m.obj || [])), aqueceChefe(t);
    }
  }
  private setFloor(i: number) {
    const fora = mapaDe(this.world.me.z);
    this.adianta(FLOORS[i]?.povo ?? FLOORS[i]?.zones ?? ZONAS[fora]);
    if (this.cave) this.scene.remove(this.cave.group);
    this.cave = i >= 0 ? caveScene(i) : null;
    if (this.cave && !this.sealed.has(i)) this.sealed.add(i), FLOORS[i].name === TERRENO || solidify(i, solidTiles(this.cave.group)), this.world.desatola(), this.prova || this.espelho || this.abreColeta((r) => r.andar === FLOORS[i].id, FLOORS[i]);
    if (this.cave) this.scene.add(this.cave.group);
    poeAndar(this.cave?.group.userData.solo);
    this.outdoor.visible = !this.cave;
    const reg = (this.region = this.cave ? "vale" : mapaDe(this.world.me.z));
    if (reg !== "vale") this.landV.larga();
    this.vale.visible = reg === "vale";
    for (const [id, m] of Object.entries(this.montadas)) if (!(m.g.visible = id === reg)) m.land.larga();
    (this.scene.background as THREE.Color).set(this.cave ? "#050406" : "#31402a");
    this.avisos.limpa(), this.mecFx.limpa();
    this.shots.reset();
    this.golpes.clear();
    this.cena.limpa();
    this.camAt.copy(this.pos);
    this.luzes.varre(this.scene);
    this.mundoNovo();
  }
  // minimapa do lugar: desenho e canto dele no mundo (1 pixel = 1 metro)
  get mini(): { canvas: HTMLCanvasElement; ox: number; oz: number } {
    return this.cave ? { canvas: this.cave.map, ox: this.cave.floor.ox, oz: this.cave.floor.oz } : this.region !== "vale" ? { canvas: this.land.minimap, ox: -TERRAS[this.region].half, oz: TERRAS[this.region].cz - TERRAS[this.region].half } : { canvas: this.land.minimap, ox: -MAP_HALF, oz: -MAP_HALF };
  }

  // ------------------------------------------------------------------ laço
  pronto = false;
  private carga = 0;
  private fim = false;
  private aquecer = new THREE.Group(); // materiais dos golpes, só pra preparar
  // monta tudo aos poucos atrás da tela de carregar (`anda` = quanto já foi, 0 a 1) e só então liga o jogo
  async start(anda: (k: number) => void = () => {}) {
    this.aquecer.add(aquecimento(this.pos.clone(), this.vfx));
    this.scene.add(this.aquecer);
    this.scene.updateMatrixWorld();
    await this.pr.preparaAosPoucos(this.scene, this.camera, (k) => ((this.carga = k), anda(k)), () => !this.fim);
    this.aquecer.removeFromParent();
    if (this.fim) return;
    this.pronto = true;
    this.mundoNovo();
    setTimeout(() => marcaEntrada(false), 4000);
    // `#teste` no endereço: o teste do Windows (tools/abre-windows.mjs) passeia pelo jogo publicado
    if (import.meta.env.DEV || (location.hash === "#teste" && !this.linha)) (window as unknown as { __game: Game }).__game = this;
    this.last = performance.now();
    // no máximo 60 quadros por segundo: monitor de 144 Hz faria a placa trabalhar mais que o dobro à toa
    let vez = 0;
    const loop = (t: number) => {
      this.raf = requestAnimationFrame(loop);
      if (t < vez - 2) return;
      vez = Math.max(vez + 1000 / 60, t - 1000 / 60);
      this.frame(t);
    };
    this.raf = requestAnimationFrame(loop);
    if (this.linha) this.semTela();
  }
  // Aba escondida (alt-tab, outra janela por cima): o navegador para de pedir quadros, e quem mandou andar longe voltava parado no mesmo lugar. Um relógio à parte, que o
  // navegador não segura, dá os mesmos passos sem desenhar nada. Só no mundo online, que não para nunca; sozinho, sair da aba continua sendo pausa
  private semTela() {
    const passa = () => {
      if (!document.hidden || this.fim) return;
      const a = performance.now();
      for (let n = 0; a - this.last >= 48 && n < 40; n++) this.frame(Math.min(a, this.last + 50));
      if (a - this.last > 2000) this.last = a; // o aparelho dormiu: não tenta recuperar o tempo todo
    };
    let w: Worker | null = null, i = 0;
    const troca = () => {
      w?.terminate(), (w = null), clearInterval(i);
      if (!document.hidden) return;
      try { const u = URL.createObjectURL(new Blob(["setInterval(()=>postMessage(0),50)"], { type: "text/javascript" })); (w = new Worker(u)), (w.onmessage = passa), URL.revokeObjectURL(u); }
      catch { i = window.setInterval(passa, 250); }
    };
    document.addEventListener("visibilitychange", troca);
    this.off.push(() => (document.removeEventListener("visibilitychange", troca), w?.terminate(), clearInterval(i)));
  }
  dispose() {
    this.fim = true;
    marcaEntrada(false);
    this.save();
    this.sono.para();
    cancelAnimationFrame(this.raf);
    this.off.forEach((f) => f());
    this.ro.disconnect();
    this.social.dispose();
    this.overlay.dispose();
    this.doll.dispose();
    forgetCaves();
    this.pr.dispose();
    this.canvas.remove();
  }
  save() {
    if (!this.prova) this.ch.d.mapa = this.viagem?.to ?? this.onde;
    this.social?.guarda();
    if (this.linha) return; // no online quem guarda é o servidor: o personagem daqui não encosta no de um jogador só
    // barraca aberta: a mercadoria do balcão ainda é dele, e vai junto no salvamento
    const banca = this.social?.C.bancas.has("eu");
    saveCharacter(banca ? { ...this.ch.d, inv: this.social.C.comBanca("eu", this.ch.d.inv) } : this.ch.d);
  }
  private resize() {
    const r = this.container.getBoundingClientRect();
    this.cssW = Math.max(1, r.width);
    this.cssH = Math.max(1, r.height);
    this.pr.setSize(this.cssW, this.cssH);
    this.camera.aspect = this.cssW / this.cssH;
    this.camera.updateProjectionMatrix();
  }
  private medidor = new Medidor();
  private arrasta = 0;
  private watchFps(dt: number) {
    if (document.hidden || this.viagem || this.voo.ativo) return; // trocar de qualidade no meio do voo seria um tranco
    const n = this.medidor.quadro(dt, this.quality);
    // qualidade escolhida na mão (ou Ultra) que o computador não aguenta: depois de uns 12 segundos arrastando, o jogo volta pro automático
    if (graficos.modo !== "auto") {
      if (n === null) return void (this.medidor.fps >= 24 && (this.arrasta = 0));
      if (this.medidor.fps >= 22 || ++this.arrasta < 4) return;
      this.arrasta = 0;
      graficos.modo = "auto", graficos.ultra = false, graficos.auto = Math.min(NIVEIS.length - 1, this.quality + 1);
      salvaGraficos(), this.medidor.reinicia(), this.poeQualidade();
      return this.say("Os gráficos escolhidos estavam pesados para este computador: passei para o Automático. Dá para mudar em Opções.", "#ffd98a");
    }
    if (n === null) return;
    graficos.auto = n;
    salvaGraficos();
    this.poeQualidade();
  }
  // escolha do jogador em Opções
  graficos(m: Modo) {
    graficos.modo = m;
    if (m === "auto") (graficos.auto = -1), conhecePlaca(this.pr.placa);
    salvaGraficos();
    this.medidor.reinicia();
    this.poeQualidade();
  }
  private poeQualidade() {
    const q = NIVEIS[(this.quality = nivelAtual())];
    this.landV.setQuality(q.grama, 1);
    for (const m of Object.values(this.montadas)) m.land.setQuality(q.grama, 1);
    this.pr.qualidade(q.px, q.serrilhado, q.teto, q.contato, q.leve);
    const sh = this.sun.shadow;
    if (sh.mapSize.x !== q.sombra) sh.mapSize.set(q.sombra, q.sombra), sh.map?.dispose(), (sh.map = null);
    this.resize();
  }

  private readDir() {
    const k = this.keys, on = (...c: string[]) => c.some((q) => k.has(q));
    let x = +on("KeyD", "ArrowRight", "Numpad6", "Numpad9", "Numpad3") - +on("KeyA", "ArrowLeft", "Numpad4", "Numpad7", "Numpad1");
    let z = +on("KeyS", "ArrowDown", "Numpad2", "Numpad1", "Numpad3") - +on("KeyW", "ArrowUp", "Numpad8", "Numpad7", "Numpad9");
    if (on("KeyQ")) (x = -1), (z = -1);
    if (on("KeyE")) (x = 1), (z = -1);
    if (!x && !z) [x, z] = this.ana;
    const w = this.world;
    if (x || z || w.me.dir[0] || w.me.dir[1]) w.setDir(x, z);
  }

  // caixa-preta das lutas de chefe: o que se perde de quadro na máquina dos outros não aparece nos testes daqui
  private cx = { jogo: 0, prog: 0, ult: 0, n: 0, ev: [] as string[] };
  private caixaPreta(ms: number) {
    const c = this.cx, prog = this.pr.renderer.info.programs?.length ?? 0, novos = Math.max(0, prog - c.prog), a = performance.now(), l = this.linha?.l; c.prog = prog;
    if (ms < 160 || ms > 8000 || !l?.tranco || l.estado !== "ligada" || document.hidden || this.viagem || this.voo.ativo || !this.pronto || c.n >= 20 || a - c.ult < 4000) return;
    const m = this.world.mobs.find((q) => q.sim.tpl.boss && q.angry && cheb(q.x, q.z, this.world.me.x, this.world.me.z) <= 20); if (!m) return;
    (c.ult = a), c.n++, l.manda({ t: "tranco", ms: Math.round(ms), jogo: Math.round(c.jogo), chefe: m.sim.tpl.id, ev: c.ev.join(" ").slice(-150), prog: novos, obj: this.golpes.quantos, nivel: this.quality, fps: Math.round(this.medidor.fps), placa: placa.nome.slice(0, 80) });
  }
  frame(t: number) {
    const de = performance.now();
    this.caixaPreta(t - this.last);
    this.quadro(t);
    this.cx.jogo = performance.now() - de;
  }
  private quadro(t: number) {
    this.watchFps((t - this.last) / 1000);
    const dt = Math.max(0, Math.min(0.05, (t - this.last) / 1000));
    this.last = t;
    if (this.viagem) {
      // dá tempo da tela de viagem aparecer antes do trabalho pesado
      if ((this.viagem.t += dt) < 0.35) return;
      for (const t0 = performance.now(); performance.now() - t0 < 26; ) if (this.viagem.obra.next().done) return this.chega(this.viagem.to), void (this.voo.ativo && this.pousa());
      return;
    }
    this.time += dt;
    this.clock = (this.clock + dt / DAY) % 1;
    const W = this.world;
    const voando = this.voo.ativo; // em cima do grifo o resto do mundo espera
    if (!voando) this.readDir();
    // segurar o botão: vai andando atrás do cursor
    if (!voando && this.ptr?.down && !W.me.dead && (this.ptr.t += dt) > 0.32) {
      this.ptr.t = 0.12;
      const { hit, tile } = this.pick(this.ptr.x, this.ptr.y);
      if (!hit && !W.target) W.walkTo(...tile);
    }
    if (!voando) W.update(dt);
    this.social.passa(dt);
    this.confere();
    this.conquistou();
    const evs = W.events;
    W.events = [];
    for (const e of evs) {
      if (e.k === "mark" || e.k === "golpe" || e.k === "phase" || e.k === "mecboss" || e.k === "summon" || e.k === "nasce" || e.k === "special") this.cx.ev.push(e.k + ("move" in e && e.move?.name ? ":" + e.move.name : "fase" in e ? ":" + e.fase + ":" + e.d.k : "")), this.cx.ev.length > 6 && this.cx.ev.shift();
      this.onEvent(e);
    }
    for (const ev of this.ch.takeEvents()) {
      this.version++;
      if (ev.type === "levelUp") {
        setTimeout(() => this.hero.gesto("nivel", 0.1), 250);
        if (ev.level === MONTARIAS[0].nv) this.marco(`Nível ${ev.level}: montarias`, "Você já pode ter um cavalo. O Rui, na praça de Tresvias, vende.");
        else this.show(`Nível ${ev.level}!`, ev.level === 5 ? "Os dois caminhos da sua classe abriram: veja em Habilidades (K)" : ev.mais ? `+${ev.mais.vida} de vida, +${ev.mais.atk} de ataque, +${ev.mais.def} de defesa` : "+3 pontos de atributo e +1 de habilidade");
        this.say(`Você avançou para o nível ${ev.level}.${ev.mais ? ` Ganhou ${ev.mais.vida} de vida, ${ev.mais.atk} de ataque e ${ev.mais.def} de defesa` : " Ganhou"}, 3 pontos de atributo e 1 de habilidade.`.replace(" Ganhou,", " Ganhou"), "#ffd84a");
        this.vfx.pillar(this.pos.clone(), "#ffe28a", 1.2, 0.9);
        this.vfx.ring(this.pos, 2.4, 0.6, "#ffd84a");
        vinheta("nivel");
        this.save();
      } else if (ev.type === "skill") {
        const s = SKILL[ev.id];
        this.say(`Habilidade nova: ${s.name}.`, "#ffd84a");
        this.toast(s.id, s.name, "#ffd98a", "golpes");
      } else if (ev.type === "gold") {
        this.say(`+${ev.amount} de ouro`, "#ffd84a");
        this.toast("ouro", `${ev.amount} de ouro`, "#ffdf7a");
        sfx.coin();
      } else if (ev.type === "loot") {
        this.say(`Pegou ${ev.name}${ev.qty > 1 ? ` ×${ev.qty}` : ""}.`, ev.grade && ev.grade !== "comum" ? corItem(ev) : "#cfe8ff");
        const it = ev.tpl ? ITEM_TPL[ev.tpl] : Object.values(ITEM_TPL).find((q) => q.name === ev.name);
        sfx.pega(it?.kind === "potion" ? "vidro" : it?.weaponVisual || /ferro|bronze|aco|placas/.test(it?.id ?? "") ? "ferro" : /pedra|essencia|cinzel|runa/.test(it?.id ?? "") ? "pedra" : "pano");
        this.toast(it?.id ?? "", ev.name + (ev.qty > 1 ? ` ×${ev.qty}` : ""), ev.grade && ev.grade !== "comum" ? corItem(ev) : undefined);
      }
      else if (ev.type === "invFull") this.warn(`Mochila cheia: não coube ${ev.name}.`);
    }
    if (this.lista && cheb(W.me.x, W.me.z, ...this.lista.de) > 1) this.lista = null;
    if (this.corpse && (cheb(...this.saqueEm, W.me.x, W.me.z) > 3 || !W.porPerto().length)) this.corpse = null;
    if (this.talk) {
      const n = this.npcs.spots().find((q) => q.id === this.talk!.id);
      if (!n || Math.hypot(n.x - this.pos.x, n.z - this.pos.z) > 5) this.talk = null;
    }
    const fl = FLOORS[floorAt(this.pos.x, this.pos.z)];
    const a = fl ? fl.name : this.casas.dentro ? (this.casas.andar ? this.casas.dentro.c.cima!.nome : this.casas.dentro.c.nome) : (this.region === "vale" ? areaAt : TERRAS[this.region].lugarAt)(this.pos.x, this.pos.z), key = a + (fl?.sub ?? "");
    if (key !== this.areaKey) {
      this.areaKey = key;
      this.area = a;
      if (this.time > 1 && !this.placaDoMapa()) this.show(a, fl?.sub);
      const vila = Object.values(VILAS).find((q) => q.area === a);
      if (vila && !this.prova && !this.ch.d.viu?.includes(vila.chave)) this.age("viu", [vila.chave]); // a carroça passa a ir pra lá
    }
    this.leNotas();
    this.escuta(dt, fl ?? null);
    this.banner.t += dt;
    this.emote.t += dt;
    this.warnT -= dt;
    for (const q of this.toasts) q.t += dt;
    while (this.toasts.length && this.toasts[0].t > 4) this.toasts.shift();
    if (this.bubble && (this.bubble.t -= dt) <= 0) this.bubble = null;
    if ((this.saveT += dt) > 15) {
      this.saveT = 0;
      this.save();
    }
    this.draw(dt);
  }

  // o que os ouvidos do personagem alcançam agora
  private escuta(dt: number, fl: Floor | null) {
    const W = this.world, f = this.cave;
    this.sono.update(dt, {
      pos: this.pos, mapa: this.region, andar: this.prova ? null : fl, prova: this.prova, area: this.area, hora: this.clock * 24, morto: W.me.dead, alto: this.voo.aberta,
      andando: W.me.t < 1, montado: !!W.montado, mobs: W.mobs, bichos: f ? [] : this.critters.vistos(), ferreiros: this.ferreiros,
      casa: this.casas.dentro?.c ?? null,
      fogos: f ? f.flames.map((q) => ({ x: q.mesh.position.x, z: q.mesh.position.z })) : this.land.torches.filter((q) => q.flame.visible && q.power > 0).map((q) => ({ x: q.pos.x, z: q.pos.z })),
    });
  }
  private get ferreiros() {
    return this.npcs.spots().filter((n) => PEOPLE[n.id]?.service === "refino");
  }

  // coisas pra ler: a etiqueta aparece de longe, o texto quando se chega perto
  private nota: Hud["nota"] = null;
  private etiquetas = new Set<string>();
  private leNotas() {
    const p = this.pos, f = this.cave?.floor, l = f ? (f.notas ?? []).map((n) => ({ ...n, x: n.x + f.ox, z: n.z + f.oz })) : NOTAS, vivas = new Set<string>();
    let best = 2.1;
    this.nota = null;
    for (const n of l) {
      const d = Math.hypot(n.x - p.x, n.z - p.z) + (!f && (n.andar ?? 0) !== this.casas.andar ? 99 : 0);
      if (d > 8 || (!f && !this.mesmaCasa(n))) continue;
      const id = "nota-" + n.titulo, [y, z] = headAt(n.z, 1.5);
      vivas.add(id);
      this.overlay.tag(id, new THREE.Vector3(n.x, y + (n.andar ?? 0) * PE_DIREITO, z), n.titulo, "#f2dca8", d > 2.1, "nota-tag");
      if (d < best && this.world.combatT <= 0) (best = d), (this.nota = { titulo: n.titulo, texto: n.texto.replace("{nome}", this.ch.d.name) });
    }
    for (const id of this.etiquetas) if (!vivas.has(id)) this.overlay.tag(id, new THREE.Vector3(), "", "#f2dca8", false, "nota-tag");
    this.etiquetas = vivas;
  }
  // nas covas perto: o que está plantado, e quanto falta
  private nomesTV = new Set<string>();
  private nomesT() {
    const vivos = new Set<string>(), p = this.pos; if (!this.terraV() && !this.terreno.perto && !this.nomesTV.size) return;
    const l = this.coisasT().map((q) => ({ q, d: Math.hypot(q.x - p.x, q.z - p.z) })).sort((a, b) => a.d - b.d).slice(0, 1);
    for (const { q, d } of l) { if (d > (q.id === "porteira" ? 9 : 3.4)) continue; const id = "terra-" + q.id, [y, z] = headAt(q.z, q.h + 0.1); vivos.add(id); this.overlay.tag(id, new THREE.Vector3(q.x, y, z), q.sub && q.id !== "porteira" ? `${q.nome}: ${q.sub[0].toLowerCase()}${q.sub.slice(1)}` : q.nome, /^Regar|^Plantar|^Colher|^Limpar/.test(q.sub) ? "#d8f0b0" : "#f2dca8", true, "nota-tag"); }
    for (const id of this.nomesTV) if (!vivos.has(id)) this.overlay.tag(id, new THREE.Vector3(), "", "#f2dca8", false, "nota-tag");
    this.nomesTV = vivos;
  }
  // nome do que se coleta, de perto ou com o cursor em cima
  private lidos = new Set<string>();
  private nomeColeta() {
    const vivos = new Set<string>(), p = this.pos, w = this.world;
    if (!this.casas.dentro && !this.voo.ativo) for (const q of w.jaz.pontos) {
      const d = Math.hypot(q.x - p.x, q.z - p.z), id = "ponto-" + q.id;
      if (d > 14 || (d > 3.2 && this.sobre !== q.id)) continue;
      vivos.add(id);
      const [y, z] = headAt(q.z, (ALTURA[q.of] ?? 1) + 0.1);
      this.overlay.tag(id, new THREE.Vector3(q.x, y, z), OFICIOS[q.of].ponto[q.tier], w.jaz.impede(this.ch, q) ? "#d8a090" : "#d8f0b0", true, "nota-tag");
    }
    // corpo de fera já sem saque: ainda tem couro
    for (const c of w.corpses) {
      if (c.gold || c.items.length || !w.daCouro(c) || w.chan?.ponto === c.couro || Math.hypot(c.x - p.x, c.z - p.z) > 5) continue;
      const id = "couro-" + c.id, [y, z] = headAt(c.z, 0.8);
      vivos.add(id);
      this.overlay.tag(id, new THREE.Vector3(c.x, y, z), "Tirar o couro", "#f0d0a0", true, "nota-tag");
    }
    for (const c of w.corpses) {
      const s = !c.gold && !c.items.length && c.dono && this.sacos.onde(c.id);
      if (!s || Math.hypot(s.x - p.x, s.z - p.z) > 4) continue;
      const id = "saco-" + c.id, [y, z] = headAt(s.z, 0.7);
      vivos.add(id), this.overlay.tag(id, new THREE.Vector3(s.x, y, z), `De ${c.dono}`, "#cfc4a8", true, "nota-tag");
    }
    // passagem entre mapas: o nome do outro lado, escrito em cima. As contas do mapa ficam 10 quadrados antes dela
    if (!this.cave && !this.casas.dentro && !this.voo.ativo) {
      const m = this.onde, cz = MEIO[m], poe = (id: string, x: number, lz: number, r: number, t: string, alto: number, cor = "#ffe6a8") => {
        if (Math.hypot(x - p.x, lz + cz - p.z) > r) return;
        const [y, z] = headAt(lz + cz, alto);
        vivos.add(id), this.overlay.tag(id, new THREE.Vector3(x, y, z), t, cor, true, "nota-tag");
      };
      for (const [x, z, to] of SAIDAS[m]) { const o = Math.abs(x) >= 372; poe("saida-" + to, o ? x + Math.sign(x) * 14 : x, o ? z : z + Math.sign(z) * 14, 26, `${NOME_MAPA[to]}, ${entraEm(this.ch.d, to) ? `níveis ${regiaoDe(to).niveis.replace("–", " a ")}` : `abre no nível ${NV_MAPA[to]}`}`, 2.6, entraEm(this.ch.d, to) ? undefined : "#ff9a80"); }
      for (const q of PLACAS) if (q.m === m) poe("placa-" + q.x, q.x, q.z, 16, q.t, 2.7);
    }
    const pg = this.salas.perto;
    if (pg && Math.hypot(pg.x - p.x, pg.z - p.z) < 13) { const [y, z] = headAt(pg.z, 3.2); vivos.add("portal-grupo"), this.overlay.tag("portal-grupo", new THREE.Vector3(pg.x, y, z), "Portal das masmorras", "#a8ecff", true, "nota-tag"); }
    const pr = this.pedra.perto;
    if (pr && Math.hypot(pr.x - p.x, pr.z - p.z) < 11) {
      const minha = pedraDe(this.ch.d.lar).id === pr.id, id = "pedra-" + pr.id + (minha ? "+" : ""), [y, z] = headAt(pr.z, 3.75);
      vivos.add(id), this.overlay.tag(id, new THREE.Vector3(pr.x, y, z), minha ? "Pedra de Retorno (marcada)" : "Pedra de Retorno", "#bfe4ff", true, "nota-tag");
    }
    const mc = this.pedraV.perto;
    // etapa de missão: chegou no lugar que era pra investigar
    if (mc && this.time > this.investigou && !this.dead && Math.max(Math.abs(mc.x - this.world.me.x), Math.abs(mc.z - this.world.me.z)) <= 8 && QUESTS.some((q) => { const k = q.passos && passoAgora(q, this.ch.d.quests?.[q.id]); return k && k.k === "vai" && k.pedra === mc.id; })) {
      this.investigou = this.time + 2;
      this.age("investiga", [mc.id], (r) => { if (r.ok && !this.espelho) for (const k of r.andou as string[]) this.contou(QUESTS.find((e) => e.id === k)!, this.ch.d.quests![k].n); });
    }
    if (mc && Math.hypot(mc.x - p.x, mc.z - p.z) < 16) { const id = "marco-" + mc.id, [y, z] = headAt(mc.z, 3.6); vivos.add(id), this.overlay.tag(id, new THREE.Vector3(mc.x, y, z), "Pedra de Viagem", "#bfe4ff", true, "nota-tag"); }
    for (const id of this.lidos) if (!vivos.has(id)) this.overlay.tag(id, new THREE.Vector3(), "", "#fff", false, "nota-tag");
    this.lidos = vivos;
  }
  private pesca: { fase: FasePesca; t: number; ponto: Ponto } | null = null;
  private achego = new THREE.Vector3();
  private sobre = -1; // ponto de coleta embaixo do cursor
  private dropView(id: number) {
    this.views.get(id)?.dispose();
    this.views.delete(id);
    this.overlay.removeBar(id);
  }

  // o pedaço do chão que aparece na tela, com folga pra altura do corpo e pra sombra comprida
  private naVista(x: number, z: number, mais = 0) {
    const h = this.rows * (this.cssH > this.cssW ? Math.min(1.7, this.cssH / this.cssW) : 1), dx = Math.abs(x - this.camAt.x), dz = z - this.camAt.z;
    return dx < (h * this.cssW) / this.cssH / 2 + 2.5 + mais && dz > -h * 0.62 - 2.5 - mais && dz < h * 0.62 + 4 + mais;
  }
  private draw(dt: number) {
    const W = this.world, me = W.me, p = this.pos;
    const voa = this.voo.ativo;
    this.foco.copy(voa ? this.camAt : p).setY(voa ? 0 : p.y);
    const ex0 = this.foco.x, ez0 = this.foco.z;
    // pesca em três tempos: arremessa, espera, puxa. E de novo, até o cardume acabar
    const ch = W.chan?.ponto?.of === "pesca" ? W.chan : null;
    if (ch && this.pesca?.ponto !== ch.ponto) this.pesca = { fase: "lanca", t: 0, ponto: ch.ponto! };
    if (!ch && (this.pesca?.fase !== "puxa" || W.chan || me.dead || me.t < 1 || me.path.length || me.dir[0] || me.dir[1])) this.pesca = null;
    if (this.pesca) {
      const q = this.pesca, antes = q.t;
      q.t += dt;
      if (q.fase === "lanca" && antes < SOLTA - 0.12 && q.t >= SOLTA - 0.12) sfx.lanca(p);
      if (q.fase === "lanca" && q.t > 1.2) (q.fase = "espera"), (q.t = 0);
      else if (q.fase === "puxa" && q.t > 1.1) ch ? ((q.fase = "lanca"), (q.t = 0)) : (this.pesca = null);
      else if (q.fase === "espera" && ch && ch.t > ch.max - 0.55) this.colheita.morde();
    }
    const pe = this.pesca;
    // bicho grande: ajoelha a dois quadrados e chega o corpo mais meio metro, até o flanco
    const cp = W.chan?.ponto?.corpo && W.chan.ponto, longe = cp && cheb(cp.x, cp.z, me.x, me.z) > 1;
    this.achego.lerp(longe ? this.v.set(cp.x - me.x, 0, cp.z - me.z).setLength(0.55) : this.v.set(0, 0, 0), 1 - Math.exp(-9 * dt));
    this.hero.update(dt, this.achego.lengthSq() > 1e-4 ? p.clone().add(this.achego) : p, me.facing, !voa && !W.montado && (me.t < 1 || (!W.fincado && (!!me.dir[0] || !!me.dir[1]))), !voa && (W.combatT > 0 || !!W.target) && !W.montado, voa ? "montaria" : W.montado ? "sela" : pe ? { lanca: "colher-pesca-lanca", espera: "colher-pesca", puxa: "colher-pesca-puxa" }[pe.fase] : W.chan ? (SKILL[W.chan.id]?.conj ? (this.ch.d.cls === "guerreiro" ? "arma-golpe" : "conjura") : W.chan.id) : false);
    W.podeMontar = !this.cave && !this.casas.dentro && !this.prova && !voa;
    this.social.desenha(dt, (x, z) => this.naVista(x, z, 1));
    this.montada.queda(this.hero);
    { const sumiu = this.montada.update(dt, p, me.facing, this.hero); if (sumiu) this.golpes.poeira(sumiu, 0.9); }
    if (W.montado && me.t < 1 && Math.random() < dt * 7) this.vfx.puff({ pos: new THREE.Vector3(p.x - Math.sin(me.facing) * 0.7, 0.12, p.z - Math.cos(me.facing) * 0.7), vel: new THREE.Vector3((Math.random() - 0.5) * 0.6, 0.5, (Math.random() - 0.5) * 0.6), color: "#c8b48e", color2: "#a8977a", life: 0.6, size: 4, drag: 2 });
    const vooFez = this.voo.update(dt, p, this.cave ? null : this.region, this.hero, (x, z) => this.naVista(x, z, 3));
    const q = W.chan?.ponto ?? pe?.ponto;
    if ((W.chan?.id ?? "") !== this.chanId) (this.chanId = W.chan?.id ?? ""), W.chan && !q && som(W.chan.id in SKILL && SKILL[W.chan.id].conj ? "conjura" : this.chanId);
    if (q) {
      const k = `${q.of}${ferrLv(this.ch, q.of)}`;
      if (!this.ferrs.has(k)) this.ferrs.set(k, ferramentaGeo(q.of, ferrLv(this.ch, q.of)));
      this.hero.ferramenta(this.ferrs.get(k)!, GIRO[q.of]);
      if ((!pe || pe.fase === "espera") && BATIDA["colher-" + q.of].some((t) => this.hero.passou(t))) this.colheita.bate(q), sfx.colhe(q.of, q);
      if (this.colheita.linha(pe ? this.hero.ponta(PONTA_VARA) : null, q, dt, pe?.fase, pe?.t)) sfx.boia(q);
    } else {
      this.hero.ferramenta(null);
      this.colheita.linha(null, null, dt);
      if (W.chan) this.cena.canal(this.chanId, p, dt);
      if (W.chan && SKILL[W.chan.id]?.conj && W.target && W.target.sim.state !== "dead" && !this.mirando) W.face(W.me, W.target.x, W.target.z); // conjura olhando pro alvo
    }
    this.colheita.update(dt, this.casas.dentro ? [] : W.jaz.pontos, ex0, ez0, (x, z) => this.naVista(x, z, 1.5));
    this.nomeColeta();
    this.hero.ghost(W.escondido);
    this.miraFx.update(dt, W.me.dead ? (this.mirando = null) : this.mirando, this.mirando && this.sobCursor(), W, p);
    if (!W.me.dead && this.ch.d.cls === "barbaro") this.cena.fervendo(this.head(p, 1.5), W.mec.n / 100, dt);
    if (!W.me.dead) for (const b of W.buffs) SKILL[b.id]?.kind === "song" ? this.cena.cancao(b.id, p, dt, b.id !== W.cancao, W.combatT > 0) : this.cena.aura(b.id, p, dt, W.guardadas());
    // monstros: o modelo só existe perto da vista
    const ex = Math.round(ex0), ez = Math.round(ez0), alem = voa ? 7 : 0;
    let novos = voa ? 1 : this.fade > 0 || !this.pronto ? 99 : 2; // jogando, poucos modelos novos por quadro: o bando que o chefe chama entra sem segurar a tela
    const seen = [...W.mobs.filter((m) => m.sim.tpl.id !== "jogador"), ...W.corpses.filter((c) => { const limite = c.pele ? COURO_S : CORPO_S, ha = !c.chao && (c.idade ?? 0) < limite + 3; if (!ha && this.views.has(c.mob.id)) this.dropView(c.mob.id); return ha; }).map((c) => c.mob)]; // o corpo afunda e some; a sacolinha fica
    for (const m of seen) {
      const d = cheb(m.x, m.z, ex, ez) - alem;
      let v = this.views.get(m.id);
      if (!v && d < 17 && novos-- > 0) this.views.set(m.id, (v = viewOf(m, this.scene)));
      if (v && d > 24) this.dropView(m.id), (v = undefined);
      if (!v) continue;
      // fora da tela não se desenha nem se anima
      const fora = d >= 18 || !this.naVista(m.pos.x, m.pos.z, m.sim.tpl.boss ? 3 : 0);
      if (fora && m.sim.state !== "dead") v.group.visible = false;
      else v.update(dt);
      if (d >= 18) v.group.visible = false;
      const alive = m.sim.state !== "dead";
      if (alive && v.group.visible) this.sinais(m, v.topY, dt);
      const f = m.sim.hp / m.sim.stats.hpMax;
      this.overlay.bar(m.id, new THREE.Vector3(m.pos.x, headAt(m.pos.z, v.topY, v.lean)[0] + 0.16, headAt(m.pos.z, v.topY, v.lean)[1]), f, alive && !m.sim.hide && !fora && !voa && d < 13, m.sim.tpl.boss || m.sim.tpl.rare || m.sim.tpl.feroz ? m.sim.tpl.name : shortName(m.sim.tpl.name), f > 0.6 ? "#3fdc4a" : f > 0.3 ? "#f0c832" : "#ff4a2e");
      this.marcas(m, alive);
    }
    // gente contra gente: o corpo do rival quem desenha é a parte social; as marcas da classe e o que pegou nele saem daqui, iguais às de um monstro
    for (const id of [...this.vultos]) if (!W.mobs.some((q) => q.id === id)) this.overlay.removeBar(id), this.vultos.delete(id);
    for (const m of W.mobs) {
      if (m.sim.tpl.id !== "jogador") continue;
      const ve = m.sim.state !== "dead" && !m.sim.hide && cheb(m.x, m.z, ex, ez) < 13;
      this.vultos.add(m.id);
      { const topo = 1.86 * HERO_SCALE; if (ve) this.sinais(m, topo, dt); this.overlay.ancora(m.id, this.v.set(m.pos.x, headAt(m.pos.z, topo)[0] + m.pos.y, headAt(m.pos.z, topo)[1]), ve), this.marcas(m, ve); }
    }
    for (const id of [...this.views.keys()]) if (!seen.some((m) => m.id === id)) this.dropView(id);
    // brilho no corpo com saque
    { const f = this.v.set(this.camera.position.x - this.pos.x, 0, this.camera.position.z - this.pos.z).normalize().clone(); this.sacos.update(dt, W.corpses, f, (x, z) => !W.map.blocked(x, z)); }
    this.salas.update(dt, this.cave?.floor ?? null, this.espelho?.masm ?? null, p.x, p.z, !this.cave && !this.casas.dentro && !this.prova);
    this.terreno.update(dt, this.cave?.floor ?? null, this.terraV(), this.agoraT, p.x, p.z, !this.cave && !this.casas.dentro && !this.prova && this.region === "vale"), this.nomesT();
    this.pedra.update(dt, p.x, p.z, !this.cave && !this.casas.dentro && !this.prova, pedraDe(this.ch.d.lar).id);
    this.pedraV.update(dt, p.x, p.z, !this.cave && !this.casas.dentro && !this.prova, "");

    this.shots.update(dt);
    this.ground.update(dt, p);
    this.golpes.update(dt);
    this.cena.update(dt);
    this.rastro();
    this.voam.update(dt);
    this.litBlade(dt);

    // marcadores
    const tg = W.target;
    this.aimSq.visible = !!tg;
    if (tg) this.aimSq.position.set(tg.pos.x, 0.13, tg.pos.z);
    const end = me.path[me.path.length - 1];
    this.goalSq.visible = !!end;
    if (end) this.goalSq.position.set(end[0], 0.13, end[1]);
    this.hover.visible = false;
    this.sobre = -1;
    if (this.ptr) {
      const { hit, tile, andar } = this.pick(this.ptr.x, this.ptr.y);
      if (hit?.kind === "ponto") this.sobre = hit.id as number;
      const cur = hit ? CURSOR[hit.kind] : this.casaSob(this.ptr.x, this.ptr.y) ? CURSOR.stairs : W.map.portal?.(...tile) ? CURSOR.stairs : (andar === this.casas.andar && W.map.blocked(...tile)) ? CURSOR.no : CURSOR.walk;
      if (cur !== this.cursor) this.canvas.style.cursor = this.cursor = cur;
      if (!hit) {
        this.hover.visible = true;
        this.hover.position.set(tile[0], 0.13 + andar * PE_DIREITO, tile[1]);
        (this.hover.material as THREE.MeshBasicMaterial).color.set(andar === this.casas.andar && W.map.blocked(...tile) ? "#ff6a5a" : "#ffffff");
      }
    }

    this.avisos.update(dt);
    { const v = W.mecBoss; this.mecFx.update(dt, v, W.me.pos as THREE.Vector3, v ? (v.m.pos as THREE.Vector3) : null, v?.d.k === "reforco" ? W.mobs.filter((q) => v.ids.includes(q.id) && q.sim.hp > 0).map((q) => q.pos as THREE.Vector3) : []); if (v && v.dur - v.t < 3.05 && CONTA.has(v.d.k)) { const n = Math.ceil(v.dur - v.t); if (n !== this.mecConta && n > 0) (this.mecConta = n), sfx.mec("conta"); } else this.mecConta = 9; }
    this.fade = Math.max(0, this.fade - dt * 2.2);
    this.cobra();
    if (vooFez === "longe") {
      const to = this.voo.destino;
      if (this.espelho) this.espelho.segura = false;
      W.moveTo(...poleiroDe(to)!.desce);
      if (to !== "vale") this.viaja(to);
      else this.setFloor(-1), this.say("O grifo deixou você em Tresvias.", "#cfc4a8");
      // se o mapa ainda vai ser montado, a chegada começa depois dele
      if (!this.viagem) this.pousa();
    } else if (vooFez === "chao") (me.facing = 0), (PINCEL.rumo = []), this.save();
    this.vfx.advanceWaves(dt);
    this.vfx.update(dt);
    this.vfx.trail.update(this.time);
    this.vfx.trail2.update(this.time);
    for (const tc of this.land.torches) {
      const f = 0.75 + 0.25 * Math.sin(this.time * 13 + tc.seed) * Math.sin(this.time * 7.3 + tc.seed * 2);
      tc.light.intensity = tc.power * f;
      const s = (tc.flame.userData.s as number | undefined) ?? 1;
      tc.flame.scale.set(s, s * (0.95 + f * 0.15), s);
    }
    for (const sp of this.land.spinners) sp.obj.rotation.z -= dt * sp.speed;

    // casas: a porta abre sozinha, o telhado some com o jogador dentro, e o nome aparece na porta
    const batente = this.casas.update(dt, me.x, me.z, p, me.path[me.path.length - 1]);
    p.y = this.casas.altura;
    if (batente) sfx.porta(batente === "abre", this.casas.ultima);
    for (const c of CASAS) {
      const d = Math.hypot(c.porta - p.x, c.z + c.D / 2 - p.z);
      if (d < 16 || voa) this.overlay.tag("casa-" + c.id, this.v.set(c.porta, 2.75, c.z + c.D / 2 + 0.4).clone(), c.nome, "#f2dca8", d < 8.5 && !this.casas.dentro && !voa, "nota-tag");
    }

    // câmera: sempre no personagem
    if (this.voo.ativo) this.camAt.lerp(this.voo.olho, 1 - Math.exp(-7 * dt));
    else this.camAt.lerp(p, 1 - Math.exp(-14 * dt));
    this.rows += ((this.voo.ativo ? THREE.MathUtils.lerp(Math.max(this.rowsT, 13), 21, this.voo.aberta) : this.rowsT) - this.rows) * (1 - Math.exp((this.voo.ativo ? -3 : -9) * dt));
    const tall = this.cssH > this.cssW ? Math.min(1.7, this.cssH / this.cssW) : 1;
    const h = this.rows * tall, d = h / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const ty = 0.7 + this.camAt.y + (this.voo.ativo ? this.voo.chao : terrainH(this.camAt.x, this.camAt.z));
    this.shake = Math.max(0, this.shake - dt * 1.7);
    const sh = this.shake * this.shake * 0.42, kx = Math.sin(this.time * 71) * sh, kz = Math.cos(this.time * 57) * sh;
    this.camera.position.set(this.camAt.x + kx, ty + Math.sin(PITCH) * d, this.camAt.z + Math.cos(PITCH) * d + kz);
    this.camera.near = d - 26;
    this.camera.far = d + 34;
    this.camera.lookAt(this.camAt.x + kx, ty, this.camAt.z + kz);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    LOOK.uTime.value = this.time;
    { // sombra de nuvem: só a céu aberto e de dia; entra e sai macia
      const h = this.clock * 24, dia = Math.max(0, Math.min(1, (h - 6.5) / 1.5, (18.5 - h) / 1.5)), quer = this.cave || this.casas.dentro ? 0 : dia;
      LOOK.uNuvem.value += (quer - LOOK.uNuvem.value) * Math.min(1, dt * 2.5);
    }
    LOOK.uCamD.value = voa ? 0 : d; // quem voa não está atrás de telhado nenhum: nada a recortar
    if (this.cave) {
      for (const fl of this.cave.flames) {
        const f = 0.75 + 0.25 * Math.sin(this.time * 13 + fl.seed) * Math.sin(this.time * 7.3 + fl.seed * 2), s = fl.mesh.userData.s as number;
        fl.mesh.scale.set(s, s * (0.95 + f * 0.15), s);
      }
      for (const g of this.cave.giros) {
        if (g.eixo === "balanca") g.obj.rotation.z = Math.sin(this.time * g.v * 2) * 0.09;
        else if (g.eixo === "sobe") g.obj.position.y = (g.y ??= g.obj.position.y) + Math.sin(this.time * g.v) * 0.24;
        else g.obj.rotation[g.eixo] += dt * g.v;
      }
      if (this.cave.agua) this.cave.agua.uniforms.uTime.value = this.time;
    } else {
      (PINCEL.ms = voa ? (this.voo.nuvem > 0.9 ? 16 : PINCEL.falta ? 5 : 2) : 6), (PINCEL.voo = voa);
      this.land.update(dt, this.camAt, this.camAt, voa ? LONGE : p);
      this.ambient.update(dt, this.time, this.foco);
    }
    this.critters.update(dt, this.foco, alem);
    this.npcs.update(dt, this.foco, (x, z) => this.naVista(x, z), this.casas, voa);
    const sx = Math.round(this.camAt.x), sz = Math.round(this.camAt.z);
    this.sun.target.position.set(sx, terrainH(sx, sz) + Math.round(this.camAt.y), sz);
    this.sun.position.copy(this.sun.target.position).add(this.cave ? CAVE_SUN : SUN_OFFSET);
    this.sun.target.updateMatrixWorld();

    // dia e noite: a luz do sol esquenta no fim da tarde; à noite só tochas, janelas e a lanterna
    // debaixo da mata fechada (Breu) a sombra vale o dia inteiro
    const night = this.cave || this.region === "vale" ? this.night : Math.max(this.night, TERRAS[this.region].breu ?? 0);
    const hr = this.clock * 24, gold = Math.max(0, 1 - Math.abs(hr - 18) / 1.8, 1 - Math.abs(hr - 6.4) / 1.4);
    this.sun.color.set("#ffe6bc").lerp(new THREE.Color("#ff9a52"), gold * 0.75);
    this.sun.intensity = this.cave ? 1.7 : 2.5;
    this.hemi.intensity = this.cave ? 1.25 : 1.55;
    if (this.cave) this.sun.color.set("#e6dcd0");
    const luz = this.region !== "vale" ? TERRAS[this.region].luz : undefined;
    if (luz) this.sun.color.lerp(new THREE.Color(luz.sol), 0.6), (this.sun.intensity *= luz.k), (this.hemi.intensity *= luz.ceu);
    const lights: [number, number, number][] = [], limpo = Math.max(0, 1 - this.voo.nuvem * 2.2); // dentro da nuvem não se vê lampião nenhum
    if ((night > 0 || this.cave) && limpo > 0.02) {
      const add = (x: number, y: number, z: number, r: number) => {
        const [a, b] = this.toScreen(x, y, z);
        if (a > -200 && b > -200 && a < this.cssW + 200 && b < this.cssH + 200 && lights.length < 24) lights.push([a / this.cssW, 1 - b / this.cssH, (r / h) * limpo]);
      };
      voa ? add(...this.voo.onde3.toArray(), 5.2) : add(p.x, p.y + 0.8, p.z, this.cave ? 5.6 : 4.6);
      if (this.cave?.floor.name === TERRENO) for (const [a, b, c, d] of this.terreno.luzes) add(this.cave.floor.ox + a, b, this.cave.floor.oz + c, d);
      if (this.cave) for (const l of [...this.cave.lights].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, 23)) if (Math.abs(l.x - p.x) < 20 && Math.abs(l.z - p.z) < 16) add(l.x, l.y, l.z, l.r * (1 + (l.seed ? Math.sin(this.time * 9 + l.seed) * 0.025 : 0)));
      if (!this.cave)
      for (const tc of this.land.torches) if (tc.power > 0 && Math.abs(tc.pos.x - ex) < 18 + alem && Math.abs(tc.pos.z - ez) < 18) add(tc.pos.x, tc.pos.y, tc.pos.z, 5.4 + Math.sin(this.time * 9 + tc.seed) * 0.15);
      if (!this.cave && this.casas.dentro) for (const l of this.casas.dentro.luzes) if (this.casas.ve(Math.round(l.p[0]), Math.round(l.p[2]), l.andar)) add(...l.p, 3.6);
      if (!this.cave) for (const [x, y, z] of this.land.lamps) if (Math.abs(x - ex) < 14 + alem && Math.abs(z - ez) < 12 + alem) add(x, y, z, 3.1);
    }
    const open = this.prova; // o pátio de prova é claro: é pra ver os monstros
    const claro = this.cave?.floor.claro ?? 0; // luz que entra pelas frestas
    this.pr.setNight(open ? 0 : this.cave ? 1 - claro * (1 - night) : night, lights, this.cssW / this.cssH, this.cave && !open ? 1 - claro : 0);
    if (open) (this.sun.intensity = 2.5), (this.hemi.intensity = 1.9);
    this.luzes.update(this.camAt, this.cave ? null : this.region === "vale" ? this.vale : this.montadas[this.region]?.g ?? null, this.vfx.soltas);
    this.nuvem.update(this.voo.nuvem, this.time, dt, this.cssW / this.cssH, this.camAt.x, this.camAt.z, night);
    if (this.pr.cinema) this.ultra(night, gold, open, dt);
    this.pr.flash = 0;
    this.pr.impact = 0;
    this.ossos?.update(this.camera);
    if (!document.hidden) this.pr.render(this.scene, this.camera);

    this.overlay.hero(p, this.ch.d.name, this.ch.d.hp / this.ch.stats.hpMax, this.ch.d.mp / this.ch.stats.mpMax, HERO_SCALE * 1.86 + this.montada.altura, this.bubble?.text ?? "", !!this.voo.ativo, this.ch.impeto, this.social.visao.guilda, this.junto(), tituloDe(this.ch.d), this.ch.d.fac || repDe(this.ch.d.rep) ? { lado: this.ch.d.fac ?? null, pat: patenteDe(this.ch.d.honra), rep: repDe(this.ch.d.rep) } : null);
    this.overlay.update(dt, this.camera, this.cssW, this.cssH);
  }
  // Ultra: diz ao cinema que horas são, onde há fogo e se há água na tela
  private halos: Hora["halos"] = [];
  private aguaT = 0;
  private aguaY: number | null = null;
  private ultra(night: number, gold: number, open: boolean, dt: number) {
    const c = this.pr.cinema!, p = this.camAt, h = this.halos;
    h.length = 0;
    const luz = (x: number, y: number, z: number, r: number, k: number, cor?: string) => void (Math.abs(x - p.x) < 20 && Math.abs(z - p.z) < 16 && h.push({ x, y: y + (this.cave ? 0 : terrainH(x, z)), z, r, k, cor }));
    if (this.cave) for (const l of this.cave.lights) l.r > 1 && luz(l.x, l.y, l.z, l.r * 0.9, Math.min(1.2, l.r / 4) * (1 + (l.seed ? Math.sin(this.time * 9 + l.seed) * 0.12 : 0)), l.fria ? "#58b4ff" : l.seed ? undefined : "#8a90b0");
    else {
      for (const t of this.land.torches) if (t.power > 0) luz(t.pos.x, t.pos.y, t.pos.z, 4.5, (0.25 + 0.95 * night) * (1 + Math.sin(this.time * 9 + t.seed) * 0.1));
      if (night > 0.05) for (const [x, y, z] of this.land.lamps) luz(x, y, z, 3, 0.7 * night, "#ffb060");
    }
    const d = (q: { x: number; z: number }) => Math.hypot(q.x - p.x, q.z - p.z);
    h.sort((a, b) => d(a) - d(b)), (h.length = Math.min(h.length, 12));
    // o mais longe da lista já está quase apagado: tocha nenhuma acende ou some de repente quando se anda
    const corte = h.length === 12 ? Math.min(19, d(h[11])) : 19;
    for (const q of h) q.k *= Math.min(1, Math.max(0, (corte - d(q)) / 5));
    if ((this.aguaT -= dt) <= 0) (this.aguaT = 0.4), (this.aguaY = this.aguaNaTela());
    c.hora = { noite: this.cave ? 0 : open ? 0 : night, ouro: this.cave ? 0 : gold * (1 - night), caverna: !!this.cave, chao: this.cave ? 0 : this.camAt.y + terrainH(p.x, p.z), t: this.time, dt, halos: h, agua: this.aguaY };
    c.prepara(p);
    const o = c.hora.ouro, mi = (a: number[], b: number[], k: number) => a.map((q, i) => q + (b[i] - q) * k) as [number, number, number];
    this.pr.tom(mi(mi([0.95, 0.99, 1.06], [0.98, 0.93, 1.1], o), [0.9, 0.97, 1.12], c.hora.noite), mi(mi([1.04, 1.01, 0.95], [1.1, 0.99, 0.84], o), [0.98, 1.0, 1.04], c.hora.noite));
  }
  private aguaNaTela(): number | null {
    const p = this.camAt;
    if (this.cave) return this.cave.agua ? 0.09 : null;
    const y = this.region === "vale" ? -0.02 : this.region === "brejo" ? F.NIVEL : null;
    if (y === null) return null;
    const tem = this.region === "vale" ? (x: number, z: number) => waterAt(x, z).inside > 0 : (x: number, z: number) => F.agua(x, z) > 0;
    for (let a = -18; a <= 18; a += 3) for (let b = -14; b <= 12; b += 3) if (tem(p.x + a, p.z + b)) return y;
    return null;
  }
  private get night() {
    const h = this.clock * 24;
    return h < 12 ? 1 - THREE.MathUtils.smoothstep(h, 5, 7.2) : THREE.MathUtils.smoothstep(h, 18.2, 20.6);
  }

  // ------------------------------------------------------------------ interface
  selectMob(id: number) {
    this.world.attack(this.world.mobs.find((m) => m.id === id) ?? null);
  }
  // ---- social: a janela pede, a Central decide
  pedeSocial(p: Pedido) {
    this.social.pede(p);
  }
  // vai até a pessoa e então faz: trocar e comprar pedem estar perto
  pertoDe(id: string, faz: () => void) {
    const f = this.social.C.contas.get(id)?.f, me = this.world.me;
    if (!f) return;
    if (cheb(f.x, f.z, me.x, me.z) <= 3) return faz();
    this.world.walkTo(f.x, f.z, 2, faz);
  }
  ensaia(liga: boolean) {
    liga ? this.social.liga(PROVA_AT) : this.social.desliga();
    this.version++;
  }
  // quem mora em cada lugar e as Pedras de Retorno: os mapas tiram daqui quem vende, forja, guarda e leva
  private rol: { id: string; nome: string; papel: string; x: number; z: number }[] | null = null;
  get moradores() { return (this.rol ??= this.npcs.spots().map((n) => ({ id: n.id, nome: n.name, papel: n.role, x: Math.round(n.x), z: Math.round(n.z) }))); }
  // ---- montarias: chamar ou descer, comprar e escolher
  montaria() {
    if (this.voo.ativo || this.viagem) return;
    this.world.monta();
  }
  // quem vende montaria e está aqui do lado: a compra depende dele, e não da caixa de conversa estar aberta
  private tratador(): string | null {
    if (this.cave || this.casas.dentro) return null;
    const p = this.world.me; let q: string | null = null, d = 6.5;
    for (const n of this.npcs.spots()) { const k = Math.max(Math.abs(n.x - p.x), Math.abs(n.z - p.z)); if (k < d && vendeMontaria(n.id)) (d = k), (q = n.id); }
    return q;
  }
  compraMontaria(id: string) {
    const m = montariaDe(id), d = this.ch.d, npc = this.tratador();
    if (!m || d.montarias?.includes(id)) return;
    if (!npc) return this.warn("Chegue mais perto de quem vende.");
    this.age("compraMontaria", [npc, id], (r) => {
      if (!r.ok) return void (r.reason && this.warn(r.reason));
      this.say(`${m.nome} é seu. Aperte R pra chamar.`, "#ffd84a");
      vinheta("aceita");
      this.save();
    });
  }
  // fantasia: só muda o que se vê. `vesteFantasia(null)` volta a mostrar o equipamento
  vesteFantasia(id: string | null) { this.age("fantasia", [id], (r) => { if (r.ok) this.applyLook(), sfx.veste(false); }); }
  pegaPresente(id: string, veste: boolean) { this.age("presente", [id], (r) => { if (r.ok) veste && this.vesteFantasia(id); }); }
  escolheMontaria(id: string) {
    this.age("usaMontaria", [id], (r) => r.ok && setTimeout(() => !this.world.montado && this.montaria(), 250)); // escolheu, já vem
  }
  toggleFollow() {
    this.world.follow = !this.world.follow;
  }
  walk(x: number, z: number) {
    this.vaiPara(x, z, 0);
  }
  private spotHud(): Hud["spot"] {
    if (this.espelho) return this.espelho.spot as Hud["spot"];
    const s = this.prova ? null : this.world.spotAt(this.world.me.x, this.world.me.z);
    return s && { name: s.name, lv: s.zone.levels, renda: RENDA[s.renda].nome, dica: s.dica, kills: s.due ? LIDER_A_CADA : s.kills, need: LIDER_A_CADA, lider: s.lider, vivo: !!s.boss };
  }
  getHud(): Hud {
    const c = this.ch, d = c.d, W = this.world, me = W.me;
    const near = W.mobs.filter((m) => !m.sim.hide && m.sim.state !== "dead" && cheb(m.x, m.z, me.x, me.z) <= 9);
    const hr = this.clock * 24;
    return {
      name: d.name, cls: nomeClasse(d.cls, d.ap), classe: d.cls, level: d.level, xp: d.xp, xpNeed: c.xpNeed, hp: Math.ceil(d.hp), hpMax: c.stats.hpMax, mp: Math.floor(d.mp), mpMax: c.stats.mpMax, gold: d.gold, points: d.points,
      x: this.pos.x, z: this.pos.z, facing: this.hero.facing, area: this.area, ping: this.linha ? Math.round(this.linha.l.ping) : null, fps: graficos.fps ? Math.round(this.medidor.fps) : 0, clock: `${String(Math.floor(hr)).padStart(2, "0")}:${String(Math.floor((hr % 1) * 6) * 10).padStart(2, "0")}`, night: this.night, combat: W.combatT > 0, follow: W.follow, manso: W.manso, dead: this.dead && { ...this.dead, reviver: this.prova ? -1 : W.reviverEm() },
      sp: d.sp,
      pedra: this.cave || this.casas.dentro || this.voo.ativo ? null : pedraPerto(me.x, me.z)?.id ?? null,
      golpe: { cd: me.atk, max: Math.max(W.golpeM || c.arm.time, me.atk) },
      bar: d.bar.map((ref) => {
        if (!ref) return null;
        const id = ref.slice(2);
        if (ref[0] === "i") return { ref, kind: "i", id, name: tpl(id).name, mp: 0, ...this.recarga(id), n: c.count(id) };
        const s = SKILL[id], own = W.cds[id] ?? 0;
        return { ref, kind: "s", id, name: s.name, mp: skillMp(s, Math.max(1, c.skillLv(id))), cd: W.wait(id), max: own > W.gcd ? skillCd(s, c.skillLv(id)) : GCD, n: c.skillLv(id) };
      }),
      mec: W.mec.hud(),
      cast: W.montando ? { id: "montar", name: W.montando.m.nome, k: W.montando.t / TEMPO_MONTAR } : !W.chan || firma(SKILL[W.chan.id]) ? null : { id: W.chan.id, name: W.chan.ponto ? OFICIOS[W.chan.ponto.of].verbo : SKILL[W.chan.id].name, k: W.chan.max ? W.chan.t / W.chan.max : -1 },
      buffs: [...W.buffs.map((b) => ({ id: b.id, name: b.name, left: b.t, max: b.max, n: b.id === "laminas-inquietas" ? W.guardadas() : DOM[b.id] ? b.n : undefined })), ...W.apoios.l.filter((r) => !W.buff(r.id)).map((r) => ({ id: r.id, name: SKILL[r.id].name, left: r.t, max: r.max, de: r.de }))],
      ills: ills(W),
      mesa: [d.comida, d.petisco, W.ton && { id: W.ton.tpl ?? `tonico-${W.ton.id}`, t: W.ton.t }].flatMap((q) => (q ? [{ ...q }] : [])),
      battle: near.sort((a, b) => cheb(a.x, a.z, me.x, me.z) - cheb(b.x, b.z, me.x, me.z) || a.id - b.id).slice(0, 8).map((m) => ({ id: m.id, kind: faceOf(m.sim.tpl), name: m.sim.tpl.name, level: m.sim.level, frac: m.sim.hp / m.sim.stats.hpMax, target: W.target === m, d: cheb(m.x, m.z, me.x, me.z) })),
      grupo: this.social.companheiros(this.cave ? floorAt(me.x, me.z) : null, this.region),
      dots: [...W.jaz.pontos.filter((q) => cheb(q.x, q.z, me.x, me.z) < 42).map((q) => ({ x: q.x, z: q.z, k: q.of })), ...W.mobs.filter((m: Mob) => !m.sim.hide && cheb(m.x, m.z, me.x, me.z) < 42).map((m) => ({ x: m.pos.x, z: m.pos.z, k: (m.angry ? "angry" : "mob") as "mob" })), ...this.npcs.spots().map((n) => {
        const q = this.questState(n.id);
        return { x: n.x, z: n.z, dia: this.doDia(n.id), k: (q === "offer" || q === "ready" ? q : "npc") as "npc" };
      }), ...this.social.outros.map((o) => ({ x: o.x, z: o.z, k: (o.grupo ? "grupo" : "outro") as "grupo" }))],
      target: W.target && { id: W.target.id, kind: faceOf(W.target.sim.tpl), name: W.target.sim.tpl.name, level: W.target.sim.level, hp: Math.max(0, Math.ceil(W.target.sim.hp)), hpMax: W.target.sim.stats.hpMax, boss: !!W.target.sim.tpl.boss, rare: !!W.target.sim.tpl.rare, how: W.target.sim.tpl.how ?? "", brechas: this.noAlvo(W.target), elem: W.target.elem ?? null, males: malesDe(W.target), em: this.batendo(W.target) },
      toasts: [...this.toasts],
      duelo: this.duelo, arena: this.espelho?.arena ? { ...this.espelho.arena, resta: Math.max(0, this.espelho.arena.ate - W.time) } : null,
      lista: this.lista && { x: this.lista.x, y: this.lista.y, itens: this.lista.l.map(({ of, icone, nome, sub }) => ({ of, icone, nome, sub })) },
      perto: this.toque ? ((l) => l[0] ? { of: l[0].of, icone: l[0].icone, nome: l.length > 1 ? "Escolher" : l[0].nome, sub: l[0].sub, n: l.length } : null)(this.aoAlcance()) : null,
      corpse: this.corpse && this.sacola(this.corpse),
      talk: this.talk && { ...this.talk },
      quests: QUESTS.filter((q) => d.quests![q.id] && !(q.dia && d.quests![q.id].done)).map((q) => {
        const s = d.quests![q.id], giverId = donoDe(q), g = this.npcs.spots().find((n) => n.id === giverId);
        return { num: 0, id: q.id, title: q.title, name: q.faz ? q.faz.txt : q.partes ? "Chefes" : alvoDe(q), ...this.ondeDa(q, s, g), alvos: q.partes?.map((p) => ({ nome: MONSTERS[p.monster].name, ok: s.done || !!s.por?.includes(p.monster) })), n: s.n, need: q.n, ready: !s.done && s.n >= q.n, done: s.done, dia: !!q.dia, nv: q.nv, giverId, giver: g?.name ?? "", gx: g?.x ?? 0, gz: g?.z ?? 0, gmapa: g ? mapaDe(g.z) : null };
      }).map((q, _i, l) => (q.done ? q : { ...q, num: l.filter((o) => !o.done).indexOf(q) + 1, areas: q.ready ? {} : q.areas })),
      log: this.log.slice(-60),
      luta: this.luta(),
      anuncio: performance.now() - this.anuncio.de < ANUNCIO * 1000 ? { text: this.anuncio.text, k: (performance.now() - this.anuncio.de) / 1000 } : null,
      emote: this.emote.t < 4 ? { text: this.emote.text, k: this.emote.t } : null,
      banner: this.banner.t < BANNER[this.banner.tom ?? ""] ? { text: this.banner.text, sub: this.banner.sub, k: this.banner.t, tom: this.banner.tom, regra: this.banner.regra } : null,
      regra: this.prova || this.cave ? null : regraAqui(W.me.x, W.me.z),
      paz: !this.prova && !this.cave && REGRA_MAPA[this.region] !== "seguro",
      faccao: { lado: d.fac ?? null, honra: Math.round(d.honra ?? 0), rep: Math.round(d.rep ?? 0), chama: !this.prova && !this.semGuerra && d.level >= NV_FACCAO && !d.fac, prot: Math.ceil(W.protT), briga: Math.ceil(W.pvpT) },
      warn: this.warnT > 0 ? this.warnText : "",
      version: this.version,
      fade: this.fade,
      mapa: this.onde,
      vila: this.vila?.botao ?? null,
      viagem: this.viagem ? NOME_MAPA[this.viagem.to] : null,
      social: this.social.visao, espera: this.social.espera, alvoJog: this.social.alvo, ensaio: this.social.ensaio.ativo, prova: this.prova,
      conquistas: d.livre ? 0 : CONQUISTAS.reduce((n, c) => n + (!pegou(d, c) && cumpriu(d, c) ? 1 : 0), 0),
      montaria: { tem: d.montarias ?? [], usa: d.montaria ?? null, montado: W.montado?.id ?? null, vende: !!this.tratador() },
      voando: this.voo.ativo,
      nota: this.nota,
      spot: this.spotHud(),
    };
  }
}

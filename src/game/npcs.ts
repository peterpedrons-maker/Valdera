import { funcaoDe } from "../sim/data/onde";
import { MEIO } from "../sim/data/faixas";
import { ILHAS } from "../sim/data/ilhas";
import { MERCADO } from "../sim/data/mercado";
import { mapaDe } from "../sim/data/passagens";
import * as THREE from "three";
import { SURF, TRI } from "./surface";
import { LEAN, facing4, headAt, turnTo } from "./stance";
import { Animator, compileClip, type Clip, type ClipDef, type PoseDef } from "./anim";
import { Articulation, HERO_SPRINGS } from "./articulation";
import { CLIPS } from "./clips";
import { GAIT } from "./gait";
import { faceLook, type Appearance, type Equipment } from "./gear";
import { animeMaterial } from "./materials";
import { HERO_SCALE, stocky } from "./hero";
import { EMPTY_PARTS, Rig, type WeaponId } from "./rig";
import { esculpir } from "./escultor";
import type { Overlay } from "./overlay";
import { CAMP, FARM, LANDMARKS, PIER, STONES, roadX, CIDADE_Z } from "../sim/data/vale";
import { type Andar, casaEm, type Casa, PE_DIREITO } from "../sim/data/casas";
import type { Casas } from "./casas";
import { EZ } from "../sim/data/estrada";
import { BZ } from "../sim/data/baixada";
import { AZ } from "../sim/data/altamonte";
import { KZ } from "../sim/data/garganta";
import { NZ } from "../sim/data/passo";
import { SZ } from "../sim/data/salinas";
import { HZ } from "../sim/data/floresta";
import { GZ } from "../sim/data/ferrovale";
import type { MonsterSim } from "../sim/monsterAI";
import { CreatureView } from "./creature";
import { FZ } from "../sim/data/brejo";
import { DZ } from "../sim/data/breu";
import { MZ } from "../sim/data/morro";

// Gente do vale (por enquanto só presença: conversam sozinhos, passeiam e trabalham). Usam o mesmo
// corpo e roupas do personagem do jogador. O corpo de cada um só é montado quando o jogador chega
// perto, um por vez, pra não travar o começo do jogo.

const P = (...p: PoseDef[]): PoseDef => Object.assign({}, ...p);
const REST: PoseDef = {
  h: -0.01, hips: [0, 4, 0], spine: [1, -2, 0], chest: [0, -2, 0], head: [2, 0, 0], clavicleL: [0, 0, -7], clavicleR: [0, 0, 7],
  upperArmL: [4, 0, 11], foreArmL: [-16, 0, 0], upperArmR: [2, 0, -11], foreArmR: [-20, 0, 0],
  thighL: [-3, 0, 5], shinL: [4, 0, 0], thighR: [2, 0, -5], shinR: [3, 0, 0],
};
const def = (name: string, d: ClipDef) => compileClip("npc-" + name, d);
const N: Record<string, Clip> = {
  idle: def("idle", { dur: 5, loop: true, keys: [{ t: 0, p: REST }, { t: 1.4, p: P(REST, { head: [2, 22, 0], chest: [2, 2, 0], h: -0.015 }) }, { t: 2.6, p: P(REST, { head: [4, 18, 0], hips: [0, -4, 0] }) }, { t: 3.6, p: P(REST, { head: [0, -20, 0], hips: [0, -5, 0], thighL: [2, 0, 5], thighR: [-4, 0, -5] }) }, { t: 5, p: REST }] }),
  talk: def("talk", { dur: 4.2, loop: true, keys: [
    { t: 0, p: REST },
    { t: 0.5, p: P(REST, { upperArmR: [-38, 0, -16], foreArmR: [-78, 20, 0], handR: [-20, 0, 0], head: [-3, 6, 0], chest: [3, 4, 0] }) },
    { t: 1.0, p: P(REST, { upperArmR: [-30, 0, -26], foreArmR: [-62, 40, 0], handR: [-30, 0, 0], head: [4, -6, 0] }) },
    { t: 1.6, p: P(REST, { upperArmR: [-40, 0, -14], foreArmR: [-84, 10, 0], upperArmL: [-34, 0, 18], foreArmL: [-70, -20, 0], head: [-2, 4, 0], chest: [4, 0, 0] }) },
    { t: 2.3, p: P(REST, { upperArmR: [-24, 0, -32], foreArmR: [-56, 40, 0], upperArmL: [-24, 0, 32], foreArmL: [-56, -40, 0], head: [-6, 0, 6] }) },
    { t: 3.0, p: P(REST, { head: [6, 0, 0] }) }, { t: 3.4, p: P(REST, { head: [-2, 0, 0] }) }, { t: 4.2, p: REST }] }),
  sell: def("sell", { dur: 5, loop: true, keys: [
    { t: 0, p: P(REST, { upperArmL: [-34, 0, 14], foreArmL: [-48, 0, 0], upperArmR: [-34, 0, -14], foreArmR: [-48, 0, 0], chest: [10, 0, 0] }) },
    { t: 1.2, p: P(REST, { upperArmL: [-34, 0, 14], foreArmL: [-48, 0, 0], upperArmR: [-120, 0, -30], foreArmR: [-50, 0, 0], handR: [0, 0, 20], chest: [-2, -8, 0], head: [-6, -14, 0] }) },
    { t: 1.6, p: P(REST, { upperArmL: [-34, 0, 14], foreArmL: [-48, 0, 0], upperArmR: [-128, 0, -18], foreArmR: [-40, 0, 0], handR: [0, 0, -20], chest: [-2, -8, 0], head: [-6, -14, 0] }) },
    { t: 2.0, p: P(REST, { upperArmL: [-34, 0, 14], foreArmL: [-48, 0, 0], upperArmR: [-120, 0, -30], foreArmR: [-50, 0, 0], handR: [0, 0, 20], chest: [-2, -8, 0], head: [-6, 10, 0] }) },
    { t: 3.2, p: P(REST, { upperArmL: [-46, 10, 10], foreArmL: [-40, 0, 0], upperArmR: [-40, -10, -10], foreArmR: [-46, 0, 0], chest: [16, 12, 0], head: [10, 8, 0] }) },
    { t: 5, p: P(REST, { upperArmL: [-34, 0, 14], foreArmL: [-48, 0, 0], upperArmR: [-34, 0, -14], foreArmR: [-48, 0, 0], chest: [10, 0, 0] }) }] }),
  guard: def("guard", { dur: 6, loop: true, keys: [
    { t: 0, p: P(REST, { hips: [0, 0, 0], chest: [-3, 0, 0], upperArmR: [-6, 0, -30], foreArmR: [-78, 0, 0], handR: [-24, 0, -14], upperArmL: [-16, 10, 16], foreArmL: [-72, 0, 0] }) },
    { t: 2, p: P(REST, { hips: [0, 0, 0], chest: [-3, 0, 0], head: [0, 26, 0], upperArmR: [-6, 0, -30], foreArmR: [-80, 0, 0], handR: [-22, 0, -14], upperArmL: [-16, 10, 16], foreArmL: [-72, 0, 0] }) },
    { t: 4.2, p: P(REST, { hips: [0, 0, 0], chest: [-2, 0, 0], head: [0, -24, 0], upperArmR: [-6, 0, -30], foreArmR: [-78, 0, 0], handR: [-24, 0, -14], upperArmL: [-16, 10, 16], foreArmL: [-72, 0, 0] }) },
    { t: 6, p: P(REST, { hips: [0, 0, 0], chest: [-3, 0, 0], upperArmR: [-6, 0, -30], foreArmR: [-78, 0, 0], handR: [-24, 0, -14], upperArmL: [-16, 10, 16], foreArmL: [-72, 0, 0] }) }] }),
  walk: GAIT.walk,
  statue: def("statue", { dur: 1, loop: true, keys: [{ t: 0, p: P(REST, { hips: [0, 0, 0], chest: [-6, 0, 0], head: [-6, 0, 0], upperArmR: [-168, 0, -14], foreArmR: [-12, 0, 0], handR: [66, 0, 0], upperArmL: [-14, 10, 22], foreArmL: [-66, 0, 0], thighL: [-18, 0, 8], shinL: [18, 0, 0], thighR: [10, 0, -8], shinR: [6, 0, 0] }) }] }),
};

export const LOD = 1.75; // figurante: escultura mais grossa que a do jogador (monta ~3× mais rápido)

interface NpcDef {
  id: string;
  name: string;
  role: string;
  app: Appearance;
  eq: Equipment;
  weapon?: [WeaponId, number, number | null];
  x: number;
  z: number;
  face: number;
  clip: Clip;
  scale?: number;
  path?: [number, number][]; // passeia entre os pontos
  speed?: number;
  say?: string[];
  y?: number;
  andar?: Andar; // andar de cima da casa
  corpo?: string; // não é gente: corpo de criatura (game/bichos)
  novo?: true; // já escrito nas medidas novas (sim/data/ilhas.ts)
}

const A = (o: Partial<Appearance>): Appearance => ({ female: false, skin: "#eab48e", hair: "swept", hair1: "#5a3a24", hair2: "#8a5e3c", beard: "none", shirt: "#d8ccb0", pants: "#4a4458", ...o });
const GUARD = A({ beard: "short" });
const GUARD_EQ: Equipment = { head: "elmo-cavaleiro", chest: "couraca-cavaleiro", shoulders: "ombreiras-aco", hands: "manoplas-aco", legs: "grevas-aco", feet: "botas-aco" };
const MAN = A({ beard: "short", shirt: "#4a7a5a", pants: "#4a3a2a" });
const WOMAN = A({ female: true, hair: "braid", hair1: "#7a3a1e", hair2: "#c06a3a", shirt: "#b8485a", pants: "#4a3448", skin: "#f4c4a0" });
const KID = A({ hair: "wild", hair1: "#b8642a", hair2: "#f0a050", shirt: "#4a7ac0", pants: "#6a4a30", skin: "#f8cca8" });

const walkRoad = (z0: number, z1: number, off: number): [number, number][] => {
  const out: [number, number][] = [];
  const n = Math.ceil(Math.abs(z1 - z0) / 5);
  for (let i = 0; i <= n; i++) {
    const z = z0 + ((z1 - z0) * i) / n;
    out.push([roadX(z) + off, z]);
  }
  return out;
};

const T = CIDADE_Z; // a gente de Tresvias está em medidas da cidade
export const NPCS: NpcDef[] = [
  { id: "kaelen", name: "Kaelen", role: "Aventureiro", app: A({ hair1: "#c9a05a", hair2: "#ecd49a", beard: "short" }), eq: { chest: "couraca-sagrada", shoulders: "ombreiras-sagradas", hands: "manoplas-aco", legs: "perneiras-sagradas", feet: "botas-aco", back: "capa-sagrada" }, weapon: ["sword", 1, 1], x: 5, z: 146 + T, face: -1.2, clip: N.guard, say: ["Alguém pra caçar lobo?", "Junta mais um e a gente vai nos ursos."] },
  { id: "morwen", name: "Morwen", role: "Aventureira", app: A({ female: true, hair: "braid", hair1: "#8a2f1e", hair2: "#d8703a", skin: "#f4c4a0" }), eq: { chest: "robe-arcano", hands: "luvas-seda", feet: "sapatos-arcanos" }, weapon: ["staff", 1, null], x: -26, z: 136 + T, face: 0, andar: 1, clip: CLIPS.stIdle, say: ["Preciso de mana. Muita mana.", "Quem morreu no bosque dos ursos levanta a mão."] },
  { id: "g1", name: "Guarda Henrique", role: "Guarda de Tresvias", app: GUARD, eq: GUARD_EQ, weapon: ["sword", 1, 1], x: 3, z: 149 + T, face: -0.5, clip: N.guard, say: ["Portão fechado por ordem da guarda. Volte mais tarde.", "Cuidado com os lobos da Campina."] },
  { id: "g2", name: "Guarda Osvaldo", role: "Guarda de Tresvias", app: GUARD, eq: GUARD_EQ, weapon: ["sword", 1, 1], x: -3, z: 149 + T, face: 0.5, clip: N.guard, say: ["Ninguém entra sem ordem da Coroa.", "A Estrada Velha está cheia de bandido."] },
  { id: "berta", name: "Berta", role: "Boticária", app: WOMAN, eq: { chest: "vestido", head: "lenco-cabeca", feet: "botas-couro" }, x: -20, z: 148 + T, face: 0, clip: N.sell, say: ["Vermelha pra ferida, azul pra cabeça. Não troque.", "Leva dez. Depois da ponte você agradece."] },
  { id: "tobias", name: "Tobias", role: "Padeiro", app: A({ beard: "big", hair1: "#6a4a2a", hair2: "#a87a4a", shirt: "#c9b48c", pants: "#6a5238" }), eq: { chest: "tunica", head: "touca-padeiro", shoulders: "avental", feet: "botas-couro" }, x: -36, z: 148 + T, face: 0, clip: N.sell, say: ["Pão quente! O trigo é do nosso vale!"] },
  { id: "nilo", name: "Nilo", role: "Armeiro e ferramenteiro", app: A({ beard: "short", hair1: "#2a2228", hair2: "#4a4048", skin: "#a86c48", shirt: "#6a4a8a" }), eq: { chest: "tunica", shoulders: "avental-couro", feet: "botas-couro", hands: "bracadeiras-couro" }, x: 22, z: 148 + T, face: 0, clip: N.sell, say: ["Aço bom não é barato. Barato é o caixão.", "Traga pedra de refino e eu deixo essa lâmina tinindo."] },
  { id: "iolanda", name: "Iolanda", role: "Joalheira", app: A({ female: true, hair: "braid", hair1: "#1e1a1c", hair2: "#4a3a40", skin: "#8a5638", shirt: "#7a3a78", pants: "#4a3448" }), eq: { chest: "vestido", feet: "botas-couro" }, x: 41, z: 135 + T, face: 0, clip: N.sell, say: ["Anel do Combatente, feito em Tresvias!", "Os melhores estão no fundo das cavernas. Eu só faço o começo."] },
  { id: "vasco", name: "Vasco", role: "Gravador", app: A({ beard: "long", hair: "none", hair1: "#c8c0b8", hair2: "#f0ece4", shirt: "#4a5a78", pants: "#3a3a4a" }), eq: { chest: "tunica", shoulders: "avental", feet: "botas-couro" }, x: 16, z: 119 + T, face: 0, clip: N.sell, say: ["Uma runa mal gravada é só um risco.", "Mais essência, menos azar."] },
  { id: "olivia", name: "Olívia", role: "Guarda do armazém", app: A({ female: true, hair: "swept", hair1: "#a8582a", hair2: "#e09a5a", skin: "#f0c4a0", shirt: "#6a7a4a", pants: "#5a4a3a" }), eq: { chest: "gibao-couro", hands: "bracadeiras-couro", feet: "botas-couro" }, x: 24, z: 135 + T, face: 0, clip: N.idle, say: ["Tudo anotado, tudo no lugar."] },
  { id: "bras", name: "Brás", role: "Ferreiro de reforço", app: A({ beard: "big", hair: "calvo", hair1: "#4a3428", hair2: "#7a5a44", skin: "#b0744e", shirt: "#7a3a2a", pants: "#3a3230" }), eq: { chest: "tunica", shoulders: "avental-couro", feet: "botas-couro", hands: "bracadeiras-couro" }, x: 14.9, z: 138.3 + T, face: 0, clip: N.sell, say: ["Quem para no cinco dorme bem. Quem passa do dez não dorme.", "Olha como acende! Olha!", "Bênção não é enfeite, é seguro."] },
  { id: "valeria", name: "Valéria", role: "Leiloeira", app: A({ female: true, hair: "swept", hair1: "#2a1e1a", hair2: "#5a4238", skin: "#d8a07a", shirt: "#7a2f4a", pants: "#3a3040" }), eq: { chest: "vestido", hands: "luvas-seda", feet: "botas-couro" }, x: -15, z: 137.7 + T, face: 0, clip: N.sell, say: ["Quem dá mais? Ninguém: o preço é o da placa.", "Vendido! O dono nem está na cidade.", "Chegou coisa nova hoje. Sempre chega."] },
  { id: "lia", name: "Lia", role: "Moradora", app: { ...WOMAN, hair1: "#4a2c1c", hair2: "#8a5a36", shirt: "#3f86a0" }, eq: { chest: "vestido", feet: "botas-couro" }, x: 1, z: 150 + T, face: 0, clip: N.idle, path: [...walkRoad(156 + T, 126 + T, 1.4), ...walkRoad(126 + T, 156 + T, 1.4)], speed: 1.35, say: ["Bom dia! Vai pro sítio também?"] },
  { id: "davi", name: "Davi", role: "Viajante", app: MAN, eq: { chest: "tunica", feet: "botas-couro", back: "capa-viagem", head: "gorro-couro" }, x: -31, z: 138 + T, face: -1.57, clip: CLIPS.sit, y: 0.42, say: ["No sul a cerveja é pior e a estrada é igual."] },
  { id: "rui", name: "Rui", role: "Carroceiro", app: A({ beard: "big", hair: "wild", hair1: "#3a2a22", hair2: "#6a4a38", shirt: "#c08a3a", pants: "#4a4a5a" }), eq: { chest: "tunica", feet: "botas-couro" }, x: -1.9, z: 143.1 + T, face: -1.85, clip: N.talk, say: ["…e aí a carroça tombou lá no norte, perto das Pedras Antigas.", "Dizem que as runas acendem sozinhas."] },
  { id: "pip", name: "Pip", role: "Criança", app: KID, eq: { chest: "tunica" }, x: 5, z: 146 + T, face: 0, clip: N.idle, scale: 0.66, path: [[5, 146 + T], [2, 151 + T], [-4, 152 + T], [-3, 147 + T], [-2, 142 + T], [4, 141 + T]], speed: 3.4, say: ["Você não me pega!"] },
  { id: "dalva", name: "Dalva", role: "Feirante", app: A({ female: true, hair: "braid", hair1: "#3a2a20", hair2: "#6a4c38", skin: "#b87a54", shirt: "#c87a34", pants: "#5a4030" }), eq: { chest: "vestido", head: "chapeu-palha", feet: "botas-couro" }, x: -7, z: 149 + T, face: 0.9, clip: N.sell, say: ["Maçã fresquinha! Colhida hoje no sítio!", "Leva uma abóbora, freguês?"] },
  { id: "gaspar", name: "Gaspar", role: "Mascate", app: A({ beard: "short", hair: "wild", hair1: "#6a3a20", hair2: "#a8683a", skin: "#d8a07a", shirt: "#3e7a5a", pants: "#4a3a48" }), eq: { chest: "tunica", head: "gorro-couro", feet: "botas-couro", back: "capa-viagem" }, x: 8, z: 150 + T, face: -0.8, clip: N.sell, say: ["Pano do sul! Não desbota nem na chuva!", "Esse azul é o mesmo da guarda. Só não conte pra eles."] },
  { id: "zilda", name: "Zilda", role: "Taberneira", app: A({ female: true, hair: "swept", hair1: "#8a3a20", hair2: "#c8683a", skin: "#f0c0a0", shirt: "#7a4a34", pants: "#4a3a30" }), eq: { chest: "vestido", shoulders: "avental", feet: "botas-couro" }, x: -29, z: 133 + T, face: 0, clip: N.sell, say: ["Limpa a bota antes de entrar!", "Hoje tem ensopado. Ontem também tinha."] },
  { id: "celeste", name: "Irmã Celeste", role: "Zeladora da capela", app: A({ female: true, hair: "short", hair1: "#8a7040", hair2: "#c0a468", skin: "#dca888", shirt: "#4a5a86", pants: "#5a5448" }), eq: { chest: "vestido", head: "lenco-cabeca", feet: "botas-couro" }, x: 34, z: 120 + T, face: 0, clip: N.idle, say: ["A porta não tem tranca. Nunca teve.", "Quem cai lá fora, acorda. O Sol devolve."] },
  { id: "ercilia", name: "Vó Ercília", role: "Avó da Lia e do Pip", app: A({ female: true, hair: "braid", hair1: "#b8b4b0", hair2: "#ece8e4", skin: "#e8bc9c", shirt: "#6a5a7a", pants: "#4a4450" }), eq: { chest: "vestido", feet: "botas-couro" }, x: -42, z: 137 + T, face: 0, clip: CLIPS.sit, y: 0.42, say: ["Fecha a porta que sai o calor.", "O Pip passou por aqui? Aquele menino não para."] },
  { id: "quirino", name: "Sargento Quirino", role: "Guarda de Tresvias", app: A({ beard: "big", hair: "calvo", hair1: "#7a6a5a", hair2: "#a89a88", skin: "#d09a74" }), eq: { ...GUARD_EQ, head: undefined }, weapon: ["sword", 1, null], x: 38, z: 148 + T, face: 0, clip: N.idle, say: ["Seis beliches, dois guardas. Faça a conta.", "O mapa é velho. Os bandidos também."] },
  { id: "anselmo", name: "Anselmo", role: "Moleiro", app: A({ beard: "long", hair1: "#d8d4cc", hair2: "#fbf8f0", shirt: "#b8a27a", pants: "#7a5a3a" }), eq: { chest: "tunica", head: "chapeu-palha", feet: "botas-couro" }, x: FARM.x + 1.6, z: FARM.z + 8.2, face: 0.4, clip: N.talk, path: [[FARM.x + 1.6, FARM.z + 8.2], [FARM.x + 8, FARM.z + 5.4], [FARM.x + 12, FARM.z + 1.2], [FARM.x + 8, FARM.z + 5.4]], speed: 1.1, say: ["Esses javalis estão acabando com o meu trigal!", "O moinho não para. Farinha não se faz sozinha."] },
  { id: "ivo", name: "Ivo", role: "Caçador", app: A({ beard: "short", hair1: "#4a2e1c", hair2: "#7a5236", shirt: "#5a6a42", pants: "#4a3a2a" }), eq: { head: "capuz-cacador", chest: "gibao-couro", hands: "bracadeiras-couro", legs: "calca-couro", feet: "botas-couro" }, x: CAMP.x + 1.5, z: CAMP.z + 1.7, face: -2.4, clip: CLIPS.sit, say: ["Senta aí. O ensopado é de javali.", "A alcateia dorme numa toca, lá no nordeste."] },
  { id: "tereza", name: "Tereza", role: "Pescadora", app: A({ female: true, hair: "braid", hair1: "#2a2020", hair2: "#4a3a38", skin: "#c08058", shirt: "#5a8aa8", pants: "#5a4a3a" }), eq: { chest: "vestido", feet: "botas-couro", head: "chapeu-palha" }, x: PIER.x + PIER.fx * (PIER.len - 0.5), z: PIER.z + PIER.fz * (PIER.len - 0.5), face: PIER.ry, clip: CLIPS.sit, y: 0.06, say: ["Shhh… vai espantar os peixes."] },
  { id: "selene", name: "Selene", role: "Erudita", app: A({ female: true, hair: "braid", hair1: "#c8c8d8", hair2: "#ffffff", skin: "#f0c8b0" }), eq: { chest: "robe-arcano", shoulders: "gola-arcana", feet: "sapatos-arcanos", hands: "luvas-seda" }, weapon: ["staff", 1, null], x: STONES.x + 2.6, z: STONES.z + 3.2, face: Math.PI + 0.6, clip: CLIPS.stIdle ?? N.idle, say: ["As runas respondem à Pedra-Mãe. Consegue ouvir?", "Não toque nas lascas. Morvan tocou."] },
  { id: "isaura", name: "Isaura", role: "Mestra dos grifos", app: A({ female: true, hair: "braid", hair1: "#5a3a24", hair2: "#9a6a40", skin: "#c88a60", shirt: "#8a2f3a", pants: "#4a3a34" }), eq: { chest: "gibao-couro", hands: "manoplas-aco", legs: "calca-couro", feet: "botas-couro", back: "capa-viagem" }, x: 12, z: 138 + T, face: 0, clip: N.idle, say: ["Não encoste na asa. Na testa ele gosta.", "Peixe de manhã, vento o dia inteiro."] },
  // ---- Recanto das Ervas, vilarejo do Vale
  { id: "benta", name: "Benta", role: "Erveira", app: A({ female: true, hair: "braid", hair1: "#8a8078", hair2: "#cac0b4", skin: "#9a6242", shirt: "#5a7a4a", pants: "#4a4238" }), eq: { chest: "vestido", shoulders: "avental", head: "lenco-cabeca", feet: "botas-couro" }, x: -252, z: 205, face: 0, clip: N.sell, say: ["Arruda na porta, alecrim na panela.", "Direto do canteiro sai mais barato."] },
  { id: "lino", name: "Lino", role: "Aprendiz de erveiro", app: A({ hair: "wild", hair1: "#4a2e1c", hair2: "#8a5a36", skin: "#e0a880", shirt: "#7a8a5a", pants: "#5a4a34" }), eq: { chest: "tunica", shoulders: "avental", feet: "botas-couro" }, x: -248, z: 213, face: 0.7, clip: N.idle, say: ["Mexe sempre pro mesmo lado. Sempre!", "Ferveu roxo. Era pra ferver azul."] },
  { id: "doroteia", name: "Doroteia", role: "Dona do Recanto", app: A({ female: true, hair: "swept", hair1: "#c8c0b8", hair2: "#f0ece4", skin: "#d8a07a", shirt: "#8a5a7a", pants: "#4a3a48" }), eq: { chest: "vestido", feet: "botas-couro", head: "chapeu-palha" }, x: -241, z: 215, face: -0.3, clip: N.idle, say: ["Lavanda só cheira se tiver abelha.", "Era só mato aqui. Mato bom."] },
  { id: "elpidio", name: "Elpídio", role: "Criador de abelha", app: A({ beard: "long", hair: "calvo", hair1: "#a89878", hair2: "#d8ccb0", skin: "#c88a60", shirt: "#d8c89a", pants: "#6a5a40" }), eq: { chest: "tunica", head: "chapeu-palha", hands: "bracadeiras-couro", feet: "botas-couro" }, x: -260, z: 216, face: -0.9, clip: N.idle, say: ["Anda devagar que elas não ligam.", "Abelha pica uma vez. Vespa pega gosto."] },
  // ---- Pouso dos Barqueiros: a balsa perdeu pra ponte, e eles ficaram
  { id: "inacio", name: "Inácio", role: "Último balseiro", app: A({ beard: "big", hair1: "#8a8a8e", hair2: "#c4c4c8", skin: "#c08a64", shirt: "#3a5a6a", pants: "#4a3e30" }), eq: { chest: "gibao-couro", feet: "botas-couro" }, x: 24, z: 62, face: 0.6, clip: N.talk, say: ["Quarenta anos de corda. Aí fizeram a ponte.", "O rio não mudou. Quem mudou foi todo mundo."] },
  { id: "perpetua", name: "Perpétua", role: "Estalajadeira", app: A({ female: true, hair: "braid", hair1: "#6a3a24", hair2: "#a8643e", skin: "#e0a880", shirt: "#7a4a5a", pants: "#4a3a34" }), eq: { chest: "vestido", shoulders: "avental", feet: "botas-couro" }, x: 10, z: 49, face: 0, clip: N.sell, say: ["A sopa é de peixe. A de ontem também era.", "Quem vai pro norte paga antes."] },
  { id: "josefa", name: "Josefa", role: "Boticária", app: A({ female: true, hair: "braid", hair1: "#2a2020", hair2: "#5a4440", skin: "#b07a54", shirt: "#4a7a5a", pants: "#3a3430" }), eq: { chest: "vestido", head: "lenco-cabeca", feet: "botas-couro" }, x: 51, z: 43, face: 0, clip: N.sell, say: ["Mordida de lobo eu fecho. De urso eu rezo.", "Vermelha, azul, e juízo."] },
  { id: "valdir", name: "Valdir", role: "Mateiro", app: A({ beard: "short", hair1: "#3a2a1c", hair2: "#6a4e34", skin: "#cf9468", shirt: "#5a6238", pants: "#4a3c2c" }), eq: { head: "capuz-cacador", chest: "gibao-couro", legs: "calca-couro", feet: "botas-couro" }, x: 38, z: 34, face: -0.7, clip: N.idle, say: ["Amarrei um pano em cada árvore. Alguém desamarra.", "Pra dentro da mata eu conto os passos em voz alta."] },
  // ---- Posto da Estrada (sim/data/estrada.ts)
  { id: "helena", name: "Capitã Helena", role: "Comandante do Posto", app: A({ female: true, hair: "braid", hair1: "#3a2420", hair2: "#6a4438", skin: "#d8a07a" }), eq: { chest: "couraca-cavaleiro", shoulders: "ombreiras-aco", hands: "manoplas-aco", legs: "grevas-aco", feet: "botas-aco", back: "capa-viagem" }, weapon: ["sword", 2, 1], x: -6, z: EZ + 99, face: 0.2, clip: N.guard, say: ["Posto da Estrada: quem entra desarmado sai armado.", "Varro que espere."] },
  { id: "nuno", name: "Nuno", role: "Antigo aprendiz da mina", app: A({ beard: "big", hair: "short", hair1: "#8a8278", hair2: "#c8c0b4", skin: "#d0a080", shirt: "#8a8272", pants: "#4a463e" }), eq: { chest: "x-manto-mineiro", feet: "botas-couro" }, x: -101, z: EZ + 55, face: -0.5, clip: N.idle, say: ["Escuta… Tá ouvindo? Picareta.", "Quatorze. Eu devia ser o quinze."] },
  { id: "rosa", name: "Rosa Salgado", role: "Dona da fazenda", app: { ...WOMAN, hair1: "#6a4a34", hair2: "#a07a54", skin: "#d8a078", shirt: "#7a4a3a", pants: "#4a3a30" }, eq: { chest: "x-trapos", hands: "bracadeiras-couro", feet: "botas-couro", head: "chapeu-palha" }, x: 85, z: EZ + 104, face: -0.7, clip: N.idle, say: ["Escuta. Ele canta quando malha.", "Uma semana, eles disseram."] },
  { id: "tome", name: "Soldado Tomé", role: "Milícia de Tresvias", app: GUARD, eq: GUARD_EQ, weapon: ["sword", 1, 1], x: 8, z: EZ + 84, face: 0.4, clip: N.guard, say: ["Encruzilhada à frente. Vá com o alvo já marcado."] },
  { id: "caio", name: "Soldado Caio", role: "Milícia de Tresvias", app: { ...GUARD, hair1: "#a8682a", hair2: "#d89a4a" }, eq: GUARD_EQ, weapon: ["sword", 1, 1], x: 0, z: EZ + 111, face: 0.5, clip: N.guard, say: ["Bem-vindo ao Posto. O Vale fica pra trás."] },
  { id: "dita", name: "Dita", role: "Tratadora de cães", app: A({ female: true, hair: "swept", hair1: "#241a18", hair2: "#4a3830", skin: "#7a4a30", shirt: "#a8623a", pants: "#4a3a2a" }), eq: { chest: "gibao-couro", hands: "bracadeiras-couro", legs: "calca-couro", feet: "botas-couro" }, x: -8, z: EZ + 94, face: 0.8, clip: N.idle, say: ["Aqui, menino! Aqui… Não. Esse não é mais meu."] },
  { id: "firmino", name: "Firmino", role: "Tropeiro", app: A({ beard: "big", hair1: "#8a8078", hair2: "#c0b8ac", shirt: "#8a6a3a", pants: "#5a4a3a" }), eq: { chest: "tunica", feet: "botas-couro", head: "chapeu-palha" }, x: 2, z: EZ + 96, face: -1.2, clip: N.talk, say: ["Trinta mulas, moço. Trinta."] },
  { id: "ismael", name: "Ismael", role: "Tratador do grifo", app: A({ beard: "short", hair: "none", skin: "#8a5638", shirt: "#4a5a42", pants: "#3a342c" }), eq: { chest: "gibao-couro", hands: "manoplas-aco", legs: "calca-couro", feet: "botas-couro", head: "capuz-cacador" }, x: -17, z: EZ + 98, face: 0.5, clip: N.idle, say: ["Aquele ali já me conhece. Não desce mais."] },
  { id: "matilde", name: "Matilde", role: "Boticária", app: A({ female: true, hair: "braid", hair1: "#b0a8a0", hair2: "#e8e0d8", skin: "#eab48e", shirt: "#5a7a5a", pants: "#4a3a3a" }), eq: { chest: "vestido", head: "lenco-cabeca", feet: "botas-couro" }, x: -2, z: EZ + 80, face: 0, clip: N.sell, say: ["Atadura limpa! Poção fresca!"] },
  { id: "bento", name: "Bento", role: "Ferreiro", app: A({ beard: "long", hair1: "#5a2a1a", hair2: "#a85a34", skin: "#e0a888", shirt: "#5a4a4a" }), eq: { chest: "tunica", shoulders: "avental-couro", feet: "botas-couro", hands: "bracadeiras-couro" }, x: 25, z: EZ + 80, face: 0, clip: N.sell, say: ["Lâmina cega mata o dono."] },
  { id: "jonas", name: "Jonas", role: "Carroceiro", app: A({ beard: "short", hair1: "#4a3428", hair2: "#7a5a44", shirt: "#4a6a8a", pants: "#4a4038" }), eq: { chest: "tunica", feet: "botas-couro", back: "capa-viagem", head: "gorro-couro" }, x: 15, z: EZ + 99, face: -0.9, clip: N.idle, say: ["Tresvias, saindo já! Lugar pra mais um."] },
  { id: "genoveva", name: "Genoveva", role: "Estalajadeira", app: A({ female: true, hair: "swept", hair1: "#1e1a1c", hair2: "#4a3a40", skin: "#8a5638", shirt: "#a8623a", pants: "#4a3a30" }), eq: { chest: "vestido", shoulders: "avental", feet: "botas-couro" }, x: -20, z: EZ + 80, face: 0, clip: N.sell, say: ["Bota do lado de fora, espada também.", "Cama tem. Sossego, depende da noite."] },
  { id: "norberto", name: "Norberto", role: "Encarregado do depósito", app: A({ beard: "big", hair: "calvo", hair1: "#6a5a4a", hair2: "#a89480", skin: "#e0a888", shirt: "#4a5a7a", pants: "#4a4038" }), eq: { chest: "tunica", hands: "bracadeiras-couro", feet: "botas-couro" }, x: 23, z: EZ + 104, face: 0, clip: N.idle, say: ["Entrou, eu anoto. Saiu, eu anoto."] },
  // Légua Sete: vilarejo da Estrada Velha
  { id: "dalila", name: "Dalila", role: "Estalajadeira", novo: true, app: A({ female: true, hair: "swept", hair1: "#7a3a1e", hair2: "#b0683a", skin: "#e8b48c", shirt: "#6a3a4a", pants: "#3a3034" }), eq: { chest: "vestido", shoulders: "avental", feet: "botas-couro" }, x: 5, z: EZ - 211, face: 0, clip: N.sell, say: ["Aqui a gente paga em dia e fala baixo.", "Quarto dos fundos não tem janela. É o mais pedido."] },
  { id: "aurora", name: "Aurora", role: "Vendeira", novo: true, app: A({ female: true, hair: "braid", hair1: "#a8a0a0", hair2: "#dcd6d2", skin: "#9a6444", shirt: "#4a6a5a", pants: "#3a3430" }), eq: { chest: "vestido", head: "lenco-cabeca", feet: "botas-couro" }, x: 32, z: EZ - 211, face: 0, clip: N.sell, say: ["Tem de tudo, menos troco.", "Comprou, leva. Quebrou, também."] },
  { id: "anacleto", name: "Anacleto", role: "Contador de léguas", novo: true, app: A({ beard: "long", hair: "calvo", hair1: "#c8c0b4", hair2: "#f0ece4", skin: "#d8a07a", shirt: "#5a5a72", pants: "#4a4038" }), eq: { chest: "tunica", feet: "botas-couro", back: "capa-viagem" }, x: 12, z: EZ - 197, face: 0.3, clip: N.talk, say: ["Mil e duzentos passos por légua. Eu conferi.", "Falta um marco. Eu sei qual."] },
  { id: "eusebio", name: "Eusébio", role: "Carroceiro", novo: true, app: A({ beard: "short", hair: "wild", hair1: "#2a2020", hair2: "#4a3a38", skin: "#7a4a30", shirt: "#8a5a3a", pants: "#3a342c" }), eq: { chest: "tunica", head: "chapeu-palha", feet: "botas-couro" }, x: 5, z: EZ - 187, face: 0.8, clip: N.idle, say: ["Só viajo com carga feia. Carga bonita, eles param.", "A mula conhece o caminho melhor que eu."] },
  // ---- Porteira da Baixada (sim/data/baixada.ts)
  { id: "amalia", name: "Dona Amália", role: "A mais velha de Tresvias", app: A({ female: true, hair: "braid", hair1: "#c8c4c0", hair2: "#f4f0ec", skin: "#d8a888", shirt: "#4a4458", pants: "#3a3440" }), eq: { chest: "vestido", head: "lenco-cabeca", feet: "botas-couro" }, weapon: ["staff", 0, null], x: -89, z: BZ + 66, face: 1.2, clip: CLIPS.stIdle ?? N.idle, say: ["Horácio, Beth, Anísio, Clarice…", "A lagoa era ali. Dava peixe."] },
  { id: "bia", name: "Bia", role: "Bisneta de Amália", app: { ...KID, female: true, hair: "braid", hair1: "#4a2e20", hair2: "#7a5038", shirt: "#a8584a", skin: "#e0b090" }, eq: { chest: "vestido" }, x: -87, z: BZ + 68, face: -0.4, clip: N.idle, scale: 0.7, say: ["Vó, por que não tem passarinho aqui?"] },
  { id: "tiao", name: "Tião", role: "Neto do criador de corvos", app: A({ beard: "short", hair: "short", hair1: "#1e1a1c", hair2: "#4a4244", skin: "#7a4a30", shirt: "#5a4a5a", pants: "#3a342e" }), eq: { chest: "gibao-couro", hands: "manoplas-aco", feet: "botas-couro" }, x: -80, z: BZ + 65, face: 0.9, clip: N.idle, say: ["Fiu… fiu-fiu. Nada.", "Trezentos. Ele sabia o nome de cada um."] },
  { id: "justino", name: "Justino", role: "Lavrador", app: A({ beard: "big", hair1: "#6a4426", hair2: "#9a6c44", skin: "#c88a60", shirt: "#8a7a4a", pants: "#5a4a34" }), eq: { chest: "tunica", head: "chapeu-palha", feet: "botas-couro" }, x: -84, z: BZ + 74, face: 0.3, clip: N.idle, say: ["Olha essa terra. Olha!", "Semente no bolso, enxada na mão, e nada."] },
  { id: "raimundo", name: "Soldado Raimundo", role: "Milícia de Tresvias", app: { ...GUARD, hair1: "#2a2020", hair2: "#4a3a38" }, eq: GUARD_EQ, weapon: ["sword", 1, 1], x: -100, z: BZ + 70, face: -0.6, clip: N.guard, say: ["Assine o livro antes de descer.", "Esta noite foram as cruzes de novo."] },
  { id: "olavo", name: "Olavo", role: "Ferreiro", app: A({ beard: "long", hair: "none", hair1: "#8a4a2a", hair2: "#c87a4a", skin: "#e8b090", shirt: "#4a4a4e", pants: "#3a343a" }), eq: { chest: "tunica", shoulders: "avental-couro", hands: "bracadeiras-couro", feet: "botas-couro" }, x: -86, z: BZ + 60, face: 0.2, clip: N.sell, say: ["Prego de cruz não enferruja. Reparou?"] },
  { id: "alzira", name: "Alzira", role: "Boticária", app: A({ female: true, hair: "swept", hair1: "#5a2a1a", hair2: "#9a5434", skin: "#b87a56", shirt: "#7a8a5a", pants: "#4a4238" }), eq: { chest: "vestido", head: "lenco-cabeca", feet: "botas-couro" }, x: -90, z: BZ + 60, face: 0, clip: N.sell, say: ["Ferva a água. Ferva de novo."] },
  { id: "damiao", name: "Damião", role: "Filho do sineiro", app: A({ beard: "big", hair: "calvo", hair1: "#b8b0a8", hair2: "#ece6de", skin: "#9a6444", shirt: "#6a5a4a", pants: "#40383a" }), eq: { chest: "gibao-couro", hands: "bracadeiras-couro", feet: "botas-couro", back: "capa-viagem" }, x: -23.4, z: BZ - 40.4, face: -0.9, clip: N.idle, say: ["Um. Dois. Três. Era só isso.", "Está ouvindo? Órgão.", "Mil e cem arrobas. Três paus e uma talha."] },
  { id: "lauro", name: "Lauro", role: "Carroceiro", app: A({ beard: "short", hair: "wild", hair1: "#a88a5a", hair2: "#d8bc88", skin: "#d8a07a", shirt: "#5a6a7a", pants: "#4a4038" }), eq: { chest: "tunica", feet: "botas-couro", back: "capa-viagem" }, x: -78, z: BZ + 67, face: -0.7, clip: N.idle, say: ["A mula não quer descer mais que isso. Mula sabe."] },
  // ---- Pouso da Lanterna, na Mata do Breu (sim/data/breu.ts)
  { id: "otilia", name: "Dona Otília", role: "Filha do vigia", app: A({ female: true, hair: "braid", hair1: "#b8b4b0", hair2: "#ece8e4", skin: "#b87a56", shirt: "#4a5a4e", pants: "#38403a" }), eq: { chest: "gibao-couro", hands: "bracadeiras-couro", feet: "botas-couro", back: "capa-viagem" }, x: -84, z: DZ + 46, face: 0.9, clip: N.idle, say: ["Quieto. … Ouviu?", "Dois longos e um curto. Quer dizer: pode voltar.", "Trinta e nove nomes. Eu sei de cor."] },
  { id: "irineu", name: "Irineu", role: "Lampianeiro", app: A({ beard: "short", hair: "wild", hair1: "#3a2a20", hair2: "#6a5040", skin: "#8a5638", shirt: "#a8782a", pants: "#4a3e30" }), eq: { chest: "tunica", head: "gorro-couro", hands: "bracadeiras-couro", feet: "botas-couro" }, x: -87, z: DZ + 48, face: -0.7, clip: N.idle, say: ["Acendi sete. Ontem eram nove.", "Fogo de breu não apaga com chuva. Alguém apaga."] },
  { id: "celina", name: "Celina", role: "Catadora de cogumelo", app: A({ female: true, hair: "swept", hair1: "#a8582a", hair2: "#d88a4a", skin: "#f0c4a0", shirt: "#6a4a6a", pants: "#4a3a48" }), eq: { chest: "vestido", head: "lenco-cabeca", feet: "botas-couro" }, x: -89, z: DZ + 41, face: 0.3, clip: N.idle, say: ["Esse aqui é bom. Esse aqui mata. São iguais, sim.", "Os grandes andam. Os pequenos ainda não."] },
  { id: "nestor", name: "Soldado Nestor", role: "Milícia de Tresvias", app: { ...GUARD, hair1: "#6a4a2a", hair2: "#9a7448", skin: "#d8a07a" }, eq: GUARD_EQ, weapon: ["sword", 1, 1], x: -76, z: DZ + 42, face: 1.4, clip: N.guard, say: ["Fique no claro.", "Entramos dois. Eu estava na frente."] },
  { id: "caetano", name: "Caetano", role: "Carpinteiro", app: A({ beard: "big", hair: "calvo", hair1: "#7a5a3a", hair2: "#a88658", skin: "#e0a880", shirt: "#8a6a4a", pants: "#4a4038" }), eq: { chest: "tunica", shoulders: "avental-couro", hands: "bracadeiras-couro", feet: "botas-couro" }, x: -70, z: DZ + 55, face: 0, clip: N.idle, say: ["Pinho do Breu não racha. Meu avô só usava desse.", "Dezessete casas pra levantar em Vila Velha."] },
  { id: "baltasar", name: "Baltasar", role: "Ferreiro", app: A({ beard: "long", hair: "short", hair1: "#2a2224", hair2: "#4e4244", skin: "#a86c48", shirt: "#4a4a4e", pants: "#3a343a" }), eq: { chest: "tunica", shoulders: "avental-couro", hands: "manoplas-aco", feet: "botas-couro" }, x: -103, z: DZ + 28, face: 0, clip: N.sell, say: ["Machado eu não conserto. Já tem machado demais lá dentro."] },
  { id: "guiomar", name: "Guiomar", role: "Boticária", app: A({ female: true, hair: "short", hair1: "#1e1a1c", hair2: "#4a4244", skin: "#7a4a30", shirt: "#4a7a72", pants: "#3a4242" }), eq: { chest: "vestido", feet: "botas-couro" }, x: -76, z: DZ + 28, face: 0, clip: N.sell, say: ["Mordida de viúva: aperte, sente e beba isto. Nessa ordem."] },
  { id: "zeferino", name: "Zeferino", role: "Carroceiro", app: A({ beard: "short", hair: "calvo", hair1: "#8a8078", hair2: "#c4bab0", skin: "#c88a60", shirt: "#5a5a72", pants: "#403c44" }), eq: { chest: "tunica", head: "chapeu-palha", feet: "botas-couro", back: "capa-viagem" }, x: -80, z: DZ + 51, face: -0.4, clip: N.idle, say: ["Tora pra baixo, pregos pra cima.", "Depois que escurece eu não saio. E aqui escurece cedo."] },
  { id: "marta", name: "Marta", role: "Estalajadeira", app: A({ female: true, hair: "short", hair1: "#8a4a24", hair2: "#c87a44", skin: "#f0c4a0", shirt: "#4a6a6a", pants: "#3a3a42" }), eq: { chest: "vestido", shoulders: "avental", feet: "botas-couro" }, x: -93, z: DZ + 28, face: 0, clip: N.sell, say: ["Fecha a porta. A luz fica dentro.", "Caldo quente, e a noite passa."] },
  { id: "abel", name: "Abel", role: "Conferente da madeira", app: A({ beard: "short", hair: "short", hair1: "#1e1a1c", hair2: "#463a3c", skin: "#7a4a30", shirt: "#7a5a3a", pants: "#3a342e" }), eq: { chest: "tunica", hands: "bracadeiras-couro", feet: "botas-couro" }, x: -99, z: DZ + 54, face: 0, clip: N.idle, say: ["Tábua por tábua. Aqui não some nada."] },
  { id: "cosme", name: "Cosme", role: "Tratador do grifo", app: A({ hair: "none", hair1: "#3a2a20", hair2: "#6a5040", skin: "#c08058", shirt: "#2f6a52", pants: "#3a3a34" }), eq: { chest: "gibao-couro", hands: "manoplas-aco", legs: "calca-couro", feet: "botas-couro" }, x: -86, z: DZ + 54, face: 0.2, clip: N.idle, say: ["De noite ele não voa. Nem eu deixava.", "Por cima da mata é outra mata."] },
  // ---- Porto das Estacas, no Brejo Fundo (sim/data/brejo.ts)
  { id: "januario", name: "Seu Januário", role: "Moleiro", app: A({ beard: "long", hair: "none", hair1: "#d8d4cc", hair2: "#fbf8f0", skin: "#b87a56", shirt: "#8a8272", pants: "#5a5448" }), eq: { chest: "tunica", feet: "botas-couro", back: "capa-viagem" }, x: 32, z: FZ - 81, face: 0.5, clip: CLIPS.sit, y: 0.42, say: ["Eu abri.", "Baixou um palmo. Eu vi baixar.", "Pode sentar. Ninguém senta."] },
  { id: "bernarda", name: "Bernarda", role: "Barqueira", app: A({ female: true, hair: "braid", hair1: "#6a2e1c", hair2: "#b0583a", skin: "#c88a60", shirt: "#2a5a68", pants: "#4a4438" }), eq: { chest: "gibao-couro", hands: "bracadeiras-couro", legs: "calca-couro", feet: "botas-couro" }, x: 58, z: FZ - 60, face: -0.5, clip: N.idle, say: ["Cabe dezoito e uma cabra.", "Três anos calafetando barco parado.", "O mar é por ali. O caminho é que não."] },
  { id: "candida", name: "Cândida", role: "Quem solta as canoas", app: A({ female: true, hair: "short", hair1: "#8a8a90", hair2: "#c8c8d0", skin: "#8a5638", shirt: "#5a5a6a", pants: "#3a3a44" }), eq: { chest: "vestido", head: "lenco-cabeca", feet: "botas-couro" }, x: 62, z: FZ - 83, face: -0.4, clip: N.idle, say: ["Nó de duas voltas. Mais que isso é falta de respeito.", "Hoje de manhã faltavam cinco."] },
  { id: "ramiro", name: "Ramiro", role: "Redeiro", app: A({ beard: "short", hair: "wild", hair1: "#2a2020", hair2: "#54403a", skin: "#7a4a30", shirt: "#a8643a", pants: "#4a4a40" }), eq: { chest: "tunica", head: "chapeu-palha", feet: "botas-couro" }, x: 80, z: FZ - 86, face: 0.8, clip: N.talk, say: ["Malha de dois dedos passa lambari. De três passa a janta.", "Essa aí é a quarta este mês."] },
  { id: "genesio", name: "Genésio", role: "Pescador", app: A({ beard: "big", hair: "calvo", hair1: "#4a3a2a", hair2: "#8a7258", skin: "#a86c48", shirt: "#6a7a4a", pants: "#5a4e3e" }), eq: { chest: "tunica", hands: "bracadeiras-couro", feet: "botas-couro" }, x: 56, z: FZ - 50, face: 0.1, clip: N.idle, say: ["Quando eles param de cantar, puxe a linha e fique quieto.", "Peixe tem. O que falta é chegar nele primeiro."] },
  { id: "amparo", name: "Amparo", role: "Boticária", app: A({ female: true, hair: "swept", hair1: "#2a2226", hair2: "#5a4a50", skin: "#e0a880", shirt: "#8a5a6a", pants: "#4a3a42" }), eq: { chest: "vestido", shoulders: "avental", feet: "botas-couro" }, x: 71, z: FZ - 102, face: 0, clip: N.sell, say: ["Tremeu? Senta. Suou? Deita.", "Febre se conta em dia ímpar."] },
  { id: "belmiro", name: "Belmiro", role: "Ferreiro", app: A({ beard: "big", hair: "short", hair1: "#7a4a24", hair2: "#b87a44", skin: "#d8a07a", shirt: "#4a4e54", pants: "#3a3a3e" }), eq: { chest: "tunica", shoulders: "avental-couro", hands: "manoplas-aco", feet: "botas-couro" }, x: 57, z: FZ - 102, face: 0, clip: N.sell, say: ["Aqui ferrugem não dorme.", "Engraxa. Depois engraxa de novo."] },
  { id: "rosalva", name: "Rosalva", role: "Peixeira", app: A({ female: true, hair: "braid", hair1: "#1e1a1c", hair2: "#4a3e40", skin: "#8a5638", shirt: "#c8783a", pants: "#4a3a34" }), eq: { chest: "vestido", head: "lenco-cabeca", shoulders: "avental", feet: "botas-couro" }, x: 67, z: FZ - 78, face: 0, clip: N.sell, say: ["Dourado de hoje! O de ontem já virou caldo.", "Quem traz o peixe come primeiro."] },
  { id: "olimpia", name: "Olímpia", role: "Estalajadeira", app: A({ female: true, hair: "short", hair1: "#a88a5a", hair2: "#e0c48c", skin: "#f0c4a0", shirt: "#5a6a8a", pants: "#3a3e4a" }), eq: { chest: "vestido", shoulders: "avental", feet: "botas-couro" }, x: 37, z: FZ - 102, face: 0, clip: N.sell, say: ["Quarto de cima. Os de baixo eu aluguei pro peixe.", "Tira a bota. Tira a outra também."] },
  { id: "fausto", name: "Fausto", role: "Guarda do depósito", app: A({ beard: "short", hair: "calvo", hair1: "#3a3234", hair2: "#6a5e60", skin: "#c08058", shirt: "#6a6a4e", pants: "#4a463a" }), eq: { chest: "tunica", hands: "bracadeiras-couro", feet: "botas-couro" }, x: 44, z: FZ - 78, face: 0, clip: N.idle, say: ["Prateleira de cima. Sempre a de cima."] },
  { id: "jandira", name: "Jandira", role: "Tratadora do grifo", app: A({ female: true, hair: "wild", hair1: "#4a2a1a", hair2: "#8a5a3a", skin: "#b87a54", shirt: "#2a6a78", pants: "#3e3a34" }), eq: { chest: "gibao-couro", hands: "manoplas-aco", legs: "calca-couro", feet: "botas-couro" }, x: 80, z: FZ - 94, face: 0.4, clip: N.idle, say: ["Ele molha o bico e finge que não gostou.", "Traz peixe que ele te respeita."] },
  { id: "nico", name: "Nico", role: "Criança", app: { ...KID, hair1: "#2a2020", hair2: "#5a4640", shirt: "#d8a83a", skin: "#8a5638" }, eq: { chest: "tunica" }, x: 52, z: FZ - 86, face: 0, clip: N.idle, scale: 0.7, path: [[52, FZ - 86], [44, FZ - 88], [40, FZ - 86], [48, FZ - 85], [66, FZ - 87], [74, FZ - 88], [66, FZ - 86]], speed: 3.2, say: ["Eu já nadei até a vila! Até a metade.", "O velho me deu um pião."] },
  // ---- Pouso dos Canteiros (sim/data/morro.ts)
  { id: "abilio", name: "Mestre Abílio", role: "Canteiro", app: A({ beard: "long", hair: "none", hair1: "#a8a098", hair2: "#e0dad0", skin: "#c89070", shirt: "#8a7a5e", pants: "#5a5040" }), eq: { chest: "tunica", shoulders: "avental-couro", hands: "bracadeiras-couro", feet: "botas-couro" }, x: 4, z: MZ + 101, face: 0.5, clip: N.idle, say: ["Pedra boa canta quando a gente bate.", "Trinta e nove pares. Eu contei duas vezes."] },
  { id: "eloi", name: "Elói", role: "Aprendiz", app: { ...KID, hair1: "#3a2a20", hair2: "#6a4c38", shirt: "#a08a5a", skin: "#b87a54" }, eq: { chest: "tunica", shoulders: "avental-couro" }, x: 13, z: MZ + 105, face: 0, clip: N.idle, scale: 0.78, say: ["Saiu torto de novo.", "Quatro! Já são quatro no esquadro!"] },
  { id: "quiteria", name: "Quitéria", role: "Cozinheira", app: A({ female: true, hair: "braid", hair1: "#4a2a1c", hair2: "#8a5636", skin: "#9a6242", shirt: "#c08a4a", pants: "#5a4030" }), eq: { chest: "vestido", head: "touca-padeiro", shoulders: "avental", feet: "botas-couro" }, x: 12, z: MZ + 96, face: 0.2, clip: N.sell, say: ["Quem pegou o queijo? Eu sei quem pegou o queijo.", "Sopa! De osso, mas sopa!"] },
  { id: "zeca", name: "Zeca", role: "Pastor", app: A({ beard: "short", hair1: "#8a5a34", hair2: "#c89058", shirt: "#7a8a6a", pants: "#5a4a38" }), eq: { chest: "tunica", head: "chapeu-palha", feet: "botas-couro", back: "capa-viagem" }, weapon: ["staff", 0, null], x: -17, z: MZ + 93, face: -0.6, clip: CLIPS.stIdle ?? N.idle, say: ["Mimosa! Ô, Mimosa! Essa não volta mais."] },
  { id: "zulmira", name: "Zulmira", role: "Chaveira de Tresvias", app: A({ female: true, hair: "braid", hair1: "#1e1a1e", hair2: "#463a40", skin: "#8a5a3e", shirt: "#c89a4a", pants: "#4a3a34" }), eq: { chest: "tunica", shoulders: "avental-couro", hands: "bracadeiras-couro", feet: "botas-couro" }, x: 28.6, z: MZ + 25.6, face: 0.7, clip: N.idle, say: ["Prata boa. Contei três vezes.", "Pai? … É o vento.", "Fechadura nenhuma leva três anos."] },
  { id: "iva", name: "Cabo Iva", role: "Milícia de Tresvias", app: A({ female: true, hair: "swept", hair1: "#2a2024", hair2: "#54404a", skin: "#e0a888" }), eq: { ...GUARD_EQ, head: undefined }, weapon: ["sword", 1, 1], x: 4, z: MZ + 86, face: 2.7, clip: N.guard, say: ["Conte os tambores. Quando param, eles vêm.", "Cem passos. A estaca está a cem passos."] },
  { id: "ciro", name: "Ciro", role: "Ferreiro", app: A({ beard: "big", hair: "short", hair1: "#1e1a1c", hair2: "#46383a", skin: "#7a4a32", shirt: "#5a4a3e", pants: "#3a342e" }), eq: { chest: "tunica", shoulders: "avental-couro", hands: "bracadeiras-couro", feet: "botas-couro" }, x: -13, z: MZ + 80, face: 0, clip: N.sell, say: ["Mais uma talhadeira sem ponta. Que pedra, essa."] },
  { id: "luzia", name: "Luzia", role: "Boticária", app: A({ female: true, hair: "braid", hair1: "#c8a060", hair2: "#f0d8a0", skin: "#f4c8a8", shirt: "#6a8a7a", pants: "#4a4a42" }), eq: { chest: "vestido", head: "lenco-cabeca", feet: "botas-couro" }, x: -17, z: MZ + 104, face: 0, clip: N.sell, say: ["Chá de malva pra poeira!", "Osso quebrado, só na terça."] },
  { id: "rufino", name: "Rufino", role: "Carroceiro", app: A({ beard: "big", hair1: "#9a4a24", hair2: "#d8804a", shirt: "#6a5a7a", pants: "#4a4038" }), eq: { chest: "tunica", feet: "botas-couro", head: "gorro-couro" }, x: 16, z: MZ + 98, face: -0.7, clip: N.idle, say: ["Farinha subindo, pedra descendo!"] },
  { id: "tonho", name: "Tonho", role: "Estalajadeiro", app: A({ beard: "big", hair: "short", hair1: "#7a4a28", hair2: "#b87a48", skin: "#d8a07a", shirt: "#8a6a4a", pants: "#4a4038" }), eq: { chest: "tunica", shoulders: "avental", feet: "botas-couro" }, x: 10, z: MZ + 80, face: 0, clip: N.sell, say: ["Colchão de palha, travesseiro de palha. Pedra, só lá fora."] },
  { id: "jurema", name: "Jurema", role: "Tratadora do grifo", app: A({ female: true, hair: "braid", hair1: "#1e1a1e", hair2: "#4a3e44", skin: "#7a4a30", shirt: "#a08254", pants: "#4a4038" }), eq: { chest: "gibao-couro", hands: "manoplas-aco", legs: "calca-couro", feet: "botas-couro" }, x: 23, z: MZ + 85, face: 0.4, clip: N.idle, say: ["Aqui o vento sobe sozinho. Ele nem bate asa.", "Tambor ele não gosta. Nem eu."] },
  // Meia Encosta: vilarejo do Morro
  { id: "hilario", name: "Hilário", role: "Estalajadeiro", novo: true, app: A({ beard: "big", hair: "calvo", hair1: "#7a4a2a", hair2: "#b0764a", skin: "#e8b48c", shirt: "#7a5a3a", pants: "#4a3a30" }), eq: { chest: "tunica", shoulders: "avental", feet: "botas-couro" }, x: -71, z: MZ - 41, face: 0, clip: N.sell, say: ["O barulho? É o vizinho de cima. Trinta e nove vizinhos.", "Cama de pedra, colchão de palha. A pedra eles deram."] },
  { id: "nazare", name: "Nazaré", role: "Curandeira e vendeira", novo: true, app: A({ female: true, hair: "braid", hair1: "#1e1a1c", hair2: "#4a3a40", skin: "#7a4a30", shirt: "#7a3a5a", pants: "#3a3034" }), eq: { chest: "vestido", head: "lenco-cabeca", feet: "botas-couro" }, x: -48, z: MZ - 41, face: 0, clip: N.sell, say: ["Costurei o dedo de um. Precisou de agulha de vela.", "Arnica pra gente é um punhado. Pra eles é a moita."] },
  { id: "gumercindo", name: "Gumercindo", role: "Intérprete de ogro", novo: true, app: A({ beard: "long", hair1: "#a8a098", hair2: "#e0dad2", skin: "#c88a60", shirt: "#5a6a4a", pants: "#4a4038" }), eq: { chest: "gibao-couro", feet: "botas-couro" }, x: -54, z: MZ - 16, face: 2.6, clip: N.talk, say: ["“Gru” é pedra. “Gruu” é pedra boa.", "Eles não têm palavra pra ontem. Nem pra amanhã."] },
  { id: "serafina", name: "Serafina", role: "Carroceira", novo: true, app: A({ female: true, hair: "swept", hair1: "#a8682a", hair2: "#d89a4a", skin: "#eab48e", shirt: "#4a5a7a", pants: "#4a3a2a" }), eq: { chest: "gibao-couro", head: "chapeu-palha", feet: "botas-couro" }, x: -64, z: MZ - 9, face: 0.7, clip: N.idle, say: ["Subida é com calma. Descida é com reza.", "O freio desta aqui quem fez foi ogro. Nunca falhou."] },
  // Vigília: quem voltou pra Baixada
  { id: "eulalia", name: "Eulália", role: "Estalajadeira", novo: true, app: A({ female: true, hair: "swept", hair1: "#8a8078", hair2: "#cfc6bc", skin: "#c88a60", shirt: "#6a3a3a", pants: "#3a3234" }), eq: { chest: "vestido", shoulders: "avental", feet: "botas-couro" }, x: 317, z: BZ + 52, face: 0, clip: N.sell, say: ["Quem dorme aqui dorme de vela acesa. É da casa.", "A água vem de longe, de barril. Pode beber."] },
  { id: "teofilo", name: "Teófilo", role: "Boticário", novo: true, app: A({ beard: "short", hair: "short", hair1: "#2a1e1a", hair2: "#5a443a", skin: "#7a4a30", shirt: "#5a7a6a", pants: "#3a3a34" }), eq: { chest: "tunica", shoulders: "avental", feet: "botas-couro" }, x: 341, z: BZ + 52, face: 0, clip: N.sell, say: ["Li o caderno do boticário velho. Ele tinha acertado a doença. Errou a água.", "Ferva. Coe. Ferva."] },
  { id: "cremilda", name: "Cremilda", role: "Quem acende as velas", novo: true, app: A({ female: true, hair: "braid", hair1: "#c8c4c0", hair2: "#f4f0ec", skin: "#eab48e", shirt: "#4a4458", pants: "#3a3440" }), eq: { chest: "vestido", head: "lenco-cabeca", feet: "botas-couro" }, x: 330, z: BZ + 70, face: 0, clip: N.talk, say: ["Rosa Salgado. Esta é a da Rosa.", "Se o vento apaga eu acendo. Se apaga sozinha, eu vou ver."] },
  { id: "percival", name: "Percival", role: "Carroceiro", novo: true, app: A({ beard: "big", hair: "wild", hair1: "#6a3a1e", hair2: "#a8683a", skin: "#e8b48c", shirt: "#7a6a3a", pants: "#4a3a2a" }), eq: { chest: "gibao-couro", head: "chapeu-palha", feet: "botas-couro" }, x: 322, z: BZ + 70, face: 0.8, clip: N.idle, say: ["Trago cera e levo recado.", "De noite não. Nem por moeda, nem por parente."] },
  // Boa Volta: vilarejo da Mata do Breu
  { id: "honorina", name: "Honorina", role: "Estalajadeira", novo: true, app: A({ female: true, hair: "braid", hair1: "#4a2a1a", hair2: "#8a5434", skin: "#c88a60", shirt: "#4a6a4a", pants: "#3a3a30" }), eq: { chest: "vestido", shoulders: "avental", feet: "botas-couro" }, x: 177, z: DZ - 128, face: 0, clip: N.sell, say: ["Quarenta pratos, quarenta colheres. Lavo todo dia.", "A porta não tem tranca. Foi de propósito."] },
  { id: "leoncio", name: "Leôncio", role: "Boticário da mata", novo: true, app: A({ beard: "long", hair: "swept", hair1: "#8a8078", hair2: "#c8beb4", skin: "#7a4a30", shirt: "#7a5a2a", pants: "#4a4030" }), eq: { chest: "tunica", shoulders: "avental", feet: "botas-couro" }, x: 203, z: DZ - 128, face: 0, clip: N.sell, say: ["Resina velha cura corte. Resina muito velha cura outra coisa, e eu não sei o quê.", "Não é mel. Já lamberam."] },
  { id: "filomena", name: "Filomena", role: "Neta do mestre de turma", novo: true, app: A({ female: true, hair: "swept", hair1: "#1e1a1c", hair2: "#4a3a40", skin: "#e0b090", shirt: "#8a4a3a", pants: "#4a3a30" }), eq: { chest: "gibao-couro", head: "chapeu-palha", feet: "botas-couro" }, x: 193, z: DZ - 110, face: 2.9, clip: N.talk, say: ["Terceiro prato, da esquerda. É o do meu avô.", "Esfriou de novo. Eu esquento."] },
  { id: "galdino", name: "Galdino", role: "Carroceiro", novo: true, app: A({ beard: "big", hair: "calvo", hair1: "#2a2020", hair2: "#4a3a38", skin: "#d8a07a", shirt: "#5a5a7a", pants: "#3a3a40" }), eq: { chest: "tunica", hands: "bracadeiras-couro", feet: "botas-couro", back: "capa-viagem" }, x: 209, z: DZ - 106, face: -0.6, clip: N.idle, say: ["Eu canto a viagem toda. Eles não gostam de música, graças a Deus.", "Na curva da torre eu canto mais alto."] },
  // ---- Vila da Penhora, nos Campos de Altamonte (sim/data/altamonte.ts)
  { id: "leocadia", name: "Leocádia", role: "Governanta do conde", novo: true, app: A({ female: true, hair: "braid", hair1: "#b8b4b0", hair2: "#f0ece6", skin: "#eab48e", shirt: "#2e3450", pants: "#26283a" }), eq: { chest: "vestido", feet: "botas-couro" }, x: 181, z: AZ + 341.6, face: 0.5, clip: N.idle, say: ["A do piano, a da prata, a da despensa, a do quarto dos meninos.", "Pó, nesta vila, é descaso."] },
  { id: "teobaldo", name: "Teobaldo", role: "Leiloeiro da Coroa", novo: true, app: A({ beard: "short", hair: "calvo", hair1: "#5a2e1a", hair2: "#a8643a", skin: "#f0c4a0", shirt: "#7a2a3a", pants: "#3a2e34" }), eq: { chest: "gibao-couro", feet: "botas-couro", back: "capa-viagem" }, x: 188, z: AZ + 325, face: 0.2, clip: N.talk, say: ["Dou-lhe uma! Dou-lhe duas! ... Ninguém?", "Cadeira com três pernas, dono com duas. Quem dá mais?", "O carimbo é da Coroa. A vergonha é minha."] },
  { id: "estevao", name: "Capitão Estevão", role: "Comanda os onze", novo: true, app: A({ beard: "short", hair: "short", hair1: "#3a3a40", hair2: "#8a8a94", skin: "#c88a60", shirt: "#2f55a8", pants: "#2e3240" }), eq: { ...GUARD_EQ, head: undefined }, x: 246, z: AZ + 309.6, face: 0, clip: N.guard, weapon: ["sword", 1, 1], say: ["Onze. Um dorme, dez olham.", "Sentido! ... Desculpe. Costume."] },
  { id: "filipa", name: "Filipa", role: "Boticária", novo: true, app: A({ female: true, hair: "swept", hair1: "#1e1a1c", hair2: "#4a3a40", skin: "#8a5638", shirt: "#4a7a6a", pants: "#33403c" }), eq: { chest: "vestido", shoulders: "avental", feet: "botas-couro" }, x: 184, z: AZ + 299, face: 0, clip: N.sell, say: ["Morde isto. Não, isto é o pano, a tabuinha é essa.", "Três pontos. Eu cobro dois."] },
  { id: "clemente", name: "Clemente", role: "Ferreiro", novo: true, app: A({ beard: "big", hair: "calvo", hair1: "#2a2020", hair2: "#5a4640", skin: "#7a4a30", shirt: "#5a4a3e", pants: "#3a342e" }), eq: { chest: "tunica", shoulders: "avental-couro", hands: "manoplas-aco", feet: "botas-couro" }, x: 168, z: AZ + 299, face: 0, clip: N.sell, say: ["Ferradura de pendurar na porta? Tenho oitenta.", "Fole velho, ferro novo."] },
  { id: "jacinta", name: "Jacinta", role: "Guarda da penhora", novo: true, app: A({ female: true, hair: "short", hair1: "#6a4a2a", hair2: "#a8804c", skin: "#eab48e", shirt: "#6a5a7a", pants: "#3e3646" }), eq: { chest: "tunica", hands: "bracadeiras-couro", feet: "botas-couro" }, x: 224, z: AZ + 299, face: 0, clip: N.idle, say: ["Lote sessenta e dois: um espelho. Ele não gosta de ser virado pra parede.", "Assine aqui. E aqui."] },
  { id: "isidoro", name: "Isidoro", role: "Falcoeiro", novo: true, app: A({ beard: "long", hair: "swept", hair1: "#8a8078", hair2: "#cfc6bc", skin: "#c88a60", shirt: "#5a6a3a", pants: "#4a4030" }), eq: { chest: "gibao-couro", hands: "manoplas-aco", legs: "calca-couro", feet: "botas-couro" }, x: 216, z: AZ + 332, face: 2.8, clip: N.idle, say: ["Aquele ali é a Duquesa. Ou a filha dela.", "A luva é grossa por causa da garra. E da saudade."] },
  { id: "gregorio", name: "Gregório", role: "Toureiro aposentado", novo: true, app: A({ beard: "short", hair: "none", hair1: "#c8c4c0", hair2: "#f4f0ec", skin: "#a86c48", shirt: "#a83a2a", pants: "#3a2a24" }), eq: { chest: "gibao-couro", head: "chapeu-palha", feet: "botas-couro", back: "capa-viagem" }, x: 197, z: AZ + 331, face: 0.9, clip: N.talk, say: ["Olé era pro touro, não era pra mim.", "Este joelho é do Trovão. Este outro, da Estrelinha."] },
  { id: "prudencia", name: "Prudência", role: "Tratadora do grifo", novo: true, app: A({ female: true, hair: "braid", hair1: "#a8682a", hair2: "#e0a45c", skin: "#f0c4a0", shirt: "#3a5a8a", pants: "#3a3a40" }), eq: { chest: "gibao-couro", hands: "manoplas-aco", legs: "calca-couro", feet: "botas-couro" }, x: 230, z: AZ + 341, face: 0.4, clip: N.idle, say: ["Lote trinta e três, vendido! Pra mim!", "Os falcões não chegam perto dele. Respeito."] },
  { id: "aniceto", name: "Aniceto", role: "Carroceiro", novo: true, app: A({ beard: "big", hair: "wild", hair1: "#4a3a2a", hair2: "#8a7258", skin: "#d8a07a", shirt: "#6a6a4e", pants: "#4a4438" }), eq: { chest: "gibao-couro", head: "chapeu-palha", feet: "botas-couro" }, x: 193, z: AZ + 339, face: -0.5, clip: N.idle, say: ["O ombro avisa quando vai chover. E quando vai ter flecha.", "A mula é minha. A carroça é do lote nove."] },
  { id: "custodia", name: "Custódia", role: "Cozinheira do rancho", novo: true, app: A({ female: true, hair: "braid", hair1: "#2a1e1a", hair2: "#5a443a", skin: "#7a4a30", shirt: "#c8783a", pants: "#4a3a34" }), eq: { chest: "vestido", head: "touca-padeiro", shoulders: "avental", feet: "botas-couro" }, x: 226, z: AZ + 331, face: -0.7, clip: N.sell, say: ["Mil pães por dia. Eu contava de cabeça.", "Tem mais. Raspe o fundo."] },
  { id: "ines", name: "Inês", role: "Criança", novo: true, app: { ...KID, hair1: "#a86a34", hair2: "#e0a868", shirt: "#6a9ad8", skin: "#f0c4a0" }, eq: { chest: "tunica" }, x: 200, z: AZ + 312, face: 0, clip: N.idle, scale: 0.7, path: [[196, AZ + 312], [186, AZ + 311], [176, AZ + 312], [188, AZ + 313], [212, AZ + 311], [228, AZ + 312], [214, AZ + 313]], speed: 3, say: ["Cento e doze! O balde também tem!", "Colei uma no gato. Ele não quis."] },
  // Seara: vilarejo dos Campos de Altamonte
  { id: "mafalda", name: "Mafalda", role: "Estalajadeira", novo: true, app: A({ female: true, hair: "swept", hair1: "#8a4a24", hair2: "#c87a44", skin: "#e8b48c", shirt: "#7a8a3a", pants: "#4a4430" }), eq: { chest: "vestido", shoulders: "avental", feet: "botas-couro" }, x: -214, z: AZ - 187, face: 0, clip: N.sell, say: ["Cama com colchão de palha nova. Palha não falta.", "Farda eu lavo, mas devolvo sem o brasão."] },
  { id: "zacarias", name: "Zacarias", role: "Boticário", novo: true, app: A({ beard: "long", hair: "calvo", hair1: "#6a6460", hair2: "#a8a098", skin: "#7a4a30", shirt: "#4a5a6a", pants: "#34383e" }), eq: { chest: "tunica", shoulders: "avental", feet: "botas-couro" }, x: -166, z: AZ - 175, face: 0, clip: N.sell, say: ["Aqui estaca dá mais serviço que espada.", "Beba devagar. Ninguém vai chamar pra formar fila."] },
  { id: "braulio", name: "Bráulio", role: "Ceifeiro", novo: true, app: A({ beard: "short", hair: "short", hair1: "#2a2020", hair2: "#54403a", skin: "#c08058", shirt: "#c89a4a", pants: "#5a4a34" }), eq: { chest: "tunica", head: "chapeu-palha", feet: "botas-couro" }, x: -204, z: AZ - 149, face: 0.6, clip: N.idle, say: ["Amanhã corta o de baixo. O de baixo amadurece primeiro.", "Acordo antes da corneta. Não tem corneta."] },
  { id: "domingas", name: "Domingas", role: "Carroceira", novo: true, app: A({ female: true, hair: "wild", hair1: "#1e1a1c", hair2: "#4a3e40", skin: "#8a5638", shirt: "#a83a4a", pants: "#3a3034" }), eq: { chest: "gibao-couro", head: "lenco-cabeca", feet: "botas-couro" }, x: -190, z: AZ - 148, face: -0.6, clip: N.idle, say: ["Galinheiro de luxo. Cerca do conde.", "Sal, prego e fofoca. O sal acabou."] },
  // ---- Bocaferro, nas Minas de Ferrovale (sim/data/ferrovale.ts)
  { id: "onofre", name: "Onofre", role: "Fiscal da Liga", novo: true, app: A({ beard: "short", hair: "swept", hair1: "#4a4440", hair2: "#9a928a", skin: "#eab48e", shirt: "#7a2a24", pants: "#3a2e30" }), eq: { chest: "gibao-couro", feet: "botas-couro", back: "capa-viagem" }, x: 217, z: GZ + 311, face: -0.4, clip: N.talk, say: ["Formulário azul é pra pedir o formulário branco.", "Multa. Multa. Aquele pombo também: multa."] },
  { id: "ivone", name: "Capitã Ivone", role: "Guarda o portão", novo: true, app: A({ female: true, hair: "short", hair1: "#2a1e1a", hair2: "#6a4a3a", skin: "#a86c48", shirt: "#8a2a24", pants: "#2e2a30" }), eq: { ...GUARD_EQ, head: undefined }, x: 241, z: GZ + 297, face: 0, clip: N.guard, weapon: ["sword", 1, 1], say: ["Pra fora pode. Pra dentro, depende de quem.", "Eles marcham melhor que a gente. Não conte pra ninguém."] },
  { id: "zuleica", name: "Zuleica", role: "Ferreira", novo: true, app: A({ female: true, hair: "braid", hair1: "#1e1a1c", hair2: "#4a3e40", skin: "#7a4a30", shirt: "#5a4a3e", pants: "#3a342e" }), eq: { chest: "tunica", shoulders: "avental-couro", hands: "manoplas-aco", feet: "botas-couro" }, x: 184, z: GZ + 287, face: 0, clip: N.sell, say: ["Bate, vira, bate. Quem fala no meio perde a conta.", "Lingote? Leve dois. Leve vinte."] },
  { id: "dorival", name: "Dorival", role: "Boticário", novo: true, app: A({ beard: "long", hair: "calvo", hair1: "#8a8078", hair2: "#d0c8be", skin: "#e8b48c", shirt: "#4a6a7a", pants: "#34383e" }), eq: { chest: "tunica", shoulders: "avental", feet: "botas-couro" }, x: 224, z: GZ + 287, face: 0, clip: N.sell, say: ["Uma colher de manhã. DE MANHÃ.", "Mel não cura. Mas quem reclama de mel?"] },
  { id: "zoraide", name: "Zoraide", role: "Estalajadeira", novo: true, app: A({ female: true, hair: "swept", hair1: "#8a8a90", hair2: "#d8d8e0", skin: "#eab48e", shirt: "#4a3a6a", pants: "#34303e" }), eq: { chest: "vestido", shoulders: "avental", feet: "botas-couro" }, x: 171, z: GZ + 319, face: 0, clip: N.sell, say: ["Boa noite! São dez da manhã, eu sei.", "Cortina dupla em todos os quartos. Fui eu que costurei."] },
  { id: "benedita", name: "Benedita", role: "Esposa de mineiro", novo: true, app: A({ female: true, hair: "braid", hair1: "#4a3a34", hair2: "#8a7468", skin: "#c88a60", shirt: "#6a4a5a", pants: "#3e3440" }), eq: { chest: "vestido", feet: "botas-couro" }, x: 243, z: GZ + 329, face: 0.3, clip: N.idle, say: ["Dois torrões. Ele gosta de dois torrões.", "Hoje a luz veio até a cerca."] },
  { id: "tiberio", name: "Tibério", role: "Carreteiro", novo: true, app: A({ beard: "big", hair: "short", hair1: "#5a4434", hair2: "#94785e", skin: "#d8a07a", shirt: "#4a5a7a", pants: "#3a3a44" }), eq: { chest: "gibao-couro", hands: "bracadeiras-couro", feet: "botas-couro" }, x: 201, z: GZ + 326, face: 1.2, clip: N.idle, say: ["Ôôôa. ... Desculpe, é costume.", "Ladeira se desce rezando."] },
  { id: "ildefonso", name: "Ildefonso", role: "Aguarda atendimento", novo: true, app: A({ beard: "long", hair: "wild", hair1: "#6a5a4a", hair2: "#b0a08c", skin: "#eab48e", shirt: "#7a7a6a", pants: "#4a4a44" }), eq: { chest: "tunica", feet: "botas-couro" }, x: 196, z: GZ + 327, face: 2.6, clip: N.idle, say: ["Quatro mil e doze. Está chegando.", "Guardei o seu lugar. Não, o meu. Guardei o meu."] },
  { id: "odete", name: "Odete", role: "Guarda do armazém", novo: true, app: A({ female: true, hair: "short", hair1: "#a8682a", hair2: "#e0a45c", skin: "#f0c4a0", shirt: "#6a6a4e", pants: "#3e3e34" }), eq: { chest: "tunica", hands: "bracadeiras-couro", feet: "botas-couro" }, x: 166, z: GZ + 287, face: 0, clip: N.idle, say: ["Assine. Date. Assine a data.", "Lacre inteiro, consciência inteira."] },
  { id: "marialva", name: "Marialva", role: "Tratadora do grifo", novo: true, app: A({ female: true, hair: "wild", hair1: "#7a2a1e", hair2: "#c85a3a", skin: "#e8b48c", shirt: "#8a2a24", pants: "#3a3a40" }), eq: { chest: "gibao-couro", hands: "manoplas-aco", legs: "calca-couro", feet: "botas-couro" }, x: 232, z: GZ + 339, face: 0.4, clip: N.idle, say: ["Lavo a pena dele com sabão de coco. Fica ofendido.", "Espirrou. Hoje não voa baixo."] },
  { id: "belarmino", name: "Belarmino", role: "Carroceiro", novo: true, app: A({ beard: "big", hair: "calvo", hair1: "#4a3a2a", hair2: "#8a7258", skin: "#a86c48", shirt: "#7a6a3a", pants: "#4a3a2a" }), eq: { chest: "gibao-couro", head: "chapeu-palha", feet: "botas-couro" }, x: 181, z: GZ + 339, face: -0.5, clip: N.idle, say: ["A mula era da mina. Ainda para na porta de todo mundo.", "O verde cobra menos. Mas eu chego."] },
  { id: "juca", name: "Juca", role: "Criança", novo: true, app: { ...KID, hair1: "#2a1e1a", hair2: "#5a443a", shirt: "#c8783a", skin: "#c88a60" }, eq: { chest: "tunica" }, x: 198, z: GZ + 311, face: 0, clip: N.idle, scale: 0.7, path: [[194, GZ + 311], [184, GZ + 307], [172, GZ + 306], [186, GZ + 308], [212, GZ + 309], [224, GZ + 311], [210, GZ + 310]], speed: 3, say: ["Eu sou a Broca! Vrrrrrr!", "Quem pisar na pedra preta perde!"] },
  // Toco Aceso: vilarejo dos goblins que saíram do turno
  { id: "caldo", name: "Caldo", role: "Cozinheiro da Sopa do Turno", novo: true, corpo: "goblin-caldo", app: A({}), eq: {}, x: -228, z: GZ - 119, face: 0, clip: N.idle, say: ["Quem riu? Alguém riu.", "Colher emprestada tem nome no cabo."] },
  { id: "mofa", name: "Mofa", role: "Boticária de cogumelo", novo: true, corpo: "goblin-mofa", app: A({}), eq: {}, x: -184, z: GZ - 119, face: 0, clip: N.idle, say: ["Agite antes. Agitou? Agora agite depois.", "O amarelo não é de comer. É de conversar."] },
  { id: "parafuso", name: "Parafuso", role: "Feitor aposentado", novo: true, corpo: "goblin-parafuso", app: A({}), eq: {}, x: -199, z: GZ - 102, face: 0.4, clip: N.idle, say: ["São nove e... não. Não vou olhar.", "Aprovado! Desculpe. Força do hábito."] },
  { id: "fagulha", name: "Vovó Fagulha", role: "Ex-chefe do estopim", novo: true, corpo: "goblin-fagulha", app: A({}), eq: {}, x: -212, z: GZ - 94, face: 0.2, clip: N.idle, say: ["O QUÊ?", "Setenta anos, dez dedos. Conte. Eu contei."] },
  { id: "dois-cartoes", name: "Dois-Cartões", role: "Transporte", novo: true, corpo: "goblin-cartoes", app: A({}), eq: {}, x: -190, z: GZ - 92, face: -0.6, clip: N.idle, say: ["Atrasado, mas com recibo.", "Olha pros dois lados. Depois olha de novo. Depois corre."] },
  { id: "migalha", name: "Migalha", role: "Criança", novo: true, corpo: "goblin-migalha", app: A({}), eq: {}, x: -208, z: GZ - 99, face: 0, clip: N.idle, path: [[-210, GZ - 99], [-218, GZ - 98], [-224, GZ - 106], [-214, GZ - 104], [-200, GZ - 100], [-194, GZ - 96], [-204, GZ - 96]], speed: 2.2, say: ["Bati ponto na árvore!", "Você é grande porque comeu devagar?"] },
  // ---- Sombra Grande, na Garganta dos Saqueadores (sim/data/garganta.ts)
  { id: "malaquias", name: "Malaquias", role: "Guarda da sombra", novo: true, app: A({ beard: "long", hair: "calvo", hair1: "#c8c4bc", hair2: "#f4f0e8", skin: "#8a5638", shirt: "#c0a67c", pants: "#5a4030" }), eq: { chest: "tunica", back: "capa-viagem", feet: "botas-couro" }, x: 36, z: KZ + -284, face: 0.4, clip: N.talk, say: ["São três da tarde. A pedra está dizendo, não eu.", "Chegue pra cá um passo. Isso. Agora você está na cidade."] },
  { id: "zaira", name: "Zaíra", role: "Aguadeira", novo: true, app: A({ female: true, hair: "braid", hair1: "#1e1618", hair2: "#4a3a3c", skin: "#a86c48", shirt: "#1c6470", pants: "#4a3a30" }), eq: { chest: "vestido", feet: "botas-couro" }, x: 22, z: KZ + -284, face: 0.2, clip: N.idle, say: ["A jarra marca o lugar. Se mexer na jarra de alguém, mexeu com a família.", "Hoje subiu dois dedos. Dois! Eu quase bati palma."] },
  { id: "faruk", name: "Faruk", role: "Ferreiro", novo: true, app: A({ beard: "big", hair: "short", hair1: "#2a201c", hair2: "#6a5444", skin: "#8a5638", shirt: "#5a4438", pants: "#3e322a" }), eq: { chest: "tunica", shoulders: "avental-couro", hands: "manoplas-aco", feet: "botas-couro" }, x: 55, z: KZ + -296, face: 0, clip: N.sell, say: ["Lâmina curva corta indo e voltando. Igual conversa de cunhado.", "Não preciso de fornalha ao meio-dia. Ponho o ferro no telhado."] },
  { id: "soraia", name: "Soraia", role: "Boticária", novo: true, app: A({ female: true, hair: "swept", hair1: "#5a2a1c", hair2: "#a8583a", skin: "#c98d68", shirt: "#bd7c26", pants: "#4a3a34" }), eq: { chest: "vestido", shoulders: "avental", feet: "botas-couro" }, x: 9, z: KZ + -296, face: 0, clip: N.sell, say: ["Mordida de serpe? Mostre. …Essa não é de serpe. Essa é de gente.", "Beba devagar. O remédio é metade água, e a água é a parte cara."] },
  { id: "fatima", name: "Fátima", role: "Dona da casa de chá", novo: true, app: A({ female: true, hair: "short", hair1: "#8a827a", hair2: "#dcd4c8", skin: "#a86c48", shirt: "#96281f", pants: "#3a2e34" }), eq: { chest: "vestido", shoulders: "avental", feet: "botas-couro" }, x: -10, z: KZ + -296, face: 0, clip: N.sell, say: ["Primeiro o chá. Depois o quarto. Depois o que você veio perguntar.", "Três xícaras: uma amarga, uma doce e uma que você paga."] },
  { id: "nadir", name: "Nadir", role: "Oleira", novo: true, app: A({ female: true, hair: "wild", hair1: "#3a2a22", hair2: "#8a6a50", skin: "#7a4a30", shirt: "#a8603a", pants: "#4e3a2c" }), eq: { chest: "tunica", hands: "bracadeiras-couro", feet: "botas-couro" }, x: 60, z: KZ + -334, face: 0, clip: N.idle, say: ["Jarra boa sua. Se não sua, está mentindo.", "Esta aqui saiu torta. Eu gosto mais dela."] },
  { id: "baltazar", name: "Baltazar", role: "Guarda do armazém", novo: true, app: A({ beard: "short", hair: "calvo", hair1: "#3a302a", hair2: "#7a6a5c", skin: "#c08058", shirt: "#6a5a3c", pants: "#3a342a" }), eq: { chest: "tunica", hands: "bracadeiras-couro", feet: "botas-couro" }, x: 74, z: KZ + -296, face: 0, clip: N.idle, say: ["Tudo aqui já foi roubado uma vez. Agora está guardado.", "Não pergunto de onde veio. Só pergunto quantos quilos."] },
  { id: "leila", name: "Leila", role: "Tratadora do grifo", novo: true, app: A({ female: true, hair: "braid", hair1: "#2a1e1a", hair2: "#6a4c3a", skin: "#8a5638", shirt: "#d0523c", pants: "#3a3a40" }), eq: { chest: "gibao-couro", hands: "manoplas-aco", legs: "calca-couro", feet: "botas-couro" }, x: -16, z: KZ + -258, face: 0.4, clip: N.idle, say: ["Ele sobe no ar quente sem bater asa. Preguiçoso. Lindo e preguiçoso.", "Não olhe pra baixo na hora da garganta. Ele olha, e aí vai ver de perto."] },
  { id: "jamil", name: "Jamil", role: "Tropeiro", novo: true, app: A({ beard: "short", hair: "swept", hair1: "#1e1818", hair2: "#4a3e38", skin: "#a86c48", shirt: "#c0a67c", pants: "#6a4a34" }), eq: { chest: "gibao-couro", head: "chapeu-palha", feet: "botas-couro" }, x: 70, z: KZ + -262, face: -0.6, clip: N.idle, say: ["Pago pedágio pra três bandos diferentes. Um deles me dá recibo.", "Viagem boa é a que ninguém conta depois."] },
  { id: "yara", name: "Yara", role: "Criança", novo: true, app: { ...KID, hair1: "#1e1618", hair2: "#4a3630", shirt: "#2f8a94", skin: "#a86c48" }, eq: { chest: "tunica" }, x: 34, z: KZ + -272, face: 0, clip: N.idle, scale: 0.7, path: [[34, KZ - 272], [20, KZ - 275], [6, KZ - 273], [16, KZ - 270], [34, KZ - 268], [50, KZ - 272], [62, KZ - 275], [48, KZ - 270]], speed: 3, say: ["Eu corro atrás da sombra e NUNCA alcanço o fim dela!", "O moço das quatro armas me deu água uma vez. Não conta pra ninguém."] },
  // Vau Seco: a balsa ficou, o rio não
  { id: "omar", name: "Omar", role: "Barqueiro", novo: true, app: A({ beard: "long", hair: "swept", hair1: "#8a8078", hair2: "#e0d8cc", skin: "#7a4a30", shirt: "#1c6470", pants: "#4a4038" }), eq: { chest: "tunica", feet: "botas-couro" }, x: -219, z: KZ + 118, face: 0.2, clip: N.talk, say: ["Balsa sai às seis. Faz trinta anos que não tem rio, mas às seis eu estou aqui.", "Rio volta. Não é promessa, é costume dele."] },
  { id: "salome", name: "Salomé", role: "Ervanária", novo: true, app: A({ female: true, hair: "braid", hair1: "#6a625c", hair2: "#c8c0b4", skin: "#c08058", shirt: "#7c8a4a", pants: "#4a4230" }), eq: { chest: "vestido", shoulders: "avental" }, x: -206, z: KZ + 74, face: 0, clip: N.sell, say: ["Planto dentro da jarra. A raiz não sabe que está num deserto. Não conte.", "Hortelã pra garganta, babosa pro sol, e paciência pro resto."] },
  { id: "hassan", name: "Hassan", role: "Estalajadeiro", novo: true, app: A({ beard: "big", hair: "calvo", hair1: "#2a221e", hair2: "#6a5a4c", skin: "#a86c48", shirt: "#bd7c26", pants: "#3a342e" }), eq: { chest: "tunica", shoulders: "avental" }, x: -245, z: KZ + 74, face: 0, clip: N.sell, say: ["Uma cama, uma vela e meia caneca. A outra metade é do vizinho.", "De noite faz frio. Ninguém acredita, todo mundo treme."] },
  { id: "amina", name: "Amina", role: "Tropeira", novo: true, app: A({ female: true, hair: "short", hair1: "#241a18", hair2: "#5a4438", skin: "#8a5638", shirt: "#96281f", pants: "#4a382c" }), eq: { chest: "gibao-couro", hands: "bracadeiras-couro" }, x: -200, z: KZ + 118, face: 0.4, clip: N.idle, say: ["Subo pra Sombra Grande antes do sol. Depois dele, nem eu.", "Já fui assaltada nove vezes. Da décima, eu que cobrei."] },
  // ---- Trinta e Uma, na Subida do Passo (sim/data/passo.ts)
  { id: "honorato", name: "Honorato", role: "Mestre da Conta", novo: true, app: A({ beard: "long", hair: "calvo", hair1: "#b8b4ac", hair2: "#f0ece4", skin: "#c98d68", shirt: "#6a4a38", pants: "#3a3a44" }), eq: { chest: "gibao-couro", feet: "botas-couro", back: "capa-viagem" }, x: 52, z: NZ + 296, face: 0.2, clip: N.talk, say: ["Trinta e uma subiram. Dez desceram. Eu sei contar.", "Lenha pra noventa e quatro noites. Ontem era noventa e cinco."] },
  { id: "zenaide", name: "Zenaide", role: "Vigia da subida", novo: true, app: A({ female: true, hair: "braid", hair1: "#2a201c", hair2: "#6a5040", skin: "#8a5638", shirt: "#c8602a", pants: "#2e3440" }), eq: { ...GUARD_EQ, head: undefined }, x: 66, z: NZ + 262, face: 3.0, clip: N.guard, weapon: ["staff", 11, null], say: ["Fale baixo daqui pra cima. Não é por educação.", "Mão na corda, pé no mourão, e boca fechada."] },
  { id: "hortensia", name: "Hortênsia", role: "Ferreira", novo: true, app: A({ female: true, hair: "short", hair1: "#a84a24", hair2: "#e08a4a", skin: "#eab48e", shirt: "#5a4a3e", pants: "#3a342e" }), eq: { chest: "tunica", shoulders: "avental-couro", hands: "manoplas-aco", feet: "botas-couro" }, x: 85, z: NZ + 288, face: 0, clip: N.sell, say: ["Chegue perto da forja. Todo mundo chega. Ninguém compra nada.", "Ferro frio quebra. Gente também. Eu esquento os dois."] },
  { id: "hipolito", name: "Hipólito", role: "Boticário", novo: true, app: A({ beard: "short", hair: "swept", hair1: "#4a4440", hair2: "#8a847c", skin: "#e0a880", shirt: "#2f5a6a", pants: "#34383e" }), eq: { chest: "tunica", shoulders: "avental", feet: "botas-couro" }, x: 39, z: NZ + 288, face: 0, clip: N.sell, say: ["Mostre os dedos. Dez? Ótimo. Continue assim.", "Poção não esquenta. Mas a mão que segura, sim."] },
  { id: "benvinda", name: "Benvinda", role: "Estalajadeira", novo: true, app: A({ female: true, hair: "swept", hair1: "#8a8078", hair2: "#d4ccc0", skin: "#a86c48", shirt: "#a84a38", pants: "#34303e" }), eq: { chest: "vestido", shoulders: "avental", feet: "botas-couro" }, x: 20, z: NZ + 288, face: 0, clip: N.sell, say: ["Três cobertores por cama. O quarto é seu, o quarto cobertor é extra.", "Sopa! Hoje tem nabo. Amanhã tem nabo. Ontem, adivinhe."] },
  { id: "valdomiro", name: "Valdomiro", role: "Mestre de trenó", novo: true, app: A({ beard: "big", hair: "wild", hair1: "#6a4a2a", hair2: "#b08a58", skin: "#c98d68", shirt: "#7a94a0", pants: "#4a3a2c" }), eq: { chest: "tunica", hands: "bracadeiras-couro", feet: "botas-couro" }, x: 90, z: NZ + 250, face: 0, clip: N.idle, say: ["Trenó bom é o que para. Descer, qualquer um desce.", "Fiz o primeiro com sete anos. Ainda está lá em cima, em algum lugar."] },
  { id: "amadeu", name: "Amadeu", role: "Guarda do armazém", novo: true, app: A({ beard: "short", hair: "short", hair1: "#2a2420", hair2: "#5a4c40", skin: "#7a4a30", shirt: "#5a6a4a", pants: "#3e3e34" }), eq: { chest: "tunica", hands: "bracadeiras-couro", feet: "botas-couro" }, x: 104, z: NZ + 288, face: 0, clip: N.idle, say: ["Guardo tudo, menos comida. Comida eu também guardo, mas onde eu não digo.", "Aqui dentro nada estraga. É o lado bom do frio. É o único."] },
  { id: "rosalina", name: "Rosalina", role: "Tratadora do grifo", novo: true, app: A({ female: true, hair: "wild", hair1: "#c8a05a", hair2: "#f0dca4", skin: "#e8b48c", shirt: "#6a4a38", pants: "#3a3a40" }), eq: { chest: "gibao-couro", hands: "manoplas-aco", legs: "calca-couro", feet: "botas-couro" }, x: 14, z: NZ + 326, face: 0.4, clip: N.idle, say: ["Aqui ele voa por baixo da nuvem. Por cima, só ele sabe voltar.", "Ele adora neve. Rola nela. Eu finjo que não vi, por ele."] },
  { id: "adalberto", name: "Adalberto", role: "Carroceiro", novo: true, app: A({ beard: "big", hair: "short", hair1: "#3a3430", hair2: "#7a7068", skin: "#a86c48", shirt: "#8a6a4a", pants: "#4a3a2a" }), eq: { chest: "gibao-couro", head: "chapeu-palha", feet: "botas-couro" }, x: 98, z: NZ + 330, face: -0.6, clip: N.idle, say: ["Carroça até aqui. Daqui pra cima, trenó. Lá em cima, joelho.", "A mula ficou na Floresta. Ela tem mais juízo que eu."] },
  { id: "tito", name: "Tito", role: "Criança", novo: true, app: { ...KID, hair1: "#5a3a24", hair2: "#9a6a44", shirt: "#d8703a", skin: "#c98d68" }, eq: { chest: "tunica" }, x: 62, z: NZ + 312, face: 0, clip: N.idle, scale: 0.7, path: [[64, NZ + 308], [50, NZ + 311], [36, NZ + 308], [48, NZ + 306], [64, NZ + 312], [80, NZ + 309], [90, NZ + 307], [76, NZ + 306]], speed: 3, say: ["Eu sei apitar igual ao berrante! Mas não pode. Mas eu sei!", "Fiz um boneco de neve. De manhã ele estava virado pro outro lado."] },
  // Última Brasa: a vila que não deixa apagar
  { id: "aristides", name: "Aristides", role: "Guarda do fogo", novo: true, app: A({ beard: "long", hair: "swept", hair1: "#8a8480", hair2: "#dcd8d0", skin: "#8a5638", shirt: "#8a4a34", pants: "#3e3440" }), eq: { chest: "tunica", back: "capa-viagem", feet: "botas-couro" }, x: -209, z: NZ + -89, face: 0.6, clip: N.talk, say: ["Quarenta anos de turno. O fogo dorme quando eu durmo, e eu não durmo.", "Não sopre. Ela não gosta. Só chegue perto e fique."] },
  { id: "gertrudes", name: "Gertrudes", role: "Dona da estufa", novo: true, app: A({ female: true, hair: "braid", hair1: "#3a2a20", hair2: "#7a5a44", skin: "#c08058", shirt: "#5a8a4a", pants: "#4a4230" }), eq: { chest: "vestido", shoulders: "avental" }, x: -194, z: NZ + -128, face: 0, clip: N.sell, say: ["Couve debaixo de vidro. Cresce torta, mas cresce.", "Feche a porta! O verão está aqui dentro e ele foge."] },
  { id: "abelardo", name: "Abelardo", role: "Estalajadeiro", novo: true, app: A({ beard: "big", hair: "calvo", hair1: "#5a3a24", hair2: "#a07048", skin: "#e0a880", shirt: "#a86a3a", pants: "#34403e" }), eq: { chest: "tunica", shoulders: "avental" }, x: -233, z: NZ + -128, face: 0, clip: N.sell, say: ["Aqui se dorme por turno. O seu é das três às seis.", "A cama está quente. Alguém acabou de sair dela. É assim que funciona."] },
  { id: "firmina", name: "Firmina", role: "Trenozeira", novo: true, app: A({ female: true, hair: "short", hair1: "#1e1a1c", hair2: "#4a4044", skin: "#7a4a30", shirt: "#4a6a7a", pants: "#3a3a34" }), eq: { chest: "gibao-couro", hands: "bracadeiras-couro" }, x: -190, z: NZ + -93, face: 0.4, clip: N.idle, say: ["Descer leva dez minutos. Subir leva o dia. Eu cobro igual.", "Segure firme, incline junto e não grite. Principalmente não grite."] },
  // ---- Maré Baixa, nas Salinas Mortas (sim/data/salinas.ts)
  { id: "jurandir", name: "Jurandir", role: "Mestre do Porto", novo: true, app: A({ beard: "long", hair: "swept", hair1: "#9a948c", hair2: "#e4dfd4", skin: "#a86c48", shirt: "#2e4a68", pants: "#3a3a44" }), eq: { chest: "gibao-couro", feet: "botas-couro", back: "capa-viagem" }, x: 309, z: SZ + 207, face: -0.3, clip: N.talk, say: ["Preamar às seis e doze! Preparem os cabos!", "Hoje ela não veio. Amanhã é outra maré."] },
  { id: "veridiana", name: "Veridiana", role: "Vigia do cais", novo: true, app: A({ female: true, hair: "short", hair1: "#1e1a1c", hair2: "#4a3e40", skin: "#7a4a30", shirt: "#a84a38", pants: "#2e3440" }), eq: { ...GUARD_EQ, head: undefined }, x: 256, z: SZ + 207, face: -1.4, clip: N.guard, weapon: ["staff", 11, null], say: ["Nada no horizonte. Nada, e um pouco de sal.", "Se um deles voltar andando, me chame antes de abraçar."] },
  { id: "leopoldina", name: "Leopoldina", role: "Ferreira", novo: true, app: A({ female: true, hair: "braid", hair1: "#8a3a1e", hair2: "#c87040", skin: "#e0a880", shirt: "#5a4a3e", pants: "#3a342e" }), eq: { chest: "tunica", shoulders: "avental-couro", hands: "manoplas-aco", feet: "botas-couro" }, x: 325, z: SZ + 181, face: 0, clip: N.sell, say: ["Aqui, ferro que descansa vira pó. Use o seu.", "Âncora eu tenho. Âncora eu tenho muita."] },
  { id: "salustiano", name: "Salustiano", role: "Boticário", novo: true, app: A({ beard: "short", hair: "calvo", hair1: "#6a6058", hair2: "#a89c90", skin: "#eab48e", shirt: "#3a6a6a", pants: "#34383e" }), eq: { chest: "tunica", shoulders: "avental", feet: "botas-couro" }, x: 290, z: SZ + 181, face: 0, clip: N.sell, say: ["Beba água. É a receita e é a consulta.", "Sal na ferida arde. Sal NELES também, já reparou?"] },
  { id: "anastacia", name: "Anastácia", role: "Estalajadeira", novo: true, app: A({ female: true, hair: "swept", hair1: "#3a2a20", hair2: "#7a5a44", skin: "#c88a60", shirt: "#3a6a88", pants: "#34303e" }), eq: { chest: "vestido", shoulders: "avental", feet: "botas-couro" }, x: 271, z: SZ + 181, face: 0, clip: N.sell, say: ["O quarto tem vista pro mar. É só ter paciência.", "Peixe? Tem. Da safra velha. Está perfeito, e eu não gosto disso."] },
  { id: "dionisio", name: "Dionísio", role: "Mestre de velas", novo: true, app: A({ beard: "big", hair: "wild", hair1: "#c8a05a", hair2: "#f0d49a", skin: "#e8b48c", shirt: "#d8ccb0", pants: "#5a4a3a" }), eq: { chest: "tunica", hands: "bracadeiras-couro", feet: "botas-couro" }, x: 273, z: SZ + 216, face: 0, clip: N.idle, say: ["Trezentas velas prontas. Falta quem sopre.", "Vela dobrada mofa. Eu abro todas de manhã e dobro todas de noite."] },
  { id: "evaristo", name: "Evaristo", role: "Alfandegário", novo: true, app: A({ beard: "short", hair: "swept", hair1: "#2a2420", hair2: "#5a4c40", skin: "#a86c48", shirt: "#4a5a6a", pants: "#3e3e34" }), eq: { chest: "tunica", hands: "bracadeiras-couro", feet: "botas-couro" }, x: 343, z: SZ + 181, face: 0, clip: N.idle, say: ["Declara alguma coisa? Eu declaro que hoje está bonito.", "Três vias. Uma fica, uma vai, e uma era pro navio."] },
  { id: "marinalva", name: "Marinalva", role: "Tratadora do grifo", novo: true, app: A({ female: true, hair: "wild", hair1: "#1e1a1c", hair2: "#5a4a50", skin: "#8a5638", shirt: "#3a6a88", pants: "#3a3a40" }), eq: { chest: "gibao-couro", hands: "manoplas-aco", legs: "calca-couro", feet: "botas-couro" }, x: 336, z: SZ + 234, face: 0.4, clip: N.idle, say: ["De cima dá pra ver onde a água acabava. É uma linha só, comprida.", "Ele lambe o chão. Todo dia. Já desisti."] },
  { id: "cesario", name: "Cesário", role: "Carroceiro", novo: true, app: A({ beard: "big", hair: "short", hair1: "#5a5048", hair2: "#94887a", skin: "#c08058", shirt: "#8a6a4a", pants: "#4a3a2a" }), eq: { chest: "gibao-couro", head: "chapeu-palha", feet: "botas-couro" }, x: 350, z: SZ + 208, face: -0.4, clip: N.idle, say: ["Eu era remador. A carroça enjoa menos.", "Roda no sal canta. Escute."] },
  { id: "miuda", name: "Miúda", role: "Criança", novo: true, app: { ...KID, female: true, hair1: "#2a1e1a", hair2: "#5a4438", shirt: "#e0c060", skin: "#a86c48" }, eq: { chest: "tunica" }, x: 300, z: SZ + 205, face: 0, clip: N.idle, scale: 0.7, path: [[296, SZ + 206], [286, SZ + 203], [274, SZ + 202], [262, SZ + 203], [276, SZ + 206], [296, SZ + 202], [312, SZ + 202]], speed: 3, say: ["Eu nunca vi o mar. O meu avô desenhou. É azul e não acaba no papel.", "Mil duzentas e quatro conchas!"] },
  // Poço Doce: a única água que se bebe
  { id: "conceicao", name: "Conceição", role: "Dona do poço", novo: true, app: A({ female: true, hair: "braid", hair1: "#a8a098", hair2: "#e8e2d8", skin: "#7a4a30", shirt: "#4a8a9a", pants: "#3e3440" }), eq: { chest: "vestido", shoulders: "avental" }, x: -230, z: SZ + -24, face: -0.4, clip: N.talk, say: ["Uma caneca. Duas, se você chorou hoje.", "Escute ela bater lá embaixo. Ainda tem."] },
  { id: "iracema", name: "Iracema", role: "Horteleira", novo: true, app: A({ female: true, hair: "short", hair1: "#4a2a1a", hair2: "#8a5a3a", skin: "#c08058", shirt: "#6a8a3a", pants: "#4a4230" }), eq: { chest: "tunica", shoulders: "avental", head: "chapeu-palha" }, x: -204, z: SZ + -23, face: 0, clip: N.sell, say: ["Alface não gosta de sal. Alface não gosta de nada. Eu gosto dela.", "Pode pisar. Aí não. Aí também não."] },
  { id: "ubaldo", name: "Ubaldo", role: "Estalajadeiro", novo: true, app: A({ beard: "big", hair: "calvo", hair1: "#7a3a1e", hair2: "#c07040", skin: "#e0a880", shirt: "#8a5a4a", pants: "#34403e" }), eq: { chest: "tunica", shoulders: "avental" }, x: -238, z: SZ + -50, face: 0, clip: N.sell, say: ["Banho não temos. Temos um pano e boa vontade.", "O segredo da sopa? Água. É caríssima."] },
  { id: "otaviano", name: "Otaviano", role: "Carroceiro de água", novo: true, app: A({ beard: "short", hair: "wild", hair1: "#3a3430", hair2: "#7a7068", skin: "#8a5638", shirt: "#5a7a8a", pants: "#3a3a34" }), eq: { chest: "gibao-couro" }, x: -212, z: SZ + -10, face: 0.6, clip: N.idle, say: ["Doze barris por dia. Onze chegam. Um eu dou pro cavalo, que não existe mais.", "Devagar, que derrama."] },
  // ---- Marco Zero, na Floresta Funda (sim/data/floresta.ts)
  { id: "leopoldo", name: "Leopoldo", role: "Medidor-Mor", novo: true, app: A({ beard: "long", hair: "swept", hair1: "#8a8078", hair2: "#d8d0c4", skin: "#e0a880", shirt: "#a8362a", pants: "#4a4238" }), eq: { chest: "gibao-couro", feet: "botas-couro", back: "capa-viagem" }, x: -46, z: HZ + 312, face: 0.4, clip: N.talk, say: ["Quarenta e um metros. Ontem eram trinta e nove. Anotem os dois.", "Este ano fecha. Eu sinto."] },
  { id: "severa", name: "Severa", role: "Guarda o norte", novo: true, app: A({ female: true, hair: "short", hair1: "#2a1e1a", hair2: "#6a4a3a", skin: "#8a5638", shirt: "#7a3a2a", pants: "#2e3428" }), eq: { ...GUARD_EQ, head: undefined }, x: -17, z: HZ + 276, face: 3.0, clip: N.guard, weapon: ["staff", 11, null], say: ["Aquela ali não estava ali.", "Se ela der um passo, me avise. Se der dois, corra."] },
  { id: "heraldo", name: "Heraldo", role: "Ferreiro", novo: true, app: A({ beard: "big", hair: "calvo", hair1: "#5a3a24", hair2: "#94683e", skin: "#c88a60", shirt: "#5a4a3e", pants: "#3a342e" }), eq: { chest: "tunica", shoulders: "avental-couro", hands: "manoplas-aco", feet: "botas-couro" }, x: -12, z: HZ + 291, face: 0, clip: N.sell, say: ["Elo por elo. São mil e duzentos.", "Prego não vendo. Aqui ninguém mais tem coragem."] },
  { id: "eustaquio", name: "Eustáquio", role: "Boticário", novo: true, app: A({ beard: "short", hair: "swept", hair1: "#3a4a3a", hair2: "#7a8a6a", skin: "#eab48e", shirt: "#3a6a5a", pants: "#34383e" }), eq: { chest: "tunica", shoulders: "avental", feet: "botas-couro" }, x: -61, z: HZ + 291, face: 0, clip: N.sell, say: ["Arranhão de galho eu lavo com chá do próprio galho. Ele se arrepende.", "Dose? Um dedo. O meu, não o seu."] },
  { id: "generosa", name: "Generosa", role: "Estalajadeira", novo: true, app: A({ female: true, hair: "braid", hair1: "#7a3a1e", hair2: "#c07040", skin: "#e8b48c", shirt: "#4a6a3a", pants: "#34303e" }), eq: { chest: "vestido", shoulders: "avental", feet: "botas-couro" }, x: -84, z: HZ + 291, face: 0, clip: N.sell, say: ["A cama tem um metro e meio. A placa avisa.", "Quem quiser janela, que chegue cedo: ela troca de parede."] },
  { id: "gaudencio", name: "Gaudêncio", role: "Talha marcos", novo: true, app: A({ beard: "big", hair: "short", hair1: "#6a6460", hair2: "#aca49c", skin: "#d8a07a", shirt: "#7a7468", pants: "#4a4640" }), eq: { chest: "tunica", shoulders: "avental-couro", hands: "bracadeiras-couro", feet: "botas-couro" }, x: -78, z: HZ + 315, face: 0, clip: N.idle, say: ["Número eu faço. Olho, nunca fiz.", "Este voltou ontem. Molhado."] },
  { id: "ambrosio", name: "Ambrósio", role: "Guarda do depósito", novo: true, app: A({ beard: "short", hair: "calvo", hair1: "#3a2a20", hair2: "#6a5040", skin: "#a86c48", shirt: "#5a5a6a", pants: "#3e3e34" }), eq: { chest: "tunica", hands: "bracadeiras-couro", feet: "botas-couro" }, x: 9, z: HZ + 291, face: 0, clip: N.idle, say: ["O que entra aqui, eu meço. O que sai, também.", "Doze metros de prateleira. Hoje."] },
  { id: "tomazia", name: "Tomázia", role: "Tratadora do grifo", novo: true, app: A({ female: true, hair: "wild", hair1: "#a8682a", hair2: "#e0a45c", skin: "#f0c4a0", shirt: "#a8362a", pants: "#3a3a40" }), eq: { chest: "gibao-couro", hands: "manoplas-aco", legs: "calca-couro", feet: "botas-couro" }, x: -7, z: HZ + 333, face: 0.4, clip: N.idle, say: ["Ele só pousa em árvore morta. Confere duas vezes.", "Achei folha na pena dele. Folha não chega tão alto."] },
  { id: "nicanor", name: "Nicanor", role: "Carroceiro", novo: true, app: A({ beard: "big", hair: "short", hair1: "#4a3a2a", hair2: "#8a7258", skin: "#c08058", shirt: "#8a7a4a", pants: "#4a3a2a" }), eq: { chest: "gibao-couro", head: "chapeu-palha", feet: "botas-couro" }, x: -14, z: HZ + 327, face: -0.4, clip: N.idle, say: ["A estrada é a mesma. O que muda é onde ela passa.", "Cavalo bom fecha o olho e vai."] },
  { id: "tico", name: "Tico", role: "Criança", novo: true, app: { ...KID, hair1: "#5a3a1e", hair2: "#a8743e", shirt: "#c8382a", skin: "#e0a880" }, eq: { chest: "tunica" }, x: -56, z: HZ + 309, face: 0, clip: N.idle, scale: 0.7, path: [[-62, HZ + 306], [-72, HZ + 303], [-60, HZ + 303], [-44, HZ + 303], [-30, HZ + 306], [-20, HZ + 304], [-42, HZ + 306]], speed: 3, say: ["Um, dois, três, árvore!", "Eu tenho um metro e doze! Ontem eu tinha um e onze!"] },
  // Fala Baixa: aqui se planta uma pra cada uma que caiu
  { id: "silverio", name: "Silvério", role: "Semeador", novo: true, app: A({ beard: "long", hair: "calvo", hair1: "#a8a098", hair2: "#e4dcd0", skin: "#8a5638", shirt: "#6a7a3a", pants: "#4a4230" }), eq: { chest: "tunica", head: "chapeu-palha" }, x: 208, z: HZ + -105, face: 0.4, clip: N.idle, say: ["(bem baixinho) Bom dia.", "Duas mil e quatro. Faltam as outras."] },
  { id: "jacira", name: "Jacira", role: "Guarda-sementes", novo: true, app: A({ female: true, hair: "braid", hair1: "#1e1a1c", hair2: "#4a3e40", skin: "#7a4a30", shirt: "#7a5a8a", pants: "#3e3440" }), eq: { chest: "vestido", shoulders: "avental" }, x: 216, z: HZ + -131, face: 0, clip: N.sell, say: ["Semente é a única coisa que esta floresta aceita de volta.", "Não sacuda. Ela está dormindo."] },
  { id: "cece", name: "Cecé", role: "Estalajadeira", novo: true, app: A({ female: true, hair: "swept", hair1: "#8a8a90", hair2: "#d8d8e0", skin: "#eab48e", shirt: "#5a7a5a", pants: "#34403e" }), eq: { chest: "vestido", shoulders: "avental" }, x: 172, z: HZ + -127, face: 0, clip: N.sell, say: ["(aponta a cama) (aponta o preço) (sorri)", "Se for roncar, tem uma tábua pra morder."] },
  { id: "aristeu", name: "Aristeu", role: "Carroceiro", novo: true, app: A({ beard: "short", hair: "wild", hair1: "#3a2a20", hair2: "#6a5040", skin: "#c88a60", shirt: "#4a5a4a", pants: "#3a3a34" }), eq: { chest: "gibao-couro" }, x: 174, z: HZ + -98, face: 0.6, clip: N.idle, say: ["Roda forrada, casco forrado. Só o meu joelho faz barulho.", "Subiu? Segure. Eu não aviso, eu cutuco."] },
  // Tabuado: vilarejo do Brejo Fundo
  { id: "doralice", name: "Doralice", role: "Estalajadeira", novo: true, app: A({ female: true, hair: "swept", hair1: "#2a1e1a", hair2: "#5a443a", skin: "#8a5638", shirt: "#a8583a", pants: "#4a3a34" }), eq: { chest: "vestido", shoulders: "avental", feet: "botas-couro" }, x: 284, z: FZ + 122, face: 0, clip: N.sell, say: ["O quarto de baixo é mais barato. É o que molha.", "Limpe o pé. Depois limpe de novo."] },
  { id: "domicio", name: "Domício", role: "Boticário", novo: true, app: A({ beard: "short", hair: "calvo", hair1: "#6a6460", hair2: "#a8a098", skin: "#c88a60", shirt: "#5a7a7a", pants: "#3a4040" }), eq: { chest: "tunica", shoulders: "avental", feet: "botas-couro" }, x: 314, z: FZ + 122, face: 0, clip: N.sell, say: ["Coceira é bom sinal. Quer dizer que ainda tem sangue.", "Casca de ovo de jacaré, moída. Não pergunte."] },
  { id: "clotilde", name: "Clotilde", role: "Professora", novo: true, app: A({ female: true, hair: "braid", hair1: "#8a8a90", hair2: "#d0d0d8", skin: "#eab48e", shirt: "#3a4a6a", pants: "#2e3240" }), eq: { chest: "vestido", feet: "botas-couro" }, x: 309, z: FZ + 138, face: 2.8, clip: N.talk, say: ["Onze vezes nove? Isso. E água, com quantas letras?", "Aula é aula. Que venha de canoa."] },
  { id: "zenobio", name: "Zenóbio", role: "Canoeiro", novo: true, app: A({ beard: "big", hair: "wild", hair1: "#4a3a2a", hair2: "#8a7258", skin: "#7a4a30", shirt: "#6a7a3a", pants: "#4a4438" }), eq: { chest: "gibao-couro", head: "chapeu-palha", feet: "botas-couro" }, x: 294, z: FZ + 149, face: 0.4, clip: N.idle, say: ["Cada criança que nasce, eu faço uma. A desta já está na metade.", "Vara, não remo. Remo assusta sapo."] },
];
// mercado das outras cidades (sim/data/mercado.ts): o rosto e a roupa saem daqui, um jeito pra cada um
const PELE = ["#8a5638", "#eab48e", "#c08058", "#f0c4a0", "#7a4a30", "#d09a74", "#a86c48"], CABELO: [string, string][] = [["#1e1a1c", "#4a3a40"], ["#a8582a", "#e09a5a"], ["#8a8a90", "#d8d8e0"], ["#3a2a20", "#6a5040"], ["#6a4a2a", "#a8804c"], ["#2a1e1a", "#5a4238"], ["#c9a05a", "#ecd49a"]];
const PANO = { joias: ["#7a3a78", "#3a6a7a", "#8a4a3a", "#5a7a4a", "#9a7a2a"], runas: ["#4a5a78", "#5a4a78", "#3a5a5a", "#6a5a4a", "#48506a"], leilao: ["#7a2f4a", "#2f4a7a", "#6a5a2a", "#4a6a4a", "#7a4a2a"], armazem: ["#4a5a7a", "#6a7a4a"] }, CALCA = ["#3a3a4a", "#4a3a34", "#34403e", "#3e3646"];
const PAPEL = { joias: ["Joalheiro", "Joalheira"], runas: ["Gravador", "Gravadora"], leilao: ["Leiloeiro", "Leiloeira"], armazem: ["Armazém", "Armazém"] };
// quem guarda o armazém entra por último na conta, pra não trocar a cara de quem já existia
NPCS.push(...[...MERCADO.filter((m) => m.ramo !== "armazem"), ...MERCADO.filter((m) => m.ramo === "armazem")].map((m, i): NpcDef => {
  const [hair1, hair2] = CABELO[(i * 3 + 1) % CABELO.length], fem = !!m.fem, j = Math.floor(i / 3);
  return { id: m.id, name: m.name, role: PAPEL[m.ramo][fem ? 1 : 0], novo: true, app: A({ female: fem, skin: PELE[(i * 2 + j) % PELE.length], hair: fem ? (["braid", "swept", "short"] as const)[(i + j) % 3] : (["short", "calvo", "swept", "wild"] as const)[(i + j) % 4], hair1, hair2, beard: fem ? "none" : (["short", "big", "long", "none"] as const)[(i * 3 + j) % 4], shirt: PANO[m.ramo][j % 5], pants: CALCA[(i + j) % 4] }),
    eq: { chest: fem ? "vestido" : "tunica", ...(m.ramo === "runas" && { shoulders: "avental" }), ...(m.ramo === "leilao" && { hands: "luvas-seda" }), feet: "botas-couro" }, x: m.x, z: m.z, face: 0, clip: N.sell, say: m.say };
}));
// quem mora em lugar do mapa pequeno está nas medidas antigas: anda junto com a ilha
for (const q of NPCS) {
  const m = mapaDe(q.z), cz = MEIO[m], I = ILHAS[m], vai = ([x, z]: [number, number]): [number, number] => { const [X, Z] = I.leva(x, z - cz); return [X, Z + cz]; };
  if (I.k === 1 || q.novo) continue;
  [q.x, q.z] = vai([q.x, q.z]);
  if (q.path) q.path = q.path.map(vai);
}

interface Npc {
  pronto: boolean;
  casa: Casa | null; // quem trabalha dentro de casa só aparece pra quem entrou nela
  d: NpcDef;
  grupo: THREE.Group;
  rig: Rig | null; // null: morador que não é gente (`corpo`), desenhado como criatura
  bicho: { v: CreatureView; sim: MonsterSim } | null;
  anim: Animator;
  art: Articulation;
  x: number;
  z: number;
  face: number;
  view: number; // pra onde o corpo está virado agora (gira macio até `face`)
  i: number;
  wait: number;
  sayT: number;
  sayI: number;
  faz?: string; // que serviço presta (sim/data/onde.ts), escrito embaixo do nome
}

export class Npcs {
  private list: Npc[] = [];
  private queue: NpcDef[];
  private buildT = 0;

  constructor(private scene: THREE.Object3D, private overlay: Overlay, private mark: (id: string) => string) {
    this.queue = [...NPCS];
    // a turma do portão já nasce pronta (é a primeira coisa que se vê)
    this.buildNear(0, 148, 26);
    this.statue();
  }

  // estátua do primeiro rei: o cavaleiro da guarda em pedra, espada erguida
  private statue() {
    const mat = animeMaterial({ vertexColors: false, color: "#a0978c", detail: TRI + SURF.pedra });
    const rig = new Rig({ parts: EMPTY_PARTS, weapon: "sword", material: mat, weaponMaterial: mat });
    esculpir(GUARD, GUARD_EQ, LOD, false, (geo) => rig.setGeometry(geo));
    rig.setWeapon("sword", 2);
    rig.setShield(2);
    const a = new Animator(rig.bones), art = new Articulation(rig.bones, {});
    a.play(N.statue, 0);
    a.update(0.01);
    art.preUpdate(0.001);
    rig.group.position.set(LANDMARKS.statue[0], 2.36, LANDMARKS.statue[1]);
    rig.group.rotation.set(-LEAN * 0.8, 0.3, 0);
    rig.group.scale.setScalar(2.1);
    this.scene.add(rig.group);
  }

  // morador com corpo de criatura: o desenho é o dos monstros, parado e de bem com a vida
  private buildBicho(d: NpcDef) {
    const sim = { tpl: { id: d.corpo!, levels: [1, 1], speed: d.speed ?? 1.4, windup: 1, scale: 1 }, level: 1, facing: d.face, pos: new THREE.Vector3(d.x, 0, d.z), state: "idle", t: 0, deadT: 0 } as unknown as MonsterSim, v = new CreatureView(sim, this.scene);
    this.list.push({ pronto: true, casa: d.path ? null : casaEm(Math.round(d.x), Math.round(d.z)), d, grupo: v.group, rig: null, bicho: { v, sim }, anim: null!, art: null!, x: d.x, z: d.z, face: d.face, view: d.face, i: 0, wait: 0, sayT: 2 + Math.random() * 6, sayI: 0 });
  }
  private build(d: NpcDef) {
    if (d.corpo) return this.buildBicho(d);
    const rig = new Rig({ parts: EMPTY_PARTS, face: true });
    if (d.weapon) {
      rig.setWeapon(d.weapon[0], d.weapon[1]);
      rig.setShield(d.weapon[2]);
    }
    stocky(rig.bones);
    const anim = new Animator(rig.bones);
    anim.play(d.clip, 0);
    anim.time = Math.random() * d.clip.dur;
    rig.group.scale.setScalar((d.scale ?? 1) * HERO_SCALE);
    this.scene.add(rig.group);
    const n: Npc = { pronto: false, casa: d.path ? null : casaEm(Math.round(d.x), Math.round(d.z)), d, grupo: rig.group, rig, bicho: null, anim, art: new Articulation(rig.bones, { springs: HERO_SPRINGS, fingers: true }), x: d.x, z: d.z, face: d.face, view: facing4(d.face), i: 0, wait: 0, sayT: 2 + Math.random() * 4, sayI: 0 };
    this.list.push(n);
    // o corpo é esculpido fora da linha principal: a pessoa aparece quando fica pronta, e o jogo não para
    esculpir(d.app, d.eq, LOD, false, (geo) => {
      rig.setGeometry(geo);
      rig.face?.setLook(faceLook(d.app, d.eq));
      n.pronto = true;
    });
  }

  // onde cada um está (pra clicar, ocupar o quadrado e aparecer no mapa)
  spots() {
    return [...this.list.map((n) => ({ id: n.d.id, name: n.d.name, role: n.d.role, x: n.x, z: n.z, andar: n.d.andar ?? (0 as Andar) })), ...this.queue.map((d) => ({ id: d.id, name: d.name, role: d.role, x: d.x, z: d.z, andar: d.andar ?? (0 as Andar) }))];
  }
  occupies(x: number, z: number, andar: Andar = 0) {
    for (const n of this.list) if ((n.d.andar ?? 0) === andar && Math.round(n.x) === x && Math.round(n.z) === z) return true;
    for (const d of this.queue) if ((d.andar ?? 0) === andar && Math.round(d.x) === x && Math.round(d.z) === z) return true;
    return false;
  }
  lookAt(id: string, p: THREE.Vector3) {
    const n = this.list.find((q) => q.d.id === id);
    if (n) {
      n.face = Math.atan2(p.x - n.x, p.z - n.z);
      n.wait = 6;
    }
  }

  private buildNear(x: number, z: number, r: number, max = 99) {
    for (const d of [...this.queue]) {
      if (max <= 0 || Math.hypot(d.x - x, d.z - z) > r) continue;
      this.queue.splice(this.queue.indexOf(d), 1);
      this.build(d);
      max--;
    }
  }

  update(dt: number, player: THREE.Vector3, vista: (x: number, z: number) => boolean = () => true, casas: Casas | null = null, voando = false) {
    if (this.queue.length && (this.buildT -= dt) < 0) {
      this.buildT = 0.2;
      this.buildNear(player.x, player.z, 70, 1);
    }
    for (const n of this.list) {
      const dist = Math.hypot(n.x - player.x, n.z - player.z);
      const vis = dist < 65;
      const dentro = casas?.dentro?.c ?? null, em = (n.d.andar ?? 0) * PE_DIREITO, mesmo = !casas || (n.d.andar ?? 0) === casas.andar;
      const aqui = n.casa ? n.casa === dentro && casas!.ve(Math.round(n.x), Math.round(n.z), n.d.andar ?? 0) : true;
      n.grupo.visible = n.pronto && aqui && dist < 30 && vista(n.x, n.z); // fora da tela não se desenha
      const show = n.pronto && !voando && dist < 15 && (n.casa ? aqui && mesmo : !dentro);
      const top0 = n.bicho ? n.bicho.v.topY + 0.1 + em : 1.9 * HERO_SCALE * (n.d.scale ?? 1) * (n.d.clip === CLIPS.sit ? 0.68 : 1) + (n.d.y ?? 0) + em;
      const [top, tz] = headAt(n.z, top0);
      // quem presta serviço tem o que faz escrito embaixo do nome
      const faz = (n.faz ??= funcaoDe(n.d.id)), alto = faz ? 0.22 : 0;
      this.overlay.tag("npc-" + n.d.id, new THREE.Vector3(n.x, top + alto, tz), n.d.name, "#8fe0ff", show, "npc-tag");
      if (faz) this.overlay.tag("faz-" + n.d.id, new THREE.Vector3(n.x, top, tz), faz, "#ffe2a0", show, "npc-faz");
      const mk = this.mark(n.d.id);
      this.overlay.tag("mark-" + n.d.id, new THREE.Vector3(n.x, top + alto + 0.42, tz), mk.replace("~", "") || " ", mk.endsWith("~") ? "#7cc4ff" : "#ffd84a", show && !!mk, "quest-mark");
      this.overlay.setText("mark-" + n.d.id, mk.replace("~", ""), mk.endsWith("~") ? "#7cc4ff" : "#ffd84a");
      if (!vis) continue;
      // passeio: anda de ponto em ponto; para e olha se o jogador chegar bem perto
      const near = dist < 2.6;
      let moving = false;
      if (n.d.path) {
        const [gx, gz] = n.d.path[n.i];
        const dx = gx - n.x, dz = gz - n.z, d = Math.hypot(dx, dz);
        if (near && n.d.speed! < 3) n.wait = 0.8;
        if ((n.wait -= dt) <= 0) {
          moving = true;
          const want = Math.atan2(dx, dz);
          n.face += Math.atan2(Math.sin(want - n.face), Math.cos(want - n.face)) * Math.min(1, dt * 6);
          const st = Math.min(d, n.d.speed! * dt);
          n.x += (dx / Math.max(d, 1e-3)) * st;
          n.z += (dz / Math.max(d, 1e-3)) * st;
          if (d < 0.25) {
            n.i = (n.i + 1) % n.d.path.length;
            if (n.d.speed! < 1.2 || Math.random() < 0.08) n.wait = 3 + Math.random() * 4;
          }
        }
        const run = n.d.speed! > 2.5;
        if (!n.bicho) n.anim.play(moving ? (run ? GAIT.jog : N.walk) : n.d.clip === N.talk && near ? N.talk : N.idle, 0.2, moving && !run ? n.d.speed! / 1.12 : run ? 0.95 : 1, false);
      }
      if (near && !moving && n.d.clip !== N.guard && n.d.clip !== CLIPS.sit && n.d.clip !== N.sell) {
        const want = Math.atan2(player.x - n.x, player.z - n.z);
        n.face += Math.atan2(Math.sin(want - n.face), Math.cos(want - n.face)) * Math.min(1, dt * 4);
      }
      n.view += turnTo(n.view, moving ? n.face : facing4(n.face), dt * 10);
      if (!n.grupo.visible && !(n.d.say && n.sayT < 0)) continue; // nem se anima
      if (n.bicho) {
        const { v, sim } = n.bicho, ve = n.grupo.visible;
        (sim.pos.x = n.x), (sim.pos.z = n.z), (sim.facing = n.view), v.update(dt), (n.grupo.position.y = (n.d.y ?? 0) + em), (n.grupo.visible &&= ve);
      } else {
        n.anim.update(dt);
        n.art.preUpdate(dt, moving || n.d.clip === CLIPS.sit ? 0 : 0.7);
        n.grupo.position.set(n.x, (n.d.y ?? 0) + em, n.z);
        n.grupo.rotation.set(0, n.view, 0);
        n.grupo.updateMatrixWorld(true);
        n.art.postUpdate(dt);
        n.grupo.rotation.x = -LEAN * (n.d.clip === CLIPS.sit ? 0.7 : 1);
        n.rig!.face?.update(dt, "neutral");
      }
      // fala solta em balão quando alguém passa perto
      if (n.d.say) {
        n.sayT -= dt;
        const on = n.sayT < 0 && n.sayT > -4.5 && dist < 9 && aqui;
        if (n.sayT <= -4.5) {
          n.sayT = 6 + Math.random() * 9;
          n.sayI = (n.sayI + 1) % n.d.say.length;
          this.overlay.removeTag("say-" + n.d.id);
        }
        if (n.sayT < 0 && n.sayT > -0.1 && dist >= 9) n.sayT = 1;
        if (on || n.sayT < 0) this.overlay.tag("say-" + n.d.id, new THREE.Vector3(n.x, top + alto + (mk ? 0.95 : 0.36), tz), n.d.say[n.sayI], "#ffe04a", on, "say-tag");
      }
    }
  }
}

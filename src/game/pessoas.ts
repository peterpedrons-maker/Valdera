import * as THREE from "three";
import type { MonsterSim } from "../sim/monsterAI";
import type { MonsterTpl } from "../sim/data/monsters";
import type { Appearance, Equipment } from "./gear";
import { HERO_SCALE, Hero } from "./hero";
import type { WeaponId } from "./rig";
import { adiantarArma, adiantarCorpo } from "./escultor";
import { LEAN } from "./stance";

// Inimigo de forma humana: o mesmo corpo, esqueleto e golpes do personagem, com roupa e arma de bando
// (gear-inimigos.ts). Morto-vivo é gente com pele e pano de outra cor.
interface Pessoa {
  app: Partial<Appearance>;
  eq: Equipment;
  w: [WeaponId, number, number?]; // arma, desenho, escudo
  k?: number; // tamanho
  act?: string; // gesto do golpe especial
  glow?: string;
  alpha?: number;
}
export const MAN: Appearance = { female: false, skin: "#d8a078", hair: "short", hair1: "#4a3020", hair2: "#7a5236", beard: "short", shirt: "#c8b898", pants: "#5a4a3c" };
const LT = (m: string, d: string, l: string) => ({ "#a8683a": m, "#6a3f24": d, "#cc9058": l });
const PL = (m: string, d: string, l: string, g: string) => ({ "#b3bfcd": m, "#75849a": d, "#e6edf5": l, "#e8b448": g, "#a87828": d });
const boots = { feet: "botas-couro" }, NO = 22;
const leather = { legs: "calca-couro", ...boots };

export const PESSOAS: Record<string, Pessoa> = {
  // ---- estrada, mata e brejo
  bandido: { app: { shirt: "#9a8a6a", pants: "#4e4238" }, eq: { head: "x-capuz-bandido", chest: "x-colete-bandido", hands: "bracadeiras-couro", ...leather }, w: ["sword", 17], act: "triplo" },
  "besteiro-bandido": { app: { shirt: "#7a8a6a", hair: "wild", hair1: "#8a5a34", beard: "big", dye: { "#3f6a5a": "#8a4a2a" } }, eq: { head: "x-bandana", chest: "gibao-couro", ...boots }, w: ["crossbow", 0] },
  "batedor-bandido": { app: { female: true, hair: "braid", hair1: "#2a2024", hair2: "#4a3a40", beard: "none", shirt: "#7a3a34", dye: LT("#5e5248", "#352c28", "#8a7a68") }, eq: { chest: "gibao-couro", hands: "bracadeiras-couro", ...leather }, w: ["axes", 17], act: "ceifada" },
  "lenhador-perdido": { app: { hair: "wild", hair1: "#6a4a34", hair2: "#8a6a4a", beard: "long", skin: "#c8a890", shirt: "#a03a2e", pants: "#3e4a5a" }, eq: { chest: "x-trapos", ...boots, head: "x-gorro-pele" }, w: ["axe", 0], k: 1.08, act: "brutal" },
  "catador-brejo": { app: { hair: "short", hair1: "#5a5a3a", skin: "#a89a6a", shirt: "#6a7a4e", pants: "#4a4a34", dye: { "#6a5a44": "#7a8a4a", "#463a2c": "#3e4a28" } }, eq: { head: "x-chapeu-roto", chest: "x-trapos", ...boots }, w: ["staff", 21], act: "nova" },
  // ---- Mina do Corvo: a quadrilha e os quatorze
  barrileiro: { app: { skin: "#b88868", hair: "short", hair1: "#2a2020", beard: "short", shirt: "#8a7a62", pants: "#3e3630", dye: { "#3f6a5a": "#c86a2a" } }, eq: { head: "x-bandana", chest: "x-colete-bandido", hands: "bracadeiras-couro", ...leather, back: "r-tonel" }, w: ["mace", 14], act: "bola" },
  "mineiro-soterrado": { app: { skin: "#8f9a88", hair: "short", hair1: "#4a4640", beard: "big", shirt: "#8a8272", pants: "#4a463e", dye: { "#7a6248": "#5e5648", "#4a3a2c": "#3a342c", "#a89478": "#8a8272" } }, eq: { head: "x-capacete-mineiro", chest: "x-manto-mineiro", hands: "bracadeiras-couro", ...boots }, w: ["axe", 10], act: "machadada", glow: "#241200" },
  "carregador-soterrado": { app: { skin: "#869084", hair: "none", beard: "big", hair1: "#5a5650", shirt: "#7a7262", pants: "#3e3a34", dye: { "#7a6248": "#5a4a38", "#4a3a2c": "#2e2822", "#a89478": "#7a7262" } }, eq: { chest: "x-manto-mineiro", shoulders: "avental-couro", hands: "manoplas-bronze", ...boots }, w: ["mace", 13], k: 1.2, act: "abalo", glow: "#1e1000" },
  "preso-ambar": { app: { skin: "#d8942e", hair: "short", hair1: "#a8641a", hair2: "#e8b050", beard: "long", shirt: "#c88428", pants: "#8a5218", dye: { "#7a6248": "#b06a1e", "#4a3a2c": "#6e3e10", "#a89478": "#d8942e", "#b8863a": "#ffc04a", "#7a5420": "#a8641a", "#8a94a2": "#ffc85a", "#5a4636": "#7a4614" } }, eq: { head: "x-capacete-mineiro", chest: "x-manto-mineiro", hands: "bracadeiras-couro", ...boots }, w: ["axe", 10], k: 1.12, act: "nova", glow: "#7a3c00" },
  // ---- Celeiro Abandonado: os camaradas da fazenda e a guarnição que comeu do centeio preto
  "peao-endoidado": { app: { skin: "#c8a48c", hair: "wild", hair1: "#7a5a34", hair2: "#a8844e", beard: "short", shirt: "#b0a078", pants: "#5a4a34" }, eq: { head: "chapeu-palha", chest: "x-trapos", ...boots }, w: ["staff", 25], act: "linha", glow: "#160a1e" },
  "miliciano-endoidado": { app: { skin: "#c0a08c", hair: "short", hair1: "#3a2a22", beard: "short" }, eq: { head: "head-milicia-g", chest: "chest-milicia-g", shoulders: "shoulders-milicia-p", hands: "hands-milicia-c", legs: "legs-milicia-c", feet: "feet-milicia-c" }, w: ["sword", 1, 0], act: "pancada", glow: "#160a1e" },
  "besteiro-endoidado": { app: { skin: "#c8a890", hair: "none", beard: "big", hair1: "#8a5a34", hair2: "#b07a4a" }, eq: { head: "head-milicia-c", chest: "chest-milicia-c", hands: "hands-milicia-c", legs: "legs-milicia-c", feet: "feet-milicia-c" }, w: ["crossbow", 1], act: "certeiro", glow: "#160a1e" },
  "cabo-endoidado": { app: { skin: "#b89a88", hair: "short", hair1: "#5a4a40", beard: "big" }, eq: { head: "head-milicia-p", chest: "chest-milicia-p", shoulders: "shoulders-milicia-g", hands: "hands-milicia-g", legs: "legs-milicia-g", feet: "feet-milicia-g", back: "capa-viagem" }, w: ["staff", 24], k: 1.12, act: "ceifada", glow: "#160a1e" },
  // ---- Esconderijo dos Bandidos: a farda dos guardas do império, com gente de estrada dentro
  "carcereiro-falso": { app: { skin: "#c08a64", hair: "short", hair1: "#2a201c", hair2: "#4a382e", beard: "big" }, eq: { head: "head-carcereiro-g", chest: "chest-carcereiro-g", shoulders: "shoulders-carcereiro-g", hands: "hands-carcereiro-g", legs: "legs-carcereiro-g", feet: "feet-carcereiro-g" }, w: ["mace", 28], k: 1.08, act: "abalo" },
  "besteiro-tocaia": { app: { female: true, skin: "#c89470", hair: "medio", hair1: "#5a2e20", hair2: "#8a4e34", beard: "none" }, eq: { head: "head-carcereiro-c", chest: "chest-carcereiro-c", shoulders: "shoulders-carcereiro-c", hands: "hands-carcereiro-c", legs: "legs-carcereiro-c", feet: "feet-carcereiro-c" }, w: ["crossbow", 1], act: "certeiro" },
  arrombador: { app: { skin: "#a87450", hair: "wild", hair1: "#1e1a1c", hair2: "#3e363a", beard: "short", shirt: "#8a7458", pants: "#40372f" }, eq: { head: "x-bandana", chest: "chest-carcereiro-b", hands: "hands-carcereiro-b", legs: "legs-carcereiro-b", feet: "feet-carcereiro-b", back: "r-tonel" }, w: ["mace", 29], k: 0.98, act: "ceifada" },
  moedeiro: { app: { skin: "#c8946e", hair: "calvo", hair1: "#6a5a4e", hair2: "#a0907e", beard: "long", shirt: "#7a6a58", pants: "#3e3630", dye: { "#7a6248": "#6a3f2a", "#4a3a2c": "#3e241a", "#a89478": "#9a6a48" } }, eq: { chest: "x-manto-mineiro", shoulders: "avental-couro", hands: "manoplas-bronze", ...boots }, w: ["staff", 26], k: 1.05, act: "bola", glow: "#1e0c02" },
  // ---- Cripta da Vila Velha: quem foi enterrado com a roupa de domingo, e quem desceu vivo pra rezar
  finado: { app: { skin: "#a4a48e", hair: "none", hair1: "#8a8478", hair2: "#ccc6b8", beard: "big", shirt: "#c8c0aa", pants: "#2e2a34", dye: { "#8a2f34": "#3c3846", "#5a1c22": "#24212c", "#c8a04a": "#9a968c", "#6a5a44": "#2a2632", "#463a2c": "#18151e", "#a8683a": "#2e2a36", "#6a3f24": "#1e1b26", "#cc9058": "#4a4454" } }, eq: { head: "x-chapeu-roto", chest: "x-casaca", legs: "calca-couro", ...boots }, w: ["mace", NO], act: "abalo", glow: "#050a18" },
  "irmao-vela": { app: { skin: "#c8bca8", hair: "none", beard: "none", shirt: "#4c4a58", dye: { "#4a3e5e": "#565263", "#2a2238": "#2f2c39", "#a88ad0": "#e2d6b2", "#120c1a": "#0c0e18", "#ff8a3a": "#8ad8ff" } }, eq: { head: "x-capuz-sombra", chest: "x-manto-longo", ...boots }, w: ["staff", 32], act: "foco" },
  coralista: { app: { skin: "#cfc2ac", hair: "calvo", hair1: "#a8a296", hair2: "#e0dace", beard: "none", shirt: "#e6decb", dye: { "#4a3e5e": "#dcd4c0", "#2a2238": "#4a3a5e", "#a88ad0": "#8a9ad8" } }, eq: { chest: "x-manto-longo", ...boots }, w: ["wand", 32], act: "nova", glow: "#060a1e" },
  jacente: { app: { skin: "#b4b0a6", hair: "none", beard: "none", shirt: "#a8a49a", pants: "#8e8a80", dye: { "#d23a3a": "#d4d0c4", "#6d7684": "#8e8a80", "#a8683a": "#8e8a80", "#6a3f24": "#7e7a72", "#cc9058": "#b0aca2", "#bcc7d4": "#b0aca2", "#75849a": "#7e7a72", "#dde5ee": "#d4d0c4", "#f0be4e": "#d4d0c4", "#dcd4c0": "#b0aca2", "#2f56a6": "#b0aca2", "#3fa0e8": "#7e7a72", "#e8b448": "#d4d0c4", "#203a6e": "#7e7a72", "#a9b5c4": "#b0aca2", "#65758b": "#7e7a72", "#dfe7f0": "#d4d0c4", "#d9a544": "#d4d0c4", "#7f8896": "#7e7a72", "#a32a2c": "#b0aca2", "#6a181c": "#7e7a72", "#93232f": "#b0aca2", "#c99a3e": "#d4d0c4", "#c22f33": "#b0aca2", "#8e1f27": "#7e7a72", "#2f55a8": "#b0aca2", "#203a78": "#7e7a72", "#b3bfcd": "#b0aca2", "#e6edf5": "#d4d0c4", "#a87828": "#7e7a72", "#3c4354": "#7e7a72" } }, eq: { head: "elmo-cavaleiro", chest: "couraca-cavaleiro", shoulders: "ombreiras-aco", hands: "manoplas-aco", legs: "grevas-aco", feet: "botas-aco" }, w: ["greatsword", 27], k: 1.16, act: "brutal" },
  // ---- Fortim Abandonado: doze gerações sem sair do muro. Pele de quem quase não vê sol, roupa de estepe remendada
  "vigia-forasteiro": { app: { skin: "#e6cbb2", hair: "short", hair1: "#3a2a22", beard: "short" }, eq: { head: "head-forasteiro-p", chest: "chest-forasteiro-g", shoulders: "shoulders-forasteiro-g", hands: "hands-forasteiro-c", legs: "legs-forasteiro-g", feet: "feet-forasteiro-c" }, w: ["staff", 11, 0], k: 1.05, act: "linha" },
  "arqueiro-forasteiro": { app: { female: true, skin: "#eed4bc", hair: "braid", hair1: "#8a5a34", hair2: "#b8844e", beard: "none" }, eq: { head: "head-forasteiro-c", chest: "chest-forasteiro-c", shoulders: "shoulders-forasteiro-c", hands: "hands-forasteiro-c", legs: "legs-forasteiro-c", feet: "feet-forasteiro-c" }, w: ["bow", 0], act: "certeiro" },
  "lacador-forasteiro": { app: { skin: "#e0c0a4", hair: "wild", hair1: "#2a2020", hair2: "#4a3a34", beard: "none" }, eq: { head: "head-forasteiro-b", chest: "chest-forasteiro-b", hands: "hands-forasteiro-b", legs: "legs-forasteiro-b", feet: "feet-forasteiro-b" }, w: ["sword", 20], act: "ceifada" },
  "tecela-forasteira": { app: { female: true, skin: "#f0d8c4", hair: "medio", hair1: "#4a2e24", hair2: "#7a4e38", beard: "none" }, eq: { head: "head-forasteiro-m", chest: "chest-forasteiro-m", shoulders: "shoulders-forasteiro-m", hands: "hands-forasteiro-m", feet: "feet-forasteiro-m" }, w: ["axes", 17], k: 0.98, act: "triplo" },
  "cavador-forasteiro": { app: { skin: "#d8bca4", hair: "calvo", hair1: "#6a5a4e", hair2: "#9a8a7a", beard: "big", shirt: "#8a7a62", pants: "#4a4038", dye: { "#7a6248": "#7c5e3c", "#4a3a2c": "#46301f", "#a89478": "#a4835a" } }, eq: { chest: "x-manto-mineiro", shoulders: "shoulders-forasteiro-b", hands: "hands-forasteiro-b", legs: "legs-forasteiro-b", feet: "feet-forasteiro-g" }, w: ["axe", 10], k: 1.1, act: "machadada" },
  // ---- Castelo dos Desertores: a farda do rei com o brasão riscado, um ano sem ferreiro nem lavadeira
  "sentinela-cerco": { app: { skin: "#c89a7c", hair: "short", hair1: "#4a3a30", beard: "big", dye: { "#8a2a36": "#3f5a92", "#481821": "#24375e" } }, eq: { head: "head-desertor-g", chest: "chest-desertor-g", shoulders: "shoulders-desertor-g", hands: "hands-desertor-g", legs: "legs-desertor-g", feet: "feet-desertor-g" }, w: ["mace", 28, 0], k: 1.08, act: "pancada" },
  piqueiro: { app: { skin: "#d2a686", hair: "wild", hair1: "#8a6a44", hair2: "#b8946a", beard: "short", dye: { "#8a2a36": "#3f5a92", "#481821": "#24375e" } }, eq: { head: "head-desertor-p", chest: "chest-desertor-p", shoulders: "shoulders-desertor-p", hands: "hands-desertor-p", legs: "legs-desertor-p", feet: "feet-desertor-p" }, w: ["staff", 11], k: 1.04, act: "linha" },
  "besteiro-seteira": { app: { female: true, skin: "#c08e70", hair: "medio", hair1: "#2e2422", hair2: "#56443c", beard: "none", dye: { "#8a2a36": "#3f5a92", "#481821": "#24375e" } }, eq: { head: "head-desertor-c", chest: "chest-desertor-c", shoulders: "shoulders-desertor-c", hands: "hands-desertor-c", legs: "legs-desertor-c", feet: "feet-desertor-c" }, w: ["crossbow", 1], act: "certeiro" },
  racionado: { app: { skin: "#d8b89c", hair: "calvo", hair1: "#8a7a68", hair2: "#b8aa94", beard: "long", shirt: "#8e96a4", pants: "#4c4e58", dye: { "#8a7a5e": "#6e7482", "#5a4e3c": "#3f5a92", "#c8b48a": "#b9b2a2" } }, eq: { chest: "x-trapos" }, w: ["mace", 14], k: 0.95, act: "triplo" },
  caldeireiro: { app: { skin: "#a87458", hair: "none", beard: "big", hair1: "#2e2620", hair2: "#54463a", shirt: "#5a606e", pants: "#33343c", dye: { "#8a4a38": "#5a606e", "#6a4a32": "#3a3a44", "#46301f": "#1e1c22", "#e0bc80": "#ff8a3a", "#5a4232": "#2a2830", "#8a6a4e": "#4a4854" } }, eq: { head: "x-chapeu-ferro", chest: "x-avental-serra", hands: "hands-desertor-g", ...boots }, w: ["staff", 26], k: 1.13, act: "bola" },
  // ---- Altamonte e Ferrovale
  desertor: { app: { hair: "short", hair1: "#7a5a3a", pants: "#3e4654" }, eq: { head: "x-chapeu-ferro", chest: "x-gibao-roto", hands: "bracadeiras-couro", ...boots }, w: ["sword", 0, 0], act: "pancada" },
  "cavaleiro-desertor": { app: { shirt: "#5e6670", pants: "#3c4354", dye: { ...PL("#7f8794", "#4e5664", "#aab2be", "#8a6a3a"), "#2f55a8": "#3a4a64", "#203a78": "#24303e" } }, eq: { head: "elmo-cavaleiro", chest: "couraca-cavaleiro", shoulders: "ombreiras-aco", hands: "manoplas-aco", legs: "grevas-aco", feet: "botas-aco", back: "capa-carmesim" }, w: ["greatsword", 1], k: 1.08, act: "investida" },
  "arqueiro-desertor": { app: { hair: "swept", hair1: "#c89a5a", hair2: "#e8c890", beard: "none", shirt: "#8a94a2", dye: { "#4a8a4e": "#3f5f98", "#2f5f38": "#24303e" } }, eq: { head: "head-couro10", chest: "x-gibao-roto", ...boots }, w: ["bow", 0], act: "chuva" },
  mineiro: { app: { skin: "#a8a08a", hair: "short", hair1: "#3a3430", beard: "big", shirt: "#a89478" }, eq: { head: "x-capacete-mineiro", chest: "x-manto-mineiro", hands: "bracadeiras-couro", ...boots }, w: ["axe", 10], act: "machadada", glow: "#1a0a2a" },
  // ---- sal, serra e deserto
  montanhes: { app: { hair: "wild", hair1: "#a86a3a", hair2: "#d89a5a", beard: "big", shirt: "#7a6a5a", pants: "#4a4038" }, eq: { head: "x-gorro-pele", chest: "chest-pele10", shoulders: "x-ombreira-pele", hands: "bracadeiras-couro", legs: "legs-pele10", feet: "feet-pele10" }, w: ["axes", 0], k: 1.06, act: "machado-voa" },
  saqueador: { app: { skin: "#a86a44", hair: "none", beard: "none", shirt: "#a86a44", pants: "#d8c8a4" }, eq: { head: "x-turbante", chest: "x-faixas-saqueador", shoulders: "x-ombreira-unica", hands: "bracadeiras-couro", ...boots }, w: ["sword", 20], act: "giro" },
  "lanceiro-saqueador": { app: { skin: "#8a5434", hair: "none", beard: "none", shirt: "#8a5434", pants: "#6a3a30", dye: { "#e0d0b0": "#4a6a7a", "#b8382c": "#e0b24a", "#a8382c": "#2f5a6a" } }, eq: { head: "x-turbante", chest: "x-faixas-saqueador", hands: "bracadeiras-couro", ...boots }, w: ["staff", 11], act: "linha" },
  "atirador-funda": { app: { skin: "#b87a50", hair: "short", hair1: "#241a18", beard: "none", shirt: "#c8a868", pants: "#7a5a3a", dye: { "#3f6a5a": "#d8a83a" } }, eq: { head: "x-bandana", chest: "x-trapos", ...boots }, w: ["mace", 14], k: 0.95 },
  curandeira: { app: { female: true, skin: "#a86c48", hair: "braid", hair1: "#241a1c", beard: "none", shirt: "#e8dcc4", dye: { "#c8c4d8": "#5aa89a", "#8a86a4": "#2f6a64", "#4a3e5e": "#e8dcc4", "#2a2238": "#5aa89a", "#a88ad0": "#e0b24a" } }, eq: { head: "x-veu", chest: "x-manto-longo", ...boots }, w: ["staff", 0], act: "foco" },
  // ---- mar
  "naufrago-louco": { app: { skin: "#d89a78", hair: "wild", hair1: "#c8b890", hair2: "#e8dcb8", beard: "long", shirt: "#d8ccb0", pants: "#6a7a8a" }, eq: { chest: "x-trapos" }, w: ["mace", 14], act: "abalo" },
  pirata: { app: { hair: "wild", hair1: "#3a2420", beard: "big", shirt: "#f0e8d8", pants: "#3a3a4a", dye: { "#3f6a5a": "#c8382e" } }, eq: { head: "x-bandana", chest: "x-listrada", hands: "bracadeiras-couro", ...boots }, w: ["sword", 20], act: "triplo" },
  "atirador-pirata": { app: { hair: "wild", hair1: "#1e1a20", beard: "short", shirt: "#f0e8d8", pants: "#3a3440" }, eq: { head: "x-tricornio", chest: "x-casaca", ...boots }, w: ["wand", 18], act: "dardo" },
  "grumete-bombeiro": { app: { hair: "swept", hair1: "#d87a3a", hair2: "#f0a85a", beard: "none", shirt: "#f0ece0", pants: "#4a5a7a", dye: { "#2f5a9a": "#c8382e" } }, eq: { chest: "x-listrada" }, w: ["mace", 19], k: 0.84, act: "bola" },
  "cacador-gelo": { app: { skin: "#c89a78", hair: "none", beard: "short", hair1: "#2a2224", shirt: "#8aa0b4", pants: "#5a6a7a", dye: { "#a06a3e": "#8aa8c0", "#5a3820": "#4e6a84", "#8a5a38": "#e8eef4", "#6a4228": "#b8c8d8", "#6a4a38": "#5e7a94" } }, eq: { head: "x-gorro-pele", chest: "chest-pele10", shoulders: "x-ombreira-pele", legs: "legs-pele10", feet: "feet-pele10" }, w: ["staff", 16], act: "linha" },
  // ---- fogo e mata
  "ferreiro-corrompido": { app: { skin: "#b87a60", hair: "none", beard: "big", hair1: "#3a2a28", shirt: "#8a4a34", pants: "#3a3234" }, eq: { chest: "x-manto-mineiro", shoulders: "avental-couro", hands: "manoplas-bronze", ...boots }, w: ["mace", 13], k: 1.14, act: "abalo", glow: "#3a0a00" },
  "aprendiz-queimado": { app: { skin: "#8a5a4a", hair: "short", hair1: "#1e1a1c", beard: "none", shirt: "#6a5a4e", pants: "#3a3234" }, eq: { chest: "x-trapos", hands: "bracadeiras-couro", shoulders: "avental-couro", ...boots }, w: ["mace", 13], k: 0.92, act: "pancada" },
  "adorador-cratera": { app: { skin: "#a86a50", hair: "none", beard: "none", shirt: "#6a2a24", dye: { "#4a3e5e": "#a03424", "#2a2238": "#4a1814", "#a88ad0": "#ffb03a" } }, eq: { head: "x-capuz-sombra", chest: "x-manto-longo", ...boots }, w: ["staff", 3], act: "foco" },
  "cacador-mata": { app: { skin: "#8a5a3a", hair: "none", beard: "none", shirt: "#8a5a3a", pants: "#4f6a34", dye: { "#e0d0b0": "#6f8a3e", "#a8382c": "#4f3a24" } }, eq: { head: "x-mascara-folha", chest: "x-faixas-saqueador", hands: "bracadeiras-couro" }, w: ["bow", 0], act: "chuva" },
  "sacerdote-musgo": { app: { skin: "#7a8a5a", hair: "none", beard: "none", shirt: "#4e6a3a", dye: { "#4a3e5e": "#4e7a44", "#2a2238": "#2a4024", "#a88ad0": "#d8c85a", "#a8743c": "#8a94a0" } }, eq: { head: "x-mascara-folha", chest: "x-manto-longo", shoulders: "x-ombreira-pele", ...boots }, w: ["staff", 0], act: "foco" },
  // ---- Aurem
  zelador: { app: { skin: "#c8b8a8", hair: "none", beard: "long", hair1: "#a8a4a8", hair2: "#d8d4d8", shirt: "#4a4650", pants: "#2e2a34", dye: { "#4a3e5e": "#3e3c48", "#2a2238": "#1e1c24", "#a88ad0": "#8a9a6a", "#6a5a44": "#3e3c48", "#463a2c": "#1e1c24" } }, eq: { head: "x-chapeu-roto", chest: "x-manto-longo", ...boots }, w: ["staff", 15], act: "nova" },
  legionario: { app: { beard: "none", skin: "#c0a090" }, eq: { head: "x-galea", chest: "x-lorica", shoulders: "x-ombreira-legiao", hands: "bracadeiras-couro", ...boots }, w: ["sword", 1, 1], act: "pancada", glow: "#14041e" },
  "balestreiro-imperial": { app: { beard: "none", skin: "#c0a090", dye: { "#a02f3a": "#5a3a7a", "#aab4c0": "#8a94a2" } }, eq: { head: "x-galea", chest: "x-lorica", hands: "bracadeiras-couro", ...boots }, w: ["crossbow", 1], act: "certeiro", glow: "#14041e" },
  "porta-escudo": { app: { beard: "none", skin: "#c0a090", shirt: "#a02f3a", dye: { "#aab4c0": "#c8a84a", "#6a7484": "#7a6430" } }, eq: { head: "x-galea", chest: "x-lorica", shoulders: "x-ombreira-legiao", hands: "manoplas-aco", legs: "grevas-aco", feet: "botas-aco" }, w: ["mace", 1, 1], k: 1.12, act: "pancada", glow: "#14041e" },
  mendigo: { app: { skin: "#b89a84", hair: "wild", hair1: "#7a746e", hair2: "#a8a29a", beard: "long", shirt: "#7a7060", pants: "#4e463c" }, eq: { head: "x-chapeu-roto", chest: "x-trapos" }, w: ["staff", 0], k: 0.96, act: "ceifada" },
  alquimista: { app: { skin: "#c8b8a0", hair: "none", beard: "none", shirt: "#c8c4b0", pants: "#3a3a44" }, eq: { head: "x-mascara-ave", chest: "x-jaleco", hands: "luvas-seda", ...boots }, w: ["mace", 23], act: "bola" },
  cobaia: { app: { skin: "#a8c88a", hair: "short", hair1: "#4a8a5a", hair2: "#7ac88a", beard: "none", shirt: "#e8e4d8", pants: "#8a94a0" }, eq: { chest: "x-trapos" }, w: ["mace", NO], act: "abalo", glow: "#0a2a08" },
  homunculo: { app: { skin: "#d88aa0", hair: "none", beard: "none", shirt: "#d88aa0", pants: "#7a4a5a" }, eq: {}, w: ["mace", 17], k: 0.62, act: "triplo" },
  "guarda-imperial": { app: { beard: "none", shirt: "#5a3a7a", dye: { ...PL("#d8b45a", "#8a6a2c", "#f4dc98", "#ffffff"), "#2f55a8": "#5a3a7a", "#203a78": "#3a2450" } }, eq: { head: "x-elmo-guarda", chest: "couraca-cavaleiro", shoulders: "ombreiras-aco", hands: "manoplas-aco", legs: "grevas-aco", feet: "botas-aco", back: "capa-arcanista" }, w: ["staff", 24], k: 1.12, act: "linha" },
  "dama-corte": { app: { female: true, skin: "#f4dcd0", hair: "none", beard: "none", shirt: "#fbeef4", hair1: "#f4eef0" }, eq: { head: "x-peruca", chest: "x-gala", hands: "luvas-seda" }, w: ["wand", 1], act: "foco" },
  "mago-corte": { app: { skin: "#e8c8b0", hair: "none", beard: "long", hair1: "#e8e4ee", hair2: "#ffffff", dye: { "#6a3a9c": "#2f4a8a", "#41206a": "#1c2c58", "#a8303a": "#e0b24a" } }, eq: { head: "head-tecido20", chest: "chest-tecido20", shoulders: "shoulders-tecido20", hands: "hands-tecido20", feet: "feet-tecido20" }, w: ["staff", 2], act: "raios" },
  // ---- mortos
  "aldeao-corrompido": { app: { skin: "#8fa87a", hair: "short", hair1: "#4a4a34", beard: "none", shirt: "#8a7a5e", pants: "#4a4238" }, eq: { chest: "x-trapos" }, w: ["mace", NO], act: "abalo" },
  "coveiro-corrompido": { app: { skin: "#9aa890", hair: "wild", hair1: "#5a5a58", beard: "long", shirt: "#4a4a54", pants: "#34323a", dye: { "#6a5a44": "#3e3c46", "#463a2c": "#24222a" } }, eq: { head: "x-chapeu-roto", chest: "x-manto-mineiro", ...boots }, w: ["staff", 12], k: 1.05, act: "ceifada" },
  enfarinhado: { app: { skin: "#d8d2c4", hair: "short", hair1: "#c8c0ae", hair2: "#f4efe2", beard: "short", shirt: "#a8a08c", pants: "#7a7264" }, eq: { chest: "x-avental-moinho", ...boots }, w: ["staff", 25], k: 1.03, act: "ceifada" },
  ensacadora: { app: { female: true, skin: "#dcd6c8", hair: "none", beard: "none", shirt: "#8a9088", pants: "#6a665c", dye: { "#8a8474": "#6f7f7c", "#6a6254": "#4e5a58" } }, eq: { head: "x-touca", chest: "x-avental-moinho", ...boots }, w: ["mace", 24], k: 0.98, act: "bola" },
  serrador: { app: { skin: "#b08a66", hair: "short", hair1: "#6a4a30", hair2: "#a87c4c", beard: "big", shirt: "#8a4a38", pants: "#4e4638" }, eq: { head: "x-gorro-serra", chest: "x-avental-serra", ...boots }, w: ["axe", 900], k: 1.12, act: "machadada" },
  breeiro: { app: { skin: "#a88462", hair: "none", beard: "short", shirt: "#4a3e34", pants: "#2e2822", dye: { "#8a4a38": "#5a4a3a", "#6a4a32": "#2a211b", "#46301f": "#16110e", "#e0bc80": "#8a5a2a", "#d8d0bc": "#4a3c30", "#b0a68e": "#2a211b", "#a89c84": "#3a2e26" } }, eq: { head: "x-touca", chest: "x-avental-serra", ...boots }, w: ["staff", 26], k: 1.02, act: "bola" },
  "vigia-dentro": { app: { skin: "#b49474", hair: "short", hair1: "#4a3a2c", hair2: "#7a5c42", beard: "short" }, eq: { head: "head-vigia-p", chest: "chest-vigia-c", shoulders: "shoulders-vigia-g", hands: "hands-vigia-c", legs: "legs-vigia-c", feet: "feet-vigia-g" }, w: ["staff", 24, 0], k: 1.06, act: "linha" },
  "cacador-dormindo": { app: { skin: "#cbb8a4", hair: "none", beard: "none", shirt: "#cfc3a0", pants: "#4e5638" }, eq: { head: "x-capuz-dorme", chest: "chest-cacada-c", shoulders: "shoulders-cacada-c", hands: "hands-cacada-c", legs: "legs-cacada-c", feet: "feet-cacada-c" }, w: ["bow", 0], k: 1.04, act: "certeiro" },
  armadeiro: { app: { skin: "#b08a68", hair: "short", hair1: "#4a3626", hair2: "#7a5a40", beard: "big", shirt: "#a8946c", pants: "#4e4234" }, eq: { head: "x-gorro-armador", chest: "x-colete-armador", hands: "bracadeiras-couro", ...leather }, w: ["sword", 17], k: 1.08, act: "bola" },
  "afogado-brejo": { app: { skin: "#6a9a8a", hair: "none", beard: "none", shirt: "#5a6a4a", pants: "#3e4a3a", dye: { "#8a7a5e": "#5e7a5a", "#5a4e3c": "#3a4e3c" } }, eq: { head: "x-algas", chest: "x-trapos" }, w: ["mace", NO], act: "abalo" },
  "marujo-afogado": { app: { skin: "#7ab0b4", hair: "none", beard: "none", shirt: "#c8dcd8", pants: "#3a5a6a", dye: { "#2f5a9a": "#2f6a6a", "#f0ece0": "#b8ccc4", "#c8382e": "#4e7a5a" } }, eq: { head: "x-algas", chest: "x-listrada", ...boots }, w: ["sword", 20], act: "giro" },
  "canhoneiro-fantasma": { app: { skin: "#a8e8f0", hair: "wild", hair1: "#8ad0e0", hair2: "#d0f8ff", beard: "big", shirt: "#c8f0f4", pants: "#6ab0c4", dye: { "#8a2f34": "#5aa8c0", "#5a1c22": "#2f6a84", "#c8a04a": "#d0f8ff", "#3a3440": "#4a90a8" } }, eq: { head: "x-tricornio", chest: "x-casaca", ...boots }, w: ["mace", 19], act: "bola", glow: "#1a6a8a", alpha: 0.72 },
  "vulto-nevasca": { app: { skin: "#d8ecf8", hair: "none", beard: "none", shirt: "#c8dcec", dye: { "#4a3e5e": "#b8d0e4", "#2a2238": "#7a9ab8", "#a88ad0": "#ffffff", "#120c1a": "#1a2a3a" } }, eq: { head: "x-capuz-sombra", chest: "x-manto-longo" }, w: ["mace", NO], act: "nova", glow: "#1a4a6a", alpha: 0.7 },
  "sentinela-congelada": { app: { skin: "#a8d0e4", hair: "none", beard: "none", shirt: "#8ab0c8", dye: { ...PL("#a8d4ec", "#5a8aa8", "#e0f6ff", "#d0f0ff"), "#2f55a8": "#4a7a9a", "#203a78": "#2f5470" } }, eq: { head: "elmo-cavaleiro", chest: "couraca-cavaleiro", shoulders: "ombreiras-aco", hands: "manoplas-aco", legs: "grevas-aco", feet: "botas-aco" }, w: ["greatsword", 1], k: 1.1, act: "brutal", glow: "#0a3a5a" },
  queimado: { app: { skin: "#4a3230", hair: "none", beard: "none", shirt: "#3a2624", pants: "#2a1c1c", dye: { "#8a7a5e": "#4a2e28", "#5a4e3c": "#ff7a1a", "#c8b48a": "#ff9a3a" } }, eq: { chest: "x-trapos" }, w: ["mace", NO], act: "abalo", glow: "#8a2400" },
  carpideira: { app: { female: true, skin: "#c8ccd8", hair: "none", beard: "none", shirt: "#8a86a4", dye: { "#4a3e5e": "#6a6688", "#2a2238": "#3a3650", "#a88ad0": "#c8c4d8" } }, eq: { head: "x-veu", chest: "x-manto-longo" }, w: ["wand", NO], act: "nova", glow: "#1a1a4a", alpha: 0.88 },
  "cavaleiro-sem-rosto": { app: { skin: "#2a2430", hair: "none", beard: "none", shirt: "#2e2a38", dye: { ...PL("#4e4a5e", "#2a2636", "#7a748e", "#8a6ab8"), "#2f55a8": "#5a2a4a", "#203a78": "#3a1a30", "#93232f": "#2e2440", "#4a3e5e": "#2e2a3a", "#ff8a3a": "#b86aff" } }, eq: { head: "x-capuz-sombra", chest: "couraca-cavaleiro", shoulders: "ombreiras-aco", hands: "manoplas-aco", legs: "grevas-aco", feet: "botas-aco", back: "capa-carmesim" }, w: ["greatsword", 2], k: 1.14, act: "brutal", glow: "#1a0a30" },
  "eco-imperio": { app: { skin: "#c8a8f0", hair: "swept", hair1: "#8a5ae0", hair2: "#d8b8ff", beard: "none", shirt: "#7a4ac0", pants: "#4a2a80", dye: { ...PL("#a87af0", "#5a34a0", "#e0ccff", "#ffd8ff"), "#2f55a8": "#5a2ab0", "#203a78": "#34186a" } }, eq: { chest: "couraca-cavaleiro", shoulders: "ombreiras-aco", hands: "manoplas-aco", legs: "grevas-aco", feet: "botas-aco" }, w: ["sword", 2, 2], act: "triplo", glow: "#4a10a0", alpha: 0.8 },
  "vulto-partido": { app: { skin: "#1a1024", hair: "none", beard: "none", shirt: "#2a1a3a", dye: { "#4a3e5e": "#3a1a5e", "#2a2238": "#14081e", "#a88ad0": "#ff5ad0", "#ff8a3a": "#ff5ad0" } }, eq: { head: "x-capuz-sombra", chest: "x-manto-longo", shoulders: "x-ombreira-unica" }, w: ["axes", 17], act: "ceifada", glow: "#3a0a5a", alpha: 0.82 },
};
// raros de forma humana: ninguém repete a roupa do bando
const plates = { hands: "manoplas-aco", legs: "grevas-aco", feet: "botas-aco" };
const raro = (de: string, o: Partial<Pessoa> & { app?: Partial<Appearance> }): Pessoa => ({ ...PESSOAS[de], ...o, app: { ...PESSOAS[de].app, ...o.app } });
Object.assign(PESSOAS, {
  "ze-tres-dedos": raro("bandido", { app: { hair: "medio", hair1: "#2a1e1a", hair2: "#5a4030", beard: "short", dye: { "#3a3440": "#5a2a22", "#8a2f34": "#7a5a2e", "#5a1c22": "#4a341a" } }, eq: { head: "x-tricornio", chest: "x-casaca", shoulders: "x-ombreira-unica", hands: "bracadeiras-couro", ...leather, back: "capa-viagem" }, w: ["axes", 1], act: "ceifada" }),
  "noiva-do-poco": raro("carpideira", { app: { skin: "#b8e0e0", hair: "medio", hair1: "#1e3a44", hair2: "#3a6a74", shirt: "#e8f4f4", dye: { "#c04a7a": "#d4e2dc", "#7a2a50": "#8ab0b0", "#e0b24a": "#8ac8c0", "#ff7a8a": "#e8ecec", "#ffb0b8": "#c8dcdc" } }, eq: { head: "r-coral", chest: "x-gala", back: "capa-sagrada" }, w: ["wand", NO], glow: "#0a3a44" }),
  "lenhador-sem-sombra": raro("lenhador-perdido", { app: { skin: "#2e2a3a", hair1: "#14121c", hair2: "#2a2638", shirt: "#1e1c28", pants: "#1a1822", dye: { "#7a6248": "#2a2634", "#4a3a2c": "#16141e", "#a89478": "#22202c", "#2f6a3c": "#1a1826", "#1e4a2a": "#100e18", "#a8683a": "#2a2634", "#6a3f24": "#16141e", "#cc9058": "#3a3648" } }, eq: { head: "x-chapeu-roto", chest: "x-manto-mineiro", shoulders: "x-ombreira-pele", ...boots, back: "capa-cacador" }, w: ["axe", 2], glow: "#0a0a2a" }),
  "sir-ulrico": raro("cavaleiro-desertor", { app: { dye: { "#bcc7d4": "#3a3640", "#75849a": "#1e1c24", "#dde5ee": "#6a6474", "#f0be4e": "#b8302c", "#dcd4c0": "#5a1a1e", "#2f56a6": "#1e1c24", "#3fa0e8": "#ff5a3a", "#e8b448": "#b8302c", "#203a6e": "#1e1c24", "#a9b5c4": "#3a3640", "#65758b": "#1e1c24", "#dfe7f0": "#7a7484", "#d9a544": "#b8302c", "#7f8896": "#4a4650" } }, eq: { head: "p3-head", chest: "p3-chest", shoulders: "g3-shoulders", hands: "p3-hands", legs: "p3-legs", feet: "p3-feet", back: "capa-carmesim" }, w: ["greatsword", 2], k: 1.12 }),
  "velha-do-passo": raro("sacerdote-musgo", { app: { female: true, skin: "#c8b8b0", hair: "medio", hair1: "#c8c8d0", hair2: "#f4f4f8", dye: { "#4a3e5e": "#6a7488", "#2a2238": "#3e465a", "#a88ad0": "#c8d8f0", "#a8743c": "#8a94a0" } }, eq: { chest: "x-manto-longo", shoulders: "x-ombreira-pele", back: "capa-viagem", ...boots }, w: ["staff", 2], act: "nova", k: 0.94 }),
  "dente-de-ouro": raro("saqueador", { app: { beard: "big", hair1: "#1e1614", hair2: "#3a2a24", dye: { "#e0d0b0": "#f0c040", "#b8382c": "#8a2440" } }, eq: { head: "x-turbante", chest: "r-moedas", shoulders: "x-ombreira-unica", hands: "manoplas-bronze", ...boots }, w: ["sword", 2], k: 1.1 }),
  "ultimo-naufrago": raro("naufrago-louco", { app: { shirt: "#d89a78", dye: { "#3a7a4a": "#5a8a4a" } }, eq: { head: "x-algas", chest: "r-barril" }, w: ["mace", 14], act: "abalo" }),
  "perna-de-ferro": raro("pirata", { app: { hair: "medio", hair1: "#5a1e1a", hair2: "#a84a34", dye: { "#8a2f34": "#2a4a6a", "#5a1c22": "#1a2e44" } }, eq: { head: "x-tricornio", chest: "x-casaca", shoulders: "ombreiras-aco", hands: "manoplas-aco", legs: "r-perna", feet: "botas-aco" }, w: ["sword", 20], k: 1.08, act: "pancada" }),
  contramestra: raro("batedor-bandido", { app: { hair: "medio", hair1: "#a02a1e", hair2: "#e86a3a", skin: "#e8b48e", shirt: "#f0e8d8", dye: { "#3f6a5a": "#2a2a34", "#a8683a": "#2f4a5a", "#6a3f24": "#1c2e3a", "#cc9058": "#5a8094", "#5d8a45": "#a8283a", "#35552b": "#5a1420", "#7a4e2e": "#2a2a34", "#47301e": "#16161e", "#a87848": "#4a4a58" } }, eq: { head: "x-bandana", chest: "c1-chest", shoulders: "x-ombreira-unica", hands: "bracadeiras-couro", legs: "calca-couro", feet: "c1-feet" }, w: ["axes", 1], k: 1.06 }),
  "sereia-muda": raro("carpideira", { app: { skin: "#a8e0d0", hair: "medio", hair1: "#1e7a7a", hair2: "#6ae0c8", shirt: "#4ab0a0" }, eq: { head: "r-coral", chest: "robe-arcano", shoulders: "gola-arcana" }, w: ["wand", 2], glow: "#063a34", alpha: 0.95 }),
  arpoador: raro("cacador-gelo", { app: { beard: "big", hair: "wild", hair1: "#3a4a5a", hair2: "#8aa0b4" }, eq: { chest: "chest-pele20", shoulders: "shoulders-pele20", hands: "b1-hands", legs: "legs-pele20", feet: "feet-pele20", back: "r-arpoes" }, w: ["staff", 16], k: 1.12 }),
  "vigia-eterno": raro("sentinela-congelada", { eq: { head: "r-gelo", chest: "g3-chest", shoulders: "g3-shoulders", ...plates, back: "capa-carmesim" }, app: { skin: "#7ac0e0", dye: { ...PL("#a8d4ec", "#5a8aa8", "#e0f6ff", "#d0f0ff"), "#a9b5c4": "#9ad0ec", "#65758b": "#4e86a8", "#dfe7f0": "#e8faff", "#d9a544": "#d0f0ff", "#a32a2c": "#2f5a88", "#6a181c": "#1e3a5a", "#93232f": "#2f5a88", "#c99a3e": "#d0f0ff" } }, w: ["greatsword", 2], k: 1.18, glow: "#0a3a5a" }),
  "a-queimada": raro("queimado", { app: { female: true, skin: "#5a3630", dye: { "#c04a7a": "#3a1c1c", "#7a2a50": "#1e0e10", "#e0b24a": "#ff8a2a", "#fbeef4": "#5a2a22" } }, eq: { head: "r-chamas", chest: "x-gala" }, w: ["wand", 2], act: "nova", glow: "#9a2c00" }),
  "malho-cego": raro("ferreiro-corrompido", { app: { shirt: "#b87a60", beard: "long", hair1: "#4a3a38", hair2: "#8a7068", skin: "#b87a60" }, eq: { head: "r-venda", shoulders: "avental-couro", hands: "b1-hands", legs: "b1-legs", feet: "botas-bronze" }, w: ["mace", 3], k: 1.24, act: "abalo", glow: "#3a0a00" }),
  "a-mascara": raro("sacerdote-musgo", { app: { skin: "#6a4a30", shirt: "#6a4a30", dye: { "#7b5636": "#3a7a5a", "#b48a5a": "#e8b84a", "#5a3a24": "#5a2a1e", "#efe4c8": "#f0d890" } }, eq: { head: "r-totem", chest: "b1-chest", shoulders: "b1-shoulders", hands: "b1-hands", legs: "b1-legs" }, w: ["staff", 0], act: "nova", k: 1.06 }),
  faroleiro: raro("zelador", { app: { beard: "big", hair: "calvo", hair1: "#d8d4c8", hair2: "#ffffff", dye: { "#8a2f34": "#c8a030", "#5a1c22": "#7a5a18" } }, eq: { chest: "x-casaca", ...boots, legs: "calca-couro", back: "r-farol" }, w: ["staff", 15], act: "nova", k: 1.06 }),
  sineiro: raro("cavaleiro-sem-rosto", { app: { dye: { "#a9b5c4": "#c8923e", "#65758b": "#7a5220", "#dfe7f0": "#f0c878", "#d9a544": "#4a3420", "#a32a2c": "#2a2030", "#6a181c": "#1a141e", "#93232f": "#2a2030", ...PL("#c8923e", "#7a5220", "#f0c878", "#4a3420") } }, eq: { head: "r-sino", chest: "g3-chest", shoulders: "ombreiras-aco", ...plates, back: "capa-carmesim" }, w: ["mace", 3], k: 1.18, act: "abalo", glow: "#2a1400" }),
  "capitao-severo": raro("legionario", { app: { beard: "short", hair1: "#4a4448", hair2: "#8a8488", dye: { "#aab4c0": "#e0b84a", "#6a7484": "#9a7428" } }, eq: { head: "x-galea", chest: "x-lorica", shoulders: "ombreiras-bronze", hands: "manoplas-bronze", legs: "grevas-bronze", feet: "botas-bronze", back: "manto-real" }, w: ["sword", 2, 2], k: 1.12 }),
  "experimento-doze": raro("cobaia", { app: { hair: "none", skin: "#8ad070", shirt: "#8ad070", dye: { "#7b5636": "#d8d4c8", "#b48a5a": "#f4f0e4", "#5a3a24": "#5a6470", "#3e2818": "#3a424c" } }, eq: { head: "r-parafusos", chest: "b1-chest", hands: "manoplas-aco", legs: "legs-pele10" }, k: 1.36, act: "abalo", glow: "#0e3a08" }),
  destilador: raro("alquimista", { eq: { head: "x-mascara-ave", chest: "x-manto-mineiro", hands: "bracadeiras-couro", ...leather, back: "r-tonel" }, w: ["mace", 23], k: 1.08, glow: "#1a0a20" }),
  "provador-real": raro("alquimista", { app: { skin: "#f0b8a0", beard: "short", hair1: "#3a2a20", hair2: "#6a4a34" }, eq: { head: "r-toque", chest: "x-jaleco", shoulders: "avental", hands: "luvas-seda", ...leather }, w: ["mace", 3], k: 1.2, act: "bola" }),
  "a-duquesa": raro("dama-corte", { app: { dye: { "#c04a7a": "#6a3098", "#7a2a50": "#3e1a60" } }, eq: { head: "r-peruca", chest: "x-gala", shoulders: "gola-arcana", hands: "luvas-seda", back: "manto-real" }, w: ["wand", 2], k: 1.08 }),
  "eco-perdido": raro("eco-imperio", { app: { dye: { "#bcc7d4": "#a87af0", "#75849a": "#5a34a0", "#dde5ee": "#e0ccff", "#f0be4e": "#ffd8ff", "#dcd4c0": "#c8a8f0", "#2f56a6": "#5a2ab0", "#203a6e": "#34186a", "#e8b448": "#ffd8ff", "#7f8896": "#7a4ac0" } }, eq: { head: "p3-head", chest: "p3-chest", shoulders: "p3-shoulders", hands: "p3-hands", legs: "p3-legs", feet: "p3-feet", back: "manto-estrelado" }, w: ["sword", 2, 2], k: 1.12 }),
} satisfies Record<string, Pessoa>);
// VERSÕES mais fortes da mesma gente (sim/data/versoes.ts): a mesma arma e o mesmo jeito, com uma peça que se vê de longe e outra cor de roupa
Object.assign(PESSOAS, {
  "bandido@1": raro("bandido", { app: { shirt: "#5a3a34", pants: "#2e2a2c" }, eq: { ...PESSOAS.bandido.eq, head: "x-tricornio", shoulders: "x-ombreira-unica" } }),
  "besteiro-bandido@1": raro("besteiro-bandido", { app: { hair1: "#8a8480", dye: { "#3f6a5a": "#8a2a2e" } }, eq: { ...PESSOAS["besteiro-bandido"].eq, head: "x-chapeu-ferro", shoulders: "x-ombreira-pele" } }),
  "barrileiro@1": raro("barrileiro", { app: { shirt: "#8a3a24", hair1: "#8a3a1e", beard: "big", dye: { "#3f6a5a": "#d8401e" } }, eq: { ...PESSOAS.barrileiro.eq, shoulders: "x-ombreira-unica" } }),
  "batedor-bandido@1": raro("batedor-bandido", { app: { hair1: "#8a2a24", hair2: "#c85a3a", shirt: "#2e3a4a", dye: LT("#3a3e4a", "#22242c", "#5e6474") }, eq: { ...PESSOAS["batedor-bandido"].eq, head: "x-bandana", shoulders: "x-ombreira-unica" } }),
  "aldeao-corrompido@1": raro("aldeao-corrompido", { app: { skin: "#7a9488", hair1: "#2a2c28", shirt: "#4a3a4e", pants: "#2e2a34" }, eq: { ...PESSOAS["aldeao-corrompido"].eq, head: "x-chapeu-roto" } }),
  "coveiro-corrompido@1": raro("coveiro-corrompido", { app: { skin: "#a8b0b4", hair1: "#c8c8c8", dye: { "#6a5a44": "#4a2a34", "#463a2c": "#2a1820" } }, eq: { ...PESSOAS["coveiro-corrompido"].eq, head: "x-capuz-sombra" } }),
  "jacente@1": raro("jacente", { app: { dye: Object.fromEntries(Object.entries(PESSOAS.jacente.app.dye ?? {}).map(([k, c]) => [k, `#${new THREE.Color(c).multiply(new THREE.Color("#d8c08a")).getHexString()}`])) }, eq: { ...PESSOAS.jacente.eq, back: "capa-carmesim" } }),
  "lenhador-perdido@1": raro("lenhador-perdido", { app: { hair1: "#3a2420", hair2: "#5a3a30", skin: "#b8a090", shirt: "#3a4a34", pants: "#2e2a28" }, eq: { ...PESSOAS["lenhador-perdido"].eq, head: "x-gorro-serra", shoulders: "x-ombreira-pele" } }),
  "catador-brejo@1": raro("catador-brejo", { app: { shirt: "#5a4a3a", dye: { "#6a5a44": "#8a6a3a", "#463a2c": "#4a3420" } }, eq: { ...PESSOAS["catador-brejo"].eq, head: "x-chapeu-ferro", shoulders: "x-ombreira-unica" } }),
  "desertor@1": raro("desertor", { app: { hair1: "#8a8480", pants: "#3a2a2e" }, eq: { ...PESSOAS.desertor.eq, shoulders: "ombreiras-aco", hands: "manoplas-aco" } }),
  "cavaleiro-desertor@1": raro("cavaleiro-desertor", { app: { dye: { ...PL("#4a4a58", "#2a2a34", "#7a7a8c", "#c8a04a"), "#2f55a8": "#8a2428", "#203a78": "#4a1418" } }, eq: { ...PESSOAS["cavaleiro-desertor"].eq } }),
  "arqueiro-desertor@1": raro("arqueiro-desertor", { app: { hair1: "#3a2a24", hair2: "#5a4438", dye: { "#4a8a4e": "#8a2e34", "#2f5f38": "#4a181e" } }, eq: { ...PESSOAS["arqueiro-desertor"].eq, shoulders: "x-ombreira-unica", hands: "bracadeiras-couro" } }),
  "saqueador@1": raro("saqueador", { app: { dye: { "#e0d0b0": "#b83228", "#b8382c": "#e0b24a" } } }),
  "saqueador@2": raro("saqueador", { app: { pants: "#3a3034", dye: { "#e0d0b0": "#34303a", "#b8382c": "#d8a83a" } }, eq: { ...PESSOAS.saqueador.eq, shoulders: "ombreiras-aco", hands: "manoplas-aco", legs: "grevas-aco" } }),
  "lanceiro-saqueador@1": raro("lanceiro-saqueador", { app: { pants: "#2e2a34", dye: { "#e0d0b0": "#34303a", "#b8382c": "#c83a2e", "#a8382c": "#c83a2e" } }, eq: { ...PESSOAS["lanceiro-saqueador"].eq, shoulders: "ombreiras-aco" } }),
  "atirador-funda@1": raro("atirador-funda", { app: { shirt: "#4a3a3e", pants: "#3a3034", dye: { "#3f6a5a": "#c83a2e" } }, eq: { ...PESSOAS["atirador-funda"].eq, shoulders: "x-ombreira-unica", hands: "bracadeiras-couro" } }),
  "curandeira@1": raro("curandeira", { app: { dye: { "#c8c4d8": "#b8342e", "#8a86a4": "#7a1e1e", "#4a3e5e": "#3a3038", "#2a2238": "#b8342e", "#a88ad0": "#f0c860" } }, eq: { ...PESSOAS.curandeira.eq, shoulders: "gola-arcana" } }),
} satisfies Record<string, Pessoa>);
// o Eco do Império luta com a classe de quem encontra: mesma luz roxa, a arma muda
for (const [cls, w] of Object.entries({ guerreiro: ["greatsword", 2], paladino: ["sword", 2, 2], cacador: ["bow", 2], barbaro: ["axe", 2], mago: ["staff", 2], clerigo: ["scepter", 50], bardo: ["lute", 50], ladino: ["daggers", 50] }) as [string, Pessoa["w"]][]) PESSOAS["eco-" + cls] = { ...PESSOAS["eco-imperio"], w };
export const isPessoa = (id: string) => id in PESSOAS;
const LOD = 1.6; // escultura mais grossa que a do jogador: monta bem mais rápido
export const prebuildPessoa = (body: string) => { const { app, eq, w } = PESSOAS[body]; adiantarCorpo({ ...MAN, ...app }, eq, LOD), adiantarArma(w[0], w[1], w[2] ?? null); };

// o raro com roupa dele; a versão da espécie com a dela ("saqueador@1"); e o resto com a do bando
export const vesteDe = (t: MonsterTpl) => (t.rare && PESSOAS[t.id] ? t.id : t.ver && PESSOAS[`${t.id}@${t.ver}`] ? `${t.id}@${t.ver}` : (t.body ?? t.id));
export class PersonView {
  group: THREE.Group;
  readonly lean = LEAN;
  private h: Hero;
  private d: Pessoa;
  private size: number;
  private swung = false;
  private last = new THREE.Vector3();
  private moveT = 0;
  private t = Math.random() * 20;
  private dead = false;
  private glow: THREE.Color | null;
  private op = 1;

  constructor(private sim: MonsterSim, scene: THREE.Scene, body = vesteDe(sim.tpl)) {
    const d = (this.d = PESSOAS[body]), h = (this.h = new Hero(scene));
    h.setOutfit(d.w[0], { ...MAN, ...d.app }, d.eq, d.w[1], d.w[2] ?? null, LOD);
    h.facing = sim.facing;
    this.group = h.rig.group;
    this.size = (d.k ?? 1) * (sim.tpl.scale ?? 1);
    this.group.scale.setScalar(HERO_SCALE * this.size);
    this.glow = d.glow ? new THREE.Color(d.glow) : null;
    for (const m of [h.rig.material, h.rig.weaponMaterial] as THREE.MeshToonMaterial[]) {
      if (sim.tpl.tint && body !== sim.tpl.id) m.color.set(sim.tpl.tint); // raro com figurino próprio não leva tinta
    }
    this.last.set(sim.pos.x, 0, sim.pos.z);
  }
  get topY() {
    return 1.86 * HERO_SCALE * this.size;
  }
  flash() {
    this.h.glow("#ffffff"), this.h.empurra(null, 1);
  }
  update(dt: number) {
    const s = this.sim, st = s.state, p = s.pos as THREE.Vector3;
    this.t += dt;
    this.moveT = Math.hypot(p.x - this.last.x, p.z - this.last.z) > dt * 0.3 ? 0.12 : this.moveT - dt;
    this.last.set(p.x, 0, p.z);
    if (st === "dead" && !this.dead) (this.dead = true), this.h.die();
    // o golpe sai de modo que a pancada caia no fim do preparo
    if (st === "windup") {
      const dur = s.cast ?? s.prep ?? s.tpl.windup;
      if (!this.swung && s.t >= dur - 0.2) (this.swung = true), this.h.swing(s.cast ? this.d.act : undefined);
    } else this.swung = false;
    const at = st === "dead" ? new THREE.Vector3(p.x, -Math.max(0, s.deadT - 2) * 0.5, p.z) : p;
    this.h.update(dt, at, s.facing, this.moveT > 0 && st !== "windup", st !== "idle" && st !== "wander");
    if (this.glow) for (const m of [this.h.rig.material, this.h.rig.weaponMaterial] as THREE.MeshToonMaterial[]) m.emissive.lerp(this.glow, m.emissive.r > 0.4 ? 0 : 1).multiplyScalar(0.8 + Math.sin(this.t * 3.4) * 0.2);
    if (s.rage && st !== "dead") (this.h.rig.material as THREE.MeshToonMaterial).emissive.set("#ff2a10").multiplyScalar(0.14 + Math.sin(this.t * 9) * 0.07);
    const op = s.hide && st !== "dead" ? (st === "windup" ? 0 : 0.16) : 1;
    this.op += (op - this.op) * Math.min(1, dt * 9);
    const a = (this.d.alpha ?? 1) * this.op, tr = a < 0.985;
    for (const m of [this.h.rig.material, this.h.rig.weaponMaterial] as THREE.MeshToonMaterial[]) {
      if (m.transparent !== tr) (m.transparent = tr), (m.needsUpdate = true);
      m.opacity = a;
    }
    this.group.visible = !(st === "dead" && s.deadT > 3.2) && this.op > 0.03 && this.h.ready;
  }
  dispose() {
    this.group.removeFromParent();
    // esqueleto e rosto têm textura na placa: quem sai de vista devolve (eram 120 perdidas a cada volta pelos acampamentos)
    this.h.rig.mesh.skeleton.dispose(), this.h.rig.face?.dispose();
    this.h.rig.material.dispose();
    this.h.rig.weaponMaterial.dispose();
  }
}

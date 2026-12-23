import * as THREE from "three";
import type { MonsterSim } from "../sim/monsterAI";
import type { Appearance, Equipment } from "./gear";
import { HERO_SCALE, Hero } from "./hero";
import type { WeaponId } from "./rig";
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
const MAN: Appearance = { female: false, skin: "#d8a078", hair: "short", hair1: "#4a3020", hair2: "#7a5236", beard: "short", shirt: "#c8b898", pants: "#5a4a3c" };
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
  // ---- Altamonte e Ferrovale
  desertor: { app: { hair: "short", hair1: "#7a5a3a", pants: "#3e4654" }, eq: { head: "x-chapeu-ferro", chest: "x-gibao-roto", hands: "bracadeiras-couro", ...boots }, w: ["sword", 0, 0], act: "pancada" },
  "cavaleiro-desertor": { app: { shirt: "#5e6670", pants: "#3c4354", dye: { ...PL("#7f8794", "#4e5664", "#aab2be", "#8a6a3a"), "#2f55a8": "#3a4a64", "#203a78": "#24303e" } }, eq: { head: "elmo-cavaleiro", chest: "couraca-cavaleiro", shoulders: "ombreiras-aco", hands: "manoplas-aco", legs: "grevas-aco", feet: "botas-aco", back: "capa-carmesim" }, w: ["greatsword", 1], k: 1.08, act: "investida" },
  "arqueiro-desertor": { app: { hair: "swept", hair1: "#c89a5a", hair2: "#e8c890", beard: "none", shirt: "#8a94a2", dye: { "#4a8a4e": "#3f5f98", "#2f5f38": "#24303e" } }, eq: { head: "head-couro10", chest: "x-gibao-roto", ...boots }, w: ["bow", 0], act: "chuva" },
  mineiro: { app: { skin: "#a8a08a", hair: "short", hair1: "#3a3430", beard: "big", shirt: "#a89478" }, eq: { head: "x-capacete-mineiro", chest: "x-manto-mineiro", hands: "bracadeiras-couro", ...boots }, w: ["axe", 10], act: "machadada", glow: "#1a0a2a" },
  // ---- sal, serra e deserto
  "catador-sal": { app: { skin: "#b87a54", hair: "none", beard: "none", shirt: "#e8dcc8", pants: "#c8b8a0", dye: { "#e0d0b0": "#f4ece0", "#b8382c": "#5a9aa8" } }, eq: { head: "x-turbante", chest: "x-trapos", ...boots }, w: ["staff", 12], act: "ceifada" },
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
// o Eco do Império luta com a classe de quem encontra: mesma luz roxa, a arma muda
for (const [cls, w] of Object.entries({ guerreiro: ["greatsword", 2], paladino: ["sword", 2, 2], cacador: ["bow", 2], barbaro: ["axe", 2], mago: ["staff", 2] }) as [string, Pessoa["w"]][]) PESSOAS["eco-" + cls] = { ...PESSOAS["eco-imperio"], w };
export const isPessoa = (id: string) => id in PESSOAS;
const LOD = 1.6; // escultura mais grossa que a do jogador: monta bem mais rápido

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

  constructor(private sim: MonsterSim, scene: THREE.Scene, body = sim.tpl.body ?? sim.tpl.id) {
    const d = (this.d = PESSOAS[body]), h = (this.h = new Hero(scene));
    h.setOutfit(d.w[0], { ...MAN, ...d.app }, d.eq, d.w[1], d.w[2] ?? null, LOD);
    h.facing = sim.facing;
    this.group = h.rig.group;
    this.size = (d.k ?? 1) * (sim.tpl.scale ?? 1);
    this.group.scale.setScalar(HERO_SCALE * this.size);
    this.glow = d.glow ? new THREE.Color(d.glow) : null;
    for (const m of [h.rig.material, h.rig.weaponMaterial] as THREE.MeshToonMaterial[]) {
      if (sim.tpl.tint) m.color.set(sim.tpl.tint);
    }
    this.last.set(sim.pos.x, 0, sim.pos.z);
  }
  get topY() {
    return 1.86 * HERO_SCALE * this.size;
  }
  flash() {
    this.h.glow("#ffffff");
  }
  update(dt: number) {
    const s = this.sim, st = s.state, p = s.pos as THREE.Vector3;
    this.t += dt;
    this.moveT = Math.hypot(p.x - this.last.x, p.z - this.last.z) > dt * 0.3 ? 0.12 : this.moveT - dt;
    this.last.set(p.x, 0, p.z);
    if (st === "dead" && !this.dead) (this.dead = true), this.h.die();
    // o golpe sai de modo que a pancada caia no fim do preparo
    if (st === "windup") {
      const dur = s.cast ?? s.tpl.windup;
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
    this.group.visible = !(st === "dead" && s.deadT > 3.2) && this.op > 0.03;
  }
  dispose() {
    this.group.removeFromParent();
    this.h.rig.material.dispose();
    this.h.rig.weaponMaterial.dispose();
  }
}

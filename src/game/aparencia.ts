import { CORES, OLHOS, PELES, type Aparencia } from "../sim/data/aparencia";
import { CLASSES } from "../sim/data/classes";
import { tpl } from "../sim/data/items";
import type { CharacterData } from "../sim/character";
import type { EquipSlot, ItemInstance } from "../sim/types";
import { CLASS_APPEARANCE, type Appearance, type Equipment } from "./gear";
import { vestir } from "./gear-classe";
import { V_NATAL } from "./armas-natal";
import { vesteNatal } from "./trajes-natal";
import { MAIN_OF, type WeaponId } from "./rig";

// da escolha (sim/data/aparencia.ts) pro corpo que a escultura entende. A roupa de baixo continua a da classe
export function corpoDe(arma: WeaponId, a?: Aparencia | null): Appearance {
  const base = CLASS_APPEARANCE[MAIN_OF[arma]];
  if (!a) return base;
  const skin = PELES[a.pele], [, hair1, hair2] = CORES[a.cor];
  // o Bárbaro anda de peito nu; a Bárbara usa um colete de couro (gear.ts, baseBody)
  const shirt = base.shirt === base.skin ? skin : base.shirt;
  return { ...base, female: a.fem, skin, hair: a.cabelo, hair1, hair2, beard: a.fem ? "none" : a.barba, shirt, olho: OLHOS[a.olhos][1], rosto: a.rosto, marca: a.marca };
}
// tudo o que se vê num personagem: arma, corpo, roupa e escudo. Serve pro jogo, pra tela de criação e pros outros jogadores
export function trajeDe(d: Pick<CharacterData, "cls" | "equip" | "ap" | "fant">) {
  const eq: Equipment = {};
  for (const [slot, it] of Object.entries(d.equip) as [EquipSlot, ItemInstance][]) {
    const t = tpl(it.tpl);
    if (t.visual && slot !== "weapon") eq[slot as "head"] = t.visual;
  }
  const w = (d.equip.weapon && tpl(d.equip.weapon.tpl).weaponVisual) ?? { type: CLASSES[d.cls].weapon, variant: 0 };
  // com a fantasia, as peças dela entram no lugar das vestidas e a arma continua do mesmo tipo, na versão de Natal
  if (d.fant === "natal") { const esq = (w as { esq?: number }).esq; return { w: { type: w.type, variant: V_NATAL }, app: corpoDe(w.type, d.ap), look: vestir(MAIN_OF[w.type], vesteNatal(d.cls) as Equipment), shield: esq === undefined ? -1 : Math.floor(esq / 10000) * 10000 + V_NATAL }; }
  return { w, app: corpoDe(w.type, d.ap), look: vestir(MAIN_OF[w.type], eq), shield: (w as { esq?: number }).esq ?? -1 }; // −1: nada na esquerda, nem o orbe que os inimigos ganham de graça
}
// o brilho do reforço é do equipamento: some junto com ele debaixo da fantasia
export const brilhaDe = (d: Pick<CharacterData, "equip" | "fant">): CharacterData["equip"] => (d.fant ? {} : d.equip);

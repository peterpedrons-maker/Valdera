import { SKILLS } from "../sim/data/skills";
import type { ClassId } from "../sim/types";

// Feitio: a forma do clarão da pancada e do anel no chão, calculada pra cada habilidade. Cada classe tem as suas famílias de desenho, e dentro
// dela o número de pontas muda de uma habilidade pra outra: nunca saem dois iguais (conferido por tools/confere-efeitos.mjs). Sem Three.js.
export type Aro = "partido" | "tracejo" | "dente" | "raio" | "onda" | "conta" | "poligono" | "petala" | "lua" | "garra" | "estrela" | "folha";
export type Clarao = "lasca" | "lamina" | "cruz" | "sol" | "seta" | "folha" | "garra" | "brasa" | "gelo" | "runa" | "petala" | "halo" | "corda" | "nota" | "foice" | "agulha";
export interface Feitio { aro: Aro; n: number; clarao: Clarao; m: number }
const FAMILIA: Record<ClassId, [Aro[], Clarao[]]> = {
  guerreiro: [["partido", "poligono"], ["lasca", "lamina"]],
  paladino: [["raio", "estrela"], ["cruz", "sol"]],
  cacador: [["tracejo", "folha"], ["seta", "folha"]],
  barbaro: [["dente", "garra"], ["garra", "brasa"]],
  mago: [["poligono", "conta"], ["gelo", "runa"]],
  clerigo: [["petala", "raio"], ["petala", "halo"]],
  bardo: [["onda", "conta"], ["corda", "nota"]],
  ladino: [["lua", "estrela"], ["foice", "agulha"]],
};
const ORDEM: ClassId[] = ["guerreiro", "paladino", "cacador", "barbaro", "mago", "clerigo", "bardo", "ladino"];
export const FEITIO: Record<string, Feitio> = {};
const usados = new Set<string>();
const livre = (tipo: string, n: number) => { while (usados.has(`${tipo}:${n}`)) n++; usados.add(`${tipo}:${n}`); return n; };
for (const c of ORDEM) SKILLS.filter((s) => !s.cls || s.cls === c).filter((s) => s.kind !== "passive").sort((a, b) => +!!a.soon - +!!b.soon).forEach((s, i) => {
  if (FEITIO[s.id]) return; // as que todos têm entram uma vez só
  const [a, k] = FAMILIA[c], aro = a[i % 2], clarao = k[(i >> 1) % 2];
  FEITIO[s.id] = { aro, n: livre("aro " + aro, (aro === "poligono" ? 5 : aro === "onda" || aro === "conta" ? 6 : 4) + (i % 5)), clarao, m: livre("clarao " + clarao, 3 + (i % 4)) };
});
// golpe automático: um por arma, com o desenho do ferro dela
([["greatsword", "lamina"], ["katana", "lamina"], ["sword", "cruz"], ["mace", "sol"], ["bow", "seta"], ["crossbow", "seta"], ["axe", "garra"], ["axes", "garra"], ["staff", "runa"], ["wand", "gelo"], ["crozier", "halo"], ["bell", "petala"], ["lute", "corda"], ["flute", "nota"], ["daggers", "foice"], ["claws", "agulha"], ["longsword", "lamina"], ["warhammer", "sol"], ["shortsword", "foice"], ["halberd", "lamina"], ["twinswords", "lamina"], ["flail", "sol"], ["handbows", "seta"], ["club", "garra"], ["scythe", "runa"], ["banner", "halo"], ["scepter", "halo"], ["maracas", "nota"]] as [string, Clarao][]).forEach(([w, k]) => (FEITIO["auto-" + w] = { aro: "partido", n: livre("aro partido", 2), clarao: k, m: livre("clarao " + k, 2) }));

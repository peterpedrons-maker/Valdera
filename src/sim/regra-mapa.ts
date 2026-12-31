import { CHEGADAS, mapaDe, type Mapa } from "./data/passagens";
import { PEDRAS } from "./data/pedras";
import { VOLTA } from "./data/lugares";

// A REGRA DE CADA LUGAR (PVP.md, "Mapas"). Quem chega vê na hora, e o selo fica na tela.
// Dentro de um mapa disputado ou aberto, as cidades, os vilarejos e as bocas de passagem são zona de paz.
export type RegraPvp = "seguro" | "disputado" | "aberto";
export const REGRA_MAPA: Record<Mapa, RegraPvp> = { vale: "seguro", estrada: "seguro", morro: "disputado", baixada: "disputado", breu: "disputado", brejo: "disputado", altamonte: "disputado", floresta: "disputado", salinas: "disputado", ferrovale: "disputado", passo: "aberto", garganta: "aberto" };
export const REGRA_TEXTO: Record<RegraPvp, { nome: string; diz: string; cor: string }> = {
  seguro: { nome: "Área segura", diz: "Ninguém pode atacar você aqui. Só duelo, se os dois quiserem.", cor: "#8fe07a" },
  disputado: { nome: "Território disputado", diz: "A facção inimiga pode atacar você a qualquer hora. Cidades e vilarejos são zona de paz.", cor: "#ffb03a" },
  aberto: { nome: "PvP aberto", diz: "Qualquer jogador pode atacar você, menos o seu grupo e a sua guilda. Cidades e vilarejos são zona de paz.", cor: "#ff4a3a" },
};
export const PAZ = { cidade: 28, vila: 20, chegada: 9 };
const ZONAS_PAZ = new Map<Mapa, [number, number, number][]>();
for (const p of PEDRAS) { const l = ZONAS_PAZ.get(p.mapa) ?? ZONAS_PAZ.set(p.mapa, []).get(p.mapa)!, c = VOLTA[p.mapa]; l.push([...p.volta, p.volta[0] === c[0] && p.volta[1] === c[1] ? PAZ.cidade : PAZ.vila]); }
for (const [x, z] of CHEGADAS) { const m = mapaDe(z), l = ZONAS_PAZ.get(m) ?? ZONAS_PAZ.set(m, []).get(m)!; l.push([x, z, PAZ.chegada]); }
// masmorra (x de 1000 pra cima) é segura: lá o inimigo é outro
export const regraDoMapa = (x: number, z: number): RegraPvp => (x >= 1000 ? "seguro" : REGRA_MAPA[mapaDe(z)]);
export const emPaz = (x: number, z: number) => !!ZONAS_PAZ.get(mapaDe(z))?.some(([a, b, r]) => Math.max(Math.abs(a - x), Math.abs(b - z)) <= r);
export const regraAqui = (x: number, z: number): RegraPvp => { const r = regraDoMapa(x, z); return r !== "seguro" && emPaz(x, z) ? "seguro" : r; };

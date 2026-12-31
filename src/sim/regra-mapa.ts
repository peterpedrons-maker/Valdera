import { CHEGADAS, mapaDe, type Mapa } from "./data/passagens";
import { PEDRAS } from "./data/pedras";

// A REGRA DE CADA LUGAR (PVP.md, "Mapas"). Quem chega vê na hora, e o selo fica na tela.
// Dentro de um mapa disputado ou aberto, as cidades, os vilarejos e as bocas de passagem são zona de paz.
export type RegraPvp = "seguro" | "disputado" | "aberto";
export const REGRA_MAPA: Record<Mapa, RegraPvp> = { vale: "seguro", estrada: "seguro", morro: "disputado", baixada: "disputado", breu: "disputado", brejo: "disputado", altamonte: "disputado", floresta: "disputado", salinas: "disputado", ferrovale: "disputado", passo: "aberto", garganta: "aberto" };
export const REGRA_TEXTO: Record<RegraPvp, { nome: string; diz: string; cor: string }> = {
  seguro: { nome: "Área segura", diz: "Ninguém pode atacar você aqui. Só duelo, se os dois quiserem.", cor: "#8fe07a" },
  disputado: { nome: "Território disputado", diz: "A facção inimiga pode atacar você a qualquer hora. Cidades e vilarejos são zona de paz.", cor: "#ffb03a" },
  aberto: { nome: "PvP aberto", diz: "Qualquer jogador pode atacar você, menos o seu grupo e a sua guilda. Cidades e vilarejos são zona de paz.", cor: "#ff4a3a" },
};
// o tamanho de cada cidade e vilarejo, contado de onde se acorda: até o último morador, com folga. Mudou gente de lugar: `npm run guerra` confere
export const PAZ_CHEGADA = 9, FOLGA = 14;
type Caixa = [x0: number, x1: number, z0: number, z1: number];
const CIDADES: Record<string, Caixa> = {
  "Tresvias": [-43, 40, -27, 4], "Pouso dos Barqueiros": [-19, 22, -18, 10], "Posto da Estrada": [-24, 21, -19, 12], "Légua Sete": [-9, 18, -11, 13], "Pouso dos Canteiros": [-22, 18, -21, 4], "Meia Encosta": [-15, 8, -17, 15],
  "Porteira da Baixada": [-10, 12, -11, 3], "Vigília": [-11, 13, -14, 4], "Pouso da Lanterna": [-15, 18, -23, 4], "Boa Volta": [-13, 19, -14, 8], "Porto das Estacas": [-26, 22, -18, 34], "Tabuado": [-16, 14, -14, 13],
  "Vila da Penhora": [-38, 40, -31, 12], "Seara": [-14, 34, -39, 0], "Bocaferro": [-38, 39, -29, 23], "Toco Aceso": [-22, 22, -33, 0], "Marco Zero": [-48, 45, -36, 21], "Fala Baixa": [-24, 20, -31, 2],
  "Maré Baixa": [-44, 50, -29, 24], "Poço Doce": [-2, 32, -42, 0], "Trinta e Uma": [-52, 38, -50, 30], "Última Brasa": [-19, 24, -38, 1], "Sombra Grande": [-52, 38, -50, 26], "Vau Seco": [-19, 26, -38, 6],
};
const ZONAS_PAZ = new Map<Mapa, Caixa[]>(), guarda = (m: Mapa, c: Caixa) => (ZONAS_PAZ.get(m) ?? ZONAS_PAZ.set(m, []).get(m)!).push(c);
for (const p of PEDRAS) { const [x, z] = p.volta, c = CIDADES[p.nome]; guarda(p.mapa, [x + c[0] - FOLGA, x + c[1] + FOLGA, z + c[2] - FOLGA, z + c[3] + FOLGA]); }
for (const [x, z] of CHEGADAS) guarda(mapaDe(z), [x - PAZ_CHEGADA, x + PAZ_CHEGADA, z - PAZ_CHEGADA, z + PAZ_CHEGADA]);
// masmorra (x de 1000 pra cima) é segura: lá o inimigo é outro
export const regraDoMapa = (x: number, z: number): RegraPvp => (x >= 1000 ? "seguro" : REGRA_MAPA[mapaDe(z)]);
export const emPaz = (x: number, z: number) => !!ZONAS_PAZ.get(mapaDe(z))?.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d);
export const regraAqui = (x: number, z: number): RegraPvp => { const r = regraDoMapa(x, z); return r !== "seguro" && emPaz(x, z) ? "seguro" : r; };

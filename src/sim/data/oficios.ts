import type { ClassId, StatKey, Tier } from "../types";
import { ENGRAVE, scrollId, type Rarity } from "./extras";
import { BZ } from "./baixada";
import { KZ } from "./garganta";
import { NZ } from "./passo";
import { SZ } from "./salinas";
import { HZ } from "./floresta";
import { GZ } from "./ferrovale";
import { AZ } from "./altamonte";
import { FZ } from "./brejo";
import { DZ } from "./breu";
import { EZ } from "./estrada";
import { MZ } from "./morro";
import type { Mapa } from "./passagens";
import { LINHAS } from "./fabrico";

// OFÍCIOS (desenho completo em OFICIOS.md): o que se coleta, com que ferramenta, onde nasce e o que se faz com aquilo.
// Os tiers vão até onde vão os mapas: por enquanto Baixo, Médio e Alto.
export type OficioId = "mineracao" | "lenhador" | "ervas" | "couro" | "pesca";
export interface Oficio {
  id: OficioId;
  nome: string;
  ferramenta: string;
  verbo: string; // o que aparece na barra
  ponto: Record<Tier, string>; // nome do que se coleta no mundo
  onde: string;
}
const T5 = (a: string, b: string, c: string, d: string, e: string): Record<Tier, string> => ({ baixo: a, medio: b, alto: c, altissimo: d, supremo: e });
export const OFICIOS: Record<OficioId, Oficio> = {
  mineracao: { id: "mineracao", nome: "Mineração", ferramenta: "Picareta", verbo: "Minerando", ponto: T5("Veio de ferro", "Veio de prata", "Veio de aço negro", "Veio de basalto", "Veio de mítrio"), onde: "Em cavernas, minas e ao pé dos paredões." },
  lenhador: { id: "lenhador", nome: "Lenhador", ferramenta: "Machadinha", verbo: "Cortando lenha", ponto: T5("Pinho marcado", "Carvalho marcado", "Freixo marcado", "Ébano marcado", "Teixo marcado"), onde: "Na beira das matas. A árvore boa tem uma fita vermelha." },
  couro: { id: "couro", nome: "Couro", ferramenta: "Faca", verbo: "Tirando o couro", ponto: T5("Couro cru", "Couro grosso", "Couro de urso", "Couro de lagarto", "Couro imperial"), onde: "No corpo das feras, depois de pegar o saque." },
  pesca: { id: "pesca", nome: "Pesca", ferramenta: "Vara", verbo: "Pescando", ponto: T5("Cardume de lambari", "Cardume de dourado", "Rebojo de pirarucu", "Cardume de peixe-brasa", "Cardume de peixe-lua"), onde: "Na beira do rio e do lago, onde a água borbulha." },
  ervas: { id: "ervas", nome: "Ervas", ferramenta: "Foice", verbo: "Colhendo", ponto: T5("Erva-do-trigal", "Folha-do-breu", "Flor-de-gelo", "Pimenta-de-brasa", "Raiz-da-pedra"), onde: "Em campo aberto, brejo e debaixo da mata." },
};
export const TIERS_T: Tier[] = ["baixo", "medio", "alto", "altissimo", "supremo"];
export const NIVEL_T: Record<Tier, number> = { baixo: 1, medio: 20, alto: 40, altissimo: 60, supremo: 80 }; // nível do ofício que cada tier pede
export const OFICIO_MAX = 100;

// ------------------------------------------------------------------ recursos (ficam no Saco de Recursos, fora da mochila)
export interface Recurso {
  id: string;
  nome: string;
  tier: Tier;
  of: OficioId;
  peso: number; // chance em 100 de sair numa coleta; 0 = achado ou feito no balcão
  achado?: boolean;
  feito?: boolean;
  serve: string;
}
export const RECURSO: Record<string, Recurso> = {};
type L = [string, [string, string, string], number, string, ("achado" | "feito")?];
const poe = (of: OficioId, l: L[]) => {
  for (const [k, nomes, peso, serve, q] of l) for (const [tier, nome] of [["baixo", nomes[0]], ["medio", nomes[1]], ["alto", nomes[2]]] as [Tier, string][]) RECURSO[`${k}-${tier}`] = { id: `${k}-${tier}`, nome, tier, of, peso, serve, achado: q === "achado", feito: q === "feito" };
};
poe("mineracao", [
  ["minerio", ["Ferro bruto", "Prata bruta", "Aço negro bruto"], 62, "Pedra de Refino, runa de ataque e ferramentas."],
  ["lisa", ["Pedra lisa", "Pedra lisa azul", "Pedra lisa negra"], 26, "É a base de toda runa."],
  ["cristal", ["Cristal turvo", "Cristal claro", "Cristal de geada"], 12, "Runa de resistência mágica."],
  ["cristal-raro", ["Cristal vivo", "Olho-de-prata", "Olho-da-serra"], 0, "Achado raro. Melhora a Picareta, faz a Runa da Agulha e entra nas melhores armas.", "achado"],
  ["lingote", ["Lingote de ferro", "Lingote de prata", "Lingote de aço negro"], 0, "Metal limpo, pronto pra forja: armas, placas e escudos.", "feito"],
]);
poe("lenhador", [
  ["lenha", ["Lenha de pinho", "Lenha de carvalho", "Lenha de freixo"], 60, "Vira carvão com o ferreiro."],
  ["madeira", ["Tábua de pinho", "Tábua de carvalho", "Tábua de freixo"], 26, "Runa de defesa e cabo de ferramenta."],
  ["seiva", ["Seiva de pinho", "Seiva de carvalho", "Seiva de freixo"], 14, "Runa de regeneração."],
  ["cerne", ["Cerne vermelho", "Cerne negro", "Cerne azul"], 0, "Achado raro. Melhora a Machadinha e entra nos melhores arcos e cajados.", "achado"],
  ["haste", ["Haste de pinho", "Haste de carvalho", "Haste de freixo"], 0, "Madeira aparada e encerada: cabo, arco e cajado.", "feito"],
  ["carvao", ["Carvão miúdo", "Carvão de lei", "Carvão azul"], 0, "Entra em toda Pedra de Refino.", "feito"],
]);
poe("ervas", [
  ["folha", ["Erva-do-trigal", "Folha-do-breu", "Folha-de-geada"], 60, "Tinta de runa e poção de vida."],
  ["raiz", ["Raiz doce", "Raiz amarga", "Raiz fria"], 27, "Tinta de runa, poção de mana e runa de vida."],
  ["flor", ["Flor de malva", "Flor de lanterna", "Flor-de-gelo"], 13, "Elixir, que cura vida e mana de uma vez."],
  ["flor-rara", ["Malva-branca", "Lanterna-azul", "Flor-da-lua"], 0, "Achado raro. Melhora a Foice, faz a Runa da Névoa e tinge as melhores roupas.", "achado"],
  ["tecido", ["Pano cru", "Pano encorpado", "Pano de inverno"], 0, "Fibra de folha fiada e tecida: roupa de mago e forro de couro.", "feito"],
  ["tinta", ["Tinta de runa", "Tinta de runa negra", "Tinta de runa azul"], 0, "Três em cada runa.", "feito"],
]);
poe("couro", [
  ["couro", ["Couro cru", "Couro grosso", "Couro de fera"], 60, "Pergaminhos de Bênção e de Precisão."],
  ["garra", ["Garra", "Garra curva", "Garra de fera"], 23, "Runa de precisão."],
  ["tendao", ["Tendão", "Tendão grosso", "Tendão de fera"], 17, "Runa de velocidade de movimento e linha de pesca."],
  ["tendao-raro", ["Tendão prateado", "Tendão negro", "Tendão azulado"], 0, "Achado raro. Pergaminho de Bênção, Runa do Punho, uma Faca melhor e as melhores roupas de couro.", "achado"],
  ["curtido", ["Couro curtido", "Couro curtido grosso", "Couro de fera curtido"], 0, "Couro que não apodrece: roupa, forro e cinta de arma.", "feito"],
]);
poe("pesca", [
  ["peixe", ["Lambari", "Dourado", "Pirarucu"], 58, "A Zilda cozinha: comida que deixa mais forte por um tempo."],
  ["oleo", ["Óleo de peixe", "Óleo grosso", "Óleo de fundo"], 24, "Óleo de têmpera, que ajuda no refino."],
  ["concha", ["Concha de rio", "Concha azul", "Concha negra"], 18, "Runa de bloqueio."],
  ["perola", ["Pérola de rio", "Pérola negra", "Pérola azul"], 0, "Achado raro. Melhora a Vara.", "achado"],
]);
export const SACO_MAX = 999;
export const recursosDe = (of: OficioId, tier: Tier) => Object.values(RECURSO).filter((q) => q.of === of && q.tier === tier);

// ------------------------------------------------------------------ ferramentas: 1 a 5, uma por tier. Não quebram; melhoram com o Nilo
export interface PassoF { ouro: number; nivel: number; custa: [string, number][] }
export const FERRAMENTA: Record<OficioId, PassoF[]> = {
  mineracao: [{ ouro: 120, nivel: 1, custa: [] }, { ouro: 3200, nivel: 20, custa: [["minerio-baixo", 80], ["madeira-baixo", 20], ["cristal-raro-baixo", 2]] }, { ouro: 9500, nivel: 40, custa: [["minerio-medio", 90], ["madeira-medio", 24], ["cristal-raro-medio", 3]] }],
  lenhador: [{ ouro: 120, nivel: 1, custa: [] }, { ouro: 3200, nivel: 20, custa: [["minerio-baixo", 50], ["madeira-baixo", 30], ["cerne-baixo", 2]] }, { ouro: 9500, nivel: 40, custa: [["minerio-medio", 60], ["madeira-medio", 36], ["cerne-medio", 3]] }],
  couro: [{ ouro: 80, nivel: 1, custa: [] }, { ouro: 2800, nivel: 20, custa: [["minerio-baixo", 40], ["couro-baixo", 30], ["tendao-raro-baixo", 2]] }, { ouro: 8400, nivel: 40, custa: [["minerio-medio", 50], ["couro-medio", 40], ["tendao-raro-medio", 3]] }],
  pesca: [{ ouro: 100, nivel: 1, custa: [] }, { ouro: 3000, nivel: 20, custa: [["madeira-baixo", 40], ["tendao-baixo", 12], ["perola-baixo", 2]] }, { ouro: 9000, nivel: 40, custa: [["madeira-medio", 50], ["tendao-medio", 16], ["perola-medio", 3]] }],
  ervas: [{ ouro: 80, nivel: 1, custa: [] }, { ouro: 2800, nivel: 20, custa: [["minerio-baixo", 40], ["madeira-baixo", 20], ["flor-rara-baixo", 2]] }, { ouro: 8400, nivel: 40, custa: [["minerio-medio", 50], ["madeira-medio", 24], ["flor-rara-medio", 3]] }],
};
export const NOME_F = (of: OficioId, n: number) => `${OFICIOS[of].ferramenta} ${["", "simples", "de prata", "de aço negro", "de basalto", "de mítrio"][n]}`.trim();

// ------------------------------------------------------------------ números
export const xpOficio = (n: number) => 9 + Math.round(11 * Math.pow(n, 1.82)); // nível 20 em umas 4 horas, 40 em 15
export const XP_T: Record<Tier, number> = { baixo: 10, medio: 22, alto: 48, altissimo: 90, supremo: 160 };
// segundos por coleta: de 5,6 a 3
export const tempoColeta = (nivel: number, ferr: number) => Math.max(3, 5.6 - 0.9 * (ferr - 1) - 0.02 * (nivel - 1));
// baú enroscado no anzol: ouro na hora
export const CHANCE_BAU = 0.025;
export const BAU: Record<Tier, [number, number]> = { baixo: [60, 180], medio: [350, 900], alto: [1500, 3600], altissimo: [5000, 11000], supremo: [14000, 30000] };
// couro: só bicho de pelo ou escama. Morto-vivo não serve, e inseto não tem o que tirar
const FERAS = new Set("lobo lobo-negro lobo-branco cao-selvagem raposa mastim javali texugo javali-musgo toupeira tatu urso urso-negro urso-branco gatodomato lince pantera doninha boca-larga lagarto-brejo serpe-areia serpe-do-poco besta-carga serpente-mare salamandra lagarto-lava jiboia bode carneiro cabra-abismo cabra-cega cervo mula baio touro mamute morsa ratazana rato marmota foca macaco gorila lobo-alfa uivo olho-branco barriguda pele-de-pedra escoriano".split(" "));
export const temCouro = (t: { id: string; body?: string; undead?: boolean }) => !t.undead && (FERAS.has(t.id) || FERAS.has(t.body ?? ""));
// quantas vezes se tira couro de um corpo
export const pelesDe = (t: { boss?: boolean; rare?: boolean; radius: number }) => (t.boss ? 6 : t.rare ? 3 : t.radius >= 0.55 ? 2 : 1);
export const tierCouro = (nivel: number): Tier => (nivel <= 20 ? "baixo" : nivel <= 40 ? "medio" : "alto");
export const chanceAchado = (nivel: number, ferr: number) => 0.025 + 0.025 * (nivel / 100) + 0.004 * (ferr - 1);

// ------------------------------------------------------------------ onde nasce: regiões de cada mapa. O ponto some e volta noutro lugar da mesma região
export interface Regiao {
  mapa?: Mapa;
  andar?: string; // ou um andar de masmorra
  of: OficioId;
  tier: Tier;
  x: number;
  z: number;
  r: number;
  n: number; // pontos de pé ao mesmo tempo
}
const R = (mapa: Mapa, cz: number, of: OficioId, tier: Tier, ...l: [number, number, number, number][]): Regiao[] => l.map(([x, z, r, n]) => ({ mapa, of, tier, x, z: z + cz, r, n }));
const A = (tier: Tier, ...l: [string, number][]): Regiao[] => l.map(([andar, n]) => ({ andar, of: "mineracao" as const, tier, x: 0, z: 0, r: 0, n }));
export const REGIOES: Regiao[] = [
  // Vale: erva por toda parte, pinho nas matas, e ferro só ao pé dos paredões
  ...R("vale", 0, "ervas", "baixo", [-250, 236, 60, 9], [60, 380, 60, 9], [-120, 180, 70, 9], [130, 210, 60, 8], [330, 180, 60, 7], [-200, 60, 60, 9], [240, 10, 60, 8], [60, -110, 60, 8], [-60, -230, 70, 9], [330, -140, 60, 7], [-60, -420, 60, 7]),
  ...R("vale", 0, "lenhador", "baixo", [-340, 350, 60, 9], [-390, 230, 60, 9], [-370, 60, 60, 8], [-200, -200, 80, 10], [-360, -200, 80, 10], [-260, -400, 70, 9], [40, -360, 60, 8], [220, -400, 70, 8], [240, -220, 50, 6], [130, 400, 60, 6]),
  ...R("vale", 0, "mineracao", "baixo", [-396, 6, 60, 7], [-200, 296, 40, 4], [40, 330, 46, 3], [194, 38, 58, 6], [404, -70, 64, 5], [320, -110, 40, 5], [-300, -44, 40, 5], [-60, -270, 40, 5], [406, -256, 40, 5], [-190, -320, 40, 4]),
  // Estrada Velha
  ...R("estrada", EZ, "lenhador", "baixo", [-290, 190, 60, 9], [270, 60, 60, 8], [-180, -120, 60, 8], [-60, -330, 60, 8], [300, 310, 50, 6]),
  ...R("estrada", EZ, "mineracao", "baixo", [-322, 240, 44, 5], [150, 90, 40, 4], [-60, 40, 40, 4], [-300, -190, 38, 3], [290, -200, 60, 5], [-330, 30, 50, 5], [262, -310, 44, 4], [180, -190, 40, 3]),
  ...R("estrada", EZ, "ervas", "baixo", [150, 250, 60, 8], [-90, 60, 60, 8], [90, -180, 60, 8], [-240, 250, 50, 6], [180, -30, 60, 7]),
  // Morro dos Ogros: terra de minério
  ...R("morro", MZ, "mineracao", "medio", [-246, 141, 50, 6], [-104, 146, 40, 5], [-40, -300, 50, 6], [282, -240, 60, 5], [-306, -210, 60, 6], [310, 10, 50, 5], [322, -118, 44, 5], [-156, -130, 50, 5], [-300, -330, 40, 4]),
  ...R("morro", MZ, "ervas", "medio", [-120, 260, 70, 8], [150, 220, 60, 8], [-170, -40, 60, 7], [220, 30, 60, 7], [60, -140, 60, 7]),
  // Baixada: pouca coisa cresce, mas a que cresce presta
  ...R("baixada", BZ, "ervas", "baixo", [-230, 230, 70, 9], [100, 260, 70, 9], [-120, 90, 60, 6]),
  ...R("baixada", BZ, "ervas", "medio", [200, -110, 70, 8], [-160, -190, 60, 6], [300, -240, 60, 6]),
  ...R("baixada", BZ, "lenhador", "baixo", [-290, 40, 70, 8], [300, 270, 60, 8], [-300, -190, 60, 6]),
  // Mata do Breu: madeira e erva
  ...R("breu", DZ, "lenhador", "medio", [-250, 200, 70, 8], [60, 230, 70, 8], [160, 60, 60, 7], [-160, -80, 70, 7], [70, -180, 60, 7], [-60, -320, 60, 6], [290, -230, 50, 5]),
  ...R("breu", DZ, "ervas", "medio", [-230, 60, 70, 7], [270, 180, 60, 7], [-60, -240, 70, 7], [250, -150, 60, 6], [-300, -220, 60, 6]),
  // Brejo Fundo: erva de beira d'água e peixe grande por toda parte. Pedra não tem: afundou
  ...R("brejo", FZ, "ervas", "medio", [-120, -260, 70, 8], [110, -60, 60, 7], [-250, 170, 70, 8], [200, 180, 60, 7], [-60, 90, 60, 6]),
  ...R("brejo", FZ, "lenhador", "medio", [-280, -260, 60, 6], [310, 0, 50, 6], [-60, 250, 70, 6], [250, 310, 50, 5]),
  ...R("brejo", FZ, "pesca", "medio", [174, -208, 34, 6], [-90, -210, 50, 6], [-140, 90, 50, 6], [216, 20, 50, 6], [290, 170, 50, 6], [-300, 210, 50, 5], [60, 270, 50, 5]),
  // o peixe grande mora no canal, longe da margem: é preciso Vara de aço negro pra segurar
  ...R("brejo", FZ, "pesca", "alto", [174, -208, 40, 4], [216, 20, 50, 4], [290, 170, 50, 4]),
  // Campos de Altamonte: erva no campo aberto, choupo e carvalho nos capões, e ferro no pé dos barrancos
  ...R("altamonte", AZ, "ervas", "medio", [130, 290, 60, 8], [-150, 250, 70, 8], [-230, 90, 60, 7], [60, 40, 60, 7], [240, -110, 60, 7], [-120, -170, 60, 6]),
  ...R("altamonte", AZ, "lenhador", "medio", [250, 240, 50, 6], [-30, 340, 60, 7], [-340, 200, 50, 6], [-160, 20, 60, 6], [180, -40, 60, 7], [260, -290, 50, 5]),
  ...R("altamonte", AZ, "mineracao", "medio", [-342, 270, 40, 4], [352, 62, 40, 4], [346, -206, 44, 5], [-240, 236, 40, 3], [-260, -256, 40, 4], [-150, 122, 40, 4], [146, -122, 36, 3]),
  // Minas de Ferrovale: o melhor lugar aberto pra minério, com veio em todo barranco. Erva é pouca, e madeira é a que a Liga esqueceu
  ...R("ferrovale", GZ, "mineracao", "medio", [330, 160, 60, 7], [100, 330, 60, 6], [326, -90, 60, 7], [16, 20, 50, 6], [-96, 60, 50, 6], [-290, 270, 60, 6], [-190, 230, 60, 6], [180, -230, 70, 7], [-250, -170, 70, 7], [70, -190, 60, 6]),
  ...R("ferrovale", GZ, "lenhador", "medio", [262, 340, 60, 7], [40, 350, 60, 6], [-350, 230, 50, 6], [-200, 100, 60, 6], [300, 60, 50, 5]),
  ...R("ferrovale", GZ, "ervas", "medio", [300, 270, 60, 6], [-140, 330, 60, 6], [-60, 180, 60, 6], [-330, 20, 50, 5]),
  // Garganta: minério no pé das mesas, lenha de acácia no planalto, e erva só onde tem poço
  ...R("garganta", KZ, "mineracao", "alto", [92, -248, 40, 5], [196, -262, 44, 5], [-96, -176, 44, 5], [70, -156, 44, 5], [248, -42, 44, 5], [-290, -86, 44, 5], [172, 50, 44, 5], [-28, 84, 44, 5], [230, 140, 44, 5], [296, 264, 44, 5]),
  ...R("garganta", KZ, "ervas", "alto", [-146, -222, 40, 5], [304, -62, 40, 5], [-108, 32, 40, 5], [-226, 120, 44, 6], [124, 146, 40, 4]),
  ...R("garganta", KZ, "lenhador", "alto", [-200, -200, 60, 6], [160, -170, 60, 6], [200, 80, 60, 6], [-150, 150, 60, 6], [60, 240, 60, 5]),
  // Subida do Passo: o melhor minério aberto do continente está na rocha dos degraus; erva só debaixo do pinheiral, e lenha é o que mais tem
  ...R("passo", NZ, "mineracao", "alto", [-206, 176, 40, 5], [118, 172, 44, 5], [120, 72, 44, 5], [-210, 74, 44, 5], [86, -92, 44, 5], [-150, -34, 40, 5], [268, -122, 44, 5], [60, -224, 44, 4], [-200, -184, 44, 5], [330, 60, 40, 4]),
  ...R("passo", NZ, "ervas", "alto", [-120, 300, 50, 6], [220, 290, 50, 6], [120, 200, 46, 5], [-200, 210, 46, 5], [-214, -100, 34, 5]),
  ...R("passo", NZ, "lenhador", "alto", [-90, 280, 60, 6], [230, 250, 60, 6], [-280, 290, 50, 5], [120, 350, 50, 5], [-60, 120, 60, 4]),
  // Salinas Mortas: pedra e minério na encosta do fundo do mar, erva só na costa, na ilha e em volta do poço; lenha é casco velho
  ...R("salinas", SZ, "mineracao", "medio", [354, 40, 40, 5], [-340, 206, 40, 5], [-346, -110, 40, 5], [-226, -292, 44, 5], [110, -228, 44, 5], [-94, -200, 44, 5], [88, 270, 40, 4], [282, -284, 40, 4], [-240, 120, 44, 5]),
  ...R("salinas", SZ, "ervas", "medio", [330, 140, 50, 6], [310, 260, 46, 6], [-128, 84, 26, 5], [-236, -20, 40, 5], [330, -60, 44, 5]),
  ...R("salinas", SZ, "lenhador", "medio", [330, 56, 40, 6], [336, -80, 50, 6], [316, 306, 32, 4]),
  // Floresta Funda: o melhor lugar aberto pra madeira e erva. Só se corta a que já está no chão: a de pé pode não gostar
  ...R("floresta", HZ, "lenhador", "medio", [130, 330, 60, 7], [-200, 200, 70, 8], [250, 170, 60, 7], [-260, 100, 60, 7], [100, -90, 60, 7], [-220, -120, 70, 7], [280, -200, 60, 7]),
  ...R("floresta", HZ, "ervas", "medio", [-110, 280, 60, 7], [40, 190, 60, 7], [-120, 100, 60, 7], [230, 80, 60, 7], [-200, -20, 60, 7], [130, -220, 60, 7], [-120, -200, 60, 6]),
  ...R("floresta", HZ, "mineracao", "medio", [-344, 208, 40, 4], [300, -56, 40, 4], [278, -280, 40, 4], [-250, -160, 40, 3]),
  // água no Vale: lambari na margem, dourado no fundo do lago. E a cisterna do Fortim, onde o peixe está fechado há trezentos anos
  ...R("vale", 0, "pesca", "baixo", [-340, 100, 60, 7], [-160, 72, 60, 7], [0, 112, 60, 7], [180, 108, 60, 7], [300, 130, 30, 4], [330, 46, 40, 4]),
  ...R("vale", 0, "pesca", "medio", [294, 122, 18, 4]),
  { andar: "fortim-2", of: "pesca", tier: "medio", x: 0, z: 0, r: 0, n: 5 },
  // cavernas e minas: o melhor lugar pra minério
  ...A("baixo", ["carvalho-1", 4], ["carvalho-2", 5], ["alcateia-1", 5], ["alcateia-2", 6], ["urso-rei-1", 6], ["mina-1", 8], ["mina-2", 7], ["mina-3", 8]),
  ...A("medio", ["fortim-3", 8], ["pocos-1", 6], ["pocos-2", 6]),
  ...A("alto", ["pedreira-1", 6], ["pedreira-2", 7], ["pedreira-3", 5]),
];

// ------------------------------------------------------------------ receitas: sempre no balcão de alguém, nunca falham
export type Oficina = "forja" | "costura" | "runas" | "ervas" | "cozinha";
export interface Receita {
  id: string;
  em: Oficina;
  of: OficioId;
  nivel: number;
  grupo: string;
  sai: [string, number]; // recurso ou item
  entra: [string, number][]; // recurso ou item
  ouro: number;
  xp: number;
  cls?: ClassId[]; // equipamento: quem veste
}
const doTier = (f: (t: Tier, n: number, k: number) => Receita[]) => (["baixo", "medio", "alto"] as Tier[]).flatMap((t, i) => f(t, [1, 20, 40][i], [1, 4, 12][i]));
const NIVEL_R: Record<Rarity, number> = { facil: 4, media: 8, dificil: 12, muito: 15, rarissima: 18 }; // somado ao começo do tier
// ingrediente principal de cada runa
const PRINCIPAL: Partial<Record<StatKey, [string, number]>> = {
  acc: ["garra", 2], moveSpd: ["tendao", 2], block: ["concha", 2], atkSpd: ["tendao-raro", 1],
  atk: ["minerio", 4], hpMax: ["raiz", 4], def: ["madeira", 4], mres: ["cristal", 2], hpRegen: ["seiva", 2], eva: ["flor-rara", 1], pen: ["cristal-raro", 1],
  atkPct: ["reliquia", 1], critDmg: ["reliquia", 1], skillDmg: ["reliquia", 1], critRate: ["reliquia", 3], critCap: ["reliquia", 3],
};
// ------------------------------------------------------------------ equipamento feito à mão (as linhas estão em fabrico.ts)
const PESO_P: Record<string, number> = { head: 2, chest: 4, shoulders: 2, hands: 1, legs: 3, feet: 2 };
type Mat = [string, number][];
const ARMAS_F: [string, ClassId, OficioId, Mat, string][] = [
  ["montante", "guerreiro", "mineracao", [["lingote", 4], ["haste", 1], ["curtido", 1]], "cristal-raro"], ["daikatana", "guerreiro", "mineracao", [["lingote", 4], ["haste", 1], ["tecido", 1]], "cristal-raro"],
  ["espada", "paladino", "mineracao", [["lingote", 4], ["haste", 1], ["curtido", 1]], "cristal-raro"], ["maca", "paladino", "mineracao", [["lingote", 4], ["haste", 2]], "cristal-raro"],
  ["arco", "cacador", "lenhador", [["haste", 4], ["tendao", 3], ["curtido", 1]], "cerne"], ["besta", "cacador", "lenhador", [["haste", 3], ["lingote", 1], ["tendao", 3]], "cerne"],
  ["machado", "barbaro", "mineracao", [["lingote", 4], ["haste", 2]], "cristal-raro"], ["machados", "barbaro", "mineracao", [["lingote", 4], ["haste", 2]], "cristal-raro"],
  ["cajado", "mago", "lenhador", [["haste", 4], ["cristal", 2], ["lisa", 1]], "cerne"], ["varinha", "mago", "lenhador", [["haste", 2], ["cristal", 3], ["lisa", 1]], "cerne"],
  ["baculo", "clerigo", "lenhador", [["haste", 3], ["lingote", 2]], "cerne"], ["sineta", "clerigo", "ervas", [["lingote", 2], ["curtido", 2], ["tinta", 1]], "flor-rara"],
  ["alaude", "bardo", "lenhador", [["haste", 3], ["tendao", 2], ["lisa", 1]], "cerne"], ["flauta", "bardo", "lenhador", [["haste", 3], ["lingote", 1], ["cristal", 1]], "cerne"],
  ["adagas", "ladino", "mineracao", [["lingote", 3], ["curtido", 2]], "cristal-raro"], ["garras", "ladino", "mineracao", [["lingote", 3], ["garra", 2], ["curtido", 1]], "cristal-raro"],
];
const ROUPA_F: [string, ClassId[], OficioId, string, (w: number) => Mat, string][] = [
  ["placas", ["guerreiro", "paladino"], "mineracao", "Placas", (w) => [["lingote", w], ["curtido", Math.ceil(w / 2)]], "cristal-raro"],
  ["couro", ["cacador", "bardo", "ladino"], "couro", "Roupa de couro", (w) => [["curtido", w], ["tecido", Math.ceil(w / 2)]], "tendao-raro"],
  ["pele", ["barbaro"], "couro", "Roupa de pele", (w) => [["curtido", w], ["garra", w]], "tendao-raro"],
  ["tecido", ["mago", "clerigo"], "ervas", "Roupa de pano", (w) => [["tecido", w], ["curtido", Math.ceil(w / 3)]], "flor-rara"],
];
function equipamento(): Receita[] {
  const out: Receita[] = [];
  for (const [i, l] of LINHAS.entries()) {
    const mat = (m: Mat, raro: string, qr: number): Mat => [...m.map(([k, n]): [string, number] => [`${k}-${l.tier}`, Math.round(n * l.k)]), ...(qr ? [[`${raro}-${l.tier}`, qr] as [string, number]] : [])];
    const ouro = (w: number) => Math.round(((20 + l.nivel * l.nivel * 1.2) * w) / 5) * 5;
    const poe = (id: string, em: Oficina, of: OficioId, nivel: number, grupo: string, entra: Mat, cls: ClassId[], g: number) => {
      const r: Receita = { id, em, of, nivel, grupo, sai: [id, 1], entra, ouro: g, xp: 0, cls };
      r.xp = Math.round(esforco(r) * XP_T[l.tier] * 0.35);
      out.push(r);
    };
    for (const [k, c, of, m, raro] of ARMAS_F) poe(`${k}-${l.id}`, "forja", of, l.oficio + 3, `Armas ${l.de}`, mat(m, raro, i === 3 ? 2 : i === 2 ? 1 : 0), [c], ouro(1.2));
    poe(`escudo-${l.id}`, "forja", "mineracao", l.oficio + 2, `Armas ${l.de}`, mat([["lingote", 2], ["haste", 2]], "cristal-raro", i === 3 ? 1 : 0), ["paladino"], ouro(0.8));
    for (const [k, c, of, g, m, raro] of ROUPA_F)
      for (const [slot, w] of Object.entries(PESO_P)) poe(`${slot}-${l.id}-${k}`, k === "placas" ? "forja" : "costura", of, l.oficio + (slot === "chest" ? 2 : 0), `${g} ${l.de}`, mat(m(w), raro, slot === "chest" ? [0, 0, 1, 2][i] : i === 3 && w > 1 ? 1 : 0), c, ouro(w / 5));
  }
  return out;
}
// quantas coletas, mais ou menos, há dentro de um recurso ou de uma receita (é o que mede a experiência de fabricar)
const FEITO_DE: Record<string, [string, number][]> = { carvao: [["lenha", 3]], lingote: [["minerio", 3], ["carvao", 1]], haste: [["madeira", 2], ["lenha", 1]], curtido: [["couro", 3], ["raiz", 1]], tecido: [["folha", 5], ["raiz", 1]], tinta: [["folha", 3], ["raiz", 1]] };
export function trabalho(id: string): number {
  const q = RECURSO[id];
  if (!q) return 1;
  if (q.achado) return 12;
  if (q.feito) return FEITO_DE[id.replace(/-(baixo|medio|alto)$/, "")].reduce((s, [k, n]) => s + n * trabalho(`${k}-${q.tier}`), 0);
  return q.peso >= 50 ? 1.2 : q.peso >= 20 ? 2.4 : 4;
}
export function esforco(r: Receita) { return r.entra.reduce((s, [id, n]) => s + n * trabalho(id), 0); }
export const RECEITAS: Receita[] = [
  ...doTier((t, n, k) => [
    { id: `carvao-${t}`, em: "forja", of: "lenhador", nivel: n, grupo: "Material", sai: [`carvao-${t}`, 1], entra: [[`lenha-${t}`, 3]], ouro: 2 * k, xp: 4 * k },
    { id: `pedra-refino-${t}`, em: "forja", of: "mineracao", nivel: n + 2, grupo: "Reforço", sai: [`pedra-refino-${t}`, 1], entra: [[`minerio-${t}`, 4], [`carvao-${t}`, 2]], ouro: 10 * k, xp: 12 * k },
    { id: `oleo-tempera-${t}`, em: "forja", of: "pesca", nivel: n + 5, grupo: "Reforço", sai: [`oleo-tempera-${t}`, 1], entra: [[`oleo-${t}`, 5], [`seiva-${t}`, 3]], ouro: 40 * k, xp: 40 * k },
    { id: `lingote-${t}`, em: "forja", of: "mineracao", nivel: n + 1, grupo: "Material", sai: [`lingote-${t}`, 1], entra: [[`minerio-${t}`, 3], [`carvao-${t}`, 1]], ouro: 6 * k, xp: 9 * k },
    { id: `haste-${t}`, em: "forja", of: "lenhador", nivel: n + 1, grupo: "Material", sai: [`haste-${t}`, 1], entra: [[`madeira-${t}`, 2], [`lenha-${t}`, 1]], ouro: 5 * k, xp: 9 * k },
    { id: `curtido-${t}`, em: "costura", of: "couro", nivel: n + 1, grupo: "Material", sai: [`curtido-${t}`, 1], entra: [[`couro-${t}`, 3], [`raiz-${t}`, 1]], ouro: 5 * k, xp: 9 * k },
    { id: `tecido-${t}`, em: "costura", of: "ervas", nivel: n + 1, grupo: "Material", sai: [`tecido-${t}`, 1], entra: [[`folha-${t}`, 5], [`raiz-${t}`, 1]], ouro: 5 * k, xp: 9 * k },
  ]),
  ...equipamento(),
  ...doTier((t, n, k) => [
    { id: `tinta-${t}`, em: "runas", of: "ervas", nivel: n, grupo: "Material", sai: [`tinta-${t}`, 1], entra: [[`folha-${t}`, 3], [`raiz-${t}`, 1]], ouro: 3 * k, xp: 6 * k },
    { id: `bencao-${t}`, em: "runas", of: "couro", nivel: n + 9, grupo: "Pergaminhos de refino", sai: [`bencao-${t}`, 1], entra: [[`couro-${t}`, 6], [`tinta-${t}`, 3], [`tendao-raro-${t}`, 1]], ouro: 60 * k, xp: 90 * k },
    { id: `precisao-${t}`, em: "runas", of: "couro", nivel: n + 12, grupo: "Pergaminhos de refino", sai: [`precisao-${t}`, 1], entra: [[`couro-${t}`, 6], [`tinta-${t}`, 3], [`cristal-raro-${t}`, 1]], ouro: 120 * k, xp: 120 * k },
    ...(Object.entries(PRINCIPAL) as [StatKey, [string, number]][]).map(([s, [m, q]]): Receita => {
      const r = ENGRAVE[s]!.r;
      return { id: scrollId(s, t), em: "runas", of: "mineracao", nivel: n + NIVEL_R[r], grupo: r === "facil" || r === "media" ? "Runas" : m === "reliquia" ? "Runas de Relíquia" : "Runas raras", sai: [scrollId(s, t), 1], entra: [[`lisa-${t}`, 1], [`tinta-${t}`, 3], [`essencia-${t}`, 2], [`${m}-${t}`, q]], ouro: { facil: 40, media: 80, dificil: 200, muito: 600, rarissima: 1800 }[r] * k, xp: { facil: 30, media: 45, dificil: 90, muito: 160, rarissima: 300 }[r] * k };
    }),
  ]),
  { id: "caldo-p", em: "cozinha", of: "pesca", nivel: 1, grupo: "Pratos simples", sai: ["caldo-p", 1], entra: [["peixe-baixo", 3], ["raiz-baixo", 1]], ouro: 5, xp: 14 },
  { id: "brasa-p", em: "cozinha", of: "pesca", nivel: 4, grupo: "Pratos simples", sai: ["brasa-p", 1], entra: [["peixe-baixo", 4], ["lenha-baixo", 2]], ouro: 6, xp: 18 },
  { id: "ensopado-p", em: "cozinha", of: "pesca", nivel: 8, grupo: "Pratos simples", sai: ["ensopado-p", 1], entra: [["peixe-baixo", 4], ["raiz-baixo", 1], ["folha-baixo", 2]], ouro: 8, xp: 22 },
  { id: "caldo-m", em: "cozinha", of: "pesca", nivel: 20, grupo: "Pratos de festa", sai: ["caldo-m", 1], entra: [["peixe-medio", 3], ["raiz-medio", 1]], ouro: 25, xp: 50 },
  { id: "brasa-m", em: "cozinha", of: "pesca", nivel: 24, grupo: "Pratos de festa", sai: ["brasa-m", 1], entra: [["peixe-medio", 4], ["lenha-medio", 2]], ouro: 30, xp: 62 },
  { id: "ensopado-m", em: "cozinha", of: "pesca", nivel: 28, grupo: "Pratos de festa", sai: ["ensopado-m", 1], entra: [["peixe-medio", 4], ["raiz-medio", 1], ["folha-medio", 2]], ouro: 35, xp: 76 },
  { id: "caldo-g", em: "cozinha", of: "pesca", nivel: 40, grupo: "Pratos de rei", sai: ["caldo-g", 1], entra: [["peixe-alto", 3], ["raiz-alto", 1]], ouro: 80, xp: 150 },
  { id: "brasa-g", em: "cozinha", of: "pesca", nivel: 43, grupo: "Pratos de rei", sai: ["brasa-g", 1], entra: [["peixe-alto", 4], ["lenha-alto", 2]], ouro: 95, xp: 185 },
  { id: "ensopado-g", em: "cozinha", of: "pesca", nivel: 46, grupo: "Pratos de rei", sai: ["ensopado-g", 1], entra: [["peixe-alto", 4], ["raiz-alto", 1], ["folha-alto", 2]], ouro: 110, xp: 220 },
  { id: "pocao-vida-p", em: "ervas", of: "ervas", nivel: 1, grupo: "Poções", sai: ["pocao-vida-p", 3], entra: [["folha-baixo", 2]], ouro: 3, xp: 5 },
  { id: "pocao-mana-p", em: "ervas", of: "ervas", nivel: 2, grupo: "Poções", sai: ["pocao-mana-p", 3], entra: [["folha-baixo", 1], ["raiz-baixo", 1]], ouro: 3, xp: 5 },
  { id: "elixir-p", em: "ervas", of: "ervas", nivel: 6, grupo: "Elixires", sai: ["elixir-p", 2], entra: [["folha-baixo", 2], ["raiz-baixo", 1], ["flor-baixo", 1]], ouro: 8, xp: 14 },
  { id: "pocao-vida-m", em: "ervas", of: "ervas", nivel: 12, grupo: "Poções", sai: ["pocao-vida-m", 3], entra: [["folha-baixo", 5], ["raiz-baixo", 1]], ouro: 9, xp: 16 },
  { id: "pocao-mana-m", em: "ervas", of: "ervas", nivel: 14, grupo: "Poções", sai: ["pocao-mana-m", 3], entra: [["folha-baixo", 3], ["raiz-baixo", 3]], ouro: 9, xp: 16 },
  { id: "elixir-m", em: "ervas", of: "ervas", nivel: 22, grupo: "Elixires", sai: ["elixir-m", 2], entra: [["folha-medio", 2], ["raiz-medio", 1], ["flor-medio", 1]], ouro: 30, xp: 50 },
  { id: "pocao-vida-g", em: "ervas", of: "ervas", nivel: 26, grupo: "Poções", sai: ["pocao-vida-g", 3], entra: [["folha-medio", 4], ["raiz-medio", 1]], ouro: 22, xp: 48 },
  { id: "pocao-mana-g", em: "ervas", of: "ervas", nivel: 28, grupo: "Poções", sai: ["pocao-mana-g", 3], entra: [["folha-medio", 2], ["raiz-medio", 3]], ouro: 22, xp: 48 },
  { id: "pocao-vida-f", em: "ervas", of: "ervas", nivel: 41, grupo: "Poções", sai: ["pocao-vida-f", 3], entra: [["folha-alto", 4], ["raiz-alto", 1]], ouro: 60, xp: 130 },
  { id: "pocao-mana-f", em: "ervas", of: "ervas", nivel: 42, grupo: "Poções", sai: ["pocao-mana-f", 3], entra: [["folha-alto", 2], ["raiz-alto", 3]], ouro: 60, xp: 130 },
  { id: "elixir-g", em: "ervas", of: "ervas", nivel: 44, grupo: "Elixires", sai: ["elixir-g", 2], entra: [["folha-alto", 2], ["raiz-alto", 1], ["flor-alto", 1]], ouro: 90, xp: 150 },
];

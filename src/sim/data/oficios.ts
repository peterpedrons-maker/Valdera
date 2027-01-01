import { RECEITAS_C } from "./cozinha";
import type { ClassId, Grau, StatKey, Tier } from "../types";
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
// SEIS GRAUS de material, um a cada dez níveis de ofício, seguindo os mapas: cobre, ferro, prata, ferro-frio, aço negro e ferro-estrela. Cada um
// pede a sua ferramenta. Material de grau mais alto serve no lugar do mais baixo (`escada`, em coleta.ts); o contrário, nunca.
export type ColetaId = "mineracao" | "lenhador" | "ervas" | "couro" | "pesca"; // os que se coletam no mundo, com ferramenta
export type OficioId = ColetaId | "cozinha" | "plantio"; // Cozinha (no fogão) e Plantio (no terreno próprio) não têm ferramenta nem ponto no mundo
export interface Oficio {
  id: OficioId;
  nome: string;
  ferramenta: string;
  verbo: string; // o que aparece na barra
  ponto: Record<Grau, string>; // nome do que se coleta no mundo
  onde: string;
}
const T6 = (cru: string, baixo: string, medio: string, frio: string, alto: string, topo: string): Record<Grau, string> => ({ cru, baixo, medio, frio, alto, topo });
export const OFICIOS: Record<OficioId, Oficio> = {
  mineracao: { id: "mineracao", nome: "Mineração", ferramenta: "Picareta", verbo: "Minerando", ponto: T6("Veio de cobre", "Veio de ferro", "Veio de prata", "Veio de ferro-frio", "Veio de aço negro", "Veio de ferro-estrela"), onde: "Em cavernas, minas e ao pé dos paredões." },
  lenhador: { id: "lenhador", nome: "Lenhador", ferramenta: "Machadinha", verbo: "Cortando lenha", ponto: T6("Bétula marcada", "Pinho marcado", "Carvalho marcado", "Nogueira marcada", "Freixo marcado", "Pau-ferro marcado"), onde: "Na beira das matas. A árvore boa tem uma fita vermelha." },
  couro: { id: "couro", nome: "Couro", ferramenta: "Faca", verbo: "Tirando o couro", ponto: T6("Couro fino", "Couro cru", "Couro grosso", "Couro rijo", "Couro de fera", "Couro ancião"), onde: "No corpo das feras, depois de pegar o saque." },
  pesca: { id: "pesca", nome: "Pesca", ferramenta: "Vara", verbo: "Pescando", ponto: T6("Cardume de piaba", "Cardume de lambari", "Cardume de dourado", "Rebojo de surubim", "Rebojo de pirarucu", "Rebojo de jaú"), onde: "Na beira do rio e do lago, onde a água borbulha." },
  ervas: { id: "ervas", nome: "Ervas", ferramenta: "Foice", verbo: "Colhendo", ponto: T6("Erva-mansa", "Erva-do-trigal", "Folha-do-breu", "Folha-funda", "Folha-de-geada", "Folha-estrela"), onde: "Em campo aberto, brejo e debaixo da mata." },
  cozinha: { id: "cozinha", nome: "Cozinha", ferramenta: "", verbo: "Cozinhando", ponto: T6("Comida simples", "Comida de casa", "Comida de festa", "Comida de festa", "Comida de rei", "Comida de rei"), onde: "No fogão da Zilda, em Tresvias, ou no da sua casa." },
  plantio: { id: "plantio", nome: "Plantio", ferramenta: "", verbo: "Plantando", ponto: T6("Trigo", "Milho", "Batata", "Cenoura", "Repolho", "Abóbora"), onde: "No seu terreno, no Campo Novo, ao lado de Tresvias." },
};
export const COLETAS: ColetaId[] = ["mineracao", "lenhador", "couro", "pesca", "ervas"];
export const GRAUS: Grau[] = ["cru", "baixo", "medio", "frio", "alto", "topo"];
export const NIVEL_T: Record<Grau, number> = { cru: 1, baixo: 10, medio: 20, frio: 30, alto: 40, topo: 50 }; // nível do ofício que cada grau pede
export const OFICIO_MAX = 100;

// ------------------------------------------------------------------ recursos (ficam no Saco de Recursos, fora da mochila)
export interface Recurso {
  id: string;
  nome: string;
  tier: Grau;
  of: OficioId;
  peso: number; // chance em 100 de sair numa coleta; 0 = achado ou feito no balcão
  achado?: boolean;
  feito?: boolean;
  junto?: boolean; // vem com outra coisa, e não no sorteio
  serve: string;
}
export const RECURSO: Record<string, Recurso> = {};
type L = [string, [string, string, string, string, string, string], number, string, ("achado" | "feito" | "junto")?];
const poe = (of: OficioId, l: L[]) => {
  for (const [k, nomes, peso, serve, q] of l) for (const [tier, nome] of GRAUS.map((g, i): [Grau, string] => [g, nomes[i]])) RECURSO[`${k}-${tier}`] = { id: `${k}-${tier}`, nome, tier, of, peso, serve, achado: q === "achado", feito: q === "feito", ...(q === "junto" && { junto: true }) };
};
poe("mineracao", [
  ["minerio", ["Cobre bruto", "Ferro bruto", "Prata bruta", "Ferro-frio bruto", "Aço negro bruto", "Ferro-estrela bruto"], 62, "Pedra de Refino, runa de ataque e ferramentas."],
  ["lisa", ["Pedra tosca", "Pedra lisa", "Pedra azul", "Pedra gélida", "Pedra negra", "Pedra estrelada"], 26, "É a base de toda runa."],
  ["cristal", ["Quartzo", "Cristal turvo", "Cristal claro", "Cristal de sal", "Cristal de geada", "Cristal de estrela"], 12, "Runa de resistência mágica."],
  ["cristal-raro", ["Quartzo rosa", "Cristal vivo", "Olho-de-prata", "Olho-de-gelo", "Olho-da-serra", "Olho-de-estrela"], 0, "Achado raro. Melhora a Picareta, faz a Runa da Agulha e entra nas melhores armas.", "achado"],
  ["lingote", ["Lingote de cobre", "Lingote de ferro", "Lingote de prata", "Lingote de ferro-frio", "Lingote de aço negro", "Lingote de ferro-estrela"], 0, "Metal limpo, pronto pra forja: armas, placas e escudos.", "feito"],
]);
poe("lenhador", [
  ["lenha", ["Lenha de bétula", "Lenha de pinho", "Lenha de carvalho", "Lenha de nogueira", "Lenha de freixo", "Lenha de pau-ferro"], 60, "Vira carvão com o ferreiro."],
  ["madeira", ["Tábua de bétula", "Tábua de pinho", "Tábua de carvalho", "Tábua de nogueira", "Tábua de freixo", "Tábua de pau-ferro"], 26, "Runa de defesa e cabo de ferramenta."],
  ["seiva", ["Seiva de bétula", "Seiva de pinho", "Seiva de carvalho", "Seiva de nogueira", "Seiva de freixo", "Seiva de pau-ferro"], 14, "Runa de regeneração."],
  ["cerne", ["Cerne claro", "Cerne vermelho", "Cerne negro", "Cerne roxo", "Cerne azul", "Cerne dourado"], 0, "Achado raro. Melhora a Machadinha e entra nos melhores arcos e cajados.", "achado"],
  ["haste", ["Haste de bétula", "Haste de pinho", "Haste de carvalho", "Haste de nogueira", "Haste de freixo", "Haste de pau-ferro"], 0, "Madeira aparada e encerada: cabo, arco e cajado.", "feito"],
  ["carvao", ["Carvão fraco", "Carvão miúdo", "Carvão de lei", "Carvão denso", "Carvão azul", "Carvão de pau-ferro"], 0, "Entra em toda Pedra de Refino.", "feito"],
]);
poe("ervas", [
  ["folha", ["Erva-mansa", "Erva-do-trigal", "Folha-do-breu", "Folha-funda", "Folha-de-geada", "Folha-estrela"], 60, "Tinta de runa e poção de vida."],
  ["raiz", ["Raiz miúda", "Raiz doce", "Raiz amarga", "Raiz de pedra", "Raiz fria", "Raiz de sol"], 27, "Tinta de runa, poção de mana e runa de vida."],
  ["flor", ["Flor de trevo", "Flor de malva", "Flor de lanterna", "Flor de sal", "Flor-de-gelo", "Flor-do-vento"], 13, "Elixir, que cura vida e mana de uma vez."],
  ["flor-rara", ["Trevo-branco", "Malva-branca", "Lanterna-azul", "Rosa de sal", "Flor-da-lua", "Flor-estrela"], 0, "Achado raro. Melhora a Foice, faz a Runa da Névoa e tinge as melhores roupas.", "achado"],
  ["tecido", ["Pano ralo", "Pano cru", "Pano encorpado", "Pano cerrado", "Pano de inverno", "Pano real"], 0, "Fibra de folha fiada e tecida: roupa de mago e forro de couro.", "feito"],
  ["tinta", ["Tinta aguada", "Tinta de runa", "Tinta de runa negra", "Tinta de runa verde", "Tinta de runa azul", "Tinta de runa dourada"], 0, "Três em cada runa.", "feito"],
]);
poe("couro", [
  ["couro", ["Couro fino", "Couro cru", "Couro grosso", "Couro rijo", "Couro de fera", "Couro ancião"], 60, "Pergaminhos de Bênção e de Precisão."],
  ["garra", ["Unha", "Garra", "Garra curva", "Garra rija", "Garra de fera", "Garra anciã"], 23, "Runa de precisão."],
  ["tendao", ["Tendão fino", "Tendão", "Tendão grosso", "Tendão rijo", "Tendão de fera", "Tendão ancião"], 17, "Runa de velocidade de movimento e linha de pesca."],
  ["tendao-raro", ["Tendão claro", "Tendão prateado", "Tendão negro", "Tendão rubro", "Tendão azulado", "Tendão dourado"], 0, "Achado raro. Pergaminho de Bênção, Runa do Punho, uma Faca melhor e as melhores roupas de couro.", "achado"],
  ["carne", ["Carne de lebre", "Carne de javali", "Carne de cervo", "Carne de urso", "Carne de alce", "Carne de fera antiga"], 0, "Sai do corpo da fera, junto do couro. Vira assado, guisado e carne seca.", "junto"],
  ["curtido", ["Couro fino curtido", "Couro curtido", "Couro curtido grosso", "Couro rijo curtido", "Couro de fera curtido", "Couro ancião curtido"], 0, "Couro que não apodrece: roupa, forro e cinta de arma.", "feito"],
]);
poe("pesca", [
  ["peixe", ["Piaba", "Lambari", "Dourado", "Surubim", "Pirarucu", "Jaú"], 30, "A Zilda cozinha: comida que deixa mais forte por um tempo."],
  ["peixeb", ["Barrigudinho", "Traíra", "Piau", "Tucunaré", "Tambaqui", "Piraíba"], 16, "Vale o mesmo que os outros peixes da faixa dele, em qualquer prato."],
  ["peixec", ["Cascudo", "Mandi", "Corvina", "Pacu", "Pirarara", "Enguia"], 12, "Vale o mesmo que os outros peixes da faixa dele, em qualquer prato."],
  ["peixer", ["Piaba Dourada", "Traíra Negra", "Dourado Real", "Tucunaré Azul", "Pirarucu Vermelho", "Jaú Branco"], 2.5, "Peixe raro. Entra na Caldeirada e nos banquetes de rei."],
  ["oleo", ["Óleo ralo", "Óleo de peixe", "Óleo grosso", "Óleo escuro", "Óleo de fundo", "Óleo dourado"], 24, "Óleo de têmpera, que ajuda no refino."],
  ["concha", ["Conchinha", "Concha de rio", "Concha azul", "Concha verde", "Concha negra", "Concha dourada"], 18, "Runa de bloqueio."],
  ["perola", ["Pérola fosca", "Pérola de rio", "Pérola negra", "Pérola verde", "Pérola azul", "Pérola dourada"], 0, "Achado raro. Melhora a Vara.", "achado"],
]);
// a colheita do terreno próprio (terreno.ts). Não nasce no mundo, e comerciante não compra. Cada uma é de uma faixa só, então uma não serve no lugar da outra
for (const [id, nome, tier] of [["trigo", "Trigo", "cru"], ["milho", "Milho", "baixo"], ["batata", "Batata", "medio"], ["cenoura", "Cenoura", "frio"], ["repolho", "Repolho", "alto"], ["abobora", "Abóbora", "topo"],
  ["cebola", "Cebola", "cru"], ["tomate", "Tomate", "baixo"], ["feijao", "Feijão", "medio"], ["pimenta", "Pimenta", "frio"], ["uva", "Uva", "alto"], ["melancia", "Melancia", "topo"], ["pomo", "Maçã", "baixo"], ["laranja", "Laranja", "frio"]] as [string, string, Grau][])
  RECURSO[`${id}-${tier}`] = { id: `${id}-${tier}`, nome, tier, of: "plantio", peso: 0, junto: true, serve: id === "trigo" ? "No moinho vira farinha; no fogão, mingau e empadão." : id === "pomo" || id === "laranja" ? "Suco e doce, no fogão." : id === "uva" || id === "melancia" ? "Cozido, salada e suco, no fogão." : ["cebola", "tomate", "feijao", "pimenta"].includes(id) ? "Cozido e salada, no fogão." : "Sopão, empadão, massa e pão, no fogão." };
RECURSO["farinha-cru"] = { id: "farinha-cru", nome: "Farinha", tier: "cru", of: "plantio", peso: 0, feito: true, serve: "Pão, empadão e massa de qualquer nível, no fogão." };
export const SACO_MAX = 999;
export const recursosDe = (of: OficioId, tier: Grau) => Object.values(RECURSO).filter((q) => q.of === of && q.tier === tier);

// ------------------------------------------------------------------ ferramentas: 1 a 6, uma por grau. Não quebram; melhoram com o Nilo
export interface PassoF { ouro: number; nivel: number; custa: [string, number][] }
// a melhor pede o material do grau de baixo: quem quer prata forja a picareta com ferro
const FERR_DE: Record<ColetaId, [string, string, string]> = { mineracao: ["lingote", "haste", "cristal-raro"], lenhador: ["lingote", "haste", "cerne"], couro: ["lingote", "curtido", "tendao-raro"], pesca: ["haste", "tendao", "perola"], ervas: ["lingote", "haste", "flor-rara"] };
export const FERRAMENTA = Object.fromEntries(COLETAS.map((of) => [of, GRAUS.map((g, i): PassoF => {
  const [a, b, raro] = FERR_DE[of], de = GRAUS[i - 1];
  return i ? { ouro: [0, 700, 2800, 6500, 13000, 26000][i], nivel: NIVEL_T[g], custa: [[`${a}-${de}`, 4 + i * 4], [`${b}-${de}`, 2 + i * 2], [`${raro}-${de}`, i]] } : { ouro: of === "couro" || of === "ervas" ? 80 : 120, nivel: 1, custa: [] };
})])) as Record<ColetaId, PassoF[]>;
export const coletavel = (of: string): of is ColetaId => (COLETAS as string[]).includes(of);
export const NOME_F = (of: OficioId, n: number) => `${OFICIOS[of].ferramenta} ${["", "simples", "de ferro", "de prata", "de ferro-frio", "de aço negro", "de ferro-estrela"][n]}`.trim();

// ------------------------------------------------------------------ números
export const xpOficio = (n: number) => 9 + Math.round(11 * Math.pow(n, 1.82) * (1 + n / 14)); // os números estão em OFICIOS.md, "Ritmo"
export const XP_T: Record<Grau, number> = { cru: 10, baixo: 15, medio: 23, frio: 34, alto: 48, topo: 68 };
// segundos por coleta: de 5,8 a 2,5
export const tempoColeta = (nivel: number, ferr: number) => Math.max(2.5, 5.8 - 0.42 * (ferr - 1) - 0.012 * (nivel - 1));
// baú enroscado no anzol: ouro na hora
export const CHANCE_BAU = 0.025;
export const BAU: Record<Grau, [number, number]> = { cru: [40, 120], baixo: [120, 320], medio: [350, 900], frio: [800, 1900], alto: [1500, 3600], topo: [2600, 6000] };
// couro: só bicho de pelo ou escama. Morto-vivo não serve, e inseto não tem o que tirar
const FERAS = new Set("lobo lobo-negro lobo-branco cao-selvagem raposa mastim javali texugo javali-musgo toupeira tatu urso urso-negro urso-branco gatodomato lince pantera doninha boca-larga lagarto-brejo serpe-areia serpe-do-poco besta-carga serpente-mare salamandra lagarto-lava jiboia bode carneiro cabra-abismo cabra-cega cervo mula baio touro mamute morsa ratazana rato marmota foca macaco gorila lobo-alfa uivo olho-branco barriguda pele-de-pedra escoriano".split(" "));
export const temCouro = (t: { id: string; body?: string; undead?: boolean }) => !t.undead && (FERAS.has(t.id) || FERAS.has(t.body ?? ""));
// quantas vezes se tira couro de um corpo
export const pelesDe = (t: { boss?: boolean; rare?: boolean; radius: number }) => (t.boss ? 6 : t.rare ? 3 : t.radius >= 0.55 ? 2 : 1);
export const tierCouro = (nivel: number): Grau => (nivel <= 12 ? "cru" : nivel <= 22 ? "baixo" : nivel <= 32 ? "medio" : nivel <= 41 ? "frio" : nivel <= 46 ? "alto" : "topo");
export const chanceAchado = (nivel: number, ferr: number) => 0.025 + 0.025 * (nivel / 100) + 0.0025 * (ferr - 1);

// ------------------------------------------------------------------ onde nasce: regiões de cada mapa. O ponto some e volta noutro lugar da mesma região
export interface Regiao {
  mapa?: Mapa;
  andar?: string; // ou um andar de masmorra
  of: OficioId;
  tier: Grau;
  x: number;
  z: number;
  r: number;
  n: number; // pontos de pé ao mesmo tempo
}
const R = (mapa: Mapa, cz: number, of: OficioId, tier: Grau, ...l: [number, number, number, number][]): Regiao[] => l.map(([x, z, r, n]) => ({ mapa, of, tier, x, z: z + cz, r, n }));
const A = (tier: Grau, ...l: [string, number][]): Regiao[] => l.map(([andar, n]) => ({ andar, of: "mineracao" as const, tier, x: 0, z: 0, r: 0, n }));
const TODAS: Regiao[] = [
  // Vale: erva por toda parte, pinho nas matas, e ferro só ao pé dos paredões
  ...R("vale", 0, "ervas", "cru", [-250, 236, 60, 9], [60, 380, 60, 9], [-120, 180, 70, 9], [130, 210, 60, 8], [330, 180, 60, 7], [-200, 60, 60, 9], [240, 10, 60, 8], [60, -110, 60, 8], [-60, -230, 70, 9], [330, -140, 60, 7], [-60, -420, 60, 7]),
  ...R("vale", 0, "lenhador", "cru", [-340, 350, 60, 9], [-390, 230, 60, 9], [-370, 60, 60, 8], [-200, -200, 80, 10], [-360, -200, 80, 10], [-260, -400, 70, 9], [40, -360, 60, 8], [220, -400, 70, 8], [240, -220, 50, 6], [130, 400, 60, 6]),
  ...R("vale", 0, "mineracao", "cru", [-396, 6, 60, 7], [-200, 296, 40, 4], [40, 330, 46, 3], [194, 38, 58, 6], [404, -70, 64, 5], [320, -110, 40, 5], [-300, -44, 40, 5], [-60, -270, 40, 5], [406, -256, 40, 5], [-190, -320, 40, 4]),
  // Estrada Velha
  ...R("estrada", EZ, "lenhador", "baixo", [-290, 190, 60, 9], [270, 60, 60, 8], [-180, -120, 60, 8], [-60, -330, 60, 8], [300, 310, 50, 6]),
  ...R("estrada", EZ, "mineracao", "baixo", [-322, 240, 44, 5], [150, 90, 40, 4], [-60, 40, 40, 4], [-300, -190, 38, 3], [290, -200, 60, 5], [-330, 30, 50, 5], [262, -310, 44, 4], [180, -190, 40, 3]),
  ...R("estrada", EZ, "ervas", "baixo", [150, 250, 60, 8], [-90, 60, 60, 8], [90, -180, 60, 8], [-240, 250, 50, 6], [180, -30, 60, 7]),
  // Morro dos Ogros: terra de minério
  ...R("morro", MZ, "mineracao", "baixo", [-246, 141, 50, 6], [-104, 146, 40, 5], [-40, -300, 50, 6], [282, -240, 60, 5], [-306, -210, 60, 6], [310, 10, 50, 5], [322, -118, 44, 5], [-156, -130, 50, 5], [-300, -330, 40, 4]),
  ...R("morro", MZ, "ervas", "baixo", [-120, 260, 70, 8], [150, 220, 60, 8], [-170, -40, 60, 7], [220, 30, 60, 7], [60, -140, 60, 7]),
  // Baixada: pouca coisa cresce, mas a que cresce presta
  ...R("baixada", BZ, "ervas", "baixo", [-230, 230, 70, 9], [100, 260, 70, 9], [-120, 90, 60, 6]),
  ...R("baixada", BZ, "ervas", "baixo", [200, -110, 70, 8], [-160, -190, 60, 6], [300, -240, 60, 6]),
  ...R("baixada", BZ, "lenhador", "baixo", [-290, 40, 70, 8], [300, 270, 60, 8], [-300, -190, 60, 6]),
  // Mata do Breu: madeira e erva
  ...R("breu", DZ, "lenhador", "medio", [-250, 200, 70, 8], [60, 230, 70, 8], [160, 60, 60, 7], [-160, -80, 70, 7], [70, -180, 60, 7], [-60, -320, 60, 6], [290, -230, 50, 5]),
  ...R("breu", DZ, "ervas", "medio", [-230, 60, 70, 7], [270, 180, 60, 7], [-60, -240, 70, 7], [250, -150, 60, 6], [-300, -220, 60, 6]),
  // Brejo Fundo: erva de beira d'água e peixe grande por toda parte. Pedra não tem: afundou
  ...R("brejo", FZ, "ervas", "medio", [-120, -260, 70, 8], [110, -60, 60, 7], [-250, 170, 70, 8], [200, 180, 60, 7], [-60, 90, 60, 6]),
  ...R("brejo", FZ, "lenhador", "medio", [-280, -260, 60, 6], [310, 0, 50, 6], [-60, 250, 70, 6], [250, 310, 50, 5]),
  ...R("brejo", FZ, "pesca", "medio", [174, -208, 34, 6], [-90, -210, 50, 6], [-140, 90, 50, 6], [216, 20, 50, 6], [290, 170, 50, 6], [-300, 210, 50, 5], [60, 270, 50, 5]),
  // o peixe grande mora no canal, longe da margem: é preciso Vara de aço negro pra segurar
  ...R("brejo", FZ, "pesca", "frio", [174, -208, 40, 4]), ...R("brejo", FZ, "pesca", "alto", [216, 20, 50, 4]), ...R("brejo", FZ, "pesca", "topo", [290, 170, 50, 4]),
  // Campos de Altamonte: erva no campo aberto, choupo e carvalho nos capões, e ferro no pé dos barrancos
  ...R("altamonte", AZ, "ervas", "medio", [130, 290, 60, 8], [-150, 250, 70, 8], [-230, 90, 60, 7], [60, 40, 60, 7], [240, -110, 60, 7], [-120, -170, 60, 6]),
  ...R("altamonte", AZ, "lenhador", "medio", [250, 240, 50, 6], [-30, 340, 60, 7], [-340, 200, 50, 6], [-160, 20, 60, 6], [180, -40, 60, 7], [260, -290, 50, 5]),
  ...R("altamonte", AZ, "mineracao", "medio", [-342, 270, 40, 4], [352, 62, 40, 4], [346, -206, 44, 5], [-240, 236, 40, 3], [-260, -256, 40, 4], [-150, 122, 40, 4], [146, -122, 36, 3]),
  // Minas de Ferrovale: o melhor lugar aberto pra minério, com veio em todo barranco. Erva é pouca, e madeira é a que a Liga esqueceu
  ...R("ferrovale", GZ, "mineracao", "frio", [330, 160, 60, 7], [100, 330, 60, 6], [326, -90, 96, 7], [16, 20, 50, 6], [-96, 60, 50, 6], [-290, 270, 60, 6], [-190, 230, 60, 6], [180, -230, 70, 7], [-250, -170, 70, 7], [70, -190, 60, 6]),
  ...R("ferrovale", GZ, "lenhador", "frio", [262, 340, 60, 7], [40, 350, 60, 6], [-350, 230, 50, 6], [-200, 100, 60, 6], [300, 60, 50, 5]),
  ...R("ferrovale", GZ, "ervas", "frio", [300, 270, 60, 6], [-140, 330, 60, 6], [-60, 180, 60, 6], [-330, 20, 50, 5]),
  // Garganta: minério no pé das mesas, lenha de acácia no planalto, e erva só onde tem poço
  ...R("garganta", KZ, "mineracao", "alto", [92, -248, 40, 5], [196, -262, 44, 5], [-96, -176, 44, 5], [70, -156, 44, 5], [248, -42, 44, 5], [-290, -86, 44, 5], [172, 50, 44, 5], [-28, 84, 44, 5], [230, 140, 44, 5], [296, 264, 100, 5]),
  ...R("garganta", KZ, "ervas", "alto", [-146, -222, 40, 5], [304, -62, 40, 5], [-108, 32, 40, 5], [-226, 120, 44, 6], [124, 146, 40, 4]),
  ...R("garganta", KZ, "lenhador", "alto", [-200, -200, 60, 6], [160, -170, 60, 6], [200, 80, 60, 6], [-150, 150, 60, 6], [60, 240, 60, 5]),
  // Subida do Passo: o melhor minério aberto do continente está na rocha dos degraus; erva só debaixo do pinheiral, e lenha é o que mais tem
  ...R("passo", NZ, "mineracao", "alto", [-206, 176, 40, 5], [118, 172, 44, 5], [120, 72, 44, 5], [-210, 74, 44, 5], [86, -92, 44, 5], [-150, -34, 40, 5], [268, -122, 44, 5], [60, -224, 44, 4], [-200, -184, 44, 5], [330, 60, 90, 4]),
  ...R("passo", NZ, "ervas", "alto", [-120, 300, 50, 6], [220, 290, 50, 6], [120, 200, 46, 5], [-200, 210, 46, 5], [-214, -100, 34, 5]),
  ...R("passo", NZ, "lenhador", "alto", [-90, 280, 60, 6], [230, 250, 60, 6], [-280, 290, 50, 5], [120, 350, 50, 5], [-60, 120, 60, 4]),
  // Salinas Mortas: pedra e minério na encosta do fundo do mar, erva só na costa, na ilha e em volta do poço; lenha é casco velho
  ...R("salinas", SZ, "mineracao", "frio", [354, 40, 40, 5], [-340, 206, 64, 5], [-346, -110, 40, 5], [-226, -292, 44, 5], [110, -228, 44, 5], [-94, -200, 44, 5], [88, 270, 40, 4], [282, -284, 40, 4], [-240, 120, 44, 5]),
  ...R("salinas", SZ, "ervas", "frio", [330, 140, 50, 6], [310, 260, 46, 6], [-128, 84, 26, 5], [-236, -20, 40, 5], [330, -60, 44, 5]),
  ...R("salinas", SZ, "lenhador", "frio", [330, 56, 40, 6], [336, -80, 50, 6], [316, 306, 32, 4]),
  // Floresta Funda: o melhor lugar aberto pra madeira e erva. Só se corta a que já está no chão: a de pé pode não gostar
  ...R("floresta", HZ, "lenhador", "frio", [130, 330, 60, 7], [-200, 200, 70, 8], [250, 170, 60, 7], [-260, 100, 60, 7], [100, -90, 60, 7], [-220, -120, 70, 7], [280, -200, 60, 7]),
  ...R("floresta", HZ, "ervas", "frio", [-110, 280, 60, 7], [40, 190, 60, 7], [-120, 100, 60, 7], [230, 80, 60, 7], [-200, -20, 60, 7], [130, -220, 60, 7], [-120, -200, 60, 6]),
  ...R("floresta", HZ, "mineracao", "frio", [-344, 208, 40, 4], [300, -56, 40, 4], [278, -280, 40, 4], [-250, -160, 40, 3]),
  // água no Vale: lambari na margem, dourado no fundo do lago. E a cisterna do Fortim, onde o peixe está fechado há trezentos anos
  ...R("vale", 0, "pesca", "cru", [-340, 100, 60, 7], [-160, 72, 60, 7], [0, 112, 60, 7], [180, 108, 60, 7], [300, 130, 30, 4], [330, 46, 40, 4]),
  ...R("vale", 0, "pesca", "baixo", [294, 122, 18, 4]),
  { andar: "fortim-2", of: "pesca", tier: "medio", x: 0, z: 0, r: 0, n: 5 },
  // cavernas e minas: o melhor lugar pra minério
  ...A("baixo", ["mina-1", 8], ["mina-2", 7], ["mina-3", 8]),
  ...A("cru", ["carvalho-1", 4], ["carvalho-2", 5], ["alcateia-1", 5], ["alcateia-2", 6], ["urso-rei-1", 6]),
  ...A("medio", ["fortim-3", 8]),
  ...A("alto", ["pocos-1", 6], ["pocos-2", 6]),
  ...A("alto", ["pedreira-1", 6], ["pedreira-2", 7], ["pedreira-3", 5]),
];
// no fundo dos dois últimos mapas está o melhor material que existe
const fundo = (r: Regiao) => (r.mapa === "passo" && r.z - NZ < -80) || (r.mapa === "garganta" && r.z - KZ >= 130);
export const REGIOES: Regiao[] = TODAS.map((r) => (fundo(r) ? { ...r, tier: "topo" } : r));

// ------------------------------------------------------------------ receitas: sempre no balcão de alguém, nunca falham
export type Oficina = "forja" | "costura" | "runas" | "ervas" | "cozinha" | "moinho"; // o moinho só existe no terreno próprio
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
  fino?: boolean; // prato: pode sair caprichado ou de mestre (data/cozinha.ts)
}
const doTier = (f: (t: Tier, n: number, k: number) => Receita[]) => (["baixo", "medio", "alto"] as Tier[]).flatMap((t, i) => f(t, [1, 20, 40][i], [1, 4, 12][i]));
// reforço, runa e tinta têm três níveis (o do item em que entram): cada um se faz com o material do começo da faixa dele
const DO_TIER: Partial<Record<Tier, Grau>> = { baixo: "cru", medio: "medio", alto: "alto" };
const doGrau = (f: (g: Grau, n: number, k: number, antes: Grau | undefined) => Receita[]) => GRAUS.flatMap((g, i) => f(g, NIVEL_T[g], [1, 2, 4, 7, 12, 20][i], GRAUS[i - 1]));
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
  ["montante", "guerreiro", "mineracao", [["lingote", 4], ["haste", 1], ["curtido", 1]], "cristal-raro"], ["alabarda", "guerreiro", "mineracao", [["lingote", 3], ["haste", 3]], "cristal-raro"],
  ["gemeas", "guerreiro", "mineracao", [["lingote", 4], ["curtido", 2]], "cristal-raro"], ["longa", "guerreiro", "mineracao", [["lingote", 4], ["haste", 1], ["curtido", 2]], "cristal-raro"],
  ["maca", "paladino", "mineracao", [["lingote", 5], ["haste", 2]], "cristal-raro"], ["marreta", "paladino", "mineracao", [["lingote", 5], ["haste", 2]], "cristal-raro"],
  ["mangual", "paladino", "mineracao", [["lingote", 5], ["haste", 1], ["curtido", 1]], "cristal-raro"], ["lume", "paladino", "mineracao", [["lingote", 4], ["haste", 1], ["cristal", 2]], "cristal-raro"],
  ["arco", "cacador", "lenhador", [["haste", 4], ["tendao", 3], ["curtido", 1]], "cerne"], ["besta", "cacador", "lenhador", [["haste", 3], ["lingote", 1], ["tendao", 3]], "cerne"], ["leves", "cacador", "lenhador", [["haste", 3], ["lingote", 2], ["tendao", 2]], "cerne"],
  ["machado", "barbaro", "mineracao", [["lingote", 4], ["haste", 2]], "cristal-raro"], ["machados", "barbaro", "mineracao", [["lingote", 4], ["haste", 2]], "cristal-raro"], ["clava", "barbaro", "lenhador", [["haste", 5], ["lingote", 2]], "cerne"],
  ["cajado", "mago", "lenhador", [["haste", 4], ["cristal", 2], ["lisa", 1]], "cerne"], ["varinha", "mago", "lenhador", [["haste", 2], ["cristal", 3], ["lisa", 1]], "cerne"],
  ["foice", "mago", "lenhador", [["haste", 3], ["cristal", 3]], "cerne"], ["tomo", "mago", "ervas", [["haste", 1], ["tecido", 1], ["curtido", 1], ["tinta", 2]], "flor-rara"],
  ["baculo", "clerigo", "lenhador", [["haste", 3], ["lingote", 2]], "cerne"], ["sineta", "clerigo", "ervas", [["lingote", 2], ["curtido", 2], ["tinta", 1]], "flor-rara"],
  ["estandarte", "clerigo", "ervas", [["haste", 2], ["tecido", 3], ["tinta", 1]], "flor-rara"], ["relicario", "clerigo", "mineracao", [["lingote", 4], ["cristal", 2]], "cristal-raro"],
  ["alaude", "bardo", "lenhador", [["haste", 3], ["tendao", 2], ["lisa", 1]], "cerne"], ["flauta", "bardo", "lenhador", [["haste", 3], ["lingote", 1], ["cristal", 1]], "cerne"], ["maracas", "bardo", "couro", [["haste", 2], ["curtido", 2], ["garra", 2]], "tendao-raro"],
  ["adagas", "ladino", "mineracao", [["lingote", 3], ["curtido", 2]], "cristal-raro"], ["garras", "ladino", "mineracao", [["lingote", 3], ["garra", 2], ["curtido", 1]], "cristal-raro"], ["aparo", "ladino", "mineracao", [["lingote", 4], ["curtido", 1], ["haste", 1]], "cristal-raro"],
];
const ROUPA_F: [string, ClassId[], OficioId, string, (w: number) => Mat, string][] = [
  ["placas", ["guerreiro", "paladino"], "mineracao", "Placas", (w) => [["lingote", w], ["curtido", Math.ceil(w / 2)]], "cristal-raro"],
  ["couro", ["cacador", "bardo", "ladino"], "couro", "Roupa de couro", (w) => [["curtido", w], ["tecido", Math.ceil(w / 2)]], "tendao-raro"],
  ["pele", ["barbaro"], "couro", "Roupa de pele", (w) => [["curtido", w], ["garra", w]], "tendao-raro"],
  ["tecido", ["mago", "clerigo"], "ervas", "Roupa de pano", (w) => [["tecido", w], ["curtido", Math.ceil(w / 3)]], "flor-rara"],
];
// de que uma peça é feita, tenha ela receita ou não: os materiais, do principal pro menos, e o achado raro do ofício. É o que o desmanche devolve
export function materia(id: string, slot: string, classes?: ClassId[]): { mats: Mat; achado: string } {
  const arma = ARMAS_F.find(([k]) => id.startsWith(k + "-"));
  if (arma) return { mats: arma[3], achado: arma[4] };
  const w = PESO_P[slot] ?? 1, r = ROUPA_F.find(([k]) => id.endsWith("-" + k)) ?? ROUPA_F.find(([, c]) => !!classes?.length && classes.every((q) => c.includes(q))) ?? ROUPA_F[1];
  return { mats: r[4](w), achado: r[5] };
}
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
    for (const [k, c, of, m, raro] of ARMAS_F) poe(`${k}-${l.id}`, "forja", of, l.oficio + 3, `Armas ${l.de}`, mat(m, raro, [0, 0, 1, 2, 3][i]), [c], ouro(1.2));
    for (const [k, c, of, g, m, raro] of ROUPA_F)
      for (const [slot, w] of Object.entries(PESO_P)) poe(`${slot}-${l.id}-${k}`, k === "placas" ? "forja" : "costura", of, l.oficio + (slot === "chest" ? 2 : 0), `${g} ${l.de}`, mat(m(w), raro, slot === "chest" ? [0, 0, 1, 2, 3][i] : i >= 3 && w > 1 ? i - 2 : 0), c, ouro(w / 5));
  }
  return out;
}
// quantas coletas, mais ou menos, há dentro de um recurso ou de uma receita (é o que mede a experiência de fabricar)
const FEITO_DE: Record<string, [string, number][]> = { carvao: [["lenha", 3]], lingote: [["minerio", 3], ["carvao", 1]], haste: [["madeira", 2], ["lenha", 1]], curtido: [["couro", 3], ["raiz", 1]], tecido: [["folha", 5], ["raiz", 1]], tinta: [["folha", 3], ["raiz", 1]] };
// refino em cadeia: do ferro em diante, cada um leva um do grau de baixo. O cobre do começo nunca deixa de ter comprador
const CADEIA = new Set(["lingote", "haste", "curtido", "tecido"]);
const entraEm = (k: string, g: Grau): [string, number][] => { const i = GRAUS.indexOf(g); return [...FEITO_DE[k].map(([q, n]): [string, number] => [`${q}-${g}`, n]), ...(i && CADEIA.has(k) ? [[`${k}-${GRAUS[i - 1]}`, 1] as [string, number]] : [])]; };
export function trabalho(id: string): number {
  const q = RECURSO[id];
  if (!q) return 1;
  if (q.achado) return 12;
  if (q.feito) return entraEm(id.slice(0, id.lastIndexOf("-")), q.tier).reduce((s, [k, n]) => s + n * trabalho(k), 0);
  return q.peso >= 50 ? 1.2 : q.peso >= 20 ? 2.4 : 4;
}
export function esforco(r: Receita) { return r.entra.reduce((s, [id, n]) => s + n * trabalho(id), 0); }
export const RECEITAS: Receita[] = [
  ...doGrau((g, n, k) => ([["carvao", "forja", "lenhador", 0, 2, 4], ["lingote", "forja", "mineracao", 1, 6, 9], ["haste", "forja", "lenhador", 1, 5, 9], ["curtido", "costura", "couro", 1, 5, 9], ["tecido", "costura", "ervas", 1, 5, 9]] as [string, Oficina, OficioId, number, number, number][]).map(([q, em, of, m, o, x]): Receita => ({ id: `${q}-${g}`, em, of, nivel: n + m, grupo: "Material", sai: [`${q}-${g}`, 1], entra: entraEm(q, g), ouro: o * k, xp: x * k }))),
  ...doTier((t, n, k) => { const g = DO_TIER[t]!; return [
    { id: `pedra-refino-${t}`, em: "forja", of: "mineracao", nivel: n + 2, grupo: "Reforço", sai: [`pedra-refino-${t}`, 1], entra: [[`minerio-${g}`, 4], [`carvao-${g}`, 2]], ouro: 10 * k, xp: 12 * k },
    { id: `oleo-tempera-${t}`, em: "forja", of: "pesca", nivel: n + 5, grupo: "Reforço", sai: [`oleo-tempera-${t}`, 1], entra: [[`oleo-${g}`, 5], [`seiva-${g}`, 3]], ouro: 40 * k, xp: 40 * k },
  ]; }),
  ...equipamento(),
  ...doGrau((g, n, k) => [{ id: `tinta-${g}`, em: "runas", of: "ervas", nivel: n, grupo: "Material", sai: [`tinta-${g}`, 1], entra: entraEm("tinta", g), ouro: 3 * k, xp: 6 * k }]),
  ...doTier((t, n, k) => { const g = DO_TIER[t]!; return [
    { id: `bencao-${t}`, em: "runas", of: "couro", nivel: n + 9, grupo: "Pergaminhos de refino", sai: [`bencao-${t}`, 1], entra: [[`couro-${g}`, 6], [`tinta-${g}`, 3], [`tendao-raro-${g}`, 1]], ouro: 60 * k, xp: 90 * k },
    { id: `precisao-${t}`, em: "runas", of: "couro", nivel: n + 12, grupo: "Pergaminhos de refino", sai: [`precisao-${t}`, 1], entra: [[`couro-${g}`, 6], [`tinta-${g}`, 3], [`cristal-raro-${g}`, 1]], ouro: 120 * k, xp: 120 * k },
    ...(Object.entries(PRINCIPAL) as [StatKey, [string, number]][]).map(([s, [m, q]]): Receita => {
      const r = ENGRAVE[s]!.r;
      return { id: scrollId(s, t), em: "runas", of: "mineracao", nivel: n + NIVEL_R[r], grupo: r === "facil" || r === "media" ? "Runas" : m === "reliquia" ? "Runas de Relíquia" : "Runas raras", sai: [scrollId(s, t), 1], entra: [[`lisa-${g}`, 1], [`tinta-${g}`, 3], [`essencia-${t}`, 2], [`${m}-${m === "reliquia" ? t : g}`, q]], ouro: { facil: 40, media: 80, dificil: 200, muito: 600, rarissima: 1800 }[r] * k, xp: { facil: 30, media: 45, dificil: 90, muito: 160, rarissima: 300 }[r] * k };
    }),
  ]; }),
  ...RECEITAS_C,
  { id: "farinha-cru", em: "moinho", of: "cozinha", nivel: 1, grupo: "Moinho", sai: ["farinha-cru", 2], entra: [["trigo-cru", 3]], ouro: 1, xp: 8 },
  { id: "pocao-vida-p", em: "ervas", of: "ervas", nivel: 1, grupo: "Poções", sai: ["pocao-vida-p", 3], entra: [["folha-cru", 2]], ouro: 3, xp: 5 },
  { id: "pocao-mana-p", em: "ervas", of: "ervas", nivel: 2, grupo: "Poções", sai: ["pocao-mana-p", 3], entra: [["folha-cru", 1], ["raiz-cru", 1]], ouro: 3, xp: 5 },
  { id: "elixir-p", em: "ervas", of: "ervas", nivel: 6, grupo: "Elixires", sai: ["elixir-p", 2], entra: [["folha-cru", 2], ["raiz-cru", 1], ["flor-cru", 1]], ouro: 8, xp: 14 },
  { id: "pocao-vida-m", em: "ervas", of: "ervas", nivel: 12, grupo: "Poções", sai: ["pocao-vida-m", 3], entra: [["folha-baixo", 5], ["raiz-baixo", 1]], ouro: 9, xp: 16 },
  { id: "pocao-mana-m", em: "ervas", of: "ervas", nivel: 14, grupo: "Poções", sai: ["pocao-mana-m", 3], entra: [["folha-baixo", 3], ["raiz-baixo", 3]], ouro: 9, xp: 16 },
  { id: "elixir-m", em: "ervas", of: "ervas", nivel: 22, grupo: "Elixires", sai: ["elixir-m", 2], entra: [["folha-medio", 2], ["raiz-medio", 1], ["flor-medio", 1]], ouro: 30, xp: 50 },
  { id: "pocao-vida-g", em: "ervas", of: "ervas", nivel: 26, grupo: "Poções", sai: ["pocao-vida-g", 3], entra: [["folha-medio", 4], ["raiz-medio", 1]], ouro: 22, xp: 48 },
  { id: "pocao-mana-g", em: "ervas", of: "ervas", nivel: 28, grupo: "Poções", sai: ["pocao-mana-g", 3], entra: [["folha-medio", 2], ["raiz-medio", 3]], ouro: 22, xp: 48 },
  { id: "pocao-vida-f", em: "ervas", of: "ervas", nivel: 41, grupo: "Poções", sai: ["pocao-vida-f", 3], entra: [["folha-alto", 4], ["raiz-alto", 1]], ouro: 60, xp: 130 },
  { id: "pocao-mana-f", em: "ervas", of: "ervas", nivel: 42, grupo: "Poções", sai: ["pocao-mana-f", 3], entra: [["folha-alto", 2], ["raiz-alto", 3]], ouro: 60, xp: 130 },
  { id: "elixir-g", em: "ervas", of: "ervas", nivel: 44, grupo: "Elixires", sai: ["elixir-g", 2], entra: [["folha-alto", 2], ["raiz-alto", 1], ["flor-alto", 1]], ouro: 90, xp: 150 },
];

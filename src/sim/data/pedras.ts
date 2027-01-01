import { VILAS, VOLTA } from "./lugares";
import { PORTAO_TERRA } from "./terreno";
import { MEIO } from "./faixas";
import type { Mapa } from "./passagens";

// PEDRAS DE RETORNO: a estátua do peregrino que existe em toda cidade e vilarejo. Quem encosta nela marca o lugar, e o Retorno passa a levar pra lá.
// Todo mundo começa marcado em Tresvias. Fica a poucos passos de onde se acorda; o quadrado dela é ocupado como o de um morador.
export interface Pedra { id: string; nome: string; mapa: Mapa; x: number; z: number; volta: [number, number] }
const P = (id: string, nome: string, mapa: Mapa, dx: number, dz: number, volta: [number, number]): Pedra => ({ id, nome, mapa, x: volta[0] + dx, z: volta[1] + dz, volta });
const cidade = (mapa: Mapa, nome: string, dx: number, dz: number) => P(mapa, nome, mapa, dx, dz, VOLTA[mapa]), vila = (mapa: Mapa, dx: number, dz: number) => P(VILAS[mapa]!.chave, VILAS[mapa]!.area, mapa, dx, dz, VILAS[mapa]!.em);
export const PEDRAS: Pedra[] = [
  cidade("vale", "Tresvias", 2, -3), vila("vale", -3, -2), cidade("estrada", "Posto da Estrada", 2, -3), vila("estrada", 3, -2), cidade("morro", "Pouso dos Canteiros", -4, 0), vila("morro", -3, -2),
  cidade("baixada", "Porteira da Baixada", -2, 3), vila("baixada", -3, -2), cidade("breu", "Pouso da Lanterna", -4, -1), vila("breu", -3, -2), cidade("brejo", "Porto das Estacas", -3, -2), vila("brejo", -3, -2),
  cidade("altamonte", "Vila da Penhora", -3, -2), vila("altamonte", 4, 0), cidade("ferrovale", "Bocaferro", -3, -2), vila("ferrovale", -3, -2), cidade("floresta", "Marco Zero", -3, -2), vila("floresta", -3, -2),
  cidade("salinas", "Maré Baixa", -3, -2), vila("salinas", -2, -5), cidade("passo", "Trinta e Uma", -3, -2), vila("passo", -2, -3), cidade("garganta", "Sombra Grande", -3, -2), vila("garganta", -3, -2),
];
// PEDRAS DE VIAGEM (dono, 01/01/2027: "7 a 9 pedras de teleporte pelos mapas"): sete por mapa, e as duas Pedras de Retorno também servem, o que dá nove. Todas aparecem no mapa
// desde o começo. Chegou perto de uma, todas acendem, e dá pra ir pra qualquer outra do MESMO mapa, de graça, fora de luta (`teleporta`, em acoes.ts). De um mapa pro outro é o grifo.
// Lugar conhecido, longe umas das outras, fora do alcance dos inimigos e com chão livre em volta (npm run spots confere). Medidas: z a partir do meio do mapa
const LUGAR: Record<Mapa, [string, number, number][]> = {
  vale: [["Sítio do Moleiro", 245, 317], ["Cabana da Tereza", 279, 135], ["Capela do Vau", -199, 140], ["Pedreira Rasa", -409, 10], ["Bosque dos Ursos", -202, -202], ["Alto dos Uivos", 396, -195], ["Serraria da Orla", -294, 344]],
  estrada: [["Mina do Corvo", -322, 175], ["Forte de Varro", -258, -338], ["Aterro do Ribeirão Seco", 36, 66], ["Matadouro", 322, 234], ["Paiol da Pedra Preta", 320, -38], ["Canil", -302, -66], ["Légua Dez", 235, -288]],
  morro: [["Fortim Abandonado", 318, 184], ["Posto dos Forasteiros", 285, -334], ["Alto do Capataz", -41, -324], ["Toca Funda", -318, 218], ["Monte dos Blocos", -330, -216], ["Fim da Estrada", -225, 11], ["Casa do Intendente", 86, 58]],
  baixada: [["A Última Cova", 11, -340], ["Muro da Febre", -9, 346], ["Figueira dos Corvos", -316, -196], ["Lagoa Seca", -123, 100], ["Cemitério de Vila Velha", 198, -207], ["Barranco Fofo", 297, 287], ["Casas de Baixo", 82, 156]],
  breu: [["Serraria Velha", 270, 316], ["Muda do Pinheiro", -223, -282], ["Estrada Afundada", 12, 358], ["Torre da Corneta", -3, -325], ["Encruzilhada das Marcas", -62, 13], ["Fiação", 230, -318], ["Pinguela das Teias", 271, 116]],
  brejo: [["Mangue Fechado", -350, 221], ["Comporta do Moinho", 2, 347], ["Poço das Talhas", -276, -234], ["Aterro Velho", -23, -361], ["Várzea Velha", -130, 77], ["Varal das Redes", -118, -117], ["Lavoura Funda", 49, 129]],
  altamonte: [["Penha dos Falcões", 302, -196], ["Três Moinhos", -214, 300], ["Castelo de Altamonte", -20, -302], ["Campo de Alvos", 90, 16], ["Barreira de Ferrovale", -344, -239], ["Torre do Recado", 336, 25], ["Arcas do Soldo", -105, 70]],
  ferrovale: [["Cinzeiro", 297, -238], ["Poços de Ferrovale", -24, -320], ["Alojamento Vazio", -225, 320], ["Ponte Partida", 158, 44], ["Grande Fole", -328, 115], ["Respiros", -54, 114], ["Casa de Pólvora", -15, 318]],
  floresta: [["Berçário", -347, -164], ["Clareira do Galhada", -34, -318], ["Fila de Marcos", 311, 200], ["Cova do Troll", -312, 165], ["Rastro de Raiz", -110, 50], ["Biombo", 111, 92], ["Raiz-Ponte", 337, -185]],
  salinas: [["Bacia da Rainha", -48, -318], ["Ponta de Cristal", 336, -161], ["Jangadas", -168, 330], ["Comboio do Sal", 113, -26], ["Cemitério de Âncoras", 99, 312], ["Recife Seco", -24, 146], ["Guarda da Rainha", -226, -262]],
  passo: [["Língua de Gelo", 259, -218], ["Berço da Avalanche", -34, -320], ["Toca do Degelo", -268, 316], ["Mirante", 337, 158], ["Os que Pararam", 96, 23], ["Veio Azul", -330, 80], ["Salão dos Ogros", -278, -270]],
  garganta: [["Areia Que Engole", 266, 160], ["Tenda do Khaled", -14, 324], ["Olaria", -297, -262], ["Furna das Serpes", 344, -205], ["Pátio das Lanças", 95, -28], ["Aqueduto do Rei", -342, -35], ["Poço do Tarik", -108, -6]],
};
export const MARCOS: Pedra[] = (Object.keys(LUGAR) as Mapa[]).flatMap((m) => LUGAR[m].map(([nome, x, z], i): Pedra => ({ id: `viagem-${m}-${i}`, nome, mapa: m, x, z: z + MEIO[m], volta: [x + 2, z + MEIO[m] + 1] })));
export const VIAGEM: Pedra[] = [...PEDRAS, ...MARCOS];
export const PERTO_PEDRA = 5; // a quantos passos da pedra dá pra viajar
export const pedraPerto = (x: number, z: number): Pedra | null => VIAGEM.find((p) => Math.max(Math.abs(p.x - x), Math.abs(p.z - z)) <= PERTO_PEDRA) ?? null;
export const pedraDe = (id?: string): Pedra => PEDRAS.find((p) => p.id === id) ?? PEDRAS[0];
// PORTAL DAS MASMORRAS DE GRUPO: em Tresvias, no gramado ao norte da praça, ao lado da estrada. Longe da feira, à vista de quem chega e de quem sai. Só abre a janela da fila; dá pra entrar nela de qualquer lugar
export const PORTAL_GRUPO: { mapa: Mapa; x: number; z: number }[] = [{ mapa: "vale", x: 2, z: 441 }];
// o portão ocupa cinco quadrados de largura e dois de fundo, mais os dois braseiros
const PE_DO_PORTAO = [-2, -1, 0, 1, 2].flatMap((x) => [-1, 0].map((z) => [x, z])).concat([[-3, 1], [3, 1], [-3, -1], [3, -1]]);
// o portão do Campo Novo (data/terreno.ts): dois esteios, a cerca de cada lado e a porteira no meio
const PE_DA_PORTEIRA = [-3, -2, -1, 0, 1, 2, 3];
const onde = new Set([...PE_DA_PORTEIRA.map((a) => PORTAO_TERRA.x + a + "," + PORTAO_TERRA.z), ...VIAGEM.map((p) => p.x + "," + p.z), ...PORTAL_GRUPO.flatMap((p) => PE_DO_PORTAO.map(([a, b]) => p.x + a + "," + (p.z + b)))]);
export const temPedra = (x: number, z: number) => onde.has(x + "," + z);

import { VILAS, VOLTA } from "./lugares";
import { PORTAO_TERRA } from "./terreno";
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
export const pedraDe = (id?: string): Pedra => PEDRAS.find((p) => p.id === id) ?? PEDRAS[0];
// PORTAL DAS MASMORRAS DE GRUPO: em Tresvias, no gramado ao norte da praça, ao lado da estrada. Longe da feira, à vista de quem chega e de quem sai. Só abre a janela da fila; dá pra entrar nela de qualquer lugar
export const PORTAL_GRUPO: { mapa: Mapa; x: number; z: number }[] = [{ mapa: "vale", x: 2, z: 441 }];
// o portão ocupa cinco quadrados de largura e dois de fundo, mais os dois braseiros
const PE_DO_PORTAO = [-2, -1, 0, 1, 2].flatMap((x) => [-1, 0].map((z) => [x, z])).concat([[-3, 1], [3, 1], [-3, -1], [3, -1]]);
// o portão do Campo Novo (data/terreno.ts): dois esteios, a cerca de cada lado e a porteira no meio
const PE_DA_PORTEIRA = [-3, -2, -1, 0, 1, 2, 3];
const onde = new Set([...PE_DA_PORTEIRA.map((a) => PORTAO_TERRA.x + a + "," + PORTAO_TERRA.z), ...PEDRAS.map((p) => p.x + "," + p.z), ...PORTAL_GRUPO.flatMap((p) => PE_DO_PORTAO.map(([a, b]) => p.x + a + "," + (p.z + b)))]);
export const temPedra = (x: number, z: number) => onde.has(x + "," + z);

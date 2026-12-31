import { METADE } from "./contornos";
import { PONTOS, PROVISORIOS } from "./contornos-pontos";
import type { Mapa } from "./passagens";

// O MUNDO: onde cada região fica em relação às outras, em metros de desenho, com o Vale do Trigal no zero (x pro leste, z pro sul). Mapa grande entra reduzido (`e`).
// É a planta do mapa-múndi (tecla M): Mundo → terra → região. As regiões prontas entram aqui com o contorno de verdade (contornos.ts) e
// no lugar certo: a estrada que sai de uma continua na outra. As que faltam têm um contorno provisório; o mapa novo nasce no lugar dele.
// O desenho sai daqui: tools/mundo.html, gravado por tools/mundo.mjs em src/assets/mapa/.
export type TerraId = "continente" | "bruma" | "branca" | "brasa" | "verde" | "aurem";
export interface TerraM { nome: string; niveis: [number, number]; vista: [number, number, number]; rotulo: [number, number]; chega: string } // vista: canto e lado do quadro
export const TERRAS_M: Record<TerraId, TerraM> = {
  continente: { nome: "Continente", niveis: [1, 50], vista: [-525, -1200, 1430], rotulo: [130, -440], chega: "Todo mundo começa aqui, em Tresvias." },
  bruma: { nome: "Ilhas da Bruma", niveis: [38, 58], vista: [735, -500, 880], rotulo: [1080, -60], chega: "Barco no Porto das Estacas, no Brejo Fundo." },
  branca: { nome: "Terra Branca", niveis: [46, 66], vista: [800, -1690, 880], rotulo: [1085, -1190], chega: "Barco na Subida do Passo." },
  brasa: { nome: "Ilhas de Brasa", niveis: [56, 76], vista: [-1420, -1390, 870], rotulo: [-950, -930], chega: "Barco nas Salinas Mortas." },
  verde: { nome: "Ilha Verde", niveis: [62, 78], vista: [-1340, -420, 820], rotulo: [-925, -30], chega: "Barco nas Salinas Mortas." },
  aurem: { nome: "Aurem", niveis: [72, 100], vista: [-300, -2180, 1060], rotulo: [250, -1640], chega: "Barco na Subida do Passo." },
};
export const VISTA_MUNDO: [number, number, number] = [-1430, -2215, 2920];
export type BiomaM = "campo" | "estrada" | "morro" | "corvo" | "breu" | "funda" | "brejo" | "altamonte" | "ferro" | "sal" | "seco" | "neve" | "mar" | "navio" | "brasa" | "cinza" | "selva" | "osso" | "aurem" | "ferida" | "guerra";
export interface RegiaoM { id: string; nome: string; niveis: string; terra: TerraId; x: number; z: number; bioma: BiomaM; mapa?: Mapa; r?: number; k?: number; e?: number } // `e`: metros do jogo em cada metro do desenho
const P = (mapa: Mapa, nome: string, niveis: string, x: number, z: number, bioma: BiomaM): RegiaoM => ({ id: mapa, mapa, nome, niveis, terra: "continente", x, z, bioma });
const N = (terra: TerraId, id: string, nome: string, niveis: string, x: number, z: number, r: number, bioma: BiomaM, k = 1): RegiaoM => ({ id, nome, niveis, terra, x, z, r, bioma, k });
export const REGIOES_M: RegiaoM[] = [
  // o meio de cada mapa pronto sai das passagens: a saída de um encosta na chegada do outro
  { ...P("vale", "Vale do Trigal", "1–15", 0, 0, "campo"), e: 3 },
  { ...P("estrada", "Estrada Velha", "12–20", 4, -290, "estrada"), e: 3 },
  { ...P("morro", "Morro dos Ogros", "16–26", 16, -550, "morro"), e: 3 },
  { ...P("baixada", "Baixada dos Corvos", "20–28", 264, -344, "corvo"), e: 3 },
  { ...P("breu", "Mata do Breu", "25–33", 524, -380, "breu"), e: 3 },
  { ...P("brejo", "Brejo Fundo", "28–36", 525, -120, "brejo"), e: 3 },
  { ...P("altamonte", "Campos de Altamonte", "30–38", 278, -604, "altamonte"), e: 3 },
  { ...P("ferrovale", "Minas de Ferrovale", "40–48", 0, -842, "ferro"), e: 3 },
  { ...P("floresta", "Floresta Funda", "32–40", 574, -642, "funda"), e: 3 },
  { ...P("salinas", "Salinas Mortas", "36–44", -260, -819, "sal"), e: 3 },
  { ...P("garganta", "Garganta dos Saqueadores", "42–50", -279, -559, "seco"), e: 3 },
  { ...P("passo", "Subida do Passo", "40–48", 615, -902, "neve"), e: 3 },
  N("continente", "marca", "Marca de Cinza", "guerra 30+", 296, -908, 146, "guerra", 9),
  N("bruma", "praia-cinza", "Praia Cinza", "38–46", 975, -60, 128, "mar", 10),
  N("bruma", "porto-quebrado", "Porto Quebrado", "44–52", 1165, -270, 122, "mar", 11),
  N("bruma", "navios", "Cemitério de Navios", "50–58", 1165, 185, 128, "navio", 12),
  N("branca", "costa-gelada", "Costa Gelada", "46–54", 1080, -1050, 146, "neve", 13),
  N("branca", "trolls", "Vale dos Trolls", "52–60", 1310, -1215, 156, "neve", 14),
  N("branca", "grifos", "Penhasco dos Grifos", "58–66", 1135, -1440, 150, "neve", 15),
  N("brasa", "campos-cinza", "Campos de Cinza", "56–64", -840, -890, 132, "cinza", 16),
  N("brasa", "forjas", "Forjas Mortas", "62–70", -1150, -770, 128, "brasa", 17),
  N("brasa", "cratera", "Boca da Cratera", "68–76", -1055, -1150, 150, "brasa", 18),
  N("verde", "mata-alta", "Mata Alta", "62–70", -800, -130, 152, "selva", 19),
  N("verde", "ruinas", "Ruínas Cobertas", "70–78", -1060, 60, 150, "selva", 20),
  N("aurem", "praia-mortos", "Praia dos Mortos", "72–82", 225, -1365, 146, "osso", 21),
  N("aurem", "necropole", "Necrópole de Aurem", "78–88", -55, -1500, 150, "osso", 22),
  N("aurem", "arrabalde", "Arrabalde", "82–92", 240, -1640, 150, "aurem", 23),
  N("aurem", "alquimistas", "Bairro dos Alquimistas", "88–96", 505, -1560, 150, "aurem", 24),
  N("aurem", "cidade-alta", "Cidade Alta", "92–100", 540, -1850, 148, "aurem", 25),
  N("aurem", "ferida", "Ferida da Pedra-Mãe", "96–100", 245, -1935, 150, "ferida", 26),
];
// caminhos por terra entre as que faltam (os das prontas são as estradas de verdade) e rotas de barco: de um ponto a outro
export const TRILHAS: [string, string][] = [["breu", "floresta"], ["altamonte", "marca"], ["altamonte", "ferrovale"], ["ferrovale", "salinas"], ["marca", "ferrovale"], ["campos-cinza", "forjas"], ["forjas", "cratera"], ["costa-gelada", "trolls"], ["trolls", "grifos"], ["mata-alta", "ruinas"], ["praia-mortos", "necropole"], ["praia-mortos", "arrabalde"], ["arrabalde", "alquimistas"], ["alquimistas", "cidade-alta"], ["arrabalde", "ferida"]];
// portos: a região e pra que lado fica o cais; o lugar exato é onde a costa passa
export const PORTOS: Record<string, [string, number, number]> = { brejo: ["brejo", 1, -0.25], passo: ["passo", 1, -0.1], passoN: ["passo", -0.35, -1], salinas: ["salinas", -1, 0.1], costa: ["costa-gelada", -1, 0.2], bruma: ["praia-cinza", -1, -0.2], aurem: ["praia-mortos", 0.3, 1], brasa: ["campos-cinza", 1, 0], verde: ["mata-alta", 1, -0.5], porto: ["porto-quebrado", -0.3, 1], praia: ["praia-cinza", 0.7, -0.9], praiaS: ["praia-cinza", 0.7, 0.9], navios: ["navios", -0.3, -1] };
export const ROTAS: [string, string, number][] = [["brejo", "bruma", 0.12], ["passo", "costa", 0.14], ["passoN", "aurem", -0.12], ["salinas", "brasa", -0.1], ["salinas", "verde", 0.16], ["praia", "porto", 0.1], ["praiaS", "navios", 0.12]];

// contorno de uma região, em metros no mundo
export function contornoM(r: RegiaoM): [number, number][] {
  return r.mapa ? PONTOS[r.mapa].map(([x, z]) => [x / (r.e ?? 1) + r.x, z / (r.e ?? 1) + r.z]) : (PROVISORIOS[r.id] ?? []);
}
// o meio da figura (onde vai o nome)
export function meioDe(r: RegiaoM): [number, number] {
  const l = contornoM(r); let a = 0, x = 0, z = 0;
  for (let i = 0; i < l.length; i++) { const [ax, az] = l[i], [bx, bz] = l[(i + 1) % l.length], k = ax * bz - bx * az; a += k, x += (ax + bx) * k, z += (az + bz) * k; }
  return [x / (3 * a), z / (3 * a)];
}
export const regiaoDe = (m: Mapa) => REGIOES_M.find((r) => r.mapa === m)!;
// quadro do mapa de uma região pronta: canto e lado, em coordenadas locais (igual pro desenho e pra janela)
export const quadro = (m: Mapa): [number, number, number] => { const h = METADE[m] * 1.09; return [-h, -h, h * 2]; };

// passagens: de onde se sai e pra onde se vai (z local)
export const SAIDAS: Record<Mapa, [number, number, Mapa][]> = {
  vale: [[2, -462, "estrada"]],
  estrada: [[-3, 372, "vale"], [4, -372, "morro"], [372, 24, "baixada"]],
  morro: [[-6, 372, "estrada"]],
  baixada: [[-372, 186, "estrada"], [372, 12, "breu"], [262, -372, "altamonte"]],
  breu: [[-372, 120, "baixada"], [-3, 372, "brejo"], [112, -372, "floresta"]],
  brejo: [[-5, -372, "breu"]],
  altamonte: [[219, 372, "baixada"], [-372, -238, "ferrovale"]],
  ferrovale: [[214, 372, "altamonte"], [-372, 270, "salinas"]],
  floresta: [[-40, 372, "breu"], [184, -372, "passo"]],
  passo: [[60, 372, "floresta"]],
  garganta: [[30, -372, "salinas"]],
  salinas: [[372, 200, "ferrovale"], [-26, 372, "garganta"]],
};
// placas com letreiro, onde a estrada engana (z local)
export const PLACAS: { m: Mapa; x: number; z: number; t: string }[] = [
  { m: "breu", x: 6, z: -297, t: "Floresta Funda: pela estrada do leste" },
];

import { Planta, type AndarMina, type Obra } from "./mina";
import type { Grau } from "../types";

// O TERRENO PRÓPRIO (REGRAS.md, "Terreno próprio"): um quintal cercado com casa, covas de plantar, poço e moinho. Cada personagem tem o seu, e só existe em cópia
// (servidor/luta.ts): nunca falta lote, e ninguém atrapalha ninguém. São dois chãos: o quintal e a casa por dentro. O que cresce e o que se constrói não está na planta:
// vem da ficha do dono (`d.terra`) e é desenhado por cima (game/terreno.ts). Por isso o lugar de tudo já fica guardado desde o começo.
export const TERRENO = "Campo Novo", TERRA_NV = 10;
type P2 = [number, number];
// a entrada, no gramado do norte de Tresvias, perto do portal das masmorras
export const PORTAO_TERRA = { mapa: "vale" as const, x: -27, z: 441 };
// quintal
export const QUINTAL = { x0: 10, z0: 12, x1: 37, z1: 35 }, CASA = { x0: 11, z0: 12, x1: 18, z1: 17, porta: [14, 18] as P2 }, SAIDA_T: P2 = [24, 35], CHEGA_T: P2 = [24, 33];
// 12 covas de 2 × 2, na ordem em que se ganham: as quatro primeiras no meio, as outras em volta
export const COVAS: P2[] = [[24, 21], [28, 21], [24, 25], [28, 25], [32, 21], [32, 25], [20, 21], [20, 25], [20, 29], [24, 29], [28, 29], [32, 29]];
export const COVAS_N = [4, 6, 9, 12];
export type Movel = "placa" | "poco" | "moinho" | "fogao" | "bau" | "bancada";
// onde se encosta em cada coisa, e em que chão
export const MOVEIS: Record<Movel, { andar: 0 | 1; x: number; z: number; r: number }> = {
  placa: { andar: 0, x: 27, z: 34, r: 2 }, poco: { andar: 0, x: 22, z: 15, r: 2 }, moinho: { andar: 0, x: 32, z: 14, r: 3 },
  fogao: { andar: 1, x: 18, z: 17, r: 2 }, bau: { andar: 1, x: 29, z: 17, r: 2 }, bancada: { andar: 1, x: 29, z: 21, r: 2 },
};
const fecha = (P: Planta, l: P2[]) => l.forEach(([x, z]) => (P.open[z * 48 + x] = 2));
const quadro = (x0: number, z0: number, x1: number, z1: number): P2[] => { const l: P2[] = []; for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) l.push([x, z]); return l; };
export const ARVORES_T: [number, number, number][] = [[12, 33, 1], [36, 33, 2], [36, 19, 3], [12, 23, 4], [19, 13, 5]]; // sombra nos cantos
function quintal(): AndarMina {
  const q = QUINTAL, P = new Planta().sala(q.x0, q.z0, q.x1, q.z1);
  fecha(P, [...quadro(CASA.x0, CASA.z0, CASA.x1, CASA.z1), ...quadro(21, 14, 22, 15), ...quadro(31, 13, 33, 15), [27, 34], ...ARVORES_T.map(([x, z]): P2 => [x, z])]);
  const obras: Obra[] = [{ k: "cerca-terreno", x: 24, z: 24 }, { k: "portao-terreno", x: 24, z: 36 }, { k: "caminho-terreno", x: 24, z: 24 }, { k: "placa-terreno", x: 27, z: 34 }, ...ARVORES_T.map(([x, z, n]): Obra => ({ k: "arvore-terreno", x, z, n })), { k: "mato-terreno", x: 24, z: 24 }];
  return { sub: "Aqui é seu", levels: [1, 50], open: P.open, up: CHEGA_T, down: CASA.porta, trilhos: [], degraus: [], ceu: [[0, 0, 47, 47]], vao: [[0, 0, 47, 47]], obras, notas: [], props: [], zones: [] } as unknown as AndarMina;
}
function dentro(): AndarMina {
  const P = new Planta().sala(17, 16, 30, 25);
  fecha(P, [[18, 16], [19, 16], [17, 16], [28, 16], [29, 16], [30, 16], [30, 20], [30, 21], [30, 22], ...quadro(17, 21, 18, 23), ...quadro(23, 20, 24, 20), [30, 25], [17, 25], [22, 16], [25, 16]]);
  const obras: Obra[] = [{ k: "porta-casa", x: 23, z: 25 }, { k: "janela-casa", x: 23.5, z: 16 }, { k: "janela-casa", x: 20.5, z: 16, n: 1 }, { k: "janela-casa", x: 26.5, z: 16, n: 1 }, { k: "viga-casa", x: 23.5, z: 20 }];
  return { sub: "A sua casa", levels: [1, 50], open: P.open, up: [23, 25], down: null, trilhos: [], degraus: [], obras, notas: [], props: [], zones: [] } as unknown as AndarMina;
}
export const TERRENO_ANDARES = [quintal, dentro];

// ------------------------------------------------------------------ o que se planta: uma colheita por faixa do ofício, e as ervas de cada faixa
export interface Cultura { id: string; nome: string; tier: Grau; nivel: number; horas: number; ouro: number; da: string; erva?: boolean; arvore?: { volta: number; vezes: number } } // `arvore`: depois da primeira colheita dá de novo a cada `volta` horas, `vezes` ao todo
const C = (id: string, nome: string, tier: Grau, nivel: number, horas: number, ouro: number): Cultura => ({ id, nome, tier, nivel, horas, ouro, da: `${id}-${tier}` });
const E = (nome: string, tier: Grau, nivel: number, horas: number, ouro: number): Cultura => ({ id: `erva-${tier}`, nome: `Canteiro de ${nome}`, tier, nivel, horas, ouro, da: `folha-${tier}`, erva: true });
export const CULTURAS: Cultura[] = [
  C("trigo", "Trigo", "cru", 1, 2, 4), C("milho", "Milho", "baixo", 10, 4, 12), C("batata", "Batata", "medio", 20, 6, 30), C("cenoura", "Cenoura", "frio", 30, 8, 60), C("repolho", "Repolho", "alto", 40, 12, 110), C("abobora", "Abóbora", "topo", 50, 16, 180),
  E("Erva-mansa", "cru", 3, 3, 6), E("Erva-do-trigal", "baixo", 13, 5, 16), E("Folha-do-breu", "medio", 23, 7, 38), E("Folha-funda", "frio", 33, 9, 75), E("Folha-de-geada", "alto", 43, 13, 135), E("Folha-estrela", "topo", 53, 16, 210),
];
CULTURAS.push(
  C("cebola", "Cebola", "cru", 5, 3, 6), C("tomate", "Tomate", "baixo", 15, 5, 15), C("feijao", "Feijão", "medio", 25, 7, 36), C("pimenta", "Pimenta", "frio", 35, 9, 70), C("uva", "Uva", "alto", 45, 13, 130), C("melancia", "Melancia", "topo", 55, 16, 200),
  { ...C("pomo", "Macieira", "baixo", 18, 12, 80), arvore: { volta: 8, vezes: 5 } }, { ...C("laranja", "Laranjeira", "frio", 38, 16, 400), arvore: { volta: 10, vezes: 5 } },
);
export const CULTURA: Record<string, Cultura> = Object.fromEntries(CULTURAS.map((c) => [c.id, c]));
export const COLHE = { base: 4, porRega: 2 }; // sem regar saem 4; com as duas regas, 8

// ------------------------------------------------------------------ o que se constrói. Nada disto dá força em luta
export type ObraT = "covas" | "casa" | "poco" | "moinho" | "bancada" | "flores" | "lampioes" | "espantalho";
export interface PassoT { nome: string; faz: string; ouro: number; custa: [string, number][]; casa?: number }
export const MELHORA: Record<ObraT, PassoT[]> = {
  covas: [
    { nome: "Mais duas covas", faz: "De 4 pra 6 covas.", ouro: 300, custa: [["lenha-cru", 20], ["raiz-cru", 10]] },
    { nome: "Mais três covas", faz: "De 6 pra 9 covas.", ouro: 2500, custa: [["haste-baixo", 6], ["raiz-baixo", 20]], casa: 2 },
    { nome: "As últimas três covas", faz: "De 9 pra 12 covas.", ouro: 12000, custa: [["haste-medio", 8], ["raiz-medio", 25]], casa: 3 },
  ],
  casa: [
    { nome: "Casa de família", faz: "Maior por fora, mobiliada por dentro. Abre mais covas.", ouro: 3000, custa: [["haste-baixo", 12], ["lingote-baixo", 6], ["tecido-cru", 4]] },
    { nome: "Casarão", faz: "Dois andares por fora, lareira e estante por dentro. Abre as últimas covas.", ouro: 15000, custa: [["haste-medio", 16], ["lingote-medio", 10], ["tecido-medio", 6]] },
  ],
  poco: [{ nome: "Poço", faz: "Rega todas as covas de uma vez.", ouro: 500, custa: [["minerio-cru", 20], ["haste-cru", 4]] }],
  moinho: [{ nome: "Moinho", faz: "Trigo vira farinha, e farinha abre pão, empadão e massa na cozinha.", ouro: 800, custa: [["madeira-cru", 30], ["haste-cru", 8], ["lingote-cru", 4]] }],
  bancada: [{ nome: "Mesa de trabalho", faz: "Costurar e fazer poções sem sair de casa.", ouro: 600, custa: [["madeira-cru", 20], ["haste-cru", 4]] }],
  flores: [{ nome: "Canteiros de flores", faz: "Enfeite: flores ao pé da cerca e da casa.", ouro: 400, custa: [["flor-cru", 15]] }],
  lampioes: [{ nome: "Lampiões", faz: "Enfeite: luz no caminho e na porta.", ouro: 700, custa: [["lingote-cru", 6]] }],
  espantalho: [{ nome: "Espantalho", faz: "Enfeite: cuida das covas, com o seu chapéu velho.", ouro: 250, custa: [["lenha-cru", 10], ["folha-cru", 15]] }],
};
export const OBRAS_T = Object.keys(MELHORA) as ObraT[];

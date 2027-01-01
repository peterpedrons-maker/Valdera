import type { ClassId } from "../types";

// APARÊNCIA do personagem: o que se escolhe ao criar (VISUAL.md, "Aparência"). Aqui ficam só as escolhas; quem transforma isso em corpo e rosto é
// src/game/aparencia.ts. Vai no personagem salvo e, no online, viaja pra quem está por perto: por isso é pequena, e `aparenciaVale` confere tudo.
export type Cabelo = "short" | "swept" | "medio" | "longo" | "rabo" | "braid" | "trancas" | "coque" | "cacheado" | "wild" | "moicano" | "calvo" | "none" | "chanel" | "militar" | "lateral" | "meiopreso" | "nago" | "dreads" | "ondulado" | "espetado" | "franjao" | "coroa";
export type Barba = "none" | "short" | "cavanhaque" | "big" | "long" | "rala" | "bigode" | "costeletas" | "ancora" | "larga" | "trancada";
export type Marca = "nenhuma" | "cicatriz" | "sardas" | "pintura" | "rugas";
export interface Aparencia { fem: boolean; rosto: number; pele: number; olhos: number; cabelo: Cabelo; cor: number; barba: Barba; marca: Marca }

export const ROSTOS = ["Comum", "Fino", "Largo", "Marcado"];
export const PELES = ["#f8d8c0", "#f4c4a0", "#eab48e", "#e2a47c", "#cf9468", "#b87e54", "#9a6240", "#7c4a30", "#5c3524", "#43261a"];
export const OLHOS: [nome: string, cor: string][] = [["Azuis", "#3f7fb8"], ["Verdes", "#4a8a48"], ["Mel", "#b0782a"], ["Castanhos", "#6a4426"], ["Cinzentos", "#7a8a96"], ["Verde-água", "#4f9f9a"], ["Violeta", "#7a56b0"], ["Pretos", "#2e2320"]];
// [mecha de baixo, mecha clara de cima]
export const CORES: [nome: string, base: string, luz: string][] = [
  ["Preto", "#2a1c22", "#6a3f4e"], ["Castanho-escuro", "#4a2f20", "#7a5236"], ["Castanho", "#6b4229", "#a87446"], ["Mel", "#8f6034", "#d09a5a"], ["Loiro", "#c08a42", "#f0d08a"], ["Loiro claro", "#cdb078", "#f8ecc4"],
  ["Ruivo", "#c8642c", "#f4a85c"], ["Vermelho", "#a8431f", "#e8803a"], ["Grisalho", "#4a4246", "#8a8288"], ["Branco", "#d4d6e2", "#ffffff"], ["Azul-noite", "#2c3c6a", "#6a8ad0"], ["Vinho", "#6a2038", "#c05a78"],
];
export const CABELOS: [Cabelo, string][] = [["short", "Curto"], ["swept", "Topete"], ["medio", "Médio"], ["longo", "Comprido"], ["rabo", "Rabo de cavalo"], ["braid", "Trança"], ["trancas", "Duas tranças"], ["coque", "Coque"], ["cacheado", "Cacheado"], ["wild", "Juba"], ["moicano", "Moicano"], ["espetado", "Espetado"], ["franjao", "Franjão"], ["chanel", "Chanel"], ["ondulado", "Ondulado"], ["meiopreso", "Meio preso"], ["coroa", "Trança em coroa"], ["nago", "Tranças nagô"], ["dreads", "Dreads"], ["lateral", "Lado raspado"], ["militar", "Baixinho"], ["calvo", "Calvo no alto"], ["none", "Careca"]];
export const BARBAS: [Barba, string][] = [["none", "Sem barba"], ["short", "Curta"], ["cavanhaque", "Cavanhaque"], ["big", "Cheia"], ["long", "Comprida"], ["rala", "Por fazer"], ["bigode", "Bigode"], ["costeletas", "Costeletas"], ["ancora", "Âncora"], ["larga", "De lenhador"], ["trancada", "Com tranças"]];
export const MARCAS: [Marca, string][] = [["nenhuma", "Nenhuma"], ["cicatriz", "Cicatriz"], ["sardas", "Sardas"], ["pintura", "Pintura de guerra"], ["rugas", "Marcas da idade"]];

const p = (fem: boolean, pele: number, olhos: number, cabelo: Cabelo, cor: number, barba: Barba, rosto = 0, marca: Marca = "nenhuma"): Aparencia => ({ fem, rosto, pele, olhos, cabelo, cor, barba, marca });
// a cara de cada classe nos dois jeitos: é por onde a escolha começa
export const PADRAO: Record<ClassId, [homem: Aparencia, mulher: Aparencia]> = {
  guerreiro: [p(false, 2, 3, "swept", 2, "short"), p(true, 2, 1, "rabo", 2, "none")], paladino: [p(false, 2, 0, "medio", 4, "none"), p(true, 1, 0, "coque", 4, "none")],
  cacador: [p(false, 3, 1, "medio", 2, "short", 1), p(true, 1, 1, "braid", 6, "none")], barbaro: [p(false, 3, 2, "wild", 7, "big", 2), p(true, 3, 2, "trancas", 7, "none", 0, "pintura")],
  mago: [p(false, 1, 0, "calvo", 9, "long", 3), p(true, 1, 6, "longo", 9, "none", 1)], clerigo: [p(false, 7, 3, "short", 8, "short"), p(true, 7, 3, "cacheado", 0, "none")],
  bardo: [p(false, 4, 3, "medio", 0, "cavanhaque", 1), p(true, 5, 2, "cacheado", 1, "none")], ladino: [p(false, 2, 4, "short", 5, "none", 1, "cicatriz"), p(true, 1, 4, "short", 0, "none", 1)],
};
const tem = <T,>(l: [T, ...unknown[]][], v: unknown) => l.some((q) => q[0] === v), indice = (v: unknown, n: number) => Number.isInteger(v) && (v as number) >= 0 && (v as number) < n;
export function aparenciaVale(a: unknown): a is Aparencia {
  if (typeof a !== "object" || !a) return false;
  const q = a as Record<string, unknown>;
  return typeof q.fem === "boolean" && indice(q.rosto, ROSTOS.length) && indice(q.pele, PELES.length) && indice(q.olhos, OLHOS.length) && indice(q.cor, CORES.length) && tem(CABELOS, q.cabelo) && tem(BARBAS, q.barba) && tem(MARCAS, q.marca) && !(q.fem && q.barba !== "none");
}
export function sorteia(r: () => number = Math.random): Aparencia {
  const n = (k: number) => Math.floor(r() * k), fem = r() < 0.5, m = r();
  return { fem, rosto: n(ROSTOS.length), pele: n(PELES.length), olhos: n(OLHOS.length), cabelo: CABELOS[n(fem ? CABELOS.length - 2 : CABELOS.length)][0], cor: n(CORES.length), barba: fem ? "none" : BARBAS[n(BARBAS.length)][0], marca: m < 0.6 ? "nenhuma" : MARCAS[1 + n(MARCAS.length - 1)][0] };
}
// o nome da classe acompanha quem joga. Sem aparência escolhida, vale o da classe
const NOMES: Record<ClassId, [string, string]> = { guerreiro: ["Guerreiro", "Guerreira"], paladino: ["Paladino", "Paladina"], cacador: ["Arqueiro", "Arqueira"], barbaro: ["Bárbaro", "Bárbara"], mago: ["Mago", "Maga"], clerigo: ["Clérigo", "Clériga"], bardo: ["Bardo", "Barda"], ladino: ["Ladino", "Ladina"] };
export const nomeClasse = (cls: ClassId, a?: Aparencia | null) => NOMES[cls][(a ? a.fem : cls === "cacador") ? 1 : 0];

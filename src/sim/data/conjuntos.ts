import type { StatKey, Stats } from "../types";
import { LINHAS } from "./fabrico";

// Conjuntos de roupa (MUNDO.md, seção 3): seis peças; o bônus aparece com 2, 3, 4 e 5 vestidas e vai somando.
// O valor é fixo e cresce com o nível do conjunto: o mesmo estilo volta mais forte mais adiante.

export type Estilo = "forca" | "resistencia" | "critico" | "velocidade";
export const ESTILO_NOME: Record<Estilo, string> = { forca: "Força", resistencia: "Resistência", critico: "Crítico", velocidade: "Velocidade" };
export interface Conjunto { id: string; nome: string; de: string; nivel: number; estilo?: Estilo; fixo?: [number, StatKey, number][]; onde: string; feito?: boolean }
export const CONJUNTOS: Conjunto[] = [
  { id: "viajante", nome: "Viajante", de: "do Viajante", nivel: 1, fixo: [[2, "hpMax", 8], [3, "def", 3], [4, "acc", 2], [5, "hpMax", 15]], onde: "a roupa do começo" },
  { id: "lenhador", nome: "Lenhador", de: "do Lenhador", nivel: 12, estilo: "resistencia", onde: "Gruta do Urso-Rei e Estrada Velha" },
  { id: "batedor", nome: "Batedor", de: "do Batedor", nivel: 15, estilo: "critico", onde: "Mina do Corvo" },
  { id: "milicia", nome: "Milícia", de: "da Milícia", nivel: 18, estilo: "forca", onde: "Celeiro Abandonado" },
  { id: "caminhante", nome: "Caminhante", de: "do Caminhante", nivel: 22, estilo: "velocidade", onde: "Cripta da Vila Velha" },
  { id: "carcereiro", nome: "Carcereiro", de: "do Carcereiro", nivel: 25, estilo: "resistencia", onde: "Esconderijo dos Bandidos" },
  { id: "forasteiro", nome: "Forasteiro", de: "do Forasteiro", nivel: 28, estilo: "forca", onde: "Fortim Abandonado" },
  { id: "vigia", nome: "Vigia", de: "do Vigia", nivel: 32, estilo: "resistencia", onde: "Serraria Velha" },
  { id: "cacada", nome: "Caçada", de: "da Caçada", nivel: 35, estilo: "critico", onde: "Casulos do Breu" },
  { id: "desertor", nome: "Desertor", de: "do Desertor", nivel: 38, estilo: "forca", onde: "Castelo dos Desertores" },
  { id: "saqueador", nome: "Saqueador", de: "do Saqueador", nivel: 45, estilo: "forca", onde: "Forte dos Saqueadores" },
  { id: "alcateia", nome: "Alcateia", de: "da Alcateia", nivel: 48, estilo: "velocidade", onde: "fundo do Forte dos Saqueadores" },
  // feitos à mão (data/fabrico.ts): o bônus é 60% do de um conjunto de masmorra do mesmo nível
  ...LINHAS.map((l, i): Conjunto => ({ id: l.id, nome: ["Aprendiz", "Oficial", "Mestre", "Obra-Prima", "Grão-Mestre"][i], de: l.de, nivel: l.nivel, estilo: (["resistencia", "forca", "velocidade", "critico", "forca"] as const)[i], onde: "feito à mão, em Tresvias", feito: true })),
];
const FEITO = 0.6;
export const CONJUNTO: Record<string, Conjunto> = Object.fromEntries(CONJUNTOS.map((c) => [c.id, c]));

type Passo = [number, StatKey, (L: number) => number];
const ESTILO: Record<Estilo, Passo[]> = {
  forca: [[2, "atk", (L) => 0.3 * L], [3, "acc", (L) => 0.22 * L], [4, "hpMax", (L) => 1.6 * L], [5, "atk", (L) => 0.595 * L + 0.6]],
  resistencia: [[2, "hpMax", (L) => 1.6 * L], [3, "def", (L) => 0.9 * L], [4, "mres", (L) => 1 + 0.12 * L], [5, "hpMax", (L) => 3.2 * L]],
  critico: [[2, "critRate", (L) => 1 + 0.02 * L], [3, "critDmg", (L) => 0.85 + 0.1025 * L], [4, "atk", (L) => 0.3 * L], [5, "critDmg", (L) => 1.7 + 0.205 * L]],
  velocidade: [[2, "eva", (L) => 0.22 * L], [3, "atkSpd", (L) => 1 + 0.02 * L], [4, "acc", (L) => 0.22 * L], [5, "eva", (L) => 0.36 * L], [5, "atk", (L) => 0.3 * L]],
};
const MEIO = new Set<StatKey>(["critRate", "critDmg", "atkSpd", "mres"]); // estes andam de meio em meio ponto
// os quatro degraus do conjunto: com quantas peças, qual atributo e quanto. No Mago, ataque é ataque mágico.
export function degraus(id: string, magico = false): [number, StatKey, number][] {
  const c = CONJUNTO[id], l: [number, StatKey, number][] = c.fixo ?? ESTILO[c.estilo!].map(([n, k, f]) => { const v = f(c.nivel) * (c.feito ? FEITO : 1); return [n, k, MEIO.has(k) ? Math.max(0.5, Math.round(v * 2) / 2) : Math.max(1, Math.round(v))]; });
  return magico ? l.map(([n, k, v]) => [n, k === "atk" ? "matk" : k, v]) : l;
}
export function bonus(id: string, n: number, magico = false): Partial<Stats> {
  const o: Partial<Stats> = {};
  for (const [q, k, v] of degraus(id, magico)) if (n >= q) o[k] = (o[k] ?? 0) + v;
  return o;
}

// ---- o que mais cai de cada inimigo, pelo NÍVEL dele: cada ponto de caça tem o seu, e o conjunto vai trocando conforme se avança, mesmo dentro do mesmo mapa.
// Masmorra tem o dela (`tesouro` do monstro). "" = o equipamento liso daquela faixa (bronze, couro batido, linho…), que ainda não é conjunto
const POR_NIVEL: [ate: number, id: string][] = [[6, "viajante"], [10, ""], [13, "lenhador"], [16, "batedor"], [19, "milicia"], [22, "caminhante"], [25, "carcereiro"], [29, "forasteiro"], [33, "vigia"], [36, "cacada"], [41, "desertor"], [46, "saqueador"], [99, "alcateia"]];
export const conjuntoDe = (nivel: number): string => POR_NIVEL.find(([ate]) => nivel <= ate)![1];
export const LISO = 10; // o nível do equipamento liso do trecho sem conjunto
// de que inimigos ele mais cai, e em que masmorra
export const ondeCai = (id: string): string => { const i = POR_NIVEL.findIndex(([, q]) => q === id); if (i < 0) return CONJUNTO[id].onde; const de = i ? POR_NIVEL[i - 1][0] + 1 : 1, ate = POR_NIVEL[i][0]; return `inimigos do nível ${de}${ate > 60 ? " em diante" : ` ao ${ate}`}${id === "viajante" ? "" : `. Masmorra: ${CONJUNTO[id].onde.split(" e ")[0]}`}`; };

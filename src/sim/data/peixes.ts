import type { Grau } from "../types";

// PEIXES (PLANO-OFICIOS.md, "Pesca"): 24 espécies em seis faixas, três comuns e uma rara em cada, e seis lendários, um por faixa. As três comuns valem igual na cozinha
// (coleta.ts, escada): ninguém fica com peixe parado por ter pescado "o errado". A rara é dos pratos de rei. O álbum guarda o maior que a pessoa já tirou de cada um.
export const FAMILIA_P = ["peixe", "peixeb", "peixec", "peixer"] as const;
export const COMUNS_P = ["peixe", "peixeb", "peixec"] as const;
const G: Grau[] = ["cru", "baixo", "medio", "frio", "alto", "topo"];
// quanto mede, em centímetros: [comum, outro, outro, raro], de ponta a ponta do normal
const CM: [number, number][][] = [
  [[6, 14], [4, 9], [12, 28], [10, 18]], [[8, 16], [22, 48], [14, 30], [34, 62]], [[45, 90], [20, 42], [30, 60], [70, 118]],
  [[70, 130], [40, 82], [35, 65], [58, 96]], [[130, 230], [55, 100], [75, 125], [170, 275]], [[90, 155], [140, 260], [60, 130], [120, 188]],
];
export const LENDAS_P: { id: string; nome: string; tier: Grau; cm: [number, number]; fala: string }[] = [
  { id: "lenda-cru", nome: "Dona Piaba", tier: "cru", cm: [44, 52], fala: "Ninguém acredita no tamanho. Ela também não." },
  { id: "lenda-baixo", nome: "Dente-de-Prego", tier: "baixo", cm: [88, 104], fala: "Tem três anzóis na boca. Nenhum é seu." },
  { id: "lenda-medio", nome: "Sol do Lago", tier: "medio", cm: [150, 172], fala: "Quando salta, o lago inteiro clareia." },
  { id: "lenda-frio", nome: "Bigode de Ferro", tier: "frio", cm: [210, 238], fala: "Já arrastou um bote, com o pescador dentro." },
  { id: "lenda-alto", nome: "A Velha do Poço", tier: "alto", cm: [330, 372], fala: "Era grande quando a avó da Amália era moça." },
  { id: "lenda-topo", nome: "O Sem-Fundo", tier: "topo", cm: [410, 468], fala: "A linha acabou antes dele." },
];
export const CHANCE_LENDA = 0.004; // por peixada: umas 250 pra ver um
export const ehPeixe = (id: string) => (FAMILIA_P as readonly string[]).includes(id.slice(0, id.lastIndexOf("-")));
export const lendaDe = (id: string) => LENDAS_P.find((l) => l.id === id);
export const ESPECIES: string[] = [...G.flatMap((g) => FAMILIA_P.map((f) => `${f}-${g}`)), ...LENDAS_P.map((l) => l.id)];
// quase sempre no meio do normal; de vez em quando, um grandão
export function medida(id: string, dado: () => number): number {
  const l = lendaDe(id), i = id.lastIndexOf("-"), [a, b] = l ? l.cm : CM[G.indexOf(id.slice(i + 1) as Grau)][(FAMILIA_P as readonly string[]).indexOf(id.slice(0, i))], k = (dado() + dado()) / 2, mais = dado() < 0.05 ? 1 + dado() * 0.22 : 1;
  return Math.round((a + (b - a) * k) * mais);
}

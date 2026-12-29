// Onde cada mapa ao ar livre mora na malha: todos enfileirados em z, com o meio de um a 1200 m do meio do vizinho (cabe mapa de até
// 1100 m de lado). As cavernas ficam pra lá de x = 1000. Endereço de mapa só se escreve aqui.
export const FAIXA = 1200;
export const MEIO = { vale: 0, estrada: -FAIXA, morro: -2 * FAIXA, baixada: -3 * FAIXA, breu: -4 * FAIXA, brejo: -5 * FAIXA, altamonte: -6 * FAIXA, ferrovale: -7 * FAIXA, floresta: -8 * FAIXA, salinas: -9 * FAIXA, passo: -10 * FAIXA, garganta: -11 * FAIXA };
export const ORDEM = ["vale", "estrada", "morro", "baixada", "breu", "brejo", "altamonte", "ferrovale", "floresta", "salinas", "passo", "garganta"] as const;
export const faixaDe = (z: number) => Math.max(0, Math.min(ORDEM.length - 1, Math.round(-z / FAIXA)));
export const CAVERNA_X = 1000;

import { Planta, type AndarMina, type Obra } from "./mina";

// O PÁTIO (arena de PvP, ARENA-PVP.md): chão de areia, muro em volta, arquibancada de pedra e quatro colunas pra quebrar a visão. Não tem bicho nem porta:
// só se entra pela fila, e cada luta tem a sua cópia.
export const PATIO = "Pátio das Armas";
const COL: [number, number][] = [[18, 20], [30, 20], [18, 28], [30, 28]];
function patio(): AndarMina {
  const P = new Planta().sala(12, 15, 36, 33).sala(14, 14, 34, 14).sala(14, 34, 34, 34); // cantos chanfrados: ninguém se espreme num canto
  for (const [x, z] of [[12, 15], [36, 15], [12, 33], [36, 33]]) P.open[z * 48 + x] = 0;
  for (const [x, z] of COL) P.open[z * 48 + x] = 2;
  const obras: Obra[] = [
    { k: "areia-patio", x: 24, z: 24 }, { k: "portao-patio", x: 24, z: 14 }, ...COL.map(([x, z], i): Obra => ({ k: "coluna-patio", x, z, n: i })),
    ...[15, 19.5, 28.5, 33].map((x, i): Obra => ({ k: "bandeira-patio", x, z: 14, n: i })), ...[13, 17, 21, 27, 31, 35].map((x): Obra => ({ k: "tocha-patio", x, z: x === 13 || x === 35 ? 15 : 14 })),
    { k: "arquibancada", x: 24, z: 10.6 }, { k: "armas-patio", x: 13.1, z: 16.2 }, { k: "armas-patio", x: 34.9, z: 16.2, n: 1 },
  ];
  return { sub: "Aqui vale quem está na frente", levels: [10, 50], open: P.open, up: [24, 32], down: null, trilhos: [], degraus: [], ceu: [[11, 13, 37, 35]], obras, notas: [], props: [], zones: [] } as unknown as AndarMina;
}
export const PATIO_ANDARES = [patio];
// onde cada um nasce, em quadrados do tabuleiro: o time 0 no sul, o 1 no norte
export const PATIO_PONTAS: [number, number][][] = [[[23, 32], [26, 32]], [[25, 16], [22, 16]]];

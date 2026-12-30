// MASMORRAS DE GRUPO (MASMORRAS-GRUPO.md). Não têm porta no mapa: chega-se pela fila própria, por portal, e cada grupo tem a sua cópia.
// `nome` é o de FLOORS (caves.ts). Só entra na lista o que já tem andar feito: enquanto não houver nenhum, a janela nem aparece.
export interface Especial { id: string; nome: string; nv: number; frase: string }
export const ESPECIAIS: Especial[] = [];
export const especial = (id: string) => ESPECIAIS.find((q) => q.id === id) ?? null;

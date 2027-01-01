import type { ClassId } from "../types";

// FANTASIAS: roupa de mostrar. Quem veste uma aparece com ela, e o equipamento de verdade continua valendo por baixo, escondido. Não dá atributo nenhum, não ocupa a mochila e é
// do personagem pra sempre. As peças moram em src/game (trajes-natal.ts, armas-natal.ts); aqui ficam o nome, o texto e até quando o presente é entregue
export interface Fantasia { id: string; nome: string; txt: string; presente?: [de: number, ate: number]; por: Record<ClassId, string> }
export const FANTASIAS: Fantasia[] = [
  {
    id: "natal", nome: "Natal", txt: "Presente de fim de ano de 2026. Uma roupa e uma arma diferentes pra cada classe.",
    presente: [Date.UTC(2026, 11, 20, 3), Date.UTC(2027, 1, 1, 3)], // até 31 de janeiro, no horário de Brasília
    por: { guerreiro: "Guarda do Trenó", paladino: "Bom Velhinho", cacador: "Duende da Oficina", barbaro: "Rena Brava", mago: "Mago de Natal", clerigo: "Estrela da Árvore", bardo: "Quebra-Nozes", ladino: "Biscoito de Gengibre" },
  },
];
export const fantasiaDe = (id: unknown) => FANTASIAS.find((f) => f.id === id) ?? null;
// o presente que ainda está sendo entregue e este personagem não pegou
export const presenteDe = (d: { fants?: string[] }, agora = Date.now()) => FANTASIAS.find((f) => f.presente && agora >= f.presente[0] && agora < f.presente[1] && !d.fants?.includes(f.id)) ?? null;

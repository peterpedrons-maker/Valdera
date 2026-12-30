import type { Grau, Stats } from "../types";

// EQUIPAMENTO FEITO À MÃO e ARMAS LENDÁRIAS (OFICIOS.md, "Fabricar equipamento").
// Feito à mão: melhor que o comum da faixa e abaixo do que cai em masmorra. Vem com encaixe garantido, que é onde entram as runas.
// Lendária: cai só de um chefe de covil, quase nunca, e cai adormecida. Quem desperta é a oficina, em cinco passos.
// Este arquivo só guarda números: não importa itens nem ofícios, pra poder ser lido pelos dois.

export interface Linha { id: string; de: string; nivel: number; variante: number; tier: Grau; oficio: number; k: number }
// `oficio`: nível de ofício pra roupa (arma pede 3 a mais); `k`: quanto material a mais que a primeira
export const LINHAS: Linha[] = [
  { id: "aprendiz", de: "de Aprendiz", nivel: 10, variante: 41, tier: "cru", oficio: 5, k: 1 },
  { id: "oficial", de: "de Oficial", nivel: 20, variante: 42, tier: "baixo", oficio: 14, k: 1.5 },
  { id: "mestre", de: "de Mestre", nivel: 30, variante: 43, tier: "medio", oficio: 24, k: 2 },
  { id: "obraprima", de: "Obra-Prima", nivel: 40, variante: 44, tier: "frio", oficio: 34, k: 2.6 },
  { id: "graomestre", de: "de Grão-Mestre", nivel: 50, variante: 44, tier: "topo", oficio: 52, k: 3.2 }, // por enquanto com o desenho da Obra-Prima
];
export const LINHA: Record<string, Linha> = Object.fromEntries(LINHAS.map((l) => [l.id, l]));

// ------------------------------------------------------------------ lendárias
export interface Lenda {
  id: string; // chave no id do item: montante-turno
  de: string;
  nome: string; // como o povo chama
  chefe: string; // id do monstro que derruba
  onde: string;
  nivel: number;
  variante: number;
  luz: string; // brilho depois de desperta
  plus: (L: number) => Partial<Stats>;
  escudo: (L: number) => Partial<Stats>;
  poder: string; // o que faz quando desperta por inteiro
  boato: string;
}
export const LENDAS: Lenda[] = [
  { id: "turno", de: "do Último Turno", nome: "O Último Turno", chefe: "capataz", onde: "O Capataz, no Morro dos Ogros", nivel: 26, variante: 45, luz: "#ff9a3a", plus: () => ({ pen: 3 }), escudo: (L) => ({ hpMax: 4 * L }), poder: "A cada cinco golpes automáticos, o quinto bate duas vezes.", boato: "O sino da pedreira tocou o fim do turno uma vez só. O Capataz mandou derreter o sino." },
  { id: "calada", de: "da Mata Calada", nome: "A Mata Calada", chefe: "uivo", onde: "O Uivo, na Mata do Breu", nivel: 33, variante: 46, luz: "#7fd8ff", plus: () => ({ critRate: 2 }), escudo: (L) => ({ eva: 0.4 * L }), poder: "Cada inimigo que cai devolve 6% da sua vida e da sua mana.", boato: "Quando ele uiva, a mata inteira se cala. Alguém forjou uma arma nesse silêncio." },
  { id: "trono", de: "do Trono Vazio", nome: "O Trono Vazio", chefe: "conde", onde: "O Conde sem Terra, em Altamonte", nivel: 38, variante: 47, luz: "#ff6ab0", plus: () => ({ critDmg: 10 }), escudo: () => ({ block: 2.5 }), poder: "Inimigo com menos de 30% da vida leva 18% a mais de dano.", boato: "O Conde vendeu o castelo, as terras e o nome. A arma do trono ele não vendeu." },
];
export const LENDA: Record<string, Lenda> = Object.fromEntries(LENDAS.map((l) => [l.id, l]));
export const CHANCE_LENDA = 0.005; // uma em duzentas mortes do chefe

// Despertar: cada passo aumenta a base; o 3º abre um encaixe e o 5º solta o poder. Nunca falha: o preço é o trabalho.
export const DESPERTAR_MAX = 5;
export const DESPERTAR_BASE = 0.06; // da base, por passo
export interface Passo { ouro: number; custa: [string, number][]; abre: string }
export const DESPERTAR: Passo[] = [
  { ouro: 2500, abre: "", custa: [["lingote-medio", 10], ["haste-medio", 6], ["reliquia-medio", 1]] },
  { ouro: 5000, abre: "", custa: [["lingote-medio", 14], ["curtido-medio", 12], ["cristal-raro-medio", 2], ["reliquia-medio", 2]] },
  { ouro: 9000, abre: "Abre um encaixe", custa: [["haste-medio", 14], ["tecido-medio", 12], ["cerne-medio", 3], ["reliquia-medio", 3]] },
  { ouro: 15000, abre: "", custa: [["lingote-medio", 24], ["curtido-medio", 18], ["tendao-raro-medio", 4], ["flor-rara-medio", 4], ["essencia-pura-medio", 1]] },
  { ouro: 25000, abre: "Solta o poder", custa: [["lingote-medio", 34], ["haste-medio", 20], ["cristal-raro-medio", 5], ["perola-medio", 3], ["reliquia-medio", 5], ["essencia-pura-medio", 3]] },
];

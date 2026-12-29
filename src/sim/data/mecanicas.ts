import type { ClassId } from "../types";

// A MECÂNICA de cada classe (REGRAS.md, "A mecânica de cada classe"). Regra da casa: ela se alimenta só do que sempre acontece, acertar o
// inimigo, desde o nível 1 e com qualquer equipamento. Nada de depender de aparar, bloquear ou estar com pouca vida.
export type Elemento = "fogo" | "gelo" | "raio" | "arcano";
export type Reacao = "vapor" | "estouro" | "conducao" | "ruptura";
export type Aviso = "impeto" | "juramento" | "mira" | "graca" | "bencao" | Reacao;
export interface Mecanica {
  nome: string;
  desc: string;
  max: number;
  cor: string;
}
export const MECANICAS: Record<ClassId, Mecanica> = {
  guerreiro: { nome: "Ímpeto", max: 100, cor: "#ff9a3a", desc: "Cada inimigo que você acerta enche a barra; acertar vários enche mais depressa. Cheia, a próxima habilidade de dano sai 50% mais forte e a onda dela pega todos em volta." },
  paladino: { nome: "Juramento", max: 5, cor: "#ffe08a", desc: "A cada 5 golpes automáticos que acertam, o quinto sai com luz: dano sagrado a mais e um pouquinho de vida de volta." },
  cacador: { nome: "Mira", max: 5, cor: "#c8f06a", desc: "Cada disparo que acerta o mesmo alvo firma a mira. Com 5, a próxima habilidade de tiro é crítico certo. Trocar de alvo desfaz a mira; se ele cai, ela passa pro próximo." },
  barbaro: { nome: "Sangue", max: 100, cor: "#ff3a2a", desc: "Bater e apanhar esquentam o sangue. Quanto mais quente, mais rápido você ataca, até 25%. Não se gasta: só esfria quando a luta para." },
  mago: { nome: "Elementos", max: 1, cor: "#c8a0ff", desc: "Cada magia deixa a marca do elemento dela no alvo. Acertar com outro elemento causa uma reação: fogo e gelo, Vapor; fogo e raio, Estouro; gelo e raio, Condução; arcano com qualquer um, Ruptura." },
  clerigo: { nome: "Graça", max: 5, cor: "#fff0b0", desc: "Cada golpe seu que acerta acende uma vela, até 5. A próxima cura apaga todas e cura 10% a mais por vela; e a luz delas passa pro golpe: a próxima habilidade de dano sai 14% mais forte por vela apagada." },
  bardo: { nome: "Canções", max: 0, cor: "#ffb0d8", desc: "Uma canção de cada vez, que não acaba. A que sai ainda ecoa por 5 segundos: quem troca na hora certa soma as duas." },
  ladino: { nome: "Brechas", max: 5, cor: "#ff5a4a", desc: "Cada golpe que acerta abre uma brecha no alvo, até 5. O golpe final gasta todas, e o dano é por brecha." },
};

export const IMPETO = { auto: 10, skill: 9, forte: 1.5, onda: 0.4, raio: 2 };
export const JURAMENTO = { golpes: 5, power: 0.8, cura: 0.012 }; // cura: parte da vida máxima
export const SANGUE = { bate: 7, apanha: 6, vel: 0.25, espera: 4, esfria: 14 };
export const GRACA = { cura: 0.1, dano: 0.14 }; // por vela

export const ELEMENTO: Record<string, Elemento> = {
  dardo: "fogo", bola: "fogo", meteoro: "fogo", cinzas: "fogo",
  nova: "gelo", estaca: "gelo", geada: "gelo",
  raios: "raio", "tempestade-raios": "raio",
  orbe: "arcano", prisao: "arcano",
};
export const COR_ELEMENTO: Record<Elemento, string> = { fogo: "#ff7a2a", gelo: "#9fe0ff", raio: "#ffe86a", arcano: "#c070ff" };
export const NOME_ELEMENTO: Record<Elemento, string> = { fogo: "Fogo", gelo: "Gelo", raio: "Raio", arcano: "Arcano" };
// desenho de cada elemento, o mesmo em cima do bicho e no quadro do alvo (caixa de 24)
export const DESENHO: Record<Elemento, string> = {
  fogo: '<path fill="currentColor" d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-2 1-4 2.5-5 0 2 1 3 2 3 1.5-3-.5-6 1.5-10z"/>',
  gelo: '<path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M12 6 9.5 3.5M12 6l2.5-2.5M12 18l-2.5 2.5M12 18l2.5 2.5"/>',
  raio: '<path fill="currentColor" d="M14 1 5 13.5h5.5L9 23l10-13h-6z"/>',
  arcano: '<path fill="currentColor" d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z"/>',
};
export const MARCA_DURA = 8; // segundos que a marca fica no alvo
export const REAGE_DE_NOVO = 2.5; // segundos até o mesmo alvo poder reagir outra vez
export const REACAO: Record<Reacao, { nome: string; cor: string; power: number }> = {
  vapor: { nome: "Vapor!", cor: "#e8f4ff", power: 0.55 }, // queima todos em volta, e quem respira bate mais fraco
  estouro: { nome: "Estouro!", cor: "#ffb03a", power: 1 }, // tudo num alvo só
  conducao: { nome: "Condução!", cor: "#a8e8ff", power: 0.5 }, // salta pros vizinhos e trava um instante
  ruptura: { nome: "Ruptura!", cor: "#d890ff", power: 0.7 }, // rasga a marca e devolve mana
};
export function reacao(a: Elemento, b: Elemento): Reacao | null {
  if (a === b) return null;
  if (a === "arcano" || b === "arcano") return "ruptura";
  if (a !== "gelo" && b !== "gelo") return "estouro";
  return a === "fogo" || b === "fogo" ? "vapor" : "conducao";
}

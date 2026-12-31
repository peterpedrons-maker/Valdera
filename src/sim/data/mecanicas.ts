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
  guerreiro: { nome: "Ímpeto", max: 100, cor: "#ff9a3a", desc: "O Guerreiro não usa mana. Cada inimigo que você acerta enche a barra, e os golpes fortes gastam dela. Com a barra cheia, a próxima habilidade de dano sai 40% mais forte, e a onda dela pega todos em volta." },
  paladino: { nome: "Juramento", max: 5, cor: "#ffe08a", desc: "A cada 5 golpes automáticos que acertam, o quinto sai com luz: dano sagrado a mais e um pouquinho de vida de volta." },
  cacador: { nome: "Mira", max: 5, cor: "#c8f06a", desc: "Cada ataque ou habilidade que acerta firma a sua mira, em qualquer inimigo. Com 5, o próximo ataque ou habilidade é crítico certo, e mais forte que um crítico comum. Trocar de alvo não desfaz nada." },
  barbaro: { nome: "Fúria", max: 100, cor: "#ff3a2a", desc: "Bater e apanhar aumentam a fúria. Quanto maior, mais rápido você ataca, até 25%. Não se gasta: só baixa quando a luta para." },
  mago: { nome: "Elementos", max: 1, cor: "#c8a0ff", desc: "Cada magia deixa a marca do elemento dela no alvo, e o ataque do cajado deixa a marca arcana. Magia de outro elemento reage com a marca e deixa a dela pra próxima: fogo e gelo, Vapor; fogo e raio, Estouro; gelo e raio, Condução; arcano com qualquer um, Ruptura. Quem sofre uma reação bate mais fraco por 4 segundos." },
  clerigo: { nome: "Graça", max: 5, cor: "#fff0b0", desc: "Cada golpe seu que acerta junta um ponto de Graça, até 5. A próxima cura gasta todos e cura 10% a mais por ponto; e a próxima habilidade de dano depois dela sai 14% mais forte por ponto gasto." },
  bardo: { nome: "Canções", max: 0, cor: "#ffb0d8", desc: "Uma canção de cada vez, que não acaba. A que sai ainda ecoa por 5 segundos: quem troca na hora certa soma as duas." },
  ladino: { nome: "Brechas", max: 5, cor: "#ff5a4a", desc: "Cada golpe que acerta abre uma brecha no alvo, até 5. O golpe final gasta todas, e o dano é por brecha." },
};

// `skill`: o primeiro inimigo que a habilidade acerta; `outro`: cada acerto a mais dela, senão bando devolveria mais do que o golpe gasta. `custo` por habilidade: ataque gasta, e o que defende, provoca, salva ou dura minutos é de graça (dá pra usar com a barra vazia)
export const IMPETO = {
  auto: 12, skill: 9, outro: 1, corte: 4, chega: 15, forte: 1.4, onda: 0.25, raio: 2, some: 5,
  custo: { brutal: 20, giro: 25, rasteira: 10, quebra: 20, "golpe-misericordia": 35, triplo: 25, linha: 25, sangria: 20, redemoinho: 35, sede: 20, ombro: 15, abalo: 25, contra: 15, chamado: 10, investida: 0, grito: 0, "linha-frente": 0, "meia-lua": 20, "abrir-guarda": 10, provocar: 0, folego: 0, fio: 0, pele: 0, muralha: 0 } as Record<string, number>,
};
// SKILLS QUE USAM A MECÂNICA da classe (REGRAS.md, "Habilidades com a cara da classe"). As do Ladino moram nas brechas, em tiles.ts
export const JURA = new Set(["sagrado", "pancada"]); // contam como golpe do Juramento; o Julgamento só completa o que falta
export const NA_FURIA: Record<string, number> = { machadada: 0.3, ceifada: 0.3 }; // quanto sai mais forte com a Fúria cheia (na metade, metade)
export const FOCO_REAGE = 1.25; // Foco Elemental: as reações
export const BOLA_LARGA = 2; // Bola de Fogo em alvo marcado por outro elemento: raio da explosão
export const NOTA: Record<string, { ganha: string; pw?: number; eco?: number; cd?: number; dull?: number; sangra?: number }> = { // Nota Cortante, conforme a canção no ar
  marcha: { ganha: "25% mais forte", pw: 1.25 },
  "hino-lamina": { ganha: "abre um corte que sangra", sangra: 0.6 },
  "cantiga-eco": { ganha: "acerta de novo", eco: 0.35 },
  "hino-tempestade": { ganha: "volta em metade do tempo", cd: 0.5 },
  "hino-muralha": { ganha: "enfraquece o inimigo", dull: 12 },
};
export const RUFO_ECO = 5; // segundos a mais no eco da canção que saiu
export const JURAMENTO = { golpes: 5, power: 0.8, cura: 0.012 }; // cura: parte da vida máxima
export const SANGUE = { bate: 7, apanha: 6, vel: 0.25, espera: 4, esfria: 14 };
export const MIRA = { crit: 25, dura: 30 }; // crit: dano crítico a mais, em pontos; dura: segundos parado até a mira afrouxar
export const GRACA = { cura: 0.1, dano: 0.14 }; // por ponto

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
export const REAGE_DE_NOVO = 2; // segundos até o mesmo alvo poder reagir outra vez
export const ABALA = 10; // toda reação deixa quem a sofreu batendo tantos por cento mais fraco por 4 s; Vapor, o dobro
export const REACAO_ODIO = 0.3; // quanto a reação irrita o inimigo: o Mago bate mais forte sem tomar o chefe do tanque
export const REACAO: Record<Reacao, { nome: string; cor: string; power: number }> = {
  vapor: { nome: "Vapor!", cor: "#e8f4ff", power: 1 }, // queima todos em volta, e quem respira bate mais fraco
  estouro: { nome: "Estouro!", cor: "#ffb03a", power: 1.6 }, // tudo num alvo só
  conducao: { nome: "Condução!", cor: "#a8e8ff", power: 0.9 }, // salta pros vizinhos e trava um instante
  ruptura: { nome: "Ruptura!", cor: "#d890ff", power: 1.2 }, // rasga a marca e devolve mana
};
export function reacao(a: Elemento, b: Elemento): Reacao | null {
  if (a === b) return null;
  if (a === "arcano" || b === "arcano") return "ruptura";
  if (a !== "gelo" && b !== "gelo") return "estouro";
  return a === "fogo" || b === "fogo" ? "vapor" : "conducao";
}

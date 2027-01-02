import type { ClassId } from "../types";

// A MECÂNICA de cada classe (REGRAS.md, "A mecânica de cada classe"). Regra da casa: ela se alimenta só do que sempre acontece, acertar o
// inimigo, desde o nível 1 e com qualquer equipamento. Nada de depender de aparar, bloquear ou estar com pouca vida.
export type Elemento = "fogo" | "gelo" | "raio" | "arcano";
export type Reacao = "vapor" | "estouro" | "conducao" | "ruptura";
export type Aviso = "impeto" | "juramento" | "mira" | "graca" | "bencao" | "postura" | Reacao;
export interface Mecanica {
  nome: string;
  desc: string;
  max: number;
  cor: string;
}
export const MECANICAS: Record<ClassId, Mecanica> = {
  guerreiro: { nome: "Posturas", max: 100, cor: "#ff9a3a", desc: "Três jeitos de lutar, um de cada vez, e você troca quando quiser (tecla X). Ofensiva: bate mais forte e apanha um pouco mais. Defensiva: apanha menos, puxa os inimigos pra você e bate mais fraco. Oportunista: bate mais forte em quem está lento, preso ou atordoado, e parte desse dano volta em vida; nos outros, bate mais fraco." },
  paladino: { nome: "Juramento", max: 5, cor: "#ffe08a", desc: "Cada ataque ou habilidade que acerta conta um golpe. O quinto explode em luz: dano a mais no alvo, metade em quem estiver colado nele, e um pouquinho de vida de volta." },
  cacador: { nome: "Mira", max: 5, cor: "#c8f06a", desc: "Cada ataque ou habilidade que acerta firma a sua mira, em qualquer inimigo. Com 5, o próximo ataque ou habilidade é crítico certo, e mais forte que um crítico comum. Trocar de alvo não desfaz nada." },
  barbaro: { nome: "Fúria", max: 100, cor: "#ff3a2a", desc: "Bater e apanhar aumentam a fúria. Quanto maior, mais rápido você ataca, até 25%. Não se gasta: só baixa quando a luta para." },
  mago: { nome: "Elementos", max: 1, cor: "#c8a0ff", desc: "Cada magia deixa a marca do elemento dela no alvo, e o ataque do cajado deixa a marca arcana. Magia de outro elemento reage com a marca e deixa a dela pra próxima: fogo e gelo, Vapor; fogo e raio, Estouro; gelo e raio, Condução; arcano com qualquer um, Ruptura. Quem sofre uma reação bate mais fraco por 4 segundos." },
  clerigo: { nome: "Luz Viva", max: 0, cor: "#fff0b0", desc: "A mesma luz fere e cura. Parte do dano que você causa cura quem estiver mais ferido por perto, você ou alguém do grupo. E as suas curas queimam os inimigos em volta de quem foi curado." },
  bardo: { nome: "Canções", max: 0, cor: "#ffb0d8", desc: "Uma canção de cada vez, que não acaba. A que sai ainda ecoa por 5 segundos: quem troca na hora certa soma as duas." },
  ladino: { nome: "Brechas", max: 5, cor: "#ff5a4a", desc: "Cada golpe que acerta abre uma brecha no alvo, até 5. O golpe final gasta todas, e o dano é por brecha." },
};

// `skill`: o primeiro inimigo que a habilidade acerta; `outro`: cada acerto a mais dela, senão bando devolveria mais do que o golpe gasta. `custo` por habilidade: ataque gasta, e o que defende, provoca, salva ou dura minutos é de graça (dá pra usar com a barra vazia)
export const IMPETO = {
  auto: 12, skill: 9, outro: 1, corte: 4, chega: 15, some: 5,
  custo: { brutal: 20, giro: 25, rasteira: 10, quebra: 20, "golpe-misericordia": 35, triplo: 25, "peso-ferro": 20, "golpe-armado": 30, "chao-espadas": 30, "salto-cortante": 25, "lamina-cravada": 20, linha: 25, sangria: 20, redemoinho: 35, sede: 20, ombro: 15, abalo: 25, contra: 15, chamado: 10, investida: 0, grito: 0, "linha-frente": 0, "meia-lua": 20, "abrir-guarda": 10, provocar: 0, folego: 0, fio: 0, pele: 0, muralha: 0 } as Record<string, number>,
};
// SKILLS QUE USAM A MECÂNICA da classe (REGRAS.md, "Habilidades com a cara da classe"). As do Ladino moram nas brechas, em tiles.ts
export const JURA = new Set(["sagrado", "pancada"]); // contam dois golpes do Juramento; o Julgamento completa, se faltarem até dois
export const NA_FURIA: Record<string, number> = { machadada: 0.3, ceifada: 0.3 }; // quanto sai mais forte com a Fúria cheia (na metade, metade)
// LEVA 2: o que cada uma faz além do que está escrito na habilidade
export const LEVA2 = {
  fura: 4, // Fura-Couraça: % da defesa por brecha
  ferro: { min: 0.3, escudo: 0.12, dura: 8, lento: 4 }, // Peso do Ferro: força com quase nada de Ímpeto; escudo com a barra cheia
  furia: 30, // Estouro de Fúria: o mínimo
  selo: { raio: 2, volta: 0.8 }, // Juramento em alvo selado: alcance, e quanto do golpe leva quem está em volta
  contagio: { quantos: 4, longe: 2, fraco: 0.5 },
  severa: { raio: 3, cura: 0.75 },
  silencio: 4, // Acorde Final: segundos sem canção
};
export const ACORDE: Record<string, { pw?: number; sangra?: number; eco?: number; recarga?: number; dull?: number }> = { marcha: { pw: 1.4 }, "hino-lamina": { sangra: 0.6 }, "cantiga-eco": { eco: 0.45 }, "hino-tempestade": { recarga: 3 }, "hino-muralha": { dull: 20 } };
export const PAR: Record<Elemento, Elemento> = { fogo: "raio", gelo: "fogo", raio: "gelo", arcano: "fogo" }; // Prisma: o segundo elemento que vai junto
// o que fica preso no inimigo e todo mundo vê: ícone, nome e o que faz
export type SinalId = "fura-couraca" | "selo-luz" | "flecha-cravada" | "ferida-luz";
export const SINAL: Record<SinalId, { nome: string; cor: string; diz: string }> = {
  "fura-couraca": { nome: "Armadura furada", cor: "#ffb070", diz: "Perdeu 4% da defesa por brecha." },
  "selo-luz": { nome: "Selo de Luz", cor: "#ffe89a", diz: "Se o Juramento explodir aqui, pega todos em volta e cura o grupo." },
  "flecha-cravada": { nome: "Flecha cravada", cor: "#e8c86a", diz: "O próximo crítico de quem cravou arranca a flecha e explode." },
  "ferida-luz": { nome: "Ferida de Luz", cor: "#ffd8c0", diz: "Bater aqui devolve vida a quem é do grupo do Clérigo." },
};
// Reforço que fere em volta enquanto dura (LEVA 3): de quantos em quantos segundos, e até onde. `gira`: ocupa a arma, e outro ataque interrompe; `leque`: só na frente, na direção do alvo;
// `puxa`: traz um passo pra dentro quem está a um quadrado de entrar; `mergulha`: um alvo só, o marcado
export const PULSOS: Record<string, { cada: number; r: number; gira?: boolean; leque?: boolean; puxa?: boolean; mergulha?: boolean }> = {
  furacao: { cada: 0.5, r: 2, gira: true, puxa: true },
  "martelo-orbital": { cada: 1, r: 2 },
  barragem: { cada: 0.4, r: 5, gira: true, leque: true },
  falcao: { cada: 1.6, r: 8, mergulha: true },
};
export const SINO = { cada: 2 }; // Sino da Vigília: segundos entre um toque e outro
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
export const FE_AMIGO = 0.35; // Fé no Escudo: quanto rende a mais, no Paladino, a cura que vem dos outros
export const JURAMENTO = { golpes: 5, power: 0.65, cura: 0.004, volta: 0.5 }; // cura: parte da vida máxima; volta: quanto disso leva quem está colado no alvo
export const SANGUE = { bate: 7, apanha: 6, vel: 0.25, espera: 4, esfria: 14 };
export const MIRA = { crit: 25, dura: 30 }; // crit: dano crítico a mais, em pontos; dura: segundos parado até a mira afrouxar
// Luz Viva. cura: parte do dano que vira vida; longe: alcance; queima: força do fogo em volta de quem a cura alcançou, por habilidade
export const LUZ_VIVA = { cura: 0.15, propria: 0.55, longe: 10, raio: 2, queima: { alento: 0.4, clamor: 0.6, "chuva-mansa": 0.6, "mao-estendida": 0.6 } as Record<string, number> };
export type Postura = "ofensiva" | "defensiva" | "oportunista";
// da: dano que causa; leva: dano que recebe; odio: quanto irrita; aberto: dano em quem está lento, preso ou atordoado, e `suga` a parte dele que volta em vida
export const POSTURA: Record<Postura, { nome: string; cor: string; desc: string; da: number; leva: number; odio: number; aberto?: number; suga?: number }> = {
  ofensiva: { nome: "Postura Ofensiva", cor: "#ff7a3a", da: 1.15, leva: 1.1, odio: 1, desc: "Você causa 15% a mais de dano, e recebe 10% a mais." },
  defensiva: { nome: "Postura Defensiva", cor: "#7ab4ff", da: 0.9, leva: 0.85, odio: 1.6, desc: "Você recebe 15% menos dano e irrita mais os inimigos. Causa 10% menos." },
  oportunista: { nome: "Postura Oportunista", cor: "#ff5a6a", da: 0.9, leva: 1, odio: 1, aberto: 1.25, suga: 0.08, desc: "Em inimigo lento, preso ou atordoado, você causa 25% a mais, e 8% desse dano volta em vida. Nos outros, causa 10% menos." },
};
export const POSTURAS = Object.keys(POSTURA) as Postura[], TROCA_POSTURA = 3; // segundos entre uma troca e outra

export const ELEMENTO: Record<string, Elemento> = {
  dardo: "fogo", bola: "fogo", meteoro: "fogo", cinzas: "fogo",
  nova: "gelo", estaca: "gelo", geada: "gelo",
  raios: "raio", "tempestade-raios": "raio",
  orbe: "arcano", prisao: "arcano",
  "onda-gelo": "gelo", "redemoinho-fogo": "fogo", "dreno-arcano": "arcano",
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

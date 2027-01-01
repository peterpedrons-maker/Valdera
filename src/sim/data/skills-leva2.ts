import { mk } from "./skills-molde";
import type { Skill } from "./skills";

// LEVA 2 (HABILIDADES-LEVA-2.md): duas por classe, no 8 e no 14, todas em cima da mecânica da classe. O que cada uma faz a mais está em tiles.ts e mecanica.ts;
// os números que não são da habilidade, em LEVA2 (mecanicas.ts). O que fica no inimigo aparece em cima dele e no quadro do alvo (`Mob.sinais`).
const G = mk("guerreiro"), R = mk("barbaro"), P = mk("paladino"), C = mk("cacador"), M = mk("mago"), L = mk("clerigo"), B = mk("bardo"), D = mk("ladino");
export const LEVA_2: Skill[] = [
  // ---- Ladino: as duas são ideia do dono
  D.s("basica", 8, { id: "fura-couraca", name: "Fura-Couraça", kind: "melee", mp: 14, cd: 12, power: 1, range: 1, dur: 8, so: true, color: "#ffb070", desc: "A ponta entra nas frestas da armadura: {p} de dano, e o alvo perde 4% da defesa por brecha aberta, até 20%, por 8 segundos. Não gasta as brechas." }),
  D.s("basica", 14, { id: "laminas-inquietas", name: "Lâminas Inquietas", kind: "buff", free: true, mp: 12, cd: 14, dur: 10, range: 8, val: [2, 3], unit: "s", valName: "Cada brecha dura", color: "#ff8a7a", desc: "Guarda em volta de você as brechas do último inimigo que você atacou, mesmo que ele já tenha caído. Uma some a cada {v}. Use de novo pra cravar as que sobraram no alvo, a até 8 quadrados." }),
  // ---- Guerreiro
  G.s("basica", 8, { id: "peso-ferro", name: "Peso do Ferro", kind: "melee", mp: 16, cd: 10, power: 2.3, range: 1, color: "#ffb46a", desc: "Gasta todo o Ímpeto num golpe só: com a barra cheia, {p} de dano; com menos, menos. Muda com a postura. Ofensiva: quem está colado no alvo leva inteiro. Defensiva: vira um escudo de até 12% da sua vida. Oportunista: deixa o alvo lento por 4 segundos." }),
  G.s("basica", 14, { id: "golpe-armado", name: "Golpe Armado", kind: "melee", mp: 20, cd: 14, power: 3.7, range: 1, conj: 1.5, color: "#ffd8a0", desc: "Ergue a arma até o fim e solta tudo: {p} de dano. Se o alvo sair de perto ou você for atordoado antes, o golpe se perde, sem gastar nada." }),
  // ---- Bárbaro
  R.s("basica", 8, { id: "estouro-furia", name: "Estouro de Fúria", kind: "ring", mp: 12, cd: 12, power: 2.5, range: 2, delay: 0.32, color: "#ff5a3a", desc: "Solta toda a Fúria de uma vez, numa área de 5 × 5: com a barra cheia, {p} de dano; com menos, menos. Precisa de pelo menos 30 de Fúria, e gasta tudo." }),
  R.s("basica", 14, { id: "nao-acabou", name: "Ainda Não Acabou", kind: "buff", mp: 16, cd: 45, dur: 20, val: [10, 20], valName: "Fúria por abate", color: "#ff8a4a", desc: "Por 20 segundos a sua Fúria não esfria, mesmo sem bater, e cada inimigo que cai enche mais {v} da barra." }),
  // ---- Paladino
  P.s("basica", 8, { id: "selo-luz", name: "Selo de Luz", kind: "bolt", mp: 14, cd: 12, power: 0.8, range: 6, dur: 8, val: [2, 4], valName: "Vida pro grupo", color: "#ffe89a", desc: "Prende um selo no alvo, a até 6 quadrados: {p} de dano. Por 8 segundos, se o Juramento explodir nele, a luz pega uma área de 5 × 5 e recupera {v} da vida de todo o grupo." }),
  P.s("basica", 14, { id: "luz-purificada", name: "Luz Purificada", kind: "melee", mp: 16, cd: 16, power: 1.4, range: 1, dur: 8, val: [12, 20], valName: "Dano a mais nas outras", color: "#fff6c8", desc: "Um corte limpo de luz: {p} de dano. Por 8 segundos, as suas outras habilidades causam {v} a mais." }),
  // ---- Caçador
  C.s("basica", 8, { id: "flecha-cravada", name: "Flecha Cravada", kind: "bolt", conj: 0.35, mp: 13, cd: 11, power: 0.9, range: 6, vaza: 0.4, dur: 10, val: [110, 200], valName: "Explosão", color: "#e8c86a", desc: "{p} de dano, e a flecha fica presa no alvo por 10 segundos. O seu próximo crítico nele arranca a flecha e explode: {v} de dano numa área de 3 × 3. Com a Mira cheia, o crítico é certo. Quem estiver colado no alvo leva 40% da flecha." }),
  C.s("basica", 14, { id: "passo-caca", name: "Passo de Caça", kind: "buff", mp: 16, cd: 32, dur: 6, val: [10, 20], valName: "Velocidade ao andar", color: "#b8f0a0", desc: "Por 6 segundos você anda {v} mais rápido, atira correndo tão depressa quanto parado, e cada flecha do ataque comum conta duas vezes pra Mira." }),
  // ---- Mago
  M.s("basica", 8, { id: "contagio", name: "Contágio", kind: "bolt", mp: 18, cd: 14, power: 1.2, range: 6, conj: 0.8, color: "#e0a0ff", desc: "O elemento que está no alvo salta pra até 4 inimigos em volta: {p} de dano nele, um quarto nos outros. A próxima magia de outro elemento reage em todos, com metade da força em quem pegou por contágio." }),
  M.s("basica", 14, { id: "prisma", name: "Prisma", kind: "buff", free: true, mp: 16, cd: 24, dur: 10, color: "#ffffff", desc: "A próxima magia que acertar leva dois elementos de uma vez e reage sozinha, mesmo em quem não tem marca. Inteira no primeiro inimigo, metade nos outros. Não vale pra magia que fica no chão." }),
  // ---- Clérigo
  L.s("basica", 8, { id: "ferida-luz", name: "Ferida de Luz", kind: "bolt", mp: 14, cd: 13, power: 2.1, range: 6, dur: 8, val: [8, 15], valName: "Dano que vira vida", color: "#ffd8c0", desc: "Abre uma ferida que brilha: {p} de dano. Por 8 segundos, você e quem é do grupo recuperam {v} do dano que causarem nele." }),
  L.s("basica", 14, { id: "luz-severa", name: "Luz Severa", kind: "buff", free: true, mp: 16, cd: 30, dur: 8, val: [100, 180], valName: "Força do fogo", color: "#fff0a0", desc: "Por 8 segundos, as suas curas queimam com {v} de dano quem estiver a até 3 quadrados de quem foi curado. Enquanto dura, elas curam um quarto a menos." }),
  // ---- Bardo
  B.s("basica", 8, { id: "acorde-final", name: "Acorde Final", kind: "ring", mp: 16, cd: 13, power: 2.3, range: 2, delay: 0.32, color: "#ffa0d8", desc: "Encerra a canção num estrondo: {p} de dano numa área de 5 × 5. Marcha: 40% mais forte. Hino da Lâmina: sangra. Cantiga do Eco: bate de novo. Hino da Tempestade: tira 3 segundos das outras recargas. Hino da Muralha: enfraquece todos. Depois, 4 segundos sem canção." }),
  B.s("basica", 14, { id: "coro-povo", name: "Coro do Povo", kind: "buff", free: true, mp: 18, cd: 40, dur: 10, val: [30, 50], valName: "Canção mais forte", color: "#ffd0ec", desc: "Todo mundo canta junto: por 10 segundos, a canção no ar fica {v} mais forte, pra você e pro grupo, e não gasta mana." }),
];

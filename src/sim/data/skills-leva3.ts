import { mk } from "./skills-molde";
import type { Skill } from "./skills";

// LEVA 3 (HABILIDADES-REFORMA.md): três por classe. Uma da classe, no 6, e uma de cada caminho, no 10 (eram 18 e 25 até 01/01/2027: o dono achou tarde demais). O que cada uma faz fora do
// comum está em tiles.ts; o que continua batendo enquanto dura, em PULSOS (mecanicas.ts).
const G = mk("guerreiro"), R = mk("barbaro"), P = mk("paladino"), C = mk("cacador"), M = mk("mago"), L = mk("clerigo"), B = mk("bardo"), D = mk("ladino");
export const LEVA_3: Skill[] = [
  // ---- Guerreiro
  G.s("basica", 6, { id: "chao-espadas", name: "Chão de Espadas", kind: "ground", mp: 24, cd: 16, power: 0.28, dur: 5, range: 5, r: 2, color: "#c8dcf0", desc: "Crava lâminas numa área de 5 × 5, a até 5 quadrados: por 5 segundos, quem estiver dentro leva {p} de dano por segundo, ferido duas vezes a cada segundo." }),
  G.p("lamina", 10, { id: "salto-cortante", name: "Salto Cortante", kind: "leap", mp: 18, cd: 13, power: 1.35, range: 5, color: "#ffd0a0", desc: "Salta a até 5 quadrados e cai cortando: {p} de dano numa área de 3 × 3." }),
  G.p("fortaleza", 10, { id: "lamina-cravada", name: "Lâmina Cravada", kind: "ring", mp: 20, cd: 16, power: 1.25, range: 2, delay: 0.34, dur: 4, color: "#ffc070", desc: "Crava a arma no chão: {p} de dano numa área de 5 × 5, e por 4 segundos todos que ela pegou só atacam você." }),
  // ---- Bárbaro
  R.s("basica", 6, { id: "tres-abalos", name: "Três Abalos", kind: "ring", mp: 20, cd: 14, power: 0.72, range: 1, delay: 0.3, pulsa: { n: 2, cada: 0.45, power: 0.72, cresce: true }, color: "#ff9a5a", desc: "Três pancadas no chão, cada uma maior que a outra: {p} de dano em 3 × 3, depois em 5 × 5, depois em 7 × 7. Quem está colado leva as três." }),
  R.p("furia-c", 10, { id: "furacao", name: "Furacão", kind: "buff", mp: 22, cd: 18, dur: 4, power: 0.42, color: "#ff6a4a", desc: "Roda com a arma por 4 segundos, andando: {p} de dano duas vezes por segundo numa área de 5 × 5, e os de fora são puxados um passo pra dentro. Outro ataque interrompe." }),
  R.p("totem", 10, { id: "raizes", name: "Raízes", kind: "blast", mp: 20, cd: 20, power: 0.85, range: 5, r: 2, delay: 0.5, root: 2, color: "#a8c060", desc: "O chão agarra: {p} de dano numa área de 5 × 5, a até 5 quadrados, e todos ficam presos por 2 segundos." }),
  // ---- Paladino
  P.s("basica", 6, { id: "martelo-luz", name: "Martelo de Luz", kind: "blast", mp: 18, cd: 14, power: 1.2, range: 5, delay: 0.55, stun: 1, color: "#ffe27a", desc: "Um martelo de luz cai do alto, a até 5 quadrados: {p} de dano numa área de 3 × 3, e todos ficam atordoados por 1 segundo." }),
  P.p("cruzado", 10, { id: "martelo-orbital", name: "Martelo Orbital", kind: "buff", mp: 24, cd: 20, dur: 6, power: 0.19, color: "#ffcf5a", desc: "Um martelo de luz gira em volta de você por 6 segundos, e vai aonde você for: {p} de dano a cada volta, numa área de 5 × 5." }),
  P.p("guardiao", 10, { id: "lume-chao", name: "Lume no Chão", kind: "ground", mp: 26, cd: 18, power: 0.24, dur: 8, range: 5, r: 2, val: [1.5, 3], valName: "Vida por segundo", color: "#fff0b0", desc: "Deixa uma luz acesa no lugar, a até 5 quadrados: por 8 segundos, numa área de 5 × 5, você e o grupo recuperam {v} da vida por segundo, e os inimigos levam {p} de dano." }),
  // ---- Caçador
  C.s("basica", 6, { id: "ricochete", name: "Flecha Ricochete", kind: "bolt", conj: 0.4, mp: 15, cd: 10, power: 1.5, range: 6, bounce: 3, color: "#f0d080", desc: "Acerta um inimigo a até 6 quadrados e salta pra mais três que já estejam na luta: {p} de dano em cada um." }),
  C.p("atirador", 10, { id: "barragem", name: "Barragem", kind: "buff", conj: 0.4, mp: 26, cd: 18, dur: 3, power: 0.6, color: "#ffe0a0", desc: "Por 3 segundos, atira sem parar num leque à frente, na direção do alvo: {p} de dano a cada instante em todos a até 5 quadrados. Dá pra andar. Outro ataque interrompe." }),
  C.p("sombra", 10, { id: "falcao", name: "Falcão", kind: "buff", mp: 22, cd: 30, dur: 12, val: [55, 100], valName: "Dano de cada mergulho", color: "#d8b080", desc: "Chama um falcão por 12 segundos: ele mergulha no seu alvo a cada 1,6 segundo, com {v} de dano." }),
  // ---- Mago
  M.s("basica", 6, { id: "onda-gelo", name: "Onda de Gelo", kind: "cone", mp: 20, cd: 11, power: 1.7, range: 3, slow: 3, conj: 0.6, color: "#a8e8ff", desc: "Uma onda de gelo se abre num leque de 3 quadrados à frente: {p} de dano, e todos ficam lentos por 3 segundos." }),
  M.p("elemental", 10, { id: "redemoinho-fogo", name: "Redemoinho de Fogo", kind: "line", mp: 26, cd: 15, power: 2.1, range: 7, pace: 0.2, conj: 0.9, color: "#ff8a3a", desc: "Um redemoinho de chamas avança devagar por 7 quadrados: {p} de dano em cada um que ele tocar." }),
  M.p("arcano", 10, { id: "dreno-arcano", name: "Dreno Arcano", kind: "bolt", mp: 8, cd: 10, power: 1.7, range: 6, conj: 0.6, val: [5, 10], valName: "Mana recuperada", color: "#c890ff", desc: "Puxa a força do alvo, a até 6 quadrados: {p} de dano, e você recupera {v} da mana." }),
  // ---- Clérigo
  L.s("basica", 6, { id: "anel-sol", name: "Anel de Sol", kind: "ring", mp: 26, cd: 14, power: 1.1, range: 3, delay: 0.34, val: [4, 8], valName: "Vida do grupo", color: "#ffe08a", desc: "Um anel de luz se abre até 3 quadrados: {p} de dano nos inimigos, e você e quem for do grupo ali dentro recuperam {v} da vida." }),
  L.p("luz", 10, { id: "sino-vigilia", name: "Sino da Vigília", kind: "totem", mp: 30, cd: 26, dur: 12, range: 3, val: [3, 6], valName: "Vida a cada toque", color: "#ffe9b0", desc: "Deixa um sino no lugar por 12 segundos. A cada 2 segundos ele toca, e todo o grupo a até 3 quadrados recupera {v} da vida." }),
  L.p("juizo", 10, { id: "cruz-fogo", name: "Cruz de Fogo", kind: "ground", mp: 26, cd: 14, power: 0.52, dur: 5, range: 6, r: 2, conj: 0.6, color: "#ffb84a", desc: "Uma cruz de luz se acende no chão, a até 6 quadrados, com 5 de ponta a ponta: por 5 segundos, quem pisa nela leva {p} de dano por segundo." }),
  // ---- Bardo
  B.s("basica", 6, { id: "onda-som", name: "Onda de Som", kind: "line", mp: 16, cd: 9, power: 1.6, range: 6, pace: 0.04, color: "#9ae8d8", desc: "Uma onda atravessa 6 quadrados em linha reta, numa faixa de 3 de largura: {p} de dano em todos no caminho." }),
  B.p("guerra", 10, { id: "chacoalhada", name: "Dança das Maracas", kind: "melee", mp: 16, cd: 9, power: 0.46, hits: 6, range: 1, color: "#ffa060", desc: "Seis golpes no ritmo, em quem está na frente: {p} de dano cada um." }),
  B.p("estrada", 10, { id: "ninar", name: "Canção de Ninar", kind: "blast", mp: 22, cd: 24, range: 6, r: 2, delay: 0.5, conj: 0.7, val: [3, 5], unit: "s", valName: "Sono", color: "#b8a8f0", desc: "Uma cantiga mansa numa área de 5 × 5, a até 6 quadrados: todos dormem por {v}, ou até alguém bater neles. Em chefe e em jogador, metade do tempo." }),
  // ---- Ladino
  D.s("basica", 6, { id: "estrepes", name: "Estrepes", kind: "ground", mp: 14, cd: 16, power: 0.27, dur: 6, range: 5, r: 2, slow: 1, color: "#c0b8c8", desc: "Espalha pontas de ferro numa área de 5 × 5, a até 5 quadrados: por 6 segundos, quem pisa leva {p} de dano por segundo e anda 40% mais devagar." }),
  D.p("veneno", 10, { id: "bomba-veneno", name: "Bomba de Veneno", kind: "blast", mp: 20, cd: 15, power: 0.45, dot: 1.6, dur: 6, range: 5, r: 2, color: "#8ae04a", desc: "Um frasco estoura numa área de 5 × 5, a até 5 quadrados: {p} de dano, e todos ficam envenenados por 6 segundos, com {d} de dano ao todo." }),
  D.p("emboscada", 10, { id: "passo-sombras", name: "Passo entre Sombras", kind: "flank", mp: 20, cd: 18, power: 1.5, range: 5, bounce: 2, color: "#a890e0", desc: "Passa por até três inimigos num piscar, cortando cada um: {p} de dano. Você termina atrás do último, e ele leva um instante pra se virar." }),
];

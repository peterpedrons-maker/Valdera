import { mk, pas } from "./skills-molde";
import type { Skill } from "./skills";

// Habilidades do Clérigo (REGRAS.md, seção 10b). Mesmo molde das outras classes.
const L = mk("clerigo");
export const SUPORTE: Skill[] = [
  L.s("basica", 1, { id: "centelha", name: "Centelha", kind: "bolt", mp: 9, cd: 4, power: 1.9, range: 6, color: "#ffe9a0", desc: "Uma faísca de luz: {p} de dano num alvo a até 6 quadrados." }),
  L.s("basica", 1, { id: "alento", name: "Alento", kind: "heal", mp: 26, cd: 8, val: [12, 24], valName: "Vida recuperada", color: "#a8ffc0", desc: "Um sopro morno na ferida: recupera {v} da vida máxima." }),
  L.s("basica", 10, { id: "agua-benta", name: "Água Benta", kind: "blast", mp: 16, cd: 9, power: 1.2, range: 6, delay: 0.42, val: [4, 8], valName: "Vida recuperada", color: "#9fdcff", desc: "Um frasco que se quebra numa área de 3 × 3: {p} de dano, e, se pegar alguém, você recupera {v} da vida máxima." }),
  L.s("basica", 20, { id: "peso-culpa", name: "Peso da Culpa", kind: "bolt", mp: 13, cd: 11, power: 1.2, range: 6, slow: 5, dur: 6, val: [15, 30], valName: "Dano tirado do inimigo", color: "#ffd070", desc: "O alvo sente o que fez: {p} de dano, fica 40% mais lento por 5 segundos e causa {v} menos dano por 6 segundos." }),
  L.l("basica", 50, "ultima-palavra", "Última Palavra", "Um golpe enorme, só em alvo com menos de 25% da vida."),
  L.l("basica", 60, "vento-santo", "Vento Santo", "Empurra tudo num leque à frente."),
  L.s("geral", 1, { id: "veu", name: "Véu de Luz", kind: "buff", mp: 26, cd: 20, dur: 10, val: [10, 18], valName: "Dano absorvido", color: "#fff2c0", desc: "Um véu segura o próximo dano, até {v} da sua vida máxima, por 10 segundos." }),
  L.s("geral", 1, { id: "afastar", name: "Afastar", kind: "ring", mp: 12, cd: 12, power: 0.7, push: 2, slow: 2, color: "#fff0b8", desc: "A luz abre espaço: {p} de dano em volta, e todos são empurrados 2 quadrados e ficam lentos por 2 segundos. Chefe não sai do lugar." }),
  L.s("geral", 30, { id: "reviver", name: "Reviver", kind: "revive", mp: 0, cd: 600, val: [30, 55], valName: "Vida ao levantar", color: "#ffe9a0", desc: "Só o Clérigo faz isto. Caiu? Levante no mesmo lugar, com {v} da vida e sem perder experiência. Uma vez a cada 10 minutos." }),
  L.s("geral", 40, { id: "lavar", name: "Lavar a Alma", kind: "buff", free: true, mp: 20, cd: 25, dur: 3, val: [3, 6], unit: "s", valName: "Duração", color: "#c8f4ff", desc: "Tira na hora lentidão, prisão, cegueira, veneno e o que mais puseram em você, e nada disso pega de novo por {v}." }),
  // ---- Luz: a cura
  L.p("luz", 5, { id: "poco", name: "Poço de Luz", kind: "ground", mp: 34, cd: 14, power: 0.35, dur: 6, val: [2.5, 5], valName: "Vida por segundo", color: "#c8ffb0", desc: "O chão de 3 × 3 debaixo de você se acende por 6 segundos: quem está dentro recupera {v} da vida por segundo, e o inimigo que pisar leva {p} de dano por segundo." }),
  L.p("luz", 15, { id: "vela", name: "Vela Acesa", kind: "buff", mp: 30, cd: 10, val: [0.7, 1.4], valName: "Vida a cada 3 segundos", dur: 180, color: "#ffd890", desc: "Uma vela que não apaga: recupera {v} da vida máxima a cada 3 segundos, por 3 minutos, mesmo lutando." }),
  L.p("luz", 20, { id: "clamor", name: "Clamor", kind: "buff", hot: "hp", mp: 44, cd: 24, dur: 8, val: [24, 42], valName: "Vida recuperada", color: "#a8ffc0", desc: "Pede ajuda em voz alta, e ela vem: recupera {v} da vida máxima ao longo de 8 segundos." }),
  L.p("luz", 30, { id: "anjo", name: "Anjo da Guarda", kind: "buff", mp: 36, cd: 45, dur: 20, val: [25, 45], valName: "Vida recuperada", color: "#fff6d8", desc: "Alguém olha por você durante 20 segundos: se a vida cair abaixo de 30%, recupera {v} dela na hora. Vale uma vez." }),
  L.l("luz", 50, "chuva-mansa", "Chuva Mansa", "Uma chuva que cura o grupo numa área grande.", 60),
  L.l("luz", 50, "mao-estendida", "Mão Estendida", "Puxa um aliado pra perto de você, longe do perigo."),
  L.l("luz", 70, "partilha", "Partilha", "Metade do dano de um aliado passa pra você."),
  L.l("luz", 80, "cantico", "Cântico", "Cada cura seguida é mais forte que a anterior."),
  L.l("luz", 90, "maos-limpas", "Mãos Limpas", "Tira todos os males do grupo de uma vez."),
  L.l("luz", 100, "milagre", "Milagre", "Levanta todos os que caíram por perto. A habilidade máxima do caminho."),
  // ---- Juízo: o dano
  L.p("juizo", 5, { id: "raio-sol", name: "Raio de Sol", kind: "line", mp: 14, cd: 7, power: 1.7, range: 6, pace: 0.02, color: "#ffdf70", desc: "Um feixe de sol atravessa 6 quadrados em linha reta: {p} de dano em todos no caminho." }),
  L.p("juizo", 15, { id: "zelo", name: "Zelo", kind: "buff", mp: 30, cd: 10, val: [8, 16], valName: "Dano a mais", dur: 180, color: "#ffb84a", desc: "Você causa {v} a mais de dano por 3 minutos." }),
  L.p("juizo", 20, { id: "colunas", name: "Colunas do Juízo", kind: "blast", mp: 24, cd: 13, power: 2.5, range: 6, delay: 0.95, color: "#ffc850", desc: "O chão avisa e, um instante depois, a luz desce em colunas: {p} de dano numa área de 3 × 3." }),
  L.p("juizo", 30, { id: "expiacao", name: "Expiação", kind: "buff", mp: 20, cd: 26, dur: 10, val: [8, 16], valName: "Dano que vira vida", color: "#ffa070", desc: "Por 10 segundos, {v} do dano que você causa volta como vida." }),
  L.l("juizo", 50, "sol-a-pino", "Sol a Pino", "O próximo Raio de Sol acerta em volta toda.", 60),
  L.l("juizo", 50, "confissao", "Confissão", "Quanto mais o inimigo bateu, mais ele apanha."),
  L.l("juizo", 70, "cruz-fogo", "Cruz de Fogo", "Uma cruz de luz no chão que queima quem a atravessa."),
  L.l("juizo", 80, "marca-juizo", "Marca do Juízo", "Marca o alvo; parte do dano nele cura você."),
  L.l("juizo", 90, "sino-final", "Sino do Fim", "Um sino que atordoa todos os inimigos por perto."),
  L.l("juizo", 100, "juizo-final", "Juízo Final", "Colunas de luz caem por toda a volta. A habilidade máxima do caminho."),
  // ---- passivas
  L.s("passiva", 10, pas("devocao", "Devoção", [5, 25], "#a8ffc0", "Suas curas recuperam {v} a mais. Treina curando no meio da luta.")),
  L.s("passiva", 15, pas("transbordo", "Transbordar", [25, 70], "#fff2c0", "Cura que passa da vida cheia não se perde: {v} do que sobra vira um véu, até 10% da vida máxima. Treina curando no meio da luta.")),
  L.s("passiva", 30, pas("vestes-bentas", "Vestes Bentas", [3, 15], "#e8dcc0", "+{v} na defesa das peças de roupa. Treina quando atacam você com a túnica no corpo.")),
  L.l("passiva", 60, "jejum", "Jejum", "As habilidades gastam menos mana."),
];

// MECÂNICA DE CHEFE (BESTIARIO.md, "Mecânica de chefe"): a hora em que não basta sair do vermelho, é preciso entender o que ele faz.
// Cada uma sai da história do dono. A tela NUNCA diz o que o jogador deve fazer: `emote` conta o que o CHEFE está fazendo (como nos
// MMOs antigos), `nome` é o golpe na barra de conjuração dele, `diz` é a fala. Quem ensina é o desenho. `em`: com quanto de vida acontece.
// Errar dói conforme o nível (`peso` em sim/mec-chefe.ts): no começo ensina, da Fortaleza pra frente derruba.
export type TipoMec =
  | "abrigo" // a sala inteira explode, menos o círculo certo. `n`: quantos aparecem (só um aguenta). `vezes`: muda de lugar tantas vezes. `cola`: o lugar certo é junto dele
  | "acompanha" // o lugar seguro anda, e você anda com ele
  | "bomba" // está em você: quanto mais gente perto na hora, pior. O chefe conta por dois
  | "quieto" // quem se mexe apanha. `vezes`: quantas vezes seguidas. `ouve`: em cima dele abre um ouvido em vez de um olho
  | "escudo" // ele se fecha e prepara: quebre antes do fim. `cura`: se der tempo, em vez de explodir ele se recupera
  | "pisa" // pise em todos antes do fim. `ordem`: na ordem dos números
  | "foge" // está preso nele: afaste-se até arrebentar
  | "isca" // ele corre atrás de você: faça ele bater no poste
  // daqui pra baixo é AÇÃO (sim/mec-acao.ts): não tem lugar certo pra ficar parado
  | "intercepta" // coisas vêm até ele: entre no caminho antes que cheguem. `n`: quantas
  | "memoria" // ele mostra uma ordem uma vez; repita. Errou, ele mostra de novo
  | "carrega" // sobrou um fogo: leve aos apagados antes que morra na mão
  | "esconde" // entrou num de `n` e embaralhou: vá no certo
  | "costas" // a frente não deixa passar nada, e ele se vira devagar: dê a volta
  | "corta" // `n` fios alimentam ele e giram: atravesse todos, duas rodadas
  | "duelo" // `n` golpes anunciados: habilidade na hora exata apara
  | "empurra" // a coisa pesada está solta: empurre em cima dele `n` vezes
  | "puxa" // ele suga tudo: corra contra e desvie do que vem junto
  | "gira" // dois braços giram em volta dele: corra junto; no meio, viram
  | "persegue"; // fugiu: encoste nele `n` vezes
export interface MecDef { k: TipoMec; nome: string; emote: string; diz?: string; em: number[]; c: string; obj?: string; n?: number; vezes?: number; cola?: boolean; ordem?: boolean; cura?: number; chama?: [string, number]; ouve?: boolean }
export const MEC_CHEFE: Record<string, MecDef[]> = {
  // ---- cavernas do Vale: uma vez só, com folga
  "aranha-mae": [{ k: "pisa", nome: "Os ovos vão abrir", emote: "Os ovos começam a rachar.", em: [0.6, 0.25], c: "#f4e8d0", obj: "ovo", n: 3, chama: ["aranha", 3] }],
  "lobo-alfa": [{ k: "quieto", nome: "O faro", emote: "O Lobo Alfa levanta o focinho e fareja o ar.", em: [0.6, 0.3], c: "#c8d8ff", vezes: 1 }],
  "rei-sepulto": [{ k: "intercepta", nome: "Os mortos voltam pra casa", emote: "As almas dos enterrados caminham até o Rei Sepulto.", diz: "Venham todos. Tem lugar embaixo da terra.", em: [0.7, 0.35], c: "#9ae0ff", obj: "", n: 5 }],
  // ---- mina, celeiro, cripta
  pavio: [{ k: "bomba", nome: "Pavio aceso", emote: "Pavio acende o estopim e joga o barril em você!", diz: "Segura isso pra mim?", em: [0.7, 0.3], c: "#ffb04a", obj: "barril" }],
  brandao: [{ k: "abrigo", nome: "O teto vem abaixo", emote: "As escoras estalam. O teto começa a ceder.", diz: "Estão ouvindo? É a madeira avisando.", em: [0.65, 0.3], c: "#ffc87a", obj: "estaca", n: 3 }],
  "cala-bico": [{ k: "quieto", ouve: true, nome: "Silêncio", emote: "O Cala-Bico inclina a cabeça e escuta.", em: [0.7, 0.3], c: "#ffc040", vezes: 2 }],
  "joao-palha": [{ k: "pisa", nome: "Fogo no palheiro", emote: "João-de-Palha derruba a lamparina no feno!", diz: "Se eu não posso guardar, ninguém leva!", em: [0.6, 0.25], c: "#ff9a3a", obj: "labareda", n: 3 }],
  barriguda: [{ k: "intercepta", nome: "Hora de comer", emote: "Os sacos de grão rolam sozinhos até a Barriguda.", em: [0.6, 0.3], c: "#e8c890", obj: "saco", n: 5 }],
  rangel: [{ k: "escudo", nome: "Muralha", emote: "Os escudos se fecham em volta do Sargento Rangel.", diz: "Escudos juntos! Besteiros, ao meu sinal!", em: [0.65, 0.3], c: "#c8d8f0" }],
  elias: [{ k: "pisa", nome: "Acender as velas", emote: "Elias numera três velas e cruza os braços.", diz: "Do jeito certo. Sempre do jeito certo.", em: [0.65, 0.3], c: "#ffe0a0", obj: "vela", n: 3, ordem: true }],
  mortalha: [{ k: "isca", nome: "Atrás da luz", emote: "A Mortalha se vira para as chamas.", em: [0.65, 0.3], c: "#ffc070", obj: "labareda", n: 3 }],
  celestino: [{ k: "memoria", nome: "Repete a frase", emote: "Celestino toca quatro notas e espera.", diz: "Agora você.", em: [0.7, 0.35], c: "#d8e0ff", obj: "estandarte", n: 4 }],
  honorio: [{ k: "carrega", nome: "A última vela", emote: "Honório sopra. Sobra uma vela acesa na cripta inteira.", diz: "Uma por uma. Vamos ver a sua.", em: [0.75, 0.45, 0.2], c: "#8ad8ff", obj: "vela", n: 3 }],
  // ---- esconderijo e fortim
  trinco: [{ k: "foge", nome: "Algemado", emote: "Trinco fecha uma algema no seu pulso!", diz: "Preso é preso.", em: [0.7, 0.35], c: "#c8ccd8" }],
  cunha: [{ k: "pisa", nome: "Moldes abertos", emote: "O chumbo derretido começa a encher os moldes.", diz: "Quando encher, vocês todos viram moeda.", em: [0.65, 0.3], c: "#ff9a3a", obj: "chumbo", n: 4 }],
  nalva: [{ k: "esconde", nome: "Contrabando", emote: "Nalva pula dentro de um barril. Os barris trocam de lugar.", diz: "Qual deles? Pode escolher.", em: [0.7, 0.35], c: "#ffd890", obj: "barril", n: 4 }],
  brites: [{ k: "memoria", nome: "Conferir as contas", emote: "Brites conta as moedas em voz alta, uma pilha de cada vez.", diz: "Uma pilha fora do lugar e recomeçamos.", em: [0.7, 0.4, 0.15], c: "#ffd060", obj: "moeda", n: 4 }],
  boldo: [{ k: "costas", nome: "Segura o portão", emote: "Boldo arranca o portão e se esconde atrás dele.", diz: "Daqui… não… passa!", em: [0.65, 0.3], c: "#d8a860", obj: "grade" }],
  sarnai: [{ k: "corta", nome: "Tear de guerra", emote: "Quatro fios se esticam das paredes até Sarnai.", diz: "Este fio tem o seu nome.", em: [0.7, 0.35], c: "#ff9a4a", obj: "novelo", n: 4 }],
  baio: [{ k: "isca", nome: "Disparada cega", emote: "Baio raspa o casco e baixa a cabeça.", em: [0.65, 0.3], c: "#e8c890", obj: "estaca", n: 3 }],
  arslan: [{ k: "duelo", nome: "Três golpes", emote: "Arslan manda os arqueiros baixarem o arco e desafia você.", diz: "Três golpes. Se ficar de pé, eu abaixo a cabeça.", em: [0.75, 0.45, 0.2], c: "#ffb070", n: 3 }],
  // ---- serraria e casulos
  tiburcio: [{ k: "escudo", nome: "Cabo de guerra", emote: "Tibúrcio agarra a serra e puxa com toda a força.", diz: "Puxa daí que eu puxo daqui!", em: [0.65, 0.3], c: "#ffe0b0" }],
  barroso: [{ k: "isca", nome: "O boi e o mourão", emote: "Barroso raspa o casco e baixa a cabeça.", em: [0.7, 0.4, 0.15], c: "#d8a860", obj: "estaca", n: 3 }],
  dorvalina: [{ k: "acompanha", nome: "Quem vem lá?", emote: "Dorvalina levanta o lampião e começa a ronda.", diz: "Fora da luz é inimigo.", em: [0.7, 0.35], c: "#ffe8a0" }],
  olegario: [{ k: "empurra", nome: "Tronco solto", emote: "Olegário solta a trava. Um tronco rola pelo galpão.", diz: "Cuidado com o tronco. Ele não escolhe lado.", em: [0.75, 0.45, 0.2], c: "#e8c080", obj: "tronco", n: 2 }],
  gaspar: [{ k: "foge", nome: "Corda de sessenta passos", emote: "A corda de Gaspar se enrola em você!", diz: "De costas, sempre de costas.", em: [0.7, 0.35], c: "#ffe0b0", obj: "fio" }],
  quirino: [{ k: "pisa", nome: "Campo armado", emote: "Quirino arma o chão e começa a contar.", diz: "Eu sei onde estão. E você?", em: [0.65, 0.3], c: "#c8d0dc", obj: "armadilha", n: 4 }],
  rendeira: [{ k: "quieto", ouve: true, nome: "Ela é cega", emote: "A Rendeira para de fiar e escuta.", diz: "Quem está aí? Vem cá, deixa eu ver com a mão.", em: [0.75, 0.45, 0.2], c: "#e8e0ff", vezes: 3 }],
  leocadia: [{ k: "carrega", nome: "Lampiões apagados", emote: "Leocádia atira nos lampiões. Um continua aceso.", diz: "Eu apago. Vocês acendem. Eu apago.", em: [0.75, 0.45, 0.2], c: "#ffd890", obj: "vela", n: 3 }],
  // ---- moinho e castelo
  balbina: [{ k: "bomba", nome: "Pó de fogo", emote: "O pó do moinho gruda em você e começa a arder!", diz: "Uma faísca basta, meu bem.", em: [0.7, 0.35], c: "#f4e8d0", obj: "" }],
  casal: [{ k: "gira", nome: "Moenda", emote: "As mós começam a girar, cada vez mais depressa.", em: [0.65, 0.3], c: "#d2cdc2" }],
  cevado: [{ k: "puxa", nome: "Boca do canal", emote: "O Cevado abre a boca. A água do canal corre pra dentro dele.", em: [0.7, 0.35], c: "#8ad0ff", obj: "estaca", n: 5 }],
  damasia: [{ k: "acompanha", nome: "A última bolha", emote: "Damásia abre a comporta. A sala se enche de água.", diz: "Então aprendam a respirar aqui embaixo.", em: [0.75, 0.45, 0.2], c: "#8ae8e0" }],
  fabricio: [{ k: "pisa", nome: "A balança", emote: "Fabrício desequilibra a balança e espera a conta.", diz: "Do menor pro maior. Todo dia do menor pro maior.", em: [0.7, 0.35], c: "#f0c860", obj: "prumo", n: 3, ordem: true }],
  quadrado: [{ k: "costas", nome: "Formação fechada", emote: "O Quadrado junta os escudos na frente e avança devagar.", diz: "Seis vozes: “Escudo com escudo!”", em: [0.65, 0.3], c: "#a8c0f0", obj: "paves" }],
  anselma: [{ k: "quieto", nome: "Sentido!", emote: "Anselma ergue o bastão. O pátio inteiro se cala.", diz: "Sentido! …Descansar. …Sentido!", em: [0.75, 0.45, 0.2], c: "#ffc890", vezes: 4 }],
  tomas: [
    { k: "bomba", nome: "Marcado pelo brasão", emote: "Tomás grava o brasão dele em você!", diz: "Quem carrega esse nome morre sozinho.", em: [0.8, 0.35], c: "#ff8a78", obj: "brasao" },
    { k: "duelo", nome: "Pelo nome de Altamonte", emote: "Tomás larga o escudo e ergue a espada para um duelo.", diz: "Sem tropa. Sem ponte. Só nós.", em: [0.55, 0.12], c: "#ffcf98", n: 3 },
  ],
  // ---- Poços de Ferrovale
  "dois-turnos": [{ k: "quieto", ouve: true, nome: "Troca de turno", emote: "Uma cabeça cai no sono. A outra leva o dedo à boca.", diz: "Shhh. Se ele acordar agora, eu não durmo nunca mais.", em: [0.7, 0.35], c: "#ffd8a0", vezes: 3 }],
  fornalho: [{ k: "puxa", nome: "Tiragem", emote: "Fornalho escancara a boca e puxa o ar da sala inteira.", diz: "Todo fogo precisa de ar. Me dá o seu.", em: [0.7, 0.35], c: "#ff9a4a", obj: "carvao", n: 6 }],
  "mil-rebites": [{ k: "esconde", nome: "Qual das tocas", emote: "Mil-Rebites entra no chão. Quatro montes de terra tremem.", em: [0.75, 0.45, 0.18], c: "#e8c0a0", obj: "torrao", n: 4 }],
  "dona-cinza": [
    { k: "abrigo", nome: "Fogo de mil anos", emote: "Dona Cinza enche o peito até a pedra em volta ficar vermelha.", diz: "Quarenta passos de cobre. Eu engulo quarenta passos de cobre.", em: [0.8, 0.3], c: "#ffb060", obj: "basalto", n: 3 },
    { k: "carrega", nome: "Estão esfriando", emote: "Dona Cinza para. Os ovos estão ficando escuros.", diz: "Esse não. Esse também não. Alguém. Alguém!", em: [0.55, 0.12], c: "#ffcf90", obj: "ovo-dela", n: 3 },
  ],
  // ---- chefes de mapa
  varro: [{ k: "persegue", nome: "Mão leve", emote: "Varro agarra uma bolsa e sai correndo!", diz: "Tchau, trouxa!", em: [0.6, 0.25], c: "#ffd84a", obj: "saco", n: 4 }],
  capataz: [{ k: "foge", nome: "Grilhão", emote: "O Capataz prende um grilhão no seu pé!", diz: "Ninguém larga o serviço!", em: [0.65, 0.3], c: "#c8d0da" }],
  "coveiro-mor": [{ k: "esconde", nome: "Sete palmos", emote: "O Coveiro-Mor se deita numa cova. As lápides se mexem.", diz: "Uma, duas, três. Uma é a minha.", em: [0.65, 0.3], c: "#c8ff6a", obj: "lapide", n: 4 }],
  uivo: [{ k: "quieto", ouve: true, nome: "Escuro", emote: "O Uivo se cala. A mata inteira se cala.", em: [0.65, 0.3], c: "#c6ff6a", vezes: 2 }],
  "boca-larga": [{ k: "puxa", nome: "O brejo inteiro", emote: "Boca-Larga abre a boca e puxa o brejo inteiro.", em: [0.6, 0.3], c: "#8ac8a0", obj: "tronco", n: 5 }],
  broca: [{ k: "costas", nome: "A alavanca", emote: "A Broca acelera, e uma alavanca salta nas costas dela.", em: [0.7, 0.4, 0.15], c: "#ffb070" }],
  conde: [{ k: "isca", nome: "Última carga", emote: "O Conde baixa a lança para a última carga.", diz: "Por Altamonte, até o fim!", em: [0.65, 0.3], c: "#ff9a8a", obj: "estaca", n: 3 }],
};

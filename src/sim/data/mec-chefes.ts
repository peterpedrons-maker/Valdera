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
  | "isca"; // ele corre atrás de você: faça ele bater no poste
export interface MecDef { k: TipoMec; nome: string; emote: string; diz?: string; em: number[]; c: string; obj?: string; n?: number; vezes?: number; cola?: boolean; ordem?: boolean; cura?: number; chama?: [string, number]; ouve?: boolean }
export const MEC_CHEFE: Record<string, MecDef[]> = {
  // ---- cavernas do Vale: uma vez só, com folga
  "aranha-mae": [{ k: "pisa", nome: "Os ovos vão abrir", emote: "Os ovos começam a rachar.", em: [0.6, 0.25], c: "#f4e8d0", obj: "ovo", n: 3, chama: ["aranha", 3] }],
  "lobo-alfa": [{ k: "quieto", nome: "O faro", emote: "O Lobo Alfa levanta o focinho e fareja o ar.", em: [0.6, 0.3], c: "#c8d8ff", vezes: 1 }],
  "rei-sepulto": [{ k: "abrigo", nome: "Os mortos levantam", emote: "Mãos arranham o chão por baixo da terra.", diz: "Venham todos. Tem lugar embaixo da terra.", em: [0.7, 0.35], c: "#9ae0ff", n: 1 }],
  // ---- mina, celeiro, cripta
  pavio: [{ k: "bomba", nome: "Pavio aceso", emote: "Pavio acende o estopim e joga o barril em você!", diz: "Segura isso pra mim?", em: [0.7, 0.3], c: "#ffb04a", obj: "barril" }],
  brandao: [{ k: "abrigo", nome: "O teto vem abaixo", emote: "As escoras estalam. O teto começa a ceder.", diz: "Estão ouvindo? É a madeira avisando.", em: [0.65, 0.3], c: "#ffc87a", obj: "estaca", n: 3 }],
  "cala-bico": [{ k: "quieto", ouve: true, nome: "Silêncio", emote: "O Cala-Bico inclina a cabeça e escuta.", em: [0.7, 0.3], c: "#ffc040", vezes: 2 }],
  "joao-palha": [{ k: "pisa", nome: "Fogo no palheiro", emote: "João-de-Palha derruba a lamparina no feno!", diz: "Se eu não posso guardar, ninguém leva!", em: [0.6, 0.25], c: "#ff9a3a", obj: "labareda", n: 3 }],
  barriguda: [{ k: "escudo", nome: "Hora de comer", emote: "A Barriguda senta e começa a comer.", em: [0.6, 0.3], c: "#e8c890", cura: 0.09 }],
  rangel: [{ k: "escudo", nome: "Muralha", emote: "Os escudos se fecham em volta do Sargento Rangel.", diz: "Escudos juntos! Besteiros, ao meu sinal!", em: [0.65, 0.3], c: "#c8d8f0" }],
  elias: [{ k: "pisa", nome: "Acender as velas", emote: "Elias aponta para as velas, uma de cada vez.", diz: "Do jeito certo. Sempre do jeito certo.", em: [0.65, 0.3], c: "#ffe0a0", obj: "vela", n: 3, ordem: true }],
  mortalha: [{ k: "isca", nome: "Atrás da luz", emote: "A Mortalha se vira para as chamas.", em: [0.65, 0.3], c: "#ffc070", obj: "labareda", n: 3 }],
  celestino: [{ k: "quieto", ouve: true, nome: "Pausa", emote: "Celestino ergue a mão. A música para.", diz: "Pausa quer dizer pausa.", em: [0.7, 0.35], c: "#d8e0ff", vezes: 3 }],
  honorio: [{ k: "abrigo", nome: "A última vela", emote: "As velas começam a se apagar, uma por uma.", diz: "Uma por uma. Vamos ver a sua.", em: [0.75, 0.45, 0.2], c: "#ffe0a0", obj: "vela", n: 4 }],
  // ---- esconderijo e fortim
  trinco: [{ k: "foge", nome: "Algemado", emote: "Trinco fecha uma algema no seu pulso!", diz: "Preso é preso.", em: [0.7, 0.35], c: "#c8ccd8" }],
  cunha: [{ k: "pisa", nome: "Moldes abertos", emote: "O chumbo derretido começa a encher os moldes.", diz: "Quando encher, vocês todos viram moeda.", em: [0.65, 0.3], c: "#ff9a3a", obj: "chumbo", n: 4 }],
  nalva: [{ k: "abrigo", nome: "Na mira", emote: "Nalva prende a respiração e faz mira.", diz: "Fica aí. Assim mesmo.", em: [0.7, 0.35], c: "#ffd890", obj: "barril", n: 1, vezes: 2 }],
  brites: [{ k: "pisa", nome: "Conferir as contas", emote: "Brites abre o livro na página do seu nome.", diz: "Uma linha fora do lugar e recomeçamos.", em: [0.7, 0.4, 0.15], c: "#ff9ab0", obj: "", n: 4, ordem: true }],
  boldo: [{ k: "escudo", nome: "Segura o portão", emote: "Boldo arranca o portão e se fecha atrás dele.", diz: "Daqui… não… passa!", em: [0.65, 0.3], c: "#d8a860" }],
  sarnai: [{ k: "foge", nome: "Fio atado", emote: "Sarnai amarra um fio em você!", diz: "Este fio tem o seu nome.", em: [0.7, 0.35], c: "#ff9a4a", obj: "fio" }],
  baio: [{ k: "isca", nome: "Disparada cega", emote: "Baio raspa o casco e baixa a cabeça.", em: [0.65, 0.3], c: "#e8c890", obj: "estaca", n: 3 }],
  arslan: [{ k: "abrigo", nome: "Chuva de flechas", emote: "Os arqueiros miram em tudo em volta de Arslan.", diz: "Arqueiros! Tudo, menos eu!", em: [0.75, 0.45, 0.2], c: "#ffb070", obj: "flecha", cola: true, n: 1 }],
  // ---- serraria e casulos
  tiburcio: [{ k: "escudo", nome: "Cabo de guerra", emote: "Tibúrcio agarra a serra e puxa com toda a força.", diz: "Puxa daí que eu puxo daqui!", em: [0.65, 0.3], c: "#ffe0b0" }],
  barroso: [{ k: "isca", nome: "O boi e o mourão", emote: "Barroso raspa o casco e baixa a cabeça.", em: [0.7, 0.4, 0.15], c: "#d8a860", obj: "estaca", n: 3 }],
  dorvalina: [{ k: "acompanha", nome: "Quem vem lá?", emote: "Dorvalina levanta o lampião e começa a ronda.", diz: "Fora da luz é inimigo.", em: [0.7, 0.35], c: "#ffe8a0" }],
  olegario: [{ k: "abrigo", nome: "Tábua podre", emote: "As tábuas do chão começam a se soltar.", diz: "Essa não presta. Nem essa. Nem essa.", em: [0.75, 0.45, 0.2], c: "#e8c080", n: 4 }],
  gaspar: [{ k: "foge", nome: "Corda de sessenta passos", emote: "A corda de Gaspar se enrola em você!", diz: "De costas, sempre de costas.", em: [0.7, 0.35], c: "#ffe0b0", obj: "fio" }],
  quirino: [{ k: "pisa", nome: "Campo armado", emote: "Quirino arma o chão e começa a contar.", diz: "Eu sei onde estão. E você?", em: [0.65, 0.3], c: "#c8d0dc", obj: "armadilha", n: 4 }],
  rendeira: [{ k: "quieto", ouve: true, nome: "Ela é cega", emote: "A Rendeira para de fiar e escuta.", diz: "Quem está aí? Vem cá, deixa eu ver com a mão.", em: [0.75, 0.45, 0.2], c: "#e8e0ff", vezes: 3 }],
  leocadia: [{ k: "abrigo", nome: "Três lampiões", emote: "Leocádia apaga os lampiões.", diz: "Eu apago. Vocês acendem. Eu apago.", em: [0.75, 0.45, 0.2], c: "#ffd890", obj: "vela", n: 1, vezes: 3 }],
  // ---- moinho e castelo
  balbina: [{ k: "bomba", nome: "Pó de fogo", emote: "O pó do moinho gruda em você e começa a arder!", diz: "Uma faísca basta, meu bem.", em: [0.7, 0.35], c: "#f4e8d0", obj: "" }],
  casal: [{ k: "abrigo", nome: "As duas se fecham", emote: "As mós se afastam e começam a girar.", em: [0.65, 0.3], c: "#d2cdc2", cola: true, n: 1 }],
  cevado: [{ k: "abrigo", nome: "Água com choque", emote: "Os bigodes do Cevado estalam. A água treme.", em: [0.7, 0.35], c: "#8ad0ff", n: 1, vezes: 2 }],
  damasia: [{ k: "acompanha", nome: "A última bolha", emote: "Damásia abre a comporta. A sala se enche de água.", diz: "Então aprendam a respirar aqui embaixo.", em: [0.75, 0.45, 0.2], c: "#8ae8e0" }],
  fabricio: [{ k: "pisa", nome: "A balança", emote: "Fabrício desequilibra a balança e espera a conta.", diz: "Do menor pro maior. Todo dia do menor pro maior.", em: [0.7, 0.35], c: "#f0c860", obj: "prumo", n: 3, ordem: true }],
  quadrado: [{ k: "escudo", nome: "Formação fechada", emote: "O Quadrado fecha os escudos e começa a contar os toques.", diz: "Seis vozes: “Ao terceiro toque!”", em: [0.65, 0.3], c: "#a8c0f0" }],
  anselma: [{ k: "quieto", nome: "Sentido!", emote: "Anselma ergue o bastão. O pátio inteiro se cala.", diz: "Sentido! …Descansar. …Sentido!", em: [0.75, 0.45, 0.2], c: "#ffc890", vezes: 4 }],
  tomas: [
    { k: "bomba", nome: "Marcado pelo brasão", emote: "Tomás grava o brasão dele em você!", diz: "Quem carrega esse nome morre sozinho.", em: [0.8, 0.35], c: "#ff8a78", obj: "brasao" },
    { k: "abrigo", nome: "A ponte sobe", emote: "As correntes gemem. A ponte começa a subir.", diz: "Levantem a ponte! Com todo mundo em cima!", em: [0.55, 0.12], c: "#ffcf98", n: 4 },
  ],
  // ---- chefes de mapa
  varro: [{ k: "bomba", nome: "Bolsa armada", emote: "Varro joga uma bolsa acesa em você!", diz: "Pega! É toda sua!", em: [0.6, 0.25], c: "#ffd84a", obj: "saco" }],
  capataz: [{ k: "foge", nome: "Grilhão", emote: "O Capataz prende um grilhão no seu pé!", diz: "Ninguém larga o serviço!", em: [0.65, 0.3], c: "#c8d0da" }],
  "coveiro-mor": [{ k: "pisa", nome: "Covas abertas", emote: "Três covas se abrem no chão.", diz: "Uma, duas, três. Uma é a sua.", em: [0.65, 0.3], c: "#c8ff6a", obj: "lapide", n: 3 }],
  uivo: [{ k: "quieto", ouve: true, nome: "Escuro", emote: "O Uivo se cala. A mata inteira se cala.", em: [0.65, 0.3], c: "#c6ff6a", vezes: 2 }],
  "boca-larga": [{ k: "escudo", nome: "O brejo ronca", emote: "Boca-Larga abre a boca e puxa o brejo inteiro.", em: [0.6, 0.3], c: "#8ac8a0" }],
  conde: [{ k: "isca", nome: "Última carga", emote: "O Conde baixa a lança para a última carga.", diz: "Por Altamonte, até o fim!", em: [0.65, 0.3], c: "#ff9a8a", obj: "estaca", n: 3 }],
};

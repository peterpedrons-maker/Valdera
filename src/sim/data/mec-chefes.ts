// FÚRIA DE CHEFE (BESTIARIO.md, "Fúria de chefe"): uma ou duas vezes por luta, quando a vida dele passa de `em`, ele parte pra cima de verdade.
// É SEMPRE luta: ou você foge de um ataque, ou você bate em alguma coisa. Nada de adivinhar lugar, decorar ordem, esperar parado ou ficar num
// círculo certo, e o chefe NUNCA para enquanto ela dura. A tela não diz o que fazer: `emote` conta o que ELE está fazendo, `nome` vai na barra dele.
export type TipoMec =
  // ---- fugir
  | "investida" // `n` corridas em linha, uma atrás da outra, mirando em você
  | "salto" // `n` saltos em cima de onde você está
  | "varre" // `n` varridas de meia sala, sempre pro seu lado, avançando
  | "puxa" // puxa você pra perto e bate em volta; `n` vezes
  | "rastro" // o chão estoura onde você pisa, sem parar, e ele continua batendo
  | "redemoinho" // ele gira e vem atrás de você
  | "bomba" // está em você: leve pra longe dele antes que estoure (ele vem atrás)
  // ---- bater
  | "escudo" // ele se fecha e continua lutando: quebre a guarda antes do fim
  | "reforco" // chama ajudantes que curam ele: derrube todos
  | "persegue"; // pegou alguma coisa e fugiu: alcance `n` vezes
export interface MecDef { k: TipoMec; nome: string; emote: string; diz?: string; em: number[]; c: string; n?: number; obj?: string; chama?: [string, number]; golpe?: string } // `golpe`: de qual golpe dele vêm a pose e o efeito (padrão: o que combina com o tipo)
export const MEC_CHEFE: Record<string, MecDef[]> = {
  // ---- cavernas do Vale
  "aranha-mae": [{ k: "reforco", nome: "Os ovos se abrem", emote: "Os ovos racham. Os filhotes correm até a Aranha-Mãe.", em: [0.6, 0.25], c: "#f4e8d0", chama: ["aranha", 2] }],
  "lobo-alfa": [{ k: "salto", nome: "Bote em cima de bote", emote: "O Lobo Alfa mostra os dentes e pula!", em: [0.6, 0.3], c: "#c8d8ff", n: 3, golpe: "rasgo" }],
  "rei-sepulto": [{ k: "varre", nome: "Ceifa real", emote: "O Rei Sepulto segura a espada com as duas mãos.", diz: "De joelhos!", em: [0.7, 0.35], c: "#9ae0ff", n: 4 }],
  // ---- mina
  pavio: [{ k: "bomba", nome: "Pavio aceso", emote: "Pavio acende o estopim e joga o barril em você!", diz: "Segura isso pra mim?", em: [0.7, 0.3], c: "#ffb04a", obj: "barril" }],
  brandao: [{ k: "rastro", nome: "O teto vem abaixo", emote: "Brandão bate a picareta no teto. As pedras começam a cair.", diz: "Estão ouvindo? É a madeira avisando.", em: [0.65, 0.3], c: "#ffc87a", golpe: "desaba" }],
  "cala-bico": [{ k: "salto", nome: "Bico e garra", emote: "O Cala-Bico sobe e mergulha, sobe e mergulha.", em: [0.7, 0.3], c: "#ffc040", n: 4 }],
  // ---- aqueduto (masmorra de grupo): o tanque leva, o grupo quebra ou foge
  "barca-viva": [{ k: "investida", nome: "Sem freio", emote: "A barca range, tomba pra frente e dispara doca afora!", em: [0.7, 0.35], c: "#ffd0a0", n: 3, golpe: "pinca" }],
  honorato: [{ k: "reforco", nome: "Chama o turno", emote: "Honorato bate a âncora no chão. O turno responde e vem fechar as feridas dele.", diz: "Todos nos seus postos!", em: [0.7, 0.4], c: "#8ad8c0", chama: ["aguadeiro", 2] }],
  // ---- celeiro
  "joao-palha": [{ k: "redemoinho", nome: "Roda de foice", emote: "João-de-Palha abre os braços e começa a girar!", diz: "Se eu não posso guardar, ninguém leva!", em: [0.6, 0.25], c: "#ff9a3a", golpe: "roda" }],
  barriguda: [{ k: "investida", nome: "Rolo compressor", emote: "A Barriguda se enrola numa bola e dispara!", em: [0.6, 0.3], c: "#e8c890", n: 3 }],
  rangel: [{ k: "escudo", nome: "Muralha", emote: "Rangel ergue o escudo e avança batendo.", diz: "Escudo na frente! Ninguém passa!", em: [0.65, 0.3], c: "#c8d8f0" }],
  // ---- cripta
  elias: [{ k: "rastro", nome: "Todas as velas", emote: "Elias solta as velas. O fogo corre pelo chão atrás de você.", diz: "Do jeito certo. Sempre do jeito certo.", em: [0.65, 0.3], c: "#ffb060", golpe: "noventa" }],
  mortalha: [{ k: "investida", nome: "Pano no vento", emote: "A Mortalha se estica e corta a cripta de ponta a ponta.", em: [0.65, 0.3], c: "#ffc070", n: 4 }],
  celestino: [{ k: "reforco", nome: "Coro completo", emote: "Celestino chama o coro. As vozes fecham as feridas dele.", diz: "Do começo. Todos juntos!", em: [0.7, 0.35], c: "#d8e0ff", chama: ["coralista", 2] }],
  honorio: [{ k: "puxa", nome: "De volta pra cova", emote: "Honório puxa a corrente do turíbulo, uma vez atrás da outra.", diz: "Ninguém sai antes da bênção.", em: [0.75, 0.45, 0.2], c: "#8ad8ff", n: 3 }],
  // ---- esconderijo
  trinco: [{ k: "investida", nome: "Porta na cara", emote: "Trinco encosta o ombro na porta e corre!", diz: "Preso é preso.", em: [0.7, 0.35], c: "#c8ccd8", n: 4 }],
  cunha: [{ k: "rastro", nome: "Chumbo quente", emote: "Cunha vira a concha e atira chumbo derretido sem parar.", diz: "Vocês todos vão virar moeda!", em: [0.65, 0.3], c: "#ff9a3a", golpe: "troco" }],
  nalva: [{ k: "persegue", nome: "Leva a caixa", emote: "Nalva agarra o contrabando e sai correndo!", diz: "Me alcança, então!", em: [0.7, 0.35], c: "#ffd890", obj: "saco", n: 5 }],
  brites: [{ k: "varre", nome: "Cobrança com juros", emote: "Brites fecha o livro e saca a lâmina.", diz: "Está tudo anotado. Agora paga.", em: [0.7, 0.4, 0.15], c: "#ffd060", n: 4, golpe: "saldo" }],
  // ---- fortim
  boldo: [{ k: "escudo", nome: "Segura o portão", emote: "Boldo arranca o portão e luta atrás dele.", diz: "Daqui… não… passa!", em: [0.65, 0.3], c: "#d8a860" }],
  sarnai: [{ k: "puxa", nome: "Laçada", emote: "Sarnai joga o fio e recolhe com força.", diz: "Este fio tem o seu nome.", em: [0.7, 0.35], c: "#ff9a4a", n: 3, golpe: "fuso" }],
  baio: [{ k: "investida", nome: "Disparada cega", emote: "Baio empina e dispara pelo pátio inteiro!", em: [0.65, 0.3], c: "#e8c890", n: 5 }],
  arslan: [{ k: "varre", nome: "Sabre sem descanso", emote: "Arslan gira o sabre e avança sem recuar.", diz: "Se ficar de pé, eu abaixo a cabeça.", em: [0.75, 0.45, 0.2], c: "#ffb070", n: 4 }],
  // ---- serraria
  tiburcio: [{ k: "puxa", nome: "Cabo de guerra", emote: "Tibúrcio agarra a serra e puxa com toda a força.", diz: "Puxa daí que eu puxo daqui!", em: [0.65, 0.3], c: "#ffe0b0", n: 3 }],
  barroso: [{ k: "investida", nome: "Estouro da boiada", emote: "Barroso baixa a cabeça e derruba o que tiver na frente.", em: [0.7, 0.4, 0.15], c: "#d8a860", n: 4 }],
  dorvalina: [{ k: "reforco", nome: "Troca da guarda", emote: "Dorvalina apita. A ronda da noite chega correndo.", diz: "Todos comigo!", em: [0.7, 0.35], c: "#ffe8a0", chama: ["vigia-dentro", 2] }],
  olegario: [{ k: "salto", nome: "Tampa de caixão", emote: "Olegário levanta a tampa e pula com ela!", diz: "Feito sob medida.", em: [0.75, 0.45, 0.2], c: "#e8c080", n: 3 }],
  // ---- casulos
  gaspar: [{ k: "puxa", nome: "Corda de sessenta passos", emote: "A corda de Gaspar chicoteia e volta trazendo você.", diz: "De costas, sempre de costas.", em: [0.7, 0.35], c: "#ffe0b0", n: 3 }],
  quirino: [{ k: "rastro", nome: "Campo armado", emote: "As armadilhas de Quirino disparam uma atrás da outra.", diz: "Eu sei onde estão. E você?", em: [0.65, 0.3], c: "#c8d0dc", golpe: "todas" }],
  rendeira: [{ k: "reforco", nome: "As filhas", emote: "A Rendeira assobia. As filhas descem pelos fios.", diz: "Venham, meninas. Venham costurar a mãe.", em: [0.75, 0.45, 0.2], c: "#e8e0ff", chama: ["aranhico", 3] }],
  leocadia: [{ k: "bomba", nome: "Flecha acesa", emote: "Leocádia crava uma flecha acesa na sua capa!", diz: "Corre. Eu gosto quando correm.", em: [0.75, 0.45, 0.2], c: "#ffd890", obj: "labareda" }],
  // ---- moinho
  balbina: [{ k: "bomba", nome: "Pó de fogo", emote: "O pó do moinho gruda em você e começa a arder!", diz: "Uma faísca basta, meu bem.", em: [0.7, 0.35], c: "#f4e8d0", obj: "" }],
  casal: [{ k: "redemoinho", nome: "Moenda", emote: "As duas mós se juntam e saem girando!", em: [0.65, 0.3], c: "#d2cdc2", golpe: "mordida" }],
  cevado: [{ k: "puxa", nome: "Boca do canal", emote: "O Cevado engole a água do canal e fecha a boca com força.", em: [0.7, 0.35], c: "#8ad0ff", n: 4, golpe: "barriga" }],
  damasia: [{ k: "varre", nome: "Manivela solta", emote: "Damásia arranca a manivela e vem pra cima.", diz: "Então aprendam a respirar aqui embaixo.", em: [0.75, 0.45, 0.2], c: "#8ae8e0", n: 4 }],
  // ---- castelo
  fabricio: [{ k: "redemoinho", nome: "Peso e medida", emote: "Fabrício segura a balança pela corrente e gira!", diz: "Vamos ver quanto você pesa!", em: [0.7, 0.35], c: "#f0c860", golpe: "giro" }],
  quadrado: [{ k: "escudo", nome: "Formação fechada", emote: "O Quadrado junta os escudos e continua marchando.", diz: "Seis vozes: “Escudo com escudo!”", em: [0.65, 0.3], c: "#a8c0f0" }],
  anselma: [{ k: "salto", nome: "Marcha forçada", emote: "Anselma bate o tambor a cada salto.", diz: "Um! Dois! Um! Dois!", em: [0.75, 0.45, 0.2], c: "#ffc890", n: 4 }],
  tomas: [
    { k: "bomba", nome: "Marcado pelo brasão", emote: "Tomás grava o brasão dele em você!", diz: "Quem carrega esse nome morre sozinho.", em: [0.8, 0.35], c: "#ff8a78", obj: "brasao" },
    { k: "varre", nome: "Pelo nome de Altamonte", emote: "Tomás larga o escudo e pega a espada com as duas mãos.", diz: "Sem tropa. Sem ponte. Só nós.", em: [0.55, 0.12], c: "#ffcf98", n: 5 },
  ],
  // ---- Poços de Ferrovale
  "dois-turnos": [{ k: "redemoinho", nome: "Hora extra", emote: "As duas cabeças gritam juntas. A viga começa a girar!", diz: "Os dois turnos! De uma vez!", em: [0.7, 0.35], c: "#ffd8a0", golpe: "hora-extra" }],
  fornalho: [{ k: "puxa", nome: "Abraço de fornalha", emote: "Fornalho lança a corrente em brasa e recolhe.", diz: "Vem cá. Aqui dentro está quentinho.", em: [0.7, 0.35], c: "#ff9a4a", n: 4, golpe: "escancara" }],
  "mil-rebites": [{ k: "investida", nome: "Trem de pernas", emote: "Mil-Rebites atravessa o salão de parede a parede.", em: [0.75, 0.45, 0.18], c: "#e8c0a0", n: 5 }],
  "dona-cinza": [
    { k: "rastro", nome: "Fogo de mil anos", emote: "Dona Cinza cospe fogo, e o chão queima atrás de você.", diz: "Quarenta passos de cobre. Eu engulo quarenta passos de cobre.", em: [0.8, 0.3], c: "#ffb060", golpe: "chove" },
    { k: "salto", nome: "Sombra de asa", emote: "Dona Cinza bate as asas e despenca em cima de você.", diz: "Corre. Eu alcanço.", em: [0.55, 0.12], c: "#ffcf90", n: 4 },
  ],
  // ---- Pedreira de Salgema
  cabrestante: [{ k: "puxa", nome: "Tem alguém na corda", emote: "O Cabrestante estica a corda e recolhe com tudo!", em: [0.7, 0.3], c: "#f0d8a0", n: 3, golpe: "ganchada" }],
  "lustre-mor": [{ k: "salto", nome: "Sem corrente", emote: "O Lustre sobe no escuro do teto e despenca!", em: [0.68, 0.28], c: "#ffd070", n: 4, golpe: "despenca" }],
  "mestre-cinzel": [{ k: "escudo", nome: "Bloco bruto", emote: "Mestre Cinzel se cobre de sal e continua batendo.", diz: "Ainda não estou pronto.", em: [0.65, 0.3], c: "#ffe8d8" }],
  esteio: [
    { k: "rastro", nome: "O teto está cedendo", emote: "O Esteio baixa os braços. O teto começa a cair atrás de você.", em: [0.8, 0.32], c: "#fff0e8", golpe: "teto" },
    { k: "varre", nome: "Dois braços livres", emote: "O Esteio descobre que os braços servem pra outra coisa!", em: [0.55, 0.12], c: "#a0ece0", n: 4, golpe: "bracada" },
  ],
  // ---- Forte dos Saqueadores
  rastrilho: [{ k: "investida", nome: "Ninguém entra", emote: "O Rastrilho se solta da parede e vem de grade aberta!", em: [0.7, 0.3], c: "#dfe4f0", n: 4, golpe: "fecha" }],
  "mae-jarras": [{ k: "reforco", nome: "Levanta, filharada", emote: "A Mãe bate a colher. As jarras da parede descem!", diz: "Vem, vem com a mãe!", em: [0.68, 0.3], c: "#e8b48a", chama: ["canequinho", 4] }],
  farda: [
    { k: "varre", nome: "Revista de tropa", emote: "A Farda bate os calcanhares que não tem e avança de sabre!", diz: "Botão frouxo. Botão frouxo. Botão frouxo!", em: [0.72, 0.22], c: "#eaf4ff", n: 4, golpe: "sabrada" },
    { k: "persegue", nome: "O caneco é do rei", emote: "A Farda agarra o seu cantil e sai marchando.", diz: "Confiscado!", em: [0.45], c: "#a8f0f4", obj: "saco", n: 4 },
  ],
  "a-sede": [
    { k: "rastro", nome: "O chão seca onde você pisa", emote: "A Sede encosta na pedra. O chão racha atrás de você.", em: [0.8, 0.32], c: "#ffb070", golpe: "racha" },
    { k: "puxa", nome: "Vinte e sete bocas", emote: "A Sede abre os braços e puxa toda a água da sala.", em: [0.55, 0.12], c: "#8ae8f0", n: 3, golpe: "aspira" },
  ],
  // ---- chefes de mapa
  varro: [{ k: "persegue", nome: "Mão leve", emote: "Varro agarra uma bolsa e sai correndo!", diz: "Tchau, trouxa!", em: [0.6, 0.25], c: "#ffd84a", obj: "saco", n: 5 }],
  capataz: [{ k: "puxa", nome: "Grilhão", emote: "O Capataz estala o grilhão e arrasta você de volta.", diz: "Ninguém larga o serviço!", em: [0.65, 0.3], c: "#c8d0da", n: 3 }],
  "coveiro-mor": [{ k: "rastro", nome: "Sete palmos", emote: "Mãos saem da terra atrás de cada passo seu.", diz: "Uma cova pra cada pegada.", em: [0.65, 0.3], c: "#c8ff6a", golpe: "enterro" }],
  uivo: [{ k: "salto", nome: "Caçada no escuro", emote: "O Uivo some e cai de novo, cada vez mais perto.", em: [0.65, 0.3], c: "#c6ff6a", n: 4 }],
  "boca-larga": [{ k: "puxa", nome: "O brejo inteiro", emote: "Boca-Larga suga a água e fecha a boca com um estalo.", em: [0.6, 0.3], c: "#8ac8a0", n: 3 }],
  galhada: [
    { k: "rastro", nome: "A raiz sabe onde você pisa", emote: "O Galhada enfia o pé na terra. O chão começa a se mexer.", em: [0.68, 0.24], c: "#a8d86a", golpe: "raizes" },
    { k: "varre", nome: "Vendaval de outono", emote: "O Galhada abre os braços e varre a clareira inteira!", diz: "Quem deixou vocês entrarem?", em: [0.42], c: "#ffc890", n: 4, golpe: "chicote" },
  ],
  "rainha-sal": [
    { k: "varre", nome: "Ressaca", emote: "A Rainha do Sal ergue a âncora com as duas mãos e avança!", diz: "Eu pedi com educação.", em: [0.72, 0.2], c: "#a8e4f0", n: 4, golpe: "ancora" },
    { k: "rastro", nome: "O sal sobe atrás de você", emote: "A Rainha crava a âncora. O sal cresce debaixo dos seus pés.", em: [0.45], c: "#ffd8e4", golpe: "estatua" },
  ],
  "olho-branco": [
    { k: "investida", nome: "Eu te ouvi", emote: "Olho Branco vira a orelha pra você e corre de braço aberto!", diz: "Fica! Fica aí que eu te pego!", em: [0.72, 0.2], c: "#cfe8ff", n: 4, golpe: "abraca" },
    { k: "rastro", nome: "A serra escuta", emote: "Olho Branco bate o pé. Cada passo seu solta neve lá de cima.", em: [0.45], c: "#ffffff", golpe: "bolas" },
  ],
  khaled: [
    { k: "varre", nome: "Duas lâminas", emote: "Khaled puxa as lâminas da Samira e vem sem recuar.", diz: "Ela nunca usou. Eu uso por ela.", em: [0.78, 0.22], c: "#ffb8a0", n: 5, golpe: "cortes" },
    { k: "salto", nome: "A marreta do Tarik", emote: "Khaled levanta a marreta do irmão e pula!", diz: "O Tarik não falava. Escuta.", em: [0.5], c: "#a8e4e8", n: 4, golpe: "marreta" },
  ],
  broca: [{ k: "investida", nome: "Rotação máxima", emote: "A Broca acelera e sai furando tudo em linha reta.", em: [0.7, 0.4, 0.15], c: "#ffb070", n: 5 }],
  conde: [{ k: "investida", nome: "Última carga", emote: "O Conde baixa a lança para a última carga.", diz: "Por Altamonte, até o fim!", em: [0.65, 0.3], c: "#ff9a8a", n: 4 }],
};

// MECÂNICA DE CHEFE (BESTIARIO.md, "Mecânica de chefe"): a hora em que não basta sair do vermelho, é preciso entender o que ele faz.
// Cada uma sai da história do dono. `faz` é a ordem que aparece na tela: curta, no imperativo, dizendo o que salva. `em`: com quanto de vida acontece.
// Errar dói conforme o nível (`peso` em sim/mec-chefe.ts): no começo ensina, da Fortaleza pra frente derruba.
export type TipoMec =
  | "abrigo" // a sala inteira explode, menos o círculo certo. `n`: quantos aparecem (só um aguenta). `vezes`: muda de lugar tantas vezes. `cola`: o lugar certo é junto dele
  | "acompanha" // o lugar seguro anda, e você anda com ele
  | "bomba" // está em você: quanto mais gente perto na hora, pior. O chefe conta por dois
  | "quieto" // quem se mexe apanha. `vezes`: quantas vezes seguidas
  | "escudo" // ele se fecha e prepara: quebre antes do fim. `cura`: se der tempo, em vez de explodir ele se recupera
  | "pisa" // pise em todos antes do fim. `ordem`: na ordem dos números
  | "foge" // está preso nele: afaste-se até arrebentar
  | "isca"; // ele corre atrás de você: faça ele bater no poste
export interface MecDef { k: TipoMec; nome: string; faz: string; diz: string; em: number[]; c: string; obj?: string; n?: number; vezes?: number; cola?: boolean; ordem?: boolean; cura?: number; chama?: [string, number]; bem?: string }
export const MEC_CHEFE: Record<string, MecDef[]> = {
  // ---- cavernas do Vale: uma vez só, com folga
  "aranha-mae": [{ k: "pisa", nome: "Os ovos vão abrir", faz: "Pise nos três ovos antes que abram!", diz: "Alguma coisa se mexe dentro dos ovos.", em: [0.6, 0.25], c: "#f4e8d0", obj: "ovo", n: 3, chama: ["aranha", 3], bem: "Nenhum abriu!" }],
  "lobo-alfa": [{ k: "quieto", nome: "O faro", faz: "Ele caça o que corre. NÃO SE MEXA!", diz: "O lobo para e levanta o focinho.", em: [0.6, 0.3], c: "#c8d8ff", vezes: 1, bem: "Ele perdeu você." }],
  "rei-sepulto": [{ k: "abrigo", nome: "Os mortos levantam", faz: "Entre no círculo de luz!", diz: "Venham todos. Tem lugar embaixo da terra.", em: [0.7, 0.35], c: "#9ae0ff", n: 1, bem: "A luz segurou." }],
  // ---- mina, celeiro, cripta
  pavio: [{ k: "bomba", nome: "Pavio aceso", faz: "A bomba está em você: corra pra LONGE dele!", diz: "Segura isso pra mim?", em: [0.7, 0.3], c: "#ffb04a", obj: "barril", bem: "Explodiu sozinha." }],
  brandao: [{ k: "abrigo", nome: "O teto vem abaixo", faz: "Fique na escora que não quebrar!", diz: "Estão ouvindo? É a madeira avisando.", em: [0.65, 0.3], c: "#ffc87a", obj: "estaca", n: 3, bem: "A escora aguentou." }],
  "cala-bico": [{ k: "quieto", nome: "Silêncio", faz: "Quando o vermelho acender, NÃO SE MEXA!", diz: "O corvo inclina a cabeça e escuta.", em: [0.7, 0.3], c: "#ffc040", vezes: 2, bem: "Nem um pio." }],
  "joao-palha": [{ k: "pisa", nome: "Fogo no palheiro", faz: "Apague os três focos: pise em cima!", diz: "Se eu não posso guardar, ninguém leva!", em: [0.6, 0.25], c: "#ff9a3a", obj: "labareda", n: 3, bem: "O celeiro está salvo." }],
  barriguda: [{ k: "escudo", nome: "Hora de comer", faz: "Ela está comendo pra se curar: BATA NELA!", diz: "A Barriguda senta e enche a boca.", em: [0.6, 0.3], c: "#e8c890", cura: 0.09, bem: "Ela engasgou!" }],
  rangel: [{ k: "escudo", nome: "Muralha", faz: "Quebre a muralha antes da ordem de fogo!", diz: "Escudos juntos! Besteiros, ao meu sinal!", em: [0.65, 0.3], c: "#c8d8f0", bem: "A muralha abriu!" }],
  elias: [{ k: "pisa", nome: "Acender as velas", faz: "Acenda as velas na ordem: 1, 2, 3!", diz: "Do jeito certo. Sempre do jeito certo.", em: [0.65, 0.3], c: "#ffe0a0", obj: "vela", n: 3, ordem: true, bem: "Acesas, e na ordem." }],
  mortalha: [{ k: "isca", nome: "Atrás da luz", faz: "Ela voa pra luz: fique ATRÁS de uma chama!", diz: "As asas viram pro fogo.", em: [0.65, 0.3], c: "#ffc070", obj: "labareda", n: 3, bem: "Queimou as asas!" }],
  celestino: [{ k: "quieto", nome: "Pausa", faz: "Na pausa ninguém respira: PARE no vermelho!", diz: "Pausa quer dizer pausa.", em: [0.7, 0.35], c: "#d8e0ff", vezes: 3, bem: "Pausa perfeita." }],
  honorio: [{ k: "abrigo", nome: "A última vela", faz: "Fique na vela que não apagar!", diz: "Uma por uma. Vamos ver a sua.", em: [0.75, 0.45, 0.2], c: "#ffe0a0", obj: "vela", n: 4, bem: "A sua ficou acesa." }],
  // ---- esconderijo e fortim
  trinco: [{ k: "foge", nome: "Algemado", faz: "Afaste-se dele até a corrente ARREBENTAR!", diz: "Preso é preso.", em: [0.7, 0.35], c: "#c8ccd8", bem: "Arrebentou!" }],
  cunha: [{ k: "pisa", nome: "Moldes abertos", faz: "Tampe os quatro moldes: pise em cima!", diz: "Quando encher, vocês todos viram moeda.", em: [0.65, 0.3], c: "#ff9a3a", obj: "chumbo", n: 4, bem: "O chumbo esfriou." }],
  nalva: [{ k: "abrigo", nome: "Na mira", faz: "Esconda-se atrás do barril!", diz: "Fica aí. Assim mesmo.", em: [0.7, 0.35], c: "#ffd890", obj: "barril", n: 1, vezes: 2, bem: "Acertou o barril." }],
  brites: [{ k: "pisa", nome: "Conferir as contas", faz: "Assine as linhas na ordem: 1, 2, 3, 4!", diz: "Uma linha fora do lugar e recomeçamos.", em: [0.7, 0.4, 0.15], c: "#ff9ab0", obj: "", n: 4, ordem: true, bem: "A conta fechou." }],
  boldo: [{ k: "escudo", nome: "Segura o portão", faz: "Derrube a porta antes que ele solte o peso!", diz: "Daqui… não… passa!", em: [0.65, 0.3], c: "#d8a860", bem: "O portão cedeu!" }],
  sarnai: [{ k: "foge", nome: "Fio atado", faz: "O fio prende você: afaste-se até ROMPER!", diz: "Este fio tem o seu nome.", em: [0.7, 0.35], c: "#ff9a4a", obj: "fio", bem: "O fio rompeu." }],
  baio: [{ k: "isca", nome: "Disparada cega", faz: "Fique ATRÁS da estaca: faça ele bater nela!", diz: "Baio raspa o casco e baixa a cabeça.", em: [0.65, 0.3], c: "#e8c890", obj: "estaca", n: 3, bem: "Em cheio na estaca!" }],
  arslan: [{ k: "abrigo", nome: "Chuva de flechas", faz: "Os arqueiros não atiram nele: COLE NELE!", diz: "Arqueiros! Tudo, menos eu!", em: [0.75, 0.45, 0.2], c: "#ffb070", obj: "flecha", cola: true, n: 1, bem: "Nem uma flecha." }],
  // ---- serraria e casulos
  tiburcio: [{ k: "escudo", nome: "Cabo de guerra", faz: "Ele puxa a serra: BATA até ele largar!", diz: "Puxa daí que eu puxo daqui!", em: [0.65, 0.3], c: "#ffe0b0", bem: "Ele largou o cabo!" }],
  barroso: [{ k: "isca", nome: "O boi e o mourão", faz: "Fique ATRÁS do mourão: ele não desvia!", diz: "Oito cangas viram pro mesmo lado.", em: [0.7, 0.4, 0.15], c: "#d8a860", obj: "estaca", n: 3, bem: "Bateu no mourão!" }],
  dorvalina: [{ k: "acompanha", nome: "Quem vem lá?", faz: "Ande DENTRO da luz do lampião!", diz: "Fora da luz é inimigo.", em: [0.7, 0.35], c: "#ffe8a0", bem: "Pode passar." }],
  olegario: [{ k: "abrigo", nome: "Tábua podre", faz: "O chão vai ceder: fique na tábua que sobrar!", diz: "Essa não presta. Nem essa. Nem essa.", em: [0.75, 0.45, 0.2], c: "#e8c080", n: 4, bem: "Tábua boa." }],
  gaspar: [{ k: "foge", nome: "Corda de sessenta passos", faz: "Afaste-se até a corda ARREBENTAR!", diz: "De costas, sempre de costas.", em: [0.7, 0.35], c: "#ffe0b0", obj: "fio", bem: "A corda arrebentou." }],
  quirino: [{ k: "pisa", nome: "Campo armado", faz: "Desarme as quatro armadilhas: pise com calma!", diz: "Eu sei onde estão. E você?", em: [0.65, 0.3], c: "#c8d0dc", obj: "armadilha", n: 4, bem: "Todas desarmadas." }],
  rendeira: [{ k: "quieto", nome: "Ela é cega", faz: "Ela ouve passo. PARE no vermelho!", diz: "Quem está aí? Vem cá, deixa eu ver com a mão.", em: [0.75, 0.45, 0.2], c: "#e8e0ff", vezes: 3, bem: "Ela não ouviu nada." }],
  leocadia: [{ k: "abrigo", nome: "Três lampiões", faz: "Corra pro lampião aceso!", diz: "Eu apago. Vocês acendem. Eu apago.", em: [0.75, 0.45, 0.2], c: "#ffd890", obj: "vela", n: 1, vezes: 3, bem: "Ela atirou no escuro." }],
  // ---- moinho e castelo
  balbina: [{ k: "bomba", nome: "Coberto de farinha", faz: "Você virou pó de fogo: saia de PERTO dela!", diz: "Uma faísca basta, meu bem.", em: [0.7, 0.35], c: "#f4e8d0", obj: "", bem: "Queimou longe de todo mundo." }],
  casal: [{ k: "abrigo", nome: "As duas se fecham", faz: "Elas esmagam tudo em volta: fique NO MEIO, junto delas!", diz: "Uma chama a outra.", em: [0.65, 0.3], c: "#d2cdc2", cola: true, n: 1, bem: "Passaram por fora." }],
  cevado: [{ k: "abrigo", nome: "Água com choque", faz: "Saia da água: suba no estrado!", diz: "Os seis bigodes estalam.", em: [0.7, 0.35], c: "#8ad0ff", n: 1, vezes: 2, bem: "Pé seco." }],
  damasia: [{ k: "acompanha", nome: "A última bolha", faz: "Fique DENTRO da bolha de ar!", diz: "Então aprendam a respirar aqui embaixo.", em: [0.75, 0.45, 0.2], c: "#8ae8e0", bem: "Ainda tem ar." }],
  fabricio: [{ k: "pisa", nome: "A balança", faz: "Pise nos pesos na ordem: 1, 2, 3!", diz: "Do menor pro maior. Todo dia do menor pro maior.", em: [0.7, 0.35], c: "#f0c860", obj: "prumo", n: 3, ordem: true, bem: "Bateu a conta!" }],
  quadrado: [{ k: "escudo", nome: "Formação fechada", faz: "Quebre a formação antes do avanço!", diz: "Seis vozes: “Ao terceiro toque!”", em: [0.65, 0.3], c: "#a8c0f0", bem: "A formação abriu!" }],
  anselma: [{ k: "quieto", nome: "Sentido!", faz: "Ande no silêncio, PARE quando o vermelho acender!", diz: "Sentido! …Descansar. …Sentido!", em: [0.75, 0.45, 0.2], c: "#ffc890", vezes: 4, bem: "Descansar." }],
  tomas: [
    { k: "bomba", nome: "Marcado pelo brasão", faz: "O brasão está em você: LONGE dele, longe de todos!", diz: "Quem carrega esse nome morre sozinho.", em: [0.8, 0.35], c: "#ff8a78", obj: "brasao", bem: "O brasão se partiu." },
    { k: "abrigo", nome: "A ponte sobe", faz: "Fique na prancha que sobrar!", diz: "Levantem a ponte! Com todo mundo em cima!", em: [0.55, 0.12], c: "#ffcf98", n: 4, bem: "A prancha segurou." },
  ],
  // ---- chefes de mapa
  varro: [{ k: "bomba", nome: "Bolsa armada", faz: "A bolsa vai explodir: LONGE dele!", diz: "Pega! É toda sua!", em: [0.6, 0.25], c: "#ffd84a", obj: "saco", bem: "Explodiu longe." }],
  capataz: [{ k: "foge", nome: "Grilhão", faz: "Afaste-se até o grilhão ARREBENTAR!", diz: "Ninguém larga o serviço!", em: [0.65, 0.3], c: "#c8d0da", bem: "Livre!" }],
  "coveiro-mor": [{ k: "pisa", nome: "Covas abertas", faz: "Tape as três covas: pise em cima!", diz: "Uma, duas, três. Uma é a sua.", em: [0.65, 0.3], c: "#c8ff6a", obj: "lapide", n: 3, bem: "Todas tapadas." }],
  uivo: [{ k: "quieto", nome: "Escuro", faz: "Ele escuta. PARE no vermelho!", diz: "O uivo para. A mata inteira para.", em: [0.65, 0.3], c: "#c6ff6a", vezes: 2, bem: "Passou por você." }],
  "boca-larga": [{ k: "escudo", nome: "O brejo ronca", faz: "Bata nele antes que ele engula tudo!", diz: "Boca-Larga abre a boca e o brejo entra.", em: [0.6, 0.3], c: "#8ac8a0", bem: "Fechou a boca!" }],
  conde: [{ k: "isca", nome: "Última carga", faz: "Fique ATRÁS do mastro: faça ele bater!", diz: "Por Altamonte, até o fim!", em: [0.65, 0.3], c: "#ff9a8a", obj: "estaca", n: 3, bem: "A lança quebrou!" }],
};

// CRIPTA DA VILA VELHA (masmorra 20–22, Baixada dos Corvos). Planta feita à mão, uma história só, de cima pra baixo:
//
//   Embaixo da igreja há uma cripta do tempo do império. Quem cuidava dela eram os Irmãos da Vela, vinte e dois, gente de
//   fora, que não entrava no livro da vila. O ofício era um só: acender uma vela por morto, com o nome, e não deixar apagar.
//   Na semana da febre o Vigário Honório desceu com eles pra rezar até passar, e trancou a grade por dentro. O combinado
//   com o sineiro eram três toques, quando acabasse. O sineiro fugiu com os outros, na mesma noite, com o filho no colo.
//   A corda apodreceu, o sino despencou e tapou a escada. Ninguém tocou.
//   A pedra do altar, aquela do âmbar, atravessa o chão da igreja e o pé dela chega até embaixo. Por isso não morreram
//   direito. A cera acabou no segundo mês: juntam o que escorre e fazem a vela de novo, e de tanto queimar a mesma cera
//   a chama ficou azul, e fria. Acenderam noventa e sete. As outras cento e quinze estão prontas, com o nome, esperando.
//   De noite alguém sobe a escada e bate no bronze com um castiçal.
//   Este mês voltou Damião, o filho do sineiro. Armou um tripé e levantou o sino.
//
// 1º andar, o trabalho: a cera, as camas, as velas. 2º, os mortos antigos e a roupa deles. 3º, o coro e quem espera o sino.
import { noMundo } from "./ilhas";
import { FS, Planta, type AndarMina, type Obra } from "./mina";

const varios = (k: Obra["k"], l: [number, number, number?, number?, string?][]): Obra[] => l.map(([x, z, n, ry, v]) => ({ k, x, z, n, ry, v }));
const W = -Math.PI / 2, E = Math.PI / 2;

// ================================================================= 1º andar: a capela de baixo
function capela(): AndarMina {
  const P = new Planta()
    .sala(18, 37, 29, 43).sala(22, 31, 25, 36) // pé da escada
    .sala(8, 27, 39, 30) // travessa
    .sala(5, 17, 16, 25).sala(10, 26, 11, 26) // cerieiro: onde se refaz a vela
    .sala(31, 17, 42, 25).sala(36, 26, 37, 26) // onde dormem
    .sala(18, 6, 29, 22).sala(23, 23, 24, 26).sala(17, 20, 17, 21).sala(30, 20, 30, 21) // sala das velas
    .sala(5, 6, 14, 13).sala(15, 9, 17, 10) // pé da torre
    .sala(33, 5, 42, 13).sala(30, 9, 32, 10); // livro e escada
  P.fecha(35, 17, 35, 19).fecha(39, 17, 39, 19); // tabiques entre as camas
  for (const z of [10, 16]) for (const x of [20, 27]) P.fecha(x, z, x, z);
  for (let x = 22; x <= 25; x++) P.open[44 * FS + x] = 2;
  return {
    sub: "A capela de baixo", levels: [20, 21], open: P.open, up: [23, 42], down: [38, 7], trilhos: [], degraus: ["desce"],
    obras: [
      { k: "escada-sino", x: 23.5, z: 43 }, { k: "grade", x: 23.5, z: 36.6 }, ...varios("cirio", [[19, 38], [28.4, 38]]), { k: "pia", x: 28.6, z: 41 }, { k: "castical-gasto", x: 20, z: 41.6 },
      ...varios("cirio", [[14, 27], [20, 27], [28, 27], [33, 27]]), { k: "banco-igreja", x: 9.4, z: 30, ry: 0 }, { k: "banco-igreja", x: 38, z: 30, ry: 0 },
      // cerieiro: a cera que escorre volta pro tacho, do tacho pro molde
      { k: "tacho", x: 8, z: 18.6 }, { k: "moldes", x: 13, z: 17.6 }, { k: "bancada-cera", x: 7, z: 23 }, { k: "aparas", x: 11.4, z: 21.6 }, { k: "aparas", x: 15, z: 24.4 }, { k: "cirio", x: 10.4, z: 17 }, { k: "caixas", x: 15.6, z: 18.4, n: 2 },
      // as camas: vinte e duas, em beliche, e o relógio de quem não vê o sol
      ...varios("catre", [[32.4, 18], [33.8, 18], [36.6, 18], [37.9, 18], [40.4, 18], [41.8, 18]]), { k: "relogio-vela", x: 38, z: 22 }, { k: "habitos", x: 41.8, z: 23, ry: W }, { k: "cirio", x: 34.4, z: 17 }, { k: "cirio", x: 39.8, z: 17 }, { k: "bau", x: 32, z: 24.4, ry: E },
      // sala das velas: de um lado as noventa e sete, acesas; do outro as que faltam
      ...varios("pilastra", [10, 16].flatMap((z) => [20, 27].map((x): [number, number] => [x, z]))),
      { k: "velario", x: 20.4, z: 6.4, n: 3 }, { k: "velario", x: 23.6, z: 6.4, n: 3 }, { k: "velario", x: 26.8, z: 6.4, n: 3 },
      ...varios("velario", [[18.4, 13, 2, E, "apagado"], [18.4, 17, 2, E, "apagado"], [28.6, 13, 2, W, "apagado"], [28.6, 17, 2, W, "apagado"]]), { k: "poca-cera", x: 23.4, z: 14, n: 1.6 }, { k: "poca-cera", x: 21, z: 20, n: 0.9 }, { k: "poca-cera", x: 27, z: 8.6, n: 1.1 },
      // pé da torre: o buraco por onde passava a corda
      { k: "corda-sino", x: 9.5, z: 9 }, { k: "banco-igreja", x: 6, z: 11, ry: E }, { k: "cirio", x: 12, z: 6 }, { k: "poca-cera", x: 12.8, z: 11.8, n: 0.7 },
      { k: "livro-velas", x: 35, z: 7 }, { k: "cirio", x: 34, z: 5 }, { k: "cirio", x: 41.4, z: 5 }, { k: "velario", x: 42, z: 10.4, n: 2, ry: W, v: "nova" },
    ],
    notas: [
      { x: 23, z: 40, titulo: "A escada", texto: "O bronze por dentro está todo amassado na altura da mão. São sessenta anos de batida, no mesmo lugar." },
      { x: 23, z: 35, titulo: "A grade", texto: "Trancada pelo lado de cá. A chave ficou na fechadura, e ninguém precisou dela." },
      { x: 9, z: 20, titulo: "Tacho", texto: "Juntam o que escorreu e derretem outra vez. É a mesma cera, desde o segundo mês." },
      { x: 38, z: 23, titulo: "Relógio de vela", texto: "Um anel por hora, vinte e quatro por vela. Ao lado, riscos de dia até o teto: pararam de contar no nono ano." },
      { x: 23, z: 9, titulo: "Noventa e sete", texto: "Uma vela pra cada morto, com o nome no pé. A chama é azul, e a mão não sente nada em cima." },
      { x: 20, z: 15, titulo: "As que faltam", texto: "Cento e quinze, novas, nunca acesas. Firmino. Rosa Salgado. Amália, 6 anos." },
      { x: 10, z: 11, titulo: "A corda", texto: "Descia da torre até aqui, pra quem quisesse tocar de baixo. Apodreceu a dois palmos do teto." },
      { x: 36, z: 9, titulo: "Livro das velas", texto: "“Primeiro dia: descemos vinte e três. O sineiro toca três vezes quando acabar.” A última linha é igual à primeira." },
    ],
    props: [{ k: "teia", x: 6, z: 6 }],
    zones: [
      { mix: [["cera-viva", 2]], x: 24, z: 29 }, { mix: [["traca-mortalha", 3]], x: 12, z: 29 }, { mix: [["irmao-vela", 1], ["cera-viva", 1]], x: 34, z: 28 },
      { mix: [["cera-viva", 2], ["irmao-vela", 1]], x: 12, z: 22 }, { mix: [["irmao-vela", 2]], x: 36, z: 22 }, { mix: [["traca-mortalha", 4]], x: 9, z: 11 },
      { mix: [["irmao-vela", 1], ["cera-viva", 2]], x: 38, z: 11 },
      { mix: [["elias", 1]], x: 24, z: 13, levels: [20, 20], boss: true },
    ],
  };
}

// ================================================================= 2º andar: as famílias
function familias(): AndarMina {
  const P = new Planta()
    .sala(34, 5, 42, 13) // pé da escada
    .sala(6, 8, 33, 10) // galeria de cima, com os jazigos na parede
    .sala(8, 12, 14, 17).sala(10, 11, 11, 11).sala(18, 12, 24, 17).sala(20, 11, 21, 11).sala(28, 12, 33, 17).sala(30, 11, 31, 11) // capelas de família
    .sala(4, 8, 6, 23).sala(20, 18, 21, 19) // descida do oeste e o atalho pela capela do meio
    .sala(7, 20, 41, 22) // galeria de baixo
    .sala(4, 24, 9, 40).sala(10, 33, 12, 34) // ossário
    .sala(37, 26, 43, 40).sala(39, 23, 40, 25).sala(35, 33, 36, 34) // arcas de pano
    .sala(13, 26, 34, 41).sala(23, 23, 24, 25); // rouparia
  P.fecha(11, 14, 11, 15).fecha(21, 14, 21, 15).fecha(30, 14, 30, 15); // túmulo no meio de cada capela
  for (const [x, z] of [[17, 30], [30, 30], [17, 37], [30, 37]]) P.fecha(x, z, x, z);
  return {
    sub: "As famílias · 1º subsolo", levels: [20, 22], open: P.open, up: [38, 7], down: [24, 39], trilhos: [], degraus: ["sobe", "desce"],
    obras: [
      { k: "cirio", x: 35, z: 5 }, { k: "cirio", x: 41, z: 5 }, { k: "cirio", x: 35, z: 12.6 }, { k: "cirio", x: 41, z: 12.6 },
      ...varios("jazigo", [[9, 8, 3], [14, 8, 3], [19, 8, 3, 0, "aberto"], [24, 8, 3], [29, 8, 3, 0, "aberto"]]), ...varios("cirio", [[11.5, 8], [21.5, 8], [31.6, 8]]),
      // três capelas: quem mandava, quem tinha terra, quem criava corvo
      { k: "tumulo", x: 11, z: 14.5, v: "cavaleiro" }, { k: "tumulo", x: 21, z: 14.5, v: "vazio" }, { k: "tumulo", x: 30, z: 14.5, v: "dama" },
      ...varios("cirio", [[8.6, 12], [18.6, 12], [28.6, 12]]), { k: "banco-igreja", x: 13, z: 16.8, ry: Math.PI }, { k: "banco-igreja", x: 23, z: 16.8, ry: Math.PI }, { k: "gaiola", x: 32.6, z: 12.8 },
      ...varios("jazigo", [[10, 20, 3], [16, 20, 3, 0, "aberto"], [27, 20, 3], [32, 20, 3], [37, 20, 3, 0, "aberto"]]), ...varios("cirio", [[13, 20], [24.6, 20], [34.6, 20]]),
      // ossário: quando faltava lugar, juntavam os mais velhos
      { k: "ossario", x: 6.5, z: 24, n: 4 }, { k: "ossario", x: 4.2, z: 30, n: 3, ry: E }, { k: "ossario", x: 4.2, z: 36, n: 3, ry: E }, { k: "cirio", x: 9, z: 24 }, { k: "poca-cera", x: 7, z: 33, n: 0.9 },
      // arcas: a roupa de domingo de trezentos anos, guardada com cânfora até a cânfora acabar
      { k: "arca-pano", x: 38.4, z: 27.4 }, { k: "arca-pano", x: 41.6, z: 27.4, v: "aberta" }, { k: "arca-pano", x: 42.4, z: 32, ry: W, v: "aberta" }, { k: "mortalhas", x: 40, z: 36, n: 2 }, { k: "cirio", x: 40, z: 26 }, { k: "casulo", x: 42.6, z: 38.4, n: 1 },
      // rouparia: aqui vestiam os mortos. Alguma coisa comeu a roupa e fez outra
      ...varios("pilastra", [[17, 30], [30, 30], [17, 37], [30, 37]]), { k: "mesa-lavar", x: 23.5, z: 28 }, { k: "mortalhas", x: 16, z: 26.6, n: 3 }, { k: "mortalhas", x: 31, z: 26.6, n: 3 }, ...varios("casulo", [[14, 32, 1.3], [33.4, 31, 1.1], [14.4, 39.6, 1.5], [33, 40, 1.4], [18.6, 40.4, 0.8], [29, 40.6, 0.9]]),
      { k: "cirio", x: 20, z: 26 }, { k: "cirio", x: 27, z: 26 }, ...varios("cirio", [[13.6, 35.4], [33.6, 35.6], [17.2, 31.2], [30.4, 38.2], [24, 41]]), { k: "casulo", x: 31, z: 34, n: 0.7 }, { k: "aparas", x: 26, z: 33, v: "pano" }, { k: "aparas", x: 20, z: 35, v: "pano" },
    ],
    notas: [
      { x: 14, z: 10, titulo: "Jazigos", texto: "Trezentos anos de Vila Velha, por ordem de chegada. As tampas quebradas foram quebradas pelo lado de dentro." },
      { x: 9, z: 15, titulo: "Capela do intendente", texto: "O cavaleiro de pedra está deitado com a espada no peito. O pó em volta foi varrido por uma capa." },
      { x: 19, z: 15, titulo: "Túmulo vazio", texto: "A almofada de pedra ainda tem a marca da cabeça. Quem estava deitado aí era de pedra também." },
      { x: 32, z: 15, titulo: "Capela do criador", texto: "“Trezentos filhos, todos pretos.” Penduraram uma gaiola no lugar da coroa de flor." },
      { x: 7, z: 27, titulo: "Ossário", texto: "Os crânios têm nome a tinta na testa. Alguém repintou os que tinham apagado, com letra de velho." },
      { x: 40, z: 29, titulo: "Arcas", texto: "Roupa de domingo, dobrada com cânfora. Do lado de dentro da tampa só sobrou o cheiro." },
      { x: 23, z: 29, titulo: "Mesa de vestir", texto: "Linha, agulha e o último botão pregado pela metade. As mortalhas do varal têm buraco do tamanho de um punho." },
    ],
    props: [{ k: "osso", x: 8, z: 31 }, { k: "osso", x: 5, z: 38 }, { k: "teia", x: 7, z: 24 }, { k: "teia", x: 15, z: 26 }, { k: "teia", x: 33, z: 12 }],
    zones: [
      { mix: [["finado", 2]], x: 27, z: 9 }, { mix: [["finado", 2], ["irmao-vela", 1]], x: 15, z: 9 }, { mix: [["jacente", 1]], x: 9, z: 16 }, { mix: [["jacente", 1], ["finado", 1]], x: 23, z: 15 }, { mix: [["finado", 3]], x: 32, z: 16 },
      { mix: [["finado", 2], ["traca-mortalha", 2]], x: 29, z: 21 }, { mix: [["irmao-vela", 1], ["finado", 2]], x: 13, z: 21 }, { mix: [["finado", 3], ["cera-viva", 1]], x: 7, z: 29 }, { mix: [["traca-mortalha", 5]], x: 40, z: 31 },
      { mix: [["mortalha", 1]], x: 24, z: 33, levels: [21, 21], boss: true },
    ],
  };
}

// ================================================================= 3º andar: o coro
function coro(): AndarMina {
  const P = new Planta()
    .sala(19, 37, 29, 43).sala(22, 34, 25, 36) // pé da escada
    .sala(11, 21, 36, 33) // o coro
    .sala(4, 22, 8, 31).sala(9, 26, 10, 27) // sala dos foles
    .sala(39, 22, 43, 31).sala(37, 26, 38, 27) // refeitório
    .sala(13, 18, 14, 20).sala(33, 18, 34, 20) // as duas passagens, uma de cada lado do órgão
    .sala(7, 4, 40, 17); // a nave do altar
  P.fecha(18, 21, 29, 22); // o órgão
  P.fecha(12, 25, 13, 25).fecha(12, 28, 13, 28).fecha(34, 25, 35, 25).fecha(34, 28, 35, 28);
  for (const z of [8, 13]) for (const x of [12, 18, 29, 35]) P.fecha(x, z, x, z);
  P.fecha(22, 4, 25, 5); // o pé do altar
  return {
    sub: "O coro · 2º subsolo", levels: [21, 22], open: P.open, up: [24, 40], down: null, trilhos: [], degraus: ["sobe"],
    obras: [
      { k: "cirio", x: 20, z: 37 }, { k: "cirio", x: 28, z: 37 }, { k: "banco-igreja", x: 20, z: 41, ry: E }, { k: "banco-igreja", x: 28.4, z: 41, ry: W },
      // o coro: duas alas de cadeiras, o órgão no fundo e a estante do regente
      { k: "orgao", x: 23.5, z: 21.6 }, { k: "estante", x: 23.5, z: 27.6 }, ...varios("cadeiral", [[12.4, 25, 0, E], [12.4, 28.4, 0, E], [34.6, 25, 0, W], [34.6, 28.4, 0, W]]), ...varios("cirio", [[16, 21], [31.4, 21], [11.6, 32.6], [35.6, 32.6], [15, 26.8], [32, 26.8], [20.6, 32.6], [26.4, 32.6]]), { k: "partituras", x: 19, z: 30.4 }, { k: "partituras", x: 28.6, z: 26 },
      { k: "foles", x: 6, z: 24.4 }, { k: "foles", x: 6, z: 28.6 }, { k: "cirio", x: 6, z: 22 },
      // refeitório: vinte e três lugares, prato limpo
      { k: "mesa-irmaos", x: 41, z: 26.5 }, { k: "cirio", x: 41, z: 22 }, { k: "habitos", x: 43.2, z: 30, ry: W },
      // a nave: o pé da pedra do altar fura o teto e desce até o chão. É ele que não deixa ninguém ir embora
      { k: "pe-altar", x: 23.5, z: 5 }, ...varios("pilastra", [8, 13].flatMap((z) => [12, 18, 29, 35].map((x): [number, number] => [x, z]))),
      ...varios("velario", [[17, 4.4, 3], [30, 4.4, 3]]), ...varios("velario", [[8, 8, 2, E, "apagado"], [8, 13, 2, E, "apagado"], [39.4, 8, 2, W, "apagado"], [39.4, 13, 2, W, "apagado"]]), ...varios("banco-igreja", [[21, 12.6], [26, 12.6], [21, 15], [26, 15]]), ...varios("cirio", [[10, 4], [37, 4], [16, 17.2], [31, 17.2], [20, 10], [27, 10], [23.5, 16.6], [10, 16.6], [37, 16.6]]), { k: "poca-cera", x: 23.6, z: 9, n: 1.8 }, { k: "poca-cera", x: 15, z: 11, n: 1 }, { k: "poca-cera", x: 33, z: 10.6, n: 1.1 },
    ],
    notas: [
      { x: 23, z: 36, titulo: "Aviso", texto: "Riscado na ombreira: “Silêncio depois do sino”. Não houve sino, então não houve silêncio." },
      { x: 24, z: 29, titulo: "Estante do regente", texto: "A folha gastou no lugar da mão. Há sessenta anos que cantam a mesma página." },
      { x: 7, z: 27, titulo: "Foles", texto: "Dois homens por turno. O couro foi remendado com hábito, e o hábito com couro." },
      { x: 40, z: 29, titulo: "Refeitório", texto: "Vinte e três pratos, lavados. A última refeição foi no quadragésimo dia, e ainda põem a mesa." },
      { x: 23, z: 8, titulo: "O pé do altar", texto: "A pedra dos mineiros desce inteira, do altar lá de cima até aqui. No meio, um polegar de âmbar, e está morno." },
      { x: 10, z: 11, titulo: "As que faltam", texto: "Conferiram o pavio de cada uma. Alguém espana todo dia." },
    ],
    props: [],
    zones: [
      { mix: [["irmao-vela", 1], ["finado", 2]], x: 27, z: 41 }, { mix: [["coralista", 2], ["finado", 1]], x: 15, z: 31 }, { mix: [["coralista", 2], ["jacente", 1]], x: 32, z: 31 },
      { mix: [["cera-viva", 3]], x: 7, z: 30 }, { mix: [["irmao-vela", 1], ["coralista", 1]], x: 40, z: 23 },
      { mix: [["jacente", 2]], x: 11, z: 16 }, { mix: [["irmao-vela", 2], ["coralista", 1]], x: 37, z: 15 },
      { mix: [["celestino", 1]], x: 23, z: 25, levels: [21, 21], boss: true }, { mix: [["honorio", 1]], x: 23, z: 8, levels: [22, 22], boss: true },
    ],
  };
}
export const CRIPTA_ANDARES: (() => AndarMina)[] = [capela, familias, coro];
export const CRIPTA_ENTRADA: [number, number] = noMundo("baixada", -27, -43); // embaixo do sino, ao lado da torre

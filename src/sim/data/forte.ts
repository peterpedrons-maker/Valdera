// FORTE DOS SAQUEADORES (masmorra 47–50, Garganta dos Saqueadores). Masmorra de CRIATURA: gente, só o que ficou da roupa dela.
// Planta feita à mão, uma história só, de cima pra baixo:
//
//   A Coroa ergueu o forte pra vigiar as tampas dos poços. Vinte e sete soldados, meio caneco por dia. O comandante assinava o caneco.
//   Os poços nunca secaram: ninguém manda a água parar. Tampados em cima, abriram embaixo. O comandante descobriu cedo, cavou, e juntou as
//   quatro águas numa cisterna só, debaixo do quartel. Pôs uma porta, uma tranca, e não contou pra ninguém. Tinha um relatório pra fazer.
//   Os homens dormiam em cima de um lago e sonhavam com água. Uma sede daquele tamanho, toda noite, no mesmo lugar, junta. Um dia ela
//   estava em pé no meio da cisterna, com a mão estendida. Não tem boca. Ninguém lembrou de sonhar com a boca.
//   Quando Khaled bateu no portão com água nas costas, os soldados beberam e foram embora a pé. O comandante saiu pela janela, sem as botas.
//   A armadura dele ficou, porque armadura não tem medo. As jarras do depósito, trinta anos em pé esperando que alguém enchesse, cansaram.
//   E o portão, que ouviu “abram, que eu trouxe água”, não obedece mais a ninguém: já deixou passar a única pessoa que queria.
//
// 1º andar: o pátio do meio caneco. 2º: o depósito das jarras e a casa das rodas. 3º: a cisterna, cheia até a borda, e quem está em pé nela.
// Cores: barro e sol em cima; barro molhado e verdete no meio; embaixo, turquesa de água parada, e a luz que vem dela.
import { noMundo } from "./ilhas";
import { FS, Planta, type AndarMina, type Obra } from "./mina";

const W = Math.PI / 2;
const varios = (k: Obra["k"], l: [number, number, number?, number?, string?][]): Obra[] => l.map(([x, z, n, ry, v]) => ({ k, x, z, n, ry, v }));
// o que é sólido e fica solto na sala fecha o quadrado (largura, fundo). O que está na parede ou no chão não entra aqui
const SOLIDO: Partial<Record<Obra["k"], [number, number]>> = {
  "mesa-caneco": [3, 1], "fila-risca": [0, 0], "poco-seco": [3, 3], "catre-sede": [1, 2], "formao-rancho": [3, 1], "mesa-rancho": [3, 1], "caldeirao-vazio": [1, 1], "boneco-cobrador": [1, 1], "carroca-dagua": [2, 3], "palanque": [3, 2], "brasa-forte": [1, 1],
  "jarrao": [1, 1], "jarra-quebrada": [1, 1], "torno-oleiro": [2, 1], "forno-jarra": [3, 2], "nora": [2, 3], "tina-verdete": [2, 1], "canga-jarra": [2, 1], "mesa-comandante": [3, 1], "arca-relatorio": [2, 1], "mancebo-farda": [1, 1], "cama-comandante": [2, 3],
  "coluna-cisterna": [1, 1], "registro-poco": [2, 1], "mao-pedra": [1, 1], "barca-cisterna": [2, 3],
};
function trava(a: AndarMina): AndarMina {
  for (const o of a.obras) {
    const q = SOLIDO[o.k];
    if (!q || !q[0]) continue;
    const vira = Math.abs(Math.sin(o.ry ?? 0)) > 0.7, w = vira ? q[1] : q[0], d = vira ? q[0] : q[1], x0 = Math.round(o.x - (w - 1) / 2), z0 = Math.round(o.z - (d - 1) / 2);
    for (let z = z0; z < z0 + d; z++) for (let x = x0; x < x0 + w; x++) if (a.open[z * FS + x] === 1) a.open[z * FS + x] = 2;
  }
  return a;
}

// ================================================================= 1º andar: o pátio do meio caneco
function patio(): AndarMina {
  const P = new Planta()
    .sala(19, 36, 29, 43) // atrás do portão
    .sala(23, 33, 25, 35)
    .sala(10, 17, 38, 32) // o pátio, a céu aberto
    .sala(3, 22, 7, 38).sala(8, 26, 9, 28) // o alojamento, comprido
    .sala(41, 20, 45, 38).sala(39, 26, 40, 28) // o rancho
    .sala(4, 5, 18, 14).sala(12, 15, 14, 16) // a sala do caneco
    .sala(24, 4, 43, 13).sala(31, 14, 33, 16) // a cavalariça e a rampa
    .sala(19, 8, 23, 10);
  return {
    sub: "O pátio do meio caneco · 1º andar", levels: [47, 48], open: P.open, up: [24, 42], down: [40, 7], trilhos: [], degraus: ["desce"], ceu: [[10, 17, 38, 32], [19, 36, 29, 43]], vao: [[22, 43, 26, 46]],
    obras: [
      // atrás do portão: a tranca no chão, e o balde de quem bateu
      { k: "tranca-chao", x: 21.4, z: 40.6, ry: 0.3 }, { k: "balde-khaled", x: 26.8, z: 40.4 }, { k: "bandeira-coroa", x: 19, z: 37.6, ry: W }, { k: "bandeira-coroa", x: 29, z: 37.6, ry: -W, n: 1 }, { k: "brasa-forte", x: 20, z: 42.4 }, { k: "brasa-forte", x: 28.4, z: 42.4 },
      // o pátio: a fila riscada no chão, a mesa onde se media, o poço seco que nunca foi poço
      { k: "fila-risca", x: 24, z: 26, n: 27 }, { k: "mesa-caneco", x: 24, z: 19 }, { k: "palanque", x: 30, z: 19 }, { k: "poco-seco", x: 15, z: 27 }, { k: "carroca-dagua", x: 34.6, z: 29 }, ...varios("boneco-cobrador", [[12, 20, 0], [36, 21, 1], [19, 31, 2]]), ...varios("lanceiro-parede", [[14, 17], [34, 17, 1]]),
      ...varios("brasa-forte", [[11, 31.4], [37.4, 31.4], [11, 18.4]]), ...varios("varal-seco", [[17, 22.4], [30.6, 24, 1]]), { k: "bota-sozinha", x: 21, z: 23 },
      // o alojamento: vinte e sete catres, e a parede riscada na altura da boca
      ...varios("catre-sede", [[3.4, 23.4, 0], [3.4, 26.8, 1], [3.4, 30.2, 2], [3.4, 33.6, 0], [3.4, 37, 1], [7, 31.4, 2], [7, 35, 0]]), ...varios("lingua-parede", [[5, 22], [6.6, 22, 1]]), { k: "candeia-forte", x: 3, z: 25, ry: W }, { k: "candeia-forte", x: 3, z: 35, ry: W }, { k: "canecos-fila", x: 7.6, z: 24, ry: -W },
      // o rancho: panela sem caldo, e a concha de cobre
      { k: "formao-rancho", x: 43, z: 20.8 }, { k: "caldeirao-vazio", x: 44.4, z: 24 }, ...varios("mesa-rancho", [[43, 28.4, 0], [43, 32, 1]]), { k: "concha-cobre", x: 41.4, z: 20 }, { k: "candeia-forte", x: 45, z: 30, ry: -W }, { k: "sal-tina", x: 44.4, z: 36.6 }, { k: "candeia-forte", x: 43, z: 38, n: 1, ry: Math.PI },
      // a sala do caneco: a prova, o livro e o cadeado
      { k: "balcao-medida", x: 11, z: 8 }, { k: "livro-caneco", x: 7, z: 6 }, ...varios("prateleira-caneco", [[6, 5], [10, 5, 1], [15, 5]]), { k: "cano-escuta-agua", x: 17.6, z: 6 }, { k: "candeia-forte", x: 4, z: 10, ry: W }, { k: "candeia-forte", x: 18, z: 12.6, ry: -W }, { k: "tapete-rei", x: 11, z: 11.6 },
      // a cavalariça: as bestas foram embora com os soldados. Ficou a rampa de descer pedra, larga demais pra pedra
      ...varios("baia-besta", [[26.4, 4], [31, 4, 1], [35.4, 4, 2]]), { k: "cocho-seco", x: 29, z: 12.4 }, { k: "carroca-dagua", x: 26, z: 10.4, ry: W, n: 1 }, { k: "marca-roda", x: 37, z: 9, n: 6 }, { k: "candeia-forte", x: 33, z: 4 }, { k: "candeia-forte", x: 42.4, z: 4 }, { k: "jarra-quebrada", x: 42, z: 12 }, { k: "jarra-quebrada", x: 25, z: 5.4, n: 1 },
    ],
    notas: [
      { x: 26, z: 39, titulo: "Um balde", texto: "Vazio, virado pra cima. Do lado, vinte e sete canecos largados de qualquer jeito. É a única coisa sem fila neste forte." },
      { x: 22, z: 39, titulo: "A tranca", texto: "Tirada por dentro, com pressa. Tem marca de vinte mãos." },
      { x: 24, z: 28, titulo: "A fila", texto: "Vinte e sete riscos no chão, um por homem. O da frente está gasto. O último está gasto também, de quem voltava pro fim." },
      { x: 24, z: 21, titulo: "Mesa do caneco", texto: "Meio caneco, de manhã. A risca do meio foi refeita três vezes, cada vez um dedo mais embaixo." },
      { x: 15, z: 30, titulo: "O poço do pátio", texto: "Dois palmos de fundo e tijolo embaixo. É de enfeite. Foi feito pra ninguém perguntar." },
      { x: 5, z: 24, titulo: "Riscos na parede", texto: "Na altura da boca, a pedra está lambida. De noite ela sua um pouco. Eles achavam que era orvalho." },
      { x: 43, z: 30, titulo: "A concha", texto: "De cobre, funda. O cozinheiro raspava a panela com ela e fingia que servia." },
      { x: 10, z: 10, titulo: "Livro do caneco", texto: "“Dia 4.112. Meio caneco. Reclamações: nenhuma.” A mesma linha, desde o dia 1." },
      { x: 16, z: 8, titulo: "Um cano na parede", texto: "Encoste o ouvido. Faz glu." },
      { x: 38, z: 9, titulo: "Marca de roda", texto: "Fundas, descendo. Desceram pesadas de pedra, e subiram pingando." },
    ],
    props: [{ k: "osso", x: 13, z: 30 }, { k: "osso", x: 33, z: 23 }, { k: "teia", x: 17, z: 13 }],
    zones: [
      { mix: [["guarda-barro", 2]], x: 24, z: 30 }, { mix: [["sedento", 2], ["guarda-barro", 1]], x: 33, z: 25 }, { mix: [["canequinho", 4]], x: 17, z: 23 }, { mix: [["sedento", 3]], x: 5, z: 29 }, { mix: [["sedento", 1], ["canequinho", 3]], x: 5, z: 36 },
      { mix: [["canequinho", 4]], x: 42, z: 26 }, { mix: [["guarda-barro", 1], ["sedento", 2]], x: 42, z: 35 }, { mix: [["guarda-barro", 2], ["canequinho", 2]], x: 11, z: 12 }, { mix: [["carregador-barro", 1]], x: 28, z: 9 }, { mix: [["carregador-barro", 1], ["guarda-barro", 1]], x: 38, z: 11 },
      { mix: [["rastrilho", 1]], x: 24, z: 24, levels: [47, 47], boss: true },
    ],
  };
}

// ================================================================= 2º andar: o depósito das jarras
function jarras(): AndarMina {
  const P = new Planta()
    .sala(36, 34, 44, 42) // o pé da rampa
    .sala(33, 37, 35, 39)
    .sala(12, 27, 32, 43) // o depósito
    .sala(5, 33, 9, 42).sala(10, 36, 11, 38) // a olaria
    .sala(20, 23, 22, 26)
    .sala(6, 6, 30, 22) // a casa das rodas
    .sala(31, 13, 33, 15)
    .sala(34, 5, 44, 21) // o quarto do comandante
    .sala(38, 22, 40, 26).sala(36, 27, 44, 30); // a janela por onde ele saiu
  P.fecha(12, 11, 24, 13); // o canal, cheio
  for (let x = 17; x <= 19; x++) for (let z = 11; z <= 13; z++) P.open[z * FS + x] = 1; // a tábua de atravessar
  return {
    sub: "O depósito das jarras · 2º andar", levels: [48, 49], open: P.open, up: [41, 41], down: [8, 8], trilhos: [], degraus: ["sobe", "desce"], agua: [[12, 11, 16, 13], [20, 11, 24, 13]],
    obras: [
      { k: "candeia-forte", x: 40, z: 34 }, { k: "marca-roda", x: 40, z: 38, n: 4, ry: W }, { k: "jarrao", x: 37, z: 35 }, { k: "jarrao", x: 43.4, z: 35.4, n: 1 }, { k: "canga-jarra", x: 37, z: 41.4 }, { k: "pinga-teto", x: 42.6, z: 38 },
      // o depósito: trezentas jarras em fila, todas vazias, todas com número. Algumas viradas pra porta
      ...varios("jarrao", [[14, 29, 0], [16, 29, 1], [18, 29, 2], [26, 29, 0], [28, 29, 1], [30, 29, 2], [14, 33, 2], [16, 33, 0], [28, 33, 2], [30, 33, 1], [14, 37, 1], [30, 37, 0], [14, 41, 0], [16, 41, 2], [18, 41, 1], [26, 41, 1], [28, 41, 0], [30, 41, 2]]),
      ...varios("jarrao-parede", [[13, 27, 6], [21, 27, 6], [29, 27, 5]]), ...varios("jarra-quebrada", [[21, 30, 0], [23.4, 40, 1]]), { k: "numero-chao", x: 22, z: 35, n: 5 }, ...varios("candeia-forte", [[17, 27], [25.6, 27, 1], [32, 33, 0, -W], [12, 39, 0, W]]), { k: "lugar-vazio", x: 22, z: 32, n: 3 },
      // a olaria: a mão que fez a primeira
      { k: "torno-oleiro", x: 7, z: 34.6 }, { k: "forno-jarra", x: 7, z: 41 }, { k: "barro-monte", x: 9, z: 40 }, { k: "mao-marcada", x: 7, z: 33 }, { k: "candeia-forte", x: 5, z: 37, ry: W },
      // a casa das rodas: quatro noras, uma por poço, e o canal por onde a água vai pra baixo sem ninguém saber
      ...varios("nora", [[9, 16.5, 0], [14.6, 16.5, 1], [21.4, 16.5, 2], [27, 16.5, 3]]), ...varios("bica-parede", [[13, 6, 0], [19, 6, 1], [25, 6, 2], [29, 6, 3]]), { k: "tabua-canal", x: 18, z: 12 }, ...varios("tina-verdete", [[27.6, 8.4], [28.6, 20.6, 1]]), ...varios("candeia-forte", [[16, 6, 1], [22, 6], [6, 14, 0, W], [30, 10, 0, -W]]), { k: "cadeado-chao", x: 9, z: 10 },
      ...varios("pinga-teto", [[11, 20], [24, 20]]), { k: "corrente-nora", x: 6.6, z: 20.6 },
      // o quarto do comandante: limpo, com janela, e uma jarra de prata pela metade
      { k: "tapete-rei", x: 39, z: 12, n: 1 }, { k: "mesa-comandante", x: 39, z: 8 }, { k: "arca-relatorio", x: 43, z: 6 }, { k: "cama-comandante", x: 43, z: 17.6 }, { k: "mancebo-farda", x: 35.4, z: 6 }, { k: "jarra-prata", x: 36.4, z: 19.6 }, { k: "retrato-comandante", x: 39, z: 5 }, { k: "bandeira-coroa", x: 35.6, z: 5 }, { k: "candeia-forte", x: 34, z: 17, ry: W }, { k: "candeia-forte", x: 42, z: 5, n: 1 },
      { k: "janela-fuga", x: 40, z: 27 }, { k: "botas-comandante", x: 41.4, z: 29 }, { k: "lencol-corda", x: 38, z: 27 },
    ],
    notas: [
      { x: 41, z: 38, titulo: "Pingo", texto: "O teto pinga. Uma jarra foi posta embaixo, transbordou, e ninguém veio ver." },
      { x: 22, z: 34, titulo: "Trezentas jarras", texto: "Cada uma com o seu número, à espera da água que ia chegar na semana seguinte. Trinta anos de semana seguinte." },
      { x: 21, z: 32, titulo: "Lugares vazios", texto: "Três marcas redondas no pó, e pegadas saindo delas. Pegadas de barro." },
      { x: 7, z: 36, titulo: "O torno", texto: "Ainda gira, se empurrar. A primeira jarra tem a mão da oleira marcada na barriga. É a que não está aqui." },
      { x: 18, z: 14, titulo: "O canal", texto: "Água correndo, fria, funda. Debaixo de um quartel onde se media meio caneco." },
      { x: 13, z: 8, titulo: "Quatro bicas", texto: "Samira, Nassim, Tarik e o mais novo. Alguém gravou os nomes, e depois raspou." },
      { x: 9, z: 11, titulo: "Cadeado", texto: "Aberto com chave, e a chave ainda nele. Quem saiu não pretendia voltar." },
      { x: 39, z: 10, titulo: "Relatório", texto: "“Majestade: a água acabou, os homens entendem, e eu sigo com sede como todos.” A folha tem uma marca redonda, de copo cheio." },
      { x: 40, z: 29, titulo: "A janela", texto: "Um lençol amarrado, e um par de botas muito bem engraxadas. Do lado de fora, pegadas correndo, de meia." },
    ],
    props: [{ k: "poca", x: 11, z: 20 }, { k: "poca", x: 24, z: 20 }, { k: "poca", x: 42, z: 39 }, { k: "cogumelo", x: 6, z: 6 }],
    zones: [
      { mix: [["guarda-barro", 2], ["canequinho", 2]], x: 39, z: 36 }, { mix: [["guarda-barro", 3]], x: 29, z: 35 }, { mix: [["carregador-barro", 1], ["guarda-barro", 1]], x: 16, z: 35 }, { mix: [["canequinho", 5]], x: 8, z: 38 }, { mix: [["agua-presa", 2]], x: 13, z: 20 },
      { mix: [["agua-presa", 1], ["sedento", 2]], x: 24, z: 20 }, { mix: [["agua-presa", 2]], x: 24, z: 9 }, { mix: [["sedento", 3]], x: 10, z: 9 }, { mix: [["canequinho", 4]], x: 40, z: 29 },
      { mix: [["mae-jarras", 1]], x: 22, z: 37, levels: [48, 48], boss: true }, { mix: [["farda", 1]], x: 39, z: 14, levels: [49, 49], boss: true },
    ],
  };
}

// ================================================================= 3º andar: a cisterna
function cisterna(): AndarMina {
  const P = new Planta()
    .sala(4, 36, 14, 43) // a porta que tinha tranca
    .sala(15, 39, 18, 41)
    .sala(19, 34, 43, 43) // a primeira nave: colunas e água dos dois lados
    .sala(36, 29, 38, 33)
    .sala(6, 20, 43, 28) // o passeio
    .sala(9, 17, 11, 19)
    .sala(20, 14, 28, 19)
    .sala(7, 4, 41, 16); // o meio do lago: a ilha de pedra
  P.fecha(19, 34, 43, 35).fecha(19, 42, 43, 43); // água nas beiras da nave
  P.fecha(6, 20, 43, 21).fecha(6, 27, 31, 28); // e do passeio
  for (const [a, b] of [[9, 11], [20, 28]]) for (let x = a; x <= b; x++) for (let z = 20; z <= 21; z++) P.open[z * FS + x] = 1; // as duas passagens
  for (let x = 36; x <= 38; x++) for (let z = 33; z <= 35; z++) P.open[z * FS + x] = 1;
  P.fecha(7, 4, 11, 16).fecha(37, 4, 41, 16).fecha(12, 4, 36, 5); // o lago em volta da ilha
  for (let x = 9; x <= 11; x++) for (let z = 12; z <= 16; z++) P.open[z * FS + x] = 1;
  return {
    sub: "A cisterna · 3º andar", levels: [49, 50], open: P.open, up: [8, 42], down: null, trilhos: [], degraus: ["sobe"], agua: [[19, 34, 35, 35], [39, 34, 43, 35], [19, 42, 43, 43], [6, 20, 8, 21], [12, 20, 19, 21], [29, 20, 43, 21], [6, 27, 31, 28], [7, 4, 8, 16], [9, 4, 11, 11], [37, 4, 41, 16], [12, 4, 36, 5]],
    obras: [
      { k: "porta-tranca", x: 14.6, z: 40, ry: W }, { k: "candeia-forte", x: 9, z: 36 }, { k: "canecos-fila", x: 5.6, z: 36 }, { k: "cadeado-chao", x: 12.6, z: 41.6, n: 1 }, { k: "marca-dagua", x: 11.6, z: 36, n: 2 },
      // a nave: a coluna repete no fundo da água, e a água está mais perto da borda do que devia
      ...varios("coluna-cisterna", [[22, 37.6, 0], [28, 37.6, 1], [34, 37.6, 2], [41, 37.6, 0], [22, 40.4, 1], [28, 40.4, 2], [34, 40.4, 0], [41, 40.4, 1]]), ...varios("luz-agua", [[25, 34.6, 3], [32, 42.6, 4], [42, 34.6, 2]]), { k: "barca-cisterna", x: 38.6, z: 38.6, ry: 0.5 },
      // o passeio: os quatro registros, cada um com a cor do dono do poço
      ...varios("registro-poco", [[10, 26, 0], [18, 26, 1], [26, 26, 2], [41, 27, 3]]), ...varios("coluna-cisterna", [[14, 23.4, 2], [22, 23.4, 0], [32, 24.6, 1], [40, 23.4, 2]]), ...varios("luz-agua", [[16, 20.6, 4], [35, 20.6, 5], [18, 27.6, 5]]), ...varios("mao-pedra", [[7.4, 25, 0], [34.6, 27, 1]]), { k: "caneco-cheio", x: 30, z: 22.6 },
      // a ilha: pedra lisa no meio do lago. As pegadas vão até o meio, e não voltam. No meio não tem degrau, tem ela
      { k: "ilha-lisa", x: 24, z: 10.6, n: 9 }, ...varios("coluna-cisterna", [[14, 7.4, 0], [34.6, 7.4, 1], [14, 14.6, 2], [34.6, 14.6, 0]]), ...varios("mao-pedra", [[17, 6.6, 1], [31, 6.6, 0], [35, 11, 2]]), ...varios("luz-agua", [[9, 8, 4], [39, 9, 5], [24, 4.4, 6]]), { k: "sonho-chao", x: 24, z: 11, n: 27 },
    ],
    notas: [
      { x: 13, z: 39, titulo: "A porta", texto: "Uma tranca, dois cadeados, e um bilhete: “depósito de vassouras”." },
      { x: 25, z: 39, titulo: "Cheia", texto: "Dá pra ver a marca da água na coluna: subindo, um dedo por ano. Falta um palmo pro quartel." },
      { x: 38, z: 40, titulo: "O barco", texto: "Pequeno, com uma almofada. Alguém remava aqui, de noite, sozinho." },
      { x: 10, z: 24, titulo: "Registro vermelho", texto: "O da Samira. Fechado com três voltas. Está quente de tanto que a água empurra." },
      { x: 26, z: 24, titulo: "Registro azul", texto: "O do Tarik. Alguém tentou abrir com uma marreta, e desistiu antes de quebrar." },
      { x: 34, z: 25, titulo: "Mão de pedra", texto: "Estendida, em concha. Tem mais. Todas viradas pra água, e nenhuma encosta." },
      { x: 30, z: 24, titulo: "Um caneco", texto: "Cheio até a boca, no meio do caminho. É a primeira vez que se vê um assim aqui. Ela está oferecendo." },
      { x: 24, z: 14, titulo: "Vinte e sete marcas", texto: "Na pedra, em roda, o lugar de cada homem deitado lá em cima. Ela sabe a posição de cada cama." },
    ],
    props: [{ k: "poca", x: 7, z: 39 }, { k: "poca", x: 32, z: 39 }, { k: "poca", x: 25, z: 24 }],
    zones: [
      { mix: [["agua-presa", 2]], x: 9, z: 39 }, { mix: [["agua-presa", 1], ["carregador-barro", 1]], x: 25, z: 39 }, { mix: [["sedento", 3], ["canequinho", 2]], x: 37, z: 39 }, { mix: [["agua-presa", 2], ["canequinho", 2]], x: 37, z: 25 }, { mix: [["carregador-barro", 1], ["sedento", 2]], x: 24, z: 25 }, { mix: [["agua-presa", 3]], x: 12, z: 24 },
      { mix: [["a-sede", 1]], x: 24, z: 10, levels: [50, 50], boss: true },
    ],
  };
}

export const FORTE_ANDARES = [() => trava(patio()), () => trava(jarras()), () => trava(cisterna())];
// o portão do forte, a oeste da Garganta: passa-se por baixo da grade levantada
export const FORTE_ENTRADA: [number, number] = noMundo("garganta", -296, 221);

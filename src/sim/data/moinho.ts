// MOINHO SUBMERSO (masmorra de desafio 34–37, Brejo Fundo). Planta feita à mão, uma história só, de cima pra baixo:
//
//   O que se vê do brejo é só a casa da roda. O moinho de verdade o império fez por baixo do dique: a tulha, doze casais de
//   mós em fila e a levada que trazia a água. Januário era o moleiro. Damásia, a mulher dele, mandava lá dentro.
//   Na noite em que o dique cedeu, nove pessoas estavam lá acabando a moagem da colheita. A água passou da porta.
//   Com a comporta tapada, a água volta pela levada e toca a roda pro lado errado. Roda ao contrário empurra ar pra dentro:
//   foi o que salvou os nove. Mas pedra ao contrário não solta o que mói, puxa. Quando o arroz acabou, ela puxou o que
//   havia no brejo, junco, concha, osso, e eles comeram dessa farinha. Farinha de quem não foi enterrado não deixa morrer.
//   Damásia entendeu a conta: se a água baixar, a roda para; se a roda para, acaba o ar. Onze anos depois alguém abriu a
//   comporta por fora. Ela desceu até o sarilho de dentro e fechou. Não sabe quem foi. Januário nunca soube que tinha
//   alguém: ouvia a mó rodar e dizia pra si mesmo que era a correnteza.
//
// 1º andar, a casa da roda: o que fazia dela um negócio. 2º, as mós e a vida dos nove. 3º, a levada e a manivela de dentro.
import { noMundo } from "./ilhas";
import { FS, Planta, type AndarMina, type Obra } from "./mina";

const varios = (k: Obra["k"], l: [number, number, number?, number?, string?][]): Obra[] => l.map(([x, z, n, ry, v]) => ({ k, x, z, n, ry, v }));
const W = -Math.PI / 2, E = Math.PI / 2;

// ================================================================= 1º andar: a casa da roda
function casaDaRoda(): AndarMina {
  const P = new Planta()
    .sala(20, 35, 29, 44) // a chegada: a escada que sai da água
    .sala(18, 39, 19, 40).sala(6, 34, 17, 43) // a loja, onde se pagava a moagem
    .sala(30, 38, 31, 39).sala(32, 29, 43, 43) // a coroa e a roda dentada
    .sala(23, 12, 26, 34) // o corredor dos sacos
    .sala(21, 27, 22, 28).sala(6, 14, 20, 31) // a tulha
    .sala(27, 20, 29, 21).sala(30, 13, 43, 26) // a sacaria
    .sala(14, 3, 33, 11) // as peneiras
    .sala(34, 6, 36, 7).sala(37, 4, 43, 10); // o vão da escada
  P.fecha(8, 37, 14, 37); // balcão
  P.fecha(35, 33, 40, 35); // a coroa
  for (const z of [16, 22, 28]) P.fecha(7, z - 1, 10, z + 1).fecha(15, z - 1, 18, z + 1); // as seis tulhas
  for (let z = 45; z <= 47; z++) for (let x = 23; x <= 26; x++) P.open[z * FS + x] = 2;
  return {
    sub: "A casa da roda · 1º andar", levels: [34, 35], open: P.open, up: [24, 44], down: [41, 6], trilhos: [], degraus: ["desce"], agua: [[22, 44, 27, 47]],
    obras: [
      // a chegada: a água para sempre no mesmo degrau
      { k: "escada-dagua", x: 24.5, z: 44.4 }, { k: "corda-catador", x: 27.6, z: 41.6 }, { k: "achados", x: 21, z: 42.4 }, { k: "lamparina", x: 21, z: 35 }, { k: "lamparina", x: 28.4, z: 35 }, { k: "botas-fila", x: 27.8, z: 36 },
      // a loja: de cada dez, um
      { k: "balcao-maquia", x: 11, z: 37 }, { k: "balanca", x: 15.6, z: 35 }, ...varios("saco-nome", [[7, 34.8, 3], [8.6, 34.8, 2]]), { k: "medidas", x: 12, z: 34 }, { k: "lamparina", x: 9.8, z: 34 }, { k: "banco-espera", x: 8, z: 42.6 }, { k: "banco-espera", x: 14, z: 42.6 },
      // a coroa: gira pro lado errado
      { k: "coroa", x: 37.5, z: 34 }, { k: "trompa-ar", x: 42.4, z: 31, ry: W }, { k: "calco", x: 34, z: 41.4 }, { k: "lamparina", x: 34, z: 29 }, { k: "lamparina", x: 41, z: 29 }, { k: "dentes-troca", x: 42.2, z: 41.6 }, { k: "lamparina", x: 39, z: 40, v: "poste" },
      // o corredor
      { k: "lamparina", x: 25.6, z: 20, v: "poste" }, { k: "saco-nome", x: 26, z: 31, n: 2, ry: W }, { k: "carrinho-saco", x: 23.8, z: 24, ry: 0.2 }, { k: "saco-nome", x: 26, z: 15, n: 1, ry: W },
      // a tulha: seis bocas vazias
      ...varios("tulha", [16, 22, 28].flatMap((z, i) => [8.5, 16.5].map((x, j): [number, number, number, number, string] => [x, z, i * 2 + j, 0, i === 2 && j === 0 ? "raspada" : "vazia"]))), { k: "rodo-grao", x: 12.6, z: 14 }, { k: "lamparina", x: 12.4, z: 14 }, { k: "lamparina", x: 12.4, z: 25, v: "poste" }, { k: "lamparina", x: 8, z: 31, v: "poste" }, { k: "lamparina", x: 16, z: 19, v: "poste" }, { k: "saco-nome", x: 19.6, z: 19, n: 1, ry: W },
      // a sacaria: sessenta anos de saco cheio
      ...varios("pilha-saco", [[31.6, 14.6, 3], [35.4, 14.4, 4], [39.4, 14.6, 3], [42.4, 17.6, 2, W], [42.4, 23, 4, W], [31.4, 24.8, 2]]), { k: "mesa-costura", x: 36.6, z: 20 }, { k: "lamparina", x: 33.6, z: 13 }, { k: "lamparina", x: 41.4, z: 13, v: "fraca" }, { k: "carrinho-saco", x: 37, z: 24.4, ry: 1.2 }, { k: "lamparina", x: 40, z: 21, v: "poste" }, { k: "lamparina", x: 32, z: 20, v: "poste" },
      // as peneiras: três malhas, da grossa pra fina
      ...varios("peneirao", [[18, 5, 0], [23.6, 5, 1], [29.2, 5, 2]]), { k: "monte-farinha", x: 15.4, z: 9.6, n: 1 }, { k: "monte-farinha", x: 32, z: 9.4, n: 1.2 }, { k: "lamparina", x: 21, z: 3 }, { k: "lamparina", x: 26.6, z: 3 }, { k: "botoes", x: 18, z: 7.4 }, { k: "lamparina", x: 19, z: 10.4, v: "poste" }, { k: "lamparina", x: 29, z: 10.4, v: "poste" },
      { k: "lamparina", x: 39, z: 4 }, { k: "saco-nome", x: 42.6, z: 9, n: 2, ry: W },
    ],
    notas: [
      { x: 24, z: 42, titulo: "A escada", texto: "A água para sempre no quarto degrau. Alguém pregou ali uma tábua com a data." },
      { x: 27, z: 40, titulo: "Corda de catador", texto: "Nó novo, corda nova. Desce até a porta e não tem ninguém na outra ponta." },
      { x: 11, z: 39, titulo: "A maquia", texto: "De cada dez sacos, um ficava com o moinho. O caderno para numa quinta-feira, no meio da linha." },
      { x: 37, z: 38, titulo: "A coroa", texto: "Gira pro lado errado e a cada volta empurra ar pra dentro. Quem mora aqui parou de tentar consertar." },
      { x: 12, z: 25, titulo: "Tulha", texto: "Seis tulhas de arroz, vazias. No fundo da última há marca de colher." },
      { x: 34, z: 20, titulo: "Sacaria", texto: "Todos cheios, costurados e com o nome do freguês. A farinha é cinza." },
      { x: 18, z: 8, titulo: "Peneira grossa", texto: "Ficaram presos nela botões, uma fivela e um dedal. Alguém separou por tamanho." },
    ],
    props: [],
    zones: [
      { mix: [["enfarinhado", 2]], x: 24, z: 31 }, { mix: [["enfarinhado", 1], ["ensacadora", 1]], x: 11, z: 40 }, { mix: [["rebolo", 2]], x: 36, z: 39 },
      { mix: [["massa-azeda", 2]], x: 12, z: 19 }, { mix: [["enfarinhado", 2], ["ensacadora", 1]], x: 12, z: 28 },
      { mix: [["ensacadora", 2], ["enfarinhado", 1]], x: 35, z: 23 }, { mix: [["rebolo", 2]], x: 36, z: 17 }, { mix: [["enfarinhado", 2]], x: 24, z: 17 },
      { mix: [["balbina", 1]], x: 24, z: 8, levels: [35, 35], boss: true },
    ],
  };
}

// ================================================================= 2º andar: as doze mós
const MOS: [number, number][] = [16, 23].flatMap((z) => [11, 17, 23, 29, 35, 41].map((x): [number, number] => [x, z]));
function dozeMos(): AndarMina {
  const P = new Planta()
    .sala(37, 3, 43, 9).sala(40, 10, 41, 11) // o vão da escada
    .sala(8, 12, 43, 27) // as mós
    .sala(9, 28, 10, 29).sala(4, 30, 17, 43) // onde vivem os nove
    .sala(25, 28, 26, 29).sala(20, 30, 31, 38) // o forno
    .sala(38, 28, 39, 29).sala(34, 30, 43, 44) // a rampa dos sacos
    .sala(20, 41, 33, 44); // a descida
  for (const [x, z] of MOS) if (!(x === 35 && z === 23)) P.fecha(x - 1, z - 1, x + 1, z + 1);
  P.fecha(8, 35, 13, 36); // a mesa
  P.fecha(22, 30, 23, 31).fecha(28, 30, 29, 31); // os fornos
  return {
    sub: "As doze mós · 1º subsolo", levels: [35, 35], open: P.open, up: [41, 5], down: [21, 42], trilhos: [], degraus: ["sobe", "desce"],
    obras: [
      { k: "lamparina", x: 39, z: 3 }, { k: "saco-nome", x: 38, z: 8, n: 3 }, { k: "marca-direita", x: 42, z: 3 },
      // onze casais trabalhando, um que saiu do lugar
      ...MOS.map(([x, z], i): Obra => (x === 35 && z === 23 ? { k: "base-vazia", x, z } : { k: "casal-mo", x, z, n: i })),
      ...varios("lamparina", [[14, 12], [20, 12], [26, 12], [32, 12], [38, 12]]), { k: "monte-farinha", x: 9, z: 26.4, n: 0.8 }, { k: "monte-farinha", x: 32, z: 26.6, n: 1 }, { k: "picao", x: 20, z: 26.6 }, ...varios("lamparina", [[14, 20, 0, 0, "poste"], [26, 20, 0, 0, "poste"], [38, 20, 0, 0, "poste"], [20, 25, 0, 0, "poste"], [32, 25.4, 0, 0, "poste"]]),
      // os nove: cada um com o seu prato
      { k: "mesa-nove", x: 10.5, z: 35.5 }, ...varios("cama-moleiro", [[5, 31], [7, 31], [12.4, 31], [14.4, 31], [16.4, 31]]), ...varios("cama-moleiro", [[5, 42], [7, 42], [9, 42], [11, 42]].map(([x, z]) => [x, z, 0, Math.PI])), { k: "rol-nove", x: 14, z: 30 }, { k: "lamparina", x: 6, z: 30 }, { k: "lamparina", x: 13.4, z: 30 }, { k: "varal-avental", x: 15, z: 39 }, { k: "lamparina", x: 5, z: 38, v: "poste" }, { k: "lamparina", x: 15.6, z: 42, v: "poste" },
      // o forno: a massa nunca acabou
      ...varios("forno-pao", [[22.5, 30.5, 1], [28.5, 30.5, 0]]), { k: "masseira", x: 21.4, z: 35.4, ry: E }, { k: "masseira", x: 30.4, z: 35, ry: W }, { k: "pote-fermento", x: 25.6, z: 37.8 }, { k: "lamparina", x: 25.6, z: 30, v: "fraca" }, { k: "pas-forno", x: 31, z: 32, ry: W },
      // a rampa: por aqui os sacos desciam, e por aqui a pedra passeia
      ...varios("pilha-saco", [[35, 31, 2], [42.6, 34, 3, W], [42.6, 41, 2, W]]), { k: "rastro-pedra", x: 38, z: 37 }, { k: "lamparina", x: 35, z: 38, v: "poste" }, { k: "lamparina", x: 41, z: 43, v: "poste" }, { k: "lamparina", x: 36, z: 30 }, { k: "lamparina", x: 41.4, z: 30 }, { k: "lamparina", x: 24, z: 41 }, { k: "lamparina", x: 30.6, z: 41, v: "fraca" }, { k: "saco-nome", x: 28, z: 43.8, n: 2, ry: Math.PI },
    ],
    notas: [
      { x: 24, z: 20, titulo: "Doze casais", texto: "Pedra do império, picada pra rodar pra direita. Rodando pra esquerda ela não solta o que mói: puxa." },
      { x: 33, z: 23, titulo: "Base vazia", texto: "O casal daqui saiu do lugar. O risco no chão vai até a rampa e volta." },
      { x: 11, z: 38, titulo: "Nove lugares", texto: "Nove pratos, nove colheres e uma flor de papel na jarra. A flor é nova." },
      { x: 14, z: 32, titulo: "Rol", texto: "Damásia, Balbina e mais sete nomes a carvão. Nenhum foi riscado." },
      { x: 25, z: 36, titulo: "Fermento", texto: "O pote tem a data do ano da cheia. A massa levanta a tampa sozinha." },
      { x: 38, z: 32, titulo: "Rampa", texto: "Larga, pra descer dois sacos lado a lado. As pilhas da beirada foram empurradas contra a parede." },
    ],
    props: [],
    zones: [
      { mix: [["ensacadora", 1], ["enfarinhado", 1]], x: 39, z: 7 }, { mix: [["rebolo", 1], ["enfarinhado", 1]], x: 38, z: 19 }, { mix: [["enfarinhado", 2], ["ensacadora", 1]], x: 27, z: 19 }, { mix: [["rebolo", 2]], x: 15, z: 20 }, { mix: [["enfarinhado", 1], ["ensacadora", 1]], x: 20, z: 26 },
      { mix: [["enfarinhado", 3]], x: 14, z: 37 }, { mix: [["ensacadora", 1], ["enfarinhado", 1]], x: 7, z: 39 }, { mix: [["massa-azeda", 3]], x: 26, z: 34 },
      { mix: [["pitu-loca", 2]], x: 25, z: 43 },
      { mix: [["casal", 1]], x: 38, z: 37, levels: [36, 36], boss: true },
    ],
  };
}

// ================================================================= 3º andar: a levada
function levada(): AndarMina {
  const P = new Planta()
    .sala(17, 40, 30, 45) // pé da escada
    .sala(19, 20, 29, 39) // a levada: canal no meio, passeio dos dois lados
    .sala(17, 30, 18, 31).gruta(9.6, 30, 6.6, 7.6, 1) // o tanque do farelo
    .sala(30, 31, 31, 32).sala(32, 23, 44, 39) // o que a água trouxe
    .sala(9, 4, 38, 19); // o sarilho
  for (const x of [34, 38]) for (const z of [27, 35]) P.fecha(x, z, x, z);
  for (const x of [13, 34]) for (const z of [8, 15]) P.fecha(x, z, x, z);
  P.fecha(20, 4, 27, 6); // a comporta de dentro
  // na água não se entra: o canal, com a passarela; o fundo do tanque, de onde ele sai; as canoas; a poça da comporta
  P.fecha(23, 20, 25, 29).fecha(23, 33, 25, 39).fecha(3, 25, 5, 36).fecha(42, 26, 44, 37).fecha(21, 7, 26, 8);
  return {
    sub: "A levada · 2º subsolo", levels: [35, 36], open: P.open, up: [18, 43], down: null, trilhos: [], degraus: ["sobe"], agua: [[23, 20, 25, 39], [2, 25, 5, 36], [42, 26, 45, 37], [21, 7, 26, 8]],
    obras: [
      { k: "lamparina", x: 21, z: 40, v: "fraca" }, { k: "lamparina", x: 28, z: 40 }, { k: "saco-nome", x: 29.6, z: 44.4, n: 1, ry: W },
      // a levada: a água entra por onde devia sair
      { k: "nao-abram", x: 29.7, z: 36, ry: W }, { k: "passarela", x: 24, z: 31 }, { k: "lamparina", x: 20.4, z: 35, v: "poste" }, { k: "lamparina", x: 27.4, z: 26, v: "poste" }, { k: "lamparina", x: 20.4, z: 23, v: "poste" },
      // o tanque do farelo: secou por cima, e no fundo ainda tem o bastante pra ele
      { k: "calha-farelo", x: 9, z: 23.8 }, { k: "monte-farinha", x: 9, z: 25.6, n: 0.9 }, { k: "comedouro", x: 13, z: 25.6 }, { k: "lamparina", x: 11.6, z: 23.4 }, { k: "ossada-peixe", x: 8, z: 35.6 }, { k: "lamparina", x: 7, z: 29.4, v: "poste" }, { k: "lamparina", x: 13.6, z: 34, v: "poste" },
      // tudo que desceu com a água, posto em ordem
      ...varios("pilar-levada", [[34, 27], [38, 27], [34, 35], [38, 35]]), { k: "fila-portas", x: 35, z: 23.4 }, { k: "coisas-coreto", x: 40.4, z: 23.6 }, { k: "canoas-vazias", x: 43, z: 31.4, ry: W }, { k: "sino-vila", x: 33.2, z: 37.8 }, { k: "lamparina", x: 38, z: 23 }, { k: "lamparina", x: 43, z: 23, v: "fraca" }, { k: "lamparina", x: 36, z: 31, v: "poste" }, { k: "lamparina", x: 40, z: 38, v: "poste" }, { k: "lamparina", x: 32.6, z: 28, v: "poste" },
      // o sarilho: a manivela de dentro
      ...varios("pilar-levada", [[13, 8], [34, 8], [13, 15], [34, 15]]), { k: "sarilho", x: 23.5, z: 5.4 }, { k: "riscos-fechei", x: 17, z: 4 }, { k: "lamparina", x: 19, z: 4 }, { k: "lamparina", x: 28.4, z: 4 }, { k: "lamparina", x: 11, z: 4 }, { k: "lamparina", x: 36, z: 4 }, { k: "cama-damasia", x: 36, z: 11, ry: W }, { k: "saco-nome", x: 10, z: 6, n: 2 }, { k: "retrato-moleiro", x: 32, z: 4 }, { k: "lamparina", x: 15, z: 17, v: "poste" }, { k: "lamparina", x: 32, z: 17, v: "poste" }, { k: "lamparina", x: 17, z: 10, v: "poste" }, { k: "lamparina", x: 30, z: 10, v: "poste" },
    ],
    notas: [
      { x: 27, z: 36, titulo: "Na pedra", texto: "Letra grande, a carvão, na altura dos olhos de quem vem pelo canal: NÃO ABRAM." },
      { x: 10, z: 28, titulo: "Tanque do farelo", texto: "Aqui caía a sobra das mós. No ano da cheia soltaram um bagre, pra limpar o fundo." },
      { x: 35, z: 25, titulo: "Portas", texto: "Dezoito portas da Várzea, em pé, na ordem das ruas. Cada uma com a etiqueta de quem morava." },
      { x: 40, z: 26, titulo: "Do coreto", texto: "Cinco cadeiras em roda e uma tuba no meio. Está areada." },
      { x: 18, z: 6, titulo: "Riscos", texto: "FECHEI, e um ano: quarenta e nove anos atrás. Embaixo há giz novo na pedra." },
      { x: 34, z: 11, titulo: "Uma cama só", texto: "Virada pra manivela. No travesseiro, um avental de homem, passado." },
    ],
    props: [],
    zones: [
      { mix: [["bagre-andejo", 3]], x: 20, z: 34 }, { mix: [["enfarinhado", 1], ["pitu-loca", 1]], x: 27, z: 24 }, { mix: [["pitu-loca", 2], ["bagre-andejo", 1]], x: 36, z: 32 }, { mix: [["pitu-loca", 1], ["bagre-andejo", 3]], x: 38, z: 37 }, { mix: [["bagre-andejo", 3]], x: 40, z: 27 },
      { mix: [["enfarinhado", 2]], x: 12, z: 12 }, { mix: [["ensacadora", 2]], x: 36, z: 15 },
      { mix: [["cevado", 1]], x: 10, z: 30, levels: [36, 36], boss: true }, { mix: [["damasia", 1]], x: 24, z: 12, levels: [37, 37], boss: true },
    ],
  };
}

export const MOINHO_ANDARES = [casaDaRoda, dozeMos, levada];
// a porta da casa da roda, debaixo d'água: entra-se mergulhando
export const MOINHO_ENTRADA: [number, number] = noMundo("brejo", 46, 105);

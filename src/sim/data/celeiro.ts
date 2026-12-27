// CELEIRO ABANDONADO (masmorra 17–20, Estrada Velha). Como a mina: planta feita à mão, uma história só, de cima pra baixo:
//
//   O império guardava aqui, numa cripta de pedra, o trigo que alimentava a estrada. Caído o império, a família Salgado
//   achou a fundação boa e ergueu em cima o celeiro de madeira. Embaixo cavaram o porão e a tulha; mais embaixo, uma
//   parede de pedra que ninguém quis derrubar.
//   Ano passado choveu a colheita inteira. O centeio embolorou e deu esporão, o grão preto, que faz ver inimigo onde não
//   tem. No mesmo mês a milícia pediu o celeiro emprestado: precisava esconder de Varro o ferro e o bronze da estrada.
//   Sargento Rangel desceu com doze homens, derrubou a parede e montou o paiol no celeiro do império. Comeram do que havia.
//   Na terceira noite trancaram a porta por dentro e atiraram em quem batia. A família fugiu com o que cabia nos braços.
//   João, o irmão da dona, ficou: a colheita era dele. A Capitã Helena mandou pregar a porta por fora e não contou a
//   ninguém. As mulas do Firmino, que comiam no cocho daqui, endoidaram. Os ratos comeram três anos de grão.
//
// 1º andar, a fazenda no dia em que pararam. 2º, o que os ratos fizeram. 3º, a guarnição, que ainda espera o inimigo.
import { noMundo } from "./ilhas";
import { FS, Planta, type AndarMina, type Obra } from "./mina";

const varios = (k: Obra["k"], l: [number, number, number?, number?, string?][]): Obra[] => l.map(([x, z, n, ry, v]) => ({ k, x, z, n, ry, v }));

// ================================================================= 1º andar: o celeiro
function terreiro(): AndarMina {
  const P = new Planta()
    .sala(13, 14, 34, 33) // a nave: eira no meio, corredor de carroça da porta até o fundo
    .sala(5, 17, 11, 30).sala(12, 20, 12, 21).sala(12, 27, 12, 28) // estrebaria, a oeste
    .sala(36, 17, 42, 25).sala(35, 20, 35, 21) // quarto dos camaradas
    .sala(36, 28, 42, 33).sala(35, 30, 35, 31) // ferramentaria
    .sala(17, 6, 30, 12).sala(23, 13, 24, 13); // tulha de cima: onde se ensacava
  // a barricada de feno que a milícia fez: obriga a dar a volta pela estrebaria ou pelo quarto
  P.fecha(14, 26, 21, 27).fecha(26, 26, 33, 27).fecha(14, 17, 15, 19).fecha(32, 17, 33, 19).fecha(28, 31, 31, 32);
  // esteios da nave
  for (const z of [16, 21, 25, 30]) for (const x of [18, 29]) P.fecha(x, z, x, z);
  // divisórias da estrebaria e cocho
  P.fecha(5, 20, 7, 20).fecha(5, 24, 7, 24).fecha(5, 28, 7, 28);
  for (let z = 34; z <= 36; z++) for (let x = 22; x <= 25; x++) P.open[z * FS + x] = 2;
  return {
    sub: "O celeiro · térreo", levels: [17, 18], open: P.open, up: [23, 33], down: [20, 8], trilhos: [],
    obras: [
      { k: "portao", x: 23.5, z: 34 }, ...varios("barricada", [[20, 31.4, 0, 0.3], [27, 32.6, 0, -0.35]]),
      ...varios("esteio", [16, 21, 25, 30].flatMap((z) => [18, 29].map((x): [number, number] => [x, z]))),
      ...varios("fardos", [[17.5, 26.5, 8], [29.5, 26.5, 8], [14.5, 18, 3, Math.PI / 2], [32.5, 18, 3, Math.PI / 2], [29.5, 31.5, 4]]),
      ...varios("fresta", [[16, 14, 0], [21, 14, 1], [28, 14, 2], [32, 14, 3], [8, 17, 4], [39, 17, 5]]),
      // a eira: malhavam o centeio quando a chuva veio. O monte ficou onde estava, e apodreceu
      { k: "grao", x: 23.5, z: 21, n: 1.7, v: "preto" }, { k: "mangual", x: 25.6, z: 22.6, ry: 0.8 }, { k: "mangual", x: 21.2, z: 19.6, ry: 2.4 }, { k: "peneira", x: 26.4, z: 19.8 },
      // estrebaria: três baias, o cocho e o sangue seco de quem levou coice
      ...varios("baia", [[6, 20], [6, 24], [6, 28]]), { k: "cocho", x: 5.4, z: 22.4, ry: Math.PI / 2, v: "preto" }, { k: "cocho", x: 5.4, z: 26.2, ry: Math.PI / 2 }, { k: "arreio", x: 9.4, z: 17 }, { k: "meda", x: 10.4, z: 29.6, n: 0.9 },
      // quarto dos camaradas: a janta na mesa, a cama do João arrumada
      { k: "beliche", x: 37, z: 17.6 }, { k: "beliche", x: 39.4, z: 17.6 }, { k: "beliche", x: 41.6, z: 17.7, v: "uma" }, { k: "mesa-cartas", x: 39, z: 22.4, v: "janta" }, { k: "bau", x: 41.6, z: 24.6, ry: -Math.PI / 2 },
      // ferramentaria: falta uma foice na parede
      { k: "foices", x: 38.4, z: 28 }, { k: "arado", x: 40.6, z: 31.6, ry: 0.5 }, { k: "caixas", x: 37, z: 32.8, n: 2 }, { k: "tonel", x: 41.8, z: 29 },
      // tulha de cima: sacos com o carimbo da fazenda, o alçapão e o feno que a milícia pôs em cima pra esconder
      { k: "alcapao", x: 20, z: 8 }, { k: "meda", x: 18.2, z: 10.6, n: 0.8 }, ...varios("saco-podre", [[25, 7], [27, 7], [29, 7], [29.4, 10.6]]), { k: "sacos", x: 27, z: 11.6 }, { k: "balanca", x: 24.4, z: 10 }, { k: "lampiao", x: 22.4, z: 6 },
      { k: "carroca", x: 31.4, z: 23, ry: 0.25 },
    ],
    notas: [
      { x: 23, z: 30, titulo: "A porta, por dentro", texto: "Trave dupla, mesa, carroça. Quem fechou estava do lado de cá." },
      { x: 23, z: 19, titulo: "Centeio preto", texto: "Entre os grãos, uns esporões escuros, compridos. Os antigos diziam: quem come, vê." },
      { x: 7, z: 22, titulo: "Cocho", texto: "Grão preto até a metade. As mulas do Firmino comiam aqui quando o pasto secava." },
      { x: 39, z: 24, titulo: "Quarto dos camaradas", texto: "Cinco pratos de papa na mesa. Um está virado pra parede." },
      { x: 38, z: 29, titulo: "Foices", texto: "Seis ganchos, cinco foices. No vazio está escrito JOÃO." },
      { x: 21, z: 9, titulo: "Alçapão", texto: "Botas da milícia no pó, descendo. Treze pares. Nenhum subindo." },
    ],
    props: [],
    zones: [
      { mix: [["ratazana-silo", 3]], x: 19, z: 29 }, { mix: [["peao-endoidado", 2]], x: 27, z: 29 },
      { mix: [["peao-endoidado", 2], ["ratazana-silo", 1]], x: 9, z: 25 }, { mix: [["ratazana-silo", 4]], x: 9, z: 19 },
      { mix: [["peao-endoidado", 3]], x: 38, z: 20 }, { mix: [["ratazana-inchada", 1], ["peao-endoidado", 2]], x: 39, z: 31 },
      { mix: [["peao-endoidado", 2], ["ratazana-inchada", 1]], x: 25, z: 9 },
      { mix: [["joao-palha", 1]], x: 24, z: 17, levels: [18, 18], boss: true },
    ],
  };
}

// ================================================================= 2º andar: o porão e a tulha
function porao(): AndarMina {
  const P = new Planta()
    .sala(16, 5, 27, 11) // pé da escada: mantimentos da fazenda
    .sala(20, 12, 22, 19) // corredor
    .sala(6, 13, 17, 20).sala(18, 16, 19, 17) // adega e queijos
    .sala(28, 13, 40, 20).sala(23, 16, 27, 17) // onde a milícia dormiu as duas primeiras noites
    .gruta(9, 28, 4.8, 4.2, 2).veio([[10, 21], [9, 24]], 1.3) // o ninho de baixo da adega
    .gruta(40, 29, 4.4, 4.6, 5).veio([[37, 21], [39, 25]], 1.3) // e o do outro lado
    .veio([[13, 29], [17, 31]], 1.4).veio([[36, 31], [32, 32]], 1.4)
    .gruta(24.5, 33, 9.6, 6.6, 1).sala(20, 20, 22, 27) // a tulha: poço redondo com o grão de três anos
    .sala(34, 37, 41, 42).veio([[31, 36], [35, 38]], 1.5); // a parede do império, derrubada
  P.fecha(7, 14, 12, 14).fecha(16, 5, 20, 5);
  // a tulha derramou: o corredor direto está entupido de grão, e o jeito é passar por onde os ratos passam
  for (let z = 22; z <= 25; z++) for (let x = 20; x <= 22; x++) P.open[z * FS + x] = 0;
  return {
    sub: "O porão · 1º subsolo", levels: [18, 19], open: P.open, up: [20, 7], down: [38, 38], trilhos: [], degraus: ["desce"],
    obras: [
      { k: "escada-mao", x: 20, z: 7 }, ...varios("prateleira", [[17, 5], [19, 5]]), { k: "tonel", x: 26.6, z: 6 }, { k: "tonel", x: 26.6, z: 7.6 }, { k: "sacos", x: 24, z: 5.8 }, { k: "lampiao", x: 22, z: 5 }, { k: "botas", x: 22.6, z: 9.4 },
      { k: "escora", x: 21, z: 13, n: 3 }, { k: "escora", x: 21, z: 18.6, n: 3 }, { k: "lampiao", x: 23.6, z: 12, v: "apagado" },
      { k: "derrame", x: 21, z: 21.4, n: 1 }, { k: "derrame", x: 21, z: 26, n: -1 },
      // adega: tonéis abertos a dente, queijo no chão
      ...varios("tonel-deitado", [[8, 14], [10, 14], [12, 14]]), { k: "prateleira", x: 15.6, z: 13, v: "queijo" }, { k: "queijos", x: 14, z: 17 }, { k: "saco-podre", x: 7, z: 19 }, { k: "buraco", x: 10, z: 20.8 },
      // dormitório da milícia: a primeira noite, a segunda, e o que rabiscaram na terceira
      ...varios("esteira", [[29.4, 14.4], [31, 14.4], [32.6, 14.4], [34.2, 14.4], [35.8, 14.4], [37.4, 14.4]]), { k: "caldeirao", x: 32, z: 18 }, { k: "saco-podre", x: 34, z: 18.8 }, { k: "olhos", x: 36.4, z: 13 }, { k: "armeiro", x: 39.8, z: 16.4, ry: -Math.PI / 2, v: "vazio" }, { k: "lampiao", x: 30, z: 13 }, { k: "buraco", x: 37, z: 20.8 },
      // os ninhos: pano de saco, osso e o que brilha
      { k: "ninho-rato", x: 8.4, z: 28 }, { k: "ninho-rato", x: 41, z: 29.6 }, { k: "queijos", x: 11.4, z: 30 }, { k: "botas", x: 39, z: 31.6 },
      // a tulha: o monte de grão e o que sobrou do guincho
      { k: "grao", x: 24.6, z: 29.4, n: 2.6, v: "preto" }, { k: "grao", x: 17.6, z: 34, n: 1.3, v: "preto" }, { k: "grao", x: 31, z: 34.6, n: 1.2, v: "preto" }, { k: "guincho", x: 20.6, z: 37.4, v: "poco-grao" }, { k: "saco-podre", x: 28.6, z: 37.6 },
      // o vão que a milícia abriu
      { k: "parede-rota", x: 35, z: 37.2 }, { k: "marretas", x: 40, z: 41 }, { k: "lampiao", x: 38, z: 37 }, { k: "caixas", x: 41, z: 39, n: 2 },
    ],
    notas: [
      { x: 22, z: 8, titulo: "Pé da escada", texto: "Um par de botas engraxadas, lado a lado. Alguém continuou descalço." },
      { x: 21, z: 20, titulo: "Grão derramado", texto: "A tulha estourou pra dentro do corredor. No monte há túneis da largura de um cachorro." },
      { x: 9, z: 16, titulo: "Tonéis", texto: "Roídos por fora até vazar. A marca do dente é maior que o dedo." },
      { x: 35, z: 15, titulo: "Terceira noite", texto: "Na parede, a carvão, dezenas de olhos. Embaixo: ELES VÊM PELA PORTA." },
      { x: 32, z: 19, titulo: "Caldeirão", texto: "Papa de centeio, preta. Treze colheres em volta." },
      { x: 36, z: 39, titulo: "A parede", texto: "Pedra do império, dois palmos de grossura. Caiu a marreta, em uma tarde. Os Salgado nunca tinham tido coragem." },
    ],
    props: [{ k: "osso", x: 10, z: 27 }, { k: "osso", x: 42, z: 28 }, { k: "teia", x: 7, z: 13 }, { k: "teia", x: 27, z: 5 }],
    zones: [
      { mix: [["ratazana-silo", 3]], x: 25, z: 9 }, { mix: [["ratazana-silo", 4]], x: 12, z: 17 }, { mix: [["ratazana-silo", 2], ["ratazana-inchada", 1]], x: 9, z: 28 },
      { mix: [["miliciano-endoidado", 2]], x: 32, z: 16 }, { mix: [["miliciano-endoidado", 1], ["besteiro-endoidado", 1]], x: 37, z: 18 }, { mix: [["ratazana-inchada", 2]], x: 40, z: 29 },
      { mix: [["miliciano-endoidado", 2], ["besteiro-endoidado", 1]], x: 38, z: 41 },
      { mix: [["barriguda", 1]], x: 25, z: 34, levels: [19, 19], boss: true },
    ],
  };
}

// ================================================================= 3º andar: o celeiro do império, hoje paiol da milícia
function paiol(): AndarMina {
  const P = new Planta()
    .sala(33, 36, 42, 43) // chegada
    .sala(20, 38, 32, 40) // galeria
    .sala(7, 34, 19, 43) // oficina: onde consertavam as armas
    .sala(12, 22, 15, 33) // subida
    .sala(5, 10, 18, 21) // alojamento
    .sala(16, 27, 21, 28).sala(22, 23, 42, 32).sala(37, 33, 38, 35) // celeiro grande: pilares e lingotes
    .sala(19, 13, 21, 15).sala(22, 5, 42, 19); // a última sala
  for (const z of [25, 30]) for (const x of [26, 31, 36]) P.fecha(x, z, x, z);
  for (const z of [8, 16]) for (const x of [26, 31, 37]) P.fecha(x, z, x, z);
  P.fecha(8, 38, 10, 39).fecha(8, 15, 14, 15).fecha(23, 39, 24, 39);
  return {
    sub: "O paiol · 2º subsolo", levels: [18, 20], open: P.open, up: [38, 39], down: null, trilhos: [], degraus: ["sobe"],
    obras: [
      { k: "brasao", x: 36, z: 36 }, { k: "barricada", x: 34, z: 38.4, ry: Math.PI / 2 }, { k: "lampiao", x: 40, z: 36 }, { k: "caixas", x: 41.6, z: 42.6, n: 2 },
      { k: "barricada", x: 23.5, z: 39, ry: Math.PI / 2 }, { k: "lampiao", x: 22, z: 38 }, { k: "lampiao", x: 29, z: 38 },
      // oficina: a bigorna, a última espada pela metade e o metal da estrada em pilha
      { k: "bigorna", x: 13, z: 38 }, { k: "bancada", x: 9, z: 38.5 }, { k: "braseiro", x: 15.4, z: 36.4 }, { k: "lingotes", x: 8, z: 34.8, v: "ferro" }, { k: "lingotes", x: 10.4, z: 34.8, v: "bronze" }, { k: "armeiro", x: 17, z: 34 }, { k: "sacos", x: 18.6, z: 42.6 }, { k: "lampiao", x: 13, z: 34 },
      { k: "lampiao", x: 13.6, z: 22, v: "apagado" },
      // alojamento: doze camas feitas, a mesa das ordens não está aqui
      ...varios("beliche", [[6, 10.6], [8.4, 10.6], [10.8, 10.6], [13.2, 10.6], [15.6, 10.6], [17.6, 10.7]]), { k: "mesa-longa", x: 11, z: 15, v: "milicia" }, { k: "varal", x: 9, z: 20.4, v: "milicia" }, { k: "lampiao", x: 12, z: 10 }, { k: "bau", x: 5.8, z: 19.6, ry: Math.PI / 2 },
      // celeiro grande: arcas de trigo do império, vazias, e em volta o que se veio esconder
      ...varios("pilastra", [25, 30].flatMap((z) => [26, 31, 36].map((x): [number, number] => [x, z]))),
      { k: "lingotes", x: 23, z: 23.8, v: "ferro" }, { k: "lingotes", x: 28.4, z: 23.8, v: "bronze" }, { k: "lingotes", x: 33.6, z: 23.8, v: "ferro" }, { k: "lingotes", x: 39, z: 23.8, v: "bronze" }, { k: "armeiro", x: 41.8, z: 27, ry: -Math.PI / 2 }, { k: "bau", x: 41.4, z: 30.8, ry: -Math.PI / 2 }, { k: "manequim", x: 23.4, z: 31.4 }, { k: "manequim", x: 28.6, z: 31.6 }, { k: "lampiao", x: 26, z: 23 }, { k: "lampiao", x: 36, z: 23 },
      // a última sala: a mesa das ordens virada pra porta, e a bandeira da milícia
      ...varios("pilastra", [8, 16].flatMap((z) => [26, 31, 37].map((x): [number, number] => [x, z]))),
      { k: "ordens", x: 34, z: 6.4 }, { k: "estandarte", x: 31.4, z: 5 }, { k: "estandarte", x: 36.8, z: 5 }, { k: "barricada", x: 24.4, z: 12, ry: Math.PI / 2 }, { k: "barricada", x: 24.4, z: 16.6, ry: Math.PI / 2 - 0.2 }, { k: "armeiro", x: 28, z: 5 }, { k: "armeiro", x: 40, z: 5 }, { k: "lingotes", x: 41, z: 18.4, v: "ferro" }, { k: "lampiao", x: 30, z: 5 }, { k: "lampiao", x: 38, z: 5 }, { k: "braseiro", x: 41, z: 12 },
    ],
    notas: [
      { x: 36, z: 37, titulo: "Celeiro da estrada", texto: "“Quem viaja pela estrada come do império.” A espiga e a roda, em pedra. O trigo acabou antes do império." },
      { x: 12, z: 37, titulo: "Bigorna", texto: "Uma espada pela metade. O ferreiro parou no meio da batida." },
      { x: 12, z: 13, titulo: "Alojamento", texto: "Doze camas esticadas, régua no lençol. O lençol está preto de mofo." },
      { x: 28, z: 25, titulo: "O ferro da estrada", texto: "Cada lingote tem o carimbo de uma ferraria roubada por Varro. Isto ia ser devolvido." },
      { x: 34, z: 8, titulo: "Ordem escrita", texto: "“Segurem até eu mandar gente. Capitã Helena.” A data é do outono passado." },
    ],
    props: [],
    zones: [
      { mix: [["miliciano-endoidado", 2], ["besteiro-endoidado", 1]], x: 28, z: 39 }, { mix: [["miliciano-endoidado", 3]], x: 15, z: 41 }, { mix: [["miliciano-endoidado", 1], ["besteiro-endoidado", 2]], x: 14, z: 29 },
      { mix: [["miliciano-endoidado", 2], ["cabo-endoidado", 1]], x: 11, z: 18 }, { mix: [["besteiro-endoidado", 2]], x: 16, z: 13 },
      { mix: [["miliciano-endoidado", 3], ["cabo-endoidado", 1]], x: 28, z: 28 }, { mix: [["besteiro-endoidado", 2], ["miliciano-endoidado", 2]], x: 39, z: 28 },
      { mix: [["rangel", 1]], x: 33, z: 12, levels: [20, 20], boss: true },
    ],
  };
}
export const CELEIRO_ANDARES: (() => AndarMina)[] = [terreiro, porao, paiol];
export const CELEIRO_ENTRADA: [number, number] = noMundo("estrada", 80, 102);

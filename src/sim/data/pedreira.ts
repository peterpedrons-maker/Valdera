// PEDREIRA DE SALGEMA (masmorra de garimpo 43–45, Salinas Mortas). Masmorra de CRIATURA: gente, nenhuma. Só o que gente deixou esculpido.
// Planta feita à mão, uma história só, de cima pra baixo:
//
//   Antes de ser deserto aquilo era fundo de mar, e debaixo do fundo tinha uma pedreira. Duzentos anos cortando sal com o mar inteiro em cima
//   do teto. Quem descia ficava seis meses. Pra não esquecer, cada um esculpia no sal quem tinha deixado lá em cima: a mãe, a noiva, o irmão.
//   Sal guarda bem. A regra era uma só: quem sobe de vez raspa o nome da base, porque estátua com nome espera.
//   Na noite em que o mar foi embora o teto gemeu, e todo mundo subiu correndo, achando que a água ia entrar. Setecentas estátuas, setecentos
//   nomes, e ninguém pra raspar. No primeiro ano elas esperaram. No segundo pegaram o cinzel, que estava no chão, e começaram a fazer quem
//   tinha ido embora. A primeira cópia ficou parecida. A segunda foi feita olhando a primeira.
//   No salão de baixo tem um gigante esculpido como coluna, de braços erguidos. Duzentos anos segurando o mar. O mar foi embora, e ninguém
//   avisou. Ele continua segurando. Não tem mais nada em cima dele, e ele não sabe baixar os braços.
//
// 1º andar: a boca, onde se pesava homem e sal. 2º: a capela que eles escavaram nos domingos. 3º: o salão do Esteio.
// Cores: branco sujo e madeira em cima; na capela o sal é claro e deixa passar luz de vela; embaixo, verde de salmoura e o casco de um navio.
import { noMundo } from "./ilhas";
import { FS, Planta, type AndarMina, type Obra } from "./mina";

const W = Math.PI / 2;
const varios = (k: Obra["k"], l: [number, number, number?, number?, string?][]): Obra[] => l.map(([x, z, n, ry, v]) => ({ k, x, z, n, ry, v }));
const SOLIDO: Partial<Record<Obra["k"], [number, number]>> = {
  "bloco-sal": [2, 2], "carro-bloco": [2, 3], "baia-cavalo": [3, 3], "balanca-sal": [2, 1], "mesa-soldo": [3, 1], "estatua-saudade": [1, 1], "candelabro-sal": [1, 1], "picaretas-monte": [1, 1], "sino-mare": [1, 1], "cacamba-sal": [1, 1],
  "bancada-escultor": [3, 1], "estatua-meia": [2, 2], "banco-capela": [3, 1], "altar-sal": [4, 2], "molde-rosto": [1, 1], "coluna-sal": [1, 1], "barco-sal": [2, 3], "ancora-teto": [1, 1], "escora-velha": [1, 1], "estalagem-sal": [2, 1], "guincho-sal": [2, 1], "casco-teto": [10, 3],
};
function trava(a: AndarMina): AndarMina {
  for (const o of a.obras) {
    const q = SOLIDO[o.k];
    if (!q) continue;
    const vira = Math.abs(Math.sin(o.ry ?? 0)) > 0.7, w = vira ? q[1] : q[0], d = vira ? q[0] : q[1], x0 = Math.round(o.x - (w - 1) / 2), z0 = Math.round(o.z - (d - 1) / 2);
    for (let z = z0; z < z0 + d; z++) for (let x = x0; x < x0 + w; x++) if (a.open[z * FS + x] === 1) a.open[z * FS + x] = 2;
  }
  return a;
}

// ================================================================= 1º andar: a boca da pedreira
function boca(): AndarMina {
  const P = new Planta()
    .sala(19, 37, 29, 43) // o pé da escada: o quadro dos nomes
    .sala(23, 34, 25, 36)
    .sala(13, 16, 35, 33) // o salão do cabrestante
    .sala(3, 20, 9, 36).sala(10, 25, 12, 27) // a cocheira de quem nunca viu sol
    .sala(39, 20, 45, 35).sala(36, 25, 38, 27) // a balança e o soldo
    .sala(5, 4, 19, 13).sala(15, 14, 17, 15) // a galeria de corte
    .sala(26, 5, 43, 13).sala(30, 14, 32, 15) // a segunda galeria, e a rampa
    .sala(20, 8, 25, 10);
  return {
    sub: "A boca da pedreira · 1º andar", levels: [43, 44], open: P.open, up: [24, 42], down: [40, 7], trilhos: [], degraus: ["sobe", "desce"],
    obras: [
      { k: "quadro-nomes", x: 24, z: 37 }, ...varios("lamparina-sal", [[20, 37], [28, 37, 1]]), { k: "estatua-saudade", x: 20, z: 41, n: 0, ry: 0.5 }, { k: "estatua-saudade", x: 28, z: 41, n: 1, ry: -0.5 }, { k: "nome-base", x: 21.6, z: 41.4 }, { k: "sino-mare", x: 28, z: 38.6 },
      // o salão: o cabrestante no meio, a trilha gasta dos cavalos em volta, e os blocos que ninguém veio buscar
      { k: "trilha-cavalo", x: 24, z: 25, n: 7 }, ...varios("bloco-sal", [[15.5, 18.5, 0], [33.5, 18.5, 1], [15.5, 31.5, 2], [33.5, 31.5, 0]]), ...varios("candelabro-sal", [[18, 17], [30, 17], [18, 32], [30, 32]]), { k: "guincho-sal", x: 24, z: 17 }, { k: "cacamba-sal", x: 27, z: 18 }, { k: "corda-poco", x: 21, z: 19 },
      ...varios("parede-corte", [[15, 16, 3], [33, 16, 3]]), ...varios("po-sal", [[20, 28, 2], [29, 22, 3]]),
      // a cocheira: baia com nome, ferradura, e um pedaço de céu pintado na parede pra eles verem
      ...varios("baia-cavalo", [[4, 22, 0, W], [4, 26, 1, W], [4, 30, 2, W]]), { k: "ceu-pintado", x: 6, z: 20 }, { k: "lamparina-sal", x: 9, z: 23, ry: -W }, { k: "lamparina-sal", x: 9, z: 31, ry: -W }, { k: "cacamba-sal", x: 8.4, z: 35.4, n: 1 }, { k: "ferraduras", x: 7, z: 34 },
      // a balança: pesava-se o homem na descida e na subida, pra ver se ele levava sal
      { k: "balanca-sal", x: 42, z: 22 }, { k: "mesa-soldo", x: 42, z: 31 }, ...varios("saquinhos-soldo", [[44.4, 25.4, 0], [40, 34.4, 1]]), { k: "riscos-meses", x: 41, z: 20, n: 6 }, { k: "lamparina-sal", x: 45, z: 28, ry: -W }, { k: "lamparina-sal", x: 44, z: 20 }, { k: "estalagem-sal", x: 44, z: 34.6 },
      // as galerias: marca de picareta de duzentos anos, e uma mais nova, mais funda, que não acerta o esquadro
      ...varios("parede-corte", [[8, 4, 4], [15, 4, 4], [30, 5, 4], [38, 5, 4]]), ...varios("bloco-sal", [[6.5, 11.5, 1], [28.5, 11.5, 2]]), { k: "carro-bloco", x: 12, z: 10.6, ry: W }, { k: "picaretas-monte", x: 18, z: 6 }, ...varios("lamparina-sal", [[11.4, 4], [34, 5, 1], [43, 11, 0, -W]]), { k: "estatua-meia", x: 35.5, z: 11.5, n: 0 }, { k: "estatua-saudade", x: 42, z: 12, n: 2, ry: -0.6 }, ...varios("po-sal", [[13, 7, 3], [34, 9, 3]]), { k: "nome-base", x: 40.6, z: 12.4, n: 1 },
    ],
    notas: [
      { x: 24, z: 39, titulo: "Quadro dos nomes", texto: "Setecentos ganchos, uma plaquinha em cada. Quem sobe leva a sua. Ninguém levou." },
      { x: 21, z: 40, titulo: "Mulher de sal", texto: "Bem-feita. Na base, “Rosa”. O chão na frente dela está gasto por dentro do nome." },
      { x: 27, z: 39, titulo: "Sino da maré", texto: "Um toque: maré cheia. Dois: goteira. Três: corre. A corda arrebentou no terceiro." },
      { x: 24, z: 32, titulo: "A trilha", texto: "Quatro cavalos puxavam a roda. O sulco tem um palmo de fundo. Tem um sulco mais novo por cima, e quem fez não tem casco." },
      { x: 7, z: 21, titulo: "Um pedaço de céu", texto: "Azul, com duas nuvens e um pássaro torto. Pintaram na altura do olho de um cavalo." },
      { x: 6, z: 28, titulo: "Baia do Sereno", texto: "“Desceu com três anos. Subiu com vinte e dois. Ficou parado na porta até anoitecer.”" },
      { x: 42, z: 24, titulo: "Balança de gente", texto: "Pesava-se na descida e na subida. Se voltasse mais pesado, revista. Se voltasse mais leve, ninguém perguntava." },
      { x: 42, z: 33, titulo: "O soldo", texto: "Pago em sal. Está tudo aqui, em saquinhos, com nome. Setecentos." },
      { x: 12, z: 6, titulo: "Duas mãos", texto: "Os cortes velhos são retos. Os novos são fundos e tortos, de quem viu fazer e nunca fez." },
      { x: 35, z: 9, titulo: "Quase", texto: "Uma mão, meio ombro, um pedaço de rosto. Quem esculpiu desistiu, ou foi chamado. Ele ficou do jeito que estava." },
    ],
    props: [],
    zones: [
      { mix: [["copia-mineiro", 2]], x: 24, z: 39 }, { mix: [["copia-mineiro", 3]], x: 17, z: 25 }, { mix: [["arandela", 4]], x: 31, z: 21 }, { mix: [["copia-mineiro", 2], ["arandela", 2]], x: 31, z: 29 }, { mix: [["arandela", 4]], x: 7, z: 25 }, { mix: [["copia-mineiro", 3]], x: 7, z: 33 },
      { mix: [["saudade-sal", 2]], x: 41, z: 27 }, { mix: [["rascunho", 1], ["copia-mineiro", 1]], x: 14, z: 7 }, { mix: [["rascunho", 1], ["saudade-sal", 1]], x: 32, z: 9 }, { mix: [["copia-mineiro", 3]], x: 39, z: 10 },
      { mix: [["cabrestante", 1]], x: 24, z: 25, levels: [43, 43], boss: true },
    ],
  };
}

// ================================================================= 2º andar: a capela dos domingos
function capela(): AndarMina {
  const P = new Planta()
    .sala(36, 34, 44, 42) // o pé da rampa
    .sala(33, 37, 35, 39)
    .sala(4, 30, 32, 43) // a oficina: as estátuas em fila, da mais parecida pra menos
    .sala(17, 26, 21, 29)
    .sala(9, 5, 29, 25) // a capela
    .sala(30, 13, 33, 15)
    .sala(34, 5, 44, 24) // o ateliê do mestre
    .sala(38, 25, 40, 33); // de volta pro pé da rampa
  return {
    sub: "A capela dos domingos · 2º andar", levels: [44, 45], open: P.open, up: [41, 41], down: [42, 7], trilhos: [], degraus: ["sobe", "desce"],
    obras: [
      { k: "lamparina-sal", x: 40, z: 34 }, { k: "bloco-sal", x: 37.5, z: 40.5, n: 1 }, { k: "estatua-saudade", x: 43, z: 35.4, n: 3, ry: -0.4 }, { k: "po-sal", x: 40, z: 38, n: 3 },
      // a oficina: cada fila foi feita olhando a de trás
      ...varios("estatua-saudade", [[7, 33, 0], [10, 33, 1], [13, 33, 2], [24, 33, 3], [27, 33, 4], [30, 33, 5]]), ...varios("estatua-saudade", [[7, 37, 10], [10, 37, 11], [27, 37, 13], [30, 37, 14]]), ...varios("estatua-meia", [[8.5, 41.5, 1], [27.5, 41.5, 2]]), { k: "bancada-escultor", x: 13, z: 41.4 }, { k: "bancada-escultor", x: 23, z: 41.4, n: 1 }, { k: "cinzeis-fila", x: 12, z: 30 }, { k: "cinzeis-fila", x: 26, z: 30, n: 1 },
      ...varios("lamparina-sal", [[8, 30], [23, 30, 1], [32, 34, 0, -W], [4, 38, 0, W]]), ...varios("po-sal", [[14, 37, 4], [22, 37, 4], [9, 39, 2]]), ...varios("nome-base", [[8.4, 34.4, 2], [25.4, 34.4, 3], [11.4, 38.4, 4]]),
      // a capela: tudo de sal, banco, altar e janela. A luz vem de trás da parede e não devia
      { k: "altar-sal", x: 19, z: 7.6 }, ...varios("vitral-sal", [[13, 5, 0], [19, 5, 1], [25, 5, 2]]), ...varios("banco-capela", [[13, 17, 0], [13, 20, 1], [13, 23, 2], [25, 17, 1], [25, 20, 2], [25, 23, 0]]), ...varios("coluna-sal", [[10, 9, 0], [28, 9, 1], [10, 15, 2], [28, 15, 0]]), ...varios("relevo-sal", [[9, 12, 0, W], [9, 20, 1, W], [29, 20, 2, -W]]), { k: "lustre-marca", x: 19, z: 14, n: 4 },
      ...varios("candelabro-sal", [[15, 8], [23, 8]]), ...varios("vela-toco", [[13, 16, 3], [25, 21.8, 2], [18, 21, 4]]),
      // o ateliê: trinta rostos na parede, todos do mesmo homem, cada um com menos coisa
      { k: "moldes-parede", x: 39, z: 5, n: 9 }, { k: "bancada-escultor", x: 36.4, z: 12, ry: W, n: 2 }, { k: "estatua-meia", x: 42.5, z: 20.5, n: 3 }, ...varios("molde-rosto", [[35.4, 20, 0], [43.6, 14, 1]]), ...varios("lamparina-sal", [[36, 5], [44, 11, 0, -W], [34, 17, 1, W]]), { k: "espelho-agua", x: 38, z: 20 }, { k: "po-sal", x: 40, z: 15, n: 4 }, { k: "nome-base", x: 41.4, z: 22, n: 5 },
    ],
    notas: [
      { x: 10, z: 35, titulo: "Primeira fila", texto: "Parecidos. Um tem até a cicatriz na sobrancelha. Na base, em vez do nome, está escrito “ele”." },
      { x: 28, z: 39, titulo: "Terceira fila", texto: "Feitos olhando a segunda. Os dedos viraram quatro. O sorriso ficou no lugar do olho." },
      { x: 13, z: 39, titulo: "Bancada", texto: "O cinzel serve melhor na mão de sal do que serviu na outra." },
      { x: 19, z: 10, titulo: "Altar", texto: "Escavado em trinta domingos, à luz de sebo. Em volta da borda, muito pequeno: “pra ela ver quando descer”." },
      { x: 19, z: 17, titulo: "Embaixo do lustre", texto: "Um círculo limpo no pó, e cera no chão em volta. A corrente está aqui. O lustre, não." },
      { x: 12, z: 18, titulo: "Banco da frente", texto: "Tem marca de joelho. Duas são de gente. As outras afundaram mais." },
      { x: 28, z: 12, titulo: "Janela", texto: "Sal tão fino que passa luz. Do outro lado é rocha. Alguém pôs uma vela lá dentro, e a vela não acaba." },
      { x: 39, z: 7, titulo: "Trinta rostos", texto: "Do mesmo homem, de memória. O primeiro tem tudo. No nono falta o nariz. No último não tem mais nada, só o jeito de inclinar a cabeça." },
      { x: 38, z: 18, titulo: "Bacia d'água", texto: "Parada, pra se ver. Quem trabalhava aqui queria conferir se ainda se parecia com alguém." },
    ],
    props: [],
    zones: [
      { mix: [["copia-mineiro", 3]], x: 40, z: 37 }, { mix: [["copia-mineiro", 3], ["saudade-sal", 1]], x: 28, z: 35 }, { mix: [["rascunho", 1], ["copia-mineiro", 2]], x: 18, z: 35 }, { mix: [["saudade-sal", 3]], x: 9, z: 35 }, { mix: [["arandela", 5]], x: 19, z: 28 },
      { mix: [["saudade-sal", 2], ["arandela", 2]], x: 13, z: 12 }, { mix: [["arandela", 5]], x: 25, z: 12 }, { mix: [["salmoura-viva", 2]], x: 39, z: 29 }, { mix: [["rascunho", 2]], x: 37, z: 22 },
      { mix: [["lustre-mor", 1]], x: 19, z: 18, levels: [44, 44], boss: true }, { mix: [["mestre-cinzel", 1]], x: 40, z: 13, levels: [44, 44], boss: true },
    ],
  };
}

// ================================================================= 3º andar: o salão do Esteio
function salao(): AndarMina {
  const P = new Planta()
    .sala(4, 36, 14, 43)
    .sala(15, 39, 18, 41)
    .sala(19, 32, 43, 43) // a beira do lago
    .sala(35, 27, 38, 31)
    .sala(22, 19, 43, 26) // debaixo do casco
    .sala(17, 21, 21, 23)
    .sala(5, 5, 37, 18).sala(8, 19, 16, 26); // o salão
  P.fecha(19, 32, 33, 34).fecha(39, 32, 43, 34); // a salmoura
  P.fecha(5, 5, 9, 9).fecha(33, 5, 37, 9); // e os dois cantos que ela comeu
  return {
    sub: "O salão do Esteio · 3º andar", levels: [44, 45], open: P.open, up: [8, 42], down: null, trilhos: [], degraus: ["sobe"], agua: [[19, 32, 33, 34], [39, 32, 43, 34], [5, 5, 9, 9], [33, 5, 37, 9]],
    obras: [
      { k: "lamparina-sal", x: 9, z: 36 }, { k: "placa-fundo", x: 12, z: 36 }, { k: "bloco-sal", x: 5.5, z: 38.5, n: 2 }, { k: "escora-velha", x: 14, z: 37 }, { k: "escora-velha", x: 14, z: 43, n: 1 },
      // a beira: um lago que não estava aqui, e um barco de sal que eles faziam pra rir
      { k: "barco-sal", x: 26, z: 36.6, ry: 0.2 }, ...varios("coluna-sal", [[22, 41, 0], [30, 41, 1], [38, 41, 2]]), ...varios("luz-salmoura", [[26, 33, 5], [41, 33, 3]]), ...varios("candelabro-sal", [[20, 37], [42, 37]]), { k: "conchas-chao", x: 34, z: 39 }, { k: "estatua-saudade", x: 42, z: 42, n: 12, ry: -0.7 },
      // debaixo do casco: o navio que furou o teto na noite em que a água saiu
      { k: "casco-teto", x: 32.5, z: 20 }, { k: "ancora-teto", x: 26, z: 22 }, { k: "rede-pendurada", x: 40, z: 19 }, ...varios("escora-velha", [[24, 25, 0], [36, 25, 1], [42, 22, 0]]), { k: "conchas-chao", x: 27, z: 24, n: 1 }, { k: "luz-furo", x: 34, z: 23.4 }, { k: "po-sal", x: 38, z: 23, n: 3 },
      // o salão: a marca dos dois pés dele, funda de duzentos anos, no meio de tudo
      { k: "pes-esteio", x: 21, z: 9 }, ...varios("coluna-sal", [[12, 8, 1], [30, 8, 2], [12, 16, 0], [30, 16, 1]]), ...varios("luz-salmoura", [[7, 7, 3], [35, 7, 3]]), ...varios("candelabro-sal", [[16, 6], [26, 6], [9, 20], [15, 25]]), ...varios("relevo-sal", [[14, 5, 3], [28, 5, 4]]), { k: "teto-caido", x: 34, z: 14 }, { k: "teto-caido", x: 8, z: 14, n: 1 }, { k: "po-sal", x: 21, z: 14, n: 6 }, { k: "placa-esteio", x: 21, z: 5 },
    ],
    notas: [
      { x: 12, z: 38, titulo: "Quarenta braças", texto: "“Daqui pra cima: sal, 6. Areia, 2. Mar, 40.” Alguém riscou o 40, e não pôs nada no lugar." },
      { x: 26, z: 39, titulo: "Barco de sal", texto: "Feito de brincadeira, num domingo. Dentro tem um remo de verdade." },
      { x: 32, z: 39, titulo: "Conchas", texto: "No chão da pedreira, a oito braças debaixo do fundo do mar. Vieram pelo furo." },
      { x: 32, z: 24, titulo: "O furo", texto: "Um navio encostou no fundo com o peso todo, e o fundo não aguentou. A âncora desceu primeiro. Pelo buraco entra um fio de dia." },
      { x: 40, z: 21, titulo: "Rede", texto: "Ainda tem peixe. De sal." },
      { x: 12, z: 23, titulo: "O chão vibra", texto: "Devagar, uma vez a cada tanto. Parece alguém trocando o peso de perna." },
      { x: 21, z: 7, titulo: "A placa", texto: "“Esteio Mestre. Segura o mar. Não encostar.” Embaixo, com outra letra, de quem subiu correndo: “desculpa”." },
    ],
    props: [],
    zones: [
      { mix: [["salmoura-viva", 2]], x: 9, z: 40 }, { mix: [["salmoura-viva", 2], ["copia-mineiro", 1]], x: 24, z: 39 }, { mix: [["rascunho", 1], ["saudade-sal", 2]], x: 36, z: 39 }, { mix: [["salmoura-viva", 3]], x: 28, z: 24 }, { mix: [["rascunho", 2]], x: 39, z: 24 }, { mix: [["saudade-sal", 2], ["arandela", 3]], x: 12, z: 22 }, { mix: [["arandela", 5]], x: 33, z: 12 }, { mix: [["copia-mineiro", 3]], x: 9, z: 12 },
      { mix: [["esteio", 1]], x: 21, z: 11, levels: [45, 45], boss: true },
    ],
  };
}
export const PEDREIRA_ANDARES = [() => trava(boca()), () => trava(capela()), () => trava(salao())];
export const PEDREIRA_ENTRADA: [number, number] = noMundo("salinas", -337, -146);

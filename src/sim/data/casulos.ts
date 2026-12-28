// CASULOS DO BREU (masmorra de especialidade 33–35, Mata do Breu: arcos e bestas). Planta feita à mão, uma história só, de cima pra baixo:
//
//   Corda de arco comum afrouxa na chuva. A do império não afrouxava: era fio de aranha do Breu, torcido nesta garganta, na CORDOARIA.
//   Quem cuidava era a Casa da Caçada, dezoito caçadores. O trato era simples: um cervo por semana pra cada aranha, e ela dava o fio.
//   Comiam na mão. A mais velha, a Rendeira, já não enxergava, e vinha pelo guizo.
//   Há sessenta anos quarenta lenhadores passaram a cortar dia e noite. Com o barulho os cervos foram embora. Onze dias sem cervo.
//   As aranhas já tinham aprendido que lampião é quem traz a comida. E naquela noite havia quarenta lampiões acesos na mata.
//   Mestra Leocádia, a caçadora-mor, deu a ordem: apagar todos, um por um, de luva molhada, sem dizer por quê, que não havia tempo.
//   Nenhum lenhador foi comido. No escuro, nenhum achou a volta. É esta a resposta que o Irineu procura.
//   Os dezoito voltaram pra buscar, noite após noite, e foram voltando mordidos. O veneno faz dormir, e o fio guarda: dentro do casulo o
//   coração bate uma vez por minuto, e ninguém envelhece. Combinaram o turno: um vela um ano, acorda o próximo e dorme.
//   Dezessete cumpriram. A última era ela. Faz quarenta e três anos que devia ter acordado o primeiro. Não acorda, porque quem acordar vai
//   perguntar se acharam os quarenta. Quem se levanta aqui levanta dormindo: o corpo sai, a pessoa fica no casulo. Ninguém morre: volta a dormir.
//   O Valente caiu numa armadilha do Quirino. Ela estancou, enrolou e pendurou na entrada o lampião dele, aceso. É o único que ela não apagou.
//
// 1º andar, a cordoaria: a corda é do tamanho da casa, e quem torce anda de costas. 2º, o viveiro: as baias, as armadilhas viradas pra dentro
// e a Rendeira. 3º, o dormitório: dezoito leitos, o turno que não virou, os quarenta lampiões que ela limpa toda noite.
// Luz: aqui ninguém acende fogo, que as aranhas vêm. É vaga-lume no vidro.
import { noMundo } from "./ilhas";
import { FS, Planta, type AndarMina, type Obra } from "./mina";

const W = Math.PI / 2;
const varios = (k: Obra["k"], l: [number, number, number?, number?, string?][]): Obra[] => l.map(([x, z, n, ry, v]) => ({ k, x, z, n, ry, v }));

// ================================================================= 1º andar: a cordoaria
function cordoaria(): AndarMina {
  const P = new Planta()
    .sala(31, 34, 42, 39) // atrás da cortina: onde se pendurava a luva
    .sala(35, 32, 37, 33)
    .sala(5, 24, 43, 31) // a carreira: a corda sai do tamanho dela
    .sala(27, 21, 29, 23).sala(22, 8, 42, 20) // as rocas
    .sala(19, 13, 21, 15).sala(6, 7, 18, 19) // a sala dos arcos
    .sala(8, 20, 10, 23);
  // a carreira tem a corda esticada no meio, em cima dos cavaletes: passa-se pelas pontas e por dois vãos
  P.fecha(14, 27, 21, 27).fecha(25, 27, 32, 27).fecha(36, 27, 39, 27);
  P.fecha(26, 12, 27, 13).fecha(31, 12, 32, 13).fecha(36, 12, 37, 13).fecha(26, 17, 27, 18).fecha(31, 17, 32, 18).fecha(36, 17, 37, 18);
  P.fecha(11, 12, 13, 13);
  for (let z = 40; z <= 42; z++) for (let x = 33; x <= 38; x++) P.open[z * FS + x] = 2;
  return {
    sub: "A cordoaria · 1º andar", levels: [33, 34], open: P.open, up: [35, 39], down: [8, 9], trilhos: [], degraus: ["desce"],
    obras: [
      { k: "cortina-rasgada", x: 35.5, z: 40 }, { k: "luvas-fila", x: 40, z: 34 }, { k: "vidro-lume", x: 33, z: 34 }, { k: "mesa-trato", x: 32.6, z: 37.6, ry: W }, { k: "casulo-pe", x: 41.6, z: 38.4, n: 0.9 }, { k: "seda-chao", x: 36, z: 37.4, n: 1 },
      // a carreira: roda de torcer no leste, a corda em cima dos cavaletes, o carro do cordoeiro no oeste e o chão gasto de tanto andar
      { k: "roda-torcer", x: 41, z: 27 }, { k: "corda-longa", x: 17.5, z: 27, n: 8 }, { k: "corda-longa", x: 28.5, z: 27, n: 8 }, { k: "corda-longa", x: 37.5, z: 27, n: 4 }, { k: "carro-cordoeiro", x: 12.4, z: 27 }, { k: "trilha-costas", x: 23, z: 29 },
      ...varios("vidro-lume", [[8, 24], [15, 24], [22, 24], [33, 24], [40, 24]]), ...varios("carreteis", [[18.5, 24], [36.6, 24]]), ...varios("manta-seda", [[12, 24, 1], [42.4, 24, 0.8], [25.4, 24, 0.9]]), { k: "amostras", x: 5.6, z: 26, ry: W }, { k: "caixas-corda", x: 42, z: 30.4 }, { k: "caixas-corda", x: 6.4, z: 30.6, n: 2 }, { k: "seda-chao", x: 30, z: 30, n: 1.2 }, { k: "seda-chao", x: 12, z: 30, n: 1 },
      // as rocas: seis, uma por moça da vila que vinha fiar de dia
      ...varios("roca", [[26.5, 12.5], [31.5, 12.5], [36.5, 12.5], [26.5, 17.5, 1], [31.5, 17.5], [36.5, 17.5, 2]]), { k: "meada-varal", x: 32, z: 8 }, { k: "carreteis", x: 25, z: 8 }, { k: "carreteis", x: 39, z: 8 }, ...varios("vidro-lume", [[28.4, 8], [35.6, 8], [41.6, 8]]), { k: "tina-lavar", x: 41, z: 19 }, { k: "seda-chao", x: 34, z: 15, n: 1.2 }, { k: "seda-chao", x: 24, z: 15, n: 0.8 }, { k: "casulo-pe", x: 23, z: 19, n: 1 },
      // os arcos: prontos, encordoados, sem dono. Na parede, o peso que cada corda segurou
      { k: "arcos-fila", x: 12, z: 7 }, { k: "bestas-fila", x: 16.6, z: 7 }, { k: "bancada-arco", x: 12, z: 12.6 }, { k: "prova-peso", x: 17, z: 17 }, { k: "barril-flecha", x: 6.8, z: 18.2 }, { k: "barril-flecha", x: 7.8, z: 18.8, n: 1 }, { k: "cervo-alvo", x: 6.6, z: 14, ry: W }, ...varios("vidro-lume", [[9.6, 7], [14.6, 7]]), { k: "manta-seda", x: 6.8, z: 7, n: 0.7 },
    ],
    notas: [
      { x: 36, z: 37, titulo: "Cortina, por dentro", texto: "O rasgo já foi costurado muitas vezes, sempre com o mesmo ponto. O último ainda está úmido." },
      { x: 40, z: 36, titulo: "Dezoito pares de luva", texto: "Couro grosso, ressecado de água. As pontas dos dedos estão chamuscadas. Quem apaga fogo com a mão faz assim." },
      { x: 34, z: 38, titulo: "Livro do trato", texto: "“Um cervo por semana, cada uma.” As contas são certas por cento e vinte anos. Depois: “sem cervo”. Onze linhas iguais." },
      { x: 23, z: 26, titulo: "A carreira", texto: "Corda não tem emenda: sai do tamanho da casa. O cordoeiro prende a ponta e anda de costas, contando os passos." },
      { x: 7, z: 28, titulo: "Amostras", texto: "Cânhamo, tripa, linho, tendão. Todas rebentadas. A última é fina e branca, e o prego entortou antes." },
      { x: 29, z: 15, titulo: "Seis rocas", texto: "As moças da vila vinham fiar de dia. Combinaram de não perguntar de onde vinha o fio." },
      { x: 12, z: 9, titulo: "Arcos sem dono", texto: "Trinta e um, encordoados há sessenta anos. Nenhuma corda afrouxou." },
      { x: 8, z: 16, titulo: "Cervo de palha", texto: "Pra treinar tiro. Tem uma marca de dente no pescoço, de aranha nova." },
    ],
    props: [{ k: "teia", x: 31, z: 24 }, { k: "teia", x: 20, z: 13 }, { k: "teia", x: 42, z: 34 }],
    zones: [
      { mix: [["aranhico", 4]], x: 40, z: 36 }, { mix: [["cacador-dormindo", 1], ["perdigueiro", 1]], x: 37, z: 30 }, { mix: [["carretel-solto", 2]], x: 30, z: 25 }, { mix: [["cacador-dormindo", 2]], x: 24, z: 30 }, { mix: [["cordoeira", 1], ["aranhico", 3]], x: 22, z: 25 },
      { mix: [["carretel-solto", 1], ["aranhico", 3]], x: 24, z: 10 }, { mix: [["cordoeira", 2]], x: 34, z: 15 }, { mix: [["perdigueiro", 3]], x: 40, z: 11 }, { mix: [["cacador-dormindo", 1], ["cordoeira", 1]], x: 29, z: 19 },
      { mix: [["cacador-dormindo", 2], ["perdigueiro", 1]], x: 15, z: 16 }, { mix: [["carretel-solto", 2]], x: 9, z: 12 },
      { mix: [["gaspar", 1]], x: 9, z: 28, levels: [33, 33], boss: true },
    ],
  };
}

// ================================================================= 2º andar: o viveiro
function viveiro(): AndarMina {
  const P = new Planta()
    .sala(34, 5, 43, 12) // chegada
    .sala(38, 13, 40, 17)
    .sala(31, 18, 43, 31) // onde o Quirino armou
    .sala(28, 23, 30, 25)
    .sala(9, 16, 27, 32) // a câmara da Rendeira
    .sala(36, 32, 38, 34).sala(27, 35, 43, 42) // a despensa
    .sala(14, 33, 16, 35).sala(5, 36, 21, 42).sala(22, 38, 26, 40) // os ovos
    .sala(11, 13, 13, 15).sala(5, 5, 19, 12); // a descida
  P.fecha(34, 21, 35, 22).fecha(39, 25, 40, 26).fecha(33, 28, 34, 28);
  for (const [x, z] of [[12, 19], [24, 19], [12, 29], [24, 29]]) P.fecha(x, z, x, z);
  P.fecha(30, 37, 31, 37).fecha(36, 39, 37, 39).fecha(8, 38, 9, 39).fecha(14, 40, 15, 40).fecha(18, 37, 19, 37);
  return {
    sub: "O viveiro · 1º subsolo", levels: [33, 35], open: P.open, up: [41, 7], down: [7, 7], trilhos: [], degraus: ["sobe", "desce"],
    obras: [
      { k: "guizos", x: 37, z: 5 }, { k: "vidro-lume", x: 39.6, z: 5 }, { k: "balde-sal", x: 35, z: 11.4 }, { k: "placa-nomes", x: 35, z: 5 }, { k: "seda-chao", x: 38, z: 10, n: 0.9 }, { k: "vidro-lume", x: 39, z: 13 },
      // o campo das armadilhas: boca de ferro virada pra dentro. Era pra segurar as aranhas
      ...varios("dentada", [[33, 24.4], [37.4, 20], [41.6, 22.6], [36.8, 28.6], [42, 29.4]]), { k: "bota-valente", x: 37, z: 24 }, { k: "fosso", x: 34.5, z: 21.5 }, { k: "fosso", x: 39.5, z: 25.5 }, { k: "bancada-quirino", x: 33.5, z: 28 }, { k: "rede-teto", x: 41, z: 18 }, { k: "vidro-lume", x: 33.6, z: 18 }, { k: "vidro-lume", x: 37.4, z: 18 }, { k: "lume-chao", x: 42.6, z: 27, n: 0.9 },
      // a câmara: a renda no chão levou anos. As colunas de fio seguram o teto
      { k: "renda", x: 18, z: 24 }, ...varios("coluna-fio", [[12, 19], [24, 19], [12, 29], [24, 29]]), ...varios("manta-seda", [[15, 16, 1.2], [21.4, 16, 1.2]]), { k: "ninho-rendeira", x: 18, z: 17.4 }, ...varios("baia-aranha", [[10, 23, 0, W], [26, 21.4, 1, -W], [26, 27, 2, -W]]), ...varios("lume-chao", [[9.6, 31.4, 1], [26.6, 31.6, 1.1], [9.8, 17, 0.8]]), { k: "fios-teto", x: 18, z: 30.6 },
      // a despensa: gancho, osso e o último cervo, que ninguém comeu
      { k: "ganchos-cervo", x: 32, z: 35 }, { k: "ossada-cervo", x: 30.5, z: 37 }, { k: "ossada-cervo", x: 36.5, z: 39 }, { k: "ultimo-cervo", x: 41.6, z: 37.4 }, { k: "vidro-lume", x: 35.4, z: 35 }, { k: "seda-chao", x: 33, z: 40.6, n: 1 }, { k: "casulo-pe", x: 42.4, z: 41.4, n: 0.8 }, { k: "casulo-pe", x: 28, z: 41.2, n: 1 },
      ...varios("ovos", [[8.5, 38.5, 1.2], [14.5, 40, 1], [18.5, 37, 1.1], [5.8, 41.6, 0.8]]), { k: "lume-chao", x: 11.4, z: 41.4, n: 1 }, { k: "lume-chao", x: 20.6, z: 41.4, n: 0.8 }, { k: "fios-teto", x: 11, z: 36.6 }, { k: "manta-seda", x: 9.4, z: 36, n: 0.9 },
      { k: "corda-guia", x: 12, z: 9 }, { k: "vidro-lume", x: 10.6, z: 5 }, { k: "vidro-lume", x: 16.6, z: 5 }, { k: "casulo-pe", x: 18.2, z: 11.2, n: 1.1 }, { k: "seda-chao", x: 12, z: 10, n: 1 }, { k: "caixas-corda", x: 17.6, z: 6.4 },
    ],
    notas: [
      { x: 36, z: 8, titulo: "Nomes na tábua", texto: "Mansa. Bordadeira. Dona Fina. Coxinha. Rendeira. Do lado de cada uma, o que ela gosta: “coçar entre os olhos”." },
      { x: 38, z: 8, titulo: "Guizos", texto: "Cada tratador tinha o seu toque. Quando a Rendeira perdeu a vista, foi só trocar o lampião pelo som." },
      { x: 37, z: 23, titulo: "Bota da milícia", texto: "Presa até o tornozelo. O cadarço foi desamarrado por outra pessoa, com cuidado." },
      { x: 32, z: 28, titulo: "Bancada do armador", texto: "Um desenho da garganta, com vinte e duas bocas de ferro. Todas viradas pra dentro: “Pra elas não saírem. Gente não vem aqui.”" },
      { x: 18, z: 27, titulo: "A renda", texto: "É um desenho só, da parede até a porta. Olhando de cima dá pra ver: são mãos." },
      { x: 34, z: 37, titulo: "Despensa", texto: "Os ganchos vazios brilham de gastos. No fim da parede, onze riscos." },
      { x: 40, z: 38, titulo: "O último cervo", texto: "Chegou no décimo segundo dia, com um bilhete: “Desculpe a demora.” Já não havia fome. Enrolaram sem comer." },
      { x: 12, z: 38, titulo: "Ovos", texto: "Estes nasceram depois. Nunca viram tratador, e luz pra eles é só uma coisa que se mexe." },
    ],
    props: [{ k: "teia", x: 32, z: 18 }, { k: "teia", x: 28, z: 35 }, { k: "osso", x: 29, z: 39 }, { k: "osso", x: 41, z: 40 }],
    zones: [
      { mix: [["aranhico", 4]], x: 36, z: 10 }, { mix: [["armadeiro", 1], ["perdigueiro", 2]], x: 40, z: 15 }, { mix: [["armadeiro", 2]], x: 42, z: 20 },
      { mix: [["cordoeira", 1], ["aranhico", 3]], x: 34, z: 41 }, { mix: [["mal-acordado", 1], ["aranhico", 2]], x: 40, z: 36 }, { mix: [["perdigueiro", 3]], x: 29, z: 36 },
      { mix: [["aranhico", 5]], x: 7, z: 41 }, { mix: [["cordoeira", 2]], x: 17, z: 41 }, { mix: [["cordoeira", 1], ["armadeiro", 1]], x: 24, z: 39 },
      { mix: [["mal-acordado", 1], ["cacador-dormindo", 1]], x: 15, z: 8 }, { mix: [["cacador-dormindo", 2], ["armadeiro", 1]], x: 9, z: 11 },
      { mix: [["quirino", 1]], x: 37, z: 23, levels: [34, 34], boss: true }, { mix: [["rendeira", 1]], x: 18, z: 23, levels: [34, 34], boss: true },
    ],
  };
}

// ================================================================= 3º andar: o dormitório
function dormitorio(): AndarMina {
  const P = new Planta()
    .sala(32, 5, 43, 13) // chegada
    .sala(28, 8, 31, 10).sala(12, 5, 27, 15) // o turno
    .sala(18, 16, 20, 19).sala(6, 20, 33, 31) // os dezoito leitos
    .sala(34, 25, 36, 27).sala(37, 18, 43, 33) // onde ela cuida de quem acha
    .sala(18, 32, 20, 34).sala(9, 35, 31, 44); // os quarenta lampiões
  // três fileiras de seis leitos, em pares
  for (const z of [22, 25, 28]) for (const x of [9, 13, 23, 27]) P.fecha(x, z, x + 1, z);
  P.fecha(17, 9, 19, 10).fecha(39, 24, 40, 26);
  return {
    sub: "Os que dormem · 2º subsolo", levels: [34, 35], open: P.open, up: [41, 7], down: null, trilhos: [], degraus: ["sobe"],
    obras: [
      { k: "manta-seda", x: 34, z: 5, n: 1 }, { k: "vidro-lume", x: 37, z: 5 }, { k: "arcos-fila", x: 33.8, z: 5, n: 1 }, { k: "seda-chao", x: 37, z: 11, n: 1.1 }, { k: "casulo-pe", x: 33, z: 12.4, n: 1 }, { k: "vidro-lume", x: 30, z: 8 },
      // o turno: dezoito placas e uma seta que parou
      { k: "quadro-turno", x: 19, z: 5 }, { k: "anos-parede", x: 24.6, z: 5 }, { k: "mesa-busca", x: 18, z: 9.6 }, { k: "vidro-lume", x: 15, z: 5 }, { k: "vidro-lume", x: 22, z: 5 }, { k: "pilha-mapa", x: 13, z: 14 }, { k: "seda-chao", x: 24, z: 13, n: 1 },
      // os leitos. Doze à vista; seis no fundo, encostados na parede, e um deles está aberto por dentro
      ...varios("leito", [[9.5, 22, 1], [13.5, 22, 2], [23.5, 22, 3], [27.5, 22, 4], [9.5, 25, 5], [13.5, 25, 6], [23.5, 25, 7], [27.5, 25, 8], [9.5, 28, 9], [13.5, 28, 10], [23.5, 28, 11], [27.5, 28, 12]]), ...varios("casulo-parede", [[8, 20, 13], [12, 20, 14], [16, 20, 15], [22.6, 20, 16], [27, 20, 17]]), ...varios("vidro-lume", [[10, 20], [14, 20], [25, 20], [31, 20]]), { k: "seda-chao", x: 18, z: 26, n: 1.4 }, { k: "seda-chao", x: 31, z: 29, n: 0.9 }, { k: "fios-teto", x: 18, z: 23 },
      // a enfermaria: só um caso novo em sessenta anos
      { k: "casulo-valente", x: 39.5, z: 25 }, { k: "prateleira-remedio", x: 40, z: 18 }, { k: "bacia", x: 42.4, z: 27 }, { k: "vidro-lume", x: 38, z: 18 }, { k: "vidro-lume", x: 42.4, z: 18 }, { k: "seda-chao", x: 40, z: 30, n: 0.9 }, { k: "cadeira-vela", x: 41.8, z: 24.4, ry: -W },
      // os quarenta lampiões, limpos toda noite, e o leito dela, que nunca foi usado
      ...varios("lampioes-quarenta", [[13, 35, 10], [17.4, 35, 10], [22.6, 35, 10], [27, 35, 10]]), { k: "leito-vazio", x: 28.6, z: 41 }, { k: "mesa-pano", x: 11.6, z: 41, ry: W }, { k: "cadeira-vela", x: 26, z: 42.4, ry: 2.6 }, { k: "seda-chao", x: 20, z: 41, n: 1.4 }, ...varios("vidro-lume", [[10.4, 35], [29.8, 35]]),
    ],
    notas: [
      { x: 19, z: 7, titulo: "O turno", texto: "“Um ano cada um. Acorda o próximo e vai dormir.” Dezoito placas. A seta parou na última: Leocádia." },
      { x: 25, z: 7, titulo: "Anos", texto: "Dezessete riscos, cada um com uma letra diferente. Depois quarenta e três, todos da mesma mão." },
      { x: 18, z: 12, titulo: "Mapa da busca", texto: "Quarenta alfinetes, um pra cada lampião apagado. De cada alfinete sai um fio, e nenhum fio chega em lugar nenhum." },
      { x: 11, z: 24, titulo: "Leitos", texto: "Encoste o ouvido e tenha paciência. Uma batida. Conte até sessenta. Outra." },
      { x: 25, z: 24, titulo: "Placa", texto: "“Benedita. Acordar com calma. Vai perguntar pelo irmão, que era da turma do corte.”" },
      { x: 39, z: 28, titulo: "O caso novo", texto: "A perna foi costurada com fio de viúva, ponto miúdo. Na etiqueta: “soldado, falava Valente dormindo”." },
      { x: 20, z: 37, titulo: "Quarenta lampiões", texto: "Nenhum tem pó. O vidro foi polido tantas vezes que afinou. Falta pavio em todos." },
      { x: 27, z: 40, titulo: "O leito da última", texto: "Estendido, com travesseiro. Nunca foi usado. O dela é o único que não tem o que acordar escrito na placa." },
    ],
    props: [{ k: "teia", x: 43, z: 20 }, { k: "teia", x: 32, z: 20 }],
    zones: [
      { mix: [["cacador-dormindo", 2], ["armadeiro", 1]], x: 35, z: 9 }, { mix: [["mal-acordado", 1], ["carretel-solto", 1]], x: 25, z: 9 }, { mix: [["cacador-dormindo", 1], ["armadeiro", 1], ["perdigueiro", 1]], x: 14, z: 10 },
      { mix: [["mal-acordado", 2]], x: 19, z: 22 }, { mix: [["mal-acordado", 1], ["cacador-dormindo", 1]], x: 8, z: 30 }, { mix: [["cordoeira", 1], ["aranhico", 3]], x: 30, z: 23 }, { mix: [["armadeiro", 1], ["cacador-dormindo", 2]], x: 25, z: 30 }, { mix: [["mal-acordado", 1], ["cordoeira", 1]], x: 12, z: 26 },
      { mix: [["perdigueiro", 3]], x: 38, z: 21 }, { mix: [["mal-acordado", 1], ["armadeiro", 1]], x: 41, z: 32 },
      { mix: [["leocadia", 1]], x: 20, z: 40, levels: [35, 35], boss: true },
    ],
  };
}
export const CASULOS_ANDARES: (() => AndarMina)[] = [cordoaria, viveiro, dormitorio];
export const CASULOS_ENTRADA: [number, number] = noMundo("breu", 105, -61);

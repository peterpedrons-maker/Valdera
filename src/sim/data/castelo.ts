// CASTELO DOS DESERTORES (masmorra de especialidade 38–40, Campos de Altamonte: escudos e o conjunto Desertor). Planta feita à mão, uma
// história só, de baixo pra cima:
//
//   O conde mandou mil e dois pra guerra: os dois a mais eram os filhos. Na primeira semana veio a carta com os dois nomes.
//   Um dos dois era verdade. Rodrigo caiu. Tomás viu, largou a espada e andou pra casa. Foi o primeiro. O escrivão da companhia, que
//   tinha pena, pôs a cruz nos dois.
//   Conde de tropa que deserta perde a terra: é a lei. E quem esconde desertor vai com ele pra forca. Se o pai soubesse que ele estava
//   vivo, ou entregava o filho, ou morria junto. Então Tomás não bateu na porta: ficou no mato, vendo a janela.
//   No quarto mês voltaram oitocentos, com frio e com fome. Ele conhecia a portinha da adega. Abriu o castelo pra eles, e virou sargento.
//   Veio a Coroa e cercou dois meses. Racionaram, apagaram o fogo, ergueram a ponte. Uma manhã a tropa sumiu, chamada de volta pra guerra.
//   Lá dentro ninguém acreditou. É truque: a gente desce a ponte e eles saem do mato. Faz quase um ano. A despensa está cheia e se come meia
//   fatia. O tambor ainda marca a guarda. Seis homens não desmancharam a formação desde aquele dia, porque ninguém deu a ordem.
//   Toda manhã o conde vai até o portão, bate e diz o nome inteiro. E do alto, com voz grossa pra ele não reconhecer, o Tomás responde:
//   “Não conhecemos.”
//   Quem cai aqui não morre: larga a arma, senta no chão e chora de alívio. Era só o que faltava, alguém mandar parar.
//
// A pedra que abriu a brecha não foi do inimigo. Saiu da única máquina armada no Pátio das Máquinas, por engano, no dia do teste.
// 1º andar: a brecha, a cozinha da meia fatia, a adega que virou quartel e a despensa cheia. 2º: o pátio, os gansos e o salão do tambor.
// 3º: os retratos virados, o quarto dos meninos, o mapa de um cerco que não existe e a casa da ponte.
// Cores: azul e prata da casa, desbotados; por cima, o vermelho de trapo que eles amarraram no braço pra se reconhecer no escuro.
import { noMundo } from "./ilhas";
import { FS, Planta, type AndarMina, type Obra } from "./mina";

const W = Math.PI / 2;
const varios = (k: Obra["k"], l: [number, number, number?, number?, string?][]): Obra[] => l.map(([x, z, n, ry, v]) => ({ k, x, z, n, ry, v }));

// o que é sólido e fica solto na sala fecha o quadrado (largura, fundo, em quadrados inteiros). O que está na parede ou no chão não entra aqui
const SOLIDO: Partial<Record<Obra["k"], [number, number]>> = {
  "sacos-areia": [2, 1], "tina-prato": [1, 1], "lenha-contada": [1, 1], "cama-vigia-tropa": [2, 1], "cama-palha": [2, 1], "balanca-grande": [3, 1], "sacos-carimbo": [2, 1], "caderno-racao": [1, 1], "armario-armas": [2, 1], "bancada-pao": [2, 1], "fogao-castelo": [5, 1],
  "mesa-dado": [1, 1], "boneco-treino": [1, 1], "forja-escudo": [2, 1], "escudos-monte": [2, 1], "horta-elmo": [3, 1], fogareiro: [1, 1], "mastro-casa": [1, 1], "abrigo-ganso": [3, 1], "ninho-ganso": [1, 1], "cocho-tropa": [2, 1], "tambor-grande": [3, 2], "catre-tropa": [2, 1], "lareira-castelo": [2, 1], "lustre-caido": [2, 1], "barril-seta": [1, 1],
  "armadura-vazia": [1, 1], "etiqueta-leilao": [1, 1], "cama-menino": [2, 2], "cavalo-pau": [1, 1], "bau-menino": [2, 1], "espadas-pau": [1, 1], luneta: [1, 1], "arcas-soldo": [2, 1],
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

// ================================================================= 1º andar: a brecha e as despensas
function despensas(): AndarMina {
  const P = new Planta()
    .sala(30, 34, 42, 39) // a brecha: a pedra ainda está onde parou
    .sala(35, 32, 37, 33)
    .sala(22, 20, 43, 31) // a cozinha
    .sala(19, 25, 21, 27)
    .sala(5, 19, 18, 33) // a adega
    .sala(31, 17, 33, 19)
    .sala(20, 5, 43, 16) // a despensa grande
    .sala(17, 9, 19, 11)
    .sala(6, 5, 16, 14); // o pé da escada
  P.fecha(32, 35, 34, 36); // a pedra
  P.fecha(42, 23, 43, 28).fecha(38, 30, 43, 31); // as mesas compridas, encostadas na parede: no meio, tapavam o caminho e a magia
  P.fecha(8, 23, 9, 25).fecha(8, 28, 9, 30).fecha(14, 23, 15, 25).fecha(14, 28, 15, 30); // tonéis
  P.fecha(24, 8, 25, 13).fecha(38, 8, 39, 13); // estantes no meio da despensa
  for (let z = 40; z <= 42; z++) for (let x = 34; x <= 39; x++) P.open[z * FS + x] = 2;
  return {
    sub: "A brecha e as despensas · térreo", levels: [38, 39], open: P.open, up: [36, 39], down: [11, 7], trilhos: [], degraus: ["acima"],
    vao: [[33, 40, 39, 43]],
    obras: [
      { k: "pedra-catapulta", x: 33, z: 35.5 }, { k: "muro-caido", x: 36.5, z: 41 }, { k: "sacos-areia", x: 40.6, z: 37.6, ry: -0.5 }, { k: "sacos-areia", x: 31, z: 38.6, ry: 0.4 }, { k: "tapume", x: 41, z: 34 }, { k: "tapume", x: 37.4, z: 34, n: 1 }, { k: "cama-vigia-tropa", x: 41.4, z: 35.8, ry: W },
      // a cozinha: dez fogos, um aceso, ao lado da boca do corredor (na frente dela, fechava o castelo inteiro). A corda da fila, os oitocentos ganchos de caneca
      { k: "fogao-castelo", x: 38, z: 20 }, { k: "mesa-comprida", x: 42.5, z: 25.5, n: 6, ry: W }, { k: "mesa-comprida", x: 40.5, z: 30.5, n: 6 }, { k: "ganchos-caneca", x: 25.4, z: 20 }, { k: "ganchos-caneca", x: 28.8, z: 20 }, { k: "corda-fila", x: 25, z: 29 }, { k: "tina-prato", x: 42, z: 21.6 }, { k: "bancada-pao", x: 34.6, z: 30.6 }, { k: "lenha-contada", x: 23, z: 21.4 }, { k: "tocha-azul", x: 22.6, z: 20 }, { k: "tocha-azul", x: 42.4, z: 20 },
      // a adega: vinho não tem mais. Dorme-se entre os tonéis
      ...varios("tonel-tropa", [[8.5, 24], [8.5, 29], [14.5, 24], [14.5, 29]]), ...varios("cama-palha", [[5.8, 21, 0, W], [5.8, 27, 1, W], [5.8, 31.4, 2, W], [17.6, 21.4, 1, W], [17.6, 30.6, 0, W], [11.6, 32.4, 2]]), { k: "portinha", x: 11, z: 19 }, { k: "varal-tropa", x: 11.6, z: 26.5 }, { k: "tocha-azul", x: 7.4, z: 19 }, { k: "tocha-azul", x: 15, z: 19 }, { k: "rol-soldo", x: 17, z: 19 },
      // a despensa: cheia até o teto, e a balança no meio
      ...varios("estante-cheia", [[24.5, 10.5, 6, W], [38.5, 10.5, 6, W]]), { k: "balanca-grande", x: 31.5, z: 6.4 }, ...varios("presuntos", [[22, 5], [28, 5], [35.4, 5], [41, 5]]), ...varios("queijos-tropa", [[42.6, 9, 0, -W], [42.6, 13, 1, -W], [20.6, 7, 0, W]]), ...varios("sacos-carimbo", [[42, 15.6], [27.6, 15.8, 1], [35, 15.8], [21, 15.4, 1]]), { k: "caderno-racao", x: 28.6, z: 12, ry: 0.4 }, { k: "tocha-azul", x: 25.6, z: 5 }, { k: "tocha-azul", x: 38, z: 5 },
      { k: "estandarte-casa", x: 7.6, z: 5 }, { k: "estandarte-casa", x: 14.6, z: 5 }, { k: "armario-armas", x: 6.4, z: 10, ry: W }, { k: "tocha-azul", x: 9.2, z: 5 }, { k: "tocha-azul", x: 13, z: 5 }, { k: "giz-guarda", x: 16, z: 7, ry: -W },
    ],
    notas: [
      { x: 34, z: 38, titulo: "A pedra", texto: "Tem um brasão gravado: Altamonte. Quem acertou o castelo foi a máquina do próprio castelo." },
      { x: 40, z: 35, titulo: "Risco de giz", texto: "“Dia 61. Ninguém à vista. É truque.” Embaixo, com a mesma letra: “Dia 340. Ninguém à vista. É truque.”" },
      { x: 26, z: 28, titulo: "Corda da fila", texto: "Está lustrosa de mão. A fila dá três voltas na cozinha, e na ponta entregam meia fatia." },
      { x: 38, z: 22, titulo: "Dez fogos", texto: "Nove apagados pra fumaça não mostrar quantos são. Quem está de fora contaria um. De fora não tem ninguém." },
      { x: 11, z: 21, titulo: "A portinha", texto: "Dá pro mato. Serve pra menino que chegou tarde. A tranca abre com um grampo, e o arranhão do grampo é antigo." },
      { x: 16, z: 21, titulo: "Rol do soldo", texto: "Oitocentos nomes e uma coluna em branco. No alto, riscado: “pago em pedra”." },
      { x: 32, z: 8, titulo: "A balança", texto: "Num prato, o pão. No outro, os dias que faltam. Ele nunca soube quantos faltam, então o prato do pão está sempre no ar." },
      { x: 22, z: 13, titulo: "Carimbo", texto: "“Só abrir no fim do cerco.” Todos os sacos, um por um." },
    ],
    props: [{ k: "teia", x: 42, z: 34 }, { k: "teia", x: 21, z: 5 }, { k: "osso", x: 41, z: 31 }],
    zones: [
      { mix: [["sentinela-cerco", 1], ["racionado", 2]], x: 39, z: 36 }, { mix: [["racionado", 4]], x: 28, z: 29 }, { mix: [["caldeireiro", 1], ["racionado", 2]], x: 33, z: 22 }, { mix: [["sentinela-cerco", 1], ["besteiro-seteira", 1]], x: 41, z: 28 }, { mix: [["piqueiro", 2]], x: 24, z: 23 },
      { mix: [["racionado", 4]], x: 11, z: 27 }, { mix: [["piqueiro", 1], ["sentinela-cerco", 1]], x: 7, z: 21 }, { mix: [["besteiro-seteira", 2]], x: 16, z: 32 },
      { mix: [["sentinela-cerco", 2]], x: 41, z: 8 }, { mix: [["caldeireiro", 1], ["racionado", 2]], x: 22, z: 9 }, { mix: [["piqueiro", 2], ["besteiro-seteira", 1]], x: 11, z: 11 },
      { mix: [["fabricio", 1]], x: 31, z: 10, levels: [38, 38], boss: true },
    ],
  };
}

// ================================================================= 2º andar: o pátio e o salão
function patio(): AndarMina {
  const P = new Planta()
    .sala(5, 34, 15, 42) // o alto da escada: a casa da guarda
    .sala(16, 37, 18, 39)
    .sala(19, 23, 43, 43) // o pátio de armas
    .sala(9, 31, 11, 33)
    .sala(5, 19, 15, 30) // os gansos
    .sala(16, 25, 18, 27)
    .sala(30, 20, 32, 22)
    .sala(21, 5, 43, 19) // o salão
    .sala(18, 9, 20, 11)
    .sala(6, 5, 17, 15); // a escada da torre
  P.fecha(40, 26, 41, 27).fecha(21, 41, 23, 42); // o poço, a carroça
  P.fecha(25, 9, 26, 14).fecha(38, 9, 39, 14); // as mesas do salão
  P.fecha(7, 22, 9, 23); // o tanque dos gansos
  return {
    sub: "O pátio e o salão · 1º andar", levels: [38, 40], open: P.open, up: [8, 40], down: [10, 7], trilhos: [], degraus: ["abaixo", "acima"], ceu: [[19, 23, 43, 43], [5, 19, 15, 30]],
    obras: [
      { k: "mesa-dado", x: 13, z: 36 }, { k: "armario-armas", x: 5.4, z: 37, ry: W }, { k: "tocha-azul", x: 7, z: 34 }, { k: "tocha-azul", x: 13.6, z: 34 }, { k: "escudos-parede", x: 10, z: 34 }, { k: "cama-vigia-tropa", x: 14.4, z: 41, ry: -W },
      // o pátio: o quadrado pintado no chão, e os pés gastos de seis homens
      { k: "quadrado-chao", x: 31, z: 34 }, { k: "poco-castelo", x: 40.5, z: 26.5 }, { k: "carroca-parada", x: 22, z: 41.5 }, ...varios("boneco-treino", [[21, 27], [21, 31], [21, 35]]), { k: "forja-escudo", x: 41.6, z: 40.4, ry: -W }, { k: "escudos-monte", x: 38.4, z: 42.4 }, { k: "escada-muralha", x: 26, z: 23 }, { k: "escada-muralha", x: 37, z: 23, n: 1 }, { k: "horta-elmo", x: 29, z: 42.6 }, { k: "horta-elmo", x: 33.4, z: 42.6, n: 1 }, { k: "mastro-casa", x: 42.4, z: 33 }, ...varios("fogareiro", [[24, 25], [35, 24.4], [25, 38.4], [42.4, 37]]),
      // os gansos: melhores que cachorro, e botam ovo
      { k: "tanque-ganso", x: 8, z: 22.5 }, { k: "abrigo-ganso", x: 13, z: 19.8 }, { k: "ninho-ganso", x: 6.2, z: 28.6 }, { k: "ninho-ganso", x: 14.2, z: 28.8, n: 1 }, { k: "sino-alarme", x: 5.8, z: 25.6, ry: W }, { k: "cocho-tropa", x: 12, z: 24.6 }, { k: "fogareiro", x: 14, z: 23 },
      // o salão: onde dançavam. Agora é dormitório, em fileira, e o tambor em cima da mesa do conde
      { k: "tambor-grande", x: 32, z: 6.6 }, ...varios("mesa-comprida", [[25.5, 11.5, 6, W], [38.5, 11.5, 6, W]]), ...varios("catre-tropa", [[22, 8, 0, W], [22, 11, 1, W], [22, 14, 2, W], [22, 17, 0, W], [42.4, 8, 1, W], [42.4, 11, 0, W], [42.4, 14, 2, W], [42.4, 17, 1, W]]), ...varios("estandarte-casa", [[26, 5], [38, 5]]), { k: "lustre-caido", x: 32, z: 16.4 }, { k: "lareira-castelo", x: 35, z: 5 }, { k: "marca-hora", x: 28.6, z: 5 }, { k: "tocha-azul", x: 23.6, z: 5 }, { k: "tocha-azul", x: 41, z: 5 },
      { k: "escudos-parede", x: 14, z: 5 }, { k: "tocha-azul", x: 7.6, z: 5 }, { k: "tocha-azul", x: 16.4, z: 5 }, { k: "bota-fila", x: 16.6, z: 13, ry: -W }, { k: "barril-seta", x: 6.6, z: 14.2 },
    ],
    notas: [
      { x: 12, z: 38, titulo: "Jogo de dado", texto: "Apostam dias. O que ganhou mais tem quatro mil dias, e não sabe o que fazer com eles." },
      { x: 28, z: 38, titulo: "O quadrado", texto: "“Fechar escudos e não abrir até segunda ordem.” O oficial que mandou foi embora com os outros. Não houve segunda ordem." },
      { x: 33, z: 41, titulo: "Horta de elmo", texto: "Um pé de cebola em cada elmo. Deram certo. É a única coisa aqui dentro que cresceu." },
      { x: 23, z: 32, titulo: "Bonecos", texto: "Têm nome no peito: “Soldo”, “General”, “Pedra de rio”. O mais batido é o primeiro." },
      { x: 9, z: 26, titulo: "Os gansos", texto: "Eram da cozinheira. Gritam quando veem estranho. Faz um ano que gritam toda manhã, na mesma hora, pro lado do portão." },
      { x: 32, z: 9, titulo: "O tambor", texto: "O couro já foi trocado três vezes. Troca-se de noite, entre uma batida e outra, pra ninguém perder a hora." },
      { x: 29, z: 7, titulo: "Turnos", texto: "Guarda da manhã, da tarde, da noite, da ponte. No da ponte, todos os dias, o mesmo nome: “o Sargento”." },
      { x: 34, z: 17, titulo: "O lustre", texto: "Desceu pra virar ponta de lança e ninguém teve coragem. Dizem que o Sargento não deixou. Dizem que ele dançou embaixo." },
    ],
    props: [{ k: "teia", x: 43, z: 5 }, { k: "osso", x: 36, z: 41 }],
    zones: [
      { mix: [["besteiro-seteira", 1], ["piqueiro", 1]], x: 12, z: 39 }, { mix: [["ganso-guarda", 4]], x: 9, z: 27 }, { mix: [["ganso-guarda", 3], ["sentinela-cerco", 1]], x: 13, z: 22 },
      { mix: [["escorpiao-muralha", 1], ["besteiro-seteira", 1]], x: 38, z: 25 }, { mix: [["piqueiro", 2], ["sentinela-cerco", 1]], x: 24, z: 28 }, { mix: [["caldeireiro", 1], ["piqueiro", 1]], x: 40, z: 38 }, { mix: [["escorpiao-muralha", 1], ["sentinela-cerco", 1]], x: 26, z: 41 },
      { mix: [["racionado", 4]], x: 41, z: 12 }, { mix: [["sentinela-cerco", 1], ["besteiro-seteira", 1]], x: 23, z: 16 }, { mix: [["piqueiro", 2], ["racionado", 1]], x: 36, z: 18 },
      { mix: [["caldeireiro", 1], ["sentinela-cerco", 1], ["besteiro-seteira", 1]], x: 11, z: 12 },
      { mix: [["quadrado", 1]], x: 31, z: 34, levels: [39, 39], boss: true }, { mix: [["anselma", 1]], x: 32, z: 11, levels: [39, 39], boss: true },
    ],
  };
}

// ================================================================= 3º andar: os quartos da casa e a casa da ponte
function alto(): AndarMina {
  const P = new Planta()
    .sala(33, 34, 43, 42) // a chegada
    .sala(30, 37, 32, 39)
    .sala(11, 34, 29, 41) // os retratos
    .sala(14, 31, 16, 33)
    .sala(5, 19, 23, 30) // o quarto dos meninos
    .sala(24, 24, 26, 26)
    .sala(27, 20, 43, 31) // o mapa do cerco
    .sala(35, 17, 37, 19)
    .sala(10, 5, 43, 16); // a casa da ponte
  P.fecha(34, 25, 36, 26); // a mesa do mapa
  P.fecha(25, 5, 27, 6); // o guincho
  return {
    sub: "A casa da ponte · 2º andar", levels: [39, 40], open: P.open, up: [41, 40], down: null, trilhos: [], degraus: ["abaixo"],
    obras: [
      { k: "tocha-azul", x: 36, z: 34 }, { k: "tocha-azul", x: 41, z: 34 }, { k: "estandarte-casa", x: 38.5, z: 34 }, { k: "sacos-areia", x: 34.4, z: 41.4, ry: 0.2 }, { k: "tapete-casa", x: 38, z: 38 },
      // os retratos: virados pra parede, que era pra não ver. Um foi desvirado
      ...varios("retrato", [[13, 34], [16, 34], [19, 34], [25, 34], [28, 34]]), { k: "retrato-filhos", x: 22, z: 34 }, { k: "tapete-casa", x: 20, z: 37.6, n: 1 }, { k: "armadura-vazia", x: 11.6, z: 40.4 }, { k: "armadura-vazia", x: 28.6, z: 40.8, n: 1 }, ...varios("tocha-azul", [[14.5, 34], [26.5, 34]]), { k: "etiqueta-leilao", x: 24, z: 40.6 },
      // o quarto dos meninos: duas camas, uma arrumada. No meio, a marca do berço que foi a leilão
      { k: "cama-menino", x: 8, z: 21 }, { k: "cama-menino", x: 19, z: 21, n: 1 }, { k: "marca-berco", x: 13.6, z: 24.6 }, { k: "cavalo-pau", x: 21.6, z: 27.6, ry: -0.6 }, { k: "altura-porta", x: 11, z: 19 }, { k: "janela-mato", x: 15.4, z: 19 }, { k: "bau-menino", x: 6.4, z: 28.6, ry: W }, { k: "espadas-pau", x: 9.6, z: 29.6 }, { k: "tocha-azul", x: 5.8, z: 19 }, { k: "tocha-azul", x: 22, z: 19 },
      // o mapa: alfinete pra cada barraca da Coroa. As barracas foram embora, os alfinetes não
      { k: "mesa-cerco", x: 35, z: 25.5 }, { k: "luneta", x: 41.6, z: 22, ry: -0.5 }, { k: "rol-companhia", x: 30, z: 20 }, { k: "giz-guarda", x: 39.6, z: 20 }, { k: "arcas-soldo", x: 41.4, z: 29.6 }, { k: "barril-seta", x: 28, z: 30.2 }, { k: "tocha-azul", x: 32.6, z: 20 }, { k: "tocha-azul", x: 37.4, z: 20 }, { k: "cama-vigia-tropa", x: 28.4, z: 22, ry: W },
      // a casa da ponte: o guincho travado com uma espada, a corrente, e a fresta por onde ele responde
      { k: "guincho-ponte", x: 26, z: 5.6 }, { k: "corrente-ponte", x: 21, z: 5 }, { k: "corrente-ponte", x: 31, z: 5 }, { k: "fresta-portao", x: 15.5, z: 5 }, { k: "banco-fresta", x: 15.5, z: 7.4 }, { k: "tochas-roda", x: 26, z: 11 }, { k: "sacos-areia", x: 11.4, z: 15, ry: 0.5 }, { k: "sacos-areia", x: 41.8, z: 15, ry: -0.4 }, { k: "barril-seta", x: 42.4, z: 7 }, ...varios("fogareiro", [[12, 12], [40, 12]]), { k: "estandarte-casa", x: 36, z: 5 }, { k: "estandarte-casa", x: 40, z: 5 },
    ],
    notas: [
      { x: 22, z: 36, titulo: "Dois meninos", texto: "Um ri. O outro segura a mão dele, sério. Atrás da tela: “Rodrigo, 9. Tomás, 7, que não larga o irmão.”" },
      { x: 24, z: 39, titulo: "Etiqueta", texto: "“Retratos da família. Sem lance.” O leiloeiro não teve coragem de levar, e eles não tiveram de olhar." },
      { x: 9, z: 23, titulo: "Cama do Rodrigo", texto: "Arrumada, com a ponta do lençol dobrada. Alguém arruma todo dia." },
      { x: 19, z: 23, titulo: "Cama do Tomás", texto: "Os lençóis estão quentes." },
      { x: 13, z: 27, titulo: "O lugar do berço", texto: "Quatro marcas no assoalho. O lote quarenta não teve lance, e mesmo assim levaram." },
      { x: 34, z: 28, titulo: "O cerco", texto: "Duzentos alfinetes, cada um uma barraca. Toda noite alguém muda dois ou três de lugar, pra parecer que eles se mexem." },
      { x: 30, z: 22, titulo: "Rol da companhia", texto: "Primeira semana, dois nomes: Rodrigo de Altamonte, uma cruz. Tomás de Altamonte, uma cruz, em outra tinta." },
      { x: 16, z: 9, titulo: "A fresta", texto: "Dá bem no portão, na altura de quem bate. A pedra embaixo está gasta de cotovelo. Alguém passa aqui a manhã inteira, depois que ele vai embora." },
    ],
    props: [{ k: "teia", x: 5, z: 30 }, { k: "teia", x: 43, z: 20 }],
    zones: [
      { mix: [["sentinela-cerco", 1], ["piqueiro", 1]], x: 36, z: 38 }, { mix: [["besteiro-seteira", 2], ["sentinela-cerco", 1]], x: 25, z: 38 }, { mix: [["piqueiro", 2]], x: 15, z: 38 },
      { mix: [["caldeireiro", 1], ["sentinela-cerco", 1]], x: 9, z: 26 }, { mix: [["racionado", 4]], x: 18, z: 27 },
      { mix: [["escorpiao-muralha", 1], ["piqueiro", 1]], x: 40, z: 26 }, { mix: [["sentinela-cerco", 2]], x: 31, z: 28 }, { mix: [["besteiro-seteira", 1], ["caldeireiro", 1]], x: 38, z: 22 },
      { mix: [["escorpiao-muralha", 1], ["sentinela-cerco", 1]], x: 38, z: 9 },
      { mix: [["tomas", 1]], x: 24, z: 11, levels: [40, 40], boss: true },
    ],
  };
}
export const CASTELO_ANDARES: (() => AndarMina)[] = [() => trava(despensas()), () => trava(patio()), () => trava(alto())];
export const CASTELO_ENTRADA: [number, number] = noMundo("altamonte", -3, -303);

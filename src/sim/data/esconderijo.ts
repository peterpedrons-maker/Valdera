// ESCONDERIJO DOS BANDIDOS (masmorra 23–25, Morro dos Ogros). Planta feita à mão, uma história só, de cima pra baixo:
//
//   Os quarenta ogros dormiam embaixo da casa do Intendente, uma cela pra cada um. Quem trancava as outras trinta e nove
//   era o Capataz, ogro também, e por isso a dele, a quarenta, era a única que abria com chave pelo lado de dentro. Na
//   noite dos grilhões, trinta e nove portas foram arrombadas. A dele, não. No Morro e no Fortim contam que o Intendente
//   fugiu com o cofre do soldo. Não fugiu. Desceu correndo pra única porta que ainda trancava, com o cofre no colo, e
//   virou a chave. Fazia vinte e três meses que o soldo não vinha. O cofre estava vazio, e ele tinha vergonha de dizer.
//   Trezentos anos depois a quadrilha achou o porão. Varro ficou no forte, dando a cara; a casa de verdade é aqui, e quem
//   manda é Dona Brites, a guarda-livros. Ela paga a quadrilha com dinheiro que Mestre Cunha cunha em chumbo, com o
//   carimbo do próprio Intendente. Varro nunca soube. Quem trabalha aqui veste o uniforme dos guardas, que estava dobrado
//   no armário, e ninguém sai: quem sabe o caminho fica. São carcereiros e presos ao mesmo tempo.
//   Dona Brites ouviu a história do cofre e quer a porta quarenta. Mandou buscar em Tresvias o chaveiro Anselmo, e já são
//   três anos e cento e catorze chaves. Ele abriu a porta no primeiro dia, viu o que tinha dentro e encostou de novo. Se
//   contasse, não precisavam mais dele. Zulmira, a filha, espera lá em cima com o dinheiro do resgate.
//
// 1º andar, a guarda: o que era dos guardas e quem veste a roupa deles. 2º, as celas: o que se roubou, separado por tipo,
// a cunhagem e a galeria de tiro. 3º, as contas: a tesouraria, o quarto do chaveiro e a porta quarenta.
import { noMundo } from "./ilhas";
import { FS, Planta, type AndarMina, type Obra } from "./mina";

const varios = (k: Obra["k"], l: [number, number, number?, number?, string?][]): Obra[] => l.map(([x, z, n, ry, v]) => ({ k, x, z, n, ry, v }));
const W = -Math.PI / 2, E = Math.PI / 2, S = Math.PI;

// ================================================================= 1º andar: o corpo da guarda
function guarda(): AndarMina {
  const P = new Planta()
    .sala(18, 37, 29, 43).sala(22, 33, 25, 36) // adega da casa e a passagem atrás da estante
    .sala(6, 29, 41, 32) // corredor da ronda
    .sala(5, 19, 14, 26).sala(9, 27, 10, 28) // rouparia
    .sala(33, 19, 42, 26).sala(37, 27, 38, 28) // cozinha
    .sala(18, 14, 29, 26).sala(23, 27, 24, 28) // sala da chamada
    .sala(5, 6, 13, 15).sala(8, 16, 9, 18) // canil
    .sala(34, 6, 42, 15).sala(37, 16, 38, 18) // onde dormem
    .sala(22, 11, 25, 13).sala(18, 4, 29, 10); // a grade mestra e a boca das celas
  for (const z of [18, 23]) for (const x of [20, 27]) P.fecha(x, z, x, z);
  for (let x = 22; x <= 25; x++) P.open[44 * FS + x] = 2;
  return {
    sub: "O corpo da guarda", levels: [23, 24], open: P.open, up: [23, 42], down: [23, 6], trilhos: [], degraus: ["desce"],
    obras: [
      { k: "escada-casa", x: 23.5, z: 43 }, { k: "garrafeira", x: 20, z: 37.2 }, { k: "garrafeira", x: 27.4, z: 37.2 }, { k: "estante-falsa", x: 23.5, z: 36.4 }, ...varios("tonel", [[18.6, 40], [18.6, 41.6], [28.6, 39.6]]), { k: "caixas", x: 28, z: 42.4 }, { k: "candeia", x: 21.6, z: 37 }, { k: "candeia", x: 25.8, z: 37 },
      // corredor da ronda: argolas na altura do pulso de ogro
      ...varios("argolas", [[14, 29, 3], [19, 29, 3], [28.6, 29, 3], [34, 29, 3]]), ...varios("candeia", [[7, 29], [16.5, 29], [31.4, 29], [40.4, 29]]), { k: "caixas-etiqueta", x: 6.8, z: 31.6 }, { k: "caixas-etiqueta", x: 40.4, z: 31.4, ry: 0.2 },
      // rouparia: quarenta uniformes que ninguém devolveu
      ...varios("cabides-guarda", [[7, 19, 3], [11.4, 19, 3]]), { k: "espelho", x: 13.6, z: 22, ry: W }, { k: "armeiro", x: 5.6, z: 23, ry: E }, { k: "banco-ogro", x: 9.6, z: 23 }, { k: "bau", x: 6.4, z: 26 }, { k: "candeia", x: 9.2, z: 19 },
      // cozinha e mesa de jogo
      { k: "fogao", x: 35, z: 19.4 }, { k: "prateleira", x: 38.4, z: 19 }, { k: "candeia", x: 36.8, z: 19 }, { k: "candeia", x: 41.4, z: 19 }, { k: "mesa-cartas", x: 38.4, z: 23.4, n: 1 }, { k: "tonel", x: 41.8, z: 21 }, { k: "sacos", x: 33.8, z: 25.4 }, { k: "varal", x: 41, z: 25.6 },
      // sala da chamada: feita pra quarenta ogros em pé
      ...varios("pilastra", [18, 23].flatMap((z) => [20, 27].map((x): [number, number] => [x, z]))), { k: "quadro-chaves", x: 20.2, z: 14 }, { k: "livro-ponto", x: 27.4, z: 15 }, { k: "candeia", x: 18.6, z: 14 }, { k: "candeia", x: 29, z: 14 }, { k: "braseiro", x: 18.8, z: 25.4 }, { k: "braseiro", x: 28.6, z: 25.4 },
      { k: "banco-ogro", x: 28.4, z: 20.4, ry: W }, { k: "banco-ogro", x: 18.6, z: 20.4, ry: E }, { k: "grade-mestra", x: 23.5, z: 12.6 },
      // canil
      { k: "canil", x: 7, z: 6.6, n: 2 }, { k: "canil", x: 11, z: 6.6, n: 2 }, { k: "cocho", x: 12.8, z: 11, ry: W }, { k: "candeia", x: 9, z: 6 }, { k: "argolas", x: 5.2, z: 12, n: 2, ry: E },
      // onde dormem: rede, porque pedra é fria
      ...varios("rede", [[36, 8], [39.6, 8], [36, 12.2], [40.4, 12.2]]), { k: "varal", x: 38, z: 15 }, { k: "bau", x: 34.6, z: 14.4, ry: E }, { k: "mesa-cartas", x: 42, z: 14, n: 0 }, { k: "candeia", x: 37.8, z: 6 }, { k: "candeia", x: 41.8, z: 6 },
      // a boca das celas
      { k: "banco-ogro", x: 19.4, z: 8.6 }, { k: "caixas-etiqueta", x: 28, z: 8.8 }, { k: "candeia", x: 20, z: 4 }, { k: "candeia", x: 27, z: 4 }, { k: "carrinho", x: 27, z: 5.6 },
    ],
    notas: [
      { x: 20, z: 39, titulo: "Adega", texto: "O vinho do Intendente virou vinagre há dois séculos. A quadrilha tempera a carne com ele." },
      { x: 23, z: 34, titulo: "Estante falsa", texto: "Abre pra dentro, com a dobradiça engraxada. O livro que serve de trinco é o regulamento." },
      { x: 14, z: 31, titulo: "Argolas", texto: "Na altura do pulso de um ogro. Um bandido pendurou a caneca numa delas." },
      { x: 10, z: 21, titulo: "Uniformes", texto: "Quarenta, passados e dobrados, com o nome do guarda na gola. Embaixo de cada nome costuraram outro." },
      { x: 38, z: 25, titulo: "Mesa de jogo", texto: "Apostam folga. Ninguém nunca cobrou, porque ninguém nunca saiu." },
      { x: 21, z: 16, titulo: "Quadro das chaves", texto: "Trinta e nove chaves enferrujadas, cada uma no seu gancho. O último está vazio." },
      { x: 26, z: 17, titulo: "Livro de ponto", texto: "“Quem sabe o caminho não sai.” Embaixo, setenta e duas assinaturas, algumas com o dedo." },
      { x: 9, z: 9, titulo: "Canil", texto: "Os cães foram treinados pra morder quem entra e quem sai. Eles também não sabem a diferença." },
    ],
    props: [{ k: "osso", x: 11, z: 14 }, { k: "osso", x: 6, z: 14 }, { k: "teia", x: 29, z: 38 }],
    zones: [
      { mix: [["carcereiro-falso", 1], ["arrombador", 1]], x: 13, z: 31 }, { mix: [["carcereiro-falso", 2]], x: 34, z: 31 }, { mix: [["homem-bau", 1], ["arrombador", 1]], x: 28, z: 40 },
      { mix: [["carcereiro-falso", 2], ["homem-bau", 1]], x: 10, z: 24 }, { mix: [["arrombador", 2], ["besteiro-tocaia", 1]], x: 36, z: 22 },
      { mix: [["mastim-cela", 4]], x: 9, z: 12 }, { mix: [["arrombador", 1], ["carcereiro-falso", 1], ["besteiro-tocaia", 1]], x: 38, z: 10 },
      { mix: [["mastim-cela", 2], ["carcereiro-falso", 1]], x: 24, z: 8 },
      { mix: [["trinco", 1]], x: 23, z: 17, levels: [23, 23], boss: true },
    ],
  };
}

// ================================================================= 2º andar: as quarenta celas
const CELAS = [5, 11, 17, 23, 29, 35];
function celas(): AndarMina {
  const P = new Planta()
    .sala(5, 5, 13, 10).sala(6, 11, 8, 13) // pé da escada: sai por dentro da primeira cela
    .sala(5, 20, 42, 23) // o corredor
    .sala(30, 11, 32, 13).sala(24, 4, 42, 10) // cunhagem
    .sala(12, 30, 14, 32).sala(36, 30, 38, 32).sala(5, 33, 42, 41) // galeria de tiro
    .sala(22, 42, 25, 44);
  for (const x of CELAS) P.sala(x, 14, x + 4, 18).sala(x + 1, 19, x + 3, 19).sala(x, 25, x + 4, 29).sala(x + 1, 24, x + 3, 24);
  for (const x of [10, 18, 29, 37]) P.fecha(x, 37, x, 37);
  P.fecha(27, 4, 29, 5); // a prensa
  return {
    sub: "As quarenta celas · 1º subsolo", levels: [23, 25], open: P.open, up: [9, 7], down: [23, 43], trilhos: [], degraus: ["sobe", "desce"],
    obras: [
      { k: "candeia", x: 6, z: 5 }, { k: "candeia", x: 12, z: 5 }, { k: "caixas-etiqueta", x: 12.4, z: 9.4 }, { k: "argolas", x: 9.4, z: 5, n: 2 },
      ...varios("candeia", [[10, 20], [16, 20], [22, 20], [28, 20], [34, 20], [40.8, 20]]), { k: "carrinho", x: 41.4, z: 22 },
      // portas do lado de cima: quase todas arrombadas pra fora
      ...varios("porta-cela", [[7, 19, 0, 0, "rota"], [13, 19, 0, 0, "aberta"], [19, 19, 0, 0, "rota"], [25, 19, 0, 0, "aberta"], [31, 19, 0, 0, "rota"], [37, 19, 0, 0, "rota"]]),
      ...varios("porta-cela", [[7, 24, 0, S, "aberta"], [13, 24, 0, S, "rota"], [19, 24, 0, S, "aberta"], [25, 24, 0, S, "aberta"], [31, 24, 0, S, "aberta"], [37, 24, 0, S, "rota"]]),
      // o que se roubou, uma cela pra cada tipo
      { k: "espolio", x: 13, z: 14.6, v: "pano" }, { k: "rolos", x: 11.4, z: 17 },
      { k: "rede", x: 19, z: 15 }, { k: "rede", x: 19, z: 17.4 },
      { k: "refem", x: 25, z: 15 }, { k: "candeia", x: 23.4, z: 14, v: "fraca" },
      { k: "sacos", x: 29.6, z: 17.6 }, { k: "sacos", x: 33, z: 15 },
      { k: "cama-ogro", x: 36.4, z: 15.4, n: 0.62 }, { k: "boi-riscado", x: 38.2, z: 14 },
      ...varios("candeia", [[5.4, 25], [17.4, 25], [29.4, 25], [35.4, 25]]), { k: "armeiro", x: 5.6, z: 26.6, ry: E }, { k: "espolio", x: 7.4, z: 28.6, v: "ferro" },
      { k: "canil", x: 19, z: 28.4, n: 2, ry: S }, { k: "espolio", x: 25, z: 28.4, v: "santo" }, { k: "candeia", x: 23.4, z: 25, v: "fraca" }, { k: "espolio", x: 31, z: 28.4, v: "prata" }, { k: "tonel", x: 29.6, z: 26 },
      // cunhagem: chumbo entra, moeda sai
      { k: "forja-chumbo", x: 34, z: 4.6 }, { k: "prensa", x: 28, z: 5 }, { k: "mesa-moeda", x: 39.6, z: 7.6 }, { k: "lingotes", x: 41.6, z: 4.6 }, { k: "monte-moeda", x: 25, z: 8.8 }, { k: "marretas", x: 31, z: 4 }, { k: "sacos", x: 24.6, z: 5.4 }, { k: "candeia", x: 25.6, z: 4 }, { k: "candeia", x: 40, z: 4 },
      // galeria de tiro
      ...varios("pilastra", [[10, 37], [18, 37], [29, 37], [37, 37]]), ...varios("alvo-moeda", [[5.6, 35, 0, E], [5.6, 38.6, 0, E], [42.4, 35, 0, W], [42.4, 38.6, 0, W]]), ...varios("cobertura", [[14, 39.4, 0, 0.3], [33.4, 39.4, 0, -0.3], [14.6, 34.6, 0, -0.2], [33, 34.6, 0, 0.2]]), ...varios("candeia", [[9, 33], [17, 33], [25, 33], [33, 33], [41, 33]]), { k: "painel-mira", x: 21.4, z: 33 },
    ],
    notas: [
      { x: 7, z: 17, titulo: "Primeira cela", texto: "A porta caiu pra fora, com a dobradiça junto. Do lado de dentro ficou a marca de dois ombros." },
      { x: 13, z: 17, titulo: "Panos", texto: "Seda, linho e um vestido de noiva, separados por cor. Cada peça com etiqueta: de quem, quando, quanto." },
      { x: 25, z: 17, titulo: "Quem ficou", texto: "“Resgate pago.” O nome de quem pagou está riscado, e o de quem ficou, não." },
      { x: 37, z: 17, titulo: "Cela pequena", texto: "A cama é curta e a corrente, mais fina. Na parede, um boi riscado com unha." },
      { x: 25, z: 26, titulo: "Coisa de igreja", texto: "Três santos virados pra parede. Quem trouxe pediu, ninguém quis dormir na cela." },
      { x: 38, z: 9, titulo: "Moeda da casa", texto: "Tem o peso certo e o rosto certo. Na unha, risca: é chumbo." },
      { x: 28, z: 8, titulo: "Prensa", texto: "O carimbo é do Intendente, estava na gaveta dele. Varro paga a quadrilha com isto e não sabe." },
      { x: 22, z: 35, titulo: "Aposta", texto: "Uma moeda jogada no ar a trinta passos. As que têm furo no meio são de Nalva, todas." },
    ],
    props: [{ k: "osso", x: 18, z: 26 }, { k: "teia", x: 6, z: 14 }, { k: "teia", x: 36, z: 28 }],
    zones: [
      { mix: [["arrombador", 2]], x: 10, z: 21 }, { mix: [["carcereiro-falso", 2], ["besteiro-tocaia", 1]], x: 21, z: 21 }, { mix: [["carcereiro-falso", 1], ["mastim-cela", 2]], x: 34, z: 21 },
      { mix: [["homem-bau", 2]], x: 13, z: 16 }, { mix: [["homem-bau", 2]], x: 31, z: 27 }, { mix: [["mastim-cela", 3]], x: 19, z: 27 },
      { mix: [["moedeiro", 2]], x: 38, z: 7 }, { mix: [["moedeiro", 1], ["arrombador", 1]], x: 26, z: 9 },
      { mix: [["besteiro-tocaia", 2], ["arrombador", 1]], x: 10, z: 35 }, { mix: [["besteiro-tocaia", 2], ["carcereiro-falso", 1]], x: 38, z: 35 },
      { mix: [["cunha", 1]], x: 33, z: 7, levels: [24, 24], boss: true }, { mix: [["nalva", 1]], x: 24, z: 38, levels: [24, 24], boss: true },
    ],
  };
}

// ================================================================= 3º andar: a cela quarenta
function quarenta(): AndarMina {
  const P = new Planta()
    .sala(18, 38, 29, 43).sala(22, 34, 25, 37) // pé da escada
    .sala(14, 27, 33, 33) // tesouraria
    .sala(5, 27, 10, 34).sala(11, 30, 13, 31) // quarto do chaveiro
    .sala(37, 27, 43, 34).sala(34, 30, 36, 31) // despacho
    .sala(22, 24, 25, 26).sala(14, 13, 33, 23) // contadoria
    .sala(5, 13, 10, 22).sala(11, 17, 13, 18) // quarto de Dona Brites
    .sala(37, 13, 43, 22).sala(34, 17, 36, 18) // arquivo
    .sala(22, 11, 25, 12).sala(16, 4, 31, 10); // a cela quarenta
  for (const x of [17, 30]) P.fecha(x, 16, x, 16).fecha(x, 21, x, 21);
  return {
    sub: "A cela quarenta · 2º subsolo", levels: [24, 25], open: P.open, up: [23, 40], down: null, trilhos: [], degraus: ["sobe"],
    obras: [
      { k: "candeia", x: 19.6, z: 38 }, { k: "candeia", x: 27.6, z: 38 }, { k: "caixas-etiqueta", x: 19, z: 42 }, { k: "caixas-etiqueta", x: 28.6, z: 42, ry: 0.3 }, { k: "bau", x: 28.6, z: 39 },
      // tesouraria: dinheiro de verdade de um lado, o da casa do outro
      ...varios("cofres", [[16.4, 27, 3], [31, 27, 3]]), { k: "balanca-ouro", x: 23.5, z: 29.6 }, { k: "monte-moeda", x: 15.4, z: 32 }, { k: "monte-moeda", x: 32, z: 32.4, v: "falsa" }, ...varios("candeia", [[20, 27], [27.4, 27]]), { k: "mesa-moeda", x: 28.6, z: 31 },
      // quarto do chaveiro: três anos
      { k: "mesa-chaveiro", x: 7.6, z: 27.8 }, { k: "cama-vigia", x: 6, z: 32 }, { k: "candeia", x: 9.6, z: 27 }, { k: "riscos", x: 5.4, z: 27 }, { k: "berco", x: 9.8, z: 33.4, v: "vazio" },
      // despacho: pra onde vai cada coisa
      { k: "mapa-ramais", x: 40, z: 27 }, { k: "malotes", x: 42.4, z: 30, ry: W }, { k: "caixas-etiqueta", x: 38.4, z: 33.4 }, { k: "caixas-etiqueta", x: 41.6, z: 33.6, ry: 0.4 }, { k: "candeia", x: 37.6, z: 27 }, { k: "candeia", x: 42.6, z: 27 },
      // contadoria
      { k: "tapete", x: 23.5, z: 19 }, { k: "escrivaninha-brites", x: 23.5, z: 14.6 }, ...varios("estante-livros", [[16.4, 13, 3], [30.8, 13, 3]]), ...varios("pilastra", [[17, 16], [30, 16], [17, 21], [30, 21]]), ...varios("candelabro", [[19.6, 14], [27.6, 14], [19.4, 22.4], [28, 22.4]]),
      // quarto dela: arrumado, com mala pronta
      { k: "cama-brites", x: 7.2, z: 14.4 }, { k: "penteadeira", x: 5.6, z: 19, ry: E }, { k: "malas", x: 9.6, z: 21.4 }, { k: "candelabro", x: 9.8, z: 13.8 }, { k: "tapete", x: 8, z: 18.4 },
      // arquivo
      ...varios("estante-livros", [[39, 13, 2], [42, 13, 2]]), { k: "estante-livros", x: 43.2, z: 18, n: 3, ry: W }, { k: "livro-ponto", x: 39.4, z: 19.4 }, { k: "candeia", x: 37.4, z: 13 },
      // a porta, as cento e catorze chaves e quem ela guardava
      ...varios("parede-chaves", [[19, 13], [28, 13]]), { k: "porta-quarenta", x: 23.5, z: 11.6 }, { k: "intendente", x: 23.5, z: 6 }, { k: "cama-ogro", x: 18, z: 6 }, { k: "chicote", x: 28.4, z: 4 }, { k: "candeia", x: 21, z: 4, v: "fraca" }, { k: "candeia", x: 26, z: 4, v: "fraca" },
    ],
    notas: [
      { x: 24, z: 31, titulo: "Balança", texto: "De um lado moeda boa, do outro a da casa. Ela paga em chumbo e guarda a prata." },
      { x: 8, z: 29, titulo: "Quarto do chaveiro", texto: "Cento e catorze chaves, uma por semana, nem mais nem menos. A mais bonita não abre nada, tem o nome da filha." },
      { x: 40, z: 29, titulo: "Despacho", texto: "Um alfinete por cidade. O de Tresvias tem uma fita: “aqui não, o padeiro é bom”." },
      { x: 7, z: 17, titulo: "Mala pronta", texto: "Três vestidos, um livro de contas e prata de verdade. Está pronta faz seis anos." },
      { x: 40, z: 16, titulo: "Folha de pagamento", texto: "“Varro, rei: doze moedas por mês.” É menos que o cozinheiro." },
      { x: 24, z: 13, titulo: "A porta quarenta", texto: "Era a cela do Capataz, a única que tranca por dentro. Nenhuma marca de lima: ela só está encostada." },
      { x: 23, z: 8, titulo: "O Intendente", texto: "Está sentado, com o cofre no colo e a chave na mão. O cofre está aberto e não tem nada." },
      { x: 26, z: 7, titulo: "Livro do soldo", texto: "“Não veio.” Vinte e três vezes, uma por mês. A última linha diz: “Amanhã eu conto a eles.”" },
    ],
    props: [{ k: "teia", x: 17, z: 9 }, { k: "teia", x: 30, z: 9 }, { k: "osso", x: 29, z: 9 }],
    zones: [
      { mix: [["carcereiro-falso", 2], ["besteiro-tocaia", 1]], x: 17, z: 30 }, { mix: [["carcereiro-falso", 1], ["arrombador", 2]], x: 30, z: 30 }, { mix: [["homem-bau", 2]], x: 27, z: 41 },
      { mix: [["arrombador", 2]], x: 8, z: 31 }, { mix: [["besteiro-tocaia", 2], ["homem-bau", 1]], x: 39, z: 31 },
      { mix: [["moedeiro", 2]], x: 24, z: 32 }, { mix: [["mastim-cela", 3]], x: 8, z: 20 }, { mix: [["carcereiro-falso", 1], ["besteiro-tocaia", 2]], x: 40, z: 20 },
      { mix: [["brites", 1]], x: 23, z: 18, levels: [25, 25], boss: true },
    ],
  };
}
export const ESCONDERIJO_ANDARES: (() => AndarMina)[] = [guarda, celas, quarenta];
export const ESCONDERIJO_ENTRADA: [number, number] = noMundo("morro", 32, 23); // o alçapão dentro da casa do Intendente

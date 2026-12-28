// POÇOS DE FERROVALE (masmorra de especialidade 45–48, Minas de Ferrovale: armas pesadas). Masmorra de CRIATURA, sem gente nenhuma.
// Planta feita à mão, uma história só, de cima pra baixo:
//
//   Os goblins fizeram a cidade ali embaixo por um motivo só: o chão é quente. Tem alguém dormindo debaixo dele. Descobriram isso há
//   muito tempo, desceram com educação, e combinaram um aluguel: uma pá de prata, um bode e uma fofoca nova, todo mês. Dona Cinza nunca
//   comeu bode nenhum. Gosta da companhia. Da fofoca, gosta mais.
//   Aí veio a Broca, e atrás dela a Liga, medindo o calor da pedra. A Liga fez a conta e enfiou um cano de quarenta passos na cama dela. O fogo
//   sobe por ele e acende a fornalha. É por isso que a fornalha não gasta carvão.
//   Só que Dona Cinza está no choco. São doze ovos, os últimos, e ovo de dragão que esfria não abre. Ela deu o fogo que tinha pra ninhada,
//   e o cano leva embora.
//   Os goblins viram o primeiro ovo parar de bater. Não tiveram coragem de contar que o cano também era deles agora. Puseram o ovo no
//   cesto vazio do tributo, cobriram com pano, e levaram pra cima, pra escória, que está sempre em brasa. O ovo abriu. Aí voltaram
//   pelo segundo. Os filhotes que andam soltos lá em cima são dela.
//   Ela acorda, conta, e falta um. No mês seguinte, falta outro. Acha que é gente. Todo mês, no fim da fofoca, um goblin conta, sem olhar
//   pra ela, que lá em cima tem um filhotinho muito esperto, que já solta fumaça. E ela pergunta quantos dentes ele tem.
//
// 1º andar: a Rua de Baixo, onde se mora por turno. 2º: a fornalha sem carvão, a chocadeira escondida e o veio que alguém rói.
// 3º: trinta e seis pás, trinta e seis bodes com nome, e a cama.
// Cores: verde e âmbar de cogumelo em cima; vermelho e cobre no meio; no fundo, cinza clara, e o que ainda está aceso nela.
import { noMundo } from "./ilhas";
import { FS, Planta, type AndarMina, type Obra } from "./mina";

const W = Math.PI / 2;
const varios = (k: Obra["k"], l: [number, number, number?, number?, string?][]): Obra[] => l.map(([x, z, n, ry, v]) => ({ k, x, z, n, ry, v }));

// o que é sólido e fica solto na sala fecha o quadrado (largura, fundo, em quadrados inteiros). O que está na parede ou no chão não entra aqui
const SOLIDO: Partial<Record<Obra["k"], [number, number]>> = {
  catraca: [3, 1], "guiche-goblin": [2, 1], "monte-tributo": [2, 2], sopao: [2, 2], "banca-goblin": [3, 1], "beliche-goblin": [3, 1], "mesa-goblin": [2, 1], "luz-cogumelo": [1, 1], "tina-goblin": [2, 1], "bigorna-goblin": [1, 1], "cama-troll": [3, 2], "guincho-cesto": [2, 2], "sino-turno": [1, 1],
  "panela-ferro": [1, 1], "fole-gigante": [2, 3], "molde-ovo": [2, 1], "lingotes-pilha": [2, 1], "valvula-mestra": [1, 1], "livro-ninhada": [1, 1], "casca-lacraia": [3, 1], "minerio-roido": [2, 1], "carro-ovo": [2, 1],
  "bode-dona": [1, 1], "cocho-bode": [2, 1], "coluna-basalto": [1, 1], "cano-cravado": [2, 2], "ovo-dragao": [1, 1], "monte-moeda-velha": [2, 1],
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

// ================================================================= 1º andar: a Rua de Baixo
function rua(): AndarMina {
  const P = new Planta()
    .sala(30, 34, 43, 42) // a boca e o relógio de ponto
    .sala(35, 31, 37, 33)
    .sala(8, 22, 43, 30) // a rua
    .sala(12, 31, 14, 33)
    .sala(5, 34, 23, 42) // o alojamento
    .sala(38, 19, 40, 21)
    .sala(30, 6, 43, 18) // a cozinha e a feira
    .sala(27, 11, 29, 13)
    .sala(6, 5, 26, 18) // a casa do troll
    .sala(16, 19, 18, 21);
  for (let z = 43; z <= 45; z++) for (let x = 35; x <= 39; x++) P.open[z * FS + x] = 2;
  return {
    sub: "A Rua de Baixo · 1º andar", levels: [45, 46], open: P.open, up: [37, 42], down: [9, 7], trilhos: [], degraus: ["desce"],
    vao: [[34, 43, 40, 46]],
    obras: [
      // a entrada: roleta, guichê e o aviso que ninguém leu
      { k: "catraca", x: 33, z: 37 }, { k: "guiche-goblin", x: 41.5, z: 35.2 }, { k: "ponto-goblin", x: 33, z: 34 }, { k: "placa-nao-cavar", x: 40, z: 34 }, { k: "monte-tributo", x: 31.5, z: 40.5 }, { k: "luz-cogumelo", x: 30, z: 34.8 }, { k: "luz-cogumelo", x: 43, z: 39, n: 1 }, { k: "corrente-teto", x: 34, z: 40 },
      // a rua: seis casas na parede do norte, cada uma com o seu número de turno. No meio, o rombo da Broca, com cortina
      ...varios("casa-goblin", [[11, 22, 0], [16, 22, 1], [23, 22, 2], [28, 22, 3], [34, 22, 4], [42, 22, 5]]), { k: "rombo-broca", x: 19.6, z: 22 }, ...varios("varal-goblin", [[13, 26], [30, 25.4, 1], [37, 27, 2]]), { k: "banca-goblin", x: 23, z: 29.6, n: 0 }, { k: "banca-goblin", x: 29.4, z: 29.8, n: 1 }, { k: "sino-turno", x: 20, z: 26 }, { k: "luz-cogumelo", x: 9, z: 24, n: 1 }, { k: "luz-cogumelo", x: 26, z: 23.4 }, { k: "luz-cogumelo", x: 38.6, z: 23.6, n: 1 }, { k: "luz-cogumelo", x: 42.6, z: 29.4 }, { k: "luz-cogumelo", x: 17, z: 29.6 }, { k: "quadro-multa", x: 31, z: 22 }, { k: "tina-goblin", x: 40.6, z: 29.7 }, { k: "bigorna-goblin", x: 9.4, z: 28.6 },
      // o alojamento: três turnos, uma cama. O lençol nunca esfria
      ...varios("beliche-goblin", [[7, 34.8, 0], [11, 34.8, 1], [18, 34.8, 2], [22, 34.8, 0]]), ...varios("beliche-goblin", [[7.4, 38.6, 1], [12.4, 38.6, 2], [18, 38.6, 0]]), { k: "mesa-goblin", x: 15.6, z: 41.4 }, { k: "escala-turno", x: 14.4, z: 34 }, { k: "luz-cogumelo", x: 5.4, z: 41.4 }, { k: "luz-cogumelo", x: 22.6, z: 41, n: 1 }, { k: "botas-goblin", x: 10, z: 42 },
      // a cozinha: um caldeirão que não apaga desde a avó de todo mundo
      { k: "sopao", x: 36.5, z: 10.5 }, { k: "mesa-goblin", x: 32, z: 14.6 }, { k: "mesa-goblin", x: 41, z: 14.6, n: 1 }, { k: "mesa-goblin", x: 36.6, z: 16.6, n: 2 }, { k: "prateleira-goblin", x: 32.4, z: 6 }, { k: "prateleira-goblin", x: 40.6, z: 6, n: 1 }, { k: "luz-cogumelo", x: 30.4, z: 7, n: 1 }, { k: "luz-cogumelo", x: 42.8, z: 7.2 }, { k: "luz-cogumelo", x: 42.8, z: 17.4, n: 1 }, { k: "corrente-teto", x: 36.5, z: 8.4 },
      // a casa do troll: uma cama de dois travesseiros e um guincho que só ele puxa
      { k: "cama-troll", x: 22.6, z: 7 }, { k: "guincho-cesto", x: 9.5, z: 14.5 }, { k: "luz-cogumelo", x: 6.6, z: 10 }, { k: "luz-cogumelo", x: 25.4, z: 16.8, n: 1 }, { k: "luz-cogumelo", x: 14, z: 5.6, n: 1 }, { k: "risca-meio", x: 17, z: 11.5 }, { k: "escala-troll", x: 17, z: 5 }, { k: "monte-tributo", x: 24.5, z: 14.5, n: 1 }, { k: "prato-dois", x: 20, z: 15.6 }, { k: "calor-chao", x: 14, z: 10, n: 2.6 }, { k: "calor-chao", x: 24, z: 27, n: 2.2 }, { k: "calor-chao", x: 34, z: 13, n: 2 },
    ],
    notas: [
      { x: 39, z: 36, titulo: "Aviso antigo", texto: "“Não cavar.” Embaixo, menor: “por favor”. A Broca não sabe ler." },
      { x: 33, z: 35, titulo: "Relógio de ponto", texto: "Areia quente que escorre. Quando acaba, vira. Quem se atrasa paga multa; quem se adianta, também." },
      { x: 32, z: 39, titulo: "Tributo do mês", texto: "Dois barris, uma pá embrulhada, um laço de corda no tamanho do pescoço de um bode. O bode saiu pra passear." },
      { x: 20, z: 23, titulo: "O rombo", texto: "Foi por aqui que ela entrou, na hora do almoço. Puseram uma cortina. Depois, uma florzinha na cortina." },
      { x: 31, z: 23, titulo: "Multas", texto: "“Assobiar fora do turno: 2. Não assobiar no turno: 3. Perguntar do cesto: 50.” A última está sublinhada." },
      { x: 14, z: 36, titulo: "Cama de três", texto: "Um acorda, outro deita. O lençol está quente faz trinta anos. A pedra debaixo da cama, também." },
      { x: 36, z: 13, titulo: "O caldeirão", texto: "Não tem fogo embaixo. Está encostado no chão, e ferve." },
      { x: 17, z: 13, titulo: "A risca", texto: "Uma risca de giz no meio da sala. De um lado está tudo arrumado. A cama ficou em cima da risca." },
      { x: 11, z: 16, titulo: "O cesto", texto: "Desce cheio e devia subir vazio. O fundo está forrado de pano, com a marca de uma coisa redonda e pesada." },
    ],
    props: [{ k: "cogumelo", x: 43, z: 26 }, { k: "cogumelo", x: 8, z: 30 }, { k: "cogumelo", x: 6, z: 17 }, { k: "osso", x: 42, z: 11 }],
    zones: [
      { mix: [["goblin-porta", 1], ["foguista", 1]], x: 40, z: 37 }, { mix: [["foguista", 2]], x: 34, z: 27 }, { mix: [["goblin-porta", 1], ["foguista", 2]], x: 25, z: 26 }, { mix: [["diabrete", 4]], x: 15, z: 25 },
      { mix: [["foguista", 2], ["goblin-porta", 1]], x: 11, z: 40 }, { mix: [["diabrete", 4]], x: 20, z: 40 }, { mix: [["troll-carga", 1]], x: 39, z: 12 }, { mix: [["foguista", 2], ["diabrete", 2]], x: 34, z: 9 }, { mix: [["troll-carga", 1], ["foguista", 1]], x: 41, z: 26 },
      { mix: [["dois-turnos", 1]], x: 16, z: 10, levels: [45, 45], boss: true },
    ],
  };
}

// ================================================================= 2º andar: a fornalha sem carvão
function fornalha(): AndarMina {
  const P = new Planta()
    .sala(5, 34, 15, 42) // o pé da escada
    .sala(16, 37, 18, 39)
    .sala(19, 25, 43, 43) // a fornalha
    .sala(9, 31, 11, 33)
    .sala(5, 18, 15, 30) // a chocadeira
    .sala(9, 15, 11, 17)
    .sala(6, 5, 16, 14) // o alto do cesto
    .sala(17, 9, 19, 11)
    .sala(20, 5, 43, 20) // o veio roído
    .sala(39, 21, 41, 24);
  P.fecha(27, 25, 35, 27); // a fornalha
  P.fecha(23, 28, 24, 34).fecha(38, 28, 39, 34); // as duas calhas de metal quente
  P.fecha(26, 11, 29, 12).fecha(35, 13, 37, 14); // o que sobrou do ferro, no meio da sala
  return {
    sub: "A fornalha sem carvão · 2º andar", levels: [46, 47], open: P.open, up: [8, 40], down: [11, 7], trilhos: [], degraus: ["sobe", "desce"],
    obras: [
      { k: "lingotes-pilha", x: 6, z: 35 }, { k: "lingotes-pilha", x: 14, z: 35, n: 1 }, { k: "luz-brasa", x: 10, z: 34 }, { k: "luz-brasa", x: 5, z: 38, ry: W }, { k: "cano-parede", x: 12.6, z: 34, n: 5 }, { k: "bigorna-goblin", x: 14, z: 41 },
      // a fornalha: acende sozinha. O cano grosso entra por baixo dela, vindo do fundo
      { k: "fornalha-mestra", x: 31, z: 26 }, { k: "calha-metal", x: 23.5, z: 31, n: 7 }, { k: "calha-metal", x: 38.5, z: 31, n: 7 }, { k: "fole-gigante", x: 26, z: 30 }, { k: "fole-gigante", x: 36, z: 30, n: 1 }, { k: "panela-ferro", x: 23.6, z: 36.4 }, { k: "panela-ferro", x: 38.4, z: 36.4, n: 1 }, { k: "cano-parede", x: 22, z: 25, n: 5 }, { k: "cano-parede", x: 39, z: 25, n: 3 }, { k: "valvula-mestra", x: 42.4, z: 27.6 }, { k: "lingotes-pilha", x: 20.6, z: 42 }, { k: "lingotes-pilha", x: 41.6, z: 42, n: 1 }, { k: "lingotes-pilha", x: 41.8, z: 38, ry: W }, { k: "corrente-teto", x: 28, z: 34 }, { k: "corrente-teto", x: 34, z: 34, n: 1 }, { k: "livro-carvao", x: 20, z: 29 }, { k: "luz-brasa", x: 20.4, z: 25 }, { k: "luz-brasa", x: 42.6, z: 25 }, { k: "risco-fogo", x: 31, z: 36 },
      // a chocadeira: areia quente roubada da calha, um ovo por molde, um pano por ovo
      ...varios("molde-ovo", [[7, 20, 1], [12.6, 20, 0], [7, 24, 0], [13, 24, 1]]), { k: "carro-ovo", x: 7, z: 28.6 }, { k: "livro-ninhada", x: 14, z: 28 }, { k: "berco-pano", x: 10, z: 18 }, { k: "luz-brasa", x: 6, z: 18 }, { k: "luz-brasa", x: 14, z: 18 }, { k: "calor-chao", x: 10, z: 23, n: 3 },
      // o veio: era ferro do chão ao teto. Está liso, de lambido
      { k: "minerio-roido", x: 27.5, z: 11.6, n: 1 }, { k: "minerio-roido", x: 36, z: 13.6 }, ...varios("parede-roida", [[24, 5, 5], [31, 5, 6], [39, 5, 6]]), { k: "toca-lacraia", x: 34.6, z: 5 }, { k: "toca-lacraia", x: 21.6, z: 5, n: 1 }, { k: "casca-lacraia", x: 40.6, z: 9, ry: 0.5 }, { k: "casca-lacraia", x: 23.4, z: 18, ry: -0.3, n: 1 }, { k: "farelo-ferro", x: 31, z: 16 }, { k: "farelo-ferro", x: 25, z: 9, n: 1 }, { k: "picareta-roida", x: 42, z: 17.6 }, { k: "luz-brasa", x: 28, z: 5 }, { k: "luz-brasa", x: 42.6, z: 5 }, { k: "luz-brasa", x: 43, z: 16, ry: -W },
      { k: "guincho-cesto", x: 14, z: 12, n: 1 }, { k: "luz-brasa", x: 8, z: 5 }, { k: "luz-brasa", x: 15, z: 5 }, { k: "cano-parede", x: 7, z: 5, n: 3 }, { k: "pegadas-goblin", x: 10, z: 13 },
    ],
    notas: [
      { x: 31, z: 29, titulo: "A fornalha", texto: "Três anos acesa. O carvoeiro foi dispensado, com festa. Ele ainda vem olhar, porque não entende." },
      { x: 21, z: 30, titulo: "Livro do carvão", texto: "Três anos de zeros. Numa página, alguém fez a conta de quanto calor é isso, e escreveu do lado: “de quem?”" },
      { x: 41, z: 28, titulo: "Válvula", texto: "Placa da Liga: “nunca fechar”. Os goblins fecharam uma vez, por uma hora. A cidade inteira ficou fria, e abriram de novo." },
      { x: 9, z: 21, titulo: "Molde com ovo", texto: "Areia da calha, trocada de hora em hora. Encostando o ouvido, bate. Devagar, mas bate." },
      { x: 13, z: 28, titulo: "Livro da ninhada", texto: "“Sétimo: abriu na escória, terça. Mordeu o Mofa. Já solta fumaça.” E na margem: “contar pra ela, sem contar”." },
      { x: 8, z: 27, titulo: "O carro do ovo", texto: "Molas de colchão debaixo do cesto. É a única coisa macia que eles já fizeram." },
      { x: 33, z: 7, titulo: "O veio", texto: "Era o ferro mais grosso da serra. Não tem marca de picareta em lugar nenhum. Tem marca de dente." },
      { x: 39, z: 10, titulo: "Casca", texto: "Trocou de casca três vezes este ano. A última não passaria mais pela porta." },
    ],
    props: [{ k: "osso", x: 20, z: 15 }, { k: "estalagmite", x: 43, z: 20 }, { k: "estalagmite", x: 20, z: 20 }],
    zones: [
      { mix: [["goblin-porta", 1], ["foguista", 1]], x: 11, z: 38 }, { mix: [["salamandra-caldeira", 2]], x: 21, z: 38 }, { mix: [["foguista", 2], ["troll-carga", 1]], x: 41, z: 34 }, { mix: [["salamandra-caldeira", 2], ["diabrete", 2]], x: 31, z: 42 },
      { mix: [["goblin-porta", 2], ["foguista", 1]], x: 10, z: 26 }, { mix: [["diabrete", 4]], x: 40, z: 23 }, { mix: [["lacraia-ferro", 3]], x: 23, z: 14 }, { mix: [["lacraia-ferro", 3]], x: 41, z: 13 }, { mix: [["troll-carga", 1], ["goblin-porta", 1]], x: 11, z: 11 },
      { mix: [["fornalho", 1]], x: 31, z: 34, levels: [46, 46], boss: true }, { mix: [["mil-rebites", 1]], x: 32, z: 10, levels: [47, 47], boss: true },
    ],
  };
}

// ================================================================= 3º andar: a cama de Dona Cinza
function cama(): AndarMina {
  const P = new Planta()
    .sala(34, 35, 43, 42) // a chegada
    .veio([[34, 39], [29, 38]], 1.6)
    .sala(9, 34, 29, 41) // as pás
    .veio([[13, 34], [12, 29]], 1.6)
    .gruta(11, 23, 6.6, 6.6, 1.2) // os bodes
    .veio([[16, 22], [22, 19]], 2.1)
    .gruta(32, 17, 11.5, 11, 0.5); // a cama
  return {
    sub: "A cama de Dona Cinza · 3º andar", levels: [47, 48], open: P.open, up: [40, 41], down: null, trilhos: [], degraus: ["sobe"],
    obras: [
      { k: "coluna-basalto", x: 42.4, z: 36 }, { k: "coluna-basalto", x: 35, z: 36, n: 1 }, { k: "luz-fresta", x: 38.6, z: 35 }, { k: "cinza-chao", x: 38, z: 38, n: 3 }, { k: "pano-porta", x: 34, z: 39 },
      // as pás: trinta e seis, em ordem de chegada. As três últimas não foram desembrulhadas
      ...varios("pas-prata", [[12, 34, 0], [18, 34, 1], [24, 34, 2]]), { k: "pas-prata", x: 28, z: 34, n: 3 }, { k: "tapete-bode", x: 19, z: 37.6 }, { k: "monte-moeda-velha", x: 10.6, z: 39.6 }, { k: "luz-fresta", x: 21, z: 34 }, { k: "luz-fresta", x: 15, z: 34, n: 1 }, { k: "cadeira-fofoca", x: 26, z: 40 }, { k: "cinza-chao", x: 20, z: 40, n: 2.4 },
      // os bodes: vivos, gordos, e cada um com o nome num sininho
      ...varios("bode-dona", [[8, 20, 0, 0.6], [13.6, 19.6, 1, -0.4], [7.6, 25, 2, 1.6], [14, 26, 3, 3.6], [11, 21.6, 4, 2.4]]), { k: "cocho-bode", x: 10.6, z: 26.6 }, { k: "luz-fresta", x: 11, z: 17.4 }, { k: "musgo-quente", x: 12, z: 23.6, n: 2.8 },
      // a cama: cinza de mil anos. Doze covas em roda, e o cano no meio do que era o lugar mais quente
      { k: "cinza-chao", x: 32, z: 17, n: 8 }, { k: "cinza-chao", x: 27, z: 22, n: 3.4 }, { k: "cinza-chao", x: 38, z: 12, n: 3.4 }, { k: "brasa-fundo", x: 32, z: 14, n: 3.2 }, { k: "cano-cravado", x: 40.6, z: 11.6 },
      ...varios("ovo-dragao", [[27.4, 8.6, 0], [31, 7.4, 1], [35, 7.6, 2], [38.6, 9, 0], [24, 11.6, 1]]), ...varios("cova-vazia", [[41.6, 15.4], [42, 19.6, 1], [39.6, 23.4], [35.6, 26, 1], [31, 26.6], [26.4, 25], [22.6, 15, 1]]),
      { k: "coluna-basalto", x: 25, z: 13.6 }, { k: "coluna-basalto", x: 39.6, z: 20.6, n: 1 }, { k: "coluna-basalto", x: 28.4, z: 24, n: 2 }, { k: "risco-conta", x: 32, z: 6 }, { k: "luz-fresta", x: 28, z: 6.4, n: 1 }, { k: "luz-fresta", x: 37, z: 6.6 }, { k: "monte-moeda-velha", x: 42.4, z: 13, n: 1 }, { k: "escama-solta", x: 34, z: 22 }, { k: "escama-solta", x: 28, z: 18, n: 1 },
    ],
    notas: [
      { x: 38, z: 38, titulo: "Cinza morna", texto: "Aqui em cima ela ainda é morna. Um goblin varre a entrada toda segunda, pra não sujar o pé de quem vem de visita." },
      { x: 18, z: 36, titulo: "Trinta e seis pás", texto: "Nenhuma cavou nada. Estão em ordem de chegada, lustradas. Ela lustra com a língua." },
      { x: 28, z: 36, titulo: "Três embrulhos", texto: "As últimas ela não abriu. Desde o inverno que ela não tem cabeça pra presente." },
      { x: 26, z: 38, titulo: "A cadeira da fofoca", texto: "Pequena, de goblin. Na frente dela o chão está gasto, no tamanho de um queixo muito grande." },
      { x: 11, z: 24, titulo: "Os bodes", texto: "Fartura, Tio, Quinta-Feira, Desculpa e Outro. Ninguém nunca foi comido. Ela gosta do sininho." },
      { x: 39, z: 13, titulo: "O cano", texto: "Quarenta passos de cobre, enfiados no meio da cama. Em volta dele tudo virou cinza fria. Tem mordida no cano, e o dente é que quebrou." },
      { x: 40, z: 18, titulo: "Cova vazia", texto: "Redonda, funda, alisada por dentro. Ela deixou um pouco de brasa, para o caso de voltar." },
      { x: 32, z: 8, titulo: "A conta", texto: "Riscos de garra na pedra, sempre de doze em doze. Depois de onze em onze. Depois de dez. O último é cinco, e foi riscado muitas vezes." },
    ],
    props: [{ k: "estalagmite", x: 43, z: 41 }, { k: "estalagmite", x: 10, z: 35 }],
    zones: [
      { mix: [["draco-cinza", 1]], x: 36, z: 38 }, { mix: [["salamandra-caldeira", 2], ["diabrete", 2]], x: 24, z: 38 }, { mix: [["draco-cinza", 1], ["salamandra-caldeira", 1]], x: 13, z: 38 }, { mix: [["draco-cinza", 2]], x: 11, z: 24 },
      { mix: [["dona-cinza", 1]], x: 32, z: 16, levels: [48, 48], boss: true },
    ],
  };
}

export const POCOS_ANDARES = [() => trava(rua()), () => trava(fornalha()), () => trava(cama())];
// no fim da estrada do minério, a grade da Boca dos Poços: quadrados que descem
export const POCOS_ENTRADA: [number, number] = noMundo("ferrovale", -24, -308);

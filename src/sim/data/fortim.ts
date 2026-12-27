// FORTIM ABANDONADO (masmorra de desafio 25–28, Morro dos Ogros). Planta feita à mão, uma história só, de cima pra baixo:
//
//   Quando trouxe os quarenta ogros, o império contratou quem os vigiasse: quarenta cavaleiros da estepe, com família,
//   cavalo e tear. No Morro chamavam todos de forasteiros. O fortim era a casa deles. O império caiu, o soldo parou e o
//   Intendente fugiu com o cofre. Na noite em que quebraram os grilhões, os ogros não mataram ninguém: entupiram o portão
//   por fora, com a pedra que tinham sido obrigados a cortar. Os carcereiros ficaram presos.
//   Isso faz trezentos anos. Quem está lá dentro são os netos dos netos deles: doze gerações de peixe de cisterna,
//   cogumelo e leite de cabra. Rendem a guarda na hora certa. Estão cercados, é o que os avós contaram, e de vez em
//   quando um ogro ainda põe mais um bloco no portão. Pra eles, o forasteiro é você.
//   Cada comandante cavou um pedaço de túnel. O sexto acertou a direção, o décimo chegou: faltavam dois palmos de terra.
//   Foi ver a luz pela fresta, voltou e mandou lacrar. Ninguém ali sabia viver do lado de fora. Só o comandante sabe, e
//   conta pro seguinte. O de hoje é Arslan, o décimo segundo.
//   No fim deste inverno a torre do sul desabou e abriu um vão.
//
// 1º andar, o pátio: a vida de quem nunca saiu. 2º, a cisterna, o tear e o último cavalo. 3º, o túnel e o que ele esconde.
import { noMundo } from "./ilhas";
import { FS, Planta, type AndarMina, type Obra } from "./mina";

const varios = (k: Obra["k"], l: [number, number, number?, number?, string?][]): Obra[] => l.map(([x, z, n, ry, v]) => ({ k, x, z, n, ry, v }));
const W = -Math.PI / 2, E = Math.PI / 2;

// ================================================================= 1º andar: o pátio
function patio(): AndarMina {
  const P = new Planta()
    .sala(6, 34, 12, 40).sala(13, 36, 13, 37) // o pé da torre que caiu
    .sala(14, 18, 34, 40) // o pátio
    .sala(5, 17, 11, 30).sala(12, 22, 13, 25) // praça do portão
    .sala(5, 5, 14, 13).sala(8, 14, 9, 16) // casa da cisterna: só se chega passando pelo portão
    .sala(18, 6, 29, 14).sala(23, 15, 24, 17) // casa comprida: cozinha e mesa
    .sala(33, 6, 42, 14).sala(34, 15, 34, 17) // escola
    .sala(37, 18, 43, 26).sala(35, 22, 36, 23) // oficina das flechas
    .sala(37, 29, 43, 40).sala(35, 34, 36, 35); // lavanderia
  // horta: canteiros compridos com carreiro no meio
  for (const z of [28, 31, 34]) P.fecha(16, z, 22, z).fecha(26, z, 32, z);
  P.fecha(23, 21, 25, 23); // poço
  P.fecha(20, 10, 26, 10); // mesa comprida
  for (let z = 41; z <= 41; z++) for (let x = 8; x <= 11; x++) P.open[z * FS + x] = 2;
  return {
    sub: "O pátio", ceu: [[13, 15, 36, 41], [5, 15, 13, 31]], vao: [[8, 42, 11, 46], [2, 21, 4, 26]], levels: [25, 26], open: P.open, up: [9, 40], down: [8, 8], trilhos: [], degraus: ["desce"],
    obras: [
      { k: "vao-torre", x: 9.5, z: 41 }, { k: "entulho", x: 6.6, z: 35 }, { k: "cama-vigia", x: 11.4, z: 34.8 }, { k: "candeia", x: 9, z: 34 },
      // o portão, visto de quem está preso: a trave no lugar há trezentos anos, os blocos dos ogros entre as tábuas
      { k: "portao-entupido", x: 4.6, z: 23.5, ry: E }, ...varios("estacas", [[7.4, 19.6, 0, W], [7.4, 27.6, 0, W]]), { k: "sino-guarda", x: 10.6, z: 18 }, { k: "posto", x: 10.4, z: 29 }, { k: "candeia", x: 6, z: 17 }, { k: "candeia", x: 10, z: 17 }, { k: "conta-ano", x: 8, z: 17 },
      { k: "poco", x: 24, z: 22 }, { k: "tugue", x: 30, z: 20.4 },
      ...varios("horta", [[19, 28, 7, 0, "couve"], [29, 28, 7, 0, "nabo"], [19, 31, 7, 0, "nabo"], [29, 31, 7, 0, "cevada"], [19, 34, 7, 0, "cevada"], [29, 34, 7, 0, "couve"]]), { k: "espantalho-ogro", x: 24.5, z: 38.6 }, { k: "sacos", x: 32.8, z: 39.6 }, { k: "tonel", x: 15, z: 18.6 },
      // casa comprida
      { k: "mesa-longa", x: 23, z: 10, v: "forte" }, { k: "fogao", x: 28.4, z: 6.4 }, { k: "peixes", x: 25, z: 6 }, { k: "prateleira", x: 20, z: 6 }, { k: "berco", x: 18.8, z: 13 }, { k: "candeia", x: 22.6, z: 6 }, { k: "candeia", x: 26.8, z: 6 }, { k: "tapete", x: 27, z: 12.4 }, { k: "sacos", x: 18.6, z: 7 }, { k: "tonel", x: 18.8, z: 8.6 }, { k: "tina", x: 28.6, z: 9.4 },
      // escola: o mapa do mundo deles cabe no muro
      { k: "mapa-mundo", x: 38, z: 6 }, ...varios("banco-escola", [[36, 9.4], [40, 9.4], [36, 11.6], [40, 11.6]]), { k: "candeia", x: 34.4, z: 6 }, { k: "candeia", x: 41.6, z: 6 }, { k: "ogro-pano", x: 42, z: 10.6 }, { k: "berco", x: 34.4, z: 10.4 },
      // oficina: moeda do império vira ponta de flecha
      { k: "pontas", x: 40, z: 19 }, { k: "arcos", x: 42.4, z: 22, ry: W }, { k: "alvo", x: 38, z: 24 }, { k: "tapete", x: 40.6, z: 23.4 }, { k: "candeia", x: 38.4, z: 18 }, { k: "bau", x: 42.8, z: 25.4, ry: W },
      // lavanderia: as faixas de cada família secando
      { k: "varal-tear", x: 40, z: 31, n: 1 }, { k: "varal-tear", x: 40, z: 34, n: 2 }, { k: "varal-tear", x: 40, z: 37, n: 3 }, { k: "tina", x: 42.4, z: 38.2 }, { k: "baldes", x: 38.2, z: 38.6 }, { k: "novelos", x: 42.6, z: 29.6 }, { k: "candeia", x: 38, z: 29 },
      // casa da cisterna
      { k: "baldes", x: 12.6, z: 6 }, { k: "rede-peixe", x: 8.6, z: 5.6 }, { k: "cama-vigia", x: 5.8, z: 9.6 }, { k: "cama-vigia", x: 5.8, z: 12.2 }, { k: "candeia", x: 6, z: 5 }, { k: "candeia", x: 12, z: 5 }, { k: "tapete", x: 11.6, z: 11 },
    ],
    notas: [
      { x: 9, z: 37, titulo: "A torre", texto: "Caiu pra fora no fim do inverno. Alguém já começou a recolocar as pedras, de dentro." },
      { x: 7, z: 23, titulo: "O portão", texto: "A trave está no lugar, gasta de mão. Entre as tábuas só se vê pedra." },
      { x: 9, z: 18, titulo: "Conta do cerco", texto: "Um risco por ano, trezentos e quatro. O primeiro foi feito com espada, os últimos com prego." },
      { x: 29, z: 22, titulo: "Estandarte", texto: "Rabo de cavalo num mastro. O pelo é de cabra faz tempo." },
      { x: 24, z: 12, titulo: "Mesa", texto: "Quarenta lugares riscados na tábua, um por família. Vinte e um estão limpos demais." },
      { x: 38, z: 8, titulo: "O mundo", texto: "O desenho começa num muro e termina no outro. Em volta escreveram: PEDRA." },
      { x: 40, z: 21, titulo: "Pontas de flecha", texto: "Batidas em cima de moeda. Ainda dá pra ver meio rosto do imperador." },
      { x: 39, z: 35, titulo: "Faixas de família", texto: "Quarenta desenhos diferentes. Vinte e um não têm mais ninguém pra usar." },
    ],
    props: [],
    zones: [
      { mix: [["vigia-forasteiro", 2]], x: 18, z: 37 }, { mix: [["vigia-forasteiro", 1], ["arqueiro-forasteiro", 1]], x: 29, z: 37 },
      { mix: [["lacador-forasteiro", 1], ["vigia-forasteiro", 1]], x: 24, z: 26 }, { mix: [["cabra-cega", 3]], x: 31, z: 24 }, { mix: [["vigia-forasteiro", 2], ["arqueiro-forasteiro", 1]], x: 17, z: 21 },
      { mix: [["lacador-forasteiro", 2], ["tecela-forasteira", 1]], x: 23, z: 13 }, { mix: [["arqueiro-forasteiro", 2], ["vigia-forasteiro", 1]], x: 38, z: 13 },
      { mix: [["arqueiro-forasteiro", 3]], x: 40, z: 23 }, { mix: [["tecela-forasteira", 3]], x: 40, z: 36 },
      { mix: [["vigia-forasteiro", 2]], x: 11, z: 10 },
      { mix: [["boldo", 1]], x: 8, z: 24, levels: [26, 26], boss: true },
    ],
  };
}

// ================================================================= 2º andar: a cisterna
function cisterna(): AndarMina {
  const P = new Planta()
    .sala(5, 5, 13, 11) // pé da escada
    .sala(9, 12, 10, 14).sala(5, 15, 14, 25) // canteiros de cogumelo
    .sala(14, 8, 16, 9).sala(17, 5, 42, 19) // a cisterna do império
    .sala(31, 20, 32, 23).sala(22, 24, 42, 33) // sala dos teares
    .sala(9, 26, 10, 28).sala(5, 29, 18, 36).sala(19, 31, 21, 32) // onde dormem
    .sala(11, 37, 12, 39).sala(36, 34, 37, 39).sala(5, 40, 42, 44); // o corredor do cavalo
  P.fecha(22, 9, 37, 15); // a água
  for (const z of [17, 20, 23]) P.fecha(6, z, 8, z).fecha(11, z, 13, z);
  for (const x of [25, 39]) P.fecha(x, 26, x, 27).fecha(x, 31, x, 32);
  return {
    sub: "A cisterna · 1º subsolo", levels: [26, 27], open: P.open, up: [8, 7], down: [41, 42], trilhos: [], degraus: ["sobe", "desce"],
    obras: [
      { k: "candeia", x: 6, z: 5 }, { k: "candeia", x: 12, z: 5 }, { k: "baldes", x: 12.4, z: 10.4 }, { k: "fitas", x: 10, z: 5, n: 3 },
      ...varios("canteiro-cogumelo", [17, 20, 23].flatMap((z) => [7, 12].map((x): [number, number] => [x, z]))), { k: "candeia", x: 7, z: 15, v: "fraca" }, { k: "sacos", x: 13.6, z: 24.8 },
      // a água: por causa dela ninguém morreu no primeiro ano
      { k: "cisterna", x: 29.5, z: 12 }, ...varios("pilastra-agua", [[25, 10.4], [30, 10.4], [35, 10.4], [25, 13.8], [30, 13.8], [35, 13.8]]), { k: "peixes", x: 34, z: 5 }, { k: "rede-peixe", x: 20, z: 17.6 }, { k: "marca-agua", x: 28, z: 5 }, { k: "candeia", x: 20, z: 5 }, { k: "candeia", x: 31, z: 5 }, { k: "candeia", x: 40, z: 5 }, { k: "baldes", x: 41.4, z: 18.4 }, { k: "braseiro", x: 24, z: 18.6 }, { k: "braseiro", x: 35, z: 18.6 },
      // sala dos teares: a fita de cada um que nasceu aqui, do teto ao chão
      { k: "tear", x: 25, z: 26.5, v: "a" }, { k: "tear", x: 39, z: 26.5, v: "b" }, { k: "tear", x: 25, z: 31.5, v: "c" }, { k: "tear", x: 39, z: 31.5, v: "d" }, ...varios("fitas", [[28, 24, 5], [34.6, 24, 5]]), { k: "novelos", x: 41.6, z: 24.8 }, { k: "novelos", x: 22.6, z: 29 }, { k: "candeia", x: 25, z: 24 }, { k: "candeia", x: 37.6, z: 24 }, { k: "tapete", x: 32, z: 29.6, n: 2 }, { k: "braseiro", x: 23, z: 33 }, { k: "braseiro", x: 32, z: 33 }, { k: "braseiro", x: 41, z: 33 },
      // onde dormem
      ...varios("cama-vigia", [[6, 30], [8, 30], [13, 30], [15, 30], [17, 30]]), { k: "berco", x: 6.4, z: 34.6 }, { k: "berco", x: 8.6, z: 35 }, { k: "berco", x: 16.6, z: 35, v: "vazio" }, { k: "candeia", x: 11.6, z: 29 }, { k: "ogro-pano", x: 7.4, z: 33.2 }, { k: "bau", x: 17.8, z: 33.8, ry: W },
      // o corredor: comprido de propósito, pra ele poder correr
      { k: "manjedoura", x: 7, z: 40.4 }, { k: "selas", x: 17, z: 40 }, { k: "baias-vazias", x: 25, z: 40 }, { k: "candeia", x: 14, z: 40 }, { k: "candeia", x: 21, z: 40 }, { k: "candeia", x: 32, z: 40 }, { k: "candeia", x: 40, z: 40 },
    ],
    notas: [
      { x: 10, z: 7, titulo: "Fitas", texto: "Fita na escada pra quem nunca desceu até embaixo se achar no escuro. Cada andar tem a sua cor." },
      { x: 10, z: 18, titulo: "Cogumelos", texto: "Crescem em esterco de cabra e livro velho. Um dos canteiros é o livro de soldo inteiro." },
      { x: 28, z: 7, titulo: "Marca da água", texto: "Riscos de seca na parede, com data. Em três deles escreveram também os nomes." },
      { x: 21, z: 16, titulo: "Peixe de cisterna", texto: "Branco e sem olho. Soltaram seis aqui no ano do cerco, pra as crianças terem o que olhar." },
      { x: 29, z: 25, titulo: "Fitas de nascimento", texto: "Uma pra cada criança, com o nome tecido. A última não tem nome ainda." },
      { x: 15, z: 34, titulo: "Berços", texto: "Três berços, dois com manta. O mesmo ogro de pano passa de um pro outro há gerações." },
      { x: 17, z: 41, titulo: "Quarenta selas", texto: "Todas engraxadas. Só uma tem marca de uso deste ano." },
    ],
    props: [{ k: "cogumelo", x: 5, z: 25 }, { k: "cogumelo", x: 14, z: 16 }, { k: "poca", x: 19, z: 7 }, { k: "poca", x: 39, z: 17 }],
    zones: [
      { mix: [["cabra-cega", 3]], x: 10, z: 21 }, { mix: [["vigia-forasteiro", 1], ["arqueiro-forasteiro", 1]], x: 28, z: 7 }, { mix: [["vigia-forasteiro", 2], ["lacador-forasteiro", 1]], x: 26, z: 18 }, { mix: [["arqueiro-forasteiro", 2], ["vigia-forasteiro", 1]], x: 40, z: 12 },
      { mix: [["vigia-forasteiro", 2], ["lacador-forasteiro", 1]], x: 10, z: 33 }, { mix: [["tecela-forasteira", 2]], x: 15, z: 33 },
      { mix: [["cabra-cega", 4]], x: 9, z: 42 },
      { mix: [["sarnai", 1]], x: 32, z: 28, levels: [27, 27], boss: true }, { mix: [["baio", 1]], x: 26, z: 42, levels: [27, 27], boss: true },
    ],
  };
}

// ================================================================= 3º andar: a cava
function cava(): AndarMina {
  const P = new Planta()
    .sala(4, 37, 12, 43)
    .veio([[12, 40], [19, 41], [26, 38]], 1.4).gruta(31, 36, 5.6, 4.8, 2) // da 1ª à 4ª geração
    .veio([[35, 38], [41, 42]], 1.3) // a que bateu na rocha
    .veio([[29, 32], [26, 28], [18, 26]], 1.4).sala(5, 20, 17, 27) // os onze elmos
    .veio([[10, 19], [10, 13]], 1.3).sala(5, 5, 16, 12) // a arca
    .veio([[17, 9], [22, 12]], 1.4)
    .veio([[35, 33], [40, 28]], 1.3).gruta(40, 26, 3.6, 3, 4).veio([[39, 23], [37, 20]], 1.4)
    .sala(23, 7, 42, 19) // sala do comandante
    .sala(33, 4, 34, 6); // a saída
  return {
    sub: "A cava · 2º subsolo", levels: [27, 28], open: P.open, up: [6, 40], down: null, trilhos: [], degraus: ["sobe"],
    obras: [
      { k: "candeia", x: 8, z: 37 }, { k: "cestos", x: 11.4, z: 37.8 }, { k: "marco", x: 13.4, z: 38.6, n: 1 }, { k: "marco", x: 22, z: 38.7, n: 2 }, { k: "marco", x: 27.4, z: 33.2, n: 4 }, { k: "marco", x: 37, z: 37.2, n: 3 }, { k: "marco", x: 21, z: 24.7, n: 5 }, { k: "marco", x: 8.4, z: 18, n: 6 }, { k: "marco", x: 18.4, z: 8, n: 9 }, { k: "marco", x: 38.6, z: 30.6, n: 8 },
      { k: "escora", x: 16, z: 40.6, n: 3 }, { k: "escora", x: 24, z: 27.4, n: 3 }, { k: "candeia", x: 18, z: 39 },
      // a sala da terra: tudo o que se tirou de lá pra frente
      { k: "monte-terra", x: 33.6, z: 33.6, n: 1.5 }, { k: "monte-terra", x: 28.4, z: 37.4, n: 1.1 }, { k: "cestos", x: 32, z: 38.6 }, { k: "picaretas", x: 30, z: 32.4 }, { k: "candeia", x: 31, z: 31.6 },
      { k: "entulho", x: 42, z: 43 }, { k: "picareta-quebrada", x: 40.4, z: 41.4 },
      // onze elmos em onze lanças; a décima segunda lança já está de pé
      ...varios("elmo-lanca", Array.from({ length: 12 }, (_, i): [number, number, number] => [6 + (i % 6) * 2, i < 6 ? 20.6 : 23.4, i + 1])), { k: "candeia", x: 7, z: 20 }, { k: "candeia", x: 15, z: 20 },
      // a arca do soldo
      { k: "arca-soldo", x: 10.5, z: 6.4 }, { k: "livro-soldo", x: 14, z: 7 }, { k: "candeia", x: 8, z: 5 }, { k: "candeia", x: 13, z: 5 }, { k: "tapete", x: 10.5, z: 9.4 },
      { k: "cama-vigia", x: 41, z: 24.6 }, { k: "cestos", x: 38.4, z: 27 }, { k: "candeia", x: 40, z: 23.4 },
      // sala do comandante
      { k: "cadeira-sela", x: 28.6, z: 8.6 }, { k: "tugue", x: 26.4, z: 7.6 }, { k: "tugue", x: 31, z: 7.6 }, { k: "arcos", x: 24, z: 12, ry: E }, { k: "mapa-tunel", x: 38, z: 7 }, { k: "candeia", x: 24.6, z: 7 }, { k: "candeia", x: 36, z: 7 }, { k: "candeia", x: 41, z: 7 }, { k: "braseiro", x: 41.2, z: 17.8 }, { k: "braseiro", x: 24, z: 17.8 }, { k: "tapete", x: 30, z: 13, n: 3 },
      { k: "saida-lacrada", x: 33.5, z: 4 },
    ],
    notas: [
      { x: 14, z: 40, titulo: "Primeiro marco", texto: "Cada comandante cavou um pedaço e fincou o seu marco onde parou. O primeiro andou nove passos em onze anos." },
      { x: 40, z: 40, titulo: "Terceiro marco", texto: "Rocha. Ele ainda bateu nela por quatro anos." },
      { x: 32, z: 35, titulo: "Sala da terra", texto: "A terra não podia subir: o pátio ia encher. Fizeram uma sala só pra ela, e cavaram terra pra fazer a sala." },
      { x: 12, z: 22, titulo: "Onze elmos", texto: "Um por comandante, virados pro mesmo lado. A décima segunda lança está de pé, sem nada em cima." },
      { x: 11, z: 8, titulo: "A arca", texto: "O soldo de trezentos anos, contado todo mês. São as mesmas quarenta moedas." },
      { x: 38, z: 9, titulo: "Planta do túnel", texto: "O décimo traço passa por baixo do muro e para. Do lado, com letra pequena: “chegamos, não contar”." },
      { x: 33, z: 6, titulo: "Dois palmos", texto: "Raiz de capim no teto e um fio de vento. Da terra pra lá só tem o morro." },
    ],
    props: [{ k: "osso", x: 25, z: 39 }, { k: "cogumelo", x: 27, z: 34 }, { k: "cogumelo", x: 42, z: 27 }],
    zones: [
      { mix: [["cavador-forasteiro", 2]], x: 21, z: 41 }, { mix: [["cavador-forasteiro", 3]], x: 32, z: 37 }, { mix: [["cabra-cega", 3], ["cavador-forasteiro", 1]], x: 39, z: 41 },
      { mix: [["cavador-forasteiro", 1], ["lacador-forasteiro", 1]], x: 23, z: 27 }, { mix: [["vigia-forasteiro", 3]], x: 11, z: 26 },
      { mix: [["vigia-forasteiro", 2], ["arqueiro-forasteiro", 2]], x: 10, z: 10 }, { mix: [["cavador-forasteiro", 2], ["arqueiro-forasteiro", 1]], x: 40, z: 26 },
      { mix: [["arslan", 1]], x: 33, z: 13, levels: [28, 28], boss: true },
    ],
  };
}
export const FORTIM_ANDARES: (() => AndarMina)[] = [patio, cisterna, cava];
export const FORTIM_ENTRADA: [number, number] = noMundo("morro", 105, 70); // o vão da torre do sul
export const FORTIM_SAIDA: { de: [number, number][]; para: [number, number] } = { de: [[33, 4], [34, 4]], para: noMundo("morro", 114, 74) }; // os dois palmos de terra, só de dentro pra fora

import { EZ } from "./estrada";
import { MZ } from "./morro";
import type { Nota } from "./mina";

// O que se lê ao chegar perto dos marcos ao ar livre: cada lugar explica por que está ali e o que aconteceu nele
// (regra "Todo lugar conta uma história", MUNDO.md). As das masmorras ficam junto da planta (mina.ts, celeiro.ts).
const E = (x: number, lz: number, titulo: string, texto: string): Nota => ({ x, z: lz + EZ, titulo, texto });
const O = (x: number, lz: number, titulo: string, texto: string): Nota => ({ x, z: lz + MZ, titulo, texto });
export const NOTAS: Nota[] = [
  E(-98, 53, "Quatorze cruzes", "Amaro, Quim, Zeferino, Bento Velho… Quatorze nomes e nenhuma cova: não havia o que enterrar."),
  E(-106, 57, "Boca da mina", "As tábuas foram arrancadas faz pouco. Tem marca de roda fresca no barro."),
  E(4, 52, "Forca da Encruzilhada", "A lei do império pendurava aqui os ladrões. Hoje são os ladrões que penduram."),
  E(-69, 37, "Caravana queimada", "Sal, pano e trigo pra Tresvias. O fogo começou na carroça da frente, com a estrada já fechada atrás."),
  E(19, 33, "Fonte seca", "A água vinha da serra por cima dos arcos, pra quem viajava beber de graça. Secou quando os arcos caíram."),
  E(84, 48, "Arcos do império", "O aqueduto levava a água da serra até a fonte da estrada. Os gaviões gostaram da altura."),
  E(66, 0, "Olaria Velha", "O barro vinha do ribeirão, a dois passos. Sem água o ribeirão secou, e o oleiro foi embora."),
  E(11, 17, "Aterro do ribeirão", "O bueiro ainda está inteiro. O que falta é o ribeirão."),
  E(-60, 91, "Ossada", "Costela de um bicho que não existe mais. Os cães acharam primeiro."),
  E(66, 100, "Poço do pasto", "Corda nova, balde furado. A família saiu levando só o que cabia nos braços."),
  E(80, 104, "Porta do celeiro", "Oito tábuas, pregadas por fora. Os pregos têm o carimbo da milícia."),
  E(-10, -27, "Pedágio", "Era a guarita da guarda do império. Varro só trocou a bandeira."),
  E(-46, -62, "Curral", "Marcas de fogo de seis fazendas diferentes. Nenhuma é daqui."),
  E(-84, -109, "Pátio do forte", "Varro senta na cadeira do juiz de Tresvias. Roubou a cadeira só por isso."),
  E(4, -117, "Desabamento", "A pedra que fechava o caminho sumiu numa noite. Tem marca de arrasto no chão, e ela vai pro norte."),
  { x: 6, z: 133, titulo: "Primeiro rei de Tresvias", texto: "“Três estradas, uma cidade.” Ergueu a muralha com pedra tirada da estrada do império." },
  { x: 78, z: -33, titulo: "Torre de vigia", texto: "Vigiava a estrada do norte quando o império ainda pagava os vigias." },
  // ---- Morro dos Ogros
  O(-8, 88, "Pouso dos Canteiros", "A parede velha e a nova são da mesma pedra. Entre uma e outra, trezentos anos sem ninguém pra cortar."),
  O(-55, 93, "Cocho de sal", "O sal trouxe os bodes do alto do morro. Enquanto tiver sal, eles ficam."),
  O(62, 90, "Despensa dos texugos", "As caixas têm a marca do Pouso. O queijo está intacto: texugo não gosta de queijo."),
  O(57, 51, "Pomar Velho", "Os canteiros do império plantaram trinta e cinco pés, em fileira. Seis foram arrancados com raiz, de brincadeira."),
  O(-70, 49, "Anteparo quebrado", "Os troncos eram pra segurar as pedras. Aguentaram uma noite."),
  O(-41, 7, "Estrada Nova", "Laje justa, sem falha, melhor que a do império. Nenhum ogro sabe pra onde ela vai."),
  O(-105, 4, "Fim da estrada", "A última laje passa da beira. O próximo bloco já está cortado."),
  O(48, -5, "Caldeirão", "Era o sino de uma capela. Virado de boca pra cima, dá sopa pra vinte."),
  O(99, -2, "Munição", "Vinte e oito pedras, todas do mesmo tamanho. Alguém ensinou estes ogros a contar."),
  O(-59, -51, "Pedra marcada", "Furo, cunha de madeira, água. De noite a madeira incha e a pedra abre sozinha."),
  O(-35, -51, "Refugo", "Bloco trincado não entra na estrada. Ninguém mais confere, mas eles separam assim mesmo."),
  O(50, -57, "Boi de pedra", "Cortado por mão pequena. Uma das patas foi consertada por mão grande."),
  O(-103, -76, "Monte dos Blocos", "Trezentos anos de pedra recusada. As de baixo acordaram."),
  O(90, -84, "Tambores", "O império batia o tambor pra marcar o passo de quem arrasta. Eles nunca aprenderam a arrastar sem ele."),
  O(-13, -96, "Arco sem fecho", "Falta a pedra do meio, a que segura as outras. Já cortaram dezenas. Quem sabia a medida foi embora."),
  O(-14, -116, "Conta dos dias", "Um risco por dia de trabalho, de cinco em cinco. O último é de hoje."),
  O(31, 23, "Casa do Intendente", "“Cota do dia: quarenta blocos.” O livro de contas para no meio de uma linha."),
  O(15, -22, "Grilhões", "Trinta e nove pares, abertos a marretada. O mourão tem quarenta argolas."),
  O(102, 58, "Fortim Abandonado", "O portão foi entupido por fora, com bloco de ogro. O que quer que esteja lá dentro, eles não querem que saia."),
  O(102, 71, "Torre caída", "A pedra quebrou de novo, por dentro ainda está clara. Do vão sai cheiro de pão."),
  O(114, 74, "Buraco no capim", "Do tamanho de uma pessoa. Dois palmos pra dentro, terra batida, e dela sopra um ar de porão."),
];

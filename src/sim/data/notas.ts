import { EZ } from "./estrada";
import type { Nota } from "./mina";

// O que se lê ao chegar perto dos marcos ao ar livre: cada lugar explica por que está ali e o que aconteceu nele
// (regra "Todo lugar conta uma história", MUNDO.md). As das masmorras ficam junto da planta (mina.ts, celeiro.ts).
const E = (x: number, lz: number, titulo: string, texto: string): Nota => ({ x, z: lz + EZ, titulo, texto });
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
  E(4, -117, "Desabamento", "A serra desceu no mesmo mês em que a mina caiu. Dizem que foi o mesmo tremor."),
  { x: 6, z: 133, titulo: "Primeiro rei de Tresvias", texto: "“Três estradas, uma cidade.” Ergueu a muralha com pedra tirada da estrada do império." },
  { x: 78, z: -33, titulo: "Torre de vigia", texto: "Vigiava a estrada do norte quando o império ainda pagava os vigias." },
];

import type { P2 } from "./tracado";

// O ARRABALDE: a cinta de terra em volta de Tresvias. Até aqui, do portão ao primeiro bicho eram cem metros de capim, e uma cidade não vive de capim.
// Cada lugar daqui serve a alguém lá de dentro: a horta é da taverna, a maçã é da banca da Dalva, o leite sobe toda manhã, a roupa desce toda
// segunda, a telha das casas saiu do barro do forno velho. E o que não é roça é o que a muralha não quis guardar: os mortos, o barulho e o cheiro.
//
// Só números (o desenho está em game/arrabalde.ts). Caixa: x0, z0, x1, z1. Dentro dela a mata, a pedra e a moita de sorteio não nascem.
export interface Lugar { c: P2; caixa: [number, number, number, number]; nome?: string; r?: number; terra?: [number, number] } // terra: raios do chão batido no meio
export const ARRABALDE = {
  largo: { c: [23, 414], caixa: [8, 404, 40, 424], nome: "Largo dos Carroceiros", r: 15, terra: [14, 8] },
  horta: { c: [-46, 438], caixa: [-61, 432, -31, 444], nome: "Horta do Caneco", r: 13 },
  lavadouro: { c: [-76, 442], caixa: [-87, 433, -65, 451], nome: "Lavadouro", r: 10, terra: [7, 5] },
  pomar: { c: [-42, 408], caixa: [-59, 398, -26, 419], nome: "Pomar da Dalva", r: 15 },
  pasto: { c: [-104, 440], caixa: [-119, 416, -89, 458], nome: "Pasto do Leite", r: 17 },
  campoSanto: { c: [-197, 446], caixa: [-215, 433, -179, 459], nome: "Campo Santo", r: 17 },
  redil: { c: [-112, 376], caixa: [-125, 366, -99, 388], nome: "Redil do Juvenal", r: 13 },
  olaria: { c: [-44, 360], caixa: [-59, 348, -31, 371], nome: "Olaria da Zefa", r: 14, terra: [11, 7] },
  eira: { c: [79, 408], caixa: [72, 401, 86, 415], nome: "Eira", r: 8, terra: [7, 6] },
  treino: { c: [81, 446], caixa: [72, 434, 91, 458], nome: "Campo da Guarda", r: 12, terra: [8, 9] },
  linhal: { c: [87, 383], caixa: [70, 371, 105, 395], nome: "Linhal", r: 14 },
  girassol: { c: [46, 384], caixa: [33, 372, 60, 397] },
  tanque: { c: [10, 376], caixa: [1, 367, 21, 386], nome: "Tanque dos Patos", r: 10 },
  cavalos: { c: [179, 392], caixa: [163, 379, 195, 405], nome: "Rancho do Malaquias", r: 17 },
  aboboral: { c: [142, 372], caixa: [127, 361, 157, 383], nome: "Aboboral", r: 14 },
  feno: { c: [-98, 355], caixa: [-116, 348, -80, 363], nome: "Campo de Feno", r: 16 },
  milharal: { c: [87, 346], caixa: [72, 338, 103, 353], nome: "Milharal", r: 14 },
  carvoeira: { c: [-146, 386], caixa: [-159, 377, -133, 395], nome: "Carvoeira", r: 12, terra: [11, 7] },
  colmeias: { c: [-24, 385], caixa: [-33, 377, -15, 393], nome: "Colmeias do Pomar", r: 9 },
  muralha: { c: [212, 446], caixa: [198, 434, 227, 460], nome: "Conserto da Muralha", r: 15, terra: [12, 9] },
  arado: { c: [208, 422], caixa: [195, 415, 221, 430] },
  repolhal: { c: [-161, 356], caixa: [-178, 348, -144, 365], nome: "Repolhal", r: 15 },
} satisfies Record<string, Lugar>;
export const LUGARES_A = Object.values(ARRABALDE) as Lugar[];
// as quatro casas do lado de fora (entram em casas.ts): meio, e a casa tem 10 por 8, com a porta pro sul
export const CASAS_A: [string, string, number, number][] = [
  ["arrabalde-marilda", "Casa da Marilda", -88, 400],
  ["arrabalde-bras", "Casa do Brás", 62, 410],
  ["arrabalde-onofre", "Casa do Onofre", 146, 414],
  ["arrabalde-serena", "Casa da Serena", 16, 352],
];
// trigais da cidade: encostados na muralha, um de cada família
export const TRIGAIS_A = [
  { x0: 97, x1: 130, z0: 438, z1: 466 },
  { x0: 137, x1: 163, z0: 438, z1: 466 },
  { x0: -160, x1: -124, z0: 434, z1: 466 },
];
// da estrada até a porta de cada lugar
export const TRILHAS_A: P2[][] = [
  [[-46, 427], [-46, 433]], [[-72, 420], [-75, 428], [-76, 438]], [[-42, 428], [-42, 418]], [[-104, 408], [-104, 418], [-104, 424]],
  [[-190, 416], [-196, 426], [-197, 434]], [[-114, 404], [-113, 394], [-112, 385]], [[-44, 344], [-44, 354]], [[76, 425], [78, 414]], [[80, 426], [81, 436]],
  [[-10, 378], [-2, 377], [3, 377]], [[184, 416], [180, 410], [179, 404]], [[142, 346], [142, 354], [142, 362]], [[88, 426], [92, 412], [90, 402], [88, 394]], [[24, 427], [23, 421]],
  [[-88, 409], [-88, 405]], [[62, 424], [62, 415]], [[146, 427], [146, 419]], [[16, 363], [16, 357]], [[-6, 410], [6, 412], [14, 413]],
  [[-98, 342], [-98, 349]], [[88, 357], [88, 353]], [[-138, 405], [-142, 396], [-145, 389]], [[-12, 385], [-17, 385]], [[196, 411], [194, 424], [196, 434], [204, 442]], [[-160, 344], [-161, 349]],
];
export const noArrabalde = (x: number, z: number, pad = 0) => LUGARES_A.some((l) => x > l.caixa[0] - pad && x < l.caixa[2] + pad && z > l.caixa[1] - pad && z < l.caixa[3] + pad) || CASAS_A.some(([, , a, b]) => Math.abs(x - a) < 8 + pad && z > b - 6 - pad && z < b + 8 + pad);
// onde não nasce capim (água, laje, barro cavado) nem flor de sorteio (canteiro de alguém)
const el = (x: number, z: number, cx: number, cz: number, rx: number, rz: number) => Math.hypot((x - cx) / rx, (z - cz) / rz) < 1;
export const semCapim = (x: number, z: number) => z > 336 && (el(x, z, 10, 376, 7.6, 6.1) || el(x, z, 79, 408, 5.1, 5.1) || el(x, z, -35.6, 355, 5.6, 4.4) || el(x, z, -51, 355.4, 2.5, 2.5));
const FLOR_LIVRE: Lugar[] = [ARRABALDE.girassol, ARRABALDE.pasto, ARRABALDE.pomar, ARRABALDE.campoSanto];
export const semFlor = (x: number, z: number) => z > 336 && LUGARES_A.some((l) => !FLOR_LIVRE.includes(l) && x > l.caixa[0] && x < l.caixa[2] && z > l.caixa[1] && z < l.caixa[3]);
// árvore plantada por gente: macieira em fileira, choupo na beira da estrada, salgueiro no tanque, cipreste no campo santo
export type Muda = [kind: string, x: number, z: number, s: number];
// choupos dos dois lados das estradas da cidade, um a cada nove metros, desencontrados
const fila = (l: P2[], passo: number): Muda[] => {
  const o: Muda[] = []; let resto = 5, n = 0;
  for (let k = 0; k + 1 < l.length; k++) { const [ax, az] = l[k], [bx, bz] = l[k + 1], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L; let t = resto;
    for (; t < L; t += passo, n++) { const s = n % 2 ? 1 : -1, x = Math.round(ax + dx * t - dz * 3.4 * s), z = Math.round(az + dz * t + dx * 3.4 * s); if (!noArrabalde(x, z, 0.5) && Math.hypot(x + 2, z - 424) > 6) o.push([["cho1", "cho3", "cho2"][n % 3], x, z, 1.05 + ((n * 7) % 4) * 0.07]); }
    resto = t - L; }
  return o;
};
export const MUDAS: Muda[] = [
  ...[-56, -49.5, -35.5, -29].flatMap((x, i) => [401, 406, 411, 416].map((z, j): Muda => [(i + j) % 3 ? "oakG2" : "oakL", x, z, 0.92 + ((i * 3 + j) % 4) * 0.05])),
  ["willow1", 4, 370, 1.5], ["willow2", 18, 383, 1.35],
  ...[-212, -206, -189, -182].flatMap((x, i): Muda[] => [["cho2", x, 436, 0.95 + (i % 2) * 0.1], ["cho2", x, 457, 1]]),
  ...fila([[-16, 435], [-70, 420], [-120, 402], [-164, 408], [-212, 424]], 6.5), ...fila([[-10, 430], [60, 424], [112, 430], [166, 424], [214, 402]], 6.5), ...fila([[-8, 363], [40, 362], [96, 356], [150, 344], [192, 326]], 8), ...fila([[-22, 345], [-44, 344], [-84, 340], [-122, 346], [-180, 342]], 8),
];

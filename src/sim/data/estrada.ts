// Estrada Velha (níveis 12–20): traçado do mapa em TypeScript puro. 780 × 780 m, ao norte do Vale. Nas contas daqui, `lz` = z local
// (sul = +390, por onde se chega do Vale; norte = −390). A estrada calçada do império corta o mapa ao meio; duas voltas de carroça saem
// da Encruzilhada da Forca, uma pro oeste (caravana, canil, forte de Varro) e outra pro leste (olaria, aqueduto, acampamento).
// Os lugares do mapa pequeno são ilhas (ilhas.ts) e estão em MEDIDAS ANTIGAS: passam por `I.leva`, `I.campo` ou `I.nasIlhas`. Os que
// vieram com o mapa grande estão em NOVOS_E, já nas medidas novas.
import { MEIO, faixaDe } from "./faixas";
import { mataFora } from "./contornos";
import { ILHAS, emenda } from "./ilhas";
import type { Modo, Renda, SpawnZone, Spot } from "./spots";
import { naGrade } from "./grade";
import { amarra, tracado, type P2, type Volta } from "./tracado";
import { roadX, type Area, type Biome, type Plateau } from "./vale";

export const EZ = MEIO.estrada; // z do meio do mapa
export const EHALF = 390;
const I = ILHAS.estrada;
export const naEstrada = (z: number) => faixaDe(z) === 1;

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};
function hashNoise(x: number, z: number) {
  const s = Math.sin(x * 0.113 + z * 0.071) * Math.cos(x * 0.051 - z * 0.093) + Math.sin(x * 0.031 + z * 0.047) * 0.6;
  return s * 0.5 + 0.5;
}

// ------------------------------------------------------------------ caminhos
export const estradaX0 = (lz: number) => Math.sin(lz / 37) * 16 + Math.sin(lz / 13) * 3; // nas medidas antigas
const anda = (id: string, a: number, b: number): [number, number, number, number] => { const [dx, dz] = I.desl(id); return [a, b, dz, dx]; };
export const estradaX = emenda(estradaX0, [anda("norte", -420, -364), anda("pedagio", -113, -73), anda("aterro", 46, 74), anda("forca", 104, 150), anda("posto", 314, 420)]);
const R = (lz: number): P2 => [estradaX(lz), lz], L = (...l: P2[]): P2[] => l.map(([x, z]) => I.leva(x, z)), R0 = (lz: number): P2 => [estradaX0(lz), lz];
// os lugares que vieram com o mapa grande
export const NOVOS_E = {
  legua1: [96, 262], trigo: [-84, 214], ursos: [-318, 262], matadouro: [322, 262], legiao: [-104, 118], carvoaria: [128, 184], polvora: [318, -66], cabras: [-336, 34],
  lancas: [-128, -14], ermida: [-206, -142], tulha: [212, -116], muda: [92, -52], legua10: [256, -308], alfandega: [84, -326], olheiros: [-122, -312], legua7: [22, -206],
} satisfies Record<string, P2>;
const N = NOVOS_E;
export const VOLTAS: Volta[] = amarra([
  { kind: "lane", w: 1.35, p: L(R0(44), [-20, 43], [-40, 38], [-58, 34], [-76, 26], [-88, 8], [-94, -6], [-92, -30], [-86, -50], [-83, -72], [-84, -94]) },
  { kind: "lane", w: 1.35, p: L(R0(44), [26, 47], [46, 46], [66, 46], [80, 38], [90, 22], [88, 8], [74, -3], [66, -18], [60, -40], [50, -58], [46, -72]) },
  { kind: "path", w: 1, p: L(R0(92), [-14, 92], [-30, 93], [-46, 89], [-60, 87]) }, // Posto → Vala dos Ossos
  { kind: "path", w: 1, p: L(R0(92), [26, 91], [42, 91], [56, 91], [68, 97], [79, 103]) }, // Posto → Pasto e celeiro
  { kind: "path", w: 1.1, p: L([-77, 27], [-87, 36], [-97, 47], [-104, 57], [-108, 61]) }, // volta do oeste → Mina do Corvo: por aqui descia o minério
  { kind: "path", w: 1, p: [...L(R0(-66)), ...L([-26, -68], [-42, -70])] }, // estrada → Curral
  { kind: "path", w: 1, p: L([-62, -78], [-74, -78], [-83, -76]) }, // Curral → volta do oeste
  { kind: "path", w: 1, p: L([62, -36], [74, -44], [86, -50], [92, -54]) }, // volta do leste → Ninho Alto
  { kind: "path", w: 1.2, p: [...L([90, 22], [97, 14], [104, 8]), [346, 22], [372, 23], [398, 24]] }, // volta do leste → leito seco → Baixada dos Corvos
  // ---- com o mapa grande
  { kind: "path", w: 1.05, p: [R(300), [44, 288], [80, 270], N.legua1, [120, 240], [132, 210], N.carvoaria, [96, 160], [60, 138]] }, // primeira légua e a carvoaria, até a forca
  { kind: "path", w: 1, p: [[228, 296], [262, 288], [296, 272], N.matadouro, [330, 226], [318, 186], [296, 158]] }, // pasto → matadouro → arcos
  { kind: "path", w: 1.05, p: [R(262), [-40, 246], N.trigo, [-104, 176], N.legiao, [-140, 116], [-176, 110]] }, // trigo bravo → cemitério da legião → caravana
  { kind: "path", w: 1, p: [[-200, 262], [-240, 268], [-284, 270], N.ursos, [-330, 226], [-324, 190]] }, // vala → barranca dos ursos → mina
  { kind: "path", w: 1, p: [[-272, -30], [-300, -4], N.cabras, [-346, 80], [-336, 128], [-322, 158]] }, // canil → penhasco das cabras → mina
  { kind: "path", w: 1.05, p: [R(6), [-24, -4], [-70, -14], N.lancas, [-160, -50], [-190, -96], N.ermida, [-186, -180], [-160, -202]] }, // campo das lanças → ermida → curral
  { kind: "path", w: 1.05, p: [R(-46), [24, -48], N.muda, [140, -70], [180, -96], N.tulha, [252, -92], N.polvora, [326, -110], [312, -150], [296, -170]] }, // posto de muda → tulha → paiol → ninho
  { kind: "path", w: 1.05, p: [R(-206), [48, -214], [84, -224], [112, -230]] }, // Légua Sete → acampamento da quadrilha
  { kind: "path", w: 1, p: [R(-300), [44, -316], N.alfandega, [130, -330], [190, -318], N.legua10, [286, -270], [300, -230]] }, // alfândega → légua dez → ninho
  { kind: "path", w: 1, p: [R(-296), [-40, -304], N.olheiros, [-170, -312], [-206, -302], [-236, -296]] }, // olheiros → forte de Varro
], EHALF, 47, estradaX);
export const { caminho, noCaminho } = tracado(VOLTAS, EHALF, EZ, { x: estradaX, w: 2.3 }, 1);

// ------------------------------------------------------------------ leito seco do ribeirão (corta de oeste a leste)
const leitoZ0 = (x: number) => 14 + Math.sin(x / 26) * 9 + Math.sin(x / 9) * 2.5;
const corre = (id: string, a: number, b: number): [number, number, number, number] => { const [dx, dz] = I.desl(id); return [a, b, dx, dz]; };
export const leitoZ = emenda(leitoZ0, [corre("aterro", -420, 48), corre("olaria", 168, 216), corre("leste", 366, 420)]);
export const LEITO_W = 4.4;
// 1 no meio do leito → 0 na beira; a estrada passa por cima, no aterro
export const leito = (x: number, lz: number) => Math.max(0, 1 - Math.abs(lz - leitoZ(x)) / (LEITO_W + Math.sin(x / 5) * 0.6));
const cruza = (est: (z: number) => number, lei: (x: number) => number, z: number) => {
  for (let i = 0; i < 60; i++) z = z * 0.5 + lei(est(z)) * 0.5;
  return { x: est(z), z, r: 7 };
};
export const ATERRO0 = cruza(estradaX0, leitoZ0, 14); // onde a estrada cruza o leito: medida antiga (desenho) e nova
export const ATERRO = cruza(estradaX, leitoZ, 60);

// ------------------------------------------------------------------ relevo próprio (a mesma conta em GLSL: terrain.ts)
// trechos planos: x, z local, raio plano, raio em que o relevo volta inteiro
const plano = ([x, z, a, b]: number[]): [number, number, number, number] => [...I.leva(x, z), a, b];
export const PLANOS: [number, number, number, number][] = [
  ...[[2, 96, 37, 52], [-84, -106, 16, 27], [44, -78, 12, 21], [-13, -31, 9, 18], [64, -4, 13, 21], [-44, -70, 12, 20], [10, 44, 9, 17]].map(plano),
  [N.legua7[0], N.legua7[1], 38, 54], [N.matadouro[0], N.matadouro[1], 11, 22], [N.legiao[0], N.legiao[1], 13, 24], [N.carvoaria[0], N.carvoaria[1], 10, 20], [N.polvora[0], N.polvora[1], 11, 22], [N.ermida[0], N.ermida[1], 9, 20],
  [N.tulha[0], N.tulha[1], 13, 24], [N.muda[0], N.muda[1], 13, 24], [N.alfandega[0], N.alfandega[1], 14, 26], [N.olheiros[0], N.olheiros[1], 9, 20],
];
const P = (x: number, lz: number, rx: number, rz: number, h: number, dir: number): Plateau => ({ x, z: lz + EZ, rx, rz, h, dx: Math.cos(dir), dz: Math.sin(dir) });
const Q = (x: number, lz: number, rx: number, rz: number, h: number, dir: number): Plateau => P(...I.leva(x, lz), rx, rz, h, dir);
export const BARRANCOS: Plateau[] = [
  Q(101, -65, 17, 14, 3.4, 2.5), // Ninho Alto
  Q(95, -77, 9, 5, 2.6, 1.9),
  Q(-40, 66, 12, 7, 2.8, 1.2),
  Q(28, 61, 10, 6.5, 2.7, 2.2),
  Q(32, -10, 11, 6, 2.8, 0.4),
  Q(-44, -22, 14, 10, 3.2, 0.7),
  Q(-47, -25, 6, 4.6, 2.4, 1.0),
  Q(28, -46, 9, 7, 2.8, 2.6),
  Q(-36, -101, 11, 7, 3.0, 1.3),
  Q(92, -108, 12, 8, 3.0, 2.0),
  P(-336, 26, 15, 10, 3.6, 0.6), P(-341, 22, 8, 5.4, 2.6, 0.8), // Penhasco das Cabras
  P(262, -316, 17, 12, 3.4, 2.3), P(-322, 250, 15, 9, 3.2, 1.2), P(150, 90, 14, 9, 3.0, 2.2), P(-60, 40, 13, 9, 2.8, 0.6), P(-20, -150, 14, 9, 3.0, 0.4), P(350, 60, 14, 10, 3.2, 2.6), P(180, -190, 15, 10, 3.0, 1.4), P(-300, -190, 16, 11, 3.4, 0.4),
];

// ------------------------------------------------------------------ lugares
export const POSTO = { x: 2, z: 357 + EZ }; // meio do acampamento da milícia
export const CHEGADA: [number, number] = [Math.round(estradaX(382)), 382 + EZ]; // vindo do Vale
export const LEGUA7_VOLTA: [number, number] = [14, -200 + EZ]; // e quem cai na metade de cima
export const POSTO_VOLTA: [number, number] = [4, 359 + EZ]; // onde se acorda depois de morrer aqui
export const SAIDA_VALE: [number, number] = [Math.round(roadX(-468)), -468]; // vindo da Estrada, no Vale
export const LESTE = 24; // z local por onde o leito seco sai pro leste, pra Baixada dos Corvos
export const CHEGADA_LESTE: [number, number] = [380, 24 + EZ]; // subindo da Baixada
export const CHEGADA_NORTE: [number, number] = [Math.round(estradaX(-380)), -380 + EZ]; // descendo do Morro dos Ogros
// medidas antigas: o desenho de cada um é feito lá e andado com a ilha (estrada-marcos.ts)
export const MARCOS = {
  forca: [4, 51] as P2,
  aqueduto: [[60, 34], [112, 58]] as [P2, P2],
  caravana: [-70, 34] as P2,
  olaria: [64, -4] as P2,
  canil: [-92, -22] as P2,
  pedagio: [-14, -30] as P2,
  ninho: [104, -65] as P2,
  curral: [-44, -70] as P2,
  acampamento: [44, -78] as P2,
  forte: [-84, -106] as P2,
  celeiro: [80, 98] as P2, // Celeiro Abandonado (celeiro.ts)
  mina: [-108, 52] as P2, // Mina do Corvo (mina.ts)
  fonte: [19, 31] as P2, // onde o aqueduto desaguava, na beira da estrada
  norte: [estradaX0(-124), -124] as P2, // desabamento, aberto no meio: a passagem pro Morro dos Ogros
};
// chão limpo em volta das construções (x, z local, raio): sem árvore nem pedra
export const LIMPO: [number, number, number][] = [
  ...([
    [2, 96, 38], [4, 51, 7], [-70, 34, 11], [64, -4, 15], [-92, -22, 13], [-14, -30, 12], [104, -65, 6], [-44, -70, 14], [44, -78, 15], [-84, -106, 20], [80, 98, 13], [-104, 55, 12], [19, 31, 4], [estradaX0(-124), -124, 9],
    [70, 38, 5], [80, 43, 5], [90, 48, 5], [100, 52, 5], [ATERRO0.x, ATERRO0.z, 8],
  ] as [number, number, number][]).map(([x, z, r]): [number, number, number] => [...I.leva(x, z), r]),
  ...Object.entries(NOVOS_E).map(([k, [x, z]]): [number, number, number] => [x, z, k === "legua7" ? 30 : 11]),
];

const terreiro0 = I.nasIlhas((x, lz) => {
  const c = (cx: number, cz: number, rx: number, rz = rx) => 1 - Math.hypot((x - cx) / rx, (lz - cz) / rz);
  return Math.max(0, c(2, 94, 28, 11) * 1.3, c(-16, 115, 11, 3) * 1.2, c(23, 113, 9, 3) * 1.2, c(-70, 34, 9) * 0.8, c(64, -4, 13) * 1.1, c(-92, -22, 11) * 1.1, c(-13, -30, 9), c(-44, -70, 11) * 1.2, c(44, -78, 12) * 1.2, c(-84, -108, 17, 15) * 1.2, c(6, 50, 6), c(80, 101, 5, 4), c(-105, 58, 8, 6) * 1.1, c(19, 31, 4));
});
const PISADO: [keyof typeof NOVOS_E, number, number, number][] = [["matadouro", 11, 8, 1.1], ["legiao", 10, 8, 0.7], ["carvoaria", 11, 9, 1.3], ["polvora", 11, 9, 1.1], ["ermida", 8, 7, 0.8], ["tulha", 12, 8, 1.1], ["muda", 12, 9, 1.1], ["alfandega", 13, 9, 1.2], ["olheiros", 9, 7, 1.1], ["lancas", 12, 9, 0.7]];
const terreiroEm = naGrade(EHALF + 34, 1, 1, (x, lz, g, o) => void (g[o] = terreiroCru(x, lz + EZ)));
export const terreiro = (x: number, z: number): number => terreiroEm(x, z - EZ, 0);
function terreiroCru(x: number, z: number): number {
  const lz = z - EZ; let k = terreiro0(x, lz);
  for (const [id, rx, rz, f] of PISADO) k = Math.max(k, (1 - Math.hypot((x - N[id][0]) / rx, (lz - N[id][1]) / rz)) * f);
  // Légua Sete: a frente das casas, ligada na estrada
  if (Math.abs(x - N.legua7[0]) < 34 && Math.abs(lz - N.legua7[1]) < 30) k = Math.max(k, 1.2 - Math.hypot((x - 16) / 22, (lz + 201) / 4.6), 1.2 - Math.hypot((x - 24) / 20, (lz + 225) / 3.4));
  return k;
}
// a estrada do império: laje quase inteira no Posto, aos pedaços pelo resto
export const lajes = (x: number, z: number) => {
  if (Math.abs(x - estradaX(z - EZ)) > 3) return 0;
  return z - EZ > 330 ? 0.85 : 0.4 + 0.3 * hashNoise(x * 3 + 9, z * 1.7);
};
const mata0 = I.campo((x, lz) => {
  const blob = (cx: number, cz: number, rx: number, rz: number) => smooth(1.15 - Math.hypot((x - cx) / rx, (lz - cz) / rz));
  const f = Math.max(
    blob(-104, 78, 34, 34), blob(-20, 66, 24, 12) * 0.7, blob(-112, 10, 22, 40), blob(-58, -46, 22, 14) * 0.85, blob(-110, -72, 20, 32), blob(-14, -108, 34, 20),
    blob(108, -20, 20, 26) * 0.7, blob(78, -112, 40, 20) * 0.7, blob(112, 104, 24, 26) * 0.8, blob(30, 118, 30, 12) * 0.6);
  return Math.max(f, smooth((hashNoise(x + 31, lz + EZ) - 0.84) * 5) * 0.6);
});
const mataEm = naGrade(EHALF + 34, 2, 1, (x, lz, g, o) => void (g[o] = Math.max(mata0(x, lz), smooth((hashNoise(x + 31, lz) - 0.86) * 5) * 0.6, mataFora("estrada", x, lz))));
export const mata = (x: number, z: number): number => mataEm(x, z - EZ, 0);
// árvore sozinha só onde alguma coisa explica: na beira do ribeirão (a raiz ainda acha água) e na estrada, em
// fila, plantada pra dar sombra a quem viaja. Fora disso, ou é mata ou é campo aberto.
export function arvoreSo(x: number, z: number): number {
  const lz = z - EZ, m = Math.abs(lz - leitoZ(x)) - LEITO_W, d = Math.abs(x - estradaX(lz));
  if (m > 0.6 && m < 4) return 0.16;
  return d > 4 && d < 5.6 && Math.round(lz) % 9 === 0 && lz < 326 ? 0.8 : 0;
}
// cada pedaço com a sua cara: oeste de outono, meio dourado e seco, terra batida onde a quadrilha mora
const bio = (f: (blob: (cx: number, cz: number, rx: number, rz: number) => number, x: number, z: number) => number) => I.campo((x, lz) => {
  const wob = (hashNoise(x * 2.3 + 40, (lz + EZ) * 2.3 - 20) - 0.5) * 0.35;
  return f((cx, cz, rx, rz) => smooth((1.25 + wob - Math.hypot((x - cx) / rx, (lz - cz) / rz)) / 0.5), x, lz);
});
const waste0 = bio((b) => Math.max(b(-70, 34, 15, 12), b(64, -4, 20, 15), b(44, -78, 20, 16), b(-84, -106, 26, 22), b(-92, -22, 15, 14) * 0.8, b(104, -66, 18, 16) * 0.7, b(-62, 88, 14, 11) * 0.6));
const autumn0 = bio((b) => Math.max(b(-100, 74, 46, 40), b(-110, 0, 34, 46), b(-60, -48, 32, 22), b(-20, -110, 44, 26) * 0.9)), dark0 = bio((b) => b(90, -112, 50, 22) * 0.8);
const biomaEm = naGrade(EHALF + 34, 4, 4, (x, lz, g, o) => {
  const wob = (hashNoise(x * 2.3 + 40, lz * 2.3 - 20) - 0.5) * 0.35, b = (id: keyof typeof NOVOS_E, r: number) => smooth((1.25 + wob - Math.hypot(x - N[id][0], lz - N[id][1]) / r) / 0.5);
  g[o] = autumn0(x, lz), g[o + 1] = dark0(x, lz), g[o + 2] = Math.max(0.2, 0.78 + wob - g[o] * 0.5);
  g[o + 3] = Math.max(waste0(x, lz), b("carvoaria", 17), b("polvora", 17) * 0.9, b("matadouro", 14) * 0.7, b("alfandega", 16) * 0.6, b("lancas", 15) * 0.6);
});
export const bioma = (x: number, z: number): Biome => { const lz = z - EZ; return { autumn: biomaEm(x, lz, 0), dark: biomaEm(x, lz, 1), dry: biomaEm(x, lz, 2), lush: 0, waste: biomaEm(x, lz, 3) }; };
// flores: papoula no trigo selvagem do meio, lavanda na encosta de leste
export function flores(x: number, z: number): { d: number; kind: number } {
  const lz = z - EZ, n = hashNoise(x * 3.1 + 11, z * 3.1 - 47) * 0.6 + hashNoise(x * 7.7 - 5, z * 7.7 + 31) * 0.4;
  const near = (cx: number, cz: number, r: number) => smooth((r - Math.hypot(x - cx, lz - cz)) / (r * 0.5));
  const lav = Math.max(near(276, 210, 60), near(60, -24, 44), near(-250, 200, 40)), pop = Math.max(near(-90, 190, 60), near(84, -290, 50), near(130, 300, 48), near(-60, -260, 40));
  return { d: smooth((n - 0.68 + Math.max(lav, pop) * 0.24) * 4) * (0.2 + Math.max(lav, pop) * 0.6), kind: lav >= pop && lav > 0.1 ? 2 : pop > 0.1 ? 1 : 0 };
}

export const LUGARES: Area[] = [...(
  [
    ["Posto da Estrada", 2, 97, 34], ["Vala dos Ossos", -62, 88, 19], ["Pasto Abandonado", 58, 94, 19], ["Celeiro Abandonado", 80, 98, 11], ["Encruzilhada da Forca", 10, 45, 17], ["Arcos Partidos", 86, 46, 22],
    ["Caravana Queimada", -70, 34, 18], ["Mina do Corvo", -108, 54, 11], ["Aterro do Ribeirão Seco", ATERRO0.x, ATERRO0.z, 11], ["Olaria Velha", 64, -4, 19], ["Canil", -92, -22, 18], ["Pedágio", -13, -31, 18],
    ["Ninho Alto", 101, -64, 19], ["Curral dos Roubados", -44, -70, 17], ["Acampamento da Quadrilha", 44, -78, 19], ["Forte de Varro", -84, -106, 23], ["Desabamento", estradaX0(-124), -122, 12],
  ] as [string, number, number, number][]
).map(([name, x, z, r]) => ({ name, x: I.leva(x, z)[0], z: I.leva(x, z)[1] + EZ, r })),
  ...([
    ["Légua Sete", "legua7", 32], ["Primeira Légua", "legua1", 20], ["Trigo Bravo", "trigo", 20], ["Barranca dos Ursos", "ursos", 20], ["Matadouro", "matadouro", 19], ["Cemitério da Legião", "legiao", 19], ["Carvoaria", "carvoaria", 19],
    ["Paiol da Pedra Preta", "polvora", 19], ["Penhasco das Cabras", "cabras", 19], ["Campo das Lanças", "lancas", 20], ["Ermida dos Corvos", "ermida", 18], ["Tulha do Império", "tulha", 19], ["Posto de Muda", "muda", 19], ["Légua Dez", "legua10", 20],
    ["Alfândega", "alfandega", 20], ["Toca dos Olheiros", "olheiros", 19],
  ] as [string, keyof typeof NOVOS_E, number][]).map(([name, id, r]) => ({ name, x: N[id][0], z: N[id][1] + EZ, r })),
];
export function lugarAt(x: number, z: number): string {
  let best = "Estrada Velha", bd = 1;
  for (const a of LUGARES) {
    const d = Math.hypot(x - a.x, z - a.z) / a.r;
    if (d < bd) (bd = d), (best = a.name);
  }
  return best;
}

// ------------------------------------------------------------------ spots: 12 lugares fixos de caça, do mais fraco ao mais forte
const S = (id: string, name: string, lider: string, renda: Renda, modo: Modo, dica: string): Spot => ({ id, name, lider, renda, modo, dica });
const Z = (x: number, lz: number, radius: number, groups: number, levels: P2, respawn: number, spot: Spot, ...mix: [string, number][]): SpawnZone => ({ monster: mix[0][0], x, z: lz + EZ, radius, groups, groupSize: [1, 1], respawn, levels, mix, spot });
const V = (x: number, lz: number, ...q: Parameters<typeof Z> extends [number, number, ...infer U] ? U : never): SpawnZone => Z(...(I.leva(x, lz).map(Math.round) as P2), ...q); // lugar antigo
export const ESTRADA_ZONES: SpawnZone[] = [
  V(-62, 88, 14, 6, [12, 13], 26, S("vala", "Vala dos Ossos", "Rói-Osso", "xp", "cuidado", "Cães de três em três. Golpe em área rende muito aqui."), ["cao-selvagem", 3]),
  V(54, 94, 14, 7, [12, 14], 24, S("pasto-velho", "Pasto Abandonado", "Coice-Certo", "ouro", "sozinho", "Mulas uma a uma, com o alforje ainda cheio."), ["mula", 1]),
  V(86, 47, 15, 6, [13, 15], 26, S("arcos", "Arcos Partidos", "Asa Rasgada", "essencia", "sozinho", "Gaviões aos pares. Saia da linha do mergulho."), ["gaviao-estrada", 2]),
  V(10, 43, 14, 6, [14, 15], 28, S("forca", "Encruzilhada da Forca", "Cordel", "pedra", "cuidado", "Bandidos aos pares, no caminho de tudo."), ["bandido", 2]),
  V(-70, 34, 14, 6, [14, 16], 30, S("caravana", "Caravana Queimada", "Brasão Queimado", "ouro", "grupo", "Dois na faca e um na besta. Derrube o besteiro primeiro."), ["bandido", 2], ["besteiro-bandido", 1]),
  V(64, -4, 14, 6, [15, 17], 28, S("olaria", "Olaria Velha", "Mão de Barro", "essencia", "cuidado", "Batedores aos pares: jogam areia nos olhos."), ["batedor-bandido", 2]),
  V(-92, -22, 13, 6, [16, 17], 30, S("canil", "Canil", "Corrente Solta", "xp", "grupo", "Quatro cães e quem solta eles. Muita experiência pra quem aguenta."), ["cao-selvagem", 4], ["batedor-bandido", 1]),
  V(-13, -31, 14, 6, [16, 18], 30, S("pedagio", "Pedágio", "Cobrador", "equip", "grupo", "A cancela da quadrilha. Eles tomam o que você quer vestir."), ["bandido", 2], ["besteiro-bandido", 1]),
  V(101, -64, 12, 6, [17, 18], 28, S("ninho", "Ninho Alto", "Rainha do Penhasco", "essencia", "cuidado", "Gaviões de três em três, em cima do barranco."), ["gaviao-estrada", 3]),
  V(-44, -70, 13, 6, [17, 19], 28, S("curral", "Curral dos Roubados", "Três Coices", "pedra", "cuidado", "Mulas aos pares: não fique de costas pra cerca."), ["mula", 2]),
  V(44, -78, 14, 7, [17, 19], 32, S("quadrilha", "Acampamento da Quadrilha", "Segundo de Varro", "equip", "grupo", "Bando completo. O melhor lugar da Estrada pra equipamento."), ["bandido", 2], ["besteiro-bandido", 1], ["batedor-bandido", 1]),
  V(-84, -98, 13, 6, [18, 20], 32, S("forte", "Portas do Forte", "Guarda-Chaves", "ouro", "grupo", "A guarda de Varro. O dono da casa está lá dentro."), ["bandido", 3], ["besteiro-bandido", 2]),
  // ---- com o mapa grande: do sul pro norte
  Z(...N.legua1, 18, 7, [12, 13], 26, S("legua1", "Primeira Légua", "Dente de Marco", "xp", "cuidado", "Lobos que seguiram a estrada pra fora do Vale. Vêm de três em três."), ["lobo", 3]),
  Z(...N.trigo, 18, 8, [12, 14], 28, S("trigo", "Trigo Bravo", "Fuça de Palha", "ouro", "sozinho", "Javalis no trigo que ninguém colhe. De dois em dois, e a arrancada tonteia."), ["javali", 2]),
  Z(...N.ursos, 17, 7, [13, 15], 40, S("ursos", "Barranca dos Ursos", "Costas de Pedra", "equip", "cuidado", "Um urso por vez, com o barranco nas costas."), ["urso", 1]),
  Z(...N.matadouro, 15, 7, [13, 15], 28, S("matadouro", "Matadouro", "Cão do Açougueiro", "essencia", "cuidado", "Os cães nunca foram embora. Quatro de cada vez, e todos com fome."), ["cao-selvagem", 4]),
  Z(...N.legiao, 16, 7, [14, 16], 32, S("legiao", "Cemitério da Legião", "Centurião", "equip", "cuidado", "Soldados do império, aos pares e em formação. Lentos: bata e saia."), ["esqueleto", 2]),
  Z(...N.carvoaria, 15, 6, [14, 16], 30, S("carvoaria", "Carvoaria", "Mão de Fuligem", "pedra", "grupo", "Um joga barril, dois seguram você no lugar. Derrube o do barril."), ["bandido", 2], ["barrileiro", 1]),
  Z(...N.cabras, 15, 7, [16, 17], 26, S("cabras-e", "Penhasco das Cabras", "Barba Branca", "ouro", "sozinho", "Bodes um a um, na beira do penhasco. Eles empurram."), ["bode", 1]),
  Z(...N.lancas, 17, 7, [15, 17], 32, S("lancas", "Campo das Lanças", "Porta-Estandarte", "xp", "grupo", "Três soldados de cada vez, no lugar em que caíram."), ["esqueleto", 3]),
  Z(...N.muda, 15, 6, [16, 17], 30, S("muda", "Posto de Muda", "Estribeiro", "ouro", "cuidado", "Batedores na estrebaria do império, com mula roubada."), ["batedor-bandido", 1], ["mula", 1]),
  Z(...N.polvora, 15, 6, [16, 18], 32, S("polvora", "Paiol da Pedra Preta", "Mecha Curta", "pedra", "grupo", "Dois barris no ar ao mesmo tempo. Não pare de andar."), ["barrileiro", 2], ["besteiro-bandido", 1]),
  Z(...N.ermida, 15, 7, [16, 18], 28, S("ermida", "Ermida dos Corvos", "O Sacristão", "essencia", "cuidado", "Revoada de três. Quando escurecer a vista, ande."), ["corvo-mina", 3]),
  Z(...N.tulha, 15, 7, [17, 18], 28, S("tulha", "Tulha do Império", "Barriga de Trigo", "pocao", "cuidado", "Ratazanas aos bandos no trigo podre. Golpe em área rende muito."), ["ratazana-silo", 3], ["ratazana-inchada", 1]),
  Z(...N.olheiros, 15, 6, [18, 19], 32, S("olheiros", "Toca dos Olheiros", "Vista Longa", "essencia", "grupo", "De onde Varro vê a estrada inteira. Dois jogam areia, um atira."), ["batedor-bandido", 2], ["besteiro-bandido", 1]),
  Z(...N.legua10, 16, 7, [18, 20], 30, S("legua10", "Légua Dez", "Sombra da Légua", "xp", "cuidado", "Gaviões aos pares, no marco mais alto da estrada."), ["gaviao-estrada", 2]),
  Z(...N.alfandega, 16, 6, [18, 20], 34, S("alfandega", "Alfândega", "Despachante", "equip", "grupo", "O último pedágio antes do Morro: dois na faca, um na besta, um no barril."), ["bandido", 2], ["besteiro-bandido", 1], ["barrileiro", 1]),
  // o chefe e os dois raros
  { monster: "varro", x: -252, z: -325 + EZ, radius: 1, groups: 1, groupSize: [1, 1], respawn: 900, levels: [20, 20] },
  { monster: "ze-tres-dedos", x: -24, z: -150 + EZ, radius: 10, groups: 1, groupSize: [1, 1], respawn: 4200, levels: [19, 19] },
  { monster: "mula-sem-dono", x: 182, z: 312 + EZ, radius: 8, groups: 1, groupSize: [1, 1], respawn: 4800, levels: [19, 19] },
];

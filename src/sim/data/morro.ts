// Morro dos Ogros (níveis 16–26): 780 × 780 m ao norte da Estrada Velha. Nas contas daqui, `lz` = z local (sul = +390, por onde se
// chega; norte = −390). Os lugares do mapa pequeno são ilhas (ilhas.ts), em MEDIDAS ANTIGAS; os que vieram com o grande estão em NOVOS_M.
//
//   O império trouxe os ogros acorrentados das serras pra cortar a pedra da estrada, e pôs um deles, o Capataz, pra
//   chicotear os outros. O império caiu. Um a um os ogros quebraram os grilhões, menos ele. Só que ninguém mandou parar,
//   e nenhum deles sabia fazer outra coisa. Continuam cortando, arrastando e assentando pedra, no toque do tambor.
//   Sem saber pra onde ir, a estrada nova vira pro oeste, sobe um barranco e acaba no ar.
//   O desabamento que fechava o caminho do sul sumiu numa noite: não quiseram abrir a passagem, quiseram a pedra.
//   Os canteiros de Tresvias, que compravam pedra daqui no tempo dos avós, voltaram e montaram pouso na subida.
//
// Do sul pro norte: o pouso e os bichos do pé do morro; a estrada nova, a cozinha e as fundas no meio; em cima, a
// pedreira, o casario, os tambores e, no fim da estrada, o Capataz.
import { MEIO, faixaDe } from "./faixas";
import { mataFora } from "./contornos";
import { naGrade } from "./grade";
import { ILHAS, emenda } from "./ilhas";
import type { Modo, Renda, SpawnZone, Spot } from "./spots";
import { amarra, tracado, type P2, type Volta } from "./tracado";
import type { Area, Biome, Plateau } from "./vale";

export const MZ = MEIO.morro;
export const MHALF = 390;
const I = ILHAS.morro;
export const naMorro = (z: number) => faixaDe(z) === 2;

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};
function ruido(x: number, z: number) {
  const s = Math.sin(x * 0.097 + z * 0.083 + 1.7) * Math.cos(x * 0.057 - z * 0.089) + Math.sin(x * 0.037 + z * 0.041 + 0.6) * 0.6;
  return s * 0.5 + 0.5;
}

// ------------------------------------------------------------------ caminhos
export const morroX0 = (lz: number) => Math.sin(lz / 41 + 0.9) * 14 + Math.sin(lz / 16) * 3; // nas medidas antigas
const anda = (id: string, a: number, b: number): [number, number, number, number] => { const [dx, dz] = I.desl(id); return [a, b, dz, dx]; };
export const morroX = emenda(morroX0, [anda("cima", -420, -246), anda("grilhoes", -104, -80), [10, 40, 16, 0], anda("pouso", 314, 420)]);
const FIM0 = -100; // a estrada morre aos pés do Capataz
export const FIM = FIM0 + I.desl("cima")[1];
const R = (lz: number): P2 => [morroX(lz), lz], L = (...l: P2[]): P2[] => l.map(([x, z]) => I.leva(x, z)), R0 = (lz: number): P2 => [morroX0(lz), lz];
// os lugares que vieram com o mapa grande
export const NOVOS_M = {
  urze: [104, 232], ninhal: [312, 290], funda: [-318, 246], trenos: [66, 122], brita: [-96, 134], lavadouro: [262, 84], ponteiros: [-44, -168], guindaste: [-318, -84],
  penedo: [322, -106], tocaia: [62, -204], grade: [-184, -246], salao: [146, -306], fenda: [-292, -322], forasteiros: [312, -334], encosta: [-58, -34],
} satisfies Record<string, P2>;
const N = NOVOS_M;
export const NOVA: P2[] = [R(24), [-20, 18], [-60, 13], ...L([-32, 3], [-44, 3], [-70, 4], [-88, 4], [-99, 4])]; // a estrada que não leva a nada
export const VOLTAS: Volta[] = amarra([
  { kind: "road", w: 2, p: NOVA },
  { kind: "lane", w: 1.35, p: [R(176), [-48, 172], [-126, 160], ...L([-62, 46], [-76, 34]), [-224, 60], ...L([-76, 6])] }, // volta do oeste, até a estrada nova
  { kind: "lane", w: 1.35, p: [...L([-60, 3], [-56, -14]), [-160, -76], ...L([-54, -30], [-62, -42], [-80, -52]), [-262, -190], ...L([-94, -64])] }, // estrada nova → pedreira de baixo → monte
  { kind: "lane", w: 1.35, p: [...L([-94, -64]), [-270, -240], [-226, -256], N.grade, [-130, -272], ...L([-38, -88], R0(-86))] }, // monte → pedreira de cima
  { kind: "lane", w: 1.35, p: [R(176), ...L([34, 56], [50, 48], [68, 42], [82, 30]), [262, 84], ...L([86, 14]), [252, 24], ...L([64, -6], [46, -4], [28, -5]), R(-14)] }, // volta do leste, pela cozinha
  { kind: "lane", w: 1.35, p: L([62, -7], [60, -24], [52, -38], [54, -50], [68, -60], [80, -72]) }, // cozinha → casario → tambores
  { kind: "lane", w: 1.35, p: [...L([80, -72]), [226, -262], [186, -286], N.salao, [92, -300], [40, -290], ...L([14, -86], R0(-84))] }, // tambores → pedreira de cima
  { kind: "path", w: 1, p: L(R0(92), [-18, 92], [-36, 90], [-52, 91]) }, // pouso → Subida das Cabras
  { kind: "path", w: 1, p: L(R0(92), [22, 92], [42, 93], [58, 92]) }, // pouso → Toca dos Texugos
  { kind: "path", w: 1, p: [[262, 92], [282, 130], ...L([92, 42], [98, 52], [102, 58])] }, // volta do leste → Fortim
  { kind: "path", w: 1, p: L([98, 52], [99, 62], [101, 71], [105, 73]) }, // portão entupido → torre caída (a entrada)
  // ---- com o mapa grande
  { kind: "path", w: 1.05, p: [R(262), [40, 252], [76, 238], N.urze, [140, 220], [166, 188], [180, 156]] }, // urze → pomar
  { kind: "path", w: 1, p: [[200, 280], [242, 292], [280, 298], N.ninhal, [330, 256], [326, 218]] }, // texugos → ninhal → Fortim
  { kind: "path", w: 1, p: [[-190, 276], [-236, 268], [-284, 256], N.funda, [-326, 206], [-296, 172], [-262, 150]] }, // cabras → toca funda → encosta
  { kind: "path", w: 1.05, p: [R(128), [36, 122], N.trenos, [96, 106], [130, 92], [120, 70], [98, 66]] }, // pátio dos trenós → casa do Intendente
  { kind: "path", w: 1, p: [[-60, 172], [-84, 158], N.brita, [-104, 100], [-110, 60], [-104, 16]] }, // monte de brita → estrada nova
  { kind: "path", w: 1.05, p: [[-60, 13], [-58, -8], N.encosta, [-54, -66], [-48, -110], N.ponteiros, [-20, -196], R(-214)] }, // Meia Encosta → ponteiros
  { kind: "path", w: 1.05, p: [N.encosta, [-30, -40], R(-46)] },
  { kind: "path", w: 1, p: [[-296, -196], [-316, -150], N.guindaste, [-306, -44], [-272, -8], [-238, 6]] }, // monte → curva do guindaste → fim da estrada nova
  { kind: "path", w: 1, p: [[306, -20], [320, -56], N.penedo, [318, -160], [300, -206]] }, // fundas → penedo → tambores
  { kind: "path", w: 1, p: [R(-186), [30, -196], N.tocaia, [96, -190], [126, -172]] }, // esconderijo de cima → casario
  { kind: "path", w: 1, p: [[-300, -232], [-310, -276], N.fenda] }, // monte → fenda
  { kind: "path", w: 1, p: [[292, -258], [306, -292], N.forasteiros] }, // tambores → posto dos forasteiros
], MHALF, 47, morroX);
export const { caminho, noCaminho } = tracado(VOLTAS, MHALF, MZ, { x: morroX, w: 2.3, fim: FIM }, 1);

// ------------------------------------------------------------------ relevo próprio (a mesma conta em GLSL: terrain.ts)
export const PLANOS_M: [number, number, number, number][] = [
  ...[[0, 95, 37, 52], [62, 44, 13, 21], [48, -2, 12, 20], [48, -52, 14, 23], [90, -78, 13, 22], [-52, -40, 12, 20], [-12, -86, 13, 21], [106, 62, 10, 18], [30, 22, 6, 12]].map(([x, z, a, b]): [number, number, number, number] => [...I.leva(x, z), a, b]),
  [N.encosta[0], N.encosta[1], 30, 48], [N.trenos[0], N.trenos[1], 11, 22], [N.lavadouro[0], N.lavadouro[1], 10, 20], [N.ponteiros[0], N.ponteiros[1], 11, 22], [N.guindaste[0], N.guindaste[1], 9, 18], [N.tocaia[0], N.tocaia[1], 10, 20],
  [N.grade[0], N.grade[1], 10, 20], [N.salao[0], N.salao[1], 14, 26], [N.forasteiros[0], N.forasteiros[1], 12, 22],
];
const P = (x: number, lz: number, rx: number, rz: number, h: number, dir: number): Plateau => ({ x, z: lz + MZ, rx, rz, h, dx: Math.cos(dir), dz: Math.sin(dir) });
const Q = (x: number, lz: number, rx: number, rz: number, h: number, dir: number): Plateau => P(...I.leva(x, lz), rx, rz, h, dir);
export const BARRANCOS_M: Plateau[] = [
  Q(-68, 99, 12, 8.5, 3.0, 0.1), Q(-73, 102, 6.5, 5, 2.6, 0.3), Q(-44, 77, 8, 5, 2.4, 1.9), // Subida das Cabras: três degraus de pedra
  Q(-97, 48, 12, 15, 3.6, 0.2), // Encosta Solta: as pedras vêm daqui
  Q(-101, 4, 11, 9, 3.4, 0), // onde a estrada nova sobe e acaba
  Q(102, 2, 15, 13, 3.6, 3.1), // Posto das Fundas
  Q(-76, -30, 9, 7, 3.0, 0.2), Q(-46, -61, 14, 7, 3.4, 1.5), Q(-42, -65, 8, 4.4, 2.8, 1.3), // Pedreira de Baixo: os degraus de onde a pedra saiu
  Q(66, -36, 8, 5.5, 2.6, 2.6), // atrás do casario
  Q(106, -94, 13, 8, 3.2, 2.3), // Tambores
  Q(-44, -106, 13, 8.5, 3.6, 0.6), Q(-49, -110, 7, 5, 2.8, 0.8), Q(18, -106, 13, 8.5, 3.6, 2.6), Q(23, -110, 7, 5, 2.8, 2.4), // Pedreira de Cima
  Q(-14, -118, 12, 8, 2.4, 1.57), // o alto do Capataz
  P(322, -118, 15, 11, 3.8, 1.6), P(328, -122, 8, 6, 2.8, 1.4), // Penedo dos Corvos
  P(-346, 238, 11, 9, 3.2, 0.4), P(-122, 150, 13, 9, 3.4, 5.0), P(338, 312, 14, 10, 3.4, 2.6), P(-300, -338, 17, 9, 3.6, 1.5), P(-330, -96, 13, 9, 3.4, 0.4),
  P(10, 214, 12, 8, 2.8, 2.4), P(-130, 214, 14, 9, 3.0, 0.8), P(210, -60, 15, 10, 3.2, 2.0), P(120, 30, 12, 8, 2.8, 0.6), P(-100, -210, 14, 9, 3.2, 1.0), P(-230, -60, 14, 9, 3.0, 0.4), P(230, -170, 13, 9, 3.2, 1.8), P(100, 296, 13, 8, 2.8, 2.0),
];

// ------------------------------------------------------------------ lugares
export const POUSO = { x: 4, z: 357 + MZ };
export const CHEGADA_M: [number, number] = [Math.round(morroX(381)), 381 + MZ]; // vindo da Estrada Velha
export const ENCOSTA_VOLTA: [number, number] = [-56, -24 + MZ]; // e quem cai na metade de cima
export const POUSO_VOLTA: [number, number] = [5, 361 + MZ]; // onde se acorda depois de morrer aqui
// medidas antigas (o desenho anda com a ilha: morro-marcos.ts)
export const MARCOS_M = {
  pouso: [4, 97] as P2,
  cabras: [-56, 92] as P2,
  texugos: [62, 92] as P2,
  pomar: [62, 44] as P2,
  encosta: [-78, 46] as P2,
  nova: [-62, 4] as P2,
  cozinha: [48, -2] as P2,
  fundas: [102, 2] as P2,
  baixo: [-52, -40] as P2,
  casario: [48, -52] as P2,
  monte: [-102, -72] as P2,
  tambores: [90, -78] as P2,
  cima: [-12, -84] as P2,
  trono: [-14, -117] as P2,
  intendente: [31, 22] as P2, // a casa de quem contava os blocos
  grilhoes: [15, -25] as P2,
  fortim: [106, 62] as P2, // a masmorra está em data/fortim.ts
};
export const LIMPO_M: [number, number, number][] = [...([[0, 95, 38], [-56, 92, 8], [62, 92, 8], [62, 44, 19], [48, -2, 13], [102, 2, 10], [-52, -40, 14], [48, -52, 16], [-102, -72, 9], [90, -78, 15], [-12, -86, 16], [-14, -117, 11], [31, 22, 8], [15, -25, 5], [106, 62, 12], [-99, 4, 8], [morroX0(124), 124, 8]] as [number, number, number][]).map(([x, z, q]): [number, number, number] => [...I.leva(x, z), q]),
  ...Object.entries(NOVOS_M).map(([k, [x, z]]): [number, number, number] => [x, z, k === "encosta" ? 30 : k === "salao" ? 14 : 11])];
// pomar plantado em fileira pelos canteiros antigos: `null` é cova vazia (o filhote arrancou o pé)
export const POMAR0 = I.leva(50, 34); // o primeiro pé
export const POMAR: P2[] = Array.from({ length: 35 }, (_, i): P2 => [POMAR0[0] + (i % 7) * 4, POMAR0[1] + Math.floor(i / 7) * 5]).filter(([x, z], i) => ![3, 9, 17, 18, 24, 31].includes(i) && !noCaminho(x, z + MZ, 1.6));

const terreiro0 = I.nasIlhas((x, lz) => {
  const c = (cx: number, cz: number, rx: number, rz = rx) => 1 - Math.hypot((x - cx) / rx, (lz - cz) / rz);
  return Math.max(0, c(1, 94, 28, 11) * 1.3, c(-17, 113, 9, 3) * 1.2, c(14, 113, 10, 3) * 1.2, c(48, -2, 12, 10) * 1.2, c(48, -52, 14, 12) * 1.2, c(90, -78, 13, 12) * 1.3, c(-52, -42, 15, 12) * 1.2, c(-12, -86, 19, 12) * 1.3, c(-14, -112, 11, 8) * 1.1, c(31, 22, 7, 6), c(104, 60, 9, 8), c(102, 2, 9, 8) * 0.9, c(-101, 4, 7) * 0.9);
});
const PISADO: [keyof typeof NOVOS_M, number, number, number][] = [["trenos", 13, 9, 1.2], ["brita", 9, 7, 1.0], ["lavadouro", 11, 8, 1.0], ["ponteiros", 12, 9, 1.2], ["guindaste", 11, 8, 1.1], ["tocaia", 11, 8, 1.2], ["grade", 11, 8, 1.2], ["salao", 15, 11, 1.3], ["forasteiros", 12, 9, 1.0], ["fenda", 9, 7, 0.8]];
const terreiroEm = naGrade(MHALF + 34, 1, 1, (x, lz, g, o) => void (g[o] = terreiroCru(x, lz + MZ)));
export const terreiro = (x: number, z: number): number => terreiroEm(x, z - MZ, 0);
function terreiroCru(x: number, z: number): number {
  const lz = z - MZ; let k = terreiro0(x, lz);
  for (const [id, rx, rz, f] of PISADO) k = Math.max(k, (1 - Math.hypot((x - N[id][0]) / rx, (lz - N[id][1]) / rz)) * f);
  if (Math.abs(x + 58) < 34 && Math.abs(lz + 34) < 30) k = Math.max(k, 1.2 - Math.hypot((x + 58) / 24, (lz + 27) / 4.4), 1.2 - Math.hypot((x + 66) / 12, (lz + 45) / 3.2)); // Meia Encosta
  return k;
}
// laje: velha e aos pedaços na subida; do meio pra cima, assentada de novo pelos ogros, justa e sem falha
export function lajes(x: number, z: number): number {
  const r = caminho(x, z), lz = z - MZ;
  if (r.kind !== "road" || r.d > r.w + 0.4) return 0;
  return lz > 180 ? 0.3 + 0.3 * ruido(x * 3 + 9, z * 1.7) : 0.95;
}
const mata0 = I.campo((x, lz) => {
  const blob = (cx: number, cz: number, rx: number, rz: number) => smooth(1.15 - Math.hypot((x - cx) / rx, (lz - cz) / rz));
  const f = Math.max(blob(96, 100, 34, 26), blob(-104, 104, 26, 24), blob(-28, 72, 18, 9) * 0.8, blob(28, 74, 16, 9) * 0.7, blob(-30, 28, 24, 12) * 0.85, blob(112, 26, 16, 14) * 0.7, blob(-112, 22, 18, 12) * 0.8, blob(-24, -32, 14, 16) * 0.8, blob(26, -34, 11, 12) * 0.7, blob(112, -40, 20, 22), blob(-110, -34, 18, 18), blob(-86, -110, 28, 18), blob(58, -112, 26, 16));
  return Math.max(f, smooth((ruido(x + 31, lz + MZ) - 0.86) * 5) * 0.5);
});
const mataEm = naGrade(MHALF + 34, 2, 1, (x, lz, g, o) => void (g[o] = Math.max(mata0(x, lz), smooth((ruido(x + 31, lz) - 0.84) * 5) * 0.6, mataFora("morro", x, lz))));
export const mata = (x: number, z: number): number => mataEm(x, z - MZ, 0);
// pinheiro solto só na crista dos barrancos, onde a raiz segura a pedra e ninguém conseguiu cortar
export function arvoreSo(x: number, z: number): number {
  for (const p of BARRANCOS_M) if (Math.abs(Math.hypot((x - p.x) / p.rx, (z - p.z) / p.rz) - 0.72) < 0.1) return 0.05;
  return 0;
}
const waste0 = I.campo((x, lz) => {
  const wob = (ruido(x * 2.3 + 40, (lz + MZ) * 2.3 - 20) - 0.5) * 0.35, blob = (cx: number, cz: number, rx: number, rz: number) => smooth((1.25 + wob - Math.hypot((x - cx) / rx, (lz - cz) / rz)) / 0.5);
  return Math.max(blob(-52, -46, 26, 20), blob(-12, -92, 32, 24), blob(-14, -118, 26, 14), blob(-102, -72, 20, 18), blob(-90, 46, 16, 18) * 0.75, blob(90, -80, 18, 16) * 0.7, blob(48, -2, 15, 12) * 0.6, blob(-101, 4, 13, 11) * 0.8);
});
const biomaEm = naGrade(MHALF + 34, 4, 4, (x, lz, g, o) => {
  const wob = (ruido(x * 2.3 + 40, lz * 2.3 - 20) - 0.5) * 0.35, b = (id: keyof typeof NOVOS_M, r: number) => smooth((1.25 + wob - Math.hypot(x - N[id][0], lz - N[id][1]) / r) / 0.5);
  g[o] = Math.max(0.15, smooth((ruido(x * 0.7, lz * 0.7 + 90) - 0.35) * 2) * 0.6);
  g[o + 3] = Math.max(waste0(x, lz), b("brita", 18), b("trenos", 16) * 0.7, b("ponteiros", 17) * 0.8, b("guindaste", 16) * 0.8, b("salao", 20) * 0.8, b("penedo", 14) * 0.6, b("fenda", 16));
  g[o + 1] = Math.max(0.1, 0.36 + wob - g[o + 3] * 0.2), g[o + 2] = Math.max(smooth((1.25 - Math.hypot((x - 4) / 34, (lz - 357) / 26)) / 0.5) * 0.35, b("encosta", 26) * 0.5, b("lavadouro", 16) * 0.4);
});
// morro de verdade: capim cinza-esverdeado com urze, pinheiro nas dobras, pó de pedra onde se corta
export const bioma = (x: number, z: number): Biome => { const lz = z - MZ; return { autumn: 0, dark: biomaEm(x, lz, 0), dry: biomaEm(x, lz, 1), lush: biomaEm(x, lz, 2), waste: biomaEm(x, lz, 3) }; };
// urze roxa nas encostas abertas; margarida no pouso e no pomar
export function flores(x: number, z: number): { d: number; kind: number } {
  const lz = z - MZ, n = ruido(x * 3.1 + 11, z * 3.1 - 47) * 0.6 + ruido(x * 7.7 - 5, z * 7.7 + 31) * 0.4;
  const near = (cx: number, cz: number, r: number) => smooth((r - Math.hypot(x - cx, lz - cz)) / (r * 0.5));
  const urze = Math.max(near(-171, 273, 60), near(104, 232, 56), near(-90, -30, 60), near(222, 42, 60), near(60, -150, 46), near(-250, -30, 50), near(280, -150, 50), near(-20, 100, 40)), mar = Math.max(near(186, 132, 24), near(4, 357, 28), near(-58, -34, 26));
  return { d: smooth((n - 0.6 + Math.max(urze, mar) * 0.3) * 4) * (0.15 + Math.max(urze, mar) * 0.75), kind: mar > urze ? 0 : 2 };
}

export const LUGARES_M: Area[] = [...(
  [
    ["Pouso dos Canteiros", 0, 96, 34], ["Subida das Cabras", -58, 92, 19], ["Toca dos Texugos", 62, 92, 18], ["Pomar Velho", 62, 44, 19], ["Encosta Solta", -80, 46, 19], ["Estrada Nova", -62, 4, 20], ["Fim da Estrada", -101, 4, 11],
    ["Cozinha do Morro", 48, -2, 17], ["Posto das Fundas", 100, 2, 17], ["Pedreira de Baixo", -52, -42, 20], ["Casario dos Ogros", 48, -52, 19], ["Monte dos Blocos", -102, -72, 18], ["Terreiro dos Tambores", 90, -78, 19],
    ["Pedreira de Cima", -12, -86, 20], ["Alto do Capataz", -14, -116, 13], ["Casa do Intendente", 31, 22, 9], ["Grilhões", 15, -25, 7], ["Fortim Abandonado", 106, 62, 13],
  ] as [string, number, number, number][]
).map(([name, x, z, r]) => ({ name, x: I.leva(x, z)[0], z: I.leva(x, z)[1] + MZ, r })),
  ...([
    ["Meia Encosta", "encosta", 32], ["Campo de Urze", "urze", 20], ["Ninhal da Serra", "ninhal", 19], ["Toca Funda", "funda", 19], ["Pátio dos Trenós", "trenos", 19], ["Monte de Brita", "brita", 18], ["Lavadouro", "lavadouro", 18], ["Ferraria dos Ponteiros", "ponteiros", 19],
    ["Curva do Guindaste", "guindaste", 18], ["Penedo dos Corvos", "penedo", 19], ["Esconderijo de Cima", "tocaia", 18], ["Grade dos Mastins", "grade", 19], ["Salão de Pedra", "salao", 21], ["Fenda da Cabra-Cega", "fenda", 19], ["Posto dos Forasteiros", "forasteiros", 20],
  ] as [string, keyof typeof NOVOS_M, number][]).map(([name, id, r]) => ({ name, x: N[id][0], z: N[id][1] + MZ, r })),
];
export function lugarAt(x: number, z: number): string {
  let best = "Morro dos Ogros", bd = 1;
  for (const a of LUGARES_M) {
    const d = Math.hypot(x - a.x, z - a.z) / a.r;
    if (d < bd) (bd = d), (best = a.name);
  }
  return best;
}

// ------------------------------------------------------------------ spots: 12 lugares fixos de caça, do mais fraco ao mais forte
const S = (id: string, name: string, lider: string, renda: Renda, modo: Modo, dica: string): Spot => ({ id, name, lider, renda, modo, dica });
const Z = (x: number, lz: number, radius: number, groups: number, levels: P2, respawn: number, spot: Spot, ...mix: [string, number][]): SpawnZone => ({ monster: mix[0][0], x, z: lz + MZ, radius, groups, groupSize: [1, 1], respawn, levels, mix, spot });
const V = (x: number, lz: number, ...q: Parameters<typeof Z> extends [number, number, ...infer U] ? U : never): SpawnZone => Z(...(I.leva(x, lz).map(Math.round) as P2), ...q); // lugar antigo
export const MORRO_ZONES: SpawnZone[] = [
  V(-56, 91, 14, 7, [16, 17], 26, S("cabras", "Subida das Cabras", "Barba-de-Musgo", "ouro", "sozinho", "Bodes um a um. A cabeçada vem em linha reta: saia de lado."), ["bode", 1]),
  V(62, 92, 13, 7, [16, 18], 26, S("texugos", "Toca dos Texugos", "Cava-Funda", "essencia", "sozinho", "Sumiu na terra? Ande. Ele sai embaixo de você."), ["texugo", 1]),
  V(62, 44, 14, 6, [17, 18], 28, S("pomar", "Pomar Velho", "Bochecha", "pocao", "cuidado", "Os filhotes gritam quando apanham, e o grito chama os outros. Derrube rápido."), ["ogro-filhote", 2]),
  V(-76, 46, 13, 6, [18, 19], 28, S("encosta", "Encosta Solta", "Desce-Morro", "pedra", "cuidado", "Pedras aos pares, que rolam em linha. Nunca fique embaixo delas."), ["rocha-rolante", 2]),
  V(-58, 5, 14, 6, [18, 20], 30, S("nova", "Estrada Nova", "Assenta-Laje", "ouro", "cuidado", "Um ogro assentando laje e o filhote carregando brita."), ["ogro", 1], ["ogro-filhote", 1]),
  V(48, -2, 13, 6, [19, 21], 30, S("cozinha", "Cozinha do Morro", "Mexe-Panela", "pocao", "cuidado", "Ogros aos pares em volta do caldeirão. São lentos: bata e saia da porretada."), ["ogro", 2]),
  V(100, 2, 11, 5, [20, 21], 30, S("fundas", "Posto das Fundas", "Mira-Torta", "essencia", "cuidado", "Atiradores no alto. De longe é pedra na cabeça; encoste neles."), ["ogro-atirador", 2]),
  V(-52, -42, 13, 6, [20, 22], 30, S("baixo", "Pedreira de Baixo", "Dois Marretas", "pedra", "cuidado", "Os cortadores. Pancada pesada, pausa grande."), ["ogro", 2]),
  V(48, -52, 14, 6, [21, 23], 32, S("casario", "Casario dos Ogros", "Mãe Grande", "xp", "grupo", "Três filhotes e um adulto por casa. Golpe em área rende muito, mas acorda a vizinhança."), ["ogro", 1], ["ogro-filhote", 3]),
  V(-101, -72, 12, 6, [22, 23], 30, S("monte", "Monte dos Blocos", "Pedra-Mestra", "pedra", "cuidado", "Três blocos de cada vez, e o caminho deles é reto."), ["rocha-rolante", 3]),
  V(90, -78, 13, 6, [23, 24], 34, S("tambores", "Terreiro dos Tambores", "Mão-de-Couro", "equip", "grupo", "Quem bate o tambor e quem guarda ele. O melhor lugar do Morro pra equipamento."), ["ogro", 2], ["ogro-atirador", 1]),
  V(-12, -84, 14, 6, [24, 26], 34, S("cima", "Pedreira de Cima", "Chaveiro do Capataz", "ouro", "grupo", "A turma do Capataz: dois no porrete, dois na funda. Ele vê tudo lá de cima."), ["ogro", 2], ["ogro-atirador", 2]),
  // ---- com o mapa grande: do sul pro norte
  Z(...N.urze, 17, 7, [16, 17], 28, S("urze", "Campo de Urze", "Chifre de Flor", "ouro", "cuidado", "Bodes aos pares no meio da urze. Um derruba, o outro termina."), ["bode", 2]),
  Z(...N.ninhal, 15, 7, [17, 19], 28, S("ninhal", "Ninhal da Serra", "Asa de Neve", "essencia", "cuidado", "Gaviões aos pares. O mergulho vem em linha: ande de lado."), ["gaviao-estrada", 2]),
  Z(...N.funda, 15, 6, [18, 19], 28, S("funda-t", "Toca Funda", "Sete Bocas", "xp", "cuidado", "Dois texugos por boca. Quando um some, olhe pro chão."), ["texugo", 2]),
  Z(...N.trenos, 15, 6, [18, 19], 28, S("trenos", "Pátio dos Trenós", "Puxa-Corda", "pocao", "cuidado", "Filhotes brincando de trenó, de três em três. O grito deles chama."), ["ogro-filhote", 3]),
  Z(...N.brita, 14, 6, [19, 20], 28, S("brita", "Monte de Brita", "Rola-Serra", "pedra", "cuidado", "Rochas aos pares, em ladeira. O caminho delas é reto; o seu, não."), ["rocha-rolante", 2]),
  Z(...N.lavadouro, 14, 6, [19, 21], 30, S("lavadouro", "Lavadouro", "Esfrega-Couro", "equip", "cuidado", "Um ogro lavando e o filhote torcendo. Ele larga o pano e pega o porrete."), ["ogro", 1], ["ogro-filhote", 1]),
  Z(...N.ponteiros, 15, 6, [20, 21], 30, S("ponteiros", "Ferraria dos Ponteiros", "Bate-Ferro", "pedra", "cuidado", "Quem afia o ferro que corta a pedra. Aos pares, e o ferro está quente."), ["ogro", 2]),
  Z(...N.guindaste, 13, 5, [20, 22], 30, S("guindaste", "Curva do Guindaste", "Olho de Corda", "essencia", "cuidado", "Dois atiradores no alto. Suba depressa."), ["ogro-atirador", 2]),
  Z(...N.penedo, 15, 7, [21, 23], 28, S("penedo", "Penedo dos Corvos", "Bico de Pedra", "essencia", "cuidado", "Corvos de três em três. Vieram da Baixada atrás do resto da cozinha."), ["corvo", 3]),
  Z(...N.tocaia, 14, 6, [22, 24], 32, S("tocaia", "Esconderijo de Cima", "Mira Fria", "equip", "grupo", "Dois com pé de cabra e um que mira devagar. Saia da linha dele."), ["arrombador", 2], ["besteiro-tocaia", 1]),
  Z(...N.grade, 14, 6, [23, 24], 30, S("grade", "Grade dos Mastins", "Morde-Ferro", "xp", "grupo", "Três mastins por jaula, e as jaulas estão abertas."), ["mastim-cela", 3]),
  Z(...N.salao, 16, 6, [23, 25], 34, S("salao", "Salão de Pedra", "Voz de Trovão", "ouro", "grupo", "Três ogros por mesa. São lentos e batem em área: nunca fique parado entre eles."), ["ogro", 3]),
  Z(...N.fenda, 14, 6, [25, 26], 30, S("fenda", "Fenda da Cabra-Cega", "Ouvido Fino", "xp", "grupo", "Elas não veem, escutam. Três por vez, e quem corre faz barulho."), ["cabra-cega", 3]),
  Z(...N.forasteiros, 14, 5, [25, 26], 34, S("forasteiros", "Posto dos Forasteiros", "Primeira Lança", "equip", "grupo", "A guarda de fora do Fortim: dois de escudo, um de arco. O melhor equipamento do Morro."), ["vigia-forasteiro", 2], ["arqueiro-forasteiro", 1]),
  // o chefe e os dois raros
  { monster: "capataz", x: -38, z: -308 + MZ, radius: 1, groups: 1, groupSize: [1, 1], respawn: 900, levels: [26, 26] },
  { monster: "panela-funda", x: 96, z: -60 + MZ, radius: 8, groups: 1, groupSize: [1, 1], respawn: 4200, levels: [24, 24] },
  { monster: "chifre-torto", x: -250, z: 226 + MZ, radius: 8, groups: 1, groupSize: [1, 1], respawn: 4800, levels: [22, 22] },
];

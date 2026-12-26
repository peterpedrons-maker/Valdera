// Morro dos Ogros (níveis 16–26): 260 × 260 m ao norte da Estrada Velha, na mesma malha; o meio fica em (0, −700).
// Nas contas daqui, `lz` = z local (sul = +130, por onde se chega; norte = −130).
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
import { mataFora } from "./contornos";
import type { Modo, Renda, SpawnZone, Spot } from "./spots";
import { tracado, type P2, type Volta } from "./tracado";
import type { Area, Biome, Plateau } from "./vale";

export const MZ = -700;
export const MHALF = 130;
export const naMorro = (z: number) => z <= -560 && z > -840; // mais longe já é a Baixada dos Corvos (baixada.ts)

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};
function ruido(x: number, z: number) {
  const s = Math.sin(x * 0.097 + z * 0.083 + 1.7) * Math.cos(x * 0.057 - z * 0.089) + Math.sin(x * 0.037 + z * 0.041 + 0.6) * 0.6;
  return s * 0.5 + 0.5;
}

// ------------------------------------------------------------------ caminhos
export const morroX = (lz: number) => Math.sin(lz / 41 + 0.9) * 14 + Math.sin(lz / 16) * 3;
export const FIM = -100; // a estrada morre aos pés do Capataz
const R = (lz: number): P2 => [morroX(lz), lz];
export const NOVA: P2[] = [R(8), [0, 6], [-20, 4], [-44, 3], [-70, 4], [-88, 4], [-99, 4]]; // a estrada que não leva a nada
const VOLTAS: Volta[] = [
  { kind: "road", w: 2, p: NOVA },
  { kind: "lane", w: 1.35, p: [R(60), [-16, 58], [-42, 53], [-62, 46], [-76, 34], [-78, 20], [-72, 6]] }, // volta do oeste, até a estrada nova
  { kind: "lane", w: 1.35, p: [[-60, 3], [-56, -14], [-54, -30], [-62, -42], [-80, -52], [-94, -64]] }, // estrada nova → pedreira de baixo → monte
  { kind: "lane", w: 1.35, p: [[-94, -64], [-84, -80], [-62, -88], [-38, -88], R(-86)] }, // monte → pedreira de cima
  { kind: "lane", w: 1.35, p: [R(60), [34, 56], [50, 48], [68, 42], [82, 30], [86, 14], [80, -2], [64, -6], [46, -4], [28, -5], R(-6)] }, // volta do leste, pela cozinha
  { kind: "lane", w: 1.35, p: [[62, -7], [60, -24], [52, -38], [54, -50], [68, -60], [80, -72]] }, // cozinha → casario → tambores
  { kind: "lane", w: 1.35, p: [[80, -72], [66, -88], [40, -90], [14, -86], R(-84)] }, // tambores → pedreira de cima
  { kind: "path", w: 1, p: [R(92), [-18, 92], [-36, 90], [-52, 91]] }, // pouso → Subida das Cabras
  { kind: "path", w: 1, p: [R(92), [22, 92], [42, 93], [58, 92]] }, // pouso → Toca dos Texugos
  { kind: "path", w: 1, p: [[82, 31], [92, 42], [98, 52], [102, 58]] }, // volta do leste → Fortim
  { kind: "path", w: 1, p: [[98, 52], [99, 62], [101, 71], [105, 73]] }, // portão entupido → torre caída (a entrada)
];
export const { caminho, noCaminho } = tracado(VOLTAS, MHALF, MZ, { x: morroX, w: 2.3, fim: FIM });

// ------------------------------------------------------------------ relevo próprio (a mesma conta em GLSL: terrain.ts)
export const PLANOS_M: [number, number, number, number][] = [[0, 95, 37, 52], [62, 44, 13, 21], [48, -2, 12, 20], [48, -52, 14, 23], [90, -78, 13, 22], [-52, -40, 12, 20], [-12, -86, 13, 21], [106, 62, 10, 18], [30, 22, 6, 12]];
const P = (x: number, lz: number, rx: number, rz: number, h: number, dir: number): Plateau => ({ x, z: lz + MZ, rx, rz, h, dx: Math.cos(dir), dz: Math.sin(dir) });
export const BARRANCOS_M: Plateau[] = [
  P(-68, 99, 12, 8.5, 3.0, 0.1), P(-73, 102, 6.5, 5, 2.6, 0.3), P(-44, 77, 8, 5, 2.4, 1.9), // Subida das Cabras: três degraus de pedra
  P(-97, 48, 12, 15, 3.6, 0.2), // Encosta Solta: as pedras vêm daqui
  P(-101, 4, 11, 9, 3.4, 0), // onde a estrada nova sobe e acaba
  P(102, 2, 15, 13, 3.6, 3.1), // Posto das Fundas
  P(-76, -30, 9, 7, 3.0, 0.2), P(-46, -61, 14, 7, 3.4, 1.5), P(-42, -65, 8, 4.4, 2.8, 1.3), // Pedreira de Baixo: os degraus de onde a pedra saiu
  P(66, -36, 8, 5.5, 2.6, 2.6), // atrás do casario
  P(106, -94, 13, 8, 3.2, 2.3), // Tambores
  P(-44, -106, 13, 8.5, 3.6, 0.6), P(-49, -110, 7, 5, 2.8, 0.8), P(18, -106, 13, 8.5, 3.6, 2.6), P(23, -110, 7, 5, 2.8, 2.4), // Pedreira de Cima
  P(-14, -118, 12, 8, 2.4, 1.57), // o alto do Capataz
];

// ------------------------------------------------------------------ lugares
export const POUSO = { x: 4, z: 97 + MZ };
export const CHEGADA_M: [number, number] = [Math.round(morroX(121)), 121 + MZ]; // vindo da Estrada Velha
export const POUSO_VOLTA: [number, number] = [5, 101 + MZ]; // onde se acorda depois de morrer aqui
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
export const LIMPO_M: [number, number, number][] = [[0, 95, 38], [-56, 92, 8], [62, 92, 8], [62, 44, 19], [48, -2, 13], [102, 2, 10], [-52, -40, 14], [48, -52, 16], [-102, -72, 9], [90, -78, 15], [-12, -86, 16], [-14, -117, 11], [31, 22, 8], [15, -25, 5], [106, 62, 12], [-99, 4, 8], [morroX(124), 124, 8]];
// pomar plantado em fileira pelos canteiros antigos: `null` é cova vazia (o filhote arrancou o pé)
export const POMAR: P2[] = Array.from({ length: 35 }, (_, i): P2 => [50 + (i % 7) * 4, 34 + Math.floor(i / 7) * 5]).filter(([x, z], i) => ![3, 9, 17, 18, 24, 31].includes(i) && !noCaminho(x, z + MZ, 1.6));

export function terreiro(x: number, z: number): number {
  const lz = z - MZ, c = (cx: number, cz: number, rx: number, rz = rx) => 1 - Math.hypot((x - cx) / rx, (lz - cz) / rz);
  return Math.max(0, c(1, 94, 28, 11) * 1.3, c(-17, 113, 9, 3) * 1.2, c(14, 113, 10, 3) * 1.2, c(48, -2, 12, 10) * 1.2, c(48, -52, 14, 12) * 1.2, c(90, -78, 13, 12) * 1.3, c(-52, -42, 15, 12) * 1.2, c(-12, -86, 19, 12) * 1.3, c(-14, -112, 11, 8) * 1.1, c(31, 22, 7, 6), c(104, 60, 9, 8), c(102, 2, 9, 8) * 0.9, c(-101, 4, 7) * 0.9);
}
// laje: velha e aos pedaços na subida; do meio pra cima, assentada de novo pelos ogros, justa e sem falha
export function lajes(x: number, z: number): number {
  const r = caminho(x, z), lz = z - MZ;
  if (r.kind !== "road" || r.d > r.w + 0.4) return 0;
  return lz > 62 ? 0.3 + 0.3 * ruido(x * 3 + 9, z * 1.7) : 0.95;
}
export function mata(x: number, z: number): number {
  const lz = z - MZ, blob = (cx: number, cz: number, rx: number, rz: number) => smooth(1.15 - Math.hypot((x - cx) / rx, (lz - cz) / rz));
  let f = Math.max(blob(96, 100, 34, 26), blob(-104, 104, 26, 24), blob(-28, 72, 18, 9) * 0.8, blob(28, 74, 16, 9) * 0.7, blob(-30, 28, 24, 12) * 0.85, blob(112, 26, 16, 14) * 0.7, blob(-112, 22, 18, 12) * 0.8, blob(-24, -32, 14, 16) * 0.8, blob(26, -34, 11, 12) * 0.7, blob(112, -40, 20, 22), blob(-110, -34, 18, 18), blob(-86, -110, 28, 18), blob(58, -112, 26, 16));
  f = Math.max(f, smooth((ruido(x + 31, z) - 0.86) * 5) * 0.5);
  return Math.max(f, mataFora("morro", x, lz));
}
// pinheiro solto só na crista dos barrancos, onde a raiz segura a pedra e ninguém conseguiu cortar
export function arvoreSo(x: number, z: number): number {
  for (const p of BARRANCOS_M) if (Math.abs(Math.hypot((x - p.x) / p.rx, (z - p.z) / p.rz) - 0.72) < 0.1) return 0.05;
  return 0;
}
// morro de verdade: capim cinza-esverdeado com urze, pinheiro nas dobras, pó de pedra onde se corta
export function bioma(x: number, z: number): Biome {
  const lz = z - MZ, wob = (ruido(x * 2.3 + 40, z * 2.3 - 20) - 0.5) * 0.35;
  const blob = (cx: number, cz: number, rx: number, rz: number) => smooth((1.25 + wob - Math.hypot((x - cx) / rx, (lz - cz) / rz)) / 0.5);
  const waste = Math.max(blob(-52, -46, 26, 20), blob(-12, -92, 32, 24), blob(-14, -118, 26, 14), blob(-102, -72, 20, 18), blob(-90, 46, 16, 18) * 0.75, blob(90, -80, 18, 16) * 0.7, blob(48, -2, 15, 12) * 0.6, blob(-101, 4, 13, 11) * 0.8);
  return { autumn: 0, dark: Math.max(0.15, smooth((ruido(x * 0.7, z * 0.7 + 90) - 0.35) * 2) * 0.6), dry: Math.max(0.1, 0.36 + wob - waste * 0.2), lush: blob(4, 97, 30, 24) * 0.35, waste };
}
// urze roxa nas encostas abertas; margarida no pouso e no pomar
export function flores(x: number, z: number): { d: number; kind: number } {
  const lz = z - MZ, n = ruido(x * 3.1 + 11, z * 3.1 - 47) * 0.6 + ruido(x * 7.7 - 5, z * 7.7 + 31) * 0.4;
  const near = (cx: number, cz: number, r: number) => smooth((r - Math.hypot(x - cx, lz - cz)) / (r * 0.5));
  const urze = Math.max(near(-58, 92, 30), near(-30, -8, 26), near(74, 14, 24), near(20, -62, 18), near(-86, -8, 18), near(96, -46, 18)), mar = Math.max(near(62, 44, 20), near(4, 97, 24));
  return { d: smooth((n - 0.6 + Math.max(urze, mar) * 0.3) * 4) * (0.15 + Math.max(urze, mar) * 0.75), kind: mar > urze ? 0 : 2 };
}

export const LUGARES_M: Area[] = (
  [
    ["Pouso dos Canteiros", 0, 96, 34], ["Subida das Cabras", -58, 92, 19], ["Toca dos Texugos", 62, 92, 18], ["Pomar Velho", 62, 44, 19], ["Encosta Solta", -80, 46, 19], ["Estrada Nova", -62, 4, 20], ["Fim da Estrada", -101, 4, 11],
    ["Cozinha do Morro", 48, -2, 17], ["Posto das Fundas", 100, 2, 17], ["Pedreira de Baixo", -52, -42, 20], ["Casario dos Ogros", 48, -52, 19], ["Monte dos Blocos", -102, -72, 18], ["Terreiro dos Tambores", 90, -78, 19],
    ["Pedreira de Cima", -12, -86, 20], ["Alto do Capataz", -14, -116, 13], ["Casa do Intendente", 31, 22, 9], ["Grilhões", 15, -25, 7], ["Fortim Abandonado", 106, 62, 13],
  ] as [string, number, number, number][]
).map(([name, x, z, r]) => ({ name, x, z: z + MZ, r }));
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
export const MORRO_ZONES: SpawnZone[] = [
  Z(-56, 91, 14, 7, [16, 17], 26, S("cabras", "Subida das Cabras", "Barba-de-Musgo", "ouro", "sozinho", "Bodes um a um. A cabeçada vem em linha reta: saia de lado."), ["bode", 1]),
  Z(62, 92, 13, 7, [16, 18], 26, S("texugos", "Toca dos Texugos", "Cava-Funda", "essencia", "sozinho", "Sumiu na terra? Ande. Ele sai embaixo de você."), ["texugo", 1]),
  Z(62, 44, 14, 6, [17, 18], 28, S("pomar", "Pomar Velho", "Bochecha", "pocao", "cuidado", "Os filhotes gritam quando apanham, e o grito chama os outros. Derrube rápido."), ["ogro-filhote", 2]),
  Z(-76, 46, 13, 6, [18, 19], 28, S("encosta", "Encosta Solta", "Desce-Morro", "pedra", "cuidado", "Pedras aos pares, que rolam em linha. Nunca fique embaixo delas."), ["rocha-rolante", 2]),
  Z(-58, 5, 14, 6, [18, 20], 30, S("nova", "Estrada Nova", "Assenta-Laje", "ouro", "cuidado", "Um ogro assentando laje e o filhote carregando brita."), ["ogro", 1], ["ogro-filhote", 1]),
  Z(48, -2, 13, 6, [19, 21], 30, S("cozinha", "Cozinha do Morro", "Mexe-Panela", "pocao", "cuidado", "Ogros aos pares em volta do caldeirão. São lentos: bata e saia da porretada."), ["ogro", 2]),
  Z(100, 2, 11, 5, [20, 21], 30, S("fundas", "Posto das Fundas", "Mira-Torta", "essencia", "cuidado", "Atiradores no alto. De longe é pedra na cabeça; encoste neles."), ["ogro-atirador", 2]),
  Z(-52, -42, 13, 6, [20, 22], 30, S("baixo", "Pedreira de Baixo", "Dois Marretas", "pedra", "cuidado", "Os cortadores. Pancada pesada, pausa grande."), ["ogro", 2]),
  Z(48, -52, 14, 6, [21, 23], 32, S("casario", "Casario dos Ogros", "Mãe Grande", "xp", "grupo", "Três filhotes e um adulto por casa. Golpe em área rende muito, mas acorda a vizinhança."), ["ogro", 1], ["ogro-filhote", 3]),
  Z(-102, -72, 12, 6, [22, 23], 30, S("monte", "Monte dos Blocos", "Pedra-Mestra", "pedra", "cuidado", "Três blocos de cada vez, e o caminho deles é reto."), ["rocha-rolante", 3]),
  Z(90, -78, 13, 6, [23, 24], 34, S("tambores", "Terreiro dos Tambores", "Mão-de-Couro", "equip", "grupo", "Quem bate o tambor e quem guarda ele. O melhor lugar do Morro pra equipamento."), ["ogro", 2], ["ogro-atirador", 1]),
  Z(-12, -84, 14, 6, [24, 26], 34, S("cima", "Pedreira de Cima", "Chaveiro do Capataz", "ouro", "grupo", "A turma do Capataz: dois no porrete, dois na funda. Ele vê tudo lá de cima."), ["ogro", 2], ["ogro-atirador", 2]),
  // o chefe e os dois raros
  { monster: "capataz", x: -14, z: -114 + MZ, radius: 1, groups: 1, groupSize: [1, 1], respawn: 900, levels: [26, 26] },
  { monster: "panela-funda", x: 34, z: -16 + MZ, radius: 8, groups: 1, groupSize: [1, 1], respawn: 4200, levels: [24, 24] },
  { monster: "chifre-torto", x: -88, z: 82 + MZ, radius: 8, groups: 1, groupSize: [1, 1], respawn: 4800, levels: [22, 22] },
];

// Vale do Trigal (níveis 1–15): traçado do mapa em TypeScript puro (sem Three.js), pra ser
// usado tanto pelo desenho quanto, no futuro, pelo servidor (onde dá pra andar, onde nasce o quê).
//
// 960 × 960 m. Norte = −z. Tresvias fica no sul (muralha em z ≈ +482); a estrada principal
// sobe serpenteando até a saída pra Estrada Velha no norte. O Rio Manso corta o vale de oeste
// a leste e deságua no Lago Espelho; quanto mais longe da cidade, mais forte o monstro.

import { SUMIU, fora, mataFora } from "./contornos";
import { CASAS } from "./casas";
import { naGrade } from "./grade";
import { tracado, type P2, type Volta } from "./tracado";
import type { Modo, Renda, SpawnZone, Spot } from "./spots";

export const MAP_HALF = 480;
export const WALL_Z = MAP_HALF + 2.2;
// Tresvias fica encostada na muralha do sul. As medidas de dentro da cidade (casas, feira, quintais) são locais: somam CIDADE_Z.
export const CIDADE_Z = 320;
export const PLAYER_START = { x: 0, z: 148 + CIDADE_Z };

const suave = (a: number, b: number, t: number) => { const c = Math.max(0, Math.min(1, (t - a) / (b - a))); return c * c * (3 - 2 * c); };
// ------------------------------------------------------------------ estradas
// estrada principal (sul → norte). Perto da cidade ela é a rua de Tresvias; dali pra cima serpenteia pelo vale inteiro
export const roadX = (z: number) => {
  const t = z - CIDADE_Z, k = suave(394, 424, z);
  const rua = k > 0 ? Math.sin(t / 23) * 14 + Math.sin(t / 9) * 3 + Math.sin(t / 4.3) * 0.8 : 0;
  return rua * k + (k < 1 ? (Math.sin(z / 70 + 0.4) * 30 + Math.sin(z / 26) * 6 + Math.sin(z / 9) * 1.2) * (1 - k) : 0);
};
const E = (z: number): P2 => [roadX(z), z];
const VOLTAS: Volta[] = [
  // ---- sul do rio
  { kind: "lane", w: 1.5, p: [E(364), [40, 362], [96, 356], [150, 344], [192, 326], [226, 327], [246, 328], [282, 318], [318, 304], [346, 276], [360, 240], [352, 204], [326, 170], [296, 146], [286, 134]] }, // sítio do moleiro → roça do leste → vinhedo → cabana do lago
  { kind: "lane", w: 1.4, p: [E(430), [60, 424], [112, 430], [166, 424], [214, 402], [232, 384], [234, 352], [236, 330]] }, // rua de fora: palheiros, beira do muro, trigal
  { kind: "path", w: 1.05, p: [E(252), [-60, 246], [-120, 236], [-176, 224], [-214, 216], [-244, 214], [-280, 206], [-318, 190], [-352, 176]] }, // Recanto das Ervas e acampamento do caçador
  { kind: "path", w: 1.05, p: [[-214, 216], [-230, 190], [-236, 160], [-236, 120], [-236, 84], [-236, 40], [-228, 26]] }, // do Recanto pra Pinguela, e a várzea do outro lado
  { kind: "path", w: 1.05, p: [E(346), [-44, 344], [-84, 340], [-122, 346], [-180, 342], [-240, 352], [-296, 352], [-344, 336], [-372, 296], [-376, 246], [-366, 206], [-352, 176]] }, // carvalho, serraria, corte novo, acampamento
  { kind: "path", w: 1.05, p: [E(436), [-70, 420], [-120, 402], [-164, 408], [-212, 424], [-250, 424]] }, // campina e o forte dos meninos
  { kind: "path", w: 1, p: [E(296), [20, 294], [64, 288], [100, 304], [118, 328], [124, 350]] }, // colmeal e moinho dos irmãos
  { kind: "path", w: 1, p: [E(206), [60, 206], [110, 200], [166, 184], [214, 168], [258, 150], [286, 138]] }, // pasto → cabana do lago
  { kind: "path", w: 1, p: [[-60, 246], [-88, 210], [-116, 176], [-156, 144], [-190, 142], [-236, 150]] }, // barreiro → capela do vau
  // ---- norte do rio
  { kind: "lane", w: 1.4, p: [E(30), [-20, 34], [-80, 26], [-150, 20], [-228, 26], [-300, 26], [-352, 12], [-376, -30], [-370, -80], [-340, -116], [-300, -150], [-256, -186], [-196, -206], [-140, -186], [-80, -154], [-30, -142], E(-136)] }, // volta do oeste
  { kind: "lane", w: 1.4, p: [E(20), [76, 24], [120, 14], [170, 2], [224, -6], [290, -8], [352, -22], [384, -56], [392, -110], [388, -170], [380, -222], [340, -226], [290, -180], [250, -126], [200, -150], [150, -196], [80, -206], E(-206)] }, // volta do leste
  { kind: "path", w: 1, p: [[-300, -150], [-340, -190], [-352, -246], [-330, -310], [-292, -366], [-240, -384], [-170, -376], [-116, -360], [-60, -344], E(-332)] }, // mata sem trilha, véu do norte, gruta fria
  { kind: "path", w: 1, p: [E(-290), [60, -286], [120, -294], [176, -304], [236, -314], [290, -328], [312, -340]] }, // lameiro → toca da alcateia
  { kind: "path", w: 1, p: [[380, -222], [376, -262], [346, -302], [312, -336]] }, // alto dos uivos → toca
  { kind: "path", w: 1, p: [E(-404), [40, -410], [92, -414], [98, -420]] }, // cemitério velho
  { kind: "path", w: 1, p: [E(-428), [24, -434], [40, -444]] }, // gruta do urso-rei
];
export const { caminho: nearestRoad, noCaminho: onRoad } = tracado(VOLTAS, MAP_HALF, 0, { x: roadX, w: 1.9, sul: WALL_Z + 2 }, 1);

export type RoadKind = "road" | "lane" | "path";

// ------------------------------------------------------------------ água
export const LAKE = { x: 330, z: 92, r: 46 };
export const riverZ = (x: number) => 96 + Math.sin(x / 93 + 0.6) * 30 + Math.sin(x / 33) * 8;
export const riverW = (x: number) => 5.2 + Math.sin(x / 27) * 1.1;
export const lakeR = (a: number) => LAKE.r + Math.sin(a * 3) * 4.6 + Math.sin(a * 7 + 1) * 1.8;

// pontes: a da estrada (onde ela cruza o rio, resolvido uma vez) e a Pinguela, no oeste
export interface Ponte { x: number; z: number; ang: number; halfLen: number; halfW: number }
export const BRIDGE: Ponte = (() => {
  let z = 100;
  for (let i = 0; i < 60; i++) z = riverZ(roadX(z)) * 0.6 + z * 0.4;
  const x = roadX(z);
  const dx = roadX(z - 0.5) - roadX(z + 0.5);
  const ang = Math.atan2(dx, -1); // rotação em y da estrada
  return { x, z, ang, halfLen: riverW(x) + 2.6, halfW: 1.9 };
})();
export const PINGUELA: Ponte = { x: -236, z: riverZ(-236), ang: 0, halfLen: riverW(-236) + 2.6, halfW: 1.3 };
export const PONTES = [BRIDGE, PINGUELA];
// píer de madeira no Lago Espelho (lado sudoeste), saindo da margem pra dentro d'água
export const PIER = (() => {
  const a = 2.4, len = 9;
  const R = lakeR(a);
  const dx = Math.cos(a), dz = Math.sin(a);
  return { x: LAKE.x + dx * (R + 1.0), z: LAKE.z + dz * (R + 1.0), fx: -dx, fz: -dz, ry: Math.atan2(-dx, -dz), len };
})();
export const onPier = (x: number, z: number, pad = 0) => {
  const rx = x - PIER.x, rz = z - PIER.z;
  const t = rx * PIER.fx + rz * PIER.fz, s = rx * PIER.fz - rz * PIER.fx;
  return t > -2 - pad && t < PIER.len - 0.15 + pad && Math.abs(s) < 1.0 + pad;
};
export const onBridge = (x: number, z: number) => PONTES.some((b) => Math.abs(z - b.z) < b.halfLen && Math.abs(x - (b === BRIDGE ? roadX(z) : b.x)) < b.halfW + 0.2);

// 0 = seco; >0 = água (1 no meio). Também diz se é margem (areia)
// profundidade normalizada (0..1, 1 = 3 m pra dentro) e margem de areia (1 na beira → 0)
export function water(x: number, z: number): { depth: number; bank: number } {
  const w = waterAt(x, z);
  if (w.inside > 0) return { depth: Math.min(1, w.inside / 3), bank: 0 };
  if (w.inside > -1.3) return { depth: 0, bank: 1 + w.inside / 1.3 };
  return { depth: 0, bank: 0 };
}

// Quantos metros pra dentro da água o ponto está (≤ 0 = seco), e se é rio (correnteza) ou lago.
// Na água não se entra: só a beirinha molhada (BEIRA) ainda se pisa, feito praia. SHALLOW é até onde ela é clara e dá pra ver o fundo.
export const SHALLOW = 1.25, BEIRA = 0.3;
export function waterAt(x: number, z: number): { inside: number; kind: "river" | "lake" | null } {
  let inside = -99, kind: "river" | "lake" | null = null;
  if (x < LAKE.x - 2 && Math.abs(z - 96) < 48) {
    inside = riverW(x) - Math.abs(z - riverZ(x));
    if (inside > 0) kind = "river";
  }
  const lx = x - LAKE.x, lz = z - LAKE.z;
  if (Math.abs(lx) < LAKE.r + 6 && Math.abs(lz) < LAKE.r + 6) {
    const li = lakeR(Math.atan2(lz, lx)) - Math.hypot(lx, lz);
    if (li > inside) {
      inside = li;
      if (li > 0) kind = "lake";
    }
  }
  return { inside, kind };
}
export const deepWater = (x: number, z: number, pad = 0) => !onBridge(x, z) && !onPier(x, z) && waterAt(x, z).inside > BEIRA - pad;

// ------------------------------------------------------------------ plantações, praça, floresta
export const WHEAT_FIELDS = [
  { x0: 198, x1: 224, z0: 340, z1: 380 }, // o trigal grande do Anselmo, dos dois lados do caminho
  { x0: 242, x1: 280, z0: 340, z1: 380 },
  { x0: 270, x1: 334, z0: 252, z1: 296 }, // roça do leste
  { x0: 146, x1: 184, z0: 270, z1: 314 }, // o dos irmãos
  { x0: 34, x1: 84, z0: 226, z1: 268 }, // o da beira da estrada
  { x0: 316, x1: 372, z0: 330, z1: 372 }, // o de longe
];
export const inWheat = (x: number, z: number) =>
  WHEAT_FIELDS.some((f) => x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1) && !onRoad(x, z, 1.2);

// cercas dos trigais: uma fila de quadrados em volta de cada campo. `gates` = passagens (lado, onde
// começa, largura); as `broken` são rombos que os javalis abriram.
export type Side = "n" | "s" | "w" | "e";
export const FIELD_GATES: { gates: [Side, number, number][]; broken: [Side, number, number][] }[] = [
  { gates: [["n", 210, 3], ["w", 358, 3], ["e", 366, 3]], broken: [["s", 204, 4], ["e", 348, 3]] },
  { gates: [["n", 258, 3], ["w", 366, 3], ["s", 262, 3]], broken: [["e", 350, 4], ["w", 346, 3], ["n", 272, 3]] },
  { gates: [["s", 300, 3], ["e", 272, 3]], broken: [["n", 284, 4], ["w", 264, 4], ["n", 318, 3], ["s", 278, 3]] },
  { gates: [["w", 290, 3], ["s", 160, 3]], broken: [["e", 280, 4], ["n", 168, 4], ["e", 304, 3]] },
  { gates: [["w", 246, 3], ["n", 58, 3]], broken: [["s", 40, 3], ["e", 236, 4]] },
  { gates: [["n", 340, 3], ["w", 350, 3]], broken: [["s", 326, 4], ["e", 356, 4]] },
];
// quadrados da cerca de um campo, em ordem, com o vão marcado
export function fieldFence(i: number): { x: number; z: number; side: Side; gap: "" | "gate" | "broken" }[] {
  const f = WHEAT_FIELDS[i], { gates, broken } = FIELD_GATES[i], out: ReturnType<typeof fieldFence> = [];
  const put = (x: number, z: number, side: Side, t: number) => {
    const has = (l: [Side, number, number][]) => l.some(([s, a, n]) => s === side && t >= a && t < a + n);
    out.push({ x, z, side, gap: has(gates) ? "gate" : has(broken) || onRoad(x, z, 1) ? "broken" : "" });
  };
  for (let x = f.x0 - 1; x < f.x1 + 1; x++) put(x, f.z0 - 1, "n", x);
  for (let z = f.z0 - 1; z < f.z1 + 1; z++) put(f.x1 + 1, z, "e", z);
  for (let x = f.x1 + 1; x > f.x0 - 1; x--) put(x, f.z1 + 1, "s", x);
  for (let z = f.z1 + 1; z > f.z0 - 1; z--) put(f.x0 - 1, z, "w", z);
  return out;
}

export const FARM = { x: 236, z: 318 }; // casa do moleiro; o moinho fica ao lado
export const MILL = { x: 256, z: 322 };
export const CAMP = { x: -362, z: 170 };
export const STONES = { x: -44, z: -62 };
export const RECANTO = { x: -170, z: 150 }; // as medidas do vilarejo somam isto (game/village.ts)
export const NORTH_EXIT = { x: roadX(-472), z: -472 };

// marcos do vale (posições fixas; o desenho fica em game/village.ts e game/vale-marcos.ts)
export const LANDMARKS = {
  statue: [6.5, 130 + CIDADE_Z] as P2, // estátua do primeiro rei, na saída da feira
  oak: [-104, 326] as P2, // Carvalho Ancião
  hut: [284, 130] as P2, // cabana do pescador
  fall: [-446, riverZ(-446)] as P2, // cachoeira na nascente do Rio Manso
  tower: [250, -112] as P2, // torre de vigia em ruínas
  bearCave: [40, -456] as P2,
  wolfDen: [322, -350] as P2,
  pen: [166, 206, 12, 8] as [number, number, number, number], // pasto das ovelhas (x, z, meia-largura, meia-profundidade)
};
// lugares que vieram com o vale grande
export const NOVOS = {
  palheiros: [98, 412] as P2, // onde se guarda a palha da cidade
  forte: [-256, 432] as P2, // forte de tábua das crianças de Tresvias
  colmeal: [66, 300] as P2, // enxame que fugiu do Recanto
  irmaos: [126, 338] as P2, // o moinho que pegou fogo
  serraria: [-298, 340] as P2,
  corte: [-394, 262] as P2, // corte novo
  vinhedo: [388, 214] as P2,
  capela: [-164, 128] as P2, // capela do vau
  pouso: [30, 44] as P2, // Pouso dos Barqueiros
  vau: [116, 88] as P2, // o vau de antes da ponte
  atalaia: [172, -20] as P2,
  pedreira: [-388, 24] as P2,
  bandidos: [-104, 44] as P2,
  cogumelos: [-214, -236] as P2,
  penha: [404, -84] as P2,
  cruzeiro: [64, -166] as P2,
  covas: [156, -224] as P2,
  uivos: [404, -236] as P2,
  marcos: [-354, -262] as P2, // a árvore dos panos
  fria: [-112, -376] as P2,
  lameiro: [178, -318] as P2,
  veu: [-276, -396] as P2,
  cemiterio: [100, -432] as P2,
};

// barrancos: degraus de terreno com paredão de pedra em volta e uma rampa de grama (dx, dz = lado
// da rampa). Quem anda sobe só pela rampa; a parede bloqueia (world.ts).
export interface Plateau {
  x: number;
  z: number;
  rx: number;
  rz: number;
  h: number;
  dx: number;
  dz: number;
}
const P = (x: number, z: number, rx: number, rz: number, h: number, dir: number): Plateau => ({ x, z, rx, rz, h, dx: Math.cos(dir), dz: Math.sin(dir) });
export const PLATEAUS: Plateau[] = [
  P(-66, 384, 12, 8, 2.7, 0.5), P(40, 330, 13, 9, 3.0, 1.5), P(-196, 300, 16, 10, 3.0, 1.2), P(110, 256, 11, 8, 2.8, 2.8),
  P(396, 168, 15, 11, 3.2, 2.6), P(390, 164, 8, 6, 2.4, 2.4), // vinhedo em degraus
  P(-300, 268, 14, 9, 2.8, 0.2), P(196, 40, 18, 12, 3.2, 0.9), P(192, 36, 9, 6, 2.4, 1.3), P(-400, -6, 15, 10, 3.4, 0.6), // pedreira
  P(-300, -44, 20, 13, 3.2, 1.4), P(-120, -90, 15, 10, 3.0, 2.0), P(96, -92, 16, 11, 3.0, 2.4), P(414, -66, 14, 12, 3.6, 2.8), // penha
  P(320, -110, 16, 11, 3.2, 1.6), P(414, -258, 14, 10, 3.6, 2.2), P(-60, -270, 17, 11, 3.2, 0.7), P(230, -262, 15, 10, 2.8, 1.8), P(-190, -320, 16, 10, 3.2, 1.2), P(140, -372, 14, 9, 3.0, 2.6),
];
// chão plano onde se constrói (x, z, até onde é plano, onde o relevo volta inteiro)
export const PLANOS_V: [number, number, number, number][] = [
  [FARM.x + 6, FARM.z, 22, 40], [LANDMARKS.hut[0], LANDMARKS.hut[1], 6, 16], [-245, 211, 17, 32], [CAMP.x, CAMP.z, 11, 24], [STONES.x, STONES.z, 14, 28], [30, 44, 30, 46], [5, 14, 11, 24], [NOVOS.palheiros[0], NOVOS.palheiros[1], 14, 28],
  [NOVOS.irmaos[0], NOVOS.irmaos[1], 9, 20], [NOVOS.capela[0], NOVOS.capela[1], 9, 20], [NOVOS.serraria[0], NOVOS.serraria[1], 9, 20], [NOVOS.cemiterio[0], NOVOS.cemiterio[1], 9, 18], [NOVOS.forte[0], NOVOS.forte[1], 8, 18], [NOVOS.vinhedo[0], NOVOS.vinhedo[1], 10, 20],
];

// calçamento: inteiro dentro da feira, rareando até uns 40 m do portão
export const paved = (_x: number, z: number) => Math.max(0, Math.min(1, (z - CIDADE_Z - 112) / 16));
// terra pisada: terreiros e o caminho de cada porta até a estrada
const perto = new Set<number>(), QT = 16; // quadras de 16 m que têm algum terreiro: no resto nem se faz a conta
for (const [x, z, q] of [[0, 140 + CIDADE_Z, 66], [32, 44, 40], [-246, 212, 24], [FARM.x, FARM.z + 4, 16], [MILL.x, MILL.z, 8], [CAMP.x, CAMP.z, 10], ...Object.values(NOVOS).map((n) => [n[0], n[1], 16])])
  for (let i = Math.floor((x - q) / QT); i <= Math.floor((x + q) / QT); i++) for (let j = Math.floor((z - q) / QT); j <= Math.floor((z + q) / QT); j++) perto.add(i * 1000 + j);
export function yard(x: number, z: number): number {
  if (!perto.has(Math.floor(x / QT) * 1000 + Math.floor(z / QT))) return 0;
  let k = 0;
  // arrabalde: terreiro na frente de cada porta e o caminho dela até a estrada
  const casas = z > 112 + CIDADE_Z && Math.abs(x) < 56 ? 1 : Math.abs(z - 44) < 26 && Math.abs(x - 32) < 34 ? 2 : 0;
  if (casas)
    for (const c of CASAS) {
      if (casas === 1 ? c.z < 112 + CIDADE_Z : !c.id.startsWith("barqueiros")) continue;
      const hx = c.porta, sg = Math.sign(hx), fz = c.z + c.D / 2 + 1.5, t = Math.max(0, Math.min(1, (x - hx) / (roadX(fz) - hx)));
      k = Math.max(k, 1 - Math.hypot((x - hx) / (c.W * 0.62), (z - fz) / 2.2), 1 - Math.abs(z - fz - Math.sin(x * 0.5 + sg) * 0.4) / 1.3 - (t <= 0 ? 1 : 0));
    }
  // Recanto das Ervas: a frente das duas casas, a saída pra trilha e o corredor dos canteiros
  const rx = x - RECANTO.x, rz = z - RECANTO.z;
  if (Math.abs(rx + 78) < 20 && Math.abs(rz - 63) < 14)
    k = Math.max(k, 1 - Math.hypot((rx + 75.5) / 11.5, (rz - 64.6) / 2.4), rz > 64 && rz < 73 ? 1 - Math.abs(rx + 75 - Math.sin(rz * 0.6) * 0.5) / 1.4 : 0, rz > 53 && rz < 66 ? 1 - Math.abs(rx + 88.7 - Math.sin(rz * 0.7) * 0.3) / 1.2 : 0);
  const c0 = (q: P2, r: number, rz2 = r) => 1 - Math.hypot((x - q[0]) / r, (z - q[1]) / rz2);
  k = Math.max(k, c0(NOVOS.palheiros, 12, 7), c0(NOVOS.irmaos, 7, 5), c0(NOVOS.serraria, 10, 5), c0(NOVOS.forte, 6), c0(NOVOS.pedreira, 13, 10), c0(NOVOS.bandidos, 5), c0(NOVOS.lameiro, 13, 9), c0(NOVOS.covas, 8), c0(NOVOS.cruzeiro, 6), c0(NOVOS.corte, 9, 7) * 0.8, c0([30, 42], 7, 5));
  k = Math.max(k, 1 - Math.hypot((x - FARM.x) / 8, (z - FARM.z - 6) / 3.4), 1 - Math.hypot(x - MILL.x, z - MILL.z - 1) / 5, 1 - Math.hypot(x - CAMP.x, z - CAMP.z) / 7);
  return Math.max(0, k);
}
// calçada: em frente ao portão e na praça da feira inteira
export const plaza = (x: number, z: number) => Math.max(0, 1 - Math.hypot(x * 0.8, (z - WALL_Z) * 1.1) / 9, Math.min(1, 1.35 - Math.hypot((x - 1) / 13.5, (z - 145.5 - CIDADE_Z) / 8)));
export const FOUNTAIN: [number, number] = [-6, 144 + CIDADE_Z];

// densidade de floresta 0..1 (onde as árvores nascem e o chão escurece)
function hashNoise(x: number, z: number) {
  const s = Math.sin(x * 0.113 + z * 0.071) * Math.cos(x * 0.051 - z * 0.093) + Math.sin(x * 0.031 + z * 0.047) * 0.6;
  return s * 0.5 + 0.5;
}
// a mata: fechada no oeste, no meio (Bosque dos Ursos) e em quase todo o norte; no resto, capões com nome e lugar. x, z, raios e força
const MATAS: [number, number, number, number, number][] = [
  [-420, 330, 78, 130, 1], [-440, 190, 60, 90, 1], [-318, 300, 46, 40, 0.8], [-392, 90, 60, 50, 0.9], // orla oeste
  [-180, -230, 120, 74, 1], [-96, -150, 66, 40, 0.9], [-350, -120, 72, 54, 0.95], [-366, -250, 84, 90, 1], [-282, -392, 96, 60, 1], [-110, -370, 86, 52, 1], [20, -376, 74, 50, 0.85], [96, -440, 80, 34, 0.9], // norte e oeste
  [210, -400, 90, 50, 0.95], [330, -360, 64, 44, 0.8], [420, -300, 50, 60, 0.9], [250, -230, 46, 34, 0.8], [420, 0, 40, 60, 0.8], // leste
  [-150, 270, 30, 20, 0.8], [30, 398, 18, 12, 0.7], [-200, 380, 26, 16, 0.75], [-20, 170, 24, 14, 0.75], [214, 230, 28, 18, 0.8], [300, 210, 20, 16, 0.75], [120, 160, 24, 14, 0.75], [250, 420, 30, 16, 0.8], [140, 392, 16, 10, 0.7],
  [-90, -16, 30, 20, 0.75], [70, -44, 22, 16, 0.75], [250, -50, 28, 18, 0.8], [-180, -90, 34, 22, 0.8], [130, -130, 28, 18, 0.8], [330, -170, 26, 20, 0.8], [40, -240, 30, 22, 0.8], [-20, -320, 26, 18, 0.75], [100, -340, 26, 16, 0.8],
];
// capão solto: num quadriculado de 58 m, cada casa sorteia se tem, onde e de que tamanho (e assim nenhum fica em fila com o outro)
const sorte = (i: number, j: number, k: number) => { const q = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return q - Math.floor(q); };
function capao(x: number, z: number): number {
  const L = 58, i0 = Math.floor(x / L), j0 = Math.floor(z / L); let f = 0;
  for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) {
    if (sorte(i, j, 1) > 0.6) continue;
    const rx = 5 + sorte(i, j, 4) * 9, rz = 4.5 + sorte(i, j, 5) * 6, d = Math.hypot((x - (i + 0.15 + sorte(i, j, 2) * 0.7) * L) / rx, (z - (j + 0.15 + sorte(i, j, 3) * 0.7) * L) / rz);
    if (d < 1.2) f = Math.max(f, smooth((1.1 + Math.sin(x * 0.9 + z * 0.4) * 0.06 - d) / 0.4) * 0.75);
  }
  return f;
}
const mataEm = naGrade(MAP_HALF + 34, 2, 1, (x, z, g, o) => void (g[o] = conta(x, z)));
export const forest = (x: number, z: number): number => mataEm(x, z, 0);
function conta(x: number, z: number): number {
  const longe = fora("vale", x, z);
  if (longe > SUMIU) return 0;
  let f = 0;
  const w = Math.sin(x / 13 + z / 29) * 0.07 + Math.sin(z / 11 - x / 23) * 0.07;
  for (const [cx, cz, rx, rz, k] of MATAS) {
    const dx = (x - cx) / rx, dz = (z - cz) / rz;
    if (dx * dx + dz * dz < 1.8) f = Math.max(f, smooth((1.12 + w - Math.hypot(dx, dz)) / 0.34) * k);
  }
  // poucos capões soltos pelos campos (campo aberto é campo aberto, como nos MMOs antigos)
  f = Math.max(f, capao(x, z));
  // borda do mapa sempre fechada (menos a muralha ao sul)
  if (z < WALL_Z - 10 || Math.abs(x) > 76) f = Math.max(f, mataFora("vale", x, z));
  return f;
}

// ------------------------------------------------------------------ biomas (só aparência)
// Cada área tem a sua cara: outono na orla oeste, mata escura nos ursos, colinas douradas com
// papoulas, beira de lago viçosa, terra seca na toca dos lobos. Pesos 0..1.
export interface Biome {
  autumn: number;
  dark: number;
  dry: number;
  lush: number;
  waste: number;
}
const biomaEm = naGrade(MAP_HALF + 34, 4, 5, (x, z, g, o) => { const b = bioma(x, z); (g[o] = b.autumn), (g[o + 1] = b.dark), (g[o + 2] = b.dry), (g[o + 3] = b.lush), (g[o + 4] = b.waste); });
export const biome = (x: number, z: number): Biome => ({ autumn: biomaEm(x, z, 0), dark: biomaEm(x, z, 1), dry: biomaEm(x, z, 2), lush: biomaEm(x, z, 3), waste: biomaEm(x, z, 4) });
function bioma(x: number, z: number): Biome {
  const wob = (hashNoise(x * 2.3 + 40, z * 2.3 - 20) - 0.5) * 0.35;
  const blob = (cx: number, cz: number, rx: number, rz: number) => smooth((1.25 + wob - Math.hypot((x - cx) / rx, (z - cz) / rz)) / 0.5);
  const N = NOVOS;
  return {
    autumn: Math.max(blob(-400, 320, 100, 130), blob(10, -390, 90, 60) * 0.9, blob(-230, 400, 60, 40) * 0.7),
    dark: Math.max(blob(-180, -230, 140, 90), blob(-350, -190, 100, 160), blob(-270, -390, 110, 70)),
    dry: Math.max(blob(200, -20, 120, 70), blob(N.vinhedo[0], N.vinhedo[1], 60, 60), blob(330, -120, 90, 80) * 0.9, blob(N.palheiros[0], N.palheiros[1], 24, 16) * 0.6, blob(N.irmaos[0], N.irmaos[1], 20, 16) * 0.6),
    lush: Math.max(blob(LAKE.x, LAKE.z, 80, 72), blob(-200, 70, 90, 40) * 0.7, blob(-40, 100, 70, 30) * 0.5),
    waste: Math.max(blob(300, -336, 46, 40), blob(N.pedreira[0], N.pedreira[1], 26, 20) * 0.9, blob(N.uivos[0], N.uivos[1], 34, 30) * 0.7),
  };
}
// canteiros naturais de flores: densidade e espécie (0 margarida, 1 papoula, 2 lavanda, 3 mista)
export function flowersAt(x: number, z: number): { d: number; kind: number } {
  const n = hashNoise(x * 3.1 + 11, z * 3.1 - 47) * 0.6 + hashNoise(x * 7.7 - 5, z * 7.7 + 31) * 0.4;
  const near = (cx: number, cz: number, r: number) => smooth((r - Math.hypot(x - cx, z - cz)) / (r * 0.5));
  const lav = Math.max(near(-150, 400, 70), near(-44, -70, 34), near(-245, 230, 36)), pop = Math.max(near(190, 20, 80), near(60, 370, 40), near(300, 30, 44)), mix = Math.max(near(LAKE.x - 20, LAKE.z + 20, 90), near(60, 296, 34), near(-20, 200, 44));
  const kind = lav > 0.15 && lav >= pop && lav >= mix ? 2 : pop > 0.15 && pop >= mix ? 1 : mix > 0.1 ? 3 : hashNoise(x * 0.9, z * 0.9) > 0.5 ? 0 : 3;
  const boost = Math.max(lav, pop, mix * 0.6);
  return { d: smooth((n - 0.57 + boost * 0.2) * 4) * (0.35 + boost * 0.55), kind };
}

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

// ------------------------------------------------------------------ áreas com nome (HUD e minimapa)
export interface Area {
  name: string;
  x: number;
  z: number;
  r: number;
}
const LUGARES_V: Area[] = [
  { name: "Portão de Tresvias", x: 0, z: 150 + CIDADE_Z, r: 48 },
  { name: "Sítio do Moleiro", x: FARM.x + 6, z: FARM.z + 2, r: 26 },
  { name: "Acampamento do Caçador", x: CAMP.x, z: CAMP.z, r: 18 },
  { name: "Recanto das Ervas", x: -246, z: 211, r: 22 },
  { name: "Serraria da Orla", x: NOVOS.serraria[0], z: NOVOS.serraria[1], r: 16 },
  { name: "Ponte do Rio Manso", x: BRIDGE.x, z: BRIDGE.z, r: 16 },
  { name: "Pinguela", x: PINGUELA.x, z: PINGUELA.z, r: 14 },
  { name: "Lago Espelho", x: LAKE.x, z: LAKE.z, r: 58 },
  { name: "Pouso dos Barqueiros", x: 32, z: 42, r: 32 },
  { name: "Pedras Antigas", x: STONES.x, z: STONES.z, r: 20 },
  { name: "Carvalho Ancião", x: LANDMARKS.oak[0], z: LANDMARKS.oak[1], r: 18 },
  { name: "Queda do Rio Manso", x: LANDMARKS.fall[0] + 10, z: LANDMARKS.fall[1], r: 26 },
  { name: "Saída para a Estrada Velha", x: NORTH_EXIT.x, z: NORTH_EXIT.z + 6, r: 22 },
];
// ------------------------------------------------------------------ zonas de monstros
export type { SpawnZone };
const S = (id: string, name: string, lider: string, renda: Renda, modo: Modo, dica: string): Spot => ({ id, name, lider, renda, modo, dica });
const Z = (monster: string, x: number, z: number, radius: number, groups: number, groupSize: P2, levels: P2, respawn: number, spot: Spot): SpawnZone => ({ monster, x, z, radius, groups, groupSize, respawn, levels, spot });
// Cinco faixas, da cidade pro norte: 1 a 4 em volta de Tresvias, 4 a 7 nos sítios, 7 a 10 passando o rio, 9 a 12 nas matas do meio, 12 a 15 no norte.
export const SPAWN_ZONES: SpawnZone[] = [
  // ---- em volta da cidade
  Z("ratazana", 98, 404, 15, 7, [1, 1], [1, 2], 22, S("palheiros", "Palheiros da Cidade", "Rói-Corda", "xp", "sozinho", "Ratos um a um, a dois minutos do portão. O primeiro lugar de todo mundo.")),
  Z("vespa-trigal", 46, 384, 15, 5, [1, 2], [1, 3], 26, S("canteiro", "Canteiro das Vespas", "Rainha do Canteiro", "pocao", "sozinho", "Pequenas e muitas: golpe em área rende.")),
  Z("lobo", -152, 404, 21, 8, [1, 2], [2, 4], 24, S("campina", "Campina dos Lobos", "Pata Branca", "xp", "sozinho", "Lobos de um ou dois. O melhor lugar pra começar.")),
  Z("lobo", 184, 438, 17, 6, [1, 2], [2, 4], 24, S("beira-muro", "Beira do Muro", "Uivo Rouco", "pocao", "sozinho", "Rente à muralha, perto do portão: morreu, voltou.")),
  Z("raposa", -254, 420, 17, 5, [1, 1], [2, 4], 32, S("forte", "Forte dos Meninos", "Rouba-Merenda", "ouro", "sozinho", "Raposas atrás da comida que as crianças esconderam.")),
  Z("raposa", -182, 334, 18, 6, [1, 1], [3, 5], 32, S("galinheiro", "Trilha das Raposas", "Ligeira", "ouro", "sozinho", "Fogem quando apanham: corte o caminho.")),
  Z("ratazana", 120, 324, 15, 6, [2, 2], [3, 5], 26, S("irmaos", "Moinho dos Irmãos", "Bigode Queimado", "essencia", "sozinho", "Aos pares, no meio do trigo queimado.")),
  // ---- os sítios
  Z("javali", 232, 364, 20, 9, [1, 1], [4, 6], 28, S("trigal-pisado", "Trigal Pisado", "Focinho Torto", "ouro", "sozinho", "Javalis um a um, dentro da plantação.")),
  Z("vespa-trigal", 60, 298, 16, 5, [2, 3], [4, 6], 28, S("colmeal", "Colmeal Bravo", "Mel Amargo", "pocao", "cuidado", "Saem do toco em bando. Derrube uma leva antes de chegar na outra.")),
  Z("lobo", -322, 326, 20, 7, [2, 2], [4, 6], 26, S("orla", "Orla da Mata", "Dente de Folha", "xp", "cuidado", "Bandos de dois: puxe pela beirada.")),
  Z("javali", -86, 224, 19, 8, [1, 1], [5, 7], 28, S("barreiro", "Barreiro dos Javalis", "Casco Rachado", "pedra", "sozinho", "Javalis um a um, perto da trilha oeste.")),
  Z("javali", 302, 270, 20, 8, [1, 1], [5, 7], 28, S("roca-leste", "Roça do Leste", "Come-Tudo", "ouro", "sozinho", "Campo cercado: dá pra lutar de costas pra cerca.")),
  Z("raposa", 146, 190, 17, 5, [1, 1], [5, 7], 32, S("pasto", "Beira do Pasto", "Rabo Queimado", "ouro", "sozinho", "Poucas, mas a bolsa delas é cheia.")),
  Z("aranha", -388, 256, 17, 6, [1, 1], [5, 7], 30, S("corte", "Corte Novo", "Oito Nós", "essencia", "cuidado", "Teia prende: não fique parado na frente delas.")),
  Z("espinheiro", 380, 208, 18, 7, [1, 1], [6, 8], 34, S("vinhedo", "Vinhedo do Avesso", "Cacho Seco", "equip", "sozinho", "Não andam: escolha a distância e o próximo.")),
  Z("lobo", -168, 140, 18, 6, [2, 2], [6, 8], 26, S("capela", "Capela do Vau", "Coroinha", "xp", "cuidado", "Lobos aos pares, entre os bancos quebrados.")),
  // ---- passando o rio
  Z("lobo", -232, 14, 21, 7, [2, 3], [7, 9], 26, S("varzea", "Várzea dos Lobos", "Sombra do Rio", "xp", "cuidado", "Bandos de dois e três do outro lado da pinguela.")),
  Z("raposa", 112, 48, 17, 6, [1, 1], [7, 9], 32, S("vau", "Vau Velho", "Pé Molhado", "ouro", "sozinho", "Pescam na beira do rio. Encurrale contra a água.")),
  Z("espinheiro", -14, -66, 20, 7, [1, 1], [7, 10], 34, S("espinhal", "Espinhal das Pedras", "Raiz Velha", "essencia", "sozinho", "Não andam: escolha a distância.")),
  Z("vespa-trigal", 312, 14, 18, 6, [2, 3], [7, 9], 28, S("taboal", "Taboal do Lago", "Zumbe-Zumbe", "pocao", "cuidado", "Enxames na beira do lago, de dois e três.")),
  Z("javali", 178, -16, 21, 9, [1, 1], [8, 10], 30, S("colinas", "Colinas do Leste", "Lombo de Pedra", "pedra", "sozinho", "Muitos javalis: o que mais rende pedra.")),
  Z("javali", -378, 10, 18, 7, [1, 2], [8, 10], 30, S("pedreira", "Pedreira Rasa", "Quebra-Marreta", "pedra", "cuidado", "Às vezes vêm dois. O corte da pedra protege as costas.")),
  // ---- matas do meio
  Z("aranha", -344, -108, 19, 7, [1, 2], [8, 10], 30, S("ramada", "Ramada das Teias", "Tecelã Cinza", "essencia", "cuidado", "Saia da linha quando ela levantar as patas.")),
  Z("urso", -100, -152, 19, 6, [1, 1], [9, 11], 38, S("barranco-mel", "Barranco do Mel", "Papa-Colmeia", "equip", "cuidado", "Os ursos mais novos. Um por vez.")),
  Z("lobo", 262, -122, 19, 6, [2, 3], [9, 11], 28, S("vigia", "Pé da Torre", "Sentinela", "xp", "cuidado", "Dormem na sombra da torre, de dois e três.")),
  Z("espinheiro", 66, -164, 19, 7, [1, 1], [9, 11], 34, S("cruzeiro", "Cruzeiro do Norte", "Coroa de Espinho", "essencia", "sozinho", "Cresceram em volta da cruz. Dá pra escolher um por um.")),
  Z("raposa", 156, -218, 18, 6, [1, 1], [9, 11], 32, S("covas", "Covas da Raposa", "Prata Velha", "ouro", "sozinho", "Se fugir pra cova, espere na boca dela.")),
  Z("urso", -186, -232, 21, 7, [1, 1], [10, 12], 40, S("bosque", "Bosque dos Ursos", "Velho Manco", "equip", "cuidado", "Um urso por vez, com poção na mão.")),
  Z("javali", 394, -76, 18, 7, [1, 2], [10, 12], 30, S("penha", "Penha do Leste", "Quebra-Ladeira", "pedra", "cuidado", "Descem a ladeira em linha reta: saia de lado.")),
  Z("aranha", -356, -250, 19, 7, [2, 2], [10, 12], 30, S("sem-trilha", "Mata Sem Trilha", "Fia-Fina", "essencia", "cuidado", "Aos pares. Golpe em área e pé ligeiro.")),
  Z("lobo", 396, -226, 18, 5, [3, 3], [10, 12], 30, S("uivos", "Alto dos Uivos", "Voz Grossa", "xp", "grupo", "Três de cada vez, no aberto. Bom com companhia.")),
  // ---- o norte
  Z("lobo", 298, -332, 19, 6, [3, 3], [11, 13], 30, S("toca", "Beira da Toca", "Garganta Funda", "essencia", "grupo", "Sempre de três em três.")),
  Z("urso", -114, -362, 20, 7, [1, 1], [12, 14], 42, S("fria", "Gruta Fria", "Bafo de Neve", "equip", "cuidado", "Ursos grandes na mata fechada. Limpe um canto e fique nele.")),
  Z("javali", 178, -306, 19, 8, [1, 2], [12, 14], 30, S("lameiro", "Lameiro Grande", "Barro Seco", "pedra", "cuidado", "Os maiores do Vale. A arrancada tonteia: aproveite.")),
  Z("aranha", -276, -384, 19, 7, [2, 2], [12, 14], 30, S("veu", "Véu do Norte", "Noiva Cinza", "essencia", "cuidado", "Teia por toda parte. Lute na clareira.")),
  Z("urso", 8, -388, 22, 9, [1, 1], [13, 15], 42, S("clareira", "Clareira do Urso-Rei", "Pele Grossa", "equip", "cuidado", "Os ursos mais fortes do Vale.")),
  Z("esqueleto", 100, -424, 15, 6, [1, 2], [14, 15], 34, S("cemiterio", "Cemitério sem Portão", "Coveiro de Ossos", "equip", "cuidado", "Levantaram faz pouco. Batem devagar e batem forte.")),
  // raros: um de cada, e demoram pra voltar
  { monster: "orelha-cortada", x: 292, z: -314, radius: 9, groups: 1, groupSize: [1, 1], respawn: 5400, levels: [12, 12] },
  { monster: "presa-de-ferro", x: 190, z: -28, radius: 11, groups: 1, groupSize: [1, 1], respawn: 4200, levels: [11, 11] },
];
// bichos soltos na saída de Tresvias: quem acabou de começar vê o que matar em poucos passos, sem maratona. O CAMPO DO PORTÃO (rato e vespa de
// nível 1, um a um, dos dois lados da estrada) começa logo depois da última casa; dali até ~140 passos o campo segue povoado, cada vez mais
// ralo, e depois quem manda são os spots. Quem é depende do lugar: rato no trigo, vespa na flor, raposa e lobo na mata.
const SOLTO_X = 10, SOLTO_Z = 8, SOLTO_ATE = 140;
function soltos(): SpawnZone[] {
  const l: SpawnZone[] = [], spots = SPAWN_ZONES.filter((q) => q.spot), acaso = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  // campo do portão
  for (let j = 0, z0 = 441; z0 > 392; z0 -= 6, j++)
    for (let i = -5; i <= 5; i++) {
      const x = Math.round(roadX(z0) + (i + (j % 2) / 2) * 7 + (acaso(i + 9, j) - 0.5) * 3), z = Math.round(z0 + (acaso(j, i + 30) - 0.5) * 3);
      if (onRoad(x, z, 1.6) || CASAS.some((c) => Math.abs(x - c.x) < c.W / 2 + 3 && Math.abs(z - c.z) < c.D / 2 + 3)) continue;
      l.push({ monster: z < 432 && acaso(Math.floor(i / 2), j) > 0.62 ? "vespa-trigal" : "ratazana", x, z, radius: 2, groups: 1, groupSize: [1, 1], respawn: 14, levels: z > 415 ? [1, 1] : [1, 2] });
    }
  const portao = l.slice();
  for (let j = 0, z0 = 318; z0 < 462; z0 += SOLTO_Z, j++)
    for (let i = -27; i <= 27; i++) {
      const x = Math.round((i + (j % 2) / 2) * SOLTO_X + (acaso(i, j) - 0.5) * 5), z = Math.round(z0 + (acaso(j, i + 50) - 0.5) * 4), d = Math.hypot(x, z - 455);
      if (d < 26 || d > SOLTO_ATE || (d > 100 && acaso(i, j + 80) < 0.4) || portao.some((q) => Math.hypot(q.x - x, q.z - z) < 8) || fora("vale", x, z) > -7 || onRoad(x, z, 3.5) || deepWater(x, z, 3) || CASAS.some((c) => Math.abs(x - c.x) < 11 && Math.abs(z - c.z) < 10)) continue;
      if (spots.some((q) => Math.hypot(x - q.x, z - q.z) < q.radius + 3)) continue;
      const trigo = WHEAT_FIELDS.some((f) => x > f.x0 - 8 && x < f.x1 + 8 && z > f.z0 - 8 && z < f.z1 + 8), r = acaso(Math.floor(i / 2 + 0.5 * (j % 3)) + 90, Math.floor(j / 2) + 7);
      const lv: P2 = d < 85 ? [1, 2] : [2, 3];
      const quem = trigo ? "ratazana" : forest(x, z) > 0.3 ? (lv[0] < 2 ? "ratazana" : r < 0.5 ? "raposa" : "lobo") : flowersAt(x, z).d > 0.4 ? "vespa-trigal"
        : lv[0] < 2 ? (r < 0.6 ? "ratazana" : "vespa-trigal") : r < 0.35 ? "lobo" : r < 0.6 ? "raposa" : r < 0.8 ? "ratazana" : "vespa-trigal";
      l.push({ monster: quem, x, z, radius: 4, groups: 1, groupSize: d < 60 || quem === "raposa" ? [1, 1] : quem === "vespa-trigal" || quem === "ratazana" ? (lv[0] < 2 ? [1, 2] : [1, 3]) : [1, 2], respawn: 24, levels: lv });
    }
  return l;
}
export const SOLTOS = soltos();
SPAWN_ZONES.push(...SOLTOS);
// todo lugar de caça é um lugar com nome
export const AREAS: Area[] = [...LUGARES_V, ...SPAWN_ZONES.filter((q) => q.spot).map((q) => ({ name: q.spot!.name, x: q.x, z: q.z, r: q.radius + 9 }))];
export function areaAt(x: number, z: number): string {
  let best: Area | null = null, bd = 1e9;
  for (const a of AREAS) {
    const d = Math.hypot(x - a.x, z - a.z) / a.r;
    if (d < 1 && d < bd) {
      bd = d;
      best = a;
    }
  }
  return best ? best.name : "Vale do Trigal";
}


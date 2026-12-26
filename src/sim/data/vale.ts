// Vale do Trigal (níveis 1–15): traçado do mapa em TypeScript puro (sem Three.js), pra ser
// usado tanto pelo desenho quanto, no futuro, pelo servidor (onde dá pra andar, onde nasce o quê).
//
// 320 × 320 m. Norte = −z. Tresvias fica no sul (muralha em z ≈ +162); a estrada principal
// sobe serpenteando até a saída pra Estrada Velha no norte. O Rio Manso corta o vale de oeste
// a leste e deságua no Lago Espelho; quanto mais longe da cidade, mais forte o monstro.

import { CASAS } from "./casas";
import type { Modo, Renda, SpawnZone, Spot } from "./spots";

export const MAP_HALF = 160;
export const WALL_Z = MAP_HALF + 2.2;
export const PLAYER_START = { x: 0, z: 148 };

// ------------------------------------------------------------------ estradas
// estrada principal (sul → norte)
export const roadX = (z: number) => Math.sin(z / 23) * 14 + Math.sin(z / 9) * 3 + Math.sin(z / 4.3) * 0.8;
// ramal leste até o Sítio do Moleiro
const FARM_ROAD = { z0: 96, x1: 84 };
export const farmRoadZ = (x: number) => FARM_ROAD.z0 - (x - roadX(FARM_ROAD.z0)) * 0.22 + Math.sin(x / 11) * 2.5;
// trilha oeste até o Acampamento do Caçador
const CAMP_PATH = { z0: 64, x1: -110 };
export const campPathZ = (x: number) => CAMP_PATH.z0 + Math.sin(x / 9) * 2.2 + (x - roadX(CAMP_PATH.z0)) * -0.1;

export type RoadKind = "road" | "lane" | "path";
// distância até o caminho mais próximo e a meia-largura dele
export function nearestRoad(x: number, z: number): { d: number; w: number; kind: RoadKind } {
  let best = { d: Math.abs(x - roadX(z)), w: 1.9, kind: "road" as RoadKind };
  if (z > WALL_Z + 2 || z < -MAP_HALF - 12) best.d = 99;
  const fx0 = roadX(FARM_ROAD.z0);
  if (x > fx0 && x < FARM_ROAD.x1) {
    const d = Math.abs(z - farmRoadZ(x));
    if (d < best.d) best = { d, w: 1.5, kind: "lane" };
  }
  const cx0 = roadX(CAMP_PATH.z0);
  if (x < cx0 && x > CAMP_PATH.x1) {
    const d = Math.abs(z - campPathZ(x));
    if (d < best.d) best = { d, w: 1.05, kind: "path" };
  }
  return best;
}
export const distToRoad = (x: number, z: number) => {
  const r = nearestRoad(x, z);
  return r.d - r.w + 1.9; // normalizado pra largura da estrada principal (compatível com o código antigo)
};
export const onRoad = (x: number, z: number, pad = 0) => {
  const r = nearestRoad(x, z);
  return r.d < r.w + pad;
};

// ------------------------------------------------------------------ água
export const LAKE = { x: 118, z: 30, r: 21 };
export const riverZ = (x: number) => 22 + Math.sin(x / 31) * 10 + Math.sin(x / 11) * 3;
export const riverW = (x: number) => 3.2 + Math.sin(x / 17) * 0.7;
export const lakeR = (a: number) => LAKE.r + Math.sin(a * 3) * 2.2 + Math.sin(a * 7 + 1) * 1.1;

// ponte: onde a estrada principal cruza o rio (resolvido uma vez)
export const BRIDGE = (() => {
  let z = 20;
  for (let i = 0; i < 40; i++) z = riverZ(roadX(z));
  const x = roadX(z);
  // direção da estrada naquele ponto
  const dx = roadX(z - 0.5) - roadX(z + 0.5);
  const ang = Math.atan2(dx, -1); // rotação em y da estrada
  return { x, z, ang, halfLen: riverW(x) + 2.2, halfW: 1.9 };
})();
// píer de madeira no Lago Espelho (lado sudoeste), saindo da margem pra dentro d'água
export const PIER = (() => {
  const a = 2.4, len = 7;
  const R = lakeR(a);
  const dx = Math.cos(a), dz = Math.sin(a);
  return { x: LAKE.x + dx * (R + 1.0), z: LAKE.z + dz * (R + 1.0), fx: -dx, fz: -dz, ry: Math.atan2(-dx, -dz), len };
})();
export const onPier = (x: number, z: number, pad = 0) => {
  const rx = x - PIER.x, rz = z - PIER.z;
  const t = rx * PIER.fx + rz * PIER.fz, s = rx * PIER.fz - rz * PIER.fx;
  return t > -2 - pad && t < PIER.len - 0.15 + pad && Math.abs(s) < 1.0 + pad;
};
export const onBridge = (x: number, z: number) => Math.abs(z - BRIDGE.z) < BRIDGE.halfLen && Math.abs(x - roadX(z)) < BRIDGE.halfW + 0.2;

// 0 = seco; >0 = água (1 no meio). Também diz se é margem (areia)
// profundidade normalizada (0..1, 1 = 3 m pra dentro) e margem de areia (1 na beira → 0)
export function water(x: number, z: number): { depth: number; bank: number } {
  const w = waterAt(x, z);
  if (w.inside > 0) return { depth: Math.min(1, w.inside / 3), bank: 0 };
  if (w.inside > -1.3) return { depth: 0, bank: 1 + w.inside / 1.3 };
  return { depth: 0, bank: 0 };
}

// Quantos metros pra dentro da água o ponto está (≤ 0 = seco), e se é rio (correnteza) ou lago.
// Até SHALLOW metros é água rasa: dá pra pisar; além disso é funda e bloqueia.
export const SHALLOW = 1.25;
export function waterAt(x: number, z: number): { inside: number; kind: "river" | "lake" | null } {
  let inside = -99, kind: "river" | "lake" | null = null;
  if (x < LAKE.x - 2 && Math.abs(z - 22) < 20) {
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
export const deepWater = (x: number, z: number, pad = 0) => !onBridge(x, z) && !onPier(x, z) && waterAt(x, z).inside > SHALLOW - pad;

// empurra um ponto pra fora da água funda (pra margem mais próxima), deixando ficar no raso
export function pushFromDeepWater(p: { x: number; z: number }) {
  if (onBridge(p.x, p.z) || onPier(p.x, p.z)) return;
  if (p.x < LAKE.x - 2 && Math.abs(p.z - 22) < 20) {
    const zc = riverZ(p.x), lim = riverW(p.x) - SHALLOW;
    const dz = p.z - zc;
    if (Math.abs(dz) < lim) p.z = zc + (dz >= 0 ? lim : -lim);
  }
  const lx = p.x - LAKE.x, lz = p.z - LAKE.z;
  const ld = Math.hypot(lx, lz);
  if (ld < LAKE.r + 6 && ld > 1e-3) {
    const lim = lakeR(Math.atan2(lz, lx)) - SHALLOW;
    if (ld < lim) {
      p.x = LAKE.x + (lx / ld) * lim;
      p.z = LAKE.z + (lz / ld) * lim;
    }
  }
}

// ------------------------------------------------------------------ plantações, praça, floresta
export const WHEAT_FIELDS = [
  { x0: 56, x1: 100, z0: 104, z1: 130 },
  { x0: 92, x1: 126, z0: 64, z1: 90 },
  { x0: 30, x1: 54, z0: 70, z1: 88 },
];
export const inWheat = (x: number, z: number) =>
  WHEAT_FIELDS.some((f) => x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1) && !onRoad(x, z, 1.2);

// cercas dos trigais: uma fila de quadrados em volta de cada campo. `gates` = passagens (lado, onde
// começa, largura); as `broken` são rombos que os javalis abriram.
export type Side = "n" | "s" | "w" | "e";
export const FIELD_GATES: { gates: [Side, number, number][]; broken: [Side, number, number][] }[] = [
  { gates: [["n", 90, 3], ["w", 115, 3], ["s", 70, 3]], broken: [["e", 120, 3], ["n", 64, 3], ["s", 92, 4]] },
  { gates: [["w", 78, 3], ["s", 108, 3]], broken: [["n", 104, 4], ["e", 74, 3]] },
  { gates: [["s", 40, 3], ["w", 78, 3]], broken: [["n", 44, 3], ["e", 80, 3]] },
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

export const FARM = { x: 84, z: 94 }; // casa do moleiro; o moinho fica ao lado
export const MILL = { x: 104, z: 98 };
export const CAMP = { x: -112, z: 60 };
export const STONES = { x: -8, z: -40 };
export const NORTH_EXIT = { x: roadX(-152), z: -152 };

// marcos do vale (posições fixas; o desenho fica em game/village.ts)
export const LANDMARKS = {
  statue: [6.5, 130] as [number, number], // estátua do primeiro rei, na saída da feira
  oak: [-31, 92] as [number, number], // Carvalho Ancião
  hut: [91, 50] as [number, number], // cabana do pescador
  fall: [-149, riverZ(-149)] as [number, number], // cachoeira na nascente do Rio Manso
  tower: [78, -38] as [number, number], // torre de vigia em ruínas
  bearCave: [30, -146] as [number, number],
  wolfDen: [101, -127] as [number, number],
  pen: [70, 63, 9, 6] as [number, number, number, number], // pasto das ovelhas (x, z, meia-largura, meia-profundidade)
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
  P(-27, 114, 8.5, 6.2, 2.7, 0.5),
  P(35, 101, 11, 7.5, 3.0, 1.5),
  P(-50, 45, 14, 9, 3.0, 1.2),
  P(-53, 42.5, 6.5, 4.2, 2.3, 0.9),
  P(30, 55, 9, 7, 2.8, 2.8),
  P(38, -31, 15, 11, 3.2, 0.9),
  P(35, -34, 7, 5, 2.4, 1.3),
  P(-76, -45, 17, 11, 3.2, 1.4),
  P(20, -70, 9.5, 7, 2.8, 2.4),
  P(-69, 95, 10, 7, 2.8, 0.2),
];

// calçamento: inteiro dentro da feira, rareando até uns 40 m do portão
export const paved = (_x: number, z: number) => Math.max(0, Math.min(1, (z - 112) / 16));
// terra pisada: terreiros e o caminho de cada porta até a estrada
export function yard(x: number, z: number): number {
  let k = 0;
  // arrabalde: terreiro na frente de cada porta e o caminho dela até a estrada
  if (z > 112 && Math.abs(x) < 56)
    for (const c of CASAS) {
      if (c.z < 112) continue;
      const hx = c.porta, sg = Math.sign(hx), fz = c.z + c.D / 2 + 1.5, t = Math.max(0, Math.min(1, (x - hx) / (roadX(fz) - hx)));
      k = Math.max(k, 1 - Math.hypot((x - hx) / (c.W * 0.62), (z - fz) / 2.2), 1 - Math.abs(z - fz - Math.sin(x * 0.5 + sg) * 0.4) / 1.3 - (t <= 0 ? 1 : 0));
    }
  // Recanto das Ervas: a frente das duas casas, a saída pra trilha e o corredor dos canteiros
  if (Math.abs(x + 78) < 20 && Math.abs(z - 63) < 14)
    k = Math.max(k, 1 - Math.hypot((x + 75.5) / 11.5, (z - 64.6) / 2.4), z > 64 && z < 73 ? 1 - Math.abs(x + 75 - Math.sin(z * 0.6) * 0.5) / 1.4 : 0, z > 53 && z < 66 ? 1 - Math.abs(x + 88.7 - Math.sin(z * 0.7) * 0.3) / 1.2 : 0);
  k = Math.max(k, 1 - Math.hypot((x - FARM.x) / 8, (z - FARM.z - 6) / 3.4), 1 - Math.hypot(x - MILL.x, z - MILL.z - 1) / 5, 1 - Math.hypot(x - CAMP.x, z - CAMP.z) / 7);
  return Math.max(0, k);
}
// calçada: em frente ao portão e na praça da feira inteira
export const plaza = (x: number, z: number) => Math.max(0, 1 - Math.hypot(x * 0.8, (z - WALL_Z) * 1.1) / 9, Math.min(1, 1.35 - Math.hypot((x - 1) / 13.5, (z - 145.5) / 8)));
export const FOUNTAIN: [number, number] = [-6, 144];

// densidade de floresta 0..1 (onde as árvores nascem e o chão escurece)
function hashNoise(x: number, z: number) {
  const s = Math.sin(x * 0.113 + z * 0.071) * Math.cos(x * 0.051 - z * 0.093) + Math.sin(x * 0.031 + z * 0.047) * 0.6;
  return s * 0.5 + 0.5;
}
export function forest(x: number, z: number): number {
  let f = 0;
  // mata fechada a oeste e ao norte, e o Bosque dos Ursos
  f = Math.max(f, smooth((-88 - x) / 16));
  f = Math.max(f, smooth((-118 - z) / 18));
  f = Math.max(f, smooth(1 - Math.hypot((x + 45) / 48, (z + 82) / 34)));
  f = Math.max(f, smooth(1 - Math.hypot((x - 82) / 34, (z + 112) / 26)) * 0.85);
  // poucos bosquetes espalhados pelos campos (campo aberto é campo aberto, como nos MMOs antigos)
  f = Math.max(f, smooth((hashNoise(x, z) - 0.8) * 5) * 0.75);
  // borda do mapa sempre fechada (menos a muralha ao sul)
  if (z < WALL_Z - 10) f = Math.max(f, smooth((Math.max(Math.abs(x), -z) - (MAP_HALF - 10)) / 6));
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
export function biome(x: number, z: number): Biome {
  const wob = (hashNoise(x * 2.3 + 40, z * 2.3 - 20) - 0.5) * 0.35;
  const blob = (cx: number, cz: number, rx: number, rz: number) => smooth((1.25 + wob - Math.hypot((x - cx) / rx, (z - cz) / rz)) / 0.5);
  return {
    autumn: Math.max(blob(-108, 108, 40, 46), blob(12, -130, 34, 26) * 0.9),
    dark: blob(-48, -84, 52, 40),
    dry: Math.max(blob(62, -16, 40, 30), blob(38, 128, 14, 12) * 0.4),
    lush: Math.max(blob(LAKE.x, LAKE.z, 38, 34), blob(-60, 20, 30, 16) * 0.6),
    waste: blob(90, -114, 28, 24),
  };
}
// canteiros naturais de flores: densidade e espécie (0 margarida, 1 papoula, 2 lavanda, 3 mista)
export function flowersAt(x: number, z: number): { d: number; kind: number } {
  const n = hashNoise(x * 3.1 + 11, z * 3.1 - 47) * 0.6 + hashNoise(x * 7.7 - 5, z * 7.7 + 31) * 0.4;
  const near = (cx: number, cz: number, r: number) => smooth((r - Math.hypot(x - cx, z - cz)) / (r * 0.5));
  const lav = Math.max(near(-52, 122, 32), near(-8, -58, 20)), pop = Math.max(near(58, -18, 36), near(22, 100, 20)), mix = near(LAKE.x - 12, LAKE.z + 10, 42);
  const kind = lav > 0.15 && lav >= pop && lav >= mix ? 2 : pop > 0.15 && pop >= mix ? 1 : mix > 0.1 ? 3 : hashNoise(x * 0.9, z * 0.9) > 0.5 ? 0 : 3;
  const boost = Math.max(lav, pop, mix * 0.6);
  return { d: smooth((n - 0.62 + boost * 0.2) * 4) * (0.35 + boost * 0.55), kind };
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
export const AREAS: Area[] = [
  { name: "Portão de Tresvias", x: 0, z: 150, r: 36 },
  { name: "Campina dos Lobos", x: -45, z: 118, r: 28 },
  { name: "Sítio do Moleiro", x: 88, z: 98, r: 40 },
  { name: "Orla da Mata", x: -100, z: 102, r: 30 },
  { name: "Acampamento do Caçador", x: CAMP.x, z: CAMP.z, r: 16 },
  { name: "Recanto das Ervas", x: -76, z: 61, r: 17 },
  { name: "Ponte do Rio Manso", x: BRIDGE.x, z: BRIDGE.z, r: 14 },
  { name: "Lago Espelho", x: LAKE.x, z: LAKE.z, r: 32 },
  { name: "Colinas do Leste", x: 60, z: -14, r: 34 },
  { name: "Pedras Antigas", x: STONES.x, z: STONES.z, r: 16 },
  { name: "Bosque dos Ursos", x: -45, z: -82, r: 36 },
  { name: "Clareira do Urso-Rei", x: 12, z: -128, r: 26 },
  { name: "Carvalho Ancião", x: LANDMARKS.oak[0], z: LANDMARKS.oak[1], r: 13 },
  { name: "Queda do Rio Manso", x: LANDMARKS.fall[0] + 6, z: LANDMARKS.fall[1], r: 18 },
  { name: "Torre de Vigia", x: LANDMARKS.tower[0], z: LANDMARKS.tower[1], r: 14 },
  { name: "Toca da Alcateia", x: 88, z: -112, r: 28 },
  { name: "Saída para a Estrada Velha", x: NORTH_EXIT.x, z: NORTH_EXIT.z, r: 16 },
];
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

// ------------------------------------------------------------------ zonas de monstros
export type { SpawnZone };
const S = (id: string, name: string, lider: string, renda: Renda, modo: Modo, dica: string): Spot => ({ id, name, lider, renda, modo, dica });
export const SPAWN_ZONES: SpawnZone[] = [
  // perto da cidade (sul do rio)
  { monster: "lobo", x: -45, z: 118, radius: 15, groups: 6, groupSize: [1, 2], respawn: 24, levels: [2, 4], spot: S("campina", "Campina dos Lobos", "Pata Branca", "xp", "sozinho", "Lobos de um ou dois. O melhor lugar pra começar.") },
  { monster: "lobo", x: 63, z: 141, radius: 11, groups: 4, groupSize: [1, 2], respawn: 24, levels: [2, 4], spot: S("beira-muro", "Beira do Muro", "Uivo Rouco", "pocao", "sozinho", "Atrás das últimas casas, perto do portão: morreu, voltou.") },
  { monster: "javali", x: 78, z: 112, radius: 18, groups: 8, groupSize: [1, 1], respawn: 28, levels: [5, 7], spot: S("trigal-pisado", "Trigal Pisado", "Focinho Torto", "ouro", "sozinho", "Javalis um a um, dentro da plantação.") },
  { monster: "lobo", x: -96, z: 96, radius: 15, groups: 5, groupSize: [2, 3], respawn: 26, levels: [4, 6], spot: S("orla", "Orla da Mata", "Dente de Folha", "xp", "cuidado", "Bandos de dois e três: puxe pela beirada.") },
  { monster: "javali", x: -22, z: 62, radius: 13, groups: 5, groupSize: [1, 1], respawn: 28, levels: [6, 8], spot: S("barreiro", "Barreiro dos Javalis", "Casco Rachado", "pedra", "sozinho", "Javalis um a um, perto da trilha oeste.") },
  { monster: "javali", x: 106, z: 74, radius: 14, groups: 5, groupSize: [1, 1], respawn: 28, levels: [6, 8], spot: S("roca-leste", "Roça do Leste", "Come-Tudo", "ouro", "sozinho", "Campo cercado: dá pra lutar de costas pra cerca.") },
  // norte do rio
  { monster: "lobo", x: -72, z: -18, radius: 15, groups: 5, groupSize: [2, 3], respawn: 26, levels: [7, 9], spot: S("varzea", "Várzea dos Lobos", "Sombra do Rio", "xp", "cuidado", "Bandos de dois e três do outro lado do rio.") },
  { monster: "javali", x: 60, z: -14, radius: 16, groups: 7, groupSize: [1, 1], respawn: 30, levels: [8, 10], spot: S("colinas", "Colinas do Leste", "Lombo de Pedra", "pedra", "sozinho", "Muitos javalis: o que mais rende pedra.") },
  { monster: "urso", x: -45, z: -82, radius: 16, groups: 6, groupSize: [1, 1], respawn: 40, levels: [10, 12], spot: S("bosque", "Bosque dos Ursos", "Velho Manco", "equip", "cuidado", "Um urso por vez, com poção na mão.") },
  { monster: "lobo", x: 88, z: -112, radius: 13, groups: 4, groupSize: [3, 3], respawn: 30, levels: [9, 11], spot: S("toca", "Beira da Toca", "Garganta Funda", "essencia", "grupo", "Sempre de três em três.") },
  { monster: "urso", x: 12, z: -128, radius: 17, groups: 7, groupSize: [1, 1], respawn: 42, levels: [12, 15], spot: S("clareira", "Clareira do Urso-Rei", "Pele Grossa", "equip", "cuidado", "Os ursos mais fortes do Vale.") },
  // vespas nos campos, raposas perto dos sítios, espinheiros na beira do mato
  { monster: "vespa-trigal", x: 20, z: 104, radius: 12, groups: 3, groupSize: [2, 3], respawn: 28, levels: [2, 4], spot: S("canteiro", "Canteiro das Vespas", "Rainha do Canteiro", "pocao", "sozinho", "Pequenas e muitas: golpe em área rende.") },
  { monster: "raposa", x: -53, z: 86, radius: 13, groups: 4, groupSize: [1, 1], respawn: 34, levels: [3, 6], spot: S("galinheiro", "Trilha das Raposas", "Ligeira", "ouro", "sozinho", "Fogem quando apanham: corte o caminho.") },
  { monster: "raposa", x: 52, z: 44, radius: 12, groups: 3, groupSize: [1, 1], respawn: 34, levels: [5, 7], spot: S("pasto", "Beira do Pasto", "Rabo Queimado", "ouro", "sozinho", "Poucas, mas a bolsa delas é cheia.") },
  { monster: "espinheiro", x: 12, z: -44, radius: 16, groups: 5, groupSize: [1, 1], respawn: 36, levels: [7, 10], spot: S("espinhal", "Espinhal das Pedras", "Raiz Velha", "essencia", "sozinho", "Não andam: escolha a distância.") },
  // raros: um de cada, e demoram pra voltar
  { monster: "orelha-cortada", x: 88, z: -104, radius: 9, groups: 1, groupSize: [1, 1], respawn: 5400, levels: [12, 12] },
  { monster: "presa-de-ferro", x: 66, z: -20, radius: 11, groups: 1, groupSize: [1, 1], respawn: 4200, levels: [11, 11] },
];

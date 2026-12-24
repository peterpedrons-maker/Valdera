// Estrada Velha (níveis 12–20): traçado do mapa em TypeScript puro. 260 × 260 m, ao norte do Vale, na mesma malha
// de quadrados: o meio fica em (0, −420). Nas contas daqui, `lz` = z local (sul = +130, por onde se chega do Vale;
// norte = −130). A estrada calçada do império corta o mapa ao meio; duas voltas de carroça saem da Encruzilhada da
// Forca, uma pro oeste (caravana, canil, forte de Varro) e outra pro leste (olaria, aqueduto, acampamento).
import type { Modo, Renda, SpawnZone, Spot } from "./spots";
import { NORTH_EXIT, roadX, type Area, type Biome, type Plateau, type RoadKind } from "./vale";

export const EZ = -420; // z do meio do mapa
export const EHALF = 130;
export const naEstrada = (z: number) => z < -200;

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};
function hashNoise(x: number, z: number) {
  const s = Math.sin(x * 0.113 + z * 0.071) * Math.cos(x * 0.051 - z * 0.093) + Math.sin(x * 0.031 + z * 0.047) * 0.6;
  return s * 0.5 + 0.5;
}

// ------------------------------------------------------------------ caminhos
export const estradaX = (lz: number) => Math.sin(lz / 37) * 16 + Math.sin(lz / 13) * 3;
type P2 = [number, number];
const R = (lz: number): P2 => [estradaX(lz), lz];
export const VOLTAS: { kind: RoadKind; w: number; p: P2[] }[] = [
  { kind: "lane", w: 1.35, p: [R(44), [-20, 43], [-40, 38], [-58, 34], [-76, 26], [-88, 8], [-94, -6], [-92, -30], [-86, -50], [-83, -72], [-84, -94]] },
  { kind: "lane", w: 1.35, p: [R(44), [26, 47], [46, 46], [66, 46], [80, 38], [90, 22], [88, 8], [74, -3], [66, -18], [60, -40], [50, -58], [46, -72]] },
  { kind: "path", w: 1, p: [R(92), [-14, 92], [-30, 93], [-46, 89], [-60, 87]] }, // Posto → Vala dos Ossos
  { kind: "path", w: 1, p: [R(92), [26, 91], [42, 91], [56, 91], [68, 97], [79, 103]] }, // Posto → Pasto e celeiro
  { kind: "path", w: 1.1, p: [[-77, 27], [-87, 36], [-97, 47], [-104, 57], [-108, 61]] }, // volta do oeste → Mina do Corvo: por aqui descia o minério
  { kind: "path", w: 1, p: [R(-66), [-26, -68], [-42, -70]] }, // estrada → Curral
  { kind: "path", w: 1, p: [[-62, -78], [-74, -78], [-83, -76]] }, // Curral → volta do oeste
  { kind: "path", w: 1, p: [[62, -36], [74, -44], [86, -50], [92, -54]] }, // volta do leste → Ninho Alto
];
// distância até a borda da volta mais perto, em quadradinhos de meio metro (só marca em volta de cada trecho)
const DN = EHALF * 4;
const dist = new Float32Array(DN * DN).fill(9), tipo = new Uint8Array(DN * DN);
VOLTAS.forEach((v, vi) => {
  // curva suave pelos pontos
  const pts: P2[] = [], p = v.p, g = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))];
  for (let i = 0; i < p.length - 1; i++)
    for (let k = 0; k < 14; k++) {
      const t = k / 14, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
      const q = (n: 0 | 1) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t);
      pts.push([q(0), q(1)]);
    }
  pts.push(p[p.length - 1]);
  for (let s = 0; s < pts.length - 1; s++) {
    const [ax, az] = pts[s], [bx, bz] = pts[s + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
    for (let j = Math.max(0, Math.floor((Math.min(az, bz) - 8 + EHALF) * 2)); j < Math.min(DN, (Math.max(az, bz) + 8 + EHALF) * 2); j++)
      for (let i = Math.max(0, Math.floor((Math.min(ax, bx) - 8 + EHALF) * 2)); i < Math.min(DN, (Math.max(ax, bx) + 8 + EHALF) * 2); i++) {
        const x = i / 2 - EHALF, z = j / 2 - EHALF, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
        const d = Math.hypot(x - ax - dx * t, z - az - dz * t) - v.w;
        if (d < dist[j * DN + i]) (dist[j * DN + i] = d), (tipo[j * DN + i] = vi);
      }
  }
});
export function caminho(x: number, z: number): { d: number; w: number; kind: RoadKind } {
  const lz = z - EZ, best = { d: Math.abs(x - estradaX(lz)) * 0.93, w: 2.3, kind: "road" as RoadKind };
  const fx = (x + EHALF) * 2, fz = (lz + EHALF) * 2;
  if (fx < 0 || fz < 0 || fx >= DN - 1 || fz >= DN - 1) return best;
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, o = j * DN + i;
  const d = (dist[o] * (1 - u) + dist[o + 1] * u) * (1 - v) + (dist[o + DN] * (1 - u) + dist[o + DN + 1] * u) * v;
  if (d < best.d - best.w) {
    const q = VOLTAS[tipo[o]];
    return { d: Math.max(0, d + q.w), w: q.w, kind: q.kind };
  }
  return best;
}
export const noCaminho = (x: number, z: number, pad = 0) => {
  const r = caminho(x, z);
  return r.d < r.w + pad;
};

// ------------------------------------------------------------------ leito seco do ribeirão (corta de oeste a leste)
export const leitoZ = (x: number) => 14 + Math.sin(x / 26) * 9 + Math.sin(x / 9) * 2.5;
export const LEITO_W = 4.4;
// 1 no meio do leito → 0 na beira; a estrada passa por cima, no aterro
export const leito = (x: number, lz: number) => Math.max(0, 1 - Math.abs(lz - leitoZ(x)) / (LEITO_W + Math.sin(x / 5) * 0.6));
export const ATERRO = (() => {
  let z = 14;
  for (let i = 0; i < 40; i++) z = leitoZ(estradaX(z));
  return { x: estradaX(z), z, r: 7 }; // onde a estrada cruza o leito (z local)
})();

// ------------------------------------------------------------------ relevo próprio (a mesma conta em GLSL: terrain.ts)
// trechos planos: x, z local, raio plano, raio em que o relevo volta inteiro
export const PLANOS: [number, number, number, number][] = [[2, 97, 21, 38], [-84, -106, 16, 27], [44, -78, 12, 21], [-13, -31, 9, 18], [64, -4, 13, 21], [-44, -70, 12, 20], [10, 44, 9, 17]];
const P = (x: number, lz: number, rx: number, rz: number, h: number, dir: number): Plateau => ({ x, z: lz + EZ, rx, rz, h, dx: Math.cos(dir), dz: Math.sin(dir) });
export const BARRANCOS: Plateau[] = [
  P(101, -65, 17, 14, 3.4, 2.5), // Ninho Alto
  P(95, -77, 9, 5, 2.6, 1.9),
  P(-40, 66, 12, 7, 2.8, 1.2),
  P(28, 68, 10, 6.5, 2.7, 2.2),
  P(32, -10, 11, 6, 2.8, 0.4),
  P(-44, -22, 14, 10, 3.2, 0.7),
  P(-47, -25, 6, 4.6, 2.4, 1.0),
  P(28, -46, 9, 7, 2.8, 2.6),
  P(-36, -101, 11, 7, 3.0, 1.3),
  P(92, -108, 12, 8, 3.0, 2.0),
];

// ------------------------------------------------------------------ lugares
export const POSTO = { x: 2, z: 97 + EZ }; // meio do acampamento da milícia
export const CHEGADA: [number, number] = [Math.round(estradaX(122)), 122 + EZ]; // vindo do Vale
export const POSTO_VOLTA: [number, number] = [5, 101 + EZ]; // onde se acorda depois de morrer aqui
export const SAIDA_VALE: [number, number] = [Math.round(roadX(-148)), -148]; // vindo da Estrada, no Vale
// quadrados que levam de um mapa ao outro
export function passagem(x: number, z: number): { to: [number, number]; map: "vale" | "estrada" } | null {
  if (z <= NORTH_EXIT.z - 4 && z >= NORTH_EXIT.z - 7 && Math.abs(x - roadX(z)) < 3.4) return { to: CHEGADA, map: "estrada" };
  if (z >= 126 + EZ && z <= 129 + EZ && Math.abs(x - estradaX(z - EZ)) < 3.6) return { to: SAIDA_VALE, map: "vale" };
  return null;
}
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
  norte: [estradaX(-124), -124] as P2, // desabamento: o Morro dos Ogros vem depois
};
// chão limpo em volta das construções (x, z local, raio): sem árvore nem pedra
export const LIMPO: [number, number, number][] = [
  [2, 97, 23], [4, 51, 7], [-70, 34, 11], [64, -4, 15], [-92, -22, 13], [-14, -30, 12], [104, -65, 6], [-44, -70, 14], [44, -78, 15], [-84, -106, 20], [80, 98, 13], [-104, 55, 12], [19, 31, 4], [estradaX(-124), -124, 9],
  [70, 38, 5], [80, 43, 5], [90, 48, 5], [100, 52, 5], [ATERRO.x, ATERRO.z, 8],
];

export function terreiro(x: number, z: number): number {
  const lz = z - EZ, c = (cx: number, cz: number, rx: number, rz = rx) => 1 - Math.hypot((x - cx) / rx, (lz - cz) / rz);
  return Math.max(0, c(2, 98, 19, 14) * 1.2, c(-70, 34, 9) * 0.8, c(64, -4, 13) * 1.1, c(-92, -22, 11) * 1.1, c(-13, -30, 9), c(-44, -70, 11) * 1.2, c(44, -78, 12) * 1.2, c(-84, -108, 17, 15) * 1.2, c(6, 50, 6), c(80, 101, 5, 4), c(-105, 58, 8, 6) * 1.1, c(19, 31, 4));
}
// a estrada do império: laje quase inteira no Posto, aos pedaços pelo resto
export const lajes = (x: number, z: number) => {
  if (Math.abs(x - estradaX(z - EZ)) > 3) return 0;
  return z - EZ > 84 ? 0.85 : 0.4 + 0.3 * hashNoise(x * 3 + 9, z * 1.7);
};
export function mata(x: number, z: number): number {
  const lz = z - EZ, blob = (cx: number, cz: number, rx: number, rz: number) => smooth(1.15 - Math.hypot((x - cx) / rx, (lz - cz) / rz));
  let f = Math.max(
    blob(-104, 78, 34, 34), blob(-20, 66, 24, 12) * 0.7, blob(-112, 10, 22, 40), blob(-58, -46, 22, 14) * 0.85, blob(-110, -72, 20, 32), blob(-14, -108, 34, 20),
    blob(108, -20, 20, 26) * 0.7, blob(78, -112, 40, 20) * 0.7, blob(112, 104, 24, 26) * 0.8, blob(30, 118, 30, 12) * 0.6);
  f = Math.max(f, smooth((hashNoise(x + 31, z) - 0.84) * 5) * 0.6);
  return Math.max(f, smooth((Math.max(Math.abs(x), Math.abs(lz)) - (EHALF - 11)) / 6));
}
// árvore sozinha só onde alguma coisa explica: na beira do ribeirão (a raiz ainda acha água) e na estrada, em
// fila, plantada pra dar sombra a quem viaja. Fora disso, ou é mata ou é campo aberto.
export function arvoreSo(x: number, z: number): number {
  const lz = z - EZ, m = Math.abs(lz - leitoZ(x)) - LEITO_W, d = Math.abs(x - estradaX(lz));
  if (m > 0.6 && m < 4) return 0.16;
  return d > 4 && d < 5.6 && Math.round(lz) % 9 === 0 && lz < 80 ? 0.8 : 0;
}
// cada pedaço com a sua cara: oeste de outono, meio dourado e seco, terra batida onde a quadrilha mora
export function bioma(x: number, z: number): Biome {
  const lz = z - EZ, wob = (hashNoise(x * 2.3 + 40, z * 2.3 - 20) - 0.5) * 0.35;
  const blob = (cx: number, cz: number, rx: number, rz: number) => smooth((1.25 + wob - Math.hypot((x - cx) / rx, (lz - cz) / rz)) / 0.5);
  const waste = Math.max(blob(-70, 34, 15, 12), blob(64, -4, 20, 15), blob(44, -78, 20, 16), blob(-84, -106, 26, 22), blob(-92, -22, 15, 14) * 0.8, blob(104, -66, 18, 16) * 0.7, blob(-62, 88, 14, 11) * 0.6);
  const autumn = Math.max(blob(-100, 74, 46, 40), blob(-110, 0, 34, 46), blob(-60, -48, 32, 22), blob(-20, -110, 44, 26) * 0.9);
  return { autumn, dark: blob(90, -112, 50, 22) * 0.8, dry: Math.max(0.2, 0.78 + wob - autumn * 0.5), lush: 0, waste };
}
// flores: papoula no trigo selvagem do meio, lavanda na encosta de leste
export function flores(x: number, z: number): { d: number; kind: number } {
  const lz = z - EZ, n = hashNoise(x * 3.1 + 11, z * 3.1 - 47) * 0.6 + hashNoise(x * 7.7 - 5, z * 7.7 + 31) * 0.4;
  const near = (cx: number, cz: number, r: number) => smooth((r - Math.hypot(x - cx, lz - cz)) / (r * 0.5));
  const lav = Math.max(near(92, 70, 26), near(20, -8, 18)), pop = Math.max(near(-34, 50, 22), near(28, -100, 20), near(48, 100, 18));
  return { d: smooth((n - 0.68 + Math.max(lav, pop) * 0.24) * 4) * (0.2 + Math.max(lav, pop) * 0.6), kind: lav >= pop && lav > 0.1 ? 2 : pop > 0.1 ? 1 : 0 };
}

export const LUGARES: Area[] = (
  [
    ["Posto da Estrada", 2, 98, 22], ["Vala dos Ossos", -62, 88, 19], ["Pasto Abandonado", 58, 94, 19], ["Celeiro Abandonado", 80, 98, 11], ["Encruzilhada da Forca", 10, 45, 17], ["Arcos Partidos", 86, 46, 22],
    ["Caravana Queimada", -70, 34, 18], ["Mina do Corvo", -108, 54, 11], ["Aterro do Ribeirão Seco", ATERRO.x, ATERRO.z, 11], ["Olaria Velha", 64, -4, 19], ["Canil", -92, -22, 18], ["Pedágio", -13, -31, 18],
    ["Ninho Alto", 101, -64, 19], ["Curral dos Roubados", -44, -70, 17], ["Acampamento da Quadrilha", 44, -78, 19], ["Forte de Varro", -84, -106, 23], ["Desabamento", estradaX(-124), -122, 12],
  ] as [string, number, number, number][]
).map(([name, x, z, r]) => ({ name, x, z: z + EZ, r }));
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
export const ESTRADA_ZONES: SpawnZone[] = [
  Z(-62, 88, 14, 6, [12, 13], 26, S("vala", "Vala dos Ossos", "Rói-Osso", "xp", "cuidado", "Cães de três em três. Golpe em área rende muito aqui."), ["cao-selvagem", 3]),
  Z(54, 94, 14, 7, [12, 14], 24, S("pasto-velho", "Pasto Abandonado", "Coice-Certo", "ouro", "sozinho", "Mulas uma a uma, com o alforje ainda cheio."), ["mula", 1]),
  Z(86, 47, 15, 6, [13, 15], 26, S("arcos", "Arcos Partidos", "Asa Rasgada", "essencia", "sozinho", "Gaviões aos pares. Saia da linha do mergulho."), ["gaviao-estrada", 2]),
  Z(10, 43, 14, 6, [14, 15], 28, S("forca", "Encruzilhada da Forca", "Cordel", "pedra", "cuidado", "Bandidos aos pares, no caminho de tudo."), ["bandido", 2]),
  Z(-70, 34, 14, 6, [14, 16], 30, S("caravana", "Caravana Queimada", "Brasão Queimado", "ouro", "grupo", "Dois na faca e um na besta. Derrube o besteiro primeiro."), ["bandido", 2], ["besteiro-bandido", 1]),
  Z(64, -4, 14, 6, [15, 17], 28, S("olaria", "Olaria Velha", "Mão de Barro", "essencia", "cuidado", "Batedores aos pares: jogam areia nos olhos."), ["batedor-bandido", 2]),
  Z(-92, -22, 13, 6, [16, 17], 30, S("canil", "Canil", "Corrente Solta", "xp", "grupo", "Quatro cães e quem solta eles. Muita experiência pra quem aguenta."), ["cao-selvagem", 4], ["batedor-bandido", 1]),
  Z(-13, -31, 14, 6, [16, 18], 30, S("pedagio", "Pedágio", "Cobrador", "equip", "grupo", "A cancela da quadrilha. Eles tomam o que você quer vestir."), ["bandido", 2], ["besteiro-bandido", 1]),
  Z(101, -64, 12, 6, [17, 18], 28, S("ninho", "Ninho Alto", "Rainha do Penhasco", "essencia", "cuidado", "Gaviões de três em três, em cima do barranco."), ["gaviao-estrada", 3]),
  Z(-44, -70, 13, 6, [17, 19], 28, S("curral", "Curral dos Roubados", "Três Coices", "pedra", "cuidado", "Mulas aos pares: não fique de costas pra cerca."), ["mula", 2]),
  Z(44, -78, 14, 7, [17, 19], 32, S("quadrilha", "Acampamento da Quadrilha", "Segundo de Varro", "equip", "grupo", "Bando completo. O melhor lugar da Estrada pra equipamento."), ["bandido", 2], ["besteiro-bandido", 1], ["batedor-bandido", 1]),
  Z(-84, -98, 13, 6, [18, 20], 32, S("forte", "Portas do Forte", "Guarda-Chaves", "ouro", "grupo", "A guarda de Varro. O dono da casa está lá dentro."), ["bandido", 3], ["besteiro-bandido", 2]),
  // o chefe e os dois raros
  { monster: "varro", x: -84, z: -113 + EZ, radius: 1, groups: 1, groupSize: [1, 1], respawn: 900, levels: [20, 20] },
  { monster: "ze-tres-dedos", x: 6, z: -62 + EZ, radius: 10, groups: 1, groupSize: [1, 1], respawn: 4200, levels: [19, 19] },
  { monster: "mula-sem-dono", x: 50, z: 116 + EZ, radius: 8, groups: 1, groupSize: [1, 1], respawn: 4800, levels: [19, 19] },
];

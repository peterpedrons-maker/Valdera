// Relevo dos mapas ao ar livre. Vale do Trigal: morros suaves, encostas subindo nas bordas (o vale fica cercado) e
// trechos planos onde precisa (água, muralha, sítio, acampamento, Pedras Antigas).
//
// A lógica do jogo continua num plano (y = altura acima do chão): o relevo é só uma altura somada
// na hora de desenhar — no shader (toda malha sobe/desce com o chão embaixo dela) e no que é
// posicionado em JS (câmera, nomes, números de dano). Por isso a mesma função existe em
// TypeScript aqui e, na placa de vídeo, como mapa de alturas tirado daqui (game/relevo.ts).

import { CAVERNA_X, MEIO, ORDEM, faixaDe } from "./data/faixas";
import { fora, serra } from "./data/contornos";
import { CIDADE_Z, LAKE, PLANOS_V, PLATEAUS, riverW, riverZ, type Plateau } from "./data/vale";
import { AHALF, AZ, BARRANCOS_A, OESTE_A, PLANOS_A, altaX, naAltamonte } from "./data/altamonte";
import { BARRANCOS_N, NHALF, NZ, PLANOS_N, noPasso, passoX, patamar } from "./data/passo";
import { BARRANCOS_K, DESCE, KHALF, KZ, PLANOS_K, fundo as leitoSeco, gargX, naGarganta } from "./data/garganta";
import { BARRANCOS_S, LESTE_S, PLANOS_S, SHALF, SUL_X, SZ, fundo, naSalinas } from "./data/salinas";
import { BARRANCOS_H, HHALF, HZ, NORTE_H, PLANOS_H, cova, naFloresta, picadaX } from "./data/floresta";
import { BARRANCOS_G, GHALF, GZ, OESTE_G, PLANOS_G, ferroX, naFerrovale } from "./data/ferrovale";
import { BARRANCOS_B, BHALF, BZ, LAGOA, LESTE_B, NORTE_B, OESTE, PLANOS_B, naBaixada } from "./data/baixada";
import { BARRANCOS_D, DHALF, DZ, NORTE_D, OESTE_D, PLANOS_D, breuX, naBreu } from "./data/breu";
import { BARRANCOS_F, FHALF, FZ, NORTE_F, PLANOS_F, BEIRA, agua, umido, canalX, naBrejo } from "./data/brejo";
import { ATERRO, BARRANCOS, EHALF, EZ, LEITO_W, LESTE, PLANOS, estradaX, leitoZ, naEstrada } from "./data/estrada";
import { BARRANCOS_M, MHALF, MZ, PLANOS_M, morroX, naMorro } from "./data/morro";

const ss = (a: number, b: number, t: number) => {
  const c = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return c * c * (3 - 2 * c);
};

// barranco: `f` = metros pra dentro da borda (contorno irregular), `w` = meia-largura do degrau
// (quase vertical no paredão, comprida na rampa) — a mesma conta existe em GLSL no game/relevo.ts
// os barrancos de cada mapa. É Record de propósito: mapa novo sem a sua linha não compila (Salinas e Passo já ficaram de fora uma vez)
const BARRANCO_POR: Record<keyof typeof MEIO, Plateau[]> = {
  vale: PLATEAUS, estrada: BARRANCOS, morro: BARRANCOS_M, baixada: BARRANCOS_B, breu: BARRANCOS_D, brejo: BARRANCOS_F,
  altamonte: BARRANCOS_A, ferrovale: BARRANCOS_G, floresta: BARRANCOS_H, salinas: BARRANCOS_S, passo: BARRANCOS_N, garganta: BARRANCOS_K,
};
const BARRANCO_DE = ORDEM.map((m) => BARRANCO_POR[m]);
export function plateauAt(p: Plateau, x: number, z: number): { f: number; w: number } {
  const dx = x - p.x, dz = z - p.z;
  const l = Math.hypot(dx / p.rx, dz / p.rz);
  const wob = 0.42 * Math.sin(x * 0.55 + p.z) + 0.36 * Math.sin(z * 0.6 + p.x) + 0.16 * Math.sin((x + z) * 0.9);
  const c = (dx * p.dx + dz * p.dz) / (Math.hypot(dx, dz) + 1e-4);
  return { f: (1 - l) * Math.min(p.rx, p.rz) + wob, w: 0.28 + (p.h * 1.25 - 0.28) * ss(0.8, 0.93, c) };
}
export function terrainH(x: number, z: number): number {
  if (x > CAVERNA_X) return 0; // cavernas (data/caves.ts): chão plano
  let h = terrainBase(x, z);
  for (const p of BARRANCO_DE[faixaDe(z)]) {
    if (Math.abs(x - p.x) > p.rx * 1.2 + 4.5 || Math.abs(z - p.z) > p.rz * 1.2 + 4.5) continue;
    const { f, w } = plateauAt(p, x, z);
    h += p.h * ss(-w, w, f);
  }
  return h;
}
// Estrada Velha: campos ondulados, serra em volta (com garganta onde a estrada passa) e o leito seco afundado
function estradaBase(x: number, z: number): number {
  const lz = z - EZ, road = Math.abs(x - estradaX(lz));
  const h = 1.5 * Math.sin(x * 0.05 + 2.1) * Math.sin(lz * 0.043 + 0.4) + 1.0 * Math.sin(x * 0.023 + lz * 0.019 + 1.1) + 0.6 * Math.sin(x * 0.09 - lz * 0.055) + 1.0;
  const vale = ss(LEITO_W - 1.6, LEITO_W + 2.6, Math.abs(lz - leitoZ(x)));
  let flat = 1 - (1 - ss(LEITO_W + 1, LEITO_W + 12, Math.abs(lz - leitoZ(x)))) * 0.75;
  for (const [cx, cz, a, b] of PLANOS) flat *= ss(a, b, Math.hypot(x - cx, lz - cz));
  const pass = Math.abs(lz) > EHALF - 45 ? ss(5, 17, road) : x > EHALF - 45 ? ss(5, 17, Math.abs(lz - LESTE)) : 1;
  return h * flat - 1.15 * (1 - vale) * ss(3.2, ATERRO.r, road) + serra("estrada", x, lz) * 15 * pass;
}
// Morro dos Ogros: lombas grandes, serra alta em volta (garganta só no sul) e o chão plano onde se trabalha
function morroBase(x: number, z: number): number {
  const lz = z - MZ;
  const h = 2.3 * Math.sin(x * 0.043 + 0.6) * Math.sin(lz * 0.039 + 1.2) + 1.3 * Math.sin(x * 0.027 - lz * 0.021 + 2.0) + 0.8 * Math.sin(x * 0.081 + lz * 0.06) + 1.6;
  let flat = 1;
  for (const [cx, cz, a, b] of PLANOS_M) flat *= ss(a, b, Math.hypot(x - cx, lz - cz));
  const pass = lz > MHALF - 45 ? ss(5, 17, Math.abs(x - morroX(lz))) : 1;
  return h * flat + serra("morro", x, lz) * 18 * pass;
}
// Baixada dos Corvos: quase plana, com a lagoa seca afundada e encosta em volta (garganta só no oeste, pelo leito)
function baixadaBase(x: number, z: number): number {
  const lz = z - BZ;
  const h = 0.9 * Math.sin(x * 0.04 + 1.1) * Math.sin(lz * 0.036 + 0.4) + 0.5 * Math.sin(x * 0.025 + lz * 0.019 + 0.7) + 0.25 * Math.sin(x * 0.09 - lz * 0.05) + 0.7;
  let flat = 1;
  for (const [cx, cz, a, b] of PLANOS_B) flat *= ss(a, b, Math.hypot(x - cx, lz - cz));
  const pass = x < 45 - BHALF ? ss(5, 17, Math.abs(lz - OESTE)) : x > BHALF - 45 ? ss(5, 17, Math.abs(lz - LESTE_B)) : lz < 45 - BHALF ? ss(5, 17, Math.abs(x - NORTE_B)) : 1;
  return h * flat - 1.1 * (1 - ss(LAGOA[2], LAGOA[3], Math.hypot(x - LAGOA[0], lz - LAGOA[1]))) + serra("baixada", x, lz) * 14 * pass;
}
// Mata do Breu: chão ondulado de mata, garganta no oeste (por onde se chega) e no sul, onde a estrada desce pro atoleiro
function breuBase(x: number, z: number): number {
  const lz = z - DZ;
  const h = 1.7 * Math.sin(x * 0.046 + 0.3) * Math.sin(lz * 0.041 + 2.0) + 0.9 * Math.sin(x * 0.027 + lz * 0.023 + 1.3) + 0.45 * Math.sin(x * 0.085 - lz * 0.06) + 1.1;
  let flat = 1;
  for (const [cx, cz, a, b] of PLANOS_D) flat *= ss(a, b, Math.hypot(x - cx, lz - cz));
  const pass = x < 45 - DHALF ? ss(5, 17, Math.abs(lz - OESTE_D)) : lz > DHALF - 35 ? ss(6, 18, Math.abs(x - breuX(lz))) : lz < 55 - DHALF ? ss(5, 17, Math.abs(x - NORTE_D)) : 1;
  return h * flat - 0.7 * ss(DHALF - 30, DHALF - 14, lz) * (1 - ss(8, 15, Math.abs(x - breuX(lz)))) + serra("breu", x, lz) * 15 * pass;
}
// Brejo Fundo: chão seco quase raso, e o fundo da água de verdade — a canela some no raso; no fundo não se entra
function brejoBase(x: number, z: number): number {
  const lz = z - FZ, a = agua(x, z), u = umido(x, z);
  const h = 0.5 + 0.35 * Math.sin(x * 0.07 + 0.9) * Math.sin(lz * 0.061 + 0.2) + 0.25 * Math.sin(x * 0.031 - lz * 0.043);
  let flat = 1;
  for (const [cx, cz, i, b] of PLANOS_F) flat *= ss(i, b, Math.hypot(x - cx, lz - cz));
  const pass = lz < 45 - FHALF ? ss(5, 17, Math.abs(x - NORTE_F)) : lz > FHALF - 35 ? ss(5, 16, Math.abs(x - canalX(lz))) : 1;
  return h * flat * ss(0.6, 8, -u) - 0.3 * ss(-0.4, 0.9, a) - 0.85 * ss(BEIRA, BEIRA + 2.4, a) + serra("brejo", x, lz) * 13 * pass;
}
// Campos de Altamonte: coxilha comprida de campo aberto, garganta só no sul, por onde a estrada real entra
function altamonteBase(x: number, z: number): number {
  const lz = z - AZ;
  const h = 2.0 * Math.sin(x * 0.031 + 1.4) * Math.sin(lz * 0.034 + 0.7) + 1.2 * Math.sin(x * 0.022 - lz * 0.017 + 0.9) + 0.4 * Math.sin(x * 0.07 + lz * 0.052) + 1.4;
  let flat = 1;
  for (const [cx, cz, a, b] of PLANOS_A) if (Math.abs(x - cx) < b && Math.abs(lz - cz) < b) flat *= ss(a, b, Math.hypot(x - cx, lz - cz));
  const pass = lz > AHALF - 45 ? ss(5, 17, Math.abs(x - altaX(lz))) : x < 45 - AHALF ? ss(5, 17, Math.abs(lz - OESTE_A)) : 1;
  return h * flat + serra("altamonte", x, lz) * 15 * pass;
}
// Minas de Ferrovale: lombadas curtas de terra remexida, serra alta e escura em volta, garganta só no sul, por onde o trilho entra
function ferrovaleBase(x: number, z: number): number {
  const lz = z - GZ;
  const h = 1.9 * Math.sin(x * 0.048 + 0.9) * Math.sin(lz * 0.044 + 1.6) + 1.2 * Math.sin(x * 0.026 - lz * 0.02 + 0.4) + 0.6 * Math.sin(x * 0.088 + lz * 0.071) + 1.5;
  let flat = 1;
  for (const [cx, cz, a, b] of PLANOS_G) if (Math.abs(x - cx) < b && Math.abs(lz - cz) < b) flat *= ss(a, b, Math.hypot(x - cx, lz - cz));
  const pass = lz > GHALF - 45 ? ss(5, 17, Math.abs(x - ferroX(lz))) : x < 45 - GHALF ? ss(5, 17, Math.abs(lz - OESTE_G)) : 1;
  return h * flat + serra("ferrovale", x, lz) * 18 * pass;
}
// Floresta Funda: chão ondulado e macio, com uma cova em cada lugar de onde uma árvore saiu andando. Garganta só no sul
function florestaBase(x: number, z: number): number {
  const lz = z - HZ;
  const h = 1.8 * Math.sin(x * 0.041 + 2.2) * Math.sin(lz * 0.045 + 0.6) + 1.1 * Math.sin(x * 0.024 + lz * 0.021 + 3.1) + 0.5 * Math.sin(x * 0.079 - lz * 0.066) + 1.5;
  let flat = 1;
  for (const [cx, cz, a, b] of PLANOS_H) if (Math.abs(x - cx) < b && Math.abs(lz - cz) < b) flat *= ss(a, b, Math.hypot(x - cx, lz - cz));
  const pass = lz > HHALF - 45 ? ss(5, 17, Math.abs(x - picadaX(lz))) : lz < 72 - HHALF ? ss(5, 17, Math.abs(x - NORTE_H)) : 1;
  return h * flat + cova(x, lz) * 1.7 + serra("floresta", x, lz) * 16 * pass;
}
// Salinas Mortas: terra ondulada na costa velha; dois metros pra baixo, o fundo do mar, chato como mesa. Garganta só no leste
function salinasBase(x: number, z: number): number {
  const lz = z - SZ, mar = fundo(x, lz);
  const h = (1.6 * Math.sin(x * 0.044 + 0.5) * Math.sin(lz * 0.047 + 1.1) + 0.8 * Math.sin(x * 0.027 - lz * 0.022 + 1.9) + 1.3) * (1 - mar) + (0.35 * Math.sin(x * 0.036 + 2.0) * Math.sin(lz * 0.031 + 0.3) + 0.3) * mar;
  let flat = 1;
  for (const [cx, cz, a, b] of PLANOS_S) if (Math.abs(x - cx) < b && Math.abs(lz - cz) < b) flat *= ss(a, b, Math.hypot(x - cx, lz - cz));
  const pass = x > SHALF - 45 ? ss(5, 17, Math.abs(lz - LESTE_S)) : lz > SHALF - 45 ? ss(5, 17, Math.abs(x - SUL_X)) : 1;
  return h * flat - 2.1 * mar + serra("salinas", x, lz) * 14 * pass;
}
// Subida do Passo: três patamares, um degrau de ladeira entre eles, e a serra mais alta do reino em volta. Garganta só no sul
function passoBase(x: number, z: number): number {
  const lz = z - NZ;
  const h = 1.5 * Math.sin(x * 0.043 + 1.4) * Math.sin(lz * 0.046 + 2.0) + 0.9 * Math.sin(x * 0.025 + lz * 0.023 + 0.8) + 0.4 * Math.sin(x * 0.081 - lz * 0.069) + 1.3;
  let flat = 1;
  for (const [cx, cz, a, b] of PLANOS_N) if (Math.abs(x - cx) < b && Math.abs(lz - cz) < b) flat *= ss(a, b, Math.hypot(x - cx, lz - cz));
  const pass = lz > NHALF - 45 ? ss(5, 17, Math.abs(x - passoX(lz))) : 1;
  return h * flat + patamar(x, lz) + serra("passo", x, lz) * 24 * pass;
}
// Garganta dos Saqueadores: planalto de pedra vermelha, e o leito do rio que secou cinco metros abaixo. Serra em volta, aberta só no norte
function gargantaBase(x: number, z: number): number {
  const lz = z - KZ;
  const h = 1.3 * Math.sin(x * 0.045 + 0.3) * Math.sin(lz * 0.041 + 1.1) + 0.9 * Math.sin(x * 0.021 + lz * 0.026 + 2.2) + 0.45 * Math.sin(x * 0.085 - lz * 0.062) + 1.2;
  let flat = 1;
  for (const [cx, cz, a, b] of PLANOS_K) if (Math.abs(x - cx) < b && Math.abs(lz - cz) < b) flat *= ss(a, b, Math.hypot(x - cx, lz - cz));
  const pass = lz < 45 - KHALF ? ss(5, 17, Math.abs(x - gargX(lz))) : 1;
  return h * flat + DESCE * (1 - leitoSeco(x, lz)) + serra("garganta", x, lz) * 20 * pass;
}
// Altura pronta de cada mapa, a mesma grade que a placa de vídeo lê (game/relevo.ts): quem pergunta depois de pronta só interpola
interface Pronto { a: Float32Array; o: number; n: number; meio: number; passo: number; cz: number }
const prontos: (Pronto | undefined)[] = [];
export const guardaRelevo = (k: number, p: Pronto) => void (prontos[k] = p);
export function terrainBase(x: number, z: number): number {
  const p = prontos[faixaDe(z)];
  if (!p) return relevoCru(x, z);
  const fx = Math.max(0, Math.min(p.n - 1.001, x / p.passo + p.meio)), fz = Math.max(0, Math.min(p.n - 1.001, (z - p.cz) / p.passo + p.meio)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, o = p.o + (j * p.n + i) * 2, w = p.n * 2, a = p.a;
  return (a[o] * (1 - u) + a[o + 2] * u) * (1 - v) + (a[o + w] * (1 - u) + a[o + w + 2] * u) * v;
}
export function relevoCru(x: number, z: number): number {
  if (naGarganta(z)) return gargantaBase(x, z);
  if (noPasso(z)) return passoBase(x, z);
  if (naSalinas(z)) return salinasBase(x, z);
  if (naFloresta(z)) return florestaBase(x, z);
  if (naFerrovale(z)) return ferrovaleBase(x, z);
  if (naAltamonte(z)) return altamonteBase(x, z);
  if (naBrejo(z)) return brejoBase(x, z);
  if (naBreu(z)) return breuBase(x, z);
  if (naBaixada(z)) return baixadaBase(x, z);
  if (naMorro(z)) return morroBase(x, z);
  if (naEstrada(z)) return estradaBase(x, z);
  // ondulação: morros largos e colinas menores
  let h =
    1.7 * Math.sin(x * 0.045 + 0.7) * Math.sin(z * 0.038 + 1.9) +
    1.2 * Math.sin(x * 0.021 - z * 0.017 + 2.3) +
    0.7 * Math.sin(x * 0.083 + z * 0.061) * Math.sin(z * 0.05 - 1.2) +
    1.1;
  // bordas do vale sobem (oeste, leste e norte): o vale fica cercado de encostas
  const edge = serra("vale", x, z) * 17;
  h += edge;
  // planos
  let flat = 1;
  if (x < LAKE.x - 2) flat *= ss(2, 18, Math.abs(z - riverZ(x)) - riverW(x));
  flat *= ss(0, 18, Math.hypot(x - LAKE.x, z - LAKE.z) - (LAKE.r + 7));
  const t = z - CIDADE_Z;
  flat *= 1 - Math.max(ss(126, 148, t), ss(102, 115, t) * (1 - ss(54, 68, Math.abs(x)))); // muralha, portão e o arrabalde (casa em que se entra pede chão plano)
  for (const [cx, cz, i, b] of PLANOS_V) if (Math.abs(x - cx) < b && Math.abs(z - cz) < b) flat *= ss(i, b, Math.hypot(x - cx, z - cz));
  // a encosta das bordas não é achatada (só a parte de dentro do vale)
  return (h - edge) * flat + edge * Math.max(flat, ss(6, 24, fora("vale", x, z)) * (Math.abs(x) < 76 && z > 150 + CIDADE_Z ? 0 : 1));
}

// o que a placa de vídeo precisa (game/relevo.ts): todos os barrancos numa lista só e até onde cada um alcança
export const TODOS_BARRANCOS: Plateau[] = BARRANCO_DE.flat();
export const BARRANCO_CAIXA = (r: number) => r * 1.2 + 4.5;

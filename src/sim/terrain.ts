// Relevo dos mapas ao ar livre. Vale do Trigal: morros suaves, encostas subindo nas bordas (o vale fica cercado) e
// trechos planos onde precisa (água, muralha, sítio, acampamento, Pedras Antigas).
//
// A lógica do jogo continua num plano (y = altura acima do chão): o relevo é só uma altura somada
// na hora de desenhar — no shader (toda malha sobe/desce com o chão embaixo dela) e no que é
// posicionado em JS (câmera, nomes, números de dano). Por isso a mesma função existe em
// TypeScript aqui e, na placa de vídeo, como mapa de alturas tirado daqui (game/relevo.ts).

import { LAKE, PLATEAUS, type Plateau } from "./data/vale";
import { BARRANCOS_B, BZ, LAGOA, LESTE_B, OESTE, PLANOS_B, naBaixada } from "./data/baixada";
import { BARRANCOS_D, DZ, OESTE_D, PLANOS_D, breuX, naBreu } from "./data/breu";
import { BARRANCOS_F, FZ, NORTE_F, PLANOS_F, BEIRA, agua, umido, canalX, naBrejo } from "./data/brejo";
import { ATERRO, BARRANCOS, EZ, LEITO_W, LESTE, PLANOS, estradaX, leitoZ, naEstrada } from "./data/estrada";
import { BARRANCOS_M, MZ, PLANOS_M, morroX, naMorro } from "./data/morro";

const ss = (a: number, b: number, t: number) => {
  const c = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return c * c * (3 - 2 * c);
};

// barranco: `f` = metros pra dentro da borda (contorno irregular), `w` = meia-largura do degrau
// (quase vertical no paredão, comprida na rampa) — a mesma conta existe em GLSL no game/relevo.ts
export function plateauAt(p: Plateau, x: number, z: number): { f: number; w: number } {
  const dx = x - p.x, dz = z - p.z;
  const l = Math.hypot(dx / p.rx, dz / p.rz);
  const wob = 0.42 * Math.sin(x * 0.55 + p.z) + 0.36 * Math.sin(z * 0.6 + p.x) + 0.16 * Math.sin((x + z) * 0.9);
  const c = (dx * p.dx + dz * p.dz) / (Math.hypot(dx, dz) + 1e-4);
  return { f: (1 - l) * Math.min(p.rx, p.rz) + wob, w: 0.28 + (p.h * 1.25 - 0.28) * ss(0.8, 0.93, c) };
}
export function terrainH(x: number, z: number): number {
  if (x > 300) return 0; // cavernas (data/caves.ts): chão plano
  let h = terrainBase(x, z);
  for (const p of naBrejo(z) ? BARRANCOS_F : naBreu(z) ? BARRANCOS_D : naBaixada(z) ? BARRANCOS_B : naMorro(z) ? BARRANCOS_M : naEstrada(z) ? BARRANCOS : PLATEAUS) {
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
  const e = Math.max(Math.abs(x), Math.abs(lz)), pass = Math.abs(lz) > 95 ? ss(5, 17, road) : x > 95 ? ss(5, 17, Math.abs(lz - LESTE)) : 1;
  return h * flat - 1.15 * (1 - vale) * ss(3.2, ATERRO.r, road) + ss(112, 142, e) * 15 * pass;
}
// Morro dos Ogros: lombas grandes, serra alta em volta (garganta só no sul) e o chão plano onde se trabalha
function morroBase(x: number, z: number): number {
  const lz = z - MZ;
  const h = 2.3 * Math.sin(x * 0.043 + 0.6) * Math.sin(lz * 0.039 + 1.2) + 1.3 * Math.sin(x * 0.027 - lz * 0.021 + 2.0) + 0.8 * Math.sin(x * 0.081 + lz * 0.06) + 1.6;
  let flat = 1;
  for (const [cx, cz, a, b] of PLANOS_M) flat *= ss(a, b, Math.hypot(x - cx, lz - cz));
  const e = Math.max(Math.abs(x), Math.abs(lz)), pass = lz > 95 ? ss(5, 17, Math.abs(x - morroX(lz))) : 1;
  return h * flat + ss(112, 142, e) * 18 * pass;
}
// Baixada dos Corvos: quase plana, com a lagoa seca afundada e encosta em volta (garganta só no oeste, pelo leito)
function baixadaBase(x: number, z: number): number {
  const lz = z - BZ;
  const h = 0.9 * Math.sin(x * 0.04 + 1.1) * Math.sin(lz * 0.036 + 0.4) + 0.5 * Math.sin(x * 0.025 + lz * 0.019 + 0.7) + 0.25 * Math.sin(x * 0.09 - lz * 0.05) + 0.7;
  let flat = 1;
  for (const [cx, cz, a, b] of PLANOS_B) flat *= ss(a, b, Math.hypot(x - cx, lz - cz));
  const e = Math.max(Math.abs(x), Math.abs(lz)), pass = x < -95 ? ss(5, 17, Math.abs(lz - OESTE)) : x > 95 ? ss(5, 17, Math.abs(lz - LESTE_B)) : 1;
  return h * flat - 1.1 * (1 - ss(LAGOA[2], LAGOA[3], Math.hypot(x - LAGOA[0], lz - LAGOA[1]))) + ss(112, 142, e) * 14 * pass;
}
// Mata do Breu: chão ondulado de mata, garganta no oeste (por onde se chega) e no sul, onde a estrada desce pro atoleiro
function breuBase(x: number, z: number): number {
  const lz = z - DZ;
  const h = 1.7 * Math.sin(x * 0.046 + 0.3) * Math.sin(lz * 0.041 + 2.0) + 0.9 * Math.sin(x * 0.027 + lz * 0.023 + 1.3) + 0.45 * Math.sin(x * 0.085 - lz * 0.06) + 1.1;
  let flat = 1;
  for (const [cx, cz, a, b] of PLANOS_D) flat *= ss(a, b, Math.hypot(x - cx, lz - cz));
  const e = Math.max(Math.abs(x), Math.abs(lz)), pass = x < -95 ? ss(5, 17, Math.abs(lz - OESTE_D)) : lz > 95 ? ss(6, 18, Math.abs(x - breuX(lz))) : 1;
  return h * flat - 0.7 * ss(100, 116, lz) * (1 - ss(8, 15, Math.abs(x - breuX(lz)))) + ss(112, 142, e) * 15 * pass;
}
// Brejo Fundo: chão seco quase raso, e o fundo da água de verdade — a canela some no raso; no fundo não se entra
function brejoBase(x: number, z: number): number {
  const lz = z - FZ, a = agua(x, z), u = umido(x, z);
  const h = 0.5 + 0.35 * Math.sin(x * 0.07 + 0.9) * Math.sin(lz * 0.061 + 0.2) + 0.25 * Math.sin(x * 0.031 - lz * 0.043);
  let flat = 1;
  for (const [cx, cz, i, b] of PLANOS_F) flat *= ss(i, b, Math.hypot(x - cx, lz - cz));
  const e = Math.max(Math.abs(x), Math.abs(lz)), pass = lz < -95 ? ss(5, 17, Math.abs(x - NORTE_F)) : lz > 95 ? ss(5, 16, Math.abs(x - canalX(lz))) : 1;
  return h * flat * ss(0.6, 8, -u) - 0.3 * ss(-0.4, 0.9, a) - 0.85 * ss(BEIRA, BEIRA + 2.4, a) + ss(114, 142, e) * 13 * pass;
}
export function terrainBase(x: number, z: number): number {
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
  const e = Math.max(Math.abs(x), -z);
  h += ss(108, 172, e) * 17;
  // planos
  let flat = 1;
  if (x < LAKE.x - 2) {
    const rz = 22 + Math.sin(x / 31) * 10 + Math.sin(x / 11) * 3;
    const rw = 3.2 + Math.sin(x / 17) * 0.7;
    flat *= ss(2, 16, Math.abs(z - rz) - rw);
  }
  flat *= ss(0, 16, Math.hypot(x - LAKE.x, z - LAKE.z) - (LAKE.r + 3.5));
  flat *= 1 - Math.max(ss(126, 148, z), ss(102, 115, z) * (1 - ss(54, 68, Math.abs(x)))); // muralha, portão e o arrabalde (casa em que se entra pede chão plano)
  flat *= ss(5, 14, Math.hypot(x - 91, z - 50)); // cabana do lago
  flat *= ss(16, 30, Math.hypot(x + 75, z - 60)); // Recanto das Ervas
  flat *= ss(20, 36, Math.hypot(x - 92, z - 98)); // sítio e moinho
  flat *= ss(10, 22, Math.hypot(x + 112, z - 60)); // acampamento
  flat *= ss(13, 26, Math.hypot(x + 8, z + 40)); // pedras antigas
  // a encosta das bordas não é achatada (só a parte de dentro do vale)
  const edge = ss(108, 172, e) * 17;
  return (h - edge) * flat + edge * Math.max(flat, ss(150, 175, e));
}

// o que a placa de vídeo precisa (game/relevo.ts): todos os barrancos numa lista só e até onde cada um alcança
export const TODOS_BARRANCOS: Plateau[] = [...PLATEAUS, ...BARRANCOS, ...BARRANCOS_M, ...BARRANCOS_B, ...BARRANCOS_D, ...BARRANCOS_F];
export const BARRANCO_CAIXA = (r: number) => r * 1.2 + 4.5;

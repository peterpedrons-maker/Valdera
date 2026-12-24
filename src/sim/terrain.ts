// Relevo dos mapas ao ar livre. Vale do Trigal: morros suaves, encostas subindo nas bordas (o vale fica cercado) e
// trechos planos onde precisa (água, muralha, sítio, acampamento, Pedras Antigas).
//
// A lógica do jogo continua num plano (y = altura acima do chão): o relevo é só uma altura somada
// na hora de desenhar — no shader (toda malha sobe/desce com o chão embaixo dela) e no que é
// posicionado em JS (câmera, nomes, números de dano). Por isso a mesma função existe em
// TypeScript e em GLSL, e as duas precisam bater.

import { LAKE, PLATEAUS, type Plateau } from "./data/vale";
import { BARRANCOS_B, BZ, LAGOA, OESTE, PLANOS_B, naBaixada } from "./data/baixada";
import { ATERRO, BARRANCOS, EZ, LEITO_W, LESTE, PLANOS, estradaX, leitoZ, naEstrada } from "./data/estrada";
import { BARRANCOS_M, MZ, PLANOS_M, morroX, naMorro } from "./data/morro";

const ss = (a: number, b: number, t: number) => {
  const c = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return c * c * (3 - 2 * c);
};

// barranco: `f` = metros pra dentro da borda (contorno irregular), `w` = meia-largura do degrau
// (quase vertical no paredão, comprida na rampa) — a mesma conta existe em GLSL lá embaixo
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
  for (const p of naBaixada(z) ? BARRANCOS_B : naMorro(z) ? BARRANCOS_M : naEstrada(z) ? BARRANCOS : PLATEAUS) {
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
  const e = Math.max(Math.abs(x), Math.abs(lz)), pass = x < -95 ? ss(5, 17, Math.abs(lz - OESTE)) : 1;
  return h * flat - 1.1 * (1 - ss(LAGOA[2], LAGOA[3], Math.hypot(x - LAGOA[0], lz - LAGOA[1]))) + ss(112, 142, e) * 14 * pass;
}
export function terrainBase(x: number, z: number): number {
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
  flat *= 1 - ss(126, 148, z); // muralha / portão
  flat *= ss(20, 36, Math.hypot(x - 92, z - 98)); // sítio e moinho
  flat *= ss(10, 22, Math.hypot(x + 112, z - 60)); // acampamento
  flat *= ss(13, 26, Math.hypot(x + 8, z + 40)); // pedras antigas
  // a encosta das bordas não é achatada (só a parte de dentro do vale)
  const edge = ss(108, 172, e) * 17;
  return (h - edge) * flat + edge * Math.max(flat, ss(150, 175, e));
}

const fl = (v: number) => v.toFixed(5);
const tabela = (n: string, l: Plateau[]) => `const vec4 ${n}LA[${l.length}] = vec4[${l.length}](${l.map((p) => `vec4(${[p.x, p.z, p.rx, p.rz].map(fl).join(", ")})`).join(", ")});
const vec3 ${n}LB[${l.length}] = vec3[${l.length}](${l.map((p) => `vec3(${[p.h, p.dx, p.dz].map(fl).join(", ")})`).join(", ")});`;
// mesma coisa em GLSL (entra no começo de todo shader de vértice)
export const TERRAIN_GLSL = /* glsl */ `
float tSS(float a, float b, float t) { float c = clamp((t - a) / (b - a), 0.0, 1.0); return c * c * (3.0 - 2.0 * c); }
const vec4 PLN[${PLANOS.length}] = vec4[${PLANOS.length}](${PLANOS.map((p) => `vec4(${p.map(fl).join(", ")})`).join(", ")});
float estradaBase(vec2 p) {
  float x = p.x, z = p.y - (${fl(EZ)});
  float road = abs(x - (sin(z / 37.0) * 16.0 + sin(z / 13.0) * 3.0));
  float h = 1.5 * sin(x * 0.05 + 2.1) * sin(z * 0.043 + 0.4) + sin(x * 0.023 + z * 0.019 + 1.1) + 0.6 * sin(x * 0.09 - z * 0.055) + 1.0;
  float ld = abs(z - (14.0 + sin(x / 26.0) * 9.0 + sin(x / 9.0) * 2.5));
  float vale = tSS(${fl(LEITO_W - 1.6)}, ${fl(LEITO_W + 2.6)}, ld);
  float tFl = 1.0 - (1.0 - tSS(${fl(LEITO_W + 1)}, ${fl(LEITO_W + 12)}, ld)) * 0.75;
  for (int i = 0; i < ${PLANOS.length}; i++) tFl *= tSS(PLN[i].z, PLN[i].w, length(vec2(x, z) - PLN[i].xy));
  float e = max(abs(x), abs(z)), pass = abs(z) > 95.0 ? tSS(5.0, 17.0, road) : x > 95.0 ? tSS(5.0, 17.0, abs(z - (${fl(LESTE)}))) : 1.0;
  return h * tFl - 1.15 * (1.0 - vale) * tSS(3.2, ${fl(ATERRO.r)}, road) + tSS(112.0, 142.0, e) * 15.0 * pass;
}
const vec4 PLM[${PLANOS_M.length}] = vec4[${PLANOS_M.length}](${PLANOS_M.map((p) => `vec4(${p.map(fl).join(", ")})`).join(", ")});
float morroBase(vec2 p) {
  float x = p.x, z = p.y - (${fl(MZ)});
  float h = 2.3 * sin(x * 0.043 + 0.6) * sin(z * 0.039 + 1.2) + 1.3 * sin(x * 0.027 - z * 0.021 + 2.0) + 0.8 * sin(x * 0.081 + z * 0.06) + 1.6;
  float tFl = 1.0;
  for (int i = 0; i < ${PLANOS_M.length}; i++) tFl *= tSS(PLM[i].z, PLM[i].w, length(vec2(x, z) - PLM[i].xy));
  float e = max(abs(x), abs(z)), pass = z > 95.0 ? tSS(5.0, 17.0, abs(x - (sin(z / 41.0 + 0.9) * 14.0 + sin(z / 16.0) * 3.0))) : 1.0;
  return h * tFl + tSS(112.0, 142.0, e) * 18.0 * pass;
}
const vec4 PLB_[${PLANOS_B.length}] = vec4[${PLANOS_B.length}](${PLANOS_B.map((p) => `vec4(${p.map(fl).join(", ")})`).join(", ")});
float baixadaBase(vec2 p) {
  float x = p.x, z = p.y - (${fl(BZ)});
  float h = 0.9 * sin(x * 0.04 + 1.1) * sin(z * 0.036 + 0.4) + 0.5 * sin(x * 0.025 + z * 0.019 + 0.7) + 0.25 * sin(x * 0.09 - z * 0.05) + 0.7;
  float tFl = 1.0;
  for (int i = 0; i < ${PLANOS_B.length}; i++) tFl *= tSS(PLB_[i].z, PLB_[i].w, length(vec2(x, z) - PLB_[i].xy));
  float e = max(abs(x), abs(z)), pass = x < -95.0 ? tSS(5.0, 17.0, abs(z - (${fl(OESTE)}))) : 1.0;
  return h * tFl - 1.1 * (1.0 - tSS(${fl(LAGOA[2])}, ${fl(LAGOA[3])}, length(vec2(x - (${fl(LAGOA[0])}), z - (${fl(LAGOA[1])}))))) + tSS(112.0, 142.0, e) * 14.0 * pass;
}
float terrainBase(vec2 p) {
  if (p.y <= -840.0) return baixadaBase(p);
  if (p.y <= -560.0) return morroBase(p);
  if (p.y < -200.0) return estradaBase(p);
  float x = p.x, z = p.y;
  float h = 1.7 * sin(x * 0.045 + 0.7) * sin(z * 0.038 + 1.9)
          + 1.2 * sin(x * 0.021 - z * 0.017 + 2.3)
          + 0.7 * sin(x * 0.083 + z * 0.061) * sin(z * 0.05 - 1.2)
          + 1.1;
  float e = max(abs(x), -z);
  float edge = tSS(108.0, 172.0, e) * 17.0;
  h += edge;
  float tFl = 1.0;
  if (x < ${(LAKE.x - 2).toFixed(1)}) {
    float rz = 22.0 + sin(x / 31.0) * 10.0 + sin(x / 11.0) * 3.0;
    float rw = 3.2 + sin(x / 17.0) * 0.7;
    tFl *= tSS(2.0, 16.0, abs(z - rz) - rw);
  }
  tFl *= tSS(0.0, 16.0, length(vec2(x - ${LAKE.x.toFixed(1)}, z - ${LAKE.z.toFixed(1)})) - ${(LAKE.r + 3.5).toFixed(1)});
  tFl *= 1.0 - tSS(126.0, 148.0, z);
  tFl *= tSS(20.0, 36.0, length(vec2(x - 92.0, z - 98.0)));
  tFl *= tSS(10.0, 22.0, length(vec2(x + 112.0, z - 60.0)));
  tFl *= tSS(13.0, 26.0, length(vec2(x + 8.0, z + 40.0)));
  return (h - edge) * tFl + edge * max(tFl, tSS(150.0, 175.0, e));
}
${tabela("P", PLATEAUS)}
${tabela("Q", BARRANCOS)}
${tabela("M", BARRANCOS_M)}
${tabela("B", BARRANCOS_B)}
float degrau(vec2 p, vec4 a, vec3 b) {
  vec2 d = p - a.xy;
  if (abs(d.x) > a.z * 1.2 + 4.5 || abs(d.y) > a.w * 1.2 + 4.5) return 0.0;
  float wob = 0.42 * sin(p.x * 0.55 + a.y) + 0.36 * sin(p.y * 0.6 + a.x) + 0.16 * sin((p.x + p.y) * 0.9);
  float f = (1.0 - length(d / a.zw)) * min(a.z, a.w) + wob;
  float w = 0.28 + (b.x * 1.25 - 0.28) * tSS(0.8, 0.93, dot(d, b.yz) / (length(d) + 1e-4));
  return b.x * tSS(-w, w, f);
}
float terrainH(vec2 p) {
  if (p.x > 300.0) return 0.0;
  float h = terrainBase(p);
  if (p.y <= -840.0) { for (int i = 0; i < ${BARRANCOS_B.length}; i++) h += degrau(p, BLA[i], BLB[i]); }
  else if (p.y <= -560.0) { for (int i = 0; i < ${BARRANCOS_M.length}; i++) h += degrau(p, MLA[i], MLB[i]); }
  else if (p.y < -200.0) { for (int i = 0; i < ${BARRANCOS.length}; i++) h += degrau(p, QLA[i], QLB[i]); }
  else for (int i = 0; i < ${PLATEAUS.length}; i++) h += degrau(p, PLA[i], PLB[i]);
  return h;
}
vec4 tW(vec4 w) { w.y += terrainH(w.xz); return w; }
vec3 terrainNormal(vec2 p) {
  float d = 0.6;
  float hx = terrainH(p + vec2(d, 0.0)) - terrainH(p - vec2(d, 0.0));
  float hz = terrainH(p + vec2(0.0, d)) - terrainH(p - vec2(0.0, d));
  return normalize(vec3(-hx, 2.0 * d, -hz));
}
`;

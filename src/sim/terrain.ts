// Relevo do Vale do Trigal: morros suaves, encostas subindo nas bordas (o vale fica cercado) e
// trechos planos onde precisa (água, muralha, sítio, acampamento, Pedras Antigas).
//
// A lógica do jogo continua num plano (y = altura acima do chão): o relevo é só uma altura somada
// na hora de desenhar — no shader (toda malha sobe/desce com o chão embaixo dela) e no que é
// posicionado em JS (câmera, nomes, números de dano). Por isso a mesma função existe em
// TypeScript e em GLSL, e as duas precisam bater.

import { LAKE } from "./data/vale";

const ss = (a: number, b: number, t: number) => {
  const c = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return c * c * (3 - 2 * c);
};

export function terrainH(x: number, z: number): number {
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

// mesma coisa em GLSL (entra no começo de todo shader de vértice)
export const TERRAIN_GLSL = /* glsl */ `
float tSS(float a, float b, float t) { float c = clamp((t - a) / (b - a), 0.0, 1.0); return c * c * (3.0 - 2.0 * c); }
float terrainH(vec2 p) {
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
vec4 tW(vec4 w) { w.y += terrainH(w.xz); return w; }
vec3 terrainNormal(vec2 p) {
  float d = 0.6;
  float hx = terrainH(p + vec2(d, 0.0)) - terrainH(p - vec2(d, 0.0));
  float hz = terrainH(p + vec2(0.0, d)) - terrainH(p - vec2(0.0, d));
  return normalize(vec3(-hx, 2.0 * d, -hz));
}
`;

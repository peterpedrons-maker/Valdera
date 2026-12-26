import * as THREE from "three";
import { BARRANCO_CAIXA, TODOS_BARRANCOS, terrainBase } from "../sim/terrain";

// Relevo na placa de vídeo. A fórmula (sim/terrain.ts) tem dezenas de senos e laços, e ia inteira dentro de TODO material,
// até cinco vezes: o compilador do Windows levava segundos em cada um e congelava o PC ao entrar. Aqui a altura vem
// pronta numa textura de 1 ponto por metro; só o degrau do barranco (nítido demais pra isso) continua em conta, e só
// onde existe um. Camada = mapa. R = altura, G = barrancos que alcançam o ponto (índice + 1, até dois, em base 64).
const N = 401, MEIO = 200;
const CZ = [0, -420, -700, -980, -1260, -1540]; // meio de cada mapa em z: vale, estrada, morro, baixada, breu, brejo
const K = CZ.length;
const dados = new Float32Array(N * N * K * 2);
const tex = new THREE.DataArrayTexture(dados, N, N, K);
tex.format = THREE.RGFormat;
tex.type = THREE.FloatType;
tex.minFilter = tex.magFilter = THREE.NearestFilter;
const uRelevo = { value: tex };
const feitos = new Set<number>();

const camada = (z: number) => (z <= -1400 ? 5 : z <= -1120 ? 4 : z <= -840 ? 3 : z <= -560 ? 2 : z < -200 ? 1 : 0);
// calcula o mapa onde está `z` (uma vez só); chame antes de desenhar o mapa
export function preparaRelevo(z: number) {
  const k = camada(z);
  if (feitos.has(k)) return;
  feitos.add(k);
  // na divisa a fórmula muda de mapa: aqui cada camada continua a do próprio mapa pra fora da borda
  const perto = [-199.99, -559.99, -839.99, -1119.99, -1399.99, -1e9][k], longe = [1e9, -200.01, -560, -840, -1120, -1400][k];
  let o = k * N * N * 2;
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++, o += 2) {
      const x = i - MEIO, w = j - MEIO + CZ[k], zz = Math.max(perto, Math.min(longe, w));
      dados[o] = terrainBase(x, zz);
      let id = 0, n = 0;
      TODOS_BARRANCOS.forEach((p, b) => {
        // o ponto vale pro metro inteiro à frente dele
        if (camada(p.z) !== k || n > 1 || Math.abs(x + 0.5 - p.x) > BARRANCO_CAIXA(p.rx) + 0.5 || Math.abs(w + 0.5 - p.z) > BARRANCO_CAIXA(p.rz) + 0.5) return;
        id += (b + 1) * (n++ ? 64 : 1);
      });
      dados[o + 1] = id;
    }
  tex.needsUpdate = true;
}
// todo material recebe a textura; quem tem onBeforeCompile próprio chama isto
export const poeRelevo = (sh: { uniforms: Record<string, THREE.IUniform> }) => void (sh.uniforms.tRelevo = uRelevo);
THREE.Material.prototype.onBeforeCompile = function (sh) {
  poeRelevo(sh);
};
preparaRelevo(0);

const f = (v: number) => v.toFixed(5), T = TODOS_BARRANCOS;
export const RELEVO_GLSL = /* glsl */ `
uniform highp sampler2DArray tRelevo;
const vec4 BRA[${T.length}] = vec4[${T.length}](${T.map((p) => `vec4(${[p.x, p.z, p.rx, p.rz].map(f).join(", ")})`).join(", ")});
const vec3 BRB[${T.length}] = vec3[${T.length}](${T.map((p) => `vec3(${[p.h, p.dx, p.dz].map(f).join(", ")})`).join(", ")});
float tSS(float a, float b, float t) { float c = clamp((t - a) / (b - a), 0.0, 1.0); return c * c * (3.0 - 2.0 * c); }
float degrau(vec2 p, int i) {
  vec4 a = BRA[i];
  vec3 b = BRB[i];
  vec2 d = p - a.xy;
  if (abs(d.x) > a.z * 1.2 + 4.5 || abs(d.y) > a.w * 1.2 + 4.5) return 0.0;
  float wob = 0.42 * sin(p.x * 0.55 + a.y) + 0.36 * sin(p.y * 0.6 + a.x) + 0.16 * sin((p.x + p.y) * 0.9);
  float f = (1.0 - length(d / a.zw)) * min(a.z, a.w) + wob;
  float w = 0.28 + (b.x * 1.25 - 0.28) * tSS(0.8, 0.93, dot(d, b.yz) / (length(d) + 1e-4));
  return b.x * tSS(-w, w, f);
}
float terrainH(vec2 p) {
  if (p.x > 300.0) return 0.0;
  int k = p.y <= -1400.0 ? 5 : p.y <= -1120.0 ? 4 : p.y <= -840.0 ? 3 : p.y <= -560.0 ? 2 : p.y < -200.0 ? 1 : 0;
  vec2 q = clamp(vec2(p.x, p.y - (k == 5 ? ${f(CZ[5])} : k == 4 ? ${f(CZ[4])} : k == 3 ? ${f(CZ[3])} : k == 2 ? ${f(CZ[2])} : k == 1 ? ${f(CZ[1])} : 0.0)) + ${f(MEIO)}, 0.0, ${f(N - 1.001)});
  ivec2 c = ivec2(q);
  vec2 t = q - vec2(c);
  vec2 a = texelFetch(tRelevo, ivec3(c, k), 0).rg;
  float h = mix(mix(a.r, texelFetch(tRelevo, ivec3(c + ivec2(1, 0), k), 0).r, t.x), mix(texelFetch(tRelevo, ivec3(c + ivec2(0, 1), k), 0).r, texelFetch(tRelevo, ivec3(c + ivec2(1, 1), k), 0).r, t.x), t.y);
  int id = int(a.g + 0.5);
  if (id > 0) {
    h += degrau(p, id % 64 - 1);
    if (id > 63) h += degrau(p, id / 64 - 1);
  }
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

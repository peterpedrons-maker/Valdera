import * as THREE from "three";
import { CAVERNA_X, FAIXA, MEIO as Z, ORDEM, faixaDe } from "../sim/data/faixas";
import { METADE } from "../sim/data/contornos";
import { BARRANCO_CAIXA, TODOS_BARRANCOS, guardaRelevo, relevoCru } from "../sim/terrain";

// Relevo na placa de vídeo. A fórmula (sim/terrain.ts) tem dezenas de senos e laços, e ia inteira dentro de TODO material,
// até cinco vezes: o compilador do Windows levava segundos em cada um e congelava o PC ao entrar. Aqui a altura vem
// pronta numa textura de 1 ponto por metro (2 m nos mapas grandes); só o degrau do barranco (nítido demais pra isso) continua em conta, e só
// onde existe um. Camada = mapa. R = altura, G = barrancos que alcançam o ponto (índice + 1, até dois, em base 256).
const N = 521, MEIO = 260;
const CZ = ORDEM.map((m) => Z[m]); // meio de cada mapa em z
const PASSO = ORDEM.map((m) => (METADE[m] > 200 ? 2 : 1)); // metros entre um ponto e outro: mapa grande usa 2
const K = CZ.length;
const dados = new Float32Array(N * N * K * 2);
const tex = new THREE.DataArrayTexture(dados, N, N, K);
tex.format = THREE.RGFormat;
tex.type = THREE.FloatType;
tex.minFilter = tex.magFilter = THREE.NearestFilter;
const uRelevo = { value: tex };
// os barrancos de todos os mapas: linha 0 = meio e raios, linha 1 = altura e lado da rampa. Em textura, e não numa lista dentro do
// programa: com cento e tantos, o compilador do Windows engasgava de novo
const NB = TODOS_BARRANCOS.length, bd = new Float32Array(NB * 8);
TODOS_BARRANCOS.forEach((p, i) => (bd.set([p.x, p.z, p.rx, p.rz], i * 4), bd.set([p.h, p.dx, p.dz, 0], (NB + i) * 4)));
const uBarranco = { value: new THREE.DataTexture(bd, NB, 2, THREE.RGBAFormat, THREE.FloatType) };
uBarranco.value.minFilter = uBarranco.value.magFilter = THREE.NearestFilter;
uBarranco.value.needsUpdate = true;
const feitos = new Set<number>();

const camada = faixaDe;
// calcula o mapa onde está `z` (uma vez só); chame antes de desenhar o mapa
export function* preparaRelevoAosPoucos(z: number): Generator<void> {
  const k = camada(z);
  if (feitos.has(k)) return;
  feitos.add(k);
  // na divisa a fórmula muda de mapa: aqui cada camada continua a do próprio mapa pra fora da borda
  const perto = CZ[k] - FAIXA / 2 + 0.01, longe = CZ[k] + FAIXA / 2 - 0.01, e = PASSO[k];
  const daqui = TODOS_BARRANCOS.map((p, b) => ({ x: p.x, z: p.z, a: BARRANCO_CAIXA(p.rx) + e / 2, c: BARRANCO_CAIXA(p.rz) + e / 2, b, k: camada(p.z) })).filter((q) => q.k === k);
  let o = k * N * N * 2;
  for (let j = 0; j < N; j++, j % 24 || (yield))
    for (let i = 0; i < N; i++, o += 2) {
      const x = (i - MEIO) * e, w = (j - MEIO) * e + CZ[k], zz = Math.max(perto, Math.min(longe, w));
      dados[o] = relevoCru(x, zz);
      let id = 0, n = 0;
      // o ponto vale pro quadro inteiro à frente dele
      for (const p of daqui) if (n < 2 && Math.abs(x + e / 2 - p.x) <= p.a && Math.abs(w + e / 2 - p.z) <= p.c) id += (p.b + 1) * (n++ ? 256 : 1);
      dados[o + 1] = id;
    }
  tex.needsUpdate = true;
  guardaRelevo(k, { a: dados, o: k * N * N * 2, n: N, meio: MEIO, passo: e, cz: CZ[k] });
}
// todo material recebe a textura; quem tem onBeforeCompile próprio chama isto
export const poeRelevo = (sh: { uniforms: Record<string, THREE.IUniform> }) => void ((sh.uniforms.tRelevo = uRelevo), (sh.uniforms.tBarranco = uBarranco));
THREE.Material.prototype.onBeforeCompile = function (sh) {
  poeRelevo(sh);
};
for (const _ of preparaRelevoAosPoucos(0));

const f = (v: number) => v.toFixed(5);
export const RELEVO_GLSL = /* glsl */ `
uniform highp sampler2DArray tRelevo;
uniform highp sampler2D tBarranco;
float tSS(float a, float b, float t) { float c = clamp((t - a) / (b - a), 0.0, 1.0); return c * c * (3.0 - 2.0 * c); }
float degrau(vec2 p, int i) {
  vec4 a = texelFetch(tBarranco, ivec2(i, 0), 0);
  vec3 b = texelFetch(tBarranco, ivec2(i, 1), 0).xyz;
  vec2 d = p - a.xy;
  if (abs(d.x) > a.z * 1.2 + 4.5 || abs(d.y) > a.w * 1.2 + 4.5) return 0.0;
  float wob = 0.42 * sin(p.x * 0.55 + a.y) + 0.36 * sin(p.y * 0.6 + a.x) + 0.16 * sin((p.x + p.y) * 0.9);
  float f = (1.0 - length(d / a.zw)) * min(a.z, a.w) + wob;
  float w = 0.28 + (b.x * 1.25 - 0.28) * tSS(0.8, 0.93, dot(d, b.yz) / (length(d) + 1e-4));
  return b.x * tSS(-w, w, f);
}
float terrainH(vec2 p) {
  if (p.x > ${f(CAVERNA_X)}) return 0.0;
  int k = int(clamp(floor(-p.y / ${f(FAIXA)} + 0.5), 0.0, ${f(K - 1)}));
  float passo = ${PASSO.map((e, i) => (i < K - 1 ? `k == ${i} ? ${f(e)} : ` : f(e))).join("")};
  vec2 q = clamp(vec2(p.x, p.y + float(k) * ${f(FAIXA)}) / passo + ${f(MEIO)}, 0.0, ${f(N - 1.001)});
  ivec2 c = ivec2(q);
  vec2 t = q - vec2(c);
  vec2 a = texelFetch(tRelevo, ivec3(c, k), 0).rg;
  float h = mix(mix(a.r, texelFetch(tRelevo, ivec3(c + ivec2(1, 0), k), 0).r, t.x), mix(texelFetch(tRelevo, ivec3(c + ivec2(0, 1), k), 0).r, texelFetch(tRelevo, ivec3(c + ivec2(1, 1), k), 0).r, t.x), t.y);
  int id = int(a.g + 0.5);
  if (id > 0) {
    h += degrau(p, id % 256 - 1);
    if (id > 255) h += degrau(p, id / 256 - 1);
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

// SOMBRA: o three usa UM material de profundidade pra tudo que faz sombra, e copia pra ele o `map` de cada objeto, mesmo de quem não tem recorte (a laje que o
// golpe do chefe arranca do piso). Conforme a ordem dos objetos no quadro, isso criava um programa novo no meio da luta, e no Windows a tela travava enquanto
// ele compilava. A pintura só interessa à sombra quando recorta (folha, `alphaTest`): fora isso, ela não entra. O three escreve `alphaTest` antes de `map`.
const pintura = new WeakMap<THREE.MeshDepthMaterial, THREE.Texture | null>();
Object.defineProperty(THREE.MeshDepthMaterial.prototype, "map", {
  configurable: true,
  get(this: THREE.MeshDepthMaterial) { return pintura.get(this) ?? null; },
  set(this: THREE.MeshDepthMaterial, v: THREE.Texture | null) { pintura.set(this, this.alphaTest > 0 ? v : null); },
});

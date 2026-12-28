import * as THREE from "three";

// PADRÃO VISUAL — superfícies. Toda parede, telhado, chão, tronco e pedra do jogo usa uma das
// texturas próprias pintadas por tools/pintura.py e tools/texturas.py (nada de foto). Cada uma traz a cor (modulação
// em volta de 50%: quem manda no tom é a tinta do modelo), a altura e a inclinação (relevo).
// Regras completas em VISUAL.md.

const FILES = import.meta.glob("../assets/surf/*.webp", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const NAMES = [
  "grama", "terra", "folhico", "cascalho", "calcada", "lajota", "arada", "rocha", "pedra", "cantaria",
  "alvenaria", "tijolo", "reboco", "madeira", "telha", "lasca", "palha", "casca", "pano", "ferro", "couro", "pelo",
] as const;
export type SurfName = (typeof NAMES)[number];
// código gravado no atributo "tex" dos modelos: 0 = liso, 1 + índice = superfície; +TRI = projeção
// por três lados (pedregulhos e formas sem UV)
export const SURF = Object.fromEntries(NAMES.map((n, i) => [n, i + 1])) as Record<SurfName, number>;
export const TRI = 100;
export const SURF_N = NAMES.length;
// metros de mundo por repetição da textura — a MESMA escala em todo lugar (tijolo é tijolo)
export const SURF_M: number[] = [4.2, 4.4, 2.6, 2.8, 4.0, 3.6, 2.8, 3.6, 3.0, 3.2, 3.0, 2.4, 4.2, 1.7, 2.7, 2.6, 2.4, 1.8, 1.8, 1.2, 1.2, 1.0];
export const metres = (code: number) => SURF_M[(code % TRI) - 1] ?? 1;
// superfícies com direção (veio, sulco): u corre no comprimento da peça
export const ALONG = new Set<number>([SURF.madeira, SURF.casca]);

const S = 512;
export const SURF_UNIFORMS = {
  tSurfC: { value: null as THREE.DataArrayTexture | null },
  tSurfN: { value: null as THREE.DataArrayTexture | null },
  uSurfM: { value: SURF_M },
  uRelief: { value: 1 },
};
let started: Promise<void> | null = null;

function array(data: Uint8Array, format: THREE.PixelFormat) {
  const t = new THREE.DataArrayTexture(data as Uint8Array<ArrayBuffer>, S, S, SURF_N);
  t.format = format;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

// carrega as pinturas (enquanto não chegam, tudo fica liso na cor da tinta)
export function loadSurfaces(): Promise<void> {
  if (started) return started;
  const c = new Uint8Array(S * S * 4 * SURF_N).fill(128), n = new Uint8Array(S * S * 2 * SURF_N).fill(128);
  SURF_UNIFORMS.tSurfC.value = array(c, THREE.RGBAFormat);
  SURF_UNIFORMS.tSurfN.value = array(n, THREE.RGFormat);
  const cv = document.createElement("canvas");
  cv.width = cv.height = S * 2;
  const ctx = cv.getContext("2d", { willReadFrequently: true })!;
  started = Promise.all(
    NAMES.map(
      (name, i) =>
        new Promise<void>((ok) => {
          const img = new Image();
          img.onerror = () => ok();
          img.onload = () => {
            ctx.drawImage(img, 0, 0);
            const px = ctx.getImageData(0, 0, S * 2, S * 2).data;
            const W = S * 2;
            let o = i * S * S;
            for (let y = 0; y < S; y++)
              for (let x = 0; x < S; x++, o++) {
                const a = (y * W + x) * 4, b = a + S * 4, d = a + S * W * 4, h = d + S * 4;
                c[o * 4] = px[a];
                c[o * 4 + 1] = px[a + 1];
                c[o * 4 + 2] = px[a + 2];
                c[o * 4 + 3] = px[h];
                n[o * 2] = px[b];
                n[o * 2 + 1] = px[d];
              }
            ok();
          };
          img.src = FILES[`../assets/surf/${name}.webp`];
        }),
    ),
  ).then(() => {
    SURF_UNIFORMS.tSurfC.value!.needsUpdate = true;
    SURF_UNIFORMS.tSurfN.value!.needsUpdate = true;
  });
  return started;
}

// ------------------------------------------------------------------ GLSL
export const SURF_GLSL = /* glsl */ `
uniform highp sampler2DArray tSurfC;
uniform highp sampler2DArray tSurfN;
uniform float uSurfM[${SURF_N}];
uniform float uRelief;
varying vec2 vSuv;
varying vec3 vSP;
varying vec3 vSN;
// inclinação da superfície ao longo dos dois lados da tela (dh por pixel): serve pra UV e pra
// projeção por três lados, sem precisar de tangente
vec2 surfDh = vec2(0.0);
vec3 surfUV(float layer, vec2 uv) {
  vec2 s = 1.0 - 2.0 * texture(tSurfN, vec3(uv, layer)).rg;
  vec2 m = uv * uSurfM[int(layer + 0.5)];
  surfDh = vec2(dot(s, dFdx(m)), dot(s, dFdy(m)));
  return texture(tSurfC, vec3(uv, layer)).rgb * 2.0;
}
vec3 surfTri(float layer) {
  vec3 w = pow(abs(normalize(vSN)) + 1e-4, vec3(5.0));
  w /= (w.x + w.y + w.z);
  vec3 q = vSP / uSurfM[int(layer + 0.5)];
  vec2 a = vec2(q.z, -q.y), b = q.xz, c = vec2(q.x, -q.y);
  vec2 sa = 1.0 - 2.0 * texture(tSurfN, vec3(a, layer)).rg, sb = 1.0 - 2.0 * texture(tSurfN, vec3(b, layer)).rg, sc = 1.0 - 2.0 * texture(tSurfN, vec3(c, layer)).rg;
  vec3 g = vec3(0.0, -sa.y, sa.x) * w.x + vec3(sb.x, 0.0, sb.y) * w.y + vec3(sc.x, -sc.y, 0.0) * w.z;
  surfDh = vec2(dot(g, dFdx(vSP)), dot(g, dFdy(vSP)));
  return (texture(tSurfC, vec3(a, layer)).rgb * w.x + texture(tSurfC, vec3(b, layer)).rgb * w.y + texture(tSurfC, vec3(c, layer)).rgb * w.z) * 2.0;
}
// gente e bicho: a mesma pintura, na pose de descanso do modelo e em escala menor (k)
vec3 surfTriK(float layer, float k) {
  vec3 w = pow(abs(normalize(vSN)) + 1e-4, vec3(5.0));
  w /= (w.x + w.y + w.z);
  vec3 q = vSP * k / uSurfM[int(layer + 0.5)];
  vec2 a = vec2(q.z, -q.y), b = q.xz, c = vec2(q.x, -q.y);
  vec2 sa = 1.0 - 2.0 * texture(tSurfN, vec3(a, layer)).rg, sb = 1.0 - 2.0 * texture(tSurfN, vec3(b, layer)).rg, sc = 1.0 - 2.0 * texture(tSurfN, vec3(c, layer)).rg;
  vec3 g = vec3(0.0, -sa.y, sa.x) * w.x + vec3(sb.x, 0.0, sb.y) * w.y + vec3(sc.x, -sc.y, 0.0) * w.z;
  surfDh = vec2(dot(g, dFdx(vSP)), dot(g, dFdy(vSP)));
  return (texture(tSurfC, vec3(a, layer)).rgb * w.x + texture(tSurfC, vec3(b, layer)).rgb * w.y + texture(tSurfC, vec3(c, layer)).rgb * w.z) * 2.0;
}
vec3 surfAny(float raw) {
  float code = floor(raw + 0.5);
  if (code < 0.5) return vec3(1.0);
  return code > ${TRI}.0 ? surfTri(code - ${TRI + 1}.0) : surfUV(code - 1.0, vSuv);
}
vec3 surfBump(vec3 n, vec3 vp) {
  vec3 px = dFdx(-vp), py = dFdy(-vp);
  vec3 r1 = cross(py, n), r2 = cross(n, px);
  float dt = dot(px, r1);
  if (!(abs(dt) > 1e-12)) return n;
  return normalize(abs(dt) * n - sign(dt) * uRelief * (surfDh.x * r1 + surfDh.y * r2));
}
`;

// Ultra: a leitura também guarda a altura (vão e topo da pintura), que manda na rugosidade e no escuro da fresta
export const SURF_GLSL_ULTRA = ("float surfAlt = 0.5;\n" + SURF_GLSL)
  .replace("return texture(tSurfC, vec3(uv, layer)).rgb * 2.0;", "vec4 lida = texture(tSurfC, vec3(uv, layer));\n  surfAlt = lida.a;\n  return lida.rgb * 2.0;")
  .replace("return (texture(tSurfC, vec3(a, layer)).rgb * w.x + texture(tSurfC, vec3(b, layer)).rgb * w.y + texture(tSurfC, vec3(c, layer)).rgb * w.z) * 2.0;", "vec4 lida = texture(tSurfC, vec3(a, layer)) * w.x + texture(tSurfC, vec3(b, layer)) * w.y + texture(tSurfC, vec3(c, layer)) * w.z;\n  surfAlt = lida.a;\n  return lida.rgb * 2.0;");

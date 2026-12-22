import * as THREE from "three";
import { PHOTO, photoTexture } from "./photo";
import { DETAIL, DETAIL_AMOUNT, DETAIL_SCALE, detailTexture } from "./detail";
import { TERRAIN_GLSL } from "../sim/terrain";

// Relevo: todo shader de vértice padrão do three soma a altura do terreno (no xz do mundo) à
// posição — inclusive o das sombras. A lógica do jogo continua plana.
if (!THREE.ShaderChunk.common.includes("terrainH")) {
  THREE.ShaderChunk.common += TERRAIN_GLSL;
  THREE.ShaderChunk.project_vertex = THREE.ShaderChunk.project_vertex.replace(
    "mvPosition = modelViewMatrix * mvPosition;",
    "mvPosition = viewMatrix * tW(modelMatrix * mvPosition);",
  );
  THREE.ShaderChunk.worldpos_vertex = THREE.ShaderChunk.worldpos_vertex.replace(
    "worldPosition = modelMatrix * worldPosition;",
    "worldPosition = tW(modelMatrix * worldPosition);",
  );
}

let gradient: THREE.DataTexture | null = null;

// Visual "liso" (estilo 3, à la MMOs 3D dos anos 2000): sombreado em degradê em vez de faixas,
// texturas filtradas em vez de pixel. Uniformes compartilhados por todos os materiais.
export const LOOK = {
  smooth: false,
  uSoft: { value: 0 },
  uGrid: { value: 16 }, // grade de "pixel" da água (0 = sem grade)
  uTime: { value: 0 }, // relógio do vento e das sombras de nuvem
  uCamD: { value: 8.5 }, // distância da câmera ao personagem (copa no meio do caminho some)
};
// texturas pintadas pixel a pixel (chão, pedra, madeira…) que trocam de filtro com o estilo
export const PIXEL_TEXTURES = new Set<THREE.Texture>();
export function applyTexFilter(t: THREE.Texture) {
  const f = LOOK.smooth ? THREE.LinearFilter : THREE.NearestFilter;
  if (t.magFilter !== f) {
    t.magFilter = f;
    t.minFilter = f;
    t.needsUpdate = true;
  }
}
export function setSmoothLook(on: boolean) {
  LOOK.smooth = on;
  LOOK.uSoft.value = on ? 1 : 0;
  LOOK.uGrid.value = on ? 0 : 16;
  const g = animeGradient();
  const f = on ? THREE.LinearFilter : THREE.NearestFilter;
  g.minFilter = g.magFilter = f;
  g.needsUpdate = true;
  PIXEL_TEXTURES.forEach(applyTexFilter);
}

// rampa de 4 tons com filtro nearest — sombreamento "chapado" típico de pixel art
export function toonGradient(): THREE.DataTexture {
  if (gradient) return gradient;
  const data = new Uint8Array([70, 130, 200, 255]);
  gradient = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
  gradient.minFilter = THREE.NearestFilter;
  gradient.magFilter = THREE.NearestFilter;
  gradient.needsUpdate = true;
  return gradient;
}

export function toon(color: string, emissive = "#000000", emissiveIntensity = 1): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: toonGradient(),
    emissive,
    emissiveIntensity,
  });
}

// rampa de 2 tons (luz / sombra com corte seco) usada nos personagens — cel shading de anime
let gradient2: THREE.DataTexture | null = null;
export function animeGradient(): THREE.DataTexture {
  if (gradient2) return gradient2;
  // 3 tons: sombra funda, meia-sombra no terminador e luz — mais volume que 2 tons
  const data = new Uint8Array([96, 164, 255, 255]);
  gradient2 = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
  gradient2.minFilter = THREE.NearestFilter;
  gradient2.magFilter = THREE.NearestFilter;
  gradient2.needsUpdate = true;
  return gradient2;
}

// Material de personagem estilo anime: toon de 2 tons + sombra puxada pro roxo (em vez de
// só escurecer) + luz de contorno (rim light) no lado iluminado da silhueta.
// Uniformes de detalhe compartilhados por todos os materiais
const DETAIL_UNIFORMS = {
  tDetail: { value: null as THREE.DataArrayTexture | null },
  uDetailScale: { value: DETAIL_SCALE },
  uDetailAmount: { value: DETAIL_AMOUNT },
  tPhoto: { value: null as THREE.DataArrayTexture | null },
};

// Detalhe por projeção triplanar nas coordenadas do próprio modelo (sem UV): a camada vem do
// atributo "tex" de cada vértice (0 = sem detalhe). No chão ("ground") a camada é escolhida
// pela cor do pixel: grama onde é verde, terra onde é marrom.
const DETAIL_GLSL = /* glsl */ `
uniform highp sampler2DArray tDetail;
uniform float uDetailScale[14];
uniform float uDetailAmount[14];
uniform highp sampler2DArray tPhoto;
varying float vTex;
varying vec3 vLP;
varying vec3 vLN;
// camadas que usam textura de foto: índice na tPhoto, escala (repetições por unidade) e força
const float PH_IDX[14] = float[14](-1.0, 5.0, 4.0, 6.0, -1.0, -1.0, -1.0, -1.0, 8.0, 7.0, -1.0, -1.0, -1.0, -1.0);
const float PH_SC[14] = float[14](1.0, 0.55, 0.32, 0.45, 1.0, 1.0, 1.0, 1.0, 0.42, 0.3, 1.0, 1.0, 1.0, 1.0);
const float PH_AM[14] = float[14](0.0, 1.0, 1.0, 0.85, 0.0, 0.0, 0.0, 0.0, 0.9, 0.7, 0.0, 0.0, 0.0, 0.0);
vec3 triDetail(float layer) {
  int li = int(layer + 0.5);
  vec3 w = pow(abs(normalize(vLN)) + 1e-4, vec3(4.0));
  w /= (w.x + w.y + w.z);
  float pi = PH_IDX[li];
  if (pi >= 0.0) {
    float ps = PH_SC[li];
    vec3 a = texture(tPhoto, vec3(vLP.zy * ps, pi)).rgb;
    vec3 b = texture(tPhoto, vec3(vLP.xz * ps, pi)).rgb;
    vec3 c = texture(tPhoto, vec3(vLP.xy * ps, pi)).rgb;
    vec3 d = a * w.x + b * w.y + c * w.z;
    return mix(vec3(1.0), d * 2.0, PH_AM[li]);
  }
  float sc = uDetailScale[li];
  vec3 a = texture(tDetail, vec3(vLP.zy * sc, layer)).rgb;
  vec3 b = texture(tDetail, vec3(vLP.xz * sc, layer)).rgb;
  vec3 c = texture(tDetail, vec3(vLP.xy * sc, layer)).rgb;
  vec3 d = a * w.x + b * w.y + c * w.z;
  return mix(vec3(1.0), d * 2.0, uDetailAmount[li]);
}
#ifdef CHAR
// relevo da superfície do personagem (altura em metros): dobra no pano, grão e vinco no couro,
// martelado no metal, fio no cabelo e no pelo
float triH(vec3 p, vec3 w, float layer) {
  return texture(tDetail, vec3(p.zy, layer)).r * w.x + texture(tDetail, vec3(p.xz, layer)).r * w.y + texture(tDetail, vec3(p.xy, layer)).r * w.z - 0.5;
}
float charH(vec3 p, vec3 w) {
  int li = int(vTex + 0.5);
  if (li == 5) return triH(p * 1.7, w, 13.0) * 0.022 + triH(p * 9.0, w, 5.0) * 0.0009;
  if (li == 6) return triH(p * 2.1 + 0.3, w, 13.0) * 0.011 + triH(p * 4.0, w, 6.0) * 0.0022;
  if (li == 7) return triH(p * 2.6, w, 7.0) * 0.0006;
  #ifdef FUR
  // pelo do bicho: fios ao longo do corpo, em tufos
  if (li == 12) return triH(p * vec3(3.2, 1.7, 3.2), w, 12.0) * 0.02 + triH(p * vec3(1.5, 0.8, 1.5), w, 13.0) * 0.03;
  #endif
  if (li == 12) return triH(p * vec3(5.0, 2.4, 5.0), w, 12.0) * 0.0045;
  return 0.0;
}
// o que um metal polido refletiria no vale: céu em cima, linha do horizonte, campo embaixo
vec3 envRef(vec3 r) {
  vec3 sky = mix(vec3(0.95, 0.98, 1.0), vec3(0.42, 0.6, 0.92), smoothstep(0.05, 0.8, r.y));
  vec3 gnd = mix(vec3(0.24, 0.23, 0.18), vec3(0.2, 0.23, 0.12), smoothstep(0.0, 0.7, -r.y));
  return mix(gnd, sky, smoothstep(-0.3, 0.16, r.y + sin(r.x * 7.0 + r.z * 5.0) * 0.05));
}
#endif
vec3 ph(vec2 uv, float i) { return texture(tPhoto, vec3(uv, i)).rgb * 2.0; }
`;

// Vento: folhagem (camada "foliage"), grama/trigo (camada "grass") e materiais com `sway` balançam,
// mais no alto que na base, com fase pela posição de cada instância (cada árvore no seu tempo)
const SWAY_GLSL = /* glsl */ `
{
  #ifdef USE_INSTANCING
    vWY = (instanceMatrix * vec4(position, 1.0)).y;
    vec2 swP = instanceMatrix[3].xz;
  #else
    vWY = (modelMatrix * vec4(position, 1.0)).y;
    vec2 swP = modelMatrix[3].xz;
  #endif
  // cartões de folha: o próprio "tex" é o peso do balanço (0 = preso, 1 = solto)
  #ifdef LEAF
    float swK = tex;
    if (swK > 0.0) {
      float fl = sin(uTime * 5.3 + position.x * 7.0 + swP.x) * sin(uTime * 3.7 + position.z * 6.0 + swP.y);
      transformed += normal * fl * 0.012 * swK;
    }
  #else
    float swK = (abs(tex - 11.0) < 0.5 || abs(tex - 4.0) < 0.5) ? 1.0 : uSwayAll;
  #endif
  if (swK > 0.0 && position.y > 0.05) {
    float y = position.y;
    float a = 0.075 * y / (1.0 + y * 0.6) * swK;
    float ph = swP.x * 0.21 + swP.y * 0.17;
    transformed.x += (sin(uTime * 1.4 + ph) + 0.4 * sin(uTime * 3.1 + ph * 2.3)) * a;
    transformed.z += cos(uTime * 1.1 + ph * 1.3) * a * 0.6;
  }
}
`;

export function animeMaterial(opts: { vertexColors?: boolean; color?: string; ground?: boolean; detail?: number; sway?: boolean; leaf?: boolean; char?: boolean; fur?: boolean } = {}): THREE.MeshToonMaterial {
  const m = new THREE.MeshToonMaterial({
    vertexColors: opts.vertexColors ?? true,
    color: opts.color ?? "#ffffff",
    gradientMap: animeGradient(),
    emissive: new THREE.Color(0, 0, 0),
    side: THREE.DoubleSide,
  });
  if (opts.char) m.defines = { ...m.defines, CHAR: "" };
  if (opts.fur) m.defines = { ...m.defines, FUR: "" };
  if (opts.leaf) m.defines = { ...m.defines, LEAF: "" };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSoft = LOOK.uSoft;
    if (!DETAIL_UNIFORMS.tDetail.value) DETAIL_UNIFORMS.tDetail.value = detailTexture();
    if (!DETAIL_UNIFORMS.tPhoto.value) DETAIL_UNIFORMS.tPhoto.value = photoTexture();
    Object.assign(sh.uniforms, DETAIL_UNIFORMS);
    sh.uniforms.uTime = LOOK.uTime;
    sh.uniforms.uSwayAll = { value: opts.sway ? 1 : 0 };
    sh.vertexShader =
      "attribute float tex;\nuniform float uTime;\nuniform float uSwayAll;\nvarying float vTex;\nvarying vec3 vLP;\nvarying vec3 vLN;\nvarying vec2 vWXZ;\nvarying float vWY;\n" +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n\tvTex = tex;\n\tvLP = position;\n\tvLN = normal;\n#ifdef FUR\n\tvLP = position.xzy;\n\tvLN = normal.xzy;\n#endif\n\tvWXZ = (modelMatrix * vec4(position, 1.0)).xz;\n" + SWAY_GLSL,
      );
    // chão: a normal vem da inclinação do relevo (encosta iluminada / na sombra)
    if (opts.ground)
      sh.vertexShader = sh.vertexShader.replace(
        "#include <beginnormal_vertex>",
        "#include <beginnormal_vertex>\n\tobjectNormal = terrainNormal((modelMatrix * vec4(position, 1.0)).xz);",
      );
    sh.uniforms.uCamD = LOOK.uCamD;
    sh.fragmentShader = "uniform float uTime;\nuniform float uCamD;\nvarying float vWY;\nvarying vec2 vWXZ;\n" + DETAIL_GLSL + sh.fragmentShader.replace(
      "#include <color_fragment>",
      opts.ground
        ? /* glsl */ `#include <color_fragment>
        {
          // chão: folhinhas de grama no verde, torrões na terra (2 tamanhos pra não repetir;
          // escalas com número inteiro de repetições por bloco de 32 m, sem emenda entre blocos)
          // texturas de foto (grama, terra, chão de mata, musgo, rocha) em 2 escalas pra não
          // repetir; a pintura do chão escolhe qual e dá a cor
          vec3 base = diffuseColor.rgb;
          float lum = dot(base, vec3(0.333));
          float green = clamp((base.g - max(base.r, base.b)) * 6.0, 0.0, 1.0);
          float dark = smoothstep(0.24, 0.12, lum);
          vec3 tn = terrainNormal(vWXZ);
          float slope = smoothstep(0.32, 0.55, 1.0 - tn.y);
          vec2 p = vLP.xz;
          vec2 q = p * 0.25 + vec2(0.37, 0.11);
          vec3 gA = ph(p * 0.5, ${PHOTO.grass}.0) * mix(vec3(1.0), ph(q * 0.5, ${PHOTO.moss}.0), 0.35);
          vec3 dA = ph(p * 0.4375, ${PHOTO.dirt}.0) * mix(vec3(1.0), ph(q, ${PHOTO.dirt}.0), 0.3);
          vec3 fA = ph(p * 0.375, ${PHOTO.forest}.0) * mix(vec3(1.0), ph(q * 0.75, ${PHOTO.moss}.0), 0.5);
          vec3 rA = ph(p * 0.3125, ${PHOTO.rock}.0) * mix(vec3(1.0), ph(q * 0.5, ${PHOTO.rock}.0), 0.3);
          vec3 det = mix(dA, gA, green);
          det = mix(det, fA, dark * 0.85);
          det = mix(det, rA, slope);
          // manchas grandes (a própria foto de grama/musgo bem ampliada) quebram o verde chapado
          vec3 big = ph(p * 0.0625 + 0.21, ${PHOTO.moss}.0) * ph(p * 0.03125 + 0.63, ${PHOTO.grass}.0);
          det *= mix(vec3(1.0), big, 0.55);
          diffuseColor.rgb *= pow(max(det, vec3(0.0)), vec3(1.45));
          // sombras de nuvem passando devagar pelo chão
          vec2 cp = vWXZ * 0.011 + uTime * vec2(0.012, 0.005);
          vec3 c1 = texture(tDetail, vec3(cp * 0.25, ${DETAIL.plaster}.0)).rgb;
          float cl = smoothstep(0.5, 0.62, c1.r + sin(cp.x * 3.1) * 0.05 + sin(cp.y * 2.3 + 1.0) * 0.05);
          diffuseColor.rgb *= 1.0 - cl * 0.2;
        }`
        : opts.detail
          ? /* glsl */ `#include <color_fragment>
        diffuseColor.rgb *= triDetail(${opts.detail}.0);`
          : opts.leaf
            ? "#include <color_fragment>"
            : /* glsl */ `#include <color_fragment>
        if (vTex > 0.5) diffuseColor.rgb *= triDetail(vTex);
        #ifndef CHAR
        {
          // recorte: telhado, tronco ou parede na frente do personagem vira transparência pontilhada
          float hd = (1.0 - smoothstep(0.9, 1.9, length(vViewPosition.xy))) * (1.0 - smoothstep(uCamD - 2.4, uCamD - 1.3, vViewPosition.z)) * smoothstep(1.3, 1.9, vWY);
          if (hd * 0.86 > fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard;
        }
        #endif`,
    );
    if (opts.char)
      sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>", /* glsl */ `#include <normal_fragment_maps>
        if (vTex > 4.5) {
          vec3 hw = pow(abs(normalize(vLN)) + 1e-4, vec3(4.0));
          hw /= (hw.x + hw.y + hw.z);
          float h0 = charH(vLP, hw);
          float hx = charH(vLP + dFdx(vLP), hw) - h0, hy = charH(vLP + dFdy(vLP), hw) - h0;
          vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
          vec3 r1 = cross(py, normal), r2 = cross(normal, px);
          float dt = dot(px, r1);
          if (abs(dt) > 1e-10) normal = normalize(abs(dt) * normal - sign(dt) * (hx * r1 + hy * r2));
          // o vale da dobra também escurece a cor (pintado, não só iluminado)
          if (vTex < 6.5) diffuseColor.rgb *= 1.0 + clamp(h0 * 18.0, -0.28, 0.16);
        }`);
    // folha: a normal é a da copa (não vira no verso do cartão), a borda recortada não some de
    // longe (alpha compensado pelo mipmap) e a luz atravessa quando se olha contra o sol
    if (opts.leaf)
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <map_fragment>", /* glsl */ `#include <map_fragment>
        {
          vec2 tp = vMapUv * 2048.0;
          float lod = max(0.0, 0.5 * log2(max(dot(dFdx(tp), dFdx(tp)), dot(dFdy(tp), dFdy(tp)))));
          diffuseColor.a = min(1.0, diffuseColor.a * (1.0 + lod * 0.28));
          #ifndef GRASS
            // copa na frente do personagem fica rala, pra ele nunca sumir embaixo da árvore
            float hide = (1.0 - smoothstep(1.5, 3.0, length(vViewPosition.xy))) * (1.0 - smoothstep(uCamD - 2.4, uCamD - 1.1, vViewPosition.z));
            hide *= smoothstep(1.5, 2.4, vWY);
            float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
            if (hide * 0.9 > ign) discard;
          #endif
        }`)
        .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n\tnormal = normalize(vNormal);\n\tnonPerturbedNormal = normal;");
    // brilho especular só onde o modelo marcou metal (atributo "shine"; 0 no resto)
    sh.vertexShader = "attribute float shine;\nvarying float vShine;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n\tvShine = shine;");
    sh.fragmentShader = "uniform float uSoft;\nvarying float vShine;\n" + sh.fragmentShader;
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <opaque_fragment>",
      /* glsl */ `
      {
        vec3 nv = normalize(normal);
        float rim = 1.0 - clamp(nv.z, 0.0, 1.0);
        #if NUM_DIR_LIGHTS > 0
          vec3 ld = directionalLights[0].direction;
        #else
          vec3 ld = normalize(vec3(0.4, 0.8, 0.4));
        #endif
        float ndl = dot(nv, ld);
        float lit = mix(smoothstep(-0.02, 0.06, ndl), smoothstep(-0.35, 0.55, ndl), uSoft);
        // sombra com tom frio/roxo, luz levemente quente
        outgoingLight *= mix(vec3(0.76, 0.72, 1.0), vec3(1.05, 1.0, 0.95), lit);
        float rimMask = mix(smoothstep(0.62, 0.68, rim), smoothstep(0.5, 0.85, rim) * 0.45, uSoft) * smoothstep(-0.15, 0.25, ndl);
        outgoingLight += diffuseColor.rgb * vec3(1.0, 0.95, 0.85) * rimMask * 0.55;
        #ifdef CHAR
          // personagem e bicho sempre legíveis: luz de preenchimento na sombra
          outgoingLight += diffuseColor.rgb * vec3(0.34, 0.33, 0.36) * (1.0 - lit * 0.6);
          if (vTex < 0.5) {
            // pele: a luz se espalha por baixo e avermelha a passagem pra sombra
            float sss = smoothstep(-0.5, 0.0, ndl) * (1.0 - smoothstep(0.05, 0.55, ndl));
            outgoingLight += diffuseColor.rgb * vec3(0.3, 0.07, 0.02) * sss;
          }
          if (vShine > 0.01) {
            vec3 rw = inverseTransformDirection(reflect(-normalize(vViewPosition), nv), viewMatrix);
            float fr = pow(1.0 - clamp(dot(nv, normalize(vViewPosition)), 0.0, 1.0), 3.0);
            vec3 env = envRef(rw) * mix(diffuseColor.rgb * 1.25, vec3(1.0), fr * 0.5);
            outgoingLight = mix(outgoingLight, env * (0.55 + 0.55 * lit), 0.62 * vShine);
          }
        #endif
        #ifdef LEAF
          outgoingLight += diffuseColor.rgb * vec3(0.16, 0.2, 0.12) * (1.0 - lit);
          float back = pow(max(dot(-normalize(vViewPosition), ld), 0.0), 3.0);
          outgoingLight += diffuseColor.rgb * vec3(1.0, 0.95, 0.55) * back * 0.55;
        #endif
        if (vShine > 0.01) {
          vec3 hv = normalize(ld + normalize(vViewPosition));
          float sp = pow(max(dot(nv, hv), 0.0), 18.0);
          // reflexo em dois degraus: borda clara larga e ponto de luz quase branco
          outgoingLight += diffuseColor.rgb * mix(step(0.25, sp), smoothstep(0.05, 0.5, sp), uSoft) * 0.35 * vShine;
          outgoingLight += vec3(1.0, 0.97, 0.9) * mix(step(0.6, sp), smoothstep(0.45, 0.9, sp), uSoft) * 0.5 * vShine;
        }
      }
      #include <opaque_fragment>`,
    );
  };
  m.customProgramCacheKey = () => (opts.ground ? "anime-c1-ground" : opts.leaf ? "anime-c1-leaf" : opts.char ? `anime-c1-char${opts.fur ? "-fur" : ""}` : opts.detail ? `anime-c1-d${opts.detail}` : `anime-c1${opts.sway ? "-sw" : ""}`);
  return m;
}

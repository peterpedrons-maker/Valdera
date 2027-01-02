import * as THREE from "three";
import "./shader-leve";
import { SURF, SURF_GLSL as SURF_BASE, SURF_GLSL_ULTRA, SURF_M, SURF_N, SURF_UNIFORMS, TRI, loadSurfaces } from "./surface";
import { DETAIL_AMOUNT, DETAIL_SCALE, detailTexture } from "./detail";
import { terrainH } from "../sim/terrain";
import { poeRelevo, RELEVO_GLSL } from "./relevo";
import { CINE, CINE_GLSL, FOLHA_GLSL, RUG_GLSL, U as ULTRA } from "./cine";

const SURF_GLSL = CINE ? SURF_GLSL_ULTRA : SURF_BASE;
if (CINE) SURF_UNIFORMS.uRelief.value = 1.5;

// O desenho sobe com o terreno (logo abaixo), mas a conta de "está na tela?" do three não sabia: em lugar alto, pedra, sacolinha e portal sumiam e só a sombra ficava (02/01/2027).
// Quem ela jogaria fora passa por uma segunda conta, na altura de verdade. Nada que já aparecia deixa de aparecer
{
  const F = THREE.Frustum.prototype as THREE.Frustum & { comRelevo?: boolean }, era = F.intersectsObject, bola = new THREE.Sphere();
  if (!F.comRelevo) {
    F.comRelevo = true;
    F.intersectsObject = function (o: THREE.Object3D) {
      if (era.call(this, o)) return true;
      const m = o as THREE.Mesh & { boundingSphere?: THREE.Sphere | null }, b = m.boundingSphere ?? m.geometry?.boundingSphere;
      if (!b) return false;
      bola.copy(b).applyMatrix4(o.matrixWorld);
      const h = terrainH(bola.center.x, bola.center.z);
      if (Math.abs(h) < 0.3) return false;
      bola.center.y += h;
      return this.intersectsSphere(bola);
    };
  }
}

// Relevo: todo shader de vértice padrão do three soma a altura do terreno (no xz do mundo) à
// posição — inclusive o das sombras. A lógica do jogo continua plana.
if (!THREE.ShaderChunk.common.includes("terrainH")) {
  THREE.ShaderChunk.common += RELEVO_GLSL;
  THREE.ShaderChunk.project_vertex = THREE.ShaderChunk.project_vertex.replace(
    "mvPosition = modelViewMatrix * mvPosition;",
    `vec4 tWp = modelMatrix * mvPosition;
    float tRel = tWp.y; // altura acima do chão
#if defined(USE_INSTANCING)
    tWp.y += terrainH((modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xz);
#elif defined(USE_SKINNING) || defined(CHAR)
    tWp.y += terrainH(modelMatrix[3].xz);
#else
    tWp = tW(tWp);
#endif
    mvPosition = viewMatrix * tWp;`,
  );
  // gente e bicho são desenhados inclinados pra câmera (stance.ts), mas na profundidade continuam em
  // pé: a cabeça não entra na parede de trás nem o pé no chão
  THREE.ShaderChunk.project_vertex += `
#ifdef CHAR
  {
    vec4 q = mvPosition;
    q.z += max(0.0, tRel) * 0.4 + 0.42;
    vec4 c = projectionMatrix * q;
    gl_Position.z = c.z / c.w * gl_Position.w;
  }
#endif
`;
  THREE.ShaderChunk.worldpos_vertex = THREE.ShaderChunk.worldpos_vertex.replace(
    "worldPosition = modelMatrix * worldPosition;",
    `worldPosition = modelMatrix * worldPosition;
#if defined(USE_INSTANCING)
    worldPosition.y += terrainH((modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xz);
#elif defined(USE_SKINNING) || defined(CHAR)
    worldPosition.y += terrainH(modelMatrix[3].xz);
#else
    worldPosition = tW(worldPosition);
#endif`,
  );
}

let gradient: THREE.DataTexture | null = null;

// Visual "liso" (estilo 3, à la MMOs 3D dos anos 2000): sombreado em degradê em vez de faixas,
// texturas filtradas em vez de pixel. Uniformes compartilhados por todos os materiais.
export const LOOK = {
  smooth: false,
  uSoft: { value: 0 },
  uGrid: { value: 16 }, // grade de "pixel" da água (0 = sem grade)
  uNuvem: { value: 0 }, // força da sombra de nuvem: 0 em casa, masmorra e de noite (Game.ts)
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
};

// Detalhe por projeção triplanar nas coordenadas do próprio modelo (sem UV): a camada vem do
// atributo "tex" de cada vértice (0 = sem detalhe). No chão ("ground") a camada é escolhida
// pela cor do pixel: grama onde é verde, terra onde é marrom.
const DETAIL_GLSL = /* glsl */ `
uniform highp sampler2DArray tDetail;
uniform float uDetailScale[16];
uniform float uDetailAmount[16];
varying float vTex;
varying vec3 vLP;
varying vec3 vLN;
vec3 triDetail(float layer) {
  int li = int(layer + 0.5);
  vec3 w = pow(abs(normalize(vLN)) + 1e-4, vec3(4.0));
  w /= (w.x + w.y + w.z);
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
// uma saída só e uma leitura por camada: a escada de saídas obrigava o compilador do Windows a ler todas
float charH(vec3 p, vec3 w) {
  int li = int(vTex + 0.5);
  vec3 q = p;
  float cam = 13.0, k = 0.0;
  if (li == 5) { q = p * 1.1; k = 0.012; }
  else if (li == 6) { q = p * 1.3 + 0.3; k = 0.006; }
  #ifdef FUR
  // pelo do bicho: fios ao longo do corpo, em tufos largos (desenho animado, não fio a fio)
  else if (li == 12) { q = p * vec3(1.5, 0.8, 1.5); k = 0.012; }
  #else
  else if (li == 12) { q = p * vec3(5.0, 2.4, 5.0); cam = 12.0; k = 0.0045; }
  #endif
  else if (li == 14) { q = p * 3.4; cam = 14.0; k = 0.0026; }
  else if (li == 15) { q = p * 2.3; cam = 15.0; k = 0.0075; }
  float h = triH(q, w, cam) * k;
  if (li == 14) h += triH(p * 0.9 + 0.2, w, 13.0) * 0.009;
  return h;
}
// o que um metal polido refletiria no vale: céu em cima, linha do horizonte, campo embaixo
vec3 envRef(vec3 r) {
  vec3 sky = mix(vec3(0.95, 0.98, 1.0), vec3(0.42, 0.6, 0.92), smoothstep(0.05, 0.8, r.y));
  vec3 gnd = mix(vec3(0.24, 0.23, 0.18), vec3(0.2, 0.23, 0.12), smoothstep(0.0, 0.7, -r.y));
  return mix(gnd, sky, smoothstep(-0.3, 0.16, r.y + sin(r.x * 7.0 + r.z * 5.0) * 0.05));
}
#endif
`;

// Vento: folhagem (camada "foliage"), grama/trigo (camada "grass") e materiais com `sway` balançam,
// mais no alto que na base, com fase pela posição de cada instância (cada árvore no seu tempo)
const INST_GLSL = /* glsl */ `
  #ifdef USE_INSTANCING
    vWY = (instanceMatrix * vec4(position, 1.0)).y;
  #else
    vWY = (modelMatrix * vec4(position, 1.0)).y;
  #endif
`;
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
    float swK = uSwayAll;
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

// Chão em camadas. O mapa pintado (16 pontos por metro) diz o TOM do gramado e quanto de cada
// material tem ali; quem desenha a borda é a altura das próprias texturas: a grama entra pelas
// juntas do calçamento, a folha cai por cima da terra — sem borrão.
let none: THREE.DataTexture | null = null;
const noWeights = () => {
  if (!none) (none = new THREE.DataTexture(new Uint8Array(4), 1, 1)).needsUpdate = true;
  return none;
};
const TERRA = new THREE.Color().setRGB(0.238, 0.166, 0.1, THREE.LinearSRGBColorSpace);
const AREIA = new THREE.Color().setRGB(0.38, 0.305, 0.19, THREE.LinearSRGBColorSpace);
const L = (code: number) => `${code - 1}.0, ${SURF_M[code - 1].toFixed(2)}`;
const GROUND_GLSL = /* glsl */ `
uniform sampler2D tW1;
uniform sampler2D tW2;
uniform vec3 uAreia;
uniform vec3 uTerra;
vec2 gDx, gDy, gP;
vec3 gCol; vec2 gSl; float gTop, gH;
// amostra um material (cor e inclinação) e devolve a altura dele
float gSample(float layer, float m, vec2 off, out vec3 c, out vec2 s) {
  vec2 uv = gP / m + off;
  vec4 t = textureGrad(tSurfC, vec3(uv, layer), gDx / m, gDy / m);
  s = 1.0 - 2.0 * textureGrad(tSurfN, vec3(uv, layer), gDx / m, gDy / m).rg;
  c = pow(t.rgb * 2.0, vec3(2.2));
  return t.a;
}
// ck: quanto do contraste da pintura fica (chão é fundo: laje forte só em paredão)
void gPut(float w, float layer, float m, vec3 tint, float bias, float hk, float sk, float ck) {
  if (w < 0.01) return;
  vec3 c; vec2 s;
  float h = gSample(layer, m, vec2(0.0), c, s);
  // cobre quem está embaixo onde peso + altura vencem (transição de uns 4 cm)
  float a = smoothstep(-0.09, 0.09, w + (h - 0.5) * hk - (gH - 0.5) * 0.35 - 0.5 + bias) * step(0.01, w);
  gCol = mix(gCol, mix(vec3(1.0), c, ck) * tint, a);
  gSl = mix(gSl, s * sk, a);
  gH = mix(gH, h, a);
}
vec3 groundColor(vec4 base, vec2 mapUv) {
  gP = vWXZ;
  gDx = dFdx(gP);
  gDy = dFdy(gP);
  vec4 w1 = texture2D(tW1, mapUv), w2 = texture2D(tW2, mapUv);
  // gramado: duas amostras deslocadas, trocadas em manchas, pra não repetir
  float k = sin(gP.x * 0.83 + sin(gP.y * 0.61) * 1.7) * sin(gP.y * 0.71 + sin(gP.x * 0.47) * 1.9);
  vec3 c0, c1; vec2 s0, s1;
  // no meio de cada mancha só uma das duas aparece: a outra nem é lida
  float h0 = 0.5, h1 = 0.5;
  if (k < 0.72) h0 = gSample(${L(SURF.grama)}, vec2(0.0), c0, s0);
  if (k > -0.72) h1 = gSample(${L(SURF.grama)} * 1.13, vec2(0.37, 0.61), c1, s1);
  if (k >= 0.72) (c0 = c1), (s0 = s1), (h0 = h1), (k = 1.0);
  else if (k <= -0.72) (c1 = c0), (s1 = s0), (h1 = h0), (k = 0.0);
  else k = smoothstep(-0.12, 0.12, k * 0.6 + (h1 - h0) * 0.7);
  gCol = mix(c0, c1, k) * base.rgb;
  gSl = mix(s0, s1, k) * 0.9;
  gH = mix(h0, h1, k);
  gPut(w1.g, ${L(SURF.folhico)}, mix(vec3(0.135, 0.108, 0.052), vec3(0.205, 0.115, 0.05), w2.a), 0.0, 0.7, 0.9, 1.0);
  gPut(w1.r, ${L(SURF.terra)}, uTerra, 0.0, 0.42, 1.0, 1.0);
  gPut(w1.a, ${L(SURF.cascalho)}, uAreia, 0.0, 0.35, 1.0, uAreia.b > 0.3 ? 0.35 : 0.9);
  gPut(w2.r, ${L(SURF.arada)}, vec3(0.215, 0.118, 0.055), 0.0, 0.3, 1.0, 0.85);
  gPut(w2.g, ${L(SURF.rocha)}, vec3(0.255, 0.228, 0.20), 0.0, 0.6, 0.35, 0.36);
  gPut(w1.b, ${L(SURF.calcada)}, vec3(0.196, 0.186, 0.178), 0.1, 0.5, 0.7, 0.85);
  // pinceladas largas de sol e sombra atravessando o chão: quebra o tapete sem pôr detalhe miúdo
  {
    float pa = sin(gP.x * 0.21 + sin(gP.y * 0.17) * 1.8) * sin(gP.y * 0.24 + sin(gP.x * 0.13 + 1.7) * 2.0);
    gCol *= mix(vec3(0.90, 0.94, 1.05), vec3(1.07, 1.03, 0.93), smoothstep(-0.45, 0.45, pa));
  }
  gCol *= nuvem(gP);
  // molhado: fundo do raso e beira d'água
  gCol *= mix(vec3(1.0), vec3(0.5, 0.56, 0.58), w2.b);
  surfDh = vec2(dot(gSl, gDx), dot(gSl, gDy));
  // sombra de contato pintada
  return gCol * base.a;
}
`;

// Sombra de nuvem: mancha larga e macia que atravessa o mapa devagar, fria, nunca preta. A mesma conta no chão, no mato, na casa e em
// quem anda, então tudo entra na sombra junto.
export const NUVEM_GLSL = /* glsl */ `
uniform float uNuvem;
vec3 nuvem(vec2 p) {
  vec2 q = p * 0.062 + vec2(uTime * 0.07, uTime * 0.03);
  float n = sin(q.x + sin(q.y * 1.3 + 1.0) * 1.6) * sin(q.y * 1.1 + sin(q.x * 0.8) * 1.8) + 0.3 * sin(q.x * 2.7 + q.y * 1.9 + sin(q.y * 2.3));
  return mix(vec3(1.0), vec3(0.7, 0.77, 0.9), uNuvem * smoothstep(0.1, 0.8, n));
}
`;
const NUVEM_COR = /* glsl */ `
#if (defined(USE_COLOR) || defined(USE_COLOR_ALPHA) || defined(USE_INSTANCING_COLOR)) && !defined(GRASS)
  #ifdef USE_INSTANCING
    vColor.rgb *= nuvem((modelMatrix * instanceMatrix * vec4(position, 1.0)).xz);
  #else
    vColor.rgb *= nuvem((modelMatrix * vec4(position, 1.0)).xz);
  #endif
#endif
`;
const INTEIRO = { value: 0 }; // `some` de 0 a 1 faz a peça sumir pontilhada (telhado da casa em que se entrou)
export function animeMaterial(opts: { vertexColors?: boolean; color?: string; ground?: boolean; weights?: [THREE.Texture, THREE.Texture]; detail?: number; sway?: boolean; leaf?: boolean; char?: boolean; fur?: boolean; areia?: string; terra?: string; some?: { value: number } } = {}): THREE.MeshToonMaterial {
  const m = new THREE.MeshToonMaterial({
    vertexColors: opts.vertexColors ?? true,
    color: opts.color ?? "#ffffff",
    gradientMap: animeGradient(),
    emissive: new THREE.Color(0, 0, 0),
    side: THREE.DoubleSide,
  });
  m.forceSinglePass = true; // transparente (sumiço, sombra) numa passada só: em duas, o three troca de programa a cada quadro
  if (opts.char) m.defines = { ...m.defines, CHAR: "" };
  if (opts.fur) m.defines = { ...m.defines, FUR: "" };
  if (opts.leaf) m.defines = { ...m.defines, LEAF: "" };
  m.onBeforeCompile = (sh) => {
    poeRelevo(sh);
    if (opts.ground) Object.assign(sh.uniforms, { tW1: { value: opts.weights?.[0] ?? noWeights() }, tW2: { value: opts.weights?.[1] ?? noWeights() }, uAreia: { value: opts.areia ? new THREE.Color(opts.areia) : AREIA }, uTerra: { value: opts.terra ? new THREE.Color(opts.terra) : TERRA } });
    sh.uniforms.uSoft = LOOK.uSoft;
    if (opts.char && !DETAIL_UNIFORMS.tDetail.value) DETAIL_UNIFORMS.tDetail.value = detailTexture();
    if (opts.char) Object.assign(sh.uniforms, DETAIL_UNIFORMS);
    loadSurfaces();
    Object.assign(sh.uniforms, SURF_UNIFORMS);
    if (CINE) Object.assign(sh.uniforms, { tRuido: ULTRA.tRuido, tCeu: ULTRA.tCeu, uCeuCor: ULTRA.uCeuCor, uRug: ULTRA.uRug });
    const world = !opts.char && !opts.leaf; // cenário: superfícies do padrão visual, com relevo
    sh.uniforms.uTime = LOOK.uTime;
    sh.uniforms.uNuvem = LOOK.uNuvem;
    sh.uniforms.uSwayAll = { value: opts.sway ? 1 : 0 };
    sh.vertexShader =
      "attribute float tex;\nattribute vec2 suv;\nvarying vec2 vSuv;\nvarying vec3 vSP;\nvarying vec3 vSN;\nuniform float uTime;\nuniform float uSwayAll;\nvarying float vTex;\nvarying vec3 vLP;\nvarying vec3 vLN;\nvarying vec2 vWXZ;\nvarying float vWY;\n" + NUVEM_GLSL +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n\tvTex = tex;\n\tvSuv = suv;\n\tvSP = position;\n\tvSN = normal;\n\tvLP = position;\n\tvLN = normal;\n#ifdef FUR\n\tvLP = position.xzy;\n\tvLN = normal.xzy;\n#endif\n\tvWXZ = (modelMatrix * vec4(position, 1.0)).xz;\n" + (opts.sway || opts.leaf ? SWAY_GLSL : INST_GLSL) + NUVEM_COR,
      );
    // chão: a normal vem da inclinação do relevo (encosta iluminada / na sombra)
    if (opts.ground)
      sh.vertexShader = sh.vertexShader.replace(
        "#include <beginnormal_vertex>",
        "#include <beginnormal_vertex>\n\tobjectNormal = terrainNormal((modelMatrix * vec4(position, 1.0)).xz);",
      );
    sh.uniforms.uCamD = LOOK.uCamD;
    sh.uniforms.uSome = opts.some ?? INTEIRO;
    sh.fragmentShader = "uniform float uTime;\nuniform float uCamD;\nuniform float uSome;\nvarying float vWY;\nvarying vec2 vWXZ;\n" + (opts.char ? DETAIL_GLSL + SURF_GLSL : opts.leaf ? "varying float vTex;\n" : "varying float vTex;\n" + SURF_GLSL + (opts.ground ? NUVEM_GLSL + GROUND_GLSL : "")) + sh.fragmentShader.replace(
      "#include <color_fragment>",
      opts.ground
        ? "#include <color_fragment>\n\tdiffuseColor.rgb = groundColor(diffuseColor, vMapUv) * diffuse;"
        : opts.detail
          ? `#include <color_fragment>\n\tdiffuseColor.rgb *= pow(surfAny(${opts.detail}.0), vec3(2.2));`
          : opts.leaf
            ? "#include <color_fragment>"
            : /* glsl */ `#include <color_fragment>
        #ifdef CHAR
        {
          // pano, couro, metal e pelo com a mesma pintura do cenário (surface.ts)
          int li = int(vTex + 0.5);
          float L = li == 5 ? ${SURF.pano - 1}.0 : li == 6 ? ${SURF.couro - 1}.0 : li == 7 ? ${SURF.ferro - 1}.0 : li == 12 ? ${SURF.pelo - 1}.0 : -1.0;
          if (L >= 0.0) {
            #ifdef FUR
              diffuseColor.rgb *= pow(surfTriK(L, 0.9), vec3(0.5));
            #else
              // gente: a pintura é só um sopro por cima da cor chapada (desenho animado)
              diffuseColor.rgb *= pow(surfTriK(L, li == 12 ? 4.2 : 1.3), vec3(li == 12 ? 1.4 : li == 7 ? 0.3 : li == 6 ? 0.16 : 0.3));
            #endif
          }
          // pintura de sprite: mais claro em cima, mais escuro perto do chão
          #ifdef FUR
            diffuseColor.rgb *= mix(0.66, 1.06, smoothstep(-0.05, 1.25, vWY));
          #else
            // cor chapada precisa de um pouco menos de luz que a texturizada, senão branco e pele estouram
            float gy = smoothstep(-0.05, 1.45, vWY);
            diffuseColor.rgb *= mix(vec3(0.5, 0.48, 0.55), vec3(0.89, 0.87, 0.85), gy);
          #endif
        }
        #else
        diffuseColor.rgb *= pow(surfAny(vTex), vec3(2.2));
        // pintado: pé da parede na sombra fria, alto no sol
        diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.62, 0.62, 0.76), vec3(1.0), smoothstep(-0.1, 1.5, vWY)), 1.0 - 0.8 * smoothstep(0.4, 0.8, abs(normalize(vSN).y)));
        diffuseColor.rgb *= mix(vec3(1.0), vec3(1.10, 1.06, 0.98), smoothstep(2.2, 6.5, vWY));
        {
          // recorte: telhado, tronco ou parede na frente do personagem vira transparência pontilhada
          float hd = (1.0 - smoothstep(0.9, 1.9, length(vViewPosition.xy))) * (1.0 - smoothstep(uCamD - 2.4, uCamD - 1.3, vViewPosition.z)) * smoothstep(1.3, 1.9, vWY);
          if (max(hd * 0.86, uSome) > fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard;
        }
        #endif`,
    );
    if (world) sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n\tvec3 flatN = normal;\n\tnormal = surfBump(normal, vViewPosition);");
    if (opts.char)
      sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>", /* glsl */ `#include <normal_fragment_maps>
        vec3 flatN = normal;
        if (vTex > 4.5) {
          vec3 hw = pow(abs(normalize(vLN)) + 1e-4, vec3(4.0));
          hw /= (hw.x + hw.y + hw.z);
          float h0 = charH(vLP, hw);
          float hx = charH(vLP + dFdx(vLP), hw) - h0, hy = charH(vLP + dFdy(vLP), hw) - h0;
          vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
          #ifdef FUR
            hx += surfDh.x * 0.22;
            hy += surfDh.y * 0.22;
          #else
            hx += surfDh.x * (vTex > 11.5 ? 0.7 : 0.16);
            hy += surfDh.y * (vTex > 11.5 ? 0.7 : 0.16);
          #endif
          vec3 r1 = cross(py, normal), r2 = cross(normal, px);
          float dt = dot(px, r1);
          if (abs(dt) > 1e-10) normal = normalize(abs(dt) * normal - sign(dt) * (hx * r1 + hy * r2));
          // o vale da dobra também escurece a cor (pintado, não só iluminado)
          if (vTex < 6.5) diffuseColor.rgb *= 1.0 + clamp(h0 * 18.0, -0.28, 0.16);
          else if (vTex > 13.5) diffuseColor.rgb *= 1.0 + clamp(h0 * (vTex > 14.5 ? 38.0 : 20.0), -0.16, 0.09);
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
        ${world || opts.char ? `
        // relevo da superfície: a face virada pro sol acende, a de costas escurece (também na sombra)
        outgoingLight *= 1.0 + clamp((dot(normal, ld) - dot(flatN, ld)) * 0.95, -0.5, 0.42);` : ""}
        // sombra com tom frio/roxo, luz levemente quente
        outgoingLight *= mix(${opts.char ? "vec3(0.76, 0.72, 1.0)" : "vec3(0.66, 0.70, 1.02)"}, vec3(1.07, 1.0, 0.91), lit);
        float rimMask = ${world || opts.char ? "0.0 *" : ""} mix(smoothstep(0.62, 0.68, rim), smoothstep(0.5, 0.85, rim) * 0.45, uSoft) * smoothstep(-0.15, 0.25, ndl);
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
            float fr = pow(clamp(1.0 - dot(nv, normalize(vViewPosition)), 0.0, 1.0), 3.0);
            vec3 env = envRef(rw) * mix(diffuseColor.rgb * 1.25, vec3(1.0), fr * 0.5);
            outgoingLight = mix(outgoingLight, env * diffuseColor.rgb * 1.5 * (0.5 + 0.6 * lit), 0.42 * vShine);
          }
          // contorno de pincel: a borda do corpo escurece e puxa pro roxo, como nos sprites clássicos
          float edge = smoothstep(0.62, 0.12, nv.z);
          // do lado do sol a borda acende em vez de escurecer: o corpo descola do chão
          float sunny = smoothstep(0.05, 0.6, ndl);
          edge *= 1.0 - 0.8 * sunny;
          outgoingLight += (diffuseColor.rgb * 0.75 + vec3(0.1, 0.09, 0.07)) * smoothstep(0.55, 0.95, rim) * sunny * 0.6 * (1.0 - 0.75 * smoothstep(0.35, 0.8, dot(diffuseColor.rgb, vec3(0.33))));
          // lâmina: a face inteira é chata, então sem contorno (senão some escura); as duas faces já vêm pintadas
          if (vTex > 2.5 && vTex < 3.5) {
            edge = 0.0;
            outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.12, 0.6);
          }
          outgoingLight *= mix(vec3(1.0), vec3(0.34, 0.27, 0.36), edge * 0.85);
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
    if (CINE) {
      const g = sh.fragmentShader;
      let f = "uniform float uRug[" + SURF_N + "];\nfloat cineRug = 0.8;\nfloat cineVao = " + (opts.ground ? "0.86" : "0.66") + ";\nfloat cineBri = " + (opts.ground ? "0.022" : "0.042") + ";\n" + CINE_GLSL + g;
      const cod = opts.detail ? `${opts.detail}.0` : "vTex";
      if (opts.ground) f = f.replace("  gH = mix(gH, h, a);", "  gH = mix(gH, h, a);\n  cineRug = mix(cineRug, uRug[int(layer + 0.5)], a);").replace("  surfDh = vec2(dot(gSl, gDx), dot(gSl, gDy));", "  cineRug = mix(cineRug, 0.16, w2.b);\n  surfAlt = gH;\n  surfDh = vec2(dot(gSl, gDx), dot(gSl, gDy)) * 0.62;");
      if (opts.char) f = f.replace("envRef(rw) *", "mix(envRef(rw), min(ceu(rw, 2.5), vec3(4.0)), 0.75) *").replace("vec3(0.3, 0.07, 0.02) * sss", "vec3(0.46, 0.12, 0.05) * sss");
      const luz = world ? (opts.ground ? "" : `{ float c = floor(${cod} + 0.5); c = c > ${TRI}.0 ? c - ${TRI}.0 : c; if (c > 0.5) cineRug = uRug[int(c - 0.5)]; }\n`) + RUG_GLSL : opts.leaf ? FOLHA_GLSL : "";
      if (luz) f = f.replace("      }\n      #include <opaque_fragment>", luz + "      }\n      #include <opaque_fragment>");
      sh.fragmentShader = f;
    }
  };
  m.customProgramCacheKey = () => (CINE ? "u-" : "") + (opts.ground ? "anime-c1-ground3" : opts.leaf ? "anime-c1-leaf" : opts.char ? `anime-c1-char${opts.fur ? "-fur" : ""}` : opts.detail ? `anime-c1-d${opts.detail}` : `anime-c1${opts.sway ? "-sw" : ""}`);
  return m;
}

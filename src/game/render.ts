import * as THREE from "three";
import { ligaSombraLeve } from "./enxuga";
import { poeRelevo } from "./relevo";
import { CINE, type Cinema } from "./cine";

ligaSombraLeve();

export const LAYER_WORLD = 0;
export const LAYER_FX = 1;

const vert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

// Composição final: amostra o alvo de baixa resolução em blocos inteiros de pixels da tela,
// desenha contorno onde há salto de profundidade e um brilho fino em quinas (salto de normal).
const frag = /* glsl */ `
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform sampler2D tNormal;
uniform sampler2D tAO;
uniform float uAO;
uniform vec2 uRes;
uniform float uScale;
uniform vec2 uOffset;
uniform float uFlash;
uniform vec3 uFlashColor;
uniform vec3 uOutline;
uniform sampler2D tBloom;
uniform float uBloom;
uniform float uImpact;
uniform float uGrade;
uniform float uNight;
uniform float uDeep; // caverna: fora da luz é quase preto
uniform vec3 uLights[24];
uniform float uAspect;
uniform float uSpeed;
uniform vec2 uCenter;
uniform float uTime;
#ifdef CINE
uniform sampler2D tVol;
uniform vec3 uTomS, uTomL;
#endif
varying vec2 vUv;

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }

float D(vec2 uv) { return texture2D(tDepth, uv).r; }
vec3 N(vec2 uv) { return texture2D(tNormal, uv).rgb * 2.0 - 1.0; }

void main() {
  vec2 px = 1.0 / uRes;
  vec2 uv = (gl_FragCoord.xy / uScale + uOffset) * px;
  vec4 col = texture2D(tColor, uv);
  col.rgb = min(max(col.rgb, vec3(0.0)), vec3(60.0));
#ifndef LISO
  float d = D(uv);
  vec2 offs[4];
  offs[0] = vec2(px.x, 0.0); offs[1] = vec2(-px.x, 0.0); offs[2] = vec2(0.0, px.y); offs[3] = vec2(0.0, -px.y);
  float dEdge = 0.0;
  float nEdge = 0.0;
  vec3 n = N(uv);
  for (int i = 0; i < 4; i++) {
    float dn = D(uv + offs[i]);
    dEdge += clamp(dn - d, 0.0, 1.0);
    if (abs(dn - d) < 0.004) {
      vec3 nn = N(uv + offs[i]);
      nEdge += max(0.0, dot(n - nn, normalize(vec3(-0.4, 1.0, 0.6))));
    }
  }
  // traço interno: onde muda o material (pele, tecido, couro, metal) na mesma superfície
  float m0 = texture2D(tNormal, uv).a;
  float inner = 0.0;
  for (int i = 0; i < 4; i += 2) {
    vec2 o = uv + offs[i];
    float mn = texture2D(tNormal, o).a;
    if (m0 > 0.0005 && mn > 0.0005 && abs(m0 - mn) > 0.0008 && abs(D(o) - d) < 0.004) inner = 1.0;
  }
  if (d < 0.9999 && dEdge > mix(0.0035, 0.006, uGrade)) {
    // contorno colorido ("selout"): versão escura e fria da própria cor, puxada pro roxo
    vec3 ol = mix(col.rgb * vec3(0.3, 0.24, 0.42), uOutline, 0.4);
    // estilo 2: contorno mais leve, só escurece a borda
    col.rgb = mix(ol, col.rgb * vec3(0.62, 0.6, 0.66), uGrade);
  } else if (inner > 0.5) {
    col.rgb *= mix(vec3(0.5, 0.44, 0.6), vec3(0.56, 0.52, 0.62), uGrade);
  } else if (nEdge > 0.18) {
    col.rgb *= 1.0 + 0.35 * clamp(nEdge, 0.0, 1.0);
  }
#endif
  // sombra de contato: fresta, pé de parede, embaixo de beiral (fria, nunca preta)
  if (uAO > 0.0) {
    float ao = texture2D(tAO, uv).r;
    col.rgb *= mix(vec3(1.0), mix(vec3(0.3, 0.27, 0.36), vec3(1.0), ao), uAO);
  }
  col.rgb += texture2D(tBloom, uv).rgb * uBloom;
#ifdef CINE
  col.rgb += texture2D(tVol, uv).rgb;
  col.rgb = col.rgb * (1.0 + col.rgb * 0.06) / (1.0 + col.rgb * 0.22) * 1.05; // o claro dobra antes de estourar
#endif
  // gradação de cor: saturação, contraste e "split toning" (sombra fria, luz quente) — é o
  // contraste quente × frio que faz a pixel art saltar sem precisar de cor berrante.
  // Feita em espaço perceptual (≈ sRGB): no linear o contraste esmagava todos os escuros.
  vec2 q = gl_FragCoord.xy / (uRes * uScale) - 0.5;
  vec3 gc = pow(max(col.rgb, vec3(0.0)), vec3(1.0 / 2.2));
  float lum0 = dot(gc, vec3(0.299, 0.587, 0.114));
  gc = max(mix(vec3(lum0), gc, mix(1.08, 1.05, uGrade)), vec3(0.0));
  gc = max((gc - 0.5) * mix(1.05, 1.1, uGrade) + 0.5, vec3(0.0));
  float lum1 = dot(gc, vec3(0.299, 0.587, 0.114));
  gc *= mix(vec3(0.92, 0.95, 1.07), vec3(1.03, 1.0, 0.95), smoothstep(0.2, 0.75, lum1));
  gc *= 1.17 - dot(q, q) * 0.2;
#ifdef CINE
  gc = clamp(mix(vec3(lum1), gc, 1.1), 0.0, 1.0);
  gc = mix(gc, gc * gc * (3.0 - 2.0 * gc), 0.26);
  gc *= mix(uTomS, uTomL, smoothstep(0.1, 0.8, lum1));
  gc *= 1.03 - dot(q, q) * 0.22;
#endif
  if (uNight > 0.0) {
    // noite: tudo azulado e escuro, menos dentro dos círculos de luz (tocha, fogueira, lanterna)
    float L = 0.0;
    for (int i = 0; i < 24; i++) {
      if (uLights[i].z <= 0.0) break; // a lista vem sem buracos
      vec2 dl = (q + 0.5 - uLights[i].xy) * vec2(uAspect, 1.0);
      L += pow(max(0.0, 1.0 - length(dl) / uLights[i].z), 1.3);
    }
    L = min(1.0, L * 1.35);
    vec3 dark = gc * vec3(0.3, 0.4, 0.66) + vec3(0.0, 0.004, 0.018);
    dark = mix(dark, gc * vec3(0.045, 0.05, 0.075), uDeep);
    gc = mix(gc, mix(dark, gc * vec3(1.06, 0.97, 0.82), L), uNight);
  }
  col.rgb = pow(gc, vec3(2.2));
  // linhas de velocidade radiais (estilo mangá), calculadas por pixel de arte
  if (uSpeed > 0.01) {
    vec2 lp = floor(gl_FragCoord.xy / uScale) - uCenter;
    float ang = atan(lp.y, lp.x);
    float r = length(lp) / (0.5 * min(uRes.x, uRes.y));
    float slot = floor(ang * 72.0);
    float seed = hash(slot + floor(uTime * 18.0) * 7.0);
    float on = step(0.8, seed) * step(0.62 + 0.4 * hash(slot * 3.1 + floor(uTime * 18.0)), r);
    col.rgb = mix(col.rgb, vec3(1.0), on * uSpeed * 0.6);
  }
  // impact frame: tudo vira silhueta em alto contraste (escuro↔claro invertido) com tinta quente
  if (uImpact > 0.0) {
    float l = dot(col.rgb, vec3(0.299, 0.587, 0.114));
    vec3 ink = l > 0.42 ? vec3(0.06, 0.02, 0.08) : vec3(1.0, 0.96, 0.9);
    if (l > 1.2) ink = vec3(1.0, 0.25, 0.2);
    col.rgb = mix(col.rgb, ink, uImpact);
  }
  col.rgb = mix(col.rgb, uFlashColor, uFlash);
  gl_FragColor = vec4(col.rgb, 1.0);
  #include <colorspace_fragment>
}
`;

// bloom: extrai o que passa do branco (efeitos aditivos, chamas, magia) e borra em meia resolução
const brightFrag = /* glsl */ `
uniform sampler2D tColor;
uniform float uThreshold;
uniform vec2 uPx;
varying vec2 vUv;
void main() {
  // média de 4 pontos: um quarto do tamanho sem o brilho piscar
  vec3 c = (texture2D(tColor, vUv + uPx).rgb + texture2D(tColor, vUv - uPx).rgb + texture2D(tColor, vUv + vec2(uPx.x, -uPx.y)).rgb + texture2D(tColor, vUv + vec2(-uPx.x, uPx.y)).rgb) * 0.25;
  c = min(max(c, vec3(0.0)), vec3(60.0)); // ponto inválido não se espalha no brilho (comparar com "se" não serve: o compilador do Windows apaga)
  float l = max(c.r, max(c.g, c.b));
  float k = smoothstep(uThreshold, uThreshold + 0.6, l);
  gl_FragColor = vec4(c * k, 1.0);
}
`;
const blurFrag = /* glsl */ `
uniform sampler2D tSrc;
uniform vec2 uDir;
varying vec2 vUv;
void main() {
  vec3 s = texture2D(tSrc, vUv).rgb * 0.227;
  s += texture2D(tSrc, vUv + uDir * 1.385).rgb * 0.316;
  s += texture2D(tSrc, vUv - uDir * 1.385).rgb * 0.316;
  s += texture2D(tSrc, vUv + uDir * 3.231).rgb * 0.07;
  s += texture2D(tSrc, vUv - uDir * 3.231).rgb * 0.07;
  gl_FragColor = vec4(s, 1.0);
}
`;

// sombra de contato (SSAO) em meia resolução: 12 amostras em espiral, giradas num padrão 4×4 que
// o borrão seguinte desfaz sem passar por cima das bordas
const aoFrag = /* glsl */ `
uniform sampler2D tDepth;
uniform vec4 uCam; // perto, longe, tan(fov/2), aspecto
uniform vec2 uPx;
varying vec2 vUv;
vec3 at(vec2 uv) {
  float d = texture2D(tDepth, uv).r, n = uCam.x, f = uCam.y;
  float z = (n * f) / (f - d * (f - n));
  return vec3((uv * 2.0 - 1.0) * vec2(uCam.w, 1.0) * uCam.z * z, -z);
}
void main() {
  vec3 p = at(vUv);
  vec3 r = at(vUv + vec2(uPx.x, 0.0)) - p, l = p - at(vUv - vec2(uPx.x, 0.0));
  vec3 u = at(vUv + vec2(0.0, uPx.y)) - p, b = p - at(vUv - vec2(0.0, uPx.y));
  vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(b.z) ? u : b));
  vec2 c = mod(floor(gl_FragCoord.xy), 4.0);
  float a0 = (c.x * 4.0 + mod(c.x + c.y * 2.0, 4.0)) * 0.3927, R = 0.85 / (2.0 * uCam.z * -p.z), occ = 0.0;
  for (int i = 0; i < 12; i++) {
    float t = (float(i) + 0.5) / 12.0, a = a0 + float(i) * 2.39996;
    vec3 v = at(vUv + vec2(cos(a) / uCam.w, sin(a)) * R * t) - p;
    float d2 = dot(v, v);
    occ += max(dot(v, n) - 0.03, 0.0) / (d2 + 0.03) * smoothstep(1.6, 0.4, sqrt(d2)) * 0.34;
  }
  gl_FragColor = vec4(clamp(1.0 - occ / 12.0 * 2.2, 0.0, 1.0), clamp((-p.z - uCam.x) / (uCam.y - uCam.x), 0.0, 1.0), 0.0, 1.0);
}`;
const aoBlurFrag = /* glsl */ `
uniform sampler2D tSrc;
uniform vec2 uPx;
varying vec2 vUv;
void main() {
  vec2 c = texture2D(tSrc, vUv).rg;
  float s = 0.0, w = 0.0;
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) {
    vec2 q = texture2D(tSrc, vUv + (vec2(float(x), float(y)) - 1.5) * uPx).rg;
    float k = max(0.02, 1.0 - abs(q.g - c.g) * 90.0);
    s += q.r * k;
    w += k;
  }
  gl_FragColor = vec4(s / w, c.g, 0.0, 1.0);
}`;

// passada de normais que também grava o material de cada pixel (atributo "mid" dos modelos
// esculpidos) no canal alfa — 0 onde o modelo não tem (cenário, efeitos)
function materialIdNormalMaterial() {
  const m = new THREE.MeshNormalMaterial();
  m.onBeforeCompile = (sh) => {
    poeRelevo(sh);
    sh.vertexShader = "attribute float mid;\nflat varying float vMid;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n\tvMid = mid;");
    sh.fragmentShader = "flat varying float vMid;\n" + sh.fragmentShader.replace(/}\s*$/, "\tgl_FragColor.a = vMid;\n}\n");
  };
  m.customProgramCacheKey = () => "normal-mid-v1";
  return m;
}

export class PixelRenderer {
  renderer: THREE.WebGLRenderer;
  lowW = 320;
  lowH = 240;
  scale = 4;
  private colorRT: THREE.WebGLRenderTarget;
  private normalRT: THREE.WebGLRenderTarget;
  private quadScene = new THREE.Scene();
  private quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quadMat: THREE.ShaderMaterial;
  private normalMat = materialIdNormalMaterial();
  private bloomA: THREE.WebGLRenderTarget;
  private bloomB: THREE.WebGLRenderTarget;
  private brightMat: THREE.ShaderMaterial;
  private blurMat: THREE.ShaderMaterial;
  private quad: THREE.Mesh;
  private aoA = new THREE.WebGLRenderTarget(4, 4, { format: THREE.RGFormat, type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  private aoB = this.aoA.clone();
  private aoMat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: CINE ? aoFrag.replace("* 0.34;", "* 0.46;").replace("R = 0.85 /", "R = 1.15 /") : aoFrag, uniforms: { tDepth: { value: null }, uCam: { value: new THREE.Vector4() }, uPx: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false });
  private aoBlur = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: aoBlurFrag, uniforms: { tSrc: { value: null }, uPx: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false });
  contact = true; // sombra de contato ligada (a qualidade automática desliga em máquina lenta)

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, depth: false, powerPreference: "high-performance" });
    // conferir erro de programa obriga a placa a parar e responder: só no desenvolvimento
    this.renderer.debug.checkShaderErrors = !!import.meta.env.DEV;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;

    const mk = () =>
      new THREE.WebGLRenderTarget(4, 4, {
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
        type: THREE.HalfFloatType,
      });
    this.colorRT = mk();
    this.colorRT.depthTexture = new THREE.DepthTexture(4, 4);
    this.colorRT.depthTexture.minFilter = THREE.NearestFilter;
    this.colorRT.depthTexture.magFilter = THREE.NearestFilter;
    this.normalRT = mk();
    const mkB = () => new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, type: THREE.HalfFloatType, depthBuffer: false });
    this.bloomA = mkB();
    this.bloomB = mkB();
    this.brightMat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: brightFrag,
      uniforms: { tColor: { value: this.colorRT.texture }, uThreshold: { value: 0.92 }, uPx: { value: new THREE.Vector2() } },
      depthTest: false,
      depthWrite: false,
    });
    this.blurMat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: blurFrag,
      uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } },
      depthTest: false,
      depthWrite: false,
    });

    this.quadMat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: {
        tColor: { value: this.colorRT.texture },
        tDepth: { value: this.colorRT.depthTexture },
        tNormal: { value: this.normalRT.texture },
        uRes: { value: new THREE.Vector2(4, 4) },
        uScale: { value: 4 },
        uOffset: { value: new THREE.Vector2() },
        uFlash: { value: 0 },
        uFlashColor: { value: new THREE.Color(1, 1, 1) },
        uOutline: { value: new THREE.Color("#120c1c") },
        tBloom: { value: this.bloomA.texture },
        tAO: { value: this.aoB.texture },
        uAO: { value: 1 },
        uBloom: { value: 0.95 },
        uImpact: { value: 0 },
        uGrade: { value: 0 },
        uNight: { value: 0 },
        uDeep: { value: 0 },
        uLights: { value: Array.from({ length: 24 }, () => new THREE.Vector3()) },
        uAspect: { value: 1 },
        uSpeed: { value: 0 },
        uCenter: { value: new THREE.Vector2() },
        uTime: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.quadMat);
    this.quadScene.add(this.quad);
  }

  cinema: Cinema | null = null; // só no Ultra
  // cor da sombra e da luz na hora do dia
  tom(s: [number, number, number], l: [number, number, number]) {
    this.quadMat.uniforms.uTomS?.value.set(...s), this.quadMat.uniforms.uTomL?.value.set(...l);
  }
  artPx = 300; // quantos pixels "de arte" no menor lado da tela
  // estilo 3: imagem em meia resolução ampliada com filtro suave (macia, sem pixel quadrado e
  // sem contorno) — o "meio-termo" dos MMOs 3D dos anos 2000
  private smoothUp = false;
  set smooth(on: boolean) {
    if (on === this.smoothUp) return;
    this.smoothUp = on;
    const f = on ? THREE.LinearFilter : THREE.NearestFilter;
    this.colorRT.texture.minFilter = this.colorRT.texture.magFilter = f;
    // visual liso: resolução cheia com antisserrilhado (MSAA) — imagem nítida, bordas suaves
    this.colorRT.samples = on ? 4 : 0;
    this.colorRT.dispose(); // recria com o filtro novo
    // liso: sem contorno nem traço interno, e sem as leituras de vizinho que eles pedem em cada pixel da tela
    this.quadMat.defines = on ? (CINE ? { LISO: "", CINE: "" } : { LISO: "" }) : {};
    if (CINE) Object.assign(this.quadMat.uniforms, { tVol: { value: null }, uTomS: { value: new THREE.Vector3(1, 1, 1) }, uTomL: { value: new THREE.Vector3(1, 1, 1) } });
    this.quadMat.needsUpdate = true;
  }
  private teto = 1440;
  // linhas desenhadas, antisserrilhado, linhas na tela e sombra de contato (níveis em qualidade.ts). Pede um setSize depois
  qualidade(px: number, samples: number, teto: number, contato: boolean, leve: boolean) {
    this.artPx = px;
    this.teto = teto;
    this.contact = contato;
    this.sombraEm = leve ? 26 : 0; // Baixo e Mínimo: sombra refeita quadro sim, quadro não
    // leve: cor em 4 bytes por ponto em vez de 8 (metade da memória que vai e volta a cada quadro)
    const t = this.colorRT.texture, f = leve && this.renderer.extensions.has("EXT_color_buffer_float") ? "R11F_G11F_B10F" : null;
    if (this.colorRT.samples === samples && t.internalFormat === f) return;
    t.internalFormat = f;
    t.format = f ? THREE.RGBFormat : THREE.RGBAFormat;
    this.colorRT.samples = samples;
    this.colorRT.dispose();
  }
  // nome da placa de vídeo que o navegador está usando
  get placa(): string {
    const gl = this.renderer.getContext(), x = gl.getExtension("WEBGL_debug_renderer_info");
    return String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? "");
  }
  // noite (0..1) e luzes na tela: x, y em 0..1 e raio em fração da altura
  setNight(k: number, lights: [number, number, number][], aspect: number, deep = 0) {
    const u = this.quadMat.uniforms;
    u.uDeep.value = deep;
    u.uNight.value = k;
    u.uAspect.value = aspect;
    (u.uLights.value as THREE.Vector3[]).forEach((v, i) => (lights[i] ? v.set(...lights[i]) : v.set(0, 0, 0)));
  }
  set grade(v: number) {
    this.quadMat.uniforms.uGrade.value = v;
  }

  // escolhe um fator inteiro de pixel tal que o menor lado tenha ~artPx pixels "de arte"
  setSize(cssW: number, cssH: number) {
    // tela 4K não precisa de 4K: a passada final custa por pixel
    const dpr = Math.min(window.devicePixelRatio || 1, 3, this.smoothUp ? this.teto / Math.max(1, Math.min(cssW, cssH)) : 3);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(cssW, cssH, false);
    const dw = Math.round(cssW * dpr);
    const dh = Math.round(cssH * dpr);
    const k = Math.min(dw, dh) / this.artPx;
    this.scale = Math.max(1, this.smoothUp ? k : Math.round(k)); // liso: qualquer fração serve
    this.lowW = Math.ceil(dw / this.scale) + 1;
    this.lowH = Math.ceil(dh / this.scale) + 1;
    this.colorRT.setSize(this.lowW, this.lowH);
    this.normalRT.setSize(this.lowW, this.lowH);
    this.bloomA.setSize(Math.ceil(this.lowW / 4), Math.ceil(this.lowH / 4));
    this.bloomB.setSize(this.bloomA.width, this.bloomA.height);
    this.aoA.setSize(Math.ceil(this.lowW / 2), Math.ceil(this.lowH / 2));
    this.aoB.setSize(this.aoA.width, this.aoA.height);
    this.cinema?.tamanho(this.lowW, this.lowH);
    this.quadMat.uniforms.uRes.value.set(this.lowW, this.lowH);
    this.quadMat.uniforms.uScale.value = this.scale;
  }

  set offset(v: THREE.Vector2) {
    this.quadMat.uniforms.uOffset.value.copy(v);
  }
  set flash(v: number) {
    this.quadMat.uniforms.uFlash.value = v;
  }
  set impact(v: number) {
    this.quadMat.uniforms.uImpact.value = v;
  }
  // intensidade, centro em pixels de arte (alvo de baixa resolução) e tempo
  setSpeedLines(v: number, cx: number, cy: number, t: number) {
    const u = this.quadMat.uniforms;
    u.uSpeed.value = v;
    u.uCenter.value.set(cx, cy);
    u.uTime.value = t;
  }
  set flashColor(c: THREE.Color) {
    this.quadMat.uniforms.uFlashColor.value.copy(c);
  }

  // prepara os materiais antes de aparecerem (com o alvo certo: a versão pra tela é outro programa)
  compila(o: THREE.Object3D, camera: THREE.Camera, scene: THREE.Scene) {
    const r = this.renderer, t = r.getRenderTarget();
    r.setRenderTarget(this.colorRT);
    r.compile(o, camera, scene);
    r.setRenderTarget(t);
  }
  // O mesmo, mas aos poucos: um material por vez (o compilador do Windows ocupa todos os núcleos se receber tudo junto e o PC
  // inteiro congela), depois os modelos em grupos pequenos (sobem pra placa e montam os programas de sombra).
  async preparaAosPoucos(scene: THREE.Scene, camera: THREE.Camera, anda: (k: number) => void, vivo: () => boolean) {
    const r = this.renderer, um = r.extensions.has("KHR_parallel_shader_compile"), pausa = (ms = 0) => new Promise((ok) => setTimeout(ok, ms));
    const tudo: THREE.Mesh[] = [], vistos = new Set<THREE.Material>();
    scene.traverse((o) => void ((o as THREE.Mesh).material && tudo.push(o as THREE.Mesh)));
    const novos = tudo.filter((o) => [o.material].flat().some((m) => !vistos.has(m) && vistos.add(m)));
    let t = performance.now();
    for (let i = 0; i < novos.length && vivo(); i++) {
      const o = novos[i], n = r.info.programs!.length;
      this.compila({ traverse: (f: (q: THREE.Object3D) => void) => f(o), traverseVisible: () => {} } as unknown as THREE.Object3D, camera, scene);
      const p = r.info.programs!.slice(n) as unknown as { isReady(): boolean }[];
      if (p.length) for (await pausa(um ? 0 : 30); vivo() && !p.every((q) => q.isReady()); ) await pausa(8);
      else if (performance.now() - t > 12) await pausa();
      else continue;
      t = performance.now();
      anda((i / novos.length) * 0.7);
    }
    const vis: THREE.Object3D[] = [];
    scene.traverseVisible((o) => void ((o as THREE.Mesh).material && vis.push(o)));
    const masc = vis.map((o) => o.layers.mask);
    vis.forEach((o) => (o.layers.mask = 0));
    for (let i = 0; i < vis.length && vivo(); ) {
      const de = i;
      for (let peso = 0; i < vis.length && i - de < 40 && peso < 60000; i++) (vis[i].layers.mask = masc[i]), (peso += (vis[i] as THREE.Mesh).geometry?.attributes.position?.count ?? 0);
      this.sombraT = 0;
      this.render(scene, camera);
      for (let k = de; k < i; k++) vis[k].layers.mask = 0;
      anda(0.7 + (i / vis.length) * 0.3);
      await new Promise((ok) => requestAnimationFrame(ok));
    }
    vis.forEach((o, i) => (o.layers.mask = masc[i]));
  }
  sombraEm = 0; // de quanto em quanto tempo a sombra é refeita (ms); 0 = todo quadro
  private sombraT = 0;
  render(scene: THREE.Scene, camera: THREE.Camera) {
    const r = this.renderer, agora = performance.now();
    if (!this.sombraT || agora - this.sombraT >= this.sombraEm) (r.shadowMap.needsUpdate = true), (this.sombraT = agora);
    this.cinema?.espelha(r, camera as THREE.PerspectiveCamera);
    camera.layers.enableAll();
    r.setRenderTarget(this.colorRT);
    r.render(scene, camera);
    // normais, só do mundo (efeitos transparentes ficam de fora pra não gerar contorno).
    // No visual liso não há contorno: pula essa passada inteira (economiza uma cena por quadro)
    if (!this.smoothUp) this.renderNormals(scene, camera);
    this.contactShadow(camera as THREE.PerspectiveCamera);
    if (this.cinema) this.cinema.ar(r, camera as THREE.PerspectiveCamera, this.colorRT.depthTexture!, this.quad, this.quadScene, this.quadCam), (this.quadMat.uniforms.tVol.value = this.cinema.textura);
    this.bloomAndCompose();
  }

  private contactShadow(cam: THREE.PerspectiveCamera) {
    this.quadMat.uniforms.uAO.value = this.contact ? 1 : 0;
    if (!this.contact) return;
    const r = this.renderer, px = [1 / this.aoA.width, 1 / this.aoA.height] as const;
    const a = this.aoMat.uniforms, b = this.aoBlur.uniforms;
    a.tDepth.value = this.colorRT.depthTexture;
    a.uCam.value.set(cam.near, cam.far, Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), cam.aspect);
    a.uPx.value.set(...px);
    b.uPx.value.set(...px);
    b.tSrc.value = this.aoA.texture;
    this.quad.material = this.aoMat;
    r.setRenderTarget(this.aoA);
    r.render(this.quadScene, this.quadCam);
    this.quad.material = this.aoBlur;
    r.setRenderTarget(this.aoB);
    r.render(this.quadScene, this.quadCam);
  }

  private renderNormals(scene: THREE.Scene, camera: THREE.Camera) {
    const r = this.renderer;
    const bg = scene.background;
    scene.background = null;
    scene.overrideMaterial = this.normalMat;
    camera.layers.set(LAYER_WORLD);
    r.setRenderTarget(this.normalRT);
    r.setClearColor(0x8080ff, 1);
    r.clear();
    r.render(scene, camera);
    scene.overrideMaterial = null;
    scene.background = bg;
    camera.layers.enableAll();
  }

  private bloomAndCompose() {
    const r = this.renderer;
    // bloom: claros → borrão separável (2 rodadas = halo mais largo)
    this.quad.material = this.brightMat;
    this.brightMat.uniforms.uPx.value.set(1 / this.lowW, 1 / this.lowH);
    r.setRenderTarget(this.bloomA);
    r.render(this.quadScene, this.quadCam);
    const bw = 1 / this.bloomA.width;
    const bh = 1 / this.bloomA.height;
    for (let i = 0; i < 2; i++) {
      this.quad.material = this.blurMat;
      this.blurMat.uniforms.tSrc.value = this.bloomA.texture;
      this.blurMat.uniforms.uDir.value.set(bw * (0.6 + i * 0.4), 0);
      r.setRenderTarget(this.bloomB);
      r.render(this.quadScene, this.quadCam);
      this.blurMat.uniforms.tSrc.value = this.bloomB.texture;
      this.blurMat.uniforms.uDir.value.set(0, bh * (0.6 + i * 0.4));
      r.setRenderTarget(this.bloomA);
      r.render(this.quadScene, this.quadCam);
    }
    // composição na tela
    this.quad.material = this.quadMat;
    r.setRenderTarget(null);
    r.render(this.quadScene, this.quadCam);
  }

  dispose() {
    this.colorRT.dispose();
    this.normalRT.dispose();
    this.bloomA.dispose();
    this.bloomB.dispose();
    this.aoA.dispose();
    this.aoB.dispose();
    this.cinema?.dispose();
    this.quadMat.dispose();
    this.renderer.dispose();
  }
}

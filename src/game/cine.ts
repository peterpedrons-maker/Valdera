import * as THREE from "three";
import { graficos } from "./qualidade";
import { SURF, SURF_N } from "./surface";

// GRÁFICO ULTRA (VISUAL.md, seção 14). Só existe pra quem escolhe em Opções, e é decidido ao abrir a página: nos outros níveis
// nada daqui entra em programa nenhum da placa. O que ele soma: ruído procedural (mancha larga, neblina), céu HDR (reflexo e
// brilho), rugosidade por superfície, relevo mais fundo, sombra que amacia com a distância, reflexo planar na água, luz que
// atravessa folha e ar, luz volumétrica, poeira no sol e cor de cinema.
export const CINE = graficos.ultra && graficos.modo === 0;

// ------------------------------------------------------------------ ruído procedural (repete sem emenda)
const N = 256;
function ruido(): Float32Array[] {
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const camada = (p0: number, oit: number, dobra: boolean) => {
    const a = new Float32Array(N * N);
    let amp = 1, soma = 0;
    for (let o = 0, p = p0; o < oit; o++, p *= 2, amp *= 0.5) {
      const g = Float32Array.from({ length: p * p }, rnd);
      soma += amp;
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const u = (x / N) * p, v = (y / N) * p, i = Math.floor(u), j = Math.floor(v);
          let fx = u - i, fy = v - j;
          (fx = fx * fx * (3 - 2 * fx)), (fy = fy * fy * (3 - 2 * fy));
          const q = (m: number, n: number) => g[(n % p) * p + (m % p)];
          const h = (q(i, j) * (1 - fx) + q(i + 1, j) * fx) * (1 - fy) + (q(i, j + 1) * (1 - fx) + q(i + 1, j + 1) * fx) * fy;
          a[y * N + x] += amp * (dobra ? 1 - Math.abs(h * 2 - 1) : h);
        }
    }
    let lo = 9, hi = -9;
    for (const q of a) (lo = Math.min(lo, q)), (hi = Math.max(hi, q));
    return a.map((q) => (q - lo) / (hi - lo));
  };
  return [camada(4, 5, false), camada(3, 4, false), camada(6, 4, true)];
}
function texRuido(l: Float32Array[]) {
  const d = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) d.set([l[0][i] * 255, l[1][i] * 255, l[2][i] * 255, 255], i * 4);
  const t = new THREE.DataTexture(d, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
// ------------------------------------------------------------------ céu HDR: o sol passa de 1 de verdade (é isso que faz o brilho)
const SOL = new THREE.Vector3(15, 17, 9).normalize();
function texCeu(l: Float32Array[]) {
  const W = 512, H = 256;
  let a = new Float32Array(W * H * 3);
  const mix = (p: number, q: number, k: number) => p + (q - p) * k, ss = THREE.MathUtils.smoothstep;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const e = ((y + 0.5) / H) * Math.PI, z = ((x + 0.5) / W - 0.5) * 2 * Math.PI, dy = Math.cos(e), dx = Math.sin(e) * Math.cos(z), dz = Math.sin(e) * Math.sin(z);
      const c = [0, 0, 0], sol = dx * SOL.x + dy * SOL.y + dz * SOL.z;
      if (dy > -0.02) {
        const k = Math.pow(1 - Math.max(0, dy), 3);
        [[0.16, 0.86], [0.36, 0.92], [0.8, 0.98]].forEach(([t, h], i) => (c[i] = mix(t, h, k)));
        // nuvem: ruído visto em plano
        const q = 1 / (Math.max(0, dy) + 0.22), u = Math.floor((dx * q * 0.16 + 4) * N) % N, v = Math.floor((dz * q * 0.16 + 4) * N) % N;
        const n = ss(l[0][v * N + u] * 0.75 + l[1][v * N + u] * 0.35, 0.5, 0.78) * ss(dy, 0.02, 0.25);
        [1.35, 1.3, 1.24].forEach((t, i) => (c[i] = mix(c[i], t, n * 0.85)));
      } else {
        const k = ss(-dy, 0.02, 0.5);
        [[0.34, 0.13], [0.36, 0.13], [0.24, 0.07]].forEach(([t, h], i) => (c[i] = mix(t, h, k)));
      }
      const g = Math.pow(Math.max(0, sol), 24) * 0.8 + Math.pow(Math.max(0, sol), 220) * 5 + (sol > 0.9985 ? 60 : 0);
      a.set([c[0] + g, c[1] + g * 0.86, c[2] + g * 0.6], (y * W + x) * 3);
    }
  // cada nível menor é o céu mais borrado: superfície áspera lê o de baixo
  const mips: { data: Uint16Array<ArrayBuffer>; width: number; height: number }[] = [];
  for (let w = W, h = H; ; ) {
    const d = new Uint16Array(w * h * 4);
    for (let i = 0; i < w * h; i++) for (let k = 0; k < 4; k++) d[i * 4 + k] = THREE.DataUtils.toHalfFloat(k < 3 ? a[i * 3 + k] : 1);
    mips.push({ data: d, width: w, height: h });
    if (w === 1 && h === 1) break;
    const w2 = Math.max(1, w >> 1), h2 = Math.max(1, h >> 1), b = new Float32Array(w2 * h2 * 3), sx = w / w2, sy = h / h2;
    for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) for (let k = 0; k < 3; k++) {
      let s = 0;
      for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) s += a[((y * sy + j) * w + x * sx + i) * 3 + k];
      b[(y * w2 + x) * 3 + k] = s / (sx * sy);
    }
    (a = b), (w = w2), (h = h2);
  }
  const t = new THREE.DataTexture(mips[0].data, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
  t.mipmaps = mips as unknown as typeof t.mipmaps;
  t.wrapS = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

// quanto cada superfície é áspera (0 = espelho, 1 = fosco). O vão da textura fica sempre mais áspero que o topo
const RUG: number[] = Array(SURF_N).fill(0.8);
for (const [k, v] of Object.entries({ grama: 0.86, terra: 0.92, folhico: 0.8, cascalho: 0.66, calcada: 0.46, lajota: 0.42, arada: 0.95, rocha: 0.62, pedra: 0.6, cantaria: 0.54, alvenaria: 0.62, tijolo: 0.7, reboco: 0.86, madeira: 0.56, telha: 0.5, lasca: 0.62, palha: 0.74, casca: 0.88, pano: 0.95, ferro: 0.24, couro: 0.52, pelo: 0.8 })) RUG[SURF[k as keyof typeof SURF] - 1] = v;

export const U = {
  tRuido: { value: null as THREE.Texture | null },
  tCeu: { value: null as THREE.Texture | null },
  uRug: { value: RUG },
  uCeuCor: { value: new THREE.Color(1, 1, 1) }, // o céu na hora do dia
  tEspelho: { value: null as THREE.Texture | null },
  uEspelhoM: { value: new THREE.Matrix4() },
  uEspelho: { value: 0 },
};
if (CINE) {
  const l = ruido();
  (U.tRuido.value = texRuido(l)), (U.tCeu.value = texCeu(l));
}

export const CINE_GLSL = /* glsl */ `
uniform sampler2D tRuido;
uniform sampler2D tCeu;
uniform vec3 uCeuCor;
vec3 ceu(vec3 r, float lod) {
  return textureLod(tCeu, vec2(atan(r.z, r.x + 1e-5) * 0.15915494 + 0.5, acos(clamp(r.y, -1.0, 1.0)) * 0.31830989), lod).rgb * uCeuCor;
}
`;
// brilho por rugosidade (entra depois de toda a luz pintada): GGX do sol, céu refletido e vão escurecido
export const RUG_GLSL = /* glsl */ `
{
  vec3 cV = normalize(vViewPosition);
  vec3 cW = inverseTransformDirection(nv, viewMatrix);
  vec4 cR = texture2D(tRuido, vWXZ * 0.09), cL = texture2D(tRuido, vWXZ * 0.017);
  float rug = clamp(cineRug + (0.5 - surfAlt) * 0.4 + (cR.r - 0.5) * 0.34, 0.14, 1.0);
  float vao = mix(cineVao, 1.06, smoothstep(0.12, 0.72, surfAlt));
  // mancha larga de ruído: nenhuma parede ou chão fica de uma cor só
  outgoingLight *= mix(vec3(0.86, 0.9, 1.0), vec3(1.12, 1.06, 0.98), smoothstep(0.25, 0.75, cL.g)) * (0.94 + 0.12 * cR.r) * vao;
  vec3 cH = normalize(ld + cV);
  float nh = clamp(dot(nv, cH), 0.0, 1.0), nl = clamp(ndl, 0.0, 1.0), nvw = clamp(dot(nv, cV), 0.0, 1.0);
  float a2 = rug * rug * rug * rug, dg = nh * nh * (a2 - 1.0) + 1.0;
  float fr = 0.04 + 0.96 * pow(clamp(1.0 - nvw, 0.0, 1.0), 5.0);
  #if NUM_DIR_LIGHTS > 0
    outgoingLight += directLight.color * min(a2 / (3.14159 * dg * dg), 6.0) * cineBri * nl * vao;
  #endif
  vec3 cE = min(ceu(reflect(-inverseTransformDirection(cV, viewMatrix), cW), rug * 7.0), vec3(6.0));
  outgoingLight += cE * (fr + 0.05) * (1.0 - rug) * (1.0 - rug) * cineBri * 30.0 * vao;
}
`;
// folha: o sol atravessa e sai verde-amarelo do outro lado
export const FOLHA_GLSL = /* glsl */ `
{
  float atr = clamp(0.35 - ndl * 0.65, 0.0, 1.0);
  #if NUM_DIR_LIGHTS > 0
    outgoingLight += diffuseColor.rgb * vec3(0.62, 0.8, 0.12) * atr * directLight.color * 0.3;
  #endif
  outgoingLight *= mix(vec3(0.84, 0.94, 0.96), vec3(1.14, 1.06, 0.86), smoothstep(0.3, 0.7, texture2D(tRuido, vWXZ * 0.021).g));
}
`;

// ------------------------------------------------------------------ sombra suave: nítida no pé, macia longe de quem a faz
const GIRO = "6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))";
if (CINE) {
  const C = THREE.ShaderChunk, s = C.shadowmap_pars_fragment, a = s.indexOf("#if defined( SHADOWMAP_TYPE_PCF )"), b = s.indexOf("#elif defined( SHADOWMAP_TYPE_PCF_SOFT )", a);
  if (a > 0 && b > a)
    C.shadowmap_pars_fragment = s.slice(0, a) + `#if defined( SHADOWMAP_TYPE_PCF )
      vec2 tx = vec2( 1.0 ) / shadowMapSize;
      float giro = ${GIRO}, soma = 0.0, nb = 0.0;
      for ( int i = 0; i < 12; i ++ ) {
        float f = float( i ) + 0.5, r = sqrt( f / 12.0 ) * 13.0, g = giro + f * 2.39996;
        float z = unpackRGBAToDepth( textureLod( shadowMap, shadowCoord.xy + vec2( cos( g ), sin( g ) ) * r * tx, 0.0 ) );
        float tapa = 1.0 - step( shadowCoord.z, z );
        soma += z * tapa;
        nb += tapa;
      }
      if ( nb > 0.5 ) {
        float pen = clamp( ( shadowCoord.z - soma / nb ) * 210.0, 1.4, 13.0 );
        shadow = 0.0;
        for ( int i = 0; i < 24; i ++ ) {
          float f = float( i ) + 0.5, r = sqrt( f / 24.0 ) * pen, g = giro + f * 2.39996;
          shadow += step( shadowCoord.z - pen * 0.00004, unpackRGBAToDepth( textureLod( shadowMap, shadowCoord.xy + vec2( cos( g ), sin( g ) ) * r * tx, 0.0 ) ) );
        }
        shadow /= 24.0;
      }
    ` + s.slice(b);
}

// ------------------------------------------------------------------ passadas de tela
const VERT = "varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const HALOS = 12, PASSOS = 18;
const VOL = /* glsl */ `
#include <packing>
uniform sampler2D tDepth;
uniform sampler2D tSombra;
uniform sampler2D tRuido;
uniform mat4 uInv, uSombraM;
uniform vec3 uCam, uSol, uDirSol, uAr;
uniform float uBase, uTempo, uDens;
uniform vec4 uHalo[${HALOS}];
uniform vec3 uHaloCor[${HALOS}];
varying vec2 vUv;
void main() {
  vec4 q = uInv * vec4(vUv * 2.0 - 1.0, texture2D(tDepth, vUv).r * 2.0 - 1.0, 1.0);
  vec3 P = q.xyz / q.w, d = P - uCam;
  float fim = length(d);
  d /= fim;
  float ini = clamp((uBase + 7.5 - uCam.y) / min(d.y, -0.05), fim - 22.0, fim - 1.5), passo = (fim - ini) / float(${PASSOS});
  vec2 c = mod(floor(gl_FragCoord.xy), 4.0);
  float t = ini + passo * (mod(c.x * 4.0 + c.y * 7.0 + mod(c.x + c.y, 2.0) * 2.0, 16.0) + 0.5) / 16.0, luz = 0.0, ar = 0.0;
  for (int i = 0; i < ${PASSOS}; i++) {
    vec3 p = uCam + d * t;
    float n = textureLod(tRuido, p.xz * 0.021 + vec2(uTempo * 0.0035, uTempo * 0.002) + p.y * 0.013, 0.0).r;
    float dens = (0.1 + 2.2 * n * n * n) * exp(-max(p.y - uBase, 0.0) * 0.16) * passo;
    vec4 s = uSombraM * vec4(p, 1.0);
    vec2 m = step(vec2(0.0), s.xy) * step(s.xy, vec2(1.0));
    float v = mix(1.0, step(s.z - 0.002, unpackRGBAToDepth(textureLod(tSombra, s.xy, 0.0))), m.x * m.y);
    luz += v * dens;
    ar += dens;
    t += passo;
  }
  luz = luz * luz / (ar + 1e-3); // só o ar com sol de ponta a ponta acende: o facho recorta
  float mu = dot(d, uDirSol), fase = 0.55 + 0.5 * pow(clamp(mu * 0.5 + 0.5, 0.0, 1.0), 3.0);
  vec3 cor = (uSol * luz * fase + uAr * ar) * uDens;
  // halo de tocha e lampião: a conta inteira do raio de uma vez, sem passo nem chuvisco
  for (int i = 0; i < ${HALOS}; i++) {
    vec3 o = uHalo[i].xyz - uCam;
    float b = dot(o, d), h = sqrt(max(dot(o, o) - b * b, 0.0) + 0.12), R = uHalo[i].w;
    float k = (atan((fim - b) / h) + 1.5708) / h * smoothstep(R, R * 0.1, h);
    cor += uHaloCor[i] * k;
  }
  gl_FragColor = vec4(cor, fim);
}`;
const VOL_BLUR = /* glsl */ `
uniform sampler2D tSrc;
uniform vec2 uPx;
varying vec2 vUv;
void main() {
  float c = texture2D(tSrc, vUv).a, w = 0.0;
  vec3 s = vec3(0.0);
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) {
    vec4 q = texture2D(tSrc, vUv + (vec2(float(x), float(y)) - 1.5) * uPx);
    float k = max(0.03, 1.0 - abs(q.a - c) * 0.5);
    s += q.rgb * k;
    w += k;
  }
  gl_FragColor = vec4(s / w, 1.0);
}`;

export interface Hora {
  noite: number;
  ouro: number;
  caverna: boolean;
  chao: number; // altura do chão no meio da tela
  t: number;
  dt: number;
  halos: { x: number; y: number; z: number; r: number; k: number; cor?: string }[];
  agua: number | null; // altura da água na tela, se houver
}
const V3 = THREE.Vector3;
export class Cinema {
  private alvo = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  private a = this.alvo();
  private b = this.alvo();
  private esp = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  private cam2 = new THREE.PerspectiveCamera();
  private vol = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: VOL, depthTest: false, depthWrite: false,
    uniforms: {
      tDepth: { value: null }, tSombra: { value: null }, tRuido: U.tRuido, uInv: { value: new THREE.Matrix4() }, uSombraM: { value: new THREE.Matrix4() }, uCam: { value: new V3() }, uSol: { value: new THREE.Color() }, uDirSol: { value: new V3() },
      uAr: { value: new THREE.Color() }, uBase: { value: 0 }, uTempo: { value: 0 }, uDens: { value: 0.03 }, uHalo: { value: Array.from({ length: HALOS }, () => new THREE.Vector4(0, -999, 0, 0.01)) }, uHaloCor: { value: Array.from({ length: HALOS }, () => new THREE.Color(0, 0, 0)) },
    },
  });
  private borra = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: VOL_BLUR, depthTest: false, depthWrite: false, uniforms: { tSrc: { value: null }, uPx: { value: new THREE.Vector2() } } });
  private po: THREE.Points;
  hora: Hora | null = null;
  get textura() { return this.b.texture; }

  constructor(private scene: THREE.Scene, private sol: THREE.DirectionalLight) {
    // poeira e pólen que só acendem dentro do sol; de noite, vaga-lume; na caverna, cinza de tocha
    const n = 420, p = new Float32Array(n * 3), s = new Float32Array(n);
    for (let i = 0; i < n; i++) p.set([Math.random() * 30, Math.random() * 6, Math.random() * 26], i * 3), (s[i] = Math.random());
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3)), g.setAttribute("sorte", new THREE.BufferAttribute(s, 1));
    this.po = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uC: { value: new V3() }, uT: { value: 0 }, uPx: { value: 1 }, uNoite: { value: 0 }, uGruta: { value: 0 }, tSombra: { value: null }, uSombraM: this.vol.uniforms.uSombraM },
      vertexShader: /* glsl */ `
        #include <packing>
        uniform vec3 uC; uniform float uT, uPx, uNoite, uGruta; uniform sampler2D tSombra; uniform mat4 uSombraM;
        attribute float sorte; varying vec4 vCor;
        void main() {
          vec3 box = vec3(30.0, 6.0, 26.0), w = position + vec3(uT * (0.12 + sorte * 0.2), uT * 0.05 * (sorte - 0.3), uT * 0.07) + 0.5 * vec3(sin(uT * 0.6 + sorte * 40.0), sin(uT * 0.8 + sorte * 71.0), cos(uT * 0.5 + sorte * 93.0));
          vec3 p = mod(w - uC, box) - box * 0.5 + uC + vec3(0.0, 3.0, 0.0);
          vec4 s = uSombraM * vec4(p, 1.0);
          float sol = step(s.z - 0.002, unpackRGBAToDepth(textureLod(tSombra, clamp(s.xy, 0.0, 1.0), 0.0)));
          float pisca = 0.5 + 0.5 * sin(uT * (1.0 + sorte * 2.0) + sorte * 60.0);
          float vaga = step(0.8, sorte) * uNoite * (1.0 - uGruta) * pow(pisca, 3.0);
          float po = sol * (1.0 - uNoite) * (0.35 + 0.65 * pisca) + uGruta * 0.22 * pisca;
          vCor = vec4(mix(vec3(1.0, 0.86, 0.58), vec3(0.75, 1.0, 0.3) * 2.6, step(0.001, vaga)), max(po * 0.55, vaga));
          vec4 mv = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = max(1.5, uPx * 0.5 * projectionMatrix[1][1] / gl_Position.w * (0.05 + 0.05 * sorte + vaga * 0.22));
        }`,
      fragmentShader: "varying vec4 vCor; void main() { float a = clamp(1.0 - length(gl_PointCoord - 0.5) * 2.0, 0.0, 1.0); gl_FragColor = vec4(vCor.rgb, vCor.a * a * a); }",
    }));
    this.po.frustumCulled = false;
    this.po.renderOrder = 5;
    this.po.layers.set(1);
    scene.add(this.po);
  }
  tamanho(w: number, h: number) {
    const W = Math.ceil(w / 2), H = Math.ceil(h / 2);
    this.a.setSize(W, H), this.b.setSize(W, H), this.esp.setSize(W, H);
    this.borra.uniforms.uPx.value.set(1 / W, 1 / H);
    (this.po.material as THREE.ShaderMaterial).uniforms.uPx.value = h;
  }
  // antes da cena: o mundo visto de baixo da água (só quando há água na tela)
  espelha(r: THREE.WebGLRenderer, cam: THREE.PerspectiveCamera) {
    const h = this.hora;
    U.uEspelho.value = h && h.agua !== null ? 1 : 0;
    if (!h || h.agua === null) return;
    const y = h.agua, c = this.cam2, e = new V3().setFromMatrixPosition(cam.matrixWorld), f = new V3(0, 0, -1).applyQuaternion(cam.quaternion), u = new V3(0, 1, 0).applyQuaternion(cam.quaternion);
    c.position.set(e.x, 2 * y - e.y, e.z);
    c.up.set(u.x, -u.y, u.z);
    c.lookAt(e.x + f.x, 2 * y - e.y - f.y, e.z + f.z);
    c.projectionMatrix.copy(cam.projectionMatrix);
    c.updateMatrixWorld();
    c.matrixWorldInverse.copy(c.matrixWorld).invert();
    U.uEspelhoM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // corta tudo que está abaixo da lâmina d'água (plano próximo inclinado, como no Reflector do three)
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(new V3(0, 1, 0), new V3(0, y + 0.04, 0)).applyMatrix4(c.matrixWorldInverse), k = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), m = c.projectionMatrix, q = new THREE.Vector4();
    q.x = (Math.sign(k.x) + m.elements[8]) / m.elements[0];
    q.y = (Math.sign(k.y) + m.elements[9]) / m.elements[5];
    q.z = -1;
    q.w = (1 + m.elements[10]) / m.elements[14];
    k.multiplyScalar(2 / k.dot(q));
    (m.elements[2] = k.x), (m.elements[6] = k.y), (m.elements[10] = k.z + 1), (m.elements[14] = k.w);
    c.projectionMatrixInverse.copy(m).invert();
    c.layers.set(0);
    const bg = this.scene.background, some: THREE.Object3D[] = [];
    this.scene.traverseVisible((o) => void (o.userData.semEspelho && some.push(o)));
    some.forEach((o) => (o.visible = false));
    this.scene.background = null;
    r.setRenderTarget(this.esp);
    r.setClearColor(0x000000, 0);
    r.clear();
    r.render(this.scene, c);
    this.scene.background = bg;
    some.forEach((o) => (o.visible = true));
    U.tEspelho.value = this.esp.texture;
  }
  // depois da cena: luz no ar, em meia resolução
  ar(r: THREE.WebGLRenderer, cam: THREE.PerspectiveCamera, depth: THREE.Texture, quad: THREE.Mesh, cena: THREE.Scene, camQ: THREE.Camera) {
    const h = this.hora, u = this.vol.uniforms, mapa = this.sol.shadow.map;
    if (!h || !mapa) return;
    u.tDepth.value = depth;
    u.tSombra.value = mapa.texture;
    u.uInv.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert();
    u.uSombraM.value.copy(this.sol.shadow.matrix);
    u.uCam.value.setFromMatrixPosition(cam.matrixWorld);
    u.uDirSol.value.copy(this.sol.position).sub(this.sol.target.position).normalize();
    u.uBase.value = h.chao;
    u.uTempo.value = h.t;
    const dia = 1 - h.noite;
    u.uDens.value = h.caverna ? 0.012 : 0.022 + h.ouro * 0.026 + h.noite * 0.012;
    u.uSol.value.set("#ffd9a0").lerp(new THREE.Color("#ff9440"), h.ouro).lerp(new THREE.Color("#7f9ce8"), h.noite).multiplyScalar(h.caverna ? 0.5 : 0.42 + dia * 1.1);
    u.uAr.value.set(h.caverna ? "#3a3f55" : "#6f8fb8").multiplyScalar(h.caverna ? 0.5 : 0.03 + 0.2 * h.noite);
    (u.uHalo.value as THREE.Vector4[]).forEach((v, i) => {
      const q = h.halos[i], c = (u.uHaloCor.value as THREE.Color[])[i];
      q ? (v.set(q.x, q.y, q.z, q.r), c.set(q.cor ?? "#ff9a45").multiplyScalar(0.05 * q.k)) : (v.set(0, -999, 0, 0.01), c.setRGB(0, 0, 0));
    });
    quad.material = this.vol;
    r.setRenderTarget(this.a);
    r.render(cena, camQ);
    this.borra.uniforms.tSrc.value = this.a.texture;
    quad.material = this.borra;
    r.setRenderTarget(this.b);
    r.render(cena, camQ);
  }
  // antes de tudo no quadro
  prepara(at: THREE.Vector3) {
    const h = this.hora!, u = (this.po.material as THREE.ShaderMaterial).uniforms;
    U.uCeuCor.value.set("#ffffff").lerp(new THREE.Color("#ffc489"), h.ouro * 0.8).lerp(new THREE.Color("#22335c"), h.noite * 0.92);
    if (h.caverna) U.uCeuCor.value.set("#4a3a2c").multiplyScalar(0.8);
    u.uC.value.set(at.x, h.chao, at.z), (u.uT.value = h.t), (u.uNoite.value = h.noite), (u.uGruta.value = h.caverna ? 1 : 0), (u.tSombra.value = this.sol.shadow.map?.texture ?? null);
  }
  dispose() {
    for (const q of [this.a, this.b, this.esp]) q.dispose();
    for (const q of [this.vol, this.borra]) q.dispose();
    this.scene.remove(this.po), this.po.geometry.dispose(), (this.po.material as THREE.Material).dispose();
  }
}

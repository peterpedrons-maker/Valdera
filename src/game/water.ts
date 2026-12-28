import * as THREE from "three";
import { CINE, CINE_GLSL, U as ULTRA } from "./cine";
import { LAKE, MAP_HALF, SHALLOW, lakeR, riverW, riverZ } from "../sim/data/vale";

// Água no shader:
// - ondinhas (normal por ruído) que correm com a correnteza no rio e respiram devagar no lago;
// - reflexo do céu e da linha de árvores, mais forte olhando de raspão, e brilho do sol;
// - transparente no raso (vê o fundo, com luz dançando), escura no fundo;
// - espuma quebrada lambendo a margem.
// Atributos por vértice: profundidade (0 na margem → 1 no fundo) e o vetor da correnteza.

const VERT = /* glsl */ `
attribute float depth;
attribute vec2 flow;
attribute vec2 rc;
varying vec2 vRc;
varying float vDepth;
varying vec2 vFlow;
varying vec2 vW;
varying vec3 vP;
#include <fog_pars_vertex>
void main() {
  vDepth = depth;
  vFlow = flow;
  vRc = rc;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xz;
  vP = wp.xyz;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAG = /* glsl */ `
uniform float uTime;
uniform float uShallowD;
uniform vec3 uRaso, uMeio, uFundo; // cor da água: rala, média e funda
uniform float uEspuma; // 1 na beira de rio e lago; água parada quase não tem
uniform float uTurva; // quanto o raso já tapa o chão
uniform vec3 uSunDir;
varying float vDepth;
varying vec2 vFlow;
varying vec2 vRc; // no rio: metros ao longo do leito e distância do meio
varying vec2 vW;
varying vec3 vP;
#include <fog_pars_fragment>

float h21(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 37.0); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
// altura da superfície: no rio as ondas são esticadas e descem com a corrente
float surf(vec2 p, vec2 q, float sp) {
  float river = step(0.01, sp);
  vec2 a = mix(p * 0.9 + vec2(uTime * 0.16, uTime * 0.1), vec2((q.x - uTime * sp) * 0.75, q.y * 1.15), river);
  vec2 b = mix(p * 2.3 - vec2(uTime * 0.12, -uTime * 0.2), vec2((q.x - uTime * sp * 1.35) * 1.8, q.y * 2.4 + 3.0), river);
  vec2 c = mix(p * 5.1 + vec2(-uTime * 0.3, uTime * 0.22), vec2((q.x - uTime * sp * 1.6) * 4.2, q.y * 5.0), river);
  return vn(a) * 0.55 + vn(b) * 0.28 + vn(c) * 0.09;
}

void main() {
  float sp = length(vFlow);
  vec2 dir = sp > 0.001 ? vFlow / sp : vec2(1.0, 0.0);
  float d = vDepth;
  float e = 0.06;
  float h0 = surf(vW, vRc, sp);
  float hx = surf(vW + vec2(e, 0.0), vRc + vec2(dir.x, -dir.y) * e, sp), hz = surf(vW + vec2(0.0, e), vRc + vec2(dir.y, dir.x) * e, sp);
  vec3 toCam = cameraPosition - vP;
  float dist = length(toCam);
  vec3 V = toCam / dist;
  float calm = 1.0; // a câmera é teleobjetiva: a distância não apaga as ondas
  float amp = (sp > 0.01 ? 0.42 : 0.26) * calm * smoothstep(0.0, 0.15, d);
  vec3 N = normalize(vec3(-(hx - h0) / e * amp, 1.0, -(hz - h0) / e * amp));

  // corpo d'água: verde-claro transparente no raso → azul-petróleo no fundo
  float dd = clamp(d + (h0 - 0.48) * 0.1, 0.0, 1.0);
  vec3 col = mix(uRaso, uMeio, smoothstep(0.05, 0.5, dd));
  col = mix(col, uFundo, smoothstep(0.45, 1.0, dd));
  float alpha = mix(uTurva, 0.93, smoothstep(0.0, 0.75, dd));
  // pincelada: a onda clareia a face virada pro sol e escurece o vale (mesmo traço das texturas)
  float wv = (h0 - hx) / e * uSunDir.x + (h0 - hz) / e * uSunDir.z;
  col *= 1.0 + clamp(wv * 0.3, -0.25, 0.4) * smoothstep(0.02, 0.3, d);
  // brilho de pincel: traços compridos e deitados, em bandos, que seguem a corrente; e manchas largas de tom. (O anel de crista que havia
  // aqui virava rabisco na água parada)
  vec2 tr = sp > 0.01 ? vec2((vRc.x - uTime * sp) * 0.7, vRc.y * 3.0) : vec2(vW.x * 0.62 + uTime * 0.1, vW.y * 2.9 + sin(vW.x * 0.4) * 0.6);
  float cr = smoothstep(0.66, 0.78, vn(tr)) * smoothstep(0.42, 0.62, vn(vW * 0.24 + vec2(uTime * 0.03, 5.0)));
  col += vec3(0.05, 0.085, 0.085) * cr * smoothstep(0.1, 0.5, d);
  col *= 0.9 + 0.2 * vn(vW * 0.13 + 3.0);
  // luz dançando no fundo raso
  float ca = abs(vn(vW * 2.6 + uTime * 0.35) - vn(vW * 2.9 - uTime * 0.3 + 9.0));
  col += vec3(0.5, 0.6, 0.42) * smoothstep(0.09, 0.0, ca) * (1.0 - smoothstep(0.1, 0.5, d)) * 0.3 * uEspuma;

  // reflexo: céu em cima, linha escura das árvores perto do horizonte
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float fres = 0.05 + 0.8 * pow(clamp(1.0 - ndv, 0.0, 1.0), 3.2);
  vec3 R = reflect(-V, N);
  float ry = max(R.y, 0.0);
  vec3 sky = mix(vec3(0.56, 0.68, 0.76), vec3(0.14, 0.32, 0.62), smoothstep(0.05, 0.6, ry));
  sky += vec3(0.35) * smoothstep(0.5, 0.75, vn(R.xz / (ry + 0.25) * 2.0 + uTime * 0.01));
  sky = mix(vec3(0.05, 0.12, 0.08), sky, smoothstep(0.06, 0.2, ry + (vn(R.xz * 14.0) - 0.5) * 0.1));
  col = mix(col, sky, fres);
  alpha = max(alpha, fres);
  // sol batendo na água
  vec3 H = normalize(V + uSunDir);
  float g = max(dot(N, H), 0.0);
  col += vec3(1.0, 0.86, 0.6) * (pow(g, 420.0) * 2.2 + pow(g, 60.0) * 0.16);

  // espuma: na margem (vai e volta) e, no rio, riscos claros na corredeira
  float lap = 0.05 + 0.03 * sin(uTime * 1.2 + vW.x * 0.7 + vW.y * 0.5);
  float fo = vn(vW * 5.0 + dir * (-uTime * sp * 2.0)) * 0.6 + vn(vW * 11.0) * 0.4;
  float foam = smoothstep(lap + 0.05, lap - 0.03, d) * smoothstep(0.32, 0.6, fo);
  foam += smoothstep(0.02, 0.0, abs(d - lap - 0.07)) * smoothstep(0.45, 0.65, fo) * 0.5;
  if (sp > 0.01) {
    vec2 q = vRc;
    float st = vn(vec2((q.x - uTime * sp * 1.2) * 0.5, q.y * 2.2)) * 0.65 + vn(vec2((q.x - uTime * sp * 1.5) * 1.6, q.y * 4.5)) * 0.35;
    foam += smoothstep(0.66, 0.9, st) * 0.4 * calm;
  }
  foam = clamp(foam, 0.0, 1.0) * uEspuma;
  col = mix(col, vec3(0.62, 0.74, 0.74), foam * 0.6);
  alpha = max(alpha, foam * 0.6);
  alpha *= smoothstep(0.0, 0.03, d + 0.012); // borda macia contra a areia

  gl_FragColor = vec4(col, alpha);
  #include <fog_fragment>
}`;

type Cor = [number, number, number];
// o mesmo shader em toda água do jogo: só mudam as cores
export const aguaMat = (raso: Cor, meio: Cor, fundo: Cor, turva: number, espuma = 1) => {
  const m = aguaBase(raso, meio, fundo, turva, espuma);
  if (CINE) Object.assign(m.uniforms, { tCeu: ULTRA.tCeu, uCeuCor: ULTRA.uCeuCor, tRuido: ULTRA.tRuido, tEspelho: ULTRA.tEspelho, uEspelhoM: ULTRA.uEspelhoM, uEspelho: ULTRA.uEspelho });
  return m;
};
// Ultra: a água reflete de verdade o que está em volta (reflexo planar, cine.ts) e, onde não há nada, o céu HDR
const FRAG_ULTRA = CINE_GLSL + "uniform sampler2D tEspelho;\nuniform mat4 uEspelhoM;\nuniform float uEspelho;\n" + FRAG
  .replace("float fres = 0.05 + 0.8 * pow(clamp(1.0 - ndv, 0.0, 1.0), 3.2);", "float fres = 0.2 + 0.6 * pow(clamp(1.0 - ndv, 0.0, 1.0), 2.6);")
  .replace("  col = mix(col, sky, fres);", `  vec3 N2 = normalize(mix(N, vec3(0.0, 1.0, 0.0), 0.72)); // a nuvem espelhada é grande e mansa
  sky = min(ceu(reflect(-V, N2), 2.6), vec3(2.0)) * 0.8;
  vec4 pe = uEspelhoM * vec4(vP, 1.0);
  vec4 es = texture2D(tEspelho, pe.xy / pe.w + N.xz * vec2(0.014, 0.024)) * uEspelho;
  sky = mix(sky, es.rgb, clamp(es.a, 0.0, 1.0));
  fres = mix(fres, 0.62, clamp(es.a, 0.0, 1.0)) * smoothstep(0.0, 0.2, d);
  col = mix(col, sky, fres);`);
const aguaBase = (raso: Cor, meio: Cor, fundo: Cor, turva: number, espuma: number) => new THREE.ShaderMaterial({
  vertexShader: VERT,
  fragmentShader: CINE ? FRAG_ULTRA : FRAG,
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uShallowD: { value: SHALLOW / 3 }, uSunDir: { value: new THREE.Vector3(16, 13, 7).normalize() }, uRaso: { value: new THREE.Vector3(...raso) }, uMeio: { value: new THREE.Vector3(...meio) }, uFundo: { value: new THREE.Vector3(...fundo) }, uTurva: { value: turva }, uEspuma: { value: espuma } }]),
  transparent: true,
  fog: true,
  side: THREE.DoubleSide,
});
// água parada de um mapa inteiro, em blocos de 32 m: só existe onde `dentro` passa de zero. A altura é uma só; quem desce é o chão
export function aguaParada(cz: number, half: number, nivel: number, dentro: (x: number, z: number) => number, cheio: number, mat: THREE.Material): THREE.Mesh[] {
  const L: THREE.Mesh[] = [], B = 32;
  for (let bz = -half; bz < half; bz += B) for (let bx = -half; bx < half; bx += B) {
    const w = Math.min(B, half - bx), h = Math.min(B, half - bz), id = new Map<number, number>(), pos: number[] = [], dep: number[] = [], idx: number[] = [];
    const v = (i: number, j: number) => {
      const k = j * 64 + i, o = id.get(k);
      if (o !== undefined) return o;
      const x = bx + i, z = cz + bz + j;
      pos.push(x, nivel, z), dep.push(Math.max(-0.5, Math.min(1, dentro(x, z) / cheio))), id.set(k, id.size);
      return id.size - 1;
    };
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const X = bx + i, Z = cz + bz + j;
      if (Math.max(dentro(X, Z), dentro(X + 1, Z), dentro(X, Z + 1), dentro(X + 1, Z + 1)) < 0) continue;
      const a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), d = v(i + 1, j + 1);
      idx.push(a, c, b, b, c, d);
    }
    if (!idx.length) continue;
    const g = new THREE.BufferGeometry(), n = dep.length;
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("depth", new THREE.Float32BufferAttribute(dep, 1));
    g.setAttribute("rc", new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
    g.setAttribute("flow", new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
    g.setIndex(idx);
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat);
    m.userData.semEspelho = true;
    m.renderOrder = -5; // antes de tudo que é transparente: aviso de golpe no chão aparece por cima da água
    L.push(m);
  }
  mat.depthWrite = false;
  return L;
}

export function buildWater(): { mesh: THREE.Mesh; update(t: number): void } {
  const pos: number[] = [], rc: number[] = [], dep: number[] = [], flo: number[] = [], idx: number[] = [];
  const RIVER_D = 3.0; // metros até a profundidade máxima

  // ---- rio: faixa com 9 vértices através, pra profundidade variar da margem ao meio
  const ACROSS = 9;
  // o rio acaba onde entra no lago (o lago tem a própria malha)
  const x0 = -MAP_HALF - 14;
  let x1 = LAKE.x - 4;
  for (let x = LAKE.x - 40; x < LAKE.x; x += 0.25) {
    const lx = x - LAKE.x, lz = riverZ(x) - LAKE.z;
    if (lakeR(Math.atan2(lz, lx)) - Math.hypot(lx, lz) > 1.2) {
      x1 = x;
      break;
    }
  }
  let rows = 0, along = 0;
  for (let x = x0; x <= x1 + 0.01; x += 1.0) {
    const zc = riverZ(x), w = riverW(x) + 0.08;
    const dzdx = (riverZ(x + 0.5) - riverZ(x - 0.5)) / 1.0;
    const L = Math.hypot(1, dzdx);
    // a correnteza aperta onde o rio é estreito
    const speed = 1.3 * (3.2 / riverW(x));
    // perto da ponte a água passa por baixo — não muda nada aqui
    for (let k = 0; k < ACROSS; k++) {
      const t = (k / (ACROSS - 1)) * 2 - 1;
      const z = zc + t * w;
      pos.push(x, -0.02, z);
      rc.push(along, t * w);
      dep.push(Math.max(0, Math.min(1, (riverW(x) - Math.abs(z - zc)) / RIVER_D)));
      flo.push((1 / L) * speed, (dzdx / L) * speed);
    }
    if (rows > 0) {
      const a = (rows - 1) * ACROSS, b = rows * ACROSS;
      for (let k = 0; k < ACROSS - 1; k++) idx.push(a + k, a + k + 1, b + k, a + k + 1, b + k + 1, b + k);
    }
    rows++;
    along += L;
  }

  // ---- lago: anéis do centro até a margem irregular
  const SEG = 96, RINGS = 12;
  const base = pos.length / 3;
  for (let ri = 0; ri <= RINGS; ri++) {
    // anéis mais juntos perto da margem (onde a profundidade muda)
    const f = 1 - Math.pow(1 - ri / RINGS, 2.2);
    for (let s = 0; s < SEG; s++) {
      const a = (s / SEG) * Math.PI * 2;
      const R = lakeR(a) + 0.1;
      const r = f * R;
      pos.push(LAKE.x + Math.cos(a) * r, -0.025, LAKE.z + Math.sin(a) * r);
      dep.push(Math.max(0, Math.min(1, (lakeR(a) - r) / RIVER_D)));
      flo.push(0, 0);
      rc.push(0, 0);
    }
  }
  for (let ri = 0; ri < RINGS; ri++)
    for (let s = 0; s < SEG; s++) {
      const a = base + ri * SEG + s, b = base + ri * SEG + ((s + 1) % SEG);
      const c = a + SEG, d = b + SEG;
      idx.push(a, c, b, b, c, d);
    }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("depth", new THREE.Float32BufferAttribute(dep, 1));
  geo.setAttribute("rc", new THREE.Float32BufferAttribute(rc, 2));
  geo.setAttribute("flow", new THREE.Float32BufferAttribute(flo, 2));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geo.setIndex(idx);
  geo.computeBoundingSphere();

  const mat = aguaMat([0.17, 0.36, 0.3], [0.05, 0.225, 0.25], [0.022, 0.12, 0.17], 0.22);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 1;
  mesh.userData.semEspelho = true;
  mesh.receiveShadow = false;
  return {
    mesh,
    update(t) {
      mat.uniforms.uTime.value = t;
    },
  };
}

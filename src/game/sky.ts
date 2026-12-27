import * as THREE from "three";
import { MAP_HALF } from "../sim/data/vale";
import { animeMaterial } from "./materials";
import { rng } from "./props";

// Céu e horizonte pra câmera livre: cúpula com degradê, sol e nuvens (shader), e um anel de
// montanhas low-poly em volta do vale, já "lavadas" pela distância (perspectiva aérea) pra se
// misturarem com a neblina. A cúpula acompanha a câmera, então nunca se chega nela.

export const HAZE = new THREE.Color("#b9cbd9"); // cor do horizonte = cor da neblina

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww; // sempre no fundo
}`;

const SKY_FRAG = /* glsl */ `
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uGround;
uniform vec3 uSunDir;
uniform float uTime;
varying vec3 vDir;
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += vn(p) * a; p *= 2.03; a *= 0.5; }
  return s;
}
void main() {
  vec3 d = normalize(vDir);
  float y = d.y;
  // degradê: chão (abaixo do horizonte) → horizonte claro e enevoado → azul do alto
  vec3 col = y < 0.0 ? mix(uHorizon, uGround, smoothstep(0.0, -0.25, y)) : mix(uHorizon, uZenith, pow(smoothstep(0.0, 0.55, y), 0.8));
  // sol: disco quente com halo
  float sd = max(dot(d, normalize(uSunDir)), 0.0);
  col += vec3(1.0, 0.85, 0.6) * pow(sd, 24.0) * 0.35 + vec3(1.0, 0.95, 0.85) * smoothstep(0.9985, 0.9995, sd);
  // nuvens: manchas fofas projetadas num "teto", andando devagar
  if (y > 0.02) {
    vec2 uv = d.xz / (y + 0.12) * 1.6 + vec2(uTime * 0.008, uTime * 0.003);
    float n = fbm(uv);
    float c = smoothstep(0.52, 0.72, n) * smoothstep(0.02, 0.2, y);
    vec3 cloud = mix(vec3(0.82, 0.86, 0.92), vec3(1.0, 0.98, 0.95), smoothstep(0.55, 0.8, n));
    col = mix(col, cloud, c * 0.85);
  }
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

const tmpC = new THREE.Color();
export function buildSky(scene: THREE.Scene): { update(camPos: THREE.Vector3, t: number): void } {
  const mat = new THREE.ShaderMaterial({
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    uniforms: {
      uZenith: { value: new THREE.Color("#4f86c6") },
      uHorizon: { value: HAZE.clone() },
      uGround: { value: new THREE.Color("#8a9a86") },
      uSunDir: { value: new THREE.Vector3(16, 13, 7).normalize() },
      uTime: { value: 0 },
    },
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), mat);
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  scene.add(dome);

  // ---- serra em volta do vale: três cordilheiras de ruído em cristas (mata embaixo, rocha com
  // veios, neve nas partes altas e planas), cada uma mais "lavada" pela distância que a anterior
  const r = rng(77);
  const P = Array.from({ length: 256 }, () => r());
  const vn = (x: number, y: number) => {
    const i = Math.floor(x), j = Math.floor(y);
    const h = (a: number, b: number) => P[(((a * 157) ^ (b * 311)) >>> 0) & 255];
    const sm = (t: number) => t * t * (3 - 2 * t);
    const u = sm(x - i), v = sm(y - j);
    return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
  };
  const ridge = (x: number, y: number) => {
    let s = 0, a = 0.55, f = 1, w = 1;
    for (let o = 0; o < 5; o++) {
      const q = (1 - Math.abs(vn(x * f + o * 7, y * f - o * 3) * 2 - 1)) ** 2 * w;
      w = Math.min(1, q * 1.6);
      s += q * a;
      a *= 0.5;
      f *= 2.1;
    }
    return s;
  };
  const cForest = new THREE.Color("#35552f"), cForest2 = new THREE.Color("#4e7038"), cRock = new THREE.Color("#7a7880"), cRock2 = new THREE.Color("#4a4a5a"), cSnow = new THREE.Color("#f2f5fa");
  const c = new THREE.Color();
  const mm = animeMaterial({ vertexColors: true });
  mm.fog = false;
  const SEG = 220, RINGS = 20;
  for (const [R0, R1, H, haze, off] of [[MAP_HALF + 60, MAP_HALF + 190, 46, 0.3, 0], [MAP_HALF + 150, MAP_HALF + 310, 112, 0.5, 40]] as const) {
    const pos: number[] = [], col: number[] = [], idx: number[] = [], hs: number[] = [];
    const hAt = (x: number, z: number, t: number) => {
      const big = vn(x * 0.0085 + off, z * 0.0085 - off);
      const env = Math.sin(Math.min(1, t * 1.3) * Math.PI * 0.5) * (1 - Math.max(0, t - 0.75) * 2.2);
      return H * env * (0.22 + ridge(x * 0.0125 + off, z * 0.0125) * 1.15) * (0.45 + big * 0.95);
    };
    for (let i = 0; i <= RINGS; i++) {
      const t = i / RINGS, rad = R0 + (R1 - R0) * t;
      for (let k = 0; k < SEG; k++) {
        const a = ((k + (i % 2) * 0.5) / SEG) * Math.PI * 2;
        const x = Math.cos(a) * rad, z = Math.sin(a) * rad, h = hAt(x, z, t);
        pos.push(x, h - 1, z);
        hs.push(h);
      }
    }
    for (let i = 0; i < RINGS; i++)
      for (let k = 0; k < SEG; k++) {
        const a = i * SEG + k, b = i * SEG + ((k + 1) % SEG), d = a + SEG, e = b + SEG;
        idx.push(a, b, d, b, e, d);
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const nn = geo.attributes.normal;
    for (let i = 0; i < hs.length; i++) {
      const h = hs[i], x = pos[i * 3], z = pos[i * 3 + 2], steep = 1 - nn.getY(i);
      const v = vn(x * 0.06, z * 0.06);
      c.copy(cForest).lerp(cForest2, v);
      const rock = Math.max(0, Math.min(1, (h - 20 - v * 14) / 16 + (steep - 0.35) * 1.8));
      c.lerp(tmpC.copy(cRock).lerp(cRock2, vn(x * 0.11, h * 0.16)), rock);
      const snow = Math.max(0, Math.min(1, (h - 44 - v * 22) / 16 - Math.max(0, steep - 0.5) * 1.6));
      c.lerp(cSnow, snow);
      c.lerp(HAZE, Math.min(0.96, haze + 0.1 - Math.min(0.2, h * 0.0022) + 0.6 * Math.exp(-Math.max(0, h) / 10)));
      col.push(c.r, c.g, c.b);
    }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    const m = new THREE.Mesh(geo, mm);
    m.frustumCulled = false;
    scene.add(m);
  }

  return {
    update(camPos, t) {
      dome.position.copy(camPos);
      mat.uniforms.uTime.value = t;
    },
  };
}

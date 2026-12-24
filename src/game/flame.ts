import * as THREE from "three";
import { LOOK } from "./materials";

// Chama pintada: cartão virado pra câmera fixa, com língua de fogo que dança (sem luz própria; o
// círculo de luz é da composição). A mesma pra tocha, vela, fogueira e forja.
const mat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { uTime: LOOK.uTime },
  vertexShader: /* glsl */ `
    #include <common>
    varying vec2 vU; varying float vS;
    void main() {
      vU = uv;
      vec4 o = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      vS = o.x * 3.1 + o.z * 1.7;
      vec4 w = modelMatrix * vec4(position, 1.0);
      w.y += terrainH(o.xz);
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: /* glsl */ `
    uniform float uTime; varying vec2 vU; varying float vS;
    float h(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 37.0); }
    float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      vec2 p = vec2(vU.x * 2.0 - 1.0, vU.y);
      float t = uTime * 2.6 + vS;
      p.x += (n(vec2(p.y * 3.0 - t, vS)) - 0.5) * 0.7 * p.y;
      // gota: larga embaixo, some na ponta
      float w = 0.52 * sqrt(max(0.0, 1.0 - p.y)) * smoothstep(-0.02, 0.22, p.y) * (0.8 + 0.35 * n(vec2(p.x * 2.0 + vS, p.y * 4.0 - t * 1.6)));
      float d = abs(p.x) / max(w, 1e-3);
      float a = smoothstep(1.0, 0.72, d);
      vec3 c = mix(vec3(1.0, 0.24, 0.03), vec3(1.0, 0.62, 0.1), smoothstep(1.0, 0.45, d + p.y * 0.25));
      c = mix(c, vec3(1.0, 0.95, 0.62), smoothstep(0.62, 0.1, d + p.y * 0.55));
      // halo macio em volta
      float g = exp(-dot(vec2(p.x * 1.1, (p.y - 0.3) * 1.5), vec2(p.x * 1.1, (p.y - 0.3) * 1.5)) * 3.4) * smoothstep(1.0, 0.6, abs(p.x)) * smoothstep(0.0, 0.12, vU.y) * 0.4;
      gl_FragColor = vec4(mix(vec3(1.0, 0.45, 0.1), c * 1.35, a), max(a, g));
    }`,
});
// chama fria da cripta: a mesma cera queimada tantas vezes que o fogo ficou azul
const fria = mat.clone();
fria.uniforms = mat.uniforms;
fria.fragmentShader = mat.fragmentShader
  .replace("vec3(1.0, 0.24, 0.03), vec3(1.0, 0.62, 0.1)", "vec3(0.08, 0.3, 1.0), vec3(0.24, 0.68, 1.0)")
  .replace("vec3(1.0, 0.95, 0.62)", "vec3(0.86, 0.97, 1.0)").replace("vec3(1.0, 0.45, 0.1)", "vec3(0.2, 0.55, 1.0)");
const geo = new THREE.PlaneGeometry(0.62, 0.86).translate(0, 0.26, 0).rotateX(-THREE.MathUtils.degToRad(40));
export function flameMesh(azul = false) {
  const m = new THREE.Mesh(geo, azul ? fria : mat);
  m.renderOrder = 5;
  return m;
}

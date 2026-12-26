import * as THREE from "three";

// NUVEM: a troca de mapa do voo. Um cartão do tamanho da tela, desenhado por último: `k` vai de 0 (céu limpo) a 1 (tudo branco), e o
// desenho corre com o voo, mais depressa que o chão, porque está mais perto da câmera. Dois tons, luz e sombra, como o resto do jogo.
export class Nuvem {
  mesh: THREE.Mesh;
  private mat = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: { k: { value: 0 }, t: { value: 0 }, em: { value: new THREE.Vector2() }, asp: { value: 1.6 }, noite: { value: 0 } },
    vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: /* glsl */ `
      uniform float k, t, asp, noite; uniform vec2 em; varying vec2 u;
      float h(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 37.0); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float f(vec2 p){ return n(p) * 0.56 + n(p * 2.1 + 7.3) * 0.28 + n(p * 4.3 - t * 0.12 + 3.1) * 0.16; }
      void main(){
        vec2 p = (u - 0.5) * vec2(asp, 1.0) * 2.4 + em;
        float d = f(p), s = f(p + vec2(0.16, 0.2)), b = 0.98 - k * 1.05;
        float a = smoothstep(b, b + 0.11, d) * smoothstep(0.0, 0.12, k);
        float luz = smoothstep(-0.05, 0.075, d - s);
        vec3 c = mix(vec3(0.33, 0.43, 0.55), vec3(0.74, 0.75, 0.72), mix(luz, 0.75, k * k * 0.4));
        gl_FragColor = vec4(c * (1.0 - 0.45 * noite), a);
      }`,
  });
  constructor() {
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    this.mesh.frustumCulled = false, this.mesh.renderOrder = 1000, this.mesh.visible = false;
  }
  private corre = 0; // ela passa mesmo com o grifo parado lá dentro, esperando o outro mapa
  update(k: number, t: number, dt: number, asp: number, x: number, z: number, noite: number) {
    const q = this.mat.uniforms;
    this.corre += dt * k * 0.9;
    if (!(this.mesh.visible = k > 0.002)) return;
    (q.noite.value = noite), (q.k.value = k), (q.t.value = t), (q.asp.value = asp), q.em.value.set((x * 0.05 + this.corre * 0.5) % 512, (-z * 0.05 - this.corre) % 512);
  }
}

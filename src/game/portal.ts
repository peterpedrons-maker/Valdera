import * as THREE from "three";
import { bronze, ferro, pano, pedra } from "./cripta";
import { flameMesh } from "./flame";
import { box, pc, type Geo } from "./kit";
import { animeMaterial } from "./materials";
import { merge } from "./props";
import { SURF } from "./surface";
import type { VFX } from "./vfx";
import { ball, cyl } from "./village";

// O PORTAL DAS MASMORRAS. Um portão alto, encostado pra trás: visto da câmera do jogo, que olha de cima, o miolo aparece inteiro, e não como a boca de um poço.
// `grande`: o da cidade, com a praça de pedra, os braseiros e as bandeiras. Sem isso é o do fim da masmorra, que leva de volta.
type V3 = [number, number, number];
const { cos, sin, PI } = Math, PE = "#5e5c68", PET = "#9a98a6", PC = "#72707c", PCT = "#b0aebb", AZ = "#1e3a5e", AZT = "#3a6696", LUZ = "#8ae8ff";
const TOMBO = -0.4; // quanto o portão se deita pra trás
const nu = (g: Geo): Geo => (g.index ? g.toNonIndexed() : g);
function arco(): Geo[] {
  const p: Geo[] = [], R = 1.72, cy = 2.05;
  for (const s of [-1, 1]) p.push(pedra(0.86, 0.5, 0.98, [s * 1.72, 0.25, 0], [0, 0, 0], PC, PCT, 2), pedra(0.66, 1.5, 0.74, [s * 1.72, 1.2, 0], [0, 0, 0], PE, PET, 3), pedra(0.8, 0.2, 0.88, [s * 1.72, 2.0, 0], [0, 0, 0], PC, PCT, 4), bronze(box(0.7, 0.09, 0.78, 0.02), [s * 1.72, 0.62, 0]), bronze(box(0.7, 0.09, 0.78, 0.02), [s * 1.72, 1.78, 0]));
  // as aduelas do arco, uma sim outra não mais clara, e a chave no alto com a lua de bronze
  for (let i = 0; i < 13; i++) { const a = (i / 12) * PI, k = i % 2; p.push(pedra(0.6 + k * 0.08, 0.47, 0.7 + k * 0.08, [cos(a) * R, cy + sin(a) * R, 0], [0, 0, a + PI / 2], k ? PC : PE, k ? PCT : PET, i)); }
  p.push(pedra(0.7, 0.86, 0.96, [0, cy + R + 0.1, 0.02], [0, 0, 0], PC, PCT, 5), bronze(new THREE.TorusGeometry(0.23, 0.055, 8, 22, 4.6), [0, cy + R + 0.14, 0.52], [0, 0, 0.9]), bronze(ball(0.09), [0, cy + R + 0.14, 0.52]));
  // aro de bronze por dentro
  p.push(bronze(new THREE.TorusGeometry(R - 0.36, 0.06, 8, 44, PI), [0, cy, 0.18]), ...[-1, 1].map((s) => bronze(cyl(0.06, 0.06, 1.75, 8), [s * (R - 0.36), 1.18, 0.18])));
  return p;
}
function praca(): Geo[] {
  const p: Geo[] = [], anel = (a: number, b: number, c: string, y: number) => pc(new THREE.RingGeometry(a, b, 64).rotateX(-PI / 2), c, [0, y, 0.9], { tex: 0, top: c, vary: 0 });
  p.push(anel(0.01, 4.3, "#4e4c58", 0.014), anel(4.1, 4.3, "#4a4854", 0.018), anel(2.7, 2.82, "#a8843c", 0.02));
  // lajes em duas voltas
  for (const [r, n, w] of [[3.45, 26, 1.16], [2.05, 15, 1.1], [0.85, 7, 0.9]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2 + r; p.push(pc(box(w, 0.05, ((PI * 2 * r) / n) * 0.9, 0.02), i % 3 ? "#5c5a66" : "#676570", [cos(a) * r, 0.016, 0.9 + sin(a) * r], { surf: SURF.cantaria, top: i % 3 ? "#7e7c88" : "#8c8a96", r: [0, -a, 0], seed: i })); }
  // os três degraus
  p.push(pedra(5.4, 0.16, 2.5, [0, 0.08, 0.2], [0, 0, 0], PC, PCT, 6), pedra(4.7, 0.16, 1.9, [0, 0.24, 0.05], [0, 0, 0], PE, PET, 7));
  for (const s of [-1, 1]) {
    // braseiro
    p.push(pedra(0.62, 0.5, 0.62, [s * 3.15, 0.25, 1.1], [0, 0, 0], PE, PET, 8), ferro(cyl(0.12, 0.2, 0.7, 8), [s * 3.15, 0.8, 1.1]), ferro(new THREE.CylinderGeometry(0.42, 0.2, 0.3, 12), [s * 3.15, 1.24, 1.1]), bronze(new THREE.TorusGeometry(0.42, 0.04, 6, 20), [s * 3.15, 1.38, 1.1], [PI / 2, 0, 0]));
    // bandeira comprida num mastro
    p.push(ferro(cyl(0.05, 0.06, 3.9, 8), [s * 3.0, 1.95, -0.9]), bronze(new THREE.ConeGeometry(0.1, 0.34, 8), [s * 3.0, 4.05, -0.9]), ferro(cyl(0.035, 0.035, 0.96, 6), [s * 3.0, 3.6, -0.78], [0, 0, PI / 2]), pano(0.84, 2.1, 0.05, AZ, [s * 3.0, 2.5, -0.74], [-0.06, 0, 0], AZT), pano(0.84, 0.14, 0.06, "#c89a3e", [s * 3.0, 3.44, -0.72], [0, 0, 0], "#f0cc6a"), pano(0.5, 0.5, 0.05, AZ, [s * 3.0, 1.46, -0.7], [-0.06, 0, PI / 4], AZT), pc(new THREE.TorusGeometry(0.2, 0.045, 6, 18, PI), "#f0cc6a", [s * 3.0, 2.62, -0.68], { tex: 0 }), ...[-1, 1].map((k) => pc(box(0.09, 0.34, 0.03, 0.01), "#f0cc6a", [s * 3.0 + k * 0.2, 2.45, -0.68], { tex: 0 })));
  }
  return p;
}
// pedras de runa na beira da praça, acesas
const RUNAS: V3[] = [[-3.7, 0, 2.7], [-1.9, 0, 4.4], [1.9, 0, 4.4], [3.7, 0, 2.7]];
const FRAG = `
varying vec2 u; uniform float t;
float n2(vec2 p){ return sin(p.x) * sin(p.y); }
void main(){
  vec2 p = u * 2.0 - 1.0; float r = length(p), a = atan(p.y, p.x);
  // três braços que giram e afundam: quanto mais perto do meio, mais rápido
  float g = a * 3.0 + 7.0 / (r + 0.22) - t * 2.2, b = 0.5 + 0.5 * sin(g + 1.3 * n2(p * 5.0 + t * 0.6));
  float f = 0.5 + 0.5 * sin(a * 5.0 - 5.0 / (r + 0.3) + t * 1.4 + 2.0 * n2(p * 7.0 - t * 0.5));
  vec3 c = mix(vec3(0.02, 0.05, 0.16), vec3(0.06, 0.34, 0.62), b * smoothstep(0.05, 0.75, r));
  c = mix(c, vec3(0.36, 0.86, 1.0), pow(b * f, 2.4) * 0.85);
  c += vec3(0.75, 0.96, 1.0) * smoothstep(0.34, 0.0, r) * (0.75 + 0.2 * sin(t * 2.6)); // a luz lá do fundo
  c += vec3(0.3, 0.85, 1.0) * smoothstep(0.82, 1.0, r) * (0.7 + 0.3 * sin(a * 9.0 + t * 3.0)); // a beirada
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;
export class Portal {
  g = new THREE.Group();
  private mat = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: FRAG });
  private fogo: THREE.Mesh[] = [];
  private runas: THREE.Mesh | null = null;
  constructor(readonly grande: boolean) {
    const pe = new THREE.Group(), pedraMat = animeMaterial({ vertexColors: true }), poe = (g: Geo[], onde: THREE.Object3D) => { const m = new THREE.Mesh(merge(g), pedraMat); (m.castShadow = m.receiveShadow = true), onde.add(m); };
    poe(arco(), pe);
    // o miolo: a forma do vão (reto embaixo, redondo em cima), com o desenho girando no meio dela
    const R = 1.4, cy = 2.05, s = new THREE.Shape(); s.moveTo(-R, 0.3), s.lineTo(R, 0.3), s.lineTo(R, cy), s.absarc(0, cy, R, 0, PI, false), s.lineTo(-R, 0.3);
    const q = new THREE.ShapeGeometry(s, 28), uv = q.attributes.uv, pos = q.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / 3.5, 0.5 + (pos.getY(i) - 1.86) / 3.5);
    const d = new THREE.Mesh(q, this.mat); d.position.z = 0.1; pe.add(d);
    // as costas do vão: ninguém vê através dele
    const tras = new THREE.Mesh(q.clone(), new THREE.MeshBasicMaterial({ color: "#0c1626", side: THREE.BackSide })); tras.position.z = 0.06; pe.add(tras);
    pe.rotation.x = TOMBO; pe.position.y = grande ? 0.3 : 0.05; this.g.add(pe);
    if (!grande) { this.g.scale.setScalar(0.74); return; }
    poe(praca(), this.g), poe(RUNAS.flatMap(([x, , z], i) => [pedra(0.5, 0.9, 0.36, [x, 0.42, z], [-0.12, x > 0 ? -0.4 : 0.4, 0], PE, PET, i + 9)]), this.g);
    const r: Geo[] = []; for (const [x, , z] of RUNAS) { const g0 = [new THREE.TorusGeometry(0.1, 0.022, 5, 14), new THREE.BoxGeometry(0.035, 0.34, 0.02), new THREE.BoxGeometry(0.2, 0.03, 0.02).translate(0, -0.12, 0)]; for (const q2 of g0) r.push(nu(q2.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x + (x > 0 ? -0.075 : 0.075), 0.5, z + 0.18), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, x > 0 ? -0.4 : 0.4, 0)), new THREE.Vector3(1, 1, 1))))); }
    this.g.add((this.runas = new THREE.Mesh(merge(r), new THREE.MeshBasicMaterial({ color: LUZ }))));
    for (const s2 of [-1, 1]) { const m = flameMesh(true); m.position.set(s2 * 3.15, 1.36, 1.1), this.g.add(m), this.fogo.push(m); }
  }
  update(dt: number, t: number, vfx: VFX) {
    this.mat.uniforms.t.value = t;
    this.fogo.forEach((m, i) => m.scale.set(1.15, 1.1 + sin(t * 13 + i * 2) * 0.1, 1.15));
    if (this.runas) (this.runas.material as THREE.MeshBasicMaterial).color.set(LUZ).multiplyScalar(0.7 + 0.3 * sin(t * 1.7));
    const k = this.grande ? 1 : 0.74, o = this.g.position;
    // poeira de luz que é puxada pra dentro, e a que sobe das pedras
    if (Math.random() < dt * 14) { const a = Math.random() * PI, R = 2 + Math.random() * 0.6; vfx.spark({ pos: new THREE.Vector3(o.x + cos(a) * R * k, (1.9 + sin(a) * R * 0.85) * k, o.z + (0.5 - sin(a) * 0.7) * k), vel: new THREE.Vector3(-cos(a) * 1.1, -sin(a) * 0.7, -0.2), color: "#ffffff", color2: "#49c8f0", life: 0.9, size: 3.4 }); }
    if (this.grande && Math.random() < dt * 5) { const [x, , z] = RUNAS[Math.floor(Math.random() * 4)]; vfx.spark({ pos: new THREE.Vector3(o.x + x + (Math.random() - 0.5) * 0.4, 0.8, o.z + z), vel: new THREE.Vector3(0, 0.7, 0), color: "#e8fcff", color2: "#49b8d8", life: 1.2, size: 2.6 }); }
  }
}

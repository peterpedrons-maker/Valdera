import * as THREE from "three";
import { SKILL } from "../sim/data/skills";
import type { TileWorld } from "../sim/tiles";

// Mira livre: enquanto a tecla está apertada (ou depois do toque na barra), mostra no chão até onde a habilidade alcança e onde ela vai cair,
// na cor da habilidade. Vermelho é sempre dos inimigos: a mira nunca usa. Malha simples com cor no vértice: nada de programa novo na placa.
const { sin, cos, PI, max, min } = Math;
const N = 72;
function anel(fatias: [k: number, luz: number][]) {
  const pos: number[] = [], cor: number[] = [], v = (i: number, j: number) => { const a = (i / N) * 2 * PI, [k, l] = fatias[j]; pos.push(sin(a) * k, 0, cos(a) * k), cor.push(1, 1, 1, l); };
  for (let i = 0; i < N; i++) for (let j = 0; j + 1 < fatias.length; j++) v(i, j), v(i, j + 1), v(i + 1, j), v(i + 1, j), v(i, j + 1), v(i + 1, j + 1);
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)).setAttribute("color", new THREE.Float32BufferAttribute(cor, 4));
}
const tinta = () => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
export class MiraFx {
  private g = new THREE.Group();
  private area = new THREE.Mesh(anel([[0, 0.1], [0.5, 0.14], [0.9, 0.3], [0.93, 0.95], [1, 0.95], [1.03, 0]]), tinta());
  private alcance = new THREE.Mesh(anel([[0.982, 0], [0.99, 0.4], [1, 0.4], [1.008, 0]]), tinta());
  // o caminho da corrida: faixa que clareia até a ponta. Em 12 pedaços, pra acompanhar o relevo
  private rota = new THREE.Mesh(new THREE.BufferGeometry(), tinta());
  private em = new THREE.Vector3();
  private novo = true;
  constructor(cena: THREE.Scene) {
    const pos: number[] = [], cor: number[] = [];
    for (let i = 0; i < 12; i++) for (const [a, b] of [[0, -1], [1, -1], [0, 1], [0, 1], [1, -1], [1, 1]]) { const u = (i + a) / 12; pos.push(b * 0.24, 0, u), cor.push(1, 1, 1, 0.08 + 0.45 * u); }
    this.rota.geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)).setAttribute("color", new THREE.Float32BufferAttribute(cor, 4));
    this.g.add(this.area, this.alcance, this.rota), (this.g.visible = false);
    this.g.children.forEach((m) => ((m.frustumCulled = false), (m.renderOrder = 6), (m.position.y = 0.05)));
    cena.add(this.g);
  }
  private t = 0;
  update(dt: number, q: { id: string } | null, at: [number, number] | undefined | null, W: TileWorld, me: THREE.Vector3) {
    const m = q && at && W.mira(q.id, at[0], at[1]);
    this.g.visible = !!m;
    if (!m) return void (this.novo = true);
    this.t += dt;
    const c = m.mob ? "#ffc23a" : m.ok ? SKILL[q!.id].color : "#8a8a90", a = m.ok ? 1 : 0.45;
    for (const o of [this.area, this.alcance, this.rota]) o.material.color.set(c), (o.material.opacity = a);
    // o lugar é o quadrado que a regra diz; o desenho escorrega até ele
    if (this.novo) this.em.set(m.x, 0, m.z), (this.novo = false);
    this.em.x += (m.x - this.em.x) * min(1, dt * 26), (this.em.z += (m.z - this.em.z) * min(1, dt * 26));
    const r = m.r * (1 + 0.025 * sin(this.t * 7));
    this.area.position.set(this.em.x, 0.05, this.em.z), this.area.scale.set(r, 1, r);
    this.alcance.position.set(me.x, 0.05, me.z), this.alcance.scale.set(m.R + 0.5, 1, m.R + 0.5);
    const dx = this.em.x - me.x, dz = this.em.z - me.z, d = Math.hypot(dx, dz);
    this.rota.visible = m.tipo !== "area" && d > 0.8;
    this.rota.position.set(me.x, 0.05, me.z), (this.rota.rotation.y = Math.atan2(dx, dz)), this.rota.scale.set(m.tipo === "corre" ? 1.3 : 0.7, 1, max(0.1, d - m.r));
  }
}

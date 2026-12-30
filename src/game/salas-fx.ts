import * as THREE from "three";
import type { Floor } from "../sim/data/caves";
import { PORTAL_GRUPO } from "../sim/data/pedras";
import { chaveSala, type Masmorra } from "../sim/salas";
import { bronze, ferro, pedra } from "./cripta";
import { box, pc, type Geo } from "./kit";
import { animeMaterial } from "./materials";
import { merge } from "./props";
import type { VFX } from "./vfx";
import { ball, cyl } from "./village";

// MASMORRA DE GRUPO na tela (regra em sim/salas.ts): os portões das salas, que descem pro chão quando a sala fica limpa, e o portal, o mesmo
// em Tresvias (abre a fila) e no fim da masmorra (leva de volta).
const VE = "#4a7a6a", VET = "#8cc4a8", ALT = 2.05, DESCE = 1.6;
function portao(n: number): THREE.BufferGeometry {
  const p: Geo[] = [], v = (g: Geo, q: [number, number, number], r: [number, number, number] = [0, 0, 0]) => ferro(g, q, r, VE, VET);
  for (let i = 0; i <= n * 2; i++) p.push(v(cyl(0.045, 0.045, ALT, 8), [-n / 2 + i * 0.5, ALT / 2, 0]), v(new THREE.ConeGeometry(0.075, 0.2, 6), [-n / 2 + i * 0.5, ALT + 0.08, 0]));
  for (const y of [0.3, 1.02, 1.74]) p.push(v(box(n + 0.1, 0.12, 0.09, 0.02), [0, y, 0]));
  // no meio, a chapa com o sinal do canal: três ondas
  p.push(v(cyl(0.44, 0.44, 0.1, 26), [0, 1.04, 0], [Math.PI / 2, 0, 0]), bronze(new THREE.TorusGeometry(0.44, 0.05, 7, 26), [0, 1.04, 0.05]));
  for (const k of [0, 1, 2]) p.push(pc(new THREE.TorusGeometry(0.12, 0.022, 5, 12, Math.PI), "#c8f4e4", [-0.22 + k * 0.22, 1 + (k % 2) * 0.07, 0.08], { tex: 0, r: [0, 0, k % 2 ? Math.PI : 0] }));
  return merge(p);
}
function moldura(): THREE.BufferGeometry {
  const p: Geo[] = [pedra(2.6, 0.16, 1.5, [0, 0.08, 0], [0, 0, 0], "#7c7a80", "#b8b6bc"), pedra(2.1, 0.14, 1.1, [0, 0.22, 0], [0, 0, 0], "#7c7a80", "#c4c2c8")];
  for (let i = 0; i < 11; i++) { const a = -0.72 + (i / 10) * (Math.PI + 1.44), R = 1.14; p.push(pedra(0.42, 0.36, 0.42, [Math.cos(a) * R, 1.5 + Math.sin(a) * R, 0], [0, 0, a + Math.PI / 2], i % 2 ? "#6e6c74" : "#807e86", "#c0bec6", i)); }
  for (const s of [-1, 1]) p.push(pedra(0.5, 0.62, 0.5, [s * 0.92, 0.56, 0], [0, 0, 0], "#7c7a80", "#b8b6bc"), bronze(ball(0.09), [s * 0.92, 0.94, 0.2]));
  return merge(p);
}
export class SalasFx {
  private g = new THREE.Group();
  private portoes = new Map<string, { m: THREE.Mesh; y: number }>();
  private de = "";
  private arco: THREE.Group | null = null;
  private discos: THREE.Mesh[] = [];
  private t = 0;
  perto: { x: number; z: number } | null = null; // o portal da cidade, quando está à vista
  constructor(private scene: THREE.Scene, private vfx: VFX) { scene.add(this.g); }
  // o que se usa na masmorra já fica montado na tela de carregar: nada compila no meio da luta
  aquece(add: (o: THREE.Object3D) => void) { const o = this.portal(); add(o); }
  private portal(): THREE.Group {
    if (this.arco) return this.arco;
    const g = (this.arco = new THREE.Group()), m = new THREE.Mesh(moldura(), animeMaterial({ vertexColors: true })); m.castShadow = m.receiveShadow = true; g.add(m);
    // o miolo: três discos de luz girando em ritmos diferentes, um por dentro do outro
    for (const [R, c, o, n] of [[1.0, "#1c5a78", 0.85, 40], [0.86, "#49b8d8", 0.5, 7], [0.6, "#c8f6ff", 0.55, 5]] as const) {
      const s = new THREE.Shape(Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2, q = R * (n > 20 ? 1 : 0.93 + 0.07 * Math.sin(a * n)); return new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q); }));
      const d = new THREE.Mesh(new THREE.ShapeGeometry(s, 1), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide }));
      d.position.set(0, 1.5, 0.02 * (this.discos.length + 1)), (d.renderOrder = 3 + this.discos.length), this.discos.push(d), g.add(d);
    }
    return g;
  }
  private monta(f: Floor | null) {
    this.g.clear();
    for (const { m } of this.portoes.values()) m.geometry.dispose();
    this.portoes.clear();
    for (const s of f?.salas ?? []) {
      if (!s.portao) continue;
      const [a, b, c, d] = s.portao, deitado = c - a >= d - b, n = (deitado ? c - a : d - b) + 1, m = new THREE.Mesh(portao(n), animeMaterial({ vertexColors: true }));
      m.position.set(f!.ox + (a + c) / 2, 0, f!.oz + (b + d) / 2), (m.rotation.y = deitado ? 0 : Math.PI / 2), (m.castShadow = m.receiveShadow = true);
      this.g.add(m), this.portoes.set(chaveSala(f!, s), { m, y: 0 });
    }
  }
  update(dt: number, f: Floor | null, masm: Masmorra | null, x: number, z: number, rua: boolean) {
    this.t += dt;
    const de = f?.salas ? f.id + (masm ? "" : "-") : "";
    if (de !== this.de) { (this.de = de), this.monta(f); for (const [k, q] of this.portoes) if (masm?.limpas.includes(k)) q.y = 1; }
    for (const [k, q] of this.portoes) {
      const aberto = !!masm?.limpas.includes(k);
      if (aberto && q.y < 1) { q.y = Math.min(1, q.y + dt / DESCE); if (Math.random() < dt * 40) this.vfx.dustBurst(q.m.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3, 0.05, 0)), 2, 0.8); }
      else if (!aberto) q.y = 0;
      q.m.position.y = -q.y * q.y * (ALT + 0.4), (q.m.visible = q.y < 1);
    }
    // portal: o do fim, se acendeu; na rua, o da cidade
    const longe = (p: { x: number; z: number }) => Math.max(Math.abs(p.x - x), Math.abs(p.z - z));
    this.perto = rua ? PORTAL_GRUPO.find((p) => longe(p) < 34) ?? null : null;
    const onde = this.perto ?? (masm?.saida && f ? { x: masm.saida[0], z: masm.saida[1] - 0.35 } : null);
    if (!onde) { if (this.arco) this.arco.visible = false; return; }
    const g = this.portal();
    if (g.parent !== this.scene) this.scene.add(g);
    (g.visible = true), g.position.set(onde.x, 0, onde.z);
    this.discos.forEach((d, i) => { d.rotation.z = this.t * [0.12, -0.7, 1.25][i]; const k = 1 + Math.sin(this.t * (1.4 + i)) * 0.03; d.scale.set(k, k, 1); });
    if (Math.random() < dt * 12) { const a = Math.random() * 6.283; this.vfx.spark({ pos: new THREE.Vector3(onde.x + Math.cos(a) * 1.05, 1.5 + Math.sin(a) * 1.05, onde.z + 0.15), vel: new THREE.Vector3(-Math.cos(a) * 0.7, -Math.sin(a) * 0.7, 0.2), color: "#ffffff", color2: "#49b8d8", life: 0.7, size: 3 }); }
  }
}

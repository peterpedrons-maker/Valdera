import * as THREE from "three";
import { PEDRAS, type Pedra } from "../sim/data/pedras";
import { DETAIL } from "./detail";
import { boulder, placed } from "./flora";
import { pc, wall } from "./kit";
import { animeMaterial } from "./materials";
import { box, merge } from "./props";
import { estatua } from "./salinas-pecas";
import { SURF } from "./surface";
import type { VFX } from "./vfx";
import { ball, smooth } from "./village";

// PEDRA DE RETORNO: um peregrino de pedra, de capuz, erguendo uma lanterna de luz azul num pedestal de dois degraus. É a mesma em toda cidade, pra se
// reconhecer de longe. Só existe um desenho, que vai pra pedra mais perto. As regras estão em sim/data/pedras.ts e na ação `marca`.
const PD = "#77736e", PDT = "#b4afa6", LUZ = "#8fd0ff", ALTO = 1.02, K = 1.14;
function modelo() {
  const p: THREE.BufferGeometry[] = [wall(1.5, 0.3, 1.5, SURF.pedra, PD, PDT, [0, 0.15, 0], 0.06), wall(1.12, 0.26, 1.12, SURF.pedra, PD, PDT, [0, 0.43, 0], 0.06), wall(0.86, 0.46, 0.86, SURF.pedra, "#807c76", PDT, [0, 0.79, 0], 0.05)];
  const g = merge(estatua(null, 0, 0, 0, 1, 2, "acena").slice(0, -5)), cor = g.attributes.color as THREE.BufferAttribute;
  // a mesma pedra do pedestal, sem o rosado do sal
  for (let i = 0; i < cor.count; i++) { const l = cor.getX(i) * 0.3 + cor.getY(i) * 0.55 + cor.getZ(i) * 0.15; cor.setXYZ(i, l * 0.93, l * 0.94, l * 0.95); }
  p.push(g.scale(K, K, K).translate(0, ALTO, 0));
  // a lanterna na mão erguida
  const [x, y, z] = MAO, f = "#4a4e5a", ft = "#8a92a4";
  p.push(pc(box(0.03, 0.12, 0.03), f, [x, y - 0.03, z], { tex: 0, top: ft }), pc(new THREE.ConeGeometry(0.15, 0.12, 6), f, [x, y - 0.13, z], { tex: 0, top: ft }), pc(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 6), f, [x, y - 0.44, z], { tex: 0, top: ft }));
  for (let i = 0; i < 6; i++) p.push(pc(box(0.018, 0.27, 0.018), f, [x + Math.cos((i / 6) * 6.283) * 0.11, y - 0.31, z + Math.sin((i / 6) * 6.283) * 0.11], { tex: 0, top: ft }));
  // a runa na frente do pedestal: um caminho que volta pra dentro
  for (const [a, r] of [[0, 0.17], [1, 0.12], [2, 0.17], [3, 0.17], [4, 0.12]] as const) p.push(smooth(new THREE.TorusGeometry(r, 0.014, 5, 8, 1.1), LUZ, [0, 0.8, 0.436], 1, "#dff4ff", DETAIL.none, [0, 0, a * 1.26]));
  p.push(smooth(ball(0.035), LUZ, [0, 0.8, 0.44], 1, "#ffffff", DETAIL.none));
  for (let i = 0; i < 6; i++) p.push(placed(boulder(40 + i, 1, "#6a6660", "#a09a90", null, 0.6), [Math.cos(i * 1.05 + 0.4) * 0.92, 0.02, Math.sin(i * 1.05 + 0.4) * 0.92], 0.1 + (i % 3) * 0.05, i));
  return merge(p);
}
const MAO: [number, number, number] = [0.44 * K, 1.9 * K + ALTO, 0.12];
export class PedraRetorno {
  private m: THREE.Mesh | null = null;
  private chama: THREE.Mesh | null = null;
  perto: Pedra | null = null;
  private t = 0;
  constructor(private scene: THREE.Scene, private vfx: VFX) {}
  update(dt: number, x: number, z: number, ve: boolean, lar: string) {
    this.t += dt;
    let d = 34;
    this.perto = null;
    if (ve) for (const p of PEDRAS) { const q = Math.max(Math.abs(p.x - x), Math.abs(p.z - z)); if (q < d) (d = q), (this.perto = p); }
    const p = this.perto;
    if (!p) { if (this.m) this.m.visible = this.chama!.visible = false; return; }
    if (!this.m) {
      (this.m = new THREE.Mesh(modelo(), animeMaterial({ vertexColors: true }))), (this.m.castShadow = this.m.receiveShadow = true);
      this.chama = new THREE.Mesh(new THREE.IcosahedronGeometry(0.085, 2), new THREE.MeshBasicMaterial({ color: "#d8f2ff" }));
      this.scene.add(this.m, this.chama);
    }
    this.m.visible = this.chama!.visible = true;
    this.m.position.set(p.x, 0, p.z);
    const pulsa = 1 + Math.sin(this.t * 2.4) * 0.14;
    this.chama!.position.set(p.x + MAO[0], MAO[1] - 0.31, p.z + MAO[2]), this.chama!.scale.set(pulsa, pulsa * 1.35, pulsa);
    // a marcada solta mais luz, e um anel lento corre no chão em volta
    const minha = p.id === lar;
    if (Math.random() < dt * (minha ? 9 : 4)) this.vfx.spark({ pos: this.chama!.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.14, 0, (Math.random() - 0.5) * 0.14)), vel: new THREE.Vector3(0, 0.45, 0), color: "#ffffff", color2: LUZ, life: 0.8, size: 4, drag: 0.6 });
    if (minha && Math.random() < dt * 8) { const a = Math.random() * 6.283; this.vfx.spark({ pos: new THREE.Vector3(p.x + Math.cos(a) * 1.15, 0.08, p.z + Math.sin(a) * 1.15), vel: new THREE.Vector3(0, 0.5, 0), color: "#e8f8ff", color2: LUZ, life: 1.1, size: 3, drag: 0.4 }); }
  }
}

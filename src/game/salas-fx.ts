import * as THREE from "three";
import type { Floor } from "../sim/data/caves";
import { PORTAL_GRUPO } from "../sim/data/pedras";
import { Portal } from "./portal";
import { chaveSala, type Masmorra } from "../sim/salas";
import { bronze, ferro } from "./cripta";
import { box, pc, type Geo } from "./kit";
import { animeMaterial } from "./materials";
import { merge } from "./props";
import type { VFX } from "./vfx";
import { cyl } from "./village";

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
export class SalasFx {
  private g = new THREE.Group();
  private portoes = new Map<string, { m: THREE.Mesh; y: number }>();
  private de = "";
  private arcos: { rua?: Portal; fim?: Portal } = {};
  private t = 0;
  perto: { x: number; z: number } | null = null; // o portal da cidade, quando está à vista
  constructor(private scene: THREE.Scene, private vfx: VFX) { scene.add(this.g); }
  // o que se usa na masmorra já fica montado na tela de carregar: nada compila no meio da luta
  aquece(add: (o: THREE.Object3D) => void) { add(this.portal(true).g), add(this.portal(false).g); }
  // cada um só se monta quando aparece: o da cidade é bem maior
  private portal(grande: boolean): Portal { const k = grande ? "rua" : "fim"; return (this.arcos[k] ??= new Portal(grande)); }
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
    for (const k of ["rua", "fim"] as const) if (this.arcos[k] && (!onde || (k === "rua") !== !!this.perto)) this.arcos[k]!.g.visible = false;
    if (!onde) return;
    const q = this.portal(!!this.perto);
    if (q.g.parent !== this.scene) this.scene.add(q.g);
    (q.g.visible = true), q.g.position.set(onde.x, 0, onde.z), q.update(dt, this.t, this.vfx);
  }
}

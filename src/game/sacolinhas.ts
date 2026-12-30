import * as THREE from "three";
import { tpl } from "../sim/data/items";
import type { Corpse } from "../sim/tiles";
import type { Grade } from "../sim/types";
import { DETAIL } from "./detail";
import { tube } from "./flora";
import { animeMaterial } from "./materials";
import { merge } from "./props";
import type { VFX } from "./vfx";
import { lathe, smooth } from "./village";

// SACOLINHA: o que o inimigo deixa cair. Pula do corpo, quica e fica no chão esperando. A sua brilha, na cor da melhor peça que tem dentro; a dos outros
// fica apagada, e clicar nela conta de quem é.
const COR: Record<string, string> = { comum: "#ffe9b0", encantado: "#7ad0ff", raro: "#ffd84a", heroico: "#c88aff", lendario: "#ff9a3a" }, ORDEM = ["comum", "encantado", "raro", "heroico", "lendario"];
function modelo(): THREE.BufferGeometry {
  const C = "#473021", T = "#86664a", p: THREE.BufferGeometry[] = [], panca = lathe([[0.001, 0], [0.15, 0.005], [0.235, 0.06], [0.265, 0.15], [0.245, 0.24], [0.17, 0.32], [0.085, 0.365], [0.075, 0.385]], 22);
  // pregas que descem do gargalo, e o peso do que tem dentro puxando pra um lado
  const a = panca.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), g = Math.atan2(z, x), k = 1 + Math.cos(g * 8) * 0.05 * Math.min(1, Math.max(0, (y - 0.1) * 5)) + Math.cos(g * 3 + 1) * 0.035; a.setXYZ(i, x * k + 0.02 * (1 - y), y, z * k); }
  panca.computeVertexNormals(), p.push(smooth(panca, C, [0, 0, 0], 1, T, DETAIL.none));
  // a boca franzida, aberta feito flor
  const boca = lathe([[0.074, 0.385], [0.1, 0.43], [0.155, 0.485], [0.13, 0.48], [0.06, 0.42], [0.001, 0.41]], 22), b = boca.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < b.count; i++) { const x = b.getX(i), y = b.getY(i), z = b.getZ(i), g = Math.atan2(z, x), d = Math.max(0, y - 0.4); b.setXYZ(i, x * (1 + Math.cos(g * 7) * d * 2.4), y + Math.cos(g * 7 + 1.6) * d * 0.25, z * (1 + Math.cos(g * 7) * d * 2.4)); }
  boca.computeVertexNormals(), p.push(smooth(boca, "#5e4430", [0, 0, 0], 1, "#a88a68", DETAIL.none));
  // cordão, laço e as moedas que escaparam
  p.push(smooth(new THREE.TorusGeometry(0.086, 0.021, 8, 20), "#c8a04a", [0, 0.387, 0], 1, "#ffe49a", DETAIL.none, [Math.PI / 2, 0, 0]));
  for (const s of [-1, 1]) p.push(tube([[0, 0.385, 0.09], [s * 0.08, 0.41, 0.15], [s * 0.11, 0.34, 0.19], [s * 0.02, 0.37, 0.1]], [0.014, 0.014, 0.014, 0.014], "#c8a04a", "#ffe49a", 6, 0, DETAIL.none, 1), tube([[0, 0.38, 0.1], [s * 0.05, 0.28, 0.24], [s * 0.075, 0.19, 0.28]], [0.013, 0.013, 0.017], "#c8a04a", "#ffe49a", 6, 0, DETAIL.none, 1));
  for (const [x, z, r] of [[0.3, 0.16, 0.2], [0.24, 0.27, -0.3], [-0.29, 0.2, 0.12]] as const) p.push(smooth(new THREE.CylinderGeometry(0.052, 0.052, 0.018, 14), "#d8a02a", [x, 0.02, z], 1, "#ffe27a", DETAIL.none, [r, 0, r * 0.6]));
  return merge(p);
}
let geo: THREE.BufferGeometry | null = null;
interface Saco { m: THREE.Mesh; at: THREE.Vector3; de: THREE.Vector3; t: number; cor: string; grau: number; meu: boolean }
export class Sacolinhas {
  private l = new Map<number, Saco>();
  private viva = animeMaterial({ vertexColors: true });
  private luz: THREE.Sprite[] = [];
  constructor(private scene: THREE.Scene, private vfx: VFX) {}
  // onde ela está, pra clicar e pra etiqueta
  onde(id: number) { return this.l.get(id)?.at ?? null; }
  // `frente`: pra que lado do corpo a câmera está, senão o corpo tapa a sacolinha
  update(dt: number, corpos: Corpse[], frente: THREE.Vector3, livre: (x: number, z: number) => boolean) {
    const ha = new Set<number>();
    for (const c of corpos) {
      const meu = c.gold > 0 || c.items.length > 0;
      if (!meu && !c.dono) continue;
      ha.add(c.id);
      let s = this.l.get(c.id);
      if (!s) {
        const r = c.mob.sim.tpl.boss ? 1.5 : 0.62, at = new THREE.Vector3(c.x + frente.x * r, 0, c.z + frente.z * r);
        if (!livre(Math.round(at.x), Math.round(at.z))) at.set(c.x, 0, c.z);
        const m = new THREE.Mesh((geo ??= modelo()), this.viva);
        (m.castShadow = m.receiveShadow = true), (m.rotation.y = (c.id * 2.4) % 6.28), m.scale.setScalar(c.mob.sim.tpl.boss ? 1.75 : 1.35);
        this.scene.add(m);
        this.l.set(c.id, (s = { m, at, de: new THREE.Vector3(c.x, 0.5, c.z), t: (c.idade ?? 0) > 2 ? 9 : -0.45, cor: COR.comum, grau: 0, meu }));
      }
      s.meu = meu;
      s.grau = Math.max(0, ...c.items.map((i) => (tpl(i.tpl).slot ? ORDEM.indexOf((i.grade as Grade | undefined) ?? "comum") : 0)));
      s.cor = COR[ORDEM[s.grau]];
      s.t += dt;
      // pula do corpo, quica duas vezes e assenta
      const k = Math.min(1, Math.max(0, s.t / 0.42)), q = s.t - 0.42;
      s.m.visible = s.t > 0;
      s.m.position.lerpVectors(s.de, s.at, k);
      s.m.position.y = k < 1 ? s.de.y * (1 - k) + Math.sin(k * Math.PI) * 0.75 : q < 0.24 ? Math.sin((q / 0.24) * Math.PI) * 0.16 : q < 0.36 ? Math.sin(((q - 0.24) / 0.12) * Math.PI) * 0.045 : 0;
      const amassa = k >= 1 && q < 0.5 ? Math.exp(-q * 9) * Math.cos(q * 26) * 0.2 : 0, base = c.mob.sim.tpl.boss ? 1.75 : 1.35;
      s.m.scale.set(base * (1 + amassa * 0.6), base * (1 - amassa), base * (1 + amassa * 0.6));
      if (!meu || k < 1) continue;
      if (Math.random() < dt * (2.5 + s.grau * 2.5)) this.vfx.spark({ pos: new THREE.Vector3(s.at.x + (Math.random() - 0.5) * 0.5, 0.25 + Math.random() * 0.3, s.at.z + (Math.random() - 0.5) * 0.4), vel: new THREE.Vector3(0, 0.7 + s.grau * 0.3, 0), color: "#ffffff", color2: s.cor, life: 0.9, size: 3.4 + s.grau * 0.4, drag: 0.4 });
    }
    for (const [id, s] of this.l) if (!ha.has(id)) s.m.removeFromParent(), this.l.delete(id);
    this.acende();
  }
  // o halo no chão, por baixo da sacolinha que é sua
  private acende() {
    let i = 0;
    for (const s of this.l.values()) {
      if (!s.meu || s.t < 0.42) continue;
      let h = this.luz[i];
      if (!h) this.luz.push((h = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })))), this.scene.add(h);
      h.visible = true, h.position.set(s.at.x, 0.3, s.at.z), (h.material as THREE.SpriteMaterial).color.set(s.cor);
      h.scale.setScalar((1.25 + s.grau * 0.22) * (1 + Math.sin(s.t * 3.2) * 0.07)), ((h.material as THREE.SpriteMaterial).opacity = 0.34 + s.grau * 0.07), i++;
    }
    for (; i < this.luz.length; i++) this.luz[i].visible = false;
  }
}
let mapa: THREE.CanvasTexture | null = null;
function brilho() {
  if (mapa) return mapa;
  const c = document.createElement("canvas"), x = ((c.width = c.height = 64), c.getContext("2d")!), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "#ffffff"), g.addColorStop(0.35, "#ffffff70"), g.addColorStop(1, "#ffffff00"), (x.fillStyle = g), x.fillRect(0, 0, 64, 64);
  return (mapa = new THREE.CanvasTexture(c));
}

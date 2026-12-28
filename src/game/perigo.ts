import * as THREE from "three";
import type { Pool } from "../sim/data/monsters";
import type { TileWorld } from "../sim/tiles";
import type { VFX } from "./vfx";

// Chão perigoso (fogo, veneno, gelo, sombra) e o que os monstros deixaram no jogador. A regra está em
// src/sim/bicho.ts; aqui é só o desenho.
const LOOK: Record<Pool, { a: string; b: string; op: number; up: number }> = {
  fogo: { a: "#ff8c1a", b: "#ffd04a", op: 0.4, up: 1.7 }, veneno: { a: "#6ab82a", b: "#d0ff6a", op: 0.46, up: 0.7 }, gelo: { a: "#9adcff", b: "#ffffff", op: 0.5, up: 0.3 }, sombra: { a: "#1a0e2a", b: "#8a5ac0", op: 0.68, up: 0.5 },
};
export const ILLS: Record<string, { name: string; text: string; color: string }> = {
  slow: { name: "Lento", text: "Você anda mais devagar.", color: "#8ac8ff" },
  root: { name: "Preso", text: "Não dá pra sair do lugar.", color: "#c8b07a" },
  stun: { name: "Atordoado", text: "Não anda, não bate e não usa habilidades.", color: "#ffe04a" },
  blind: { name: "Cego", text: "Você erra muito mais.", color: "#c8b8a0" },
  weak: { name: "Fraco", text: "Você causa 25% menos dano.", color: "#b08ae0" },
  noheal: { name: "Sem cura", text: "Nem poção nem habilidade cura a sua vida.", color: "#ff9aa0" },
  expose: { name: "Exposto", text: "Você recebe 25% mais dano.", color: "#ff8a4a" },
  confuse: { name: "Confuso", text: "Seus pés vão pra onde querem.", color: "#ff8ae0" },
  veneno: { name: "Veneno", text: "Tira vida a cada segundo.", color: "#9ae04a" },
  sangue: { name: "Sangrando", text: "Tira vida a cada segundo.", color: "#ff5a4a" },
  fogo: { name: "Em chamas", text: "Tira vida a cada segundo.", color: "#ff9a3a" },
  febre: { name: "Febre", text: "Tira vida a cada segundo.", color: "#e0c04a" },
  aperto: { name: "Esmagado", text: "Tira vida a cada segundo.", color: "#d8a070" },
  "ácido": { name: "Ácido", text: "Tira vida a cada segundo.", color: "#c8e04a" },
  roubo: { name: "Roubado!", text: "", color: "#ffd84a" },
  resistiu: { name: "Resistiu", text: "", color: "#ffffff" },
};
export function ills(W: TileWorld) {
  const l: { id: string; left: number; n: number }[] = [];
  if (W.slowT > 0) l.push({ id: "slow", left: W.slowT, n: 1 });
  for (const [id, t] of Object.entries(W.st)) if (t! > 0) l.push({ id, left: t!, n: 1 });
  for (const q of W.bleed) {
    const o = l.find((k) => k.id === q.name);
    if (o) (o.n++, (o.left = Math.max(o.left, q.t)));
    else l.push({ id: q.name, left: q.t, n: 1 });
  }
  return l;
}

// mancha redonda e torta, um pouco maior que o quadrado: as vizinhas se juntam numa poça só, sem canto
const GEO = (() => { const g = new THREE.CircleGeometry(0.68, 18).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 1; i < p.count - 1; i++) { const k = 1 + Math.sin(i * 2.4) * 0.07 + Math.sin(i * 1.1) * 0.06; p.setXYZ(i, p.getX(i) * k, 0, p.getZ(i) * k); } p.setXYZ(p.count - 1, p.getX(1), 0, p.getZ(1)); return g; })();
export class Ground {
  private list = new Map<number, THREE.Mesh>();
  constructor(private scene: THREE.Scene, private vfx: VFX, private world: TileWorld) {}
  update(dt: number, me: THREE.Vector3) {
    const live = new Set<number>();
    for (const p of this.world.pools) {
      const L = LOOK[p.kind];
      live.add(p.id);
      let m = this.list.get(p.id);
      if (!m) {
        m = new THREE.Mesh(GEO, new THREE.MeshBasicMaterial({ color: L.a, transparent: true, opacity: 0, depthWrite: false }));
        m.position.set(p.x, 0.07 + (p.id % 7) * 0.002, p.z);
        m.rotation.y = p.id * 1.7;
        m.scale.set(1 + (p.id % 3) * 0.06, 1, 0.94 + (p.id % 5) * 0.04);
        m.renderOrder = 2;
        this.scene.add(m);
        this.list.set(p.id, m);
      }
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.opacity += (L.op * Math.min(1, p.t * 1.5) * (0.85 + 0.15 * Math.sin(p.id + performance.now() / 160)) - mat.opacity) * Math.min(1, dt * 8);
      if (Math.abs(p.x - me.x) > 15 || Math.random() > dt * 9) continue;
      const at = new THREE.Vector3(p.x + (Math.random() - 0.5) * 0.8, 0.1, p.z + (Math.random() - 0.5) * 0.8);
      this.vfx.spark({ pos: at, vel: new THREE.Vector3((Math.random() - 0.5) * 0.2, L.up * (0.6 + Math.random() * 0.8), 0), color: L.b, color2: L.a, life: p.kind === "fogo" ? 0.55 : 0.9, size: p.kind === "fogo" ? 5 : 3.4, drag: 1 });
    }
    for (const [id, m] of this.list)
      if (!live.has(id)) {
        this.scene.remove(m);
        (m.material as THREE.Material).dispose();
        this.list.delete(id);
      }
    // no corpo do jogador: a cor do que está pegando
    for (const q of ills(this.world)) {
      const c = ILLS[q.id]?.color;
      if (!c || Math.random() > dt * (q.id === "stun" ? 16 : 7)) continue;
      const a = performance.now() / 140, top = q.id === "stun" || q.id === "confuse" || q.id === "blind";
      this.vfx.spark({ pos: top ? new THREE.Vector3(me.x + Math.cos(a) * 0.35, 1.95, me.z + Math.sin(a) * 0.35) : new THREE.Vector3(me.x + (Math.random() - 0.5) * 0.7, q.id === "slow" || q.id === "root" ? 0.1 : 0.9, me.z + (Math.random() - 0.5) * 0.5), vel: new THREE.Vector3(0, top ? 0.15 : 0.7, 0), color: "#ffffff", color2: c, life: 0.55, size: 3.2, drag: 1 });
    }
  }
}

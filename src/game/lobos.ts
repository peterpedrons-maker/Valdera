import * as THREE from "three";
import { spawnMonster } from "../sim/monsterAI";
import { Rng } from "../sim/rng";
import { terrainH } from "../sim/terrain";
import { CreatureView } from "./creature";

// OS LOBOS DO ARQUEIRO: o companheiro, que anda do lado de quem o chamou, e os dois da matilha. São corpos de verdade, só de desenho: quem morde é a regra
// (TileWorld.lobos), que avisa com um pulso. Servem pro seu e pro dos outros (shots.ts e palco-outro.ts).
const { sin, cos, hypot, atan2, min, exp } = Math;
interface Bicho { v: CreatureView; m: ReturnType<typeof spawnMonster>; x: number; z: number; t: number; alvo: (() => THREE.Vector3) | null; raio: number; ang: number; some: number }
// até onde vai o corpo do alvo
export const corpoDe = (m: { sim: { tpl: { radius?: number; scale?: number } } }) => (m.sim.tpl.radius ?? 0.4) * (m.sim.tpl.scale ?? 1);
export class Lobos {
  private l: (Bicho | null)[] = [null, null, null];
  private tempo = 0;
  constructor(private scene: THREE.Object3D, private me: THREE.Vector3) {}
  private cria(i: number): Bicho {
    const a = 2.4 + i * 1.7, x = this.me.x + sin(a) * 1.5, z = this.me.z + cos(a) * 1.5, m = spawnMonster(i ? "lobo-negro" : "lobo-branco", 20, x, z, 0, new THREE.Vector3(x, 0, z) as never, new THREE.Vector3(x, 0, z) as never, new Rng(7 + i));
    m.facing = 0; const v = new CreatureView(m, this.scene); v.group.userData.companheiro = true;
    return { v, m, x, z, t: 9, alvo: null, raio: 0.4, ang: a, some: 0 };
  }
  // vai pra cima do alvo e morde. `todos`: a matilha inteira
  morde(alvo: () => THREE.Vector3, todos: boolean, raio = 0.4) { this.l.forEach((b, i) => { if (b && (todos || !i)) (b.alvo = alvo), (b.raio = raio), (b.t = -i * 0.09); }); }
  update(dt: number, facing: number, companheiro: boolean, matilha: boolean) {
    this.tempo += dt;
    for (let i = 0; i < 3; i++) {
      const quer = i ? matilha : companheiro || matilha; let b = this.l[i];
      if (quer && !b) b = this.l[i] = this.cria(i);
      if (!b) continue;
      if (!quer) { b.v.dispose(), (this.l[i] = null); continue; }
      b.t += dt;
      if (b.alvo && b.t > 2.6) b.alvo = null;
      const A = b.alvo?.(), lado = facing + Math.PI + [0.7, -0.8, 0][i], fx = this.me.x, fz = this.me.z;
      // no alvo: um de cada lado dele, e do lado de fora do corpo (chefe é largo: a um passo do centro o lobo sumia dentro dele). Sem alvo: atrás, do lado de quem o chamou
      const g = A ? atan2(fx - A.x, fz - A.z) + [1.25, -1.25, 2.7][i] : lado, r = A ? 0.75 + b.raio * 1.25 : 1.55, tx = (A ? A.x : fx) + sin(g) * r, tz = (A ? A.z : fz) + cos(g) * r;
      const dx = tx - b.x, dz = tz - b.z, d = hypot(dx, dz), v = d > 18 ? 1e9 : A ? 11 : min(8, 1.5 + d * 2.6), passo = min(d, d < (A ? 0.06 : 0.5) ? 0 : v * dt);
      if (d > 1e-4) (b.x += (dx / d) * passo), (b.z += (dz / d) * passo);
      const anda = passo > dt * 0.6, olha = A && !anda ? atan2(A.x - b.x, A.z - b.z) : anda ? atan2(dx, dz) : facing, m = b.m, era = m.state;
      m.facing += atan2(sin(olha - m.facing), cos(olha - m.facing)) * (1 - exp(-12 * dt));
      const st = b.t < 0 || !A || b.t > 0.62 ? (anda ? "chase" : "idle") : b.t < 0.2 ? "windup" : "strike";
      if (st !== era) (m.state = st as typeof m.state), (m.t = 0); else m.t += dt;
      // o bote da mordida: um empurrão pra frente na hora em que a regra conta o golpe
      const k = A && b.t > 0.14 && b.t < 0.5 ? sin(((b.t - 0.14) / 0.36) * Math.PI) * 0.42 : 0, px = b.x + sin(m.facing) * k, pz = b.z + cos(m.facing) * k;
      m.pos.x = px, m.pos.z = pz, b.v.update(dt), (b.v.group.position.y += (px < 1000 ? terrainH(px, pz) : 0) + k * 0.5);
    }
  }
  reset() { this.l.forEach((b) => b?.v.dispose()), (this.l = [null, null, null]); }
}

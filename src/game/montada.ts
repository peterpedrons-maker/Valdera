import * as THREE from "three";
import type { MonsterSim } from "../sim/monsterAI";
import type { MonsterTpl } from "../sim/data/monsters";
import { TEMPO_MONTAR } from "../sim/data/montarias";
import { CreatureView } from "./creature";
import type { Hero } from "./hero";

// MONTARIA (desenho). As regras estão em sim/tiles.ts; aqui é a cena: quem chama vê o cavalo chegar a galope de onde tem espaço, sobe num
// pulo, e na descida ele vai embora sozinho, também a galope, até sumir numa poeira. Um corpo só na memória: o da montaria escolhida.
const { sin, cos, PI, min, max } = Math, PULO = 0.34, VAI = 1.35, LONGE = 7.5;
const liso = (x: number) => { x = max(0, min(1, x)); return x * x * (3 - 2 * x); };
type Fase = "vem" | "leva" | "vai";
export class Cavalgada {
  private v: CreatureView | null = null;
  private id = "";
  private sim: MonsterSim | null = null;
  private f: Fase | null = null;
  private t = 0;
  private de = new THREE.Vector3(); // de onde ele vem, ou onde ficou parado quando alguém desceu
  private rumo = 0;
  private solto = 9; // desde que o cavaleiro desceu: ele ainda está no ar
  private alto = 0;
  private sela = new THREE.Vector3();
  private baixo = new THREE.Vector3();
  constructor(private onde: THREE.Object3D, private livre: (x: number, z: number) => boolean) {}
  get altura() {
    return this.f === "leva" ? this.alto * liso(this.t / PULO) : 0;
  }
  // o lado com mais chão livre: é por ele que o cavalo chega e vai embora. Empatou, prefere vir de trás
  private lado(p: THREE.Vector3, frente: number, fuga: boolean) {
    let melhor = -1, a = frente;
    for (let i = 0; i < 8; i++) {
      const w = frente + (i * PI) / 4;
      let d = 0;
      while (d < LONGE && this.livre(Math.round(p.x + sin(w) * (d + 1)), Math.round(p.z + cos(w) * (d + 1)))) d++;
      const nota = d + (fuga ? 1 : -1) * cos(w - frente) * 0.8;
      if (nota > melhor) (melhor = nota), (a = w);
    }
    return a;
  }
  chama(id: string, p: THREE.Vector3, frente: number) {
    if (id !== this.id) this.larga();
    if (!this.v) {
      this.id = id;
      this.sim = { tpl: { id, body: id, levels: [1, 1], scale: 1, speed: 6.6 } as unknown as MonsterTpl, level: 1, facing: 0, pos: new THREE.Vector3(), state: "wander", t: 0, deadT: 0 } as unknown as MonsterSim;
      this.v = new CreatureView(this.sim, this.onde);
      this.v.veloz = 11;
    }
    this.rumo = this.lado(p, frente, false);
    this.f = "vem", this.t = 0;
    this.de.set(p.x + sin(this.rumo) * LONGE, 0, p.z + cos(this.rumo) * LONGE);
  }
  sobe(p: THREE.Vector3) {
    if (this.f !== "vem") return;
    this.f = "leva", this.t = 0;
    this.de.copy(p);
  }
  desce(p: THREE.Vector3, frente: number) {
    if (!this.f || this.f === "vai") return;
    if (this.f === "leva") this.solto = 0;
    this.de.copy(this.sim!.pos as THREE.Vector3);
    this.rumo = this.lado(this.de, frente, true);
    this.f = "vai", this.t = 0;
    void p;
  }
  // devolve o lugar onde sumiu, pra levantar a poeira
  update(dt: number, p: THREE.Vector3, frente: number, hero: Hero): THREE.Vector3 | null {
    const s = this.sim, v = this.v;
    let fim: THREE.Vector3 | null = null;
    this.t += dt, this.solto += dt;
    if (!this.f || !s || !v) return null;
    const lx = sin(this.rumo), lz = cos(this.rumo);
    if (this.f === "vem") {
      // freia já do lado de quem chamou
      const k = min(1, this.t / (TEMPO_MONTAR * 0.92)), r = 0.95 + (LONGE - 0.95) * (1 - k) ** 1.35;
      s.pos.x = p.x + lx * r, s.pos.z = p.z + lz * r;
      s.facing = k < 0.8 ? this.rumo + PI : frente;
    } else if (this.f === "leva") {
      const k = liso(this.t / PULO);
      s.pos.x = p.x + lx * 0.95 * (1 - k), s.pos.z = p.z + lz * 0.95 * (1 - k);
      s.facing = frente;
    } else {
      const u = this.t / VAI, d = LONGE * (0.35 * u * u + 0.65 * u ** 1.5);
      s.pos.x = this.de.x + lx * d, s.pos.z = this.de.z + lz * d;
      s.facing = this.rumo;
      if (this.t >= VAI) (fim = new THREE.Vector3(s.pos.x, 0, s.pos.z)), (this.f = null);
    }
    v.update(dt);
    v.group.position.y = p.y;
    if (!this.f) return (v.group.visible = false), fim;
    if (this.f === "leva") {
      const h = hero.rig.group, w = liso(this.t / PULO), g = v.group;
      g.updateMatrixWorld(true);
      v.sela(this.sela);
      this.baixo.set(0, -0.74, 0).applyQuaternion(g.quaternion).add(this.sela);
      this.alto = this.baixo.y - p.y;
      h.position.lerp(this.baixo, w);
      h.position.y += sin(PI * w) * 0.55;
      h.quaternion.slerp(g.quaternion, w);
    }
    return null;
  }
  // quem desceu ainda cai de cima da sela: sem isso ele aparecia no chão de um quadro pro outro
  queda(hero: Hero) {
    if (this.solto >= PULO) return;
    const k = this.solto / PULO;
    hero.rig.group.position.y += this.alto * (1 - k * k) + sin(PI * k) * 0.18;
  }
  larga() {
    if (this.v) this.v.dispose();
    this.v = this.sim = null, this.f = null, this.id = "";
  }
}

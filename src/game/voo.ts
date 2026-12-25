import * as THREE from "three";
import type { MonsterSim } from "../sim/monsterAI";
import type { MonsterTpl } from "../sim/data/monsters";
import type { Mapa } from "../sim/data/passagens";
import { type Poleiro, poleiroDe } from "../sim/data/voo";
import { MONTA } from "./bichos/aves";
import { CreatureView } from "./creature";
import type { Hero } from "./hero";
import { turnTo } from "./stance";
import { sfx } from "./audio";

// VOO DE GRIFO (desenho). Um grifo só, no poleiro mais perto: descansa de asa fechada, e quando leva alguém faz a cena inteira:
// o viajante pula na sela, o grifo agacha, sobe em curva e some; do outro lado chega do alto, freia de asa aberta e pousa.
// O caminho é calculado uma vez (saindo do poleiro); a chegada é o mesmo tipo de caminho, de trás pra frente.
const MONTA_T = 0.62, SOBE = 3.3, DESCE = 3.1, APEIA = 0.62, PISO = 0.47;
const { sin, cos, PI, min, max } = Math;
const liso = (x: number) => { x = max(0, min(1, x)); return x * x * (3 - 2 * x); };
interface P { x: number; y: number; z: number; a: number; tomba: number; bico: number }
// `a0` é pra onde ele sai virado; a curva abre pro leste e vai pro norte, que é pra onde o mundo cresce
function caminho(a0: number, giro: number, dur: number, alto: number): P[] {
  const l: P[] = [], h = 1 / 60;
  let x = 0, z = 0;
  for (let t = 0; t <= dur + h; t += h) {
    const k = t / dur, v = 10.5 * liso((k - 0.16) / 0.6), a = a0 + giro * liso((k - 0.24) / 0.76), y = alto * liso((k - 0.05) / 0.85);
    x += sin(a) * v * h, z += cos(a) * v * h;
    l.push({ x, y, z, a, tomba: -Math.sign(giro) * 0.42 * sin(PI * liso((k - 0.24) / 0.76)), bico: -0.5 * sin(PI * liso(k / 0.7)) });
  }
  return l;
}
const IDA = caminho(0.75, 1.75, SOBE, 9.5), VOLTA_ = caminho(0.5 + PI, -1.15, DESCE, 9);
const em = (l: P[], t: number): P => l[max(0, min(l.length - 1, Math.round(t * 60)))];

type Fase = "monta" | "sobe" | "espera" | "desce" | "apeia";
export class Voo {
  private v: CreatureView | null = null;
  private sim: MonsterSim;
  private p: Poleiro | undefined;
  private f: Fase | null = null;
  private t = 0;
  private bat = 0; // força das asas agora
  private face = 0.5;
  private de = new THREE.Vector3();
  private assento = new THREE.Vector3();
  private q = new THREE.Quaternion();
  private pio = 9;
  olho = new THREE.Vector3(); // pra onde a câmera olha durante o voo
  destino: Mapa = "vale";

  constructor(private onde: THREE.Object3D) {
    const tpl = { id: "grifo-montaria", body: "grifo-montaria", levels: [1, 1], scale: 1, speed: 4 } as unknown as MonsterTpl;
    this.sim = { tpl, level: 1, facing: 0.5, pos: new THREE.Vector3(), state: "idle", t: 0, deadT: 0 } as unknown as MonsterSim;
  }
  get ativo() {
    return this.f !== null;
  }
  // 0 … 1: quanto a tela já escureceu na subida
  get escuro() {
    return this.f === "sobe" ? liso((this.t - SOBE + 0.45) / 0.45) : this.f === "espera" ? 1 : 0;
  }
  parte(de: THREE.Vector3, mapa: Mapa, destino: Mapa) {
    this.p = poleiroDe(mapa);
    this.destino = destino;
    this.de.copy(de);
    this.olho.copy(de);
    this.f = "monta", this.t = 0;
    sfx.monta(this.p);
  }
  // o mapa de destino já está de pé: vem do alto
  chega(em: THREE.Vector3) {
    this.p = poleiroDe(this.destino);
    this.de.copy(em);
    this.olho.copy(em);
    this.f = "desce", this.t = 0;
    sfx.asas(null);
  }
  pula() {
    if (this.f === "monta" || this.f === "sobe") (this.f = "sobe"), (this.t = max(this.t, SOBE - 0.25));
    else if (this.f === "desce") this.t = DESCE;
  }

  // devolve "longe" no instante em que o grifo sumiu no céu e "chao" quando o viajante pisou
  update(dt: number, perto: THREE.Vector3, mapa: Mapa | null, hero: Hero, visto: (x: number, z: number) => boolean): "longe" | "chao" | null {
    if (!this.f) this.p = mapa ? poleiroDe(mapa) : undefined;
    const p = this.p, d = p ? Math.hypot(p.x - perto.x, p.z - perto.z) : 1e9;
    if (!p || (!this.f && d > 34)) {
      if (this.v) this.v.group.visible = false;
      return null;
    }
    this.v ??= new CreatureView(this.sim, this.onde);
    const g = this.v.group;
    if (!this.f && !visto(p.x, p.z)) return void (g.visible = false), null;
    let fim: "longe" | "chao" | null = null;
    this.t += dt;
    let c: P = { x: 0, y: 0, z: 0, a: 0.5, tomba: 0, bico: 0 }, bate = 0, hz = 0;
    if (this.f === "monta" && this.t >= MONTA_T) (this.f = "sobe"), (this.t = 0), sfx.asas(null);
    if (this.f === "monta") c.a = 0.5 + 0.25 * liso(this.t / MONTA_T);
    if (this.f === "sobe") {
      c = em(IDA, this.t);
      const k = this.t / SOBE;
      // agacha antes de saltar
      c = { ...c, y: c.y - 0.3 * sin(PI * liso(this.t / 0.42)) };
      (bate = liso(this.t / 0.3)), (hz = 2.6 - 0.9 * k);
      if (this.t >= SOBE) (this.f = "espera"), (fim = "longe");
    } else if (this.f === "desce") {
      const r = max(0, DESCE - this.t), q = em(VOLTA_, r), k = this.t / DESCE;
      // chegando de costas pro caminho de saída: o mesmo lugar, virado ao contrário; levanta o bico pra frear
      c = { ...q, a: q.a + PI, tomba: -q.tomba, bico: -0.55 * sin(PI * liso((k - 0.45) / 0.55)) + 0.16 * (1 - k) };
      (bate = min(1, r / 0.35)), (hz = k < 0.45 ? 0.9 : 2.7);
      if (this.t >= DESCE) (this.f = "apeia"), (this.t = 0), sfx.pousa(p);
    } else if (this.f === "apeia" && this.t >= APEIA) (this.f = null), (fim = "chao");
    if (this.f === "espera") return (g.visible = false), fim;

    // asas
    this.bat += (bate - this.bat) * min(1, dt * 9);
    const antes = MONTA.fase;
    MONTA.fase += dt * hz * PI * 2;
    MONTA.asa = this.bat;
    MONTA.bate = this.f === "desce" && hz < 1 ? 0.28 : 0.72;
    if (hz && Math.floor(antes / (PI * 2) - 0.25) !== Math.floor(MONTA.fase / (PI * 2) - 0.25)) sfx.asa(max(0.35, 1 - this.escuro));

    // corpo
    const s = this.sim;
    if (this.f) this.face = c.a;
    else {
      // descansando: olha pra quem chega perto, e às vezes pia
      const quer = d < 6 ? Math.atan2(perto.x - p.x, perto.z - p.z) : 0.5;
      this.face += turnTo(this.face, max(-1.5, min(1.5, quer)), dt * 1.6);
      if ((this.pio -= dt) < 0) (this.pio = 22 + Math.random() * 26), d < 15 && sfx.grifo(p, 0.55);
    }
    s.facing = this.face;
    s.pos.x = p.x + c.x, s.pos.z = p.z + c.z;
    this.v.update(dt);
    g.position.y = PISO + c.y;
    if (this.f) {
      const solto = min(1, c.y / 1.5), r = g.rotation.x * (1 - 0.6 * solto);
      g.quaternion.setFromEuler(new THREE.Euler(r, 0, 0)).multiply(this.q.setFromEuler(new THREE.Euler(c.bico, this.face, c.tomba, "YXZ")));
    }
    // câmera: acompanha de longe, sobe só metade
    if (this.f === "sobe") this.olho.set(this.de.x + (s.pos.x - this.de.x) * 0.8, c.y * 0.42, this.de.z + (s.pos.z - this.de.z) * 0.8);
    else if (this.f === "desce") this.olho.set(this.de.x + c.x * 0.5, c.y * 0.42, this.de.z + c.z * 0.5);
    else if (this.f) this.olho.copy(this.de);

    // viajante: na sela, ou no pulo entre o chão e ela
    if (this.f) {
      g.updateMatrixWorld(true);
      this.v.sela(this.assento);
      const h = hero.rig.group, w = this.f === "monta" ? liso(this.t / MONTA_T) : this.f === "apeia" ? 1 - liso(this.t / APEIA) : 1;
      const baixo = new THREE.Vector3(0, -0.74, 0).applyQuaternion(g.quaternion).add(this.assento);
      const chao = h.quaternion.clone(), pe = this.f === "monta" || this.f === "apeia" ? this.de : baixo;
      h.position.lerpVectors(pe, baixo, w);
      h.position.y += sin(PI * w) * 0.9;
      h.quaternion.copy(chao.slerp(g.quaternion, w));
    }
    return fim;
  }
}

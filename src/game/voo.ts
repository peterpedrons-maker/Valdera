import * as THREE from "three";
import type { MonsterSim } from "../sim/monsterAI";
import type { MonsterTpl } from "../sim/data/monsters";
import type { Mapa } from "../sim/data/passagens";
import { type Poleiro, poleiroDe } from "../sim/data/voo";
import { MONTA } from "./bichos/aves";
import { CreatureView } from "./creature";
import type { Hero } from "./hero";
import { PINCEL } from "./mapa";
import { turnTo } from "./stance";
import { terrainH } from "../sim/terrain";
import { sfx } from "./audio";

// VOO DE GRIFO (desenho). Um grifo só, no poleiro mais perto: descansa de asa fechada, e quando leva alguém faz a cena inteira:
// o viajante pula na sela, o grifo agacha, sobe em curva e sobrevoa o mapa de verdade até entrar numa nuvem (nuvem.ts). A nuvem fechada é a
// troca de mapa: ela só abre quando o outro lado está pronto (e é aí que, no online, cabe a troca de servidor). Do outro lado ele sai
// da nuvem já voando, freia de asa aberta e pousa. Não tem como pular: são 6 segundos até a nuvem.
// O caminho sai do poleiro e procura um lugar que valha a pena ver de cima (`sai` e `vem`, em sim/data/voo.ts); a chegada é o mesmo
// tipo de caminho, de trás pra frente.
const MONTA_T = 0.62, SOBE = 6.9, DESCE = 4.6, APEIA = 0.62, PISO = 0.47, FECHA = 1.15, ABRE = 1.25, MINIMO = 0.35, PACIENCIA = 2;
const { sin, cos, PI, min, max } = Math;
const liso = (x: number) => { x = max(0, min(1, x)); return x * x * (3 - 2 * x); };
interface P { x: number; y: number; z: number; a: number; tomba: number; bico: number }
// `a0` é pra onde ele sai virado; `mira` é o lugar que ele procura, contado a partir do poleiro
function caminho(a0: number, mira: [number, number], dur: number, alto: number): P[] {
  const l: P[] = [], h = 1 / 60;
  let x = 0, z = 0, a = a0, w = 0;
  for (let t = 0; t <= dur + h; t += h) {
    const v = 10.5 * liso((t / 3.3 - 0.16) / 0.6) + 3.5 * liso((t - 2.2) / 1.8), y = alto * liso((t / 3.6 - 0.05) / 0.85);
    // procura a mira sem rodar feito pião, e perto dela segue reto
    const dx = mira[0] - x, dz = mira[1] - z, q = Math.atan2(dx, dz) - a, falta = Math.atan2(sin(q), cos(q));
    w += ((Math.hypot(dx, dz) < 16 ? 0 : max(-1.05, min(1.05, falta * 1.5)) * liso((t - 0.8) / 0.7)) - w) * h * 3.4;
    a += w * h, x += sin(a) * v * h, z += cos(a) * v * h;
    l.push({ x, y, z, a, tomba: -w * 0.44, bico: -0.5 * sin(PI * liso(t / 2.4)) });
  }
  return l;
}
// entre um ponto e outro do caminho a posição é contínua: arredondar pro ponto mais perto dava tranco, porque o quadro nunca cai certo nele
const em = (l: P[], t: number): P => {
  const u = max(0, min(l.length - 1.001, t * 60)), i = Math.floor(u), k = u - i, a = l[i], b = l[i + 1], m = (p: keyof P) => a[p] + (b[p] - a[p]) * k;
  return { x: m("x"), y: m("y"), z: m("z"), a: m("a"), tomba: m("tomba"), bico: m("bico") };
};

type Fase = "monta" | "sobe" | "espera" | "outro" | "desce" | "apeia";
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
  private rota: P[] = [];
  private base = 0; // o chão visto de cima, sem os degraus: barranco não dá solavanco em quem voa
  chao = 0;
  olho = new THREE.Vector3(); // pra onde a câmera olha durante o voo
  destino: Mapa = "vale";

  constructor(private onde: THREE.Object3D) {
    const tpl = { id: "grifo-montaria", body: "grifo-montaria", levels: [1, 1], scale: 1, speed: 4 } as unknown as MonsterTpl;
    this.sim = { tpl, level: 1, facing: 0.5, pos: new THREE.Vector3(), state: "idle", t: 0, deadT: 0 } as unknown as MonsterSim;
  }
  get ativo() {
    return this.f !== null;
  }
  // 0 … 1: quanto a nuvem já tomou a tela
  get nuvem() {
    return this.f === "sobe" ? liso((this.t - SOBE + FECHA) / FECHA) : this.f === "espera" || this.f === "outro" ? 1 : this.f === "desce" ? 1 - liso((this.t - 0.1) / ABRE) : 0;
  }
  // 0 … 1: quanto a vista abre lá do alto
  get aberta() {
    return this.f === "sobe" ? liso((this.t - 0.9) / 2.2) : this.f === "espera" || this.f === "outro" ? 1 : this.f === "desce" ? 1 - liso((this.t - 1.9) / 2.4) : 0;
  }
  // os lugares por onde a viagem passa, pro chão já estar pintado; `mapa` = antes mesmo de montar, com o viajante ainda conversando
  rumo(mapa?: Mapa): [number, number][] {
    const p = mapa ? poleiroDe(mapa) : this.p;
    if (!p || (!mapa && !this.f)) return [];
    const l = mapa ? caminho(0.75, [p.sai[0] - p.x, p.sai[1] - p.z], SOBE, 11) : this.rota;
    return [3, 4.2, 5.4, 6.6].map((t): [number, number] => { const c = em(l, t); return [p.x + c.x, p.z + c.z]; });
  }
  // onde está quem voa (altura contada do chão)
  get onde3() {
    return this.assento;
  }
  parte(de: THREE.Vector3, mapa: Mapa, destino: Mapa) {
    this.p = poleiroDe(mapa);
    this.destino = destino;
    this.de.copy(de);
    this.olho.copy(de);
    this.f = "monta", this.t = 0;
    const p = this.p!;
    this.rota = caminho(0.75, [p.sai[0] - p.x, p.sai[1] - p.z], SOBE, 11);
    this.base = this.chao = terrainH(p.x, p.z);
    sfx.monta(this.p);
  }
  // o mapa de destino já está de pé: vem do alto
  chega(pe: THREE.Vector3) {
    this.p = poleiroDe(this.destino);
    this.de.copy(pe);
    this.f = "outro", this.t = 0; // já do outro lado, ainda dentro da nuvem
    const p = this.p!;
    this.rota = caminho(0.5 + PI, [p.vem[0] - p.x, p.vem[1] - p.z], DESCE, 11);
    const c = em(this.rota, DESCE);
    this.base = this.chao = terrainH(p.x + c.x, p.z + c.z);
    this.olho.set(p.x + c.x, c.y * 0.42, p.z + c.z);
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
      c = em(this.rota, this.t);
      // agacha antes de saltar; ganha altura batendo forte e depois plana, com uma batida de vez em quando
      c = { ...c, y: c.y - 0.3 * sin(PI * liso(this.t / 0.42)) };
      (bate = liso(this.t / 0.3) * (1 - 0.35 * liso((this.t - 3) / 0.8))), (hz = this.t < 3.2 ? 2.6 - 0.35 * this.t : 0.95);
      if (this.t >= SOBE) (this.f = "espera"), (this.t = 0), sfx.asas(null);
    } else if (this.f === "espera") {
      if (this.t - dt < MINIMO && this.t >= MINIMO) fim = "longe";
    } else if (this.f === "outro") {
      // a nuvem só abre com o chão pronto embaixo
      if (this.t > 0.2 && (!PINCEL.falta || this.t > PACIENCIA)) (this.f = "desce"), (this.t = 0), sfx.asas(null), sfx.grifo(undefined, 0.5);
    }
    if (this.f === "desce") {
      const r = max(0, DESCE - this.t), q = em(this.rota, r), k = 1 - r / 3.1; // k: 0 quando começa a frear
      // chegando de costas pro caminho de saída: o mesmo lugar, virado ao contrário; levanta o bico pra frear
      c = { ...q, a: q.a + PI, tomba: -q.tomba, bico: k < 0 ? 0 : -0.55 * sin(PI * liso((k - 0.45) / 0.55)) + 0.16 * (1 - k) * liso(k * 4) };
      (bate = min(1, r / 0.35)), (hz = k < 0.45 ? 0.95 : 2.7);
      if (this.t >= DESCE) (this.f = "apeia"), (this.t = 0), sfx.pousa(p);
    } else if (this.f === "apeia" && this.t >= APEIA) (this.f = null), (fim = "chao");
    if (this.f === "espera" || this.f === "outro") return (g.visible = false), fim;

    // asas
    this.bat += (bate - this.bat) * min(1, dt * 9);
    const antes = MONTA.fase;
    MONTA.fase += dt * hz * PI * 2;
    MONTA.asa = this.bat;
    MONTA.bate = this.f && hz < 1 ? 0.3 : 0.72;
    if (hz && Math.floor(antes / (PI * 2) - 0.25) !== Math.floor(MONTA.fase / (PI * 2) - 0.25)) sfx.asa(max(0.35, 1 - this.nuvem));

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
    if (this.f) {
      const h = terrainH(s.pos.x, s.pos.z), perto = liso(1 - c.y / 5);
      this.base += (h - this.base) * min(1, dt * 1.4);
      this.chao = this.base + (h - this.base) * perto;
      c = { ...c, y: c.y + (this.chao - h) };
    }
    g.position.y = PISO + c.y;
    if (this.f) {
      const solto = min(1, c.y / 1.5), r = g.rotation.x * (1 - 0.6 * solto);
      g.quaternion.setFromEuler(new THREE.Euler(r, 0, 0)).multiply(this.q.setFromEuler(new THREE.Euler(c.bico, this.face, c.tomba, "YXZ")));
    }
    // câmera: acompanha de longe, sobe só metade
    const alt = c.y - (this.f ? this.chao - terrainH(s.pos.x, s.pos.z) : 0), lead = this.aberta * 3.2;
    if (this.f === "sobe") {
      const k = 0.8 + 0.2 * liso((this.t - 1.2) / 1.6);
      this.olho.set(this.de.x + (s.pos.x - this.de.x) * k + sin(c.a) * lead, alt * 0.42, this.de.z + (s.pos.z - this.de.z) * k + cos(c.a) * lead);
    } else if (this.f === "desce") {
      const k = 0.5 + 0.5 * liso((DESCE - this.t - 0.9) / 2);
      this.olho.set(this.de.x + (s.pos.x - this.de.x) * k + sin(c.a) * lead, alt * 0.42, this.de.z + (s.pos.z - this.de.z) * k + cos(c.a) * lead);
    }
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

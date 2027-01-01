import * as THREE from "three";
import type { MonsterSim } from "../sim/monsterAI";
import { animeMaterial } from "./materials";
import { ENFEITES } from "./bichos/enfeites";
import { marcaDe, temMarca } from "./bichos/marcas";
import { E, type Act, type Def, type V3 } from "./bichos/base";
import { defDe, temBicho } from "./bichos/esculpe";
import { CorpoHeroi, preparaCorpo, temFigurino } from "./corpo-heroi";
import { VAZIA } from "./bichos/pele";
import { apressa, esculpirBicho } from "./escultor";
import { turnTo } from "./stance";
import { SwordTrail } from "./vfx";

// Bichos que não são quadrúpedes (morcego, aranha, esqueletos): uma lista de ossos, cada um com as
// suas formas, esculpida numa pele só — e a animação de cada espécie numa função curta.
// Quadrúpedes (lobo, javali, urso, ratazana) ficam em monster.ts.

const { max, PI } = Math;
export const isCreature = temBicho;
interface Built {
  def: Def;
  skin: THREE.BufferGeometry | null; // null: ainda esculpindo, ou veste o corpo do personagem (corpo-heroi.ts)
  corpo: boolean;
  espera: ((g: THREE.BufferGeometry) => void)[];
  sheets: { bone: number; geo: THREE.BufferGeometry }[];
}
const cache = new Map<string, Built>();
function build(body: string, id = body): Built {
  if (!(id in ENFEITES)) id = body;
  let g = cache.get(id);
  if (g) return g;
  const def = defDe(body);
  if (temFigurino(id)) {
    preparaCorpo(id, def);
    cache.set(id, (g = { def, skin: null, corpo: true, espera: [], sheets: [] }));
    return g;
  }
  const sheets = def.bones.flatMap((b, i) => {
    return [...(b.sheet ? [b.sheet] : []), ...(b.sheets ?? [])].map(({ pts, color, back }) => {
    const pos: number[] = [], col: number[] = [], c1 = new THREE.Color(color), c2 = new THREE.Color(back);
    // leque a partir do primeiro ponto; a ponta é mais escura
    for (let k = 1; k + 1 < pts.length; k++)
      for (const j of [0, k, k + 1]) {
        pos.push(pts[j][0] - b.at[0], pts[j][1] - b.at[1], pts[j][2] - b.at[2]);
        const c = j < 2 ? c1 : c2;
        col.push(c.r, c.g, c.b);
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute("tex", new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3).fill(5), 1));
    geo.computeVertexNormals();
    return { bone: i, geo };
    });
  });
  const q: Built = { def, skin: null, corpo: false, espera: [], sheets };
  cache.set(id, q);
  esculpirBicho(body, id, (skin) => ((q.skin = skin), q.espera.splice(0).forEach((f) => f(skin))));
  return q;
}

// esculpe antes, pra não travar quando o chefe aparecer
export const prebuild = (id: string, rare?: string) => void (isCreature(id) && build(id, rare));

const min1 = (v: number) => Math.min(1, max(0, v));
const PONTO = new THREE.Vector3(), BAIXO: number[] = [];
export class CreatureView {
  group = new THREE.Group();
  private root = new THREE.Group();
  private B: THREE.Bone[] = [];
  private corpo: CorpoHeroi | null = null;
  private falta = false; // a malha ainda está sendo esculpida
  private mat: ReturnType<typeof animeMaterial>;
  private def: Def;
  private size: number;
  veloz = 6; // acima disso a pata não gira mais depressa (a montaria corre mais que isso)
  private t = Math.random() * 50;
  private phase = 0;
  private run = 0;
  private face: number;
  private vira = 0; // giro do corpo, macio
  private flashT = 0;
  private op = 1;
  private g = 1;
  private sq = 1;
  private last = new THREE.Vector3();
  // pose do golpe de chefe
  private act: Act | null = null;
  private actN = 0;
  private actT = -1; // −1 armando; depois, tempo desde a pancada
  private rest: THREE.Quaternion[] = [];
  private onda = 0;
  private ondaT = 9; // desde a última pancada de um golpe em série
  private fita: SwordTrail[] = []; // chefe: rastro da arma de verdade, uma por mão
  private ponta: THREE.Vector3[] = [];

  constructor(private sim: MonsterSim, scene: THREE.Object3D) {
    const g = build(sim.tpl.body ?? sim.tpl.id, sim.tpl.id);
    this.def = g.def;
    this.mat = animeMaterial({ vertexColors: true, char: true, fur: g.def.fur });
    const [lo, hi] = sim.tpl.levels;
    this.size = g.def.scale * ((sim.tpl.body && sim.tpl.body !== sim.tpl.id) || g.def.fur ? sim.tpl.scale : (sim.tpl.vk ?? 1)) * (1 + Math.min(1, max(0, (sim.level - lo) / max(1, hi - lo))) * 0.14);
    this.B = g.def.bones.map(() => new THREE.Bone());
    g.def.bones.forEach((b, i) => {
      const o = this.B[i], pa = b.parent < 0 ? [0, 0, 0] : g.def.bones[b.parent].at;
      o.position.set(b.at[0] - pa[0], b.at[1] - pa[1], b.at[2] - pa[2]);
      if (b.parent >= 0) this.B[b.parent].add(o);
    });
    for (const [i, k] of g.def.big ?? []) this.B[i].scale.setScalar(k);
    if (sim.tpl.tint) this.mat.color.set(sim.tpl.tint);
    this.group.add(this.root);
    if (!g.corpo) {
      const m = new THREE.SkinnedMesh(g.skin ?? VAZIA, this.mat);
      if (!g.skin) (this.falta = true), [sim.tpl.id, sim.tpl.body ?? sim.tpl.id].forEach((q) => apressa(sim.tpl.body ?? sim.tpl.id, q)), g.espera.push((skin) => ((m.geometry = skin), (this.falta = false)));
      m.castShadow = true;
      m.frustumCulled = false;
      m.add(this.B[0]);
      this.root.add(m);
      m.updateMatrixWorld(true);
      m.bind(new THREE.Skeleton(this.B));
      this.malha = m;
    } else this.corpo = new CorpoHeroi(this.root, g.def, sim.tpl.id, this.mat, sim.tpl.body);
    for (const s of g.sheets) {
      const q = new THREE.Mesh(s.geo, this.mat);
      q.castShadow = true;
      this.B[s.bone].add(q);
    }
    if (sim.tpl.det && temMarca(sim.tpl.det) && !g.corpo) for (const s of marcaDe(sim.tpl.det, sim.tpl.body ?? sim.tpl.id, g.def)) {
      const q = new THREE.Mesh(s.geo, this.mat);
      q.castShadow = true;
      this.B[s.bone].add(q);
    }
    this.group.scale.setScalar(this.size);
    this.face = sim.facing;
    this.last.set(sim.pos.x, 0, sim.pos.z);
    scene.add(this.group);
  }
  get lean() {
    return this.def.lean;
  }
  get topY() {
    // ave que pousou leva a barra de vida pro chão com ela
    return (this.def.top + Math.min(0, this.root.position.y + 0.15)) * this.size * this.g * 0.92;
  }
  // onde se senta quem monta (no mundo), a partir do osso do tronco
  sela(v: THREE.Vector3) {
    return this.B[0].localToWorld(v.set(...(this.def.sela ?? [0, 0.34, 0.2])));
  }
  flash() {
    this.flashT = 0.1;
    this.corpo?.dor();
  }
  update(dt: number) {
    const s = this.sim, st = s.state;
    this.t += dt;
    const v = Math.hypot(s.pos.x - this.last.x, s.pos.z - this.last.z) / max(dt, 1e-4);
    this.last.set(s.pos.x, 0, s.pos.z);
    this.run += (Math.min(1, v / max(1, s.tpl.speed * 0.8)) - this.run) * Math.min(1, dt * 10);
    this.phase += dt * (Math.min(v, this.veloz) / (this.def.stride * (this.def.passo?.(this.run) ?? 1) * this.size)) * PI * 2;
    const giro = turnTo(this.face, s.facing, dt * 12);
    this.face += giro;
    this.vira += (Math.max(-6, Math.min(6, giro / max(dt, 1e-3))) - this.vira) * Math.min(1, dt * 7);
    const dead = st === "dead";
    const cheio = s.cast ?? s.prep ?? s.tpl.windup, k = st === "windup" ? s.t / cheio : st === "strike" ? s.t / 0.22 : st === "hit" ? s.t / 0.3 : dead ? s.deadT / 0.4 : 0;
    if ((s.actN ?? 0) !== this.actN) (this.actN = s.actN ?? 0), (this.act = this.pega(s.act ?? "", (s.vez ?? 0) % 2 === 1)), (this.actT = s.act === "brado" ? 0 : -1), s.act && !s.act.startsWith("bate") && this.corpo?.grita(s.act === "brado" ? 1.4 : 0.9);
    if (dead || (st === "hit" && this.actT < 0)) this.act = null;
    const pose = { t: this.t, phase: this.phase, run: this.run, st: this.act && !dead ? (this.def.juntas ? "luta" : "recover") : st, k: Math.min(1, max(0, k)), s: dead ? s.deadT : s.t, B: this.B, root: this.root, J: this.def.juntas?.J, vira: this.vira, id: s.id };
    if (pose.st !== this.antes) this.guarda(pose.st);
    this.def.anim(pose);
    if (this.act) this.passa = 9;
    else this.emenda(dt);
    if ((s.onda ?? 0) !== this.onda) (this.onda = s.onda ?? 0), (this.ondaT = 0);
    else this.ondaT += dt;
    if (this.act) this.play(this.act, dt, st === "windup" ? Math.min(1, k) : -1, pose, st === "windup" ? cheio - s.t : 9);
    else if (this.root.scale.y !== 1) this.root.scale.setScalar(1);
    // no golpe de chefe a boca acompanha: abre no brado e na mordida, fecha na pancada
    const boca = this.act && this.def.juntas ? this.def.juntas.J.mand ?? this.def.juntas.J.bico : undefined;
    if (boca !== undefined) { const d = this.act?.dur ?? 0.6, u = this.actT < 0 ? min1(k) * 0.55 : s.act === "brado" ? Math.sin(Math.min(1, (this.actT / d) * 1.15) * PI) + 0.05 * Math.sin(this.t * 34) : this.actT < 0.12 ? 0.85 : 0.85 * max(0, 1 - (this.actT - 0.12) / 0.16); E(this.B[boca], max(0, u) * 0.62); }
    this.group.position.set(s.pos.x, dead ? -max(0, s.deadT - 2) * 0.5 : 0, s.pos.z);
    this.group.rotation.set(dead ? 0 : -this.def.lean, this.face, 0);
    if (dead && s.deadT < 2.1) this.assenta(s.deadT);
    this.flashT = max(0, this.flashT - dt);
    if (this.flashT > 0 || !this.def.glow) this.mat.emissive.setScalar(this.flashT * 3.2);
    else this.mat.emissive.set(this.def.glow).multiplyScalar(dead ? 0.05 : 0.22 + Math.sin(this.t * 4) * 0.06);
    if (s.rage && !dead && this.flashT <= 0) this.mat.emissive.set("#ff2a10").multiplyScalar(0.16 + Math.sin(this.t * 9) * 0.08);
    // escondido, crescido e fechado na defesa
    const op = s.hide && !dead ? (st === "windup" ? 0 : 0.16) : 1;
    this.op += (op - this.op) * Math.min(1, dt * 9);
    this.g += ((s.grow ?? 1) - this.g) * Math.min(1, dt * 4);
    this.sq += ((s.shut ? 0.74 : 1) - this.sq) * Math.min(1, dt * 10);
    this.group.scale.set(this.size * this.g * (2 - this.sq), this.size * this.g * this.sq, this.size * this.g * (2 - this.sq));
    const a = (this.def.alpha ?? 1) * this.op, tr = a < 0.985;
    if (this.mat.transparent !== tr) (this.mat.transparent = tr), (this.mat.needsUpdate = true);
    this.mat.opacity = a;
    this.group.visible = !(dead && s.deadT > 3.2) && this.op > 0.03 && !this.falta && (this.corpo?.ready ?? true);
    if (this.corpo) {
      this.corpo.pose(dt, this.B, this.root, this.face, v, giro, dead, st !== "idle" && st !== "wander");
      if (this.corpo.rosto) this.corpo.rosto.visible = a > 0.9;
      if (s.tpl.phases) this.rastro(dt);
    }
  }
  // o rastro sai da ponta da arma enquanto ela corre, na cor do golpe
  private rastro(dt: number) {
    const l = this.corpo!.pontas();
    if (!this.fita.length) for (const _ of l) { const f = new SwordTrail(); f.life = 0.17; this.group.parent?.add(f.mesh), this.fita.push(f), this.ponta.push(new THREE.Vector3()); }
    l.forEach(([base, fim], i) => {
      const f = this.fita[i], v = this.ponta[i].distanceTo(fim) / max(dt, 1e-4);
      this.ponta[i].copy(fim);
      f.active = this.group.visible && !!this.act && this.actT >= 0 && this.sim.act !== "brado" && v > 6 && v < 90;
      if (f.active) f.color.set(this.sim.tom ?? "#ffe6c0"), f.push(base, fim, this.t);
      f.update(this.t);
    });
  }
  // Corpo caído encosta no chão: mede uns duzentos pontos da pele e sobe (ou, já parado, desce) o que faltar. A ponta de uma arma
  // pode entrar um pouco na terra; o corpo não
  private malha: THREE.SkinnedMesh | null = null;
  private chao = 0;
  private assenta(seg: number) {
    const m = this.malha, n = m?.geometry.attributes.position.count ?? 0;
    if (!m || n < 50) return;
    if (seg < 1.5) {
      const l = BAIXO, passo = Math.max(1, Math.floor(n / 200)), e = this.group.scale.y, y0 = this.group.position.y;
      l.length = 0;
      this.group.updateMatrixWorld(true);
      for (let i = 0; i < n; i += passo) l.push((m.getVertexPosition(i, PONTO).applyMatrix4(m.matrixWorld).y - y0) / e);
      l.sort((a, b) => a - b);
      const y = l[Math.floor(l.length * 0.05)] - 0.012;
      this.chao = y < 0 ? -y : -y * Math.min(1, max(0, (seg - 0.5) / 0.35));
    }
    this.root.position.y += this.chao;
  }
  // Troca de estado sem pulo: guarda a pose em que o corpo estava e desliza dela pra nova. O golpe solta seco, a volta é macia.
  private antes = "";
  private passa = 9;
  private leva = 0.2;
  private velha: THREE.Quaternion[] = [];
  private velhaP = new THREE.Vector3();
  private velhaR = new THREE.Quaternion();
  private guarda(st: string) {
    this.leva = this.antes ? (st === "strike" ? 0.05 : st === "hit" ? 0.05 : st === "dead" ? 0.08 : st === "windup" ? 0.12 : 0.26) : 0;
    this.antes = st, this.passa = 0;
    this.B.forEach((b, i) => (this.velha[i] ??= new THREE.Quaternion()).copy(b.quaternion));
    this.velhaP.copy(this.root.position), this.velhaR.copy(this.root.quaternion);
  }
  private emenda(dt: number) {
    if ((this.passa += dt) >= this.leva) return;
    const x = this.passa / this.leva, w = 1 - x * x * (3 - 2 * x);
    this.B.forEach((b, i) => b.quaternion.slerp(this.velha[i], w));
    this.root.position.lerp(this.velhaP, w), this.root.quaternion.slerp(this.velhaR, w);
  }
  // a pose do golpe. Na repetição vale a de volta (`"id@"`); golpe de varrer sem ela volta pelo mesmo caminho, do fim pro começo
  private pega(id: string, bis: boolean): Act | null {
    const l = this.def.acts, a = l?.[id] ?? (id === "conjura" ? l?.brado : undefined);
    if (!l || !a) return null;
    if (!bis || (!l[id + "@"] && !this.sim.corta)) return a;
    return (l[id + "@"] ??= { ...a, b: Object.fromEntries(Object.entries(a.b ?? {}).map(([i, f]) => {
      const p = f[0], q = f[1] ?? f[0], r = f[2] ?? q, perna = +i >= 7 && +i <= 10;
      return [i, perna ? f : +i === 1 ? [[p[0], r[1], r[2]], [q[0], p[1] * 0.85, p[2]], [r[0], p[1] * 0.4, 0]] : [[r[0], r[1], r[2]], [p[0] * 0.8, p[1], p[2]], [p[0] * 0.6, p[1] * 0.7, p[2] * 0.7]]] as [string, V3[]];
    })) });
  }
  private depth(i: number) {
    let d = 0;
    for (let k = this.def.bones[i]?.parent ?? -1; k > 0; k = this.def.bones[k].parent) d++;
    return d;
  }
  // mistura a pose do golpe por cima da animação de base: arma, solta com força e volta macio
  private play(a: Act, dt: number, w: number, pose: Parameters<Def["anim"]>[0], falta: number) {
    const dur = a.dur ?? 0.55, hold = (this.sim.hold ?? 0) > 0 && this.sim.act !== "brado";
    // a arma já vem descendo quando o golpe vale: a pancada que se vê e a que machuca são a mesma
    if (this.actT < 0 && w >= 0 && falta <= Math.min(0.15, dur * 0.2)) this.actT = 0;
    if (w < 0 || this.actT >= 0) this.actT = Math.max(0, this.actT) + (hold && this.actT > dur * 0.4 ? 0 : dt);
    const s = this.actT < 0 ? 0 : this.actT / dur, brado = this.sim.act === "brado";
    if (s >= 1) return void ((this.act = null), this.root.scale.setScalar(1));
    const ease = (x: number) => x * x * (3 - 2 * x), W = (this.actT < 0 ? ease(Math.min(1, w * 1.55)) : brado ? ease(Math.min(1, s * 6)) : 1) * (s > 0.62 ? 1 - ease((s - 0.62) / 0.38) : 1);
    const hit = s <= 0 ? 0 : 1 - (1 - Math.min(1, s / 0.26)) ** 3, end = ease(Math.min(1, Math.max(0, (s - 0.3) / 0.32)));
    const at = (v: number[] | undefined, d = 0) => (v ? v[0] + ((v[1] ?? v[0]) - v[0]) * hit + ((v[2] ?? v[1] ?? v[0]) - (v[1] ?? v[0])) * end : d);
    // golpe em série: recolhe um pouco e solta de novo a cada pancada. Armando, vai carregando até o fim, nunca congela
    const u = this.ondaT / (this.sim.gap || 1), bis = hold && this.sim.gap && u < 1 ? (u < 0.5 ? 1 - 0.55 * ease(u * 2) : 0.45 + 0.55 * ((u - 0.5) * 2) ** 3) : 1, carga = this.sim.tpl.phases ? (this.actT < 0 ? 0.84 + 0.28 * w : 1.12) : 1;
    for (const [i, k] of Object.entries(a.b ?? {})) {
      // encadeado: tronco solta primeiro, a ponta do braço por último
      const dl = this.depth(+i) * 0.022, hit = s <= 0 ? 0 : (1 - (1 - Math.min(1, Math.max(0, s - dl) / 0.26)) ** 3) * bis, end = ease(Math.min(1, Math.max(0, (s - dl - 0.3) / 0.32)));
      const at = (v: number[]) => v[0] * carga + ((v[1] ?? v[0]) - v[0] * carga) * hit + ((v[2] ?? v[1] ?? v[0]) - (v[1] ?? v[0])) * end;
      const o = this.B[+i], q = (this.rest[+i] ??= new THREE.Quaternion()).copy(o.quaternion);
      E(o, at(k.map((v) => v[0])), at(k.map((v) => v[1])), at(k.map((v) => v[2])));
      o.quaternion.copy(q.slerp(o.quaternion, W));
    }
    const r = this.root, sh = this.actT < 0 && a.wob ? Math.sin(this.t * 46) * a.wob * w : 0;
    r.position.y += at(a.up) * W;
    r.position.z += at(a.fwd) * W;
    r.position.x += sh;
    r.rotation.x += at(a.tip) * W;
    r.rotation.z += at(a.roll) * W;
    r.rotation.y = a.spin ? at(a.spin) * PI * 2 * (s > 0.62 ? 1 : W) : 0;
    const sq = 1 + (at(a.sq, 1) - 1) * W;
    r.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    a.f?.(pose, this.actT < 0 ? w : 1, s);
  }
  dispose() {
    for (const f of this.fita) f.mesh.removeFromParent(), f.dispose();
    this.corpo?.rig.face?.dispose();
    this.group.removeFromParent();
    // cada esqueleto tem uma textura na placa: sem isto ela ficava lá pra sempre, uma por bicho visto
    this.group.traverse((o) => (o as THREE.SkinnedMesh).isSkinnedMesh && (o as THREE.SkinnedMesh).skeleton.dispose());
    this.mat.dispose();
  }
}

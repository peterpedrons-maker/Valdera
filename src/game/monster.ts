import { ENFEITES } from "./bichos/enfeites";
import { VAZIA } from "./bichos/pele";
import { FERAS, esculpeMandibula, type ModelDef } from "./bichos/vale";
import { apressa, esculpirBicho } from "./escultor";
import * as THREE from "three";
import { animeMaterial } from "./materials";
import { LEAN_BEAST, turnTo } from "./stance";
import type { MonsterSim } from "../sim/monsterAI";

// Apresentação dos monstros: modelo esculpido em partes articuladas e animado por código a
// partir do estado da IA (src/sim/monsterAI.ts). Nada de regra de jogo aqui.
//
// Esqueleto de quadrúpede:
//   raiz (pivô na anca traseira — assim o urso fica de pé e o lobo dá o bote)
//    └ corpo ─ pescoço/cabeça ─ mandíbula
//            ├ 4 pernas: coxa → canela (joelho/jarrete) com a pata
//            └ cauda em 3 segmentos (cada um segue o anterior com atraso)

const BIG: Record<string, number> = { ratazana: 1.35 };
interface Geos {
  def: ModelDef;
  skin: THREE.BufferGeometry | null; // corpo, cabeça, pernas e cauda numa superfície só (com pesos por osso)
  espera: ((g: THREE.BufferGeometry) => void)[]; // a escultura sai do Worker
  jaw: THREE.BufferGeometry; // a mandíbula continua solta (pra boca abrir de verdade)
}

const geoCache = new Map<string, Geos>();
function geometries(kind: string, id = kind): Geos {
  if (!(id in ENFEITES)) id = kind;
  let g = geoCache.get(id);
  if (!g) {
    const def = FERAS[kind](), q: Geos = { def, skin: null, espera: [], jaw: esculpeMandibula(def) };
    esculpirBicho("fera:" + kind, id, (skin) => ((q.skin = skin), q.espera.splice(0).forEach((f) => f(skin))));
    geoCache.set(id, (g = q));
  }
  return g;
}

export const prebuildFera = (body: string, id: string) => void (body in FERAS && geometries(body, id));

type Idle = "none" | "sniff" | "look" | "howl" | "root" | "rear";

export class MonsterView {
  group = new THREE.Group();
  sim: MonsterSim;
  private root = new THREE.Bone(); // pivô na anca traseira
  private body = new THREE.Bone();
  private head = new THREE.Bone();
  private jaw = new THREE.Group();
  private upper: THREE.Bone[] = [];
  private lower: THREE.Bone[] = [];
  private tail: THREE.Bone[] = [];
  private falta = false; // a malha ainda está sendo esculpida
  private mat: THREE.MeshToonMaterial;
  private warn: THREE.Mesh;
  private phase = Math.random() * 10;
  private last = new THREE.Vector3();
  private lastFacing = 0;
  private face = 0;
  private turn = 0;
  private speed = 0;
  private flashT = 0;
  private t = Math.random() * 100;
  private idle: Idle = "none";
  private idleT = 0;
  private idleNext = 3 + Math.random() * 6;
  private tailLag = [0, 0, 0];
  private gaitMix = 0;
  def: ModelDef;
  size: number;

  constructor(sim: MonsterSim, scene: THREE.Scene) {
    this.sim = sim;
    const g = geometries(sim.tpl.body ?? sim.tpl.id, sim.tpl.id);
    const d = (this.def = g.def);
    const [lo, hi] = sim.tpl.levels;
    this.size = 1.06 + (Math.min(1, Math.max(0, (sim.level - lo) / Math.max(1, hi - lo)))) * 0.18;
    this.size *= BIG[sim.tpl.id] ?? sim.tpl.scale;
    this.mat = animeMaterial({ vertexColors: true, char: true, fur: true });
    if (sim.tpl.tint) this.mat.color.set(sim.tpl.tint);
    // esqueleto: os mesmos pivôs de antes, agora como ossos de uma malha só
    this.root.position.set(0, d.hipY, d.hipZ);
    this.body.position.set(0, -d.hipY, -d.hipZ);
    this.root.add(this.body);
    this.head.position.set(...d.neck);
    this.head.scale.setScalar(1.2); // cabeça maior: mesma proporção de desenho animado da gente
    this.body.add(this.head);
    const jawMesh = new THREE.Mesh(g.jaw, this.mat);
    jawMesh.castShadow = true;
    this.jaw.position.set(...d.jawPivot);
    this.jaw.add(jawMesh);
    this.head.add(this.jaw);
    d.legs.forEach((l) => {
      const u = new THREE.Bone();
      u.position.set(...l.hip);
      const lo2 = new THREE.Bone();
      lo2.position.set(...l.knee);
      u.add(lo2);
      this.body.add(u);
      this.upper.push(u);
      this.lower.push(lo2);
    });
    let parent: THREE.Object3D = this.body;
    d.tail.forEach((_, i) => {
      const seg = new THREE.Bone();
      if (i === 0) seg.position.set(...d.tailPivot);
      else seg.position.set(...d.tailSeg);
      parent.add(seg);
      this.tail.push(seg);
      parent = seg;
    });
    // mesma ordem de restBones(): corpo, cabeça, (coxa, canela) × 4, cauda
    const order: THREE.Bone[] = [this.body, this.head];
    for (let i = 0; i < 4; i++) order.push(this.upper[i], this.lower[i]);
    order.push(...this.tail);
    const skinned = new THREE.SkinnedMesh(g.skin ?? VAZIA, this.mat);
    if (!g.skin) (this.falta = true), [sim.tpl.id, sim.tpl.body ?? sim.tpl.id].forEach((q) => apressa("fera:" + (sim.tpl.body ?? sim.tpl.id), q)), g.espera.push((skin) => ((skinned.geometry = skin), (this.falta = false)));
    skinned.castShadow = true;
    skinned.frustumCulled = false;
    skinned.add(this.root);
    this.group.add(skinned);
    skinned.updateMatrixWorld(true);
    skinned.bind(new THREE.Skeleton([...order, this.root]));
    this.group.scale.setScalar(this.size);
    this.warn = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 1, 28),
      new THREE.MeshBasicMaterial({ color: "#ff3a3a", transparent: true, opacity: 0, depthWrite: false }),
    );
    this.warn.rotation.x = -Math.PI / 2;
    this.warn.position.y = 0.03;
    this.group.add(this.warn);
    scene.add(this.group);
    this.last.set(sim.pos.x, sim.pos.y, sim.pos.z);
    this.lastFacing = this.face = sim.facing;
  }

  readonly lean = LEAN_BEAST;
  get topY() {
    return this.def.topY * this.size;
  }
  get chestY() {
    return this.def.chestY * this.size;
  }

  flash() {
    this.flashT = 0.1;
  }

  update(dt: number) {
    const s = this.sim;
    const st = s.state;
    const beh = s.tpl.behavior;
    const kind = s.tpl.id === "ratazana" ? "lobo" : s.tpl.body ?? s.tpl.id;
    this.t += dt;
    this.group.position.set(s.pos.x, s.pos.y, s.pos.z);
    this.face += turnTo(this.face, s.facing, dt * 12);
    this.group.rotation.set(st === "dead" ? 0 : -LEAN_BEAST, this.face, 0);
    const moved = Math.hypot(s.pos.x - this.last.x, s.pos.z - this.last.z) / Math.max(dt, 1e-4);
    this.last.set(s.pos.x, s.pos.y, s.pos.z);
    this.speed += (Math.min(moved, 12) - this.speed) * Math.min(1, dt * 10);
    let dTurn = this.face - this.lastFacing;
    dTurn = Math.atan2(Math.sin(dTurn), Math.cos(dTurn));
    this.lastFacing = this.face;
    this.turn += (dTurn / Math.max(dt, 1e-4) - this.turn) * Math.min(1, dt * 6);
    const run = Math.min(1, this.speed / Math.max(0.5, s.tpl.speed));
    const moving = this.speed > 0.25;
    // ciclo da passada: uma volta completa a cada `stride` metros
    this.phase += dt * Math.max(0.6, (this.speed / (this.def.stride * this.size)) * Math.PI * 2) * (moving ? 1 : 0.15);
    // passo (lateral) → trote (diagonais juntas) conforme acelera
    this.gaitMix += ((run > 0.65 ? 1 : 0) - this.gaitMix) * Math.min(1, dt * 4);
    const walkOff = [0.25, 0.75, 0, 0.5];
    const trotOff = [0, 0.5, 0.5, 0];
    const amp = moving ? 0.22 + run * 0.4 : 0;
    const kneeAmp = moving ? 0.35 + run * 0.6 : 0;

    const legU = [0, 0, 0, 0];
    const legL = [0, 0, 0, 0];
    for (let i = 0; i < 4; i++) {
      const off = walkOff[i] + (trotOff[i] - walkOff[i]) * this.gaitMix;
      const p = this.phase + off * Math.PI * 2;
      legU[i] = Math.sin(p) * amp;
      // na fase de avanço (coxa indo pra frente) o joelho dobra e a pata sobe
      const swing = Math.max(0, -Math.cos(p));
      legL[i] = swing * kneeAmp * (this.def.legs[i].front ? 1 : -0.8) + (this.def.legs[i].front ? 0.05 : -0.05);
    }
    let pitch = 0, roll = 0, fwd = 0;
    let lift = Math.abs(Math.sin(this.phase * 2)) * 0.035 * run * (moving ? 1 : 0);
    let headX = Math.sin(this.phase * 2) * 0.05 * run, headY = -this.turn * 0.12, jawOpen = 0;
    const br = Math.sin(this.t * 2.4 + s.id) * (moving ? 0.004 : 0.012);
    this.body.scale.set(1, 1 + br, 1);
    let wag = Math.sin(this.t * (moving ? 7 : 2.2)) * (moving ? 0.25 : 0.18);
    let tailUp = 0.25 + run * 0.15;

    // comportamentos de quando está parado (uivar, fuçar, farejar, olhar em volta, ficar de pé)
    if (st === "idle" || st === "wander") {
      this.idleT += dt;
      if (this.idle === "none" && !moving && this.idleT > this.idleNext) {
        const r = Math.random();
        this.idle = kind === "lobo" ? (r < 0.3 ? "howl" : r < 0.65 ? "sniff" : "look") : kind === "javali" ? (r < 0.6 ? "root" : "look") : r < 0.35 ? "rear" : r < 0.7 ? "sniff" : "look";
        this.idleT = 0;
      }
      const dur = this.idle === "howl" ? 3.2 : this.idle === "rear" ? 2.6 : 2.2;
      if (this.idle !== "none") {
        const k = Math.min(1, this.idleT / 0.4, Math.max(0, (dur - this.idleT) / 0.4));
        if (moving || this.idleT > dur) {
          this.idle = "none";
          this.idleT = 0;
          this.idleNext = 4 + Math.random() * 7;
        } else if (this.idle === "sniff") {
          headX += 0.55 * k;
          headY += Math.sin(this.idleT * 3) * 0.25 * k;
          pitch += 0.06 * k;
        } else if (this.idle === "look") {
          headY += Math.sin(this.idleT * 1.6) * 0.7 * k;
          headX -= 0.1 * k;
        } else if (this.idle === "root") {
          headX += (0.55 + Math.sin(this.idleT * 10) * 0.15) * k;
          pitch += 0.1 * k;
          legU[0] += Math.sin(this.idleT * 9) * 0.35 * k;
        } else if (this.idle === "howl") {
          // senta nas patas de trás e uiva pro céu
          pitch -= 0.45 * k;
          legU[2] -= 1.0 * k;
          legU[3] -= 1.0 * k;
          legL[2] += 1.5 * k;
          legL[3] += 1.5 * k;
          legU[0] += 0.45 * k;
          legU[1] += 0.45 * k;
          headX -= 0.75 * k;
          jawOpen = 0.45 * k * (this.idleT > 0.6 ? 1 : 0);
          tailUp -= 0.4 * k;
        } else if (this.idle === "rear") {
          pitch -= 0.95 * k;
          legU[2] += 0.95 * k;
          legU[3] += 0.95 * k;
          legU[0] -= 0.5 * k;
          legU[1] -= 0.5 * k;
          legL[0] += 0.7 * k;
          legL[1] += 0.7 * k;
          headX += 0.35 * k;
          headY += Math.sin(this.idleT * 2) * 0.5 * k;
        }
      }
    } else {
      this.idle = "none";
      this.idleT = 0;
    }

    if (st === "chase" && kind === "lobo") jawOpen = 0.12 + Math.sin(this.t * 9) * 0.05; // ofegando
    if (st === "windup") {
      const k = Math.min(1, s.t / (s.cast ?? s.prep ?? s.tpl.windup));
      if (beh === "pack") {
        // agacha, baixa a cabeça e rosna
        lift = -0.1 * k;
        pitch = 0.1 * k;
        legU[0] = legU[1] = -0.25 * k;
        legL[0] = legL[1] = 0.6 * k;
        legU[2] = legU[3] = -0.5 * k;
        legL[2] = legL[3] = -0.9 * k;
        headX = 0.3 * k;
        jawOpen = 0.35 * k;
        tailUp = -0.1;
        wag = 0;
      } else if (beh === "charger") {
        // cabeça baixa, presas à frente, pata raspando o chão
        headX = 0.45 * k;
        pitch = 0.12 * k;
        lift = -0.04 * k;
        legU[0] = Math.sin(s.t * 26) * 0.6 * k - 0.2;
        legL[0] = Math.max(0, Math.cos(s.t * 26)) * 0.6 * k;
        tailUp = 0.6;
        wag = Math.sin(this.t * 20) * 0.3;
      } else {
        // urso fica de pé nas patas de trás, braços erguidos, rugindo
        pitch = -1.05 * k;
        legU[2] = legU[3] = 1.05 * k;
        legL[2] = legL[3] = -0.1 * k;
        legU[0] = legU[1] = -1.2 * k;
        legL[0] = legL[1] = 0.9 * k;
        headX = 0.55 * k;
        jawOpen = 0.55 * k;
      }
    } else if (st === "strike") {
      const k = Math.min(1, s.t / 0.12);
      if (beh === "pack") {
        // bote: estica o corpo, patas da frente à frente, abocanha
        fwd = 0.4 * (1 - Math.abs(1 - k * 2) * 0.4);
        lift = 0.12 * Math.sin(k * Math.PI);
        pitch = -0.12;
        legU[0] = legU[1] = -1.1;
        legL[0] = legL[1] = 0.2;
        legU[2] = legU[3] = 0.8;
        legL[2] = legL[3] = -0.2;
        headX = -0.1;
        jawOpen = k < 0.6 ? 0.6 : 0.05;
      } else if (beh === "charger") {
        headX = -0.5 * k;
        jawOpen = 0.3;
      } else {
        // desce batendo as patas da frente
        pitch = -1.05 + 1.2 * k;
        legU[2] = legU[3] = 1.05 * (1 - k);
        legU[0] = -1.2 + 1.7 * k;
        legU[1] = -1.2 + 1.5 * k;
        legL[0] = legL[1] = 0.3;
        headX = 0.4 - 0.5 * k;
        jawOpen = 0.6;
      }
    } else if (st === "charge") {
      headX = 0.45;
      pitch = 0.1;
      tailUp = 0.7;
      wag = Math.sin(this.t * 22) * 0.2;
    } else if (st === "recover") {
      headX = Math.sin(Math.min(1, s.t / 0.4) * Math.PI) * -0.25;
    } else if (st === "hit") {
      const k = Math.max(0, 1 - s.t / 0.3);
      pitch = -0.2 * k;
      roll = 0.18 * k * (s.id % 2 ? 1 : -1);
      headX = -0.45 * k;
      headY = 0.3 * k;
      jawOpen = 0.45 * k;
    } else if (st === "air") {
      roll = Math.sin(this.t * 9) * 0.35;
      legU[0] = legU[1] = -0.7;
      legU[2] = legU[3] = 0.7;
      legL.fill(0.6);
      jawOpen = 0.5;
    } else if (st === "down") {
      roll = 1.35;
      lift = -0.15;
      legU[0] = legU[2] = 0.4;
      legU[1] = legU[3] = -0.3;
      legL.fill(0.5);
      headX = 0.2;
    } else if (st === "dead") {
      const k = Math.min(1, s.deadT / 0.35);
      roll = 1.5 * k;
      lift = -0.2 * k - Math.max(0, s.deadT - 2) * 0.5;
      legU[0] = legU[2] = 0.5 * k;
      legU[1] = legU[3] = -0.4 * k;
      legL.fill(0.8 * k);
      headX = 0.35 * k;
      jawOpen = 0.35 * k;
      wag = 0;
      tailUp = -0.3;
    }

    this.root.position.set(0, this.def.hipY + lift, this.def.hipZ + fwd);
    this.root.rotation.set(pitch, 0, roll);
    this.head.rotation.set(headX, THREE.MathUtils.clamp(headY, -0.8, 0.8), 0);
    this.jaw.rotation.x = jawOpen * 0.9;
    for (let i = 0; i < 4; i++) {
      this.upper[i].rotation.x = legU[i];
      this.lower[i].rotation.x = legL[i];
    }
    // cauda: cada segmento segue o anterior com atraso (e balança pro lado oposto da curva)
    const target = wag - this.turn * 0.25;
    for (let i = 0; i < this.tail.length; i++) {
      this.tailLag[i] += ((i === 0 ? target : this.tailLag[i - 1]) - this.tailLag[i]) * Math.min(1, dt * (12 - i * 3));
      this.tail[i].rotation.set(i === 0 ? tailUp : 0.12, this.tailLag[i], 0);
    }

    const wm = this.warn.material as THREE.MeshBasicMaterial;
    if (st === "windup") {
      const k = Math.min(1, s.t / (s.cast ?? s.prep ?? s.tpl.windup));
      wm.opacity = 0; // sem aviso no chão: aqui o combate é por alvo
      const r = s.tpl.reach + 0.3;
      this.warn.scale.setScalar((r / this.size) * (0.6 + 0.4 * k));
      this.warn.position.z = beh === "charger" ? 0 : (s.tpl.reach * 0.45) / this.size;
    } else wm.opacity = 0;

    this.flashT = Math.max(0, this.flashT - dt);
    this.mat.emissive.setScalar(this.flashT * 3.2);
    this.group.visible = !(st === "dead" && s.deadT > 3.2) && !this.falta;
  }

  dispose() {
    this.group.removeFromParent();
    // cada esqueleto tem uma textura na placa: sem isto ela ficava lá pra sempre, uma por bicho visto
    this.group.traverse((o) => (o as THREE.SkinnedMesh).isSkinnedMesh && (o as THREE.SkinnedMesh).skeleton.dispose());
    this.mat.dispose();
    (this.warn.geometry as THREE.BufferGeometry).dispose();
  }
}

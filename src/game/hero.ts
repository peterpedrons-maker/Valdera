import * as THREE from "three";
import { Animator, BONE_IDX, type Clip } from "./anim";
import { Articulation, HERO_SPRINGS } from "./articulation";
import { CLIPS } from "./clips";
import { GAIT } from "./gait";
import { esculpir } from "./escultor";
import { faceLook, type Appearance, type Equipment } from "./gear";
import { AUTOS, coreo, guarda } from "./coreos";
import { CapeWind } from "./jiggle";
import { LEAN, turnTo } from "./stance";
import { ARM_LOWER, ARM_UPPER, EMPTY_PARTS, MAIN_OF, Rig, WEAPON_INFO, canStow, type WeaponId } from "./rig";

// Personagem no mundo de quadrados: só a aparência. A regra diz onde ele está, pra onde olha e
// quando bate; aqui a passada, os golpes, a arma guardada fora de combate e a capa.

export const HERO_SCALE = 1.08;
// proporção de desenho animado: cabeça, mão e pé maiores leem melhor na câmera de cima
export function stocky(B: Record<string, THREE.Bone>) {
  B.head.scale.setScalar(1.27);
  for (const b of ["handL", "handR"]) B[b].scale.setScalar(1.12);
}
const SWINGS: Record<WeaponId, string[]> = { greatsword: ["gs1", "gs2", "gs3"], sword: ["a1", "a2", "a4"], axe: ["ax1", "ax2"], bow: ["bowShot", "bowShot"], staff: ["staffCast", "staffCast2"], katana: ["ka1", "ka2"], mace: ["a1", "a2"], axes: ["tw1", "tw2"], crossbow: ["xbShot", "xbShot"], wand: ["wdCast", "wdCast2"] };
// andando com a arma na mão
const RUN: Record<WeaponId, Clip> = { greatsword: GAIT.jogGs, sword: GAIT.jogSh, axe: CLIPS.runAx, bow: CLIPS.runBow, staff: CLIPS.runSt, katana: GAIT.jogGs, mace: GAIT.jogSh, axes: CLIPS.runTw, crossbow: CLIPS.runXb, wand: CLIPS.runWd };
// a mesma habilidade com a segunda arma da classe: troca o gesto da primeira pelo dela
const SWAP: Partial<Record<WeaponId, Record<string, string>>> = {
  katana: { gs1: "ka1", gs2: "ka2" },
  axes: { ax1: "tw1", ax2: "twCross", ax3: "twBoth" },
  crossbow: { bowShot: "xbShot", bowPower: "xbPower", bowSky: "xbSky", backflipShot: "xbFlip" },
  wand: { staffCast: "wdCast", staffCast2: "wdCast2", staffBig: "wdBig", staffSlam: "wdSlam" },
};
// gesto de cada habilidade das outras classes: clipe, duração, velocidade
const ACTS: Record<string, [string, number, number]> = {
  certeiro: ["bowPower", 0.5, 2], chuva: ["bowSky", 0.55, 2], perna: ["bowShot", 0.42, 1], veneno: ["bowShot", 0.42, 1], marca: ["bowShot", 0.4, 1], perfurante: ["bowPower", 0.5, 2.2], explosiva: ["bowPower", 0.5, 2.2],
  recuo: ["backflipShot", 0.5, 1.1], aguia: ["bowSky", 0.7, 1.2], espinhos: ["pickup", 0.6, 1.5], sumico: ["pickup", 0.5, 1.6],
  machadada: ["ax3", 0.62, 1.25], ceifada: ["ax2", 0.55, 1], berro: ["warcry", 0.85, 1.1], "machado-voa": ["axeThrow", 0.62, 1.1], salto: ["leap", 0.7, 1.5], furia: ["warcry", 0.85, 1.1], dilacerar: ["ax1", 0.5, 1.1], "sede-guerra": ["warcry", 0.85, 1.1],
  "totem-brasa": ["consecrate", 0.7, 1.2], "pele-urso": ["warcry", 0.85, 1.1], rugido: ["warcry", 0.85, 1.3],
  dardo: ["staffCast", 0.45, 1.1], nova: ["staffSlam", 0.7, 1.3], raios: ["staffCast2", 0.5, 1.1], estaca: ["staffCast", 0.45, 1.1], "escudo-magico": ["staffBig", 0.7, 1.4], bola: ["staffCast2", 0.5, 1.1], foco: ["staffBig", 0.8, 1.2], meteoro: ["staffBig", 0.8, 1.3], orbe: ["staffCast2", 0.5, 1], familiar: ["staffBig", 0.8, 1.2], prisao: ["staffSlam", 0.7, 1.3],
};
const HIP = new Set<WeaponId>(["sword", "katana", "mace", "wand"]); // guardadas na cintura

const LEGS = ["thighL", "shinL", "footL", "toeL", "thighR", "shinR", "footR", "toeR"] as const;
const BANK = new THREE.Quaternion(), AXZ = new THREE.Vector3(0, 0, 1);

export class Hero {
  rig = new Rig({ parts: EMPTY_PARTS, weapon: "greatsword", face: true });
  private anim = new Animator(this.rig.bones);
  private art = new Articulation(this.rig.bones, { springs: HERO_SPRINGS, fingers: true, pads: true });
  private cape = new CapeWind([
    ["cape1", "cape2", "cape3", "cape4", "cape5"].map((b) => this.rig.bones[b]),
    ["scarf1", "scarf2", "scarf3", "scarf4", "scarf5"].map((b) => this.rig.bones[b]),
  ]);
  weapon: WeaponId = "greatsword";
  ready = false; // a malha já chegou
  private look = 0;
  facing = Math.PI;
  private action: { t: number; dur: number; spin: number } | null = null;
  private swingN = 0;
  private chain: [string, number, number][] = []; // golpes encadeados: clipe, duração, velocidade
  private bareT = 0; // escudo ou machado voando: some da mão até voltar
  private sat = 0; // 0 em pé · 1 sentando · 2 sentado
  private armed = false;
  private stowT = -1;
  private over = new Animator(this.rig.bones, true);
  private legs = new Animator(this.rig.bones, true);
  private ikW = 0;
  private aimW = 0;
  private idleT = 0;
  private live = 0; // quanto o corpo respira (parado)
  private ran = 0;
  private bank = 0;
  private flashT = 0;
  private flashC = new THREE.Color();
  private last = new THREE.Vector3();
  private dead = false;
  private lean = LEAN;

  constructor(scene: THREE.Scene) {
    this.rig.group.scale.setScalar(HERO_SCALE);
    stocky(this.rig.bones);
    this.rig.stow(true);
    scene.add(this.rig.group);
    this.anim.play(GAIT.rest, 0);
  }

  setOutfit(id: WeaponId, app: Appearance, eq: Equipment, variant: number, shield: number | null, lod = 1, now = false, done?: () => void) {
    this.weapon = id;
    const n = ++this.look;
    esculpir(app, eq, lod, now, (g) => {
      if (n !== this.look) return; // já trocou de roupa de novo
      this.rig.setGeometry(g);
      this.rig.face?.setLook(faceLook(app, eq));
      this.ready = true;
      done?.();
    });
    this.rig.setWeapon(id, variant);
    this.rig.setShield(MAIN_OF[id] === "sword" ? shield : null);
    this.rig.stow(!this.armed && canStow(id), eq.back ? 0.075 : 0);
  }

  private draw() {
    this.armed = true;
    this.stowT = -1;
    this.rig.stow(false);
  }
  // golpe coreografado; `hit` = quando a regra diz que ele acerta (acelera ou segura o gesto pra bater junto)
  private dance(id: string, speed = 1) {
    const c = coreo(id, this.weapon);
    if (!c) return false;
    this.draw();
    this.anim.play(c, 0.05, speed);
    this.action = { t: 0, dur: c.dur / speed, spin: 0 };
    return true;
  }
  private act(clip: string, dur: number, speed = 1, spin = 0) {
    this.draw();
    this.anim.play(CLIPS[SWAP[this.weapon]?.[clip] ?? clip], 0.06, speed);
    this.action = { t: 0, dur, spin };
  }
  swing(spell?: string, speed = 1) {
    const two = MAIN_OF[this.weapon] === "greatsword";
    this.chain = [];
    this.sat = 0;
    this.rig.face?.flash("angry", 0.7);
    if (this.dance(spell ?? AUTOS[this.weapon][this.swingN % AUTOS[this.weapon].length], speed)) return void (spell || this.swingN++);
    if (spell && ACTS[spell]) this.act(...ACTS[spell]);
    else if (spell === "trio") {
      this.act("bowShot", 0.2, 2);
      this.chain = [["bowShot", 0.2, 2], ["bowShot", 0.42, 1.6]];
    } else if (spell === "frenesi") {
      this.act("ax1", 0.2, 2.2);
      this.chain = this.weapon === "axes" ? [["tw2", 0.2, 2.2], ["ax1", 0.2, 2.2], ["ax2", 0.2, 2.2], ["ax3", 0.55, 1.4]] : [["ax2", 0.2, 2.2], ["ax1", 0.2, 2.2], ["ax3", 0.55, 1.4]];
    } else if (spell === "passo-arcano") return;
    else if (spell === "triplo") {
      this.act("gs1", 0.21, 1.9);
      this.chain = [["gs2", 0.21, 1.9], ["gs3", 0.55, 1.35]];
    } else if (spell === "abalo") this.act("quake", CLIPS.quake.dur);
    else if (spell === "ombro") this.act("dash", 0.4);
    else if (spell === "rasteira") this.act("gs1", 0.55);
    else if (spell === "quebra" || spell === "linha") this.act("gs3", 0.8);
    else if (spell === "fio") this.act("warcry", 0.95);
    else if (spell === "pele") this.act("divine", 0.95);
    else if (spell === "giro") this.act("whirl", 0.55, 1, Math.PI * 4);
    else if (spell === "investida") this.act("dashSlash", 0.5);
    else if (spell === "grito") this.act("warcry", 0.95);
    else if (spell === "pancada") this.act("shieldBash", 0.6);
    else if (spell === "arremesso") this.act("shieldThrow", 0.72);
    else if (spell === "julgamento") this.act("judgment", 0.85);
    else if (spell === "aurora") this.act("a1", 0.6);
    else if (spell === "clarao") this.act("consecrate", 0.85);
    else if (spell === "graca") this.act("a4", 0.8);
    else if (spell === "fulgor" || spell === "bencao") this.act("divine", 0.95);
    else if (spell === "cura" || spell === "escudo") this.act("divine", 0.95);
    else if (spell === "consagrar") this.act("consecrate", 0.85);
    else if (spell === "brutal" || spell === "sagrado") this.act(two ? "gs3" : "a4", 0.8);
    else {
      const l = SWINGS[this.weapon];
      const c = l[this.swingN++ % 2];
      this.act(c, Math.min(0.62, CLIPS[c].dur));
    }
  }
  // sumiço: o corpo fica quase transparente
  ghost(on: boolean) {
    for (const m of [this.rig.material, this.rig.weaponMaterial] as THREE.MeshToonMaterial[]) {
      if (m.transparent === on) continue;
      m.transparent = on;
      m.opacity = on ? 0.38 : 1;
      m.needsUpdate = true;
    }
  }
  // o escudo saiu voando por `t` segundos
  bare(t: number) {
    this.bareT = t;
  }
  hurt() {
    this.flashT = 0.12;
    this.flashC.set("#ff2a1a");
    this.rig.face?.flash("hurt", 0.4);
  }
  glow(color: string) {
    this.flashT = 0.3;
    this.flashC.set(color);
  }
  gesture(clip: string) {
    if (this.dead || this.action) return;
    this.anim.play(CLIPS[clip], 0.15);
    this.action = { t: 0, dur: CLIPS[clip].dur, spin: 0 };
  }
  die() {
    this.dead = true;
    this.action = null;
    this.anim.play(CLIPS.die, 0.06);
    this.rig.face?.flash("hurt", 99);
  }
  revive() {
    this.dead = false;
    this.anim.play(CLIPS.respawn, 0);
    this.action = { t: 0, dur: CLIPS.respawn.dur, spin: 0 };
    this.rig.face?.flash("neutral", 0.1);
  }

  update(dt: number, pos: THREE.Vector3, facing: number, moving: boolean, combat: boolean, sit = false) {
    const speed = this.last.distanceTo(pos) / Math.max(dt, 1e-3);
    this.bareT = Math.max(0, this.bareT - dt);
    const thrown = MAIN_OF[this.weapon] === "axe" ? this.rig.weapon : this.rig.shield;
    if (thrown) thrown.visible = this.bareT <= 0;
    this.last.copy(pos);
    // vira pra direção exata do passo (diagonal também), num giro macio: travar em 4 lados fazia
    // o corpo andar de lado e dar tranco a cada curva do caminho
    const turn = turnTo(this.facing, facing, dt * 15);
    this.facing += turn;
    let spin = 0;
    if (!this.dead) {
      if (combat && !this.armed) this.draw();
      if (!combat && this.armed && this.stowT < 0 && !this.action) {
        this.stowT = 0;
        this.over.play(HIP.has(this.weapon) ? GAIT.stowHip : GAIT.stowBack, 0);
      }
      if (this.action) {
        const a = this.action;
        a.t += dt;
        if (a.spin) spin = a.spin * THREE.MathUtils.smoothstep(a.t / a.dur, 0, 1);
        if (a.t >= a.dur || (moving && a.t > 0.3 && !a.spin)) {
          this.action = null;
          const c = this.chain.shift();
          if (c && !moving) this.act(...c);
        }
      }
      if (sit && !moving) {
        if (!this.sat) this.sat = 1;
        if (this.sat === 1) {
          this.action = null;
          this.anim.play(CLIPS.sitDown, 0.12);
          this.action = { t: 0, dur: CLIPS.sitDown.dur, spin: 0 };
          this.sat = 2;
        } else if (!this.action) this.anim.play(CLIPS.sit, 0.15, 1, false);
      } else if (this.sat) {
        this.sat = 0;
        this.action = null;
        if (!moving && !combat) (this.anim.play(CLIPS.standUp, 0.1), (this.action = { t: 0, dur: CLIPS.standUp.dur, spin: 0 }));
      }
      if (!this.action && !this.sat) {
        const stowed = !this.armed && canStow(this.weapon);
        if (moving) {
          this.anim.play(stowed ? GAIT.jog : RUN[this.weapon], 0.12, THREE.MathUtils.clamp(speed / 5.4, 0.62, 1.15), false);
          this.idleT = 0;
          this.ran += dt;
        } else {
          // parou de correr: planta o pé, o corpo passa um pouco e volta
          if (this.ran > 0.55 && stowed) (this.anim.play(GAIT.halt, 0.09), (this.action = { t: 0, dur: GAIT.halt.dur, spin: 0 }));
          const settle = !!this.action;
          this.ran = 0;
          if (!settle) {
          this.idleT += dt;
          const rest = stowed ? GAIT.rest : guarda(this.weapon);
          if (this.idleT > 9 && stowed) {
            this.idleT = 0;
            const c = Math.random() < 0.5 ? GAIT.restHips : GAIT.restRoll;
            this.anim.play(c, 0.2);
            this.action = { t: 0, dur: c.dur, spin: 0 };
          } else this.anim.play(rest, 0.22, 1, false);
          }
        }
      }
    }
    this.anim.update(dt);
    this.stride(dt, moving, speed);
    this.stow(dt);
    const X = this.anim.ex, exact = !!this.anim.clip?.exact;
    if (this.armed) {
      if (this.rig.weapon) this.rig.weapon.rotation.z = X.r;
      if (this.rig.off && this.weapon === "axes") this.rig.off.rotation.z = X.rl;
    }
    const twoHand = !!WEAPON_INFO[this.weapon].grip && this.armed && this.stowT < 0 && !this.dead && (!exact || X.g > 0.5);
    const bow = this.weapon === "bow";
    this.art.handR = this.armed ? (bow ? "fist" : "grip") : "relax";
    this.art.handL = twoHand || (bow && this.armed) ? "grip" : this.armed ? "fist" : "relax";
    if (exact) {
      // mão livre: aberta na magia, apontando na marca… no arco, a que puxa segura a corda. Só vale sem nada na mão
      const c = this.anim.clip!;
      if (c.mL && !twoHand && !bow && this.weapon !== "axes" && !(MAIN_OF[this.weapon] === "sword")) this.art.handL = c.mL;
      if (c.mR && (bow || !this.armed)) this.art.handR = c.mR;
    }
    this.live += ((!moving && !this.action && !this.dead && !this.sat ? (combat ? 1.25 : 0.85) : 0) - this.live) * Math.min(1, dt * 6);
    // correndo em curva, o corpo deita pra dentro dela
    this.bank += ((moving ? THREE.MathUtils.clamp(-turn / Math.max(dt, 1e-3), -7, 7) * 0.035 : 0) - this.bank) * Math.min(1, dt * 7);
    if (Math.abs(this.bank) > 0.003) this.rig.bones.spine.quaternion.multiply(BANK.setFromAxisAngle(AXZ, this.bank));
    this.art.tight += ((exact && this.action ? 1 : 0) - this.art.tight) * Math.min(1, dt * 20);
    this.art.preUpdate(dt, this.live);
    const g = this.rig.group;
    g.position.copy(pos);
    g.rotation.set(0, this.facing + spin, 0, "XYZ"); // em pé pra conta de osso, capa e mão…
    if (X.vira) {
      // cambalhota: roda em volta do quadril
      const a = X.vira * (Math.PI / 180), y = (0.8 + this.anim.outH) * HERO_SCALE;
      g.rotateX(a);
      g.position.add(new THREE.Vector3(0, y, 0).sub(new THREE.Vector3(0, y, 0).applyQuaternion(g.quaternion)));
    }
    g.updateMatrixWorld(true);
    this.art.postUpdate(dt);
    this.aim(dt);
    if (this.armed && this.action && !this.anim.clip?.crava) this.ground();
    this.grip(dt, twoHand);
    this.orb(dt);
    this.corda(exact && X.corda > 0.5 && !!this.action);
    this.cape.update(dt, this.facing + spin, moving ? Math.min(6, speed) : 0, 0, THREE.MathUtils.clamp(turn / Math.max(dt, 1e-3), -6, 6), this.dead ? 1 : 0);
    this.lean += ((this.dead ? 0 : LEAN) - this.lean) * Math.min(1, dt * 8);
    if (!X.vira) g.rotation.x = -this.lean; // …e inclinado só na hora de desenhar
    this.rig.face?.update(dt, combat ? "angry" : "neutral");
    this.flashT = Math.max(0, this.flashT - dt);
    const m = this.rig.material as THREE.MeshToonMaterial;
    m.emissive.copy(this.flashC).multiplyScalar(this.flashT > 0 ? Math.min(0.6, this.flashT * 5) : 0);
  }

  // golpeando enquanto anda: as pernas seguem na passada e só o tronco faz o golpe
  private legW = 0;
  private stride(dt: number, moving: boolean, speed: number) {
    const on = moving && !!this.action && !!this.anim.clip?.exact;
    this.legW += ((on ? 1 : 0) - this.legW) * Math.min(1, dt * 14);
    if (this.legW < 0.02) return;
    this.legs.play(RUN[this.weapon], 0, THREE.MathUtils.clamp(speed / 5.4, 0.62, 1.15), false);
    this.legs.update(dt);
    const B = this.rig.bones, w = this.legW, was = B.hips.quaternion.clone();
    // o quadril mira pra frente; o que o golpe pedia dele passa pra cintura
    B.hips.quaternion.slerp(this.legs.out[BONE_IDX.hips], w * 0.7);
    B.spine.quaternion.premultiply(was.premultiply(B.hips.quaternion.clone().invert()));
    B.hips.position.set(B.hips.position.x * (1 - w), THREE.MathUtils.lerp(B.hips.position.y, 0.752 + this.legs.outH, w), B.hips.position.z * (1 - w));
    for (const b of LEGS) B[b].quaternion.slerp(this.legs.out[BONE_IDX[b]], w);
  }

  private stow(dt: number) {
    if (this.stowT < 0) return;
    const was = this.stowT;
    this.stowT += dt;
    if (was < 0.33 && this.stowT >= 0.33) {
      this.armed = false;
      this.rig.stow(true);
    }
    this.over.update(dt);
    const w = THREE.MathUtils.smoothstep(this.stowT, 0, 0.14) * (1 - THREE.MathUtils.smoothstep(this.stowT, 0.42, 0.62));
    for (const b of ["chest", "head", "clavicleR", "upperArmR", "foreArmR", "handR", "clavicleL", "upperArmL", "foreArmL"] as const) this.rig.bones[b].quaternion.slerp(this.over.out[BONE_IDX[b]], w);
    if (this.stowT > 0.62) this.stowT = -1;
  }

  // corda puxada e flecha encaixada, do nock até a frente do arco
  private nock: THREE.Group | null = null;
  private corda(on: boolean) {
    const w = this.rig.weapon, g = this.rig.group;
    if (this.weapon !== "bow" || !w || !on) return void (this.nock && (this.nock.visible = false));
    if (!this.nock) {
      const line = new THREE.MeshBasicMaterial({ color: "#f4ecd8" }), cyl = new THREE.CylinderGeometry(0.006, 0.006, 1, 5).rotateX(Math.PI / 2).translate(0, 0, 0.5);
      this.nock = new THREE.Group();
      this.nock.add(new THREE.Mesh(cyl, line), new THREE.Mesh(cyl, line), new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1, 6).rotateX(Math.PI / 2).translate(0, 0, 0.5), new THREE.MeshBasicMaterial({ color: "#b98a52" })), new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.09, 4).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#d8e0ea" })));
      this.nock.traverse((o) => (o.layers.mask = this.rig.mesh.layers.mask));
      g.add(this.nock);
    }
    this.nock.visible = w.visible;
    w.geometry.boundingBox ?? w.geometry.computeBoundingBox();
    const L = Math.min(0.5, w.geometry.boundingBox!.max.z * 0.97), P = (o: THREE.Object3D, x: number, y: number, z: number) => g.worldToLocal(o.localToWorld(new THREE.Vector3(x, y, z)));
    const hand = P(this.rig.bones.handR, 0, -0.07, 0), front = P(w, 0, -0.09, 0);
    const put = (m: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) => {
      m.position.copy(a);
      m.quaternion.setFromUnitVectors(AXZ, b.clone().sub(a).normalize());
      m.scale.z = a.distanceTo(b);
    };
    const [up, dn, shaft, head] = this.nock.children, tip = front.clone().sub(hand).setLength(0.66).add(hand);
    put(up, P(w, 0, 0, L), hand), put(dn, P(w, 0, 0, -L), hand), put(shaft, hand, tip);
    head.position.copy(tip), head.quaternion.copy(shaft.quaternion);
  }

  // orbe da varinha: boia sobre a palma na luta e do lado do ombro fora dela
  private orbT = 0;
  private orb(dt: number) {
    const o = this.rig.off, g = this.rig.group;
    if (!o || this.weapon !== "wand") return;
    this.orbT += dt;
    const p = new THREE.Vector3();
    if (this.dead) p.set(0.5, 0.1, 0.2);
    else if (this.armed) g.worldToLocal(this.rig.bones.handL.getWorldPosition(p)).add(new THREE.Vector3(0.02, 0.2, 0.05));
    else p.set(0.4, 1.12, -0.06);
    p.y += Math.sin(this.orbT * 2.4) * 0.025;
    o.position.lerp(p, o.position.lengthSq() < 0.01 ? 1 : 1 - Math.exp(-14 * dt));
    o.rotation.y = this.orbT * 0.9;
  }

  // correndo com o montante sacado: a lâmina descansa no ombro
  private aim(dt: number) {
    const on = this.armed && this.anim.clip === GAIT.jogGs;
    this.aimW += ((on ? 1 : 0) - this.aimW) * (1 - Math.exp(-13 * dt));
    if (this.aimW < 0.02) return;
    const B = this.rig.bones;
    B.foreArmR2.updateWorldMatrix(true, false);
    const cq = this.rig.group.getWorldQuaternion(new THREE.Quaternion());
    const z = new THREE.Vector3(-0.1, 0.46, -0.88).normalize().applyQuaternion(cq);
    const x = new THREE.Vector3(1, 0, 0.1).applyQuaternion(cq);
    x.addScaledVector(z, -x.dot(z)).normalize();
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, new THREE.Vector3().crossVectors(z, x), z));
    q.premultiply(B.foreArmR2.getWorldQuaternion(new THREE.Quaternion()).invert());
    B.handR.quaternion.slerp(q, this.aimW);
    B.handR.updateMatrixWorld(true);
  }

  // a arma bate no chão e para: se a ponta passaria da terra, o punho gira até ela encostar
  private ground() {
    const w = this.rig.weapon, tip = WEAPON_INFO[this.weapon].tip, B = this.rig.bones;
    if (!w || tip[2] < 0.5) return; // arco, besta e varinha não batem no chão
    const T = w.localToWorld(new THREE.Vector3(0, 0, tip[2] * 1.05)), H = B.handR.getWorldPosition(new THREE.Vector3()), floor = this.rig.group.position.y + 0.07;
    if (T.y >= floor) return;
    const d = T.clone().sub(H), L = d.length(), y = THREE.MathUtils.clamp((floor - H.y) / L, -0.98, 0.98);
    // passou do prumo (a ponta iria pra trás por baixo da terra): fica cravada à frente do corpo
    const fx = Math.sin(this.facing), fz = Math.cos(this.facing), go = d.x * fx + d.z * fz, need = L * 0.45;
    if (go < need) (d.x += fx * (need - go)), (d.z += fz * (need - go));
    const n = new THREE.Vector3(d.x, 0, d.z).normalize().multiplyScalar(Math.sqrt(1 - y * y)).setY(y);
    const q = new THREE.Quaternion().setFromUnitVectors(T.sub(H).normalize(), n), pq = B.handR.parent!.getWorldQuaternion(new THREE.Quaternion());
    B.handR.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq));
    B.handR.updateMatrixWorld(true);
  }

  // mão esquerda no cabo (IK de 2 ossos)
  private grip(dt: number, on: boolean) {
    this.ikW += ((on ? 1 : 0) - this.ikW) * (1 - Math.exp(-16 * dt));
    const info = WEAPON_INFO[this.weapon];
    if (!info.grip || this.ikW < 0.02 || !this.rig.weapon) return;
    const B = this.rig.bones, up = B.upperArmL, fore = B.foreArmL;
    const target = this.rig.weapon.localToWorld(new THREE.Vector3(...info.grip));
    const S = up.getWorldPosition(new THREE.Vector3());
    const a = ARM_UPPER * HERO_SCALE, b = ARM_LOWER * HERO_SCALE;
    const n = target.clone().sub(S);
    const d = THREE.MathUtils.clamp(n.length(), 0.08, a + b - 0.005);
    n.normalize();
    const cosA = THREE.MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
    const pole = new THREE.Vector3(0.7, -1, -0.3).applyQuaternion(this.rig.group.quaternion).normalize();
    const perp = pole.sub(n.clone().multiplyScalar(pole.dot(n))).normalize();
    const elbow = S.clone().addScaledVector(n, a * cosA).addScaledVector(perp, a * sinA);
    const down = new THREE.Vector3(0, -1, 0);
    const pq = up.parent!.getWorldQuaternion(new THREE.Quaternion()).invert();
    up.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(down, elbow.sub(S).normalize().applyQuaternion(pq)), this.ikW);
    up.updateMatrixWorld(true);
    const E = fore.getWorldPosition(new THREE.Vector3());
    const pq2 = fore.parent!.getWorldQuaternion(new THREE.Quaternion()).invert();
    fore.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(down, target.sub(E).normalize().applyQuaternion(pq2)), this.ikW);
    fore.updateMatrixWorld(true);
  }
}

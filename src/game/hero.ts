import * as THREE from "three";
import { ESTANDARTE, MANGUAL } from "./armas-maos";
import { Animator, BONE_IDX, type Clip } from "./anim";
import { Articulation, HERO_SPRINGS } from "./articulation";
import { CLIPS } from "./clips";
import { GAIT } from "./gait";
import { esculpir } from "./escultor";
import { faceLook, type Appearance, type Equipment } from "./gear";
import { AUTOS, correr, coreo, DESCANSOS, guarda, vida } from "./coreos";
import { CapeWind } from "./jiggle";
import { LEAN, turnTo } from "./stance";
import { ARM_LOWER, ARM_UPPER, EMPTY_PARTS, MAIN_OF, Rig, WEAPON_INFO, canStow, PARES, tipoEsq, type WeaponId } from "./rig";

// Personagem no mundo de quadrados: só a aparência. A regra diz onde ele está, pra onde olha e
// quando bate; aqui a passada, os golpes, a arma guardada fora de combate e a capa.

export const HERO_SCALE = 1.08;
// proporção de desenho animado: cabeça, mão e pé maiores leem melhor na câmera de cima
export function stocky(B: Record<string, THREE.Bone>) {
  B.head.scale.setScalar(1.27);
  for (const b of ["handL", "handR"]) B[b].scale.setScalar(1.12);
}
// andando com a arma na mão
// espada, montante e as parecidas têm corrida própria; as outras levam a guarda e as pernas da corrida
const RUN: Partial<Record<WeaponId, Clip>> = { greatsword: GAIT.jogGs, sword: GAIT.jogSh, katana: GAIT.jogGs, mace: GAIT.jogSh, longsword: GAIT.jogSh, warhammer: GAIT.jogGs, halberd: GAIT.jogGs, club: GAIT.jogGs };
const HIP = new Set<WeaponId>(["sword", "katana", "mace", "wand", "bell", "flute", "daggers", "claws", "longsword", "shortsword", "flail", "handbows", "maracas", "scepter"]); // guardadas na cintura

const LEGS = ["thighL", "shinL", "footL", "toeL", "thighR", "shinR", "footR", "toeR"] as const;
const BANK = new THREE.Quaternion(), AXZ = new THREE.Vector3(0, 0, 1), AXX = new THREE.Vector3(1, 0, 0), AXY = new THREE.Vector3(0, 1, 0), UP = new THREE.Vector3(0, 1, 0);

const TAMPO_Q = new THREE.Quaternion(), TAMPO_N = new THREE.Vector3();
const GIRA = new Set(["giro", "redemoinho", "furacao"]);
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
  // atacar correndo pra outro lado: o corpo olha pro alvo enquanto dura o golpe, e as pernas seguem na direção da corrida (de costas, se for pra trás)
  private olha: number | null = null;
  private rumo = 0; // quanto a corrida está virada em relação ao corpo
  private action: { t: number; dur: number; leve?: boolean; gira?: boolean } | null = null; // leve: descanso ou gesto, larga na hora se precisar · gira: ciclone, que segue inteiro mesmo andando
  private swingN = 0;
  private bareT = 0; // escudo ou machado voando: some da mão até voltar
  private sat = 0; // 0 em pé · 1 sentando · 2 sentado
  private armed = false;
  private stowT = -1;
  private over = new Animator(this.rig.bones, true);
  private legs = new Animator(this.rig.bones, true);
  private ikW = 0;
  private aimW = 0;
  private idleT = 0;
  quieto = false; // sem gesto de descanso: a foto de perto não pode perder a cabeça de quadro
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
    this.rig.setShield(shield);
    this.rig.stow(!this.armed && canStow(id), eq.back ? 0.075 : 0);
  }

  private draw() {
    this.armed = true;
    this.stowT = -1;
    this.rig.stow(false);
  }
  // a esquerda está ocupada: escudo no braço, a adaga de aparar ou a lanterna na mão
  private get segura() { return !!this.rig.shield || tipoEsq(this.rig.shieldVariant) === 7; }
  // comprimento da arma até a ponta, e a velocidade dela agora (m/s; 0 fora de golpe)
  get tip() {
    return WEAPON_INFO[this.weapon].tip[2] || 0.5;
  }
  get tipSpeed() {
    return this.action && this.action.t > 0.09 && this.anim.clip?.exact ? this.anim.ex.vel * this.anim.speed : 0;
  }
  // golpe coreografado; `hit` = quando a regra diz que ele acerta (acelera ou segura o gesto pra bater junto)
  private dance(id: string, speed = 1) {
    const c = coreo(id, this.weapon);
    if (!c) return false;
    this.draw();
    this.idleT = 0;
    this.anim.play(c, 0.05, speed);
    this.action = { t: 0, dur: c.dur / speed, gira: GIRA.has(id) };
    return true;
  }
  golpe: string | undefined; // habilidade em curso (cor do rastro)
  get busy() {
    return !!this.action;
  }
  swing(spell?: string, speed = 1, lado: number | null = null) {
    this.olha = lado;
    this.golpe = spell;
    this.sat = 0;
    this.rig.face?.flash("angry", 0.7);
    const l = AUTOS[this.weapon];
    if (!spell || !this.dance(spell, speed)) this.dance(l[this.swingN++ % l.length]);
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
  // gesto ou reação de coreo-vida.ts; não interrompe golpe nem quem está sentado
  private folga = 0; // tempo até poder se abalar de novo
  gesto(id: string, fade = 0.09, leve = false) {
    if (this.dead || this.sat || (this.action && !this.action.leve)) return false;
    const c = vida(id, this.weapon, !this.armed);
    if (!c) return false;
    this.anim.play(c, fade);
    this.idleT = 0;
    this.action = { t: 0, dur: c.dur, leve };
    return true;
  }
  // `de`: de onde veio (mundo; null = da frente) · `forte`: passa de um pedaço da vida
  hurt(de: THREE.Vector3 | null = null, forte = false) {
    this.empurra(de, forte ? 1.5 : 0.9);
    if (forte && this.folga <= 0 && !this.andando && this.gesto(Math.random() < 0.5 ? "tranco" : "tranco2", 0.03)) this.folga = 1.4;
    this.flashT = 0.12;
    this.flashC.set("#ff2a1a");
    this.rig.face?.flash("hurt", 0.4);
  }
  // o corpo cede pra longe de quem bateu
  empurra(de: THREE.Vector3 | null, k: number) {
    const d = de ? this.last.clone().sub(de).setY(0) : new THREE.Vector3(-Math.sin(this.facing), 0, -Math.cos(this.facing));
    if (d.lengthSq() < 1e-4) return;
    this.art.impulso(d.normalize().applyAxisAngle(UP, (Math.random() - 0.5) * 0.9), k);
  }
  esquiva() {
    if (this.andando || !this.gesto(Math.random() < 0.5 ? "esquiva" : "esquiva2", 0.03)) this.empurra(null, 0.7);
  }
  apara(de: THREE.Vector3 | null = null) {
    if (this.andando || !this.armed || !this.gesto("apara", 0.03)) this.empurra(de, 0.6);
  }
  glow(color: string) {
    this.flashT = 0.3;
    this.flashC.set(color);
  }
  die() {
    this.dead = true;
    this.action = null;
    // três jeitos de cair: de lado, de joelhos e de costas
    const q = Math.floor(Math.random() * 3);
    this.anim.play(q ? vida(q === 1 ? "joelhos" : "costas", this.weapon)! : CLIPS.die, 0.06);
    this.rig.face?.flash("hurt", 99);
  }
  revive() {
    this.dead = false;
    this.anim.play(CLIPS.respawn, 0);
    this.action = { t: 0, dur: CLIPS.respawn.dur };
    this.rig.face?.flash("neutral", 0.1);
  }

  // ferramenta de coleta na mão (null: guarda no cinto)
  private ferr: THREE.Mesh | null = null;
  ferramenta(g: THREE.BufferGeometry | null, giro = 0) {
    if ((this.ferr?.geometry ?? null) === g) return;
    this.ferr?.removeFromParent();
    this.ferr = g && new THREE.Mesh(g, this.rig.weaponMaterial);
    if (!this.ferr) return;
    this.ferr.castShadow = true;
    this.ferr.layers.mask = this.rig.mesh.layers.mask;
    this.ferr.position.set(0, -0.06, 0.01);
    this.ferr.rotation.z = giro; // vira o cabo na mão até a ponta olhar pra onde o golpe vai
    this.rig.bones.handR.add(this.ferr);
  }
  // ponto do cabo da ferramenta, no mundo (de onde sai a linha da vara)
  ponta(z: number) {
    if (!this.ferr) return null;
    this.rig.group.updateMatrixWorld(true);
    return this.ferr.localToWorld(new THREE.Vector3(0, -0.1, z));
  }
  // a animação passou por este instante agora?
  private andando = false;
  private ultimo = ""; // descanso anterior, pra não repetir
  private arranco = 0;
  private antesT = 0;
  passou(t: number) {
    return this.antesT < t && this.anim.time >= t;
  }
  update(dt: number, pos: THREE.Vector3, facing: number, moving: boolean, combat: boolean, chan: string | false = false) {
    const sit = chan === "descansar";
    const speed = this.last.distanceTo(pos) / Math.max(dt, 1e-3);
    this.bareT = Math.max(0, this.bareT - dt);
    const thrown = MAIN_OF[this.weapon] === "axe" ? this.rig.weapon : this.rig.shield ?? (MAIN_OF[this.weapon] === "sword" ? this.rig.weapon : null);
    if (thrown) thrown.visible = this.bareT <= 0;
    this.last.copy(pos);
    // vira pra direção exata do passo (diagonal também), num giro macio: travar em 4 lados fazia
    // o corpo andar de lado e dar tranco a cada curva do caminho
    if (!this.action || this.action.leve || this.dead) this.olha = null;
    const corre = facing; if (this.olha !== null) facing = this.olha;
    const falta = Math.abs(turnTo(this.facing, facing, 1)), turn = turnTo(this.facing, facing, dt * (this.olha !== null ? 26 : 15));
    this.facing += turn;
    this.rumo = moving && this.olha !== null ? turnTo(this.facing, corre, 1) : 0;
    if (!this.dead) {
      if (combat && !this.armed) {
        this.draw();
        if (this.action?.leve) this.action = null; // largou o descanso pra lutar
      }
      if (!combat && this.armed && this.stowT < 0 && !this.action) {
        this.stowT = 0;
        this.over.play(HIP.has(this.weapon) ? GAIT.stowHip : GAIT.stowBack, 0);
      }
      if (this.action) {
        const a = this.action;
        a.t += dt;
        if (a.t >= a.dur || (moving && !a.gira && (a.leve || a.t > 0.42))) this.action = null;
      }
      const parado = chan === "montaria" || chan === "sela" || (chan && chan.startsWith("colher")) ? CLIPS[chan] : chan && !sit && !moving ? coreo(chan, this.weapon) : null;
      if (parado) {
        // primeiros socorros, retorno: o gesto se repete enquanto dura
        this.action = null;
        this.anim.play(parado, 0.25, 1, false);
        this.idleT = 0;
      } else if (sit && !moving) {
        if (!this.sat) this.sat = 1;
        if (this.sat === 1) {
          this.action = null;
          this.anim.play(CLIPS.sitDown, 0.12);
          this.action = { t: 0, dur: CLIPS.sitDown.dur };
          this.sat = 2;
        } else if (!this.action) this.anim.play(CLIPS.sit, 0.15, 1, false);
      } else if (this.sat) {
        this.sat = 0;
        this.action = null;
        if (!moving && !combat) (this.anim.play(CLIPS.standUp, 0.1), (this.action = { t: 0, dur: CLIPS.standUp.dur }));
      }
      if (this.quieto && this.action?.leve) this.action = null;
      if (!parado && !this.action && !this.sat) {
        const stowed = !this.armed && canStow(this.weapon);
        if (moving) {
          this.anim.play(stowed ? GAIT.jog : RUN[this.weapon] ?? correr(this.weapon), 0.12, THREE.MathUtils.clamp(speed / 5.4, 0.62, 1.15), false);
          this.idleT = 0;
          if (!this.andando) this.arranco = 1;
          this.ran += dt;
        } else {
          // parou de correr: planta o pé, o corpo passa um pouco e volta
          if (this.ran > 0.55 && stowed) (this.anim.play(GAIT.halt, 0.09), (this.action = { t: 0, dur: GAIT.halt.dur, leve: true }));
          else if (this.ran > 0.55) this.gesto("freia", 0.07, true);
          else if (falta > 1.1 && !this.action) this.gesto("vira", 0.05, true); // virou no lugar: troca os pés
          const settle = !!this.action;
          this.ran = 0;
          if (!settle) {
          this.idleT += dt;
          const rest = stowed ? GAIT.rest : guarda(this.weapon);
          if (this.idleT > this.pausa && !this.quieto) this.descansa(stowed);
          else this.anim.play(rest, 0.22, 1, false);
          }
        }
      }
    }
    this.andando = moving;
    this.folga -= dt;
    this.antesT = this.anim.time;
    this.anim.update(dt);
    // largada: o tronco vai na frente dos pés, e a passada alcança
    this.arranco = Math.max(0, this.arranco - dt * 3.6);
    if (this.arranco > 0.01) this.rig.bones.spine.quaternion.multiply(BANK.setFromAxisAngle(AXX, 0.3 * Math.sin(Math.sqrt(this.arranco) * Math.PI)));
    this.stride(dt, moving, speed);
    this.stow(dt);
    const X = this.anim.ex, exact = !!this.anim.clip?.exact;
    if (this.armed) {
      if (this.rig.weapon) this.rig.weapon.rotation.z = X.r;
      if (this.rig.off && PARES.has(this.weapon)) this.rig.off.rotation.z = X.rl;
    }
    const twoHand = !!WEAPON_INFO[this.weapon].grip && this.armed && this.stowT < 0 && !this.dead && (!exact || X.g > 0.5);
    const bow = this.weapon === "bow", lute = this.weapon === "lute" && this.armed;
    if (lute) this.alaude();
    this.art.handR = this.ferr && !this.armed ? "grip" : lute ? "relax" : this.armed ? (bow ? "fist" : "grip") : "relax";
    if (this.ferr) this.ferr.visible = !this.armed;
    this.art.handL = twoHand || lute || (bow && this.armed) ? "grip" : this.armed ? "fist" : "relax";
    if (exact) {
      // mão livre: aberta na magia, apontando na marca… no arco, a que puxa segura a corda. Só vale sem nada na mão
      const c = this.anim.clip!;
      if (c.mL && !twoHand && !bow && !lute && !PARES.has(this.weapon) && !this.segura) this.art.handL = c.mL;
      if (c.mR && (bow || lute || !this.armed)) this.art.handR = c.mR;
      if (c.mL && !this.armed) this.art.handL = c.mL;
    }
    this.live += ((!moving && !this.action && !this.dead && !this.sat ? (combat ? 1.25 : 0.85) : 0) - this.live) * Math.min(1, dt * 6);
    // correndo em curva, o corpo deita pra dentro dela
    this.bank += ((moving && this.olha === null ? THREE.MathUtils.clamp(-turn / Math.max(dt, 1e-3), -7, 7) * 0.035 : 0) - this.bank) * Math.min(1, dt * 7);
    if (Math.abs(this.bank) > 0.003) this.rig.bones.spine.quaternion.multiply(BANK.setFromAxisAngle(AXZ, this.bank));
    this.art.tight += ((exact && this.action ? 1 : 0) - this.art.tight) * Math.min(1, dt * 20);
    this.art.preUpdate(dt, this.live);
    const g = this.rig.group;
    g.position.copy(pos);
    g.rotation.set(0, this.facing, 0, "XYZ"); // em pé pra conta de osso, capa e mão…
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
    this.cape.update(dt, this.facing, chan === "montaria" ? 5 : moving || chan === "sela" ? Math.min(6, speed) : 0, 0, THREE.MathUtils.clamp(turn / Math.max(dt, 1e-3), -6, 6), this.dead ? 1 : 0);
    this.lean += ((this.dead ? 0 : LEAN) - this.lean) * Math.min(1, dt * 8);
    if (!X.vira) g.rotation.x = -this.lean; // …e inclinado só na hora de desenhar
    this.rig.face?.update(dt, combat ? "angry" : "neutral");
    this.flashT = Math.max(0, this.flashT - dt);
    const m = this.rig.material as THREE.MeshToonMaterial;
    m.emissive.copy(this.flashC).multiplyScalar(this.flashT > 0 ? Math.min(0.6, this.flashT * 5) : 0);
  }

  // parado há um tempo: em paz, um descanso qualquer ou o jeito da classe; de arma na mão, o floreio dela
  private pausa = 6;
  private descansa(stowed: boolean) {
    this.pausa = (stowed ? 6 : 7) + Math.random() * 6;
    if (!stowed) return void this.gesto("floreio", 0.2, true);
    const l = [...DESCANSOS, "jeito", "jeito", "jeito", "restHips", "restRoll"].filter((q) => q !== this.ultimo), id = (this.ultimo = l[Math.floor(Math.random() * l.length)]);
    if (!GAIT[id]) return void this.gesto(id, 0.3, true);
    this.anim.play(GAIT[id], 0.2);
    this.idleT = 0;
    this.action = { t: 0, dur: GAIT[id].dur, leve: true };
  }

  // golpeando enquanto anda: as pernas seguem na passada e só o tronco faz o golpe
  private legW = 0;
  private stride(dt: number, moving: boolean, speed: number) {
    const run = !this.action && !RUN[this.weapon] && this.anim.clip === correr(this.weapon), on = moving && !!this.anim.clip?.exact && !this.action?.gira /* no ciclone o corpo inteiro roda, e os pés vão junto */ && (!!this.action || run);
    if (run) this.legW = 1;
    else this.legW += ((on ? 1 : 0) - this.legW) * Math.min(1, dt * 14);
    if (this.legW < 0.02) return;
    // correndo pra um lado e batendo pro outro: até uns 100 graus as pernas vão de frente, viradas; dali em diante, passada de costas
    const costas = Math.abs(this.rumo) > 1.75, gira = THREE.MathUtils.clamp(costas ? this.rumo - Math.sign(this.rumo) * Math.PI : this.rumo, -1.35, 1.35);
    this.legs.play(RUN[this.weapon] ?? GAIT.jog, 0, THREE.MathUtils.clamp(speed / 5.4, 0.62, 1.15) * (costas ? -1 : 1), false);
    if (run) this.legs.time = this.anim.time;
    this.legs.update(run ? 0 : dt);
    const B = this.rig.bones, w = this.legW, was = B.hips.quaternion.clone();
    // o quadril mira pra frente; o que o golpe pedia dele passa pra cintura
    const quadril = this.legs.out[BONE_IDX.hips]; if (gira) quadril.premultiply(BANK.setFromAxisAngle(AXY, gira));
    B.hips.quaternion.slerp(quadril, run ? 1 : gira ? w : w * 0.7);
    if (!run) B.spine.quaternion.premultiply(was.premultiply(B.hips.quaternion.clone().invert()));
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

  // o alaúde roda em volta do próprio braço até o tampo olhar pra frente, um pouco pra cima
  private alaude() {
    const w = this.rig.weapon;
    if (!w) return;
    this.rig.group.updateMatrixWorld(true);
    w.parent!.getWorldQuaternion(TAMPO_Q).invert();
    TAMPO_N.set(0, 0.34, 1).applyQuaternion(this.rig.group.quaternion).applyQuaternion(TAMPO_Q);
    w.rotation.set(0, 0, Math.atan2(-TAMPO_N.x, TAMPO_N.y));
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

  // ---- o que não fica preso num osso
  private orbT = 0;
  private orb(dt: number) {
    const o = this.rig.off, B = this.rig.bones, g = this.rig.group, k = tipoEsq(this.rig.shieldVariant);
    this.orbT += dt;
    if (!o) return;
    if (this.weapon === "flail") return this.mangual(dt);
    if (this.weapon === "banner") return this.pano(o, dt);
    if (o.parent !== g) return; // a segunda arma vai na mão
    const p = new THREE.Vector3(), t = this.orbT;
    if (k === 7) { // LANTERNA: pende a prumo da mão esquerda (ou do cinto), com o balanço de quem anda
      (this.armed && !this.dead ? B.handL : B.hips).localToWorld(p.set(...((this.armed && !this.dead ? [0, -0.07, 0.01] : [0.25, 0.0, 0.05]) as [number, number, number])));
      g.worldToLocal(p); if (this.dead) p.set(0.45, 0.34, 0.2);
      const v = this.lantV.subVectors(p, this.lantP).divideScalar(Math.max(dt, 1e-3)); this.lantP.copy(p);
      this.pende.x += (THREE.MathUtils.clamp(-v.z * 0.22, -0.6, 0.6) - this.pende.x) * Math.min(1, dt * 7), this.pende.y += (THREE.MathUtils.clamp(v.x * 0.22, -0.6, 0.6) - this.pende.y) * Math.min(1, dt * 7);
      o.position.copy(p), o.rotation.set(this.pende.x + Math.sin(t * 2.1) * 0.035 - (this.dead ? 1.3 : 0), 0, this.pende.y + Math.sin(t * 1.6) * 0.03);
      return;
    }
    // ORBE, LIVRO, TOMO, RELICÁRIO: boiam sobre a palma na luta, e do lado do ombro fora dela
    if (this.dead) p.set(0.5, 0.1, 0.2);
    else if (this.armed) g.worldToLocal(B.handL.getWorldPosition(p)).add(new THREE.Vector3(0.02, 0.2, 0.05));
    else p.set(0.4, 1.12, -0.06);
    p.y += Math.sin(t * 2.4) * 0.025;
    o.position.lerp(p, o.position.lengthSq() < 0.01 ? 1 : 1 - Math.exp(-14 * dt));
    if (k === 6) o.rotation.set(Math.sin(t * 1.3) * 0.05, this.armed ? t * 0.5 : -0.5, 0); // o relicário gira devagar, mostrando as janelas
    else if (k === 3 || (k < 0 && this.weapon === "wand")) o.rotation.y = t * 0.9;
    else o.rotation.set(0.42 + Math.sin(t * 1.7) * 0.05, this.armed ? 0.25 : -0.5, Math.sin(t * 1.1) * 0.06); // o livro fica aberto pra quem lê
  }
  private lantP = new THREE.Vector3(); private lantV = new THREE.Vector3(); private pende = new THREE.Vector2();

  // MANGUAL: a bola é um peso na ponta de uma corda. Cai, balança, e no golpe a força da mão joga ela pra longe. Contas no mundo, e só no fim volta pro corpo
  private bola = new THREE.Vector3(0, -99, 0); private bolaV = new THREE.Vector3();
  private mangual(dt: number) {
    const w = this.rig.weapon, o = this.rig.off!, c = this.rig.corrente, g = this.rig.group;
    if (!w || !c) return;
    const guardado = !this.armed, L = (guardado ? 0.15 : MANGUAL.corda) * g.scale.x, boca = w.localToWorld(new THREE.Vector3(0, 0, MANGUAL.boca)), chao = g.position.y + 0.1 * g.scale.x;
    if (this.bola.distanceToSquared(boca) > 9) this.bola.copy(boca).y -= L, this.bolaV.set(0, 0, 0);
    for (let n = Math.max(1, Math.min(4, Math.ceil(dt / 0.012))), h = dt / n; n--; ) {
      const era = this.bola.clone();
      this.bolaV.y -= 16 * h, this.bolaV.multiplyScalar(Math.exp(-(guardado ? 6 : 1.6) * h)), this.bola.addScaledVector(this.bolaV, h);
      const d = this.bola.clone().sub(boca), r = d.length();
      if (r > L) this.bola.copy(boca).addScaledVector(d, L / r);
      if (this.bola.y < chao) this.bola.y = chao;
      this.bolaV.subVectors(this.bola, era).divideScalar(Math.max(h, 1e-4)).clampLength(0, 16);
    }
    const a = g.worldToLocal(boca.clone()), b = g.worldToLocal(this.bola.clone()), d = b.clone().sub(a), r = Math.max(0.03, d.length());
    TAMPO_N.copy(d).divideScalar(r);
    c.position.copy(a), c.quaternion.setFromUnitVectors(AXZ, TAMPO_N), c.scale.set(1, 1, r);
    o.position.copy(b), o.quaternion.setFromUnitVectors(AXZ, TAMPO_N.negate());
  }
  // ESTANDARTE: o pano ondula e fica pra trás de quem corre. A malha é só deste corpo
  private panoDe: THREE.BufferGeometry | null = null; private panoG: THREE.BufferGeometry | null = null; private panoP = new THREE.Vector3(); private vento = 0;
  private pano(o: THREE.Mesh, dt: number) {
    if (o.geometry !== this.panoG) { if (!o.geometry.attributes.position.count) return; this.panoG?.dispose(), (this.panoDe = o.geometry), (this.panoG = o.geometry.clone()), (o.geometry = this.panoG); }
    const de = this.panoDe!.attributes.position, p = this.panoG!.attributes.position as THREE.BufferAttribute, onde = o.getWorldPosition(new THREE.Vector3()), v = Math.min(6, onde.distanceTo(this.panoP) / Math.max(dt, 1e-3)), t = this.orbT; this.panoP.copy(onde);
    this.vento += (Math.min(1, v / 3.5) - this.vento) * Math.min(1, dt * 5);
    for (let i = 0; i < p.count; i++) { const x = de.getX(i), z = de.getZ(i), q = (ESTANDARTE.z - z) / ESTANDARTE.alt; p.setY(i, de.getY(i) + q * ((0.02 + this.vento * 0.045) * Math.sin(t * (2.6 + this.vento * 5) - q * 4.2 + x * 7) - this.vento * 0.16 * q)); }
    p.needsUpdate = true;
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

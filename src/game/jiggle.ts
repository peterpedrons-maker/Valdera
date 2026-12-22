import * as THREE from "three";

// Cadeia de ossos com física Verlet no espaço do mundo (capa, penacho, tabardo).
// Cada osso tem um ponto de massa na sua ponta; o ponto sofre inércia, gravidade e uma mola
// que o puxa de volta pra direção de repouso, e depois o comprimento do osso é reimposto.
// Daí a rotação local do osso é recalculada pra apontar pro ponto simulado.
export interface JiggleOpts {
  // direção da ponta em repouso, no espaço local do osso
  restDir: THREE.Vector3;
  stiffness: number;
  damping: number;
  gravity: number;
  // quanto o pano acompanha o deslocamento do corpo (0 = fica todo pra trás; 1 = não sente a corrida)
  carry?: number;
  // restrição opcional (ex.: não atravessar o corpo), recebe a ponta em espaço de mundo
  constrain?: (p: THREE.Vector3, index: number) => void;
}

const _q = new THREE.Quaternion();
const _qp = new THREE.Quaternion();
const _head = new THREE.Vector3();
const _target = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _vel = new THREE.Vector3();

export class JiggleChain {
  private bones: THREE.Bone[];
  private lens: number[];
  private cur: THREE.Vector3[];
  private prev: THREE.Vector3[];
  private o: JiggleOpts;
  private acc = 0;
  private started = false;

  constructor(bones: THREE.Bone[], lens: number[], o: JiggleOpts) {
    this.bones = bones;
    this.lens = lens;
    this.o = o;
    this.cur = bones.map(() => new THREE.Vector3());
    this.prev = bones.map(() => new THREE.Vector3());
  }

  reset() {
    this.started = false;
  }

  update(dt: number) {
    if (!this.started) {
      this.snap();
      this.bones[0].getWorldPosition(this.rootPos);
      this.started = true;
      return;
    }
    // raiz da cadeia: posição do 1º osso e orientação do pai dele (matrizes já atualizadas)
    const first = this.bones[0];
    first.parent!.getWorldQuaternion(this.rootQ);
    first.getWorldPosition(this.rootNow);
    _vel.subVectors(this.rootNow, this.rootPos);
    if (_vel.lengthSq() > 4) {
      // teleporte: recomeça na pose de repouso
      this.rootPos.copy(this.rootNow);
      this.snap();
      return;
    }
    const k = this.o.carry ?? 0.6;
    this.rootPos.addScaledVector(_vel, k);
    for (let i = 0; i < this.cur.length; i++) {
      this.cur[i].addScaledVector(_vel, k);
      this.prev[i].addScaledVector(_vel, k);
    }
    // passos fixos: estável mesmo com quadros irregulares; a raiz anda aos poucos entre eles
    this.acc = Math.min(this.acc + dt, 0.05);
    const h = 1 / 120;
    let n = Math.floor(this.acc / h);
    this.acc -= n * h;
    for (; n > 0; n--) {
      this.rootPos.lerp(this.rootNow, 1 / n);
      this.step(h);
    }
    // o que faltou da raiz neste quadro
    _vel.subVectors(this.rootNow, this.rootPos);
    this.rootPos.copy(this.rootNow);
    if (_vel.lengthSq() > 1e-10)
      for (let i = 0; i < this.cur.length; i++) {
        this.cur[i].add(_vel);
        this.prev[i].add(_vel);
      }
    this.applyRotations();
  }

  private snap() {
    for (let i = 0; i < this.bones.length; i++) {
      const b = this.bones[i];
      b.quaternion.identity();
      b.updateMatrixWorld(true);
      b.getWorldPosition(_head);
      b.getWorldQuaternion(_q);
      this.cur[i].copy(_dir.copy(this.o.restDir).applyQuaternion(_q).multiplyScalar(this.lens[i]).add(_head));
      this.prev[i].copy(this.cur[i]);
    }
  }

  private rootQ = new THREE.Quaternion();
  private rootPos = new THREE.Vector3();
  private rootNow = new THREE.Vector3();

  private step(h: number) {
    const { stiffness, damping, gravity } = this.o;
    for (let i = 0; i < this.bones.length; i++) {
      // cabeça do osso = ponta simulada do anterior (ou a raiz real da cadeia)
      if (i === 0) _head.copy(this.rootPos);
      else _head.copy(this.cur[i - 1]);
      // direção de repouso: a do pai (raiz da cadeia ou o segmento simulado anterior)
      if (i === 0) _target.copy(this.o.restDir).applyQuaternion(this.rootQ);
      else _target.subVectors(this.cur[i - 1], i === 1 ? this.rootPos : this.cur[i - 2]).normalize();
      _target.multiplyScalar(this.lens[i]).add(_head);
      const c = this.cur[i];
      _vel.subVectors(c, this.prev[i]).multiplyScalar(damping);
      this.prev[i].copy(c);
      c.add(_vel);
      c.y -= gravity * h * h;
      c.lerp(_target, stiffness);
      if (this.o.constrain) {
        // o empurrão da colisão não pode virar velocidade (senão o pano ganha energia e embola)
        _vel.copy(c);
        this.o.constrain(c, i);
        this.prev[i].add(_vel.subVectors(c, _vel));
      }
      _dir.subVectors(c, _head);
      const len = _dir.length() || 1e-5;
      c.copy(_head).addScaledVector(_dir, this.lens[i] / len);
    }
  }

  private applyRotations() {
    // orientação de mundo vai sendo propagada pela cadeia sem recalcular a árvore inteira
    _qp.copy(this.rootQ);
    for (let i = 0; i < this.bones.length; i++) {
      const b = this.bones[i];
      const head = i === 0 ? this.rootPos : this.cur[i - 1];
      _dir.subVectors(this.cur[i], head).normalize().applyQuaternion(_q.copy(_qp).invert());
      b.quaternion.setFromUnitVectors(_target.copy(this.o.restDir).normalize(), _dir);
      _qp.multiply(b.quaternion);
    }
    this.bones[0].updateMatrixWorld(true);
  }
}

// Capa: em vez de partículas, cada segmento recebe um ângulo — quanto levanta pra trás (vento da
// corrida, queda), quanto balança pro lado (curva) e uma onda que desce da gola até a barra. O
// movimento passa de um segmento pro seguinte com atraso, como pano pesado, e a capa nunca fica
// mais colada que a linha das costas.
const LIFT = [0.5, 0.86, 1.05, 1.08, 0.98];
export class CapeWind {
  private lift: number[] = [];
  private side: number[] = [];
  private lv = 0;
  private sv = 0;
  private t = Math.random() * 9;
  private e = new THREE.Euler(0, 0, 0, "YXZ");
  private want = new THREE.Quaternion();
  private par = new THREE.Quaternion();
  private up = new THREE.Vector3();

  constructor(private edges: THREE.Bone[][]) {
    this.lift = edges[0].map(() => 0.05);
    this.side = edges[0].map(() => 0);
  }

  // `fwd` velocidade pra frente (m/s), `vy` vertical, `turn` giro (rad/s), `follow` 0..1 cola no
  // corpo (rolando, caído)
  update(dt: number, yaw: number, fwd: number, vy: number, turn: number, follow: number) {
    const sp = Math.abs(fwd);
    this.t += dt * (2.2 + sp * 1.25);
    const goal = THREE.MathUtils.clamp(0.05 + Math.max(0, fwd) * 0.082 - Math.max(-6, Math.min(0, vy)) * 0.1, 0.03, 1.25);
    const sGoal = THREE.MathUtils.clamp(turn * 0.055, -0.4, 0.4);
    const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n;
    for (let s = 0; s < n; s++) {
      this.lv += ((goal - this.lift[0]) * 55 - this.lv * 8.5) * h;
      this.sv += ((sGoal - this.side[0]) * 45 - this.sv * 6.5) * h;
      this.lift[0] += this.lv * h;
      this.side[0] += this.sv * h;
      const k = 1 - Math.exp(-13 * h);
      for (let i = 1; i < this.lift.length; i++) {
        this.lift[i] += (this.lift[i - 1] - this.lift[i]) * k;
        this.side[i] += (this.side[i - 1] - this.side[i]) * k;
      }
    }
    this.edges.forEach((bones, ed) => {
      const parent = bones[0].parent!;
      parent.getWorldQuaternion(this.par);
      // inclinação das costas pra frente: a capa acompanha pra não entrar no quadril
      this.up.set(0, 1, 0).applyQuaternion(this.par);
      const lean = Math.asin(THREE.MathUtils.clamp(this.up.x * Math.sin(yaw) + this.up.z * Math.cos(yaw), -1, 1));
      const amp = 0.018 + sp * 0.017;
      for (let i = 0; i < bones.length; i++) {
        const w = Math.sin(this.t - i * 0.95 + ed * 0.9) * amp * (0.35 + i * 0.28);
        const a = Math.max(this.lift[i] * LIFT[i] + w, lean + 0.03 + w * 0.3);
        const b = this.side[i] * (0.6 + i * 0.15) + Math.sin(this.t * 0.63 - i * 0.7 + ed) * amp * 0.45;
        this.want.setFromEuler(this.e.set(a, yaw, b));
        this.want.premultiply(this.par.invert());
        if (follow > 0) this.want.slerp(_q.identity(), follow);
        bones[i].quaternion.copy(this.want);
        // orientação de mundo deste segmento = pai do próximo
        this.par.invert().multiply(this.want);
      }
      bones[0].updateMatrixWorld(true);
    });
  }
}

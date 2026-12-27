import * as THREE from "three";

// =============================================================================
// Camada de articulação aplicada DEPOIS dos clipes, todo quadro:
//  1. coluna: a rotação do peito é dividida entre spine2 e chest (curva contínua);
//  2. ombro: a clavícula sobe/avança sozinha quando o braço passa da horizontal, e a
//     ombreira acompanha o braço só em parte (ombro "separado" do braço);
//  3. molas: braço, cotovelo, punho e cabeça seguem a pose com atraso amortecido em
//     espaço de MUNDO — quando o corpo gira ou golpeia, o antebraço e a mão "arrastam"
//     e passam um pouco do ponto antes de assentar (follow-through);
//  4. mãos: dedos e polegar fecham/abrem conforme a pose de mão pedida.
// =============================================================================

// ossos com segunda metade (X → X2)
const SPLIT = ["upperArmL", "upperArmR", "foreArmL", "foreArmR", "thighL", "thighR", "shinL", "shinR"];

export type HandPose = "fist" | "grip" | "relax" | "open" | "point" | "spread";
// [falange 1 dos dedos, falange 2, indicador 1, indicador 2, polegar] em graus de dobra
const HAND_POSES: Record<HandPose, [number, number, number, number, number]> = {
  fist: [95, 100, 90, 95, 55],
  grip: [80, 85, 72, 80, 45],
  relax: [28, 30, 18, 22, 12],
  open: [4, 4, 0, 0, -18],
  point: [95, 100, 0, 0, 50],
  spread: [-8, -4, -12, -6, -30],
};

interface SpringDef {
  bone: string;
  k: number; // rigidez (rad/s) — maior = segue mais rápido
  z: number; // amortecimento (<1 = passa do ponto e volta)
}

interface Spring {
  bone: THREE.Bone;
  k: number;
  z: number;
  cur: THREE.Quaternion; // orientação exibida (mundo)
  w: THREE.Vector3; // velocidade angular (mundo)
  init: boolean;
}

const DEG = Math.PI / 180;
const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const DOWN = new THREE.Vector3(0, -1, 0);
const qI = new THREE.Quaternion();
const qa = new THREE.Quaternion();
const qb = new THREE.Quaternion();
const qc = new THREE.Quaternion();
const qd = new THREE.Quaternion();
const va = new THREE.Vector3();

export interface ArticulationOptions {
  springs?: SpringDef[];
  fingers?: boolean;
  pads?: boolean;
  breathe?: number;
}

export const HERO_SPRINGS: SpringDef[] = [
  { bone: "spine", k: 46, z: 0.8 },
  { bone: "chest2", k: 34, z: 0.62 },
  { bone: "upperArmL", k: 60, z: 0.75 },
  { bone: "foreArmL", k: 42, z: 0.55 },
  { bone: "handL", k: 34, z: 0.45 },
  { bone: "upperArmR", k: 60, z: 0.75 },
  { bone: "foreArmR", k: 44, z: 0.58 },
  { bone: "handR", k: 38, z: 0.5 },
  { bone: "head", k: 26, z: 0.62 },
];

export const DUMMY_SPRINGS: SpringDef[] = [
  { bone: "foreArmL", k: 22, z: 0.35 },
  { bone: "handL", k: 18, z: 0.3 },
  { bone: "foreArmR", k: 22, z: 0.35 },
  { bone: "handR", k: 18, z: 0.3 },
  { bone: "head", k: 16, z: 0.32 },
];

export class Articulation {
  tight = 0; // golpe coreografado: as molas quase não atrasam, a pancada cai na hora certa
  handL: HandPose = "relax";
  handR: HandPose = "relax";
  private B: Record<string, THREE.Bone>;
  private springs: Spring[];
  private fingers: boolean;
  private pads: boolean;
  private breathe: number;
  private t = Math.random() * 10;
  private arco: Record<string, { q: THREE.Quaternion; f: number }> = {}; // o que cada membro fez no quadro anterior
  private curl = { L: [...HAND_POSES.relax], R: [...HAND_POSES.relax] };

  constructor(bones: Record<string, THREE.Bone>, opts: ArticulationOptions = {}) {
    this.B = bones;
    this.fingers = opts.fingers ?? false;
    this.pads = opts.pads ?? false;
    this.breathe = opts.breathe ?? 1;
    this.springs = (opts.springs ?? []).map((d) => ({
      bone: bones[d.bone],
      k: d.k,
      z: d.z,
      cur: new THREE.Quaternion(),
      w: new THREE.Vector3(),
      init: false,
    }));
  }

  // zera as molas (teleporte, troca brusca) — a próxima atualização parte da pose alvo
  reset() {
    for (const s of this.springs) s.init = false;
  }

  // pancada: o tronco é jogado na direção `d` (mundo) e a cabeça chicoteia pro outro lado; as molas trazem de volta
  impulso(d: THREE.Vector3, k: number) {
    va.set(d.z, 0, -d.x).normalize();
    for (const s of this.springs) {
      const f = ({ spine: 3.4, chest2: 6.5, head: -7, upperArmL: 3, upperArmR: 3, foreArmL: -5, foreArmR: -4 } as Record<string, number>)[s.bone.name];
      if (f) s.w.addScaledVector(va, f * k);
    }
  }

  private sway(w: number) {
    const B = this.B, t = this.t, bob = (0.5 - 0.5 * Math.cos(t * 2.3)) * w, side = Math.sin(t * 1.15) * w;
    const drop = (q: THREE.Quaternion, r: THREE.Quaternion) => { const a = 2 * Math.atan2(q.x, q.w), b = 2 * Math.atan2(r.x, r.w); return Math.cos(a) + Math.cos(a + b); };
    let down = 9;
    for (const s of ["L", "R"]) {
      const th = B["thigh" + s].quaternion, sh = B["shin" + s].quaternion, ft = B["foot" + s].quaternion, was = drop(th, sh);
      const a = (1 + 4.2 * bob + (s === "L" ? 1 : -1) * side * 1.1) * DEG;
      th.multiply(qc.setFromAxisAngle(X, -a)), sh.multiply(qc.setFromAxisAngle(X, 2 * a)), ft.multiply(qc.setFromAxisAngle(X, -a));
      down = Math.min(down, was - drop(th, sh));
    }
    B.hips.position.y -= Math.max(0, down) * 0.316;
    B.hips.quaternion.multiply(qc.setFromAxisAngle(Z, side * 1.6 * DEG));
    B.spine.quaternion.multiply(qc.setFromAxisAngle(Z, -side * 2.2 * DEG)).multiply(qc.setFromAxisAngle(X, bob * 1.6 * DEG));
    B.chest.quaternion.multiply(qc.setFromAxisAngle(Y, Math.sin(t * 1.15 - 0.6) * 2.4 * DEG * w));
    B.head.quaternion.multiply(qc.setFromAxisAngle(X, -bob * 1.8 * DEG)).multiply(qc.setFromAxisAngle(Z, side * 1.2 * DEG));
    for (const s of ["L", "R"] as const) B["upperArm" + s].quaternion.multiply(qc.setFromAxisAngle(Z, (s === "L" ? 1 : -1) * (1 + 1.6 * bob) * DEG)), B["foreArm" + s].quaternion.multiply(qc.setFromAxisAngle(X, -(2.6 * (0.5 - 0.5 * Math.cos(t * 2.3 - 0.7))) * w * DEG));
  }

  // parte local (antes de montar as matrizes de mundo)
  // `live` (0–1): parado, o corpo inteiro respira — joelho cede, quadril desce e balança, tronco compensa
  preUpdate(dt: number, live = 0) {
    const B = this.B;
    this.t += dt;
    if (live > 0.01) this.sway(live);
    // 1. coluna em arco: a rotação do peito se divide em 3 (spine2, chest, chest2) e a do
    //    pescoço em 2 (neck, neck2) — curva contínua em vez de dobrar num ponto só
    qa.copy(B.chest.quaternion);
    if (B.chest2) {
      qb.copy(qI).slerp(qa, 1 / 3);
      B.spine2.quaternion.copy(qb);
      B.chest.quaternion.copy(qb);
      B.chest2.quaternion.copy(qb);
    } else {
      qb.copy(qI).slerp(qa, 0.5);
      B.spine2.quaternion.copy(qb);
      B.chest.quaternion.copy(qb);
    }
    if (B.neck2) {
      qb.copy(qI).slerp(B.neck.quaternion, 0.5);
      B.neck.quaternion.copy(qb);
      B.neck2.quaternion.copy(qb);
    }
    // 1b. ossos divididos dos membros: a 1ª metade leva a dobra (swing) + metade da torção;
    //     a 2ª metade leva a outra metade da torção (eixo do osso = Y local)
    for (const name of SPLIT) {
      const a = B[name], b = B[name + "2"];
      if (!a || !b) continue;
      const q = a.quaternion, m0 = (this.arco[name] ??= { q: q.clone(), f: 0 });
      // velocidade da dobra: é ela que arqueia o osso (abaixo)
      if (dt > 0) {
        qc.copy(m0.q).invert().multiply(q);
        const w = (2 * Math.atan2(qc.x, qc.w < 0 ? -qc.w : qc.w) * (qc.w < 0 ? -1 : 1)) / dt;
        m0.f += (THREE.MathUtils.clamp(w * 0.013, -0.2, 0.2) - m0.f) * Math.min(1, dt * 26), m0.q.copy(q);
      }
      qd.set(0, q.y, 0, q.w);
      const m = Math.hypot(qd.y, qd.w);
      if (m < 1e-6) {
        b.quaternion.identity();
        continue;
      }
      qd.set(0, qd.y / m, 0, qd.w / m); // torção pura
      qc.copy(qI).slerp(qd, 0.5); // meia torção
      qb.copy(q).multiply(qd.invert()); // swing = q · torção⁻¹
      a.quaternion.copy(qb).multiply(qc);
      b.quaternion.copy(qc);
    }
    // 1c. arco: no movimento rápido o membro não vai reto como um pau. O meio puxa na frente e as pontas vêm atrás; a ponta de
    //     cada osso continua no lugar (o que a 1ª metade gira, a 2ª desfaz), então pé no chão e mão no cabo não saem do lugar
    for (const name of SPLIT) {
      const a = B[name], b = B[name + "2"], f = this.arco[name]?.f ?? 0;
      if (!a || !b || Math.abs(f) < 0.004) continue;
      const c = b.children.find((o) => (o as THREE.Bone).isBone);
      a.quaternion.multiply(qc.setFromAxisAngle(X, f));
      if (c) c.quaternion.premultiply(qd.copy(b.quaternion).invert().multiply(qa.setFromAxisAngle(X, f)).multiply(b.quaternion));
      b.quaternion.premultiply(qc.setFromAxisAngle(X, -2 * f));
    }
    // respiração: peito expande, ombros sobem levemente
    const br = Math.sin(this.t * 2.3) * this.breathe;
    B.chest.quaternion.multiply(qc.setFromAxisAngle(X, -br * 1.9 * DEG));
    // 2. ombro automático
    for (const side of ["L", "R"] as const) {
      const s = side === "L" ? 1 : -1;
      const up = B["upperArm" + side];
      va.copy(DOWN).applyQuaternion(up.quaternion);
      const elev = Math.acos(THREE.MathUtils.clamp(-va.y, -1, 1));
      const lift = Math.max(0, elev - 55 * DEG) * 0.32 + br * 0.6 * DEG;
      const fwd = THREE.MathUtils.clamp(va.z, -1, 1) * 0.22;
      B["clavicle" + side].quaternion.multiply(qc.setFromAxisAngle(Z, s * lift)).multiply(qa.setFromAxisAngle(Y, -s * fwd));
      if (this.pads && B["pad" + side]) {
        // ombreira: 35% do giro do braço, sem torção
        B["pad" + side].quaternion.copy(qI).slerp(up.quaternion, 0.35);
      }
    }
    // 4. dedos
    if (this.fingers) {
      const k = 1 - Math.exp(-18 * dt);
      for (const side of ["L", "R"] as const) {
        const want = HAND_POSES[side === "L" ? this.handL : this.handR];
        const c = this.curl[side];
        for (let i = 0; i < 5; i++) c[i] += (want[i] - c[i]) * k;
        // palma da mão esquerda olha pra -X (dedos fecham girando em -Z); direita espelhada
        const s = side === "L" ? -1 : 1;
        B["fing" + side + "1"].quaternion.setFromAxisAngle(Z, s * c[0] * DEG);
        B["fing" + side + "2"].quaternion.setFromAxisAngle(Z, s * c[1] * DEG);
        B["idx" + side + "1"].quaternion.setFromAxisAngle(Z, s * c[2] * DEG);
        B["idx" + side + "2"].quaternion.setFromAxisAngle(Z, s * c[3] * DEG);
        B["thumb" + side].quaternion.setFromAxisAngle(X, c[4] * DEG).premultiply(qa.setFromAxisAngle(Y, -s * c[4] * 0.5 * DEG));
      }
    }
  }

  // parte em mundo (depois de group.updateMatrixWorld): molas de follow-through
  postUpdate(dt: number) {
    // com dt = 0 (hitstop) não simula, mas reaplica a orientação atual da mola
    const steps = dt > 0 ? Math.max(1, Math.ceil(dt / (1 / 240))) : 0;
    const h = steps ? dt / steps : 0;
    for (const s of this.springs) {
      const bone = s.bone;
      const parent = bone.parent!;
      const pW = parent.getWorldQuaternion(qa);
      const target = qb.copy(pW).multiply(bone.quaternion);
      if (!s.init) {
        s.cur.copy(target);
        s.w.set(0, 0, 0);
        s.init = true;
        continue;
      }
      const K = s.k * (1 + 2.2 * this.tight);
      for (let i = 0; i < steps; i++) {
        // erro de rotação (alvo * atual⁻¹) como vetor eixo·ângulo
        qc.copy(target).multiply(qd.copy(s.cur).invert());
        if (qc.w < 0) qc.set(-qc.x, -qc.y, -qc.z, -qc.w);
        const ang = 2 * Math.acos(Math.min(1, qc.w));
        const sn = Math.sqrt(Math.max(1e-12, 1 - qc.w * qc.w));
        va.set(qc.x / sn, qc.y / sn, qc.z / sn).multiplyScalar(ang);
        // mola amortecida: a = k²·erro − 2ζk·ω
        s.w.addScaledVector(va, K * K * h).multiplyScalar(1 / (1 + 2 * s.z * K * h));
        const wl = s.w.length();
        if (wl > 1e-6) {
          qc.setFromAxisAngle(va.copy(s.w).divideScalar(wl), wl * h);
          s.cur.premultiply(qc).normalize();
        }
      }
      // nunca deixa atrasar demais (giro instantâneo do personagem)
      const lag = s.cur.angleTo(target);
      const maxLag = 0.9;
      if (lag > maxLag) s.cur.slerp(target, 1 - maxLag / lag);
      bone.quaternion.copy(pW.invert()).multiply(s.cur);
      bone.updateMatrixWorld(true);
    }
  }
}

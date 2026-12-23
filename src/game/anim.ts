import * as THREE from "three";
import type { HandPose } from "./articulation";

export type V3 = [number, number, number];

// ossos animados por clipe (a capa é procedural, ver Player)
export const ANIM_BONES = [
  "hips",
  "spine",
  "chest",
  "neck",
  "head",
  "clavicleL",
  "upperArmL",
  "foreArmL",
  "handL",
  "clavicleR",
  "upperArmR",
  "foreArmR",
  "handR",
  "thighL",
  "shinL",
  "footL",
  "toeL",
  "thighR",
  "shinR",
  "footR",
  "toeR",
] as const;
export const BONE_IDX = Object.fromEntries(ANIM_BONES.map((b, i) => [b, i])) as Record<AnimBone, number>;
export type AnimBone = (typeof ANIM_BONES)[number];

// pose em graus, ordem de Euler YXZ (y = giro em torno do eixo vertical do pai,
// x = inclinação pra frente/trás, z = abrir pro lado). `h` desloca a altura do quadril.
export type PoseDef = Partial<Record<AnimBone, V3>> & { h?: number };

export type Ease = "lin" | "in" | "out" | "inOut" | "snap";
export interface KeyDef {
  t: number;
  p: PoseDef;
  // easing do segmento que TERMINA nessa chave
  e?: Ease;
}
export interface ClipDef {
  dur: number;
  loop?: boolean;
  keys: KeyDef[];
}

interface CompiledKey {
  t: number;
  q: THREE.Quaternion[];
  h: number;
  e: Ease;
  // só nos golpes do coreógrafo: deslocamento do quadril, giro das armas no cabo, mão esquerda no cabo, giro do corpo
  x?: number;
  z?: number;
  r?: number;
  rl?: number;
  g?: number;
  giro?: number;
  vira?: number;
  corda?: number;
}
export interface Clip {
  name: string;
  dur: number;
  loop: boolean;
  keys: CompiledKey[];
  crava?: boolean;
  mL?: HandPose;
  mR?: HandPose;
  exact?: boolean; // já vem com o corpo encadeado: toca como está
  vel?: number[]; // velocidade da ponta da arma em cada pose
}

const DEG = Math.PI / 180;
const tmpEuler = new THREE.Euler(0, 0, 0, "YXZ");

function ease(e: Ease, t: number): number {
  switch (e) {
    case "lin":
      return t;
    case "in":
      return t * t * t;
    case "out":
      return 1 - Math.pow(1 - t, 3);
    case "snap":
      return 1 - Math.pow(1 - t, 5);
    default:
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
}

export function compileClip(name: string, def: ClipDef): Clip {
  const keys = def.keys.map((k) => ({
    t: k.t,
    h: k.p.h ?? 0,
    e: k.e ?? "inOut",
    q: ANIM_BONES.map((b) => {
      const v = k.p[b];
      const q = new THREE.Quaternion();
      if (v) q.setFromEuler(tmpEuler.set(v[0] * DEG, v[1] * DEG, v[2] * DEG, "YXZ"));
      return q;
    }),
  }));
  return { name, dur: def.dur, loop: !!def.loop, keys };
}

// Ação encadeada: o quadril e a cabeça puxam, o peito vem atrás, depois braço, antebraço e mão. Cada osso lê o
// clipe num instante um pouco diferente (segundos; negativo = adiantado), então o corpo nunca para todo junto.
const CHAIN: Partial<Record<AnimBone, number>> = {
  hips: -0.03, head: -0.035, neck: -0.02, spine: -0.015, chest: 0.004,
  clavicleL: 0.012, upperArmL: 0.018, foreArmL: 0.034, handL: 0.048, clavicleR: 0.01, upperArmR: 0.014, foreArmR: 0.026, handR: 0.036,
};
const LAG = ANIM_BONES.map((b) => CHAIN[b] ?? 0);

function find(ks: CompiledKey[], t: number) {
  let i = 0;
  while (i < ks.length - 2 && ks[i + 1].t <= t) i++;
  return i;
}
function sampleClip(clip: Clip, time: number, out: THREE.Quaternion[]): number {
  const ks = clip.keys, last = ks[ks.length - 1];
  if (ks.length === 1) {
    for (let j = 0; j < out.length; j++) out[j].copy(ks[0].q[j]);
    return ks[0].h;
  }
  const f0 = (i: number, t: number) => ease(ks[i + 1].e, Math.min(1, Math.max(0, (t - ks[i].t) / Math.max(1e-6, ks[i + 1].t - ks[i].t))));
  for (let j = 0; j < out.length; j++) {
    // em ciclo (passada) o quadril não se adianta: o pé de apoio tem que ficar no chão
    let t = clip.exact ? time : time - (clip.loop ? Math.max(0, LAG[j]) : LAG[j]);
    if (clip.loop) t = (t + clip.dur) % clip.dur;
    t = Math.min(last.t, Math.max(ks[0].t, t));
    const i = find(ks, t);
    out[j].copy(ks[i].q[j]).slerp(ks[i + 1].q[j], f0(i, t));
  }
  const t = Math.min(last.t, Math.max(ks[0].t, time)), i = find(ks, t);
  return ks[i].h + (ks[i + 1].h - ks[i].h) * f0(i, t);
}

// Toca um clipe por vez nos ossos de um esqueleto, com crossfade a partir da pose atual
// (seja ela qual for — inclusive no meio de outro crossfade). Com `dry`, só calcula a pose
// em `out`/`outH` sem mexer nos ossos (usado pra misturar camadas, ex.: pernas correndo
// enquanto o tronco ataca).
export class Animator {
  clip: Clip | null = null;
  time = 0;
  speed = 1;
  out: THREE.Quaternion[];
  outH = 0;
  // extras do coreógrafo no instante atual
  ex = { x: 0, z: 0, r: 0, rl: 0, g: 0, giro: 0, vira: 0, corda: 0, vel: 0 };
  private bones: THREE.Bone[];
  private hips: THREE.Bone;
  private hipsRestY: number;
  private from: THREE.Quaternion[];
  private cur: THREE.Quaternion[];
  private fromH = 0;
  private fromX = 0;
  private fromZ = 0;
  private blendT = 1;
  private blendDur = 0;
  private dry: boolean;

  constructor(boneMap: Record<string, THREE.Bone>, dry = false) {
    this.dry = dry;
    this.bones = ANIM_BONES.map((b) => boneMap[b]);
    this.hips = boneMap.hips;
    this.hipsRestY = this.hips.position.y;
    this.from = ANIM_BONES.map(() => new THREE.Quaternion());
    this.cur = ANIM_BONES.map(() => new THREE.Quaternion());
    this.out = ANIM_BONES.map(() => new THREE.Quaternion());
  }

  play(clip: Clip, fade = 0.08, speed = 1, restart = true) {
    if (!restart && this.clip === clip) {
      this.speed = speed;
      return;
    }
    for (let i = 0; i < this.out.length; i++) this.from[i].copy(this.out[i]);
    this.fromH = this.outH;
    this.fromX = this.ex.x;
    this.fromZ = this.ex.z;
    this.blendT = fade > 0 ? 0 : 1;
    this.blendDur = fade;
    this.clip = clip;
    this.time = 0;
    this.speed = speed;
  }

  get finished() {
    return !!this.clip && !this.clip.loop && this.time >= this.clip.dur;
  }

  update(dt: number) {
    const clip = this.clip;
    if (!clip) return;
    this.time += dt * this.speed;
    if (clip.loop) this.time = ((this.time % clip.dur) + clip.dur) % clip.dur;
    else this.time = Math.min(this.time, clip.dur);
    const h = sampleClip(clip, this.time, this.cur);
    if (this.blendT < 1) this.blendT = Math.min(1, this.blendT + dt / Math.max(1e-6, this.blendDur));
    const w = this.blendT >= 1 ? 1 : 1 - Math.pow(1 - this.blendT, 2);
    for (let i = 0; i < this.out.length; i++) this.out[i].copy(this.from[i]).slerp(this.cur[i], w);
    this.outH = this.fromH + (h - this.fromH) * w;
    const X = this.ex, ks = clip.keys;
    if (clip.exact) {
      const f = Math.min(ks.length - 1, (this.time / clip.dur) * (ks.length - 1)), i = Math.min(ks.length - 2, Math.floor(f)), u = f - i, a = ks[i], b = ks[i + 1], L = (k: "x" | "z" | "r" | "rl" | "g" | "giro" | "vira") => a[k]! + (b[k]! - a[k]!) * u;
      X.r = L("r"), X.rl = L("rl"), X.g = L("g"), X.giro = L("giro"), X.vira = L("vira"), X.vel = clip.vel![i], X.corda = a.corda!;
      X.x = this.fromX + (L("x") - this.fromX) * w, X.z = this.fromZ + (L("z") - this.fromZ) * w;
    } else (X.r = X.rl = X.giro = X.vira = X.corda = X.vel = 0), (X.x = this.fromX * (1 - w)), (X.z = this.fromZ * (1 - w));
    if (!this.dry) this.apply();
  }

  apply() {
    for (let i = 0; i < this.bones.length; i++) this.bones[i].quaternion.copy(this.out[i]);
    this.hips.position.set(this.ex.x, this.hipsRestY + this.outH, this.ex.z);
  }
}

import * as THREE from "three";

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
}
export interface Clip {
  name: string;
  dur: number;
  loop: boolean;
  keys: CompiledKey[];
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

function sampleClip(clip: Clip, time: number, out: THREE.Quaternion[]): number {
  const ks = clip.keys;
  if (time <= ks[0].t || ks.length === 1) {
    for (let i = 0; i < out.length; i++) out[i].copy(ks[0].q[i]);
    return ks[0].h;
  }
  const last = ks[ks.length - 1];
  if (time >= last.t) {
    for (let i = 0; i < out.length; i++) out[i].copy(last.q[i]);
    return last.h;
  }
  let i = 0;
  while (i < ks.length - 1 && ks[i + 1].t <= time) i++;
  const a = ks[i];
  const b = ks[i + 1];
  const f = ease(b.e, (time - a.t) / Math.max(1e-6, b.t - a.t));
  for (let j = 0; j < out.length; j++) out[j].copy(a.q[j]).slerp(b.q[j], f);
  return a.h + (b.h - a.h) * f;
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
  private bones: THREE.Bone[];
  private hips: THREE.Bone;
  private hipsRestY: number;
  private from: THREE.Quaternion[];
  private cur: THREE.Quaternion[];
  private fromH = 0;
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
    if (!this.dry) this.apply();
  }

  apply() {
    for (let i = 0; i < this.bones.length; i++) this.bones[i].quaternion.copy(this.out[i]);
    this.hips.position.y = this.hipsRestY + this.outH;
  }
}

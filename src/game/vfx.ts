import * as THREE from "three";
import particulas from "../assets/fx/particulas.webp";
import { RELEVO_GLSL } from "./relevo";
import { LAYER_FX } from "./render";
import { Rig, EMPTY_PARTS } from "./rig";

function fx<T extends THREE.Object3D>(o: T): T {
  o.layers.set(LAYER_FX);
  o.traverse((c) => c.layers.set(LAYER_FX));
  return o;
}

// ------------------------------------------------------------------ partículas
const pVert = /* glsl */ `
${RELEVO_GLSL}
attribute float aSize;
attribute float aAlpha;
attribute vec3 aColor;
uniform float uH;
varying float vAlpha;
varying vec3 vColor;
attribute float aFumo;
varying float vFumo;
void main() {
  vFumo = aFumo;
  vAlpha = aAlpha;
  vColor = aColor;
  gl_Position = projectionMatrix * viewMatrix * tW(modelMatrix * vec4(position, 1.0));
  // tamanho em metros (3 centímetros por ponto): igual em qualquer tela e em qualquer aproximação
  gl_PointSize = max(1.5, aSize * 0.038 * projectionMatrix[1][1] * uH * 0.5 / gl_Position.w);
}
`;
const pFrag = /* glsl */ `
uniform float uBoost;
varying float vAlpha;
varying vec3 vColor;
varying float vFumo;
uniform sampler2D tFx;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float ponto = uBoost > 1.0 ? pow(max(0.0, 1.0 - r), 1.5) : smoothstep(1.0, 0.35, r) * 0.85;
  // vFumo: 0 = ponto de luz; senão, pintura (parte inteira) e giro (fração)
  float t = max(0.0, floor(vFumo) - 1.0), g = fract(vFumo) * 6.2831853, pinta = step(0.5, vFumo);
  vec2 p = gl_PointCoord - 0.5;
  p = vec2(p.x * cos(g) - p.y * sin(g), p.x * sin(g) + p.y * cos(g));
  float fora = step(0.5, max(abs(p.x), abs(p.y)));
  float l = texture2D(tFx, (vec2(mod(t, 4.0), floor(t * 0.25)) + clamp(p + 0.5, 0.01, 0.99)) * 0.25).r * (1.0 - fora);
  float a = mix(ponto, uBoost > 1.0 ? l : min(1.0, l * 1.15) * 0.8, pinta);
  // o claro da pintura fica mais claro: volume, não borrão
  vec3 cor = vColor * mix(uBoost, uBoost > 1.0 ? 0.6 + 0.85 * l * l : 0.74 + 0.42 * l, pinta);
  if (vAlpha * a <= 0.01) discard;
  gl_FragColor = vec4(cor, vAlpha * a);
}
`;

export interface ParticleOpts {
  pos: THREE.Vector3;
  vel?: THREE.Vector3;
  color: THREE.ColorRepresentation;
  color2?: THREE.ColorRepresentation;
  life?: number;
  size?: number;
  gravity?: number;
  drag?: number;
  fumo?: boolean; // rolo de fumaça: nasce miúdo e incha
  tipo?: Pintura; // pintura da folha; sem ela, o que voa depressa vira risco na direção do voo e o resto é ponto de luz
}
export type Pintura = "chama" | "fogo" | "torrao" | "eletrico" | "estrela" | "estouro" | "risco" | "halo" | "giro" | "veu";
// folha 4x4 (tools/particulas.py)
const FOLHA: Record<Pintura | "fumo", number[]> = { fumo: [1, 2, 3, 4], fogo: [5], veu: [6], chama: [7, 8], torrao: [9, 10], eletrico: [11], estrela: [12], estouro: [13], risco: [14], halo: [15], giro: [16] };
let folha: THREE.Texture | null = null;
export const folhaFx = () => {
  if (folha) return folha;
  folha = new THREE.TextureLoader().load(particulas);
  (folha.flipY = false), (folha.generateMipmaps = true), (folha.minFilter = THREE.LinearMipmapLinearFilter);
  return folha;
};
const RECORTE = new Map<number, THREE.Texture>();
// uma pintura só, pra usar num sprite
export function pintura(q: Pintura): THREE.Texture {
  const i = FOLHA[q][0] - 1, ok = RECORTE.get(i);
  if (ok) return ok;
  const t = new THREE.TextureLoader().load(particulas);
  t.repeat.set(0.25, 0.25), t.offset.set((i % 4) / 4, 1 - (Math.floor(i / 4) + 1) / 4);
  RECORTE.set(i, t);
  return t;
}

class ParticleSystem {
  private aditivo: boolean;
  points: THREE.Points;
  private max: number;
  private count = 0;
  private pos: Float32Array;
  private vel: Float32Array;
  private col: Float32Array;
  private col2: Float32Array;
  private life: Float32Array;
  private maxLife: Float32Array;
  private size: Float32Array;
  private grav: Float32Array;
  private drag: Float32Array;
  private tipo: Uint8Array; // 0 = ponto; 14 = risco
  private giro: Float32Array;
  private roda: Float32Array;
  private aPos: THREE.BufferAttribute;
  private aCol: THREE.BufferAttribute;
  private aAlpha: THREE.BufferAttribute;
  private aSize: THREE.BufferAttribute;
  private aFumo: THREE.BufferAttribute;
  private tmpC = new THREE.Color();

  constructor(max: number, additive: boolean) {
    this.aditivo = additive;
    this.max = max;
    this.pos = new Float32Array(max * 3);
    this.vel = new Float32Array(max * 3);
    this.col = new Float32Array(max * 3);
    this.col2 = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max);
    this.size = new Float32Array(max);
    this.grav = new Float32Array(max);
    this.drag = new Float32Array(max);
    (this.tipo = new Uint8Array(max)), (this.giro = new Float32Array(max)), (this.roda = new Float32Array(max));
    const g = new THREE.BufferGeometry();
    this.aPos = new THREE.BufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.aCol = new THREE.BufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.aAlpha = new THREE.BufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage);
    this.aSize = new THREE.BufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("position", this.aPos);
    g.setAttribute("aColor", this.aCol);
    g.setAttribute("aAlpha", this.aAlpha);
    g.setAttribute("aSize", this.aSize);
    this.aFumo = new THREE.BufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("aFumo", this.aFumo);
    g.setDrawRange(0, 0);
    const m = new THREE.ShaderMaterial({
      vertexShader: pVert,
      fragmentShader: pFrag,
      uniforms: { uBoost: { value: additive ? 1.35 : 1 }, uH: { value: 600 }, tFx: { value: folhaFx() } },
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.points = fx(new THREE.Points(g, m));
    this.points.frustumCulled = false;
    const sz = new THREE.Vector2();
    this.points.onBeforeRender = (r) => { const t = r.getRenderTarget(); m.uniforms.uH.value = t ? t.height : r.getDrawingBufferSize(sz).y; };
  }

  spawn(o: ParticleOpts) {
    if (this.count >= this.max) return;
    const i = this.count++;
    this.pos.set([o.pos.x, o.pos.y, o.pos.z], i * 3);
    const v = o.vel ?? new THREE.Vector3();
    this.vel.set([v.x, v.y, v.z], i * 3);
    this.tmpC.set(o.color);
    this.col.set([this.tmpC.r, this.tmpC.g, this.tmpC.b], i * 3);
    this.tmpC.set(o.color2 ?? o.color);
    this.col2.set([this.tmpC.r, this.tmpC.g, this.tmpC.b], i * 3);
    this.life[i] = this.maxLife[i] = o.life ?? 0.5;
    this.size[i] = o.size ?? 2;
    this.grav[i] = o.gravity ?? 0;
    this.drag[i] = o.drag ?? 2;
    const l = FOLHA[o.fumo ? "fumo" : (o.tipo ?? "risco")], solto = !o.fumo && !o.tipo;
    this.tipo[i] = solto ? (this.aditivo && v.lengthSq() > 5 ? 100 : 0) : l[Math.floor(Math.random() * l.length)]; // 100: risco que segue o voo
    this.giro[i] = o.tipo === "chama" ? (Math.random() - 0.5) * 0.06 : Math.random();
    this.roda[i] = o.tipo === "chama" ? 0 : (Math.random() - 0.5) * (o.fumo ? 0.16 : o.tipo === "torrao" ? 0.5 : 0.3);
  }

  update(dt: number) {
    let n = this.count;
    for (let i = 0; i < n; i++) {
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        n--;
        this.copy(n, i);
        i--;
        continue;
      }
      const k = Math.exp(-this.drag[i] * dt);
      this.vel[i * 3] *= k;
      this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * k - this.grav[i] * dt;
      this.vel[i * 3 + 2] *= k;
      this.pos[i * 3] += this.vel[i * 3] * dt;
      this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt;
      this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      if (this.pos[i * 3 + 1] < 0.02 && this.grav[i] > 0) {
        this.pos[i * 3 + 1] = 0.02;
        this.vel[i * 3 + 1] *= -0.3;
      }
    }
    this.count = n;
    const ap = this.aPos.array as Float32Array;
    const ac = this.aCol.array as Float32Array;
    const aa = this.aAlpha.array as Float32Array;
    const as = this.aSize.array as Float32Array, af = this.aFumo.array as Float32Array;
    for (let i = 0; i < n; i++) {
      const f = this.life[i] / this.maxLife[i];
      ap[i * 3] = this.pos[i * 3];
      ap[i * 3 + 1] = this.pos[i * 3 + 1];
      ap[i * 3 + 2] = this.pos[i * 3 + 2];
      for (let c = 0; c < 3; c++) ac[i * 3 + c] = this.col2[i * 3 + c] + (this.col[i * 3 + c] - this.col2[i * 3 + c]) * f;
      const q = this.tipo[i], fumo = q > 0 && q < 5, chama = q === 7 || q === 8;
      aa[i] = fumo ? Math.min(1, (1 - f) * 9) * Math.min(1, f * 1.5) : chama ? Math.min(1, (1 - f) * 7) * Math.min(1, f * 1.8) : Math.min(1, f * 1.6);
      as[i] = this.size[i] * (fumo ? 1.35 - 0.7 * f * f : chama ? 0.75 + 0.5 * Math.sin(Math.min(1, (1 - f) * 1.6) * 1.57) : q && q < 100 ? 0.8 + 0.35 * (1 - f) : 0.4 + 0.6 * f);
      let g = this.giro[i] + this.roda[i] * (this.maxLife[i] - this.life[i]), t = q;
      if (q === 100) {
        // risco: comprido na direção em que voa na tela (câmera de cima, a uns 50 graus)
        const vx = this.vel[i * 3], vy = this.vel[i * 3 + 1] * 0.66 - this.vel[i * 3 + 2] * 0.75, v = Math.hypot(vx, vy);
        t = v > 1.1 ? 14 : 0, (as[i] *= t ? 1.9 + Math.min(1.5, v * 0.14) : 1), (g = Math.atan2(vx, vy) / 6.2831853);
      }
      af[i] = t ? t + 0.001 + 0.998 * (g - Math.floor(g)) : 0;
    }
    this.aPos.needsUpdate = this.aCol.needsUpdate = this.aAlpha.needsUpdate = this.aSize.needsUpdate = this.aFumo.needsUpdate = true;
    this.points.geometry.setDrawRange(0, n);
  }

  private copy(from: number, to: number) {
    this.pos.copyWithin(to * 3, from * 3, from * 3 + 3);
    this.vel.copyWithin(to * 3, from * 3, from * 3 + 3);
    this.col.copyWithin(to * 3, from * 3, from * 3 + 3);
    this.col2.copyWithin(to * 3, from * 3, from * 3 + 3);
    this.life[to] = this.life[from];
    this.maxLife[to] = this.maxLife[from];
    this.size[to] = this.size[from];
    this.grav[to] = this.grav[from];
    this.drag[to] = this.drag[from];
    (this.tipo[to] = this.tipo[from]), (this.giro[to] = this.giro[from]), (this.roda[to] = this.roda[from]);
  }
}

// ------------------------------------------------------------------ rastro da espada
interface TrailSample {
  a: THREE.Vector3;
  b: THREE.Vector3;
  t: number;
}

// uma fita (geometria dinâmica) do rastro
class Ribbon {
  geo = new THREE.BufferGeometry();
  mesh: THREE.Mesh;
  pos: THREE.BufferAttribute;
  col: THREE.BufferAttribute;
  constructor(readonly maxPts: number) {
    this.pos = new THREE.BufferAttribute(new Float32Array(maxPts * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.col = new THREE.BufferAttribute(new Float32Array(maxPts * 2 * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute("position", this.pos);
    this.geo.setAttribute("color", this.col);
    const idx: number[] = [];
    for (let i = 0; i < maxPts - 1; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    this.geo.setIndex(idx);
    this.geo.setDrawRange(0, 0);
    this.mesh = fx(
      new THREE.Mesh(
        this.geo,
        new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.AdditiveBlending }),
      ),
    );
    this.mesh.frustumCulled = false;
  }
}

// Rastro da espada em duas camadas: halo colorido largo (lâmina toda) e núcleo branco fino
// perto do fio, mais curto — com o bloom, vira um arco de luz.
export class SwordTrail {
  mesh = new THREE.Group();
  active = false;
  color = new THREE.Color("#bfefff");
  life = 0.13;
  private samples: TrailSample[] = [];
  private outer = new Ribbon(110);
  private core = new Ribbon(110);
  private readonly sub = 4;
  private white = new THREE.Color(1, 1, 1);

  constructor() {
    this.mesh.add(this.outer.mesh, this.core.mesh);
    fx(this.mesh);
  }

  push(a: THREE.Vector3, b: THREE.Vector3, now: number) {
    if (!this.active) return;
    this.samples.push({ a: a.clone(), b: b.clone(), t: now });
    if (this.samples.length > 40) this.samples.shift();
  }

  dispose() {
    for (const r of [this.outer, this.core]) r.geo.dispose(), (r.mesh.material as THREE.Material).dispose();
  }

  // quebra a fita (ex.: entre golpes) sem esperar o fade
  cut() {
    this.samples.length = 0;
  }

  update(now: number) {
    while (this.samples.length && now - this.samples[0].t > this.life) this.samples.shift();
    this.write(this.outer, now, 1, 0, this.color, 0.25, 0.95);
    this.write(this.core, now, 0.55, 0.55, this.white, 0.0, 1.0);
  }

  private write(r: Ribbon, now: number, lifeFrac: number, inset: number, color: THREE.Color, aBase: number, aTip: number) {
    const life = this.life * lifeFrac;
    const s = this.samples.filter((x) => now - x.t <= life);
    if (s.length < 2) {
      r.geo.setDrawRange(0, 0);
      return;
    }
    const pos = r.pos.array as Float32Array;
    const col = r.col.array as Float32Array;
    let n = 0;
    const pa = new THREE.Vector3();
    const pb = new THREE.Vector3();
    for (let i = 0; i < s.length - 1 && n < r.maxPts - 1; i++) {
      const p0 = s[Math.max(0, i - 1)];
      const p1 = s[i];
      const p2 = s[i + 1];
      const p3 = s[Math.min(s.length - 1, i + 2)];
      for (let k = 0; k < this.sub && n < r.maxPts - 1; k++) {
        const u = k / this.sub;
        catmull(p0.a, p1.a, p2.a, p3.a, u, pa);
        catmull(p0.b, p1.b, p2.b, p3.b, u, pb);
        if (inset > 0) pa.lerp(pb, inset);
        const age = (now - (p1.t + (p2.t - p1.t) * u)) / life;
        const f = Math.max(0, 1 - age);
        writeVert(pos, col, n * 2, pa, color, f * aBase);
        writeVert(pos, col, n * 2 + 1, pb, color, f * f * aTip + f * 0.1);
        n++;
      }
    }
    const last = s[s.length - 1];
    pa.copy(last.a);
    if (inset > 0) pa.lerp(last.b, inset);
    writeVert(pos, col, n * 2, pa, color, aBase);
    writeVert(pos, col, n * 2 + 1, last.b, color, aTip);
    n++;
    r.pos.needsUpdate = true;
    r.col.needsUpdate = true;
    r.geo.setDrawRange(0, (n - 1) * 6);
  }
}

function writeVert(pos: Float32Array, col: Float32Array, i: number, p: THREE.Vector3, c: THREE.Color, a: number) {
  pos[i * 3] = p.x;
  pos[i * 3 + 1] = p.y;
  pos[i * 3 + 2] = p.z;
  const al = Math.max(0, Math.min(1, a));
  col[i * 4] = c.r;
  col[i * 4 + 1] = c.g;
  col[i * 4 + 2] = c.b;
  col[i * 4 + 3] = al;
}

function catmull(p0: THREE.Vector3, p1: THREE.Vector3, p2: THREE.Vector3, p3: THREE.Vector3, t: number, out: THREE.Vector3) {
  const t2 = t * t;
  const t3 = t2 * t;
  out.set(0, 0, 0);
  out.addScaledVector(p0, -0.5 * t3 + t2 - 0.5 * t);
  out.addScaledVector(p1, 1.5 * t3 - 2.5 * t2 + 1);
  out.addScaledVector(p2, -1.5 * t3 + 2 * t2 + 0.5 * t);
  out.addScaledVector(p3, 0.5 * t3 - 0.5 * t2);
  return out;
}

// ------------------------------------------------------------------ texturas geradas em canvas
function canvasTex(size: number, draw: (c: CanvasRenderingContext2D, s: number) => void) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  draw(cv.getContext("2d")!, size);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const starTex = () =>
  canvasTex(64, (c, s) => {
    const h = s / 2;
    const g = c.createRadialGradient(h, h, 0, h, h, h);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,255,255,0.5)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
    c.fillStyle = "#fff";
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? h * 0.98 : h * 0.14;
      c.lineTo(h + Math.cos(a) * r, h + Math.sin(a) * r);
    }
    c.fill();
  });
const streakTex = () =>
  canvasTex(64, (c, s) => {
    const g = c.createLinearGradient(0, 0, s, 0);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.5, "rgba(255,255,255,1)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, s / 2 - 3, s, 6);
  });

// ------------------------------------------------------------------ efeitos com pool
interface Ring {
  mesh: THREE.Mesh;
  t: number;
  dur: number;
  r0: number;
  r1: number;
  alive: boolean;
}
interface Flash {
  sprite: THREE.Sprite;
  t: number;
  dur: number;
  s0: THREE.Vector2;
  s1: THREE.Vector2;
  alive: boolean;
}
interface Ghost {
  rig: Rig;
  mat: THREE.MeshBasicMaterial;
  t: number;
  dur: number;
  alive: boolean;
}
export const WAVE_SPEED = 11;

export interface Wave {
  group: THREE.Group;
  pos: THREE.Vector3;
  dir: THREE.Vector3;
  t: number;
  dur: number;
  alive: boolean;
  hitTimers: Map<unknown, number>;
  hitCounts: Map<unknown, number>;
}

// anel de choque: transparente por dentro, aceso perto da borda
function shock() {
  const g = new THREE.RingGeometry(0.62, 1, 56, 4), p = g.getAttribute("position"), c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const u = Math.max(0, (Math.hypot(p.getX(i), p.getY(i)) - 0.62) / 0.38), a = u > 0.98 ? 0.25 : u ** 2.4; c.set([a, a, a], i * 3); }
  return g.setAttribute("color", new THREE.BufferAttribute(c, 3));
}

export class VFX {
  group = new THREE.Group();
  sparks = new ParticleSystem(1600, true);
  dust = new ParticleSystem(900, false);
  trail = new SwordTrail();
  trail2 = new SwordTrail(); // segunda arma
  waves: Wave[] = [];
  private rings: Ring[] = [];
  private ghosts: Ghost[] = [];
  private ringGeo = shock();
  private tmp = new THREE.Vector3();
  private flashes: Flash[] = [];
  private texStar = starTex();
  private texStreak = streakTex();
  private ambientT = 0;
  // luzes dinâmicas de impacto (piscam onde o golpe acerta / a skill explode)
  private lights: { l: THREE.PointLight; t: number; dur: number; i0: number }[] = [];
  // efeitos persistentes que acompanham alguém ou ficam no chão por um tempo
  private timed: { obj: THREE.Object3D; t: number; dur: number; follow?: THREE.Vector3; tick?: (o: THREE.Object3D, k: number, t: number) => void }[] = [];

  constructor(scene: THREE.Scene) {
    scene.add(this.group);
    for (let i = 0; i < 6; i++) {
      const l = new THREE.PointLight("#ffffff", 0, 6, 1.6);
      this.lights.push({ l, t: 1, dur: 1, i0: 0 });
      this.soltas.push(l);
    }
    this.group.add(this.sparks.points, this.dust.points, this.trail.mesh, this.trail2.mesh);
    for (let i = 0; i < 10; i++) {
      const ghostMat = new THREE.MeshBasicMaterial({
        color: "#6fd6ff",
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const rig = new Rig({ parts: EMPTY_PARTS, material: ghostMat, weapon: "sword", weaponMaterial: ghostMat });
      rig.mesh.castShadow = false;
      if (rig.weapon) rig.weapon.castShadow = false;
      fx(rig.group);
      rig.group.visible = false;
      this.group.add(rig.group);
      this.ghosts.push({ rig, mat: ghostMat, t: 0, dur: 0.3, alive: false });
    }
  }

  spark(o: ParticleOpts) {
    this.sparks.spawn(o);
  }

  // clarões acesos agora (quem põe na cena é Luzes, em número fixo)
  readonly soltas: THREE.PointLight[] = [];
  // luz pontual que acende e apaga (impactos, explosões, magias)
  light(p: THREE.Vector3, color: THREE.ColorRepresentation, intensity = 6, dur = 0.25, dist = 6) {
    const s = this.lights.reduce((a, b) => (a.t / a.dur > b.t / b.dur ? a : b));
    s.l.position.copy(p);
    s.l.color.set(color);
    s.l.distance = dist;
    s.l.intensity = intensity;
    s.t = 0;
    s.dur = dur;
    s.i0 = intensity;
  }

  addTimed(obj: THREE.Object3D, dur: number, tick?: (o: THREE.Object3D, k: number, t: number) => void, follow?: THREE.Vector3) {
    fx(obj);
    obj.traverse((o) => fx(o));
    this.group.add(obj);
    this.timed.push({ obj, t: 0, dur, tick, follow });
    return obj;
  }

  // bolha de proteção (fresnel aditivo) que acompanha um ponto
  // `trama`: o desenho da casca (faixas na altura, faixas em volta, giro, dureza da risca)
  bubble(follow: THREE.Vector3, color: string, dur: number, trama: [number, number, number, number] = [14, 0, 6, 1]) {
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: new THREE.Color(color) }, uA: { value: 1 }, uT: { value: 0 }, uP: { value: new THREE.Vector4(...trama) } },
      vertexShader: RELEVO_GLSL + `varying vec3 vN; varying vec3 vV; varying float vY; varying vec2 vR; void main(){ vec4 wp = viewMatrix * tW(modelMatrix * vec4(position,1.0)); vN = normalize(normalMatrix * normal); vV = normalize(-wp.xyz); vY = position.y; vR = position.xz; gl_Position = projectionMatrix * wp; }`,
      fragmentShader: `uniform vec3 uColor; uniform float uA; uniform float uT; uniform vec4 uP; varying vec3 vN; varying vec3 vV; varying float vY; varying vec2 vR;
        void main(){ float f = pow(clamp(1.0 - abs(dot(vN, vV)), 0.0, 1.0), 2.2); float an = atan(vR.y, vR.x + 0.0001);
          float w = sin(vY * uP.x + an * uP.y - uT * uP.z) * mix(1.0, sin(vY * uP.x - an * uP.y + uT * uP.z * 0.5), step(1.5, uP.w));
          float band = clamp((0.5 + 0.5 * w - 0.5) * uP.w + 0.5, 0.0, 1.0);
          gl_FragColor = vec4(uColor * (f * 1.5 + band * 0.42), (f * 0.85 + 0.05 + band * 0.12) * uA); }`,
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(1.05, 24, 16), mat);
    m.scale.set(1, 1.15, 1);
    return this.addTimed(m, dur, (o, k, t) => {
      o.position.y += 0.9;
      mat.uniforms.uT.value = t;
      mat.uniforms.uA.value = Math.min(1, t * 6) * (k > 0.85 ? (1 - k) / 0.15 : 1);
      const pulse = 1 + Math.sin(t * 9) * 0.03;
      o.scale.set(pulse, 1.15 * pulse, pulse);
    }, follow);
  }

  // FOGO de verdade: línguas pintadas que nascem na área por um tempo, com fumaça e fagulha por cima
  fogo(p: THREE.Vector3, r: number, dur = 0.7, alto = 1, cores: readonly string[] = ["#fff0a8", "#ff9a2a", "#e0400e"]) {
    let conta = 0;
    const nasce = (f: number) => {
      const a = Math.random() * 6.283, d = r * Math.sqrt(Math.random()) * 0.92, k = (0.65 + Math.random() * 0.6) * (1.1 - 0.35 * (d / r)) * (0.6 + 0.4 * f), at = new THREE.Vector3(p.x + Math.sin(a) * d, 0.34 * k * alto, p.z + Math.cos(a) * d);
      this.sparks.spawn({ pos: at, vel: new THREE.Vector3((Math.random() - 0.5) * 0.3, 1.1 * alto * k, 0), color: cores[Math.random() < 0.4 ? 0 : 1], color2: cores[2], life: 0.3 + Math.random() * 0.24, size: 34 * alto * k, drag: 0.6, tipo: "chama" });
      if (Math.random() < 0.3) this.sparks.spawn({ pos: at.clone().setY(0.3), vel: new THREE.Vector3((Math.random() - 0.5) * 1.6, 2.6 + Math.random() * 2.4, (Math.random() - 0.5) * 1.6), color: cores[0], color2: cores[2], life: 0.5 + Math.random() * 0.4, size: 3, drag: 1 });
      if (Math.random() < 0.12) this.dust.spawn({ pos: at.clone().setY(0.9 * alto), vel: new THREE.Vector3((Math.random() - 0.5) * 0.6, 1.4, 0), color: "#8a7a72", color2: "#5a504c", life: 0.9, size: 22 * alto, drag: 0.8, fumo: true });
    };
    const por = Math.min(90, 26 + r * r * 16); // línguas por segundo
    for (let i = 0; i < por * 0.16; i++) nasce(1);
    this.light(p.clone().setY(1), cores[1], 7, dur, 4 + r * 2);
    let antes = 0;
    return this.addTimed(new THREE.Group(), dur, (_o, k, t) => { conta += (t - antes) * por * (1 - k * 0.55), (antes = t); while (conta >= 1) conta--, nasce(1 - k * 0.5); });
  }
  // terra que espirra pra cima e cai
  torroes(p: THREE.Vector3, r: number, n: number, c: string, c2: string) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = r * Math.sqrt(Math.random()), v = 0.6 + Math.random() * 1.4; this.dust.spawn({ pos: new THREE.Vector3(p.x + Math.sin(a) * d, 0.15, p.z + Math.cos(a) * d), vel: new THREE.Vector3(Math.sin(a) * v, 2.4 + Math.random() * 2.6, Math.cos(a) * v), color: c, color2: c2, life: 0.5 + Math.random() * 0.3, size: 16 + Math.random() * 16, gravity: 9, drag: 0.6, tipo: "torrao" }); }
  }

  // coluna de luz descendo do céu (julgamento)
  pillar(p: THREE.Vector3, color: string, dur = 0.7, radius = 0.9, op = 1) {
    const g = new THREE.Group();
    const mk = (r: number, c: string, op: number) =>
      new THREE.Mesh(new THREE.CylinderGeometry(r, r, 12, 20, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }));
    const outer = mk(radius, color, 0.55);
    const core = mk(radius * 0.45, "#ffffff", 0.9);
    outer.position.y = core.position.y = 6;
    g.add(outer, core);
    g.position.set(p.x, 0, p.z);
    this.ring(p, radius * 3, 0.5, color, 0.3);
    this.light(p.clone().setY(1.5), color, 10, 0.5, 8);
    return this.addTimed(g, dur, (_o, k) => {
      const w = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85;
      outer.scale.set(w * (1 + k * 0.6), 1, w * (1 + k * 0.6));
      core.scale.set(w * 0.9, 1, w * 0.9);
      (outer.material as THREE.MeshBasicMaterial).opacity = 0.55 * w * op;
      (core.material as THREE.MeshBasicMaterial).opacity = 0.9 * w * op;
    });
  }

  // raio: linha quebrada que pisca de um ponto ao outro
  zap(pts: THREE.Vector3[], color: string, dur = 0.26) {
    const g = new THREE.Group();
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], n = 6, mid = Array.from({ length: n + 1 }, (_, k) => a.clone().lerp(b, k / n).add(k && k < n ? new THREE.Vector3((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.4) : new THREE.Vector3()));
      for (const [r, c, o] of [[0.05, color, 0.4], [0.016, "#eef4ff", 0.9]] as [number, string, number][]) g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mid, false, "catmullrom", 0), n * 2, r, 5, false), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false })));
      if (dur >= 0.25) this.sparks.spawn({ pos: b, color, color2: color, life: 0.2 + Math.random() * 0.12, size: 20 + Math.random() * 8, drag: 0, tipo: "eletrico" });
      this.light(b, color, 3, dur, 5);
    }
    return this.addTimed(g, dur, (o, k) => {
      o.visible = k < 0.35 || Math.random() > 0.3;
      o.children.forEach((m, i) => (((m as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (i % 2 ? 0.9 : 0.4) * (1 - k)));
    });
  }

  // área no chão que pulsa (consagração): disco + anel + runas girando
  zone(p: THREE.Vector3, radius: number, color: string, dur: number) {
    const g = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }));
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius * 0.94, radius, 64), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false }));
    const inner = new THREE.Mesh(new THREE.RingGeometry(radius * 0.55, radius * 0.6, 6), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
    for (const m of [disc, ring, inner]) m.rotation.x = -Math.PI / 2;
    g.add(disc, ring, inner);
    g.position.set(p.x, 0.04, p.z);
    return this.addTimed(g, dur, (o, k, t) => {
      const a = (k < 0.1 ? k / 0.1 : 1) * (k > 0.85 ? (1 - k) / 0.15 : 1);
      (disc.material as THREE.MeshBasicMaterial).opacity = (0.12 + 0.05 * Math.sin(t * 8)) * a;
      (ring.material as THREE.MeshBasicMaterial).opacity = 0.42 * a;
      (inner.material as THREE.MeshBasicMaterial).opacity = 0.7 * a;
      inner.rotation.z = t * 1.5;
      o.position.y = 0.04;
    });
  }
  puff(o: ParticleOpts) {
    this.dust.spawn(o);
  }

  // flash em estrela + risco de corte atravessando o ponto de impacto
  // `forma`: clarão próprio da habilidade (formas-fx.ts); sem ela, a estrela comum dos monstros
  impact(p: THREE.Vector3, heavy: boolean, color: THREE.ColorRepresentation = "#fff2b0", forma?: THREE.Texture) {
    this.light(p, color, heavy ? 4.5 : 2.6, heavy ? 0.3 : 0.18, heavy ? 6 : 4.5);
    const r = Math.random() * Math.PI;
    const big = heavy ? 1.45 : 1.0;
    this.flash(pintura("estouro"), p, color, new THREE.Vector2(0.5, 0.5), new THREE.Vector2(heavy ? 2.5 : 1.6, heavy ? 2.5 : 1.6), heavy ? 0.22 : 0.15, r * 2, 0.6);
    if (forma) {
      // o desenho abre girando um pouco, e o branco dele some primeiro
      const k = heavy ? 1.75 : 1.25, g = (Math.random() - 0.5) * 0.5;
      this.flash(forma, p, color, new THREE.Vector2(0.45, 0.45), new THREE.Vector2(k, k), heavy ? 0.24 : 0.18, g);
      return this.flash(forma, p, "#ffffff", new THREE.Vector2(0.3, 0.3), new THREE.Vector2(k * 0.5, k * 0.5), heavy ? 0.1 : 0.08, g);
    }
    this.flash(this.texStar, p, color, new THREE.Vector2(0.3, 0.3), new THREE.Vector2(big, big), heavy ? 0.16 : 0.11, r);
    this.flash(this.texStreak, p, "#ffffff", new THREE.Vector2(0.4, 0.5), new THREE.Vector2(heavy ? 3.6 : 2.6, 0.5), 0.1, r + Math.PI / 2 + (Math.random() - 0.5));
    if (heavy) this.flash(this.texStreak, p, color, new THREE.Vector2(0.4, 0.6), new THREE.Vector2(3.2, 0.6), 0.13, r + 0.4);
  }

  private flash(tex: THREE.Texture, p: THREE.Vector3, color: THREE.ColorRepresentation, s0: THREE.Vector2, s1: THREE.Vector2, dur: number, rot: number, forca = 0.85) {
    let f = this.flashes.find((x) => !x.alive);
    if (!f) {
      const sprite = fx(
        new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })),
      );
      sprite.renderOrder = 10;
      this.group.add(sprite);
      f = { sprite, t: 0, dur, s0: new THREE.Vector2(), s1: new THREE.Vector2(), alive: false };
      this.flashes.push(f);
    }
    const m = f.sprite.material;
    m.map = tex;
    m.color.set(color);
    if (forca < 0.7) m.color.offsetHSL(0, 0.25, -0.1); // o estouro de baixo é da cor do golpe; branco só no miolo
    m.color.multiplyScalar(forca);
    m.rotation = rot;
    f.alive = true;
    f.t = 0;
    f.dur = dur;
    f.s0.copy(s0);
    f.s1.copy(s1);
    f.sprite.visible = true;
    f.sprite.position.copy(p);
  }

  hitBurst(p: THREE.Vector3, dir: THREE.Vector3, heavy: boolean, color = "#fff2b0", forma?: THREE.Texture) {
    this.impact(p, heavy, color, forma);
    const n = heavy ? 18 : 9;
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9 - 0.2, Math.random() - 0.5).normalize();
      v.addScaledVector(dir, 0.8).normalize().multiplyScalar(5 + Math.random() * (heavy ? 12 : 8));
      this.sparks.spawn({ pos: p, vel: v, color: "#ffffff", color2: color, life: 0.18 + Math.random() * 0.2, size: heavy ? 3 : 2, drag: 6 });
    }
    for (let i = 0; i < 4; i++) {
      this.sparks.spawn({
        pos: p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3)),
        color: "#ffffff",
        color2: color,
        life: 0.08,
        size: heavy ? 6 : 4,
        drag: 0,
      });
    }
  }

  dustBurst(p: THREE.Vector3, n = 10, spread = 3, color = "#b9a585") {
    for (let i = 0; i < Math.ceil(n * 0.6); i++) {
      const a = Math.random() * Math.PI * 2;
      const s = spread * (0.4 + Math.random() * 0.6);
      this.dust.spawn({
        pos: new THREE.Vector3(p.x + Math.cos(a) * 0.2, 0.08, p.z + Math.sin(a) * 0.2),
        vel: new THREE.Vector3(Math.cos(a) * s, 0.8 + Math.random() * 1.5, Math.sin(a) * s),
        color,
        color2: "#7d6e5a",
        life: 0.5 + Math.random() * 0.4,
        size: 8 + Math.random() * 7,
        fumo: true,
        drag: 4,
      });
    }
  }

  ring(p: THREE.Vector3, r1: number, dur: number, color: THREE.ColorRepresentation, r0 = 0.2, y = 0.06, forma?: THREE.BufferGeometry) {
    let ring = this.rings.find((r) => !r.alive);
    if (!ring) {
      const mesh = fx(
        new THREE.Mesh(
          this.ringGeo,
          new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, vertexColors: true }),
        ),
      );
      mesh.rotation.x = -Math.PI / 2;
      this.group.add(mesh);
      ring = { mesh, t: 0, dur, r0, r1, alive: false };
      this.rings.push(ring);
    }
    ring.alive = true;
    ring.mesh.geometry = forma ?? this.ringGeo;
    ring.t = 0;
    ring.dur = dur;
    ring.r0 = r0;
    ring.r1 = r1;
    ring.mesh.visible = true;
    ring.mesh.position.set(p.x, y, p.z);
    (ring.mesh.material as THREE.MeshBasicMaterial).color.set(color);
  }

  afterimage(src: Rig, color: THREE.ColorRepresentation, dur = 0.3, opacity = 0.55) {
    const g = this.ghosts.find((x) => !x.alive) ?? this.ghosts[0];
    g.alive = true;
    g.t = 0;
    g.dur = dur;
    g.mat.color.set(color);
    g.mat.opacity = opacity;
    g.rig.copyPoseFrom(src);
    g.rig.group.visible = true;
    g.rig.group.updateMatrixWorld(true);
  }

  wave(pos: THREE.Vector3, dir: THREE.Vector3, color = "#59c8ff", scale = 1) {
    const group = fx(new THREE.Group());
    const mk = (r0: number, r1: number, color: string, op: number) => {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(r0, r1, 24, 1, -Math.PI * 0.42, Math.PI * 0.84),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: op,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide, forceSinglePass: true,
        }),
      );
      m.rotation.y = -Math.PI / 2;
      return m;
    };
    group.add(mk(0.85 * scale, 1.85 * scale, color, 0.85), mk(1.25 * scale, 1.6 * scale, "#ffffff", 1));
    fx(group);
    group.position.copy(pos);
    group.rotation.y = Math.atan2(dir.x, dir.z);
    this.group.add(group);
    const w: Wave = { group, pos: pos.clone(), dir: dir.clone(), t: 0, dur: 1.15, alive: true, hitTimers: new Map(), hitCounts: new Map() };
    this.waves.push(w);
    return w;
  }

  // a onda anda no tempo de GAMEPLAY (para junto no hitstop), não no tempo real
  advanceWaves(dt: number) {
    for (const w of this.waves) {
      if (!w.alive) continue;
      w.t += dt;
      w.pos.addScaledVector(w.dir, WAVE_SPEED * dt);
    }
  }

  update(dt: number) {
    for (const s of this.lights) {
      if (s.l.intensity <= 0) continue;
      s.t += dt;
      const k = s.t / s.dur;
      if (k >= 1) {
        s.l.intensity = 0;
        continue;
      }
      s.l.intensity = s.i0 * (1 - k) * (1 - k);
    }
    for (let i = this.timed.length - 1; i >= 0; i--) {
      const e = this.timed[i];
      e.t += dt;
      const k = e.t / e.dur;
      if (k >= 1) {
        e.obj.removeFromParent();
        e.obj.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.geometry) m.geometry.dispose();
          if (m.material) (m.material as THREE.Material).dispose();
        });
        this.timed.splice(i, 1);
        continue;
      }
      if (e.follow) e.obj.position.copy(e.follow);
      e.tick?.(e.obj, k, e.t);
    }
    for (const f of this.flashes) {
      if (!f.alive) continue;
      f.t += dt;
      const k = f.t / f.dur;
      if (k >= 1) {
        f.alive = false;
        f.sprite.visible = false;
        continue;
      }
      const e = 1 - Math.pow(1 - Math.min(1, k * 1.6), 3);
      f.sprite.scale.set(f.s0.x + (f.s1.x - f.s0.x) * e, f.s0.y + (f.s1.y - f.s0.y) * e, 1);
      f.sprite.material.opacity = 1 - k * k;
    }
    // poeira/brasas flutuando pela arena
    this.ambientT -= dt;
    while (this.ambientT <= 0) {
      this.ambientT += 0.12;
      const warm = Math.random() < 0.5;
      this.sparks.spawn({
        pos: new THREE.Vector3((Math.random() - 0.5) * 15, 0.2 + Math.random() * 2.5, (Math.random() - 0.5) * 15),
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.3, 0.15 + Math.random() * 0.25, (Math.random() - 0.5) * 0.3),
        color: warm ? "#8a5a2a" : "#3a5a6a",
        color2: "#000000",
        life: 2.5 + Math.random() * 2,
        size: 1,
        drag: 0.2,
      });
    }
    this.sparks.update(dt);
    this.dust.update(dt);
    for (const r of this.rings) {
      if (!r.alive) continue;
      r.t += dt;
      const f = r.t / r.dur;
      if (f >= 1) {
        r.alive = false;
        r.mesh.visible = false;
        continue;
      }
      const e = 1 - Math.pow(1 - f, 3);
      const s = r.r0 + (r.r1 - r.r0) * e;
      r.mesh.scale.set(s, s, s);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - f) * 0.95;
    }
    for (const g of this.ghosts) {
      if (!g.alive) continue;
      g.t += dt;
      const f = g.t / g.dur;
      if (f >= 1) {
        g.alive = false;
        g.rig.group.visible = false;
        continue;
      }
      g.mat.opacity = (1 - f) * 0.5;
    }
    for (const w of this.waves) {
      if (!w.alive) continue;
      const f = w.t / w.dur;
      if (f >= 1) {
        w.alive = false;
        this.group.remove(w.group);
        w.group.traverse((o) => {
          if (o instanceof THREE.Mesh) {
            o.geometry.dispose();
            (o.material as THREE.Material).dispose();
          }
        });
        continue;
      }
      w.group.position.copy(w.pos);
      const sc = 1 + f * 0.6;
      w.group.scale.set(sc, sc, sc);
      w.group.children.forEach((m, i) => {
        ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (1 - f * f) * (i ? 1 : 0.85);
      });
      for (let i = 0; i < 3; i++) {
        this.tmp.set((Math.random() - 0.5) * 0.6, Math.random() * 2.6, (Math.random() - 0.5) * 0.6).add(w.pos);
        this.sparks.spawn({
          pos: this.tmp,
          vel: new THREE.Vector3(-w.dir.x * 2, 1 + Math.random() * 2, -w.dir.z * 2),
          color: "#e8fbff",
          color2: "#3aa0ff",
          life: 0.35,
          size: 2,
          drag: 3,
        });
      }
    }
    this.waves = this.waves.filter((w) => w.alive);
  }
}

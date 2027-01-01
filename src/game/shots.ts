import { Lobos } from "./lobos";
import { fazOrbe, pecasDoOrbe, type Vivo } from "./orbe";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { SKILL } from "@/sim/data/skills";
import type { TileWorld } from "@/sim/tiles";
import { sfx } from "./audio";
import { geoOf } from "./golpes-fx";
import { animeMaterial } from "./materials";
import { cone, ell, ring, sculpt, type Prim } from "./sculpt";
import type { VFX } from "./vfx";

// O que voa e o que fica fincado: flechas, magias, meteoro, chuva de flechas, armadilha, totem e o
// familiar. A regra (src/sim/tiles.ts) diz quando sai e quando acerta; aqui é só o desenho.

type Kind = "arrow" | "orb" | "ice" | "axe" | "rock";
interface Shot {
  vivo?: Vivo; // tem corpo e jeito próprios (orbe.ts)
  fogo?: boolean;
  m: THREE.Object3D;
  from: THREE.Vector3;
  sai?: () => THREE.Vector3; // de onde sai, medido na hora em que sai
  to: () => THREE.Vector3;
  t: number; // negativo = ainda não saiu
  dur: number;
  arc: number;
  color: string;
  kind: Kind;
  hit?: () => void;
}
const paintGeo = (g: THREE.BufferGeometry, hex: string) => {
  const c = new THREE.Color(hex), n = g.getAttribute("position").count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return g.index ? g.toNonIndexed() : g;
};
const r3 = (k: number) => new THREE.Vector3((Math.random() - 0.5) * k, (Math.random() - 0.5) * k, (Math.random() - 0.5) * k);

function halo() {
  const cv = document.createElement("canvas"), c = cv.getContext("2d")!, g = ((cv.width = cv.height = 64), c.createRadialGradient(32, 32, 0, 32, 32, 32));
  for (const [t, a] of [[0, 1], [0.18, 0.75], [0.45, 0.24], [0.75, 0.05], [1, 0]]) g.addColorStop(t, `rgba(255,255,255,${a})`);
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}
// flecha ao longo do +Z, grande o bastante pra ler de cima
function arrowGeo() {
  const parts = [paintGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 5).rotateX(Math.PI / 2), "#b98a52"), paintGeo(new THREE.ConeGeometry(0.05, 0.14, 4).rotateX(Math.PI / 2).translate(0, 0, 0.37), "#d8e0ea")];
  for (const a of [0, Math.PI / 2]) parts.push(paintGeo(new THREE.PlaneGeometry(0.13, 0.17).rotateX(Math.PI / 2).rotateZ(a).translate(0, 0, -0.25), "#f0ead8"));
  return mergeGeometries(parts)!;
}
const SEM_TIRO = new Set(["salto-cortante", "raizes", "martelo-luz", "ninar", "onda-som", "redemoinho-fogo"]); // o efeito delas já é a cena inteira
const IVORY = "#efe4c8";
// armadilha: arcos de ferro com espinhos em volta de uma chapa
export function trapGeo() {
  const p: Prim[] = [ring([0, 0.05, 0], 0.27, 0.026, "#6a5a4a", 0.004), ell([0, 0.035, 0], [0.12, 0.03, 0.12], "#8a7a62", 0.006)];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
    p.push(cone([s * 0.27, 0.05, c * 0.27], [s * 0.2, 0.25, c * 0.2], 0.026, 0.004, i % 2 ? IVORY : "#cfd6de", 0.004));
  }
  return sculpt(p, 0.014);
}
// totem: tronco entalhado com cara de urso, orelhas e a cuia da brasa em cima
export function totemGeo() {
  const W = "#8a5a34", D = "#54331c", R = "#b8382c";
  const p: Prim[] = [
    cone([0, 0, 0], [0, 1.0, 0], 0.155, 0.135, W, 0.02), cone([0, -0.02, 0], [0, 0.1, 0], 0.2, 0.17, D, 0.03),
    ell([0, 0.78, 0.05], [0.18, 0.17, 0.165], W, 0.03), ell([0, 0.7, 0.2], [0.075, 0.058, 0.07], "#c8955c", 0.02), ell([0, 0.735, 0.262], [0.03, 0.022, 0.02], "#1c1210", 0.004),
    ring([0, 0.5, 0], 0.15, 0.022, R, 0.006), ring([0, 0.28, 0], 0.158, 0.022, "#e0b23e", 0.006),
    cone([0, 0.99, 0], [0, 1.1, 0], 0.12, 0.19, D, 0.012), ell([0, 1.12, 0], [0.15, 0.03, 0.15], "#ff9a3a", 0.004),
  ];
  for (const q of [1, -1]) p.push(ell([q * 0.14, 0.93, 0.02], [0.062, 0.066, 0.036], W, 0.014), ell([q * 0.072, 0.82, 0.185], [0.026, 0.024, 0.02], "#ffb04a", 0), cone([q * 0.036, 0.655, 0.225], [q * 0.036, 0.6, 0.23], 0.014, 0.003, IVORY, 0.002), cone([q * 0.15, 0.42, 0.02], [q * 0.27, 0.3, 0.02], 0.034, 0.012, D, 0.012));
  return sculpt(p, 0.02);
}

// totem de guerra: poste pintado de vermelho, caveira de touro com chifres, duas armas cruzadas e fitas
// Totem de Pedra: um marco grosso, gasto, com a cara de quem não gosta de visita
export function totemPedraGeo() {
  const P = "#a8b0a0", S = "#7c8478", E = "#565e54", M = "#7a9a58", p: Prim[] = [
    cone([0, -0.05, 0], [0, 0.2, 0], 0.36, 0.31, S, 0.06), cone([0, 0.12, 0], [0, 0.95, 0], 0.3, 0.27, P, 0.07), ell([0, 1.02, 0], [0.29, 0.24, 0.27], P, 0.07),
    // testa pesada, nariz e queixo
    ell([0, 1.0, 0.2], [0.25, 0.065, 0.1], P, 0.04), cone([0, 0.98, 0.26], [0, 0.72, 0.33], 0.045, 0.075, P, 0.03), ell([0, 0.46, 0.25], [0.19, 0.09, 0.09], P, 0.05),
    ell([0, 0.58, 0.29], [0.13, 0.03, 0.05], E, 0.01), ring([0, 0.3, 0], 0.31, 0.03, S, 0.02),
    ell([-0.16, 1.2, 0.02], [0.13, 0.05, 0.12], M, 0.03), ell([0.2, 0.2, 0.18], [0.1, 0.09, 0.08], M, 0.03),
  ];
  for (const q of [1, -1]) p.push(ell([q * 0.115, 0.89, 0.255], [0.06, 0.042, 0.04], E, 0.012), ell([q * 0.29, 0.86, 0], [0.07, 0.17, 0.09], P, 0.04), ell([q * 0.075, 0.575, 0.325], [0.022, 0.035, 0.02], "#d0d4c4", 0.006));
  return sculpt(p, 0.02);
}
export function totemGuerraGeo() {
  const W = "#6a4a36", D = "#3e2618", R = "#c8322a", M = "#b8c0cc";
  const p: Prim[] = [
    cone([0, 0, 0], [0, 1.12, 0], 0.13, 0.11, W, 0.02), cone([0, -0.02, 0], [0, 0.1, 0], 0.21, 0.16, D, 0.03),
    ring([0, 0.3, 0], 0.135, 0.028, R, 0.006), ring([0, 0.4, 0], 0.132, 0.018, "#e0b23e", 0.006), ring([0, 0.62, 0], 0.13, 0.028, R, 0.006),
    // caveira
    ell([0, 1.08, 0.1], [0.15, 0.12, 0.12], IVORY, 0.03), ell([0, 0.94, 0.18], [0.085, 0.13, 0.075], IVORY, 0.04), ell([0, 0.84, 0.215], [0.06, 0.035, 0.05], "#d8c8a4", 0.012),
  ];
  for (const q of [1, -1]) p.push(
    ell([q * 0.075, 1.06, 0.2], [0.036, 0.034, 0.03], "#1c1210", 0.004), ell([q * 0.028, 0.86, 0.255], [0.014, 0.02, 0.012], "#1c1210", 0.002),
    cone([q * 0.11, 1.14, 0.08], [q * 0.3, 1.2, 0.1], 0.05, 0.042, "#d8c8a4", 0.02), cone([q * 0.3, 1.2, 0.1], [q * 0.4, 1.42, 0.14], 0.042, 0.006, "#5a4030", 0.02),
    // machados cruzados atrás
    cone([q * -0.3, 0.5, -0.1], [q * 0.32, 1.36, -0.12], 0.026, 0.022, D, 0.004), ell([q * 0.35, 1.27, -0.12], [0.11, 0.13, 0.024], M, 0.01), ell([q * 0.27, 1.34, -0.12], [0.05, 0.05, 0.03], "#5a6270", 0.006),
    // fitas
    cone([q * 0.13, 0.62, 0.04], [q * 0.24, 0.24, 0.1], 0.03, 0.014, R, 0.006), cone([q * 0.12, 0.6, 0.08], [q * 0.17, 0.32, 0.18], 0.024, 0.01, "#e8b83e", 0.006),
  );
  return sculpt(p, 0.018);
}

// o que os tiros precisam saber do mundo: o seu, ou o pedaço que se vê de outro jogador
export interface MundoDosTiros { mobs: TileWorld["mobs"]; me: { facing: number; dead: boolean }; ch: { d: { cls: string } }; props: { id: number; kind: string; x: number; z: number; t: number; age: number }[]; buff(id: string): unknown }
let pecas: { arrow: THREE.BufferGeometry; ball: THREE.BufferGeometry; ice: THREE.BufferGeometry; shaft: THREE.MeshBasicMaterial; solid: THREE.Material; cravo: THREE.Material; made: Partial<Record<string, THREE.BufferGeometry>> } | null = null; // as mesmas pra todo mundo
const asPecas = () => (pecas ??= {
  arrow: arrowGeo(), ball: new THREE.SphereGeometry(1, 14, 10), ice: new THREE.ConeGeometry(0.1, 0.62, 5).rotateX(Math.PI / 2), shaft: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), solid: animeMaterial({ char: true }),
  cravo: animeMaterial({ vertexColors: true }), made: {}, // o que fica fincado no chão usa o material do cenário (terra-fx.ts conta por quê)
});
// sino da vigília: dois postes, a travessa, e o sino solto no meio (ele balança sozinho)
export function sinoVigiliaGeo() {
  const W = "#8a6a44", D = "#5e4428", O = "#ffd76a", C = "#fff2c0", p: Prim[] = [ell([0, 0.03, 0], [0.46, 0.06, 0.3], "#b8b0a0", 0.02), cone([-0.42, 1.38, 0], [0.42, 1.38, 0], 0.045, 0.045, W, 0.01), cone([0, 1.38, 0], [0, 1.62, 0], 0.05, 0.012, O, 0.01), ell([0, 1.64, 0], [0.045, 0.045, 0.045], C, 0.004)];
  for (const q of [1, -1]) p.push(cone([q * 0.36, 0, 0], [q * 0.34, 1.4, 0], 0.06, 0.05, W, 0.012), cone([q * 0.35, 0.2, 0], [q * 0.35, 0.28, 0], 0.075, 0.075, D, 0.006), ell([q * 0.43, 1.38, 0], [0.055, 0.055, 0.055], O, 0.006), cone([q * 0.35, 1.05, 0], [q * 0.16, 1.36, 0], 0.03, 0.026, D, 0.008));
  return sculpt(p, 0.032);
}
const sinoGeo = () => sculpt([cone([0, -0.02, 0], [0, -0.16, 0], 0.07, 0.15, "#ffd76a", 0.03), cone([0, -0.16, 0], [0, -0.46, 0], 0.15, 0.22, "#ffcf58", 0.03), ring([0, -0.47, 0], 0.235, 0.03, "#fff2c0", 0.01), ring([0, -0.3, 0], 0.185, 0.014, "#c8902a", 0.006), ell([0, -0.52, 0], [0.06, 0.07, 0.06], "#8a6a30", 0.01), ring([0, 0.02, 0], 0.045, 0.016, "#c8902a", 0.004)], 0.026);
// falcão: o corpo numa peça, cada asa noutra, com o eixo no ombro
const falcaoGeo = () => sculpt([ell([0, 0, 0], [0.085, 0.08, 0.17], "#a87a4c", 0.03), ell([0, -0.03, 0.05], [0.07, 0.06, 0.12], "#f0e0c0", 0.02), ell([0, 0.05, 0.19], [0.062, 0.06, 0.068], "#8a5e38", 0.02), cone([0, 0.045, 0.24], [0, 0.015, 0.31], 0.024, 0.004, "#ffcf58", 0.004), ...[1, -1].flatMap((q) => [ell([q * 0.036, 0.07, 0.23], [0.012, 0.012, 0.012], "#1a1410", 0.001), cone([q * 0.03, -0.06, 0], [q * 0.035, -0.13, -0.05], 0.014, 0.006, "#ffcf58", 0.004)]), ...[-0.05, 0, 0.05].map((x) => cone([x * 0.5, 0.0, -0.14], [x * 2, 0.0, -0.4], 0.035, 0.018, x ? "#8a5e38" : "#c09a68", 0.01))], 0.02);
const asaGeo = (q: number) => sculpt([cone([0, 0, 0.03], [q * 0.24, 0.02, 0.06], 0.045, 0.034, "#a87a4c", 0.012), cone([q * 0.24, 0.02, 0.06], [q * 0.5, 0, -0.02], 0.034, 0.014, "#8a5e38", 0.012), ell([q * 0.13, 0, -0.05], [0.16, 0.016, 0.13], "#b98a58", 0.02), ell([q * 0.33, 0, -0.04], [0.18, 0.014, 0.1], "#a87a4c", 0.02), ...[0, 1, 2, 3, 4, 5, 6].map((i) => cone([q * (0.05 + i * 0.07), -0.004, -0.04], [q * (0.06 + i * 0.085), -0.01, -0.21 + Math.max(0, i - 3) * 0.03], 0.044, 0.02, i % 2 ? "#7a5232" : "#9a6e44", 0.016))], 0.02);
export class Shots {
  private list: Shot[] = [];
  private props = new Map<number, THREE.Mesh>();
  private wisp: THREE.Group;
  private geo = asPecas();
  private shaft = this.geo.shaft;
  private solid = this.geo.solid;
  private cravo = this.geo.cravo;
  private made = this.geo.made;
  private time = 0;
  // o que anda com a pessoa: o martelo de luz que dá voltas e o falcão
  private malho: THREE.Group | null = null;
  private ave: { g: THREE.Group; asas: THREE.Object3D[]; t: number; alvo: (() => THREE.Vector3) | null; de: THREE.Vector3 } | null = null;
  mergulha(alvo: () => THREE.Vector3) { if (this.ave) (this.ave.t = 0), (this.ave.alvo = alvo), this.ave.de.copy(this.ave.g.position); }
  private lobos: Lobos | null = null;
  // o lobo (e a matilha) vai pra cima do alvo: a regra avisa a cada mordida
  morde(alvo: () => THREE.Vector3, todos: boolean, raio?: number) { this.lobos?.morde(alvo, todos, raio); }
  private companhia(dt: number) {
    const W = this.world, vivo = !W.me.dead, gira = vivo && !!W.buff("martelo-orbital"), voa = vivo && !!W.buff("falcao");
    if (W.ch.d.cls === "cacador") { const um = vivo && !!W.buff("lobo"), tres = vivo && !!W.buff("matilha"); if ((um || tres) && !this.lobos) this.lobos = new Lobos(this.scene, this.me); this.lobos?.update(dt, W.me.facing, um, tres); }
    if (gira && !this.malho) { const g = (this.malho = new THREE.Group()), m = new THREE.Mesh(geoOf("malho"), this.solid), h = this.glow("#ffd45a", 0.3); m.rotation.z = Math.PI / 2, m.position.set(0, 0, 0), m.scale.setScalar(0.72), (h.children[0].visible = false), h.position.set(-0.17, 0, 0), g.add(m, h), this.scene.add(g); }
    if (this.malho) {
      this.malho.visible = gira;
      if (gira) { // uma volta por segundo: é o passo em que a regra bate
        const a = this.time * Math.PI * 2, r = 1.7; this.malho.position.set(this.me.x + Math.cos(a) * r, 0.95 + Math.sin(a * 2) * 0.1, this.me.z + Math.sin(a) * r), (this.malho.rotation.y = -a), (this.malho.children[0].rotation.x = this.time * 9);
        for (let i = 0; i < 2; i++) this.vfx.spark({ pos: this.malho.position.clone().add(r3(0.3)), vel: new THREE.Vector3(Math.sin(a) * 1.5, 0.2, -Math.cos(a) * 1.5), color: "#ffffff", color2: "#ffcf5a", life: 0.42, size: 6, drag: 1 });
      }
    }
    if (voa && !this.ave) { const g = new THREE.Group(), asas = [1, -1].map((q) => { const m = new THREE.Mesh((this.made["asa" + q] ??= asaGeo(q)), this.solid); m.position.set(q * 0.06, 0.03, 0.02); return m; }); g.add(new THREE.Mesh((this.made.falcao ??= falcaoGeo()), this.solid), ...asas), g.scale.setScalar(1.25), g.position.set(this.me.x, 5, this.me.z - 3), this.scene.add(g), (this.ave = { g, asas, t: 9, alvo: null, de: new THREE.Vector3() }); }
    const A = this.ave;
    if (!A) return;
    A.g.visible = voa;
    if (!voa) return void (A.alvo = null);
    A.t += dt;
    const a = this.time * 1.5, ronda = new THREE.Vector3(this.me.x + Math.cos(a) * 1.5, 2.5 + Math.sin(this.time * 2.2) * 0.16, this.me.z + Math.sin(a) * 1.5), era = A.g.position.clone();
    let bate = 9, abre = 0.5;
    if (A.alvo && A.t < 0.3) { const k = A.t / 0.3, fim = A.alvo(); A.g.position.lerpVectors(A.de, new THREE.Vector3(fim.x, 1.1, fim.z), k * k), (bate = 0), (abre = -0.5); }
    else if (A.alvo && A.t < 0.85) A.g.position.lerp(ronda, 1 - Math.exp(-5 * dt)), (A.g.position.y += dt * 1.6), (bate = 20);
    else (A.alvo = null), A.g.position.lerp(ronda, era.distanceTo(ronda) > 9 ? 1 : 1 - Math.exp(-4 * dt));
    const d = A.g.position.clone().sub(era); if (d.lengthSq() > 1e-6) { const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(d, new THREE.Vector3(), new THREE.Vector3(0, 1, 0))); A.g.quaternion.slerp(q, 1 - Math.exp(-10 * dt)); }
    A.asas.forEach((m, i) => (m.rotation.z = (i ? -1 : 1) * (bate ? Math.sin(this.time * bate) * abre + 0.12 : 0.9), (m.rotation.y = bate ? 0 : (i ? -1 : 1) * -0.9)));
  }

  constructor(private scene: THREE.Scene, private vfx: VFX, private world: MundoDosTiros, private me: THREE.Vector3) {
    this.wisp = this.glow("#d8a0ff", 0.1);
    this.wisp.visible = false;
    scene.add(this.wisp);
  }
  private halo: THREE.Texture | null = null;
  // bola de luz: miolo branco e halo da cor, que some aos poucos
  private glow(color: string, r: number) {
    const g = new THREE.Group();
    const a = new THREE.Mesh(this.geo.ball, new THREE.MeshBasicMaterial({ color: "#fffaf0" })), b = new THREE.Sprite(new THREE.SpriteMaterial({ map: (this.halo ??= halo()), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    a.scale.setScalar(r * 0.55);
    b.scale.setScalar(r * 5.2);
    g.add(a, b);
    return g;
  }
  private make(kind: Kind, color: string, size: number): THREE.Object3D {
    if (kind === "arrow") return new THREE.Mesh(this.geo.arrow, this.shaft);
    if (kind === "ice") {
      const m = new THREE.Mesh(this.geo.ice, new THREE.MeshBasicMaterial({ color: "#d8f4ff" }));
      m.scale.setScalar(size);
      return m;
    }
    if (kind === "rock") {
      const g = this.glow("#ff6a1a", 0.62), m = new THREE.Mesh(geoOf("brasa"), this.solid);
      g.children[0].visible = false;
      m.scale.setScalar(2.4);
      m.position.y = -0.5;
      g.add(m);
      return g;
    }
    return this.glow(color, 0.15 * size);
  }
  fire(kind: Kind, color: string, from: THREE.Vector3, to: () => THREE.Vector3, dur: number, delay = 0, o: { size?: number; arc?: number; hit?: () => void; sai?: string; fogo?: boolean } = {}) {
    const vivo = o.sai === "orbe" ? fazOrbe() : undefined, m = vivo ?? this.make(kind, color, o.size ?? 1);
    m.visible = false;
    this.scene.add(m);
    this.list.push({ vivo, m, from, to, t: -delay, dur: Math.max(0.05, dur), arc: o.arc ?? 0, color, kind, hit: o.hit, fogo: o.sai === "bola" || o.fogo, sai: o.sai && this.origem ? () => this.origem!(o.sai!) : undefined });
  }
  origem: ((kind: string) => THREE.Vector3) | null = null; // boca da arma ou palma, de quem desenha o personagem
  private hand() {
    const f = this.world.me.facing;
    return new THREE.Vector3(this.me.x + Math.sin(f) * 0.45, 1.05, this.me.z + Math.cos(f) * 0.45);
  }

  // o que um monstro atira: bola de luz ou coisa jogada, da cor dele, até o jogador
  foe(e: { id: number; t: number; color: string }) {
    const m = this.world.mobs.find((q) => q.id === e.id), f = m?.facing ?? 0;
    if (m) this.fire("orb", e.color, new THREE.Vector3(m.pos.x + Math.sin(f) * 0.4, 1, m.pos.z + Math.cos(f) * 0.4), () => new THREE.Vector3(this.me.x, 0.85, this.me.z), e.t, 0, { size: 0.8, arc: 0.35 });
  }
  // algo sai do personagem (ou do totem) e chega no monstro em t segundos
  shot(e: { id: number; t: number; kind: string; n?: number }) {
    const mob = this.world.mobs.find((m) => m.id === e.id);
    if (!mob) return;
    const p = mob.pos as THREE.Vector3, last = new THREE.Vector3(p.x, 0.75, p.z);
    const to = () => (mob.sim.state === "dead" ? last : last.set(p.x, 0.75, p.z));
    const s = SKILL[e.kind], color = s?.color ?? "#ffe0a0", cls = this.world.ch.d.cls;
    if (e.kind === "totem-brasa") {
      const q = this.world.props.find((x) => x.id === e.n);
      if (q) this.fire("orb", "#ff8a2a", new THREE.Vector3(q.x, 1.2, q.z), to, e.t, 0, { size: 0.8, arc: 0.4, fogo: true });
      return;
    }
    if (e.kind === "bote") return void this.morde(() => p, false); // quem vai é o lobo
    if (e.kind === "familiar") return this.fire("orb", "#d8a0ff", this.wisp.position.clone(), to, e.t, 0, { size: 0.75 }), sfx.magic(1.5);
    // a mão solta um instante depois do começo do gesto
    const lead = Math.min(0.16, e.t * 0.55), n = e.n ?? 1;
    for (let i = 0; i < n; i++) {
      const mag = cls === "mago" || cls === "clerigo" || cls === "bardo", kind: Kind = mag ? (e.kind === "estaca" ? "ice" : "orb") : "arrow", col = e.kind === "auto" ? (cls === "mago" ? "#a8c0ff" : cls === "bardo" ? "#8fe8d0" : mag ? "#ffe2a0" : "") : color;
      this.fire(kind, col, this.hand(), to, e.t - lead, lead + i * 0.2, { sai: e.kind, size: e.kind === "auto" ? 0.85 : 1.25, arc: kind === "arrow" ? 0.12 : 0, hit: e.kind === "auto" ? undefined : () => this.vfx.ring(new THREE.Vector3(last.x, 0, last.z), 0.95, 0.28, col, 0.2) });
    }
  }
  // golpe de área a caminho do quadrado
  // esculpe antes da hora o que esta classe finca no chão
  aquece(cls: string) {
    const l: [string, () => THREE.BufferGeometry][] = cls === "barbaro" ? [["totem-brasa", totemGeo], ["totem-guerra", totemGuerraGeo], ["totem-pedra", totemPedraGeo]] : cls === "cacador" ? [["espinhos", trapGeo]] : [];
    if (cls === "mago") setTimeout(pecasDoOrbe, 1000);
    l.forEach(([k, f], i) => setTimeout(() => void (this.made[k] ??= f()), 1200 + i * 300));
  }
  // `vivo`: o inimigo que ela segue até cair
  lob(id: string, at: THREE.Vector3, t: number, vivo?: () => THREE.Vector3) {
    if (SEM_TIRO.has(id)) return;
    const s = SKILL[id], fim = at.clone().setY(0.5), vai = () => { const q = vivo?.(); return q ? fim.setX(q.x).setZ(q.z) : fim; }, lead = Math.min(0.16, t * 0.55);
    if (id === "meteoro") {
      this.fire("rock", s.color, at.clone().add(new THREE.Vector3(-3.2, 9, -1.5)), () => vai().setY(0.3), 0.55, t - 0.55);
    } else if (id === "explosiva") this.fire("arrow", s.color, this.hand(), vai, t - lead, lead, { arc: 0.4, sai: id });
    else if (id !== "salto" && id !== "rede" && id !== "colunas" && id !== "ciranda") this.fire("orb", s.color, this.hand(), vai, t - lead, lead, { sai: id, size: id === "bola" ? 1.9 : 1.3, arc: 0.3 });
  }
  // atravessa uma linha de quadrados
  line(id: string, tiles: THREE.Vector3[], pace: number) {
    if (!tiles.length || SEM_TIRO.has(id)) return;
    const s = SKILL[id], end = tiles[tiles.length - 1].clone().setY(0.85), from = this.hand().setY(0.85);
    this.fire(id === "orbe" ? "orb" : "arrow", s.color, from, () => end, Math.max(0.12, pace * tiles.length), 0.16, { size: id === "orbe" ? 3.8 : 2.4, sai: id });
  }
  // o rastro diz do que é feito o tiro: fogo deixa língua e fumaça, gelo deixa névoa fria, o resto deixa um véu de luz e riscos
  private cauda(s: Shot, p: THREE.Vector3, to: THREE.Vector3, dt: number) {
    const V = this.vfx, d = to.clone().sub(s.from).normalize(), t = d.clone().multiplyScalar(-1.4), n = (q: number) => Math.floor(q * dt * 60) + (Math.random() < (q * dt * 60) % 1 ? 1 : 0), G = s.kind === "rock", fogo = G || s.fogo;
    if (fogo) {
      for (let i = 0; i < n(G ? 4 : 1.6); i++) V.spark({ pos: p.clone().addScaledVector(d, -Math.random() * (G ? 0.9 : 0.35)).add(r3(G ? 0.55 : 0.12)), vel: t.clone().add(r3(0.8)), color: "#ffd070", color2: "#e8480e", life: G ? 0.4 : 0.26, size: G ? 34 : 15, drag: 1, tipo: "fogo" });
      if (Math.random() < dt * (G ? 40 : 14)) V.puff({ pos: p.clone().addScaledVector(d, G ? -1.2 : -0.5), vel: r3(0.5), color: "#9a8a80", color2: "#6a605c", life: G ? 0.8 : 0.45, size: G ? 26 : 11, drag: 1, fumo: true });
    } else if (s.kind === "ice") for (let i = 0; i < n(1); i++) V.puff({ pos: p.clone().addScaledVector(d, -0.2), vel: t.clone().multiplyScalar(0.4).add(r3(0.4)), color: "#e6f6ff", color2: "#a8d4ee", life: 0.35, size: 9, drag: 2, fumo: true });
    else if (s.kind === "orb") for (let i = 0; i < n(1); i++) V.spark({ pos: p.clone().add(r3(0.08)), vel: t.clone().multiplyScalar(0.3), color: s.color, color2: s.color, life: 0.24, size: 11, drag: 1, tipo: "veu" });
    for (let i = 0; i < n(s.kind === "arrow" ? 0.8 : 1.2); i++) V.spark({ pos: p.clone().add(r3(G ? 0.7 : 0.12)), vel: t.clone().multiplyScalar(2).add(r3(1)), color: fogo ? "#ffe0a0" : "#ffffff", color2: fogo ? "#ff7a1a" : s.color, life: G ? 0.5 : 0.28, size: G ? 5 : 2.6, drag: 1 });
  }
  reset() {
    for (const s of this.list) this.scene.remove(s.m);
    for (const m of this.props.values()) this.scene.remove(m);
    this.list = [];
    this.props.clear();
  }

  dispose() {
    this.reset(), this.wisp.removeFromParent(), this.malho?.removeFromParent(), this.ave?.g.removeFromParent(), this.lobos?.reset();
  }
  update(dt: number) {
    this.time += dt;
    for (const s of [...this.list]) {
      s.t += dt;
      if (s.t < 0) continue;
      if (s.sai) (s.from = s.sai()), (s.sai = undefined);
      const k = Math.min(1, s.t / s.dur), to = s.to(), p = s.m.position;
      p.lerpVectors(s.from, to, k);
      p.y += Math.sin(k * Math.PI) * s.arc;
      s.m.visible = true;
      if (s.kind === "arrow" || s.kind === "ice") {
        // aponta pra onde vai, já contando a curva
        const d = to.clone().sub(s.from);
        d.y += Math.cos(k * Math.PI) * Math.PI * s.arc;
        s.m.lookAt(p.clone().add(d));
      } else if (s.kind === "rock") s.m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), s.from.clone().sub(to).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.time * 5)); // o fogo fica pra trás
      if (s.vivo) s.vivo.vive(dt, k, this.vfx);
      else if (s.color) this.cauda(s, p, to, dt);
      if (k < 1) continue;
      s.vivo?.morre(this.vfx);
      this.scene.remove(s.m);
      this.list.splice(this.list.indexOf(s), 1);
      s.hit?.();
    }
    // armadilhas e totens
    const live = new Set<number>();
    for (const q of this.world.props) {
      if (q.kind === "historia-pescador") continue; // a cópia é um retrato do jogador (Game.castFx)
      live.add(q.id);
      let m = this.props.get(q.id);
      if (!m) {
        const g = (this.made[q.kind] ??= q.kind === "espinhos" ? trapGeo() : q.kind === "totem-guerra" ? totemGuerraGeo() : q.kind === "totem-pedra" ? totemPedraGeo() : q.kind === "sino-vigilia" ? sinoVigiliaGeo() : totemGeo());
        m = new THREE.Mesh(g, this.cravo);
        m.castShadow = m.receiveShadow = true;
        m.position.set(q.x, 0, q.z);
        this.scene.add(m);
        this.props.set(q.id, m);
        if (q.kind === "sino-vigilia") { const b = new THREE.Mesh((this.made.sino ??= sinoGeo()), this.cravo); b.position.y = 1.3, (b.castShadow = true), m.add(b); }
      }
      const k = Math.min(1, q.age / 0.25), out = Math.min(1, q.t / 0.25);
      if (q.kind === "totem-guerra") {
        m.position.y = -1.3 * (1 - k) - 1.5 * (1 - out);
        // a borda de até onde ele alcança, em brasas que correm no chão
        const R = SKILL[q.kind].range! + 0.5, col = SKILL[q.kind].color;
        for (let i = 0; i < 2; i++) { const a = this.time * 1.4 + i * Math.PI + Math.random() * 0.5; this.vfx.spark({ pos: new THREE.Vector3(q.x + Math.cos(a) * R, 0.1, q.z + Math.sin(a) * R), vel: new THREE.Vector3(0, 0.5, 0), color: "#ffe0c0", color2: col, life: 0.9, size: 3.6, drag: 1 }); }
        if (Math.random() < dt * 0.9) this.vfx.ring(new THREE.Vector3(q.x, 0, q.z), R, 0.9, col, 0.4);
      } else if (q.kind === "totem-pedra") {
        // a cada três segundos ele pula e bate no chão
        const f = (q.age + 2.6) % 3, pula = f > 2.62 ? Math.sin(((f - 2.62) / 0.38) * Math.PI) : 0;
        m.position.y = -1.3 * (1 - k) - 1.4 * (1 - out) + pula * 0.5;
        m.rotation.z = pula * 0.06;
        m.scale.set(1.1 + pula * -0.05, 1.1 + pula * 0.08, 1.1);
      } else if (q.kind === "sino-vigilia") {
        m.position.y = -1.7 * (1 - k) - 1.8 * (1 - out);
        // toca a cada dois segundos, no passo da regra: o balanço é mais forte logo depois do toque
        const f = (q.age + 1.6) % 2; m.children[0].rotation.z = Math.sin(f * 7.5) * 0.55 * Math.exp(-f * 1.5);
        const R = SKILL[q.kind].range! + 0.5, a = this.time * 0.9 + Math.random() * 6.28; if (Math.random() < dt * 24) this.vfx.spark({ pos: new THREE.Vector3(q.x + Math.cos(a) * R, 0.08, q.z + Math.sin(a) * R), vel: new THREE.Vector3(0, 0.5, 0), color: "#ffffff", color2: "#ffe9b0", life: 0.9, size: 4, drag: 1 });
      } else if (q.kind === "totem-brasa") {
        m.position.y = -1.1 * (1 - k) - 1.2 * (1 - out);
        if (Math.random() < dt * 34) this.vfx.spark({ pos: new THREE.Vector3(q.x + (Math.random() - 0.5) * 0.2, 1.15, q.z + (Math.random() - 0.5) * 0.2), vel: new THREE.Vector3((Math.random() - 0.5) * 0.3, 1.3, 0), color: "#ffd070", color2: "#e8480e", life: 0.4, size: 13, drag: 1, tipo: "chama" });
      } else m.scale.setScalar((0.6 + 0.4 * k) * 1.15);
    }
    for (const [id, m] of this.props) if (!live.has(id)) this.scene.remove(m), this.props.delete(id);
    this.companhia(dt);
    // familiar: dá voltas devagar por cima do ombro
    const on = !!this.world.buff("familiar") && !this.world.me.dead;
    this.wisp.visible = on;
    if (on) {
      const a = this.time * 1.7, p = new THREE.Vector3(this.me.x + Math.cos(a) * 0.62, 1.75 + Math.sin(this.time * 2.6) * 0.1, this.me.z + Math.sin(a) * 0.45);
      this.wisp.position.lerp(p, this.wisp.position.distanceTo(p) > 5 ? 1 : 1 - Math.exp(-6 * dt));
      if (Math.random() < dt * 14) this.vfx.spark({ pos: this.wisp.position.clone(), vel: r3(0.4), color: "#ffffff", color2: "#c080ff", life: 0.5, size: 2.6, drag: 1 });
    }
  }
}

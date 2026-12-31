import * as THREE from "three";
import { SKILL } from "../sim/data/skills";
import { sfx } from "./audio";
import type { GolpesHeroi } from "./golpes-heroi";
import { HERO_SCALE, type Hero } from "./hero";
import type { Shots } from "./shots";
import type { VFX } from "./vfx";

// A CENA DE UMA HABILIDADE, seja sua ou de outro jogador: a luz e o som (golpes-heroi.ts), o que voa (shots.ts) e a arma que sai da mão (aqui).
export interface Palco { cena: GolpesHeroi; shots: Shots; voa: Arremessos; hero: Hero; vfx: VFX }
type Dono = { x: number; z: number; facing: number };
// `at`: o lugar escolhido no chão; `mob`: o inimigo mirado (ou o que ela segue até cair); `copia`: quanto dura o retrato da História de Pescador
export function encena(P: Palco, id: string, q: THREE.Vector3[], me: THREE.Vector3, m: Dono, at: [number, number] | null, mob: { x: number; z: number; pos: unknown } | null, copia?: number) {
  const s = SKILL[id], mira = !!mob && (s.range ?? 0) > 1 && s.kind !== "line" && s.kind !== "cone";
  const alvo = at ? new THREE.Vector3(at[0], 0, at[1]) : mira ? new THREE.Vector3(mob!.x, 0, mob!.z) : null, vivo = mob ? () => mob.pos as THREE.Vector3 : undefined;
  P.cena.usa(id, q, me, m.facing, alvo, vivo);
  // História de Pescador: fica um retrato dele no lugar, parado como estava
  if (id === "historia-pescador" && copia) P.cena.fx.em(0.2, () => P.vfx.afterimage(P.hero.rig, s.color, copia, 0.9));
  const p = alvo ?? q[0], d = p ? Math.max(Math.abs(p.x - m.x), Math.abs(p.z - m.z)) : 1;
  if ((s.kind === "blast" || s.kind === "leap") && p) P.shots.lob(id, p, s.delay ?? 0.26 + d * 0.045, s.kind === "blast" ? vivo : undefined);
  else if (id === "perfurante" || id === "orbe") P.shots.line(id, q, s.pace ?? 0.05);
  else if (id === "machado-voa") P.voa.machado(q, s.color);
  else if (id === "adaga" && P.hero.weapon === "daggers") P.cena.fx.em(0.17, () => P.hero.bare(0.3)); // a mão fica vazia até puxar outra
  else if (id === "arremesso") P.voa.escudo(q, s.color);
}

export class Arremessos {
  constructor(private scene: THREE.Scene, private vfx: VFX, private hero: Hero, private pos: THREE.Vector3) {}
  update(dt: number) { this.passaMachado(dt), this.passaEscudo(dt); }
  limpa() { this.axe?.m.removeFromParent(), this.disc?.m.removeFromParent(), (this.axe = this.disc = null); }

  // machado arremessado: vai girando até o fim da linha e volta pra mão
  private axe: { m: THREE.Mesh; to: THREE.Vector3; from: THREE.Vector3; t: number; dur: number; color: string; voltas: number } | null = null;
  machado(t: THREE.Vector3[], color: string) {
    const src = this.hero.rig.weapon;
    if (!src || !t.length) return;
    if (this.axe) this.scene.remove(this.axe.m);
    const m = new THREE.Mesh(src.geometry, src.material);
    m.castShadow = true;
    m.layers.mask = src.layers.mask;
    m.scale.setScalar(HERO_SCALE);
    m.visible = false;
    this.scene.add(m);
    const dur = t.length * 0.14 + 0.1;
    this.axe = { m, to: t[t.length - 1].clone().setY(0.8), from: this.pos.clone().setY(1), t: -0.16, dur, color, voltas: Math.max(1, Math.round(t.length * 0.5)) };
    this.hero.bare(dur + 0.16);
  }
  private passaMachado(dt: number) {
    const a = this.axe;
    if (!a) return;
    if ((a.t += dt) < 0) return;
    const k = a.t / a.dur;
    if (k >= 1) return void (this.scene.remove(a.m), (this.axe = null));
    a.m.visible = true;
    const vai = k < 0.5, u = vai ? k * 2 : k * 2 - 1, casa = this.pos.clone().setY(1), p = vai ? a.from.clone().lerp(a.to, u) : a.to.clone().lerp(casa, u);
    p.y += Math.sin(u * Math.PI) * 0.3;
    // roda de ponta a ponta, por cima da cabeça, com o fio sempre puxando a volta: na chegada a cabeça do machado está descendo, de corte.
    // o plano da roda tomba um pouco pra câmera, senão, jogado pra longe ou pra perto, só se veria a quina
    const f = (vai ? a.to.clone().sub(a.from) : casa.sub(a.to)).setY(0).normalize(), lado = new THREE.Vector3(-f.z, 0, f.x).multiplyScalar(f.x < 0 ? -1 : 1), eixo = lado.multiplyScalar(0.78).add(new THREE.Vector3(0, 0.62, 0)).normalize(), alto = new THREE.Vector3().crossVectors(eixo, f).normalize();
    if (alto.y < 0) alto.negate();
    const g = (vai ? u * (a.voltas * 2 * Math.PI + 1.15) : 1.15 + u * (a.voltas * 2 * Math.PI - 1.15)) - 0.2, cabo = alto.clone().multiplyScalar(Math.cos(g)).addScaledVector(f, Math.sin(g)), fio = f.clone().multiplyScalar(Math.cos(g)).addScaledVector(alto, -Math.sin(g));
    a.m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(fio, new THREE.Vector3().crossVectors(cabo, fio), cabo));
    a.m.position.copy(p).addScaledVector(cabo, -0.5 * HERO_SCALE); // gira em volta da cabeça pesada, não da ponta do cabo
    // o fio risca a volta no ar
    for (const r of [0.34, 0.2]) this.vfx.spark({ pos: p.clone().addScaledVector(cabo, 0.32).addScaledVector(fio, r), color: "#ffffff", color2: a.color, life: r > 0.3 ? 0.26 : 0.18, size: r > 0.3 ? 5 : 3.4, drag: 0 });
  }

  // o escudo voa girando por cada alvo e volta pro braço
  private disc: { m: THREE.Mesh; at: THREE.Vector3[]; t: number; color: string } | null = null;
  escudo(at: THREE.Vector3[], color: string) {
    const src = this.hero.rig.shield ?? this.hero.rig.weapon; // sem escudo, voa o próprio martelo
    if (!src) return;
    if (this.disc) this.scene.remove(this.disc.m);
    const m = new THREE.Mesh(src.geometry, src.material);
    m.castShadow = true;
    m.layers.mask = src.layers.mask;
    m.scale.setScalar(HERO_SCALE * 1.15);
    m.visible = false;
    this.scene.add(m);
    this.disc = { m, at: [this.pos.clone(), ...at], t: -0.12, color };
    this.hero.bare(0.12 + this.discTime(at.length) + 0.2);
  }
  // sai em 0,08 s até o primeiro, 0,16 s entre um e outro (o mesmo tempo da regra)
  private discTime(n: number) {
    return 0.08 + (n - 1) * 0.16;
  }
  private passaEscudo(dt: number) {
    const d = this.disc;
    if (!d) return;
    const from = d.t;
    d.t += dt;
    if (d.t < 0) return;
    const n = d.at.length - 1, end = this.discTime(n), k = d.t < 0.08 ? 0 : Math.floor((d.t - 0.08) / 0.16) + 1;
    for (let i = 1; i <= n; i++) if (from < this.discTime(i) && d.t >= this.discTime(i)) {
      this.vfx.impact(d.at[i].clone().setY(0.85), i === 1, d.color);
      this.vfx.ring(d.at[i], 0.9, 0.28, d.color, 0.2);
      sfx.apara(true);
    }
    if (d.t >= end + 0.2) {
      this.scene.remove(d.m);
      this.disc = null;
      return;
    }
    const a = d.t >= end ? d.at[n] : d.at[k], b = d.t >= end ? this.pos : d.at[k + 1];
    const f = d.t >= end ? (d.t - end) / 0.2 : k ? (d.t - this.discTime(k)) / 0.16 : d.t / 0.08;
    d.m.visible = true;
    d.m.position.lerpVectors(a, b, f).setY(0.95 + Math.sin(f * Math.PI) * 0.15);
    d.m.rotation.set(0, 0, Math.PI / 2 - 0.35); // deitado, um pouco virado pra câmera
    d.m.rotateX(d.t * 34);
    for (let i = 0; i < 2; i++) this.vfx.spark({ pos: d.m.position.clone(), vel: new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.3, (Math.random() - 0.5) * 0.8), color: "#ffffff", color2: d.color, life: 0.35, size: 3.2, drag: 1 });
  }
}

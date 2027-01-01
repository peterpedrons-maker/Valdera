import { corpoDe } from "./lobos";
import type * as THREE from "three";
import { SKILL, classSkills } from "../sim/data/skills";
import type { EstadoOutro, Ev, TileWorld } from "../sim/tiles";
import { ladoDe } from "../sim/lado";
import { Arremessos, encena } from "./arremessos";
import { abafa, deixaPronto, som } from "./audio";
import type { GolpesFx } from "./golpes-fx";
import { GolpesHeroi } from "./golpes-heroi";
import type { Hero } from "./hero";
import { Shots } from "./shots";
import type { VFX } from "./vfx";
import { Vector3 } from "three";

// O QUE OUTRO JOGADOR FAZ, visto por você: a mesma cena das suas habilidades, no corpo dele. Vem do servidor em "deoutro" (servidor/luta.ts).
// Não treme a sua tela, não escreve número nem recado, e soa de onde ele está, mais baixo que o seu.
export class PalcoOutro {
  private cena: GolpesHeroi;
  private shots: Shots;
  private voa: Arremessos;
  private e: EstadoOutro | null = null;
  private me = { facing: 0, dead: false };
  constructor(scene: THREE.Scene, private vfx: VFX, G: GolpesFx, private W: TileWorld, private hero: Hero, private cls: string, private pos: THREE.Vector3, private amigo: (id: string) => THREE.Vector3 | null) {
    const eu = this;
    this.cena = new GolpesHeroi(vfx, G, hero, () => {});
    this.shots = new Shots(scene, vfx, { get mobs() { return W.mobs; }, me: this.me, ch: { d: { cls } }, get props() { return eu.e?.props ?? []; }, buff: (id) => eu.e?.b.includes(id) }, pos);
    this.shots.origem = (id) => this.cena.saida(id);
    this.voa = new Arremessos(scene, vfx, hero, pos);
    this.cena.aquece(cls), this.shots.aquece(cls);
    deixaPronto([...classSkills(cls as never).map((k) => k.id), "auto-" + hero.weapon], this.flauta);
  }
  private get flauta() { return this.hero.weapon === "flute"; }
  private ouve(f: () => void) { abafa(this.pos, this.flauta, f); }
  estado(e: EstadoOutro | null) {
    if (!e?.some !== !this.e?.some) this.hero.ghost(!!e?.some);
    this.e = e && { ...e, props: e.props.map((p) => ({ ...p })) };
  }
  // golpe comum da arma
  bate() { this.cena.automatico(), this.ouve(() => som("auto-" + this.hero.weapon)); }
  faz(e: Ev) {
    this.ouve(() => {
      if (e.k === "spell") {
        if (!SKILL[e.id]) return;
        const mob = e.al === undefined ? null : this.W.mobs.find((m) => m.id === e.al) ?? null;
        const l = ladoDe(e.id, e.tiles, this.pos, e.at ?? null, mob); if (l !== null) this.me.facing = l;
        this.hero.swing(e.id, 1, l);
        encena({ cena: this.cena, shots: this.shots, voa: this.voa, hero: this.hero, vfx: this.vfx }, e.id, e.tiles.map(([x, z]) => new Vector3(x, 0, z)), this.pos, { x: this.pos.x, z: this.pos.z, facing: this.me.facing }, e.at ?? null, mob, SKILL[e.id].dur);
      } else if (e.k === "shot") this.shots.shot(e);
      else if (e.k === "burst") this.cena.estoura(e.id, new Vector3(e.x, 0, e.z), e.r);
      else if (e.k === "pulso") (e.id === "lobo" || e.id === "matilha") && e.mob && this.shots.morde(() => e.mob!.pos as THREE.Vector3, e.id === "matilha", corpoDe(e.mob)), e.id === "falcao" && e.mob && this.shots.mergulha(() => e.mob!.pos as THREE.Vector3), this.cena.pulso(e.id, this.pos, new Vector3(e.x, 0, e.z), e.mob ? (e.mob.pos as THREE.Vector3) : null, this.me.facing, e.n);
      else if (e.k === "anjo") this.cena.anjo(this.pos);
      else if (e.k === "apoio" && e.em) { const p = this.amigo(e.em); if (p) this.cena.apoio(e.id, p, false); }
    });
  }
  update(dt: number, lado: number, caido: boolean) {
    (this.me.facing = lado), (this.me.dead = caido);
    const e = this.e;
    this.ouve(() => {
      if (e && !caido) {
        for (const b of e.b) SKILL[b]?.kind === "song" ? this.cena.cancao(b, this.pos, dt, b !== e.can, !!e.luta) : this.cena.aura(b, this.pos, dt);
        if (e.chan && SKILL[e.chan]) this.cena.canal(e.chan, this.pos, dt);
        if (this.cls === "barbaro" && e.furia) this.cena.fervendo(this.pos.clone().setY(1.5), e.furia / 100, dt);
      }
      if (e) for (const p of [...e.props]) if (((p.age += dt), (p.t -= dt)) <= 0) e.props.splice(e.props.indexOf(p), 1);
      this.shots.update(dt), this.voa.update(dt), this.cena.update(dt);
    });
  }
  dispose() { this.cena.limpa(), this.shots.dispose(), this.voa.limpa(); }
}

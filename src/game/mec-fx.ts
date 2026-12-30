import * as THREE from "three";
import type { MecDef } from "../sim/data/mec-chefes";
import type { Move } from "../sim/data/monsters";
import { GIRA, type MecViva } from "../sim/mec-chefe";
import { disco } from "../sim/formas";
import { Area } from "./avisos";
import type { GolpesFx } from "./golpes-fx";
import type { VFX } from "./vfx";

// O que se vê de uma fúria de chefe (sim/mec-chefe.ts). Investida, salto, varrida, puxão e rastro usam o vermelho e o efeito dos golpes
// normais (avisos.ts e golpes-fx.ts); aqui fica só o que é da fúria: o corpo dele em brasa, o círculo do redemoinho e da bomba, a guarda, o
// fio que liga o ajudante a ele e a bolsa de quem fugiu. VERMELHO é saia; AZUL é vá até ele.
const { sin, cos, max, min, random: rnd } = Math;
type P3 = THREE.Vector3;
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
// o estouro da bomba e da guarda, com a cara do dono
const ESTOURO: Record<string, string> = {
  "rei-sepulto": "sobe:mao", brandao: "terra", honorio: "chama", nalva: "tiro terra", arslan: "terra", olegario: "terra serragem", leocadia: "vento", casal: "terra", cevado: "raio onda", tomas: "terra",
  rangel: "terra", boldo: "terra", tiburcio: "corte terra", quadrado: "terra vento", "boca-larga": "onda", pavio: "fogo terra", balbina: "fogo terra", varro: "fogo terra",
  "dois-turnos": "uivo terra", fornalho: "fogo brasas", "mil-rebites": "terra garras", "dona-cinza": "fogo brasas", cabrestante: "corte vento", "lustre-mor": "fogo luz", "mestre-cinzel": "terra corte", esteio: "terra onda", rastrilho: "terra corte", "mae-jarras": "terra fogo", farda: "corte onda", "a-sede": "terra vento",
  trinco: "corte", sarnai: "fio", gaspar: "fio terra", capataz: "terra", celestino: "uivo", rendeira: "terra", anselma: "uivo terra", "cala-bico": "garras", "lobo-alfa": "garras", uivo: "garras",
};
interface Peca { m: THREE.Mesh; s: number }
export class MecFx {
  private v: MecViva | null = null;
  private area: Area | null = null;
  private obj: Peca | null = null;
  private guarda: THREE.Mesh | null = null;
  private quarto = 4; // a cada quarto da guarda que cai, ela trinca
  private t = 0;
  private chama = 0;
  constructor(private cena: THREE.Scene, private vfx: VFX, private golpes: GolpesFx) {}

  limpa() {
    this.area?.tira(), (this.area = null);
    if (this.obj) this.cena.remove(this.obj.m), (this.obj = null);
    if (this.guarda) this.cena.remove(this.guarda), this.guarda.geometry.dispose(), (this.guarda.material as THREE.Material).dispose(), (this.guarda = null);
    this.v = null;
  }
  private peca(id: string, x: number, z: number, alto: number, y = 0): Peca {
    const m = this.golpes.peca(id), g = m.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox!, s = alto / max(0.1, b.max.y, (b.max.x - b.min.x) * 0.9);
    m.position.set(x, y, z), m.scale.setScalar(s), (m.rotation.y = rnd() * 6);
    return { m, s };
  }
  private arma(v: MecViva) {
    this.limpa(), (this.v = v);
    const { d, m } = v;
    if (d.k === "bomba" || d.k === "redemoinho") this.area = new Area(this.cena, disco(m.x, m.z, v.raio), false);
    if (d.k === "persegue") this.area = new Area(this.cena, disco(m.x, m.z, 1.3), true);
    if (d.obj) this.obj = this.peca(d.obj, m.x, m.z, 0.8, 2.4);
    if (d.k === "escudo") {
      this.guarda = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), new THREE.MeshBasicMaterial({ color: d.c, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true }));
      this.cena.add(this.guarda), (this.quarto = 4);
    }
  }
  private brilho(p: P3, cor: string, n = 14, alto = 3) {
    for (let k = 0; k < n; k++) this.vfx.spark({ pos: v3(p.x + (rnd() - 0.5) * 0.8, 0.2 + rnd() * 0.5, p.z + (rnd() - 0.5) * 0.8), vel: v3((rnd() - 0.5) * 2, 1.4 + rnd() * alto, (rnd() - 0.5) * 2), color: "#ffffff", color2: cor, life: 0.55, size: 6, drag: 1.2 });
  }
  evento(fase: string, d: MecDef, id: string, x: number, z: number, chefe: P3) {
    const p = v3(x, 0, z), V = this.vfx;
    if (fase === "comeca") V.ring(chefe, 3.4, 0.45, d.c, 0.5), V.ring(chefe, 2.2, 0.35, "#ffffff", 0.3), this.golpes.poeira(chefe, 1.8);
    else if (fase === "pisou") V.ring(p, 1.8, 0.35, d.c, 0.4), V.impact(p.clone().setY(1.1), true, "#ffffff"), this.brilho(p, d.c);
    else if (fase === "puxou") {
      // o tranco: faíscas correndo do jogador até ele
      for (let k = 0; k < 26; k++) { const u = k / 26, a = chefe.x - x, b = chefe.z - z; V.spark({ pos: v3(x + a * u, 0.9, z + b * u), vel: v3(a * 1.6, 0.3, b * 1.6), color: "#ffffff", color2: d.c, life: 0.32, size: 8, drag: 0.5 }); }
      this.golpes.poeira(p, 1.2);
    } else if (fase === "cortou") V.impact(p.clone().setY(1.1), true, "#ff6a4a");
    else if (fase === "estoura") {
      const sala = d.k === "escudo", R = sala ? 5.5 : d.k === "bomba" ? 3 : 1.6, o = sala ? chefe : p, tiles: [number, number][] = [];
      for (let a = -Math.ceil(R); a <= R; a++) for (let b = -Math.ceil(R); b <= R; b++) if (Math.hypot(a, b) <= R) tiles.push([Math.round(o.x) + a, Math.round(o.z) + b]);
      this.golpes.hit({ s: "volta", w: 1, p: 1.6, every: [0, 0], v: ESTOURO[id] ?? "terra", c: d.c, r: R } as Move, tiles, o.clone(), 0, [disco(o.x, o.z, R + 0.5)]);
      for (let k = 0; k < (sala ? 4 : 2); k++) V.ring(o, (sala ? 13 : R * 1.6) * (0.5 + k * 0.18), 0.5 + k * 0.08, k % 2 ? "#ffffff" : d.c, 0.4, 0.2 + k * 0.2);
      V.light(o.clone().setY(2), d.c, 14, 0.5, 14);
    } else if (fase === "certo") V.ring(chefe, 4.4, 0.6, "#8ae8ff", 0.4), V.ring(chefe, 3, 0.5, "#ffffff", 0.3), this.golpes.poeira(chefe, 2), this.limpa();
    else if (fase === "errou" || fase === "acaba") this.limpa();
  }
  // `ajuda`: onde estão os ajudantes vivos (reforço)
  update(dt: number, v: MecViva | null, me: P3, chefe: P3 | null, ajuda: P3[] = []) {
    this.t += dt;
    if (!v || !chefe) return void (this.v && this.limpa());
    if (this.v !== v) this.arma(v);
    const { d } = v, t = this.t, k = min(1, v.t / max(0.1, v.dur)), V = this.vfx, surge = min(1, v.t * 4), solta = (this.chama += dt * 30) > 1 ? ((this.chama = 0), true) : false;
    const leva = (p: P3, enche: number, op: number) => { const f = this.area?.f; if (f) (f.x = p.x), (f.z = p.z), this.area!.poe(enche, t, op); };
    // em fúria: o corpo dele solta brasa na cor do golpe, enquanto durar
    if (solta) V.spark({ pos: v3(chefe.x + (rnd() - 0.5) * 1.1, 0.4 + rnd() * 1.8, chefe.z + (rnd() - 0.5) * 0.9), vel: v3((rnd() - 0.5) * 0.8, 1.6 + rnd() * 1.4, (rnd() - 0.5) * 0.8), color: "#ffffff", color2: d.c, life: 0.6, size: 7, drag: 0.8 });
    if (d.k === "bomba") {
      leva(me, k, surge * (Math.hypot(me.x - chefe.x, me.z - chefe.z) <= v.raio + 0.5 ? 0.85 + 0.15 * sin(t * 12) : 0.38)); // com ele dentro, o círculo queima; longe dele, empalidece
      const o = this.obj;
      if (o) o.m.position.set(me.x, 2.15 + sin(t * 5) * 0.08, me.z - 0.5), (o.m.rotation.y = t * 2), o.m.scale.setScalar(o.s * (1 + max(0, sin(t * (6 + k * 26))) * 0.18 * (0.4 + k)));
      if (solta) V.spark({ pos: v3(me.x + (rnd() - 0.5) * 0.5, o ? 2.9 : 0.6 + rnd() * 1.2, me.z - 0.5 + (rnd() - 0.5) * 0.4), vel: v3((rnd() - 0.5) * 2, 1.5 + rnd() * 2, (rnd() - 0.5) * 2), color: "#fff0b0", color2: "#ff7a1a", life: 0.4, size: 6, drag: 1.5 });
    } else if (d.k === "redemoinho") {
      const g = min(1, v.t / GIRA);
      leva(chefe, g, surge);
      // o vento que a arma arranca do chão
      for (let i = 0; i < (g < 1 ? 1 : 3); i++) { const a = rnd() * 6.28, r = v.raio * (0.7 + rnd() * 0.35); V.spark({ pos: v3(chefe.x + sin(a) * r, 0.2 + rnd() * 1.3, chefe.z + cos(a) * r), vel: v3(cos(a) * 9 * g, 0.5, -sin(a) * 9 * g), color: "#ffffff", color2: d.c, life: 0.28, size: 9, drag: 0.6 }); }
      if (g >= 1 && rnd() < dt * 9) this.golpes.poeira(chefe, 1.3);
    } else if (d.k === "persegue") {
      leva(chefe, 0.4, surge * (v.em > 0 ? 0.2 : 0.8 + 0.2 * sin(t * 9)));
      if (this.obj) this.obj.m.position.set(chefe.x, 2.5 + sin(t * 9) * 0.1, chefe.z - 0.4), (this.obj.m.rotation.y = t * 3);
    } else if (d.k === "reforco") {
      // cada ajudante manda vida pra ele: a luz corre do ajudante até o chefe
      for (const a of ajuda) for (let i = 0; i < 2; i++) if (rnd() < dt * 34) { const u = rnd() * 0.5, x = chefe.x - a.x, z = chefe.z - a.z; V.spark({ pos: v3(a.x + x * u, 0.9 + sin(u * 3.1) * 0.6, a.z + z * u), vel: v3(x * 1.3, 0.2, z * 1.3), color: "#ffffff", color2: "#7ae86a", life: 0.55, size: 8, drag: 0.4 }); }
    } else if (this.guarda) {
      const e = max(0, v.esc / max(1, v.escMax));
      if (Math.ceil(e * 4) < this.quarto) (this.quarto = Math.ceil(e * 4)), V.ring(chefe, 2.6, 0.3, "#ffffff", 0.5, 1.2), V.impact(chefe.clone().setY(1.4), true, d.c);
      this.guarda.position.set(chefe.x, 1.3, chefe.z - 0.4), this.guarda.scale.setScalar(2.1 + sin(t * 5) * 0.05 + k * 0.25), ((this.guarda.material as THREE.MeshBasicMaterial).opacity = 0.05 + 0.08 * e + 0.05 * max(0, sin(t * (4 + k * 16))));
    }
  }
}

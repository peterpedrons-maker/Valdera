// A mecânica de cada classe em ação (dados e números em data/mecanicas.ts). O mundo avisa o que aconteceu: habilidade usada, golpe que
// acertou, golpe que levou, tempo que passou. Ladino e Bardo têm as deles em tiles.ts (brechas e canções).
import { GRACA, IMPETO, JURAMENTO, MARCA_DURA, MECANICAS, REACAO, REAGE_DE_NOVO, SANGUE, reacao, type Elemento } from "./data/mecanicas";
import type { Skill } from "./data/skills";
import { cheb, type Mob, type TileWorld } from "./tiles";

export class Mec {
  n = 0; // quanto juntou. O Ímpeto do Guerreiro mora no lugar da mana (`d.mp`): é com ele que se paga habilidade
  bencao = 0; // Clérigo: velas que a cura apagou, esperando o próximo golpe
  private de: Mob | null = null; // Caçadora: em quem está mirando
  alvo: number | null = null; // o número dele: é o que viaja no online
  private parado = 0; // segundos sem bater nem apanhar
  constructor(private W: TileWorld) {}
  private get cls() {
    return this.W.ch.d.cls;
  }
  get cheia() {
    if (this.cls === "guerreiro") return this.W.ch.d.mp >= MECANICAS.guerreiro.max;
    const m = MECANICAS[this.cls].max;
    return this.cls !== "barbaro" && this.cls !== "mago" && m > 0 && this.n >= m;
  }
  // quantas flechas da mira estão neste alvo
  miraEm(m: Mob) {
    return m.id === this.alvo ? this.n : 0;
  }
  hud() {
    return this.cls === "ladino" || this.cls === "bardo" || this.cls === "mago" ? null : { cls: this.cls, n: this.cls === "guerreiro" ? this.W.ch.d.mp : this.n, bencao: this.bencao, cheia: this.cheia || (this.cls === "barbaro" && this.n >= 90) };
  }
  zera() {
    (this.n = this.bencao = 0), (this.de = this.alvo = null), (this.parado = 0);
    if (this.cls === "guerreiro") this.W.ch.d.mp = 0;
  }
  // o mais rápido que o sangue deixa atacar
  get pressa() {
    return this.cls === "barbaro" ? (SANGUE.vel * this.n) / 100 : 0;
  }
  // o que juntou vale pra esta habilidade?
  vale(s: Skill, alvo: Mob | null): boolean {
    if (this.cls === "clerigo") return s.power ? this.bencao > 0 : this.cura(s) && this.n > 0;
    if (!this.cheia) return false;
    if (this.cls === "guerreiro") return !!s.power;
    return this.cls === "cacador" && !!s.power && s.kind !== "ground" && s.kind !== "trap" && s.kind !== "buff" && !!alvo && alvo === this.de;
  }
  private cura(s: Skill) {
    return s.kind === "heal" || s.id === "poco" || s.id === "chuva-mansa" || s.id === "mao-estendida";
  }
  // quanto o golpe ou a cura sai mais forte
  forca() {
    return this.cls === "guerreiro" ? IMPETO.forte : this.cls === "clerigo" ? 1 + this.bencao * GRACA.dano : 1;
  }
  forcaCura(s: Skill) {
    return this.cls === "clerigo" && this.cura(s) ? 1 + this.n * GRACA.cura : 1;
  }
  // a habilidade saiu: gasta o que juntou
  gasta(s: Skill, pw: number, alvo: Mob | null, pegos: Set<Mob>) {
    const W = this.W;
    if (this.cls === "clerigo") {
      if (s.power) this.bencao = 0;
      else (this.bencao = this.n), (this.n = 0);
      return void W.events.push({ k: "mec", id: s.power ? "bencao" : "graca", mob: s.power ? alvo ?? undefined : undefined });
    }
    this.n = 0;
    if (this.cls === "guerreiro") { // o preço já saiu da barra, e só ele: quem encheu não volta pro zero
      // a onda leva quem está em volta e não foi pego pelo golpe
      const R = (s.range && s.kind === "ring" ? s.range : 1) + 1;
      for (const m of W.alvos) if (!pegos.has(m) && m.sim.state !== "dead" && m.angry && cheb(m.x, m.z, W.me.x, W.me.z) <= R) W.pendingHit.push({ mob: m, t: 0.34, power: (pw / IMPETO.forte) * IMPETO.onda, skill: true });
      W.events.push({ k: "mec", id: "impeto" });
    } else W.events.push({ k: "mec", id: "mira", mob: alvo ?? undefined });
  }
  private junta(n: number) {
    const antes = this.cheia, max = MECANICAS[this.cls].max, d = this.W.ch.d;
    if (this.cls === "guerreiro") d.mp = Math.min(max, d.mp + n);
    else this.n = Math.min(max, this.n + n);
    if (!antes && this.cheia && this.cls !== "paladino") this.W.events.push({ k: "mec", id: "cheia" });
  }
  // habilidade usada: a Investida já chega com um pouco de Ímpeto, senão a luta abriria sem nada pra gastar
  usou(id: string, fuga: boolean) {
    if (id === "investida" && !fuga) (this.parado = 0), this.junta(IMPETO.chega);
  }
  // acertou: `novo` = primeira vez que este golpe ou habilidade acerta alguém
  acertou(m: Mob, o: { auto?: boolean; act?: object; elem?: Elemento }, novo: boolean) {
    const W = this.W;
    if (o.elem) this.marca(m, o.elem);
    if (!o.act) return;
    this.parado = 0;
    if (this.cls === "guerreiro") this.junta(o.auto ? IMPETO.auto : novo ? IMPETO.skill : IMPETO.outro);
    else if (this.cls === "barbaro") this.junta(SANGUE.bate);
    else if (this.cls === "clerigo") novo && this.junta(1);
    else if (this.cls === "cacador") {
      if (!novo) return;
      if (m !== this.de) {
        if (W.target && m !== W.target) return; // pegou alguém de passagem: não conta nem desfaz
        if (this.de && this.de.sim.state !== "dead" && this.de.angry) this.n = 0;
        (this.de = m), (this.alvo = m.id);
      }
      this.junta(1);
    } else if (this.cls === "paladino" && o.auto && ++this.n >= JURAMENTO.golpes) {
      this.n = 0;
      W.pendingHit.push({ mob: m, t: 0.05, power: JURAMENTO.power, sure: true });
      W.heal(JURAMENTO.cura, true);
      W.events.push({ k: "mec", id: "juramento", mob: m });
    }
  }
  apanhou() {
    if (this.cls === "barbaro") (this.parado = 0), this.junta(SANGUE.apanha);
  }
  private marca(m: Mob, e: Elemento) {
    const W = this.W, r = m.elem && (m.elemT ?? 0) > 0 ? reacao(m.elem, e) : null;
    if (!r || (m.reageT ?? 0) > 0) {
      if (!r) (m.elem = e), (m.elemT = MARCA_DURA);
      return;
    }
    (m.elem = undefined), (m.elemT = 0), (m.reageT = REAGE_DE_NOVO);
    const p = REACAO[r].power, V = 0.5, perto = (R: number) => W.alvos.filter((q) => q !== m && q.angry && q.sim.state !== "dead" && cheb(q.x, q.z, m.x, m.z) <= R);
    const bate = (q: Mob, k: number, t: number, x: object = {}) => W.pendingHit.push({ mob: q, t, power: p * k, skill: true, sure: true, ...x });
    if (r === "vapor") for (const q of [m, ...perto(1)]) bate(q, q === m ? 1 : V, 0.1, { dull: [4, 20] });
    else if (r === "conducao") [m, ...perto(3).sort((a, b) => cheb(a.x, a.z, m.x, m.z) - cheb(b.x, b.z, m.x, m.z)).slice(0, 3)].forEach((q, i) => bate(q, i ? V : 1, 0.08 + i * 0.1, { stun: 0.7 }));
    else bate(m, 1, 0.1);
    if (r === "ruptura") W.ch.ganhaMp(W.ch.stats.mpMax * 0.04);
    W.events.push({ k: "mec", id: r, mob: m });
  }
  update(dt: number) {
    this.parado += dt;
    if (this.cls === "guerreiro") { const d = this.W.ch.d; if (d.mp > 0 && this.W.combatT <= 0 && this.parado > 4) d.mp = Math.max(0, d.mp - IMPETO.some * dt); return; }
    if (!this.n && !this.bencao) return;
    if (this.cls === "barbaro") this.parado > SANGUE.espera && (this.n = Math.max(0, this.n - SANGUE.esfria * dt));
    else if (this.W.combatT <= 0 && this.parado > 12) this.zera();
  }
}

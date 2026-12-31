// A mecânica de cada classe em ação (dados e números em data/mecanicas.ts). O mundo avisa o que aconteceu: habilidade usada, golpe que
// acertou, golpe que levou, tempo que passou. Ladino e Bardo têm as deles em tiles.ts (brechas e canções).
import { FOCO_REAGE, GRACA, IMPETO, JURA, JURAMENTO, MARCA_DURA, MECANICAS, MIRA, REACAO, REACAO_ODIO, ABALA, REAGE_DE_NOVO, SANGUE, reacao, type Elemento } from "./data/mecanicas";
import type { Skill } from "./data/skills";
import { cheb, type Act, type Mob, type TileWorld } from "./tiles";

export class Mec {
  n = 0; // quanto juntou. O Ímpeto do Guerreiro mora no lugar da mana (`d.mp`): é com ele que se paga habilidade
  bencao = 0; // Clérigo: velas que a cura apagou, esperando o próximo golpe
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
  hud() {
    return this.cls === "ladino" || this.cls === "bardo" || this.cls === "mago" ? null : { cls: this.cls, n: this.cls === "guerreiro" ? this.W.ch.d.mp : this.n, bencao: this.bencao, cheia: this.cheia || (this.cls === "barbaro" && this.n >= 90) };
  }
  zera() {
    (this.n = this.bencao = 0), (this.parado = 0);
    if (this.cls === "guerreiro") this.W.ch.d.mp = 0;
  }
  // o mais rápido que o sangue deixa atacar
  get pressa() {
    return this.cls === "barbaro" ? (SANGUE.vel * this.n) / 100 : 0;
  }
  // o que juntou vale pra esta habilidade?
  vale(s: Skill): boolean {
    if (this.cls === "clerigo") return s.power ? this.bencao > 0 : this.cura(s) && this.n > 0;
    return this.cheia && this.cls === "guerreiro" && !!s.power;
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
    { // Guerreiro: o preço já saiu da barra, e só ele: quem encheu não volta pro zero
      // a onda leva quem está em volta e não foi pego pelo golpe
      const R = (s.range && s.kind === "ring" ? s.range : 1) + 1;
      for (const m of W.alvos) if (!pegos.has(m) && m.sim.state !== "dead" && m.angry && cheb(m.x, m.z, W.me.x, W.me.z) <= R) W.pendingHit.push({ mob: m, t: 0.34, power: (pw / IMPETO.forte) * IMPETO.onda, skill: true });
      W.events.push({ k: "mec", id: "impeto" });
    }
  }
  // Caçadora: com a mira firme, o próximo tiro que chega em alguém, automático ou habilidade, é crítico certo, e em todos que ele pegar.
  // Gasta na chegada e não na saída: flecha que voou em bicho já caído não leva a mira embora.
  firme(m: Mob, act: Act): number | undefined {
    if (this.cls === "cacador" && !act.done && this.cheia) (this.n = 0), (act.crit = MIRA.crit), this.W.events.push({ k: "mec", id: "mira", mob: m });
    return act.crit;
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
  acertou(m: Mob, o: { auto?: boolean; act?: Act; elem?: Elemento }, novo: boolean) {
    const W = this.W;
    if (o.elem) this.marca(m, o.elem);
    else if (o.auto && this.cls === "mago" && !((m.elemT ?? 0) > 0 && m.elem)) (m.elem = "arcano"), (m.elemT = MARCA_DURA); // o cajado deixa a marca dele, e nunca apaga outra
    if (!o.act) return;
    this.parado = 0;
    const id = o.act.id ?? "";
    if (this.cls === "guerreiro") this.junta(o.auto ? IMPETO.auto : novo ? IMPETO.skill : id === "triplo" ? IMPETO.corte : IMPETO.outro);
    else if (this.cls === "barbaro") this.junta(SANGUE.bate * (id === "pisao" ? 2 : 1));
    else if (this.cls === "clerigo") novo && this.junta(id === "centelha" ? 2 : 1);
    else if (this.cls === "cacador") {
      if ((novo || id === "trio") && o.act.crit === undefined) this.junta(m.rootT > 0 ? 2 : 1); // o tiro da mira não conta pro próximo; bicho preso é alvo fácil
    } else if (this.cls === "paladino" && (o.auto || (novo && (JURA.has(id) || (id === "julgamento" && this.n === JURAMENTO.golpes - 1)))) && ++this.n >= JURAMENTO.golpes) {
      this.n = 0;
      W.pendingHit.push({ mob: m, t: 0.05, power: JURAMENTO.power, sure: true });
      W.heal(JURAMENTO.cura, true);
      W.events.push({ k: "mec", id: "juramento", mob: m });
    }
  }
  // Poço de Luz: cada segundo com inimigo em cima
  reza() {
    if (this.cls === "clerigo") (this.parado = 0), this.junta(1);
  }
  apanhou() {
    if (this.cls === "barbaro") (this.parado = 0), this.junta(SANGUE.apanha);
  }
  private marca(m: Mob, e: Elemento) {
    const W = this.W, r = m.elem && (m.elemT ?? 0) > 0 ? reacao(m.elem, e) : null;
    // a magia nova sempre fica no alvo, reagindo ou não: a seguinte, de outro elemento, já reage com ela
    (m.elem = e), (m.elemT = MARCA_DURA);
    if (!r || (m.reageT ?? 0) > 0) return;
    m.reageT = REAGE_DE_NOVO;
    const p = REACAO[r].power * (W.buff("foco") ? FOCO_REAGE : 1), V = 0.35, perto = (R: number) => W.alvos.filter((q) => q !== m && q.angry && q.sim.state !== "dead" && cheb(q.x, q.z, m.x, m.z) <= R);
    const bate = (q: Mob, k: number, t: number, x: object = {}) => W.pendingHit.push({ mob: q, t, power: p * k, skill: true, sure: true, odio: REACAO_ODIO, dull: [4, ABALA], ...x });
    if (r === "vapor") for (const q of [m, ...perto(1)]) bate(q, q === m ? 1 : V, 0.1, { dull: [4, ABALA * 2] });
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
    else if (this.W.combatT <= 0 && this.parado > (this.cls === "cacador" ? MIRA.dura : 12)) this.zera();
  }
}

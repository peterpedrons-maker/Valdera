// A mecânica de cada classe em ação (dados e números em data/mecanicas.ts). O mundo avisa o que aconteceu: habilidade usada, golpe que
// acertou, golpe que levou, tempo que passou. Ladino e Bardo têm as deles em tiles.ts (brechas e canções).
import { FOCO_REAGE, LEVA2, PAR, IMPETO, JURA, JURAMENTO, LUZ_VIVA, MARCA_DURA, MECANICAS, MIRA, REACAO, REACAO_ODIO, ABALA, REAGE_DE_NOVO, POSTURA, SANGUE, TROCA_POSTURA, reacao, type Elemento, type Postura } from "./data/mecanicas";
import { cheb, type Act, type Mob, type TileWorld } from "./tiles";

export class Mec {
  n = 0; // quanto juntou. O Ímpeto do Guerreiro mora no lugar da mana (`d.mp`): é com ele que se paga habilidade
  postura: Postura = "ofensiva"; // Guerreiro
  trocaT = 0; // até poder trocar de postura outra vez
  private luz = 0; // Clérigo: dano que ainda vai virar vida
  private luzT = 0;
  private parado = 0; // segundos sem bater nem apanhar
  constructor(private W: TileWorld) {}
  // a postura em que saiu do jogo
  lembra() { const p = this.W.ch.d.postura; if (p && POSTURA[p]) this.postura = p; }
  private get cls() {
    return this.W.ch.d.cls;
  }
  get cheia() {
    if (this.cls === "guerreiro") return this.W.ch.d.mp >= MECANICAS.guerreiro.max;
    const m = MECANICAS[this.cls].max;
    return this.cls !== "barbaro" && this.cls !== "mago" && m > 0 && this.n >= m;
  }
  hud() {
    return this.cls === "ladino" || this.cls === "bardo" || this.cls === "mago" || this.cls === "clerigo" ? null : { cls: this.cls, n: this.cls === "guerreiro" ? this.W.ch.d.mp : this.n, postura: this.cls === "guerreiro" ? this.postura : undefined, cheia: this.cheia || (this.cls === "barbaro" && this.n >= 90) };
  }
  zera() {
    (this.n = this.luz = 0), (this.parado = 0);
    if (this.cls === "guerreiro") this.W.ch.d.mp = 0;
  }
  // o mais rápido que o sangue deixa atacar
  get pressa() {
    return this.cls === "barbaro" ? (SANGUE.vel * this.n) / 100 : 0;
  }
  // ---- Guerreiro: as posturas
  troca(p: Postura): boolean {
    if (this.cls !== "guerreiro" || !POSTURA[p] || p === this.postura || this.trocaT > 0) return false;
    (this.postura = this.W.ch.d.postura = p), (this.trocaT = TROCA_POSTURA);
    this.W.events.push({ k: "mec", id: "postura" });
    return true;
  }
  private get jeito() { return this.cls === "guerreiro" ? POSTURA[this.postura] : null; }
  // o dano que causa: `aberto` = lento, preso ou atordoado
  causa(aberto: boolean) { const p = this.jeito; return p ? (aberto && p.aberto) || p.da : 1; }
  suga(aberto: boolean) { return (aberto && this.jeito?.suga) || 0; }
  get leva() { return this.jeito?.leva ?? 1; }
  get odio() { return this.jeito?.odio ?? 1; }
  // ---- Clérigo: a cura queima quem está em volta de quem foi curado. Só quem já está na briga: curar não chama ninguém
  queima(id: string, x: number, z: number) {
    const W = this.W, severa = W.buff("luz-severa"), power = this.cls === "clerigo" && LUZ_VIVA.queima[id] && (severa ? severa.v / 100 : LUZ_VIVA.queima[id]), raio = severa ? LEVA2.severa.raio : LUZ_VIVA.raio;
    if (!power) return;
    W.events.push({ k: "mec", id: "graca", x, z });
    const l = W.alvos.filter((m) => m.sim.state !== "dead" && !m.under && (m.angry || m.gente) && cheb(m.x, m.z, x, z) <= raio);
    l.forEach((m, i) => { W.pendingHit.push({ mob: m, t: 0.24, power, skill: true, area: true, odio: 0.5 }); if (!i) W.events.push({ k: "mec", id: "bencao", mob: m }); });
  }
  // e o dano dela cura quem está pior, uma vez por segundo
  private cuida(dt: number) {
    if ((this.luzT -= dt) > 0 || this.luz < 1) return;
    this.luzT = 1;
    const W = this.W, n = this.luz, eu = W.ch.d.hp / W.ch.stats.hpMax, amigo = W.doGrupo(LUZ_VIVA.longe).filter((a) => !a.vida().caido).sort((a, b) => a.vida().hp / a.vida().max - b.vida().hp / b.vida().max)[0];
    this.luz = 0;
    if (amigo && amigo.vida().hp / amigo.vida().max < eu) W.odeiaCura("", amigo.cura(n / amigo.vida().max));
    else if (eu < 1) W.heal((n * LUZ_VIVA.propria) / W.ch.stats.hpMax, true); // em si mesmo rende menos: a Luz Viva é pra cuidar dos outros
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
  ganha(n: number) { this.junta(n); }
  // habilidade usada: a Investida já chega com um pouco de Ímpeto, senão a luta abriria sem nada pra gastar
  usou(id: string, fuga: boolean) {
    if (id === "investida" && !fuga) (this.parado = 0), this.junta(IMPETO.chega);
  }
  // acertou: `novo` = primeira vez que este golpe ou habilidade acerta alguém
  acertou(m: Mob, o: { auto?: boolean; act?: Act; elem?: Elemento; n?: number; prisma?: boolean }, novo: boolean, dano = 0) {
    const W = this.W;
    if (o.elem) this.marca(m, o.elem, o.n, o.prisma ? (novo ? 1 : LEVA2.contagio.fraco) : 0);
    else if (o.auto && this.cls === "mago" && !((m.elemT ?? 0) > 0 && m.elem)) (m.elem = "arcano"), (m.elemT = MARCA_DURA), (m.elemFraco = false); // o cajado deixa a marca dele, e nunca apaga outra
    if (!o.act) return;
    this.parado = 0;
    const id = o.act.id ?? "";
    if (this.cls === "guerreiro") this.junta(o.auto ? IMPETO.auto : novo ? IMPETO.skill : id === "triplo" ? IMPETO.corte : IMPETO.outro);
    else if (this.cls === "barbaro") this.junta(SANGUE.bate * (id === "pisao" ? 2 : 1));
    else if (this.cls === "clerigo") this.luz += dano * LUZ_VIVA.cura * (1 + W.ch.dom("luz-partilhada") / 100);
    else if (this.cls === "cacador") {
      if ((novo || id === "trio") && o.act.crit === undefined) this.junta(m.rootT > 0 || (o.auto && W.buff("passo-caca")) ? 2 : 1); // o tiro da mira não conta pro próximo; bicho preso é alvo fácil
    } else if (this.cls === "paladino" && novo && (this.n += JURA.has(id) || (id === "julgamento" && this.n >= JURAMENTO.golpes - 2) ? 2 : 1) >= JURAMENTO.golpes) {
      this.n = 0;
      const selo = W.sinal(m, "selo-luz"), ardente = W.ch.dom("juramento-ardente"), R = (selo ? LEVA2.selo.raio : 1) + (ardente ? 1 : 0), volta = (selo ? LEVA2.selo.volta : JURAMENTO.volta) * (1 + ardente / 100), sereno = W.ch.dom("juramento-sereno");
      if (selo) { W.heal(selo.v / 100); for (const a of W.doGrupo(LUZ_VIVA.longe)) if (!a.vida().caido) a.cura(selo.v / 100); W.events.push({ k: "pulso", id: "selo-luz", x: m.x, z: m.z, mob: m, r: 2 }); }
      W.pendingHit.push({ mob: m, t: 0.05, power: JURAMENTO.power, sure: true });
      for (const q of W.alvos) if (q !== m && (q.angry || q.gente) && q.sim.state !== "dead" && !q.under && cheb(q.x, q.z, m.x, m.z) <= R) W.pendingHit.push({ mob: q, t: 0.1, power: JURAMENTO.power * volta, sure: true });
      W.heal(JURAMENTO.cura + sereno / 100, true);
      if (sereno) for (const a of W.doGrupo(8)) if (!a.vida().caido) a.cura(sereno / 100);
      W.events.push({ k: "mec", id: "juramento", mob: m });
    }
  }
  apanhou() {
    if (this.cls === "barbaro") (this.parado = 0), this.junta(SANGUE.apanha);
  }
  private marca(m: Mob, e: Elemento, n?: number, prisma = 0) {
    const W = this.W, dela = m.elem && (m.elemT ?? 0) > 0 ? reacao(m.elem, e) : null, r = dela ?? (prisma ? reacao(PAR[e], e) : null), fraco = dela ? !!m.elemFraco : prisma < 1;
    // a magia nova sempre fica no alvo, reagindo ou não: a seguinte, de outro elemento, já reage com ela
    (m.elem = e), (m.elemT = MARCA_DURA), (m.elemFraco = false);
    if (!r || (m.reageT ?? 0) > 0) return;
    m.reageT = REAGE_DE_NOVO;
    const p = REACAO[r].power * (W.buff("foco") ? FOCO_REAGE : 1) * (1 + W.ch.dom("faisca") / 100) * (fraco ? LEVA2.contagio.fraco : 1), V = 0.35, perto = (R: number) => fraco ? [] : W.alvos.filter((q) => q !== m && q.angry && q.sim.state !== "dead" && cheb(q.x, q.z, m.x, m.z) <= R);
    const bate = (q: Mob, k: number, t: number, x: object = {}) => W.pendingHit.push({ mob: q, t, power: p * k, skill: true, sure: true, odio: REACAO_ODIO, dull: [4, ABALA], n, ...x });
    if (r === "vapor") for (const q of [m, ...perto(1)]) bate(q, q === m ? 1 : V, 0.1, { dull: [4, ABALA * 2] });
    else if (r === "conducao") [m, ...perto(3).sort((a, b) => cheb(a.x, a.z, m.x, m.z) - cheb(b.x, b.z, m.x, m.z)).slice(0, 3)].forEach((q, i) => bate(q, i ? V : 1, 0.08 + i * 0.1, { stun: 0.7 }));
    else bate(m, 1, 0.1);
    if (r === "ruptura") W.ch.ganhaMp(W.ch.stats.mpMax * 0.04);
    W.events.push({ k: "mec", id: r, mob: m });
  }
  update(dt: number) {
    this.parado += dt;
    if (this.trocaT > 0) this.trocaT = Math.max(0, this.trocaT - dt);
    if (this.cls === "clerigo") return this.cuida(dt);
    if (this.cls === "guerreiro") { const d = this.W.ch.d; if (d.mp > 0 && this.W.combatT <= 0 && this.parado > 4) d.mp = Math.max(0, d.mp - IMPETO.some * dt); return; }
    if (!this.n) return;
    if (this.cls === "barbaro") !this.W.buff("nao-acabou") && this.parado > SANGUE.espera && (this.n = Math.max(0, this.n - SANGUE.esfria * dt));
    else if (this.W.combatT <= 0 && this.parado > (this.cls === "cacador" ? MIRA.dura : 12)) this.zera();
  }
}

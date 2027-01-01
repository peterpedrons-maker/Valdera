import type { TerraVista } from "../terreno";
import type { ClassId } from "../types";
import type { Postura } from "../data/mecanicas";
import { GOLE, type TonicoId } from "../data/cozinha";
import { Apoios } from "../apoio";
import type { Character } from "../character";
import { MONSTERS, type MonsterTpl } from "../data/monsters";
import { comVer } from "../data/versoes";
import { montariaDe } from "../data/montarias";
import { tierCouro } from "../data/oficios";
import { floorAt } from "../data/caves";
import { fechados, type Masmorra } from "../salas";
import { ANDAR } from "../data/lugares";
import { mapaDe } from "../data/passagens";
import { spawnMonster } from "../monsterAI";
import type { Ponto } from "../coleta";
import type { Rng } from "../rng";
import { SKILL, firma, skillConj, skillMp } from "../data/skills";
import { ATACA, TileWorld, cheb, jaz, ninguem, type Corpse, type Mob, type TileMap, type Walker } from "../tiles";
import type { Vec3 } from "../monsterAI";
import { ESTADOS, poeJeito, voltaEv, type Bicho, type Jeito, type Quadro, type Quer } from "./foto";

// O ESPELHO: o TileWorld do jogo quando a luta mora no servidor (ONLINE.md). Por fora é igual ao de sempre, então janela, efeito e boneco nem percebem.
// Por dentro, só o SEU passo é decidido aqui, na hora, pra andar não ter atraso; cada quadrado pisado é contado ao servidor, que confere. Alvo, golpe,
// poção e saque viram pedido. Monstro, vida, recarga e saque chegam de lá.
export interface Fio { pisa(epoca: number, l: [number, number][]): void; quer(q: Quer): void }
export interface Lutador { id: string; nome: string; cls: ClassId; hp: number; caiu: boolean }
export interface Patio { modo: "1v1" | "2v2"; fase: "conta" | "luta" | "entre" | "fim"; ate: number; rodada: number; placar: [number, number]; nos: Lutador[]; eles: Lutador[] }
export class Espelho extends TileWorld {
  arena: Patio | null = null; // a luta da arena em que se está (servidor/luta.ts, placarDe)
  terra: TerraVista | null = null; // o terreno em que se está, e de quem é
  relogioT = 0; // quanto a hora do servidor está na frente da desta máquina (ms)
  masm: Masmorra | null = null; // a cópia de masmorra de grupo em que se está
  fechado = new Set<number>(); // quadrados dos portões ainda fechados
  private epoca = 0;
  private porId = new Map<number, Mob>();
  private hora = 0; // a hora do servidor, seguindo sozinha entre um quadro e outro
  private tonS: { id: TonicoId; max: number; ate: number; v: number; tpl: string } | null = null;
  private prazos: { cds: Record<string, number>; gcd: number; pot: number; golpe: number; tonCd: number; lento: number; prot: number; pvp: number; st: Record<string, number> } = { prot: 0, pvp: 0, cds: {}, gcd: 0, pot: 0, golpe: 0, tonCd: 0, lento: 0, st: {} };
  private relogios: (() => void)[] = [];
  private velS = 0;
  private lento2 = false;
  private emLuta = false;
  private furia: TileWorld["mecBoss"] = null;
  private chanS: { id: string; max: number; de: number; ponto?: number } | null = null;
  private montandoS: { id: string; de: number } | null = null;
  spot: unknown = null; // o ponto de caça onde se está, contado pelo servidor
  roupa = 0; // cresce quando o que se veste muda
  segura = false; // em cima do grifo: o servidor já pôs você no destino, o jogo ainda está voando
  saltou: () => void = () => {}; // apareceu noutro canto do mesmo mapa
  mudou = 0; // cresce quando a ficha ou a mochila mudam: a interface refaz as janelas
  constructor(ch: Character, map: TileMap, rng: Rng, start: [number, number], pos: Vec3, mk: () => Vec3, npcAt: (x: number, z: number) => boolean, private fio: Fio) {
    super(ch, map, rng, [], start, pos, mk, npcAt);
    this.mk3 = mk;
  }
  private mk3: () => Vec3;
  override get mecBoss() { return this.furia; }
  override set mecBoss(v) { this.furia = v; }
  override mecDe(m: Mob) { return this.furia?.m === m ? this.furia : null; }
  override get vel() { return this.velS || super.vel; }

  private aberto = false;
  // o lugar está montado: esquece o que havia e pede o mundo inteiro. Até aqui os quadros não servem pra nada, e o servidor protege quem está carregando
  zera() {
    for (const id of this.porId.keys()) this.events.push({ k: "despawn", id });
    for (const c of this.corpses) this.events.push({ k: "despawn", id: c.mob.id });
    this.porId.clear(), (this.A.mobs = []), (this.A.corpses = []), (this.target = null), (this.furia = null), (this.aberto = true), this.jaz.mostra([]);
    this.fio.quer({ k: "tudo" });
  }
  fecha() { this.aberto = false; }
  // ------------------------------------------------------------------ chegou um quadro
  quadro(q: Quadro) {
    if (!this.aberto) { if (q.d) Object.assign(this.ch.d, q.d); return; }
    if (q.h !== undefined) this.hora = Math.abs(q.h - this.hora) > 0.4 ? q.h : this.hora + (q.h - this.hora) * 0.2; // acerta o relógio sem dar tranco
    if (q.d) { const c = this.ch.d, veste = () => JSON.stringify([c.equip, c.cls, c.ap, c.level, c.fant ?? null]), era = veste(); Object.assign(c, q.d); if (veste() !== era) this.roupa++; const so = Object.keys(q.d); if (so.some((k) => !["hp", "mp", "xp"].includes(k))) this.ch.recompute(), this.mudou++; }
    for (const b of q.chega ?? []) this.nasce(b);
    for (const p of q.p ?? []) {
      const m = this.porId.get(p[0]);
      if (!m) continue;
      const [, x, z, dur, hp, lado, est, t, j] = p, s = m.sim;
      if (x !== m.x || z !== m.z) {
        const longe = cheb(x, z, m.x, m.z) > 6 && dur > 0.5;
        (m.fx = longe ? x : m.pos.x), (m.fz = longe ? z : m.pos.z), (m.x = x), (m.z = z), (m.t = 0), (m.dur = Math.max(0.05, dur));
      }
      m.facing = lado;
      if (hp < s.hp) m.hurtT = 0.28;
      s.hp = hp;
      const e = ESTADOS[est];
      if (e !== s.state || t < s.t - 0.35) (s.state = e), (s.t = t); // o mesmo golpe outra vez também recomeça o relógio
      if (j) poeJeito(m, j as Jeito, this.eu);
    }
    if (q.corpos) this.cadaveres(q.corpos);
    for (const id of q.some ?? []) this.tira(id);
    if (q.eu) this.meu(q.eu);
    if (q.poe) this.muda(q.poe, !!q.ev?.some((e) => e.k === "floor"));
    for (const e of q.ev ?? []) { const v = voltaEv(e, this); if (v) this.events.push(v); }
    if (q.pontos) this.jaz.mostra(q.pontos); // depois dos eventos: quem colheu o último ainda precisa achar o ponto
    if (q.ch) this.ch.events.push(...q.ch), this.mudou++;
  }
  private nasce(b: Bicho) {
    const gente = b.de === "jogador", velho = this.porId.get(b.id), base = gente ? (b.dif as MonsterTpl | undefined) : comVer(b.de, b.v); // gente: o vulto do rival no duelo (pvp.ts); o corpo quem desenha é a parte social
    if (!base) return;
    if (velho) return void ((velho.sim.tpl = b.dif ? { ...base, ...b.dif } : base), (velho.sim.level = b.nv), (velho.sim.stats = { ...velho.sim.stats, hpMax: b.max })); // mudou de forma
    const pos = this.mk3(), sim = spawnMonster(gente ? Object.keys(MONSTERS)[0] : b.de, b.nv, b.casa[0], b.casa[1], 0, pos, this.mk3(), this.rng, b.v);
    (sim.id = b.id), (sim.stats = { ...sim.stats, hpMax: b.max }), (sim.hp = b.max);
    if (b.dif) sim.tpl = { ...base, ...b.dif };
    const m = this.criaBicho(sim, b.casa[0], b.casa[1], pos);
    if (b.quem) m.quem = b.quem;
    (m.home = b.casa), (m.dur = 0), this.porId.set(b.id, m), this.mobs.push(m);
    // nasce já no lugar: o primeiro passo dele não vem correndo de casa
    m.t = 1, (m.x = m.z = NaN);
  }
  private tira(id: number) {
    const m = this.porId.get(id);
    this.porId.delete(id);
    if (!m) return;
    const i = this.mobs.indexOf(m);
    if (i >= 0) this.mobs.splice(i, 1);
    if (this.target === m) this.target = null;
    if (!this.corpses.some((c) => c.mob === m)) this.events.push({ k: "despawn", id });
  }
  private cadaveres(l: NonNullable<Quadro["corpos"]>) {
    const velhos = new Map(this.corpses.map((c) => [c.id, c]));
    for (const c of this.corpses) if (!l.some((q) => q.id === c.id)) this.events.push({ k: "despawn", id: c.mob.id });
    this.A.corpses = l.flatMap((q): Corpse[] => {
      const a = velhos.get(q.id);
      let mob = a?.mob ?? this.porId.get(q.m), tarde = false;
      // já estava no chão quando você chegou: o corpo nem aparece, só a sacolinha
      if (!mob && q.chao) mob = ninguem(q.id, q.x, q.z);
      if (!mob && q.b) this.nasce({ ...q.b, casa: [q.x, q.z] }), (mob = this.porId.get(q.m)), (tarde = true);
      if (!mob) return [];
      if (!a) { mob.sim.hp = 0; if (mob.sim.state !== "dead") (mob.sim.state = "dead"), (mob.sim.t = 0), (mob.sim.deadT = 0); const i = this.mobs.indexOf(mob); if (i >= 0) this.mobs.splice(i, 1); if (this.target === mob) this.target = null; }
      const c: Corpse = a ?? { id: q.id, mob, name: q.nome, x: q.x, z: q.z, t: 60, gold: 0, items: [], chao: !!q.chao };
      (c.gold = q.meu ? q.ouro : 0), (c.items = q.meu ? q.itens : []), (c.pele = q.pele || undefined), (c.dono = q.dono);
      if (tarde) (c.idade = 99), (mob.sim.deadT = 9), (mob.x = mob.fx = mob.pos.x = q.x), (mob.z = mob.fz = mob.pos.z = q.z);
      if (q.pele && !c.couro) c.couro = { id: -c.id, reg: -1, of: "couro", tier: q.grau ?? tierCouro(mob.sim.level), x: c.x, z: c.z, resta: q.pele, seed: c.id, corpo: c } as unknown as Ponto;
      return [c];
    });
  }
  private meu(e: Record<string, unknown>) {
    const tem = (k: string) => k in e, P = this.prazos;
    if (tem("terra")) { const t = e.terra as TerraVista | null; if (t) this.relogioT = t.em - Date.now(); this.terra = t; }
    if (tem("masm")) (this.masm = e.masm as Masmorra | null), (this.fechado = fechados(this.masm));
    if (tem("arena")) { const a = e.arena as Patio | null, era = !!this.arena; this.arena = a; if (!!a !== era) (this.ch.patio = !!a), this.ch.recompute(); }
    if (tem("spot")) this.spot = e.spot;
    if (tem("alvo")) this.target = e.alvo === null ? null : this.porId.get(e.alvo as number) ?? null;
    if (tem("cds")) P.cds = e.cds as Record<string, number>;
    if (tem("gcd")) P.gcd = e.gcd as number;
    if (tem("golpe")) P.golpe = e.golpe as number;
    if (tem("golpeM")) this.golpeM = e.golpeM as number;
    if (tem("pot")) P.pot = e.pot as number;
    if (tem("tonCd")) P.tonCd = e.tonCd as number;
    if (tem("ton")) this.tonS = e.ton as typeof this.tonS;
    if (tem("prot")) P.prot = e.prot as number;
    if (tem("pvp")) P.pvp = e.pvp as number;
    if (tem("luta")) this.emLuta = e.luta as boolean;
    if (tem("buffs")) this.buffs = (e.buffs as TileWorld["buffs"]).map((b) => ({ ...b, fim: b.t }) as never);
    if (tem("apoios")) this.apoios.l = (e.apoios as Apoios["l"]).map((b) => ({ ...b, fim: b.t }) as never);
    if (tem("st")) P.st = e.st as Record<string, number>;
    if (tem("stMax")) this.stMax = e.stMax as TileWorld["stMax"];
    if (tem("lento")) (P.lento = e.lento as number), (this.lento2 = P.lento > 0);
    if (tem("sangra")) this.bleed = (e.sangra as TileWorld["bleed"]).map((b) => ({ ...b, fim: b.t }) as never);
    if (tem("pocas")) this.pools = (e.pocas as TileWorld["pools"]).map((b) => ({ ...b, fim: b.t }) as never);
    if (tem("props")) this.props = (e.props as TileWorld["props"]).map((b) => ({ ...b, fim: b.t }) as never);
    if (tem("chan")) this.chanS = e.chan as typeof this.chanS;
    if (tem("montado")) this.montado = montariaDe(e.montado as string) ?? null;
    if (tem("montando")) this.montandoS = e.montando as typeof this.montandoS;
    if (tem("mec")) Object.assign(this.mec, e.mec);
    if (tem("morto")) { const v = e.morto as boolean; if (v && !this.me.dead) this.stop(); this.me.dead = v; }
    if (tem("vel")) this.velS = e.vel as number;
    if (tem("hpPct")) (this.ch.hpPct = e.hpPct as number), this.ch.recompute();
    if (tem("furia")) { const f = e.furia as { m: number; d: never; dur: number; de: number; esc: number; escMax: number; raio: number; passo: number } | null, m = f && this.porId.get(f.m); this.furia = f && m ? ({ ...(this.furia?.m === m ? this.furia : { vez: 1, em: 0, puxou: false, levou: 0, ids: [], x: m.x, z: m.z, rumo: [0, 0], gira: 0, t: 0 }), m, d: f.d, dur: f.dur, esc: f.esc, escMax: f.escMax, raio: f.raio, passo: f.passo, de: f.de } as never) : null; }
    this.contas();
  }
  // os prazos viram o "falta tanto" que o resto do jogo espera
  private contas() {
    const h = this.hora, P = this.prazos, fim = <T extends { t: number }>(l: T[]) => { for (const q of l) { const f = (q as T & { fim?: number }).fim; if (f !== undefined && (q as T & { max?: number }).max !== 1e6) q.t = Math.max(0, f - h); } };
    this.cds = {};
    for (const [k, f] of Object.entries(P.cds)) if (f > h) this.cds[k] = f - h;
    (this.protT = Math.max(0, P.prot - h)), (this.pvpT = Math.max(0, P.pvp - h));
    (this.gcd = Math.max(0, P.gcd - h)), (this.potCd = Math.max(0, P.pot - h)), (this.me.atk = Math.max(0, P.golpe - h)), (this.tonCd = Math.max(0, P.tonCd - h)), (this.ton = this.tonS && this.tonS.ate > h ? { id: this.tonS.id, max: this.tonS.max, t: this.tonS.ate - h, tick: 1, v: this.tonS.v ?? 0, tpl: this.tonS.tpl ?? `tonico-${this.tonS.id}` } : null), (this.slowT = this.lento2 ? Math.max(0, P.lento - h) : 0), (this.combatT = this.emLuta ? 6 : 0);
    { const g = this.ton && GOLE.has(this.ton.id) ? this.ton : null, era = this.ch.gole; if (g?.id !== era?.id || g?.v !== era?.v) (this.ch.gole = g && { id: g.id, v: g.v }), this.ch.recompute(); }
    this.st = {};
    for (const [k, f] of Object.entries(P.st)) if (f > h) this.st[k as "stun"] = f - h;
    fim(this.buffs), fim(this.apoios.l as never), fim(this.bleed), fim(this.pools), fim(this.props);
    for (const p of this.props as unknown as { age: number; de: number }[]) p.age = h - p.de;
    const c = this.chanS;
    // a mirada que o servidor abriu sozinho (estava na fila): o pé finca aqui também, uma vez só
    if (!c) this.fincaS = null; else if (c.id !== this.fincaS && firma(SKILL[c.id])) { this.fincaS = c.id; if (this.fincaId !== c.id || this.time - this.fincaEm > c.max + 0.6) (this.fincaId = c.id), (this.fincaEm = this.time), (this.fincaT = Math.max(0, c.max - (h - c.de))); }
    this.chan = c ? { id: c.id, max: c.max, t: Math.max(0, h - c.de), ponto: c.ponto === undefined ? undefined : this.jaz.pontos.find((p) => p.id === c.ponto) ?? this.corpses.find((k) => k.couro?.id === c.ponto)?.couro } : null;
    const m = this.montandoS, q = m && montariaDe(m.id);
    this.montando = m && q ? { m: q, t: Math.max(0, h - m.de) } : null;
    if (this.furia) this.furia.t = Math.max(0, h - (this.furia as unknown as { de: number }).de);
  }
  // o servidor mudou você de lugar, ou não aceitou um passo
  private muda([ep, x, z, seg]: NonNullable<Quadro["poe"]>, contou = false) {
    if (this.segura) return void (this.epoca = ep);
    const m = this.me, longe = cheb(x, z, m.x, m.z), escada = floorAt(x, z) !== floorAt(m.x, m.z) || longe > 14;
    this.epoca = ep;
    if (escada) {
      const de = floorAt(m.x, m.z), i = floorAt(x, z), terra = mapaDe(m.z) !== mapaDe(z);
      this.moveTo(x, z);
      if (contou) return;
      if (de !== i || terra) this.events.push({ k: "floor", floor: i >= 0 ? i : ANDAR[mapaDe(z)], dir: "up" }); // carroça, volta pra cidade: mudou de lugar sem escada
      else this.saltou();
      return;
    }
    if (!longe) return;
    this.stop();
    this.levantaPe(m);
    (m.fx = m.pos.x), (m.fz = m.pos.z), (m.x = x), (m.z = z), (m.t = 0), (m.dur = seg || 0.12);
    this.poePe(m);
  }

  // ------------------------------------------------------------------ um instante daqui
  override update(dt: number) {
    const m = this.me;
    this.A.time += dt, (this.hora += dt);
    this.contas();
    for (const q of this.mobs) {
      if (Number.isNaN(q.x)) (q.x = q.fx = q.pos.x = q.home[0]), (q.z = q.fz = q.pos.z = q.home[1]);
      this.bicho(q, dt);
    }
    for (const c of this.corpses) jaz(c, dt);
    for (const f of this.relogios.splice(0)) f();
    this.glide(m, dt), (this.fincaT = Math.max(0, this.fincaT - dt));
    m.swing = Math.max(0, m.swing - dt);
    if (this.target && this.target.sim.state === "dead") this.target = null;
    if (m.dead || this.st.stun) return;
    if (m.t >= 1 && this.map.portal?.(m.x, m.z)) return; // na escada: espera o servidor levar
    this.anda(dt);
  }
  private bicho(m: Mob, dt: number) {
    const s = m.sim;
    s.t += dt;
    m.hurtT = Math.max(0, m.hurtT - dt);
    this.glide(m, dt);
    s.facing += Math.atan2(Math.sin(m.facing - s.facing), Math.cos(m.facing - s.facing)) * Math.min(1, dt * 12);
    if (s.state === "dead") s.deadT = Math.min(1.2, s.deadT + dt);
  }
  // MIRADA CURTA do Caçador: o pé finca no instante em que você aperta, sem esperar a resposta, e solta sozinho no fim
  private fincaT = 0; private fincaEm = -9; private fincaId = ""; private fincaS: string | null = null;
  override get fincado() { return this.fincaT > 0; }
  private firmaPe(id: string, at?: [number, number]) {
    const s = SKILL[id], n = this.ch.skillLv(id), m = this.me, t = this.target; if (!firma(s) || !n || this.chan || this.fincaT > 0 || this.montado || this.wait(id) > 0 || this.ch.d.mp < skillMp(s, n)) return;
    if (!at && s.range && s.kind !== "line" && s.kind !== "cone" && s.kind !== "shout" && (!t || cheb(m.x, m.z, t.x, t.z) > s.range)) return; // ele vai dizer não: nem para
    (this.fincaT = skillConj(s, n)), (this.fincaEm = this.time), (this.fincaId = id);
  }
  // cada passo seu sai daqui e é contado lá
  override step(w: Walker, dx: number, dz: number, speed: number): boolean {
    if (w !== this.me) return false;
    if (this.st.confuse) return false; // tonto: quem escolhe pra onde o pé vai é o servidor
    const ok = super.step(w, dx, dz, speed);
    if (ok) this.fio.pisa(this.epoca, [[w.x, w.z]]), this.chan && ((this.chanS = null), (this.chan = null)); // andou: já levanta aqui, sem esperar o servidor
    return ok;
  }

  // ------------------------------------------------------------------ vontades
  private avisaAlvo() { if (this.manso && !this.target) this.fio.quer({ k: "manso", v: true }); if (this.target) this.fio.quer({ k: "alvo", id: this.target.id, so: this.manso }); }
  override marca(m: Mob) { super.marca(m), this.avisaAlvo(); }
  override poePostura(p: Postura) { if (this.mec.postura === p || this.mec.trocaT > 0) return false; this.fio.quer({ k: "postura", p }); return true; } // quem troca é o servidor: a resposta traz a postura e o aviso
  override mudaManso(v: boolean) { super.mudaManso(v), this.fio.quer({ k: "manso", v }); }
  override attack(m: Mob | null) { const era = this.target, manso = this.manso; super.attack(m); if (this.target !== era || this.manso !== manso) this.fio.quer({ k: "alvo", id: this.target?.id ?? null, so: this.manso }); }
  override soltaAlvo() { super.soltaAlvo(), this.fio.quer({ k: "alvo", id: null }); }
  override nextTarget() { const era = this.target; super.nextTarget(); if (this.target !== era) this.fio.quer({ k: "alvo", id: this.target?.id ?? null, so: this.manso }); }
  override cast(id: string, at?: [number, number]) {
    // só o que bate procura inimigo sozinho. Descansar, Retorno, reforço e fuga não: senão o boneco saía andando pra cima do mais perto
    const s = SKILL[id];
    if (s?.kind === "monta") return this.monta();
    if (s && !this.target && !at && ATACA.has(s.kind) && s.power) super.nextTarget(), this.avisaAlvo();
    if (s) this.escapou(s.kind);
    if (s?.kind === "channel") this.stop();
    this.firmaPe(id, at);
    this.fio.quer({ k: "cast", id, x: at?.[0], z: at?.[1] });
  }
  override potion(id: string) { return void this.fio.quer({ k: "pocao", id }); }
  override stopChan() { if (this.chan) this.fio.quer({ k: "para" }); }
  override monta() { if (!this.montado && !this.podeMontar) return void this.events.push({ k: "warn", text: "Aqui não cabe montaria." }); this.fio.quer(this.montado ? { k: "apeia" } : { k: "monta" }); }
  override apeia() { if (this.montado) this.fio.quer({ k: "apeia" }); }
  override larga() {} // quem põe no chão é o servidor
  override take(c: Corpse, uid: string | "gold" | "all") {
    if (!this.alcanca(c)) return void this.events.push({ k: "warn", text: "Chegue mais perto." });
    this.fio.quer({ k: "pega", c: c.id, q: uid });
  }
  override takeTodos() { this.fio.quer({ k: "pega", c: 0, q: "all" }); }
  override colheAqui(p: Ponto) { const c = this.corpses.find((q) => q.couro === p); this.stop(), this.fio.quer({ k: "colhe", p: c ? c.id : p.id, corpo: !!c }); }
  override respawn() { this.fio.quer({ k: "acorda" }); }
  override reviver() { this.fio.quer({ k: "levanta" }); return true; }
  escolheAmigo(id: string | null) { this.amigo = id, this.fio.quer({ k: "amigo", id }); }
}

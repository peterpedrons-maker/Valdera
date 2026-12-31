import type { Aparencia } from "../data/aparencia";
import { Character, type CharacterData } from "../character";
import { ITEM_TPL } from "../data/items";
import { fighter } from "../prova";
import { ODIO_TANQUE, cheb, type Mob, type TileWorld, type Walker } from "../tiles";
import { Apoios, monta, type Recebido } from "../apoio";
import { APOIO, APOIO_LONGE } from "../data/apoio";
import { SKILL, skillVal } from "../data/skills";
import { addItem } from "../inventory";
import type { ClassId, ItemInstance } from "../types";
import type { Central } from "./central";
import { PAPEL_DE, limpa } from "./regras";
import type { Aviso, Brasao, Ficha } from "./tipos";

// JOGADORES DE ENSAIO. Só existem no Campo de Prova, onde nada vai pro personagem: servem pra experimentar as janelas e o jogo em grupo antes
// de haver servidor. Não têm atalho nenhum: falam com a mesma Central, pelos mesmos pedidos que uma pessoa faria. Quando o online chegar, isto
// fica no Campo de Prova e o resto do jogo nem percebe a diferença.
const c = (fem: boolean, pele: number, olhos: number, cabelo: Aparencia["cabelo"], cor: number, barba: Aparencia["barba"] = "none", rosto = 0, marca: Aparencia["marca"] = "nenhuma"): Aparencia => ({ fem, rosto, pele, olhos, cabelo, cor, barba, marca });
interface Pessoa { id: string; nome: string; cls: ClassId; ap: Aparencia; dn: number; casa: [number, number]; via?: number; seg?: boolean; jeito: string[]; nota?: string }
const GENTE: Pessoa[] = [
  { id: "e-ravena", nome: "Ravena", cls: "paladino", via: 1, ap: c(true, 4, 2, "trancas", 0), dn: 1, casa: [-5, 3], jeito: ["Eu vou na frente.", "Escudo no alto, fiquem atrás de mim.", "Pode vir."] },
  { id: "e-baltasar", nome: "Baltasar", cls: "clerigo", ap: c(false, 8, 7, "none", 0, "big", 2), dn: 0, casa: [-3, 4], jeito: ["Se cair, eu levanto. Mas não abuse.", "Cura saindo.", "Fica perto que alcança."] },
  { id: "e-cassiano", nome: "Cassiano", cls: "mago", ap: c(false, 1, 0, "medio", 5, "cavanhaque", 1), dn: 2, casa: [4, 4], jeito: ["Deixa eu juntar os três elementos.", "Afasta que vai pegar fogo.", "Li sobre isso."] },
  { id: "e-duda", nome: "Duda", cls: "cacador", ap: c(true, 6, 2, "cacheado", 1, "none", 0, "sardas"), dn: -1, casa: [6, 2], jeito: ["Tenho mira daqui.", "Esse é meu.", "Contei quarenta flechas. Dá."] },
  { id: "e-rurik", nome: "Rurik", cls: "barbaro", via: 1, ap: c(false, 0, 4, "moicano", 6, "long", 2, "pintura"), dn: 1, casa: [-7, 0], jeito: ["Machado resolve.", "Tô com raiva suficiente.", "Cadê o chefe?"] },
  { id: "e-teo", nome: "Téo", cls: "ladino", ap: c(false, 5, 1, "swept", 0, "none", 1, "cicatriz"), dn: 0, casa: [7, -1], jeito: ["Eu tava aqui o tempo todo.", "Pelas costas é mais educado.", "Abri cinco brechas."] },
  { id: "e-leoncio", nome: "Leôncio", cls: "bardo", ap: c(false, 3, 3, "wild", 3, "short", 3), dn: -2, casa: [2, 5], jeito: ["Essa eu canto em sol.", "Som na luta!", "Ouçam o compasso."] },
  { id: "e-valter", nome: "Valter", cls: "guerreiro", ap: c(false, 2, 4, "short", 8, "short", 3, "rugas"), dn: 3, casa: [-1, 6], jeito: ["Terra firme primeiro.", "Calma e espada.", "Já fiz essa masmorra. Duas vezes."] },
];
const VIGIAS: Brasao = { forma: 4, campo: 2, c1: 5, c2: 9, simbolo: 14, cs: 2 };
export interface Boneco { p: Pessoa; ch: Character; ap: Apoios; veu: number; anjo: number; rec: Record<string, number>; canta: string | null; d: CharacterData; w: Walker & { path: [number, number][] }; anda: boolean; luta: boolean; golpe: number; cura: number; caido: number; bate: number; pensa: number; foge: number; fala: { text: string; t: number } | null; quer: number; aceita: { id: number; em: number } | null; responde: { em: number; canal: "local" | "grupo" | "guilda" | "sussurro"; para?: string; texto: string } | null; troca: number }

export class Ensaio {
  gente: Boneco[] = [];
  private t = 0;
  constructor(private C: Central, private W: TileWorld, private eu: string, private centro: [number, number]) {}
  get ativo() { return this.gente.length > 0; }
  chega(nv: number) {
    if (this.ativo) return;
    for (const p of GENTE) {
      const d = Object.assign(fighter(p.cls, Math.max(1, Math.min(50, nv + p.dn)), false, { via: p.via }), { ap: p.ap }), ch = new Character(d), [x, z] = this.vaga(this.centro[0] + p.casa[0], this.centro[1] + p.casa[1]);
      d.name = p.nome, d.gold = 60000 + p.dn * 5000, ch.recompute(), (d.hp = ch.stats.hpMax), (d.mp = ch.stats.mpMax);
      for (const [tpl, qty] of [["pocao-vida-g", 20], ["pedra-refino-medio", 6], ["couro-medio", 12]] as [string, number][]) if (ITEM_TPL[tpl]) addItem(d.inv, { uid: ch.uid(), tpl, qty });
      const b: Boneco = { p, ch, d, ap: new Apoios(), veu: 0, anjo: 0, rec: {}, canta: null, w: { x, z, fx: x, fz: z, t: 1, dur: 0.2, pos: { x, y: 0, z }, facing: 0.4, path: [] } as unknown as Boneco["w"], anda: false, luta: false, golpe: 0, cura: 0, caido: 0, bate: 1, pensa: 1 + Math.random() * 4, foge: 0, fala: null, quer: 0, aceita: null, responde: null, troca: 0 };
      this.gente.push(b);
      this.C.entra(this.ficha(b), { get d() { return d; }, uid: () => ch.uid() });
    }
    this.W.aliados = this.gente.map((b) => ({
      id: b.p.id, w: b.w, leva: (m: Mob, power: number) => this.leva(b, m, power), grupo: () => this.junto(b), vida: () => ({ hp: b.d.hp, max: b.ch.stats.hpMax, caido: b.caido > 0 }),
      cura: (k: number) => this.entra(b, k), recebe: (r: Recebido) => this.recebe(b, r), anjo: (k: number) => void (b.anjo = k),
      levanta: (k: number) => { if (b.caido <= 0) return; (b.caido = 0), (b.d.hp = b.ch.stats.hpMax * k), this.diz(b, "Valeu! Já volto pra luta."); },
    }));
    const c = (q: string) => "e-" + q;
    // uma guilda de pé, dois anúncios no quadro e uma barraca: o que se encontraria numa praça
    if (!this.C.guildaDe(c("valter"))) {
      const v = this.C.contas.get(c("valter"))!, g = v.bolsa!.d.gold;
      v.bolsa!.d.gold = 1e6, (v.f.nv = Math.max(40, v.f.nv)), this.C.pede(c("valter"), { t: "guilda.cria", nome: "Vigias do Passo", sigla: "VIG", brasao: VIGIAS }), (v.bolsa!.d.gold = g), (v.f.nv = this.gente.find((b) => b.p.id === c("valter"))!.d.level);
      this.C.pede(c("valter"), { t: "guilda.recado", texto: "Quinta tem Forte dos Saqueadores. Tragam poção." });
      for (const q of ["ravena", "leoncio"]) this.C.pede(c("valter"), { t: "guilda.convida", nome: GENTE.find((p) => p.id === c(q))!.nome }), this.sim(c(q), "guilda");
      this.C.pede(c("valter"), { t: "guilda.cargo", id: c("ravena"), cargo: "oficial" });
      const gu = this.C.guildaDe(c("valter")); if (gu) (gu.xp = 9e6), (gu.membros[0].doou = 5.2e6), (gu.membros[1].doou = 2.9e6), gu.membros[2] && (gu.membros[2].doou = 0.9e6);
    }
    this.C.pede(c("ravena"), { t: "anuncio.poe", alvo: "Forte dos Saqueadores", nota: "Sem pressa, lendo as histórias", quer: { tanque: 0, suporte: 1, atacante: 2 } });
    this.C.pede(c("teo"), { t: "anuncio.poe", alvo: "Pedreira de Salgema", nota: "Quero o Cabrestante", quer: { tanque: 1, suporte: 1, atacante: 0 } });
    const nb = this.gente.find((b) => b.p.id === c("leoncio"))!, l = nb.d.inv.filter((e) => ITEM_TPL[e.item.tpl].kind !== "potion" || e.item.tpl === "pocao-vida-g").slice(0, 3);
    if (l.length) this.C.pede(c("leoncio"), { t: "barraca.abre", nome: "Do Leôncio, barato", itens: l.map((e) => ({ uid: e.item.uid, preco: Math.max(5, Math.round((ITEM_TPL[e.item.tpl].price || 100) * 1.4)) })) });
  }
  vai() {
    for (const b of this.gente) this.C.sai(b.p.id);
    this.gente = [], (this.W.aliados = []);
  }
  private ficha(b: Boneco): Ficha {
    const s = b.ch.stats;
    return { id: b.p.id, nome: b.p.nome, cls: b.p.cls, ap: b.d.ap, nv: b.d.level, papel: PAPEL_DE[b.p.cls], online: true, visto: 0, mapa: "prova", lugar: "Campo de Prova", cidade: true, x: b.w.x, z: b.w.z, hp: Math.ceil(b.d.hp), hpMax: s.hpMax, mp: Math.floor(b.d.mp), mpMax: s.mpMax, equip: b.d.equip };
  }
  private vaga(x: number, z: number): [number, number] {
    for (let r = 0; r < 8; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.max(Math.abs(i), Math.abs(j)) === r && !this.W.map.blocked(x + i, z + j)) return [x + i, z + j];
    return [x, z];
  }
  private sim(id: string, tipo: string) { const q = this.C.visao(id)?.convites.find((k) => k.tipo === tipo); if (q) this.C.pede(id, { t: "convite", id: q.id, sim: true }); }
  // quem está de tanque no grupo
  private segura(b: Boneco) { return this.C.contas.get(b.p.id)?.f.papel === "tanque"; }
  private junto(b: Boneco) { return !!this.C.grupoDe(this.eu)?.membros.includes(b.p.id); }
  // ------------------------------------------------------------------ os reforços de grupo (sim/data/apoio.ts), com as habilidades que a classe tem de verdade
  private entra(b: Boneco, k: number) { const s = b.ch.stats, n = Math.max(0, Math.min(s.hpMax - b.d.hp, s.hpMax * k)); b.d.hp += n; return Math.round(n); }
  private recebe(b: Boneco, r: Recebido) {
    if (b.caido) return;
    if (r.da.veu) b.veu = Math.max(b.veu, b.ch.stats.hpMax * r.da.veu);
    else b.ap.recebe(r);
  }
  // o maior corpo que alguém está dando
  private corpo(b: Boneco) {
    const v = b.ap.v("vidamax") * 100;
    if (Math.abs(b.ch.hpPct - v) < 0.01) return;
    const k = b.d.hp / b.ch.stats.hpMax;
    (b.ch.hpPct = v), b.ch.recompute(), (b.d.hp = k * b.ch.stats.hpMax);
  }
  private apoia(b: Boneco, luta: boolean, dt: number) {
    for (const k of Object.keys(b.rec)) if ((b.rec[k] -= dt) <= 0) delete b.rec[k];
    if (b.golpe > 0) return;
    const W = this.W, perto = (w: Walker) => cheb(w.x, w.z, b.w.x, b.w.z) <= APOIO_LONGE, todos = [...this.gente.filter((q) => this.junto(q) && !q.caido && perto(q.w))];
    for (const id of Object.keys(APOIO)) {
      const s = SKILL[id], n = s.cls === b.p.cls ? b.ch.skillLv(id) : 0;
      // o de três minutos fica sempre em dia; o curto é pra luta; véu e cura, só com alguém machucado
      if (!n || b.rec[id] || (!luta && (s.dur ?? 0) < 60) || (s.kind === "song" && b.canta && b.canta !== id)) continue;
      if ((APOIO[id].da.veu || (APOIO[id].da.vida && id !== "vela")) && W.ch.d.hp > W.ch.stats.hpMax * 0.75 && todos.every((q) => q.d.hp > q.ch.stats.hpMax * 0.75)) continue;
      if (APOIO[id].limpa && !Object.keys(W.st).length) continue;
      const v = skillVal(s, n) * (1 + b.ch.prim.int * 0.002 + b.ch.stats.buffPow / 100), canta = s.kind === "song", r = monta(id, v, canta ? 2.5 : s.dur!, b.p.nome);
      (b.rec[id] = canta ? 1 : Math.max(s.cd, (s.dur ?? 0) * 0.95)), canta && (b.canta = id);
      if (perto(W.me) && !W.me.dead) W.recebe({ ...r, quieto: canta || undefined });
      for (const q of todos) this.recebe(q, r), !canta && W.events.push({ k: "apoio", id, em: q.p.id });
      if (!canta) return void (b.golpe = 0.5); // um de cada vez
    }
  }
  diz(b: Boneco, text: string) { b.fala = { text, t: 3.6 }; }

  // ------------------------------------------------------------------ o que a Central conta pra eles
  ouve(id: string, a: Aviso) {
    const b = this.gente.find((q) => q.p.id === id);
    if (!b || a.t !== "texto" || a.meu || a.de !== this.eu || !["grupo", "guilda", "sussurro", "local"].includes(a.canal)) return;
    const lista = b.p.jeito, texto = /\b(oi|ol[aá]|bom dia|boa tarde|boa noite|eae|salve)\b/i.test(a.texto) ? `Oi, ${this.C.contas.get(this.eu)?.f.nome ?? "você"}!` : /grupo|masmorra|bora|vamos|chefe/i.test(a.texto) ? (this.C.grupoDe(id) && this.C.grupoDe(id) === this.C.grupoDe(this.eu) ? "Bora. Já estou do seu lado." : "Bora. Me chama pro grupo.") : /vend|compr|troc|quanto/i.test(a.texto) ? "Vem mais perto e abre a troca." : lista[Math.floor(Math.random() * lista.length)];
    // no canal de muita gente responde um só, senão vira coro
    if (a.canal !== "sussurro" && (this.gente.some((q) => q.responde) || Math.random() < 0.5) && b !== this.gente[this.gente.length - 1]) return;
    b.responde = { em: this.t + 1.2 + Math.random() * 1.6, canal: a.canal as "local", para: a.canal === "sussurro" ? a.nome : undefined, texto: limpa(texto, 100) };
  }

  // ------------------------------------------------------------------ o dia deles
  passa(dt: number) {
    this.t += dt;
    const W = this.W, g = this.C.grupoDe(this.eu), alvo = W.target && W.target.sim.state !== "dead" ? W.target : W.mobs.find((m) => m.angry && m.sim.state !== "dead") ?? null;
    for (const [i, b] of this.gente.entries()) {
      const junto = !!g?.membros.includes(b.p.id), s = b.ch.stats, d = b.d, longe = PAPEL_DE[b.p.cls] === "suporte" || b.p.cls === "mago" || b.p.cls === "cacador", R = longe ? 5 : 1;
      if (b.fala && (b.fala.t -= dt) <= 0) b.fala = null;
      b.golpe = Math.max(0, b.golpe - dt), (b.cura = Math.max(0, b.cura - dt)), (b.bate -= dt), (b.pensa -= dt), (b.foge = Math.max(0, b.foge - dt));
      this.social(b);
      if (b.caido > 0) {
        b.anda = b.luta = false, (b.w.path = []);
        const iris = this.gente.find((q) => q.p.cls === "clerigo" && !q.caido && g?.membros.includes(q.p.id));
        if ((b.caido -= dt * (iris ? 2 : 1)) <= 0) (b.caido = 0), (d.hp = s.hpMax * 0.5), this.diz(b, iris ? "Valeu, Baltasar!" : "Já levantei.");
        this.C.atualiza(b.p.id, { hp: Math.ceil(d.hp) });
        W.andaOutro(b.w, dt, 1);
        continue;
      }
      const luta = junto && !!alvo && (W.combatT > 0 || alvo.angry || alvo === W.target);
      b.luta = luta;
      const volta = b.ap.passa(dt);
      if (volta) W.odeiaCura(b.p.id, this.entra(b, volta) * 0.5);
      this.corpo(b);
      // o tanque chama pra ele quem estiver batendo nos outros
      if (luta && this.segura(b) && !b.rec.provoca && cheb(b.w.x, b.w.z, alvo!.x, alvo!.z) <= 6) {
        const l = W.mobs.filter((m) => m.angry && m.sim.state !== "dead" && m.foco?.id !== b.p.id && cheb(m.x, m.z, b.w.x, b.w.z) <= 6);
        if (l.length) { for (const m of l) W.provoca(m, b.p.id, 4); (b.rec.provoca = 9), (b.golpe = 0.5); if (Math.random() < 0.3) this.diz(b, "Vem pra cá!"); }
      }
      if (junto) this.apoia(b, luta, dt);
      else if (b.ap.l.length) b.ap.zera();
      d.hp = Math.min(s.hpMax, d.hp + s.hpMax * (luta ? 0.004 : 0.05) * dt), (d.mp = Math.min(s.mpMax, d.mp + s.mpMax * (luta ? 0.02 : 0.08) * dt));
      // saiu o vermelho debaixo do pé: corre pra fora. Um em cinco se distrai
      const perigo = W.marks.find((k) => k.tiles.some(([x, z]) => x === b.w.x && z === b.w.z));
      if (perigo && b.foge <= 0) { b.foge = perigo.t + 0.3; if (Math.random() < 0.8) b.w.path = this.saida(b, perigo.tiles); }
      else if (b.foge <= 0 && b.pensa <= 0) {
        b.pensa = junto ? 0.35 : 4 + Math.random() * 7;
        const [tx, tz, perto] = luta ? [alvo!.x, alvo!.z, R] : junto ? [W.me.x + [-2, 2, -1, 1][i % 4], W.me.z + [1, 1, 2, 2][i % 4], 1] : [this.centro[0] + b.p.casa[0] + Math.round(Math.random() * 3 - 1.5), this.centro[1] + b.p.casa[1] + Math.round(Math.random() * 2 - 1), 0];
        const barraca = this.C.bancas.has(b.p.id), folga = luta ? cheb(b.w.x, b.w.z, tx, tz) > R : cheb(b.w.x, b.w.z, tx, tz) > (junto ? 1 : 0);
        // ninguém para em cima de ninguém: quem já chegou num quadrado ocupado dá um passo pro lado
        const cheio = !b.w.path.length && this.ocupado(b, b.w.x, b.w.z);
        if ((folga || cheio) && !barraca) { const q = junto ? this.lugar(b, tx, tz, Math.max(1, perto)) : null; b.w.path = q ? W.path(b.w.x, b.w.z, q[0], q[1], 0, 500, true) : W.path(b.w.x, b.w.z, tx, tz, perto, 500, true); }
        else if (luta) b.w.path = [];
      }
      b.anda = W.andaOutro(b.w, dt, junto ? 4.7 : 2.2);
      if (luta && !b.anda && cheb(b.w.x, b.w.z, alvo!.x, alvo!.z) <= R) {
        W.face(b.w, alvo!.x, alvo!.z);
        if (b.bate <= 0) {
          b.bate = b.ch.arm.time / (1 + s.atkSpd / 100 + b.ap.v("velocidade")), (b.golpe = 0.5);
          W.bateAliado(alvo!, { ...s, critRate: s.critRate + b.ap.v("critico") * 100, critDmg: s.critDmg + b.ap.v("critdano") * 100 }, (PAPEL_DE[b.p.cls] === "atacante" ? 0.9 : 0.55) * (1 + b.ap.v("dano")), b.p.id, this.segura(b) ? ODIO_TANQUE : 1);
        }
      }
      if (junto && b.p.cls === "clerigo" && b.cura <= 0) this.cura(b, g!.membros);
      this.C.atualiza(b.p.id, { hp: Math.ceil(d.hp), hpMax: s.hpMax, mp: Math.floor(d.mp), x: b.w.x, z: b.w.z });
    }
  }
  // cura quem está pior, se alguém está mal
  private cura(b: Boneco, membros: string[]) {
    const eu = this.W.ch, l: { k: number; faz: () => void }[] = this.W.me.dead ? [] : [{ k: eu.d.hp / eu.stats.hpMax, faz: () => this.W.heal(0.2, true) }];
    for (const q of this.gente) if (membros.includes(q.p.id) && !q.caido) l.push({ k: q.d.hp / q.ch.stats.hpMax, faz: () => void (q.d.hp = Math.min(q.ch.stats.hpMax, q.d.hp + q.ch.stats.hpMax * 0.25)) });
    const [pior] = l.sort((x, y) => x.k - y.k);
    if (pior.k > 0.68 || b.d.mp < b.ch.stats.mpMax * 0.07) return;
    pior.faz(), this.W.odeiaCura(b.p.id, b.ch.stats.hpMax * 0.2), (b.d.mp -= b.ch.stats.mpMax * 0.07), (b.cura = 2.4), (b.golpe = 0.5);
  }
  private leva(b: Boneco, m: Mob, power: number) {
    if (b.caido || !this.C.grupoDe(this.eu)?.membros.includes(b.p.id)) return;
    const st = m.sim.stats, s = b.ch.stats;
    let n = Math.max(1, ((st.atk * power * 100) / (100 + s.def / (st.corte ?? 1))) * (1 - Math.min(0.5, b.ap.v("defesa"))));
    const k = Math.min(b.veu, n);
    (b.veu -= k), (n -= k), (b.d.hp -= n);
    if (b.anjo && b.d.hp > 0 && b.d.hp < s.hpMax * 0.3) this.entra(b, b.anjo), (b.anjo = 0);
    if (b.d.hp <= 0) (b.d.hp = 0), (b.caido = 14), (b.veu = b.anjo = 0), b.ap.zera(), this.diz(b, "Caí!");
  }
  private ocupado(b: Boneco, x: number, z: number) {
    const W = this.W;
    return (W.me.x === x && W.me.z === z) || W.mobs.some((m) => m.x === x && m.z === z && m.sim.state !== "dead") || this.gente.some((q) => { const f = q.w.path[q.w.path.length - 1] ?? [q.w.x, q.w.z]; return q !== b && f[0] === x && f[1] === z; });
  }
  // o quadrado livre mais perto dele, a até R do que ele quer alcançar
  private lugar(b: Boneco, tx: number, tz: number, R: number): [number, number] | null {
    let m: [number, number] | null = null, d = 1e9;
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) {
      const x = tx + i, z = tz + j, q = Math.hypot(x - b.w.x, z - b.w.z);
      if ((i || j) && q < d && !this.W.map.blocked(x, z) && !this.ocupado(b, x, z)) (d = q), (m = [x, z]);
    }
    return m;
  }
  private saida(b: Boneco, tiles: [number, number][]): [number, number][] {
    const dentro = (x: number, z: number) => tiles.some(([a, c]) => a === x && c === z);
    for (let r = 1; r < 8; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.max(Math.abs(i), Math.abs(j)) === r && !dentro(b.w.x + i, b.w.z + j) && !this.W.map.blocked(b.w.x + i, b.w.z + j)) return this.W.path(b.w.x, b.w.z, b.w.x + i, b.w.z + j, 0, 200, true);
    return [];
  }
  // responde convite, conversa, dado e troca no tempo de gente
  private social(b: Boneco) {
    const v = this.C.visao(b.p.id)!, id = b.p.id;
    const q = v.convites[0];
    if (q && !b.aceita) b.aceita = { id: q.id, em: this.t + 1 + Math.random() * 1.6 };
    if (b.aceita && this.t >= b.aceita.em) this.C.pede(id, { t: "convite", id: b.aceita.id, sim: true }), (b.aceita = null), Math.random() < 0.5 && this.diz(b, "Bora.");
    if (b.responde && this.t >= b.responde.em) { const r = b.responde; (b.responde = null), this.C.pede(id, { t: "fala", canal: r.canal, texto: r.texto, para: r.para }), r.canal !== "sussurro" && this.diz(b, r.texto); }
    for (const s of v.sorteios) if (!b.quer) b.quer = this.t + 1.5 + Math.random() * 3; else if (this.t >= b.quer) (b.quer = 0), this.C.pede(id, { t: "sorteio", id: s.id, quer: Math.random() < 0.6 });
    if (!v.troca) return void (b.troca = 0);
    // na troca: põe um item e um troco na mesa, espera você travar, trava e confirma
    if (!b.troca) return void (b.troca = this.t + 1.4);
    if (this.t < b.troca) return;
    b.troca = this.t + 0.9;
    const it: ItemInstance | undefined = b.d.inv.find((e) => ITEM_TPL[e.item.tpl].stack && !e.item.tpl.startsWith("pocao-prova"))?.item;
    if (!v.troca.meu.itens.length && !v.troca.meu.ouro) { if (it) this.C.pede(id, { t: "troca.poe", uid: it.uid, qtd: Math.min(5, it.qty) }); this.C.pede(id, { t: "troca.ouro", n: 1500 }); }
    else if (v.troca.dele.travou && !v.troca.meu.travou) this.C.pede(id, { t: "troca.trava" });
    else if (v.troca.dele.travou && v.troca.meu.travou && !v.troca.meu.confirmou) this.C.pede(id, { t: "troca.confirma" });
  }
}

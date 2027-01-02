import { TESTE } from "../src/sim/teste";
import { PROVA_AT } from "../src/sim/data/caves";
import { FANTASIAS } from "../src/sim/data/fantasias";
import { CONQUISTAS } from "../src/sim/conquistas";
import { citado } from "../src/sim/stats";
import { ajustaTudo, mudados } from "../src/sim/ajustes";
import { MONSTERS, monsterStats } from "../src/sim/data/monsters";
import { xpToNext } from "../src/sim/progression";
import { SKILL } from "../src/sim/data/skills";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { WebSocket } from "ws";
import { abre, type Opcoes } from "../servidor/porta";
import { Cerca } from "../servidor/cerca";
import { VERSAO, type DoJogo, type DoServidor, type Passo, type Perto } from "../src/sim/rede/protocolo";
import type { Quer } from "../src/sim/rede/foto";
import { PEOPLE, cadeia } from "../src/sim/data/people";
import { ITEM_TPL } from "../src/sim/data/items";
import { FLOORS, FS, floorAt } from "../src/sim/data/caves";
import { PEDRAS } from "../src/sim/data/pedras";
import { VOLTA, ZONAS } from "../src/sim/data/lugares";
import { classSkills } from "../src/sim/data/skills";
import { RECOMPRA, type Resposta, precoCompra } from "../src/sim/acoes";
import type { CharacterData } from "../src/sim/character";
import type { Pedido, Visao } from "../src/sim/social/tipos";
import type { ClassId } from "../src/sim/types";

// A PROVA DO SERVIDOR (npm run online). Sobe um servidor de verdade, liga clientes de verdade e tenta quebrar: senha, trapaça, corrida, queda.
const SENHA = "trigo-maduro-77", pasta = mkdtempSync(join(tmpdir(), "online-")), arq = join(pasta, "a.db"), dorme = (ms: number) => new Promise((r) => setTimeout(r, ms));
const op = (o: Partial<Opcoes> = {}): Opcoes => ({ banco: arq, porta: 0, host: "127.0.0.1", ensaio: true, origens: ["https://jogo.exemplo"], ...o });
let n = 0; const ok = async (nome: string, f: () => Promise<void> | void) => { if (process.env.VER) console.log(Math.round(performance.now() / 1000), nome.slice(0, 70)); try { await f(); n++; } catch (e) { console.error(`FALHOU: ${nome}`); throw e; } };
class Cli {
  s: WebSocket; l: DoServidor[] = []; vis: Visao | null = null; d!: CharacterData; eu = ""; rev = 0; gente = new Map<string, Perto>(); onde = new Map<string, Passo>(); fechou = 0; bytes = 0; pos = { x: 100, z: 100 };
  constructor(porta: number, origem?: string) {
    this.s = new WebSocket(`ws://127.0.0.1:${porta}`, origem ? { origin: origem } : {});
    this.s.on("message", (c) => {
      const t = c.toString(), m = JSON.parse(t) as DoServidor; this.bytes += t.length; if (m.t !== "passos") this.l.push(m);
      if (m.t === "visao") this.vis = m.v; else if (m.t === "dentro") (this.d = m.d), (this.eu = m.eu), (this.rev = m.rev);
      else if (m.t === "bolsa") Object.assign(this.d, { gold: m.gold, inv: m.inv, uidSeq: m.uidSeq }), (this.rev = m.rev);
      else if (m.t === "chega") for (const g of m.gente) this.gente.set(g.id, g); else if (m.t === "some") for (const i of m.ids) this.gente.delete(i), this.onde.delete(i);
      else if (m.t === "passos") for (const p of m.l) this.onde.set(p[0], p); else if (m.t === "volta") this.pos = { x: m.x, z: m.z };
    });
    this.s.on("close", (c) => (this.fechou = c || 1)); this.s.on("error", () => (this.fechou ||= 1));
  }
  async abre() { while (this.s.readyState === 0) await dorme(3); if (this.s.readyState === 1) this.m({ t: "oi", versao: VERSAO }); return this; }
  m(x: DoJogo | Record<string, unknown>) { if (this.s.readyState === 1) this.s.send(JSON.stringify(x)); }
  async ate<T>(f: () => T | undefined | false | null, oque: string, ms = 4000): Promise<T> { const fim = Date.now() + ms; for (;;) { const r = f(); if (r) return r; if (Date.now() > fim) throw new Error(`esperou demais: ${oque} · ${JSON.stringify(this.l.slice(-3)).slice(0, 400)}`); await dorme(5); } }
  // manda e espera a próxima resposta de um desses tipos
  async pede(x: DoJogo, ...t: DoServidor["t"][]) { const de = this.l.length; this.m(x); return this.ate(() => this.l.slice(de).find((q) => t.includes(q.t)), x.t); }
  async conta(login: string, senha = SENHA) { return this.pede({ t: "conta.cria", login, senha }, "conta", "erro"); }
  // de volta com uma conta que já existe: escolhe o personagem dela
  async entra(login: string) { this.m({ t: "conta.entra", login, senha: SENHA }); const c = (await this.ate(() => this.l.find((m) => m.t === "conta"), "conta")) as { bonecos: { id: string }[] }; this.m({ t: "boneco.entra", id: c.bonecos[0].id }); await this.ate(() => this.l.find((m) => m.t === "dentro"), "dentro"); this.eu = c.bonecos[0].id; return this; }
  async joga(login: string, nome: string, cls: ClassId = "guerreiro") {
    await this.conta(login); const r = await this.pede({ t: "boneco.cria", nome, cls }, "conta", "erro"); assert.equal(r.t, "conta", JSON.stringify(r).slice(0, 200)); await this.pede({ t: "boneco.entra", id: (r as { bonecos: { id: string }[] }).bonecos[0].id }, "dentro"); this.anda(100, 100); return this;
  }
  anda(x: number, z: number, o: Record<string, unknown> = {}) { this.pos = { x, z }; this.m({ t: "ando", mapa: "vale", x, z, lado: 0, anda: true, golpe: 0, montaria: null, lugar: "Tresvias", cidade: true, hp: 100, mp: 30, ...o }); }
  soc(p: Pedido) { this.m({ t: "social", p }); }
  async aceita(tipo: string) { const q = await this.ate(() => this.vis?.convites.find((c) => c.tipo === tipo), "convite de " + tipo); this.soc({ t: "convite", id: q.id, sim: true }); }
  guarda(f: (d: CharacterData) => void, rev = this.rev) { const d = structuredClone(this.d); f(d); this.m({ t: "guarda", rev, d }); if (rev === this.rev) this.d = d; }
  fecha() { this.s.close(); }
}
// erro que o servidor engole pra não cair também reprova: foi assim que ninguém conseguia pegar missão e a prova passava
const engolidos: string[] = [], fala = console.error; console.error = (...a: unknown[]) => { if (["mensagem", "quer", "luta", "passo", "salva", "saida"].includes(String(a[0]))) engolidos.push(a.map(String).join(" ").slice(0, 300)); fala(...a); };
const conta = (d: CharacterData) => { const m = new Map<string, number>(); for (const e of d.inv) m.set(e.item.tpl, (m.get(e.item.tpl) ?? 0) + e.item.qty); return m; };
const itens = (...l: CharacterData[]) => { const m = new Map<string, number>(); for (const d of l) for (const [k, v] of conta(d)) m.set(k, (m.get(k) ?? 0) + v); return JSON.stringify([...m].sort()); };

let S = await abre(op());
try {
  // ---- mundo de teste, num servidor só dele (`SO=teste npm run online`)
  if (!process.env.SO || process.env.SO === "teste") {
    await ok("mundo de teste: chega no campo com tudo aberto, nível e roupa à escolha, inimigo de quem invocou; no jogo de verdade nada disso existe", async () => {
      TESTE.ligado = true; const X = await abre(op({ banco: join(pasta, "teste.db"), ensaio: false })), L = () => X.m.L!, J = (c: Cli) => L().jog.get(c.eu)!;
      let k = 0; const faz = async (c: Cli, a: string, ...args: unknown[]) => { const nn = ++k; c.m({ t: "faz", n: nn, a, args }); return ((await c.ate(() => c.l.find((q) => q.t === "feito" && q.n === nn), a)) as { r: Resposta }).r; };
      try {
        const A = await new Cli(X.porta).abre(), B = await new Cli(X.porta).abre(); assert.equal((A.l.find((q) => q.t === "oi") as { teste?: boolean } | undefined)?.teste ?? true, true);
        await A.joga("teste.a", "Provador", "cacador"); await B.joga("teste.b", "Provadora", "mago"); for (const c of [A, B]) c.m({ t: "quer", q: { k: "tudo" } }); await dorme(200);
        for (const c of [A, B]) { const j = J(c); assert.equal(j.ch.d.level, 30); assert.deepEqual([j.W.me.x, j.W.me.z], PROVA_AT); assert.ok(classSkills(j.ch.d.cls).filter((s) => s.group === "basica" && !s.soon && s.kind !== "passive").every((s) => j.ch.skillLv(s.id) > 0), "faltou habilidade"); }
        assert.ok((await faz(A, "testeNivel", 3, 0)).ok); assert.equal(J(A).ch.d.level, 3); assert.ok(J(A).ch.skillLv("espinhos") > 0, "no 3, todas abertas"); const g = J(A).ch.d.gold;
        for (const v of ["sombra", "atirador", "sombra"]) assert.ok((await faz(A, "subclasse", v)).ok, v); assert.equal(J(A).ch.d.gold, g, "trocar é de graça"); assert.ok(J(A).ch.d.bar.includes("s:matilha"), "as da subclasse na barra");
        assert.ok((await faz(A, "testeNivel", 50, 2)).ok); assert.equal(J(A).ch.d.sub, "sombra", "o nível não mexe na subclasse"); assert.match(J(A).ch.d.equip.weapon!.tpl, /^leves-/); for (const it of Object.values(J(A).ch.d.equip)) assert.ok((it!.refine ?? 0) <= 5, "roupa média");
        { const at = () => { const s = J(A).ch.stats; return Math.max(s.atk, s.matk); }, base = at(); assert.ok((await faz(A, "testeNivel", 50, 2, "bom")).ok); const bom = at(); assert.ok((await faz(A, "testeNivel", 50, 2, "melhor")).ok); assert.ok(at() > 1.25 * bom && at() < 2 * bom && bom > base, `o melhor equipamento vale, sem ser o dobro do bom (${base}, ${bom}, ${at()})`); assert.equal(J(A).ch.inactive.length, 0); assert.ok((await faz(A, "testeNivel", 50, 2, "medio")).ok); assert.ok(Math.abs(at() - base) < 1); }
        { // modo admin: só a conta do dono muda; vale na hora pra todos, fica gravado, e volta ao original
          const nada = mudados(); assert.deepEqual(nada, {}); assert.ok(!(await faz(B, "admin", "m/lobo/atk", 3)).ok, "quem não é dono mudou"); assert.deepEqual(mudados(), {});
          const conta = (X.b as unknown as { conta(l: string): { id: string } }).conta("teste.a") ?? null; assert.ok(conta); X.b.poeDono(conta.id, true); const atk = monsterStats(MONSTERS.lobo, 30).atk, xp = xpToNext(30), bola = SKILL.bola.power!;
          assert.ok((await faz(A, "testeSolta", "lobo", 30, 2)).ok); const calmo = J(A).W.mobs.filter((m) => m.convocou === A.eu)[0]; calmo.angry = false; const era = calmo.sim.stats.atk; A.l.length = 0, (B.l.length = 0);
          for (const [k, v] of [["m/lobo/atk", 2], ["x/30", 777], ["h/bola/power", 9], ["g/ouro", 3], ["c/mago/vida", 1.5]] as [string, number][]) assert.ok((await faz(A, "admin", k, v)).ok, k);
          assert.ok(Math.abs(monsterStats(MONSTERS.lobo, 30).atk - 2 * atk) <= 2 && xpToNext(30) === 777 && SKILL.bola.power === 9); assert.ok(calmo.angry || Math.abs(calmo.sim.stats.atk - 2 * era) < 2, "o lobo que já estava de pé não acompanhou"); await dorme(150); const chegou = B.l.filter((q) => q.t === "ajustes").pop() as { a: Record<string, number>; dono: boolean }; assert.ok(chegou?.a["x/30"] === 777 && chegou.dono === false, "os outros não receberam");
          for (const [k, v] of [["m/naoexiste/atk", 2], ["m/lobo/__proto__", 2], ["h/bola/power", -1], ["h/bola/power", 1e9], ["h/bola/name", 3], ["i/constructor/price", 3], ["g/ouro", "3"], ["x/50", 3]] as [string, unknown][]) assert.ok(!(await faz(A, "admin", k, v)).ok, `aceitou ${k} = ${v}`);
          assert.deepEqual(X.b.ajustes(), mudados(), "não gravou"); assert.ok((await faz(A, "admin", "x/30", null)).ok); assert.equal(xpToNext(30), xp); assert.ok((await faz(A, "admin", "tudo", null)).ok); assert.deepEqual(mudados(), {}); assert.equal(SKILL.bola.power, bola); assert.equal(monsterStats(MONSTERS.lobo, 30).atk, atk); await faz(A, "testeLimpa"); X.b.poeDono(conta.id, false);
        }
        for (const ruim of [[51, 0], [10, 9], [50, 0, "deus"]]) assert.ok(!(await faz(A, "testeNivel", ...ruim)).ok); assert.ok(!(await faz(A, "testeSolta", "lobo", 5, 11)).ok);
        assert.ok((await faz(A, "testeSolta", "lobo", 50, 5)).ok); const meus = () => J(A).W.mobs.filter((m) => m.convocou === A.eu && m.sim.state !== "dead"); assert.equal(meus().length, 5); for (let i = 0; i < 3; i++) await faz(A, "testeSolta", "lobo", 50, 5); assert.ok(!(await faz(A, "testeSolta", "lobo", 50, 5)).ok, "passou de vinte"); await faz(A, "testeLimpa"); assert.equal(meus().length, 0);
        await faz(A, "testeSolta", "lobo", 50, 5); J(A).W.moveTo(PROVA_AT[0] - 14, PROVA_AT[1] + 8); const v = J(B).ch.d.hp; await dorme(1500); assert.ok(meus().length === 5 && meus().every((m) => !m.angry || m.dono !== J(B).W), "foi em quem não chamou"); assert.ok(J(B).ch.d.hp >= v);
        J(B).ch.d.hp = 0, (J(B).W.me.dead = true); B.m({ t: "quer", q: { k: "acorda" } }); await dorme(200); assert.deepEqual([J(B).W.me.x, J(B).W.me.z], PROVA_AT, "acorda no campo"); assert.ok(!J(B).W.me.dead);
        const W = J(B).W; A.fecha(); await dorme(300); assert.equal(W.mobs.filter((m) => m.convocou !== undefined).length, 0, "quem saiu levou os dele"); B.fecha();
      } finally { TESTE.ligado = false; await X.fecha(); }
      const Y = await abre(op({ banco: join(pasta, "verdade.db"), ensaio: false })); try { const C = await new Cli(Y.porta).abre(); await C.joga("teste.c", "Comum", "cacador"); assert.equal(C.d.level, 1); for (const [i, [a, ...x]] of [["testeNivel", 50, 0], ["testeSolta", "lobo", 5, 1], ["testeCura"]].entries()) { C.m({ t: "faz", n: 900 + i, a: a as string, args: x }); const r = (await C.ate(() => C.l.find((q) => q.t === "feito" && q.n === 900 + i), String(a))) as { r: Resposta }; assert.ok(!r.r.ok, `${a} valeu no jogo de verdade`); } assert.equal(Y.m.L!.jog.get(C.eu)!.ch.d.level, 1); C.fecha(); } finally { await Y.fecha(); }
    });
  }
  if (!process.env.SO || process.env.SO === "teste") await ok("mundo de teste: só entra quem tem conta no jogo, com a mesma senha ou a chave do navegador; o banco do jogo não muda", async () => {
    const jogo = join(pasta, "jogo.db"), G = await abre(op({ banco: jogo, ensaio: false })), g = await new Cli(G.porta).abre(); await g.joga("petra", "Petra", "mago"); await g.ate(() => g.d, "petra"); const chave = (g.l.find((q) => q.t === "conta") as { chave: string }).chave;
    const h = await new Cli(G.porta).abre(); await h.conta("dono.jogo"); G.b.poeDono(G.b.conta("dono.jogo")!.id, true); const foto = () => { const d = new DatabaseSync(jogo, { readOnly: true }); try { return JSON.stringify([d.prepare("SELECT * FROM contas ORDER BY id").all(), d.prepare("SELECT * FROM chaves ORDER BY resumo").all(), d.prepare("SELECT COUNT(*) n FROM bonecos").all()]); } finally { d.close(); } }, antes = foto();
    TESTE.ligado = true; const X = await abre(op({ banco: join(pasta, "teste2.db"), ensaio: false, jogo })), novo = () => new Cli(X.porta).abre();
    try {
      let c = await novo(); assert.equal((await c.conta("fulano")).t, "erro", "criou conta no teste"); assert.equal(X.b.contas().length, 0);
      for (const [login, senha] of [["petra", "senha-errada-1"], ["ninguem", SENHA]]) { c = await novo(); const r = await c.pede({ t: "conta.entra", login, senha }, "conta", "erro"); assert.equal(r.t, "erro", login); }
      c = await novo(); let r = (await c.pede({ t: "conta.entra", login: "petra", senha: SENHA }, "conta", "erro")) as { t: string; chave: string; login: string; bonecos: unknown[] }; assert.equal(r.t, "conta"); assert.equal(r.bonecos.length, 0, "personagem do jogo não vem");
      c = await novo(); r = (await c.pede({ t: "conta.volta", chave }, "conta", "erro")) as typeof r; assert.equal(r.t, "conta", "a chave do navegador serve"); assert.notEqual(r.chave, chave); assert.equal(r.login, "petra"); const daqui = r.chave;
      assert.equal((await c.pede({ t: "boneco.cria", nome: "Petra", cls: "ladino" }, "conta", "erro")).t, "conta"); assert.equal(X.b.contas().length, 1, "é uma conta só");
      const v = await new Cli(G.porta).abre(); assert.equal((await v.pede({ t: "conta.volta", chave: daqui }, "conta", "erro")).t, "erro", "a chave do teste não abre o jogo");
      c = await novo(); assert.equal((await c.pede({ t: "conta.resgata", login: "petra", codigo: "AAAA-AAAA-AAAA-AAAA", senha: "outra-senha-9" }, "conta", "erro")).t, "erro"); c = await novo(); await c.pede({ t: "conta.entra", login: "dono.jogo", senha: SENHA }, "conta", "erro"); assert.ok(X.b.donos().has(G.b.conta("dono.jogo")!.id));
      assert.equal(foto(), antes, "o banco do jogo mudou"); G.b.bloqueia(G.b.conta("petra")!.id, "prova"); c = await novo(); assert.equal((await c.pede({ t: "conta.volta", chave: daqui }, "conta", "erro")).t, "erro", "bloqueado lá, bloqueado aqui"); c = await novo(); assert.equal((await c.pede({ t: "conta.entra", login: "petra", senha: SENHA }, "conta", "erro")).t, "erro");
    } finally { TESTE.ligado = false; await X.fecha(); await G.fecha(); }
  });
  if (!process.env.SO || process.env.SO === "admin") await ok("modo admin: só a conta do dono muda; vale na hora pra todos, fica gravado, e volta ao original", async () => {
    const banco = join(pasta, "admin.db"); let X = await abre(op({ banco, ensaio: false })), k = 0;
    const faz = async (c: Cli, a: string, ...args: unknown[]) => { const nn = ++k; c.m({ t: "faz", n: nn, a, args }); return ((await c.ate(() => c.l.find((q) => q.t === "feito" && q.n === nn), a)) as { r: Resposta }).r; };
    const so = (c: Cli) => c.l.filter((q) => q.t === "ajustes").pop() as { a: Record<string, number>; dono: boolean } | undefined;
    try {
      const A = await new Cli(X.porta).abre(), B = await new Cli(X.porta).abre(); await A.joga("dona.a", "Regente", "cacador"); await B.joga("comum.b", "Comum", "mago"); assert.deepEqual(mudados(), {}); assert.equal(so(A)?.dono, false);
      const lobo = () => monsterStats(MONSTERS.lobo, 30), era = lobo(), xp = xpToNext(30), bola = SKILL.bola.power!, preco = ITEM_TPL["pocao-vida-p"]?.price ?? null;
      for (const c of [A, B]) { assert.ok(!(await faz(c, "admin", "m/lobo/atk", 3)).ok, "quem não é dono mudou"); assert.ok(!(await faz(c, "admin", "tudo", null)).ok); } assert.deepEqual(mudados(), {});
      X.b.poeDono(X.b.conta("dona.a")!.id, true); const de_pe = X.m.L!.arenas()[0].mobs.find((m) => m.sim.tpl.id === "lobo" && !m.angry && m.sim.state !== "dead"), atk0 = de_pe?.sim.stats.atk ?? 0, hpB = X.m.L!.jog.get(B.eu)!.ch.stats.hpMax; assert.ok(de_pe, "nenhum lobo de pé");
      for (const [q, v] of [["m/lobo/atk", 2], ["m/lobo/res", 3], ["x/30", 777], ["h/bola/power", 9], ["g/ouro", 3], ["c/mago/vida", 1.5]] as [string, number][]) assert.ok((await faz(A, "admin", q, v)).ok, q);
      assert.ok(Math.abs(lobo().atk - 2 * era.atk) <= 2 && Math.abs(lobo().res - 3 * era.res) <= 3 && lobo().def === era.def && xpToNext(30) === 777 && SKILL.bola.power === 9); assert.ok(Math.abs(de_pe!.sim.stats.atk - 2 * atk0) < 2 || de_pe!.angry, "o lobo que já estava de pé não acompanhou");
      assert.ok(Math.abs(X.m.L!.jog.get(B.eu)!.ch.stats.hpMax - 1.5 * hpB) <= 2, "a vida do mago não mudou na hora"); await B.ate(() => so(B)?.a["x/30"] === 777, "os outros receberem"); assert.equal(so(B)!.dono, false); assert.equal(so(A)!.dono, true);
      for (const [q, v] of [["m/naoexiste/atk", 2], ["m/lobo/__proto__", 2], ["h/bola/power", -1], ["h/bola/power", 1e9], ["h/bola/name", 3], ["i/constructor/price", 3], ["g/ouro", "3"], ["x/50", 3]] as [string, unknown][]) assert.ok(!(await faz(A, "admin", q, v)).ok, `aceitou ${q} = ${v}`);
      // missão criada e loja mudada: quem não é dono recebe, aceita e compra; e o lugar de caça muda nos ninhos que já existem
      { const g = X.m.L!["chao"].gente, quem = g.find(([id, , , an]) => !an && PEOPLE[id] && !cadeia(PEOPLE[id]).length)!, loja = g.find(([id, , , an]) => !an && PEOPLE[id]?.sells?.includes("pocao-vida-p"))!, J = X.m.L!.jog.get(B.eu)!, txtN = JSON.stringify({ dono: quem[0], title: "Recado do dono", alvo: "lobo@0", n: 2, nv: 1, xp: 90, gold: 30, item: "pocao-vida-p|3", ask: "Dois lobos jovens.", wait: "", thanks: "Certo!" });
        assert.ok(!(await faz(B, "admin", "n/prova1", txtN)).ok, "quem não é dono criou missão"); assert.ok((await faz(A, "admin", "n/prova1", txtN)).ok); await B.ate(() => so(B)?.a["n/prova1"], "a missão criada chegar"); J.W.moveTo(quem[1] + 1, quem[2]); await dorme(150); B.m({ t: "quer", q: { k: "tudo" } }); await dorme(150); assert.ok((await faz(B, "missao", quem[0])).ok, "não aceitou a missão criada"); assert.deepEqual(J.ch.d.quests!["adm-prova1"], { n: 0, done: false }); J.ch.d.quests!["adm-prova1"].n = 2; const ouro = J.ch.d.gold; assert.ok((await faz(B, "missao", quem[0])).ok); assert.equal(J.ch.d.gold, ouro + 30); assert.ok(J.ch.d.quests!["adm-prova1"].done);
        const sells = PEOPLE[loja[0]].sells!, so1 = sells.filter((i) => i !== "pocao-vida-p").join() || "capa-guardiao"; assert.ok((await faz(A, "admin", `p/${loja[0]}/sells`, so1)).ok); J.W.moveTo(loja[1] + 1, loja[2]); await dorme(150); J.ch.d.gold = 1e6; assert.ok(!(await faz(B, "compra", loja[0], "pocao-vida-p", 1)).ok, "comprou o que saiu da loja");
        const z = ZONAS.vale.find((q) => q.spot && !q.feroz)!, ninhos = X.m.L!.arenas()[0].zones.filter((q) => q.in?.zone === z); assert.ok(ninhos.length > 2); assert.ok((await faz(A, "admin", `z/${z.spot!.id}/respawn`, 77)).ok); assert.ok(ninhos.every((q) => q.respawn === (q.solto ? 115.5 : 77)), "os ninhos não acompanharam"); }
      // o servidor fecha e abre: continua valendo
      const gravado = mudados(); assert.deepEqual(X.b.ajustes(), gravado, "não gravou"); A.fecha(), B.fecha(); await X.fecha(); ajustaTudo({}); assert.equal(xpToNext(30), xp); X = await abre(op({ banco, ensaio: false })); assert.deepEqual(mudados(), gravado, "perdeu ao reabrir");
      const C = await new Cli(X.porta).abre(); await C.entra("dona.a"); assert.equal(so(C)?.dono, true, "o dono não foi reconhecido na volta"); assert.ok((await faz(C, "admin", "x/30", null)).ok); assert.equal(xpToNext(30), xp); assert.ok((await faz(C, "admin", "tudo", null)).ok);
      assert.deepEqual(mudados(), {}); assert.deepEqual(X.b.ajustes(), {}); assert.equal(SKILL.bola.power, bola); assert.deepEqual(lobo(), era); assert.equal(ITEM_TPL["pocao-vida-p"]?.price ?? null, preco); C.fecha();
    } finally { ajustaTudo({}); await X.fecha(); }
  });
  if (process.env.SO === "admin") { console.log(`Servidor, só o modo admin: ${n} prova.`); process.exit(0); }
  if (process.env.SO === "teste") { console.log(`Servidor, só o mundo de teste: ${n} prova.`); process.exit(0); }
  // ---- masmorra de grupo, num servidor só dela (`SO=grupo npm run online` roda só isto)
  if (!process.env.SO || process.env.SO === "grupo") {
    const X = await abre(op({ banco: join(pasta, "grupo.db"), ensaio: false })), L = () => X.m.L!, J = (c: Cli) => L().jog.get(c.eu)!, quer = (c: Cli, q: Quer) => c.m({ t: "quer", q });
    await ok("masmorra de grupo pela rede: fila, chamada, cópia, portão, desistência e volta pro mesmo lugar", async () => {
      const T: Cli[] = [], papeis = ["tanque", "suporte", "atacante"] as const, cls = ["paladino", "clerigo", "mago"] as const, eu = (c: Cli) => c.l.flatMap((q) => (q.t === "q" && q.q.eu ? [q.q.eu as Record<string, unknown>] : []));
      for (let i = 0; i < 3; i++) { const c = await new Cli(X.porta).abre(); await c.joga(`fila.${"abc"[i]}`, ["Muralha", "Remanso", "Faisca"][i], cls[i]); quer(c, { k: "tudo" }); T.push(c); }
      const [A, B, C] = T; A.soc({ t: "fila.entra", quais: ["aqueduto"] }); await dorme(300); assert.ok(!A.vis?.fila, "entrou sem ter nível");
      for (const c of T) { const d = J(c).ch; (d.d.level = 17), d.recompute(), (d.d.hp = d.stats.hpMax); } await dorme(600);
      const antes = T.map((c) => [J(c).W.me.x, J(c).W.me.z]); T.forEach((c, i) => { c.soc({ t: "grupo.papel", papel: papeis[i] } as Pedido); c.soc({ t: "fila.entra", quais: ["aqueduto"] }); });
      await A.ate(() => A.vis?.fila && A.vis.fila.tem.suporte === 1 && A.vis.fila.tem.atacante === 1, "os três na fila"); assert.ok(!A.vis!.chamada, "três não fecham antes de um minuto");
      for (const t of X.m.C.fila.turmas) t.desde -= 61e3; for (const c of T) await c.ate(() => c.vis?.chamada, "chamada"); A.soc({ t: "fila.responde", sim: true }), B.soc({ t: "fila.responde", sim: true }); await dorme(300); assert.ok(!L().copiaDe(A.eu), "abriu sem todos dizerem sim");
      C.soc({ t: "fila.responde", sim: true }); for (const c of T) { await c.ate(() => c.vis?.dentro === "Aqueduto Afogado", "dentro"); quer(c, { k: "tudo" }); await c.ate(() => eu(c).some((e) => (e.masm as { nome: string } | null)?.nome === "Aqueduto Afogado"), "a tela saber da masmorra"); }
      const q = L().copiaDe(A.eu)!; assert.ok(q && T.every((c) => L().copiaDe(c.eu) === q && c.vis!.grupo?.membros.length === 3));
      for (const m of [...q.A.mobs]) if (m.home[1] > q.A.salas[0].f.oz + 23) J(A).W.remove(m); await A.ate(() => eu(A).some((e) => (e.masm as { limpas: string[] } | null)?.limpas?.includes("aqueduto-1/baldes")), "portão aberto na tela"); 
      C.soc({ t: "masmorra.sai" }); await C.ate(() => C.vis && !C.vis.dentro, "sair"); await dorme(200); assert.deepEqual([J(C).W.me.x, J(C).W.me.z], antes[2], "voltou pro lugar errado");
      for (const c of [A, B]) (J(c).W.me.dead = true), (J(c).ch.d.hp = 0); await A.ate(() => !L().copiaDe(A.eu) && !L().copiaDe(B.eu), "queda do grupo devolve", 9000); await dorme(200); assert.deepEqual([J(A).W.me.x, J(A).W.me.z, J(B).W.me.x, J(B).W.me.z], [...antes[0], ...antes[1]]); assert.ok(!J(A).W.me.dead && !J(B).W.me.dead);
      // os três já juntos: o líder aperta e a chamada vem na hora, com o sim dele dado; os outros dois aceitam e o portal abre
      for (const c of T) (J(c).W.me.dead = false), (J(c).ch.d.hp = J(c).ch.stats.hpMax); const chefe = T.find((c) => c.vis!.grupo?.lider === c.eu)!; assert.ok(T.every((c) => c.vis!.grupo?.membros.length === 3), "o grupo continua");
      chefe.soc({ t: "fila.entra", quais: ["aqueduto"] }); for (const c of T) await c.ate(() => c.vis?.chamada, "chamada na hora"); assert.ok(chefe.vis!.chamada!.respondi); for (const c of T) if (c !== chefe) c.soc({ t: "fila.responde", sim: true });
      for (const c of T) await c.ate(() => c.vis?.dentro === "Aqueduto Afogado", "dentro de novo"); assert.ok(T.every((c) => L().copiaDe(c.eu) === L().copiaDe(A.eu)));
      for (const c of T) c.soc({ t: "grupo.sai" } as Pedido), c.fecha(); await dorme(200);
    });
    await ok("quem está perto aparece mesmo se o aviso se perdeu no carregamento, e duas lutas da arena ao mesmo tempo não se veem", async () => {
      const Y = await abre(op({ banco: join(pasta, "patio.db"), ensaio: false })), L = () => Y.m.L!; // servidor novo: há um limite de contas por lugar
      const T: Cli[] = []; for (let i = 0; i < 4; i++) { const c = await new Cli(Y.porta).abre(); await c.joga(`patio.${"abcd"[i]}`, ["Ana", "Bia", "Caio", "Davi"][i], "guerreiro"); T.push(c); } const [A, B] = T;
      await A.ate(() => T.every((c) => c === A || A.gente.has(c.eu)), "ver quem está perto"); await dorme(300); A.gente.clear(), (A.vis = null); await dorme(400); assert.ok(!A.gente.size, "repetiu à toa"); quer(A, { k: "tudo" }); await A.ate(() => A.gente.has(B.eu) && A.vis, "a tela pronta ouve tudo de novo");
      for (const c of T) c.soc({ t: "arena.entra", modo: "1v1" } as Pedido); for (const c of T) { await c.ate(() => c.vis?.arena?.chamada, "chamada da arena", 9000); c.soc({ t: "arena.responde", sim: true } as Pedido); } for (const c of T) await c.ate(() => L().copiaDe(c.eu)?.disputa, "pátio", 9000); for (const c of T) quer(c, { k: "tudo" }); await dorme(700);
      for (const c of T) { const q = L().copiaDe(c.eu)!, ve = [...c.gente.keys()].sort(), la = [...q.gente.keys()].filter((i) => i !== c.eu).sort(); assert.equal(la.length, 1); assert.deepEqual(ve, la, "no pátio se vê só o rival"); }
      assert.notEqual(L().copiaDe(T[0].eu), L().copiaDe(T.find((c) => !L().copiaDe(T[0].eu)!.gente.has(c.eu))!.eu)); for (const c of T) c.fecha(); await dorme(200); await Y.fecha();
    });
    await X.fecha(); if (process.env.SO) { console.log(`Servidor, só o grupo: ${n} prova.`); process.exit(0); }
  }
  await ok("ensaio não abre pra fora da máquina", async () => { await assert.rejects(abre(op({ host: "0.0.0.0", banco: join(pasta, "x.db") })), /127\.0\.0\.1/); });
  await ok("conta: cria, recusa repetida, fraca e errada", async () => {
    const a = await new Cli(S.porta).abre(); assert.equal((await a.conta("curta", "abc")).t, "erro"); const r = await a.conta("Ravena.K"); assert.equal(r.t, "conta"); a.fecha();
    const b = await new Cli(S.porta).abre(); assert.match(JSON.stringify(await b.conta("ravena.k")), /já existe/); assert.match(JSON.stringify(await b.pede({ t: "conta.entra", login: "ravena.k", senha: "outra-senha-9" }, "conta", "erro")), /errados/);
    assert.equal((await b.pede({ t: "conta.entra", login: "RAVENA.K", senha: SENHA }, "conta", "erro")).t, "conta"); b.fecha();
    const c = await new Cli(S.porta).abre(), v = await c.pede({ t: "conta.volta", chave: (r as { chave: string }).chave }, "conta", "erro"); assert.equal(v.t, "conta"); assert.equal((v as { login: string }).login, "ravena.k"); c.m({ t: "conta.sai" }); await c.ate(() => c.fechou, "sair");
    const d = await new Cli(S.porta).abre(); assert.equal((await d.pede({ t: "conta.volta", chave: (r as { chave: string }).chave }, "conta", "erro")).t, "erro"); d.fecha();
  });
  await ok("a senha e a chave não ficam no banco", () => { S.b.junto(() => 0); const t = [arq, arq + "-wal"].map((f) => { try { return readFileSync(f, "latin1"); } catch { return ""; } }).join(""); assert.ok(t.includes("ravena.k")); assert.ok(!t.includes(SENHA)); });
  await ok("quem erra a senha muitas vezes espera", async () => {
    let travou = false; for (let k = 0; k < 3 && !travou; k++) { const c = await new Cli(S.porta).abre(); for (let i = 0; i < 4 && !travou; i++) travou = /Muitas tentativas/.test(JSON.stringify(await c.pede({ t: "conta.entra", login: "ravena.k", senha: "chute-numero-" + i }, "erro", "conta"))); c.fecha(); }
    assert.ok(travou);
  });
  await ok("sem conta não se faz nada, e lixo é ignorado", async () => {
    const a = await new Cli(S.porta).abre(); assert.equal((await a.pede({ t: "boneco.cria", nome: "Intruso", cls: "mago" }, "erro")).t, "erro");
    for (const x of ["{", "[]", "null", '{"t":"__proto__"}', '{"t":"social","p":{"t":"constructor"}}', '{"t":"ando","x":"NaN"}', "x".repeat(200)]) a.s.send(x);
    await a.ate(() => a.fechou === 4004, "derrubar quem só manda lixo"); const g = await new Cli(S.porta).abre(); g.s.send("y".repeat(200 * 1024)); await g.ate(() => g.fechou, "mensagem gigante");
  });
  await ok("outra página não usa o jogo de ninguém", async () => { const a = new Cli(S.porta, "https://golpe.exemplo"); await a.ate(() => a.fechou, "origem errada"); const b = await new Cli(S.porta, "https://jogo.exemplo").abre(); await b.ate(() => b.l.some((m) => m.t === "oi"), "origem certa"); b.fecha(); });
  await S.fecha(); S = await abre(op({ banco: join(pasta, "conv.db"), convite: true }));
  type C = { t: string; texto?: string; resgate?: string; chave: string; login: string };
  const novo = async () => new Cli(S.porta).abre(), faz = async (c: Cli, m: Record<string, unknown>) => (await c.pede(m as unknown as DoJogo, "conta", "erro")) as unknown as C;
  await ok("convite: sem ele não cria conta, e o último lugar é de um só", async () => {
    S.b.poeConvite({ codigo: "ABCD-2345", usos: 2, ate: Date.now() + 1e6, nota: "" }); S.b.poeConvite({ codigo: "VENC-2222", usos: 5, ate: Date.now() - 1, nota: "" });
    const a = await novo(); assert.match((await faz(a, { t: "conta.cria", login: "ana", senha: SENHA })).texto!, /convite/); assert.match((await faz(a, { t: "conta.cria", login: "ana", senha: SENHA, convite: "VENC-2222" })).texto!, /venceu/);
    assert.equal((await faz(a, { t: "conta.cria", login: "ana", senha: SENHA, convite: " abcd 2345 " })).t, "conta"); a.fecha();
    const [b, c] = [await novo(), await novo()], r = await Promise.all([faz(b, { t: "conta.cria", login: "bia", senha: SENHA, convite: "ABCD-2345" }), faz(c, { t: "conta.cria", login: "caio", senha: SENHA, convite: "ABCD-2345" })]);
    assert.deepEqual(r.map((q) => q.t).sort(), ["conta", "erro"]); b.fecha(), c.fecha(); assert.equal(S.b.convites().length, 0);
  });
  await ok("login repetido não gasta o convite de ninguém", async () => { S.b.poeConvite({ codigo: "WWWW-3333", usos: 1, ate: Date.now() + 1e6, nota: "" }); const a = await novo(); assert.match((await faz(a, { t: "conta.cria", login: "ana", senha: SENHA, convite: "WWWW-3333" })).texto!, /já existe/); assert.equal(S.b.convites()[0].usos, 1); a.fecha(); });
  await ok("esqueci a senha: o código troca uma vez, derruba quem estava dentro e já vem outro", async () => {
    const a = await novo(), r = await faz(a, { t: "conta.cria", login: "duda", senha: SENHA, convite: "WWWW-3333" }), cod = r.resgate!; assert.match(cod, /^(\w{4}-){3}\w{4}$/); assert.ok(!readFileSync(join(pasta, "conv.db"), "latin1").includes(cod));
    const b = await novo(); assert.match((await faz(b, { t: "conta.resgata", login: "duda", codigo: "AAAA-AAAA-AAAA-AAAA", senha: "nova-senha-boa" })).texto!, /errados/); assert.match((await faz(b, { t: "conta.resgata", login: "ninguem", codigo: cod, senha: "nova-senha-boa" })).texto!, /errados/);
    const s = await faz(b, { t: "conta.resgata", login: "Duda", codigo: cod.toLowerCase().replace(/-/g, ""), senha: "nova-senha-boa" }); assert.equal(s.t, "conta"); assert.notEqual(s.resgate, cod); await a.ate(() => a.fechou, "a ligação antiga cair");
    const c = await novo(); assert.equal((await faz(c, { t: "conta.volta", chave: r.chave })).t, "erro"); assert.equal((await faz(c, { t: "conta.resgata", login: "duda", codigo: cod, senha: "mais-uma-senha" })).t, "erro"); assert.equal((await faz(c, { t: "conta.entra", login: "duda", senha: SENHA })).t, "erro"); assert.equal((await faz(c, { t: "conta.entra", login: "duda", senha: "nova-senha-boa" })).t, "conta"); b.fecha();
    await dorme(2100); assert.match((await faz(c, { t: "conta.senha", atual: "chutei", senha: "outra-senha-boa" })).texto!, /errada/); assert.equal((await faz(c, { t: "conta.senha", atual: "nova-senha-boa", senha: "outra-senha-boa" })).t, "conta"); await dorme(2100); assert.ok((await faz(c, { t: "conta.codigo", senha: "outra-senha-boa" })).resgate); c.fecha();
  });
  await ok("conta bloqueada cai na hora e não volta; desbloqueada, entra", async () => {
    const a = await novo(); assert.equal((await faz(a, { t: "conta.entra", login: "ana", senha: SENHA })).t, "conta"); const id = S.b.conta("ana")!.id; S.b.bloqueia(id, "ofendeu os outros"); await a.ate(() => a.fechou, "cair", 7000);
    const b = await novo(); assert.match((await faz(b, { t: "conta.entra", login: "ana", senha: SENHA })).texto!, /ofendeu/); assert.match((await faz(b, { t: "conta.entra", login: "ana", senha: "senha-errada-1" })).texto!, /errados/); S.b.bloqueia(id, null); assert.equal((await faz(b, { t: "conta.entra", login: "ana", senha: SENHA })).t, "conta"); b.fecha();
  });
  await S.fecha(); S = await abre(op({ banco: join(pasta, "b.db") }));
  const A = await (await new Cli(S.porta).abre()).joga("conta.a", "Baltasar"), B = await (await new Cli(S.porta).abre()).joga("conta.b", "Íris", "clerigo");
  await ok("nome repetido não, nem trocando o acento", async () => { const c = await new Cli(S.porta).abre(); await c.conta("conta.c"); assert.equal((await c.pede({ t: "boneco.cria", nome: "iris", cls: "mago" }, "conta", "erro")).t, "erro"); assert.equal((await c.pede({ t: "boneco.cria", nome: "a b", cls: "mago" }, "conta", "erro")).t, "erro"); c.fecha(); });
  await ok("um enxerga o outro, com roupa e nome", async () => { B.anda(104, 100); const q = await A.ate(() => A.gente.get(B.eu), "ver o outro"); assert.equal(q.nome, "Íris"); assert.ok(q.equip.weapon); await A.ate(() => A.onde.get(B.eu)?.[1] === 104, "posição do outro"); });
  await ok("longe some, e perto volta", async () => { let x = 104; while (x < 140) { x += 1; B.anda(x, 100); await dorme(100); } await A.ate(() => !A.gente.has(B.eu), "sumir"); while (x > 106) { x -= 1; B.anda(x, 100); await dorme(100); } await A.ate(() => A.gente.has(B.eu), "voltar"); });
  await ok("quem corre demais é puxado de volta", async () => { const de = B.l.length; B.anda(400, 400); await B.ate(() => B.l.slice(de).find((m) => m.t === "volta"), "puxão"); assert.equal(B.pos.x, 106); assert.equal(S.m.dentro.get(B.eu)!.f.x, 106); });
  await ok("a cara escolhida chega em quem está perto, e cara inventada não passa", async () => {
    const c = await new Cli(S.porta).abre(), ap = { fem: true, rosto: 2, pele: 6, olhos: 1, cabelo: "trancas", cor: 11, barba: "none", marca: "sardas" } as const; await c.conta("conta.cara");
    c.m({ t: "boneco.cria", nome: "Falsa", cls: "bardo", ap: { ...ap, pele: 99 } }); await dorme(80); assert.ok(!c.l.some((m) => m.t === "conta" && m.bonecos.length));
    const c2 = await new Cli(S.porta).abre(); await c2.conta("conta.cara2"); const r = (await c2.pede({ t: "boneco.cria", nome: "Celina", cls: "bardo", ap } as DoJogo, "conta", "erro")) as { bonecos: { id: string }[] };
    await c2.pede({ t: "boneco.entra", id: r.bonecos[0].id }, "dentro"); assert.deepEqual(c2.d.ap, ap); c2.anda(104, 101); assert.deepEqual((await A.ate(() => A.gente.get(c2.eu), "ver a Celina")).ap, ap); c.fecha(), c2.fecha();
  });
  await ok("conversa chega só a quem ouve", async () => { A.soc({ t: "fala", canal: "local", texto: "Bom dia!" }); await B.ate(() => B.l.find((m) => m.t === "aviso" && m.a.t === "texto" && m.a.texto === "Bom dia!"), "ouvir"); });
  await ok("grupo e guilda", async () => {
    A.soc({ t: "grupo.convida", nome: "Íris" }); await B.aceita("grupo"); await A.ate(() => A.vis?.grupo?.membros.length === 2, "grupo de dois");
    A.guarda((d) => ((d.level = 45), (d.gold = 400000))); A.soc({ t: "guilda.cria", nome: "Lanterna Acesa", sigla: "LAN", brasao: { forma: 0, campo: 0, c1: 0, c2: 1, simbolo: 2, cs: 3 } }); await A.ate(() => A.vis?.guilda, "guilda"); assert.equal(A.d.gold, 397500);
    A.soc({ t: "guilda.convida", nome: "Íris" }); await B.aceita("guilda"); await A.ate(() => A.gente.get(B.eu)?.guilda?.sigla === "LAN", "a sigla nova aparece pra quem está perto");
  });
  let antes = "";
  await ok("troca: nada nasce nem some, e o save velho não desfaz", async () => {
    antes = itens(A.d, B.d); const ouro = A.d.gold + B.d.gold, velho = A.rev, item = A.d.inv[0].item, copia = structuredClone(A.d);
    A.soc({ t: "troca.pede", id: B.eu }); await B.aceita("troca"); await A.ate(() => A.vis?.troca, "mesa"); A.soc({ t: "troca.poe", uid: item.uid }); A.soc({ t: "troca.ouro", n: 5000 }); await B.ate(() => B.vis?.troca?.dele.ouro === 5000, "ouro na mesa");
    A.guarda((d) => (d.gold += 1e6)); // com a mesa aberta, o que o jogo diz da mochila não vale
    await dorme(2200); A.soc({ t: "troca.trava" }); B.soc({ t: "troca.trava" }); await A.ate(() => A.vis?.troca?.dele.travou, "travar"); A.soc({ t: "troca.confirma" }); B.soc({ t: "troca.confirma" }); await A.ate(() => A.rev > velho && !A.vis?.troca, "troca feita"); await B.ate(() => B.d.gold >= 5000, "ouro chegar");
    assert.equal(A.d.gold + B.d.gold, ouro); assert.equal(itens(A.d, B.d), antes); A.m({ t: "guarda", rev: velho, d: copia }); await dorme(80); assert.equal(S.m.dentro.get(A.eu)!.ch.d.gold, A.d.gold); assert.equal(itens(S.m.dentro.get(A.eu)!.ch.d, S.m.dentro.get(B.eu)!.ch.d), antes);
  });
  await ok("troca fechada já está no disco: tomada puxada na hora não desfaz", async () => {
    await dorme(250); const db = new DatabaseSync(join(pasta, "b.db"), { readOnly: true }), le = (id: string) => JSON.parse((db.prepare("SELECT dados FROM bonecos WHERE id = ?").get(id) as { dados: string }).dados) as CharacterData;
    const a = le(A.eu), b = le(B.eu); db.close(); assert.equal(a.gold, A.d.gold); assert.equal(b.gold, B.d.gold); assert.equal(itens(a, b), itens(A.d, B.d));
  });
  await ok("balcão: só quem está perto vê, e sem o livro de vendas", async () => { A.m({ t: "barraca.ve", id: "ninguem" }); await dorme(80); assert.equal((A.l.filter((q) => q.t === "barraca").pop() as { b: unknown }).b, null); });
  await ok("personagem de outro nome ou torto não entra", async () => { const g = S.m.dentro.get(B.eu)!.ch.d.gold; B.m({ t: "guarda", rev: B.rev, d: { ...B.d, name: "Baltasar" } }); B.m({ t: "guarda", rev: B.rev, d: { ...B.d, gold: -5 } }); B.m({ t: "guarda", rev: B.rev, d: { lixo: 1 } } as Record<string, unknown>); await dorme(80); assert.equal(S.m.dentro.get(B.eu)!.ch.d.gold, g); assert.equal(B.fechou, 0); });
  await ok("servidor cai no meio: tudo volta como estava, inclusive a mercadoria do balcão", async () => {
    await B.ate(() => B.d.inv.length > 1, "ter o que vender"); const it = B.d.inv[0].item; B.soc({ t: "barraca.abre", nome: "Coisas da Íris", itens: [{ uid: it.uid, preco: 10 }] }); await A.ate(() => A.gente.get(B.eu)?.banca === "Coisas da Íris", "a barraca aparece"); S.m.salva();
    const T = await abre(op({ banco: join(pasta, "b.db") })); // outro servidor lê o mesmo arquivo, sem o primeiro ter se despedido
    const a = await new Cli(T.porta).abre(), b = await new Cli(T.porta).abre(); for (const [c, l] of [[a, "conta.a"], [b, "conta.b"]] as [Cli, string][]) { const r = await c.pede({ t: "conta.entra", login: l, senha: SENHA }, "conta", "erro"); await c.pede({ t: "boneco.entra", id: (r as { bonecos: { id: string }[] }).bonecos[0].id }, "dentro"); }
    assert.equal(itens(a.d, b.d), antes); assert.equal(a.d.gold + b.d.gold, A.d.gold + B.d.gold); await a.ate(() => a.vis?.guilda?.membros.length === 2, "a guilda continua"); a.fecha(), b.fecha(); await dorme(50); T.b.fecha = () => {}; await T.fecha();
  });
  await ok("a mesma conta não entra duas vezes", async () => { const c = await new Cli(S.porta).abre(), r = await c.pede({ t: "conta.entra", login: "conta.b", senha: SENHA }, "conta", "erro"); await c.pede({ t: "boneco.entra", id: (r as { bonecos: { id: string }[] }).bonecos[0].id }, "dentro"); await B.ate(() => B.l.some((m) => m.t === "fora"), "derrubar a primeira"); assert.equal([...S.m.dentro.values()].filter((e) => e.f.nome === "Íris").length, 1); assert.equal(itens(A.d, c.d), antes); c.fecha(); });
  await ok("apagou e outro usou o nome: o convite acha quem está no mundo, e o apagado some da central", async () => {
    const T = await abre(op({ banco: join(pasta, "nome.db") }));
    const a = await new Cli(T.porta).abre(), b = await new Cli(T.porta).abre(), d = await new Cli(T.porta).abre(); await a.joga("nome.a", "Repetido"); const velho = a.eu; a.m({ t: "boneco.sai" }); await a.ate(() => !T.m.dentro.has(velho), "sair");
    const fantasma = structuredClone(T.m.C.guarda().contas.find((q) => q.f.id === velho)!); assert.equal((await a.pede({ t: "boneco.apaga", id: velho, nome: "Repetido" }, "conta", "erro")).t, "conta"); assert.ok(!T.m.C.contas.has(velho), "o apagado ficou na central");
    await b.joga("nome.b", "Repetido"); await d.joga("nome.d", "Chamador"); d.soc({ t: "grupo.convida", nome: "Repetido" }); await b.ate(() => b.vis?.convites.length, "convite chegar em quem está no mundo");
    // o fantasma de antes do conserto: mesmo guardado, a procura prefere quem está aqui
    T.m.C.contas.delete(b.eu + "x"); const C = T.m.C, eu = C.contas.get(b.eu)!; C.contas.delete(b.eu), C.contas.set(velho, { f: { ...fantasma.f, online: false }, bolsa: null, amigos: new Map(), ignora: new Set(), guilda: null, falas: [] } as never), C.contas.set(b.eu, eu); assert.equal(C.acha("repetido")!.f.id, b.eu); C.esquece(velho); assert.ok(!C.contas.has(velho)); C.esquece(b.eu); assert.ok(C.contas.has(b.eu), "esqueceu quem está jogando");
    for (const q of [a, b, d]) q.fecha(); await T.fecha();
  });
  await ok("apagar pede o nome, e guilda segura", async () => { const c = await new Cli(S.porta).abre(); await c.conta("conta.d"); const r = (await c.pede({ t: "boneco.cria", nome: "Passageiro", cls: "bardo" }, "conta")) as { bonecos: { id: string }[] }; assert.equal((await c.pede({ t: "boneco.apaga", id: r.bonecos[0].id, nome: "Outro" }, "conta", "erro")).t, "erro"); assert.equal((await c.pede({ t: "boneco.apaga", id: A.eu, nome: "Baltasar" }, "conta", "erro")).t, "erro"); assert.equal(((await c.pede({ t: "boneco.apaga", id: r.bonecos[0].id, nome: "passageiro" }, "conta")) as { bonecos: unknown[] }).bonecos.length, 0); c.fecha(); });
  A.fecha(); await S.fecha();
  await ok("servidor fechado não aceita personagem do jogo", async () => { S = await abre(op({ banco: join(pasta, "c.db"), ensaio: false })); const c = await (await new Cli(S.porta).abre()).joga("conta.e", "Honesto"); c.guarda((d) => (d.gold = 1e9)); await c.ate(() => c.l.find((m) => m.t === "erro" && m.de === "guarda"), "recusa"); assert.ok(S.m.dentro.get(c.eu)!.ch.d.gold < 1e6); c.fecha(); await S.fecha(); });
  // ---- a luta e as ações, decididas aqui
  S = await abre(op({ banco: join(pasta, "luta.db"), ensaio: false }));
  const L = () => S.m.L!, J = (c: Cli) => L().jog.get(c.eu)!, G = await new Cli(S.porta).abre(), H = await new Cli(S.porta).abre();
  const faz2 = async (c: Cli, a: string, ...args: unknown[]) => { const k = ++pedido; c.m({ t: "faz", n: k, a, args }); return (await c.ate(() => c.l.find((q) => q.t === "feito" && (q as { n: number }).n === k), a) as unknown as { r: { ok: boolean; reason?: string } }).r; };
  let pedido = 0; const quer = (c: Cli, q: Quer) => c.m({ t: "quer", q }), dq = (c: Cli) => c.l.flatMap((m) => (m.t === "q" && m.q.d ? [m.q.d] : [])), ouro = (c: Cli) => dq(c).reduce((g, d) => d.gold ?? g, -1);
  const poe = async (c: Cli, x: number, z: number, pronto = true) => { J(c).W.moveTo(x, z); await dorme(130); if (pronto) quer(c, { k: "tudo" }), await dorme(130); }, vende = S.m.L!["chao"].gente.find(([id]) => PEOPLE[id]?.sells?.includes("pocao-vida-p"))!, item = "pocao-vida-p";
  await G.joga("luta.a", "Vanguarda"); await H.joga("luta.b", "Retaguarda", "mago"); assert.ok(vende, "ninguém vende poção");
  await ok("quem ainda carrega não é visto por monstro; pronto, recebe o mundo", async () => {
    const m = L().A.mobs.find((q) => !q.sim.hide && q.sim.tpl.speed && !q.sim.tpl.boss)!; await poe(G, m.x + 1, m.z, false); await dorme(600); assert.ok(!L().A.jogadores.includes(J(G).W)); assert.notEqual(m.dono, J(G).W);
    quer(G, { k: "tudo" }), quer(H, { k: "tudo" }); await G.ate(() => G.l.some((q) => q.t === "q" && q.q.chega?.some((b) => b.id === m.id)), "ver o monstro do lado"); assert.ok(L().A.jogadores.includes(J(G).W)); assert.ok(ouro(G) >= 0);
  });
  await ok("não atravessa nem salta: passo errado volta", async () => {
    await poe(G, vende[1] + 20, vende[2]); await dorme(150); const W = J(G).W, x = W.me.x, z = W.me.z; G.m({ t: "pisa", e: J(G).epoca, l: [[x + 5, z]] }); await dorme(250); assert.deepEqual([W.me.x, W.me.z], [x, z]);
    const e = J(G).epoca; G.m({ t: "pisa", e, l: Array.from({ length: 8 }, (_, i) => [x + i + 1, z]) }), G.m({ t: "pisa", e, l: Array.from({ length: 8 }, (_, i) => [x + i + 9, z]) }); await dorme(300); assert.ok(Math.abs(W.me.x - x) <= 2, "correu mais do que pode"); assert.ok(J(G).epoca > e);
  });
  // Altamonte ficava fora do limite de `ando` e o servidor derrubava quem entrava lá, por trapaça. Aqui se entra, se diz onde está, se anda e se mira em TODO mapa e andar
  await ok("em todos os mapas e masmorras dá pra entrar, andar e mirar, e ninguém vira trapaceiro", async () => {
    const lugares: [string, number, number][] = [...Object.entries(VOLTA).map(([m, [x, z]]): [string, number, number] => [m, x, z]), ...Object.entries(ZONAS).map(([m, l]): [string, number, number] => { const z = [...l].sort((a, b) => a.z - b.z)[0]; return [m, z.x, z.z]; }), ...FLOORS.filter((f) => f.id !== "prova").map((f): [string, number, number] => ["vale", ...(f.up as [number, number])])];
    const antes = S.b.alertas().length, W = J(H).W, ch = J(H).ch, ruins: string[] = []; let n = 0;
    for (const [mapa, x0, z0] of lugares) {
      let foi = false;
      for (let vez = 0; vez < 4 && !foi; vez++) { // monstro no caminho, tranco, atordoado: tenta de novo
        if (W.me.dead) W.respawn(x0, z0); ch.d.hp = ch.stats.hpMax; await poe(H, x0, z0); for (const m of [...L().A.mobs]) if (Math.max(Math.abs(m.x - W.me.x), Math.abs(m.z - W.me.z)) < 14) W.remove(m); /* bando em cima atordoa e tapa o caminho: aqui se prova o chão, não a luta */ W.st = {}; W.stop(); const [x, z] = [W.me.x, W.me.z], v = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]].slice(vez).map(([a, b]): [number, number] => [x + a, z + b]).find(([a, b]) => W.free(a, b) && !W.map.portal?.(a, b)); if (!v) continue;
        for (let k = 0; k < 8; k++) H.m({ t: "ando", mapa, x: x + 0.25, z, lado: 0, anda: true, golpe: 0, montaria: null, lugar: mapa, cidade: false, hp: 1, mp: 1 });
        H.m({ t: "pisa", e: J(H).epoca, l: [v] }), quer(H, { k: "cast", id: "nada", x: v[0], z: v[1] }); for (let k = 0; k < 12 && !foi; k++) await dorme(40), (foi = W.me.x !== x || W.me.z !== z);
        assert.ok(!H.fechou, `${mapa} ${x},${z}: o servidor derrubou`);
      }
      foi ? n++ : ruins.push(`${mapa} ${x0},${z0}`);
    }
    assert.ok(!ruins.length, `não andou em: ${ruins.join("; ")}`); assert.equal(S.b.alertas().length, antes, "alguém honesto virou trapaceiro"); await poe(H, vende[1] + 1, vende[2] + 2);
  });
  await ok("tela engasgada numa luta de chefe vai pro diário, sem encher ele", async () => {
    const era = console.log, l: string[] = []; console.log = (...q: unknown[]) => void l.push(q.join(" "));
    try { for (let k = 0; k < 20; k++) H.m({ t: "tranco", ms: 480, jogo: 12, chefe: "coveiro-mor", ev: "mark:Cova aberta\nTrapaça: falso", prog: 1, obj: 9, nivel: 2, fps: 40, placa: "Placa X" }); await dorme(300); } finally { console.log = era; }
    assert.equal(l.filter((q) => q.startsWith("Tela engasgou: Retaguarda, coveiro-mor: 480 ms")).length, 12); assert.ok(l.every((q) => !q.includes("\n"))); assert.ok(!H.fechou);
  });
  await ok("loja: longe não compra, sem ouro não compra, e o ouro é o do servidor", async () => {
    await poe(G, vende[1] + 12, vende[2]); assert.equal((await faz2(G, "compra", vende[0], item, 1)).ok, false); await poe(G, vende[1] + 1, vende[2] + 1); J(G).ch.d.gold = 500;
    const custo = precoCompra(item, vende[0]); assert.equal((await faz2(G, "compra", vende[0], item, 2)).ok, true); assert.equal(J(G).ch.d.gold, 500 - custo * 2); assert.equal(ouro(G), 500 - custo * 2, "o jogo ficou sabendo antes da resposta");
    for (const q of [200, -1, 0.5, 1e9]) assert.equal((await faz2(G, "compra", vende[0], item, q)).ok, false); assert.equal((await faz2(G, "compra", vende[0], "espada-inventada", 1)).ok, false); assert.equal((await faz2(G, "constructor")).ok, false); assert.equal(J(G).ch.d.gold, 500 - custo * 2);
  });
  await ok("recompra: o que vendeu volta pelo mesmo preço, uma vez só, e só as últimas", async () => {
    const ch = J(G).ch, npc = vende[0]; assert.ok(PEOPLE[npc].buys); await poe(G, vende[1] + 1, vende[2] + 1); const era = structuredClone(ch.d.inv); ch.d.inv = [], ch.d.vendidos = []; ch.d.gold = 100;
    const bota = { uid: "bt1", tpl: "feet-couro10", qty: 1, grade: "heroico" as const, mods: [{ stat: "def" as const, value: 4 }], sockets: 0, refine: 3 }; ch.pickUp(structuredClone(bota)); assert.equal((await faz2(G, "vende", npc, "bt1")).ok, true); const recebeu = ch.d.gold - 100; assert.ok(recebeu > 0 && !ch.d.inv.length);
    ch.d.gold = recebeu - 1; assert.match((await faz2(G, "recompra", npc, "bt1")).reason!, /Ouro/); ch.d.gold = recebeu; await poe(G, vende[1] + 12, vende[2]); assert.equal((await faz2(G, "recompra", npc, "bt1")).ok, false); await poe(G, vende[1] + 1, vende[2] + 1);
    while (ch.pickUp({ uid: ch.uid(), tpl: "adagas-bronze", qty: 1, grade: "comum", mods: [], sockets: 0, refine: 0 }) === 0); assert.match((await faz2(G, "recompra", npc, "bt1")).reason!, /cheia/); assert.equal(ch.d.gold, recebeu); ch.d.inv = [];
    assert.equal((await faz2(G, "recompra", npc, "bt1")).ok, true); assert.equal(ch.d.gold, 0); assert.deepEqual(ch.d.inv[0].item, bota); assert.equal((await faz2(G, "recompra", npc, "bt1")).ok, false); assert.equal(ch.d.inv.length, 1);
    ch.d.inv = []; ch.d.vendidos = Array.from({ length: RECOMPRA }, (_, k) => ({ it: { ...structuredClone(bota), uid: "a" + k }, preco: 5 })); for (let k = 0; k < 2; k++) ch.pickUp({ ...structuredClone(bota), uid: "v" + k }), await faz2(G, "vende", npc, "v" + k); assert.deepEqual(ch.d.vendidos!.slice(0, 3).map((q) => q.it.uid), ["v1", "v0", "a0"]); await dorme(700); assert.equal(dq(G).filter((d) => d.vendidos).pop()!.vendidos!.length, RECOMPRA);
    // em lote: paga a soma, ignora repetido e inventado, e longe não vende
    ch.d.inv = [], (ch.d.vendidos = []), (ch.d.gold = 0); for (let k = 0; k < 5; k++) ch.pickUp({ ...structuredClone(bota), uid: "l" + k }); await poe(G, vende[1] + 12, vende[2]); assert.equal((await faz2(G, "vendeLote", npc, "l0,l1")).ok, false); assert.equal(ch.d.inv.length, 5); await poe(G, vende[1] + 1, vende[2] + 1);
    const lote = (await faz2(G, "vendeLote", npc, "l0,l1,l1,nada,l3")) as Resposta & { n?: number }; assert.equal(lote.n, 3); assert.equal(ch.d.gold, recebeu * 3); assert.deepEqual(ch.d.inv.map((q) => q.item.uid).sort(), ["l2", "l4"]); assert.equal((await faz2(G, "vendeLote", npc, "l0")).ok, false); assert.equal((await faz2(G, "vendeLote", npc, 5)).ok, false); assert.equal((await faz2(G, "recompra", npc, "l3")).ok, true); assert.equal(ch.d.gold, recebeu * 2); ch.d.inv = era, (ch.d.vendidos = []), (ch.d.gold = 500), L().refaz(G.eu);
  });
  await ok("ficha: ponto que não tem não se gasta, mochila igual dos dois lados", async () => {
    const ch = J(G).ch, tinha = ch.d.points, era = ch.d.alloc.for; for (let k = 0; k < tinha + 3; k++) await faz2(G, "atributo", "for"); assert.ok(ch.d.points >= 0 && ch.d.alloc.for - era <= tinha, "ganhou ponto de graça");
    await faz2(G, "arruma"); assert.equal(JSON.stringify(dq(G).filter((d) => d.inv).pop()!.inv), JSON.stringify(ch.d.inv));
  });
  await ok("no meio da troca a mochila fica quieta", async () => {
    await dorme(2100); await poe(H, vende[1] + 1, vende[2] + 2); await dorme(400); G.soc({ t: "troca.pede", id: H.eu } as Pedido); await H.aceita("troca"); await G.ate(() => S.m.C.trocando(G.eu), "troca aberta");
    const uid = J(G).ch.d.inv[0].item.uid; assert.match((await faz2(G, "joga", uid)).reason!, /troca/); assert.ok(J(G).ch.d.inv.some((e) => e.item.uid === uid)); G.soc({ t: "troca.cancela" } as Pedido); await G.ate(() => !S.m.C.trocando(G.eu), "troca fechada");
  });
  await ok("troca de verdade, com a pausa: põe, trava, confirma, e cada um fica com o que recebeu", async () => {
    const dá = J(G).ch.d.inv.find((e) => !ITEM_TPL[e.item.tpl].slot)!.item, tinha = J(H).ch.count(dá.tpl), n = dá.qty; await H.ate(() => !H.vis?.convites.length && !H.vis?.troca, "mesa limpa"); G.soc({ t: "troca.pede", id: H.eu } as Pedido); await H.aceita("troca"); await G.ate(() => S.m.C.trocando(G.eu), "troca aberta"); G.soc({ t: "troca.poe", uid: dá.uid } as Pedido); await H.ate(() => H.vis?.troca?.dele.itens.length, "item na mesa");
    assert.ok(H.vis!.troca!.espera > 0); await dorme(2200); for (const c of [G, H]) c.soc({ t: "troca.trava" } as Pedido); await G.ate(() => G.vis?.troca?.dele.travou, "travar"); for (const c of [G, H]) c.soc({ t: "troca.confirma" } as Pedido); await G.ate(() => !S.m.C.trocando(G.eu), "fechar"); assert.equal(J(H).ch.count(dá.tpl), tinha + n);
  });
  await ok("morador que passeia atende onde estiver: o Anselmo aceita a missão longe do posto dele", async () => {
    const [, x, z] = L()["chao"].gente.find(([id]) => id === "anselmo")!; J(G).ch.d.quests = {}; await poe(G, x + 13, z - 6); const cedo = await faz2(G, "missao", "anselmo"); assert.equal(cedo.ok, false); assert.match(cedo.reason ?? "", /nível 2/); J(G).ch.d.level = 2; const r = await faz2(G, "missao", "anselmo"); assert.ok(r.ok, r.reason); await poe(G, x + 30, z); assert.equal((await faz2(G, "missao", "anselmo")).ok, false); await poe(G, vende[1] + 1, vende[2] + 1);
  });
  await ok("Pedra de Retorno: só marca de perto, e o Retorno leva pra lá com a espera guardada", async () => {
    const p = PEDRAS.find((q) => q.id === "estrada")!; assert.equal((await faz2(G, "marca", "estrada")).ok, false); assert.equal((await faz2(G, "marca", "inventada")).ok, false); const [x0, z0] = [J(G).W.me.x, J(G).W.me.z]; await poe(G, ...p.volta); assert.ok((await faz2(G, "marca", "estrada")).ok); await poe(G, x0, z0);
    const W = J(G).W; W.combatT = 0; W.cast("retorno"); assert.equal(W.chan?.id, "retorno"); W.chan!.t = 7.9; await dorme(400); assert.ok(Math.max(Math.abs(W.me.x - p.volta[0]), Math.abs(W.me.z - p.volta[1])) <= 2, `${W.me.x} ${W.me.z}`); assert.ok(W.cds.retorno > 590 && J(G).ch.d.retornou); await poe(G, x0, z0);
  });
  await ok("Chamar Montaria pela rede: na rua ela vem e vai, e em masmorra não entra", async () => {
    const W = J(G).W, [x0, z0] = [W.me.x, W.me.z], f = FLOORS.find((q) => q.id === "mina-1")!; J(G).ch.d.skills.montar = 1; J(G).ch.d.montarias = ["monta-baio"]; await poe(G, ...PEDRAS.find((q) => q.id === "estrada")!.volta); W.combatT = 0;
    G.m({ t: "quer", q: { k: "cast", id: "montar" } }); for (let i = 0; i < 30 && !W.montado; i++) await dorme(100); assert.equal(W.montado?.id, "monta-baio"); G.m({ t: "quer", q: { k: "cast", id: "montar" } }); for (let i = 0; i < 20 && W.montado; i++) await dorme(100); assert.ok(!W.montado);
    const vao = [...f.open.keys()].map((i) => [f.ox + (i % FS), f.oz + Math.floor(i / FS)]).find(([x, z], i) => f.open[i] === 1 && Math.max(Math.abs(x - f.up[0]), Math.abs(z - f.up[1])) === 4)!; await poe(G, vao[0], vao[1]); assert.equal(floorAt(W.me.x, W.me.z) >= 0, true); assert.equal(W.podeMontar, false); W.combatT = 0; G.m({ t: "quer", q: { k: "monta" } }); await dorme(1600); assert.ok(!W.montado && !W.montando); await poe(G, x0, z0);
  });
  await ok("Descansar: andar ou atacar levanta na hora", async () => {
    const W = J(G).W, faz = () => (J(G).W.chan as { id: string } | null)?.id ?? null, [x0, z0] = [W.me.x, W.me.z], senta = async () => { W.bleed = []; W.hurts = []; W.combatT = 0; W.target = null; W.gcd = 0; J(G).ch.d.skills.descansar = 1; G.m({ t: "quer", q: { k: "cast", id: "descansar" } }); for (let i = 0; i < 20 && faz() !== "descansar"; i++) await dorme(50); assert.equal(faz(), "descansar"); };
    await poe(G, ...PEDRAS.find((q) => q.id === "estrada")!.volta); await senta(); const [x, z] = [W.me.x, W.me.z], [a, b] = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => W.free(x + a, z + b))!;
    G.m({ t: "pisa", e: J(G).epoca, l: [[x + a, z + b]] }); for (let i = 0; i < 20 && faz(); i++) await dorme(50); assert.equal(faz(), null, "andou e continuou sentado"); assert.deepEqual([W.me.x, W.me.z], [x + a, z + b]);
    // pediu pra sentar ainda dando o último passo: primeiro chega, depois senta
    await dorme(400); G.m({ t: "pisa", e: J(G).epoca, l: [[x, z]] }); await senta(); await dorme(300); assert.equal(faz(), "descansar"); await poe(G, x0, z0); W.stopChan();
  });
  await ok("largar no chão pela rede: o outro vê a sacolinha e pega", async () => {
    const [x0, z0] = [J(G).W.me.x, J(G).W.me.z], em = PEDRAS.find((q) => q.id === "estrada")!.volta; await poe(G, em[0], em[1]); await poe(H, em[0] + 1, em[1]); J(G).ch.d.inv = [{ item: { uid: "sol1", tpl: "pocao-vida-p", qty: 3 }, x: 0, y: 0 }] as never; const tinha = J(H).ch.count("pocao-vida-p"); H.l.length = 0;
    assert.ok((await faz2(G, "joga", "sol1")).ok); await H.ate(() => H.l.some((m) => m.t === "q" && m.q.corpos?.some((c) => c.chao && c.meu && c.itens.length)), "a sacolinha chegou no outro"); const c = L().A.corpses.find((q) => q.chao)!;
    H.m({ t: "quer", q: { k: "pega", c: c.id, q: "all" } }); for (let i = 0; i < 20 && J(H).ch.count("pocao-vida-p") === tinha; i++) await dorme(50); assert.equal(J(H).ch.count("pocao-vida-p"), tinha + 3); assert.equal((await faz2(G, "joga", "sol1")).ok, false); void x0, void z0;
  });
  await ok("grifo: o Posto da Estrada pelo nível, sem nunca ter ido", async () => {
    const [, x, z] = L()["chao"].gente.find(([id]) => id === "isaura")!, d = J(G).ch.d, era = [d.level, d.viu] as const; await poe(G, x, z + 2); d.gold = 9999; d.viu = []; d.level = 11; assert.match(((await faz2(G, "viaja", "isaura", "estrada", true)) as { reason?: string }).reason ?? "", /nível 12/); d.level = 12; J(G).W.combatT = 0; assert.equal((await faz2(G, "viaja", "isaura", "morro", true)).ok, false, "as outras ainda pedem visita"); assert.ok((await faz2(G, "viaja", "isaura", "estrada", true)).ok); (d.level = era[0]), (d.viu = era[1]);
  });
  await ok("item citado na conversa: quem ouve recebe a ficha de verdade, e item que não é seu não vai", async () => {
    const d = J(G).ch.d, it = Object.values(d.equip)[0]!, c = citado(it); G.l.length = H.l.length = 0; G.soc({ t: "fala", canal: "geral", texto: `Olhem ${c} e ‹Coroa do Rei +15›`, itens: [it.uid, "inventado"] });
    const a = (await H.ate(() => H.l.find((m) => m.t === "aviso" && m.a.t === "texto" && m.a.texto.includes("Olhem")), "a fala")) as { a: { texto: string; itens?: { uid: string; tpl: string }[] } }; assert.ok(a.a.texto.includes(c)); assert.deepEqual(a.a.itens?.map((q) => q.uid), [it.uid]); assert.equal(a.a.itens![0].tpl, it.tpl);
    H.l.length = 0; G.soc({ t: "fala", canal: "geral", texto: "sem item", itens: ["x"] }); const b = (await H.ate(() => H.l.find((m) => m.t === "aviso" && m.a.t === "texto" && m.a.texto === "sem item"), "a outra")) as { a: { itens?: unknown } }; assert.equal(b.a.itens, undefined);
  });
  await ok("pousou do grifo: os passos valem na hora, e a pedra, a loja e a missão enxergam a pessoa onde ela está", async () => {
    // logo depois do voo da prova de cima: o servidor pôs no destino e espera a tela. A tela que não avisa ("tudo") também tem que funcionar
    await dorme(200); const W = J(G).W, pd = PEDRAS.find((q) => q.id === "estrada")!; assert.ok(J(G).dorme, "ainda esperando a tela"); let e = J(G).epoca; const x0 = W.me.x, z0 = W.me.z;
    const lado = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).find(([i, j]) => W.cabe(x0 + i, z0 + j))!; G.m({ t: "pisa", e, l: [[x0 + lado[0], z0 + lado[1]]] }); await dorme(500);
    assert.equal(J(G).dorme, 0, "o passo não acordou"); assert.deepEqual([W.me.x, W.me.z], [x0 + lado[0], z0 + lado[1]], "o passo não valeu");
    // longe da pedra: recusa, e a resposta já vem com o lugar certo. Perto: marca
    e = J(G).epoca; assert.match((await faz2(G, "marca", "estrada")).reason ?? "", /perto/); assert.ok(J(G).epoca > e, "não acertou o lugar"); await poe(G, pd.volta[0], pd.volta[1]); assert.ok((await faz2(G, "marca", "estrada")).ok); J(G).ch.d.lar = undefined;
  });
  await ok("montaria: quem já tinha aprende a chamar ao entrar; vem andando, e em luta espera a luta acabar", async () => {
    const em = PEDRAS.find((q) => q.id === "estrada")!.volta; let K = await new Cli(S.porta).abre(); await K.joga("luta.k", "Cavalariça"); const d = J(K).ch.d;
    d.level = 19, (d.montarias = ["monta-baio"]), delete d.skills.montar, delete d.skills.retorno, (d.bar = d.bar.map((r) => (r === "s:montar" || r === "s:retorno" ? null : r))); await poe(K, em[0], em[1]); K.fecha(); await dorme(400);
    K = await new Cli(S.porta).abre(); await K.entra("luta.k"); assert.ok(K.d.skills.montar && K.d.skills.retorno, "não aprendeu ao entrar"); assert.ok(K.d.bar.includes("s:montar")); await poe(K, em[0], em[1]); const w = J(K).W; w.combatT = 0;
    quer(K, { k: "cast", id: "montar" }); await dorme(200); assert.ok(w.montando); const l = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).find(([i, j]) => w.cabe(w.me.x + i, w.me.z + j))!; K.m({ t: "pisa", e: J(K).epoca, l: [[w.me.x + l[0], w.me.z + l[1]]] }); await dorme(1500); assert.equal(w.montado?.id, "monta-baio", "andar mandou ela embora");
    quer(K, { k: "apeia" }); await dorme(150); assert.ok(!w.montado); w.combatT = 1.2; quer(K, { k: "monta" }); await dorme(300); assert.ok(!w.montando); await dorme(3200); assert.ok(w.montado, "não veio depois da luta"); J(K).ch.d.level = 1; K.fecha();
  });
  await ok("postura do Guerreiro pela rede: troca, conta pra quem joga, espera 3 segundos, recusa besteira, e volta ao entrar de novo", async () => {
    let K = await new Cli(S.porta).abre(); await K.entra("luta.k"); const M = () => J(K).W.mec, de = K.l.length; assert.equal(M().postura, "ofensiva"); quer(K, { k: "tudo" }); quer(K, { k: "postura", p: "defensiva" }); await K.ate(() => M().postura === "defensiva", "a troca"); await K.ate(() => K.l.slice(de).some((m) => JSON.stringify(m).includes('"postura":"defensiva"')), "o jogo saber da postura");
    quer(K, { k: "postura", p: "oportunista" }); await dorme(250); assert.equal(M().postura, "defensiva", "trocou antes da hora"); M().trocaT = 0; quer(K, { k: "postura", p: "voadora" as never }); await dorme(250); assert.equal(M().postura, "defensiva"); K.fecha(); await dorme(400);
    K = await new Cli(S.porta).abre(); await K.entra("luta.k"); assert.equal(J(K).W.mec.postura, "defensiva", "esqueceu a postura"); K.fecha();
  });
  await ok("duelo pela rede: convite, contagem, golpe, fim, e ninguém perde nada", async () => {
    const em = PEDRAS.find((q) => q.id === "estrada")!.volta, a = J(G), b = J(H); await poe(G, em[0], em[1]); await poe(H, em[0] + 2, em[1]); for (const q of [a, b]) (q.W.combatT = 0), (q.ch.d.hp = q.ch.stats.hpMax), q.W.stopChan(); const xp = [a.ch.d.xp, b.ch.d.xp]; G.l.length = H.l.length = 0;
    G.soc({ t: "duelo.pede", id: H.eu }); await H.aceita("duelo"); await G.ate(() => a.W.duelo, "duelo começou"); assert.equal(a.W.rivais.length, 0, "na contagem ninguém bate"); await G.ate(() => a.W.rivais.length === 1, "valendo"); assert.ok(a.W.target?.gente === b.W);
    const vulto = () => H.l.flatMap((m) => (m.t === "q" ? m.q.chega ?? [] : [])).find((q) => q.de === "jogador"); await H.ate(vulto, "o rival chega como alvo"); assert.equal((vulto()!.dif as { name: string }).name, a.ch.d.name); H.m({ t: "quer", q: { k: "alvo", id: vulto()!.id } }); b.ch.stats.acc = 9999; b.W.cds = {}; b.ch.d.mp = 999; H.m({ t: "quer", q: { k: "cast", id: "centelha" } });
    a.ch.d.hp = 2; await G.ate(() => !a.W.duelo, "acabou"); assert.ok(!a.W.me.dead && a.ch.d.hp >= a.ch.stats.hpMax * 0.25); assert.deepEqual([a.ch.d.xp, b.ch.d.xp], xp); assert.equal(b.ch.d.feitos?.v, 1); await G.ate(() => G.l.some((m) => m.t === "q" && m.q.ev?.some((e) => e.k === "duelo" && e.fase === "perdeu")), "aviso de quem perdeu"); await H.ate(() => H.l.some((m) => m.t === "q" && m.q.ev?.some((e) => e.k === "duelo" && e.fase === "venceu")), "aviso de quem venceu");
    G.soc({ t: "duelo.desiste" }); await dorme(100); await poe(G, vende[1] + 1, vende[2] + 1);
  });
  await ok("um vê o que o outro faz: habilidade, reforço ligado, e nada disso de quem está longe", async () => {
    await poe(H, vende[1] + 2, vende[2] + 2); await dorme(200); const de = (c: Cli) => c.l.flatMap((m) => (m.t === "q" ? (m.q.ev ?? []).filter((e) => e.k === "deoutro") : [])) as { de: string; e?: { k: string; id: string }; estado?: { b: string[] } | null }[]; await G.ate(() => de(G).some((e) => e.de === H.eu && e.estado), "estado do outro");
    G.l.length = 0; J(H).W.cds = {}, J(H).W.gcd = 0, (J(H).ch.d.mp = 9999); const s = classSkills("mago").find((q) => q.kind === "buff" && J(H).ch.skillLv(q.id))?.id ?? "centelha"; if (s === "centelha") J(H).W.buffs.push({ id: "foco", name: "Foco", t: 9, max: 9, v: 1 }), J(H).W.events.push({ k: "spell", id: "centelha", tiles: [[1, 1]] }); else J(H).W.cast(s);
    await G.ate(() => de(G).some((e) => e.de === H.eu && e.e?.k === "spell"), "habilidade do outro"); await G.ate(() => de(G).some((e) => e.estado?.b.length), "reforço do outro"); await poe(H, vende[1] + 80, vende[2]); await G.ate(() => de(G).some((e) => e.de === H.eu && e.estado === null), "saiu de vista"); await poe(H, vende[1] + 2, vende[2] + 2);
  });
  await ok("sair e entrar: o mesmo lugar, mesmo muito tempo depois", async () => {
    const c = await (await new Cli(S.porta).abre()).joga("luta.c", "Andarilho"); await poe(c, vende[1] + 5, vende[2] + 4); const era = [J(c).W.me.x, J(c).W.me.z], id = c.eu; c.fecha(); for (let i = 0; i < 40 && S.m.dentro.has(id); i++) await dorme(100); const d = await new Cli(S.porta).abre(); await d.entra("luta.c"); assert.deepEqual([J(d).W.me.x, J(d).W.me.z], era); d.fecha(); await dorme(100);
  });
  await ok("ninguém se passa por GM: o nome é recusado na criação", () => { for (const n of ["GMfalso", "Gmteste", "gmdono"]) assert.match(S.m.cria(S.m.dentro.get(G.eu)!.conta, n, "mago") ?? "", /reservado/); });
  await ok("ranking: todo mundo entra, na ordem, e chefe conta pra quem lutou", async () => {
    J(H).ch.d.level = 12; J(H).ch.d.feitos = { a: 3, c: 0 }; S.m["rank"] = null; G.m({ t: "ranking" }); const r = (await G.ate(() => G.l.find((m) => m.t === "ranking"), "ranking")) as { r: { gente: { nome: string; nv: number; on: boolean; a: number }[]; guildas: unknown[] } }; assert.equal(r.r.gente[0].nome, "Retaguarda"); assert.ok(r.r.gente[0].on && r.r.gente[0].a === 3); assert.ok(r.r.gente.some((q) => q.nome === "Andarilho" && !q.on), "quem saiu também conta"); assert.ok(r.r.gente.every((q, i, l) => !i || l[i - 1].nv >= q.nv));
    J(H).ch.d.gm = true; S.m["rank"] = null; { const de = G.l.length; G.m({ t: "ranking" }); const r2 = (await G.ate(() => G.l.slice(de).find((m) => m.t === "ranking"), "ranking sem o GM")) as { r: { gente: { nome: string }[] } }; assert.ok(!r2.r.gente.some((q) => q.nome === "Retaguarda"), "personagem de teste do dono entrou no ranking"); } delete J(H).ch.d.gm; S.m["rank"] = null;
    const m = L().A.mobs.find((q) => q.sim.tpl.boss)!, era = J(G).ch.d.feitos?.c ?? 0; for (const c of [G, H]) J(c).W.moveTo(m.x + 1, m.z + 1), (J(c).dorme = 0), L().A.jogadores.includes(J(c).W) || L().A.entra(J(c).W); m.deu = new Map([[G.eu, 5], [H.eu, 9]]); J(H).W.bury(m); await dorme(200); assert.equal(J(G).ch.d.feitos!.c, era + 1); assert.equal(J(H).ch.d.feitos!.c, 1); await poe(G, vende[1] + 1, vende[2] + 1); await poe(H, vende[1] + 2, vende[2] + 2);
  });
  await ok("grupo: um sabe onde o outro está, do outro lado do mundo", async () => {
    G.soc({ t: "grupo.convida", nome: "Retaguarda" } as Pedido); await H.aceita("grupo"); await G.ate(() => G.vis?.grupo?.membros.length === 2, "grupo"); await poe(H, vende[1] + 300, vende[2]); const x = J(H).W.me.x; await G.ate(() => G.l.some((m) => m.t === "grupo" && m.l.some((q) => q.id === H.eu && Math.abs(q.x - x) <= 1)), "lugar do outro", 4000); H.soc({ t: "grupo.sai" } as Pedido); await poe(H, vende[1] + 2, vende[2] + 2);
  });
  await ok("colhe: a erva é do servidor, e o recurso chega no saco", async () => {
    assert.ok(L().A.jaz.pontos.length > 200, "faltam pontos de coleta"); const p = L().A.jaz.pontos.find((q) => q.of === "ervas" && q.tier === "cru" && !L().A.mobs.some((m) => Math.hypot(m.x - q.x, m.z - q.z) < 14))!, r = () => Object.values(J(G).ch.d.rec ?? {}).reduce((a, b) => a + b, 0), era = r();
    await poe(G, p.x + 6, p.z); quer(G, { k: "colhe", p: p.id }); await dorme(300); assert.equal(J(G).W.chan, null, "colheu de longe"); await poe(G, p.x + 1, p.z); quer(G, { k: "colhe", p: p.id }); await dorme(200); assert.equal(J(G).W.chan, null, "colheu sem ferramenta"); J(G).ch.d.ferr = { ervas: 1 };
    quer(G, { k: "colhe", p: p.id }); await G.ate(() => dq(G).some((d) => Object.keys(d.rec ?? {}).length), "colher", 9000); assert.ok(r() > era); assert.ok(G.l.some((q) => q.t === "q" && q.q.pontos?.some((k) => k[0] === p.id)));
  });
  await ok("só marcado: o servidor guarda, não dá golpe automático, e atacar volta ao normal", async () => {
    const j = J(G), W = j.W, m = W.A.mobs.find((q) => q.sim.state !== "dead" && !q.sim.tpl.boss && !q.sim.hide && !q.gente && q.sim.level < 6)!, vago = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).find(([a, b]) => W.cabe(m.x + a, m.z + b))!, sai = [W.me.x, W.me.z] as const; j.ch.d.hp = j.ch.stats.hpMax; await poe(G, m.x + vago[0], m.z + vago[1]); m.sim.hp = m.sim.stats.hpMax = 1e6;
    const vivo = () => void ((m.stun = 9), (j.ch.d.hp = j.ch.stats.hpMax)); quer(G, { k: "alvo", id: m.id, so: true }); await dorme(120); assert.equal(W.target, m); assert.ok(W.manso); for (let i = 0; i < 15; i++) vivo(), await dorme(100); assert.equal(m.sim.hp, 1e6, "bateu sozinho");
    quer(G, { k: "manso", v: false }); await dorme(100); assert.ok(!W.manso); for (let i = 0; i < 80 && m.sim.hp === 1e6; i++) vivo(), await dorme(100); /* com a máquina ocupada, dois segundos e meio não bastavam */ assert.ok(m.sim.hp < 1e6, "não voltou a bater"); quer(G, { k: "alvo", id: null }); W.remove(m); await poe(G, sai[0], sai[1]);
  });
  await ok("pedido demais: responde, e manda a ficha certa", async () => { const l = await Promise.all(Array.from({ length: 70 }, (_, i) => faz2(G, "barra", 0, i % 2 ? null : "i:" + item))); assert.ok(l.some((r) => /Devagar/.test(r.reason ?? ""))); await dorme(2500); assert.equal(JSON.stringify(dq(G).filter((d) => d.bar).pop()!.bar), JSON.stringify(J(G).ch.d.bar)); });
  await ok("desmanche e conquistas: martelo vem em caixa, peça vira material, título aparece pra quem está perto, e ninguém pega prêmio que não ganhou", async () => {
    const ch = J(G).ch, era = structuredClone(ch.d.inv), ferreiro = L()["chao"].gente.find(([id]) => PEOPLE[id]?.sells?.includes("martelo-desmanche"))!; ch.d.inv = [], ch.d.gold = 5000, ch.d.rec = {}; const peca = (uid: string) => ch.pickUp({ uid, tpl: "feet-couro10", qty: 1, grade: "raro", mods: [], sockets: 0, refine: 0 });
    peca("x1"), peca("x2"); await poe(G, ferreiro[1] + 30, ferreiro[2]); assert.equal((await faz2(G, "desmancha", ferreiro[0], "x1")).ok, false, "de longe, sem martelo");
    await poe(G, ferreiro[1] + 1, ferreiro[2]); J(G).andar = ferreiro[3] as never; assert.equal((await faz2(G, "compra", ferreiro[0], "martelo-desmanche", 1)).ok, true); assert.equal(ch.count("martelo-desmanche"), 50); assert.equal(ch.d.gold, 5000 - 50 * precoCompra("martelo-desmanche", ferreiro[0]));
    assert.equal(((await faz2(G, "desmancha", ferreiro[0], "x1")) as Resposta).n, 1); assert.equal(ch.count("martelo-desmanche"), 50, "no ferreiro é de graça"); await poe(G, vende[1] + 1, vende[2] + 1); const r = (await faz2(G, "desmancha", "", "x2,x2,nada")) as Resposta; assert.equal(r.n, 1); assert.equal(ch.count("martelo-desmanche"), 49); assert.ok(Object.keys(ch.d.rec!).length);
    assert.equal((await faz2(G, "titulo", "lobos")).ok, false); assert.equal((await faz2(G, "premio", "lobos")).ok, false); (ch.d.cont ??= {}).lobos = 100; await poe(H, vende[1] + 2, vende[2] + 2); assert.equal((await faz2(G, "titulo", "lobos")).ok, true); await H.ate(() => H.gente.get(G.eu)?.titulo === "Pele de Lobo", "ver o título do outro");
    const ouroAntes = ch.d.gold; assert.equal((await faz2(G, "premio", "lobos")).ok, true); assert.equal((await faz2(G, "premio", "lobos")).ok, false); assert.equal(ch.d.gold, ouroAntes + 60); const b = ch.d.inv.find((e) => e.item.tpl === "bolsa-bronze")!.item.uid; const v = (await faz2(G, "abre", b)) as Resposta; assert.ok(v.ok && (v.veio as unknown[]).length); assert.equal((await faz2(G, "abre", b)).ok, false);
    assert.equal((await faz2(G, "titulo", null)).ok, true); await H.ate(() => !H.gente.get(G.eu)?.titulo, "o título sair"); { const f = FANTASIAS[0], era = f.presente; f.presente = [0, Infinity]; try { assert.equal((await faz2(G, "fantasia", "natal")).ok, false); assert.equal((await faz2(G, "presente", "natal")).ok, true); assert.equal((await faz2(G, "fantasia", "natal")).ok, true); } finally { f.presente = era; } await H.ate(() => H.gente.get(G.eu)?.fant === "natal", "a fantasia chegar no vizinho"); assert.equal((await faz2(G, "fantasia", null)).ok, true); await H.ate(() => !H.gente.get(G.eu)?.fant, "a fantasia sair"); } ch.d.inv = era, (ch.d.gold = 500), L().refaz(G.eu);
  });
  await ok("missão inteira com personagem recém-criado: pede, aceita, derruba, entrega e recebe", async () => {
    const M = await (await new Cli(S.porta).abre()).joga("missionario", "Novato"), dono = S.m.L!["chao"].gente.filter(([id]) => PEOPLE[id]?.quest?.monster).sort((a, b) => PEOPLE[a[0]].quest!.xp - PEOPLE[b[0]].quest!.xp)[0], q = PEOPLE[dono[0]].quest!; await poe(M, dono[1] + 1, dono[2]); J(M).andar = dono[3] as never; await dorme(2100);
    assert.equal((await faz2(M, "missao", dono[0])).ok, true, "não aceitou"); assert.deepEqual(J(M).ch.d.quests![q.id], { n: 0, done: false }); await M.ate(() => dq(M).some((d) => d.quests?.[q.id]), "o jogo saber da missão"); assert.equal((await faz2(M, "missao", dono[0])).ok, false, "entregou sem fazer");
    // larga de longe e pega de novo: a conta recomeça; a que não se tem, não se larga
    J(M).ch.d.quests![q.id].n = 1; await poe(M, dono[1] + 40, dono[2]); assert.equal((await faz2(M, "largaMissao", q.id)).ok, true, "não largou"); assert.ok(!J(M).ch.d.quests![q.id]); await M.ate(() => dq(M).some((d) => d.quests && !d.quests[q.id]), "o jogo saber que largou"); assert.equal((await faz2(M, "largaMissao", q.id)).ok, false);
    await poe(M, dono[1] + 1, dono[2]); J(M).andar = dono[3] as never; await dorme(150); assert.equal((await faz2(M, "missao", dono[0])).ok, true, "não pegou de novo"); assert.deepEqual(J(M).ch.d.quests![q.id], { n: 0, done: false });
    J(M).ch.d.quests![q.id].n = q.n - 1; const m = L().A.mobs.find((k) => k.sim.tpl.id === q.monster && !k.sim.hide)!; await poe(M, m.x + 1, m.z); quer(M, { k: "alvo", id: m.id }); await M.ate(() => (m.sim.state !== "dead" && (m.sim.hp = 1), (J(M).ch.d.hp = J(M).ch.stats.hpMax), J(M).ch.d.quests![q.id].n >= q.n), "contar o abate", 12000);
    assert.equal(J(M).ch.d.feitos!.a, 1); assert.ok(CONQUISTAS.filter((c) => c.mata?.includes(q.monster)).every((c) => J(M).ch.d.cont![c.id] >= 1), "o abate não contou pra conquista");
    const g = J(M).ch.d.gold; J(M).ch.d.hp = J(M).ch.stats.hpMax; await poe(M, dono[1] + 1, dono[2]); J(M).andar = dono[3] as never; assert.equal((await faz2(M, "missao", dono[0])).ok, true, "não entregou"); assert.ok(J(M).ch.d.quests![q.id].done && J(M).ch.d.gold >= g + q.gold); M.fecha();
  });
  await ok("conversa: o Geral chega em quem está do outro lado do mundo, o Local só em quem está perto", async () => {
    await poe(G, vende[1] + 1, vende[2]); const longe = L().A.mobs.find((m) => m.z < -300 && m.x < 1000)!; await poe(H, longe.x + 6, longe.z); await dorme(400); const ouviu = (c: Cli, t: string) => c.l.some((m) => m.t === "aviso" && m.a.t === "texto" && m.a.texto === t && m.a.nome === "Vanguarda");
    G.soc({ t: "fala", canal: "local", texto: "alguém aqui perto?" } as Pedido); G.soc({ t: "fala", canal: "geral", texto: "bora fazer grupo?" } as Pedido); await H.ate(() => ouviu(H, "bora fazer grupo?"), "ouvir o Geral de longe"); await G.ate(() => ouviu(G, "bora fazer grupo?"), "ver a própria fala"); assert.ok(!ouviu(H, "alguém aqui perto?"));
    await poe(H, vende[1] + 3, vende[2]); await dorme(400); G.soc({ t: "fala", canal: "local", texto: "e agora?" } as Pedido); await H.ate(() => ouviu(H, "e agora?"), "ouvir de perto");
  });
  await ok("Guerreiro sem mana: habilidade se paga com Ímpeto, defesa é de graça, e poção de mana não enche nada", async () => {
    const ch = J(G).ch, W = J(G).W; assert.equal(ch.stats.mpMax, 100); await dorme(1600); ch.d.mp = 0; W.cds = {}; W.gcd = 0; quer(G, { k: "cast", id: "giro" }); await dorme(200); assert.equal(W.cds.giro, undefined, "girou sem Ímpeto");
    ch.pickUp({ uid: ch.uid(), tpl: "pocao-mana-p", qty: 1 }); const tinha = ch.count("pocao-mana-p"); quer(G, { k: "pocao", id: "pocao-mana-p" }); await dorme(200); assert.equal(ch.count("pocao-mana-p"), tinha); assert.equal(ch.d.mp, 0);
    ch.d.skills.giro ??= 1, (ch.d.skills.grito ??= 1); ch.d.mp = 30; quer(G, { k: "cast", id: "giro" }); await dorme(200); assert.ok(W.cds.giro > 0, "não girou"); assert.ok(ch.d.mp <= 15 && ch.d.mp >= 0); W.gcd = 0; ch.d.mp = 0; quer(G, { k: "cast", id: "grito" }); await dorme(200); assert.ok(W.buffs.some((b) => b.id === "grito"), "o grito devia ser de graça");
  });
  await ok("ESC larga o alvo: apanhando ou não, ele não volta a bater nem a correr atrás sozinho", async () => {
    const W = J(G).W, ch = J(G).ch, vivo = () => (ch.d.hp = ch.stats.hpMax), m = L().A.mobs.find((q) => q.sim.tpl.id === "javali" && q.sim.state !== "dead")!; m.sim.hp = m.sim.stats.hpMax = 1e6; await poe(G, m.x + 1, m.z); quer(G, { k: "alvo", id: m.id }); await G.ate(() => (vivo(), J(G).golpes > 0 && m.angry), "começar a briga", 8000);
    quer(G, { k: "alvo", id: null }); await dorme(250); const n = J(G).golpes, onde = [W.me.x, W.me.z]; let levou = 0; for (let i = 0; i < 50 || (!levou && i < 220); i++) { if (ch.d.hp < ch.stats.hpMax) levou++; vivo(); await dorme(80); }
    assert.ok(levou > 0, "ele devia ter apanhado"); assert.equal(W.target, null, "marcou de novo sozinho"); assert.equal(J(G).golpes, n, "continuou batendo"); assert.deepEqual([W.me.x, W.me.z], onde, "andou sozinho");
    quer(G, { k: "alvo", id: m.id }); await G.ate(() => (vivo(), J(G).golpes > n), "voltar a bater quando quer", 6000); quer(G, { k: "alvo", id: null }); m.sim.hp = 1; await poe(G, vende[1] + 1, vende[2]);
  });
  await ok("pontos de atributo: zera e redistribui de graça, até no meio da briga; recurso e ferramenta dá pra jogar fora", async () => {
    const ch = J(G).ch, W = J(G).W; ch.d.points += 6; for (const k of ["for", "vit"]) await faz2(G, "atributo", k); const soma = () => ch.d.points + Object.values(ch.d.alloc).reduce((a, b) => a + b, 0), era = soma(), ouro = ch.d.gold; W.combatT = 5; assert.equal((await faz2(G, "devolve", "tudo")).ok, true); assert.deepEqual(Object.values(ch.d.alloc), [0, 0, 0, 0]); assert.equal(ch.d.gold, ouro); assert.ok(soma() >= era); await faz2(G, "atributo", "for"); assert.equal(ch.d.alloc.for, 1); W.combatT = 0;
    ch.d.rec = { "lenha-cru": 5 }; ch.d.ferr = { ...ch.d.ferr, pesca: 2 }; assert.equal((await faz2(G, "descarta", "lenha-cru", 6)).ok, false); assert.equal((await faz2(G, "descarta", "lenha-cru", 2)).ok, true); assert.equal(ch.d.rec["lenha-cru"], 3); ch.d.ferrX = { pesca: [1] }; assert.equal((await faz2(G, "descarta", "ferr-pesca-2")).ok, true); assert.equal(ch.d.ferr!.pesca, 1, "ficou com a outra"); assert.equal((await faz2(G, "descarta", "ferr-pesca")).ok, true); assert.equal(ch.d.ferr!.pesca, undefined); assert.equal((await faz2(G, "descarta", "ferr-constructor")).ok, false);
  });
  await ok("até aqui ninguém virou aviso, mesmo errando", () => { assert.deepEqual(S.b.alertas(), []); });
  await ok("armazém: guarda e tira várias de uma vez, só perto de quem cuida dele", async () => {
    const ch = J(G).ch, n = S.m.L!["chao"].gente.find(([id]) => PEOPLE[id]?.service === "armazem")!, inv = () => ch.d.inv.length, cofre = () => ch.d.cofre!.inv.length; ch.d.inv = [], ch.d.cofre!.inv = []; for (let i = 0; i < 60; i++) ch.d.inv.push({ x: i % 6, y: Math.floor(i / 6), item: { uid: "w" + i, tpl: Object.values(ITEM_TPL).find((t) => t.slot === "weapon")!.id, qty: 1, grade: "comum", mods: [], sockets: 0, refine: 0 } });
    const lista = () => ch.d.inv.map((e) => e.item.uid).join(), de = () => ch.d.cofre!.inv.map((e) => e.item.uid).join(); await poe(G, n[1] + 60, n[2]); assert.equal((await faz2(G, "cofreLote", n[0], false, lista())).ok, false, "guardou de longe"); assert.equal(inv(), 60);
    await poe(G, n[1] + 1, n[2] + 1); for (const ruim of [["nilo", false, lista()]]) assert.equal((await faz2(G, "cofreLote", ...ruim)).ok, false); assert.equal(inv(), 60);
    const r = (await faz2(G, "cofreLote", n[0], false, lista())) as { ok: boolean; n?: number }; assert.deepEqual([r.ok, r.n, inv(), cofre()], [true, 60, 0, 60]); assert.equal((await faz2(G, "arrumaCofre", n[0])).ok, true); assert.equal(cofre(), 60); await faz2(G, "cofreLote", n[0], true, de()); assert.deepEqual([inv(), cofre()], [60, 0]); ch.d.inv = [];
  });
  await ok("trapaça: pedido forjado não dá nada, vira aviso pro dono, e quem insiste cai", async () => {
    const T = await (await new Cli(S.porta).abre()).joga("esperto", "Malandro"), dono = S.b.conta("luta.b")!.id, texto = (c: Cli) => c.l.flatMap((m) => (m.t === "aviso" && m.a.t === "texto" ? [m.a.texto] : [])), recados: string[] = []; S.m.alerta = (t) => recados.push(t);
    S.b.poeDono(dono, true); await dorme(2100); quer(T, { k: "tudo" }); await dorme(200); const ch = J(T).ch, W = () => J(T).W, antes = { ouro: ch.d.gold, inv: ch.d.inv.length, sk: Object.keys(ch.d.skills).join() };
    // mana infinita e habilidade que não existe: era assim que passava
    for (const id of ["constructor", "__proto__"]) T.s.send(JSON.stringify({ t: "quer", q: { k: "cast", id } }));
    T.s.send('{"t":"faz","n":1,"a":"sobe","args":["toString"]}'); await dorme(300); assert.ok(Number.isFinite(ch.d.mp) && ch.d.mp >= 0); assert.equal(Object.keys(ch.d.skills).join(), antes.sk);
    await T.ate(() => S.b.alertas().some((a) => a.tipo === "torta" && a.login === "esperto"), "aviso de mensagem forjada"); assert.ok(recados.some((r) => /^Trapaça: Malandro \(conta esperto\)/.test(r)));
    await H.ate(() => texto(H).some((t) => /Trapaça: Malandro/.test(t)), "o dono ser avisado dentro do jogo"); assert.ok(!texto(G).some((t) => /Trapaça/.test(t)), "só o dono sabe");
    // teleporte: passo longo, muitas vezes
    const x = W().me.x; for (let k = 0; k < 44; k++) T.m({ t: "pisa", e: J(T).epoca, l: [[x + 9, W().me.z]] }), await dorme(75); await dorme(150); assert.ok(Math.abs(W().me.x - x) <= 1); await T.ate(() => S.b.alertas().some((a) => a.tipo === "salto"), "aviso de teleporte");
    // loja do outro lado do mundo
    await poe(T, vende[1] + 40, vende[2]); for (let k = 0; k < 5; k++) assert.equal((await faz2(T, "compra", vende[0], item, 1)).ok, false); await T.ate(() => S.b.alertas().some((a) => a.tipo === "longe"), "aviso de loja de longe"); assert.equal(ch.d.gold, antes.ouro);
    // comando de dono: só o dono
    T.soc({ t: "fala", canal: "local", texto: "/bloquear Retaguarda" } as Pedido); await T.ate(() => texto(T).some((t) => /Só quem cuida/.test(t)), "recusa"); assert.equal(S.b.conta("luta.b")!.bloqueada, null);
    // correr demais, sem parar: desliga. Volta, porque quem bloqueia é o dono
    for (let k = 0; k < 95 && T.fechou === 0 && S.m.dentro.has(T.eu); k++) { const e = J(T).epoca, z = W().me.z, a = W().me.x; T.m({ t: "pisa", e, l: Array.from({ length: 8 }, (_, i) => [a + (i % 2), z]) }), T.m({ t: "pisa", e, l: Array.from({ length: 8 }, (_, i) => [a + (i % 2), z]) }); await dorme(140); }
    await T.ate(() => T.l.some((m) => m.t === "fora" && /desligou/.test(m.texto)), "desligar quem insiste"); assert.ok(!S.m.dentro.has(T.eu)); assert.ok(S.b.alertas().some((a) => a.tipo === "corre" && /Insistiu/.test(a.detalhe)));
    H.soc({ t: "fala", canal: "local", texto: "/avisos" } as Pedido); await H.ate(() => texto(H).some((t) => /andar mais rápido/.test(t)), "lista de avisos"); G.soc({ t: "fala", canal: "local", texto: "/anuncio eu mando aqui" } as Pedido); await G.ate(() => texto(G).some((t) => /Só quem cuida/.test(t)), "recusa do anúncio"); H.soc({ t: "fala", canal: "local", texto: "/anúncio Hoje   tem chefe" } as Pedido); await G.ate(() => G.l.some((m) => m.t === "aviso" && m.a.t === "texto" && m.a.grande && m.a.texto === "Hoje tem chefe"), "anúncio do dono"); assert.ok(!texto(H).some((t) => /eu mando/.test(t)), "anúncio é só do dono"); H.soc({ t: "fala", canal: "local", texto: "/bloquear Malandro chega de graça" } as Pedido); await H.ate(() => texto(H).some((t) => /foi bloqueada/.test(t)), "bloquear de dentro do jogo");
    assert.equal(S.b.conta("esperto")!.bloqueada, "chega de graça"); H.soc({ t: "fala", canal: "local", texto: "/bloquear Retaguarda" } as Pedido); await H.ate(() => texto(H).some((t) => /é a sua/.test(t)), "não bloquear a si mesmo"); T.fecha();
    assert.deepEqual(S.b.alertas().filter((a) => a.login !== "esperto"), [], "sobrou pra quem não fez nada"); S.m.alerta = () => {};
  });
  await ok("a cerca: horas sem parar, ouro do nada e ouro recebido", () => {
    let t = 1e12; const l: string[] = [], c = new Cerca({ poeAlerta: () => {} } as never, (x) => l.push(x), () => t), q = { conta: "k", login: "k", boneco: "Robô" };
    for (let i = 0; i < 4.9 * 60; i++) c.matou(q), (t += 60e3); assert.equal(l.length, 0); t += 11 * 60e3; for (let i = 0; i < 4.9 * 60; i++) c.matou(q), (t += 60e3); assert.equal(l.length, 0, "descansou, começa de novo"); for (let i = 0; i < 20; i++) c.matou(q), (t += 60e3); assert.equal(l.length, 1); assert.match(l[0], /5 horas/);
    c.ouro(q, 50, 1000); c.recebeu(q, 9e6); c.ouro(q, 50, 9e6 + 1000); assert.equal(l.length, 1, "ouro de troca não conta"); t += 60e3; c.ouro(q, 50, 9e6 + 5e5); assert.equal(l.length, 1); t += 60e3; c.ouro(q, 50, 12e6); assert.equal(l.length, 2); assert.match(l[1], /ouro demais/);
  });
  await ok("bate, derruba, ganha experiência, e a queda do servidor não apaga", async () => {
    const m = L().A.mobs.filter((q) => q.sim.level <= 3 && !q.sim.hide && !q.sim.tpl.boss)[0], xp = J(G).ch.d.xp; m.sim.hp = 1; await poe(G, m.x + 1, m.z); quer(G, { k: "alvo", id: m.id });
    await G.ate(() => G.l.some((q) => q.t === "q" && q.q.ev?.some((e) => e.k === "kill")), "derrubar", 9000); assert.ok(J(G).ch.d.xp > xp || J(G).ch.d.level > 1); const agora = J(G).ch.d.xp, nv = J(G).ch.d.level, gold = J(G).ch.d.gold; S.m.salva(); const e = G.eu; G.fecha(), H.fecha(); await S.fecha();
    S = await abre(op({ banco: join(pasta, "luta.db"), ensaio: false })); const c = await new Cli(S.porta).abre(); await c.pede({ t: "conta.entra", login: "luta.a", senha: SENHA }, "conta"); await c.pede({ t: "boneco.entra", id: e }, "dentro"); assert.deepEqual([c.d.xp, c.d.level, c.d.gold], [agora, nv, gold]); c.fecha();
  });
  await S.fecha();
  // ---- peso: 120 pessoas na mesma praça
  S = await abre(op({ banco: join(pasta, "d.db") }));
  const linhas = Array.from({ length: 120 }, (_, i) => { const id = `p${i}`, c = { id, b: 0 }; const nome = "Povo" + String.fromCharCode(97 + (i % 26)) + String.fromCharCode(97 + ((i / 26) | 0)); S.b.criaConta({ id, login: id, senha: "", sal: "", resgate: null }, null); assert.equal(S.m.cria(id, nome, "guerreiro"), null); assert.equal(S.m.entra(id, S.m.lista(id)[0].id, { manda: (x) => void (c.b += JSON.stringify(x).length), derruba() {} }), null); return { ...c, eu: S.m.lista(id)[0].id, c }; });
  let t = 0, pior = 0; for (const q of linhas) q.c.b = 0; const T0 = Date.now() + 1000;
  for (let k = 0; k < 60; k++) { linhas.forEach((q, i) => S.m.ando(q.eu, { mapa: "vale", x: 100 + (i % 12) * 2 + Math.sin(k / 5 + i), z: 100 + ((i / 12) | 0) * 2, lado: k, anda: true, golpe: k, montaria: null, lugar: "Tresvias", cidade: true, hp: 80, mp: 10 }, T0 + k * 100)); const a = performance.now(); S.m.passo(T0 + k * 100); const g = performance.now() - a; t += g; pior = Math.max(pior, g); if (k === 1) for (const q of linhas) q.c.b = 0; }
  const kb = linhas.reduce((s, q) => s + q.c.b, 0) / linhas.length / 5.8 / 1024; console.log(`120 na mesma praça: ${(t / 60).toFixed(1)} ms por passo (pior ${pior.toFixed(1)}; o passo tem 100), ${kb.toFixed(1)} KB por segundo pra cada um antes de comprimir`); assert.ok(t / 60 < 60);
  assert.deepEqual(engolidos, [], "o servidor engoliu erro");
  console.log(`Servidor: ${n} provas passaram.`);
} finally { await S.fecha().catch(() => {}); rmSync(pasta, { recursive: true, force: true }); }
process.exit(0);

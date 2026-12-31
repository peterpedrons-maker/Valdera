import assert from "node:assert/strict";
import { Character } from "../src/sim/character";
import { cacado, honraPor, patenteDe, quedaDe, repDe, repPor, type Lado } from "../src/sim/faccoes";
import { fighter } from "../src/sim/prova";
import { GUERRA, REGRA_MAPA, hostil, regraAqui } from "../src/sim/pvp";
import { PEDRAS } from "../src/sim/data/pedras";
import { VOLTA } from "../src/sim/data/lugares";
import { CHEGADAS, mapaDe, type Mapa } from "../src/sim/data/passagens";
import { PAPEL_DE } from "../src/sim/social/regras";
import { Central } from "../src/sim/social/central";
import { TERRAS, diaDe } from "../src/sim/social/guerra";
import type { Aviso, Ficha } from "../src/sim/social/tipos";
import type { ClassId } from "../src/sim/types";
import { Chao } from "../servidor/chao";
import { Luta } from "../servidor/luta";

// A GUERRA DAS FACÇÕES (npm run guerra): quem pode atacar quem e onde, o que se ganha e o que se perde, os lados, as terras e o soldo.
let n = 0; const ok = (nome: string, f: () => void) => { try { f(); n++; } catch (e) { console.error(`FALHOU: ${nome}`); throw e; } };
const chao = new Chao(), L = new Luta(chao), m0 = chao.para(() => 0), grupos: Record<string, string[]> = {}; L.grupoDe = (id) => grupos[id] ?? [id];
L.A.mobs.length = 0, L.A.occ.clear(), L.A.zones.length = 0, L.A.spots.length = 0; // sem bicho no meio: aqui a briga é de gente
// um descampado longe de cidade em cada mapa de guerra
const campo = (m: Mapa): [number, number] => { const [x0, z0] = VOLTA[m]; for (let r = 45; r < 300; r += 5) for (let k = 0; k < 24; k++) { const x = Math.round(x0 + Math.cos(k / 24 * 6.283) * r), z = Math.round(z0 + Math.sin(k / 24 * 6.283) * r); if (mapaDe(z) !== m || regraAqui(x, z) === "seguro") continue; let livre = true; for (let i = -4; i <= 4 && livre; i++) for (let j = -4; j <= 4; j++) if (m0.blocked(x + i, z + j)) { livre = false; break; } if (livre) return [x, z]; } throw new Error("sem campo em " + m); };
let hora = new Date(2027, 0, 5, 12).getTime(); const avisos: Record<string, Aviso[]> = {}, C = new Central((p, a) => (avisos[p] ??= []).push(a)); C.passa(hora);
L.reparte = (id, xp, nv) => C.reparte(id, xp, nv), L.abate = (q, c, r, m, l) => C.abate(q, c, r, m, l);
const nasce = (id: string, cls: ClassId, lv: number, fac: Lado | null, onde: [number, number]) => {
  const ch = new Character(fighter(cls, lv, false)); ch.d.name = id, ch.d.hp = ch.stats.hpMax; if (fac) ch.d.fac = fac; ch.d.mapa = mapaDe(onde[1]), ch.d.onde = [onde[0], onde[1], 0]; const J = L.entra(id, ch);
  C.entra({ id, nome: id, cls, nv: lv, papel: PAPEL_DE[cls], online: true, visto: 0, mapa: ch.d.mapa, lugar: "", cidade: false, x: 0, z: 0, hp: 1, hpMax: 1, mp: 1, mpMax: 1, equip: {}, fac } as Ficha, { d: ch.d, uid: () => ch.uid() }); L.quer(id, { k: "tudo" }); return J;
};
const some = (...ids: string[]) => { L.fechando = true; for (const id of ids) L.sai(id), C.sai(id), C.contas.delete(id); L.fechando = false; }, roda = (s: number) => { for (let t = 0; t < s; t += 0.05) L.passa(); };
const F = campo("breu"), aberto = campo("passo"), ao = (p: [number, number], d = 1): [number, number] => [p[0] + d, p[1]];
const vulto = (a: ReturnType<typeof nasce>, b: ReturnType<typeof nasce>) => a.W.rivais.find((m) => m.gente === b.W), mata = (a: ReturnType<typeof nasce>, b: ReturnType<typeof nasce>) => { b.W.protT = 0; b.ch.d.hp = 1; b.W.buffs = []; for (let i = 0; i < 200 && !b.W.me.dead; i++) { const v = vulto(a, b); if (v) a.W.hitVulto(v, 3); b.ch.d.hp = Math.min(b.ch.d.hp, 1); if (i % 20 === 19) L.passa(); } };

ok("lugares: cidades, vilarejos e bocas de passagem em paz; vale e estrada seguros; masmorra segura", () => {
  for (const m of Object.keys(VOLTA) as Mapa[]) assert.equal(regraAqui(...VOLTA[m]), "seguro", m);
  for (const [q, x, z] of chao.gente) if (!["vale", "estrada"].includes(mapaDe(z)) && PEDRAS.some((p) => p.mapa === mapaDe(z) && Math.hypot(p.volta[0] - x, p.volta[1] - z) < 75)) assert.equal(regraAqui(x, z), "seguro", `${q} fora da paz em ${x},${z}`);
  for (const c of CHEGADAS) assert.equal(regraAqui(...c), "seguro", c.join());
  assert.equal(REGRA_MAPA.vale, "seguro"), assert.equal(REGRA_MAPA.estrada, "seguro"), assert.equal(TERRAS.length, 10), assert.equal(regraAqui(2170, -100), "seguro"), assert.equal(regraAqui(...F), "disputado"), assert.equal(regraAqui(...aberto), "aberto");
});
ok("disputado: só o outro lado se ataca, e só do 16 em diante", () => {
  const a = nasce("a", "guerreiro", 30, "dravok", F), b = nasce("b", "mago", 30, "lioren", ao(F)), c = nasce("c", "ladino", 30, "dravok", ao(F, 2)), d = nasce("d", "bardo", 30, null, ao(F, 3)), e = nasce("e", "bardo", 15, "lioren", ao(F, -1));
  roda(0.2); assert.ok(b.W.protT > 9 && !hostil(a.W, b.W), "quem chega tem proteção"); roda(GUERRA.chega);
  assert.ok(hostil(a.W, b.W) && hostil(b.W, a.W) && hostil(b.W, c.W)); assert.ok(!hostil(a.W, c.W), "mesmo lado"); assert.ok(!hostil(a.W, d.W) && !hostil(d.W, a.W), "sem lado não entra na briga"); assert.ok(!hostil(a.W, e.W), "abaixo do 16");
  L.quadros(); const v = vulto(a, b)!; L.quer("a", { k: "alvo", id: v.id }); L.passa(); assert.equal(a.W.target, v, "dá pra mirar"); assert.equal(v.id < 0, true);
  const vida = b.ch.d.hp; roda(6); assert.ok(b.ch.d.hp < vida || b.W.me.dead, "e o golpe automático acerta"); assert.ok(a.W.pvpT > 0 && a.W.emGente);
  grupos.a = grupos.b = ["a", "b"]; assert.ok(!hostil(a.W, b.W), "grupo não se ataca"); delete grupos.a, delete grupos.b;
  a.W.guildaId = b.W.guildaId = "g1"; assert.ok(!hostil(a.W, b.W), "guilda também não"); a.W.guildaId = b.W.guildaId = null; some("a", "b", "c", "d", "e");
});
ok("golpe em área: pega o outro lado, não o seu; em mapa aberto, só quem está na briga", () => {
  const a = nasce("a", "guerreiro", 45, "dravok", aberto), b = nasce("b", "mago", 45, "lioren", ao(aberto)), c = nasce("c", "ladino", 45, "dravok", ao(aberto, -1)), d = nasce("d", "bardo", 45, null, ao(aberto, 2)); roda(GUERRA.chega + 0.3);
  const quem = () => a.W.alvos.filter((m) => m.gente).map((m) => m.gente!.eu).sort().join(); assert.equal(a.W.rivais.length, 3, "no aberto, todo mundo se pode atacar"); assert.equal(quem(), "b", "mas a área só pega o inimigo");
  a.W.hitVulto(vulto(a, d)!, 0.1); assert.equal(quem(), "b,d", "atacou, entrou na conta"); assert.ok(d.W.alvos.some((m) => m.gente === a.W), "e ele pode devolver"); void c; some("a", "b", "c", "d");
});
ok("cidade: ninguém ataca, mas quem apanhou devolve; procurado não tem paz", () => {
  const V = VOLTA.breu, a = nasce("a", "guerreiro", 30, "dravok", V), b = nasce("b", "mago", 30, "lioren", ao(V)), c = nasce("c", "mago", 30, "dravok", ao(V, 2)); roda(GUERRA.chega + 0.3);
  assert.ok(!hostil(a.W, b.W) && !hostil(b.W, a.W)); a.W.bateuEm.set("b", L.A.time); assert.ok(hostil(b.W, a.W) && !hostil(a.W, b.W), "só quem apanhou devolve"); roda(GUERRA.reage + 0.2); assert.ok(!hostil(b.W, a.W), "e por pouco tempo");
  a.ch.d.rep = -150; assert.ok(cacado(a.ch.d.rep) && hostil(b.W, a.W) && hostil(c.W, a.W), "procurado: os dois lados caçam, até na cidade"); assert.ok(!hostil(a.W, b.W), "e ele não ganha direito nenhum"); some("a", "b", "c");
});
ok("morrer pra gente: sem perder XP, acorda na cidade com proteção, e honra pra quem venceu", () => {
  const a = nasce("a", "guerreiro", 30, "dravok", F), b = nasce("b", "mago", 30, "lioren", ao(F)), c = nasce("c", "clerigo", 30, "dravok", ao(F, 2)); grupos.a = grupos.c = ["a", "c"]; roda(0.3); b.ch.d.xp = 5000; const itens = b.ch.d.inv.length;
  b.W.bateuEm.set("a", L.A.time); mata(a, b); assert.ok(b.W.me.dead); assert.equal(b.ch.d.xp, 5000, "XP intacta"); assert.equal(b.ch.d.inv.length, itens, "nome limpo não perde nada"); assert.equal(a.ch.d.honra, 20); assert.equal(c.ch.d.honra, 10, "quem ajudou leva metade"); assert.equal(a.ch.d.rep ?? 0, 0, "ele reagiu: não suja o nome"); assert.ok((C.guerra.pontos.breu?.[0] ?? 0) >= 60);
  L.passa(); L.quer("b", { k: "acorda" }); L.passa(); assert.ok(!b.W.me.dead && b.W.protT > 9 && regraAqui(b.W.me.x, b.W.me.z) === "seguro"); some("a", "b", "c"); delete grupos.a, delete grupos.c;
});
ok("honra cai a cada vez, some contra quem é fraco, e insistir suja o nome", () => {
  assert.equal(honraPor(30, 30, 0), 20), assert.equal(honraPor(30, 30, 1), 10), assert.equal(honraPor(30, 30, 3), 0), assert.equal(honraPor(30, 22, 0), 0), assert.ok(honraPor(30, 36, 0) > 20 && honraPor(30, 50, 0) === 30);
  const r = { inimigo: true, reagiu: true, degrau: false, repDele: 0, vezes: 0 }; assert.equal(repPor(r), 0), assert.equal(repPor({ ...r, reagiu: false }), -10), assert.equal(repPor({ ...r, inimigo: false, reagiu: false }), -40), assert.equal(repPor({ ...r, degrau: true }), -40), assert.equal(repPor({ ...r, vezes: 3 }), -45), assert.equal(repPor({ ...r, repDele: -120, reagiu: false }), 15);
  assert.equal(repDe(0), 0), assert.equal(repDe(-30), 1), assert.equal(repDe(-100), 2), assert.equal(repDe(-250), 3), assert.equal(repDe(-800), 4), assert.equal(patenteDe(0), 0), assert.equal(patenteDe(899), 2), assert.equal(patenteDe(1e6), 6);
});
ok("nome sujo: cai o que a tabela diz, com a vez de quem derrubou, e nada some nem se copia", () => {
  for (const [rep, min, max] of [[-40, 1, 1], [-150, 2, 3], [-300, 4, 7], [-700, 1, 99]] as const) {
    const a = nasce("a", "guerreiro", 30, "dravok", F), b = nasce("b", "paladino", 30, "lioren", ao(F)), z = nasce("z", "bardo", 30, "lioren", ao(F, 2)); roda(0.3); b.ch.d.rep = rep;
    for (let i = 0; i < 9; i++) b.ch.pickUp({ uid: b.ch.uid(), tpl: Object.values(b.ch.d.equip)[0].tpl, qty: 1 } as never);
    const uids = () => [...b.ch.d.inv.map((q) => q.item.uid), ...Object.values(b.ch.d.equip).map((q) => q.uid)], antes = uids(), vestia = Object.keys(b.ch.d.equip).length; mata(a, b); assert.ok(b.W.me.dead);
    const s = L.A.corpses.find((q) => q.name === "Pertences de b")!; assert.ok(s && s.items.length >= min && s.items.length <= max, `${rep}: ${s?.items.length}`); assert.deepEqual([...uids(), ...s.items.map((q) => q.uid)].sort(), antes.sort(), "cada coisa num lugar só");
    if (rep === -700) assert.equal(Object.keys(b.ch.d.equip).length, vestia - 1, "maldito perde uma peça vestida"); assert.deepEqual(s.de, ["a"]); const m = z.ch.d.inv.length; z.W.moveTo(s.x, s.z), z.W.take(s, "all"); assert.equal(z.ch.d.inv.length, m, "outro não pega antes"); const k = s.items.length, era = a.ch.d.inv.length; a.W.moveTo(s.x, s.z), a.W.take(s, "all"); assert.ok(a.ch.d.inv.length > era || !k);
    L.A.corpses.length = 0; some("a", "b", "z");
  }
  assert.deepEqual(quedaDe(0, 20, () => 0), { itens: 0, peca: false }); assert.equal(quedaDe(-700, 21, () => 0.5).itens, 11);
});
ok("sair do jogo no meio da briga é cair; servidor fechando, não", () => {
  for (const fecha of [false, true]) { const a = nasce("a", "guerreiro", 30, "dravok", F), b = nasce("b", "mago", 30, "lioren", ao(F)); roda(GUERRA.chega + 0.3); a.ch.d.honra = 0; C.guerra.vezes.clear(); a.W.hitVulto(vulto(a, b)!, 0.05); assert.ok(b.W.pvpT > 0); L.fechando = fecha; L.sai("b"); L.fechando = false; assert.equal(b.W.me.dead, !fecha); assert.equal(a.ch.d.honra > 0, !fecha); some("a", "b"); }
});
ok("poção pesa e cura rende menos só enquanto dura a briga; veneno de gente corre e mata", () => {
  const a = nasce("a", "ladino", 30, "dravok", F), b = nasce("b", "guerreiro", 30, "lioren", ao(F)); roda(GUERRA.chega + 0.3); b.ch.pickUp({ uid: b.ch.uid(), tpl: "pocao-vida-p", qty: 9 }); b.ch.d.hp = 50; assert.ok(!b.W.pocaoPesa); a.W.hitVulto(vulto(a, b)!, 0.01); assert.ok(b.W.pocaoPesa); b.ch.d.hp = 50; b.W.potion("pocao-vida-p"); assert.ok(b.W.cds["pocao-vida"] > 25); 
  const v = vulto(a, b)!; v.dots.push({ t: 30, tick: 1, power: 0.3, tint: "#0f0" }); b.ch.d.hp = 40; a.W.stop(), a.W.soltaAlvo(); b.W.soltaAlvo(); for (let i = 0; i < 600 && !b.W.me.dead; i++) { L.passa(); b.W.soltaAlvo(), a.W.soltaAlvo(); } assert.ok(b.W.me.dead, "o veneno termina o serviço"); assert.ok((a.ch.d.honra ?? 0) > 0, "e a honra é de quem envenenou"); assert.equal(v.dots.length, 0); some("a", "b");
});
ok("a briga acaba: poção volta a 1,5 s", () => { const a = nasce("a", "ladino", 30, "dravok", F); a.W.pvpT = 3, a.W.cds["pocao-vida"] = 28; roda(3.2); assert.ok(a.W.cds["pocao-vida"] === undefined || a.W.cds["pocao-vida"] <= 1.5); some("a"); });
ok("duelo entre os do mesmo lado continua igual: ninguém morre, ninguém ganha honra", () => {
  const a = nasce("a", "guerreiro", 30, "dravok", F), b = nasce("b", "mago", 30, "dravok", ao(F)); roda(0.3); assert.equal(L.duela("a", "b", true), undefined); roda(4); b.ch.d.hp = 1; b.W.buffs = []; for (let i = 0; i < 400 && b.W.duelo; i++) L.passa(); assert.ok(!b.W.duelo && !b.W.me.dead && !a.W.me.dead); assert.equal(a.ch.d.honra ?? 0, 0); some("a", "b");
});
// ---- os lados
const gente = (id: string, lv: number) => { const ch = new Character(fighter("guerreiro", lv, false)); ch.d.name = id, ch.d.gold = 9e4; C.entra({ id, nome: id, cls: "guerreiro", nv: lv, papel: "tanque", online: true, visto: 0, mapa: "vale", lugar: "", cidade: true, x: 0, z: 0, hp: 1, hpMax: 1, mp: 1, mpMax: 1, equip: {} }, { d: ch.d, uid: () => ch.uid() }); return ch; };
const erro = (id: string, f: () => void) => { avisos[id] = []; f(); const e = avisos[id].find((a) => a.t === "erro"); return e?.t === "erro" ? e.texto : ""; }, jura = (id: string, lado: Lado) => erro(id, () => C.pede(id, { t: "faccao.jura", lado })), aceita = (id: string) => erro(id, () => C.pede(id, { t: "convite", id: C.visao(id)!.convites.at(-1)!.id, sim: true }));
ok("jurar: do 16, uma vez, e trocar só depois de 30 dias zerando a honra", () => {
  const [p, q] = [gente("p", 15), gente("q", 20)]; assert.match(jura("p", "dravok"), /nível 16/); assert.equal(p.d.fac, undefined); assert.equal(jura("q", "dravok"), ""); assert.equal(q.d.fac, "dravok"); q.d.honra = 500; assert.match(jura("q", "lioren"), /30 dias/); assert.match(jura("q", "dravok"), /já é/);
  hora += 31 * 86400e3, C.passa(hora); assert.equal(jura("q", "lioren"), ""); assert.equal(q.d.fac as string, "lioren"); assert.equal(q.d.honra, 0); assert.equal(C.contas.get("q")!.f.fac, "lioren");
});
ok("guilda e grupo: um lado só, menos na masmorra de grupo", () => {
  const l = ["r", "s", "t", "u"].map((k) => gente(k, 20)); C.pede("r", { t: "guilda.cria", nome: "Vento Norte", sigla: "VN", brasao: { forma: 0, campo: 0, c1: 0, c2: 1, simbolo: 0, cs: 2 } }); C.pede("r", { t: "guilda.convida", nome: "s" }); assert.equal(aceita("s"), "");
  assert.match(jura("s", "dravok"), /Mestre/); assert.equal(jura("r", "lioren"), ""); assert.match(jura("s", "dravok"), /guilda é de Lioren/); assert.equal(jura("s", "lioren"), ""); assert.equal(jura("t", "dravok"), "");
  assert.match(erro("r", () => C.pede("r", { t: "guilda.convida", nome: "t" })), /Dravok/); assert.match(erro("r", () => C.pede("r", { t: "grupo.convida", nome: "t" })), /dois lados/); C.pede("r", { t: "grupo.convida", nome: "u" }); assert.equal(aceita("u"), ""); assert.match(jura("u", "dravok"), /do seu grupo/); assert.equal(l[3].d.fac, undefined);
});
ok("canal da facção: só o seu lado ouve", () => {
  for (const k of ["r", "s", "t", "u"]) avisos[k] = []; C.pede("r", { t: "fala", canal: "faccao", texto: "por Lioren" }); const ouviu = (k: string) => avisos[k].some((a) => a.t === "texto" && a.texto === "por Lioren"); assert.ok(ouviu("s") && !ouviu("t") && !ouviu("u")); assert.match(erro("u", () => C.pede("u", { t: "fala", canal: "faccao", texto: "oi" })), /não escolheu/);
});
ok("terras: na virada fica com quem juntou mais, o cofre reparte uma vez, e só pra quem lutou", () => {
  const G = C.guerra, r = C.contas.get("r")!, s = C.contas.get("s")!, luta = (id: string, m: Mapa, k: number) => G.soma({ id, d: C.contas.get(id)!.bolsa!.d as never }, m, k); C.cofreLeilao = 40000; hora += 60e3, C.passa(hora);
  luta("r", "breu", 10), luta("r", "brejo", 5), luta("t", "brejo", 50), luta("r", "salinas", 5), luta("r", "vale" as Mapa, 999), luta("u", "breu", 999); assert.equal(Object.keys(G.pontos).length, 3, "vale não é terra de guerra");
  const g0 = r.bolsa!.d.gold, dia = diaDe(hora); hora += 86400e3; assert.notEqual(diaDe(hora), dia); C.passa(hora); assert.equal(G.dono.breu, "lioren"), assert.equal(G.dono.brejo, "dravok"), assert.equal(G.dono.salinas, "lioren"); assert.equal(G.ontem!.lado, "lioren"); assert.equal(G.ontem!.gente, 1);
  assert.equal(G.soldo.get("r"), 3000, "teto: 150 vezes o nível 20"); assert.equal(G.soldo.get("s"), undefined, "quem não lutou não recebe"); assert.equal(C.cofreLeilao, 37000); hora += 60e3, C.passa(hora); assert.equal(C.cofreLeilao, 37000, "não paga duas vezes");
  C.pede("r", { t: "faccao.soldo" }); assert.equal(r.bolsa!.d.gold, g0 + 3000); assert.match(erro("r", () => C.pede("r", { t: "faccao.soldo" })), /Não há soldo/); assert.equal(r.bolsa!.d.gold, g0 + 3000); void s;
  r.f.mapa = "breu"; const com = C.reparte("r", 1000, 20)[0].xp; r.f.mapa = "brejo"; const meio = C.reparte("r", 1000, 20)[0].xp; r.f.mapa = "estrada"; assert.deepEqual([com, meio, C.reparte("r", 1000, 20)[0].xp], [1100, 1050, 1000]);
});
ok("guarda e abre: terras, soldo e lado voltam iguais, e o arquivo de antes das facções também abre", () => {
  const D = new Central(() => {}), g = JSON.parse(JSON.stringify(C.guarda())); D.abre(g); assert.deepEqual(D.guerra.dono, C.guerra.dono); assert.equal(D.contas.get("t")!.f.fac, "dravok"); delete g.guerra; const E = new Central(() => {}); E.abre(g); E.passa(hora); assert.equal(E.guerra.dia, diaDe(hora)); assert.deepEqual(E.guerra.dono, {});
});
ok("lado menor ganha mais por ponto, com teto; personagem do dono não conta", () => { const G = C.guerra; G.pontos = {}; G.gente = [9, 3]; const q = (id: string, fac: Lado, gm?: true) => ({ id, d: { level: 30, fac, gm } }); G.soma(q("1", "dravok"), "breu", 10), G.soma(q("2", "lioren"), "breu", 10), G.soma(q("3", "lioren", true), "breu", 10); assert.deepEqual(G.pontos.breu, [10, 15]); });
ok("cem pessoas brigando no mesmo campo: o passo continua leve", () => {
  for (let i = 0; i < 100; i++) nasce("x" + i, (["guerreiro", "mago", "ladino", "clerigo"] as ClassId[])[i % 4], 30, i % 2 ? "dravok" : "lioren", [F[0] + (i % 9) - 4, F[1] + Math.floor(i / 9) % 9 - 4]); roda(GUERRA.chega + 0.2); for (const J of L.jog.values()) { const v = J.W.rivais[0]; if (v) J.W.attack(v); }
  const t = performance.now(); for (let i = 0; i < 100; i++) L.passa(), i % 2 || L.quadros(); const ms = (performance.now() - t) / 100; console.log(`100 pessoas em guerra: ${ms.toFixed(1)} ms por passo`); assert.ok(ms < 40, "passo pesado demais");
});
console.log(`Guerra: ${n} provas passaram.`);

import "./confere-fila";
import assert from "node:assert/strict";
import { Character, newCharacter } from "../src/sim/character";
import { FLOORS, floorAt } from "../src/sim/data/caves";
import { tpl } from "../src/sim/data/items";
import { fighter } from "../src/sim/prova";
import { daSala, fechados, passaSalas, portaoDe } from "../src/sim/salas";
import { Chao } from "../servidor/chao";
import { Luta } from "../servidor/luta";

// CÓPIAS DE MASMORRA (npm run copias): cada grupo tem o seu chão. Ninguém de fora vê, bate nem ouve; quem cai volta; quem sai volta pra onde estava.
let n = 0; const ok = (nome: string, f: () => void) => { try { f(); n++; } catch (e) { console.error(`FALHOU: ${nome}`); throw e; } };
const L = new Luta(new Chao()), grupos: Record<string, string[]> = { a: ["a", "b"], b: ["a", "b"], c: ["c"] };
L.grupoDe = (id) => grupos[id] ?? [id];
const nasce = (id: string) => { const ch = new Character({ ...newCharacter(id, "guerreiro"), level: 20 }); ch.d.hp = ch.stats.hpMax; return L.entra(id, ch); };
const chega = (...ids: string[]) => { for (const id of ids) L.quer(id, { k: "tudo" }); };
const [a, b, c] = ["a", "b", "c"].map(nasce), nome = "Mina do Corvo", andares = FLOORS.filter((f) => f.name === nome), nMundo = L.A.mobs.length;
chega("a", "b", "c"); for (let i = 0; i < 20; i++) L.passa();
const casa = [a.W.me.x, a.W.me.z], casaC = [c.W.me.x, c.W.me.z];
const x = L.abre(nome, ["a", "b"]), y = L.abre(nome, ["c"]);
ok("abre uma cópia pra cada grupo", () => {
  assert.ok(typeof x === "object" && typeof y === "object" && x.A !== y.A);
  assert.ok(x.A.mobs.length > 10 && x.A.mobs.length === y.A.mobs.length, "as duas nascem cheias");
  assert.equal(L.A.mobs.length, nMundo, "o mundo comum não perdeu bicho");
  assert.equal(typeof L.abre(nome, ["a"]), "string", "quem está numa não abre outra");
  assert.equal(typeof L.abre("Masmorra que não há", ["a"]), "string");
});
if (typeof x === "string" || typeof y === "string") throw new Error("não abriu");
ok("não se nasce morto nem apanha enquanto a tela carrega", () => { for (let i = 0; i < 100; i++) L.passa(); assert.equal(a.ch.d.hp, a.ch.stats.hpMax); });
chega("a", "b", "c"); L.passa(); L.quadros(); L.passa();
ok("o grupo se vê; o outro grupo, no mesmo lugar do mapa, não", () => {
  assert.equal(floorAt(a.W.me.x, a.W.me.z), FLOORS.indexOf(andares[0]));
  assert.ok(Math.max(Math.abs(a.W.me.x - c.W.me.x), Math.abs(a.W.me.z - c.W.me.z)) <= 3, "os três estão na mesma boca");
  assert.ok(a.viu.has("b") && !a.viu.has("c") && !c.viu.has("a"));
});
ok("bicho de uma cópia não aparece na outra, e golpe não atravessa", () => {
  const ids = new Set(x.A.mobs.map((m) => m.id)); assert.ok(y.A.mobs.every((m) => !ids.has(m.id)) && L.A.mobs.every((m) => !ids.has(m.id)));
  const m = y.A.mobs[0]; L.quer("a", { k: "alvo", id: m.id }); L.passa(); assert.equal(a.W.target, null);
  const vida = c.ch.d.hp; a.W.cast("giro"); for (let i = 0; i < 10; i++) L.passa(); assert.equal(c.ch.d.hp, vida);
});
ok("recarga continua a mesma ao trocar de chão", () => { a.W.cds.retorno = 300; const t = x.A.time; assert.ok(Math.abs(t - L.A.time) < 0.001, `relógios: ${t} e ${L.A.time}`); });
ok("nada renasce na cópia", () => { const m = x.A.mobs.find((q) => !q.sim.tpl.boss)!, k = x.A.mobs.length; x.A.mobs.splice(x.A.mobs.indexOf(m), 1); x.A.respawns.push({ zone: m.zone, at: 0 }); for (let i = 0; i < 40; i++) L.passa(); assert.equal(x.A.mobs.length, k - 1); });
ok("caiu a internet: volta pra dentro, no mesmo lugar; no disco fica o lugar de fora", () => {
  const ch = b.ch, onde = [b.W.me.x, b.W.me.z]; L.sai("b");
  assert.ok(ch.d.onde && floorAt(ch.d.onde[0], ch.d.onde[1]) < 0, "se o servidor reiniciar, acorda do lado de fora");
  const nb = L.entra("b", ch); assert.ok(nb.W.A === x.A); assert.ok(Math.max(Math.abs(nb.W.me.x - onde[0]), Math.abs(nb.W.me.z - onde[1])) <= 1, "voltou longe de onde estava"); // do lado, se outro parou no lugar dele
});
ok("morreu e desistiu: sai da cópia, de pé, no lugar de antes", () => {
  chega("c"); L.passa(); c.W.me.dead = true; c.ch.d.hp = 0; L.quer("c", { k: "acorda" }); L.passa();
  assert.ok(!c.W.me.dead && c.W.A === L.A && Math.abs(c.W.me.x - casaC[0]) <= 1); L.passa(); assert.ok(!L.copias.includes(y), "sem ninguém, fecha");
});
ok("sair devolve pro lugar de antes, no mundo de todos", () => {
  L.deixa("a"); assert.ok(a.W.A === L.A); assert.ok(Math.abs(a.W.me.x - casa[0]) <= 1 && Math.abs(a.W.me.z - casa[1]) <= 1);
  assert.ok(L.copiaDe("b") === x, "o resto do grupo continua lá");
});
ok("todo mundo caiu: a cópia espera dez minutos e fecha", () => {
  chega("a"); L.sai("b"); L.passa(); assert.ok(L.copias.includes(x)); x.vazia = Date.now() - 11 * 60e3; L.passa(); assert.ok(!L.copias.includes(x));
});
// ---- a masmorra de grupo de verdade: portões, queda do grupo, Reviver e o portal do fim
{
  const quem = ["t", "k", "m"], cls = ["paladino", "clerigo", "mago"] as const; for (const id of quem) grupos[id] = quem;
  const l = quem.map((id, i) => { const ch = new Character(fighter(cls[i], 17, false)); ch.d.prova = false; ch.d.hp = ch.stats.hpMax; return L.entra(id, ch); }), antes = l.map((J) => [J.W.me.x, J.W.me.z]);
  const abre = () => { chega(...quem); for (let i = 0; i < 3; i++) L.passa(); L.grupos(); const q = L.abre("Aqueduto Afogado", quem); if (typeof q === "string") throw new Error(q); chega(...quem); L.passa(); for (const J of l) for (const m of q.A.mobs) m.odio?.delete(J.id); return q; };
  const volta = (oque: string) => l.forEach((J, i) => { assert.ok(J.W.A === L.A && !J.W.me.dead, `${oque}: ${J.id} não voltou`); assert.ok(Math.abs(J.W.me.x - antes[i][0]) <= 2 && Math.abs(J.W.me.z - antes[i][1]) <= 2, `${oque}: ${J.id} voltou pro lugar errado: ${J.W.me.x},${J.W.me.z} e era ${antes[i]}`); });
  const passa = (s: number) => { for (let i = 0; i < s * 20; i++) { for (const J of l) if (!J.W.me.dead) J.ch.d.hp = J.ch.stats.hpMax; L.passa(); } };
  let q = abre();
  ok("o portão é parede até a sala ficar limpa, e a tela sabe do mesmo portão", () => {
    const v = q.A.salas[0], p = portaoDe(v.f, v.s); assert.ok(p.length >= 3 && p.every(([x, z]) => l[0].W.map.blocked(x, z)));
    const tela = () => fechados((L as unknown as { masmorra(J: unknown): never }).masmorra(l[0])); assert.deepEqual([...tela()].sort(), [...q.A.fechado].sort());
    for (const m of [...q.A.mobs]) if (daSala(v, m)) l[0].W.remove(m); passa(1);
    assert.ok(v.limpa && p.every(([x, z]) => !l[0].W.map.blocked(x, z)), "não abriu"); assert.ok(!q.A.salas[1].limpa); assert.deepEqual([...tela()].sort(), [...q.A.fechado].sort());
  });
  ok("quem é do tamanho do grupo: a vida deles acompanha quantos entraram", () => assert.ok(q.A.mobs.every((m) => m.sim.stats.hpMax > 0 && m.porte && m.porte.hp > 1.5)));
  ok("o Clérigo levanta quem caiu; com um de pé, a masmorra continua", () => {
    const [t, k] = l; k.W.moveTo(t.W.me.x + 1, t.W.me.z); t.W.me.dead = true, t.ch.d.hp = 0; passa(8); assert.ok(L.copiaDe("t") === q, "fechou com gente de pé");
    k.W.cds = {}, k.W.gcd = 0; L.grupos(); L.quer("k", { k: "cast", id: "reviver" }); L.passa(); assert.ok(!t.W.me.dead && t.ch.d.hp > t.ch.stats.hpMax * 0.25, "não levantou"); assert.ok(k.W.cds.reviver > 60);
  });
  ok("caiu o grupo inteiro: todos voltam pra onde estavam, de pé", () => { for (const J of l) (J.W.me.dead = true), (J.ch.d.hp = 0); passa(1); assert.ok(L.copiaDe("t") === q); q.caiu = Date.now() - 7e3; passa(1); volta("queda"); assert.ok(!L.copias.includes(q)); });
  q = abre();
  ok("venceu: o portal acende, quem pisa volta; quem fica volta sozinho depois", () => {
    for (const m of [...q.A.mobs]) l[0].W.remove(m); passa(1); assert.ok(q.A.saida && q.A.salas.every((v) => v.limpa)); assert.ok(l.every((J) => L.copiaDe(J.id) === q));
    chega("t"); L.passa(); l[0].W.moveTo(...q.A.saida!); L.passa(); assert.ok(l[0].W.A === L.A, "o portal não levou"); assert.ok(l[1].W.A === q.A);
    q.fim = Date.now() - 4 * 60e3; passa(1); volta("fim"); assert.ok(!L.copias.includes(q));
  });
  ok("a primeira vitória do dia dá uma peça da classe, rara ou melhor, a cada um; a segunda não", () => {
    const pecas = (J: typeof l[number]) => J.ch.d.inv.filter((e) => tpl(e.item.tpl).slot && ["raro", "heroico", "lendario"].includes(e.item.grade ?? "")), vence = () => { const z = abre(); for (const m of [...z.A.mobs]) l[0].W.remove(m); passa(1); for (const id of quem) L.deixa(id); };
    for (const J of l) { assert.ok(J.ch.d.dia?.["fim:Aqueduto Afogado"], `${J.id} venceu e não ganhou`); (J.ch.d.inv = []), (J.ch.d.dia = {}); }
    vence(); for (const J of l) { const p = pecas(J); assert.equal(p.length, 1, `${J.id}: ${p.length}`); const t = tpl(p[0].item.tpl); assert.ok(t.level <= 17 && t.level >= 10 && (!t.classes || t.classes.includes(J.ch.d.cls)), `${J.id}: ${t.id}`); }
    vence(); for (const J of l) assert.equal(pecas(J).length, 1, "ganhou duas vezes no mesmo dia");
  });
  ok("o golpe no grupo todo pega cada um pela própria vida, e quem veio de muito acima quase não sente", () => {
    const z = abre(), b = z.A.mobs.find((m) => m.sim.tpl.t?.pulso)!, p = b.sim.tpl.t!.pulso!; for (const J of l) J.W.moveTo(b.x, b.z + 3), (J.ch.d.hp = J.ch.stats.hpMax); chega(...quem);
    const sente = (nv: number) => { l[2].ch.d.level = nv; l[2].ch.d.hp = l[2].ch.stats.hpMax; l[2].W.combatT = 9; l[2].W.events.length = 0; b.angry = true, b.dono = l[0].W, (b.pulso = 0.001); passaSalas(z.A, 0.01); const e = l[2].W.events.find((k) => k.k === "dmg"); return e && e.k === "dmg" ? e.n / l[2].ch.stats.hpMax : 0; };
    const igual = sente(17), alto = sente(40); assert.ok(Math.abs(igual - p.k) < 0.02, `${igual}`); assert.ok(alto < igual * 0.35, `${alto}`); l[2].ch.d.level = 17; for (const id of quem) L.deixa(id);
  });
}
ok("cheio de cópias o passo do servidor continua leve", () => {
  const l = Array.from({ length: 12 }, (_, i) => `k${i}`); for (const id of l) nasce(id); for (const id of l) assert.equal(typeof L.abre(nome, [id]), "object"); chega(...l);
  const t = performance.now(); for (let i = 0; i < 100; i++) L.passa(); const ms = (performance.now() - t) / 100; console.log(`12 cópias abertas: ${ms.toFixed(2)} ms por passo`); assert.ok(ms < 20, `${ms} ms`);
});
console.log(`Cópias: ${n} provas passaram.`);

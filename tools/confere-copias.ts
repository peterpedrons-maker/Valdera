import "./confere-fila";
import assert from "node:assert/strict";
import { Character, newCharacter } from "../src/sim/character";
import { FLOORS, floorAt } from "../src/sim/data/caves";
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
  const nb = L.entra("b", ch); assert.ok(nb.W.A === x.A); assert.deepEqual([nb.W.me.x, nb.W.me.z], onde);
});
ok("morreu lá dentro: acorda na boca da cópia", () => { chega("c"); L.passa(); c.W.me.dead = true; c.ch.d.hp = 0; L.quer("c", { k: "acorda" }); L.passa(); assert.ok(!c.W.me.dead && c.W.A === y.A && floorAt(c.W.me.x, c.W.me.z) >= 0); });
ok("sair devolve pro lugar de antes, no mundo de todos", () => {
  L.deixa("a"); assert.ok(a.W.A === L.A); assert.ok(Math.abs(a.W.me.x - casa[0]) <= 1 && Math.abs(a.W.me.z - casa[1]) <= 1);
  assert.ok(L.copiaDe("b") === x, "o resto do grupo continua lá");
  L.deixa("c"); L.passa(); assert.ok(!L.copias.includes(y), "sem ninguém, fecha"); assert.ok(Math.abs(c.W.me.x - casaC[0]) <= 1);
});
ok("todo mundo caiu: a cópia espera dez minutos e fecha", () => {
  chega("a"); L.sai("b"); L.passa(); assert.ok(L.copias.includes(x)); x.vazia = Date.now() - 11 * 60e3; L.passa(); assert.ok(!L.copias.includes(x));
});
ok("cheio de cópias o passo do servidor continua leve", () => {
  const l = Array.from({ length: 12 }, (_, i) => `k${i}`); for (const id of l) nasce(id); for (const id of l) assert.equal(typeof L.abre(nome, [id]), "object"); chega(...l);
  const t = performance.now(); for (let i = 0; i < 100; i++) L.passa(); const ms = (performance.now() - t) / 100; console.log(`12 cópias abertas: ${ms.toFixed(2)} ms por passo`); assert.ok(ms < 20, `${ms} ms`);
});
console.log(`Cópias: ${n} provas passaram.`);

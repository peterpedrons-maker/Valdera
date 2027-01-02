import { dura } from "./dura";
import { CHEFES, duelo, type Quem } from "./solo";
import { furaDeChefe, monsterStats } from "../src/sim/data/monsters";
import { ehClassica } from "../src/sim/data/classico";
import { COMUNS, FORTES } from "../src/sim/data/reforcos";
import { PRATOS } from "../src/sim/data/cozinha";
import assert from "node:assert/strict";
import { ladoDe } from "../src/sim/lado";
import { Character } from "../src/sim/character";
import { FLOORS, FS } from "../src/sim/data/caves";
import { ACOES } from "../src/sim/acoes";
import { DE_AREA, SKILL, classSkills, largo, saltos, skillConj, firma } from "../src/sim/data/skills";
import { acertaCurva, dureza, folga, killsFor, xpToNext } from "../src/sim/progression";
import { cabe, fighter } from "../src/sim/prova";
import { Rng } from "../src/sim/rng";
import { ATACA, Arena, TileWorld, cheb, key, parteDe, temCorpo, type Mob } from "../src/sim/tiles";
import { corpo } from "../src/sim/rede/foto";
import { PVP } from "../src/sim/pvp";
import { tpl } from "../src/sim/data/items";
import { MONSTERS } from "../src/sim/data/monsters";
import type { ClassId } from "../src/sim/types";

// A PROVA DA LUTA COM VÁRIOS (npm run arena). O mesmo motor do jogo de um só, com vários jogadores na mesma arena, do jeito que o servidor roda.
const G: Record<string, string> = {}; (globalThis as { localStorage?: unknown }).localStorage ??= { getItem: (k: string) => G[k] ?? null, setItem() {}, removeItem() {} };
const CLS: ClassId[] = ["paladino", "clerigo", "mago", "cacador", "barbaro", "ladino", "bardo", "guerreiro"], DT = 0.05, V = () => ({ x: 0, y: 0, z: 0, set() { return this; } }) as never;
let n = 0, vez = 0; const ok = (nome: string, f: () => void) => { if (process.env.SO && !nome.includes(process.env.SO)) return; { const [k, de] = (process.env.PARTE ?? "0/1").split("/").map(Number); if (vez++ % de !== k) return; } const c = COM_CONJ.test(nome) ? [] : Object.values(SKILL).filter((q) => q.conj).map((q) => [q, q.conj] as const); for (const [q] of c) q.conj = undefined; try { f(); n++; } catch (e) { console.error(`FALHOU: ${nome}`); throw e; } finally { for (const [q, v] of c) q.conj = v; } };
// as provas que olham o efeito de uma magia soltam ela na hora; as que olham a luta de verdade usam a conjuração
const COM_CONJ = /leva 2, Guerreiro|conjura|^duelo|^oito jogadores|guerra/i;
type J = { W: TileWorld; ch: Character; sk: string[] };
function monta(chao: string, lv: number, cls: ClassId[], grupo = true, semente = 5) {
  const f = FLOORS.find((q) => q.id === chao)!, A = new Arena(true), rng = new Rng(semente), map = { blocked: (x: number, z: number) => f.open[(z - f.oz) * FS + (x - f.ox)] !== 1, passa: () => true };
  const l: J[] = cls.map((c, i) => {
    const ch = new Character(fighter(c, lv, false)), W = new TileWorld(ch, map as never, rng, i ? [] : f.zones, f.up as [number, number], V(), V, () => false, A);
    W.eu = "j" + i, W.companheiro = () => grupo; if (i) W.moveTo(f.up[0], f.up[1]);
    return { W, ch, sk: Object.keys(ch.d.skills).filter((id) => SKILL[id] && !["passive", "revive"].includes(SKILL[id].kind)) };
  });
  return { A, l, f, rng };
}
const perto = (W: TileWorld, m: Mob, r = 2) => { for (let k = r; k < 9; k++) for (let a = -k; a <= k; a++) for (let b = -k; b <= k; b++) if (Math.max(Math.abs(a), Math.abs(b)) === k && W.free(m.x + a, m.z + b) && W.sees(m.x + a, m.z + b, m.x, m.z)) return void W.moveTo(m.x + a, m.z + b); };
// o que tem que valer sempre, aconteça o que acontecer
function saudavel(A: Arena) {
  for (const m of A.mobs) {
    assert.ok(Number.isFinite(m.sim.hp) && Number.isFinite(m.pos.x) && Number.isFinite(m.pos.z), `${m.sim.tpl.id} com conta quebrada`);
    assert.ok(m.sim.hp <= m.sim.stats.hpMax + 1, `${m.sim.tpl.id} com vida demais`);
    assert.ok(m.sim.state === "dead" || A.occ.has(key(m.x, m.z)), `${m.sim.tpl.id} fora do quadrado dele`);
    if (m.angry) assert.ok(m.dono && A.jogadores.includes(m.dono), `${m.sim.tpl.id} bravo com ninguém`);
  }
  for (const W of A.jogadores) { assert.ok(W.ch.d.hp >= 0 && W.ch.d.hp <= W.ch.stats.hpMax + 1 && Number.isFinite(W.ch.d.mp)); assert.ok(A.pes.has(key(W.me.x, W.me.z)), "jogador sem quadrado"); assert.ok(!W.target || A.mobs.includes(W.target) || W.target.sim.state === "dead", "alvo que não existe"); }
  assert.equal([...A.pes.values()].reduce((a, b) => a + b, 0), A.jogadores.length, "pé de quem não está mais aqui");
  assert.ok(A.marks.length < 400, "avisos demais no chão"); assert.ok(new Set(A.mecs.map((q) => q.v.m)).size === A.mecs.length, "duas fúrias no mesmo chefe");
}

ok("os dois veem e batem no mesmo monstro; ele vai atrás de quem mais o irrita", () => {
  const { A, l: [a, b] } = monta("mina-1", 20, ["guerreiro", "ladino"]), m = A.mobs.find((q) => !q.sim.tpl.boss)!; m.sim.hp = m.sim.stats.hpMax = 1e6;
  assert.equal(a.W.mobs, b.W.mobs); perto(a.W, m); perto(b.W, m); a.W.attack(m); for (let i = 0; i < 60; i++) A.passa(DT);
  assert.ok(m.angry && m.dono === a.W, "devia estar no primeiro que bateu"); b.ch.stats.atk *= 30; b.W.attack(m); for (let i = 0; i < 120; i++) A.passa(DT), (a.ch.d.hp = a.ch.stats.hpMax), (b.ch.d.hp = b.ch.stats.hpMax);
  assert.equal(m.dono, b.W, "devia ter trocado pro que bate mais"); assert.ok(m.deu!.get("j1")! > m.deu!.get("j0")!);
});
ok("provocar segura o monstro, mesmo com o outro batendo muito mais", () => {
  const { A, l: [a, b] } = monta("mina-1", 20, ["paladino", "ladino"]), m = A.mobs.find((q) => !q.sim.tpl.boss)!; m.sim.hp = m.sim.stats.hpMax = 1e6; perto(a.W, m); perto(b.W, m); b.ch.stats.atk *= 5; b.W.attack(m); for (let i = 0; i < 60; i++) A.passa(DT), (b.ch.d.hp = b.ch.stats.hpMax);
  assert.equal(m.dono, b.W); a.W.provoca(m, "", 4); for (let i = 0; i < 40; i++) A.passa(DT), (b.ch.d.hp = b.ch.stats.hpMax), (a.ch.d.hp = a.ch.stats.hpMax); assert.equal(m.dono, a.W);
});
ok("com mais gente olhando, o monstro não anda nem bate mais rápido", () => {
  const passos = (k: number) => { const { A, l } = monta("mina-1", 20, CLS.slice(0, k)), m = A.mobs.find((q) => !q.sim.tpl.boss)!; m.sim.hp = m.sim.stats.hpMax = 1e9; for (const j of l) perto(j.W, m, 6); l[0].W.anger(m); let t = 0; for (let i = 0; i < 200; i++) { const cd = m.cd, s = m.sim.t; A.passa(DT); t += m.sim.t > s ? m.sim.t - s : 0; void cd; for (const j of l) j.ch.d.hp = j.ch.stats.hpMax; } return t; };
  const um = passos(1), oito = passos(8); assert.ok(oito <= um * 1.25 + 0.5, `tempo do monstro correu demais: ${um} e ${oito}`);
});
ok("golpe no chão acerta todo mundo que ficou nele, e só quem ficou", () => {
  const { A, l: [a, b, c] } = monta("mina-1", 20, ["guerreiro", "mago", "cacador"]), m = A.mobs.find((q) => !q.sim.tpl.boss)!; for (const j of [a, b, c]) perto(j.W, m, 3), (j.ch.stats.eva = 0);
  a.W.anger(m); const tiles = [a, b].map((j) => [j.W.me.x, j.W.me.z] as [number, number]); let na = 0, nb = 0, nc = 0;
  for (let i = 0; i < 12; i++) { for (const j of [a, b, c]) (j.W.events.length = 0), (j.ch.d.hp = j.ch.stats.hpMax); A.marks.push({ mob: m, tiles, t: 0.01, kind: "area", power: 1 }); m.stun = 0; a.W.cai(A.marks[A.marks.length - 1], 0.02); const levou = (j: J) => j.W.events.some((e) => e.k === "dmg" && e.who === "me"); na += +levou(a), nb += +levou(b), nc += +levou(c); }
  assert.equal(na, 12); assert.equal(nb, 12); assert.equal(nc, 0);
});
ok("o saque e a experiência são de quem mais bateu; do grupo todo mundo pode pegar", () => {
  for (const grupo of [false, true]) {
    const { A, l: [a, b] } = monta("mina-1", 20, ["guerreiro", "mago"], grupo), m = A.mobs.find((q) => !q.sim.tpl.boss)!; perto(a.W, m); perto(b.W, m); a.W.anger(m); m.deu = new Map([["j0", 10], ["j1", 500]]); const xa = a.ch.d.xp, xb = b.ch.d.xp; m.sim.hp = 0; a.W.bury(m);
    const c = A.corpses[A.corpses.length - 1]; assert.equal(c.mob, m); grupo ? assert.deepEqual([...c.partes!.keys()], ["j1", "j0"], "a parte começa por quem mais bateu") : assert.deepEqual(c.de, ["j1"]); assert.equal(!!parteDe(c, "j0"), grupo); assert.ok(parteDe(c, "j1")); assert.equal(a.ch.d.xp, xa); assert.ok(b.ch.d.xp !== xb); assert.ok(b.W.events.some((e) => e.k === "kill")); assert.ok(!a.W.events.some((e) => e.k === "kill"));
  }
});
ok("chefe: equipamento vai no dado entre todos que lutaram; ouro e o resto se dividem, e cada um só vê a sua parte", () => {
  let dados = 0, ouros = 0;
  for (let s = 1; s < 14; s++) {
    const { A, l } = monta("mina-3", 20, ["guerreiro", "mago", "cacador"], false, s), [a, b, c] = l, m = A.mobs.find((q) => q.sim.tpl.boss)!; for (const j of [a, b]) perto(j.W, m); perto(c.W, m); const foi: string[][] = [];
    for (const j of l) j.W.sorteiaEntre = (q, it) => (assert.ok(tpl(it.tpl).slot), foi.push(q), true); m.deu = new Map([["j0", 50], ["j1", 900]]); m.sim.hp = 0; a.W.bury(m); const k = A.corpses[A.corpses.length - 1]; // o Caçador só olhou
    dados += foi.length; for (const q of foi) assert.deepEqual(q, ["j1", "j0"]); assert.equal(parteDe(k, "j2"), null); assert.ok(!k.gold && !k.items.length); const [x, y] = [parteDe(k, "j1")!, parteDe(k, "j0")!]; ouros += x.gold; assert.ok(Math.abs(x.gold - y.gold) <= 1 && Math.abs(x.items.length - y.items.length) <= 1); assert.ok(![...x.items, ...y.items].some((i) => tpl(i.tpl).slot));
    const g = a.ch.d.gold, q = y.gold; a.W.moveTo(k.x, k.z), c.W.moveTo(k.x, k.z); const gc = c.ch.d.gold; c.W.take(k, "all"), a.W.take(k, "all"); assert.equal(c.ch.d.gold, gc); assert.equal(a.ch.d.gold, g + q); assert.equal(parteDe(k, "j1")!.gold, x.gold, "um não mexe na parte do outro");
  }
  assert.ok(dados > 5 && ouros > 0, "sem dado nem ouro a prova não prova nada");
});
ok("Passo Arcano: atravessa inimigo e sai mesmo apontado em cima de um; e depois ninguém volta andando sozinho", () => {
  for (const n of [1, 2, 3, 4]) { const { A, l: [a] } = monta("mina-1", 30, ["mago"]), W = a.W, l = A.mobs.filter((q) => !q.sim.tpl.boss).slice(0, 9); // sala aberta: acha um corredor reto de 6
    let at: [number, number, number, number] | null = null; const f = FLOORS.find((q) => q.id === "mina-1")!; for (let i = 0; i < FS * FS && !at; i++) { const x = f.ox + (i % FS), z = f.oz + Math.floor(i / FS); if ([0, 1, 2, 3, 4, 5].every((k) => [-1, 0, 1].every((u) => W.free(x + k, z + u)))) at = [x, z, 1, 0]; } assert.ok(at); W.moveTo(at![0], at![1]); const [x, z] = [W.me.x, W.me.z];
    l.slice(0, n * 2).forEach((m, i) => { A.occ.delete(key(m.x, m.z)); m.x = x + 1 + (i >> 1); m.z = z + (i & 1); A.occ.add(key(m.x, m.z)); m.stun = 99; }); a.ch.d.mp = 999; W.target = l[0]; const p = W.mira("passo-arcano", x + 5, z)!; assert.ok(p.ok && p.x === x + 5 && p.z === z, "atravessa"); const q = W.mira("passo-arcano", x + n, z)!; assert.ok(q.ok && W.free(q.x, q.z), "em cima do inimigo"); W.cast("passo-arcano", [x + n, z]); assert.ok(W.me.x !== x || W.me.z !== z); assert.equal(W.deixa, l[0]); W.cds = {}; W.gcd = 0; W.cast("dardo"); assert.equal(W.deixa, null); }
});
ok("Passo Arcano: cercado, sai da roda pra qualquer lado que se aponte; passa por cima de mesa, nunca de parede nem de porta fechada; e solta de prisão", () => {
  const { A, l: [a] } = monta("esconderijo-2", 30, ["mago"]), W = a.W, f = FLOORS.find((q) => q.id === "esconderijo-2")!, D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], roda = A.mobs.slice(0, 8), at = (x: number, z: number) => (z - f.oz) * FS + (x - f.ox), antes = f.open.slice(); let n = 0, sobre = 0;
  W.map.movel = (x, z) => f.open[at(x, z)] === 2; for (const m of A.mobs) A.occ.delete(key(m.x, m.z)), (m.sim.state = "dead");
  try {
    for (const [x, z] of [[39, 7], [40, 7], [28, 7], [29, 7], [34, 8]]) f.open[z * FS + x] = 2; // mesas soltas na sala do Mestre Cunha
    const conta = new Map<number, number>([[at(W.me.x, W.me.z), 0]]), fila = [[W.me.x, W.me.z]]; for (const [x, z] of fila) for (const [i, j] of D) { const k = at(x + i, z + j); if (f.open[k] === 1 && !conta.has(k)) conta.set(k, 1), fila.push([x + i, z + j]); }
    for (let i = 0; i < FS * FS; i += 1) {
      const x = f.ox + (i % FS), z = f.oz + Math.floor(i / FS); if (f.open[i] !== 1 || !conta.has(i)) continue; W.moveTo(x, z); if (W.me.x !== x || W.me.z !== z) continue;
      for (const m of roda) A.occ.delete(key(m.x, m.z)), (m.sim.state = "dead"); roda.forEach((m, k) => { (m.x = x + D[k][0]), (m.z = z + D[k][1]); if (W.map.blocked(m.x, m.z)) return; m.sim.state = "idle"; m.angry = true; A.occ.add(key(m.x, m.z)); });
      for (const [i2, j2] of D) for (const k of [0, 1, 2, 5, 9]) {
        const q = W.mira("passo-arcano", x + i2 * k, z + j2 * k)!; if (!q.ok) continue; n++; const c = cheb(q.x, q.z, x, z); assert.ok(W.free(q.x, q.z) && c <= 5 && conta.has(at(q.x, q.z)), "lugar que não vale");
        for (let u = 1; u < c; u++) { const o = f.open[at(Math.round(x + ((q.x - x) * u) / c), Math.round(z + ((q.z - z) * u) / c))]; assert.ok(o === 1 || o === 2, "atravessou parede"); if (o === 2) sobre++; }
        // caiu do lado: só se não existe nenhum lugar melhor em linha reta
        if (c <= 2) for (const [e, g] of D) { let r = 0; for (let u = 1; u <= 5 && f.open[at(x + e * u, z + g * u)] === 1 && !(e && g && f.open[at(x + e * u, z + g * (u - 1))] !== 1 && f.open[at(x + e * (u - 1), z + g * u)] !== 1); u++) if (u > 2) r = u; assert.equal(r, 0, `ficou na roda em ${x - f.ox},${z - f.oz}`); }
      }
    }
    assert.ok(n > 5000 && sobre > 50, `poucos casos: ${n} e ${sobre}`);
    for (const m of roda) A.occ.delete(key(m.x, m.z)), (m.sim.state = "dead"); W.moveTo(f.ox + 38, f.oz + 7); a.ch.d.mp = 999; W.cds = {}; W.gcd = 0; W.st.root = 3; W.cast("passo-arcano", [f.ox + 42, f.oz + 7]); assert.ok(W.me.x > f.ox + 40 && W.me.z === f.oz + 7, "a mesa segurou"); assert.ok(!W.st.root, "continuou preso");
    // sem apontar, também
    W.moveTo(f.ox + 33, f.oz + 7); W.cds = {}; W.gcd = 0; W.cast("passo-arcano"); assert.ok(cheb(W.me.x, W.me.z, f.ox + 33, f.oz + 7) >= 3);
    // e andando reto contra uma mesa solta, passa de lado
    f.open[7 * FS + 40] = 1; W.moveTo(f.ox + 37, f.oz + 7); W.me.dir = [1, 0]; for (let i = 0; i < 60; i++) A.passa(DT); assert.ok(W.me.x >= f.ox + 41, "parou na mesa"); W.me.dir = [0, 0];
  } finally { f.open.set ? f.open.set(antes) : antes.forEach((v, i) => (f.open[i] = v)); }
});
ok("Nova Gélida: fere e atrasa toda a área do desenho, e o gelo que fica fere uma vez só quem pisar nele depois", () => {
  const { A, l: [a] } = monta("mina-1", 25, ["mago"]), W = a.W, l = A.mobs.filter((q) => !q.sim.tpl.boss).slice(0, 5), f = FLOORS.find((q) => q.id === "mina-1")!; let at: [number, number] | null = null;
  for (let i = 0; i < FS * FS && !at; i++) { const x = f.ox + (i % FS), z = f.oz + Math.floor(i / FS); if ([-4, -3, -2, -1, 0, 1, 2, 3, 4].every((k) => [-1, 0, 1].every((u) => W.free(x + k, z + u)))) at = [x, z]; } assert.ok(at); W.moveTo(...at!); const [x, z] = at!;
  const poe = (m: Mob, X: number, Z: number) => { A.occ.delete(key(m.x, m.z)); (m.x = m.fx = X), (m.z = m.fz = Z), (m.t = 1), (m.path = []); A.occ.add(key(X, Z)); };
  for (const m of A.mobs) (m.stun = 1e6), (m.sim.hp = m.sim.stats.hpMax = 1e7), (m.sim.stats.eva = 0); const [colado, beira, fora, sai, longe] = l; poe(colado, x + 1, z), poe(beira, x + 2, z + 1), poe(fora, x + 4, z), poe(sai, x - 2, z), poe(longe, x - 4, z);
  a.ch.d.mp = 9999, a.ch.stats.acc = 9999, a.ch.stats.critRate = 0; W.cds = {}, W.gcd = 0; const tomou = (m: Mob) => { const d = 1e7 - m.sim.hp; m.sim.hp = 1e7; return d; }, passa = (s: number) => { for (let t = 0; t < s; t += DT) { A.passa(DT); for (const m of l) m.stun = 1e6; } };
  W.cast("nova"); passa(0.6); const golpe = [colado, beira, sai].map(tomou); assert.ok(golpe.every((d) => d > 0) && colado.slowT > 2 && beira.slowT > 2, "o golpe pega os dois anéis"); assert.equal(tomou(fora) + tomou(longe), 0, "e só a área dele");
  poe(sai, x - 3, z); poe(fora, x + 2, z); passa(0.3); const pisao = tomou(fora); assert.ok(pisao > 0 && pisao < golpe[1] * 0.75 && fora.slowT > 0, `pisou: ${pisao} contra ${golpe[1]}`); assert.equal(tomou(colado) + tomou(sai), 0, "quem levou o golpe tem um tempo pra sair");
  passa(1.2); assert.ok(tomou(colado) > 0 && tomou(beira) > 0, "quem ficou em cima toma o pisão"); assert.equal(tomou(sai) + tomou(fora), 0); poe(fora, x + 4, z); passa(0.3); poe(fora, x + 2, z); passa(1.5); assert.equal(l.reduce((s, m) => s + tomou(m), 0), 0, "ninguém toma duas vezes");
  passa(2); poe(longe, x - 1, z); passa(1); assert.equal(tomou(longe), 0, "depois de 5 segundos o gelo acabou");
});
ok("Dança das Lâminas: cada brecha do alvo vale 25% a mais, gasta as que tinha e abre uma nova", () => {
  const { A, l: [a] } = monta("mina-1", 25, ["ladino"]), W = a.W, m = A.mobs.find((q) => !q.sim.tpl.boss)!; a.ch.stats.critRate = 0; m.sim.stats.eva = 0; perto(W, m);
  const media = (n: number) => { let t = 0; for (let i = 0; i < 40; i++) { m.sim.hp = m.sim.stats.hpMax = 1e6; m.brecha = n; m.brechaT = 99; m.x = W.me.x + 1; m.z = W.me.z; m.dots = []; m.angry = true; m.facing = Math.atan2(W.me.x - m.x, 0); W.cds = {}; W.gcd = 0; a.ch.d.mp = 999; a.ch.d.hp = a.ch.stats.hpMax; a.ch.stats.critRate = 0; W.pendingHit.length = 0; W.auto = false as never; W.cast("danca-laminas"); const h = W.pendingHit.find((q) => q.mob === m)!; assert.ok(h, "acerta quem está do lado"); W.pendingHit.length = 0; (W as unknown as { hitMob(m: Mob, p: number, o: object): void }).hitMob(m, h.power, { ...h, sure: true }); t += 1e6 - m.sim.hp; assert.equal(m.brecha, 1, "sobra só a nova"); } return t / 40; };
  const b0 = media(0), b3 = media(3) / b0, b5 = media(5) / b0; assert.ok(Math.abs(b3 - 1.75) < 0.08 && Math.abs(b5 - 2.25) < 0.1, `3 brechas ${b3.toFixed(2)}×, 5 brechas ${b5.toFixed(2)}×`);
});
ok("Sangue por Sangue: volta de 25% do dano em vida, mais 5% por brecha, sem gastar as brechas, e pega os três da frente", () => {
  const { A, l: [a] } = monta("mina-1", 25, ["ladino"]), W = a.W, ch = a.ch, m = A.mobs.find((q) => !q.sim.tpl.boss)!; m.sim.stats.eva = 0; perto(W, m); const n = Math.max(1, ch.skillLv("sangue-por-sangue")), base = (25 + (20 * (n - 1)) / 18) / 100;
  ch.d.sub = null, (ch.d.dons = {}), ch.recompute(), (ch.stats.critRate = 0), (ch.d.skills["sangue-por-sangue"] = 1); // fora do molde clássico, mas a regra continua valendo
  const cura = (b: number) => { let dano = 0, vida = 0; for (let i = 0; i < 30; i++) { m.sim.hp = m.sim.stats.hpMax = 1e6; m.brecha = b; m.brechaT = 99; m.x = W.me.x + 1; m.z = W.me.z; m.dots = []; m.dullT = m.weakT = m.markT = 0; ch.stats.critRate = 0; W.cds = {}; W.gcd = 0; ch.d.mp = 999; W.auto = false as never; W.target = m; W.pendingHit.length = 0; W.cast("sangue-por-sangue"); const h = W.pendingHit.find((q) => q.mob === m)!; assert.ok(h?.suga, "acerta e suga"); (W as unknown as { leech: number }).leech = 0; W.pendingHit.length = 0; (W as unknown as { hitMob(m: Mob, p: number, o: object): void }).hitMob(m, h.power, { ...h, sure: true }); dano += 1e6 - m.sim.hp; vida += (W as unknown as { leech: number }).leech; assert.equal(m.brecha, Math.min(5, b + 1), "não gasta: abre a dele"); } return vida / dano; };
  assert.ok(Math.abs(cura(0) - base) < 0.01, `sem brecha ${cura(0)}`); assert.ok(Math.abs(cura(4) - base - 0.2) < 0.01, `com quatro ${cura(4)}`);
});
ok("só marcado (botão direito): o alvo fica, as habilidades vão nele, e ninguém dá golpe automático nem corre atrás; clicar pra atacar volta ao normal", () => {
  const { A, l: [a] } = monta("mina-1", 20, ["mago"]), W = a.W, m = A.mobs.find((q) => !q.sim.tpl.boss)!; m.sim.hp = m.sim.stats.hpMax = 1e6; m.sim.stats.eva = 0 /* um dardo só: não pode ser esquiva */; perto(W, m); const passa = (s: number) => { for (let i = 0; i < s / DT; i++) (a.ch.d.hp = a.ch.stats.hpMax), (m.stun = 9), A.passa(DT); };
  W.marca(m); const de = [W.me.x, W.me.z]; passa(4); assert.equal(W.target, m); assert.equal(m.sim.hp, 1e6, "não bateu"); assert.deepEqual([W.me.x, W.me.z], de, "não andou");
  a.ch.d.mp = 999; W.cast("dardo"); passa(2); assert.ok(m.sim.hp < 1e6, "a habilidade vai nele"); const h = m.sim.hp; m.dots = []; m.elem = undefined; passa(4); assert.ok(m.sim.hp > h - 1e4 && W.target === m && W.manso, "continua só marcado depois da habilidade"); const h2 = m.sim.hp; passa(3); assert.equal(m.sim.hp, h2);
  W.attack(m); assert.equal(W.target, m, "o clique de atacar não solta o que estava só marcado"); assert.ok(!W.manso); passa(3); assert.ok(m.sim.hp < h2, "agora bate");
  W.attack(m); assert.equal(W.target, null, "e atacar de novo o mesmo larga, como sempre");
});
ok("barras de atalhos: oitenta lugares, a ficha antiga cresce sem perder nada, e o que se põe lá em cima fica", () => {
  const d = fighter("mago", 20, false); d.bar = d.bar.slice(0, 20); const velha = [...d.bar], c = new Character(d); assert.equal(c.d.bar.length, 80); assert.deepEqual(c.d.bar.slice(0, 20), velha); c.setBar(79, "s:dardo"); assert.equal(c.d.bar[79], "s:dardo"); assert.equal(c.d.bar.filter((q) => q === "s:dardo").length, 1); c.swapBar(79, 25); assert.equal(c.d.bar[25], "s:dardo"); assert.ok(c.d.bar.every((q) => q === null || typeof q === "string"));
});
for (const cls of ["guerreiro", "barbaro", "paladino", "ladino"] as ClassId[]) ok(`${cls}: de costas, sem alvo ou com o alvo longe, a habilidade acerta quem está colado`, () => {
  for (const via of [0, 1]) for (const s of classSkills(cls).filter((q) => q.power && ATACA.has(q.kind))) for (const modo of ["marcado", "sem alvo", "alvo longe"]) for (let lado = 0; lado < 8; lado++) for (const vira of [0, 3, 4, 6]) {
    const ch = new Character(fighter(cls, 48, false, { via })); if (!ch.skillLv(s.id)) continue;
    const A = new Arena(true), W = new TileWorld(ch, { blocked: (x: number, z: number) => Math.abs(x) > 12 || Math.abs(z) > 12, passa: () => true } as never, new Rng(3 + lado), [{ monster: "javali", x: 9, z: 9, radius: 2, groups: 1, groupSize: [2, 2], respawn: 9999, levels: [48, 48] }] as never, [0, 0], V(), V, () => false, A), [m, longe] = A.mobs;
    const poe = (q: Mob, x: number, z: number) => { A.occ.delete(key(q.x, q.z)); (q.x = q.fx = x), (q.z = q.fz = z), (q.t = 1), (q.path = []); A.occ.add(key(x, z)); }; W.moveTo(0, 0); poe(m, Math.round(Math.sin((lado * Math.PI) / 4)), Math.round(Math.cos((lado * Math.PI) / 4))), poe(longe, 11, 11);
    for (const q of A.mobs) (q.sim.hp = q.sim.stats.hpMax = 1e8), (q.sim.stats.eva = 0), (q.brecha = 5), (q.brechaT = 99), (q.angry = true), (q.dono = W); if (s.exec) m.sim.hp = 1e7; const era = m.sim.hp;
    ch.stats.acc = 1e6, ch.stats.block = 10, ch.d.mp = ch.impeto ? 100 : 9999, (W.me.facing = ((lado + vira) * Math.PI) / 4), (W.target = modo === "marcado" ? m : modo === "alvo longe" ? longe : null), (W.mec.n = cls === "barbaro" ? 100 : 0); W.cast(s.id); if (modo === "alvo longe") assert.equal(W.target, longe, "a marca fica onde estava");
    for (let i = 0; i < (s.conj ? 44 : 22) && m.sim.hp >= era; i++) (W.me.atk = 99), (m.stun = longe.stun = 9), A.passa(DT); assert.ok(m.sim.hp < era, `${s.name}, ${modo}, lado ${lado}, virado ${vira}`);
  }
});
ok("Corrente de Raios: dois saltos no nível 1, seis no 19", () => {
  assert.deepEqual([1, 3, 4, 7, 10, 13, 19].map((n) => saltos(SKILL.raios, n)), [2, 2, 3, 4, 5, 6, 6]);
  for (const [n, quer] of [[1, 3], [7, 5], [19, 7]]) { const { A, l: [a] } = monta("mina-1", 30, ["mago"]), W = a.W, l = A.mobs.filter((q) => !q.sim.tpl.boss).slice(0, 9); perto(W, l[0]); const v: [number, number][] = []; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (W.free(W.me.x + i, W.me.z + j) && W.sees(W.me.x, W.me.z, W.me.x + i, W.me.z + j)) v.push([W.me.x + i, W.me.z + j]);
    v.sort((p, q) => cheb(p[0], p[1], W.me.x, W.me.z) - cheb(q[0], q[1], W.me.x, W.me.z)); assert.ok(l.length > 7 && v.length >= l.length, `${l.length} ${v.length}`);
    l.forEach((m, i) => { A.occ.delete(key(m.x, m.z)); [m.x, m.z] = v[i]; A.occ.add(key(m.x, m.z)); m.sim.hp = m.sim.stats.hpMax = 1e6; m.sim.stats.eva = 0; m.angry = true; m.dono = W; m.stun = 9; }); a.ch.d.skills.raios = n; a.ch.d.mp = 9999; a.ch.stats.acc = 9999; W.target = l[0]; W.cds = {}; W.gcd = 0; W.me.atk = 99; W.events = []; W.cast("raios"); const e = W.events.find((q) => q.k === "spell" && q.id === "raios") as { tiles: unknown[] }; assert.equal(e.tiles.length, quer); for (let i = 0; i < 30; i++) A.passa(DT); assert.ok(l.filter((m) => m.sim.hp < 1e6).length >= quer - 2, "quem o raio tocou apanha (um ou outro pode errar)"); }
});
ok("em área quem erra pega de raspão: tira menos, nunca zero, e não prende", () => {
  const { A, l: [a] } = monta("mina-1", 25, ["mago"]), W = a.W, m = A.mobs.find((q) => !q.sim.tpl.boss)!; perto(W, m); m.sim.hp = m.sim.stats.hpMax = 1e7; m.sim.stats.eva = 1e6; a.ch.stats.acc = 1; W.events = [];
  const bate = (o: object) => { W.events = []; (W as unknown as { hitMob(m: Mob, p: number, o: object): void }).hitMob(m, 1, o); return W.events.find((e) => e.k === "dmg") as { n: number; miss: boolean; tipo?: string; crit: boolean }; };
  let rasp = 0, cheio = 0, nr = 0, nc = 0; for (let i = 0; i < 400; i++) { m.rootT = 0; const r = bate({ area: true, skill: true, root: 3 }); assert.ok(!r.miss && r.n > 0); if (r.tipo === "raspa") assert.ok(!r.crit && m.rootT <= 0), (rasp += r.n), nr++; else if (!r.crit) (cheio += r.n), nc++; }
  assert.ok(nr > 50 && nc > 5 && rasp / nr < (cheio / nc) * 0.5, `${nr} ${nc}`); let errou = 0; for (let i = 0; i < 200; i++) errou += +bate({ skill: true }).miss; assert.ok(errou > 30, "golpe num alvo só ainda erra");
});
ok("montaria: nível 10, comprada por 2.000, e chamada pelo atalho", () => {
  const { l: [a] } = monta("mina-1", 10, ["mago"]), W = a.W, ch = a.ch; assert.equal(ch.d.skills.montar, 1); assert.ok(ch.d.bar.includes("s:montar"), "não foi pra barra sozinha");
  const novo = new Character(fighter("mago", 9, false)); assert.ok(!novo.d.skills.montar, "antes do 10 ninguém tem");
  const q = { ch, W, perto: () => true } as never, compra = (id: string) => ACOES.compraMontaria(q, "rui", id).ok;
  ch.d.gold = 1999, ch.d.montarias = []; assert.ok(!compra("monta-baio")); ch.d.gold = 60000; assert.ok(!compra("monta-malhado"), "a de nível 32 não é pra ele"); assert.ok(compra("monta-baio")); assert.equal(ch.d.gold, 58000); ch.d.level = 9; assert.ok(!compra("monta-alazao")); ch.d.level = 10;
  W.podeMontar = false; W.cast("montar"); assert.ok(!W.montando, "em masmorra não"); W.podeMontar = true; W.combatT = 0; W.cast("montar"); for (let i = 0; i < 30; i++) W.update(DT); assert.equal(W.montado?.id, "monta-baio"); assert.ok(!(W.wait("montar") > 0) && ch.d.mp === ch.stats.mpMax, "não gasta nada");
  W.cast("montar"); assert.ok(!W.montado, "de novo, desce"); W.combatT = 5; W.cast("montar"); assert.ok(!W.montando, "em luta não vem");
});
ok("largar no chão: fica no mundo, e outro jogador pega", () => {
  const { A, l: [a, b] } = monta("mina-1", 20, ["guerreiro", "mago"], false); const it = { uid: "x1", tpl: "pocao-vida-p", qty: 7 }; a.ch.d.inv = [{ item: it, x: 0, y: 0 }] as never; b.ch.d.inv = [];
  assert.ok(ACOES.joga({ ch: a.ch, W: a.W, perto: () => true } as never, "x1").ok); assert.equal(a.ch.d.inv.length, 0); const c = A.corpses.find((q) => q.chao)!; assert.ok(c && c.items.length === 1); assert.ok(!ACOES.joga({ ch: a.ch, W: a.W, perto: () => true } as never, "x1").ok, "não larga duas vezes");
  const v = corpo(c, "j1"); assert.ok(v.meu && v.chao && !v.b && v.itens.length === 1); b.W.moveTo(c.x, c.z); b.W.take(c, "all"); assert.equal(b.ch.count("pocao-vida-p"), 7); for (let i = 0; i < 60; i++) A.passa(DT); assert.ok(!A.corpses.includes(c), "vazia, some");
});
ok("a sacolinha fica depois que o corpo some, e no fim é de quem passar", () => {
  const { A, l: [a, b] } = monta("mina-1", 20, ["guerreiro", "mago"], false), m = A.mobs.find((q) => !q.sim.tpl.boss)!; perto(a.W, m); m.deu = new Map([["j0", 10]]); m.stole = 50; m.sim.hp = 0; a.W.bury(m); const c = A.corpses.at(-1)!; A.mobs.length = 0; a.W.moveTo(1, 1);
  const anda = (s: number) => { for (let i = 0; i < s; i++) a.W.corposEVagas(1, []); }; assert.ok(temCorpo(c)); assert.equal(parteDe(c, "j1"), null, "ainda é do dono"); anda(80); assert.ok(!temCorpo(c) && A.corpses.includes(c), "o corpo sumiu, a sacolinha não"); anda(40); assert.ok(parteDe(c, "j1"), "agora é de quem passar"); anda(170); assert.ok(A.corpses.includes(c)); anda(20); assert.ok(!A.corpses.includes(c)); void b;
});
// dois jogadores do mesmo nível, um contra o outro, usando tudo que têm
const duelam = (A: Arena, a: J, b: J, rng: Rng) => {
  a.W.moveTo(b.W.me.x + 3, b.W.me.z); const d = { a: a.W, b: b.W, x: b.W.me.x, z: b.W.me.z, conta: PVP.conta, t: PVP.dura }; a.W.duelo = b.W.duelo = d; let t = 0; const fins: string[] = [];
  for (; a.W.duelo && t < 200; t += DT) {
    if (d.conta <= 0) for (const j of [a, b]) { const m = j.W.rivais[0]; if (!m) continue; if (j.W.target !== m && !m.sim.hide) j.W.attack(m); if (!j.W.chan && rng.chance(0.2)) { const id = rng.pick(j.sk); if (cabe(j.W, id)) j.W.cast(id); } }
    A.passa(DT); for (const j of [a, b]) { for (const e of j.W.events) if (e.k === "duelo" && !["conta", "vale"].includes(e.fase)) fins.push(e.fase); else if (e.k === "die") fins.push("morreu"); j.W.events.length = 0; }
  }
  return { t: t - PVP.conta, fins };
};
ok("Mira da Caçadora: mora nela, não no alvo. Cinco acertos em bichos diferentes, e o próximo, automático ou área, é crítico certo", () => {
  const { A, l: [a] } = monta("mina-1", 1, ["cacador"]), W = a.W, P = W as unknown as { hitMob(m: Mob, k: number, o?: object): void }, l = A.mobs.filter((q) => !q.sim.tpl.boss).slice(0, 3); for (const m of l) (m.sim.hp = m.sim.stats.hpMax = 1e6), (m.sim.stats.eva = 0); a.ch.stats.critRate = 0; a.ch.stats.acc = 1e6; W.target = l[0];
  const bate = (alvos: Mob[], o: object) => { W.events.length = 0; const act = { done: false }; for (const m of alvos) P.hitMob(m, 1, { ...o, act }); return W.events.filter((e) => e.k === "dmg").map((e) => (e as { crit: boolean }).crit); };
  for (let i = 0; i < 5; i++) { assert.equal(W.mec.n, i); assert.deepEqual(bate([l[i % 3]], i % 2 ? { skill: true } : { auto: true }), [false]); } assert.ok(W.mec.cheia); l[1].sim.state = "dead"; bate([l[1]], { auto: true }); assert.ok(W.mec.cheia, "flecha em bicho caído levou a mira"); l[1].sim.state = l[0].sim.state;
  assert.deepEqual(bate([l[2]], { auto: true }), [true], "automático com a mira cheia"); assert.equal(W.mec.n, 0);
  for (let i = 0; i < 5; i++) assert.deepEqual(bate(l, { skill: true, area: true }), [false, false, false]); assert.equal(W.mec.n, 5, "área conta uma vez"); assert.deepEqual(bate(l, { skill: true, area: true }), [true, true, true]); assert.equal(W.mec.n, 0);
  // a Chuva de Flechas de verdade: gasta a mira só na primeira leva
  a.ch.d.skills.chuva = 1; const id = Object.values(SKILL).find((s) => s.cls === "cacador" && s.kind === "ground" && s.power)!.id; a.ch.d.skills[id] = 1; a.ch.d.mp = 1e4; W.mec.n = 5; const z = W as unknown as { zoneFx: object[]; meuChao(dt: number): void }; perto(W, l[0]); W.target = l[0]; W.cd = {}; W.cast(id); assert.equal(z.zoneFx.length, 1, `${id} não foi pro chão`); (z.zoneFx[0] as { x: number; z: number }).x = l[0].x; (z.zoneFx[0] as { z: number }).z = l[0].z; const levas: boolean[] = []; for (let i = 0; i < 3; i++) { W.events.length = 0; z.meuChao(1.01); levas.push(...W.events.filter((e) => e.k === "dmg" && e.who === l[0].id).map((e) => (e as { crit: boolean }).crit)); } assert.equal(levas[0], true, "a primeira leva é crítica"); assert.ok(levas.length > 1 && !levas.slice(1).some(Boolean), "as outras não"); assert.equal(W.mec.n, 0);
});
ok("Elementos do Mago: o cajado deixa a marca arcana, uma magia só já reage no nível 1, e a magia nova fica pra próxima", () => {
  const { A, l: [a] } = monta("mina-1", 1, ["mago"]), W = a.W, P = W as unknown as { hitMob(m: Mob, k: number, o?: object): void }, m = A.mobs.find((q) => !q.sim.tpl.boss)!; (m.sim.hp = m.sim.stats.hpMax = 1e6), (m.sim.stats.eva = 0); a.ch.stats.acc = 1e6;
  const bate = (o: object) => { W.events.length = 0; P.hitMob(m, 1, { ...o, act: { done: false } }); return W.events.filter((e) => e.k === "mec").map((e) => (e as { id: string }).id); };
  assert.deepEqual(bate({ auto: true }), []); assert.equal(m.elem, "arcano"); assert.deepEqual(bate({ skill: true, elem: "fogo" }), ["ruptura"]); assert.equal(m.elem, "fogo"); assert.deepEqual(bate({ skill: true, elem: "gelo" }), [], "cedo demais"); assert.equal(m.elem, "gelo"); assert.deepEqual(bate({ auto: true }), []); assert.equal(m.elem, "gelo", "o cajado não apaga marca"); m.reageT = 0;
  assert.deepEqual(bate({ skill: true, elem: "raio" }), ["conducao"]); m.reageT = 0; assert.deepEqual(bate({ skill: true, elem: "fogo" }), ["estouro"]); m.reageT = 0; assert.deepEqual(bate({ skill: true, elem: "fogo" }), []); assert.deepEqual(bate({ skill: true, elem: "gelo" }), ["vapor"]);
  // quem sofre a reação bate mais fraco, e o fraco não apaga o forte
  W.pendingHit = []; m.reageT = 0; m.dullT = 0; bate({ skill: true, elem: "arcano" }); const h = W.pendingHit.find((q) => q.mob === m)!; assert.ok(h.odio! < 1, "a reação não toma o chefe do tanque"); P.hitMob(m, h.power, h); assert.deepEqual([m.dullT, m.dullV], [4, 10]); m.dullV = 20; P.hitMob(m, h.power, h); assert.equal(m.dullV, 20);
});
ok("habilidades com a cara da classe: cada uma mexe com a mecânica do jeito que a descrição diz", () => {
  type P = { hitMob(m: Mob, k: number, o?: object): void; zoneFx: { t: number }[]; blasts: unknown[]; meuChao(dt: number): void };
  const cena = (c: ClassId, quantos = 1) => { const { A, l: [a] } = monta("mina-1", 50, [c]), W = a.W, l = A.mobs.filter((q) => !q.sim.tpl.boss).slice(0, quantos); a.ch.stats.acc = 1e6; a.ch.stats.critRate = 0; A.mobs.length = 0; A.occ.clear(); W.target = null; let k = 0;
    for (const [i, j] of Array.from({ length: 49 }, (_, q) => [(q % 7) - 3, Math.floor(q / 7) - 3]).filter(([i, j]) => i || j).sort((p, q) => Math.max(Math.abs(p[0]), Math.abs(p[1])) - Math.max(Math.abs(q[0]), Math.abs(q[1])))) if (k < l.length && W.free(W.me.x + i, W.me.z + j)) { const m = l[k++]; (m.x = m.fx = W.me.x + i), (m.z = m.fz = W.me.z + j), m.pos.set(m.x, 0, m.z), A.mobs.push(m), A.occ.add(key(m.x, m.z)); (m.sim.hp = m.sim.stats.hpMax = 1e7), (m.sim.stats.eva = 0), (m.stun = 99), (m.angry = true); }
    assert.equal(k, quantos, "não coube a cena"); W.target = l[0];
    const usa = (id: string, s = 1.2) => { a.ch.d.skills[id] ??= 1; W.cds = {}, (W.gcd = 0), (W.me.atk = 9), (a.ch.d.hp = a.ch.stats.hpMax); if (c !== "guerreiro") a.ch.d.mp = a.ch.stats.mpMax; const h = l.map((m) => m.sim.hp); W.target = l[0]; W.cast(id); assert.ok(W.cds[id] > 0, `${id} não saiu`); const cd = W.cds[id]; for (let t = 0; t < s; t += DT) (W.me.atk = 9), l.forEach((m) => (m.stun = 99)), W.meusGolpes(DT); return { d: l.map((m, i) => h[i] - m.sim.hp), cd }; };
    return { A, a, W, l, usa, P: W as unknown as P }; };
  { const o = cena("guerreiro"); o.a.ch.d.mp = 50; o.usa("triplo"); const triplo = o.a.ch.d.mp - (50 - 25); assert.equal(Math.round(triplo), 9 + 4 + 4); }
  { const o = cena("guerreiro"), st = (mp: number) => { o.a.ch.d.mp = mp; o.l[0].stun = 0; o.a.ch.d.skills.abalo = 1; o.W.cds = {}, (o.W.gcd = 0); o.W.pendingHit = []; o.W.cast("abalo"); return Math.max(0, ...o.W.pendingHit.map((h) => h.stun ?? 0)); }; assert.equal(st(60), 0); assert.equal(st(100), 1, "Abalo com a barra cheia atordoa"); }
  { const o = cena("paladino"); o.a.ch.stats.block = 10; o.W.mec.n = 0; o.usa("sagrado"); assert.equal(o.W.mec.n, 2); o.usa("pancada"); assert.equal(o.W.mec.n, 4); o.W.mec.n = 1; o.usa("julgamento"); assert.equal(o.W.mec.n, 2, "Julgamento conta um"); o.W.mec.n = 3; o.W.events.length = 0; o.usa("julgamento"); assert.equal(o.W.mec.n, 0); assert.ok(o.W.events.some((e) => e.k === "mec" && e.id === "juramento")); }
  { const o = cena("barbaro", 3), m = (n: number) => { let t = 0; for (let i = 0; i < 60; i++) (o.W.mec.n = n), (t += o.usa("machadada", 0.6).d[0]); return t; }, k = m(100) / m(0); assert.ok(k > 1.2 && k < 1.4, `Machadada com a Fúria cheia: ${k}`); o.W.mec.n = 0; o.usa("pisao"); assert.equal(Math.round(o.W.mec.n), 14 * 3); }
  { const o = cena("cacador"); o.W.mec.n = 0; o.usa("trio"); assert.equal(o.W.mec.n, 3); o.W.mec.n = 0; o.l[0].rootT = 9; o.usa("certeiro"); assert.equal(o.W.mec.n, 2, "inimigo preso conta em dobro"); }
  { const o = cena("mago", 6), longe = o.l.slice(1).filter((m) => cheb(m.x, m.z, o.l[0].x, o.l[0].z) === 2).length; assert.ok(longe > 0); const pega = (marca: boolean) => { for (const m of o.l) (m.elem = undefined), (m.elemT = 0), (m.reageT = 0); if (marca) (o.l[0].elem = "gelo"), (o.l[0].elemT = 8); o.W.pendingHit = []; return o.usa("bola").d.filter((x) => x > 0).length; }; const sem = pega(false), com = pega(true); assert.ok(com > sem, `Bola em alvo marcado: ${com} contra ${sem}`);
    const reage = (foco: boolean) => { o.W.buffs = foco ? [{ id: "foco", name: "", t: 9, max: 9, v: 0 }] as never : []; const m = o.l[0]; (m.elem = "gelo"), (m.elemT = 8), (m.reageT = 0); o.W.pendingHit = []; o.P.hitMob(m, 1, { skill: true, elem: "fogo", act: { done: false } }); return o.W.pendingHit.find((h) => h.mob === m)!.power; }; assert.ok(Math.abs(reage(true) / reage(false) - 1.25) < 1e-6); }
  { const o = cena("bardo"), canta = (id: string) => (o.W.buffs = id ? [{ id, name: "", t: 1e9, max: 1e9, v: 0 }] as never : []); let base = 0, marcha = 0, eco = 0; for (let i = 0; i < 80; i++) canta(""), (base += o.usa("nota", 0.9).d[0]), canta("marcha"), (marcha += o.usa("nota", 0.9).d[0]), canta("cantiga-eco"), (eco += o.usa("nota", 0.9).d[0]); assert.ok(Math.abs(marcha / base - 1.25) < 0.08, `Marcha ${marcha / base}`); assert.ok(Math.abs(eco / base - 1.35) < 0.1, `Eco ${eco / base}`);
    canta(""); const cd = o.usa("nota").cd; canta("hino-tempestade"); assert.ok(o.usa("nota").cd < cd * 0.6); canta("hino-lamina"); o.l[0].dots = []; o.usa("nota"); assert.ok(o.l[0].dots.length, "sangra"); canta("hino-muralha"); o.l[0].dullT = 0; o.usa("nota"); assert.equal(o.l[0].dullV, 12);
    o.W.buffs = [{ id: "marcha", name: "", t: 1e9, max: 1e9, v: 0 }, { id: "hino-lamina", name: "", t: 2, max: 5, v: 0 }] as never; o.usa("rufo", 0); assert.equal(o.W.buffs.find((b) => b.id === "hino-lamina")!.t, 7); assert.equal(o.W.cancao, "marcha", "a que ecoa não vira a canção"); }
});
ok("Posturas do Guerreiro: cada uma muda dano, defesa e raiva como diz, espera pra trocar, e fica guardada", () => {
  const { A, l: [a] } = monta("mina-1", 20, ["guerreiro"]), W = a.W, P = W as unknown as { hitMob(m: Mob, k: number, o?: object): void; golpeado(m: Mob, r: object, magic: boolean): number; leech: number }, m = A.mobs.find((q) => !q.sim.tpl.boss)!; a.ch.stats.acc = 1e6; a.ch.stats.critRate = 0; m.sim.stats.eva = 0; m.sim.stats.hpMax = 1e9;
  const poe = (p: "ofensiva" | "defensiva" | "oportunista") => { W.mec.trocaT = 0; if (W.mec.postura !== p) assert.ok(W.poePostura(p)); assert.equal(a.ch.d.postura ?? "ofensiva", p); };
  const dano = (lento: boolean) => { let t = 0; P.leech = 0; for (let i = 0; i < 900; i++) { m.sim.hp = 1e9; m.slowT = lento ? 9 : 0; m.odio = new Map(); P.hitMob(m, 1, { auto: true, act: { done: true } }); t += 1e9 - m.sim.hp; } return t; }, odio = () => { m.sim.hp = 1e9; m.odio = new Map(); P.hitMob(m, 1, { auto: true, act: { done: true } }); return [...m.odio.values()].reduce((x, y) => x + y, 0) / (1e9 - m.sim.hp); };
  const leva = () => { a.ch.d.hp = a.ch.stats.hpMax = 1e7; a.ch.d.train.aparar = undefined as never; const d = a.ch.d.hp; W.mec.postura; P.golpeado(m, { dmg: 10000, miss: false, crit: false, blocked: false }, false); return d - a.ch.d.hp; }; const era = a.ch.passive.bind(a.ch); a.ch.passive = (k: string) => k !== "aparar" && k !== "contragolpe" && era(k);
  poe("ofensiva"); const of = dano(false), lo = leva(), oo = odio(); poe("defensiva"); const de = dano(false), ld = leva(), od = odio(); poe("oportunista"); const op = dano(false), lp = leva(), s0 = P.leech; const ab = dano(true);
  const perto = (x: number, y: number, n: string) => assert.ok(Math.abs(x - y) < 0.03, `${n}: ${x.toFixed(3)} em vez de ${y}`); perto(of / de, 1.15 / 0.9, "ofensiva e defensiva"); perto(op / de, 1, "oportunista em quem está solto"); perto(ab / op, 1.25 / 0.9, "oportunista em quem está lento"); perto(lo / lp, 1.1, "apanha mais"); perto(ld / lp, 0.85, "apanha menos"); perto(od / oo, 1.6, "irrita mais"); assert.ok(s0 === 0 && Math.abs(P.leech / ab - 0.08) < 0.002, "vida de volta só em alvo aberto");
  assert.ok(!W.poePostura("ofensiva"), "trocou cedo demais"); W.mec.update(3.1); assert.ok(W.poePostura("ofensiva")); assert.ok(!W.poePostura("inventada" as never));
  a.ch.d.postura = "defensiva"; assert.equal(new TileWorld(a.ch, { blocked: () => false, passa: () => true } as never, new Rng(1), [], [0, 0], V(), V, () => false, new Arena(true)).mec.postura, "defensiva", "volta como saiu"); const { l: [b] } = monta("mina-1", 20, ["mago"]); assert.ok(!b.W.poePostura("defensiva"), "postura é só do Guerreiro");
});
ok("Juramento: habilidade também conta, e o quinto golpe pega quem está colado", () => {
  const { A, l: [a] } = monta("mina-1", 20, ["paladino"]), W = a.W, P = W as unknown as { hitMob(m: Mob, k: number, o?: object): void }, [m, q, r] = A.mobs.filter((k) => !k.sim.tpl.boss); for (const [k, x] of [[m, 1], [q, 2], [r, 6]] as [Mob, number][]) (k.x = W.me.x + x), (k.z = W.me.z), (k.angry = true), (k.sim.hp = k.sim.stats.hpMax = 1e9); a.ch.stats.acc = 1e6; a.ch.d.dons = {};
  for (let i = 0; i < 5; i++) { assert.equal(W.mec.n, i); W.pendingHit = []; P.hitMob(m, 1, { [i % 2 ? "skill" : "auto"]: true, act: { done: false } }); } assert.equal(W.mec.n, 0); const h = (k: Mob) => W.pendingHit.filter((x) => x.mob === k).reduce((t, x) => t + x.power, 0); assert.equal(h(m), 0.65); assert.equal(h(q), 0.325); assert.equal(h(r), 0);
  a.ch.d.dons = { "juramento-ardente": 3 }; for (let i = 0; i < 5; i++) { W.pendingHit = []; P.hitMob(m, 1, { auto: true, act: { done: false } }); } assert.equal(h(m), 0.65); assert.ok(Math.abs(h(q) - 0.325 * 1.75) < 1e-9, "a passiva só aumenta em volta"); assert.equal(h(r), 0);
});
ok("Luz Viva: o dano do Clérigo cura quem está pior, e a cura dele queima quem está na briga em volta de quem foi curado", () => {
  const { A, l: [a, b] } = monta("mina-1", 20, ["clerigo", "guerreiro"]), W = a.W, P = W as unknown as { hitMob(m: Mob, k: number, o?: object): void }, l = A.mobs.filter((k) => !k.sim.tpl.boss), [m, quieto] = l; b.W.moveTo(W.me.x + 1, W.me.z); const cola = (k: Mob, bravo: boolean) => { (k.x = b.W.me.x + 1), (k.z = b.W.me.z + (bravo ? 0 : 1)), (k.angry = bravo), (k.sim.hp = k.sim.stats.hpMax = 1e9); }; cola(m, true), cola(quieto, false); a.ch.stats.acc = 1e6; const ch = b.ch; W.aliados = [{ id: "j1", w: b.W.me, grupo: () => true, vida: () => ({ hp: ch.d.hp, max: ch.stats.hpMax, caido: false }), cura: (k: number) => { const n = Math.round(Math.min(ch.stats.hpMax - ch.d.hp, ch.stats.hpMax * k)); ch.d.hp += n; return n; }, leva() {}, recebe() {}, anjo() {}, levanta() {} }]; A.passa(DT);
  const roda = () => { for (let i = 0; i < 3; i++) W.mec.update(0.6); }; a.ch.d.hp = a.ch.stats.hpMax; b.ch.d.hp = 10; W.combatT = 5; P.hitMob(m, 3, { skill: true, act: { done: false } }); const d = 1e9 - m.sim.hp; roda(); const veio = b.ch.d.hp - 10; assert.ok(veio > 0 && veio <= d * 0.25 + 2, `curou ${veio} de ${d}`); assert.equal(a.ch.d.hp, a.ch.stats.hpMax);
  b.ch.d.hp = b.ch.stats.hpMax; a.ch.d.hp = 10; P.hitMob(m, 3, { skill: true, act: { done: false } }); roda(); assert.ok(a.ch.d.hp > 10, "sozinho no aperto, cura ele mesmo");
  a.ch.d.hp = a.ch.stats.hpMax; b.ch.d.hp = Math.round(b.ch.stats.hpMax * 0.3); a.ch.d.mp = 1e4; W.cds = {}; W.gcd = 0; W.pendingHit = []; quieto.angry = false; W.cast("alento"); assert.ok(b.ch.d.hp > b.ch.stats.hpMax * 0.3, "Alento curou o amigo"); assert.ok(W.pendingHit.some((h) => h.mob === m && h.power === 0.4), "queima quem está na briga"); assert.ok(!W.pendingHit.some((h) => h.mob === quieto), "curar não chama quem está quieto");
});
ok("arqueiro correndo e atirando: quem é de perto alcança. Atirar andando deixa mais lento e a flecha mais fraca, parado não", () => {
  const campo = { blocked: (x: number, z: number) => Math.abs(x) > 40 || Math.abs(z) > 40, passa: () => true };
  const dois = (c: ClassId, lv: number, s: number) => { const rng = new Rng(s), A = new Arena(true), l = ([c, "cacador"] as ClassId[]).map((k, i) => { const ch = new Character(fighter(k, lv, false)), W = new TileWorld(ch, campo as never, rng, [], [i ? 14 : 8, 0], V(), V, () => false, A); W.eu = "j" + i; W.companheiro = () => false; W.moveTo(i ? 14 : 8, 0); return { W, ch, sk: Object.keys(ch.d.skills).filter((id) => SKILL[id] && !["passive", "revive", "monta", "channel"].includes(SKILL[id].kind)) }; }); l[0].W.duelo = l[1].W.duelo = { a: l[0].W, b: l[1].W, x: 0, z: 0, conta: 0, t: 99 }; return { A, a: l[0], b: l[1], rng }; };
  for (const c of ["guerreiro", "barbaro", "paladino", "ladino"] as ClassId[]) { let acertos = 0, t = 0;
    for (let s = 1; s <= 6; s++) { const { A, a, b, rng } = dois(c, 30, s * 7); for (let k = 0; a.W.duelo && k < 30; k += DT, t += DT) { const q = Math.atan2(b.W.me.z, b.W.me.x) + 0.5; if (!b.W.me.path.length) b.W.walkTo(Math.round(Math.cos(q) * 14), Math.round(Math.sin(q) * 14));
      for (const j of [a, b]) { const m = j.W.rivais[0]; if (!m) continue; if (j.W.target !== m && !m.sim.hide) j.W.attack(m); if (!j.W.chan && rng.chance(0.2)) { const id = rng.pick(j.sk); if (cabe(j.W, id) && (j === a || !SKILL[id].conj)) j.W.cast(id); } } const v = b.ch.d.hp; A.passa(DT); if (b.ch.d.hp < v) acertos++; for (const j of [a, b]) j.W.events.length = 0; } }
    assert.ok((acertos / t) * 10 > 1.8, `${c}: ${((acertos / t) * 10).toFixed(1)} acertos em 10 s`); }
  // a penalidade: 30% mais lento por um segundo e flecha 25% mais fraca; o Passo de Caça corta pela metade
  const tira = (corre: boolean, caca = false) => { const { A, b } = dois("guerreiro", 30, 3), W = b.W, m = W.rivais[0]; if (caca) W.buffs.push({ id: "passo-caca", t: 99, max: 99, v: 0 } as never); for (let i = 0; i < 10; i++) A.passa(DT); const v = W.vel; W.attack(m); W.me.atk = 0; if (corre) W.walkTo(14, 12); let p = 0; for (let i = 0; i < 12 && !p; i++) A.passa(DT), (p = W.pendingHit.find((h) => h.auto)?.power ?? 0); return [p, W.vel / v]; };
  const parado = tira(false), anda = tira(true), caca = tira(true, true); assert.deepEqual(parado, [1, 1]); assert.ok(Math.abs(anda[0] - 0.75) < 1e-6 && Math.abs(anda[1] - 0.7) < 1e-6, String(anda)); assert.ok(Math.abs(caca[0] - 0.875) < 1e-6 && Math.abs(caca[1] - 0.85) < 1e-6, String(caca));
});
ok("Recuo com Leque: pula três pra trás, pega quem ficou na frente, e divide a recarga com o Salto para Trás", () => {
  const { A, l: [a] } = monta("mina-1", 30, ["cacador"]), W = a.W, l = A.mobs.filter((q) => !q.sim.tpl.boss); a.ch.d.skills["recuo-leque"] = 1; const B = new Arena(true), ch = a.ch, M = new TileWorld(ch, { blocked: (x: number, z: number) => Math.abs(x) > 20 || Math.abs(z) > 20, passa: () => true } as never, new Rng(4), [{ monster: "urso", x: 12, z: 12, radius: 3, groups: 1, groupSize: [4, 4], respawn: 9999, levels: [30, 30] }] as never, [0, 0], V(), V, () => false, B); void W, void l;
  const q = B.mobs, pos: [number, number][] = [[2, 0], [2, 2], [-2, 0], [9, 0]]; B.occ.clear(); pos.forEach(([x, z], k) => { const m = q[k]; (m.x = m.fx = m.pos.x = x), (m.z = m.fz = m.pos.z = z), (m.sim.hp = m.sim.stats.hpMax = 1e7), (m.sim.stats.eva = 0), B.occ.add(key(x, z)), (m.stun = 99); }); M.target = q[0]; M.cds = {}; M.gcd = 0; ch.d.mp = 999; M.auto = false as never; (M as unknown as { minhaVez(d: number): void }).minhaVez(0.01); M.cast("recuo-leque"); assert.ok(M.me.x <= -3 || M.me.fx <= 0, `foi pra ${M.me.x}`); assert.ok((M.cds["recuo-leque"] ?? 0) > 11 && (M.cds.recuo ?? 0) > 11, "a recarga é das duas");
  for (let t = 0; t < 1; t += DT) M.meusGolpes(DT); const d = q.slice(0, 4).map((m) => m.sim.stats.hpMax - m.sim.hp); assert.ok(d[0] > 0 && d[1] > 0, `frente: ${d}`); assert.equal(d[2], 0, "pegou quem estava atrás"); assert.equal(d[3], 0, "pegou longe");
});
ok("duelo: as oito classes, todas contra todas, no nível 20 e no 40", () => {
  const tempos: number[] = [], ganha: Record<string, number> = {}, lutas: Record<string, number> = {};
  for (const lv of [20, 40]) for (let i = 0; i < 8; i++) for (let j = i; j < 8; j++) for (const s of (process.env.SEM ?? "1,2").split(",").map(Number)) {
    const { A, l: [a, b], rng } = monta("mina-1", lv, [CLS[i], CLS[j]], false, s * 97 + i * 8 + j); A.mobs.length = 0; A.zones.length = 0; A.occ.clear(); const xp = a.ch.d.xp + b.ch.d.xp, r = duelam(A, a, b, rng); tempos.push(r.t);
    assert.ok(!r.fins.includes("morreu"), "no duelo ninguém morre"); assert.equal(r.fins.length, 2, r.fins.join()); assert.equal(a.ch.d.xp + b.ch.d.xp, xp); assert.ok(!a.W.duelo && !b.W.duelo && !a.W.target && !b.W.target && a.ch.d.hp > 0 && b.ch.d.hp > 0);
    if (i !== j && !r.fins.includes("empate")) { const v = (a.ch.d.feitos?.v ? CLS[i] : CLS[j]); ganha[v] = (ganha[v] ?? 0) + 1; } if (i !== j) for (const q of [CLS[i], CLS[j]]) lutas[q] = (lutas[q] ?? 0) + 1;
  }
  tempos.sort((x, y) => x - y); const q = (k: number) => Math.round(tempos[Math.floor(k * (tempos.length - 1))]); console.log(`duelos: ${tempos.length}, duração ${q(0.1)} s, ${q(0.5)} s, ${q(0.9)} s (10%, meio, 90%); ganha: ${CLS.map((c) => `${c} ${Math.round(((ganha[c] ?? 0) / lutas[c]) * 100)}%`).join(", ")}`);
  assert.ok(q(0.5) >= 12 && q(0.5) <= 45, `meio ${q(0.5)} s`);
});
ok("duelo: só entre os dois, sai do círculo perde, monstro que se mete encerra, e golpe no ar não passa do fim", () => {
  const { A, l: [a, b, c] } = monta("mina-1", 20, ["guerreiro", "mago", "ladino"], false); for (const j of [b, c]) j.W.moveTo(a.W.me.x + 1, a.W.me.z); assert.equal(a.W.rivais.length, 0); const d = { a: a.W, b: b.W, x: a.W.me.x, z: a.W.me.z, conta: 0, t: 99 }; a.W.duelo = b.W.duelo = d;
  assert.equal(a.W.rivais.length, 1); assert.equal(c.W.rivais.length, 0); assert.ok(!c.W.alvos.some((m) => m.gente)); const m = a.W.rivais[0]; a.W.attack(m); a.W.pendingHit.push({ mob: m, t: 1, power: 9 }); d.x += 60; A.passa(DT); assert.ok(!a.W.duelo); const hp = b.ch.d.hp; for (let i = 0; i < 40; i++) { for (const q of A.mobs) q.stun = 9; /* os da mina reparam de longe: aqui só interessa o golpe do duelo */ A.passa(DT); } for (const q of A.mobs) q.stun = 0; assert.ok(b.ch.d.hp >= hp, "golpe depois do fim");
  const e = { a: a.W, b: b.W, x: a.W.me.x, z: a.W.me.z, conta: 0, t: 99 }; a.W.duelo = b.W.duelo = e; A.sai(b.W); assert.ok(!a.W.duelo, "quem sai do jogo perde"); assert.equal(a.ch.d.feitos?.v ?? 0, 1);
});
ok("quem ele perseguia saiu do jogo: acha outro, ou volta pra casa", () => {
  const { A, l: [a, b] } = monta("mina-1", 20, ["guerreiro", "mago"]), m = A.mobs.find((q) => !q.sim.tpl.boss)!; perto(a.W, m); perto(b.W, m); a.W.anger(m); a.W.odeia(m, "", 50), b.W.odeia(m, "", 5); for (let i = 0; i < 5; i++) A.passa(DT);
  A.sai(a.W); assert.equal(m.dono, b.W); assert.ok(m.angry); A.sai(b.W); assert.ok(!m.angry && !m.dono);
});
ok("morrer solta só quem estava com você", () => {
  const { A, l: [a, b] } = monta("mina-1", 20, ["guerreiro", "mago"], false), [p, q] = A.mobs.filter((k) => !k.sim.tpl.boss); perto(a.W, p); perto(b.W, q); a.W.anger(p, true), b.W.anger(q, true); b.W.odeia(q, "", 9); a.ch.d.hp = 1; a.ch.stats.eva = 0; for (let i = 0; i < 40 && !a.W.me.dead; i++) a.W.castigo(9999, p, false);
  assert.ok(a.W.me.dead); assert.ok(!p.angry); assert.ok(q.angry && q.dono === b.W);
});
ok("gente não tranca gente, monstro não entra em cima de ninguém", () => {
  const { A, l: [a, b] } = monta("mina-1", 20, ["guerreiro", "mago"]); b.W.moveTo(a.W.me.x, a.W.me.z); assert.equal(cheb(b.W.me.x, b.W.me.z, a.W.me.x, a.W.me.z), 1, "quem chega cai do lado"); assert.ok(b.W.cabe(a.W.me.x, a.W.me.z), "andando, um passa pelo outro"); assert.ok(!a.W.free(a.W.me.x, a.W.me.z)); b.W.moveTo(a.W.me.x + 1, a.W.me.z); assert.ok(A.pes.has(key(a.W.me.x, a.W.me.z)));
});
const GRUTA = FLOORS.find((f) => f.zones.some((z) => z.monster === "morcego" && !z.mix))!.id;
for (const andar of ["mina-1", GRUTA]) ok(`${andar} é de todos: os bandos voltam com gente lá dentro, mas nunca na frente de ninguém`, () => {
  const { A, l: [a, b] } = monta(andar, 20, ["guerreiro", "mago"], false), m = A.mobs.find((q) => !q.sim.tpl.boss && (andar === "mina-1" || q.sim.tpl.id === "morcego"))!, z = m.zone, casa = m.home; perto(a.W, m); for (const q of A.mobs.filter((k) => k.zone === z)) (q.sim.hp = 0), a.W.bury(q);
  const volta = () => A.mobs.some((q) => q.zone === z), passa = (seg: number) => { for (let i = 0; i < seg * 4; i++) { A.passa(0.25); for (const j of [a, b]) (j.ch.d.hp = j.ch.stats.hpMax), (j.W.events.length = 0); } };
  const f = FLOORS.find((q) => q.id === andar)!; let longe: [number, number] | null = null; for (let i = 0; i < f.open.length && !longe; i++) { const x = f.ox + (i % FS), y = f.oz + ((i / FS) | 0); if (f.open[i] === 1 && cheb(x, y, ...casa) > 18) longe = [x, y]; }
  const aqui: [number, number] = [a.W.me.x, a.W.me.z]; a.W.moveTo(...longe!), b.W.moveTo(...longe!); passa(300); assert.ok(!volta(), "voltou cedo demais"); a.W.moveTo(...aqui); a.W.follow = false; passa(300); assert.ok(!volta(), "nasceu na cara de quem estava ali"); a.W.moveTo(...longe!); passa(25); assert.ok(volta(), "devia ter voltado, com os dois ainda lá dentro");
});
ok("morcego fica ao alcance de quem luta de perto a maior parte do tempo", () => {
  const { A, l: [a] } = monta(GRUTA, 20, ["guerreiro"], false), m = A.mobs.find((q) => q.sim.tpl.id === "morcego")!; for (const q of [...A.mobs]) if (q !== m) (q.sim.hp = 0), a.W.bury(q); perto(a.W, m); a.W.anger(m); a.W.follow = false; let ao = 0, n = 0;
  for (let i = 0; i < 90 / DT; i++) { A.passa(DT); a.W.target = null; a.ch.d.hp = a.ch.stats.hpMax; m.sim.hp = m.sim.stats.hpMax; a.W.events.length = 0; if (i > 5 / DT) n++, cheb(m.x, m.z, a.W.me.x, a.W.me.z) <= 1 && ao++; }
  console.log(`  morcego colado ${Math.round((100 * ao) / n)}% do tempo`); assert.ok(ao / n > 0.75, "foge demais");
});
// mutirão: oito robôs, uma classe cada, em todo tipo de masmorra. Morrem, voltam, saem e entram; nada pode quebrar
const casos: [string, number][] = [["urso-rei-3", 15], ["mina-3", 17], ["celeiro-3", 19], ["cripta-3", 22], ["esconderijo-3", 25], ["fortim-3", 28], ["serraria-3", 32], ["casulos-3", 35], ["moinho-3", 36], ["castelo-3", 40], ["pedreira-3", 45], ["pocos-3", 47], ["forte-3", 50]];
const so = process.argv.slice(2).filter((q) => /^\d+$/.test(q)).map(Number), furias = new Set<string>(); let mortos = 0, chefes = 0, quedas = 0;
for (const [i, [chao, lv]] of casos.entries()) if (!so.length || so.includes(i % 3)) ok(`oito jogadores no ${chao}`, () => {
  const { A, l, rng } = monta(chao, lv, CLS, true, 30 + i); let fora: J | null = null;
  for (const m of A.mobs.filter((q) => q.sim.tpl.boss)) m.sim.hp = m.sim.stats.hpMax *= 2;
  const alvos = [...A.mobs.filter((q) => !q.sim.tpl.boss).slice(0, 3), ...A.mobs.filter((q) => q.sim.tpl.boss)];
  for (const alvo of alvos) {
    for (const j of l) if (j !== fora) { if (j.W.me.dead) j.W.respawn(j.W.me.x, j.W.me.z); perto(j.W, alvo); j.W.attack(alvo); }
    for (let k = 0; k < 20 * 70 && alvo.sim.hp > 0; k++) {
      for (const j of l) {
        if (j === fora) continue;
        if (j.W.me.dead) { quedas++; j.W.respawn(j.W.me.x, j.W.me.z); perto(j.W, alvo); }
        if (!j.W.target) j.W.attack(alvo);
        if (!j.W.chan && rng.chance(0.15)) j.W.cast(rng.pick(j.sk)); if (rng.chance(0.03)) j.W.setDir(rng.int(-1, 1), rng.int(-1, 1)); else if (rng.chance(0.2)) j.W.setDir(0, 0);
      }
      if (k % 200 === 199) { if (fora) perto(fora.W, alvo), (fora = null); else (fora = rng.pick(l)), A.sai(fora.W); }
      A.passa(DT); for (const q of A.mecs) furias.add(q.v.d.k);
      for (const j of l) { for (const e of j.W.events) if (e.k === "kill") mortos++, e.mob.sim.tpl.boss && chefes++; j.W.events.length = 0; }
      if (k % 20 === 0) saudavel(A);
    }
  }
});
{
  // sessenta pessoas no mesmo chão: quanto custa um passo do servidor
  const { A, l } = monta("forte-1", 50, Array.from({ length: 60 }, (_, i) => CLS[i % 8]), false); const al = A.mobs.slice(); l.forEach((j, i) => (perto(j.W, al[i % al.length]), j.W.attack(al[i % al.length])));
  const t0 = performance.now(); for (let i = 0; i < 100; i++) A.passa(DT); const ms = (performance.now() - t0) / 100; ok("sessenta lutando cabem no tempo do servidor", () => assert.ok(ms < 25, `${ms.toFixed(1)} ms por passo`)); console.log(`60 lutando juntos: ${ms.toFixed(1)} ms por passo (o passo tem 50)`);
}
ok("habilidade também treina a arma: 1 em todo mundo, 2,5 no Mago, 2 no Clérigo e no Bardo", () => {
  for (const [cls, vale] of [["guerreiro", 1], ["ladino", 1], ["mago", 2.5], ["clerigo", 2], ["bardo", 2]] as const) for (const auto of [true, false]) {
    const ch = new Character(fighter(cls, 30, false)), A = new Arena(true), W = new TileWorld(ch, { blocked: (x: number, z: number) => Math.abs(x) > 20 || Math.abs(z) > 20, passa: () => true } as never, new Rng(4), [{ monster: "urso", x: 12, z: 12, radius: 2, groups: 1, groupSize: [1, 1], respawn: 9999, levels: [40, 40] }] as never, [0, 0], V(), V, () => false, A), m = A.mobs[0];
    ch.d.train[ch.weaponTrain] = [20, 0], (m.sim.hp = m.sim.stats.hpMax = 1e8); (W as unknown as { hitMob(m: unknown, p: number, o: object): void }).hitMob(m, 1, { sure: true, act: { done: false }, ...(auto ? { auto: true } : { skill: true }) }); assert.equal(ch.d.train[ch.weaponTrain][1], auto ? 1 : vale, `${cls} ${auto ? "automático" : "habilidade"}`);
  }
});
ok("golpe largo: pega quem está colado no alvo e na briga, nunca quem está longe, e execução é de um alvo só", () => {
  for (const s of classSkills("guerreiro").concat(classSkills("ladino"), classSkills("barbaro"), classSkills("paladino"))) if (s.exec || s.so || s.kind === "ring") assert.equal(largo(s), 0, s.id);
  for (const cls of ["guerreiro", "barbaro", "paladino", "ladino"] as const) {
    const ch = new Character(fighter(cls, 20, false)), W = new TileWorld(ch, { blocked: (x: number, z: number) => Math.abs(x) > 20 || Math.abs(z) > 20, passa: () => true } as never, new Rng(4), [{ monster: "urso", x: 12, z: 12, radius: 3, groups: 1, groupSize: [4, 4], respawn: 9999, levels: [20, 20] }] as never, [0, 0], V(), V, () => false, new Arena(true)), l = W.mobs;
    assert.ok(l.length >= 3); const pos: [number, number][] = [[1, 0], [1, 1], [5, 5]]; W.A.occ.clear(); l.slice(3).forEach((m) => ((m.x = m.fx = m.pos.x = -15), (m.z = m.fz = m.pos.z = -15))); pos.forEach(([x, z], k) => { const m = l[k]; (m.x = m.fx = m.pos.x = x), (m.z = m.fz = m.pos.z = z), (m.sim.hp = m.sim.stats.hpMax = 1e7), W.A.occ.add(key(x, z)), (m.stun = 99); });
    const id = { guerreiro: "brutal", barbaro: "machadada", paladino: "sagrado", ladino: "talho" }[cls]; W.target = l[0]; (W as unknown as { minhaVez(d: number): void }).minhaVez(0.01); ch.d.mp = 999; W.auto = false as never; W.cast(id); const h = W.pendingHit.filter((q) => q.mob === l[0] && q.largo); assert.ok(h.length, cls + " não bateu"); for (let t = 0; t < 1; t += DT) W.meusGolpes(DT);
    const d = l.map((m) => m.sim.stats.hpMax - m.sim.hp); assert.ok(d[0] > 0 || d[1] > 0, cls); assert.ok(d[1] > 0, cls + " não pegou o colado"); assert.equal(d[2], 0, cls + " pegou quem estava longe");
  }
});
ok("flecha que atravessa: só Tiro Certeiro e Tiro Triplo, de longe também, e só em quem está colado no alvo", () => {
  assert.deepEqual(classSkills("cacador").filter((s) => largo(s)).map((s) => s.id).sort(), ["certeiro", "perna", "trio", "veneno"]);
  for (const id of ["certeiro", "trio", "perna", "veneno"]) {
    const ch = new Character(fighter("cacador", 30, false)), W = new TileWorld(ch, { blocked: (x: number, z: number) => Math.abs(x) > 20 || Math.abs(z) > 20, passa: () => true } as never, new Rng(4), [{ monster: "urso", x: 12, z: 12, radius: 3, groups: 1, groupSize: [4, 4], respawn: 9999, levels: [20, 20] }] as never, [0, 0], V(), V, () => false, new Arena(true)), l = W.mobs;
    const pos: [number, number][] = [[5, 0], [5, 1], [8, 5]]; W.A.occ.clear(); l.slice(3).forEach((m) => ((m.x = m.fx = m.pos.x = -15), (m.z = m.fz = m.pos.z = -15))); pos.forEach(([x, z], k) => { const m = l[k]; (m.x = m.fx = m.pos.x = x), (m.z = m.fz = m.pos.z = z), (m.sim.hp = m.sim.stats.hpMax = 1e7), W.A.occ.add(key(x, z)), (m.stun = 99); });
    W.target = l[0]; (W as unknown as { minhaVez(d: number): void }).minhaVez(0.01); ch.d.mp = 999; W.auto = false as never; W.cast(id); for (let t = 0; t < 2; t += DT) W.meusGolpes(DT);
    const d = l.map((m) => m.sim.stats.hpMax - m.sim.hp); assert.ok(d[0] > 0 && d[1] > 0, `${id}: ${d}`); assert.ok(d[1] < d[0] * 0.95, `${id}: o colado levou ${d[1]} de ${d[0]}`); assert.equal(d[2], 0);
  }
});
ok("saque: abre junto o que é seu e está perto; o dos outros e o de longe ficam", () => {
  const ch = new Character(fighter("guerreiro", 20, false)), W = new TileWorld(ch, { blocked: (x: number, z: number) => Math.abs(x) > 20 || Math.abs(z) > 20, passa: () => true } as never, new Rng(4), [], [0, 0], V(), V, () => false, new Arena(true)); W.eu = "eu"; ch.d.inv = []; ch.d.gold = 0;
  const saco = (id: number, x: number, z: number, de?: string[]) => W.corpses.push({ id, mob: null as never, name: "s", x, z, t: 99, gold: 10, items: [{ uid: "u" + id, tpl: "pocao-vida-p", qty: 2 }], de } as never);
  saco(1, 0, 1), saco(2, 4, 4), saco(3, 5, -5, ["eu"]), saco(4, 1, 0, ["outro"]), saco(5, 7, 0); assert.deepEqual(W.porPerto().map((c) => c.id).sort(), [1, 2, 3]);
  W.take(W.corpses[4], "all"), W.take(W.corpses[3], "all"); assert.equal(ch.d.gold, 0, "pegou o que não podia"); W.takeTodos(); assert.equal(ch.d.gold, 30); assert.equal(ch.d.inv.reduce((s, e) => s + e.item.qty, 0), 6); assert.equal(W.porPerto().length, 0); assert.equal(W.corpses[3].gold, 10);
});
ok("Mago conjura parado: andar cancela sem gastar nada, apanhar não atrapalha, a próxima entra na fila, e o gelo prende na hora", () => {
  const cena = () => { const ch = new Character(fighter("mago", 20, false)), A = new Arena(true), W = new TileWorld(ch, { blocked: () => false, passa: () => true } as never, new Rng(4), [], [0, 0], V(), V, () => false, A); W.moveTo(0, 0); W.follow = false; W.place("bandido", 20, 4, 0, 1); const m = A.mobs[0]; (m.sim.hp = m.sim.stats.hpMax = 1e8), (m.sim.stats.eva = 0), (m.stun = 99); W.target = m; ch.d.mp = ch.stats.mpMax; return { ch, A, W, m, passa: (s: number) => { for (let i = 0; i < s / DT; i++) A.passa(DT), (ch.d.hp = ch.stats.hpMax), (W.me.dead = false); } }; };
  { const c = cena(), mp = c.ch.d.mp; c.W.cast("bola"); assert.equal(c.W.chan?.id, "bola"); c.passa(0.6); assert.equal(c.m.sim.hp, 1e8, "saiu antes da hora"); assert.ok(c.ch.d.mp >= mp, "gastou mana antes de sair"); c.W.walkTo(-3, 0); c.passa(1.5); assert.ok(!c.W.chan && c.m.sim.hp === 1e8 && !(c.W.cds.bola > 0), "andou e a magia saiu mesmo assim"); }
  { const c = cena(); c.W.cast("bola"); c.passa(0.3); c.m.angry = true; c.W.hitMe(c.m, 1); assert.equal(c.W.chan?.id, "bola", "apanhar cancelou"); c.ch.d.skills.raios ??= 1; c.W.cast("raios"); c.passa(1.6); assert.ok(c.W.cds.bola > 0 && c.m.sim.hp < 1e8, "a bola não saiu"); c.passa(1.6); assert.ok(c.W.cds.raios > 0, "a que estava na fila não saiu"); }
  { const at = Object.values(SKILL).filter((s) => s.cls === "mago" && !s.soon && s.power && s.kind !== "ring" && s.kind !== "buff"); assert.ok(at.length >= 9 && at.every((s) => s.conj), "ataque do Mago sem conjuração: " + at.filter((s) => !s.conj).map((s) => s.name)); const v = at.map((s) => s.conj!); assert.ok(Math.min(...v) >= 0.5 && Math.max(...v) <= Math.min(...v) * 3, "tempos muito diferentes"); }
  { const t = [1, 10, 19].map((n) => skillConj(SKILL.meteoro, n)); assert.ok(t[0] === 1.6 && t[1] < t[0] && t[2] < t[1] && t[2] > 1, "cada ponto encurta a conjuração"); const tem = (c: string) => Math.max(0, ...Object.values(SKILL).filter((s) => s.cls === c && s.conj).map((s) => s.conj!)); for (const c of CLS) if (c !== "mago") assert.ok(tem(c) < tem("mago"), c + " conjura tanto quanto o Mago"); for (const c of ["paladino", "cacador", "clerigo"]) assert.ok(tem(c) > 0, c); assert.ok(!Object.values(SKILL).some((s) => s.conj && s.kind === "heal"), "cura não conjura"); }
  { const c = cena(); c.W.cast("bola"); c.passa(0.3); c.W.moveTo(c.m.x - 1, c.m.z); c.W.follow = false; c.m.stun = 0; c.W.cast("nova"); assert.ok(!c.W.chan && c.W.cds.nova > 0, "o gelo devia sair na hora"); c.passa(0.5); assert.ok(c.m.rootT > 0.5 && c.m.slowT > 2, "o gelo devia prender e deixar lento"); }
});
ok("Caçador conjura (mirada curta): toda habilidade de ataque firma o pé, a tecla segurada não cancela nem anda, e o passo continua depois; flecha de pé firme sai inteira", () => {
  const cena = () => { const ch = new Character(fighter("cacador", 20, false)), A = new Arena(true), W = new TileWorld(ch, { blocked: () => false, passa: () => true } as never, new Rng(4), [], [0, 0], V(), V, () => false, A); W.moveTo(0, 0); W.follow = false; W.manso = true; W.place("bandido", 20, 0, 4, 1); const m = A.mobs[0]; (m.sim.hp = m.sim.stats.hpMax = 1e8), (m.sim.stats.eva = 0), (m.stun = 99); W.target = m; ch.stats.critRate = 0; ch.stats.acc = 1e9; ch.d.mp = 1e5; return { ch, A, W, m, passa: (s: number) => { for (let i = 0; i < s / DT; i++) A.passa(DT), (ch.d.hp = ch.stats.hpMax); } }; };
  const at = Object.values(SKILL).filter((s) => s.cls === "cacador" && !s.soon && !s.canta && !["bote", "matilha"].includes(s.id) /* quem ataca é o lobo */ && s.kind !== "back" && (s.power || ["trap", "ground", "shout"].includes(s.kind))); assert.ok(at.length >= 16 && at.every((s) => s.conj), "sai sem mirar: " + at.filter((s) => !s.conj).map((s) => s.name)); for (const s of at) assert.ok(firma(s) && s.conj! >= 0.3 && s.conj! <= 0.4, s.name);
  for (const s of at.filter((s) => firma(s))) { const c = cena(); c.W.me.dir = [1, 0]; c.passa(0.6); c.ch.d.skills[s.id] = 1; if (s.exec) c.m.sim.hp = c.m.sim.stats.hpMax * 0.1; c.W.target = c.m; c.W.moveTo(c.m.x, c.m.z - 2); c.W.me.dir = [1, 0]; const x = c.W.me.x; c.W.gcd = 0; c.W.cast(s.id); assert.ok(c.W.fincado, s.name + ": não firmou"); c.passa(s.conj! * 0.8); assert.ok(c.W.me.x === x && !(c.W.cds[s.id] > 0), s.name + ": andou ou saiu antes da hora"); c.passa(s.conj! * 0.2 + 0.1); assert.ok(c.W.cds[s.id] > 0 && !c.W.chan, s.name + ": não saiu"); c.passa(0.5); assert.ok(c.W.me.x > x, s.name + ": a tecla segurada devia voltar a andar"); }
  { const tira = (anda: boolean) => { const c = cena(); if (anda) c.W.me.dir = [1, 0]; c.W.gcd = 0; c.ch.stats.critRate = 0; c.W.cast("certeiro"); c.passa(1.2); return 1e8 - c.m.sim.hp; }, a = tira(false), b = tira(true); assert.ok(a > 0 && b > a * 0.85, `andando ${b}, parado ${a}`); }
  { const c = cena(); c.W.cast("certeiro"); c.passa(0.1); c.W.cast("recuo"); assert.ok(!c.W.fincado && c.W.cds.recuo > 0, "a fuga devia largar a mirada"); }
});
ok("esquiva passa por dentro dos inimigos: Salto para Trás, Passo de Dança e a corrida das investidas; parede continua segurando", () => {
  const cena = (cls: string, fecha: (x: number, z: number) => boolean = () => false) => { const ch = new Character(fighter(cls as never, 20, false)), A = new Arena(true), W = new TileWorld(ch, { blocked: fecha, passa: () => true } as never, new Rng(4), [], [0, 0], V(), V, () => false, A); W.moveTo(0, 0); W.follow = false; ch.d.mp = 100; return { ch, A, W }; };
  const poe = (c: ReturnType<typeof cena>, l: [number, number][]) => { for (const [x, z] of l) { c.W.place("lobo", 20, x, z, 1); const m = c.A.mobs[c.A.mobs.length - 1]; (m.stun = 99), c.A.occ.delete(key(m.x, m.z)), (m.x = x), (m.z = z), c.A.occ.add(key(x, z)); } };
  for (const [cls, id] of [["cacador", "recuo"], ["cacador", "recuo-leque"], ["bardo", "passo-danca"]]) { const c = cena(cls); poe(c, [[0, 2], [0, -1], [0, -2]]); c.ch.d.skills[id] ??= 1; c.W.target = c.A.mobs[0]; c.W.gcd = 0; c.W.me.facing = 0; c.W.cast(id); assert.deepEqual([c.W.me.x, c.W.me.z], [0, -3], id); }
  { const c = cena("cacador"); poe(c, [[0, 2], [0, -1], [0, -2], [0, -3]]); c.W.target = c.A.mobs[0]; c.W.gcd = 0; c.W.cast("recuo"); assert.deepEqual([c.W.me.x, c.W.me.z], [0, -4], "bando cheio: sai atrás dele"); }
  { const c = cena("cacador", (x, z) => z <= -2 || (x !== 0 && z < 2)); poe(c, [[0, 2], [0, -1]]); c.W.target = c.A.mobs[0]; c.W.gcd = 0; c.W.cast("recuo"); assert.deepEqual([c.W.me.x, c.W.me.z], [0, 0], "atravessou parede"); }
  for (const [cls, id] of [["guerreiro", "investida"], ["paladino", "avanco"]]) { const c = cena(cls); poe(c, [[2, 0], [3, 0]]); c.ch.d.skills[id] ??= 1; const m = c.W.mira(id, 5, 0)!; assert.ok(m.ok && !m.mob && m.x === 5, id + ": mira"); c.W.gcd = 0; c.W.cast(id, [5, 0]); assert.deepEqual([c.W.me.x, c.W.me.z], [5, 0], id); assert.ok(c.W.mira(id, 2, 0) , id); }
});
ok("mana sozinha: sem mana, bebe a melhor poção e a habilidade sai na hora; 2 s de recarga, calada, e sem poção avisa", () => {
  const ch = new Character(fighter("mago", 20, false)), A = new Arena(true), W = new TileWorld(ch, { blocked: () => false, passa: () => true } as never, new Rng(4), [], [0, 0], V(), V, () => false, A), tem = (id: string) => ch.count(id); W.moveTo(0, 0); ch.d.inv = [];
  ch.pickUp({ uid: "a", tpl: "pocao-mana-p", qty: 3 } as never), ch.pickUp({ uid: "b", tpl: "pocao-mana-r", qty: 3 } as never); const vai = () => { W.gcd = 0; delete W.cds.nova; W.events.length = 0; W.cast("nova"); return { saiu: W.cds.nova > 0, diz: W.events.filter((e) => e.k === "warn").map((e) => (e as { text: string }).text).join(), cura: W.events.some((e) => e.k === "heal") }; };
  ch.d.mp = 0; const a = vai(); assert.ok(a.saiu && !a.cura && tem("pocao-mana-r") === 2 && tem("pocao-mana-p") === 3, "devia beber a melhor e soltar"); assert.equal(W.cds["pocao-mana"], 2);
  ch.d.mp = 0; const b = vai(); assert.ok(!b.saiu && /Sem mana/.test(b.diz) && tem("pocao-mana-r") === 2, "bebeu no meio da recarga"); for (let i = 0; i < 2.1 / DT; i++) A.passa(DT); ch.d.mp = 0; assert.ok(vai().saiu, "a recarga acabou");
  ch.d.inv = []; delete W.cds["pocao-mana"]; ch.d.mp = 0; assert.match(vai().diz, /Acabaram/);
});
// ---- LEVA 2: duas por classe, cada uma em cima da mecânica
{ const monta2 = (cls: string, n = 1, lv = 20) => { const ch = new Character(fighter(cls as never, lv, false)), A = new Arena(true), W = new TileWorld(ch, { blocked: () => false, passa: () => true } as never, new Rng(4), [], [0, 0], V(), V, () => false, A); W.moveTo(0, 0); W.follow = false;
    for (let i = 0; i < n; i++) W.place("bandido", lv, 6 + (i % 3), Math.floor(i / 3), 1); for (const m of A.mobs) (m.stun = 1e9), (m.sim.hp = m.sim.stats.hpMax = 1e9), (m.sim.stats.eva = 0), (m.angry = true); ch.stats.critRate = 0; ch.stats.acc = 1e9; const m = A.mobs[0]; W.moveTo(m.x - 1, m.z); W.target = m; W.manso = true;
    const cheia = () => { ch.d.mp = ch.impeto ? 100 : 1e5; }, passa = (t: number) => { for (let i = 0; i < t * 20; i++) A.passa(0.05); }, usa = (id: string, t = 1) => { ch.d.skills[id] ??= 1; W.gcd = 0; cheia(); for (const q of A.mobs) (q.angry = true), (q.dono = W); const h = A.mobs.map((q) => q.sim.hp); W.events.length = 0; W.cast(id); const saiu = W.events.some((e) => e.k === "spell" || e.k === "pulso"), diz = W.events.filter((e) => e.k === "warn").map((e) => (e as { text: string }).text).join(); passa(t); return { d: A.mobs.map((q, i) => h[i] - q.sim.hp), saiu, diz }; };
    cheia(); return { ch, A, W, m, l: A.mobs, passa, usa }; };
  ok("leva 2, Ladino: Fura-Couraça tira 4% por brecha sem gastar; as lâminas guardam, somem com o tempo e cravam no próximo, mesmo com o primeiro caído", () => {
    const c = monta2("ladino", 2); c.usa("talho"); c.usa("talho"); c.W.cds = {}; const antes = (c.W.abre(c.m, 4), c.m.brecha!); assert.ok(antes >= 4); c.usa("fura-couraca", 0.4); const f = c.m.sinais!.find((q) => q.id === "fura-couraca")!; assert.equal(f.v, 4 * c.m.brecha!); assert.ok(c.m.brecha! >= antes, "gastou as brechas");
    c.m.sim.hp = 0; c.W.bury(c.m); c.W.target = c.l[0]; const n = c.m.brecha!; c.usa("laminas-inquietas", 0.05); assert.equal(c.W.guardadas(), n); c.passa(2.2); assert.equal(c.W.guardadas(), n - 1); assert.ok(!(c.W.cds["laminas-inquietas"] > 0), "a espera começou antes de cravar");
    c.l[0].brecha = 0; c.usa("laminas-inquietas", 0.05); assert.equal(c.l[0].brecha, n - 1); assert.equal(c.W.guardadas(), 0); assert.ok(c.W.cds["laminas-inquietas"] > 5);
    const d = monta2("ladino"); assert.match(d.usa("laminas-inquietas").diz, /brecha/);
  });
  ok("leva 2, Guerreiro: Peso do Ferro gasta tudo e segue a postura; o Golpe Armado se perde se o alvo sai ou se atordoam", () => {
    const c = monta2("guerreiro", 2); const cheio = c.usa("peso-ferro", 0.6); assert.ok(cheio.d[0] > 0 && cheio.d[1] > cheio.d[0] * 0.6, `na ofensiva o vizinho leva inteiro: ${cheio.d} ${c.l.map((q) => [q.x, q.z, q.group])} ${[c.W.me.x, c.W.me.z]} ${c.W.mec.postura}`); c.W.cds = {}; c.W.gcd = 0; c.ch.d.mp = 30; const h = c.m.sim.hp; c.W.cast("peso-ferro"); assert.ok(c.ch.d.mp < 1); c.passa(0.6); assert.ok(h - c.m.sim.hp < cheio.d[0] * 0.75, "com pouca barra devia ser mais fraco");
    c.W.cds = {}; c.W.mec.postura = "defensiva"; const d = c.usa("peso-ferro", 0.4); assert.equal(d.d[1], 0); assert.ok(c.W.buff("peso-ferro")!.pool! > c.ch.stats.hpMax * 0.1); c.W.cds = {}; c.W.mec.postura = "oportunista"; c.usa("peso-ferro", 0.4); assert.ok(c.m.slowT > 3);
    const g = monta2("guerreiro"); assert.ok(!g.usa("golpe-armado", 0.5).saiu && g.W.chan); g.passa(1.4); assert.ok(g.W.cds["golpe-armado"] > 0); g.W.cds = {}; g.usa("golpe-armado", 0.5); const mp = g.ch.d.mp; g.W.moveTo(g.m.x - 4, g.m.z); g.passa(1.4); assert.ok(!(g.W.cds["golpe-armado"] > 0) && g.ch.d.mp >= mp - 1, "perdido não gasta"); g.W.moveTo(g.m.x - 1, g.m.z); g.usa("golpe-armado", 0.5); g.W.st.stun = 1; g.passa(1.5); assert.ok(!(g.W.cds["golpe-armado"] > 0));
  });
  ok("leva 2, Bárbaro: o Estouro pede Fúria e gasta tudo; com Ainda Não Acabou ela não esfria, e abate enche", () => {
    const c = monta2("barbaro", 3); c.W.mec.n = 10; assert.match(c.usa("estouro-furia").diz, /Fúria/); c.W.mec.n = 100; const a = c.usa("estouro-furia", 0.1); assert.ok(a.saiu && c.W.mec.n === 0); c.passa(0.5); assert.ok(c.l.filter((m) => m.sim.hp < 1e9).length >= 2);
    c.W.mec.n = 60; c.usa("nao-acabou", 12); assert.equal(c.W.mec.n, 60); c.W.mec.n = 20; c.m.sim.hp = 1; c.W.bury(c.m); assert.ok(c.W.mec.n >= 30); c.passa(22); assert.ok(c.W.mec.n < 30, "acabou e não esfriou");
  });
  ok("leva 2, Paladino: o Juramento em alvo selado pega longe e cura; a Luz Purificada reforça as outras, não ela mesma", () => {
    const c = monta2("paladino", 3), longe = c.l.find((q) => q !== c.m && Math.max(Math.abs(q.x - c.m.x), Math.abs(q.z - c.m.z)) === 2)!; assert.ok(longe); c.usa("selo-luz", 0.6); c.W.mec.n = 4; c.ch.d.hp = Math.round(c.ch.stats.hpMax * 0.5); const h = longe.sim.hp, v = c.ch.d.hp; c.usa("julgamento", 1); assert.ok(longe.sim.hp < h, "não chegou em quem está a 2 quadrados"); assert.ok(c.ch.d.hp > v + c.ch.stats.hpMax * 0.02);
    const mede = (com: boolean) => { let t = 0; for (let i = 0; i < 30; i++) { c.W.cds = {}; c.W.mec.n = 0; c.W.buffs = com ? [{ id: "luz-purificada", name: "", t: 9, max: 9, v: 20 }] : []; t += c.usa("aurora", 0.5).d[0]; } return t; }, k = mede(true) / mede(false); assert.ok(k > 1.1 && k < 1.32, `${k}`);
  });
  ok("leva 2, Caçador: a flecha só explode no crítico de quem cravou, e pega os vizinhos; no Passo de Caça atira correndo sem perder ritmo", () => {
    const c = monta2("cacador", 2); c.ch.stats.critRate = 0; c.usa("flecha-cravada", 0.8); assert.ok(c.W.sinal(c.m, "flecha-cravada")); c.W.mec.n = 0; const h = c.l[1].sim.hp; c.usa("certeiro", 0.8); assert.ok(c.W.sinal(c.m, "flecha-cravada"), "explodiu sem crítico"); c.W.cds = {}; c.W.mec.n = 5; c.usa("certeiro", 1); assert.ok(!c.W.sinal(c.m, "flecha-cravada") && c.l[1].sim.hp < h);
    const tiros = (com: boolean) => { const d = monta2("cacador"); d.W.manso = false; d.W.moveTo(d.m.x - 4, d.m.z); d.W.target = d.m; if (com) d.ch.d.skills["passo-caca"] = 1, d.W.buffs.push({ id: "passo-caca", name: "", t: 99, max: 99, v: 10 }); let n = 0; for (let i = 0; i < 400; i++) { const x = Math.floor(i / 20) % 2; d.W.me.dir = [0, x ? 1 : -1]; d.A.passa(0.05); n += d.W.events.filter((e) => e.k === "swing").length; d.W.events.length = 0; } return n; }, a = tiros(false), b = tiros(true); assert.ok(a > 3 && b > a * 1.3, `${a} e ${b}`);
  });
  ok("leva 2, Mago: o Contágio leva o elemento e a reação sai em todos, mais fraca; o Prisma reage sem marca nenhuma", () => {
    const c = monta2("mago", 5), reage = () => c.W.events.filter((e) => e.k === "mec").length; assert.match(c.usa("contagio").diz, /elemento/); c.usa("dardo", 1.2); assert.equal(c.m.elem, "fogo"); c.usa("contagio", 1.6); const pegou = c.l.filter((q) => q.elem === "fogo").length; assert.ok(pegou >= 4, `${pegou}`); assert.ok(c.l.filter((q) => q.elemFraco).length === pegou - 1);
    const d = monta2("mago"); d.m.elem = undefined; d.usa("prisma", 0.1); d.usa("dardo", 1.3); assert.ok(d.W.events.some((e) => e.k === "mec" && e.id === "estouro"), "não reagiu"); assert.ok(!d.W.buff("prisma")); void reage;
  });
  ok("leva 2, Clérigo: bater na ferida devolve vida; a Luz Severa queima mais longe e cura menos", () => {
    const c = monta2("clerigo", 3), cura = (f: boolean) => { c.m.sinais = f ? [{ id: "ferida-luz", t: 9, v: 10, de: c.W.eu }] : []; let t = 0; for (let i = 0; i < 12; i++) { c.W.cds = {}; c.ch.d.hp = 1000; c.usa("centelha", 1.4); t += c.ch.d.hp - 1000; } return t; }; const sem = cura(false), com = cura(true); assert.ok(com > sem * 1.3, `${com} e ${sem}`);
    const alento = (s: boolean) => { const d = monta2("clerigo", 3); d.W.moveTo(d.m.x - 3, d.m.z); d.ch.d.hp = 1000; if (s) d.usa("luz-severa", 0.1); const r = d.usa("alento", 0.6); return { vida: d.ch.d.hp, dano: r.d[0] }; }, n = alento(false), v = alento(true); assert.equal(n.dano, 0); assert.ok(v.dano > 0 && v.vida < n.vida);
  });
  ok("leva 2, Bardo: o Acorde Final pede canção, encerra e cala por 4 s; o Coro engrossa a canção e poupa mana", () => {
    const c = monta2("bardo", 2); assert.match(c.usa("acorde-final").diz, /canção/); c.usa("marcha", 0.6); assert.equal(c.W.cancao, "marcha"); const r = c.usa("acorde-final", 0.1); assert.ok(r.saiu && !c.W.cancao); assert.ok(c.W.cds.marcha > 3); c.passa(1); assert.ok(c.m.sim.hp < 1e9);
    const mana = (com: boolean) => { const d = monta2("bardo"); d.usa("marcha", 0.6); if (com) d.usa("coro-povo", 0.1); d.ch.d.mp = d.ch.stats.mpMax; d.W.combatT = 99; d.ch.stats.mpRegen = 0; d.passa(6); return d.ch.d.mp / d.ch.stats.mpMax; }; assert.ok(mana(true) > mana(false) + 0.02);
  });
}
ok("fugiu do alvo marcado e parou: ninguém corre de volta sozinho; atacar de novo retoma, e quem não fugiu segue correndo até ele", () => {
  const cena = () => { const ch = new Character(fighter("guerreiro", 20, false)), A = new Arena(true), W = new TileWorld(ch, { blocked: () => false, passa: () => true } as never, new Rng(4), [], [0, 0], V(), V, () => false, A); W.moveTo(0, 0); const m = (W.place("bandido", 20, 6, 0, 1), A.mobs[0]); m.stun = 1e9; m.sim.hp = m.sim.stats.hpMax = 1e8;
    const passa = (t: number) => { for (let i = 0; i < t * 20; i++) W.update(0.05); }, d = () => Math.max(Math.abs(W.me.x - m.x), Math.abs(W.me.z - m.z)); return { W, m, passa, d }; };
  { const c = cena(); c.W.attack(c.m); c.passa(4); assert.equal(c.d(), 1, "sem fugir, vai até o alvo"); }
  for (const foge of ["tecla", "clique"]) { const c = cena(); c.W.attack(c.m); c.passa(4); if (foge === "tecla") { c.W.me.dir = [-1, 0]; c.passa(1.2); c.W.me.dir = [0, 0]; } else c.W.walkTo(c.W.me.x - 5, c.W.me.z), c.passa(2.5);
    const longe = c.d(); assert.ok(longe > 3, foge + ": não se afastou"); c.passa(3); assert.ok(c.d() >= longe, foge + ": correu de volta sozinho"); assert.equal(c.W.target, c.m, foge + ": o alvo devia continuar marcado");
    c.W.attack(c.m); assert.equal(c.W.target, c.m, foge + ": atacar de novo desmarcou"); c.passa(4); assert.equal(c.d(), 1, foge + ": atacar de novo não retomou"); }
});
ok("o que sai pra frente vai no alvo marcado, de perto ou de longe, e o desenho aponta pro mesmo lado", () => {
  for (const [c, id] of [["mago", "orbe"], ["guerreiro", "linha"], ["guerreiro", "meia-lua"], ["paladino", "aurora"], ["cacador", "tiro-leque"], ["cacador", "perfurante"], ["barbaro", "ceifada"], ["clerigo", "raio-sol"]] as [ClassId, string][]) for (const [dx, dz] of [[3, 0], [-3, 0], [0, -3], [-2, 2], [8, 0], [0, -9]]) {
    const ch = new Character(fighter(c, 20, false)), A = new Arena(true), W = new TileWorld(ch, { blocked: () => false, passa: () => true } as never, new Rng(4), [], [0, 0], V(), V, () => false, A); W.moveTo(0, 0); W.follow = false; W.place("bandido", 20, dx, dz, 1); const m = A.mobs[0]; m.stun = 99; W.moveTo(m.x - dx, m.z - dz); W.follow = false; W.target = m; ch.d.skills[id] ??= 1; ch.d.mp = ch.impeto ? 100 : 1e4; W.me.facing = Math.atan2(-dx, -dz); W.events = []; W.cast(id);
    const e = W.events.find((q) => q.k === "spell") as { tiles: [number, number][] } | undefined; assert.ok(e, id + " não saiu"); const quer = Math.atan2(dx, dz), dif = (a: number) => Math.abs(Math.atan2(Math.sin(a - quer), Math.cos(a - quer))), l = ladoDe(id, e.tiles, W.me, null, m);
    assert.ok(dif(W.me.facing) < 0.1, `${id}: o corpo não virou`); assert.ok(l !== null && dif(l) < 0.45, `${id}: desenho torto`); }
});
ok("linha reta tem três fileiras: a do meio e uma de cada lado, em qualquer direção", () => {
  for (const [c, id] of [["guerreiro", "linha"], ["paladino", "lanca-luz"], ["cacador", "perfurante"], ["barbaro", "machado-voa"], ["mago", "orbe"], ["clerigo", "raio-sol"]] as [ClassId, string][]) for (const [dx, dz] of [[1, 0], [1, 1], [2, 1]]) {
    const ch = new Character(fighter(c, 35, false)), A = new Arena(true), W = new TileWorld(ch, { blocked: () => false, passa: () => true } as never, new Rng(3), [], [0, 0], V(), V, () => false, A), L = Math.max(dx, dz), l: [Mob, number][] = []; W.moveTo(200, 200); W.follow = false; W.manso = true;
    for (let i = 1; i <= 4; i++) for (const k of [-2, -1, 0, 1, 2]) W.place("bandido", 35, Math.round((dx * i) / L), Math.round((dz * i) / L) + k, 1), l.push([A.mobs.at(-1)!, k]);
    for (const [m] of l) (m.sim.hp = m.sim.stats.hpMax = 1e8), (m.sim.stats.eva = 0), (m.stun = 99);
    W.moveTo(0, 0); W.target = l[7][0]; ch.d.skills[id] ??= 1; ch.d.mp = ch.impeto ? 100 : 1e4; W.cast(id); for (let i = 0; i < 4 / DT; i++) A.passa(DT);
    for (const k of [-2, -1, 0, 1, 2]) assert.equal(l.filter(([m, q]) => q === k && m.sim.hp < 1e8).length, Math.abs(k) < 2 ? 4 : 0, `${id} (${dx},${dz}): fileira ${k}`); }
});
ok("nenhum bicho comum foge sem parar: indo atrás dele por 20 segundos, a luta não sai do lugar", () => {
  for (const [id, t] of Object.entries(MONSTERS)) { if (t.boss || t.rare || t.phases || id === "boneco-treino") continue; const lv = t.levels?.[0] ?? 10, ch = new Character(fighter("guerreiro", lv, false)), A = new Arena(true), W = new TileWorld(ch, { blocked: () => false, passa: () => true } as never, new Rng(7), [], [0, 0], V(), V, () => false, A); ch.d.gold = 1e6; W.moveTo(0, 0); W.follow = false; W.place(id, lv, 3, 0, 1); const m = A.mobs[0]; if (!m) continue;
    m.sim.hp = m.sim.stats.hpMax = 1e7; m.angry = true; m.dono = W; const x = m.x, z = m.z; let longe = 0;
    for (let i = 0; i < 20 / DT && A.mobs.includes(m); i++) { ch.d.hp = ch.stats.hpMax; const d = Math.max(Math.abs(W.me.x - m.x), Math.abs(W.me.z - m.z)); W.me.dir = d > 1 ? [Math.sign(m.x - W.me.x), Math.sign(m.z - W.me.z)] : [0, 0]; A.passa(DT); longe = Math.max(longe, Math.abs(m.x - x), Math.abs(m.z - z)); }
    assert.ok(A.mobs.includes(m), id + ": sumiu no meio da luta"); assert.ok(longe <= 14, `${id}: arrastou a luta por ${longe} quadrados`); }
});
ok("dano contínuo: toda classe tem, até o nível 5, uma área que fere várias vezes; o ciclone gira andando e para com outro ataque", () => {
  const usa: Record<string, string> = { guerreiro: "giro", paladino: SKILL["queda-luz"].velha ? "consagrar" : "queda-luz", barbaro: "pisao", ladino: "danca-laminas", cacador: "chuva", mago: "bola", clerigo: "badalada", bardo: "todos-juntos" }, minimo: Record<string, number> = { giro: 5, "queda-luz": 5, consagrar: 5, pisao: 5, "danca-laminas": 4, chuva: 8, badalada: 3, "todos-juntos": 4 };
  for (const c of CLS) { const id = usa[c]; if (c === "mago") continue; // o Mago já tem gelo, geada e tempestade
    assert.ok(SKILL[id].lv <= (ehClassica(c) ? 7 : 5), id); const ch = new Character(fighter(c, 20, false)), A = new Arena(true), W = new TileWorld(ch, { blocked: () => false, passa: () => true } as never, new Rng(4), [], [0, 0], V(), V, () => false, A); W.moveTo(0, 0); W.follow = false; W.manso = true;
    W.place("bandido", 20, 4, 0, 1), W.place("bandido", 20, -12, -12, 1); for (const m of A.mobs) (m.sim.hp = m.sim.stats.hpMax = 1e8), (m.sim.stats.eva = 0), (m.stun = 99);
    const m = A.mobs[0], l = A.mobs[1]; W.moveTo(m.x - (c === "cacador" ? 4 : 1), m.z); W.follow = false; W.manso = true; W.target = m; ch.d.mp = ch.stats.mpMax; W.cast(id); let vezes = 0, h = m.sim.hp; for (let i = 0; i < 6 / DT; i++) { A.passa(DT); ch.d.hp = ch.stats.hpMax; if (m.sim.hp < h) vezes++; h = m.sim.hp; }
    assert.ok(vezes >= minimo[id], `${id}: feriu ${vezes} vezes`); assert.equal(l.sim.hp, 1e8, id + " pegou quem estava longe"); }
  const ch = new Character(fighter("guerreiro", 20, false)), A = new Arena(true), W = new TileWorld(ch, { blocked: () => false, passa: () => true } as never, new Rng(4), [], [0, 0], V(), V, () => false, A), gira = () => W.buffs.some((b) => b.id === "giro"); W.moveTo(0, 0); ch.d.mp = 100; W.cast("giro"); W.walkTo(4, 0); for (let i = 0; i < 1.4 / DT; i++) A.passa(DT); assert.ok(gira() && W.me.x >= 3, "devia girar andando"); ch.d.mp = 100; ch.d.skills["meia-lua"] ??= 1; W.cast("meia-lua"); assert.ok(!gira(), "outro ataque devia parar o ciclone");
});
ok("toda classe limpa bando cedo: ataque em área no 4 e enfraquecimento em área no 12, cada um com o seu efeito, e só em quem está no alcance", () => {
  for (const c of CLS) { const l = classSkills(c).filter((s) => s.lv <= 12 && s.group === "basica"); assert.ok(l.some((s) => s.lv <= 4 && ["ring", "cone", "ground"].includes(s.kind) && ((s.kind === "ground" && s.power! * s.dur! > 1) || s.id === "giro" /* gira 3 s, ferindo duas vezes por segundo */ || s.power! + (s.pulsa ? s.pulsa.n * s.pulsa.power : 0) > 1)), c + " sem área"); if (!ehClassica(c)) assert.ok(l.some((s) => s.kind === "shout"), c + " sem enfraquecimento"); }
  for (const s of DE_AREA) {
    const { A, l: [a] } = monta("mina-1", 20, [s.cls!]), W = a.W, m = A.mobs.filter((q) => !q.sim.tpl.boss).slice(0, 5), f = FLOORS.find((q) => q.id === "mina-1")!; let at: [number, number] | null = null;
    for (let i = 0; i < FS * FS && !at; i++) { const x = f.ox + (i % FS), z = f.oz + Math.floor(i / FS); if ([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].every((k) => [-1, 0, 1].every((u) => W.free(x + k, z + u)))) at = [x, z]; } assert.ok(at, "sem sala"); W.moveTo(...at!); const [x, z] = at!;
    for (const q of A.mobs) (q.stun = 0), (q.sim.stats.eva = 0), (q.sim.hp = q.sim.stats.hpMax = 1e7); const poe = (q: Mob, X: number, Z: number) => { A.occ.delete(key(q.x, q.z)); (q.x = q.fx = X), (q.z = q.fz = Z), (q.t = 1), (q.path = []); A.occ.add(key(X, Z)); }; [[1, 0], [2, 0], [2, 1], [5, 0], [-5, 0]].forEach(([i, j], k) => poe(m[k], x + i, z + j));
    a.ch.stats.acc = 9999; a.ch.d.mp = 9999; a.ch.d.skills[s.id] ??= 1; W.cds = {}; W.gcd = 0; W.target = m[0]; W.auto = false as never; W.follow = false; if (s.cls === "guerreiro") for (let i = 0; i < 40; i++) W.mec.bateu?.(m[0] as never, true as never); (W.mec as unknown as { impeto: number }).impeto = 100; W.cast(s.id);
    const pego = m.slice(0, 3), fora = m.slice(3);
    if (s.power) { assert.ok(W.pendingHit.length >= 3, s.id + ` acertou ${W.pendingHit.length}`); for (const h of W.pendingHit) assert.ok(!fora.includes(h.mob), s.id + " foi longe demais"); }
    else for (const q of m) { const tem = ({ "abrir-guarda": q.markT, "peso-lei": q.dullT, "rede-cipo": q.rootT, "peso-ar": q.slowT, "po-vidro": q.slowT && q.brecha, quietude: q.muteT, "olho-pesado": q.stun } as Record<string, number | undefined>)[s.id] ?? 0; assert.equal(tem > 0, pego.includes(q), `${s.id} em ${pego.includes(q) ? "perto" : "longe"}: ${tem}`); }
  }
});
ok("Peso do Ar: vai junto com o Mago enquanto dura, pega quem chega depois, não acorda quem está quieto, e passa", () => {
  const { A, l: [a] } = monta("mina-1", 20, ["mago"]), W = a.W, [q, r] = A.mobs.filter((m) => !m.sim.tpl.boss); a.ch.d.mp = 9999, a.ch.d.skills["peso-ar"] = 1, W.cds = {}, W.gcd = 0, W.follow = false, a.ch.d.hp = a.ch.stats.hpMax = 1e7; for (const m of [...A.mobs]) if (m !== q && m !== r) A.mobs.splice(A.mobs.indexOf(m), 1);
  const poe = (m: Mob, d: number, bravo: boolean) => { A.occ.delete(key(m.x, m.z)); (m.x = m.fx = W.me.x + d), (m.z = m.fz = W.me.z), (m.t = 1), (m.path = []), (m.angry = bravo), (m.stun = 0.4), (m.dono = bravo ? W : null); }; poe(q, 9, true), poe(r, 9, false); W.cast("peso-ar"); assert.ok(W.buff("peso-ar")); assert.ok(!(q.slowT > 0) && !(r.slowT > 0), "longe não pega");
  A.passa(0.3); poe(q, 2, true), poe(r, 3, false); W.passaPeso(1); assert.ok(q.slowT > 0, "quem chega depois fica lento"); assert.ok(!(r.slowT > 0) && !r.angry, "quem está quieto continua quieto"); poe(q, 9, true); q.slowT = 0; W.passaPeso(1); assert.equal(q.slowT, 0, "saiu do alcance, não renova"); for (let i = 0; i < 90; i++) A.passa(0.05); assert.ok(!W.buff("peso-ar"), "acaba na hora"); poe(q, 2, true); q.slowT = 0; W.passaPeso(1); assert.equal(q.slowT, 0);
});
ok("em grupo cai mais: 5% sobre a chance que já havia, só com o companheiro por perto", () => {
  const conta = (junto: boolean) => { const { A, l: [a, b] } = monta("mina-1", 20, ["guerreiro", "mago"], junto); let n = 0; const m0 = A.mobs.find((q) => !q.sim.tpl.boss)!; perto(a.W, m0), perto(b.W, m0); const base = m0.sim.tpl; m0.sim.tpl = { ...base, drops: { ...base.drops, equip: 0.5 } }; for (let i = 0; i < 6000; i++) { const m = { ...m0, sim: { ...m0.sim, hp: 0 }, deu: new Map([["j0", 1]]) } as Mob; A.mobs.push(m); a.W.bury(m); const c = A.corpses.pop()!; n += [...c.items, ...(c.partes ? [...c.partes.values()].flatMap((q) => q.items) : [])].filter((it) => tpl(it.tpl).slot).length; } return n; };
  const so = conta(false), dois = conta(true); assert.ok(dois / so > 1.02 && dois / so < 1.08, `${dois} contra ${so}`);
});
ok("peça da classe: sozinho, umas seis em dez são da sua, e nunca só dela; em grupo, saem pra um e pra outro, mate quem matar", () => {
  const conta = (cls: ClassId[]) => { const { A, l } = monta("mina-1", 20, cls, true), a = l[0], m0 = A.mobs.find((q) => !q.sim.tpl.boss)!; for (const j of l) perto(j.W, m0); const base = m0.sim.tpl; m0.sim.tpl = { ...base, drops: { ...base.drops, equip: 0.4 } }; const n: Record<string, number> = {}; let t = 0;
    for (let i = 0; i < 4000; i++) { const m = { ...m0, sim: { ...m0.sim, hp: 0 }, deu: new Map([["j0", 1]]) } as Mob; A.mobs.push(m); a.W.bury(m); const c = A.corpses.pop()!; for (const it of [...c.items, ...(c.partes ? [...c.partes.values()].flatMap((q) => q.items) : [])]) { const k = tpl(it.tpl); if (!k.slot || k.kind === "acc") continue; t++; for (const x of cls) if (!k.classes || k.classes.includes(x)) n[x] = (n[x] ?? 0) + 1; } } return (x: ClassId) => (n[x] ?? 0) / t; };
  const so = conta(["ladino"])("ladino"), dois = conta(["ladino", "mago"]); assert.ok(so > 0.55 && so < 0.75, `sozinho ${so}`); assert.ok(Math.abs(dois("ladino") - dois("mago")) < 0.12 && dois("mago") > 0.3 && dois("mago") < so, `${dois("ladino")} e ${dois("mago")}`);
});
ok("a curva nova guarda a parte da barra de cada um, venha de que curva vier, uma vez só; alivia o começo e não mexe no fim", () => {
  for (let n = 1; n < 50; n++) {
    const bruta = killsFor(n) * (8 + n * 9 + n * n * 0.8) * dureza(n), velhas: [number | undefined, number][] = [[undefined, Math.round(bruta)], [2, Math.round(bruta * folga(n))]];
    for (const [curva, velho] of velhas) for (const k of [0, 0.37, 0.999]) { const d = { level: n, xp: Math.floor(velho * k), curva } as { level: number; xp: number; curva?: number }; acertaCurva(d); assert.ok(d.xp < xpToNext(n), `sobe sozinho no ${n}`); assert.ok(Math.abs(d.xp / xpToNext(n) - k) < 0.02, `${n}: ${k} virou ${d.xp / xpToNext(n)}`); const x = d.xp; acertaCurva(d); assert.equal(d.xp, x); }
    assert.ok(n === 1 || (folga(n) >= folga(n - 1) && xpToNext(n) > xpToNext(n - 1)), `a XP do ${n} não cresce`);
    if (n >= 40) assert.equal(xpToNext(n), velhas[1][1], "o fim mudou"); else if (n > 3) assert.ok(xpToNext(n) < velhas[1][1], `o ${n} não aliviou`);
    if (n >= 8 && n <= 20) assert.ok(Math.abs(xpToNext(n) / velhas[1][1] - 0.5) < 0.01);
  }
  assert.ok(folga(8) < 0.5 && folga(49) > 1.1);
});
ok("quem mata o jogador guarda a vida que está; levado pra longe, recomeça", () => {
  for (const id of ["varro", "javali"]) {
    const arma = (isolada: boolean) => { const ch = new Character(fighter("mago", 20, false)), A = new Arena(true, isolada), W = new TileWorld(ch, { blocked: (x: number, z: number) => Math.abs(x) > 60 || Math.abs(z) > 60, passa: () => true } as never, new Rng(4), [{ monster: id, x: 12, z: 12, radius: 1, groups: 1, groupSize: [1, 1], respawn: 9999, levels: [20, 20] }] as never, [0, 0], V(), V, () => false, A), m = A.mobs[0]; W.eu = "eu"; return { ch, A, W, m }; };
    const roda = (A: Arena, s: number) => { for (let i = 0; i < s / DT; i++) A.passa(DT); };
    const luta = (o: ReturnType<typeof arma>) => { const { W, m, ch } = o; W.moveTo(m.x + 3, m.z); W.anger(m); m.briga = o.A.time; m.sim.hp = Math.round(m.sim.stats.hpMax * 0.4); (m.deu ??= new Map()).set("eu", 500); ch.d.hp = 1; m.cd = 0; for (let i = 0; i < 60 / DT && !W.me.dead; i++) ch.d.hp = Math.min(ch.d.hp, 1), W.stop(), (W.target = null), o.A.passa(DT); assert.ok(W.me.dead, `${id} não matou`); };
    const a = arma(false); luta(a); const v = a.m.sim.hp;
    roda(a.A, 240); assert.ok(a.m.sim.hp <= v + 1, `${id} se curou com o jogador voltando: ${v} → ${a.m.sim.hp}`); assert.ok((a.m.deu?.get("eu") ?? 0) >= 500, "o dano de quem morreu continua contando pro saque");
    roda(a.A, 100); assert.ok(a.m.sim.hp >= a.m.sim.stats.hpMax - 1, `${id} nunca mais se curou`);
    // volta no meio do prazo: continua de onde parou
    const b = arma(false); luta(b); const w = b.m.sim.hp; roda(b.A, 30); b.W.respawn(b.m.x + 3, b.m.z); b.W.anger(b.m); assert.ok(b.m.angry && b.m.sim.hp <= w + 1 && b.m.lembra === undefined, `${id} não continuou a luta`);
    // cópia de um grupo só: recomeça, como sempre
    const c = arma(true); luta(c); roda(c.A, 40); assert.ok(c.m.sim.hp >= c.m.sim.stats.hpMax - 1, `${id} guardou a vida na masmorra de portal`);
    // levado pra longe de casa: recomeça
    const d = arma(false); d.m.home = [d.m.x - 20, d.m.z]; luta(d); roda(d.A, 60); assert.ok(d.m.sim.hp >= d.m.sim.stats.hpMax - 1, `${id} levado pra longe não recomeçou`);
  }
});
ok("reforço comum: 30 minutos, passa pela morte e por sair do jogo; o forte acaba na morte e demora a voltar", () => {
  for (const id of COMUNS) assert.equal(SKILL[id].dur, 1800, id); for (const id of Object.keys(FORTES)) assert.ok(SKILL[id].cd >= 4 * SKILL[id].dur!, `${id}: volta cedo demais`);
  for (const [cls, comum, forte] of [["guerreiro", "linha-frente", "grito"], ["cacador", "aguia", "marca"]] as const) {
    const { l: [a] } = monta("mina-1", 50, [cls], false), W = a.W, tem = (id: string) => !!W.buff(id) || W.apoios.l.some((q) => q.id === id);
    a.ch.d.skills[comum] = a.ch.d.skills[forte] = 1; a.ch.d.mp = 9999; W.cds = {}; W.gcd = 0; W.cast(comum); W.gcd = 0; a.ch.d.mp = 9999; W.cast(forte); assert.ok(tem(comum) && tem(forte), cls + ": não ligou");
    (W as unknown as { fall(q: string): void }).fall("teste"); assert.ok(W.me.dead && tem(comum) && !tem(forte), cls + ": morte"); W.respawn(W.me.x, W.me.z);
    W.guardaReforcos(); W.buffs = []; W.apoios.zera(); W.voltaReforcos(); assert.ok(tem(comum) && !a.ch.d.reforcos, cls + ": não voltou ao entrar");
  }
});
ok("calibre do chefe: pancada, defesa e precisão sobem com o nível, e peça melhor rende sem deixar ninguém imortal", () => {
  for (const [a, b] of [[10, 20], [20, 30], [30, 40], [40, 50]]) { const p = monsterStats(MONSTERS.khaled, a), q = monsterStats(MONSTERS.khaled, b); assert.ok(q.def / q.corte! > 1.3 * (p.def / p.corte!) && q.atk / q.corte! > 1.25 * (p.atk / p.corte!) && q.acc > p.acc, `do ${a} ao ${b}`); }
  const leva = (d: number) => 100 / (100 + d * (1 - furaDeChefe(d) / 100)); for (let d = 100; d < 3200; d += 100) assert.ok(leva(d + 100) < leva(d), "mais defesa tem que segurar mais"); assert.ok(leva(2900) > 0.055 && leva(2900) < 0.75 * leva(1080), "a melhor armadura não pode zerar o chefe");
});
ok("as três forças: chefe do mapa cai pra qualquer papel sozinho, o de dupla pede dois, e o de grupo derruba quem não é tanque em segundos", () => {
  const C = (id: string) => CHEFES.find((q) => q.id === id)!, vence = (quem: Quem[], id: string) => [3, 10, 17].filter((s) => duelo(quem, "medio", C(id), s).venceu).length;
  for (const q of [["guerreiro", 1], ["ladino", 0], ["cacador", 1], ["clerigo", 1], ["barbaro", 1]] as Quem[]) for (const b of ["rei-sepulto", "tiburcio"]) assert.ok(vence([q], b) >= 1, `${q[0]} nunca vence ${b} sozinho`);
  for (const q of [["ladino", 0], ["mago", 0], ["guerreiro", 0]] as Quem[]) assert.equal(vence([q], "tomas"), 0, `${q[0]} venceu sozinho o chefe de dupla`); assert.ok(vence([["ladino", 0], ["clerigo", 0]], "tomas") >= 2, "dano e cura não bastam pro chefe de dupla");
  const cai = (b: string) => [2, 5].reduce((t, s) => t + dura("mago", 0, "medio", b, 50, 1, s).t / 2, 0), m = cai("khaled"), d = cai("dona-cinza"), g = cai("capitao-afogado"); assert.ok(m > 1.5 * d && d > 1.5 * g && g < 8, `sem cura, o mago aguenta ${m.toFixed(0)} s no do mapa, ${d.toFixed(0)} no de dupla e ${g.toFixed(0)} no de grupo`);
});
ok("armadura segura arma e resistência segura magia, e cada inimigo tem as suas", () => {
  const e = (id: string) => monsterStats(MONSTERS[id], 20); for (const id of ["ogro", "golem-ferro", "cavaleiro-desertor", "caranguejo"]) assert.ok(e(id).def > 1.6 * e(id).res, id + " devia ter muito mais armadura");
  for (const id of ["xama-troll", "curandeira", "sineiro-gelo", "irmao-vela"]) assert.ok(e(id).res > 1.6 * e(id).def, id + " devia ter muito mais resistência"); for (const t of Object.values(MONSTERS)) { const q = monsterStats(t, t.levels[0]); assert.ok(q.def > 0 && q.res > 0 && Number.isFinite(q.res), t.id); }
  const tira = (c: ClassId, id: string) => { const ch = new Character(fighter(c, 50, false, { livre: true, medio: true })), A = new Arena(true), W = new TileWorld(ch, { blocked: () => false, passa: () => true } as never, new Rng(4), [], [0, 0], V(), V, () => false, A); W.moveTo(0, 0); W.place(id, 50, 0, 1, 1); const m = A.mobs[0], n = (k: "def" | "res") => { const era = m.sim.stats[k], h = () => { let t = 0; for (let i = 0; i < 60; i++) { m.sim.hp = m.sim.stats.hpMax = 1e9; t += (W as unknown as { hitMob(m: unknown, p: number, o: object): number }).hitMob(m, 1, { sure: true }) || 0; t += 1e9 - m.sim.hp; } return t; }, a = h(); m.sim.stats[k] = era * 3; const b = h(); m.sim.stats[k] = era; return b / a; }; return [n("def"), n("res")]; };
  const [gd, gr] = tira("guerreiro", "goblin"), [md, mr] = tira("mago", "goblin"); assert.ok(gd < 0.8 && gr > 0.9 && md > 0.9 && mr < 0.8, `guerreiro ${gd.toFixed(2)} ${gr.toFixed(2)}, mago ${md.toFixed(2)} ${mr.toFixed(2)}`);
});
ok("chefe de grupo fora da cópia: pancada que só tanque segura, golpe no grupo todo e poção pesada; chefe comum pede 12 segundos entre poções", () => {
  const sozinho = (cls: ClassId, bicho: string, seg = 30) => { const ch = new Character(fighter(cls, 50, false, { via: 1, livre: true, medio: true })), A = new Arena(true), W = new TileWorld(ch, { blocked: (x: number, z: number) => Math.abs(x) > 20 || Math.abs(z) > 20, passa: () => true } as never, new Rng(5), [], [0, 0], V(), V, () => false, A); W.moveTo(0, 0); W.place(bicho, 50, 0, 2, 1); const m = A.mobs[0]; m.sim.hp = m.sim.stats.hpMax = 1e9; W.attack(m); W.anger(m); let dor = 0, abalos = 0; for (let i = 0; i < seg / DT; i++) { const h = ch.d.hp; A.passa(DT); dor += Math.max(0, h - ch.d.hp); abalos += W.events.filter((e) => e.k === "abalo").length; W.events.length = 0; ch.d.hp = ch.stats.hpMax; W.me.dead = false; } return { dor: dor / ch.stats.hpMax, abalos, W, ch }; };
  const t = sozinho("guerreiro", "capitao-afogado"), l = sozinho("ladino", "capitao-afogado"); assert.ok(l.dor > 1.6 * t.dor, `tanque ${t.dor.toFixed(1)}, ladino ${l.dor.toFixed(1)}`); assert.ok(t.abalos >= 2, "sem o golpe no grupo todo");
  const espera = (bicho: string) => { const q = sozinho("guerreiro", bicho, 3), id = "pocao-vida-g"; q.ch.pickUp({ uid: "pp", tpl: id, qty: 5 }); q.ch.d.hp = 10; q.W.potCd = 0; q.W.cds = {}; q.W.potion(id); return q.W.cds["pocao-vida"]; };
  assert.equal(espera("capitao-afogado"), 30); assert.equal(espera("khaled"), 12); assert.ok(espera("lobo") < 2);
});
ok("lobo do Caçador: morde, vai embora antes de poder voltar, e inimigo nenhum troca a pessoa por ele", () => {
  assert.ok(SKILL.lobo.cd > SKILL.lobo.dur! && SKILL.matilha.cd > SKILL.matilha.dur!); const d = fighter("cacador", 50, false); (d as { sub?: string }).sub = "sombra"; const { A, l: [a] } = monta("mina-1", 50, ["cacador"], false), W = a.W; (a.ch.d as { sub?: string }).sub = "sombra"; a.ch.d.skills.lobo = 20;
  const m = A.mobs.find((q) => !q.sim.tpl.boss)!; for (const q of [...A.mobs]) if (q !== m) W.remove(q); m.sim.hp = m.sim.stats.hpMax = 1e9; perto(W, m, 3); W.cds = {}; W.gcd = 0; a.ch.d.mp = 9999; W.cast("lobo"); assert.ok(W.buff("lobo"), "não veio"); W.attack(m); let n = 0;
  for (let i = 0; i < 20 / DT; i++) { a.ch.d.hp = a.ch.stats.hpMax; W.events.length = 0; A.passa(DT); n += W.events.filter((e) => e.k === "pulso" && e.id === "lobo").length; assert.ok(!(m.lureT > 0), "o lobo segurou o inimigo"); } assert.ok(n >= 8, `só ${n} mordidas`);
  for (let i = 0; i < 45 / DT; i++) { a.ch.d.hp = a.ch.stats.hpMax; A.passa(DT); } assert.ok(!W.buff("lobo") && W.cds.lobo > 0, "recarga menor que a duração");
});
ok("chefe bate de verdade entre um golpe marcado e o outro", () => {
  const { A, l: [a] } = monta("mina-3", 17, ["guerreiro"], false), W = a.W, m = A.mobs.find((q) => q.sim.tpl.boss)!; for (const q of [...A.mobs]) if (q !== m) W.remove(q); perto(W, m); W.anger(m); let n = 0;
  for (let i = 0; i < 40 / DT; i++) { a.ch.d.hp = a.ch.stats.hpMax; const era = m.sim.actN ?? 0; A.passa(DT); if ((m.sim.actN ?? 0) > era && /^bate/.test(m.sim.act ?? "")) n++; } assert.ok(n >= 10, `só ${n} golpes comuns em 40 s`);
});
ok("chefe de masmorra do mapa: guarda a ferida por 25 minutos, longe de casa também, e recuar vivo depois não zera", () => {
  const { A, l: [a] } = monta("mina-3", 17, ["guerreiro"], false), W = a.W, m = A.mobs.find((q) => q.sim.tpl.boss)!, max = m.sim.stats.hpMax, roda = (s: number) => { for (let i = 0; i < s / DT; i++) A.passa(DT); };
  perto(W, m), W.anger(m), (m.sim.hp = max * 0.4), ((m.deu ??= new Map()).set("j0", 900)); const casa = m.home; m.home = [casa[0] + 15, casa[1]]; W.events.length = 0; a.ch.d.hp = 1; (W as unknown as { fall(s: string): void }).fall("prova"); m.home = casa; assert.ok(W.events.some((e) => e.k === "conta" && /25 minutos/.test(e.text)), "avisa"); const v = m.sim.hp; W.moveTo(...(FLOORS.find((f) => f.id === "mina-3")!.up as [number, number]));
  A.time += 1200; roda(5); assert.ok(m.sim.hp <= v + 1, "vinte minutos depois ainda está ferido"); a.ch.revive(), (W.me.dead = false), perto(W, m), W.anger(m); assert.equal(m.lembra, undefined); m.sim.hp = max * 0.3; m.angry = false; (W as unknown as { esquece(m: Mob): void }).esquece(m); (W.me.dead = true), (m.dono = W), roda(60); assert.ok(m.sim.hp > max * 0.39, "recuperou só o que perdeu depois"); assert.ok(m.sim.hp <= max * 0.4 + 1, `recuou e ele voltou a ${(100 * m.sim.hp / max).toFixed(0)}%`); assert.equal(m.deu?.get("j0"), 900, "o dano continua contando");
  m.angry = false; A.time += 400; roda(40); assert.ok(m.sim.hp >= max - 1, "passou o prazo, se cura");
});
ok("todo aviso de chefe dá meio segundo a mais pra reagir, e quem não é chefe não muda", () => {
  let n = 0;
  for (const t of Object.values(MONSTERS).filter((t) => t.boss && t.phases && t.moves?.length && t.levels[0] <= 50)) {
    const ch = new Character(fighter("paladino", Math.min(50, t.levels[0]), false)), A = new Arena(true), W = new TileWorld(ch, { blocked: (x: number, z: number) => Math.abs(x) > 30 || Math.abs(z) > 30, passa: () => true } as never, new Rng(4), [{ monster: t.id, x: 9, z: 9, radius: 1, groups: 1, groupSize: [1, 1], respawn: 9999, levels: t.levels }] as never, [0, 0], V(), V, () => false, A), m = A.mobs[0]; W.eu = "eu";
    W.moveTo(m.x + 2, m.z); W.anger(m); W.events = [];
    for (let i = 0; i < 40 / DT; i++) { ch.d.hp = ch.stats.hpMax; if (i === 300) m.sim.hp = m.sim.stats.hpMax * 0.4; const antes = W.events.length; A.passa(DT); for (const e of W.events.slice(antes)) if (e.k === "mark" && e.id === m.id) (assert.ok(e.t >= 0.9, `${t.id}: ${e.name ?? e.move?.name} avisa só ${e.t.toFixed(2)} s`), n++); W.events = []; }
  }
  assert.ok(n > 300, `poucos avisos medidos: ${n}`);
});
// cada passiva e cada mecânica de classe, em duelo de verdade: a mesma luta com ela e sem ela tem que dar diferente, pro lado que a descrição promete
ok("gente contra gente: toda passiva e toda mecânica de classe vale contra jogador", () => {
  type Priv = { hitMob(m: Mob, k: number, o?: object): void; golpeado(m: Mob, r: object, magic: boolean): number; heal(k: number, q?: boolean): void };
  const dupla = (a: ClassId, b: ClassId, semente = 3) => { const { A, l: [p, q] } = monta("mina-1", 40, [a, b], false, semente); q.W.moveTo(p.W.me.x + 1, p.W.me.z); p.W.duelo = q.W.duelo = { a: p.W, b: q.W, x: p.W.me.x, z: p.W.me.z, conta: 0, t: 9999 }; for (const m of [...A.mobs]) p.W.remove(m); for (const j of [p, q]) { for (const s of Object.values(SKILL)) if (s.kind === "passive" && s.cls === j.ch.d.cls) j.ch.d.train[s.id] = [100, 0]; j.ch.recompute(); } const olha = (x: J, y: J) => (x.W.me.facing = Math.atan2(y.W.me.x - x.W.me.x, y.W.me.z - x.W.me.z)); olha(p, q), olha(q, p); return { A, p, q, m: p.W.rivais[0], P: p.W as unknown as Priv }; };
  const sem = (j: J, id: string) => { const era = j.ch.passive.bind(j.ch); j.ch.passive = (k: string) => k !== id && era(k); j.ch.recompute(); };
  // dano médio que `p` faz em `q`, em 700 golpes
  const dano = (o: ReturnType<typeof dupla>, antes: () => void = () => {}, op: () => object = () => ({ auto: true, act: { done: false } })) => { let t = 0; for (let i = 0; i < 700; i++) { o.q.ch.d.hp = o.q.ch.stats.hpMax, (o.q.W.st = {}), (o.q.W.slowT = 0), (o.q.W.imm = {}), (o.m.brecha = 0); antes(); const h = o.q.ch.d.hp; o.P.hitMob(o.m, 1, op()); t += h - o.q.ch.d.hp; assert.ok(o.p.W.duelo, "o duelo acabou no meio da conta"); o.q.W.pendingHit.length = o.p.W.pendingHit.length = 0, (o.q.W.events.length = o.p.W.events.length = 0); } return t / 700; };
  const compara = (nome: string, a: ClassId, b: ClassId, quem: "p" | "q", id: string, mais: boolean, min: number, antes?: (o: ReturnType<typeof dupla>) => void, op?: () => object) => { if (SKILL[id]?.velha) return; /* saiu no molde clássico */ const c = dupla(a, b), s = dupla(a, b); sem(s[quem], id); const x = dano(c, () => antes?.(c), op), y = dano(s, () => antes?.(s), op), k = x / y - 1; assert.ok(mais ? k > min : k < -min, `${nome}: com ${x.toFixed(1)}, sem ${y.toFixed(1)}`); };
  const costas = (o: ReturnType<typeof dupla>) => void (o.q.W.me.facing = Math.atan2(o.q.W.me.x - o.p.W.me.x, o.q.W.me.z - o.p.W.me.z));
  // de quem bate
  compara("Ponto Fraco", "mago", "barbaro", "p", "ponto-fraco", true, 0.1, (o) => void (o.q.W.slowT = 2)); compara("Pelas Costas", "ladino", "barbaro", "p", "pelas-costas", true, 0.15, costas); compara("Olho Treinado", "cacador", "barbaro", "p", "olho", true, 0.02);
  compara("Contratempo", "bardo", "barbaro", "p", "contratempo", true, 0.3, (o) => void ((o.p.W as unknown as { contra: boolean }).contra = true));
  // de quem apanha
  if (!SKILL.passo.velha) compara("Passo Leve", "barbaro", "cacador", "q", "passo", false, 0.05); compara("Casca Grossa", "guerreiro", "barbaro", "q", "casca", false, 0.1, (o) => void (o.q.ch.d.hp = o.q.ch.stats.hpMax * 0.45)); compara("Aparar", "barbaro", "guerreiro", "q", "aparar", false, 0.04);
  for (const [c, id] of [["guerreiro", "armadura"], ["paladino", "placas-sagradas"], ["barbaro", "peles"], ["clerigo", "vestes-bentas"], ["cacador", "couro-leve"], ["bardo", "casaco-estrada"], ["ladino", "couro-silencioso"]] as [ClassId, string][]) compara(SKILL[id].name, "guerreiro", c, "q", id, false, 0.01);
  if (!SKILL["tecido-runico"].velha) compara("Tecido Bem Costurado", "mago", "mago", "q", "tecido-runico", false, 0.04, undefined, () => ({ skill: true, act: { done: true } }));
  // escudo: segura golpe de gente, e a Fé no Escudo cura
  { const o = dupla("guerreiro", "paladino"); assert.ok(o.q.W.bloqueio > 5, "paladino sem bloqueio"); let b = 0, cura = 0; for (let i = 0; i < 700; i++) { o.q.ch.d.hp = o.q.ch.stats.hpMax * 0.6; const h = o.q.ch.d.hp; o.P.hitMob(o.m, 0.05, { auto: true, act: { done: true } }); const e = o.q.W.events.find((e) => e.k === "dmg" && e.who === "me") as { blocked: boolean; n: number } | undefined; if (e?.blocked) b++, o.q.ch.d.hp > h - e.n && cura++; o.q.W.events.length = o.p.W.events.length = 0, (o.q.W.pendingHit.length = 0); } assert.ok(Math.abs(b / 700 - o.q.W.bloqueio / 100) < 0.07, `bloqueou ${b} de 700, com ${o.q.W.bloqueio}%`); assert.ok(cura > b * 0.9, `Fé no Escudo curou ${cura} de ${b}`); }
  // Contragolpe
  if (!SKILL.contragolpe.velha) { const o = dupla("barbaro", "guerreiro"); let n = 0; for (let i = 0; i < 700; i++) { o.q.ch.d.hp = o.q.ch.stats.hpMax; o.P.hitMob(o.m, 0.1, { auto: true, act: { done: true } }); n += o.q.W.events.filter((e) => e.k === "riposte").length; o.q.W.events.length = o.q.W.pendingHit.length = 0; } assert.ok(n > 5, "Contragolpe nunca saiu contra gente"); }
  // brechas do Ladino: abrem no rival, a Mão Ligeira abre mais, o golpe final gasta e bate mais forte, e quem ataca das sombras pega desprevenido
  { const conta = (tira: boolean) => { const o = dupla("ladino", "guerreiro"); if (tira) sem(o.p, "mao-ligeira"); let t = 0; for (let i = 0; i < 500; i++) { o.q.ch.d.hp = o.q.ch.stats.hpMax; o.m.brecha = 0; o.P.hitMob(o.m, 0.2, { auto: true, act: { done: false } }); t += o.m.brecha ?? 0; } return t / 500; }, c = conta(false), s = conta(true); assert.ok(s > 0.5, `brecha não abre em gente: ${s}`); if (!SKILL["mao-ligeira"].velha) assert.ok(c > s * 1.2, `Mão Ligeira: ${c} contra ${s}`);
    const fim = classSkills("ladino").find((k) => k.power && /final/i.test(k.desc) && k.lv <= 40)!, golpe = (n: number) => { let t = 0; for (let v = 0; v < 25; v++) { const o = dupla("ladino", "guerreiro", 3 + v); o.p.ch.d.skills[fim.id] = 5, (o.p.ch.d.mp = 1e4), (o.m.brecha = n), (o.m.brechaT = 9), (o.p.W.target = o.m); const h = (o.q.ch.d.hp = o.q.ch.stats.hpMax); o.p.W.cast(fim.id); if (n) assert.equal(o.m.brecha, 0, `${fim.name} não gastou as brechas`); o.q.W.stop(); for (let i = 0; i < 16; i++) (o.q.W.target = null), (o.q.W.largou = true), (o.p.W.follow = false), o.A.passa(DT); t += h - o.q.ch.d.hp; } return t; }; const cinco = golpe(5), uma = golpe(1); assert.ok(cinco > uma * 1.3, `${fim.name}: 5 brechas ${cinco}, 1 brecha ${uma}`);
    const o = dupla("ladino", "guerreiro"); assert.ok(!o.p.W.desprevenido(o.m), "de frente e à vista não é desprevenido"); o.p.W.buffs.push({ id: "sumir", t: 5, max: 5, v: 0.5 } as never); if (o.p.W.escondido) assert.ok(o.p.W.desprevenido(o.m), "das sombras não pega desprevenido"); }
  // Guerreiro: as posturas; Clérigo: a cura que queima; Mago: a reação; Bárbaro, Caçadora e Paladino: o que cada um junta batendo em gente
  for (const c of ["guerreiro", "barbaro", "cacador", "paladino"] as ClassId[]) { const o = dupla(c, "bardo"); o.p.ch.d.mp = 0; const n0 = o.p.W.mec.n; for (let i = 0; i < 2; i++) o.q.ch.d.hp = o.q.ch.stats.hpMax, o.P.hitMob(o.m, 0.1, { auto: true, sure: true, act: { done: false } }); assert.ok(c === "guerreiro" ? o.p.ch.d.mp > 0 : o.p.W.mec.n > n0, `${c} não junta nada batendo em gente`); }
  { const dano2 = (p: "ofensiva" | "defensiva") => { const o = dupla("guerreiro", "bardo"); o.p.W.mec.postura = p; return dano(o); }, k = dano2("ofensiva") / dano2("defensiva"); assert.ok(k > 1.18, `posturas em gente: ${k}`); }
  { const o = dupla("clerigo", "bardo"); o.p.W.mec.queima("alento", o.q.W.me.x, o.q.W.me.z); assert.ok(o.p.W.pendingHit.some((h) => h.mob === o.m), "a cura do Clérigo não queima gente"); }
  { const o = dupla("mago", "bardo"); for (const elem of ["gelo", "fogo"]) o.q.ch.d.hp = o.q.ch.stats.hpMax, o.P.hitMob(o.m, 0.1, { skill: true, sure: true, elem, act: { done: false } }); assert.ok(o.p.W.events.some((e) => e.k === "mec"), "elementos não reagem em gente"); }
  // cura: Devoção e Transbordar valem no duelo; Concentração devolve mana lutando
  { const cura = (id: string) => { const o = dupla("clerigo", "guerreiro"); if (id) sem(o.p, id); o.p.ch.d.hp = 1; o.p.W.heal(0.2); return o.p.ch.d.hp; }; assert.ok(cura("") > cura("devocao") * 1.1, "Devoção"); }
  { const mana = (tira: boolean) => { const o = dupla("mago", "guerreiro"); if (tira) sem(o.p, "concentracao"); o.p.ch.d.mp = 0; for (let i = 0; i < 40; i++) (o.p.W.combatT = 5), (o.q.W.target = null), (o.q.W.largou = true), (o.p.ch.d.hp = o.p.ch.stats.hpMax), o.A.passa(DT); return o.p.ch.d.mp; }; assert.ok(mana(false) > mana(true) * 1.05, `Concentração: ${mana(false)} contra ${mana(true)}`); }
  if (!SKILL["sangue-quente"].velha) { const o = dupla("barbaro", "mago"); o.p.ch.d.hp = 50 + Math.round(o.p.ch.stats.hpMax * 0.5); const h = o.p.ch.d.hp; o.p.W.fimDoDuelo(o.p.W); assert.ok(o.p.ch.d.hp > h, "Sangue Quente não cura ao vencer"); }
});
ok("poção: 1,5 s no mundo e na masmorra comum; na de grupo, 30 s a de vida e 12 s a de mana", () => {
  for (const [grupo, vida, mana] of [[false, 1.5, 1.5], [true, 30, 12]] as const) for (const [t, s, outra] of [["pocao-vida-m", vida, "pocao-mana-m"], ["pocao-mana-m", mana, "pocao-vida-m"]] as const) {
    const { A, l } = monta("mina-1", 22, ["mago"]), W = l[0].W; (A as { isolada: boolean }).isolada = grupo; for (const m of [...A.mobs]) W.remove(m); W.ch.d.inv = []; W.ch.stats.hpRegen = W.ch.stats.mpRegen = 0;
    for (const q of ["pocao-vida-m", "pocao-mana-m"]) W.ch.pickUp({ uid: q, tpl: q, qty: 9 });
    const roda = (q: number) => { for (let i = 0; i < q / DT; i++) A.passa(DT); }, bebe = (q: string) => { const n = W.ch.count(q); W.ch.d.hp = W.ch.d.mp = 1; W.potion(q); return W.ch.count(q) < n; };
    assert.ok(bebe(t)); roda(1.1); assert.ok(bebe(outra), "uma esperou a outra"); assert.ok(!bebe(t), "bebeu na recarga"); roda(s - 1.3); assert.ok(!bebe(t), `${t} voltou antes de ${s} s`); roda(1.2); assert.ok(bebe(t), `${t} não voltou em ${s} s`);
    // saiu da masmorra de grupo com a recarga cheia: lá fora vale a de fora
    (A as { isolada: boolean }).isolada = false; W.cds["pocao-vida"] = 30; roda(1); assert.ok(!bebe("pocao-vida-m"), "saiu e bebeu antes da hora"); roda(0.8); assert.ok(bebe("pocao-vida-m"), "saiu da masmorra e continuou esperando os 30 s");
  }
});
ok("tônicos: cada um faz o que diz, a espera é de todos, e a sombra larga quem perseguia", () => {
  const novo = () => { const { A, l } = monta("mina-1", 22, ["guerreiro", "mago"]), m = A.mobs.find((q) => !q.sim.tpl.boss)!; m.sim.hp = m.sim.stats.hpMax = 1e7; perto(l[0].W, m); const W = l[0].W; W.ch.d.inv = []; for (const t of ["limpeza", "regen", "pele", "vento", "furia", "sombra"]) W.ch.pickUp({ uid: t, tpl: "tonico-" + t, qty: 5 }); return { A, W, m, b: l[1].W }; };
  const roda = (A: Arena, s: number, f = () => {}) => { for (let i = 0; i < s / DT; i++) A.passa(DT), f(); };
  { const { A, W } = novo(); W.st = { root: 5, noheal: 5 } as never; W.slowT = 5; W.bleed = [{ name: "veneno", t: 5, max: 5, tick: 1, n: 3, by: "x" }] as never; W.potion("tonico-limpeza"); assert.deepEqual([W.st, W.bleed.length, W.slowT], [{}, 0, 0]); const n = W.ch.count("tonico-pele"); roda(A, 1.2); W.potion("tonico-pele"); assert.equal(W.ch.count("tonico-pele"), n, "bebeu outro na espera"); W.tonCd = 0; W.potCd = 0; W.potion("tonico-pele"); assert.equal(W.ch.count("tonico-pele"), n - 1); }
  { const { A, W } = novo(); for (const m of [...A.mobs]) m.angry = false; W.moveTo(W.me.x, W.me.z); W.ch.stats.hpRegen = 0; W.ch.d.hp = W.ch.stats.hpMax * 0.3; const h = W.ch.d.hp; W.potion("tonico-regen"); for (let i = 0; i < 10.3 / DT; i++) (W as unknown as { passaTonico(d: number): void }).passaTonico(DT); const g = (W.ch.d.hp - h) / W.ch.stats.hpMax; assert.ok(Math.abs(g - 0.25) < 0.04, `recuperou ${g}`); }
  { const { W } = novo(), a = W.ch.stats.atk, v = W.vel; W.potion("tonico-furia"); assert.ok(Math.abs(W.ch.stats.atk / a - 1.12) < 0.001); (W as unknown as { passaTonico(d: number): void }).passaTonico(11); assert.ok(Math.abs(W.ch.stats.atk - a) < 1e-6 && !W.ton); W.tonCd = W.potCd = 0; W.slowT = 9; W.potion("tonico-vento"); W.slowT = 9; assert.ok(Math.abs(W.vel / v - 1.25) < 0.001, "lentidão pegou no vento"); }
  { const golpe = (t: string | null, prato: string | null) => { const { W, m } = novo(); let s = 0; W.ch.stats.eva = 0; if (prato) W.ch.d.comida = { id: prato, t: 900 }; for (let i = 0; i < 600; i++) { W.ch.d.hp = W.ch.stats.hpMax = 1e6; W.ch.stats.eva = 0; if (t) W.ton = { id: t as never, t: 9, max: 9, tick: 1, v: 20, tpl: "tonico-" + t }; s += Math.max(0, W.hitMe(m)); } return s; }, puro = golpe(null, null), pele = golpe("pele", null) / puro, crosta = golpe(null, "crosta-t") / puro; assert.ok(Math.abs(pele - 0.8) < 0.05, `pele ${pele}`); assert.ok(crosta < 0.97 && crosta > 0.86, `crosta ${crosta}`); }
  { const { A, W, m, b } = novo(); void b; W.attack(m); roda(A, 2, () => (W.ch.d.hp = W.ch.stats.hpMax)); assert.ok(m.angry && m.dono === W, "nem começou a briga"); W.potion("tonico-sombra"); assert.ok(W.escondido && !W.target); assert.ok(m.dono !== W, "continuou atrás"); roda(A, 2, () => (W.ch.d.hp = W.ch.stats.hpMax)); assert.ok(m.dono !== W, "achou quem estava invisível"); assert.ok(W.escondido, "apareceu sozinho"); perto(W, m, 1); W.attack(m); roda(A, 2.2, () => (W.ch.d.hp = W.ch.stats.hpMax)); assert.ok(!W.escondido, "bateu e continuou invisível"); assert.equal(W.ton, null); }
  // os que mexem nos atributos: sobem o que dizem, do tamanho que dizem, e somem no fim
  { type Cru = { passaTonico(d: number): void }; const { W } = novo(), bebe = (id: string) => { W.tonCd = W.potCd = 0; W.ch.pickUp({ uid: "n" + id, tpl: id, qty: 1 }); W.potion(id); };
    for (const [id, st, conta] of [["olho", "critRate", "+"], ["carrasco", "critDmg", "+"], ["pressa", "atkSpd", "+"], ["fura", "pen", "+"], ["furia", "atk", "x"], ["gigante", "hpMax", "x"]] as const) { let antes = 0; for (const tam of ["-p", "", "-g"]) { const q = PRATOS.find((k) => k.id === `tonico-${id}${tam}`)!.tonico!, era = W.ch.stats[st] as number; assert.ok(q.v > antes, `${id}${tam}: o maior não é maior`); antes = q.v; bebe(`tonico-${id}${tam}`); const d = conta === "x" ? ((W.ch.stats[st] as number) / era - 1) * 100 : (W.ch.stats[st] as number) - era; assert.ok(d > 0 && Math.abs(d - q.v) < Math.max(0.6, q.v * 0.05), `${id}${tam}: prometeu ${q.v}, deu ${d}`); (W as unknown as Cru).passaTonico(60); assert.ok(Math.abs((W.ch.stats[st] as number) - era) < 1e-6 && !W.ch.gole, `${id}${tam} não saiu`); } } }
  { type Cru = { passaTonico(d: number): void }; const { A, l } = monta("mina-1", 40, ["mago"]), W = l[0].W, bebe = (id: string) => { W.tonCd = W.potCd = 0; W.ch.pickUp({ uid: "n" + id, tpl: id, qty: 1 }); W.potion(id); }; W.ch.stats.mpRegen = 0; W.ch.d.mp = 0; bebe("tonico-mente"); for (let i = 0; i < 10.3 / DT; i++) (W as unknown as Cru).passaTonico(DT); assert.ok(Math.abs(W.ch.d.mp / W.ch.stats.mpMax - 0.3) < 0.02, "a mente não encheu o que diz");
    bebe("tonico-veu"); const v = W.buffs.find((b) => b.id === "veu")!; assert.ok(v && Math.abs(v.pool! / W.ch.stats.hpMax - 0.15) < 0.01, "véu"); W.buffs = [];
    for (const m of [...A.mobs]) (m.angry = false); W.cds = { lanca: 100 } as never; roda(A, 2); const puro = 100 - (W.cds as Record<string, number>).lanca; W.cds = { lanca: 100 } as never; bebe("tonico-foco"); roda(A, 2); const foco = 100 - (W.cds as Record<string, number>).lanca; assert.ok(Math.abs(foco / puro - 1.3) < 0.02, `foco ${foco / puro}`); }
});
ok("banquete: serve quem é do grupo e está perto, e só; em luta não se come", () => {
  const { l: [a, b, c] } = monta("mina-1", 22, ["paladino", "mago", "ladino"]), W = a.W; b.W.moveTo(W.me.x, W.me.z); c.W.moveTo(W.me.x + 60, W.me.z); W.ch.d.inv = []; W.ch.pickUp({ uid: "q", tpl: "banquete-m", qty: 2 }); W.combatT = 3; W.potion("banquete-m"); assert.equal(W.ch.count("banquete-m"), 2); W.combatT = 0;
  const v = b.ch.stats.hpMax; W.potion("banquete-m"); assert.equal(W.ch.count("banquete-m"), 1); assert.equal(W.ch.d.comida!.id, "banquete-m"); assert.equal(b.ch.d.comida!.id, "banquete-m"); assert.ok(b.ch.stats.hpMax > v); assert.equal(c.ch.d.comida, undefined, "serviu quem estava longe");
});
ok("no duelo, a sombra esconde do rival", () => {
  const { A, l: [p, q] } = monta("mina-1", 40, ["mago", "guerreiro"], false); q.W.moveTo(p.W.me.x + 1, p.W.me.z); p.W.duelo = q.W.duelo = { a: p.W, b: q.W, x: p.W.me.x, z: p.W.me.z, conta: 0, t: 9999 }; for (const m of [...A.mobs]) p.W.remove(m);
  for (let i = 0; i < 4; i++) A.passa(DT); q.W.attack(q.W.alvos.find((m) => m.gente)!); assert.ok(q.W.target, "o rival não mirou"); p.ch.pickUp({ uid: "s", tpl: "tonico-sombra", qty: 1 }); p.W.potCd = 0; p.W.potion("tonico-sombra"); assert.ok(p.W.escondido); for (let i = 0; i < 6; i++) A.passa(DT); assert.ok(!q.W.target, "o rival ainda enxerga");
});
ok("chegada: dez no mesmo ponto caem em quadrados diferentes, a pé dali, e ninguém em cima de morador nem atrás de parede", () => {
  const A = new Arena(true), pedra = new Set(["0,0", "1,1", "0,2"]), map = { blocked: (x: number, z: number) => pedra.has(x + "," + z) || x === 4 || Math.abs(x) > 30 || Math.abs(z) > 30, passa: () => true } as never;
  const l = Array.from({ length: 10 }, (_, i) => new TileWorld(new Character(fighter("mago", 10, false)), map, new Rng(i + 1), [], [-20, -20 + i], V(), V, (x, z) => x === 2 && z === 1, A)); for (const W of l) W.moveTo(2, 1);
  assert.equal(new Set(l.map((W) => W.me.x + "," + W.me.z)).size, 10, "gente empilhada"); for (const W of l) assert.ok(Math.max(Math.abs(W.me.x - 2), Math.abs(W.me.z - 1)) <= 3 && W.me.x < 4 && !pedra.has(W.me.x + "," + W.me.z) && !(W.me.x === 2 && W.me.z === 1), `${W.me.x},${W.me.z}`);
  assert.equal(A.pes.size, 10); const a = l[0], era = [a.me.x, a.me.z]; a.moveTo(a.me.x, a.me.z); assert.deepEqual([a.me.x, a.me.z], era, "quem já está no lugar não anda");
});
console.log(`Luta com vários: ${n} provas passaram. ${mortos} abates, ${chefes} chefes, ${quedas} quedas, fúrias vistas: ${[...furias].join(", ")}.`);
void cheb;

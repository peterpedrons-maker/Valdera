import assert from "node:assert/strict";
import { Chao } from "../servidor/chao";
import { Luta, PASSO_LUTA } from "../servidor/luta";
import { Cerca, type Tipo } from "../servidor/cerca";
import { Character } from "../src/sim/character";
import { SKILL } from "../src/sim/data/skills";
import { SPAWN_ZONES } from "../src/sim/data/vale";
import { fighter } from "../src/sim/prova";
import { Espelho } from "../src/sim/rede/espelho";
import type { Quadro, Quer } from "../src/sim/rede/foto";
import { Rng } from "../src/sim/rng";
import { cheb } from "../src/sim/tiles";
import type { ClassId } from "../src/sim/types";

// O ESPELHO CONFERE COM O SERVIDOR? (npm run espelho) Um servidor de luta e jogos de verdade, sem desenho, com atraso de internet no meio do caminho.
const chao = new Chao(), rng = new Rng(9), V = () => ({ x: 0, y: 0, z: 0 }) as never, NV = 12;
type Jogo = { id: string; W: Espelho; ch: Character; sobe: { t: number; f: () => void }[]; desce: { t: number; q: Quadro }[]; correcoes: number; ev: Record<string, number>; sk: string[]; bytes: number };
// `trava`: de vez em quando a internet para por até tantos segundos e depois chega tudo junto
function roda(atraso: number, treme: number, seg: number, cls: ClassId[], trava = 0) {
  const S = new Luta(chao); let agora = 0; S.grupoDe = (id) => (id < "j2" ? ["j0", "j1"] : [id]);
  // quem joga direito, com internet ruim ou não, nunca pode virar aviso de trapaça (cerca.ts)
  const avisos: string[] = [], notas: Partial<Record<Tipo, number>> = {}, cerca = new Cerca({ poeAlerta: () => {} } as never, (t) => avisos.push(t), () => 1e12 + agora * 1000);
  S.nota = (id, tipo, d) => { notas[tipo] = (notas[tipo] ?? 0) + 1; cerca.nota(tipo, { conta: id, login: id, boneco: id }, d); };
  const jogos: Jogo[] = cls.map((c, i) => {
    const id = "j" + i, d = fighter(c, NV, false); (d.prova as unknown) = undefined; const servidor = new Character(structuredClone(d)), ch = new Character(structuredClone(d)), J = S.entra(id, servidor), m = chao.para(() => 0);
    const G: Jogo = { id, ch, W: null!, sobe: [], desce: [], correcoes: 0, ev: {}, sk: Object.keys(d.skills).filter((k) => SKILL[k] && !["passive", "revive"].includes(SKILL[k].kind)), bytes: 0 };
    const vai = (f: () => void) => { const u = G.sobe[G.sobe.length - 1]?.t ?? 0; G.sobe.push({ t: Math.max(u, agora + atraso + rng.range(0, treme) + (trava && rng.chance(0.01) ? rng.range(0.5, trava) : 0)), f }); };
    G.W = new Espelho(ch, m, new Rng(i + 1), [J.W.me.x, J.W.me.z], V(), V, m.morador, { pisa: (e, l) => vai(() => S.pisa(id, e, l)), quer: (q: Quer) => vai(() => S.quer(id, JSON.parse(JSON.stringify(q)))) }); G.W.eu = id; G.W.zera();
    return G;
  });
  // leva cada um pra perto de bichos do nível dele
  const spots = SPAWN_ZONES.filter((z) => z.spot && z.levels[0] <= NV && z.levels[1] >= NV - 5); jogos.forEach((G, i) => { const z = spots[(i >> 1) % spots.length], J = S.jog.get(G.id)!; J.W.moveTo(z.x + 9, z.z + 2); });
  let conta = 0, desvioB = 0, nB = 0, pior = 0;
  for (let k = 0; k < seg * 20; k++) {
    agora += PASSO_LUTA;
    for (const G of jogos) { while (G.sobe[0] && G.sobe[0].t <= agora) G.sobe.shift()!.f(); }
    S.passa();
    if (k % 2 === 0) for (const [id, q] of S.quadros()) { const G = jogos.find((j) => j.id === id)!, cru = JSON.stringify(q), u = G.desce[G.desce.length - 1]?.t ?? 0; G.bytes += cru.length; G.desce.push({ t: Math.max(u, agora + atraso + rng.range(0, treme)), q: JSON.parse(cru) }); }
    for (const G of jogos) {
      while (G.desce[0] && G.desce[0].t <= agora) { const { q } = G.desce.shift()!; if (q.poe && cheb(q.poe[1], q.poe[2], G.W.me.x, G.W.me.z) > 0) G.correcoes++; G.W.quadro(q); }
      const W = G.W; W.update(PASSO_LUTA); for (const e of W.events) G.ev[e.k] = (G.ev[e.k] ?? 0) + 1; const andou = W.events.some((e) => e.k === "floor"); W.events.length = 0; G.ch.takeEvents(); if (andou) W.zera(); // o jogo de verdade monta o lugar novo e então pede tudo
      // a pessoa jogando: marca, bate, usa habilidade, desvia, bebe, saqueia, levanta
      if (W.me.dead) { if (rng.chance(0.05)) W.respawn(); continue; }
      if (!W.target && rng.chance(0.15)) W.nextTarget(); if (rng.chance(0.06)) W.cast(rng.pick(G.sk)); if (G.ch.d.hp < G.ch.stats.hpMax * 0.5 && rng.chance(0.2)) W.potion("pocao-vida-g");
      if (rng.chance(0.02)) W.setDir(rng.int(-1, 1), rng.int(-1, 1)); else if (rng.chance(0.08)) W.setDir(0, 0);
      const c = W.corpses.find((q) => q.gold || q.items.length); if (c && rng.chance(0.05)) W.openCorpse(c), W.take(c, "all");
      if (!W.mobs.length && rng.chance(0.02)) { const z = spots[rng.int(0, spots.length - 1)], J = S.jog.get(G.id)!; J.W.moveTo(z.x + 9, z.z + 2); }
      // o que se vê aqui é o que está lá, a menos do atraso?
      if (k % 20 === 0) for (const m of W.mobs) { const r = S.A.mobs.find((q) => q.id === m.id); if (!r) continue; const d = Math.hypot(r.pos.x - m.pos.x, r.pos.z - m.pos.z); desvioB += d, nB++, (pior = Math.max(pior, d)); }
      conta++;
    }
  }
  // tudo calmo por alguns segundos: os dois lados têm que ficar iguais
  for (const G of jogos) G.W.setDir(0, 0), G.W.stop(), G.W.target && G.W.attack(null);
  for (let k = 0; k < 80; k++) { agora += PASSO_LUTA; if (k > 66) for (const G of jogos) { const r = S.jog.get(G.id)!; if (!r.W.me.dead) r.ch.d.hp = r.ch.stats.hpMax; } /* ninguém cai no último instante: a notícia ainda estaria no caminho. Diferença de antes disso continua acusando */ for (const G of jogos) while (G.sobe[0] && G.sobe[0].t <= agora) G.sobe.shift()!.f(); S.passa(); for (const [id, q] of S.quadros()) jogos.find((j) => j.id === id)!.desce.push({ t: agora + atraso, q: JSON.parse(JSON.stringify(q)) }); for (const G of jogos) { while (G.desce[0] && G.desce[0].t <= agora) G.W.quadro(G.desce.shift()!.q); G.W.update(PASSO_LUTA); G.W.events.length = 0; } }
  for (const [id, q] of S.quadros()) jogos.find((j) => j.id === id)!.desce.push({ t: agora, q: JSON.parse(JSON.stringify(q)) }); for (const G of jogos) while (G.desce[0]) G.W.quadro(G.desce.shift()!.q); // o último recado, que ainda estava no caminho
  const falta: string[] = [];
  for (const G of jogos) { const r = S.jog.get(G.id)!, W = G.W; if (cheb(W.me.x, W.me.z, r.W.me.x, r.W.me.z) > (r.W.target || W.me.t < 1 || r.W.me.t < 1 || r.fila.length ? 1 : 0)) /* um passo ainda no meio do caminho não é desencontro */ falta.push(`${G.id} aqui ${W.me.x},${W.me.z} lá ${r.W.me.x},${r.W.me.z}`); assert.equal(JSON.stringify(G.ch.d.inv), JSON.stringify(r.ch.d.inv), "mochila diferente"); assert.equal(G.ch.d.gold, r.ch.d.gold); assert.equal(G.ch.d.level, r.ch.d.level); assert.ok(Math.abs(G.ch.d.hp - r.ch.d.hp) < G.ch.stats.hpMax * 0.12, "vida diferente"); assert.equal(G.ch.stats.hpMax, r.ch.stats.hpMax); assert.equal(W.me.dead, r.W.me.dead); }
  assert.deepEqual(falta, []);
  assert.deepEqual(avisos, [], "acusou quem joga direito");
  console.log("  a cerca anotou, sem avisar:", JSON.stringify(notas));
  const s = (k: string) => jogos.reduce((a, G) => a + (G.ev[k] ?? 0), 0);
  console.log(`atraso ${Math.round(atraso * 1000)}+${Math.round(treme * 1000)} ms, ${jogos.length} jogadores, ${seg} s: ${s("kill")} abates, ${s("dmg")} danos, ${s("swing")} golpes, ${s("spell")} habilidades, ${s("die")} mortes · correções de passo ${jogos.reduce((a, G) => a + G.correcoes, 0)} · monstro fora do lugar em média ${(desvioB / Math.max(1, nB)).toFixed(2)} m, pior ${pior.toFixed(1)} · ${(jogos.reduce((a, G) => a + G.bytes, 0) / jogos.length / seg / 1024).toFixed(1)} KB/s`);
  assert.ok(s("kill") > 0 && s("dmg") > 20, "ninguém lutou");
}
const T: ClassId[] = ["guerreiro", "clerigo", "mago", "cacador", "barbaro", "ladino", "bardo", "paladino"];
roda(0.02, 0.01, 60, T); roda(0.08, 0.04, 60, T); roda(0.15, 0.1, 60, T); roda(0.25, 0.3, 90, T, 2.5);
// COURO: quem está começando na Esfola tira couro de bicho de iniciante, e o de bicho forte a tela recusa pelo mesmo motivo do servidor
for (const [nv, of, faca, pode] of [[5, 1, 1, true], [18, 1, 1, false], [18, 10, 2, true], [28, 10, 2, false]] as [number, number, number, boolean][]) {
  const S = new Luta(chao); S.grupoDe = (id) => [id]; S.nota = () => {}; const d = fighter("guerreiro", 30, false); (d.prova as unknown) = undefined; d.of = { couro: [of, 0] } as never; d.ferr = { couro: faca } as never; d.ferrV = 2; d.rec = {};
  const ch = new Character(structuredClone(d)), J = S.entra("j", new Character(structuredClone(d))), W = new Espelho(ch, chao.para(() => 0), new Rng(1), [J.W.me.x, J.W.me.z], V(), V, chao.para(() => 0).morador, { pisa: (e, l) => S.pisa("j", e, l), quer: (q: Quer) => S.quer("j", JSON.parse(JSON.stringify(q))) }); W.eu = "j"; W.zera();
  const z = SPAWN_ZONES.find((q) => q.spot && /lobo/.test(JSON.stringify(q)))!; J.W.moveTo(z.x, z.z); const anda = (seg: number) => { for (let k = 0; k < seg * 20; k++) { S.passa(); if (k % 2 === 0) for (const [, q] of S.quadros()) W.quadro(JSON.parse(JSON.stringify(q))); W.update(PASSO_LUTA); W.events.length = 0; ch.takeEvents(); J.ch.d.hp = J.ch.stats.hpMax; } };
  anda(1); const m = S.A.mobs.filter((q) => q.sim.tpl.id === "lobo").sort((a, b) => cheb(a.x, a.z, J.W.me.x, J.W.me.z) - cheb(b.x, b.z, J.W.me.x, J.W.me.z))[0]; assert.ok(m, "sem lobo"); for (const q of S.A.mobs) q.stun = 1e6; m.sim.level = nv; m.deu = new Map([["j", 1]]); m.sim.hp = 0; J.W.bury(m); S.A.mobs.splice(S.A.mobs.indexOf(m), 1); anda(1);
  const c = W.corpses.find((q) => q.couro), la = S.A.corpses.find((q) => q.couro); assert.ok(c && la, "o corpo com couro não chegou"); assert.equal(c.couro!.tier, la.couro!.tier, "grau do couro diferente na tela"); assert.equal(W.daCouro(c), pode, `nível ${nv}, Esfola ${of}`); W.takeTodos(); anda(1); W.coleta(c.couro!); anda(14);
  assert.equal(Object.keys(J.ch.d.rec ?? {}).length > 0, pode, `couro no saco: ${JSON.stringify(J.ch.d.rec)}`);
}
console.log("Espelho conferido.");
// MIRADA CURTA do Caçador, com a tecla segurada e a internet no meio: o pé firma aqui e lá, a flecha sai, ninguém é puxado de volta, e o passo continua
for (const atraso of [0.02, 0.08, 0.2]) {
  const S = new Luta(chao); S.grupoDe = (id) => [id]; S.nota = () => {}; const d = fighter("cacador", 20, false); (d.prova as unknown) = undefined; d.skills.veneno = d.skills["tiro-leque"] = 1;
  const ch = new Character(structuredClone(d)), J = S.entra("j", new Character(structuredClone(d))); let t = 0, puxou = 0, saiu = 0, passos = 0; const la: [number, () => void][] = [], ca: [number, Quadro][] = [];
  S.passa(); // um trecho reto e sem ninguém: aqui só interessa o pé
  const la0 = (() => { for (let z = 380; z < 460; z++) for (let x = 20; x < 120; x++) { let ok = true; for (let i = -12; i <= 12 && ok; i++) for (let j = -2; j <= 2; j++) if (J.W.map.blocked(x + i, z + j)) ok = false; if (ok && !S.A.mobs.some((m) => cheb(m.x, m.z, x, z) < 24)) return [x, z]; } throw new Error("sem trecho livre"); })(); J.W.moveTo(la0[0], la0[1]); const W = new Espelho(ch, chao.para(() => 0), new Rng(1), [J.W.me.x, J.W.me.z], V(), V, chao.para(() => 0).morador, { pisa: (e, l) => la.push([t + atraso, () => S.pisa("j", e, l)]), quer: (q: Quer) => la.push([t + atraso, () => S.quer("j", JSON.parse(JSON.stringify(q)))]) }); W.eu = "j"; W.zera();
  let firme = 0, vez = 0; const roda1 = (s: number) => { for (let k = 0; k < s * 20; k++) { t += PASSO_LUTA; while (la[0] && la[0][0] <= t) la.shift()![1](); for (const m of S.A.mobs) m.stun = 1e6; J.ch.d.hp = J.ch.stats.hpMax; J.ch.d.mp = J.ch.stats.mpMax; S.passa(); if (k % 2 === 0) for (const [, q] of S.quadros()) ca.push([t + atraso, JSON.parse(JSON.stringify(q))]); while (ca[0] && ca[0][0] <= t) { const q = ca.shift()![1]; if (q.poe && vez) puxou++; W.quadro(q); } const x = W.me.x, y = W.me.z; W.update(PASSO_LUTA); if (W.me.x !== x || W.me.z !== y) passos++; if (W.fincado) firme++; for (const e of W.events) if (e.k === "spell" && e.id === "tiro-leque") saiu++; W.events.length = 0; ch.takeEvents(); } };
  roda1(1.5); for (let i = 0; i < 6; i++) { vez = 1; W.setDir(i % 2 ? 1 : -1, 0); roda1(0.5); W.cast("tiro-leque"); const era = passos; roda1(0.3); assert.ok(passos - era <= 1, "andou no meio da mirada"); const fim = passos; roda1(0.9); assert.ok(passos > fim, "a tecla segurada não voltou a andar"); W.setDir(0, 0); roda1(6); }
  assert.ok(saiu === 6, `saíram ${saiu} de 6, com ${atraso * 1000} ms`); assert.equal(puxou, 0, "puxado de volta"); assert.ok(firme > 6 * 5, "não firmou"); console.log(`mirada curta com ${atraso * 1000} ms: ${saiu} de 6 saíram, nenhum puxão`);
}

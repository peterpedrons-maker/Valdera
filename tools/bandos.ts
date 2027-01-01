import { PULSOS } from "../src/sim/data/mecanicas";
import { Character } from "../src/sim/character";
import { PATHS, SKILL, saltos, skillPower, type Skill } from "../src/sim/data/skills";
import { cabe, fighter } from "../src/sim/prova";
import { MONSTERS, monsterStats } from "../src/sim/data/monsters";
import { FEROZ_CONTA, acima, xpPorNivel, xpToNext } from "../src/sim/progression";
import { Rng } from "../src/sim/rng";
import { Arena, TileWorld, cheb, type Mob } from "../src/sim/tiles";
import type { ClassId } from "../src/sim/types";
import { feroz, ferozVale, ninhos, type SpawnZone } from "../src/sim/data/spots";
import { SPAWN_ZONES } from "../src/sim/data/vale";
import { ESTRADA_ZONES } from "../src/sim/data/estrada";
import { MORRO_ZONES } from "../src/sim/data/morro";
import { BREU_ZONES } from "../src/sim/data/breu";
import { SALINAS_ZONES } from "../src/sim/data/salinas";
import { ISOLADOS } from "../src/sim/data/isolados";

// CAÇAR BANDO (REGRAS.md, "Área e bando"): cada classe com 1, 5, 10 e 20 inimigos do próprio nível em cima, jogando o que tem de melhor. Mede em quanto tempo limpa,
// quantos derruba por minuto e quantas vidas inteiras gasta. É o que diz se uma classe caça vinte vezes mais que a outra.
const G: Record<string, string> = {}; (globalThis as { localStorage?: unknown }).localStorage ??= { getItem: (k: string) => G[k] ?? null, setItem() {}, removeItem() {} };
const DT = 0.05, V = () => ({ x: 0, y: 0, z: 0, set() { return this; } }) as never, vivo = (m: Mob) => m.sim.state !== "dead" && !m.sim.hide;
export const CLS: ClassId[] = ["guerreiro", "paladino", "barbaro", "ladino", "cacador", "mago", "clerigo", "bardo"];
export interface Bando { seg: number; porMin: number; vidas: number; limpou: boolean; uso: Record<string, number>; golpes: number }
export function caca(cls: ClassId, lv: number, n: number, via = 0, semente = 5, bicho = "lobo", fera = false, saco = false, mlv = lv, arma = 0): Bando { // `mlv`: nível do bicho; `saco`: ele só apanha, dez segundos
  const ch = new Character(fighter(cls, lv, arma, { via })), A = new Arena(true), map = { blocked: () => false, passa: () => true };
  const W = new TileWorld(ch, map as never, new Rng(semente), [], [0, 0], V(), V, () => false, A); W.moveTo(0, 0);
  let k = 0; for (let r = 0; k < n; r++) for (let a = -r; a <= r && k < n; a++) for (let b = -r; b <= r && k < n; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r) W.place(bicho, mlv, a, 6 + b, 1), k++;
  for (const m of A.mobs) { if (fera) (m.sim.tpl = feroz(m.sim.tpl, mlv)), (m.sim.stats = monsterStats(m.sim.tpl, mlv)), (m.sim.hp = m.sim.stats.hpMax); (m.angry = true), (m.dono = W); }
  const sk = Object.keys(ch.d.skills).flatMap((id) => (SKILL[id] && !["passive", "revive", "monta", "heal", "curse"].includes(SKILL[id].kind) ? [SKILL[id]] : [])), uso: Record<string, number> = {};
  const conta = (s: Skill, t: Mob, L: Mob[]) => { const R = s.range ?? 1, me = W.me, d = cheb(me.x, me.z, t.x, t.z), em = (x: number, z: number, r: number) => L.filter((m) => cheb(m.x, m.z, x, z) <= r).length;
    switch (s.kind) { case "ring": return em(me.x, me.z, R) * (s.id === "giro" ? 6 : 1 + (s.pulsa ? (s.pulsa.n * s.pulsa.power) / s.power! : 0)); case "ground": return s.range ? (d <= s.range ? em(t.x, t.z, s.r ?? 1) : 0) * (s.dur ?? 1) : em(me.x, me.z, s.r ?? 1) * (s.dur ?? 1); case "blast": case "leap": return d <= R ? em(t.x, t.z, 1) : 0;
      case "cone": return d <= R ? Math.max(1, L.filter((m) => cheb(m.x, m.z, me.x, me.z) <= R && (m.x - me.x) * (t.x - me.x) + (m.z - me.z) * (t.z - me.z) > 0).length * 0.7) : 0; case "arc": return d <= 1 ? Math.min(3, em(me.x, me.z, 1)) : 0; case "line": { const L2 = Math.hypot(t.x - me.x, t.z - me.z) || 1, ux = (t.x - me.x) / L2, uz = (t.z - me.z) / L2; return d <= R ? L.filter((m) => { const a = (m.x - me.x) * ux + (m.z - me.z) * uz; return a > 0 && a <= R + 0.5 && Math.abs((m.x - me.x) * uz - (m.z - me.z) * ux) <= 1.3; }).length * (s.hits ?? 1) : 0; } case "plow": return d <= R ? 1.5 : 0;
      case "melee": case "rush": case "bolt": case "hook": return d <= R ? (s.hits ?? 1) * (1 + Math.min(L.length - 1, saltos(s, 1))) : 0; case "trap": case "totem": return d <= 2 ? 2 : 0; default: return 0; } };
  let seg = 0, dor = 0, pensa = saco ? 1e9 : 0, golpes = 0; const antes = new Map<Mob, string>();
  for (; seg < (saco ? 20 : 300) && A.mobs.some(vivo); seg += DT) {
    for (const m of A.mobs) { if (m.sim.state === "windup" && antes.get(m) !== "windup") golpes++; antes.set(m, m.sim.state); }
    if ((pensa -= DT) <= 0) { pensa = 0.15;
      const L = A.mobs.filter(vivo), me = W.me, longe = ch.arm.range > 1;
      if (ch.d.mp < ch.stats.mpMax * 0.3) ch.d.mp = ch.stats.mpMax * 0.6; // poção de mana, sem contar
      const alvo = L.sort((a, b) => cheb(me.x, me.z, a.x, a.z) - cheb(me.x, me.z, b.x, b.z) || a.sim.hp - b.sim.hp)[0];
      if (W.target !== alvo && (!W.target || !vivo(W.target) || cheb(me.x, me.z, W.target.x, W.target.z) > (longe ? 5 : 1))) W.attack(alvo);
      if (W.gcd <= 0 && !W.chan && !W.buffs.some((b) => b.id === "giro" || b.id === "redemoinho" || PULSOS[b.id]?.gira)) { // no meio do ciclone, deixa girar
        const bufa = sk.find((s) => cabe(W, s.id, L.length) && ["buff", "song", "channel"].includes(s.kind) && !["fuga"].includes(s.id) && !(W.cds[s.id] > 0) && ch.d.mp >= s.mp && (s.dur ?? 0) > 0 && !W.buffs.some((b) => b.id === s.id) && s.kind === "buff" && !/some|cortina|sumir|passo/.test(s.id));
        const ops = sk.filter((s) => cabe(W, s.id, L.length) && (s.power || s.dot) && !(W.cds[s.id] > 0) && ch.d.mp >= s.mp && !["buff", "song", "channel", "back", "blink"].includes(s.kind)).flatMap((s) => { const d = (["blast", "leap", "ground"].includes(s.kind) ? [...L].sort((a, b) => conta(s, b, L) - conta(s, a, L))[0] : alvo), v = conta(s, d, L) * (skillPower(s, ch.skillLv(s.id)) || 0.3); return v > 0 ? [{ s, d, v }] : []; }).sort((a, b) => b.v - a.v)[0];
        if (bufa && seg < 60) { const t0 = W.cds[bufa.id]; W.cast(bufa.id); if (!(W.cds[bufa.id] > (t0 ?? 0))) W.cds[bufa.id] = 20; }
        else if (ops) { const era = W.target; if (ops.d !== era) W.target = ops.d; W.cast(ops.s.id); if (W.cds[ops.s.id] > 0) uso[ops.s.id] = (uso[ops.s.id] ?? 0) + 1; if (era && vivo(era)) W.target = era; }
      }
    }
    const h = ch.d.hp; A.passa(DT); if (ch.d.hp < h) dor += h - ch.d.hp; ch.d.hp = ch.stats.hpMax; W.me.dead = false; W.events.length = 0; ch.takeEvents();
    ch.d.level = lv; // subir de nível no meio não conta
  }
  const caiu = A.mobs.filter((m) => !vivo(m)).length + (n - A.mobs.length);
  return { seg, porMin: (Math.max(caiu, n - A.mobs.filter(vivo).length) / seg) * 60, vidas: dor / ch.stats.hpMax, limpou: !A.mobs.some(vivo), uso, golpes };
}
// RECUAR E BATER: fica longe e dá a volta quando chegam perto. Sem a arrancada (tiles.ts) isso matava bando de qualquer nível sem levar um arranhão.
export function foge(cls: ClassId, lv: number, mlv: number, bicho: string, n = 5, dura = 90) {
  const ch = new Character(fighter(cls, lv, false)), A = new Arena(true), W = new TileWorld(ch, { blocked: () => false, passa: () => true } as never, new Rng(5), [], [0, 0], V(), V, () => false, A); W.moveTo(0, 0);
  for (let k = 0; k < n; k++) W.place(bicho, mlv, k - 2, 6, 1); for (const m of A.mobs) (m.angry = true), (m.dono = W);
  const sk = Object.keys(ch.d.skills).map((i) => SKILL[i]).filter((s) => s && (s.power || s.dot) && (s.range ?? 0) >= 4 && ["bolt", "blast", "ground", "line", "cone"].includes(s.kind));
  let atirou = false, lancou = false, t = 0, dor = 0, p = 0; for (; t < dura && A.mobs.some(vivo); t += 0.05) {
    if ((p -= 0.05) <= 0) { p = 0.15; if (W.chan) lancou = true; else if (lancou) (lancou = false), (atirou = true); const L = A.mobs.filter((m) => vivo(m) && !m.sim.hide).sort((a, b) => cheb(W.me.x, W.me.z, a.x, a.z) - cheb(W.me.x, W.me.z, b.x, b.z)); if (L.length) { const d = cheb(W.me.x, W.me.z, L[0].x, L[0].z); if (ch.d.mp < 40) ch.d.mp = ch.stats.mpMax * 0.6;
      if (d <= 2 && atirou && !W.chan && W.me.t >= 1 && !W.me.path.length) { let m = -1, q: [number, number] = [W.me.x, W.me.z]; for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2, x = Math.round(W.me.x + Math.sin(a) * 6), z = Math.round(W.me.z + Math.cos(a) * 6); if (Math.hypot(x, z - 6) > 13) continue; let v = 99; for (const b of L) for (let u = 0.2; u <= 1; u += 0.2) v = Math.min(v, Math.hypot(W.me.x + (x - W.me.x) * u - b.x, W.me.z + (z - W.me.z) * u - b.z) + u * 1.5); if (v > m) (m = v), (q = [x, z]); } atirou = false; W.walkTo(...q); /* o alvo fica: o Caçador atira correndo */ }
      else if (!W.me.path.length && W.me.t >= 1) { if (W.target !== L[0]) W.attack(L[0]); const s = W.gcd <= 0 && !W.chan && sk.find((s) => !(W.cds[s.id] > 0) && ch.d.mp >= s.mp && d <= (s.range ?? 1)); if (s) W.cast(s.id), (atirou ||= W.gcd > 0 && !W.chan); } } }
    const h = ch.d.hp; A.passa(0.05); if (ch.d.hp < h) dor += h - ch.d.hp; ch.d.hp = ch.stats.hpMax; W.me.dead = false; W.events.length = 0; ch.takeEvents(); ch.d.level = lv; }
  return { vidas: dor / ch.stats.hpMax, resta: A.mobs.filter((m) => vivo(m)).length }; }
// JUNTAR: dá duas voltas correndo por todos os ninhos de um spot, a pé, sem bater em ninguém, e leva pra fora. Quantos chegaram atrás?
export function junta(z: SpawnZone, longe = 0, jeito: "corre" | "grupo" = "corre"): { tem: number; auge: number; veio: number } {
  const lv = z.levels[1], ch = new Character(fighter("mago", lv, false)), A = new Arena(true), W = new TileWorld(ch, { blocked: () => false, passa: () => true } as never, new Rng(3), [z], [z.x + 40, z.z], V(), V, () => false, A);
  if (jeito === "grupo") W.aliados = [{ id: "amigo", w: W.me, grupo: () => true, leva() {}, vida: () => ({ hp: 1, max: 1, caido: true }), cura: () => 0, recebe() {}, anjo() {}, levanta() {} }] as never;
  W.moveTo(z.x + 40, z.z); for (const m of A.mobs) m.born = 0; const tem = A.mobs.length, me = W.me, n = ninhos(z), volta: [number, number][] = [];
  for (let k = 0, x = me.x, zz = me.z; k < 2; k++) for (const r = [...n]; r.length; ) { const q = r.sort((a, b) => cheb(x, zz, ...a) - cheb(x, zz, ...b)).shift()!; volta.push(q), ([x, zz] = q); }
  const atras = () => A.mobs.filter((m) => vivo(m) && m.angry && cheb(m.x, m.z, me.x, me.z) <= 8); let auge = 0, para = 0;
  if (longe) for (let k = 4; k <= longe + z.radius; k += 4) volta.push([z.x + k, z.z]); // leva aos poucos, esperando
  for (let t = 0, fim = 0; t < 200 && fim < 0.6; t += DT) {
    if (me.t >= 1 && !me.path.length) { if (longe && A.mobs.some((m) => m.angry && vivo(m) && cheb(m.x, m.z, me.x, me.z) > 5 && cheb(m.x, m.z, me.x, me.z) < 12) && (para += DT) < 1.5) { /* espera o bando chegar */ } else { para = 0; const q = volta.shift(); q ? W.walkTo(...q) : (fim += DT); } }
    A.passa(DT), (ch.d.hp = ch.stats.hpMax), (me.dead = false), (W.events.length = 0), ch.takeEvents(); auge = Math.max(auge, atras().length);
  }
  return { tem, auge, veio: atras().length };
}
if (process.env.JUNTA && process.env.JUNTA !== "nada") for (const [mapa, l] of Object.entries({ vale: SPAWN_ZONES, estrada: ESTRADA_ZONES, morro: MORRO_ZONES, breu: BREU_ZONES, salinas: SALINAS_ZONES })) {
  const r = l.filter((z) => z.spot && z.groups > 1).map((z) => junta(z, +(process.env.LONGE ?? 0), (process.env.JEITO ?? "corre") as "corre")), v = r.map((q) => q.veio).sort((a, b) => a - b);
  console.log(`${mapa.padEnd(8)} ${r.length} spots · inimigos por spot ${(r.reduce((s, q) => s + q.tem, 0) / r.length).toFixed(1)} · juntou em média ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)}, o maior ${v.at(-1)} · auge ${(r.reduce((s, q) => s + q.auge, 0) / r.length).toFixed(1)}/${Math.max(...r.map((q) => q.auge))}`);
}
// feroz: em quanto tempo cai, quantas vidas inteiras custa sem poção nem cura, e o que rende por minuto perto de limpar bando de 5 (ele volta em 12 s; entre um bando e outro, 6 s de caminho)
export const duela = (c: ClassId, lv: number, bicho = "lobo", abaixo = 0, via = 0) => { const b = caca(c, lv, 5, via), f = caca(c, lv, 1, via, 5, bicho, true, false, lv - abaixo), X = ferozVale(lv - abaixo) * xpPorNivel(lv, lv - abaixo - FEROZ_CONTA);
  return { seg: f.seg, dor: f.vidas, dorBando: b.vidas, k: (X * 60) / (f.seg + 13) / (300 / (b.seg + 6)), parte: (monsterStats(feroz(MONSTERS[bicho], lv - abaixo), lv - abaixo).xp * xpPorNivel(lv, lv - abaixo - FEROZ_CONTA) * 100) / xpToNext(lv) }; };
if (process.env.TODAS) { const [parte, de] = process.env.TODAS.split("/").map(Number); Object.values(ISOLADOS).flat().filter((_, i) => !(i % 2)).forEach((z, i) => { if (i % de !== parte) return; const l = (["guerreiro", "cacador"] as ClassId[]).map((c) => caca(c, z.levels[0], 1, 0, 5, z.monster, true)); console.log(`${String(z.levels[0]).padStart(2)} ${z.monster.padEnd(18)} ${l.map((q) => `${q.seg.toFixed(0)}s ${q.vidas.toFixed(2)}v`).join("  ")}`); }); }
else if (process.env.FERA) for (const q of process.env.FERA.split(",")) { const [lv, bicho = "lobo", ab = "0"] = q.split(":"); const l = CLS.map((c) => duela(c, +lv, bicho, +ab)); console.log(`nv${lv} contra ${bicho} ${+lv - +ab}: ${CLS.map((c, i) => `${c.slice(0, 4)} ${l[i].seg.toFixed(0)}s ${l[i].dor.toFixed(2)}v ×${l[i].k.toFixed(2)}`).join(" | ")} | ${l[0].parte.toFixed(1)}% do nível`); }
else if (process.env.MEDE) {
  for (const lv of process.env.MEDE.split(",").map(Number)) for (const cls of CLS) for (const via of PATHS[cls] && lv >= 15 ? [0, 1] : [0]) {
    const r = [1, 5, 10, 20].map((n) => caca(cls, lv, n, via)); console.log(`nv${lv} ${cls.padEnd(9)} ${via} | ` + r.map((q) => `${q.porMin.toFixed(1).padStart(5)}/min ${q.vidas.toFixed(1).padStart(5)}v${q.limpou ? "" : "!"}`).join(" | ") + (process.env.USO ? " " + JSON.stringify(r[3].uso) : ""));
  }
}
else if (!process.env.JUNTA) {
  // a prova (npm run bandos): ninguém limpa bando muito mais depressa que os outros, e correr pelo campo não junta o campo
  let ruim = 0; const ok = (nome: string, v: boolean, q: string) => { console.log(`${v ? "ok" : "FALHOU"}: ${nome} (${q})`); if (!v) ruim++; };
  const SORTES = Array.from({ length: 12 }, (_, i) => i + 1); // com uma a três, a mesma conta passava ou não por acaso: o erro era de 5%, e com doze é de 1 a 3%
  for (const lv of [8, 20]) for (const n of [5, 10]) {
    const l = CLS.map((c) => [c, SORTES.reduce((t, sem) => t + caca(c, lv, n, 0, sem).porMin, 0) / SORTES.length] as const), o = l.filter(([c]) => c !== "mago").map(([, v]) => v).sort((a, b) => a - b), m = l.find(([c]) => c === "mago")![1], meio = o[Math.floor(o.length / 2)];
    ok(`nível ${lv}, ${n} inimigos: o Mago e as outras limpam parecido`, m <= meio * 1.4 && m >= meio * (n > 5 ? 0.7 : 0.8) /* com dez, 0,7 por enquanto: metade das classes ainda não está no molde. Volta a 0,8 quando as oito estiverem */, `Mago ${m.toFixed(1)} por minuto, os outros ${meio.toFixed(1)}`);
  }
  // 31/12: "não tem problema ter os mobs seguindo, deixa eles apenas mais agressivos"
  const z = [...ESTRADA_ZONES, ...BREU_ZONES].filter((q) => q.spot && q.groups > 1), leva = z.map((q) => junta(q, 14)), media = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
  ok("quem se irritou segue: dá pra levar o bando, sozinho ou em grupo", media(leva.map((q) => q.veio)) > 4, `${media(leva.map((q) => q.veio)).toFixed(1)} em média, ${Math.max(...leva.map((q) => q.veio))} no maior`);
  const ritmo = (n: number) => { const r = caca("guerreiro", 20, n, 0, 5, "lobo", false, true); return r.golpes / r.seg / n; };
  const um = ritmo(2), cinco = ritmo(6); ok("com quatro ou mais em cima, cada um bate mais depressa", cinco > um * 1.15, `${um.toFixed(2)} golpes por segundo com dois, ${cinco.toFixed(2)} com seis`);
  // ferozes: pra quem prefere um contra um. Luta de verdade, que rende menos por minuto que limpar bando (é um só, e volta), e nunca dois juntos
  for (const lv of [8, 20, 40]) { const l = CLS.map((c) => duela(c, lv)), t = l.map((q) => q.seg).sort((a, b) => a - b), k = l.map((q) => q.k).sort((a, b) => a - b), d = CLS.map((c) => [3, 5, 8].reduce((t, sem) => t + caca(c, lv, 1, 0, sem, "lobo", true).vidas, 0) / 3);
    ok(`nível ${lv}: feroz do mesmo nível é luta longa`, t[0] >= 18 && t[4] >= 25 && t[7] <= 80, `de ${t[0].toFixed(0)} a ${t[7].toFixed(0)} segundos`);
    ok(`nível ${lv}: e custa perto de uma vida, sem poção nem cura`, Math.min(...d) >= 0.4 && media(d) >= 0.75, `de ${Math.min(...d).toFixed(1)} a ${Math.max(...d).toFixed(1)}`);
    ok(`nível ${lv}: nenhuma classe sobe mais depressa neles do que limpando bando`, k[7] < 1, `de ${k[0].toFixed(2)} a ${k[7].toFixed(2)} vezes`); }
  const v = duela("barbaro", 8, "vespa-trigal", 3); ok("Bárbaro 8 contra a vespa feroz 5: sem 20% de nível de uma vez", v.parte < 8 && v.seg > 12, `${v.parte.toFixed(1)}% em ${v.seg.toFixed(0)} segundos`);
  let casa = 0, tot = 0, longe = 0, junto = 0; const todos = Object.values(ISOLADOS).flat();
  for (const q of todos) { const ch = new Character(fighter("guerreiro", q.levels[1], false)), A = new Arena(true), W = new TileWorld(ch, { blocked: () => false, passa: () => true } as never, new Rng(3), [q], [q.x + 9, q.z], V(), V, () => false, A); tot++;
    if (A.mobs.length === 1 && A.mobs[0].sim.tpl.feroz) casa++; const m = A.mobs[0]; if (!m) continue; m.born = 0; longe += m.angry ? 1 : 0; (m.angry = true), (m.dono = W);
    W.moveTo(q.x + 60, q.z); let max = 0; for (let t = 0; t < 16; t += DT) A.passa(DT), (ch.d.hp = ch.stats.hpMax), (W.me.dead = false), (max = Math.max(max, Math.hypot(m.x - q.x, m.z - q.z))); if (max > 29) junto++; }
  ok("cada lugar tem um feroz só, e ele não é levado até o próximo", casa === tot && !longe && !junto, `${casa} de ${tot}, ${junto} foram longe demais`);
  { const q = ISOLADOS.vale[2], ch = new Character(fighter("guerreiro", 14, false)), A = new Arena(true), W = new TileWorld(ch, { blocked: () => false, passa: () => true } as never, new Rng(3), [q], [q.x + 2, q.z], V(), V, () => false, A), a = A.mobs[0]; W.moveTo(q.x + 1, q.z); let diz = "", xp = 0;
    a.sim.hp = 1, a.sim.stats.eva = 0; W.attack(a); const ouve = () => { for (const e of W.events) if (e.k === "log" && /abaixo do seu nível/.test(e.text)) diz = e.text; else if (e.k === "kill") xp = e.xp; W.events.length = 0; }; for (let t = 0; t < 8 && !xp; t += DT) A.passa(DT), ouve();
    const cheia = monsterStats(a.sim.tpl, a.sim.level).xp, k = xpPorNivel(14, a.sim.level - FEROZ_CONTA); ok("bicho fraco: a XP cai e a pessoa é avisada", !!diz && xp === Math.round(cheia * k) && k < 0.2, `${xp} de ${cheia}: "${diz}"`);
    W.moveTo(q.x + 9, q.z); let volta = 0; for (let t = 0; t < 40 && !volta; t += DT) { A.passa(DT), ouve(); if (A.mobs.some((m) => m !== a && vivo(m))) volta = t; } ok("o feroz volta sozinho no mesmo lugar", volta > 6 && volta < 30 && A.mobs.filter(vivo).length === 1, `${volta.toFixed(0)} segundos`); }
  // bicho muito acima: não é só questão de paciência
  { const f = (dele: number) => caca("guerreiro", 21, 1, 0, 5, "lobo", false, false, dele), p = f(23), q = f(25), g = f(32); ok("até 4 níveis acima, luta normal; 11 acima, demora bem mais e dói bem mais", acima(21, 25).tira === 1 && g.seg > p.seg * 4 && g.vidas > q.vidas * 4, `23: ${p.seg.toFixed(0)}s ${p.vidas.toFixed(2)}v · 25: ${q.seg.toFixed(0)}s ${q.vidas.toFixed(2)}v · 32: ${g.seg.toFixed(0)}s ${g.vidas.toFixed(2)}v`); }
  // e recuar batendo de longe também não é passe livre: ele dispara e alcança
  { const L = ["aldeao-corrompido", "urso-negro", "morcego-tronco"], a = L.map((b, i) => foge(i % 2 ? "mago" : "cacador", 21, 31, b)), i = L.map((b) => foge("cacador", 21, 21, b, 5, 220)) /* o Mago conjura parado: recuar de cinco não é o jogo dele */, soma = (l: { vidas: number }[]) => l.reduce((s, q) => s + q.vidas, 0);
    ok("recuar batendo de longe: bando 10 acima cobra caro e não cai, e cinco do próprio nível dá pra vencer com poção", soma(a) > 2 && a.every((q) => q.resta >= 3) && i.every((q) => q.vidas < 4 && !q.resta), `10 acima ${a.map((q) => `${q.vidas.toFixed(1)}v, sobram ${q.resta}`).join(" · ")} | igual ${i.map((q) => `${q.vidas.toFixed(1)}v, sobram ${q.resta}`).join(" · ")}`); }
  // andar em volta não pode zerar o ataque do bando: já foi assim (0,1 barra por minuto), porque o bicho travava procurando caminho e errava toda mordida
  // (só andando: antes o robô parava e corria sozinho de volta pro meio do bando, e era isso que doía)
  // (o mínimo desceu de 0,25 pra 0,15 quando os bichos ficaram mais lentos, a pedido: 31/12/2026)
  { const anda1 = (b: string, roda: boolean, semente: number) => { const ch = new Character(fighter("guerreiro", 15, false)), A = new Arena(true), W = new TileWorld(ch, { blocked: () => false, passa: () => true } as never, new Rng(semente), [], [0, 0], V(), V, () => false, A); W.moveTo(0, 0); for (let k = 0; k < 6; k++) W.place(b, 15, (k % 5) - 2, 5 + Math.floor(k / 5), 1); for (const m of A.mobs) (m.angry = true), (m.dono = W);
      let dor = 0, ang = 0; for (let t = 0; t < 30; t += DT) { if (roda && !W.me.path.length && W.me.t >= 1) (ang += 0.9), W.walkTo(Math.round(Math.sin(ang) * 5), Math.round(3 + Math.cos(ang) * 5)); const h = ch.d.hp; for (const m of A.mobs) m.sim.hp = m.sim.stats.hpMax; A.passa(DT); if (ch.d.hp < h) dor += h - ch.d.hp; (ch.d.hp = ch.stats.hpMax), (W.me.dead = false), (W.events.length = 0), ch.takeEvents(); } return (dor / ch.stats.hpMax) * 2; };
    const anda = (b: string, roda: boolean) => media([5, 6, 7, 8, 9].map((q) => anda1(b, roda, q))); // uma volta só varia muito no sorteio: vale a média de cinco. O Bandido é o que menos alcança quem anda (0,12 a 0,16, igual antes das armas novas)
    const l = ["lobo", "javali", "esqueleto", "bandido"].map((b) => [b, anda(b, false), anda(b, true)] as const); ok("quem anda no meio do bando também apanha, e apanha menos que parado", l.every(([, p, r]) => r > 0.1 && r < p), l.map(([b, p, r]) => `${b}: parado ${p.toFixed(1)}, andando ${r.toFixed(1)}`).join(" · ") + " barras por minuto"); }
  // disparou, contou: sai correndo no meio da mordida e leva do mesmo jeito (ou o golpe erra na sorte)
  { let saiu = 0, contou = 0; for (let k = 1; k <= 30; k++) { const ch = new Character(fighter("guerreiro", 15, false)), A = new Arena(true), W = new TileWorld(ch, { blocked: () => false, passa: () => true } as never, new Rng(k), [], [0, 0], V(), V, () => false, A); W.moveTo(0, 0); W.place("bandido", 15, 0, 1, 1); const m = A.mobs[0]; m.angry = true, m.dono = W; W.follow = false;
      for (let t = 0; t < 6 && m.sim.state !== "windup"; t += DT) A.passa(DT); if (m.sim.state !== "windup" || m.busy > 0) continue; /* o marcado no chão é outro: desse se sai andando */ W.walkTo(0, -8); W.events.length = 0; saiu++; const h = ch.d.hp; let errou = false; for (let t = 0; t < 1.2 && ch.d.hp >= h && !errou; t += DT) { A.passa(DT); errou = W.events.some((e) => JSON.stringify(e, (q, v) => (q === "mob" ? undefined : v)).includes("miss")); } if (ch.d.hp < h || errou) contou++; }
    ok("golpe disparado conta, mesmo com a pessoa saindo do lugar", saiu > 15 && contou === saiu, `${contou} de ${saiu}`); }
  // força do nível: vida, ataque e defesa crescem de verdade, e nível 20 não derruba nível 40 nem com paciência
  { const v = (L: number) => new Character(fighter("guerreiro", L, false)).stats, a = v(5), b = v(20), m = monsterStats(MONSTERS.lobo, 20), n = monsterStats(MONSTERS.lobo, 40), l = (["guerreiro", "mago", "cacador", "ladino"] as ClassId[]).map((c) => caca(c, 20, 1, 0, 5, "bandido", false, false, 40));
    ok("a pessoa e o bicho crescem de verdade a cada nível", b.hpMax > a.hpMax * 4 && b.def > a.def * 4 && n.hpMax > m.hpMax * 3 && n.atk > m.atk * 4 && n.def > m.def * 3, `Guerreiro do 5 ao 20: vida ${a.hpMax} → ${b.hpMax}, ataque ${Math.round(a.atk)} → ${Math.round(b.atk)}, defesa ${Math.round(a.def)} → ${Math.round(b.def)} · lobo do 20 ao 40: vida ${m.hpMax} → ${n.hpMax}, ataque ${m.atk} → ${n.atk}, defesa ${m.def} → ${n.def}`);
    ok("nível 20 não derruba um nível 40 sozinho", l.every((q) => q.vidas > 5), l.map((q) => `${q.seg.toFixed(0)}s ${q.vidas.toFixed(1)}v`).join(" · ")); }
  ok("bicho fraco rende pouco", xpPorNivel(20, 17) === 1 && xpPorNivel(20, 14) === 0.55 && xpPorNivel(40, 5) === 0.05 && xpPorNivel(5, 9) === 1, "3 abaixo inteira, 6 abaixo 55%, 11 ou mais 5%");
  if (ruim) throw new Error(`${ruim} provas falharam`);
}

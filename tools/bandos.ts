import { Character } from "../src/sim/character";
import { PATHS, SKILL, saltos, skillPower, type Skill } from "../src/sim/data/skills";
import { fighter } from "../src/sim/prova";
import { monsterStats } from "../src/sim/data/monsters";
import { Rng } from "../src/sim/rng";
import { Arena, TileWorld, cheb, type Mob } from "../src/sim/tiles";
import type { ClassId } from "../src/sim/types";
import { FEROZ, feroz, ninhos, type SpawnZone } from "../src/sim/data/spots";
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
export function caca(cls: ClassId, lv: number, n: number, via = 0, semente = 5, bicho = "lobo", fera = false, saco = false): Bando { // `saco`: ele só apanha, dez segundos
  const ch = new Character(fighter(cls, lv, false, { via })), A = new Arena(true), map = { blocked: () => false, passa: () => true };
  const W = new TileWorld(ch, map as never, new Rng(semente), [], [0, 0], V(), V, () => false, A); W.moveTo(0, 0);
  let k = 0; for (let r = 0; k < n; r++) for (let a = -r; a <= r && k < n; a++) for (let b = -r; b <= r && k < n; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r) W.place(bicho, lv, a, 6 + b, 1), k++;
  for (const m of A.mobs) { if (fera) (m.sim.tpl = feroz(m.sim.tpl)), (m.sim.stats = monsterStats(m.sim.tpl, lv)), (m.sim.hp = m.sim.stats.hpMax); (m.angry = true), (m.dono = W); }
  const sk = Object.keys(ch.d.skills).flatMap((id) => (SKILL[id] && !["passive", "revive", "monta", "heal", "curse"].includes(SKILL[id].kind) ? [SKILL[id]] : [])), uso: Record<string, number> = {};
  const conta = (s: Skill, t: Mob, L: Mob[]) => { const R = s.range ?? 1, me = W.me, d = cheb(me.x, me.z, t.x, t.z), em = (x: number, z: number, r: number) => L.filter((m) => cheb(m.x, m.z, x, z) <= r).length;
    switch (s.kind) { case "ring": return em(me.x, me.z, R); case "ground": return s.range ? (d <= s.range ? em(t.x, t.z, s.r ?? 1) : 0) * (s.dur ?? 1) : em(me.x, me.z, s.r ?? 1) * (s.dur ?? 1); case "blast": case "leap": return d <= R ? em(t.x, t.z, 1) : 0;
      case "cone": return d <= R ? Math.max(1, L.filter((m) => cheb(m.x, m.z, me.x, me.z) <= R && (m.x - me.x) * (t.x - me.x) + (m.z - me.z) * (t.z - me.z) > 0).length * 0.7) : 0; case "arc": return d <= 1 ? Math.min(3, em(me.x, me.z, 1)) : 0; case "line": return d <= R ? Math.min(R, 1 + em(t.x, t.z, 1) * 0.3) : 0; case "plow": return d <= R ? 1.5 : 0;
      case "melee": case "rush": case "bolt": case "hook": return d <= R ? (s.hits ?? 1) * (1 + Math.min(L.length - 1, saltos(s, 1))) : 0; case "trap": case "totem": return d <= 2 ? 2 : 0; default: return 0; } };
  let seg = 0, dor = 0, pensa = saco ? 1e9 : 0, golpes = 0; const antes = new Map<Mob, string>();
  for (; seg < (saco ? 20 : 300) && A.mobs.some(vivo); seg += DT) {
    for (const m of A.mobs) { if (m.sim.state === "windup" && antes.get(m) !== "windup") golpes++; antes.set(m, m.sim.state); }
    if ((pensa -= DT) <= 0) { pensa = 0.15;
      const L = A.mobs.filter(vivo), me = W.me, longe = ch.arm.range > 1;
      if (ch.d.mp < ch.stats.mpMax * 0.3) ch.d.mp = ch.stats.mpMax * 0.6; // poção de mana, sem contar
      const alvo = L.sort((a, b) => cheb(me.x, me.z, a.x, a.z) - cheb(me.x, me.z, b.x, b.z) || a.sim.hp - b.sim.hp)[0];
      if (W.target !== alvo && (!W.target || !vivo(W.target) || cheb(me.x, me.z, W.target.x, W.target.z) > (longe ? 5 : 1))) W.attack(alvo);
      if (W.gcd <= 0) {
        const bufa = sk.find((s) => ["buff", "song", "channel"].includes(s.kind) && !["fuga"].includes(s.id) && !(W.cds[s.id] > 0) && ch.d.mp >= s.mp && (s.dur ?? 0) > 0 && !W.buffs.some((b) => b.id === s.id) && s.kind === "buff" && !/some|cortina|sumir|passo/.test(s.id));
        const ops = sk.filter((s) => (s.power || s.dot) && !(W.cds[s.id] > 0) && ch.d.mp >= s.mp && !["buff", "song", "channel", "back", "blink"].includes(s.kind)).flatMap((s) => { const d = (["blast", "leap", "ground"].includes(s.kind) ? [...L].sort((a, b) => conta(s, b, L) - conta(s, a, L))[0] : alvo), v = conta(s, d, L) * (skillPower(s, ch.skillLv(s.id)) || 0.3); return v > 0 ? [{ s, d, v }] : []; }).sort((a, b) => b.v - a.v)[0];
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
// JUNTAR: dá duas voltas correndo por todos os ninhos de um spot, a pé, sem bater em ninguém, e leva pra fora. Quantos chegaram atrás?
export function junta(z: SpawnZone, longe = 0, jeito: "corre" | "grupo" = "corre"): { tem: number; auge: number; veio: number } {
  const lv = z.levels[1], ch = new Character(fighter("mago", lv, false)), A = new Arena(true), W = new TileWorld(ch, { blocked: () => false, passa: () => true } as never, new Rng(3), [z], [z.x + 40, z.z], V(), V, () => false, A);
  if (jeito === "grupo") W.aliados = [{ id: "amigo", w: W.me, grupo: () => true, leva() {}, vida: () => ({ hp: 1, max: 1, caido: true }), cura: () => 0, recebe() {}, anjo() {}, levanta() {} }] as never;
  W.moveTo(z.x + 40, z.z); for (const m of A.mobs) m.born = 0; const tem = A.mobs.length, me = W.me, n = ninhos(z), volta: [number, number][] = [];
  for (let k = 0, x = me.x, zz = me.z; k < 2; k++) for (const r = [...n]; r.length; ) { const q = r.sort((a, b) => cheb(x, zz, ...a) - cheb(x, zz, ...b)).shift()!; volta.push(q), ([x, zz] = q); }
  const atras = () => A.mobs.filter((m) => vivo(m) && m.angry && cheb(m.x, m.z, me.x, me.z) <= 8); let auge = 0, para = 0;
  if (longe) for (let k = 4; k <= longe + z.radius; k += 4) volta.push([z.x + k, z.z]); // leva aos poucos, esperando
  for (let t = 0, fim = 0; t < 200 && fim < 0.6; t += DT) {
    if (me.t >= 1 && !me.path.length) { if (longe && A.mobs.some((m) => m.angry && vivo(m) && cheb(m.x, m.z, me.x, me.z) > 5 && cheb(m.x, m.z, me.x, me.z) < 12) && (para += DT) < 1.5) { /* espera o bando chegar */ } else { para = 0; const q = volta.shift(); q ? W.moveTo(...q) : (fim += DT); } }
    A.passa(DT), (ch.d.hp = ch.stats.hpMax), (me.dead = false), (W.events.length = 0), ch.takeEvents(); auge = Math.max(auge, atras().length);
  }
  return { tem, auge, veio: atras().length };
}
if (process.env.JUNTA) for (const [mapa, l] of Object.entries({ vale: SPAWN_ZONES, estrada: ESTRADA_ZONES, morro: MORRO_ZONES, breu: BREU_ZONES, salinas: SALINAS_ZONES })) {
  const r = l.filter((z) => z.spot && z.groups > 1).map((z) => junta(z, +(process.env.LONGE ?? 0), (process.env.JEITO ?? "corre") as "corre")), v = r.map((q) => q.veio).sort((a, b) => a - b);
  console.log(`${mapa.padEnd(8)} ${r.length} spots · inimigos por spot ${(r.reduce((s, q) => s + q.tem, 0) / r.length).toFixed(1)} · juntou em média ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)}, o maior ${v.at(-1)} · auge ${(r.reduce((s, q) => s + q.auge, 0) / r.length).toFixed(1)}/${Math.max(...r.map((q) => q.auge))}`);
}
// o que rende por minuto, contando o caminho até o próximo: bando de 5 (cada um vale 1) contra feroz (vale FEROZ.xp + 15% do lugar), um por vez ou 4 juntos
export const rende = (c: ClassId, lv: number, via = 0) => { const b = caca(c, lv, 5, via), f = caca(c, lv, 1, via, 5, "lobo", true), j = caca(c, lv, 4, via, 5, "lobo", true), X = FEROZ.xp * 1.15;
  return { bando: 300 / (b.seg + 6), feroz: (X * 60) / (f.seg + 5), quatro: (X * 240) / (j.seg + 8), seg: f.seg, dor: f.vidas, dorBando: b.vidas, dor4: j.vidas }; };
if (process.env.FERA) for (const lv of process.env.FERA.split(",").map(Number)) for (const c of CLS) { const r = rende(c, lv); console.log(`nv${lv} ${c.padEnd(9)} bando ${r.bando.toFixed(1).padStart(5)} (${r.dorBando.toFixed(1)}v) | feroz ${r.feroz.toFixed(1).padStart(5)} em ${r.seg.toFixed(0)}s, ${r.dor.toFixed(2)}v | quatro ${r.quatro.toFixed(1).padStart(5)} (${r.dor4.toFixed(1)}v)`); }
else if (process.env.MEDE) {
  for (const lv of process.env.MEDE.split(",").map(Number)) for (const cls of CLS) for (const via of PATHS[cls] && lv >= 15 ? [0, 1] : [0]) {
    const r = [1, 5, 10, 20].map((n) => caca(cls, lv, n, via)); console.log(`nv${lv} ${cls.padEnd(9)} ${via} | ` + r.map((q) => `${q.porMin.toFixed(1).padStart(5)}/min ${q.vidas.toFixed(1).padStart(5)}v${q.limpou ? "" : "!"}`).join(" | ") + (process.env.USO ? " " + JSON.stringify(r[3].uso) : ""));
  }
}
else if (!process.env.JUNTA) {
  // a prova (npm run bandos): ninguém limpa bando muito mais depressa que os outros, e correr pelo campo não junta o campo
  let ruim = 0; const ok = (nome: string, v: boolean, q: string) => { console.log(`${v ? "ok" : "FALHOU"}: ${nome} (${q})`); if (!v) ruim++; };
  for (const lv of [8, 20]) for (const n of [5, 10]) {
    const l = CLS.map((c) => [c, caca(c, lv, n).porMin] as const), o = l.filter(([c]) => c !== "mago").map(([, v]) => v).sort((a, b) => a - b), m = l.find(([c]) => c === "mago")![1], meio = o[Math.floor(o.length / 2)];
    ok(`nível ${lv}, ${n} inimigos: o Mago fica na frente por pouco`, m <= meio * 1.75 && m >= meio * 0.9, `Mago ${m.toFixed(1)} por minuto, os outros ${meio.toFixed(1)}`);
  }
  // 31/12: "não tem problema ter os mobs seguindo, deixa eles apenas mais agressivos"
  const z = [...ESTRADA_ZONES, ...BREU_ZONES].filter((q) => q.spot && q.groups > 1), leva = z.map((q) => junta(q, 14)), media = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
  ok("quem se irritou segue: dá pra levar o bando, sozinho ou em grupo", media(leva.map((q) => q.veio)) > 4, `${media(leva.map((q) => q.veio)).toFixed(1)} em média, ${Math.max(...leva.map((q) => q.veio))} no maior`);
  const ritmo = (n: number) => { const r = caca("guerreiro", 20, n, 0, 5, "lobo", false, true); return r.golpes / r.seg / n; };
  const um = ritmo(2), cinco = ritmo(6); ok("com quatro ou mais em cima, cada um bate mais depressa", cinco > um * 1.15, `${um.toFixed(2)} golpes por segundo com dois, ${cinco.toFixed(2)} com seis`);
  // ferozes: pra quem prefere um contra um
  for (const lv of [4, 20, 40]) { const l = CLS.map((c) => rende(c, lv)), k = l.map((q) => q.feroz / q.bando), o = [...k].sort((a, b) => a - b);
    ok(`nível ${lv}: caçar feroz rende parecido com limpar bando de cinco, sem passar muito em classe nenhuma`, o[0] >= 0.7 && o[4] >= 0.88 && o[4] <= 1.2 && o[7] <= 1.45, `de ${o[0].toFixed(2)} a ${o[7].toFixed(2)} vezes, no meio ${o[4].toFixed(2)}`);
    ok(`nível ${lv}: um feroz dói menos que um bando de cinco`, l.every((q) => q.dor < q.dorBando), `${media(l.map((q) => q.dor)).toFixed(1)} contra ${media(l.map((q) => q.dorBando)).toFixed(1)} vidas`); }
  let juntos = 0, longe = 0, casa = 0, tot = 0;
  for (const q of Object.values(ISOLADOS).flat()) { const ch = new Character(fighter("guerreiro", q.levels[1], false)), A = new Arena(true), W = new TileWorld(ch, { blocked: () => false, passa: () => true } as never, new Rng(3), [q], [q.x, q.z], V(), V, () => false, A); tot++;
    if (A.mobs.length === 6 && A.mobs.every((m) => m.sim.tpl.feroz)) casa++;
    for (const m of A.mobs) m.born = 0; W.moveTo(q.x, q.z); for (let t = 0; t < 4; t += DT) A.passa(DT), (ch.d.hp = ch.stats.hpMax); longe += A.mobs.filter((m) => m.angry).length;
    const alvo = A.mobs[0]; W.attack(alvo); for (let t = 0; t < 14 && vivo(alvo); t += DT) A.passa(DT), (ch.d.hp = ch.stats.hpMax), (W.events.length = 0), ch.takeEvents(); juntos = Math.max(juntos, A.mobs.filter((m) => m.angry && vivo(m) && m !== alvo).length); }
  ok("cada território tem seis ferozes", casa === tot, `${casa} de ${tot}`);
  ok("no meio do território ninguém vem, e quem luta com um não chama outro", longe === 0 && juntos === 0, `${longe} vieram sozinhos, ${juntos} vieram juntos`);
  if (ruim) throw new Error(`${ruim} provas falharam`);
}

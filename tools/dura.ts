// QUANTO DURA SEM CURA (npm run dura): a pergunta que calibra inimigo é "ele cai antes de conseguir se curar?" (dono, 01/01/2027). Aqui ninguém se cura: sai do vermelho, bate, e cai em tantos
// segundos e tantos golpes. BICHO=khaled LV=50 N=1 C=guerreiro:1,ladino:1 escolhe
import { Arena, TileWorld, cheb } from "../src/sim/tiles";
import { Rng } from "../src/sim/rng";
import { SKILL } from "../src/sim/data/skills";
import { cabe } from "../src/sim/prova";
import { VIDAS, vestido, type Vida } from "../src/sim/vestido";
import type { ClassId } from "../src/sim/types";

const V = () => ({ x: 0, y: 0, z: 0 }) as never, DT = 0.05;
export function dura(cls: ClassId, via: number, vida: Vida, bicho: string, lv: number, n = 1, sem = 2, desvia = true) {
  const ch = vestido(cls, lv, via, vida), A = new Arena(true), W = new TileWorld(ch, { blocked: (x: number, z: number) => Math.abs(x) > 18 || Math.abs(z) > 18, passa: () => true } as never, new Rng(sem), [], [0, 0], V(), V, () => false, A);
  W.heal = () => {}; (ch.stats as { hpRegen: number }).hpRegen = 0; W.moveTo(0, 0); W.place(bicho, lv, 0, 3, n); for (const m of A.mobs) (m.sim.stats.hpMax *= 1000), (m.sim.hp = m.sim.stats.hpMax), W.anger(m); // ninguém morre antes da hora
  const sk = Object.keys(ch.d.skills).map((i) => SKILL[i]).filter((s) => s && s.cls && s.kind !== "heal"); let t = 0, golpes = 0, maior = 0, pensa = 0;
  for (; t < 300 && !W.me.dead && ch.d.hp > 0; t += DT) {
    const me = W.me, b = A.mobs.find((m) => m.sim.state !== "dead"); if (!b) break; for (const m of A.mobs) if (m.sim.state !== "dead") m.sim.hp = m.sim.stats.hpMax;
    if (desvia && !me.path.length && W.marks.some((m) => m.tiles.some(([x, z]) => x === me.x && z === me.z))) { let m: [number, number] | null = null, d = 99; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const x = me.x + i, z = me.z + j, q = Math.max(Math.abs(i), Math.abs(j)); if (q < d && W.free(x, z) && !W.marks.some((k) => k.tiles.some(([u, v]) => u === x && v === z))) (d = q), (m = [x, z]); } if (m) W.stopChan(), W.walkTo(...m); }
    else if ((pensa -= DT) <= 0) { pensa = 0.25; if (W.target !== b) W.attack(b); if (!ch.impeto) ch.d.mp = ch.stats.mpMax; if (!W.chan && W.gcd <= 0 && !me.path.length) { const s = sk.find((s) => cabe(W, s.id, n) && !(W.cds[s.id] > 0) && ch.d.mp >= s.mp && !["back", "blink", "leap", "plow", "rush"].includes(s.kind) && (s.kind === "buff" ? !W.buff(s.id) : !!s.power && cheb(me.x, me.z, b.x, b.z) <= (s.range ?? 1))); if (s) W.cast(s.id); } }
    const h = ch.d.hp; A.passa(DT); for (const e of W.events as { k: string; who?: unknown; miss?: boolean; n?: number }[]) if (e.k === "dmg" && e.who === "me" && !e.miss) golpes++, (maior = Math.max(maior, e.n ?? 0)); W.events.length = 0; ch.takeEvents(); void h;
  }
  return { t, golpes, maior: maior / ch.stats.hpMax };
}
if (/dura\.mjs$/.test(process.argv[1] ?? "")) {
  const n = +(process.env.N ?? 1), S = [2, 5, 9];
  for (const q of (process.env.BICHO ?? "khaled:50").split(",")) { const [bicho, lv] = q.split(":"); console.log(`\n${bicho} nível ${lv}${n > 1 ? ` × ${n}` : ""}: segundos de pé sem cura nenhuma (golpes que levou; o maior, em parte da vida)`);
    for (const c of (process.env.C ?? "guerreiro:1,paladino:1,barbaro:0,ladino:1,mago:0,clerigo:0").split(",")) { const [cls, via] = c.split(":"); console.log("  ", cls.padEnd(10), VIDAS.map((v) => { const l = S.map((s) => dura(cls as ClassId, +via, v, bicho, +lv, n, s)), m = (f: (x: (typeof l)[0]) => number) => l.reduce((a, x) => a + f(x), 0) / l.length; return `${v} ${m((x) => x.t).toFixed(0)}s (${m((x) => x.golpes).toFixed(0)}; ${Math.round(m((x) => x.maior) * 100)}%)`; }).join("  |  ")); } }
}

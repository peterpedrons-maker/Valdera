// CHEFE DE MASMORRA DO MAPA, SOZINHO (npm run solo): cada classe, com cada subclasse, contra o chefe de verdade, na sala dele, no nível dele. O robô joga como gente atenta: sai do vermelho
// (percebe 9 em 10, e demora um instante), corre da bomba, bebe poção com a recarga do jogo, usa a cura e os reforços da classe e escolhe a habilidade que mais rende.
// BICHO=aranha-mae C=ladino:0 VIDA=medio S=4 escolhe. A regra que isso guarda está em REGRAS.md ("As três forças")
import { Arena, TileWorld, cheb, type Mob } from "../src/sim/tiles";
import { Rng } from "../src/sim/rng";
import { FLOORS, FS } from "../src/sim/data/caves";
import { MONSTERS } from "../src/sim/data/monsters";
import { ITEM_TPL } from "../src/sim/data/items";
import { SKILL, skillPower, skillDot, PATHS } from "../src/sim/data/skills";
import { dica } from "../src/sim/mec-chefe";
import { cabe } from "../src/sim/prova";
import { PAPEL_DE } from "../src/sim/social/regras";
import { vestido, type Vida } from "../src/sim/vestido";
import type { ClassId } from "../src/sim/types";

const V = () => ({ x: 0, y: 0, z: 0, set() { return this; } }) as never, DT = 0.05;
export interface Alvo { chao: string; id: string; nv: number }
export const CHEFES: Alvo[] = [
  ...FLOORS.filter((f) => !/aqueduto|fundicao|prova|patio|terreno/.test(f.id)).flatMap((f) => f.zones.filter((z) => MONSTERS[z.monster]?.boss).map((z) => ({ chao: f.id, id: z.monster, nv: z.levels[1] }))),
  ...["varro", "capataz", "coveiro-mor", "uivo", "boca-larga", "conde", "galhada", "rainha-sal", "broca", "olho-branco", "khaled"].map((id) => ({ chao: "", id, nv: MONSTERS[id].levels[1] })), // os do mapa aberto
];
export interface Luta { venceu: boolean; seg: number; pocoes: number; resta: number; minha: number }
export type Quem = [ClassId, number];
export function duelo(quem: Quem[], vida: Vida, c: Alvo, semente: number, percebe = 0.9, forca = 1): Luta {
  const f = FLOORS.find((q) => q.id === c.chao), nv = c.nv, map = f ? { blocked: (x: number, z: number) => f.open[(z - f.oz) * FS + (x - f.ox)] !== 1, passa: () => true } : { blocked: (x: number, z: number) => Math.abs(x) > 16 || Math.abs(z) > 16, passa: () => true }, sorte = new Rng(semente * 31 + 7), rng = new Rng(semente);
  const A = new Arena(true), l = quem.map(([cls, via], i) => {
    const ch = vestido(cls, nv, via, vida), W = new TileWorld(ch, map as never, rng, f && !i ? f.povo ?? f.zones : [], (f?.up ?? [0, 0]) as [number, number], V(), V, () => false, A);
    W.eu = "j" + i; if (quem.length > 1) W.companheiro = () => true;
    for (const id of [melhorPocao("vida", nv), melhorPocao("mana", nv)]) if (id) ch.d.inv.push({ x: 0, y: 0, item: { uid: "r" + id, tpl: id, qty: 200 } } as never);
    const sk = Object.keys(ch.d.skills).map((i) => SKILL[i]).filter((s) => s && !["passive", "revive", "monta", "channel"].includes(s.kind) && !["provocar", "chamado", "palavra-dura", "abrir-guarda"].includes(s.id));
    return { W, ch, cls, via, sk, viu: new Map<object, number>(), falha: {} as Record<string, number>, pensa: i * 0.07, n0: ch.count(melhorPocao("vida", nv)!), longe: ch.arm.range > 1 };
  });
  type J = (typeof l)[number];
  for (const j of l) j.W.aliados = l.filter((o) => o !== j).map((o) => ({ id: o.W.eu, w: o.W.me, grupo: () => true, leva() {}, vida: () => ({ hp: o.ch.d.hp, max: o.ch.stats.hpMax, caido: o.W.me.dead }), cura: (k: number) => { const a = o.ch.d.hp; o.W.curado(k); return Math.round(o.ch.d.hp - a); }, recebe: (r: never) => o.W.recebe(r), anjo() {}, levanta() {} })) as never;
  const W0 = l[0].W; if (!f) W0.place(c.id, nv, 0, 0, 1);
  const b = A.mobs.find((m) => m.sim.tpl.id === c.id)!; for (const m of [...A.mobs]) if (m !== b) W0.remove(m); A.respawns.length = 0; b.sim.stats.atk *= forca;
  const livre: [number, number][] = []; for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) { const d = Math.max(Math.abs(i), Math.abs(j)); if (d >= 4 && d <= 6 && W0.free(b.x + i, b.z + j) && W0.sees(b.x + i, b.z + j, b.x, b.z)) livre.push([b.x + i, b.z + j]); }
  for (const j of l) { const k = Math.floor(sorte.next() * livre.length); j.W.moveTo(...(livre.splice(k, 1)[0] ?? [b.x + 1, b.z])); if (j.cls === "guerreiro") j.W.poePostura((process.env.POST as never) ?? (j.via === 1 ? "defensiva" : "ofensiva")); }
  let t = 0, minha = 1; const vivo = (m: Mob) => m.sim.state !== "dead" && !m.sim.hide, morto = () => b.sim.state === "dead" || !A.mobs.includes(b), pv = melhorPocao("vida", nv)!, pm = melhorPocao("mana", nv);
  const pensa = (j: J) => {
    const { W, ch, sk, viu, falha } = j, me = W.me, hp = ch.d.hp / ch.stats.hpMax, L = A.mobs.filter((m) => vivo(m) && m.angry), perigo = (x: number, z: number) => W.marks.some((q) => viu.get(q)! <= t && q.tiles.some(([u, v]) => u === x && v === z));
    const usa = (id: string) => { const a = W.cds[id] ?? 0, g = W.gcd; W.cast(id); const ok = (W.cds[id] ?? 0) > a || W.gcd > g || !!W.chan; if (!ok) falha[id] = t + 1.5; return ok; };
    if (hp < 0.55 && !(W.cds["pocao-vida"] > 0) && W.potCd <= 0) W.potion(pv);
    if (!ch.impeto && pm && ch.d.mp < ch.stats.mpMax * 0.35 && !(W.cds["pocao-mana"] > 0) && W.potCd <= 0) W.potion(pm);
    const dc = W.mecBoss ? dica(W) : null; let anda: [number, number] | null = null;
    if (dc && typeof dc === "object") anda = [dc.x, dc.z];
    else if (perigo(me.x, me.z)) { let d = 99; for (let i = -6; i <= 6; i++) for (let k = -6; k <= 6; k++) { const x = me.x + i, z = me.z + k, q = Math.max(Math.abs(i), Math.abs(k)) + cheb(x, z, b.x, b.z) * (j.longe ? 0.02 : 0.1); if (q < d && W.free(x, z) && !perigo(x, z) && W.sees(me.x, me.z, x, z)) (d = q), (anda = [x, z]); } }
    if (anda && (anda[0] !== me.x || anda[1] !== me.z)) { const p = me.path[me.path.length - 1]; if (!p || p[0] !== anda[0] || p[1] !== anda[1]) { if (W.chan && !W.chan.conj) W.stopChan(); W.walkTo(...anda); } return; }
    if (!L.length) { if (vivo(b) && W.target !== b) W.attack(b); return; }
    const alvo = L.filter((m) => m !== b).sort((p, q) => cheb(me.x, me.z, p.x, p.z) - cheb(me.x, me.z, q.x, q.z)).find((m) => cheb(me.x, me.z, m.x, m.z) <= Math.max(2, ch.arm.range)) ?? (vivo(b) ? b : L[0]);
    if (W.target !== alvo || (!me.path.length && cheb(me.x, me.z, alvo.x, alvo.z) > ch.arm.range)) W.attack(alvo);
    if (W.chan || W.gcd > 0 || me.path.length) return;
    const d = cheb(me.x, me.z, alvo.x, alvo.z), pode = sk.filter((s) => cabe(W, s.id, L.length) && !(W.cds[s.id] > 0) && !(falha[s.id] > t) && ch.d.mp >= (ch.impeto ? s.imp ?? 0 : s.mp));
    // a cura vai pra quem está pior: em dupla, quase sempre o outro
    const o = l.filter((q) => !q.W.me.dead).sort((p, q) => p.ch.d.hp / p.ch.stats.hpMax - q.ch.d.hp / q.ch.stats.hpMax)[0]; W.amigo = o === j ? null : o.W.eu;
    const ferido = Math.min(hp, o.ch.d.hp / o.ch.stats.hpMax), cura = ferido < (l.length > 1 && PAPEL_DE[j.cls] === "suporte" ? 0.85 : 0.65) && pode.find((s) => s.kind === "heal" || (s.hot === "hp" && !W.buffs.some((q) => q.id === s.id)));
    const bufa = pode.find((s) => ["buff", "song"].includes(s.kind) && !W.buffs.some((q) => q.id === s.id) && (s.kind !== "song" || !W.cancao) && !/some|cortina|sumir/.test(s.id) && (s.id !== "corpo-mole" || hp < 0.75) && !(s.power && d > 2));
    const praga = pode.find((s) => s.kind === "curse" && s.fx === "marca" && d <= (s.range ?? 1) && !(alvo.markT > 0));
    const vale = (s: (typeof sk)[number]) => { const k = ch.skillLv(s.id), p = skillPower(s, k) * (s.hits ?? 1) * (s.id === "giro" ? 6 : 1) * (["ground", "totem", "trap"].includes(s.kind) ? Math.min(s.dur ?? 1, 8) : 1) + skillDot(s, k) * 0.8 + (s.pulsa ? s.pulsa.n * s.pulsa.power * 0.8 : 0); return (s.final ? ((alvo.brecha ?? 0) >= 4 ? p * alvo.brecha! : 0) : p) / (1 + (s.conj ?? 0)); };
    const ataque = pode.filter((s) => !["buff", "song", "heal", "curse", "back", "blink"].includes(s.kind) && (s.power || s.dot) && d <= Math.max(1, s.range ?? 1)).sort((p, q) => vale(q) - vale(p)).find((s) => vale(s) > 0);
    if (!(cura && usa(cura.id))) if (!(bufa && usa(bufa.id))) if (!(praga && usa(praga.id))) if (ataque) usa(ataque.id);
  };
  for (const j of l) j.W.attack(b);
  for (; t < 900 && !morto() && l.some((j) => !j.W.me.dead && j.ch.d.hp > 0); t += DT) {
    for (const j of l) { if (j.W.me.dead) continue; for (const q of j.W.marks) if (!j.viu.has(q)) j.viu.set(q, sorte.chance(percebe) ? t + 0.3 + sorte.next() * 0.25 : 1e9); if ((j.pensa -= DT) <= 0) (j.pensa = 0.15), pensa(j); }
    A.passa(DT); for (const j of l) (j.W.events.length = 0), j.ch.takeEvents(), (j.ch.d.level = nv), (minha = Math.min(minha, j.ch.d.hp / j.ch.stats.hpMax));
  }
  return { venceu: morto(), seg: t, pocoes: l[0].n0 - l[0].ch.count(pv), resta: morto() ? 0 : b.sim.hp / b.sim.stats.hpMax, minha };
}
const melhorPocao = (k: string, nv: number): string | undefined => Object.values(ITEM_TPL).filter((t) => new RegExp(`^pocao-${k}-[a-z]$`).test(t.id) && t.level <= nv).sort((x, y) => y.level - x.level)[0]?.id;
// LIMITE: quantas vezes o ataque do chefe ainda poderia subir até a classe perder metade das lutas. 1 = no fio; 1,3 = vence com folga de 30%; 0,7 = não dá
export function limite(quem: Quem[], vida: Vida, c: Alvo, S = 4, percebe = 0.9) {
  let a = Math.log(0.1), b = Math.log(6); for (let i = 0; i < 6; i++) { const m = (a + b) / 2; let v = 0; for (let s = 0; s < S; s++) v += +duelo(quem, vida, c, 3 + s * 7, percebe, Math.exp(m)).venceu; if (v * 2 >= S) a = m; else b = m; }
  return Math.exp((a + b) / 2);
}
export const TODAS = (Object.keys(PATHS) as ClassId[]).flatMap((c) => [0, 1].map((v) => [[c, v]] as Quem[]));
if (/solo\.mjs$/.test(process.argv[1] ?? "")) {
  // C=ladino:0,mago:1 um de cada vez; C=ladino:1+clerigo:0 os dois juntos
  const [k, n] = (process.env.PARTE ?? "0/1").split("/").map(Number), S = +(process.env.S ?? 3), vida = (process.env.VIDA ?? "medio") as Vida, P = +(process.env.P ?? 0.9), nome = (q: Quem[]) => q.map((p) => p.join(":")).join("+");
  const quem = process.env.C ? process.env.C.split(",").map((g) => g.split("+").map((q) => [q.split(":")[0], +q.split(":")[1]] as Quem)) : TODAS, bichos = process.env.BICHO?.split(",");
  const pares = CHEFES.filter((q) => !bichos || bichos.includes(q.id)).flatMap((c) => quem.map((q) => [c, q] as const)).filter((_, i) => i % n === k);
  for (const [c, q] of pares) {
    if (process.env.LIMITE) { console.log([c.id, c.nv, nome(q), limite(q, vida, c, S, P).toFixed(2), Math.round(duelo(q, vida, c, 3, 0.95, 0.1).seg)].join("\t")); continue; }
    const l = Array.from({ length: S }, (_, i) => duelo(q, vida, c, 3 + i * 7, P)), m = (f: (q: Luta) => number) => l.reduce((a, q) => a + f(q), 0) / S;
    console.log([c.id, c.nv, nome(q), l.filter((q) => q.venceu).length / S, Math.round(m((q) => q.seg)), m((q) => q.pocoes).toFixed(1), m((q) => q.resta).toFixed(2), m((q) => q.minha).toFixed(2)].join("\t"));
  }
  process.exit(0);
}

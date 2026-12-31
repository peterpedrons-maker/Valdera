// Prova dos reforços de grupo (src/sim/data/apoio.ts): cada habilidade chega em quem está no grupo e por perto, com o número que o texto
// promete; não chega em quem não está; não soma com ela mesma; e sozinho nada muda. Roda junto de `npm run social`.
import { Character } from "../src/sim/character";
import { monta, type Recebido } from "../src/sim/apoio";
import { APOIO, falaApoio } from "../src/sim/data/apoio";
import { CLASSES } from "../src/sim/data/classes";
import { PATHS, SKILL } from "../src/sim/data/skills";
import { fighter } from "../src/sim/prova";
import { Rng } from "../src/sim/rng";
import { Central } from "../src/sim/social/central";
import { Ensaio } from "../src/sim/social/ensaio";
import { PAPEL_DE } from "../src/sim/social/regras";
import { TileWorld, type Aliado } from "../src/sim/tiles";
import type { ClassId } from "../src/sim/types";

// sorte marcada: os jogadores de ensaio sorteiam onde pisar, e a prova não pode passar num dia e falhar no outro
let sorte = new Rng(1); Math.random = () => sorte.next();
let falhas = 0, provas = 0;
const ok = (nome: string, v: unknown) => { provas++; if (!v) falhas++, console.log("FALHOU:", nome); };
// o golpe médio: acerta sempre que a chance passa da metade, sem crítico e sem variação. Com sorteio, seis golpes de cada lado diziam pouco
class SemSorte extends Rng { chance(p: number) { return p >= 0.5; } range(a: number, b: number) { return (a + b) / 2; } }
class V { constructor(public x = 0, public y = 0, public z = 0) {} set(x: number, y: number, z: number) { return Object.assign(this, { x, y, z }); } copy(o: V) { return this.set(o.x, o.y, o.z); } }
const mundo = (cls: ClassId, via = 0, nv = 50) => {
  const ch = new Character(fighter(cls, nv, false, { via })), W = new TileWorld(ch, { blocked: () => false } as never, new Rng(7), [], [0, 0], new V() as never, () => new V() as never, () => false);
  W.moveTo(0, 0);
  return { ch, W };
};
const amigo = (x: number, no = true, hp = 1000) => {
  const veio: Recebido[] = [], q = { hp, max: 1000, caido: hp <= 0 }, a: Aliado = { id: "a" + x, w: { x, z: 0, fx: x, fz: 0, t: 1, dur: 0.2, facing: 0, pos: new V(x) } as never, leva() {}, grupo: () => no, vida: () => q, cura: (k) => { const n = Math.min(q.max - q.hp, k * q.max); q.hp += n; return n; }, recebe: (r) => void veio.push(r), anjo() {}, levanta: (k) => void ((q.hp = k * q.max), (q.caido = false)) };
  return { a, veio, q };
};
const usa = (W: TileWorld, id: string) => { W.cds = {}, (W.gcd = 0), (W.ch.d.mp = W.ch.stats.mpMax), W.cast(id); for (let i = 0; i < 24; i++) W.update(0.05); };
const CLS = Object.keys(CLASSES) as ClassId[], tem: Record<string, number> = {};
for (const cls of CLS) for (const via of [0, 1]) {
  const { ch, W } = mundo(cls, via), perto = amigo(3), longe = amigo(14), fora = amigo(2, false);
  W.aliados = [perto.a, longe.a, fora.a];
  for (const id of Object.keys(APOIO)) {
    if (SKILL[id].cls !== cls || !ch.skillLv(id)) continue;
    perto.veio.length = 0, usa(W, id);
    tem[cls] = (tem[cls] ?? 0) + 1;
    ok(`${id} chega no amigo`, perto.veio.some((r) => r.id === id)), ok(`${id} não chega longe nem fora do grupo`, !longe.veio.length && !fora.veio.length);
    ok(`${id} tem texto`, /^Pro grupo: .+\.$/.test(falaApoio(id, 1) ?? ""));
    const v = W.buff(id)?.v; // o que chega é a parte combinada do valor de quem deu
    if (v) for (const [t, k] of Object.entries(APOIO[id].da)) if (t !== "vida" && t !== "veu") ok(`${id}: ${t} na medida`, perto.veio.some((r) => Math.abs((r.da as Record<string, number>)[t] - (v * k) / 100) < 1e-6));
  }
}
for (const cls of CLS) ok(`${cls} ajuda o grupo`, tem[cls] >= 1), [0, 1].forEach((via) => { const { ch } = mundo(cls, via, 20); ok(`${cls}, caminho ${via + 1}, ajuda até o nível 20`, Object.keys(APOIO).some((id) => SKILL[id].cls === cls && ch.skillLv(id))); });
ok("Clérigo e Bardo são os que mais ajudam", Math.min(...["clerigo", "bardo"].map((c) => Object.keys(APOIO).filter((id) => SKILL[id].cls === c).length)) > Math.max(...CLS.filter((c) => c !== "clerigo" && c !== "bardo").map((c) => Object.keys(APOIO).filter((id) => SKILL[id].cls === c).length)));
{ // quem recebe
  const { ch, W } = mundo("guerreiro"), so = ch.stats.hpMax, dano = (n: number) => { W.recebe; let s = 0, golpes = 0; W.rng = new SemSorte(3); for (let i = 0; i < n; i++) { W.place("lobo", 50, 1, 0, 1); const m = W.mobs[W.mobs.length - 1]; m.sim.hp = m.sim.stats.hpMax = 1e9; W.attack(m); for (let k = 0; k < 60; k++) { const antes = m.sim.hp; W.update(0.05); if (m.sim.hp < antes) golpes++; } s += 1e9 - m.sim.hp; W.remove(m); } return s / golpes; /* por golpe: quantos cabem no tempo muda com a arma */ };
  const base = dano(6);
  W.recebe(monta("grito", 30, 999, "Valter")), W.recebe(monta("voto", 20, 999, "Ravena"));
  const forte = dano(6) / base;
  ok(`do mesmo tipo vale só o mais forte (${forte.toFixed(2)})`, forte > 1.24 && forte < 1.36);
  W.recebe(monta("grito", 10, 999, "Outro")), ok("o mais fraco não apaga o mais forte", W.apoios.v("dano") > 0.29);
  W.recebe(monta("pele-urso", 20, 2, "Rurik")), W.update(0.05), ok("mais corpo", Math.abs(ch.stats.hpMax / so - 1.1) < 0.02);
  for (let i = 0; i < 60; i++) W.update(0.05); ok("acabou, volta ao normal", ch.stats.hpMax === so);
  W.recebe(monta("veu", 20, 10, "Baltasar")), ok("véu do amigo segura dano", W.buff("veu")?.pool === Math.round(so * 0.24));
  ch.d.hp = so * 0.4, W.recebe(monta("clamor", 30, 8, "Baltasar")); for (let i = 0; i < 190; i++) W.update(0.05); ok("a vida volta", ch.d.hp > so * 0.68);
}
{ // cura e reviver
  const { ch, W } = mundo("clerigo"), a = amigo(2, true, 500), b = amigo(4, true, 300);
  ch.d.hp = ch.stats.hpMax, (W.aliados = [a.a, b.a]);
  usa(W, "alento"), ok("cura quem está pior", b.q.hp > 300 && a.q.hp === 500);
  (W.amigo = a.a.id), usa(W, "alento"), ok("cura o amigo escolhido", a.q.hp > 500);
  (W.amigo = null), (ch.d.hp = ch.stats.hpMax * 0.1), usa(W, "alento"), ok("você também conta", ch.d.hp > ch.stats.hpMax * 0.2);
  { const um = () => { (ch.d.hp = ch.stats.hpMax * 0.1), (W.amigo = null), (a.q.hp = a.q.max), (b.q.hp = b.q.max); const h = ch.d.hp; usa(W, "alento"); return (ch.d.hp - h) / ch.stats.hpMax; }, dois = () => { (ch.d.hp = ch.stats.hpMax), (a.q.hp = 1), (W.amigo = a.a.id); usa(W, "alento"); return (a.q.hp - 1) / a.q.max; }, x = um(), y = dois(); ok(`no amigo o Clérigo cura o dobro (${x.toFixed(2)} e ${y.toFixed(2)})`, y > x * 1.6); }
  if (ch.skillLv("reviver")) { (b.q.hp = 0), (b.q.caido = true), (W.cds = {}), usa(W, "reviver"), ok("levanta o amigo caído", !b.q.caido && b.q.hp > 0); (b.q.caido = true), (b.q.hp = 0), (W.gcd = 0), (ch.d.mp = ch.stats.mpMax), W.cast("reviver"); for (let i = 0; i < 24; i++) W.update(0.05); ok("a recarga vale", b.q.caido && W.cds.reviver > 60); }
  else ok("Clérigo de nível 50 sabe Reviver", false);
}
{ // com os jogadores de ensaio de verdade: o grupo se reforça sozinho e a luta anda mais
  const luta = (gente: string[]) => {
    const { ch, W } = mundo("guerreiro"), C = new Central(() => {}), f = (hp = 1) => ({ id: "eu", nome: "Eu", cls: "guerreiro" as ClassId, nv: 50, papel: PAPEL_DE.guerreiro, online: true, visto: 0, mapa: "prova", lugar: "", cidade: true, x: 0, z: 0, hp, hpMax: 1, mp: 1, mpMax: 1, equip: {} });
    C.entra(f() as never, { d: ch.d, uid: () => ch.uid() });
    const E = new Ensaio(C, W, "eu", [0, 0]);
    E.chega(50);
    for (const n of gente) { C.pede("eu", { t: "grupo.convida", nome: n }); const id = E.gente.find((b) => b.p.nome === n)!.p.id; C.pede(id, { t: "convite", id: C.visao(id)!.convites[0].id, sim: true }); }
    W.place("lobo", 50, 1, 0, 1); const m = W.mobs[0]; (m.sim.hp = m.sim.stats.hpMax = 1e9), W.attack(m);
    const veio = new Set<string>(), deles = new Map<string, Set<string>>(); let meu = 0;
    for (let i = 0; i < 1200; i++) { ch.d.hp = Math.max(ch.d.hp, ch.stats.hpMax * 0.5), W.update(0.05), E.passa(0.05), C.passa(1e12 + i * 50); for (const e of W.events) { if (e.k === "dmg" && e.who === m.id) meu += e.n; if (e.k === "apoio" && e.em === null) veio.add(e.id); } for (const r of W.apoios.l) veio.add(r.id); for (const b of E.gente) for (const r of b.ap.l) deles.set(b.p.id, (deles.get(b.p.id) ?? new Set()).add(r.id)); W.events.length = 0; }
    return { meu, veio, deles };
  };
  const quatro = ["Baltasar", "Leôncio", "Ravena", "Duda"], lutas = [1, 2, 3, 4, 5, 6].map((k) => { sorte = new Rng(k); const so = luta([]); sorte = new Rng(k); return { so, com: luta(quatro) }; }), { so, com } = lutas[0]; // o dano varia muito de uma luta pra outra: vale a média de seis
  const ganho = lutas.reduce((a, l) => a + l.com.meu, 0) / lutas.reduce((a, l) => a + l.so.meu, 0); if (process.env.VERBOSO) console.log(lutas.map((l) => (l.com.meu / l.so.meu).toFixed(2)).join(" "));
  ok("sozinho ninguém ajuda", so.veio.size === 0), ok(`quatro amigos, quatro ajudas (${[...com.veio].join(", ")})`, ["zelo", "hino-lamina", "aguia"].some((k) => com.veio.has(k)) && com.veio.size >= 4);
  ok(`o seu golpe sai mais forte (${ganho.toFixed(2)})`, ganho > 1.06 && ganho < 1.8), ok("eles também recebem", [...com.deles.values()].filter((q) => q.size > 1).length >= 4);
}
{ // ódio: sozinho nada muda; em grupo o tanque segura, a provocação puxa e quem cai é esquecido
  const { W } = mundo("guerreiro"); W.place("lobo", 50, 1, 0, 1); const m = W.mobs[0]; (m.sim.hp = m.sim.stats.hpMax = 1e9), W.attack(m);
  for (let i = 0; i < 40; i++) W.update(0.05); ok("sozinho, é sempre em você", !m.foco && !m.odio);
  const a = amigo(2), b = amigo(3); let tapa = 0; a.a.leva = () => void tapa++; W.aliados = [a.a, b.a];
  W.odeia(m, a.a.id, 1e8); for (let i = 0; i < 120; i++) W.update(0.05); ok("vai em quem irritou mais, e bate nele", m.foco?.id === a.a.id && tapa > 0);
  W.provoca(m, "", 3); ok("provocar puxa na hora", !m.foco), W.update(0.05), ok("e segura", !m.foco);
  (m.preso = 0), W.odeia(m, b.a.id, 1e9), W.update(0.05), ok("troca quando o outro passa com folga", m.foco?.id === b.a.id);
  (b.q.caido = true), W.update(0.05), ok("larga quem caiu", m.foco?.id !== b.a.id);
}
{ // masmorra de grupo: cresce, encolhe de volta igual, e só lá dentro
  const { W } = mundo("guerreiro"); W.place("dona-cinza", 48, 5, 0, 1); const m = W.mobs[0], hp = m.sim.stats.hpMax, atk = m.sim.stats.atk;
  W.poeGrupo(5), ok("com cinco, aguenta e bate mais", m.sim.stats.hpMax > hp * 2 && m.sim.stats.atk > atk * 2), W.poeGrupo(3), ok("com três, menos", m.sim.stats.hpMax < hp * 2);
  W.poeGrupo(0), ok("sem grupo, igual a antes", Math.abs(m.sim.stats.hpMax - hp) <= 2 && Math.abs(m.sim.stats.atk - atk) < 1e-6 * atk);
}
void PATHS;
console.log(`Reforços de grupo: ${provas} provas${falhas ? `, ${falhas} FALHAS` : ", todas certas"}.`);
if (falhas) process.exit(1);

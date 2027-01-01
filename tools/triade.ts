import { Character } from "../src/sim/character";
import { FLOORS, FS } from "../src/sim/data/caves";
import { ITEM_TPL } from "../src/sim/data/items";
import { SKILL, type Skill } from "../src/sim/data/skills";
import { cabe, fighter } from "../src/sim/prova";
import { Rng } from "../src/sim/rng";
import { PAPEL_DE } from "../src/sim/social/regras";
import { Arena, TileWorld, cheb, type Mob } from "../src/sim/tiles";
import type { ClassId } from "../src/sim/types";

// A TRÍADE (MASMORRAS-GRUPO.md). Grupos de robôs que jogam como gente razoável: o tanque puxa e provoca, quem bate bate no alvo dele, o suporte cura quem está
// pior, e todo mundo sai do vermelho quase sempre. Mede se a masmorra de grupo pede mesmo os três papéis no nível dela, e se nível de sobra dispensa.
const G: Record<string, string> = {}; (globalThis as { localStorage?: unknown }).localStorage ??= { getItem: (k: string) => G[k] ?? null, setItem() {}, removeItem() {} };
const DT = 0.05, V = () => ({ x: 0, y: 0, z: 0, set() { return this; } }) as never;
export interface Robo { W: TileWorld; ch: Character; papel: string; sk: Skill[]; pensa: number; quedas: number }
export interface Conta { passou: boolean; chefe: boolean; quedas: number; seg: number; restoChefe: number; noTanque: number; levou: Record<string, number>; curou: number; levantou: number }
const VIVO = (m: Mob) => m.sim.state !== "dead" && !m.sim.hide;

export function luta(chao: string, lv: number, cls: ClassId[], semente: number, so: "bandos" | "chefe" | "tudo" = "tudo", desvia = 0.8, peca = lv): Conta {
  const f = FLOORS.find((q) => q.id === chao)!, A = new Arena(true, true), rng = new Rng(semente), sorte = new Rng(semente * 7 + 1);
  const map = { blocked: (x: number, z: number) => f.open[(z - f.oz) * FS + (x - f.ox)] !== 1, passa: () => true };
  const l: Robo[] = cls.map((c, i) => {
    const tanque = PAPEL_DE[c] === "tanque", d = fighter(c, lv, false, { via: tanque ? 1 : 0 }), ch = new Character(peca === lv ? d : { ...d, equip: peca ? fighter(c, peca, false).equip : {} }), W = new TileWorld(ch, map as never, rng, i ? [] : f.povo ?? f.zones, f.up as [number, number], V(), V, () => false, A);
    W.eu = "j" + i, W.companheiro = () => true, W.tanque = tanque; if (tanque) W.poePostura("defensiva");
    W.moveTo(f.up[0], f.up[1]);
    return { W, ch, papel: PAPEL_DE[c], sk: Object.keys(ch.d.skills).flatMap((id) => (SKILL[id] && !["passive", "revive", "channel", "monta"].includes(SKILL[id].kind) ? [SKILL[id]] : [])), pensa: i * 0.05, quedas: 0 };
  });
  for (const j of l) j.W.aliados = l.filter((o) => o !== j).map((o) => ({
    id: o.W.eu, w: o.W.me, grupo: () => true, leva() {}, vida: () => ({ hp: o.ch.d.hp, max: o.ch.stats.hpMax, caido: o.W.me.dead }),
    cura: (k: number) => { const a = o.ch.d.hp; o.W.curado(k); const g = o.ch.d.hp - a; conta.curou += g; return Math.round(g); }, recebe: (r: never) => o.W.recebe(r), anjo: (k: number) => void o.W.buffs.push({ id: "anjo", name: "", t: 30, max: 30, v: k * 100 }), levanta: (k: number) => { if (!o.W.me.dead) return; (o.W.me.dead = false), (o.ch.d.hp = Math.round(o.ch.stats.hpMax * k)), (o.quedas = 0), conta.levantou++, o.W.moveTo(o.W.me.x, o.W.me.z); },
  })) as never;
  // o robô bebe a poção que gente de verdade compraria nesse nível
  for (const j of l) { const p = ITEM_TPL[`pocao-prova-vida-${lv}`]; if (p?.heal) p.heal.hp = Math.max(...Object.values(ITEM_TPL).filter((t) => t.id.startsWith("pocao-vida-") && t.level <= lv).map((t) => t.heal?.hp ?? 0)); }
  const chefeDe = (m: Mob) => !!m.sim.tpl.boss;
  l[0].W.poeGrupo(cls.length); for (const j of l) j.W.nGrupo = cls.length;
  const k = (process.env.K ?? "").split("/").map(Number); // K=vida/ataque dos bandos/vida/ataque do chefe: experimenta outra força
  if (k.length === 4 && process.env.K) for (const m of A.mobs) { const c = chefeDe(m), s = m.sim.stats, h = k[c ? 2 : 0], a = k[c ? 3 : 1]; m.sim.stats = { ...s, hpMax: Math.round((s.hpMax / (m.porte?.hp ?? 1)) * h), atk: (s.atk / (m.porte?.atk ?? 1)) * a }; m.sim.hp = m.sim.stats.hpMax; m.porte = { hp: h, atk: a, xp: 1 }; }
  const conta: Conta = { passou: false, chefe: false, quedas: 0, seg: 0, restoChefe: 1, noTanque: 0, levou: {}, curou: 0, levantou: 0 };
  if (so !== "tudo") for (const m of [...A.mobs]) if (chefeDe(m) !== (so === "chefe")) l[0].W.remove(m);
  A.respawns.length = 0;
  const tanque = l.find((j) => j.papel === "tanque") ?? null, puxa = tanque ?? l.find((j) => j.papel === "atacante") ?? l[0];
  let tComTanque = 0, tTotal = 0, descanso = 0;
  const perto = (j: Robo, m: { x: number; z: number }) => cheb(j.W.me.x, j.W.me.z, m.x, m.z);
  const usa = (j: Robo, ids: string[]) => { if (j.W.chan) return true; /* conjurando: espera sair */ for (const id of ids) if (cabe(j.W, id, A.mobs.filter((m) => VIVO(m) && m.angry).length) && j.sk.some((s) => s.id === id) && !(j.W.cds[id] > 0) && j.W.gcd <= 0 && j.ch.d.mp >= (SKILL[id].mp ?? 0)) { j.W.cast(id); if (j.W.cds[id] > 0 || j.W.chan) return true; } return false; };
  const chega = (W: TileWorld, m: Mob, r: number) => { for (let k = r; k > 1; k--) for (let a = -k; a <= k; a++) for (let b = -k; b <= k; b++) if (Math.max(Math.abs(a), Math.abs(b)) === k && W.free(m.x + a, m.z + b) && W.sees(m.x + a, m.z + b, m.x, m.z)) return void W.moveTo(m.x + a, m.z + b); };
  // cada um decide uma vez por aviso se percebeu a tempo (`desvia`): quem não percebeu fica e leva
  const viu = new Map<object, Map<Robo, boolean>>(), percebe = (j: Robo, q: object) => { const m = viu.get(q) ?? viu.set(q, new Map()).get(q)!; if (!m.has(j)) m.set(j, sorte.chance(desvia)); return m.get(j)!; };
  const perigo = (j: Robo, x: number, z: number) => A.marks.some((q) => q.tiles.some(([a, b]) => a === x && b === z) && percebe(j, q));
  const pensa = (j: Robo) => {
    const { W, ch } = j, bravos = A.mobs.filter((m) => VIVO(m) && m.angry), eu = W.me;
    if (eu.dead) return;
    if (ch.d.hp < ch.stats.hpMax * 0.35 && W.potCd <= 0) { const id = `pocao-prova-vida-${lv}`; W.potion(ch.d.inv.find((q) => q.item.tpl === id)?.item.tpl ?? id); }
    if (ch.d.mp < ch.stats.mpMax * 0.2 && W.potCd <= 0) W.potion(`pocao-prova-mana-${lv}`);
    if (perigo(j, eu.x, eu.z)) { for (let r = 1; r < 6; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r && W.free(eu.x + a, eu.z + b) && !perigo(j, eu.x + a, eu.z + b)) return W.walkTo(eu.x + a, eu.z + b); }
    if (!bravos.length) {
      const pior = Math.min(...l.filter((q) => !q.W.me.dead).map((q) => q.ch.d.hp / q.ch.stats.hpMax));
      // caiu alguém: antes de seguir, o suporte chega perto e levanta
      const caido = j.papel === "suporte" && ch.skillLv("reviver") ? l.find((q) => q.W.me.dead) : null;
      if (caido) { if (perto(j, caido.W.me) > 5) W.moveTo(...(W.free(caido.W.me.x + 1, caido.W.me.z) ? [caido.W.me.x + 1, caido.W.me.z] : [caido.W.me.x, caido.W.me.z + 1]) as [number, number]); if (!((W.cds.reviver ?? 0) > 0)) W.cast("reviver"); }
      if (l.some((q) => q.W.me.dead) && l.some((q) => q.papel === "suporte" && !q.W.me.dead && q.ch.skillLv("reviver"))) { descanso = A.time + 6; }
      if (j.papel === "suporte" && pior < 0.95) usa(j, ["alento"]);
      for (const s of j.sk) if (s.kind === "buff" && (s.dur ?? 0) >= 100 && !W.buffs.some((b) => b.id === s.id)) usa(j, [s.id]);
      if (j !== puxa) { if (perto(j, puxa.W.me) > 5) W.walkTo(puxa.W.me.x, puxa.W.me.z, 3); return; }
      if (pior < 0.9 || A.time < descanso) return;
      const m = A.mobs.filter(VIVO).sort((a, b) => +chefeDe(a) - +chefeDe(b) || perto(j, a) - perto(j, b))[0];
      if (!m) return;
      // o caminho até lá não é o que se mede: o grupo aparece na distância de puxar
      if (perto(j, m) > 7 || !W.sees(eu.x, eu.z, m.x, m.z)) for (const q of l) if (!q.W.me.dead) chega(q.W, m, q === j ? 5 : 7);
      W.attack(m), usa(j, ["investida", "avanco"]);
      return;
    }
    descanso = A.time + 2;
    const soltos = bravos.filter((m) => m.dono && l.find((q) => q.W === m.dono)?.papel !== "tanque");
    if (j.papel === "tanque") {
      const alvo = soltos.sort((a, b) => +chefeDe(b) - +chefeDe(a) || perto(j, a) - perto(j, b))[0] ?? (W.target && VIVO(W.target) ? W.target : bravos.sort((a, b) => perto(j, a) - perto(j, b))[0]);
      if (W.target !== alvo || (perto(j, alvo) > 1 && !W.me.path.length)) W.attack(alvo);
      const colados = bravos.filter((m) => perto(j, m) <= 3).length;
      if (alvo.dono !== W && perto(j, alvo) <= 6 && usa(j, ["provocar", "palavra-dura"])) return;
      if (soltos.filter((m) => perto(j, m) <= 6).length >= 2 && usa(j, ["chamado"])) return;
      if (soltos.filter((m) => perto(j, m) <= 3).length >= 1 && usa(j, ["abrir-guarda", "peso-lei"])) return;
      if (ch.d.hp < ch.stats.hpMax * 0.6 && usa(j, ["escudo", "cura"])) return;
      if (alvo.dono !== W && usa(j, ["investida", "avanco"])) return;
      return void usa(j, colados > 1 ? ["giro", "queda-luz", "consagrar", "meia-lua", "ombro", "graca", "brutal", "sagrado", "grito"] : ["brutal", "sagrado", "ombro", "graca", "pancada", "consagrar", "queda-luz", "giro", "grito"]);
    }
    if (j.papel === "suporte") {
      const feridos = l.filter((q) => !q.W.me.dead).sort((a, b) => a.ch.d.hp / a.ch.stats.hpMax - b.ch.d.hp / b.ch.stats.hpMax), p = feridos[0], k = p.ch.d.hp / p.ch.stats.hpMax;
      W.amigo = p === j ? null : p.W.eu;
      if (l.some((q) => q.W.me.dead && perto(j, q.W.me) <= 6) && !((W.cds.reviver ?? 0) > 0)) { W.cast("reviver"); if ((W.cds.reviver ?? 0) > 0) return; }
      if (perto(j, puxa.W.me) > 6 || !W.sees(eu.x, eu.z, puxa.W.me.x, puxa.W.me.z)) W.walkTo(puxa.W.me.x, puxa.W.me.z, 4);
      if (k < 0.8 && usa(j, ["alento"])) return;
      if (tanque && tanque.ch.d.hp < tanque.ch.stats.hpMax * 0.85 && usa(j, ["agua-benta"])) return;
      if (feridos.filter((q) => q.ch.d.hp < q.ch.stats.hpMax * 0.8 && perto(j, q.W.me) <= 1).length && usa(j, ["poco"])) return;
      if (ch.d.cls === "bardo") return void usa(j, ["refrao", "hino-lamina", "marcha", "rufo", "acorde", "nota"]);
      if (ch.d.mp > ch.stats.mpMax * 0.6 && (puxa.W.target && VIVO(puxa.W.target))) { if (W.target !== puxa.W.target) W.target = puxa.W.target; usa(j, ["centelha"]); }
      return;
    }
    // quem bate: no alvo do tanque, e espera ele pegar
    const cura = bravos.find((m) => m.sim.tpl.t?.heal && (!tanque || tanque.W.me.dead || m.dono === tanque.W || A.time - (m as Mob & { viu?: number }).viu! > 3)); // quem cura os outros cai primeiro
    const alvo = cura ?? (tanque && !tanque.W.me.dead && tanque.W.target && VIVO(tanque.W.target) && tanque.W.target.angry ? tanque.W.target : bravos.sort((a, b) => a.sim.hp - b.sim.hp)[0]);
    if (tanque && !tanque.W.me.dead && (alvo.dono !== tanque.W && A.time - (alvo as Mob & { viu?: number }).viu! < 3)) return;
    if (W.target !== alvo || (!W.me.path.length && perto(j, alvo) > (["mago", "cacador"].includes(ch.d.cls) ? 5 : 1))) W.attack(alvo);
    const n = bravos.filter((m) => cheb(m.x, m.z, alvo.x, alvo.z) <= 1).length;
    for (const s of j.sk.filter((s) => (s.power ?? 0) > 0 || (s.kind === "buff" && (s.dur ?? 0) < 100 && s.val)).sort((a, b) => (n > 1 ? +["ring", "blast", "cone", "ground", "arc"].includes(b.kind) - +["ring", "blast", "cone", "ground", "arc"].includes(a.kind) : 0) || (b.power ?? 0) * (b.hits ?? 1) - (a.power ?? 0) * (a.hits ?? 1))) {
      if (["ring", "arc"].includes(s.kind) && perto(j, alvo) > (s.range ?? 1)) continue;
      if (["back", "blink", "leap"].includes(s.kind)) continue;
      if (usa(j, [s.id])) return;
    }
  };
  const FIM = 900;
  for (; conta.seg < FIM; conta.seg += DT) {
    for (const j of l) if ((j.pensa -= DT) <= 0) (j.pensa = 0.25), pensa(j);
    for (const m of A.mobs) if (m.angry) (m as Mob & { viu?: number }).viu ??= A.time;
    const antes = l.map((j) => j.ch.d.hp);
    A.passa(DT);
    l.forEach((j, i) => { const d = antes[i] - j.ch.d.hp; if (d > 0) conta.levou[j.ch.d.cls] = (conta.levou[j.ch.d.cls] ?? 0) + d; if (j.W.me.dead && !j.quedas) j.quedas = 1, conta.quedas++; j.W.events.length = 0; j.ch.takeEvents(); });
    for (const m of A.mobs) if (VIVO(m) && m.angry) (tTotal += DT), m.dono === tanque?.W && (tComTanque += DT);
    if (process.env.PASSO && Math.round(conta.seg / DT) % (20 * +process.env.PASSO) === 0) console.log(`${Math.round(conta.seg)}s`, A.mobs.filter((m) => VIVO(m) && m.angry).map((m) => `${m.sim.tpl.id}#${m.id} ${Math.round(m.sim.hp)}/${m.sim.stats.hpMax} ${m.x - f.ox},${m.z - f.oz}`).join(' '), '|', l.map((j) => `${j.ch.d.cls.slice(0, 3)} ${Math.round((j.ch.d.hp / j.ch.stats.hpMax) * 100)}% m${Math.round((j.ch.d.mp / j.ch.stats.mpMax) * 100)} ${j.W.me.x - f.ox},${j.W.me.z - f.oz} >${j.W.target?.id ?? '-'}`).join(' '), '| vivos', A.mobs.filter(VIVO).length);
    if (l.every((j) => j.W.me.dead)) break;
    if (!A.mobs.some(VIVO)) { conta.passou = true; break; }
  }
  if (process.env.SOBRA && !conta.passou) console.log('  sobrou', A.mobs.filter(VIVO).map((m) => `${m.sim.tpl.id} ${Math.round(m.sim.hp / m.sim.stats.hpMax * 100)}% ${m.angry ? 'bravo' : 'quieto'} em ${m.x - f.ox},${m.z - f.oz}`).join(' | ').slice(0, 400), '· escondido', A.mobs.filter((m) => m.sim.hide).length);
  const b = A.mobs.find(chefeDe);
  conta.restoChefe = b && VIVO(b) ? b.sim.hp / b.sim.stats.hpMax : 0;
  conta.noTanque = tTotal ? tComTanque / tTotal : 0;
  return conta;
}
export const GRUPOS: Record<string, ClassId[]> = {
  "tríade (gue+cle+3)": ["guerreiro", "clerigo", "mago", "ladino", "cacador"],
  "tríade (pal+cle+3)": ["paladino", "clerigo", "mago", "barbaro", "cacador"],
  "tríade (pal+bar+3)": ["paladino", "bardo", "mago", "ladino", "cacador"],
  "três (gue+cle+mag)": ["guerreiro", "clerigo", "mago"],
  "sem tanque": ["clerigo", "mago", "ladino", "cacador", "barbaro"],
  "sem suporte": ["guerreiro", "mago", "ladino", "cacador", "barbaro"],
  "só quem bate": ["mago", "ladino", "cacador", "barbaro", "mago"],
};
export function mede(chao: string, lv: number, so: "bandos" | "chefe" | "tudo", vezes = 4, quais = Object.keys(GRUPOS)) {
  for (const nome of quais) {
    const r = Array.from({ length: vezes }, (_, i) => luta(chao, lv, GRUPOS[nome], 11 + i * 13, so)), m = (f: (c: Conta) => number) => r.reduce((s, c) => s + f(c), 0) / r.length;
    const lev: Record<string, number> = {}; for (const c of r) for (const [k, v] of Object.entries(c.levou)) lev[k] = (lev[k] ?? 0) + v; const t = Object.values(lev).reduce((a, b) => a + b, 0) || 1;
    console.log(`${chao} nv${lv} ${so.padEnd(6)} ${nome.padEnd(20)} passou ${r.filter((c) => c.passou).length}/${vezes} · quedas ${m((c) => c.quedas).toFixed(1)} · ${Math.round(m((c) => c.seg))} s · chefe com ${Math.round(m((c) => c.restoChefe) * 100)}% · no tanque ${Math.round(m((c) => c.noTanque) * 100)}% · curou ${Math.round(m((c) => c.curou))} · reviveu ${m((c) => c.levantou).toFixed(1)} · apanhou ${Object.entries(lev).map(([k, v]) => `${k.slice(0, 3)} ${Math.round((v / t) * 100)}%`).join(" ")}`);
  }
}
if (process.env.MEDE) { const [chao, lv, so, v] = process.env.MEDE.split(","); mede(chao, +lv, so as "tudo", +(v ?? 4)); }
// sem MEDE é a prova (npm run triade): os três papéis passam no nível da masmorra, e quem vem sem um deles não
else {
  const passa = (l: Conta[]) => l.filter((c) => c.passou).length, [parte, de] = (process.env.PARTE ?? "0/1").split("/").map(Number), N = 6;
  // cada linha: grupo, o quê, nível, em quantas das seis tentativas tem que passar (de, até), de quantos avisos em dez cada um desvia, e o nível das peças.
  // Ter as classes não basta: mal equipado ou sem desviar, o mesmo grupo cai. Três tentativas enganavam: passava-se sem quem cure uma vez em quatro
  const casos: [string, string, "chefe" | "bandos", number, number, number, string, number?, number?][] = [
    ["tríade (gue+cle+3)", "aqueduto-2", "chefe", 17, 4, 6, "guerreiro, clérigo e três passam nos chefes"],
    ["tríade (pal+cle+3)", "aqueduto-2", "chefe", 17, 4, 6, "paladino, clérigo e três passam nos chefes"],
    ["tríade (pal+bar+3)", "aqueduto-2", "chefe", 17, 1, 6, "com o bardo curando é mais difícil, mas dá"],
    ["três (gue+cle+mag)", "aqueduto-2", "chefe", 17, 2, 6, "três pessoas, uma de cada papel, conseguem"],
    ["tríade (gue+cle+3)", "aqueduto-1", "bandos", 15, 5, 6, "e limpam os bandos"],
    ["sem tanque", "aqueduto-2", "chefe", 17, 0, 0, "sem tanque não se passa nos chefes"],
    ["sem suporte", "aqueduto-2", "chefe", 17, 0, 0, "sem quem cure também não"],
    ["só quem bate", "aqueduto-2", "chefe", 17, 0, 0, "só quem bate, muito menos"],
    ["tríade (gue+cle+3)", "aqueduto-2", "chefe", 17, 0, 1, "o grupo certo que quase não desvia (3 em 10) cai: guerreiro", 0.3],
    ["tríade (pal+cle+3)", "aqueduto-2", "chefe", 17, 0, 1, "o grupo certo que quase não desvia (3 em 10) cai: paladino", 0.3],
    ["tríade (gue+cle+3)", "aqueduto-2", "chefe", 17, 0, 0, "o grupo certo com peça do nível 8 cai: guerreiro", 0.85, 8],
    ["tríade (pal+cle+3)", "aqueduto-2", "chefe", 17, 0, 0, "o grupo certo com peça do nível 8 cai: paladino", 0.85, 8],
    ["só quem bate", "aqueduto-2", "chefe", 37, 6, 6, "com vinte níveis a mais, qualquer grupo passa na força"],
  ];
  let ruim = 0, feitas = 0;
  for (const [i, [g, chao, so, lv, min, max, nome, desvia = 0.85, peca = lv]] of casos.entries()) {
    if (i % de !== parte) continue;
    const roda = (de: number, ate: number) => Array.from({ length: ate - de }, (_, k) => luta(chao, lv, GRUPOS[g], 11 + (de + k) * 13, so, desvia, peca)), l = roda(0, N);
    // seis lutas é pouco: quem vence três em cada quatro ainda perde a prova uma vez em cada seis. Ficou abaixo, confirma com o triplo de lutas (e quatro quintos do pedido). O mesmo pra quem devia cair e passou uma vez a mais
    const curto = min > 0 && passa(l) < min, sorte = !curto && max > 0 && max < N && passa(l) > max; if (curto || sorte) l.push(...roda(N, N * 3));
    const M = l.length, n = passa(l), tanque = g.startsWith("tríade") && n >= 4 ? l.filter((c) => c.passou).reduce((s, c) => s + c.noTanque, 0) / n : 1; // na média das que passaram: uma luta torta não derruba a prova
    feitas++;
    console.log(`${nome}: ${n} de ${M} · quedas ${(l.reduce((s, c) => s + c.quedas, 0) / M).toFixed(1)} · ${Math.round(l.reduce((s, c) => s + c.seg, 0) / M)} s · no tanque ${Math.round((l.reduce((s, c) => s + c.noTanque, 0) / M) * 100)}%`);
    if (n < (curto ? min * 3 * 0.8 : min) || (!curto && n > (sorte ? max * 3 * 1.2 : max)) || tanque < 0.7) ruim++, console.error(`FALHOU: ${nome}`);
  }
  if (ruim) process.exit(1);
  console.log(`Tríade: ${feitas} provas passaram.`);
}

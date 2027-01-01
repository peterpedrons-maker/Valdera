import { TERRENO } from "../src/sim/data/terreno";
import assert from "node:assert/strict";
import { Chao } from "../servidor/chao";
import { Character } from "../src/sim/character";
import { FLOORS, floorAt } from "../src/sim/data/caves";
import * as T from "../src/sim/data/passagens";
import { NV_MAPA } from "../src/sim/data/passagens";
import { SAIDAS, regiaoDe } from "../src/sim/data/mundo";
import { SPAWN_ZONES } from "../src/sim/data/vale";
import { BAIXADA_ZONES } from "../src/sim/data/baixada";
import { ESTRADA_ZONES } from "../src/sim/data/estrada";
import { MORRO_ZONES } from "../src/sim/data/morro";
import { fighter } from "../src/sim/prova";
import { FIXOS, Jazidas } from "../src/sim/coleta";
import { REGIOES } from "../src/sim/data/oficios";
import { Rng } from "../src/sim/rng";
import { Arena, TileWorld } from "../src/sim/tiles";

// O chão do servidor confere com o jogo? (npm run chao) Nasce bicho onde devia, dá pra ir a pé de um canto ao outro, e ninguém nasce dentro de parede.
const planta = FLOORS.map((f) => Uint8Array.from(f.open)); // antes do servidor fechar o que o arquivo manda
const chao = new Chao(), V = () => ({ x: 0, y: 0, z: 0 }) as never;
const t0 = performance.now(), A = new Arena(true), m = chao.para(() => 0), ch = new Character(fighter("guerreiro", 50, false)), fora = [...SPAWN_ZONES, ...ESTRADA_ZONES, ...MORRO_ZONES, ...BAIXADA_ZONES];
const W = new TileWorld(ch, m, new Rng(3), [...fora, ...FLOORS.flatMap((f) => f.zones)], [1, 466], V(), V, m.morador, A);
let vazias = 0; const ruins: string[] = [];
W.spots.forEach((s) => { const n = A.mobs.filter((q) => Math.hypot(q.x - s.zone.x, q.z - s.zone.z) < 40).length; if (!n) vazias++, ruins.push(s.name); });
console.log(`mundo de pé em ${(performance.now() - t0).toFixed(0)} ms: ${A.mobs.length} monstros, ${W.spots.length} spots, ${vazias} vazios ${ruins.join(", ")}`);
for (const q of A.mobs) assert.ok(!m.blocked(q.x, q.z), `${q.sim.tpl.id} dentro de parede`);
for (const f of FLOORS) assert.ok(A.mobs.some((q) => floorAt(q.x, q.z) === FLOORS.indexOf(f)) || !f.zones.length, `${f.id} sem ninguém`);
assert.equal(vazias, 0);
// cada andar gravado fecha o que a planta fecha E os objetos que só o desenho sabe (barril, cama, tocha). Sem eles, a gravação saiu pela metade: rode `node tools/chao.mjs masmorras`
FLOORS.forEach((f, k) => { if (f.name === TERRENO) return; /* a planta do terreno já fecha tudo: o resto é do dono */ let falta = 0, velho = 0; planta[k].forEach((v, i) => { const b = m.blocked(f.ox + (i % 48), f.oz + Math.floor(i / 48)); if (v === 1 && b) falta++; if (v !== 1 && !b) velho++; }); assert.equal(velho, 0, f.id); assert.ok(falta >= 3, `${f.id}: gravado sem os objetos do desenho (${falta})`); });
{ const c = FLOORS.find((f) => f.id === "castelo-1")!; for (let x = 24; x <= 40; x++) for (let z = 23; z <= 28; z++) assert.ok(!m.blocked(c.ox + x, c.oz + z), `cozinha do Castelo: móvel no caminho em ${x},${z}`); }
// de dentro de cada andar dá pra chegar a pé em todo canto e na escada, com os móveis no lugar. O fogão do Castelo ficou na frente do corredor e ninguém passava da cozinha
FLOORS.forEach((f, k) => {
  const N = 48, livre = (x: number, z: number) => x >= 0 && z >= 0 && x < N && z < N && !m.blocked(f.ox + x, f.oz + z), ux = f.up[0] - f.ox, uz = f.up[1] - f.oz, chaoLivre: [number, number][] = [];
  planta[k].forEach((v, i) => { const x = i % N, z = Math.floor(i / N); if (v === 1 && livre(x, z)) chaoLivre.push([x, z]); });
  const perto = [...chaoLivre].sort((a, b) => Math.hypot(a[0] - ux, a[1] - uz) - Math.hypot(b[0] - ux, b[1] - uz))[0], viu = new Set([perto.join()]), l = [perto];
  while (l.length) { const [x, z] = l.pop()!; for (const [a, b] of [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]] as [number, number][]) if (livre(a, b) && !viu.has(a + "," + b)) viu.add(a + "," + b), l.push([a, b]); }
  const fora = chaoLivre.filter((q) => !viu.has(q.join()));
  assert.ok(fora.length <= 3, `${f.id}: ${fora.length} quadrados sem caminho, perto de ${fora[0]}`);
  if (f.down) assert.ok([0, 1, -1].some((a) => [0, 1, -1].some((b) => viu.has(`${f.down![0] - f.ox + a},${f.down![1] - f.oz + b}`))), `${f.id}: a escada que desce não tem caminho`);
});
const anda = (a: [number, number], b: [number, number], r = 1) => { W.moveTo(...a); const p = W.path(W.me.x, W.me.z, b[0], b[1], r, 60000), f = p[p.length - 1]; return !!f && Math.max(Math.abs(f[0] - b[0]), Math.abs(f[1] - b[1])) <= Math.max(1, r); };
assert.ok(anda([1, 466], [29, 52], 3), "do portão ao Pouso"); assert.ok(chao.gente.length > 150);
let presos = 0; for (const [id, x, z, a] of chao.gente) if (!a) { let ok = false; for (let r = 1; r <= 3 && !ok; r++) for (let i = -r; i <= r && !ok; i++) for (let j = -r; j <= r; j++) if (W.cabe(x + i, z + j)) { ok = true; break; } if (!ok) presos++, console.log("sem chão em volta:", id, x, z); }
assert.equal(presos, 0);
// ---- trava de nível dos mapas: quem não tem o nível para na passagem e lê por quê; quem tem passa; quem já esteve lá, sempre. E a trava nunca fecha o caminho de um mapa pro seguinte
for (const m of Object.keys(NV_MAPA) as T.Mapa[]) { const ini = parseInt(regiaoDe(m).niveis), viz = (Object.keys(SAIDAS) as T.Mapa[]).filter((q) => SAIDAS[q].some(([, , t]) => t === m)); assert.ok(NV_MAPA[m] <= Math.max(1, ini - 3), `${m} abre tarde`), assert.ok(m === "vale" || viz.some((q) => NV_MAPA[q] <= NV_MAPA[m]), `${m}: ninguém chega a pé no nível ${NV_MAPA[m]}`); }
{
  const passa = (nv: number, viu?: string[]) => { const c = new Character(fighter("mago", nv, false)); c.d.viu = viu; const Q = new TileWorld(c, m, new Rng(3), [], [2, -455], V(), V, m.morador, new Arena(true)); Q.moveTo(2, -455); Q.me.dir = [0, -1]; let diz = ""; for (let i = 0; i < 200; i++) { Q.update(0.05); for (const e of Q.events.splice(0)) if (e.k === "warn") diz = e.text; if (T.mapaDe(Q.me.z) !== "vale") return "passou"; if (!Q.me.dir[1] && diz) return diz; } return `parou em ${Q.me.x}, ${Q.me.z}`; };
  assert.equal(passa(8), "Estrada Velha abre no nível 9."); assert.equal(passa(9), "passou"); assert.equal(passa(3, ["estrada"]), "passou");
}
// ---- coleta: toda área promete pontos e tem lugar de sobra pra eles. Em dezembro de 2026 a gravação apagou todo lugar de peixe, e ninguém pescava em mapa nenhum
const magras = REGIOES.flatMap((r, i) => { const n = (chao.coleta[i] ?? []).length; return n < r.n ? [`${r.mapa ?? r.andar} ${r.of} ${r.tier} (${r.x}, ${r.z}): ${n} de ${r.n}`] : []; });
assert.deepEqual(magras, [], "área de coleta sem lugar");
REGIOES.forEach((r, i) => { if (r.of !== "pesca" || !r.mapa) return; const l = chao.coleta[i], da = l.filter(([x, z]) => { for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (!m.blocked(x + a, z + b)) return true; return false; }); assert.ok(da.length >= l.length * 0.9, `${r.mapa} (${r.x}, ${r.z}): só ${da.length} de ${l.length} cardumes ao alcance da vara`); });
// e eles andam: duas horas de mundo. Nenhum ponto some da conta, toda área fica com os dela, a fartura troca de área, e o que está à vista de alguém não se mexe
{
  const rng = new Rng(9), J = new Jazidas(rng, () => {}), cheb = (a: number, b: number, c: number, d: number) => Math.max(Math.abs(a - c), Math.abs(b - d)); let olho: [number, number] = [0, 112];
  REGIOES.forEach((r, i) => J.abre(r, () => { for (let k = 0; k < 40; k++) { const q = rng.pick(chao.coleta[i]); if (J.pontos.every((p) => cheb(p.x, p.z, ...q) >= 3)) return q; } return null; }));
  const total = REGIOES.reduce((s, r) => s + r.n, 0), conta = (i: number) => J.pontos.filter((p) => p.reg === i).length, vale = REGIOES.flatMap((r, i) => (r.mapa === "vale" && r.of === "pesca" && r.tier === "cru" ? [i] : [])), cheias = new Set<number>(); let menos = 1e9;
  for (let t = 0; t < 7200; t++) {
    const perto = t >= 3600 && t < 4200 ? J.pontos.filter((p) => cheb(p.x, p.z, ...olho) < 30).map((p) => p.id) : null;
    J.visto = (x, z) => t >= 3600 && t < 4200 && cheb(x, z, ...olho) < 30; J.update(1);
    if (perto) for (const id of perto) assert.ok(J.pontos.some((p) => p.id === id), "ponto sumiu na cara de quem estava perto");
    if (t > 900 && t % 60 === 0) { menos = Math.min(menos, J.pontos.length); for (const i of vale) if (conta(i) > REGIOES[i].n) cheias.add(i); REGIOES.forEach((r, i) => assert.ok(conta(i) >= Math.ceil(r.n * FIXOS) - 3, `${r.mapa ?? r.andar} ${r.of} (${r.x}, ${r.z}) ficou com ${conta(i)} de ${r.n}`)); }
  }
  assert.ok(J.pontos.length <= total && menos >= total * 0.93, `pontos de pé: ${menos} a ${J.pontos.length} de ${total}`); assert.ok(cheias.size >= 4, `em duas horas só ${cheias.size} áreas de pesca do Vale ficaram fartas`);
  console.log(`Coleta: ${total} pontos em ${REGIOES.length} áreas, nunca menos de ${menos} de pé; no Vale, ${cheias.size} das ${vale.length} áreas de pesca tiveram a sua vez de farta`);
}
void T; const t1 = performance.now(); for (let i = 0; i < 100; i++) A.passa(0.05); console.log(`Chão conferido. Um passo com o mundo inteiro: ${((performance.now() - t1) / 100).toFixed(2)} ms`);

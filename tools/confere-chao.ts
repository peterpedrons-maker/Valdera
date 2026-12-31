import assert from "node:assert/strict";
import { Chao } from "../servidor/chao";
import { Character } from "../src/sim/character";
import { FLOORS, floorAt } from "../src/sim/data/caves";
import * as T from "../src/sim/data/passagens";
import { SPAWN_ZONES } from "../src/sim/data/vale";
import { BAIXADA_ZONES } from "../src/sim/data/baixada";
import { ESTRADA_ZONES } from "../src/sim/data/estrada";
import { MORRO_ZONES } from "../src/sim/data/morro";
import { fighter } from "../src/sim/prova";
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
FLOORS.forEach((f, k) => { let falta = 0, velho = 0; planta[k].forEach((v, i) => { const b = m.blocked(f.ox + (i % 48), f.oz + Math.floor(i / 48)); if (v === 1 && b) falta++; if (v !== 1 && !b) velho++; }); assert.equal(velho, 0, f.id); assert.ok(falta >= 3, `${f.id}: gravado sem os objetos do desenho (${falta})`); });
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
void T; const t1 = performance.now(); for (let i = 0; i < 100; i++) A.passa(0.05); console.log(`Chão conferido. Um passo com o mundo inteiro: ${((performance.now() - t1) / 100).toFixed(2)} ms`);

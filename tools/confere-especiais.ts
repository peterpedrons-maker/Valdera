import assert from "node:assert/strict";
import { Character } from "../src/sim/character";
import { FLOORS, FS, PORTALS } from "../src/sim/data/caves";
import { ESPECIAIS } from "../src/sim/data/especiais";
import { MONSTERS } from "../src/sim/data/monsters";
import { fighter } from "../src/sim/prova";
import { Rng } from "../src/sim/rng";
import { portaoDe } from "../src/sim/salas";
import { Arena, TileWorld, cheb, type Mob } from "../src/sim/tiles";

// COMO SE ARRUMA O BANDO (MASMORRAS-GRUPO.md): bando junto, um de cada vez, no caminho do grupo, com lugar pro tanque chegar. E o portão fecha de verdade.
const BANDO = 3, ENTRE = 8, FOLEGO = 6;
let n = 0; const V = () => ({ x: 0, y: 0, z: 0, set() { return this; } }) as never;
for (const e of ESPECIAIS) {
  const fs = FLOORS.filter((f) => f.name === e.nome); assert.ok(fs.length, `${e.nome} sem andar`);
  assert.ok(fs.every((f) => !f.zones.length && f.povo?.length), `${e.nome}: ninguém pode nascer no mundo comum`);
  let fim = 0;
  for (const [i, f] of fs.entries()) {
    const aberto = (x: number, z: number, fecha: Set<string>) => f.open[(z - f.oz) * FS + (x - f.ox)] === 1 && !fecha.has(`${x},${z}`);
    const alcanca = (de: [number, number], fecha: Set<string>) => { const v = new Map<string, number>([[de.join(), 0]]), q = [de]; for (let k = 0; k < q.length; k++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = q[k][0] + a, z = q[k][1] + b, c = `${x},${z}`; if (!v.has(c) && aberto(x, z, fecha)) v.set(c, v.get(q[k].join())! + 1), q.push([x, z]); } return v; };
    const boca: [number, number] = i ? PORTALS.find((p) => p.dir === "down" && FLOORS[p.floor] === f)!.to : [f.up[0], f.up[1] - 1];
    assert.ok(aberto(...boca, new Set()), `${f.id}: chega-se dentro da parede`);
    const A = new Arena(true, true), W = new TileWorld(new Character(fighter("guerreiro", 15)), { blocked: (x: number, z: number) => !aberto(x, z, new Set()), passa: () => true } as never, new Rng(3), f.povo!, boca, V(), V, () => false, A);
    const bandos = new Map<number, Mob[]>(); for (const m of A.mobs) bandos.set(m.zone, [...(bandos.get(m.zone) ?? []), m]);
    assert.equal(bandos.size, f.povo!.length, `${f.id}: bando sem lugar pra nascer`);
    const l = [...bandos.values()], nome = (b: Mob[]) => `${f.id}, ${b.map((m) => m.sim.tpl.id).join("+")}`;
    for (const b of l) {
      const z = f.povo![b[0].zone]; assert.equal(b.length, (z.mix ?? []).reduce((s, [, q]) => s + q, 0), `${nome(b)}: nasceu faltando gente`);
      for (const m of b) assert.ok(cheb(m.x, m.z, z.x, z.z) <= BANDO, `${nome(b)}: espalhado`);
      assert.ok(cheb(z.x, z.z, ...boca) >= FOLEGO, `${nome(b)}: em cima da chegada`);
      // mexeu em um, vêm todos
      if (b.length > 1) { W.moveTo(b[0].x, b[0].z), W.anger(b[0]); assert.ok(b.every((m) => m.angry), `${nome(b)}: veio pela metade`); assert.ok(l.every((o) => o === b || o.every((m) => !m.angry)), `${nome(b)}: chamou o vizinho`); for (const m of b) m.angry = false; }
      n++;
    }
    // cinco minutos parados: ninguém se espalha
    W.moveTo(...boca); A.sai(W); { const L2 = new TileWorld(new Character(fighter("mago", 15)), W.map, new Rng(9), [], boca, V(), V, () => false, A); for (let t = 0; t < 6000; t++) { L2.ch.d.hp = L2.ch.stats.hpMax; for (const m of A.mobs) (m.dono = L2), ((L2 as unknown as { vezDele(m: Mob, dt: number): void }).vezDele(m, 0.05)); } A.sai(L2); }
    for (const b of l) for (const m of b) assert.ok(cheb(m.x, m.z, ...m.home) <= 2, `${nome(b)}: saiu do lugar parado`);
    for (const a of l) for (const b of l) if (a[0].zone < b[0].zone) { const d = Math.min(...a.flatMap((p) => b.map((q) => cheb(p.x, p.z, q.x, q.z)))), ve = a.some((p) => b.some((q) => W.sees(p.x, p.z, q.x, q.z))); assert.ok(d >= ENTRE || (!ve && d >= 5), `${nome(a)} e ${nome(b)}: a ${d} quadrados um do outro`); n++; }
    // sala por sala, na ordem: com o portão fechado não se passa; aberto, a próxima fica ao alcance
    const salas = f.salas ?? [], fecha = new Set(salas.flatMap((s) => portaoDe(f, s).map((q) => q.join())));
    for (const [k, s] of salas.entries()) {
      const vai = alcanca(boca, fecha), [a, b, c, d] = s.area, meus = l.filter((q) => { const X = q[0].home[0] - f.ox, Z = q[0].home[1] - f.oz; return X >= a && X <= c && Z >= b && Z <= d; });
      assert.ok(meus.length, `${f.id}/${s.id}: sala sem ninguém abre sozinha`);
      for (const q of meus) assert.ok(vai.has(`${q[0].x},${q[0].z}`), `${f.id}/${s.id}: não se chega em ${nome(q)}`);
      for (const s2 of salas.slice(k + 1)) for (const q of l) { const X = q[0].home[0] - f.ox, Z = q[0].home[1] - f.oz; if (X >= s2.area[0] && X <= s2.area[2] && Z >= s2.area[1] && Z <= s2.area[3]) assert.ok(!vai.has(`${q[0].x},${q[0].z}`), `${f.id}/${s.id}: o portão não segura, dá pra chegar em ${s2.id}`); }
      if (s.fim) fim++, assert.ok(vai.has(`${f.ox + s.fim[0]},${f.oz + s.fim[1]}`), `${f.id}: portal de volta fora do alcance`);
      const chefe = meus.find((q) => q[0].sim.tpl.boss); if (chefe) { const area = [...vai.keys()].filter((q) => { const [x, z] = q.split(",").map(Number); return x - f.ox >= a && x - f.ox <= c && z - f.oz >= b && z - f.oz <= d; }).length; assert.ok(area >= 150, `${s.nome}: apertada pro chefe (${area} quadrados)`); }
      for (const q of portaoDe(f, s)) assert.equal(f.open[(q[1] - f.oz) * FS + q[0] - f.ox], 1, `${f.id}/${s.id}: portão na parede`), fecha.delete(q.join());
      n++;
    }
    if (f.down) assert.ok(alcanca(boca, fecha).has(f.down.join()), `${f.id}: escada fora do alcance`);
    for (const m of A.mobs) assert.ok(m.sim.level >= e.nv && m.sim.level <= e.nv + 4, `${m.sim.tpl.id} no nível ${m.sim.level}`);
  }
  assert.equal(fim, 1, `${e.nome}: tem que ter um fim`); assert.ok(fs.some((f) => f.povo!.some((z) => MONSTERS[z.monster].boss)));
}
console.log(`Masmorras de grupo: ${ESPECIAIS.length}, ${n} bandos, vãos e portões conferidos.`);

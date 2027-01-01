import { caca, CLS } from "./bandos";
import { DONS } from "../src/sim/data/talentos";
import { PATHS } from "../src/sim/data/skills";
import { armasDe, PROVA } from "../src/sim/prova";

// Quanto vale ter os dois caminhos em vez de um só (regra de 01/01/2027), com a arma e os pontos no primeiro: com ÷ sem, contra um forte sozinho e contra cinco
const [k, n] = (process.env.PARTE ?? "0/1").split("/").map(Number), media = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length, S = [3, 8, 21], todos: [number, number][] = [];
for (const cls of CLS.filter((_, i) => i % n === k)) for (const lv of [10, 20, 30, 48]) {
  const arma = Math.max(0, armasDe(cls).indexOf(DONS.find((d) => d.via === PATHS[cls]![0].id)!.armas![0]));
  const mede = (dois: boolean) => { PROVA.dois = dois; const u = S.map((s) => caca(cls, lv, 1, 0, s, "lobo", true, false, lv, arma)), b = S.map((s) => caca(cls, lv, 5, 0, s, "lobo", false, false, lv, arma)); return [media(u.map((q) => q.seg)), media(b.map((q) => q.seg)), media(b.map((q) => q.vida ?? 0))]; };
  const a = mede(false), d = mede(true), pc = (x: number, y: number) => ((y / x - 1) * 100).toFixed(0).padStart(4) + "%"; todos.push([a[0] / d[0], a[1] / d[1]]);
  console.log(`${cls.padEnd(9)} ${lv}: ${pc(d[0], a[0])} sozinho, ${pc(d[1], a[1])} bando (segundos ${d[0].toFixed(1)} e ${d[1].toFixed(1)})`);
}
process.exit(0);

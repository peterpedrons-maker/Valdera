import { caca, CLS } from "./bandos";
import { DONS } from "../src/sim/data/talentos";
import { PATHS } from "../src/sim/data/skills";
import { armasDe, PROVA } from "../src/sim/prova";

// Quanto as passivas e as habilidades da leva 3 somam em cada caminho, com a arma dele (npm run dons): com ÷ sem, contra um forte sozinho e contra um bando de cinco
const [k, n] = (process.env.PARTE ?? "0/1").split("/").map(Number), LV = (process.env.LV ?? "30,48").split(",").map(Number), media = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length, S = [3, 8, 21];
for (const cls of CLS.filter((_, i) => i % n === k)) for (const [via, p] of PATHS[cls]!.entries()) for (const lv of LV) {
  const arma = Math.max(0, armasDe(cls).indexOf(DONS.find((d) => d.via === p.id)!.armas![0]));
  const mede = (dons: boolean, leva3: boolean) => { PROVA.dons = dons; PROVA.leva3 = leva3; const u = S.map((s) => caca(cls, lv, 1, via, s, "lobo", true, false, lv, arma)), b = S.map((s) => caca(cls, lv, 5, via, s, "lobo", false, false, lv, arma)); return [1 / media(u.map((q) => q.seg)), 1 / media(b.map((q) => q.seg)), media(b.map((q) => q.vidas))]; };
  const a = mede(false, false), d = mede(true, false), t = mede(true, true), pc = (x: number, y: number) => ((x / y - 1) * 100).toFixed(0).padStart(3) + "%";
  console.log(`${cls.padEnd(9)} ${p.id.padEnd(10)} ${lv}: passivas ${pc(d[0], a[0])} sozinho ${pc(d[1], a[1])} bando · tudo ${pc(t[0], a[0])} sozinho ${pc(t[1], a[1])} bando · vida gasta ${a[2].toFixed(2)} → ${t[2].toFixed(2)}`);
}
process.exit(0);

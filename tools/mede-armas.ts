import { caca, CLS } from "./bandos";
import { armasDe } from "../src/sim/prova";

// Cada arma contra as outras da mesma classe (npm run armas): um inimigo que só apanha, e um bando de cinco de verdade. A diferença entre a melhor e a pior não pode mandar na escolha
const [k, n] = (process.env.PARTE ?? "0/1").split("/").map(Number), LV = (process.env.LV ?? "12,30,48").split(",").map(Number);
const media = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
for (const cls of CLS.filter((_, i) => i % n === k)) for (const lv of LV) {
  const A = armasDe(cls), R = A.map((_, a) => ({ um: media([0, 1].flatMap((v) => [3, 8].map((s) => 1 / caca(cls, lv, 1, v, s, "lobo", true, false, lv, a).seg))), bando: media([0, 1].flatMap((v) => [3, 8].map((s) => 1 / caca(cls, lv, 5, v, s, "lobo", false, false, lv, a).seg))), vida: media([3, 8].map((s) => caca(cls, lv, 5, 0, s, "lobo", false, false, lv, a).vidas)) }));
  const mu = media(R.map((r) => r.um)), mb = media(R.map((r) => r.bando));
  console.log(`${cls.padEnd(9)} ${lv}: ` + A.map((a, i) => `${a} ${(R[i].um / mu * 100).toFixed(0)}/${(R[i].bando / mb * 100).toFixed(0)} (vidas ${R[i].vida.toFixed(2)})`).join(" · "));
}
process.exit(0);

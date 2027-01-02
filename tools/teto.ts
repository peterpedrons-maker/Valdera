// ATÉ ONDE O PERSONAGEM CHEGA (npm run teto): os números das três vidas de equipamento (src/sim/vestido.ts), por classe e nível. C=guerreiro:1 LV=50 escolhe
import { PATHS } from "../src/sim/data/skills";
import type { ClassId } from "../src/sim/types";
import { VIDAS, vestido } from "../src/sim/vestido";

{
  const um = (n: number) => (n >= 1e6 ? (n / 1e6).toFixed(2) + "M" : n >= 1e4 ? Math.round(n / 1e3) + "k" : String(Math.round(n)));
  for (const q of (process.env.C ?? "guerreiro:0,guerreiro:1,paladino:1,ladino:1,cacador:0,mago:0").split(",")) { const [cls, v] = q.split(":"); console.log("\n" + cls, PATHS[cls as "mago"]![+v].name); for (const L of (process.env.LV ?? "10,20,30,40,50").split(",").map(Number)) console.log(`  nv${L} `, VIDAS.map((vida) => { const ch = vestido(cls as ClassId, L, +v, vida), s = ch.stats, a = Math.max(s.atk, s.matk); return `${vida}: vida ${um(s.hpMax)} atq ${um(a)} def ${um(s.def)} (${Math.round(s.def / s.corte!)}) crít ${Math.round(s.critRate)}/${Math.round(s.critDmg)} pen ${Math.round(s.pen)} vel ${Math.round(s.atkSpd)}${ch.inactive.length ? " INATIVO " + ch.inactive.join() : ""}`; }).join("  |  ")); }
}

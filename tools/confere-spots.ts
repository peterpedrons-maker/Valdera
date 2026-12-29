// Todo bicho mora num spot (REGRAS.md, "Spots"). Barra: bicho sorteado pelo mapa, spot colado em outro, espécie demais no mesmo lugar,
// bicho de subsolo no campo aberto e começo de jogo sem inimigo por perto.
import { SPAWN_ZONES } from "../src/sim/data/vale";
import { ESTRADA_ZONES } from "../src/sim/data/estrada";
import { MORRO_ZONES } from "../src/sim/data/morro";
import { BAIXADA_ZONES } from "../src/sim/data/baixada";
import { BREU_ZONES } from "../src/sim/data/breu";
import { BREJO_ZONES } from "../src/sim/data/brejo";
import { ALTAMONTE_ZONES } from "../src/sim/data/altamonte";
import { GARGANTA_ZONES } from "../src/sim/data/garganta";
import { PASSO_ZONES } from "../src/sim/data/passo";
import { SALINAS_ZONES } from "../src/sim/data/salinas";
import { FLORESTA_ZONES } from "../src/sim/data/floresta";
import { FERROVALE_ZONES } from "../src/sim/data/ferrovale";
import { MONSTERS } from "../src/sim/data/monsters";
import { desgarrados, type SpawnZone } from "../src/sim/data/spots";

const MAPAS: Record<string, SpawnZone[]> = { vale: SPAWN_ZONES, estrada: ESTRADA_ZONES, morro: MORRO_ZONES, baixada: BAIXADA_ZONES, breu: BREU_ZONES, brejo: BREJO_ZONES, altamonte: ALTAMONTE_ZONES, ferrovale: FERROVALE_ZONES, floresta: FLORESTA_ZONES, salinas: SALINAS_ZONES, passo: PASSO_ZONES, garganta: GARGANTA_ZONES };
const SUBSOLO = new Set(["ratazana", "rato", "morcego"]); // no campo aberto não: porão, gruta, celeiro
const quem = (z: SpawnZone) => (z.mix ? z.mix.map(([id]) => id) : [z.monster]), erros: string[] = [];
let n = 0;
for (const [mapa, l] of Object.entries(MAPAS)) {
  const s = l.filter((z) => z.spot);
  n += s.length;
  for (const z of l) if (!z.spot && !quem(z).every((id) => MONSTERS[id].rare || MONSTERS[id].boss)) erros.push(`${mapa}: ${z.monster} em (${z.x}, ${z.z}) fora de spot`);
  for (const z of s) {
    const q = [...new Set(quem(z))];
    const QUADRILHA = ["bandido", "besteiro-bandido", "barrileiro", "batedor-bandido"];
    if (q.length > 2 && !q.every((id) => QUADRILHA.includes(id))) erros.push(`${mapa}: ${z.spot!.name} mistura ${q.length} espécies`);
    for (const id of q) if (SUBSOLO.has(id)) erros.push(`${mapa}: ${MONSTERS[id].name} a céu aberto em ${z.spot!.name}`);
    for (const o of s) {
      if (o === z || s.indexOf(o) < s.indexOf(z)) continue;
      const vao = Math.hypot(o.x - z.x, o.z - z.z) - o.radius - z.radius;
      if (vao < 14 && quem(o).some((id) => !q.includes(id))) erros.push(`${mapa}: ${z.spot!.name} e ${o.spot!.name} a ${vao.toFixed(0)} passos um do outro (mínimo 14)`);
    }
    for (const [x, y] of desgarrados(z)) for (const o of s) if (o !== z && Math.hypot(o.x - x, o.z - y) < o.radius + 3 && !quem(o).includes(q[0])) erros.push(`${mapa}: desgarrado de ${z.spot!.name} cai dentro de ${o.spot!.name}`);
  }
}
const perto = Math.min(...SPAWN_ZONES.filter((z) => z.spot && z.levels[0] === 1).map((z) => Math.hypot(z.x, z.z - 441) - z.radius));
if (perto > 40) erros.push(`vale: o primeiro spot fica a ${perto.toFixed(0)} passos do portão (máximo 40)`);
console.log(erros.length ? `Spots fora da regra (REGRAS.md, "Spots"):\n  - ${erros.join("\n  - ")}` : `Spots: ${n} em ${Object.keys(MAPAS).length} mapas, nenhum bicho solto nem spot misturado.`);
if (erros.length) process.exit(1);

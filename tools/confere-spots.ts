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
import { ISOLADOS } from "../src/sim/data/isolados";
import { VOLTA } from "../src/sim/data/lugares";
import { SAIDAS } from "../src/sim/data/mundo";
import { PORTALS } from "../src/sim/data/caves";
import { emPaz } from "../src/sim/regra-mapa";
import { Chao } from "../servidor/chao";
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
// territórios de ferozes (isolados.ts): cada um sozinho, com chão livre em volta e caminho a pé desde a chegada, longe de tudo que já existe
const chao = new Chao(), pisa = chao.para(() => 0), nomes = new Set(Object.values(MAPAS).flat().map((z) => z.spot?.name)), ids = new Set(Object.values(MAPAS).flat().map((z) => z.spot?.id)); let fz = 0;
for (const [m, l] of Object.entries(ISOLADOS)) {
  const { half, cz } = (chao as never as { mapas: Map<string, { half: number; cz: number }> }).mapas.get(m)!, W = half * 2 + 1, foi = new Uint8Array(W * W), id = (x: number, z: number) => (z - cz + half) * W + x + half, d = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const q: [number, number][] = [VOLTA[m as "vale"]]; foi[id(...q[0])] = 1;
  for (let h = 0; h < q.length; h++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = q[h][0] + a, z = q[h][1] + b; if (Math.abs(x) > half || Math.abs(z - cz) > half || foi[id(x, z)] || pisa.blocked(x, z)) continue; foi[id(x, z)] = 1, q.push([x, z]); }
  const zs = MAPAS[m], saidas = SAIDAS[m as "vale"].map(([x, z]) => [x, z + cz]);
  if (l.length < 5) erros.push(`${m}: só ${l.length} territórios de ferozes (mínimo 5)`);
  for (const t of l) { fz++; const n = t.spot!.name, e = (o: string) => erros.push(`${m}: ${n} ${o}`), p = t.ferozes!;
    if (nomes.has(n) || ids.has(t.spot!.id)) e("repete nome de outro lugar"); nomes.add(n), ids.add(t.spot!.id);
    if (p.length !== 6) e(`tem ${p.length} cantos`); if (MONSTERS[t.monster].boss || MONSTERS[t.monster].rare || SUBSOLO.has(t.monster)) e("tem bicho que não serve");
    p.forEach((a, i) => { for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (!foi[id(a[0] + x, a[1] + z)]) return void e(`: não se chega em (${a})`);
      if (emPaz(...a)) e(`: (${a}) é lugar de paz`);
      for (let k = i + 1; k < p.length; k++) if (d(a, p[k]) < 12.9) e(`: dois cantos a ${d(a, p[k]).toFixed(0)} passos`);
      for (const z of zs) if (Math.hypot(z.x - a[0], z.z - a[1]) < z.radius + 12) e(`: (${a}) em cima de ${z.spot?.name ?? z.monster}`);
      for (const [, x, z] of chao.gente) if (d(a, [x, z]) < 25) e(`: (${a}) perto de gente`); for (const s of saidas) if (d(a, s) < 30) e(`: (${a}) na passagem`); for (const s of PORTALS) if (d(a, [s.x, s.z]) < 20) e(`: (${a}) na boca de uma gruta`); }); }
}
console.log(erros.length ? `Spots fora da regra (REGRAS.md, "Spots"):\n  - ${erros.join("\n  - ")}` : `Spots: ${n} em ${Object.keys(MAPAS).length} mapas, nenhum bicho solto nem spot misturado. ${fz} territórios de ferozes, todos no lugar.`);
if (erros.length) process.exit(1);

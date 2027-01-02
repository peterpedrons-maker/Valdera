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
import { CASAS } from "../src/sim/data/casas";
import { VIAGEM } from "../src/sim/data/pedras";
import { FERREIROS, MERCADO } from "../src/sim/data/mercado";
import { mapaDe } from "../src/sim/data/passagens";
import { PEOPLE, QUESTS, eAlvo } from "../src/sim/data/people";
import { areasDaMissao, lugarDaMissao } from "../src/sim/data/objetivo";
import { ZONAS } from "../src/sim/data/lugares";
import { meio, verDe } from "../src/sim/data/versoes";
import { POLEIROS } from "../src/sim/data/voo";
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
// ferozes (isolados.ts): um por lugar, com chão livre em volta, caminho a pé desde a chegada, longe de tudo que já existe e um do outro (ele larga a 26 passos de casa)
const chao = new Chao(), pisa = chao.para(() => 0), pisa0 = pisa, ids = new Set(Object.values(MAPAS).flat().map((z) => z.spot?.id)); let fz = 0;
// mercado das outras cidades (mercado.ts): joias, runas, leilão e ferreiro em cada uma; todo mundo com chão livre na frente, a pé do grifo, longe de porta, e sem ninguém colado
for (const p of POLEIROS.filter((q) => !q.capital)) {
  const l = MERCADO.filter((m) => mapaDe(m.z) === p.mapa), F = new Set([p.desce + ""]), q: [number, number][] = [p.desce]; if (l.map((m) => m.ramo).filter((r) => r !== "armazem").sort().join() !== "joias,leilao,runas") erros.push(`${p.mapa}: mercado incompleto`);
  for (let h = 0; h < q.length && q.length < 40000; h++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n: [number, number] = [q[h][0] + a, q[h][1] + b]; if (!F.has(n + "") && !pisa0.blocked(...n)) F.add(n + ""), q.push(n); }
  for (const m of l) { if (!F.has([m.x, m.z + 1] + "") || !F.has([m.x, m.z + 2] + "")) erros.push(`${p.mapa}: não se chega em ${m.name}`); const c = CASAS.find((c) => Math.hypot(c.porta - m.x, c.z + c.D / 2 - m.z) < 3); if (c) erros.push(`${p.mapa}: ${m.name} na porta de ${c.nome}`); for (const g of chao.gente) if (g[0] !== m.id && Math.hypot(g[1] - m.x, g[2] - m.z) < 4) erros.push(`${m.name} colado em ${g[0]}`); }
  if (!Object.entries(PEOPLE).some(([id, g]) => g.service === "refino" && g.oficina === "forja" && id in FERREIROS && chao.gente.some((o) => o[0] === id && mapaDe(o[2]) === p.mapa))) erros.push(`${p.mapa}: sem armeiro`);
}
// PEDRAS DE VIAGEM: de 7 a 9 por mapa, com as duas de retorno; nome próprio, a pé da cidade, chão livre onde se chega, longe uma da outra, e nenhum inimigo alcança quem acabou de chegar
for (const m of Object.keys(MAPAS)) {
  const l = VIAGEM.filter((p) => p.mapa === m), e = (t: string) => erros.push(`${m}: pedra de viagem ${t}`), F = new Set<string>(), q: [number, number][] = [VOLTA[m as "vale"]]; F.add(q[0] + ""); if (l.length < 7 || l.length > 9) e(`são ${l.length}`); if (new Set(l.map((p) => p.nome)).size !== l.length) e("com nome repetido");
  for (let h = 0; h < q.length; h++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n: [number, number] = [q[h][0] + a, q[h][1] + b]; if (mapaDe(n[1]) !== m || Math.abs(n[0]) > 480 || F.has(n + "") || pisa0.blocked(...n)) continue; F.add(n + ""), q.push(n); }
  for (const p of l) { if (!F.has(p.volta + "")) e(`${p.nome}: não se chega a pé`); const o = l.find((k) => k !== p && Math.hypot(k.x - p.x, k.z - p.z) < 55); if (o) e(`${p.nome} perto demais de ${o.nome}`); if (p.id.startsWith("viagem-")) { const z = MAPAS[m].find((k) => Math.hypot(k.x - p.volta[0], k.z - p.volta[1]) < k.radius + 8); if (z) e(`${p.nome}: inimigo em cima (${z.monster})`); for (const g of chao.gente) if (Math.hypot(g[1] - p.x, g[2] - p.z) < 3) e(`${p.nome} em cima de ${g[0]}`); } }
}
// quem volta pela pedra ou pelo Retorno cai em quadrado livre, fora da pedra, longe de morador e com espaço em volta pra mais gente (dono, 02/01/2027: "alguns estão ficando sobrepostos")
for (const p of VIAGEM) {
  const [x, z] = p.volta, e = (t: string) => erros.push(`chegada em ${p.nome}: ${t}`), perto = (a: number, b: number) => Math.max(Math.abs(a - x), Math.abs(b - z)); let livres = 0;
  if (pisa0.blocked(x, z)) e("quadrado ocupado"); if (perto(p.x, p.z) < 2) e("colada na pedra"); for (const g of [...chao.gente.map((g) => [g[0], g[1], g[2]] as const), ...MERCADO.map((m) => [m.id, m.x, m.z] as const)]) if (perto(g[1], g[2]) < 2) e(`em cima de ${g[0]}`);
  for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (!pisa0.blocked(x + a, z + b)) livres++; if (livres < 20) e(`só ${livres} quadrados livres em volta`);
}
// toda cidade tem armazém (dono, 01/01/2027)
for (const m of Object.keys(MAPAS)) if (!Object.entries(PEOPLE).some(([id, g]) => g.service === "armazem" && (chao.gente.some((o) => o[0] === id && mapaDe(o[2]) === m) || MERCADO.some((q) => q.id === id && mapaDe(q.z) === m)))) erros.push(`${m}: cidade sem armazém`);
for (const [m, l] of Object.entries(ISOLADOS)) {
  const { half, cz } = (chao as never as { mapas: Map<string, { half: number; cz: number }> }).mapas.get(m)!, W = half * 2 + 1, foi = new Uint8Array(W * W), id = (x: number, z: number) => (z - cz + half) * W + x + half, d = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const q: [number, number][] = [VOLTA[m as "vale"]]; foi[id(...q[0])] = 1;
  for (let h = 0; h < q.length; h++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = q[h][0] + a, z = q[h][1] + b; if (Math.abs(x) > half || Math.abs(z - cz) > half || foi[id(x, z)] || pisa.blocked(x, z)) continue; foi[id(x, z)] = 1, q.push([x, z]); }
  const zs = MAPAS[m], saidas = SAIDAS[m as "vale"].map(([x, z]) => [x, z + cz]);
  if (l.length < 5) erros.push(`${m}: só ${l.length} ferozes (mínimo 5)`);
  for (const t of l) { fz++; const n = t.spot!.name, e = (o: string) => erros.push(`${m}: ${n} ${o}`);
    if (ids.has(t.spot!.id)) e("repete lugar"); ids.add(t.spot!.id); const a: [number, number] = [t.x, t.z];
    if (t.groups !== 1 || t.groupSize[1] !== 1 || !t.feroz) e("tem mais de um"); if (MONSTERS[t.monster].boss || MONSTERS[t.monster].rare || SUBSOLO.has(t.monster)) e("tem bicho que não serve");
    for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (!foi[id(a[0] + x, a[1] + z)]) { e(`: não se chega em (${a})`), (x = 9); break; }
    if (emPaz(...a)) e(`: (${a}) é lugar de paz`);
    for (const o of l) if (o !== t && d(a, [o.x, o.z]) < 55) e(`: outro feroz a ${d(a, [o.x, o.z]).toFixed(0)} passos (mínimo 55)`);
    for (const z of zs) if (Math.hypot(z.x - a[0], z.z - a[1]) < z.radius + 14) e(`: (${a}) em cima de ${z.spot?.name ?? z.monster}`);
    for (const [, x, z] of chao.gente) if (d(a, [x, z]) < 31) e(`: (${a}) perto de gente`); for (const s of saidas) if (d(a, s) < 36) e(`: (${a}) na passagem`); for (const s of PORTALS) if (d(a, [s.x, s.z]) < 24) e(`: (${a}) na boca de uma gruta`); }
}
// ÁREA DA MISSÃO no mapa (dono, 02/01/2027): toda missão de caça marca pelo menos uma, e nenhum acampamento do alvo fica de fora, em mapa nenhum
let am = 0;
for (const q of QUESTS) { if (q.faz) continue;
  const gente = chao.gente.find(([id]) => PEOPLE[id]?.quests?.includes?.(q.id)), de = gente ? { x: gente[1], z: gente[2] } : { x: 0, z: 0 };
  for (const p of q.passos ?? [undefined]) { if (p && p.k !== "mata") continue;
    const mo = p?.monster ?? q.monster, l = lugarDaMissao(q, de, mo), onde = l && { mapa: l.mapa, x: l.x, z: l.z }; let tem = 0;
    for (const m of Object.keys(ZONAS) as (keyof typeof ZONAS)[]) { const a = areasDaMissao(q, m, p, onde); tem += a.length; am += a.length;
      if (a.some((k) => !(k.r >= 30 && k.r <= 150) || !isFinite(k.x + k.z))) erros.push(`missão ${q.id}: área de tamanho estranho em ${m}`);
      const naPorta = a.length === 1 && a[0].r === 34; if (naPorta) continue;
      for (const z of a.length ? ZONAS[m] : []) if (!z.feroz && (z.mix ? z.mix.map(([i]) => i) : [z.monster]).some((i) => i === mo && (q.passos || eAlvo(q, i, verDe(i, meio(z))))) && !a.some((k) => Math.hypot(k.x - z.x, k.z - z.z) + z.radius <= k.r + 1)) erros.push(`missão ${q.id}: ${z.spot?.name ?? z.monster} fora das áreas em ${m}`); }
    if (!tem) erros.push(`missão ${q.id}: nenhuma área no mapa (${mo})`); } }
console.log(`Missões: ${am} áreas no mapa, e todo acampamento do alvo dentro de uma.`);
console.log(erros.length ? `Spots fora da regra (REGRAS.md, "Spots"):\n  - ${erros.join("\n  - ")}` : `Spots: ${n} em ${Object.keys(MAPAS).length} mapas, nenhum bicho solto nem spot misturado. ${fz} ferozes, um por lugar.`);
if (erros.length) process.exit(1);

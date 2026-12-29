// Tira o contorno de cada mapa ao ar livre do que ele tem dentro (caminhos, ninhos, casas, gente, notas) e escreve
// src/sim/data/contornos.ts. Rodar quando um mapa ganhar lugar novo perto da borda:
//   npx esbuild tools/contornos.ts --bundle --platform=node --format=esm --alias:@=./src --outfile=/tmp/c.mjs && node /tmp/c.mjs
import fs from "node:fs";
import { PONTOS, PROVISORIOS } from "@/sim/data/contornos-pontos";
import * as K0 from "@/sim/data/garganta"; import * as N0 from "@/sim/data/passo"; import * as V from "@/sim/data/vale"; import * as E from "@/sim/data/estrada"; import * as M from "@/sim/data/morro"; import * as B from "@/sim/data/baixada"; import * as D from "@/sim/data/breu"; import * as F from "@/sim/data/brejo"; import * as A from "@/sim/data/altamonte"; import * as G from "@/sim/data/ferrovale"; import * as H from "@/sim/data/floresta"; import * as S0 from "@/sim/data/salinas";
import { CASAS } from "@/sim/data/casas"; import { PEOPLE } from "@/sim/data/people"; import { NOTAS } from "@/sim/data/notas"; import { POLEIROS } from "@/sim/data/voo"; import { ninhos, type SpawnZone } from "@/sim/data/spots"; import { CAVE_ENTRANCES, PORTALS } from "@/sim/data/caves"; import { REGIOES_M } from "@/sim/data/mundo"; import type { Mapa } from "@/sim/data/passagens";

type No = (x: number, z: number, pad?: number) => boolean;
interface T { id: Mapa; h: number; cz: number; zonas: SpawnZone[]; areas: V.Area[]; no: No; mais: [number, number, number][]; s: number }
const L: T[] = [
  { id: "vale", h: 480, cz: 0, zonas: V.SPAWN_ZONES, areas: V.AREAS, no: V.onRoad, s: 3, mais: [[V.LAKE.x, V.LAKE.z, 58], [V.MILL.x, V.MILL.z, 12], [V.CAMP.x, V.CAMP.z, 14], [-30, 466, 22], [30, 466, 22], [-60, 462, 14], [62, 462, 14], [V.LANDMARKS.fall[0] + 6, V.LANDMARKS.fall[1], 14], ...Object.values(V.NOVOS).map((q): [number, number, number] => [q[0], q[1], 12]), ...V.WHEAT_FIELDS.flatMap((f): [number, number, number][] => [[f.x0, f.z0, 6], [f.x1, f.z0, 6], [f.x0, f.z1, 6], [f.x1, f.z1, 6]])] },
  { id: "estrada", h: 390, cz: E.EZ, zonas: E.ESTRADA_ZONES, areas: E.LUGARES, no: E.noCaminho, s: 11, mais: [[2, 357, 40], [-252, -322, 26], [22, -206, 30]] },
  { id: "morro", h: 390, cz: M.MZ, zonas: M.MORRO_ZONES, areas: M.LUGARES_M, no: M.noCaminho, s: 23, mais: [[-12, 357, 32], [12, 357, 32], [330, 190, 18], [-58, -30, 30]] },
  { id: "baixada", h: 390, cz: B.BZ, zonas: B.BAIXADA_ZONES, areas: B.LUGARES_B, no: B.noCaminho, s: 37, mais: [[330, 64, 38], [-356, 190, 26]] },
  { id: "breu", h: 390, cz: D.DZ, zonas: D.BREU_ZONES, areas: D.LUGARES_D, no: D.noCaminho, s: 41, mais: [[190, -118, 36], [-352, 126, 34]] },
  { id: "brejo", h: 390, cz: F.FZ, zonas: F.BREJO_ZONES, areas: F.LUGARES_F, no: F.noCaminho, s: 57, mais: [[300, 134, 34], [174, -234, 46], [28, 366, 20]] },
  { id: "altamonte", h: 390, cz: A.AZ, zonas: A.ALTAMONTE_ZONES, areas: A.LUGARES_A, no: A.noCaminho, s: 73, mais: [[206, 320, 48], [-202, -160, 36], [-20, -318, 36]] },
  { id: "ferrovale", h: 390, cz: G.GZ, zonas: G.FERROVALE_ZONES, areas: G.LUGARES_G, no: G.noCaminho, s: 91, mais: [[206, 312, 58], [-206, -104, 40], [-24, -318, 40], [-140, -214, 26]] },
  { id: "floresta", h: 390, cz: H.HZ, zonas: H.FLORESTA_ZONES, areas: H.LUGARES_H, no: H.noCaminho, s: 113, mais: [[-40, 304, 58], [196, -110, 42], [-20, -318, 44]] },
  { id: "garganta", h: 390, cz: K0.KZ, zonas: K0.GARGANTA_ZONES, areas: K0.LUGARES_K, no: K0.noCaminho, s: 167, mais: [[30, -292, 60], [-226, 98, 42], [0, 324, 46]] },
  { id: "passo", h: 390, cz: N0.NZ, zonas: N0.PASSO_ZONES, areas: N0.LUGARES_N, no: N0.noCaminho, s: 149, mais: [[60, 292, 60], [-214, -104, 42], [-20, -320, 44]] },
  { id: "salinas", h: 390, cz: S0.SZ, zonas: S0.SALINAS_ZONES, areas: S0.LUGARES_S, no: S0.noCaminho, s: 131, mais: [[294, 202, 58], [-236, -20, 42], [-34, -318, 44]] },
];
const FOLGA: Record<string, [number, number]> = { vale: [9, 54], estrada: [9, 48], morro: [9, 48], baixada: [9, 48], breu: [9, 48], brejo: [9, 48], altamonte: [9, 48], ferrovale: [9, 48], floresta: [9, 48], salinas: [9, 48], passo: [9, 48], garganta: [9, 48] }; // mata livre além do que existe: no mínimo e no máximo
const hash = (i: number, j: number, s: number) => { const q = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return q - Math.floor(q); };
const sm = (t: number) => t * t * (3 - 2 * t);
const ruido = (x: number, z: number, s: number) => { const i = Math.floor(x), j = Math.floor(z), u = sm(x - i), v = sm(z - j); return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v; };
const out: Record<string, [number, number][]> = {};
const SO = process.argv.slice(2); // só estes mapas (e `prov`, as regiões que ainda não existem); sem nada, todos
for (const t of L) {
  if (SO.length && !SO.includes(t.id)) { out[t.id] = PONTOS[t.id]; continue; }
  const Q = t.h > 200 ? 3 : 1; // mapa grande: a mesma conta com tudo três vezes maior
  const P: [number, number, number][] = [...t.mais], meu = (z: number) => Math.abs(z - t.cz) <= t.h + 3, p = (x: number, z: number, r: number) => { if (meu(z) && Math.abs(x) <= t.h) P.push([x, z - t.cz, r]); };
  for (const z of t.zonas) for (const [x, y] of z.spot ? ninhos(z) : [[z.x, z.z]]) p(x, y, z.spot ? 5 * Q : Math.min(8, z.radius + 2));
  for (const a of t.areas) p(a.x, a.z, a.r * (t.id === "vale" ? 0.6 : 0.35));
  for (const c of CASAS) p(c.x, c.z, Math.hypot(c.W, c.D) / 2 + 3);
  for (const q of Object.values(PEOPLE) as any[]) { const a = q.at ?? q.pos ?? [q.x, q.z]; if (a?.length && Number.isFinite(a[0])) p(a[0], a[1], 5); }
  for (const n of NOTAS as any[]) p(n.x, n.z, 5);
  for (const n of POLEIROS) if (n.mapa === t.id) p(n.x, n.z, 5);
  if (t.id === "vale") for (const c of CAVE_ENTRANCES) p(c.x, c.z, 6);
  for (const q of PORTALS as any[]) if (q.x < 300 && q.from === undefined) p(q.x, q.z, 5);
  if (t.id === "vale") for (let x = -450; x < 330; x += 6) P.push([x, V.riverZ(x), 14]);
  // caminhos, menos os últimos metros da passagem (o corredor até a borda é aberto por contornos.ts)
  for (let z = -t.h; z <= t.h; z += 2 * Q) for (let x = -t.h; x <= t.h; x += 2 * Q) if (Math.max(Math.abs(x), t.id === "vale" && z > 0 ? 0 : Math.abs(z)) < t.h - 16 && t.no(x, z + t.cz, Q - 1)) P.push([x, z, 4 + Q]);
  // distância até o que existe, menos uma folga que muda devagar ao longo da borda
  const N = t.h + 20 * Q, S = N / Q + 1, G2 = 2 * Q, [f0, f1] = FOLGA[t.id]; let g = new Float32Array(S * S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = i * G2 - N, z = j * G2 - N; let d = 1e9; for (const [a, b, r] of P) d = Math.min(d, Math.hypot(x - a, z - b) - r);
    const k = Math.min(1, Math.max(0, ruido(x / 46 / Q, z / 46 / Q, t.s) * 1.5 - 0.25)); g[j * S + i] = d - (f0 + (f1 - f0) * k) - (ruido(x / 15 / Q, z / 15 / Q, t.s + 5) - 0.5) * 7 * Q;
  }
  // alisa, sem deixar comer o que existe nem passar da caixa do mapa
  for (let v = 0; v < 6; v++) { const n = g.slice(); for (let j = 1; j < S - 1; j++) for (let i = 1; i < S - 1; i++) { let s = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) s += g[(j + a) * S + i + b]; n[j * S + i] = s / 9; } g = n; }
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = i * G2 - N, z = j * G2 - N; let d = 1e9; for (const [a, b, r] of P) d = Math.min(d, Math.hypot(x - a, z - b) - r - 2); const c = t.h - 6 - 26 * Q * ruido(x / 34 / Q + 9, z / 34 / Q, t.s + 9), sul = t.id === "vale" ? 481 : c, canto = (Math.hypot(x, t.id === "vale" && z > 0 ? 0 : z) - t.h * 1.12) * 0.8; // a caixa ondula e perde os cantos
    g[j * S + i] = Math.min(Math.max(g[j * S + i], Math.abs(x) - c, -z - c, z - sul, canto), d);
    g[j * S + i] = Math.max(g[j * S + i], Math.max(Math.abs(x), -z) - t.h + 6, z - (t.id === "vale" ? 481 : t.h - 6));
  }
  // contorno de fora: segue a linha do zero começando no ponto mais a leste
  const at = (i: number, j: number) => (i < 0 || j < 0 || i >= S || j >= S ? 9 : g[j * S + i]), segs = new Map<string, [string, [number, number]]>();
  const lerp = (ax: number, az: number, a: number, bx: number, bz: number, b: number): [number, number] => { const k = a / (a - b); return [(ax + (bx - ax) * k) * G2 - N, (az + (bz - az) * k) * G2 - N]; };
  for (let j = 0; j < S - 1; j++) for (let i = 0; i < S - 1; i++) {
    const q: [number, number, number][] = [[i, j, at(i, j)], [i + 1, j, at(i + 1, j)], [i + 1, j + 1, at(i + 1, j + 1)], [i, j + 1, at(i, j + 1)]], ent: [string, [number, number], number][] = [], sai: [string, number][] = [];
    for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4]; if (a[2] < 0 !== b[2] < 0) { const id = [`${a[0]},${a[1]}`, `${b[0]},${b[1]}`].sort().join("|"); if (a[2] < 0) sai.push([id, k]); else ent.push([id, lerp(...a, ...b), k]); } }
    for (const [id, k] of sai) { const e = ent.find((q) => q[2] === (k + 3) % 4) ?? ent[0]; segs.set(id, [e[0], e[1]]); } // na dúvida, junta com o lado vizinho
  }
  let melhor: [number, number][] = []; const vistos = new Set<string>();
  for (const k0 of segs.keys()) { if (vistos.has(k0)) continue; const l: [number, number][] = []; let k = k0; while (segs.has(k) && !vistos.has(k)) { vistos.add(k); const [n, q] = segs.get(k)!; l.push(q); k = n; } if (l.length > melhor.length) melhor = l; }
  // alisa a linha e guarda um ponto a cada ~7 m
  for (let v = 0; v < 3; v++) melhor = melhor.map((q, i, l) => { const a = l[(i + l.length - 1) % l.length], b = l[(i + 1) % l.length]; return [(a[0] + q[0] * 2 + b[0]) / 4, (a[1] + q[1] * 2 + b[1]) / 4]; });
  const l: [number, number][] = []; let ac = 0; melhor.forEach((q, i) => { const a = melhor[(i + melhor.length - 1) % melhor.length]; ac += Math.hypot(q[0] - a[0], q[1] - a[1]); if (ac >= 7 * Q || !i) (ac = 0), l.push([Math.round(q[0]), Math.round(q[1])]); });
  out[t.id] = l; console.log(t.id, "pontos", l.length, "coisas", P.length);
}
// ---- as regiões que ainda não existem: peças que se encaixam em volta das prontas, só pro mapa-múndi
const nuvem = (a: number, b: number, k: number) => ruido(a, b, k) * 0.6 + ruido(a * 2.2, b * 2.2, k + 3) * 0.28 + ruido(a * 4.7, b * 4.7, k + 6) * 0.12;
const linhaDe = (S: number, T2: number, at: (i: number, j: number) => number, pra: (i: number, j: number) => [number, number]) => {
  const segs = new Map<string, [string, [number, number]]>();
  for (let j = 0; j < T2 - 1; j++) for (let i = 0; i < S - 1; i++) {
    const q: [number, number, number][] = [[i, j, at(i, j)], [i + 1, j, at(i + 1, j)], [i + 1, j + 1, at(i + 1, j + 1)], [i, j + 1, at(i, j + 1)]], ent: [string, [number, number], number][] = [], sai: [string, number][] = [];
    for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4]; if (a[2] < 0 !== b[2] < 0) { const id = [`${a[0]},${a[1]}`, `${b[0]},${b[1]}`].sort().join("|"), u = a[2] / (a[2] - b[2]); if (a[2] < 0) sai.push([id, k]); else ent.push([id, pra(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u), k]); } }
    for (const [id, k] of sai) { const e = ent.find((w) => w[2] === (k + 3) % 4) ?? ent[0]; segs.set(id, [e[0], e[1]]); }
  }
  let m: [number, number][] = []; const vistos = new Set<string>();
  for (const k0 of segs.keys()) { if (vistos.has(k0)) continue; const l: [number, number][] = []; let k = k0; while (segs.has(k) && !vistos.has(k)) { vistos.add(k); const [n, q] = segs.get(k)!; l.push(q); k = n; } if (l.length > m.length) m = l; }
  return m;
};
const prontas = REGIOES_M.filter((r) => r.mapa).map((r) => ({ r, l: out[r.mapa!].map(([x, z]): [number, number] => [x / (r.e ?? 1) + r.x, z / (r.e ?? 1) + r.z]) }));
const ate = (l: [number, number][], x: number, z: number) => { let d = 1e9, d0 = false; for (let k = 0, q = l.length - 1; k < l.length; q = k++) { const [ax, az] = l[q], [bx, bz] = l[k], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2); if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) d0 = !d0; } return Math.sqrt(d) * (d0 ? -1 : 1); };
const prov: Record<string, [number, number][]> = {}, futuras = REGIOES_M.filter((r) => !r.mapa);
for (const r of futuras) {
  if (SO.length && !SO.includes("prov")) { prov[r.id] = PROVISORIOS[r.id]; continue; }
  const N = 240, Q = 5, S = (N * 2) / Q + 1, viz = futuras.filter((q) => q !== r && Math.hypot(q.x - r.x, q.z - r.z) < 520), vp = prontas.filter((q) => Math.hypot(q.r.x - r.x, q.r.z - r.z) < 460), g = new Float32Array(S * S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const x = r.x + i * Q - N, z = r.z + j * Q - N, a = x + (nuvem(x / 120, z / 120, 3) - 0.5) * 150 + (ruido(x / 26, z / 26, 7) - 0.5) * 22, b = z + (nuvem(x / 120 + 40, z / 120 + 7, 4) - 0.5) * 150 + (ruido(x / 26 + 9, z / 26 + 50, 8) - 0.5) * 22;
    const eu = Math.hypot(a - r.x, b - r.z) - r.r!; let o = 1e9;
    for (const q of viz) o = Math.min(o, Math.hypot(a - q.x, b - q.z) - q.r!);
    for (const q of vp) o = Math.min(o, (ate(q.l, x, z) - 17) * 2 + eu); // das prontas, fica a uma serra de distância
    g[j * S + i] = Math.max(eu, (eu - o) / 2 + 6);
  }
  let l = linhaDe(S, S, (i, j) => g[j * S + i], (i, j) => [r.x + i * Q - N, r.z + j * Q - N]);
  for (let v = 0; v < 2; v++) l = l.map((q, i) => { const a = l[(i + l.length - 1) % l.length], b = l[(i + 1) % l.length]; return [(a[0] + q[0] * 2 + b[0]) / 4, (a[1] + q[1] * 2 + b[1]) / 4]; });
  prov[r.id] = l.filter((_, i) => i % 2 === 0).map(([x, z]) => [Math.round(x), Math.round(z)]); console.log(r.id, prov[r.id].length);
}
const escreve = (o: typeof out) => Object.entries(o).map(([k, l]) => `  ${JSON.stringify(k)}: [${l.map((q) => `[${q}]`).join(", ")}],`).join("\n");
fs.writeFileSync("src/sim/data/contornos-pontos.ts", `// Gerado por tools/contornos.ts (não editar à mão). PONTOS: a linha onde cada mapa acaba, em metros a partir do meio dele.\nexport const PONTOS: Record<string, [number, number][]> = {\n${escreve(out)}\n};\n// Regiões que ainda não existem, em metros no mundo (mundo.ts).\nexport const PROVISORIOS: Record<string, [number, number][]> = {\n${escreve(prov)}\n};\n`);

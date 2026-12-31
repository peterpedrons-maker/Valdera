// as regras de MASMORRAS-GRUPO.md aplicadas à planta: dá pra chegar em tudo, na ordem certa, com os bandos no lugar
import { ANDARES, FS } from "./planta.mjs";
import { execFileSync } from "node:child_process"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
// o chão que vale é o do jogo (src/sim/data/fundicao.ts), com os móveis que tapam; as salas e os bandos vêm do desenho
const raiz = join(import.meta.dirname, "../.."), sai = join(mkdtempSync(join(tmpdir(), "fund-")), "f.mjs"); execFileSync(join(raiz, "node_modules/.bin/esbuild"), [join(raiz, "src/sim/data/fundicao.ts"), "--bundle", "--format=esm", "--platform=node", "--log-level=error", "--outfile=" + sai]); { const { FUNDICAO_ANDARES } = await import(sai); FUNDICAO_ANDARES.forEach((f, i) => (ANDARES[i].open = f().open)); }
const D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]; let erros = 0; const erro = (t) => { erros++; console.log("ERRO  " + t); };
const quadros = ([a, b, c, d]) => { const l = []; for (let z = b; z <= d; z++) for (let x = a; x <= c; x++) l.push(z * FS + x); return l; };
const anda = (A, fech, de) => { const d = new Int16Array(FS * FS).fill(-1), i0 = de[1] * FS + de[0], q = [i0], livre = (x, z) => x >= 0 && z >= 0 && x < FS && z < FS && A.open[z * FS + x] === 1 && !fech.has(z * FS + x); d[i0] = 0; for (let k = 0; k < q.length; k++) { const x = q[k] % FS, z = (q[k] / FS) | 0; for (const [a, b] of D) if (livre(x + a, z + b) && (!a || !b || (livre(x + a, z) && livre(x, z + b)))) { const j = (z + b) * FS + x + a; if (d[j] < 0) (d[j] = d[q[k]] + 1), q.push(j); } } return d; };
const vista = (A, a, b) => { const n = Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z)) * 3; for (let i = 0; i <= n; i++) { const x = Math.round(a.x + ((b.x - a.x) * i) / n), z = Math.round(a.z + ((b.z - a.z) * i) / n); if (!A.open[z * FS + x]) return false; } return true; };
let passos = 0;
for (const A of ANDARES) {
  for (const [n, p] of [["entrada", A.up], ...(A.down ? [["descida", A.down]] : []), ...A.zones.map((z) => [z.sala, [z.x, z.z]]), ...A.segredos.map((s) => [s.o, [s.x, s.z]])]) if (A.open[p[1] * FS + p[0]] !== 1) erro(`${A.id}: ${n} está em cima de parede ou móvel`);
  // joga a masmorra: entra, limpa o que alcança, abre, segue
  const fech = new Set(), feitas = new Set(); for (const s of A.salas) if (s.portao) quadros(s.portao).forEach((q) => fech.add(q)); for (const t of A.trancas) quadros(t.area).forEach((q) => fech.add(q));
  let eu = A.up; const ordem = [];
  for (;;) {
    const d = anda(A, fech, eu), alvo = A.salas.filter((s) => !feitas.has(s.id)).map((s) => [s, A.zones.find((z) => z.sala === s.id)]).filter(([, z]) => d[z.z * FS + z.x] >= 0).sort((a, b) => (a[0].fim ? 1 : 0) - (b[0].fim ? 1 : 0) || d[a[1].z * FS + a[1].x] - d[b[1].z * FS + b[1].x])[0];
    if (!alvo) break;
    const [s, z] = alvo; passos += d[z.z * FS + z.x]; ordem.push(`${s.n} ${s.nome} (${d[z.z * FS + z.x]})`); feitas.add(s.id); eu = [z.x, z.z];
    if (s.portao) quadros(s.portao).forEach((q) => fech.delete(q)); for (const t of A.trancas) if (t.precisa.every((p) => feitas.has(p))) quadros(t.area).forEach((q) => fech.delete(q));
  }
  if (feitas.size !== A.salas.length) erro(`${A.id}: ficou sala sem alcançar: ${A.salas.filter((s) => !feitas.has(s.id)).map((s) => s.nome)}`);
  const fim = anda(A, fech, A.up); if (A.down) { const d = anda(A, fech, eu); if (d[A.down[1] * FS + A.down[0]] < 0) erro("não chega na escada"); else passos += d[A.down[1] * FS + A.down[0]]; }
  for (const s of A.segredos) if (fim[s.z * FS + s.x] < 0) erro(`segredo sem caminho: ${s.o}`);
  // as alas em qualquer ordem: com uma só vencida, a outra continua ao alcance e a tranca não abre
  for (const t of A.trancas) for (const p of t.precisa) {
    const f = new Set(); for (const s of A.salas) if (s.portao) quadros(s.portao).forEach((q) => f.add(q)); quadros(t.area).forEach((q) => f.add(q));
    const cumpre = (id) => { for (let n = 0; n < 9; n++) { const d = anda(A, f, A.up), z = A.zones.find((q) => q.sala === id); if (d[z.z * FS + z.x] >= 0) return quadros(A.salas.find((s) => s.id === id).portao).forEach((q) => f.delete(q)), true; const ant = A.salas.find((s) => s.portao && f.has(quadros(s.portao)[0]) && s.id !== id && !t.precisa.includes(s.id) && d[A.zones.find((q) => q.sala === s.id).z * FS + A.zones.find((q) => q.sala === s.id).x] >= 0 && s.portao[0] <= z.x + 6 && s.portao[2] >= z.x - 6); if (!ant) return false; quadros(ant.portao).forEach((q) => f.delete(q)); } return false; };
    const outra = t.precisa.find((q) => q !== p); if (!cumpre(p)) erro(`não dá pra começar por ${p}`); const d = anda(A, f, A.up); if (d[A.down[1] * FS + A.down[0]] >= 0) erro(`com só ${p} vencida já se chega na escada`); if (!cumpre(outra)) erro(`depois de ${p} não se alcança ${outra}`); else console.log(`  começando por ${p}: certo`);
  }
  // nada atrás de portão alcançável antes da hora
  const ini = new Set(); for (const s of A.salas) if (s.portao) quadros(s.portao).forEach((q) => ini.add(q)); for (const t of A.trancas) quadros(t.area).forEach((q) => ini.add(q)); const d0 = anda(A, ini, A.up); console.log(`${A.id}: abertas no começo: ${A.salas.filter((s) => { const z = A.zones.find((q) => q.sala === s.id); return d0[z.z * FS + z.x] >= 0; }).map((s) => s.nome).join(", ")}`);
  console.log(`  ordem (passos): ${ordem.join(" → ")}`);
  // bandos: 10 entre um e outro, ou parede no meio; 7 de chão livre antes; sala de chefe com 13 x 13
  A.zones.forEach((a, i) => A.zones.slice(i + 1).forEach((b) => { const d = Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z)) - 3; if (d < 10 && vista(A, a, b)) erro(`${A.id}: ${a.sala} e ${b.sala} a ${d} quadrados, sem parede`); }));
  for (const z of A.zones) { const s = A.salas.find((q) => q.id === z.sala), [a, b, c, e] = s.area, w = c - a + 1, h = e - b + 1, chao = quadros(s.area).filter((q) => A.open[q] === 1).length; if (z.boss && (w < 13 || h < 13)) erro(`${s.nome}: sala de chefe com ${w} x ${h}`); console.log(`  ${s.n} ${s.nome}: ${w} x ${h}, ${chao} quadrados livres${z.boss ? " (chefe)" : ""}`); const m = quadros([z.x - 1, z.z - 1, z.x + 1, z.z + 1]).filter((q) => A.open[q] !== 1).length; if (m) erro(`${s.nome}: bando apertado, ${m} quadrados ocupados`); }
  // de onde se entra na sala até o bando
  for (const z of A.zones) { const s = A.salas.find((q) => q.id === z.sala), [a, b, c, e] = s.area, dd = anda(A, new Set(), [z.x, z.z]), portas = quadros([a - 1, b - 1, c + 1, e + 1]).filter((q) => { const x = q % FS, y = (q / FS) | 0; return (x < a || x > c || y < b || y > e) && A.open[q] === 1; }), entra = z.sala === "boca" ? A.up[1] * FS + A.up[0] : portas.filter((q) => fim[q] >= 0).sort((p, q) => fim[p] - fim[q])[0]; if (entra !== undefined) { const n = dd[entra]; z.chega = n; if (n - 3 < 7) erro(`${s.nome}: só ${n - 3} quadrados livres antes do bando`); } }
  console.log("  chão livre antes do bando: " + A.zones.map((z) => `${z.sala} ${z.chega - 3}`).join(", "));
}
console.log(`caminho todo, com a sala opcional: ${passos} quadrados`); console.log(erros ? `${erros} erro(s)` : "Planta conferida: tudo certo."); process.exit(erros ? 1 : 0);

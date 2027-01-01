// ARENA DE PVP: a fila (sim/social/arena.ts) e a luta no servidor (servidor/luta.ts), com a Central no meio, como no jogo. Uso: node tools/confere-patio.mjs
import { Character, newCharacter } from "../src/sim/character";
import { makeEquip } from "../src/sim/loot";
import { Rng } from "../src/sim/rng";
import { ARENA, LIGAS, PREMIOS_ARENA, tituloArena } from "../src/sim/social/arena";
import { Central } from "../src/sim/social/central";
import { DISPUTA } from "../src/sim/pvp";
import type { ClassId } from "../src/sim/types";
import { FLOORS, floorAt } from "../src/sim/data/caves";
import { Chao } from "../servidor/chao";
import { Luta } from "../servidor/luta";

let provas = 0; const falhas: string[] = [], ok = (o: string, v: unknown) => { v ? provas++ : falhas.push(o); };
const L = new Luta(new Chao()), avisos = new Map<string, string[]>(), rng = new Rng(7);
const C = new Central((id, a) => { if (a.t === "texto" || a.t === "erro") (avisos.get(id) ?? avisos.set(id, []).get(id)!).push(a.texto); });
let agora = new Date(2027, 0, 10, 12).getTime(); C.passa(agora);
C.abreArena = (m, t) => L.abreArena(m, t), C.podeArena = (id) => L.podeArena(id), C.deixaEspecial = (id) => L.deixa(id);
L.acabouArena = (m, t, v, p) => C.arena.resultado(m, t, v, p, C.agora); L.grupoDe = (id) => C.grupoDe(id)?.membros ?? [];
const onde = new Map<string, [number, number]>();
function entra(id: string, cls: ClassId, nv: number, x = 0) {
  const d = newCharacter(id, cls); d.level = nv; d.onde = [x, 441, 0] as never; const ch = new Character(d); ch.learn();
  const J = L.entra(id, ch); J.dorme = 0; J.W.moveTo(x, 441); ch.recompute(), (d.hp = ch.stats.hpMax), (d.mp = ch.stats.mpMax); onde.set(id, [J.W.me.x, J.W.me.z]);
  C.entra({ id, nome: id, cls, nv, papel: "atacante", online: true, visto: 0, mapa: "vale", lugar: "", cidade: true, x, z: 441, hp: 1, hpMax: 1, mp: 1, mpMax: 1, equip: {} }, { d, uid: () => ch.uid() }); return J;
}
const pede = (id: string, p: Parameters<Central["pede"]>[1]) => { const n = avisos.get(id)?.length ?? 0; C.pede(id, p); return avisos.get(id)?.slice(n).join(" ") ?? ""; };
// corre o relógio do servidor; quem chega no pátio já "carregou a tela"
const corre = (s: number, faz?: () => void) => { for (let i = 0; i < s * 20; i++) { for (const J of L.jog.values()) if (J.dorme) L.quer(J.id, { k: "tudo" }); faz?.(); L.passa(0.05); if (i % 20 === 0) C.passa((agora += 1000)); } };
const J = (id: string) => L.jog.get(id)!, pla = (id: string) => J(id).W.disputa;
const bate = (a: string, b: string) => { const A = J(a).W, m = A.rivais.find((q) => q.gente === J(b).W); if (m) (A.target = m), (J(b).ch.d.hp = Math.min(J(b).ch.d.hp, 1)), A.hitVulto(m, 50); };

const a = entra("Ana", "guerreiro", 30, 0), b = entra("Beto", "mago", 30, 3);
const esp = makeEquip("montante-aco", "weapon", 30, rng, "x1", false, "raro"); esp.refine = 12; a.ch.d.equip.weapon = esp; a.ch.recompute(); a.ch.d.comida = { id: "brasa-m", t: 900 } as never; a.ch.recompute();
const fora = a.ch.stats.atk; a.ch.d.hp = 321; a.W.cds.brutal = 5;
// ---- fila
ok("sozinho espera", !pede("Ana", { t: "arena.entra", modo: "1v1" }).includes("nível") && C.visao("Ana")!.arena!.fila); corre(2); ok("sem adversário, sem chamada", !C.visao("Ana")!.arena!.chamada);
pede("Beto", { t: "arena.entra", modo: "1v1" }); corre(1.1); ok("achou", C.visao("Ana")!.arena!.chamada && C.visao("Beto")!.arena!.chamada);
pede("Ana", { t: "arena.responde", sim: true }); pede("Beto", { t: "arena.responde", sim: false }); ok("quem recusa espera", /recusou/.test(pede("Beto", { t: "arena.entra", modo: "1v1" }))); ok("quem aceitou continua na fila", C.visao("Ana")!.arena!.fila);
corre(ARENA.castigo + 2); pede("Beto", { t: "arena.entra", modo: "1v1" }); corre(1.1);
ok("não responder também tira", (corre(ARENA.aceita + 2), !C.visao("Ana")!.arena!.fila && !C.visao("Beto")!.arena!.fila)); corre(ARENA.castigo + 2);
// ---- luta: a vida, a recarga e o lugar de antes voltam
a.ch.d.hp = 321, (a.W.cds.brutal = 50); for (const q of ["Ana", "Beto"]) pede(q, { t: "arena.entra", modo: "1v1" }); corre(1.1); for (const q of ["Ana", "Beto"]) pede(q, { t: "arena.responde", sim: true });
ok("os dois no pátio", pla("Ana") && pla("Ana") === pla("Beto") && FLOORS[floorAt(a.W.me.x, a.W.me.z)].id === "patio-1"); corre(0.5);
ok("inteiros e sem recarga", a.ch.d.hp === a.ch.stats.hpMax && !a.W.cds.brutal); ok("reforço até +6 e sem comida", a.ch.stats.atk < fora * 0.97 && a.ch.stats.atk > fora * 0.5);
ok("na contagem ninguém bate nem anda", a.W.rivais.length === 0 && (a.W.st.root ?? 0) > 0); corre(DISPUTA.conta + 0.5); ok("começou", pla("Ana")!.fase === "luta" && a.W.rivais.length === 1 && b.W.rivais.length === 1);
{ const t = a.W.events.length; a.W.potion("brasa-m"); ok("comida não vale lá dentro", a.W.events.slice(t).some((e) => e.k === "warn") || !a.ch.d.inv.length); }
const honra = a.ch.d.honra ?? 0, xp = b.ch.d.xp; bate("Ana", "Beto"); corre(0.1); ok("caiu e a rodada é dela", b.W.me.dead && pla("Ana")!.placar.join() === "1,0");
ok("cair não custa nada", b.ch.d.xp === xp && (a.ch.d.honra ?? 0) === honra); L.quer("Beto", { k: "acorda" }); corre(0.2); ok("não dá pra acordar fora da hora", b.W.me.dead && pla("Beto"));
corre(DISPUTA.entre + 0.3); ok("rodada nova, de pé e inteiro", !b.W.me.dead && b.ch.d.hp === b.ch.stats.hpMax && pla("Ana")!.rodada === 2); corre(DISPUTA.conta + 0.5); bate("Ana", "Beto"); corre(0.1);
ok("dois a zero acaba", pla("Ana")!.fase === "fim"); const ra = C.arena.r("Ana", "1v1"), rb = C.arena.r("Beto", "1v1"); ok(`pontos: ${ra.p} e ${rb.p}`, ra.p > 1000 && rb.p < 1000 && ra.p - 1000 === 1000 - rb.p && ra.v === 1 && rb.d === 1);
ok("marcas", C.arena.marcas.get("Ana") === ARENA.marcas[1] && C.arena.marcas.get("Beto") === ARENA.marcas[0]); corre(DISPUTA.fim + 0.3);
for (const q of ["Ana", "Beto"]) ok(`${q} voltou pro lugar`, !pla(q) && J(q).W.me.x === onde.get(q)![0] && J(q).W.me.z === onde.get(q)![1] && !J(q).ch.patio && J(q).W.A === L.A);
ok("com a vida e a recarga de antes", a.ch.d.hp >= 321 && a.ch.d.hp < 420 && a.W.cds.brutal > 0 && Math.abs(a.ch.stats.atk - fora) < 1); ok("a cópia fechou", !L.copias.length);
// ---- desistir, tempo esgotado e queda de internet
const luta = (l: string[], modo: "1v1" | "2v2" = "1v1") => { for (const q of l) pede(q, { t: "arena.entra", modo }); corre(1.1); for (const q of l) pede(q, { t: "arena.responde", sim: true }); corre(DISPUTA.conta + 1); ok(`${l.join(" e ")} em luta`, l.every((q) => pla(q)?.fase === "luta")); };
luta(["Ana", "Beto"]); pede("Ana", { t: "arena.desiste" }); corre(0.2); ok("desistir é perder", pla("Beto")!.fase === "fim" && C.arena.r("Beto", "1v1").v === 1 && !pla("Ana")); corre(DISPUTA.fim + 1);
luta(["Ana", "Beto"]); b.ch.d.hp = b.ch.stats.hpMax * 0.4; corre(DISPUTA.dura + 0.5, () => { a.ch.d.hp = a.ch.stats.hpMax; b.ch.d.hp = b.ch.stats.hpMax * 0.4; }); ok("no tempo, leva quem perdeu menos vida", pla("Ana")!.placar[0] === 1);
corre(DISPUTA.entre + 1); { const d = b.ch; L.sai("Beto"); ok("quem cai da internet sai com a vida de antes", d.d.hp > 0 && !d.patio); corre(DISPUTA.conta + 2); ok("a luta espera por ele", pla("Ana")!.fase === "conta"); const B2 = L.entra("Beto", d); B2.dorme = 0; ok("voltou pro pátio", pla("Beto")); corre(DISPUTA.conta + 2); ok("e a luta segue", pla("Ana")!.fase === "luta"); L.sai("Beto"), C.sai("Beto"); corre(1 + DISPUTA.entre + DISPUTA.espera + 3); ok("não voltou: perdeu", !pla("Ana") || pla("Ana")!.fase === "fim"); corre(DISPUTA.fim + 1); }
// ---- a mesma pessoa vale três vezes por dia
{ const b3 = entra("Beto", "mago", 30, 3); void b3; const era = C.arena.r("Ana", "1v1").p; luta(["Ana", "Beto"]); pede("Beto", { t: "arena.desiste" }); corre(DISPUTA.fim + 1); ok("a quarta do dia contra a mesma pessoa não mexe nos pontos", C.arena.r("Ana", "1v1").p === era); }
// ---- 2 contra 2: time manda mais que grupo; só acaba com os dois no chão
entra("Caio", "clerigo", 12, 6), entra("Dora", "ladino", 45, 9); pede("Ana", { t: "grupo.convida", nome: "Caio" }); { const c = C.visao("Caio")!.convites[0]; pede("Caio", { t: "convite", id: c.id, sim: true }); }
ok("dupla do grupo", !pede("Ana", { t: "arena.entra", modo: "2v2", dupla: true }).includes("dupla")); for (const q of ["Beto", "Dora"]) pede(q, { t: "arena.entra", modo: "2v2" }); corre(1.1); for (const q of ["Ana", "Beto", "Caio", "Dora"]) pede(q, { t: "arena.responde", sim: true }); corre(DISPUTA.conta + 1);
ok("quatro no pátio, a dupla junta", pla("Ana")?.fase === "luta" && pla("Ana")!.times.some((t) => t.includes("Ana") && t.includes("Caio"))); ok("aliado não é alvo", !J("Ana").W.rivais.some((m) => m.gente === J("Caio").W) && J("Ana").W.rivais.length === 2); ok("o aliado recebe cura", J("Caio").W.aliados.length === 1 && J("Caio").W.aliados[0].id === "Ana");
bate("Ana", "Beto"); corre(0.1); ok("um caiu, a rodada continua", J("Beto").W.me.dead && pla("Ana")!.fase === "luta"); ok("caído não é alvo", J("Ana").W.rivais.length === 1); bate("Ana", "Dora"); corre(0.1); ok("os dois caíram", pla("Ana")!.fase === "entre"); corre(DISPUTA.entre + DISPUTA.conta + 1); bate("Caio", "Beto"), bate("Ana", "Dora"); corre(0.2); ok("vitória da dupla", C.arena.r("Caio", "2v2").v === 1 && C.arena.r("Dora", "2v2").d === 1); corre(DISPUTA.fim + 1);
// ---- prêmios, temporada e guardar
ok("sem marcas não compra", /Faltam/.test(pede("Ana", { t: "arena.compra", id: PREMIOS_ARENA[0].id }))); C.arena.marcas.set("Ana", 300); pede("Ana", { t: "arena.compra", id: "ar-duelista" }); ok("comprou", C.arena.tem.get("Ana")!.includes("ar-duelista") && tituloArena("ar-duelista") === "Duelista" && C.arena.marcas.get("Ana") === 240); ok("liga trava", /Liga/.test(pede("Ana", { t: "arena.compra", id: "ar-gladiador" })));
C.arena.rank.set("Ana", { "1v1": { p: 1300, v: 9, d: 2, alto: 1320 } }); const g = structuredClone(C.guarda()), D = new Central(() => {}); D.abre(g); ok("guarda e abre", D.arena.r("Ana", "1v1").p === 1300 && D.arena.tem.get("Ana")!.length === 1);
D.passa(new Date(2027, 1, 1, 9).getTime()); ok("temporada nova", D.arena.r("Ana", "1v1").p === 1150 && D.arena.tem.get("Ana")!.some((t) => tituloArena(t) === "Ouro da Arena") && LIGAS.length === 5);
for (const f of falhas) console.log("FALHOU:", f);
console.log(`Arena conferida: ${provas} provas${falhas.length ? `, ${falhas.length} falhas` : ""}.`);
process.exit(falhas.length ? 1 : 0);

// TERRENO PRÓPRIO: as regras (sim/terreno.ts) e a cópia no servidor (servidor/luta.ts), pela mesma porta que o jogo usa (sim/acoes.ts). Uso: npm run terreno
import { fazAcao, type Quem } from "../src/sim/acoes";
import { Character, newCharacter } from "../src/sim/character";
import { poeSaco, tem } from "../src/sim/coleta";
import { FLOORS, floorAt, PORTALS } from "../src/sim/data/caves";
import { RECEITAS, RECURSO } from "../src/sim/data/oficios";
import { ITEM_TPL } from "../src/sim/data/items";
import { PEDRAS, temPedra } from "../src/sim/data/pedras";
import { CASA, CHEGA_T, COVAS, CULTURAS, MELHORA, MOVEIS, OBRAS_T, PORTAO_TERRA, QUINTAL, SAIDA_T, TERRENO, type Movel } from "../src/sim/data/terreno";
import { HORA, casaN, colhe, cresceu, planta, pronta, querAgua, rega, rendeCova, terraNova } from "../src/sim/terreno";
import { Rng } from "../src/sim/rng";
import { Chao } from "../servidor/chao";
import { Luta } from "../servidor/luta";

let provas = 0; const falhas: string[] = [], ok = (o: string, v: unknown) => { v ? provas++ : falhas.push(o); };
// ---- a planta: tudo se alcança a pé, e nada fica em cima de nada
const F = FLOORS.filter((f) => f.name === TERRENO), livre = (f: (typeof F)[number], x: number, z: number) => f.open[z * 48 + x] === 1;
const anda = (f: (typeof F)[number], de: [number, number]) => { const v = new Set<string>(), l = [de]; while (l.length) { const [x, z] = l.pop()!, k = x + "," + z; if (v.has(k) || !livre(f, x, z)) continue; v.add(k); l.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]); } return v; };
const V = [anda(F[0], CHEGA_T), anda(F[1], [23, 24])], encosta = (a: number, x: number, z: number, r: number) => [...V[a]].some((k) => { const [p, q] = k.split(",").map(Number); return Math.max(Math.abs(p - x), Math.abs(q - z)) <= r; });
ok("dois chãos", F.length === 2); ok("da porteira se chega à porta de casa", V[0].has(CASA.porta.join()) && V[0].has(SAIDA_T.join()));
for (const m of Object.keys(MOVEIS) as Movel[]) ok("alcança " + m, encosta(MOVEIS[m].andar, MOVEIS[m].x, MOVEIS[m].z, MOVEIS[m].r));
COVAS.forEach(([x, z], i) => { ok(`cova ${i + 1} no chão livre`, [[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => V[0].has(`${x + a},${z + b}`))); ok(`cova ${i + 1} sozinha`, COVAS.every(([a, b], k) => k === i || Math.max(Math.abs(a - x), Math.abs(b - z)) >= 3)); });
ok("o quintal não vaza", [...V[0]].every((k) => { const [x, z] = k.split(",").map(Number); return x >= QUINTAL.x0 && x <= QUINTAL.x1 && z >= QUINTAL.z0 && z <= QUINTAL.z1; }));
ok("a porta liga os dois chãos", PORTALS.filter((p) => F.some((f) => floorAt(p.x, p.z) === FLOORS.indexOf(f))).length === 2);
// ---- os dados
for (const c of CULTURAS) ok(`${c.nome} dá um recurso que existe`, RECURSO[c.da]); for (const k of OBRAS_T) for (const p of MELHORA[k]) ok(`${p.nome}: materiais existem`, p.custa.every(([id]) => RECURSO[id]));
ok("toda colheita vira alguma coisa", CULTURAS.filter((c) => !c.erva).every((c) => RECEITAS.some((r) => r.entra.some(([id]) => id === c.da)))); ok("30 pratos, 3 pães, 4 sucos e 2 doces da horta", RECEITAS.filter((r) => r.grupo === "Da horta").length === 39 && RECEITAS.filter((r) => r.grupo === "Da horta").every((r) => ITEM_TPL[r.sai[0]]));
ok("cada colheita entra em pelo menos dois pratos", CULTURAS.filter((c) => !c.erva).every((c) => RECEITAS.filter((r) => r.entra.some(([id]) => id === c.da)).length >= 2)); ok("colheita não se vende a comerciante", !Object.keys(ITEM_TPL).some((id) => CULTURAS.some((c) => c.da === id)));
// ---- plantar, regar, colher, com o relógio na mão
const novo = (nome: string, nv = 30) => { const d = newCharacter(nome, "guerreiro"); d.level = nv; d.gold = 1e6; const ch = new Character(d); ch.learn(); ch.recompute(); d.hp = ch.stats.hpMax; return ch; };
{ const ch = novo("Ana"), t0 = 1e12; ch.d.terra = terraNova(); ok("com mato não planta", !planta(ch, 0, "trigo", t0).ok); ch.d.terra.covas = [null, null, null, null];
  ok("nível alto não planta", !planta(ch, 0, "milho", t0).ok); const g = ch.d.gold; ok("planta e paga", planta(ch, 0, "trigo", t0).ok && ch.d.gold === g - 4); ok("cova ocupada", !planta(ch, 0, "trigo", t0).ok);
  const c = ch.d.terra.covas[0]!; ok("pede água", querAgua(c, t0)); ok("rega uma vez por metade", rega(ch.d.terra, 0, t0).ok && !rega(ch.d.terra, 0, t0 + 1000).ok); ok("segunda metade pede de novo", querAgua(c, t0 + 1.2 * HORA) && rega(ch.d.terra, 0, t0 + 1.2 * HORA).ok);
  ok("cedo não colhe", !colhe(ch, 0, t0 + 1.9 * HORA).ok && ch.d.terra.covas[0]); const r = colhe(ch, 0, t0 + 2 * HORA); ok("colhe o dobro", r.ok && tem(ch, "trigo-cru") === 8 && !ch.d.terra.covas[0]); ok("ganha Plantio", (ch.d.of?.plantio?.[0] ?? 1) > 1);
  planta(ch, 1, "trigo", t0); ok("sem regar rende a metade, e nunca morre", pronta(ch.d.terra.covas[1]!, t0 + 900 * HORA) && rendeCova(ch.d.terra.covas[1]!) === 4 && cresceu(ch.d.terra.covas[1]!, t0 + 900 * HORA) === 1); ok("depois de pronta não rega", !rega(ch.d.terra, 1, t0 + 3 * HORA).ok);
  ch.d.terra.covas[1] = null; ch.d.of!.plantio = [20, 0]; planta(ch, 1, "erva-baixo", t0); colhe(ch, 1, t0 + 6 * HORA); ok("canteiro de ervas dá folha, raiz e flor", tem(ch, "folha-baixo") === 4 && tem(ch, "raiz-baixo") === 1 && tem(ch, "flor-baixo") === 1); }
// árvore de fruta: a primeira demora, depois dá de novo no mesmo pé, cinco vezes ao todo
{ const ch = novo("Nina"); ch.d.terra = { ...terraNova(), covas: [null, null, null, null] }; ch.d.of = { ...ch.d.of, plantio: [30, 0] }; let t = 1e12; ok("planta a macieira", planta(ch, 0, "pomo", t).ok); ok("antes das 12 horas não dá fruta", !colhe(ch, 0, t + 11.9 * HORA).ok); t += 12 * HORA; ok("dá a primeira", colhe(ch, 0, t).ok && ch.d.terra.covas[0]?.v === 1 && tem(ch, "pomo-baixo") === 4);
  for (let k = 2; k <= 5; k++) { ok(`antes de 8 horas não dá a ${k}ª`, !colhe(ch, 0, t + 7.9 * HORA).ok); t += 8 * HORA; ok(`dá a ${k}ª`, colhe(ch, 0, t).ok); } ok("depois da quinta a cova fica livre", ch.d.terra.covas[0] === null && tem(ch, "pomo-baixo") === 20); }
// ---- no servidor
const L = new Luta(new Chao()), aberto = new Set<string>();
const quem = (id: string, a: string): Quem => { const J = L.jog.get(id)!, t = L.terraEm(id); return { ch: J.ch, W: J.W, cofre: { inv: [], gold: 0 } as never, rng: new Rng(1), onde: () => L.mapa(id)!, perto: () => false, terra: t && { dono: t.ch, meu: t.meu, andar: t.andar, x: t.x, z: t.z }, ...(a.startsWith("terra") && { viagem: { vai: (d) => (!d ? L.vaiPraTerra(id, id) : aberto.has(d) ? L.vaiPraTerra(id, d) : "fechado"), sai: () => L.deixa(id), lista: () => [] } }) }; };
const faz = (id: string, a: string, ...l: unknown[]) => fazAcao(quem(id, a), a, l), corre = (s: number) => { for (let i = 0; i < s * 20; i++) { for (const J of L.jog.values()) if (J.dorme) L.quer(J.id, { k: "tudo" }); L.passa(0.05); } };
const entra = (id: string, nv: number, x = PORTAO_TERRA.x, z = PORTAO_TERRA.z + 2) => { const ch = novo(id, nv); ch.d.onde = [x, z, 0] as never; const J = L.entra(id, ch); J.dorme = 0; J.W.moveTo(x, z); return J; };
const a = entra("Ana", 12), b = entra("Beto", 9), onde = (id: string) => { const m = L.jog.get(id)!.W.me; return FLOORS[floorAt(m.x, m.z)]?.id ?? "rua"; }, poe = (id: string, x: number, z: number, andar = 0) => L.jog.get(id)!.W.moveTo(F[andar].ox + x, F[andar].oz + z);
ok("a porteira ocupa o chão", temPedra(PORTAO_TERRA.x, PORTAO_TERRA.z)); ok("abaixo do 10 não entra", !faz("Beto", "terraVai", null).ok);
{ a.W.moveTo(60, 380); ok("de longe não entra", !faz("Ana", "terraVai", null).ok); a.W.moveTo(PEDRAS[0].x + 1, PEDRAS[0].z + 1); a.W.combatT = 5; ok("em luta não entra", !faz("Ana", "terraVai", null).ok); a.W.combatT = 0; }
const volta = [a.W.me.x, a.W.me.z].join(); ok("entra pela Pedra de Retorno", faz("Ana", "terraVai", null).ok && onde("Ana") === "terreno-1"); corre(0.3); ok("chega no quintal", a.W.me.x - F[0].ox === CHEGA_T[0]);
ok("o terreno vem tomado de mato", a.ch.d.terra!.covas.length === 4 && a.ch.d.terra!.covas.every((c) => c?.c === "mato")); ok("de longe não limpa", !faz("Ana", "terraLimpa", 1).ok); poe("Ana", 27, 24); ok("limpa as quatro", [0, 1, 2, 3].every((i) => faz("Ana", "terraLimpa", i).ok)); ok("limpar duas vezes não vale", !faz("Ana", "terraLimpa", 0).ok);
ok("planta", faz("Ana", "terraPlanta", 0, "trigo").ok); ok("cova que não existe", !faz("Ana", "terraPlanta", 9, "trigo").ok && !faz("Ana", "terraPlanta", 1, "constructor").ok && !faz("Ana", "terraPlanta", -1, "trigo").ok && !faz("Ana", "terraPlanta", "0", "trigo").ok);
// visita
L.jog.get("Beto")!.W.moveTo(PORTAO_TERRA.x, PORTAO_TERRA.z + 2); const voltaB = [b.W.me.x, b.W.me.z].join(); ok("fechado, ninguém entra", !faz("Beto", "terraVai", "Ana").ok); aberto.add("Ana"); ok("aberto, a visita entra (mesmo abaixo do 10)", faz("Beto", "terraVai", "Ana").ok && L.copiaDe("Beto") === L.copiaDe("Ana")); corre(0.2);
poe("Beto", 26, 23); ok("visita rega", faz("Beto", "terraRega", 0).ok && a.ch.d.terra!.covas[0]!.r === 1); a.ch.d.terra!.covas[0]!.t -= 3 * HORA; ok("visita não colhe, não planta, não constrói", !faz("Beto", "terraColhe", 0).ok && !faz("Beto", "terraPlanta", 1, "trigo").ok && !faz("Beto", "terraMelhora", "poco").ok && !faz("Beto", "terraLimpa", 1).ok);
poe("Beto", 29, 18, 1); ok("visita não mexe no baú nem cozinha", !faz("Beto", "ouro", "casa", 5).ok && !faz("Beto", "receita", "casa", "caldo-p", 1).ok);
poe("Ana", 27, 23); ok("a dona colhe", faz("Ana", "terraColhe", 0).ok && tem(a.ch, "trigo-cru") === 6); ok("colher duas vezes não vale", !faz("Ana", "terraColhe", 0).ok && tem(a.ch, "trigo-cru") === 6);
// construir e usar
for (const k of ["minerio-cru", "haste-cru", "madeira-cru", "lingote-cru", "lenha-cru", "raiz-cru", "haste-baixo", "lingote-baixo", "tecido-cru", "raiz-baixo", "peixe-cru"]) poeSaco(a.ch, k, 200);
ok("sem moinho não mói", !faz("Ana", "receita", "casa", "farinha-cru", 1).ok); ok("constrói", ["moinho", "poco", "covas", "casa"].every((k) => faz("Ana", "terraMelhora", k).ok) && a.ch.d.terra!.covas.length === 6 && casaN(a.ch.d.terra!) === 2); ok("as covas pedem a casa", faz("Ana", "terraMelhora", "covas").ok && !faz("Ana", "terraMelhora", "covas").ok && a.ch.d.terra!.covas.length === 9); ok("obra que não existe", !faz("Ana", "terraMelhora", "castelo").ok && !faz("Ana", "terraMelhora", "moinho").ok);
poe("Ana", 32, 17); ok("no moinho, trigo vira farinha", faz("Ana", "receita", "casa", "farinha-cru", 2).ok && tem(a.ch, "farinha-cru") === 4); ok("mas não cozinha ali", !faz("Ana", "receita", "casa", "caldo-p", 1).ok); poe("Ana", 19, 18, 1); ok("no fogão de casa, cozinha", faz("Ana", "receita", "casa", "caldo-p", 1).ok); ok("sem mesa não costura", !faz("Ana", "receita", "casa", "curtido-cru", 1).ok); poe("Ana", 28, 18, 1); ok("o baú abre o armazém", faz("Ana", "ouro", "casa", 10).ok);
poe("Ana", 22, 17); for (const i of [0, 1, 2]) a.ch.d.terra!.covas[i] = { c: "trigo", t: Date.now(), r: 0 }; ok("o poço rega tudo", faz("Ana", "terraRega", null).n === 3);
// o que a tela recebe, a saída e a queda
const vista = () => (L as unknown as { terraVista(j: unknown): { meu: boolean; nome: string } | null }).terraVista; ok("cada um vê de quem é", vista().call(L, L.jog.get("Ana"))!.meu === true && vista().call(L, L.jog.get("Beto"))!.meu === false);
poe("Beto", SAIDA_T[0], SAIDA_T[1]); corre(0.3); ok("a porteira leva de volta pro lugar certo", onde("Beto") === "rua" && [b.W.me.x, b.W.me.z].join() === voltaB); ok("dentro de casa não sai sozinho", (poe("Ana", 23, 24, 1), corre(0.3), onde("Ana") === "terreno-2"));
faz("Beto", "terraVai", "Ana"); corre(0.1); L.sai("Ana"); ok("sai do jogo guardando a rua", a.ch.d.onde!.slice(0, 2).join() === volta); corre(0.3); ok("dona saiu, visita volta", onde("Beto") === "rua"); const a2 = L.entra("Ana", a.ch); corre(0.2); ok("voltou a tempo, está em casa", onde("Ana") === "terreno-2" && a2.ch.d.terra!.covas.length === 9);
ok("sair pelo botão", faz("Ana", "terraSai").ok && onde("Ana") === "rua" && [L.jog.get("Ana")!.W.me.x, L.jog.get("Ana")!.W.me.z].join() === volta); ok("fora dele, nada de terreno", !faz("Ana", "terraSai").ok && !faz("Ana", "terraPlanta", 3, "trigo").ok && !faz("Ana", "receita", "casa", "caldo-p", 1).ok);
if (falhas.length) { console.log("FALHOU:\n  " + falhas.join("\n  ")); process.exit(1); }
console.log(`Terreno próprio: ${provas} provas passaram.`); process.exit(0);

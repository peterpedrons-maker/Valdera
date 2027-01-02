import * as admA from "../src/sim/ajustes";
import * as admP from "../src/sim/data/people";
import { ZONAS as admZ } from "../src/sim/data/lugares";
import { MONSTERS as admM } from "../src/sim/data/monsters";
import { VERSOES as admV, comVer as admC } from "../src/sim/data/versoes";
import { SKILL as admS } from "../src/sim/data/skills";
import { alvoDe as admD, areasDaMissao as admR } from "../src/sim/data/objetivo";
import { FANTASIAS, presenteDe } from "../src/sim/data/fantasias";
import { trocaVeste } from "../src/sim/troca-armas";
import { PRATOS, chanceMao, comMao } from "../src/sim/data/cozinha";
import assert from "node:assert/strict";
import { MARTELO, ORDEM_G, desmancha, desmonta, rendeDe, soltas } from "../src/sim/desmanche";
import { CONQUISTAS, OURO_C, abateu, abre, cumpriu, premia, semeia, tituloDe } from "../src/sim/conquistas";
import { Character, newCharacter } from "../src/sim/character";
import { ACCS, ACC_MAX, accId, accVer, tierOf } from "../src/sim/data/extras";
import { PASSA_PERDE, REFINE_MAX, REFINE_PISO, achadoOf, bencaosPra, chanceRefino, custoPassa, extraRefino, fallTo, impedePassar, passaReforco, refine, reliquiaDe, stoneOf } from "../src/sim/craft";
import { EQUIP_TPLS, ITEM_TPL, tpl } from "../src/sim/data/items";
import { conjuntoDe } from "../src/sim/data/conjuntos";
import { MONSTERS } from "../src/sim/data/monsters";
import { ZONAS } from "../src/sim/data/lugares";
import { ACOES, precoCompra, precoVenda } from "../src/sim/acoes";
import { PEOPLE } from "../src/sim/data/people";
import { DA_CLASSE, atrasadas, chanceMaestria, completa, fabrica, makeEquip, modValue, rollDrops, rollGrade } from "../src/sim/loot";
import { trocaArmas } from "../src/sim/troca-armas";
import { Rng } from "../src/sim/rng";
import atlas from "../src/atlas.json";
import { VAULT_H, VAULT_W, arruma as arrumaCofre, deposit, lote, withdraw, type Vault } from "../src/sim/vault";
import { achadoDe, ehEquip, faz as fazObra, ferrLv, ferrsDe, ferrsNaLoja, gasta, largaFerr, migraCozinha, migraFerr, pegaFerr, poeSaco, quanto, rende, tem } from "../src/sim/coleta";
import { COLETAS, FERRAMENTA, GRAUS, NIVEL_T, OFICIOS, OFICIO_MAX, RECEITAS, RECURSO, REGIOES, XP_T, chanceAchado, tempoColeta, xpOficio, type OficioId } from "../src/sim/data/oficios";
import { GRADES, GRADE_BONUS, corItem, itemStats, nomeItem } from "../src/sim/stats";
import type { Grade, ItemInstance } from "../src/sim/types";

// Item vale o que a raridade dele diz? (npm run itens, e em todo build). REGRAS.md, seção 12.
const rng = new Rng(11); let n = 0;
const ok = (nome: string, f: () => void) => { try { f(), n++; } catch (e) { console.error(`FALHOU: ${nome}\n${e instanceof Error ? e.message : e}`), process.exit(1); } };

ok("todo item sorteado tem a quantidade de bônus da raridade, sem repetir", () => {
  const visto: Partial<Record<Grade, Set<number>>> = {};
  for (const t of EQUIP_TPLS) for (let i = 0; i < 120; i++) {
    const it = makeEquip(t.id, t.slot!, t.level, rng, "u" + i, true), [a, b] = GRADE_BONUS[it.grade!], q = it.mods!.length;
    assert.ok(q >= a && q <= b, `${t.id} ${it.grade}: ${q} bônus`); assert.equal(new Set(it.mods!.map((m) => m.stat)).size, q, `${t.id}: bônus repetido`); (visto[it.grade!] ??= new Set()).add(q);
  }
  for (const g of ["encantado", "raro", "heroico", "lendario"] as Grade[]) assert.deepEqual([...visto[g]!].sort(), [...new Set(GRADE_BONUS[g])].sort(), g);
});
ok("feito à mão também", () => { for (const t of Object.values(ITEM_TPL).filter((q) => q.fonte === "feito" && q.slot).slice(0, 60)) for (let i = 0; i < 40; i++) { const it = fabrica(t.id, 40, rng, "f" + i, "x"), [a, b] = GRADE_BONUS[it.grade!]; assert.ok(it.mods!.length >= a && it.mods!.length <= b); } });
ok("o bônus do Lendário vai de 5 a 7% no nível 20, e só às vezes perde do Heroico", () => {
  const l = Array.from({ length: 20000 }, () => modValue("atkPct", "lendario", 20, rng)), h = Array.from({ length: 20000 }, () => modValue("atkPct", "heroico", 20, rng));
  assert.ok(Math.min(...l) === 5 && Math.max(...l) === 7, `${Math.min(...l)} a ${Math.max(...l)}`); const pior = l.filter((v, i) => v < h[i]).length / l.length, igual = l.filter((v, i) => v === h[i]).length / l.length;
  assert.ok(pior > 0.02 && pior < 0.12, `perde ${(pior * 100).toFixed(1)}%`); console.log(`Um bônus Lendário contra um Heroico do mesmo nível: pior em ${(pior * 100).toFixed(1)}%, igual em ${(igual * 100).toFixed(1)}%`);
});
ok("raridade maior ganha da menor, no mesmo nível, quase sempre", () => {
  const forca = (it: ItemInstance, A: number) => { const s = itemStats(it); return (A + (s.matk ?? 0)) * (1 + (s.atkPct ?? 0) / 100) * (1 + ((5 + (s.critRate ?? 0)) / 100) * ((50 + (s.critDmg ?? 0)) / 100)) * (1 + (s.atkSpd ?? 0) / 100) * (1 + (s.pen ?? 0) * 0.004); };
  for (const [id, L] of [["cajado-bronze", 10], ["cajado-ferro", 20], ["cajado-damasco", 50]] as const) {
    const F = Object.fromEntries(GRADES.map((g) => [g, [] as number[]])) as Record<Grade, number[]>;
    for (let i = 0; i < 90000; i++) { const it = makeEquip(id, "weapon", L, rng, "x", i % 2 === 0); F[it.grade!].push(forca(it, L * 6 + 30)); }
    const med = (g: Grade) => F[g].slice().sort((a, b) => a - b)[F[g].length >> 1], ganha = (a: Grade, b: Grade) => { const m = Math.min(F[a].length, F[b].length); let k = 0; for (let i = 0; i < m; i++) k += F[a][i] > F[b][i] ? 1 : 0; return k / m; };
    const e = [ganha("encantado", "raro"), ganha("raro", "heroico"), ganha("heroico", "lendario"), ganha("raro", "lendario")];
    console.log(`nível ${L}: ${GRADES.slice(1).map((g) => `${g} +${((med(g) / med("comum") - 1) * 100).toFixed(0)}%`).join(", ")} | o menor ganha: ${e.map((v) => (v * 100).toFixed(1) + "%").join(", ")}`);
    assert.ok(e.every((v) => v < 0.1) && e[3] < 0.01, "a raridade menor ganha demais");
  }
});
ok("item antigo ganha o que falta, sempre igual, e nunca perde", () => {
  for (const t of EQUIP_TPLS) for (const g of GRADES) for (let k = 0; k < 3; k++) {
    const antes = makeEquip(t.id, t.slot!, t.level, rng, `v${k}`, true).mods!.slice(0, k), it: ItemInstance = { uid: "a" + k, tpl: t.id, qty: 1, grade: g, mods: structuredClone(antes), refine: 3, sockets: 1 }, outro = structuredClone(it);
    completa(it), completa(outro); assert.deepEqual(it, outro); assert.deepEqual(it.mods!.slice(0, antes.length), antes); assert.ok(it.mods!.length >= GRADE_BONUS[g][0]); assert.equal(new Set(it.mods!.map((m) => m.stat)).size, it.mods!.length); assert.equal(it.refine, 3);
    const de = structuredClone(it); assert.equal(completa(it), false); assert.deepEqual(it, de);
  }
});
ok("passar o reforço: perde dois, cobra, e não aceita atalho", () => {
  const ch = new Character(newCharacter("Prova", "mago")), poe = (id: string, refine: number) => { const it: ItemInstance = { uid: ch.uid(), tpl: id, qty: 1, grade: "raro", mods: [], sockets: 0, refine }; assert.equal(ch.pickUp(it), 0); return ch.find(it.uid)!; };
  const velho = poe("cajado-bronze", 6), novo = poe("cajado-ferro", 0), longe = poe("cajado-aco", 0), elmo = Object.values(EQUIP_TPLS).find((t) => t.slot === "head" && t.level === 10)!, chapeu = poe(elmo.id, 0);
  assert.match(impedePassar(ch, velho, longe)!, /10 níveis/); assert.match(impedePassar(ch, velho, chapeu)!, /mesmo lugar/); assert.match(impedePassar(ch, velho, velho)!, /mesmo lugar/); assert.match(impedePassar(ch, velho, novo)!, /Pedras/);
  const c = custoPassa(velho, novo); ch.pickUp({ uid: ch.uid(), tpl: stoneOf(novo), qty: c.stones }), (ch.d.gold = c.gold - 1); assert.match(impedePassar(ch, velho, novo)!, /Ouro/); assert.equal(passaReforco(ch, velho.uid, novo.uid).ok, false); assert.equal(velho.refine, 6);
  ch.d.gold = c.gold; assert.ok(passaReforco(ch, velho.uid, novo.uid).ok); assert.equal(novo.refine, 6 - PASSA_PERDE); assert.equal(velho.refine, 0); assert.equal(ch.d.gold, 0); assert.equal(ch.count(stoneOf(novo)), 0); assert.equal(passaReforco(ch, novo.uid, velho.uid).ok, false);
  assert.ok(tpl(novo.tpl).level > tpl(velho.tpl).level);
});
ok("reforço: fácil até o +5, cada vez pior, e quem chega ao +10 não desce dele", () => {
  assert.equal(REFINE_MAX, 15); for (let r = 0; r < REFINE_MAX; r++) { assert.ok(!r || chanceRefino(r) <= chanceRefino(r - 1)); assert.ok(chanceRefino(r) > 0 && fallTo(r) <= r && (r < REFINE_PISO || fallTo(r) === REFINE_PISO)); assert.equal(bencaosPra(r) > 0, fallTo(r) < r); }
  assert.ok(chanceRefino(4) >= 75 && chanceRefino(14) === 1 && chanceRefino(14, { precise: true, oil: true }) < 1.5);
  const ch = new Character(newCharacter("Prova", "mago")), it: ItemInstance = { uid: ch.uid(), tpl: "cajado-damasco", qty: 1, grade: "lendario", mods: [], sockets: 0, refine: 0 }; ch.pickUp(it); const a = ch.find(it.uid)!, tem = ch.count.bind(ch), come = ch.consume.bind(ch); let bencaos = 0;
  ch.count = () => 999; ch.consume = ((id: string, q: number) => { if (id.startsWith("bencao")) bencaos += q; }) as never; const media = (bless: boolean, ate: number, vezes: number) => { let t = 0; for (let i = 0; i < vezes; i++) { a.refine = 0; let topo = 0; while (a.refine! < ate) { (ch.d.gold = 1e9), (ch.d.rec = { ...ch.d.rec, "cerne-topo": 99 }); const era = a.refine!; assert.ok(refine(ch, a.uid, { bless }, rng).ok); t++; topo = Math.max(topo, a.refine!); assert.ok(a.refine! >= fallTo(era) && a.refine! <= era + 1); if (bless) assert.ok(a.refine! >= era); if (topo >= REFINE_PISO) assert.ok(a.refine! >= REFINE_PISO); } } return t / vezes; };
  const m5 = media(false, 5, 400), m10 = media(true, 10, 400), m15 = media(true, 15, 120); console.log(`tentativas em média: +5 sem ajuda ${m5.toFixed(0)}, +10 com Bênção ${m10.toFixed(0)}, +15 com Bênção ${m15.toFixed(0)}`); assert.ok(m5 < 9 && m10 < 40 && m15 > 150 && m15 < 300 && bencaos > 0); ch.count = tem, ch.consume = come;
});
ok("do +7 em diante o reforço pede Núcleo, e do +13 também achado raro e Relíquia: só ouro não leva ninguém ao topo", () => {
  const ch = new Character(newCharacter("Prova", "guerreiro")), it: ItemInstance = { uid: ch.uid(), tpl: "montante-ferro", qty: 1, grade: "raro", mods: [], sockets: 0, refine: 0 }; ch.pickUp(it); const a = ch.find(it.uid)!, tem = (r: number) => ((a.refine = r), extraRefino(a));
  for (let r = 0; r < 6; r++) assert.deepEqual(tem(r), []); assert.deepEqual([6, 7, 8, 9, 10, 11].map((r) => tem(r)), [1, 1, 2, 2, 3, 3].map((n) => [["nucleo-medio", n]])); assert.deepEqual(tem(12), [["nucleo-medio", 3], ["cristal-raro-medio", 2], ["reliquia-medio", 1]]);
  ch.d.gold = 1e9; ch.pickUp({ uid: ch.uid(), tpl: "pedra-refino-medio", qty: 200 }); a.refine = 6; const n = refine(ch, a.uid, {}, rng); assert.ok(!n.ok && /Núcleo/.test(n.reason)); assert.equal(ch.d.gold, 1e9); assert.equal(ch.count("pedra-refino-medio"), 200);
  ch.pickUp({ uid: ch.uid(), tpl: "nucleo-medio", qty: 1 }); assert.ok(refine(ch, a.uid, {}, rng).ok); assert.equal(ch.count("nucleo-medio"), 0);
  // ninguém vende, nem o Núcleo nem o resto que o topo pede
  for (const [id, p] of Object.entries(PEOPLE)) for (const k of p.sells ?? []) assert.ok(!/^(nucleo|reliquia|cristal-raro|cerne|flor-rara|tendao-raro)-/.test(k), `${id} vende ${k}`);
  // cada tipo de peça pede o achado do ofício dela, e ele existe
  for (const t of EQUIP_TPLS) assert.ok(RECURSO[achadoOf({ uid: "x", tpl: t.id, qty: 1 })]?.achado, t.id);
  assert.deepEqual(["arco-aco", "chest-aco", "montante-damasco"].map((id) => achadoOf({ uid: "x", tpl: id, qty: 1 })), ["cerne-frio", "cristal-raro-frio", "cristal-raro-topo"]);
  // passar o reforço não é atalho: leva os Núcleos de todos os passos
  assert.deepEqual(custoPassa({ ...a, refine: 10 }, { ...a, uid: "z", refine: 0 }).mais, [["nucleo-medio", 2], ["reliquia-medio", 1]]);
});
ok("a pedra é do material inteiro, e custa o combinado no balcão", () => {
  const faixa = new Map<string, Set<string>>(); for (const t of EQUIP_TPLS) if (t.faixa) (faixa.get(t.faixa) ?? faixa.set(t.faixa, new Set()).get(t.faixa)!).add(tierOf(t.level)); for (const [f, s] of faixa) assert.equal(s.size, 1, `${f} usa mais de uma pedra`);
  assert.deepEqual(["Enferrujado", "Bronze", "Ferro", "Aço", "Aço Temperado", "Aço Damasco"].map((f) => [...faixa.get(f)!][0]), ["baixo", "baixo", "medio", "medio", "alto", "alto"]); assert.deepEqual(["baixo", "medio", "alto"].map((t) => precoCompra(`pedra-refino-${t}`, "nilo")), [40, 90, 140]);
  assert.deepEqual(["p", "m", "r", "g", "f"].map((t) => precoCompra(`pocao-mana-${t}`, "nilo")), [8, 25, 50, 85, 120]); for (const p of Object.values(PEOPLE)) for (const id of p.sells ?? []) assert.ok(precoCompra(id, Object.keys(PEOPLE).find((k) => PEOPLE[k] === p)!) > precoVenda({ uid: "x", tpl: id, qty: 1 }), `${id}: comprar e revender dá lucro`);
  for (const t of Object.values(ITEM_TPL)) assert.ok(!/\((Baixo|Médio|Alto)\)/.test(t.name), t.name);
});
ok("Núcleo e acessório: raros, caem em todo mapa e masmorra, mais em masmorra e de chefe", () => {
  const conta = (q: (typeof MONSTERS)[string], L: number, dentro: boolean, N = 120000) => { let n = 0, a = 0; for (let i = 0; i < N; i++) for (const d of rollDrops(q, L, L, "mago", rng, () => "u", 1, [], undefined, dentro)) if (d.kind === "item") (n += +d.item.tpl.startsWith("nucleo-")), (a += +(tpl(d.item.tpl).kind === "acc")); return [(n * 100) / N, (a * 100) / N]; };
  const comum = MONSTERS["piqueiro"], chefe = MONSTERS["tomas"], r = [conta(comum, 38, false), conta(comum, 38, true), conta(chefe, 40, true, 12000)]; console.log("  por abate (núcleo, acessório): mapa " + r[0].map((v) => v.toFixed(2) + "%").join(", ") + " | masmorra " + r[1].map((v) => v.toFixed(2) + "%").join(", ") + " | chefe " + r[2].map((v) => v.toFixed(1) + "%").join(", "));
  const perto = (v: number, alvo: number) => assert.ok(Math.abs(v - alvo) < alvo * 0.35, `${v} longe de ${alvo}`); perto(r[0][0], 0.1), perto(r[1][0], 0.3), perto(r[2][0], 10), perto(r[0][1], 0.05), perto(r[1][1], 0.2), perto(r[2][1], 8);
  for (const L of [10, 20, 30, 40, 50]) { const v = accVer(L), nv = tpl(accId(ACCS[0].id, v)).level; assert.ok(Math.abs(nv - L) <= 4, `do nível ${L} cai acessório ${nv}`); } for (const c of ACCS) for (let n = 1; n <= ACC_MAX; n++) { const x = tpl(accId(c.id, n)), y = tpl(accId(c.id, n - 1)); assert.ok(x.level > y.level && Object.keys(x.base!).every((k) => x.base![k as "atk"]! > y.base![k as "atk"]!), x.name); }
});
ok("passar o reforço alto custa pedra, ouro e Relíquia", () => {
  const de: ItemInstance = { uid: "a", tpl: "cajado-temperado", qty: 1, refine: 15 }, para: ItemInstance = { uid: "b", tpl: "cajado-damasco", qty: 1, refine: 0 }, c = custoPassa(de, para); assert.deepEqual([c.r, c.reliquias], [12, 5]); assert.ok(c.stones > 60 && c.gold > 80000 && reliquiaDe(para) === "reliquia-alto"); assert.equal(custoPassa({ ...de, refine: 10 }, para).r, 8);
});
// ------------------------------------------------------------------ materiais em seis graus (OFICIOS.md)
const novoCh = () => { const c = new Character(newCharacter("Prova", "guerreiro")); c.d.gold = 1e7; return c; };
ok("material mais alto serve no lugar do mais baixo, e nunca o contrário", () => {
  for (const id of Object.keys(RECURSO).filter((k) => RECURSO[k].of !== "plantio")) { const g = RECURSO[id].tier, k = id.slice(0, id.lastIndexOf("-")); for (const o of GRAUS) { const c = novoCh(); poeSaco(c, `${k}-${o}`, 10); assert.equal(quanto(c, id) > 0, GRAUS.indexOf(o) >= GRAUS.indexOf(g), `${k}: ${o} no lugar de ${g}`); } }
  const c = novoCh(); poeSaco(c, "minerio-baixo", 3), poeSaco(c, "minerio-topo", 5), gasta(c, "minerio-baixo", 5); assert.deepEqual([tem(c, "minerio-baixo"), tem(c, "minerio-topo")], [0, 3], "gasta o barato primeiro");
});
ok("todo grau de todo ofício: tem lugar pra coletar, tem desenho, e a ferramenta pede o grau de baixo", () => {
  for (const of of COLETAS) {
    assert.equal(FERRAMENTA[of].length, 6, of);
    GRAUS.forEach((g, i) => {
      assert.ok(of === "couro" || REGIOES.some((r) => r.of === of && r.tier === g), `${of}: nenhum lugar dá ${g}`); assert.ok(atlas.itens.map[`ferr-${of}-${i + 1}` as keyof typeof atlas.itens.map] !== undefined, `ferr-${of}-${i + 1} sem desenho`);
      for (const [id] of FERRAMENTA[of][i].custa) assert.equal(RECURSO[id].tier, GRAUS[i - 1], `ferramenta ${i + 1} de ${of} pede ${id}`);
    });
  }
  for (const id of Object.keys(RECURSO)) assert.ok(atlas.itens.map[id as keyof typeof atlas.itens.map] !== undefined, `${id} sem desenho`);
});
ok("cada mapa dá o material da faixa dele (peixe, não: água funda só há em dois mapas)", () => { const g = new Map<string, Set<number>>(); for (const r of REGIOES) if (r.of !== "pesca" && r.mapa !== undefined) (g.get(r.mapa) ?? g.set(r.mapa, new Set()).get(r.mapa)!).add(GRAUS.indexOf(r.tier)); for (const [m, s] of g) assert.ok(Math.max(...s) - Math.min(...s) <= 1, `${m} mistura ${[...s]}`); });
ok("o refino em cadeia não come o próprio produto, e do ferro em diante leva o de baixo", () => {
  const r = RECEITAS.find((q) => q.sai[0] === "lingote-baixo")!; assert.ok(r.entra.some(([id]) => id === "lingote-cru")); const c = novoCh(); poeSaco(c, "minerio-baixo", 30), poeSaco(c, "carvao-baixo", 9), poeSaco(c, "lingote-baixo", 9); assert.equal(rende(c, r), 0); poeSaco(c, "lingote-cru", 2); assert.equal(rende(c, r), 2);
});
ok("a Cozinha saiu da Pesca: quem já cozinhava começa com o maior nível entre Pesca e Ervas, uma vez só, e ninguém perde nada", () => {
  const de = (of: object) => { const d = novoCh().d; delete d.cozV; d.of = of as never; migraCozinha(d); return d; };
  const a = de({ pesca: [33, 50], ervas: [12, 9] }); assert.deepEqual(a.of!.cozinha, [33, 50]); assert.deepEqual(a.of!.pesca, [33, 50]); a.of!.pesca = [60, 0], migraCozinha(a); assert.deepEqual(a.of!.cozinha, [33, 50], "copiou de novo");
  assert.deepEqual(de({ pesca: [5, 0], ervas: [41, 7] }).of!.cozinha, [41, 7]); assert.equal(de({}).of!.cozinha, undefined);
  assert.ok(RECEITAS.every((r) => (r.em === "cozinha" || r.em === "moinho") === (r.of === "cozinha")), "prato de outro ofício");
});
ok("ferramenta: o ferreiro só mostra o que o nível do ofício liberou; comprar não apaga a antiga nem traz a seguinte; cada uma se joga fora sozinha", () => {
  const c = novoCh(), loja = (of: "mineracao" | "pesca") => ferrsNaLoja(c, of).map((q) => q.n); c.d.ferr = {}, (c.d.gold = 1e6); assert.deepEqual(loja("mineracao"), [1]);
  assert.ok(pegaFerr(c, "mineracao").ok); assert.deepEqual(loja("mineracao"), [], "comprou a primeira e a segunda já apareceu"); assert.ok(!pegaFerr(c, "mineracao").ok); assert.ok(!pegaFerr(c, "mineracao", 1).ok, "vendeu a mesma duas vezes");
  for (const g of GRAUS) for (const k of ["lingote", "haste", "cristal-raro"]) poeSaco(c, `${k}-${g}`, 500); (c.d.of ??= {}).mineracao = [9, 0]; assert.deepEqual(loja("mineracao"), []); c.d.of.mineracao = [10, 0]; assert.deepEqual(loja("mineracao"), [2]); assert.deepEqual(loja("pesca"), [1], "um ofício liberou o outro");
  assert.ok(pegaFerr(c, "mineracao", 2).ok); assert.deepEqual(ferrsDe(c, "mineracao"), [2, 1]); assert.equal(ferrLv(c, "mineracao"), 2); assert.ok(!pegaFerr(c, "mineracao", 3).ok, "comprou sem nível");
  assert.ok(largaFerr(c, "mineracao", 1)); assert.deepEqual(ferrsDe(c, "mineracao"), [2]); c.d.of.mineracao = [25, 0]; assert.deepEqual(loja("mineracao"), [3]); assert.ok(pegaFerr(c, "mineracao", 3).ok); assert.ok(largaFerr(c, "mineracao", 3)); assert.equal(ferrLv(c, "mineracao"), 2, "jogou a melhor fora e ficou sem nenhuma");
  assert.ok(largaFerr(c, "mineracao", 2)); assert.ok(!largaFerr(c, "mineracao", 2)); for (const ruim of [0, 7, NaN, 1.5]) assert.ok(!largaFerr(c, "mineracao", ruim) && !pegaFerr(c, "mineracao", ruim).ok); assert.equal(ferrLv(c, "mineracao"), 0); assert.deepEqual(c.d.of.mineracao, [25, 0], "perdeu o ofício junto"); assert.deepEqual(loja("mineracao"), [1, 2, 3], "sem nenhuma, escolhe entre as liberadas");
});
ok("armazém: 324 espaços; o que já estava guardado não sai do lugar; guarda e tira várias de uma vez, sem sumir nem dobrar nada, mesmo cheio", () => {
  assert.equal(VAULT_W * VAULT_H, 324); const c = novoCh(), conta = (l: { item: { tpl: string; qty: number } }[]) => l.reduce((m, e) => m.set(e.item.tpl, (m.get(e.item.tpl) ?? 0) + e.item.qty), new Map<string, number>()), soma = () => JSON.stringify([...conta([...c.d.inv, ...v.inv])].sort());
  const v: Vault = { inv: [{ x: 8, y: 4, item: { uid: "a1", tpl: "pocao-vida-p", qty: 3 } }], gold: 0, seq: 2 }; c.d.inv = []; const peca = (i: number) => ({ uid: "p" + i, tpl: "montante-ferro", qty: 1, grade: "comum" as const, mods: [], sockets: 0, refine: 0 }), tplP = Object.values(ITEM_TPL).find((t) => t.slot === "weapon")!.id;
  for (let i = 0; i < 120; i++) c.d.inv.push({ x: i % 6, y: Math.floor(i / 6), item: { ...peca(i), tpl: tplP } }); c.d.inv.push({ x: 0, y: 30, item: { uid: "k", tpl: "pocao-vida-p", qty: 20 } }); const era = soma();
  const r = lote(deposit, v, c, [...c.d.inv.map((e) => e.item.uid), "p3", "naoexiste"]); assert.deepEqual(r, { n: 121, erro: null }); assert.equal(c.d.inv.length, 0); assert.equal(soma(), era); const velho = v.inv.find((e) => e.item.tpl === "pocao-vida-p")!; assert.deepEqual([velho.x, velho.y], [8, 4], "mexeu no que já estava guardado"); assert.equal(new Set(v.inv.map((e) => e.item.uid)).size, v.inv.length, "número repetido");
  assert.ok(v.inv.every((e) => v.inv.filter((o) => o.x === e.x && o.y === e.y).length === 1 && e.x < VAULT_W && e.y < VAULT_H), "duas coisas no mesmo espaço"); const t = lote(withdraw, v, c, v.inv.map((e) => e.item.uid)); assert.equal(t.n, 121); assert.equal(v.inv.length, 0); assert.equal(soma(), era);
  // cheio: vai o que cabe, e o resto fica onde estava
  for (let i = 0; i < 320; i++) v.inv.push({ x: i % 9, y: Math.floor(i / 9), item: { ...peca(1000 + i), uid: "z" + i, tpl: tplP } }); const antes = soma(), q = lote(deposit, v, c, c.d.inv.map((e) => e.item.uid)); assert.equal(v.inv.length, 324); assert.equal(q.erro, "O armazém está cheio."); assert.equal(q.n, 4); assert.equal(soma(), antes); arrumaCofre(v); assert.equal(soma(), antes, "organizar perdeu coisa"); assert.equal(v.inv.length, 324);
});
const adm = { ...admA, ...admP, ZONAS: admZ, MONSTERS: admM, VERSOES: admV, comVer: admC, SKILL: admS, alvoDe: admD, areasDaMissao: admR };
ok("modo admin: missão, loja, lugar, nome e texto mudam na hora, valem de verdade, e voltam idênticos; nada deixa missão sem ter onde cumprir", () => {
  const G = { q: adm.QUESTS, p: adm.PEOPLE, z: adm.ZONAS, m: adm.MONSTERS, v: adm.VERSOES, s: adm.SKILL, i: ITEM_TPL }, ordena = (o: unknown): unknown => (Array.isArray(o) ? o.map(ordena) : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, ordena(v)])) : o), foto = () => JSON.stringify(ordena(G)), igual = (o: string, diz: string) => { const a = foto(); if (a === o) return; let i = 0; while (a[i] === o[i]) i++; assert.fail(`${diz}: ${a.slice(Math.max(0, i - 120), i + 80)} ||| ${o.slice(Math.max(0, i - 20), i + 80)}`); }, zero = foto(), A = adm.ajusta, sim = (k: string, v: string | number | null) => assert.equal(A(k, v), null, `${k} = ${v}`), nao = (k: string, v: unknown) => assert.ok(A(k, v as never), `aceitou ${k} = ${v}`), Q = (id: string) => adm.QUESTS.find((q) => q.id === id)!;
  // todo campo de toda missão se lê, e gravar o mesmo valor não muda nada
  let campos = 0; for (const q of adm.QUESTS) { const l = ["title", "nv", "ask", "wait", "thanks", "off", ...(q.partes ? q.partes.flatMap((_, i) => [`xp-${i}`, `gold-${i}`, `item-${i}`]) : ["xp", "gold", "item"]), ...(q.partes || q.passos ? [] : ["n"]), ...(adm.simples(q) ? ["alvo"] : []), ...(q.passos ?? []).flatMap((p, i) => (p.k === "mata" ? [] : [`diz-${i}`]))]; for (const c of l) { const k = `q/${q.id}/${c}`; assert.ok(adm.vale(k), `${k} não dá pra mudar`); const o = adm.original(k); assert.notEqual(o, undefined, k); campos++; if (c === "alvo" && !adm.alvos().some((e) => e.v === o)) continue; sim(k, o as string); } }
  assert.equal(foto(), zero); assert.deepEqual(adm.mudados(), {}); assert.ok(campos > 1500, `${campos} campos`);
  // o alvo trocado conta, o antigo não; o mapa marca o lugar novo
  const lobos = Q("lobos"), era = [lobos.monster, lobos.ver]; sim("q/lobos/alvo", "urso@1"); sim("q/lobos/n", 3); sim("q/lobos/xp", 777); sim("q/lobos/item", "pocao-vida-p|9"); sim("q/lobos/title", "Ursos <b>velhos</b>"); assert.equal(lobos.title, "Ursos b velhos /b"); const f = { lobos: { n: 0, done: false } }; assert.ok(!adm.contaNa(lobos, f.lobos, "lobo", 0)); assert.ok(!adm.contaNa(lobos, f.lobos, "urso", 0), "contou a versão errada"); for (let i = 0; i < 3; i++) assert.ok(adm.contaNa(lobos, f.lobos, "urso", 1)); assert.equal(adm.estadoDe(lobos, f), "ready"); assert.deepEqual(adm.pagaDe(lobos, f), { xp: 777, gold: lobos.gold, itens: [["pocao-vida-p", 9]] }); assert.match(adm.alvoDe(lobos), /Urso Velho/); assert.ok(Object.keys(adm.ZONAS).some((m) => adm.areasDaMissao(lobos, m as never).length));
  for (const [k, v] of [["q/lobos/alvo", "dragao-inventado@0"], ["q/lobos/alvo", "lobo@9"], ["q/lobos/n", 0], ["q/lobos/n", "5"], ["q/lobos/title", ""], ["q/lobos/title", "x".repeat(61)], ["q/lobos/item", "nada|1"], ["q/lobos/item", "pocao-vida-p|0"], ["q/lobos/item", "pocao-vida-p"], ["q/lobos/monster", "urso"], ["q/lobos/partes", "x"], ["q/naoexiste/xp", 1], ["q/lobos/__proto__", "x"], ["q/lobos/xp-0", 5]] as [string, unknown][]) nao(k, v);
  sim("q/lobos/alvo", null); assert.deepEqual([lobos.monster, lobos.ver], era);
  // desligada: some pra quem não tem, e quem tem termina
  const d = adm.donoDe(lobos), so = (id: string, mais: object = {}) => { const r: Record<string, { n: number; done: boolean }> = {}; for (const q of adm.cadeia(adm.PEOPLE[d])) if (q.id !== id) r[q.id] = { n: q.n, done: true }; return { ...r, ...mais }; }; assert.equal(adm.missaoDe(d, so("lobos"), "x")!.id, "lobos"); sim("q/lobos/off", 1); assert.notEqual(adm.missaoDe(d, so("lobos"), "x")?.id, "lobos"); assert.equal(adm.missaoDe(d, so("lobos", { lobos: { n: 1, done: false } }), "x")!.id, "lobos"); sim("q/lobos/off", 0);
  // masmorra: cada chefe com o prêmio dele, e a soma acompanha
  const mas = adm.QUESTS.find((q) => q.partes)!; sim(`q/${mas.id}/xp-0`, 5); assert.equal(mas.xp, mas.partes!.reduce((t, p) => t + p.xp, 0)); nao(`q/${mas.id}/xp`, 5); nao(`q/${mas.id}/n`, 5);
  // missão criada: aparece por último, conta, paga, muda e some
  const nova = { dono: d, title: "Ordem do dono", alvo: "javali@0", n: 2, nv: 5, xp: 100, gold: 50, item: "", ask: "Dois javalis.", wait: "", thanks: "Valeu." }; for (const [k, v] of [["dono", "ninguem"], ["alvo", "x@0"], ["n", 1.5], ["title", ""], ["nv", 99], ["xp", -1]] as [string, unknown][]) nao("n/abc", JSON.stringify({ ...nova, [k]: v })); nao("n/abc", "{"); nao("n/A-C", JSON.stringify(nova)); sim("n/abc", JSON.stringify(nova));
  const tudo = so("adm-abc"); const m1 = adm.missaoDe(d, tudo, "x")!; assert.equal(m1.id, "adm-abc"); assert.equal(adm.donoDe(m1), d); assert.ok(adm.contaNa(m1, { n: 0, done: false }, "javali", 0)); sim("n/abc", JSON.stringify({ ...nova, n: 7, item: "capa-guardiao|1" })); assert.equal(Q("adm-abc"), m1, "trocou de objeto"); assert.equal(m1.n, 7); assert.equal(adm.QUESTS.filter((q) => q.id === "adm-abc").length, 1);
  // loja, fala, nome, lugar
  const loja = Object.keys(adm.PEOPLE).find((k) => (adm.PEOPLE[k].sells?.length ?? 0) > 2)!, l0 = adm.PEOPLE[loja].sells!; sim(`p/${loja}/sells`, [...l0.slice(1), "capa-guardiao"].filter((x, i, l) => l.indexOf(x) === i).join()); assert.ok(!adm.PEOPLE[loja].sells!.includes(l0[0])); nao(`p/${loja}/sells`, "nada"); nao(`p/${loja}/sells`, `${l0[0]},${l0[0]}`); sim(`p/${loja}/sells`, ""); assert.ok(adm.vale(`p/${loja}/sells`), "esvaziou a loja e não dá pra encher de novo"); sim(`p/${loja}/preco`, 2); sim(`p/${d}/hello`, "Oi."); sim("v/lobo/1", "Lobão"); assert.equal(adm.comVer("lobo", 1).name, "Lobão"); nao("t/lobo/name", "x"); sim("t/aranha-mae/name", "Aranhona"); sim("t/lobo/speed", 5); assert.equal(adm.comVer("lobo", 1).speed, 5, "a versão ficou com a velocidade velha"); sim("h/bola/desc", "Faz bum {p}."); sim("i/pocao-vida-p/name", "Poçãozinha"); nao("t/lobo/cd0", 29);
  const z = adm.ZONAS.vale.find((q) => q.spot && !q.feroz)!, kz = `z/${z.spot!.id}`; sim(`${kz}/respawn`, 99); assert.equal(z.respawn, 99); nao(`${kz}/nv0`, 98); nao(`${kz}/quem`, "aranha-mae*1"); nao(`${kz}/quem`, "lobo*9"); sim(`${kz}/quem`, "lobo*2,raposa*1"); assert.deepEqual(z.mix, [["lobo", 2], ["raposa", 1]]);
  // tirar de todo lugar o bicho que uma missão pede: o último não deixa
  let barrou = false; for (const q of Object.values(adm.ZONAS).flat()) if (q.spot && !q.feroz && (q.mix ? q.mix.some(([i]) => i === "javali") : q.monster === "javali")) { const e = A(`z/${q.spot.id}/quem`, "lobo*1"); if (e) barrou = /ficaria sem/.test(e); } assert.ok(barrou, "deixou a missão sem ter onde cumprir");
  // fecha e abre o servidor: a mesma coisa. E voltar tudo devolve cada tabela igualzinha
  const lista = adm.mudados(), cheio = foto(); adm.ajustaTudo({}); igual(zero, "não voltou igual"); assert.deepEqual(adm.mudados(), {}); adm.ajustaTudo(JSON.parse(JSON.stringify(lista))); assert.deepEqual(adm.mudados(), lista); assert.equal(foto().length, cheio.length); adm.ajustaTudo({}); assert.equal(foto(), zero); console.log(`  modo admin: ${campos} campos de ${adm.QUESTS.length} missões`);
});
ok("as ferramentas antigas passam pro grau que já cortavam, uma vez só", () => { const d = novoCh().d; delete d.ferrV; d.ferr = { mineracao: 1, lenhador: 2, pesca: 3 }; migraFerr(d), migraFerr(d); assert.deepEqual(d.ferr, { mineracao: 2, lenhador: 3, pesca: 5 }); });
{ // ritmo: só coletando, com 4 s de caminhada por corte, sempre no melhor grau que o ofício libera
  let t = 0; const l: string[] = []; for (let nv = 1; nv < OFICIO_MAX; nv++) { const i = GRAUS.filter((g) => NIVEL_T[g] <= nv).length, g = GRAUS[i - 1], a = chanceAchado(nv, i); t += (xpOficio(nv) / (XP_T[g] * (1 + 3 * a))) * (tempoColeta(nv, i) + 4); if ([10, 20, 30, 40, 50, 60, 80, 100].includes(nv + 1)) l.push(`${nv + 1} em ${(t / 3600).toFixed(1)} h`); }
  console.log(`Ofício, só coletando: ${l.join(", ")}`);
}
ok("queda: por monstro morto, o comum dobra, o encantado e o raro sobem, o heroico desce e o lendário fica; e a peça feita à mão rende mais que a mesma caída", () => {
  const r = new Rng(77), N = 4e5, n: Record<string, number> = {}; for (let i = 0; i < N * 2.94; i++) { const g = rollGrade(r); n[g] = (n[g] ?? 0) + 1; }
  for (const [g, antes, k] of [["comum", 60, 3.4], ["encantado", 25, 2.8], ["raro", 10, 1.6], ["heroico", 4, 0.85], ["lendario", 1, 1]] as [string, number, number][]) assert.ok(Math.abs((100 * n[g]) / N / antes - k) < 0.06, `${g}: ${(100 * n[g]) / N / antes}`);
  const ch: Record<string, number> = {}; for (let i = 0; i < N * 3; i++) { const g = rollGrade(r, true); ch[g] = (ch[g] ?? 0) + 1; } assert.ok(Math.abs((100 * ch.lendario) / N / 8 - 1) < 0.06 && (100 * ch.heroico) / N < 32 && (100 * ch.raro) / N > 80, JSON.stringify(ch));
  assert.ok(true);
});
ok("peça feita à mão: o nome é o da linha dela (de Aprendiz a de Grão-Mestre), com a raridade na frente, e a cor é a da raridade", () => {
  const id = Object.values(ITEM_TPL).find((t) => t.name === "Montante de Mestre")!.id, it = (grade: Grade) => ({ tpl: id, grade, mae: { stat: "atk" as const, value: 9, grade: "lendario" as Grade } });
  assert.equal(nomeItem(it("lendario")), "[Lendário] Montante de Mestre"); assert.equal(nomeItem(it("raro")), "[Raro] Montante de Mestre");
  assert.equal(corItem(it("lendario")), "#ffa53a"); assert.equal(corItem(it("heroico")), "#c070ff"); assert.equal(corItem(it("raro")), "#4aa8ff");
});
ok("maestria: toda peça feita à mão tem uma, a peça antiga ganha a verde uma vez só, e ofício e capricho melhoram sem nunca passar do limite", () => {
  const r = new Rng(5), t = Object.values(ITEM_TPL).filter((q) => q.fonte === "feito" && q.slot), soma = (l: ItemInstance[], g: Grade) => l.filter((it) => it.mae!.grade === g).length / l.length; assert.ok(t.length > 100);
  for (const q of t) { const it = fabrica(q.id, 5, r, "u", "x"); assert.ok(it.mae && it.mae.value > 0, q.id); const v = structuredClone(it); delete v.mae; const sem = (itemStats(v) as Record<string, number>)[it.mae.stat] ?? 0; assert.ok(Math.abs((itemStats(it) as Record<string, number>)[it.mae.stat] - sem - it.mae.value) < 1e-6); assert.ok(completa(v) && v.mae!.grade === "encantado"); const m = JSON.stringify(v); assert.ok(!completa(v) && JSON.stringify(v) === m); }
  const faz = (f: number, c: number) => Array.from({ length: 20000 }, () => fabrica(t[0].id, f, r, "u", "x", c)); const novato = faz(0, 0), mestre = faz(25, 0), fino = faz(25, 3);
  for (const g of ["heroico", "lendario"] as Grade[]) assert.ok(soma(novato, g) < soma(mestre, g) && soma(mestre, g) < soma(fino, g), g); assert.ok(soma(fino, "lendario") < 0.06 && soma(novato, "encantado") > 0.7);
  for (let f = 0; f <= 100; f += 5) for (let c = 0; c < 4; c++) { const k = chanceMaestria(f, c); assert.ok(Object.values(k).every((v) => v >= 0) && Math.abs(Object.values(k).reduce((a, b) => a + b, 0) - 100) < 0.2); }
});
ok("capricho gasta o achado raro, e sem ele a peça não sai", () => {
  const ch = new Character(newCharacter("Prova", "guerreiro")), rc = RECEITAS.find((q) => ehEquip(q) && achadoDe(q))!, a = achadoDe(rc)!, ja = rc.entra.find(([k]) => k === a)?.[1] ?? 0; ch.d.of = { [rc.of]: [60, 0] } as never; ch.d.gold = 1e6; ch.d.rec = {};
  const enche = () => { for (const [k, n] of rc.entra) RECURSO[k] ? poeSaco(ch, k, n) : ch.pickUp({ uid: ch.uid(), tpl: k, qty: n }); }; enche(); const antes = JSON.stringify(ch.d.rec); assert.equal(fazObra(ch, rc, 1, new Rng(1), 2).ok, false); assert.equal(JSON.stringify(ch.d.rec), antes, "gastou sem fazer"); poeSaco(ch, a, 3); const f = fazObra(ch, rc, 1, new Rng(1), 2); assert.ok(f.ok, JSON.stringify(f)); assert.equal(tem(ch, a), 0); void ja;
});
ok("o conjunto segue o nível do inimigo: ele é boa parte do que cai, dá pra vestir ali, e as seis peças saem no mesmo lugar", () => {
  const r = new Rng(3); let antes = "?", trocas = 0; for (let L = 1; L <= 50; L++) { const c = conjuntoDe(L); if (c !== antes) (antes = c), trocas++; const l = EQUIP_TPLS.filter((t) => (c ? t.set === c : t.level === 10 && !t.set && !t.fonte)); assert.ok(l.length && Math.min(...l.map((t) => t.level)) <= L + 3, `nível ${L}: ${c}`); } assert.ok(trocas >= 12);
  assert.ok(new Set([2, 8, 12, 15].map(conjuntoDe)).size === 4, "no primeiro mapa tem que mudar");
  for (const L of [3, 8, 12, 15, 18, 24, 31, 48]) for (const cls of ["ladino", "mago", "guerreiro"] as const) {
    const m = Object.values(MONSTERS).find((q) => !q.boss && !q.rare && !(q as { tesouro?: unknown }).tesouro && q.drops.equip > 0 && q.levels[0] <= L && q.levels[1] >= L)!, id = conjuntoDe(L), liso = (t: ReturnType<typeof tpl>) => (id ? t.set === id : t.level === 10 && !t.set && !t.fonte); let n = 0, s = 0; const pecas = new Set<string>();
    for (let i = 0; i < 25000; i++) for (const d of rollDrops(m, L, L, cls, r, () => "u")) if (d.kind === "item") { const t = tpl(d.item.tpl); if (!t.slot || t.kind === "acc") continue; n++; if (liso(t)) { s++; if (!t.classes || t.classes.includes(cls)) pecas.add(t.slot); } }
    assert.ok(n > 500 && s / n > 0.37, `nível ${L} ${cls}: ${s} de ${n}`); assert.ok(pecas.size >= 6, `nível ${L} ${cls}: só ${[...pecas]}`);
  }
});
ok("quem ficou pra trás se veste: no 20 com roupa de 10, umas dezenas de abates trocam tudo; e vender o que cai não vira chuva de ouro", () => {
  const r = new Rng(8), m = Object.values(MONSTERS).find((q) => !q.boss && !q.rare && !(q as { tesouro?: unknown }).tesouro && q.drops.equip >= 0.06 && q.levels[0] <= 20 && q.levels[1] >= 20)!;
  for (const cls of ["ladino", "mago", "paladino", "guerreiro"] as const) { const T: number[] = []; for (let k = 0; k < 60; k++) { const eq: Record<string, ItemInstance> = {}; let n = 0; while (atrasadas(eq, 20, 20, cls).length && n < 3000) { n++; for (const d of rollDrops(m, 20, 20, cls, r, () => "u", 1, atrasadas(eq, 20, 20, cls), DA_CLASSE.so)) if (d.kind === "item") { const t = tpl(d.item.tpl); if (t.slot && t.kind !== "acc" && t.level <= 20 && (!t.classes || t.classes.includes(cls)) && t.level > (eq[t.slot] ? tpl(eq[t.slot].tpl).level : 0)) eq[t.slot] = d.item; } } T.push(n); } const meio = T.sort((a, b) => a - b)[30]; assert.ok(meio < 110, `${cls}: ${meio} abates`); console.log(`  ${cls} se veste em ${meio} abates (9 em 10 pessoas, até ${T[53]})`); }
  let venda = 0, velha = 0, moeda = 0; const V: Record<string, number> = { comum: 1, encantado: 1.6, raro: 2.6, heroico: 4.5, lendario: 9 }, W: Record<string, number> = { comum: 3.4, encantado: 2.8, raro: 1.6, heroico: 0.85, lendario: 1 };
  for (let i = 0; i < 60000; i++) for (const d of rollDrops(m, 20, 20, "ladino", r, () => "u")) d.kind === "gold" ? (moeda += d.amount) : d.item.grade && tpl(d.item.tpl).kind !== "acc" && ((venda += precoVenda(d.item)), (velha += (tpl(d.item.tpl).price * V[d.item.grade]) / W[d.item.grade])); console.log(`  por abate no 20: ${(moeda / 60000).toFixed(0)} em moeda, ${(venda / 60000).toFixed(0)} vendendo as peças (antes ${(velha / 60000).toFixed(0)})`); assert.ok(venda / velha < 1.35, `vender rende ${venda / velha} vezes`);
  assert.equal(precoVenda({ uid: "a", tpl: "pocao-vida-m", qty: 1 }), Math.round(tpl("pocao-vida-m").price), "poção não perde preço");
});
ok("economia: o ouro da caça vale bem mais que vender o que cai (metade do que era em 31/12/2026), em todo nível, e a loja acompanha o que se ganha", () => {
  const r = new Rng(31), por: [number, number, number][] = [];
  for (const L of [12, 20, 30, 40, 48]) {
    const ms = Object.values(ZONAS).flat().map((z) => MONSTERS[z.monster]).filter((q) => q && !q.boss && !q.rare && q.levels[0] <= L && q.levels[1] >= L - 2); assert.ok(ms.length, `ninguém no ${L}`); let moeda = 0, venda = 0; const N = 30000;
    for (let i = 0; i < N; i++) for (const d of rollDrops(ms[i % ms.length], L, L, "mago", r, () => "u")) d.kind === "gold" ? (moeda += d.amount) : d.item.grade && tpl(d.item.tpl).kind !== "acc" && (venda += precoVenda(d.item));
    moeda /= N, venda /= N, por.push([L, moeda, venda]); assert.ok(moeda / venda > 1.25 && moeda / venda < 4, `nível ${L}: ${moeda.toFixed(0)} em moeda, ${venda.toFixed(0)} vendendo`);
    const pot = precoCompra(`pocao-vida-${L >= 42 ? "f" : L >= 28 ? "g" : L >= 18 ? "r" : "m"}`, "berta") / (moeda + venda); assert.ok(pot > 0.2 && pot < 0.9, `nível ${L}: poção custa ${pot.toFixed(2)} abates`);
  }
  console.log("  por abate (moeda + venda):", por.map(([L, a, b]) => `${L}: ${a.toFixed(0)} + ${b.toFixed(0)}`).join(", "));
  for (const p of Object.values(PEOPLE)) for (const id of p.sells ?? []) assert.ok(precoCompra(id, "berta") * (p.preco ?? 1) > precoVenda({ uid: "a", tpl: id, qty: 1 }), `${id}: compra barato e vende caro`);
});
ok("desmanche: toda peça vira alguma coisa que existe, mais raro rende mais, e nunca devolve o que custou fazer", () => {
  const peca = (id: string, g: Grade, refine = 0): ItemInstance => ({ uid: "d", tpl: id, qty: 1, grade: g, mods: [], sockets: 0, refine }), total = (it: ItemInstance) => rendeDe(it).certo.reduce((q, [, k]) => q + k, 0) + (rendeDe(it).achado?.[1] ?? 0);
  for (const t of Object.values(ITEM_TPL).filter((q) => desmonta(peca(q.id, "raro")))) { let antes = 0; for (const g of ORDEM_G) { const { certo, achado } = rendeDe(peca(t.id, g)); assert.ok(certo.length > 0, t.id); for (const [id, k] of [...certo, ...(achado ? [achado] : [])]) assert.ok((RECURSO[id] || ITEM_TPL[id]) && k > 0, `${t.id}: ${id}`); const v = total(peca(t.id, g)); assert.ok(v >= antes, `${t.id} ${g}`); antes = v; } }
  let feitas = 0; for (const rc of RECEITAS.filter(ehEquip)) for (const g of ORDEM_G) { feitas++; for (const [id, k] of rendeDe(peca(rc.sai[0], g)).certo) { const e = rc.entra.find(([q]) => q === id); if (e) assert.ok(k < e[1] || (k === 1 && e[1] === 1 && rc.entra.length > 1), `${rc.sai[0]} ${g}: devolve ${k} de ${e[1]} ${id}`); } } assert.ok(feitas > 200);
});
ok("martelo: cada peça gasta um uso, no ferreiro é de graça, e o que é especial fica fora do desmanchar tudo", () => {
  const ch = new Character(newCharacter("Prova", "ladino")), poe = (uid: string, x: Partial<ItemInstance> = {}) => ch.d.inv.push({ item: { uid, tpl: "feet-couro10", qty: 1, grade: "comum", mods: [], sockets: 0, refine: 0, ...x }, x: 0, y: 0 }); ch.d.inv = [];
  poe("a"), poe("b"), poe("c", { grade: "raro" }), poe("d", { por: "Zoio" }), poe("e", { refine: 3 }), poe("f", { chis: true }); ch.d.equip.feet = { uid: "g", tpl: "feet-couro10", qty: 1, grade: "comum", mods: [], sockets: 0, refine: 0 };
  assert.deepEqual(soltas(ch, "comum").map((i) => i.uid), ["a", "b"]); assert.deepEqual(soltas(ch, "raro").map((i) => i.uid), ["a", "b", "c"]);
  assert.equal(desmancha(ch, ["a"], false, new Rng(1)).ok, false); assert.equal(ch.d.inv.length, 6); assert.equal(desmancha(ch, ["g"], true, new Rng(1)).ok, false, "a que está no corpo não");
  ch.d.inv.push({ item: { uid: "m", tpl: MARTELO, qty: 1 }, x: 1, y: 1 }); const r = desmancha(ch, ["a", "b"], false, new Rng(1)); assert.ok(r.ok && r.n === 1, "um uso, uma peça"); assert.equal(ch.count(MARTELO), 0); assert.ok(ch.find("b"));
  for (const lixo of [null, undefined, 7, {}, "", "x".repeat(9000)]) assert.equal(ACOES.desmancha({ ch, W: { me: { dead: false } }, rng: new Rng(1), perto: () => true } as never, "bras", lixo).ok, false);
  const f = desmancha(ch, ["b", "b", "c"], true, new Rng(1)); assert.ok(f.ok && f.n === 2); assert.ok(Object.values(ch.d.rec!).reduce((q, k) => q + k, 0) > 2); assert.equal(ch.d.cont!["desfaz-100"], 3);
});
ok("tela de escolher personagem: quem guardou arma que mudou de nome aparece com a nova, e peça que não existe some sem derrubar a tela", () => {
  const q = (tpl: string) => ({ uid: "u", tpl, qty: 1, grade: "raro", mods: [], sockets: 0, refine: 3 }) as ItemInstance, v = (e: object) => trocaVeste(e as never) as Record<string, ItemInstance>;
  for (const f of ["ferro", "bronze", "aco", "cripta", "oficial"]) for (const [de, para] of [["daikatana", "alabarda"], ["espada", "maca"]]) { const eq = { weapon: q(`${de}-${f}`), chest: q("nao-existe") }, r = v(eq); assert.equal(r.weapon.tpl, `${para}-${f}`); assert.ok(!r.chest); assert.equal(eq.weapon.tpl, `${de}-${f}`, "mexeu no que está guardado"); }
  const r = v({ weapon: q("espada-ferro"), offhand: q("escudo-ferro") }); assert.ok(!r.offhand && r.weapon.tpl === "maca-ferro"); assert.equal(v({ offhand: q("escudo-ferro") }).weapon.tpl, "maca-ferro"); assert.deepEqual(v(undefined as never), {});
});
ok("conquistas: tudo que pedem existe, o prêmio sai uma vez só, o título só com ela feita, e o ouro é pouco", () => {
  assert.equal(new Set(CONQUISTAS.map((c) => c.id)).size, CONQUISTAS.length); const tt = CONQUISTAS.flatMap((c) => c.titulo ?? []); assert.equal(new Set(tt).size, tt.length); assert.ok(tt.every((t) => t.length <= 22), "título comprido demais pra linha do nome");
  for (const c of CONQUISTAS) for (const m of c.mata ?? []) assert.ok(MONSTERS[m], `${c.id}: ${m}`);
  const d = newCharacter("Prova", "mago"); d.level = 20; d.quests = { x: { n: 1, done: true } }; semeia(d); const ch = new Character(d); ch.d.inv = []; for (let i = 0; i < 100; i++) abateu(d, "lobo", false, false); abateu(d, "lobo-alfa", false, false);
  const c = (id: string) => CONQUISTAS.find((q) => q.id === id)!; assert.ok(cumpriu(d, c("lobos")) && cumpriu(d, c("chefe-lobo-alfa")) && !cumpriu(d, c("so-lobo-alfa"))); abateu(d, "lobo-alfa", true, false); assert.ok(cumpriu(d, c("so-lobo-alfa"))); abateu(d, "lobo", false, false); assert.equal(d.cont!.lobos, 100);
  const g0 = d.gold; assert.ok(premia(ch, "lobos").ok && !premia(ch, "lobos").ok && !premia(ch, "ursos").ok); assert.equal(d.gold - g0, OURO_C.bronze); assert.equal(d.inv[0].item.nv, 20); d.titulo = "lobos"; assert.equal(tituloDe(d), "Pele de Lobo");
  // tudo o que as conquistas dão, somado, é o ouro de uma noite de caça no 40
  const soma = CONQUISTAS.reduce((q, k) => q + OURO_C[k.bolsa], 0); assert.ok(soma < 70000, `${soma} de ouro ao todo`);
});
ok("bolsinha: em todo nível e classe vem coisa que existe e que dá pra vestir, e a melhor dá peça melhor", () => {
  const r = new Rng(12), raras: Record<string, number> = {};
  for (const b of ["bronze", "prata", "ouro"] as const) for (const cls of ["mago", "ladino", "guerreiro", "clerigo", "bardo", "cacador", "paladino", "barbaro"] as const) for (let nv = 1; nv <= 50; nv++) {
    const d = newCharacter("Prova", cls); d.level = nv; d.inv = []; const ch = new Character(d); for (let k = 0; k < 6; k++) { ch.d.inv = [{ item: { uid: "b", tpl: `bolsa-${b}`, qty: 1, nv: nv + 9 }, x: 0, y: 0 }]; const a = abre(ch, "b", r); assert.ok(a.ok); assert.ok(a.veio.length >= 1 && !ch.find("b"), `${b} ${nv}`); for (const i of a.veio) { const t = tpl(i.tpl); assert.ok(t.kind !== "potion" || t.level <= nv); if (t.slot) assert.ok(t.level <= nv && (!t.classes || t.classes.includes(cls)) && i.mods!.length >= GRADE_BONUS[i.grade!][0]), (raras[b] = (raras[b] ?? 0) + (ORDEM_G.indexOf(i.grade!) >= 2 ? 1 : 0)); } }
  }
  assert.ok(raras.bronze < raras.prata && raras.prata < raras.ouro, JSON.stringify(raras));
});
ok("cozinha: todo prato, petisco e tônico tem receita, desenho e conta certa, e o de mestre é o melhor", () => {
  const ids = new Set(PRATOS.map((q) => q.id)); assert.equal(ids.size, PRATOS.length); assert.equal(new Set(PRATOS.map((q) => q.name)).size, PRATOS.length, "nome repetido");
  for (const q of PRATOS) { const base = q.id.split("+")[0]; assert.ok(RECEITAS.some((r) => r.sai[0] === base), `${q.id} sem receita`); assert.ok(atlas.itens.map[q.icon as keyof typeof atlas.itens.map] !== undefined, `${q.id} sem desenho`); assert.ok(q.name.length <= 44 && !/undefined|NaN/.test(q.desc), q.id); }
  for (const r of RECEITAS.filter((q) => q.em === "cozinha" || q.grupo === "Tônicos")) { for (const [k] of r.entra) assert.ok(RECURSO[k], `${r.id}: ${k}`); assert.ok(r.sai[1] * precoVenda({ uid: "a", tpl: r.fino ? comMao(r.sai[0], 2) : r.sai[0], qty: 1 }) < r.ouro * 2.8, `${r.id}: cozinhar pra vender na loja dá ouro demais`); if (r.fino) for (const m of [1, 2]) { const v = (i: number) => { const { dur: _d, ...c } = tpl(comMao(r.sai[0], i)).comida!; return Object.values(c)[0] as number; }; assert.ok(v(m) > v(m - 1), r.id); } }
  // o que vale em média uma panelada na loja, contando a mão de quem tem ofício no topo, não passa do ouro que ela custa
  for (const r of RECEITAS.filter((q) => q.fino)) { const c = chanceMao(60), p = (i: number) => precoVenda({ uid: "a", tpl: comMao(r.sai[0], i), qty: 1 }); assert.ok((5 * (p(0) * c.simples + p(1) * c.caprichado + p(2) * c.mestre)) / 100 < r.ouro, `${r.id} vira máquina de ouro`); }
  for (let f = 0; f <= 100; f += 3) { const c = chanceMao(f); assert.ok(Math.abs(c.simples + c.caprichado + c.mestre - 100) <= 1 && c.simples >= 30, JSON.stringify(c)); }
});
ok("cozinhar: sai em lote, a mão melhora com o ofício, e o que se come faz efeito e acaba", () => {
  const ch = new Character(newCharacter("Prova", "mago")), rc = RECEITAS.find((q) => q.id === "caldo-m")!; ch.d.inv = []; ch.d.of = { cozinha: [60, 0] } as never; ch.d.gold = 1e6; for (const [k] of rc.entra) poeSaco(ch, k, 900); const r = fazObra(ch, rc, 40, new Rng(3)); assert.ok(r.ok); const n = [0, 1, 2].map((m) => ch.count(comMao("caldo-m", m))); assert.equal(n[0] + n[1] + n[2], 200); assert.ok(n[1] > 40 && n[2] > 10, n.join()); assert.equal(ch.d.cont!["prato-200"], 200);
  const v0 = ch.stats.hpMax, m0 = ch.stats.moveSpd; assert.ok(ch.come("caldo-m+2")); assert.ok(Math.abs(ch.stats.hpMax / v0 - 1.13) < 0.004, `${ch.stats.hpMax / v0}`); ch.pickUp({ uid: "p", tpl: "bolinho-g", qty: 1 }); assert.ok(ch.come("bolinho-g")); assert.equal(Math.round(ch.stats.moveSpd - m0), 8); assert.ok(ch.stats.hpMax > v0, "o petisco tirou o prato"); assert.deepEqual(ch.digere(601), ["bolinho-g"]); assert.deepEqual(ch.digere(1200), ["caldo-m+2"]); assert.equal(ch.stats.hpMax, v0);
});
ok("cada arma virou um item só, e ninguém perdeu nada na passagem", () => {
  const P = (tpl: string, o: Partial<ItemInstance> = {}): ItemInstance => ({ uid: tpl + Math.random(), tpl, qty: 1, grade: "raro", refine: 0, mods: [], ...o });
  const de = (cls: "paladino" | "guerreiro", lv: number, eq: Record<string, ItemInstance>, inv: ItemInstance[] = [], cheia = false) => { const d = newCharacter("Velho", cls); d.level = lv; d.equip = eq as never; d.inv = inv.map((item, i) => ({ item, x: i % 8, y: Math.floor(i / 8) })); if (cheia) d.inv = Array.from({ length: 320 }, (_, i) => ({ item: P("pocao-vida-p"), x: i % 8, y: Math.floor(i / 8) })); let u = 0; trocaArmas(d, () => "n" + u++); return d; };
  const a = de("paladino", 30, { weapon: P("espada-aco", { grade: "raro", refine: 7, engr: [] as never }), offhand: P("escudo-aco", { grade: "heroico", refine: 5, mods: [{ stat: "def", value: 9 }, { stat: "hpMax", value: 90 }, { stat: "block", value: 3 }] }) });
  assert.equal(a.equip.weapon!.tpl, "maca-aco"), assert.equal(a.equip.weapon!.refine, 7), assert.equal(a.equip.weapon!.grade, "heroico"), assert.equal(a.equip.weapon!.mods!.length, 3), assert.ok(!("offhand" in a.equip)), assert.ok(a.inv.some((q) => q.item.tpl.startsWith("pedra-refino")) && a.gold > 0, "o reforço da outra peça volta");
  const b = de("paladino", 30, { weapon: P("maca-ferro"), offhand: P("escudo-aco") }, [P("espada-bronze"), P("escudo-ferro")]); assert.ok(b.equip.weapon && b.inv.every((q) => ITEM_TPL[q.item.tpl]), "sobrou peça velha"); assert.equal(b.inv.filter((q) => q.item.tpl.startsWith("maca-")).length, 2);
  const c = de("paladino", 30, { weapon: P("marreta-aco"), offhand: P("escudo-aco") }, [], true); assert.ok(c.equip.weapon!.tpl === "marreta-aco" && c.espera?.length === 1, "escudo sem lugar espera");
  const e = de("guerreiro", 30, { weapon: P("daikatana-aco", { refine: 9 }) }); assert.ok(e.equip.weapon!.tpl === "alabarda-aco" && e.equip.weapon!.refine === 9);
  const f = JSON.stringify(a); trocaArmas(a, () => "z"); assert.equal(JSON.stringify(a), f, "a segunda vez não mexe em nada");
  // quem vestia a peça velha continua podendo vestir a nova: vale pra todo nível
  for (const t of Object.values(ITEM_TPL).filter((q) => q.slot === "weapon")) assert.ok(t.maos && t.weaponVisual, t.id);
  // o nome diz o que a mão esquerda segura, e o desenho é o mesmo (dono, 01/01/2027: "cuidado pra não confundir sineta e relicário")
  const NOME_ESQ: Record<string, [RegExp, number]> = { sineta: [/^Sineta e Livro/, 4], relicario: [/^Sineta e Relicário/, 6], varinha: [/Orbe/, 3], tomo: [/Tomo/, 5], lume: [/Lanterna/, 7], maca: [/Escudo/, 0], longa: [/Broquel/, 1] };
  for (const t of Object.values(ITEM_TPL).filter((q) => q.slot === "weapon")) { const k = NOME_ESQ[t.id.slice(0, t.id.indexOf("-"))]; if (k) assert.ok(k[0].test(t.name) && Math.floor((t.weaponVisual!.esq ?? 0) / 10000) === k[1], `${t.id}: ${t.name}, desenho ${t.weaponVisual!.esq}`); }
});
ok("fantasia: o presente sai uma vez, só no prazo, é do personagem pra sempre, e não mexe em atributo nenhum", () => {
  const ch = new Character(newCharacter("Noel", "mago")), q = { ch } as never, f = FANTASIAS[0], [de, ate] = f.presente!, força = JSON.stringify(ch.stats);
  assert.equal(presenteDe({}, de - 1), null); assert.equal(presenteDe({}, ate), null); assert.equal(presenteDe({}, de)?.id, f.id); assert.equal(presenteDe({ fants: [f.id] }, de), null);
  assert.ok(!ACOES.fantasia(q, f.id).ok, "vestiu sem ter"); const agora = Date.now; Date.now = () => de + 1000;
  try { for (const x of ["coroa", null, 3, {}]) assert.ok(!ACOES.presente(q, x).ok); assert.ok(ACOES.presente(q, f.id).ok); assert.ok(!ACOES.presente(q, f.id).ok, "pegou duas vezes"); } finally { Date.now = agora; }
  for (const x of ["coroa", 3, {}, "__proto__"]) assert.ok(!ACOES.fantasia(q, x).ok); assert.ok(ACOES.fantasia(q, f.id).ok); assert.equal(ch.d.fant, f.id); ch.recompute(); assert.equal(JSON.stringify(ch.stats), força);
  assert.ok(ACOES.fantasia(q, null).ok); assert.equal(ch.d.fant, null); assert.deepEqual(ch.d.fants, [f.id]);
});
console.log(`Itens conferidos: ${n} provas, ${EQUIP_TPLS.length} peças.`);

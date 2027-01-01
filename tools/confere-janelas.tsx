import { MOLDE, NOVAS_CLASSICAS, SUB_NV, ehClassica, precoSub } from "../src/sim/data/classico";
import { ATALHOS, lugarDe } from "../src/sim/character";
import { gunzipSync } from "node:zlib";
import { alvoDe, lugarDaMissao, objetivo, plural } from "../src/sim/data/objetivo";
import { VIAGEM } from "../src/sim/data/pedras";
import { mapaDe } from "../src/sim/data/passagens";
import { ZONAS } from "../src/sim/data/lugares";
import { Fantasias, Presente } from "../src/ui/Fantasias";
import { FANTASIAS } from "../src/sim/data/fantasias";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { CLASSES, attrCost } from "../src/sim/data/classes";
import { ITEM_TPL } from "../src/sim/data/items";
import { MONSTERS } from "../src/sim/data/monsters";
import { FLOORS } from "../src/sim/data/caves";
import { DIARIAS, PEOPLE, QUESTS, alvosDe, andaPasso, comeca, contaNa, donoDe, estadoDe, juntaMissoes, missaoDe, pagaDe, type Feitas } from "../src/sim/data/people";
import { xpToNext } from "../src/sim/progression";
import { premioDe } from "../src/sim/acoes";
import { Character } from "../src/sim/character";
import { PATHS, SKILL, classSkills } from "../src/sim/data/skills";
import { fighter } from "../src/sim/prova";
import type { ClassId } from "../src/sim/types";
import ATLAS from "../src/atlas.json";
import { atalhoAgora, colunasUsadas, esperaSoltar, medidas, paginas, usaCtrl, usadas, atalhoDe, deFabrica, doMouse, poeTecla, teclaDe, teclaLivre, voltaTeclas } from "../src/ui/atalhos";
import { cartaoDe, cartaoRec } from "../src/ui/Dicas";
import { fazAcao } from "../src/sim/acoes";
import { newCharacter } from "../src/sim/character";
import { Rng } from "../src/sim/rng";
import { LICOES, aprendeu, licaoAgora, nvMin } from "../src/sim/data/people";
import { SERV, fontesDe, quemFaz, usosDe } from "../src/sim/data/onde";
import { RECURSO } from "../src/sim/data/oficios";
import { rostoDe } from "../src/ui/kit";
import { Quests } from "../src/ui/Windows";
import { Skills } from "../src/ui/Skills";
import { DONS, donsDe, pontosDom } from "../src/sim/data/talentos";
import atlas from "../src/atlas.json";
import { Conquistas } from "../src/ui/Conquistas";
import { Faccao } from "../src/ui/Faccao";
import { Leilao } from "../src/ui/Leilao";
import { Masmorras } from "../src/ui/Masmorras";
import { Social, type Aba } from "../src/ui/Social";
import { ESPECIAIS } from "../src/sim/data/especiais";
import { MENU } from "../src/ui/Hud";
import { PAPEL_DE } from "../src/sim/social/regras";
import { Guerra } from "../src/sim/social/guerra";
import { REPUTACAO } from "../src/sim/faccoes";
import { Desmanche } from "../src/ui/Desmanche";
import { Counter, abasDe } from "../src/ui/Balcao";
import { precoCompra } from "../src/sim/acoes";
import { ItemInfo } from "../src/ui/Windows";
import { EQUIP_TPLS } from "../src/sim/data/items";
import { makeEquip } from "../src/sim/loot";
import { Rng } from "../src/sim/rng";
import { CONQUISTAS } from "../src/sim/conquistas";

// As janelas abrem com qualquer dado do jogo? (npm run janelas) Uma janela que quebrava ao desenhar derrubava a tela inteira: a missão do Varro, com
// prêmio "da sua classe", deixava tudo preto. Aqui cada missão é desenhada em cada classe, e cada habilidade em cada nível. Também: devolver pontos fecha a conta.
const CLS: ClassId[] = ["guerreiro", "paladino", "cacador", "barbaro", "mago", "clerigo", "bardo", "ladino"];
let n = 0;
// XP de missão cabe na curva: nenhuma vale mais que uma fatia do nível dela, e todas juntas são só um apoio: caçar é que sobe (perto de 10% da subida)
{ let soma = 0, tudo = 0; for (let i = 1; i < 50; i++) tudo += xpToNext(i); const UMA = QUESTS.flatMap((q) => (q.partes ? q.partes.map((e) => ({ ...e, dia: false, title: `${q.title}: ${e.monster}` })) : [q])); // a de masmorra se mede chefe a chefe
  for (const q of UMA) { const n = Math.min(49, q.nv), k = q.xp / xpToNext(n), [piso, teto] = q.dia ? [0.024, 0.075] : n <= 5 ? [0.09, 0.15] : n < 16 ? [0.075, 0.105] : [0.048, 0.085]; assert.ok(k >= piso && k <= teto, `"${q.title}" dá ${(k * 100).toFixed(0)}% do nível ${n}`); if (!q.dia) soma += q.xp; } for (let a = 1; a < 50; a += 5) { const l = UMA.filter((q) => !q.dia && Math.min(49, q.nv) >= a && Math.min(49, q.nv) < a + 5).reduce((x, q) => x + q.xp, 0), t = [0, 1, 2, 3, 4].reduce((x, i) => x + (a + i < 50 ? xpToNext(a + i) : 0), 0); assert.ok(l / t < 0.5, `do ${a} ao ${a + 4} as missões dão ${((l / t) * 100).toFixed(0)}%: caçar tem que ser o principal`); } assert.ok(soma / tudo < 0.38, `missões somam ${(100 * soma / tudo).toFixed(0)}% da subida`); }
// missão de masmorra: uma por masmorra, com todos os chefes; o prêmio é a soma, e nada se paga duas vezes nem se perde
{ const l = QUESTS.filter((q) => q.partes); assert.equal(l.length, 12); assert.equal(new Set(l.flatMap(alvosDe)).size, l.flatMap(alvosDe).length); assert.equal(new Set(QUESTS.map((q) => q.id)).size, QUESTS.length);
  for (const f of FLOORS) for (const z of f.zones as { boss?: boolean; mix?: [string, number][] }[]) if (z.boss && z.mix && /^(mina|celeiro|esconderijo|cripta|fortim|serraria|casulos|moinho|castelo|pedreira|pocos|forte)-/.test(f.id)) assert.ok(l.some((q) => alvosDe(q).includes(z.mix![0][0])), `${f.id}: ${z.mix[0][0]} sem missão`);
  for (const q of l) {
    assert.ok(PEOPLE[donoDe(q)], q.id); assert.equal(q.xp, q.partes!.reduce((t, e) => t + e.xp, 0)); assert.equal(q.n, q.partes!.length);
    const f: Feitas = { [q.id]: comeca(q, {}, () => false) }; for (const m of alvosDe(q)) assert.ok(contaNa(q, f[q.id], m)), assert.ok(!contaNa(q, f[q.id], m), "o mesmo chefe não conta duas vezes"); assert.equal(estadoDe(q, f), "ready"); assert.equal(missaoDe(donoDe(q), f, "hoje"), q, "pronta se entrega mesmo com outra na frente"); assert.equal(pagaDe(q, f).xp, q.xp);
    // quem entregou a primeira na forma antiga e estava com a segunda na mão, já feita
    const [a, b] = q.partes!, d = { quests: { [a.id]: { n: 1, done: true }, [b.id]: { n: 1, done: false } } as Feitas } as { quests: Feitas; missoesV?: number }; juntaMissoes(d); assert.deepEqual(d.quests[q.id].por, [a.monster, b.monster]); assert.equal(pagaDe(q, d.quests).xp, q.xp - a.xp); assert.ok(d.quests[a.id].done && !d.quests[b.id]);
    // quem já tinha feito tudo continua com tudo feito
    const e = { quests: Object.fromEntries(q.partes!.filter((k) => !k.id.startsWith("x-")).map((k) => [k.id, { n: 1, done: true }])) as Feitas }; juntaMissoes(e); assert.ok(e.quests[q.id].done);
  }
  const limpa = { quests: {} as Feitas }; juntaMissoes(limpa); assert.deepEqual(limpa.quests, {}); }
// trabalho do dia: só depois das únicas, uma vez por dia, e no seguinte volta
// a linha do objetivo: toda caçada tem um acampamento de verdade com a versão pedida, no nível dela, no mapa de quem pediu; e nenhum texto de missão fica comprido
{ const G = new Map((JSON.parse(gunzipSync(readFileSync("servidor/chao.gz")).toString()).gente as [string, number, number][]).map(([i, x, z]) => [i, { x, z }]));
  for (const q of QUESTS) { assert.ok(q.ask.length > 15 && q.ask.length < 230, `"${q.title}": pedido com ${q.ask.length} letras`); if (q.faz) continue; const de = G.get(donoDe(q))!, l = lugarDaMissao(q, de), t = objetivo(q, de); assert.ok(l && mapaDe(l.z) === mapaDe(de.z), `"${q.title}": sem lugar no mapa de quem pediu`); assert.ok(/^(Derrote|Entre) .+ de .+\.$|^(Derrote|Entre) .+ d[oa] .+\.$/.test(t), t);
    if (q.partes || q.passos || q.monster === "ratazana") continue; if (MONSTERS[q.monster].boss || MONSTERS[q.monster].rare) continue; const z = ZONAS[l.mapa].find((k) => k.x === l.x && k.z === l.z)!; assert.ok(z.levels[0] <= q.nv && q.nv <= z.levels[1], `"${q.title}" (nível ${q.nv}): o alvo mais perto é de nível ${z.levels}`); assert.ok(q.n === 1 || t.includes(plural(alvoDe(q))), t); }
  // as etapas: falar e investigar na ordem, o chefe quando cair, e quem já estava no meio da missão não perde nada
  const E = QUESTS.filter((q) => q.passos); assert.equal(E.length, 12); for (const q of E) { const f: Feitas = { [q.id]: comeca(q, {}, () => true) }, [a, b] = q.passos as unknown as [{ quem: string }, { pedra: string }]; assert.ok(G.has(a.quem) && mapaDe(G.get(a.quem)!.z) === mapaDe(G.get(donoDe(q))!.z) && a.quem !== donoDe(q), q.title); assert.ok(VIAGEM.some((p) => p.id === b.pedra && p.mapa === mapaDe(G.get(donoDe(q))!.z)), q.title);
    assert.equal(andaPasso(f, "vai", b.pedra).length, 0); assert.ok(contaNa(q, f[q.id], q.monster)); assert.ok(!contaNa(q, f[q.id], q.monster)); assert.equal(andaPasso(f, "fala", a.quem).length, 1); assert.equal(andaPasso(f, "fala", a.quem).length, 0); assert.equal(estadoDe(q, f), "wait"); assert.equal(andaPasso(f, "vai", b.pedra).length, 1); assert.equal(estadoDe(q, f), "ready");
    const v = { quests: { [q.id]: { n: 1, done: false } } as Feitas, missoesV: 1 }; juntaMissoes(v); assert.equal(estadoDe(q, v.quests), "ready"); const w = { quests: { [q.id]: { n: 0, done: false } } as Feitas, missoesV: 1 }; juntaMissoes(w); assert.equal(w.quests[q.id].n, 0); }
  // e só conta a versão pedida
  const lobo = QUESTS.find((q) => q.id === "lobos")!, s = { n: 0, done: false }; assert.ok(!contaNa(lobo, s, "lobo", 1) && contaNa(lobo, s, "lobo", 0)); }
for (const [npc, d] of Object.entries(DIARIAS)) { const f: Feitas = {}, unicas = QUESTS.filter((q) => !q.dia && donoDe(q) === npc); for (const q of unicas) { assert.equal(missaoDe(npc, f, "hoje"), q); f[q.id] = { n: q.n, done: true }; } assert.equal(missaoDe(npc, f, "hoje"), d); assert.equal(estadoDe(d, f), "offer"); f[d.id] = { n: d.n, done: true, em: "hoje" }; assert.equal(missaoDe(npc, f, "hoje"), undefined); assert.equal(missaoDe(npc, f, "amanhã"), d); assert.equal(estadoDe(d, f), "offer"); }
for (const q of QUESTS) { if (q.faz) continue; const id = rostoDe(MONSTERS[q.monster]); assert.ok(id in ATLAS.retratos.map || id in ATLAS.bichos.map, `"${q.title}": ${q.monster} sem retrato`); }
for (const cls of CLS) {
  const ch = new Character(fighter(cls, 40, false)), game = { ch } as never;
  for (const q of QUESTS) {
    const premios = pagaDe(q, {}).itens.map(([k]) => premioDe(k, cls));
    for (const p of premios) assert.ok(ITEM_TPL[p], `prêmio de "${q.title}" pra ${cls}: ${p}`);
    for (const [done, ready] of [[false, false], [false, true], [true, false]]) {
      const hud = { quests: [{ id: q.id, title: q.title, name: q.faz ? q.faz.txt : MONSTERS[q.monster].name, alvos: q.partes?.map((e) => ({ nome: MONSTERS[e.monster].name, ok: done })), giver: "Alguém", n: 0, need: q.n, done, ready, dia: !!q.dia, nv: q.nv }] } as never;
      const t = renderToStaticMarkup(<Quests game={game} hud={hud} />); assert.ok(t.includes(q.title.replace(/&/g, "&amp;")) && !t.includes("undefined"), q.id), assert.equal(t.includes("Cancelar missão"), !done, "só se cancela o que não foi concluído"), n++;
    }
  }
  for (const lv of [1, 4, 5, 20, 50]) { const c = new Character(fighter(cls, lv, false)); assert.ok(renderToStaticMarkup(<Skills game={{ ch: c } as never} hud={{ level: lv, sp: c.d.sp, bar: [] } as never} start={() => () => {}} place={() => {}} />).length > 500), n++; }
  // árvore: os dois caminhos, com passivas pela metade e no máximo; ninguém põe ponto onde não pode, e refazer devolve tudo
  // molde clássico: a base de todos, a subclasse escolhida e mais nada; trocar devolve os pontos e cobra; a ficha de antes fica guardada
  if (ehClassica(cls)) for (const via of PATHS[cls]!) for (const lv of [5, 14, 15, 22, 50]) {
    const c = new Character(fighter(cls, lv, false, { via: PATHS[cls]!.indexOf(via) })), M = MOLDE[cls]!, outra = PATHS[cls]!.find((q) => q.id !== via.id)!, soma = () => c.d.sp + Object.values(c.d.skills).reduce((a, b) => a + b - 1, 0);
    assert.equal(c.d.sub, lv >= SUB_NV ? via.id : null); assert.ok(M.base.every(([id, q]) => q > lv || c.skillLv(id) > 0)); assert.ok(M.sub[via.id]!.hab.every(([id, q]) => c.skillLv(id) > 0 === (q <= lv)), `${cls} ${via.id} ${lv}`); assert.ok(M.sub[outra.id]!.hab.every(([id]) => !c.skillLv(id)), "aprendeu da outra");
    assert.equal(soma(), lv - 1); assert.ok(c.poeDons({ [donsDe(cls)[0].id]: 1 }), "passiva de subclasse não aceita ponto"); assert.equal(Object.keys(c.d.dons ?? {}).length, lv >= 20 ? 2 : lv >= 15 ? 1 : 0);
    const abas = ["classe", "treino", "sub"].map((aba) => renderToStaticMarkup(<Skills abre={aba as never} game={{ ch: c } as never} hud={{ level: lv, sp: c.d.sp, bar: [] } as never} start={() => () => {}} place={() => {}} />)), t = abas.join(""); assert.ok(!/undefined|NaN/.test(t), `${cls} ${via.id} ${lv}`), n += 3;
    for (const [id] of [...M.base, ...M.sub[via.id]!.hab]) assert.ok(t.includes(SKILL[id].name), `não aparece: ${id}`); if (lv < SUB_NV) { assert.ok(c.poeSub(via.id)), assert.ok(t.includes("Abre no nível 15")); continue; }
    c.d.gold = 0; assert.ok(c.poeSub(outra.id), "trocou sem ouro"); assert.equal(c.poeSub("nada" as never), "Isso não existe."); c.d.gold = precoSub(lv); assert.equal(c.poeSub(outra.id), null); assert.equal(c.d.gold, 0); assert.equal(soma(), lv - 1); assert.ok(M.sub[via.id]!.hab.every(([id]) => !c.skillLv(id)) && c.d.bar.every((q) => !q?.startsWith("s:") || c.skillLv(q.slice(2)) > 0));
    const livre = new Character(fighter(cls, 3, false, { via: 0, livre: true, medio: true })); assert.ok([...M.base, ...M.sub[PATHS[cls]![0].id]!.hab].every(([id]) => livre.skillLv(id) > 0), "no teste, tudo aberto"); assert.equal(livre.poeSub(PATHS[cls]![1].id), null, "no teste, troca de graça");
    const velha = fighter(cls, 30, false); delete velha.molde; velha.sub = undefined, (velha.skills = { talho: 5, gancho: 7 }), (velha.sp = 3); const m = new Character(velha); assert.equal(m.d.antes!.skills.gancho, 7); assert.equal(m.d.sp, 29); assert.ok(!m.skillLv("gancho") && m.skillLv(M.base[0][0]) === 1); assert.equal(new Character(m.d).d.sp, 29, "devolve uma vez só");
  } else for (const via of PATHS[cls]!) for (const lv of [5, 10, 22, 50]) {
    const c = new Character(fighter(cls, lv, false, { via: PATHS[cls]!.indexOf(via) })); assert.ok(classSkills(cls).every((q) => q.soon || q.kind === "passive" || q.lv > lv || c.skillLv(q.id) > 0), `${cls} ${lv}: os dois caminhos chegam no mesmo nível`);
    for (const d of [...donsDe(cls), ...donsDe(cls), ...donsDe(cls)]) c.poeDons({ ...c.d.dons, [d.id]: (c.d.dons?.[d.id] ?? 0) + 1 });
    assert.equal(c.donsLivres, 0, `${cls} ${lv}: sobrou ponto de passiva`);
    const abas = ["classe", "treino", ...PATHS[cls]!.map((p) => p.id)].map((aba) => renderToStaticMarkup(<Skills abre={aba as never} game={{ ch: c } as never} hud={{ level: lv, sp: c.d.sp, bar: [] } as never} start={() => () => {}} place={() => {}} />)), t = abas.join(""); assert.ok(!/undefined|NaN/.test(t) && donsDe(cls).every((d) => t.includes(d.name)) && classSkills(cls).every((q) => q.soon || t.includes(q.name)), `${cls} ${via.id} ${lv}`), n += 4;
    for (const r of [{ "maestria-nada": 1 }, { [donsDe(cls)[3].id]: 1 }, Object.fromEntries(donsDe(cls).map((d) => [d.id, 3])), { [donsDe(cls)[0].id]: 4 }, { [donsDe(cls)[0].id]: -1 }, { constructor: 1 }, { [DONS.find((d) => d.cls !== cls)!.id]: 1 }] as Record<string, number>[]) assert.ok(c.poeDons(r), `passou: ${JSON.stringify(r)}`);
    c.refazHabilidades(), assert.ok(!c.d.dons && c.donsLivres === pontosDom(lv));
  }
  for (const q of NOVAS_CLASSICAS) assert.ok((atlas.golpes.map as Record<string, number>)[q.id] !== undefined, `sem ícone: ${q.id}`);
  for (const d of donsDe(cls)) assert.ok((atlas.golpes.map as Record<string, number>)[d.id] !== undefined, `sem ícone: ${d.id}`);
  for (const q of classSkills(cls)) assert.ok(q.soon || q.id === "montar" || (atlas.golpes.map as Record<string, number>)[q.id] !== undefined, `sem ícone: ${q.id}`);
  // leilão: comprar, com anúncio de item e de recurso, sem prazo nenhum escrito
  { const c = new Character(fighter(cls, 40, false)), it = Object.values(c.d.equip)[0]!, lotes = [{ id: 1, dono: "x", nome: "Zoio", cls: "ladino", nv: 22, item: it, qtd: 1, preco: 900 }, { id: 2, dono: "eu", nome: "Eu", rec: "minerio-cru", qtd: 40, preco: 7 }]; const g = { ch: c, pedeSocial() {}, social: { pregao: { rev: 1, lotes, gaveta: { ouro: 5, itens: [], rec: {}, livro: [] } } } } as never, h = { level: 40, gold: 1e5, talk: null, social: { eu: { id: "eu" } } } as never, t = renderToStaticMarkup(<Leilao game={g} hud={h} />); assert.ok(t.includes("Zoio") && !/undefined|NaN|horas|acabando/.test(t), t.slice(0, 200)), n++; }
  // facção: antes do nível, escolhendo, e dos dois lados com cada reputação, com e sem notícia da guerra
  { const G = new Guerra(); G.dono = { morro: "lioren", passo: "dravok" }, G.pontos = { morro: [3, 9] }, G.gente = [2, 1]; G.ontem = { lado: "dravok", terras: [1, 1], pagou: 900, gente: 1 }; G.soldo.set("eu", 50);
    for (const lado of [null, "dravok", "lioren"] as const) for (const level of [9, 16, 50]) for (const rep of [0, -30, -100, -250, -500]) for (const guerra of [null, G.vista("eu", 1e12, 4000), G.vista("x", 1e12, 0)]) { const g = { social: { guerra }, pedeSocial() {} } as never, h = { level, faccao: { lado, honra: level * 200, rep, chama: true, prot: 0, briga: 0 } } as never, t = renderToStaticMarkup(<Faccao game={g} hud={h} />); assert.ok(!/undefined|NaN/.test(t)), n++; assert.equal(t.includes("Lutar por Dravok"), !lado && level >= 16); if (lado) assert.ok(t.includes(REPUTACAO[[0, -30, -100, -250, -500].indexOf(rep)].nome)); } }
  { // Social e Masmorras: sozinho, em grupo de um a seis, líder ou não, na fila, na chamada e lá dentro
    const ch = new Character(fighter(cls, 40, false)), f = (i: number) => ({ id: "p" + i, nome: "Gente" + i, cls, nv: 40 - i * 4, papel: i ? (["suporte", "atacante"] as const)[i % 2] : PAPEL_DE[cls], online: i % 3 !== 2, visto: 1, mapa: "vale", lugar: "Tresvias", cidade: true, x: 0, z: 0, hp: i * 9, hpMax: 60, mp: 1, mpMax: i % 2 ? 1 : 50, equip: {} });
    const base = { eu: f(0), grupo: null, amigos: [], ignorados: [], guilda: null, convites: [], anuncios: [], troca: null, banca: null, sorteios: [], fila: null, chamada: null, dentro: null }, br = { forma: 1, campo: 1, c1: 1, c2: 2, simbolo: 3, cs: 4 }, membros = [0, 1, 2, 3, 4].map((i) => ({ id: "p" + i, cargo: (["mestre", "oficial", "veterano", "membro", "recruta"] as const)[i], doou: i, entrou: 0, pct: 5, f: f(i) }));
    const g = { ch, pedeSocial() {}, social: { rede: { veRanking: () => ({ gente: [0, 1, 2, 3].map((i) => ({ ...f(i), pct: 3, a: i, c: i, h: i, sigla: null })), guildas: [] }) } } } as never;
    for (const n of [1, 2, 3, 6]) for (const lider of ["p0", "p1"]) for (const outro of [{}, { fila: { quais: ["aqueduto"], desde: Date.now(), junto: n, completa: n > 2, tem: { tanque: 1, suporte: 0, atacante: 2 } } }, { chamada: { n: 1, qual: "aqueduto", ate: Date.now() + 9000, total: 30, respondi: false, quem: [] } }, { dentro: "Aqueduto Afogado" }]) {
      const social = { ...base, ...outro, grupo: n > 1 ? { lider, saque: "dado", modo: n > 2 ? "grupo" : "normal", membros: Array.from({ length: n }, (_, i) => f(i)) } : null, amigos: [1, 2].map((i) => ({ ...f(i), nota: i > 1 ? "nota" : "", guilda: i > 1 ? "ABC" : null })), ignorados: [{ id: "x", nome: "X" }], anuncios: [{ id: 1, dono: "p1", alvo: "Caçar juntos", nota: "oi", quer: { tanque: 1, suporte: 0, atacante: 2 }, ate: 0, nome: "G", cls, nv: 9, tem: 2, meu: lider === "p0" }], guilda: n % 2 ? null : { id: "g", nome: "Casa", sigla: "CAS", brasao: br, recado: "", xp: 0, nv: 2, falta: [1, 2], vagas: 20, livro: [], membros, meu: membros[0] } };
      const h = { level: 40, gold: 9, classe: cls, prova: false, ping: 30, social } as never, m = renderToStaticMarkup(<Masmorras game={g} hud={h} />); assert.ok(!/undefined|NaN/.test(m)); for (const e of ESPECIAIS) assert.ok(m.includes(e.nome)); assert.equal((m.match(/<li class="(vaga|vaga falta|baixo|)"><span class="rosto/g) ?? []).length, 6, "seis lugares"); if (!("dentro" in outro)) assert.ok(m.includes("Mestre Severino"));
      assert.equal(m.includes("Entrar agora"), social.grupo !== null && social.grupo.membros.length > 2 && lider === "p0" && !("chamada" in outro) && !("dentro" in outro) && social.grupo.membros.every((q) => q.nv >= 15));
      for (const comeca of ["grupo", "quadro", "amigos", "guilda", "ranking"] as Aba[]) { const t = renderToStaticMarkup(<Social game={g} hud={h} comeca={comeca} abreMasmorras={() => {}} />); assert.ok(!/undefined|NaN/.test(t), comeca); }
    }
    for (const cls of Object.keys(CLASSES) as ClassId[]) for (const [fants, fant] of [[undefined, undefined], [["natal"], null], [["natal"], "natal"]] as const) { const d = { ...newCharacter("Noel", cls), fants, fant }, gg = { ch: { d } } as never, t = renderToStaticMarkup(<Fantasias game={gg} hud={{} as never} />) + renderToStaticMarkup(<Presente game={gg} f={FANTASIAS[0]} />); assert.ok(!/undefined|NaN/.test(t) && t.includes(FANTASIAS[0].por[cls]), `fantasias: ${cls}`), n++; }
    for (const [, ic] of MENU) assert.ok((ATLAS.menu.map as Record<string, number>)[ic] !== undefined, `menu sem desenho: ${ic}`); assert.equal(new Set(MENU.map((q) => q[3])).size, MENU.length, "duas janelas na mesma tecla");
  }
  // conquistas e desmanche: ficha nova, no meio e cheia; e a ficha de item com os encaixes
  for (const parte of [0, 0.5, 1]) { const c = new Character(fighter(cls, 40, false)); c.d.cont = Object.fromEntries(CONQUISTAS.map((q) => [q.id, Math.floor(q.meta * parte)])); if (parte === 1) c.d.titulo = "lobos"; const g = { ch: c, sellPrice: () => 1 } as never, h = { name: "Prova", level: 40, talk: null, social: {} } as never, t = renderToStaticMarkup(<Conquistas game={g} hud={h} />); assert.ok(t.includes("Títulos") && !/undefined|NaN/.test(t), t.match(/.{60}(undefined|NaN).{20}/)?.[0] ?? t.slice(0, 300)), n++; if (parte === 1) assert.ok(t.includes("Pele de Lobo") && t.includes("Pegar prêmio"));
    const r = new Rng(4), pecas = EQUIP_TPLS.filter((q) => q.level <= 40).slice(0, 30).map((q, i) => ({ ...makeEquip(q.id, q.slot!, q.level, r, "p" + i), ...(i % 3 ? {} : { por: "Zoio", sockets: 2 }) })); c.d.inv = pecas.map((item, i) => ({ item, x: i % 6, y: Math.floor(i / 6) })); assert.ok(renderToStaticMarkup(<Desmanche game={g} hud={h} />).includes("Até raros")), n++;
    // o balcão de cada comerciante, em todas as abas: todo mundo que vende, reforça, grava ou fabrica também compra
    c.d.vendidos = pecas.slice(0, 3).map((it) => ({ it, preco: 5 })); for (const [id, p] of Object.entries(PEOPLE)) { if (p.service === "leilao" || p.service === "armazem" || !(p.sells?.length || p.oficina || p.service || p.buys)) continue; assert.ok(p.buys, `${id} não compra`);
      const talk = { id, name: id, role: "x", text: "", sells: p.sells ?? [], buys: true, service: p.service ?? null, oficina: p.oficina ?? null, quest: null, viagem: [], montarias: false }, gg = { ...(g as object), ch: c, buyPrice: (k: string) => precoCompra(k, id), moradores: [] } as never, hh = { ...(h as object), level: 40, gold: 9999, talk, mapa: "vale", social: { eu: { id: "eu" } } } as never;
      for (const em of abasDe(talk)) { const t = renderToStaticMarkup(<Counter game={gg} hud={hh} start={(() => () => {}) as never} drag={null} withBag={false} em={em} />); assert.ok(t.includes("Vender") && !/undefined|NaN/.test(t), `${id}, ${em}: ${t.match(/.{60}(undefined|NaN).{40}/)?.[0]}`), n++; } }
    for (const it of pecas) { const f = renderToStaticMarkup(<ItemInfo game={g} hud={h} it={it} from="obra" />); assert.ok(!/undefined|NaN/.test(f), it.tpl); assert.equal((f.match(/<li class=""><i><\/i><span>Vazio/g) ?? []).length, it.sockets ?? 0), n++; if (it.por) assert.ok(f.includes("Obra de")); } }
  // atributos: devolver um a um e tudo dá o que se gastou, sem ponto nascer nem sumir, passando pelas faixas de 2 e 3 pontos
  const c = new Character(fighter(cls, 50, false)), soma = () => { const b = new Character(fighter(cls, 1, false)); let t = c.d.points; for (const k of ["vit", "int", "for", "des"] as const) { const base = c.prim[k] - c.d.alloc[k]; for (let v = base; v < c.prim[k]; v++) t += attrCost(v); } void b; return t; };
  const antes = soma(); for (let i = 0; i < 400; i++) { const k = (["vit", "int", "for", "des"] as const)[(i * 7 + (i >> 3)) % 4]; if (i % 3) c.devolve(k); else c.allocate(k); assert.equal(soma(), antes), assert.ok(c.d.points >= 0 && c.d.alloc[k] >= 0); }
  c.devolveTudo(); assert.equal(c.d.points, antes); assert.deepEqual(Object.values(c.d.alloc), [0, 0, 0, 0]); assert.equal(c.devolve("for"), false);
  // habilidades: descer devolve o ponto; no nível 1 não desce mais
  const h = new Character(fighter(cls, 50, false)), conta = () => h.d.sp + Object.entries(h.d.skills).reduce((t, [, v]) => t + v - 1, 0);
  h.refazHabilidades(); const total = h.d.sp; assert.equal(total, 49);
  // ficha de antes, com caminho escolhido e duas do outro abertas com ponto: os pontos voltam, e nada se perde
  if (!ehClassica(cls)) { const v = fighter(cls, 30, false), [meu, outro] = PATHS[cls]!, l = classSkills(cls).filter((q) => q.group === outro.id && !q.soon && q.lv <= 20); v.skills = { [l[0].id]: 4, [l[1].id]: 1 }; v.sp = 3; v.path = meu.id; const c2 = new Character(v); assert.equal(c2.d.sp, 5); assert.equal(c2.d.path, null); assert.equal(c2.skillLv(l[0].id), 4); assert.equal(new Character(c2.d).d.sp, 5, "devolve uma vez só"); }
  for (let i = 0; i < 300; i++) { const ids = Object.keys(h.d.skills), outros = classSkills(cls).map((s) => s.id), id = i % 5 ? ids[(i * 13) % ids.length] : outros[(i * 11) % outros.length]; if (i % 2) h.raise(id); else h.desce(id); assert.equal(conta(), total, `${cls}: ${id}`); for (const r of h.d.bar) if (r?.startsWith("s:")) assert.ok(h.skillLv(r.slice(2)) > 0, r); }
  assert.equal(h.desce("constructor"), false);
}
// lições: cada classe aceita, recebe o material uma vez só, faz de verdade o que se pede, e entrega
for (const cls of CLS) {
  const ch = new Character(newCharacter("Aprendiz", cls)), W = { me: { dead: false } } as never, q = { ch, W, cofre: null as never, rng: new Rng(3), perto: () => true, onde: () => null } as never, faz = (a: string, ...x: unknown[]) => fazAcao(q, a, x) as { ok: boolean; reason?: string; done?: boolean }, tem = (t: string) => ch.count(t), F = ch.d.quests ??= {};
  for (const l of LICOES) {
    const dono = donoDe(l); assert.equal(missaoDe(dono, F, "hoje"), l, l.id); const ouro = ch.d.gold; let r = faz("missao", dono); assert.ok(r.ok, `${cls} ${l.id}: ${r.reason}`); assert.equal(estadoDe(l, F), "wait");
    // largar e pegar de novo não dá o material outra vez
    const antes = JSON.stringify([ch.d.gold, ch.d.inv.length, ch.d.ferr]); assert.ok(faz("largaMissao", l.id).ok); assert.ok(faz("missao", dono).ok); assert.equal(JSON.stringify([ch.d.gold, ch.d.inv.length, ch.d.ferr]), antes, "material de lição sai uma vez só");
    if (l.id === "aprende-reforco") { assert.ok(ch.d.gold > ouro); const arma = ch.d.equip.weapon!; r = faz("refina", dono, arma.uid, false, false, false); }
    else if (l.id === "aprende-runa") { const luva = ch.d.inv.find((e) => ITEM_TPL[e.item.tpl].slot === "hands")!.item; assert.ok(luva.sockets, "luva com encaixe"); r = faz("grava", dono, luva.uid, 0, "gravacao-acc-baixo", 10, false); }
    else if (l.id === "aprende-ervas") { assert.ok(ch.d.ferr?.ervas, "ganhou a foice"); for (let i = 0; i < l.n; i++) aprendeu(ch.d, "colhe", "mineracao"); assert.equal(F[l.id].n, 0, "minério não é erva"); for (let i = 0; i < l.n; i++) aprendeu(ch.d, "colhe", "ervas"); (ch.d.rec ??= {})["folha-cru"] = 4; r = { ok: true }; }
    else if (l.id === "aprende-pocao") r = faz("receita", dono, "pocao-vida-p", 1);
    else r = faz("visita", dono);
    assert.ok(r.ok, `${cls} ${l.id}: ${r.reason}`); assert.equal(estadoDe(l, F), "ready", `${cls} ${l.id}`); const xp = ch.d.xp + ch.d.level * 1e6; assert.ok(faz("missao", dono).ok); assert.ok(F[l.id].done && ch.d.xp + ch.d.level * 1e6 > xp);
  }
  // missão muito acima do nível não se aceita; a do nível, sim
  { const alta = QUESTS.find((k) => k.nv === 48 && !k.partes && !k.dia)!, d0 = donoDe(alta), G: Feitas = {}; for (const k of QUESTS) if (k !== alta && donoDe(k) === d0) G[k.id] = { n: k.n, done: true }; ch.d.quests = G; const lv = ch.d.level; ch.d.level = 38; assert.ok(!faz("missao", d0).ok && !G[alta.id], "nível 38 não pega missão do 48"); ch.d.level = nvMin(alta); assert.ok(faz("missao", d0).ok && !!G[alta.id]); ch.d.level = lv; ch.d.quests = F; }
  assert.equal(licaoAgora(5, F), null, "acabaram as lições"); assert.equal(licaoAgora(5, {}), LICOES[0]); assert.equal(licaoAgora(40, {}), null); void tem;
}
// cartão da primeira vez: toda coisa que cai tem o seu, e o serviço dele existe
for (const t of Object.values(ITEM_TPL)) { if (t.kind === "potion" && !t.comida && !t.petisco && !t.tonico) continue; const c = cartaoDe({ uid: "x", tpl: t.id, qty: 1 } as never); assert.ok(c, `${t.id} sem cartão de primeira vez`); if (c.serv) assert.ok(quemFaz(c.serv).length); }
for (const id of Object.keys(RECURSO)) if (!RECURSO[id].feito) assert.ok(cartaoRec(id), id);
// onde usar e onde conseguir: todo material diz pra que serve, com alguém de Tresvias que faça; todo recurso diz de onde vem; todo serviço do guia tem quem faça
{
  const vasco = usosDe("reliquia-baixo"); assert.ok(vasco.some((u) => u.serv === "runas" && u.of === "mineracao" && u.nivel === 16), JSON.stringify(vasco));
  const TRES = new Set(["berta", "nilo", "vasco", "gaspar", "zilda", "valeria", "olivia"]);
  for (const s of Object.keys(SERV) as (keyof typeof SERV)[]) { if (s === "moinho") continue; /* é do terreno de cada um */ const l = quemFaz(s); assert.ok(l.length, `ninguém faz ${s}`); if (s !== "voo" && s !== "reforco" && s !== "passa" && s !== "desmancha" && s !== "lendaria" && s !== "vende") assert.ok(l.some((q) => TRES.has(q)), `${s}: ninguém em Tresvias (${l})`); }
  const mats = Object.values(ITEM_TPL).filter((t) => t.kind === "material" && !t.bolsa && t.id !== "martelo-desmanche"), sem = [...mats.map((t) => t.id), ...Object.keys(RECURSO)].filter((id) => !usosDe(id).length); assert.deepEqual(sem, [], "sem uso escrito");
  const semFonte = Object.keys(RECURSO).filter((id) => !fontesDe(id).length); assert.deepEqual(semFonte, [], "sem origem escrita"); const soltos = mats.filter((t) => !fontesDe(t.id).length).map((t) => t.id); assert.deepEqual(soltos, [], "material sem origem escrita");
  if (process.env.VE) for (const id of process.env.VE.split(",")) console.log(id, "\n  usar:", usosDe(id).map((u) => `${u.faz} [${u.serv}${u.of ? ` ${u.of} ${u.nivel}` : ""}]`).join("\n        "), "\n  achar:", fontesDe(id).map((f) => `${f.txt}${f.gente ? " " + f.gente : f.serv ? " " + f.serv : ""}${f.nivel ? ` (${f.of} ${f.nivel})` : ""}`).join("\n         "));
}
// teclas da barra: trocar, trocar entre si, recusar as que não dá, voltar ao padrão. Nunca duas iguais
{
  const T = (code: string, o: object = {}) => ({ code, shiftKey: false, altKey: false, ctrlKey: false, metaKey: false, ...o }), unicas = () => new Set(Array.from({ length: ATALHOS }, (_, i) => teclaDe(i))).size === ATALHOS;
  assert.ok(deFabrica() && unicas()); assert.deepEqual([atalhoDe(T("Digit1")), atalhoDe(T("Digit0", { shiftKey: true })), atalhoDe(T("Digit3", { altKey: true })), atalhoDe(T("F10")), atalhoDe(T("Digit1", { ctrlKey: true })), atalhoDe(T("KeyC")), atalhoDe(T("Minus")), atalhoDe(T("KeyQ", { shiftKey: true })), atalhoDe(T("KeyE", { ctrlKey: true })), atalhoDe(T("KeyE", { ctrlKey: true, altKey: true }))], [0, 19, 22, 39, -1, -1, 40, 42, 62, 53]);
  assert.ok(teclaLivre("KeyR") && poeTecla(2, T("KeyR", { key: "r" }))!.ok); assert.equal(atalhoDe(T("KeyR")), 2); assert.equal(atalhoDe(T("Digit3")), -1); assert.equal(teclaDe(2), "R"); assert.ok(!teclaLivre("KeyR"));
  assert.ok(poeTecla(5, T("KeyR"))!.ok); assert.equal(atalhoDe(T("KeyR")), 5); assert.equal(atalhoDe(T("Digit6")), 2, "os dois trocam"); assert.ok(unicas());
  for (const c of ["KeyW", "ArrowUp", "Escape", "Enter", "F12"]) assert.equal(poeTecla(0, T(c))!.ok, false, c); for (const c of ["KeyT", "KeyR", "Digit1", "Tab"]) assert.equal(poeTecla(0, T(c, { ctrlKey: true }))!.ok, false, c); assert.equal(atalhoDe(T("Digit1")), 0);
  const M = doMouse({ button: 3, shiftKey: true, altKey: false, ctrlKey: false, metaKey: false } as MouseEvent)!; assert.ok(poeTecla(0, M)!.ok); assert.equal(atalhoDe(M), 0); assert.equal(teclaDe(0), "⇧M4"); assert.equal(doMouse({ button: 0 } as MouseEvent), null);
  // Ctrl com letra, e Shift, Ctrl ou Alt sozinhos
  voltaTeclas(); { const cheia = Array.from({ length: ATALHOS }, () => "x") as unknown[], so1 = cheia.map((_, i) => (i === 0 || i === 3 ? "x" : null));
    assert.ok(poeTecla(1, T("KeyG", { ctrlKey: true, key: "g" }))!.ok); assert.equal(teclaDe(1), "Ctrl G"); assert.equal(atalhoDe(T("KeyG", { ctrlKey: true })), 1); assert.ok(unicas());
    assert.ok(poeTecla(0, T("ShiftLeft"))!.ok); assert.equal(teclaDe(0), "Shift"); assert.equal(atalhoDe(T("ShiftRight", { shiftKey: true })), 0); assert.equal(atalhoDe(T("Digit1")), -1); assert.ok(poeTecla(3, T("ControlLeft"))!.ok && poeTecla(4, T("AltLeft"))!.ok);
    assert.ok(esperaSoltar("ShiftLeft", cheia), "Shift + 1 em uso: espera soltar"); assert.ok(!esperaSoltar("ShiftLeft", so1), "sem par em uso: sai na hora"); assert.equal(atalhoAgora(T("Digit3", { shiftKey: true }), so1), 2, "segurando o Shift, o 3 continua sendo o 3"); assert.equal(atalhoAgora(T("Digit3", { shiftKey: true }), cheia), 12); assert.ok(usaCtrl(so1) && !usaCtrl([])); }
  // largura: 10 a 20 colunas, sempre dentro da tela, e coluna com coisa dentro nunca some
  for (const tela of [980, 1180, 1280, 1366, 1440, 1600, 1920, 2560, 3440]) for (const quer of [0, 10, 14, 20]) for (const usa of [10, 13, 20]) { const m = medidas(tela, tela <= 1130 ? 260 : tela <= 1960 ? 316 : 720, quer, usa); assert.ok(m.c >= usa && m.c >= 10 && m.c <= 20 && m.slot >= 30 && m.slot <= 52, `${tela} ${quer} ${usa} ${JSON.stringify(m)}`); if (tela >= 1366 && usa === 10) assert.ok(m.meia <= tela / 2 - 316 && (quer || m.c >= 13), `não cabe: ${tela} ${JSON.stringify(m)}`); }
  { const b = Array(ATALHOS).fill(null); assert.deepEqual([usadas(b), colunasUsadas(b)], [1, 10]); b[lugarDe(2, 12)] = "x"; assert.deepEqual([usadas(b), colunasUsadas(b)], [3, 13]); assert.deepEqual(paginas(b, 1, false), [0, 1, 6]); assert.equal(new Set(Array.from({ length: 4 }, (_, f) => Array.from({ length: 20 }, (_, c) => lugarDe(f, c))).flat()).size, ATALHOS); }
  voltaTeclas(); assert.ok(deFabrica() && atalhoDe(T("Digit1")) === 0 && atalhoDe(T("KeyR")) === -1);
}
console.log(`Missões únicas: ${(100 * QUESTS.filter((q) => !q.dia).reduce((a, q) => a + q.xp, 0) / Array.from({ length: 49 }, (_, i) => xpToNext(i + 1)).reduce((a, b) => a + b, 0)).toFixed(1)}% da XP do 1 ao 50.`);
// palavra de estado (`cheia`, `on`, `fora`…) nunca pode ter estilo solto: vale pro jogo inteiro e desmonta quem usa a mesma palavra. Já virou os losangos da classe em coluna
{ const css = readFileSync("src/index.css", "utf8").replace(/\/\*[^]*?\*\//g, "");
  for (const w of ["cheia", "cheio", "on", "off", "fora", "imp", "sel", "usado", "minha", "good", "volta"]) assert.ok(!new RegExp(`(^|[},])\\s*\\.${w}\\s*[,{]`).test(css.replace(/\.(good|bad|dim)[^{}]*\{[^}]*color[^}]*\}/g, "")), `estilo solto: .${w}`); }
console.log(`Janelas conferidas: ${n} telas em 8 classes, ${QUESTS.length} missões. Devolver pontos fecha a conta.`);

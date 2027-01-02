import { aj } from "./data/aj";
import { CONQ, abre, cumpriu, premia } from "./conquistas";
import { ATALHOS, hoje, type Character } from "./character";
import { faz, ferrLv, largaFerr, pegaFerr, tem } from "./coleta";
import { chisel, desperta, dissolve, engrave, passaReforco, refine } from "./craft";
import { ITEM_TPL, tpl } from "./data/items";
import { SKILL } from "./data/skills";
import { fantasiaDe, presenteDe } from "./data/fantasias";
import { VILAS, VOLTA } from "./data/lugares";
import { montariaDe } from "./data/montarias";
import { addItem, INV_H, INV_W } from "./inventory";
import { OFICIOS, RECEITAS, RECURSO, type OficioId } from "./data/oficios";
import { NOME_MAPA, NV_MAPA, entraEm, type Mapa } from "./data/passagens";
import { PEDRAS, VIAGEM, pedraPerto } from "./data/pedras";
import { PORTAO_TERRA, type Movel, type ObraT } from "./data/terreno";
import { ONDE_FAZ, colhe, limpa, melhora, pertoDaCova, pertoDe, planta, podeTer, rega, temMovel, terraNova, type Visita } from "./terreno";
import { aprendeu, nvMin, PEOPLE, QUESTS, comeca, missaoDe, pagaDe, andaPasso } from "./data/people";
import { poleiroDe } from "./data/voo";
import type { Rng } from "./rng";
import type { TileWorld } from "./tiles";
import { desmancha } from "./desmanche";
import { DE_TESTE } from "./teste";
import type { EquipSlot, ItemInstance } from "./types";
import { type Vault, arruma as arrumaCofre, deposit, lote, moveGold, withdraw } from "./vault";

// AÇÕES: tudo o que o jogador faz com a mochila, o ouro, a ficha e os moradores, fora de lutar e andar. O jogo de um só chama direto; no online o servidor
// roda ESTA conta e o jogo só mostra. Por isso cada ação confere tudo de novo: se está perto de quem vende, se tem ouro, se o item é seu.
export interface Quem {
  ch: Character; W: TileWorld; cofre: Vault; rng: Rng; perto(npc: string): boolean; onde(): Mapa;
  // o terreno em que se está agora (terreno.ts): de quem é, e o lugar no tabuleiro dele. E como se vai, se volta e quem dá pra visitar
  terra?: { dono: Character; meu: boolean; andar: number; x: number; z: number } | null;
  viagem?: { vai(dono: string | null): string | void; sai(): void; lista(): { id: string; nome: string; nv: number; cls: string }[] };
}
export type Resposta = { ok: boolean; reason?: string } & Record<string, unknown>;
const nao = (reason: string): Resposta => ({ ok: false, reason }), sim = (o: object = {}): Resposta => ({ ok: true, ...o }), LONGE = nao("Chegue mais perto.");
// quantas vezes o preço do item a loja cobra. O de nível 1 fica barato pra quem começa; dali em diante acompanha o que se ganha caçando: poção sai por um terço a pouco mais de
// um inimigo, pedra e essência por dois a cinco. Com o mesmo número pra tudo, do 20 em diante a loja era quase de graça (pedido dos jogadores)
const LOJA = (id: string) => { const { kind, level: n } = ITEM_TPL[id]; return kind === "potion" ? 2 : kind === "material" ? 4 * (n >= 40 ? 5 : n >= 20 ? 3 : 1) : n > 1 ? 6 : 4; };
// O que se gasta caçando tem preço escrito à mão (dono, 01/01/2027: "tem que ser um pouco mais acessível", mas "tem que ter algum jeito do jogador ficar gastando"). Poção sai por
// metade a pouco menos do ouro de um inimigo do nível dela; a pedra deixou de ser o que segura o reforço, que agora é o Núcleo. Sempre acima do que se recebe vendendo (npm run itens)
const FIXO: Record<string, number> = {
  ...Object.fromEntries(["vida", "mana"].flatMap((q) => Object.entries({ p: 8, m: 25, r: 50, g: 85, f: 120 }).map(([t, n]) => [`pocao-${q}-${t}`, n]))),
  "pedra-refino-baixo": 40, "pedra-refino-medio": 90, "pedra-refino-alto": 140, "essencia-baixo": 40, "essencia-medio": 100, "essencia-alto": 150,
};
export const precoCompra = (id: string, npc: string) => Math.ceil((FIXO[id] ?? ITEM_TPL[id].price * LOJA(id)) * (PEOPLE[npc]?.preco ?? 1) * aj("g/compra"));
// peça vende por pouco: cai muito, e o ouro tem que vir da caça (`ouroDe`, em loot.ts), não da loja. Poção, material e joia (sem raridade) valem o preço cheio. Caiu pela metade em 01/01/2027 (dono: "diminua a quantidade de ouro ao vender no NPC"): do nível 20 em diante, vender rendia mais que a moeda
export const RECOMPRA = INV_W * INV_H; // uma mochila cheia: quem vendeu tudo de uma vez pode voltar atrás em tudo
export const precoVenda = (it: ItemInstance) => Math.max(1, Math.round(tpl(it.tpl).price * (!it.grade ? 1 : { comum: 0.09, encantado: 0.19, raro: 0.55, heroico: 1.12, lendario: 2.25 }[it.grade]) * aj("g/venda")));
export const premioDe = (item: string, cls: string): string => (item.endsWith("*") ? Object.values(ITEM_TPL).find((e) => e.id.startsWith(item.slice(0, -1)) && e.classes?.includes(cls as never))!.id : item); // "*": a versão da classe
export const vendeMontaria = (npc: string) => npc === "rui" || !!PEOPLE[npc]?.viagem?.some((v) => v.voo);
const txt = (v: unknown): v is string => typeof v === "string" && v.length < 80, num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v), int = (v: unknown, a: number, b: number): v is number => num(v) && Number.isInteger(v) && v >= a && v <= b;
const emCasa = (q: Quem, m?: Movel) => { const t = q.terra; return !!m && !!t?.meu && temMovel(t.dono.d.terra!, m) && pertoDe(m, t.andar, t.x, t.z); };
const servico = (q: Quem, npc: unknown, s: string) => (npc === "casa" && s === "armazem" ? emCasa(q, "bau") : servicoDe(q, npc, s));
const servicoDe = (q: Quem, npc: unknown, s: string) => txt(npc) && PEOPLE[npc]?.service === s && q.perto(npc);
export const ACOES: Record<string, (q: Quem, ...a: unknown[]) => Resposta> = {
  ...DE_TESTE,
  equipa: ({ ch }, uid, em) => (txt(uid) && (em === undefined || em === null || txt(em)) ? (ch.equip(uid, (em ?? undefined) as EquipSlot | undefined) as Resposta) : nao("")),
  tira: ({ ch }, em) => (txt(em) ? (ch.unequip(em as EquipSlot) as Resposta) : nao("")),
  move: ({ ch }, uid, x, y) => { if (txt(uid) && int(x, 0, 40) && int(y, 0, 40)) ch.moveItem(uid, x, y); return sim(); },
  arruma: ({ ch }) => (ch.sortBag(), sim()),
  atributo: ({ ch }, p) => { if (["vit", "int", "for", "des"].includes(p as string)) ch.allocate(p as "vit"); return sim(); },
  sobe: ({ ch }, id) => { if (!txt(id)) return nao(""); const why = ch.canRaise(id); return why ? nao(why) : (ch.raise(id), sim()); },
  // a árvore inteira de uma vez, do jeito que a janela montou: o grau de cada passiva. Trocar é de graça, fora de luta
  dons: ({ ch, W }, r) => {
    if (W.combatT > 0 || W.duelo) return nao("Só fora de luta.");
    if (typeof r !== "string" || r.length > 2000) return nao("");
    const q: Record<string, number> = {}; for (const p of r.split(",")) { const [id, n] = p.split(":"); if (id) q[id] = Number(n); }
    const por = ch.poeDons(q); return por ? nao(por) : sim();
  },
  // tira um ponto do atributo; "tudo" devolve todos. Por enquanto livre: de graça, quantas vezes quiser e a qualquer hora (pedido do dono)
  devolve: ({ ch, W }, p) => {
    if (W.duelo) return nao("No meio de um duelo, não.");
    if (p === "tudo") return ch.devolveTudo(), sim({ pontos: ch.d.points });
    return ["vit", "int", "for", "des"].includes(p as string) && ch.devolve(p as "vit") ? sim() : nao("Não há ponto seu pra tirar daí.");
  },
  desce: ({ ch, W }, id) => {
    if (W.combatT > 0 || W.duelo) return nao("Só fora de luta.");
    if (!txt(id) || !ch.desce(id)) return nao("");
    if (!ch.skillLv(id)) W.stopChan(), (W.buffs = W.buffs.filter((b) => b.id !== id));
    return sim();
  },
  // molde clássico: escolhe a subclasse, ou troca por outra pagando (Character.poeSub)
  subclasse: ({ ch, W }, sub) => {
    if (W.combatT > 0 || W.duelo) return nao("Só fora de luta.");
    const por = txt(sub) ? ch.poeSub(sub as never) : "";
    if (por !== null) return nao(por);
    W.stopChan(), (W.buffs = W.buffs.filter((b) => SKILL[b.id]?.cls !== ch.d.cls || ch.skillLv(b.id) > 0));
    return sim();
  },
  // por enquanto de graça e quantas vezes quiser (pedido do dono, enquanto o jogo está em teste)
  refazer: ({ ch, W }) => {
    if (W.combatT > 0 || W.duelo) return nao("Só fora de luta.");
    ch.refazHabilidades(), W.stopChan();
    W.buffs = W.buffs.filter((b) => SKILL[b.id]?.cls !== ch.d.cls || ch.skillLv(b.id) > 0); // reforço e canção de habilidade que não se tem mais
    return sim();
  },
  barra: ({ ch }, i, ref) => { if (int(i, 0, ATALHOS - 1) && (ref === null || (txt(ref) && Object.prototype.hasOwnProperty.call(ref[0] === "i" ? ITEM_TPL : SKILL, ref.slice(2))))) ch.setBar(i, ref); return sim(); },
  trocaBarra: ({ ch }, a, b) => { if (int(a, 0, ATALHOS - 1) && int(b, 0, ATALHOS - 1)) ch.swapBar(a, b); return sim(); },
  // larga no chão: o item sai da mochila e fica no mundo, pra quem passar
  joga: ({ ch, W }, uid) => { if (W.me.dead) return nao(""); const it = txt(uid) && ch.dropItem(uid); if (it) W.larga(it); return it ? sim() : nao(""); },
  // recurso e ferramenta não são item de mochila: jogar fora é de vez
  descarta: ({ ch, W }, id, n) => {
    if (W.me.dead || !txt(id)) return nao("");
    if (id.startsWith("ferr-")) { const [, of, q] = id.split("-") as [string, OficioId, string?]; if (!Object.prototype.hasOwnProperty.call(OFICIOS, of) || !largaFerr(ch, of, q === undefined ? ferrLv(ch, of) : Number(q))) return nao(""); if (W.chan?.ponto) W.stopChan(); return sim(); }
    if (!Object.prototype.hasOwnProperty.call(RECURSO, id) || !int(n, 1, tem(ch, id))) return nao("");
    if (!(ch.d.rec![id] -= n)) delete ch.d.rec![id];
    return sim();
  },
  // peça vira material: no ferreiro de graça, longe dele com o Martelo. `lista`: os números das peças, separados por vírgula (a mochila inteira cabe)
  desmancha: (q, npc, lista) => {
    if (q.W.me.dead || typeof lista !== "string" || !lista || lista.length > 6000) return nao("");
    return desmancha(q.ch, [...new Set(lista.split(","))].slice(0, 200), servico(q, npc, "refino"), q.rng) as unknown as Resposta;
  },
  // ---- conquistas
  premio: ({ ch }, id) => (txt(id) ? (premia(ch, id) as unknown as Resposta) : nao("")),
  titulo: ({ ch }, id) => { if (id === null || id === undefined) return delete ch.d.titulo, sim(); if (txt(id) && ch.d.arTits?.includes(id)) return (ch.d.titulo = id), sim(); const c = txt(id) ? CONQ.get(id) : null; return c?.titulo && cumpriu(ch.d, c) ? ((ch.d.titulo = c.id), sim()) : nao("Esse título ainda não é seu."); },
  // ---- fantasias: só aparência. O presente vale enquanto estiver sendo entregue, uma vez por personagem
  presente: ({ ch }, id) => { const f = presenteDe(ch.d); return f && f.id === id ? ((ch.d.fants = [...(ch.d.fants ?? []), f.id]), sim()) : nao(ch.d.fants?.includes(id as string) ? "Você já pegou este presente." : "Este presente não está mais sendo entregue."); },
  fantasia: ({ ch }, id) => { if (id === null || id === undefined) return (ch.d.fant = null), sim(); return txt(id) && fantasiaDe(id) && ch.d.fants?.includes(id) ? ((ch.d.fant = id), sim()) : nao("Essa fantasia ainda não é sua."); },
  abre: (q, uid) => (txt(uid) && !q.W.me.dead ? (abre(q.ch, uid, q.rng) as unknown as Resposta) : nao("")),
  // ---- balcão
  compra: ({ ch, perto }, npc, id, n) => {
    if (!txt(npc) || !txt(id) || !int(n, 1, 200) || !PEOPLE[npc]?.sells?.includes(id)) return nao("");
    if (!perto(npc)) return LONGE;
    const um = precoCompra(id, npc), leva = ITEM_TPL[id].lote ?? 1;
    if (leva > 1) { n = (n as number) * leva; if ((n as number) > 200) return nao(""); } // o preço é por uso, e a caixa vem fechada
    if (ch.d.gold < um * (n as number)) return nao("Ouro insuficiente.");
    const eq = ITEM_TPL[id].slot && ITEM_TPL[id].kind !== "acc" ? { grade: "comum" as const, mods: [], sockets: 0, refine: 0 } : {};
    const left = ch.pickUp({ uid: ch.uid(), tpl: id, qty: n as number, ...eq });
    ch.d.gold -= um * ((n as number) - left);
    return sim();
  },
  // recomprar o que vendeu sem querer: as últimas RECOMPRA coisas, pelo mesmo preço, com qualquer um que compre. Fica guardado mesmo saindo do jogo
  recompra: ({ ch, perto }, npc, uid) => {
    if (!txt(npc) || !txt(uid) || !PEOPLE[npc]?.buys) return nao("");
    if (!perto(npc)) return LONGE;
    const l = ch.d.vendidos ?? [], i = l.findIndex((q) => q.it.uid === uid), q = l[i];
    if (!q) return nao("Isso não está mais aqui.");
    if (ch.d.gold < q.preco) return nao("Ouro insuficiente.");
    const prova = structuredClone(ch.d.inv);
    if (addItem(prova, { ...q.it }) > 0) return nao("Mochila cheia.");
    l.splice(i, 1), (ch.d.inv = prova), (ch.d.gold -= q.preco);
    return sim({ item: q.it, preco: q.preco });
  },
  vende: ({ ch, perto }, npc, uid) => {
    if (!txt(npc) || !txt(uid) || !PEOPLE[npc]?.buys) return nao("");
    if (!perto(npc)) return LONGE;
    const it = ch.dropItem(uid);
    if (!it) return nao("");
    const preco = precoVenda(it) * it.qty;
    ch.d.gold += preco, (ch.d.vendidos = [{ it, preco }, ...(ch.d.vendidos ?? [])].slice(0, RECOMPRA));
    return sim({ item: it });
  },
  // várias de uma vez, da aba Vender. O que já saiu da mochila é pulado, e a conta é do que saiu mesmo
  vendeLote: ({ ch, perto }, npc, lista) => {
    if (!txt(npc) || typeof lista !== "string" || !lista || lista.length > 6000 || !PEOPLE[npc]?.buys) return nao("");
    if (!perto(npc)) return LONGE;
    const foi = [...new Set(lista.split(","))].slice(0, RECOMPRA).flatMap((uid) => { const it = ch.dropItem(uid); return it ? [{ it, preco: precoVenda(it) * it.qty }] : []; });
    if (!foi.length) return nao("");
    const ouro = foi.reduce((s, q) => s + q.preco, 0);
    ch.d.gold += ouro, (ch.d.vendidos = [...foi.reverse(), ...(ch.d.vendidos ?? [])].slice(0, RECOMPRA));
    return sim({ n: foi.length, ouro });
  },
  guarda: (q, npc, uid) => { if (!servico(q, npc, "armazem") || !txt(uid)) return LONGE; const e = deposit(q.cofre, q.ch, uid); return e ? nao(e) : sim(); },
  retira: (q, npc, uid) => { if (!servico(q, npc, "armazem") || !txt(uid)) return LONGE; const e = withdraw(q.cofre, q.ch, uid); return e ? nao(e) : sim(); },
  // `lista`: os números das coisas, separados por vírgula (a mochila ou o armazém inteiro cabem)
  cofreLote: (q, npc, tira, lista) => {
    if (!servico(q, npc, "armazem")) return LONGE; if (q.W.me.dead || typeof tira !== "boolean" || typeof lista !== "string" || !lista || lista.length > 9000) return nao("");
    const r = lote(tira ? withdraw : deposit, q.cofre, q.ch, lista.split(",").slice(0, 400)); return r.n || r.erro ? sim({ n: r.n, erro: r.erro }) : nao("");
  },
  arrumaCofre: (q, npc) => (servico(q, npc, "armazem") ? (arrumaCofre(q.cofre), sim()) : LONGE),
  ouro: (q, npc, n) => { if (!servico(q, npc, "armazem") || !int(n, -1e12, 1e12)) return LONGE; moveGold(q.cofre, q.ch, n); return sim(); },
  refina: (q, npc, uid, bless, precise, oil) => (servico(q, npc, "refino") && txt(uid) ? (refine(q.ch, uid, { bless: !!bless, precise: !!precise, oil: !!oil }, q.rng) as unknown as Resposta) : LONGE),
  passa: (q, npc, de, para) => (servico(q, npc, "refino") && txt(de) && txt(para) ? (passaReforco(q.ch, de, para) as unknown as Resposta) : LONGE),
  desperta: (q, npc, uid) => (servico(q, npc, "refino") && txt(uid) ? (desperta(q.ch, uid) as unknown as Resposta) : LONGE),
  grava: (q, npc, uid, i, rolo, ess, pura) => (servico(q, npc, "gravacao") && txt(uid) && int(i, 0, 9) && txt(rolo) && int(ess, 0, 10) ? (engrave(q.ch, uid, i, rolo, ess, !!pura, q.rng) as unknown as Resposta) : LONGE),
  cinzela: (q, npc, uid) => (servico(q, npc, "gravacao") && txt(uid) ? (chisel(q.ch, uid) as unknown as Resposta) : LONGE),
  dissolve: (q, npc, uid, i) => (servico(q, npc, "gravacao") && txt(uid) && int(i, 0, 9) ? (dissolve(q.ch, uid, i) as unknown as Resposta) : LONGE),
  receita: (q, npc, id, vezes, capricho = 0) => {
    const r = RECEITAS.find((k) => k.id === id);
    if (npc === "casa") return r && int(vezes, 1, 99) && int(capricho, 0, 3) ? (emCasa(q, ONDE_FAZ[r.em]) ? (faz(q.ch, r, vezes, q.rng, capricho) as unknown as Resposta) : LONGE) : nao("");
    if (!txt(npc) || !r || !int(vezes, 1, 99) || !int(capricho, 0, 3) || PEOPLE[npc]?.oficina !== r.em) return nao("");
    return q.perto(npc) ? (faz(q.ch, r, vezes, q.rng, capricho) as unknown as Resposta) : LONGE;
  },
  ferramenta: (q, npc, of, n) => { if (npc !== "nilo" || !txt(of) || !Object.prototype.hasOwnProperty.call(OFICIOS, of) || (n !== undefined && !int(n, 1, 6))) return nao(""); if (!q.perto("nilo")) return LONGE; const f = pegaFerr(q.ch, of as OficioId, n as number | undefined); return { ok: f.ok, reason: f.text, text: f.text }; },
  // ---- missões
  missao: ({ ch, perto }, npc) => {
    const q = txt(npc) ? missaoDe(npc, ch.d.quests!, hoje()) : undefined;
    if (!q || !txt(npc)) return nao("");
    if (!perto(npc)) return LONGE;
    const s = ch.d.quests![q.id];
    if ((!s || (q.dia && s.done)) && ch.d.level < nvMin(q)) return nao(`Volte no nível ${nvMin(q)}.`);
    if (!s && q.faz) {
      // lição: o que ela dá sai uma vez só por personagem, mesmo largando e pegando de novo
      const lic = q.faz, ja = (ch.d.licoes ??= []);
      if (!ja.includes(q.id)) {
        const prova = structuredClone(ch.d.inv), peca = (i: string, qty: number) => { const p = premioDe(i, ch.d.cls); return { uid: ch.uid(), tpl: p, qty, ...(ITEM_TPL[p].slot ? { grade: "encantado" as const, mods: [], sockets: 1, refine: 0 } : {}) }; }, l = (lic.da ?? []).map(([i, n]) => peca(i, n));
        if (l.some((it) => addItem(prova, { ...it }) > 0)) return nao("Abra espaço na mochila primeiro.");
        l.forEach((it) => ch.pickUp(it)); if (lic.ouro) ch.addGold(lic.ouro); if (lic.ferr && !ferrLv(ch, lic.ferr)) (ch.d.ferr ??= {})[lic.ferr] = 1;
        ja.push(q.id);
      }
    }
    if (!s || (q.dia && s.done)) return (ch.d.quests![q.id] = comeca(q, ch.d.quests!, (m) => ch.d.dia?.[m] === hoje())), sim({ aceita: q.id }); // chefe de desafio que já caiu hoje conta: ele só volta amanhã
    if (s.done || s.n < q.n) return nao("");
    s.done = true;
    if (q.dia) s.em = hoje();
    const paga = pagaDe(q, ch.d.quests!);
    ch.gainXp(paga.xp), ch.addGold(paga.gold);
    for (const [i, qty] of paga.itens) { const p = premioDe(i, ch.d.cls); ch.pickUp({ uid: ch.uid(), tpl: p, qty, ...(ITEM_TPL[p].slot && ITEM_TPL[p].kind !== "acc" ? { grade: "encantado" as const, mods: [], sockets: 1, refine: 0 } : {}) }); }
    return sim({ pronta: q.id });
  },
  // abriu um balcão que alguma lição manda conhecer
  visita: (q, npc) => (servico(q, npc, "leilao") ? (aprendeu(q.ch.d, "leilao"), sim()) : nao("")),
  // larga a missão, de onde estiver. O que já se contou nela se perde; quem pediu volta a oferecer. Concluída não se larga: o prêmio já saiu
  largaMissao: ({ ch }, id) => {
    const s = txt(id) && QUESTS.some((q) => q.id === id) ? ch.d.quests![id] : undefined;
    if (!s || s.done) return nao("Essa missão não está com você.");
    delete ch.d.quests![id as string];
    return sim({ largou: id });
  },
  // ---- montaria e viagem
  compraMontaria: ({ ch, perto }, npc, id) => {
    const m = txt(id) ? montariaDe(id) : null, d = ch.d;
    if (!m || !txt(npc) || !vendeMontaria(npc) || d.montarias?.includes(m.id)) return nao("");
    if (!perto(npc)) return LONGE;
    if (d.level < m.nv) return nao(`Só a partir do nível ${m.nv}.`);
    if (d.gold < m.ouro) return nao("Ouro insuficiente.");
    d.gold -= m.ouro, (d.montarias ??= []).push(m.id), (d.montaria = m.id);
    return sim();
  },
  usaMontaria: ({ ch, W }, id) => { if (!txt(id) || !ch.d.montarias?.includes(id)) return nao(""); if (W.montado && W.montado.id !== id) W.apeia(); ch.d.montaria = id; return sim(); },
  viaja: ({ ch, W, perto, onde }, npc, to, voo) => {
    const v = txt(npc) ? PEOPLE[npc]?.viagem?.find((k) => k.to === to && !!k.voo === !!voo) : undefined;
    if (!v || !txt(npc) || (v.visto && !ch.d.viu?.includes(v.visto))) return nao("");
    if (!perto(npc) && !(v.voo && poleiroDe(onde()))) return LONGE;
    if (v.nv && ch.d.level < v.nv && !ch.d.viu?.includes(v.to)) return nao(`Só a partir do nível ${v.nv}.`);
    if (!entraEm(ch.d, v.to)) return nao(`${NOME_MAPA[v.to]} abre no nível ${NV_MAPA[v.to]}.`);
    if (ch.d.gold < v.cost) return nao("Ouro insuficiente.");
    if (W.combatT > 0) return nao(v.voo ? "Em combate o grifo não sai." : "Em combate a carroça não sai.");
    ch.d.gold -= v.cost;
    const [x, z] = v.voo ? poleiroDe(v.to)!.desce : v.chega ?? VOLTA[v.to];
    W.apeia(), W.moveTo(x, z);
    return sim({ to: v.to });
  },
  // ---- terreno próprio (terreno.ts). Entra-se pela porteira do Campo Novo ou por qualquer Pedra de Retorno; `dono` nulo: o seu
  terraVai: (q, dono) => {
    if (!q.viagem) return nao("O terreno só existe no mundo online.");
    if (dono !== null && dono !== undefined && !txt(dono)) return nao("");
    const por = dono ? null : podeTer(q.ch); if (por) return nao(por);
    const w = q.W.me, perto = (x: number, z: number) => Math.max(Math.abs(w.x - x), Math.abs(w.z - z)) <= 6;
    if (!q.terra && !perto(PORTAO_TERRA.x, PORTAO_TERRA.z) && !PEDRAS.some((p) => perto(p.x, p.z))) return nao("Vá até uma Pedra de Retorno ou à porteira do Campo Novo.");
    if (q.W.combatT > 0) return nao("Só fora de luta.");
    const novo = !dono && !q.ch.d.terra; if (novo) q.ch.d.terra = terraNova();
    const e = q.viagem.vai((dono as string) || null);
    return e ? nao(e) : sim({ novo });
  },
  terraSai: (q) => { if (!q.terra || !q.viagem) return nao(""); q.viagem.sai(); return sim(); },
  terraLista: (q) => sim({ l: q.viagem?.lista() ?? [] }),
  terraLimpa: (q, i) => (q.terra?.meu && int(i, 0, 11) ? (pertoDaCova(i, q.terra.andar, q.terra.x, q.terra.z) ? limpa(q.ch, i) : LONGE) : nao("")),
  terraPlanta: (q, i, id) => (q.terra?.meu && int(i, 0, 11) && txt(id) ? (pertoDaCova(i, q.terra.andar, q.terra.x, q.terra.z) ? planta(q.ch, i, id, Date.now()) : LONGE) : nao("")),
  terraRega: (q, i) => {
    const t = q.terra; if (!t) return nao("");
    if (i === null || i === undefined) return t.dono.d.terra!.tem.poco ? (pertoDe("poco", t.andar, t.x, t.z) ? rega(t.dono.d.terra!, null, Date.now()) : LONGE) : nao("");
    return int(i, 0, 11) ? (pertoDaCova(i, t.andar, t.x, t.z) ? rega(t.dono.d.terra!, i, Date.now()) : LONGE) : nao("");
  },
  terraColhe: (q, i) => (!q.terra ? nao("") : !q.terra.meu ? nao("Só quem plantou pode colher.") : int(i, 0, 11) ? (pertoDaCova(i, q.terra.andar, q.terra.x, q.terra.z) ? colhe(q.ch, i, Date.now()) : LONGE) : nao("")),
  terraMelhora: (q, k) => (q.terra?.meu && txt(k) ? melhora(q.ch, k as ObraT) : nao("")),
  terraVisita: ({ ch }, v) => { if (!ch.d.terra || !["ninguem", "amigos", "guilda"].includes(v as string)) return nao(""); ch.d.terra.visita = v as Visita; return sim(); },
  // encostou na Pedra de Retorno: é pra cá que o Retorno traz
  marca: ({ ch, W }, id) => {
    const p = PEDRAS.find((q) => q.id === id);
    if (!p) return nao("");
    if (Math.max(Math.abs(p.x - W.me.x), Math.abs(p.z - W.me.z)) > 3) return LONGE;
    ch.d.lar = p.id;
    return sim({ nome: p.nome });
  },
  // Pedra de Viagem: de uma pra outra do mesmo mapa
  // etapa de missão: falou com quem a missão mandou procurar, ou chegou no lugar que era pra investigar
  conversa: ({ ch, perto }, npc) => { if (!txt(npc) || !perto(npc)) return nao(""); const l = andaPasso(ch.d.quests, "fala", npc); return l.length ? sim({ andou: l.map((e) => e.q.id) }) : nao(""); },
  investiga: ({ ch, W }, id) => { const p = VIAGEM.find((k) => k.id === id); if (!p || W.me.dead || Math.max(Math.abs(p.x - W.me.x), Math.abs(p.z - W.me.z)) > 9) return nao(""); const l = andaPasso(ch.d.quests, "vai", p.id); return l.length ? sim({ andou: l.map((e) => e.q.id) }) : nao(""); },
  teleporta: (q, id) => {
    const { W } = q, p = VIAGEM.find((k) => k.id === id), aqui = pedraPerto(W.me.x, W.me.z);
    if (!p || q.terra || W.me.dead) return nao("");
    if (!aqui) return nao("Chegue perto de uma Pedra de Viagem.");
    if (aqui.mapa !== p.mapa) return nao("A pedra só leva a outras do mesmo mapa.");
    if (aqui.id === p.id) return nao("Você já está aqui.");
    if (W.combatT > 0) return nao("Só fora de luta.");
    W.apeia(), W.moveTo(...p.volta);
    return sim({ nome: p.nome });
  },
  // conheceu um lugar: a carroça passa a ir pra lá. Só vale pra onde se está
  viu: ({ ch, W, onde }, chave) => { const m = onde(), v = VILAS[m]; if ((chave === m && m !== "vale") || (v && chave === v.chave && Math.hypot(v.em[0] - W.me.x, v.em[1] - W.me.z) < 140)) { const l = (ch.d.viu ??= []); if (!l.includes(chave as string)) l.push(chave as string); } return sim(); },
};
// o que se fez conta na lição que pede isso (people.ts, LICOES). Runa que trincou também conta: a lição é gravar, não ter sorte
const ensina = (q: Quem, a: string, args: unknown[], r: Resposta): Resposta => { if (r.ok) { if (a === "refina") aprendeu(q.ch.d, "reforca"); else if (a === "grava") aprendeu(q.ch.d, "grava"); else if (a === "receita") aprendeu(q.ch.d, "receita", RECEITAS.find((k) => k.id === args[1])?.of); } return r; };
export const fazAcao = (q: Quem, a: string, args: unknown[]): Resposta => (Object.prototype.hasOwnProperty.call(ACOES, a) && args.length <= 6 ? ensina(q, a, args, ACOES[a](q, ...args)) : nao("O servidor ainda está na versão anterior. Espere a atualização terminar."));

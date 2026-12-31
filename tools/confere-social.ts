// Prova da Central (src/sim/social): cada regra uma vez, e depois quarenta mil pedidos ao acaso de oito pessoas ao mesmo tempo, pra ver se
// some ou nasce ouro, se some ou nasce item, ou se alguém acaba em dois grupos. Vai junto na build: isto é o que um dia manda no servidor.
import "./confere-apoio";
import { Central } from "../src/sim/social/central";
import { LEILAO, BANCA_TAXA, GRUPO_MAX, GUILDA_OURO, PAPEL_DE, liquido, naBarraca, nivelGuilda, parteXp } from "../src/sim/social/regras";
import type { Aviso, Bolsa, Pedido } from "../src/sim/social/tipos";
import { addItem } from "../src/sim/inventory";
import { ITEM_TPL } from "../src/sim/data/items";
import { Rng } from "../src/sim/rng";
import type { ClassId, ItemInstance } from "../src/sim/types";

let falhas = 0, provas = 0;
const ok = (nome: string, v: unknown) => { provas++; if (!v) falhas++, console.log("FALHOU:", nome); };
const NOMES = ["Ana", "Bento", "Caio", "Dora", "Eli", "Fábio", "Gil", "Hebe"], CLS: ClassId[] = ["guerreiro", "clerigo", "mago", "cacador", "ladino", "bardo", "paladino", "barbaro"];
let n = 0;
function mundo(semente = 5) {
  const rng = new Rng(semente), av: Record<string, Aviso[]> = {}, C = new Central((p, a) => void (av[p] ??= []).push(a), () => rng.range(0, 1)), bolsas: Record<string, Bolsa> = {};
  let t = 1e12; C.passa(t);
  NOMES.forEach((nome, i) => {
    const b: Bolsa = { d: { gold: 1e6, inv: [] }, uid: () => "u" + n++ };
    for (const [tpl, qty] of [["pocao-vida-p", 50], ["montante-enferrujado", 1], ["pedra-refino-baixo", 9]] as [string, number][]) addItem(b.d.inv, { uid: b.uid(), tpl, qty });
    bolsas[nome] = b;
    C.entra({ id: nome, nome, cls: CLS[i], nv: 45, papel: PAPEL_DE[CLS[i]], online: true, visto: 0, mapa: "vale", lugar: "Tresvias", cidade: true, x: i % 3, z: 0, hp: 1, hpMax: 1, mp: 1, mpMax: 1, equip: {} }, b);
  });
  const erro = (q: string) => { const l = av[q] ?? []; const e = [...l].reverse().find((a) => a.t === "erro"); av[q] = []; return e && e.t === "erro" ? e.texto : ""; };
  const pede = (q: string, p: Pedido) => (av[q] = [], C.pede(q, p), erro(q));
  const aceita = (q: string, sim = true) => { const c = C.visao(q)!.convites[0]; return c ? pede(q, { t: "convite", id: c.id, sim }) : "sem convite"; };
  return { C, bolsas, av, pede, aceita, anda: (s: number) => C.passa((t += s * 1000)) };
}
{ // masmorra de grupo: três que já estão juntos entram na hora em que o líder aperta, sem o minuto de espera
  const { C, pede, aceita, anda } = mundo(); const abriu: string[][] = []; C.abreEspecial = (_n, quem) => void abriu.push([...quem].sort());
  pede("Ana", { t: "grupo.convida", nome: "Caio" }), aceita("Caio"), pede("Ana", { t: "grupo.convida", nome: "Eli" }), aceita("Eli");
  ok("só o líder põe na fila", pede("Caio", { t: "fila.entra", quais: ["aqueduto"] })); pede("Dora", { t: "fila.entra", quais: ["aqueduto"] });
  ok("o líder põe", !pede("Ana", { t: "fila.entra", quais: ["aqueduto"] })); anda(1);
  const c = C.visao("Caio")!.chamada; ok("a chamada vem na hora, só pros três", c && c.quem.length === 3 && c.quem.filter((q) => q.sim).length === 1); ok("quem apertou já disse sim", C.visao("Ana")!.chamada?.respondi && !c?.respondi);
  pede("Caio", { t: "fila.responde", sim: true }); ok("não abre sem todos", !abriu.length); pede("Eli", { t: "fila.responde", sim: true }); ok("abre com os três", abriu.length === 1 && abriu[0].join() === "Ana,Caio,Eli"); ok("quem estava na fila continua nela", C.visao("Dora")!.fila);
  pede("Ana", { t: "fila.entra", quais: ["aqueduto"], completa: true }); anda(1); ok("completar espera gente", !C.visao("Ana")!.chamada && C.visao("Ana")!.fila?.completa);
  pede("Ana", { t: "fila.entra", quais: ["aqueduto"] }); anda(1); ok("cansou de esperar: entra na hora", C.visao("Ana")!.chamada?.quem.length === 3);
}
{ // grupo
  const { C, pede, aceita, anda } = mundo();
  pede("Ana", { t: "grupo.convida", nome: "bento" }), ok("convite sem ligar pra maiúscula", C.visao("Bento")!.convites.length === 1);
  aceita("Bento"), ok("entrou no grupo", C.visao("Ana")!.grupo?.membros.length === 2);
  ok("só o líder convida", pede("Bento", { t: "grupo.convida", nome: "Caio" }).includes("líder"));
  for (const q of ["Caio", "Dora", "Fábio", "Eli"]) pede("Ana", { t: "grupo.convida", nome: q }), aceita(q);
  ok("cabem seis", C.visao("Eli")!.grupo?.membros.length === GRUPO_MAX), ok("o sétimo não", pede("Ana", { t: "grupo.convida", nome: "Gil" }).includes("cheio"));
  const x = C.reparte("Ana", 1000, 45); ok("XP repartido", x.length === 6 && x.every((q) => q.xp === Math.round(1000 * parteXp(6)))), ok("cada pessoa a mais aumenta o que o grupo rende", [2, 3, 4, 5, 6].every((n) => parteXp(n) * n > parteXp(n - 1) * (n - 1)));
  C.atualiza("Eli", { x: 400 }), ok("quem está longe não ganha", C.reparte("Ana", 1000, 45).length === 5), C.atualiza("Eli", { x: 0 });
  { const f = (C as unknown as { f(id: string): { nv: number } }).f("Eli"), era = f.nv; C.atualiza("Eli", { nv: 50 }); const g = C.reparte("Ana", 1000, 39), e = g.find((q) => q.id === "Eli")!; ok("bicho fraco: cada um do grupo ganha pelo próprio nível", e.xp === Math.round(1000 * parteXp(g.length) * 0.05) && g.some((q) => q.xp > e.xp * 5)), C.atualiza("Eli", { nv: era }); }
  C.atualiza("Dora", { nv: 10 }), ok("quem está muito abaixo não é carregado", !C.reparte("Ana", 1000, 45).some((q) => q.id === "Dora"));
  ok("só o líder escolhe a masmorra", pede("Bento", { t: "grupo.modo", modo: "grupo" }).includes("líder")), pede("Ana", { t: "grupo.modo", modo: "grupo" }), ok("masmorra de grupo ligada", C.visao("Bento")!.grupo?.modo === "grupo");
  pede("Ana", { t: "grupo.sai" }), ok("a liderança passa", C.visao("Bento")!.grupo?.lider === "Bento");
  pede("Bento", { t: "grupo.saque", saque: "rodizio" }); ok("rodízio dá a volta", new Set([0, 1, 2, 3, 4].map(() => C.vez("Bento"))).size === 5);
  for (const q of ["Caio", "Dora", "Fábio"]) pede("Bento", { t: "grupo.expulsa", id: q }); pede("Eli", { t: "grupo.sai" }), ok("sozinho não é grupo", !C.visao("Bento")!.grupo);
  pede("Bento", { t: "grupo.convida", nome: "Caio" }), aceita("Caio"), ok("dois não fazem masmorra de grupo", pede("Bento", { t: "grupo.modo", modo: "grupo" }).includes("3 pessoas")), pede("Caio", { t: "grupo.sai" });
  pede("Ana", { t: "grupo.convida", nome: "Bento" }), anda(31), ok("convite vence", !C.visao("Bento")!.convites.length);
}
{ // procurar grupo
  const { C, pede, aceita } = mundo();
  pede("Ana", { t: "anuncio.poe", alvo: "Castelo dos Desertores", nota: "sem pressa", quer: { tanque: 0, suporte: 1, atacante: 1 } });
  const a = C.visao("Bento")!.anuncios[0]; ok("anúncio no quadro", a?.alvo === "Castelo dos Desertores");
  ok("papel que não procuram", pede("Gil", { t: "anuncio.pede", id: a.id }).includes("tanque")), pede("Bento", { t: "anuncio.pede", id: a.id }), aceita("Ana");
  ok("a vaga preenchida sai", C.visao("Caio")!.anuncios[0]?.quer.suporte === 0), pede("Caio", { t: "anuncio.pede", id: a.id }), aceita("Ana"), ok("quadro cheio, anúncio fora", !C.visao("Dora")!.anuncios.length);
}
{ // amigos e ignorados
  const { C, pede, aceita, av } = mundo();
  pede("Ana", { t: "amigo.pede", nome: "Bento" }), aceita("Bento"), ok("amizade é dos dois lados", C.visao("Ana")!.amigos.length === 1 && C.visao("Bento")!.amigos.length === 1);
  C.sai("Bento"), ok("amigo fora aparece fora", !C.visao("Ana")!.amigos[0].online), ok("não se convida quem saiu", pede("Ana", { t: "grupo.convida", nome: "Bento" }).includes("não está"));
  pede("Caio", { t: "ignora", nome: "Dora", sim: true }), av.Caio = [], pede("Dora", { t: "fala", canal: "local", texto: "oi" }), pede("Dora", { t: "fala", canal: "sussurro", para: "Caio", texto: "oi" });
  ok("ignorado não é ouvido", !av.Caio.some((q) => q.t === "texto")), ok("nem convida", !!pede("Dora", { t: "grupo.convida", nome: "Caio" }));
  for (let i = 0; i < 6; i++) pede("Eli", { t: "fala", canal: "local", texto: "a" + i }); ok("trava de enxurrada", pede("Eli", { t: "fala", canal: "local", texto: "b" }).includes("Calma"));
}
{ // guilda
  const { C, pede, aceita, bolsas } = mundo(), brasao = { forma: 0, campo: 1, c1: 0, c2: 2, simbolo: 3, cs: 9 };
  ok("brasão torto não passa", !!pede("Ana", { t: "guilda.cria", nome: "Casa do Lobo", sigla: "LOBO", brasao: { ...brasao, c1: 99 } }));
  pede("Ana", { t: "guilda.cria", nome: "Casa do Lobo", sigla: "lobo", brasao }), ok("fundou e pagou", C.visao("Ana")!.guilda?.sigla === "LOBO" && bolsas.Ana.d.gold === 1e6 - GUILDA_OURO);
  ok("nome repetido", pede("Bento", { t: "guilda.cria", nome: "casa do lobo", sigla: "LB", brasao }).includes("Já existe"));
  for (const q of ["Bento", "Caio"]) pede("Ana", { t: "guilda.convida", nome: q }), aceita(q);
  ok("recruta não convida", pede("Bento", { t: "guilda.convida", nome: "Dora" }).includes("cargo")), pede("Ana", { t: "guilda.cargo", id: "Bento", cargo: "oficial" });
  ok("oficial tira recruta, não o Mestre", !!pede("Bento", { t: "guilda.expulsa", id: "Ana" }) && !pede("Bento", { t: "guilda.cargo", id: "Caio", cargo: "veterano" })), ok("oficial não faz oficial", !!pede("Bento", { t: "guilda.cargo", id: "Caio", cargo: "oficial" }));
  ok("Mestre não sai largando", pede("Ana", { t: "guilda.sai" }).includes("Mestre")), pede("Ana", { t: "guilda.cargo", id: "Bento", cargo: "mestre" }), ok("um Mestre só", C.visao("Ana")!.guilda!.membros.filter((m) => m.cargo === "mestre").length === 1);
  pede("Ana", { t: "guilda.doa", pct: 50 }); const r = C.reparte("Ana", 4e6, 45)[0]; ok("doação sai do XP e sobe a guilda", r.xp === 2e6 && nivelGuilda(C.guildaDe("Ana")!.xp)[0] === 2);
  const D = new Central(() => {}); D.abre(JSON.parse(JSON.stringify(C.guarda()))), ok("guarda e abre", D.guildaDe("Caio")?.nome === "Casa do Lobo");
}
{ // troca
  const { C, pede, aceita, anda, bolsas } = mundo(), uid = bolsas.Ana.d.inv[1].item.uid;
  pede("Ana", { t: "troca.pede", id: "Bento" }), aceita("Bento"), pede("Ana", { t: "troca.poe", uid }), pede("Bento", { t: "troca.ouro", n: 5000 }), ok("não trava na hora", !!pede("Ana", { t: "troca.trava" }));
  anda(3), pede("Ana", { t: "troca.trava" }), pede("Bento", { t: "troca.trava" }), pede("Bento", { t: "troca.ouro", n: 1 }), ok("mudou, destravou", !C.visao("Ana")!.troca!.meu.travou), ok("sem travar não confirma", !!pede("Ana", { t: "troca.confirma" }));
  pede("Bento", { t: "troca.ouro", n: 5000 }), anda(3); for (const q of ["Ana", "Bento"]) pede(q, { t: "troca.trava" }); for (const q of ["Ana", "Bento"]) pede(q, { t: "troca.confirma" });
  ok("trocou", bolsas.Ana.d.gold === 1005000 && bolsas.Bento.d.gold === 995000 && bolsas.Bento.d.inv.filter((e) => e.item.tpl === "montante-enferrujado").length === 2);
}
{ // leilão: anuncia, compra parte, vende com o dono fora, tira, vence, e nada se perde
  const { C, bolsas, av, pede, anda } = mundo(), A = bolsas.Ana.d, B = bolsas.Bento.d, it = A.inv.find((e) => e.item.qty === 50)!.item, tenho = (d: typeof A, tpl: string) => d.inv.filter((e) => e.item.tpl === tpl).reduce((s, e) => s + e.item.qty, 0);
  A.rec = { "minerio-cru": 40 };
  ok("anuncia", !pede("Ana", { t: "leilao.poe", uid: it.uid, qtd: 30, preco: 100 })), ok("a coisa sai da mochila e a taxa é paga", tenho(A, it.tpl) === 20 && A.gold === 1e6 - 60);
  ok("recurso também", !pede("Ana", { t: "leilao.poe", rec: "minerio-cru", qtd: 40, preco: 7 })), ok("e sai do saco", !A.rec["minerio-cru"]);
  ok("não anuncia o que não tem", !!pede("Ana", { t: "leilao.poe", rec: "minerio-cru", qtd: 1, preco: 7 }) && !!pede("Ana", { t: "leilao.poe", uid: "nada", qtd: 1, preco: 7 }) && !!pede("Ana", { t: "leilao.poe", uid: it.uid, qtd: 99, preco: 7 }));
  ok("preço torto não passa", [0, -5, 1.5, NaN, 1e12].every((preco) => !!pede("Ana", { t: "leilao.poe", uid: it.uid, qtd: 1, preco })));
  C.sai("Ana"), C.pede("Bento", { t: "leilao.ve", rev: 0 }), ok("o livro chega em quem abre", av.Bento.some((q) => q.t === "leilao" && q.p.lotes.length === 2)); const [p1, m1] = [...C.lotes];
  ok("compra parte com o dono fora do jogo", !pede("Bento", { t: "leilao.compra", id: p1.id, qtd: 10, preco: 100 }) && tenho(B, it.tpl) === 60 && B.gold === 1e6 - 1000), ok("o que sobrou continua à venda", p1.qtd === 20);
  ok("preço que mudou, quantidade demais: não", !!pede("Bento", { t: "leilao.compra", id: p1.id, qtd: 1, preco: 1 }) && !!pede("Bento", { t: "leilao.compra", id: p1.id, qtd: 21, preco: 100 }));
  ok("compra recurso", !pede("Bento", { t: "leilao.compra", id: m1.id, qtd: 40, preco: 7 }) && B.rec!["minerio-cru"] === 40), ok("vendido some", !!pede("Bento", { t: "leilao.compra", id: m1.id, qtd: 1, preco: 7 }));
  const guardado = JSON.parse(JSON.stringify(C.guarda())), D = new Central(() => {}); D.abre(guardado), ok("servidor que reabre lembra de tudo", D.lotes.length === 1 && D.temNoLeilao("Ana"));
  const era = A.gold; C.entra({ ...C.contas.get("Ana")!.f }, bolsas.Ana); ok("avisa quem volta", av.Ana.some((q) => q.t === "texto" && q.texto.includes("leiloeiro")));
  ok("retira o ouro da venda, menos 12%", !pede("Ana", { t: "leilao.saca" }) && A.gold === era + 880 + 246), ok("só uma vez", !!pede("Ana", { t: "leilao.saca" }) && A.gold === era + 1126 && C.cofreLeilao === 60 + 10 + 154), ok("o cofre sobrevive a reabrir", D.cofreLeilao === C.cofreLeilao), ok("a barraca rende mais que o leilão, em qualquer preço", [10, 300, 1000, 5000, 2e4, 1e6].every((t) => naBarraca(t) - BANCA_TAXA > liquido(t)));
  ok("ninguém tira o anúncio dos outros", !!pede("Bento", { t: "leilao.tira", id: p1.id }) && C.lotes.length === 1), ok("nem compra o próprio", !!pede("Ana", { t: "leilao.compra", id: p1.id, qtd: 1, preco: 100 }));
  ok("tira o próprio, e volta", !pede("Ana", { t: "leilao.tira", id: p1.id }) && tenho(A, it.tpl) === 40 && !C.lotes.length);
  pede("Ana", { t: "leilao.poe", uid: A.inv.find((e) => e.item.tpl === it.tpl)!.item.uid, qtd: 5, preco: 9 }), anda(90 * 86400), ok("três meses depois continua à venda", C.lotes.length === 1 && tenho(A, it.tpl) === 35), pede("Ana", { t: "leilao.tira", id: C.lotes[0].id }), pede("Ana", { t: "leilao.saca" }), ok("tirou, e volta inteiro", tenho(A, it.tpl) === 40);
  { const u = () => A.inv.find((e) => e.item.tpl === it.tpl)!.item.uid; for (let i = 0; i < LEILAO.porPessoa; i++) pede("Ana", { t: "leilao.poe", uid: u(), qtd: 1, preco: 9 }); ok("limite por pessoa", C.lotes.length === LEILAO.porPessoa && /limite|anúncios/.test(pede("Ana", { t: "leilao.poe", uid: u(), qtd: 1, preco: 9 }))); for (const q of [...C.lotes]) pede("Ana", { t: "leilao.tira", id: q.id }); ok("e nada se perde", tenho(A, it.tpl) === 40); }
  { const g = JSON.parse(JSON.stringify(C.guarda())); g.leilao.lotes = [{ id: 7, dono: "Ana", nome: "Ana", rec: "minerio-cru", qtd: 3, preco: 5, ate: 1 }]; const E = new Central(() => {}); E.abre(g); E.passa(Date.now() + 9e9); ok("anúncio de antes, com prazo vencido, fica à venda", E.lotes.length === 1 && !("ate" in E.lotes[0])); }
  C.leiloeiro = () => false, ok("longe do leiloeiro, nada", !!pede("Ana", { t: "leilao.poe", uid: it.uid, qtd: 1, preco: 5 }) && !!pede("Ana", { t: "leilao.saca" }));
}
{ // barraca e dado
  const { C, pede, aceita, bolsas, anda } = mundo(), it = bolsas.Ana.d.inv[0].item;
  pede("Ana", { t: "barraca.abre", nome: "Poções", itens: [{ uid: it.uid, preco: 100 }] }), ok("a mercadoria sai da mochila", bolsas.Ana.d.inv.length === 2), ok("e volta no salvamento", C.comBanca("Ana", bolsas.Ana.d.inv).length === 3);
  pede("Bento", { t: "barraca.compra", dono: "Ana", uid: it.uid, qtd: 20 }), ok("vendeu com imposto", bolsas.Bento.d.gold === 1e6 - 2000 && bolsas.Ana.d.gold === 1e6 - BANCA_TAXA + 1940);
  ok("não compra o que não tem", !!pede("Bento", { t: "barraca.compra", dono: "Ana", uid: it.uid, qtd: 31 })), pede("Ana", { t: "barraca.fecha" }), ok("o resto volta", bolsas.Ana.d.inv.some((e) => e.item.tpl === it.tpl && e.item.qty === 30));
  C.atualiza("Ana", { cidade: false }), ok("só na cidade", !!pede("Ana", { t: "barraca.abre", nome: "", itens: [] }));
  pede("Caio", { t: "grupo.convida", nome: "Dora" }), aceita("Dora"); const p: ItemInstance = { uid: "raro", tpl: "montante-enferrujado", qty: 1, grade: "raro" };
  ok("sorteio abre", C.sorteia("Caio", p)), pede("Caio", { t: "sorteio", id: C.visao("Caio")!.sorteios[0].id, quer: false }), pede("Dora", { t: "sorteio", id: C.visao("Dora")!.sorteios[0].id, quer: true }), anda(1), ok("quem quis levou", bolsas.Dora.d.inv.some((e) => e.item.grade === "raro"));
  // chefe: o dado é de quem lutou, sem precisar de grupo, e só recebe a pergunta quem pode usar
  const q = ["Ana", "Bento", "Caio"], cls = (n: string) => C.contas.get(n)!.f.cls, so = Object.values(ITEM_TPL).find((t) => t.slot && t.classes?.includes(cls("Ana")) && !t.classes.includes(cls("Bento")) && !t.classes.includes(cls("Caio")))!;
  ok("dado de chefe abre sem grupo", C.sorteiaEntre(q, { uid: "chefe", tpl: so.id, qty: 1, grade: "raro" })), ok("só pergunta pra quem usa", C.visao("Ana")!.sorteios.length === 1 && !C.visao("Bento")!.sorteios.length && !C.visao("Caio")!.sorteios.length);
  pede("Ana", { t: "sorteio", id: C.visao("Ana")!.sorteios[0].id, quer: true }), anda(1), ok("quem usa levou", bolsas.Ana.d.inv.some((e) => e.item.tpl === so.id));
  const nin = { uid: "ninguem", tpl: "", qty: 1, grade: "raro" as const }; nin.tpl = Object.values(ITEM_TPL).find((t) => t.slot && t.classes && !q.some((n) => t.classes!.includes(cls(n))))!.id;
  C.sorteiaEntre(q, nin), ok("se ninguém usa, todos podem", q.every((n) => C.visao(n)!.sorteios.length === 1)); for (const n of q) pede(n, { t: "sorteio", id: C.visao(n)!.sorteios[0].id, quer: false }); anda(1);
}
// ---- tudo ao acaso
for (const semente of [1, 2, 3, 4]) {
  const { C, bolsas, anda, av } = mundo(semente), feito = (f: string) => Object.values(av).flat().filter((q) => q.t === "texto" && q.texto.startsWith(f)).length, r = new Rng(semente * 77), um = <T,>(l: T[]) => l[Math.floor(r.range(0, l.length - 1e-6))], ni = (a: number, b: number) => Math.floor(r.range(a, b + 0.999));
  const gav = () => C.guarda().leilao!.gavetas.map((q) => q[1]), ouro = () => Object.values(bolsas).reduce((s, b) => s + b.d.gold, 0) + gav().reduce((s, g) => s + g.ouro, 0), itens = () => { let s = C.lotes.reduce((t, q) => t + q.qtd, 0) + gav().reduce((t, g) => t + g.itens.reduce((k, it) => k + it.qty, 0), 0); for (const [q, b] of Object.entries(bolsas)) for (const e of C.comBanca(q, b.d.inv)) s += e.item.qty; return s; }, antes = itens();
  let max = ouro(), ruim = "";
  for (let i = 0; i < 10000 && !ruim; i++) {
    const q = um(NOMES), o = um(NOMES), inv = bolsas[q].d.inv, item = inv.length ? um(inv).item : null, v = C.visao(q)!;
    const l: Pedido[] = [{ t: "grupo.convida", nome: o }, { t: "grupo.sai" }, { t: "grupo.expulsa", id: o }, { t: "grupo.lider", id: o }, { t: "amigo.pede", nome: o }, { t: "guilda.cria", nome: "Guilda " + um(["Um", "Dois"]), sigla: um(["UM", "DOI"]), brasao: { forma: 0, campo: 0, c1: 0, c2: 0, simbolo: 0, cs: 0 } }, { t: "guilda.convida", nome: o }, { t: "guilda.cargo", id: o, cargo: um(["mestre", "oficial", "membro"]) }, { t: "guilda.sai" }, { t: "guilda.expulsa", id: o },
      { t: "troca.pede", id: o }, { t: "troca.trava" }, { t: "troca.confirma" }, { t: "troca.ouro", n: ni(0, 2e6) }, { t: "troca.poe", uid: item?.uid ?? "x", qtd: ni(1, 60) }, { t: "troca.cancela" }, { t: "barraca.abre", nome: "x", itens: item ? [{ uid: item.uid, preco: ni(1, 900) }] : [] }, { t: "barraca.fecha" }, { t: "barraca.compra", dono: o, uid: C.bancas.get(o)?.itens[0]?.item.uid ?? "x", qtd: ni(1, 20) }];
    if (v.convites.length && r.range(0, 1) < 0.4) C.pede(q, { t: "convite", id: v.convites[0].id, sim: r.range(0, 1) < 0.8 });
    else if (v.troca && r.range(0, 1) < 0.85) {
      // põe ouro e item na mesa antes de travar: troca vazia não prova nada
      const m = v.troca.meu, vazio = !m.ouro && !m.itens.length;
      C.pede(q, vazio ? (item && r.range(0, 1) < 0.5 ? { t: "troca.poe", uid: item.uid, qtd: ni(1, item.qty) } : { t: "troca.ouro", n: ni(1, bolsas[q].d.gold) }) : m.travou && v.troca.dele.travou ? { t: "troca.confirma" } : { t: "troca.trava" });
    }
    else if (r.range(0, 1) < 0.2) { const k = C.lotes.length ? um(C.lotes) : null, d = r.range(0, 1); C.pede(q, k && d < 0.55 ? { t: "leilao.compra", id: k.id, qtd: ni(1, Math.min(9, k.qtd)), preco: k.preco } : k && d < 0.65 ? { t: "leilao.tira", id: k.id } : d < 0.75 || !item ? { t: "leilao.saca" } : { t: "leilao.poe", uid: item.uid, qtd: ni(1, item.qty), preco: ni(1, 900) }); }
    else C.pede(q, um(l));
    if (r.range(0, 1) < 0.01) { const w = um(NOMES), f = C.contas.get(w)!.f; f.online ? C.sai(w) : C.entra({ ...f }, bolsas[w]); }
    anda(r.range(0, 1.6));
    const agora = ouro();
    if (agora > max) ruim = `nasceu ouro no pedido ${i}`; max = agora;
    if (i % 20 === 0) {
      if (itens() !== antes) ruim = `item sumiu ou nasceu por volta do pedido ${i}: ${antes} → ${itens()}`;
      const em = [...C.grupos.values()].flatMap((g) => g.membros); if (new Set(em).size !== em.length) ruim = "alguém em dois grupos";
      if ([...C.grupos.values()].some((g) => g.membros.length < 2 || g.membros.length > GRUPO_MAX || !g.membros.includes(g.lider))) ruim = "grupo torto";
      if ([...C.guildas.values()].some((g) => g.membros.filter((m) => m.cargo === "mestre").length !== 1)) ruim = "guilda sem um Mestre só";
      if (Object.values(bolsas).some((b) => b.d.gold < 0)) ruim = "ouro negativo";
    }
  }
  const fez = [feito("Troca feita"), feito("Comprou"), feito("O grupo se desfez"), feito("Vendeu no leilão")];
  if (process.env.VER) console.log("semente", semente, "trocas, vendas, grupos desfeitos:", fez.join(" "));
  ok("o acaso mexeu em tudo", fez.every((q) => q >= 10)); // sem isto a prova passaria até com tudo parado
  ok("ao acaso, semente " + semente + (ruim && ": " + ruim), !ruim);
}
console.log(falhas ? `Social: ${falhas} de ${provas} provas falharam.` : `Social conferido: ${provas} provas, 40 mil pedidos ao acaso. Nenhum ouro nem item nasceu ou sumiu.`);
if (falhas) process.exit(1);

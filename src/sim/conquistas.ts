import { tituloArena } from "./social/arena";
import type { Character, CharacterData } from "./character";
import { INV_H, INV_W } from "./inventory";
import { makeEquip } from "./loot";
import { ITEM_TPL, tpl } from "./data/items";
import { MONSTERS } from "./data/monsters";
import { QUESTS } from "./data/people";
import { tierOf } from "./data/extras";
import type { Rng } from "./rng";
import type { Grade, ItemInstance } from "./types";

// CONQUISTAS (REGRAS.md, "Conquistas"). O que se faz jogando vai contando sozinho, do primeiro dia. Cumpriu: o título é seu na hora, e o prêmio espera no painel.
// O prêmio é bolsinha (material, poção e peça sorteada pro nível de quem ganhou) e pouco ouro: o ouro do jogo vem da caça.
export type Bolsinha = "bronze" | "prata" | "ouro";
export type CatC = "caca" | "chefes" | "masmorras" | "caminho" | "oficio" | "duelo";
export const CATS: [CatC, string][] = [["caca", "Caça"], ["chefes", "Chefes"], ["masmorras", "Masmorras"], ["caminho", "Caminho"], ["oficio", "Ofícios"], ["duelo", "Duelos"]];
export interface Conquista { id: string; nome: string; desc: string; cat: CatC; meta: number; bolsa: Bolsinha; titulo?: string; mata?: string[]; so?: boolean; tem?: (d: CharacterData) => number }
export const OURO_C: Record<Bolsinha, number> = { bronze: 60, prata: 400, ouro: 1800 };
export const NOME_B: Record<Bolsinha, string> = { bronze: "Bolsinha de Couro", prata: "Bolsinha Azul", ouro: "Bolsinha Real" };

const L: Conquista[] = [];
const caca = (id: string, nome: string, desc: string, meta: number, bolsa: Bolsinha, mata: string[], titulo?: string) => L.push({ id, nome, desc, cat: "caca", meta, bolsa, mata, titulo });
const conta = (cat: CatC, id: string, nome: string, desc: string, meta: number, bolsa: Bolsinha, tem?: (d: CharacterData) => number, titulo?: string) => L.push({ id, nome, desc, cat, meta, bolsa, tem, titulo });
const abates = (d: CharacterData) => d.feitos?.a ?? 0;

// ---- caça
conta("caca", "caca-1", "Primeiro sangue", "Derrube 10 inimigos.", 10, "bronze", abates);
caca("aranhas", "Vassoura na mão", "Derrube 50 Aranhas das Fendas.", 50, "bronze", ["aranha"], "Mata-Aranhas");
caca("lobos", "A alcateia diminuiu", "Derrube 100 lobos, cinzentos ou negros.", 100, "bronze", ["lobo", "lobo-negro"], "Pele de Lobo");
caca("ursos", "Abraço apertado", "Derrube 60 ursos.", 60, "bronze", ["urso", "urso-negro"], "Garra de Urso");
caca("bandidos", "Estrada limpa", "Derrube 150 bandidos na Estrada Velha.", 150, "bronze", ["bandido", "besteiro-bandido", "batedor-bandido"], "Guarda da Estrada");
caca("ogros", "Menos barulho no Morro", "Derrube 150 ogros.", 150, "prata", ["ogro", "ogro-atirador", "ogro-filhote"], "Quebra-Ogro");
caca("baixada", "Que descansem", "Derrube 200 mortos e corrompidos na Baixada.", 200, "prata", ["aldeao-corrompido", "espantalho", "coveiro-corrompido", "cao-morto"], "Paz da Baixada");
caca("breu", "Olho acostumado", "Derrube 250 criaturas da Mata do Breu.", 250, "prata", ["lobo-negro", "aranha-gigante", "viuva-cinza", "morcego-tronco", "cogumelo", "lenhador-perdido", "cervo", "urso-negro"], "Olhos do Breu");
caca("brejo", "Bota encharcada", "Derrube 250 criaturas do Brejo Fundo.", 250, "prata", ["sapo-boi", "sanguessuga", "lagarto-brejo", "mosquito", "afogado-brejo", "catador-brejo"], "Pé na Lama");
caca("desertores", "Baixa na tropa", "Derrube 300 desertores em Altamonte.", 300, "prata", ["desertor", "cavaleiro-desertor", "arqueiro-desertor"], "Justiça de Altamonte");
caca("floresta", "O mato abre caminho", "Derrube 300 criaturas da Floresta Funda.", 300, "prata", ["galhudo", "lodo-musgo", "vigia-pedra", "sombra-mato", "troll-raiz", "tronco-vivo"], "Voz da Floresta");
caca("salinas", "Boca seca", "Derrube 300 criaturas das Salinas Mortas.", 300, "prata", ["encrostado", "ferrao-sal", "diabrete-seco", "viuva-cais", "golem-sal", "olho-vidro"], "Sal na Lâmina");
caca("goblins", "Fim de turno", "Derrube 350 goblins em Ferrovale.", 350, "ouro", ["goblin", "goblin-estopim", "goblin-feitor", "goblin-porta", "foguista"], "Fim de Turno");
caca("passo", "Fôlego curto", "Derrube 350 criaturas da Subida do Passo.", 350, "ouro", ["goblin-neve", "ogro-serra", "garra-branca", "gargula-passo", "sineiro-gelo", "bloco-vivo"], "Fôlego de Neve");
caca("garganta", "Água pra quem precisa", "Derrube 400 inimigos da Garganta dos Saqueadores.", 400, "ouro", ["saqueador", "lanceiro-saqueador", "serpe-areia", "atirador-funda", "besta-carga", "curandeira"], "Vento da Garganta");
caca("raro-1", "Aquele tinha nome", "Derrube um inimigo raro, daqueles que têm nome próprio.", 1, "bronze", Object.values(MONSTERS).filter((m) => m.rare).map((m) => m.id));
caca("raro-20", "Faro fino", "Derrube 20 inimigos raros.", 20, "ouro", Object.values(MONSTERS).filter((m) => m.rare).map((m) => m.id), "Faro Fino");
conta("caca", "caca-1000", "Mão pesada", "Derrube 1.000 inimigos.", 1000, "prata", abates, "Mão Pesada");
conta("caca", "caca-10000", "Eles já sabem quem é", "Derrube 10.000 inimigos.", 10000, "ouro", abates, "Terror das Feras");
conta("caca", "caca-50000", "Ninguém contou, mas foi isso", "Derrube 50.000 inimigos.", 50000, "ouro", abates, "Lenda Viva");
// ---- chefes: a primeira vez, com quem for
const CHEFES: [string, string, Bolsinha, string?][] = [["aranha-mae", "Teia rasgada", "bronze", "Fim da Teia"], ["lobo-alfa", "O uivo parou", "bronze", "Queda do Alfa"], ["rei-sepulto", "De volta pra cova", "bronze"], ["varro", "Sem rei na Estrada", "bronze", "Queda de Varro"], ["capataz", "Demitido", "prata"], ["coveiro-mor", "A última cova", "prata", "Última Pá"], ["uivo", "Silêncio no Breu", "prata", "Silêncio do Breu"], ["boca-larga", "Indigesto", "prata"], ["conde", "Agora sem conde", "prata", "Coroa Partida"], ["galhada", "A Floresta se curva", "ouro", "Galhada de Prata"], ["rainha-sal", "Trono derretido", "ouro", "Lágrima de Sal"], ["broca", "Ferrovale respira", "ouro"], ["olho-branco", "Ele não viu chegar", "ouro", "Olho por Olho"], ["khaled", "A Garganta tem outro nome", "ouro", "Fim de Khaled"]];
for (const [id, nome, bolsa, titulo] of CHEFES) L.push({ id: "chefe-" + id, nome, desc: `Vença ${MONSTERS[id].name}.`, cat: "chefes", meta: 1, bolsa, titulo, mata: [id] });
// ---- chefes sem ajuda nenhuma: só o seu dano, e ninguém do grupo por perto
const SO: [string, string, Bolsinha, string][] = [["aranha-mae", "Um contra o ninho", "bronze", "Sem Medo de Teia"], ["lobo-alfa", "Um contra a alcateia", "prata", "Lobo sem Bando"], ["varro", "Pedágio pago na lâmina", "prata", "Sem Escolta"], ["uivo", "Só você e o escuro", "prata", "Luz no Breu"], ["conde", "Duelo de nobres", "ouro", "Honra de Um"], ["khaled", "Ninguém vai acreditar", "ouro", "Um Só Basta"]];
for (const [id, nome, bolsa, titulo] of SO) L.push({ id: "so-" + id, nome, desc: `Vença ${MONSTERS[id].name} sem ajuda de ninguém.`, cat: "chefes", meta: 1, bolsa, titulo, mata: [id], so: true });
conta("chefes", "chefes-25", "Caça grande", "Ajude a vencer 25 chefes.", 25, "prata", (d) => d.feitos?.c ?? 0, "Caça Grande");
conta("chefes", "chefes-200", "Eles é que têm medo", "Ajude a vencer 200 chefes.", 200, "ouro", (d) => d.feitos?.c ?? 0, "Ruína dos Reis");
// ---- masmorras: vencer o último chefe
const FIM: [string, string, string, Bolsinha, string?][] = [["mina", "Mina do Corvo", "cala-bico", "bronze", "Luz da Mina"], ["celeiro", "Celeiro Abandonado", "rangel", "bronze"], ["cripta", "Cripta da Vila Velha", "honorio", "bronze", "Sino da Cripta"], ["esconderijo", "Esconderijo dos Bandidos", "brites", "prata", "Chave da Quarenta"], ["fortim", "Fortim Abandonado", "arslan", "prata", "Muro do Fortim"], ["serraria", "Serraria Velha", "olegario", "prata"], ["casulos", "Casulos do Breu", "leocadia", "prata", "Fio Cortado"], ["moinho", "Moinho Submerso", "damasia", "prata"], ["castelo", "Castelo dos Desertores", "tomas", "ouro", "Portão de Altamonte"], ["pedreira", "Pedreira de Salgema", "esteio", "ouro"], ["pocos", "Poços de Ferrovale", "dona-cinza", "ouro", "Cinza de Dragão"], ["forte", "Forte dos Saqueadores", "a-sede", "ouro", "Fim da Sede"]];
export const FINAIS = FIM.map((q) => q[2]);
for (const [id, onde, chefe, bolsa, titulo] of FIM) L.push({ id: "m-" + id, nome: onde, desc: `Chegue ao fundo e vença ${MONSTERS[chefe].name}.`, cat: "masmorras", meta: 1, bolsa, titulo, mata: [chefe] });
L.push({ id: "m-10", nome: "Já conhece o cheiro", desc: "Termine 10 masmorras.", cat: "masmorras", meta: 10, bolsa: "prata", titulo: "Tocha Acesa", mata: FINAIS }, { id: "m-100", nome: "Mora lá embaixo", desc: "Termine 100 masmorras.", cat: "masmorras", meta: 100, bolsa: "ouro", titulo: "Eco das Profundezas", mata: FINAIS });
conta("masmorras", "m-grupo", "Ombro a ombro", "Vença o último chefe de uma masmorra na versão de grupo.", 1, "ouro", undefined, "Ombro a Ombro");
// ---- caminho
for (const [nv, nome, bolsa, titulo] of [[5, "Botas gastas", "bronze", ""], [10, "Já dá pra montar", "bronze", "Sangue Novo"], [20, "Escolheu um caminho", "prata", "Passo Firme"], [30, "Longe de casa", "prata", "Lâmina Afiada"], [40, "Nome conhecido", "ouro", "Nome de Peso"], [50, "Herança de Aurem", "ouro", "Herança de Aurem"]] as [number, string, Bolsinha, string][]) conta("caminho", "nv-" + nv, nome, `Chegue ao nível ${nv}.`, nv, bolsa, (d) => d.level, titulo || undefined);
// a de masmorra vale uma por chefe, como antes de juntarem (e a parte já entregue na forma antiga não conta de novo)
const feitas = (d: CharacterData) => { const f = d.quests ?? {}; return Object.keys(f).filter((k) => f[k].done).length + QUESTS.reduce((t, q) => t + (q.partes && f[q.id]?.done ? q.partes.filter((p) => !f[p.id]?.done).length - 1 : 0), 0); };
conta("caminho", "missoes-10", "Pode confiar", "Entregue 10 missões.", 10, "bronze", feitas);
conta("caminho", "missoes-60", "Palavra dada", "Entregue 60 missões.", 60, "prata", feitas, "Palavra Dada");
conta("caminho", "mapas-6", "Pó de estrada", "Pise em 6 regiões do mundo.", 6, "prata", (d) => d.viu?.length ?? 1);
conta("caminho", "mapas-12", "O mundo inteiro", "Pise nas 12 regiões do mundo.", 12, "ouro", (d) => d.viu?.length ?? 1, "Pés do Mundo");
conta("caminho", "montaria", "Quatro patas", "Tenha uma montaria.", 1, "bronze", (d) => d.montarias?.length ?? 0);
conta("caminho", "montarias-4", "Estábulo cheio", "Tenha 4 montarias.", 4, "ouro", (d) => d.montarias?.length ?? 0, "Dom das Rédeas");
// ---- ofícios
const melhor = (d: CharacterData) => Math.max(0, ...Object.values(d.of ?? {}).map((q) => q[0]));
conta("oficio", "of-10", "Calo na mão", "Chegue ao nível 10 em um ofício.", 10, "bronze", melhor);
conta("oficio", "of-30", "Todo mundo procura", "Chegue ao nível 30 em um ofício.", 30, "prata", melhor, "Mão de Mestre");
conta("oficio", "of-50", "Ninguém faz melhor", "Chegue ao nível 50 em um ofício.", 50, "ouro", melhor, "Obra-Prima");
conta("oficio", "album-12", "Meia rede", "Pesque 12 espécies diferentes.", 12, "bronze");
conta("oficio", "album-24", "Álbum do pescador", "Pesque as 24 espécies do álbum.", 24, "prata", undefined, "Mestre do Anzol");
conta("oficio", "lenda-1", "Ninguém vai acreditar", "Pesque um peixe lendário.", 1, "prata", undefined, "Bom de História");
conta("oficio", "lenda-6", "Agora acreditam", "Pesque os seis peixes lendários.", 6, "ouro", undefined, "Dono do Rio");
conta("oficio", "colhe-300", "Bolso cheio de terra", "Colete 300 vezes: minério, madeira, erva, couro ou peixe.", 300, "bronze");
conta("oficio", "colhe-3000", "Conhece cada pedra", "Colete 3.000 vezes.", 3000, "ouro", undefined, "Fruto da Terra");
conta("oficio", "obra-1", "Tem o meu nome", "Faça uma peça com as suas mãos.", 1, "bronze");
conta("oficio", "obra-100", "Assinado embaixo", "Faça 100 peças.", 100, "prata", undefined, "Marca do Martelo");
conta("oficio", "obra-fina", "Aquela saiu diferente", "Faça uma peça heroica.", 1, "prata", undefined, "Mão de Ouro");
conta("oficio", "desfaz-100", "Nada se perde", "Desmanche 100 peças.", 100, "prata", undefined, "Nada se Perde");
conta("oficio", "prato-200", "Panela no fogo", "Cozinhe 200 pratos.", 200, "prata", undefined, "Colher de Pau");
conta("oficio", "prato-mestre", "Segredo da casa", "Faça um prato de mestre.", 1, "bronze");
const reforco = (d: CharacterData) => Math.max(0, ...Object.values(d.equip).map((i) => i?.refine ?? 0), ...d.inv.map((i) => i.item.refine ?? 0));
conta("oficio", "mais-7", "Acendeu", "Tenha uma peça +7.", 7, "prata", reforco, "Fio Aceso");
conta("oficio", "mais-10", "A cidade inteira viu", "Tenha uma peça +10.", 10, "ouro", reforco, "Brasa Viva");
conta("oficio", "mais-15", "Coisa de lenda", "Tenha uma peça +15.", 15, "ouro", reforco, "Além do Fogo");
// ---- duelos
const duelos = (d: CharacterData) => d.feitos?.v ?? 0;
conta("duelo", "duelo-1", "Foi só um treino", "Vença um duelo.", 1, "bronze", duelos);
conta("duelo", "duelo-20", "Procura-se rival", "Vença 20 duelos.", 20, "prata", duelos, "Lâmina de Duelo");
conta("duelo", "duelo-100", "Ninguém mais aceita", "Vença 100 duelos.", 100, "ouro", duelos, "Sem Rival");

export const CONQUISTAS: readonly Conquista[] = L, CONQ = new Map(L.map((c) => [c.id, c]));
const DE_QUEM = new Map<string, Conquista[]>();
for (const c of L) for (const m of c.mata ?? []) DE_QUEM.set(m, [...(DE_QUEM.get(m) ?? []), c]);

export const andou = (d: CharacterData, c: Conquista) => Math.min(c.meta, c.tem ? c.tem(d) : d.cont?.[c.id] ?? 0);
export const cumpriu = (d: CharacterData, c: Conquista) => andou(d, c) >= c.meta;
export const pegou = (d: CharacterData, c: Conquista) => !!d.conq?.includes(c.id);
export const tituloDe = (d: Pick<CharacterData, "titulo">) => (d.titulo ? CONQ.get(d.titulo)?.titulo ?? tituloArena(d.titulo) : null);
// soma num contador; passou da meta, para (a ficha não cresce à toa)
export function soma(d: CharacterData, id: string, n = 1) { const c = CONQ.get(id), k = (d.cont ??= {}); if (c && (k[id] ?? 0) < c.meta) k[id] = Math.min(c.meta, (k[id] ?? 0) + n); }
export function abateu(d: CharacterData, monstro: string, sozinho: boolean, grupo: boolean) {
  for (const c of DE_QUEM.get(monstro) ?? []) if (!c.so || sozinho) soma(d, c.id);
  if (grupo && FINAIS.includes(monstro)) soma(d, "m-grupo");
}
// personagem de antes das conquistas: o que as missões entregues provam que ele já derrubou entra na conta, uma vez só
export function semeia(d: CharacterData) {
  if (d.cont) return;
  d.cont = {};
  for (const q of QUESTS) { const s = d.quests?.[q.id]; if (q.partes) { for (const p of q.partes) if (d.quests?.[p.id]?.done || s?.por?.includes(p.monster)) for (const c of DE_QUEM.get(p.monster) ?? []) if (!c.so) soma(d, c.id, 1); } else if (s) for (const c of DE_QUEM.get(q.monster) ?? []) if (!c.so) soma(d, c.id, s.done ? q.n : s.n); }
}
const livres = (ch: Character) => INV_W * INV_H - ch.d.inv.length;
export type Premio = { ok: false; reason: string } | { ok: true; ouro: number; bolsa: Bolsinha };
export function premia(ch: Character, id: string): Premio {
  const c = CONQ.get(id), d = ch.d;
  if (!c) return { ok: false, reason: "" };
  if (pegou(d, c)) return { ok: false, reason: "Este prêmio já foi pego." }; // dois toques seguidos: não é trapaça
  if (!cumpriu(d, c)) return { ok: false, reason: "Essa ainda não está cumprida." };
  if (livres(ch) < 1) return { ok: false, reason: "Mochila cheia." };
  (d.conq ??= []).push(id);
  d.gold += OURO_C[c.bolsa];
  const evs = ch.events.length;
  ch.pickUp({ uid: ch.uid(), tpl: `bolsa-${c.bolsa}`, qty: 1, nv: d.level });
  ch.events.length = evs;
  return { ok: true, ouro: OURO_C[c.bolsa], bolsa: c.bolsa };
}
// ------------------------------------------------------------------ abrir a bolsinha
// `nv`: o nível de quem ganhou. Guardar pra abrir mais forte não adianta, e dar pra outro também não
const PECA: Record<Bolsinha, { chance: number; grau: Partial<Record<Grade, number>> }> = { bronze: { chance: 0.35, grau: { comum: 40, encantado: 52, raro: 8 } }, prata: { chance: 0.8, grau: { encantado: 66, raro: 31, heroico: 3 } }, ouro: { chance: 1, grau: { raro: 78, heroico: 21, lendario: 1 } } };
export type Aberta = { ok: false; reason: string } | { ok: true; veio: ItemInstance[]; bolsa: Bolsinha };
export function abre(ch: Character, uid: string, rng: Rng): Aberta {
  const it = ch.d.inv.find((e) => e.item.uid === uid)?.item, bolsa = it && (tpl(it.tpl).bolsa as Bolsinha | undefined);
  if (!it || !bolsa) return { ok: false, reason: "Essa bolsinha já foi aberta." };
  if (livres(ch) < 3) return { ok: false, reason: "Abra espaço na mochila: precisa de 3 lugares." };
  const nv = Math.max(1, Math.min(it.nv ?? 1, ch.d.level)), tier = tierOf(nv), k = { bronze: 1, prata: 2, ouro: 3 }[bolsa], tam = nv >= 42 ? "f" : nv >= 28 ? "g" : nv >= 18 ? "r" : nv >= 10 ? "m" : "p", veio: ItemInstance[] = [];
  const poe = (id: string, qty: number) => void (ITEM_TPL[id] && veio.push({ uid: ch.uid(), tpl: id, qty }));
  const l = [() => poe(`pocao-vida-${tam}`, 4 * k + rng.int(0, 3)), () => poe(`pocao-mana-${tam}`, 4 * k + rng.int(0, 2)), () => poe(`pedra-refino-${tier}`, 2 * k + rng.int(0, k)), () => poe(`essencia-${tier}`, 2 * k + rng.int(0, k)), () => poe("martelo-desmanche", 10 * k)];
  for (let i = 0; i < 2; i++) l.splice(Math.floor(rng.next() * l.length), 1)[0]();
  if (bolsa !== "bronze" && rng.chance(bolsa === "ouro" ? 0.25 : 0.06)) veio.pop(), poe(rng.pick([`bencao-${tier}`, `precisao-${tier}`, `solvente-${tier}`]), 1);
  if (rng.chance(PECA[bolsa].chance)) {
    const cands = Object.values(ITEM_TPL).filter((t) => t.slot && ["weapon", "armor", "shield"].includes(t.kind) && !t.fonte && t.level <= nv && t.level >= Math.min(nv - 6, 40) && (!t.classes || t.classes.includes(ch.d.cls)));
    if (cands.length) { const t = rng.pick(cands); veio.push(makeEquip(t.id, t.slot!, t.level, rng, ch.uid(), false, rng.weighted(PECA[bolsa].grau as Record<string, number>) as Grade)); }
  }
  ch.dropItem(uid);
  const evs = ch.events.length; // quem conta o que veio é a bolsinha: sem um "pegou" pra cada coisa
  for (const v of veio) ch.pickUp({ ...v });
  ch.events.length = evs;
  return { ok: true, veio, bolsa };
}

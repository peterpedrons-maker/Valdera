import { DESPERTAR } from "./fabrico";
import { TIER_NV } from "./extras";
import { ITEM_TPL } from "./items";
import { COLETAS, FERRAMENTA, GRAUS, NIVEL_T, OFICIOS, RECEITAS, RECURSO, REGIOES, type OficioId, type Oficina, type Receita } from "./oficios";
import { NOME_MAPA } from "./passagens";
import { PEOPLE, type Person } from "./people";
import { CULTURAS } from "./terreno";

// ONDE USAR E ONDE CONSEGUIR (REGRAS.md, "Fichas"). Tudo sai das regras que já existem (receitas, balcões, lojas, regiões de coleta): receita ou loja nova aparece nas
// fichas sozinha. Só o que cai de monstro está escrito à mão, em CAI. A janela é src/ui/Onde.tsx
export type Serv = "reforco" | "passa" | "runa" | "desmancha" | "lendaria" | "forja" | "costura" | "runas" | "ervas" | "cozinha" | "moinho" | "vende" | "armazem" | "leilao" | "voo";
const oficina = (o: Oficina) => (p: Person) => p.oficina === o, refino = (p: Person) => p.service === "refino", grava = (p: Person) => p.service === "gravacao";
// nome no guia, o que é, em que aba do balcão, e quem faz
export const SERV: Record<Serv, { nome: string; diz: string; aba?: string; faz: (p: Person) => boolean }> = {
  reforco: { nome: "Reforçar item (+1 a +15)", diz: "Aumenta os números da arma, do escudo ou da roupa. Gasta Pedra de Refino e ouro; do +7 em diante, também Núcleo de Reforço.", aba: "Reforçar", faz: refino },
  passa: { nome: "Passar o reforço pra outra peça", diz: "Trocou de arma ou de roupa? O reforço da velha vai pra nova, com uma perda pequena.", aba: "Passar reforço", faz: refino },
  runa: { nome: "Pôr runa no encaixe", diz: "A runa dá um atributo a mais. Gasta a runa e Essência Rúnica. Aqui também se abre mais um encaixe e se tira runa velha.", aba: "Gravar", faz: grava },
  runas: { nome: "Fazer runas, tinta e pergaminhos", diz: "Com pedra lisa, tinta, essência e o que cada runa pede.", aba: "Fazer runas", faz: oficina("runas") },
  forja: { nome: "Fazer armas, placas e ferramentas", diz: "Também funde lingote, faz carvão e Pedra de Refino.", aba: "Oficina", faz: oficina("forja") },
  costura: { nome: "Fazer roupa de couro e de pano", diz: "Também curte couro e tece pano.", aba: "Costurar", faz: oficina("costura") },
  ervas: { nome: "Fazer poções e tônicos", diz: "Com as ervas que você colhe.", aba: "Fazer poções", faz: oficina("ervas") },
  cozinha: { nome: "Cozinhar", diz: "Prato dá força por um tempo. O peixe você pesca.", aba: "Cozinha", faz: oficina("cozinha") },
  moinho: { nome: "Moer trigo", diz: "Três de trigo viram duas de farinha. O moinho fica no seu terreno, no Campo Novo.", faz: () => false },
  desmancha: { nome: "Desmanchar item", diz: "Vira material pro seu ofício. Com o Martelo de Desmanche na mochila, dá pra fazer em qualquer lugar.", aba: "Desmanchar", faz: refino },
  lendaria: { nome: "Despertar item lendário", diz: "Em cinco passos ele fica mais forte e solta o poder dele.", aba: "Lendárias", faz: refino },
  vende: { nome: "Vender o que sobrou", diz: "Qualquer comerciante compra. Marque o que não quer mais e venda tudo de uma vez.", aba: "Vender", faz: (p) => !!p.buys },
  leilao: { nome: "Leilão", diz: "Venda pra outros jogadores, mesmo com você fora do jogo.", faz: (p) => p.service === "leilao" },
  armazem: { nome: "Guardar no armazém", diz: "É o mesmo cofre em toda cidade.", faz: (p) => p.service === "armazem" },
  voo: { nome: "Voar de grifo e comprar montaria", diz: "Montaria a partir do nível 10.", faz: (p) => !!p.viagem?.some((v) => v.voo) },
};
export const quemFaz = (s: Serv) => Object.keys(PEOPLE).filter((id) => SERV[s].faz(PEOPLE[id]));

// o que a pessoa faz, em duas ou três palavras: vai embaixo do nome dela no mundo
export function funcaoDe(id: string): string {
  const p = PEOPLE[id]; if (!p) return "";
  if (p.service) return { refino: "Reforça itens", gravacao: "Runas e encaixes", leilao: "Leilão", armazem: "Armazém" }[p.service as "refino"] ?? "";
  if (p.oficina) return { forja: "Forja e ferramentas", costura: "Costura roupas", runas: "Faz runas", ervas: "Poções", cozinha: "Cozinha", moinho: "" }[p.oficina];
  if (p.viagem?.length) return p.viagem.some((v) => v.voo) ? "Grifo e montarias" : "Carroça";
  if (p.sells?.length) return p.sells.some((k) => k.startsWith("pocao-")) ? "Poções" : "Loja";
  return p.buys ? "Loja" : "";
}

export interface Uso { serv: Serv; faz: string; of?: OficioId; nivel?: number } // `nivel`: o menor que alguma dessas receitas pede
const curto = (s: string) => s.replace(/ \((Enferrujado e Bronze|Ferro e Aço|Temperado e Damasco)\)$/, ""), nomeD = (id: string) => RECURSO[id]?.nome ?? ITEM_TPL[id].name;
const ATE = TIER_NV as Record<string, string>;
const junta = (l: string[], max = 3) => (l.length <= max ? l.join(", ").replace(/, ([^,]*)$/, " e $1") : `${l.slice(0, max).join(", ")} e mais ${l.length - max}`);
const POR = new Map<string, Receita[]>(), SAI = new Map<string, Receita>();
for (const r of RECEITAS) { SAI.set(r.sai[0], r); for (const [k] of r.entra) POR.set(k, [...(POR.get(k) ?? []), r]); }
const prontos = new Map<string, Uso[]>();
// pra que serve este item ou recurso, e com quem
export function usosDe(id: string): Uso[] {
  const ja = prontos.get(id); if (ja) return ja;
  const l: Uso[] = [], t = ITEM_TPL[id], ate = t?.tier ? ATE[t.tier] : "", k = id.replace(/-(baixo|medio|alto)$/, "");
  if (k === "pedra-refino") l.push({ serv: "reforco", faz: `Reforçar arma, escudo e roupa ${ate}` });
  if (k === "nucleo") l.push({ serv: "reforco", faz: `Reforçar item ${ate}, do +7 em diante` });
  if (["bencao", "precisao", "oleo-tempera"].includes(k)) l.push({ serv: "reforco", faz: `Usar na hora de reforçar item ${ate}` });
  if (t?.engrave) l.push({ serv: "runa", faz: `Pôr no encaixe de um item ${ate}` });
  if (k === "essencia" || k === "essencia-pura") l.push({ serv: "runa", faz: `Prender a runa no encaixe de item ${ate}` });
  if (k === "cinzel") l.push({ serv: "runa", faz: `Abrir mais um encaixe em item ${ate}` });
  if (k === "solvente") l.push({ serv: "runa", faz: `Limpar o encaixe de item ${ate}` });
  // receitas: junta as da mesma oficina e do mesmo ofício numa linha só
  const por = new Map<string, Receita[]>();
  for (const r of POR.get(id) ?? []) por.set(r.em, [...(por.get(r.em) ?? []), r]);
  for (const [em, rs] of por) {
    const nomes = [...new Set(rs.map((r) => nomeD(r.sai[0])))].map(curto), fams = [...new Set(rs.map((r) => (r.cls ? /^(Armas|Placas|Roupa de \S+)/.exec(r.grupo)?.[0] ?? r.grupo : r.grupo === "Material" ? curto(nomeD(r.sai[0])) : r.grupo)))];
    const ofs = new Set(rs.map((r) => r.of));
    l.push({ serv: em as Serv, faz: `Fazer ${junta(nomes.length <= 5 ? nomes.map((n, i) => (i && nomes.every((q) => q.startsWith("Runa ")) ? n.slice(5) : n)) : fams, nomes.length <= 5 ? 5 : 3)}`, ...(ofs.size === 1 ? { of: rs[0].of, nivel: Math.min(...rs.map((r) => r.nivel)) } : {}) });
  }
  if (k === "reliquia" || RECURSO[id]?.achado && /^(cristal-raro|cerne|flor-rara|tendao-raro)-/.test(id)) l.push({ serv: "reforco", faz: "Reforçar item, do +13 em diante" });
  if (k === "reliquia") l.push({ serv: "passa", faz: "Passar o reforço de peça muito reforçada" });
  if (DESPERTAR.some((p) => p.custa.some(([q]) => q === id))) l.push({ serv: "lendaria", faz: "Despertar item lendário" });
  const fs = COLETAS.flatMap((of) => { const p = FERRAMENTA[of].find((q) => q.custa.some(([c]) => c === id)); return p ? [{ of, p }] : []; });
  if (fs.length) l.push({ serv: "forja", faz: `Melhorar ${junta(fs.map((f) => OFICIOS[f.of].ferramenta), 5)}`, ...(fs.length === 1 ? { of: fs[0].of, nivel: fs[0].p.nivel } : {}) });
  // as outras espécies comuns da faixa valem como o peixe comum (escada, em coleta.ts)
  if (!l.length && /^peixe[bc]-/.test(id)) l.push(...usosDe(id.replace(/^peixe[bc]/, "peixe")));
  // sem receita própria: vale no lugar do mesmo recurso num grau mais simples (escada, em coleta.ts)
  const g = RECURSO[id] && GRAUS.indexOf(RECURSO[id].tier); if (!l.length && g) { const b = id.slice(0, id.lastIndexOf("-")) + "-" + GRAUS[g - 1]; l.push(...usosDe(b).map((u) => ({ ...u, faz: u.faz.includes("no lugar de") ? u.faz : `${u.faz}, no lugar de ${nomeD(b)}` }))); }
  if (!l.length && t?.kind === "material" && id !== "martelo-desmanche" && !t.bolsa) l.push({ serv: "vende", faz: "Vender" });
  prontos.set(id, l);
  return l;
}

// o que cai de monstro (rollDrops, em loot.ts)
const CAI: Record<string, string> = {
  reliquia: "Cai de chefe, monstro raro e líder de lugar de caça", "essencia-pura": "Só cai de chefe", essencia: "Cai de chefe sempre, e às vezes de qualquer monstro", cinzel: "Cai de chefe, e muito raro de monstro do nível 15 em diante",
  nucleo: "Cai de qualquer inimigo, bem raro. Em masmorra cai mais, e de chefe muito mais",
  solvente: "Cai de chefe, e raro de qualquer monstro", bencao: "Cai de chefe, e raro de qualquer monstro", precisao: "Cai de chefe, e muito raro de qualquer monstro", "pedra-refino": "Cai de qualquer monstro",
};
export interface Fonte { txt: string; serv?: Serv; gente?: string[]; of?: OficioId; nivel?: number }
export function fontesDe(id: string): Fonte[] {
  const l: Fonte[] = [], q = RECURSO[id], t = ITEM_TPL[id], k = id.replace(/-(baixo|medio|alto)$/, ""), r = SAI.get(id);
  const vende = Object.keys(PEOPLE).filter((p) => PEOPLE[p].sells?.includes(id));
  if (vende.length) l.push({ txt: "Comprar", gente: vende });
  if (r?.em === "moinho") l.push({ txt: "Moer trigo, no moinho do seu terreno", of: r.of, nivel: r.nivel }); else if (r) l.push({ txt: "Fazer", serv: r.em as Serv, of: r.of, nivel: r.nivel });
  if (q?.of === "plantio") { if (!q.feito) l.push({ txt: "Plantar no seu terreno, no Campo Novo", of: q.of, nivel: CULTURAS.find((c) => c.da === id)?.nivel ?? NIVEL_T[q.tier] }); }
  else if (q && !q.feito) {
    const m = [...new Set(REGIOES.filter((g) => g.of === q.of && g.tier === q.tier && g.mapa).map((g) => NOME_MAPA[g.mapa!]))];
    l.push({ txt: q.of === "couro" ? `${q.achado ? "Achado raro no" : "No"} corpo das feras (${NOME_NIVEL[GRAUS.indexOf(q.tier)]}), com a Faca` : `${q.achado ? "Achado raro em" : "Em"} ${OFICIOS[q.of].ponto[q.tier].toLowerCase()}${m.length ? `: ${junta(m)}` : ""}`, of: q.of, nivel: NIVEL_T[q.tier] });
  }
  if (CAI[k]) l.push({ txt: CAI[k] }); else if (t?.engrave) l.push({ txt: "Cai de chefe, e raro de qualquer monstro" });
  return l;
}
const NOME_NIVEL = ["até o nível 12", "do 13 ao 22", "do 23 ao 32", "do 33 ao 41", "do 42 ao 46", "do 47 em diante"];

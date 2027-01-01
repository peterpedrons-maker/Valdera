import type { EquipSlot, StatKey, Tier } from "../types";
import type { ItemTpl } from "./items";

// Tudo que entra nos sistemas de item (REGRAS.md, seção 12): runas, essência, Relíquia,
// Cinzel, solvente, pergaminhos de refino, Núcleo de Reforço, acessórios e capas. São três faixas, e cada uma é de DOIS materiais inteiros (dono, 01/01/2027: "o tipo
// tem que seguir o item, e não o aprimoramento"): até o 19 Enferrujado e Bronze, do 20 ao 39 Ferro e Aço, do 40 em diante Aço Temperado e Damasco.

// ------------------------------------------------------------------ tiers
export const TIER_NAME: Record<Tier, string> = { baixo: "Enferrujado e Bronze", medio: "Ferro e Aço", alto: "Temperado e Damasco", altissimo: "Altíssimo", supremo: "Supremo" };
export const TIER_NV: Partial<Record<Tier, string>> = { baixo: "do nível 1 ao 19", medio: "do nível 20 ao 39", alto: "do nível 40 ao 50" };
// o resto que se veste em cada faixa: couro, pele e pano não são de metal, e usam a pedra do mesmo nível
export const TIER_SERVE: Partial<Record<Tier, string>> = {
  baixo: "Enferrujado, Bronze, Couro Batido, Pele de Javali e Linho", medio: "Ferro, Aço, Couro Reforçado, Couro Fervido, Pele de Urso, Pele de Lobo Negro, Veludo e Lã Fina",
  alto: "Aço Temperado, Aço Damasco, Couro de Lagarto, Couro de Foca, Pele de Hiena, Pele de Lobo Branco, Algodão Real e Seda",
};
const TIER_MAX: [Tier, number][] = [["baixo", 19], ["medio", 39], ["alto", 60], ["altissimo", 80], ["supremo", 100]];
export const tierOf = (level: number): Tier => TIER_MAX.find(([, n]) => level <= n)![0];

// ------------------------------------------------------------------ gravação
// raridade da runa de cada atributo e valor gravado nos níveis 1 a 4, em item de nível 50
export type Rarity = "facil" | "media" | "dificil" | "muito" | "rarissima";
export const RARITY_NAME: Record<Rarity, string> = { facil: "fácil de achar", media: "raridade média", dificil: "difícil de achar", muito: "muito difícil de achar", rarissima: "raríssima" };
export const RARITY_W: Record<Rarity, number> = { facil: 100, media: 45, dificil: 14, muito: 4, rarissima: 1.2 };
export const ENGRAVE: Partial<Record<StatKey, { r: Rarity; v: [number, number, number, number] }>> = {
  atk: { r: "facil", v: [12, 19, 28, 38] },
  hpMax: { r: "facil", v: [60, 100, 150, 200] },
  def: { r: "facil", v: [9, 15, 22, 30] },
  acc: { r: "media", v: [12, 20, 30, 40] },
  mres: { r: "media", v: [4, 7, 11, 16] },
  hpRegen: { r: "media", v: [5, 9, 14, 20] },
  moveSpd: { r: "media", v: [2, 3, 4.5, 6] },
  block: { r: "media", v: [2, 3, 5, 7] },
  eva: { r: "dificil", v: [8, 13, 19, 26] },
  atkSpd: { r: "dificil", v: [2, 4, 6, 8] },
  pen: { r: "dificil", v: [2, 4, 6, 8] },
  atkPct: { r: "muito", v: [2, 3.5, 5, 7] },
  critDmg: { r: "muito", v: [8, 13, 19, 26] },
  skillDmg: { r: "muito", v: [3, 5, 7.5, 10] },
  critRate: { r: "rarissima", v: [2, 3, 4, 5] },
  critCap: { r: "rarissima", v: [1, 2, 3, 5] },
};
// o que só existe gravado, por espaço (o resto é a mesma lista do sorteio, em loot.ts)
export const ONLY_ENGRAVED: Partial<Record<EquipSlot, StatKey[]>> = { weapon: ["skillDmg", "critCap"], hands: ["critCap"] };
export const SCROLL_NAME: Partial<Record<StatKey, string>> = { atk: "Ataque", hpMax: "Vida", def: "Defesa", acc: "Precisão", mres: "Resistência Mágica", hpRegen: "Regeneração de Vida", moveSpd: "Velocidade de Movimento", block: "Bloqueio", eva: "Esquiva", atkSpd: "Velocidade de Ataque", pen: "Penetração", atkPct: "Ataque em %", critDmg: "Dano Crítico", skillDmg: "Dano de Habilidade", critRate: "Taxa Crítica", critCap: "Limite de Crítico" };
// a runa que grava cada atributo (o id continua "gravacao-…", que é como estava nos saves)
export const RUNA: Partial<Record<StatKey, string>> = { atk: "da Lâmina", hpMax: "do Vigor", def: "da Muralha", acc: "do Olho", mres: "do Véu", hpRegen: "da Seiva", moveSpd: "do Passo", block: "do Escudo", eva: "da Névoa", atkSpd: "do Punho", pen: "da Agulha", atkPct: "da Fúria", critDmg: "do Carrasco", skillDmg: "do Mestre", critRate: "da Sorte", critCap: "do Limite" };
export const scrollId = (s: StatKey, t: Tier) => `gravacao-${s}-${t}`;

// ------------------------------------------------------------------ acessórios: itens fixos, sem sorteio
export const ACC_MAX = 6; // versões que já existem no jogo (o plano vai até +7)
// o nível de cada versão: as três primeiras são do Vale, e dali em diante uma pra cada faixa do mundo (20, 30, 40 e 50)
const ACC_NV = [0, 4, 8, 20, 30, 40, 50], ACC_PRECO = [1, 3.2, 9, 14, 24, 40, 64];
export const accNivel = (c: { level: number }, n: number) => (n < 3 ? c.level + n * 4 : ACC_NV[n]);
// a versão que cai de um inimigo do nível tal
export const accVer = (L: number) => (L >= 48 ? 6 : L >= 38 ? 5 : L >= 28 ? 4 : L >= 18 ? 3 : L >= 12 ? 1 : 0);
interface Acc { id: string; name: string; slot: EquipSlot; level: number; a: [StatKey, number, number]; b: [StatKey, number, number]; price: number; visual?: string; from: string }
// [atributo, valor no +0, valor no +7]
export const ACCS: Acc[] = [
  { id: "anel-critico", name: "Anel do Crítico", slot: "ring1", level: 8, a: ["critDmg", 5, 30], b: ["acc", 3, 24], price: 520, from: "Toca da Alcateia" },
  { id: "anel-mira", name: "Anel da Mira", slot: "ring1", level: 8, a: ["critRate", 1, 7], b: ["acc", 4, 30], price: 620, from: "Gruta do Carvalho" },
  { id: "anel-combatente", name: "Anel do Combatente", slot: "ring1", level: 5, a: ["atk", 5, 40], b: ["hpMax", 15, 160], price: 420, from: "Gruta do Urso-Rei" },
  { id: "anel-arcano", name: "Anel do Arcano", slot: "ring1", level: 5, a: ["matk", 5, 40], b: ["mpMax", 12, 120], price: 420, from: "Gruta do Urso-Rei" },
  { id: "anel-muralha", name: "Anel da Muralha", slot: "ring1", level: 5, a: ["def", 5, 40], b: ["mres", 1, 6], price: 400, from: "Gruta do Urso-Rei" },
  { id: "colar-vida", name: "Colar da Vida", slot: "neck", level: 6, a: ["hpMax", 60, 700], b: ["hpRegen", 1, 14], price: 560, from: "Gruta do Urso-Rei" },
  { id: "colar-fonte", name: "Colar da Fonte", slot: "neck", level: 6, a: ["mpMax", 40, 420], b: ["mpRegen", 0.6, 6], price: 560, from: "Gruta do Carvalho" },
  { id: "brinco-sabio", name: "Brinco do Sábio", slot: "ear1", level: 7, a: ["mpMax", 25, 260], b: ["buffPow", 2, 14], price: 460, from: "Gruta do Carvalho" },
  { id: "brinco-raposa", name: "Brinco da Raposa", slot: "ear1", level: 7, a: ["eva", 4, 34], b: ["acc", 3, 22], price: 460, from: "Toca da Alcateia" },
  { id: "bracelete-furia", name: "Bracelete da Fúria", slot: "wrist1", level: 9, a: ["atkSpd", 2, 12], b: ["atk", 3, 22], price: 600, from: "Toca da Alcateia" },
  { id: "bracelete-pedra", name: "Bracelete de Pedra", slot: "wrist1", level: 9, a: ["def", 4, 34], b: ["hpMax", 25, 260], price: 520, from: "Gruta do Urso-Rei" },
  { id: "capa-guardiao", name: "Capa do Guardião", slot: "back", level: 10, a: ["def", 7, 60], b: ["hpMax", 35, 360], price: 780, visual: "capa-guardiao", from: "Gruta do Urso-Rei" },
  { id: "capa-andarilho", name: "Capa do Andarilho", slot: "back", level: 10, a: ["eva", 5, 40], b: ["moveSpd", 3, 12], price: 780, visual: "capa-andarilho", from: "Toca da Alcateia" },
  { id: "capa-arcanista", name: "Capa do Arcanista", slot: "back", level: 10, a: ["mres", 2, 14], b: ["mpMax", 35, 340], price: 780, visual: "capa-arcanista", from: "Gruta do Carvalho" },
];
const at = ([k, lo, hi]: [StatKey, number, number], n: number): [StatKey, number] => {
  const v = lo + (hi - lo) * Math.pow(n / 7, 1.15);
  return [k, v < 20 ? Math.round(v * 10) / 10 : Math.round(v)];
};
export const accId = (id: string, n: number) => (n ? `${id}-${n}` : id);

// ------------------------------------------------------------------ os itens
const one = { size: [1, 1] as [number, number] };
// [tier, até que nível, quanto o preço cresce]
const TIERS: [Tier, string, number][] = [["baixo", TIER_NV.baixo!, 1], ["medio", TIER_NV.medio!, 4], ["alto", TIER_NV.alto!, 12]];
export const EXTRAS: ItemTpl[] = [
  ...TIERS.flatMap(([T, ate, K]): ItemTpl[] => {
    const tag = `(${TIER_NAME[T]})`, level = { baixo: 1, medio: 20, alto: 40 }[T as "baixo"];
    return [
      ...(Object.keys(ENGRAVE) as StatKey[]).map((s): ItemTpl => ({
        id: scrollId(s, T), name: `Runa ${RUNA[s]} ${tag}`, kind: "material", level, tier: T, stack: 50, engrave: s, ...one,
        price: { facil: 45, media: 90, dificil: 260, muito: 800, rarissima: 2600 }[ENGRAVE[s]!.r] * K,
        desc: `Entra num encaixe de item ${ate}. ${RARITY_NAME[ENGRAVE[s]!.r][0].toUpperCase() + RARITY_NAME[ENGRAVE[s]!.r].slice(1)}. Quem encaixa é o Vasco, em Tresvias.`,
      })),
      { id: `essencia-${T}`, name: `Essência Rúnica ${tag}`, kind: "material", level, tier: T, stack: 200, price: 10 * K, desc: "Prende a runa no encaixe: de 1 a 10 de cada vez. Quanto mais, maior a chance e melhor o resultado. Também entra na receita de toda runa.", ...one },
      { id: `essencia-pura-${T}`, name: `Essência Pura ${tag}`, kind: "material", level, tier: T, stack: 50, price: 900 * K, desc: "Só cai de chefe. Sem ela, uma runa nunca chega ao nível 4.", ...one },
      { id: `reliquia-${T}`, name: `Relíquia ${tag}`, kind: "material", level, tier: T, stack: 50, price: 600 * K, desc: `Pedaço de coisa antiga, que só monstro raro, líder e chefe guardam. É material: não se abre nem se usa sozinha. Faz as runas mais fortes (Fúria, Carrasco, Mestre, Sorte e Limite), e do +13 em diante o reforço pede uma.`, ...one },
      { id: `cinzel-${T}`, name: `Cinzel ${tag}`, kind: "material", level, tier: T, stack: 20, price: 1600 * K, desc: `Abre mais 1 encaixe num item ${ate}. Nunca falha, mas cada item só aceita um na vida.`, ...one },
      { id: `solvente-${T}`, name: `Solvente ${tag}`, kind: "material", level, tier: T, stack: 50, price: 180 * K, desc: "Limpa um encaixe, pra pôr outra runa. A que estava nele se perde.", ...one },
      { id: `nucleo-${T}`, name: `Núcleo de Reforço ${tag}`, kind: "material", level, tier: T, stack: 200, price: 150 * K, desc: `Do +7 em diante, reforçar item ${ate} pede Núcleo. Ninguém vende: cai de inimigo, e bem mais em masmorra e de chefe.`, ...one },
      { id: `bencao-${T}`, name: `Pergaminho de Bênção ${tag}`, kind: "material", level, tier: T, stack: 50, price: 320 * K, desc: "No refino: se falhar, o item não volta de nível. Do +10 pra cima vão três por tentativa.", ...one },
      { id: `oleo-tempera-${T}`, name: `Óleo de Têmpera ${tag}`, kind: "material", level, tier: T, stack: 50, price: 120 * K, desc: "No refino: +3% de chance naquela tentativa (do +10 pra cima, um décimo a mais da chance). Soma com o Pergaminho de Precisão.", ...one },
      { id: `precisao-${T}`, name: `Pergaminho de Precisão ${tag}`, kind: "material", level, tier: T, stack: 50, price: 700 * K, desc: "No refino: +10% de chance naquela tentativa (do +10 pra cima, quase um terço a mais da chance).", ...one },
    ];
  }),
  ...ACCS.flatMap((c) => Array.from({ length: ACC_MAX + 1 }, (_, n): ItemTpl => ({
    id: accId(c.id, n), name: c.name + (n ? ` +${n}` : ""), kind: "acc", slot: c.slot, level: accNivel(c, n), icon: c.id, ver: n, ...one,
    base: Object.fromEntries([at(c.a, n), at(c.b, n)]), price: Math.round(c.price * ACC_PRECO[n]), visual: c.visual,
    desc: n === 0 ? `Vendido pela Joalheira. As versões melhores só caem de inimigo.` : n < 3 ? `Cai em ${c.from}. Só cai pronto: ninguém melhora um acessório.` : `Cai de inimigo perto do nível ${ACC_NV[n]}, e bem mais em masmorra e de chefe. Só cai pronto: ninguém melhora um acessório.`,
  }))),
];

import { MANA_GRUPO_S, POCAO_GRUPO_S } from "./grupo";
import { PRATOS, type Comida, type Petisco, type Tonico } from "./cozinha";
import { CONJUNTOS } from "./conjuntos";
import { EXTRAS } from "./extras";
import { LENDAS, LINHAS } from "./fabrico";
import { offDe, type ClassId, type EquipSlot, type ArmorSlot, type OffModel, type Primary, type StatKey, type Stats, type Tier, type WeaponModel } from "../types";

// Modelos de item (os dados fixos). Uma instância (ItemInstance) aponta pra um destes e
// guarda só o que foi sorteado (grau, modificadores, encaixes, refino).

export type ItemKind = "weapon" | "armor" | "shield" | "acc" | "potion" | "material";

// de onde vem: masmorra e covil caem menos que o comum; feito à mão e lendária nunca entram no sorteio
export type Fonte = "masmorra" | "covil" | "feito" | "lenda";
export interface ItemTpl {
  id: string;
  name: string;
  kind: ItemKind;
  slot?: EquipSlot;
  level: number;
  faixa?: string; // faixa de material (Enferrujado, Bronze, Ferro…)
  size: [number, number]; // largura × altura no inventário
  classes?: ClassId[];
  base?: Partial<Stats>;
  req?: Partial<Record<Primary, number>>;
  stack?: number;
  price: number; // valor de venda ao NPC (loja vem na etapa 2)
  heal?: { hp?: number; mp?: number };
  comida?: Comida; // prato: % a mais por `dur` segundos, um de cada vez
  petisco?: Petisco; // soma com o prato
  banquete?: boolean; // serve o grupo que está perto
  tonico?: Tonico; // bebe-se na luta, com espera
  tier?: Tier;
  bolsa?: "bronze" | "prata" | "ouro"; // prêmio de conquista: abre e dá coisas (sim/conquistas.ts)
  lote?: number; // a loja vende tantos de uma vez (o Martelo: cada um é um uso)
  // aparência no personagem (ids do sistema visual em game/gear.ts e game/rig.ts)
  visual?: string;
  duas?: boolean; // ocupa as duas mãos: não deixa nada na esquerda
  arm?: { train: string; time: number; range: number }; // arma: treino, segundos entre golpes automáticos e alcance em quadrados
  weaponVisual?: { type: WeaponModel; variant: number };
  shieldVisual?: number;
  desc?: string;
  icon?: string; // ícone de outro item (as versões +N usam o mesmo)
  ver?: number; // versão +N de acessório e capa
  set?: string; // conjunto a que a peça pertence (data/conjuntos.ts)
  fonte?: Fonte;
  engrave?: StatKey; // runa: qual atributo
}

const T: ItemTpl[] = [...EXTRAS];
const add = (t: ItemTpl) => T.push(t.id.includes("graomestre") ? { ...t, icon: t.id.replace("graomestre", "obraprima") } : t);

// ------------------------------------------------------------------ faixas (até o nível 40)
interface Band {
  key: string; // usado no id
  faixa: string;
  level: number;
  armorNames: Record<"head" | "chest" | "shoulders" | "hands" | "legs" | "feet", string>;
  visuals: Record<"head" | "chest" | "shoulders" | "hands" | "legs" | "feet", string | undefined>;
  gsVariant: number;
  shieldVariant: number;
}

const PLACAS: ArmorSlot[] = ["head", "chest", "shoulders", "hands", "legs", "feet"];
const placas = (key: string, corte = "g") => Object.fromEntries(PLACAS.map((s) => [s, `${s}-${key}-${corte}`])) as Record<ArmorSlot, string>;
const BANDS: Band[] = [
  {
    key: "enferrujado",
    faixa: "Enferrujado",
    level: 1,
    // a faixa mais baixa de armadura é de couro gasto (o metal enferrujado fica nas armas)
    armorNames: { head: "Chapéu Gasto", chest: "Gibão Gasto", shoulders: "Ombreiras Gastas", hands: "Luvas Gastas", legs: "Calça Gasta", feet: "Botas Gastas" },
    visuals: { head: "gorro-couro", chest: "gibao-couro", shoulders: "ombreiras-couro", hands: "bracadeiras-couro", legs: "calca-couro", feet: "botas-couro" },
    gsVariant: 0,
    shieldVariant: 0,
  },
  {
    key: "bronze",
    faixa: "Bronze",
    level: 10,
    armorNames: { head: "Elmo de Bronze", chest: "Peitoral de Bronze", shoulders: "Ombreiras de Bronze", hands: "Manoplas de Bronze", legs: "Grevas de Bronze", feet: "Botas de Bronze" },
    visuals: { head: "elmo-bronze", chest: "couraca-bronze", shoulders: "ombreiras-bronze", hands: "manoplas-bronze", legs: "grevas-bronze", feet: "botas-bronze" },
    gsVariant: 3,
    shieldVariant: 3,
  },
  {
    key: "ferro",
    faixa: "Ferro",
    level: 20,
    armorNames: { head: "Elmo de Ferro", chest: "Peitoral de Ferro", shoulders: "Ombreiras de Ferro", hands: "Manoplas de Ferro", legs: "Grevas de Ferro", feet: "Botas de Ferro" },
    visuals: { head: "elmo-cavaleiro", chest: "couraca-cavaleiro", shoulders: "ombreiras-aco", hands: "manoplas-aco", legs: "grevas-aco", feet: "botas-aco" },
    gsVariant: 1,
    shieldVariant: 1,
  },
  {
    key: "aco",
    faixa: "Aço",
    level: 30,
    armorNames: { head: "Elmo de Aço", chest: "Peitoral de Aço", shoulders: "Ombreiras de Aço", hands: "Manoplas de Aço", legs: "Grevas de Aço", feet: "Botas de Aço" },
    visuals: placas("aco"),
    gsVariant: 34,
    shieldVariant: 34,
  },
  {
    key: "temperado",
    faixa: "Aço Temperado",
    level: 40,
    armorNames: { head: "Elmo Temperado", chest: "Peitoral Temperado", shoulders: "Ombreiras Temperadas", hands: "Manoplas Temperadas", legs: "Grevas Temperadas", feet: "Botas Temperadas" },
    visuals: placas("temperado"),
    gsVariant: 37,
    shieldVariant: 37,
  },
  {
    key: "damasco",
    faixa: "Aço Damasco",
    level: 50,
    armorNames: { head: "Elmo Damasco", chest: "Peitoral Damasco", shoulders: "Ombreiras Damasco", hands: "Manoplas Damasco", legs: "Grevas Damasco", feet: "Botas Damasco" },
    visuals: placas("damasco"),
    gsVariant: 55,
    shieldVariant: 55,
  },
];
// Armas de masmorra e de covil: a mesma conta da faixa, no nível delas, mais um atributo próprio (o escudo tem o seu).
// O desenho de cada tema está em game/oficina-armas.ts (a variante é o número).
interface Tema { key: string; de: string; level: number; variant: number; fonte: Fonte; plus: (L: number) => Partial<Stats>; shield: (L: number) => Partial<Stats>; onde: string }
const TEMAS: Tema[] = [
  { key: "corvo", de: "do Corvo", level: 15, variant: 30, fonte: "masmorra", plus: () => ({ pen: 2 }), shield: (L) => ({ eva: 0.3 * L }), onde: "Mina do Corvo" },
  { key: "quadrilha", de: "da Quadrilha", level: 17, variant: 31, fonte: "covil", plus: () => ({ critDmg: 5 }), shield: (L) => ({ hpMax: 3 * L }), onde: "Varro, o Rei dos Bandidos" },
  { key: "cripta", de: "da Cripta", level: 22, variant: 32, fonte: "masmorra", plus: () => ({ critRate: 1.5 }), shield: () => ({ mres: 4 }), onde: "Cripta da Vila Velha" },
  { key: "coveiro", de: "do Coveiro", level: 24, variant: 33, fonte: "covil", plus: (L) => ({ hpMax: 3 * L }), shield: (L) => ({ hpMax: 4 * L }), onde: "Coveiro-Mor" },
  { key: "cofre", de: "do Cofre", level: 25, variant: 40, fonte: "masmorra", plus: () => ({ critDmg: 8 }), shield: () => ({ block: 1.5 }), onde: "Esconderijo dos Bandidos" },
  { key: "ferrovale", de: "de Ferrovale", level: 45, variant: 35, fonte: "masmorra", plus: () => ({ pen: 4.5 }), shield: (L) => ({ def: 0.35 * L }), onde: "Poços de Ferrovale" },
  { key: "cordoaria", de: "da Cordoaria", level: 34, variant: 51, fonte: "masmorra", plus: () => ({ critDmg: 10 }), shield: (L) => ({ eva: 0.35 * L }), onde: "Casulos do Breu" },
  { key: "tecela", de: "da Tecelã", level: 35, variant: 36, fonte: "covil", plus: () => ({ atkSpd: 4 }), shield: (L) => ({ eva: 0.4 * L }), onde: "a Tecelã" },
  { key: "castelo", de: "do Castelo", level: 40, variant: 38, fonte: "masmorra", plus: () => ({ critRate: 2 }), shield: () => ({ block: 2 }), onde: "Castelo dos Desertores" },
  { key: "galhada", de: "do Galhada", level: 40, variant: 39, fonte: "covil", plus: (L) => ({ hpRegen: 0.15 * L, hpMax: 2 * L }), shield: (L) => ({ hpRegen: 0.2 * L, hpMax: 3 * L }), onde: "O Galhada" },
  { key: "mare", de: "da Maré", level: 44, variant: 52, fonte: "covil", plus: (L) => ({ mpMax: 1.5 * L, critDmg: 9 }), shield: (L) => ({ hpMax: 3 * L, mres: 6 }), onde: "A Rainha do Sal" },
  { key: "guia", de: "do Guia", level: 48, variant: 53, fonte: "covil", plus: (L) => ({ hpMax: 2.5 * L, critRate: 2 }), shield: (L) => ({ hpMax: 4 * L, block: 2 }), onde: "Olho Branco" },
  { key: "irmaos", de: "dos Irmãos", level: 50, variant: 54, fonte: "covil", plus: () => ({ critRate: 2.5, critDmg: 10 }), shield: (L) => ({ hpMax: 3.5 * L, eva: 0.35 * L }), onde: "Khaled" },
  // feitas à mão: metade do atributo de uma arma de masmorra
  ...LINHAS.map((l, i): Tema => ({ key: l.id, de: l.de, level: l.nivel, variant: l.variante, fonte: "feito", plus: [() => ({ critDmg: 2 }), () => ({ pen: 1 }), () => ({ critRate: 1 }), () => ({ critDmg: 5 }), () => ({ critRate: 1.5, critDmg: 5 })][i], shield: [(L: number) => ({ hpMax: 1.5 * L }), (L: number) => ({ eva: 0.15 * L }), (L: number) => ({ def: 0.18 * L }), () => ({ block: 1 }), (L: number) => ({ block: 1, hpMax: 2 * L })][i], onde: "" })),
  ...LENDAS.map((l): Tema => ({ key: l.id, de: l.de, level: l.nivel, variant: l.variante, fonte: "lenda", plus: l.plus, shield: l.escudo, onde: l.onde })),
];
const VALE: Record<Fonte, number> = { masmorra: 1.4, covil: 1.8, feito: 0.5, lenda: 1.5 }; // valor de venda, sobre o comum
const DIZ: Record<Fonte, (onde: string) => string> = { masmorra: (o) => `Arma de masmorra: ${o}.`, covil: (o) => `Arma de covil: ${o}.`, feito: () => "Feito à mão. Não cai de monstro nenhum.", lenda: (o) => `Arma lendária: ${o}.` };

const r = (v: number) => Math.round(v);

// armas que nasceram depois da oficina: as três faixas de baixo também são temas (48 enferrujado, 49 bronze, 50 ferro)
const NOVAS = new Set<WeaponModel>(["crozier", "bell", "lute", "flute", "daggers", "claws", "longsword", "warhammer", "handaxe", "shortsword", "handbow", "horn"]), FAIXA_NOVA: Record<number, number> = { 0: 48, 3: 49, 1: 50 };
// Os atributos da arma (REGRAS.md, "Armas"): duas mãos batem forte e devagar; uma mão bate menos e mais depressa, e deixa a esquerda livre pro acessório.
// Cada classe tem a sua marca. Ponto percentual cresce pouco com o nível, porque o reforço ainda multiplica tudo
const PC = {
  crit: (L: number) => 1.5 + L * 0.03, dcrit: (L: number) => 5 + L * 0.1, vel: (L: number) => 2 + L * 0.05, anda: (L: number) => 1 + L * 0.02, pen: (L: number) => 1.5 + L * 0.05, hab: (L: number) => 2 + L * 0.05,
  cura: (L: number) => 2.5 + L * 0.06, bloq: (L: number) => 2 + L * 0.06, mana: (L: number) => 8 + L * 1.4, volta: (L: number) => 1 + L * 0.09,
};
const meio = (v: number) => (v < 10 ? Math.round(v * 2) / 2 : r(v));
const PCT = new Set<string>(["critRate", "critDmg", "atkSpd", "moveSpd", "pen", "skillDmg", "buffPow", "block", "mres"]);
const soma = (a: Partial<Stats>, b: Partial<Stats> = {}): Partial<Stats> => { const o: Partial<Stats> = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)]) as Set<StatKey>) { const v = (a[k] ?? 0) + (b[k] ?? 0); o[k] = PCT.has(k) ? meio(v) : r(v); } return o; };
// as armas e as peças da mão esquerda de um nível: a comum de cada faixa e, com `tema`, as de masmorra e covil
function armas(b: { key: string; faixa: string; level: number; gsVariant: number; shieldVariant: number }, tema?: Tema) {
  const L = b.level, i = BANDS.findIndex((q) => q.key === b.key);
  const rust = (n: string, end = "o") => (tema ? `${n} ${tema.de}` : i === 5 ? `${n} Damasco` : i === 4 ? `${n} Temperad${end}` : i ? `${n} de ${b.faixa}` : `${n} Enferrujad${end}`);
  const nome = (l: string[], n: string) => (tema ? `${n} ${tema.de}` : l[i]);
  // nome de faixa pras que não são de metal: gasta no começo, e daí pra frente o metal da faixa
  const gasto = (n: string, end = "o") => (tema || i ? rust(n, end) : `${n} Gast${end}`);
  const V = tema ? VALE[tema.fonte] : 1, variante = FAIXA_NOVA[b.gsVariant] ?? b.gsVariant;
  const desc = (d?: string) => [d, tema && DIZ[tema.fonte](tema.onde)].filter(Boolean).join(" ") || undefined;
  const inteiros = (o: Partial<Record<Primary, number>>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, r(v)]));
  const arm = (o: { id: string; name: string; cls: ClassId; type: WeaponModel; train: string; time: number; duas?: boolean; range?: number; base: Partial<Stats>; req: Partial<Record<Primary, number>>; price?: number; desc?: string }) =>
    add({
      id: `${o.id}-${b.key}`, name: o.name, kind: "weapon", slot: "weapon", level: L, faixa: b.faixa, size: [1, 1], classes: [o.cls], duas: o.duas,
      base: soma(o.base, tema?.plus(L)), req: inteiros(o.req),
      price: r((20 + L * L * (o.price ?? 3)) * V), arm: { train: o.train, time: o.time, range: o.range ?? 1 }, weaponVisual: { type: o.type, variant: NOVAS.has(o.type) ? variante : b.gsVariant }, desc: desc(o.desc), fonte: tema?.fonte,
    });
  // a mão esquerda. O escudo é `shield` como as outras: reforça, tem encaixe e bônus. O extra do tema é o do escudo em quem defende, e metade do da arma em quem ataca
  const esq = (o: { id: string; name: string; cls: ClassId; m: OffModel; base: Partial<Stats>; req: Partial<Record<Primary, number>>; desc?: string }) => {
    const defende = o.m === "escudo" || o.m === "broquel", mais = defende ? tema?.shield(L) : Object.fromEntries(Object.entries(tema?.plus(L) ?? {}).map(([k, v]) => [k, v / 2]));
    add({
      id: `${o.id}-${b.key}`, name: o.name, kind: "shield", slot: "offhand", level: L, faixa: b.faixa, size: [1, 1], classes: [o.cls], base: soma(o.base, mais), req: inteiros(o.req),
      price: r((15 + L * L * 2.2) * V), shieldVisual: offDe(o.m, o.m === "escudo" ? b.shieldVariant : variante), desc: desc(o.desc), fonte: tema?.fonte,
    });
  };
  // ---- Guerreiro, técnica: bloqueia com a própria arma, e as habilidades batem mais
  arm({ id: "montante", name: rust("Montante"), cls: "guerreiro", type: "greatsword", train: "montante", time: 1.75, duas: true, base: { atk: 17 + L * 4.4, acc: 6 + L * 0.6, skillDmg: PC.hab(L), block: PC.bloq(L) }, req: { for: 10 + L * 1.05 } });
  arm({ id: "daikatana", name: rust("Daikatana", "a"), cls: "guerreiro", type: "katana", train: "daikatana", time: 1.45, duas: true, base: { atk: 14 + L * 3.8, acc: 10 + L, critRate: PC.crit(L), skillDmg: PC.hab(L) }, req: { for: 8 + L * 0.7, des: 6 + L * 0.5 } });
  arm({ id: "longa", name: rust("Espada Longa", "a"), cls: "guerreiro", type: "longsword", train: "montante", time: 1.3, base: { atk: 13 + L * 3.4, acc: 9 + L * 0.9, atkSpd: PC.vel(L), block: PC.bloq(L) }, req: { for: 9 + L * 0.95 }, price: 2.6, desc: "Uma mão só, e a outra livre pro broquel." });
  esq({ id: "broquel", name: rust("Broquel"), cls: "guerreiro", m: "broquel", base: { def: 5 + L * 1.25, block: 5 + L * 0.18, atkSpd: PC.vel(L) * 0.7 }, req: { for: 6 + L * 0.6 }, desc: "Pequeno e leve: apara o golpe sem atrasar a espada." });
  // ---- Paladino, luz: cura e proteção
  arm({ id: "espada", name: rust("Espada", "a"), cls: "paladino", type: "sword", train: "espada", time: 1.45, base: { atk: 13 + L * 3.9, acc: 10 + L * 0.9, atkSpd: PC.vel(L) * 0.7, mpRegen: PC.volta(L) * 0.7 }, req: { for: 8 + L * 0.7, des: 4 + L * 0.4 }, price: 2.6 });
  arm({ id: "maca", name: rust("Maça", "a"), cls: "paladino", type: "mace", train: "maca", time: 1.7, base: { atk: 14 + L * 4.3, acc: 6 + L * 0.6, buffPow: PC.cura(L), mpMax: PC.mana(L) * 0.7 }, req: { for: 9 + L }, price: 2.6 });
  arm({ id: "marreta", name: rust("Martelo de Guerra"), cls: "paladino", type: "warhammer", train: "maca", time: 1.95, duas: true, base: { atk: 18 + L * 5.2, acc: 6 + L * 0.6, buffPow: PC.cura(L) * 1.6, skillDmg: PC.hab(L) * 1.3 }, req: { for: 8 + L * 1.1 }, desc: "Duas mãos no cabo e a luz na cabeça dele." });
  esq({ id: "escudo", name: tema ? `Escudo ${tema.de}` : i === 5 ? "Escudo Damasco" : i === 4 ? "Escudo Temperado" : i ? `Escudo de ${b.faixa}` : "Escudo de Tábua", cls: "paladino", m: "escudo", base: { def: 6 + L * 1.8, block: 8 + L * 0.3, mres: 1.5 + L * 0.06 }, req: { for: 6 + L * 0.6 } });
  // ---- Caçador, pontaria: precisão e penetração
  arm({ id: "arco", name: nome(["Arco Gasto", "Arco de Caça", "Arco Longo", "Arco de Aço", "Arco Temperado", "Arco Damasco"], "Arco"), cls: "cacador", type: "bow", train: "arco", time: 1.7, duas: true, range: 6, base: { atk: 12 + L * 3.8, acc: 14 + L * 1.3, critRate: PC.crit(L) }, req: { des: 9 + L * 0.8, for: 4 + L * 0.3 }, price: 2.8 });
  arm({ id: "besta", name: nome(["Besta Gasta", "Besta de Bronze", "Besta de Ferro", "Besta de Aço", "Besta Temperada", "Besta Damasco"], "Besta"), cls: "cacador", type: "crossbow", train: "besta", time: 2.05, duas: true, range: 6, base: { atk: 14 + L * 4.25, acc: 9 + L * 0.9, pen: PC.pen(L) * 1.4 }, req: { des: 11 + L * 1.05 }, price: 2.8 });
  arm({ id: "bestinha", name: gasto("Besta de Mão", "a"), cls: "cacador", type: "handbow", train: "besta", time: 1.4, range: 6, base: { atk: 10 + L * 2.95, acc: 9 + L * 0.9, atkSpd: PC.vel(L), pen: PC.pen(L) }, req: { des: 9 + L * 0.95 }, price: 2.6, desc: "Cabe numa mão. A outra puxa o virote." });
  esq({ id: "aljava", name: gasto("Aljava", "a"), cls: "cacador", m: "aljava", base: { atk: 2 + L * 0.5, acc: 4 + L * 0.45, atkSpd: PC.vel(L) * 0.7 }, req: { des: 6 + L * 0.6 }, desc: "Virote sempre no mesmo lugar: a mão vai sozinha." });
  // ---- Bárbaro, fúria: dano crítico e velocidade
  arm({ id: "machado", name: rust("Machado"), cls: "barbaro", type: "axe", train: "machado", time: 1.95, duas: true, base: { atk: 19 + L * 4.85, acc: 5 + L * 0.5, critDmg: PC.dcrit(L) * 1.8 }, req: { for: 11 + L * 1.08 } });
  arm({ id: "machados", name: nome(["Machados Gêmeos Enferrujados", "Machados Gêmeos de Bronze", "Machados Gêmeos de Ferro", "Machados Gêmeos de Aço", "Machados Gêmeos Temperados", "Machados Gêmeos Damasco"], "Machados Gêmeos"), cls: "barbaro", type: "axes", train: "machados", time: 1.55, duas: true, base: { atk: 15 + L * 4.2, acc: 9 + L * 0.9, atkSpd: PC.vel(L), critRate: PC.crit(L) }, req: { for: 9 + L * 0.72, des: 5 + L * 0.42 }, desc: "Um machado em cada mão, forjados em par." });
  arm({ id: "demao", name: rust("Machado de Mão"), cls: "barbaro", type: "handaxe", train: "machado", time: 1.4, base: { atk: 13 + L * 3.55, acc: 7 + L * 0.7, atkSpd: PC.vel(L), critDmg: PC.dcrit(L) }, req: { for: 9 + L * 0.95 }, price: 2.6, desc: "Curto e rápido. Na outra mão cabe uma machadinha." });
  esq({ id: "machadinha", name: rust("Machadinha", "a"), cls: "barbaro", m: "machadinha", base: { atk: 3 + L * 0.65, atkSpd: PC.vel(L) * 1.2 }, req: { for: 6 + L * 0.6 }, desc: "A segunda pancada chega antes de a primeira doer." });
  // ---- Mago, poder: dano de habilidade, mana e crítico
  arm({ id: "cajado", name: nome(["Cajado de Galho", "Cajado de Bronze", "Cajado de Cristal", "Cajado de Aço", "Cajado Temperado", "Cajado Damasco"], "Cajado"), cls: "mago", type: "staff", train: "cajado", time: 1.7, duas: true, range: 5, base: { matk: 16 + L * 4.6, acc: 14 + L * 1.4, skillDmg: PC.hab(L) * 0.8, mpMax: PC.mana(L) }, req: { int: 12 + L * 1.05 } });
  arm({ id: "varinha", name: nome(["Varinha de Galho", "Varinha de Bronze", "Varinha de Cristal", "Varinha de Aço", "Varinha Temperada", "Varinha Damasco"], "Varinha"), cls: "mago", type: "wand", train: "varinha", time: 1.4, range: 5, base: { matk: 11 + L * 3.6, acc: 18 + L * 1.8, atkSpd: PC.vel(L), critRate: PC.crit(L) * 0.7 }, req: { int: 9 + L * 0.75, des: 4 + L * 0.42 }, desc: "Leve e certeira. O orbe vai na outra mão." });
  esq({ id: "orbe", name: nome(["Orbe de Vidro", "Orbe de Bronze", "Orbe de Cristal", "Orbe de Aço", "Orbe Temperado", "Orbe Damasco"], "Orbe"), cls: "mago", m: "orbe", base: { matk: 3 + L * 0.6, critRate: PC.crit(L) * 0.7, mpRegen: PC.volta(L) }, req: { int: 6 + L * 0.6 }, desc: "Flutua sobre a mão que não segura nada." });
  // ---- Clérigo, cura: força de cura e mana. Menos ataque que o Mago, e metade do requisito em Vitalidade
  arm({ id: "baculo", name: nome(["Báculo de Galho", "Báculo de Bronze", "Báculo de Ferro", "Báculo de Aço", "Báculo Temperado", "Báculo Damasco"], "Báculo"), cls: "clerigo", type: "crozier", train: "baculo", time: 1.7, duas: true, range: 5, base: { matk: 14 + L * 4.1, acc: 13 + L * 1.3, buffPow: PC.cura(L), mpMax: PC.mana(L) }, req: { int: 9 + L * 0.8, vit: 5 + L * 0.25 } });
  arm({ id: "sineta", name: nome(["Sineta Gasta", "Sineta de Bronze", "Sineta de Ferro", "Sineta de Aço", "Sineta Temperada", "Sineta Damasco"], "Sineta"), cls: "clerigo", type: "bell", train: "sineta", time: 1.4, range: 5, base: { matk: 11 + L * 3.45, acc: 17 + L * 1.7, atkSpd: PC.vel(L), buffPow: PC.cura(L) * 0.7 }, req: { int: 7 + L * 0.65, vit: 6 + L * 0.45 }, desc: "Toca, e a luz vem. O livro vai na outra mão." });
  esq({ id: "livro", name: nome(["Livro Gasto", "Livro de Bronze", "Livro de Ferro", "Livro de Aço", "Livro Temperado", "Livro Damasco"], "Livro"), cls: "clerigo", m: "livro", base: { buffPow: PC.cura(L), mpRegen: PC.volta(L), mres: 2 + L * 0.08 }, req: { int: 5 + L * 0.5 }, desc: "Aberto na página certa, ele diz onde a luz cai." });
  // ---- Bardo, ritmo: reforços e velocidade. Entre o Clérigo e o Mago, com parte do requisito em Destreza
  arm({ id: "alaude", name: nome(["Alaúde Rachado", "Alaúde de Bronze", "Alaúde de Ferro", "Alaúde de Aço", "Alaúde Temperado", "Alaúde Damasco"], "Alaúde"), cls: "bardo", type: "lute", train: "alaude", time: 1.7, duas: true, range: 5, base: { matk: 15 + L * 4.35, acc: 13 + L * 1.3, buffPow: PC.cura(L) * 1.3 }, req: { int: 8 + L * 0.7, des: 6 + L * 0.35 }, desc: "Seis cordas e um corpo que aguenta pancada." });
  arm({ id: "flauta", name: nome(["Flauta de Taquara", "Flauta de Bronze", "Flauta de Ferro", "Flauta de Aço", "Flauta Temperada", "Flauta Damasco"], "Flauta"), cls: "bardo", type: "flute", train: "flauta", time: 1.45, duas: true, range: 5, base: { matk: 13 + L * 3.95, acc: 17 + L * 1.7, atkSpd: PC.vel(L) * 1.3, moveSpd: PC.anda(L) }, req: { int: 7 + L * 0.55, des: 8 + L * 0.55 }, desc: "Leve, aguda e certeira." });
  arm({ id: "trompa", name: gasto("Trompa", "a"), cls: "bardo", type: "horn", train: "alaude", time: 1.5, range: 5, base: { matk: 11 + L * 3.6, acc: 14 + L * 1.4, buffPow: PC.cura(L), mpMax: PC.mana(L) * 0.8 }, req: { int: 7 + L * 0.65, des: 6 + L * 0.35 }, price: 2.8, desc: "Um sopro, e o grupo inteiro se vira." });
  esq({ id: "pandeiro", name: gasto("Pandeiro"), cls: "bardo", m: "pandeiro", base: { matk: 1 + L * 0.3, buffPow: PC.cura(L) * 0.8, atkSpd: PC.vel(L) * 0.8, moveSpd: PC.anda(L) }, req: { int: 5 + L * 0.5 }, desc: "Marca o tempo com a mão que sobrou." });
  // ---- Ladino, sombra: crítico, esquiva e pé ligeiro. O golpe mais rápido do jogo; aqui, a de uma mão é a mais pesada
  arm({ id: "adagas", name: nome(["Adagas Gastas", "Adagas de Bronze", "Adagas de Ferro", "Adagas de Aço", "Adagas Temperadas", "Adagas Damasco"], "Adagas"), cls: "ladino", type: "daggers", train: "adagas", time: 1.2, duas: true, base: { atk: 11 + L * 3.2, acc: 11 + L, atkSpd: PC.vel(L), critRate: PC.crit(L), moveSpd: PC.anda(L) }, req: { des: 9 + L * 0.8, for: 4 + L * 0.3 }, price: 2.8, desc: "Uma em cada mão. A segunda chega antes de a primeira doer." });
  arm({ id: "garras", name: nome(["Garras Gastas", "Garras de Bronze", "Garras de Ferro", "Garras de Aço", "Garras Temperadas", "Garras Damasco"], "Garras"), cls: "ladino", type: "claws", train: "garras", time: 1.4, duas: true, base: { atk: 13 + L * 3.65, acc: 6 + L * 0.6, critDmg: PC.dcrit(L) * 1.4, moveSpd: PC.anda(L) }, req: { des: 11 + L * 1.05 }, price: 2.8, desc: "Três lâminas presas em cada punho." });
  arm({ id: "curta", name: rust("Espada Curta", "a"), cls: "ladino", type: "shortsword", train: "adagas", time: 1.5, base: { atk: 13 + L * 3.5, acc: 9 + L * 0.9, critRate: PC.crit(L) * 0.7, critDmg: PC.dcrit(L) }, req: { des: 9 + L * 0.9 }, price: 2.6, desc: "Mais pesada que a adaga: menos golpes, e cada um conta." });
  esq({ id: "aparo", name: rust("Adaga de Aparar", "a"), cls: "ladino", m: "aparo", base: { atk: 2 + L * 0.4, eva: 3 + L * 0.35, critRate: PC.crit(L) * 0.7 }, req: { des: 6 + L * 0.6 }, desc: "Os ganchos da guarda prendem a lâmina do outro." });
}
for (const t of TEMAS) armas({ key: t.key, faixa: t.level < 20 ? "Bronze" : t.level < 30 ? "Ferro" : t.level < 40 ? "Aço" : "Aço Temperado", level: t.level, gsVariant: t.variant, shieldVariant: t.variant }, t);

for (const b of BANDS) {
  const L = b.level;
  armas(b);
  const pieces: [ArmorSlot, Partial<Stats>][] = [
    ["head", { def: r(5 + L * 1.6) }],
    ["chest", { def: r(10 + L * 3), hpMax: r(20 + L * 8) }],
    ["shoulders", { def: r(4 + L * 1.4) }],
    ["hands", { def: r(3 + L * 1.1), acc: r(2 + L * 0.3) }],
    ["legs", { def: r(6 + L * 2) }],
    ["feet", { def: r(3 + L * 1.1) }],
  ];
  for (const [slot, base] of pieces) {
    add({
      id: `${slot}-${b.key}`, name: b.armorNames[slot], kind: "armor", slot, level: L, faixa: b.faixa, size: [1, 1],
      classes: L < 10 ? undefined : ["guerreiro", "paladino"], base, req: { vit: r(5 + L * 0.7) },
      price: r(10 + L * L * 1.8), visual: b.visuals[slot], set: L === 1 ? "viajante" : undefined,
    });
  }
}

// ------------------------------------------------------------------ roupas das outras classes (nível 10 em diante)
// A faixa 1 é de couro gasto e serve em todo mundo; daqui em diante cada classe tem a sua roupa.
interface Family { key: string; cls: ClassId[]; names: Record<ArmorSlot, string>; tiers: { level: number; of: string; faixa: string }[]; def: number; req: (L: number) => Partial<Record<Primary, number>>; plus: Partial<Record<ArmorSlot, (L: number) => Partial<Stats>>> }
const FAMILIES: Family[] = [
  {
    // couro: menos defesa, mais esquiva
    key: "couro", cls: ["cacador", "bardo", "ladino"], def: 0.74, req: (L) => ({ des: r(6 + L * 0.6) }),
    names: { head: "Capuz", chest: "Colete", shoulders: "Ombreiras", hands: "Braçadeiras", legs: "Calça", feet: "Botas" },
    tiers: [{ level: 10, of: "Couro Batido", faixa: "Couro Batido" }, { level: 20, of: "Couro Reforçado", faixa: "Couro Reforçado" }, { level: 30, of: "Couro Fervido", faixa: "Couro Fervido" }, { level: 40, of: "Couro de Lagarto", faixa: "Couro de Lagarto" }, { level: 50, of: "Couro de Foca", faixa: "Couro de Foca" }],
    plus: { head: (L) => ({ acc: 2 + L * 0.25 }), chest: (L) => ({ hpMax: 14 + L * 6, eva: 2 + L * 0.3 }), shoulders: (L) => ({ eva: 1 + L * 0.2 }), hands: (L) => ({ acc: 3 + L * 0.35 }), legs: (L) => ({ eva: 1 + L * 0.25 }), feet: (L) => ({ eva: 1 + L * 0.2 }) },
  },
  {
    // peles: quase a defesa das placas, com mais vida
    key: "pele", cls: ["barbaro"], def: 0.86, req: (L) => ({ vit: r(5 + L * 0.7) }),
    names: { head: "Gorro", chest: "Colete", shoulders: "Ombreiras", hands: "Braçadeiras", legs: "Calça", feet: "Botas" },
    tiers: [{ level: 10, of: "Javali", faixa: "Pele de Javali" }, { level: 20, of: "Urso", faixa: "Pele de Urso" }, { level: 30, of: "Lobo Negro", faixa: "Pele de Lobo Negro" }, { level: 40, of: "Hiena", faixa: "Pele de Hiena" }, { level: 50, of: "Lobo Branco", faixa: "Pele de Lobo Branco" }],
    plus: { head: (L) => ({ hpMax: 6 + L * 2.5 }), chest: (L) => ({ hpMax: 24 + L * 10 }), shoulders: (L) => ({ hpMax: 5 + L * 2 }), hands: (L) => ({ acc: 2 + L * 0.3 }), legs: (L) => ({ hpMax: 6 + L * 2.5 }), feet: (L) => ({ hpMax: 4 + L * 1.5 }) },
  },
  {
    // tecido: pouca defesa, mais mana e resistência mágica
    key: "tecido", cls: ["mago", "clerigo"], def: 0.52, req: (L) => ({ int: r(8 + L * 0.7) }),
    names: { head: "Chapéu", chest: "Túnica", shoulders: "Mantelete", hands: "Luvas", legs: "Calça", feet: "Sapatos" },
    tiers: [{ level: 10, of: "Linho", faixa: "Linho" }, { level: 20, of: "Veludo", faixa: "Veludo" }, { level: 30, of: "Lã Fina", faixa: "Lã Fina" }, { level: 40, of: "Algodão Real", faixa: "Algodão Real" }, { level: 50, of: "Seda", faixa: "Seda" }],
    plus: { head: (L) => ({ mpMax: 8 + L * 1.6 }), chest: (L) => ({ hpMax: 14 + L * 6, mpMax: 12 + L * 2.4 }), shoulders: (L) => ({ mres: 2 + L * 0.1 }), hands: (L) => ({ matk: 1 + L * 0.35 }), legs: (L) => ({ mpMax: 6 + L * 1.2 }), feet: (L) => ({ mpMax: 4 + L }) },
  },
];
const DEF: Record<ArmorSlot, (L: number) => number> = { head: (L) => 5 + L * 1.6, chest: (L) => 10 + L * 3, shoulders: (L) => 4 + L * 1.4, hands: (L) => 3 + L * 1.1, legs: (L) => 6 + L * 2, feet: (L) => 3 + L * 1.1 };
const CORTE: Record<string, string> = { couro: "c", pele: "b", tecido: "m" };
const roupa = (f: Family, slot: ArmorSlot, L: number): Partial<Stats> => ({ def: r(DEF[slot](L) * f.def), ...Object.fromEntries(Object.entries(f.plus[slot]!(L)).map(([k, v]) => [k, r(v)])) });
for (const f of FAMILIES)
  for (const { level: L, of, faixa } of f.tiers)
    for (const slot of PLACAS)
      add({
        id: `${slot}-${f.key}${L}`, name: `${f.names[slot]} de ${of}`, kind: "armor", slot, level: L, faixa, size: [1, 1],
        classes: f.cls, base: roupa(f, slot, L), req: f.req(L),
        price: r(10 + L * L * 1.8), visual: L < 30 ? `${slot}-${f.key}${L}` : `${slot}-${f.key}${L}-${CORTE[f.key]}`,
      });

// ------------------------------------------------------------------ conjuntos: a mesma conta do comum, no nível do conjunto
// Quatro materiais (placas, couro, pele, tecido), com nome próprio por peça; o bônus está em conjuntos.ts.
const PECAS: Record<string, Record<ArmorSlot, string>> = {
  placas: { head: "Elmo", chest: "Peitoral", shoulders: "Espaldeiras", hands: "Manoplas", legs: "Grevas", feet: "Escarpes" },
  couro: { head: "Capuz", chest: "Colete", shoulders: "Ombreiras", hands: "Braçadeiras", legs: "Perneiras", feet: "Botas" },
  pele: { head: "Gorro", chest: "Peliça", shoulders: "Manta", hands: "Punhos", legs: "Calção", feet: "Botinas" },
  tecido: { head: "Chapéu", chest: "Túnica", shoulders: "Mantelete", hands: "Luvas", legs: "Calça", feet: "Sapatos" },
};
for (const c of CONJUNTOS) {
  if (c.nivel < 10) continue;
  const L = c.nivel, faixa = `Conjunto ${c.de}`;
  for (const slot of PLACAS) {
    const add4 = (mat: string, corte: string, classes: ClassId[], base: Partial<Stats>, req: Partial<Record<Primary, number>>) =>
      add({ id: `${slot}-${c.id}-${mat}`, name: `${PECAS[mat][slot]} ${c.de}`, kind: "armor", slot, level: L, faixa, size: [1, 1], classes, base, req, price: r((10 + L * L * 1.8) * (c.feito ? 0.5 : 1.5)), visual: `${slot}-${c.id === "graomestre" ? "obraprima" : c.id}-${corte}`, set: c.id, ...(c.feito ? { fonte: "feito" as const, desc: DIZ.feito("") } : {}) });
    add4("placas", "g", ["guerreiro", "paladino"], { def: r(DEF[slot](L)), ...(slot === "chest" ? { hpMax: r(20 + L * 8) } : slot === "hands" ? { acc: r(2 + L * 0.3) } : {}) }, { vit: r(5 + L * 0.7) });
    for (const f of FAMILIES) add4(f.key, CORTE[f.key], f.cls, roupa(f, slot, L), f.req(L));
  }
}

// ------------------------------------------------------------------ consumíveis e materiais
add({ id: "martelo-desmanche", name: "Martelo de Desmanche", kind: "material", level: 1, size: [1, 1], stack: 200, price: 3, lote: 50, desc: "Desmancha peça em material sem precisar voltar ao ferreiro. O número é quantos usos ainda tem: cada peça gasta um." });
for (const [k, name, price] of [["bronze", "Bolsinha de Couro", 20], ["prata", "Bolsinha Azul", 90], ["ouro", "Bolsinha Real", 300]] as const) add({ id: `bolsa-${k}`, name, kind: "material", level: 1, size: [1, 1], price, bolsa: k, desc: "Prêmio de conquista. Abra pra ver o que tem dentro: material, poção e, com sorte, uma peça da sua classe." });
add({ id: "pocao-vida-p", name: "Poção de Vida Pequena", kind: "potion", level: 1, size: [1, 1], stack: 200, price: 4, heal: { hp: 160 }, desc: "Recupera 160 de HP." });
add({ id: "pocao-mana-p", name: "Poção de Mana Pequena", kind: "potion", level: 1, size: [1, 1], stack: 200, price: 4, heal: { mp: 70 }, desc: "Recupera 70 de MP." });
add({ id: "pocao-vida-m", name: "Poção de Vida Média", kind: "potion", level: 10, size: [1, 1], stack: 200, price: 12, heal: { hp: 420 }, desc: "Recupera 420 de HP." });
add({ id: "pocao-mana-m", name: "Poção de Mana Média", kind: "potion", level: 10, size: [1, 1], stack: 200, price: 12, heal: { mp: 180 }, desc: "Recupera 180 de MP." });
add({ id: "pocao-vida-r", name: "Poção de Vida Reforçada", kind: "potion", level: 18, size: [1, 1], stack: 200, price: 19, heal: { hp: 560 }, desc: "Recupera 560 de HP." });
add({ id: "pocao-mana-r", name: "Poção de Mana Reforçada", kind: "potion", level: 18, size: [1, 1], stack: 200, price: 19, heal: { mp: 250 }, desc: "Recupera 250 de MP." });
add({ id: "pocao-vida-g", name: "Poção de Vida Grande", kind: "potion", level: 28, size: [1, 1], stack: 200, price: 28, heal: { hp: 700 }, desc: "Recupera 700 de HP." });
add({ id: "pocao-mana-g", name: "Poção de Mana Grande", kind: "potion", level: 28, size: [1, 1], stack: 200, price: 28, heal: { mp: 320 }, desc: "Recupera 320 de MP." });
add({ id: "pocao-vida-f", name: "Poção de Vida Forte", kind: "potion", level: 42, size: [1, 1], stack: 200, price: 62, heal: { hp: 1050 }, desc: "Recupera 1.050 de HP." });
add({ id: "pocao-mana-f", name: "Poção de Mana Forte", kind: "potion", level: 42, size: [1, 1], stack: 200, price: 62, heal: { mp: 480 }, desc: "Recupera 480 de MP." });
// a recarga (data/grupo.ts) vem escrita na própria poção
for (const t of T) if (t.kind === "potion" && t.heal) t.desc += t.heal.hp ? ` Na masmorra de grupo, recarga de ${POCAO_GRUPO_S} segundos.` : ` Na masmorra de grupo, recarga de ${MANA_GRUPO_S} segundos.`;
// pratos, petiscos, banquetes e tônicos (data/cozinha.ts)
for (const { price, ...q } of PRATOS) add({ ...q, price, kind: "potion", level: 1, size: [1, 1], stack: 50 });
add({ id: "elixir-p", name: "Elixir de Campo", kind: "potion", level: 6, size: [1, 1], stack: 200, price: 9, heal: { hp: 170, mp: 75 }, desc: "Recupera 170 de HP e 75 de MP de um gole só. Não se vende: só quem mexe com erva faz." });
add({ id: "elixir-m", name: "Elixir do Breu", kind: "potion", level: 18, size: [1, 1], stack: 200, price: 30, heal: { hp: 600, mp: 260 }, desc: "Recupera 600 de HP e 260 de MP de um gole só. Não se vende: só quem mexe com erva faz." });
add({ id: "elixir-g", name: "Elixir da Geada", kind: "potion", level: 42, size: [1, 1], stack: 200, price: 130, heal: { hp: 1150, mp: 520 }, desc: "Recupera 1.150 de HP e 520 de MP de um gole só. Não se vende: só quem mexe com erva faz." });
add({ id: "pedra-refino-baixo", name: "Pedra de Refino (Baixo)", kind: "material", level: 1, tier: "baixo", size: [1, 1], stack: 200, price: 6, desc: "Material de refino do Ferreiro, pra itens até o nível 20." });
add({ id: "pedra-refino-medio", name: "Pedra de Refino (Médio)", kind: "material", level: 21, tier: "medio", size: [1, 1], stack: 200, price: 26, desc: "Material de refino do Ferreiro, pra itens do nível 21 ao 40." });
add({ id: "pedra-refino-alto", name: "Pedra de Refino (Alto)", kind: "material", level: 41, tier: "alto", size: [1, 1], stack: 200, price: 80, desc: "Material de refino do Ferreiro, pra itens do nível 41 ao 60." });

export const ITEM_TPL: Record<string, ItemTpl> = Object.fromEntries(T.map((t) => [t.id, t]));
// treinos das duas armas de cada classe, na ordem: a inicial e a outra
export const CLASS_ARMS = {} as Record<ClassId, string[]>;
for (const t of T) if (t.arm && t.level === 1) { const l = (CLASS_ARMS[t.classes![0]] ??= []); if (!l.includes(t.arm.train)) l.push(t.arm.train); }
// a peça da mão esquerda de cada classe (o começo do id)
export const MAO_ESQUERDA = Object.fromEntries(T.filter((t) => t.slot === "offhand" && t.level === 1).map((t) => [t.classes![0], t.id.split("-")[0]])) as Record<ClassId, string>;
// o que cai sorteado (acessório e capa são fixos e têm lugar certo pra cair; feito à mão não cai, e a lendária tem conta própria em loot.ts)
export const EQUIP_TPLS = T.filter((t) => t.slot && t.kind !== "acc" && t.fonte !== "feito" && t.fonte !== "lenda");
// espaços onde um item pode ir: 4 anéis, 2 brincos, 2 braceletes
export const slotsOf = (s: EquipSlot): EquipSlot[] => (s === "ring1" ? ["ring1", "ring2", "ring3", "ring4"] : s === "ear1" ? ["ear1", "ear2"] : s === "wrist1" ? ["wrist1", "wrist2"] : [s]);
export const iconOf = (id: string) => ITEM_TPL[id]?.icon ?? id;
export const tpl = (id: string) => {
  const t = ITEM_TPL[id];
  if (!t) throw new Error("item desconhecido: " + id);
  return t;
};

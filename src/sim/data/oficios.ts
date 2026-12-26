import type { StatKey, Tier } from "../types";
import { ENGRAVE, scrollId, type Rarity } from "./extras";
import { BZ } from "./baixada";
import { DZ } from "./breu";
import { EZ } from "./estrada";
import { MZ } from "./morro";
import type { Mapa } from "./passagens";

// OFÍCIOS (desenho completo em OFICIOS.md): o que se coleta, com que ferramenta, onde nasce e o que se faz com aquilo.
// Por enquanto Mineração, Lenhador e Ervas, nos tiers Baixo e Médio (até onde vão os mapas). Couro e Pesca vêm depois.
export type OficioId = "mineracao" | "lenhador" | "ervas";
export interface Oficio {
  id: OficioId;
  nome: string;
  ferramenta: string;
  verbo: string; // o que aparece na barra
  ponto: Record<Tier, string>; // nome do que se coleta no mundo
  onde: string;
}
const T5 = (a: string, b: string, c: string, d: string, e: string): Record<Tier, string> => ({ baixo: a, medio: b, alto: c, altissimo: d, supremo: e });
export const OFICIOS: Record<OficioId, Oficio> = {
  mineracao: { id: "mineracao", nome: "Mineração", ferramenta: "Picareta", verbo: "Minerando", ponto: T5("Veio de ferro", "Veio de prata", "Veio de aço negro", "Veio de basalto", "Veio de mítrio"), onde: "Em cavernas, minas e ao pé dos paredões." },
  lenhador: { id: "lenhador", nome: "Lenhador", ferramenta: "Machadinha", verbo: "Cortando lenha", ponto: T5("Pinho marcado", "Carvalho marcado", "Freixo marcado", "Ébano marcado", "Teixo marcado"), onde: "Na beira das matas. A árvore boa tem uma fita vermelha." },
  ervas: { id: "ervas", nome: "Ervas", ferramenta: "Foice", verbo: "Colhendo", ponto: T5("Erva-do-trigal", "Folha-do-breu", "Flor-de-gelo", "Pimenta-de-brasa", "Raiz-da-pedra"), onde: "Em campo aberto, brejo e debaixo da mata." },
};
export const TIERS_T: Tier[] = ["baixo", "medio", "alto", "altissimo", "supremo"];
export const NIVEL_T: Record<Tier, number> = { baixo: 1, medio: 20, alto: 40, altissimo: 60, supremo: 80 }; // nível do ofício que cada tier pede
export const OFICIO_MAX = 100;

// ------------------------------------------------------------------ recursos (ficam no Saco de Recursos, fora da mochila)
export interface Recurso {
  id: string;
  nome: string;
  tier: Tier;
  of: OficioId;
  peso: number; // chance em 100 de sair numa coleta; 0 = achado ou feito no balcão
  achado?: boolean;
  feito?: boolean;
  serve: string;
}
export const RECURSO: Record<string, Recurso> = {};
type L = [string, string, string, number, string, ("achado" | "feito")?];
const poe = (of: OficioId, l: L[]) => {
  for (const [k, a, b, peso, serve, q] of l) for (const [tier, nome] of [["baixo", a], ["medio", b]] as [Tier, string][]) RECURSO[`${k}-${tier}`] = { id: `${k}-${tier}`, nome, tier, of, peso, serve, achado: q === "achado", feito: q === "feito" };
};
poe("mineracao", [
  ["minerio", "Ferro bruto", "Prata bruta", 62, "Pedra de Refino, runa de ataque e ferramentas."],
  ["lisa", "Pedra lisa", "Pedra lisa azul", 26, "É a base de toda runa."],
  ["cristal", "Cristal turvo", "Cristal claro", 12, "Runa de resistência mágica."],
  ["cristal-raro", "Cristal vivo", "Olho-de-prata", 0, "Achado raro. Melhora a Picareta e faz a Runa da Agulha.", "achado"],
]);
poe("lenhador", [
  ["lenha", "Lenha de pinho", "Lenha de carvalho", 60, "Vira carvão com o ferreiro."],
  ["madeira", "Tábua de pinho", "Tábua de carvalho", 26, "Runa de defesa e cabo de ferramenta."],
  ["seiva", "Seiva de pinho", "Seiva de carvalho", 14, "Runa de regeneração."],
  ["cerne", "Cerne vermelho", "Cerne negro", 0, "Achado raro. Melhora a Machadinha.", "achado"],
  ["carvao", "Carvão miúdo", "Carvão de lei", 0, "Entra em toda Pedra de Refino.", "feito"],
]);
poe("ervas", [
  ["folha", "Erva-do-trigal", "Folha-do-breu", 60, "Tinta de runa e poção de vida."],
  ["raiz", "Raiz doce", "Raiz amarga", 27, "Tinta de runa, poção de mana e runa de vida."],
  ["flor", "Flor de malva", "Flor de lanterna", 13, "Elixir, que cura vida e mana de uma vez."],
  ["flor-rara", "Malva-branca", "Lanterna-azul", 0, "Achado raro. Melhora a Foice e faz a Runa da Névoa.", "achado"],
  ["tinta", "Tinta de runa", "Tinta de runa negra", 0, "Três em cada runa.", "feito"],
]);
export const SACO_MAX = 999;
export const recursosDe = (of: OficioId, tier: Tier) => Object.values(RECURSO).filter((q) => q.of === of && q.tier === tier);

// ------------------------------------------------------------------ ferramentas: 1 a 5, uma por tier. Não quebram; melhoram com o Nilo
export interface PassoF { ouro: number; nivel: number; custa: [string, number][] }
export const FERRAMENTA: Record<OficioId, PassoF[]> = {
  mineracao: [{ ouro: 120, nivel: 1, custa: [] }, { ouro: 3200, nivel: 20, custa: [["minerio-baixo", 80], ["madeira-baixo", 20], ["cristal-raro-baixo", 2]] }],
  lenhador: [{ ouro: 120, nivel: 1, custa: [] }, { ouro: 3200, nivel: 20, custa: [["minerio-baixo", 50], ["madeira-baixo", 30], ["cerne-baixo", 2]] }],
  ervas: [{ ouro: 80, nivel: 1, custa: [] }, { ouro: 2800, nivel: 20, custa: [["minerio-baixo", 40], ["madeira-baixo", 20], ["flor-rara-baixo", 2]] }],
};
export const NOME_F = (of: OficioId, n: number) => `${OFICIOS[of].ferramenta} ${["", "simples", "de prata", "de aço negro", "de basalto", "de mítrio"][n]}`.trim();

// ------------------------------------------------------------------ números
export const xpOficio = (n: number) => 9 + Math.round(11 * Math.pow(n, 1.82)); // nível 20 em umas 4 horas, 40 em 15
export const XP_T: Record<Tier, number> = { baixo: 10, medio: 22, alto: 48, altissimo: 90, supremo: 160 };
// segundos por coleta: de 5,6 a 3
export const tempoColeta = (nivel: number, ferr: number) => Math.max(3, 5.6 - 0.9 * (ferr - 1) - 0.02 * (nivel - 1));
export const chanceAchado = (nivel: number, ferr: number) => 0.025 + 0.025 * (nivel / 100) + 0.004 * (ferr - 1);

// ------------------------------------------------------------------ onde nasce: regiões de cada mapa. O ponto some e volta noutro lugar da mesma região
export interface Regiao {
  mapa?: Mapa;
  andar?: string; // ou um andar de masmorra
  of: OficioId;
  tier: Tier;
  x: number;
  z: number;
  r: number;
  n: number; // pontos de pé ao mesmo tempo
}
const R = (mapa: Mapa, cz: number, of: OficioId, tier: Tier, ...l: [number, number, number, number][]): Regiao[] => l.map(([x, z, r, n]) => ({ mapa, of, tier, x, z: z + cz, r, n }));
const A = (tier: Tier, ...l: [string, number][]): Regiao[] => l.map(([andar, n]) => ({ andar, of: "mineracao" as const, tier, x: 0, z: 0, r: 0, n }));
export const REGIOES: Regiao[] = [
  // Vale: erva por toda parte, pinho nas matas, e ferro só ao pé dos paredões
  ...R("vale", 0, "ervas", "baixo", [-80, 74, 22, 5], [30, 70, 26, 5], [-30, 30, 26, 5], [80, 0, 26, 5], [-90, -10, 28, 4], [20, -80, 30, 4]),
  ...R("vale", 0, "lenhador", "baixo", [-52, 72, 26, 5], [-86, -58, 34, 6], [62, -34, 32, 5], [-20, -110, 34, 5], [100, 72, 26, 4]),
  ...R("vale", 0, "mineracao", "baixo", [38, -34, 24, 4], [-76, -46, 26, 4], [30, 55, 18, 2], [-50, 44, 22, 2]),
  // Estrada Velha
  ...R("estrada", EZ, "lenhador", "baixo", [-96, 60, 30, 6], [90, 20, 36, 5], [-60, -40, 34, 5]),
  ...R("estrada", EZ, "mineracao", "baixo", [-100, 48, 26, 5], [28, 60, 26, 4], [-84, -90, 34, 5], [90, -70, 34, 4]),
  ...R("estrada", EZ, "ervas", "baixo", [50, 78, 30, 5], [-30, 20, 32, 5], [30, -60, 32, 4]),
  // Morro dos Ogros: terra de minério
  ...R("morro", MZ, "mineracao", "medio", [-80, 46, 28, 6], [-12, -86, 30, 6], [90, -60, 34, 5], [-90, -60, 34, 5], [100, 20, 30, 4]),
  ...R("morro", MZ, "ervas", "medio", [-56, 92, 28, 5], [62, 60, 32, 5], [-50, -20, 32, 4]),
  // Baixada: pouca coisa cresce, mas a que cresce presta
  ...R("baixada", BZ, "ervas", "baixo", [-70, 40, 32, 5], [40, 96, 32, 5]),
  ...R("baixada", BZ, "ervas", "medio", [60, -40, 40, 5]),
  ...R("baixada", BZ, "lenhador", "baixo", [-96, 0, 34, 4], [100, 90, 30, 4]),
  // Mata do Breu: madeira e erva
  ...R("breu", DZ, "lenhador", "medio", [-56, 92, 32, 6], [30, 80, 34, 6], [50, 20, 34, 6], [-60, -30, 36, 6], [20, -60, 38, 6]),
  ...R("breu", DZ, "ervas", "medio", [-74, 20, 30, 5], [90, 60, 32, 5], [-20, -90, 40, 5], [90, -50, 34, 4]),
  // cavernas e minas: o melhor lugar pra minério
  ...A("baixo", ["carvalho-1", 4], ["carvalho-2", 5], ["alcateia-1", 5], ["alcateia-2", 6], ["urso-rei-1", 6], ["mina-1", 8], ["mina-2", 7], ["mina-3", 8]),
  ...A("medio", ["fortim-3", 8]),
];

// ------------------------------------------------------------------ receitas: sempre no balcão de alguém, nunca falham
export type Oficina = "forja" | "runas" | "ervas";
export interface Receita {
  id: string;
  em: Oficina;
  of: OficioId;
  nivel: number;
  grupo: string;
  sai: [string, number]; // recurso ou item
  entra: [string, number][]; // recurso ou item
  ouro: number;
  xp: number;
}
const doTier = (f: (t: Tier, n: number, k: number) => Receita[]) => (["baixo", "medio"] as Tier[]).flatMap((t, i) => f(t, i ? 20 : 1, i ? 4 : 1));
const NIVEL_R: Record<Rarity, number> = { facil: 4, media: 8, dificil: 12, muito: 15, rarissima: 18 }; // somado ao começo do tier
// ingrediente principal de cada runa. As que faltam pedem couro, garra ou concha, e chegam com esses ofícios
const PRINCIPAL: Partial<Record<StatKey, [string, number]>> = {
  atk: ["minerio", 4], hpMax: ["raiz", 4], def: ["madeira", 4], mres: ["cristal", 2], hpRegen: ["seiva", 2], eva: ["flor-rara", 1], pen: ["cristal-raro", 1],
  atkPct: ["reliquia", 1], critDmg: ["reliquia", 1], skillDmg: ["reliquia", 1], critRate: ["reliquia", 3], critCap: ["reliquia", 3],
};
export const RECEITAS: Receita[] = [
  ...doTier((t, n, k) => [
    { id: `carvao-${t}`, em: "forja", of: "lenhador", nivel: n, grupo: "Material", sai: [`carvao-${t}`, 1], entra: [[`lenha-${t}`, 3]], ouro: 2 * k, xp: 4 * k },
    { id: `pedra-refino-${t}`, em: "forja", of: "mineracao", nivel: n + 2, grupo: "Reforço", sai: [`pedra-refino-${t}`, 1], entra: [[`minerio-${t}`, 4], [`carvao-${t}`, 2]], ouro: 10 * k, xp: 12 * k },
  ]),
  ...doTier((t, n, k) => [
    { id: `tinta-${t}`, em: "runas", of: "ervas", nivel: n, grupo: "Material", sai: [`tinta-${t}`, 1], entra: [[`folha-${t}`, 3], [`raiz-${t}`, 1]], ouro: 3 * k, xp: 6 * k },
    ...(Object.entries(PRINCIPAL) as [StatKey, [string, number]][]).map(([s, [m, q]]): Receita => {
      const r = ENGRAVE[s]!.r;
      return { id: scrollId(s, t), em: "runas", of: "mineracao", nivel: n + NIVEL_R[r], grupo: r === "facil" || r === "media" ? "Runas" : m === "reliquia" ? "Runas de Relíquia" : "Runas raras", sai: [scrollId(s, t), 1], entra: [[`lisa-${t}`, 1], [`tinta-${t}`, 3], [`essencia-${t}`, 2], [`${m}-${t}`, q]], ouro: { facil: 40, media: 80, dificil: 200, muito: 600, rarissima: 1800 }[r] * k, xp: { facil: 30, media: 45, dificil: 90, muito: 160, rarissima: 300 }[r] * k };
    }),
  ]),
  { id: "pocao-vida-p", em: "ervas", of: "ervas", nivel: 1, grupo: "Poções", sai: ["pocao-vida-p", 3], entra: [["folha-baixo", 2]], ouro: 3, xp: 5 },
  { id: "pocao-mana-p", em: "ervas", of: "ervas", nivel: 2, grupo: "Poções", sai: ["pocao-mana-p", 3], entra: [["folha-baixo", 1], ["raiz-baixo", 1]], ouro: 3, xp: 5 },
  { id: "elixir-p", em: "ervas", of: "ervas", nivel: 6, grupo: "Elixires", sai: ["elixir-p", 2], entra: [["folha-baixo", 2], ["raiz-baixo", 1], ["flor-baixo", 1]], ouro: 8, xp: 14 },
  { id: "pocao-vida-m", em: "ervas", of: "ervas", nivel: 12, grupo: "Poções", sai: ["pocao-vida-m", 3], entra: [["folha-baixo", 5], ["raiz-baixo", 1]], ouro: 9, xp: 16 },
  { id: "pocao-mana-m", em: "ervas", of: "ervas", nivel: 14, grupo: "Poções", sai: ["pocao-mana-m", 3], entra: [["folha-baixo", 3], ["raiz-baixo", 3]], ouro: 9, xp: 16 },
  { id: "elixir-m", em: "ervas", of: "ervas", nivel: 22, grupo: "Elixires", sai: ["elixir-m", 2], entra: [["folha-medio", 2], ["raiz-medio", 1], ["flor-medio", 1]], ouro: 30, xp: 50 },
];

import type { ClassId } from "../types";
import type { PathId, Skill, SkillKind } from "./skills";

// PASSIVAS DE CAMINHO (HABILIDADES-REFORMA.md; no código, "dons"). Quatro em cada caminho, três graus em cada uma, e pontos só delas: 1 a cada 3 níveis, do 10 ao 49, 14 ao
// todo. Um caminho inteiro custa 12, os dois custariam 24: a escolha mora aí. As passivas de treino continuam subindo sozinhas e não entram nesta conta.
// Duas famílias: a que muda a própria habilidade (`mod`, e a janela já mostra o número novo) e a que mora na luta, que tiles.ts e mecanica.ts perguntam com `ch.dom(id)`.
export interface Dom {
  id: string;
  cls: ClassId;
  via: PathId;
  lv: number;
  name: string;
  color: string;
  val: number[]; // o número em cada grau
  desc: string; // {v} = o número do grau
  un?: string; // "%" (o de sempre), " s", ""…
  armas?: string[]; // Maestria: o que vem antes do traço no id da arma
  mod?: (s: Skill, v: number) => Partial<Skill> | null | undefined;
  selo?: boolean; // enquanto age, aparece na fileira dos reforços
}
export const DOM_NV = 10, DOM_CADA = 3, DOM_MAX = 14;
export const pontosDom = (nivel: number) => (nivel < DOM_NV ? 0 : Math.min(DOM_MAX, 1 + Math.floor((nivel - DOM_NV) / DOM_CADA)));

const AREA = new Set<SkillKind>(["blast", "leap", "ring", "cone", "arc", "line", "plow", "ground", "trap"]);
const mais = (s: Skill, v: number): Partial<Skill> => ({ ...(s.power && { power: s.power * (1 + v / 100), ...(s.pulsa && { pulsa: { ...s.pulsa, power: s.pulsa.power * (1 + v / 100) } }) }), ...(s.dot && { dot: s.dot * (1 + v / 100) }) });
const vale = (s: Skill, v: number): Partial<Skill> => (s.val && s.unit !== "s" ? { val: [s.val[0] * (1 + v / 100), s.val[1] * (1 + v / 100)] } : {});
const DANO_FIXO = new Set(["passo-costas"]);
const lista = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} ou ${l[l.length - 1]}` : l[0]);
export const DOM_ARMAS: Record<string, string> = {}; // o nome de cada tipo de arma, que a janela mostra
const maestria = (cls: ClassId, via: PathId, nome: string, color: string, armas: Record<string, string>): Dom => (Object.assign(DOM_ARMAS, armas), {
  id: `maestria-${via}`, cls, via, lv: 10, name: nome, color, val: [4, 7, 10], armas: Object.keys(armas), desc: `Com ${lista(Object.values(armas))} na mão, as habilidades deste caminho ficam {v} mais fortes.`,
  mod: (s, v) => (s.group !== via || DANO_FIXO.has(s.id) ? null : s.power || s.dot ? mais(s, v) : vale(s, v)),
});
type D = Omit<Dom, "cls" | "via">;
const arvore = (cls: ClassId, via: PathId, m: Dom, ...l: D[]): Dom[] => [m, ...l.map((d) => ({ cls, via, ...d }))];

export const DONS: Dom[] = [
  ...arvore("guerreiro", "lamina", maestria("guerreiro", "lamina", "Maestria do Gladiador", "#ff9a6a", { alabarda: "Alabarda", gemeas: "Espadas Gêmeas" }),
    { id: "ritmo-batalha", lv: 20, name: "Ritmo de Batalha", color: "#ffb27a", val: [0.8, 1.4, 2], selo: true, desc: "Cada golpe ou habilidade que acerta deixa você {v} mais forte, até cinco vezes. Quatro segundos sem acertar, e o ritmo se perde." },
    { id: "corte-fundo", lv: 30, name: "Corte Fundo", color: "#ff6a5a", val: [12, 24, 36], desc: "Seus sangramentos duram {v} a mais, e cada segundo a mais também fere.", mod: (s, v) => (s.dot && s.dur ? { dot: s.dot * (1 + v / 100), dur: Math.round(s.dur * (1 + v / 100) * 10) / 10 } : null) },
    { id: "sem-descanso", lv: 40, name: "Sem Descanso", color: "#ffd08a", val: [0.5, 1, 1.5], un: " s", desc: "Cada inimigo que você derruba adianta todas as suas recargas em {v}." }),
  ...arvore("guerreiro", "fortaleza", maestria("guerreiro", "fortaleza", "Maestria do Defensor", "#9ab8e0", { montante: "Montante", longa: "Espada e Broquel" }),
    { id: "postura-firme", lv: 20, name: "Postura Firme", color: "#a8c8f0", val: [10, 20, 30], desc: "Atordoamento, lentidão e prisão duram {v} menos em você." },
    { id: "mao-pesada", lv: 30, name: "Mão Pesada", color: "#d8b890", val: [3, 6, 9], desc: "Suas habilidades de um alvo só batem {v} mais forte.", mod: (s, v) => (s.power && ["melee", "rush", "bolt"].includes(s.kind) && !s.bounce ? mais(s, v) : null) },
    { id: "cercado", lv: 40, name: "Cercado", color: "#8aa8d8", val: [1, 1.6, 2.2], desc: "Cada inimigo a até 2 quadrados tira {v} do dano que você recebe, até cinco inimigos." }),
  ...arvore("paladino", "cruzado", maestria("paladino", "cruzado", "Maestria do Cruzado", "#ffc24a", { marreta: "Martelo de Guerra", mangual: "Mangual" }),
    { id: "juramento-ardente", lv: 20, name: "Juramento Ardente", color: "#ffb03a", val: [25, 50, 75], desc: "A explosão do Juramento bate {v} mais forte em quem está em volta do alvo, e alcança um quadrado a mais." },
    { id: "mao-justica", lv: 30, name: "Mão da Justiça", color: "#ffe28a", val: [2, 4, 6], desc: "Suas habilidades têm {v} a mais de chance de crítico." },
    { id: "fogo-sagrado", lv: 40, name: "Fogo Sagrado", color: "#ff9a4a", val: [3, 6, 9], desc: "Suas habilidades em área batem {v} mais forte.", mod: (s, v) => (s.power && (AREA.has(s.kind) || s.id === "brasa" || s.id === "martelo-orbital") ? mais(s, v) : null) }),
  ...arvore("paladino", "guardiao", maestria("paladino", "guardiao", "Maestria do Guardião", "#9fc8ff", { maca: "Maça e Escudo", lume: "Maça e Lanterna Sagrada" }),
    { id: "juramento-sereno", lv: 20, name: "Juramento Sereno", color: "#b8ffd0", val: [0.8, 1.4, 2], desc: "A explosão do Juramento também recupera {v} da vida de quem é do grupo e está por perto." },
    { id: "passo-firme", lv: 30, name: "Passo Firme", color: "#c8d8f0", val: [15, 30, 45], desc: "Você fica {v} menos tempo lento ou preso." },
    { id: "voz-comando", lv: 40, name: "Voz de Comando", color: "#ffd24a", val: [10, 20, 30], desc: "A Palavra Dura dura {v} a mais, e volta mais cedo na mesma medida.", mod: (s, v) => (s.id === "palavra-dura" && s.val ? { val: [s.val[0] * (1 + v / 100), s.val[1] * (1 + v / 100)], cd: s.cd * (1 - v / 100) } : null) }),
  ...arvore("cacador", "atirador", maestria("cacador", "atirador", "Maestria do Atirador", "#e8c86a", { arco: "Arco", besta: "Besta Pesada" }),
    { id: "cadencia", lv: 20, name: "Cadência", color: "#f0d890", val: [0.7, 1.1, 1.5], selo: true, desc: "Cada tiro seguido no mesmo alvo bate {v} mais forte que o anterior, até cinco vezes. Trocar de alvo começa de novo." },
    { id: "vista-longa", lv: 30, name: "Vista Longa", color: "#b8e0a0", val: [1], un: " quadrado", desc: "Suas habilidades de tiro alcançam {v} a mais.", mod: (s, v) => ((s.range ?? 0) >= 4 && ["bolt", "blast", "ground", "line", "curse"].includes(s.kind) ? { range: s.range! + v } : null) },
    { id: "ponta-aco", lv: 40, name: "Ponta de Aço", color: "#d0d8e8", val: [5, 10, 15], desc: "Seus críticos causam {v} a mais de dano." }),
  ...arvore("cacador", "sombra", maestria("cacador", "sombra", "Maestria do Caçador", "#a89ac8", { leves: "Bestas Leves" }),
    { id: "veneno-forte", lv: 20, name: "Veneno Forte", color: "#8ae04a", val: [6, 12, 18], desc: "Seus venenos causam {v} a mais de dano.", mod: (s, v) => (s.dot ? { dot: s.dot * (1 + v / 100) } : s.id === "peconha" ? vale(s, v) : null) },
    { id: "mao-armadilha", lv: 30, name: "Mão Firme", color: "#c8a068", val: [3, 6, 9], un: " s", desc: "Quando a sua armadilha dispara, o Sumiço volta {v} mais cedo." },
    { id: "presa-forte", lv: 20, name: "Presa Forte", color: "#c8d0e0", val: [12, 24, 36], desc: "O seu lobo, o Bote e a Matilha batem {v} mais forte.", mod: (s, v) => (s.id === "lobo" ? vale(s, v) : s.id === "bote" || s.id === "matilha" ? mais(s, v) : null) },
    { id: "pes-leves", lv: 40, name: "Pés Leves", color: "#b8f0c0", val: [4, 8, 12], selo: true, desc: "Depois de usar uma habilidade, você anda {v} mais rápido por 3 segundos." }),
  ...arvore("barbaro", "furia-c", maestria("barbaro", "furia-c", "Maestria da Fúria", "#ff5a3a", { machado: "Machado", machados: "Machados Gêmeos" }),
    { id: "cicatrizes", lv: 20, name: "Cicatrizes", color: "#ff8a6a", val: [2, 3, 4], selo: true, desc: "Cada golpe que você leva deixa a sua próxima habilidade {v} mais forte, até cinco golpes." },
    { id: "sangue-fio", lv: 30, name: "Sangue no Fio", color: "#e04a4a", val: [7, 14, 21], desc: "Seus cortes sangram {v} a mais.", mod: (s, v) => (s.dot ? { dot: s.dot * (1 + v / 100) } : null) },
    { id: "ultima-furia", lv: 40, name: "Última Fúria", color: "#ffb04a", val: [8, 16, 24], desc: "Com a Fúria cheia, seus críticos causam {v} a mais de dano." }),
  ...arvore("barbaro", "totem", maestria("barbaro", "totem", "Maestria do Totem", "#a8b060", { clava: "Clava de Guerra" }),
    { id: "elo-totens", lv: 20, name: "Elo dos Totens", color: "#c8a868", val: [15, 30, 45], desc: "Seus totens e os Espíritos do Mato ficam {v} mais tempo.", mod: (s, v) => ((s.kind === "totem" || s.id === "espiritos") && s.dur ? { dur: Math.round(s.dur * (1 + v / 100)) } : null) },
    { id: "couro-bicho", lv: 30, name: "Couro de Bicho", color: "#b88a5a", val: [2, 4, 6], desc: "{v} a mais de vida máxima." },
    { id: "passo-gigante", lv: 40, name: "Passo do Gigante", color: "#9ab878", val: [1, 1.6, 2.2], un: " s", desc: "Suas habilidades em área deixam os inimigos lentos por {v}." }),
  ...arvore("mago", "elemental", maestria("mago", "elemental", "Maestria do Elementalista", "#ff8a3a", { foice: "Foice Arcana", varinha: "Varinha e Orbe" }),
    { id: "faisca", lv: 20, name: "Faísca", color: "#ffb03a", val: [8, 16, 24], desc: "As reações entre elementos causam {v} a mais de dano." },
    { id: "tres-elementos", lv: 30, name: "Três Elementos", color: "#ffe86a", val: [8, 13, 18], selo: true, desc: "Fogo, gelo e raio, um atrás do outro em qualquer ordem: a próxima magia sai {v} mais forte." },
    { id: "calor", lv: 40, name: "Calor", color: "#ff6a2a", val: [12, 24, 36], desc: "Crítico de magia deixa o alvo queimando: mais {v} de dano em 4 segundos." }),
  ...arvore("mago", "arcano", maestria("mago", "arcano", "Maestria do Arcanista", "#c070ff", { cajado: "Cajado", tomo: "Varinha e Tomo" }),
    { id: "memoria", lv: 20, name: "Memória", color: "#8ab0ff", val: [4, 8, 12], desc: "Suas habilidades gastam {v} menos mana.", mod: (s, v) => (s.mp ? { mp: s.mp * (1 - v / 100) } : null) },
    { id: "mente-rapida", lv: 30, name: "Mente Rápida", color: "#b0a0ff", val: [4, 8, 12], desc: "Você conjura {v} mais depressa.", mod: (s, v) => (s.conj ? { conj: s.conj * (1 - v / 100) } : null) },
    { id: "familiar-fiel", lv: 40, name: "Familiar Fiel", color: "#d8a0ff", val: [12, 24, 36], desc: "O Familiar bate {v} mais forte, e fica esse tanto a mais.", mod: (s, v) => (s.id === "familiar" ? { ...vale(s, v), dur: Math.round((s.dur ?? 0) * (1 + v / 100)) } : null) }),
  ...arvore("clerigo", "luz", maestria("clerigo", "luz", "Maestria da Luz", "#c8ffb0", { baculo: "Cetro", relicario: "Sineta e Relicário" }),
    { id: "cantico", lv: 20, name: "Cântico", color: "#a8ffc0", val: [1.5, 2.5, 3.5], selo: true, desc: "Cada cura seguida sai {v} mais forte que a anterior, até cinco. Seis segundos sem curar, e começa de novo." },
    { id: "mao-leve", lv: 30, name: "Mão Leve", color: "#c8f4ff", val: [6, 12, 18], desc: "Suas curas gastam {v} menos mana.", mod: (s, v) => (s.mp && CURAS.has(s.id) ? { mp: s.mp * (1 - v / 100) } : null) },
    { id: "luz-fica", lv: 40, name: "Luz que Fica", color: "#fff0b0", val: [8, 16, 24], desc: "Quem você cura com o Alento recupera mais {v} do que recebeu, aos poucos, por 4 segundos." }),
  ...arvore("clerigo", "juizo", maestria("clerigo", "juizo", "Maestria do Juízo", "#ffc850", { estandarte: "Estandarte", sineta: "Sineta e Livro" }),
    { id: "luz-partilhada", lv: 20, name: "Luz Partilhada", color: "#ffe0a0", val: [10, 20, 30], desc: "A parte do seu dano que vira cura é {v} maior." },
    { id: "voz-alta", lv: 30, name: "Voz Alta", color: "#fff0b0", val: [1], un: " quadrado", desc: "A Badalada e o Raio de Sol alcançam {v} a mais.", mod: (s, v) => (s.id === "badalada" || s.id === "raio-sol" ? { range: s.range! + v } : null) },
    { id: "sem-perdao", lv: 40, name: "Sem Perdão", color: "#ffa070", val: [3, 6, 9], desc: "Em inimigo com menos da metade da vida, você causa {v} a mais de dano." }),
  ...arvore("bardo", "guerra", maestria("bardo", "guerra", "Maestria da Guerra", "#e8803a", { maracas: "Maracas" }),
    { id: "pe-ritmo", lv: 20, name: "Pé no Ritmo", color: "#ffc060", val: [3, 6, 9], desc: "Com uma canção no ar, você ataca {v} mais rápido." },
    { id: "viva", lv: 30, name: "Viva!", color: "#fff0a0", val: [0.7, 1.4, 2], un: " s", desc: "Cada inimigo que você derruba alonga os seus reforços em {v}." },
    { id: "corpo-fechado", lv: 40, name: "Corpo Fechado", color: "#a8b8d8", val: [2, 4, 6], desc: "Com uma canção no ar, você recebe {v} menos dano." }),
  ...arvore("bardo", "estrada", maestria("bardo", "estrada", "Maestria da Estrada", "#8ad8e0", { alaude: "Alaúde", flauta: "Flauta" }),
    { id: "verso-praga", lv: 20, name: "Verso de Praga", color: "#c8e04a", val: [50, 75, 100], desc: "Quando cai um inimigo com a sua Sátira, ela pula pro mais próximo, com {v} do tempo dela." },
    { id: "voz-estandarte", lv: 30, name: "Voz de Estandarte", color: "#ffb0d8", val: [1, 2, 3], un: " quadrados", desc: "Suas canções chegam no grupo {v} mais longe." },
    { id: "dedos-rapidos", lv: 40, name: "Dedos Rápidos", color: "#b0f0e0", val: [2, 4, 6], desc: "Suas habilidades voltam {v} mais cedo.", mod: (s, v) => (s.cd && s.kind !== "song" ? { cd: s.cd * (1 - v / 100) } : null) }),
  ...arvore("ladino", "veneno", maestria("ladino", "veneno", "Maestria do Envenenador", "#7ad04a", { garras: "Garras" }),
    { id: "ferida-aberta", lv: 20, name: "Ferida Aberta", color: "#ff6a5a", val: [0.3, 0.6, 0.9], un: " s", desc: "Cada golpe seu estica em {v} o sangramento e o veneno que já estão no alvo, até 8 segundos." },
    { id: "sangue-ruim", lv: 30, name: "Sangue Ruim", color: "#a8c040", val: [3, 6, 9], desc: "Inimigo que você envenena ou faz sangrar causa {v} menos dano enquanto isso dura." },
    { id: "antidoto", lv: 40, name: "Antídoto", color: "#9cffb0", val: [4, 8, 12], desc: "{v} do dano dos seus venenos e sangramentos volta como vida." }),
  ...arvore("ladino", "emboscada", maestria("ladino", "emboscada", "Maestria do Assassino", "#9a8ae0", { adagas: "Adagas", aparo: "Espada e Adaga" }),
    { id: "embalo-sombra", lv: 20, name: "Embalo", color: "#9ab0e0", val: [35, 70, 100], desc: "Cada inimigo que você derruba tira {v} do que falta na recarga do Passo nas Costas." },
    { id: "lamina-fria", lv: 30, name: "Lâmina Fria", color: "#c8d8f0", val: [5, 10, 15], desc: "Seus críticos causam {v} a mais de dano." },
    { id: "vulto", lv: 40, name: "Vulto", color: "#8a90b8", val: [8, 16, 24], selo: true, desc: "Depois de sumir ou pular pras costas de alguém, você anda {v} mais rápido por 3 segundos." }),
];
const CURAS = new Set(["alento", "poco", "clamor", "chuva-mansa", "mao-estendida", "vela", "sino-vigilia", "anel-sol", "anjo"]);
export const DOM: Record<string, Dom> = Object.fromEntries(DONS.map((d) => [d.id, d]));
export const donsDe = (cls: ClassId) => DONS.filter((d) => d.cls === cls);
const txt = (v: number) => (Math.round(v * 10) / 10).toLocaleString("pt-BR");
export const domTxt = (d: Dom, n: number) => { const v = d.val[Math.max(0, n - 1)]; return txt(v) + (d.un === " quadrados" && v === 1 ? " quadrado" : d.un === " s" ? (v < 2 ? " segundo" : " segundos") : d.un ?? "%"); };
export const domDesc = (d: Dom, n: number) => d.desc.replace("{v}", domTxt(d, n));
// a de cima na árvore: sem um ponto nela, a de baixo não abre
export const domAntes = (d: Dom) => { const l = DONS.filter((q) => q.via === d.via); return l[l.indexOf(d) - 1]; };
// essa distribuição vale pra este personagem? Devolve por que não
export function donsValem(r: Record<string, number>, cls: ClassId, nivel: number): string | null {
  let soma = 0;
  for (const [id, n] of Object.entries(r)) {
    const d = Object.prototype.hasOwnProperty.call(DOM, id) ? DOM[id] : null;
    if (!d || d.cls !== cls || !Number.isInteger(n) || n < 1 || n > d.val.length) return "Isso não existe.";
    if (nivel < d.lv) return `${d.name} abre no nível ${d.lv}.`;
    const a = domAntes(d); if (a && !(r[a.id] > 0)) return `Antes, um ponto em ${a.name}.`;
    soma += n;
  }
  return soma > pontosDom(nivel) ? "Faltam pontos de passiva." : null;
}

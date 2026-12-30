import type { Grau } from "../types";

// COZINHA E TÔNICOS (OFICIOS.md, "Cozinha"). Tudo sai em lote e barato: quem cozinha ganha na quantidade, porque todo mundo gasta todo dia.
// Prato: um de cada vez, fora de luta. Petisco: um segundo lugar, mais leve. Banquete: um prato que serve o grupo. Tônico: na luta, por segundos, com espera.
export interface Comida { hpMax?: number; atk?: number; def?: number; menos?: number; mpRegen?: number; critRate?: number; atkSpd?: number; dur: number }
export interface Petisco { moveSpd?: number; colhe?: number; hpRegen?: number; xp?: number; dur: number }
export type TonicoId = "pele" | "furia" | "vento" | "limpeza" | "regen" | "sombra";
export interface Tonico { id: TonicoId; dur: number; espera: number }
export interface PratoTpl { id: string; name: string; price: number; icon: string; ver?: number; comida?: Comida; petisco?: Petisco; banquete?: boolean; tonico?: Tonico; desc: string }
export interface ReceitaC { id: string; of: "pesca" | "ervas"; em: "cozinha" | "ervas"; nivel: number; grupo: string; sai: [string, number]; entra: [string, number][]; ouro: number; xp: number; fino?: boolean }

const G: Grau[] = ["cru", "baixo", "medio", "frio", "alto", "topo"], N = [1, 10, 20, 30, 40, 50], SUF = ["p", "b", "m", "f", "g", "t"];
const PEIXE = ["Piaba", "Lambari", "Dourado", "Surubim", "Pirarucu", "Jaú"], PRECO = [2, 3, 6, 10, 16, 24], XP = [28, 52, 100, 180, 300, 440];
const FOTO = ["p", "p", "m", "m", "g", "g"]; // três desenhos por prato: simples, de festa e de rei
const br = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
// a mão de quem faz: o prato pode sair caprichado ou de mestre. Mais forte e dura mais
export const MAO = [{ nome: "", k: 1, min: 20 }, { nome: "Caprichado", k: 1.15, min: 25 }, { nome: "de Mestre", k: 1.3, min: 30 }];
export const chanceMao = (folga: number) => { const mestre = Math.min(18, Math.max(0, folga - 4) * 0.7), cap = Math.min(45, 8 + folga * 1.3); return { simples: Math.round(100 - cap - mestre), caprichado: Math.round(cap), mestre: Math.round(mestre) }; };
export const comMao = (id: string, m: number) => (m ? `${id}+${m}` : id);

type Efeito = Exclude<keyof Comida, "dur">;
const DIZ: Record<Efeito, (n: string) => string> = { hpMax: (n) => `+${n}% de vida`, atk: (n) => `+${n}% de ataque`, def: (n) => `+${n}% de defesa e resistência mágica`, menos: (n) => `Sofre ${n}% menos dano`, mpRegen: (n) => `+${n}% de recuperação de mana`, critRate: (n) => `+${n}% de taxa crítica`, atkSpd: (n) => `+${n}% de velocidade de ataque` };
// prato, como se chama, o que dá em cada grau, nível a mais que o do grau, e o que vai junto do peixe
const FAMILIAS: [string, (p: string) => string, Efeito, number[], number, [string, number][]][] = [
  ["caldo", (p) => `Caldo de ${p}`, "hpMax", [6, 8, 10, 12, 14, 16], 0, [["raiz", 2]]],
  ["brasa", (p) => `${p} na Brasa`, "atk", [4, 5.5, 7, 8.5, 10, 11.5], 2, [["lenha", 3]]],
  ["ensopado", (p) => `Ensopado de ${p}`, "def", [7, 9.5, 12, 14.5, 17, 19.5], 3, [["raiz", 1], ["folha", 3]]],
  ["crosta", (p) => `${p} em Crosta de Sal`, "menos", [3, 4, 5, 6, 7, 8], 4, [["concha", 2]]],
  ["moqueca", (p) => `Moqueca de ${p}`, "mpRegen", [20, 28, 36, 44, 52, 60], 5, [["folha", 2], ["flor", 1]]],
  ["torta", (p) => `Torta de ${p}`, "atkSpd", [3, 4, 5, 6, 7, 8], 6, [["raiz", 2], ["oleo", 1]]],
  ["espeto", (p) => `Espeto Apimentado de ${p}`, "critRate", [1.5, 2, 2.5, 3, 3.5, 4], 7, [["lenha", 2], ["flor", 1]]],
];
export const PRATOS: PratoTpl[] = [], RECEITAS_C: ReceitaC[] = [];
const REGRA = "Come-se fora de luta, e um prato toma o lugar do outro.";
for (const [f, nome, ef, v, mais, junto] of FAMILIAS) G.forEach((g, i) => {
  const id = `${f}-${SUF[i]}`;
  MAO.forEach((m, q) => {
    const n = Math.round(v[i] * m.k * 10) / 10;
    PRATOS.push({ id: comMao(id, q), name: nome(PEIXE[i]) + (m.nome ? ` ${m.nome}` : ""), price: PRECO[i] * (1 + q), icon: `${f}-${FOTO[i]}`, ...(q && { ver: q }), comida: { [ef]: n, dur: m.min * 60 }, desc: `${DIZ[ef](br(n))} por ${m.min} minutos. ${REGRA}` });
  });
  RECEITAS_C.push({ id, of: "pesca", em: "cozinha", nivel: N[i] + mais, grupo: ["Pratos simples", "Pratos simples", "Pratos de festa", "Pratos de festa", "Pratos de rei", "Pratos de rei"][i], sai: [id, 5], entra: [[`peixe-${g}`, 6], ...junto.map(([k, n]): [string, number] => [`${k}-${g}`, n])], ouro: PRECO[i] * 11, xp: Math.round(XP[i] * (1 + mais * 0.06)), fino: true });
});
// ---- petiscos: três tamanhos, 10 minutos
const PET = [0, 2, 4], ERVA = { flor: ["Trevo", "Malva", "Lanterna", "Flor de Sal", "Flor-de-gelo", "Flor-do-vento"], raiz: ["Raiz Miúda", "Raiz Doce", "Raiz Amarga", "Raiz de Pedra", "Raiz Fria", "Raiz de Sol"] };
const PETISCOS: [string, (i: number) => string, Exclude<keyof Petisco, "dur">, number[], number, "pesca" | "ervas", (g: string) => [string, number][], (n: string) => string][] = [
  ["bolinho", (i) => `Bolinho de ${PEIXE[i]}`, "moveSpd", [4, 6, 8], 1, "pesca", (g) => [[`peixe-${g}`, 4], [`oleo-${g}`, 1]], (n) => `Anda ${n}% mais rápido`],
  ["iscas", (i) => `Iscas de ${PEIXE[i]}`, "colhe", [8, 12, 16], 3, "pesca", (g) => [[`peixe-${g}`, 4], [`folha-${g}`, 2]], (n) => `Coleta ${n}% mais rápido`],
  ["cha", (i) => `Chá de ${ERVA.flor[i]}`, "hpRegen", [40, 70, 100], 2, "ervas", (g) => [[`folha-${g}`, 4], [`flor-${g}`, 1]], (n) => `+${n}% de recuperação de vida`],
  ["biscoito", (i) => `Biscoito de ${ERVA.raiz[i]}`, "xp", [3, 4, 5], 5, "ervas", (g) => [[`raiz-${g}`, 4], [`folha-${g}`, 2]], (n) => `+${n}% de experiência ao derrubar inimigos`],
];
for (const [f, nome, ef, v, mais, of, entra, diz] of PETISCOS) PET.forEach((i, k) => {
  const id = `${f}-${SUF[i]}`;
  PRATOS.push({ id, name: nome(i), price: Math.max(1, Math.round(PRECO[i] * 0.7)), icon: f, petisco: { [ef]: v[k], dur: 600 }, desc: `${diz(br(v[k]))} por 10 minutos. Petisco: soma com o prato, e um toma o lugar do outro.` });
  RECEITAS_C.push({ id, of, em: "cozinha", nivel: N[i] + mais, grupo: "Petiscos", sai: [id, 5], entra: entra(G[i]), ouro: PRECO[i] * 8, xp: Math.round(XP[i] * 0.8) });
});
// ---- banquete: um só, serve o grupo inteiro que está perto
([[2, "Banquete da Vila", { hpMax: 7, atk: 5, def: 8 }], [4, "Banquete do Castelo", { hpMax: 10, atk: 7, def: 12 }], [5, "Banquete de Aurem", { hpMax: 12, atk: 8.5, def: 14 }]] as [number, string, Omit<Comida, "dur">][]).forEach(([i, name, c]) => {
  const id = `banquete-${SUF[i]}`, g = G[i];
  PRATOS.push({ id, name, price: PRECO[i] * 8, icon: "banquete", banquete: true, comida: { ...c, dur: 1800 }, desc: `Serve todo o grupo que estiver perto: ${DIZ.hpMax(br(c.hpMax!))}, ${DIZ.atk(br(c.atk!))} e ${DIZ.def(br(c.def!))} por 30 minutos. ${REGRA}` });
  RECEITAS_C.push({ id, of: "pesca", em: "cozinha", nivel: N[i] + 9, grupo: "Banquetes", sai: [id, 1], entra: [[`peixe-${g}`, 12], [`raiz-${g}`, 5], [`folha-${g}`, 5], [`flor-${g}`, 3], [`perola-${g}`, 1]], ouro: PRECO[i] * 14, xp: XP[i] * 3 });
});
// ---- tônicos: bebem-se na luta. Um de cada vez, e a espera vale pra todos
const T: [TonicoId, string, number, number, number, number, string, [string, number][], string][] = [
  ["limpeza", "Tônico de Limpeza", 0, 60, 12, 1, "baixo", [["folha", 4], ["flor", 1]], "Tira na hora veneno, fogo, sangramento, lentidão e tudo que os inimigos deixaram em você."],
  ["regen", "Tônico de Regeneração", 10, 60, 16, 1, "baixo", [["folha", 4], ["seiva", 2]], "Recupera 25% da vida em 10 segundos."],
  ["pele", "Tônico Pele de Pedra", 8, 60, 24, 2, "medio", [["raiz", 4], ["concha", 2]], "Sofre 20% menos dano por 8 segundos."],
  ["vento", "Tônico do Vento", 8, 60, 28, 2, "medio", [["folha", 4], ["tendao", 1]], "Anda 25% mais rápido por 8 segundos, e lentidão não pega."],
  ["furia", "Tônico da Fúria", 10, 60, 34, 3, "frio", [["raiz", 3], ["flor", 2], ["garra", 1]], "+12% de ataque por 10 segundos."],
  ["sombra", "Tônico da Sombra", 5, 120, 42, 4, "alto", [["folha", 5], ["oleo", 2], ["flor-rara", 1]], "Fica invisível por 5 segundos: quem perseguia perde você de vista. Atacar desfaz."],
];
for (const [t, name, dur, espera, nivel, i, g, entra, oque] of T) {
  const id = `tonico-${t}`;
  PRATOS.push({ id, name, price: PRECO[i] * 2, icon: id, tonico: { id: t, dur, espera }, desc: `${oque} Dá pra beber lutando. Depois, ${espera === 120 ? "2 minutos" : "1 minuto"} de espera pra qualquer tônico.` });
  RECEITAS_C.push({ id, of: "ervas", em: "ervas", nivel, grupo: "Tônicos", sai: [id, 3], entra: entra.map(([k, n]) => [`${k}-${g}`, n]), ouro: PRECO[i] * 9, xp: Math.round(XP[i] * 0.9) });
}

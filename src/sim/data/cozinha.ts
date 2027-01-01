import type { Grau } from "../types";

// COZINHA E TÔNICOS (OFICIOS.md, "Cozinha"). Tudo sai em lote e barato: quem cozinha ganha na quantidade, porque todo mundo gasta todo dia.
// Prato: um de cada vez, fora de luta. Petisco: um segundo lugar, mais leve. Banquete: um prato que serve o grupo. Tônico: na luta, por segundos, com espera.
export interface Comida { hpMax?: number; atk?: number; def?: number; menos?: number; mpRegen?: number; critRate?: number; atkSpd?: number; hpRegen?: number; cura?: number; dur: number }
export interface Petisco { moveSpd?: number; colhe?: number; hpRegen?: number; xp?: number; mpRegen?: number; def?: number; dur: number }
export type TonicoId = "pele" | "furia" | "vento" | "limpeza" | "regen" | "sombra" | "olho" | "carrasco" | "pressa" | "fura" | "gigante" | "veu" | "espelho" | "sanguessuga" | "mente" | "foco";
export const GOLE = new Set<TonicoId>(["furia", "olho", "carrasco", "pressa", "fura", "gigante", "espelho"]); // os que mexem nos atributos (Character.gole)
export interface Tonico { id: TonicoId; dur: number; espera: number; v: number } // v: quanto faz, no tamanho dele
export interface PratoTpl { id: string; name: string; price: number; icon: string; ver?: number; comida?: Comida; petisco?: Petisco; banquete?: boolean; tonico?: Tonico; desc: string }
export interface ReceitaC { id: string; of: "cozinha" | "ervas"; em: "cozinha" | "ervas"; nivel: number; grupo: string; sai: [string, number]; entra: [string, number][]; ouro: number; xp: number; fino?: boolean }

const G: Grau[] = ["cru", "baixo", "medio", "frio", "alto", "topo"], N = [1, 10, 20, 30, 40, 50], SUF = ["p", "b", "m", "f", "g", "t"];
const PEIXE = ["Piaba", "Lambari", "Dourado", "Surubim", "Pirarucu", "Jaú"], PRECO = [2, 3, 6, 10, 16, 24], XP = [28, 52, 100, 180, 300, 440];
const FOTO = ["p", "p", "m", "m", "g", "g"]; // três desenhos por prato: simples, de festa e de rei
const br = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
// a mão de quem faz: o prato pode sair caprichado ou de mestre. Mais forte e dura mais
export const MAO = [{ nome: "", k: 1, min: 20 }, { nome: "Caprichado", k: 1.15, min: 25 }, { nome: "de Mestre", k: 1.3, min: 30 }];
export const chanceMao = (folga: number) => { const mestre = Math.min(18, Math.max(0, folga - 4) * 0.7), cap = Math.min(45, 8 + folga * 1.3); return { simples: Math.round(100 - cap - mestre), caprichado: Math.round(cap), mestre: Math.round(mestre) }; };
export const comMao = (id: string, m: number) => (m ? `${id}+${m}` : id);

type Efeito = Exclude<keyof Comida, "dur">;
const DIZ: Record<Efeito, (n: string) => string> = { hpRegen: (n) => `+${n}% de recuperação de vida`, cura: (n) => `Suas curas e reforços ficam ${n}% mais fortes`, hpMax: (n) => `+${n}% de vida`, atk: (n) => `+${n}% de ataque`, def: (n) => `+${n}% de defesa e resistência mágica`, menos: (n) => `Sofre ${n}% menos dano`, mpRegen: (n) => `+${n}% de recuperação de mana`, critRate: (n) => `+${n}% de taxa crítica`, atkSpd: (n) => `+${n}% de velocidade de ataque` };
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
  RECEITAS_C.push({ id, of: "cozinha", em: "cozinha", nivel: N[i] + mais, grupo: ["Pratos simples", "Pratos simples", "Pratos de festa", "Pratos de festa", "Pratos de rei", "Pratos de rei"][i], sai: [id, 5], entra: [[`peixe-${g}`, 6], ...junto.map(([k, n]): [string, number] => [`${k}-${g}`, n])], ouro: PRECO[i] * 11, xp: Math.round(XP[i] * (1 + mais * 0.06)), fino: true });
});
// ---- pratos de dois efeitos menores: a caça (a carne sai junto do couro), a sopa de quem cura e a caldeirada, com o peixe raro
const CACA = ["Lebre", "Javali", "Cervo", "Urso", "Alce", "Fera Antiga"];
const DUPLOS: [string, (i: number) => string, [Efeito, number[]][], number, (g: string) => [string, number][]][] = [
  ["assado", (i) => `Assado de ${CACA[i]}`, [["hpMax", [3.5, 5, 6.5, 8, 9.5, 11]], ["atk", [2.5, 3.5, 4.5, 5.5, 6.5, 7.5]]], 2, (g) => [[`carne-${g}`, 5], [`lenha-${g}`, 2]]],
  ["guisado", (i) => `Guisado de ${CACA[i]}`, [["def", [4.5, 6, 7.5, 9, 10.5, 12]], ["hpRegen", [30, 45, 60, 75, 90, 105]]], 4, (g) => [[`carne-${g}`, 4], [`raiz-${g}`, 2], [`folha-${g}`, 1]]],
  ["sopa", (i) => `Sopa de Cura de ${["Trevo", "Malva", "Lanterna", "Flor de Sal", "Flor-de-gelo", "Flor-do-vento"][i]}`, [["cura", [3, 4, 5, 6, 7, 8]], ["mpRegen", [10, 15, 20, 25, 30, 35]]], 3, (g) => [[`flor-${g}`, 2], [`raiz-${g}`, 3], [`peixe-${g}`, 2]]],
  ["caldeirada", (i) => `Caldeirada de ${["Riacho", "Rio", "Lago", "Brejo", "Poço", "Rei"][i]}`, [["critRate", [1.2, 1.6, 2, 2.4, 2.8, 3.2]], ["atkSpd", [2.4, 3.2, 4, 4.8, 5.6, 6.4]]], 8, (g) => [[`peixer-${g}`, 1], [`peixe-${g}`, 5], [`flor-${g}`, 1]]],
];
for (const [f, nome, efs, mais, entra] of DUPLOS) G.forEach((g, i) => {
  const id = `${f}-${SUF[i]}`;
  MAO.forEach((m, q) => {
    const c = efs.map(([e, v]): [Efeito, number] => [e, Math.round(v[i] * m.k * 10) / 10]);
    PRATOS.push({ id: comMao(id, q), name: nome(i) + (m.nome ? ` ${m.nome}` : ""), price: PRECO[i] * (1 + q), icon: `${f}-${FOTO[i]}`, ...(q && { ver: q }), comida: { ...Object.fromEntries(c), dur: m.min * 60 }, desc: `${c.map(([e, n]) => DIZ[e](br(n))).join(" e ")} por ${m.min} minutos. ${REGRA}` });
  });
  RECEITAS_C.push({ id, of: "cozinha", em: "cozinha", nivel: N[i] + mais, grupo: f === "assado" || f === "guisado" ? "Caça" : "Dois efeitos", sai: [id, 5], entra: entra(g), ouro: PRECO[i] * 11, xp: Math.round(XP[i] * 1.05), fino: true });
});
// ---- da horta: o que se planta no terreno próprio (data/terreno.ts). Dois efeitos menores, em pares que a caça e o peixe não dão
const HORTA = ["trigo-cru", "milho-baixo", "batata-medio", "cenoura-frio", "repolho-alto", "abobora-topo"];
const HORTA2 = ["cebola-cru", "tomate-baixo", "feijao-medio", "pimenta-frio", "uva-alto", "melancia-topo"];
const DA_HORTA: [string, string[], [Efeito, number[]][], number, (g: string, h: string) => [string, number][], string[]?][] = [
  ["sopao", ["Mingau de Trigo", "Canjica de Milho", "Sopão de Batata", "Creme de Cenoura", "Sopão de Repolho", "Creme de Abóbora"], [["hpMax", [3.5, 5, 6.5, 8, 9.5, 11]], ["def", [4.5, 6, 7.5, 9, 10.5, 12]]], 1, (g, h) => [[h, 5], [`raiz-${g}`, 1]]],
  ["empadao", ["Empadão da Roça", "Empadão de Milho", "Empadão de Batata", "Empadão de Cenoura", "Empadão de Repolho", "Empadão de Abóbora"], [["atk", [2.5, 3.5, 4.5, 5.5, 6.5, 7.5]], ["critRate", [1.2, 1.6, 2, 2.4, 2.8, 3.2]]], 3, (g, h) => [["farinha-cru", 3], [h, 3], [`oleo-${g}`, 1]]],
  ["massa", ["Macarrão Caseiro", "Macarrão com Milho", "Nhoque de Batata", "Macarrão com Cenoura", "Macarrão com Repolho", "Nhoque de Abóbora"], [["atk", [2.5, 3.5, 4.5, 5.5, 6.5, 7.5]], ["mpRegen", [10, 15, 20, 25, 30, 35]]], 5, (g, h) => [["farinha-cru", 4], [h, 2], [`folha-${g}`, 1]]],
  ["cozido", ["Cebola Assada", "Cozido de Tomate", "Feijoada", "Carne Apimentada", "Assado com Uvas", "Assado com Melancia"], [["hpMax", [3.5, 5, 6.5, 8, 9.5, 11]], ["atkSpd", [2, 2.8, 3.6, 4.4, 5.2, 6]]], 4, (g, h) => [[h, 4], [`carne-${g}`, 2]], HORTA2],
  ["salada", ["Salada de Cebola", "Salada de Tomate", "Salada de Feijão", "Salada Apimentada", "Salada de Uva", "Salada de Melancia"], [["def", [4.5, 6, 7.5, 9, 10.5, 12]], ["critRate", [1.2, 1.6, 2, 2.4, 2.8, 3.2]]], 6, (g, h) => [[h, 3], [`folha-${g}`, 3], [`oleo-${g}`, 1]], HORTA2],
];
for (const [f, nomes, efs, mais, entra, de] of DA_HORTA) G.forEach((g, i) => {
  const id = `${f}-${SUF[i]}`;
  MAO.forEach((m, q) => {
    const c = efs.map(([e, v]): [Efeito, number] => [e, Math.round(v[i] * m.k * 10) / 10]);
    PRATOS.push({ id: comMao(id, q), name: nomes[i] + (m.nome ? ` ${m.nome}` : ""), price: PRECO[i] * (1 + q), icon: f, ...(q && { ver: q }), comida: { ...Object.fromEntries(c), dur: m.min * 60 }, desc: `${c.map(([e, n]) => DIZ[e](br(n))).join(" e ")} por ${m.min} minutos. ${REGRA}` });
  });
  RECEITAS_C.push({ id, of: "cozinha", em: "cozinha", nivel: N[i] + mais, grupo: "Da horta", sai: [id, 5], entra: entra(g, (de ?? HORTA)[i]), ouro: PRECO[i] * 11, xp: Math.round(XP[i] * 1.1), fino: true });
});
// ---- petiscos: três tamanhos, 10 minutos
const PET = [0, 2, 4], ERVA = { flor: ["Trevo", "Malva", "Lanterna", "Flor de Sal", "Flor-de-gelo", "Flor-do-vento"], raiz: ["Raiz Miúda", "Raiz Doce", "Raiz Amarga", "Raiz de Pedra", "Raiz Fria", "Raiz de Sol"] };
const PETISCOS: [string, (i: number) => string, Exclude<keyof Petisco, "dur">, number[], number, (g: string) => [string, number][], (n: string) => string][] = [
  ["bolinho", (i) => `Bolinho de ${PEIXE[i]}`, "moveSpd", [4, 6, 8], 1, (g) => [[`peixe-${g}`, 4], [`oleo-${g}`, 1]], (n) => `Anda ${n}% mais rápido`],
  ["iscas", (i) => `Iscas de ${PEIXE[i]}`, "colhe", [8, 12, 16], 3, (g) => [[`peixe-${g}`, 4], [`folha-${g}`, 2]], (n) => `Coleta ${n}% mais rápido`],
  ["cha", (i) => `Chá de ${ERVA.flor[i]}`, "hpRegen", [40, 70, 100], 2, (g) => [[`folha-${g}`, 4], [`flor-${g}`, 1]], (n) => `+${n}% de recuperação de vida`],
  ["carneseca", (i) => `Carne Seca de ${CACA[i]}`, "def", [3, 4.5, 6], 2, (g) => [[`carne-${g}`, 4], [`concha-${g}`, 1]], (n) => `+${n}% de defesa e resistência mágica`],
  ["geleia", (i) => `Geleia de ${ERVA.flor[i]}`, "mpRegen", [15, 25, 35], 4, (g) => [[`flor-${g}`, 2], [`seiva-${g}`, 1]], (n) => `+${n}% de recuperação de mana`],
  ["biscoito", (i) => `Biscoito de ${ERVA.raiz[i]}`, "xp", [3, 4, 5], 5, (g) => [[`raiz-${g}`, 4], [`folha-${g}`, 2]], (n) => `+${n}% de experiência ao derrubar inimigos`],
];
for (const [f, nome, ef, v, mais, entra, diz] of PETISCOS) PET.forEach((i, k) => {
  const id = `${f}-${SUF[i]}`;
  PRATOS.push({ id, name: nome(i), price: Math.max(1, Math.round(PRECO[i] * 0.7)), icon: f, petisco: { [ef]: v[k], dur: 600 }, desc: `${diz(br(v[k]))} por 10 minutos. Petisco: soma com o prato, e um toma o lugar do outro.` });
  RECEITAS_C.push({ id, of: "cozinha", em: "cozinha", nivel: N[i] + mais, grupo: "Petiscos", sai: [id, 5], entra: entra(G[i]), ouro: PRECO[i] * 8, xp: Math.round(XP[i] * 0.8) });
});
// pão: o petisco da horta, que recupera vida e mana
([[0, "Pão Caseiro", 40, 10, [["farinha-cru", 4], ["lenha-cru", 1]]], [2, "Pão de Batata", 70, 18, [["farinha-cru", 4], ["batata-medio", 2]]], [4, "Pão Recheado de Repolho", 100, 26, [["farinha-cru", 5], ["repolho-alto", 2]]]] as [number, string, number, number, [string, number][]][]).forEach(([i, name, hp, mp, entra]) => {
  const id = `pao-${SUF[i]}`;
  PRATOS.push({ id, name, price: Math.max(1, Math.round(PRECO[i] * 0.7)), icon: "pao", petisco: { hpRegen: hp, mpRegen: mp, dur: 600 }, desc: `+${hp}% de recuperação de vida e +${mp}% de mana por 10 minutos. Petisco: soma com o prato, e um toma o lugar do outro.` });
  RECEITAS_C.push({ id, of: "cozinha", em: "cozinha", nivel: N[i] + 1, grupo: "Da horta", sai: [id, 5], entra, ouro: PRECO[i] * 8, xp: Math.round(XP[i] * 0.8) });
});
// fruta: suco e doce, petiscos de dois efeitos pequenos
([["suco", 1, "Suco de Maçã", { moveSpd: 3, mpRegen: 10 }, [["pomo-baixo", 3]], 8], ["suco", 3, "Suco de Laranja", { moveSpd: 4, mpRegen: 16 }, [["laranja-frio", 3]], 8], ["suco", 4, "Suco de Uva", { moveSpd: 5, mpRegen: 21 }, [["uva-alto", 4]], 7], ["suco", 5, "Suco de Melancia", { moveSpd: 6, mpRegen: 26 }, [["melancia-topo", 4]], 7],
  ["doce", 1, "Torta de Maçã", { xp: 2.5, hpRegen: 35 }, [["farinha-cru", 3], ["pomo-baixo", 3]], 10], ["doce", 3, "Bolo de Laranja", { xp: 3.5, hpRegen: 60 }, [["farinha-cru", 3], ["laranja-frio", 3]], 10]] as [string, number, string, Omit<Petisco, "dur">, [string, number][], number][]).forEach(([f, i, name, p, entra, mais]) => {
  const id = `${f}-${SUF[i]}`, diz = f === "suco" ? `Anda ${br(p.moveSpd!)}% mais rápido e +${p.mpRegen}% de recuperação de mana` : `+${br(p.xp!)}% de experiência ao derrubar inimigos e +${p.hpRegen}% de recuperação de vida`;
  PRATOS.push({ id, name, price: Math.max(1, Math.round(PRECO[i] * 0.7)), icon: f, petisco: { ...p, dur: 600 }, desc: `${diz} por 10 minutos. Petisco: soma com o prato, e um toma o lugar do outro.` });
  RECEITAS_C.push({ id, of: "cozinha", em: "cozinha", nivel: N[i] + mais, grupo: "Da horta", sai: [id, 5], entra, ouro: PRECO[i] * 8, xp: Math.round(XP[i] * 0.8) });
});
// ---- banquete: um só, serve o grupo inteiro que está perto
([[2, "Banquete da Vila", { hpMax: 7, atk: 5, def: 8 }], [4, "Banquete do Castelo", { hpMax: 10, atk: 7, def: 12 }], [5, "Banquete de Aurem", { hpMax: 12, atk: 8.5, def: 14 }]] as [number, string, Omit<Comida, "dur">][]).forEach(([i, name, c]) => {
  const id = `banquete-${SUF[i]}`, g = G[i];
  PRATOS.push({ id, name, price: PRECO[i] * 8, icon: "banquete", banquete: true, comida: { ...c, dur: 1800 }, desc: `Serve todo o grupo que estiver perto: ${DIZ.hpMax(br(c.hpMax!))}, ${DIZ.atk(br(c.atk!))} e ${DIZ.def(br(c.def!))} por 30 minutos. ${REGRA}` });
  RECEITAS_C.push({ id, of: "cozinha", em: "cozinha", nivel: N[i] + 9, grupo: "Banquetes", sai: [id, 1], entra: [[`peixe-${g}`, 12], [`raiz-${g}`, 5], [`folha-${g}`, 5], [`flor-${g}`, 3], [`perola-${g}`, 1]], ouro: PRECO[i] * 14, xp: XP[i] * 3 });
});
// ---- tônicos: bebem-se na luta. Um de cada vez, e a espera vale pra todos
// um pra cada situação (pedido do dono, 31/12/2026: "pra atender a qualquer circunstância"). Ter muitos dá escolha, não força somada. Três tamanhos: o menor faz 70%, o maior 130%.
// [qual, nome, segundos, espera, nível do médio, faixa do médio, o que leva, quanto faz, o que diz]
const T: [TonicoId, string, number, number, number, number, [string, number][], number, (v: string) => string][] = [
  ["limpeza", "de Limpeza", 0, 60, 12, 1, [["folha", 4], ["flor", 1]], 0, () => "Tira na hora veneno, fogo, sangramento, lentidão e tudo que os inimigos deixaram em você."],
  ["regen", "de Regeneração", 10, 60, 16, 1, [["folha", 4], ["seiva", 2]], 25, (v) => `Recupera ${v}% da vida em 10 segundos.`],
  ["mente", "da Mente", 10, 60, 20, 2, [["flor", 3], ["raiz", 2]], 30, (v) => `Recupera ${v}% da mana em 10 segundos. No Guerreiro, enche o Ímpeto.`],
  ["pele", "Pele de Pedra", 8, 60, 24, 2, [["raiz", 4], ["concha", 2]], 20, (v) => `Sofre ${v}% menos dano por 8 segundos.`],
  ["espelho", "do Espelho", 10, 60, 25, 2, [["flor", 3], ["perola", 1]], 40, (v) => `+${v}% de resistência mágica por 10 segundos.`],
  ["olho", "do Olho Vivo", 10, 60, 26, 2, [["flor", 3], ["concha", 1]], 8, (v) => `+${v}% de taxa crítica por 10 segundos.`],
  ["vento", "do Vento", 8, 60, 28, 2, [["folha", 4], ["tendao", 1]], 25, (v) => `Anda ${v}% mais rápido por 8 segundos, e lentidão não pega.`],
  ["gigante", "do Gigante", 20, 60, 29, 2, [["raiz", 4], ["couro", 2]], 15, (v) => `+${v}% de vida máxima por 20 segundos, já cheia.`],
  ["pressa", "da Pressa", 10, 60, 30, 3, [["folha", 3], ["tendao", 2]], 15, (v) => `+${v}% de velocidade de ataque por 10 segundos.`],
  ["veu", "do Véu", 12, 60, 32, 3, [["flor", 4], ["seiva", 2]], 15, (v) => `Um escudo de luz segura o próximo dano, até ${v}% da sua vida, por 12 segundos.`],
  ["furia", "da Fúria", 10, 60, 34, 3, [["raiz", 3], ["flor", 2], ["garra", 1]], 12, (v) => `+${v}% de ataque por 10 segundos.`],
  ["carrasco", "do Carrasco", 10, 60, 35, 3, [["raiz", 3], ["garra", 2]], 25, (v) => `+${v}% de dano crítico por 10 segundos.`],
  ["fura", "do Fura-Ferro", 10, 60, 36, 3, [["raiz", 3], ["oleo", 2]], 20, (v) => `Seus golpes ignoram mais ${v}% da defesa do inimigo por 10 segundos.`],
  ["sanguessuga", "da Sanguessuga", 10, 60, 38, 3, [["flor", 3], ["garra", 1], ["seiva", 1]], 6, (v) => `${v}% do dano que você causa volta em vida por 10 segundos.`],
  ["foco", "do Foco", 10, 60, 40, 4, [["flor", 4], ["cristal", 1]], 30, (v) => `Suas recargas andam ${v}% mais rápido por 10 segundos.`],
  ["sombra", "da Sombra", 5, 120, 42, 4, [["folha", 5], ["oleo", 2], ["flor-rara", 1]], 0, () => "Fica invisível por 5 segundos: quem perseguia perde você de vista. Atacar desfaz."],
];
const TAM: [string, string, number, number][] = [["-p", "Menor ", 0.7, -1], ["", "", 1, 0], ["-g", "Maior ", 1.3, 1]];
export const TONICOS = T.map(([id, n]) => ({ id, nome: `Tônico ${n}` }));
for (const [t, n, dur, espera, nv, i, entra, v, oque] of T) TAM.forEach(([suf, tam, k, d]) => {
  if (!v && suf) return; // este não tem tamanho: faz ou não faz
  const id = `tonico-${t}${suf}`, q = Math.min(5, Math.max(1, i + d)), g = G[q], vale = Math.round(v * k * 10) / 10, nivel = suf === "-p" ? Math.max(10, nv - 14) : suf ? Math.min(50, Math.max(40, nv + 12)) : nv;
  PRATOS.push({ id, name: `Tônico ${tam}${n}`, price: PRECO[q] * 2, icon: `tonico-${t}`, ...(suf === "-g" && { ver: 2 }), tonico: { id: t, dur, espera, v: vale }, desc: `${oque(br(vale))} Dá pra beber lutando. Depois, ${espera === 120 ? "2 minutos" : "1 minuto"} de espera pra qualquer tônico.` });
  RECEITAS_C.push({ id, of: "ervas", em: "ervas", nivel, grupo: suf === "-p" ? "Tônicos menores" : suf ? "Tônicos maiores" : "Tônicos", sai: [id, 3], entra: entra.slice(0, suf === "-p" ? 2 : 9).map(([k2, m]) => [`${k2}-${g}`, m]), ouro: PRECO[q] * 9, xp: Math.round(XP[q] * 0.9) });
});

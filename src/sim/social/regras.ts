import type { ClassId } from "../types";
import type { Brasao, Cargo, Papel, Saque } from "./tipos";

// OS NÚMEROS DO SOCIAL. A tabela explicada está em SOCIAL.md.
export const GRUPO_MAX = 6, CONVITE_S = 30, SORTEIO_S = 20, ANUNCIO_S = 1800, LONGE_TROCA = 6, LONGE_XP = 45, LONGE_LOCAL = 26;
export const TROCA_VAGAS = 12, TROCA_PAUSA = 2, BANCA_VAGAS = 12, BANCA_TAXA = 0, BANCA_IMPOSTO = 0.03; // abrir é de graça: a barraca rende mais que o leilão, sempre: ela prende a pessoa ali, o leilão vende sozinho
export const GUILDA_NV = 10, GUILDA_OURO = 2500, GUILDA_NV_MAX = 10, DOA_MAX = 50, AMIGOS_MAX = 100, IGNORA_MAX = 100;

export const PAPEL: Record<Papel, string> = { tanque: "Tanque", suporte: "Suporte", atacante: "Atacante" };
export const PAPEL_DE: Record<ClassId, Papel> = { guerreiro: "tanque", paladino: "tanque", clerigo: "suporte", bardo: "suporte", mago: "atacante", cacador: "atacante", barbaro: "atacante", ladino: "atacante" };
export const SAQUE: Record<Saque, [string, string]> = {
  dado: ["Rodízio e dado", "O comum se divide, cada um com a sua sacolinha. O raro pra cima, quem pode usar joga o dado."],
  rodizio: ["Rodízio", "Tudo se divide, cada um com a sua sacolinha."],
  livre: ["Livre", "Quem chegar primeiro pega."],
};
// quanto do XP do monstro vai pra CADA um. Junto rende mais no total e muito mais por hora
export const PARTE = [1, 0.65, 0.52, 0.45, 0.4, 0.37];
export const BONUS_GRUPO = 0.1; // e mais 10% pra cada um, seja de dois ou de seis
export const SORTE_GRUPO = 0.05; // e a chance de cair item sobe 5% (do que ela já era) quando há alguém do grupo por perto
export const parteXp = (n: number) => { const k = Math.max(1, Math.min(GRUPO_MAX, n)); return PARTE[k - 1] * (k > 1 ? 1 + BONUS_GRUPO : 1); };
// quem está muito abaixo do monstro ou do grupo não sobe carregado
export const participa = (nv: number, nvBicho: number) => nvBicho - nv <= 12;

export const CARGO: Record<Cargo, string> = { mestre: "Mestre", oficial: "Oficial", veterano: "Veterano", membro: "Membro", recruta: "Recruta" };
export const CARGOS: Cargo[] = ["mestre", "oficial", "veterano", "membro", "recruta"];
const PODE: Record<"convida" | "expulsa" | "recado" | "brasao" | "cargo", number> = { convida: 2, expulsa: 1, recado: 1, brasao: 0, cargo: 1 };
export const pode = (c: Cargo, o: keyof typeof PODE) => CARGOS.indexOf(c) <= PODE[o];
export const acima = (a: Cargo, b: Cargo) => CARGOS.indexOf(a) < CARGOS.indexOf(b);
// XP doado que falta pra cada nível da guilda; vagas e bônus de caçar com gente da casa
export const xpGuilda = (nv: number) => Math.round(1.5e6 * nv ** 1.9);
export const nivelGuilda = (xp: number): [number, number, number] => { let nv = 1; while (nv < GUILDA_NV_MAX && xp >= xpGuilda(nv)) xp -= xpGuilda(nv++); return [nv, xp, nv < GUILDA_NV_MAX ? xpGuilda(nv) : 0]; };
export const vagasGuilda = (nv: number) => 20 + (nv - 1) * 5;
export const bonusGuilda = (nv: number) => 0.02 + (nv - 1) * 0.01; // com pelo menos um da casa no grupo

// ---- brasão: forma do escudo, divisão do campo, duas cores, o símbolo e a cor dele. O desenho está em ui/Brasao.tsx
export const FORMAS = ["Suíço", "Redondo", "Losango", "Flâmula", "Torre"], CAMPOS = ["Liso", "Partido", "Cortado", "Faixa", "Banda", "Asna", "Quartéis", "Bordadura"];
export const CORES = ["#8f2430", "#c9762c", "#d9b04a", "#3f7a44", "#2a7a80", "#2f5296", "#5e3c86", "#2b2a30", "#8b8f99", "#efe6d2"], COR_NOME = ["Goles", "Cobre", "Ouro", "Sinopla", "Mar", "Blau", "Púrpura", "Sable", "Prata", "Marfim"];
export const SIMBOLOS = ["Espada", "Machado", "Torre", "Coroa", "Sol", "Lua", "Estrela", "Chama", "Trigo", "Corvo", "Lobo", "Galhada", "Chave", "Âncora", "Montanha", "Cálice"];
const cabe = (n: number, l: unknown[]) => Number.isInteger(n) && n >= 0 && n < l.length;
export const brasaoVale = (b: Brasao) => cabe(b.forma, FORMAS) && cabe(b.campo, CAMPOS) && cabe(b.c1, CORES) && cabe(b.c2, CORES) && cabe(b.cs, CORES) && cabe(b.simbolo, SIMBOLOS);

export const limpa = (s: string, n: number) => String(s ?? "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/\s+/g, " ").trim().slice(0, n);
export const mesmo = (a: string, b: string) => a.localeCompare(b, "pt", { sensitivity: "base" }) === 0;

// ------------------------------------------------------------------ leilão
// sem prazo: o anúncio fica até vender ou o dono tirar. Quem segura o tamanho do livro é o limite por pessoa
export const LEILAO = { taxa: 0.02, taxaMin: 10, imposto: 0.12, porPessoa: 30, total: 3000, preco: 2e9 };
export const taxaLeilao = (preco: number, qtd: number) => Math.max(LEILAO.taxaMin, Math.ceil(preco * qtd * LEILAO.taxa)); // pra anunciar; não volta
export const liquido = (total: number) => Math.max(1, Math.round(total * (1 - LEILAO.imposto)));
// quanto a pessoa receberia pela mesma venda na barraca dela
export const naBarraca = (total: number) => Math.max(1, Math.round(total * (1 - BANCA_IMPOSTO)));
// personagem do dono do servidor. Ninguém cria um nome assim: a criação deixa só a primeira letra maiúscula, e o servidor recusa o que começa com "gm"
export const ehGM = (nome: string) => /^GM[A-ZÀ-ÖØ-Þ]/.test(nome);

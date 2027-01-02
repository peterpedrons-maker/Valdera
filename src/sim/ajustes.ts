import { AJ } from "./data/aj";
import { POCAO_GRUPO_S, POCAO_S } from "./data/grupo";
import { ITEM_TPL } from "./data/items";
import { MONSTERS } from "./data/monsters";
import { SKILL, type Skill } from "./data/skills";
import { CLASSES } from "./data/classes";
import { MAX_LEVEL } from "./progression";

// MODO ADMIN (dono, 02/01/2027: "um modo admin onde eu consiga mover todos os valores que eu achar necessário"). Cada número mudado é uma chave com um valor, por cima das tabelas:
//   m/lobo/atk   quantas vezes o ataque do lobo (a conta do nível continua valendo)      t/lobo/speed   o valor escrito na ficha dele
//   h/bola/power a habilidade                                                            i/montante-ferro/atk   o item
//   x/30         a XP pra sair do 30                                                     c/mago/vida e g/ouro   a classe e o jogo inteiro
// Quem guarda, confere e espalha é o servidor; só a conta do dono pede. Tirar a chave devolve o número original. O jogo de um só não tem nada disto.
export interface Campo { k: string; nome: string; un?: "%" | "s" | "×"; max?: number; int?: boolean }
export const DO_BICHO: Campo[] = [{ k: "hp", nome: "Vida" }, { k: "atk", nome: "Ataque" }, { k: "def", nome: "Armadura" }, { k: "res", nome: "Resistência mágica" }, { k: "acc", nome: "Precisão" }, { k: "eva", nome: "Esquiva" }, { k: "xp", nome: "XP" }];
export const DA_FICHA: Campo[] = [{ k: "speed", nome: "Velocidade", max: 12 }, { k: "aggro", nome: "De quantos quadrados percebe", max: 30 }, { k: "gold", nome: "Chance de ouro", un: "%", max: 1 }, { k: "equip", nome: "Chance de equipamento", un: "%", max: 1 }, { k: "refine", nome: "Chance de pedra", un: "%", max: 1 }, { k: "potHp", nome: "Chance de poção", un: "%", max: 1 }];
export const DA_HABILIDADE: Campo[] = [{ k: "power", nome: "Dano", un: "%", max: 50 }, { k: "hits", nome: "Golpes", max: 20, int: true }, { k: "dot", nome: "Dano aos poucos", un: "%", max: 50 }, { k: "val0", nome: "Efeito no nível 1 dela" }, { k: "val1", nome: "Efeito no nível 19 dela" }, { k: "cd", nome: "Recarga", un: "s", max: 7200 }, { k: "dur", nome: "Duração", un: "s", max: 7200 }, { k: "conj", nome: "Tempo de conjurar", un: "s", max: 20 }, { k: "mp", nome: "Mana", max: 1000, int: true }, { k: "imp", nome: "Ímpeto", max: 100, int: true }, { k: "range", nome: "Alcance", max: 12, int: true }, { k: "r", nome: "Raio da área", max: 8, int: true }, { k: "stun", nome: "Atordoa", un: "s", max: 20 }, { k: "slow", nome: "Deixa lento", un: "s", max: 30 }, { k: "root", nome: "Prende", un: "s", max: 20 }];
export const DO_ITEM: Campo[] = [{ k: "price", nome: "Preço base" }, { k: "level", nome: "Nível", max: 100, int: true }, { k: "time", nome: "Segundos entre golpes", un: "s", max: 6 }, { k: "healHp", nome: "Vida que recupera" }, { k: "healMp", nome: "Mana que recupera" }, { k: "for", nome: "Pede Força", int: true, max: 999 }, { k: "vit", nome: "Pede Vitalidade", int: true, max: 999 }, { k: "des", nome: "Pede Destreza", int: true, max: 999 }, { k: "int", nome: "Pede Inteligência", int: true, max: 999 }];
export const DA_CLASSE: Campo[] = [{ k: "vida", nome: "Vida", un: "×" }, { k: "dano", nome: "Ataque", un: "×" }, { k: "def", nome: "Armadura", un: "×" }, { k: "res", nome: "Resistência mágica", un: "×" }];
export const GERAL: (Campo & { sem: number; diz: string })[] = [
  { k: "xp-inimigo", nome: "XP dos inimigos", un: "×", sem: 1, diz: "Quanto rende derrubar inimigo" }, { k: "xp-missao", nome: "XP das missões", un: "×", sem: 1, diz: "" }, { k: "xp-nivel", nome: "XP pedida pra subir de nível", un: "×", sem: 1, diz: "Vale pros níveis que você não mudou um a um" },
  { k: "ouro", nome: "Ouro que cai", un: "×", sem: 1, diz: "" }, { k: "ouro-missao", nome: "Ouro das missões", un: "×", sem: 1, diz: "" }, { k: "itens", nome: "Equipamento que cai", un: "×", sem: 1, diz: "" }, { k: "raros", nome: "Heroico e lendário", un: "×", sem: 1, diz: "Quantas vezes mais chance" },
  { k: "venda", nome: "Ouro ao vender", un: "×", sem: 1, diz: "Peças, no comerciante" }, { k: "compra", nome: "Preço das lojas", un: "×", sem: 1, diz: "" }, { k: "refino", nome: "Chance de aprimorar", un: "×", sem: 1, diz: "" },
  { k: "comum-vida", nome: "Inimigo comum: vida", un: "×", sem: 1, diz: "" }, { k: "comum-atk", nome: "Inimigo comum: ataque", un: "×", sem: 1, diz: "" }, { k: "chefe-vida", nome: "Chefe: vida", un: "×", sem: 1, diz: "" }, { k: "chefe-atk", nome: "Chefe: ataque", un: "×", sem: 1, diz: "" },
  { k: "grupo-vida", nome: "Masmorra de grupo: vida", un: "×", sem: 1, diz: "Os do portal, por cima do que já têm" }, { k: "grupo-atk", nome: "Masmorra de grupo: ataque", un: "×", sem: 1, diz: "" }, { k: "pocao", nome: "Espera entre poções de vida", un: "s", sem: POCAO_S, max: 120, diz: "" }, { k: "pocao-grupo", nome: "A mesma espera, em masmorra de grupo", un: "s", sem: POCAO_GRUPO_S, max: 120, diz: "" },
];
const DE: Record<string, Campo[]> = { m: DO_BICHO, t: DA_FICHA, h: DA_HABILIDADE, c: DA_CLASSE };
const tem = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
// de onde se lê e onde se escreve o valor de verdade (fichas, habilidades e itens são trocados no lugar; o resto pergunta ao AJ na hora da conta)
type Lugar = { le(): number | undefined; poe(v: number | undefined): void };
function lugar(k: string): Lugar | null {
  const [a, id, c] = k.split("/"), campo = (o: Record<string, unknown>, q: string): Lugar => ({ le: () => o[q] as number | undefined, poe: (v) => void (v === undefined ? delete o[q] : (o[q] = v)) });
  if (a === "t") { const t = MONSTERS[id]; return ["gold", "equip", "refine", "potHp"].includes(c) ? { le: () => t.drops[c as "gold"], poe: (v) => void (t.drops = { ...t.drops, [c]: v ?? 0 }) } : campo(t as never, c); }
  if (a === "h") { const s = SKILL[id]; return c === "val0" || c === "val1" ? { le: () => s.val?.[c === "val0" ? 0 : 1], poe: (v) => { if (s.val && v !== undefined) s.val = c === "val0" ? [v, s.val[1]] : [s.val[0], v]; } } : campo(s as never, c); }
  if (a === "i") {
    const t = ITEM_TPL[id]; if (c === "price" || c === "level") return campo(t as never, c);
    if (c === "time") return t.arm ? { le: () => t.arm!.time, poe: (v) => void (t.arm = { ...t.arm!, time: v! }) } : null;
    if (c === "healHp" || c === "healMp") { const q = c === "healHp" ? "hp" : "mp"; return { le: () => t.heal?.[q], poe: (v) => void (t.heal = { ...t.heal, [q]: v }) }; }
    if (["for", "vit", "des", "int"].includes(c)) return { le: () => t.req?.[c as "for"], poe: (v) => void (t.req = { ...t.req, [c]: v }) };
    return { le: () => (t.base as Record<string, number> | undefined)?.[c], poe: (v) => void (t.base = { ...t.base, [c]: v }) };
  }
  return null;
}
// a chave existe, e até onde o número pode ir. O que não existia na tabela não nasce aqui: habilidade sem dano não passa a ter
export function vale(k: unknown): { min: number; max: number; int?: boolean } | null {
  if (typeof k !== "string" || k.length > 80) return null;
  const p = k.split("/"), [a, id, c] = p;
  if (a === "g" && p.length === 2) { const q = GERAL.find((g) => g.k === id); return q ? { min: 0, max: q.max ?? 100 } : null; }
  if (a === "x" && p.length === 2) { const n = Number(id); return Number.isInteger(n) && String(n) === id && n >= 1 && n < MAX_LEVEL ? { min: 1, max: 1e12, int: true } : null; }
  if (p.length !== 3) return null;
  const campo = a === "i" ? DO_ITEM.find((q) => q.k === c) : DE[a]?.find((q) => q.k === c);
  if (a === "m") return tem(MONSTERS, id) && campo ? { min: 0.001, max: 10000 } : null;
  if (a === "c") return tem(CLASSES, id) && campo ? { min: 0.05, max: 20 } : null;
  const dono = a === "t" ? MONSTERS : a === "h" ? SKILL : a === "i" ? ITEM_TPL : null; if (!dono || !tem(dono, id)) return null;
  if (a === "i" && !campo && !(ITEM_TPL[id].base && tem(ITEM_TPL[id].base!, c))) return null; if (a !== "i" && !campo) return null;
  if (original(k) === undefined) return null;
  return { min: c === "time" ? 0.3 : c === "range" && a === "h" ? 1 : 0, max: campo?.max ?? 1e7, int: campo?.int };
}
const ORIG: Record<string, number | undefined> = {};
export const original = (k: string): number | undefined => (tem(ORIG, k) ? ORIG[k] : lugar(k)?.le());
// muda um número, ou devolve o original (null). Devolve por que não deu
export function ajusta(k: string, v: number | null): string | null {
  const q = vale(k); if (!q) return "Esse número não existe.";
  if (v !== null && (typeof v !== "number" || !Number.isFinite(v) || v < q.min || v > q.max)) return `Use um número de ${q.min.toLocaleString("pt-BR")} a ${q.max.toLocaleString("pt-BR")}.`;
  if (v !== null && q.int) v = Math.round(v);
  const l = lugar(k); if (l) { if (!tem(ORIG, k)) ORIG[k] = l.le(); if (v === null || v === ORIG[k]) { l.poe(ORIG[k]); delete ORIG[k], delete AJ[k]; return null; } l.poe(v); }
  if (v === null) delete AJ[k]; else AJ[k] = v;
  return null;
}
// troca tudo de uma vez: ao abrir o servidor e ao chegar a lista dele no jogo. Chave que não existe mais (item que mudou de nome) fica de fora, calada
export function ajustaTudo(l: Record<string, number>) { for (const k of Object.keys(AJ)) if (!tem(l, k)) ajusta(k, null); for (const [k, v] of Object.entries(l)) if (AJ[k] !== v) ajusta(k, v); }
export const mudados = (): Record<string, number> => ({ ...AJ });
export type { Skill };

import type { Character } from "./character";
import { ITEM_TPL } from "./data/items";
import { addItem, removeEntry } from "./inventory";
import type { InvEntry } from "./types";

// Armazém de Tresvias: é da conta, não do personagem. Continua lá quando se começa outro.
export const VAULT_W = 9;
export const VAULT_H = 5;
const KEY = "valdera-classico:armazem:v1";
export interface Vault {
  inv: InvEntry[];
  gold: number;
  seq: number;
}
export function loadVault(): Vault {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Vault | null;
    if (v?.inv) return { gold: v.gold || 0, seq: v.seq || 1, inv: v.inv.filter((e) => ITEM_TPL[e.item.tpl]) };
  } catch {
    /* sem armazenamento: armazém vazio */
  }
  return { inv: [], gold: 0, seq: 1 };
}
export function saveVault(v: Vault) {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* segue sem salvar */
  }
}
// devolve por que não deu, ou null
export function deposit(v: Vault, ch: Character, uid: string): string | null {
  const e = ch.d.inv.find((q) => q.item.uid === uid);
  if (!e) return "Só dá pra guardar o que está na mochila.";
  const left = addItem(v.inv, { ...e.item, uid: "a" + v.seq++ }, VAULT_W, VAULT_H);
  if (left === e.item.qty) return "O armazém está cheio.";
  if (left > 0) e.item.qty = left;
  else removeEntry(ch.d.inv, uid);
  return left > 0 ? "O armazém está cheio." : null;
}
export function withdraw(v: Vault, ch: Character, uid: string): string | null {
  const e = v.inv.find((q) => q.item.uid === uid);
  if (!e) return null;
  const left = addItem(ch.d.inv, { ...e.item, uid: ch.uid() });
  if (left === e.item.qty) return "Mochila cheia.";
  if (left > 0) e.item.qty = left;
  else removeEntry(v.inv, uid);
  return left > 0 ? "Mochila cheia." : null;
}
// n > 0 guarda, n < 0 tira
export function moveGold(v: Vault, ch: Character, n: number) {
  const k = n > 0 ? Math.min(n, ch.d.gold) : -Math.min(-n, v.gold);
  ch.d.gold -= k;
  v.gold += k;
}

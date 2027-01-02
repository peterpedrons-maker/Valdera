import { tpl } from "./data/items";
import type { InvEntry, ItemInstance } from "./types";

// Mochila clássica: cada item ocupa um espaço. O armazém usa as mesmas contas com outro tamanho.
// São cinco abas de 6 × 7 (dono, 02/01/2027: "pra não ficar voltando pra cidade só pra vender"). Pras contas é uma mochila comprida só; quem separa em abas é a janela: aba = y ÷ 7.
export const INV_W = 6;
export const INV_ABAS = 5, INV_ALT = 7;
export const INV_H = INV_ABAS * INV_ALT;

export const itemSize = (it: ItemInstance): [number, number] => tpl(it.tpl).size;

function occupied(inv: InvEntry[], ignoreUid: string | undefined, W: number, H: number) {
  const g: (string | null)[][] = Array.from({ length: H }, () => Array(W).fill(null));
  for (const e of inv) {
    if (e.item.uid === ignoreUid) continue;
    const [w, h] = itemSize(e.item);
    for (let y = e.y; y < e.y + h; y++) for (let x = e.x; x < e.x + w; x++) if (y < H && x < W) g[y][x] = e.item.uid;
  }
  return g;
}

export function canPlace(inv: InvEntry[], it: ItemInstance, x: number, y: number, ignoreUid?: string, W = INV_W, H = INV_H) {
  const [w, h] = itemSize(it);
  if (x < 0 || y < 0 || x + w > W || y + h > H) return false;
  const g = occupied(inv, ignoreUid, W, H);
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (g[yy][xx]) return false;
  return true;
}

export function findSpot(inv: InvEntry[], it: ItemInstance, W = INV_W, H = INV_H): [number, number] | null {
  const g = occupied(inv, undefined, W, H), [w, h] = itemSize(it);
  for (let y = 0; y + h <= H; y++) for (let x = 0; x + w <= W; x++) { let livre = true; for (let j = y; j < y + h && livre; j++) for (let i = x; i < x + w; i++) if (g[j][i]) { livre = false; break; } if (livre) return [x, y]; }
  return null;
}

// adiciona (empilhando quando dá); devolve a quantidade que NÃO coube
export function addItem(inv: InvEntry[], it: ItemInstance, W = INV_W, H = INV_H): number {
  const t = tpl(it.tpl);
  let left = it.qty;
  if (t.stack) {
    for (const e of inv) {
      if (e.item.tpl !== it.tpl || left <= 0) continue;
      const room = t.stack - e.item.qty;
      const n = Math.min(room, left);
      e.item.qty += n;
      left -= n;
    }
  }
  while (left > 0) {
    const n = t.stack ? Math.min(t.stack, left) : 1;
    const piece: ItemInstance = { ...it, qty: n, uid: left === it.qty ? it.uid : it.uid + "-" + left };
    const spot = findSpot(inv, piece, W, H);
    if (!spot) break;
    inv.push({ item: piece, x: spot[0], y: spot[1] });
    left -= n;
  }
  return left;
}

export function countItem(inv: InvEntry[], tplId: string) {
  return inv.reduce((s, e) => s + (e.item.tpl === tplId ? e.item.qty : 0), 0);
}

// consome `n` unidades de um modelo (pilhas menores primeiro); devolve se conseguiu
export function consume(inv: InvEntry[], tplId: string, n = 1): boolean {
  if (countItem(inv, tplId) < n) return false;
  const stacks = inv.filter((e) => e.item.tpl === tplId).sort((a, b) => a.item.qty - b.item.qty);
  for (const e of stacks) {
    const k = Math.min(n, e.item.qty);
    e.item.qty -= k;
    n -= k;
    if (n <= 0) break;
  }
  for (let i = inv.length - 1; i >= 0; i--) if (inv[i].item.qty <= 0) inv.splice(i, 1);
  return true;
}

export function removeEntry(inv: InvEntry[], uid: string): InvEntry | null {
  const i = inv.findIndex((e) => e.item.uid === uid);
  return i < 0 ? null : inv.splice(i, 1)[0];
}

// junta as pilhas e põe tudo em ordem: arma, armadura, acessório, poção, material
const RANK: Record<string, number> = { weapon: 0, shield: 1, armor: 2, acc: 3, potion: 4, material: 5 };
export function sortInv(inv: InvEntry[], W = INV_W, H = INV_H) {
  const l = inv.map((e) => e.item).sort((a, b) => {
    const s = tpl(a.tpl), t = tpl(b.tpl);
    return RANK[s.kind] - RANK[t.kind] || (s.slot ?? "").localeCompare(t.slot ?? "") || t.level - s.level || s.name.localeCompare(t.name);
  });
  inv.length = 0;
  for (const it of l) addItem(inv, it, W, H);
}

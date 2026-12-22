import { tpl } from "./data/items";
import type { InvEntry, ItemInstance } from "./types";

// Mochila clássica: cada item ocupa um espaço.
export const INV_W = 6;
export const INV_H = 5;

export const itemSize = (it: ItemInstance): [number, number] => tpl(it.tpl).size;

function occupied(inv: InvEntry[], ignoreUid?: string) {
  const g: (string | null)[][] = Array.from({ length: INV_H }, () => Array(INV_W).fill(null));
  for (const e of inv) {
    if (e.item.uid === ignoreUid) continue;
    const [w, h] = itemSize(e.item);
    for (let y = e.y; y < e.y + h; y++) for (let x = e.x; x < e.x + w; x++) if (y < INV_H && x < INV_W) g[y][x] = e.item.uid;
  }
  return g;
}

export function canPlace(inv: InvEntry[], it: ItemInstance, x: number, y: number, ignoreUid?: string) {
  const [w, h] = itemSize(it);
  if (x < 0 || y < 0 || x + w > INV_W || y + h > INV_H) return false;
  const g = occupied(inv, ignoreUid);
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (g[yy][xx]) return false;
  return true;
}

export function findSpot(inv: InvEntry[], it: ItemInstance): [number, number] | null {
  for (let y = 0; y < INV_H; y++) for (let x = 0; x < INV_W; x++) if (canPlace(inv, it, x, y)) return [x, y];
  return null;
}

// adiciona (empilhando quando dá); devolve a quantidade que NÃO coube
export function addItem(inv: InvEntry[], it: ItemInstance): number {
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
    const spot = findSpot(inv, piece);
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

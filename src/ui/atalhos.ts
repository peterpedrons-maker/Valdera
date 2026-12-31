import { useSyncExternalStore } from "react";
import { BAR, FILEIRAS } from "@/sim/character";

// AS BARRAS DE ATALHOS. Até quatro fileiras de dez, e cada pessoa escolhe quantas quer ver (guardado neste aparelho). As teclas de cada fileira:
//   1ª: 1 a 0 · 2ª: Shift + 1 a 0 · 3ª: Alt + 1 a 0 · 4ª: F1 a F10       (Ctrl + número é do navegador: troca de aba)
const FRENTE = ["", "⇧", "Alt", "F"];
export const teclaDe = (i: number) => { const f = Math.floor(i / BAR), n = (i % BAR) + 1; return f === 3 ? `F${n}` : `${FRENTE[f]}${f === 2 ? " " : ""}${n % 10}`; };
// que atalho esta tecla usa; -1 = nenhum
export function atalhoDe(e: Pick<KeyboardEvent, "code" | "shiftKey" | "altKey" | "ctrlKey" | "metaKey">): number {
  if (e.ctrlKey || e.metaKey) return -1;
  const n = /^Digit(\d)$/.exec(e.code), f = /^F(\d+)$/.exec(e.code);
  if (n) return ((+n[1] + 9) % 10) + BAR * (e.altKey ? 2 : e.shiftKey ? 1 : 0);
  return f && +f[1] <= BAR && !e.altKey && !e.shiftKey ? 3 * BAR + +f[1] - 1 : -1;
}
const CHAVE = "valdera-barras", ouvem = new Set<() => void>();
const le = () => { try { const n = Number(localStorage.getItem(CHAVE)); return n >= 1 && n <= FILEIRAS ? n : 1; } catch { return 1; } };
let quer = 0;
export const querBarras = () => (quer ||= le());
export function mudaBarras(n: number) {
  quer = Math.max(1, Math.min(FILEIRAS, n));
  try { localStorage.setItem(CHAVE, String(quer)); } catch { /* sem armazenamento: vale até fechar */ }
  ouvem.forEach((f) => f());
}
const assina = (f: () => void) => (ouvem.add(f), () => void ouvem.delete(f));
// fileira com alguma coisa dentro aparece sempre: nada fica escondido
export const usadas = (bar: readonly unknown[]) => { for (let f = FILEIRAS; f > 1; f--) if (bar.slice((f - 1) * BAR, f * BAR).some(Boolean)) return f; return 1; };
export const useBarras = (bar: readonly unknown[]) => Math.max(usadas(bar), useSyncExternalStore(assina, querBarras, () => 1));

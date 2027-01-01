import { useSyncExternalStore } from "react";
import { BAR, FILEIRAS } from "@/sim/character";

// AS BARRAS DE ATALHOS. Até quatro fileiras de dez, e cada pessoa escolhe quantas quer ver (guardado neste aparelho). As teclas de fábrica:
//   1ª: 1 a 0 · 2ª: Shift + 1 a 0 · 3ª: Alt + 1 a 0 · 4ª: F1 a F10       (Ctrl + número é do navegador: troca de aba)
// Qualquer uma pode ser trocada, no botão "Teclas" ao lado da barra: outra tecla, com Shift ou Alt, ou os botões do lado do mouse. Uma tecla é de um atalho só: pegou a de
// outro, os dois trocam. Tecla posta na barra deixa de fazer o que fazia (abrir janela, chamar montaria): a barra vem primeiro
export interface Tecla { c: string; n: string } // o que se aperta ("A+Digit1") e o que aparece no botão
type Ev = Pick<KeyboardEvent, "code" | "shiftKey" | "altKey" | "ctrlKey" | "metaKey"> & { key?: string };
const FRENTE = ["", "⇧", "Alt ", ""], junto = (alt: boolean, shift: boolean) => (alt ? "A+" : shift ? "S+" : ""), frente = (c: string) => (c.startsWith("A+") ? "Alt " : c.startsWith("S+") ? "⇧" : "");
const FABRICA: Tecla[] = Array.from({ length: BAR * FILEIRAS }, (_, i) => { const f = Math.floor(i / BAR), n = (i % BAR) + 1; return f === 3 ? { c: `F${n}`, n: `F${n}` } : { c: `${junto(f === 2, f === 1)}Digit${n % 10}`, n: `${FRENTE[f]}${n % 10}` }; });
const GUARDA = "aurem-teclas";
const leTeclas = (): Tecla[] => { try { const l = JSON.parse(localStorage.getItem(GUARDA) ?? "null") as Tecla[] | null; if (Array.isArray(l) && l.length === FABRICA.length && l.every((q) => typeof q?.c === "string" && typeof q.n === "string") && new Set(l.map((q) => q.c)).size === l.length) return l; } catch { /* guardado torto: volta às de fábrica */ } return FABRICA; };
let teclas = leTeclas();
export const teclaDe = (i: number) => teclas[i].n;
// que atalho esta tecla usa; -1 = nenhum
export const atalhoDe = (e: Ev): number => (e.ctrlKey || e.metaKey ? -1 : teclas.findIndex((q) => q.c === junto(e.altKey, e.shiftKey) + e.code));
// os botões do lado do mouse contam como tecla (3 = voltar, 4 = avançar)
export const doMouse = (e: MouseEvent): Ev | null => (e.button === 3 || e.button === 4 ? { code: `Mouse${e.button + 1}`, shiftKey: e.shiftKey, altKey: e.altKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey } : null);

const ANDAR = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]), SO_JUNTO = /^(Shift|Alt|Control|Meta|OS|AltGraph|Fn)/;
const NOME: Record<string, string> = { Space: "Esp", Tab: "Tab", Backspace: "⌫", Delete: "Del", Insert: "Ins", Home: "Home", End: "End", PageUp: "PgUp", PageDown: "PgDn", CapsLock: "Caps", NumpadAdd: "Num +", NumpadSubtract: "Num −", NumpadMultiply: "Num *", NumpadDivide: "Num /", NumpadDecimal: "Num ,", Quote: "~", BracketLeft: "´", Mouse4: "M4", Mouse5: "M5" };
const nome = (e: Ev) => /^Key(.)$/.exec(e.code)?.[1] ?? /^Digit(.)$/.exec(e.code)?.[1] ?? (/^Numpad(\d)$/.exec(e.code) ? `Num ${e.code.slice(6)}` : /^F\d+$/.test(e.code) ? e.code : NOME[e.code] && !(e.key?.length === 1 && e.key !== " ") ? NOME[e.code] : e.key?.length === 1 ? e.key.toUpperCase() : NOME[e.code] ?? e.code.slice(0, 5));
const ERA: Record<string, string> = { KeyC: "Personagem", KeyK: "Habilidades", KeyB: "Mochila", KeyI: "Mochila", KeyO: "Ofícios", KeyJ: "Montarias", KeyT: "Fantasias", KeyU: "Conquistas", KeyP: "Social", KeyN: "Masmorras", KeyY: "Facção", KeyL: "Missões", KeyM: "Mapa", KeyH: "Como jogar", KeyR: "Montar", KeyX: "Trocar de postura", KeyF: "Seguir o alvo", KeyG: "Pegar o saque", KeyZ: "Pegar o saque", KeyQ: "Andar na diagonal", KeyE: "Andar na diagonal", Space: "Próximo inimigo", Tab: "Próximo inimigo" };

// troca a tecla do atalho `i`. Devolve o que dizer a quem trocou; `ok` = valeu. null = só Shift, Alt ou Ctrl: ainda falta a tecla
export function poeTecla(i: number, e: Ev): { ok: boolean; diz: string } | null {
  if (SO_JUNTO.test(e.code) || !e.code) return null;
  if (e.ctrlKey || e.metaKey) return { ok: false, diz: "Ctrl é do navegador. Use a tecla sozinha, com Shift ou com Alt." };
  if (ANDAR.has(e.code)) return { ok: false, diz: "Essa é de andar. Escolha outra." };
  if (["Enter", "NumpadEnter", "Escape", "F11", "F12"].includes(e.code)) return { ok: false, diz: "Essa não dá pra usar aqui. Escolha outra." };
  const c = junto(e.altKey, e.shiftKey) + e.code, q = { c, n: frente(c) + nome(e) }, j = teclas.findIndex((t) => t.c === c), era = teclas[i];
  if (j === i) return { ok: true, diz: `Continua na tecla ${era.n}.` };
  teclas = teclas.map((t, k) => (k === i ? q : k === j ? era : t));
  guarda();
  return { ok: true, diz: j >= 0 ? `Trocado: aqui é ${q.n}, e o outro atalho ficou com ${era.n}.` : !e.altKey && !e.shiftKey && ERA[e.code] ? `Agora é ${q.n}. Essa tecla não faz mais "${ERA[e.code]}".` : `Agora é ${q.n}.` };
}
export const teclaLivre = (code: string) => !teclas.some((q) => q.c === code); // a letra ainda faz o que sempre fez? (posta na barra, não)
export const deFabrica = () => teclas.every((q, i) => q.c === FABRICA[i].c);
export const voltaTeclas = () => ((teclas = FABRICA), guarda());
function guarda() { try { deFabrica() ? localStorage.removeItem(GUARDA) : localStorage.setItem(GUARDA, JSON.stringify(teclas)); } catch { /* sem armazenamento: vale até fechar */ } ouvem.forEach((f) => f()); }
export const useTeclas = () => useSyncExternalStore(assina, () => teclas, () => FABRICA);

// trocando teclas: null = não; -1 = falta escolher o atalho; senão, qual espera a tecla
let trocando: number | null = null;
export const trocaTeclas = (v: number | null) => ((trocando = v), ouvem.forEach((f) => f()));
export const useTroca = () => useSyncExternalStore(assina, () => trocando, () => null);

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

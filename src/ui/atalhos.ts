import { useSyncExternalStore } from "react";
import { ATALHOS, BAR, FILEIRAS, lugarDe } from "@/sim/character";

// AS BARRAS DE ATALHOS. Até quatro fileiras, de 10 a 20 botões de largura, e cada pessoa escolhe (guardado neste aparelho). As teclas de fábrica:
//   1ª: 1 a 0 · 2ª: Shift + 1 a 0 · 3ª: Alt + 1 a 0 · 4ª: F1 a F10       (Ctrl + número é do navegador: troca de aba)
//   do lado: 1ª: - = e Shift + Q E R F Z X C V · 2ª: Shift + - = e Alt + as mesmas letras · 3ª: Alt + - = e Ctrl + E F Z X C V G B · 4ª: teclado numérico
// Qualquer uma pode ser trocada, no botão "Teclas": outra tecla, com Shift, Ctrl ou Alt, só o Shift, o Ctrl ou o Alt, ou os botões do lado do mouse. Uma tecla é de um atalho
// só: pegou a de outro, os dois trocam. Tecla posta na barra deixa de fazer o que fazia (abrir janela, chamar montaria): a barra vem primeiro
export interface Tecla { c: string; n: string } // o que se aperta ("A+Digit1") e o que aparece no botão
type Ev = Pick<KeyboardEvent, "code" | "shiftKey" | "altKey" | "ctrlKey" | "metaKey"> & { key?: string };
// AltGr chega como Ctrl + Alt: conta como Alt
const junto = (e: Ev) => (e.altKey ? "A+" : e.ctrlKey ? "C+" : e.shiftKey ? "S+" : ""), frente = (c: string) => (c.startsWith("A+") ? "Alt " : c.startsWith("C+") ? "Ctrl " : c.startsWith("S+") ? "⇧" : "");
const LETRAS = ["Q", "E", "R", "F", "Z", "X", "C", "V"];
function comLetras(p: string, q: string, l: string[]): Tecla[] { return [...["Minus", "Equal"].map((c, i) => ({ c: p + c, n: frente(p) + "-="[i] })), ...l.map((k) => ({ c: `${q}Key${k}`, n: frente(q) + k }))]; }
const LADO: Tecla[] = [...comLetras("", "S+", LETRAS), ...comLetras("S+", "A+", LETRAS), ...comLetras("A+", "C+", ["E", "F", "Z", "X", "C", "V", "G", "B"]), ...Array.from({ length: BAR }, (_, i) => ({ c: `Numpad${(i + 1) % 10}`, n: `Num ${(i + 1) % 10}` }))];
const FABRICA: Tecla[] = [...Array.from({ length: BAR * FILEIRAS }, (_, i) => { const f = Math.floor(i / BAR), n = (i % BAR) + 1, p = ["", "S+", "A+", ""][f]; return f === 3 ? { c: `F${n}`, n: `F${n}` } : { c: `${p}Digit${n % 10}`, n: `${frente(p)}${n % 10}` }; }), ...LADO];
const GUARDA = "aurem-teclas";
const leTeclas = (): Tecla[] => {
  try {
    const l = JSON.parse(localStorage.getItem(GUARDA) ?? "null") as Tecla[] | null;
    if (!Array.isArray(l) || l.length > FABRICA.length || !l.every((q) => typeof q?.c === "string" && typeof q.n === "string")) return FABRICA;
    // guardado de quando a barra era menor: os lugares novos ganham a tecla de fábrica, menos a que a pessoa já usa em outro
    for (let i = l.length; i < FABRICA.length; i++) l.push(l.some((q) => q.c === FABRICA[i].c) ? { c: `sem${i}`, n: "" } : FABRICA[i]);
    if (new Set(l.map((q) => q.c)).size === l.length) return l;
  } catch { /* guardado torto: volta às de fábrica */ }
  return FABRICA;
};
let teclas = leTeclas();
export const teclaDe = (i: number) => teclas[i].n;
// Shift, Ctrl ou Alt apertado sozinho
export const sozinha = (code: string): "Shift" | "Ctrl" | "Alt" | null => (/^Shift/.test(code) ? "Shift" : /^Control/.test(code) ? "Ctrl" : /^Alt/.test(code) ? "Alt" : null);
// que atalho esta tecla usa; -1 = nenhum
const acha = (c: string) => teclas.findIndex((q) => q.c === c);
export const atalhoDe = (e: Ev): number => { const m = sozinha(e.code); return m ? acha(m) : e.metaKey ? -1 : acha(junto(e) + e.code); };
// o mesmo, sabendo o que há na barra: com o Shift posto num botão, Shift + 1 sem nada no lugar vale como o 1
export const atalhoAgora = (e: Ev, bar: readonly unknown[]): number => {
  const n = atalhoDe(e); if (sozinha(e.code) || (n >= 0 && bar[n])) return n;
  const vale = (q: number) => (q >= 0 && /^Key/.test(e.code) ? -1 : q); // letra de um lugar vazio continua fazendo o que sempre fez: Shift + R chama a montaria, Ctrl + C copia
  if (![e.shiftKey && "Shift", e.ctrlKey && "Ctrl", e.altKey && "Alt"].some((m) => m && bar[acha(m)])) return vale(n);
  const k = e.metaKey ? -1 : acha(e.code); return k >= 0 ? k : vale(n);
};
// o Shift sozinho espera soltar quando também serve de par pra outro botão em uso; senão, sai na hora
export const esperaSoltar = (code: string, bar: readonly unknown[]) => { const p = { Shift: "S+", Ctrl: "C+", Alt: "A+" }[sozinha(code)!]; return teclas.some((q, i) => q.c.startsWith(p) && !!bar[i]); };
export const usaCtrl = (bar: readonly unknown[]) => teclas.some((q, i) => (q.c === "Ctrl" || q.c.startsWith("C+")) && !!bar[i]);
// os botões do lado do mouse contam como tecla (3 = voltar, 4 = avançar)
export const doMouse = (e: MouseEvent): Ev | null => (e.button === 3 || e.button === 4 ? { code: `Mouse${e.button + 1}`, shiftKey: e.shiftKey, altKey: e.altKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey } : null);

const ANDAR = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]), SO_JUNTO = /^(Meta|OS|Fn)/, DO_NAVEGADOR = /^(Digit\d|Numpad\d|KeyT|KeyN|KeyR|KeyQ|Tab|Page.*)$/; // com Ctrl, estas o navegador não larga: trocam, abrem ou recarregam a aba
const NOME: Record<string, string> = { Space: "Esp", Tab: "Tab", Backspace: "⌫", Delete: "Del", Insert: "Ins", Home: "Home", End: "End", PageUp: "PgUp", PageDown: "PgDn", CapsLock: "Caps", NumpadAdd: "Num +", NumpadSubtract: "Num −", NumpadMultiply: "Num *", NumpadDivide: "Num /", NumpadDecimal: "Num ,", Quote: "~", BracketLeft: "´", Mouse4: "M4", Mouse5: "M5" };
const nome = (e: Ev) => /^Key(.)$/.exec(e.code)?.[1] ?? /^Digit(.)$/.exec(e.code)?.[1] ?? (/^Numpad(\d)$/.exec(e.code) ? `Num ${e.code.slice(6)}` : /^F\d+$/.test(e.code) ? e.code : NOME[e.code] && !(e.key?.length === 1 && e.key !== " ") ? NOME[e.code] : e.key?.length === 1 ? e.key.toUpperCase() : NOME[e.code] ?? e.code.slice(0, 5));
const ERA: Record<string, string> = { KeyC: "Personagem", KeyK: "Habilidades", KeyB: "Mochila", KeyI: "Mochila", KeyO: "Ofícios", KeyJ: "Montarias", KeyT: "Fantasias", KeyU: "Conquistas", KeyP: "Social", KeyN: "Masmorras", KeyY: "Facção", KeyL: "Missões", KeyM: "Mapa", KeyH: "Como jogar", KeyR: "Montar", KeyX: "Trocar de postura", KeyF: "Seguir o alvo", KeyG: "Pegar o saque", KeyZ: "Pegar o saque", KeyQ: "Andar na diagonal", KeyE: "Andar na diagonal", Space: "Próximo inimigo", Tab: "Próximo inimigo" };

// troca a tecla do atalho `i`. Devolve o que dizer a quem trocou; `ok` = valeu. null = tecla que não conta. Shift, Ctrl e Alt sozinhos chegam aqui quando são soltos (Hud.tsx)
export function poeTecla(i: number, e: Ev): { ok: boolean; diz: string } | null {
  if (SO_JUNTO.test(e.code) || !e.code) return null;
  const so = sozinha(e.code);
  if (!so && e.metaKey) return { ok: false, diz: "Essa é do Windows. Escolha outra." };
  if (!so && e.ctrlKey && !e.altKey && DO_NAVEGADOR.test(e.code)) return { ok: false, diz: "Essa junto com Ctrl é do navegador. Escolha outra." };
  if (ANDAR.has(e.code)) return { ok: false, diz: "Essa é de andar. Escolha outra." };
  if (["Enter", "NumpadEnter", "Escape", "F11", "F12"].includes(e.code)) return { ok: false, diz: "Essa não dá pra usar aqui. Escolha outra." };
  const c = so ?? junto(e) + e.code, q = { c, n: so ?? frente(c) + nome(e) }, j = teclas.findIndex((t) => t.c === c), era = teclas[i];
  if (j === i) return { ok: true, diz: `Continua na tecla ${era.n}.` };
  teclas = teclas.map((t, k) => (k === i ? q : k === j ? era : t));
  guarda();
  return { ok: true, diz: j >= 0 ? `Trocado: aqui é ${q.n}, e o outro atalho ficou ${era.n ? `com ${era.n}` : "sem tecla"}.` : !e.altKey && !e.shiftKey && !e.ctrlKey && ERA[e.code] ? `Agora é ${q.n}. Essa tecla não faz mais "${ERA[e.code]}".` : `Agora é ${q.n}.` };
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
// fileira ou coluna com alguma coisa dentro aparece sempre: nada fica escondido
export const usadas = (bar: readonly unknown[]) => { for (let f = FILEIRAS; f > 1; f--) for (let c = 0; c < BAR * 2; c++) if (bar[lugarDe(f - 1, c)]) return f; return 1; };
export const colunasUsadas = (bar: readonly unknown[]) => { for (let c = BAR * 2; c > BAR; c--) for (let f = 0; f < FILEIRAS; f++) if (bar[lugarDe(f, c - 1)]) return c; return BAR; };
export const useBarras = (bar: readonly unknown[]) => Math.max(usadas(bar), useSyncExternalStore(assina, querBarras, () => 1));
// no celular, uma página de dez por vez: as fileiras de sempre, e o lado delas só se tiver alguma coisa
export const paginas = (bar: readonly unknown[], n: number, todas: boolean) => Array.from({ length: ATALHOS / BAR }, (_, p) => p).filter((p) => (p < FILEIRAS ? todas || p < Math.max(2, n) : bar.slice(p * BAR, (p + 1) * BAR).some(Boolean)));

// A LARGURA: quantos botões cabem entre a conversa e o menu. Sem escolha da pessoa, até 15, com botão de bom tamanho; ela pode ir de 10 até 20, e o botão encolhe um pouco
const LARGO = "aurem-largura", SLOT = 52, VAO = 2, BORDA = 28, CONVERSA = 300;
const leLargo = () => { try { const n = Number(localStorage.getItem(LARGO)); return n >= BAR && n <= BAR * 2 ? n : 0; } catch { return 0; } };
let largo = -1;
const querLargo = () => (largo < 0 ? (largo = leLargo()) : largo);
export function mudaLargura(n: number) { largo = Math.max(BAR, Math.min(BAR * 2, n)); try { localStorage.setItem(LARGO, String(largo)); } catch { /* vale até fechar */ } ouvem.forEach((f) => f()); }
export function medidas(tela: number, menu: number, quer: number, usa: number) {
  const meia = Math.min(tela / 2 - menu - 18, tela / 2 - CONVERSA - 18), cabe = (slot: number) => Math.max(BAR, Math.min(BAR * 2, Math.floor((meia * 2 - BORDA) / (slot + VAO))));
  const max = cabe(36), c = Math.max(usa, Math.min(max, quer || Math.min(15, cabe(46)))), slot = Math.max(30, Math.min(SLOT, Math.floor((meia * 2 - BORDA) / c) - VAO));
  return { c, slot: c === BAR ? SLOT : slot, max, meia: (c * ((c === BAR ? SLOT : slot) + VAO) + BORDA) / 2 };
}
export const useLargura = () => useSyncExternalStore(assina, querLargo, () => 0);

import { CORES } from "@/sim/social/regras";
import type { Brasao } from "@/sim/social/tipos";

// BRASÃO DE GUILDA (SOCIAL.md): forma, divisão do campo, duas cores e um símbolo. As listas de nomes estão em sim/social/regras.ts; a ordem é a mesma.
const FORMA = ["M8 8H92V58C92 84 72 98 50 106C28 98 8 84 8 58Z", "M50 8A47 47 0 1 1 49.9 8Z", "M50 3L95 55L50 107L5 55Z", "M10 6H90V104L50 84L10 104Z", "M8 8H26V18H41V8H59V18H74V8H92V62C92 84 72 98 50 106C28 98 8 84 8 62Z"];
const CAMPO = ["", "M50 0H100V110H50Z", "M0 55H100V110H0Z", "M0 38H100V72H0Z", "M-8 14L14 -8L108 96L86 118Z", "M50 34L104 88V116L50 62L-4 116V88Z", "M50 0H100V55H50ZM0 55H50V110H0Z", ""];
const estrela = (n: number, R: number, r: number, c = 32) => Array.from({ length: n * 2 }, (_, i) => { const a = (i * Math.PI) / n - Math.PI / 2, q = i % 2 ? r : R; return `${i ? "L" : "M"}${(c + Math.cos(a) * q).toFixed(1)} ${(c + Math.sin(a) * q).toFixed(1)}`; }).join("") + "Z";
const roda = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
const grao = (x: number, y: number, s: number) => `M${x} ${y}q${s * 10} -1 ${s * 11} -11q${-s * 10} 1 ${-s * 11} 11Z`;
const SIMBOLO = [
  "M32 1l5 8v30h11v6H37v8a5 5 0 1 1-10 0v-8H16v-6h11V9z",
  "M29 5h6v55h-6zM35 9c11-5 19 0 23 6c-3 8-3 13 0 21c-6 5-15 7-23 2zM29 14c-6-2-10 0-12 3v13c3 3 7 4 12 3z",
  "M13 6h9v7h6V6h8v7h6V6h9v17l-6 6v23h6v7H13v-7h6V29l-6-6zM27 40v12h10V40a5 5 0 0 0-10 0z",
  "M5 17l13 13L32 8l14 22l13-13l-6 31H11zM11 51h42v7H11z",
  estrela(12, 31, 20) + roda(32, 32, 14) + roda(32, 32, 9),
  "M43 4a28 28 0 1 0 15 42A24 24 0 0 1 43 4z",
  estrela(5, 31, 12.5, 33),
  "M34 1c3 13 19 19 19 38a21 21 0 0 1-42 1c0-10 5-14 7-21c5 3 6 6 7 11c6-8 10-16 9-29zM32 57a9 9 0 0 0 9-10c0-6-5-9-8-15c-3 7-10 10-10 16a9 9 0 0 0 9 9z",
  "M30 20h4v42h-4z" + [22, 32, 42].map((y) => grao(34, y + 6, 1) + grao(30, y + 6, -1)).join("") + "M32 1q8 9 0 19q-8-10 0-19Z",
  "M3 24c8-1 11-8 19-9c8-1 12 5 16 10l23 15l-16-1l11 12l-19-8c-4 3-8 4-12 3l3 10h-5l-4-11c-7-3-9-9-8-15zM19 19a2 2 0 1 0 .1 0z",
  "M10 4l14 11h16L54 4l1 22l5 9l-13 6l-4 11l-11 9l-11-9l-4-11L4 35l5-9zM20 27l8 7l-9-1zM44 27l-8 7l9-1z",
  "M29 61V46C15 43 7 34 5 17l6-1c1 7 3 11 7 15L15 11l6-1l4 23c2 2 4 3 7 3s5-1 7-3l4-23l6 1l-3 20c4-4 6-8 7-15l6 1c-2 17-10 26-24 29v15z",
  "M32 2a14 14 0 0 1 4 27v32h-8v-6h-8v-6h8v-5h-8v-6h8V29a14 14 0 0 1 4-27zM32 9a7 7 0 1 0 .1 0z",
  "M32 2a8 8 0 0 1 3 15v4h11v6H35v26c9-1 15-7 17-15l-5 2l8-14l7 15l-4-1c-2 13-12 22-26 22S8 53 6 40l-4 1l7-15l8 14l-5-2c2 8 8 14 17 15V27H18v-6h11v-4a8 8 0 0 1 3-15zM32 6a3.500 3.500 0 1 0 .1 0z",
  "M1 56L24 11l10 17l7-10l22 38zM24 11l-8 16l6 4l4-5l5 5l3-3z",
  "M13 5h38c0 17-4 28-14 31v14h11v9H16v-9h11V36C17 33 13 22 13 5z",
];
// o desenho em texto: a janela põe num <svg>, e a placa em cima da cabeça vira uma imagem só, guardada
export function miolo(b: Brasao, id: string) {
  const f = FORMA[b.forma] ?? FORMA[0], s = SIMBOLO[b.simbolo] ?? SIMBOLO[0];
  return `<defs><clipPath id="${id}c"><path d="${f}"/></clipPath><linearGradient id="${id}l" x1="0" y1="0" x2="0.7" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.32"/><stop offset="0.45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.42"/></linearGradient><linearGradient id="${id}o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dc94"/><stop offset="0.5" stop-color="#b9832f"/><stop offset="1" stop-color="#6d4416"/></linearGradient></defs>`
    + `<g clip-path="url(#${id}c)"><rect width="100" height="110" fill="${CORES[b.c1]}"/>${CAMPO[b.campo] ? `<path d="${CAMPO[b.campo]}" fill="${CORES[b.c2]}"/>` : ""}${b.campo === 7 ? `<path d="${f}" fill="none" stroke="${CORES[b.c2]}" stroke-width="26"/>` : ""}`
    + `<g transform="translate(19 21) scale(0.97)"><path d="${s}" fill="#000" opacity="0.45" fill-rule="evenodd" transform="translate(1.6 2.4)"/><path d="${s}" fill="${CORES[b.cs]}" stroke="#000" stroke-opacity="0.4" stroke-width="1.4" fill-rule="evenodd"/></g><path d="${f}" fill="url(#${id}l)"/></g>`
    + `<path d="${f}" fill="none" stroke="#1a0c05" stroke-width="8" stroke-linejoin="round"/><path d="${f}" fill="none" stroke="url(#${id}o)" stroke-width="4.5" stroke-linejoin="round"/>`;
}
const feitos = new Map<string, string>();
export function brasaoUrl(b: Brasao): string {
  const k = [b.forma, b.campo, b.c1, b.c2, b.simbolo, b.cs].join();
  let u = feitos.get(k);
  if (!u) feitos.set(k, (u = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="100" height="110" viewBox="0 0 100 110">${miolo(b, "b")}</svg>`)));
  return u;
}

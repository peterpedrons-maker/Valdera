import { LADOS, type Lado } from "@/sim/faccoes";

// BRASÃO DAS FACÇÕES. Dravok: a coroa partida soldada pelo fogo, sobre a bigorna, num escudo de ponta. Lioren: a estrela de navegar sobre as ondas, num escudo redondo.
// O mesmo desenho serve na janela (svg) e na placa em cima da cabeça (imagem guardada).
const ESCUDO: Record<Lado, string> = { dravok: "M50 4L62 14L92 10L90 60C88 84 70 98 50 108C30 98 12 84 10 60L8 10L38 14Z", lioren: "M50 4C64 4 82 10 90 18C98 50 88 86 50 107C12 86 2 50 10 18C18 10 36 4 50 4Z" };
const onda = (y: number, k: number) => `M14 ${y}q6 ${-k} 12 0t12 0t12 0t12 0t12 0t12 0v6q-6 ${k} -12 0t-12 0t-12 0t-12 0t-12 0t-12 0z`;
const rosa = (R: number, r: number, n: number, gira = 0) => Array.from({ length: n * 2 }, (_, i) => { const a = (i * Math.PI) / n - Math.PI / 2 + gira, q = i % 2 ? r : R; return `${i ? "L" : "M"}${(50 + Math.cos(a) * q).toFixed(1)} ${(44 + Math.sin(a) * q).toFixed(1)}`; }).join("") + "Z";
const SIMBOLO: Record<Lado, string> = {
  // coroa em duas metades, a chama no meio e a bigorna embaixo
  dravok: `<path d="M24 62L20 34L34 46L42 26L46 42L45 62Z" fill="#c9ccd6"/><path d="M76 62L80 34L66 46L58 26L54 42L55 62Z" fill="#aeb3c0"/><path d="M50 16C56 28 66 34 62 50C60 60 55 64 50 66C45 64 40 60 38 50C34 34 46 30 50 16Z" fill="#ff8a2a"/><path d="M50 32C53 40 58 44 56 53C55 59 52 62 50 63C48 62 45 59 44 53C42 44 48 40 50 32Z" fill="#ffe08a"/><path d="M22 68H78L72 76H60V82L70 90H30L40 82V76H34C28 76 24 73 22 68Z" fill="#3a3c46"/><path d="M22 68H78L76.500 70.500H24Z" fill="#8a8f9e"/>`,
  lioren: `<path d="${rosa(26, 7, 4, Math.PI / 4)}" fill="#7fb8d8"/><path d="${rosa(37, 8, 4)}" fill="#f4f9ff"/><path d="M50 7L42.300 38.300L50 44Z M87 44L55.700 36.300L50 44Z M50 81L57.700 49.700L50 44Z M13 44L44.300 51.700L50 44Z" fill="#a8c8dc"/><circle cx="50" cy="44" r="5" fill="#ffe08a"/><path d="${onda(82, 6)}" fill="#9fe0ff"/><path d="${onda(92, 5)}" fill="#5aa8d0"/>`,
};
export function mioloFaccao(l: Lado, id: string) {
  const e = ESCUDO[l], q = LADOS[l];
  return `<defs><clipPath id="${id}c"><path d="${e}"/></clipPath><radialGradient id="${id}f" cx="0.5" cy="0.38" r="0.75"><stop offset="0" stop-color="${q.cor}"/><stop offset="1" stop-color="${q.fundo}"/></radialGradient><linearGradient id="${id}o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${l === "dravok" ? "#f0c070" : "#f2f6fa"}"/><stop offset="1" stop-color="${l === "dravok" ? "#7a3a16" : "#5f7c92"}"/></linearGradient></defs>`
    + `<g clip-path="url(#${id}c)"><path d="${e}" fill="url(#${id}f)"/>${SIMBOLO[l]}</g><path d="${e}" fill="none" stroke="#120806" stroke-width="8" stroke-linejoin="round"/><path d="${e}" fill="none" stroke="url(#${id}o)" stroke-width="4.500" stroke-linejoin="round"/>`;
}
const feitos = new Map<Lado, string>();
export function faccaoUrl(l: Lado): string {
  let u = feitos.get(l);
  if (!u) feitos.set(l, (u = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="100" height="112" viewBox="0 0 100 112">${mioloFaccao(l, "f")}</svg>`)));
  return u;
}

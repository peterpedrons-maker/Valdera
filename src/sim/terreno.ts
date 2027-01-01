import { aprende, gasta, oficioLv, poeSaco, quanto, xpColeta, nomeDe } from "./coleta";
import type { Character } from "./character";
import { GRAUS, SACO_MAX, XP_T, type Oficina } from "./data/oficios";
import { COLHE, COVAS, COVAS_N, CULTURA, MELHORA, MOVEIS, OBRAS_T, TERRA_NV, type Movel, type ObraT } from "./data/terreno";

// Regras do terreno próprio e do plantio (dados em data/terreno.ts). TypeScript puro: no online, roda no servidor. Três gestos: plantar, regar, colher. A hora é a do
// relógio de verdade (ms), e cresce com a pessoa fora do jogo. Nada morre: sem regar, só rende menos.
export const HORA = 3600e3;
// `c`: o que está plantado, ou "mato" (o terreno vem tomado, e limpar as quatro primeiras covas é a primeira tarefa); `t`: quando foi plantado; `r`: as regas (1, 2)
// `v`: árvore, quantas vezes já foi colhida
export interface Cova { c: string; t: number; r: number; v?: number }
export type Visita = "ninguem" | "amigos" | "guilda"; // "guilda": amigos e guilda
export interface Terra { covas: (Cova | null)[]; tem: Partial<Record<ObraT, number>>; visita: Visita }
export const terraNova = (): Terra => ({ covas: Array.from({ length: COVAS_N[0] }, () => ({ c: "mato", t: 0, r: 0 })), tem: {}, visita: "amigos" });
export const casaN = (t: Terra) => 1 + (t.tem.casa ?? 0);
export const horasDe = (c: Cova) => { const q = CULTURA[c.c]; return q.arvore && c.v ? q.arvore.volta : q.horas; };
// de 0 a 1
export const cresceu = (c: Cova, agora: number) => (c.c === "mato" ? 1 : Math.min(1, Math.max(0, (agora - c.t) / (horasDe(c) * HORA))));
export const pronta = (c: Cova, agora: number) => c.c !== "mato" && cresceu(c, agora) >= 1;
// duas regas: uma na primeira metade, outra na segunda
export const querAgua = (c: Cova, agora: number) => { const k = cresceu(c, agora); return c.c !== "mato" && k < 1 && !(c.r & (k < 0.5 ? 1 : 2)); };
export const rendeCova = (c: Cova) => COLHE.base + COLHE.porRega * ((c.r & 1) + (c.r >> 1));
type R = { ok: boolean; reason?: string } & Record<string, unknown>;
const nao = (reason: string): R => ({ ok: false, reason });

export function limpa(ch: Character, i: number): R {
  const t = ch.d.terra, c = t?.covas[i]; if (!t || c?.c !== "mato") return nao("");
  t.covas[i] = null;
  const falta = t.covas.filter((q) => q?.c === "mato").length, subiu = aprende(ch, "plantio", 20);
  return { ok: true, falta, subiu };
}
export function planta(ch: Character, i: number, id: string, agora: number): R {
  const t = ch.d.terra, q = Object.prototype.hasOwnProperty.call(CULTURA, id) ? CULTURA[id] : null;
  if (!t || !q || i >= t.covas.length || t.covas[i]) return nao("");
  if (oficioLv(ch, "plantio") < q.nivel) return nao(`Precisa de Plantio ${q.nivel}.`);
  if (ch.d.gold < q.ouro) return nao("Ouro insuficiente.");
  ch.d.gold -= q.ouro, (t.covas[i] = { c: q.id, t: agora, r: 0 });
  return { ok: true };
}
// qualquer um que esteja no terreno pode regar; `i` nulo: todas de uma vez (com o poço)
export function rega(t: Terra, i: number | null, agora: number): R {
  const l = t.covas.filter((c, k): c is Cova => !!c && (i === null || k === i) && querAgua(c, agora));
  if (!l.length) return nao(i === null ? "Nada precisa de água agora." : "Esta já está regada.");
  for (const c of l) c.r |= cresceu(c, agora) < 0.5 ? 1 : 2;
  return { ok: true, n: l.length };
}
export function colhe(ch: Character, i: number, agora: number): R {
  const t = ch.d.terra, c = t?.covas[i]; if (!t || !c || !pronta(c, agora)) return nao(c && c.c !== "mato" ? "Ainda está crescendo." : "");
  const q = CULTURA[c.c], n = rendeCova(c), vem: [string, number][] = q.erva ? [[q.da, n], [`raiz-${q.tier}`, Math.floor(n / 3)], [`flor-${q.tier}`, Math.floor(n / 4)]] : [[q.da, n]];
  if (vem.some(([id, k]) => (ch.d.rec?.[id] ?? 0) + k > SACO_MAX)) return nao("O saco não aguenta mais disso.");
  for (const [id, k] of vem) poeSaco(ch, id, k);
  const h = horasDe(c), v = (c.v ?? 0) + 1, resta = q.arvore ? q.arvore.vezes - v : 0;
  t.covas[i] = resta > 0 ? { c: c.c, t: agora, r: 0, v } : null;
  const xp = xpColeta(ch.d.level, q.tier) * 2; ch.gainXp(xp);
  return { ok: true, vem, xp, subiu: aprende(ch, "plantio", XP_T[q.tier] * h * 6), ...(q.arvore && { resta }), tier: GRAUS.indexOf(q.tier) };
}
// o próximo passo de uma obra, e o que falta pra ela
export function proxT(ch: Character, k: ObraT) {
  const t = ch.d.terra, n = t?.tem[k] ?? 0, p = MELHORA[k][n]; if (!t || !p) return null;
  const falta = p.casa && casaN(t) < p.casa ? `Precisa da ${MELHORA.casa[p.casa - 2].nome}.` : p.custa.some(([id, q]) => quanto(ch, id) < q) ? "Falta material." : ch.d.gold < p.ouro ? "Ouro insuficiente." : null;
  return { ...p, n: n + 1, falta };
}
export function melhora(ch: Character, k: ObraT): R {
  const t = ch.d.terra, p = OBRAS_T.includes(k) ? proxT(ch, k) : null; if (!t || !p) return nao("");
  if (p.falta) return nao(p.falta);
  for (const [id, q] of p.custa) gasta(ch, id, q);
  ch.d.gold -= p.ouro, (t.tem[k] = p.n);
  if (k === "covas") while (t.covas.length < COVAS_N[p.n]) t.covas.push(null);
  return { ok: true, nome: p.nome };
}
// onde cada oficina funciona em casa. O fogão vem com a casa; o resto se constrói
export const ONDE_FAZ: Partial<Record<Oficina, Movel>> = { cozinha: "fogao", moinho: "moinho", costura: "bancada", ervas: "bancada" };
export const temMovel = (t: Terra, m: Movel) => m === "fogao" || m === "bau" || m === "placa" || !!t.tem[m as ObraT];
// `x`, `z`: no tabuleiro daquele chão
export const pertoDe = (m: Movel, andar: number, x: number, z: number) => MOVEIS[m].andar === andar && Math.max(Math.abs(MOVEIS[m].x - x), Math.abs(MOVEIS[m].z - z)) <= MOVEIS[m].r + 1;
export const pertoDaCova = (i: number, andar: number, x: number, z: number) => { const c = COVAS[i]; return !!c && andar === 0 && Math.max(Math.abs(c[0] + 0.5 - x), Math.abs(c[1] + 0.5 - z)) <= 3.5; };
export const podeTer = (ch: Character) => (ch.d.level < TERRA_NV ? `O seu terreno abre no nível ${TERRA_NV}.` : null);
// o que se vê de fora: é isto que vai pra tela de quem está no terreno
export interface TerraVista { dono: string; nome: string; meu: boolean; covas: (Cova | null)[]; tem: Terra["tem"]; visita: Visita; em: number }
export const faltaTxt = (custa: [string, number][], ch: Character) => custa.filter(([id, n]) => quanto(ch, id) < n).map(([id, n]) => `${n - quanto(ch, id)} ${nomeDe(id)}`).join(", ");

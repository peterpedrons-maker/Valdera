import { soma } from "./conquistas";
import type { Character } from "./character";
import { nomeDe, poeSaco } from "./coleta";
import { STONES } from "./craft";
import { ITEM_TPL, tpl } from "./data/items";
import { GRAUS, NIVEL_T, RECURSO, materia } from "./data/oficios";
import type { Rng } from "./rng";
import type { Grade, Grau, ItemInstance } from "./types";

// DESMANCHAR (OFICIOS.md, "Desmanche"). Peça que não serve vira material do grau dela. No ferreiro é de graça; longe dele, cada peça gasta um uso do Martelo.
// Devolve sempre menos do que a mesma peça leva pra ser feita (npm run itens confere): ninguém fabrica pra desmanchar.
export const MARTELO = "martelo-desmanche";
const PARTE: Record<Grade, number> = { comum: 0.25, encantado: 0.35, raro: 0.5, heroico: 0.7, lendario: 0.85 }; // do material da peça
const ESSENCIA: Record<Grade, number> = { comum: 0, encantado: 1, raro: 2, heroico: 5, lendario: 12 };
const ACHADO: Record<Grade, number> = { comum: 0, encantado: 0, raro: 0.04, heroico: 0.25, lendario: 1 }; // chance de vir o achado raro
export const ORDEM_G: Grade[] = ["comum", "encantado", "raro", "heroico", "lendario"];
export const desmonta = (it: ItemInstance) => !!it.grade && ["weapon", "armor", "shield", "acc"].includes(tpl(it.tpl).kind);
// o que vem com certeza, e a chance do achado raro
export function rendeDe(it: ItemInstance): { certo: [string, number][]; achado: [string, number] | null } {
  const t = tpl(it.tpl), g = it.grade ?? "comum", grau = [...GRAUS].reverse().find((q) => NIVEL_T[q] <= t.level) ?? ("cru" as Grau), tier = t.level > 40 ? "alto" : t.level > 20 ? "medio" : "baixo", certo: [string, number][] = [];
  if (t.kind === "acc") return { certo: [[`essencia-${tier}`, 2 + ESSENCIA[g]]], achado: null };
  const { mats, achado } = materia(t.id, t.slot!, t.classes);
  mats.forEach(([k, n], i) => { const q = Math.floor(n * PARTE[g]); if (q > 0 || !i || ORDEM_G.indexOf(g) >= 2) certo.push([`${k}-${grau}`, Math.max(1, q)]); });
  if (ESSENCIA[g]) certo.push([`essencia-${tier}`, ESSENCIA[g]]);
  const pedras = Math.floor(STONES.slice(0, it.refine ?? 0).reduce((a, b) => a + b, 0) * 0.25);
  if (pedras) certo.push([`pedra-refino-${tier}`, pedras]);
  return { certo, achado: ACHADO[g] ? [`${achado}-${grau}`, ACHADO[g]] : null };
}
export type Desfeito = { ok: false; reason: string } | { ok: true; veio: [string, number][]; n: number };
export function desmancha(ch: Character, uids: string[], ferreiro: boolean, rng: Rng): Desfeito {
  const veio = new Map<string, number>(); let n = 0; const evs = ch.events.length;
  for (const uid of uids) {
    const e = ch.d.inv.find((q) => q.item.uid === uid);
    if (!e || !desmonta(e.item)) continue;
    if (!ferreiro && !ch.count(MARTELO)) { if (n) break; return { ok: false, reason: "Precisa de um Martelo de Desmanche, ou de um ferreiro por perto." }; }
    const { certo, achado } = rendeDe(e.item), l = achado && rng.chance(achado[1]) ? [...certo, [achado[0], 1] as [string, number]] : certo;
    ch.dropItem(uid); // sai antes: abre o lugar da essência que vem dele
    for (const [id, q] of l) { const pos = RECURSO[id] ? poeSaco(ch, id, q) : q - ch.pickUp({ uid: ch.uid(), tpl: id, qty: q }); if (pos > 0) veio.set(id, (veio.get(id) ?? 0) + pos); }
    if (!ferreiro) ch.consume(MARTELO, 1);
    n++;
  }
  ch.events.length = evs;
  if (n) soma(ch.d, "desfaz-100", n);
  return n ? { ok: true, veio: [...veio], n } : { ok: false, reason: "Isso não se desmancha." };
}
// peça que ninguém quer perder num clique: pede confirmação
export const cuidado = (it: ItemInstance) => ORDEM_G.indexOf(it.grade ?? "comum") >= 2 || !!it.refine || !!it.engr?.some(Boolean) || !!it.chis || !!it.por;
// o que entra no "desmanchar tudo": peça solta até aquela raridade. Fica de fora a que alguém mexeu: reforçada, com runa, com Cinzel ou feita à mão
export const soltas = (ch: Character, ate: Grade) => ch.d.inv.map((q) => q.item).filter((it) => desmonta(it) && ORDEM_G.indexOf(it.grade!) <= ORDEM_G.indexOf(ate) && !it.refine && !it.engr?.some(Boolean) && !it.chis && !it.por);
export const frase = (veio: [string, number][]) => veio.map(([id, q]) => `${q} ${ITEM_TPL[id]?.name ?? nomeDe(id)}`).join(", ");

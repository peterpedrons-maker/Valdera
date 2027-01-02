import type { Quem, Resposta } from "./acoes";
import { PROVA_AT } from "./data/caves";
import { PATHS } from "./data/skills";
import { MONSTERS } from "./data/monsters";
import { armasDe } from "./prova";
import { VIDAS, vestido, type Vida } from "./vestido";
import { MAX_LEVEL } from "./progression";
import type { Mob, TileWorld } from "./tiles";

// MUNDO DE TESTE (dono, 01/01/2027): tudo liberado, reset de graça, nível à escolha com equipamento médio, bom ou o melhor possível, à escolha, que acompanha, e inimigos que já existem pra invocar. Nada mais.
// Só num servidor aberto pra isso (VALDERA_TESTE=1, com banco próprio): no jogo de verdade estas ações respondem que não existem.
export const TESTE = { ligado: false };
const MEUS = 20, TODOS = 80; // inimigos invocados de pé: por pessoa e no mundo inteiro
const nao = (reason: string): Resposta => ({ ok: false, reason }), int = (v: unknown, a: number, b: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= a && v <= b;
const meus = (W: TileWorld, eu: string): Mob[] => W.mobs.filter((m) => m.convocou === eu);

// deixa a ficha no nível pedido, com tudo aberto e roupa média dele. Nome, aparência e a ordem dos atalhos ficam como estavam
export function noNivel(ch: Quem["ch"], nivel: number, arma: number, peca: Vida = ch.d.peca ?? "medio") {
  const d = ch.d, via = Math.max(0, PATHS[d.cls]!.findIndex((p) => p.id === d.sub)), f = vestido(d.cls, nivel, via, peca, arma).d, era = d.sub;
  const fica = { name: d.name, ap: d.ap, bar: d.bar, uidSeq: Math.max(d.uidSeq, f.uidSeq) };
  for (const k of ["level", "xp", "points", "alloc", "sp", "skills", "train", "equip", "inv", "gold", "hp", "mp", "molde", "sub", "dons", "livre", "comida"] as const) (d as unknown as Record<string, unknown>)[k] = f[k];
  Object.assign(d, fica, { peca });
  if (!f.comida) delete d.comida;
  if (!f.dons) delete d.dons;
  const poe = d.bar.map((r) => (r?.startsWith("s:") ? (d.skills[r.slice(2)] ? r : null) : null)), sobra = f.bar.filter((r): r is string => !!r && !poe.includes(r)); // poção do nível novo e o que apareceu de habilidade entram nos vagos
  d.bar = poe.map((r) => r ?? sobra.shift() ?? null);
  if (ch.classica && !era) ch.semSub();
  ch.hpPct = 0, ch.recompute(), (d.hp = ch.stats.hpMax), (d.mp = ch.impeto ? 0 : ch.stats.mpMax), ch.takeEvents();
}
export const limpa = (W: TileWorld, eu?: string) => { for (const m of eu === undefined ? [...W.mobs].filter((q) => q.convocou !== undefined) : meus(W, eu)) W.remove(m); };
export const DE_TESTE: Record<string, (q: Quem, ...a: unknown[]) => Resposta> = {
  testeNivel: ({ ch, W }, nivel, arma, peca = ch.d.peca ?? "medio") => {
    if (!int(nivel, 1, MAX_LEVEL) || !int(arma, 0, armasDe(ch.d.cls).length - 1) || !VIDAS.includes(peca as Vida)) return nao("");
    W.stopChan(), (W.buffs = []), (W.cds = {});
    return noNivel(ch, nivel, arma, peca as Vida), { ok: true };
  },
  testeSolta: ({ W, ch }, id, nivel, n) => {
    if (typeof id !== "string" || !Object.prototype.hasOwnProperty.call(MONSTERS, id) || !int(nivel, 1, 100) || !int(n, 1, 10)) return nao("");
    if (W.me.dead) return nao("Levante primeiro.");
    const t = MONSTERS[id], quantos = t.boss ? 1 : n;
    if (meus(W, W.eu).length + quantos > MEUS) return nao("Você já tem inimigos demais. Limpe antes.");
    if (W.mobs.filter((m) => m.convocou !== undefined).length + quantos > TODOS) return nao("O campo está cheio. Espere os outros terminarem.");
    const ja = new Set(W.mobs), f = W.me.facing, longe = t.boss ? 7 : 5;
    W.place(id, nivel, Math.round(W.me.x + Math.sin(f) * longe), Math.round(W.me.z + Math.cos(f) * longe), quantos);
    const novos = W.mobs.filter((m) => !ja.has(m)); for (const m of novos) m.convocou = W.eu;
    void ch; return novos.length ? { ok: true } : nao("Não coube aqui. Vá pra um lugar mais aberto.");
  },
  testeLimpa: ({ W }) => (limpa(W, W.eu), { ok: true }),
  testeCampo: ({ W }) => (W.me.dead ? nao("Levante primeiro.") : (W.moveTo(...PROVA_AT), { ok: true })),
  testeCura: ({ W, ch }) => { if (W.me.dead) return nao("Levante primeiro."); (ch.d.hp = ch.stats.hpMax), ch.impeto || (ch.d.mp = ch.stats.mpMax), (W.cds = {}); return { ok: true }; },
};
for (const [k, f] of Object.entries(DE_TESTE)) DE_TESTE[k] = (q, ...a) => (TESTE.ligado ? f(q, ...a) : nao(""));

import type { Postura } from "../data/mecanicas";
import type { Banca } from "../social/tipos";
import type { CharEvent, CharacterData } from "../character";
import type { MonsterTpl } from "../data/monsters";
import { comVer } from "../data/versoes";
import type { MState } from "../monsterAI";
import type { Ponto, PontoVisto } from "../coleta";
import type { ItemInstance } from "../types";
import type { Corpse, Ev, Mob, TileWorld } from "../tiles";
import { parteDe, temSaque } from "../tiles";

// A FOTO: o que o servidor conta da luta pro jogo de cada um, dez vezes por segundo. Cada coisa só viaja quando muda. O jogo desenha a partir disto e dos
// mesmos eventos (`Ev`) que a regra sempre soltou; onde o evento aponta pra um monstro, um corpo ou um ponto de coleta, viaja o número dele.
export const ESTADOS: MState[] = ["idle", "wander", "chase", "windup", "strike", "charge", "recover", "hit", "air", "down", "return", "dead"];
const DO_SIM = ["act", "actN", "vez", "corta", "prep", "onda", "gap", "tom", "cast", "hold", "phase", "hide", "shut", "grow", "rage"] as const;
const TEMPOS = ["stun", "slowT", "rootT", "weakT", "markT", "dullT", "tauntT", "muteT", "lureT"] as const; // o desenho só quer saber se está valendo
export type Jeito = Record<string, unknown>;
export interface Bicho { id: number; de: string; v?: number; dif?: Partial<MonsterTpl>; nv: number; max: number; casa: [number, number]; quem?: string } // v: a versão da espécie (versoes.ts) · quem: é o vulto deste jogador (pvp.ts)
// número, quadrado, segundos do passo, vida, rumo, estado, há quanto tempo está nele, e o jeito (só quando muda)
export type PassoBicho = [id: number, x: number, z: number, dur: number, hp: number, lado: number, estado: number, t: number, jeito?: Jeito];
export interface Corpo { id: number; m: number; nome: string; x: number; z: number; ouro: number; itens: ItemInstance[]; meu: boolean; pele: number; grau?: Ponto["tier"]; chao?: 1; dono?: string; b?: Bicho } // b: de que bicho é, pra quem chegou depois de ele cair. dono: de quem é, quando não é sua
export interface Quadro {
  chega?: Bicho[]; p?: PassoBicho[]; some?: number[]; // monstros à vista
  ev?: Ev[]; // o que aconteceu perto
  eu?: Record<string, unknown>; // o seu lado da luta: alvo, recargas, reforços, males
  d?: Partial<CharacterData>; // o personagem: vida, experiência, mochila…
  corpos?: Corpo[];
  pontos?: PontoVisto[]; // de coleta, à vista
  ch?: CharEvent[]; // subiu de nível, pegou item, ganhou ouro
  h?: number; // a hora do servidor, em segundos: os prazos (`eu`) vêm contados por ela
  poe?: [epoca: number, x: number, z: number, seg: number]; // o servidor mudou você de lugar (empurrão, salto, escada) ou não aceitou um passo
}
// o que o jogador quer fazer. O passo vai separado (`pisa`)
export type Quer =
  | { k: "alvo"; id: number | null; so?: boolean } | { k: "manso"; v: boolean } | { k: "postura"; p: Postura } | { k: "cast"; id: string; x?: number; z?: number } | { k: "para" } | { k: "pocao"; id: string } | { k: "monta" } | { k: "apeia" }
  | { k: "pega"; c: number; q: string } | { k: "colhe"; p: number; corpo?: boolean } | { k: "acorda" } | { k: "levanta" } | { k: "amigo"; id: string | null }
  | { k: "tudo" }; // o lugar está montado na minha tela: conta tudo de novo, e daqui pra frente o mundo me vê

const r2 = (n: number) => Math.round(n * 100) / 100;
// o que este bicho tem de diferente do modelo (líder do lugar, espelho da sua classe, quem mudou de forma)
function diferenca(t: MonsterTpl): Partial<MonsterTpl> | undefined {
  const b = comVer(t.id, t.ver) as unknown as Record<string, unknown> | undefined, o: Record<string, unknown> = {};
  if ((b as unknown) === t) return undefined;
  for (const [k, v] of Object.entries(t)) if (k !== "drops" && JSON.stringify(v) !== JSON.stringify(b?.[k])) o[k] = v;
  return Object.keys(o).length ? (o as Partial<MonsterTpl>) : undefined;
}
export const bicho = (m: Mob): Bicho => ({ ...(m.gente && { quem: m.gente.eu }), id: m.id, de: m.sim.tpl.id, ...(m.sim.tpl.ver && { v: m.sim.tpl.ver }), dif: diferenca(m.sim.tpl), nv: m.sim.level, max: m.sim.stats.hpMax, casa: m.home });
export function jeito(m: Mob): Jeito {
  const o: Jeito = {}, s = m.sim as unknown as Record<string, unknown>, q = m as unknown as Record<string, number>;
  for (const k of DO_SIM) if (s[k]) o[k] = typeof s[k] === "number" ? r2(s[k] as number) : s[k];
  let b = "";
  for (const k of TEMPOS) b += q[k] > 0 ? "1" : "0";
  if (b.includes("1")) o.mal = b;
  if (m.angry) o.bravo = m.dono?.eu ?? "";
  if (m.brecha) o.brecha = m.brecha;
  if (m.elem) o.elem = m.elem;
  if (m.sinais?.length) o.sinais = m.sinais.map((q) => [q.id, q.n ?? 0]);
  if (m.dots.length) o.dots = m.dots.map((d) => d.tint);
  if (m.under) o.under = 1;
  if (m.rush) o.rush = 1;
  return o;
}
export const passoBicho = (m: Mob, j?: Jeito): PassoBicho => { const p: PassoBicho = [m.id, m.x, m.z, r2(m.dur), Math.ceil(m.sim.hp), r2(m.facing), ESTADOS.indexOf(m.sim.state), r2(m.sim.t)]; if (j) p.push(j); return p; };
export function poeJeito(m: Mob, j: Jeito, eu: string) {
  const s = m.sim as unknown as Record<string, unknown>, q = m as unknown as Record<string, unknown>;
  for (const k of DO_SIM) s[k] = j[k];
  TEMPOS.forEach((k, i) => (q[k] = (j.mal as string | undefined)?.[i] === "1" ? 1 : 0));
  (m.angry = j.bravo !== undefined), (m.foco = j.bravo && j.bravo !== eu ? ({ id: j.bravo } as never) : null);
  (m.brecha = j.brecha as number | undefined), (m.elem = j.elem as never), (m.sinais = (j.sinais as [string, number][] | undefined)?.map(([id, n]) => ({ id: id as never, n, t: 1, v: 0, de: "" }))), (m.dots = ((j.dots as string[] | undefined) ?? []).map((tint) => ({ t: 1, tick: 1, power: 0, tint })));
  (m.under = !!j.under), (m.rush = !!j.rush);
}
// cada um só recebe o que é dele: o que há na sacolinha dos outros nem sai do servidor
export function corpo(c: Corpse, eu: string, nome: (id: string) => string | undefined = () => undefined): Corpo {
  const s = parteDe(c, eu), o: Corpo = { id: c.id, m: c.mob.id, nome: c.name, x: c.x, z: c.z, ouro: s?.gold ?? 0, itens: s?.items ?? [], meu: !!s, pele: c.pele ?? 0 };
  if (c.pele && c.couro) o.grau = c.couro.tier;
  if (c.chao) return (o.chao = 1), !s && (o.dono = nome(c.de![0]) ?? "outro jogador"), o;
  if (temSaque(c)) o.b = bicho(c.mob);
  if (!s && temSaque(c)) o.dono = nome(c.partes ? [...c.partes.keys()][0] : c.de![0]) ?? "outro jogador";
  return o;
}
// eventos: monstro, corpo e ponto viram número na ida e voltam a ser coisa na volta
export function vaiEv(e: Ev): Ev {
  const o = { ...e } as Record<string, unknown>;
  if (o.mob) o.mob = { $m: (o.mob as Mob).id };
  if (o.corpse) { const c = o.corpse as Corpse; o.corpse = { $c: { id: c.id, name: c.name, x: c.x, z: c.z, gold: c.gold, items: c.items } }; }
  if (o.ponto) { const p = o.ponto as { id: number; of: string; x: number; z: number }; o.ponto = { $p: p.id, of: p.of, x: p.x, z: p.z }; }
  return o as unknown as Ev;
}
export function voltaEv(e: Ev, W: TileWorld): Ev | null {
  if (e.k === "deoutro" && e.e && !voltaEv(e.e, W)) return null;
  const o = e as unknown as Record<string, unknown>;
  if (o.mob) { const id = (o.mob as { $m: number }).$m, m = W.mobs.find((q) => q.id === id) ?? W.corpses.find((c) => c.mob.id === id)?.mob; if (!m) return null; o.mob = m; }
  if (o.corpse) { const c = (o.corpse as { $c: Corpse }).$c; o.corpse = W.corpses.find((q) => q.id === c.id) ?? { ...c, t: 60 }; }
  if (o.ponto) { const id = (o.ponto as { $p: number }).$p; o.ponto = W.jaz.pontos.find((q) => q.id === id) ?? o.ponto; }
  return e;
}
// só dado: tira função, referência e o que não muda. Serve pra mecânica de cada classe
export const soDados = (x: object) => { const o: Record<string, unknown> = {}; for (const [k, v] of Object.entries(x)) if (v === null || ["number", "string", "boolean"].includes(typeof v) || Array.isArray(v)) o[k] = typeof v === "number" ? r2(v) : v; return o; };
export type { Banca };

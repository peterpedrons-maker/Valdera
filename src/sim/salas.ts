import { FLOORS, floorAt, type Floor } from "./data/caves";
import type { Sala, Tranca } from "./data/mina";
import { hoje } from "./character";
import { premioDaMasmorra } from "./loot";
import { passaMetades } from "./metades";
import { tpl } from "./data/items";
import { cheb, key, type Arena, type Mob } from "./tiles";

// SALAS DA MASMORRA DE GRUPO (MASMORRAS-GRUPO.md). Só na cópia de um grupo (Arena isolada).
//   - cada sala tem os seus inimigos. Caíram todos, o portão dela sobe e o grupo segue;
//   - portão fechado é parede pra todo mundo: gente, monstro e golpe (`Arena.fechado`, que o mapa de cada um consulta);
//   - caiu o último chefe, o portal de volta se acende (`Arena.saida`);
//   - cada um que está lá dentro ganha o prêmio do fim, uma vez por dia por masmorra (`premia`);
//   - chefe com `pulso` machuca o grupo inteiro de tempos em tempos, e disso não se foge: é o trabalho de quem cura.
export interface SalaViva { s: Sala; f: Floor; limpa: boolean }
export interface TrancaViva { t: Tranca; f: Floor; aberta: boolean; falta: number }
export const chaveTranca = (f: Floor, t: Tranca) => `${f.id}/${t.id}`;
export const chaveSala = (f: Floor, s: Sala) => `${f.id}/${s.id}`;
const quadros = (f: Floor, [a, b, c, d]: [number, number, number, number]) => { const l: [number, number][] = []; for (let z = b; z <= d; z++) for (let x = a; x <= c; x++) l.push([f.ox + x, f.oz + z]); return l; };
export const portaoDe = (f: Floor, s: Sala) => (s.portao ? quadros(f, s.portao) : []);
const dentro = (v: SalaViva, x: number, z: number) => { const [a, b, c, d] = v.s.area, X = x - v.f.ox, Z = z - v.f.oz; return X >= a && X <= c && Z >= b && Z <= d; };
export const daSala = (v: SalaViva, m: Mob) => dentro(v, m.home[0], m.home[1]);

export function comecaSalas(A: Arena, andares: Floor[]) {
  A.salas = andares.flatMap((f) => (f.salas ?? []).map((s) => ({ s, f, limpa: false })));
  for (const v of A.salas) for (const q of portaoDe(v.f, v.s)) A.fechado.add(key(...q));
  A.trancas = andares.flatMap((f) => (f.trancas ?? []).map((t) => ({ t, f, aberta: false, falta: t.demora })));
  for (const v of A.trancas) for (const q of quadros(v.f, v.t.area)) A.fechado.add(key(...q));
}
// a primeira vitória do dia. Mochila cheia: a peça cai aos pés do dono
function premia(A: Arena, v: SalaViva) {
  const id = `fim:${v.f.name}`;
  for (const W of A.jogadores) {
    const d = W.ch.d;
    if (d.dia?.[id] === hoje()) { W.events.push({ k: "log", text: "O prêmio de vitória desta masmorra você já ganhou hoje. Amanhã tem outro.", color: "#cfc4a8" }); continue; }
    (d.dia ??= {})[id] = hoje();
    const it = premioDaMasmorra(v.f.levels[1], d.cls, d.level, W.rng, W.ch.uid()), nome = tpl(it.tpl).name;
    if (!W.ch.pickUp(it)) W.events.push({ k: "log", text: `Prêmio de vitória: ${nome}.`, color: "#ffd257" });
    else W.larga(it), W.events.push({ k: "log", text: `Prêmio de vitória: ${nome}. A mochila está cheia: ficou no chão, aos seus pés.`, color: "#ffd257" });
  }
}
const LONGE = 16;
export function passaSalas(A: Arena, dt: number) {
  A.respawns.length = 0; // na cópia, o que caiu fica caído
  for (const m of A.mobs) {
    const p = m.sim.tpl.t?.pulso;
    if (!p) continue;
    const [cada, forca] = (p.f ?? []).slice(0, m.sim.phase ?? 0).reverse().find(Boolean) ?? [p.cada, p.k];
    if (!m.angry || m.sim.state === "dead") { m.pulso = cada * 0.7; continue; } // recomeçou a luta, recomeça a conta
    if ((m.pulso = (m.pulso ?? cada * 0.7) - dt) > 0) continue;
    m.pulso = cada;
    for (const W of A.jogadores) {
      if (W.me.dead || cheb(W.me.x, W.me.z, m.x, m.z) > LONGE) continue;
      // parte da vida de cada um, e não do ataque dele: quem veio muito acima do nível quase não sente
      const k = forca * Math.min(1, (m.sim.level + 1) / W.ch.d.level) ** 2;
      W.events.push({ k: "abalo", id: m.id, nome: p.nome, c: p.c });
      W.castigo(Math.max(1, Math.round(W.ch.stats.hpMax * k)), m, false);
    }
  }
  passaMetades(A, dt);
  if ((A.tSala -= dt) > 0) return;
  A.tSala = 0.25;
  for (const v of A.salas) {
    if (v.limpa || A.mobs.some((m) => m.sim.state !== "dead" && daSala(v, m))) continue;
    v.limpa = true;
    for (const q of portaoDe(v.f, v.s)) A.fechado.delete(key(...q));
    if (v.s.fim) (A.saida = [v.f.ox + v.s.fim[0], v.f.oz + v.s.fim[1]]), premia(A, v);
    for (const W of A.jogadores) W.events.push({ k: "portao", id: chaveSala(v.f, v.s), nome: v.s.nome, fim: !!v.s.fim });
  }
  for (const v of A.trancas) {
    if (v.aberta || !v.t.precisa.every((id) => A.salas.some((q) => q.f === v.f && q.s.id === id && q.limpa)) || (v.falta -= 0.25) > 0) continue;
    v.aberta = true;
    for (const q of quadros(v.f, v.t.area)) A.fechado.delete(key(...q));
    for (const W of A.jogadores) W.events.push({ k: "portao", id: chaveTranca(v.f, v.t), nome: "", fim: false });
  }
}
// ---- o lado da tela: o servidor diz quais salas estão limpas, e daí saem os mesmos quadrados fechados
export interface Masmorra { nome: string; limpas: string[]; saida: [number, number] | null }
// o que já abriu numa cópia: salas limpas e trancas abertas, na mesma lista
export const abertas = (A: Arena) => [...A.salas.filter((v) => v.limpa).map((v) => chaveSala(v.f, v.s)), ...A.trancas.filter((v) => v.aberta).map((v) => chaveTranca(v.f, v.t))];
export function fechados(m: Masmorra | null): Set<number> {
  const l = new Set<number>();
  if (m) for (const f of FLOORS) if (f.name === m.nome) for (const s of f.salas ?? []) if (!m.limpas.includes(chaveSala(f, s))) for (const q of portaoDe(f, s)) l.add(key(...q));
  if (m) for (const f of FLOORS) if (f.name === m.nome) for (const t of f.trancas ?? []) if (!m.limpas.includes(chaveTranca(f, t))) for (const q of quadros(f, t.area)) l.add(key(...q));
  return l;
}
// a sala em que se está, pra barra de cima contar o que falta
export const salaEm = (A: Arena, x: number, z: number) => (floorAt(x, z) < 0 ? null : A.salas.find((v) => dentro(v, x, z)) ?? null);

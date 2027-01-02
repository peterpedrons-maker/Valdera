import { FLOORS, floorAt, type Floor } from "./data/caves";
import type { Sala } from "./data/mina";
import { hoje } from "./character";
import { premioDaMasmorra } from "./loot";
import { tpl } from "./data/items";
import { cheb, key, type Arena, type Mob } from "./tiles";

// SALAS DA MASMORRA DE GRUPO (MASMORRAS-GRUPO.md). Só na cópia de um grupo (Arena isolada).
//   - cada sala tem os seus inimigos. Caíram todos, o portão dela sobe e o grupo segue;
//   - portão fechado é parede pra todo mundo: gente, monstro e golpe (`Arena.fechado`, que o mapa de cada um consulta);
//   - caiu o último chefe, o portal de volta se acende (`Arena.saida`);
//   - cada um que está lá dentro ganha o prêmio do fim, uma vez por dia por masmorra (`premia`);
//   - chefe com `pulso` machuca o grupo inteiro de tempos em tempos, e disso não se foge: é o trabalho de quem cura.
export interface SalaViva { s: Sala; f: Floor; limpa: boolean }
export const chaveSala = (f: Floor, s: Sala) => `${f.id}/${s.id}`;
const quadros = (f: Floor, [a, b, c, d]: [number, number, number, number]) => { const l: [number, number][] = []; for (let z = b; z <= d; z++) for (let x = a; x <= c; x++) l.push([f.ox + x, f.oz + z]); return l; };
export const portaoDe = (f: Floor, s: Sala) => (s.portao ? quadros(f, s.portao) : []);
const dentro = (v: SalaViva, x: number, z: number) => { const [a, b, c, d] = v.s.area, X = x - v.f.ox, Z = z - v.f.oz; return X >= a && X <= c && Z >= b && Z <= d; };
export const daSala = (v: SalaViva, m: Mob) => dentro(v, m.home[0], m.home[1]);

export function comecaSalas(A: Arena, andares: Floor[]) {
  A.salas = andares.flatMap((f) => (f.salas ?? []).map((s) => ({ s, f, limpa: false })));
  for (const v of A.salas) for (const q of portaoDe(v.f, v.s)) A.fechado.add(key(...q));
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
// chefe de grupo solto no mundo: passados estes segundos de luta ele perde a paciência, e o golpe que pega todos vem dobrado, de 3 em 3 segundos. Dois não levam a noite inteira
const PACIENCIA = 660;
export function passaPulso(A: Arena, m: Mob, dt: number) {
  const p = m.sim.tpl.t?.pulso;
  if (!p) return;
  if (!m.angry || m.sim.state === "dead") return void ((m.pulso = p.cada * 0.7), (m.lutaT = 0)); // recomeçou a luta, recomeça a conta
  const furia = !!m.sim.tpl.deGrupo && (m.lutaT = (m.lutaT ?? 0) + dt) > PACIENCIA;
  if ((m.pulso = (m.pulso ?? p.cada * 0.7) - dt) > 0) return;
  m.pulso = furia ? 3 : p.cada;
  for (const W of A.jogadores) {
    if (W.me.dead || cheb(W.me.x, W.me.z, m.x, m.z) > LONGE || (!A.isolada && W.combatT <= 0)) continue; // no mundo aberto, só quem está na luta
    // parte da vida de cada um, e não do ataque dele: quem veio muito acima do nível quase não sente
    const k = p.k * (furia ? 2 : 1) * Math.min(1, (m.sim.level + 1) / W.ch.d.level) ** 2;
    W.events.push({ k: "abalo", id: m.id, nome: p.nome, c: p.c });
    W.castigo(Math.max(1, Math.round(W.ch.stats.hpMax * k)), m, false);
  }
}
export function passaSalas(A: Arena, dt: number) {
  A.respawns.length = 0; // na cópia, o que caiu fica caído
  for (const m of A.mobs) passaPulso(A, m, dt);
  if ((A.tSala -= dt) > 0) return;
  A.tSala = 0.25;
  for (const v of A.salas) {
    if (v.limpa || A.mobs.some((m) => m.sim.state !== "dead" && daSala(v, m))) continue;
    v.limpa = true;
    for (const q of portaoDe(v.f, v.s)) A.fechado.delete(key(...q));
    if (v.s.fim) (A.saida = [v.f.ox + v.s.fim[0], v.f.oz + v.s.fim[1]]), premia(A, v);
    for (const W of A.jogadores) W.events.push({ k: "portao", id: chaveSala(v.f, v.s), nome: v.s.nome, fim: !!v.s.fim });
  }
}
// ---- o lado da tela: o servidor diz quais salas estão limpas, e daí saem os mesmos quadrados fechados
export interface Masmorra { nome: string; limpas: string[]; saida: [number, number] | null }
export function fechados(m: Masmorra | null): Set<number> {
  const l = new Set<number>();
  if (m) for (const f of FLOORS) if (f.name === m.nome) for (const s of f.salas ?? []) if (!m.limpas.includes(chaveSala(f, s))) for (const q of portaoDe(f, s)) l.add(key(...q));
  return l;
}
// a sala em que se está, pra barra de cima contar o que falta
export const salaEm = (A: Arena, x: number, z: number) => (floorAt(x, z) < 0 ? null : A.salas.find((v) => dentro(v, x, z)) ?? null);

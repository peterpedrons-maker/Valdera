import type { Rng } from "./rng";
import type { MonsterSim } from "./monsterAI";
import type { Fx } from "./data/monsters";
import type { Mob, TileWorld } from "./tiles";
import { NV_FACCAO, cacado } from "./faccoes";
import { emPaz, regraDoMapa } from "./regra-mapa";
export { REGRA_MAPA, REGRA_TEXTO, regraAqui, type RegraPvp } from "./regra-mapa";

// GENTE CONTRA GENTE (PVP.md). Toda habilidade do jogo mira num monstro. Aqui cada jogador ganha um VULTO: um "monstro" que é ele mesmo, lido ao vivo (lugar,
// vida, defesa), e que só aparece como alvo pra quem é rival dele. Assim as oito classes lutam entre si com as mesmas habilidades, sem uma segunda versão de
// cada uma. Quem é rival de quem é decidido num lugar só: `hostil`.
export const PVP = {
  dano: 0.4, // do dano que faria num monstro. Medido pra duelo do mesmo nível durar de 12 a 40 segundos (npm run arena)
  mira: 0.6, // da precisão. A de um jogador é feita pra acertar monstro, e sem isto todo golpe em gente acertava 98%: esquiva, couro e passiva de couro não valiam nada
  cura: 0.45, // a cura no meio da luta rende menos: senão quem se cura nunca cai
  // quanto cada classe tira de gente, no nível 20 e no 40 (entre os dois, no meio do caminho). Medido pra cada uma ganhar perto da metade nos dois
  classe: { paladino: [0.75, 0.56], clerigo: [1.22, 1.05], mago: [0.97, 1.29], cacador: [1.29, 1.37], barbaro: [1, 1.03], ladino: [1.24, 1.28], bardo: [1.63, 1.7], guerreiro: [0.86, 0.82] } as Record<string, [number, number]>,
  controle: 0.5, // atordoar, prender e atrasar duram a metade em gente, e depois vem a resistência de sempre
  conta: 3, // segundos de contagem antes de valer
  dura: 180, // depois disso é empate
  raio: 22, // saiu daqui, perdeu
  chama: 12, // a que distância se pode chamar pra um duelo
  fica: 0.3, // com quanto da vida quem perdeu continua de pé
};
export interface Duelo { a: TileWorld; b: TileWorld; x: number; z: number; conta: number; t: number }
export const forcaPvp = (cls: string, nv: number) => { const [a, b] = PVP.classe[cls]; return PVP.dano * (a + (b - a) * Math.min(1, Math.max(0, (nv - 20) / 20))); };
// ARENA (ARENA-PVP.md): dois times, rodadas, e ninguém perde nada. Quem marca a hora é o servidor (luta.ts); aqui está quem pode bater em quem e o que cada um leva pra dentro
export const DISPUTA = { conta: 5, entre: 4, dura: 120, vence: 2, rodadas: 5, fim: 7, espera: 30 }; // o teto do reforço (+6) está em character.ts
export interface Disputa { modo: "1v1" | "2v2"; times: [string[], string[]]; fase: "conta" | "luta" | "entre" | "fim"; t: number; rodada: number; placar: [number, number]; ultimo: -1 | 0 | 1 | null }
export const timeDe = (W: TileWorld): -1 | 0 | 1 => (!W.disputa ? -1 : W.disputa.times[0].includes(W.eu) ? 0 : 1);
const naDisputa = (a: TileWorld, b: TileWorld) => !!a.disputa && a.disputa === b.disputa && timeDe(a) !== timeDe(b);
export const rivalDe = (W: TileWorld): TileWorld | null => (W.duelo ? (W.duelo.a === W ? W.duelo.b : W.duelo.a) : null);
export const GUERRA = {
  briga: 8, // segundos em que ainda se está em briga com gente: cura menos, poção espera, e sair do jogo conta como cair
  reage: 10, // por tanto tempo quem apanhou pode devolver, mesmo que o outro corra pra cidade
  lembra: 60, // quem bateu de volta neste tempo "reagiu": derrubar não suja o nome
  chega: 10, // proteção de quem acaba de chegar, acordar ou pousar. Some se atacar
  levanta: 4, // e a de quem foi levantado no meio da luta
  vista: 40,
};
// ele bateu em mim faz pouco?
const bateuEmMim = (a: TileWorld, b: TileWorld, s: number) => a.time - (b.bateuEm.get(a.eu) ?? -1e9) < s;
export const reagiu = (caiu: TileWorld, quem: TileWorld) => bateuEmMim(quem, caiu, GUERRA.lembra);
const doOutroLado = (a: TileWorld, b: TileWorld) => { const p = a.ch.d.fac, q = b.ch.d.fac; return !!p && !!q && p !== q; };
// `a` pode bater em `b` fora de duelo? Mapa, zona de paz, lado, grupo, guilda, reputação e proteção de chegada
export function guerra(a: TileWorld, b: TileWorld): boolean {
  if (!a.A.comum || a.A !== b.A || b.protT > 0) return false;
  const regra = regraDoMapa(b.me.x, b.me.z);
  if (regra === "seguro" || regraDoMapa(a.me.x, a.me.z) === "seguro") return false;
  if (a.ch.d.level < NV_FACCAO || b.ch.d.level < NV_FACCAO) return false;
  if (a.companheiro(b) || (a.guildaId && a.guildaId === b.guildaId)) return false;
  const devolve = bateuEmMim(a, b, GUERRA.reage), procurado = cacado(b.ch.d.rep);
  if (devolve) return true;
  if (!procurado && (emPaz(b.me.x, b.me.z) || emPaz(a.me.x, a.me.z))) return false;
  return regra === "aberto" || doOutroLado(a, b) || (procurado && !!a.ch.d.fac);
}
export const emDuelo = (a: TileWorld, b: TileWorld) => !!a.duelo && a.duelo === b.duelo;
export const hostil = (a: TileWorld, b: TileWorld) => a !== b && !a.me.dead && !b.me.dead && (a.disputa || b.disputa ? naDisputa(a, b) && a.disputa!.fase === "luta" : emDuelo(a, b) ? a.duelo!.conta <= 0 : guerra(a, b));
// golpe em área pega quem é inimigo de fato: o outro lado, o procurado, quem está brigando com você ou quem você mirou. Quem só está passando num mapa aberto, não
export const naMira = (a: TileWorld, b: TileWorld) => emDuelo(a, b) || naDisputa(a, b) || doOutroLado(a, b) || cacado(b.ch.d.rep) || a.target?.gente === b || bateuEmMim(a, b, GUERRA.reage) || a.time - (a.bateuEm.get(b.eu) ?? -1e9) < GUERRA.reage;

let seq = 0;
export function vultoDe(W: TileWorld): Mob {
  const me = W.me, sim = { act: undefined } as unknown as MonsterSim & Record<string, unknown>, m = { id: -(++seq) - 2e6, gente: W, zone: -9, group: -9 - seq, wait: 0, repath: 9, path: [], cd: 9, angry: true, hurtT: 0, slam: 9, spec: 9, busy: 0, rush: false, away: 0, called: true, weakT: 0, weakV: 0, dots: [], markT: 0, markV: 0, dullT: 0, dullV: 0, tauntT: 0, muteT: 0, lureT: 0, sim } as unknown as Mob;
  const le = (o: object, k: string, get: () => unknown, set: (v: never) => void = () => {}) => Object.defineProperty(o, k, { get, set, enumerable: true, configurable: true });
  for (const k of ["x", "z", "fx", "fz", "t", "dur", "facing", "pos"] as const) le(m, k, () => me[k]);
  le(m, "home", () => [me.x, me.z]);
  // o que se faz com o monstro (atordoar, prender, atrasar) cai no jogador, pela metade e com a resistência dele
  const cai = (fx: (n: number) => Fx) => (n: never) => { if ((n as number) > 0) W.sofre(m, fx((n as number) * PVP.controle)); };
  le(m, "stun", () => W.st.stun ?? 0, cai((n) => ({ stun: n }) as Fx));
  le(m, "rootT", () => W.st.root ?? 0, cai((n) => ({ root: n }) as Fx));
  le(m, "slowT", () => W.slowT, cai((n) => ({ slow: n }) as Fx));
  le(sim, "hp", () => W.ch.d.hp);
  le(sim, "level", () => W.ch.d.level);
  le(sim, "state", () => (me.dead ? "dead" : "chase"));
  le(sim, "hide", () => (W.escondido ? 1 : undefined));
  le(sim, "facing", () => me.facing), le(sim, "pos", () => me.pos);
  le(sim, "stats", () => { const s = W.ch.stats; return { hpMax: s.hpMax, atk: Math.max(s.atk, s.matk), def: s.def, eva: s.eva, acc: s.acc, corte: s.corte, xp: 0, block: W.bloqueio }; }); // `block`: escudo segura golpe de gente também
  le(sim, "tpl", () => ({ id: "jogador", name: W.ch.d.name, cls: W.ch.d.cls, levels: [1, 1], scale: 1, power: 1, speed: 0, behavior: "calm", drops: {} }));
  sim.t = 0, sim.deadT = 0;
  return m;
}
// o que corre com o tempo no vulto: marca, guarda quebrada, brecha, veneno. `dono`: quem está lutando com ele
export function passaVulto(m: Mob, dono: TileWorld | null, dt: number, bate: (power: number) => void) {
  for (const k of ["weakT", "markT", "dullT", "muteT", "reageT", "elemT", "hurtT", "brechaT", "costasT"] as const) { const q = m as unknown as Record<string, number>; if (q[k] > 0) q[k] = Math.max(0, q[k] - dt); }
  if (m.brecha && !(m.brechaT! > 0)) m.brecha = 0;
  if (!((m.elemT ?? 0) > 0)) m.elem = undefined;
  if (m.sinais) m.sinais = m.sinais.filter((q) => (q.t -= dt) > 0);
  for (const d of m.dots) { d.t -= dt; if ((d.tick -= dt) <= 0) (d.tick += 1), dono && bate(d.power); }
  m.dots = m.dots.filter((d) => d.t > 0);
}
export const limpa = (m: Mob) => { m.dots = [], (m.markT = m.weakT = m.dullT = 0), (m.brecha = 0), (m.elem = undefined), (m.sinais = undefined); };
export type { Rng };

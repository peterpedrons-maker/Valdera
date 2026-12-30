import type { Rng } from "./rng";
import type { MonsterSim } from "./monsterAI";
import type { Fx } from "./data/monsters";
import type { Mob, TileWorld } from "./tiles";
import type { Mapa } from "./data/passagens";

// GENTE CONTRA GENTE (PVP.md). Toda habilidade do jogo mira num monstro. Aqui cada jogador ganha um VULTO: um "monstro" que é ele mesmo, lido ao vivo (lugar,
// vida, defesa), e que só aparece como alvo pra quem é rival dele. Assim as oito classes lutam entre si com as mesmas habilidades, sem uma segunda versão de
// cada uma. Quem é rival de quem é decidido num lugar só: `hostil`.
export const PVP = {
  dano: 0.4, // do dano que faria num monstro. Medido pra duelo do mesmo nível durar de 12 a 40 segundos (npm run arena)
  mira: 0.6, // da precisão. A de um jogador é feita pra acertar monstro, e sem isto todo golpe em gente acertava 98%: esquiva, couro e passiva de couro não valiam nada
  cura: 0.45, // a cura no meio da luta rende menos: senão quem se cura nunca cai
  // quanto cada classe tira de gente, no nível 20 e no 40 (entre os dois, no meio do caminho). Medido pra cada uma ganhar perto da metade nos dois
  classe: { paladino: [0.73, 0.55], clerigo: [1.1, 0.86], mago: [1.09, 1.41], cacador: [1.34, 1.43], barbaro: [0.98, 1.05], ladino: [1.4, 1.45], bardo: [1.62, 1.74], guerreiro: [0.81, 0.82] } as Record<string, [number, number]>,
  controle: 0.5, // atordoar, prender e atrasar duram a metade em gente, e depois vem a resistência de sempre
  conta: 3, // segundos de contagem antes de valer
  dura: 180, // depois disso é empate
  raio: 22, // saiu daqui, perdeu
  chama: 12, // a que distância se pode chamar pra um duelo
  fica: 0.3, // com quanto da vida quem perdeu continua de pé
};
// ------------------------------------------------------------------ a regra de cada mapa (PVP.md, "Mapas"). Quem chega vê na hora, e o selo fica na tela.
// Hoje tudo é seguro. Quando as facções entrarem, é só trocar aqui: a placa, o selo, a cor no mapa e o som já existem pros três casos.
export type RegraPvp = "seguro" | "disputado" | "aberto";
export const REGRA_MAPA: Record<Mapa, RegraPvp> = { vale: "seguro", estrada: "seguro", morro: "seguro", baixada: "seguro", breu: "seguro", brejo: "seguro", altamonte: "seguro", ferrovale: "seguro", floresta: "seguro", salinas: "seguro", passo: "seguro", garganta: "seguro" };
export const REGRA_TEXTO: Record<RegraPvp, { nome: string; diz: string; cor: string }> = {
  seguro: { nome: "Área segura", diz: "Ninguém pode atacar você aqui. Só duelo, se os dois quiserem.", cor: "#8fe07a" },
  disputado: { nome: "Território disputado", diz: "A facção inimiga pode atacar você a qualquer hora.", cor: "#ffb03a" },
  aberto: { nome: "PvP aberto", diz: "Qualquer jogador pode atacar você, menos o seu grupo e a sua guilda.", cor: "#ff4a3a" },
};
export interface Duelo { a: TileWorld; b: TileWorld; x: number; z: number; conta: number; t: number }
export const forcaPvp = (cls: string, nv: number) => { const [a, b] = PVP.classe[cls]; return PVP.dano * (a + (b - a) * Math.min(1, Math.max(0, (nv - 20) / 20))); };
export const rivalDe = (W: TileWorld): TileWorld | null => (W.duelo ? (W.duelo.a === W ? W.duelo.b : W.duelo.a) : null);
// as facções entram aqui: dois jogadores de lados opostos, num mapa de PK aberto, também são hostis
export const hostil = (a: TileWorld, b: TileWorld) => a !== b && !a.me.dead && !b.me.dead && !!a.duelo && a.duelo === b.duelo && a.duelo.conta <= 0;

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
  le(sim, "stats", () => { const s = W.ch.stats; return { hpMax: s.hpMax, atk: Math.max(s.atk, s.matk), def: s.def, eva: s.eva, acc: s.acc, xp: 0, block: W.bloqueio }; }); // `block`: escudo segura golpe de gente também
  le(sim, "tpl", () => ({ id: "jogador", name: W.ch.d.name, cls: W.ch.d.cls, levels: [1, 1], scale: 1, power: 1, speed: 0, behavior: "calm", drops: {} }));
  sim.t = 0, sim.deadT = 0;
  return m;
}
// o que corre com o tempo no vulto: marca, guarda quebrada, brecha, veneno. `dono`: quem está lutando com ele
export function passaVulto(m: Mob, dono: TileWorld | null, dt: number, bate: (power: number) => void) {
  for (const k of ["weakT", "markT", "dullT", "muteT", "reageT", "elemT", "hurtT", "brechaT", "costasT"] as const) { const q = m as unknown as Record<string, number>; if (q[k] > 0) q[k] = Math.max(0, q[k] - dt); }
  if (m.brecha && !(m.brechaT! > 0)) m.brecha = 0;
  if (!((m.elemT ?? 0) > 0)) m.elem = undefined;
  for (const d of m.dots) { d.t -= dt; if ((d.tick -= dt) <= 0) (d.tick += 1), dono && bate(d.power); }
  m.dots = m.dots.filter((d) => d.t > 0);
}
export const limpa = (m: Mob) => { m.dots = [], (m.markT = m.weakT = m.dullT = 0), (m.brecha = 0), (m.elem = undefined); };
export type { Rng };

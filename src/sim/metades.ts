import { faixa } from "./formas";
import { MONSTERS, type Move } from "./data/monsters";
import { type Arena, type Mob, type TileWorld } from "./tiles";

// CHEFE EM DUAS PARTES (As Duas Metades, da Fundição). Uma vida só, dividida: bater numa é bater nas duas, então o dano em área não mata uma e deixa a outra.
//   etapa 1  cada uma luta por si
//   etapa 2  de tempos em tempos vão pras duas pontas da sala, o chão entre elas acende, e se fecham com tudo. Quem não saiu leva; e a batida deixa as duas tontas
//   etapa 3  a 40% da vida viram um corpo só (`par`, em Traits), que entra na luta com a vida que faltava
export interface ParVivo { t: number; passo: "luta" | "abre" | "fecha"; em: number; z: number; x0: number; x1: number }
export const JUNTA = 0.4, FECHA_S = 1.5, TONTA_S = 2.6, FORCA_FECHA = 1.7;
const FECHA: Move = { id: "fecha", name: "Fecha", s: "corredor", w: FECHA_S, p: FORCA_FECHA, v: "terra", c: "#ffb070", every: [13, 17], fx: { push: 2 } };
const vivo = (m: Mob) => m.sim.state !== "dead";

export function passaMetades(A: Arena, dt: number) {
  const l = A.mobs.filter((m) => m.sim.tpl.t?.par && vivo(m)), W = A.jogadores.find((j) => !j.me.dead) ?? A.jogadores[0];
  if (l.length !== 2 || !W) return void (A.par = null);
  const [a, b] = l.sort((p, q) => p.home[0] - q.home[0]), P = (A.par ??= { t: 9, passo: "luta", em: 0, z: 0, x0: 0, x1: 0 });
  // uma vida só, e um humor só
  const f = (a.sim.hp / a.sim.stats.hpMax + b.sim.hp / b.sim.stats.hpMax) / 2;
  for (const m of l) m.sim.hp = Math.max(1, Math.round(m.sim.stats.hpMax * f));
  if (a.angry !== b.angry) { const [q, z] = a.angry ? [a, b] : [b, a]; (z.angry = true), (z.dono = q.dono), (z.odio = new Map(q.odio)); }
  if (!a.angry) return void (A.par = null);
  if (f <= JUNTA && a.busy <= 0 && b.busy <= 0 && P.passo === "luta") return junta(A, W, a, b);
  if ((a.sim.phase ?? 0) < 1 || (b.sim.phase ?? 0) < 1) return;
  if (P.passo === "luta") {
    if ((P.t -= dt) > 0 || l.some((m) => m.busy > 0 || m.rush || m.t < 1 || m.stun > 0)) return;
    const s = A.salas.find((v) => a.home[0] - v.f.ox >= v.s.area[0] && a.home[0] - v.f.ox <= v.s.area[2] && a.home[1] - v.f.oz >= v.s.area[1] && a.home[1] - v.f.oz <= v.s.area[3]);
    if (!s) return;
    // a linha passa por quem elas perseguem; a esquerda vai pra esquerda
    const alvo = a.dono ?? W, z0 = Math.max(s.f.oz + s.s.area[1] + 2, Math.min(s.f.oz + s.s.area[3] - 2, alvo.me.z)), x0 = s.f.ox + s.s.area[0] + 1, x1 = s.f.ox + s.s.area[2] - 1;
    const z = [0, 1, -1, 2, -2, 3, -3].map((d) => z0 + d).find((q) => W.free(x0, q) && W.free(x1, q));
    if (z === undefined) return void (P.t = 1);
    (P.passo = "abre"), (P.em = 0.55), (P.z = z), (P.x0 = x0), (P.x1 = x1);
    for (const [m, x] of [[a, x0], [b, x1]] as [Mob, number][]) (m.path = []), (m.next = undefined), W.slide(m, x, z, 0.5), (m.hold = 0.55 + FECHA_S + 0.3), (m.calm = 0.55 + FECHA_S + 0.5), (m.sim.act = "fecha"), (m.sim.actN = (m.sim.actN ?? 0) + 1);
    return;
  }
  P.em -= dt;
  for (const m of l) (m.hold = Math.max(m.hold ?? 0, 0.2)), (m.calm = Math.max(m.calm ?? 0, 0.3)), (m.path = []);
  if (P.em > 0) return;
  if (P.passo === "abre") {
    const tiles: [number, number][] = []; for (let x = P.x0 + 1; x < P.x1; x++) for (const d of [-1, 0, 1]) if (!W.map.blocked(x, P.z + d)) tiles.push([x, P.z + d]);
    const formas = [faixa(P.x0, P.z, Math.PI / 2, P.x1 - P.x0 - 0.5, 1.45, 0.6)];
    for (const m of l) W.face(m, m === a ? P.x1 : P.x0, P.z);
    A.marks.push({ mob: a, tiles, formas, t: FECHA_S, kind: "onda", power: FORCA_FECHA, move: FECHA });
    W.events.push({ k: "mark", id: a.id, tiles, formas, t: FECHA_S, name: FECHA.name, color: FECHA.c!, move: FECHA });
    return void ((P.passo = "fecha"), (P.em = FECHA_S - 0.16));
  }
  // batem no meio. Se o meio está ocupado por gente (que está levando), param uma de cada lado
  const meio = Math.floor((P.x0 + P.x1) / 2), livre = (x: number, passo: number) => { for (let k = 0; k < 5; k++) if (W.free(x + k * passo, P.z)) return x + k * passo; return null; };
  const xa = livre(meio, -1), xb = livre(meio + 1, 1);
  if (xa !== null) W.slide(a, xa, P.z, 0.16); if (xb !== null) W.slide(b, xb, P.z, 0.16);
  for (const m of l) (m.stun = Math.max(m.stun, 0.2 + TONTA_S)), (m.hold = 0);
  // a tontura só pega depois de o golpe cair (atordoar corta o golpe)
  for (const q of A.marks) if (q.move === FECHA) q.mob = { ...a, stun: 0 } as Mob;
  (P.passo = "luta"), (P.t = W.rng.range(...FECHA.every) - 2);
}
function junta(A: Arena, W: TileWorld, a: Mob, b: Mob) {
  const id = a.sim.tpl.t!.par!, x = Math.round((a.x + b.x) / 2), z = Math.round((a.z + b.z) / 2), odio = new Map([...(a.odio ?? []), ...(b.odio ?? [])]), casa = a.home, dono = a.dono, antes = new Set(A.mobs);
  A.marks = A.marks.filter((q) => q.mob !== a && q.mob !== b);
  W.remove(a), W.remove(b), (A.par = null);
  let [px, pz] = [x, z]; for (let r = 0, ok = false; r < 9 && !ok; r++) for (let i = -r; i <= r && !ok; i++) for (let j = -r; j <= r && !ok; j++) if (Math.max(Math.abs(i), Math.abs(j)) === r && W.free(x + i, z + j)) (px = x + i), (pz = z + j), (ok = true);
  W.poe(id, MONSTERS[id].levels[0], px, pz);
  const m = A.mobs.find((q) => !antes.has(q));
  if (!m) return;
  (m.home = casa), (m.angry = true), (m.odio = odio), (m.dono = dono), (m.born = 0), (m.calm = 1.2), (m.hold = 1), (m.sim.act = "brado"), (m.sim.actN = (m.sim.actN ?? 0) + 1);
  for (const [k, n] of [...(a.deu ?? []), ...(b.deu ?? [])]) (m.deu ??= new Map()).set(k, (m.deu.get(k) ?? 0) + n);
  W.events.push({ k: "morph", id: m.id }, { k: "cry", id: m.id, text: "INTEIRO." }, { k: "boss", id: m.id });
}

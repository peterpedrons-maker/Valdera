import { apply, begin, quedas, REACAO } from "./bicho";
import { MEC_CHEFE, type MecDef } from "./data/mec-chefes";
import type { Move } from "./data/monsters";
import { disco, quadrados } from "./formas";
import { cheb, DIRS, type Mob, type TileWorld } from "./tiles";

// Fúria de chefe: quem faz o quê está em data/mec-chefes.ts, a regra pra criar outra em BESTIARIO.md. Três promessas:
//   1. é sempre luta: fugir de um ataque ou bater em alguma coisa. Nenhuma pede pra adivinhar, decorar, esperar ou ficar num lugar;
//   2. o chefe não para: as de sequência usam os golpes dele (`begin`, em bicho.ts), com o mesmo vermelho, a mesma pose e o mesmo som;
//   3. dá sempre pra escapar andando, e quem estava preso é solto antes de começar.
// As contas olham pra `W.gente(m)`: sozinho é só você; no servidor é todo mundo que está na briga.
export interface MecViva {
  m: Mob; d: MecDef; t: number; dur: number; vez: number;
  base: Move; // de onde vêm a pose, o efeito e a cor
  passo: number; // quantos golpes da sequência já saíram, ou quantas vezes alcançou
  em: number; // relógio até o próximo
  puxou: boolean; levou: number; // `levou`: quantas vezes já acertou você nesta fúria
  esc: number; escMax: number; // escudo
  raio: number; // bomba e redemoinho: alcance
  ids: number[]; // reforço: quem veio
  x: number; z: number; rumo: [number, number];
  gira: number; // redemoinho: em que ângulo ele está
}
export type Dica = { x: number; z: number } | "bate" | "ajuda" | null; // "ajuda": bata nos ajudantes
const VEL = 4.5, DIAG = 1.35; export const GIRA = 1.1 + REACAO; // GIRA: segundos até o redemoinho sair do lugar
const SEQ = new Set(["investida", "salto", "varre", "puxa"]);
// quanto pesa o erro nas que não são golpe comum: ensina no Vale, machuca feio na mina, derruba do Esconderijo em diante
const peso = (lv: number) => (lv < 15 ? 0.45 : lv < 20 ? 0.6 : lv < 23 ? 0.8 : 1);
export const dist = (ax: number, az: number, bx: number, bz: number) => Math.hypot(ax - bx, az - bz);

// quantos segundos leva andando até cada quadrado em volta
export function anda(W: TileWorld, x: number, z: number, R = 13): Map<string, number> {
  const d = new Map<string, number>([[`${x},${z}`, 0]]), q: [number, number, number][] = [[x, z, 0]];
  for (let i = 0; i < q.length; i++) {
    const [a, b, t] = q[i];
    if (t > (d.get(`${a},${b}`) ?? 9e9)) continue;
    for (const [i2, j2] of DIRS) {
      const c = a + i2, e = b + j2, n = t + (i2 && j2 ? DIAG : 1) / VEL;
      if (Math.abs(c - x) > R || Math.abs(e - z) > R || W.map.blocked(c, e) || (i2 && j2 && (W.map.blocked(a, e) || W.map.blocked(c, b))) || W.map.portal?.(c, e) || n >= (d.get(`${c},${e}`) ?? 9e9)) continue;
      d.set(`${c},${e}`, n), q.push([c, e, n]);
    }
  }
  return d;
}
const lista = (W: TileWorld, x: number, z: number, R = 13) => [...anda(W, x, z, R)].map(([k, t]) => [...k.split(",").map(Number), t] as [number, number, number]);

export function zeraMec(W: TileWorld, m: Mob) {
  m.mecFeita = undefined;
  if (W.mecDe(m)) W.A.mecs = W.A.mecs.filter((q) => q.v.m !== m);
}
// chamada a cada instante por `habits`: devolve true se ela já decidiu o que ele faz agora
export function mecanica(W: TileWorld, m: Mob, dt: number): boolean {
  const L = MEC_CHEFE[m.sim.tpl.id], v = W.mecMinha;
  if (!L) return false;
  if (v && v.m === m) return passa(W, v);
  if (v || W.mecDe(m) || !m.angry || m.busy > 0 || (m.hold ?? 0) > 0 || m.rush || m.t < 1 || W.me.dead || (m.sim.actN ?? 0) < 1 || (m.mecT = (m.mecT ?? 0) - dt) > 0) return false;
  const f = m.sim.hp / m.sim.stats.hpMax, feita = (m.mecFeita ??= new Set());
  for (const d of L) for (const [i, em] of d.em.entries()) {
    const k = `${d.nome}${i}`;
    if (feita.has(k) || f >= em || f <= 0.02) continue;
    // pulou dois degraus de uma vez: só o de baixo vale
    d.em.forEach((e, j) => e >= em && feita.add(`${d.nome}${j}`));
    if (comeca(W, m, d)) return true;
  }
  return false;
}
// de qual golpe dele saem a pose, o efeito e a cor
function modelo(m: Mob, d: MecDef): Move {
  const l = (m.sim.tpl.moves ?? []).flatMap((q) => { const o: Move[] = []; for (let k: Move | undefined = q; k; k = k.then) o.push(k); return o; });
  const acha = (f: (q: Move) => boolean) => l.find(f), q = d.golpe ? acha((q) => q.id === d.golpe) : d.k === "investida" ? acha((q) => q.go === "corre") : d.k === "salto" ? acha((q) => q.go === "pula") : d.k === "varre" ? acha((q) => q.s === "meia") ?? acha((q) => q.s === "arco") : d.k === "rastro" ? acha((q) => q.s === "chuva") : acha((q) => q.s === "volta");
  const { id, v, c } = q ?? l[0];
  // o que ele arremessa num golpe solto não serve pra sequência de corpo
  const limpo = d.k === "rastro" ? v : v?.split(" ").filter((k) => !/^(joga|rola|gancho|cai|voa):/.test(k)).join(" ") || "terra";
  return { id, v: limpo, c: c ?? d.c, s: "area", w: 0.8, p: 1.3, every: [9, 9] };
}
function comeca(W: TileWorld, m: Mob, d: MecDef): boolean {
  const me = W.me, v: MecViva = { m, d, t: 0, dur: 0, vez: 1, base: modelo(m, d), passo: 0, em: 0, puxou: false, levou: 0, esc: 0, escMax: 0, raio: 0, ids: [], x: m.x, z: m.z, rumo: [0, 0], gira: m.facing }, n = d.n ?? 3;
  switch (d.k) {
    case "investida": v.dur = n * (1.5 + REACAO) + 0.6; break;
    case "salto": v.dur = n * (1.45 + REACAO) + 0.6; break;
    case "varre": v.dur = n * (1.5 + REACAO) + 0.6; break;
    case "puxa": v.dur = n * (2 + REACAO) + 0.6; break;
    case "rastro": (v.dur = 7.5 + REACAO), (v.em = 0.9); break;
    case "redemoinho": (v.dur = GIRA + 6.5), (v.raio = Math.min(2.7, 1.5 + (m.sim.tpl.radius ?? 0.6))); break;
    case "bomba": (v.raio = 3), (v.dur = 5.2); break;
    case "escudo": (v.escMax = v.esc = m.sim.stats.hpMax * 0.042 * W.gente(m).length), (v.dur = 14); break;
    case "persegue": if (lista(W, m.x, m.z, 8).length <= 70) return false; v.dur = 15; break;
    case "reforco": {
      const [id, q] = d.chama!, antes = new Set(W.mobs.map((k) => k.id)), c = lista(W, m.x, m.z, 7).filter(([x, z]) => { const r = dist(x, z, m.x, m.z); return r >= 3.5 && r <= 6.5 && W.free(x, z); });
      for (let i = 0; i < q && c.length; i++) { const [x, z] = c[W.rng.int(0, c.length - 1)]; W.bring(m, id, 1, 0.35, [x, z]); }
      v.ids = W.mobs.filter((k) => !antes.has(k.id)).map((k) => k.id);
      if (!v.ids.length) return false;
      v.dur = 18, v.em = 1;
      break;
    }
  }
  // limpa a mesa: some todo vermelho dele, e o que prendia os pés
  W.marks = W.marks.filter((q) => q.mob !== m);
  m.next = undefined, m.busy = 0, m.hold = 0, m.stun = 0, m.path = [], (m.under = false), (m.sim.hide = false);
  for (const o of W.gente(m)) {
    for (const k of ["root", "stun", "slow", "confuse"] as const) delete o.st[k];
    o.slowT = 0;
    o.pools = o.pools.filter((p) => cheb(p.x, p.z, o.me.x, o.me.z) > 14);
  }
  W.mecBoss = v;
  (m.sim.vez = 0), (m.sim.tom = d.c);
  if (d.k === "redemoinho") (m.sim.act = v.base.id), (m.sim.actN = (m.sim.actN ?? 0) + 1), W.setState(m, "windup");
  W.face(m, me.x, me.z);
  W.events.push({ k: "apaga", id: m.id }, { k: "mecboss", id: m.id, d, fase: "comeca" });
  return true;
}
// o próximo golpe da sequência. Devolve false se daqui não dá: ele vem andando e batendo até dar
function lanca(W: TileWorld, v: MecViva): boolean {
  const { m, d, base } = v, me = W.me, r = cheb(m.x, m.z, me.x, me.z), prim = v.passo === 0;
  let q: Move;
  if (d.k === "investida") q = { ...base, s: "corredor", r: 9, w: prim ? 1.15 : 0.85, p: 2.5, go: "corre" };
  else if (d.k === "salto") q = { ...base, s: "area", r: 9, w: prim ? 1.15 : 0.9, p: 2.5, go: "pula" };
  else if (d.k === "varre") {
    // encosta antes: a varrida é grande, mas sai do corpo dele
    if (r > 2 && !v.puxou) {
      const to = DIRS.map(([a, b]) => [me.x + a, me.z + b] as [number, number]).filter(([x, z]) => W.free(x, z) && W.sees(m.x, m.z, x, z)).sort((a, b) => dist(...a, m.x, m.z) - dist(...b, m.x, m.z))[0];
      if (!to || r > 8) return false;
      W.face(m, me.x, me.z), W.slide(m, ...to, 0.1 + 0.06 * cheb(m.x, m.z, ...to)), (m.rush = true), (v.puxou = true);
      return true;
    }
    (v.puxou = false), (q = { ...base, s: "meia", r: 4, w: prim ? 1.4 : 1.25, p: 2.6 });
  } else {
    if (r >= 2 && !v.puxou) {
      if (r > 11 || !W.sees(m.x, m.z, me.x, me.z)) return false;
      W.face(m, me.x, me.z), apply(W, m, { pull: true } as never, 0), (v.puxou = true), (v.em = 0.24);
      W.events.push({ k: "mecboss", id: m.id, d, fase: "puxou", x: me.x, z: me.z });
      return true;
    }
    (v.puxou = false), (q = { ...base, s: "volta", r: 3, w: 1.25, p: 2.8 });
  }
  m.emenda = true;
  const l = quedas(W, m, q, cheb(m.x, m.z, me.x, me.z));
  if (l) begin(W, m, q, l);
  m.emenda = false;
  if (!l) return false;
  v.passo++;
  return true;
}
// escapou bem? Uma pancada em sequência longa não estraga
const limpo = (v: MecViva) => v.levou <= (SEQ.has(v.d.k) ? ((v.d.n ?? 3) >= 4 ? 1 : 0) : v.d.k === "rastro" ? 2 : 1);
// O relógio da fúria e o que ela faz por conta própria. Roda a cada instante, mesmo com ele no meio de um passo (TileWorld.update)
export function pulsa(W: TileWorld, dt: number) {
  const v = W.mecMinha;
  if (!v) return;
  const { d, m } = v, me = W.me;
  if (m.sim.state === "dead" || !W.mobs.includes(m) || me.dead || !m.angry) return fim(W, v, null);
  (v.t += dt), (v.em -= dt), (m.stun = 0), (m.calm = d.k === "escudo" ? Math.min(m.calm ?? 0, 0.2) : 1); // os golpes soltos dele esperam: agora é a fúria (atrás da guarda ele usa tudo)
  m.cd = SEQ.has(d.k) ? Math.max(m.cd, 0.4) : Math.min(m.cd, 0.55); // na sequência emenda um no outro, sem golpe comum no meio; nas outras bate mais depressa
  if (d.k === "rastro" && v.em <= 0 && v.t < v.dur - 0.8 - REACAO) {
    v.em = 0.5;
    for (const { me } of W.gente(m)) { // estoura embaixo de cada um que está na briga
      const formas = [disco(me.x, me.z, 1.3)], tiles = quadrados(formas, (x, z) => W.map.blocked(x, z)), move: Move = { ...v.base, solto: true, p: 1.1 };
      W.marks.push({ mob: m, tiles, formas, t: 0.82 + REACAO, kind: "onda", power: 1.1, move });
      W.events.push({ k: "mark", id: m.id, tiles, formas, t: 0.82 + REACAO, color: v.base.c ?? d.c, move });
    }
  } else if (d.k === "redemoinho") {
    v.gira += dt * (v.t < GIRA ? 4 + 10 * (v.t / GIRA) : 14);
    (m.facing = v.gira), (m.sim.facing = v.gira);
    const pega = v.t >= GIRA && v.em <= 0 ? W.gente(m).filter((o) => dist(o.me.pos.x, o.me.pos.z, m.pos.x, m.pos.z) <= v.raio + 0.1) : [];
    if (pega.length) (v.em = 0.45), v.levou++;
    for (const o of pega) W.events.push({ k: "mecboss", id: m.id, d, fase: "cortou", x: o.me.x, z: o.me.z }), castiga(o, v, 0.15);
  } else if (d.k === "reforco") {
    const vivos = W.mobs.filter((q) => v.ids.includes(q.id) && q.sim.state !== "dead" && q.sim.hp > 0).length, max = m.sim.stats.hpMax;
    v.passo = v.ids.length - vivos;
    if (!vivos) return fim(W, v, true);
    if (v.em <= 0) { const n = Math.round(Math.min(max - m.sim.hp, max * 0.004 * vivos)); (v.em = 1), (m.sim.hp += n), n > 0 && W.events.push({ k: "mend", id: m.id, n }); }
  } else if (d.k === "escudo" && v.esc <= 0) return fim(W, v, true);
}
// o que ELE faz agora
function passa(W: TileWorld, v: MecViva): boolean {
  const { d, m } = v, me = W.me;
  if (SEQ.has(d.k)) {
    if (v.t > v.dur + 9) return fim(W, v, limpo(v)), true; // você saiu do alcance e não voltou
    if (m.busy > 0 || m.rush || m.t < 1 || (m.hold ?? 0) > 0 || m.sim.state === "strike") return false;
    if (v.passo >= (d.n ?? 3)) return fim(W, v, limpo(v)), true;
    if (v.em > 0) return true;
    return lanca(W, v);
  }
  switch (d.k) {
    case "rastro":
      if (v.t >= v.dur) return fim(W, v, limpo(v)), true;
      return false; // o chão estoura (`pulsa`) e ele continua vindo e batendo
    case "redemoinho": {
      if (v.t >= v.dur) return fim(W, v, limpo(v)), true;
      if (v.t < GIRA) return W.setState(m, "windup"), true;
      if (m.t >= 1) { const p = W.path(m.x, m.z, me.x, me.z, 1, 600)[0]; if (p) W.step(m, p[0] - m.x, p[1] - m.z, 3.25); }
      return W.setState(m, "charge"), true;
    }
    case "bomba": {
      // com ela em você, ele vem atrás, um pouco mais devagar
      for (const q of W.mobs) q.mole = q === m || q.called;
      if (v.t < v.dur) return false;
      // sozinha quase não dói; cada um por perto soma, e o chefe vale por dois
      const perto = W.mobs.filter((q) => q.sim.state !== "dead" && dist(q.x, q.z, me.x, me.z) <= v.raio + (q === m ? 0.5 : 0)), junto = W.outros.filter((o) => !o.me.dead && dist(o.me.x, o.me.z, me.x, me.z) <= v.raio), n = perto.reduce((s, q) => s + (q === m ? 2 : 1), junto.length);
      W.events.push({ k: "mecboss", id: m.id, d, fase: "estoura", x: me.x, z: me.z });
      for (const q of perto) if (q !== m) q.sim.hp > 1 && W.fere(q, q.sim.stats.hpMax * 0.7);
      castiga(W, v, n ? 0.25 + n * 0.5 : 0.1, !n);
      for (const o of junto) castiga(o, v, 0.25 + n * 0.5); // quem ficou do lado leva junto
      return fim(W, v, !n), true;
    }
    case "escudo":
      if (v.t < v.dur) return false; // fechado, mas lutando com tudo o que tem
      W.events.push({ k: "mecboss", id: m.id, d, fase: "estoura", x: m.x, z: m.z }), W.gente(m).forEach((o) => castiga(o, v, 0.35 + 0.6 * (v.esc / v.escMax)));
      return fim(W, v, false), true;
    case "reforco":
      if (v.t >= v.dur) return fim(W, v, false), true;
      return false;
    case "persegue": {
      if (v.em <= 0 && cheb(me.x, me.z, m.x, m.z) <= 1 && v.t > 0.8) {
        W.events.push({ k: "mecboss", id: m.id, d, fase: "pisou", x: m.x, z: m.z }), (v.em = 1.1);
        if (++v.passo >= (d.n ?? 3)) return fim(W, v, true), true;
        const l = lista(W, m.x, m.z, 5).filter(([x, z]) => W.free(x, z) && dist(x, z, me.x, me.z) >= 3.5).sort((a, b) => dist(a[0], a[1], m.x, m.z) - dist(b[0], b[1], m.x, m.z))[0];
        if (l) W.slide(m, l[0], l[1], 0.45);
      } else if (m.t >= 1) {
        // foge pro lado mais aberto e mais longe de você, sem se encurralar sozinho
        const c = DIRS.filter(([a, b]) => W.free(m.x + a, m.z + b) && W.open(m.x, m.z, a, b)).map(([a, b]) => {
          const x = m.x + a, z = m.z + b; let n = dist(x, z, me.x, me.z) * 1.4 - dist(x, z, v.x, v.z) * 0.12;
          for (const [i, j] of DIRS) if (!W.map.blocked(x + i * 2, z + j * 2)) n += 0.22;
          return [n - (a === -v.rumo[0] && b === -v.rumo[1] ? 0.9 : 0), a, b];
        }).sort((a, b) => b[0] - a[0])[0];
        if (c && W.step(m, c[1], c[2], 3.5)) v.rumo = [c[1], c[2]];
      }
      W.setState(m, m.t < 1 ? "chase" : "recover");
      if (v.t >= v.dur) W.events.push({ k: "mecboss", id: m.id, d, fase: "estoura", x: me.x, z: me.z }), W.gente(m).forEach((o) => castiga(o, v, 0.6)), fim(W, v, false);
      return true;
    }
  }
  return false;
}
function castiga(W: TileWorld, v: MecViva, k: number, leve = false) {
  if (k > 0) W.castigo(Math.round(W.ch.stats.hpMax * k * (leve ? 1 : peso(v.m.sim.level))), v.m, leve);
}
function fim(W: TileWorld, v: MecViva, ok: boolean | null) {
  const { m, d } = v;
  W.mecBoss = null;
  for (const q of W.mobs) q.mole = false;
  m.sim.hide = false;
  (m.hold = 0), (m.calm = 0.9), (m.mecT = 5), (m.rush = false);
  if (ok !== null) m.stun = ok ? 2.6 : d.k === "redemoinho" ? 1.4 : 0; // escapou inteiro (ou quebrou): ele se abre, é a sua hora de bater
  W.events.push({ k: "mecboss", id: m.id, d, fase: ok ? "certo" : ok === false ? "errou" : "acaba" });
}
// o que um jogador esperto faria agora: usado pelos testes e pela filmagem (tools/filma-chefe.mjs)
export function dica(W: TileWorld): Dica {
  const v = W.mecBoss, me = W.me;
  if (!v) return null;
  const { d, m } = v, livre = (f: (x: number, z: number) => number) => { let best = { x: me.x, z: me.z }, p = -9e9; for (const [x, z, t] of lista(W, me.x, me.z, 9)) { const n = f(x, z) - t; if (n > p && (W.free(x, z) || (x === me.x && z === me.z))) (p = n), (best = { x, z }); } return best; };
  if (d.k === "persegue") return { x: m.x, z: m.z };
  if (d.k === "bomba" || d.k === "redemoinho") return livre((x, z) => Math.min(6, dist(x, z, m.x, m.z)) * 3 - Math.max(0, cheb(x, z, ...m.home) - 13) * 4); // sem sair da sala dele
  const pega = (x: number, z: number) => W.marks.some((q) => q.t < 0.95 && q.tiles.some((a) => a[0] === x && a[1] === z));
  if (pega(me.x, me.z)) return livre((x, z) => (pega(x, z) ? -20 : 0));
  return d.k === "reforco" ? "ajuda" : "bate";
}

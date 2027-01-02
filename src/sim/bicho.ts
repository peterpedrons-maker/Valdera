import { MONSTERS, maoDeChefe, type Fx, type MonsterTpl, type Move, type Pool, type Status, type Traits } from "./data/monsters";
import { SKILL } from "./data/skills";
import { dentro, disco, faixa, fatia, pingo, quadrados, type Forma } from "./formas";
import { consume } from "./inventory";
import { mecanica } from "./mec-chefe";
import { DIRS, cheb, type Mob, type TileWorld } from "./tiles";
import type { ClassId } from "./types";

// Jeito de lutar dos monstros do bestiário: escolhe e desenha os golpes, aplica o que eles deixam no jogador e
// cuida das manias de cada um. A descrição de cada campo está em data/monsters.ts; aqui só se executa.

type T = [number, number];
const traits = (m: Mob): Traits => m.sim.tpl.t ?? {};
const POOL_HURT = 0.26; // força de cada segundo pisando em fogo ou veneno

// ------------------------------------------------------------------ desenho dos golpes
// Cada golpe é uma forma no chão (formas.ts); os quadrados saem dela. `t`: quando cai, contado da primeira pancada.
export interface Queda { tiles: T[]; formas: Forma[]; t: number }
const VIZ: T[] = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]]; // de 45 em 45 graus
// até onde a reta vai antes da parede
function vai(W: TileWorld, x: number, z: number, a: number, max: number): number {
  for (let f = 0.5; f <= max; f += 0.5) if (W.map.blocked(Math.round(x + Math.sin(a) * f), Math.round(z + Math.cos(a) * f))) return Math.max(0.5, f - 0.25);
  return max;
}
const queda = (W: TileWorld, formas: Forma[], t = 0): Queda => ({ formas, t, tiles: quadrados(formas, (x, z) => W.map.blocked(x, z)) });
// golpe de uma pancada só. Nulo: daqui não alcança
function umaSo(W: TileWorld, m: Mob, q: Move, dist: number): Queda | null {
  const me = W.presa(m), R = q.r ?? 1, a = Math.atan2(me.x - m.x, me.z - m.z);
  if (!W.sees(m.x, m.z, me.x, me.z) || (q.go === "pula" && dist < 2 && !(m.sim.tpl.phases && (m.emenda || m.pulou)))) return null;
  const pega = (f: Forma[]) => (f.some((o) => dentro(o, me.x, me.z)) ? queda(W, f) : null); // só começa se for pegar quem está ali
  switch (q.s) {
    case "alvo": return dist > R ? null : queda(W, [disco(me.x, me.z, 0.62)]);
    case "area": return dist > R ? null : queda(W, [disco(me.x, me.z, 1.5)]);
    case "leque": return pega([fatia(m.x, m.z, 3.5, a, 0.5)]);
    case "arco": return pega([fatia(m.x, m.z, R + 0.5, a, 0.95)]);
    case "volta": return pega([disco(m.x, m.z, R + 0.5)]);
    case "linha": {
      if (dist > R || ((q.go || q.fx?.pull) && dist < 2)) return null;
      const ax = me.x - m.x, az = me.z - m.z, tiles: T[] = [];
      if (q.go && ax && az && Math.abs(ax) !== Math.abs(az)) return null; // só corre em reta certa
      // em ordem, de perto pra longe: quem corre passa por eles
      for (let i = 1; i <= R; i++) {
        const x = m.x + Math.round((ax * i) / dist), z = m.z + Math.round((az * i) / dist);
        if (W.map.blocked(x, z)) break;
        tiles.push([x, z]);
      }
      if (!tiles.length) return null;
      const o = queda(W, [faixa(m.x, m.z, a, (Math.hypot(ax, az) * tiles.length) / dist + 0.5)]);
      return q.go ? { ...o, tiles } : o;
    }
    case "tabuleiro": {
      if (dist > 6) return null;
      const l: Forma[] = [];
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if ((i + j) % 2 === 0 && !W.map.blocked(me.x + i, me.z + j)) l.push(pingo(me.x + i, me.z + j));
      return queda(W, l);
    }
    case "curva": {
      const D = Math.round(Math.hypot(me.x - m.x, me.z - m.z));
      return dist < 2 || dist > R ? null : queda(W, [fatia(m.x, m.z, D + 0.5, a, 1.3, D - 0.5)]);
    }
  }
  return null;
}
// tempo entre uma queda e a outra. O que alterna (faixa sim, faixa não) nunca vai mais depressa que 0,7 s: a outra metade só aparece quando a
// primeira cai, e é esse o tempo que o jogador tem pra trocar de lugar
const ALTERNA = new Set(["faixas", "cruz", "x", "estrela", "tabuleiro", "meia"]);
export const respiro = (q: Move, chefe = false) => (q.wave ? (ALTERNA.has(q.s) ? Math.max(0.7, q.wave[1]) + (chefe ? REACAO * 0.6 : 0) : q.wave[1]) : 0);
// golpe grande, que pode cair em várias quedas
export function quedas(W: TileWorld, m: Mob, q: Move, dist: number): Queda[] | null {
  if (!BIG.has(q.s) && !q.wave && q.s !== "cruz" && q.s !== "x") { const o = umaSo(W, m, q, dist); return o?.tiles.length ? [o] : null; }
  const me = W.presa(m), R = q.r ?? 4, n = q.wave?.[0] ?? 1, gap = respiro(q, !!m.sim.tpl.phases), cx = m.x, cz = m.z, out: Queda[] = [], a0 = Math.atan2(me.x - cx, me.z - cz);
  const max = q.s === "chuva" || q.s === "faixas" || q.s === "gaiola" ? 8 : q.s === "volta" || q.s === "anel" || q.s === "meia" ? R + 1 : R;
  if (dist > max || (q.go !== "cava" && q.go !== "some" && !W.sees(cx, cz, me.x, me.z))) return null;
  for (let k = 0; k < n; k++) {
    let l: Forma[] = [];
    if (q.s === "volta") l = [disco(cx, cz, (R * (k + 1)) / n + 0.5, k ? (R * k) / n + 0.5 : 0)];
    else if (q.s === "anel") l = [disco(cx, cz, R + 0.5 - ((R - 1) * k) / n, R + 0.5 - ((R - 1) * (k + 1)) / n)];
    else if (q.s === "estrela" || q.s === "cruz" || q.s === "x") {
      for (const [i, j] of VIZ) {
        const d = i && j ? 1 : 0, a = Math.atan2(i, j);
        if ((q.s === "estrela" && n === 1) || (d + (q.s === "x" ? 1 : 0) + k) % 2 === 0) l.push(faixa(cx, cz, a, vai(W, cx, cz, a, R * (d ? Math.SQRT2 : 1) + 0.5)));
      }
    } else if (q.s === "corredor") l = [faixa(cx, cz, a0, vai(W, cx, cz, a0, R + 0.4), 1.45, 0.3)];
    else if (q.s === "meia") l = [fatia(cx, cz, R + 0.5, a0 + k * Math.PI, 1.62)];
    else if (q.s === "leque") l = [fatia(cx, cz, R + 0.5, a0 + (k - (n - 1) / 2) * 1.05, 0.56)];
    // a primeira cai em cima de você; as outras em volta
    else if (q.s === "chuva") l = [k ? disco(me.x + W.rng.int(-3, 3), me.z + W.rng.int(-3, 3), 1.5) : disco(me.x, me.z, 1.5)];
    else if (q.s === "faixas") { for (let i = -4; i <= 4; i++) if ((i + k + 40) % 2 === 0) l.push(q.r === 1 ? faixa(me.x + i, me.z - 4.5, 0, 9, 0.47, 0) : faixa(me.x - 4.5, me.z + i, Math.PI / 2, 9, 0.47, 0)); }
    // anel fechado em volta de você, com um oitavo aberto
    else if (q.s === "gaiola") l = [fatia(me.x, me.z, 2.9, (W.rng.int(0, 7) * Math.PI) / 4 + Math.PI, (Math.PI * 7) / 8 - 0.03, 1.5)];
    else { const o = umaSo(W, m, q, dist); if (o) l = o.formas; }
    const o = queda(W, l, k * gap);
    if (o.tiles.length) out.push(o);
  }
  return out.length ? out : null;
}
const BIG = new Set(["anel", "estrela", "corredor", "meia", "chuva", "faixas", "gaiola"]);

// o que o papagaio repete, conforme a última habilidade usada contra ele
const ECHO: Partial<Record<string, Move>> = {
  melee: { s: "alvo", r: 6, w: 0.7, p: 1.4, every: [3, 3], go: "pula" }, bolt: { s: "alvo", r: 7, w: 0.7, p: 1.4, every: [3, 3] }, line: { s: "linha", r: 7, w: 0.8, p: 1.5, every: [3, 3] },
  cone: { s: "leque", w: 0.8, p: 1.5, every: [3, 3] }, arc: { s: "arco", w: 0.7, p: 1.5, every: [3, 3] }, ring: { s: "volta", r: 2, w: 0.9, p: 1.5, every: [3, 3] }, blast: { s: "area", r: 7, w: 1, p: 1.5, every: [3, 3] },
};
const ECO: Record<ClassId, { moves: Move[]; t: Traits }> = {
  guerreiro: { moves: [{ s: "arco", r: 2, w: 0.9, p: 1.9, every: [5, 8] }, { s: "linha", r: 6, w: 0.9, p: 1.6, every: [6, 9], go: "corre" }], t: {} },
  paladino: { moves: [{ s: "volta", r: 1, w: 0.9, p: 1.6, every: [6, 9], fx: { stun: 1 } }], t: { guard: [5, 3, 75] } },
  cacador: { moves: [{ s: "area", r: 7, w: 1, p: 1.6, every: [5, 8] }, { s: "linha", r: 7, w: 0.9, p: 1.7, every: [6, 9] }], t: { range: 6, shot: "#c8a0ff", kite: true } },
  barbaro: { moves: [{ s: "volta", r: 2, w: 1, p: 1.8, every: [5, 8] }], t: { rage: [0.6, 1.4], combo: 2 } },
  mago: { moves: [{ s: "tabuleiro", w: 1.2, p: 1.6, every: [7, 10] }, { s: "area", r: 6, w: 1, p: 1.6, every: [5, 8] }], t: { range: 5, shot: "#c8a0ff" } },
  clerigo: { moves: [{ s: "area", r: 6, w: 1, p: 1.5, every: [6, 9] }], t: { range: 5, shot: "#c8a0ff", heal: 0.12 } },
  bardo: { moves: [{ s: "arco", r: 3, w: 0.9, p: 1.5, every: [5, 8] }, { s: "area", r: 6, w: 1, p: 1.4, every: [7, 10] }], t: { range: 5, shot: "#c8a0ff", kite: true } },
  ladino: { moves: [{ s: "alvo", r: 6, w: 0.8, p: 1.6, every: [5, 8], go: "pula" }, { s: "volta", r: 1, w: 0.8, p: 1.5, every: [6, 9] }], t: { combo: 2 } },
};
export function dress(W: TileWorld, m: Mob) {
  const t = traits(m);
  if (t.copy === "classe") {
    const cls = W.ch.d.cls, e = ECO[cls];
    m.sim.tpl = { ...m.sim.tpl, body: "eco-" + cls, moves: [...e.moves, ...(m.sim.tpl.moves ?? [])], t: { ...t, ...e.t } };
  }
  m.sim.hide = !!t.hide;
}

// ------------------------------------------------------------------ golpes marcados
export function tryMove(W: TileWorld, m: Mob, dist: number): boolean {
  const tpl = m.sim.tpl, l = m.echo ? [ECHO[m.echo]!] : tpl.moves ?? [], t = traits(m);
  if (!l.length || (m.calm ??= 0.3) > 0) return false;
  for (let k = 0; k < l.length; k++) {
    const i = t.seq ? (m.seq ?? 0) % l.length : tpl.phases ? (k + (m.seq ?? 0)) % l.length : k, q = l[i];
    if (q.f && ((m.sim.phase ?? 0) < q.f[0] || (m.sim.phase ?? 0) > q.f[1])) continue;
    if (!m.echo && (m.mv![i] ??= W.rng.range(0, 3)) > 0) {
      if (t.seq) return false;
      continue;
    }
    if (q.go && m.rootT > 0) continue;
    // quem salta ou corre precisa de distância: encostado, pula pra trás antes
    if ((q.go === "pula" || q.go === "corre") && dist < 2 && !t.still && !m.echo && !m.pulou) {
      // bicho comum recua uma vez e espera pra recuar de novo. Sem isso, quem ia atrás via ele fugir sem parar até sair do mapa dele
      if (!tpl.phases && W.time < (m.recuoT ?? 0)) continue;
      if (hop(W, m)) return (m.pulou = !!tpl.phases), (m.recuoT = W.time + RECUO), true;
      continue;
    }
    const l2 = quedas(W, m, q, dist);
    if (!l2) {
      if (q.go) m.pulou = false;
      if (t.seq) return false;
      continue;
    }
    if (m.echo) m.echo = undefined;
    else m.mv![i] = W.rng.range(...q.every);
    m.seq = i + 1;
    if (!m.sim.tpl.phases) m.calm = 1.4; // respiro entre um golpe forte e outro (o do chefe está em `begin`)
    begin(W, m, q, l2);
    return true;
  }
  return false;
}
// CHEFE NÃO FICA PARADO (BESTIARIO.md, "Ritmo de chefe"). Medido em luta: 79% do tempo ele estava congelado, esperando o próprio golpe.
// O preparo encolhe, mas nunca abaixo do que dá pra sair andando (4,5 quadrados por segundo, e um terço de segundo pra perceber).
// REACAO: meio segundo a mais em todo aviso de chefe. Quem joga pela internet vê o vermelho atrasado e a fuga dele também chega atrasada; esse tempo é dele.
export const REACAO = 0.5;
function preparo(m: Mob, q: Move): number {
  const T = m.sim.tpl;
  if (!T.phases || q.w <= 0.62) return q.w;
  const w = 0.62 + (q.w - 0.62) * (T.levels[0] < 15 ? 0.8 : 0.55);
  return q.s === "volta" && !q.wave ? Math.max(w, Math.min(q.w, 0.32 + (q.r ?? 1) / 4.5)) : w;
}
// golpe que cai longe do corpo dele: enquanto cai, ele já vem andando e batendo
const SOLTO = new Set(["chuva", "faixas", "gaiola", "tabuleiro"]);
// entre um golpe marcado e o outro ele bate: dá tempo de dois ou três golpes comuns. Emendando um vermelho no outro, quem soubesse desviar não levava nada
const FOLGA: [number, number] = [1.3, 2.2];
export function begin(W: TileWorld, m: Mob, q0: Move, l: Queda[]) {
  const t = traits(m), { tiles, formas } = l[0], w = preparo(m, q0) / (m.sim.rage ? 1.15 : 1) + (m.sim.tpl.phases ? REACAO : 0), q = m.sim.tpl.phases ? { ...q0, w } : q0, fim = l[l.length - 1].t;
  if (m.sim.tpl.phases) m.calm = w + fim + (t.pulso ? W.rng.range(0.35, 0.8) : W.rng.range(...FOLGA));
  m.segue = 0;
  if (q.go) m.pulou = false;
  m.busy = m.sim.cast = w;
  m.path = [];
  W.face(m, W.presa(m).x, W.presa(m).z);
  W.setState(m, "windup");
  if (m.sim.hide && t.hide) m.sneak = true;
  m.sim.hide = q.go === "cava" || q.go === "some";
  m.under = q.go === "cava";
  W.marks.push({ mob: m, tiles, formas, t: w, kind: "golpe", power: q.p, move: q });
  W.events.push({ k: "mark", id: m.id, tiles, formas, t: w, name: q.name, color: colorOf(q), move: q });
  m.sim.vez = m.sim.act === q.id && m.emenda ? (m.sim.vez ?? 0) + 1 : 0;
  m.sim.act = q.id;
  m.sim.tom = colorOf(q);
  m.sim.corta = q.s === "arco" || q.s === "meia" || q.s === "leque";
  m.sim.gap = l.length > 1 ? l[1].t : 0;
  m.sim.actN = (m.sim.actN ?? 0) + 1;
  m.hold = 0;
  for (const o of l.slice(1)) {
    W.marks.push({ mob: m, tiles: o.tiles, formas: o.formas, t: w + o.t, kind: "onda", power: q.p, move: q });
    W.events.push({ k: "mark", id: m.id, tiles: o.tiles, formas: o.formas, t: w + o.t, color: colorOf(q), move: q });
  }
  if (l.length > 1) m.hold = SOLTO.has(q.s) && m.sim.tpl.phases && !q.v?.includes("joga:") ? 0.25 : fim + 0.12;
}
// outra onda do mesmo golpe
export function landWave(W: TileWorld, m: Mob, q: Move, tiles: T[], formas?: Forma[]) {
  const me = W.me, hit = !me.dead && tiles.some(([x, z]) => x === me.x && z === me.z);
  W.nosAliados(tiles, m, q.p, q.fx, arcane(m, q));
  if (hit && W.mecDe(m)) W.mecDe(m)!.levou++;
  if (!q.solto) m.sim.onda = (m.sim.onda ?? 0) + 1;
  W.events.push({ k: "golpe", id: m.id, tiles, formas, hit, move: { ...q, go: undefined }, onda: true });
  if (q.pool) for (const [x, z] of tiles) pool(W, m, q.pool, x, z);
  if (!hit) return;
  const n = W.hitMe(m, q.p, true, arcane(m, q));
  if (n >= 0 && q.fx) apply(W, m, q.fx, n);
}
// emenda: repete mirando de novo, ou passa pro golpe seguinte
function follow(W: TileWorld, m: Mob, q: Move) {
  const o = q.again ? { ...q, again: q.again - 1, w: Math.max(0.45, (q.w - (m.sim.tpl.phases ? REACAO : 0)) * 0.72), call: undefined } : q.then;
  if (!o || W.presa(m).dead || m.stun > 0) return;
  m.emenda = true;
  const l = quedas(W, m, o, cheb(m.x, m.z, W.presa(m).x, W.presa(m).z));
  if (l) begin(W, m, o, l);
  m.emenda = false;
  if (l) return;
  // você saiu do alcance no meio da sequência: ele vem atrás e continua
  if (!m.sim.tpl.phases || !CORPO.has(o.s) || o.go || m.rootT > 0 || (m.segue ?? 0) >= 2) return;
  const me = W.presa(m), to = DIRS.map(([a, b]): T => [me.x + a, me.z + b]).filter(([x, z]) => W.free(x, z) && cheb(x, z, m.x, m.z) <= 4 && W.sees(m.x, m.z, x, z)).sort((a, b) => Math.hypot(a[0] - m.x, a[1] - m.z) - Math.hypot(b[0] - m.x, b[1] - m.z))[0];
  if (!to) return;
  m.segue = (m.segue ?? 0) + 1;
  W.face(m, me.x, me.z);
  W.slide(m, ...to, 0.08 + 0.07 * cheb(m.x, m.z, ...to));
  m.rush = true;
  m.next = q;
}
const CORPO = new Set(["leque", "arco", "volta", "linha", "meia", "alvo"]);
// golpe comum de chefe: dois rápidos e um pesado por cima, e aí respira
export function bate(W: TileWorld, m: Mob) {
  const s = m.sim, T = s.tpl, n = (m.combo = ((m.combo ?? 2) + 1) % 3);
  s.prep = T.windup * (n < 2 ? 0.62 : 0.9);
  m.forca = (n < 2 ? 0.5 : 0.85) * maoDeChefe(T, s.level);
  m.cd = s.prep + (n < 2 ? 0.32 : W.rng.range(...T.attackCd) * 0.72);
  m.roda = n === 2 && W.rng.chance(0.6);
  s.act = "bate" + (n + 1);
  s.tom = undefined;
  s.vez = 0;
  s.actN = (s.actN ?? 0) + 1;
}
// acabou a sequência: um passo em volta de você, sem sair de perto
export function rodeia(W: TileWorld, m: Mob): boolean {
  if (!m.roda || m.cd > 1.1 || m.rootT > 0 || m.sim.shut || traits(m).still || held(W, m)) return false;
  m.roda = false;
  const me = W.presa(m), l = DIRS.filter(([a, b]) => cheb(m.x + a, m.z + b, me.x, me.z) === 1 && W.free(m.x + a, m.z + b));
  const d = l[W.rng.int(0, Math.max(0, l.length - 1))];
  return !!d && W.step(m, d[0], d[1], m.sim.tpl.speed * 0.9);
}
function hop(W: TileWorld, m: Mob): boolean {
  const me = W.presa(m), a = Math.atan2(m.x - me.x, m.z - me.z);
  for (const k of [0, 1, -1, 2, -2]) {
    const b = Math.round(a / (Math.PI / 4) + k) * (Math.PI / 4), dx = Math.round(Math.sin(b)), dz = Math.round(Math.cos(b));
    // tem que parar na mesma reta do jogador, pra poder correr de volta
    for (const n of [3, 2]) {
      const to: T = [me.x + dx * n, me.z + dz * n];
      if (!W.free(...to) || !W.sees(m.x, m.z, ...to) || !W.sees(...to, me.x, me.z) || W.map.portal?.(...to)) continue;
      W.slide(m, ...to, 0.3);
      W.face(m, me.x, me.z);
      m.rush = true;
      m.path = [];
      m.calm = m.sim.tpl.phases ? 0 : 0.35;
      if (m.sim.tpl.phases) for (let i = 0; i < m.mv!.length; i++) if (!m.sim.tpl.moves![i].go) m.mv![i] = Math.max(m.mv![i] ?? 0, 0.6); // abriu distância pra correr: corre
      return true;
    }
  }
  return false;
}
export const colorOf = (q: Move) => q.c ?? (q.pool?.[0] === "fogo" || q.fx?.dot?.[0] === "fogo" ? "#ff8a3a" : q.pool?.[0] === "veneno" || q.fx?.dot?.[0] === "veneno" ? "#9ae04a" : q.pool?.[0] === "gelo" ? "#a8e4ff" : "#ffd0a0");

export function landMove(W: TileWorld, m: Mob, q: Move, tiles: T[], formas?: Forma[]) {
  const me = W.me, hit = !me.dead && tiles.some(([x, z]) => x === me.x && z === me.z);
  W.nosAliados(tiles, m, q.p, q.fx, arcane(m, q));
  m.busy = 0;
  if (hit && W.mecDe(m)) W.mecDe(m)!.levou++;
  if (m.sim.gap) m.sim.onda = (m.sim.onda ?? 0) + 1;
  m.under = m.sim.hide = false;
  W.events.push({ k: "golpe", id: m.id, tiles, formas, hit, move: q });
  if (q.go) {
    let to: T | null = null;
    if (q.go === "corre") {
      // passa por cima de quem estiver no meio, até a parede
      const line: T[] = [];
      if (q.s === "corredor") {
        for (let i = 1; i <= q.r!; i++) {
          const x = m.x + Math.round(Math.sin(m.facing) * i), z = m.z + Math.round(Math.cos(m.facing) * i);
          if (W.map.blocked(x, z)) break;
          line.push([x, z]);
        }
      } else line.push(...tiles);
      for (const [x, z] of line) if (W.free(x, z)) to = [x, z];
      if (!hit && line.length < q.r! && !(m.sim.tpl.phases && q.again) && !W.mecDe(m)) m.stun = Math.max(m.stun, m.sim.tpl.phases ? 1.1 : 1.5); // bateu na parede (no meio da sequência, chefe vira e continua)
    } else {
      const c = q.go === "pula" && !hit ? tiles[tiles.length >> 1] : ([W.presa(m).x, W.presa(m).z] as T);
      to = W.free(...c) ? c : (DIRS.map(([a, b]): T => [c[0] + a, c[1] + b]).filter(([x, z]) => W.free(x, z)).sort((a, b) => cheb(...a, m.x, m.z) - cheb(...b, m.x, m.z))[0] ?? null);
    }
    if (to) {
      W.slide(m, ...to, q.go === "corre" || q.go === "pula" ? 0.05 * cheb(m.x, m.z, ...to) + 0.12 : 0.02);
      m.rush = q.go === "corre" || q.go === "pula";
    }
  }
  if (!m.rush) {
    W.setState(m, "strike");
    W.events.push({ k: "bite", id: m.id });
  }
  if (q.pool) for (const [x, z] of tiles) pool(W, m, q.pool, x, z);
  if (q.call) W.bring(m, q.call[0], q.call[1], 0.6);
  if (hit) {
    const n = W.hitMe(m, q.p, true, arcane(m, q));
    if (n >= 0 && q.fx) apply(W, m, q.fx, n);
  }
  if (q.again || q.then) m.next = q;
}

// ------------------------------------------------------------------ efeitos no jogador
const HARD: Status[] = ["stun", "root", "confuse"];
export function apply(W: TileWorld, m: Mob, fx: Fx, dmg: number) {
  const me = W.me;
  if (me.dead) return;
  const limpo = W.buffs.some((b) => b.id === "lavar"); // Lavar a Alma: nada pega
  for (const k of ["slow", "root", "stun", "blind", "weak", "noheal", "expose", "confuse"] as Status[]) {
    let s = fx[k];
    if (!s) continue;
    if (limpo) {
      W.events.push({ k: "status", id: "resistiu" });
      continue;
    }
    if (k === "slow" || k === "stun" || k === "root") s *= 1 - (W.ch.dom("postura-firme") + (k === "stun" ? 0 : W.ch.dom("passo-firme"))) / 100;
    if (k === "slow") {
      if (W.slowT <= 0) W.events.push({ k: "status", id: k });
      W.slowT = Math.max(W.slowT, s);
      continue;
    }
    // prender e atordoar não emendam: depois de um, uns segundos de resistência
    if (HARD.includes(k)) {
      if ((W.imm[k] ?? 0) > 0) {
        W.events.push({ k: "status", id: "resistiu" });
        continue;
      }
      W.imm[k] = s + 5;
      if (k === "stun") W.stop();
    }
    if (!W.st[k]) W.events.push({ k: "status", id: k });
    W.st[k] = Math.max(W.st[k] ?? 0, s);
    W.stMax[k] = W.st[k]!;
  }
  if (fx.dot && !limpo) {
    const [name, p, s] = fx.dot, same = W.bleed.filter((q) => q.name === name);
    if (same.length >= 4) W.bleed.splice(W.bleed.indexOf(same[0]), 1);
    if (!same.length) W.events.push({ k: "status", id: name });
    W.bleed.push({ name, t: s + 0.05, max: s, tick: 1, n: Math.max(1, Math.round(W.soak(m.sim.stats.atk * (p / s), MAGIA.has(name), m.sim.stats.corte))), by: m.sim.tpl.name });
  }
  if (fx.leech && dmg > 0) {
    m.sim.hp = Math.min(m.sim.stats.hpMax, m.sim.hp + dmg * fx.leech);
    W.events.push({ k: "mend", id: m.id, n: Math.round(dmg * fx.leech) });
  }
  if (fx.pull || fx.push) {
    const dx = Math.sign(me.x - m.x) * (fx.pull ? -1 : 1), dz = Math.sign(me.z - m.z) * (fx.pull ? -1 : 1);
    let x = me.x, z = me.z;
    for (let i = 0; i < (fx.pull ? 9 : fx.push!) && (dx || dz); i++) {
      if (fx.pull && cheb(x, z, m.x, m.z) <= 1) break;
      if (!W.free(x + dx, z + dz) || W.map.portal?.(x + dx, z + dz)) break;
      (x += dx), (z += dz);
    }
    if (x !== me.x || z !== me.z) W.stop(), W.slide(me, x, z, 0.22);
  }
  if (fx.steal) steal(W, m, fx.steal);
}
function steal(W: TileWorld, m: Mob, what: NonNullable<Fx["steal"]>) {
  const d = W.ch.d;
  let got = "";
  if (what === "ouro") {
    const n = Math.min(d.gold, Math.round((6 + m.sim.level * 4) * W.rng.range(0.7, 1.3)));
    if (n > 0) (d.gold -= n), (m.stole = (m.stole ?? 0) + n), (got = `${n} de ouro. Derrube ${art(m)} pra pegar de volta`);
  } else if (what === "poção") {
    const p = ["pocao-vida-f", "pocao-vida-g", "pocao-mana-f", "pocao-mana-g", "pocao-vida-r", "pocao-mana-r", "pocao-vida-m", "pocao-vida-p", "pocao-mana-m", "pocao-mana-p"].find((id) => W.ch.count(id));
    if (p) consume(d.inv, p, 1), (got = "uma poção sua");
  } else if (W.buffs.length) got = `a sua ${W.buffs.splice(W.rng.int(0, W.buffs.length - 1), 1)[0].name}`;
  if (!got) return;
  W.events.push({ k: "status", id: "roubo" }, { k: "log", text: `${m.sim.tpl.name} levou ${got}.`, color: "#ffb060" });
  // roubou, corre um pouco e volta pra briga com o ouro no bolso. Uma corrida por vez: ficar correndo atrás dela não é luta
  if (traits(m).flee && W.time >= (m.fugiuT ?? 0)) (m.flee = FUGA.dura), (m.fugaDe = [m.x, m.z]), (m.fugiuT = W.time + FUGA.descansa);
}
const RECUO = 9; // segundos entre um passo pra trás e outro, no bicho comum
// quem rouba: quanto tempo corre, a que distância para, quanto se afasta de casa, e quanto espera até poder correr de novo
const FUGA = { dura: 2.6, longe: 6, casa: 14, descansa: 14 };
const art = (m: Mob) => `quem levou (${m.sim.tpl.name})`;

// chão perigoso
let poolId = 1;
export function pool(W: TileWorld, m: Mob, [kind, t]: [Pool, number], x: number, z: number) {
  if (W.map.blocked(x, z)) return;
  const p = W.pools.find((q) => q.x === x && q.z === z);
  if (p) W.pools.splice(W.pools.indexOf(p), 1);
  W.pools.push({ id: poolId++, kind, x, z, t, tick: 0.5, atk: m.sim.stats.atk, corte: m.sim.stats.corte, by: m.sim.tpl.name });
  // cada jogador tem a sua cópia: o chão queima quem pisar, cada um no seu ritmo
  for (const o of W.outros) if (cheb(o.me.x, o.me.z, x, z) <= 26) (o.pools = o.pools.filter((q) => q.x !== x || q.z !== z)), o.pools.push({ ...W.pools[W.pools.length - 1] });
}
export function status(W: TileWorld, dt: number) {
  for (const k of Object.keys(W.st) as Status[]) if ((W.st[k]! -= dt) <= 0) delete W.st[k];
  for (const k of Object.keys(W.imm) as Status[]) if ((W.imm[k]! -= dt) <= 0) delete W.imm[k];
  for (const q of [...W.bleed]) {
    q.t -= dt;
    if ((q.tick -= dt) <= 0) (q.tick = 1), W.burn(q.n, q.by);
    if (W.me.dead) return;
  }
  W.bleed = W.bleed.filter((q) => q.t > 0);
  for (const p of W.pools) {
    p.t -= dt;
    if (W.me.x !== p.x || W.me.z !== p.z) {
      p.tick = Math.max(p.tick, 0.25); // atravessar correndo ainda dá tempo
      continue;
    }
    if ((p.tick -= dt) > 0) continue;
    p.tick = 1;
    if (p.kind === "gelo") W.slowT = Math.max(W.slowT, 1.6);
    else if (p.kind === "sombra") (W.st.blind = Math.max(W.st.blind ?? 0, 1.6)), (W.stMax.blind = Math.max(W.stMax.blind ?? 0, 1.6));
    else W.burn(Math.max(1, Math.round(W.soak(p.atk * POOL_HURT, true, p.corte))), p.kind === "fogo" ? "o fogo no chão" : "o veneno no chão");
    if (W.me.dead) return;
  }
  W.pools = W.pools.filter((p) => p.t > 0);
}

// ------------------------------------------------------------------ manias: contas
const near = (W: TileWorld, m: Mob, r: number) => W.mobs.filter((q) => q !== m && q.sim.state !== "dead" && cheb(q.x, q.z, m.x, m.z) <= r);
// quanto do dano ele leva
export function taken(W: TileWorld, m: Mob) {
  const t = traits(m);
  let k = m.sim.shut ? 1 - (t.guard?.[2] ?? 95) / 100 : 1;
  if (t.gaze && held(W, m) && cheb(m.x, m.z, W.me.x, W.me.z) > 1) k *= 0.5; // parado, é só pedra: de longe não adianta
  if (t.form) k *= 1 - Math.min(0.6, (near(W, m, 1).filter((q) => q.sim.tpl.id === m.sim.tpl.id).length * t.form) / 100);
  const w = near(W, m, 1).reduce((a, q) => Math.max(a, traits(q).wall ?? 0), 0);
  return k * (1 - w / 100);
}
// quanto a mais ele bate
export function dealt(W: TileWorld, m: Mob) {
  const t = traits(m), me = W.me;
  let k = (m.sim.rage ? t.rage![1] : 1) * ((m.warT ?? 0) > 0 ? 1 + m.warV! / 100 : 1) * (1 + ((m.sim.grow ?? 1) - 1) * 1.2);
  if (t.hungry && W.ch.d.hp < W.ch.stats.hpMax * 0.5) k *= t.hungry;
  if (t.back && !looks(W, m)) k *= t.back;
  if (m.sneak) (k *= t.hide!), (m.sneak = false);
  return k * (me.dead ? 0 : 1);
}
// o jogador está virado pra ele?
const looks = (W: TileWorld, m: Mob) => {
  const a = Math.atan2(m.x - W.me.x, m.z - W.me.z) - W.me.facing;
  return Math.cos(a) > 0.2;
};
export const pace = (m: Mob) => (m.mole ? (m.sim.tpl.phases ? 0.5 : 0.35) : 1) * (m.sim.rage ? 1.25 : 1) * (m.sim.tpl.phases && m.warT ? 1.12 : 1);
export const reach = (m: Mob) => (m.tauntT > 0 && !traits(m).still ? 1 : traits(m).range ?? 1); // provocado, vem pra perto
// golpe de fogo, gelo, veneno ou magia: a resistência mágica segura
const MAGIA = new Set(["veneno", "fogo", "febre", "ácido"]);
const arcane = (m: Mob, q?: Move) => !!q?.pool || MAGIA.has(q?.fx?.dot?.[0] ?? "") || (!!traits(m).shot && !traits(m).seta);

// golpe normal: de perto na hora; de longe, algo voa
const SUMIU = 6;
export function strike(W: TileWorld, m: Mob) {
  const t = traits(m), R = reach(m), me = W.presa(m);
  let d = cheb(m.x, m.z, me.x, me.z);
  // DISPAROU, CONTOU (pedido do dono, 31/12): sair andando enquanto ele arma o golpe não anula. O que ainda erra é a sorte, acerto contra esquiva (rollHit). Só escapa quem
  // sumiu pra longe de verdade (habilidade de fuga, passagem). Desviar no pé é pros golpes marcados no chão
  if (d > R + SUMIU) return;
  if (R === 1 && d > 1 && m.rootT <= 0 && !t.still && W.sees(m.x, m.z, me.x, me.z)) { // e vai junto, pra mordida não sair no ar
    const to = DIRS.map(([a, b]): T => [me.x + a, me.z + b]).filter(([x, z]) => W.free(x, z) && W.sees(m.x, m.z, x, z)).sort((a, b) => Math.hypot(a[0] - m.x, a[1] - m.z) - Math.hypot(b[0] - m.x, b[1] - m.z))[0];
    if (to) W.slide(m, ...to, 0.09 * cheb(m.x, m.z, ...to) + 0.1), (d = 1);
  }
  const b = m.sim.tpl.bite, n = t.combo ?? 1;
  if (m.sim.hide) (m.sim.hide = false), (m.sneak = true);
  for (let i = 0; i < n; i++) W.hurts.push({ mob: m, em: W.foco(m) ?? undefined, t: (d > 1 && t.shot ? 0.2 + d * 0.05 : 0) + i * 0.22, power: (n > 1 ? 0.62 : 1) * (m.sim.tpl.phases ? m.forca ?? 1 : 1), fx: b && W.rng.chance(b.p) ? b : undefined, magic: d > 1 && arcane(m) });
  if (d > 1 && t.shot) W.events.push({ k: "mshot", id: m.id, t: 0.2 + d * 0.05, color: t.shot });
}

// ------------------------------------------------------------------ manias: a cada instante
// devolve true se já decidiu o que ele faz agora
export function habits(W: TileWorld, m: Mob, dt: number, dist: number): boolean {
  const t = traits(m), s = m.sim, me = W.presa(m), max = s.stats.hpMax;
  m.mv ??= [];
  if (m.angry) {
    for (let i = 0; i < m.mv.length; i++) m.mv[i] -= dt;
    if (m.calm !== undefined) m.calm -= dt;
  }
  if (m.warT) m.warT = Math.max(0, m.warT - dt);
  const big = s.tpl.rare ? 0.3 : 1; // raro tem muito mais vida: recupera uma parte menor
  if (t.regen && m.angry) s.hp = Math.min(max, s.hp + max * t.regen * big * dt);
  if (t.moss && m.angry && s.hp < max && DIRS.some(([a, b]) => W.map.blocked(m.x + a, m.z + b))) s.hp = Math.min(max, s.hp + max * t.moss * big * dt);
  if (t.rage && !s.rage && s.hp < max * t.rage[0]) (s.rage = true), W.events.push({ k: "cry", id: m.id, text: "Fúria!" });
  if (t.turn && s.hp < max / 2) return turn(W, m, t.turn), true;
  // chefe: vira de fase, segura a pose das ondas e emenda o próximo golpe
  const ph = s.tpl.phases;
  if (ph && m.angry && s.hp > 0) {
    const n = s.phase ?? 0;
    if (n < ph.length && s.hp < max * ph[n].at && m.busy <= 0 && !W.mecDe(m)) { // no meio da fúria não para pra bradar
      const p = ph[n];
      s.phase = n + 1;
      s.act = "brado";
      s.actN = (s.actN ?? 0) + 1;
      m.next = undefined;
      m.hold = 0.8;
      m.calm = 0.3;
      m.stun = 0;
      m.mv = m.mv.map((c) => Math.min(c, 2.5));
      if (p.rage) (m.warT = 9999), (m.warV = p.rage);
      if (p.call) W.bring(m, p.call[0], p.call[1], 0.6);
      if (p.shut) (s.shut = true), (m.guardT = p.shut);
      W.events.push({ k: "phase", id: m.id, n: n + 1 }, { k: "cry", id: m.id, text: p.say });
    }
    if (!t.guard && s.shut && (m.guardT = (m.guardT ?? 0) - dt) <= 0) s.shut = false;
  }
  if (ph && mecanica(W, m, dt)) return true;
  s.hold = m.hold;
  if (m.hold && m.hold > 0 && m.busy <= 0) {
    m.hold -= dt;
    if (m.t >= 1 && !m.rush) return W.setState(m, "recover"), true;
  }
  if (m.next && m.busy <= 0 && !m.rush && m.t >= 1 && s.state !== "strike") {
    const q = m.next;
    m.next = undefined;
    follow(W, m, q);
    if (m.busy > 0) return true;
  }
  if (t.guard && m.angry && m.busy <= 0) {
    m.guardT = (m.guardT ?? t.guard[0]) - dt;
    if (m.guardT <= 0) (s.shut = !s.shut), (m.guardT = t.guard[s.shut ? 1 : 0]), s.shut && W.events.push({ k: "cry", id: m.id, text: "Defesa" });
    if (s.shut) return W.setState(m, "recover"), true; // fechado não anda nem bate
  }
  if (t.trail && m.t < 1 && (m.trailT = (m.trailT ?? 0) - dt) <= 0) (m.trailT = 0.25), m.angry && (m.fx !== m.x || m.fz !== m.z) && pool(W, m, [t.trail, 3.5], m.fx, m.fz);
  if (m.flee) {
    m.flee -= dt;
    if (m.t < 1 && m.flee > 0) return true;
    const de = m.fugaDe ?? m.home;
    // chegou no fim da corrida, abriu distância ou ia sair do pedaço dela: para, se vira e luta
    if (m.flee <= 0 || dist > FUGA.longe || Math.max(Math.abs(m.x - de[0]), Math.abs(m.z - de[1])) >= FUGA.longe || Math.max(Math.abs(m.x - m.home[0]), Math.abs(m.z - m.home[1])) >= FUGA.casa) return (m.flee = 0), (m.repath = 0), false;
    const best = DIRS.map(([a, b]): T => [a, b]).filter(([a, b]) => W.free(m.x + a, m.z + b)).sort((p, q) => Math.hypot(m.x + q[0] - me.x, m.z + q[1] - me.z) - Math.hypot(m.x + p[0] - me.x, m.z + p[1] - me.z))[0];
    W.setState(m, best && m.rootT <= 0 && W.step(m, ...best, s.tpl.speed * 1.05 * (m.slowT > 0 ? 0.6 : 1)) ? "chase" : "recover");
    return true;
  }
  if (!m.angry || m.busy > 0 || m.t < 1 || m.muteT > 0 || (m.helpT = (m.helpT ?? 2) - dt) > 0) return false;
  // quem ajuda os outros
  if (t.heal) {
    // curandeiro não cura curandeiro (nem a si): caindo ele, a cura acaba. Em chefe e raro, a cura é do tamanho de quem cura
    const q = near(W, m, 6).filter((q) => q.sim.hp < q.sim.stats.hpMax * 0.8 && q.angry && !q.sim.tpl.t?.heal).sort((a, b) => a.sim.hp / a.sim.stats.hpMax - b.sim.hp / b.sim.stats.hpMax)[0];
    if (q) {
      const n = Math.round((q.sim.tpl.rare || q.sim.tpl.boss ? s.stats.hpMax : q.sim.stats.hpMax) * t.heal);
      q.sim.hp = Math.min(q.sim.stats.hpMax, q.sim.hp + n);
      W.events.push({ k: "mend", id: q.id, n }, { k: "bite", id: m.id });
      return (m.helpT = 5), (m.cd = Math.max(m.cd, 1)), false;
    }
  }
  if (t.war) {
    const l = near(W, m, 6).filter((q) => q.angry && !q.warT);
    if (l.length) {
      for (const q of l) (q.warT = 8), (q.warV = t.war), W.events.push({ k: "cry", id: q.id, text: "Mais forte!" });
      return (m.helpT = 10), false;
    }
  }
  if (t.raise || t.eat) {
    const c = W.corpses.find((c) => !c.used && c.mob !== m && c.mob.sim.tpl.id !== t.raise && cheb(c.x, c.z, m.x, m.z) <= (t.eat ? 4 : 6));
    if (c) {
      c.used = true;
      if (t.eat) {
        s.hp = Math.min(max, s.hp + max * 0.3);
        s.grow = Math.min(1.6, (s.grow ?? 1) + 0.15);
        W.events.push({ k: "cry", id: m.id, text: "Comeu e cresceu!" });
      } else W.bring(m, t.raise!, 1, 1, [c.x, c.z]), W.events.push({ k: "cry", id: m.id, text: "Levante!" });
      return (m.helpT = 5), false;
    }
  }
  m.helpT = 0.5;
  return false;
}
// anda? (guardião e anjo de pedra)
export function held(W: TileWorld, m: Mob) {
  const t = traits(m), me = W.me;
  if (t.still) return true;
  if (t.gaze === "anda") return me.t >= 1 && W.stillT > 0.15;
  return t.gaze === "costas" && looks(W, m);
}
function turn(W: TileWorld, m: Mob, id: string) {
  const b = MONSTERS[id], s = m.sim, tpl: MonsterTpl = s.tpl.rare ? { ...b, name: s.tpl.name, rare: true, hp: b.hp * 5, scale: b.scale * 1.2, xp: s.tpl.xp, drops: s.tpl.drops, moves: [...(b.moves ?? []), ...(s.tpl.moves ?? [])] } : b;
  const k = s.stats.hpMax;
  s.tpl = tpl;
  s.stats = { ...s.stats, atk: Math.round(s.stats.atk * 1.25), def: Math.round(s.stats.def * 1.1), res: Math.round(s.stats.res * 1.1), eva: Math.round(s.stats.eva * 0.8) };
  s.hp = Math.min(k, s.hp + k * 0.15);
  m.mv = [];
  m.stun = Math.max(m.stun, 0.8);
  W.events.push({ k: "morph", id: m.id }, { k: "cry", id: m.id, text: "Mudou de forma!" });
}

// ------------------------------------------------------------------ manias: apanhou, entrou na luta, morreu
export function onHurt(W: TileWorld, m: Mob, act: boolean, isca = false) {
  const t = traits(m);
  if (m.sim.hide && !m.under) m.sim.hide = false; // achado antes de bater: perde a surpresa
  if (t.alarm && !m.alarmed && !isca) {
    m.alarmed = true;
    const l = near(W, m, 9).filter((q) => !q.angry && !q.sim.tpl.boss); // chefe não vem por chamado
    if (l.length) W.events.push({ k: "cry", id: m.id, text: "Socorro!" });
    for (const q of l.slice(0, 4)) W.anger(q);
  }
  if (t.counter && act && m.busy <= 0 && m.stun <= 0 && ++m.took! >= t.counter) {
    m.took = 0;
    m.cd = 0;
    const d = cheb(m.x, m.z, W.presa(m).x, W.presa(m).z);
    if (d <= 2) {
      const q: Move = { s: "arco", r: 2, w: 0.6, p: 1.9, every: [0, 0], fx: { stun: 0.8 }, name: "Contra-ataque" };
      const o = umaSo(W, m, q, d);
      if (o?.tiles.length) {
        m.busy = m.sim.cast = q.w;
        W.face(m, W.presa(m).x, W.presa(m).z);
        W.setState(m, "windup");
        W.marks.push({ mob: m, tiles: o.tiles, formas: o.formas, t: q.w, kind: "golpe", power: q.p, move: q });
        W.events.push({ k: "mark", id: m.id, tiles: o.tiles, formas: o.formas, t: q.w, name: q.name, color: "#ffd84a" });
      }
    }
  }
}
export function onAnger(W: TileWorld, m: Mob) {
  if (m.sim.tpl.boss) W.events.push({ k: "boss", id: m.id });
  if (traits(m).twin && !m.called) (m.called = true), W.bring(m, m.sim.tpl.id, 1, 0.5);
}
// caiu: devolve true se vai levantar de novo
export function onFall(W: TileWorld, m: Mob, skill: boolean): boolean {
  const t = traits(m), mates = () => near(W, m, 8).some((q) => q.sim.tpl.id === m.sim.tpl.id);
  const up = t.revive && !m.risen && !(t.smash && skill) ? t.revive : t.bond && (m.ups ?? 0) < 2 && mates() ? ([0.45, 5] as const) : null;
  if (!up) return false;
  m.risen = true;
  m.ups = (m.ups ?? 0) + 1;
  m.down = up[1];
  m.up = up[0];
  m.sim.hp = 0;
  m.dots = [];
  m.busy = 0;
  m.sim.shut = false;
  W.drop(m);
  W.setState(m, "dead");
  m.sim.deadT = 0;
  W.events.push({ k: "cry", id: m.id, text: t.bond ? "Vai levantar…" : "Ainda não acabou…" });
  return true;
}
export function rise(W: TileWorld, m: Mob, dt: number) {
  m.sim.deadT = Math.min(1.2, m.sim.deadT + dt);
  m.down! -= dt;
  if (traits(m).bond && !near(W, m, 9).some((q) => q.sim.tpl.id === m.sim.tpl.id)) return (m.down = undefined), W.bury(m); // ficou sozinho: agora cai de vez
  if (m.down! > 0) return;
  m.down = undefined;
  m.sim.hp = Math.round(m.sim.stats.hpMax * m.up!);
  m.sim.deadT = 0;
  m.angry = !W.me.dead;
  m.cd = 1;
  W.setState(m, "recover");
  W.events.push({ k: "cry", id: m.id, text: "Levantou!" });
}
export function onDeath(W: TileWorld, m: Mob) {
  const t = traits(m), spots: T[] = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (!W.map.blocked(m.x + i, m.z + j)) spots.push([m.x + i, m.z + j]);
  if (t.leave) for (const [x, z] of spots) pool(W, m, t.leave, x, z);
  if (t.split) W.bring(m, t.split[0], t.split[1], 1);
  if (t.boom) {
    const q: Move = { s: "volta", w: t.boom.w, p: t.boom.p, every: [0, 0], fx: t.boom.fx, pool: t.boom.pool };
    W.marks.push({ mob: m, tiles: spots, t: q.w, kind: "boom", power: q.p, move: q });
    W.events.push({ k: "mark", id: m.id, tiles: spots, formas: [disco(m.x, m.z, 1.5)], t: q.w, name: "Vai explodir!", color: colorOf(q) });
  }
}
export function boom(W: TileWorld, m: Mob, q: Move, tiles: T[]) {
  const me = W.me, hit = !me.dead && tiles.some(([x, z]) => x === me.x && z === me.z);
  W.nosAliados(tiles, m, q.p, q.fx, arcane(m, q));
  W.events.push({ k: "slam", x: m.x, z: m.z, r: 1 });
  if (q.pool) for (const [x, z] of tiles) pool(W, m, q.pool, x, z);
  if (!hit) return;
  const n = W.hitMe(m, q.p, true, arcane(m, q));
  if (n >= 0 && q.fx) apply(W, m, q.fx, n);
}
// a pessoa usou uma habilidade: quem copia, aprende
export function onCast(W: TileWorld, id: string) {
  const s = SKILL[id];
  if (!s.power) return;
  const k = s.kind === "rush" ? "melee" : s.kind === "ground" || s.kind === "leap" || s.kind === "curse" || s.kind === "totem" || s.kind === "trap" ? "blast" : s.kind;
  if (ECHO[k]) for (const m of W.mobs) if (m.angry && traits(m).copy === "habilidade" && !m.echo) m.echo = k;
}

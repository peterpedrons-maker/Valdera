import { MEC_CHEFE, type MecDef } from "./data/mec-chefes";
import { ACAO, type Dica, type Movel } from "./mec-acao";
import { cheb, DIRS, type Mob, type TileWorld } from "./tiles";

// Mecânica de chefe: o que cada tipo faz está em data/mec-chefes.ts, a regra pra criar outra em BESTIARIO.md.
// Três promessas: dá sempre tempo (o relógio nasce da distância que você tem que andar), quem estava preso é solto antes de começar, e
// enquanto ela dura o chefe não solta golpe marcado. As contas olham pra `W.gente()`: hoje é só você, amanhã é o grupo.
export interface Alvo { x: number; z: number; r: number; ok: boolean; n: number; cai: number } // `ok`: já pisado; `cai`: segundos até quebrar (Infinity: o que aguenta)
export interface MecViva {
  m: Mob; d: MecDef; t: number; dur: number; idade: number;
  l: Alvo[]; vez: number; // lugares desta rodada, e em qual rodada está
  olho: boolean; // quieto: está valendo agora
  esc: number; escMax: number; // escudo
  raio: number; // bomba: alcance; foge: até onde ir; isca: meia largura da corrida
  x: number; z: number; a: number; // foge: onde a corrente está presa; isca: rumo da corrida
  rota: [number, number][]; fora: number; mexeu: boolean; travou: boolean;
  // mecânicas de ação (mec-acao.ts): coisas que andam, sequência, em que passo está, o que leva na mão, e relógios de cada uma
  p: Movel[]; seq: number[]; passo: number; leva: number; sob: number; em: number; pisa: number; usou: boolean;
}
const ASSISTE = new Set(["memoria", "duelo", "quieto", "esconde"]);
const VEL = 4.5, DIAG = 1.35;
// quanto pesa o erro: ensina no Vale, machuca feio na mina, derruba do Esconderijo em diante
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
export const chao = (W: TileWorld, x: number, z: number) => [-1, 0, 1].every((i) => [-1, 0, 1].every((j) => !W.map.blocked(x + i, z + j)));
// sorteia `n` lugares limpos, longe uns dos outros, entre `a` e `b` segundos de caminhada
export function lugares(W: TileWorld, n: number, a: number, b: number, sep: number, longe?: [number, number, number]): Alvo[] {
  const me = W.me, d = anda(W, me.x, me.z), l: Alvo[] = [];
  const c = [...d].map(([k, t]) => [...k.split(",").map(Number), t] as [number, number, number]).filter(([x, z, t]) => t >= a && t <= b && chao(W, x, z) && (!longe || dist(x, z, longe[0], longe[1]) >= longe[2]));
  for (let tenta = 0; tenta < 260 && l.length < n && c.length; tenta++) {
    const [x, z] = c[W.rng.int(0, c.length - 1)], s = tenta < 160 ? sep : sep * 0.6;
    if (l.every((q) => dist(q.x, q.z, x, z) >= s)) l.push({ x, z, r: 1.5, ok: false, n: l.length + 1, cai: Infinity });
  }
  return l;
}
export const dentro = (q: { x: number; z: number; r: number }, x: number, z: number) => dist(q.x, q.z, x, z) <= q.r + 0.15;

export function zeraMec(W: TileWorld, m: Mob) {
  m.mecFeita = undefined;
  if (W.mecBoss?.m === m) W.mecBoss = null;
}
// chamada a cada instante por `habits`: devolve true se o chefe está ocupado com ela
export function mecanica(W: TileWorld, m: Mob, dt: number): boolean {
  const L = MEC_CHEFE[m.sim.tpl.id], v = W.mecBoss;
  if (!L) return false;
  if (v && v.m === m) return passa(W, v, dt);
  if (v || !m.angry || m.busy > 0 || m.rush || m.t < 1 || W.me.dead || (m.sim.actN ?? 0) < 1 || (m.mecT = (m.mecT ?? 0) - dt) > 0) return false;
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
function comeca(W: TileWorld, m: Mob, d: MecDef): boolean {
  const me = W.me, v: MecViva = { m, d, t: 0, dur: 0, idade: 0, l: [], vez: 1, olho: false, esc: 0, escMax: 0, raio: 0, x: m.x, z: m.z, a: 0, rota: [], fora: 0, mexeu: false, travou: false, p: [], seq: [], passo: 0, leva: 0, sob: 0, em: -1, pisa: 0, usou: false };
  if (!monta(W, v)) return false;
  // limpa a mesa: some todo vermelho dele, e o que prendia os pés
  W.marks = W.marks.filter((q) => q.mob !== m);
  m.next = undefined, m.busy = 0, m.hold = 0, m.stun = 0, m.path = [], (m.under = false), (m.sim.hide = false);
  for (const k of ["root", "stun", "slow", "confuse"] as const) delete W.st[k];
  W.slowT = 0;
  W.pools = W.pools.filter((p) => cheb(p.x, p.z, me.x, me.z) > 14);
  W.mecBoss = v;
  m.sim.act = "conjura", (m.sim.actN = (m.sim.actN ?? 0) + 1), (m.sim.vez = 0), (m.sim.tom = d.c);
  W.face(m, me.x, me.z);
  W.events.push({ k: "apaga", id: m.id }, { k: "mecboss", id: m.id, d, fase: "comeca" });
  return true;
}
// monta a rodada: onde ficam as coisas e quanto tempo se tem
function monta(W: TileWorld, v: MecViva): boolean {
  const { d, m } = v, me = W.me, lv = m.sim.level, folga = lv < 20 ? 1.6 : 1.4, longe = (l: Alvo[]) => { const c = anda(W, me.x, me.z); return Math.max(...l.map((q) => c.get(`${q.x},${q.z}`) ?? 9)); };
  const nova = ACAO[d.k];
  if (nova) return nova.monta(W, v);
  switch (d.k) {
    case "abrigo": {
      if (d.cola) { v.l = [{ x: m.x, z: m.z, r: 2.2, ok: false, n: 1, cai: Infinity }], (v.dur = folga + 2.8 + Math.max(0, dist(me.x, me.z, m.x, m.z) / VEL)); break; }
      const n = d.n ?? 1;
      { // nunca debaixo do corpo dele: o dragão tapava o círculo
        const fora = lugares(W, n, 0.7, n > 1 ? 2.2 : 2.4, n > 1 ? 4.2 : 0, [m.x, m.z, 2.4 + (m.sim.tpl.radius ?? 0.6)]);
        v.l = fora.length >= n ? fora : lugares(W, n, 0.7, n > 1 ? 2 : 2.4, n > 1 ? 4.2 : 0);
      }
      if (v.l.length < Math.min(2, n)) return false;
      // um aguenta; os outros quebram um a um. O último quebra com tempo de sobra pra chegar no que ficou
      const bom = W.rng.int(0, v.l.length - 1), c = anda(W, v.l[bom].x, v.l[bom].z), maior = Math.max(...v.l.map((q) => c.get(`${q.x},${q.z}`) ?? 2), longe([v.l[bom]]) * 0.6), fim = folga * 0.9 + maior * 1.35;
      const caem = v.l.filter((_, i) => i !== bom);
      v.dur = n > 1 ? 1.7 + caem.length * 0.75 + fim : folga + longe(v.l) * 1.3 + (v.vez > 1 ? 0.7 : 1);
      caem.forEach((q, i) => (q.cai = v.dur - fim - i * 0.75));
      break;
    }
    case "acompanha": {
      // um caminho que dá pra andar: três pontos, um depois do outro
      let x = me.x, z = me.z; v.rota = [[x, z]];
      for (let i = 0; i < 3; i++) {
        const c = [...anda(W, x, z, 8)].filter(([, t]) => t > 0.9 && t < 1.8).map(([k]) => k.split(",").map(Number)).filter(([a, b]) => chao(W, a, b));
        if (!c.length) break;
        const [a, b] = c[W.rng.int(0, c.length - 1)], p = W.path(x, z, a, b, 0, 600, true);
        v.rota.push(...p), ([x, z] = p.length ? p[p.length - 1] : [x, z]);
      }
      if (v.rota.length < 8) return false;
      v.l = [{ x: me.x, z: me.z, r: 1.7, ok: false, n: 1, cai: Infinity }];
      v.dur = 1.8 + v.rota.length / 2.1;
      break;
    }
    case "bomba": {
      v.raio = 3, v.dur = 5.2;
      const c = [...anda(W, me.x, me.z)].some(([k, t]) => { const [x, z] = k.split(",").map(Number); return t < 3 && dist(x, z, m.x, m.z) > 6; });
      if (!c) return false;
      break;
    }
    case "quieto": v.dur = 2.6 + (d.vezes ?? 1) * 1.7 + ((d.vezes ?? 1) - 1) * 1.5; break;
    case "escudo": v.escMax = v.esc = m.sim.stats.hpMax * 0.027 * W.gente().length, v.dur = 14; break;
    case "pisa": {
      v.l = lugares(W, d.n ?? 3, 0.45, 2.2, 3.4).map((q) => ({ ...q, r: 0.95 }));
      if (v.l.length < Math.min(3, d.n ?? 3)) return false;
      // o tempo é o do passeio inteiro, na ordem pedida ou na mais curta
      let x = me.x, z = me.z, soma = 0; const falta = [...v.l];
      while (falta.length) { const c = anda(W, x, z), q = d.ordem ? falta[0] : falta.reduce((p, k) => ((c.get(`${k.x},${k.z}`) ?? 9) < (c.get(`${p.x},${p.z}`) ?? 9) ? k : p)); soma += (c.get(`${q.x},${q.z}`) ?? 4) + 0.12, ([x, z] = [q.x, q.z]), falta.splice(falta.indexOf(q), 1); }
      v.dur = folga + 1 + soma * 1.35;
      break;
    }
    case "foge": {
      const c = [...anda(W, me.x, me.z)].map(([k, t]) => { const [x, z] = k.split(",").map(Number); return [dist(x, z, m.x, m.z), t] as const; }), ate = Math.max(...c.filter(([, t]) => t < 3.6).map(([r]) => r));
      if (ate < 5) return false;
      // da metade pra frente a corrente estica e pesa: você anda mais devagar
      v.raio = Math.min(9, ate - 0.6), v.dur = folga + 1.6 + Math.min(...c.filter(([r]) => r >= v.raio).map(([, t]) => t)) * 1.9;
      break;
    }
    case "isca": {
      v.raio = 1.2;
      // só valem postes com lugar pra ficar atrás, na linha do chefe
      v.l = lugares(W, 24, 0.2, 2.6, 1.6, [m.x, m.z, 2.6]).filter((q) => atras(W, v, q) && dist(q.x, q.z, m.x, m.z) < 6.5).filter((q, i, l) => l.slice(0, i).every((p) => dist(p.x, p.z, q.x, q.z) > 3)).slice(0, d.n ?? 3).map((q) => ({ ...q, r: 0.8 }));
      if (!v.l.length) return false;
      v.dur = v.vez === 1 ? 3.4 : 2.6;
      break;
    }
  }
  return true;
}
// o quadrado logo atrás do poste, visto do chefe
function atras(W: TileWorld, v: MecViva, q: Alvo): [number, number] | null {
  const a = Math.atan2(q.x - v.m.x, q.z - v.m.z);
  for (const r of [1.6, 2.2]) { const x = Math.round(q.x + Math.sin(a) * r), z = Math.round(q.z + Math.cos(a) * r); if (!W.map.blocked(x, z)) return [x, z]; }
  return null;
}
function passa(W: TileWorld, v: MecViva, dt: number): boolean {
  const { d, m } = v, me = W.me;
  v.t += dt, v.idade += dt, m.stun = 0;
  if (me.dead || !m.angry) return fim(W, v, null), true;
  const resta = v.dur - v.t, luta = d.k === "bomba"; // com a bomba em você ele vem atrás, devagar
  if (!luta && d.k !== "isca") m.hold = 0.2, (m.sim.hold = 0.2);
  if (ASSISTE.has(d.k)) for (const q of W.mobs) if (q !== m && q.angry && q.busy <= 0) q.hold = Math.max(q.hold ?? 0, 0.15); // pedem atenção inteira: os ajudantes param pra ver
  const nova = ACAO[d.k];
  if (nova) {
    const foi = m.sim.state;
    nova.passa(W, v, dt);
    if (W.mecBoss === v && d.k !== "persegue" && (m.t >= 1 || foi === "recover")) W.setState(m, "recover");
    return true;
  }
  switch (d.k) {
    case "abrigo": {
      for (const q of v.l) if (q.cai !== Infinity && !q.ok && v.t >= q.cai) (q.ok = true), W.events.push({ k: "mecboss", id: m.id, d, fase: "quebra", x: q.x, z: q.z });
      if (resta > 0) break;
      const bom = v.l.find((q) => q.cai === Infinity)!, ruim = !dentro(bom, me.x, me.z);
      W.events.push({ k: "mecboss", id: m.id, d, fase: "estoura", x: bom.x, z: bom.z });
      if (ruim) return castiga(W, v, 1.25), fim(W, v, false), true;
      if (v.vez < (d.vezes ?? 1)) { v.vez++, (v.t = 0); if (monta(W, v)) return W.events.push({ k: "mecboss", id: m.id, d, fase: "outra" }), true; }
      return fim(W, v, true), true;
    }
    case "acompanha": {
      const q = v.l[0], u = Math.max(0, (v.t - 1.8) * 2.1), i = Math.min(v.rota.length - 1, Math.floor(u)), j = Math.min(v.rota.length - 1, i + 1), f = Math.min(1, u - i), [a, b] = v.rota[i], [c, e] = v.rota[j];
      (q.x = a + (c - a) * f), (q.z = b + (e - b) * f);
      if (v.t > 1.8 && !dentro(q, me.pos.x, me.pos.z)) { if ((v.fora += dt) > 0.55) (v.fora = 0), (v.mexeu = true), castiga(W, v, 0.34); }
      else v.fora = Math.max(0, v.fora - dt);
      if (resta <= 0 || me.dead) return fim(W, v, !v.mexeu && !me.dead), true;
      break;
    }
    case "bomba":
      if (resta > 0) break;
      {
        // sozinha quase não dói; cada um por perto soma, e o chefe vale por dois
        const perto = W.mobs.filter((q) => q.sim.state !== "dead" && dist(q.x, q.z, me.x, me.z) <= v.raio + (q === m ? 0.5 : 0)), n = perto.reduce((s, q) => s + (q === m ? 2 : 1), W.gente().length - 1);
        W.events.push({ k: "mecboss", id: m.id, d, fase: "estoura", x: me.x, z: me.z });
        for (const q of perto) if (q !== m) q.sim.hp > 1 && W.fere(q, q.sim.stats.hpMax * 0.7);
        castiga(W, v, n ? 0.25 + n * 0.5 : 0.1, !n);
        return fim(W, v, !n), true;
      }
    case "quieto": {
      // 2,6 s de aviso; depois vale por 1,7 s, descansa 1,5 s, vale de novo…
      const u = v.t - 2.6, k = Math.floor(u / 3.2), vale = u >= 0 && u - k * 3.2 < 1.7;
      if (vale && !v.olho) (v.olho = true), (v.fora = 0), (v.vez = k + 1), (v.travou = false), W.events.push({ k: "mecboss", id: m.id, d, fase: "olha" });
      else if (!vale && v.olho) (v.olho = false), W.events.push({ k: "mecboss", id: m.id, d, fase: "relaxa" });
      if (vale) {
        me.atk = Math.max(me.atk, 0.2); // o golpe automático segura sozinho: só conta o que você decide fazer
        v.fora += dt;
        if (v.fora > 0.28 && !v.travou && (me.t < 1 || W.agiu)) {
          // ninguém explica: o primeiro passo em falso dói e ensina, sem derrubar. Do segundo em diante é pra valer
          const antes = v.mexeu;
          (v.travou = true), (v.mexeu = true), W.events.push({ k: "mecboss", id: m.id, d, fase: "estoura", x: me.x, z: me.z }), castiga(W, v, antes ? 0.62 : 0.3, !antes);
        }
      }
      if (resta <= 0 || me.dead) return fim(W, v, !v.mexeu && !me.dead), true;
      break;
    }
    case "escudo":
      if (v.esc <= 0) return fim(W, v, true), true;
      if (resta > 0) break;
      if (d.cura) { m.sim.hp = Math.min(m.sim.stats.hpMax, m.sim.hp + m.sim.stats.hpMax * d.cura); W.events.push({ k: "mend", id: m.id, n: Math.round(m.sim.stats.hpMax * d.cura) }); }
      else W.events.push({ k: "mecboss", id: m.id, d, fase: "estoura", x: m.x, z: m.z }), castiga(W, v, 0.4 + 0.85 * (v.esc / v.escMax));
      return fim(W, v, false), true;
    case "pisa": {
      const vez = v.l.find((q) => !q.ok);
      for (const q of v.l) {
        if (q.ok || !dentro(q, me.x, me.z)) continue;
        if (d.ordem && q !== vez) { if (!v.travou) (v.travou = true), W.events.push({ k: "mecboss", id: m.id, d, fase: "errado", x: q.x, z: q.z }); continue; }
        (q.ok = true), (v.travou = false), W.events.push({ k: "mecboss", id: m.id, d, fase: "pisou", x: q.x, z: q.z });
      }
      if (v.l.every((q) => q.ok)) return fim(W, v, true), true;
      if (resta > 0) break;
      const falta = v.l.filter((q) => !q.ok);
      for (const q of falta) W.events.push({ k: "mecboss", id: m.id, d, fase: "estoura", x: q.x, z: q.z });
      if (d.chama) for (const q of falta) W.bring(m, d.chama[0], 1, 0.6, [q.x, q.z]);
      castiga(W, v, (d.chama ? 0.25 : 0.42) * falta.length + 0.1);
      return fim(W, v, false), true;
    }
    case "foge":
      if (dist(me.x, me.z, v.x, v.z) >= v.raio) return (W.slowT = 0), fim(W, v, true), true;
      if (dist(me.x, me.z, v.x, v.z) > v.raio * 0.5) W.slowT = 0.15;
      if (resta > 0) break;
      W.events.push({ k: "mecboss", id: m.id, d, fase: "estoura", x: me.x, z: me.z });
      castiga(W, v, 1.15);
      return fim(W, v, false), true;
    case "isca": {
      if (m.t < 1) return W.setState(m, "charge"), true;
      m.rush = false;
      if (v.travou) {
        // terminou a corrida: conferiu se bateu
        v.travou = false;
        if (v.mexeu) return fim(W, v, true), true;
        if (v.vez >= 3) return castiga(W, v, 0), fim(W, v, false), true;
        v.vez++, (v.t = 0);
        if (!monta(W, v)) return fim(W, v, false), true;
        W.events.push({ k: "mecboss", id: m.id, d, fase: "outra" });
        return true;
      }
      if (resta > 0.45) v.a = Math.atan2(me.x - m.x, me.z - m.z), W.face(m, me.x, me.z); // mira em você até quase a hora
      if (resta > 0) { W.setState(m, "recover"); return true; }
      corre(W, v);
      return true;
    }
  }
  if (luta) { m.calm = 1; for (const q of W.mobs) q.mole = q === m || q.called; return false; }
  m.t >= 1 && W.setState(m, "recover");
  return true;
}
function corre(W: TileWorld, v: MecViva) {
  const { m, d } = v, me = W.me, s = Math.sin(v.a), c = Math.cos(v.a), ao = (x: number, z: number) => (x - m.x) * s + (z - m.z) * c, lado = (x: number, z: number) => Math.abs((x - m.x) * c - (z - m.z) * s);
  let ate = 0; for (let f = 1; f <= 10; f += 0.5) { if (W.map.blocked(Math.round(m.x + s * f), Math.round(m.z + c * f))) break; ate = f; }
  const poste = v.l.filter((q) => lado(q.x, q.z) <= 1 && ao(q.x, q.z) > 0.5 && ao(q.x, q.z) <= ate).sort((a, b) => ao(a.x, a.z) - ao(b.x, b.z))[0], L = poste ? Math.max(0.5, ao(poste.x, poste.z) - 0.6) : ate, eu = ao(me.x, me.z);
  if (lado(me.x, me.z) <= v.raio && eu > 0 && eu <= L + 0.6) castiga(W, v, 0.55);
  let to: [number, number] | null = null; for (let f = 1; f <= L; f += 0.5) { const x = Math.round(m.x + s * f), z = Math.round(m.z + c * f); if (W.free(x, z)) to = [x, z]; }
  if (to) W.slide(m, ...to, 0.05 * cheb(m.x, m.z, ...to) + 0.14), (m.rush = true);
  (v.travou = true), (v.mexeu = !!poste);
  W.events.push({ k: "mecboss", id: m.id, d, fase: poste ? "bateu" : "passou", x: poste?.x ?? to?.[0] ?? m.x, z: poste?.z ?? to?.[1] ?? m.z });
}
export function castiga(W: TileWorld, v: MecViva, k: number, leve = false) {
  if (k > 0) W.castigo(Math.round(W.ch.stats.hpMax * k * (leve ? 1 : peso(v.m.sim.level))), v.m, leve);
}
export function fim(W: TileWorld, v: MecViva, ok: boolean | null) {
  const { m, d } = v;
  W.mecBoss = null;
  for (const q of W.mobs) q.mole = false;
  m.sim.hide = false;
  (m.hold = 0), (m.calm = 1.2), (m.mecT = 5), (m.rush = false);
  if (ok) (m.stun = 3), (m.sim.hold = 0); // acertou: ele fica aberto, é a sua hora de bater
  else if (ok === false && d.k === "isca") (m.warT = 8), (m.warV = 25);
  W.events.push({ k: "mecboss", id: m.id, d, fase: ok ? "certo" : ok === false ? "errou" : "acaba" });
}
// pra onde um jogador esperto iria agora: usado pelos testes e pela filmagem (tools/filma-chefe.mjs)
export function dica(W: TileWorld): Dica {
  const v = W.mecBoss, me = W.me;
  if (!v) return null;
  const { d, m } = v, perto = (l: { x: number; z: number }[]) => l.reduce((a, b) => (dist(b.x, b.z, me.x, me.z) < dist(a.x, a.z, me.x, me.z) ? b : a)), livre = (f: (x: number, z: number) => number) => { let best = { x: me.x, z: me.z }, p = -9e9; for (const [k, t] of anda(W, me.x, me.z)) { const [x, z] = k.split(",").map(Number), n = f(x, z) - t; if (n > p && (W.free(x, z) || (x === me.x && z === me.z))) (p = n), (best = { x, z }); } return best; };
  const nova = ACAO[d.k];
  if (nova) return nova.dica(W, v);
  if (d.k === "escudo") return "bate";
  if (d.k === "quieto") return v.olho || v.dur - v.t < 0.1 || ((v.t - 2.6) % 3.2) > 2.7 || (v.t > 2.1 && v.t < 2.7) ? "parado" : "bate";
  if (d.k === "abrigo") { const b = v.l.filter((q) => !q.ok); return dentro({ ...perto(b), r: d.cola ? 1.6 : 0.6 }, me.x, me.z) ? "bate" : d.cola ? livre((x, z) => -Math.max(0, dist(x, z, m.x, m.z) - 1.5) * 9) : perto(b); }
  if (d.k === "acompanha") { const u = Math.min(v.rota.length - 1, Math.max(0, Math.round((v.t - 1.8) * 2.1 + 0.9))); const [x, z] = v.rota[u]; return { x, z }; }
  if (d.k === "bomba") return livre((x, z) => Math.min(7, dist(x, z, m.x, m.z)) * 3);
  if (d.k === "pisa") return d.ordem ? v.l.find((q) => !q.ok)! : perto(v.l.filter((q) => !q.ok));
  if (d.k === "foge") return livre((x, z) => Math.min(v.raio + 1, dist(x, z, v.x, v.z)) * 3);
  const l = v.l.map((q) => atras(W, v, q)).filter((q): q is [number, number] => !!q).map(([x, z]) => ({ x, z }));
  return l.length ? perto(l) : null;
}

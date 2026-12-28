import type { TipoMec } from "./data/mec-chefes";
import { anda, castiga, chao, dentro, dist, fim, lugares, type Alvo, type MecViva } from "./mec-chefe";
import { cheb, DIRS, type TileWorld } from "./tiles";

// Mecânica de AÇÃO: aqui ninguém se salva parado no lugar certo. Barrar o que chega, repetir a música, levar o fogo, achar em qual ele se
// escondeu, dar a volta nele, cortar o fio, aparar no tempo, empurrar o tronco em cima dele, resistir ao puxão, correr com a mó, alcançar
// quem foge. Cada tipo é uma entrada de `ACAO`: monta (a sala serve?), passa (um instante) e dica (o que faria quem já entendeu: testes).
export type Dica = { x: number; z: number } | "parado" | "bate" | "agora" | null; // "agora": use uma habilidade neste instante
export interface Movel { x: number; z: number; vx: number; vz: number; cai: number; ok: boolean } // coisa que anda sozinha; `cai`: quando ela parte
interface Acao { monta(W: TileWorld, v: MecViva): boolean; passa(W: TileWorld, v: MecViva, dt: number): void; dica(W: TileWorld, v: MecViva): Dica }
const { sin, cos, atan2, PI, max, min, abs, round, floor } = Math;
const volta = (a: number) => atan2(sin(a), cos(a));
const diz = (W: TileWorld, v: MecViva, fase: "pisou" | "errado" | "estoura" | "quebra" | "bateu" | "acende" | "pegou" | "apagou" | "aparou" | "bloqueia" | "engoliu" | "vira", x: number, z: number, n = 0) => void W.events.push({ k: "mecboss", id: v.m.id, d: v.d, fase, x, z, n });
// errou: a primeira vez dói e ensina, sem derrubar
const erra = (W: TileWorld, v: MecViva, k: number) => { const antes = v.mexeu; (v.mexeu = true), v.fora++, castiga(W, v, antes ? k : k * 0.55, !antes); };
// o quadrado livre mais perto de um ponto qualquer, contando a caminhada
function ate(W: TileWorld, x: number, z: number): { x: number; z: number } {
  const me = W.me; let best = { x: me.x, z: me.z }, p = 9e9;
  for (const [k, t] of anda(W, me.x, me.z, 11)) { const [a, b] = k.split(",").map(Number), n = dist(a, b, x, z) * 9 + t; if (n < p && (W.free(a, b) || (a === me.x && b === me.z))) (p = n), (best = { x: a, z: b }); }
  return best;
}
// leva o jogador (ou o chefe) pra um quadrado, sem perder pra onde ele ia
function arrasta(W: TileWorld, x: number, z: number, dur: number) {
  const me = W.me, f = me.path[me.path.length - 1];
  W.slide(me, x, z, dur);
  if (f) me.path = W.path(x, z, f[0], f[1], 0, 500);
}
const livrePerto = (W: TileWorld, x: number, z: number): [number, number] | null => {
  for (let r = 0; r <= 3; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (max(abs(a), abs(b)) === r && W.free(round(x) + a, round(z) + b)) return [round(x) + a, round(z) + b];
  return null;
};
const pos = (W: TileWorld) => W.me.pos;

export const ACAO: Partial<Record<TipoMec, Acao>> = {
  // ---------------------------------------------------------------- vêm até ele, um por um: ponha-se no caminho
  intercepta: {
    monta(W, v) {
      const { m, d } = v, n = d.n ?? 6, c = [...anda(W, W.me.x, W.me.z)].map(([k]) => k.split(",").map(Number)).filter(([x, z]) => { const r = dist(x, z, m.x, m.z); return r >= 5.5 && r <= 9; });
      for (let i = 0; i < n * 30 && v.p.length < n && c.length; i++) {
        const [x, z] = c[W.rng.int(0, c.length - 1)], u = v.p[v.p.length - 1];
        // nem os dois do mesmo canto, nem um de cada ponta da sala
        if (u && i % 30 < 24 && (dist(x, z, u.x, u.z) < 3 || abs(volta(atan2(x - m.x, z - m.z) - atan2(u.x - m.x, u.z - m.z))) > 2.3)) continue;
        v.p.push({ x, z, vx: 0, vz: 0, cai: 1.2 + v.p.length * 1.25, ok: false });
      }
      v.dur = max(...v.p.map((q) => q.cai + dist(q.x, q.z, m.x, m.z) / 1.25)) + 0.8;
      return v.p.length >= 4;
    },
    passa(W, v, dt) {
      const { m } = v, me = pos(W);
      for (const q of v.p) {
        if (q.ok || v.t < q.cai) continue;
        const r = dist(q.x, q.z, m.x, m.z) || 1;
        (q.vx = ((m.x - q.x) / r) * 1.25), (q.vz = ((m.z - q.z) / r) * 1.25), (q.x += q.vx * dt), (q.z += q.vz * dt);
        if (dist(q.x, q.z, me.x, me.z) <= 1) (q.ok = true), diz(W, v, "pisou", q.x, q.z);
        else if (r <= 1) {
          (q.ok = true), v.fora++, diz(W, v, "engoliu", m.x, m.z);
          const n = m.sim.stats.hpMax * 0.012;
          (m.sim.hp = min(m.sim.stats.hpMax, m.sim.hp + n)), W.events.push({ k: "mend", id: m.id, n: round(n) }), castiga(W, v, 0.16);
        }
      }
      if (v.p.every((q) => q.ok)) fim(W, v, v.fora <= 1);
    },
    dica(W, v) {
      const l = v.p.filter((q) => !q.ok && v.t > q.cai - 0.7).sort((a, b) => dist(a.x, a.z, v.m.x, v.m.z) - dist(b.x, b.z, v.m.x, v.m.z));
      return l.length ? ate(W, l[0].x + l[0].vx * 0.5, l[0].z + l[0].vz * 0.5) : "bate";
    },
  },
  // ---------------------------------------------------------------- ele mostra a ordem uma vez; repita
  memoria: {
    monta(W, v) {
      const n = v.d.n ?? 4;
      v.l = lugares(W, n, 0.35, 1.9, 3).map((q) => ({ ...q, r: 0.85 }));
      if (v.l.length < 3) return false;
      v.seq = v.l.map((_, i) => i).sort(() => W.rng.range(-1, 1));
      v.sob = 1 + v.l.length * 0.8 + 0.2;
      let x = W.me.x, z = W.me.z, s = 0;
      for (const i of v.seq) { const q = v.l[i]; (s += anda(W, x, z).get(`${q.x},${q.z}`) ?? 2), (x = q.x), (z = q.z); }
      v.dur = v.sob + 2.4 + s * 1.5 + v.l.length * 0.6;
      return true;
    },
    passa(W, v, dt) {
      const me = pos(W), n = v.l.length;
      if (v.t < v.sob) {
        const i = floor((v.t - 1) / 0.8), u = v.t - 1 - i * 0.8, novo = i >= 0 && i < n && u < 0.62 ? v.seq[i] : -1;
        if (novo >= 0 && novo !== v.em) diz(W, v, "acende", v.l[novo].x, v.l[novo].z, novo);
        return void (v.em = novo);
      }
      if (v.vez !== 2) (v.vez = 2), (v.em = -1), (v.usou = true), diz(W, v, "vira", v.m.x, v.m.z);
      const i = v.l.findIndex((q) => dist(q.x, q.z, me.x, me.z) <= q.r);
      if (i !== v.em) (v.em = i), (v.pisa = 0), (v.usou = false);
      else if (i >= 0 && !v.usou && (v.pisa += dt) > 0.36) { // passar correndo por cima não conta: tem que parar nela
        v.usou = true;
        const q = v.l[i];
        if (i === v.seq[v.passo]) {
          (q.ok = true), diz(W, v, "acende", q.x, q.z, i);
          if (++v.passo === n) return fim(W, v, true);
        } else if (!q.ok) {
          diz(W, v, "errado", q.x, q.z), erra(W, v, 0.5);
          if (v.fora >= 3) return fim(W, v, false);
          (v.passo = 0), (v.vez = 1), (v.t = 0.3), v.l.forEach((p) => (p.ok = false)); // ele mostra de novo
        }
      }
      if (v.t >= v.dur) diz(W, v, "estoura", W.me.x, W.me.z), castiga(W, v, 0.9), fim(W, v, false);
    },
    dica: (_, v) => (v.t < v.sob ? "bate" : v.l[v.seq[v.passo]]),
  },
  // ---------------------------------------------------------------- um fogo ficou aceso: leve ele aos que apagaram, antes que morra na mão
  carrega: {
    monta(W, v) {
      const n = v.d.n ?? 3, f = lugares(W, 1, 0.2, 1.4, 0, [v.m.x, v.m.z, 2])[0];
      if (!f) return false;
      (v.x = f.x), (v.z = f.z), (v.raio = 3.6);
      const c = anda(W, f.x, f.z);
      v.l = lugares(W, 30, 0.3, 2.8, 1.5, [f.x, f.z, 3.5]).filter((q) => (c.get(`${q.x},${q.z}`) ?? 9) < 2.3).filter((q, i, l) => l.slice(0, i).every((p) => dist(p.x, p.z, q.x, q.z) > 3.4)).slice(0, n).map((q) => ({ ...q, r: 1 }));
      if (v.l.length < 2) return false;
      v.dur = 3 + v.l.reduce((s, q) => s + (c.get(`${q.x},${q.z}`) ?? 2) * 2, 0) * 1.15;
      return true;
    },
    passa(W, v, dt) {
      const me = pos(W);
      if (v.leva > 0 && (v.leva -= dt) <= 0) (v.leva = 0), diz(W, v, "apagou", me.x, me.z);
      if (dist(me.x, me.z, v.x, v.z) <= 1.1) { if (v.leva <= 0) diz(W, v, "pegou", v.x, v.z); v.leva = v.raio; }
      if (v.leva > 0) for (const q of v.l) if (!q.ok && dentro(q, me.x, me.z)) (q.ok = true), diz(W, v, "pisou", q.x, q.z);
      const falta = v.l.filter((q) => !q.ok).length;
      if (!falta) return fim(W, v, true);
      if (v.t >= v.dur) diz(W, v, "estoura", v.m.x, v.m.z), castiga(W, v, 0.25 + 0.4 * falta), fim(W, v, false);
    },
    dica(W, v) {
      const c = anda(W, W.me.x, W.me.z), q = v.l.filter((p) => !p.ok).sort((a, b) => (c.get(`${a.x},${a.z}`) ?? 9) - (c.get(`${b.x},${b.z}`) ?? 9))[0];
      return v.leva > 0 && (c.get(`${q.x},${q.z}`) ?? 9) * 1.1 < v.leva ? q : { x: v.x, z: v.z };
    },
  },
  // ---------------------------------------------------------------- entrou num deles e embaralhou: em qual está?
  esconde: {
    monta(W, v) {
      const n = v.d.n ?? 4;
      v.l = lugares(W, n, 0.5, 2, 2.8).map((q) => ({ ...q, r: 1.15 }));
      if (v.l.length < 3) return false;
      v.passo = W.rng.int(0, v.l.length - 1);
      v.p = v.l.map((q) => ({ x: q.x, z: q.z, vx: 0, vz: 0, cai: 0, ok: false })); // os lugares fixos
      for (let i = 0, u = -1; i < 5; i++) { let a = W.rng.int(0, v.l.length - 1); if (i % 2 === 0) a = v.passo; let b = a; while (b === a || b === u) b = W.rng.int(0, v.l.length - 1); v.seq.push(a, b), (u = v.l.length > 3 ? b : -1); }
      (v.sob = 1.7 + (v.seq.length / 2) * 0.85), (v.dur = v.sob + 7), (W.target = null);
      return true;
    },
    passa(W, v) {
      const { m } = v, me = pos(W), S = v.p;
      m.sim.hide = true;
      if (v.t < v.sob + 0.05) {
        // cada troca: os dois se cruzam em arco, um por cima e outro por baixo
        const ord = v.l.map((_, i) => i), k = max(0, (min(v.t, v.sob) - 1.7) / 0.85), agora = floor(k), f = min(1, (k - agora) / 0.86), u = f * f * (3 - 2 * f);
        if (agora !== v.em && k > 0 && agora < v.seq.length / 2) (v.em = agora), diz(W, v, "vira", S[ord[0]].x, S[ord[0]].z);
        for (let i = 0; i < agora && i < v.seq.length / 2; i++) { const a = v.seq[i * 2], b = v.seq[i * 2 + 1]; [ord[a], ord[b]] = [ord[b], ord[a]]; }
        v.l.forEach((q, i) => ((q.x = S[ord[i]].x), (q.z = S[ord[i]].z)));
        if (agora < v.seq.length / 2 && k > 0) {
          const [a, b] = [v.seq[agora * 2], v.seq[agora * 2 + 1]], A = S[ord[a]], B = S[ord[b]], r = dist(A.x, A.z, B.x, B.z) || 1, nx = -(B.z - A.z) / r, nz = (B.x - A.x) / r, h = sin(u * PI) * min(1.4, r * 0.3);
          (v.l[a].x = A.x + (B.x - A.x) * u + nx * h), (v.l[a].z = A.z + (B.z - A.z) * u + nz * h), (v.l[b].x = B.x + (A.x - B.x) * u - nx * h), (v.l[b].z = B.z + (A.z - B.z) * u - nz * h);
        }
        return;
      }
      const sai = (ok: boolean) => { const q = v.l[v.passo], l = livrePerto(W, q.x, q.z); (m.sim.hide = false), l && W.slide(m, ...l, 0.12), diz(W, v, ok ? "bateu" : "estoura", q.x, q.z), ok || castiga(W, v, 0.9), fim(W, v, ok), (W.target ??= m); };
      for (const [i, q] of v.l.entries()) if (!q.ok && dentro(q, me.x, me.z)) {
        if (i === v.passo) return sai(true);
        (q.ok = true), diz(W, v, "quebra", q.x, q.z), erra(W, v, 0.42);
      }
      if (v.t >= v.dur) sai(false);
    },
    dica: (W, v) => (v.t < v.sob ? "parado" : ate(W, v.l[v.passo].x, v.l[v.passo].z)),
  },
  // ---------------------------------------------------------------- a frente é uma parede: só entra pelas costas, e ele vai se virando
  costas: {
    monta(W, v) {
      const { m } = v;
      if (DIRS.filter(([a, b]) => W.free(m.x + a, m.z + b) || (W.me.x === m.x + a && W.me.z === m.z + b)).length < 6) return false;
      (v.escMax = v.esc = m.sim.stats.hpMax * 0.017 * W.gente().length), (v.dur = 16), (v.a = atan2(W.me.x - m.x, W.me.z - m.z));
      return true;
    },
    passa(W, v, dt) {
      const { m } = v, q = volta(atan2(W.me.x - m.x, W.me.z - m.z) - v.a), vel = v.t % 4.6 < 3 ? 1.05 : 0; // de tempo em tempo ele para e respira
      v.a += max(-vel * dt, min(vel * dt, q)), (m.facing = v.a), (m.sim.facing = v.a);
      if (v.esc <= 0) return fim(W, v, true);
      if (v.t >= v.dur) diz(W, v, "estoura", m.x, m.z), castiga(W, v, 0.4 + 0.7 * (v.esc / v.escMax)), fim(W, v, false);
    },
    dica(W, v) {
      const { m } = v, d = dist(W.me.x, W.me.z, m.x, m.z);
      if (peloLado(W, v) && d < 6 && W.sees(W.me.x, W.me.z, m.x, m.z) && cheb(W.me.x, W.me.z, m.x, m.z) <= W.range) return "bate";
      let best: Dica = "bate", p = 9e9;
      const c = anda(W, W.me.x, W.me.z, 8);
      for (const [a, b] of DIRS) { const x = m.x + a, z = m.z + b, t = c.get(`${x},${z}`); if (t === undefined || !W.free(x, z)) continue; const n = t - abs(volta(atan2(a, b) - v.a)) * 2.4; if (n < p) (p = n), (best = { x, z }); }
      return best;
    },
  },
  // ---------------------------------------------------------------- quatro fios alimentam ele: atravesse cada um
  corta: {
    monta(W, v) {
      const { m, d } = v, n = d.n ?? 4;
      if (DIRS.filter(([a, b]) => !W.map.blocked(m.x + a * 2, m.z + b * 2)).length < 6) return false;
      const a0 = atan2(W.me.x - m.x, W.me.z - m.z) + PI / n;
      (v.raio = 5.5), (v.l = Array.from({ length: n }, (_, i) => ({ x: 0, z: 0, r: 0, ok: false, n: a0 + (i / n) * 2 * PI, cai: Infinity })));
      v.dur = 3.4 + dist(W.me.x, W.me.z, m.x, m.z) / 4.5 + n * 1.35;
      return true;
    },
    passa(W, v, dt) {
      const { m } = v, me = pos(W), rx = me.x - m.x, rz = me.z - m.z;
      for (const q of v.l) {
        (q.n += dt * (v.vez === 1 ? 0.2 : -0.42)), (q.x = m.x + sin(q.n) * v.raio), (q.z = m.z + cos(q.n) * v.raio);
        if (q.ok) continue;
        const f = rx * sin(q.n) + rz * cos(q.n), l = abs(rx * cos(q.n) - rz * sin(q.n));
        if (v.t > 0.9 && f > 0.6 && f < v.raio + 0.4 && l < 0.5) (q.ok = true), diz(W, v, "pisou", me.x, me.z);
        else m.sim.hp = min(m.sim.stats.hpMax, m.sim.hp + m.sim.stats.hpMax * 0.0012 * dt);
      }
      const falta = v.l.filter((q) => !q.ok).length;
      if (!falta && v.vez === 1) return (v.vez = 2), (v.t = 0.2), v.l.forEach((q) => ((q.ok = false), (q.n += PI / v.l.length))), void diz(W, v, "vira", m.x, m.z); // amarra tudo de novo, girando ao contrário
      if (!falta) return fim(W, v, true);
      if (v.t >= v.dur) diz(W, v, "estoura", m.x, m.z), castiga(W, v, 0.1 + 0.32 * falta), fim(W, v, false);
    },
    dica(W, v) {
      const eu = atan2(W.me.x - v.m.x, W.me.z - v.m.z), q = v.l.filter((p) => !p.ok).sort((a, b) => abs(volta(a.n - eu)) - abs(volta(b.n - eu)))[0], a = q.n + (v.vez === 1 ? 0.1 : -0.2);
      return ate(W, v.m.x + sin(a) * 2, v.m.z + cos(a) * 2);
    },
  },
  // ---------------------------------------------------------------- duelo: use uma habilidade no instante em que o golpe chega
  duelo: {
    monta(W, v) {
      (v.dur = 1.6 + (v.d.n ?? 3) * GOLPE), (v.passo = -1);
      const { m } = v, me = W.me;
      if (cheb(m.x, m.z, me.x, me.z) > 1) { const l = DIRS.map(([a, b]) => [me.x + a, me.z + b] as [number, number]).filter(([x, z]) => W.free(x, z)).sort((a, b) => dist(...a, m.x, m.z) - dist(...b, m.x, m.z))[0]; if (!l) return false; W.slide(m, ...l, 0.3); }
      return true;
    },
    passa(W, v) {
      const { m } = v, u = v.t - 1.6, k = floor(u / GOLPE), w = u - k * GOLPE;
      W.face(m, W.me.x, W.me.z);
      if (u < 0) return;
      if (k !== v.passo && v.t < v.dur) (v.passo = k), (v.usou = false), (v.travou = false), (v.em = 0);
      if (W.agiu && !v.usou && !v.travou) {
        if (w > JANELA[0] && w < JANELA[1]) (v.usou = true), diz(W, v, "aparou", W.me.x, W.me.z);
        else if (w > 0.45 && w < JANELA[0]) (v.travou = true), diz(W, v, "errado", W.me.x, W.me.z); // cedo demais: gastou a guarda
      }
      if (v.em === 0 && w > JANELA[0] - 0.12) (v.em = 1), (m.sim.act = `bate${(k % 3) + 1}`), (m.sim.actN = (m.sim.actN ?? 0) + 1), diz(W, v, "vira", m.x, m.z);
      if (v.em === 1 && w >= JANELA[1]) (v.em = 2), v.usou || (diz(W, v, "bateu", W.me.x, W.me.z), erra(W, v, 0.45));
      if (v.t >= v.dur) fim(W, v, v.fora <= 1);
    },
    dica: (_, v) => { const u = v.t - 1.6, w = u - floor(u / GOLPE) * GOLPE; return u > 0 && !v.usou && !v.travou && w > JANELA[0] + 0.06 && w < JANELA[1] ? "agora" : "parado"; },
  },
  // ---------------------------------------------------------------- a coisa pesada está solta: empurre em cima dele
  empurra: {
    monta: (W, v) => { (v.dur = 18), (v.raio = 9); return solta(W, v); },
    passa(W, v, dt) {
      const { m } = v, me = pos(W), q = v.p[0];
      if (v.leva > 0) {
        (q.x += q.vx * dt), (q.z += q.vz * dt), (v.leva -= v.raio * dt);
        if (dist(q.x, q.z, m.x, m.z) <= 1.35) {
          diz(W, v, "bateu", q.x, q.z), (v.leva = 0), v.passo++;
          if (v.passo >= (v.d.n ?? 2) || !solta(W, v)) return fim(W, v, true);
        } else if (v.leva <= 0 || W.map.blocked(round(q.x), round(q.z))) { diz(W, v, "quebra", q.x, q.z), (v.leva = 0); if (!solta(W, v)) return fim(W, v, null); }
      } else if (v.pisa > 0) v.pisa -= dt;
      else if (dist(q.x, q.z, me.x, me.z) <= 1.05) {
        const a = mira(me, v);
        (q.vx = sin(a) * v.raio), (q.vz = cos(a) * v.raio), (v.leva = 11), diz(W, v, "pegou", q.x, q.z);
      }
      if (v.t >= v.dur && v.leva <= 0) diz(W, v, "estoura", m.x, m.z), castiga(W, v, 1), fim(W, v, false);
    },
    dica(W, v) {
      const { m } = v, q = v.p[0], r = dist(q.x, q.z, m.x, m.z) || 1, x = q.x + ((q.x - m.x) / r) * 1.7, z = q.z + ((q.z - m.z) / r) * 1.7;
      if (v.leva > 0) return "bate";
      if (dist(W.me.x, W.me.z, x, z) < 0.95) return { x: round(q.x), z: round(q.z) };
      // dá a volta por fora, pra não esbarrar no lado errado
      const eu = atan2(W.me.x - q.x, W.me.z - q.z), la = atan2(x - q.x, z - q.z), f = volta(la - eu);
      return abs(f) > 0.9 && dist(W.me.x, W.me.z, q.x, q.z) < 3.4 ? ate(W, q.x + sin(eu + Math.sign(f) * 0.8) * 2.3, q.z + cos(eu + Math.sign(f) * 0.8) * 2.3) : ate(W, x, z);
    },
  },
  // ---------------------------------------------------------------- ele puxa a sala inteira pra dentro da boca: corra contra, e desvie do que vem junto
  puxa: {
    monta(W, v) {
      const { m, d } = v;
      if (![...anda(W, W.me.x, W.me.z)].some(([k, t]) => { const [x, z] = k.split(",").map(Number); return t < 2.6 && dist(x, z, m.x, m.z) >= 5; })) return false;
      (v.dur = 8), (v.raio = 1.7), (v.sob = 1.2), (v.p = Array.from({ length: d.n ?? 5 }, (_, i) => ({ x: 0, z: 0, vx: 0, vz: 0, cai: 1.8 + i * 1.15, ok: false })));
      return true;
    },
    passa(W, v, dt) {
      const { m } = v, me = W.me, r = dist(me.x, me.z, m.x, m.z) || 1;
      if (v.t > 0.8) W.slowT = max(W.slowT, 0.12);
      if ((v.sob -= dt) <= 0 && v.t < v.dur - 0.3) {
        v.sob = 0.72;
        const l = DIRS.map(([a, b]) => [me.x + a, me.z + b] as [number, number]).filter(([x, z]) => W.free(x, z) && dist(x, z, m.x, m.z) < r - 0.4).sort((a, b) => dist(...a, m.x, m.z) - dist(...b, m.x, m.z))[0];
        if (l && r > 1.6) arrasta(W, ...l, 0.3);
      }
      for (const q of v.p) {
        if (q.ok || v.t < q.cai) continue;
        if (!q.vx && !q.vz) {
          // nasce atrás de você, no rumo dele, um pouco pro lado
          const s = (me.x - m.x) / r, c = (me.z - m.z) / r, lado = W.rng.range(-1.6, 1.6), f = 5.5; // vem voando, até por cima do muro
          (q.x = me.x + s * f + c * lado), (q.z = me.z + c * f - s * lado);
          const L = dist(q.x, q.z, m.x, m.z) || 1; (q.vx = ((m.x - q.x) / L) * 4.6), (q.vz = ((m.z - q.z) / L) * 4.6);
        }
        (q.x += q.vx * dt), (q.z += q.vz * dt);
        if (dist(q.x, q.z, m.x, m.z) <= 1) (q.ok = true), diz(W, v, "engoliu", m.x, m.z);
        else if (dist(q.x, q.z, me.pos.x, me.pos.z) <= 0.75) (q.ok = true), diz(W, v, "quebra", q.x, q.z), castiga(W, v, 0.08, true);
      }
      if (v.t > 1.4 && dist(me.pos.x, me.pos.z, m.x, m.z) <= v.raio) {
        diz(W, v, "estoura", me.x, me.z), erra(W, v, 0.55);
        const c = [...anda(W, me.x, me.z, 6)].map(([k]) => k.split(",").map(Number)).filter(([x, z]) => W.free(x, z) && dist(x, z, m.x, m.z) >= 4 && dist(x, z, m.x, m.z) < 6)[0];
        if (c) arrasta(W, c[0], c[1], 0.4); // cospe de volta
      }
      if (v.t >= v.dur) fim(W, v, !v.fora);
    },
    dica(W, v) {
      const me = W.me, { m } = v; let best = { x: me.x, z: me.z }, p = -9e9;
      for (const [k, t] of anda(W, me.x, me.z, 7)) {
        const [x, z] = k.split(",").map(Number); if (!W.free(x, z) && (x !== me.x || z !== me.z)) continue;
        let n = min(9, dist(x, z, m.x, m.z)) * 3 - t * 2;
        for (const q of v.p) if (!q.ok && q.vx + q.vz && v.t >= q.cai) { const L = Math.hypot(q.vx, q.vz), f = ((x - q.x) * q.vx + (z - q.z) * q.vz) / L, l = abs((x - q.x) * q.vz - (z - q.z) * q.vx) / L; if (f > -0.5 && l < 1.1) n -= 7; }
        if (n > p) (p = n), (best = { x, z });
      }
      return best;
    },
  },
  // ---------------------------------------------------------------- dois braços giram em volta dele: corra junto, e no meio trocam de lado
  gira: {
    monta(W, v) {
      const { m } = v; let n = 0;
      for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI; if (!W.map.blocked(round(m.x + sin(a) * 2), round(m.z + cos(a) * 2))) n++; }
      if (n < 14) return false;
      (v.a = atan2(W.me.x - m.x, W.me.z - m.z) + PI / 2), (v.raio = 0.5), (v.em = W.rng.chance(0.5) ? 1 : -1), (v.dur = 11.4);
      return true;
    },
    passa(W, v, dt) {
      const { m } = v, me = pos(W), t = v.t - 1.8, meio = 4.6;
      if (t > 0) {
        if (t > meio && v.vez === 1) (v.vez = 2), (v.em = -v.em), diz(W, v, "vira", m.x, m.z);
        const u = t < meio ? t : t - meio, vel = min(1, max(0, u - (v.vez === 2 ? 0.7 : 0)) / 0.8) * (0.75 + u * 0.09) * min(1, max(0, (t < meio ? meio - t : 5 - (t - meio)) / 0.4));
        v.a += v.em * vel * dt;
        const x = me.x - m.x, z = me.z - m.z, f = abs(x * sin(v.a) + z * cos(v.a)), l = abs(x * cos(v.a) - z * sin(v.a));
        if ((v.sob -= dt) <= 0 && f > 0.6 && f < 9 && l < v.raio + 0.1) (v.sob = 1.1), diz(W, v, "quebra", me.x, me.z), erra(W, v, 0.36);
      }
      if (v.t >= v.dur) fim(W, v, v.fora <= 1);
    },
    dica(W, v) {
      const { m } = v, eu = atan2(W.me.x - m.x, W.me.z - m.z), a = [v.a + PI / 2, v.a - PI / 2].sort((p, q) => abs(volta(p - eu)) - abs(volta(q - eu)))[0] + v.em * 0.35;
      return ate(W, m.x + sin(a) * 2, m.z + cos(a) * 2);
    },
  },
  // ---------------------------------------------------------------- fugiu com a bolsa: encoste nele três vezes
  persegue: {
    monta(W, v) {
      v.dur = 15;
      return [...anda(W, v.m.x, v.m.z, 8)].length > 70;
    },
    passa(W, v, dt) {
      const { m } = v, me = W.me;
      v.sob -= dt;
      if (v.sob <= 0 && cheb(me.x, me.z, m.x, m.z) <= 1 && v.t > 0.8) {
        diz(W, v, "pisou", m.x, m.z), (v.sob = 1.1);
        if (++v.passo >= (v.d.n ?? 3)) return fim(W, v, true);
        const l = [...anda(W, m.x, m.z, 5)].map(([k]) => k.split(",").map(Number) as [number, number]).filter(([x, z]) => W.free(x, z) && dist(x, z, me.x, me.z) >= 3.5).sort((a, b) => dist(...a, m.x, m.z) - dist(...b, m.x, m.z))[0];
        if (l) W.slide(m, ...l, 0.45);
      } else if (m.t >= 1) {
        // foge pro lado mais aberto e mais longe de você, sem se encurralar sozinho
        const c = DIRS.filter(([a, b]) => W.free(m.x + a, m.z + b) && W.open(m.x, m.z, a, b)).map(([a, b]) => {
          const x = m.x + a, z = m.z + b; let n = dist(x, z, me.x, me.z) * 1.4 - dist(x, z, v.x, v.z) * 0.12;
          for (const [i, j] of DIRS) if (!W.map.blocked(x + i * 2, z + j * 2)) n += 0.22;
          return [n - (a === -v.seq[0] && b === -v.seq[1] ? 0.9 : 0), a, b];
        }).sort((a, b) => b[0] - a[0])[0];
        if (c && W.step(m, c[1], c[2], 3.5)) v.seq = [c[1], c[2]];
      }
      W.setState(m, m.t < 1 ? "chase" : "recover");
      if (v.t >= v.dur) diz(W, v, "estoura", me.x, me.z), castiga(W, v, 0.8), fim(W, v, false);
    },
    dica: (_, v) => ({ x: v.m.x, z: v.m.z }),
  },
};
// duelo: segundos entre um golpe e outro, e o pedaço em que a guarda vale
export const GOLPE = 2.3, JANELA = [1.3, 1.78] as const;
// costas: você está fora da frente dele?
export const peloLado = (W: TileWorld, v: MecViva) => abs(volta(atan2(W.me.pos.x - v.m.x, W.me.pos.z - v.m.z) - v.a)) > 1.7;
// empurra: pra onde vai se você encostar agora. Quase na mira conta como na mira
export function mira(me: { x: number; z: number }, v: MecViva): number {
  const q = v.p[0], a = atan2(q.x - me.x, q.z - me.z), b = atan2(v.m.x - q.x, v.m.z - q.z);
  return abs(volta(b - a)) < 0.62 ? b : a;
}
function solta(W: TileWorld, v: MecViva): boolean {
  const { m } = v, l = lugares(W, 24, 0.4, 2.4, 1.2).filter((q) => {
    const r = dist(q.x, q.z, m.x, m.z), x = q.x + ((q.x - m.x) / r) * 1.7, z = q.z + ((q.z - m.z) / r) * 1.7;
    if (r < 3 || r > 6.5 || !chao(W, round(x), round(z))) return false;
    for (let f = 0.5; f < r - 1; f += 0.5) if (W.map.blocked(round(q.x + ((m.x - q.x) / r) * f), round(q.z + ((m.z - q.z) / r) * f))) return false;
    return true;
  });
  if (!l.length) return false;
  (v.p = [{ x: l[0].x, z: l[0].z, vx: 0, vz: 0, cai: 0, ok: false }]), (v.pisa = 0.5), v.vez++;
  return true;
}
export type { Alvo };

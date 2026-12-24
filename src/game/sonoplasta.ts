import * as B from "../sim/data/baixada";
import type { Floor } from "../sim/data/caves";
import * as E from "../sim/data/estrada";
import * as M from "../sim/data/morro";
import type { Mapa } from "../sim/data/passagens";
import * as V from "../sim/data/vale";
import type { Mob } from "../sim/tiles";
import { type CoisaId, acontece, mesaAmbiente, silencio } from "./ambiente";
import { type Piso, audio, cedo, daqui, ouvinte, sfx } from "./audio";
import { type Faixa, aqueceVinhetas, clima, musica } from "./musica";
import { fala } from "./vozes";

// Quem escolhe o que se ouve: a música do lugar, o ambiente em volta, os passos e a voz dos bichos por perto.
// Mapa novo: uma linha em MAPA (música e o que se ouve nele) e o piso em `piso`. Masmorra nova: uma linha em CAVERNA.
export interface Cena {
  pos: { x: number; z: number };
  mapa: Mapa;
  andar: Floor | null;
  prova: boolean;
  area: string;
  hora: number; // 0 a 24
  andando: boolean;
  morto: boolean;
  mobs: Mob[];
  fogos: { x: number; z: number }[];
  ferreiros: { x: number; z: number }[];
  bichos: { kind: string; x: number; z: number }[]; // os mansos, já só os que aparecem
}
type Vez = [CoisaId, number]; // o que, e quantas vezes por minuto
interface Som {
  musica: Faixa;
  pouso?: string; // o acampamento seguro: lá toca a música de acampamento
  vento: number;
  dia: Vez[];
  noite: Vez[];
}
const MAPA: Record<Mapa, Som> = {
  vale: { musica: "vale", pouso: "Acampamento do Caçador", vento: 0.2, dia: [["passaro", 11], ["pomba", 1.4]], noite: [["grilo", 16], ["coruja", 1.6]] },
  estrada: { musica: "estrada", pouso: "Posto da Estrada", vento: 0.3, dia: [["passaro", 5], ["gaviao", 1.8], ["corvo", 0.8]], noite: [["grilo", 11], ["coruja", 1.4], ["caoLonge", 0.8]] },
  morro: { musica: "morro", pouso: "Pouso dos Canteiros", vento: 0.44, dia: [["gaviao", 1.8], ["passaro", 2.5], ["malho", 2.2], ["pedrinha", 1.6]], noite: [["malho", 2.6], ["grilo", 5], ["uivo", 1.4]] },
  // passarinho não canta na Baixada
  baixada: { musica: "baixada", pouso: "Porteira da Baixada", vento: 0.36, dia: [["corvo", 7], ["uivo", 1.6], ["madeira", 0.8]], noite: [["corvo", 2], ["uivo", 2.6], ["caoLonge", 1.6], ["coruja", 1]] },
};
interface Gruta {
  musica: Faixa | null;
  cama: number;
  vento?: number;
  eco: number;
  vez: Vez[];
}
const CAVERNA: Record<string, Gruta> = {
  gruta: { musica: null, cama: 0.5, eco: 1, vez: [["goteira", 17], ["pedrinha", 2.4], ["uivo", 1]] },
  mina: { musica: "mina", cama: 0.42, eco: 1, vez: [["goteira", 8], ["madeira", 4], ["picareta", 1.6], ["pedrinha", 2.4]] },
  celeiro: { musica: null, cama: 0.16, vento: 0.34, eco: 0.5, vez: [["madeira", 6], ["rato", 4], ["uivo", 2], ["corvo", 0.8]] },
  porao: { musica: null, cama: 0.5, eco: 0.8, vez: [["madeira", 4], ["rato", 6], ["goteira", 7]] },
  patio: { musica: "fortim", cama: 0.05, vento: 0.4, eco: 0.55, vez: [["gaviao", 1.2], ["uivo", 1.2], ["pedrinha", 1.4]] },
  cava: { musica: "fortim", cama: 0.4, eco: 0.95, vez: [["goteira", 5], ["pedrinha", 3]] },
};
const gruta = (f: Floor): Gruta => (f.id.startsWith("fortim") ? { ...(f.style === "patio" ? CAVERNA.patio : CAVERNA.cava) } : CAVERNA[f.style] ?? CAVERNA.gruta);

const perto = <T extends { x: number; z: number }>(l: T[], x: number, z: number, r: number) => {
  let b: T | null = null, bd = r;
  for (const q of l) { const d = Math.hypot(q.x - x, q.z - z); if (d < bd) (bd = d), (b = q); }
  return b;
};
// a feira e as casas na frente do portão de Tresvias
const cidade = (c: Cena) => c.mapa === "vale" && !c.andar && c.pos.z > 124 && Math.abs(c.pos.x) < 40;
// o que se pisa em cada quadrado
export function piso(x: number, z: number, mapa: Mapa, f: Floor | null): Piso {
  if (f) return f.style === "celeiro" ? "palha" : f.style === "mina" || f.style === "terra" || f.style === "patio" || f.style === "cava" ? "terra" : "pedra";
  if (mapa === "vale") {
    if (V.onPier(x, z)) return "madeira";
    if (V.waterAt(x, z).inside > 0) return Math.abs(x - V.roadX(z)) < 2 ? "madeira" : "agua"; // na estrada, é a ponte
    if (V.plaza(x, z) > 0.3) return "pedra";
    const r = V.nearestRoad(x, z);
    if (r.d < r.w) return V.paved(x, z) > 0.5 ? "pedra" : "terra";
    return V.yard(x, z) > 0.25 ? "terra" : V.inWheat(x, z) ? "palha" : V.forest(x, z) > 0.45 ? "folhas" : "capim";
  }
  const m = { estrada: { cam: E.noCaminho, ter: E.terreiro, mata: E.mata, laje: null }, morro: { cam: M.noCaminho, ter: M.terreiro, mata: M.mata, laje: M.lajes }, baixada: { cam: B.noCaminho, ter: B.terreiro, mata: B.mata, laje: B.lajes } }[mapa];
  if (m.laje && m.laje(x, z) > 0.5) return "pedra";
  if (m.cam(x, z, 0)) return mapa === "estrada" ? "pedra" : "terra";
  if (m.ter(x, z) > 0.2) return "terra";
  return m.mata(x, z) > 0.45 ? "folhas" : mapa === "baixada" ? "palha" : "capim";
}

export class Sonoplasta {
  private t = 0;
  private quer: Faixa | null = null;
  private querT = 0;
  private luta = 0;
  private ant = { x: 0, z: 0 };
  private andou = 0;
  private bravos = new Map<number, boolean>();
  private agua: { x: number; z: number } | null = null;
  private buscaT = 0;
  private bicadaT: Record<string, number> = {};
  private passoBicho = new Map<number, [number, number, number]>();
  constructor() {
    aqueceVinhetas();
  }

  update(dt: number, c: Cena) {
    const { x, z } = c.pos;
    ouvinte.x = x, (ouvinte.z = z);
    // passos: um a cada meio quadrado e pouco
    const d = Math.hypot(x - this.ant.x, z - this.ant.z);
    this.ant = { x, z };
    if (d < 1.2 && c.andando && (this.andou += d) > 0.72) (this.andou = 0), sfx.passo(piso(x, z, c.mapa, c.andar), 0.85 + Math.random() * 0.3);
    if (!c.andando) this.andou = 0.5;
    this.vozes(c);
    if ((this.t += dt) < 0.25) return;
    const passou = this.t;
    this.t = 0;
    this.trilha(passou, c);
    if (audio()) this.lugar(passou, c);
  }

  // ---------------------------------------------------------------- música
  private trilha(dt: number, c: Cena) {
    // chefe acordado por perto: a luta tem música própria, e ela segura uns segundos depois
    if (!c.morto && c.mobs.some((m) => m.sim.tpl.boss && m.angry && m.sim.state !== "dead" && Math.hypot(m.x - c.pos.x, m.z - c.pos.z) < 20)) this.luta = 3.5;
    else this.luta = Math.max(0, this.luta - dt);
    const m = MAPA[c.mapa];
    const q: Faixa | null = c.morto ? null : this.luta ? "chefe" : c.prova ? null : c.andar ? gruta(c.andar).musica : cidade(c) ? "tresvias" : m.pouso && c.area === m.pouso ? "acampamento" : m.musica;
    if (q !== this.quer) (this.quer = q), (this.querT = 0);
    // atravessar a divisa e voltar não troca a música
    if ((this.querT += dt) > (q === "chefe" || c.morto ? 0 : 2.2)) musica(q, q === "chefe" || c.morto ? 0.8 : 3);
    const noite = c.hora < 5.5 || c.hora > 19.5;
    clima(q === "chefe" ? 1 : (noite && !c.andar ? 0.72 : 1) * (c.mobs.some((m) => m.angry && Math.abs(m.x - c.pos.x) < 8 && Math.abs(m.z - c.pos.z) < 8) ? 0.75 : 1));
  }

  // ---------------------------------------------------------------- o que se ouve em volta
  private lugar(dt: number, c: Cena) {
    const a = mesaAmbiente(), { x, z } = c.pos;
    if (!a) return;
    const g = c.andar ? gruta(c.andar) : c.prova ? CAVERNA.gruta : null, dentro = !!g, noite = c.hora < 5.6 || c.hora > 19.2, m = MAPA[c.mapa];
    const naRua = !dentro && cidade(c);
    audio()!.synth.local(g ? 0.35 + g.eco * 0.75 : naRua ? 0.6 : 0.42), a.s.local(g ? 0.5 + g.eco : 0.6);
    a.nivel("caverna", g?.cama ?? 0);
    a.nivel("vento", g ? g.vento ?? 0 : m.vento * (naRua ? 0.5 : 1) * (noite ? 1.2 : 1));
    const mata = dentro ? 0 : c.mapa === "vale" ? V.forest(x, z) : c.mapa === "estrada" ? E.mata(x, z) : c.mapa === "morro" ? M.mata(x, z) : B.mata(x, z) * 0.6;
    a.nivel("folhas", dentro ? 0 : 0.05 + Math.min(1, mata) * 0.26);
    // água: só o Vale tem rio e lago; procura a beira mais perto de vez em quando
    if ((this.buscaT -= dt) <= 0) {
      (this.buscaT = 0.75), (this.agua = null);
      if (!dentro && c.mapa === "vale") {
        let bd = 14;
        for (let i = 0; i < 20; i++) for (const r of [0, 2, 4, 6.5, 9, 12]) {
          const ax = x + Math.cos(i * 0.314) * r, az = z + Math.sin(i * 0.314) * r;
          if (r < bd && V.waterAt(ax, az).inside > 0.4) (bd = r), (this.agua = { x: ax, z: az });
        }
        const [qx, qz] = V.LANDMARKS.fall; // a queda se ouve de longe
        if (Math.hypot(qx - x, qz - z) < 24 && bd > 6) this.agua = { x: qx, z: qz };
      }
    }
    if (this.agua) {
      const [pan, v] = daqui(this.agua, 13), queda = Math.max(0, 1 - Math.hypot(V.LANDMARKS.fall[0] - x, V.LANDMARKS.fall[1] - z) / 24);
      a.nivel("agua", v * (V.waterAt(this.agua.x, this.agua.z).kind === "lake" ? 0.13 : 0.36) + queda * 0.5, pan * 0.7);
    } else a.nivel("agua", 0);
    const fogo = perto(c.fogos, x, z, 11);
    if (fogo) {
      const [pan, v] = daqui(fogo, 9);
      a.nivel("fogo", v * 0.34, pan);
      if (Math.random() < dt * 3.2) acontece("estalo", fogo, 0.8);
    } else a.nivel("fogo", 0);
    // de vez em quando
    const sorteia = (l: Vez[], k = 1) => { for (const [id, n] of l) if (Math.random() < (n / 60) * dt * k) acontece(id, null, 0.55 + Math.random() * 0.6); };
    if (g) sorteia(g.vez);
    else {
      sorteia(noite ? m.noite : m.dia, naRua ? 0.5 : 0.6 + mata * 0.9);
      if (naRua && !noite) sorteia([["conversa", 20], ["pomba", 3]]);
      if (c.mapa === "vale" && noite && this.agua) sorteia([["sapo", 9]]);
      const f = c.hora > 7 && c.hora < 19 ? perto(c.ferreiros, x, z, 17) : null;
      if (f && Math.random() < dt * 0.2) acontece("bigorna", f);
      if (c.hora > 5.4 && c.hora < 7.4 && Math.random() < dt * 0.05) { const q = perto(c.bichos.filter((b) => b.kind === "galinha"), x, z, 30); q && acontece("galo", q); }
      for (const [kind, id, n] of [["galinha", "galinha", 9], ["ovelha", "ovelha", 8], ["vaca", "vaca", 4], ["cao", "cao", 3], ["cavalo", "cavalo", 4], ["pato", "pato", 7]] as [string, CoisaId, number][]) {
        if ((this.bicadaT[kind] = (this.bicadaT[kind] ?? 0) - dt) > 0) continue;
        const q = c.bichos.filter((b) => b.kind === kind && Math.hypot(b.x - x, b.z - z) < 13);
        this.bicadaT[kind] = (60 / n) * (0.4 + Math.random() * 1.2);
        if (q.length && !(noite && kind !== "cao" && kind !== "cavalo")) acontece(id, q[Math.floor(Math.random() * q.length)]);
      }
    }
  }

  // ---------------------------------------------------------------- bichos por perto
  private vozes(c: Cena) {
    for (const m of c.mobs) {
      const dx = Math.abs(m.x - c.pos.x), dz = Math.abs(m.z - c.pos.z);
      if (dx > 15 || dz > 12) { this.bravos.delete(m.id), this.passoBicho.delete(m.id); continue; }
      if (m.sim.state === "dead" || m.sim.hide) continue;
      const era = this.bravos.get(m.id), t = m.sim.tpl;
      if (era !== m.angry) this.bravos.set(m.id, m.angry);
      if (era === false && m.angry) fala(t, "alerta", m);
      else if (!m.angry && !cedo("manso?", 0.9) && Math.random() < 0.22) fala(t, "manso", m);
      // bicho grande faz o chão tremer
      if ((t.scale ?? 1) >= 1.35 || t.boss) {
        const p = this.passoBicho.get(m.id), { x, z } = m.pos;
        if (!p) this.passoBicho.set(m.id, [x, z, 0]);
        else { const d = Math.hypot(x - p[0], z - p[1]); (p[0] = x), (p[1] = z); if (d < 1.5 && (p[2] += d) > 1) (p[2] = 0), sfx.baque(1.6, 0.3, m); }
      }
    }
  }

  para() {
    silencio();
  }
}

import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { casaEm, chaoDeCima, degrau, passa, type Andar } from "../src/sim/data/casas";
import { FLOORS, PORTALS, caveBlocked, caveMovel, inCave } from "../src/sim/data/caves";
import { ANDAR } from "../src/sim/data/lugares";
import { mapaDe, passagem, type Mapa } from "../src/sim/data/passagens";
import { temPedra } from "../src/sim/data/pedras";
import type { TileMap } from "../src/sim/tiles";

// O CHÃO DO SERVIDOR. Em que quadrado se pisa em cada mapa: o jogo descobre isso montando o cenário, o servidor lê do arquivo que tools/chao.mjs gravou.
// Casa, escada, passagem e masmorra são as mesmas regras de src/sim/data. É só leitura: um chão serve pra todo mundo.
interface Gravado { mapas: Record<Mapa, { half: number; cz: number; livres: string }>; andares: Record<string, string>; gente: [id: string, x: number, z: number, andar: Andar, anda?: number][]; coleta?: Record<string, [number, number][]> }
const chave = (x: number, z: number) => (x + 8192) * 16384 + (z + 8192), bit = (u: Uint8Array, i: number) => (u[i >> 3] >> (i & 7)) & 1;
export class Chao {
  private mapas = new Map<string, { half: number; cz: number; S: number; u: Uint8Array }>();
  private escadas = new Map(PORTALS.map((p) => [chave(p.x, p.z), p]));
  private moradores: [Set<number>, Set<number>] = [new Set(), new Set()];
  readonly coleta: Record<string, [number, number][]>;
  readonly gente: Gravado["gente"];
  constructor(arquivo = process.env.VALDERA_CHAO ?? "servidor/chao.gz") {
    const g = JSON.parse(gunzipSync(readFileSync(arquivo)).toString()) as Gravado;
    for (const [m, q] of Object.entries(g.mapas)) this.mapas.set(m, { half: q.half, cz: q.cz, S: q.half * 2 + 1, u: Buffer.from(q.livres, "base64") });
    // coluna, mesa e barril das masmorras fecham quadrado, igual no jogo
    for (const f of FLOORS) { const u = g.andares[f.id] && Buffer.from(g.andares[f.id], "base64"); if (u) for (let i = 0; i < f.open.length; i++) if (f.open[i] === 1 && !bit(u, i)) f.open[i] = 2; }
    this.coleta = g.coleta ?? {};
    for (const [, x, z, a] of (this.gente = g.gente)) this.moradores[a ? 1 : 0].add(chave(x, z));
  }
  livre(x: number, z: number): boolean {
    const m = this.mapas.get(mapaDe(z));
    if (!m) return false;
    const a = x + m.half, b = z - m.cz + m.half;
    return a >= 0 && b >= 0 && a < m.S && b < m.S && !!bit(m.u, b * m.S + a);
  }
  // o chão visto por um jogador. `andar`: em que andar da casa ele está
  para(andar: () => Andar): TileMap & { morador(x: number, z: number): boolean } {
    return {
      blocked: (x, z) => {
        if (inCave(x)) return caveBlocked(x, z);
        const c = andar() ? casaEm(x, z) : null;
        return c ? !degrau(c, x, z) && !chaoDeCima(c, x, z) : !this.livre(x, z);
      },
      portal: (x, z) => { const p = !inCave(x) && passagem(x, z); return p ? { to: p.to, dir: "up", floor: ANDAR[p.map], mapa: p.map } : this.escadas.get(chave(x, z)) ?? null; },
      movel: (x, z) => inCave(x) ? caveMovel(x, z) : null,
      casa: (x, z) => !!casaEm(x, z),
      passa: (a, b, c, d) => passa(andar(), a, b, c, d),
      morador: (x, z) => temPedra(x, z) || this.moradores[andar() ? 1 : 0].has(chave(x, z)),
    };
  }
}

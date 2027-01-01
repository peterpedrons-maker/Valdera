// O que um personagem está recebendo dos amigos. Usado por quem joga, pelos jogadores de ensaio e, no online, pelo servidor.
import { COMUM_S } from "./data/reforcos";
import { APOIO, falaRecebido, vidaPorSegundo, type TipoApoio } from "./data/apoio";
import { SKILL } from "./data/skills";

export interface Recebido { id: string; de: string; t: number; max: number; da: Partial<Record<TipoApoio, number>>; limpa?: true; quieto?: true } // valores já em fração (0,1 = 10%); vida é por segundo
export function monta(id: string, v: number, dur: number, de: string): Recebido {
  const a = APOIO[id], da: Recebido["da"] = {};
  for (const [t, k] of Object.entries(a.da) as [TipoApoio, number][]) da[t] = (t === "vida" ? vidaPorSegundo(SKILL[id], v * k) : v * k) / 100;
  return { id, de, t: dur, max: dur, da, limpa: a.limpa };
}
const forca = (r: Recebido) => Object.values(r.da).reduce((s, x) => s + x, 0);
export class Apoios {
  l: Recebido[] = [];
  private seg = 1;
  // false = já tinha um igual mais forte
  recebe(r: Recebido): boolean {
    const a = this.l.find((q) => q.id === r.id);
    if (a && a.de !== r.de && forca(a) > forca(r) + 1e-6) return false;
    if (Object.keys(r.da).length) this.l = [...this.l.filter((q) => q !== a), r];
    return true;
  }
  // devolve quanto de vida volta agora (fração da máxima), de segundo em segundo
  passa(dt: number): number {
    for (const r of this.l) r.t -= dt;
    if (this.l.some((r) => r.t <= 0)) this.l = this.l.filter((r) => r.t > 0);
    if ((this.seg -= dt) > 0) return 0;
    this.seg = 1;
    return this.v("vida");
  }
  // `meu` = habilidades que a própria pessoa já tem ligadas: a mesma não conta duas vezes
  v(t: TipoApoio, meu?: (id: string) => boolean): number {
    let v = 0;
    for (const r of this.l) if (r.da[t] && !meu?.(r.id)) v = t === "vida" ? v + r.da[t]! : Math.max(v, r.da[t]!);
    return v;
  }
  diz(id: string) { const r = this.l.find((q) => q.id === id), f = r ? falaRecebido(id, r.da) : ""; return f && f[0].toUpperCase() + f.slice(1); }
  zera() { this.l = []; }
  // caiu: só o reforço comum, de 30 minutos, continua
  cai() { this.l = this.l.filter((r) => r.max >= COMUM_S); }
}

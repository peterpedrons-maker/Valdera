import { DEGRAU, DOMINIO, LADOS, OUTRO, REP_MIN, honraPor, repPor, type Lado } from "../faccoes";
import { REGRA_MAPA } from "../regra-mapa";
import { NOME_MAPA, type Mapa } from "../data/passagens";

// A GUERRA DAS FACÇÕES: quem domina cada terra, quanto cada lado juntou hoje, e o soldo do dia. Não conhece tela, mundo nem servidor.
export const TERRAS = (Object.keys(REGRA_MAPA) as Mapa[]).filter((m) => REGRA_MAPA[m] !== "seguro");
export const emGuerra = (m: string): m is Mapa => (TERRAS as string[]).includes(m);
type Placar = [dravok: number, lioren: number];
const I: Record<Lado, 0 | 1> = { dravok: 0, lioren: 1 };
export interface GuerraGuardada { dia: string; dono: Partial<Record<Mapa, Lado>>; pontos: Partial<Record<Mapa, Placar>>; fez: [string, number][]; soldo: [string, number][]; vezes: [string, number][]; ontem: Ontem | null }
export interface Ontem { lado: Lado | null; terras: [number, number]; pagou: number; gente: number }
// o que a janela mostra
export interface GuerraVista { dono: Partial<Record<Mapa, Lado>>; pontos: Partial<Record<Mapa, Placar>>; gente: [number, number]; fiz: number; soldo: number; cofre: number; vira: number; ontem: Ontem | null }
export interface Lutador { id: string; d: { level: number; fac?: Lado; honra?: number; rep?: number; gm?: true } }
export const diaDe = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

export class Guerra {
  dia = "";
  dono: Partial<Record<Mapa, Lado>> = {};
  pontos: Partial<Record<Mapa, Placar>> = {};
  fez = new Map<string, number>(); // quanto cada um juntou hoje: só recebe quem ajudou
  soldo = new Map<string, number>(); // esperando a pessoa buscar
  vezes = new Map<string, number>(); // "quem>quem" → quantas vezes hoje
  ontem: Ontem | null = null;
  gente: [number, number] = [0, 0]; // quantos há de cada lado; a Central conta
  private k(l: Lado) { const [a, b] = l === "dravok" ? this.gente : [this.gente[1], this.gente[0]]; return Math.min(DOMINIO.menor, Math.max(1, b / Math.max(1, a))); }
  soma(q: Lutador, mapa: string, n: number) {
    if (!q.d.fac || q.d.gm || n <= 0 || !emGuerra(mapa)) return;
    const p = (this.pontos[mapa] ??= [0, 0]), v = n * this.k(q.d.fac);
    p[I[q.d.fac]] += v, this.fez.set(q.id, (this.fez.get(q.id) ?? 0) + v);
  }
  // alguém derrubou alguém. `ajuda`: os do grupo que estavam ali
  abate(quem: Lutador, caiu: Lutador, reagiu: boolean, mapa: string, ajuda: Lutador[] = []): { honra: number; rep: number; ajuda: [string, number][] } {
    const a = quem.d, b = caiu.d, par = `${quem.id}>${caiu.id}`, vezes = this.vezes.get(par) ?? 0;
    const repDe0 = a.rep ?? 0, inimigo = !!a.fac && !!b.fac && a.fac !== b.fac, repDele = b.rep ?? 0;
    const rep = repPor({ inimigo, reagiu, degrau: a.level - b.level >= DEGRAU, repDele, vezes });
    // honra é de guerra: só contra o outro lado
    const honra = inimigo ? honraPor(a.level, b.level, vezes) : 0, metade: [string, number][] = [];
    this.vezes.set(par, vezes + 1);
    a.rep = Math.max(REP_MIN, Math.min(0, repDe0 + rep));
    a.honra = (a.honra ?? 0) + honra, this.soma(quem, mapa, honra * DOMINIO.honra);
    for (const q of ajuda) { const n = Math.floor(honra / 2); if (q.d.fac === a.fac && n) (q.d.honra = (q.d.honra ?? 0) + n), metade.push([q.id, n]); }
    return { honra, rep, ajuda: metade };
  }
  quantas(): [number, number] { const n: [number, number] = [0, 0]; for (const l of Object.values(this.dono)) n[I[l]]++; return n; }
  total(): [number, number] { return Object.values(this.pontos).reduce<[number, number]>((s, p) => [s[0] + p[0], s[1] + p[1]], [0, 0]); }
  // virou o dia: cada terra fica com quem juntou mais nela, e o lado que tem mais terras reparte uma parte do cofre. Devolve quanto saiu do cofre
  vira(agora: number, cofre: number, ficha: (id: string) => { nv: number; fac?: Lado | null } | undefined): number | null {
    const hoje = diaDe(agora);
    if (this.dia === hoje) return null;
    const antes = this.dia;
    this.dia = hoje;
    if (!antes) return null;
    for (const m of TERRAS) { const p = this.pontos[m]; if (p && Math.round(p[0]) !== Math.round(p[1])) this.dono[m] = p[0] > p[1] ? "dravok" : "lioren"; }
    const n = this.quantas(), t = this.total(), d = n[0] - n[1] || t[0] - t[1], lado: Lado | null = d > 0 ? "dravok" : d < 0 ? "lioren" : null;
    let pagou = 0;
    const l = lado ? [...this.fez].filter(([id, q]) => q >= 1 && ficha(id)?.fac === lado) : [];
    if (l.length) { const cada = Math.floor((cofre * DOMINIO.parte) / l.length); for (const [id] of l) { const q = Math.min(cada, ficha(id)!.nv * DOMINIO.tetoNv); if (q > 0) this.soldo.set(id, (this.soldo.get(id) ?? 0) + q), (pagou += q); } }
    this.ontem = { lado, terras: n, pagou, gente: l.length };
    this.pontos = {}, this.fez.clear(), this.vezes.clear();
    return pagou;
  }
  noticia(): string {
    const o = this.ontem; if (!o) return "";
    if (!o.lado) return "Virou o dia, e nenhum lado domina a terra. Hoje está tudo em jogo.";
    return `Virou o dia. ${LADOS[o.lado].nome} domina ${o.terras[I[o.lado]]} ${o.terras[I[o.lado]] === 1 ? "terra" : "terras"}, contra ${o.terras[I[OUTRO[o.lado]]]} de ${LADOS[OUTRO[o.lado]].nome}.${o.pagou ? " O soldo de quem lutou espera na janela da Facção." : ""}`;
  }
  // de quanto a experiência sobe nesta terra pra quem tem lado
  bonus(fac: Lado | undefined | null, mapa: string) { return fac && emGuerra(mapa) ? DOMINIO.xp * (this.dono[mapa] === fac ? 2 : 1) : 0; }
  vista(id: string, agora: number, cofre: number): GuerraVista {
    const v = new Date(agora); v.setHours(24, 0, 0, 0);
    const pontos = Object.fromEntries(Object.entries(this.pontos).map(([m, p]) => [m, p.map(Math.round)])) as GuerraVista["pontos"];
    return { dono: { ...this.dono }, pontos, gente: [...this.gente], fiz: Math.round(this.fez.get(id) ?? 0), soldo: this.soldo.get(id) ?? 0, cofre: Math.floor(cofre * DOMINIO.parte), vira: v.getTime() - agora, ontem: this.ontem };
  }
  guarda(): GuerraGuardada { return { dia: this.dia, dono: this.dono, pontos: this.pontos, fez: [...this.fez], soldo: [...this.soldo], vezes: [...this.vezes], ontem: this.ontem }; }
  abre(g: GuerraGuardada) { (this.dia = g.dia), (this.dono = g.dono ?? {}), (this.pontos = g.pontos ?? {}), (this.fez = new Map(g.fez)), (this.soldo = new Map(g.soldo)), (this.vezes = new Map(g.vezes)), (this.ontem = g.ontem ?? null); }
  esquece(id: string) { this.fez.delete(id), this.soldo.delete(id); }
}
export const nomeTerra = (m: Mapa) => NOME_MAPA[m];

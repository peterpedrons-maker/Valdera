import { diaDe } from "./guerra";
import type { ClassId } from "../types";

// ARENA DE PVP (ARENA-PVP.md): a fila, os pontos, as ligas e a temporada. Não conhece tela, mundo nem servidor: quem abre o pátio é quem chama, e a luta em si está em
// sim/pvp.ts (Disputa). O relógio vem de fora, pra a prova poder andar com ele.
export type ModoArena = "1v1" | "2v2";
export const MODOS_ARENA: ModoArena[] = ["1v1", "2v2"];
export const ARENA = {
  nv: 1, // a partir de que nível. LIVRE por enquanto, pra testar (dono, 01/01/2027); o plano é 10
  dif: 99, // diferença de nível entre todos que lutam. Livre também; o plano é 5
  aceita: 20, // segundos pra aceitar
  castigo: 120, // fora da fila pra quem recusa ou não responde
  inicio: 1000,
  k: 32, // quanto uma luta mexe nos pontos; nas primeiras `novas`, o dobro
  novas: 5,
  folga: 80, // diferença de pontos que a fila aceita logo de cara…
  abre: 5, // …e quanto ela cresce a cada segundo de espera
  solta: 120, // depois disso vale qualquer um do nível
  repete: 3, // a mesma pessoa vale pontos contra você tantas vezes por dia
  marcas: [4, 10], // Marcas por luta: perdeu, venceu
  marcasDia: 100,
  historia: 12,
};
export const LIGAS = [
  { id: "bronze", nome: "Bronze", de: 0, cor: "#c08858" }, { id: "prata", nome: "Prata", de: 1100, cor: "#c8d4e0" }, { id: "ouro", nome: "Ouro", de: 1250, cor: "#ffcf5a" }, { id: "rubi", nome: "Rubi", de: 1400, cor: "#ff6a7a" }, { id: "lenda", nome: "Lenda", de: 1550, cor: "#c8a0ff" },
] as const;
export const LENDAS = 10; // quantos cabem na Lenda
export interface RankArena { p: number; v: number; d: number; alto: number } // pontos, vitórias, derrotas, o máximo da temporada
export interface LutaArena { modo: ModoArena; com: string[]; venceu: boolean | null; dp: number; placar: [number, number]; quando: number }
export interface LinhaArena { id: string; nome: string; cls: ClassId; nv: number; p: number; v: number; d: number; liga: number }
// PRÊMIOS: só enfeite, nada que deixe mais forte. Comprado uma vez, é da pessoa pra sempre
export interface PremioArena { id: string; nome: string; custa: number; liga?: number; oque: "titulo" }
export const PREMIOS_ARENA: PremioArena[] = [
  { id: "ar-duelista", nome: "Duelista", custa: 60, oque: "titulo" }, { id: "ar-pe-firme", nome: "Pé Firme", custa: 120, oque: "titulo" }, { id: "ar-gladiador", nome: "Gladiador de Aurem", custa: 250, liga: 1, oque: "titulo" },
  { id: "ar-terror", nome: "Terror do Pátio", custa: 450, liga: 2, oque: "titulo" }, { id: "ar-invicto", nome: "Coroa de Areia", custa: 800, liga: 3, oque: "titulo" },
];
export const tituloArena = (id: string): string | null => { if (!id.startsWith("ar-")) return null; const q = PREMIOS_ARENA.find((p) => p.id === id); if (q) return q.nome; const l = LIGAS.find((k) => id.endsWith("-" + k.id)); return l ? `${l.nome} da Arena` : null; };
export interface ArenaVista {
  temporada: string; vira: number;
  eu: Record<ModoArena, RankArena & { liga: number; lugar: number | null }>;
  topo: Record<ModoArena, LinhaArena[]>;
  historia: LutaArena[]; marcas: number; hoje: number; tem: string[];
}
export interface ArenaAqui { fila: { modo: ModoArena; desde: number; junto: number; gente: number } | null; chamada: { modo: ModoArena; ate: number; total: number; respondi: boolean; sim: number; de: number } | null; castigo: number } // o que a visão de cada um leva sempre
export interface ArenaGuardada { temporada: string; rank: [string, Partial<Record<ModoArena, RankArena>>][]; historia: [string, LutaArena[]][]; marcas: [string, number][]; tem: [string, string[]][]; dia: string; pares: [string, number][]; hoje: [string, number][] }

interface Turma { ids: string[]; modo: ModoArena; desde: number; de: string }
interface Chamada { modo: ModoArena; times: [string[], string[]]; turmas: Turma[]; sim: Set<string>; ate: number }
export interface Quem { nome: string; cls: ClassId; nv: number; online: boolean }
const novo = (): RankArena => ({ p: ARENA.inicio, v: 0, d: 0, alto: ARENA.inicio });
const mesDe = (t: number) => diaDe(t).slice(0, 7);
export const nomeTemporada = (m: string) => { const [a, q] = m.split("-"); return `${["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"][Number(q) - 1]} de ${a}`; };

export class ArenaFila {
  turmas: Turma[] = [];
  chamadas: Chamada[] = [];
  castigo = new Map<string, number>();
  temporada = "";
  rank = new Map<string, Partial<Record<ModoArena, RankArena>>>();
  private historia = new Map<string, LutaArena[]>();
  marcas = new Map<string, number>();
  tem = new Map<string, string[]>();
  private dia = "";
  private pares = new Map<string, number>(); // "a>b" → quantas vezes hoje
  private hoje = new Map<string, number>(); // marcas ganhas hoje
  constructor(private quem: (id: string) => Quem | undefined, private abre: (modo: ModoArena, times: [string[], string[]]) => string | void, private diz: (id: string, texto: string) => void, private toca: (id: string) => void = () => {}) {}

  de(id: string) { return this.turmas.find((t) => t.ids.includes(id)) ?? null; }
  chamada(id: string) { return this.chamadas.find((c) => c.times.flat().includes(id)) ?? null; }
  r(id: string, m: ModoArena): RankArena { return this.rank.get(id)?.[m] ?? novo(); }
  // quem está na Lenda: os dez primeiros, e só acima do ponto dela
  liga(id: string, m: ModoArena): number { const p = this.r(id, m).p; let i = LIGAS.length - 1; while (i > 0 && p < LIGAS[i].de) i--; return i === LIGAS.length - 1 && !this.ordem(m).slice(0, LENDAS).some(([k]) => k === id) ? i - 1 : i; }
  private cache: Partial<Record<ModoArena, [string, RankArena][]>> = {};
  private ordem(m: ModoArena): [string, RankArena][] { return (this.cache[m] ??= [...this.rank].flatMap(([id, r]): [string, RankArena][] => (r[m] && r[m]!.v + r[m]!.d > 0 && this.quem(id) ? [[id, r[m]!]] : [])).sort((a, b) => b[1].p - a[1].p || b[1].v - a[1].v)); }

  // ---------------------------------------------------------------- a fila
  // devolve por que não pode. `ids`: a pessoa, ou ela e a dupla
  entra(id: string, ids: string[], modo: ModoArena, agora: number): string | void {
    if (!MODOS_ARENA.includes(modo)) return "Escolha 1 contra 1 ou 2 contra 2.";
    if (ids.length > (modo === "2v2" ? 2 : 1)) return "No 1 contra 1 se entra sozinho.";
    for (const k of ids) {
      const f = this.quem(k), nome = k === id ? "Você" : f?.nome ?? "A dupla", c = (this.castigo.get(k) ?? 0) - agora;
      if (!f?.online) return `${nome} não está no mundo agora.`;
      if (f.nv < ARENA.nv) return `A arena abre no nível ${ARENA.nv}, e ${k === id ? "você" : nome} tem ${f.nv}.`;
      if (c > 0) return `${nome} recusou uma luta há pouco. Espere ${Math.ceil(c / 1000)} segundos.`;
      if (this.chamada(k)) return `${nome} já tem uma luta pra responder.`;
    }
    if (ids.length === 2 && Math.abs(this.quem(ids[0])!.nv - this.quem(ids[1])!.nv) > ARENA.dif) return `A dupla pode ter até ${ARENA.dif} níveis de diferença.`;
    for (const k of ids) this.sai(k);
    this.turmas.push({ ids: [...ids], modo, desde: agora, de: id });
    for (const k of ids) this.diz(k, k === id ? `Você está na fila da arena, ${modo === "1v1" ? "1 contra 1" : "2 contra 2"}. Pode continuar jogando.` : `${this.quem(id)!.nome} pôs vocês dois na fila da arena.`);
  }
  sai(id: string, porque?: string) {
    const c = this.chamada(id); if (c) this.desfaz(c, c.turmas.filter((t) => t.ids.includes(id)), 0);
    const t = this.de(id); if (!t) return;
    this.turmas = this.turmas.filter((q) => q !== t);
    if (porque) for (const k of t.ids) if (k !== id) this.diz(k, porque);
  }
  responde(id: string, sim: boolean, agora: number) {
    const c = this.chamada(id); if (!c) return;
    if (!sim) return this.desfaz(c, c.turmas.filter((t) => t.ids.includes(id)), agora, [id]);
    c.sim.add(id);
    if (!c.times.flat().every((k) => c.sim.has(k))) return;
    this.chamadas = this.chamadas.filter((q) => q !== c);
    const nao = this.abre(c.modo, c.times);
    if (nao) { for (const k of c.times.flat()) this.diz(k, `${nao} Vocês voltaram pro começo da fila.`); this.turmas.unshift(...c.turmas); }
  }
  // não deu: quem não respondeu sai e espera; os outros voltam pro mesmo lugar
  private desfaz(c: Chamada, fora: Turma[], agora: number, culpa: string[] = []) {
    this.chamadas = this.chamadas.filter((q) => q !== c);
    for (const t of c.turmas) if (fora.includes(t)) for (const k of t.ids) this.diz(k, culpa.includes(k) ? `Você saiu da fila da arena. Dá pra entrar de novo em ${ARENA.castigo / 60} minutos.` : "Sua dupla não aceitou, e vocês saíram da fila da arena."); else { this.turmas.unshift(t); for (const k of t.ids) this.diz(k, "O outro lado não aceitou. Você continua na frente da fila."); }
    for (const k of culpa) this.castigo.set(k, agora + ARENA.castigo * 1000);
  }
  passa(agora: number): boolean {
    let mudou = this.vira(agora);
    for (const c of [...this.chamadas]) if (c.ate <= agora) { const culpa = c.times.flat().filter((k) => !c.sim.has(k)); this.desfaz(c, c.turmas.filter((t) => t.ids.some((k) => culpa.includes(k))), agora, culpa), (mudou = true); }
    for (const [k, t] of this.castigo) if (t <= agora) this.castigo.delete(k);
    this.turmas.sort((a, b) => a.desde - b.desde);
    for (let deNovo = true; deNovo; ) {
      deNovo = false;
      for (const t of this.turmas) {
        const m = this.monta(t, agora); if (!m) continue;
        const usadas = this.turmas.filter((q) => q.ids.some((k) => m.flat().includes(k)));
        this.turmas = this.turmas.filter((q) => !usadas.includes(q));
        this.chamadas.push({ modo: t.modo, times: m, turmas: usadas, sim: new Set(), ate: agora + ARENA.aceita * 1000 });
        for (const k of m.flat()) this.toca(k);
        mudou = deNovo = true; break;
      }
    }
    return mudou;
  }
  private media(ids: string[], m: ModoArena) { return ids.reduce((s, k) => s + this.r(k, m).p, 0) / ids.length; }
  // os dois times mais parelhos em volta de quem espera há mais tempo, ou nada
  private monta(t: Turma, agora: number): [string[], string[]] | null {
    const n = t.modo === "1v1" ? 1 : 2, l = this.turmas.filter((q) => q.modo === t.modo), nv = (ids: string[]) => ids.map((k) => this.quem(k)?.nv ?? -99), junto = (ids: string[]) => { const v = nv(ids); return Math.max(...v) - Math.min(...v) <= ARENA.dif; };
    const limite = (q: Turma[]) => { const s = Math.max(...q.map((k) => (agora - k.desde) / 1000)); return s >= ARENA.solta ? Infinity : ARENA.folga + s * ARENA.abre; };
    const pares = (com: Turma | null, sem: Turma[]): Turma[][] => { const r = l.filter((q) => !sem.includes(q)).slice(0, 24); if (com) return com.ids.length === n ? [[com]] : r.filter((q) => q !== com && q.ids.length + com.ids.length === n).map((q) => [com, q]); return [...r.filter((q) => q.ids.length === n).map((q) => [q]), ...(n === 2 ? r.filter((q) => q.ids.length === 1).flatMap((q, i, a) => a.slice(i + 1).map((o) => [q, o])) : [])]; };
    let melhor: [string[], string[]] | null = null, dif = Infinity;
    for (const A of pares(t, [])) for (const B of pares(null, A)) {
      const a = A.flatMap((q) => q.ids), b = B.flatMap((q) => q.ids); if (!junto([...a, ...b])) continue;
      const d = Math.abs(this.media(a, t.modo) - this.media(b, t.modo)); if (d < dif && d <= limite([...A, ...B])) (dif = d), (melhor = [a, b]);
    }
    return melhor;
  }

  // ---------------------------------------------------------------- acabou: pontos, marcas e história. `venceu`: o time, ou −1 (empate)
  resultado(modo: ModoArena, times: [string[], string[]], venceu: -1 | 0 | 1, placar: [number, number], agora: number): Map<string, { dp: number; p: number; marcas: number }> {
    this.vira(agora);
    const out = new Map<string, { dp: number; p: number; marcas: number }>(), med = [this.media(times[0], modo), this.media(times[1], modo)];
    times.forEach((ids, i) => ids.forEach((id) => {
      const contra = times[1 - i], vezes = Math.max(...contra.map((k) => this.pares.get(`${id}>${k}`) ?? 0)), era = this.r(id, modo), espera = 1 / (1 + 10 ** ((med[1 - i] - era.p) / 400));
      const s = venceu < 0 ? 0.5 : venceu === i ? 1 : 0, k = ARENA.k * (era.v + era.d < ARENA.novas ? 2 : 1), vale = vezes < ARENA.repete;
      const dp = vale && venceu >= 0 ? Math.round(k * (s - espera)) || (s ? 1 : -1) : 0, p = Math.max(0, era.p + dp), q = { p, v: era.v + (s === 1 ? 1 : 0), d: era.d + (s === 0 ? 1 : 0), alto: Math.max(era.alto, p) };
      const ganha = vale ? Math.min(ARENA.marcas[s === 1 ? 1 : 0], ARENA.marcasDia - (this.hoje.get(id) ?? 0)) : 0;
      out.set(id, { dp: p - era.p, p, marcas: Math.max(0, ganha) });
      this.rank.set(id, { ...this.rank.get(id), [modo]: q });
      if (ganha > 0) this.hoje.set(id, (this.hoje.get(id) ?? 0) + ganha), this.marcas.set(id, (this.marcas.get(id) ?? 0) + ganha);
      this.historia.set(id, [{ modo, com: contra.map((c) => this.quem(c)?.nome ?? "alguém"), venceu: venceu < 0 ? null : venceu === i, dp: p - era.p, placar: (i ? [placar[1], placar[0]] : [placar[0], placar[1]]) as [number, number], quando: agora }, ...(this.historia.get(id) ?? [])].slice(0, ARENA.historia));
    }));
    for (const a of times[0]) for (const b of times[1]) this.pares.set(`${a}>${b}`, (this.pares.get(`${a}>${b}`) ?? 0) + 1), this.pares.set(`${b}>${a}`, (this.pares.get(`${b}>${a}`) ?? 0) + 1);
    this.cache = {};
    return out;
  }
  // virou o dia: zera as contas de hoje. Virou o mês: temporada nova, e os pontos voltam metade do caminho até o começo
  private vira(agora: number): boolean {
    const d = diaDe(agora), m = mesDe(agora); let mudou = false;
    if (this.dia !== d) (this.dia = d), this.pares.clear(), this.hoje.clear();
    if (this.temporada !== m) {
      if (this.temporada) {
        for (const modo of MODOS_ARENA) for (const [id] of this.ordem(modo)) { const l = this.liga(id, modo), t = `ar-${this.temporada}-${modo}-${LIGAS[l].id}`; if (l > 0 && !this.tem.get(id)?.includes(t)) this.tem.set(id, [...(this.tem.get(id) ?? []), t]); }
        for (const [id, r] of this.rank) this.rank.set(id, Object.fromEntries(Object.entries(r).map(([k, q]) => { const p = Math.round(ARENA.inicio + (q!.p - ARENA.inicio) / 2); return [k, { p, v: 0, d: 0, alto: p }]; })));
      }
      (this.temporada = m), (this.cache = {}), (mudou = true);
    }
    return mudou;
  }
  compra(id: string, qual: string): string | void {
    const q = PREMIOS_ARENA.find((p) => p.id === qual), tem = this.marcas.get(id) ?? 0; if (!q) return "Isso não está à venda.";
    if (this.tem.get(id)?.includes(qual)) return "Você já tem esse.";
    if (q.liga && Math.max(...MODOS_ARENA.map((m) => this.liga(id, m))) < q.liga) return `Pede a Liga ${LIGAS[q.liga].nome}.`;
    if (tem < q.custa) return `Faltam ${q.custa - tem} Marcas da Arena.`;
    this.marcas.set(id, tem - q.custa), this.tem.set(id, [...(this.tem.get(id) ?? []), qual]);
  }

  // ---------------------------------------------------------------- o que cada um vê
  aqui(id: string, agora: number): ArenaAqui {
    const t = this.de(id), c = this.chamada(id), cas = (this.castigo.get(id) ?? 0);
    return { fila: t && { modo: t.modo, desde: t.desde, junto: t.ids.length, gente: this.turmas.filter((q) => q.modo === t.modo).reduce((s, q) => s + q.ids.length, 0) }, chamada: c && { modo: c.modo, ate: c.ate, total: ARENA.aceita, respondi: c.sim.has(id), sim: c.sim.size, de: c.times.flat().length }, castigo: cas > agora ? cas : 0 };
  }
  vista(id: string, agora: number): ArenaVista {
    const v = new Date(agora); v.setMonth(v.getMonth() + 1, 1), v.setHours(0, 0, 0, 0);
    const eu = Object.fromEntries(MODOS_ARENA.map((m) => { const i = this.ordem(m).findIndex(([k]) => k === id); return [m, { ...this.r(id, m), liga: this.liga(id, m), lugar: i < 0 ? null : i + 1 }]; })) as ArenaVista["eu"];
    const topo = Object.fromEntries(MODOS_ARENA.map((m) => [m, this.ordem(m).slice(0, 50).map(([k, r]) => { const f = this.quem(k)!; return { id: k, nome: f.nome, cls: f.cls, nv: f.nv, p: r.p, v: r.v, d: r.d, liga: this.liga(k, m) }; })])) as ArenaVista["topo"];
    return { temporada: this.temporada, vira: v.getTime() - agora, eu, topo, historia: this.historia.get(id) ?? [], marcas: this.marcas.get(id) ?? 0, hoje: this.hoje.get(id) ?? 0, tem: this.tem.get(id) ?? [] };
  }
  esquece(id: string) { this.sai(id), this.rank.delete(id), this.historia.delete(id), this.marcas.delete(id), this.tem.delete(id), this.castigo.delete(id), (this.cache = {}); }
  guarda(): ArenaGuardada { return { temporada: this.temporada, rank: [...this.rank], historia: [...this.historia], marcas: [...this.marcas], tem: [...this.tem], dia: this.dia, pares: [...this.pares], hoje: [...this.hoje] }; }
  abreDe(g: ArenaGuardada) { (this.temporada = g.temporada), (this.rank = new Map(g.rank)), (this.historia = new Map(g.historia)), (this.marcas = new Map(g.marcas)), (this.tem = new Map(g.tem)), (this.dia = g.dia), (this.pares = new Map(g.pares)), (this.hoje = new Map(g.hoje)), (this.cache = {}); }
}

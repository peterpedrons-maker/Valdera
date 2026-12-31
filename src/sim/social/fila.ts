import { GRUPO_MIN } from "../data/grupo";
import { GRUPO_MAX } from "./regras";
import type { Papel } from "./tipos";

// A FILA DAS MASMORRAS DE GRUPO. Entra sozinho ou com o grupo que já tem; diz quais masmorras servem e o papel de cada um. Só conta gente e papel: quem
// monta o grupo e abre o portal é quem chama. O relógio vem de fora.
//   grupo pronto (3 ou mais que entram juntos): na hora, com quem tem, a não ser que o líder peça pra completar
//   cheio na hora: 5 pessoas com tanque e suporte · depois de 1 min: 3 com tanque e suporte · depois de 3 min: 3 quaisquer
export const FILA_CHEIO = 5, FILA_MEIO_S = 60, FILA_QUALQUER_S = 180, CHAMA_S = 30;
export interface Turma { ids: string[]; papel: Record<string, Papel>; quais: string[]; desde: number; completa?: boolean; de?: string } // `de`: quem apertou. `completa`: já dava pra ir, mas quer mais gente
export interface Chamada { n: number; qual: string; turmas: Turma[]; sim: Set<string>; ate: number }
export const daChamada = (c: Chamada) => c.turmas.flatMap((t) => t.ids);
const conta = (l: Turma[], p: Papel) => l.reduce((s, t) => s + t.ids.filter((id) => t.papel[id] === p).length, 0);
const gente = (l: Turma[]) => l.reduce((s, t) => s + t.ids.length, 0);

export class Fila {
  turmas: Turma[] = [];
  chamadas: Chamada[] = [];
  private n = 1;
  constructor(private abre: (qual: string, turmas: Turma[]) => void, private diz: (id: string, texto: string) => void) {}
  de(id: string) { return this.turmas.find((t) => t.ids.includes(id)) ?? null; }
  chamada(id: string) { return this.chamadas.find((c) => daChamada(c).includes(id)) ?? null; }
  entra(t: Turma) { for (const id of t.ids) this.sai(id); this.turmas.push(t); }
  // saiu um, sai a turma inteira: o grupo foi junto, e desmanchado não é o mesmo pedido
  sai(id: string, porque?: string) {
    const c = this.chamada(id), t = this.de(id) ?? c?.turmas.find((q) => q.ids.includes(id));
    if (c && t) this.desfaz(c, [t]);
    if (!t) return;
    this.turmas = this.turmas.filter((q) => q !== t);
    if (porque) for (const k of t.ids) if (k !== id) this.diz(k, porque);
  }
  responde(id: string, sim: boolean) {
    const c = this.chamada(id); if (!c) return;
    if (!sim) return void this.sai(id, "Alguém do seu grupo não quis entrar agora.");
    c.sim.add(id);
    if (daChamada(c).every((k) => c.sim.has(k))) (this.chamadas = this.chamadas.filter((q) => q !== c)), this.abre(c.qual, c.turmas);
  }
  // não deu: quem respondeu volta pro mesmo lugar na fila, com o tempo que já tinha
  private desfaz(c: Chamada, fora: Turma[]) {
    this.chamadas = this.chamadas.filter((q) => q !== c);
    for (const t of c.turmas) {
      if (fora.includes(t)) continue;
      this.turmas.push(t);
      for (const id of t.ids) this.diz(id, "Alguém não respondeu. Você continua na fila, no mesmo lugar.");
    }
    for (const t of fora) for (const id of t.ids) this.diz(id, "Você saiu da fila das masmorras.");
  }
  passa(agora: number): boolean {
    let mudou = false;
    for (const c of [...this.chamadas]) if (c.ate <= agora) this.desfaz(c, c.turmas.filter((t) => t.ids.some((id) => !c.sim.has(id)))), (mudou = true);
    this.turmas.sort((a, b) => a.desde - b.desde);
    for (let deNovo = true; deNovo; ) {
      deNovo = false;
      for (const t of this.turmas) {
        const m = t.quais.map((q) => [q, this.monta(t, q, agora)] as const).filter(([, l]) => l).sort((a, b) => gente(b[1]!) - gente(a[1]!))[0];
        if (!m) continue;
        this.turmas = this.turmas.filter((q) => !m[1]!.includes(q));
        this.chamadas.push({ n: this.n++, qual: m[0], turmas: m[1]!, sim: new Set(m[1]!.length === 1 && m[1]![0].de ? [m[1]![0].de] : []), ate: agora + CHAMA_S * 1000 }); // grupo pronto: quem apertou foi o líder, e ele já disse sim
        mudou = deNovo = true;
        break;
      }
    }
    return mudou;
  }
  // o melhor grupo que dá pra fazer agora em volta desta turma, ou nada
  private monta(t: Turma, qual: string, agora: number): Turma[] | null {
    if (t.ids.length >= GRUPO_MIN && !t.completa) return [t];
    const l = [t], resto = this.turmas.filter((q) => q !== t && q.quais.includes(qual) && (q.ids.length < GRUPO_MIN || q.completa));
    const poe = (ok: (q: Turma) => boolean) => { for (const q of resto) if (!l.includes(q) && gente(l) + q.ids.length <= GRUPO_MAX && ok(q)) l.push(q); };
    if (!conta(l, "tanque")) { const q = resto.find((k) => conta([k], "tanque") && gente(l) + k.ids.length <= GRUPO_MAX); if (q) l.push(q); }
    if (!conta(l, "suporte")) { const q = resto.find((k) => !l.includes(k) && conta([k], "suporte") && gente(l) + k.ids.length <= GRUPO_MAX); if (q) l.push(q); }
    poe((q) => !!conta([q], "atacante")); // depois da base, quem bate
    const base = conta(l, "tanque") > 0 && conta(l, "suporte") > 0, espera = (agora - t.desde) / 1000;
    if (gente(l) < FILA_CHEIO) poe(() => true); // sobrou lugar: segundo tanque ou suporte é melhor que esperar
    const n = gente(l);
    if (base && n >= FILA_CHEIO) return l;
    if (base && n >= GRUPO_MIN && espera >= FILA_MEIO_S) return l;
    return n >= GRUPO_MIN && espera >= FILA_QUALQUER_S ? l : null;
  }
}

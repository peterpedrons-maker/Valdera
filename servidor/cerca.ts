import type { Banco } from "./banco";

// A CERCA. O servidor já não acredita no jogo: quem mexe no próprio navegador só estraga a própria tela. A cerca cuida do resto: percebe quem tenta, junta
// as tentativas, guarda um aviso pro dono e, se a pessoa insiste, desliga. Ela nunca bloqueia ninguém: isso é decisão do dono.
// `certeza`: o jogo de verdade nunca faz isto, nem com a internet ruim. As outras podem ter explicação, e o aviso diz isso.
export type Tipo = "torta" | "impossivel" | "longe" | "parede" | "salto" | "corre" | "pressa" | "senha" | "convite" | "ouro" | "robo" | "foge";
interface Regra { n: number; janela: number; certeza: boolean; texto: string; tira?: number } // `n` vezes dentro da janela (segundos) viram aviso; `tira`: quantas desligam
export const REGRAS: Record<Tipo, Regra> = {
  torta: { n: 3, janela: 600, certeza: true, texto: "mandou mensagens forjadas, que o jogo nunca manda", tira: 6 },
  impossivel: { n: 12, janela: 120, certeza: false, texto: "pediu coisas que a tela do jogo não oferece", tira: 120 },
  longe: { n: 4, janela: 300, certeza: true, texto: "tentou usar loja ou oficina de muito longe", tira: 40 },
  parede: { n: 12, janela: 300, certeza: true, texto: "tentou atravessar parede", tira: 90 },
  salto: { n: 40, janela: 300, certeza: true, texto: "tentou se teleportar", tira: 150 },
  corre: { n: 25, janela: 120, certeza: true, texto: "tentou andar mais rápido do que o jogo deixa", tira: 90 },
  pressa: { n: 150, janela: 60, certeza: false, texto: "mandou comandos numa velocidade de programa, não de mão" },
  senha: { n: 1, janela: 600, certeza: false, texto: "errou a senha muitas vezes: pode ser alguém tentando entrar na conta de outra pessoa" },
  convite: { n: 1, janela: 600, certeza: false, texto: "alguém chutou códigos de convite" },
  ouro: { n: 1, janela: 3600, certeza: false, texto: "ganhou ouro demais em uma hora: pode ter achado um defeito do jogo" },
  robo: { n: 1, janela: 3600, certeza: false, texto: "está matando monstro há muitas horas sem parar: pode ser um programa jogando sozinho" },
  foge: { n: 4, janela: 3600, certeza: false, texto: "fecha o jogo no meio da luta quando está quase morrendo" },
};
export interface Quem { conta: string | null; login: string; boneco: string }
export interface Alerta { id: number; conta: string | null; login: string; boneco: string; tipo: Tipo; vezes: number; detalhe: string; primeira: number; ultima: number; visto: number }
export const frase = (a: Pick<Alerta, "tipo" | "login" | "boneco" | "detalhe">) => `${a.boneco ? `${a.boneco} (conta ${a.login})` : a.login ? `Conta ${a.login}` : "Sem conta"}: ${REGRAS[a.tipo]?.texto ?? a.tipo}.${a.detalhe ? ` ${a.detalhe}` : ""}`;
// quanto ouro dá pra ganhar por hora sem receber de ninguém, com folga: no 50, vender uma mochila inteira de raros e fechar missões
export const ouroMax = (nv: number) => 160e3 + nv * nv * 500;
const RESPIRO = 10 * 60e3, SEM_PARAR = 5 * 3600e3, DE_NOVO = 3 * 3600e3;

export class Cerca {
  private conta = new Map<string, number[]>(); // tentativas recentes, por pessoa e tipo
  private dito = new Map<string, number>(); // quando foi o último recado: um por pessoa e tipo a cada meia hora
  private lida = new Map<string, { de: number; ult: number; marca: number }>();
  private bolso = new Map<string, { ouro: number; soma: number; de: number }>();
  constructor(private b: Banco, private recado: (texto: string, certeza: boolean) => void, private agora = () => Date.now()) {}
  // devolve true quando já chega: a porta desliga a pessoa
  nota(tipo: Tipo, q: Quem, detalhe = ""): boolean {
    const R = REGRAS[tipo], a = this.agora(), k = `${tipo}|${q.conta ?? q.login}`;
    if (this.conta.size > 5000) for (const [i, l] of this.conta) if (a - l[l.length - 1] > 3600e3) this.conta.delete(i);
    const l = (this.conta.get(k) ?? []).filter((t) => a - t < R.janela * 1000); l.push(a); if (l.length > 400) l.shift(); this.conta.set(k, l);
    if (l.length < R.n) return false;
    if (a - (this.dito.get(k) ?? 0) > 30 * 60e3 || l.length === R.tira) {
      this.dito.set(k, a);
      const d = [detalhe, l.length === R.tira ? "Insistiu, e o servidor desligou." : ""].filter(Boolean).join(" ");
      this.b.poeAlerta({ conta: q.conta, login: q.login, boneco: q.boneco, tipo, vezes: l.length, detalhe: d.slice(0, 300) }, a), this.recado(frase({ ...q, tipo, detalhe: d }), R.certeza);
    }
    return !!R.tira && l.length >= R.tira;
  }
  // derrubou um monstro. Dez minutos sem derrubar nada contam como descanso
  matou(q: Quem) {
    const a = this.agora(), k = q.conta ?? q.boneco, s = this.lida.get(k);
    if (!s || a - s.ult > RESPIRO) return void this.lida.set(k, { de: a, ult: a, marca: SEM_PARAR });
    s.ult = a; if (a - s.de < s.marca) return;
    s.marca += DE_NOVO, this.dito.delete(`robo|${k}`), this.nota("robo", q, `${Math.floor((a - s.de) / 3600e3)} horas seguidas.`);
  }
  // de tempos em tempos: quanto ouro ele tem. O que veio de outra pessoa (troca, barraca) entra por `recebeu` e não conta
  ouro(q: Quem, nv: number, tem: number) {
    const a = this.agora(), k = q.conta + q.boneco, s = this.bolso.get(k);
    if (!s) return void this.bolso.set(k, { ouro: tem, soma: 0, de: a });
    s.soma += Math.max(0, tem - s.ouro), (s.ouro = tem);
    if (s.soma > ouroMax(nv)) this.nota("ouro", q, `${Math.round(s.soma).toLocaleString("pt-BR")} de ouro em ${Math.max(1, Math.round((a - s.de) / 60e3))} min, no nível ${nv}.`), (s.soma = 0), (s.de = a);
    else if (a - s.de > 3600e3) (s.soma = 0), (s.de = a);
  }
  recebeu(q: Quem, n: number) { const s = this.bolso.get(q.conta + q.boneco); if (s) s.ouro += n; }
  saiu(q: Quem) { this.bolso.delete(q.conta + q.boneco); }
}

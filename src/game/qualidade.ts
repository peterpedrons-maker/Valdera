// Qualidade do desenho. No automático o jogo mede os quadros por segundo e desce até ficar liso, e lembra disso na
// próxima vez que abrir; quem quiser escolhe na mão, em Opções. `px` = linhas desenhadas, `teto` = linhas na tela.
export interface Nivel { nome: string; grama: number; px: number; sombra: number; serrilhado: number; teto: number; contato: boolean }
export const NIVEIS: Nivel[] = [
  { nome: "Alto", grama: 1, px: 1080, sombra: 2048, serrilhado: 4, teto: 1440, contato: true },
  { nome: "Médio", grama: 0.6, px: 900, sombra: 1536, serrilhado: 2, teto: 1080, contato: true },
  { nome: "Baixo", grama: 0.35, px: 720, sombra: 1024, serrilhado: 2, teto: 900, contato: false },
  { nome: "Mínimo", grama: 0.15, px: 540, sombra: 768, serrilhado: 0, teto: 720, contato: false },
];
const SALVO = "valdera-graficos";
export type Modo = "auto" | number;
export const graficos: { modo: Modo; auto: number; fps: boolean } = { modo: "auto", auto: 0, fps: false };
try {
  Object.assign(graficos, JSON.parse(localStorage.getItem(SALVO) ?? "{}"));
} catch {
  /* sem armazenamento: começa do padrão */
}
const cabe = (n: unknown) => Math.max(0, Math.min(NIVEIS.length - 1, Math.round(Number(n) || 0)));
graficos.auto = cabe(graficos.auto);
if (graficos.modo !== "auto") graficos.modo = cabe(graficos.modo);
export const nivelAtual = () => (graficos.modo === "auto" ? graficos.auto : graficos.modo);
export function salvaGraficos() {
  try {
    localStorage.setItem(SALVO, JSON.stringify(graficos));
  } catch {
    /* só não lembra */
  }
}

// mede os quadros em janelas de 2 segundos; engasgo isolado (carregar, trocar de janela) não conta
export class Medidor {
  fps = 60;
  private soma = 0;
  private n = 0;
  private longos = 0;
  private espera = 5;
  private antes = 0; // quadros por segundo antes da primeira descida
  private parou = false;
  reinicia() {
    (this.soma = this.n = 0), (this.espera = 2), (this.antes = 0), (this.parou = false);
  }
  // devolve o nível pra onde ir, ou null pra ficar como está
  quadro(dt: number, nivel: number): number | null {
    if (dt <= 0) return null;
    // um quadro muito longo sozinho é engasgo; vários seguidos é o computador que não dá conta
    if (dt > 0.25) {
      if (++this.longos < 4) return null;
      dt = Math.min(dt, 1);
    } else this.longos = 0;
    if (this.espera > 0) {
      this.espera -= dt;
      return null;
    }
    this.soma += dt;
    this.n++;
    if (this.soma < 2) return null;
    this.fps = this.n / this.soma;
    this.soma = this.n = 0;
    if (this.parou || this.fps >= 50) return null;
    if (nivel < NIVEIS.length - 1) {
      this.antes ||= this.fps;
      this.espera = 1;
      return nivel + 1;
    }
    // no mínimo e nada mudou: o limite não é o desenho (tela de 30 Hz, economia de bateria). Volta o que der
    this.parou = true;
    return this.antes && this.fps < this.antes * 1.12 ? 1 : null;
  }
}

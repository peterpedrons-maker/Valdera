import { DatabaseSync } from "node:sqlite";

// PORTARIA DO MUNDO DE TESTE: só entra quem já tem conta no jogo (dono, 01/01/2027). Ela lê o banco do jogo de verdade, e SÓ lê: abre na hora da pergunta e fecha em seguida,
// pra nunca segurar um arquivo que o servidor do jogo precise trocar. Nenhum personagem vem de lá, e nada do teste volta pra lá.
export interface DoJogo { id: string; login: string; senha: string; sal: string; bloqueada: string | null; dono: string | null }
const CAMPOS = "c.id, c.login, c.senha, c.sal, c.bloqueada, c.dono";
export class Portaria {
  constructor(private arquivo: string) {}
  private le(sql: string, ...v: (string | number)[]): DoJogo | undefined {
    const db = new DatabaseSync(this.arquivo, { readOnly: true });
    try { db.exec("PRAGMA busy_timeout = 2000"); return db.prepare(sql).get(...v) as DoJogo | undefined; } finally { db.close(); }
  }
  porLogin(login: string) { return this.le(`SELECT ${CAMPOS} FROM contas c WHERE c.login = ?`, login); }
  porId(id: string) { return this.le(`SELECT ${CAMPOS} FROM contas c WHERE c.id = ?`, id); }
  porChave(resumo: string) { return this.le(`SELECT ${CAMPOS} FROM chaves k JOIN contas c ON c.id = k.conta WHERE k.resumo = ? AND k.ate > ?`, resumo, Date.now()); }
}

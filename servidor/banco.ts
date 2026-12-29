import { DatabaseSync } from "node:sqlite";
import type { CharacterData } from "../src/sim/character";
import type { ClassId } from "../src/sim/types";
import type { Guardado } from "../src/sim/social/central";

// O BANCO. Um arquivo só (SQLite, que já vem no Node). Tudo o que fala com ele passa por aqui: trocar por PostgreSQL mais tarde é reescrever este arquivo.
// Nada de texto do jogador dentro do comando: sempre por parâmetro.
export interface LinhaConta { id: string; login: string; senha: string; sal: string }
export interface LinhaBoneco { id: string; conta: string; nome: string; cls: ClassId; nv: number; rev: number; dados: string }
export class Banco {
  private db: DatabaseSync;
  constructor(arquivo: string) {
    this.db = new DatabaseSync(arquivo);
    this.db.exec(`PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;
      CREATE TABLE IF NOT EXISTS contas (id TEXT PRIMARY KEY, login TEXT NOT NULL UNIQUE, senha TEXT NOT NULL, sal TEXT NOT NULL, criada INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS chaves (resumo TEXT PRIMARY KEY, conta TEXT NOT NULL REFERENCES contas(id) ON DELETE CASCADE, ate INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS bonecos (id TEXT PRIMARY KEY, conta TEXT NOT NULL REFERENCES contas(id), nome TEXT NOT NULL, chave TEXT NOT NULL UNIQUE, cls TEXT NOT NULL, nv INTEGER NOT NULL, rev INTEGER NOT NULL, dados TEXT NOT NULL, apagado INTEGER);
      CREATE INDEX IF NOT EXISTS bonecos_conta ON bonecos(conta);
      CREATE TABLE IF NOT EXISTS mundo (nome TEXT PRIMARY KEY, dados TEXT NOT NULL);`);
  }
  // tudo ou nada: se `f` falhar no meio, nada fica gravado
  junto<T>(f: () => T): T {
    this.db.exec("BEGIN IMMEDIATE");
    try { const r = f(); this.db.exec("COMMIT"); return r; } catch (e) { this.db.exec("ROLLBACK"); throw e; }
  }
  conta(login: string) { return this.db.prepare("SELECT id, login, senha, sal FROM contas WHERE login = ?").get(login) as LinhaConta | undefined; }
  contaPorId(id: string) { return this.db.prepare("SELECT id, login, senha, sal FROM contas WHERE id = ?").get(id) as LinhaConta | undefined; }
  criaConta(c: LinhaConta) { return this.db.prepare("INSERT OR IGNORE INTO contas (id, login, senha, sal, criada) VALUES (?, ?, ?, ?, ?)").run(c.id, c.login, c.senha, c.sal, Date.now()).changes === 1; }
  // da chave de entrada só fica o resumo: quem ler o banco não entra na conta de ninguém
  poeChave(resumo: string, conta: string, ate: number) { this.db.prepare("DELETE FROM chaves WHERE ate < ?").run(Date.now()), this.db.prepare("INSERT INTO chaves (resumo, conta, ate) VALUES (?, ?, ?)").run(resumo, conta, ate); }
  chave(resumo: string) { return (this.db.prepare("SELECT conta FROM chaves WHERE resumo = ? AND ate > ?").get(resumo, Date.now()) as { conta: string } | undefined)?.conta; }
  tiraChave(resumo: string) { this.db.prepare("DELETE FROM chaves WHERE resumo = ?").run(resumo); }
  bonecos(conta: string) { return this.db.prepare("SELECT id, conta, nome, cls, nv, rev, dados FROM bonecos WHERE conta = ? AND apagado IS NULL ORDER BY nv DESC, nome").all(conta) as unknown as LinhaBoneco[]; }
  boneco(id: string, conta: string) { return this.db.prepare("SELECT id, conta, nome, cls, nv, rev, dados FROM bonecos WHERE id = ? AND conta = ? AND apagado IS NULL").get(id, conta) as LinhaBoneco | undefined; }
  criaBoneco(id: string, conta: string, chave: string, d: CharacterData) { return this.db.prepare("INSERT OR IGNORE INTO bonecos (id, conta, nome, chave, cls, nv, rev, dados) VALUES (?, ?, ?, ?, ?, ?, 1, ?)").run(id, conta, d.name, chave, d.cls, d.level, JSON.stringify(d)).changes === 1; }
  // apagar guarda a linha (dá pra devolver a quem se arrepender) e solta o nome
  apagaBoneco(id: string, conta: string) { return this.db.prepare("UPDATE bonecos SET apagado = ?, chave = chave || ':' || id WHERE id = ? AND conta = ? AND apagado IS NULL").run(Date.now(), id, conta).changes === 1; }
  salva(id: string, rev: number, d: CharacterData) { this.db.prepare("UPDATE bonecos SET cls = ?, nv = ?, rev = ?, dados = ? WHERE id = ?").run(d.cls, d.level, rev, JSON.stringify(d), id); }
  social(): Guardado | null { const q = this.db.prepare("SELECT dados FROM mundo WHERE nome = 'social'").get() as { dados: string } | undefined; return q ? (JSON.parse(q.dados) as Guardado) : null; }
  salvaSocial(g: Guardado) { this.db.prepare("INSERT INTO mundo (nome, dados) VALUES ('social', ?) ON CONFLICT(nome) DO UPDATE SET dados = excluded.dados").run(JSON.stringify(g)); }
  fecha() { this.db.close(); }
}

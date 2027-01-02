import { DatabaseSync } from "node:sqlite";
import type { CharacterData } from "../src/sim/character";
import type { ClassId } from "../src/sim/types";
import type { Guardado } from "../src/sim/social/central";
import type { Alerta, Tipo } from "./cerca";

// O BANCO. Um arquivo só (SQLite, que já vem no Node). Tudo o que fala com ele passa por aqui: trocar por PostgreSQL mais tarde é reescrever este arquivo.
// Nada de texto do jogador dentro do comando: sempre por parâmetro.
export interface LinhaConta { id: string; login: string; senha: string; sal: string; resgate: string | null; bloqueada: string | null }
export interface LinhaConvite { codigo: string; usos: number; ate: number; nota: string }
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
      CREATE TABLE IF NOT EXISTS mundo (nome TEXT PRIMARY KEY, dados TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS convites (codigo TEXT PRIMARY KEY, usos INTEGER NOT NULL, ate INTEGER NOT NULL, nota TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS alertas (id INTEGER PRIMARY KEY, conta TEXT, login TEXT NOT NULL, boneco TEXT NOT NULL, tipo TEXT NOT NULL, vezes INTEGER NOT NULL, detalhe TEXT NOT NULL, primeira INTEGER NOT NULL, ultima INTEGER NOT NULL, visto INTEGER NOT NULL DEFAULT 0);`);
    // banco feito antes do resgate e do bloqueio: ganha as colunas sem perder nada
    const tem = new Set((this.db.prepare("PRAGMA table_info(contas)").all() as { name: string }[]).map((q) => q.name));
    for (const c of ["resgate", "bloqueada", "convite", "dono"]) if (!tem.has(c)) this.db.exec(`ALTER TABLE contas ADD COLUMN ${c} TEXT`);
  }
  // tudo ou nada: se `f` falhar no meio, nada fica gravado
  junto<T>(f: () => T): T {
    this.db.exec("BEGIN IMMEDIATE");
    try { const r = f(); this.db.exec("COMMIT"); return r; } catch (e) { this.db.exec("ROLLBACK"); throw e; }
  }
  conta(login: string) { return this.db.prepare("SELECT id, login, senha, sal, resgate, bloqueada FROM contas WHERE login = ?").get(login) as LinhaConta | undefined; }
  contaPorId(id: string) { return this.db.prepare("SELECT id, login, senha, sal, resgate, bloqueada FROM contas WHERE id = ?").get(id) as LinhaConta | undefined; }
  // mundo de teste: a conta do jogo ganha uma ficha aqui, sem senha nenhuma (quem confere a senha é a portaria). Login igual feito antes, à mão, cede o nome
  espelha(id: string, login: string, dono: boolean) {
    this.junto(() => {
      this.db.prepare("UPDATE contas SET login = login || '~' || substr(id, 1, 8) WHERE login = ? AND id <> ?").run(login, id);
      this.db.prepare("INSERT INTO contas (id, login, senha, sal, criada) VALUES (?, ?, '', '', ?) ON CONFLICT(id) DO UPDATE SET login = excluded.login").run(id, login, Date.now());
      this.db.prepare("UPDATE contas SET dono = ? WHERE id = ?").run(dono ? "1" : null, id);
    });
  }
  // conta e convite na mesma tacada: dois usando o último uso ao mesmo tempo, só um entra
  criaConta(c: Omit<LinhaConta, "bloqueada">, convite: string | null): "ok" | "login" | "convite" {
    return this.junto(() => {
      if (this.conta(c.login)) return "login";
      if (convite !== null && this.db.prepare("UPDATE convites SET usos = usos - 1 WHERE codigo = ? AND usos > 0 AND ate > ?").run(convite, Date.now()).changes !== 1) return "convite";
      this.db.prepare("INSERT INTO contas (id, login, senha, sal, criada, resgate, convite) VALUES (?, ?, ?, ?, ?, ?, ?)").run(c.id, c.login, c.senha, c.sal, Date.now(), c.resgate, convite);
      return "ok";
    });
  }
  // senha nova derruba todas as entradas antigas: quem estava com a conta aberta em outro lugar sai
  poeSenha(id: string, senha: string, sal: string, resgate?: string) { this.junto(() => { this.db.prepare("UPDATE contas SET senha = ?, sal = ?, resgate = COALESCE(?, resgate) WHERE id = ?").run(senha, sal, resgate ?? null, id); this.db.prepare("DELETE FROM chaves WHERE conta = ?").run(id); }); }
  poeResgate(id: string, resgate: string) { this.db.prepare("UPDATE contas SET resgate = ? WHERE id = ?").run(resgate, id); }
  bloqueia(id: string, porque: string | null) { this.junto(() => { this.db.prepare("UPDATE contas SET bloqueada = ? WHERE id = ?").run(porque, id); if (porque !== null) this.db.prepare("DELETE FROM chaves WHERE conta = ?").run(id); }); }
  bloqueadas() { return new Map((this.db.prepare("SELECT id, bloqueada FROM contas WHERE bloqueada IS NOT NULL").all() as { id: string; bloqueada: string }[]).map((q) => [q.id, q.bloqueada])); }
  contas() { return this.db.prepare("SELECT c.login, c.criada, c.bloqueada, c.convite, c.dono, GROUP_CONCAT(b.nome || ' ' || b.nv, ', ') AS bonecos FROM contas c LEFT JOIN bonecos b ON b.conta = c.id AND b.apagado IS NULL GROUP BY c.id ORDER BY c.criada").all() as { login: string; criada: number; bloqueada: string | null; convite: string | null; dono: string | null; bonecos: string | null }[]; }
  // avisos da cerca (cerca.ts). O mesmo tipo, da mesma pessoa, que o dono ainda não viu, soma no aviso que já existe
  poeAlerta(a: { conta: string | null; login: string; boneco: string; tipo: Tipo; vezes: number; detalhe: string }, agora: number) {
    const q = this.db.prepare("SELECT id FROM alertas WHERE login = ? AND tipo = ? AND visto = 0 AND ultima > ?").get(a.login, a.tipo, agora - 864e5) as { id: number } | undefined;
    if (q) this.db.prepare("UPDATE alertas SET vezes = vezes + ?, ultima = ?, detalhe = ?, boneco = ? WHERE id = ?").run(a.vezes, agora, a.detalhe, a.boneco, q.id);
    else this.db.prepare("INSERT INTO alertas (conta, login, boneco, tipo, vezes, detalhe, primeira, ultima) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(a.conta, a.login, a.boneco, a.tipo, a.vezes, a.detalhe, agora, agora), this.db.prepare("DELETE FROM alertas WHERE id <= (SELECT MAX(id) FROM alertas) - 500").run();
  }
  alertas(novos = false) { return this.db.prepare(`SELECT id, conta, login, boneco, tipo, vezes, detalhe, primeira, ultima, visto FROM alertas ${novos ? "WHERE visto = 0" : ""} ORDER BY visto, ultima DESC LIMIT 40`).all() as unknown as Alerta[]; }
  viuAlertas(id: number | null) { this.db.prepare("UPDATE alertas SET visto = 1 WHERE ? IS NULL OR id = ?").run(id, id); }
  // a conta do dono recebe os avisos dentro do jogo, e pode bloquear de lá
  poeDono(id: string, sim: boolean) { this.db.prepare("UPDATE contas SET dono = ? WHERE id = ?").run(sim ? "1" : null, id); }
  donos() { return new Set((this.db.prepare("SELECT id FROM contas WHERE dono = '1'").all() as { id: string }[]).map((q) => q.id)); }
  contaDoBoneco(chave: string) { return this.db.prepare("SELECT c.id, c.login, b.nome FROM bonecos b JOIN contas c ON c.id = b.conta WHERE b.chave = ? AND b.apagado IS NULL").get(chave) as { id: string; login: string; nome: string } | undefined; }
  poeConvite(c: LinhaConvite) { this.db.prepare("INSERT INTO convites (codigo, usos, ate, nota) VALUES (?, ?, ?, ?)").run(c.codigo, c.usos, c.ate, c.nota); }
  convites() { return this.db.prepare("SELECT codigo, usos, ate, nota FROM convites WHERE usos > 0 AND ate > ? ORDER BY ate").all(Date.now()) as unknown as LinhaConvite[]; }
  tiraConvite(codigo: string) { return this.db.prepare("DELETE FROM convites WHERE codigo = ?").run(codigo).changes === 1; }
  // da chave de entrada só fica o resumo: quem ler o banco não entra na conta de ninguém
  poeChave(resumo: string, conta: string, ate: number) { this.db.prepare("DELETE FROM chaves WHERE ate < ?").run(Date.now()), this.db.prepare("INSERT INTO chaves (resumo, conta, ate) VALUES (?, ?, ?)").run(resumo, conta, ate); }
  chave(resumo: string) { return (this.db.prepare("SELECT conta FROM chaves WHERE resumo = ? AND ate > ?").get(resumo, Date.now()) as { conta: string } | undefined)?.conta; }
  tiraChave(resumo: string) { this.db.prepare("DELETE FROM chaves WHERE resumo = ?").run(resumo); }
  bonecos(conta: string) { return this.db.prepare("SELECT id, conta, nome, cls, nv, rev, dados FROM bonecos WHERE conta = ? AND apagado IS NULL ORDER BY nv DESC, nome").all(conta) as unknown as LinhaBoneco[]; }
  // todo mundo que joga, pro ranking. Conta bloqueada fica de fora
  vivos() { return new Set((this.db.prepare("SELECT id FROM bonecos WHERE apagado IS NULL").all() as { id: string }[]).map((q) => q.id)); }
  todos() { return this.db.prepare("SELECT b.id, b.dados FROM bonecos b JOIN contas c ON c.id = b.conta WHERE b.apagado IS NULL AND c.bloqueada IS NULL").all() as { id: string; dados: string }[]; }
  boneco(id: string, conta: string) { return this.db.prepare("SELECT id, conta, nome, cls, nv, rev, dados FROM bonecos WHERE id = ? AND conta = ? AND apagado IS NULL").get(id, conta) as LinhaBoneco | undefined; }
  criaBoneco(id: string, conta: string, chave: string, d: CharacterData) { return this.db.prepare("INSERT OR IGNORE INTO bonecos (id, conta, nome, chave, cls, nv, rev, dados) VALUES (?, ?, ?, ?, ?, ?, 1, ?)").run(id, conta, d.name, chave, d.cls, d.level, JSON.stringify(d)).changes === 1; }
  // apagar guarda a linha (dá pra devolver a quem se arrepender) e solta o nome
  apagaBoneco(id: string, conta: string) { return this.db.prepare("UPDATE bonecos SET apagado = ?, chave = chave || ':' || id WHERE id = ? AND conta = ? AND apagado IS NULL").run(Date.now(), id, conta).changes === 1; }
  salva(id: string, rev: number, d: CharacterData) { this.db.prepare("UPDATE bonecos SET cls = ?, nv = ?, rev = ?, dados = ? WHERE id = ?").run(d.cls, d.level, rev, JSON.stringify(d), id); }
  // o leilão mora numa linha só dele: voltar pra uma versão antiga do servidor, que não o conhece, não apaga o que está anunciado
  private mundo(nome: string) { return (this.db.prepare("SELECT dados FROM mundo WHERE nome = ?").get(nome) as { dados: string } | undefined)?.dados; }
  private poeMundo(nome: string, dados: string) { this.db.prepare("INSERT INTO mundo (nome, dados) VALUES (?, ?) ON CONFLICT(nome) DO UPDATE SET dados = excluded.dados").run(nome, dados); }
  ajustes(): Record<string, number | string> { try { return JSON.parse(this.mundo("ajustes") ?? "{}") as Record<string, number | string>; } catch { return {}; } }
  salvaAjustes(a: Record<string, number | string>) { this.poeMundo("ajustes", JSON.stringify(a)); }
  social(): Guardado | null { const q = this.mundo("social"), l = this.mundo("leilao"); return q || l ? { contas: [], guildas: [], seq: 1, ...(q ? (JSON.parse(q) as Guardado) : {}), leilao: l ? JSON.parse(l) : undefined } : null; }
  salvaSocial({ leilao, ...g }: Guardado) { this.poeMundo("social", JSON.stringify(g)); if (leilao) this.poeMundo("leilao", JSON.stringify(leilao)); }
  fecha() { this.db.close(); }
}

import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { LOGIN, SENHA_MAX, SENHA_MIN } from "../src/sim/rede/protocolo";
import type { Banco } from "./banco";

// CONTAS. A senha nunca é guardada nem escrita em registro nenhum: fica só o resultado do scrypt, com sal próprio de cada conta.
const VALE_MS = 30 * 864e5, FALSA = { senha: Buffer.alloc(64).toString("hex"), sal: "0".repeat(32) };
const mistura = (senha: string, sal: string) => new Promise<Buffer>((ok, no) => scrypt(senha.normalize("NFKC"), sal, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k))));
const resumo = (chave: string) => createHash("sha256").update(chave).digest("hex");

// quem erra muito espera: por endereço e por login, pra não dar pra tentar senha à vontade nem de um lugar só nem de muitos
export class Freio {
  private m = new Map<string, { n: number; ate: number }>();
  constructor(private max: number, private janela: number) {}
  preso(k: string, agora = Date.now()) { const q = this.m.get(k); return !!q && q.ate > agora && q.n >= this.max; }
  conta(k: string, agora = Date.now()) {
    if (this.m.size > 20000) for (const [a, q] of this.m) if (q.ate <= agora) this.m.delete(a);
    const q = this.m.get(k); if (!q || q.ate <= agora) this.m.set(k, { n: 1, ate: agora + this.janela }); else q.n++;
  }
  solta(k: string) { this.m.delete(k); }
}
export class Contas {
  private porLugar = new Freio(20, 10 * 60e3); private porLogin = new Freio(8, 10 * 60e3); private novas = new Freio(6, 60 * 60e3); private fazendo = 0;
  constructor(private b: Banco) {}
  private novaChave(conta: string) { const chave = randomBytes(32).toString("base64url"); this.b.poeChave(resumo(chave), conta, Date.now() + VALE_MS); return chave; }
  private async pesada<T>(f: () => Promise<T>): Promise<T | null> { if (this.fazendo >= 8) return null; this.fazendo++; try { return await f(); } finally { this.fazendo--; } }
  async cria(login: string, senha: string, lugar: string): Promise<{ erro: string } | { conta: string; login: string; chave: string }> {
    login = login.trim().toLowerCase();
    if (!LOGIN.test(login)) return { erro: "O login tem de 3 a 24 letras sem acento, números, ponto ou traço." };
    if (senha.length < SENHA_MIN || senha.length > SENHA_MAX) return { erro: `A senha precisa de pelo menos ${SENHA_MIN} letras ou números.` };
    if (senha.toLowerCase().includes(login)) return { erro: "A senha não pode ter o login dentro." };
    if (this.novas.preso(lugar)) return { erro: "Muitas contas novas daqui. Tente mais tarde." };
    const sal = randomBytes(16).toString("hex"), k = await this.pesada(() => mistura(senha, sal));
    if (!k) return { erro: "O servidor está cheio de pedidos. Tente de novo em instantes." };
    const id = randomUUID();
    if (!this.b.criaConta({ id, login, senha: k.toString("hex"), sal })) return { erro: "Esse login já existe." };
    this.novas.conta(lugar);
    return { conta: id, login, chave: this.novaChave(id) };
  }
  async entra(login: string, senha: string, lugar: string): Promise<{ erro: string } | { conta: string; login: string; chave: string }> {
    login = login.trim().toLowerCase();
    if (this.porLugar.preso(lugar) || this.porLogin.preso(login)) return { erro: "Muitas tentativas. Espere dez minutos." };
    // login que não existe demora o mesmo tanto: não dá pra descobrir quem tem conta pelo tempo da resposta
    const c = senha.length <= SENHA_MAX ? this.b.conta(login) : undefined, k = await this.pesada(() => mistura(senha.slice(0, SENHA_MAX), c?.sal ?? FALSA.sal));
    if (!k) return { erro: "O servidor está cheio de pedidos. Tente de novo em instantes." };
    if (!timingSafeEqual(k, Buffer.from(c?.senha ?? FALSA.senha, "hex")) || !c) return this.porLugar.conta(lugar), this.porLogin.conta(login), { erro: "Login ou senha errados." };
    this.porLogin.solta(login);
    return { conta: c.id, login: c.login, chave: this.novaChave(c.id) };
  }
  volta(chave: string): { conta: string; login: string } | null { const id = this.b.chave(resumo(chave)), c = id ? this.b.contaPorId(id) : undefined; return c ? { conta: c.id, login: c.login } : null; }
  sai(chave: string) { this.b.tiraChave(resumo(chave)); }
}

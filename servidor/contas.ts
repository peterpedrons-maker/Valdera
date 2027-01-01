import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { LOGIN, SENHA_MAX, SENHA_MIN } from "../src/sim/rede/protocolo";
import type { Banco } from "./banco";
import type { DoJogo, Portaria } from "./portaria";

// CONTAS. A senha nunca é guardada nem escrita em registro nenhum: fica só o resultado do scrypt, com sal próprio de cada conta.
const VALE_MS = 30 * 864e5, FALSA = { senha: Buffer.alloc(64).toString("hex"), sal: "0".repeat(32) };
const mistura = (senha: string, sal: string) => new Promise<Buffer>((ok, no) => scrypt(senha.normalize("NFKC"), sal, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k))));
const resumo = (chave: string) => createHash("sha256").update(chave).digest("hex");
// códigos que gente lê e digita: sem 0/O, 1/I/L, U/V. Maiúscula, minúscula, espaço e traço não importam na hora de digitar
const LETRAS = "23456789ABCDEFGHJKMNPQRSTWXYZ";
const sorteia = (n: number) => { let s = ""; while (s.length < n) for (const b of randomBytes(n * 2)) if (b < 232 && s.length < n) s += LETRAS[b % 29]; return s; }; // 232 = 29 × 8: todas as letras com a mesma chance
const junta = (s: string) => s.replace(/(.{4})(?=.)/g, "$1-");
export const limpaCodigo = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
export const novoConvite = () => junta(sorteia(8)), novoResgate = () => junta(sorteia(16)); // 39 bits com freio; 78 bits
const SO_DO_JOGO = "No mundo de teste entra quem já tem conta no jogo: use o mesmo login e senha.";
type Entrou = { conta: string; login: string; chave: string; resgate?: string };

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
  private convitesErrados = new Freio(10, 10 * 60e3);
  constructor(private b: Banco, readonly porConvite = false, private jogo: Portaria | null = null) {}
  // conta do jogo de verdade entrando no mundo de teste
  private recebe(c: DoJogo): Entrou { this.b.espelha(c.id, c.login, c.dono === "1"); return { conta: c.id, login: c.login, chave: this.novaChave(c.id) }; }
  private novaChave(conta: string) { const chave = randomBytes(32).toString("base64url"); this.b.poeChave(resumo(chave), conta, Date.now() + VALE_MS); return chave; }
  private async pesada<T>(f: () => Promise<T>): Promise<T | null> { if (this.fazendo >= 8) return null; this.fazendo++; try { return await f(); } finally { this.fazendo--; } }
  // a senha serve? devolve o que há de errado com ela
  private senhaRuim(login: string, senha: string) {
    if (senha.length < SENHA_MIN || senha.length > SENHA_MAX) return `A senha precisa de pelo menos ${SENHA_MIN} letras ou números.`;
    return senha.toLowerCase().includes(login) ? "A senha não pode ter o login dentro." : null;
  }
  async cria(login: string, senha: string, lugar: string, convite?: string): Promise<{ erro: string } | Entrou> {
    if (this.jogo) return { erro: SO_DO_JOGO };
    login = login.trim().toLowerCase();
    if (!LOGIN.test(login)) return { erro: "O login tem de 3 a 24 letras sem acento, números, ponto ou traço." };
    const ruim = this.senhaRuim(login, senha), cod = this.porConvite ? junta(limpaCodigo(convite ?? "")) : null;
    if (ruim) return { erro: ruim };
    if (this.convitesErrados.preso(lugar)) return { erro: "Muitos convites errados. Espere dez minutos." };
    if (cod === "") return { erro: "Pra criar conta é preciso um convite de quem cuida do servidor." };
    if (this.novas.preso(lugar)) return { erro: "Muitas contas novas daqui. Tente mais tarde." };
    const sal = randomBytes(16).toString("hex"), k = await this.pesada(() => mistura(senha, sal));
    if (!k) return { erro: "O servidor está cheio de pedidos. Tente de novo em instantes." };
    const id = randomUUID(), resgate = novoResgate(), r = this.b.criaConta({ id, login, senha: k.toString("hex"), sal, resgate: resumo(limpaCodigo(resgate)) }, cod);
    if (r === "login") return { erro: "Esse login já existe." };
    if (r === "convite") return this.convitesErrados.conta(lugar), { erro: "Esse convite não existe, venceu ou já foi usado." };
    this.novas.conta(lugar);
    return { conta: id, login, chave: this.novaChave(id), resgate };
  }
  async entra(login: string, senha: string, lugar: string): Promise<{ erro: string } | Entrou> {
    login = login.trim().toLowerCase();
    if (this.porLugar.preso(lugar) || this.porLogin.preso(login)) return { erro: "Muitas tentativas. Espere dez minutos." };
    // login que não existe demora o mesmo tanto: não dá pra descobrir quem tem conta pelo tempo da resposta
    const c = senha.length <= SENHA_MAX ? (this.jogo ? this.jogo.porLogin(login) : this.b.conta(login)) : undefined, k = await this.pesada(() => mistura(senha.slice(0, SENHA_MAX), c?.sal ?? FALSA.sal));
    if (!k) return { erro: "O servidor está cheio de pedidos. Tente de novo em instantes." };
    if (!timingSafeEqual(k, Buffer.from(c?.senha ?? FALSA.senha, "hex")) || !c) return this.porLugar.conta(lugar), this.porLogin.conta(login), { erro: "Login ou senha errados." };
    this.porLogin.solta(login);
    if (c.bloqueada !== null) return { erro: this.fechada(c.bloqueada) }; // só diz pra quem acertou a senha
    if (this.jogo) return this.recebe(c as DoJogo);
    return { conta: c.id, login: c.login, chave: this.novaChave(c.id) };
  }
  volta(chave: string): { conta: string; login: string; chave?: string } | null {
    const id = this.b.chave(resumo(chave));
    // no teste, a chave guardada pelo jogo também serve, e vira uma chave daqui. Bloqueado lá, bloqueado aqui
    if (this.jogo) { const q = id ? this.jogo.porId(id) : this.jogo.porChave(resumo(chave)); return !q || q.bloqueada !== null ? null : id ? { conta: q.id, login: q.login } : this.recebe(q); }
    const c = id ? this.b.contaPorId(id) : undefined; return c && c.bloqueada === null ? { conta: c.id, login: c.login } : null;
  }
  fechada(porque: string) { return `Esta conta está bloqueada.${porque ? ` Motivo: ${porque}` : ""}`; }
  // esqueceu a senha. O código vale uma vez: sai um novo junto. Login que não existe e código errado dão a mesma resposta
  async resgata(login: string, codigo: string, senha: string, lugar: string): Promise<{ erro: string } | Entrou> {
    if (this.jogo) return { erro: "A senha se troca no jogo, não aqui." };
    login = login.trim().toLowerCase();
    if (this.porLugar.preso(lugar) || this.porLogin.preso(login)) return { erro: "Muitas tentativas. Espere dez minutos." };
    const ruim = this.senhaRuim(login, senha);
    if (ruim) return { erro: ruim };
    const c = this.b.conta(login), certo = Buffer.from(c?.resgate ?? resumo(""), "hex");
    if (!timingSafeEqual(Buffer.from(resumo(limpaCodigo(codigo)), "hex"), certo) || !c?.resgate) return this.porLugar.conta(lugar), this.porLogin.conta(login), { erro: "Login ou código errados." };
    if (c.bloqueada !== null) return { erro: this.fechada(c.bloqueada) };
    return this.trocaSenha(c.id, c.login, senha, true);
  }
  // já dentro da conta: pede a senha de agora, pra quem achou o jogo aberto não levar a conta
  async muda(conta: string, atual: string, senha: string | null, lugar: string): Promise<{ erro: string } | Entrou | { resgate: string }> {
    if (this.jogo) return { erro: "A senha se troca no jogo, não aqui." };
    const c = this.b.contaPorId(conta);
    if (!c || this.porLogin.preso(c.login) || this.porLugar.preso(lugar)) return { erro: "Muitas tentativas. Espere dez minutos." };
    const ruim = senha === null ? null : this.senhaRuim(c.login, senha);
    if (ruim) return { erro: ruim };
    const k = await this.pesada(() => mistura(atual.slice(0, SENHA_MAX), c.sal));
    if (!k) return { erro: "O servidor está cheio de pedidos. Tente de novo em instantes." };
    if (!timingSafeEqual(k, Buffer.from(c.senha, "hex"))) return this.porLugar.conta(lugar), this.porLogin.conta(c.login), { erro: "A senha de agora está errada." };
    if (senha !== null) return this.trocaSenha(c.id, c.login, senha, false);
    const resgate = novoResgate();
    this.b.poeResgate(c.id, resumo(limpaCodigo(resgate)));
    return { resgate };
  }
  private async trocaSenha(id: string, login: string, senha: string, novo: boolean): Promise<{ erro: string } | Entrou> {
    const sal = randomBytes(16).toString("hex"), k = await this.pesada(() => mistura(senha, sal)), resgate = novo ? novoResgate() : undefined;
    if (!k) return { erro: "O servidor está cheio de pedidos. Tente de novo em instantes." };
    this.b.poeSenha(id, k.toString("hex"), sal, resgate && resumo(limpaCodigo(resgate)));
    this.porLogin.solta(login);
    return { conta: id, login, chave: this.novaChave(id), resgate };
  }
  // quem perdeu a senha e o código: o dono do servidor gera outro código e entrega em mãos
  libera(login: string) { const c = this.b.conta(login.trim().toLowerCase()); if (!c) return null; const r = novoResgate(); this.b.poeResgate(c.id, resumo(limpaCodigo(r))); return r; }
  sai(chave: string) { this.b.tiraChave(resumo(chave)); }
}

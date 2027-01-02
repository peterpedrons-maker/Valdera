import { ajustaTudo } from "@/sim/ajustes";
import { trocaVeste } from "@/sim/troca-armas";
import { VERSAO, type Boneco, type DoJogo, type DoServidor } from "@/sim/rede/protocolo";
import type { CharacterData } from "@/sim/character";

// A LINHA COM O SERVIDOR (ONLINE.md). Abre, fala, mede o ping e, quando a internet cai, volta sozinha pro mesmo lugar com o mesmo personagem.
// Não sabe nada de jogo: quem ouve decide o que fazer com cada mensagem.
export type Estado = "fora" | "ligando" | "ligada" | "caiu";
// a página do mundo de teste (…/teste/) tem servidor e contas próprios: nada do que ela guarda se mistura com o jogo de verdade
export const PAGINA_TESTE = /\/teste\//.test(location.pathname);
const T = PAGINA_TESTE ? "-teste" : "", CHAVE = "valdera-conta" + T, ONDE = "valdera-servidor" + T, CONVITE = "valdera-convite" + T, ESPERAS = [1, 2, 3, 5, 8, 12, 15], DESISTE = 40; // segundos entre as tentativas de voltar
const guarda = (k: string, v: string | null) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* navegador sem armazenamento: entra com a senha toda vez */ } };
const le = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };

// o endereço do servidor: o que vem no convite (#servidor=wss://…&convite=…) fica guardado; na própria máquina, o servidor de ensaio
// o servidor da casa: quem abre o site direto, sem o link de um convite, já cai na tela de entrar. O convite continua sendo o que cria conta
const CASA = "wss://desktop-pj3ki59.tail0ef9d8.ts.net/", SITES = ["jogaraurem.github.io", "peterpedrons-maker.github.io"];
export function endereco(): string | null {
  const m = /[#&]servidor=([^&]+)/.exec(location.hash), c = /[#&]convite=([\w-]{4,20})/.exec(location.hash);
  if (c) guarda(CONVITE, c[1]);
  if (m) try { const u = new URL(decodeURIComponent(m[1])), casa = ["localhost", "127.0.0.1"].includes(u.hostname); if (u.protocol === "wss:" || (u.protocol === "ws:" && casa)) guarda(ONDE, u.href), history.replaceState(null, "", location.pathname + location.search); } catch { /* convite estragado: fica como estava */ }
  return le(ONDE) ?? (SITES.includes(location.hostname) ? (PAGINA_TESTE ? CASA.replace(/\/$/, ":8443/") : CASA) : ["localhost", "127.0.0.1"].includes(location.hostname) && import.meta.env.DEV ? "ws://127.0.0.1:8787" : null);
}

export const conviteGuardado = () => le(CONVITE) ?? "";

// O site já tem versão nova? Então a página se recarrega sozinha: ninguém precisa saber que existe F5. No máximo uma vez por minuto, pra nunca ficar girando
async function renova(): Promise<boolean> {
  if (!import.meta.env.PROD) return false;
  try {
    const nome = (s?: string | null) => /index-[^/"]+\.js/.exec(s ?? "")?.[0], meu = nome([...document.scripts].map((s) => s.src).find((s) => /index-/.test(s)));
    const novo = nome(await (await fetch("./?v=" + Date.now(), { cache: "no-store", signal: AbortSignal.timeout(6000) })).text());
    if (!meu || !novo || meu === novo || Date.now() - Number(sessionStorage.getItem("valdera-renovou") ?? 0) < 60e3) return false;
    sessionStorage.setItem("valdera-renovou", String(Date.now())), location.reload();
    return true;
  } catch { return false; }
}

export class Linha {
  estado: Estado = "fora";
  bonecos: Boneco[] = [];
  login = "";
  ensaio = false;
  dono = false; // a conta que cuida do servidor: abre o modo admin
  teste = false; // mundo de teste: nível à escolha e inimigos pra invocar
  faccoes = false; // este servidor já tem a guerra das facções: o site novo pode chegar antes dele
  tranco = false; // este servidor entende o aviso de tela engasgada
  convite = false; // o servidor só deixa criar conta com convite
  resgate: string | null = null; // o código de recuperação que acabou de sair: a tela mostra uma vez e esquece
  ping = 0; // milissegundos de ida e volta, média das últimas medidas
  eu: string | null = null; // o personagem que está no mundo
  erro = ""; // por que caiu de vez
  atualizando = false; // caiu porque o servidor está trocando de versão
  reinicia = 0; // quando ele fecha pra atualizar (performance.now), ou 0
  private s: WebSocket | null = null;
  private ouvintes = new Set<(m: DoServidor) => void>();
  private olheiros = new Set<() => void>();
  private tenta = 0;
  private volta = 0;
  private relogio = 0;
  private quer = false; // a pessoa quer estar ligada: se cair, volta
  constructor(readonly url: string) {}
  get chave() { return le(CHAVE); }
  ouve(f: (m: DoServidor) => void) { this.ouvintes.add(f); return () => void this.ouvintes.delete(f); }
  olha(f: () => void) { this.olheiros.add(f); return () => void this.olheiros.delete(f); }
  private muda(e: Estado = this.estado) { this.estado = e; for (const f of [...this.olheiros]) f(); }
  manda(m: DoJogo) { if (this.s?.readyState === WebSocket.OPEN) this.s.send(JSON.stringify(m)); }

  liga() {
    if (this.s) return;
    (this.quer = true), (this.erro = "");
    this.muda(this.eu ? "caiu" : "ligando");
    let s: WebSocket;
    try { s = this.s = new WebSocket(this.url); } catch { return this.caiu(null); }
    s.onopen = () => this.s === s && this.manda({ t: "oi", versao: VERSAO });
    s.onmessage = (e) => { if (this.s !== s) return; let m: DoServidor; try { m = JSON.parse(String(e.data)) as DoServidor; } catch { return; } this.chegou(m); };
    s.onclose = (e) => this.s === s && this.caiu(e);
  }
  private chegou(m: DoServidor) {
    if (m.t === "oi") {
      (this.ensaio = m.ensaio), (this.tranco = !!m.tranco), (this.faccoes = !!m.faccoes), (this.teste = !!m.teste), (this.convite = m.convite);
      if (this.chave) this.manda({ t: "conta.volta", chave: this.chave });
      else if (this.teste && le("valdera-conta")) this.manda({ t: "conta.volta", chave: le("valdera-conta")! }); // quem já entrou no jogo por este navegador não digita nada
      else this.muda("ligada");
      clearInterval(this.relogio), (this.relogio = window.setInterval(() => this.manda({ t: "ping", n: Math.round(performance.now()) }), 4000));
    } else if (m.t === "conta") {
      guarda(CHAVE, m.chave), (this.login = m.login), (this.bonecos = m.bonecos.map((q) => ({ ...q, equip: trocaVeste(q.equip) }))), (this.tenta = 0);
      if (m.resgate) (this.resgate = m.resgate), guarda(CONVITE, null);
      // caiu com alguém no mundo: entra de novo com ele, sem perguntar
      if (this.eu) { const eu = this.eu; return void renova().then((r) => r || this.manda({ t: "boneco.entra", id: eu })); }
      this.muda("ligada");
    } else if (m.t === "erro" && m.de === "conta.volta") {
      const velha = this.chave, doJogo = this.teste ? le("valdera-conta") : null; guarda(CHAVE, null), (this.login = "");
      if (velha && doJogo && !this.eu) return this.manda({ t: "conta.volta", chave: doJogo });
      this.muda("ligada");
      if (this.eu) return this.larga("Sua entrada venceu. Entre de novo com a senha.");
    } else if (m.t === "erro" && m.de === "oi") {
      // o jogo e o servidor são de versões diferentes. Se não há página nova pra buscar, é o servidor que ainda está trocando
      const s = this.s; (this.s = null), s?.close();
      return void renova().then((r) => r || this.larga("O servidor está se atualizando. Tente de novo em um minuto."));
    } else if (m.t === "reinicio") (this.reinicia = performance.now() + m.em * 1000), this.muda(this.estado);
    else if (m.t === "fora") return this.larga(m.texto);
    else if (m.t === "ajustes") (this.dono = m.dono), ajustaTudo(m.a);
    else if (m.t === "dentro") (this.eu = m.eu), this.muda("ligada");
    else if (m.t === "pong") { const p = performance.now() - m.n; this.ping = this.ping ? this.ping * 0.7 + p * 0.3 : p; }
    for (const f of [...this.ouvintes]) f(m);
  }
  private caiu(e: CloseEvent | null) {
    (this.s = null), clearInterval(this.relogio), (this.ping = 0);
    this.atualizando = e?.code === 1012 || (this.atualizando && this.tenta > 0), (this.reinicia = 0);
    if (!this.quer) return this.muda("fora");
    if (e?.code === 4002) return this.larga("O jogo foi atualizado. Recarregue a página.");
    if (!this.eu && !this.tenta) return this.larga("O servidor não respondeu. Ele pode estar desligado.");
    if (this.tenta >= DESISTE) return this.larga("O servidor não voltou.");
    const t = ESPERAS[Math.min(this.tenta++, ESPERAS.length - 1)] * (0.8 + Math.random() * 0.4); // cada um volta num instante diferente: o servidor não leva todo mundo de uma vez
    this.muda("caiu"), clearTimeout(this.volta), (this.volta = window.setTimeout(() => this.liga(), t * 1000));
  }
  // acabou: não tenta voltar
  private larga(texto: string) {
    (this.erro = texto), (this.quer = false), (this.eu = null), (this.tenta = 0), clearTimeout(this.volta), clearInterval(this.relogio);
    const s = this.s; (this.s = null), s?.close();
    this.muda("fora");
  }
  desliga() { this.larga(""); }
  viuResgate() { (this.resgate = null), this.muda(); }
  saiDaConta() { (this.resgate = null), this.manda({ t: "conta.sai" }), guarda(CHAVE, null), (this.login = ""), (this.bonecos = []), this.larga(""); }
  saiDoMundo() { this.eu = null; this.manda({ t: "boneco.sai" }); }
  // um pedido que responde uma vez só: ou a lista de personagens, ou o erro dele
  pede(m: Extract<DoJogo, { t: "conta.cria" | "conta.entra" | "conta.resgata" | "conta.senha" | "conta.codigo" | "boneco.cria" | "boneco.apaga" }>): Promise<string | null> {
    return new Promise((ok) => {
      const fim = (r: string | null) => (clearTimeout(t), tira(), larga(), ok(r)), t = setTimeout(() => fim("O servidor demorou pra responder."), 12e3);
      const tira = this.ouve((x) => (x.t === "conta" ? fim(null) : x.t === "erro" && x.de === m.t && fim(x.texto))), larga = this.olha(() => this.estado === "fora" && fim(this.erro || "A ligação caiu."));
      this.manda(m);
    });
  }
  entra(id: string): Promise<{ d: CharacterData; rev: number } | string> {
    return new Promise((ok) => {
      const fim = (r: { d: CharacterData; rev: number } | string) => (clearTimeout(t), tira(), ok(r)), t = setTimeout(() => fim("O servidor demorou pra responder."), 12e3);
      const tira = this.ouve((x) => (x.t === "dentro" ? fim({ d: x.d, rev: x.rev }) : x.t === "erro" && x.de === "boneco.entra" && fim(x.texto)));
      this.manda({ t: "boneco.entra", id });
    });
  }
}

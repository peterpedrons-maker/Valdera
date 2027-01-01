import { createServer, type IncomingMessage, type Server } from "node:http";
import { WebSocketServer, type WebSocket } from "ws";
import { MSG_MAX, PASSO_MS, VERSAO, leDoJogo, type DoJogo, type DoServidor } from "../src/sim/rede/protocolo";
import { Banco } from "./banco";
import { Contas } from "./contas";
import { Portaria } from "./portaria";
import { Chao } from "./chao";
import { PASSO_LUTA } from "./luta";
import { Mundo, type Linha } from "./mundo";
import { TESTE } from "../src/sim/teste";

// A PORTA. Recebe quem chega, confere cada mensagem, põe freio em quem manda demais e passa adiante. Uma ligação com defeito nunca derruba as outras.
export interface Opcoes { banco: string; porta: number; host: string; ensaio: boolean; origens: string[]; atrasDeProxy?: boolean; dado?: () => number; convite?: boolean; chao?: Chao; jogo?: string /* mundo de teste: o banco do jogo de verdade, só pra conferir quem tem conta */ }
const LIGACOES_MAX = 600, POR_LUGAR = 12, SEM_ENTRAR_MS = 60e3, VIVO_MS = 30e3, FILA_MAX = 1024 * 1024;
// quantas mensagens por segundo, e quantas de uma vez: andar sai dez vezes por segundo, o resto é clique de gente
const RITMO: Record<"ando" | "conta" | "outra", [number, number]> = { ando: [15, 30], conta: [0.5, 5], outra: [14, 50] };
const local = (h: string) => ["127.0.0.1", "::1", "localhost"].includes(h);

export async function abre(o: Opcoes) {
  // com o mundo rodando no jogo de cada um, dá pra mandar um personagem inventado. Assim só abre na própria máquina
  if (o.ensaio && !local(o.host)) throw new Error("Servidor de ensaio só abre em 127.0.0.1: nele o jogo manda o personagem, e qualquer um poderia inventar o seu.");
  const b = new Banco(o.banco), contas = new Contas(b, o.convite ?? false, o.jogo ? new Portaria(o.jogo) : null), m = new Mundo(b, o.ensaio, o.dado, o.ensaio ? undefined : o.chao ?? new Chao()), porLugar = new Map<string, number>(), todos = new Set<WebSocket & { vivo?: boolean }>(), quem = new Map<WebSocket, () => string | null>();
  // senha trocada, ou conta bloqueada: as outras ligações dela caem
  const soltaOutros = (conta: string, menos: WebSocket | null, texto = "A senha desta conta foi trocada.") => { for (const [w, c] of quem) if (w !== menos && c() === conta) { if (w.readyState === w.OPEN) w.send(JSON.stringify({ t: "fora", texto } satisfies DoServidor)); w.close(4005, "conta"); } };
  const lugarDe = (r: IncomingMessage) => (o.atrasDeProxy ? String(r.headers["x-forwarded-for"] ?? "").split(",").pop()!.trim() : "") || r.socket.remoteAddress || "?";
  const http: Server = createServer((r, s) => { const ok = r.url === "/vivo"; s.writeHead(ok ? 200 : 404, { "content-type": "application/json" }).end(ok ? JSON.stringify({ ok, dentro: m.dentro.size }) : "{}"); });
  const ws = new WebSocketServer({ noServer: true, maxPayload: MSG_MAX, perMessageDeflate: { threshold: 1024, zlibDeflateOptions: { level: 3 }, concurrencyLimit: 4 } });
  http.on("upgrade", (r, soquete, cabeca) => {
    const lugar = lugarDe(r), origem = r.headers.origin;
    // só o site do jogo pode ligar: outra página aberta no navegador não usa a conta de quem está logado
    if ((origem !== undefined && !o.origens.includes(origem)) || todos.size >= LIGACOES_MAX || (porLugar.get(lugar) ?? 0) >= POR_LUGAR) return void (soquete.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n"), soquete.destroy());
    ws.handleUpgrade(r, soquete, cabeca, (s) => liga(s, lugar));
  });
  function liga(s: WebSocket & { vivo?: boolean }, lugar: string) {
    if (m.fechando) return s.close(1012, "atualizando");
    todos.add(s), (s.vivo = true), porLugar.set(lugar, (porLugar.get(lugar) ?? 0) + 1);
    let conta: string | null = null, login = ""; quem.set(s, () => conta);
    let chave: string | null = null, boneco: string | null = null, ola = false, ocupado = false, erros = 0;
    const balde: Record<string, { n: number; t: number }> = {}, manda = (x: DoServidor) => { if (s.readyState !== s.OPEN) return; if (s.bufferedAmount > FILA_MAX) return s.terminate(); s.send(JSON.stringify(x)); };
    const linha: Linha = { manda, derruba: (texto) => ((boneco = null), manda({ t: "fora", texto })) }, erro = (de: string, texto: string) => manda({ t: "erro", de, texto });
    const espera = setTimeout(() => conta || s.close(4001, "sem entrar"), SEM_ENTRAR_MS), bonecos = (resgate?: string) => manda({ t: "conta", chave: chave!, login, bonecos: m.lista(conta!), resgate });
    const eu = () => ({ conta, login: login || "", boneco: (boneco && m.dentro.get(boneco)?.f.nome) || "" });
    const deixa = (k: keyof typeof RITMO) => { const [r, max] = RITMO[k], a = Date.now(), q = (balde[k] ??= { n: max, t: a }); q.n = Math.min(max, q.n + ((a - q.t) / 1000) * r), (q.t = a); if (q.n < 1) return false; q.n--; return true; };
    async function trata(x: DoJogo) {
      if (x.t === "oi") return x.versao === VERSAO ? ((ola = true), manda({ t: "oi", versao: VERSAO, ensaio: o.ensaio, convite: contas.porConvite, tranco: true, faccoes: true, teste: TESTE.ligado || undefined })) : (erro("oi", "O jogo foi atualizado. Recarregue a página."), s.close(4002, "versao"));
      if (!ola) return s.close(4003, "sem oi");
      if (x.t === "ping") return manda({ t: "pong", n: x.n });
      if (x.t === "conta.cria" || x.t === "conta.entra" || x.t === "conta.volta" || x.t === "conta.resgata") {
        if (conta || ocupado) return;
        if (x.t === "conta.volta") { const r = contas.volta(x.chave); if (!r) return erro(x.t, "Entre de novo com a sua senha."); (conta = r.conta), (chave = r.chave ?? x.chave), (login = r.login); return bonecos(); }
        ocupado = true;
        try { const r = await (x.t === "conta.cria" ? contas.cria(x.login, x.senha, lugar, x.convite) : x.t === "conta.resgata" ? contas.resgata(x.login, x.codigo, x.senha, lugar) : contas.entra(x.login, x.senha, lugar)); if ("erro" in r) { if (r.erro.startsWith("Muitas tentativas")) m.cerca.nota("senha", { conta: null, login: x.login.trim().toLowerCase().slice(0, 24), boneco: "" }); else if (r.erro.startsWith("Muitos convites")) m.cerca.nota("convite", { conta: null, login: "", boneco: "" }); return erro(x.t, r.erro); } (conta = r.conta), (chave = r.chave), (login = r.login); if (x.t === "conta.resgata") soltaOutros(conta, s); bonecos(r.resgate); } finally { ocupado = false; }
        return;
      }
      if (!conta) return erro(x.t, "Entre na sua conta primeiro.");
      switch (x.t) {
        case "conta.senha": case "conta.codigo": {
          if (ocupado) return;
          ocupado = true;
          try { const r = await contas.muda(conta, x.t === "conta.senha" ? x.atual : x.senha, x.t === "conta.senha" ? x.senha : null, lugar); if ("erro" in r) return erro(x.t, r.erro); if ("chave" in r) (chave = r.chave), soltaOutros(conta, s); return bonecos(r.resgate); } finally { ocupado = false; }
        }
        case "conta.sai": if (boneco) m.sai(boneco); if (chave) contas.sai(chave); return s.close(1000);
        case "boneco.cria": { const e = m.cria(conta, x.nome, x.cls, x.ap); return e ? erro(x.t, e) : bonecos(); }
        case "boneco.apaga": { const e = m.apaga(conta, x.id, x.nome); return e ? erro(x.t, e) : bonecos(); }
        case "boneco.entra": { if (boneco) return; const e = m.entra(conta, x.id, linha); if (e) return erro(x.t, e); return void (boneco = x.id); }
        case "boneco.sai": if (boneco) m.sai(boneco), (boneco = null); return bonecos();
      }
      if (!boneco) return;
      if (x.t === "pisa") m.pisa(boneco, x.e, x.l); else if (x.t === "quer") m.quer(boneco, x.q); else if (x.t === "faz") manda({ t: "feito", n: x.n, r: m.faz(boneco, x.a, x.args) });
      else if (x.t === "ando") m.ando(boneco, x); else if (x.t === "social") m.social(boneco, x.p); else if (x.t === "barraca.ve") m.balcao(boneco, x.id); else if (x.t === "ranking") m.ranking(boneco); else if (x.t === "tranco") m.tranco(boneco, x); else if (x.t === "guarda") { const e = m.guarda(boneco, x.rev, x.d); if (e) erro(x.t, e); }
    }
    s.on("pong", () => (s.vivo = true));
    s.on("message", (cru, binario) => {
      const x = binario ? null : leDoJogo(cru.toString());
      if (!x) { if (conta) m.cerca.nota("torta", eu(), ola ? cru.toString().replace(/[^\x20-\x7eÀ-ÿ]/g, "").slice(0, 80) : ""); return void (++erros > 5 && s.close(4004, "mensagem errada")); }
      if (!deixa(x.t === "ando" || x.t === "pisa" ? "ando" : x.t.startsWith("conta.") ? "conta" : "outra")) return conta && m.cerca.nota("pressa", eu()), void (x.t === "faz" && boneco ? (m.L?.refaz(boneco), manda({ t: "feito", n: x.n, r: { ok: false, reason: "Devagar: muitos pedidos de uma vez." } })) : x.t !== "ando" && x.t !== "pisa" && erro(x.t, "Devagar: muitos pedidos de uma vez."));
      trata(x).catch((e) => { console.error("mensagem", x.t, e instanceof Error ? e.stack : e); erro(x.t, "Algo deu errado no servidor."); });
    });
    s.on("error", () => s.terminate());
    s.on("close", () => { clearTimeout(espera), todos.delete(s), quem.delete(s); const n = (porLugar.get(lugar) ?? 1) - 1; n > 0 ? porLugar.set(lugar, n) : porLugar.delete(lugar); if (boneco) try { m.sai(boneco); } catch (e) { console.error("saida", e); } });
  }
  const seguro = (nome: string, f: () => void) => () => { try { f(); } catch (e) { console.error(nome, e instanceof Error ? e.stack : e); } };
  // o mundo anda pelo relógio de verdade: se a máquina engasgar, recupera em passos curtos, até meio segundo
  let ult = performance.now(), sobra = 0;
  const mundo = () => { const a = performance.now(); sobra = Math.min(0.5, sobra + (a - ult) / 1000); ult = a; while (sobra >= PASSO_LUTA) (sobra -= PASSO_LUTA), m.luta(PASSO_LUTA); };
  const relogios = [...(m.L ? [setInterval(seguro("luta", mundo), 25)] : []), setInterval(seguro("passo", () => m.passo()), PASSO_MS), setInterval(seguro("salva", () => m.salva()), 10e3), setInterval(seguro("ouro", () => m.confereOuro()), 60e3), setInterval(seguro("bloqueio", () => { for (const [id, porque] of b.bloqueadas()) soltaOutros(id, null, contas.fechada(porque)); }), 5e3), setInterval(() => { for (const s of todos) { if (!s.vivo) { s.terminate(); continue; } (s.vivo = false), s.ping(); } }, VIVO_MS)];
  await new Promise<void>((ok, no) => (http.once("error", no), http.listen(o.porta, o.host, ok)));
  const a = http.address(), porta = typeof a === "object" && a ? a.port : o.porta;
  let fechado = false;
  // 1012 é "o serviço vai reiniciar": o jogo sabe que é atualização e fica tentando voltar
  return { porta, m, b, recolhe() { m.recolhe(); for (const s of todos) s.close(1012, "atualizando"); }, async fecha() { if (fechado) return; fechado = true; relogios.forEach(clearInterval), m.fecha(); for (const s of todos) s.terminate(); ws.close(); await new Promise<void>((ok) => http.close(() => ok())); b.fecha(); } };
}

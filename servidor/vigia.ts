import { fork, execFile, spawn, type ChildProcess } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Banco } from "./banco";
import { REGRAS, frase } from "./cerca";
import { Contas, limpaCodigo, novoConvite } from "./contas";
import { PAINEL } from "./painel";

// O VIGIA. É o que roda no PC do dono: abre o servidor, reabre se cair, guarda cópia todo dia, troca de versão sozinho e mostra um painel no navegador.
// O servidor só escuta nesta máquina; quem leva pra fora, com cadeado, é o túnel do Tailscale, e só a porta do jogo. O painel nunca sai daqui.
interface Nota { versao: string; protocolo: number; site?: string; origens: string[]; arquivos: Record<string, { sha256: string; bytes: number }> }
interface Ajuste { site: string; origens: string[]; versao: string; protocolo: number; sozinho: boolean; porta: number; painel: number; endereco: string; copiaDia: string; copiaHora?: number; velhas?: { versao: string; protocolo: number; ate: number }[] } // velhas: as versões que já rodaram aqui, da mais nova pra mais antiga
const RAIZ = resolve(process.env.AUREM_RAIZ ?? process.cwd()), DADOS = join(RAIZ, "dados"), COPIAS = join(DADOS, "copias"), VERSOES = join(RAIZ, "versoes"), PROG = join(RAIZ, "programa"), BANCO = join(DADOS, "aurem.db"), AJUSTE = join(DADOS, "ajustes.json"), DIARIO = join(DADOS, "diario.txt");
const E = process.env, WIN = process.platform === "win32", REABRE = 42, MIN = Number(E.AUREM_MINUTO ?? 60e3); // AUREM_MINUTO: nas provas o tempo corre mais depressa
const TEXTO = (c: unknown) => (c instanceof Error ? c.message : String(c)), espera = (ms: number) => new Promise<void>((r) => setTimeout(r, ms)), DIAS = 14;
if (process.argv.includes("--confere")) { new DatabaseSync(":memory:").close(); console.log("ok"); process.exit(0); }
for (const p of [DADOS, COPIAS, VERSOES]) mkdirSync(p, { recursive: true });
const grava = (p: string, t: string | Uint8Array) => { writeFileSync(p + ".novo", t), renameSync(p + ".novo", p); }; // inteiro ou nada: luz que cai no meio não estraga o arquivo
const de = JSON.parse(readFileSync(join(PROG, "de-fabrica.json"), "utf8")) as Nota & { site: string };
const A: Ajuste = { site: de.site, origens: de.origens, versao: de.versao, protocolo: de.protocolo, sozinho: true, porta: 8787, painel: 8790, endereco: "", copiaDia: "" };
try { Object.assign(A, JSON.parse(readFileSync(AJUSTE, "utf8"))); } catch { /* primeira vez */ }
if (E.AUREM_SITE) A.site = E.AUREM_SITE; if (E.AUREM_PORTA) A.porta = Number(E.AUREM_PORTA); if (E.AUREM_PAINEL) A.painel = Number(E.AUREM_PAINEL);
const guarda = () => grava(AJUSTE, JSON.stringify(A, null, 1));
const linhas: string[] = [];
function diz(t: string) {
  const l = `${new Date().toLocaleString("pt-BR")}  ${t}`; console.log(l), linhas.push(l), linhas.length > 200 && linhas.shift();
  try { if (existsSync(DIARIO) && statSync(DIARIO).size > 2e6) renameSync(DIARIO, DIARIO.replace(".txt", "-velho.txt")); appendFileSync(DIARIO, l + "\n"); } catch { /* disco cheio não derruba o servidor */ }
}

// ------------------------------------------------------------------ servidor: abre, confere se responde, reabre se cair
type Quem = { nome: string; nv: number; cls: string; lugar: string };
let filho: ChildProcess | null = null, quer = true, desde = 0, quedas: number[] = [], jogando: Quem[] = [], ocupado = "", avisado = 0, mudos = 0;
const vivo = async () => { try { const r = await fetch(`http://127.0.0.1:${A.porta}/vivo`, { signal: AbortSignal.timeout(4000) }); return r.ok; } catch { return false; } };
function abre(versao = A.versao): Promise<boolean> {
  return new Promise((ok) => {
    const pasta = join(VERSOES, versao), f = fork(join(pasta, "servidor.mjs"), [], { cwd: RAIZ, silent: true, execArgv: ["--no-warnings"], env: { ...E, VALDERA_BANCO: BANCO, VALDERA_CHAO: join(pasta, "chao.gz"), VALDERA_PORTA: String(A.porta), VALDERA_HOST: "127.0.0.1", VALDERA_ORIGENS: A.origens.join(","), VALDERA_PROXY: "1", VALDERA_CONTAS: "convite", VALDERA_ENSAIO: "0" } });
    let pronto = false; const fim = (b: boolean) => { if (!pronto) (pronto = true), clearTimeout(t), ok(b); }, t = setTimeout(() => (diz("O servidor não abriu em 30 segundos."), f.kill("SIGKILL"), fim(false)), 30e3);
    filho = f;
    f.stdout!.on("data", (d) => diz(String(d).trim())), f.stderr!.on("data", (d) => diz("ERRO " + String(d).trim().slice(0, 1500)));
    f.on("message", (m: { t: string; l?: Quem[]; texto?: string }) => { if (m.t === "pronto") (desde = Date.now()), fim(true); else if (m.t === "quem") jogando = m.l ?? []; else if (m.t === "alerta" && m.texto) diz(m.texto), notifica(m.texto); });
    f.on("error", (e) => (diz("ERRO " + e.message), fim(false)));
    f.on("exit", (c) => {
      if (filho === f) (filho = null), (jogando = []), (desde = 0), (mudos = 0); // `desde` só vale com ele aberto: enquanto abre, ninguém cobra resposta
      const cedo = !pronto; fim(false);
      if (!quer || ocupado || cedo) return;
      quedas = [...quedas.filter((q) => Date.now() - q < 10 * MIN), Date.now()];
      const em = Math.min(60, 2 ** quedas.length); diz(`O servidor caiu (código ${c}). Reabrindo em ${em} s.`), setTimeout(() => void levanta(), (em * MIN) / 60);
    });
  });
}
async function levanta() { if (filho || !quer || ocupado) return; if (!(await abre()) && quer && !ocupado) (quedas = [...quedas, Date.now()]), setTimeout(() => void levanta(), Math.min(60, 2 ** quedas.length) * (MIN / 60)); }
async function fecha() { const f = filho; if (!f) return; const foi = new Promise<void>((r) => f.once("exit", () => r())); f.connected && f.send({ t: "fecha" }); await Promise.race([foi, espera(9000)]); if (filho === f) f.kill("SIGKILL"), await Promise.race([foi, espera(3000)]); }
async function olha() { const f = filho; if (!f || ocupado || !desde) return; f.connected && f.send({ t: "quem" }); const ok = await vivo(); if (filho !== f || !desde) return; mudos = ok ? 0 : mudos + 1; if (mudos >= 3) (mudos = 0), diz("O servidor parou de responder. Reiniciando."), filho?.kill("SIGKILL"); }

// aviso do Windows, no canto da tela. O texto vai por variável, nunca dentro do comando; no máximo um a cada cinco minutos, o resto fica no painel
let notificou = 0;
const TORRADA = `$ErrorActionPreference='Stop'; [void][Windows.UI.Notifications.ToastNotificationManager,Windows.UI.Notifications,ContentType=WindowsRuntime]; $x=[Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent([Windows.UI.Notifications.ToastTemplateType]::ToastText02); $t=$x.GetElementsByTagName('text'); [void]$t.Item(0).AppendChild($x.CreateTextNode('Servidor de Aurem')); [void]$t.Item(1).AppendChild($x.CreateTextNode($env:AUREM_AVISO)); [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\\WindowsPowerShell\\v1.0\\powershell.exe').Show([Windows.UI.Notifications.ToastNotification]::new($x)); 'mostrou'`;
function notifica(texto: string) {
  if (!WIN || Date.now() - notificou < 5 * MIN) return; notificou = Date.now();
  execFile("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", TORRADA], { env: { ...E, AUREM_AVISO: texto.slice(0, 200) }, timeout: 20e3, windowsHide: true }, (e, o) => { if (e || !String(o).includes("mostrou")) diz("O Windows não mostrou o aviso na tela; ele está no painel."); else if (E.AUREM_PROVA) diz("Aviso mostrado na tela."); });
}

// ------------------------------------------------------------------ cópias dos personagens
const carimbo = () => { const d = new Date(), z = (n: number) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}_${z(d.getHours())}h${z(d.getMinutes())}m${z(d.getSeconds())}`; };
function copia(porque: string): string | null {
  if (!existsSync(BANCO)) return null;
  const nome = `${carimbo()}_${porque}.db`, db = new DatabaseSync(BANCO);
  try { db.exec("PRAGMA busy_timeout = 5000"); db.prepare("VACUUM INTO ?").run(join(COPIAS, nome)); } finally { db.close(); }
  const conta = new DatabaseSync(join(COPIAS, nome), { readOnly: true }); try { const r = conta.prepare("PRAGMA integrity_check").get() as { integrity_check: string }; if (r.integrity_check !== "ok") throw new Error("a cópia saiu estragada"); } finally { conta.close(); }
  for (const [tipo, n] of [["hora", 24], ["dia", 30], ["versao", 15], ["pedida", 10], ["antes", 6]] as const) for (const q of copias().filter((k) => k.nome.endsWith(`_${tipo}.db`)).slice(n)) rmSync(join(COPIAS, q.nome));
  diz(`Cópia guardada: ${nome}`); return nome;
}
const copias = () => readdirSync(COPIAS).filter((n) => /^[\d_hm-]+_(hora|dia|versao|pedida|antes)\.db$/.test(n)).sort().reverse().map((nome) => ({ nome, bytes: statSync(join(COPIAS, nome)).size }));
async function devolve(nome: string) {
  if (!copias().some((q) => q.nome === nome)) return "Essa cópia não existe.";
  if (ocupado) return "Espere: " + ocupado; ocupado = "voltando a cópia";
  try { await fechaManso(); copia("antes"); for (const x of ["-wal", "-shm"]) rmSync(BANCO + x, { force: true }); copyFileSync(join(COPIAS, nome), BANCO); diz(`Personagens voltaram pra cópia ${nome}.`); return null; } catch (e) { return TEXTO(e); } finally { ocupado = ""; quer && void levanta(); }
}
function copiaDoDia() { const d = new Date().toDateString(); if (A.copiaDia === d || ocupado) return; try { if (copia("dia")) (A.copiaDia = d), guarda(); } catch (e) { diz("ERRO na cópia do dia: " + TEXTO(e)); } }

// de duas em duas horas, sem parar o jogo: guarda os dois últimos dias
const DE_HORA = 2 * 60 * MIN;
function copiaDeHora() { if (ocupado || !filho || Date.now() - (A.copiaHora ?? 0) < DE_HORA) return; try { if (copia("hora")) (A.copiaHora = Date.now()), guarda(); } catch (e) { diz("ERRO na cópia de hora: " + TEXTO(e)); } }

// ------------------------------------------------------------------ versão nova: confere, avisa, guarda, troca, e volta atrás se não abrir
let nova: Nota | null = null, falhou = "", procurou = 0;
const baixa = async (n: string) => { const r = await fetch(A.site + "servidor/" + n + "?" + Date.now(), { signal: AbortSignal.timeout(60e3), cache: "no-store" }); if (!r.ok) throw new Error(`${n}: resposta ${r.status}`); return Buffer.from(await r.arrayBuffer()); };
async function procura() {
  try {
    const n = JSON.parse((await baixa("versao.json")).toString()) as Nota; procurou = Date.now();
    if (!/^[a-f0-9]{12}$/.test(n.versao) || !Number.isInteger(n.protocolo) || !n.origens?.every((o) => /^https?:\/\/[\w.:-]+$/.test(o))) throw new Error("a nota de versão veio torta");
    // o jogo mudou de endereço: passa a procurar lá, e a aceitar quem vem de lá
    if (n.site && n.site !== A.site && /^https:\/\/[\w./-]+\/$/.test(n.site) && !E.AUREM_SITE) (A.site = n.site), guarda(), diz(`O jogo agora mora em ${n.site}`);
    if (n.origens.join() !== A.origens.join()) (A.origens = n.origens), guarda(), n.versao === A.versao && !ocupado && (diz("Endereços do jogo mudaram: reiniciando."), await fechaManso());
    nova = n.versao !== A.versao ? n : null; return null;
  } catch (e) { return "Não consegui ver se há versão nova: " + TEXTO(e); }
}
async function pega(n: Nota) {
  const pasta = join(VERSOES, n.versao), tmp = pasta + ".baixando"; rmSync(tmp, { recursive: true, force: true }), mkdirSync(tmp, { recursive: true });
  for (const [nome, q] of Object.entries(n.arquivos)) {
    if (!["servidor.mjs", "chao.gz", "vigia.mjs"].includes(nome)) continue;
    const b = await baixa(nome); if (b.length !== q.bytes || createHash("sha256").update(b).digest("hex") !== q.sha256) throw new Error(`${nome} chegou incompleto`);
    writeFileSync(join(tmp, nome), b);
  }
  for (const k of ["servidor.mjs", "chao.gz"]) if (!existsSync(join(tmp, k))) throw new Error("faltou " + k);
  rmSync(pasta, { recursive: true, force: true }), renameSync(tmp, pasta);
}
// Regra do dono: avisa 10 minutos antes, repete no caminho, e dez segundos antes de desligar todo mundo sai com segurança, já gravado
const AVISO = 10;
async function contagem(min: number) {
  const fim = Date.now() + min * MIN, falta = () => (fim - Date.now()) / MIN; let marcos = [min, 5, 3, 2, 1, 0.5].filter((m, i) => m > 0 && m <= min && (!i || m < min));
  while (jogando.length && falta() > 1 / 6 && filho) {
    if (marcos.length && falta() <= marcos[0] + 0.001) { const m = marcos[0]; (marcos = marcos.slice(1)), filho.connected && filho.send({ t: "avisa", em: Math.round(falta() * 60), texto: `O servidor reinicia em ${m < 1 ? "30 segundos" : m === 1 ? "1 minuto" : `${m} minutos`}, pra atualizar. ${m > 1 ? "Termine o que está fazendo e pegue o que estiver no chão." : "Pare num lugar seguro."} Você volta sozinho.` }); }
    filho.connected && filho.send({ t: "quem" }); await espera(MIN / 60);
  }
}
async function fechaManso() { if (jogando.length && filho?.connected) diz(`Saída segura de ${jogando.length} ${jogando.length === 1 ? "pessoa" : "pessoas"}.`), filho.send({ t: "recolhe" }), await espera(MIN / 6); await fecha(); }
async function atualiza(aviso: number): Promise<string | null> {
  const n = nova; if (!n) return "Já é a versão mais nova."; if (ocupado) return "Espere: " + ocupado;
  ocupado = "atualizando"; const velha = A.versao, protoVelho = A.protocolo;
  try {
    diz(`Baixando a versão ${n.versao}.`), await pega(n);
    await contagem(aviso); await fechaManso(); copia("versao");
    if (await abre(n.versao) && (await vivo())) {
      (A.versao = n.versao), (A.protocolo = n.protocolo), guarda(), (nova = null), (falhou = ""), diz(`Atualizado pra ${n.versao}.`);
      aposenta(velha, protoVelho);
      void trocaVigia(n); return null;
    }
    await fecha(); falhou = n.versao; diz(`A versão ${n.versao} não abriu. Voltando pra ${velha}.`); A.versao = velha, A.protocolo = protoVelho; return "A versão nova não abriu. Voltei pra anterior.";
  } catch (e) { falhou = n.versao; diz("ERRO ao atualizar: " + TEXTO(e)); return TEXTO(e); } finally { ocupado = ""; if (!filho && quer) void levanta(); }
}
// a versão que sai de cena fica guardada: as cinco últimas continuam no PC, prontas pra voltar
const VELHAS = 5;
function aposenta(versao: string, protocolo: number) {
  A.velhas = [{ versao, protocolo, ate: Date.now() }, ...(A.velhas ?? readdirSync(VERSOES).filter((v) => /^[a-f0-9]{12}$/.test(v)).map((v) => ({ versao: v, protocolo, ate: Date.now() })))].filter((q, i, l) => q.versao !== A.versao && l.findIndex((k) => k.versao === q.versao) === i && existsSync(join(VERSOES, q.versao))).slice(0, VELHAS); guarda();
  for (const v of readdirSync(VERSOES)) if (v !== A.versao && !A.velhas.some((q) => q.versao === v)) rmSync(join(VERSOES, v), { recursive: true, force: true });
}
// o dono achou problema na versão nova: volta pra uma guardada. Os personagens ficam como estão (e uma cópia deles é feita antes)
async function voltaVersao(v: string): Promise<string | null> {
  const q = A.velhas?.find((k) => k.versao === v); if (!q || !existsSync(join(VERSOES, v, "servidor.mjs"))) return "Essa versão não está mais guardada."; if (ocupado) return "Espere: " + ocupado;
  ocupado = "voltando a versão"; const era = A.versao, proto = A.protocolo;
  try {
    await contagem(1); await fechaManso(); copia("versao");
    if (await abre(v) && (await vivo())) return (A.versao = v), (A.protocolo = q.protocolo), aposenta(era, proto), (falhou = era), diz(`Voltou pra versão ${v}. A ${era} fica guardada.`), null;
    await fecha(); diz(`A versão ${v} não abriu. Ficando com a ${era}.`); return "Essa versão não abriu. Fiquei com a atual.";
  } catch (e) { return TEXTO(e); } finally { ocupado = ""; if (!filho && quer) void levanta(); }
}
// o vigia também se atualiza: só troca se o novo passar na conferência, e guarda o velho
async function trocaVigia(n: Nota) {
  const novo = join(VERSOES, n.versao, "vigia.mjs"), meu = join(PROG, "vigia.mjs"); if (!existsSync(novo) || readFileSync(novo).equals(readFileSync(meu))) return;
  const ok = await new Promise<boolean>((r) => execFile(process.execPath, ["--no-warnings", novo, "--confere"], { timeout: 15e3 }, (e, s) => r(!e && s.includes("ok"))));
  if (!ok) return diz("O vigia novo não passou na conferência: fico com o atual.");
  copyFileSync(meu, join(PROG, "vigia-velho.mjs")), copyFileSync(novo, meu + ".novo"), renameSync(meu + ".novo", meu), diz("Vigia atualizado. Reabrindo."); (quer = false), await fechaManso(), await sai(REABRE);
}
// a hora certa: o jogo e o servidor falam línguas diferentes, já; senão, com a casa vazia, ou às cinco da manhã
async function rotina() {
  copiaDoDia(), copiaDeHora(); await procura();
  if (!nova || !A.sozinho || ocupado || !quer || nova.versao === falhou) return;
  const urgente = nova.protocolo !== A.protocolo, cedo = new Date().getHours() === 5;
  if (urgente) await atualiza(AVISO); else if (!jogando.length) await atualiza(0); else if (cedo) await atualiza(AVISO);
  else if (Date.now() - avisado > 60 * MIN) (avisado = Date.now()), diz("Há versão nova. Troco quando não houver ninguém jogando, ou às 5 da manhã.");
}

// ------------------------------------------------------------------ túnel
type Tunel = { passo: "falta" | "entrar" | "ligar" | "liberar" | "pronto" | "fora"; link?: string; erro?: string };
let tunel: Tunel = { passo: "falta" };
const TUNEL = /^(443|8443|10000)$/.exec(E.AUREM_TUNEL ?? "")?.[0] ?? "443"; // as três portas que o túnel aceita: o mundo de teste usa a 8443, do lado do jogo de verdade
const TS = E.AUREM_TAILSCALE ?? ["C:\\Program Files\\Tailscale\\tailscale.exe", "C:\\Program Files (x86)\\Tailscale\\tailscale.exe"].find((p) => existsSync(p));
const ts = (a: string[], ms = 15e3) => new Promise<{ ok: boolean; t: string }>((r) => { const c = TS ?? "tailscale"; execFile(c, a, { timeout: ms, windowsHide: true }, (e, o, x) => r({ ok: !e, t: String(o) + "\n" + String(x) })); });
async function olhaTunel(liga = false) {
  const s = await ts(["status", "--json"]); let j: { BackendState?: string; AuthURL?: string; Self?: { DNSName?: string } } = {}; try { j = JSON.parse(s.t.slice(s.t.indexOf("{"), s.t.lastIndexOf("}") + 1)); } catch { /* não está instalado */ }
  if (!j.BackendState) return void (tunel = { passo: "falta" });
  if (j.BackendState !== "Running") return void (tunel = { passo: "entrar", link: j.AuthURL || undefined });
  const nome = (j.Self?.DNSName ?? "").replace(/\.$/, ""), aberto = async () => { const f = await ts(["funnel", "status", "--json"]); try { const q = JSON.parse(f.t.slice(f.t.indexOf("{"), f.t.lastIndexOf("}") + 1)) as { AllowFunnel?: Record<string, boolean>; Web?: Record<string, { Handlers?: Record<string, { Proxy?: string }> }> }; return !!q.AllowFunnel?.[nome + ":" + TUNEL] && Object.values(q.Web?.[nome + ":" + TUNEL]?.Handlers ?? {}).some((h) => h.Proxy?.endsWith(":" + A.porta)); } catch { return false; } };
  let foi = await aberto();
  if (!foi && (liga || A.endereco)) { const r = await ts(["funnel", "--bg", ...(TUNEL === "443" ? [] : ["--https=" + TUNEL]), String(A.porta)], 20e3), link = /https:\/\/login\.tailscale\.com\/\S+/.exec(r.t)?.[0]; foi = await aberto(); if (!foi) return void (tunel = link ? { passo: "liberar", link } : { passo: "ligar", erro: r.t.trim().slice(0, 400) }); }
  if (!foi) return void (tunel = { passo: "ligar" });
  const end = "wss://" + nome + (TUNEL === "443" ? "" : ":" + TUNEL); if (A.endereco !== end) (A.endereco = end), guarda(), diz("Endereço do servidor: " + end);
  tunel = { passo: "pronto" };
}

// ------------------------------------------------------------------ Windows: abrir junto e não dormir
const COM_WINDOWS = E.APPDATA ? join(E.APPDATA, "Microsoft", "Windows", "Start Menu", "Programs", "Startup", "Aurem Servidor.cmd") : "";
const junto = () => !!COM_WINDOWS && existsSync(COM_WINDOWS);
function poeJunto(liga: boolean) { if (!COM_WINDOWS) return; liga ? writeFileSync(COM_WINDOWS, `@echo off\r\nchcp 65001 >nul\r\ncd /d "${RAIZ.replace(/%/g, "%%")}"\r\nstart "Aurem Servidor" /min cmd /c "Aurem Servidor.cmd" --quieto\r\n`) : rmSync(COM_WINDOWS, { force: true }); }

// ------------------------------------------------------------------ painel: só nesta máquina, e só com a chave que o vigia pôs no endereço
const CHAVE = E.AUREM_CHAVE ?? randomBytes(18).toString("base64url"), link = (c: string) => (A.site === "https://jogaraurem.github.io/" ? `${A.site}convite/#${c}` : `${A.site}#servidor=${encodeURIComponent(A.endereco)}&convite=${c}`);
const comBanco = <T,>(f: (b: Banco, c: Contas) => T) => { const b = new Banco(BANCO); try { return f(b, new Contas(b)); } finally { b.fecha(); } };
const estado = () => ({ aberto: !!filho && desde > 0, quer, ocupado, desde, jogando, versao: A.versao, nova: nova?.versao ?? null, sozinho: A.sozinho, procurou, tunel, endereco: A.endereco, site: A.site, junto: junto(), windows: WIN, copias: copias().slice(0, 40), velhas: A.velhas ?? [], convites: existsSync(BANCO) ? comBanco((b) => b.convites().map((q) => ({ ...q, link: A.endereco ? link(q.codigo) : null }))) : [], contas: existsSync(BANCO) ? comBanco((b) => b.contas()) : [], alertas: existsSync(BANCO) ? comBanco((b) => b.alertas().map((q) => ({ ...q, texto: frase(q), certeza: REGRAS[q.tipo]?.certeza ?? false }))) : [], diario: linhas.slice(-60) });
type Pede = Record<string, unknown>; const T = (v: unknown, n = 80) => (typeof v === "string" ? v.slice(0, n) : "");
const FAZ: Record<string, (p: Pede) => unknown> = {
  convite: (p) => { const codigo = novoConvite(), usos = Math.max(1, Math.min(200, Math.floor(Number(p.usos)) || 1)); comBanco((b) => b.poeConvite({ codigo, usos, ate: Date.now() + DIAS * 864e5, nota: T(p.nota, 60) })); return { codigo, link: A.endereco ? link(codigo) : null }; },
  cancela: (p) => comBanco((b) => b.tiraConvite(limpaCodigo(T(p.codigo)).replace(/(.{4})(?=.)/g, "$1-"))),
  libera: (p) => ({ codigo: comBanco((_, c) => c.libera(T(p.login))) }),
  bloqueia: (p) => comBanco((b) => { const q = b.conta(T(p.login)); if (q) b.bloqueia(q.id, p.sim ? T(p.motivo, 120) : null); return !!q; }),
  dono: (p) => comBanco((b) => { const q = b.conta(T(p.login)); if (q) b.poeDono(q.id, !!p.sim); return !!q; }),
  viu: (p) => comBanco((b) => (b.viuAlertas(Number.isInteger(p.id) ? (p.id as number) : null), true)),
  copia: () => copia("pedida"), devolve: async (p) => ({ erro: await devolve(T(p.nome)) }),
  volta: (p) => Promise.race([voltaVersao(T(p.versao)).then((erro) => ({ erro })), espera(1500).then(() => ({ erro: null }))]),
  procura: async () => ({ erro: await procura() }), atualiza: async () => { if (!nova) await procura(); falhou = ""; const r = atualiza(jogando.length ? AVISO : 0); return Promise.race([r.then((erro) => ({ erro })), espera(1500).then(() => ({ erro: null }))]); },
  sozinho: (p) => ((A.sozinho = !!p.sim), guarda()), tunel: () => olhaTunel(true),
  para: async () => { quer = false; diz("Servidor parado pelo dono."); await fechaManso(); }, abre: () => { quer = true; quedas = []; return levanta(); },
  junto: (p) => poeJunto(!!p.sim), acordado: () => new Promise((r) => execFile("powercfg", ["/change", "standby-timeout-ac", "0"], (e) => r({ erro: e ? TEXTO(e) : null }))),
  avisa: (p) => { const texto = T(p.texto, 200).trim(); if (texto) filho?.connected && filho.send({ t: "avisa", texto }); },
};
const http = createServer(async (r: IncomingMessage, s: ServerResponse) => {
  const u = new URL(r.url ?? "/", "http://x"), casa = [`127.0.0.1:${A.painel}`, `localhost:${A.painel}`].includes(r.headers.host ?? "");
  const manda = (c: number, t: string, tipo = "application/json") => s.writeHead(c, { "content-type": tipo + "; charset=utf-8", "cache-control": "no-store", "x-frame-options": "DENY", "referrer-policy": "no-referrer" }).end(t);
  if (!casa) return void manda(403, "{}"); // outra página, com um nome que aponta pra cá, não passa
  if (r.method === "GET" && u.pathname === "/ola") return void manda(200, JSON.stringify({ aurem: true }));
  if (r.method === "GET" && u.pathname === "/") return void manda(200, PAINEL, "text/html");
  if (r.headers["x-chave"] !== CHAVE) return void manda(401, "{}");
  if (r.method === "GET" && u.pathname === "/estado") return void manda(200, JSON.stringify(estado()));
  const f = r.method === "POST" && Object.keys(FAZ).includes(u.pathname.slice(1)) ? FAZ[u.pathname.slice(1)] : null; if (!f) return void manda(404, "{}");
  let t = ""; for await (const c of r) if ((t += c).length > 4000) return void manda(413, "{}");
  try { manda(200, JSON.stringify((await f(t ? (JSON.parse(t) as Pede) : {})) ?? {})); } catch (e) { diz("ERRO no painel: " + TEXTO(e)), manda(200, JSON.stringify({ erro: TEXTO(e) })); }
});
const mostra = (url: string) => { if (!process.argv.includes("--quieto") && WIN) spawn("cmd", ["/c", "start", "", url.replace(/&/g, "^&")], { detached: true, stdio: "ignore", windowsHide: true }).unref(); };
async function sai(c: number) { quer = false; ocupado = ocupado || "fechando"; await fecha(); process.exit(c); }
for (const k of ["SIGINT", "SIGTERM", "SIGHUP"] as const) process.on(k, () => void sai(0));
process.on("uncaughtException", (e) => diz("ERRO " + (e.stack ?? e.message))), process.on("unhandledRejection", (e) => diz("ERRO " + TEXTO(e)));

http.once("error", async (e: NodeJS.ErrnoException) => {
  if (e.code !== "EADDRINUSE") throw e;
  try { const r = (await (await fetch(`http://127.0.0.1:${A.painel}/ola`)).json()) as { aurem?: boolean }; if (r.aurem) console.log("O servidor já está aberto em outra janela."); } catch { console.log(`A porta ${A.painel} está ocupada por outro programa.`); }
  setTimeout(() => process.exit(0), 4000);
});
http.listen(A.painel, "127.0.0.1", () => {
  const url = `http://127.0.0.1:${A.painel}/#${CHAVE}`; guarda(), diz(`Aurem ${A.versao}. Painel: ${url}`), mostra(url);
  void levanta().then(() => rotina()); void olhaTunel();
  setInterval(() => void olha(), MIN / 6), setInterval(() => void rotina(), 3 * MIN), setInterval(() => void olhaTunel(), MIN);
});

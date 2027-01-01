import { useEffect, useMemo, useState } from "react";
import { conviteGuardado, type Linha } from "@/rede/linha";
import { BONECOS_MAX, NOME, SENHA_MIN, type Boneco as Personagem } from "@/sim/rede/protocolo";
import { PADRAO, nomeClasse } from "@/sim/data/aparencia";
import { NOME_MAPA, type Mapa } from "@/sim/data/passagens";
import { Boneco } from "@/ui/Criador";
import { Backdrop, Palco, heroi } from "@/ui/Palco";

// ONLINE, antes de entrar no mundo (ONLINE.md): chamar o servidor, entrar na conta e escolher o personagem, que espera de pé no cenário da classe.
export function useLinha(l: Linha | null) {
  const [, bate] = useState(0);
  useEffect(() => l?.olha(() => bate((n) => n + 1)), [l]);
  return l;
}

type Modo = "entra" | "cria" | "esqueci";
function Conta({ l, opcoes }: { l: Linha; opcoes: () => void }) {
  const [modo, setModo] = useState<Modo>(() => (!l.teste && conviteGuardado() ? "cria" : "entra")), [login, setLogin] = useState(""), [senha, setSenha] = useState(""), [outra, setOutra] = useState(""), [cod, setCod] = useState(""), [convite, setConvite] = useState(conviteGuardado), [erro, setErro] = useState(""), [indo, setIndo] = useState(false);
  const nova = modo !== "entra", falta = login.trim().length < 3 || senha.length < (nova ? SENHA_MIN : 1) || (nova && senha !== outra) || (modo === "cria" && l.convite && convite.trim().length < 8) || (modo === "esqueci" && cod.replace(/[^\w]/g, "").length < 16);
  const troca = (m: Modo) => (setModo(m), setErro(""), setSenha(""), setOutra(""));
  const vai = async () => {
    if (falta || indo) return;
    setIndo(true), setErro("");
    const e = await l.pede(modo === "cria" ? { t: "conta.cria", login: login.trim(), senha, convite: convite.trim() || undefined } : modo === "esqueci" ? { t: "conta.resgata", login: login.trim(), codigo: cod, senha } : { t: "conta.entra", login: login.trim(), senha });
    if (e) setIndo(false), setErro(e); // deu certo: esta tela já saiu
  };
  return (
    <form className="box mpanel entrar" onSubmit={(e) => (e.preventDefault(), void vai())}>
      {l.teste ? <><h2>Mundo de teste</h2><p className="dim">Use o mesmo login e senha do jogo.</p></> : modo === "esqueci" ? <h2>Esqueci a senha</h2> : (
        <div className="abas" role="tablist">
          {([["entra", "Entrar"], ["cria", "Criar conta"]] as const).map(([k, n]) => <button key={n} type="button" role="tab" aria-selected={modo === k} className={modo === k ? "on" : ""} onClick={() => troca(k)}>{n}</button>)}
        </div>
      )}
      {modo === "cria" && l.convite && <label>Convite<input value={convite} maxLength={20} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="ABCD-2345" onChange={(e) => setConvite(e.target.value.toUpperCase())} /></label>}
      <label>Login<input value={login} maxLength={24} placeholder={modo === "cria" ? "invente um; não precisa de e-mail" : undefined} autoCapitalize="none" autoComplete="username" spellCheck={false} onChange={(e) => setLogin(e.target.value.toLowerCase())} /></label>
      {modo === "esqueci" && <label>Código de recuperação<input value={cod} maxLength={24} autoCapitalize="characters" autoComplete="off" spellCheck={false} onChange={(e) => setCod(e.target.value.toUpperCase())} /></label>}
      <label>{modo === "esqueci" ? "Senha nova" : "Senha"}<input type="password" value={senha} maxLength={128} autoComplete={nova ? "new-password" : "current-password"} onChange={(e) => setSenha(e.target.value)} /></label>
      {nova && <label>Repita a senha<input type="password" value={outra} maxLength={128} autoComplete="new-password" onChange={(e) => setOutra(e.target.value)} /></label>}
      {nova && <p className="dim">{senha && senha.length < SENHA_MIN ? `Pelo menos ${SENHA_MIN} letras ou números.` : outra && outra !== senha ? "As duas senhas estão diferentes." : modo === "cria" ? "Use uma senha só daqui. Ninguém consegue ler ela, nem quem cuida do servidor." : "É o código que apareceu quando você criou a conta. Perdeu ele também? Peça outro a quem cuida do servidor."}</p>}
      {erro && <p className="alert" role="alert">{erro}</p>}
      <div className={modo === "esqueci" ? "row" : "row so"}>{modo === "esqueci" && <button type="button" className="plate" onClick={() => troca("entra")}>Voltar</button>}<button className="plate main" disabled={falta || indo}>{indo ? "Um instante…" : modo === "cria" ? "Criar conta" : modo === "esqueci" ? "Trocar a senha" : "Entrar"}</button></div>
      {modo !== "esqueci" && <div className="row pe">{modo === "entra" && !l.teste && <button type="button" className="sorte fraco" onClick={() => troca("esqueci")}>Esqueci a senha</button>}<button type="button" className="sorte fraco" onClick={opcoes}>Opções</button></div>}
    </form>
  );
}
// aparece uma vez só: depois disso nem o servidor sabe qual é
function Resgate({ l }: { l: Linha }) {
  const [copiou, setCopiou] = useState(false);
  return (
    <section className="box mpanel entrar">
      <h2>Guarde este código</h2>
      <p>Se um dia você esquecer a senha, é com ele que você volta. Ele não aparece de novo.</p>
      <output className="codigo">{l.resgate}</output>
      <div className="row"><button type="button" className="plate" onClick={() => void navigator.clipboard?.writeText(`Aurem, login ${l.login}, código de recuperação ${l.resgate}`).then(() => setCopiou(true), () => setCopiou(false))}>{copiou ? "Copiado" : "Copiar"}</button><button type="button" className="plate main" onClick={() => l.viuResgate()}>Já guardei</button></div>
    </section>
  );
}
function MinhaConta({ l, fecha, sai }: { l: Linha; fecha: () => void; sai: () => void }) {
  const [atual, setAtual] = useState(""), [senha, setSenha] = useState(""), [outra, setOutra] = useState(""), [erro, setErro] = useState(""), [feito, setFeito] = useState("");
  const troca = async () => { setErro(""), setFeito(""); const e = await l.pede({ t: "conta.senha", atual, senha }); e ? setErro(e) : (setAtual(""), setSenha(""), setOutra(""), setFeito("Senha trocada. Quem estava com a sua conta aberta em outro lugar saiu.")); };
  const codigo = async () => { setErro(""); const e = await l.pede({ t: "conta.codigo", senha: atual }); if (e) setErro(e); };
  return (
    <section className="box mpanel entrar">
      <h2>Conta {l.login}</h2>
      <label>Senha de agora<input type="password" value={atual} maxLength={128} autoComplete="current-password" onChange={(e) => setAtual(e.target.value)} /></label>
      <label>Senha nova<input type="password" value={senha} maxLength={128} autoComplete="new-password" onChange={(e) => setSenha(e.target.value)} /></label>
      <label>Repita a senha nova<input type="password" value={outra} maxLength={128} autoComplete="new-password" onChange={(e) => setOutra(e.target.value)} /></label>
      {erro && <p className="alert" role="alert">{erro}</p>}{feito && <p className="good" role="status">{feito}</p>}
      <div className="row"><button type="button" className="plate" onClick={fecha}>Voltar</button><button type="button" className="plate main" disabled={!atual || senha.length < SENHA_MIN || senha !== outra} onClick={() => void troca()}>Trocar a senha</button></div>
      <button type="button" className="sorte fraco" disabled={!atual} onClick={() => void codigo()}>Gerar outro código de recuperação</button>
      <button type="button" className="sorte fraco" onClick={sai}>Sair da conta</button>
    </section>
  );
}

function Personagens({ l, sai, opcoes, novo, entra, conta }: { l: Linha; sai: () => void; opcoes: () => void; novo: () => void; entra: (p: Personagem) => Promise<string | null>; conta: () => void }) {
  const [id, setId] = useState<string | null>(null), [erro, setErro] = useState(""), [indo, setIndo] = useState(false), [apaga, setApaga] = useState<string | null>(null);
  const p = l.bonecos.find((q) => q.id === id) ?? l.bonecos[0];
  const d = useMemo(() => p && { cls: p.cls, equip: p.equip, fant: p.fant, ap: p.ap ?? PADRAO[p.cls][p.cls === "cacador" ? 1 : 0] }, [p]);
  useEffect(() => (setApaga(null), setErro("")), [p?.id]);
  if (!p || !d) return null;
  const vai = async () => { setIndo(true), setErro(""); const e = await entra(p); if (e) setIndo(false), setErro(e); };
  const tira = async () => { const e = await l.pede({ t: "boneco.apaga", id: p.id, nome: apaga ?? "" }); e ? setErro(e) : (setApaga(null), setId(null)); };
  return (
    <>
      <Palco cls={p.cls} perto={false}><Boneco d={d} perto={false} reserva={heroi(p.cls, d.ap.fem)} fabrica={false} /></Palco>
      <header className="titulo" key={p.id}><h1>{p.nome}</h1><p>{nomeClasse(p.cls, d.ap)} nível {p.nv}</p></header>
      <section className="box mpanel ficha lista">
        <div className="scroll">
          <ul>{l.bonecos.map((q) => <li key={q.id}><button type="button" aria-pressed={q.id === p.id} className={q.id === p.id ? "on" : ""} onClick={() => setId(q.id)} onDoubleClick={() => void vai()}><strong>{q.nome}</strong><small>{nomeClasse(q.cls, q.ap)} nível {q.nv} · {NOME_MAPA[q.mapa as Mapa] ?? ""}</small></button></li>)}</ul>
          {l.bonecos.length < BONECOS_MAX && <button type="button" className="sorte" onClick={novo}>Criar personagem</button>}
          {apaga === null ? <button type="button" className="sorte fraco" onClick={() => setApaga("")}>Apagar {p.nome}</button> : (
            <div className="apaga"><p>Pra apagar de vez, escreva <b>{p.nome}</b>:</p><input value={apaga} maxLength={14} aria-label="Nome do personagem pra apagar" onChange={(e) => setApaga(e.target.value)} />
              <div className="row"><button type="button" className="plate" onClick={() => setApaga(null)}>Não</button><button type="button" className="plate main" disabled={apaga.trim().toLowerCase() !== p.nome.toLowerCase()} onClick={() => void tira()}>Apagar</button></div></div>
          )}
          <div className="row pe">{!l.teste && <button type="button" className="sorte fraco" onClick={conta}>Conta {l.login}</button>}<button type="button" className="sorte fraco" onClick={opcoes}>Opções</button></div>
        </div>
      </section>
      <footer className="base duplo">
        {erro && <p className="alert" role="alert">{erro}</p>}
        {!l.teste && <button className="plate" onClick={sai}>Sair da conta</button>}<button className="plate main" disabled={indo} onClick={() => void vai()}>{indo ? "Entrando…" : "Entrar no mundo"}</button>
      </footer>
    </>
  );
}

export function Online({ l, sai, opcoes, novo, entra }: { l: Linha; sai: () => void; opcoes: () => void; novo: () => void; entra: (p: Personagem) => Promise<string | null> }) {
  useLinha(l);
  const [conta, setConta] = useState(false);
  // conta nova ou vazia: vai direto criar alguém
  const vazia = l.estado === "ligada" && !!l.login && !l.resgate && !l.bonecos.length;
  useEffect(() => { if (vazia) novo(); }, [vazia]); // eslint-disable-line react-hooks/exhaustive-deps
  if (l.estado === "ligada" && l.login && l.resgate) return <>{!!l.bonecos.length && <Backdrop />}<Resgate l={l} /></>;
  if (l.estado === "ligada" && l.login) return conta ? <><Backdrop /><MinhaConta l={l} fecha={() => setConta(false)} sai={() => (setConta(false), sai())} /></> : <Personagens l={l} sai={sai} opcoes={opcoes} novo={novo} entra={entra} conta={() => setConta(true)} />;
  if (l.estado === "ligada") return <Conta l={l} opcoes={opcoes} />;
  const fora = l.estado === "fora";
  return (
    <section className="box mpanel entrar">
      <h2>{fora ? "Sem servidor" : "Chamando o servidor…"}</h2>
      <p>{fora ? l.erro || "A ligação foi encerrada." : "Um instante."}</p>
      {fora && <div className="row so"><button className="plate main" onClick={() => l.liga()}>Tentar de novo</button></div>}
      <button type="button" className="sorte fraco" onClick={opcoes}>Opções</button>
    </section>
  );
}
export const nomeVale = (n: string) => NOME.test(n.trim());

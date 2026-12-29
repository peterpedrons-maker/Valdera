import { useEffect, useMemo, useState } from "react";
import { Linha } from "@/rede/linha";
import { BONECOS_MAX, NOME, SENHA_MIN, type Boneco as Personagem } from "@/sim/rede/protocolo";
import { PADRAO, nomeClasse } from "@/sim/data/aparencia";
import { NOME_MAPA, type Mapa } from "@/sim/data/passagens";
import { Boneco } from "@/ui/Criador";
import { Palco, heroi } from "@/ui/Palco";

// ONLINE, antes de entrar no mundo (ONLINE.md): chamar o servidor, entrar na conta e escolher o personagem, que espera de pé no cenário da classe.
export function useLinha(l: Linha | null) {
  const [, bate] = useState(0);
  useEffect(() => l?.olha(() => bate((n) => n + 1)), [l]);
  return l;
}

function Conta({ l, volta }: { l: Linha; volta: () => void }) {
  const [nova, setNova] = useState(false), [login, setLogin] = useState(""), [senha, setSenha] = useState(""), [outra, setOutra] = useState(""), [erro, setErro] = useState(""), [indo, setIndo] = useState(false);
  const falta = login.trim().length < 3 || senha.length < (nova ? SENHA_MIN : 1) || (nova && senha !== outra);
  const vai = async () => {
    if (falta || indo) return;
    setIndo(true), setErro("");
    const e = await l.pede({ t: nova ? "conta.cria" : "conta.entra", login: login.trim(), senha });
    setIndo(false), e ? setErro(e) : (setSenha(""), setOutra(""));
  };
  return (
    <form className="box mpanel entrar" onSubmit={(e) => (e.preventDefault(), void vai())}>
      <div className="abas" role="tablist">
        {([[false, "Entrar"], [true, "Criar conta"]] as const).map(([k, n]) => <button key={n} type="button" role="tab" aria-selected={nova === k} className={nova === k ? "on" : ""} onClick={() => (setNova(k), setErro(""))}>{n}</button>)}
      </div>
      <label>Login<input value={login} maxLength={24} autoCapitalize="none" autoComplete="username" spellCheck={false} onChange={(e) => setLogin(e.target.value.toLowerCase())} /></label>
      <label>Senha<input type="password" value={senha} maxLength={128} autoComplete={nova ? "new-password" : "current-password"} onChange={(e) => setSenha(e.target.value)} /></label>
      {nova && <label>Repita a senha<input type="password" value={outra} maxLength={128} autoComplete="new-password" onChange={(e) => setOutra(e.target.value)} /></label>}
      {nova && <p className="dim">{senha && senha.length < SENHA_MIN ? `Pelo menos ${SENHA_MIN} letras ou números.` : outra && outra !== senha ? "As duas senhas estão diferentes." : "Use uma senha só daqui. Ninguém consegue ler ela, nem quem cuida do servidor."}</p>}
      {erro && <p className="alert" role="alert">{erro}</p>}
      <div className="row"><button type="button" className="plate" onClick={volta}>Voltar</button><button className="plate main" disabled={falta || indo}>{indo ? "Um instante…" : nova ? "Criar conta" : "Entrar"}</button></div>
    </form>
  );
}

function Personagens({ l, volta, novo, entra }: { l: Linha; volta: () => void; novo: () => void; entra: (p: Personagem) => Promise<string | null> }) {
  const [id, setId] = useState<string | null>(null), [erro, setErro] = useState(""), [indo, setIndo] = useState(false), [apaga, setApaga] = useState<string | null>(null);
  const p = l.bonecos.find((q) => q.id === id) ?? l.bonecos[0];
  const d = useMemo(() => p && { cls: p.cls, equip: p.equip, ap: p.ap ?? PADRAO[p.cls][p.cls === "cacador" ? 1 : 0] }, [p]);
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
          {l.bonecos.length < BONECOS_MAX && <button type="button" className="sorte" onClick={novo}>Novo personagem</button>}
          {apaga === null ? <button type="button" className="sorte fraco" onClick={() => setApaga("")}>Apagar {p.nome}</button> : (
            <div className="apaga"><p>Pra apagar de vez, escreva <b>{p.nome}</b>:</p><input value={apaga} maxLength={14} aria-label="Nome do personagem pra apagar" onChange={(e) => setApaga(e.target.value)} />
              <div className="row"><button type="button" className="plate" onClick={() => setApaga(null)}>Não</button><button type="button" className="plate main" disabled={apaga.trim().toLowerCase() !== p.nome.toLowerCase()} onClick={() => void tira()}>Apagar</button></div></div>
          )}
          <button type="button" className="sorte fraco" onClick={() => l.saiDaConta()}>Sair da conta {l.login}</button>
        </div>
      </section>
      <footer className="base duplo">
        {erro && <p className="alert" role="alert">{erro}</p>}
        <button className="plate" onClick={volta}>Voltar</button><button className="plate main" disabled={indo} onClick={() => void vai()}>{indo ? "Entrando…" : "Entrar no mundo"}</button>
      </footer>
    </>
  );
}

export function Online({ l, volta, novo, entra }: { l: Linha; volta: () => void; novo: () => void; entra: (p: Personagem) => Promise<string | null> }) {
  useLinha(l);
  // conta nova ou vazia: vai direto criar alguém
  const vazia = l.estado === "ligada" && !!l.login && !l.bonecos.length;
  useEffect(() => { if (vazia) novo(); }, [vazia]); // eslint-disable-line react-hooks/exhaustive-deps
  if (l.estado === "ligada" && l.login) return <Personagens l={l} volta={volta} novo={novo} entra={entra} />;
  if (l.estado === "ligada") return <Conta l={l} volta={volta} />;
  const fora = l.estado === "fora";
  return (
    <section className="box mpanel entrar">
      <h2>{fora ? "Sem servidor" : "Chamando o servidor…"}</h2>
      <p>{fora ? l.erro || "A ligação foi encerrada." : "Um instante."}</p>
      <div className="row"><button className="plate" onClick={volta}>Voltar</button>{fora && <button className="plate main" onClick={() => l.liga()}>Tentar de novo</button>}</div>
    </section>
  );
}
export const nomeVale = (n: string) => NOME.test(n.trim());

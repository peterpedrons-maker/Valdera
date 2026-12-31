import { LADOS, PATENTES, REPUTACAO, patenteDe } from "@/sim/faccoes";
import { BrasaoFaccao } from "./Faccao";
import { corItem, nomeItem } from "@/sim/stats";
import { nomeClasse } from "@/sim/data/aparencia";
import { useEffect, useMemo, useRef, useState, type PointerEvent as PE, type ReactNode } from "react";
import { trajeDe } from "@/game/aparencia";
import { Ritmo } from "@/game/doll";
import { MASMORRAS } from "@/sim/data/bestiario";
import {
  BANCA_IMPOSTO, BANCA_TAXA, BANCA_VAGAS, CAMPOS, LEILAO, CARGO, CARGOS, CORES, COR_NOME, DOA_MAX, FORMAS, GRUPO_MAX, GUILDA_NV, GUILDA_OURO, PAPEL, SAQUE, SIMBOLOS, TROCA_VAGAS,
  acima, bonusGuilda, parteXp, pode,
} from "@/sim/social/regras";
import type { Brasao as B, Cargo, Ficha, Lado, Papel, Saque } from "@/sim/social/tipos";
import type { ClassId, EquipSlot, ItemInstance } from "@/sim/types";
import { CLASSES } from "@/sim/data/classes";
import { GRUPO_MIN, MODO, type ModoMasmorra } from "@/sim/data/grupo";
import { sfx } from "@/game/audio";
import type { Game, Hud } from "@/game/Game";
import { Brasao } from "./Brasao";
import { Btn, Coins, Icon, Slot, Win, tipFor } from "./kit";
import { ItemInfo, Comparada, SLOT_NAME } from "./Windows";
import { MasmorrasAba } from "./Masmorras";

// SOCIAL (SOCIAL.md): grupo, procurar grupo, amigos e guilda numa janela só; e as peças soltas: painel do grupo, jogador clicado, convites, dado,
// troca, barraca e inspeção. Nada aqui decide nada: tudo é pedido à Central (`game.pedeSocial`) e a resposta volta em `hud.social`.
type P = { game: Game; hud: Hud };
const mil = (n: number) => n.toLocaleString("pt-BR");
const curto = (n: number) => (n >= 1e6 ? `${(n / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi` : n >= 1e4 ? `${Math.round(n / 1e3)} mil` : mil(n));
const haTempo = (t: number) => { const m = Math.max(1, Math.round((Date.now() - t) / 60000)); return m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.round(m / 60)} h` : `há ${Math.round(m / 1440)} ${m < 2880 ? "dia" : "dias"}`; };
export const sussurra = (nome: string) => window.dispatchEvent(new CustomEvent("valdera-fala", { detail: `/s ${nome} ` }));
export const Rosto = ({ f, off }: { f: Pick<Ficha, "cls" | "nv" | "ap">; off?: boolean }) => (
  <span className={`rosto${off ? " off" : ""}`} {...tipFor(() => <h5>{nomeClasse(f.cls, f.ap)}, nível {f.nv}</h5>)}><Icon of="classes" id={f.cls} label={nomeClasse(f.cls, f.ap)} /><b>{f.nv}</b></span>
);
// campo de uma linha que manda no Enter
function Campo({ rotulo, botao, max = 20, valor = "", limpa = true, onOk }: { rotulo: string; botao: string; max?: number; valor?: string; limpa?: boolean; onOk: (t: string) => void }) {
  const [t, setT] = useState(valor), ok = () => { if (!t.trim() && limpa) return; onOk(t.trim()); if (limpa) setT(""); };
  return (
    <span className="campo">
      <input value={t} maxLength={max} placeholder={rotulo} aria-label={rotulo} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => (e.stopPropagation(), e.key === "Enter" && (e.currentTarget.blur(), ok()), e.key === "Escape" && e.currentTarget.blur())} />
      <Btn small onClick={ok}>{botao}</Btn>
    </span>
  );
}
// duas batidas pra coisa que não tem volta
function Certeza({ children, onOk }: { children: ReactNode; onOk: () => void }) {
  const [q, setQ] = useState(false);
  useEffect(() => { if (!q) return; const t = setTimeout(() => setQ(false), 3500); return () => clearTimeout(t); }, [q]);
  return <Btn small main={q} onClick={() => (q ? onOk() : setQ(true))}>{q ? "Tem certeza?" : children}</Btn>;
}

export type Aba = "grupo" | "masmorras" | "quadro" | "amigos" | "guilda" | "ranking";
export function Social({ game, hud, comeca = "grupo" }: P & { comeca?: Aba }) {
  const [aba, setAba] = useState<Aba>(comeca), v = hud.social;
  useEffect(() => setAba(comeca), [comeca]);
  const abas: [Aba, string, number][] = [["grupo", "Grupo", 0], ["masmorras", "Masmorras", 0], ["quadro", "Procurar grupo", v.anuncios.length], ["amigos", "Amigos", v.amigos.filter((q) => q.online).length], ["guilda", "Guilda", 0], ...(game.social.rede ? [["ranking", "Ranking", 0] as [Aba, string, number]] : [])];
  return (
    <div className="social">
      <nav role="tablist">{abas.map(([k, nome, n]) => <button key={k} role="tab" aria-selected={aba === k} className={aba === k ? "on" : ""} onClick={() => (sfx.click(), setAba(k))}>{nome}{n > 0 && <b>{n}</b>}</button>)}</nav>
      {aba === "grupo" ? <GrupoAba game={game} hud={hud} /> : aba === "masmorras" ? <MasmorrasAba game={game} hud={hud} /> : aba === "quadro" ? <Quadro game={game} hud={hud} /> : aba === "amigos" ? <Amigos game={game} hud={hud} /> : aba === "guilda" ? <GuildaAba game={game} hud={hud} /> : <RankingAba game={game} hud={hud} />}
      {hud.prova ? (
        <footer className="ensaio"><p>{hud.ensaio ? "Estes são jogadores de ensaio, controlados pelo jogo. Nada daqui vai pro seu personagem." : "Aqui no Campo de Prova dá pra testar tudo com jogadores de ensaio."}</p><Btn small main={!hud.ensaio} onClick={() => game.ensaia(!hud.ensaio)}>{hud.ensaio ? "Dispensar todos" : "Chamar jogadores de ensaio"}</Btn></footer>
      ) : hud.ping === null ? <footer className="ensaio"><p>O mundo ainda não está ligado em rede: por enquanto só há você. No Campo de Prova dá pra testar com jogadores de ensaio.</p></footer> : null}
    </div>
  );
}

// ------------------------------------------------------------------ ranking
type Lista = "nivel" | "honra" | "chefes" | "abates" | "guildas";
// cada lista com o desenho dela: estrela, caveira, espadas e bandeira
const LISTAS: [Lista, string, string][] = [
  ["nivel", "Nível", "M12 2l3 6.500 7 .900-5.100 4.900 1.300 7L12 17.900 5.800 21.300l1.300-7L2 9.400l7-.900z"],
  ["honra", "Honra", "M12 1.500l8 3v7c0 5.500-3.500 9-8 11-4.500-2-8-5.500-8-11v-7zM12 6l-1.500 3.700-4 .300 3 2.600-1 3.900 3.500-2.100 3.500 2.100-1-3.900 3-2.600-4-.300z"],
  ["chefes", "Chefes", "M12 2c5 0 9 3.600 9 8.400 0 2.800-1.300 4.700-3 6V20a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-3.600c-1.700-1.300-3-3.200-3-6C3 5.600 7 2 12 2zM8.500 9.500a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400zm7 0a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400zM12 14.500l-1.500 2.500h3z"],
  ["abates", "Inimigos", "M3 3l3 .500L17 14.500l2-1 1 1-2.500 2.500 3 3-1.500 1.500-3-3L13.500 21l-1-1 1-2L3.500 6zM21 3l-3 .500-4.800 4.800 2.500 2.500L20.500 6zM8.800 12.700L6 15.500l-2-1-1 1L5.500 18l-3 3L4 22.500l3-3L9.500 22l1-1-1-2 1.800-1.800z"],
  ["guildas", "Guildas", "M5 2h2v20H5zM8 3h12l-3 4.500 3 4.500H8z"],
];
const inteiro = (n: number) => n.toLocaleString("pt-BR");
interface Posto { id: string; nome: string; sigla: string | null; rosto: ReactNode; grande: ReactNode; sub: string; valor: string; quanto: number; eu: boolean; on?: boolean }
const Coroa = () => <svg className="coroa-r" viewBox="0 0 48 30" aria-hidden="true"><path d="M4 26L1 7l12 8L24 1l11 14 12-8-3 19z" /><circle cx="24" cy="20" r="3" /><circle cx="12" cy="21" r="2" /><circle cx="36" cy="21" r="2" /></svg>;
function RankingAba({ game, hud }: P) {
  const r = game.social.rede?.veRanking(), [de, setDe] = useState<Lista>("nivel"), [cls, setCls] = useState<ClassId | "">(""), eu = hud.social.eu.id;
  const conta = (q: NonNullable<typeof r>["gente"][number]) => (de === "nivel" ? q.nv + q.pct / 100 : de === "honra" ? q.h ?? 0 : de === "chefes" ? q.c : q.a);
  const l: Posto[] = !r ? [] : de === "guildas"
    ? r.guildas.map((g) => ({ id: g.sigla, nome: g.nome, sigla: g.sigla, rosto: <Brasao b={g.brasao} size={36} />, grande: <Brasao b={g.brasao} size={74} />, sub: g.membros === 1 ? "1 pessoa" : `${g.membros} pessoas`, valor: `Nível ${g.nv}`, quanto: g.xp, eu: hud.social.guilda?.sigla === g.sigla }))
    : r.gente.filter((q) => (!cls || q.cls === cls) && (de === "nivel" || conta(q) > 0)).sort((a, b) => conta(b) - conta(a)).map((q) => ({
      id: q.id, nome: q.nome, sigla: q.sigla, rosto: <Rosto f={q} />, grande: <Icon of="classes" id={q.cls} label={nomeClasse(q.cls, q.ap)} />, sub: de === "honra" && q.fac ? `${PATENTES[patenteDe(q.h)][1]} de ${LADOS[q.fac].nome}` : `${nomeClasse(q.cls, q.ap)}${de === "nivel" ? "" : `, nível ${q.nv}`}`,
      valor: de === "nivel" ? `Nível ${q.nv}` : inteiro(conta(q)), quanto: conta(q), eu: q.id === eu, on: q.on,
    }));
  const meu = l.findIndex((q) => q.eu), topo = l[0]?.quanto || 1, unidade = de === "honra" ? "de honra" : de === "chefes" ? "chefes" : "inimigos", acimaDe = meu > 0 ? l[meu - 1] : null, falta = acimaDe ? acimaDe.quanto - l[meu].quanto : 0;
  const nome = (q: Posto) => <h4>{q.on && <i title="Jogando agora" aria-label="jogando agora" />}{q.nome}{q.sigla && de !== "guildas" && <small>[{q.sigla}]</small>}</h4>;
  return (
    <section className="aba ranking">
      <div className="listas" role="radiogroup" aria-label="Qual ranking">{LISTAS.map(([k, t, d]) => <button key={k} type="button" role="radio" aria-checked={de === k} className={de === k ? "on" : ""} onClick={() => (sfx.click(), setDe(k))}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} fillRule="evenodd" /></svg>{t}</button>)}</div>
      {de !== "guildas" && (
        <div className="classes" role="radiogroup" aria-label="Classe">
          <button type="button" role="radio" aria-checked={!cls} className={!cls ? "on" : ""} onClick={() => (sfx.click(), setCls(""))}>Todas</button>
          {(Object.keys(CLASSES) as ClassId[]).map((k) => <button key={k} type="button" role="radio" aria-checked={cls === k} aria-label={CLASSES[k].name} className={`c${cls === k ? " on" : ""}`} onClick={() => (sfx.click(), setCls(k))} {...tipFor(() => <h5>{CLASSES[k].name}</h5>)}><Icon of="classes" id={k} /></button>)}
        </div>
      )}
      {!r ? <p className="vazio">Buscando o ranking…</p> : !l.length ? <p className="vazio">{de === "guildas" ? "Ninguém fundou guilda ainda. A primeira fica com o topo." : de === "nivel" ? "Ninguém desta classe ainda." : de === "honra" ? "Ninguém ganhou honra ainda. Ela vem de derrubar gente da outra facção." : "Ninguém nesta lista ainda. O próximo que cair já conta."}</p> : (
        <>
          <ol className="podio">
            {[1, 0, 2].map((i) => { const q = l[i]; return (
              <li key={i} className={`p${i + 1}${q?.eu ? " eu" : ""}${q ? "" : " vago"}`} style={{ order: i === 0 ? 2 : i === 1 ? 1 : 3 }}>
                {i === 0 && <Coroa />}
                <span className="medalha">{q?.grande}</span>
                {q ? <>{nome(q)}<small>{q.sub}</small></> : <h4>Vago</h4>}
                <div className="degrau"><b>{i + 1}</b><em>{q?.valor}</em></div>
              </li>
            ); })}
          </ol>
          {l.length > 3 && (
            <ol className="lista" start={4}>
              {l.slice(3, 50).map((q, i) => (
                <li key={q.id} className={q.eu ? "eu" : ""}>
                  <b className="pos">{i + 4}</b>{q.rosto}
                  <div>{nome(q)}<small>{q.sub}</small></div>
                  <span className="barra" aria-hidden="true"><i style={{ transform: `scaleX(${Math.max(0.02, q.quanto / topo)})` }} /></span>
                  <em>{q.valor}</em>
                </li>
              ))}
            </ol>
          )}
          <footer className="voce">
            {meu >= 0 ? (
              <><b>{meu + 1}º</b><div><h4>{de === "guildas" ? "Sua guilda" : "Você"}</h4><small>{!acimaDe ? "No topo da lista. Todo mundo está atrás de você." : de === "nivel" ? `Logo acima: ${acimaDe.nome}, ${acimaDe.valor.toLowerCase()}` : de === "guildas" ? `Faltam ${curto(falta)} de XP pra passar ${acimaDe.nome}` : falta ? `Faltam ${inteiro(falta + 1)} ${unidade} pra passar ${acimaDe.nome}` : `Empate com ${acimaDe.nome}: mais um e você passa`}</small></div><em>{l[meu].valor}</em></>
            ) : <p>{de === "guildas" ? "Você ainda não tem guilda." : cls && cls !== hud.classe ? "Você não é desta classe." : "Você ainda não entrou nesta lista."}</p>}
          </footer>
        </>
      )}
    </section>
  );
}

// ------------------------------------------------------------------ grupo
export const Papeis = ({ v, onPick }: { v: Papel; onPick: (p: Papel) => void }) => (
  <span className="papeis" role="radiogroup" aria-label="Seu papel">{(Object.keys(PAPEL) as Papel[]).map((p) => <button key={p} role="radio" aria-checked={v === p} className={`${p}${v === p ? " on" : ""}`} onClick={() => (sfx.click(), onPick(p))}><PapelIcone p={p} />{PAPEL[p]}</button>)}</span>
);
export const PapelIcone = ({ p }: { p: Papel }) => (
  <svg className={`papel ${p}`} viewBox="0 0 24 24" aria-hidden="true">
    {p === "tanque" ? <path d="M12 2l8 3v6c0 5.500-3.400 9.300-8 11c-4.600-1.700-8-5.500-8-11V5z" /> : p === "suporte" ? <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" /> : <path d="M20 2l-1 5L9.500 16.500l2 2l-1.700 1.700l-3-3L3.500 20.500l-1.200-1.200l3.300-3.300l-3-3L4.300 11.300l2 2L16 3z" />}
  </svg>
);
// o que falta pra tríade
export const falta = (l: Ficha[]) => { const t = l.some((m) => m.papel === "tanque"), s = l.some((m) => m.papel === "suporte"); return t && s ? "" : `Falta ${!t && !s ? "quem segure e quem cure" : t ? "quem cure" : "quem segure"}. Do jeito que está, o grupo não aguenta um chefe.`; };
function GrupoAba({ game, hud }: P) {
  const { grupo: g, eu } = hud.social, lidero = !g || g.lider === eu.id;
  return (
    <section className="aba">
      <div className="linha"><Papeis v={eu.papel} onPick={(papel) => game.pedeSocial({ t: "grupo.papel", papel })} />{lidero && <Campo rotulo="Nome do jogador" botao="Convidar" onOk={(nome) => game.pedeSocial({ t: "grupo.convida", nome })} />}</div>
      {!g ? <p className="vazio">Você está sozinho. Convide alguém pelo nome, clique num jogador no mundo ou veja o quadro em Procurar grupo.</p> : (
        <>
          <div className="linha modo-masmorra"><span>Masmorra</span>{(Object.keys(MODO) as ModoMasmorra[]).map((q) => <button key={q} type="button" className={g.modo === q ? "on" : ""} aria-pressed={g.modo === q} disabled={!lidero || (q === "grupo" && g.membros.length < GRUPO_MIN)} onClick={() => (sfx.click(), game.pedeSocial({ t: "grupo.modo", modo: q }))}>{MODO[q][0]}</button>)}</div>
          <p className="dim">{MODO[g.membros.length < GRUPO_MIN ? "normal" : g.modo][1]}{g.membros.length < GRUPO_MIN && ` Com ${GRUPO_MIN} ou mais, o líder pode ligar a masmorra de grupo.`}</p>
          {g.modo === "grupo" && falta(g.membros) && <p className="falta">{falta(g.membros)}</p>}
          <ul className="gente">
            {g.membros.map((m) => (
              <li key={m.id}>
                <Rosto f={m} />
                <div><h4>{m.nome}{m.id === g.lider && <span className="coroa" title="Líder do grupo">♛</span>}</h4><small><PapelIcone p={m.papel} />{PAPEL[m.papel]} · {nomeClasse(m.cls, m.ap)} · {m.lugar}</small></div>
                {m.id !== eu.id && <span className="acoes">
                  <Btn small onClick={() => sussurra(m.nome)}>Sussurrar</Btn>
                  {lidero && <Btn small onClick={() => game.pedeSocial({ t: "grupo.lider", id: m.id })}>Passar liderança</Btn>}
                  {lidero && <Certeza onOk={() => game.pedeSocial({ t: "grupo.expulsa", id: m.id })}>Tirar</Certeza>}
                </span>}
              </li>
            ))}
            {Array.from({ length: GRUPO_MAX - g.membros.length }, (_, i) => <li key={i} className="vaga"><span className="rosto" /><div><h4>Vaga</h4></div></li>)}
          </ul>
          <div className="linha">
            <label>Saque <select value={g.saque} disabled={!lidero} onChange={(e) => game.pedeSocial({ t: "grupo.saque", saque: e.target.value as Saque })}>{(Object.keys(SAQUE) as Saque[]).map((s) => <option key={s} value={s}>{SAQUE[s][0]}</option>)}</select></label>
            <Btn small onClick={() => game.pedeSocial({ t: "grupo.sai" })}>Sair do grupo</Btn>
          </div>
          <p className="dim">{SAQUE[g.saque][1]} Com {g.membros.length}, cada um leva {Math.round(parteXp(g.membros.length) * 100)}% da experiência (já com os 10% a mais de quem caça em grupo), a chance de cair item sobe 5%, e o grupo rende {Math.round(parteXp(g.membros.length) * g.membros.length * 100)}%.</p>
        </>
      )}
    </section>
  );
}
// o quadro: quem procura quem
function Quadro({ game, hud }: P) {
  const { anuncios, eu, grupo } = hud.social, meu = anuncios.find((q) => q.meu), vagas = GRUPO_MAX - (grupo?.membros.length ?? 1);
  const perto = useMemo(() => MASMORRAS.filter((m) => m.nv.some((n) => Math.abs(n - hud.level) <= 9)), [hud.level]);
  const [alvo, setAlvo] = useState(perto[0]?.nome ?? "Caçar juntos"), [nota, setNota] = useState(""), [quer, setQuer] = useState<Record<Papel, number>>({ tanque: 0, suporte: 0, atacante: 0 });
  const soma = quer.tanque + quer.suporte + quer.atacante, mexe = (p: Papel, d: number) => setQuer({ ...quer, [p]: Math.max(0, Math.min(quer[p] + (d > 0 && soma >= vagas ? 0 : d), GRUPO_MAX)) });
  return (
    <section className="aba">
      <ul className="gente quadro">
        {anuncios.map((q) => (
          <li key={q.id} className={q.meu ? "meu" : ""}>
            <Rosto f={q} />
            <div><h4>{q.alvo}</h4><small>{q.nome} · {q.tem} de {GRUPO_MAX}{q.nota && <> · “{q.nota}”</>}</small>
              <span className="procura">{(Object.keys(PAPEL) as Papel[]).flatMap((p) => Array.from({ length: q.quer[p] }, (_, i) => <i key={p + i} {...tipFor(() => <h5>Procura {PAPEL[p].toLowerCase()}</h5>)}><PapelIcone p={p} /></i>))}</span></div>
            <span className="acoes">{q.meu ? <Btn small onClick={() => game.pedeSocial({ t: "anuncio.tira" })}>Tirar</Btn> : <Btn small main disabled={!!grupo || !q.quer[eu.papel]} title={!q.quer[eu.papel] ? `Não procuram ${PAPEL[eu.papel].toLowerCase()}` : undefined} onClick={() => game.pedeSocial({ t: "anuncio.pede", id: q.id })}>Pedir pra entrar</Btn>}</span>
          </li>
        ))}
        {!anuncios.length && <p className="vazio">Ninguém está procurando grupo agora. Seja o primeiro.</p>}
      </ul>
      {!meu && (!grupo || grupo.lider === eu.id) && vagas > 0 && (
        <fieldset>
          <legend>Pôr um anúncio</legend>
          <div className="linha">
            <label>Pra onde <select value={alvo} onChange={(e) => setAlvo(e.target.value)}>{perto.map((m) => <option key={m.nome} value={m.nome}>{m.nome} ({m.nv[0]} a {m.nv[m.nv.length - 1]})</option>)}<option>Caçar juntos</option><option>Fazer missões</option></select></label>
            {(Object.keys(PAPEL) as Papel[]).map((p) => <span key={p} className="conta"><PapelIcone p={p} />{PAPEL[p]}<button aria-label={`Menos ${PAPEL[p]}`} onClick={() => mexe(p, -1)}>−</button><b>{quer[p]}</b><button aria-label={`Mais ${PAPEL[p]}`} onClick={() => mexe(p, 1)}>+</button></span>)}
          </div>
          <div className="linha"><input className="largo" value={nota} maxLength={70} placeholder="Recado (se quiser)" aria-label="Recado" onKeyDown={(e) => e.stopPropagation()} onChange={(e) => setNota(e.target.value)} /><Btn main small disabled={!soma} onClick={() => game.pedeSocial({ t: "anuncio.poe", alvo, nota, quer })}>Anunciar</Btn></div>
        </fieldset>
      )}
    </section>
  );
}

// ------------------------------------------------------------------ amigos
function Amigos({ game, hud }: P) {
  const { amigos, ignorados, grupo } = hud.social, [ig, setIg] = useState(false), [edita, setEdita] = useState<string | null>(null);
  return (
    <section className="aba">
      <div className="linha"><Campo key={+ig} rotulo="Nome do jogador" botao={ig ? "Ignorar" : "Adicionar amigo"} onOk={(nome) => game.pedeSocial(ig ? { t: "ignora", nome, sim: true } : { t: "amigo.pede", nome })} /><Btn small onClick={() => setIg(!ig)}>{ig ? "Ver amigos" : `Ignorados (${ignorados.length})`}</Btn></div>
      {ig ? (
        <ul className="gente">{ignorados.map((q) => <li key={q.id}><div><h4>{q.nome}</h4><small>Você não ouve essa pessoa, e ela não consegue convidar você.</small></div><span className="acoes"><Btn small onClick={() => game.pedeSocial({ t: "ignora", nome: q.nome, sim: false })}>Voltar a ouvir</Btn></span></li>)}{!ignorados.length && <p className="vazio">Ninguém ignorado.</p>}</ul>
      ) : (
        <ul className="gente">
          {amigos.map((m) => (
            <li key={m.id} className={m.online ? "" : "fora"}>
              <Rosto f={m} off={!m.online} />
              <div><h4>{m.nome}{m.guilda && <em>&lt;{m.guilda}&gt;</em>}</h4><small>{m.online ? m.lugar : `Visto ${haTempo(m.visto)}`}{m.nota && <> · {m.nota}</>}</small>
                {edita === m.id && <Campo rotulo="Anotação só sua" botao="Guardar" max={40} valor={m.nota} limpa={false} onOk={(nota) => (game.pedeSocial({ t: "amigo.nota", id: m.id, nota }), setEdita(null))} />}</div>
              <span className="acoes">
                {m.online && <Btn small onClick={() => sussurra(m.nome)}>Sussurrar</Btn>}
                {m.online && !grupo?.membros.some((q) => q.id === m.id) && <Btn small onClick={() => game.pedeSocial({ t: "grupo.convida", nome: m.nome })}>Chamar</Btn>}
                <Btn small onClick={() => setEdita(edita === m.id ? null : m.id)}>Anotar</Btn>
                <Certeza onOk={() => game.pedeSocial({ t: "amigo.tira", id: m.id })}>Tirar</Certeza>
              </span>
            </li>
          ))}
          {!amigos.length && <p className="vazio">Sua lista está vazia. A amizade vale quando a outra pessoa aceita.</p>}
        </ul>
      )}
    </section>
  );
}

// ------------------------------------------------------------------ guilda
const BRASAO0: B = { forma: 0, campo: 1, c1: 0, c2: 7, simbolo: 10, cs: 9 };
function EditorBrasao({ b, onB }: { b: B; onB: (b: B) => void }) {
  const cores = (nome: string, k: "c1" | "c2" | "cs") => <div className="cores" role="radiogroup" aria-label={nome}><small>{nome}</small>{CORES.map((c, i) => <button key={c} role="radio" aria-checked={b[k] === i} aria-label={COR_NOME[i]} className={b[k] === i ? "on" : ""} style={{ background: c }} onClick={() => (sfx.click(), onB({ ...b, [k]: i }))} {...tipFor(() => <h5>{COR_NOME[i]}</h5>)} />)}</div>;
  const roda = (nome: string, lista: string[], k: "forma" | "campo") => <div className="roda"><small>{nome}</small><button aria-label={`${nome} anterior`} onClick={() => (sfx.click(), onB({ ...b, [k]: (b[k] + lista.length - 1) % lista.length }))}>‹</button><b>{lista[b[k]]}</b><button aria-label={`${nome} seguinte`} onClick={() => (sfx.click(), onB({ ...b, [k]: (b[k] + 1) % lista.length }))}>›</button></div>;
  return (
    <div className="editor">
      <Brasao b={b} size={132} label="Brasão" />
      <div>
        {roda("Escudo", FORMAS, "forma")}{roda("Campo", CAMPOS, "campo")}
        {cores("Primeira cor", "c1")}{cores("Segunda cor", "c2")}{cores("Cor do símbolo", "cs")}
        <div className="simbolos" role="radiogroup" aria-label="Símbolo">{SIMBOLOS.map((s, i) => <button key={s} role="radio" aria-checked={b.simbolo === i} aria-label={s} className={b.simbolo === i ? "on" : ""} onClick={() => (sfx.click(), onB({ ...b, simbolo: i }))} {...tipFor(() => <h5>{s}</h5>)}><Brasao b={{ forma: 1, campo: 0, c1: 7, c2: 7, simbolo: i, cs: 2 }} size={34} /></button>)}</div>
        <Btn small onClick={() => { const r = (l: unknown[]) => Math.floor(Math.random() * l.length), c1 = r(CORES), cs = [2, 8, 9, 7][r([1, 1, 1, 1])]; onB({ forma: r(FORMAS), campo: r(CAMPOS), c1, c2: r(CORES), simbolo: r(SIMBOLOS), cs: cs === c1 ? (c1 === 9 ? 7 : 9) : cs }); }}>Sortear</Btn>
      </div>
    </div>
  );
}
function GuildaAba({ game, hud }: P) {
  const g = hud.social.guilda, [b, setB] = useState<B>(BRASAO0), [nome, setNome] = useState(""), [sigla, setSigla] = useState(""), [tela, setTela] = useState<"gente" | "livro" | "brasao">("gente"), [recado, setRecado] = useState<string | null>(null);
  if (!g) {
    const pobre = hud.gold < GUILDA_OURO, novo = hud.level < GUILDA_NV;
    return (
      <section className="aba">
        <p>Fundar uma guilda pede nível {GUILDA_NV} e <Coins n={GUILDA_OURO} />. Quem já tem uma pode convidar você.</p>
        <EditorBrasao b={b} onB={setB} />
        <div className="linha funda">
          <input className="largo" value={nome} maxLength={24} placeholder="Nome da guilda" aria-label="Nome da guilda" onKeyDown={(e) => e.stopPropagation()} onChange={(e) => setNome(e.target.value)} />
          <input className="sigla" value={sigla} maxLength={4} placeholder="Sigla" aria-label="Sigla" onKeyDown={(e) => e.stopPropagation()} onChange={(e) => setSigla(e.target.value.toUpperCase())} />
          <Btn main disabled={pobre || novo || nome.trim().length < 3 || sigla.trim().length < 2} title={novo ? `Só a partir do nível ${GUILDA_NV}` : pobre ? "Ouro insuficiente" : undefined} onClick={() => game.pedeSocial({ t: "guilda.cria", nome, sigla, brasao: b })}>Fundar</Btn>
        </div>
      </section>
    );
  }
  const m = g.meu, doa = m.pct, sobe = (c: Cargo, d: number) => CARGOS[CARGOS.indexOf(c) + d];
  return (
    <section className="aba guilda">
      <header>
        <Brasao b={g.brasao} size={84} label={`Brasão: ${g.nome}`} />
        <div>
          <h3>{g.nome} <small>[{g.sigla}]</small></h3>
          <p>Nível {g.nv} · {g.membros.length} de {g.vagas} pessoas · +{Math.round(bonusGuilda(g.nv) * 100)}% de experiência caçando com gente da casa</p>
          <div className="meter" title="Experiência doada"><i style={{ width: `${g.falta[1] ? (g.falta[0] / g.falta[1]) * 100 : 100}%` }} /><span>{g.falta[1] ? `${curto(g.falta[0])} de ${curto(g.falta[1])} pro nível ${g.nv + 1}` : "nível máximo"}</span></div>
        </div>
      </header>
      <div className="recado">
        {recado === null ? <p>{g.recado || "Sem recado."}</p> : <textarea autoFocus value={recado} maxLength={160} aria-label="Recado da guilda" onKeyDown={(e) => e.stopPropagation()} onChange={(e) => setRecado(e.target.value)} />}
        {pode(m.cargo, "recado") && (recado === null ? <Btn small onClick={() => setRecado(g.recado)}>Mudar</Btn> : <Btn small main onClick={() => (game.pedeSocial({ t: "guilda.recado", texto: recado }), setRecado(null))}>Guardar</Btn>)}
      </div>
      <nav className="sub">{(["gente", "livro", "brasao"] as const).filter((k) => k !== "brasao" || pode(m.cargo, "brasao")).map((k) => <button key={k} className={tela === k ? "on" : ""} onClick={() => (sfx.click(), setTela(k), setB(g.brasao))}>{k === "gente" ? "Gente" : k === "livro" ? "Livro da guilda" : "Brasão"}</button>)}
        {pode(m.cargo, "convida") && <Campo rotulo="Nome do jogador" botao="Convidar" onOk={(q) => game.pedeSocial({ t: "guilda.convida", nome: q })} />}</nav>
      {tela === "gente" && (
        <ul className="gente lista">
          <li className="cab" aria-hidden="true"><b>Nome</b><b>Classe</b><b>Nível</b><b>Cargo</b><b>Onde está</b><b>Doou</b></li>
          {g.membros.map((q) => {
            const manda = q.id !== m.id && acima(m.cargo, q.cargo) && pode(m.cargo, "cargo"), cima = sobe(q.cargo, -1), baixo = sobe(q.cargo, 1);
            return (
              <li key={q.id} className={q.f.online ? "" : "fora"}>
                <h4>{q.f.nome}</h4><span>{nomeClasse(q.f.cls, q.f.ap)}</span><span className="nv">{q.f.nv}</span><em className={q.cargo}>{CARGO[q.cargo]}</em><small>{q.f.online ? q.f.lugar : `Visto ${haTempo(q.f.visto)}`}</small><small>{curto(q.doou)}</small>
                {q.id !== m.id && <span className="acoes">
                  {q.f.online && <Btn small onClick={() => sussurra(q.f.nome)}>Sussurrar</Btn>}
                  {manda && cima && (acima(m.cargo, cima) || (cima === "mestre" && m.cargo === "mestre")) && (cima === "mestre" ? <Certeza onOk={() => game.pedeSocial({ t: "guilda.cargo", id: q.id, cargo: "mestre" })}>Fazer Mestre</Certeza> : <Btn small onClick={() => game.pedeSocial({ t: "guilda.cargo", id: q.id, cargo: cima })}>Subir</Btn>)}
                  {manda && baixo && <Btn small onClick={() => game.pedeSocial({ t: "guilda.cargo", id: q.id, cargo: baixo })}>Descer</Btn>}
                  {manda && <Certeza onOk={() => game.pedeSocial({ t: "guilda.expulsa", id: q.id })}>Tirar</Certeza>}
                </span>}
              </li>
            );
          })}
        </ul>
      )}
      {tela === "livro" && <ul className="livro">{g.livro.map((q, i) => <li key={q.q + "-" + i}><small>{haTempo(q.q)}</small> {q.texto}</li>)}</ul>}
      {tela === "brasao" && <><EditorBrasao b={b} onB={setB} /><Btn main onClick={() => (game.pedeSocial({ t: "guilda.brasao", brasao: b }), setTela("gente"))}>Usar este brasão</Btn></>}
      <div className="linha doa">
        <label>Doar <b>{doa}%</b> da sua experiência <input type="range" min={0} max={DOA_MAX} step={5} value={doa} onChange={(e) => game.pedeSocial({ t: "guilda.doa", pct: +e.target.value })} /></label>
        {m.cargo === "mestre" ? <Certeza onOk={() => game.pedeSocial({ t: "guilda.dissolve" })}>Dissolver a guilda</Certeza> : <Certeza onOk={() => game.pedeSocial({ t: "guilda.sai" })}>Sair da guilda</Certeza>}
      </div>
      <p className="dim">O que você doa deixa de ir pro seu nível e sobe o da guilda, que ganha vagas e mais bônus de caça.</p>
    </section>
  );
}

// ------------------------------------------------------------------ peças na tela
export function PainelGrupo({ game, hud }: P) {
  const g = hud.social.grupo;
  if (!g) return null;
  return (
    <div className={`painel-grupo${hud.prova ? " prova" : ""}`}>
      {g.membros.filter((m) => m.id !== hud.social.eu.id).map((m) => (
        <button key={m.id} className={`${m.hp <= 0 ? "caido" : ""}${hud.alvoJog === m.id ? " on" : ""}`} onClick={() => game.social.escolhe(hud.alvoJog === m.id ? null : m.id)} aria-label={`${m.nome}, ${Math.round((m.hp / m.hpMax) * 100)}% de vida`}>
          <Rosto f={m} />
          <span><strong><PapelIcone p={m.papel} />{m.nome}{m.id === g.lider && <i className="coroa">♛</i>}</strong>
            <i className="b hp"><u style={{ width: `${Math.min(100, (m.hp / m.hpMax) * 100)}%` }} /><s>{m.hp <= 0 ? "Caído" : mil(m.hp)}</s></i><i className={`b mp${m.cls === "guerreiro" ? " imp" : ""}`}><u style={{ width: `${(m.mp / m.mpMax) * 100}%` }} /></i></span>
        </button>
      ))}
    </div>
  );
}
// o jogador em quem se clicou
export function AlvoJogador({ game, hud, inspeciona, barraca }: P & { inspeciona: (id: string) => void; barraca: (id: string) => void }) {
  const id = hud.alvoJog, f = id ? game.social.C.contas.get(id)?.f : null, v = hud.social;
  if (!id || !f || (hud.luta && hud.social.grupo?.membros.some((m) => m.id === id))) return null; // na luta com chefe, escolher um amigo é só pra dizer quem curar
  const gu = game.social.brasaoDe(id), noGrupo = v.grupo?.membros.some((m) => m.id === id), podeG = !noGrupo && (!v.grupo || v.grupo.lider === v.eu.id), amigo = v.amigos.some((m) => m.id === id);
  return (
    <div className="alvo-jog">
      {gu ? <Brasao b={gu.brasao} size={46} label={gu.nome} /> : <Rosto f={f} />}
      <div><strong>{f.nome} <em>nível {f.nv}</em></strong><small>{nomeClasse(f.cls, f.ap)}{gu && <> · &lt;{gu.nome}&gt;</>}</small>{(f.fac || !!f.rep) && <small className="lado-f">{f.fac && <><BrasaoFaccao l={f.fac} size={17} /><b style={{ color: LADOS[f.fac].claro }}>{LADOS[f.fac].nome}</b> {PATENTES[f.pat ?? 0][1]}</>}{!!f.rep && <strong style={{ color: REPUTACAO[f.rep].cor }}>{REPUTACAO[f.rep].nome}</strong>}</small>}</div>
      <button className="x" aria-label="Fechar" onClick={() => game.social.escolhe(null)} />
      <nav>
        {game.podeAtacar(id) && <Btn small onClick={() => game.atacaGente(id)}>Atacar</Btn>}
        {podeG && !(f.fac && hud.faccao.lado && f.fac !== hud.faccao.lado) && <Btn small main onClick={() => game.pedeSocial({ t: "grupo.convida", nome: f.nome })}>Chamar pro grupo</Btn>}
        {game.social.C.bancas.has(id) && <Btn small main onClick={() => game.pertoDe(id, () => barraca(id))}>Ver a barraca</Btn>}
        <Btn small onClick={() => game.pertoDe(id, () => game.pedeSocial({ t: "troca.pede", id }))}>Trocar</Btn>
        {!hud.duelo && <Btn small onClick={() => game.pertoDe(id, () => game.pedeSocial({ t: "duelo.pede", id }))}>Duelo</Btn>}
        <Btn small onClick={() => sussurra(f.nome)}>Sussurrar</Btn>
        <Btn small onClick={() => inspeciona(id)}>Inspecionar</Btn>
        {!amigo && <Btn small onClick={() => game.pedeSocial({ t: "amigo.pede", nome: f.nome })}>Adicionar amigo</Btn>}
        {v.guilda && !gu && pode(v.guilda.meu.cargo, "convida") && <Btn small onClick={() => game.pedeSocial({ t: "guilda.convida", nome: f.nome })}>Chamar pra guilda</Btn>}
        <Certeza onOk={() => (game.pedeSocial({ t: "ignora", nome: f.nome, sim: true }), game.social.escolhe(null))}>Ignorar</Certeza>
      </nav>
    </div>
  );
}
// convites e dados: um embaixo do outro, com o tempo correndo
const Tempo = ({ ate, total }: { ate: number; total: number }) => total > 600 ? null : <i className="tempo"><u style={{ width: `${Math.max(0, Math.min(1, (ate - Date.now()) / 1000 / total)) * 100}%` }} /></i>;
export function Chamados({ game, hud }: P) {
  const { convites, sorteios } = hud.social;
  if (!convites.length && !sorteios.length) return null;
  return (
    <div className="chamados">
      {convites.slice(0, 3).map((c) => { const gu = c.guilda ? game.social.C.guildas.get(c.guilda) : null; return (
        <div key={c.id} role="alertdialog" aria-label={c.texto}>
          {gu && <Brasao b={gu.brasao} size={44} />}<p>{c.texto}</p>
          <span><Btn small main onClick={() => game.pedeSocial({ t: "convite", id: c.id, sim: true })}>Aceitar</Btn><Btn small onClick={() => game.pedeSocial({ t: "convite", id: c.id, sim: false })}>Recusar</Btn></span>
          <Tempo ate={c.ate} total={c.total} />
        </div>
      ); })}
      {sorteios.map((s) => (
        <div key={"s" + s.id} role="alertdialog" aria-label={`Dado: ${nomeItem(s.item)}`}>
          <span {...tipFor(() => <Comparada game={game} hud={hud} it={s.item} from="loja" />)}><Slot it={s.item} /></span><p><b className="peca" style={{ color: corItem(s.item) }}>{nomeItem(s.item)}</b><small>Leva quem tirar o número maior.</small></p>
          <span><Btn small main onClick={() => game.pedeSocial({ t: "sorteio", id: s.id, quer: true })}>Jogar o dado</Btn><Btn small onClick={() => game.pedeSocial({ t: "sorteio", id: s.id, quer: false })}>Passar</Btn></span>
          <Tempo ate={s.ate} total={s.total} />
        </div>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ troca
function Mesa({ game, hud, l, nome, meu }: P & { l: Lado; nome: string; meu?: boolean }) {
  return (
    <div className={`mesa${l.travou ? " travou" : ""}`} data-drop={meu ? "troca" : undefined}>
      <h4>{nome}{l.travou && <em>{l.confirmou ? "confirmou" : "travou"}</em>}</h4>
      <div className="grid">{Array.from({ length: TROCA_VAGAS }, (_, i) => { const it = l.itens[i]; return <Slot key={it?.uid ?? i} it={it} drop={meu ? "troca" : undefined} onUse={meu && it ? () => game.pedeSocial({ t: "troca.tira", uid: it.uid }) : undefined} tipNode={it ? () => <Comparada game={game} hud={hud} it={it} from="loja" /> : undefined} />; })}</div>
      {meu ? <Ouro v={l.ouro} max={hud.gold} onOk={(n) => game.pedeSocial({ t: "troca.ouro", n })} /> : <Coins n={l.ouro} />}
    </div>
  );
}
function Ouro({ v, max, onOk }: { v: number; max: number; onOk: (n: number) => void }) {
  const [t, setT] = useState<string | null>(null), ok = () => { if (t !== null) onOk(Math.min(max, +t.replace(/\D/g, "") || 0)); setT(null); };
  return <span className="coins ouro"><Icon of="itens" id="ouro" /><input inputMode="numeric" aria-label="Seu ouro na mesa" value={t ?? mil(v)} onFocus={(e) => (setT(v ? String(v) : ""), e.currentTarget.select())} onBlur={ok} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => (e.stopPropagation(), e.key === "Enter" && e.currentTarget.blur())} /></span>;
}
export function TrocaJanela({ game, hud }: P) {
  const t = hud.social.troca;
  if (!t) return null;
  const pausa = hud.espera > 0;
  return (
    <Win id="troca" title={`Troca com ${t.com.nome}`} onClose={() => game.pedeSocial({ t: "troca.cancela" })} z={13}>
      <div className="mesas"><Mesa game={game} hud={hud} l={t.meu} nome="Você dá" meu /><Mesa game={game} hud={hud} l={t.dele} nome={`${t.com.nome} dá`} /></div>
      <p className="dim">{!t.meu.travou ? "Botão direito no item da mochila (ou arraste pra cá). Quando estiver certo, trave o seu lado. Qualquer mudança destrava os dois." : !t.dele.travou ? `Esperando ${t.com.nome} travar.` : t.meu.confirmou ? `Esperando ${t.com.nome} confirmar.` : "Confira o que você recebe. Depois de confirmar não tem volta."}</p>
      <div className="row">
        {!t.meu.travou ? <Btn main disabled={pausa} onClick={() => game.pedeSocial({ t: "troca.trava" })}>{pausa ? `Travar em ${Math.ceil(hud.espera)}` : "Travar"}</Btn> : <Btn main disabled={!t.dele.travou || t.meu.confirmou} onClick={() => game.pedeSocial({ t: "troca.confirma" })}>Confirmar troca</Btn>}
        <Btn onClick={() => game.pedeSocial({ t: "troca.cancela" })}>Cancelar</Btn>
      </div>
    </Win>
  );
}

// ------------------------------------------------------------------ barraca
export interface Monta { nome: string; itens: { item: ItemInstance; preco: number }[] }
export function MinhaBarraca({ game, hud, m, setM, close }: P & { m: Monta; setM: (m: Monta) => void; close: () => void }) {
  const b = hud.social.banca;
  if (b) return (
    <Win id="barraca" title={b.nome} onClose={close} z={12}>
      <ul className="shop">{b.itens.map((q) => <li key={q.item.uid}><Slot it={q.item} /><span><b className="peca" style={{ color: corItem(q.item) }}>{nomeItem(q.item)}</b><Coins n={q.preco} /></span></li>)}</ul>
      <p>Vendeu <Coins n={b.vendeu} /></p>
      <ul className="livro">{b.livro.slice(0, 6).map((q, i) => <li key={i}>{q}</li>)}{!b.livro.length && <li>Ninguém comprou ainda. Você pode andar pela cidade: a barraca continua aberta.</li>}</ul>
      <Btn main onClick={() => game.pedeSocial({ t: "barraca.fecha" })}>Fechar a barraca</Btn>
    </Win>
  );
  return (
    <Win id="barraca" title="Montar barraca" onClose={close} z={12}>
      <input className="largo" value={m.nome} maxLength={28} placeholder={`Barraca de ${hud.name}`} aria-label="Nome da barraca" onKeyDown={(e) => e.stopPropagation()} onChange={(e) => setM({ ...m, nome: e.target.value })} />
      <ul className="shop" data-drop="barraca">
        {m.itens.map((q, i) => (
          <li key={q.item.uid}><Slot it={q.item} /><span><b className="peca" style={{ color: corItem(q.item) }}>{nomeItem(q.item)}</b>{q.item.qty > 1 && <small>preço de cada um</small>}</span>
            <input className="preco" inputMode="numeric" aria-label={`Preço de ${nomeItem(q.item)}`} value={q.preco ? mil(q.preco) : ""} placeholder="preço" onKeyDown={(e) => e.stopPropagation()} onChange={(e) => setM({ ...m, itens: m.itens.map((k, j) => (j === i ? { ...k, preco: Math.min(2e9, +e.target.value.replace(/\D/g, "") || 0) } : k)) })} />
            <Btn small onClick={() => setM({ ...m, itens: m.itens.filter((_, j) => j !== i) })}>Tirar</Btn></li>
        ))}
        {m.itens.length < BANCA_VAGAS && <li className="solte">Toque no que quer vender, ou arraste da mochila pra cá</li>}
      </ul>
      {(() => { const poe = game.ch.d.inv.map((e) => e.item).filter((k) => !m.itens.some((q) => q.item.uid === k.uid)); return m.itens.length < BANCA_VAGAS && poe.length > 0 && <><h5 className="da-mochila">Da mochila</h5><div className="grid picker">{poe.map((k) => <Slot key={k.uid} it={k} onDown={() => (sfx.click(), setM({ ...m, itens: [...m.itens, { item: k, preco: 0 }] }))} tipNode={() => <Comparada game={game} hud={hud} it={k} from="loja" />} />)}</div></>; })()}
      <p className="dim">Abrir é de graça, e a cidade fica com só {Math.round(BANCA_IMPOSTO * 100)}% de cada venda. O leilão cobra {Math.round((LEILAO.imposto + LEILAO.taxa) * 100)}%, mas vende sem você. Só na cidade.</p>
      <Btn main disabled={!m.itens.length || m.itens.some((q) => !q.preco) || hud.gold < BANCA_TAXA} onClick={() => (game.pedeSocial({ t: "barraca.abre", nome: m.nome, itens: m.itens.map((q) => ({ uid: q.item.uid, preco: q.preco })) }), setM({ nome: m.nome, itens: [] }))}>Abrir a barraca</Btn>
    </Win>
  );
}
export function BarracaDele({ game, hud, id, close }: P & { id: string; close: () => void }) {
  const b = game.social.C.bancas.get(id), dono = game.social.C.contas.get(id)?.f, [n, setN] = useState<Record<string, number>>({});
  useEffect(() => { if (!b) close(); }, [b, close]);
  if (!b || !dono) return null;
  return (
    <Win id="barraca-dele" title={b.nome} onClose={close} z={12}>
      <p className="dim">Barraca de {dono.nome}</p>
      <ul className="shop">{b.itens.map((q) => { const k = Math.min(q.item.qty, n[q.item.uid] ?? 1); return (
        <li key={q.item.uid} {...tipFor(() => <Comparada game={game} hud={hud} it={q.item} from="loja" price={q.preco} />)}><Slot it={q.item} /><span><b className="peca" style={{ color: corItem(q.item) }}>{nomeItem(q.item)}</b><Coins n={q.preco * k} /></span>
          {q.item.qty > 1 && <input className="preco" type="number" min={1} max={q.item.qty} aria-label="Quantos" value={k} onKeyDown={(e) => e.stopPropagation()} onChange={(e) => setN({ ...n, [q.item.uid]: Math.max(1, Math.min(q.item.qty, Math.floor(+e.target.value) || 1)) })} />}
          <Btn small main disabled={hud.gold < q.preco * k} onClick={() => game.pedeSocial({ t: "barraca.compra", dono: id, uid: q.item.uid, qtd: k })}>Comprar</Btn></li>
      ); })}</ul>
      <footer className="foot"><Coins n={hud.gold} /></footer>
    </Win>
  );
}

// ------------------------------------------------------------------ inspecionar
// inspecionar: o boneco dele vestido, cada peça no lugar, e a ficha da que estiver escolhida ao lado (no toque não há mouse pra passar por cima)
const ESQ: EquipSlot[] = ["head", "shoulders", "chest", "hands"], DIR: EquipSlot[] = ["weapon", "offhand", "legs", "feet"], JOIAS: EquipSlot[] = ["back", "neck", "ear1", "ear2", "wrist1", "ring1", "ring2", "ring3", "ring4", "wrist2"];
export function Inspecao({ game, hud, id, close }: P & { id: string; close: () => void }) {
  const f = game.social.C.contas.get(id)?.f, gu = game.social.brasaoDe(id), tela = useRef<HTMLCanvasElement>(null), yaw = useRef(0.35);
  const [vendo, setVendo] = useState<EquipSlot | null>(null), roupa = f ? Object.entries(f.equip).map(([k, i]) => k + i?.tpl + i?.refine).join() : "";
  useEffect(() => { if (f) game.doll.veste(trajeDe(f), f.equip); }, [game, id, roupa]);
  useEffect(() => {
    let raf = 0, last = 0; const ritmo = new Ritmo(40);
    const passo = (t: number) => { raf = requestAnimationFrame(passo); if (!tela.current || !ritmo.vez(t, last)) return; const dt = Math.min(0.08, (t - last) / 1000); ritmo.mede(() => game.doll.drawVisita(tela.current!, yaw.current, dt)); last = t; };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [game]);
  if (!f) return null;
  const gira = (e: PE) => { const x0 = e.clientX, y0 = yaw.current, move = (q: PointerEvent) => (yaw.current = y0 + (q.clientX - x0) * 0.014), up = () => (window.removeEventListener("pointermove", move), window.removeEventListener("pointerup", up)); window.addEventListener("pointermove", move), window.addEventListener("pointerup", up); };
  const casa = (k: EquipSlot) => { const it = f.equip[k]; return <Slot key={k} it={it} sel={vendo === k} hint={<small>{SLOT_NAME[k]}</small>} onDown={it ? () => (sfx.click(), setVendo(vendo === k ? null : k)) : undefined} tipNode={it ? () => <Comparada game={game} hud={hud} it={it} from="loja" /> : undefined} />; };
  const it = vendo && f.equip[vendo];
  return (
    <Win id="inspecao" title={f.nome} onClose={close} z={12} className={it ? "com-ficha" : ""}>
      <div className="insp-j">
        <div className="insp-corpo">
          <div className="insp">{gu && <Brasao b={gu.brasao} size={38} label={gu.nome} />}<div><h4>{nomeClasse(f.cls, f.ap)}, nível {f.nv}</h4><small>{gu ? gu.nome : "Sem guilda"} · {f.lugar}</small></div></div>
          <div className="doll">
            <div className="col">{ESQ.map(casa)}</div>
            <canvas ref={tela} onPointerDown={gira} aria-label={`${f.nome}: arraste pra girar`} />
            <div className="col">{DIR.map(casa)}</div>
          </div>
          <div className="accs">{JOIAS.map(casa)}</div>
          <p className="insp-vida"><PapelIcone p={f.papel} />{PAPEL[f.papel]}{f.mpMax > 1 && <> · Vida <b>{mil(f.hpMax)}</b></>}{f.mpMax > 1 && f.cls !== "guerreiro" && <> · Mana <b>{mil(f.mpMax)}</b></>}</p>
          {!it && <p className="dim">Passe o mouse ou toque numa peça pra ver a ficha dela.</p>}
        </div>
        {it && <aside><ItemInfo game={game} hud={hud} it={it} from="obra" /></aside>}
      </div>
    </Win>
  );
}


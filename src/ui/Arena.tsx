import { useEffect, useState, type CSSProperties } from "react";
import { sfx } from "@/game/audio";
import type { Game, Hud } from "@/game/Game";
import { ARENA, LIGAS, MODOS_ARENA, PREMIOS_ARENA, nomeTemporada, type ArenaVista, type ModoArena } from "@/sim/social/arena";
import { Btn, Icon, tipFor } from "./kit";
import capa from "../assets/masmorras/patio.webp";

// ARENA DE PVP (ARENA-PVP.md): a janela (jogar, ranking, prêmios, histórico), a chamada, a plaquinha de quem espera e o placar de dentro do pátio.
type P = { game: Game; hud: Hud };
const relogio = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const useSegundo = (liga: boolean) => { const [, bate] = useState(0); useEffect(() => { if (!liga) return; const t = setInterval(() => bate((n) => n + 1), 500); return () => clearInterval(t); }, [liga]); };
const NOME: Record<ModoArena, string> = { "1v1": "1 contra 1", "2v2": "2 contra 2" };
type Aba = "jogar" | "ranking" | "premios" | "historia";
// o brasão da liga: escudo com a cor dela, e uma lasca a mais a cada degrau
function Liga({ n, k = 44 }: { n: number; k?: number }) {
  const l = LIGAS[n];
  return (
    <svg className="liga" viewBox="0 0 48 52" width={k} height={(k * 52) / 48} role="img" aria-label={`Liga ${l.nome}`} style={{ "--c": l.cor } as CSSProperties}>
      <path d="M24 2 44 8v19c0 12-9 19-20 23C13 46 4 39 4 27V8z" fill="#140d08" stroke="#000" strokeWidth="2" /><path d="M24 5.5 41 10.6V27c0 10-7.5 16-17 19.6C14.5 43 7 37 7 27V10.6z" fill="var(--c)" /><path d="M24 5.5 41 10.6V27c0 10-7.5 16-17 19.6z" fill="#0000002e" />
      <g stroke="#1a100a" strokeWidth="3.4" strokeLinecap="round"><path d="M15 14 33 35M33 14 15 35" /><path d="M13 30l7 7M35 30l-7 7" strokeWidth="2.6" /></g>
      {Array.from({ length: n }, (_, i) => <path key={i} d="M0-4 1.3-1.3 4 0 1.3 1.3 0 4-1.3 1.3-4 0-1.3-1.3z" fill="#fff8e0" stroke="#1a100a" strokeWidth="0.8" transform={`translate(${24 + (i - (n - 1) / 2) * 7.5} 42.5)`} />)}
    </svg>
  );
}

export function Arena({ game, hud }: P) {
  const aqui = hud.social.arena, v = game.social.arena, [aba, setAba] = useState<Aba>("jogar"), [modo, setModo] = useState<ModoArena>(aqui?.fila?.modo ?? "1v1");
  useEffect(() => { game.pedeSocial({ t: "arena.ve" }); const t = setInterval(() => game.pedeSocial({ t: "arena.ve" }), 15000); return () => clearInterval(t); }, [game]);
  useSegundo(!!aqui?.fila || !!aqui?.castigo);
  if (!game.social.rede) return <p className="vazio">A arena é entre jogadores, e só existe no mundo online.</p>;
  if (!aqui) return <p className="vazio">O servidor ainda está na versão anterior. Espere a atualização terminar.</p>;
  if (!v) return <p className="vazio">Abrindo o livro da arena…</p>;
  const eu = v.eu[modo], liga = LIGAS[eu.liga], prox = LIGAS[eu.liga + 1], baixo = hud.level < ARENA.nv, g = hud.social.grupo, dupla = modo === "2v2" && g?.membros.length === 2 ? g.membros.find((m) => m.id !== hud.social.eu.id) : null;
  const cast = aqui.castigo ? Math.max(0, Math.ceil((aqui.castigo - Date.now()) / 1000)) : 0, espera = aqui.fila ? Math.max(0, (Date.now() - aqui.fila.desde) / 1000) : 0;
  const entra = (d?: boolean) => game.pedeSocial({ t: "arena.entra", modo, ...(d && { dupla: true }) });
  return (
    <div className="arena">
      <nav className="tabs">{([["jogar", "Jogar"], ["ranking", "Ranking"], ["premios", "Prêmios"], ["historia", "Histórico"]] as [Aba, string][]).map(([k, t]) => <button key={k} className={aba === k ? "on" : ""} aria-pressed={aba === k} onClick={() => (sfx.click(), setAba(k))}>{t}</button>)}
        <span className="ar-marcas" {...tipFor(() => <><h5>Marcas da Arena</h5><p>{ARENA.marcas[1]} por vitória e {ARENA.marcas[0]} por derrota, até {ARENA.marcasDia} por dia. Hoje: {v.hoje}.</p></>)}><Marca />{v.marcas}</span></nav>
      {aba !== "premios" && aba !== "historia" && <div className="ar-modos" role="radiogroup" aria-label="Modo">{MODOS_ARENA.map((m) => <button key={m} role="radio" aria-checked={modo === m} className={modo === m ? "on" : ""} disabled={aba === "jogar" && !!aqui.fila} onClick={() => (sfx.click(), setModo(m))}>{NOME[m]}</button>)}</div>}
      <div className="ar-corpo">
        {aba === "jogar" && (
          <>
            <header className="ar-capa" style={{ backgroundImage: `url(${capa})` }}>
              <Liga n={eu.liga} k={78} />
              <div><h4 style={{ color: liga.cor }}>Liga {liga.nome}</h4><p><b>{eu.p.toLocaleString("pt-BR")}</b> pontos{eu.lugar ? `, ${eu.lugar}º lugar` : ""}</p>
                {prox && <span className="ar-barra" aria-label={`Faltam ${Math.max(0, prox.de - eu.p)} pontos pra Liga ${prox.nome}`}><i style={{ transform: `scaleX(${Math.min(1, Math.max(0, (eu.p - Math.max(900, liga.de)) / (prox.de - Math.max(900, liga.de))))})`, background: liga.cor }} /></span>}
                <small>{prox ? eu.p >= prox.de ? "A Lenda é dos 10 primeiros" : `Faltam ${prox.de - eu.p} pra Liga ${prox.nome}` : "Não há liga acima desta"}</small></div>
              <dl><div><dt>Vitórias</dt><dd>{eu.v}</dd></div><div><dt>Derrotas</dt><dd>{eu.d}</dd></div><div><dt>Melhor</dt><dd>{eu.alto.toLocaleString("pt-BR")}</dd></div></dl>
            </header>
            <ul className="ar-regras"><li>Melhor de três rodadas, de até 2 minutos.</li><li>{ARENA.dif >= 50 ? "Por enquanto, qualquer nível luta com qualquer nível." : `Até ${ARENA.dif} níveis de diferença.`}</li><li>Ninguém perde nada ao cair, e no fim você volta pro lugar onde estava.</li><li>O reforço conta só até +6. Comida e tônico não valem.</li></ul>
            <footer className="pf-acao">
              {hud.arena ? <p><b>Você está no pátio.</b> Boa luta!</p> : aqui.chamada ? <p><b>Adversário encontrado.</b> Responda no meio da tela.</p> : aqui.fila ? (
                <><strong className="pf-tempo">{relogio(espera)}</strong><p><b>Procurando luta, {NOME[aqui.fila.modo]}</b>Pode fechar esta janela e continuar jogando. {aqui.fila.gente > aqui.fila.junto ? `${aqui.fila.gente} na fila.` : "Por enquanto, só você na fila."}</p><Btn onClick={() => game.pedeSocial({ t: "arena.sai" })}>Sair da fila</Btn></>
              ) : baixo ? <p className="falta">A arena abre no nível {ARENA.nv}.</p> : cast > 0 ? <p className="falta">Você recusou uma luta há pouco. Dá pra entrar de novo em {relogio(cast)}.</p> : (
                <><p>{modo === "1v1" ? <><b>Você contra outra pessoa</b>A fila procura quem tem pontos parecidos com os seus.</> : dupla ? <><b>Com {dupla.nome}</b>Ou entre sozinho, e a fila acha uma dupla pra você.</> : <><b>Entre sozinho ou em dupla</b>Pra escolher a dupla, faça um grupo só de vocês dois.</>}</p>
                  {dupla && <Btn onClick={() => entra()}>Sozinho</Btn>}<Btn main onClick={() => entra(!!dupla)}>{dupla ? "Entrar em dupla" : "Procurar luta"}</Btn></>
              )}
            </footer>
          </>
        )}
        {aba === "ranking" && <Tabela v={v} modo={modo} eu={hud.social.eu.id} />}
        {aba === "premios" && <Premios game={game} v={v} />}
        {aba === "historia" && (v.historia.length ? <ul className="ar-hist">{v.historia.map((l, i) => <li key={i} className={l.venceu === null ? "" : l.venceu ? "v" : "d"}><b>{l.venceu === null ? "Empate" : l.venceu ? "Vitória" : "Derrota"}</b><span>{l.com.join(" e ")}<small>{NOME[l.modo]}, {l.placar[0]} a {l.placar[1]}</small></span><em>{l.dp > 0 ? `+${l.dp}` : l.dp < 0 ? `−${-l.dp}` : "0"}</em><time>{new Date(l.quando).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</time></li>)}</ul> : <p className="vazio">As suas últimas lutas aparecem aqui.</p>)}
      </div>
      <p className="ar-temp">Temporada de {nomeTemporada(v.temporada)}. Acaba em {v.vira > 2 * 864e5 ? `${Math.floor(v.vira / 864e5)} dias` : `${Math.max(1, Math.ceil(v.vira / 36e5))} horas`}.</p>
    </div>
  );
}
const Marca = () => <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="10" cy="10" r="8.5" fill="#b8402c" stroke="#3a120a" strokeWidth="1.6" /><path d="M6 6l8 8M14 6l-8 8" stroke="#ffe6a8" strokeWidth="2.2" strokeLinecap="round" /></svg>;
function Tabela({ v, modo, eu }: { v: ArenaVista; modo: ModoArena; eu: string }) {
  const l = v.topo[modo];
  if (!l.length) return <p className="vazio">Ninguém lutou nesta temporada ainda. O primeiro lugar está vago.</p>;
  return (
    <table className="ar-tab"><thead><tr><th>Lugar</th><th>Liga</th><th>Nome</th><th>Vitórias</th><th>Derrotas</th><th>Pontos</th></tr></thead>
      <tbody>{l.map((q, i) => <tr key={q.id} className={q.id === eu ? "eu" : ""}><td>{i + 1}º</td><td><Liga n={q.liga} k={26} /></td><td><span className="quem"><Icon of="classes" id={q.cls} /><b>{q.nome}</b><small>nível {q.nv}</small></span></td><td>{q.v}</td><td>{q.d}</td><td><b>{q.p.toLocaleString("pt-BR")}</b></td></tr>)}</tbody></table>
  );
}
function Premios({ game, v }: { game: Game; v: ArenaVista }) {
  const liga = Math.max(...MODOS_ARENA.map((m) => v.eu[m].liga));
  return (
    <>
      <p className="ar-fala">Nada daqui deixa mais forte: é pra mostrar quem você é. O título escolhido aparece junto do seu nome, e se troca em Conquistas, aba Títulos.</p>
      <ul className="ar-premios">{PREMIOS_ARENA.map((q) => { const tem = v.tem.includes(q.id), trava = (q.liga ?? 0) > liga; return (
        <li key={q.id} className={tem ? "tem" : ""}><Liga n={q.liga ?? 0} k={40} /><span><b>{q.nome}</b><small>Título{q.liga ? `, pede a Liga ${LIGAS[q.liga].nome}` : ""}</small></span>{tem ? <em>É seu</em> : <Btn small main={!trava && v.marcas >= q.custa} disabled={trava || v.marcas < q.custa} onClick={() => game.pedeSocial({ t: "arena.compra", id: q.id })}><Marca /> {q.custa}</Btn>}</li>
      ); })}</ul>
      <h5>No fim da temporada</h5><p className="ar-fala">Quem terminar na Prata ou acima ganha o título da sua liga, pra sempre. Depois, os pontos de todo mundo voltam metade do caminho até {ARENA.inicio.toLocaleString("pt-BR")}.</p>
    </>
  );
}
export function ChamadaArena({ game, hud }: P) {
  const c = hud.social.arena?.chamada;
  useSegundo(!!c);
  if (!c) return null;
  const s = Math.max(0, Math.ceil((c.ate - Date.now()) / 1000));
  return (
    <div className="chamada arena-c" role="alertdialog" aria-label="Luta encontrada">
      <h4>Luta encontrada</h4><p>Arena, {NOME[c.modo]}</p>
      <span className="quem">{Array.from({ length: c.de }, (_, i) => <i key={i} className={i < c.sim ? "sim" : ""}><Marca /></i>)}</span>
      {c.respondi ? <p className="dim">Esperando os outros. {s} s</p> : <span className="linha"><Btn main onClick={() => game.pedeSocial({ t: "arena.responde", sim: true })}>Lutar</Btn><Btn onClick={() => game.pedeSocial({ t: "arena.responde", sim: false })}>Agora não</Btn></span>}
      <i className="tempo"><u style={{ transform: `scaleX(${Math.min(1, s / c.total)})` }} /></i>
    </div>
  );
}
export function NaFilaArena({ hud, abre }: { hud: Hud; abre: () => void }) {
  const f = hud.social.arena?.fila;
  useSegundo(!!f);
  return f ? <button className={`nafila arena-f${hud.social.fila ? " dois" : ""}`} onClick={abre}>Procurando luta <b>{relogio(Math.max(0, (Date.now() - f.desde) / 1000))}</b></button> : null;
}
// lá dentro: os dois lados, as rodadas e o tempo
export function PlacarArena({ game, hud }: P) {
  const a = hud.arena, [sai, setSai] = useState(false);
  if (!a) return null;
  const lado = (l: typeof a.nos, c: string) => <ul className={c}>{l.map((q) => <li key={q.id} className={q.caiu ? "caiu" : ""}><Icon of="classes" id={q.cls} label="" /><span><b>{q.nome}</b><i><u style={{ transform: `scaleX(${q.hp / 100})` }} /></i></span></li>)}</ul>;
  const bolas = (n: number) => <span className="bolas" aria-label={`${n} rodadas`}>{[0, 1].map((i) => <i key={i} className={i < n ? "on" : ""} />)}</span>;
  return (
    <div className="placar-a">
      {lado(a.nos, "nos")}
      <div className="meio">{bolas(a.placar[0])}<strong className={a.fase === "luta" && a.resta < 15 ? "fim" : ""}>{a.fase === "luta" ? relogio(a.resta) : a.fase === "conta" ? Math.max(1, Math.ceil(a.resta)) : a.fase === "fim" ? "Fim" : "…"}</strong>{bolas(a.placar[1])}<small>{a.fase === "fim" ? "Você já volta pra onde estava" : `Rodada ${a.rodada}`}</small></div>
      {lado(a.eles, "eles")}
      {hud.dead && a.fase !== "fim" && <p className="espera">{a.nos.some((q) => !q.caiu) ? "Você caiu. A sua dupla ainda está de pé." : "Você caiu. Na próxima rodada você volta inteiro."}</p>}
      {a.fase !== "fim" && (sai ? <span className="sair">Conta como derrota. <button onClick={() => (setSai(false), game.pedeSocial({ t: "arena.desiste" }))}>Desistir mesmo</button><button onClick={() => setSai(false)}>Ficar</button></span> : <button className="sair" onClick={() => setSai(true)}>Desistir</button>)}
    </div>
  );
}

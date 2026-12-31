import { useEffect, useState } from "react";
import { sfx } from "@/game/audio";
import type { Game, Hud } from "@/game/Game";
import { hoje } from "@/sim/character";
import { FLOORS } from "@/sim/data/caves";
import { ESPECIAIS, especial } from "@/sim/data/especiais";
import { GRUPO_MIN } from "@/sim/data/grupo";
import { MONSTERS } from "@/sim/data/monsters";
import { GRUPO_MAX, PAPEL } from "@/sim/social/regras";
import type { Ficha, Papel } from "@/sim/social/tipos";
import { Btn, Face, rostoDe, tipFor } from "./kit";
import { Campo, PapelIcone, Rosto } from "./Social";

// MASMORRAS DE GRUPO (MASMORRAS-GRUPO.md): a janela de achar grupo, separada de Social; a chamada quando o grupo fecha; e a plaquinha de quem está esperando.
type P = { game: Game; hud: Hud };
const relogio = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
// quem conta o tempo é a tela: a visão do servidor só chega quando algo muda
const useSegundo = (liga: boolean) => { const [, bate] = useState(0); useEffect(() => { if (!liga) return; const t = setInterval(() => bate((n) => n + 1), 1000); return () => clearInterval(t); }, [liga]); };
const CAPAS = import.meta.glob<string>("../assets/masmorras/*.webp", { eager: true, import: "default" });
const PAPEIS = Object.keys(PAPEL) as Papel[], FAZ: Record<Papel, string> = { tanque: "Vai na frente e segura os inimigos", suporte: "Cura e fortalece o grupo", atacante: "Derruba os inimigos" };
// chefes na ordem da masmorra, do primeiro andar ao último
const andaresDe = (nome: string) => FLOORS.filter((f) => f.name === nome);
const chefesDe = (nome: string) => andaresDe(nome).flatMap((f) => (f.povo ?? f.zones).flatMap((z) => (z.mix ? z.mix.map(([id]) => id) : [z.monster]).map((id) => MONSTERS[id])).filter((m) => m?.boss));
const falta = (l: Pick<Ficha, "papel">[]) => (["tanque", "suporte"] as const).filter((p) => !l.some((m) => m.papel === p));

export function Masmorras({ game, hud }: P) {
  const { fila, dentro, chamada, grupo, eu } = hud.social, lidero = !grupo || grupo.lider === eu.id;
  const [vendo, setVendo] = useState(() => fila?.quais[0] ?? [...ESPECIAIS].reverse().find((q) => q.nv <= hud.level)?.id ?? ESPECIAIS[0].id), [mais, setMais] = useState<string[]>([]);
  useSegundo(!!fila);
  if (!game.social.rede || fila === undefined) return <p className="vazio">{game.social.rede ? "O servidor ainda está na versão anterior. Espere a atualização terminar." : "As masmorras de grupo só existem no mundo online."}</p>;
  const e = especial(vendo) ?? ESPECIAIS[0], capa = CAPAS[`../assets/masmorras/${e.id}.webp`], gente: Ficha[] = grupo?.membros ?? [eu], semPapel = falta(gente);
  const baixo = gente.find((m) => m.nv < e.nv), quais = [e.id, ...mais.filter((q) => q !== e.id && gente.every((m) => m.nv >= especial(q)!.nv))], pronto = gente.length >= GRUPO_MIN;
  const ganhou = game.ch.d.dia?.[`fim:${e.nome}`] === hoje(), espera = fila ? Math.max(0, (Date.now() - fila.desde) / 1000) : 0, preso = !!fila || !!chamada || !!dentro;
  const vai = (completa?: boolean) => game.pedeSocial({ t: "fila.entra", quais, ...(completa ? { completa } : {}) });
  return (
    <div className="pf">
      {ESPECIAIS.length > 1 && (
        <ul className="pf-lista">
          {ESPECIAIS.map((q) => { const pode = hud.level >= q.nv, junto = fila ? fila.quais.includes(q.id) : quais.includes(q.id); return (
            <li key={q.id} className={`${q.id === e.id ? "on" : ""}${pode ? "" : " fecha"}`}>
              <button type="button" aria-pressed={q.id === e.id} onClick={() => (sfx.click(), setVendo(q.id))} style={{ backgroundImage: `linear-gradient(90deg, #100b08f0, #100b0850), url(${CAPAS[`../assets/masmorras/${q.id}.webp`]})` }}><b>{q.nome}</b><small>{pode ? `Nível ${q.nv}` : `Abre no nível ${q.nv}`}</small></button>
              {pode && q.id !== e.id && !preso && lidero && <label {...tipFor(() => <h5>Procurar esta também</h5>)}><input type="checkbox" checked={junto} aria-label={`Procurar ${q.nome} também`} onChange={() => (sfx.click(), setMais(mais.includes(q.id) ? mais.filter((k) => k !== q.id) : [...mais, q.id]))} /></label>}
            </li>
          ); })}
        </ul>
      )}
      <section className="pf-ficha">
        <header className="pf-capa" style={capa ? { backgroundImage: `url(${capa})` } : undefined}>
          <div><h4>{e.nome}</h4><p>{e.frase}</p></div>
          <ul><li>Nível {e.nv}</li><li>{GRUPO_MIN} a {GRUPO_MAX} pessoas</li><li>{andaresDe(e.nome).length} andares</li><li className={ganhou ? "feito" : "premio"} {...tipFor(() => <><h5>Prêmio do dia</h5><p>A primeira vitória do dia dá a cada um uma peça da própria classe, rara ou melhor.</p></>)}>{ganhou ? "Prêmio de hoje já ganho" : "Prêmio do dia esperando"}</li></ul>
        </header>
        <div className="pf-meio">
          <div className="pf-chefes"><h5>Chefes</h5><ul>{chefesDe(e.nome).map((m) => <li key={m.id}><Face id={rostoDe(m)} /><span><b>{m.name}</b><small>Nível {m.levels[1]}</small></span></li>)}</ul></div>
          <div className="pf-papeis" role="radiogroup" aria-label="Seu papel"><h5>Seu papel</h5>
            {PAPEIS.map((p) => <button key={p} type="button" role="radio" aria-checked={eu.papel === p} className={`${p}${eu.papel === p ? " on" : ""}`} disabled={preso} onClick={() => (sfx.click(), game.pedeSocial({ t: "grupo.papel", papel: p }))}><PapelIcone p={p} /><span><b>{PAPEL[p]}</b><small>{FAZ[p]}</small></span></button>)}
          </div>
        </div>
        <div className="pf-grupo">
          <h5>{grupo ? `Seu grupo, ${gente.length} de ${GRUPO_MAX}` : "Você, e quem a busca encontrar"}</h5>
          <ul>
            {gente.map((m) => <li key={m.id} className={m.nv < e.nv ? "baixo" : ""}><Rosto f={m} /><b>{m.nome}</b><small className={m.papel}><PapelIcone p={m.papel} />{PAPEL[m.papel]}</small></li>)}
            {Array.from({ length: GRUPO_MAX - gente.length }, (_, i) => { const p = semPapel[i]; return <li key={i} className={`vaga${p ? " falta" : ""}`}><span className="rosto"><PapelIcone p={p ?? "atacante"} /></span><b>{p ? `Falta ${PAPEL[p].toLowerCase()}` : "Vaga"}</b></li>; })}
          </ul>
        </div>
      </section>
      <footer className="pf-acao">
        {dentro ? (
          <><p><b>Você está em {dentro}.</b> Vençam a última sala, e o portal leva cada um de volta pra onde estava.</p><Sair onOk={() => game.pedeSocial({ t: "masmorra.sai" })} /></>
        ) : chamada ? <p><b>O grupo fechou.</b> Responda à chamada no meio da tela.</p> : fila ? (
          <>
            <strong className="pf-tempo">{relogio(espera)}</strong>
            <p><b>{fila.completa ? "Completando o grupo" : "Procurando grupo"}</b>{fila.quais.map((q) => especial(q)?.nome).join(", ")}. Pode continuar jogando.</p>
            <span className="pf-tem" aria-label="Quem está na fila">{PAPEIS.map((p) => <i key={p} className={`${p}${fila.tem[p] ? "" : " nada"}`} {...tipFor(() => <h5>{PAPEL[p]} na fila: {fila.tem[p]}</h5>)}><PapelIcone p={p} />{fila.tem[p]}</i>)}</span>
            {fila.completa && fila.junto >= GRUPO_MIN && lidero && <Btn main onClick={() => vai()}>Entrar agora</Btn>}
            <Btn onClick={() => game.pedeSocial({ t: "fila.sai" })}>Sair da fila</Btn>
          </>
        ) : !lidero ? <p>Quem lidera o grupo é que põe todo mundo na fila. A chamada aparece aqui pra você também.</p> : baixo ? <p className="falta">{baixo.id === eu.id ? `Esta masmorra abre no nível ${e.nv}.` : `${baixo.nome} ainda não tem o nível ${e.nv}.`}</p> : (
          <>
            {pronto ? <p className={semPapel.length ? "falta" : ""}>{semPapel.length ? <><b>Sem {semPapel.map((p) => PAPEL[p].toLowerCase()).join(" e sem ")}.</b> Dá pra entrar assim, mas os chefes foram feitos pra ter os dois.</> : <><b>Grupo pronto.</b> Entrem agora, ou esperem mais gente pra completar.</>}</p>
              : <p><b>{grupo ? "Procure quem falta" : "Entre sozinho ou chame amigos"}</b>Com {GRUPO_MIN} no grupo, a entrada é na hora.</p>}
            {!pronto && <Campo rotulo="Nome do jogador" botao="Convidar" onOk={(nome) => game.pedeSocial({ t: "grupo.convida", nome })} />}
            {pronto && gente.length < GRUPO_MAX && <Btn onClick={() => vai(true)}>Completar o grupo</Btn>}
            <Btn main onClick={() => vai()}>{pronto ? "Entrar agora" : "Procurar grupo"}</Btn>
          </>
        )}
      </footer>
    </div>
  );
}
function Sair({ onOk }: { onOk: () => void }) {
  const [q, setQ] = useState(false);
  return q ? <><Btn onClick={() => setQ(false)}>Ficar</Btn><Btn main onClick={onOk}>Sair, sem volta</Btn></> : <Btn onClick={() => setQ(true)}>Sair da masmorra</Btn>;
}
// o grupo fechou: todo mundo tem que dizer sim. Ninguém vê o nome dos outros antes, só o papel e quem já respondeu
export function Chamada({ game, hud }: P) {
  const c = hud.social.chamada;
  useSegundo(!!c);
  if (!c) return null;
  const s = Math.max(0, Math.ceil((c.ate - Date.now()) / 1000));
  return (
    <div className="chamada" role="alertdialog" aria-label="Grupo pronto">
      <h4>Grupo pronto</h4><p>{especial(c.qual)?.nome}</p>
      <span className="quem">{c.quem.map((q, i) => <i key={i} className={q.sim ? "sim" : ""}><PapelIcone p={q.papel} /></i>)}</span>
      {c.respondi ? <p className="dim">Esperando os outros. {s} s</p> : <span className="linha"><Btn main onClick={() => game.pedeSocial({ t: "fila.responde", sim: true })}>Entrar</Btn><Btn onClick={() => game.pedeSocial({ t: "fila.responde", sim: false })}>Agora não</Btn></span>}
      <i className="tempo"><u style={{ transform: `scaleX(${Math.min(1, s / c.total)})` }} /></i>
    </div>
  );
}
export function NaFila({ hud, abre }: { hud: Hud; abre: () => void }) {
  const f = hud.social.fila;
  useSegundo(!!f);
  return f ? <button className="nafila" onClick={abre}>Procurando grupo <b>{relogio(Math.max(0, (Date.now() - f.desde) / 1000))}</b></button> : null;
}

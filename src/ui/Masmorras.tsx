import { useEffect, useState } from "react";
import { sfx } from "@/game/audio";
import type { Game, Hud } from "@/game/Game";
import { ESPECIAIS, especial } from "@/sim/data/especiais";
import { GRUPO_MIN } from "@/sim/data/grupo";
import { PAPEL } from "@/sim/social/regras";
import type { Papel } from "@/sim/social/tipos";
import { Btn } from "./kit";
import { PapelIcone, Papeis, falta } from "./Social";

// MASMORRAS DE GRUPO (MASMORRAS-GRUPO.md): a fila própria delas, dentro de Social; a chamada quando o grupo fecha; e a plaquinha de quem está esperando.
type P = { game: Game; hud: Hud };
const relogio = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
// quem conta o tempo é a tela: a visão do servidor só chega quando algo muda
const useSegundo = (liga: boolean) => { const [, bate] = useState(0); useEffect(() => { if (!liga) return; const t = setInterval(() => bate((n) => n + 1), 1000); return () => clearInterval(t); }, [liga]); };

export function MasmorrasAba({ game, hud }: P) {
  const { fila, dentro, chamada, grupo, eu } = hud.social, lidero = !grupo || grupo.lider === eu.id, [quais, setQuais] = useState<string[]>(() => ESPECIAIS.filter((q) => q.nv <= hud.level).slice(-1).map((q) => q.id));
  useSegundo(!!fila);
  if (!game.social.rede || fila === undefined) return <section className="aba masmorras"><p className="vazio">{game.social.rede ? "O servidor ainda está na versão anterior. Espere a atualização terminar." : "As masmorras de grupo só existem no mundo online."}</p></section>;
  if (dentro) return (
    <section className="aba masmorras">
      <h4>Você está em {dentro}</h4>
      <p>Vençam a última sala, e o portal leva cada um de volta pra onde estava. Se o grupo inteiro cair, a masmorra fecha e todos voltam também.</p>
      <div className="linha"><Sair onOk={() => game.pedeSocial({ t: "masmorra.sai" })} /></div>
    </section>
  );
  const alguem = grupo?.membros.find((m) => quais.some((q) => m.nv < especial(q)!.nv)), espera = fila ? Math.max(0, (Date.now() - fila.desde) / 1000) : 0;
  return (
    <section className="aba masmorras">
      <div className="linha"><Papeis v={eu.papel} onPick={(papel) => game.pedeSocial({ t: "grupo.papel", papel })} /></div>
      <ul className="lugares">
        {ESPECIAIS.map((e) => { const pode = hud.level >= e.nv, on = fila ? fila.quais.includes(e.id) : quais.includes(e.id); return (
          <li key={e.id}>
            <button type="button" aria-pressed={on} className={on ? "on" : ""} disabled={!pode || !!fila || !!chamada || !lidero} onClick={() => (sfx.click(), setQuais(on ? quais.filter((q) => q !== e.id) : [...quais, e.id]))}>
              <b>{e.nome}</b><small>{pode ? `Nível ${e.nv}, de ${GRUPO_MIN} a 6 pessoas` : `Abre no nível ${e.nv}`}</small><span>{e.frase}</span>
            </button>
          </li>
        ); })}
      </ul>
      {chamada ? <div className="espera"><p>O grupo fechou. Responda à chamada.</p></div> : fila ? (
        <div className="espera">
          <p><b>{relogio(espera)}</b> na fila{fila.junto > 1 && `, com o seu grupo de ${fila.junto}`}</p>
          <span className="tem">{(Object.keys(PAPEL) as Papel[]).map((p) => <i key={p} className={fila.tem[p] ? "" : "nada"}><PapelIcone p={p} />{fila.tem[p]} {PAPEL[p].toLowerCase()}{fila.tem[p] !== 1 && "s"}</i>)}</span>
          <Btn small onClick={() => game.pedeSocial({ t: "fila.sai" })}>Sair da fila</Btn>
        </div>
      ) : (
        <div className="espera">
          {grupo && falta(grupo.membros) && <p className="falta">{falta(grupo.membros)}</p>}
          <Btn main disabled={!lidero || !quais.length || !!alguem} onClick={() => game.pedeSocial({ t: "fila.entra", quais })}>{grupo ? "Entrar com o grupo" : "Procurar grupo"}</Btn>
          {!lidero ? <p className="dim">Só o líder põe o grupo na fila.</p> : alguem ? <p className="dim">{alguem.nome} ainda não tem nível pra essa masmorra.</p> : null}
        </div>
      )}
      <p className="dim">Com 5 pessoas, tanque e suporte entre elas, o grupo fecha na hora. Depois de 1 minuto bastam 3, com tanque e suporte; depois de 3 minutos, quaisquer 3. Dá pra continuar jogando enquanto espera: quando terminar, você volta pra onde estava. A primeira vitória do dia dá a cada um uma peça da própria classe, rara ou melhor.</p>
      <p className="dim">Os chefes cobram equipamento do nível e atenção ao vermelho no chão. Lá dentro, a poção de vida demora mais pra voltar.</p>
    </section>
  );
}
function Sair({ onOk }: { onOk: () => void }) {
  const [q, setQ] = useState(false);
  return q ? <><p>Sair deixa o grupo com um a menos, e não dá pra voltar pra esta.</p><Btn small onClick={() => setQ(false)}>Ficar</Btn><Btn small main onClick={onOk}>Sair da masmorra</Btn></> : <Btn small onClick={() => setQ(true)}>Sair da masmorra</Btn>;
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

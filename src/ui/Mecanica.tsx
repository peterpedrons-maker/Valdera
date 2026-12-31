import { POSTURA, POSTURAS, COR_ELEMENTO, DESENHO, MECANICAS, NOME_ELEMENTO, type Elemento } from "@/sim/data/mecanicas";
import type { Game, Hud } from "@/game/Game";
import { Bar, hideTip, tipFor } from "./kit";

// O medidor da mecânica da classe, discreto: barra fina ou losangos embaixo da vida, no quadro do personagem. O que mora no inimigo (brechas do
// Ladino, elementos do Mago) aparece embaixo da vida dele. Nada solto no meio da tela.
export const Elem = ({ e }: { e: Elemento }) => <svg className="elem" viewBox="0 0 24 24" style={{ color: COR_ELEMENTO[e] }} fill="currentColor" role="img" aria-label={`Marca de ${NOME_ELEMENTO[e]}`} dangerouslySetInnerHTML={{ __html: DESENHO[e] }} />;

const dica = (cls: Hud["classe"]) => tipFor(() => <><h5>{MECANICAS[cls].nome}</h5><p>{MECANICAS[cls].desc}</p></>);
/** Cinco losangos que acendem. */
export const Losangos = ({ cls, n }: { cls: Hud["classe"]; n: number }) => (
  <div className={`brechas de-${cls}${n >= 5 ? " cheia" : ""}`} role="meter" aria-label={MECANICAS[cls].nome} aria-valuemin={0} aria-valuemax={5} aria-valuenow={n} {...dica(cls)}>
    {[0, 1, 2, 3, 4].map((i) => <i key={i} className={i < n ? "on" : ""} />)}
  </div>
);
/** No lugar da mana: o Ímpeto do Guerreiro. */
export const Impeto = ({ hud }: { hud: Hud }) => <div className={`tanque${hud.mp >= hud.mpMax ? " cheia" : ""}`} {...tipFor(() => <><h5>Ímpeto</h5><p>O Guerreiro não usa mana. Cada inimigo que você acerta enche a barra, e os golpes fortes gastam dela.</p></>)}><Bar kind="imp" now={hud.mp} max={hud.mpMax}><em>Ímpeto</em> {hud.mp}</Bar></div>;
/** Guerreiro: as três posturas, com a de agora acesa. Tecla X passa pra próxima. */
export const Posturas = ({ game, hud }: { game: Game; hud: Hud }) => (
  <div className="posturas" role="radiogroup" aria-label="Postura de luta">
    {POSTURAS.map((p) => { const q = POSTURA[p], on = hud.mec?.postura === p; return (
      <button key={p} role="radio" aria-checked={on} aria-label={q.nome} className={on ? "on" : ""} style={{ "--c": q.cor } as React.CSSProperties} onClick={() => (hideTip(), game.postura(p))} {...tipFor(() => <><h5>{q.nome}</h5><p>{q.desc}</p><p className="dim">{on ? "É a sua postura agora." : "Clique pra lutar assim."} A tecla X passa pra próxima.</p></>)}>
        <svg viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: q.desenho }} />
      </button>); })}
    <span>{hud.mec?.postura && POSTURA[hud.mec.postura].nome.replace("Postura ", "")}</span>
  </div>
);
export function Medidor({ hud }: { hud: Hud }) {
  const m = hud.mec;
  if (m?.cls === "barbaro") return <div className={`tanque${m.cheia ? " cheia" : ""}`} {...dica("barbaro")}><Bar kind="furia" now={m.n} max={100}><em>Fúria</em> {Math.round(m.n)}</Bar></div>;
  if (m?.cls === "paladino" || m?.cls === "cacador") return <Losangos cls={m.cls} n={m.n} />;
  return null;
}

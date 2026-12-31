import { COR_ELEMENTO, DESENHO, MECANICAS, NOME_ELEMENTO, type Elemento } from "@/sim/data/mecanicas";
import type { Hud } from "@/game/Game";
import { Bar, tipFor } from "./kit";

// O medidor da mecânica da classe, discreto: barra fina ou losangos embaixo da vida, no quadro do personagem. O que mora no inimigo (brechas do
// Ladino, elementos do Mago) aparece embaixo da vida dele. Nada solto no meio da tela.
export const Elem = ({ e }: { e: Elemento }) => <svg className="elem" viewBox="0 0 24 24" style={{ color: COR_ELEMENTO[e] }} fill="currentColor" role="img" aria-label={`Marca de ${NOME_ELEMENTO[e]}`} dangerouslySetInnerHTML={{ __html: DESENHO[e] }} />;

const dica = (cls: Hud["classe"]) => tipFor(() => <><h5>{MECANICAS[cls].nome}</h5><p>{MECANICAS[cls].desc}</p></>);
/** Cinco losangos que acendem. `luz`: quantos ainda brilham depois de gastos (a Graça, esperando o golpe). */
export const Losangos = ({ cls, n, luz = 0 }: { cls: Hud["classe"]; n: number; luz?: number }) => (
  <div className={`brechas de-${cls}${n >= 5 ? " cheia" : ""}`} role="meter" aria-label={MECANICAS[cls].nome} aria-valuemin={0} aria-valuemax={5} aria-valuenow={n} {...dica(cls)}>
    {[0, 1, 2, 3, 4].map((i) => <i key={i} className={i < n ? "on" : i < luz ? "luz" : ""} />)}
  </div>
);
/** No lugar da mana: o Ímpeto do Guerreiro. */
export const Impeto = ({ hud }: { hud: Hud }) => <div className={`tanque${hud.mp >= hud.mpMax ? " cheia" : ""}`} {...dica("guerreiro")}><Bar kind="imp" now={hud.mp} max={hud.mpMax}><em>Ímpeto</em> {hud.mp}</Bar></div>;
export function Medidor({ hud }: { hud: Hud }) {
  const m = hud.mec;
  if (m?.cls === "barbaro") return <div className={`tanque${m.cheia ? " cheia" : ""}`} {...dica("barbaro")}><Bar kind="furia" now={m.n} max={100}><em>Fúria</em> {Math.round(m.n)}</Bar></div>;
  if (m?.cls === "paladino" || m?.cls === "clerigo" || m?.cls === "cacador") return <Losangos cls={m.cls} n={m.n} luz={m.bencao} />;
  return null;
}

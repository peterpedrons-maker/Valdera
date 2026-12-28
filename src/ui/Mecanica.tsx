import type { ReactNode } from "react";
import { COR_ELEMENTO, DESENHO, MECANICAS, NOME_ELEMENTO, type Elemento } from "@/sim/data/mecanicas";
import type { Hud } from "@/game/Game";
import { tipFor } from "./kit";

// O medidor da mecânica da classe, em cima dos atalhos. Cada uma tem o seu desenho: a lâmina que acende, os escudos, as flechas, o chifre de
// sangue, as velas da Graça. As do Ladino (brechas) e do Mago (elementos) moram no alvo.
export const Elem = ({ e }: { e: Elemento }) => <svg className="elem" viewBox="0 0 24 24" style={{ color: COR_ELEMENTO[e] }} fill="currentColor" role="img" aria-label={`Marca de ${NOME_ELEMENTO[e]}`} dangerouslySetInnerHTML={{ __html: DESENHO[e] }} />;

// uma forma só, que se enche da esquerda pra direita
function Cheia({ id, d, k, w, h, cores, fora }: { id: string; d: string; k: number; w: number; h: number; cores: [string, string]; fora?: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${w} ${h}`} aria-hidden>
      <defs>
        <clipPath id={`mc-${id}`}><rect x="0" y="0" width={w * k} height={h} /></clipPath>
        <linearGradient id={`mg-${id}`}><stop stopColor={cores[0]} /><stop offset="1" stopColor={cores[1]} /></linearGradient>
      </defs>
      <path d={d} className="fundo" />
      <path d={d} fill={`url(#mg-${id})`} clipPath={`url(#mc-${id})`} />
      <path d={d} className="borda" />
      {fora}
    </svg>
  );
}
const LAMINA = "M34 9H196L214 15 196 21H34z", CHIFRE = "M4 7C60 2 150 1 214 13 160 25 70 27 6 23 1 18 1 12 4 7z";
const PECA = { paladino: "M12 2 21 5v7c0 5-4 8.5-9 10.500C7 20.5 3 17 3 12V5z", cacador: "M12 1 18.5 10H14.5V18L18 22.5H6L9.5 18V10H5.5z" };

export function Medidor({ hud }: { hud: Hud }) {
  const m = hud.mec;
  if (!m) return null;
  const M = MECANICAS[m.cls], k = Math.min(1, m.n / M.max), dica = tipFor(() => <><h5>{M.nome}</h5><p>{M.desc}</p></>);
  return (
    <div className={`mec mec-${m.cls}${m.cheia ? " cheia" : ""}`} role="meter" aria-label={M.nome} aria-valuemin={0} aria-valuemax={M.max} aria-valuenow={Math.round(m.n)} {...dica}>
      {m.cls === "guerreiro" && <Cheia id="g" d={LAMINA} k={k} w={220} h={30} cores={["#a83a10", "#ffd070"]} fora={<><path d="M26 3h8v24h-8z" className="cabo" /><path d="M8 12h18v6H8z" className="cabo" /><circle cx="6" cy="15" r="5" className="cabo" /></>} />}
      {m.cls === "barbaro" && <Cheia id="b" d={CHIFRE} k={k} w={220} h={30} cores={["#7a0c0c", k > 0.7 ? "#ff8a3a" : "#e02a1a"]} fora={<path d="M4 6v18M40 3.500v22.500M46 3.200v23" className="aro" />} />}
      {(m.cls === "paladino" || m.cls === "cacador") && [0, 1, 2, 3, 4].map((i) => <svg key={i} viewBox="0 0 24 24" className={`peca${i < m.n ? " on" : ""}`} aria-hidden><path d={PECA[m.cls as "paladino"]} /></svg>)}
      {m.cls === "clerigo" && [0, 1, 2, 3, 4].map((i) => (
        <svg key={i} viewBox="0 0 20 34" className={`vela${i < m.n ? " on" : ""}${i < m.bencao ? " luz" : ""}`} aria-hidden>
          <path d="M5.5 16h9v14h-9z" className="cera" />
          <path d="M2 30h16v3H2z" className="prato" />
          <path d="M10 2c.8 3.6 4 5 4 8.6a4 4 0 0 1-8 0C6 7 9.2 5.6 10 2z" className="chama" />
        </svg>
      ))}
    </div>
  );
}

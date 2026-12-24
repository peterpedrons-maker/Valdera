import { useState } from "react";
import type { Game } from "@/game/Game";
import { graficos, NIVEIS, nivelAtual, placa, salvaGraficos, type Modo } from "@/game/qualidade";
import { sfx } from "@/game/audio";
import { Check } from "./kit";

// qualidade do desenho: automática ou escolhida, e o contador de quadros
export function Graficos({ game }: { game: Game }) {
  const [, ve] = useState(0);
  const muda = (m: Modo) => (sfx.click(), game.graficos(m), ve((n) => n + 1));
  return (
    <div className="graf">
      <span>Gráficos</span>
      <div role="radiogroup" aria-label="Qualidade dos gráficos">
        {(["auto", 0, 1, 2, 3] as Modo[]).map((m) => (
          <button key={m} role="radio" aria-checked={graficos.modo === m} className={graficos.modo === m ? "on" : ""} onClick={() => muda(m)}>{m === "auto" ? "Automático" : NIVEIS[m].nome}</button>
        ))}
      </div>
      {graficos.modo === "auto" && <small>Agora: {NIVEIS[nivelAtual()].nome}. Desce sozinho se o jogo ficar lento.</small>}
      {placa.nome && <small>{placa.semAceleracao ? "Sem placa de vídeo: ligue a aceleração gráfica nas configurações do navegador." : `Placa: ${placa.nome}`}</small>}
      <Check on={graficos.fps} onChange={() => ((graficos.fps = !graficos.fps), salvaGraficos(), ve((n) => n + 1))}>Mostrar quadros por segundo</Check>
    </div>
  );
}

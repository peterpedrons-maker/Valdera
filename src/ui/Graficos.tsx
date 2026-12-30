import { useState } from "react";
import type { Game } from "@/game/Game";
import { graficos, NIVEIS, nivelAtual, placa, salvaGraficos, type Modo } from "@/game/qualidade";
import { sfx } from "@/game/audio";
import { Check } from "./kit";

// qualidade do desenho: automática ou escolhida, e o contador de quadros
// na tela de início ainda não há jogo aberto: só guarda a escolha
export function Graficos({ game }: { game?: Game }) {
  const [, ve] = useState(0);
  // o Ultra é montado ao abrir a página: entrar nele ou sair dele recarrega o jogo (salvo antes)
  const recarrega = (ultra: boolean, m: Modo) => ((graficos.ultra = ultra), (graficos.modo = m), salvaGraficos(), game?.save(), location.reload());
  const muda = (m: Modo) => (sfx.click(), graficos.ultra ? recarrega(false, m) : (game ? game.graficos(m) : ((graficos.modo = m), salvaGraficos()), ve((n) => n + 1)));
  return (
    <div className="graf">
      <span>Gráficos</span>
      <div role="radiogroup" aria-label="Qualidade dos gráficos">
        {(["auto", 0, 1, 2, 3] as Modo[]).map((m) => (
          <button key={m} role="radio" aria-checked={!graficos.ultra && graficos.modo === m} className={!graficos.ultra && graficos.modo === m ? "on" : ""} onClick={() => muda(m)}>{m === "auto" ? "Automático" : NIVEIS[m].nome}</button>
        ))}
        <button role="radio" aria-checked={graficos.ultra} className={graficos.ultra ? "on" : ""} onClick={() => graficos.ultra || (sfx.click(), recarrega(true, 0))}>Ultra</button>
      </div>
      {graficos.ultra && <small>Ultra é pra placa de vídeo forte. Se o computador não aguentar, o jogo volta sozinho pro Alto na próxima vez.</small>}
      {graficos.modo === "auto" && <small>{game ? `Agora: ${NIVEIS[nivelAtual()]?.nome}. ` : "O jogo mede o seu aparelho e escolhe. "}Desce sozinho se o jogo ficar lento.</small>}
      {placa.nome && <small>{placa.semAceleracao ? "Sem placa de vídeo: ligue a aceleração gráfica nas configurações do navegador." : `Placa: ${placa.nome}`}</small>}
      <Check on={graficos.fps} onChange={() => ((graficos.fps = !graficos.fps), salvaGraficos(), ve((n) => n + 1))}>Mostrar quadros por segundo</Check>
    </div>
  );
}

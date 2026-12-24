import { useState } from "react";
import { type Canal, setMuted, setVolume, sfx, unlockAudio, volumes } from "@/game/audio";
import { acontece } from "@/game/ambiente";
import { Check } from "./kit";

const NOMES: [Canal, string][] = [["musica", "Música"], ["ambiente", "Ambiente"], ["efeitos", "Efeitos"]];

// liga e desliga, e o volume de cada coisa; soltar o botão toca uma amostra do que mudou
export function Som() {
  const [v, setV] = useState({ ...volumes });
  const muda = (c: Canal, n: number) => (unlockAudio(), setVolume(c, n), setV({ ...volumes }));
  const amostra = (c: Canal) => (c === "efeitos" ? sfx.hit(true, "metal") : c === "ambiente" ? acontece("passaro") : undefined);
  return (
    <div className={`som${v.mudo ? " mudo" : ""}`}>
      <Check on={!v.mudo} onChange={() => (unlockAudio(), setMuted(!volumes.mudo), setV({ ...volumes }))}>Som</Check>
      {NOMES.map(([c, nome]) => (
        <label key={c}>
          <span>{nome}</span>
          <input type="range" min={0} max={1} step={0.05} value={v[c]} disabled={v.mudo} aria-valuetext={`${Math.round(v[c] * 100)}%`} onChange={(e) => muda(c, +e.target.value)} onPointerUp={() => amostra(c)} onKeyUp={() => amostra(c)} />
          <b>{Math.round(v[c] * 100)}</b>
        </label>
      ))}
    </div>
  );
}

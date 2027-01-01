import { tituloArena } from "@/sim/social/arena";
import { tituloDe } from "@/sim/conquistas";
import { useState } from "react";
import { sfx } from "@/game/audio";
import { CATS, CONQUISTAS, OURO_C, NOME_B, andou, cumpriu, pegou, type CatC, type Conquista } from "@/sim/conquistas";
import { Btn, Coins, Icon, tipFor } from "./kit";
import type { P } from "./Hud";

// Conquistas: o que já fez, o que falta, o prêmio pra pegar, e o título que vai junto do nome.
const mil = (n: number) => n.toLocaleString("pt-BR");
export function Conquistas({ game, hud }: P) {
  const d = game.ch.d, pronto = (c: Conquista) => !pegou(d, c) && cumpriu(d, c), [cat, setCat] = useState<CatC | "titulos">(() => CATS.find(([k]) => CONQUISTAS.some((c) => c.cat === k && pronto(c)))?.[0] ?? "caca");
  const feitas = CONQUISTAS.filter((c) => cumpriu(d, c)), titulos = CONQUISTAS.filter((c) => c.titulo), meus = titulos.filter((c) => cumpriu(d, c));
  // primeiro o que dá prêmio agora, depois o que está mais perto, e no fim o que já foi pego
  const ordem = (c: Conquista) => (pronto(c) ? 2 : pegou(d, c) ? -1 : andou(d, c) / c.meta), l = CONQUISTAS.filter((c) => c.cat === cat).sort((a, b) => ordem(b) - ordem(a));
  return (
    <div className="conquistas">
      <header>
        <div className="total" role="img" aria-label={`${feitas.length} de ${CONQUISTAS.length}`}><i style={{ transform: `scaleX(${feitas.length / CONQUISTAS.length})` }} /><span>{feitas.length} de {CONQUISTAS.length}</span></div>
        <p>{d.titulo && (meus.some((c) => c.id === d.titulo) || d.arTits?.includes(d.titulo)) ? <>Seu nome aparece assim: <b>{hud.name}</b> <em>{tituloDe(d)}</em></> : meus.length ? "Você tem título pra usar. Escolha em Títulos." : "Algumas conquistas dão um título, que aparece junto do seu nome."}</p>
      </header>
      <nav className="tabs">
        {CATS.map(([k, t]) => { const n = CONQUISTAS.filter((c) => c.cat === k && pronto(c)).length; return <button key={k} className={cat === k ? "on" : ""} aria-pressed={cat === k} onClick={() => (sfx.click(), setCat(k))}>{t}{n > 0 && <b>{n}</b>}</button>; })}
        <button className={cat === "titulos" ? "on" : ""} aria-pressed={cat === "titulos"} onClick={() => (sfx.click(), setCat("titulos"))}>Títulos</button>
      </nav>
      {cat === "titulos" ? (
        <ul className="titulos">
          <li><button className={d.titulo ? "" : "on"} aria-pressed={!d.titulo} onClick={() => game.escolheTitulo(null)}><b>Sem título</b><small>Só o nome</small></button></li>
          {(d.arTits ?? []).map((id) => <li key={id}><button className={d.titulo === id ? "on" : ""} aria-pressed={d.titulo === id} onClick={() => game.escolheTitulo(id)}><b>{tituloArena(id)}</b><small>Arena de PvP</small></button></li>)}
          {[...meus, ...titulos.filter((c) => !meus.includes(c))].map((c) => { const tem = meus.includes(c); return <li key={c.id}><button className={d.titulo === c.id ? "on" : ""} disabled={!tem} aria-pressed={d.titulo === c.id} onClick={() => game.escolheTitulo(c.id)}><b>{c.titulo}</b><small>{tem ? c.nome : c.desc}</small></button></li>; })}
        </ul>
      ) : (
        <ul className="feitos">
          {l.map((c) => {
            const n = andou(d, c), fez = n >= c.meta, ja = pegou(d, c);
            return (
              <li key={c.id} className={ja ? "ja" : fez ? "pronta" : ""}>
                <span className="bolsa" {...tipFor(() => <><h5>{NOME_B[c.bolsa]}</h5><p>Material, poção e, com sorte, uma peça da sua classe.</p><p className="price"><Coins n={OURO_C[c.bolsa]} /></p></>)}><Icon of="itens" id={`bolsa-${c.bolsa}`} label={NOME_B[c.bolsa]} />{ja && <i>✓</i>}</span>
                <div>
                  <h5>{c.nome}</h5>
                  <p>{c.desc}</p>
                  {c.titulo && <p className="tit">Título: <em>{c.titulo}</em></p>}
                  {!fez && c.meta > 1 && <div className="barra-c" role="img" aria-label={`${n} de ${c.meta}`}><i style={{ transform: `scaleX(${n / c.meta})` }} /><span>{mil(n)} / {mil(c.meta)}</span></div>}
                </div>
                {fez && !ja && <Btn main small onClick={() => game.premio(c.id)}>Pegar prêmio</Btn>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

import { useEffect, useRef, useState, type PointerEvent as PE } from "react";
import { brilhaDe, trajeDe } from "@/game/aparencia";
import { sfx } from "@/game/audio";
import { Ritmo } from "@/game/doll";
import type { Game } from "@/game/Game";
import { FANTASIAS, presenteDe, type Fantasia } from "@/sim/data/fantasias";
import { Btn, Icon, Win } from "./kit";
import type { P } from "./Hud";

// FANTASIAS: à esquerda o próprio personagem com a roupa que está em vista, à direita a lista. E o aviso do presente, que abre ao entrar no jogo
function Provador({ game, fant }: { game: Game; fant: string | null }) {
  const tela = useRef<HTMLCanvasElement>(null), yaw = useRef(0.35), d = game.ch.d, arma = d.equip.weapon?.tpl, roupa = fant ? "" : Object.values(d.equip).map((i) => i?.tpl).join();
  useEffect(() => { const q = { ...game.ch.d, fant }; game.doll.veste(trajeDe(q), brilhaDe(q)); }, [game, fant, arma, roupa]);
  useEffect(() => {
    let raf = 0, last = 0; const ritmo = new Ritmo(40);
    const passo = (t: number) => { raf = requestAnimationFrame(passo); if (!tela.current || !ritmo.vez(t, last)) return; const dt = Math.min(0.08, (t - last) / 1000); ritmo.mede(() => game.doll.drawVisita(tela.current!, yaw.current, dt)); last = t; };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [game]);
  const gira = (e: PE) => { const x0 = e.clientX, y0 = yaw.current, move = (q: PointerEvent) => (yaw.current = y0 + (q.clientX - x0) * 0.014), up = () => (window.removeEventListener("pointermove", move), window.removeEventListener("pointerup", up)); window.addEventListener("pointermove", move), window.addEventListener("pointerup", up); };
  return <canvas ref={tela} className="provador" onPointerDown={gira} aria-label="Seu personagem com esta roupa: arraste pra girar" />;
}

export function Fantasias({ game }: P) {
  const d = game.ch.d, usa = d.fant ?? null, [ver, setVer] = useState<string | null>(usa ?? d.fants?.[0] ?? presenteDe(d)?.id ?? null);
  const f = FANTASIAS.find((q) => q.id === ver) ?? null, meu = !f || !!d.fants?.includes(f.id), dada = f && presenteDe(d)?.id === f.id;
  const lista: (Fantasia | null)[] = [null, ...FANTASIAS.filter((q) => d.fants?.includes(q.id) || presenteDe(d)?.id === q.id)];
  return (
    <div className="fantasias">
      <Provador game={game} fant={ver} />
      <div className="lado-f">
        <ul aria-label="Roupas">
          {lista.map((q) => (
            <li key={q?.id ?? "-"}>
              <button type="button" aria-pressed={(q?.id ?? null) === ver} className={(q?.id ?? null) === ver ? "on" : ""} onClick={() => (sfx.click(), setVer(q?.id ?? null))}>
                <Icon of="menu" id={q ? "fantasias" : "personagem"} /><span><b>{q ? q.nome : "Meu equipamento"}</b><small>{(q?.id ?? null) === usa ? "Vestindo" : q && !d.fants?.includes(q.id) ? "Presente pra pegar" : q ? "Sua" : "Mostra o que você usa"}</small></span>
              </button>
            </li>
          ))}
        </ul>
        <section>
          <h3>{f ? f.por[d.cls] : "Sem fantasia"}</h3>
          <p>{f ? f.txt : "Todo mundo vê a sua armadura e a sua arma de verdade."}</p>
          {f && <p>A arma segue a que você usa: trocou de arma, a da fantasia troca junto.</p>}
          {ver === usa ? <p className="good">É o que você está vestindo.</p> : meu ? <Btn main onClick={() => game.vesteFantasia(ver)}>{f ? "Vestir fantasia" : "Tirar fantasia"}</Btn> : dada && f ? <Btn main onClick={() => game.pegaPresente(f.id, true)}>Pegar e vestir</Btn> : null}
        </section>
        <small className="dim">Só muda a aparência. O equipamento continua valendo por baixo.</small>
      </div>
    </div>
  );
}

// ao entrar no jogo, enquanto o presente estiver sendo entregue. Os dois botões entregam: quem não quer vestir agora acha na janela Fantasias
export function Presente({ game, f, fecha }: { game: Game; f: Fantasia; fecha?: () => void }) {
  useEffect(() => sfx.treino(), []);
  const pega = (veste: boolean) => (sfx.achado(), game.pegaPresente(f.id, veste), fecha?.()); // fecha na hora: se o servidor não entregar, o aviso volta na próxima vez que entrar, sem prender a tela
  return (
    <div className="modal presente">
      <Win id="presente" title="Presente de fim de ano" onClose={() => pega(false)}>
        <Provador game={game} fant={f.id} />
        <h3>{f.por[game.ch.d.cls]}</h3>
        <p>Feliz Natal e um ótimo 2027! Esta fantasia é sua, com roupa e arma. É só aparência, e fica com você pra sempre.</p>
        <Btn main onClick={() => pega(true)}>Vestir agora</Btn>
        <Btn onClick={() => pega(false)}>Guardar pra depois</Btn>
        <small className="dim">Ela fica no botão do gorro, em Fantasias.</small>
      </Win>
    </div>
  );
}

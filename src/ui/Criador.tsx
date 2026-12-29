import { useEffect, useRef, useState, type PointerEvent as PE } from "react";
import { trajeDe } from "@/game/aparencia";
import { Doll } from "@/game/doll";
import type { CharacterData } from "@/sim/character";
import { BARBAS, CABELOS, CORES, MARCAS, OLHOS, PELES, ROSTOS, sorteia, type Aparencia } from "@/sim/data/aparencia";

// Tela de criação: o personagem de verdade, ao vivo, e as escolhas de aparência (VISUAL.md, "Aparência"). O boneco é o mesmo da janela de
// personagem. Sem 3D no aparelho, fica o retrato pronto da classe e a escolha continua valendo.
type Vista = Pick<CharacterData, "cls" | "equip" | "ap">;
export function Boneco({ d, perto, reserva }: { d: Vista; perto: boolean; reserva: string }) {
  const c = useRef<HTMLCanvasElement>(null), doll = useRef<Doll | null>(null), yaw = useRef(0.3), alvo = useRef(perto), zoom = useRef(perto ? 1 : 0), [pronto, setPronto] = useState(false), [falhou, setFalhou] = useState(false);
  alvo.current = perto;
  useEffect(() => {
    let raf = 0, last = 0;
    try { doll.current = new Doll(); } catch { return setFalhou(true); }
    const D = doll.current;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - last < 33 || !c.current || !D.hero.ready) return;
      const dt = Math.min(0.08, (t - last) / 1000), k = window.devicePixelRatio > 1 ? 1.5 : 1, h = Math.round(Math.min(900, c.current.clientHeight) * k), w = Math.round(h * 0.72);
      last = t;
      if (h < 40) return;
      zoom.current += ((alvo.current ? 1 : 0) - zoom.current) * Math.min(1, dt * 7);
      D.hero.quieto = alvo.current;
      const z = zoom.current;
      D.draw(c.current, yaw.current, dt, { w, h, y: 0.99 + 0.52 * z, alto: 2.24 - 1.26 * z });
    };
    raf = requestAnimationFrame(loop);
    return () => (cancelAnimationFrame(raf), D.dispose(), void (doll.current = null));
  }, []);
  // de perto é a hora de escolher cabelo: sem elmo
  const chave = JSON.stringify([d.cls, d.ap, d.equip, perto]);
  useEffect(() => {
    const { head, ...resto } = d.equip, t = trajeDe({ ...d, equip: perto ? resto : d.equip }), D = doll.current;
    if (!D) return;
    // clicou várias vezes seguidas: esculpe só a última escolha
    const faz = () => D.hero.setOutfit(t.w.type, t.app, t.look, t.w.variant, t.shield, 1, false, () => setPronto(true));
    if (!D.hero.ready) return faz();
    const q = setTimeout(faz, 90);
    return () => clearTimeout(q);
  }, [chave]); // eslint-disable-line react-hooks/exhaustive-deps
  const gira = (e: PE) => {
    const x0 = e.clientX, y0 = yaw.current, move = (q: PointerEvent) => (yaw.current = y0 + (q.clientX - x0) * 0.012), up = () => (window.removeEventListener("pointermove", move), window.removeEventListener("pointerup", up));
    window.addEventListener("pointermove", move), window.addEventListener("pointerup", up);
  };
  return (
    <div className={`boneco${pronto && !falhou ? " pronto" : ""}${perto ? " perto" : ""}`}>
      {(!pronto || falhou) && <img src={reserva} alt="" />}
      {!falhou && <canvas ref={c} onPointerDown={gira} aria-label="Seu personagem: arraste pra girar" />}
    </div>
  );
}

function Cores({ nome, l, v, pega }: { nome: string; l: [string, string, string?][]; v: number; pega: (i: number) => void }) {
  return (
    <fieldset>
      <legend>{nome} <em>{l[v][0]}</em></legend>
      <div className="cores" role="radiogroup" aria-label={nome}>
        {l.map(([n, a, b], i) => <button key={n} type="button" role="radio" aria-checked={i === v} aria-label={n} title={n} className={i === v ? "on" : ""} style={{ background: b ? `linear-gradient(135deg, ${b} 15%, ${a} 60%)` : a }} onClick={() => pega(i)} />)}
      </div>
    </fieldset>
  );
}
function Opcoes<T extends string | number>({ nome, l, v, pega }: { nome: string; l: [T, string][]; v: T; pega: (v: T) => void }) {
  const i = Math.max(0, l.findIndex((q) => q[0] === v)), vai = (k: number) => pega(l[(i + k + l.length) % l.length][0]);
  return (
    <fieldset className="passa">
      <legend>{nome}</legend>
      <div role="group" aria-label={nome}>
        <button type="button" onClick={() => vai(-1)} aria-label={`${nome}: anterior`}>‹</button>
        <output aria-live="polite">{l[i][1]}<small>{i + 1} de {l.length}</small></output>
        <button type="button" onClick={() => vai(1)} aria-label={`${nome}: próximo`}>›</button>
      </div>
    </fieldset>
  );
}
export function Escolhas({ a, poe }: { a: Aparencia; poe: (a: Aparencia) => void }) {
  const m = (q: Partial<Aparencia>) => poe({ ...a, ...q });
  return (
    <div className="aparencia">
      <div className="sexo" role="radiogroup" aria-label="Corpo">
        {([[false, "Homem"], [true, "Mulher"]] as const).map(([f, n]) => <button key={n} type="button" role="radio" aria-checked={a.fem === f} className={a.fem === f ? "on" : ""} onClick={() => m({ fem: f, ...(f && { barba: "none" as const }) })}>{n}</button>)}
      </div>
      <Cores nome="Pele" l={PELES.map((c, i): [string, string] => [`Tom ${i + 1}`, c])} v={a.pele} pega={(pele) => m({ pele })} />
      <div className="duas">
        <Opcoes nome="Rosto" l={ROSTOS.map((n, i): [number, string] => [i, n])} v={a.rosto} pega={(rosto) => m({ rosto })} />
        <Opcoes nome="Cabelo" l={CABELOS} v={a.cabelo} pega={(cabelo) => m({ cabelo })} />
      </div>
      <Cores nome="Cor do cabelo" l={CORES} v={a.cor} pega={(cor) => m({ cor })} />
      <Cores nome="Olhos" l={OLHOS} v={a.olhos} pega={(olhos) => m({ olhos })} />
      <div className="duas">
        {!a.fem && <Opcoes nome="Barba" l={BARBAS} v={a.barba} pega={(barba) => m({ barba })} />}
        <Opcoes nome="Marca no rosto" l={MARCAS} v={a.marca} pega={(marca) => m({ marca })} />
      </div>
      <button type="button" className="sorte" onClick={() => poe(sorteia())}>Sortear uma cara</button>
    </div>
  );
}

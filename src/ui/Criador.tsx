import { useEffect, useRef, useState, type PointerEvent as Toque } from "react";
import { trajeDe } from "@/game/aparencia";
import { Doll, Ritmo } from "@/game/doll";
import { esculpindo } from "@/game/escultor";
import { CABECA, CENA, PE } from "@/ui/Palco";
import type { CharacterData } from "@/sim/character";
import { BARBAS, CABELOS, CORES, MARCAS, OLHOS, PELES, ROSTOS, sorteia, type Aparencia } from "@/sim/data/aparencia";

// Tela de criação: o personagem de verdade, ao vivo, e as escolhas de aparência (VISUAL.md, "Aparência"). O boneco é o mesmo da janela de
// personagem, de pé no cenário pintado da classe (Palco.tsx). Sem 3D no aparelho, fica o retrato pronto da classe e a escolha continua valendo.
const MUNDO = 1.8 / (PE - CABECA), PERTO = { y: 1.42, alto: 1.3 };
export const LONGE = { y: MUNDO * (PE - 0.5), alto: MUNDO }; // metros que a tela mostra, inteiro e de rosto
type Vista = Pick<CharacterData, "cls" | "equip" | "ap">;
export function Boneco({ d, perto, reserva, fabrica }: { d: Vista; perto: boolean; reserva: string; fabrica: boolean }) {
  const c = useRef<HTMLCanvasElement>(null), doll = useRef<Doll | null>(null), yaw = useRef(0.3), rumo = useRef(0.3), alvo = useRef(perto), zoom = useRef(perto ? 1 : 0), [pronto, setPronto] = useState(false), classe = useRef(d.cls), ultima = useRef(""), vestiu = useRef(false), [falhou, setFalhou] = useState(false), [veio, setVeio] = useState("");
  alvo.current = perto;
  useEffect(() => {
    let raf = 0, last = 0;
    try { doll.current = new Doll(); } catch { return setFalhou(true); }
    const D = doll.current, ritmo = new Ritmo(33);
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (!ritmo.vez(t, last) || !c.current || !D.hero.ready) return;
      if (ritmo.lento && esculpindo()) return; // máquina lenta: o processador fica pra quem está esculpindo a escolha nova
      const dt = Math.min(0.08, (t - last) / 1000), k = window.devicePixelRatio > 1 ? 1.5 : 1, h = Math.round(Math.min(1300, Math.min(1000, c.current.clientHeight) * k * ritmo.fino)), w = Math.round(h * 0.8);
      last = t;
      if (h < 40) return;
      zoom.current += ((alvo.current ? 1 : 0) - zoom.current) * Math.min(1, dt * 7);
      yaw.current += (rumo.current - yaw.current) * Math.min(1, dt * 9);
      D.hero.quieto = alvo.current;
      const z = zoom.current;
      const cv = c.current;
      const saiu = ritmo.mede(() => D.draw(cv, yaw.current, dt, { w, h, y: LONGE.y + (PERTO.y - LONGE.y) * z, alto: LONGE.alto + (PERTO.alto - LONGE.alto) * z }));
      if (saiu && vestiu.current) (vestiu.current = false), setPronto(true); // só depois de desenhado: o retrato sai no mesmo instante em que o boneco entra
    };
    raf = requestAnimationFrame(loop);
    return () => (cancelAnimationFrame(raf), D.dispose(), void (doll.current = null));
  }, []);
  // de perto é a hora de escolher cabelo: sem elmo
  const chave = JSON.stringify([d.cls, d.ap, d.equip, perto]);
  useEffect(() => {
    doll.current?.luz(CENA[d.cls].luz);
    ultima.current = chave;
    const { head, ...resto } = d.equip, t = trajeDe({ ...d, equip: perto ? resto : d.equip }), D = doll.current;
    if (!D) return;
    // outra classe: o boneco some enquanto troca de roupa (no lugar dele fica o retrato), pra ninguém ver metade de cada um
    if (classe.current !== d.cls) (classe.current = d.cls), (vestiu.current = false), setPronto(false), setVeio("");
    // clicou várias vezes seguidas: esculpe só a última escolha
    const faz = () => D.hero.setOutfit(t.w.type, t.app, t.look, t.w.variant, t.shield, 1, false, () => void (vestiu.current = ultima.current === chave));
    if (!D.hero.ready) return faz();
    const q = setTimeout(faz, 90);
    return () => clearTimeout(q);
  }, [chave]); // eslint-disable-line react-hooks/exhaustive-deps
  const gira = (e: Toque) => {
    const x0 = e.clientX, y0 = rumo.current, move = (q: PointerEvent) => (rumo.current = y0 + (q.clientX - x0) * 0.012), up = () => (window.removeEventListener("pointermove", move), window.removeEventListener("pointerup", up));
    window.addEventListener("pointermove", move), window.addEventListener("pointerup", up);
  };
  return (
    <div className={`boneco${pronto && !falhou ? " pronto" : fabrica && veio !== reserva ? " segura" : ""}${perto ? " perto" : ""}`}>
      {(falhou || (!pronto && fabrica)) && <img src={reserva} alt="" onLoad={() => setVeio(reserva)} />}
      {!falhou && <canvas ref={c} onPointerDown={gira} aria-label="Seu personagem: arraste pra girar" />}
      {!falhou && <div className="gira"><button type="button" aria-label="Girar pra esquerda" onClick={() => (rumo.current -= 0.8)}>‹</button><button type="button" aria-label="Girar pra direita" onClick={() => (rumo.current += 0.8)}>›</button></div>}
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

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as PE } from "react";
import { createPortal } from "react-dom";
import type { Game } from "@/game/Game";
import { sfx } from "@/game/audio";
import { BAR } from "@/sim/character";
import { paginas, useBarras } from "./atalhos";
import { iconOf } from "@/sim/data/items";
import { SKILL } from "@/sim/data/skills";
import { Giro, Icon, hideTip } from "./kit";
import { MENU, Sela, type P } from "./Hud";
import type { WinId } from "./Windows";

// O CELULAR (VISUAL.md, "Celular"): direcional no polegar esquerdo; no direito, atacar no canto e as habilidades em arco em volta dele.
// Tudo que não é da luta fica recolhido: o menu num botão, a conversa também (o número é quantas falas de gente chegaram), a missão em uma linha.

// ------------------------------------------------------------------ direcional
export function Direcional({ game }: { game: Game }) {
  const [dedo, setDedo] = useState<{ id: number; x: number; y: number; dx: number; dy: number } | null>(null), casa = useRef<HTMLDivElement>(null), R = 46;
  useEffect(() => () => game.direcional(0, 0), [game]);
  const desce = (e: PE) => {
    e.preventDefault(), e.currentTarget.setPointerCapture(e.pointerId);
    const r = casa.current!.getBoundingClientRect();
    // o centro nasce debaixo do dedo, sem sair do lugar dele: ninguém precisa olhar pra acertar
    setDedo({ id: e.pointerId, x: Math.max(62, Math.min(r.width - 40, e.clientX - r.left)), y: Math.max(40, Math.min(r.height - 62, e.clientY - r.top)), dx: 0, dy: 0 });
  };
  const move = (e: PE) => {
    if (!dedo || e.pointerId !== dedo.id) return;
    const r = casa.current!.getBoundingClientRect(), x = e.clientX - r.left - dedo.x, y = e.clientY - r.top - dedo.y, k = Math.max(1, Math.hypot(x, y) / R);
    setDedo({ ...dedo, dx: x / k, dy: y / k }), game.direcional(x / R, y / R);
  };
  const solta = (e: PE) => { if (dedo && e.pointerId === dedo.id) setDedo(null), game.direcional(0, 0); };
  return (
    <div ref={casa} className={`direcional${dedo ? " on" : ""}`} onPointerDown={desce} onPointerMove={move} onPointerUp={solta} onPointerCancel={solta} onLostPointerCapture={solta} aria-label="Direcional: arraste pra andar">
      <span style={dedo ? { left: dedo.x, top: dedo.y } : undefined}><i style={{ transform: `translate(${dedo?.dx ?? 0}px, ${dedo?.dy ?? 0}px)` }} /></span>
    </div>
  );
}

// ------------------------------------------------------------------ botões da luta
// onde fica cada um, contado do botão de atacar: 4 perto e 6 no arco de fora
const LUGAR = [...[180, 150, 120, 90].map((a) => [a, 87]), ...[183, 164, 145, 125, 106, 87].map((a) => [a, 143])].map(([a, r]) => [Math.cos((a * Math.PI) / 180) * r, Math.sin((a * Math.PI) / 180) * r]);
export function Acoes({ game, hud, placing, place }: P & { placing: string | null; place: (i: number) => void }) {
  const [fila, setFila] = useState(0), n = useBarras(hud.bar), mira = useRef<{ id: number; x: number; y: number } | null>(null), pags = paginas(hud.bar, n, !!placing), proxima = (f: number) => pags[(pags.indexOf(f) + 1) % pags.length];
  // TROCAR DE LUGAR: dedo parado em cima do botão, fora de luta, pega a habilidade; arrasta até outro botão e solta. Parar um instante em cima do botão da fileira passa pra outra
  // fileira. Mexeu o dedo antes disso, é mira; soltou antes, é toque. Em luta nada muda: o botão responde na hora, e ninguém troca nada sem querer
  const [pega, setPega] = useState<{ de: number; x: number; y: number; para: number | null } | null>(null), casa = useRef<HTMLDivElement>(null), largaTudo = useRef<(() => void) | null>(null);
  useEffect(() => () => largaTudo.current?.(), []);
  const gesto = (e: PE, i: number, toque: (() => void) | null) => {
    largaTudo.current?.();
    const id = e.pointerId, x0 = e.clientX, y0 = e.clientY; let x = x0, y = y0, on = false, para: number | null = i, naFila = 0, mexeu = false;
    const em = () => {
      let m: number | null = null, d = 34; for (const b of casa.current?.querySelectorAll<HTMLElement>("[data-atalho]") ?? []) { const r = b.getBoundingClientRect(), q = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2); if (q < d) (d = q), (m = +b.dataset.atalho!); }
      return m;
    };
    const relogio = setTimeout(() => { on = true; if (mira.current) (mira.current = null), game.soltaHab(false); navigator.vibrate?.(18), sfx.click(), setPega({ de: i, x, y, para }); }, 420);
    const sobreFila = () => { const r = casa.current?.querySelector(".tq.fila")?.getBoundingClientRect(); return !!r && Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) < 30; };
    const viraFila = () => { naFila = window.setTimeout(() => { naFila = 0; if (!sobreFila()) return; navigator.vibrate?.(10), sfx.click(), setFila(proxima), viraFila(); }, 480); };
    const move = (q: PointerEvent) => {
      if (q.pointerId !== id) return; (x = q.clientX), (y = q.clientY);
      if (!on) { if (!mexeu && Math.hypot(x - x0, y - y0) > 12) (mexeu = true), clearTimeout(relogio); return; }
      para = em(); setPega({ de: i, x, y, para }); if (sobreFila()) { if (!naFila) viraFila(); } else if (naFila) clearTimeout(naFila), (naFila = 0);
    };
    const fim = () => { clearTimeout(relogio), clearTimeout(naFila), removeEventListener("pointermove", move), removeEventListener("pointerup", sobe), removeEventListener("pointercancel", cai), (largaTudo.current = null), setPega(null); };
    const sobe = (q: PointerEvent) => { if (q.pointerId !== id) return; const vale = on && para !== null && para !== i ? para : null, tocou = !on; fim(); if (vale !== null) sfx.click(), game.swapBar(i, vale); else if (tocou) toque?.(); };
    const cai = (q: PointerEvent) => { if (q.pointerId === id) fim(); };
    largaTudo.current = fim; addEventListener("pointermove", move), addEventListener("pointerup", sobe), addEventListener("pointercancel", cai);
  };
  const botao = (k: number) => {
    const i = fila * BAR + k, q = hud.bar[i], st = { "--x": `${LUGAR[k][0]}px`, "--y": `${-LUGAR[k][1]}px` } as CSSProperties, cls = `tq${k < 4 ? " perto" : ""}${placing ? " put" : ""}${pega ? (pega.de === i ? " saiu" : pega.para === i ? " cai" : " espera") : ""}`;
    if (!q) return <button key={k} data-atalho={i} style={st} className={`${cls} vazio`} aria-label={`Atalho ${k + 1}, vazio`} onClick={placing ? () => place(i) : undefined} />;
    const s = q.kind === "s" ? SKILL[q.id] : null, acaba = s?.exec && hud.target && hud.target.hp > 0 && hud.target.hp <= hud.target.hpMax * s.exec && !q.cd;
    const desce = (e: PE) => {
      if (placing) return;
      e.preventDefault(), hideTip();
      if (game.seguraHab(i)) e.currentTarget.setPointerCapture(e.pointerId), (mira.current = { id: e.pointerId, x: e.clientX, y: e.clientY }), !hud.combat && gesto(e, i, null);
      else if (hud.combat) game.hotkey(i);
      else gesto(e, i, () => game.hotkey(i));
    };
    const move = (e: PE) => { const m = mira.current; if (m?.id === e.pointerId) game.arrastaHab((e.clientX - m.x) / 70, (e.clientY - m.y) / 70); };
    const sobe = (vale: boolean) => (e: PE) => { if (mira.current?.id === e.pointerId) (mira.current = null), game.soltaHab(vale); };
    return (
      <button key={k} data-atalho={i} style={st} className={`${cls}${hud.mp < q.mp ? " nomp" : ""}${s || q.n ? "" : " none"}${acaba ? " acaba" : ""}`} aria-label={s ? q.name : `${q.name}: ${q.n}`} onPointerDown={desce} onPointerMove={move} onPointerUp={sobe(true)} onPointerCancel={sobe(false)} onClick={placing ? () => place(i) : undefined}>
        <Icon of={s ? "golpes" : "itens"} id={s ? q.id : iconOf(q.id)} />
        {(s || q.max > 1) && q.cd > 0 && <u style={{ background: `conic-gradient(#0000 ${(1 - Math.min(1, q.cd / q.max)) * 360}deg, #0a0604d0 0)` }} />}
        {q.cd > 0 && q.max > 1 && <strong>{q.cd < 1 ? q.cd.toFixed(1).replace(".", ",") : q.cd > 99 ? `${Math.ceil(q.cd / 60)}m` : Math.ceil(q.cd)}</strong>}
        {!s && <b>{q.n}</b>}
      </button>
    );
  };
  const arma = game.ch.d.equip.weapon?.tpl, p = hud.perto, leva = pega && hud.bar[pega.de];
  return (
    <div className="acoes-toque" ref={casa} onContextMenu={(e) => e.preventDefault()}>
      {leva && createPortal(<div className="leva-hab" style={{ left: pega.x, top: pega.y }} aria-hidden="true"><Icon of={leva.kind === "s" ? "golpes" : "itens"} id={leva.kind === "s" ? leva.id : iconOf(leva.id)} /></div>, document.body)}
      <button className={`tq ataque${hud.target ? " em" : ""}`} aria-label={hud.target ? "Trocar de alvo" : "Atacar o mais perto"} onPointerDown={(e) => (e.preventDefault(), game.ataca())}>
        {arma ? <Icon of="itens" id={iconOf(arma)} /> : <Icon of="menu" id="batalha" />}
        <Giro {...hud.golpe} />
        <em>{hud.target ? "Trocar" : "Atacar"}</em>
      </button>
      {Array.from({ length: BAR }, (_, k) => botao(k))}
      <button className="tq fila" aria-label={`Trocar os atalhos, mostrando a fileira ${fila + 1}`} onClick={() => (sfx.click(), setFila(proxima(fila)))}><b>{fila + 1}</b><i /></button>
      {p && !placing && !pega && (
        <button className="tq agir" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); game.agir(r.left, r.top); }}>
          <Icon of={p.of} id={p.icone} /><span>{p.nome}</span>{p.n > 1 && <b>{p.n}</b>}
        </button>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ menu recolhido
const NO_BOLSO: [WinId, string][] = [["mochila", "Mochila"], ["conversa", "Conversa"]]; // os dois que se abre toda hora ficam de fora do menu. No PC a conversa está sempre aberta, e o Enter já põe a escrever
export function MenuToque({ game, hud, abre, lendo }: P & { abre: (w: WinId) => void; lendo: boolean }) {
  // falas de outras pessoas que chegaram com a conversa fechada; sussurro pinta o número da cor dele
  const fim = hud.log[hud.log.length - 1]?.id ?? -1, [lido, setLido] = useState(fim), eu = game.ch.d.name;
  useEffect(() => { if (lendo) setLido(fim); }, [lendo, fim]);
  const novas = lendo ? [] : hud.log.filter((q) => q.id > lido && q.ch !== "combate" && q.de && q.de !== eu), sussurro = novas.some((q) => q.ch === "sussurro");
  const [on, setOn] = useState(false), [cheia, setCheia] = useState(!!document.fullscreenElement);
  useEffect(() => { const f = () => setCheia(!!document.fullscreenElement); document.addEventListener("fullscreenchange", f); return () => document.removeEventListener("fullscreenchange", f); }, []);
  const falta: Partial<Record<WinId, number | string>> = { personagem: hud.points, habilidades: hud.sp, missoes: hud.quests.some((q) => q.ready) ? "!" : 0, conquistas: hud.conquistas, faccao: hud.faccao.chama ? "!" : 0 }, avisa = Object.values(falta).some(Boolean);
  const vai = (w: WinId) => (sfx.click(), setOn(false), abre(w));
  const tela = () => {
    setOn(false);
    if (document.fullscreenElement) return void document.exitFullscreen();
    document.documentElement.requestFullscreen?.({ navigationUI: "hide" }).then(() => (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.("landscape").catch(() => {})).catch(() => {});
  };
  return (
    <>
      <nav className="bolso" aria-label="Janelas">
        <button className={on ? "on" : ""} aria-expanded={on} aria-label="Menu" onClick={() => (sfx.click(), setOn(!on))}><i className="tracos" />{avisa && <b>!</b>}</button>
        {NO_BOLSO.map(([w, nome]) => { const n = w === "conversa" ? novas.length : 0; return <button key={w} aria-label={n ? `${nome}: ${n} ${n === 1 ? "nova" : "novas"}` : nome} onClick={() => vai(w)}><Icon of="menu" id={w} />{n > 0 && <b className={sussurro ? "sussurro" : ""}>{n > 9 ? "9+" : n}</b>}</button>; })}
        <Sela game={game} hud={hud} />
      </nav>
      {on && (
        <div className="gaveta" onClick={() => setOn(false)}>
          <div className="leather" role="menu" onClick={(e) => e.stopPropagation()}>
            {MENU.map(([w, ic, nome]) => <button key={w} role="menuitem" onClick={() => vai(w)}><Icon of="menu" id={ic} /><span>{nome}</span>{!!falta[w] && <b>{falta[w]}</b>}</button>)}
            {!!document.documentElement.requestFullscreen && <button role="menuitem" onClick={tela}><i className={`tela-cheia${cheia ? " sai" : ""}`} /><span>{cheia ? "Sair da tela cheia" : "Tela cheia"}</span></button>}
          </div>
        </div>
      )}
    </>
  );
}

// ------------------------------------------------------------------ várias coisas no mesmo lugar (computador e celular)
export function Escolhe({ game, hud }: P) {
  const q = hud.lista, ref = useRef<HTMLDivElement>(null), [em, setEm] = useState<[number, number] | null>(null), chave = q && `${q.x},${q.y},${q.itens.length}`;
  useEffect(() => {
    if (!q || !ref.current) return setEm(null);
    const { offsetWidth: w, offsetHeight: h } = ref.current;
    setEm([Math.max(8, Math.min(innerWidth - w - 8, q.x - w / 2)), Math.max(8, Math.min(innerHeight - h - 8, q.y - h - 14 > 8 ? q.y - h - 14 : q.y + 18))]);
  }, [chave]);
  if (!q) return null;
  return (
    <div ref={ref} className="escolhe" role="menu" aria-label="O que você quer?" style={em ? { left: em[0], top: em[1] } : { visibility: "hidden" }}>
      <h4>O que você quer?</h4>
      {q.itens.map((o, i) => (
        <button key={i} role="menuitem" onClick={() => (sfx.click(), game.escolheDaLista(i))}>
          <Icon of={o.of} id={o.icone} /><span><b>{o.nome}</b>{o.sub && <small>{o.sub}</small>}</span>
        </button>
      ))}
    </div>
  );
}

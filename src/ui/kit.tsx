import { Barreira } from "./Barreira";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent as PE, type ReactNode } from "react";
import ATLAS from "@/atlas.json";
import golpes from "@/assets/ui/golpes.webp";
import itens from "@/assets/ui/itens.webp";
import menu from "@/assets/ui/menu.webp";
import classes from "@/assets/ui/classes.webp";
import montarias from "@/assets/ui/montarias.webp";
import retratos from "@/assets/ui/retratos.webp";
import bichos from "@/assets/ui/bichos.webp";
import { sfx } from "@/game/audio";
import { iconOf, tpl } from "@/sim/data/items";
import { GRADE_COLOR, nomeItem } from "@/sim/stats";
import type { ItemInstance } from "@/sim/types";

// PEÇAS DA INTERFACE (ver VISUAL.md, "Interface"). Couro + latão = o que é seu; pergaminho =
// palavras; ferro = encaixe de item. As imagens vêm de tools/interface.py e tools/icones.mjs.

// ------------------------------------------------------------------ ícones
const SRC = { itens, golpes, retratos, bichos, montarias, classes, menu };
export type Sheet = keyof typeof SRC;
// a mesma peça tem outro corte em algumas classes: cada uma tem a sua folha (corte-<classe>.webp), que só quem joga com ela baixa
export const corte: { cls: string } = { cls: "" };
const CORTES = import.meta.glob("../assets/ui/corte-*.webp", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
type Folha = { cols: number; rows: number; map: Record<string, number> };
// "Chamar Montaria" mostra a que está escolhida: quem monta a tela atualiza isto a cada quadro da interface
export const sela: { id: string } = { id: "monta-baio" };
// o mesmo desenho, pra quem não é React (as marcas em cima dos inimigos, em overlay.ts)
export const estiloIcone = (of: "golpes", id: string) => { const a = ATLAS[of] as Folha, i = a.map[id] ?? 0; return `background-image:url(${SRC[of]});background-size:${a.cols * 100}% ${a.rows * 100}%;background-position:${((i % a.cols) / (a.cols - 1)) * 100}% ${(Math.floor(i / a.cols) / (a.rows - 1)) * 100}%`; };
export function Icon({ of, id, label, className = "" }: { of: Sheet; id: string; label?: string; className?: string }) {
  if (of === "golpes" && id === "montar") (of = "montarias"), (id = sela.id);
  const nome = `corte-${corte.cls}`, own = of === "itens" ? (ATLAS as unknown as Record<string, Folha>)[nome] : undefined, meu = own?.map[id] !== undefined;
  const a = meu ? own! : (ATLAS[of] as Folha), i = a.map[id], url = meu ? CORTES[`../assets/ui/${nome}.webp`] : SRC[of];
  if (i === undefined) return <span className={`icon ${className}`} />;
  const px = a.cols > 1 ? ((i % a.cols) / (a.cols - 1)) * 100 : 0, py = a.rows > 1 ? (Math.floor(i / a.cols) / (a.rows - 1)) * 100 : 0;
  const style: CSSProperties = { backgroundImage: `url(${url})`, backgroundSize: `${a.cols * 100}% ${a.rows * 100}%`, backgroundPosition: `${px}% ${py}%` };
  return <span className={`icon ${className}`} style={style} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}

// cara de morador ou monstro: os do bestiário ficam numa folha separada
const temRosto = (id: string) => [ATLAS.retratos, ATLAS.bichos].some((q) => (q.map as Record<string, number>)[id] !== undefined);
export const rostoDe = (t: { id: string; body?: string }) => (t.body?.startsWith("eco-") ? "eco-imperio" : temRosto(t.id) ? t.id : t.body ?? t.id); // o desenho de um inimigo: o dele, ou o do corpo que ele usa
export const Face = ({ id, label }: { id: string; label?: string }) => id.startsWith("classe:") ? <Icon of="classes" id={id.slice(7)} label={label} /> : <Icon of={(ATLAS.retratos.map as Record<string, number>)[id] === undefined ? "bichos" : "retratos"} id={id} label={label} />;

// ------------------------------------------------------------------ dica que segue o mouse
type TipState = { node: () => ReactNode; x: number; y: number; el: Element } | null;
let tip: TipState = null;
const subs = new Set<() => void>();
const setTip = (t: TipState) => {
  tip = t;
  subs.forEach((f) => f());
};
export const hideTip = () => tip && setTip(null);
export const tipFor = (node: () => ReactNode) => ({
  onPointerEnter: (e: PE) => e.pointerType === "mouse" && setTip({ node, x: e.clientX, y: e.clientY, el: e.currentTarget }),
  onPointerMove: (e: PE) => e.pointerType === "mouse" && tip && setTip({ node, x: e.clientX, y: e.clientY, el: e.currentTarget }),
  onPointerLeave: hideTip,
});
export function TipLayer() {
  const t = useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => tip);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !t) return;
    if (!t.el.isConnected) return void hideTip();
    const w = el.offsetWidth, h = el.offsetHeight;
    const x = t.x + 18 + w > innerWidth - 6 ? t.x - w - 12 : t.x + 18;
    el.style.transform = `translate(${Math.max(6, x)}px, ${Math.max(6, Math.min(t.y + 14, innerHeight - h - 6))}px)`;
    el.style.visibility = "visible";
  });
  useEffect(() => {
    window.addEventListener("pointerdown", hideTip, true);
    return () => window.removeEventListener("pointerdown", hideTip, true);
  }, []);
  return t ? <div ref={ref} className="tip fine" style={{ visibility: "hidden" }}>{t.node()}</div> : null;
}

// ------------------------------------------------------------------ arrastar item
export type From = "bag" | "loot" | string; // string = encaixe do corpo
// `ref` = "s:habilidade" ou "i:item" (coisa de atalho); senão é um item de verdade
export type Drag = { it: ItemInstance; ref?: string; from: From; x: number; y: number };
const GHOST = (ref: string) => ({ uid: ref, tpl: ref.slice(2), qty: 1 }) as ItemInstance;
export function useDrag(onDrop: (d: Drag, where: string) => void, onClick: (d: Drag) => void) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const cb = useRef({ onDrop, onClick });
  cb.current = { onDrop, onClick };
  const begin = useCallback((it: ItemInstance, from: From, ref?: string) => (e: PE) => {
    if (e.button !== 0) return;
    const x0 = e.clientX, y0 = e.clientY, touch = e.pointerType !== "mouse";
    let on = false;
    const move = (q: PointerEvent) => {
      if (!on && (touch || Math.hypot(q.clientX - x0, q.clientY - y0) < 6)) return;
      on = true;
      hideTip();
      setDrag({ it, ref, from, x: q.clientX, y: q.clientY });
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", stop);
      setDrag(null);
    };
    const up = (q: PointerEvent) => {
      stop();
      const d = { it, ref, from, x: q.clientX, y: q.clientY };
      if (!on) return void (Math.hypot(q.clientX - x0, q.clientY - y0) < 10 && cb.current.onClick(d));
      const el = document.elementFromPoint(q.clientX, q.clientY)?.closest<HTMLElement>("[data-drop], .canvas");
      if (el) cb.current.onDrop(d, el.dataset.drop ?? "chao");
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", stop);
  }, []);
  const start = useCallback((it: ItemInstance, from: From) => begin(it, from), [begin]);
  const startRef = useCallback((ref: string, from: string) => begin(GHOST(ref), from, ref), [begin]);
  const ghost = drag && (
    <div className="ghost" style={{ transform: `translate(${drag.x - 26}px, ${drag.y - 26}px)` }}>
      <Icon of={drag.ref?.[0] === "s" ? "golpes" : "itens"} id={iconOf(drag.it.tpl)} />
    </div>
  );
  return { drag, start, startRef, ghost };
}

// ------------------------------------------------------------------ encaixe de item
export function Slot({ it, drop, hint, off, sel, onDown, onUse, tipNode, children }: { it?: ItemInstance | null; drop?: string; hint?: ReactNode; off?: boolean; sel?: boolean; onDown?: (e: PE) => void; onUse?: () => void; tipNode?: () => ReactNode; children?: ReactNode }) {
  if (!it) return <div className={`slot${sel ? " sel" : ""}`} data-drop={drop}>{hint}{children}</div>;
  const g = it.grade && it.grade !== "comum" ? GRADE_COLOR[it.grade] : undefined;
  return (
    <button
      className={`slot full${off ? " off" : ""}${sel ? " sel" : ""}`}
      style={g ? ({ "--g": g } as CSSProperties) : undefined}
      data-drop={drop}
      aria-label={nomeItem(it) + (it.qty > 1 ? ` ×${it.qty}` : "")}
      onPointerDown={onDown}
      onDoubleClick={onUse}
      onContextMenu={(e) => (e.preventDefault(), hideTip(), onUse?.())}
      onKeyDown={(e) => e.key === "Enter" && (e.stopPropagation(), onUse?.())}
      {...(tipNode ? tipFor(tipNode) : {})}
    >
      {g && <i className={`grade ${it.grade}`} />}
      <Icon of="itens" id={iconOf(it.tpl)} />
      {it.qty > 1 && <b>{it.qty}</b>}
      {!!it.sockets && <span className="furos" aria-hidden="true">{Array.from({ length: it.sockets }, (_, i) => <i key={i} className={it.engr?.[i] ? "on" : ""} />)}</span>}
      {!!(it.refine || tpl(it.tpl).ver) && <u className={`plus-n${(it.refine ?? 0) >= 7 ? " hot" : ""}`}>+{it.refine || tpl(it.tpl).ver}</u>}
      {children}
    </button>
  );
}

// ------------------------------------------------------------------ janela que se arrasta pela tarja
const POS = "valdera-janelas";
const loadPos = (): Record<string, [number, number]> => {
  try {
    return JSON.parse(localStorage.getItem(POS) ?? "{}");
  } catch {
    return {};
  }
};
export function Win({ id, title, className = "", paper, onClose, onFocus, z = 1, children }: { id: string; title: string; className?: string; paper?: boolean; onClose?: () => void; onFocus?: () => void; z?: number; children: ReactNode }) {
  const [off, setOff] = useState<[number, number]>(() => loadPos()[id] ?? [0, 0]);
  const box = useRef<HTMLElement>(null);
  // se a tela encolheu desde a última vez, volta pra dentro
  useEffect(() => {
    const fit = () => {
      const r = box.current?.getBoundingClientRect();
      if (r && (r.left < -r.width + 90 || r.left > innerWidth - 90 || r.top < -8 || r.top > innerHeight - 70)) setOff([0, 0]);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  const grab = (e: PE) => {
    if (e.button || (e.target as Element).closest("button") || matchMedia("(max-width: 979px), (max-height: 559px)").matches) return;
    const x0 = e.clientX - off[0], y0 = e.clientY - off[1], r = box.current!.getBoundingClientRect(), bx = r.left - off[0], by = r.top - off[1];
    let last = off;
    const move = (q: PointerEvent) => {
      last = [Math.max(80 - r.width - bx, Math.min(innerWidth - 80 - bx, q.clientX - x0)), Math.max(4 - by, Math.min(innerHeight - 60 - by, q.clientY - y0))];
      setOff(last);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      try {
        localStorage.setItem(POS, JSON.stringify({ ...loadPos(), [id]: last }));
      } catch {
        /* sem armazenamento: a posição só não fica guardada */
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  return (
    <section ref={box} className={`win ${paper ? "paper" : "leather"} w-${id} ${className}`} style={{ translate: `${off[0]}px ${off[1]}px`, zIndex: 20 + z }} onPointerDown={onFocus} role="dialog" aria-label={title}>
      <header onPointerDown={grab}>
        <h3>{title}</h3>
      </header>
      {onClose && <button className="x" aria-label="Fechar" onClick={onClose} />}
      <div className="body"><Barreira>{children}</Barreira></div>
    </section>
  );
}

// ------------------------------------------------------------------ miudezas
// a recarga do ataque básico: roda sozinha de um golpe ao outro, sem esperar a tela redesenhar. Golpe novo (a recarga subiu), giro novo
export function Giro({ cd, max }: { cd: number; max: number }) {
  const q = useRef({ cd: 0, n: 0, de: 0, max: 1 }), v = q.current;
  if (cd > v.cd + 0.08) (v.n++, (v.max = max), (v.de = max - cd)); v.cd = cd;
  return cd > 0 ? <u key={v.n} className="giro" style={{ animationDuration: `${v.max}s`, animationDelay: `${-v.de}s` }} /> : <i key="p" className="pop" />;
}
export function Btn({ main, small, children, onClick, ...p }: { main?: boolean; small?: boolean; children: ReactNode; onClick?: () => void; disabled?: boolean; title?: string }) {
  return (
    <button className={`btn${main ? " main" : ""}${small ? " small" : ""}`} {...p} onClick={() => (sfx.click(), onClick?.())}>
      {children}
    </button>
  );
}
export function Bar({ kind, now, max, children }: { kind: "hp" | "mp" | "imp" | "furia" | "xp" | "foe"; now: number; max: number; children?: ReactNode }) {
  const k = Math.max(0, Math.min(1, now / Math.max(1, max)));
  return (
    <div className={`bar ${kind}${kind === "hp" && k < 0.3 ? " low" : ""}`} role="progressbar" aria-valuenow={Math.round(k * 100)} aria-label={{ hp: "Vida", mp: "Mana", imp: "Ímpeto", furia: "Fúria", xp: "Experiência", foe: "Vida do alvo" }[kind]}>
      <i className="late" style={{ transform: `scaleX(${k})` }} />
      <i style={{ transform: `scaleX(${k})` }} />
      <span>{children}</span>
    </div>
  );
}
export const Coins = ({ n }: { n: number }) => (
  <span className="coins">
    <Icon of="itens" id="ouro" />
    {n.toLocaleString("pt-BR")}
  </span>
);
export const Check = ({ on, onChange, children }: { on: boolean; onChange: () => void; children: ReactNode }) => (
  <button className={`check${on ? " on" : ""}`} role="switch" aria-checked={on} onClick={() => (sfx.click(), onChange())}>
    <i />
    {children}
  </button>
);

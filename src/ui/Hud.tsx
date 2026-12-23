import { useEffect, useRef, useState } from "react";
import type { Game, Hud } from "@/game/Game";
import { ITEM_TPL } from "@/sim/data/items";
import { Bar, Icon, hideTip, tipFor } from "./kit";
import type { WinId } from "./Windows";

// Tudo que fica sempre na tela, por cima do mapa.
export type P = { game: Game; hud: Hud };

export function Me({ game, hud }: P) {
  const xp = hud.xpNeed ? hud.xp / hud.xpNeed : 0;
  return (
    <div className="me">
      <div className="face">
        {game.portrait && <img src={game.portrait} alt="" />}
        <i />
        <b title={`Nível ${hud.level}`}>{hud.level}</b>
      </div>
      <div className="vitals">
        <strong>{hud.name}</strong>
        <Bar kind="hp" now={hud.hp} max={hud.hpMax}>{hud.hp} / {hud.hpMax}</Bar>
        <Bar kind="mp" now={hud.mp} max={hud.mpMax}>{hud.mp} / {hud.mpMax}</Bar>
        <Bar kind="xp" now={xp} max={1}>{(xp * 100).toFixed(1)}%</Bar>
      </div>
      <div className="buffs">
        {hud.buffs.map((b) => (
          <span key={b.id} {...tipFor(() => <><h5>{b.name}</h5><p>Acaba em {Math.ceil(b.left)} s</p></>)}>
            <Icon of="golpes" id={b.id} label={b.name} />
            <b>{Math.ceil(b.left)}</b>
          </span>
        ))}
      </div>
    </div>
  );
}

// cor do nível do monstro perto do seu: cinza não rende, vermelho é perigo
export const threat = (mob: number, me: number) => (mob - me >= 5 ? "#ff6a52" : mob - me >= 2 ? "#ffb050" : mob - me >= -3 ? "#f6e6a8" : "#a8a49a");

export function Target({ game, hud }: P) {
  const t = hud.target;
  if (!t) return null;
  return (
    <div className={`target fine${t.boss ? " boss" : ""}`}>
      <Icon of="retratos" id={t.kind} />
      <div>
        <strong>
          {t.name} <em style={{ color: threat(t.level, hud.level) }}>nível {t.level}</em>
        </strong>
        <Bar kind="foe" now={t.hp} max={t.hpMax}>{t.hp.toLocaleString("pt-BR")} / {t.hpMax.toLocaleString("pt-BR")}</Bar>
      </div>
      <button className="x" aria-label="Largar o alvo" onClick={() => game.dropTarget()} />
    </div>
  );
}

const DOT: Record<string, string> = { mob: "#ff9a4a", angry: "#ff3320", npc: "#8fdcff" };
export function MiniMap({ game, hud, size, onMap }: P & { size: number; onMap: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const span = game.mini.ox > 0 ? 44 : 64; // metros visíveis
  useEffect(() => {
    const c = ref.current!.getContext("2d")!, S = size * 2, k = S / span, mp = game.mini;
    c.imageSmoothingEnabled = true;
    c.fillStyle = mp.ox > 0 ? "#120f12" : "#1f3322";
    c.fillRect(0, 0, S, S);
    const ox = hud.x - span / 2, oz = hud.z - span / 2;
    c.drawImage(mp.canvas, ox - mp.ox, oz - mp.oz, span, span, 0, 0, S, S);
    c.lineWidth = 2;
    c.strokeStyle = "#1a0f08";
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (const d of hud.dots) {
      let x = (d.x - ox) * k - S / 2, y = (d.z - oz) * k - S / 2;
      const mark = d.k === "offer" || d.k === "ready", r = Math.hypot(x, y), R = S / 2 - 18;
      if (r > R) {
        if (!mark || r > S * 1.6) continue; // missão perto da beirada fica presa na borda, mostrando o lado
        x *= R / r;
        y *= R / r;
      }
      if (mark) {
        c.font = "800 30px 'Alegreya Sans', sans-serif";
        c.lineWidth = 7;
        c.strokeText(d.k === "offer" ? "!" : "?", x + S / 2, y + S / 2);
        c.fillStyle = "#ffd23a";
        c.fillText(d.k === "offer" ? "!" : "?", x + S / 2, y + S / 2);
        c.lineWidth = 2;
        continue;
      }
      c.fillStyle = DOT[d.k];
      c.beginPath();
      c.arc(x + S / 2, y + S / 2, d.k === "npc" ? 4.5 : 5, 0, 7);
      c.fill();
      c.stroke();
    }
    // você: seta pro lado que está olhando
    c.save();
    c.translate(S / 2, S / 2);
    c.rotate(Math.PI - hud.facing);
    c.beginPath();
    for (const [x, y] of [[0, -13], [9, 10], [0, 5], [-9, 10]]) c.lineTo(x, y);
    c.closePath();
    c.fillStyle = "#fffbe8";
    c.lineWidth = 3;
    c.fill();
    c.stroke();
    c.restore();
  }, [hud, game, size, span]);
  return (
    <div className="mini">
      <canvas
        ref={ref}
        width={size * 2}
        height={size * 2}
        style={{ width: size, height: size }}
        aria-label="Minimapa: clique pra andar até lá"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          game.walk(Math.round(hud.x + ((e.clientX - r.left) / r.width - 0.5) * span), Math.round(hud.z + ((e.clientY - r.top) / r.height - 0.5) * span));
        }}
      />
      <i />
      <button className="place" onClick={onMap} {...tipFor(() => <><h5>Abrir o mapa</h5><p>Tecla M</p></>)}>
        <b>{hud.area}</b>
        <span>{hud.clock}</span>
      </button>
    </div>
  );
}

export function Tracker({ hud, open }: { hud: Hud; open: () => void }) {
  const list = hud.quests.filter((q) => !q.done);
  const fresh = !hud.quests.length;
  return (
    <div className="tracker">
      {fresh && (
        <div className="q">
          <b>Primeiros passos</b>
          <span>Fale com o Guarda Henrique, no portão. Ele tem trabalho pra você.</span>
        </div>
      )}
      {list.map((q) => (
        <button key={q.id} className={`q${q.ready ? " ready" : ""}`} onClick={open}>
          <b>{q.title}</b>
          {q.ready ? <span>Volte e fale com {q.giver}</span> : <span>{q.name} <em>{q.n} / {q.need}</em></span>}
          {!q.ready && q.need > 1 && <i><u style={{ transform: `scaleX(${q.n / q.need})` }} /></i>}
        </button>
      ))}
    </div>
  );
}

export function Nearby({ game, hud }: P) {
  if (!hud.battle.length) return null;
  return (
    <div className="nearby">
      {hud.battle.slice(0, 6).map((b) => (
        <button key={b.id} className={b.target ? "on" : ""} onClick={() => game.selectMob(b.id)}>
          <Icon of="retratos" id={b.kind} />
          <span>
            {b.name} <em style={{ color: threat(b.level, hud.level) }}>{b.level}</em>
            <i><u style={{ transform: `scaleX(${b.frac})` }} /></i>
          </span>
        </button>
      ))}
    </div>
  );
}

const POTS = ["pocao-vida-p", "pocao-mana-p", "pocao-vida-m", "pocao-mana-m"];
export function Hotbar({ game, hud }: P) {
  const [hit, setHit] = useState(-1);
  // tecla apertada afunda o botão, igual ao clique
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const n = /^Digit([1-8])$/.exec(e.code);
      if (!n || (e.target as HTMLElement).tagName === "INPUT") return;
      setHit(e.type === "keydown" ? +n[1] - 1 : -1);
    };
    window.addEventListener("keydown", k);
    window.addEventListener("keyup", k);
    return () => (window.removeEventListener("keydown", k), window.removeEventListener("keyup", k));
  }, []);
  return (
    <div className="hotbar">
      {hud.spells.map((s, i) => (
        <button
          key={s.id}
          className={`slot sp${hud.mp < s.mp ? " nomp" : ""}${hit === i ? " hit" : ""}`}
          aria-label={s.name}
          onClick={() => (hideTip(), game.hotkey(i))}
          {...tipFor(() => (
            <>
              <h5>{s.name}</h5>
              <p className="cost"><span>{s.mp} de mana</span><span>recarga {s.max} s</span></p>
              <p>{s.desc}</p>
            </>
          ))}
        >
          <Icon of="golpes" id={s.id} />
          {s.cd > 0 ? <u style={{ background: `conic-gradient(#0000 ${(1 - s.cd / s.max) * 360}deg, #0a0604d0 0)` }} /> : <i className="pop" />}
          {s.cd > 0 && <strong>{s.cd < 1 ? s.cd.toFixed(1).replace(".", ",") : Math.ceil(s.cd)}</strong>}
          <em>{i + 1}</em>
        </button>
      ))}
      <span className="gap" />
      {POTS.map((id, i) => {
        const n = game.ch.count(id), t = ITEM_TPL[id];
        return (
          <button key={id} className={`slot sp${n ? "" : " none"}${hit === i + 4 ? " hit" : ""}`} aria-label={`${t.name}: ${n}`} onClick={() => (hideTip(), game.hotkey(i + 4))} {...tipFor(() => <><h5>{t.name}</h5><p>{t.desc}</p><p className="dim">{n ? `Você tem ${n}.` : "Você não tem. A Berta vende na entrada da cidade."}</p></>)}>
            <Icon of="itens" id={id} />
            <em>{i + 5}</em>
            <b>{n}</b>
          </button>
        );
      })}
    </div>
  );
}

const MENU: [WinId, string, string, string][] = [
  ["personagem", "personagem", "Personagem", "C"], ["mochila", "mochila", "Mochila", "B"], ["missoes", "missoes", "Missões", "L"], ["mapa", "mapa", "Mapa", "M"], ["conversa", "conversa", "Conversa", ""], ["opcoes", "opcoes", "Opções", "Esc"],
];
export function Menu({ hud, open, toggle }: { hud: Hud; open: WinId[]; toggle: (w: WinId) => void }) {
  const ready = hud.quests.some((q) => q.ready);
  return (
    <nav className="micro" aria-label="Janelas">
      {MENU.map(([id, icon, name, key]) => (
        <button key={id} className={`m-${id}${open.includes(id) ? " on" : ""}`} aria-label={name} aria-pressed={open.includes(id)} onClick={() => (hideTip(), toggle(id))} {...tipFor(() => <><h5>{name}</h5>{key && <p>Tecla {key}</p>}{id === "personagem" && hud.points > 0 && <p className="good">{hud.points} pontos pra distribuir</p>}</>)}>
          <Icon of="menu" id={icon} />
          {id === "personagem" && hud.points > 0 && <b>{hud.points}</b>}
          {id === "missoes" && ready && <b>!</b>}
        </button>
      ))}
    </nav>
  );
}

export function Toasts({ hud }: { hud: Hud }) {
  return (
    <div className="toasts" aria-live="polite">
      {hud.toasts.map((t) => (
        <div key={t.id} style={{ opacity: Math.min(1, (4 - t.t) * 2) }}>
          <Icon of="itens" id={t.icon} />
          <span style={{ color: t.color }}>{t.text}</span>
        </div>
      ))}
    </div>
  );
}

export function Chat({ game, hud, big }: P & { big?: boolean }) {
  const [tab, setTab] = useState<"tudo" | "local" | "combate">("tudo");
  const [text, setText] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const lines = hud.log.filter((l) => tab === "tudo" || l.ch === tab);
  const last = lines[lines.length - 1]?.id;
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [last, tab]);
  return (
    <div className={`chat${big ? " big" : ""}`}>
      <nav>
        {(["tudo", "local", "combate"] as const).map((t) => (
          <button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>
            {t === "tudo" ? "Tudo" : t === "local" ? "Local" : "Combate"}
          </button>
        ))}
      </nav>
      <div className="lines" ref={box}>
        {lines.map((l) => (
          <p key={l.id} style={{ color: l.color }}>
            <s>{l.time}</s> {l.text}
          </p>
        ))}
      </div>
      <input
        value={text}
        maxLength={90}
        placeholder={big ? "Diga algo" : "Enter pra falar"}
        aria-label="Mensagem"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            game.speak(text);
            setText("");
            e.currentTarget.blur();
          } else if (e.key === "Escape") e.currentTarget.blur();
          e.stopPropagation();
        }}
      />
    </div>
  );
}

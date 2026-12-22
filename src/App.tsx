import { useEffect, useRef, useState, type ReactNode } from "react";
import { isMuted, setMuted, unlockAudio } from "@/game/audio";
import { Game, type Hud } from "@/game/Game";
import { deleteCharacter, loadCharacter, newCharacter, saveCharacter, type CharacterData } from "@/sim/character";
import { CLASSES, PRIMARY_NAMES } from "@/sim/data/classes";
import { ITEM_TPL, tpl } from "@/sim/data/items";
import { MAP_HALF } from "@/sim/data/vale";
import { INV_H, INV_W } from "@/sim/inventory";
import { GRADE_COLOR, GRADE_NAME, fmtStat, itemStats, meetsReq } from "@/sim/stats";
import type { ClassId, EquipSlot, ItemInstance, Primary, StatKey } from "@/sim/types";

export default function App() {
  const [char, setChar] = useState<CharacterData | null>(null);
  return char ? <Play data={char} onExit={() => setChar(null)} /> : <Start onStart={setChar} />;
}

// ------------------------------------------------------------------ entrada
function Start({ onStart }: { onStart: (d: CharacterData) => void }) {
  const [saved] = useState(() => loadCharacter());
  const [creating, setCreating] = useState(!saved);
  const [sure, setSure] = useState(false);
  const [name, setName] = useState("");
  const [cls, setCls] = useState<ClassId>("guerreiro");
  const [busy, setBusy] = useState(false);
  const ok = name.trim().length >= 3;
  const go = (d: CharacterData) => {
    setBusy(true);
    unlockAudio();
    setTimeout(() => onStart(d), 60); // deixa o "carregando" aparecer antes de montar o mundo
  };
  const create = () => {
    if (!ok) return;
    const d = newCharacter(name.trim(), cls);
    saveCharacter(d);
    go(d);
  };
  return (
    <div className="start">
      <div className="box start-box">
        <h1>Valdera</h1>
        <p className="sub">clássico · mundo em quadrados</p>
        {busy ? (
          <p className="loading">Montando o Vale do Trigal…</p>
        ) : !creating && saved ? (
          <>
            <button className="btn main" onClick={() => go(saved)}>
              Entrar com {saved.name}
              <small>
                {CLASSES[saved.cls].name}, nível {saved.level}
              </small>
            </button>
            <button className="btn" onClick={() => (sure ? (deleteCharacter(), setCreating(true)) : setSure(true))}>
              {sure ? "Apagar o atual e criar outro" : "Criar outro personagem"}
            </button>
          </>
        ) : (
          <>
            <label>
              Nome do personagem
              <input value={name} maxLength={14} autoFocus onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && create()} placeholder="3 a 14 letras" />
            </label>
            <div className="classes">
              {(Object.keys(CLASSES) as ClassId[]).map((c) => (
                <button key={c} className={`btn cls${cls === c ? " on" : ""}`} onClick={() => setCls(c)}>
                  {CLASSES[c].name}
                  <small>{CLASSES[c].desc}</small>
                </button>
              ))}
            </div>
            <button className="btn main" disabled={!ok} onClick={create}>
              Entrar no mundo
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ jogo
type Mode = "desk" | "port" | "land";
const mode = (): Mode => (window.innerWidth >= 980 && window.innerHeight >= 560 ? "desk" : window.innerWidth > window.innerHeight ? "land" : "port");
type Tab = "bag" | "equip" | "skills" | "battle" | "chat";

function Play({ data, onExit }: { data: CharacterData; onExit: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [hud, setHud] = useState<Hud | null>(null);
  const [m, setM] = useState<Mode>(mode);
  const [tab, setTab] = useState<Tab>("bag");
  const [sel, setSel] = useState<{ it: ItemInstance; from: "bag" | EquipSlot | "loot"; x: number; y: number } | null>(null);
  const [help, setHelp] = useState(data.level === 1 && data.xp === 0);
  const [muted, setMute] = useState(isMuted());

  useEffect(() => {
    const g = new Game(host.current!, data);
    setGame(g);
    g.start();
    const poll = setInterval(() => setHud(g.getHud()), 90);
    const rs = () => setM(mode());
    const hide = () => g.save();
    window.addEventListener("resize", rs);
    window.addEventListener("pagehide", hide);
    return () => {
      clearInterval(poll);
      window.removeEventListener("resize", rs);
      window.removeEventListener("pagehide", hide);
      g.dispose();
    };
  }, [data]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.code === "Escape") setSel(null), setHelp(false);
      if (e.code === "Enter" && (e.target as HTMLElement).tagName !== "INPUT") {
        document.querySelector<HTMLInputElement>(".chat input")?.focus();
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  const ui = game && hud ? { game, hud } : null;
  const pick = (it: ItemInstance, from: "bag" | EquipSlot | "loot") => (e: React.MouseEvent) => setSel({ it, from, x: e.clientX, y: e.clientY });
  const panels: Record<Tab, [string, ReactNode]> | null = ui && {
    bag: ["Mochila", <Bag {...ui} onPick={pick} />],
    equip: ["Equipamento", <Equip {...ui} onPick={pick} />],
    skills: ["Habilidades", <Skills {...ui} />],
    battle: ["Batalha", <Battle {...ui} />],
    chat: ["Conversa", <Chat {...ui} />],
  };
  const win = (t: Tab, extra?: ReactNode) => (
    <section className={`box win w-${t}`}>
      <h4>
        {panels![t][0]}
        {extra}
      </h4>
      {panels![t][1]}
    </section>
  );

  return (
    <div className={`play ${m}`}>
      <div className="view">
        <div className="canvas" ref={host} />
        {ui && (
          <>
            {hud!.banner && (
              <div className="banner" style={{ opacity: Math.min(1, hud!.banner.k * 4, (3.4 - hud!.banner.k) * 2) }}>
                {hud!.banner.text}
                {hud!.banner.sub && <small>{hud!.banner.sub}</small>}
              </div>
            )}
            {hud!.warn && <div className="warn">{hud!.warn}</div>}
            <div className="top-left">
              {m !== "desk" && <Bars {...ui} />}
              <div className="buffs">
                {hud!.buffs.map((b) => (
                  <span key={b.id} title={b.name}>
                    {b.name} <b>{Math.ceil(b.left)}s</b>
                  </span>
                ))}
              </div>
              {hud!.quests.map((q) => (
                <div key={q.title} className={`quest${q.ready ? " ready" : ""}`}>
                  <b>{q.title}</b>
                  {q.ready ? "Volte pra receber" : `${q.name}: ${q.n}/${q.need}`}
                </div>
              ))}
            </div>
            {m !== "desk" && (
              <div className="top-right">
                <MiniMap {...ui} size={92} />
                <button className="btn tiny" onClick={() => setHelp(true)}>
                  ?
                </button>
              </div>
            )}
            {hud!.corpse && <Loot {...ui} onPick={pick} />}
            {hud!.talk && <TalkBox {...ui} />}
            {hud!.dead && (
              <div className="modal">
                <div className="box dead">
                  <h2>Você morreu</h2>
                  <p>
                    {hud!.dead.by} foi forte demais. Você perdeu {hud!.dead.loss} de experiência.
                  </p>
                  <button className="btn main" onClick={() => game!.respawn()}>
                    Voltar ao portão
                  </button>
                </div>
              </div>
            )}
          </>
        )}
        {help && (
          <div className="modal" onClick={() => setHelp(false)}>
            <div className="box help" onClick={(e) => e.stopPropagation()}>
              <h2>Como jogar</h2>
              <dl>
                <dt>Andar</dt>
                <dd>{m === "desk" ? "WASD ou setas (Q e E nas diagonais), ou clique no chão" : "toque no chão; segure pra ir andando"}</dd>
                <dt>Atacar</dt>
                <dd>{m === "desk" ? "clique no monstro ou aperte Espaço; ele bate sozinho" : "toque no monstro; ele bate sozinho"}</dd>
                <dt>Golpes</dt>
                <dd>{m === "desk" ? "1 a 4 · poções em 5 e 6" : "botões embaixo da tela"}</dd>
                <dt>Saque</dt>
                <dd>{m === "desk" ? "clique no corpo, ou G pega tudo por perto" : "toque no corpo do monstro"}</dd>
                <dt>Conversar</dt>
                <dd>{m === "desk" ? 'clique na pessoa, ou diga "oi" no chat (Enter)' : "toque na pessoa"}</dd>
              </dl>
              <p>Comece pelo Guarda Henrique, no portão: ele tem trabalho pra você.</p>
              <button className="btn main" onClick={() => setHelp(false)}>
                Jogar
              </button>
            </div>
          </div>
        )}
      </div>

      {ui && <Hotbar {...ui} />}
      {ui && m === "desk" && (
        <aside>
          <section className="box win w-map">
            <h4>
              {hud!.area}
              <s>{hud!.clock}</s>
            </h4>
            <MiniMap {...ui} size={152} />
          </section>
          {win("equip")}
          <div className="box w-bars">
            <Bars {...ui} />
          </div>
          {win("skills")}
          {win("battle", <button className={`mini${hud!.follow ? " on" : ""}`} onClick={() => game!.toggleFollow()} title="Seguir o alvo automaticamente (F)">seguir</button>)}
          {win("bag", <s className="gold">{hud!.gold.toLocaleString("pt-BR")} de ouro</s>)}
        </aside>
      )}
      {ui && m === "desk" && (
        <section className="box w-chat">
          <Chat {...ui} />
          <div className="tools">
            <button className="btn tiny" onClick={() => setHelp(true)}>Ajuda</button>
            <button className="btn tiny" onClick={() => (setMuted(!muted), setMute(!muted))}>{muted ? "Som: não" : "Som: sim"}</button>
            <button className="btn tiny" onClick={onExit}>Sair</button>
          </div>
        </section>
      )}
      {ui && m !== "desk" && (
        <div className="sheet">
          <nav>
            {(Object.keys(panels!) as Tab[]).map((t) => (
              <button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>
                {t === "equip" ? "Equipar" : t === "skills" ? "Atributos" : panels![t][0]}
                {t === "battle" && hud!.battle.length > 0 && <b>{hud!.battle.length}</b>}
                {t === "skills" && hud!.points > 0 && <b>+</b>}
              </button>
            ))}
          </nav>
          <div className={`box win w-${tab}`}>{panels![tab][1]}</div>
        </div>
      )}
      {sel && ui && <ItemCard {...ui} sel={sel} close={() => setSel(null)} />}
    </div>
  );
}

type P = { game: Game; hud: Hud };
type Pick = (it: ItemInstance, from: "bag" | EquipSlot | "loot") => (e: React.MouseEvent) => void;

// ------------------------------------------------------------------ peças
function Bars({ hud }: P) {
  const xp = hud.xpNeed ? hud.xp / hud.xpNeed : 0;
  return (
    <div className="bars">
      <div className="bar hp">
        <u style={{ width: `${(hud.hp / hud.hpMax) * 100}%` }} />
        <span>
          {hud.hp} / {hud.hpMax}
        </span>
      </div>
      <div className="bar mp">
        <u style={{ width: `${(hud.mp / hud.mpMax) * 100}%` }} />
        <span>
          {hud.mp} / {hud.mpMax}
        </span>
      </div>
      <div className="bar xp" title={`${hud.xp} / ${hud.xpNeed} de experiência`}>
        <u style={{ width: `${xp * 100}%` }} />
        <span>
          Nível {hud.level} · {(xp * 100).toFixed(1)}%
        </span>
      </div>
    </div>
  );
}

function Slot({ game, it, onClick, onUse, empty, dim }: { game: Game; it?: ItemInstance | null; onClick?: (e: React.MouseEvent) => void; onUse?: () => void; empty?: string; dim?: boolean }) {
  if (!it) return <div className="slot">{empty && <em>{empty}</em>}</div>;
  const g = it.grade && it.grade !== "comum" ? GRADE_COLOR[it.grade] : null;
  return (
    <button className={`slot full${dim ? " dim" : ""}`} style={g ? { boxShadow: `inset 0 0 0 1px ${g}, inset 0 0 12px ${g}66` } : undefined} title={tpl(it.tpl).name} onClick={onClick} onDoubleClick={onUse} onContextMenu={(e) => (e.preventDefault(), onUse?.())}>
      <img src={game.icons.get(it.tpl)} alt={tpl(it.tpl).name} draggable={false} />
      {it.qty > 1 && <b>{it.qty}</b>}
    </button>
  );
}

function Bag({ game, hud, onPick }: P & { onPick: Pick }) {
  const inv = game.ch.d.inv;
  const cells = [];
  for (let y = 0; y < INV_H; y++)
    for (let x = 0; x < INV_W; x++) {
      const it = inv.find((e) => e.x === x && e.y === y)?.item;
      cells.push(<Slot key={x + "," + y} game={game} it={it} dim={!!it && !!tpl(it.tpl).slot && !meetsReq(it, game.ch.prim, hud.level, game.ch.d.cls)} onClick={it && onPick(it, "bag")} onUse={it && (() => game.use(it.uid))} />);
    }
  return <div className="grid bag">{cells}</div>;
}

const EQ: [EquipSlot | null, string][] = [
  [null, ""], ["head", "cabeça"], ["shoulders", "ombros"],
  ["weapon", "arma"], ["chest", "peito"], ["offhand", "escudo"],
  ["hands", "mãos"], ["legs", "pernas"], ["feet", "pés"],
];
function Equip({ game, onPick }: P & { onPick: Pick }) {
  const s = game.ch.stats;
  return (
    <div className="equip">
      <div className="grid eq">
        {EQ.map(([slot, label], i) => (slot ? <Slot key={slot} game={game} it={game.ch.d.equip[slot]} empty={label} onClick={game.ch.d.equip[slot] && onPick(game.ch.d.equip[slot]!, slot)} onUse={() => game.unequip(slot)} /> : <div key={i} className="slot bagi"><img src={game.icons.get("mochila")} alt="" /></div>))}
      </div>
      <div className="stats">
        <span>Ataque <b>{Math.round(s.atk)}</b></span>
        <span>Defesa <b>{Math.round(s.def)}</b></span>
      </div>
    </div>
  );
}

function Skills({ game, hud }: P) {
  const p = game.ch.prim, s = game.ch.stats;
  return (
    <div className="skills">
      {(["for", "vit", "des", "int"] as Primary[]).map((k) => (
        <div key={k}>
          {PRIMARY_NAMES[k]} <b>{p[k]}</b>
          {hud.points > 0 && <button className="mini on" onClick={() => game.allocate(k)} aria-label={`Aumentar ${PRIMARY_NAMES[k]}`}>+</button>}
        </div>
      ))}
      {hud.points > 0 ? <div className="pts">{hud.points} pontos pra distribuir</div> : <hr />}
      <div>Precisão <b>{Math.round(s.acc)}</b></div>
      <div>Crítico <b>{Math.round(s.critRate)}%</b></div>
      {s.block > 0 ? <div>Bloqueio <b>{Math.round(s.block)}%</b></div> : <div>Esquiva <b>{Math.round(s.eva)}</b></div>}
    </div>
  );
}

const MOB_TINT: Record<string, string> = { lobo: "#8d8a84", javali: "#7a5c42", urso: "#6a4a34" };
function Battle({ game, hud }: P) {
  if (!hud.battle.length) return <p className="empty">Ninguém por perto.</p>;
  return (
    <div className="battle">
      {hud.battle.map((b) => (
        <button key={b.id} className={b.target ? "on" : ""} onClick={() => game.selectMob(b.id)}>
          <svg viewBox="0 0 20 20">
            <path d={b.kind === "lobo" ? "M3 2l4 5h6l4-5v9l-4 5-3 2-3-2-4-5z" : b.kind === "javali" ? "M3 5l3 1c2-2 6-2 8 0l3-1-1 4c1 4-2 8-6 8s-7-4-6-8z" : "M3 6a3 3 0 0 1 5-2h4a3 3 0 1 1 5 2c2 6-2 12-7 12S1 12 3 6z"} fill={MOB_TINT[b.kind]} stroke="#000" />
            <circle cx="7.4" cy="10" r="1.1" fill="#ffd84a" />
            <circle cx="12.6" cy="10" r="1.1" fill="#ffd84a" />
          </svg>
          <span>
            {b.name} <em>{b.level}</em>
            <i>
              <u style={{ width: `${b.frac * 100}%`, background: b.frac > 0.6 ? "#3fdc4a" : b.frac > 0.3 ? "#f0c832" : "#ff4a2e" }} />
            </i>
          </span>
        </button>
      ))}
    </div>
  );
}

function MiniMap({ game, hud, size }: P & { size: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const span = 72; // metros visíveis
  useEffect(() => {
    const c = ref.current!.getContext("2d")!, S = size * 2, k = S / span;
    c.imageSmoothingEnabled = false;
    c.fillStyle = "#1a2a1c";
    c.fillRect(0, 0, S, S);
    const ox = hud.x - span / 2, oz = hud.z - span / 2;
    c.drawImage(game.minimap, ox + MAP_HALF, oz + MAP_HALF, span, span, 0, 0, S, S);
    const dot = (x: number, z: number, r: number, col: string) => {
      c.fillStyle = "#000";
      c.fillRect((x - ox) * k - r - 1, (z - oz) * k - r - 1, r * 2 + 2, r * 2 + 2);
      c.fillStyle = col;
      c.fillRect((x - ox) * k - r, (z - oz) * k - r, r * 2, r * 2);
    };
    for (const d of hud.dots) dot(d.x, d.z, 3, d.c);
    dot(hud.x, hud.z, 5, "#ffffff");
  }, [hud, game, size]);
  return (
    <canvas
      ref={ref}
      className="map"
      width={size * 2}
      height={size * 2}
      style={{ width: size, height: size }}
      title="Clique pra andar até lá"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        game.walk(Math.round(hud.x + ((e.clientX - r.left) / r.width - 0.5) * span), Math.round(hud.z + ((e.clientY - r.top) / r.height - 0.5) * span));
      }}
    />
  );
}

// desenho de cada golpe (traço grosso, lido de relance)
const GLYPH: Record<string, string> = {
  brutal: "M7 25L23 9l-2-4 6 0 0 6-4-2M6 20l6 6M4 28l4-4",
  giro: "M16 5a11 11 0 1 1-10 6M6 4v8h8M16 12v8M12 16h8",
  investida: "M4 10h9M3 16h12M4 22h9M15 7l11 9-11 9",
  grito: "M5 13v6l5 0 8 6V7l-8 6zM22 12c2 2 2 6 0 8M25 8c4 4 4 12 0 16",
  sagrado: "M16 3v18M10 9h12M16 21v7M6 26l3-3M26 26l-3-3",
  cura: "M16 6v20M6 16h20",
  consagrar: "M6 24h20M9 20h14M16 4v12M11 9h10",
  escudo: "M16 4l10 4v8c0 7-5 10-10 12C11 26 6 23 6 16V8z",
};
function Hotbar({ game, hud }: P) {
  const pots = ["pocao-vida-p", "pocao-mana-p", "pocao-vida-m", "pocao-mana-m"];
  return (
    <div className="box hotbar">
      {hud.spells.map((s, i) => (
        <button key={s.id} className={`slot sp${hud.mp < s.mp ? " nomp" : ""}`} title={`${s.name} (${s.mp} de mana)\n${s.desc}`} onClick={() => game.hotkey(i)}>
          <svg viewBox="0 0 32 32">
            <path d={GLYPH[s.id]} fill="none" stroke={s.color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {s.cd > 0 && <u style={{ height: `${(s.cd / s.max) * 100}%` }} />}
          {s.cd > 0 && <strong>{Math.ceil(s.cd)}</strong>}
          <em>{i + 1}</em>
          <b>{s.mp}</b>
        </button>
      ))}
      <span className="gap" />
      {pots.map((id, i) => {
        const n = game.ch.count(id);
        return (
          <button key={id} className={`slot sp${n ? "" : " none"}`} title={ITEM_TPL[id].name + "\n" + ITEM_TPL[id].desc} onClick={() => game.hotkey(i + 4)}>
            <img src={game.icons.get(id)} alt={ITEM_TPL[id].name} draggable={false} />
            <em>{i + 5}</em>
            <b>{n}</b>
          </button>
        );
      })}
    </div>
  );
}

function Chat({ game, hud }: P) {
  const [tab, setTab] = useState<"tudo" | "local" | "combate">("tudo");
  const [text, setText] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const lines = hud.log.filter((l) => tab === "tudo" || l.ch === tab);
  const last = lines[lines.length - 1]?.id;
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [last, tab]);
  return (
    <div className="chat">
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
            {l.time} {l.text}
          </p>
        ))}
      </div>
      <input
        value={text}
        maxLength={90}
        placeholder="Diga algo (Enter)"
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

// ------------------------------------------------------------------ janelas sobre o mapa
function Loot({ game, hud, onPick }: P & { onPick: Pick }) {
  const c = hud.corpse!;
  return (
    <section className="box win float loot">
      <h4>
        {c.name} <button className="mini" onClick={() => game.closeCorpse()} aria-label="Fechar">×</button>
      </h4>
      <div className="grid">
        {c.gold > 0 && (
          <button className="slot full" title={`${c.gold} de ouro`} onClick={() => game.take("gold")}>
            <img src={game.icons.get("ouro")} alt="Ouro" />
            <b>{c.gold}</b>
          </button>
        )}
        {c.items.map((it) => (
          <Slot key={it.uid} game={game} it={it} onClick={onPick(it, "loot")} onUse={() => game.take(it.uid)} />
        ))}
      </div>
      <button className="btn main" onClick={() => game.take("all")}>
        Pegar tudo
      </button>
    </section>
  );
}

function TalkBox({ game, hud }: P) {
  const t = hud.talk!;
  return (
    <section className="box win float talk">
      <h4>
        {t.name} · {t.role} <button className="mini" onClick={() => game.closeTalk()} aria-label="Fechar">×</button>
      </h4>
      <p>{t.text}</p>
      {t.sells.length > 0 && (
        <div className="shop">
          {t.sells
            .filter((id) => !ITEM_TPL[id].classes || ITEM_TPL[id].classes!.includes(game.ch.d.cls))
            .map((id) => (
              <div key={id}>
                <img src={game.icons.get(id)} alt="" />
                <span>
                  {ITEM_TPL[id].name}
                  <small>{ITEM_TPL[id].desc ?? `Nível ${ITEM_TPL[id].level}`}</small>
                </span>
                <button className="btn tiny" disabled={hud.gold < game.buyPrice(id)} onClick={() => game.buy(id)}>
                  {game.buyPrice(id)}
                </button>
                {ITEM_TPL[id].stack && (
                  <button className="btn tiny" disabled={hud.gold < game.buyPrice(id) * 10} onClick={() => game.buy(id, 10)}>
                    ×10
                  </button>
                )}
              </div>
            ))}
        </div>
      )}
      {t.buys && <p className="hint">Pra vender, toque num item da mochila.</p>}
      {(t.quest === "offer" || t.quest === "ready") && (
        <button className="btn main" onClick={() => game.questAnswer()}>
          {t.quest === "ready" ? "Receber recompensa" : /\d/.test(t.text) ? "Aceitar" : "Tem trabalho pra mim?"}
        </button>
      )}
    </section>
  );
}

function ItemCard({ game, hud, sel, close }: P & { sel: { it: ItemInstance; from: "bag" | EquipSlot | "loot"; x: number; y: number }; close: () => void }) {
  const { it, from } = sel, t = tpl(it.tpl);
  const st = Object.entries(itemStats(it)) as [StatKey, number][];
  const act = (f: () => void) => () => (f(), close());
  const x = Math.max(8, Math.min(sel.x - 120, window.innerWidth - 256)), up = sel.y > window.innerHeight * 0.5;
  const can = !t.slot || meetsReq(it, game.ch.prim, hud.level, game.ch.d.cls);
  return (
    <div className="veil" onClick={close}>
      <div className="box card" style={{ left: x, ...(up ? { bottom: window.innerHeight - sel.y + 14 } : { top: sel.y + 14 }) }} onClick={(e) => e.stopPropagation()}>
        <h3 style={{ color: GRADE_COLOR[it.grade ?? "comum"] }}>{t.name}</h3>
        {it.grade && <p className="dim">{GRADE_NAME[it.grade]} · nível {t.level}</p>}
        {t.desc && <p>{t.desc}</p>}
        {st.map(([k, v]) => (
          <p key={k}>{fmtStat(k, v)}</p>
        ))}
        {t.req && <p className={can ? "dim" : "bad"}>Requer {Object.entries(t.req).map(([k, v]) => `${PRIMARY_NAMES[k as Primary]} ${v}`).join(", ")}{t.classes?.length === 1 ? ` · só ${CLASSES[t.classes[0]].name}` : ""}</p>}
        <div className="acts">
          {from === "loot" && <button className="btn main" onClick={act(() => game.take(it.uid))}>Pegar</button>}
          {from === "bag" && hud.talk?.buys && <button className="btn main" onClick={act(() => game.sell(it.uid))}>Vender por {game.sellPrice(it) * it.qty}</button>}
          {from === "bag" && !hud.talk?.buys && (t.slot || t.heal) && <button className="btn main" disabled={!can} onClick={act(() => game.use(it.uid))}>{t.slot ? "Equipar" : "Usar"}</button>}
          {from === "bag" && !hud.talk?.buys && <button className="btn" onClick={act(() => game.discard(it.uid))}>Jogar fora</button>}
          {from !== "bag" && from !== "loot" && from !== "weapon" && <button className="btn main" onClick={act(() => game.unequip(from as EquipSlot))}>Tirar</button>}
        </div>
      </div>
    </div>
  );
}

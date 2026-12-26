import { CONJUNTO, degraus } from "@/sim/data/conjuntos";
import { useEffect, useRef, useState, type PointerEvent as PE, type ReactNode } from "react";
import { sfx } from "@/game/audio";
import { Som } from "./Som";
import { Graficos } from "./Graficos";
import { Controls } from "@/Start";
import { NIVEL_T, OFICIOS } from "@/sim/data/oficios";
import { regioesDe } from "./Oficios";
import { TRAIN_NAME } from "@/sim/data/skills";
import { CLASSES, PRIMARY_NAMES, attrCost } from "@/sim/data/classes";
import { CAVE_ENTRANCES, FLOORS, floorAt } from "@/sim/data/caves";
import { ITEM_TPL, iconOf, slotsOf, tpl } from "@/sim/data/items";
import { QUESTS } from "@/sim/data/people";
import { AREAS } from "@/sim/data/vale";
import { LUGARES } from "@/sim/data/estrada";
import { LUGARES_B } from "@/sim/data/baixada";
import { LUGARES_F } from "@/sim/data/brejo";
import { LUGARES_D } from "@/sim/data/breu";
import { LUGARES_M } from "@/sim/data/morro";
import { mapaDe } from "@/sim/data/passagens";
import { CELEIRO_ENTRADA } from "@/sim/data/celeiro";
import { CRIPTA_ENTRADA } from "@/sim/data/cripta";
import { FORTIM_ENTRADA } from "@/sim/data/fortim";
import { MOINHO_ENTRADA } from "@/sim/data/moinho";
import { ESCONDERIJO_ENTRADA } from "@/sim/data/esconderijo";
import { MINA_ENTRADA } from "@/sim/data/mina";
import { LIDER_A_CADA, MODO, RENDA } from "@/sim/data/spots";
import { MONSTERS } from "@/sim/data/monsters";
import { threat } from "./Hud";
import { INV_H, INV_W } from "@/sim/inventory";
import { GRADE_COLOR, GRADE_NAME, PCT_STATS, STAT_NAMES, engraveValue, fmtStat, itemStats, meetsReq } from "@/sim/stats";
import type { ClassId, EquipSlot, ItemInstance, Primary, StatKey } from "@/sim/types";
import { Btn, Check, Coins, Icon, Slot, tipFor, type Drag, type From } from "./kit";
import type { P } from "./Hud";

export type WinId = "personagem" | "habilidades" | "mochila" | "oficios" | "missoes" | "mapa" | "opcoes" | "conversa" | "ajuda" | "prova";
export type Start = (it: ItemInstance, from: From) => (e: PE) => void;
const SLOT_NAME: Record<EquipSlot, string> = { head: "Cabeça", chest: "Peito", shoulders: "Ombros", hands: "Mãos", legs: "Pernas", feet: "Pés", weapon: "Arma", offhand: "Mão esquerda", back: "Costas", neck: "Colar", ring1: "Anel", ring2: "Anel", ring3: "Anel", ring4: "Anel", ear1: "Brinco", ear2: "Brinco", wrist1: "Bracelete", wrist2: "Bracelete" };
export const itemName = (it: ItemInstance) => tpl(it.tpl).name + (it.refine ? ` +${it.refine}` : "");

// ------------------------------------------------------------------ ficha do item (dica e cartão)
// degraus de um conjunto: os já alcançados ficam acesos
function SetInfo({ id, n, magic }: { id: string; n: number; magic: boolean }) {
  return (
    <ul className="set">
      <li className="t">Conjunto {CONJUNTO[id].de} <b>{n}/6</b></li>
      {degraus(id, magic).map(([q, k, v], i) => <li key={i} className={n >= q ? "on" : ""}><span>{q} peças</span>{fmtStat(k, v)}</li>)}
    </ul>
  );
}
export function ItemInfo({ game, hud, it, from, price }: P & { it: ItemInstance; from: From | "loja" | "obra"; price?: number }) {
  const t = tpl(it.tpl), st = itemStats(it), can = !t.slot || meetsReq(it, game.ch.prim, hud.level, game.ch.d.cls);
  // anel, brinco e bracelete: compara com o espaço que ele ocuparia
  const opts = t.slot ? slotsOf(t.slot) : [], worn = opts.length ? (opts.every((k) => game.ch.d.equip[k]) || opts.length === 1 ? game.ch.d.equip[opts[0]] : null) : null, cmp = worn && worn.uid !== it.uid && from !== "obra" && !opts.includes(from as EquipSlot) ? itemStats(worn) : null;
  const keys = [...new Set([...Object.keys(st), ...(cmp ? Object.keys(cmp) : [])])] as StatKey[];
  const base = new Set(Object.keys(t.base ?? {}));
  return (
    <div className="info">
      <h5 style={{ color: GRADE_COLOR[it.grade ?? "comum"] }}>{itemName(it)}</h5>
      <p className="dim">{t.kind === "acc" ? `${SLOT_NAME[t.slot!]} · acessório · nível ${t.level}` : t.slot ? `${SLOT_NAME[t.slot]} · ${GRADE_NAME[it.grade ?? "comum"]} · nível ${t.level}` : t.kind === "potion" ? "Poção" : "Material"}</p>
      {t.desc && <p>{t.desc}</p>}
      {t.arm && <p className="arm">{TRAIN_NAME[t.arm.train]}: um golpe a cada {t.arm.time.toLocaleString("pt-BR")} s{t.arm.range > 1 ? `, alcance ${t.arm.range}` : ""}{cmp && tpl(worn!.tpl).arm!.time !== t.arm.time && <em className={t.arm.time < tpl(worn!.tpl).arm!.time ? "good" : "bad"}> {t.arm.time < tpl(worn!.tpl).arm!.time ? "▲ mais rápida" : "▼ mais lenta"}</em>}</p>}
      {keys.length > 0 && (
        <ul>
          {keys.map((k) => {
            const v = st[k] ?? 0, d = cmp ? v - (cmp[k] ?? 0) : 0, r = Math.round(d * 10) / 10;
            return (
              <li key={k} className={base.has(k) ? "" : "mod"}>
                {st[k] ? fmtStat(k, v) : <span className="dim">{STAT_NAMES[k]}</span>}
                {cmp && Math.abs(r) >= (PCT_STATS.has(k) ? 0.1 : 0.5) && <em className={d > 0 ? "good" : "bad"}>{d > 0 ? "▲" : "▼"} {PCT_STATS.has(k) ? Math.abs(r) + "%" : Math.round(Math.abs(d))}</em>}
              </li>
            );
          })}
        </ul>
      )}
      {(it.sockets ?? 0) > 0 && (
        <ul className="engr">
          {Array.from({ length: it.sockets! }, (_, i) => {
            const g = it.engr?.[i];
            return <li key={i} className={g ? "on" : ""}><span>{g ? `${STAT_NAMES[g.stat]} gravado` : "encaixe vazio"}</span>{g && <span>+{engraveValue(g.stat, g.lv, t.level).toLocaleString("pt-BR")}{PCT_STATS.has(g.stat) ? "%" : ""}</span>}</li>;
          })}
        </ul>
      )}
      {t.set && <SetInfo id={t.set} n={game.ch.sets[t.set] ?? 0} magic={!!CLASSES[game.ch.d.cls].magic} />}
      {it.chis && <p className="dim">Já levou o Cinzel</p>}
      {t.slot?.startsWith("ring") && (t.base?.critDmg || t.base?.critRate) && <p className="dim">Teto dos 4 anéis juntos: {t.base.critDmg ? "33% de dano crítico" : "10% de taxa crítica"}</p>}
      {cmp && <p className="dim">Comparado com {itemName(worn!)}</p>}
      {t.req && (
        <p className={can ? "dim" : "bad"}>
          Requer {[`nível ${t.level}`, ...Object.entries(t.req).map(([k, v]) => `${v} de ${PRIMARY_NAMES[k as Primary]}`)].join(", ")}
          {t.classes?.length === 1 ? ` · só ${CLASSES[t.classes[0]].name}` : ""}
        </p>
      )}
      {price !== undefined ? <p className="price"><Coins n={price} /></p> : from === "bag" && <p className="price dim">Vale <Coins n={game.sellPrice(it) * it.qty} /></p>}
    </div>
  );
}
const HINT: Record<string, string> = { bag: "Botão direito: usar ou vestir", loot: "Botão direito: pegar", eq: "Botão direito: tirar" };
const itemTip = (p: P, it: ItemInstance, from: From) => () => (
  <>
    <ItemInfo {...p} it={it} from={from} />
    <p className="hint">{from === "bag" && p.hud.talk?.service === "armazem" ? "Botão direito: guardar" : from === "bag" && p.hud.talk?.buys ? "Botão direito: vender" : HINT[from] ?? HINT.eq}</p>
  </>
);

// ------------------------------------------------------------------ mochila
export function Bag({ game, hud, start, drag }: P & { start: Start; drag: Drag | null }) {
  const inv = game.ch.d.inv, cells: ReactNode[] = [];
  for (let y = 0; y < INV_H; y++)
    for (let x = 0; x < INV_W; x++) {
      const it = inv.find((e) => e.x === x && e.y === y)?.item;
      const off = !!it && !!tpl(it.tpl).slot && !meetsReq(it, game.ch.prim, hud.level, game.ch.d.cls);
      cells.push(<Slot key={`${x},${y}`} it={it} drop={`bag:${x},${y}`} off={off || drag?.it.uid === it?.uid} onDown={it && start(it, "bag")} onUse={it && (() => game.use(it.uid))} tipNode={it && itemTip({ game, hud }, it, "bag")} />);
    }
  return (
    <>
      <div className="grid bag">{cells}</div>
      <footer className="foot">
        <Coins n={hud.gold} />
        <button className="sort" onClick={() => (sfx.open(), game.sortBag())}>Organizar</button>
        <span className="dim">{inv.length} de {INV_W * INV_H}</span>
      </footer>
    </>
  );
}

// ------------------------------------------------------------------ personagem
const LEFT: EquipSlot[] = ["head", "shoulders", "chest", "hands"], RIGHT: EquipSlot[] = ["weapon", "offhand", "legs", "feet"], ACCS_ROW: EquipSlot[] = ["back", "neck", "ear1", "ear2", "wrist1", "ring1", "ring2", "ring3", "ring4", "wrist2"];
const WHAT: Record<Primary, string> = {
  for: "+2 de ataque. Armas e escudos pesados pedem Força.",
  vit: "+14 de vida, defesa e recuperação de vida. Armaduras pedem Vitalidade.",
  des: "Precisão, esquiva, velocidade de ataque e um pouco de crítico e de ataque.",
  int: "+8 de mana, recuperação de mana, resistência mágica e força dos buffs e das curas.",
};
// a Caçadora puxa o arco com a Destreza e o Mago bate com a Inteligência
const what = (cls: ClassId, k: Primary) =>
  cls === "cacador" && k === "des" ? "+1,7 de ataque com o arco, precisão, esquiva, crítico e velocidade de ataque. Arcos e roupas de couro pedem Destreza."
  : cls === "cacador" && k === "for" ? "+0,8 de ataque com o arco, que também pede um pouco de Força."
  : cls === "mago" && k === "int" ? "+2,4 de ataque mágico, +8 de mana, recuperação de mana e força dos buffs. Cajados e roupas de tecido pedem Inteligência."
  : cls === "mago" && k === "for" ? "Quase não ajuda o Mago."
  : cls === "mago" && k === "des" ? "Precisão, esquiva, velocidade de ataque e um pouco de crítico."
  : WHAT[k];
export function Character({ game, hud, start, drag }: P & { start: Start; drag: Drag | null }) {
  const c = useRef<HTMLCanvasElement>(null), yaw = useRef(0.35), s = game.ch.stats, p = game.ch.prim;
  useEffect(() => {
    let raf = 0, last = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - last < 40) return; // 25 quadros por segundo bastam aqui
      game.doll.draw(c.current!, yaw.current, Math.min(0.08, (t - last) / 1000));
      last = t;
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [game]);
  const turn = (e: PE) => {
    const x0 = e.clientX, y0 = yaw.current;
    const move = (q: PointerEvent) => (yaw.current = y0 + (q.clientX - x0) * 0.014);
    const up = () => (window.removeEventListener("pointermove", move), window.removeEventListener("pointerup", up));
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const wants = drag && !drag.ref && tpl(drag.it.tpl).slot ? slotsOf(tpl(drag.it.tpl).slot!) : [];
  const cell = (k: EquipSlot) => {
    const it = game.ch.d.equip[k], off = !!it && !meetsReq(it, game.ch.prim, hud.level, game.ch.d.cls);
    return <Slot key={k} it={it} drop={`eq:${k}`} sel={wants.includes(k)} off={off} hint={<small>{SLOT_NAME[k]}</small>} onDown={it && start(it, k)} onUse={() => game.unequip(k)} tipNode={it && itemTip({ game, hud }, it, k)} />;
  };
  const row = (n: string, v: string) => <div key={n}><span>{n}</span><b>{v}</b></div>;
  return (
    <div className="char">
      <div className="doll">
        <div className="col">{LEFT.map(cell)}</div>
        <canvas ref={c} onPointerDown={turn} aria-label="Seu personagem: arraste pra girar" />
        <div className="col">{RIGHT.map(cell)}</div>
      </div>
      <div className="accs">{ACCS_ROW.map(cell)}</div>
      <p className="who">{hud.cls}, nível {hud.level}</p>
      {Object.entries(game.ch.sets).filter(([, n]) => n > 1).map(([id, n]) => (
        <p key={id} className="setline" {...tipFor(() => <SetInfo id={id} n={n} magic={!!CLASSES[game.ch.d.cls].magic} />)}>Conjunto {CONJUNTO[id].de}, {n} de 6 peças</p>
      ))}
      <hr />
      <div className="prims">
        {(["for", "vit", "des", "int"] as Primary[]).map((k) => (
          <div key={k} {...tipFor(() => <><h5>{PRIMARY_NAMES[k]}</h5><p>{what(game.ch.d.cls, k)}</p><p className="dim">O próximo custa {attrCost(p[k]) === 1 ? "1 ponto" : `${attrCost(p[k])} pontos`}.</p></>)}>
            <Icon of="menu" id={k} />
            <span>{PRIMARY_NAMES[k]}</span>
            <b>{p[k]}</b>
            {hud.points >= attrCost(p[k]) && <button className="plus" aria-label={`Aumentar ${PRIMARY_NAMES[k]}`} onClick={() => (sfx.click(), game.allocate(k))}>+</button>}
          </div>
        ))}
      </div>
      {hud.points > 0 && <p className="points">{hud.points === 1 ? "1 ponto pra distribuir" : `${hud.points} pontos pra distribuir`}</p>}
      <div className="sums">
        {CLASSES[game.ch.d.cls].magic ? row("Ataque mágico", String(Math.round(s.matk))) : row("Ataque", String(Math.round(s.atk)))}
        {row("Defesa", String(Math.round(s.def)))}
        {row("Precisão", String(Math.round(s.acc)))}
        {row("Esquiva", String(Math.round(s.eva)))}
        {row("Crítico", `${Math.round(s.critRate)}%`)}
        {row("Dano crítico", `+${Math.round(s.critDmg)}%`)}
        {row("Bloqueio", `${Math.round(s.block)}%`)}
        {row("Vel. de ataque", `+${Math.round(s.atkSpd)}%`)}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ missões
export function Quests({ hud }: P) {
  const list = [...hud.quests].sort((a, b) => +a.done - +b.done);
  const [sel, setSel] = useState<string | null>(null);
  if (!list.length)
    return (
      <div className="none">
        <p>Nenhuma missão aceita ainda.</p>
        <p>Quem tem trabalho aparece com <b>!</b> em cima da cabeça e no minimapa. O primeiro é o Guarda Henrique, no portão de Tresvias.</p>
      </div>
    );
  const q = list.find((e) => e.id === sel) ?? list[0], d = QUESTS.find((e) => e.id === q.id)!;
  return (
    <div className="quests">
      <ul>
        {list.map((e) => (
          <li key={e.id}>
            <button className={`${e === q ? "on" : ""}${e.done ? " done" : ""}`} onClick={() => (sfx.click(), setSel(e.id))}>
              {e.title}
              <small>{e.done ? "concluída" : e.ready ? "pronta pra entregar" : `${e.n} de ${e.need}`}</small>
            </button>
          </li>
        ))}
      </ul>
      <article>
        <h4>{q.title}</h4>
        <p>{q.done ? d.thanks : q.ready ? `Trabalho feito. Volte e fale com ${q.giver}.` : d.ask}</p>
        {!q.done && <p className="goal"><Icon of="retratos" id={d.monster} /> {q.name} <b>{q.n} / {q.need}</b></p>}
        <hr />
        <p className="reward">
          <span>{q.done ? "Recebido" : "Recompensa"}</span>
          <Coins n={d.gold} />
          <span>{d.xp.toLocaleString("pt-BR")} XP</span>
          {d.item && <span className="gift" {...tipFor(() => <h5>{ITEM_TPL[d.item![0]].name}</h5>)}><Icon of="itens" id={iconOf(d.item[0])} label={ITEM_TPL[d.item[0]].name} />{d.item[1] > 1 && `×${d.item[1]}`}</span>}
        </p>
        <p className="dim">Pedido de {q.giver}</p>
      </article>
    </div>
  );
}

// ------------------------------------------------------------------ mapa
// nome vai em cima do ponto; se já tem outro lugar logo ali em cima, vai embaixo
const LOW = new Set(AREAS.filter((a) => [...AREAS, ...CAVE_ENTRANCES].some((b) => b.name !== a.name && Math.abs(b.x - a.x) < 48 && a.z - b.z >= -4 && a.z - b.z < 46 && a.z < 135) || CAVE_ENTRANCES.some((b) => b.name === a.name)).map((a) => a.name));
export function WorldMap({ game, hud }: P) {
  const ref = useRef<HTMLCanvasElement>(null), mp = game.mini, S = mp.canvas.width;
  const fl = FLOORS[floorAt(hud.x, hud.z)], mapa = hud.mapa, norte = !fl && mapa === "estrada";
  // os lugares de caça deste mapa, do mais fraco ao mais forte
  const spots = fl ? [] : game.world.spots.filter((s) => mapaDe(s.zone.z) === mapa).sort((a, b) => a.zone.levels[0] - b.zone.levels[0] || a.zone.levels[1] - b.zone.levels[1]);
  const quem = (z: (typeof spots)[number]["zone"]) => z.mix ?? [[z.monster, z.groupSize[1]] as [string, number]];
  const areas = fl ? [] : { vale: AREAS, estrada: LUGARES, morro: LUGARES_M, baixada: LUGARES_B, breu: LUGARES_D, brejo: LUGARES_F }[mapa].filter((a) => !spots.some((s) => s.name === a.name));
  useEffect(() => {
    const c = ref.current!.getContext("2d")!;
    c.imageSmoothingEnabled = true;
    c.clearRect(0, 0, 960, 960);
    c.filter = fl ? "sepia(.5) brightness(1.5)" : "sepia(.62) saturate(1.05) contrast(.96) brightness(1.42)";
    c.drawImage(mp.canvas, 0, 0, 960, 960);
    c.filter = "none";
    // onde caçar o que as missões pedem
    if (!fl)
      for (const q of hud.quests.filter((e) => !e.done && !e.ready))
        for (const z of spots.map((s) => s.zone).filter((e) => quem(e).some(([m]) => m === QUESTS.find((d) => d.id === q.id)!.monster))) {
          c.beginPath();
          c.arc(((z.x - mp.ox) / S) * 960, ((z.z - mp.oz) / S) * 960, (z.radius / S) * 960, 0, 7);
          c.fillStyle = "#b0281e30";
          c.strokeStyle = "#8a1a14";
          c.lineWidth = 4;
          c.setLineDash([12, 9]);
          c.fill();
          c.stroke();
        }
    c.setLineDash([]);
  }, [mp.canvas, S, mp.ox, mp.oz, fl, hud.quests.map((q) => `${q.id}${q.ready}${q.done}`).join()]);
  const pos = (x: number, z: number) => ({ left: `${((x - mp.ox) / S) * 100}%`, top: `${((z - mp.oz) / S) * 100}%` });
  return (
    <>
      <div className="chart">
        <canvas
          ref={ref}
          width={960}
          height={960}
          aria-label="Clique pra andar até lá"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            game.walk(Math.round(mp.ox + ((e.clientX - r.left) / r.width) * S), Math.round(mp.oz + ((e.clientY - r.top) / r.height) * S));
          }}
        />
        {areas.map((a) => <span key={a.name} className={`area${LOW.has(a.name) ? " low" : ""}`} style={pos(Math.max(mp.ox + S * 0.075, Math.min(mp.ox + S * 0.925, a.x)), Math.max(mp.oz + S * 0.06, a.z))}>{a.name}</span>)}
        {!fl && mapa === "vale" && CAVE_ENTRANCES.map((a) => <span key={a.id} className="cave" style={pos(a.x, a.z)} {...tipFor(() => <><h5>{a.name}</h5><p>Entrada de caverna</p></>)} />)}
        {!fl && regioesDe(mapa).map((r, i) => {
          const perto = spots.some((s) => Math.hypot(s.zone.x - r.x, s.zone.z - r.z) < S * 0.05) ? S * 0.045 : 0; // sai de baixo do número do lugar de caça
          return (
            <button key={"r" + i} className="coleta" style={pos(r.x + perto, r.z + perto * 0.8)} aria-label={`${OFICIOS[r.of].ponto[r.tier]}. Ir até lá`} onClick={() => game.walk(r.x, r.z)} {...tipFor(() => <><h5>{OFICIOS[r.of].ponto[r.tier]}</h5><p>{OFICIOS[r.of].nome}, a partir do nível {NIVEL_T[r.tier]}</p></>)}>
              <Icon of="itens" id={`ferr-${r.of}-1`} />
            </button>
          );
        })}
        {spots.map((s, i) => (
          <button
            key={s.id}
            className="spot"
            style={{ ...pos(s.zone.x, s.zone.z), "--c": threat(s.zone.levels[1], hud.level) } as React.CSSProperties}
            aria-label={`${s.name}, níveis ${s.zone.levels.join(" a ")}. Ir até lá`}
            onClick={() => game.walk(s.zone.x, s.zone.z)}
            {...tipFor(() => (
              <>
                <h5>{i + 1}. {s.name}</h5>
                <p>Níveis {s.zone.levels[0]} a {s.zone.levels[1]} · {s.zone.groups} bandos</p>
                <p>{quem(s.zone).map(([m, n]) => `${n > 1 ? `${n} × ` : ""}${MONSTERS[m].name}`).join(", ")}</p>
                <p className="good">{RENDA[s.renda].nome}</p>
                <p>{MODO[s.modo]}. {s.dica}</p>
                <p className="dim">Líder: {s.lider}{s.boss ? ", está lá agora!" : ` (${s.due ? LIDER_A_CADA : s.kills}/${LIDER_A_CADA} abates)`}</p>
              </>
            ))}
          >
            <b>{i + 1}</b>
            {!areas.some((a) => Math.hypot(a.x - s.zone.x, a.z - s.zone.z) < 32) && <i>{s.name}</i>}
          </button>
        ))}
        {mapa === "morro" && <span className="cave" style={pos(ESCONDERIJO_ENTRADA[0], ESCONDERIJO_ENTRADA[1])} {...tipFor(() => <><h5>Esconderijo dos Bandidos</h5><p>Masmorra, níveis 23 a 25, três andares e quatro chefes. Armas do Cofre (dano crítico) e o conjunto do Carcereiro</p></>)} />}
        {mapa === "baixada" && <span className="cave" style={pos(CRIPTA_ENTRADA[0], CRIPTA_ENTRADA[1])} {...tipFor(() => <><h5>Cripta da Vila Velha</h5><p>Masmorra, níveis 20 a 22, três andares e quatro chefes. Armas mágicas e o conjunto do Caminhante</p></>)} />}
        {mapa === "morro" && <span className="cave" style={pos(FORTIM_ENTRADA[0], FORTIM_ENTRADA[1])} {...tipFor(() => <><h5>Fortim Abandonado</h5><p>Masmorra de desafio, níveis 25 a 28, três andares e quatro chefes. Cada chefe aparece uma vez por dia, com Cinzel e pergaminho raro</p></>)} />}
        {mapa === "brejo" && <span className="cave" style={pos(MOINHO_ENTRADA[0], MOINHO_ENTRADA[1])} {...tipFor(() => <><h5>Moinho Submerso</h5><p>Masmorra de desafio, níveis 34 a 37, três andares e quatro chefes. Cada chefe aparece uma vez por dia, com Cinzel e pergaminho raro</p></>)} />}
        {norte && <span className="cave" style={pos(MINA_ENTRADA[0], MINA_ENTRADA[1])} {...tipFor(() => <><h5>Mina do Corvo</h5><p>Masmorra, níveis 14 a 18, três andares e três chefes</p></>)} />}
        {norte && <span className="cave" style={pos(CELEIRO_ENTRADA[0], CELEIRO_ENTRADA[1])} {...tipFor(() => <><h5>Celeiro Abandonado</h5><p>Masmorra de garimpo, níveis 17 a 20, três andares e três chefes. Cai muito bronze e ferro</p></>)} />}
        {hud.dots.filter((d) => d.k === "offer" || d.k === "ready").map((d, i) => <span key={i} className="qm" style={pos(d.x, d.z)}>{d.k === "offer" ? "!" : "?"}</span>)}
        {fl && <><span className="stair" style={pos(...fl.up)}>▲</span>{fl.down && <span className="stair" style={pos(...fl.down)}>▼</span>}</>}
        <span className="you" style={{ ...pos(hud.x, hud.z), rotate: `${Math.PI - hud.facing}rad` }} />
      </div>
      <p className="legend">{fl ? `${fl.name}, ${-fl.depth}º andar. ▲ sobe${fl.down ? ", ▼ desce" : ""}.` : "Os números são os lugares de caça: passe o mouse pra ver o que tem, clique pra andar até lá. As ferramentas mostram onde se coleta. ! é missão e o tracejado mostra onde caçar o que ela pede."}</p>
    </>
  );
}

// ------------------------------------------------------------------ opções
export function Options({ game, hud, near, setNear, help, exit, close }: P & { near: boolean; setNear: (v: boolean) => void; help: () => void; exit: () => void; close: () => void }) {
  return (
    <div className="opts">
      <Som />
      <hr />
      <Graficos game={game} />
      <hr />
      <Check on={hud.follow} onChange={() => game.toggleFollow()}>Seguir o alvo sozinho <small>tecla F</small></Check>
      <Check on={near} onChange={() => setNear(!near)}>Lista de monstros por perto</Check>
      <hr />
      <Btn onClick={help}>Como jogar</Btn>
      <Btn onClick={exit}>Salvar e sair</Btn>
      <Btn main onClick={close}>Voltar ao jogo</Btn>
    </div>
  );
}
export const Help = ({ touch, close }: { touch: boolean; close: () => void }) => (
  <>
    <Controls touch={touch} />
    <Btn main onClick={close}>Jogar</Btn>
  </>
);

// ------------------------------------------------------------------ saque, conversa e loja
export function Loot({ game, hud, start }: P & { start: Start }) {
  const c = hud.corpse!;
  return (
    <>
      <div className="grid">
        {c.gold > 0 && (
          <button className="slot full" aria-label={`${c.gold} de ouro`} onClick={() => (sfx.coin(), game.take("gold"))} {...tipFor(() => <h5>{c.gold} de ouro</h5>)}>
            <Icon of="itens" id="ouro" />
            <b>{c.gold}</b>
          </button>
        )}
        {c.items.map((it) => <Slot key={it.uid} it={it} onDown={start(it, "loot")} onUse={() => game.take(it.uid)} tipNode={itemTip({ game, hud }, it, "loot")} />)}
      </div>
      <Btn main onClick={() => game.take("all")}>Pegar tudo</Btn>
    </>
  );
}

export function Talk({ game, hud }: P) {
  const t = hud.talk!, q = t.quest === "offer" || t.quest === "ready";
  return (
    <div className="says">
      <div className="bust"><Icon of="retratos" id={t.id} /></div>
      <div>
        <h4>{t.name} <small>{t.role}</small></h4>
        <p>{t.text}</p>
        <div className="row">
          {q && <Btn main onClick={() => game.questAnswer()}>{t.quest === "ready" ? "Receber recompensa" : t.pediu ? "Aceitar" : "Tem trabalho pra mim?"}</Btn>}
          {t.viagem.map((v) => <Btn key={v.to + !!v.voo} main disabled={hud.gold < v.cost} onClick={() => game.leva(v)}>{v.voo ? "Voar" : "Ir"} para {v.nome} ({v.cost} de ouro)</Btn>)}
          <Btn onClick={() => game.closeTalk()}>Até logo</Btn>
        </div>
      </div>
    </div>
  );
}

export function Shop({ game, hud }: P) {
  const t = hud.talk!;
  return (
    <>
      <ul className="shop" data-drop="loja">
        {t.sells.filter((id) => !ITEM_TPL[id].classes || ITEM_TPL[id].classes!.includes(game.ch.d.cls)).map((id) => {
          const i = ITEM_TPL[id], cost = game.buyPrice(id), it = { uid: "loja-" + id, tpl: id, qty: 1, ...(i.slot && i.kind !== "acc" ? { grade: "comum" as const, mods: [], sockets: 0, refine: 0 } : {}) } as ItemInstance;
          const buy = (n: number) => () => (sfx.coin(), game.buy(id, n));
          return (
            <li key={id} {...tipFor(() => <ItemInfo game={game} hud={hud} it={it} from="loja" price={cost} />)}>
              <Slot it={it} />
              <span>{i.name}<Coins n={cost} /></span>
              <Btn small disabled={hud.gold < cost} onClick={buy(1)}>Comprar</Btn>
              {i.stack && <Btn small disabled={hud.gold < cost * 10} onClick={buy(10)}>×10</Btn>}
            </li>
          );
        })}
      </ul>
      <footer className="foot">
        <Coins n={hud.gold} />
        {t.buys && <span className="dim">Pra vender, arraste um item da mochila pra cá.</span>}
      </footer>
    </>
  );
}

// ------------------------------------------------------------------ cartão com as ações do item
export function ItemCard({ game, hud, sel, close, place }: P & { sel: Drag; close: () => void; place: (ref: string) => void }) {
  const { it, from } = sel, t = tpl(it.tpl), can = !t.slot || meetsReq(it, game.ch.prim, hud.level, game.ch.d.cls);
  const [sure, setSure] = useState(false);
  const act = (f: () => void) => () => (f(), close());
  const up = sel.y > innerHeight * 0.5, worn = from !== "bag" && from !== "loot" && from !== "cofre", store = hud.talk?.service === "armazem";
  return (
    <div className="veil" onPointerDown={close}>
      <div className="card fine" style={{ left: Math.max(8, Math.min(sel.x - 130, innerWidth - 276)), ...(up ? { bottom: innerHeight - sel.y + 16 } : { top: sel.y + 16 }) }} onPointerDown={(e) => e.stopPropagation()}>
        <ItemInfo game={game} hud={hud} it={it} from={from} />
        <div className="row">
          {from === "loot" && <Btn main onClick={act(() => game.take(it.uid))}>Pegar</Btn>}
          {from === "cofre" && <Btn main onClick={act(() => game.withdraw(it.uid))}>Tirar</Btn>}
          {from === "bag" && store && <Btn main onClick={act(() => game.deposit(it.uid))}>Guardar</Btn>}
          {from === "bag" && hud.talk?.buys && <Btn main onClick={act(() => (sfx.coin(), game.sell(it.uid)))}>Vender</Btn>}
          {from === "bag" && !hud.talk?.buys && !store && (t.slot || t.heal || t.comida) && <Btn main disabled={!can} onClick={act(() => game.use(it.uid))}>{t.slot ? "Vestir" : t.comida ? "Comer" : "Usar"}</Btn>}
          {from === "bag" && !hud.talk?.buys && (t.heal || t.comida) && <Btn onClick={act(() => place("i:" + t.id))}>Pôr no atalho</Btn>}
          {from === "bag" && !hud.talk?.buys && <Btn onClick={sure ? act(() => game.discard(it.uid)) : () => setSure(true)}>{sure ? "Jogar mesmo?" : "Jogar fora"}</Btn>}
          {worn && from !== "weapon" && <Btn main onClick={act(() => game.unequip(from as EquipSlot))}>Tirar</Btn>}
        </div>
      </div>
    </div>
  );
}

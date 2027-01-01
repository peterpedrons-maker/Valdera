import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { COR_REFORCO } from "@/game/reforco-cor";
import { OndeAchar } from "./Onde";
import { sfx } from "@/game/audio";
import { quanto, nomeDe } from "@/sim/coleta";
import { DESPERTAR, DESPERTAR_BASE, DESPERTAR_MAX, LENDAS } from "@/sim/data/fabrico";
import { RECURSO } from "@/sim/data/oficios";
import { ESS_MAX, PASSA_PERDE, REFINE_MAX, bencaosPra, chanceRefino, custoPassa, extraRefino, faltaTxt, impedeDespertar, impedePassar, lendaDe, engravable, engraveChance, engraveGold, fallTo, levelOdds, refinable, refineCost, socketed, stoneOf, type CraftResult } from "@/sim/craft";
import { SCROLL_NAME, scrollId, tierOf } from "@/sim/data/extras";
import { ITEM_TPL, iconOf, tpl } from "@/sim/data/items";
import { PCT_STATS, STAT_NAMES, corItem, engraveValue, itemStats } from "@/sim/stats";
import type { ItemInstance, StatKey } from "@/sim/types";
import { VAULT_H, VAULT_W } from "@/sim/vault";
import { Btn, Check, Coins, Icon, Slot, tipFor, type Drag, type From } from "./kit";
import type { P } from "./Hud";
import { Bag, ItemInfo, itemName, type Start } from "./Windows";

// Balcão de quem trabalha com itens: Ferreiro (refino), Gravador (encaixes) e armazém.

const pct = (v: number) => `${Math.round(v)}%`;
const list = (game: P["game"], ok: (it: ItemInstance) => boolean) => [...Object.values(game.ch.d.equip).filter((i): i is ItemInstance => !!i && ok(i)), ...game.ch.d.inv.map((e) => e.item).filter(ok)];

// peças que dá pra trabalhar, uma por linha: primeiro o que está no corpo, depois a mochila
const Pinos = ({ it }: { it: ItemInstance }) => { const n = it.sockets ?? 0; return n ? <span className="pinos" aria-label={`${n} encaixe${n > 1 ? "s" : ""}, ${it.engr?.filter(Boolean).length ?? 0} com runa`}>{Array.from({ length: n }, (_, k) => <i key={k} className={it.engr?.[k] ? "on" : ""} />)}</span> : null; };
function Picker({ game, hud, items, sel, pick, none }: P & { items: ItemInstance[]; sel: ItemInstance | null; pick: (uid: string) => void; none: string }) {
  const worn = new Set(Object.values(game.ch.d.equip).map((i) => i?.uid));
  if (!items.length) return <p className="none">{none}</p>;
  return (
    <ul className="lista-p">
      {items.map((it) => (
        <li key={it.uid}><button className={sel?.uid === it.uid ? "on" : ""} aria-pressed={sel?.uid === it.uid} onClick={() => (sfx.click(), pick(it.uid))} {...tipFor(() => <ItemInfo game={game} hud={hud} it={it} from="obra" />)}>
          <Icon of="itens" id={iconOf(it.tpl)} /><span><b style={{ color: it.grade && it.grade !== "comum" ? corItem(it) : undefined }}>{tpl(it.tpl).name}{it.refine ? ` +${it.refine}` : ""}</b><small>{worn.has(it.uid) ? <em>Vestido</em> : "Mochila"} · nível {tpl(it.tpl).level}<Pinos it={it} /></small></span>
        </button></li>
      ))}
    </ul>
  );
}
const Have = ({ game, hud, id, need }: { game: P["game"]; hud?: P["hud"]; id: string; need: number }) => {
  const n = quanto(game.ch, id);
  return (
    <span className={`have${n < need ? " bad" : ""}`} {...tipFor(() => <><h5>{tpl(id).name}</h5><p>{tpl(id).desc}</p>{hud && <OndeAchar game={game} hud={hud} id={id} />}</>)}>
      <Icon of="itens" id={iconOf(id)} label={tpl(id).name} />
      {need} <small>de {n}</small>
    </span>
  );
};
// resultado que pisca e some
function useResult() {
  const [r, setR] = useState<{ ok: boolean; text: string; k: number } | null>(null);
  useEffect(() => {
    if (!r) return;
    const t = setTimeout(() => setR(null), 3600);
    return () => clearTimeout(t);
  }, [r]);
  const put = (c: CraftResult) => setR({ ok: c.ok && c.done, text: c.ok ? c.text : c.reason, k: Math.random() });
  return [r && <p key={r.k} className={`result ${r.ok ? "good" : "bad"}`} role="status">{r.text}</p>, put] as const;
}

// ------------------------------------------------------------------ reforço: a bigorna
// Um lugar pra peça, um pra cada material, o preço e o martelo. A peça vem arrastada da mochila (ou do corpo), com o botão direito ou tocando na lista.
export const naBigorna: { poe: ((uid: string) => void) | null } = { poe: null };
// o risco em palavras: número nenhum, só o que esperar
const RISCO: [number, string, string][] = [[100, "Não falha", "seguro"], [75, "Quase sempre dá certo", "seguro"], [40, "Pode falhar", "meio"], [15, "Falha mais do que acerta", "risco"], [5, "Muito difícil", "risco"], [0, "Coisa de lenda", "lenda"]];
const NIVEIS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
function Casa({ id, nome, tem, pede, on, pega, obriga }: { id: string; nome: string; tem: number; pede: number; on: boolean; pega?: () => void; obriga?: boolean }) {
  const falta = tem < pede;
  return (
    <button type="button" className={`casa${on ? " on" : ""}${falta ? " falta" : ""}`} aria-pressed={obriga ? undefined : on} disabled={obriga || falta} onClick={pega} aria-label={`${nome}: ${obriga ? `pede ${pede}, você tem ${tem}` : falta ? "você não tem" : on ? "em uso" : "não está em uso"}`} {...tipFor(() => <><h5>{tpl(id).name}</h5><p>{tpl(id).desc}</p><p className="dim">{obriga ? `Pede ${pede}. Você tem ${tem}.` : falta ? "Você não tem." : on ? "Clique pra tirar." : "Clique pra pôr."}</p></>)}>
      <span className="buraco">{(on || obriga) && <Icon of="itens" id={iconOf(id)} label={nome} />}{!on && !obriga && <i>+</i>}{(on || obriga) && <b className={falta ? "bad" : ""}>{obriga ? `${Math.min(tem, 9999)}/${pede}` : pede}</b>}</span>
      <small>{nome}</small>{!obriga && <small className="dim">{falta ? "não tem" : `tem ${tem}`}</small>}
    </button>
  );
}
export function Forge({ game, hud }: P) {
  const [uid, setUid] = useState<string | null>(game.ch.d.equip.weapon?.uid ?? null), [bless, setBless] = useState(false), [precise, setPrecise] = useState(false), [oil, setOil] = useState(false), [bate, setBate] = useState(false), [fim, setFim] = useState<{ ok: boolean; text: string; k: number } | null>(null), relogio = useRef(0);
  const items = list(game, refinable), it = items.find((q) => q.uid === uid) ?? null;
  const escolhe = (u: string) => { if (bate) return; if (list(game, refinable).some((q) => q.uid === u)) sfx.click(), setUid(u), setFim(null); else sfx.crack(); };
  useEffect(() => { naBigorna.poe = escolhe; return () => { naBigorna.poe = null; }; });
  useEffect(() => () => clearTimeout(relogio.current), []);
  useEffect(() => { if (!fim) return; const t = setTimeout(() => setFim(null), 3200); return () => clearTimeout(t); }, [fim]);
  const r = it?.refine ?? 0, max = r >= REFINE_MAX, c = it && !max ? refineCost(it) : null, t = it ? tierOf(tpl(it.tpl).level) : "baixo", B = `bencao-${t}`, X = `precisao-${t}`, O = `oleo-tempera-${t}`, cada = bencaosPra(r);
  const nb = quanto(game.ch, B), nx = quanto(game.ch, X), no = quanto(game.ch, O), useO = oil && no > 0, useB = bless && cada > 0 && nb >= cada, useX = precise && nx > 0, risco = RISCO.find(([n]) => chanceRefino(r, { precise: useX, oil: useO }) >= n)!, to = fallTo(r);
  const now = it && itemStats(it), next = it && !max ? itemStats({ ...it, refine: r + 1 }) : null, up = next ? (Object.keys(tpl(it!.tpl).base ?? {}) as StatKey[]).filter((k) => next[k] !== now![k]) : [];
  const mais = it && !max ? extraRefino(it) : [], faltam = mais.find(([id, n]) => quanto(game.ch, id) < n);
  const pode = !!c && !bate && hud.gold >= c.gold && quanto(game.ch, stoneOf(it!)) >= c.stones && !mais.some(([id, n]) => quanto(game.ch, id) < n);
  // três marteladas, e só então se sabe: o pedido sai junto com a última
  const martela = () => { if (!pode) return; setBate(true), setFim(null), sfx.forge(), (relogio.current = window.setTimeout(() => game.refine(it!.uid, useB, useX, useO, (q) => (setBate(false), setFim({ ok: q.ok && q.done, text: q.ok ? q.text : q.reason, k: Math.random() }))), 1050)); };
  useEffect(() => { if (!bate) return; const t = setTimeout(() => setBate(false), 5000); return () => clearTimeout(t); }, [bate]);
  return (
    <div className="forja-2">
    <div className="forja-l"><h5>O que dá pra reforçar</h5><Picker game={game} hud={hud} items={items} sel={it} pick={escolhe} none="Você não tem arma, escudo nem roupa que dê pra reforçar." /></div>
    <div className={`bigorna-j${mais.length ? " cheia" : ""}`}>
      <div className="escada-r" role="img" aria-label={`Reforço +${r} de ${REFINE_MAX}`}>{NIVEIS.map((n) => <i key={n} className={`${n <= r ? "on" : ""}${n === r + 1 ? " prox" : ""}${n === 7 || n === 10 || n === 13 ? " marco" : ""}`} style={{ "--c": COR_REFORCO[n] } as CSSProperties}><span>{n}</span></i>)}</div>
      <div className={`bigorna${bate ? " bate" : ""}${fim ? (fim.ok ? " deu" : " quebrou") : ""}`}>
        <div className="peca-r" data-drop="forja" style={{ "--c": COR_REFORCO[r] ?? "#7d5a26" } as CSSProperties}>
          {it ? <Slot it={it} drop="forja" onDown={() => !bate && setUid(null)} tipNode={() => <ItemInfo game={game} hud={hud} it={it} from="obra" />} /> : <div className="slot vazia" data-drop="forja">Ponha a peça aqui</div>}
        </div>
        {it && !max && <><svg className="seta" viewBox="0 0 40 20" aria-hidden="true"><path d="M2 7h22V1l14 9-14 9v-6H2z" /></svg><div className="peca-r vai" style={{ "--c": COR_REFORCO[r + 1] } as CSSProperties}><Slot it={{ ...it, refine: r + 1 }} tipNode={() => <ItemInfo game={game} hud={hud} it={{ ...it, refine: r + 1 }} from="obra" />} /></div></>}
        <svg className="martelo" viewBox="0 0 64 64" aria-hidden="true"><path d="M10 14h30l8 6v8l-8 6H10z" fill="#8f9aa8" stroke="#2a2420" strokeWidth="2" /><path d="M22 34h7v26h-7z" fill="#a06a3a" stroke="#2a2420" strokeWidth="2" /></svg>
      </div>
      {it ? <h4>{itemName(it)}</h4> : <p className="convite">Escolha uma arma, um escudo ou uma roupa da lista.</p>}
      {max && <p className="good">Chegou ao +{REFINE_MAX}. Não há ferreiro no mundo que faça melhor.</p>}
      {c && it && (
        <>
          <div className={`meio-r${mais.length ? " muitas" : ""}`}><ul className="ganho">{up.map((k) => <li key={k}><span>{STAT_NAMES[k]}</span><b>{Math.round(now![k]!)}</b><i>▸</i><b className="vai">{Math.round(next![k]!)}</b><em>+{Math.round(next![k]! - now![k]!)}</em></li>)}</ul>
          <div className="casas">
            <Casa id={stoneOf(it)} nome="Pedra de Refino" tem={quanto(game.ch, stoneOf(it))} pede={c.stones} on obriga />
            {mais.map(([id, n]) => <Casa key={id} id={id} nome={id.startsWith("nucleo-") ? "Núcleo de Reforço" : id.startsWith("reliquia-") ? "Relíquia" : nomeDe(id)} tem={quanto(game.ch, id)} pede={n} on obriga />)}
            {cada > 0 && <Casa id={B} nome="Bênção" tem={nb} pede={cada} on={useB} pega={() => (sfx.click(), setBless(!useB))} />}
            <Casa id={X} nome="Precisão" tem={nx} pede={1} on={useX} pega={() => (sfx.click(), setPrecise(!useX))} />
            <Casa id={O} nome="Óleo" tem={no} pede={1} on={useO} pega={() => (sfx.click(), setOil(!useO))} />
          </div></div>
        </>
      )}
      {(c && it || fim) && (
        <div className="pe-r">
          {c && it && <>
            <div className="veredito"><b className={risco[2]}>{risco[1]}</b><span>{chanceRefino(r, { precise: useX, oil: useO }) >= 100 ? "" : useB ? `Se falhar, continua +${r}.` : !cada ? "Se falhar, só o material se perde." : `Se falhar, volta pra +${to}.`} {r + 1 === 7 ? "No +7 a arma ganha aura." : r < 7 ? "" : "A peça nunca quebra."}</span></div>
            <div className="paga"><span className={hud.gold < c.gold ? "bad" : ""}><Coins n={c.gold} /></span><Btn main disabled={!pode} onClick={martela}>{bate ? "Martelando…" : `Reforçar pra +${r + 1}`}</Btn></div>
            {!pode && !bate && <p className="dim">{hud.gold < c.gold ? "Falta ouro." : quanto(game.ch, stoneOf(it)) < c.stones ? "Faltam Pedras de Refino: compre aqui mesmo, em Comprar, ou faça com o Nilo." : faltam?.[0].startsWith("nucleo-") ? "Falta Núcleo de Reforço: só cai de inimigo, e mais em masmorra." : faltam ? faltaTxt(faltam[0]) : ""}</p>}
          </>}
          {fim && <p key={fim.k} className={`result ${fim.ok ? "good" : "bad"}`} role="status">{fim.text}</p>}
        </div>
      )}
    </div>
    </div>
  );
}

// ------------------------------------------------------------------ passar o reforço de uma peça pra outra
export function Passa({ game, hud }: P) {
  const [a, setA] = useState<string | null>(null), [b, setB] = useState<string | null>(null), [res, put] = useResult();
  // nada vem escolhido: depois de passar, um clique a mais não pode levar o reforço de volta
  const tudo = list(game, refinable), des = tudo.filter((i) => (i.refine ?? 0) > PASSA_PERDE), de = des.find((q) => q.uid === a) ?? null;
  const pras = de ? tudo.filter((i) => i.uid !== de.uid && tpl(i.tpl).slot === tpl(de.tpl).slot) : [], para = pras.find((q) => q.uid === b) ?? null;
  const c = de && para && custoPassa(de, para), nao = de && para && impedePassar(game.ch, de, para), now = para && itemStats(para), next = c && itemStats({ ...para!, refine: c.r }), up = next ? (Object.keys(tpl(para!.tpl).base ?? {}) as StatKey[]).filter((k) => next[k] !== now![k]) : [];
  const feito = (r: CraftResult) => { put(r); if (r.ok) setA(null), setB(null); };
  return (
    <div className="craft passa-j">
      <div className="duas-pecas">
        <h5>Tirar o reforço desta</h5>
        <Picker game={game} hud={hud} items={des} sel={de} pick={(u) => (setA(u), setB(null))} none={`Você não tem peça de +${PASSA_PERDE + 1} pra cima.`} />
        {de && <><h5>Pôr nesta</h5><Picker game={game} hud={hud} items={pras} sel={para} pick={setB} none="Você não tem outra peça desse mesmo lugar do corpo." /></>}
      </div>
      <div className="bench">
        {de && para && c ? (
          <>
            <div className="bigorna"><div className="peca-r" style={{ "--c": COR_REFORCO[de.refine ?? 0] ?? "#7d5a26" } as CSSProperties}><Slot it={de} tipNode={() => <ItemInfo game={game} hud={hud} it={de} from="obra" />} /></div><svg className="seta" viewBox="0 0 40 20" aria-hidden="true"><path d="M2 7h22V1l14 9-14 9v-6H2z" /></svg><div className="peca-r" style={{ "--c": COR_REFORCO[c.r] ?? "#7d5a26" } as CSSProperties}><Slot it={{ ...para, refine: Math.max(c.r, para.refine ?? 0) }} tipNode={() => <ItemInfo game={game} hud={hud} it={para} from="obra" />} /></div></div>
            <h4>{itemName(para)}</h4>
            {c.r > (para.refine ?? 0) && <><p className="good">Vai pra +{c.r}</p><ul className="gain">{up.map((k) => <li key={k}><span>{STAT_NAMES[k]}</span><span>{Math.round(now![k]!)} <em>▸ {Math.round(next![k]!)}</em></span></li>)}</ul></>}
            <p className="risk">{itemName(de)} volta pra +0.</p>
            <div className="cost"><Have game={game} hud={hud} id={stoneOf(para)} need={c.stones} />{c.mais.map(([id, n]) => <Have key={id} game={game} hud={hud} id={id} need={n} />)}<span className={hud.gold < c.gold ? "bad" : ""}><Coins n={c.gold} /></span></div>
            {nao && <p className="dim">{nao}</p>}
            <Btn main disabled={!!nao} onClick={() => game.passaReforco(de.uid, para.uid, feito)}>Passar o reforço</Btn>
            <p className="dim">Não falha.</p>
          </>
        ) : <p>{de ? "Agora escolha a peça que vai receber." : `Trocou de arma ou de roupa? O reforço da peça velha passa pra nova, uns níveis mais fraco, e custa ouro e pedras. Escolha a velha.`}</p>}
        {res}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ despertar: a arma lendária que caiu adormecida
export function Despertar({ game, hud }: P) {
  const [uid, setUid] = useState<string | null>(null), [res, put] = useResult();
  const items = list(game, (i) => !!lendaDe(i.tpl)), it = items.find((q) => q.uid === uid) ?? items[0] ?? null;
  if (!it) return (
    <div className="lendas">
      <p>Arma lendária cai adormecida, e quase nunca cai. Quem tiver uma, traga: com o metal, a madeira e o couro certos, ela acorda.</p>
      {LENDAS.map((l) => {
        const a = Object.values(ITEM_TPL).filter((q) => q.fonte === "lenda" && q.kind === "weapon" && q.id.endsWith(`-${l.id}`) && q.classes!.includes(game.ch.d.cls));
        return (
          <section key={l.id}>
            <div className="fotos">{a.map((q) => <span key={q.id} {...tipFor(() => <ItemInfo game={game} hud={hud} it={{ uid: "lenda", tpl: q.id, qty: 1, grade: "lendario", mods: [], sockets: 1, refine: 0, desp: 0 }} from="obra" />)}><Icon of="itens" id={q.id} label={q.name} /></span>)}</div>
            <div><h4>{l.nome} <small>nível {l.nivel}</small></h4><p>{l.boato}</p><p className="dim">Dizem que está com {l.onde.replace(/^O /, "o ")}.</p></div>
          </section>
        );
      })}
    </div>
  );
  const l = lendaDe(it.tpl)!, n = it.desp ?? 0, p = DESPERTAR[n], nao = impedeDespertar(game.ch, it), agora = itemStats(it), depois = itemStats({ ...it, desp: n + 1 }), up = (Object.keys(tpl(it.tpl).base ?? {}) as StatKey[]).filter((k) => Math.round(depois[k]! * 10) !== Math.round(agora[k]! * 10));
  return (
    <div className="craft">
      <Picker game={game} hud={hud} items={items} sel={it} pick={setUid} none="" />
      <div className="bench">
        <h4>{itemName(it)}</h4>
        <div className="passos" role="img" aria-label={`${n} de ${DESPERTAR_MAX} passos`}>{DESPERTAR.map((_, i) => <i key={i} className={i < n ? "on" : ""} style={i < n ? { background: l.luz, boxShadow: `0 0 8px ${l.luz}` } : undefined} />)}</div>
        <p className={n >= DESPERTAR_MAX ? "good" : "dim"}>{n >= DESPERTAR_MAX ? "" : "Desperta por inteiro: "}{l.poder}</p>
        {p && (
          <>
            <ul className="gain">{up.map((k) => <li key={k}><span>{STAT_NAMES[k]}</span><span>{Math.round(agora[k]! * 10) / 10} <em>▸ {Math.round(depois[k]! * 10) / 10}</em></span></li>)}</ul>
            {p.abre && <p className="good">{p.abre}.</p>}
            <ul className="custo">{p.custa.map(([id, k]) => { const q = quanto(game.ch, id); return <li key={id} className={q < k ? "bad" : ""}><Icon of="itens" id={RECURSO[id] ? id : iconOf(id)} /><span>{nomeDe(id)}</span><b>{q} / {k}</b></li>; })}</ul>
            <div className="cost"><span className={hud.gold < p.ouro ? "bad" : ""}><Coins n={p.ouro} /></span></div>
            <Btn main disabled={!!nao} onClick={() => game.desperta(it.uid, put)}>Despertar</Btn>
            <p className="dim">Não falha. Cada passo aumenta a base da arma em {Math.round(DESPERTAR_BASE * 100)}%.</p>
          </>
        )}
        {res}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ encaixes e gravação
export function Engrave({ game, hud }: P) {
  const [todasV, setTodasV] = useState(false), [uid, setUid] = useState<string | null>(null), [slot, setSlot] = useState(0), [scroll, setScroll] = useState<string | null>(null), [ess, setEss] = useState(5), [pure, setPure] = useState(false), [sure, setSure] = useState(""), [res, put] = useResult();
  const items = list(game, (i) => socketed(i) && ((i.sockets ?? 0) > 0 || !i.chis)), it = items.find((q) => q.uid === uid) ?? items.find((q) => q.sockets) ?? items[0] ?? null;
  if (!it) return <Picker game={game} hud={hud} items={items} sel={null} pick={setUid} none="Você não tem nenhum item com encaixe." />;
  const t = tierOf(tpl(it.tpl).level), L = tpl(it.tpl).level, n = it.sockets ?? 0, i = Math.min(slot, Math.max(0, n - 1)), cur = it.engr?.[i] ?? null;
  const fits = engravable(it), taken = new Set(it.engr?.map((g) => g?.stat)), owned = fits.map((k) => scrollId(k, t)).filter((id) => quanto(game.ch, id) > 0 && !taken.has(tpl(id).engrave!));
  const s = owned.includes(scroll ?? "") ? scroll! : owned[0] ?? null, st = s ? tpl(s).engrave! : null;
  const E = `essencia-${t}`, U = `essencia-pura-${t}`, ne = quanto(game.ch, E), np = quanto(game.ch, U), e = Math.max(1, Math.min(ess, ne || 1)), useP = pure && np > 0, odds = levelOdds(e, useP), gold = engraveGold(it);
  const cz = quanto(game.ch, `cinzel-${t}`), sv = quanto(game.ch, `solvente-${t}`), val = (k: StatKey, lv: number) => `+${engraveValue(k, lv, L).toLocaleString("pt-BR")}${PCT_STATS.has(k) ? "%" : ""}`;
  // gasto que não volta: pede um segundo toque
  const twice = (key: string, f: () => void) => () => (sure === key ? (setSure(""), f()) : setSure(key));
  const todas = fits.map((k) => ({ k, id: scrollId(k, t), tem: quanto(game.ch, scrollId(k, t)), usada: taken.has(k) })).sort((a, b) => +a.usada - +b.usada || +!!b.tem - +!!a.tem), abre = !it.chis;
  return (
    <div className="craft runas-j">
      <Picker game={game} hud={hud} items={items} sel={it} pick={(u) => (setUid(u), setSlot(0), setSure(""))} none="" />
      <div className="bench">
        <div className="mesa-r">
          <div className="peca-g" style={{ "--c": corItem(it) } as CSSProperties}><Slot it={it} tipNode={() => <ItemInfo game={game} hud={hud} it={it} from="obra" />} /><h4 style={{ color: it.grade && it.grade !== "comum" ? corItem(it) : undefined }}>{tpl(it.tpl).name}{it.refine ? ` +${it.refine}` : ""}</h4></div>
          <div className="soquetes" role="radiogroup" aria-label="Encaixe">
            {Array.from({ length: n }, (_, k) => {
              const g = it.engr?.[k];
              return (
                <button key={k} role="radio" aria-checked={k === i} aria-label={g ? `${SCROLL_NAME[g.stat]}, nível ${g.lv}` : `Encaixe ${k + 1}, vazio`} className={`${k === i ? "on" : ""}${g ? " cheio" : ""}`} onClick={() => (sfx.click(), setSlot(k), setSure(""))}>
                  <span className="furo">{g ? <Icon of="itens" id={iconOf(scrollId(g.stat, t))} /> : <i>+</i>}</span>
                  {g ? <><b>{val(g.stat, g.lv)}</b><small>{STAT_NAMES[g.stat]}, nível {g.lv}</small></> : <><b>Vazio</b><small>{k === i ? "escolha a runa" : "clique pra usar"}</small></>}
                </button>
              );
            })}
            {abre && (
              <button className={`abrir${sure === "cinzel" ? " on" : ""}`} disabled={!cz} onClick={twice("cinzel", () => game.chisel(it.uid, put))} {...tipFor(() => <><h5>{tpl(`cinzel-${t}`).name}</h5><p>{tpl(`cinzel-${t}`).desc}</p><OndeAchar game={game} hud={hud} id={`cinzel-${t}`} /></>)}>
                <span className="furo"><Icon of="itens" id={iconOf(`cinzel-${t}`)} /></span><b>{sure === "cinzel" ? "Abrir mesmo?" : "Mais um encaixe"}</b><small>{cz ? `Cinzel: tem ${cz}` : "Precisa de Cinzel"}</small>
              </button>
            )}
          </div>
        </div>
        {!n ? <p className="dim">Este item não tem encaixe. Um Cinzel abre um, e só um por item.</p> : cur ? (
          <div className="runa-posta">
            <p><b>{SCROLL_NAME[cur.stat]}</b> dá <b className="good">{val(cur.stat, cur.lv)}</b> de {STAT_NAMES[cur.stat].toLowerCase()}. {cur.lv < 4 ? `No nível 4 daria ${val(cur.stat, 4)}.` : "É o nível mais alto."}</p>
            <div className="row"><Btn main={sure === "solv"} disabled={!sv} onClick={twice("solv", () => game.dissolve(it.uid, i, put))}>{sure === "solv" ? "Apagar a runa mesmo?" : "Limpar o encaixe"}</Btn><small className="dim">{sv ? `Gasta 1 Solvente (tem ${sv}). A runa se perde.` : "Precisa de um Solvente."}</small></div>
          </div>
        ) : (
          <>
            <div className="runas-t"><h5>{owned.length || todasV ? "Runas que servem neste item" : "Nenhuma das suas runas serve neste item"}</h5>{todas.some((q) => !q.tem && !q.usada) && <button aria-pressed={todasV} onClick={() => (sfx.click(), setTodasV(!todasV))}>{todasV ? "Só as que eu tenho" : `Ver as que faltam (${todas.filter((q) => !q.tem && !q.usada).length})`}</button>}</div>
            <div className="runas-l" role="radiogroup" aria-label="Runa">
              {todas.filter((q) => todasV || (q.tem > 0 && !q.usada)).map((q) => (
                <button key={q.id} role="radio" aria-checked={q.id === s} disabled={q.usada} className={`${q.id === s ? "on" : ""}${q.tem ? "" : " sem"}`} onClick={() => (q.tem ? (sfx.click(), setScroll(q.id)) : sfx.crack())} {...tipFor(() => <><h5>{tpl(q.id).name}</h5><p>{tpl(q.id).desc}</p>{!q.tem && <OndeAchar game={game} hud={hud} id={q.id} />}</>)}>
                  <Icon of="itens" id={iconOf(q.id)} /><span><b>{SCROLL_NAME[q.k]}</b><small>{val(q.k, 1)} a {val(q.k, 4)}</small></span><em>{q.usada ? "já tem" : q.tem ? `×${q.tem}` : "não tem"}</em>
                </button>
              ))}
            </div>
            {s ? (
              <div className="grava-r">
                <label className="ess"><span>Essência Rúnica <b>{e}</b> <small className="dim">de {ne}</small></span><input type="range" min={1} max={ESS_MAX} value={e} disabled={!ne} onChange={(q) => setEss(+q.target.value)} /><small className="dim">Mais essência, mais chance de dar certo e de sair num nível alto.</small></label>
                {np > 0 && <Check on={useP} onChange={() => setPure(!useP)}>Usar Essência Pura <small>tem {np}</small></Check>}
                <div className="niveis-r">{odds.map((o, k) => <div key={k} className={o > 0 ? "" : "zero"}><b>{val(st!, k + 1)}</b><span className="barra-n"><i style={{ height: `${Math.max(3, o)}%` }} /></span><small>nível {k + 1}</small><em>{pct(o)}</em></div>)}</div>
                <div className="fecha">
                  <div className="cost"><b className={engraveChance(e) >= 75 ? "good" : engraveChance(e) >= 40 ? "" : "bad"}>{engraveChance(e)}% de dar certo</b><Have game={game} hud={hud} id={E} need={e} /></div>
                  <Btn main disabled={!ne || hud.gold < gold} onClick={() => game.engrave(it.uid, i, s!, e, useP, put)}>Gravar {SCROLL_NAME[st!]}<Coins n={gold} /></Btn>
                  {(!ne || hud.gold < gold) && <p className="bad">{!ne ? "Falta Essência Rúnica: tem em Comprar." : "Falta ouro."}</p>}
                </div>
              </div>
            ) : <p className="dim">Veja as que faltam: a ficha de cada uma diz onde conseguir. Algumas estão em Comprar, e outras se fazem em Fazer runas.</p>}
          </>
        )}
        {res}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ armazém
export function VaultWin({ game, hud, start, drag, withBag }: P & { start: Start; drag: Drag | null; withBag: boolean }) {
  const v = game.vault, cells: ReactNode[] = [];
  for (let y = 0; y < VAULT_H; y++)
    for (let x = 0; x < VAULT_W; x++) {
      const it = v.inv.find((e) => e.x === x && e.y === y)?.item;
      cells.push(<Slot key={`${x},${y}`} it={it} drop="cofre" off={drag?.it.uid === it?.uid && !!it} onDown={it && start(it, "cofre" as From)} onUse={it && (() => game.withdraw(it.uid))} tipNode={it && (() => <><ItemInfo game={game} hud={hud} it={it} from="obra" /><p className="hint">Botão direito: tirar</p></>)} />);
    }
  const step = [100, 1000, 10000];
  return (
    <div className="vault">
      <div className="grid cofre">{cells}</div>
      <div className="purse">
        <span>Ouro guardado <Coins n={v.gold} /></span>
        <span className="row">{step.map((n) => <Btn key={n} small disabled={!hud.gold} onClick={() => (sfx.coin(), game.moveGold(n))}>+{n.toLocaleString("pt-BR")}</Btn>)}<Btn small disabled={!v.gold} onClick={() => (sfx.coin(), game.moveGold(-v.gold))}>Tirar tudo</Btn></span>
      </div>
      <p className="dim">{v.inv.length} de {VAULT_W * VAULT_H}. O armazém é seu, não do personagem: outro herói encontra tudo aqui.</p>
      {withBag && <><h4>Mochila</h4><Bag game={game} hud={hud} start={start} drag={drag} /></>}
    </div>
  );
}

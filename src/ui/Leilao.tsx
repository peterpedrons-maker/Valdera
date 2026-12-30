import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { sfx } from "@/game/audio";
import { nomeDe, tem } from "@/sim/coleta";
import { RECURSO } from "@/sim/data/oficios";
import { iconOf, tpl } from "@/sim/data/items";
import { nomeClasse } from "@/sim/data/aparencia";
import { LEILAO, liquido, naBarraca, taxaLeilao } from "@/sim/social/regras";
import type { Lote } from "@/sim/social/tipos";
import { GRADE_COLOR, GRADE_NAME, meetsReq, nomeItem } from "@/sim/stats";
import type { Grade, ItemInstance } from "@/sim/types";
import { Btn, Check, Coins, Icon, Slot, tipFor } from "./kit";
import type { P } from "./Hud";
import { Comparada } from "./Windows";

// LEILÃO (SOCIAL.md). Quem vende deixa a coisa aqui, escolhe o preço e vai embora; quem compra procura, paga e leva. O ouro espera na gaveta.
export const noBalcao: { poe: ((uid: string) => void) | null } = { poe: null };
type Grupo = "tudo" | "armas" | "roupas" | "joias" | "uso" | "reforco" | "recursos";
const GRUPOS: [Grupo, string][] = [["tudo", "Tudo"], ["armas", "Armas e escudos"], ["roupas", "Roupas"], ["joias", "Joias e capas"], ["uso", "Poções e comida"], ["reforco", "Reforço e runas"], ["recursos", "Recursos"]];
const grupoDe = (q: Lote): Grupo => { if (q.rec) return "recursos"; const t = tpl(q.item!.tpl); return t.slot === "weapon" || t.slot === "offhand" ? "armas" : t.kind === "acc" || t.slot === "back" ? "joias" : t.slot ? "roupas" : t.heal || t.comida || t.kind === "potion" ? "uso" : "reforco"; };
const nome = (q: Pick<Lote, "item" | "rec">) => (q.item ? nomeItem(q.item) : nomeDe(q.rec!)), nivel = (q: Lote) => (q.item ? tpl(q.item.tpl).level ?? 0 : 0), mil = (n: number) => n.toLocaleString("pt-BR"), num = (s: string) => Math.floor(+s.replace(/\D/g, "")) || 0;
const cor = (q: Pick<Lote, "item">) => (q.item?.grade && q.item.grade !== "comum" ? GRADE_COLOR[q.item.grade] : undefined), limpo = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const falta = (ate: number) => { const h = (ate - Date.now()) / 3600e3; return h <= 0 ? "acabando" : h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : `${Math.round(h)} h`; };
const Foto = ({ game, hud, q }: P & { q: Pick<Lote, "item" | "rec" | "qtd"> }) => (q.item ? <Slot it={{ ...q.item, qty: q.qtd }} tipNode={() => <Comparada game={game} hud={hud} it={q.item!} from="loja" />} /> : <span className="slot full" {...tipFor(() => <><h5>{nomeDe(q.rec!)}</h5><p>{RECURSO[q.rec!].serve}</p></>)}><Icon of="itens" id={q.rec!} />{q.qtd > 1 && <b>{q.qtd}</b>}</span>);

// quem vende: a classe, o nome e o nível, sempre no mesmo jeito
const Dono = ({ q, meu }: { q: Lote; meu?: boolean }) => <span className={`dono${meu ? " meu" : ""}`}>{q.cls && <Icon of="classes" id={q.cls} label={nomeClasse(q.cls)} />}<span><b>{meu ? "Você" : q.nome}</b>{q.nv ? <small>nível {q.nv}</small> : null}</span></span>;
const Prazo = ({ ate }: { ate: number }) => { const h = (ate - Date.now()) / 3600e3; return <span className={`prazo${h < 1 ? " fim" : h < 4 ? " perto" : ""}`}><i style={{ "--k": Math.max(0.04, Math.min(1, h / 48)) } as CSSProperties} /><small>{falta(ate)}</small></span>; };
const Valor = ({ n, cada, bom }: { n: number; cada?: number; bom?: boolean }) => <span className={`valor${bom ? " bom" : ""}`}><Coins n={n} />{cada ? <small>{mil(cada)} cada</small> : bom ? <small>menor preço</small> : null}</span>;
const Coisa = ({ q }: { q: Lote }) => <span className="nome"><b style={{ color: cor(q) }}>{nome(q).replace(/^\[[^\]]*\] /, "")}</b><small>{q.item?.grade && q.item.grade !== "comum" ? `${GRADE_NAME[q.item.grade]}${nivel(q) ? " · " : ""}` : ""}{nivel(q) ? `nível ${nivel(q)}` : q.rec ? "Recurso" : ""}{q.qtd > 1 ? ` · ${mil(q.qtd)} à venda` : ""}</small></span>;

export function Leilao({ game, hud }: P) {
  const [aba, setAba] = useState<"comprar" | "vender" | "meus">("comprar"), [uid, setUid] = useState<string | null>(null), pr = game.social.pregao, eu = hud.social.eu.id;
  useEffect(() => { const ve = () => game.pedeSocial({ t: "leilao.ve", rev: game.social.pregao?.rev ?? 0 }); (game.social.pregao = null), ve(); const t = setInterval(ve, 4000); return () => clearInterval(t); }, [game]);
  useEffect(() => { noBalcao.poe = (u) => (sfx.click(), setAba("vender"), setUid("i:" + u)); return () => { noBalcao.poe = null; }; }, []);
  if (!pr) return <p className="vazio">Valéria está abrindo o livro…</p>;
  const meus = pr.lotes.filter((q) => q.dono === eu), g = pr.gaveta, guardado = g.ouro > 0 || g.itens.length > 0 || Object.keys(g.rec).length > 0;
  return (
    <div className="leilao">
      <nav className="tabs">
        {([["comprar", "Comprar", 0], ["vender", "Vender", 0], ["meus", "Meus anúncios", guardado ? 1 : 0]] as const).map(([k, t, n]) => <button key={k} className={aba === k ? "on" : ""} aria-pressed={aba === k} onClick={() => (sfx.click(), setAba(k))}>{t}{n > 0 && <b>!</b>}</button>)}
      </nav>
      {aba === "comprar" ? <Comprar game={game} hud={hud} l={pr.lotes} eu={eu} /> : aba === "vender" ? <Vender game={game} hud={hud} l={pr.lotes} sel={uid} pega={setUid} meus={meus.length} /> : (
        <div className="meus">
          {guardado && (
            <div className="gaveta"><span>Esperando você: {g.ouro > 0 && <Coins n={g.ouro} />}{[...g.itens.map((i) => nomeItem(i) + (i.qty > 1 ? ` ×${i.qty}` : "")), ...Object.entries(g.rec).map(([k, n]) => `${nomeDe(k)} ×${n}`)].join(", ")}</span><Btn small main onClick={() => game.pedeSocial({ t: "leilao.saca" })}>Retirar</Btn></div>
          )}
          <ul className="lotes">{meus.map((q) => <li key={q.id}><Foto game={game} hud={hud} q={q} /><Coisa q={q} /><Prazo ate={q.ate} /><Valor n={q.preco * q.qtd} cada={q.qtd > 1 ? q.preco : 0} /><Btn small onClick={() => game.pedeSocial({ t: "leilao.tira", id: q.id })}>Tirar</Btn></li>)}</ul>
          {!meus.length && <p className="vazio">Você não tem nada à venda.</p>}
          {g.livro.length > 0 && <><h5>Últimas notícias</h5><ul className="livro">{g.livro.map((t, i) => <li key={i}>{t}</li>)}</ul></>}
        </div>
      )}
      <footer className="foot"><Coins n={hud.gold} /></footer>
    </div>
  );
}

function Comprar({ game, hud, l, eu }: P & { l: Lote[]; eu: string }) {
  const [b, setB] = useState(""), [g, setG] = useState<Grupo>("tudo"), [gr, setGr] = useState<Grade | "">(""), [ord, setOrd] = useState<"preco" | "nivel" | "novo">("preco"), [serve, setServe] = useState(false), [n, setN] = useState<Record<number, number>>({}), [certo, setCerto] = useState<number | null>(null), [ate, setAte] = useState(40);
  const vis = useMemo(() => { const p = limpo(b.trim()); return l.filter((q) => (g === "tudo" || grupoDe(q) === g) && (!gr || q.item?.grade === gr) && (!p || limpo(nome(q)).includes(p)) && (!serve || (!!q.item && !!tpl(q.item.tpl).slot && meetsReq(q.item, game.ch.prim, hud.level, game.ch.d.cls)))).sort((x, y) => (ord === "preco" ? x.preco - y.preco : ord === "nivel" ? nivel(y) - nivel(x) || x.preco - y.preco : y.id - x.id)); }, [l, b, g, gr, ord, serve, game, hud.level]);
  // o mais em conta de cada coisa que tem mais de um vendedor
  const barato = useMemo(() => { const m = new Map<string, Lote[]>(); for (const q of l) { const k = q.rec ?? `${q.item!.tpl}/${q.item!.grade}`; m.set(k, [...(m.get(k) ?? []), q]); } return new Set([...m.values()].filter((v) => v.length > 1).map((v) => v.reduce((a, b) => (b.preco < a.preco ? b : a)).id)); }, [l]);
  return (
    <>
      <div className="filtros">
        <input className="largo" value={b} placeholder="Procurar pelo nome" aria-label="Procurar pelo nome" onKeyDown={(e) => e.stopPropagation()} onChange={(e) => (setB(e.target.value), setAte(40))} />
        <select value={gr} aria-label="Raridade" onChange={(e) => setGr(e.target.value as Grade | "")}><option value="">Qualquer raridade</option>{(Object.keys(GRADE_NAME) as Grade[]).map((k) => <option key={k} value={k}>{GRADE_NAME[k]}</option>)}</select>
        <select value={ord} aria-label="Ordem" onChange={(e) => setOrd(e.target.value as "preco")}><option value="preco">Mais barato</option><option value="nivel">Maior nível</option><option value="novo">Mais novo</option></select>
        <Check on={serve} onChange={() => setServe(!serve)}>Só o que eu posso vestir</Check>
      </div>
      <div className="grupos" role="radiogroup" aria-label="Tipo">{GRUPOS.map(([k, t]) => <button key={k} role="radio" aria-checked={g === k} className={g === k ? "on" : ""} onClick={() => (sfx.click(), setG(k), setAte(40))}>{t}</button>)}</div>
      {vis.length > 0 && <div className="lotes-topo" aria-hidden="true"><span>Item</span><span>Quem vende</span><span>Acaba em</span><span>Preço</span></div>}
      <ul className="lotes compra">
        {vis.slice(0, ate).map((q) => {
          const k = Math.min(q.qtd, n[q.id] ?? 1), total = q.preco * k, meu = q.dono === eu;
          return (
            <li key={q.id}>
              <Foto game={game} hud={hud} q={q} />
              <Coisa q={q} />
              <Dono q={q} meu={meu} />
              <Prazo ate={q.ate} />
              {q.qtd > 1 && !meu && <input className="preco" type="number" min={1} max={q.qtd} value={k} aria-label={`Quantos, de ${q.qtd}`} onKeyDown={(e) => e.stopPropagation()} onChange={(e) => (setCerto(null), setN({ ...n, [q.id]: Math.max(1, Math.min(q.qtd, Math.floor(+e.target.value) || 1)) }))} />}
              <Valor n={total} cada={q.qtd > 1 ? q.preco : 0} bom={barato.has(q.id)} />
              {meu ? <small className="dim seu">seu</small> : <Btn small main disabled={hud.gold < total} onClick={() => (certo === q.id ? (setCerto(null), game.pedeSocial({ t: "leilao.compra", id: q.id, qtd: k, preco: q.preco })) : (sfx.click(), setCerto(q.id)))}>{certo === q.id ? "Confirmar" : "Comprar"}</Btn>}
            </li>
          );
        })}
      </ul>
      {vis.length > ate && <Btn small onClick={() => setAte(ate + 40)}>Mostrar mais {Math.min(40, vis.length - ate)}</Btn>}
      {!vis.length && <p className="vazio">{l.length ? "Nada com esse filtro." : "Ninguém pôs nada à venda ainda. Seja o primeiro."}</p>}
    </>
  );
}

function Vender({ game, hud, l, sel, pega, meus }: P & { l: Lote[]; sel: string | null; pega: (u: string | null) => void; meus: number }) {
  const [preco, setPreco] = useState(0), [qt, setQt] = useState(1), [h, setH] = useState(24);
  const ch = game.ch, inv = ch.d.inv.map((e) => e.item), recs = Object.values(RECURSO).filter((r) => tem(ch, r.id) > 0);
  const it: ItemInstance | null = sel?.startsWith("i:") ? inv.find((q) => "i:" + q.uid === sel) ?? null : null, rec = sel?.startsWith("r:") && tem(ch, sel.slice(2)) > 0 ? sel.slice(2) : null, ha = it ? it.qty : rec ? tem(ch, rec) : 0, q = Math.max(1, Math.min(ha, qt));
  const troca = (u: string) => (sfx.click(), pega(sel === u ? null : u), setPreco(0), setQt(1));
  useEffect(() => { setPreco(0), setQt(it?.qty ?? 1); }, [sel]); // eslint-disable-line react-hooks/exhaustive-deps
  // por quanto os outros estão vendendo a mesma coisa
  const iguais = ha ? l.filter((k) => (it ? k.item?.tpl === it.tpl && k.item?.grade === it.grade : k.rec === rec)).map((k) => k.preco) : [], menor = iguais.length ? Math.min(...iguais) : 0, taxa = taxaLeilao(preco, q), total = preco * q;
  return (
    <div className="vender">
      <div className="escolha">
        <h5>Da mochila</h5>
        <div className="grid">{inv.map((k) => <Slot key={k.uid} it={k} sel={sel === "i:" + k.uid} onDown={() => troca("i:" + k.uid)} onUse={() => troca("i:" + k.uid)} tipNode={() => <Comparada game={game} hud={hud} it={k} from="loja" />} />)}</div>
        {!inv.length && <p className="dim">A mochila está vazia.</p>}
        {recs.length > 0 && <><h5>Recursos</h5><div className="grid">{recs.map((r) => <button key={r.id} className={`slot full${sel === "r:" + r.id ? " sel" : ""}`} aria-label={`${r.nome}, ${tem(ch, r.id)}`} onClick={() => troca("r:" + r.id)} {...tipFor(() => <><h5>{r.nome}</h5><p>{r.serve}</p></>)}><Icon of="itens" id={r.id} /><b>{tem(ch, r.id)}</b></button>)}</div></>}
      </div>
      <div className="anuncio-j" data-drop="leilao">
        {!ha ? <p className="convite">Escolha o que quer vender, ou arraste da mochila pra cá.</p> : (
          <>
            <div className="alvo-v">{it ? <Slot it={{ ...it, qty: q }} /> : <span className="slot full"><Icon of="itens" id={RECURSO[rec!] ? rec! : iconOf(rec!)} /><b>{q}</b></span>}<h4 style={{ color: it ? cor({ item: it }) : undefined }}>{it ? nomeItem(it) : nomeDe(rec!)}</h4></div>
            {ha > 1 && <label>Quantos <small className="dim">de {ha}</small><span className="linha"><input className="preco" type="number" min={1} max={ha} value={q} onKeyDown={(e) => e.stopPropagation()} onChange={(e) => setQt(Math.floor(+e.target.value) || 1)} /><Btn small onClick={() => setQt(ha)}>Todos</Btn></span></label>}
            <label>Preço {q > 1 ? "de cada um" : ""}<input className="largo" inputMode="numeric" value={preco ? mil(preco) : ""} placeholder="em ouro" onKeyDown={(e) => e.stopPropagation()} onChange={(e) => setPreco(Math.min(LEILAO.preco, num(e.target.value)))} /></label>
            <p className="dim">{menor ? <>O mais barato igual a este está por <Coins n={menor} />.</> : "Ninguém está vendendo igual."}</p>
            <div className="grupos" role="radiogroup" aria-label="Por quanto tempo">{LEILAO.horas.map((k) => <button key={k} role="radio" aria-checked={h === k} className={h === k ? "on" : ""} onClick={() => (sfx.click(), setH(k))}>{k} horas</button>)}</div>
            {preco > 0 && <ul className="conta"><li className="good"><span>Você recebe</span><Coins n={liquido(total)} /></li><li><span>O leilão fica com {Math.round(LEILAO.imposto * 100)}%</span><Coins n={total - liquido(total)} /></li><li><span>Pra anunciar, agora</span><Coins n={taxa} /></li><li className="barraca"><span>Na sua barraca você receberia</span><Coins n={naBarraca(total)} /></li></ul>}
            <Btn main disabled={!preco || hud.gold < taxa || meus >= LEILAO.porPessoa} onClick={() => (game.pedeSocial({ t: "leilao.poe", ...(it ? { uid: it.uid } : { rec: rec! }), qtd: q, preco, horas: h }), pega(null))}>Pôr à venda</Btn>
            <p className="dim">{meus >= LEILAO.porPessoa ? `Você já tem ${LEILAO.porPessoa} anúncios.` : "Pode sair do jogo: vende sozinho. O que não vender volta pra você."}</p>
          </>
        )}
      </div>
    </div>
  );
}

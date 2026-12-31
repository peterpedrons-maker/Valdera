import { useEffect, useState, type ReactNode } from "react";
import { sfx } from "@/game/audio";
import { RECOMPRA, precoVenda } from "@/sim/acoes";
import { cuidado, soltas } from "@/sim/desmanche";
import { ITEM_TPL, iconOf, tpl } from "@/sim/data/items";
import { SERV, type Serv } from "@/sim/data/onde";
import { PEOPLE } from "@/sim/data/people";
import { corItem, nomeItem } from "@/sim/stats";
import type { Grade, ItemInstance } from "@/sim/types";
import { Desmanche } from "./Desmanche";
import { Despertar, Engrave, Forge, Passa, VaultWin, naBigorna } from "./Craft";
import type { P } from "./Hud";
import { Leilao } from "./Leilao";
import { Bancada } from "./Oficios";
import { bonusRuna, Comparada, type Start } from "./Windows";
import { Btn, Coins, Face, Icon, Slot, tipFor, type Drag, type Sheet } from "./kit";

// O BALCÃO: a janela de todo morador que vende, compra, reforça, grava ou fabrica (REGRAS.md, "Balcão"). Em cima, quem é e o que diz; do lado, o que ele faz; no meio,
// a tela de cada coisa. Leilão e armazém têm a janela deles.
export type Aba = "compra" | Serv;
const NOME: Partial<Record<Aba, [string, Sheet, string]>> = {
  compra: ["Comprar", "menu", "sv-loja"], vende: ["Vender", "itens", "ouro"], reforco: ["Reforçar", "menu", "sv-forja"], passa: ["Passar reforço", "itens", "pedra-refino-medio"], desmancha: ["Desmanchar", "itens", "martelo-desmanche"], lendaria: ["Lendárias", "menu", "conquistas"],
  runa: ["Gravar runas", "menu", "sv-runa"], forja: ["Oficina", "menu", "oficios"], costura: ["Costurar", "itens", "chest-couro20"], runas: ["Fazer runas", "itens", "gravacao-atk-medio"], ervas: ["Fazer poções", "menu", "sv-pocao"], cozinha: ["Cozinha", "itens", iconOf(Object.values(ITEM_TPL).find((t) => t.comida)!.id)],
};
const FALA: Partial<Record<Aba, string>> = { compra: "", lendaria: "", vende: "Marque o que não quer mais. O que você veste não aparece aqui.", forja: "Armas, placas e ferramentas. Também funde lingote, faz carvão e Pedra de Refino.", costura: "Roupa de couro e de pano. Também curte couro e tece pano." };
const DIZ = (a: Aba) => FALA[a] ?? SERV[a as Serv].diz;
// botão direito num item da mochila: vai pra lista de venda, marcado. Nada se vende sem apertar Vender
export const praVender: { poe: ((uid: string) => void) | null } = { poe: null };

export const abasDe = (t: { service: string | null; sells: string[]; buys: boolean; oficina: string | null }): Aba[] => { const s = t.service; return [...(s === "refino" ? (["reforco", "passa", "desmancha", "lendaria"] as const) : s === "gravacao" ? (["runa"] as const) : []), ...(t.sells.length ? (["compra"] as const) : []), ...(t.buys ? (["vende"] as const) : []), ...(t.oficina ? [t.oficina as Serv] : [])]; };
export function Counter(p: P & { start: Start; drag: Drag | null; withBag: boolean; em?: Aba }) {
  const t = p.hud.talk!, s = t.service, abas = abasDe(t);
  const [aba, setAba] = useState<Aba>(p.em ?? abas[0]), [marcados, setMarcados] = useState<ReadonlySet<string>>(new Set()), vai = (a: Aba) => (sfx.click(), setAba(a));
  const poe = (uid: string) => { if (aba === "reforco" && naBigorna.poe && tpl(p.game.ch.d.inv.find((e) => e.item.uid === uid)?.item.tpl ?? "ouro")?.slot) return naBigorna.poe(uid); sfx.click(), setAba("vende"), setMarcados((m) => { const n = new Set(m); if (!n.delete(uid) || aba !== "vende") n.add(uid); return n; }); };
  useEffect(() => { if (!t.buys) return; praVender.poe = poe; return () => { praVender.poe = null; }; });
  if (s === "leilao") return <Leilao {...p} />;
  if (s === "armazem") return <VaultWin {...p} />;
  const g = { game: p.game, hud: p.hud }, tela: Partial<Record<Aba, () => ReactNode>> = {
    compra: () => <Comprar {...g} />, vende: () => <Vender {...g} sel={marcados} setSel={setMarcados} />, reforco: () => <Forge {...g} />, passa: () => <Passa {...g} />, desmancha: () => <Desmanche {...g} />, lendaria: () => <Despertar {...g} />, runa: () => <Engrave {...g} />,
  };
  return (
    <div className="balcao">
      <header>
        <span className="retrato"><Face id={t.id} /></span>
        <div><h4>{t.name} <small>{t.role}</small></h4><p>{PEOPLE[t.id]?.hello ?? t.text}</p></div>
        <span className="bolso-ouro" aria-label={`Você tem ${p.hud.gold} de ouro`}><Coins n={p.hud.gold} /></span>
      </header>
      <nav aria-label="O que ele faz">{abas.map((a) => { const [n, of, id] = NOME[a]!; return <button key={a} className={aba === a ? "on" : ""} aria-pressed={aba === a} onClick={() => vai(a)}><Icon of={of} id={id} /><span>{n}</span></button>; })}</nav>
      <section className={`tela t-${aba}`}>
        {DIZ(aba) && <p className="balcao-diz">{DIZ(aba)}</p>}
        {(tela[aba] ?? (() => <Bancada {...g} em={t.oficina!} />))()}
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ comprar: a prateleira, e do lado o que se escolheu
const TIPO: [string, (id: string) => boolean][] = [
  ["Poções", (i) => ITEM_TPL[i].kind === "potion"], ["Armas e mão esquerda", (i) => ["weapon", "shield"].includes(ITEM_TPL[i].kind)], ["Roupas", (i) => ITEM_TPL[i].kind === "armor"], ["Joias e capas", (i) => ITEM_TPL[i].kind === "acc"],
  ["Ferramentas", (i) => i.startsWith("ferr-") || i.startsWith("martelo-")], ["Runas", (i) => i.startsWith("gravacao-")], ["Materiais", () => true],
];
const prateleiras = (ids: string[]): [string, string[]][] => { const r = new Map<string, string[]>(); for (const id of ids) { const n = TIPO.find(([, f]) => f(id))![0]; r.set(n, [...(r.get(n) ?? []), id]); } return [...r]; };
const vitrine = (id: string): ItemInstance => { const i = ITEM_TPL[id]; return { uid: "loja-" + id, tpl: id, qty: 1, ...(i.slot && i.kind !== "acc" ? { grade: "comum" as const, mods: [], sockets: 0, refine: 0 } : {}) }; };
function Comprar({ game, hud }: P) {
  const ids = hud.talk!.sells.filter((id) => !ITEM_TPL[id].classes || ITEM_TPL[id].classes!.includes(game.ch.d.cls)), [sel, setSel] = useState(ids[0]), [n, setN] = useState(1);
  const id = ids.includes(sel) ? sel : ids[0], i = ITEM_TPL[id], lote = i?.lote ?? 1, cada = i ? game.buyPrice(id) * lote : 0, junta = !!i?.stack && lote === 1, pode = Math.max(1, Math.min(100, Math.floor(hud.gold / Math.max(1, cada)))), q = junta ? Math.min(n, pode) : 1, tem = i ? game.ch.count(id) : 0;
  const leva = (k: string, x: number) => (sfx.coin(), game.buy(k, x));
  if (!i) return <p className="none">Nada aqui serve pra sua classe.</p>;
  return (
    <div className="craft loja-2">
      <div className="prateleira">
        {prateleiras(ids).map(([t, l], _, tudo) => (
          <section key={t}>
            {tudo.length > 1 && <h5>{t}</h5>}
            <ul>{l.map((k) => { const it = vitrine(k), preco = game.buyPrice(k) * (ITEM_TPL[k].lote ?? 1); return (
              <li key={k}><button className={k === id ? "on" : ""} aria-pressed={k === id} onClick={() => (sfx.click(), setSel(k), setN(1))} onDoubleClick={() => hud.gold >= preco && leva(k, 1)} {...tipFor(() => <Comparada game={game} hud={hud} it={it} from="loja" price={preco} />)}>
                <Icon of="itens" id={iconOf(k)} /><span><b>{ITEM_TPL[k].name}</b>{ITEM_TPL[k].engrave && <small className="good">{bonusRuna(k, game.ch.d.cls)}</small>}<small className={hud.gold < preco ? "bad" : ""}><Coins n={preco} /></small></span>
              </button></li>); })}</ul>
          </section>
        ))}
      </div>
      <div className="bench">
        <div className="vitrine"><Slot it={vitrine(id)} /><div><h4>{i.name}</h4><p className="dim">{lote > 1 ? `Vem com ${lote} usos. ` : ""}{tem ? `Você tem ${tem}.` : "Você não tem."}</p></div></div>
        <Comparada game={game} hud={hud} it={vitrine(id)} from="loja" />
        <div className="fecha">
          {junta && <div className="quanto" role="group" aria-label="Quantos"><button aria-label="Menos" disabled={q <= 1} onClick={() => setN(q - 1)}>−</button><b>{q}</b><button aria-label="Mais" disabled={q >= pode} onClick={() => setN(q + 1)}>+</button>{[10, 50].map((k) => <button key={k} className="pula" disabled={pode < k} onClick={() => setN(k)}>{k}</button>)}</div>}
          <Btn main disabled={hud.gold < cada * q} onClick={() => leva(id, q)}>Comprar{q > 1 ? ` ${q}` : ""}<Coins n={cada * q} /></Btn>
          {hud.gold < cada && <p className="bad">Falta ouro: {(cada - hud.gold).toLocaleString("pt-BR")}.</p>}
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ vender: marca na mochila, vê a conta, e vende tudo de uma vez. Do lado, o que dá pra pegar de volta
const ATE: [Grade, string][] = [["comum", "Peças comuns"], ["encantado", "Até encantadas"]];
function Vender({ game, hud, sel, setSel }: P & { sel: ReadonlySet<string>; setSel: (s: ReadonlySet<string>) => void }) {
  const [certo, setCerto] = useState(false), [indo, setIndo] = useState(false), ch = game.ch, velhos = ch.d.vendidos ?? [];
  const inv = [...ch.d.inv].sort((a, b) => a.y - b.y || a.x - b.x).map((e) => e.item), l = inv.filter((i) => sel.has(i.uid)), total = l.reduce((s, i) => s + precoVenda(i) * i.qty, 0), caras = l.filter((i) => i.grade && cuidado(i)).length;
  const poe = (s: ReadonlySet<string>) => (sfx.click(), setSel(s), setCerto(false)), troca = (u: string) => { const s = new Set(sel); if (!s.delete(u)) s.add(u); poe(s); };
  const marca = (g: Grade) => { const s = soltas(ch, g).map((i) => i.uid); poe(new Set(s.length && s.length === l.length && s.every((u) => sel.has(u)) ? [] : s)); };
  const vende = () => { if (caras && !certo) return setCerto(true); setIndo(true), game.sellMany(l.map((i) => i.uid), () => (setIndo(false), setSel(new Set()), setCerto(false))); };
  useEffect(() => { if (!indo) return; const t = setTimeout(() => setIndo(false), 4000); return () => clearTimeout(t); }, [indo]);
  return (
    <div className="craft venda-j">
      <div className="minha-bolsa" data-drop="venda">
        <div className="marca"><span>Marcar:</span>{ATE.map(([g, t]) => { const n = soltas(ch, g).length; return <button key={g} className="btn small" disabled={!n} onClick={() => marca(g)}>{t} <small>{n}</small></button>; })}{l.length > 0 && <button className="btn small" onClick={() => poe(new Set())}>Desmarcar</button>}</div>
        {inv.length ? <div className="grid saco rolagem">{inv.map((it) => <Slot key={it.uid} it={it} sel={sel.has(it.uid)} onDown={() => troca(it.uid)} tipNode={() => <Comparada game={game} hud={hud} it={it} from="bag" price={precoVenda(it) * it.qty} />}>{sel.has(it.uid) && <em className="visto" aria-hidden="true">✓</em>}</Slot>)}</div> : <p className="none">A mochila está vazia.</p>}
      </div>
      <div className="bench">
        <h4>{l.length ? (l.length === 1 ? "1 coisa marcada" : `${l.length} coisas marcadas`) : "Nada marcado"}</h4>
        {l.length > 0 && <ul className="nota">{l.map((it) => <li key={it.uid}><Icon of="itens" id={iconOf(it.tpl)} /><span style={{ color: it.grade && it.grade !== "comum" ? corItem(it) : undefined }}>{nomeItem(it)}{it.qty > 1 ? ` ×${it.qty}` : ""}</span><Coins n={precoVenda(it) * it.qty} /></li>)}</ul>}
        {l.length > 0 && <div className="fecha">
          {certo && <p className="bad">{caras === 1 ? "Uma delas é rara, reforçada, com runa ou feita à mão." : `${caras} delas são raras, reforçadas, com runa ou feitas à mão.`}</p>}
          <Btn main disabled={indo} onClick={vende}>{certo ? "Vender mesmo" : "Vender"}<Coins n={total} /></Btn>
        </div>}
        <h5>Pegar de volta</h5>
        {velhos.length ? <ul className="nota volta">{velhos.map(({ it, preco }) => <li key={it.uid} {...tipFor(() => <Comparada game={game} hud={hud} it={it} from="loja" price={preco} />)}><Icon of="itens" id={iconOf(it.tpl)} /><span style={{ color: it.grade && it.grade !== "comum" ? corItem(it) : undefined }}>{nomeItem(it)}{it.qty > 1 ? ` ×${it.qty}` : ""}</span><Coins n={preco} /><Btn small disabled={hud.gold < preco} onClick={() => game.buyBack(it.uid)}>Recomprar</Btn></li>)}</ul> : <p className="dim">As últimas {RECOMPRA} coisas que você vender ficam aqui, pelo mesmo preço que recebeu.</p>}
      </div>
    </div>
  );
}

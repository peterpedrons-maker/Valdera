import { type ReactNode, useEffect, useState } from "react";
import { sfx } from "@/game/audio";
import { tpl } from "@/sim/data/items";
import { INV_H, INV_W } from "@/sim/inventory";
import type { ItemInstance } from "@/sim/types";
import { VAULT_ABAS, VAULT_ALT, VAULT_H, VAULT_W } from "@/sim/vault";
import { Btn, Coins, Slot, type Drag, type From } from "./kit";
import type { P } from "./Hud";
import { ItemInfo, type Start } from "./Windows";

// O ARMAZÉM: 324 espaços em seis abas, e uma tela pra guardar (ou tirar) várias coisas de uma vez, marcando na grade (dono, 02/01/2027). As três abas têm a mesma altura
type Aba = "ver" | "guarda" | "tira";
const ABAS: [Aba, string][] = [["ver", "Guardado"], ["guarda", "Guardar vários"], ["tira", "Tirar vários"]], POR = VAULT_W * VAULT_ALT, naPagina = { n: 0 };
const GRUPOS: [string, (it: ItemInstance) => boolean][] = [["Tudo", () => true], ["Peças", (i) => !!tpl(i.tpl).slot], ["Materiais", (i) => tpl(i.tpl).kind === "material"], ["Poções", (i) => tpl(i.tpl).kind === "potion"]];

export function VaultWin({ game, hud, start, drag }: P & { start: Start; drag: Drag | null }) {
  const [aba, setAba] = useState<Aba>("ver"), [pag, setPag] = useState(naPagina.n), v = game.vault, cheias = Array.from({ length: VAULT_ABAS }, (_, n) => v.inv.filter((e) => Math.floor(e.y / VAULT_ALT) === n).length);
  const cells: ReactNode[] = [];
  if (aba === "ver") for (let y = pag * VAULT_ALT; y < (pag + 1) * VAULT_ALT; y++) for (let x = 0; x < VAULT_W; x++) {
    const it = v.inv.find((e) => e.x === x && e.y === y)?.item;
    cells.push(<Slot key={`${x},${y}`} it={it} drop="cofre" off={drag?.it.uid === it?.uid && !!it} onDown={it && start(it, "cofre" as From)} onUse={it && (() => game.withdraw(it.uid))} tipNode={it && (() => <><ItemInfo game={game} hud={hud} it={it} from="obra" /><p className="hint">Botão direito: tirar</p></>)} />);
  }
  return (
    <div className="vault">
      <nav className="tabs">{ABAS.map(([k, t]) => <button key={k} className={aba === k ? "on" : ""} aria-pressed={aba === k} onClick={() => (sfx.click(), setAba(k))}>{t}</button>)}</nav>
      {aba === "ver" ? (
        <>
          <nav className="paginas" aria-label="Abas do armazém">{cheias.map((n, i) => <button key={i} className={`${pag === i ? "on" : ""}${n >= POR ? " cheia" : ""}`} aria-pressed={pag === i} aria-label={`Aba ${i + 1}: ${n} de ${POR}`} onClick={() => (sfx.click(), (naPagina.n = i), setPag(i))}>{i + 1}<i><u style={{ width: `${(n / POR) * 100}%` }} /></i></button>)}</nav>
          <div className="grid cofre">{cells}</div>
          <div className="pe-cofre"><button className="sort" disabled={!v.inv.length} onClick={() => game.sortVault()}>Organizar</button><span className="dim">{v.inv.length} de {VAULT_W * VAULT_H} espaços</span></div>
        </>
      ) : <Varios key={aba} game={game} hud={hud} tira={aba === "tira"} />}
      <div className="purse">
        <span>Ouro guardado <Coins n={v.gold} /></span>
        <span className="row">{[100, 1000, 10000].map((n) => <Btn key={n} small disabled={!hud.gold} onClick={() => (sfx.coin(), game.moveGold(n))}>+{n.toLocaleString("pt-BR")}</Btn>)}<Btn small disabled={!v.gold} onClick={() => (sfx.coin(), game.moveGold(-v.gold))}>Tirar tudo</Btn></span>
      </div>
    </div>
  );
}

// marca na grade, e vai tudo num clique. Não coube tudo: vai o que couber, e o resto continua onde estava
function Varios({ game, hud, tira }: P & { tira: boolean }) {
  const [sel, setSel] = useState<ReadonlySet<string>>(new Set()), [indo, setIndo] = useState(false);
  const inv = [...(tira ? game.vault.inv : game.ch.d.inv)].sort((a, b) => a.y - b.y || a.x - b.x).map((e) => e.item), l = inv.filter((i) => sel.has(i.uid)), livres = tira ? INV_W * INV_H - game.ch.d.inv.length : VAULT_W * VAULT_H - game.vault.inv.length;
  const poe = (s: ReadonlySet<string>) => (sfx.click(), setSel(s)), troca = (u: string) => { const s = new Set(sel); if (!s.delete(u)) s.add(u); poe(s); };
  // o grupo inteiro já marcado: desmarca só ele
  const grupo = (f: (it: ItemInstance) => boolean) => { const q = inv.filter(f).map((i) => i.uid), s = new Set(sel), todos = q.every((u) => s.has(u)); for (const u of q) todos ? s.delete(u) : s.add(u); poe(s); };
  useEffect(() => { if (!indo) return; const t = setTimeout(() => setIndo(false), 4000); return () => clearTimeout(t); }, [indo]);
  const vai = () => (setIndo(true), game.cofreLote(tira, l.map((i) => i.uid), () => (setIndo(false), setSel(new Set()))));
  return (
    <>
      <nav className="paginas por-tipo" aria-label="Marcar">{GRUPOS.map(([t, f]) => { const q = inv.filter(f), on = q.length > 0 && q.every((i) => sel.has(i.uid)); return <button key={t} className={on ? "on" : ""} aria-pressed={on} disabled={!q.length} onClick={() => grupo(f)}>{t} <small>{q.length}</small></button>; })}</nav>
      <div className="grid cofre varios">{inv.map((it) => <Slot key={it.uid} it={it} sel={sel.has(it.uid)} onDown={() => troca(it.uid)} tipNode={() => <ItemInfo game={game} hud={hud} it={it} from="obra" />}>{sel.has(it.uid) && <em className="visto" aria-hidden="true">✓</em>}</Slot>)}{!inv.length && <p className="dim vazio">{tira ? "O armazém está vazio." : "A mochila está vazia."}</p>}</div>
      <div className="pe-cofre"><Btn main disabled={!l.length || indo || !livres} onClick={vai}>{l.length ? `${tira ? "Tirar" : "Guardar"} ${l.length} ${l.length === 1 ? "item" : "itens"}` : `Marque o que quer ${tira ? "tirar" : "guardar"}`}</Btn><span className={livres < l.length ? "bad" : "dim"}>{livres} {livres === 1 ? "espaço livre" : "espaços livres"} {tira ? "na mochila" : "no armazém"}</span></div>
    </>
  );
}

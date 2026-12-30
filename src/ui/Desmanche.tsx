import { useState } from "react";
import { sfx } from "@/game/audio";
import { nomeDe } from "@/sim/coleta";
import { MARTELO, ORDEM_G, cuidado, desmonta, rendeDe, soltas } from "@/sim/desmanche";
import { ITEM_TPL, iconOf, tpl } from "@/sim/data/items";
import { RECURSO } from "@/sim/data/oficios";
import type { Grade, ItemInstance } from "@/sim/types";
import { Btn, Icon, Slot, tipFor } from "./kit";
import type { P } from "./Hud";
import { Comparada } from "./Windows";

// Desmanchar: marca as peças, vê o que vem de cada uma somado, e bate o martelo. É a mesma tela na mochila (gasta Martelo) e no ferreiro (de graça).
const ATE: [Grade, string][] = [["comum", "Comuns"], ["encantado", "Até encantados"], ["raro", "Até raros"]];
const nome = (id: string) => (RECURSO[id] ? nomeDe(id) : ITEM_TPL[id].name);
export function Desmanche({ game, hud }: P) {
  const [sel, setSel] = useState<Set<string>>(new Set()), [certo, setCerto] = useState(false), [indo, setIndo] = useState(false);
  const ch = game.ch, ferreiro = hud.talk?.service === "refino", usos = ch.count(MARTELO), g = (i: ItemInstance) => ORDEM_G.indexOf(i.grade!);
  const itens = ch.d.inv.map((e) => e.item).filter(desmonta).sort((a, b) => g(a) - g(b) || tpl(a.tpl).level - tpl(b.tpl).level), l = itens.filter((i) => sel.has(i.uid));
  const soma = new Map<string, number>(), talvez = new Set<string>();
  for (const i of l) { const { certo: c, achado } = rendeDe(i); for (const [id, n] of c) soma.set(id, (soma.get(id) ?? 0) + n); if (achado) achado[1] >= 1 ? soma.set(achado[0], (soma.get(achado[0]) ?? 0) + 1) : talvez.add(achado[0]); }
  const falta = !ferreiro && usos < l.length, avisa = l.filter(cuidado).length;
  const troca = (uid: string) => { const s = new Set(sel); if (!s.delete(uid)) s.add(uid); sfx.click(), setSel(s), setCerto(false); };
  const marca = (ate: Grade) => { const s = soltas(ch, ate).map((i) => i.uid), ja = s.length > 0 && s.length === l.length && s.every((u) => sel.has(u)); sfx.click(), setSel(new Set(ja ? [] : s)), setCerto(false); };
  const bate = () => { if (avisa && !certo) return setCerto(true); setIndo(true), game.desmancha(l.map((i) => i.uid), () => (setIndo(false), setSel(new Set()), setCerto(false))); };
  return (
    <div className="desmanche">
      <p className="usos">{ferreiro ? <span>No ferreiro é de graça.</span> : <><Icon of="itens" id={iconOf(MARTELO)} label="Martelo de Desmanche" /><span><b>{usos}</b> {usos === 1 ? "uso" : "usos"} de Martelo{usos ? "" : ". Todo ferreiro vende, ou desmancha de graça ali mesmo."}</span></>}</p>
      {itens.length ? (
        <>
          <div className="marca">{ATE.map(([k, t]) => { const n = soltas(ch, k).length; return <button key={k} className="btn small" disabled={!n} onClick={() => marca(k)}>{t} <small>{n}</small></button>; })}</div>
          <div className="grid saco rolagem">{itens.map((it) => <Slot key={it.uid} it={it} sel={sel.has(it.uid)} onDown={() => troca(it.uid)} tipNode={() => <Comparada game={game} hud={hud} it={it} from="bag" />}>{sel.has(it.uid) && <em className="visto" aria-hidden="true">✓</em>}</Slot>)}</div>
          <div className="rende" aria-live="polite">
            {l.length ? <><h5>Você recebe</h5><ul>{[...soma].map(([id, n]) => <li key={id} {...tipFor(() => <h5>{nome(id)}</h5>)}><Icon of="itens" id={RECURSO[id] ? id : iconOf(id)} /><b>{n}</b> <span>{nome(id)}</span></li>)}{[...talvez].map((id) => <li key={"t" + id} className="dim"><Icon of="itens" id={RECURSO[id] ? id : iconOf(id)} /><span>com sorte, {nome(id)}</span></li>)}</ul></> : <p className="dim">Toque nas peças que não servem mais. Quanto maior o nível e a raridade, mais material volta.</p>}
          </div>
          {falta && l.length > 0 && <p className="bad">Faltam {l.length - usos} usos de Martelo.</p>}
          {certo && !falta && <p className="bad">{avisa === 1 ? "Uma delas é rara, reforçada ou feita à mão." : `${avisa} delas são raras, reforçadas ou feitas à mão.`} Não tem volta.</p>}
          <Btn main disabled={!l.length || falta || indo} onClick={bate}>{certo ? "Desmanchar mesmo" : l.length > 1 ? `Desmanchar ${l.length} peças` : "Desmanchar"}</Btn>
        </>
      ) : <p className="dim">Não há arma, armadura nem joia solta na mochila.</p>}
    </div>
  );
}

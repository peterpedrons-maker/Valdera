import { useEffect, useState } from "react";
import { sfx } from "@/game/audio";
import { oficioLv, nomeDe, quanto } from "@/sim/coleta";
import { RECURSO } from "@/sim/data/oficios";
import { iconOf } from "@/sim/data/items";
import { COLHE, CULTURAS, OBRAS_T, TERRA_NV, type ObraT } from "@/sim/data/terreno";
import { proxT, type Visita } from "@/sim/terreno";
import type { P } from "./Hud";
import { Bancada } from "./Oficios";
import { Btn, Coins, Icon } from "./kit";

// O TERRENO PRÓPRIO na tela (REGRAS.md, "Terreno próprio"): escolher o que plantar, o que construir, quem pode visitar, e a janela da Pedra de Retorno e da porteira.
export type TelaT = "ida" | "placa" | "bau" | "fogao" | "moinho" | "bancada" | `cova:${number}`;
export const abreTerra = (tela: TelaT) => window.dispatchEvent(new CustomEvent("aurem-terra", { detail: tela }));
export const TITULO_T = (t: TelaT) => (t === "ida" ? "Campo Novo" : t === "placa" ? "Meu terreno" : t === "bau" ? "Baú de casa" : t === "fogao" ? "Fogão" : t === "moinho" ? "Moinho" : t === "bancada" ? "Mesa de trabalho" : "Plantar");
const horas = (h: number) => `${h} ${h === 1 ? "hora" : "horas"}`, ic = (id: string) => (RECURSO[id] ? id : iconOf(id));

export function TerrenoWin({ game, hud, tela, fecha }: P & { tela: TelaT; fecha: () => void }) {
  if (tela === "fogao") return <div className="casa-j"><Bancada game={game} hud={hud} em="cozinha" /></div>;
  if (tela === "moinho") return <div className="casa-j"><Bancada game={game} hud={hud} em="moinho" /></div>;
  if (tela === "bancada") return <Mesa game={game} hud={hud} />;
  if (tela.startsWith("cova:")) return <Plantar game={game} hud={hud} i={+tela.slice(5)} fecha={fecha} />;
  return tela === "placa" ? <Placa game={game} hud={hud} fecha={fecha} /> : <Ida game={game} hud={hud} fecha={fecha} />;
}
function Mesa(p: P) {
  const [em, setEm] = useState<"costura" | "ervas">("costura");
  return <div className="casa-j"><nav className="tabs">{([["costura", "Costurar"], ["ervas", "Fazer poções"]] as const).map(([k, t]) => <button key={k} className={k === em ? "on" : ""} aria-pressed={k === em} onClick={() => (sfx.click(), setEm(k))}>{t}</button>)}</nav><Bancada key={em} {...p} em={em} /></div>;
}
// ------------------------------------------------------------------ na cova vazia: o que plantar
function Plantar({ game, hud, i, fecha }: P & { i: number; fecha: () => void }) {
  const lv = oficioLv(game.ch, "plantio"), l = [...CULTURAS].sort((a, b) => a.nivel - b.nivel), pode = l.filter((c) => c.nivel <= lv), depois = l.filter((c) => c.nivel > lv).slice(0, 2);
  const um = (c: (typeof CULTURAS)[number]) => (
    <li key={c.id}>
      <button disabled={c.nivel > lv || hud.gold < c.ouro} onClick={() => game.terra("terraPlanta", [i, c.id], fecha)}>
        <span className="pic"><Icon of="itens" id={ic(c.da)} /></span>
        <span><b>{c.nome}</b><small>{c.nivel > lv ? `Plantio ${c.nivel}` : `Pronto em ${horas(c.horas)}. Rende de ${COLHE.base} a ${COLHE.base + 2 * COLHE.porRega}${c.arvore ? `, ${c.arvore.vezes} vezes, de ${c.arvore.volta} em ${c.arvore.volta} horas` : ""}`}</small></span>
        {c.nivel <= lv && <em className={hud.gold < c.ouro ? "bad" : ""}><Coins n={c.ouro} /></em>}
      </button>
    </li>
  );
  return <div className="plantar"><p className="dim">Plantio {lv}. Regue duas vezes enquanto cresce, e a colheita dobra.</p><ul>{pode.map(um)}{depois.map(um)}</ul></div>;
}
// ------------------------------------------------------------------ na placa: construir, e quem entra
const QUEM: [Visita, string][] = [["ninguem", "Ninguém"], ["amigos", "Amigos"], ["guilda", "Amigos e guilda"]];
function Placa({ game, hud, fecha }: P & { fecha: () => void }) {
  const ch = game.ch, t = ch.d.terra, [sel, setSel] = useState<ObraT | null>(null); if (!t) return null;
  const obras = OBRAS_T.map((k) => ({ k, p: proxT(ch, k) })), faz = obras.filter((o) => o.p), aqui = faz.find((o) => o.k === sel) ?? faz.find((o) => !o.p!.falta) ?? faz[0];
  return (
    <div className="placa-t">
      {faz.length ? (
        <div className="obras-t">
          <ul>{faz.map(({ k, p }) => <li key={k}><button className={k === aqui.k ? "on" : ""} aria-pressed={k === aqui.k} onClick={() => (sfx.click(), setSel(k))}><b>{p!.nome}</b><small className={p!.falta ? "" : "good"}>{p!.falta ?? "Dá pra fazer agora"}</small></button></li>)}</ul>
          <article>
            <h4>{aqui.p!.nome}</h4><p>{aqui.p!.faz}</p>
            <ul className="cr-pede">{aqui.p!.custa.map(([id, n]) => { const q = quanto(ch, id); return <li key={id} className={q >= n ? "tem" : "falta"}><span className="sai"><span className="pic"><Icon of="itens" id={ic(id)} /></span><b>{nomeDe(id)}</b><em>{q} de {n}</em></span></li>; })}</ul>
            <Btn main disabled={!!aqui.p!.falta} onClick={() => game.terra("terraMelhora", [aqui.k])}>Construir<span className={hud.gold < aqui.p!.ouro ? "bad" : ""}><Coins n={aqui.p!.ouro} /></span></Btn>
            {aqui.p!.falta && <small className="risk">{aqui.p!.falta}</small>}
          </article>
        </div>
      ) : <p>Tudo construído. O terreno não tem mais o que crescer, por enquanto.</p>}
      <footer>
        <span>Quem pode visitar</span>
        <div role="radiogroup" aria-label="Quem pode visitar">{QUEM.map(([k, n]) => <button key={k} role="radio" aria-checked={t.visita === k} className={t.visita === k ? "on" : ""} onClick={() => (sfx.click(), game.terra("terraVisita", [k]))}>{n}</button>)}</div>
        <small className="dim">Visita pode regar. Colher e mexer no baú, só você.</small>
        <Btn small onClick={() => (fecha(), game.terra("terraSai", []))}>Sair do terreno</Btn>
      </footer>
    </div>
  );
}
// ------------------------------------------------------------------ na porteira e em qualquer Pedra de Retorno
function Ida({ game, hud, fecha }: P & { fecha: () => void }) {
  const [l, setL] = useState<{ id: string; nome: string; nv: number; cls: string }[] | null>(null), pode = hud.level >= TERRA_NV;
  useEffect(() => { game.terra("terraLista", [], (r) => setL((r.l as never) ?? [])); }, [game]);
  return (
    <div className="ida-t">
      <p>{pode ? "Um pedaço de chão só seu, com casa, covas de plantar e um baú. Ninguém entra sem você deixar." : `O Campo Novo dá um terreno de graça pra cada um, a partir do nível ${TERRA_NV}.`}</p>
      <Btn main disabled={!pode} onClick={() => (fecha(), game.terra("terraVai", [null]))}>Ir pro meu terreno</Btn>
      <h5>Visitar</h5>
      {l === null ? <p className="dim">Vendo quem está em casa…</p> : l.length ? <ul>{l.map((q) => <li key={q.id}><Icon of="classes" id={q.cls} /><span><b>{q.nome}</b><small>Nível {q.nv}</small></span><Btn small onClick={() => (fecha(), game.terra("terraVai", [q.id]))}>Visitar</Btn></li>)}</ul> : <p className="dim">Nenhum amigo com terreno aberto está no mundo agora.</p>}
    </div>
  );
}

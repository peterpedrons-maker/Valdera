import { useSyncExternalStore } from "react";
import { sfx } from "@/game/audio";
import { oficioLv } from "@/sim/coleta";
import { socketed, refinable, lendaDe, PASSA_PERDE } from "@/sim/craft";
import { desmonta } from "@/sim/desmanche";
import { floorAt } from "@/sim/data/caves";
import { SERV, fontesDe, quemFaz, usosDe, type Serv, type Uso } from "@/sim/data/onde";
import { OFICIOS, type OficioId } from "@/sim/data/oficios";
import { NOME_MAPA, mapaDe, type Mapa } from "@/sim/data/passagens";
import { PEDRAS } from "@/sim/data/pedras";
import type { ItemInstance } from "@/sim/types";
import type { P } from "./Hud";
import { Btn, hideTip } from "./kit";
import { Marca, sinalDe } from "./sinais";

// ONDE FAZER CADA COISA: a mesma resposta na dica do item, na ficha dele, no balcão, no livro de receitas e no guia (Ajuda, e o botão da mochila).
// As regras estão em sim/data/onde.ts. Aqui se acha a pessoa certa: no mapa em que se está, a mais perto; senão, a de Tresvias
export interface Quem { id: string; nome: string; papel: string; x: number; z: number; mapa: Mapa; lugar: string; aqui: boolean }
export function acha({ game, hud }: P, ids: string[]): Quem | null {
  const fora = floorAt(hud.x, hud.z) < 0, l = game.moradores.filter((n) => ids.includes(n.id)).map((n): Quem & { d: number } => {
    const mapa = mapaDe(n.z), p = PEDRAS.find((q) => q.mapa === mapa && Math.hypot(q.x - n.x, q.z - n.z) < 75);
    return { ...n, mapa, lugar: p?.nome ?? NOME_MAPA[mapa], aqui: fora && mapa === hud.mapa, d: Math.hypot(n.x - hud.x, n.z - hud.z) };
  });
  return l.filter((q) => q.aqui).sort((a, b) => a.d - b.d)[0] ?? l.find((q) => q.lugar === "Tresvias") ?? l.filter((q) => game.ch.d.viu?.includes(q.mapa)).sort((a, b) => a.d - b.d)[0] ?? l[0] ?? null;
}
// o pino que o mapa mostra quando a pessoa está em outra região
export interface Pino { mapa: Mapa; x: number; z: number; nome: string; lugar: string }
let pino: Pino | null = null; const ouvem = new Set<() => void>();
export const poePino = (p: Pino | null) => { pino = p; ouvem.forEach((f) => f()); };
export const usePino = () => useSyncExternalStore((f) => (ouvem.add(f), () => void ouvem.delete(f)), () => pino, () => null);
export const vai = (p: P, q: Quem) => { hideTip(), sfx.click(); if (q.aqui) return window.dispatchEvent(new CustomEvent("aurem-indo")), p.game.approach(q.id); poePino(q), window.dispatchEvent(new CustomEvent("aurem-mapa")); };
export const Ir = ({ p, q }: { p: P; q: Quem }) => (p.hud.talk?.id === q.id ? <small className="good">É aqui</small> : <Btn small onClick={() => vai(p, q)}>{q.aqui ? "Ir até lá" : "Ver no mapa"}</Btn>);

const Pede = ({ game, of, nivel }: { game: P["game"]; of?: OficioId; nivel?: number }) => { if (!of || !nivel) return null; const tem = oficioLv(game.ch, of); return <> · <span className={tem < nivel ? "bad" : ""}>{OFICIOS[of].nome} {nivel}{tem < nivel ? ` (você tem ${tem})` : ""}</span></>; };
// `botao`: na ficha, com o botão de ir; na dica do mouse, só o texto
function Linha({ p, txt, ids, aba, of, nivel, botao }: { p: P; txt: string; ids?: string[]; aba?: string; of?: OficioId; nivel?: number; botao?: boolean }) {
  const q = ids ? acha(p, ids) : null, s = q && sinalDe(q.id);
  return (
    <li>
      {s ? <Marca s={s} /> : <i />}
      <span><b>{txt}</b>{(q || of) && <small>{q ? <>{q.nome}, {q.lugar}{aba ? `, aba ${aba}` : ""}</> : null}{q ? <Pede game={p.game} of={of} nivel={nivel} /> : of && nivel ? <>{OFICIOS[of].nome} {nivel}{oficioLv(p.game.ch, of) < nivel ? <span className="bad"> (você tem {oficioLv(p.game.ch, of)})</span> : null}</> : null}</small>}</span>
      {botao && q && <Ir p={p} q={q} />}
    </li>
  );
}
const deServ = (p: P, u: Uso, botao?: boolean) => <Linha key={u.serv + u.faz} p={p} txt={u.faz} ids={quemFaz(u.serv)} aba={SERV[u.serv].aba} of={u.of} nivel={u.nivel} botao={botao} />;
export function OndeUsar({ id, botao, ...p }: P & { id: string; botao?: boolean }) {
  const l = usosDe(id); if (!l.length) return null;
  return <div className="onde-j"><h6>Onde usar</h6><ul>{l.map((u) => deServ(p, u, botao))}</ul></div>;
}
export function OndeAchar({ id, botao, ...p }: P & { id: string; botao?: boolean }) {
  const l = fontesDe(id); if (!l.length) return null;
  return <div className="onde-j"><h6>Onde conseguir</h6><ul>{l.map((f) => <Linha key={f.txt} p={p} txt={f.txt} ids={f.gente ?? (f.serv && quemFaz(f.serv))} aba={f.gente ? "Loja" : f.serv && SERV[f.serv].aba} of={f.of} nivel={f.nivel} botao={botao} />)}</ul></div>;
}
// arma, escudo e roupa: o que dá pra melhorar nesta peça
export function melhoras(it: ItemInstance): Uso[] {
  const l: Uso[] = [], cheio = (it.engr ?? []).filter(Boolean).length, r = it.refine ?? 0;
  if (refinable(it)) l.push({ serv: "reforco", faz: r ? `Reforçar mais (está em +${r})` : "Reforçar, até +15" });
  if (socketed(it)) l.push({ serv: "runa", faz: (it.sockets ?? 0) > cheio ? "Pôr runa no encaixe vazio" : it.chis ? "Trocar a runa do encaixe" : it.sockets ? "Trocar a runa, ou abrir outro encaixe" : "Abrir encaixe e pôr runa" });
  if (lendaDe(it.tpl)) l.push({ serv: "lendaria", faz: "Despertar o poder" });
  if (refinable(it) && r > PASSA_PERDE) l.push({ serv: "passa", faz: "Passar o reforço pra outra peça" });
  if (desmonta(it)) l.push({ serv: "desmancha", faz: "Desmanchar e aproveitar o material" });
  return l;
}
export function OndeMelhorar({ it, ...p }: P & { it: ItemInstance }) {
  const l = melhoras(it); if (!l.length) return null;
  return <details className="onde-j"><summary>Onde melhorar</summary><ul>{l.map((u) => deServ(p, u, true))}</ul></details>;
}

// o guia: todo serviço do jogo, com quem faz e o botão de ir
const PARTES: [string, Serv[]][] = [["Melhorar o equipamento", ["reforco", "runa", "passa", "lendaria", "desmancha"]], ["Fazer coisas", ["forja", "costura", "runas", "ervas", "cozinha"]], ["Na cidade", ["vende", "leilao", "armazem", "voo"]]];
export const abreGuia = () => { hideTip(), sfx.click(), window.dispatchEvent(new CustomEvent("aurem-guia")); };
export function Guia(p: P) {
  return (
    <div className="guia">
      {PARTES.map(([t, l]) => (
        <section key={t}>
          <h5>{t}</h5>
          <ul>{l.map((s) => { const q = acha(p, quemFaz(s)), m = q && sinalDe(q.id); return <li key={s}>{m && <Marca s={m} />}<div><b>{SERV[s].nome}</b><p>{SERV[s].diz}</p>{q && <small>{q.nome}, {q.papel.toLowerCase()}. {q.lugar}{SERV[s].aba ? `, aba ${SERV[s].aba}` : ""}</small>}</div>{q && <Ir p={p} q={q} />}</li>; })}</ul>
        </section>
      ))}
    </div>
  );
}

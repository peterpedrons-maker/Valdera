import { useEffect, useState } from "react";
import { sfx } from "@/game/audio";
import { ferrLv, nomeDe, oficioLv, oficioXp, proxFerr, quanto, rende } from "@/sim/coleta";
import { FERRAMENTA, NIVEL_T, NOME_F, OFICIOS, OFICIO_MAX, RECEITAS, RECURSO, REGIOES, xpOficio, type OficioId, type Oficina, type Receita } from "@/sim/data/oficios";
import { ITEM_TPL, iconOf } from "@/sim/data/items";
import type { Tier } from "@/sim/types";
import { Btn, Coins, Icon, tipFor } from "./kit";
import type { P } from "./Hud";

// Ofícios: a janela (nível, ferramenta e Saco de Recursos) e a bancada de quem trabalha com isso em Tresvias.

const TODOS = Object.keys(OFICIOS) as OficioId[];
const DE: Record<Oficina, string> = { forja: "Nilo, o ferreiro", runas: "Vasco, o gravador", ervas: "Berta, a boticária", cozinha: "Zilda, a taberneira" };
const desc = (id: string) => RECURSO[id]?.serve ?? ITEM_TPL[id].desc;
const icone = (id: string) => (RECURSO[id] ? id : iconOf(id));
const Dica = ({ id }: { id: string }) => {
  const q = RECURSO[id];
  return (
    <>
      <h5>{nomeDe(id)}</h5>
      <p>{desc(id)}</p>
      {q && <p className="dim">{q.feito ? `Quem faz é ${DE[q.of === "lenhador" ? "forja" : "runas"]}.` : `${q.achado ? "Achado raro de" : "Vem de"} ${OFICIOS[q.of].ponto[q.tier].toLowerCase()} (${OFICIOS[q.of].nome} ${NIVEL_T[q.tier]}).`}</p>}
    </>
  );
};

// ------------------------------------------------------------------ janela
export function Oficios({ game }: P) {
  const ch = game.ch, saco = Object.values(RECURSO).filter((q) => quanto(ch, q.id) > 0);
  return (
    <div className="oficios">
      <div className="cinco">{TODOS.map((of) => {
        const o = OFICIOS[of], lv = oficioLv(ch, of), f = ferrLv(ch, of), need = xpOficio(lv), xp = oficioXp(ch, of), max = lv >= OFICIO_MAX, prox = FERRAMENTA[of][f];
        // o próximo passo, em uma linha
        const dica = !f ? `Compre a ${o.ferramenta} com o Nilo, em Tresvias, por ${prox.ouro} de ouro.` : prox ? (lv >= prox.nivel ? `O Nilo já pode fazer a ${NOME_F(of, f + 1)}.` : `No nível ${prox.nivel}: ${o.ponto.medio}, com a ${NOME_F(of, f + 1)}.`) : "";
        return (
          <section key={of}>
            <span className={`ferr${f ? "" : " falta"}`}><Icon of="itens" id={`ferr-${of}-${Math.max(1, f)}`} label={f ? NOME_F(of, f) : `sem ${o.ferramenta}`} /></span>
            <div>
              <h4>{o.nome} <b>{lv}</b></h4>
              <div className="meter" role="img" aria-label={max ? "nível máximo" : `${xp} de ${need} de experiência`}><i style={{ transform: `scaleX(${max ? 1 : xp / need})` }} /><span>{max ? "nível máximo" : `${xp.toLocaleString("pt-BR")} / ${need.toLocaleString("pt-BR")}`}</span></div>
              <p>{o.onde}</p>
              {dica && <p className={!f || (prox && lv >= prox.nivel) ? "good" : "dim"}>{dica}</p>}
            </div>
          </section>
        );
      })}
        <div className="bolsa">
      <h4 className="titulo">Saco de Recursos</h4>
      {saco.length ? (
        <div className="grid saco">
          {saco.map((q) => (
            <button key={q.id} className="slot" aria-label={`${q.nome}, ${quanto(ch, q.id)}`} {...tipFor(() => <Dica id={q.id} />)}>
              <Icon of="itens" id={q.id} /><b>{quanto(ch, q.id)}</b>
            </button>
          ))}
        </div>
      ) : <p className="dim">Vazio. O que você coletar aparece aqui, e não ocupa a mochila.</p>}
        </div>
      </div>
      <p className="dim">Leve o material a Tresvias: o Nilo faz ferramenta, carvão e Pedra de Refino, o Vasco faz tinta, runas e pergaminhos de refino, a Berta faz poções e a Zilda cozinha.</p>
    </div>
  );
}

// ------------------------------------------------------------------ bancada
const Tem = ({ game, id, n }: { game: P["game"]; id: string; n: number }) => {
  const q = quanto(game.ch, id);
  return (
    <li className={q < n ? "bad" : ""} {...tipFor(() => <Dica id={id} />)}>
      <Icon of="itens" id={icone(id)} /><span>{nomeDe(id)}</span><b>{q.toLocaleString("pt-BR")} / {n.toLocaleString("pt-BR")}</b>
    </li>
  );
};
const NT: Partial<Record<Tier, string>> = { baixo: "Itens até o nível 20", medio: "Do 21 ao 40" };
const tierDe = (r: Receita): Tier => (RECURSO[r.sai[0]]?.tier ?? ITEM_TPL[r.sai[0]].tier ?? (r.id.endsWith("-m") && r.nivel >= 20 ? "medio" : "baixo")) as Tier;

export function Bancada({ game, hud, em }: P & { em: Oficina }) {
  const ch = game.ch, l = RECEITAS.filter((r) => r.em === em);
  const [tier, setTier] = useState<Tier>("baixo"), [id, setId] = useState(em === "forja" ? "ferr-mineracao" : l[0].id), [n, setN] = useState(1), [feito, setFeito] = useState<{ t: string; k: number } | null>(null);
  useEffect(() => {
    if (!feito) return;
    const t = setTimeout(() => setFeito(null), 3000);
    return () => clearTimeout(t);
  }, [feito]);
  const vis = l.filter((r) => em === "ervas" || em === "cozinha" || tierDe(r) === tier), grupos = [...new Set(vis.map((r) => r.grupo))];
  const of = id.startsWith("ferr-") ? (id.slice(5) as OficioId) : null, r = l.find((q) => q.id === id) ?? null;
  const pega = (q: string) => (sfx.click(), setId(q), setN(1), setFeito(null));
  const vira = (t: Tier) => {
    setTier(t);
    if (r) pega(l.find((q) => q.id === r.id.replace(/(baixo|medio)$/, t))?.id ?? r.id);
  };
  const linha = (k: string, ic: string, nome: string, pode: boolean, nota: string) => (
    <li key={k}>
      <button className={id === k ? "on" : ""} aria-pressed={id === k} onClick={() => pega(k)}>
        <Icon of="itens" id={ic} /><span className={pode ? "" : "dim"}>{nome}</span>{nota && <small>{nota}</small>}
      </button>
    </li>
  );
  const max = r ? rende(ch, r) : 0, q = Math.max(1, Math.min(n, Math.max(1, max))), falta = r ? oficioLv(ch, r.of) < r.nivel : false;
  const p = of && proxFerr(ch, of);
  return (
    <div className="fab">
      <div className="lista">
        {em === "forja" && <><h5>Ferramentas</h5><ul>{TODOS.map((o) => { const f = ferrLv(ch, o), k = proxFerr(ch, o); return linha("ferr-" + o, `ferr-${o}-${k ? k.n : f}`, k?.nome ?? NOME_F(o, f), !!k && !k.falta, k ? "" : "tem"); })}</ul></>}
        {em !== "ervas" && em !== "cozinha" && <div className="tiers" role="radiogroup" aria-label="Para itens de que nível">{(["baixo", "medio"] as Tier[]).map((t) => <button key={t} role="radio" aria-checked={t === tier} className={t === tier ? "on" : ""} onClick={() => (sfx.click(), vira(t))}>{NT[t]}</button>)}</div>}
        {grupos.map((g) => (
          <div key={g}>
            <h5>{g}</h5>
            <ul>{vis.filter((k) => k.grupo === g).map((k) => { const v = rende(ch, k), ok = oficioLv(ch, k.of) >= k.nivel; return linha(k.id, icone(k.sai[0]), nomeDe(k.sai[0]).replace(/ \((Baixo|Médio)\)$/, ""), ok && v > 0, ok ? (v ? `×${v}` : "") : `nv. ${k.nivel}`); })}</ul>
          </div>
        ))}
      </div>
      <div className="bench">
        {of && (p ? (
          <>
            <h4>{p.nome}</h4>
            <p>{ferrLv(ch, of) ? `Serve pra ${OFICIOS[of].ponto[(["baixo", "medio", "alto", "altissimo", "supremo"] as Tier[])[p.n - 1]].toLowerCase()}, trabalha mais rápido e acha mais raridade.` : `Sem ela não dá pra trabalhar com ${OFICIOS[of].nome}.`} Fica no cinto, fora da mochila, e não quebra.</p>
            {oficioLv(ch, of) < p.nivel && <p className="risk">Precisa de {OFICIOS[of].nome} {p.nivel}. Você tem {oficioLv(ch, of)}.</p>}
            {p.custa.length > 0 && <ul className="custo">{p.custa.map(([k, v]) => <Tem key={k} game={game} id={k} n={v} />)}</ul>}
            <div className="cost"><span className={hud.gold < p.ouro ? "bad" : ""}><Coins n={p.ouro} /></span></div>
            <Btn main disabled={!!p.falta} onClick={() => game.pegaFerramenta(of)}>{p.n > 1 ? "Melhorar" : "Comprar"}</Btn>
          </>
        ) : <><h4>{NOME_F(of, ferrLv(ch, of))}</h4><p className="dim">É a melhor que o Nilo sabe fazer com o que há por aqui.</p></>)}
        {r && (
          <>
            <h4>{nomeDe(r.sai[0])}{r.sai[1] > 1 && ` ×${r.sai[1]}`}</h4>
            <p>{desc(r.sai[0])}</p>
            {falta && <p className="risk">Precisa de {OFICIOS[r.of].nome} {r.nivel}. Você tem {oficioLv(ch, r.of)}.</p>}
            <ul className="custo">{r.entra.map(([k, v]) => <Tem key={k} game={game} id={k} n={v * q} />)}</ul>
            <div className="qtd">
              <Btn small disabled={q <= 1} onClick={() => setN(q - 1)}>−</Btn>
              <b aria-label="quantidade">{q}</b>
              <Btn small disabled={q >= max} onClick={() => setN(q + 1)}>+</Btn>
              <Btn small disabled={q >= max} onClick={() => setN(max)}>Máximo</Btn>
              <span className={hud.gold < r.ouro * q ? "bad" : ""}><Coins n={r.ouro * q} /></span>
            </div>
            <Btn main disabled={falta || max < 1} onClick={() => { const f = game.fazReceita(r, q); if (f.ok) setFeito({ t: `Pronto: ${f.text}`, k: Math.random() }), setN(1); }}>Fazer</Btn>
          </>
        )}
        {feito && <p key={feito.k} className="result good" role="status">{feito.t}</p>}
      </div>
    </div>
  );
}

// onde se coleta, pro mapa: um sinal por região
export const regioesDe = (mapa: string) => REGIOES.filter((r) => r.mapa === mapa);

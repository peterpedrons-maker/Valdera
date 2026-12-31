import { useEffect, useId, useState } from "react";
import { mioloFaccao } from "@/game/brasao-faccao";
import { sfx } from "@/game/audio";
import { DOMINIO, LADOS, NV_FACCAO, OUTRO, PATENTES, REPUTACAO, TROCA_LADO_DIAS, patenteDe, repDe, type Lado } from "@/sim/faccoes";
import { TERRAS, nomeTerra } from "@/sim/social/guerra";
import { REGRA_MAPA, REGRA_TEXTO } from "@/sim/regra-mapa";
import type { P } from "./Hud";
import { Btn, Coins } from "./kit";
import { EscudoPvp } from "./sinais";

// FACÇÃO (PVP.md): a escolha do lado, e depois dela a honra, a reputação e a guerra pelas terras.
export function BrasaoFaccao({ l, size = 48, label }: { l: Lado; size?: number; label?: string }) {
  const id = useId().replace(/:/g, "");
  return <svg className="brasao" width={size} height={size * 1.12} viewBox="0 0 100 112" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} dangerouslySetInnerHTML={{ __html: mioloFaccao(l, id) }} />;
}
const LL: Lado[] = ["dravok", "lioren"];
const mil = (n: number) => Math.round(n).toLocaleString("pt-BR");
// de tempos em tempos pergunta ao servidor como anda a guerra, só com alguma janela dela aberta
export function useGuerra(game: P["game"]) {
  useEffect(() => { if (game.semGuerra) return; const ve = () => game.pedeSocial({ t: "faccao.ve" }); ve(); const t = setInterval(ve, 5000); return () => clearInterval(t); }, [game]);
  return game.social.guerra;
}

export function Faccao({ game, hud }: P) {
  const g = useGuerra(game), eu = hud.faccao;
  return eu.lado ? <Minha game={game} hud={hud} g={g} lado={eu.lado} /> : <Escolha game={game} hud={hud} g={g} />;
}
type G = { g: ReturnType<typeof useGuerra> };

function Escolha({ game, hud, g }: P & G) {
  const [quer, setQuer] = useState<Lado | null>(null), pode = hud.level >= NV_FACCAO && !game.semGuerra;
  return (
    <div className="faccao escolha">
      <p className="abre">{game.semGuerra ? "As facções chegam assim que o servidor atualizar. É rapidinho." : pode ? "O mundo está partido, e cada lado quer juntar os pedaços do seu jeito. Escolha por quem você luta." : `No nível ${NV_FACCAO} você escolhe um lado. Até lá, ninguém pode atacar você fora de duelo.`}</p>
      <div className="lados">
        {LL.map((l) => { const q = LADOS[l], n = g?.gente[l === "dravok" ? 0 : 1]; return (
          <article key={l} className={`${l}${quer === l ? " on" : ""}`}>
            <BrasaoFaccao l={l} size={104} />
            <h3>{q.nome}</h3><em>{q.lema}</em>
            <p>{q.texto}</p><p>{q.quer}</p>
            {n !== undefined && <small>{n === 0 ? "Ninguém jurou ainda" : n === 1 ? "1 pessoa já jurou" : `${n} pessoas já juraram`}</small>}
            {pode && quer !== l && <Btn main onClick={() => (sfx.click(), setQuer(l))}>Lutar por {q.nome}</Btn>}
            {pode && quer === l && <div className="certeza"><b>Jurar lealdade a {q.nome}?</b><span>Só dá pra trocar daqui a {TROCA_LADO_DIAS} dias.</span><div><Btn main onClick={() => (game.pedeSocial({ t: "faccao.jura", lado: l }), setQuer(null))}>Jurar</Btn><Btn onClick={() => setQuer(null)}>Ainda não</Btn></div></div>}
          </article>
        ); })}
      </div>
      <ul className="muda">
        <li><b>Do seu lado</b> estão as pessoas de nome azul. Vocês têm um canal só de vocês na conversa.</li>
        <li><b>Do outro lado</b> os nomes são vermelhos. Do Morro dos Ogros em diante eles podem atacar você, e você a eles.</li>
        <li><b>Sem lado</b> você não é atacado em terra disputada, mas também não ganha honra, soldo, nem os {DOMINIO.xp * 100}% de experiência a mais dela.</li>
        <li><b>Paz</b> nas cidades, nos vilarejos, nas masmorras, no Vale do Trigal e na Estrada Velha. Trocas, barracas e amizades valem entre os dois lados.</li>
      </ul>
    </div>
  );
}

const falta = (ms: number) => { const m = Math.max(1, Math.round(ms / 60e3)); return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}` : `${m} min`; };
function Minha({ game, hud, g, lado }: P & G & { lado: Lado }) {
  const q = LADOS[lado], { honra, rep } = hud.faccao, p = patenteDe(honra), prox = PATENTES[p + 1], r = repDe(rep), [troca, setTroca] = useState(false);
  const n: [number, number] = g ? Object.values(g.dono).reduce<[number, number]>((s, l) => (l === "dravok" ? [s[0] + 1, s[1]] : [s[0], s[1] + 1]), [0, 0]) : [0, 0];
  const o = g?.ontem, meu = lado === "dravok" ? 0 : 1;
  return (
    <div className="faccao minha">
      <header className={lado}>
        <BrasaoFaccao l={lado} size={84} />
        <div><h3>{q.nome}</h3><em>{q.lema}</em>
          <div className="honra"><b>{PATENTES[p][1]}</b><span className="tira"><i style={{ width: `${prox ? Math.min(100, ((honra - PATENTES[p][0]) / (prox[0] - PATENTES[p][0])) * 100) : 100}%` }} /><s>{prox ? `${mil(honra)} de ${mil(prox[0])} de honra` : `${mil(honra)} de honra`}</s></span>{prox && <small>depois vem {prox[1]}</small>}</div>
        </div>
      </header>
      <section className="nome" style={{ borderColor: REPUTACAO[r].cor }}><b style={{ color: REPUTACAO[r].cor }}>{REPUTACAO[r].nome}</b><span>{rep < 0 && `Reputação ${mil(rep)}. `}{REPUTACAO[r].perde}{rep < 0 && " Volta aos poucos jogando, e mais depressa derrubando gente procurada."}</span></section>
      {!g ? <p className="vazio">Buscando notícias da guerra…</p> : <>
        <section className="placar">
          <div className="dravok"><BrasaoFaccao l="dravok" size={34} /><b>{n[0]}</b><span>{LADOS.dravok.nome}<small>{g.gente[0] === 1 ? "1 pessoa" : `${g.gente[0]} pessoas`}</small></span></div>
          <p>{n[0] === n[1] ? "Terras empatadas" : <><b>{LADOS[n[0] > n[1] ? "dravok" : "lioren"].nome}</b> domina</>}<small>As terras se decidem em {falta(g.vira)}</small></p>
          <div className="lioren"><span>{LADOS.lioren.nome}<small>{g.gente[1] === 1 ? "1 pessoa" : `${g.gente[1]} pessoas`}</small></span><b>{n[1]}</b><BrasaoFaccao l="lioren" size={34} /></div>
        </section>
        <section className="soldo">
          {g.soldo > 0 ? <><span>O seu soldo chegou: <Coins n={g.soldo} /></span><Btn main onClick={() => game.pedeSocial({ t: "faccao.soldo" })}>Receber</Btn></>
            : <span>Quem domina mais terras na virada do dia reparte {g.cofre > 0 ? <><b>{mil(g.cofre)} de ouro</b> do leilão</> : "uma parte do que o leilão arrecada"} entre quem lutou. Hoje você juntou <b>{mil(g.fiz)}</b> {g.fiz === 1 ? "ponto" : "pontos"}.</span>}
          {o && o.lado && <small>Ontem {LADOS[o.lado].nome} dominou {o.terras[o.lado === "dravok" ? 0 : 1]} {o.terras[o.lado === "dravok" ? 0 : 1] === 1 ? "terra" : "terras"}{o.pagou ? ` e repartiu ${mil(o.pagou)} de ouro entre ${o.gente === 1 ? "1 pessoa" : `${o.gente} pessoas`}` : ""}.</small>}
        </section>
        <ul className="terras">
          {TERRAS.map((m) => { const d = g.dono[m], pt = g.pontos[m] ?? [0, 0], t = pt[0] + pt[1], regra = REGRA_MAPA[m]; return (
            <li key={m}>
              <EscudoPvp r={regra} /><div><b>{nomeTerra(m)}</b><small style={{ color: REGRA_TEXTO[regra].cor }}>{regra === "aberto" ? "PvP aberto" : "Disputado"}</small></div>
              <span className="dono">{d ? <><BrasaoFaccao l={d} size={24} />{LADOS[d].nome}</> : <i>Sem dono</i>}</span>
              <span className={`cabo${t ? "" : " vazio"}`} role="img" aria-label={`Hoje: ${LADOS.dravok.nome} ${mil(pt[0])}, ${LADOS.lioren.nome} ${mil(pt[1])}`}><i style={{ width: `${t ? (pt[0] / t) * 100 : 50}%` }} /><b>{mil(pt[0])}</b><b>{mil(pt[1])}</b></span>
            </li>
          ); })}
        </ul>
        <p className="dica">Cada inimigo vale {DOMINIO.bicho} ponto pra terra onde caiu, cada líder {DOMINIO.lider} e cada chefe {DOMINIO.chefe}. Derrubar gente de {LADOS[OUTRO[lado]].nome} vale muito mais. {g.gente[meu] < g.gente[1 - meu] && "O seu lado tem menos gente, então cada ponto de vocês vale mais. "}Terra do seu lado dá {DOMINIO.xp * 200}% de experiência a mais; as outras em disputa, {DOMINIO.xp * 100}%.</p>
      </>}
      <footer>{troca ? <><span>Ir pra {LADOS[OUTRO[lado]].nome} zera a sua honra. Tem certeza?</span><Btn small onClick={() => (game.pedeSocial({ t: "faccao.jura", lado: OUTRO[lado] }), setTroca(false))}>Trocar de lado</Btn><Btn small onClick={() => setTroca(false)}>Ficar</Btn></> : <button className="liga" onClick={() => setTroca(true)}>Trocar de lado</button>}</footer>
    </div>
  );
}

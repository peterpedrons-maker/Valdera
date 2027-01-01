import { ESPECIES, FAMILIA_P, LENDAS_P, lendaDe } from "@/sim/data/peixes";
import { chanceMao } from "@/sim/data/cozinha";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { sfx } from "@/game/audio";
import { LINHAS } from "@/sim/data/fabrico";
import { CAPRICHO, chanceMaestria, forcaMaestria } from "@/sim/loot";
import { achadoDe, folgaDe, ehEquip, ferrLv, nomeDe, oddsDe, quantoPra, tem, xpObra, oficioLv, oficioXp, proxFerr, quanto, rende } from "@/sim/coleta";
import { FERRAMENTA, NIVEL_T, GRAUS, NOME_F, OFICIOS, OFICIO_MAX, RECEITAS, RECURSO, REGIOES, xpOficio, type OficioId, type Oficina, type Receita } from "@/sim/data/oficios";
import { ITEM_TPL, iconOf } from "@/sim/data/items";
import { GRADE_COLOR } from "@/sim/stats";
import type { ItemInstance } from "@/sim/types";
import { ItemInfo } from "./Windows";
import { NOME_MAE, nomeItem } from "@/sim/stats";
import { Btn, Check, Coins, Icon, tipFor } from "./kit";
import type { P } from "./Hud";

import { Ir, OndeAchar, OndeUsar, acha } from "./Onde";
import { quemFaz } from "@/sim/data/onde";

// Ofícios: a janela (nível, ferramenta e Saco de Recursos) e a bancada de quem trabalha com isso em Tresvias.

const TODOS = Object.keys(OFICIOS) as OficioId[];
const DE: Record<Oficina, string> = { forja: "Nilo, o ferreiro", costura: "Gaspar, na barraca de panos", runas: "Vasco, o gravador", ervas: "Berta, a boticária", cozinha: "Zilda, a taberneira" };
const desc = (id: string) => RECURSO[id]?.serve ?? ITEM_TPL[id].desc;
const icone = (id: string) => (RECURSO[id] ? id : iconOf(id));
// `usar`: já tem, quer saber pra que serve; sem ele, está faltando e quer saber onde achar. `botao`: ficha aberta, com o botão de ir
const Dica = ({ p, id, usar, botao }: { p: P; id: string; usar?: boolean; botao?: boolean }) => (
  <>
    <h5>{nomeDe(id)}</h5>
    <p>{desc(id)}</p>
    {usar && <OndeUsar {...p} id={id} botao={botao} />}
    <OndeAchar {...p} id={id} botao={botao} />
  </>
);

// ------------------------------------------------------------------ janela
export function Oficios({ game, hud }: P) {
  const [aba, setAba] = useState<"meus" | "livro" | "album">(fixa ? "livro" : "meus");
  return (
    <div className="oficios-j">
      <nav className="tabs">
        <button className={aba === "meus" ? "on" : ""} aria-pressed={aba === "meus"} onClick={() => (sfx.click(), setAba("meus"))}>Meus ofícios</button>
        <button className={aba === "livro" ? "on" : ""} aria-pressed={aba === "livro"} onClick={() => (sfx.click(), setAba("livro"))}>Livro de receitas</button>
        <button className={aba === "album" ? "on" : ""} aria-pressed={aba === "album"} onClick={() => (sfx.click(), setAba("album"))}>Álbum de pesca</button>
      </nav>
      {aba === "meus" ? <Meus game={game} hud={hud} /> : aba === "album" ? <Album game={game} /> : <Livro game={game} hud={hud} />}
    </div>
  );
}
// o que já se pescou e o tamanho do maior. O que falta aparece só no contorno, com a faixa em que mora
function Album({ game }: { game: P["game"] }) {
  const a = game.ch.d.peixes ?? {}, rios = ESPECIES.filter((id) => !lendaDe(id)), tem = rios.filter((id) => a[id]).length, um = (id: string, nome: string) => (
    <li key={id} className={a[id] ? "" : "falta"} {...tipFor(() => <><h5>{a[id] ? nome : "Ainda não pescou"}</h5><p>{a[id] ? `O seu maior tem ${a[id]} cm.` : lendaDe(id) ? "Lendário: aparece uma vez em centenas de peixadas." : id.startsWith("peixer") ? "Peixe raro." : "Peixe comum desta faixa."}</p>{a[id] && lendaDe(id) && <p className="dim">{lendaDe(id)!.fala}</p>}</>)}><Icon of="itens" id={id} label={a[id] ? nome : "peixe que falta"} /><b>{a[id] ? nome : "?"}</b><small>{a[id] ? `${a[id]} cm` : " "}</small></li>
  );
  return (
    <div className="album">
      <p><b>{tem} de {rios.length}</b> espécies. O álbum guarda o maior de cada uma. Doze, 24 e os lendários valem conquista, com título.</p>
      {GRAUS.map((g) => <section key={g}><h4>{OFICIOS.pesca.ponto[g]}<small>Pesca {NIVEL_T[g]}</small></h4><ul>{FAMILIA_P.map((f) => um(`${f}-${g}`, RECURSO[`${f}-${g}`].nome))}</ul></section>)}
      <section className="lendas"><h4>Lendários<small>um em cada faixa</small></h4><ul>{LENDAS_P.map((l) => um(l.id, l.nome))}</ul></section>
    </div>
  );
}
function Meus({ game }: P) {
  const ch = game.ch;
  return (
    <div className="oficios">
      <div className="cinco">{TODOS.map((of) => {
        const o = OFICIOS[of], lv = oficioLv(ch, of), f = ferrLv(ch, of), need = xpOficio(lv), xp = oficioXp(ch, of), max = lv >= OFICIO_MAX, prox = FERRAMENTA[of][f];
        // o próximo passo, em uma linha
        const dica = !f ? `Compre a ${o.ferramenta} com o Nilo, em Tresvias, por ${prox.ouro} de ouro.` : prox ? (lv >= prox.nivel ? `O Nilo já pode fazer a ${NOME_F(of, f + 1)}.` : `No nível ${prox.nivel}: ${o.ponto[GRAUS[f]]}, com a ${NOME_F(of, f + 1)}.`) : "";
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
      </div>
      <p>O que você coleta e as suas ferramentas ficam na <b>Mochila</b> (tecla B), na aba Recursos.</p>
      <p className="dim">Leve o material a Tresvias: o Nilo forja ferramenta, arma e armadura, o Gaspar costura roupa de couro, pele e pano, o Vasco faz tinta, runas e pergaminhos de refino, a Berta faz poções e a Zilda cozinha. Coletar e fabricar também dão experiência ao personagem. Nas outras cidades, o ferreiro e o gravador de lá fazem o mesmo que o Nilo e o Vasco.</p>
    </div>
  );
}

// ------------------------------------------------------------------ a aba Recursos da mochila: ferramentas do cinto e tudo o que se coletou
export function Recursos({ game, hud }: P) {
  const ch = game.ch, saco = Object.values(RECURSO).filter((q) => tem(ch, q.id) > 0), [sel, setSel] = useState<string | null>(null), [n, setN] = useState(1), [certo, setCerto] = useState(false);
  const pega = (id: string) => (sfx.click(), setSel(sel === id ? null : id), setN(1), setCerto(false));
  const ferr = sel?.startsWith("ferr-") ? (sel.slice(5) as OficioId) : null, ha = sel && !ferr ? tem(ch, sel) : 0, vale = !!sel && (ferr ? ferrLv(ch, ferr) > 0 : ha > 0), q = Math.max(1, Math.min(ha, n));
  return (
    <div className="recursos">
      <h4>Ferramentas</h4>
      <div className="cinto">{TODOS.map((of) => {
        const f = ferrLv(ch, of), id = `ferr-${of}`;
        return <button key={of} className={`slot${f ? "" : " falta"}${sel === id ? " sel" : ""}`} aria-pressed={sel === id} disabled={!f} aria-label={f ? NOME_F(of, f) : `Sem ${OFICIOS[of].ferramenta}`} onClick={() => pega(id)} {...tipFor(() => <><h5>{f ? NOME_F(of, f) : OFICIOS[of].ferramenta}</h5><p>{f ? `Colhe até ${OFICIOS[of].ponto[GRAUS[f - 1]]}. ${OFICIOS[of].nome}, nível ${oficioLv(ch, of)}.` : "Você não tem. O Nilo vende, em Tresvias."}</p></>)}><Icon of="itens" id={`ferr-${of}-${Math.max(1, f)}`} /></button>;
      })}</div>
      <h4>Recursos <small>{saco.length ? `${saco.length} ${saco.length === 1 ? "tipo" : "tipos"}` : ""}</small></h4>
      {saco.length ? (
        <div className="grid saco rolagem">{saco.map((r) => <button key={r.id} className={`slot${sel === r.id ? " sel" : ""}`} aria-pressed={sel === r.id} aria-label={`${r.nome}, ${tem(ch, r.id)}`} onClick={() => pega(r.id)} {...tipFor(() => <Dica p={{ game, hud }} id={r.id} usar />)}><Icon of="itens" id={r.id} /><b>{tem(ch, r.id)}</b></button>)}</div>
      ) : <p className="dim">Vazio. O que você coletar aparece aqui, e não ocupa espaço na mochila.</p>}
      {sel && vale && (
        <div className="fora">
          <p><b>{ferr ? NOME_F(ferr, ferrLv(ch, ferr)) : RECURSO[sel].nome}</b>{ferr ? " Sem ela, você não coleta mais nada desse ofício até comprar outra." : ` Você tem ${ha}.`}</p>
          {!ferr && <OndeUsar game={game} hud={hud} id={sel} botao />}
          {!ferr && <div className="quanto"><button onClick={() => (setN(Math.max(1, q - 1)), setCerto(false))} aria-label="Menos">−</button><input type="number" min={1} max={ha} value={q} aria-label="Quantos jogar fora" onKeyDown={(e) => e.stopPropagation()} onChange={(e) => (setN(Math.floor(+e.target.value) || 1), setCerto(false))} /><button onClick={() => (setN(Math.min(ha, q + 1)), setCerto(false))} aria-label="Mais">+</button><button onClick={() => (setN(ha), setCerto(false))}>Tudo</button></div>}
          <Btn small onClick={() => (certo ? (game.descarta(sel, q), setSel(null), setCerto(false)) : setCerto(true))}>{certo ? "Confirmar: some de vez" : "Jogar fora"}</Btn>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ receita acompanhada: fica na tela, com o que falta, até ser feita
const CHAVE_FIXA = "aurem-receita", ouvem = new Set<() => void>();
let fixa: string | null = (() => { try { return localStorage.getItem(CHAVE_FIXA); } catch { return null; } })();
const poeFixa = (id: string | null) => { fixa = id; try { id ? localStorage.setItem(CHAVE_FIXA, id) : localStorage.removeItem(CHAVE_FIXA); } catch { /* sem armazenamento: vale só até fechar */ } ouvem.forEach((f) => f()); };
const useFixa = () => useSyncExternalStore((f) => (ouvem.add(f), () => void ouvem.delete(f)), () => fixa, () => fixa);
export function ReceitaFixa({ game, abre }: { game: P["game"]; abre: () => void }) {
  const id = useFixa(), r = id ? RECEITAS.find((q) => q.id === id) : null;
  if (!r) return null;
  const pronta = rende(game.ch, r) > 0;
  return (
    <button className={`q receita${pronta ? " ready" : ""}`} onClick={abre}>
      <b>{nomeDe(r.sai[0])}</b>
      {pronta ? <span>Tudo pronto. {DE[r.em].replace(",", " é")} de Tresvias.</span> : r.entra.map(([k, n]) => { const t = quantoPra(game.ch, r, k); return <span key={k} className={t >= n ? "ok" : ""}>{nomeDe(k)} <em>{t} / {n}</em></span>; })}
    </button>
  );
}

// ------------------------------------------------------------------ bancada: a mesma no balcão e no livro de receitas (`longe`: só pra ver)
// material tem seis graus; reforço, runa e poção, três níveis. As abas de cima mostram os que a família tem
const NT: Record<string, string> = { baixo: "Item até o 20", medio: "Item 21 ao 40", alto: "Item 41 ao 60" }, NG: Record<string, string> = Object.fromEntries(GRAUS.map((g) => [g, `Ofício ${NIVEL_T[g]}`]));
const tierDe = (r: Receita): string => RECURSO[r.sai[0]]?.tier ?? ITEM_TPL[r.sai[0]].tier ?? (r.nivel >= 40 ? "alto" : r.nivel >= 20 ? "medio" : "baixo");
const familia = (r: Receita) => (ehEquip(r) ? /^(Armas|Placas|Roupa de \S+)/.exec(r.grupo)![0] : r.grupo === "Material" ? "Materiais" : r.grupo);
const curto = (s: string) => s.replace(/ \((Baixo|Médio|Alto)\)$/, "");
// prato, petisco e tônico: na lista, o que ele faz vale mais que o nome do ofício
const efeito = (r: Receita) => { const t = ITEM_TPL[r.sai[0]]; return t?.comida || t?.petisco || t?.tonico ? (t.banquete ? "Serve o grupo todo" : t.desc!.split(/ por | em |\. |: /)[0]) : null; };
const semAcento = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const FERR = "Ferramentas";

// no livro de receitas: quem faz isto, e o botão de ir
const Aonde = ({ em, ...p }: P & { em: Oficina }) => { const q = acha(p, quemFaz(em)); return q && <div className="aonde"><small className="dim">Quem faz: <b>{q.nome}</b>, {q.papel.toLowerCase()}. {q.lugar}</small><Ir p={p} q={q} /></div>; };
export function Bancada({ game, hud, em, longe }: P & { em: Oficina; longe?: boolean }) {
  const ch = game.ch, todas = useMemo(() => RECEITAS.filter((r) => r.em === em), [em]), fams = useMemo(() => [...(em === "forja" ? [FERR] : []), ...new Set(todas.map(familia))], [em, todas]);
  const minha = (r: Receita) => !r.cls || r.cls.includes(ch.d.cls), da = (f: string) => todas.filter((r) => familia(r) === f), feitas = (f: string) => da(f).filter((r) => minha(r) && oficioLv(ch, r.of) >= r.nivel && rende(ch, r) > 0).length;
  const [fam, setFam] = useState(() => fams.find((f) => f !== FERR && feitas(f)) ?? fams.find((f) => f !== FERR) ?? fams[0]);
  const [ver, setVer] = useState(false); // no celular: a lista ou a ficha, uma de cada vez
  const [busca, setBusca] = useState(""), [soFaz, setSoFaz] = useState(false), [soMinha, setSoMinha] = useState(true), [n, setN] = useState(1), [abre, setAbre] = useState<string | null>(null);
  const [tier, setTier] = useState<string>(() => { const m = Math.max(...todas.map((r) => oficioLv(ch, r.of))); return [...GRAUS].reverse().find((g) => NIVEL_T[g] <= m)!; }), [linha0, setLinha] = useState(() => [...LINHAS].reverse().find((q) => q.nivel <= ch.d.level)?.id ?? LINHAS[0].id);
  const eq = fam !== FERR && da(fam).some(ehEquip), temTier = !eq && fam !== FERR && new Set(da(fam).map(tierDe)).size > 1 && da(fam).length > 4, b = semAcento(busca.trim());
  const doMaterial = fam !== FERR && da(fam).some((r) => RECURSO[r.sai[0]]), abasT = doMaterial ? GRAUS as string[] : ["baixo", "medio", "alto"], tierV = abasT.includes(tier) ? tier : tier === "cru" ? "baixo" : "medio";
  const vis = fam === FERR && !b ? [] : todas.filter((r) => (b ? semAcento(nomeDe(r.sai[0])).includes(b) : familia(r) === fam && (!eq || r.sai[0].split("-")[1] === linha0) && (!temTier || tierDe(r) === tierV)) && (!soMinha || minha(r)) && (!soFaz || (oficioLv(ch, r.of) >= r.nivel && rende(ch, r) > 0)));
  const [sel, setSel] = useState<string>(""), id = (fam === FERR && !b) ? (sel.startsWith("ferr-") ? sel : "ferr-mineracao") : vis.some((r) => r.id === sel) ? sel : (vis.find((r) => oficioLv(ch, r.of) >= r.nivel && rende(ch, r) > 0) ?? vis[0])?.id ?? "";
  const of = id.startsWith("ferr-") ? (id.slice(5) as OficioId) : null, r = of ? null : todas.find((q) => q.id === id) ?? null;
  const [feito, setFeito] = useState<{ t: string; k: number; cor?: string } | null>(null), [obra, setObra] = useState<{ q: number; s: number; c: number } | null>(null), [cap, setCap] = useState(0), presa = useFixa();
  useEffect(() => { if (!feito) return; const t = setTimeout(() => setFeito(null), 3500); return () => clearTimeout(t); }, [feito]);
  const pega = (q: string) => (setVer(true), sfx.click(), setSel(q), setN(1), setFeito(null), setAbre(null));
  const max = r ? rende(ch, r) : 0, q = Math.max(1, Math.min(n, Math.max(1, max))), falta = r ? oficioLv(ch, r.of) < r.nivel : false;
  // o trabalho leva um instante: a barra corre e só então a peça sai. Trocou de receita ou fechou a janela, larga
  useEffect(() => setObra(null), [id]);
  useEffect(() => {
    if (!obra || !r) return;
    const t = setTimeout(() => {
      setObra(null);
      game.fazReceita(r, obra.q, obra.c, (f) => {
        if (!f.ok) return;
        setFeito({ t: f.peca ? `Saiu ${nomeItem(f.peca)}${f.peca.sockets! > 1 ? ", com dois encaixes" : ""}, maestria ${NOME_MAE[f.peca.mae?.grade ?? "encantado"]}!` : `Pronto: ${f.text}`, cor: f.peca && GRADE_COLOR[f.peca.mae?.grade ?? f.peca.grade!], k: Math.random() });
        setN(1);
        if (presa === r.id) poeFixa(null);
      });
    }, obra.s * 1000);
    return () => clearTimeout(t);
  }, [obra]);
  // ingrediente que se faz aqui mesmo: um toque leva até a receita dele
  const vaiPra = (k: string) => { const p = todas.find((x) => x.sai[0] === k); if (!p) return false; setBusca(""), setSoFaz(false), setFam(familia(p)), setTier(tierDe(p)), pega(p.id); return true; };
  const p = of && proxFerr(ch, of), od = r && ehEquip(r) ? oddsDe(ch, r) : null, dono = r ? r.of : of ?? "mineracao", lvOf = oficioLv(ch, dono), needOf = xpOficio(lvOf), noTopo = lvOf >= OFICIO_MAX;
  // capricho: achado raro gasto na hora, pra maestria sair melhor
  const fino = od ? achadoDe(r!) : null, sobra = fino ? Math.floor(quanto(ch, fino) / q) - (r!.entra.find(([k]) => k === fino)?.[1] ?? 0) : 0, capV = fino ? Math.max(0, ...[0, 1, 2, 3].filter((c) => c <= cap && CAPRICHO[c] <= Math.max(0, sobra))) : 0, cm = od && chanceMaestria(folgaDe(ch, r!), capV);
  const peca: ItemInstance | null = od && { uid: "obra", tpl: r!.sai[0], qty: 1, grade: "encantado", mods: [], sockets: 1, refine: 0 };
  const ingrediente = ([k, v]: [string, number], vezes: number) => {
    const t = r ? quantoPra(ch, r, k) : quanto(ch, k), so = tem(ch, k), ok = t >= v * vezes, aqui = todas.some((x) => x.sai[0] === k), on = abre === k;
    return (
      <li key={k} className={ok ? "tem" : "falta"}>
        <button aria-expanded={aqui ? undefined : on} onClick={() => (sfx.click(), aqui ? vaiPra(k) : setAbre(on ? null : k))}>
          <span className="pic"><Icon of="itens" id={icone(k)} /></span>
          <span className="of-nome"><b>{nomeDe(k)}</b><small>{so < v * vezes && ok ? k.startsWith("peixe-") ? "Usa outro peixe no lugar" : "Usa um melhor no lugar" : aqui ? "Ver a receita" : on ? "Fechar" : "Onde achar"}</small></span>
          <span className="tem-de"><b>{t.toLocaleString("pt-BR")}</b> / {(v * vezes).toLocaleString("pt-BR")}</span>
        </button>
        {on && !aqui && <div className="onde"><Dica p={{ game, hud }} id={k} botao /></div>}
      </li>
    );
  };
  return (
    <div className={`oficina-j${ver ? " vendo" : ""}`}>
      <nav className="fams" aria-label="O que fazer">
        {fams.map((f) => {
          const l = f === FERR ? [] : da(f), q0 = l.find(minha) ?? l[0], c = f === FERR ? TODOS.filter((o) => { const k = proxFerr(ch, o); return k && !k.falta; }).length : feitas(f);
          return <button key={f} className={!b && f === fam ? "on" : ""} aria-pressed={!b && f === fam} onClick={() => (sfx.click(), setFam(f), setBusca(""), setSel(""), setN(1), setAbre(null))}><Icon of="itens" id={f === FERR ? "ferr-mineracao-1" : icone(q0.sai[0])} /><span>{f}</span>{c > 0 && <b title="Dá pra fazer agora">{c}</b>}</button>;
        })}
      </nav>
      <div className="receitas">
        <div className="filtros">
          <input type="search" value={busca} placeholder="Procurar" aria-label="Procurar receita" onChange={(e) => setBusca(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
          <Check on={soFaz} onChange={() => setSoFaz(!soFaz)}>Dá pra fazer</Check>
          {todas.some((x) => x.cls) && <Check on={soMinha} onChange={() => setSoMinha(!soMinha)}>Minha classe</Check>}
        </div>
        {!b && (eq || temTier) && (
          <div className="tiers" role="radiogroup" aria-label="Para que nível">
            {eq ? LINHAS.map((k) => <button key={k.id} role="radio" aria-checked={k.id === linha0} className={k.id === linha0 ? "on" : ""} onClick={() => (sfx.click(), setLinha(k.id), setSel(""))}>Nível {k.nivel}</button>)
              : abasT.map((t) => <button key={t} role="radio" aria-checked={t === tierV} className={t === tierV ? "on" : ""} onClick={() => (sfx.click(), setTier(t), setSel(""))}>{(doMaterial ? NG : NT)[t]}</button>)}
          </div>
        )}
        <ul>
          {fam === FERR && !b && TODOS.map((o) => { const f = ferrLv(ch, o), k = proxFerr(ch, o), i = "ferr-" + o; return <li key={o}><button className={id === i ? "on" : ""} aria-pressed={id === i} onClick={() => pega(i)}><span className="pic"><Icon of="itens" id={`ferr-${o}-${k ? k.n : f}`} /></span><span className="of-nome"><b>{k?.nome ?? NOME_F(o, f)}</b><small>{k ? `${OFICIOS[o].nome}${f ? ` · você já tem a ${NOME_F(o, f).split(" ").slice(1).join(" ")}` : ""}` : "Você tem a melhor que existe"}</small></span>{k && !k.falta && <em>pronta</em>}</button></li>; })}
          {vis.map((k) => { const v = rende(ch, k), ok = oficioLv(ch, k.of) >= k.nivel; return <li key={k.id}><button className={`${id === k.id ? "on" : ""}${ok && v ? "" : " nao"}`} aria-pressed={id === k.id} onClick={() => pega(k.id)}><span className="pic"><Icon of="itens" id={icone(k.sai[0])} /></span><span className="of-nome"><b>{temTier && !b ? curto(nomeDe(k.sai[0])) : nomeDe(k.sai[0])}</b><small className={ok ? "" : "bad"}>{ok ? efeito(k) ?? OFICIOS[k.of].nome : `${OFICIOS[k.of].nome} ${k.nivel}`}</small></span>{ok && v > 0 && <em>×{v}</em>}{presa === k.id && <i className="alfinete" />}</button></li>; })}
          {!vis.length && (b || fam !== FERR) && <li className="dim vazio">{b ? "Nada com esse nome por aqui." : soFaz ? "Nada pronto pra fazer agora." : eq ? `Aqui não se faz isto pra sua classe. ${em === "forja" ? "O Gaspar, na barraca de panos, faz." : "O Nilo, o ferreiro, faz."}` : "Nada por aqui."}</li>}
        </ul>
      </div>
      <article className="ficha">
        <button className="volta-l" onClick={() => (sfx.click(), setVer(false))}>‹ Voltar pra lista</button>
        <div className="grau"><span>{OFICIOS[dono].nome} <b>{lvOf}</b></span><i><u style={{ transform: `scaleX(${noTopo ? 1 : oficioXp(ch, dono) / needOf})` }} /></i></div>
        {of && (p ? (
          <>
            <header><span className="pic"><Icon of="itens" id={`ferr-${of}-${p.n}`} /></span><div><h4>{p.nome}</h4><p className="dim">{OFICIOS[of].nome}{ferrLv(ch, of) > 0 && <> · no cinto: <b className="good">{NOME_F(of, ferrLv(ch, of))}</b></>}</p></div></header>
            <p>{ferrLv(ch, of) ? `Serve pra ${OFICIOS[of].ponto[GRAUS[p.n - 1]].toLowerCase()}, trabalha mais rápido e acha mais raridade.` : `Sem ela não dá pra trabalhar com ${OFICIOS[of].nome}.`} Fica no cinto, fora da mochila, e não quebra.</p>
            {oficioLv(ch, of) < p.nivel && <p className="risk">Precisa de {OFICIOS[of].nome} {p.nivel}. Você tem {oficioLv(ch, of)}.</p>}
            {p.custa.length > 0 && <ul className="pede">{p.custa.map((c) => ingrediente(c, 1))}</ul>}
            <footer><span className={`of-preco${hud.gold < p.ouro ? " bad" : ""}`}><Coins n={p.ouro} /></span>{longe ? <Aonde game={game} hud={hud} em="forja" /> : <Btn main disabled={!!p.falta} onClick={() => game.pegaFerramenta(of)}>{p.n > 1 ? "Melhorar" : "Comprar"}</Btn>}</footer>
          </>
        ) : <><header><span className="pic"><Icon of="itens" id={`ferr-${of}-${ferrLv(ch, of)}`} /></span><div><h4>{NOME_F(of, ferrLv(ch, of))}</h4><p className="dim">{OFICIOS[of].nome}</p></div></header><p>É a melhor que o Nilo sabe fazer com o que há por aqui.</p></>)}
        {r && (
          <>
            <header>
              <span className="pic"><Icon of="itens" id={icone(r.sai[0])} />{r.sai[1] * q > 1 && <kbd>×{r.sai[1] * q}</kbd>}</span>
              <div><h4>{nomeDe(r.sai[0])}</h4><p className={falta ? "risk" : "dim"}>{falta ? `Precisa de ${OFICIOS[r.of].nome} ${r.nivel}. Você tem ${oficioLv(ch, r.of)}.` : `Rende ${(xpObra(hud.level, r) * q).toLocaleString("pt-BR")} de experiência`}</p></div>
              <button className={`fixa${presa === r.id ? " on" : ""}`} aria-pressed={presa === r.id} {...tipFor(() => <><h5>{presa === r.id ? "Parar de acompanhar" : "Acompanhar"}</h5><p>O que falta pra esta receita fica escrito na tela enquanto você junta.</p></>)} aria-label={presa === r.id ? "Parar de acompanhar" : "Acompanhar esta receita"} onClick={() => (sfx.click(), poeFixa(presa === r.id ? null : r.id))}><i className="alfinete" /></button>
            </header>
            <ul className="pede">{r.entra.map((c) => ingrediente(c, q))}</ul>
            {peca ? <details className="obra" open={!matchMedia("(max-width: 979px), (max-height: 559px)").matches}><summary>Como ela sai</summary><ItemInfo game={game} hud={hud} it={peca} from="loja" /><p className="dim">Pode sair Raro ({Math.round(od!.raro)}%), Heroico ({Math.round(od!.heroico)}%) ou com dois encaixes ({Math.round(od!.dois)}%). Ofício mais alto aumenta as três.</p></details> : <p>{desc(r.sai[0])}</p>}
            {cm && (
              <section className="maestria" aria-label="Maestria">
                <h5>Maestria <small>toda peça feita à mão ganha uma: um atributo a mais, que item caído não tem</small></h5>
                <ul>{(["encantado", "raro", "heroico", "lendario"] as const).map((g) => <li key={g} style={{ color: GRADE_COLOR[g] }}><b>{cm[g].toLocaleString("pt-BR")}%</b>{NOME_MAE[g]}</li>)}</ul>
                {fino && <div className="capricho"><span>Caprichar <small>gasta {nomeDe(fino)} (você tem {tem(ch, fino)})</small></span><div role="radiogroup" aria-label="Capricho">{CAPRICHO.map((c, i) => <button key={i} role="radio" aria-checked={capV === i} className={capV === i ? "on" : ""} disabled={c > 0 && c > sobra} onClick={() => (sfx.click(), setCap(i))}>{c || "Não"}</button>)}</div></div>}
                <p className="dim">{folgaDe(ch, r!) < 25 ? `Cada nível de ${OFICIOS[r!.of].nome} acima do ${r!.nivel} melhora a chance e a força. Hoje: +${Math.round((forcaMaestria(folgaDe(ch, r!)) - 1.3) * 100)}% de força, de 50%.` : "O seu ofício já dá a maestria mais forte que esta peça aguenta."}</p>
              </section>
            )}
            {r.fino && (() => { const c = chanceMao(folgaDe(ch, r)); return <p className="dim" {...tipFor(() => <><h5>A mão de quem faz</h5><p>Caprichado é 15% mais forte e dura 25 minutos. De mestre, 30% mais forte, e dura 30.</p><p className="dim">A chance sobe com cada nível de {OFICIOS[r.of].nome} acima do {r.nivel}.</p></>)}>Pode sair <b style={{ color: GRADE_COLOR.raro }}>caprichado ({c.caprichado}%)</b> ou <b style={{ color: GRADE_COLOR.lendario }}>de mestre ({c.mestre}%)</b>.</p>; })()}
            <footer>
              {feito && <p key={feito.k} className="result good" style={feito.cor ? { color: feito.cor } : undefined} role="status">{feito.t}</p>}
              {longe ? <Aonde game={game} hud={hud} em={em} /> : (
                <>
                  <div className="qtd">
                    <button disabled={q <= 1 || !!obra} aria-label="Menos" onClick={() => (sfx.click(), setN(q - 1))}>−</button>
                    <input type="range" min={1} max={Math.max(1, max)} value={q} disabled={max < 2 || !!obra} aria-label="Quantidade" onChange={(e) => setN(+e.target.value)} />
                    <button disabled={q >= max || !!obra} aria-label="Mais" onClick={() => (sfx.click(), setN(q + 1))}>+</button>
                    <span className={`of-preco${hud.gold < r.ouro * q ? " bad" : ""}`}><Coins n={r.ouro * q} /></span>
                  </div>
                  {obra ? <button className="btn main fazendo" onClick={() => setObra(null)}><i style={{ animationDuration: `${obra.s}s` }} /><span>Fazendo… toque pra parar</span></button>
                    : <Btn main disabled={falta || max < 1} onClick={() => (setFeito(null), setObra({ q, s: Math.min(2.4, 0.8 + q * 0.1), c: capV }))}>{q > 1 ? `Fazer ${q} vezes` : "Fazer"}</Btn>}
                </>
              )}
            </footer>
          </>
        )}
      </article>
    </div>
  );
}

const OFICINAS: [Oficina, string][] = [["forja", "Ferreiro"], ["costura", "Costura"], ["runas", "Runas"], ["ervas", "Poções"], ["cozinha", "Cozinha"]];
export function Livro(p: P) {
  const [em, setEm] = useState<Oficina>(() => RECEITAS.find((r) => r.id === fixa)?.em ?? "forja");
  return (
    <div className="livro">
      <nav className="tabs">{OFICINAS.map(([k, t]) => <button key={k} className={k === em ? "on" : ""} aria-pressed={k === em} onClick={() => (sfx.click(), setEm(k))}>{t}</button>)}</nav>
      <Bancada key={em} {...p} em={em} longe />
    </div>
  );
}

// onde se coleta, pro mapa: um sinal por região
export const regioesDe = (mapa: string) => REGIOES.filter((r) => r.mapa === mapa);

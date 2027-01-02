import { INV_ALT, INV_W } from "@/sim/inventory";
import { ESPECIES, FAMILIA_P, LENDAS_P, lendaDe } from "@/sim/data/peixes";
import { chanceMao } from "@/sim/data/cozinha";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { sfx } from "@/game/audio";
import { CAPRICHO, chanceMaestria, forcaMaestria } from "@/sim/loot";
import { achadoDe, folgaDe, ehEquip, ferrLv, ferrsDe, ferrsNaLoja, nomeDe, oddsDe, quantoPra, tem, oficioLv, oficioXp, quanto, rende } from "@/sim/coleta";
import { COLETAS, FERRAMENTA, NIVEL_T, GRAUS, NOME_F, OFICIOS, OFICIO_MAX, RECEITAS, RECURSO, REGIOES, xpOficio, coletavel, type ColetaId, type OficioId, type Oficina, type Receita } from "@/sim/data/oficios";
import { ITEM_TPL, iconOf } from "@/sim/data/items";
import { GRADE_COLOR } from "@/sim/stats";
import type { ItemInstance } from "@/sim/types";
import { ItemInfo } from "./Windows";
import { NOME_MAE, nomeItem } from "@/sim/stats";
import { Btn, Coins, Icon, tipFor } from "./kit";
import type { P } from "./Hud";

import { Ir, OndeAchar, OndeUsar, acha } from "./Onde";
import { quemFaz } from "@/sim/data/onde";

// Ofícios: a janela (nível, ferramenta e Saco de Recursos) e a bancada de quem trabalha com isso em Tresvias.

const TODOS = Object.keys(OFICIOS) as OficioId[], DESENHO: Partial<Record<OficioId, string>> = { cozinha: iconOf("caldo-p"), plantio: "ferr-ervas-1" }; // ofício sem ferramenta mostra outra coisa
const DE: Record<Oficina, string> = { forja: "Nilo, o ferreiro", costura: "Gaspar, na barraca de panos", runas: "Vasco, o gravador", ervas: "Berta, a boticária", cozinha: "Zilda, a taberneira", moinho: "O moinho do seu terreno" };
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
        const o = OFICIOS[of], lv = oficioLv(ch, of), f = ferrLv(ch, of), need = xpOficio(lv), xp = oficioXp(ch, of), max = lv >= OFICIO_MAX, feito = !coletavel(of), prox = coletavel(of) ? FERRAMENTA[of][f] : null;
        // o próximo passo, em uma linha
        const dica = feito ? "" : !f ? `Compre a ${o.ferramenta} com o Nilo, em Tresvias, por ${prox!.ouro} de ouro.` : prox ? (lv >= prox.nivel ? `O ferreiro já vende a ${NOME_F(of, f + 1)}.` : `No nível ${prox.nivel} o ferreiro libera a ${NOME_F(of, f + 1)}.`) : "";
        return (
          <section key={of}>
            <span className={`ferr${f || feito ? "" : " falta"}`}><Icon of="itens" id={DESENHO[of] ?? `ferr-${of}-${Math.max(1, f)}`} label={feito ? o.nome : f ? NOME_F(of, f) : `sem ${o.ferramenta}`} /></span>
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

// ------------------------------------------------------------------ a aba Recursos da mochila: as ferramentas e tudo o que se coletou, na mesma grade da aba de itens (mesmo tamanho, mesmos
// espaços: dono, 02/01/2027). Não ocupa a mochila. Passou de uma grade cheia, aparecem as abas numeradas
const CABE_R = INV_W * INV_ALT;
export function Recursos({ game, hud }: P) {
  const ch = game.ch, [sel, setSel] = useState<string | null>(null), [n, setN] = useState(1), [certo, setCerto] = useState(false), [pag, setPag] = useState(0);
  const ferrs = COLETAS.flatMap((of) => ferrsDe(ch, of).map((f) => ({ id: `ferr-${of}-${f}`, of, f }))), saco = Object.values(RECURSO).filter((q) => tem(ch, q.id) > 0);
  const tudo = [...ferrs.map((q) => q.id), ...saco.map((q) => q.id)], folhas = Math.max(1, Math.ceil(tudo.length / CABE_R)), folha = Math.min(pag, folhas - 1), vis = tudo.slice(folha * CABE_R, (folha + 1) * CABE_R);
  const pega = (id: string) => (sfx.click(), setSel(sel === id ? null : id), setN(1), setCerto(false));
  const ferr = ferrs.find((q) => q.id === sel) ?? null, ha = sel && !ferr && RECURSO[sel] ? tem(ch, sel) : 0, vale = !!sel && vis.includes(sel), q = Math.max(1, Math.min(ha, n)), usa = ferr && ferrLv(ch, ferr.of) === ferr.f;
  return (
    <div className={`bolsas recursos${folhas > 1 ? "" : " uma"}`}>
      {folhas > 1 ? <nav className="paginas" aria-label="Abas dos recursos">{Array.from({ length: folhas }, (_, i) => <button key={i} className={i === folha ? "on" : ""} aria-pressed={i === folha} onClick={() => (sfx.click(), setPag(i), setSel(null))}>{i + 1}</button>)}</nav>
        : <p className="faixa">{ferrs.length ? "Ferramentas e recursos não ocupam a mochila" : "Compre uma ferramenta no ferreiro pra começar a coletar"}</p>}
      <div className="grid bag">{Array.from({ length: CABE_R }, (_, i) => {
        const id = vis[i], f = ferrs.find((k) => k.id === id); if (!id) return <div key={i} className="slot" aria-hidden="true" />;
        return f ? <button key={id} className={`slot${sel === id ? " sel" : ""}`} aria-pressed={sel === id} aria-label={NOME_F(f.of, f.f)} onClick={() => pega(id)} {...tipFor(() => <><h5>{NOME_F(f.of, f.f)}</h5><p>Serve até {OFICIOS[f.of].ponto[GRAUS[f.f - 1]]}.</p><p className="dim">{OFICIOS[f.of].nome}, nível {oficioLv(ch, f.of)}{ferrLv(ch, f.of) === f.f ? "" : ". Você usa a melhor que tem; esta está guardada"}</p></>)}><Icon of="itens" id={id} /></button>
          : <button key={id} className={`slot${sel === id ? " sel" : ""}`} aria-pressed={sel === id} aria-label={`${RECURSO[id].nome}, ${tem(ch, id)}`} onClick={() => pega(id)} {...tipFor(() => <Dica p={{ game, hud }} id={id} usar />)}><Icon of="itens" id={id} /><b>{tem(ch, id)}</b></button>;
      })}</div>
      {sel && vale && (
        <div className={`fora${vis.indexOf(sel) >= 4 * INV_W ? " cima" : ""}`}>
          <button className="fecha" aria-label="Fechar" onClick={() => (sfx.click(), setSel(null))}>×</button>
          <p><b>{ferr ? NOME_F(ferr.of, ferr.f) : RECURSO[sel].nome}</b>{ferr ? (usa && ferrsDe(ch, ferr.of).length === 1 ? ` Sem ela você não trabalha com ${OFICIOS[ferr.of].nome} até comprar outra. O seu nível no ofício continua.` : usa ? " É a que você usa. Sem ela, passa a usar a outra que guarda." : " Está guardada: você usa a melhor que tem.") : ` Você tem ${ha}.`}</p>
          {!ferr && <OndeUsar game={game} hud={hud} id={sel} botao />}
          <div className="quanto">{!ferr && <><button onClick={() => (setN(Math.max(1, q - 1)), setCerto(false))} aria-label="Menos">−</button><input type="number" min={1} max={ha} value={q} aria-label="Quantos jogar fora" onKeyDown={(e) => e.stopPropagation()} onChange={(e) => (setN(Math.floor(+e.target.value) || 1), setCerto(false))} /><button onClick={() => (setN(Math.min(ha, q + 1)), setCerto(false))} aria-label="Mais">+</button><button onClick={() => (setN(ha), setCerto(false))}>Tudo</button></>}
            <button className={`joga${certo ? " certo" : ""}`} onClick={() => (certo ? (game.descarta(sel, q), setSel(null), setCerto(false)) : setCerto(true))}>{certo ? "Some de vez. Jogar?" : "Jogar fora"}</button></div>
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
      {pronta ? <span>{r.em === "moinho" ? "Tudo pronto. É no moinho do seu terreno." : `Tudo pronto. ${DE[r.em].replace(",", " é")} de Tresvias.`}</span> : r.entra.map(([k, n]) => { const t = quantoPra(game.ch, r, k); return <span key={k} className={t >= n ? "ok" : ""}>{nomeDe(k)} <em>{t} / {n}</em></span>; })}
    </button>
  );
}

// ------------------------------------------------------------------ CRIAR: a mesma janela no balcão e no livro de receitas (`longe`: só pra ver)
// Em cima, o tipo de coisa. À esquerda, a lista em três montes: o que dá pra fazer agora, o que falta pouco e o que é pra mais tarde. À direita, uma receita por vez, com cada
// ingrediente contado, quantos fazer e um botão só. O que é detalhe (como a peça sai, maestria, capricho) fica recolhido (desenho aprovado pelo dono em 01/01/2027)
const FERR = "Ferramentas", ABA: Record<string, string> = { Material: "Materiais", "Runas raras": "Runas", "Runas de Relíquia": "Runas", "Pergaminhos de refino": "Pergaminhos", "Tônicos menores": "Tônicos", "Tônicos maiores": "Tônicos", "Pratos simples": "Pratos", "Pratos de festa": "Pratos", "Pratos de rei": "Pratos", Caça: "Pratos", "Dois efeitos": "Pratos" };
const abaDe = (r: Receita) => (ehEquip(r) ? /^(Armas|Placas|Roupa de \S+)/.exec(r.grupo)![0] : ABA[r.grupo] ?? r.grupo);
// prato, petisco e tônico: o que faz, em poucas palavras
const resumo = (id: string) => { const t = ITEM_TPL[id]; return t?.comida || t?.petisco || t?.tonico ? t.desc!.split(/ Come-se| Petisco:| Dá pra beber/)[0] : desc(id); };
const semAcento = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const MONTES = ["Dá pra fazer agora", "Falta pouco", "Mais tarde"], CABE = [99, 12, 6]; // quantas linhas cada monte mostra antes do "ver mais"
interface Linha { id: string; icone: string; nome: string; monte: 0 | 1 | 2; sub: string; ordem: number }

// no livro de receitas: quem faz isto, e o botão de ir
const Aonde = ({ em, ...p }: P & { em: Oficina }) => { const q = acha(p, quemFaz(em)); return q && <div className="aonde"><small className="dim">Quem faz: <b>{q.nome}</b>, {q.papel.toLowerCase()}. {q.lugar}</small><Ir p={p} q={q} /></div>; };
export function Bancada({ game, hud, em, longe }: P & { em: Oficina; longe?: boolean }) {
  const ch = game.ch, todas = useMemo(() => RECEITAS.filter((r) => r.em === em), [em]), minha = (r: Receita) => !r.cls || r.cls.includes(ch.d.cls), presa = useFixa();
  const abas = useMemo(() => [...new Set(todas.filter(minha).map(abaDe)), ...(em === "forja" ? [FERR] : [])], [todas]); // eslint-disable-line react-hooks/exhaustive-deps
  const [aba, setAba] = useState(() => { const f = todas.find((r) => r.id === fixa) ?? todas.find((r) => minha(r) && oficioLv(ch, r.of) >= r.nivel && rende(ch, r) > 0); return f ? abaDe(f) : abas[0]; });
  const [sel, setSel] = useState<string>(() => (todas.some((r) => r.id === fixa) ? fixa! : "")), [busca, setBusca] = useState(""), [n, setN] = useState(1), [abre, setAbre] = useState<string | null>(null), [mais, setMais] = useState<ReadonlySet<number>>(new Set());
  const [ver, setVer] = useState(false); // no celular: a lista ou a receita, uma de cada vez
  const b = semAcento(busca.trim());
  const daReceita = (r: Receita): Linha => {
    const lv = oficioLv(ch, r.of), v = lv >= r.nivel ? rende(ch, r) : 0, falta = r.entra.map(([k, q]): [string, number, number] => [k, q - quantoPra(ch, r, k), q]).filter(([, q]) => q > 0), base = { id: r.id, icone: icone(r.sai[0]), nome: nomeDe(r.sai[0]) };
    if (lv < r.nivel) return { ...base, monte: 2, sub: `${OFICIOS[r.of].nome} ${r.nivel}`, ordem: r.nivel };
    if (v > 0) return { ...base, monte: 0, sub: v >= 99 ? "À vontade" : `Até ${v} ${v === 1 ? "vez" : "vezes"}`, ordem: -r.nivel };
    return { ...base, monte: 1, sub: falta.length ? `Falta ${falta[0][1]} ${nomeDe(falta[0][0])}${falta.length > 1 ? ` e mais ${falta.length - 1}` : ""}` : "Falta ouro", ordem: falta.reduce((s, [, q, t]) => s + q / t, 0) * 100 - r.nivel };
  };
  // ferramenta: só as que o nível do ofício já liberou (sim/coleta.ts). Comprar não faz aparecer a seguinte: trabalhar faz
  const daFerramenta = (o: ColetaId): Linha[] => ferrsNaLoja(ch, o).map((k) => ({ id: `ferr-${o}-${k.n}`, icone: `ferr-${o}-${k.n}`, nome: k.nome, monte: k.falta ? 1 : 0, sub: k.falta ?? "Comprar", ordem: k.nivel }));
  const linhas = (b ? todas.filter((r) => minha(r) && semAcento(nomeDe(r.sai[0])).includes(b)).map(daReceita) : aba === FERR ? COLETAS.flatMap(daFerramenta) : todas.filter((r) => minha(r) && abaDe(r) === aba).map(daReceita)).sort((x, y) => x.monte - y.monte || x.ordem - y.ordem);
  const id = linhas.some((q) => q.id === sel) ? sel : linhas[0]?.id ?? "", of = id.startsWith("ferr-") ? (id.split("-")[1] as ColetaId) : null, r = of ? null : todas.find((q) => q.id === id) ?? null;
  const [feito, setFeito] = useState<{ t: string; k: number; cor?: string } | null>(null), [obra, setObra] = useState<{ q: number; s: number; c: number } | null>(null), [cap, setCap] = useState(0);
  useEffect(() => { if (!feito) return; const t = setTimeout(() => setFeito(null), 3500); return () => clearTimeout(t); }, [feito]);
  const pega = (q: string) => (setVer(true), sfx.click(), setSel(q), setN(1), setFeito(null), setAbre(null)), troca = (a: string) => (sfx.click(), setAba(a), setBusca(""), setSel(""), setN(1), setAbre(null), setMais(new Set()));
  const max = r ? rende(ch, r) : 0, q = Math.max(1, Math.min(n, Math.max(1, max))), falta = r ? oficioLv(ch, r.of) < r.nivel : false;
  // o trabalho leva um instante: a barra corre e só então a peça sai. Trocou de receita ou fechou a janela, larga
  useEffect(() => setObra(null), [id]);
  useEffect(() => {
    if (!obra || !r) return;
    const t = setTimeout(() => {
      setObra(null), setSel(r.id); // a receita fica na frente, mesmo que ela mude de monte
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
  const vaiPra = (k: string) => { const p = todas.find((x) => x.sai[0] === k); if (!p) return false; setBusca(""), setAba(abaDe(p)), pega(p.id); return true; };
  const p = of && (ferrsNaLoja(ch, of).find((k) => `ferr-${of}-${k.n}` === id) ?? null), od = r && ehEquip(r) ? oddsDe(ch, r) : null, dono: OficioId = r ? r.of : of ?? "mineracao", lvOf = oficioLv(ch, dono), noTopo = lvOf >= OFICIO_MAX;
  // capricho: achado raro gasto na hora, pra maestria sair melhor
  const fino = od ? achadoDe(r!) : null, sobra = fino ? Math.floor(quanto(ch, fino) / q) - (r!.entra.find(([k]) => k === fino)?.[1] ?? 0) : 0, capV = fino ? Math.max(0, ...[0, 1, 2, 3].filter((c) => c <= cap && CAPRICHO[c] <= Math.max(0, sobra))) : 0, cm = od && chanceMaestria(folgaDe(ch, r!), capV);
  const peca: ItemInstance | null = od && { uid: "obra", tpl: r!.sai[0], qty: 1, grade: "encantado", mods: [], sockets: 1, refine: 0 }, mao = r?.fino ? chanceMao(folgaDe(ch, r)) : null;
  const ingrediente = ([k, v]: [string, number], vezes: number) => {
    const t = r ? quantoPra(ch, r, k) : quanto(ch, k), ok = t >= v * vezes, aqui = todas.some((x) => x.sai[0] === k), on = abre === k;
    return (
      <li key={k} className={ok ? "tem" : "falta"}>
        <button aria-expanded={aqui ? undefined : on} aria-label={`${nomeDe(k)}: tem ${t}, precisa de ${v * vezes}. ${aqui ? "Ver a receita" : "Onde conseguir"}`} onClick={() => (sfx.click(), aqui ? vaiPra(k) : setAbre(on ? null : k))} {...tipFor(() => <Dica p={{ game, hud }} id={k} />)}>
          <span className="pic"><Icon of="itens" id={icone(k)} /></span><b>{nomeDe(k)}</b><em>{t.toLocaleString("pt-BR")} de {(v * vezes).toLocaleString("pt-BR")}</em>
        </button>
      </li>
    );
  };
  const precisa = (l: [string, number][], vezes: number, sai?: [string, number]) => (
    <>
      <ul className="cr-pede">{l.map((c) => ingrediente(c, vezes))}{sai && <><li className="seta" aria-hidden="true">→</li><li className="sai"><span className="pic"><Icon of="itens" id={icone(sai[0])} /></span><b>Sai</b><em>{sai[1]}</em></li></>}</ul>
      {abre && l.some(([k]) => k === abre) && <div className="cr-onde"><b>{nomeDe(abre)}</b><OndeAchar game={game} hud={hud} id={abre} botao /></div>}
    </>
  );
  const monte = (m: 0 | 1 | 2) => {
    const l = linhas.filter((q2) => q2.monte === m), tudo = mais.has(m) || !!b, vis = tudo ? l : l.slice(0, CABE[m]);
    return l.length > 0 && (
      <section key={m} className={`m${m}`}>
        <h5>{aba === FERR && !b && m === 0 ? "Dá pra ter agora" : MONTES[m]}</h5>
        <ul>{vis.map((k) => <li key={k.id}><button className={id === k.id ? "on" : ""} aria-pressed={id === k.id} onClick={() => pega(k.id)}><span className="pic"><Icon of="itens" id={k.icone} /></span><span><b>{k.nome}</b><small>{k.sub}</small></span>{presa === k.id && <i className="alfinete" />}</button></li>)}</ul>
        {vis.length < l.length && <button className="cr-mais" onClick={() => (sfx.click(), setMais(new Set([...mais, m])))}>Ver mais {l.length - vis.length}</button>}
      </section>
    );
  };
  return (
    <div className={`criar${ver ? " vendo" : ""}`}>
      <nav className="cr-abas" aria-label="Tipo de coisa">{abas.map((a) => <button key={a} className={!b && a === aba ? "on" : ""} aria-pressed={!b && a === aba} onClick={() => troca(a)}>{a}</button>)}<input type="search" value={busca} placeholder="Procurar" aria-label="Procurar receita" onChange={(e) => (setBusca(e.target.value), setVer(false))} onKeyDown={(e) => e.stopPropagation()} /></nav>
      <div className="cr-lista">{([0, 1, 2] as const).map(monte)}{!linhas.length && !(aba === FERR && !b) && <p className="dim">{b ? "Nada com esse nome por aqui." : "Nada por aqui."}</p>}{aba === FERR && !b && <p className="dim cr-nota">{linhas.length ? "" : "Você já tem tudo o que o seu nível libera. "}Ferramenta melhor aparece aqui quando o seu nível no ofício sobe: use a que você tem.</p>}</div>
      <article className="cr-receita" key={id}>
        <button className="volta-l" onClick={() => (sfx.click(), setVer(false))}>‹ Voltar pra lista</button>
        {of && p && (
          <>
            <span className="pic grande"><Icon of="itens" id={`ferr-${of}-${p.n}`} /></span>
            <h4>{p.nome}</h4>
            <p>{ferrLv(ch, of) ? `Serve pra ${OFICIOS[of].ponto[GRAUS[p.n - 1]].toLowerCase()}, trabalha mais rápido e acha mais raridade que a sua ${NOME_F(of, ferrLv(ch, of))}, que continua com você.` : `Sem ela não dá pra trabalhar com ${OFICIOS[of].nome}.`} Não quebra.</p>
            {p.custa.length > 0 && precisa(p.custa, 1)}
            {longe ? <Aonde game={game} hud={hud} em="forja" /> : <Btn main disabled={!!p.falta} onClick={() => game.pegaFerramenta(of, p.n)}>Comprar<span className={hud.gold < p.ouro ? "bad" : ""}><Coins n={p.ouro} /></span></Btn>}
            <small className={lvOf < p.nivel ? "risk" : "dim"}>{lvOf < p.nivel ? `Precisa de ${OFICIOS[of].nome} ${p.nivel}. Você tem ${lvOf}.` : `${OFICIOS[of].nome} ${lvOf}`}</small>
          </>
        )}
        {r && (
          <>
            <button className={`fixa${presa === r.id ? " on" : ""}`} aria-pressed={presa === r.id} {...tipFor(() => <><h5>{presa === r.id ? "Parar de acompanhar" : "Acompanhar"}</h5><p>O que falta pra esta receita fica escrito na tela enquanto você junta.</p></>)} aria-label={presa === r.id ? "Parar de acompanhar" : "Acompanhar esta receita"} onClick={() => (sfx.click(), poeFixa(presa === r.id ? null : r.id))}><i className="alfinete" /></button>
            <span className="pic grande"><Icon of="itens" id={icone(r.sai[0])} /></span>
            <h4>{nomeDe(r.sai[0])}</h4>
            {!peca && <p>{resumo(r.sai[0])}</p>}
            {precisa(r.entra, q, [r.sai[0], r.sai[1] * q])}
            {longe ? <Aonde game={game} hud={hud} em={em} /> : (
              <div className="cr-pe">
                <div className="cr-quanto" role="group" aria-label="Quantas vezes">
                  <button disabled={q <= 1 || !!obra} aria-label="Menos" onClick={() => (sfx.click(), setN(q - 1))}>−</button><strong>{q}</strong><button disabled={q >= max || !!obra} aria-label="Mais" onClick={() => (sfx.click(), setN(q + 1))}>+</button>
                  <button className="tudo" disabled={max < 2 || q >= max || !!obra} onClick={() => (sfx.click(), setN(max))}>Tudo</button>
                </div>
                {obra ? <button className="btn main fazendo" onClick={() => setObra(null)}><i style={{ animationDuration: `${obra.s}s` }} /><span>Fazendo… toque pra parar</span></button>
                  : <Btn main disabled={falta || max < 1} onClick={() => (setFeito(null), setObra({ q, s: Math.min(2.4, 0.8 + q * 0.1), c: capV }))}>Fazer<span className={hud.gold < r.ouro * q ? "bad" : ""}><Coins n={r.ouro * q} /></span></Btn>}
              </div>
            )}
            {feito ? <p key={feito.k} className="result good" style={feito.cor ? { color: feito.cor } : undefined} role="status">{feito.t}</p>
              : <small className={falta ? "risk" : "dim"}>{falta ? `Precisa de ${OFICIOS[r.of].nome} ${r.nivel}. Você tem ${lvOf}.` : `${OFICIOS[r.of].nome} ${lvOf}${noTopo ? "" : ` · rende ${(r.xp * q).toLocaleString("pt-BR")} de experiência, faltam ${Math.max(0, xpOficio(lvOf) - oficioXp(ch, r.of)).toLocaleString("pt-BR")} pro ${lvOf + 1}`}`}</small>}
            {mao && <details className="cr-det"><summary>A mão de quem faz</summary><p>Pode sair <b style={{ color: GRADE_COLOR.raro }}>caprichado ({mao.caprichado}%)</b>, 15% mais forte por 25 minutos, ou <b style={{ color: GRADE_COLOR.lendario }}>de mestre ({mao.mestre}%)</b>, 30% mais forte por 30. A chance sobe com cada nível de {OFICIOS[r.of].nome} acima do {r.nivel}.</p></details>}
            {peca && <details className="cr-det"><summary>Como ela sai</summary><ItemInfo game={game} hud={hud} it={peca} from="loja" /><p className="dim">Pode sair Raro ({Math.round(od!.raro)}%), Heroico ({Math.round(od!.heroico)}%) ou com dois encaixes ({Math.round(od!.dois)}%). Ofício mais alto aumenta as três.</p></details>}
            {cm && (
              <details className="cr-det maestria">
                <summary>Maestria e capricho</summary>
                <p className="dim">Toda peça feita à mão ganha um atributo a mais, que item caído não tem.</p>
                <ul>{(["encantado", "raro", "heroico", "lendario"] as const).map((g) => <li key={g} style={{ color: GRADE_COLOR[g] }}><b>{cm[g].toLocaleString("pt-BR")}%</b>{NOME_MAE[g]}</li>)}</ul>
                {fino && <div className="capricho"><span>Caprichar <small>gasta {nomeDe(fino)} (você tem {tem(ch, fino)})</small></span><div role="radiogroup" aria-label="Capricho">{CAPRICHO.map((c, i) => <button key={i} role="radio" aria-checked={capV === i} className={capV === i ? "on" : ""} disabled={c > 0 && c > sobra} onClick={() => (sfx.click(), setCap(i))}>{c || "Não"}</button>)}</div></div>}
                <p className="dim">{folgaDe(ch, r!) < 25 ? `Cada nível de ${OFICIOS[r!.of].nome} acima do ${r!.nivel} melhora a chance e a força. Hoje: +${Math.round((forcaMaestria(folgaDe(ch, r!)) - 1.3) * 100)}% de força, de 50%.` : "O seu ofício já dá a maestria mais forte que esta peça aguenta."}</p>
              </details>
            )}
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

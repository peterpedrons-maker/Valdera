import { NOME_MAPA } from "@/sim/data/passagens";
import { Guia, OndeMelhorar, OndeUsar, abreGuia, poePino } from "./Onde";
import { descDe } from "@/sim/character";
import { forcaDoNivel } from "@/sim/progression";
import { teclaDe, trocaTeclas } from "./atalhos";
import { linkaItem } from "./citar";
import { LINHAS } from "@/sim/data/fabrico";
import { NIVEIS_RUNA, daRuna, lendaDe, ondeEntra, refinable, socketed } from "@/sim/craft";
import { MARTELO, cuidado, desmonta } from "@/sim/desmanche";
import { TIER_NAME, scrollId, tierOf } from "@/sim/data/extras";
import { Desmanche } from "./Desmanche";
import { naBigorna } from "./Craft";
import { praVender } from "./Balcao";
import { noBalcao } from "./Leilao";
import { Ritmo } from "@/game/doll";
import { DESPERTAR_MAX } from "@/sim/data/fabrico";
import { CONJUNTO, degraus, ondeCai } from "@/sim/data/conjuntos";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as PE, type ReactNode } from "react";
import { sfx } from "@/game/audio";
import { Som } from "./Som";
import { Graficos } from "./Graficos";
import { Controls } from "@/Start";
import { CLASSES, PRIMARY_NAMES, attrCost } from "@/sim/data/classes";
import { premioDe } from "@/sim/acoes";
import { ITEM_TPL, iconOf, slotsOf, tpl } from "@/sim/data/items";
import { MONTARIAS } from "@/sim/data/montarias";
import { donoDe, QUESTS, pagaDe } from "@/sim/data/people";
import { INV_ABAS, INV_ALT, INV_H, INV_W } from "@/sim/inventory";
import { GRADE_COLOR, GRADE_NAME, corItem, nomeItem, PCT_STATS, STAT_NAMES, engraveValue, fmtStat, itemBase, itemBonus, meetsReq, statDe, statsDe, umPonto } from "@/sim/stats";
import type { ClassId, EquipSlot, ItemInstance, Primary, StatKey } from "@/sim/types";
import { MONSTERS } from "@/sim/data/monsters";
import { Btn, Check, Coins, Face, Icon, Slot, rostoDe, tipFor, type Drag, type From } from "./kit";
import type { P } from "./Hud";
import type { StartRef } from "./Skills";
import { Recursos } from "./Oficios";

export type WinId = "admin" | "teste" | "terreno" | "personagem" | "habilidades" | "mochila" | "oficios" | "montarias" | "fantasias" | "conquistas" | "faccao" | "social" | "masmorras" | "arena" | "missoes" | "mapa" | "opcoes" | "conversa" | "ajuda" | "prova";
export type Start = (it: ItemInstance, from: From) => (e: PE) => void;
export const SLOT_NAME: Record<EquipSlot, string> = { head: "Cabeça", chest: "Peito", shoulders: "Ombros", hands: "Mãos", legs: "Pernas", feet: "Pés", weapon: "Arma", back: "Costas", neck: "Colar", ring1: "Anel", ring2: "Anel", ring3: "Anel", ring4: "Anel", ear1: "Brinco", ear2: "Brinco", wrist1: "Bracelete", wrist2: "Bracelete" };
export const itemName = nomeItem;
// toda arma é um item só; aqui se diz o que vem nele
const MAOS = { uma: "Uma mão", duas: "Duas mãos", par: "Par, uma em cada mão", conjunto: "Conjunto, as duas mãos cheias" } as const;

// ------------------------------------------------------------------ ficha do item (dica e cartão)
// degraus de um conjunto: os já alcançados ficam acesos
function SetInfo({ id, n, magic }: { id: string; n: number; magic: boolean }) {
  return (
    <ul className="set">
      <li className="t">Conjunto {CONJUNTO[id].de} <b>{n}/6</b></li>
      {!CONJUNTO[id].feito && <li className="onde-cai">Cai mais de {ondeCai(id)}</li>}
      {degraus(id, magic).map(([q, k, v], i) => <li key={i} className={n >= q ? "on" : ""}><span>{q} peças</span>{fmtStat(k, v)}</li>)}
    </ul>
  );
}
// a peça que está no corpo, no lugar que esta ocuparia (anel, brinco e bracelete: só quando não sobra espaço livre)
const emUso = (game: P["game"], it: ItemInstance, from: From | "loja" | "obra") => {
  const s = tpl(it.tpl).slot, opts = s ? slotsOf(s) : [], no = game.ch.d.equip, w = opts.length === 1 || opts.every((k) => no[k]) ? no[opts[0]] : null;
  return w && w.uid !== it.uid && from !== "obra" && !opts.includes(from as EquipSlot) ? w : null;
};
// A FICHA EM CAMADAS, como no Path of Exile (dono, 01/01/2027: "bater o olho e já reconhecer"). Cada tipo de atributo tem a sua cor, igual em todo item, e nada é somado:
// BRANCO, o que a peça é; AMARELO, os modificadores dela; TURQUESA, as runas dos encaixes; e, na COR DO ITEM, o extra de quem fez à mão
const maisDe = (eu: ClassId, k: StatKey, v: number) => `+${(PCT_STATS.has(k) ? Math.round(v * 10) / 10 : Math.round(v)).toLocaleString("pt-BR")}${PCT_STATS.has(k) ? "%" : ""} de ${STAT_NAMES[statDe(eu, k)]}`;
const Mods = ({ it, eu }: { it: ItemInstance; eu: ClassId }) => (it.mods?.length ? <div className="mods">{it.mods.map((m) => <p key={m.stat}>{maisDe(eu, m.stat, m.value)}</p>)}</div> : <div />);
const DoOficio = ({ it, eu }: { it: ItemInstance; eu: ClassId }) => { const l = LINHAS.find((q) => it.tpl.endsWith(`-${q.id}`)); return it.mae ? <div className="doficio" style={{ color: corItem(it) }}><b>Feito à mão{l ? `, ${l.de}` : ""}</b><p>{maisDe(eu, it.mae.stat, it.mae.value)}</p></div> : <div />; };
// a comparação: uma tabela só. De um lado a que está no corpo, com a faixa EQUIPADO; do outro a que se está olhando; na ponta, quanto muda.
// É assim em todo lugar em que se decide trocar (mochila, saque, loja, leilão, troca, conversa)
const DE_ONDE: Record<string, string> = { bag: "Na mochila", loot: "No saque", loja: "À venda" };
export function Comparada(p: P & { it: ItemInstance; from: From | "loja"; price?: number; botao?: boolean }) {
  const w = emUso(p.game, p.it, p.from);
  if (!w) return <ItemInfo {...p} />;
  const eu = p.game.ch.d.cls, tw = tpl(w.tpl), t = tpl(p.it.tpl), n = (v: number, k?: StatKey) => `${(Math.round(v * 10) / 10).toLocaleString("pt-BR")}${k && PCT_STATS.has(k) ? "%" : ""}`;
  type L = { k: string; a: string; b: string; d: number; txt: string }; const base: L[] = [], bonus: L[] = []; let linhas = base;
  const red = (v: number, k: StatKey) => (PCT_STATS.has(k) ? Math.round(v * 10) / 10 : Math.round(v)); // a conta é a do que está escrito, sem casa escondida
  const poe = (k: string, x: number, y: number, mostra: (v: number) => string, menor?: boolean) => { const d = Math.round((y - x) * 100) / 100; linhas.push({ k, a: x ? mostra(x) : "–", b: y ? mostra(y) : "–", d: menor ? -d : d, txt: mostra(Math.abs(d)).replace("+", "") }); };
  const junta = (de: (it: ItemInstance) => Partial<Record<StatKey, number>>, mais: string) => { const a = statsDe(eu, de(w)), b = statsDe(eu, de(p.it)); for (const k of new Set([...Object.keys(b), ...Object.keys(a)]) as Set<StatKey>) poe(STAT_NAMES[k], red(a[k] ?? 0, k), red(b[k] ?? 0, k), (v) => mais + n(v, k)); };
  junta(itemBase, "");
  if (tw.arm && t.arm) { poe("Golpe a cada", tw.arm.time, t.arm.time, (v) => `${v.toLocaleString("pt-BR")} s`, true); if (tw.arm.range !== t.arm.range || t.arm.range > 1) poe("Alcance", tw.arm.range, t.arm.range, String); }
  linhas = bonus, junta(itemBonus, "");
  const muda = bonus.filter((l) => l.d);
  // duas fichas iguais, lado a lado, com as linhas na mesma altura: a do item e a do que está no corpo. Na do item, na frente de cada número, quanto ele é melhor (▲ verde) ou pior (▼ vermelho) que o vestido
  const lista = (l: L[], usa: boolean) => <dl>{l.map((l) => <div key={l.k} className={l.d ? "" : "igual"}><dt>{l.k}</dt><dd className={usa || !l.d ? "" : l.d > 0 ? "sobe" : "desce"}>{usa ? l.a : l.b}{!usa && <i>{l.d ? `${l.d > 0 ? "▲" : "▼"} ${l.txt}` : "="}</i>}</dd></div>)}</dl>;
  const ficha = (it: ItemInstance, usa: boolean) => (
    <section className={usa ? "usa" : ""}>
      <em>{usa ? "Equipado" : DE_ONDE[p.from] ?? "Este"}</em>
      <div className="quem"><span className="pic"><Icon of="itens" id={iconOf(it.tpl)} /></span><div><b style={{ color: GRADE_COLOR[it.grade ?? "comum"] }}>{itemName(it)}</b><small>{tpl(it.tpl).arm ? MAOS[tpl(it.tpl).maos ?? "duas"] : SLOT_NAME[tpl(it.tpl).slot!]}</small></div></div>
      <Exige game={p.game} hud={p.hud} it={it} />
      {lista(base, usa)}
      <Mods it={it} eu={eu} />
      <div className="da-peca"><Encaixes it={it} eu={eu} /><Poder it={it} /></div>
      <DoOficio it={it} eu={eu} />
    </section>
  );
  return (
    <div className="cmp">
      <div className="fichas">{ficha(p.it, false)}{ficha(w, true)}</div>
      {muda.length > 0 && <p className="troca-b">Trocando, seus bônus mudam: {muda.map((l) => <b key={l.k} className={l.d > 0 ? "sobe" : "desce"}>{l.d > 0 ? "▲" : "▼"} {l.txt} {l.k}</b>)}</p>}
      <ItemInfo {...p} resto />
    </div>
  );
}
// quanto a runa dá: o bônus em cima, e embaixo o número certo pra cada nível de runa, na peça mais fraca e na mais forte em que ela entra
const pct = (k: StatKey, v: number) => `+${v.toLocaleString("pt-BR")}${PCT_STATS.has(k) ? "%" : ""}`;
export const bonusRuna = (id: string, eu: Parameters<typeof statDe>[0]): string => { const t = tpl(id), k = t.engrave!, [de, ate] = NIVEIS_RUNA[t.tier!]!; return `${pct(k, daRuna(k, de)[0])} a ${pct(k, daRuna(k, ate)[3])} de ${STAT_NAMES[statDe(eu, k)].replace(/^\p{Lu}(?=\p{Ll})/u, (c) => c.toLowerCase())}`; };
function RunaDa({ id, eu }: { id: string; eu: Parameters<typeof statDe>[0] }) {
  const t = tpl(id), k = t.engrave!, [de, ate] = NIVEIS_RUNA[t.tier!]!, meio = Math.round((de + ate) / 20) * 10;
  return (
    <div className="runa-da">
      <p className="good"><b>{bonusRuna(id, eu)}</b></p>
      <table><thead><tr><th>Nível da runa</th>{[1, 2, 3, 4].map((n) => <th key={n}>{n}</th>)}</tr></thead>
        <tbody>{[...new Set([de, meio, ate])].map((L) => <tr key={L}><td>Peça de nível {L}</td>{daRuna(k, L).map((v, i) => <td key={i}>{pct(k, v)}</td>)}</tr>)}</tbody></table>
      <p className="dim">Mais essência ao gravar, melhor o nível da runa. O 4 só sai com Essência Pura.</p>
      <p><b>Entra em:</b> {ondeEntra(k).map((s) => SLOT_NAME[s].toLowerCase()).join(", ")}.</p>
    </div>
  );
}
// os encaixes, um quadrado do lado do outro, com o que cada um dá escrito embaixo: vazio, com a runa dentro, ou tracejado, que é o que o Cinzel ainda abre
function Encaixes({ it, eu }: { it: ItemInstance; eu: ClassId }) {
  const L = tpl(it.tpl).level;
  if (!it.sockets && (it.chis || !socketed(it))) return null;
  return (
    <ul className="encaixes">
      {Array.from({ length: it.sockets ?? 0 }, (_, i) => {
        const g = it.engr?.[i];
        return <li key={i} className={g ? "on" : ""}><i>{g && <Icon of="itens" id={iconOf(scrollId(g.stat, tierOf(L)))} />}</i>{g ? <span><b>+{engraveValue(g.stat, g.lv, L).toLocaleString("pt-BR")}{PCT_STATS.has(g.stat) ? "%" : ""}</b> {STAT_NAMES[statDe(eu, g.stat)]}</span> : <span>Vazio</span>}</li>;
      })}
      {!it.chis && socketed(it) && <li className="cinzel"><i>+</i><span>Abre com Cinzel</span></li>}
    </ul>
  );
}
// o poder da lendária. Na comparação aparece nas duas fichas
function Poder({ it }: { it: ItemInstance }) {
  const lenda = lendaDe(it.tpl), sim = (it.desp ?? 0) >= DESPERTAR_MAX;
  return lenda ? <p className={sim ? "good" : "dim"}>{sim ? "Desperta: " : `Adormecida, ${it.desp ?? 0} de ${DESPERTAR_MAX} passos. No fim: `}{lenda.poder}</p> : null;
}
// `resto`, no ItemInfo: só o que as fichas da comparação ainda não disseram
// o que a peça exige, logo depois do nome e antes dos números. Só o básico (pedido do dono, 01/01/2027): "FOR: 40", e o número fica vermelho se falta
const SIGLA: Record<Primary, string> = { for: "FOR", vit: "VIT", des: "DES", int: "INT" };
export function Exige({ game, hud, it }: P & { it: ItemInstance }) {
  const t = tpl(it.tpl); if (!t.slot) return null;
  const l: [string, number, boolean][] = [["Nível", t.level, hud.level >= t.level], ...(Object.entries(t.req ?? {}) as [Primary, number][]).map(([k, v]): [string, number, boolean] => [SIGLA[k], v, game.ch.prim[k] >= v])];
  return (
    <p className="exige">
      {l.map(([nome, v, ok]) => <span key={nome}>{nome}: <b className={ok ? "" : "nao"}>{v}</b></span>)}
      {t.classes && !t.classes.includes(game.ch.d.cls) && <span><b className="nao">{t.classes.map((c) => CLASSES[c].name).join(", ")}</b></span>}
    </p>
  );
}
export function ItemInfo({ game, hud, it, from, price, botao, resto }: P & { it: ItemInstance; from: From | "loja" | "obra"; price?: number; botao?: boolean; resto?: boolean }) {
  const t = tpl(it.tpl), eu = game.ch.d.cls;
  const base = (Object.entries(statsDe(eu, itemBase(it))) as [StatKey, number][]).filter(([, v]) => v), n = (k: StatKey, v: number) => `${(PCT_STATS.has(k) ? Math.round(v * 10) / 10 : Math.round(v)).toLocaleString("pt-BR")}${PCT_STATS.has(k) ? "%" : ""}`;
  return (
    <div className="info">
      {!resto && <h5 style={{ color: GRADE_COLOR[it.grade ?? "comum"] }}>{itemName(it)}</h5>}
      {it.por && <p className="obra-de">Obra de <b>{it.por}</b></p>}
      {!resto && <p className="dim">{t.kind === "acc" ? `${SLOT_NAME[t.slot!]} · acessório · nível ${t.level}` : t.slot ? `${SLOT_NAME[t.slot]} · ${GRADE_NAME[it.grade ?? "comum"]} · nível ${t.level}` : t.banquete ? "Banquete" : t.petisco ? "Petisco" : t.comida ? "Prato" : t.tonico ? "Tônico" : t.kind === "potion" ? "Poção" : "Material"}</p>}
      {!resto && <Exige game={game} hud={hud} it={it} />}
      {t.engrave && <RunaDa id={t.id} eu={eu} />}
      {t.desc && <p>{descDe(t, game.ch.d.level)}</p>}
      {t.arm && !resto && <p className="arm"><b>{MAOS[t.maos ?? "duas"]}</b>: um golpe a cada {t.arm.time.toLocaleString("pt-BR")} s{t.arm.range > 1 ? `, alcance ${t.arm.range}` : ""}</p>}
      {!resto && t.slot && <div className="camadas">
        {base.length > 0 && <dl>{base.map(([k, v]) => <div key={k}><dt>{STAT_NAMES[k]}</dt><dd>{n(k, v)}</dd></div>)}</dl>}
        <Mods it={it} eu={eu} /><Encaixes it={it} eu={eu} /><Poder it={it} /><DoOficio it={it} eu={eu} />
      </div>}
      {!resto && refinable(it) && <p className="dim">Reforça com pedra de {TIER_NAME[tierOf(t.level)]}</p>}
      {t.set && <SetInfo id={t.set} n={game.ch.sets[t.set] ?? 0} magic={!!CLASSES[game.ch.d.cls].magic} />}
      {t.slot?.startsWith("ring") && (t.base?.critDmg || t.base?.critRate) && <p className="dim">Teto dos 4 anéis juntos: {t.base.critDmg ? "33% de dano crítico" : "10% de taxa crítica"}</p>}
      {t.kind === "material" && from !== "obra" && <OndeUsar game={game} hud={hud} id={t.id} botao={botao} />}
      {price !== undefined ? <p className="price"><Coins n={price} /></p> : from === "bag" && <p className="price dim">Vale <Coins n={game.sellPrice(it) * it.qty} /></p>}
    </div>
  );
}
const HINT: Record<string, string> = { bag: "Botão direito: usar ou vestir", loot: "Botão direito: pegar", eq: "Botão direito: tirar" };
const itemTip = (p: P, it: ItemInstance, from: From) => () => (
  <>
    <Comparada {...p} it={it} from={from} />
    <p className="hint">{from === "bag" && p.hud.social.troca ? "Botão direito: pôr na troca" : from === "bag" && p.hud.talk?.service === "armazem" ? "Botão direito: guardar" : from === "bag" && p.hud.talk?.service === "refino" && refinable(it) ? "Botão direito: pôr na bigorna" : from === "bag" && p.hud.talk?.service === "leilao" ? "Botão direito: pôr à venda" : from === "bag" && p.hud.talk?.buys ? "Botão direito: marcar pra vender" : tpl(it.tpl).bolsa && from === "bag" ? "Botão direito: abrir" : from === "bag" && tpl(it.tpl).kind === "material" ? "Clique: ir até quem usa" : from === "bag" && tpl(it.tpl).slot ? "Botão direito: vestir. Clique: ver onde melhorar" : HINT[from] ?? HINT.eq}</p>
  </>
);

// ------------------------------------------------------------------ mochila
const naPagina = { n: 0 }; // a aba em que a pessoa estava, se fechar e abrir a janela
export function Bag({ game, hud, start, drag, barraca }: P & { start: Start; drag: Drag | null; barraca?: () => void }) {
  const [aba, setAba] = useState<"itens" | "recursos" | "desmanchar">("itens");
  const [pag, setPag] = useState(naPagina.n), inv = game.ch.d.inv, cells: ReactNode[] = [], vai = (n: number) => (naPagina.n = n, setPag(n));
  const cheias = Array.from({ length: INV_ABAS }, (_, n) => inv.filter((e) => Math.floor(e.y / INV_ALT) === n).length), POR = INV_W * INV_ALT;
  // arrastando um item: parar em cima de uma aba abre ela, e soltar na própria aba guarda no primeiro espaço livre dela
  useEffect(() => {
    if (!drag || drag.ref) return;
    let em = -1, t = 0; const f = (e: PointerEvent) => { const q = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-pagina]"), n = q ? +q.dataset.pagina! : -1; if (n === em) return; (em = n), clearTimeout(t); if (n >= 0) t = window.setTimeout(() => vai(n), 260); };
    window.addEventListener("pointermove", f); return () => (clearTimeout(t), window.removeEventListener("pointermove", f));
  }, [!!drag]);
  const vaga = (n: number) => { for (let y = n * INV_ALT; y < (n + 1) * INV_ALT; y++) for (let x = 0; x < INV_W; x++) if (!inv.some((e) => e.x === x && e.y === y)) return `bag:${x},${y}`; return undefined; };
  for (let y = pag * INV_ALT; y < (pag + 1) * INV_ALT; y++)
    for (let x = 0; x < INV_W; x++) {
      const it = inv.find((e) => e.x === x && e.y === y)?.item;
      const off = !!it && !!tpl(it.tpl).slot && !meetsReq(it, game.ch.prim, hud.level, game.ch.d.cls);
      cells.push(<Slot key={`${x},${y}`} it={it} drop={`bag:${x},${y}`} off={off || drag?.it.uid === it?.uid} onDown={it && start(it, "bag")} onUse={it && (() => (hud.talk?.service === "refino" && naBigorna.poe && refinable(it) ? naBigorna.poe(it.uid) : hud.talk?.service === "leilao" ? noBalcao.poe?.(it.uid) : hud.talk?.buys && praVender.poe && !hud.social.troca ? praVender.poe(it.uid) : game.use(it.uid)))} tipNode={it && itemTip({ game, hud }, it, "bag")} />);
    }
  return (
    <div className="mochila">
      <nav className="tabs">{([["itens", "Itens"], ["recursos", "Recursos"], ["desmanchar", "Desmanchar"]] as const).map(([k, t]) => <button key={k} className={aba === k ? "on" : ""} aria-pressed={aba === k} onClick={() => (sfx.click(), setAba(k))}>{t}</button>)}</nav>
      {aba === "recursos" ? <Recursos game={game} hud={hud} /> : aba === "desmanchar" ? <Desmanche game={game} hud={hud} /> : <div className="bolsas">
        <nav className="paginas" aria-label="Abas da mochila">{cheias.map((n, i) => <button key={i} className={`${pag === i ? "on" : ""}${n >= POR ? " cheia" : ""}`} aria-pressed={pag === i} aria-label={`Aba ${i + 1}: ${n} de ${POR}`} data-pagina={i} data-drop={drag && !drag.ref ? vaga(i) : undefined} onClick={() => (sfx.click(), vai(i))}>{i + 1}<i><u style={{ width: `${(n / POR) * 100}%` }} /></i></button>)}</nav>
        <div className="grid bag">{cells}</div>
      </div>}
      <footer className="pe-mochila">
        <p><Coins n={hud.gold} />{aba === "itens" && <span>{inv.length} de {INV_W * INV_H} espaços</span>}</p>
        <nav>
          {aba === "itens" && <button className="sort" onClick={() => (sfx.open(), game.sortBag())}>Organizar</button>}
          <button className="sort" onClick={abreGuia}>Onde melhorar</button>
          {barraca && <button className="sort" onClick={() => (sfx.click(), barraca())}>{hud.social.banca ? "Ver barraca" : "Montar barraca"}</button>}
        </nav>
      </footer>
    </div>
  );
}

// ------------------------------------------------------------------ personagem
const LEFT: EquipSlot[] = ["head", "shoulders", "chest", "hands"], RIGHT: EquipSlot[] = ["weapon", "back", "legs", "feet"], ACCS_ROW: EquipSlot[] = ["neck", "ear1", "ear2", "wrist1", "wrist2", "ring1", "ring2", "ring3", "ring4"];
// o que cada atributo faz pra cada classe; os números de verdade (quanto dá o próximo ponto, neste nível) saem de `umPonto`
const BOM: Record<ClassId, Primary[]> = { guerreiro: ["for", "vit"], paladino: ["vit", "for"], barbaro: ["for", "vit"], cacador: ["des"], ladino: ["des"], mago: ["int"], clerigo: ["int", "vit"], bardo: ["int", "des"] };
const PEDE: Record<Primary, string> = {
  for: "Armas e escudos pesados pedem Força.", vit: "Também recupera vida mais depressa. Armaduras pedem Vitalidade.",
  des: "Também dá velocidade de ataque e um pouco de crítico. Arcos, adagas e roupas de couro pedem Destreza.", int: "Também dá recuperação de mana, resistência mágica e força dos reforços e das curas. Cajados, cetros, instrumentos e tecido pedem Inteligência.",
};
const NOME_PT: [StatKey, string][] = [["hpMax", "de vida"], ["atk", "de ataque"], ["matk", "de ataque mágico"], ["def", "de defesa"], ["mpMax", "de mana"], ["acc", "de precisão"], ["eva", "de esquiva"]];
function what(cls: ClassId, k: Primary, nivel: number, prim: Record<Primary, number>) {
  const g = umPonto(cls, nivel, prim, k), fora = CLASSES[cls].magic ? "atk" : "matk", n = (v: number) => (v < 10 ? (Math.round(v * 10) / 10).toLocaleString("pt-BR") : Math.round(v).toLocaleString("pt-BR"));
  const l = NOME_PT.filter(([q]) => g[q] && q !== fora && !(q === "mpMax" && cls === "guerreiro")).map(([q, t]) => `+${n(g[q]!)} ${t}`);
  return <><p>{l.length ? `Um ponto agora: ${l.join(", ")}. Vale mais a cada nível.` : "Quase não ajuda esta classe."}</p><p>{PEDE[k]}</p>{BOM[cls].includes(k) && <p className="bom">É onde {CLASSES[cls].name} rende mais.</p>}</>;
}
export function Character({ game, hud, start, drag }: P & { start: Start; drag: Drag | null }) {
  const [refaz, setRefaz] = useState(false), [sure, setSure] = useState(false);
  const c = useRef<HTMLCanvasElement>(null), yaw = useRef(0.35), s = game.ch.stats, p = game.ch.prim;
  useEffect(() => {
    let raf = 0, last = 0; const ritmo = new Ritmo(40); // 25 quadros por segundo bastam aqui
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (!ritmo.vez(t, last)) return;
      const dt = Math.min(0.08, (t - last) / 1000);
      ritmo.mede(() => game.doll.draw(c.current!, yaw.current, dt));
      last = t;
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [game]);
  const turn = (e: PE) => {
    const x0 = e.clientX, y0 = yaw.current;
    const move = (q: PointerEvent) => (yaw.current = y0 + (q.clientX - x0) * 0.014);
    const up = () => (window.removeEventListener("pointermove", move), window.removeEventListener("pointerup", up));
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const wants = drag && !drag.ref && tpl(drag.it.tpl).slot ? slotsOf(tpl(drag.it.tpl).slot!) : [];
  const cell = (k: EquipSlot) => {
    const it = game.ch.d.equip[k], off = !!it && !meetsReq(it, game.ch.prim, hud.level, game.ch.d.cls);
    return <Slot key={k} it={it} drop={`eq:${k}`} sel={wants.includes(k)} off={off} hint={<small>{SLOT_NAME[k]}</small>} onDown={it && start(it, k)} onUse={() => game.unequip(k)} tipNode={it && itemTip({ game, hud }, it, k)} />;
  };
  // do 60 em diante cada ponto de atributo custa 2, e do 100 em diante, 3
  const caros = (["for", "vit", "des", "int"] as Primary[]).filter((k) => attrCost(p[k]) > hud.points);
  const row = (n: string, v: string) => <div key={n}><span>{n}</span><b>{v}</b></div>;
  return (
    <div className="char">
      <div className="doll">
        <div className="col">{LEFT.map(cell)}</div>
        <canvas ref={c} onPointerDown={turn} aria-label="Seu personagem: arraste pra girar" />
        <div className="col">{RIGHT.map(cell)}</div>
      </div>
      <div className="accs">{ACCS_ROW.map(cell)}</div>
      <p className="who">{hud.cls}, nível {hud.level}</p>
      {game.ch.d.fant && <small className="dim fant-aviso">De fantasia: o equipamento vale, mas não aparece.</small>}
      {Object.entries(game.ch.sets).filter(([, n]) => n > 1).map(([id, n]) => (
        <p key={id} className="setline" {...tipFor(() => <SetInfo id={id} n={n} magic={!!CLASSES[game.ch.d.cls].magic} />)}>Conjunto {CONJUNTO[id].de}, {n} de 6 peças</p>
      ))}
      <hr />
      {hud.level > 1 && (
        <div className="refazer">
          {refaz ? <><span>Tire no − e ponha no +.</span><Btn small onClick={() => (sure ? (game.devolve("tudo"), setSure(false)) : setSure(true))}>{sure ? "Confirmar: zerar tudo" : "Zerar tudo"}</Btn><Btn small main onClick={() => (setRefaz(false), setSure(false))}>Pronto</Btn></> : <><span>{hud.points > 0 ? (hud.points === 1 ? "1 ponto pra distribuir" : `${hud.points} pontos pra distribuir`) : "Nenhum ponto sobrando"}</span><Btn small onClick={() => setRefaz(true)}>Redistribuir pontos</Btn></>}
        </div>
      )}
      <div className={`prims${refaz ? " tirando" : ""}`}>
        {(["for", "vit", "des", "int"] as Primary[]).map((k) => (
          <div key={k} {...tipFor(() => <><h5>{PRIMARY_NAMES[k]}</h5>{what(game.ch.d.cls, k, hud.level, p)}<p className="dim">O próximo custa {attrCost(p[k]) === 1 ? "1 ponto" : `${attrCost(p[k])} pontos`}.</p></>)}>
            <Icon of="menu" id={k} />
            <span>{PRIMARY_NAMES[k]}</span>
            <b>{p[k]}</b>
            {refaz && <button className="plus menos" disabled={!game.ch.d.alloc[k]} aria-label={`Tirar um ponto de ${PRIMARY_NAMES[k]}`} onClick={() => (sfx.click(), game.devolve(k))}>−</button>}
            {hud.points > 0 && <button className={`plus${attrCost(p[k]) > 1 ? " caro" : ""}`} disabled={hud.points < attrCost(p[k])} aria-label={`Aumentar ${PRIMARY_NAMES[k]}: custa ${attrCost(p[k])}`} onClick={() => (sfx.click(), game.allocate(k))}>+{attrCost(p[k]) > 1 && <sub>{attrCost(p[k])}</sub>}</button>}
          </div>
        ))}
      </div>
      {hud.points > 0 && (refaz || hud.level < 2) && <p className="points">{hud.points === 1 ? "1 ponto pra distribuir" : `${hud.points} pontos pra distribuir`}</p>}
      {hud.points > 0 && caros.length > 0 && <p className="dim caros">{caros.map((k) => `${PRIMARY_NAMES[k]} já custa ${attrCost(p[k])} pontos`).join(", ")}. O que sobra fica guardado pro próximo nível.</p>}
      {game.ch.inactive.length > 0 && <p className="caros bad">{game.ch.inactive.length === 1 ? "1 peça está apagada" : `${game.ch.inactive.length} peças estão apagadas`}: falta atributo ou nível pra vestir. Volta a valer quando você puser os pontos.</p>}
      <div className="sums">
        {game.ch.magico ? row("Ataque mágico", String(Math.round(s.matk))) : row("Ataque", String(Math.round(s.atk)))}
        {row("Defesa", String(Math.round(s.def)))}
        {row("Vida", s.hpMax.toLocaleString("pt-BR"))}
        {row("Poder do nível", `× ${forcaDoNivel(hud.level).toFixed(1).replace(".", ",")}`)}
        {row("Precisão", String(Math.round(s.acc)))}
        {row("Esquiva", String(Math.round(s.eva)))}
        {row("Crítico", `${Math.round(s.critRate)}%`)}
        {row("Dano crítico", `+${Math.round(s.critDmg)}%`)}
        {row("Bloqueio", `${Math.round(s.block)}%`)}
        {row("Vel. de ataque", `+${Math.round(s.atkSpd)}%`)}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ missões
// `abreEm`: a missão em que se clicou ao lado da tela. O livro abre nela, e, se já estava aberto, vai pra ela
export function Quests({ game, hud, abreEm = null, vez = 0 }: P & { abreEm?: string | null; vez?: number }) {
  const list = [...hud.quests].sort((a, b) => +a.done - +b.done || +a.dia - +b.dia);
  const [sel, setSel] = useState<string | null>(abreEm), [larga, setLarga] = useState<string | null>(null); // larga: a missão que está esperando a confirmação
  const ulQ = useRef<HTMLUListElement>(null);
  useEffect(() => { if (abreEm) setSel(abreEm), setLarga(null); }, [abreEm, vez]);
  useEffect(() => { ulQ.current?.querySelector(".on")?.scrollIntoView({ block: "nearest" }); }, [sel]);
  if (!list.length)
    return (
      <div className="none">
        <p>Nenhuma missão aceita ainda.</p>
        <p>Quem tem trabalho aparece com <b>!</b> em cima da cabeça e no minimapa. Comece pelo Tobias, o padeiro da feira de Tresvias; depois, o Guarda Henrique, no portão.</p>
      </div>
    );
  const q = list.find((e) => e.id === sel) ?? list[0], d = QUESTS.find((e) => e.id === q.id)!, paga = pagaDe(d, q.done ? {} : game.ch.d.quests ?? {}); // "*": a peça da classe de quem lê
  return (
    <div className="quests">
      <ul ref={ulQ}>
        {([["Missões únicas", (e) => !e.dia && !e.done], ["Trabalho do dia", (e) => e.dia], ["Concluídas", (e) => !e.dia && e.done]] as [string, (e: (typeof list)[number]) => boolean][]).map(([nome, vale]) => {
          const l = list.filter(vale);
          return l.length > 0 && [<li key={nome} className={`grupo${nome[0] === "T" ? " dia" : ""}`}>{nome}</li>, ...l.map((e) => (
            <li key={e.id}>
              <button className={`${e === q ? "on" : ""}${e.done ? " done" : ""}${e.dia ? " dia" : ""}`} onClick={() => (sfx.click(), setSel(e.id))}>
                {e.num > 0 && <mark className="num">{e.num}</mark>}{e.title}
                <small>nível {e.nv} · {e.done ? "concluída" : e.ready ? "pronta pra entregar" : `${e.n} de ${e.need}`}</small>
              </button>
            </li>
          ))];
        })}
      </ul>
      <article>
        <h4>{q.title}</h4>
        <p className={`tipo${q.dia ? " dia" : ""}`}>{q.dia ? "Trabalho do dia: repete amanhã" : d.faz ? "Lição" : "Missão única"} · nível {q.nv}</p>
        <p>{q.done ? d.thanks : q.ready ? `Trabalho feito. Volte e fale com ${q.giver}.` : d.ask}</p>
        {!q.done && !q.ready && <div className="obj"><h6>Objetivo</h6><p>{q.falta}</p>{q.lugar && <Btn small onClick={() => (sfx.click(), poePino({ mapa: q.lugar!.mapa, x: q.lugar!.x, z: q.lugar!.z, nome: q.lugar!.nome, lugar: NOME_MAPA[q.lugar!.mapa] }), window.dispatchEvent(new CustomEvent("aurem-mapa")))}>Mostrar no mapa</Btn>}</div>}
        {q.passos && <ol className="etapas">{q.passos.map((p) => <li key={p.txt} className={p.ok ? "ok" : p.agora ? "agora" : ""}>{p.txt}</li>)}<li className={q.done ? "ok" : q.ready ? "agora" : ""}>Volte e fale com {q.giver}</li></ol>}
        {q.alvos && <ul className="alvos">{q.alvos.map((a, i) => <li key={a.nome} className={a.ok ? "ok" : ""}><Face id={rostoDe(MONSTERS[d.partes![i].monster])} />{a.nome}<b>{a.ok ? "vencido" : ""}</b></li>)}</ul>}
        {!q.done && !q.alvos && !q.passos && <p className="goal">{d.faz ? <Icon of="retratos" id={donoDe(d)} /> : <Face id={rostoDe(MONSTERS[d.monster])} />} {q.name} <b>{q.n} / {q.need}</b></p>}
        <hr />
        <p className="reward">
          <span>{q.done ? "Recebido" : "Recompensa"}</span>
          <Coins n={paga.gold} />
          <span>{paga.xp.toLocaleString("pt-BR")} XP</span>
          {paga.itens.map(([i, n]) => { const id = premioDe(i, game.ch.d.cls), t = ITEM_TPL[id]; return t && <span key={i} className="gift" {...tipFor(() => <h5>{t.name}</h5>)}><Icon of="itens" id={iconOf(id)} label={t.name} />{n > 1 && `×${n}`}</span>; })}
        </p>
        <p className="dim">Pedido de {q.giver}</p>
        {!q.done && (larga === q.id ? (
          <div className="larga" role="alertdialog" aria-label="Cancelar missão">
            <p>{q.ready ? "Esta missão está pronta: é só entregar pra receber. Cancelar mesmo assim?" : q.n > 0 ? `Você perde o que já contou (${q.n} de ${q.need}). ${q.giver} volta a oferecer.` : `Cancelar esta missão? ${q.giver} volta a oferecer.`}</p>
            <Btn small onClick={() => setLarga(null)}>Voltar</Btn>
            <Btn small main onClick={() => (setLarga(null), setSel(null), game.largaMissao(q.id))}>Cancelar missão</Btn>
          </div>
        ) : <div className="larga"><Btn small onClick={() => (sfx.click(), setLarga(q.id))}>Cancelar missão</Btn></div>)}
      </article>
    </div>
  );
}

// ------------------------------------------------------------------ opções
export function Options({ game, hud, near, setNear, help, exit, close }: P & { near: boolean; setNear: (v: boolean) => void; help: () => void; exit: () => void; close: () => void }) {
  return (
    <div className="opts">
      <Som />
      <hr />
      <Graficos game={game} />
      <hr />
      <Check on={hud.follow} onChange={() => game.toggleFollow()}>Seguir o alvo sozinho <small>tecla F</small></Check>
      <Check on={hud.manso} onChange={() => game.alternaManso()}>Só marcar o alvo, sem golpe automático <small>botão direito no inimigo</small></Check>
      <Check on={near} onChange={() => setNear(!near)}>Lista de monstros por perto</Check>
      <hr />
      {!game.toque && <Btn onClick={() => (close(), trocaTeclas(-1))}>Trocar as teclas da barra</Btn>}
      <Btn onClick={help}>Como jogar</Btn>
      <Btn onClick={exit}>Salvar e sair</Btn>
      <Btn main onClick={close}>Voltar ao jogo</Btn>
    </div>
  );
}
export function Help({ touch, close, guia, ...p }: P & { touch: boolean; close: () => void; guia: boolean }) {
  const [aba, setAba] = useState(guia), troca = (v: boolean) => (sfx.click(), setAba(v));
  useEffect(() => setAba(guia), [guia]);
  return (
    <>
      <nav className="tabs"><button className={aba ? "" : "on"} aria-pressed={!aba} onClick={() => troca(false)}>Controles</button><button className={aba ? "on" : ""} aria-pressed={aba} onClick={() => troca(true)}>Onde fazer cada coisa</button></nav>
      {aba ? <Guia {...p} /> : <Controls touch={touch} />}
      <Btn main onClick={close}>Jogar</Btn>
    </>
  );
}

// ------------------------------------------------------------------ saque, conversa e loja
export function Loot({ game, hud, start }: P & { start: Start }) {
  const c = hud.corpse!, vagas = Math.max(0, Math.ceil(Math.max(6, c.items.length + (c.gold > 0 ? 1 : 0)) / 6) * 6 - c.items.length - (c.gold > 0 ? 1 : 0));
  return (
    <>
      <div className="grid">
        {c.gold > 0 && (
          <button className="slot full" aria-label={`${c.gold} de ouro`} onClick={() => (sfx.coin(), game.take("gold"))} {...tipFor(() => <h5>{c.gold} de ouro</h5>)}>
            <Icon of="itens" id="ouro" />
            <b>{c.gold}</b>
          </button>
        )}
        {c.items.map((it) => <Slot key={it.uid} it={it} onDown={start(it, "loot")} onUse={() => game.take(it.uid)} tipNode={itemTip({ game, hud }, it, "loot")} />)}
        {Array.from({ length: vagas }, (_, i) => <div key={"v" + i} className="slot" />)}
      </div>
      <Btn main onClick={() => game.take("all")}>Pegar tudo</Btn>
      <p className="dim">{game.toque ? "Ou toque no que quiser." : "Ou clique no que quiser. A tecla G pega tudo sem abrir."}</p>
    </>
  );
}

export function Talk({ game, hud, montarias }: P & { montarias: () => void }) {
  const t = hud.talk!, q = t.quest === "offer" || t.quest === "ready";
  return (
    <div className="says">
      <div className="bust"><Icon of="retratos" id={t.id} /></div>
      <div>
        <h4>{t.name} <small>{t.role}</small></h4>
        <p>{t.text}</p>
        {t.objetivo && (t.pediu || t.quest !== "offer") && <div className="obj"><h6>Objetivo</h6><p>{t.objetivo}</p></div>}
        {t.cedo && <p className="cedo">Tem missão pra você a partir do nível {t.cedo}.</p>}
        <div className="row">
          {q && <span className={`tipo${t.dia ? " dia" : ""}`}>{t.dia ? "Trabalho do dia" : "Missão única"} · nível {t.nv}</span>}
          {q && <Btn main onClick={() => game.questAnswer()}>{t.quest === "ready" ? "Receber recompensa" : t.pediu ? "Aceitar" : "Tem trabalho pra mim?"}</Btn>}
          {t.viagem.map((v) => <Btn key={v.nome + !!v.voo} main disabled={hud.gold < v.cost || (hud.level < (v.nv ?? 0) && !game.ch.d.viu?.includes(v.to))} onClick={() => game.leva(v)}>{v.voo ? "Voar" : "Ir"} para {v.nome} ({hud.level < (v.nv ?? 0) && !game.ch.d.viu?.includes(v.to) ? `nível ${v.nv}` : `${v.cost} de ouro`})</Btn>)}
          {(t.service || t.oficina || t.sells.length > 0 || t.buys) && <Btn onClick={() => game.soBalcao()}>{t.service === "refino" ? "Abrir a bigorna" : t.service === "gravacao" ? "Gravar runas" : t.service === "leilao" ? "Abrir o leilão" : t.service === "armazem" ? "Abrir o armazém" : t.sells.length || t.buys ? "Ver a loja" : "Abrir a oficina"}</Btn>}
          {t.montarias && <Btn onClick={() => (montarias(), game.closeTalk())}>Ver as montarias</Btn>}
          <Btn onClick={() => game.closeTalk()}>Até logo</Btn>
        </div>
      </div>
    </div>
  );
}

// as montarias: à esquerda todas, por faixa; à direita a que está em vista. Quem vende é o tratador: com ele do lado, o botão de comprar acende, mesmo com a conversa fechada
export function Montarias({ game, hud, start, place }: P & { start: StartRef; place: (ref: string) => void }) {
  const q = hud.montaria, vende = q.vende, usa = q.usa ?? q.tem[0];
  const [ver, setVer] = useState(usa ?? MONTARIAS[0].id), m = MONTARIAS.find((k) => k.id === ver) ?? MONTARIAS[0];
  const tem = q.tem.includes(m.id), falta = hud.level < m.nv ? `Falta chegar no nível ${m.nv}.` : hud.gold < m.ouro ? "Falta ouro." : null;
  const i = hud.bar.findIndex((r) => r?.ref === "s:montar"), tecla = i < 0 ? null : teclaDe(i), sabe = game.ch.skillLv("montar") > 0;
  return (
    <div className="montarias">
      <nav aria-label="Montarias">
        {[...new Set(MONTARIAS.map((k) => k.nv))].map((nv) => (
          <section key={nv} style={{ "--n": MONTARIAS.filter((k) => k.nv === nv).length } as CSSProperties}>
            <h4 className={hud.level < nv ? "longe" : ""}>Nível {nv}</h4>
            <ul>
              {MONTARIAS.filter((k) => k.nv === nv).map((k) => {
                const meu = q.tem.includes(k.id);
                return (
                  <li key={k.id}>
                    <button className={`${meu ? "tem" : ""}${k.id === m.id ? " on" : ""}`} aria-pressed={k.id === m.id} onClick={() => (sfx.click(), setVer(k.id))}>
                      <span className="vista"><Icon of="montarias" id={k.id} /></span>
                      <b>{k.nome}</b>
                      {meu ? <small className="good">{k.id === usa ? "Escolhida" : "Sua"}</small> : <Coins n={k.ouro} />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </nav>
      <article>
        <span className={`foto${tem ? "" : " nao"}`}><Icon of="montarias" id={m.id} label={m.nome} /></span>
        <h3>{m.nome}</h3>
        <p>{m.texto}</p>
        <dl>
          <div><dt>Velocidade</dt><dd>+{m.vel}%</dd></div>
          <div><dt>Nível</dt><dd className={hud.level < m.nv ? "bad" : ""}>{m.nv}</dd></div>
          {!tem && <div><dt>Preço</dt><dd className={hud.gold < m.ouro ? "bad" : ""}><Coins n={m.ouro} /></dd></div>}
        </dl>
        {tem ? (
          <div className="acoes">
            {m.id === usa ? <Btn main onClick={() => game.montaria()}>{q.montado === m.id ? "Descer" : "Montar"}</Btn> : <Btn main onClick={() => (sfx.click(), game.escolheMontaria(m.id))}>Montar nesta</Btn>}
          </div>
        ) : vende ? (
          <div className="acoes"><Btn main disabled={!!falta} onClick={() => (sfx.coin(), game.compraMontaria(m.id))}>Comprar</Btn>{falta && <small className="bad">{falta}</small>}</div>
        ) : <small className="dim">À venda com os tratadores de grifo, em toda cidade, e com Rui, em Tresvias.</small>}
      </article>
      <footer>
        <button className="pega" disabled={!sabe} aria-label="Arraste Chamar Montaria pra barra" onPointerDown={sabe ? start("s:montar", "livro") : undefined}><span className="pic"><Icon of="golpes" id="montar" />{tecla && <kbd>{tecla}</kbd>}</span></button>
        <p><b>Chamar Montaria</b>{!sabe ? "Você aprende no nível 10." : "Chama a escolhida e desce dela. Funciona também na tecla R."}</p>
        {sabe && <Btn small onClick={() => place("s:montar")}>{tecla ? "Trocar de tecla" : "Pôr no atalho"}</Btn>}
      </footer>
    </div>
  );
}

// ------------------------------------------------------------------ cartão com as ações do item
export function ItemCard({ game, hud, sel, close, place }: P & { sel: Drag; close: () => void; place: (ref: string) => void }) {
  const { it, from } = sel, t = tpl(it.tpl), can = !t.slot || meetsReq(it, game.ch.prim, hud.level, game.ch.d.cls);
  const [sure, setSure] = useState(false), [parte, setParte] = useState(false), par = !!emUso(game, it, from), rasga = from === "bag" && desmonta(it) && !hud.social.troca && (hud.talk?.service === "refino" || (!hud.talk && game.ch.count(MARTELO) > 0));
  const act = (f: () => void) => () => (f(), close());
  const up = sel.y > innerHeight * 0.5, worn = from !== "bag" && from !== "loot" && from !== "cofre", store = hud.talk?.service === "armazem";
  return (
    <div className="veil" onPointerDown={close}>
      <div className={`card fine${par ? " larga" : ""}`} style={{ left: Math.max(8, Math.min(sel.x - 130, innerWidth - (par ? 552 : 276))), ...(up ? { bottom: innerHeight - sel.y + 16, maxHeight: sel.y - 24 } : { top: sel.y + 16, maxHeight: innerHeight - sel.y - 24 }) }} onPointerDown={(e) => e.stopPropagation()}>
        <div className="card-corpo"><Comparada game={game} hud={hud} it={it} from={from} botao />{t.slot ? <OndeMelhorar game={game} hud={hud} it={it} /> : null}</div>
        <div className="row">
          {from === "loot" && <Btn main onClick={act(() => game.take(it.uid))}>Pegar</Btn>}
          {from === "cofre" && <Btn main onClick={act(() => game.withdraw(it.uid))}>Tirar</Btn>}
          {from === "bag" && store && <Btn main onClick={act(() => game.deposit(it.uid))}>Guardar</Btn>}
          {from === "bag" && hud.talk?.buys && <Btn main onClick={act(() => (sfx.coin(), game.sell(it.uid)))}>Vender</Btn>}
          {from === "bag" && !hud.talk?.buys && !store && t.bolsa && <Btn main onClick={act(() => game.use(it.uid))}>Abrir</Btn>}
          {from === "bag" && !hud.talk?.buys && !store && (t.slot || t.kind === "potion") && <Btn main disabled={!can} onClick={act(() => game.use(it.uid))}>{t.slot ? "Vestir" : t.banquete ? "Pôr a mesa" : t.comida || t.petisco ? "Comer" : t.tonico ? "Beber" : "Usar"}</Btn>}
          {from === "bag" && !hud.talk?.buys && t.kind === "potion" && <Btn onClick={act(() => place("i:" + t.id))}>Pôr no atalho</Btn>}
          {from === "bag" && !hud.talk?.buys && <Btn onClick={sure ? act(() => game.discard(it.uid)) : () => setSure(true)}>{sure ? "Largar mesmo?" : "Largar no chão"}</Btn>}
          {rasga && <Btn onClick={parte || !cuidado(it) ? act(() => game.desmancha([it.uid])) : () => setParte(true)}>{parte ? "Desmanchar mesmo?" : "Desmanchar"}</Btn>}
          {from !== "loot" && <Btn onClick={act(() => linkaItem(it))}>Mostrar na conversa</Btn>}
          {worn && from !== "weapon" && <Btn main onClick={act(() => game.unequip(from as EquipSlot))}>Tirar</Btn>}
        </div>
      </div>
    </div>
  );
}

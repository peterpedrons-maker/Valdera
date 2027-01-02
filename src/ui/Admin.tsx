import { precoCompra } from "@/sim/acoes";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { Game, Hud } from "@/game/Game";
import { AJ, type Valor } from "@/sim/data/aj";
import { CLASSES } from "@/sim/data/classes";
import { ITEM_TPL, iconOf } from "@/sim/data/items";
import { MONSTERS, feitio, monsterStats } from "@/sim/data/monsters";
import { NOME_MAPA, type Mapa } from "@/sim/data/passagens";
import { PEOPLE, QUESTS, cadeia, donoDe, type Quest } from "@/sim/data/people";
import { PATHS, SKILL } from "@/sim/data/skills";
import type { SpawnZone } from "@/sim/data/spots";
import { ZONAS } from "@/sim/data/lugares";
import { alvoDe } from "@/sim/data/objetivo";
import { VERSOES, doNivel, meio } from "@/sim/data/versoes";
import { DA_CLASSE, DA_FICHA, DA_HABILIDADE, DO_BICHO, DO_ITEM, GERAL, alvos, mudados, original, premioTxt, simples, vale as regra, type Campo, type Nova } from "@/sim/ajustes";
import { MAX_LEVEL, xpToNext } from "@/sim/progression";
import { STAT_NAMES } from "@/sim/stats";
import type { ClassId, StatKey } from "@/sim/types";
import { Btn, Face, Icon, rostoDe } from "./kit";

// MODO ADMIN (sim/ajustes.ts): a conta do dono vê e muda os números do jogo. Aqui só se mostra e se pede; quem confere, guarda e espalha é o servidor
type Aba = "bichos" | "habs" | "itens" | "missoes" | "gente" | "lugares" | "classes" | "niveis" | "geral" | "mudou";
const MENU: [string, [Aba, string][]][] = [["Mundo", [["missoes", "Missões"], ["bichos", "Inimigos"], ["lugares", "Lugares"], ["gente", "Moradores"]]], ["Personagem", [["classes", "Classes"], ["habs", "Habilidades"], ["itens", "Itens"], ["niveis", "Níveis"]]], ["Jogo", [["geral", "Geral"], ["mudou", "Mudanças"]]]];
type Vai = (aba: Aba, id?: string) => void; // abre uma aba já na coisa certa
const limpo = (v: number) => (Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 1000) / 1000), mostra = (v: number, un?: string) => limpo(un === "%" ? v * 100 : v).toLocaleString("pt-BR", { maximumFractionDigits: 3 });
const le = (t: string, un?: string) => { const q = t.trim().replace(/[%×s\s]/g, ""), n = Number(q.includes(",") ? q.replace(/\./g, "").replace(",", ".") : /^\d{1,3}(\.\d{3})+$/.test(q) ? q.replace(/\./g, "") : q); return q && Number.isFinite(n) ? (un === "%" ? n / 100 : n) : null; };
const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

type Pede = (k: string, v: Valor | null) => void;
// uma linha: o nome, o número (Enter ou clicar fora grava) e, se mudou, quanto era e o botão de voltar
function Linha({ nome, diz, un, vale, era, grava, volta }: { nome: string; diz?: string; un?: string; vale: number; era?: number; grava: (v: number) => void; volta?: () => void }) {
  const [t, setT] = useState<string | null>(null), manda = () => { if (t === null) return; const n = le(t, un); setT(null); if (n !== null && mostra(n, un) !== mostra(vale, un)) grava(n); };
  return (
    <label className={`aj${volta ? " mudou" : ""}`}>
      <span>{nome}{diz && <small>{diz}</small>}</span>
      {volta && era !== undefined && <s>{mostra(era, un)}</s>}
      <input inputMode="decimal" value={t ?? mostra(vale, un)} onFocus={(e) => e.target.select()} onChange={(e) => setT(e.target.value)} onBlur={manda} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") e.currentTarget.blur(); else if (e.key === "Escape") setT(null), e.currentTarget.blur(); }} />
      <i>{un ?? ""}</i>
      {volta ? <button type="button" aria-label={`Voltar ${nome} ao original`} title="Voltar ao original" onClick={volta}>↺</button> : <b />}
    </label>
  );
}
const Busca = ({ v, muda, diz }: { v: string; muda: (v: string) => void; diz: string }) => <input className="busca" type="search" placeholder={diz} aria-label={diz} value={v} onChange={(e) => muda(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />;
// escrito na tabela: mostra o valor de verdade, e o que era
const Direto = ({ k, c, pede, diz }: { k: string; c: Campo; pede: Pede; diz?: string }) => { const o = original(k); if (o === undefined) return null; return <Linha nome={c.nome} diz={diz} un={c.un} vale={(AJ[k] ?? o) as number} era={o as number} grava={(v) => pede(k, v)} volta={k in AJ ? () => pede(k, null) : undefined} />; };

// o que quase nunca se mexe fica guardado aqui; aberto sozinho quando tem algo mudado dentro
const Mais = ({ nome = "Mais opções", ks, children }: { nome?: string; ks: string[]; children: ReactNode }) => { const n = ks.filter((k) => k in AJ).length; return <details className="mais" open={n > 0 || undefined}><summary>{nome}</summary>{children}</details>; };
const Bloco = ({ t, children }: { t: string; children: ReactNode }) => <section className="bloco"><h5>{t}</h5>{children}</section>;

// um texto: grava ao sair do campo (ou Enter, quando é de uma linha só)
function Texto({ k, nome, pede, linhas = 1, diz }: { k: string; nome: string; pede: Pede; linhas?: number; diz?: string }) {
  const r = regra(k), o = original(k), v = String(AJ[k] ?? o ?? ""), [t, setT] = useState<string | null>(null), mudou = k in AJ;
  if (!r || !("letras" in r)) return null;
  const manda = () => { if (t === null) return; setT(null); if (t.trim() !== v) pede(k, t); };
  const p = { value: t ?? v, maxLength: r.letras, onChange: (e: { target: { value: string } }) => setT(e.target.value), onBlur: manda };
  return (
    <label className={`ajt${mudou ? " mudou" : ""}`}>
      <span>{nome}{diz && <small>{diz}</small>}{mudou && <button type="button" aria-label={`Voltar ${nome} ao original`} title={`Original: ${String(o)}`} onClick={(e) => (e.preventDefault(), setT(null), pede(k, null))}>↺</button>}</span>
      {linhas > 1 ? <textarea rows={linhas} {...p} onKeyDown={(e) => e.stopPropagation()} /> : <input {...p} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") e.currentTarget.blur(); }} />}
    </label>
  );
}
// procurar um item pelo nome e escolher
function AchaItem({ diz, pega }: { diz: string; pega: (id: string) => void }) {
  const [q, setQ] = useState(""), l = q.trim().length < 2 ? [] : Object.values(ITEM_TPL).filter((t) => !t.id.includes("prova") && semAcento(t.name).includes(semAcento(q))).sort((a, b) => a.level - b.level).slice(0, 8);
  return <div className="acha"><Busca v={q} muda={setQ} diz={diz} />{l.length > 0 && <ul>{l.map((t) => <li key={t.id}><button type="button" onClick={() => (pega(t.id), setQ(""))}><Icon of="itens" id={iconOf(t.id)} /><span>{t.name}<small>nível {t.level}</small></span></button></li>)}</ul>}</div>;
}
const nomeItemDe = (id: string) => (id.endsWith("*") ? `Peça da classe (${Object.values(ITEM_TPL).find((t) => t.id.startsWith(id.slice(0, -1)))?.name.split(" ")[0] ?? id})` : ITEM_TPL[id]?.name ?? id);
// prêmio em item: qual e quantos, ou nenhum
function Premio({ v, era, grava, volta }: { v: string; era?: string; grava: (v: string) => void; volta?: () => void }) {
  const [id, n] = v.split("|"), [q, setQ] = useState<string | null>(null);
  return (
    <div className={`ajt premio${volta ? " mudou" : ""}`}>
      <span>Item de prêmio{volta && <button type="button" aria-label="Voltar o prêmio ao original" title={`Original: ${era ? nomeItemDe(era.split("|")[0]) : "nenhum"}`} onClick={volta}>↺</button>}</span>
      {id ? <div className="um"><Icon of="itens" id={iconOf(id.endsWith("*") ? Object.values(ITEM_TPL).find((t) => t.id.startsWith(id.slice(0, -1)))!.id : id)} /><b>{nomeItemDe(id)}</b><input aria-label="Quantos" inputMode="numeric" value={q ?? n} onChange={(e) => setQ(e.target.value)} onBlur={() => { const k = Math.round(Number(q)); setQ(null); if (q !== null && k > 0 && String(k) !== n) grava(`${id}|${k}`); }} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") e.currentTarget.blur(); }} /><button type="button" onClick={() => grava("")}>Tirar</button></div> : <p className="dim">Nenhum.</p>}
      <AchaItem diz={id ? "Trocar por outro item" : "Procurar item"} pega={(k) => grava(`${k}|${id ? n : 1}`)} />
    </div>
  );
}
const ondeAlvo = (a: ReturnType<typeof alvos>[number]) => `${a.nome}, nível ${a.nv[0]}${a.nv[1] > a.nv[0] ? ` a ${a.nv[1]}` : ""} (${a.mapas.map((m) => NOME_MAPA[m]).join(", ")})${a.chefe ? ", chefe" : ""}`;
const EscolheAlvo = ({ v, muda }: { v: string; muda: (v: string) => void }) => { const l = useMemo(alvos, [Object.keys(AJ).length]), tem = l.some((a) => a.v === v); return <select value={v} aria-label="Quem se derrota" onChange={(e) => muda(e.target.value)}>{!tem && <option value={v}>{v ? MONSTERS[v.split("@")[0]]?.name ?? "Escolha" : "Escolha quem se derrota"}</option>}{l.map((a) => <option key={a.v} value={a.v}>{ondeAlvo(a)}</option>)}</select>; };

// quanto seria sem a mudança dele, sem o arredondamento da ficha: é em cima disto que se acha a proporção do número escrito
function exato(t: (typeof MONSTERS)[string], n: number, c: string, k: string) { const tinha = k in AJ, era = AJ[k]; AJ[k] = 1e6; const s = monsterStats(t, n), v = (c === "hp" ? s.hpMax : s[c as "atk"]) / 1e6; if (tinha) AJ[k] = era; else delete AJ[k]; return v; }
const CORPO: Record<string, string> = { magia: "Vive de magia: muita resistência, pouca armadura", mistico: "Corpo de magia: mais resistência que armadura", duro: "Corpo duro: muito mais armadura que resistência", comum: "Equilibrado" };
const RENDE = ["gold", "equip", "refine", "potHp"];
function Bichos({ pede, id0, vai }: { pede: Pede; id0?: string; vai: Vai }) {
  const [q, setQ] = useState(""), [f, setF] = useState<"todos" | "chefes" | "raros">("todos"), [id, setId] = useState(id0 && MONSTERS[id0] ? id0 : "aranha-mae"), [nv, setNv] = useState<number | null>(null);
  const l = useMemo(() => Object.values(MONSTERS).filter((t) => !t.ver && t.id !== "boneco-treino" && (f === "todos" || (f === "chefes" ? t.boss : t.rare)) && semAcento(t.name).includes(semAcento(q))).sort((a, b) => a.levels[0] - b.levels[0]), [q, f]);
  const t = MONSTERS[id], n = nv ?? t.levels[1], s = monsterStats(t, n), onde = Object.values(ZONAS).flat().filter((z) => z.spot && (z.mix ? z.mix.some(([i]) => i === id) : z.monster === id)).slice(0, 6);
  const linha = (c: Campo) => { const k = `m/${id}/${c.k}`, v = c.k === "hp" ? s.hpMax : s[c.k as "atk"], era = exato(t, n, c.k, k); return <Linha key={c.k} nome={c.nome} vale={v} era={era} grava={(x) => pede(k, x / Math.max(0.001, era))} volta={k in AJ ? () => pede(k, null) : undefined} />; }, FINO = ["acc", "eva"];
  return (
    <div className="adm">
      <div className="adm-lista">
        <Busca v={q} muda={setQ} diz="Procurar inimigo" />
        <nav>{(["todos", "chefes", "raros"] as const).map((k) => <button key={k} className={f === k ? "on" : ""} onClick={() => setF(k)}>{{ todos: "Todos", chefes: "Chefes", raros: "Raros" }[k]}</button>)}</nav>
        <ul>{l.slice(0, 150).map((m) => <li key={m.id}><button className={m.id === id ? "on" : ""} onClick={() => (setId(m.id), setNv(null))}><Face id={rostoDe(m)} /><span>{m.name}<small>{m.levels[0] === m.levels[1] ? `nível ${m.levels[0]}` : `nível ${m.levels[0]} a ${m.levels[1]}`}{m.boss ? " · chefe" : m.rare ? " · raro" : ""}</small></span></button></li>)}</ul>
      </div>
      <div className="adm-ficha">
        <h4>{t.name}</h4>
        <label className="nivel">No nível <b>{n}</b><input type="range" min={1} max={Math.max(MAX_LEVEL, t.levels[1])} value={n} onChange={(e) => setNv(+e.target.value)} /></label>
        <p className="dim">{CORPO[feitio(t)]}. Mudou num nível, os outros níveis dele acompanham na mesma proporção.</p>
        <Bloco t="Luta">{DO_BICHO.filter((c) => c.k !== "xp" && !FINO.includes(c.k)).map(linha)}</Bloco>
        <Bloco t="O que rende">{DO_BICHO.filter((c) => c.k === "xp").map(linha)}{DA_FICHA.filter((c) => RENDE.includes(c.k)).map((c) => <Direto key={c.k} k={`t/${id}/${c.k}`} c={c} pede={pede} />)}</Bloco>
        {onde.length > 0 && <Bloco t="Onde vive"><p className="idas">{onde.map((z) => <button key={z.spot!.id} type="button" onClick={() => vai("lugares", z.spot!.id)}>{z.spot!.name}</button>)}</p></Bloco>}
        <Bloco t="Nome"><Texto k={`t/${id}/name`} nome="Como ele se chama" pede={pede} />{(VERSOES[id] ?? []).map((q, i, l) => <Texto key={id + i} k={`v/${id}/${i}`} nome={q[0] < 99 ? `Do nível ${i ? l[i - 1][0] + 1 : t.levels[0]} ao ${q[0]}` : "Dali pra cima"} pede={pede} />)}</Bloco>
        <Mais nome="Ajuste fino da luta" ks={[...FINO.map((c) => `m/${id}/${c}`), ...DA_FICHA.filter((c) => !RENDE.includes(c.k)).map((c) => `t/${id}/${c.k}`)]}>{DO_BICHO.filter((c) => FINO.includes(c.k)).map(linha)}{DA_FICHA.filter((c) => !RENDE.includes(c.k)).map((c) => <Direto key={c.k} k={`t/${id}/${c.k}`} c={c} pede={pede} />)}</Mais>
      </div>
    </div>
  );
}
function Habs({ pede, cls0, id0 }: { pede: Pede; cls0: ClassId; id0?: string }) {
  const [cls, setCls] = useState<ClassId>((id0 && SKILL[id0]?.cls) || cls0), [q, setQ] = useState(""), l = useMemo(() => Object.values(SKILL).filter((s) => s.cls === cls && !s.velha && !s.soon && semAcento(s.name).includes(semAcento(q))).sort((a, b) => a.lv - b.lv), [cls, q]), [id, setId] = useState(id0 ?? ""), s = l.find((k) => k.id === id) ?? l[0];
  return (
    <div className="adm">
      <div className="adm-lista">
        <select aria-label="Classe" value={cls} onChange={(e) => setCls(e.target.value as ClassId)}>{(Object.keys(PATHS) as ClassId[]).map((c) => <option key={c} value={c}>{CLASSES[c].name}</option>)}</select>
        <Busca v={q} muda={setQ} diz="Procurar habilidade" />
        <ul>{l.map((k) => <li key={k.id}><button className={k === s ? "on" : ""} onClick={() => setId(k.id)}><Icon of="golpes" id={k.id} /><span>{k.name}<small>nível {k.lv}{k.kind === "passive" ? " · passiva" : ""}</small></span></button></li>)}</ul>
      </div>
      {s && <div className="adm-ficha">
        <h4>{s.name}</h4>
        <p className="dim">{s.desc.replace("{p}", "(dano)").replace("{v}", "(efeito)").replace("{x}", "(dano)").replace("{d}", "(dano aos poucos)")}</p>
        <Bloco t="Números">{DA_HABILIDADE.filter((c) => c.k !== "mp" || s.imp === undefined).map((c) => <Direto key={s.id + c.k} k={`h/${s.id}/${c.k}`} c={c.k.startsWith("val") && s.valName ? { ...c, nome: `${s.valName}, ${c.k === "val0" ? "no começo" : "no máximo"}` } : c} diz={c.k === "power" ? "no nível 1 dela; quase dobra até o 19" : undefined} pede={pede} />)}</Bloco>
        <Bloco t="Textos"><Texto key={s.id + "n"} k={`h/${s.id}/name`} nome="Nome" pede={pede} /><Texto key={s.id + "d"} k={`h/${s.id}/desc`} nome="Descrição" diz="deixe {p} e {v} onde o número aparece" linhas={3} pede={pede} /></Bloco>
      </div>}
    </div>
  );
}
const PEDE = ["for", "vit", "des", "int"];
const TIPOS: [string, string][] = [["weapon", "Armas"], ["armor", "Armaduras"], ["acc", "Acessórios"], ["potion", "Poções e comidas"], ["material", "Materiais"]];
function Itens({ pede, id0 }: { pede: Pede; id0?: string }) {
  const [tipo, setTipo] = useState<string>((id0 && ITEM_TPL[id0]?.kind) || "weapon"), [q, setQ] = useState(""), l = useMemo(() => Object.values(ITEM_TPL).filter((t) => t.kind === tipo && !t.id.includes("prova") && semAcento(t.name).includes(semAcento(q))).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)), [tipo, q]), [id, setId] = useState(id0 ?? ""), t = l.find((k) => k.id === id) ?? l[0];
  const base = t ? Object.keys(t.base ?? {}).map((k) => ({ k, nome: STAT_NAMES[k as StatKey] ?? k })) : [];
  return (
    <div className="adm">
      <div className="adm-lista">
        <select aria-label="Tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>{TIPOS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
        <Busca v={q} muda={setQ} diz="Procurar item" />
        <ul>{l.slice(0, 150).map((k) => <li key={k.id}><button className={k === t ? "on" : ""} onClick={() => setId(k.id)}><Icon of="itens" id={k.icon ?? k.id} /><span>{k.name}<small>nível {k.level}</small></span></button></li>)}</ul>
        {l.length > 150 && <p className="dim">Mostrando 150 de {l.length}. Escreva o nome pra achar os outros.</p>}
      </div>
      {t && <div className="adm-ficha">
        <h4>{t.name}</h4>
        <Bloco t="Números">{base.map((c) => <Direto key={t.id + c.k} k={`i/${t.id}/${c.k}`} c={c} pede={pede} />)}{DO_ITEM.filter((c) => !PEDE.includes(c.k)).map((c) => <Direto key={t.id + c.k} k={`i/${t.id}/${c.k}`} c={c} pede={pede} />)}</Bloco>
        {base.length > 0 && <p className="dim">São os números da peça sem aprimorar. Os modificadores sorteados não mudam.</p>}
        <Bloco t="Textos"><Texto key={t.id + "n"} k={`i/${t.id}/name`} nome="Nome" pede={pede} /><Texto key={t.id + "d"} k={`i/${t.id}/desc`} nome="Descrição" linhas={2} pede={pede} /></Bloco>
        {PEDE.some((c) => original(`i/${t.id}/${c}`) !== undefined) && <Mais key={t.id} nome="O que pede pra usar" ks={PEDE.map((c) => `i/${t.id}/${c}`)}>{DO_ITEM.filter((c) => PEDE.includes(c.k)).map((c) => <Direto key={t.id + c.k} k={`i/${t.id}/${c.k}`} c={c} pede={pede} />)}</Mais>}
      </div>}
    </div>
  );
}
// ------------------------------------------------------------------ missões: as do jogo mudam campo a campo; as criadas aqui são uma ficha só, que se grava inteira
const FALA = { ask: "Estou precisando de ajuda por aqui. Posso contar com você?", thanks: "Você ajudou muito. Aqui está o combinado." };
const VAZIA: Nova = { dono: "", title: "", alvo: "", n: 10, nv: 1, xp: 0, gold: 0, item: "", ask: "", wait: "", thanks: "" };
const Gente = ({ game, v, muda }: { game: Game; v: string; muda: (v: string) => void }) => <select aria-label="Quem dá a missão" value={v} onChange={(e) => muda(e.target.value)}><option value="">Escolha um morador</option>{pessoas(game).map((p) => <option key={p.id} value={p.id}>{p.nome}, {p.papel.toLowerCase()}</option>)}</select>;
const pessoas = (game: Game) => game.moradores.filter((n) => PEOPLE[n.id]).sort((a, b) => a.nome.localeCompare(b.nome));
const doNv = (xp: number, nv: number) => { const p = (xp / xpToNext(Math.min(nv, MAX_LEVEL - 1))) * 100; return `${p.toLocaleString("pt-BR", { maximumFractionDigits: p < 10 ? 1 : 0 })}% do nível ${nv}`; };
// quanto as missões do jogo desse nível costumam pagar: a do meio entre as sete de nível mais perto
function costuma(nv: number) { const l = QUESTS.filter((q) => !q.nova && !q.dia && simples(q)).sort((a, b) => Math.abs(a.nv - nv) - Math.abs(b.nv - nv)).slice(0, 7), meioDe = (f: (q: Quest) => number) => l.map(f).sort((a, b) => a - b)[3]; return { xp: Math.round(meioDe((q) => q.xp / xpToNext(Math.min(q.nv, MAX_LEVEL - 1))) * xpToNext(Math.min(nv, MAX_LEVEL - 1))), gold: Math.round(meioDe((q) => q.gold)) }; }
// a missão em uma frase, como o jogador vai entender
const Frase = ({ quem, faz, xp, gold, item }: { quem: string; faz: string; xp: number; gold: number; item?: [string, number] }) => <p className="frase"><b>{quem}</b> pede: {faz}. Paga <b>{xp.toLocaleString("pt-BR")}</b> de XP, <b>{gold.toLocaleString("pt-BR")}</b> de ouro{item ? <> e <b>{item[1]} × {nomeItemDe(item[0])}</b></> : ""}.</p>;
function FichaNova({ game, ch, pede, apaga, dono0 = "" }: { game: Game; ch: string; pede: Pede; apaga?: () => void; dono0?: string }) {
  const gravada = AJ[`n/${ch}`] as string | undefined, [o, setO] = useState<Nova>(() => ({ ...VAZIA, dono: dono0, ...(gravada ? (JSON.parse(gravada) as Nova) : {}) })), [certo, setCerto] = useState(false), [mexeu, setMexeu] = useState(!!gravada), poe = (q: Partial<Nova>) => setO({ ...o, ...q });
  const num = (k: "n" | "nv" | "xp" | "gold", nome: string, diz?: string) => <Linha key={k} nome={nome} diz={diz} vale={o[k]} grava={(v) => ((k === "xp" || k === "gold") && setMexeu(true), poe({ [k]: Math.round(v), ...(k === "nv" && !mexeu ? costuma(Math.max(1, Math.min(MAX_LEVEL, Math.round(v)))) : {}) }))} />;
  const txt = (k: "title" | "ask" | "wait" | "thanks", nome: string, l: number, max: number, vazio: string) => <label className="ajt"><span>{nome}</span>{l > 1 ? <textarea rows={l} maxLength={max} placeholder={vazio} value={o[k]} onChange={(e) => poe({ [k]: e.target.value })} onKeyDown={(e) => e.stopPropagation()} /> : <input maxLength={max} placeholder={vazio} value={o[k]} onChange={(e) => poe({ [k]: e.target.value })} onKeyDown={(e) => e.stopPropagation()} />}</label>;
  const a = alvos().find((q) => q.v === o.alvo), quem = pessoasNome.get(o.dono), nome = a ? `Caçada: ${a.nome}` : "", falta = !o.dono ? "Escolha quem dá a missão." : !a ? "Escolha quem se derrota." : "";
  const [id, n] = o.item.split("|");
  return (
    <div className="adm-ficha">
      <h4>{gravada ? o.title : "Missão nova"}</h4>
      {falta ? <p className="frase">{falta} O resto já vem preenchido, e você muda o que quiser.</p> : <Frase quem={quem ?? ""} faz={`derrotar ${o.n} × ${a!.nome}`} xp={o.xp} gold={o.gold} item={id ? [id, Number(n)] : undefined} />}
      <Bloco t="O que fazer">
        <label className="ajt"><span>Quem dá</span><Gente game={game} v={o.dono} muda={(dono) => poe({ dono })} /></label>
        <label className="ajt"><span>Quem se derrota</span><EscolheAlvo v={o.alvo} muda={(alvo) => { const q = alvos().find((e) => e.v === alvo), nv = q ? Math.min(MAX_LEVEL, q.nv[0]) : o.nv; poe({ alvo, nv, ...(q?.chefe ? { n: 1 } : o.n === 1 ? { n: 10 } : {}), ...(mexeu ? {} : costuma(nv)) }); }} /></label>
        {num("n", "Quantos")}{num("nv", "A partir de que nível")}
      </Bloco>
      <Bloco t="Prêmio">{num("xp", "XP", o.xp ? doNv(o.xp, o.nv) : undefined)}{num("gold", "Ouro")}<Premio v={o.item} grava={(item) => poe({ item })} /></Bloco>
      <Bloco t="Textos">{txt("title", "Nome da missão", 1, 60, nome || "Nome da missão")}{txt("ask", "Ao pedir", 3, 400, FALA.ask)}{txt("wait", "Enquanto não terminou", 2, 200, "Pode ficar vazio")}{txt("thanks", "Ao agradecer", 2, 400, FALA.thanks)}</Bloco>
      <p className="dim">Aparece pra quem já terminou as outras missões dessa pessoa.</p>
      <div className="row grava">{certo ? <><Btn main onClick={() => apaga!()}>Apagar mesmo</Btn><Btn onClick={() => setCerto(false)}>Não apagar</Btn></> : <><Btn main disabled={!!falta} onClick={() => { const c = { ...o, title: o.title.trim() || nome.slice(0, 60), ask: o.ask.trim() || FALA.ask, thanks: o.thanks.trim() || FALA.thanks }; setO(c), pede(`n/${ch}`, JSON.stringify(c)); }}>{gravada ? "Gravar mudanças" : "Criar missão"}</Btn>{gravada && <Btn onClick={() => setCerto(true)}>Apagar</Btn>}</>}</div>
    </div>
  );
}
// `id0`: a missão a abrir, ou "nova:<morador>" pra começar uma com ele
function Missoes({ game, pede, id0 }: { game: Game; pede: Pede; id0?: string }) {
  const dono0 = id0?.startsWith("nova:") ? id0.slice(5) : "", [b, setB] = useState(""), [f, setF] = useState<"todas" | "dia" | "novas">("todas"), [id, setId] = useState(dono0 ? QUESTS[0].id : id0 ?? QUESTS[0].id), [nova, setNova] = useState<string | null>(dono0 ? Date.now().toString(36) : null), nomes = useMemo(() => new Map(pessoas(game).map((p) => [p.id, p.nome])), [game]);
  const l = QUESTS.filter((q) => (f === "todas" ? true : f === "dia" ? q.dia : q.nova) && semAcento(`${q.title} ${nomes.get(donoDe(q)) ?? ""}`).includes(semAcento(b))).sort((a, c) => a.nv - c.nv), q = QUESTS.find((e) => e.id === id) ?? QUESTS[0], ch = nova ?? (q.nova ? q.id.slice(4) : null);
  // acabou de gravar a nova: ela passa a ser a escolhida
  useEffect(() => { if (nova && `n/${nova}` in AJ) setId(`adm-${nova}`), setNova(null); });
  return (
    <div className="adm">
      <div className="adm-lista">
        <Btn main onClick={() => setNova(Date.now().toString(36))}>Criar missão nova</Btn>
        <Busca v={b} muda={setB} diz="Procurar missão ou morador" />
        <nav>{(["todas", "dia", "novas"] as const).map((k) => <button key={k} className={f === k ? "on" : ""} onClick={() => setF(k)}>{{ todas: "Todas", dia: "Do dia", novas: "Criadas" }[k]}</button>)}</nav>
        <ul>{l.slice(0, 200).map((e) => <li key={e.id}><button className={!nova && e.id === q.id ? "on" : ""} onClick={() => (setNova(null), setId(e.id))}><span>{e.title}<small>nível {e.nv}, {nomes.get(donoDe(e)) ?? "sem dono"}{e.dia ? ", do dia" : ""}{e.off ? ", desligada" : ""}</small></span></button></li>)}</ul>
        {!l.length && <p className="dim">{f === "novas" ? "Nenhuma missão criada ainda." : "Nada com esse nome."}</p>}
      </div>
      {ch ? <FichaNova key={ch} game={game} ch={ch} pede={pede} dono0={dono0} apaga={() => (pede(`n/${ch}`, null), setId(QUESTS[0].id))} /> : <DaMissao key={q.id} q={q} dono={nomes.get(donoDe(q)) ?? ""} pede={pede} />}
    </div>
  );
}
const NUM = (k: string, nome: string): Campo => ({ k, nome });
function DaMissao({ q, dono, pede }: { q: Quest; dono: string; pede: Pede }) {
  const k = (c: string) => `q/${q.id}/${c}`, volta = (c: string) => (k(c) in AJ ? () => pede(k(c), null) : undefined), item = (c: string, v: string) => <Premio key={c} v={v} era={original(k(c)) as string} grava={(x) => pede(k(c), x)} volta={volta(c)} />;
  const faz = q.faz ? q.faz.txt.toLowerCase() : simples(q) ? `derrotar ${q.n} × ${alvoDe(q)}` : "";
  return (
    <div className="adm-ficha">
      <h4>{q.title}</h4>
      {faz ? <Frase quem={dono} faz={faz} xp={q.xp} gold={q.gold} item={q.item} /> : <p className="frase"><b>{dono}</b> dá esta missão. {q.partes ? "É de uma masmorra inteira, e cada chefe tem o prêmio dele." : "Ela tem etapas."}</p>}
      <label className="liga"><input type="checkbox" checked={!q.off} onChange={() => pede(k("off"), q.off ? 0 : 1)} /><span>Ligada<small>Desligada, ninguém mais recebe. Quem já pegou termina normalmente.</small></span></label>
      <Bloco t="O que fazer">
        {simples(q) && <label className={`ajt${k("alvo") in AJ ? " mudou" : ""}`}><span>Quem se derrota{volta("alvo") && <button type="button" aria-label="Voltar o alvo ao original" onClick={(e) => (e.preventDefault(), pede(k("alvo"), null))}>↺</button>}</span><EscolheAlvo v={`${q.monster}@${q.ver ?? 0}`} muda={(v) => pede(k("alvo"), v)} /></label>}
        {!q.partes && !q.passos && <Direto k={k("n")} c={NUM("n", "Quantos")} pede={pede} />}
        <Direto k={k("nv")} c={NUM("nv", "A partir de que nível")} pede={pede} />
      </Bloco>
      {q.partes ? q.partes.map((p, i) => <Bloco key={p.id} t={`Prêmio: ${MONSTERS[p.monster].name}`}><Direto k={k(`xp-${i}`)} c={NUM("xp", "XP")} diz={doNv(p.xp, q.nv)} pede={pede} /><Direto k={k(`gold-${i}`)} c={NUM("gold", "Ouro")} pede={pede} />{item(`item-${i}`, premioTxt(p.item))}</Bloco>)
        : <Bloco t="Prêmio"><Direto k={k("xp")} c={NUM("xp", "XP")} diz={doNv(q.xp, q.nv)} pede={pede} /><Direto k={k("gold")} c={NUM("gold", "Ouro")} pede={pede} />{item("item", premioTxt(q.item))}</Bloco>}
      <Bloco t="Textos"><Texto k={k("title")} nome="Nome da missão" pede={pede} /><Texto k={k("ask")} nome="Ao pedir" linhas={3} pede={pede} /><Texto k={k("wait")} nome="Enquanto não terminou" linhas={2} pede={pede} /><Texto k={k("thanks")} nome="Ao agradecer" linhas={2} pede={pede} />
        {q.passos?.map((p, i) => <Texto key={p.id} k={k(`diz-${i}`)} nome={`Etapa ${i + 1}`} linhas={2} pede={pede} />)}</Bloco>
    </div>
  );
}
// ------------------------------------------------------------------ moradores: o que dizem e o que vendem
function Moradores({ game, pede, id0, vai }: { game: Game; pede: Pede; id0?: string; vai: Vai }) {
  const todos = pessoas(game), [b, setB] = useState(""), [f, setF] = useState<"todos" | "lojas">("todos"), vende = (id: string) => `p/${id}/sells` in AJ || !!PEOPLE[id].sells?.length, l = todos.filter((p) => (f === "todos" || vende(p.id)) && semAcento(`${p.nome} ${p.papel}`).includes(semAcento(b))), [id, setId] = useState(id0 ?? todos[0]?.id ?? ""), p = todos.find((e) => e.id === id) ?? todos[0]; if (!p) return null;
  const k = `p/${p.id}/sells`, tem = PEOPLE[p.id].sells ?? [], era = k in AJ;
  return (
    <div className="adm">
      <div className="adm-lista">
        <Busca v={b} muda={setB} diz="Procurar morador" />
        <nav className="dois">{(["todos", "lojas"] as const).map((q) => <button key={q} className={f === q ? "on" : ""} onClick={() => setF(q)}>{{ todos: "Todos", lojas: "Lojas" }[q]}</button>)}</nav>
        <ul>{l.map((q) => <li key={q.id}><button className={q.id === p.id ? "on" : ""} onClick={() => setId(q.id)}><Face id={q.id} /><span>{q.nome}<small>{q.papel}</small></span></button></li>)}</ul>
      </div>
      <div className="adm-ficha" key={p.id}>
        <h4>{p.nome}</h4>
        <p className="dim">{p.papel}</p>
        <Bloco t="Missões"><p className="idas">{cadeia(PEOPLE[p.id]).map((q) => <button key={q.id} type="button" onClick={() => vai("missoes", q.id)}>{q.title}</button>)}<button type="button" className="mais1" onClick={() => vai("missoes", `nova:${p.id}`)}>+ Criar missão</button></p></Bloco>
        <Bloco t="O que diz"><Texto k={`p/${p.id}/hello`} nome="Ao chegar" linhas={2} pede={pede} /><Texto k={`p/${p.id}/fim`} nome="Depois da última missão" linhas={2} pede={pede} /></Bloco>
        {vende(p.id) && <Bloco t="Loja">
          <Direto k={`p/${p.id}/preco`} c={{ k: "preco", nome: "Preço desta loja", un: "%" }} diz="100% é o normal" pede={pede} />
          <div className={`ajt${era ? " mudou" : ""}`}><span>O que vende<small>clique no item pra mudar o preço dele</small>{era && <button type="button" aria-label="Voltar a loja ao original" onClick={() => pede(k, null)}>↺</button>}</span>
            <ul className="postas">{tem.map((i) => <li key={i}><button type="button" className="nome" onClick={() => vai("itens", i)}><Icon of="itens" id={iconOf(i)} /><span>{ITEM_TPL[i].name}<small>{precoCompra(i, p.id).toLocaleString("pt-BR")} de ouro</small></span></button><button type="button" aria-label={`Tirar ${ITEM_TPL[i].name}`} onClick={() => pede(k, tem.filter((q) => q !== i).join(","))}>×</button></li>)}</ul>
            <AchaItem diz="Pôr outro item à venda" pega={(i) => pede(k, [...tem, i].join(","))} />
          </div></Bloco>}
      </div>
    </div>
  );
}
// ------------------------------------------------------------------ lugares de caça: quem mora, de que nível, e em quanto tempo volta
function Lugares({ pede, aqui, eu, id0, vai }: { pede: Pede; aqui: Mapa; eu: { x: number; z: number }; id0?: string; vai: Vai }) {
  const perto = () => ZONAS[aqui].filter((z) => z.spot).sort((a, c) => Math.hypot(a.x - eu.x, a.z - eu.z) - Math.hypot(c.x - eu.x, c.z - eu.z))[0]?.spot!.id ?? "";
  const [m, setM] = useState<Mapa>(() => (Object.keys(ZONAS) as Mapa[]).find((q) => ZONAS[q].some((z) => z.spot?.id === id0)) ?? aqui), [b, setB] = useState(""), todos = ZONAS[m].filter((z) => z.spot), nome = (z: SpawnZone) => z.spot!.name, l = todos.filter((z) => semAcento(nome(z)).includes(semAcento(b))).sort((a, c) => a.levels[0] - c.levels[0]), [id, setId] = useState(() => id0 ?? perto()), z = todos.find((q) => q.spot!.id === id) ?? l[0] ?? todos[0], k = (c: string) => `z/${z.spot!.id}/${c}`, mix = z.mix ?? [[z.monster, z.groupSize[1]] as [string, number]];
  const grava = (q: [string, number][]) => pede(k("quem"), q.map(([i, n]) => `${i}*${n}`).join(",")), bichos = useMemo(() => Object.values(MONSTERS).filter((t) => !t.ver && !t.boss && !t.rare && t.id !== "boneco-treino").sort((a, c) => a.name.localeCompare(c.name)), []);
  return (
    <div className="adm">
      <div className="adm-lista">
        <select aria-label="Mapa" value={m} onChange={(e) => (setM(e.target.value as Mapa), setId(""))}>{(Object.keys(ZONAS) as Mapa[]).map((q) => <option key={q} value={q}>{NOME_MAPA[q]}</option>)}</select>
        <Busca v={b} muda={setB} diz="Procurar lugar" />
        <ul>{l.map((q) => <li key={q.spot!.id}><button className={q === z ? "on" : ""} onClick={() => setId(q.spot!.id)}><span>{nome(q)}<small>nível {q.levels[0]} a {q.levels[1]}{q.feroz ? ", feroz" : ""}</small></span></button></li>)}</ul>
      </div>
      <div className="adm-ficha" key={z.spot!.id}>
        <h4>{nome(z)}</h4>
        <p className="dim">{z.feroz ? "Um inimigo só, forte e isolado." : `${z.groups} bandos.`} Vale pra quem nascer daqui pra frente.</p>
        <Direto k={k("nv0")} c={NUM("nv0", "Do nível")} pede={pede} /><Direto k={k("nv1")} c={NUM("nv1", "Até o nível")} pede={pede} /><Direto k={k("respawn")} c={{ k: "respawn", nome: "Volta depois de", un: "s" }} pede={pede} />
        {!z.feroz && <div className={`ajt${k("quem") in AJ ? " mudou" : ""}`}><span>Quem vem em cada bando<small>até 8 ao todo</small>{k("quem") in AJ && <button type="button" aria-label="Voltar o bando ao original" onClick={() => pede(k("quem"), null)}>↺</button>}</span>
          <ul className="postas">{mix.map(([i, n], x) => <li key={i + x}><button type="button" className="nome" onClick={() => vai("bichos", i)}><Face id={rostoDe(doNivel(i, meio(z)))} /><span>{doNivel(i, meio(z)).name}</span></button><div className="quantos"><button type="button" aria-label="Menos" disabled={n <= 1} onClick={() => grava(mix.map((q, y) => (y === x ? [i, n - 1] : q)))}>−</button><b>{n}</b><button type="button" aria-label="Mais" onClick={() => grava(mix.map((q, y) => (y === x ? [i, n + 1] : q)))}>+</button></div><button type="button" aria-label={`Tirar ${MONSTERS[i].name}`} disabled={mix.length < 2} onClick={() => grava(mix.filter((_, y) => y !== x))}>×</button></li>)}</ul>
          <select aria-label="Pôr outro inimigo" value="" onChange={(e) => e.target.value && grava([...mix, [e.target.value, 1]])}><option value="">Pôr outro inimigo</option>{bichos.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>}
      </div>
    </div>
  );
}
const Classes = ({ pede }: { pede: Pede }) => <div className="adm-l classes">{(Object.keys(PATHS) as ClassId[]).map((c) => <section key={c}><h4>{CLASSES[c].name}</h4>{DA_CLASSE.map((q) => { const k = `c/${c}/${q.k}`; return <Linha key={k} nome={q.nome} un="%" vale={Number(AJ[k] ?? 1)} era={1} grava={(v) => pede(k, v)} volta={k in AJ ? () => pede(k, null) : undefined} />; })}</section>)}</div>;
function Niveis({ pede }: { pede: Pede }) {
  return (
    <div className="adm-l"><p className="dim">Quanta XP se junta pra sair de cada nível. Ao lado, quantos inimigos comuns do mesmo nível isso dá.</p>
      <div className="niveis">{Array.from({ length: MAX_LEVEL - 1 }, (_, i) => i + 1).map((n) => { const k = `x/${n}`, v = xpToNext(n), por = monsterStats({ ...MONSTERS.goblin, id: "regua", xp: 1, hp: 0.1, def: 0.1 }, n).xp; return <Linha key={n} nome={`${n} → ${n + 1}`} diz={`${Math.round(v / Math.max(1, por)).toLocaleString("pt-BR")} inimigos`} vale={v} grava={(x) => pede(k, x)} volta={k in AJ ? () => pede(k, null) : undefined} />; })}</div>
    </div>
  );
}
const Geral = ({ pede }: { pede: Pede }) => <div className="adm-l"><p className="dim">Valem pro jogo inteiro. 1 é o normal, 2 é o dobro, 0,5 é a metade.</p>{GERAL.map((g) => { const k = `g/${g.k}`; return <Linha key={k} nome={g.nome} diz={g.diz} un={g.un} vale={Number(AJ[k] ?? g.sem)} era={g.sem} grava={(v) => pede(k, v)} volta={k in AJ ? () => pede(k, null) : undefined} />; })}</div>;

// "m/lobo/atk" → de quem é, qual número, e se é proporção
const NOME_C: Record<string, string> = { title: "Nome", ask: "Pedido", wait: "Enquanto não termina", thanks: "Agradecimento", diz: "Fala da etapa", item: "Prêmio", alvo: "Quem se derrota", n: "Quantos", nv: "Nível", xp: "XP", gold: "Ouro", off: "Desligada", hello: "O que diz", fim: "O que diz no fim", sells: "O que vende", preco: "Preço da loja", name: "Nome", desc: "Descrição", respawn: "Tempo pra voltar", nv0: "Nível menor", nv1: "Nível maior", quem: "Quem vem no bando" };
function diz(k: string): { de: string; nome: string; un?: string; era: Valor } {
  const [a, id, c] = k.split("/"), campo = (l: Campo[]) => l.find((q) => q.k === c);
  if (a === "n") return { de: QUESTS.find((q) => q.id === `adm-${id}`)?.title ?? "Missão", nome: "Missão criada", era: "" };
  if (a === "q") return { de: QUESTS.find((q) => q.id === id)?.title ?? id, nome: NOME_C[c.split("-")[0]], era: original(k) ?? "" };
  if (a === "p") return { de: pessoasNome.get(id) ?? id, nome: NOME_C[c], un: c === "preco" ? "%" : undefined, era: original(k) ?? "" };
  if (a === "z") return { de: Object.values(ZONAS).flat().find((z) => z.spot?.id === id)?.spot!.name ?? id, nome: NOME_C[c], era: original(k) ?? "" };
  if (a === "v") return { de: MONSTERS[id].name, nome: `Nome da ${+c + 1}ª versão`, era: original(k) ?? "" };
  if (c === "name" || c === "desc") return { de: (a === "h" ? SKILL[id] : a === "i" ? ITEM_TPL[id] : MONSTERS[id]).name, nome: NOME_C[c], era: original(k) ?? "" };
  if (a === "g") { const g = GERAL.find((q) => q.k === id)!; return { de: "Jogo inteiro", nome: g.nome, un: g.un, era: g.sem }; }
  if (a === "x") return { de: "Níveis", nome: `XP do ${id} pro ${+id + 1}`, era: NaN };
  if (a === "c") return { de: CLASSES[id as ClassId].name, nome: campo(DA_CLASSE)!.nome, un: "%", era: 1 };
  if (a === "m") return { de: MONSTERS[id].name, nome: campo(DO_BICHO)!.nome, un: "%", era: 1 };
  const d = { de: a === "h" ? SKILL[id].name : a === "i" ? ITEM_TPL[id].name : MONSTERS[id].name, era: original(k) ?? NaN }, q = campo(a === "h" ? DA_HABILIDADE : a === "i" ? DO_ITEM : DA_FICHA);
  return { ...d, nome: q?.nome ?? STAT_NAMES[c as StatKey] ?? c, un: q?.un };
}
const pessoasNome = new Map<string, string>(); // preenchido ao abrir: o nome de cada morador vem do mundo
// na lista de mudanças: número como número, texto curto entre o que era e o que ficou
const conta = (v: Valor, un?: string) => (typeof v === "number" ? (Number.isFinite(v) ? mostra(v, un) + (un === "%" ? "%" : "") : "") : v.startsWith("{") ? "" : v.length > 60 ? `${v.slice(0, 57)}…` : v);
// cada mudança sabe onde ela mora: clicar no nome leva até lá
const casa = (k: string): [Aba, string?] => { const [a, id] = k.split("/"); return a === "n" ? ["missoes", `adm-${id}`] : a === "q" ? ["missoes", id] : a === "p" ? ["gente", id] : a === "z" ? ["lugares", id] : a === "h" ? ["habs", id] : a === "i" ? ["itens", id] : a === "c" ? ["classes"] : a === "x" ? ["niveis"] : a === "g" ? ["geral"] : ["bichos", id]; };
function Mudou({ pede, tudo, vai }: { pede: Pede; tudo: () => void; vai: Vai }) {
  const [certeza, setCerteza] = useState(false), l = Object.entries(mudados()).map(([k, v]) => ({ k, v, ...diz(k) })).sort((a, b) => a.de.localeCompare(b.de));
  if (!l.length) return <p className="dim">Nada mudado: o jogo está com os números originais.</p>;
  return (
    <div className="adm-l">
      <ul className="mudou">{l.map((q) => <li key={q.k}><b><button type="button" onClick={() => vai(...casa(q.k))}>{q.de}</button></b><span>{q.nome}</span><s>{conta(q.era, q.un)}</s><em>{conta(q.v, q.un)}</em><button aria-label={`Voltar ${q.nome} de ${q.de}`} title="Voltar ao original" onClick={() => pede(q.k, null)}>↺</button></li>)}</ul>
      <div className="row">{certeza ? <><Btn main onClick={() => (tudo(), setCerteza(false))}>Sim, voltar os {l.length}</Btn><Btn onClick={() => setCerteza(false)}>Deixar como está</Btn></> : <Btn onClick={() => setCerteza(true)}>Voltar tudo ao original</Btn>}</div>
    </div>
  );
}
// A BUSCA DE CIMA: acha qualquer coisa do jogo pelo nome e abre direto na ficha dela
type Achado = { aba: Aba; id: string; nome: string; diz: string; icone?: ReactNode };
function acha(game: Game, q: string): [string, Achado[]][] {
  const t = semAcento(q.trim()), tem = (n: string) => semAcento(n).includes(t), melhor = (a: Achado, b: Achado) => +!semAcento(a.nome).startsWith(t) - +!semAcento(b.nome).startsWith(t) || a.nome.localeCompare(b.nome);
  const l: [string, Achado[]][] = [
    ["Missões", QUESTS.filter((e) => tem(e.title)).map((e) => ({ aba: "missoes", id: e.id, nome: e.title, diz: `nível ${e.nv}, ${pessoasNome.get(donoDe(e)) ?? "sem dono"}${e.dia ? ", do dia" : ""}` }))],
    ["Inimigos", Object.values(MONSTERS).filter((e) => !e.ver && e.id !== "boneco-treino" && (tem(e.name) || (VERSOES[e.id] ?? []).some((v) => tem(v[1])))).map((e) => ({ aba: "bichos", id: e.id, nome: e.name, diz: `nível ${e.levels[0]}${e.boss ? ", chefe" : ""}`, icone: <Face id={rostoDe(e)} /> }))],
    ["Lugares", (Object.keys(ZONAS) as Mapa[]).flatMap((m) => ZONAS[m].filter((z) => z.spot && tem(z.spot.name)).map((z): Achado => ({ aba: "lugares", id: z.spot!.id, nome: z.spot!.name, diz: `${NOME_MAPA[m]}, nível ${z.levels[0]} a ${z.levels[1]}` })))],
    ["Moradores", pessoas(game).filter((p) => tem(p.nome) || tem(p.papel)).map((p) => ({ aba: "gente", id: p.id, nome: p.nome, diz: p.papel, icone: <Face id={p.id} /> }))],
    ["Habilidades", Object.values(SKILL).filter((e) => e.cls && !e.velha && !e.soon && tem(e.name)).map((e) => ({ aba: "habs", id: e.id, nome: e.name, diz: CLASSES[e.cls!].name, icone: <Icon of="golpes" id={e.id} /> }))],
    ["Itens", Object.values(ITEM_TPL).filter((e) => !e.id.includes("prova") && tem(e.name)).map((e) => ({ aba: "itens", id: e.id, nome: e.name, diz: `nível ${e.level}`, icone: <Icon of="itens" id={iconOf(e.id)} /> }))],
    ["Geral", GERAL.filter((g) => tem(g.nome)).map((g) => ({ aba: "geral", id: "", nome: g.nome, diz: "jogo inteiro" }))],
  ];
  return l.filter(([, r]) => r.length).map(([n, r]) => [n, r.sort(melhor).slice(0, 6)]);
}
export function Admin({ game, hud }: { game: Game; hud: Hud }) {
  for (const p of game.moradores) pessoasNome.set(p.id, p.nome);
  // abre no que está na frente da pessoa: o inimigo escolhido, se tiver um
  const alvo = game.world.target?.sim.tpl.id, [ir, setIr] = useState<{ aba: Aba; id?: string; n: number }>(() => (alvo && MONSTERS[alvo] && alvo !== "boneco-treino" ? { aba: "bichos", id: alvo, n: 0 } : { aba: "missoes", n: 0 })), { aba, id } = ir;
  const [q, setQ] = useState(""), [erro, setErro] = useState(""), [ok, setOk] = useState(""), [antes, setAntes] = useState<[string, Valor | null][]>([]), n = Object.keys(AJ).length;
  useEffect(() => { document.querySelector(".adm-lista ul .on")?.scrollIntoView({ block: "center" }); }, [ir.n]); // a lista abre no escolhido
  const vai: Vai = (aba, id) => (setQ(""), setIr((o) => ({ aba, id, n: o.n + 1 })));
  const manda = (k: string, v: Valor | null, bom: () => void) => (setErro(""), game.admin(k, v, (r) => (r.ok ? bom() : (setOk(""), setErro(r.reason || "Só a conta do dono pode mudar.")))));
  const pede: Pede = (k, v) => { const era = AJ[k] ?? null; manda(k, v, () => (setOk("Gravado. Já vale pra todo mundo."), setAntes((l) => (k === "tudo" ? [] : [...l.slice(-49), [k, era]])))); };
  const desfaz = () => { const u = antes[antes.length - 1]; if (u) manda(u[0], u[1], () => (setOk("Desfeito."), setAntes((l) => l.slice(0, -1)))); };
  const r = q.trim().length > 1 ? acha(game, q) : null, c = { pede, id0: id, vai };
  return (
    <div className="adm-tudo">
      <div className="adm-topo"><Busca v={q} muda={setQ} diz="Procurar no jogo inteiro: lobo, poção, Tobias" /><Btn small disabled={!antes.length} onClick={desfaz}>Desfazer</Btn></div>
      <nav className="adm-menu" aria-label="O que mudar">{MENU.map(([t, l]) => <section key={t}><h5>{t}</h5>{l.map(([k, nome]) => <button key={k} className={aba === k && !r ? "on" : ""} aria-pressed={aba === k && !r} onClick={() => vai(k)}>{nome}{k === "mudou" && n > 0 && <b>{n}</b>}</button>)}</section>)}</nav>
      <div className="adm-onde" key={r ? "busca" : ir.n}>
        {r ? <div className="adm-l achados">{r.length ? r.map(([t, l]) => <Bloco key={t} t={t}><ul>{l.map((e) => <li key={e.aba + e.id + e.nome}><button type="button" onClick={() => vai(e.aba, e.id || undefined)}>{e.icone}<span>{e.nome}<small>{e.diz}</small></span></button></li>)}</ul></Bloco>) : <p className="dim">Nada com esse nome.</p>}</div>
          : aba === "bichos" ? <Bichos {...c} /> : aba === "habs" ? <Habs {...c} cls0={game.ch.d.cls} /> : aba === "itens" ? <Itens {...c} /> : aba === "missoes" ? <Missoes game={game} {...c} /> : aba === "gente" ? <Moradores game={game} {...c} /> : aba === "lugares" ? <Lugares {...c} aqui={hud.mapa} eu={game.world.me} /> : aba === "classes" ? <Classes pede={pede} /> : aba === "niveis" ? <Niveis pede={pede} /> : aba === "geral" ? <Geral pede={pede} /> : <Mudou {...c} tudo={() => pede("tudo", null)} />}
      </div>
      <p className={`adm-diz${erro ? " erro" : ""}`} role="status">{erro || ok || "Cada mudança grava sozinha quando você sai do campo. ↺ volta ao original."}</p>
    </div>
  );
}

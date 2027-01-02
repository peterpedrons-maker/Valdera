import { useMemo, useState } from "react";
import type { Game, Hud } from "@/game/Game";
import { AJ } from "@/sim/data/aj";
import { CLASSES } from "@/sim/data/classes";
import { ITEM_TPL } from "@/sim/data/items";
import { MONSTERS, feitio, monsterStats } from "@/sim/data/monsters";
import { PATHS, SKILL } from "@/sim/data/skills";
import { DA_CLASSE, DA_FICHA, DA_HABILIDADE, DO_BICHO, DO_ITEM, GERAL, mudados, original, type Campo } from "@/sim/ajustes";
import { MAX_LEVEL, xpToNext } from "@/sim/progression";
import { STAT_NAMES } from "@/sim/stats";
import type { ClassId, StatKey } from "@/sim/types";
import { Btn, Face, Icon, rostoDe } from "./kit";

// MODO ADMIN (sim/ajustes.ts): a conta do dono vê e muda os números do jogo. Aqui só se mostra e se pede; quem confere, guarda e espalha é o servidor
type Aba = "bichos" | "habs" | "itens" | "classes" | "niveis" | "geral" | "mudou";
const ABAS: [Aba, string][] = [["bichos", "Inimigos"], ["habs", "Habilidades"], ["itens", "Itens"], ["classes", "Classes"], ["niveis", "Níveis"], ["geral", "Geral"], ["mudou", "Mudanças"]];
const limpo = (v: number) => (Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 1000) / 1000), mostra = (v: number, un?: string) => limpo(un === "%" ? v * 100 : v).toLocaleString("pt-BR", { maximumFractionDigits: 3 });
const le = (t: string, un?: string) => { const q = t.trim().replace(/[%×s\s]/g, ""), n = Number(q.includes(",") ? q.replace(/\./g, "").replace(",", ".") : /^\d{1,3}(\.\d{3})+$/.test(q) ? q.replace(/\./g, "") : q); return q && Number.isFinite(n) ? (un === "%" ? n / 100 : n) : null; };
const semAcento = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

type Pede = (k: string, v: number | null) => void;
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
const CORPO: Record<string, string> = { magia: "Vive de magia: muita resistência, pouca armadura", mistico: "Corpo de magia: mais resistência que armadura", duro: "Corpo duro: muito mais armadura que resistência", comum: "Equilibrado" };
// escrito na tabela: mostra o valor de verdade, e o que era
const Direto = ({ k, c, pede }: { k: string; c: Campo; pede: Pede }) => { const o = original(k); if (o === undefined) return null; return <Linha nome={c.nome} un={c.un} vale={AJ[k] ?? o} era={o} grava={(v) => pede(k, v)} volta={k in AJ ? () => pede(k, null) : undefined} />; };

// quanto seria sem a mudança dele, sem o arredondamento da ficha: é em cima disto que se acha a proporção do número escrito
function exato(t: (typeof MONSTERS)[string], n: number, c: string, k: string) { const tinha = k in AJ, era = AJ[k]; AJ[k] = 1e6; const s = monsterStats(t, n), v = (c === "hp" ? s.hpMax : s[c as "atk"]) / 1e6; if (tinha) AJ[k] = era; else delete AJ[k]; return v; }
function Bichos({ pede }: { pede: Pede }) {
  const [q, setQ] = useState(""), [f, setF] = useState<"todos" | "chefes" | "raros">("todos"), [id, setId] = useState("aranha-mae"), [nv, setNv] = useState<number | null>(null);
  const l = useMemo(() => Object.values(MONSTERS).filter((t) => !t.ver && t.id !== "boneco-treino" && (f === "todos" || (f === "chefes" ? t.boss : t.rare)) && semAcento(t.name).includes(semAcento(q))).sort((a, b) => a.levels[0] - b.levels[0]), [q, f]);
  const t = MONSTERS[id], n = nv ?? t.levels[1], s = monsterStats(t, n);
  return (
    <div className="adm">
      <div className="adm-lista">
        <Busca v={q} muda={setQ} diz="Procurar inimigo" />
        <nav>{(["todos", "chefes", "raros"] as const).map((k) => <button key={k} className={f === k ? "on" : ""} onClick={() => setF(k)}>{{ todos: "Todos", chefes: "Chefes", raros: "Raros" }[k]}</button>)}</nav>
        <ul>{l.slice(0, 150).map((m) => <li key={m.id}><button className={m.id === id ? "on" : ""} onClick={() => (setId(m.id), setNv(null))}><Face id={rostoDe(m)} /><span>{m.name}<small>{m.levels[0] === m.levels[1] ? `nível ${m.levels[0]}` : `nível ${m.levels[0]} a ${m.levels[1]}`}{m.boss ? " · chefe" : m.rare ? " · raro" : ""}</small></span></button></li>)}</ul>
      </div>
      <div className="adm-ficha">
        <h4>{t.name}</h4>
        <p className="dim">{CORPO[feitio(t)]}.</p>
        <label className="nivel">No nível <b>{n}</b><input type="range" min={1} max={Math.max(MAX_LEVEL, t.levels[1])} value={n} onChange={(e) => setNv(+e.target.value)} /></label>
        {DO_BICHO.map((c) => { const k = `m/${id}/${c.k}`, v = c.k === "hp" ? s.hpMax : s[c.k as "atk"], era = exato(t, n, c.k, k); return <Linha key={c.k} nome={c.nome} vale={v} era={era} grava={(x) => pede(k, x / Math.max(0.001, era))} volta={k in AJ ? () => pede(k, null) : undefined} />; })}
        {DA_FICHA.map((c) => <Direto key={c.k} k={`t/${id}/${c.k}`} c={c} pede={pede} />)}
        <p className="dim">Vida, ataque e defesas acompanham o nível: o que você mudar aqui vale na mesma proporção em todos os níveis dele.</p>
      </div>
    </div>
  );
}
function Habs({ pede, cls0 }: { pede: Pede; cls0: ClassId }) {
  const [cls, setCls] = useState<ClassId>(cls0), [q, setQ] = useState(""), l = useMemo(() => Object.values(SKILL).filter((s) => s.cls === cls && !s.velha && !s.soon && semAcento(s.name).includes(semAcento(q))).sort((a, b) => a.lv - b.lv), [cls, q]), [id, setId] = useState(""), s = l.find((k) => k.id === id) ?? l[0];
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
        {DA_HABILIDADE.filter((c) => c.k !== "mp" || s.imp === undefined).map((c) => <Direto key={s.id + c.k} k={`h/${s.id}/${c.k}`} c={c.k.startsWith("val") && s.valName ? { ...c, nome: `${s.valName}, ${c.k === "val0" ? "no começo" : "no máximo"}` } : c} pede={pede} />)}
        <p className="dim">O dano é no nível 1 da habilidade, e quase dobra até o nível 19. Se mudar a duração, os segundos escritos no texto dela continuam os antigos.</p>
      </div>}
    </div>
  );
}
const TIPOS: [string, string][] = [["weapon", "Armas"], ["armor", "Armaduras"], ["acc", "Acessórios"], ["potion", "Poções e comidas"], ["material", "Materiais"]];
function Itens({ pede }: { pede: Pede }) {
  const [tipo, setTipo] = useState("weapon"), [q, setQ] = useState(""), l = useMemo(() => Object.values(ITEM_TPL).filter((t) => t.kind === tipo && !t.id.includes("prova") && semAcento(t.name).includes(semAcento(q))).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name)), [tipo, q]), [id, setId] = useState(""), t = l.find((k) => k.id === id) ?? l[0];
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
        <p className="dim">Os números são da peça sem aprimorar. Os bônus sorteados de cada peça não mudam.</p>
        {base.map((c) => <Direto key={t.id + c.k} k={`i/${t.id}/${c.k}`} c={c} pede={pede} />)}
        {DO_ITEM.map((c) => <Direto key={t.id + c.k} k={`i/${t.id}/${c.k}`} c={c} pede={pede} />)}
      </div>}
    </div>
  );
}
const Classes = ({ pede }: { pede: Pede }) => <div className="adm-l classes">{(Object.keys(PATHS) as ClassId[]).map((c) => <section key={c}><h4>{CLASSES[c].name}</h4>{DA_CLASSE.map((q) => { const k = `c/${c}/${q.k}`; return <Linha key={k} nome={q.nome} un="%" vale={AJ[k] ?? 1} era={1} grava={(v) => pede(k, v)} volta={k in AJ ? () => pede(k, null) : undefined} />; })}</section>)}</div>;
function Niveis({ pede }: { pede: Pede }) {
  return (
    <div className="adm-l"><p className="dim">Quanta XP se junta pra sair de cada nível. Ao lado, quantos inimigos comuns do mesmo nível isso dá.</p>
      <div className="niveis">{Array.from({ length: MAX_LEVEL - 1 }, (_, i) => i + 1).map((n) => { const k = `x/${n}`, v = xpToNext(n), por = monsterStats({ ...MONSTERS.goblin, id: "regua", xp: 1, hp: 0.1, def: 0.1 }, n).xp; return <Linha key={n} nome={`${n} → ${n + 1}`} diz={`${Math.round(v / Math.max(1, por)).toLocaleString("pt-BR")} inimigos`} vale={v} grava={(x) => pede(k, x)} volta={k in AJ ? () => pede(k, null) : undefined} />; })}</div>
    </div>
  );
}
const Geral = ({ pede }: { pede: Pede }) => <div className="adm-l"><p className="dim">Valem pro jogo inteiro. 1 é o normal, 2 é o dobro, 0,5 é a metade.</p>{GERAL.map((g) => { const k = `g/${g.k}`; return <Linha key={k} nome={g.nome} diz={g.diz} un={g.un} vale={AJ[k] ?? g.sem} era={g.sem} grava={(v) => pede(k, v)} volta={k in AJ ? () => pede(k, null) : undefined} />; })}</div>;

// "m/lobo/atk" → de quem é, qual número, e se é proporção
function diz(k: string): { de: string; nome: string; un?: string; era: number } {
  const [a, id, c] = k.split("/"), campo = (l: Campo[]) => l.find((q) => q.k === c);
  if (a === "g") { const g = GERAL.find((q) => q.k === id)!; return { de: "Jogo inteiro", nome: g.nome, un: g.un, era: g.sem }; }
  if (a === "x") return { de: "Níveis", nome: `XP do ${id} pro ${+id + 1}`, era: NaN };
  if (a === "c") return { de: CLASSES[id as ClassId].name, nome: campo(DA_CLASSE)!.nome, un: "%", era: 1 };
  if (a === "m") return { de: MONSTERS[id].name, nome: campo(DO_BICHO)!.nome, un: "%", era: 1 };
  const d = { de: a === "h" ? SKILL[id].name : a === "i" ? ITEM_TPL[id].name : MONSTERS[id].name, era: original(k) ?? NaN }, q = campo(a === "h" ? DA_HABILIDADE : a === "i" ? DO_ITEM : DA_FICHA);
  return { ...d, nome: q?.nome ?? STAT_NAMES[c as StatKey] ?? c, un: q?.un };
}
function Mudou({ pede, tudo }: { pede: Pede; tudo: () => void }) {
  const [certeza, setCerteza] = useState(false), l = Object.entries(mudados()).map(([k, v]) => ({ k, v, ...diz(k) })).sort((a, b) => a.de.localeCompare(b.de));
  if (!l.length) return <p className="dim">Nada mudado: o jogo está com os números originais.</p>;
  return (
    <div className="adm-l">
      <ul className="mudou">{l.map((q) => <li key={q.k}><b>{q.de}</b><span>{q.nome}</span><s>{Number.isFinite(q.era) ? mostra(q.era, q.un) + (q.un === "%" ? "%" : "") : ""}</s><em>{mostra(q.v, q.un)}{q.un === "%" ? "%" : ""}</em><button aria-label={`Voltar ${q.nome} de ${q.de}`} title="Voltar ao original" onClick={() => pede(q.k, null)}>↺</button></li>)}</ul>
      <div className="row">{certeza ? <><Btn main onClick={() => (tudo(), setCerteza(false))}>Sim, voltar os {l.length}</Btn><Btn onClick={() => setCerteza(false)}>Deixar como está</Btn></> : <Btn onClick={() => setCerteza(true)}>Voltar tudo ao original</Btn>}</div>
    </div>
  );
}
export function Admin({ game }: { game: Game; hud: Hud }) {
  const [aba, setAba] = useState<Aba>("bichos"), [erro, setErro] = useState(""), [ok, setOk] = useState(""), n = Object.keys(AJ).length;
  const pede: Pede = (k, v) => (setErro(""), game.teste("admin", [k, v], (r) => (r.ok ? setOk("Gravado. Já está valendo pra todo mundo.") : (setOk(""), setErro(r.reason || "Só a conta do dono pode mudar.")))));
  return (
    <>
      <nav className="tabs">{ABAS.map(([k, t]) => <button key={k} className={aba === k ? "on" : ""} aria-pressed={aba === k} onClick={() => setAba(k)}>{t}{k === "mudou" && n > 0 && <b>{n}</b>}</button>)}</nav>
      {aba === "bichos" ? <Bichos pede={pede} /> : aba === "habs" ? <Habs pede={pede} cls0={game.ch.d.cls} /> : aba === "itens" ? <Itens pede={pede} /> : aba === "classes" ? <Classes pede={pede} /> : aba === "niveis" ? <Niveis pede={pede} /> : aba === "geral" ? <Geral pede={pede} /> : <Mudou pede={pede} tudo={() => pede("tudo", null)} />}
      <p className={`adm-diz${erro ? " erro" : ""}`} role="status">{erro || ok || "Enter grava. O número riscado é o original."}</p>
    </>
  );
}

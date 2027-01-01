import { teclaDe } from "./atalhos";
import { nomeClasse } from "@/sim/data/aparencia";
import { tipoMira } from "@/sim/tiles";
import { MECANICAS } from "@/sim/data/mecanicas";
import { useState, type CSSProperties, type PointerEvent as PE, type ReactNode } from "react";
import { sfx } from "@/game/audio";
import { montariaDe } from "@/sim/data/montarias";
import { CLASS_ARMS, EQUIP_TPLS } from "@/sim/data/items";
import { pedraDe } from "@/sim/data/pedras";
import { falaApoio } from "@/sim/data/apoio";
import { DOM, DOM_ARMAS, DOM_NV, domDesc, domTxt, donsDe, donsValem, pontosDom, type Dom } from "@/sim/data/talentos";
import { largo, PATHS, SKILL, SKILL_MAX, TRAIN_ACC, TRAIN_DMG, TRAIN_NAME, classSkills, describe, isPath, nextLevel, skillCd, skillMp, trainNeed, trainSpeed, type PathId, type Skill, type SkillKind } from "@/sim/data/skills";
import { Btn, Icon, tipFor } from "./kit";
import type { P } from "./Hud";

export type StartRef = (ref: string, from: string) => (e: PE) => void;
type Tab = "classe" | "caminhos" | "treino";

// ------------------------------------------------------------------ ficha (dica e painel de baixo)
export function SkillInfo({ game, s }: { game: P["game"]; s: Skill }) {
  const n = game.ch.skillLv(s.id), passive = s.kind === "passive", lv = passive ? game.ch.trainLv(s.id) : Math.max(1, n);
  return (
    <>
      <h5>{s.name}</h5>
      {(s.mp > 0 || s.cd > 0) && !s.soon && (
        <p className="cost">
          {skillMp(s, lv) > 0 && <span>{skillMp(s, lv)} de {s.imp === undefined ? "mana" : "Ímpeto"}</span>}
          {s.cd > 0 && <span>recarga {skillCd(s, lv) >= 60 ? `${(skillCd(s, lv) / 60).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} min` : `${skillCd(s, lv).toLocaleString("pt-BR")} s`}</span>}
          {n > 0 && !s.fixed && <span className="nv">nível {n}</span>}
        </p>
      )}
      <p>{describe(game.ch.comArma(s), lv)}</p>
      {s.id === "retorno" && <p className="good">Marcado agora: {pedraDe(game.ch.d.lar).nome}.</p>}
      {s.id === "montar" && <p className="good">{montariaDe(game.ch.d.montaria ?? game.ch.d.montarias?.[0])?.nome ?? "Você ainda não tem montaria: os tratadores de grifo vendem."}</p>}
      {!s.soon && falaApoio(s.id, lv) && <p className="pro-grupo">{falaApoio(s.id, lv)}</p>}
      {!s.soon && tipoMira(s) && <p className="dim">Você escolhe o lugar: segure a tecla pra mirar com o mouse e solte pra usar. No celular, segure o botão e arraste pra mirar.</p>}
      {s.soon && <p className="dim">Chega no nível {s.lv}. Ainda não dá pra usar nesta versão.</p>}
    </>
  );
}

// de que tipo ela é, em duas ou três palavras
const TIPO: Record<SkillKind, string> = {
  melee: "Corpo a corpo", rush: "Investida", bolt: "À distância", ring: "Em volta", line: "Em linha", cone: "Leque", arc: "Os 3 da frente", blast: "Área", leap: "Salto em área", shout: "Grito", curse: "Enfraquece", back: "Fuga", blink: "Teleporte",
  trap: "Armadilha", totem: "Totem", ground: "Área no chão", plow: "Atropela", heal: "Cura", buff: "Reforço", channel: "Parado", passive: "Passiva", revive: "Só caído", song: "Canção", flank: "Pelas costas", hook: "Puxa", monta: "Montaria",
};
const FORMA = (s: Skill) => (!s.power && !s.dot) || s.soon || s.kind === "buff" ? [] : [largo(s) ? "Pega quem está colado" : s.kind === "melee" || s.kind === "flank" || s.kind === "hook" || s.kind === "rush" || (s.kind === "bolt" && !s.bounce) ? "Um alvo só" : "Vários alvos"];
const selos = (s: Skill) => [TIPO[s.kind], ...FORMA(s), ...(s.range && s.range > 1 ? [`Alcance ${s.range}`] : []), ...(s.kind === "blast" ? ["3 × 3"] : s.kind === "ground" && s.r ? [`${s.r * 2 + 1} × ${s.r * 2 + 1}`] : []), ...(s.dur && s.kind !== "channel" ? [`Dura ${s.dur} s`] : []), ...(s.calm ? ["Fora de luta"] : [])];
// em que atalho ela está: o mesmo sinal que aparece na barra
const tecla = (hud: P["hud"], id: string) => { const i = hud.bar.findIndex((q) => q?.ref === "s:" + id); return i < 0 ? null : teclaDe(i); };
// o retrato do treino é a arma de aço dele
const armaDoTreino = (id: string) => EQUIP_TPLS.find((t) => t.arm?.train === id && t.id.endsWith("-aco"))?.id ?? id;
const teto = (c: P["game"]["ch"]) => Math.min(SKILL_MAX, c.skillCap);

// ------------------------------------------------------------------ ÁRVORE: o nível à esquerda, as habilidades (quadradas) numa linha e as passivas (redondas) na outra
type No = { s: Skill; lv: number } | { d: Dom; lv: number };
const nivelDe = (c: P["game"]["ch"], s: Skill) => (c.other(s) ? s.altLv ?? 99 : s.lv);
const sinalMais = (p: { nome: string; uso: () => void; menos?: boolean; off?: boolean }) => <button className={`plus${p.menos ? " menos" : ""}`} disabled={p.off} aria-label={p.nome} onClick={() => (sfx.click(), p.uso())}>{p.menos ? "−" : "+"}</button>;

function NoS({ game, hud, s, sel, pick, start, tira }: P & { s: Skill; sel: boolean; pick: () => void; start: StartRef; tira: boolean }) {
  const c = game.ch, n = c.skillLv(s.id), has = n > 0, other = c.other(s), at = other ? s.altLv : s.lv, up = !c.canRaise(s.id), open = !has && up, key = has ? tecla(hud, s.id) : null;
  return (
    <div className={`galho sk${sel ? " on" : ""}${has ? "" : " no-tem"}${s.soon ? " soon" : ""}${up ? " sobe" : ""}`}>
      <button className="hit" onClick={() => (sfx.click(), pick())} aria-pressed={sel} aria-label={`${s.name}${has ? `, nível ${n}` : at ? `, chega no nível ${at}` : ", só do caminho principal"}`} onPointerDown={has ? start("s:" + s.id, "livro") : undefined}>
        <span className="pic">{s.soon ? <i className="lock" /> : <Icon of="golpes" id={s.id} />}{key && <kbd>{key}</kbd>}{!has && !s.soon && !open && <i className="lock" />}</span>
        <span className="txt">
          <b>{s.name}</b>
          {has && !s.fixed ? <span className="lvl"><i><s style={{ width: `${(teto(c) / SKILL_MAX) * 100}%` }} /><u style={{ transform: `scaleX(${n / SKILL_MAX})` }} /></i><em>{n}</em></span>
            : <small>{has ? TIPO[s.kind] : open ? "1 ponto pra abrir" : !at ? "só do principal" : TIPO[s.kind]}</small>}
        </span>
      </button>
      {tira && has && sinalMais({ nome: `Tirar um ponto de ${s.name}`, menos: true, off: !c.podeDescer(s.id), uso: () => (pick(), game.desce(s.id)) })}
      {up && sinalMais({ nome: `${n ? "Melhorar" : "Abrir"} ${s.name} (1 ponto)`, uso: () => (pick(), game.raise(s.id)) })}
    </div>
  );
}
// os pontos de passiva que a pessoa está montando: nada vale até confirmar
interface Plano { r: Record<string, number>; mexeu: boolean; livres: number; pode: (d: Dom, mais: number) => string | null; muda: (d: Dom, mais: number) => void }
function NoD({ game, d, p, sel, pick }: { game: P["game"]; d: Dom; p: Plano; sel: boolean; pick: () => void }) {
  const n = p.r[d.id] ?? 0, tem = game.ch.d.dons?.[d.id] ?? 0, por = p.pode(d, 1), muda = n !== tem;
  return (
    <div className={`galho dom${sel ? " on" : ""}${n ? "" : " no-tem"}${!por ? " sobe" : ""}${muda ? " rascunho" : ""}`}>
      <button className="hit" onClick={() => (sfx.click(), pick())} aria-pressed={sel} aria-label={`${d.name}, passiva, ${n} de ${d.val.length} pontos`}>
        <span className="pic redondo"><Icon of="golpes" id={d.id} />{!n && por && <i className="lock" />}</span>
        <span className="txt"><b>{d.name}</b><span className="graus" aria-hidden="true">{d.val.map((_, i) => <i key={i} className={i < n ? (i < tem ? "tem" : "novo") : ""} />)}</span></span>
      </button>
      {n > 0 && (sel || muda) && sinalMais({ nome: `Tirar um ponto de ${d.name}`, menos: true, off: !!p.pode(d, -1), uso: () => (pick(), p.muda(d, -1)) })}
      {!por && sinalMais({ nome: `Um ponto em ${d.name}`, uso: () => (pick(), p.muda(d, 1)) })}
    </div>
  );
}
function Arvore({ nivel, nos, no, aceso }: { nivel: number; nos: No[]; no: (q: No) => ReactNode; aceso: (q: No) => boolean }) {
  const niveis = [...new Set(nos.map((q) => q.lv))].sort((a, b) => a - b), dons = nos.some((q) => "d" in q);
  const andares = niveis.flatMap((lv) => {
    const S = nos.filter((q) => q.lv === lv && "s" in q), D = nos.filter((q) => q.lv === lv && "d" in q), l: { lv: number; a?: No; b?: No }[] = [];
    if (dons && D.length) return [{ lv, a: S[0], b: D[0] }, ...S.slice(1).map((a) => ({ lv, a }))] as typeof l;
    for (let i = 0; i < S.length; i += 2) l.push({ lv, a: S[i], b: S[i + 1] });
    return l;
  });
  const ia = andares.map((q, i) => (q.a ? i : -1)).filter((i) => i >= 0), ib = andares.map((q, i) => (q.b && "d" in q.b ? i : -1)).filter((i) => i >= 0);
  const fio = (l: number[], i: number, q?: No) => (!l.length || i < l[0] || i > l[l.length - 1] ? "" : ` fio${i === l[0] ? " ini" : ""}${i === l[l.length - 1] ? " fim" : ""}${q && aceso(q) ? " aceso" : ""}`);
  return (
    <div className="arvore">
      {andares.map((q, i) => (
        <div className={`andar${q.lv > nivel ? " longe" : ""}`} key={i}>
          <span className={`quando${i && andares[i - 1].lv === q.lv ? " junto" : ""}`} title={q.lv < 99 ? `Chega no nível ${q.lv}` : "Só do caminho principal"}><b>{i && andares[i - 1].lv === q.lv ? "" : q.lv < 99 ? q.lv : "–"}</b></span>
          <div className={`galhos${fio(ia, i, q.a)}`}>{q.a && no(q.a)}</div>
          <div className={`galhos${fio(ib, i, q.b)}`}>{q.b && no(q.b)}</div>
        </div>
      ))}
    </div>
  );
}
// a ficha de uma passiva: o que cada ponto dá, com o de agora aceso
function DetailD({ game, d, p }: { game: P["game"]; d: Dom; p: Plano }) {
  const n = p.r[d.id] ?? 0, por = p.pode(d, 1), na = d.armas?.includes(game.ch.armaTipo);
  return (
    <aside className="detail" style={{ "--c": d.color } as CSSProperties}>
      <header>
        <span className="pic redondo"><Icon of="golpes" id={d.id} /></span>
        <div><h5>{d.name}</h5><p className="nivel">Passiva · <b>{n}</b> de {d.val.length} pontos</p></div>
      </header>
      <ul className="selos"><li>Sempre ligada</li><li>A partir do nível {d.lv}</li></ul>
      <div className="texto"><p>{domDesc(d, Math.max(1, n))}</p></div>
      <ol className="degraus">{d.val.map((_, i) => <li key={i} className={i < n ? (i === n - 1 ? "agora" : "feito") : ""}><b>{i + 1}</b><span>{domTxt(d, i + 1)}</span>{i === n - 1 && <em>agora</em>}</li>)}</ol>
      {d.armas && <p className={na ? "good" : "dim"}>{na ? "A arma que está na sua mão serve." : n ? "Com a arma que está na sua mão, ela não age." : "Só age com uma destas armas na mão."}</p>}
      <footer>
        <Btn main disabled={!!por} onClick={() => (sfx.click(), p.muda(d, 1))}>Pôr 1 ponto</Btn>
        {n > 0 && <Btn disabled={!!p.pode(d, -1)} onClick={() => (sfx.click(), p.muda(d, -1))}>Tirar 1</Btn>}
        {por && n < d.val.length && <small className="dim">{por}</small>}
      </footer>
    </aside>
  );
}

// ------------------------------------------------------------------ uma passiva de treino na lista
function Row({ game, s, sel, pick }: { game: P["game"]; s: Skill; sel: boolean; pick: () => void }) {
  const c = game.ch, has = c.passive(s.id), n = c.trainLv(s.id);
  return (
    <li className={`sk${sel ? " on" : ""}${has ? "" : " no"}${s.lv > c.d.level ? " longe" : ""}`}>
      <span className="quando" title={`Chega no nível ${s.lv}`}>{s.lv}</span>
      <button className="hit" onClick={() => (sfx.click(), pick())} aria-pressed={sel} aria-label={`${s.name}${has ? `, nível ${n}` : `, nível ${s.lv} do personagem`}`}>
        <span className="pic"><Icon of="golpes" id={s.id} />{!has && <i className="lock" />}</span>
        <span className="txt"><b>{s.name}</b>{has ? <span className="lvl"><i><u style={{ transform: `scaleX(${n / 100})` }} /></i><em>{n}</em></span> : <small>chega no nível {s.lv}</small>}</span>
      </button>
    </li>
  );
}

// ------------------------------------------------------------------ ficha da escolhida
function Detail({ game, hud, s, place }: P & { s: Skill; place: (ref: string) => void }) {
  const c = game.ch, passive = s.kind === "passive", n = passive ? c.trainLv(s.id) : c.skillLv(s.id), has = passive ? c.passive(s.id) : n > 0, why = c.canRaise(s.id), max = passive ? 100 : SKILL_MAX;
  const next = has && !passive && n < SKILL_MAX && !s.fixed ? nextLevel(s, n) : [], key = has && !passive ? tecla(hud, s.id) : null, nivel = has && !s.fixed;
  return (
    <aside className="detail" style={{ "--c": s.color } as CSSProperties}>
      <header>
        <span className="pic">{s.soon ? <i className="lock" /> : <Icon of="golpes" id={s.id} />}</span>
        <div>
          <h5>{s.name}</h5>
          {nivel ? <p className="nivel">Nível <b>{n}</b> de {max}</p> : <p className="nivel">{has ? "Não tem níveis" : `Chega no nível ${c.other(s) ? s.altLv ?? s.lv : s.lv}`}</p>}
        </div>
      </header>
      {nivel && <span className="barra" aria-hidden="true">{!passive && <s style={{ width: `${(teto(c) / max) * 100}%` }} />}<u style={{ transform: `scaleX(${n / max})` }} /></span>}
      <ul className="selos">{selos(c.comArma(s)).map((q) => <li key={q}>{q}</li>)}</ul>
      <div className="texto"><SkillInfo game={game} s={s} /></div>
      {next.length > 0 && (
        <table className="next"><caption>No nível {n + 1}</caption><tbody>{next.map(([k, a, b]) => <tr key={k}><th>{k}</th><td>{a}</td><td><em>{b}</em></td></tr>)}</tbody></table>
      )}
      {!s.soon && !passive && (
        <footer>
          {!s.fixed && <Btn main disabled={!!why} onClick={() => (sfx.click(), game.raise(s.id))}>{n ? "Melhorar" : "Abrir"} (1 ponto)</Btn>}
          {n > 0 && <Btn onClick={() => place("s:" + s.id)}>{key ? `Na tecla ${key}: trocar` : "Pôr no atalho"}</Btn>}
          {!s.fixed && why && (hud.sp > 0 || !n) && <small className="dim">{why}</small>}
        </footer>
      )}
      {passive && has && <small className="dim">Sobe sozinha, com o uso.</small>}
    </aside>
  );
}

// ------------------------------------------------------------------ janela de habilidades
export function Skills({ game, hud, start, place }: P & { start: StartRef; place: (ref: string) => void }) {
  const c = game.ch, d = c.d, all = classSkills(d.cls), paths = PATHS[d.cls] ?? [];
  const [tab, setTab] = useState<Tab>(hud.choose || d.path ? "caminhos" : "classe"), [vista, setVista] = useState(Math.max(0, paths.findIndex((p) => p.id === d.path)));
  const da = (k: Tab) => all.filter((s) => (k === "treino" ? s.kind === "passive" : s.kind !== "passive" && (k === "caminhos" ? isPath(s.group) : s.group === "basica" || s.group === "geral"))).sort((a, b) => nivelDe(c, a) - nivelDe(c, b));
  const minhas = (k: Tab) => { const l = da(k), m = l.filter((s) => s.group === d.path); return m.length ? m : l; };
  const [sel, setSel] = useState((minhas(tab)[0] ?? all[0]).id);
  const vai = (k: Tab) => (sfx.click(), setTab(k), setSel((minhas(k).find((s) => !c.canRaise(s.id)) ?? minhas(k)[0] ?? all[0]).id));
  const [sure, setSure] = useState<PathId | null>(null), [refaz, setRefaz] = useState(false), [tudo, setTudo] = useState(false), [rasc, setRasc] = useState<Record<string, number> | null>(null);
  const r = rasc ?? d.dons ?? {}, soma = (q: Record<string, number>) => Object.values(q).reduce((a, b) => a + b, 0), com = (q: Dom, k: number) => { const n = { ...r, [q.id]: (r[q.id] ?? 0) + k }; if (n[q.id] < 1) delete n[q.id]; return n; };
  const igual = (a: Record<string, number>, b: Record<string, number>) => Object.keys({ ...a, ...b }).every((k) => a[k] === b[k]);
  const plano: Plano = {
    r, mexeu: !!rasc && !igual(rasc, d.dons ?? {}), livres: pontosDom(d.level) - soma(r),
    pode: (q, k) => (k < 0 && !r[q.id] ? "Sem pontos aqui." : k > 0 && (r[q.id] ?? 0) >= q.val.length ? "No máximo." : donsValem(com(q, k), d.cls, d.level)),
    muda: (q, k) => { const n = com(q, k); if (!donsValem(n, d.cls, d.level)) setRasc(n); },
  };
  const dom = sel.startsWith("d:") ? DOM[sel.slice(2)] : undefined, chosen = dom ? undefined : SKILL[sel];
  const show = dom ? tab === "caminhos" : tab === "treino" ? chosen!.kind === "passive" : tab === "caminhos" ? isPath(chosen!.group) : chosen!.group === "basica" || chosen!.group === "geral";
  const weapon = [...CLASS_ARMS[d.cls], ...(d.cls === "paladino" || d.cls === "guerreiro" ? ["escudo"] : [])];
  const no = (q: No) => ("d" in q ? <NoD game={game} d={q.d} p={plano} sel={sel === "d:" + q.d.id} pick={() => setSel("d:" + q.d.id)} /> : <NoS game={game} hud={hud} s={q.s} sel={sel === q.s.id} pick={() => setSel(q.s.id)} start={start} tira={refaz} />);
  const arvore = (g: string, dons: Dom[] = []) => <Arvore nivel={d.level} no={no} aceso={(q) => ("d" in q ? !!r[q.d.id] : c.skillLv(q.s.id) > 0)} nos={[...all.filter((s) => s.group === g && s.kind !== "passive").map((s) => ({ s, lv: nivelDe(c, s) })), ...dons.map((q) => ({ d: q, lv: q.lv }))]} />;
  const qual = (nomes: string[]) => <div className="qual">{nomes.map((t, i) => <button key={t} className={vista === i ? "on" : ""} aria-pressed={vista === i} onClick={() => (sfx.click(), setVista(i))}>{t}</button>)}</div>;
  const livres = plano.livres, nomeTipo = (id: string) => DOM_ARMAS[id] ?? id;
  return (
    <div className="skills">
      <nav className="tabs">
        {([["caminhos", "Caminhos"], ["classe", "Da classe"], ["treino", "Treino"]] as [Tab, string][]).map(([k, t]) => (
          <button key={k} className={tab === k ? "on" : ""} aria-pressed={tab === k} onClick={() => vai(k)}>
            {t}
            {k === "caminhos" && (hud.choose || livres > 0) && <b>{hud.choose ? "!" : livres}</b>}
          </button>
        ))}
        {hud.level > 1 && (refaz
          ? <><button className="refaz sim" onClick={() => (sfx.click(), tudo ? (game.refazHabilidades(), setRefaz(false), setTudo(false), setSure(null), setRasc(null)) : setTudo(true))}>{tudo ? "Confirmar: devolver tudo" : "Devolver tudo"}</button><button className="refaz" onClick={() => (sfx.click(), setRefaz(false), setTudo(false))}>Pronto</button></>
          : <button className="refaz" {...tipFor(() => <><h5>Refazer habilidades</h5><p>Tire um ponto de cada vez, no −, ou devolva tudo e escolha o caminho de novo. Treino e atributos ficam. Por enquanto é de graça.</p></>)} onClick={() => (sfx.click(), setRefaz(true))}>Refazer pontos</button>)}
        <span className={`sp-left${hud.sp ? " has" : ""}`}><b>{hud.sp}</b><span>{hud.sp === 1 ? "ponto" : "pontos"}</span></span>
        {d.level >= DOM_NV && <span className={`sp-left passiva${livres > 0 ? " has" : ""}`} {...tipFor(() => <><h5>Pontos de passiva</h5><p>Um a cada 3 níveis, do 10 ao 49. Servem só pras passivas redondas dos caminhos.</p></>)}><b>{livres}</b><span>de passiva</span></span>}
      </nav>

      <div className="pane">
        {tab === "classe" && (
          <>
            {qual([nomeClasse(d.cls, d.ap), "Gerais"])}
            <div className="arvores">
              <section className={vista === 0 ? "vista" : ""}><h4>{nomeClasse(d.cls, d.ap)}</h4>{arvore("basica")}</section>
              <section className={vista === 1 ? "vista" : ""}><h4>Gerais</h4>{arvore("geral")}</section>
            </div>
            <p className="mecanica"><b>{MECANICAS[d.cls].nome}</b>{MECANICAS[d.cls].desc}</p>
          </>
        )}
        {tab === "caminhos" && (
          <>
            {qual(paths.map((p) => p.short))}
            <div className="arvores">
              {paths.map((p, i) => {
                const dons = donsDe(d.cls).filter((q) => q.via === p.id), armas = dons.find((q) => q.armas)?.armas ?? [], meu = d.path === p.id, gasto = dons.reduce((a, q) => a + (r[q.id] ?? 0), 0);
                return (
                  <section key={p.id} className={`via${vista === i ? " vista" : ""}${meu ? " main" : d.path ? " outro" : ""}`} style={{ "--c": dons[0]?.color } as CSSProperties}>
                    <header>
                      <div><h4>{p.short}</h4><small>{meu ? "seu caminho" : d.path ? "segundo caminho" : "à sua escolha"}{gasto > 0 && ` · ${gasto} de passiva`}</small></div>
                      <span className="armas">{armas.map((a) => <span key={a} className={`pic${a === c.armaTipo ? " na-mao" : ""}`} {...tipFor(() => <><h5>{nomeTipo(a)}</h5><p>{a === c.armaTipo ? "Na sua mão agora." : "Uma das armas deste caminho."} A Maestria deixa as habilidades daqui mais fortes com ela.</p></>)}><Icon of="itens" id={`${a}-aco`} label={nomeTipo(a)} /></span>)}</span>
                    </header>
                    <p className="fala">{p.text}</p>
                    {!d.path && <div className="choice"><p className="aviso-2">As habilidades do caminho escolhido chegam no nível 5. As do outro, só do 15 em diante.</p><Btn small main={sure !== p.id} disabled={!hud.choose} onClick={() => (sure === p.id ? game.choosePath(p.id) : setSure(p.id))}>{!hud.choose ? "Escolha no nível 5" : sure === p.id ? "Confirmar: é pra valer" : `Seguir ${p.art} ${p.short}`}</Btn></div>}
                    {d.path && !meu && <p className="aviso-2">Daqui, cada habilidade abre mais tarde e custa 1 ponto. Pra trocar de caminho, use Refazer pontos.</p>}
                    {arvore(p.id, dons)}
                  </section>
                );
              })}
            </div>
            {plano.mexeu && <div className="confirma" role="status"><span>As passivas mudaram, mas ainda não valem.</span><Btn small onClick={() => (sfx.click(), setRasc(null))}>Desfazer</Btn><Btn small main onClick={() => (game.poeDons(rasc!), setRasc(null))}>Aprender</Btn></div>}
          </>
        )}
        {tab === "treino" && (
          <div className="two">
            <section>
              <h4>Armas</h4>
              <ul>
                {weapon.map((id) => {
                  const [lv, k] = d.train[id] ?? [1, 0], need = trainNeed(lv);
                  return (
                    <li key={id} className="tr">
                      <span className="pic">{id === "escudo" ? <Icon of="golpes" id={id} /> : <Icon of="itens" id={armaDoTreino(id)} />}</span>
                      <div>
                        <b>{TRAIN_NAME[id]} <em>{lv}</em></b>
                        <i style={{ "--k": k / need } as CSSProperties}><u /></i>
                        <small>{id === c.weaponTrain && <span className="held">Na mão · </span>}{id === "escudo" ? "Sobe quando você bloqueia" : `${Math.floor(k).toLocaleString("pt-BR")} de ${need.toLocaleString("pt-BR")} golpes`}</small>
                        {id !== "escudo" && <small className="good">+{(lv * TRAIN_DMG).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% de dano, +{Math.round(lv * TRAIN_ACC)} de precisão{trainSpeed(lv) ? `, +${trainSpeed(lv)}% de velocidade` : ""}</small>}
                        {id === "escudo" && <small className="good">+{(lv * 0.1).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% de chance de bloquear</small>}
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className="dim">Cada arma tem o seu treino, e as parecidas dividem o mesmo. Sobe a cada golpe que acerta, e as habilidades também contam. Monstro fraco só ensina até certo ponto: o nível dele mais 25.</p>
            </section>
            <section>
              <h4>Passivas</h4>
              <ul>{da("treino").map((s) => <Row key={s.id} game={game} s={s} sel={sel === s.id} pick={() => setSel(s.id)} />)}</ul>
              {!all.some((s) => s.kind === "passive") && <p className="dim">As passivas desta classe ainda vão ser escritas.</p>}
            </section>
          </div>
        )}
      </div>
      {show && (dom ? <DetailD game={game} d={dom} p={plano} /> : <Detail game={game} hud={hud} s={chosen!} place={place} />)}
    </div>
  );
}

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
import { DOM, DOM_ARMAS, DOM_NV, domDesc, domTxt, donsDe, donsValem, type Dom } from "@/sim/data/talentos";
import { PATHS, SKILL, SKILL_MAX, TRAIN_ACC, TRAIN_DMG, TRAIN_NAME, classSkills, describe, nextLevel, skillCd, skillMp, trainNeed, trainSpeed, type PathId, type Skill } from "@/sim/data/skills";
import { MOLDE, SUB_NV, abrePassiva, precoSub } from "@/sim/data/classico";
import { Btn, Icon, tipFor } from "./kit";
import type { P } from "./Hud";

export type StartRef = (ref: string, from: string) => (e: PE) => void;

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

// em que atalho ela está: o mesmo sinal que aparece na barra
const tecla = (hud: P["hud"], id: string) => { const i = hud.bar.findIndex((q) => q?.ref === "s:" + id); return i < 0 ? null : teclaDe(i); };
// o retrato do treino é a arma de aço dele
const armaDoTreino = (id: string) => EQUIP_TPLS.find((t) => t.arm?.train === id && t.id.endsWith("-aco"))?.id ?? id;
const teto = (c: P["game"]["ch"]) => Math.min(SKILL_MAX, c.skillCap);

// ------------------------------------------------------------------ uma linha: o desenho, o nome e, embaixo, em que pé está. Só isso (dono, 01/01/2027: "tá muito confuso")
function Linha({ of, id, nome, diz, redondo, tem, abre, sel, pick, tecla: k, down }: { of?: ReactNode; id: string; nome: string; diz: string; redondo?: boolean; tem: boolean; abre: boolean; sel: boolean; pick: () => void; tecla?: string | null; down?: (e: PE) => void }) {
  return (
    <li className={`hb-l${sel ? " on" : ""}${tem ? " tem" : ""}${abre ? " abre" : ""}`}>
      <button onClick={() => (sfx.click(), pick())} aria-pressed={sel} aria-label={`${nome}, ${diz}`} onPointerDown={down}>
        <span className={`pic${redondo ? " redondo" : ""}`}>{of ?? <Icon of="golpes" id={id} />}{k && <kbd>{k}</kbd>}</span>
        <span className="txt"><b>{nome}</b><small>{diz}</small></span>
      </button>
    </li>
  );
}
function LinhaS({ game, hud, s, sel, pick, start }: P & { s: Skill; sel: boolean; pick: () => void; start: StartRef }) {
  const c = game.ch, n = c.skillLv(s.id), lv = s.lv, pode = !c.canRaise(s.id);
  const diz = n ? (s.fixed ? "Aprendida" : `Nível ${n}`) : lv > c.d.level ? `Abre no nível ${lv}` : pode ? "Pode aprender" : "Falta ponto";
  return <Linha id={s.id} nome={s.name} diz={diz} tem={n > 0} abre={pode} sel={sel} pick={pick} tecla={n ? tecla(hud, s.id) : null} down={n ? start("s:" + s.id, "livro") : undefined} />;
}
const comDom = (r: Record<string, number>, d: Dom, k: number) => { const n = { ...r, [d.id]: (r[d.id] ?? 0) + k }; if (n[d.id] < 1) delete n[d.id]; return n; };
const porQueNao = (c: P["game"]["ch"], d: Dom, k: number) => { const r = c.d.dons ?? {}; return k > 0 && (r[d.id] ?? 0) >= d.val.length ? "No máximo." : k < 0 && !r[d.id] ? "Sem pontos aqui." : donsValem(comDom(r, d, k), c.d.cls, c.d.level); };
function LinhaD({ game, d, sel, pick }: { game: P["game"]; d: Dom; sel: boolean; pick: () => void }) {
  if (game.ch.classica) { const k = game.ch.d.dons?.[d.id] ?? 0; return <Linha redondo id={d.id} nome={d.name} diz={k ? `Grau ${k} de ${d.val.length}` : `Abre no nível ${abrePassiva(d.cls, d.via, d.id)?.[0]}`} tem={k > 0} abre={false} sel={sel} pick={pick} />; }
  const c = game.ch, n = c.d.dons?.[d.id] ?? 0, pode = !porQueNao(c, d, 1);
  return <Linha redondo id={d.id} nome={d.name} diz={n ? `Ponto ${n} de ${d.val.length}` : d.lv > c.d.level ? `Abre no nível ${d.lv}` : pode ? "Pode aprender" : c.donsLivres > 0 ? "Aprenda a de cima antes" : "Falta ponto"} tem={n > 0} abre={pode} sel={sel} pick={pick} />;
}
const Pontos = ({ n }: { n: number }) => <span className={n > 0 ? "has" : ""}>{n} {n === 1 ? "ponto" : "pontos"}</span>;

// a ficha de uma passiva: o que cada ponto dá, com o de agora aceso
function DetailD({ game, d, tira }: { game: P["game"]; d: Dom; tira: boolean }) {
  const c = game.ch, r = c.d.dons ?? {}, n = r[d.id] ?? 0, por = porQueNao(c, d, 1), lvs = c.classica ? abrePassiva(d.cls, d.via, d.id) : undefined, na = d.armas?.includes(c.armaTipo);
  return (
    <aside className="hb-ficha" style={{ "--c": d.color } as CSSProperties}>
      <div className="corpo">
        <span className="pic redondo"><Icon of="golpes" id={d.id} /></span>
        <h4>{d.name}</h4>
        <p className="nv">Passiva, sempre ligada · {lvs ? (n ? `grau ${n} de ${d.val.length}` : `a partir do nível ${lvs[0]}`) : n ? `ponto ${n} de ${d.val.length}` : `a partir do nível ${d.lv}`}</p>
        <div className="texto"><p>{domDesc(d, Math.max(1, n))}</p></div>
        <ol className="degraus">{d.val.map((_, i) => <li key={i} className={i < n ? (i === n - 1 ? "agora" : "feito") : ""}><span>{lvs ? `Nível ${lvs[i]}` : `${i + 1}º ponto`}</span><b>{domTxt(d, i + 1)}</b></li>)}</ol>
        {d.armas && <p className={na ? "good" : "dim"}>{na ? "A arma que está na sua mão serve." : n ? "Com a arma que está na sua mão, ela não age." : "Só age com uma destas armas na mão."}</p>}
      </div>
      {lvs ? <footer><small className="dim">Sobe sozinha, com o seu nível.</small></footer> : <footer>
        {por && n < d.val.length && <small className="dim">{por}</small>}
        <Btn main disabled={!!por} onClick={() => (sfx.click(), game.poeDons(comDom(r, d, 1)))}>{n >= d.val.length ? "No máximo" : n ? "Melhorar" : "Aprender"}</Btn>
        {tira && n > 0 && <Btn disabled={!!porQueNao(c, d, -1)} onClick={() => (sfx.click(), game.poeDons(comDom(r, d, -1)))}>Tirar 1 ponto</Btn>}
      </footer>}
    </aside>
  );
}

// ------------------------------------------------------------------ ficha da escolhida
function Detail({ game, hud, s, place, tira }: P & { s: Skill; place: (ref: string) => void; tira: boolean }) {
  const c = game.ch, passive = s.kind === "passive", n = passive ? c.trainLv(s.id) : c.skillLv(s.id), has = passive ? c.passive(s.id) : n > 0, why = c.canRaise(s.id), lv = s.lv;
  const next = has && !passive && n < SKILL_MAX && !s.fixed ? nextLevel(s, n) : [], key = has && !passive ? tecla(hud, s.id) : null;
  return (
    <aside className="hb-ficha" style={{ "--c": s.color } as CSSProperties}>
      <div className="corpo">
        <span className="pic"><Icon of="golpes" id={s.id} /></span>
        <h4>{s.name}</h4>
        <p className="nv">{passive ? (has ? `Treino ${n} de 100 · sobe sozinho, com o uso` : `Chega no nível ${s.lv}`) : has ? (s.fixed ? "Aprendida" : `Nível ${n} de ${teto(c)}`) : lv > c.d.level ? `Abre no nível ${lv}` : "Pode aprender"}</p>
        <div className="texto"><SkillInfo game={game} s={s} /></div>
        {next.length > 0 && (
          <table className="next"><thead><tr><th /><td>agora</td><td><em>nível {n + 1}</em></td></tr></thead><tbody>{next.map(([k, a, b]) => <tr key={k}><th>{k}</th><td>{a}</td><td><em>{b}</em></td></tr>)}</tbody></table>
        )}
      </div>
      {!passive && (
        <footer>
          {!s.fixed && why && <small className="dim">{why}</small>}
          {!s.fixed && <Btn main disabled={!!why} onClick={() => (sfx.click(), game.raise(s.id))}>{n ? "Melhorar" : "Aprender"}</Btn>}
          {tira && n > 0 && !s.fixed ? <Btn disabled={!c.podeDescer(s.id)} onClick={() => (sfx.click(), game.desce(s.id))}>Tirar 1 ponto</Btn> : n > 0 && <Btn onClick={() => place("s:" + s.id)}>{key ? `Na tecla ${key}: trocar` : "Pôr no atalho"}</Btn>}
        </footer>
      )}
    </aside>
  );
}

// ------------------------------------------------------------------ janela de habilidades: uma coisa por vez. Aba em cima, listas à esquerda, a escolhida grande à direita
// as duas subclasses lado a lado: o que cada uma faz e as habilidades que ela traz
function EscolheSub({ game, ver, feito }: { game: P["game"]; ver: (id: string) => void; feito: () => void }) {
  const c = game.ch, d = c.d, pode = d.livre || d.level >= SUB_NV, ouro = d.sub && !d.livre ? precoSub(d.level) : 0;
  return (
    <div className="hb-subs">
      {PATHS[d.cls]!.map((p) => {
        const m = MOLDE[d.cls]!.sub[p.id]!, sua = d.sub === p.id;
        return (
          <section key={p.id} className={sua ? "sua" : ""}>
            <h4>{p.name}</h4>
            <p>{p.text}</p>
            {sua ? <small className="good">É a sua subclasse.</small> : <Btn main disabled={!pode || d.gold < ouro} onClick={() => (sfx.click(), game.escolheSub(p.id, feito))}>{pode ? (ouro ? `Trocar por ${ouro.toLocaleString("pt-BR")} de ouro` : d.sub ? "Trocar para esta" : "Escolher") : `Abre no nível ${SUB_NV}`}</Btn>}
            <ul>{m.hab.map(([id, lv]) => <li key={id}><button onClick={() => (sfx.click(), ver(id))}><span className="pic"><Icon of="golpes" id={id} /></span><b>{SKILL[id].name}</b><small>{lv}</small></button></li>)}</ul>
          </section>
        );
      })}
    </div>
  );
}
export type AbaH = "classe" | "treino" | "sub" | PathId;
export function Skills({ game, hud, start, place, abre }: P & { start: StartRef; place: (ref: string) => void; abre?: AbaH }) {
  const c = game.ch, d = c.d, all = classSkills(d.cls).filter((s) => !s.soon), classica = c.classica, paths = classica ? [] : PATHS[d.cls] ?? [], minha = classica ? PATHS[d.cls]!.find((p) => p.id === d.sub) : undefined, ordem = (l: Skill[]) => l.sort((a, b) => a.lv - b.lv);
  const de = (k0: AbaH) => { const k = k0 === "sub" ? d.sub : k0; return ordem(all.filter((s) => (k === "treino" ? s.kind === "passive" : s.kind !== "passive" && (k === "classe" ? s.group === "basica" : s.group === k)))); }, gerais = ordem(all.filter((s) => s.kind !== "passive" && s.group === "geral"));
  const melhor = (k: AbaH) => { const l = de(k); return (l.find((s) => !c.canRaise(s.id)) ?? l[0] ?? all[0]).id; };
  const [aba, setAba] = useState<AbaH>(abre ?? "classe"), [sel, setSel] = useState(() => melhor(aba)), [troca, setTroca] = useState(false), [refaz, setRefaz] = useState(false), [tudo, setTudo] = useState(false);
  const vai = (k: AbaH) => (sfx.click(), setAba(k), setTroca(false), setSel(melhor(k)));
  const escolhe = aba === "sub" && (!minha || troca), via = aba === "sub" ? (escolhe ? undefined : minha) : paths.find((p) => p.id === aba), dons = via ? donsDe(d.cls).filter((q) => q.via === via.id && (!classica || !!abrePassiva(d.cls, via.id, q.id))) : [], armas = dons.find((q) => q.armas)?.armas ?? [];
  const dom = sel.startsWith("d:") ? DOM[sel.slice(2)] : undefined, chosen = dom ? undefined : SKILL[sel];
  const linha = (s: Skill) => <LinhaS key={s.id} game={game} hud={hud} s={s} sel={sel === s.id} pick={() => setSel(s.id)} start={start} />;
  const weapon = [...CLASS_ARMS[d.cls], ...(d.cls === "paladino" || d.cls === "guerreiro" ? ["escudo"] : [])], nomeTipo = (id: string) => DOM_ARMAS[id] ?? id;
  return (
    <div className="hbs">
      <nav className="hb-abas">
        {([["classe", nomeClasse(d.cls, d.ap)], ...(classica ? [["sub", minha?.short ?? "Subclasse"]] : paths.map((p) => [p.id, p.short])), ["treino", "Treino"]] as [AbaH, string][]).map(([k, t]) => (
          <button key={k} className={aba === k ? "on" : ""} aria-pressed={aba === k} onClick={() => vai(k)}>{t}</button>
        ))}
      </nav>

      <div className="hb-listas" key={aba}>
        {escolhe && <EscolheSub game={game} ver={setSel} feito={() => (setTroca(false), setSel(melhor("sub")))} />}
        {aba === "classe" && (
          <>
            <section className="larga"><header><h5>Habilidades</h5><Pontos n={hud.sp} /></header><ul>{de("classe").map(linha)}</ul></section>
            <section><header><h5>De todos</h5></header><ul>{gerais.map(linha)}</ul></section>
            <p className="mecanica"><b>{MECANICAS[d.cls].nome}</b>{MECANICAS[d.cls].desc}</p>
          </>
        )}
        {via && (
          <>
            <p className="hb-escolha">{via.text}</p>
            <section><header><h5>Habilidades</h5><Pontos n={hud.sp} /></header><ul>{de(via.id).map(linha)}</ul></section>
            <section>
              <header><h5>Passivas</h5>{!classica && d.level >= DOM_NV && <Pontos n={c.donsLivres} />}</header>
              <ul>{dons.map((q) => <LinhaD key={q.id} game={game} d={q} sel={sel === "d:" + q.id} pick={() => setSel("d:" + q.id)} />)}</ul>
              <div className="hb-armas"><span>{classica ? "Armas desta subclasse" : "Armas deste caminho"}</span>{armas.map((a) => <span key={a} className={`pic${a === c.armaTipo ? " na-mao" : ""}`} {...tipFor(() => <><h5>{nomeTipo(a)}</h5><p>{a === c.armaTipo ? "Na sua mão agora." : "Uma das armas deste caminho."} A Maestria deixa as habilidades daqui mais fortes com ela.</p></>)}><Icon of="itens" id={`${a}-aco`} label={nomeTipo(a)} /></span>)}</div>
            </section>
          </>
        )}
        {aba === "treino" && (
          <>
            <section>
              <header><h5>Armas</h5></header>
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
            </section>
            <section><header><h5>Do corpo</h5></header><ul>{de("treino").map((s) => <Linha key={s.id} id={s.id} nome={s.name} diz={c.passive(s.id) ? `Treino ${c.trainLv(s.id)}` : `Chega no nível ${s.lv}`} tem={c.passive(s.id)} abre={false} sel={sel === s.id} pick={() => setSel(s.id)} />)}</ul></section>
            <p className="mecanica">O treino sobe sozinho, a cada golpe que acerta. Armas parecidas dividem o mesmo. Monstro fraco só ensina até o nível dele mais 25.</p>
          </>
        )}
      </div>

      {dom ? <DetailD game={game} d={dom} tira={refaz} /> : <Detail game={game} hud={hud} s={chosen!} place={place} tira={refaz} />}
      {hud.level > 1 && aba !== "treino" && (
        <div className="hb-refaz">
          {refaz ? <><span>Escolha uma e use “Tirar 1 ponto”. É de graça.</span><button onClick={() => (sfx.click(), tudo ? (game.refazHabilidades(), setRefaz(false), setTudo(false)) : setTudo(true))}>{tudo ? "Confirmar: devolver tudo" : "Devolver tudo"}</button><button onClick={() => (sfx.click(), setRefaz(false), setTudo(false))}>Pronto</button></>
            : <>{aba === "sub" && minha && <button onClick={() => (sfx.click(), setTroca(!troca))}>{troca ? "Voltar" : "Trocar de subclasse"}</button>}<button onClick={() => (sfx.click(), setRefaz(true))}>Refazer pontos</button></>}
        </div>
      )}
    </div>
  );
}

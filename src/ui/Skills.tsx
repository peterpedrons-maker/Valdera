import { teclaDe } from "./atalhos";
import { nomeClasse } from "@/sim/data/aparencia";
import { tipoMira } from "@/sim/tiles";
import { MECANICAS } from "@/sim/data/mecanicas";
import { useState, type CSSProperties, type PointerEvent as PE } from "react";
import { sfx } from "@/game/audio";
import { montariaDe } from "@/sim/data/montarias";
import { CLASS_ARMS, EQUIP_TPLS } from "@/sim/data/items";
import { pedraDe } from "@/sim/data/pedras";
import { falaApoio } from "@/sim/data/apoio";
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

// ------------------------------------------------------------------ uma habilidade na lista: a coluna da esquerda é o nível em que ela chega
function Row({ game, hud, s, sel, pick, start, tira }: P & { s: Skill; sel: boolean; pick: () => void; start: StartRef; tira: boolean }) {
  const c = game.ch, passive = s.kind === "passive", has = passive ? c.passive(s.id) : c.skillLv(s.id) > 0, n = passive ? c.trainLv(s.id) : c.skillLv(s.id);
  const other = c.other(s), at = other ? s.altLv : s.lv, open = !has && other && !c.canRaise(s.id), longe = !has && (!at || at > c.d.level);
  const max = passive ? 100 : SKILL_MAX, up = !passive && !c.canRaise(s.id), key = has && !passive ? tecla(hud, s.id) : null;
  return (
    <li className={`sk${sel ? " on" : ""}${has ? "" : " no"}${longe ? " longe" : ""}${s.soon ? " soon" : ""}${up ? " sobe" : ""}`}>
      <span className="quando" title={`Chega no nível ${at ?? s.lv}`}>{at ?? "–"}</span>
      <button className="hit" onClick={() => (sfx.click(), pick())} aria-pressed={sel} aria-label={`${s.name}${has ? `, nível ${n}` : `, nível ${at ?? s.lv} do personagem`}`} onPointerDown={has && !passive ? start("s:" + s.id, "livro") : undefined}>
        <span className="pic">{s.soon ? <i className="lock" /> : <Icon of="golpes" id={s.id} />}{key && <kbd>{key}</kbd>}{!has && !s.soon && !open && <i className="lock" />}</span>
        <span className="txt">
          <b>{s.name}</b>
          {has && !s.fixed ? (
            <span className="lvl"><i>{!passive && <s style={{ width: `${(teto(c) / max) * 100}%` }} />}<u style={{ transform: `scaleX(${n / max})` }} /></i><em>{n}</em></span>
          ) : <small>{has ? TIPO[s.kind] : other && !s.altLv ? "só do caminho principal" : open ? "1 ponto pra abrir" : `chega no nível ${at}`}</small>}
        </span>
      </button>
      {tira && !passive && has && <button className="plus menos" disabled={!c.podeDescer(s.id)} aria-label={`Tirar um ponto de ${s.name}`} onClick={() => (pick(), sfx.click(), game.desce(s.id))}>−</button>}
      {up && <button className="plus" aria-label={`${n ? "Melhorar" : "Abrir"} ${s.name} (1 ponto)`} onClick={() => (pick(), sfx.click(), game.raise(s.id))}>+</button>}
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
  const c = game.ch, d = c.d, all = classSkills(d.cls), paths = PATHS[d.cls];
  const [tab, setTab] = useState<Tab>(hud.choose ? "caminhos" : "classe");
  const da = (k: Tab) => all.filter((s) => (k === "treino" ? s.kind === "passive" : k === "caminhos" ? isPath(s.group) && s.kind !== "passive" : s.group === "basica" || s.group === "geral")).sort((a, b) => a.lv - b.lv);
  const [sel, setSel] = useState((da(hud.choose ? "caminhos" : "classe")[0] ?? all[0]).id);
  const vai = (k: Tab) => (sfx.click(), setTab(k), setSel((da(k).find((s) => !c.canRaise(s.id)) ?? da(k)[0] ?? all[0]).id));
  const [sure, setSure] = useState<PathId | null>(null), [refaz, setRefaz] = useState(false), [tudo, setTudo] = useState(false);
  const list = (f: (s: Skill) => boolean) => all.filter(f).sort((a, b) => a.lv - b.lv).map((s) => <Row key={s.id} game={game} hud={hud} s={s} sel={sel === s.id} pick={() => setSel(s.id)} start={start} tira={refaz} />);
  const chosen = SKILL[sel], show = tab === "treino" ? chosen.kind === "passive" : tab === "caminhos" ? isPath(chosen.group) : chosen.group === "basica" || chosen.group === "geral";
  const weapon = [...CLASS_ARMS[d.cls], ...(d.cls === "paladino" || d.cls === "guerreiro" ? ["escudo"] : [])];
  return (
    <div className="skills">
      <nav className="tabs">
        {([["classe", "Da classe"], ["caminhos", "Caminhos"], ["treino", "Treino"]] as [Tab, string][]).map(([k, t]) => (
          <button key={k} className={tab === k ? "on" : ""} aria-pressed={tab === k} onClick={() => vai(k)}>
            {t}
            {k === "caminhos" && hud.choose && <b>!</b>}
          </button>
        ))}
        {hud.level > 1 && (refaz
          ? <><button className="refaz sim" onClick={() => (sfx.click(), tudo ? (game.refazHabilidades(), setRefaz(false), setTudo(false), setSure(null)) : setTudo(true))}>{tudo ? "Confirmar: devolver tudo" : "Devolver tudo"}</button><button className="refaz" onClick={() => (sfx.click(), setRefaz(false), setTudo(false))}>Pronto</button></>
          : <button className="refaz" {...tipFor(() => <><h5>Refazer habilidades</h5><p>Tire um ponto de cada vez, no −, ou devolva tudo e escolha o caminho de novo. Treino e atributos ficam. Por enquanto é de graça.</p></>)} onClick={() => (sfx.click(), setRefaz(true))}>Refazer pontos</button>)}
        <span className={`sp-left${hud.sp ? " has" : ""}`}><b>{hud.sp}</b>{hud.sp === 1 ? "ponto" : "pontos"}</span>
      </nav>

      <div className="pane">
        {tab === "classe" && (
          <div className="two">
            <section><h4>{nomeClasse(d.cls, d.ap)}</h4><ul>{list((s) => s.group === "basica")}</ul></section>
            <section><h4>Gerais</h4><ul>{list((s) => s.group === "geral")}</ul></section>
            <p className="mecanica"><b>{MECANICAS[d.cls].nome}</b>{MECANICAS[d.cls].desc}</p>
          </div>
        )}
        {tab === "caminhos" && (paths ? (
          <div className="two caminhos">
            {paths.map((p) => (
              <section key={p.id} className={d.path === p.id ? "main" : d.path ? "outro" : ""}>
                <h4>{p.short}{d.path === p.id && <small>principal</small>}{d.path && d.path !== p.id && <small>segundo caminho</small>}</h4>
                {d.path && d.path !== p.id && <p className="aviso-2">Você segue {paths.find((q) => q.id === d.path)!.art} {paths.find((q) => q.id === d.path)!.short}. As cinco primeiras daqui abrem no nível 15, 25, 30, 40 e 60, por 1 ponto cada. Quer este como principal? Use Refazer pontos, que é de graça.</p>}
                {!d.path && (
                  <div className="choice">
                    <p>{p.text}</p>
                    <p className="aviso-2">As habilidades do caminho escolhido chegam no nível 5. As do outro, só do 15 em diante.</p>
                    <Btn small main={sure !== p.id} disabled={!hud.choose} onClick={() => (sure === p.id ? game.choosePath(p.id) : setSure(p.id))}>{!hud.choose ? "Escolha no nível 5" : sure === p.id ? "Confirmar: é pra valer" : `Seguir ${p.art} ${p.short}`}</Btn>
                  </div>
                )}
                <ul>{list((s) => s.group === p.id)}</ul>
              </section>
            ))}
          </div>
        ) : <p className="none">Os caminhos do {nomeClasse(d.cls, d.ap)} ainda vão ser escritos. Por enquanto, gaste os pontos nas habilidades da classe.</p>)}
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
              <ul>{list((s) => s.kind === "passive")}</ul>
              {!all.some((s) => s.kind === "passive") && <p className="dim">As passivas desta classe ainda vão ser escritas.</p>}
            </section>
          </div>
        )}
      </div>
      {show && <Detail game={game} hud={hud} s={chosen} place={place} />}
    </div>
  );
}

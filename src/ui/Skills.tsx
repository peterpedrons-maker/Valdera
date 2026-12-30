import { nomeClasse } from "@/sim/data/aparencia";
import { tipoMira } from "@/sim/tiles";
import { MECANICAS } from "@/sim/data/mecanicas";
import { useEffect, useState, type CSSProperties, type PointerEvent as PE } from "react";
import { sfx } from "@/game/audio";
import { CLASS_ARMS } from "@/sim/data/items";
import { pedraDe } from "@/sim/data/pedras";
import { falaApoio } from "@/sim/data/apoio";
import { PATHS, SKILL, SKILL_MAX, TRAIN_ACC, TRAIN_DMG, TRAIN_NAME, classSkills, describe, isPath, nextLevel, skillCd, skillMp, trainNeed, trainSpeed, type PathId, type Skill } from "@/sim/data/skills";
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
          {n > 0 && !s.fixed && <span>nível {n}</span>}
        </p>
      )}
      <p>{describe(s, lv)}</p>
      {s.id === "retorno" && <p className="good">Marcado agora: {pedraDe(game.ch.d.lar).nome}.</p>}
      {!s.soon && falaApoio(s.id, lv) && <p className="pro-grupo">{falaApoio(s.id, lv)}</p>}
      {!s.soon && tipoMira(s) && <p className="dim">Você escolhe o lugar: segure a tecla pra mirar com o mouse e solte pra usar. No toque, toque aqui e depois no chão.</p>}
      {s.soon && <p className="dim">Chega no nível {s.lv}. Ainda não dá pra usar nesta versão.</p>}
    </>
  );
}

// ------------------------------------------------------------------ uma habilidade na lista
function Row({ game, s, sel, pick, start }: P & { s: Skill; sel: boolean; pick: () => void; start: StartRef }) {
  const c = game.ch, passive = s.kind === "passive", has = passive ? c.passive(s.id) : c.skillLv(s.id) > 0, n = passive ? c.trainLv(s.id) : c.skillLv(s.id);
  const other = c.other(s), at = other ? s.altLv : s.lv, open = !has && other && !c.canRaise(s.id);
  const max = passive ? 100 : SKILL_MAX, up = !passive && !c.canRaise(s.id);
  return (
    <li className={`sk${sel ? " on" : ""}${has ? "" : " no"}${s.soon ? " soon" : ""}`}>
      <button className="hit" onClick={() => (sfx.click(), pick())} aria-pressed={sel} aria-label={`${s.name}${has ? `, nível ${n}` : `, nível ${at ?? s.lv} do personagem`}`} onPointerDown={has && !passive ? start("s:" + s.id, "livro") : undefined} {...tipFor(() => <SkillInfo game={game} s={s} />)}>
        <span className="pic">{s.soon ? <i className="lock" /> : <Icon of="golpes" id={s.id} />}</span>
        <span className="txt">
          <b>{s.name}</b>
          {has && !s.fixed ? (
            <span className="lvl"><i><u style={{ transform: `scaleX(${n / max})` }} /></i>{n}</span>
          ) : has ? <small>sem níveis</small> : <small>{other && !s.altLv ? "só do caminho principal" : open ? "1 ponto pra abrir" : `nível ${at}`}</small>}
        </span>
      </button>
      {up && <button className="plus" aria-label={`Melhorar ${s.name}`} onClick={() => (pick(), game.raise(s.id))}>+</button>}
    </li>
  );
}

// ------------------------------------------------------------------ painel da escolhida
function Detail({ game, hud, s, place }: P & { s: Skill; place: (ref: string) => void }) {
  const c = game.ch, passive = s.kind === "passive", n = c.skillLv(s.id), why = c.canRaise(s.id), next = n && n < SKILL_MAX && !s.fixed ? nextLevel(s, n) : [];
  return (
    <div className="detail">
      <span className="pic">{s.soon ? <i className="lock" /> : <Icon of="golpes" id={s.id} />}</span>
      <div>
        <SkillInfo game={game} s={s} />
        {next.length > 0 && (
          <p className="next">
            {next.map(([k, a, b]) => <span key={k}>{k} {a} <em>▸ {b}</em></span>)}
          </p>
        )}
        {!s.soon && !passive && (
          <div className="row">
            {!s.fixed && <Btn small main disabled={!!why} onClick={() => game.raise(s.id)}>{n ? "Melhorar" : "Abrir"} (1 ponto)</Btn>}
            {n > 0 && <Btn small onClick={() => place("s:" + s.id)}>Pôr no atalho</Btn>}
            {!s.fixed && why && hud.sp > 0 && <span className="dim">{why}</span>}
          </div>
        )}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ janela de habilidades
export function Skills({ game, hud, start, place }: P & { start: StartRef; place: (ref: string) => void }) {
  const c = game.ch, d = c.d, all = classSkills(d.cls), paths = PATHS[d.cls];
  const [tab, setTab] = useState<Tab>(hud.choose ? "caminhos" : "classe");
  const [sel, setSel] = useState(all[0].id);
  const [sure, setSure] = useState<PathId | null>(null), [refaz, setRefaz] = useState(false);
  useEffect(() => { if (!refaz) return; const t = setTimeout(() => setRefaz(false), 10000); return () => clearTimeout(t); }, [refaz]);
  const list = (f: (s: Skill) => boolean) => all.filter(f).sort((a, b) => a.lv - b.lv).map((s) => <Row key={s.id} game={game} hud={hud} s={s} sel={sel === s.id} pick={() => setSel(s.id)} start={start} />);
  const chosen = SKILL[sel], show = tab === "treino" ? chosen.kind === "passive" : tab === "caminhos" ? isPath(chosen.group) : chosen.group === "basica" || chosen.group === "geral";
  const weapon = [...CLASS_ARMS[d.cls], ...(d.cls === "paladino" ? ["escudo"] : [])];
  return (
    <div className="skills">
      <nav className="tabs">
        {([["classe", "Da classe"], ["caminhos", "Caminhos"], ["treino", "Treino"]] as [Tab, string][]).map(([k, t]) => (
          <button key={k} className={tab === k ? "on" : ""} aria-pressed={tab === k} onClick={() => (sfx.click(), setTab(k))}>
            {t}
            {k === "caminhos" && hud.choose && <b>!</b>}
          </button>
        ))}
        {hud.level > 1 && <button className={`refaz${refaz ? " sim" : ""}`} {...tipFor(() => <><h5>Refazer habilidades</h5><p>Devolve todos os pontos e deixa escolher o caminho de novo. Treino e atributos ficam. Por enquanto é de graça.</p></>)} onClick={() => (sfx.click(), refaz ? (game.refazHabilidades(), setRefaz(false), setSure(null)) : setRefaz(true))}>{refaz ? "Confirmar: devolver tudo" : "Refazer pontos"}</button>}
        <span className={`sp-left${hud.sp ? " has" : ""}`}>{hud.sp === 1 ? "1 ponto" : `${hud.sp} pontos`}</span>
      </nav>

      <div className="pane">
        {tab === "classe" && (
          <div className="two">
            <p className="mecanica"><b>{MECANICAS[d.cls].nome}</b>{MECANICAS[d.cls].desc}</p>
            <section><h4>{nomeClasse(d.cls, d.ap)}</h4><ul>{list((s) => s.group === "basica")}</ul></section>
            <section><h4>Gerais</h4><ul>{list((s) => s.group === "geral")}</ul></section>
          </div>
        )}
        {tab === "caminhos" && (paths ? (
          <div className="two">
            {paths.map((p) => (
              <section key={p.id} className={d.path === p.id ? "main" : ""}>
                <h4>{p.short}{d.path === p.id && <small>principal</small>}{d.path && d.path !== p.id && <small>até a metade</small>}</h4>
                {!d.path && (
                  <div className="choice">
                    <p>{p.text}</p>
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
                      <span className="pic"><Icon of="golpes" id={id} /></span>
                      <div>
                        <b>{TRAIN_NAME[id]} <em>{lv}</em></b>
                        <i style={{ "--k": k / need } as CSSProperties}><u /></i>
                        <small>{id === c.weaponTrain && <span className="held">Na mão · </span>}{id === "escudo" ? "Sobe quando você bloqueia" : `${k.toLocaleString("pt-BR")} de ${need.toLocaleString("pt-BR")} golpes`}</small>
                        {id !== "escudo" && <small className="good">+{(lv * TRAIN_DMG).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% de dano, +{Math.round(lv * TRAIN_ACC)} de precisão{trainSpeed(lv) ? `, +${trainSpeed(lv)}% de velocidade` : ""}</small>}
                        {id === "escudo" && <small className="good">+{(lv * 0.1).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% de chance de bloquear</small>}
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className="dim">Cada arma tem o seu treino, que sobe a cada golpe que acerta. Monstro fraco só ensina até certo ponto: o nível dele mais 25.</p>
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

import { useMemo, useState } from "react";
import type { Game, Hud } from "@/game/Game";
import { CLASSES } from "@/sim/data/classes";
import { MAPAS, MASMORRAS, RAROS } from "@/sim/data/bestiario";
import { MONSTERS } from "@/sim/data/monsters";
import type { ClassId } from "@/sim/types";
import { PATHS } from "@/sim/data/skills";
import { ITEM_TPL } from "@/sim/data/items";
import { armasDe, laminasDe, roupasDe, type Opcao } from "@/sim/prova";
import { Btn, Check, Face } from "./kit";

// Campo de Prova: escolhe um monstro de qualquer mapa e solta no pátio. Também é o rascunho do Bestiário.
const CAVES = ["ratazana", "morcego", "aranha", "esqueleto", "aranha-mae", "lobo-alfa", "rei-sepulto"];
export const GROUPS = [
  ...MAPAS.map((m) => ({ name: m.nome, nv: `${m.nv[0]}–${m.nv[1]}`, ids: [...Object.values(MONSTERS).filter((t) => t.map === m.nome && !t.rare).map((t) => t.id), ...RAROS.filter((r) => r.map === m.nome).map((r) => r.id)] })),
  ...MASMORRAS.map((m) => ({ name: m.nome, nv: m.nv.join("–"), ids: m.ids })),
  { name: "Cavernas do Vale", nv: "2–19", ids: CAVES },
];

export function Prova({ game, hud }: { game: Game; hud: Hud }) {
  const [g, setG] = useState(1);
  const [id, setId] = useState(GROUPS[1].ids[0]);
  const t = MONSTERS[id], [lo, hi] = t.levels;
  const [lv, setLv] = useState(lo);
  const [n, setN] = useState(1);
  const [match, setMatch] = useState(true);
  const [ossos, setOssos] = useState(false);
  const cls = game.ch.d.cls;
  // roupa e arma escolhidas ("" = a melhor do nível); escolher algo acima do seu nível leva você até ele
  const { roupa = "", arma = "", outra = false, via = 0 } = game.provaVeste;
  const veste = (c: ClassId, lv: number, r = roupa, a = arma, q = outra, v = via) => {
    const nome = roupasDe(cls).find((k) => k.id === r)?.nome; // o mesmo conjunto existe em cada classe
    const R = roupasDe(c).find((k) => (k.id === r || k.nome === nome) && k.nivel <= lv), A = laminasDe(c, q).find((k) => k.id === a && k.nivel <= lv);
    game.provaVeste = { roupa: R?.id, arma: A?.id, outra: q, via: v };
    game.become(c, lv);
  };
  const nivel = (l: Opcao[], v: string) => Math.max(hud.level, l.find((k) => k.id === v)?.nivel ?? 1);
  const list = useMemo(() => GROUPS[g].ids.map((k) => MONSTERS[k]), [g]);
  const pick = (k: string) => {
    const q = MONSTERS[k];
    setId(k);
    setLv(Math.round((q.levels[0] + q.levels[1]) / 2));
    setN(q.behavior === "pack" && !q.rare && !q.boss ? 3 : 1);
  };
  const go = (d: number) => {
    const k = (g + d + GROUPS.length) % GROUPS.length;
    setG(k);
    pick(GROUPS[k].ids[0]);
  };
  return (
    <div className="prova">
      <div className="maps">
        <button className="step" aria-label="Mapa anterior" onClick={() => go(-1)}>‹</button>
        <select aria-label="Mapa" value={g} onChange={(e) => go(+e.target.value - g)}>
          {GROUPS.map((q, i) => <option key={q.name} value={i}>{q.name} ({q.nv})</option>)}
        </select>
        <button className="step" aria-label="Próximo mapa" onClick={() => go(1)}>›</button>
      </div>
      <div className="foes" role="radiogroup" aria-label="Monstro">
        {list.map((m) => (
          <button key={m.id} role="radio" aria-checked={m.id === id} className={`${m.id === id ? "on" : ""}${m.rare || m.boss ? " rare" : ""}`} onClick={() => pick(m.id)}>
            <Face id={m.rare ? m.id : m.body ?? m.id} />
            <span>{m.name}</span>
          </button>
        ))}
      </div>
      <p className="how"><b>{t.name}</b> {t.how}.</p>
      <div className="dials">
        <label>Nível do monstro <b>{lv}</b><input type="range" min={lo} max={Math.max(hi, lo)} value={lv} disabled={lo === hi} onChange={(e) => setLv(+e.target.value)} /></label>
        <label>Quantos <b>{n}</b><input type="range" min={1} max={6} value={n} onChange={(e) => setN(+e.target.value)} /></label>
      </div>
      <div className="row">
        <Btn main onClick={() => game.release(id, lv, n, match)}>Soltar</Btn>
        <Btn onClick={() => game.clearMobs()}>Limpar</Btn>
        <Btn onClick={() => game.release("boneco-treino", hud.level, 1, false)}>Boneco de treino</Btn>
      </div>
      <hr />
      <div className="who" role="radiogroup" aria-label="Sua classe">
        {(Object.keys(CLASSES) as ClassId[]).map((c) => (
          <button key={c} role="radio" aria-checked={c === cls} className={c === cls ? "on" : ""} onClick={() => veste(c, hud.level)}>{CLASSES[c].name}</button>
        ))}
      </div>
      <label className="mine">Seu nível <b>{hud.level}</b><input type="range" min={1} max={100} value={hud.level} onChange={(e) => veste(cls, +e.target.value)} /></label>
      <div className="veste">
        <label>Roupa
          <select value={roupa} onChange={(e) => veste(cls, nivel(roupasDe(cls), e.target.value), e.target.value)}>
            <option value="">A melhor do seu nível</option>
            {roupasDe(cls).map((k) => <option key={k.id} value={k.id}>{k.nivel} · {k.nome}</option>)}
          </select>
        </label>
        <label>Arma
          <select value={arma} onChange={(e) => veste(cls, nivel(laminasDe(cls, outra), e.target.value), roupa, e.target.value)}>
            <option value="">A melhor do seu nível</option>
            {laminasDe(cls, outra).map((k) => <option key={k.id} value={k.id}>{k.nivel} · {k.nome}</option>)}
          </select>
        </label>
      </div>
      <div className="who" role="radiogroup" aria-label="Tipo de arma">
        {armasDe(cls).map((k, i) => <button key={k} role="radio" aria-checked={Number(outra) === i} className={Number(outra) === i ? "on" : ""} onClick={() => veste(cls, hud.level, roupa, arma, i)}>{ITEM_TPL[`${k}-ferro`].name.replace(/ de .*$/, "")}</button>)}
      </div>
      {hud.level >= 5 && (
        <div className="who" role="radiogroup" aria-label="Caminho">
          {PATHS[cls]!.map((k, i) => <button key={k.id} role="radio" aria-checked={via === i} className={via === i ? "on" : ""} onClick={() => veste(cls, hud.level, roupa, arma, outra, i)}>{k.name}</button>)}
        </div>
      )}
      <Check on={ossos} onChange={() => (setOssos(!ossos), game.verEsqueleto(!ossos))}>Ver o esqueleto (azul: esquerda, vermelho: direita)</Check>
      <Check on={match} onChange={() => setMatch(!match)}>Ficar no nível do monstro ao soltar</Check>
    </div>
  );
}

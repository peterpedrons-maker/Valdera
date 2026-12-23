import { useMemo, useState } from "react";
import type { Game, Hud } from "@/game/Game";
import { CLASSES } from "@/sim/data/classes";
import { MAPAS, RAROS } from "@/sim/data/bestiario";
import { MONSTERS } from "@/sim/data/monsters";
import type { ClassId } from "@/sim/types";
import { Btn, Check, Face } from "./kit";

// Campo de Prova: escolhe um monstro de qualquer mapa e solta no pátio. Também é o rascunho do Bestiário.
const CAVES = ["ratazana", "morcego", "aranha", "esqueleto", "aranha-mae", "lobo-alfa", "rei-sepulto"];
const GROUPS = [
  ...MAPAS.map((m) => ({ name: m.nome, nv: `${m.nv[0]}–${m.nv[1]}`, ids: [...Object.values(MONSTERS).filter((t) => t.map === m.nome && !t.rare).map((t) => t.id), ...RAROS.filter((r) => r.map === m.nome).map((r) => r.id)] })),
  { name: "Cavernas do Vale", nv: "2–19", ids: CAVES },
];

export function Prova({ game, hud }: { game: Game; hud: Hud }) {
  const [g, setG] = useState(1);
  const [id, setId] = useState(GROUPS[1].ids[0]);
  const t = MONSTERS[id], [lo, hi] = t.levels;
  const [lv, setLv] = useState(lo);
  const [n, setN] = useState(1);
  const [match, setMatch] = useState(true);
  const cls = game.ch.d.cls;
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
      </div>
      <hr />
      <div className="who" role="radiogroup" aria-label="Sua classe">
        {(Object.keys(CLASSES) as ClassId[]).map((c) => (
          <button key={c} role="radio" aria-checked={c === cls} className={c === cls ? "on" : ""} onClick={() => game.become(c, hud.level)}>{CLASSES[c].name}</button>
        ))}
      </div>
      <label className="mine">Seu nível <b>{hud.level}</b><input type="range" min={1} max={100} value={hud.level} onChange={(e) => game.become(cls, +e.target.value)} /></label>
      <Check on={match} onChange={() => setMatch(!match)}>Ficar no nível do monstro ao soltar</Check>
    </div>
  );
}

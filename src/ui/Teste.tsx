import { useState } from "react";
import type { Game, Hud } from "@/game/Game";
import { ITEM_TPL } from "@/sim/data/items";
import { MONSTERS } from "@/sim/data/monsters";
import { MAX_LEVEL } from "@/sim/progression";
import { armasDe } from "@/sim/prova";
import type { Vida } from "@/sim/vestido";
import { GROUPS } from "./Prova";
import { Btn, Face } from "./kit";

const PECAS: [Vida, string, string][] = [["medio", "Equipamento médio", "Raro, +5, sem runas"], ["bom", "Bom", "Heroico, +8, duas runas por peça e todos os acessórios"], ["melhor", "O melhor", "Lendário, +15, três runas por peça, tudo no máximo"]];
// MUNDO DE TESTE: o nível (a roupa acompanha), que equipamento, a arma e quem invocar. Só isso (dono, 01/01/2027). Quem decide é o servidor (sim/teste.ts)
export function Teste({ game, hud }: { game: Game; hud: Hud }) {
  const cls = game.ch.d.cls, armas = armasDe(cls), usa = armas.findIndex((k) => game.ch.d.equip.weapon?.tpl.startsWith(k + "-"));
  const [nv, setNv] = useState(hud.level), [g, setG] = useState(0), [id, setId] = useState(GROUPS[0].ids[0]), [lv, setLv] = useState<number | null>(null), [n, setN] = useState(3), [erro, setErro] = useState("");
  const t = MONSTERS[id], quantos = t.boss ? 1 : n, alvo = lv ?? nv;
  const pede = (a: string, args: unknown[] = []) => (setErro(""), game.teste(a, args, (r) => setErro(r.ok ? "" : r.reason ?? "")));
  const peca = game.ch.d.peca ?? "medio", muda = (v: number, arma = Math.max(0, usa), p: Vida = peca) => pede("testeNivel", [v, arma, p]);
  const mapa = (k: number) => { const q = (k + GROUPS.length) % GROUPS.length; setG(q), setId(GROUPS[q].ids[0]); };
  const solta = () => { if (nv !== hud.level) setNv(hud.level); };
  return (
    <div className="prova">
      <label className="mine">Seu nível <b>{nv}</b><input type="range" min={1} max={MAX_LEVEL} value={nv} onChange={(e) => setNv(+e.target.value)} onPointerUp={() => nv !== hud.level && muda(nv)} onKeyUp={() => nv !== hud.level && muda(nv)} onBlur={solta} /></label>
      <div className="who" role="radiogroup" aria-label="Sua arma">
        {armas.map((k, i) => <button key={k} role="radio" aria-checked={usa === i} className={usa === i ? "on" : ""} onClick={() => muda(hud.level, i)}>{ITEM_TPL[`${k}-ferro`].name.replace(/ de .*$/, "")}</button>)}
      </div>
      <div className="who" role="radiogroup" aria-label="Seu equipamento">
        {PECAS.map(([k, nome, diz]) => <button key={k} role="radio" aria-checked={peca === k} className={peca === k ? "on" : ""} title={diz} onClick={() => muda(hud.level, Math.max(0, usa), k)}>{nome}</button>)}
      </div>
      <hr />
      <div className="maps">
        <button className="step" aria-label="Lugar anterior" onClick={() => mapa(g - 1)}>‹</button>
        <select aria-label="Lugar" value={g} onChange={(e) => mapa(+e.target.value)}>{GROUPS.map((q, i) => <option key={q.name} value={i}>{q.name} ({q.nv})</option>)}</select>
        <button className="step" aria-label="Próximo lugar" onClick={() => mapa(g + 1)}>›</button>
      </div>
      <div className="foes" role="radiogroup" aria-label="Inimigo">
        {GROUPS[g].ids.map((k) => MONSTERS[k]).map((m) => (
          <button key={m.id} role="radio" aria-checked={m.id === id} className={`${m.id === id ? "on" : ""}${m.rare || m.boss ? " rare" : ""}`} onClick={() => setId(m.id)}><Face id={m.rare ? m.id : m.body ?? m.id} /><span>{m.name}</span></button>
        ))}
      </div>
      <div className="dials">
        <label>Nível do inimigo <b>{alvo}</b><input type="range" min={1} max={MAX_LEVEL} value={alvo} onChange={(e) => setLv(+e.target.value)} /></label>
        <label>Quantos <b>{quantos}</b><input type="range" min={1} max={10} value={quantos} disabled={!!t.boss} onChange={(e) => setN(+e.target.value)} /></label>
      </div>
      <div className="row">
        <Btn main onClick={() => pede("testeSolta", [id, alvo, quantos])}>Invocar</Btn>
        <Btn onClick={() => pede("testeLimpa")}>Limpar</Btn>
        <Btn onClick={() => pede("testeSolta", ["boneco-treino", hud.level, 1])}>Boneco de treino</Btn>
      </div>
      <div className="row">
        <Btn onClick={() => pede("testeCura")}>Curar e zerar recargas</Btn>
        <Btn onClick={() => pede("testeCampo")}>Voltar pro meio</Btn>
      </div>
      {erro && <p className="how" role="status">{erro}</p>}
    </div>
  );
}

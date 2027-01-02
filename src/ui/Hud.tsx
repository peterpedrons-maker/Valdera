import { focoDe } from "./foco";
import { donoDe, licaoAgora } from "@/sim/data/people";
import { acha, vai } from "./Onde";
import { ehGM } from "@/sim/social/regras";
import { EscudoPvp } from "./sinais";
import { REGRA_TEXTO } from "@/sim/pvp";
import { junta, rascunho } from "./citar";
import type { LogLine } from "@/game/Game";
import { sfx } from "@/game/audio";
import { citado, corItem } from "@/sim/stats";
import type { ItemInstance } from "@/sim/types";
import { Comparada } from "./Windows";
import { MARCOS, PEDRAS, PORTAL_GRUPO } from "@/sim/data/pedras";
import { PORTAO_TERRA } from "@/sim/data/terreno";
import { pintaSinal, sinalDe } from "./sinais";
import { Elem, Impeto, Losangos, Males, Medidor, Posturas } from "./Mecanica";
import { useEffect, useRef, useState , type CSSProperties } from "react";
import type { Game, Hud } from "@/game/Game";
import { ITEM_TPL, iconOf } from "@/sim/data/items";
import { SKILL, describe } from "@/sim/data/skills";
import { DOM, domDesc } from "@/sim/data/talentos";
import { BAR, FILEIRAS, descDe, lugarDe } from "@/sim/character";
import { ferozVale } from "@/sim/data/spots";
import { atalhoAgora, colunasUsadas, medidas, mudaLargura, paginas, sozinha, useLargura, usaCtrl, deFabrica, doMouse, mudaBarras, poeTecla, teclaDe, trocaTeclas, useBarras, usadas, useTeclas, useTroca, voltaTeclas, teclaLivre } from "./atalhos";
import { Btn, Bar, Giro, Icon, hideTip, tipFor, Face } from "./kit";
import { SkillInfo, type StartRef } from "./Skills";
import { ILLS } from "@/game/perigo";
import { COR_CANAL } from "@/game/social";
import type { Canal } from "@/sim/social/tipos";
import type { WinId } from "./Windows";
import { OFICIOS } from "@/sim/data/oficios";

// os sinais do minimapa, afastados o bastante pra nenhum cobrir o outro (a pedra e quem trabalha do lado dela). Só se refaz quando muda o mapa ou o tamanho: assim não treme andando
type Solto<T> = T & { X: number; Z: number };
let soltos: { ch: string; l: Solto<{ s?: unknown; x: number; z: number }>[] } = { ch: "", l: [] };
function sinaisSoltos<T extends { s?: unknown; x: number; z: number }>(ch: string, d: number, lista: () => T[]): Solto<T>[] {
  if (soltos.ch === ch) return soltos.l as Solto<T>[];
  const l = lista().filter((q) => q.s).map((q) => ({ ...q, X: q.x, Z: q.z }));
  for (let v = 0; v < 12; v++) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], dx = b.X - a.X || 0.01, dz = b.Z - a.Z || 0.01; if (Math.abs(dx) > d || Math.abs(dz) > d) continue; const h = Math.hypot(dx, dz); if (h < d) { const f = (d - h) / 2 / h; (a.X -= dx * f), (a.Z -= dz * f), (b.X += dx * f), (b.Z += dz * f); } }
  return (soltos = { ch, l }).l as unknown as Solto<T>[];
}

// Tudo que fica sempre na tela, por cima do mapa.
export type P = { game: Game; hud: Hud };

const left = (t: number) => (t > 60 ? `${Math.ceil(t / 60)} min` : `${Math.ceil(t)} s`);
export function Me({ game, hud }: P) {
  const topo = !Number.isFinite(hud.xpNeed), xp = topo ? 1 : hud.xpNeed ? hud.xp / hud.xpNeed : 0;
  return (
    <div className="me">
      <div className="face">
        {game.portrait && <img src={game.portrait} alt="" />}
        <i />
        <b title={`Nível ${hud.level}`}>{hud.level}</b>
      </div>
      <div className="vitals">
        <strong>{hud.name}</strong>
        <Bar kind="hp" now={hud.hp} max={hud.hpMax}>{hud.hp} / {hud.hpMax}</Bar>
        {hud.classe === "guerreiro" ? <Impeto hud={hud} /> : <Bar kind="mp" now={hud.mp} max={hud.mpMax}>{hud.mp} / {hud.mpMax}</Bar>}
        <Medidor hud={hud} />
        {hud.classe === "guerreiro" && <Posturas game={game} hud={hud} />}
        <Bar kind="xp" now={xp} max={1}>{topo ? "nível máximo" : `${(xp * 100).toFixed(1)}%`}</Bar>
      </div>
      <div className="buffs">
        {hud.buffs.map((b) => (
          <span key={b.id + (b.de ?? "")} className={b.de ? "de-amigo" : undefined} {...tipFor(() => <><h5>{b.name}</h5><p>{b.de ? game.world.apoios.diz(b.id) : DOM[b.id] ? domDesc(DOM[b.id], game.ch.d.dons?.[b.id] ?? 1) : describe(SKILL[b.id], Math.max(1, game.ch.skillLv(b.id)))}</p>{b.de && <p className="dim">Quem deu: {b.de}</p>}<p className="dim">{b.de && SKILL[b.id]?.kind === "song" ? "Enquanto a canção tocar por perto" : b.left > 1e5 ? "Toca até você parar ou trocar" : `Acaba em ${left(b.left)}`}</p></>)}>
            <Icon of="golpes" id={b.id} label={b.name} />
            <b>{b.n ? `×${b.n}` : b.left > 1e5 || (b.de && SKILL[b.id]?.kind === "song") ? "♪" : left(b.left).replace(" min", "m")}</b>
          </span>
        ))}
        {hud.mesa.map((q) => (
          <span key={q.id} {...tipFor(() => <><h5>{ITEM_TPL[q.id].name}</h5><p>{ITEM_TPL[q.id].desc!.split(". ")[0]}</p><p className="dim">Acaba em {left(q.t)}</p></>)}>
            <Icon of="itens" id={iconOf(q.id)} label={ITEM_TPL[q.id].name} />
            <b>{left(q.t).replace(" min", "m")}</b>
          </span>
        ))}
        {hud.ills.map((q) => ILLS[q.id] && (
          <span key={q.id} className="ill" style={{ color: ILLS[q.id].color }} {...tipFor(() => <><h5>{ILLS[q.id].name}</h5><p>{ILLS[q.id].text}</p></>)}>
            {ILLS[q.id].name}{q.n > 1 && ` ×${q.n}`}<b>{Math.ceil(q.left)}</b>
          </span>
        ))}
      </div>
    </div>
  );
}

// cor do nível do monstro perto do seu: cinza não rende, vermelho é perigo
export const threat = (mob: number, me: number) => (mob - me >= 5 ? "#ff6a52" : mob - me >= 2 ? "#ffb050" : mob - me >= -3 ? "#f6e6a8" : "#a8a49a");

export function Target({ game, hud }: P) {
  const t = hud.target;
  if (!t || t.id === hud.luta?.id) return null; // o chefe tem a barra dele, no topo
  return (
    <div className={`target fine${t.rare ? " rare" : ""}`} {...tipFor(() => <><h5>{t.name}</h5>{t.how && <p>{t.how}.</p>}</>)}>
      <Face id={t.kind} />
      <div>
        <strong>
          {t.name} <em style={{ color: threat(t.level, hud.level) }}>nível {t.level}</em>
        </strong>
        <Bar kind="foe" now={t.hp} max={t.hpMax}>{t.hp.toLocaleString("pt-BR")} / {t.hpMax.toLocaleString("pt-BR")}</Bar>
        {t.brechas !== null && <Losangos cls={hud.classe} n={t.brechas} />}
        {t.elem && <Elem e={t.elem} />}
        <Males l={t.males} />
        {t.em && <small className={`batendo${t.em === "você" ? " voce" : ""}`}>batendo em {t.em}</small>}
        {hud.manso && <button className="manso" onClick={() => game.alternaManso()} {...tipFor(() => <><h5>Só marcado</h5><p>Suas habilidades vão nele, sem golpe automático e sem correr atrás. Clique aqui, ou nele com o botão esquerdo, pra atacar.</p></>)}>só marcado</button>}
      </div>
      <button className="x" aria-label="Largar o alvo" onClick={() => game.dropTarget()} />
    </div>
  );
}

const DOT: Record<string, string> = { outro: "#e8f0ff", grupo: "#5aa0ff", mob: "#ff9a4a", angry: "#ff3320", npc: "#8fdcff", mineracao: "#c8b8a8", lenhador: "#c8925a", ervas: "#a8e86a", pesca: "#6ad0ff" };
export function MiniMap({ game, hud, size, onMap }: P & { size: number; onMap: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const span = game.mini.ox > 0 ? 44 : 64; // metros visíveis
  useEffect(() => {
    const c = ref.current!.getContext("2d")!, S = size * 2, k = S / span, mp = game.mini;
    c.imageSmoothingEnabled = true;
    c.fillStyle = mp.ox > 0 ? "#120f12" : "#1f3322";
    c.fillRect(0, 0, S, S);
    const ox = hud.x - span / 2, oz = hud.z - span / 2;
    c.drawImage(mp.canvas, ox - mp.ox, oz - mp.oz, span, span, 0, 0, S, S);
    c.lineWidth = 2;
    c.strokeStyle = "#1a0f08";
    c.textAlign = "center";
    c.textBaseline = "middle";
    // a área de cada missão, por baixo de tudo, com o número dela
    if (mp.ox <= 0) for (const q of [focoDe(game, hud, hud.mapa)]) for (const a of q?.areas[hud.mapa] ?? []) { const x = (a.x - ox) * k, y = (a.z - oz) * k, r = a.r * k; if (x + r < 0 || y + r < 0 || x - r > S || y - r > S) continue; c.beginPath(), c.arc(x, y, r, 0, 7), (c.fillStyle = q!.dia ? "#3f8fe033" : "#ff6a5855"), c.fill(), (c.lineWidth = 3), (c.strokeStyle = q!.dia ? "#7cc4ffb0" : "#ffb8a8d0"), c.stroke(); }
    (c.lineWidth = 2), (c.strokeStyle = "#1a0f08");
    const postos = new Set<string>();
    // quem vende, forja, guarda, leva, e a Pedra de Retorno: por baixo de tudo que se mexe
    if (!(mp.ox > 0)) for (const q of sinaisSoltos(hud.mapa + k.toFixed(3) + game.moradores.length, (size < 100 ? 27 : 35) / k, () => [...game.moradores.map((n) => ({ s: sinalDe(n.id), x: n.x, z: n.z })), ...PEDRAS.map((p) => ({ s: "pedra" as const, x: p.x, z: p.z })), ...MARCOS.map((p) => ({ s: "viagem" as const, x: p.x, z: p.z })), ...PORTAL_GRUPO.map((p) => ({ s: "portal" as const, x: p.x, z: p.z })), { s: "terreno" as const, x: PORTAO_TERRA.x, z: PORTAO_TERRA.z }])) {
      const x = (q.X - ox) * k, y = (q.Z - oz) * k;
      if (q.s && Math.hypot(x - S / 2, y - S / 2) < S / 2 - 20) pintaSinal(c, q.s, x, y, size < 100 ? 13 : 17), postos.add(`${Math.round(q.x)},${Math.round(q.z)}`);
    }
    for (const d of hud.dots) {
      if (d.k === "npc" && postos.has(`${Math.round(d.x)},${Math.round(d.z)}`)) continue; // já tem o sinal do que ele faz
      let x = (d.x - ox) * k - S / 2, y = (d.z - oz) * k - S / 2;
      const mark = d.k === "offer" || d.k === "ready", r = Math.hypot(x, y), R = S / 2 - 18;
      if (r > R) {
        if (!mark || r > S * 1.6) continue; // missão perto da beirada fica presa na borda, mostrando o lado
        x *= R / r;
        y *= R / r;
      }
      if (mark) {
        c.font = "800 30px 'Alegreya Sans', sans-serif";
        c.lineWidth = 7;
        c.strokeText(d.k === "offer" ? "!" : "?", x + S / 2, y + S / 2);
        c.fillStyle = d.dia ? "#7cc4ff" : "#ffd23a";
        c.fillText(d.k === "offer" ? "!" : "?", x + S / 2, y + S / 2);
        c.lineWidth = 2;
        continue;
      }
      c.fillStyle = DOT[d.k];
      c.beginPath();
      if (d.k in OFICIOS) {
        // coleta: losango pequeno, pra não confundir com monstro
        for (const [a, b] of [[0, -5.5], [5.5, 0], [0, 5.5], [-5.5, 0]]) c.lineTo(x + S / 2 + a, y + S / 2 + b);
        c.closePath();
      } else c.arc(x + S / 2, y + S / 2, d.k === "npc" ? 4.5 : 5, 0, 7);
      c.fill();
      c.stroke();
    }
    // o grupo aparece sempre: longe, fica preso na beirada, mostrando pra que lado está
    for (const m of hud.grupo) {
      if (!m.aqui) continue;
      let x = (m.x - ox) * k - S / 2, y = (m.z - oz) * k - S / 2;
      const r = Math.hypot(x, y), R = S / 2 - 15, longe = r > R;
      if (longe) (x *= R / r), (y *= R / r);
      c.save();
      c.translate(x + S / 2, y + S / 2);
      c.beginPath();
      if (longe) c.rotate(Math.atan2(y, x)), c.moveTo(12, 0), c.lineTo(-6, -9), c.lineTo(-2, 0), c.lineTo(-6, 9), c.closePath();
      else c.arc(0, 0, 7.5, 0, 7);
      c.fillStyle = "#4aa8ff", (c.lineWidth = 3), c.fill(), c.stroke();
      if (!longe) (c.font = "800 19px 'Alegreya Sans', sans-serif"), (c.lineWidth = 5), c.strokeText(m.nome, 0, -18), (c.fillStyle = "#cfe6ff"), c.fillText(m.nome, 0, -18);
      c.restore();
    }
    c.lineWidth = 2;
    // você: seta pro lado que está olhando
    c.save();
    c.translate(S / 2, S / 2);
    c.rotate(Math.PI - hud.facing);
    c.beginPath();
    for (const [x, y] of [[0, -13], [9, 10], [0, 5], [-9, 10]]) c.lineTo(x, y);
    c.closePath();
    c.fillStyle = "#fffbe8";
    c.lineWidth = 3;
    c.fill();
    c.stroke();
    c.restore();
  }, [hud, game, size, span]);
  return (
    <div className="mini">
      <canvas
        ref={ref}
        width={size * 2}
        height={size * 2}
        style={{ width: size, height: size }}
        aria-label="Minimapa: clique pra andar até lá"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          game.walk(Math.round(hud.x + ((e.clientX - r.left) / r.width - 0.5) * span), Math.round(hud.z + ((e.clientY - r.top) / r.height - 0.5) * span));
        }}
      />
      <i />
      <button className="place" onClick={onMap} {...tipFor(() => <><h5>Abrir o mapa</h5><p>Tecla M</p></>)}>
        <b style={hud.area.length > 20 ? { fontSize: 14.5 * (18.5 / hud.area.length) } : undefined}>{hud.area}</b>{hud.regra && <span className={`selo-pvp ${hud.regra}`} {...tipFor(() => <><h5>{REGRA_TEXTO[hud.regra!].nome}</h5><p>{REGRA_TEXTO[hud.regra!].diz}</p></>)}><EscudoPvp r={hud.regra} /></span>}
        <span>{hud.clock}{hud.fps > 0 && ` · ${hud.fps} fps`}{!!hud.ping && <b className={hud.ping > 180 ? "bad" : hud.ping > 100 ? "gold" : "good"}> · {hud.ping} ms</b>}</span>
      </button>
    </div>
  );
}

// texto de um marco, quando se está ao lado dele
export const NotaBox = ({ hud }: { hud: Hud }) => hud.nota && !hud.talk && !hud.corpse && !hud.dead ? (
  <div className="notabox" role="status">
    <b>{hud.nota.titulo}</b>
    <p>{hud.nota.texto}</p>
  </div>
) : null;

// lugar de caça em que se está: nome, o que rende a mais e quanto falta pro líder
export function SpotBox({ hud }: { hud: Hud }) {
  const s = hud.spot;
  if (!s) return null;
  return (
    <div className={`spotbox${s.vivo ? " vivo" : ""}`} {...tipFor(() => <><h5>{s.name}</h5><p>{s.dica}</p>{s.lider && <p className="good">Aqui: {s.renda}</p>}{s.lider ? <p>A cada {s.need} abates o líder do lugar, {s.lider}, aparece no próximo bando.</p> : <p>Um inimigo só, muito mais forte, que volta depois de cair. Abaixo do seu nível ele vale menos.</p>}</>)}>
      <b>{s.name} <em style={{ color: threat(s.lv[1], hud.level) }}>{s.lv[0]}–{s.lv[1]}</em></b>
      <small>{s.lider ? s.renda : `Vale ${Math.round(ferozVale(s.lv[0]))} vezes a experiência do comum`}</small>
      <span>{!s.lider ? "Sozinho, e forte" : s.vivo ? `${s.lider} está aqui!` : s.kills >= s.need ? "O líder vem no próximo bando" : <>Líder <em>{s.kills} / {s.need}</em></>}</span>
      {!s.vivo && !!s.lider && <i><u style={{ transform: `scaleX(${s.kills / s.need})` }} /></i>}
    </div>
  );
}

export function Tracker({ game, hud, open }: P & { open: (id: string) => void }) {
  const list = hud.quests.filter((q) => !q.done);
  const fresh = !hud.quests.length, licao = !fresh && !hud.social.dentro ? licaoAgora(hud.level, game.ch.d.quests ?? {}) : null, mestre = licao && acha({ game, hud }, [donoDe(licao)]);
  return (
    <div className="tracker">
      {fresh && (
        <div className="q">
          <b>Primeiros passos</b>
          <span>Fale com o Tobias, o padeiro da feira. Ele tem trabalho pra quem começa.</span>
        </div>
      )}
      {licao && mestre && (
        <button className="q licao" onClick={() => vai({ game, hud }, mestre)}>
          <b>{licao.title}<small>lição</small></b>
          <span>{mestre.nome}, em {mestre.lugar}, ensina a {licao.faz!.txt.replace(/ com [oa] \S+$/, "").toLowerCase()}. Clique pra ir.</span>
        </button>
      )}
      {list.map((q) => (
        <button key={q.id} className={`q${q.ready ? " ready" : ""}${q.dia ? " dia" : ""}`} onClick={() => ((game.noMapa = q.id), open(q.id))}>
          <b><mark className="num">{q.num}</mark>{q.title}{q.dia && <small>do dia</small>}</b>
          {q.ready ? <span>Volte e fale com {q.giver}</span> : q.passos ? <span>{q.falta} <em>etapa {q.n + 1} de {q.need + 1}</em></span> : <span>{q.name} <em>{q.n} / {q.need}</em></span>}
          {!q.ready && !q.passos && q.onde && <small className="onde-q">{q.onde}</small>}
          {!q.ready && q.alvos?.map((a) => <span key={a.nome} className={`alvo${a.ok ? " ok" : ""}`}>{a.nome}</span>)}
          {!q.ready && q.need > 1 && <i><u style={{ transform: `scaleX(${q.n / q.need})` }} /></i>}
        </button>
      ))}
    </div>
  );
}

export function Nearby({ game, hud }: P) {
  if (!hud.battle.length) return null;
  return (
    <div className="nearby">
      {hud.battle.slice(0, 6).map((b) => (
        <button key={b.id} className={b.target ? "on" : ""} onClick={() => game.selectMob(b.id)}>
          <Face id={b.kind} />
          <span>
            {b.name} <em style={{ color: threat(b.level, hud.level) }}>{b.level}</em>
            <i><u style={{ transform: `scaleX(${b.frac})` }} /></i>
          </span>
        </button>
      ))}
    </div>
  );
}

// a experiência, numa faixa fina no pé da barra de atalhos: longe das barras que se olha lutando. No celular ela fica no quadro do personagem
function FaixaXp({ hud }: { hud: Hud }) {
  const topo = !Number.isFinite(hud.xpNeed), k = topo ? 1 : hud.xpNeed ? Math.min(1, hud.xp / hud.xpNeed) : 0, n = (v: number) => v.toLocaleString("pt-BR");
  return (
    <div className="faixa-xp" role="progressbar" aria-label="Experiência" aria-valuenow={Math.round(k * 100)} {...tipFor(() => <><h5>Experiência</h5><p>{topo ? "Você está no nível máximo." : `${n(hud.xp)} de ${n(hud.xpNeed)} pro nível ${hud.level + 1}. Faltam ${n(hud.xpNeed - hud.xp)}.`}</p></>)}>
      <i style={{ transform: `scaleX(${k})` }} />
      <span>{topo ? "nível máximo" : `${(k * 100).toFixed(1).replace(".", ",")}%`}</span>
    </div>
  );
}

// em tela cheia o navegador entrega ao jogo até o Ctrl + W
const telaCheia = () => void document.documentElement.requestFullscreen?.().then(() => (navigator as unknown as { keyboard?: { lock?: (k: string[]) => Promise<void> } }).keyboard?.lock?.(["KeyW", "KeyT", "KeyN", "KeyR", "Tab"])).catch(() => {});
// de uma a quatro fileiras de 10 a 20 atalhos (atalhos.ts); o + e o − do lado põem e tiram. No celular, uma por vez.
export function Hotbar({ game, hud, wide, start, placing, place }: P & { wide: boolean; start: StartRef; placing: string | null; place: (i: number) => void }) {
  const [hit, setHit] = useState(-1);
  const [page, setPage] = useState(0), cheias = usadas(hud.bar), n = useBarras(hud.bar);
  // a largura: cabe entre a conversa e o menu, e a conversa encolhe um pouco se precisar
  const querL = useLargura(), cols = colunasUsadas(hud.bar), [tela, setTela] = useState<[number, number]>(() => [innerWidth, 316]);
  useEffect(() => { const f = () => setTela([innerWidth, document.querySelector<HTMLElement>(".micro")?.offsetWidth ?? 316]); f(); addEventListener("resize", f); return () => removeEventListener("resize", f); }, [wide]);
  const L = medidas(tela[0], tela[1], querL, cols);
  useEffect(() => { if (!wide) return; document.documentElement.style.setProperty("--meia", `${Math.round(L.meia)}px`); return () => void document.documentElement.style.removeProperty("--meia"); }, [wide, L.meia]);
  // tecla apertada afunda o botão, igual ao clique
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const n = atalhoAgora(e, game.ch.d.bar);
      if (e.type === "keyup") return setHit(-1);
      if (n >= 0 && (e.target as HTMLElement).tagName !== "INPUT") setHit(n);
    };
    window.addEventListener("keydown", k);
    window.addEventListener("keyup", k);
    return () => (window.removeEventListener("keydown", k), window.removeEventListener("keyup", k));
  }, []);
  useTeclas();
  const troca = useTroca(), [diz, setDiz] = useState("");
  // trocando teclas: a próxima que se aperta vai pro atalho escolhido, e o jogo não a escuta
  useEffect(() => {
    if (troca === null) return;
    setDiz("");
    let so = "";
    const ouve = (e: KeyboardEvent | MouseEvent) => {
      const t = e instanceof KeyboardEvent ? e : doMouse(e); if (!t || (e.target as HTMLElement)?.tagName === "INPUT") return;
      e.preventDefault(); if (e.type === "mouseup") return;
      e.stopImmediatePropagation();
      if (t.code === "Escape") return void (e.type === "keydown" && trocaTeclas(troca < 0 ? null : -1));
      if (troca < 0) return setDiz("Clique primeiro no atalho que quer mudar.");
      // Shift, Ctrl e Alt só contam sozinhos quando são soltos sem nada no meio: até lá, podem ser par de outra tecla
      if (e.type === "keydown" && sozinha(t.code)) return void (so = t.code);
      if (e.type === "keyup") { if (so !== t.code) return; } so = "";
      const r = poeTecla(troca, t); if (!r) return;
      setDiz(r.diz); if (r.ok) sfx.click(), (feito.current = r.diz), trocaTeclas(-1);
    };
    const J = ["keydown", "keyup", "mousedown", "mouseup"] as const;
    J.forEach((k) => window.addEventListener(k, ouve, true));
    return () => J.forEach((k) => window.removeEventListener(k, ouve, true));
  }, [troca]);
  const feito = useRef("");
  useEffect(() => { if (troca === -1 && feito.current) setDiz(feito.current), (feito.current = ""); }, [troca]);
  useEffect(() => () => trocaTeclas(null), []);
  const cell = (i: number) => {
    if (troca !== null && wide) {
      const q = hud.bar[i], s = q?.kind === "s";
      return <button key={i} className={`slot sp muda${troca === i ? " on" : ""}`} aria-pressed={troca === i} aria-label={`Trocar a tecla ${teclaDe(i)}${q ? `, ${q.name}` : ""}`} onClick={() => (sfx.click(), setDiz(""), trocaTeclas(troca === i ? -1 : i))}>{q && <Icon of={s ? "golpes" : "itens"} id={s ? q.id : iconOf(q.id)} />}<kbd>{troca === i ? "?" : teclaDe(i)}</kbd></button>;
    }
    const q = hud.bar[i], key = teclaDe(i), on = placing ? " put" : "";
    const tap = () => (hideTip(), placing ? place(i) : game.hotkey(i));
    if (!q) return <button key={i} className={`slot sp free${on}`} data-drop={`bar:${i}`} aria-label={`Atalho ${key}, vazio`} onClick={placing ? tap : undefined}><em>{key}</em></button>;
    const s = q.kind === "s" ? SKILL[q.id] : null, t = s ? null : ITEM_TPL[q.id];
    // execução: o botão acende quando o alvo está no ponto
    const acaba = s?.exec && hud.target && hud.target.hp > 0 && hud.target.hp <= hud.target.hpMax * s.exec && !q.cd;
    return (
      <button
        key={i}
        className={`slot sp${hud.mp < q.mp ? " nomp" : ""}${s || q.n ? "" : " none"}${hit === i ? " hit" : ""}${acaba ? " acaba" : ""}${on}`}
        data-drop={`bar:${i}`}
        aria-label={s ? q.name : `${q.name}: ${q.n}`}
        onPointerDown={start(q.ref, `bar:${i}`)}
        onKeyDown={(e) => e.key === "Enter" && tap()}
        {...tipFor(() => (s ? <SkillInfo game={game} s={s} /> : <><h5>{t!.name}</h5><p>{descDe(t!, game.ch.d.level)}</p><p className="dim">{q.n ? `Você tem ${q.n}.` : "Você não tem. A Berta vende na entrada da cidade."}</p></>))}
      >
        <Icon of={s ? "golpes" : "itens"} id={s ? q.id : iconOf(q.id)} />
        {(s || q.max > 1) && (q.cd > 0 ? <u style={{ background: `conic-gradient(#0000 ${(1 - Math.min(1, q.cd / q.max)) * 360}deg, #0a0604d0 0)` }} /> : <i className="pop" />)}
        {q.cd > 0 && q.max > 1 && <strong>{q.cd < 1 ? q.cd.toFixed(1).replace(".", ",") : q.cd > 99 ? `${Math.ceil(q.cd / 60)}m` : Math.ceil(q.cd)}</strong>}
        <em>{key}</em>
        {!s && <b>{q.n}</b>}
      </button>
    );
  };
  const row = (r: number) => Array.from({ length: wide ? L.c : BAR }, (_, i) => cell(wide ? lugarDe(r, i) : r * BAR + i)), pags = paginas(hud.bar, n, !!placing);
  return (
    <div className="hotbar" style={wide ? ({ "--slot": `${L.slot}px` } as CSSProperties) : undefined}>
      {wide ? (
        <>
          {troca === null && (() => { const a = game.ch.d.equip.weapon?.tpl, t = game.ch.arm.time; return (
            <button className={`slot sp golpe-b${hud.target ? " em" : ""}`} aria-label="Ataque básico" onClick={() => (hideTip(), game.ataca())} {...tipFor(() => <><h5>Ataque básico</h5><p>Marca o inimigo mais perto e bate sozinho. O giro mostra quando sai o próximo golpe.</p><p className="dim">{a ? ITEM_TPL[a].name : "Sem arma"}: um golpe a cada {t.toLocaleString("pt-BR")} s, menos a sua velocidade de ataque.</p></>)}>
              {a ? <Icon of="itens" id={iconOf(a)} /> : <Icon of="menu" id="batalha" />}<Giro {...hud.golpe} />
            </button>); })()}
          {Array.from({ length: Math.max(n, placing ? 2 : 1) }, (_, k) => k).reverse().map((k) => <div key={k} className="line">{row(k)}</div>)}
          {troca !== null && (
            <div className="troca-teclas" role="status">
              <p><b>{troca < 0 ? "Clique no atalho que quer mudar" : <>Aperte a tecla nova pro lugar de <kbd>{teclaDe(troca)}</kbd></>}</b><small>{diz || "Vale com Shift, Ctrl ou Alt, só o Shift, o Ctrl ou o Alt, e os botões do lado do mouse."}</small>{usaCtrl(hud.bar) && !document.fullscreenElement && <small className="alert">Com Ctrl, jogue em tela cheia: fora dela, Ctrl + W fecha a aba do navegador.</small>}</p>
              {usaCtrl(hud.bar) && !document.fullscreenElement && <Btn small onClick={telaCheia}>Tela cheia</Btn>}
              <Btn small disabled={deFabrica()} onClick={() => (voltaTeclas(), trocaTeclas(-1), setDiz("Todas voltaram ao padrão."))}>Voltar ao padrão</Btn>
              <Btn small main onClick={() => trocaTeclas(null)}>Pronto</Btn>
            </div>
          )}
          {troca === null && <div className="mais-barra">
            <button className="teclas" onClick={() => (hideTip(), sfx.click(), trocaTeclas(-1))} {...tipFor(() => <><h5>Trocar teclas</h5><p>Escolha que tecla usa cada atalho da barra.</p></>)}>Teclas</button>
            <span>Largura</span>
            <button disabled={L.c <= BAR || L.c === cols} aria-label="Barra mais estreita" onClick={() => (hideTip(), mudaLargura(L.c - 1))} {...tipFor(() => <><h5>Barra mais estreita</h5><p>{L.c > BAR && L.c === cols ? "Esvazie a última coluna primeiro." : "Um botão a menos em cada fileira."}</p></>)}>−</button>
            <button disabled={L.c >= L.max} aria-label="Barra mais larga" onClick={() => (hideTip(), mudaLargura(L.c + 1))} {...tipFor(() => <><h5>Barra mais larga</h5><p>{L.c >= L.max ? "É o que cabe nesta tela." : "Mais um botão em cada fileira."}</p></>)}>+</button>
            <span>Fileiras</span>
            <button disabled={n <= 1 || n === cheias} aria-label="Tirar a barra de cima" onClick={() => (hideTip(), mudaBarras(n - 1))} {...tipFor(() => <><h5>Tirar a barra de cima</h5><p>{n > 1 && n === cheias ? "Esvazie a barra de cima primeiro." : "Some da tela. Nada se perde."}</p></>)}>−</button>
            <button disabled={n >= FILEIRAS} aria-label="Pôr mais uma barra de atalhos" onClick={() => (hideTip(), mudaBarras(n + 1))} {...tipFor(() => <><h5>Mais uma barra</h5><p>{n >= FILEIRAS ? "Já são quatro, o máximo." : `Teclas ${teclaDe(n * BAR)} a ${teclaDe(n * BAR + BAR - 1)}.`}</p></>)}>+</button>
          </div>}
          <FaixaXp hud={hud} />
        </>
      ) : (
        <>
          <div className="line">{row(page)}</div>
          <button className="page" aria-label={`Trocar de fileira, mostrando a ${page + 1}`} onClick={() => setPage(pags[(pags.indexOf(page) + 1) % pags.length])}>{page + 1}</button>
        </>
      )}
    </div>
  );
}
// mecânica de chefe: o que fazer, grande e no alto, com o tempo correndo embaixo
/** Vida do chefe, no topo da tela enquanto a luta durar: fica mesmo quando o alvo é um ajudante. Os riscos são as viradas de fase. */
export function Luta({ game, q }: { game: P["game"]; q: NonNullable<Hud["luta"]> }) {
  const k = q.hp / Math.max(1, q.hpMax);
  return (
    <div className={`luta${q.alvo ? " alvo" : ""}${q.furia ? " furia" : ""}${q.fechado ? " fechado" : ""}`} onClick={() => game.selectMob(q.id)}>
      <Face id={q.kind} />
      <div>
        <strong>{q.name} <em>nível {q.level}{q.pede && ` · ${q.pede}`}</em>{q.em && <small className={`batendo${q.em === "você" ? " voce" : ""}`}>batendo em {q.em}</small>}</strong>
        <Bar kind="foe" now={q.hp} max={q.hpMax}>{q.fechado ? "Fechado" : <>{q.hp.toLocaleString("pt-BR")} / {q.hpMax.toLocaleString("pt-BR")} <b>{Math.ceil(k * 100)}%</b></>}</Bar>
        {q.esc !== null && <u className="esc" style={{ width: `calc((100% - 14px) * ${q.esc})` }} />}
        {q.fases.map((f) => <s key={f} className={k < f ? "foi" : ""} style={{ left: `calc(7px + (100% - 14px) * ${f})` }} />)}
        {q.brechas !== null && <Losangos cls={game.ch.d.cls} n={q.brechas} />}
        {q.golpe && <div className="golpe"><i style={{ transform: `scaleX(${q.golpe.k})` }} /><span>{q.golpe.nome}</span></div>}
      </div>
      {q.elem && <Elem e={q.elem} />}
      <Males l={q.males} />
      {q.alvo && <button className="x" aria-label="Largar o alvo" onClick={(e) => (e.stopPropagation(), game.dropTarget())} />}
    </div>
  );
}

// recado do chefe, como nos MMOs antigos: letra solta no alto da tela, que some sozinha
export const Emote = ({ q }: { q: NonNullable<Hud["emote"]> }) => <p key={q.text} className="emote" role="status" style={{ opacity: Math.min(1, q.k * 5, (4 - q.k) * 1.4) }}>{q.text}</p>;

export function CastBar({ hud }: { hud: Hud }) {
  const c = hud.cast;
  if (!c) return null;
  return (
    <div className="castbar">
      {c.id === "montar" ? <Icon of="menu" id="montarias" /> : c.id.startsWith("colher") ? <Icon of="itens" id={c.id.replace("colher", "ferr") + "-1"} /> : <Icon of="golpes" id={c.id} />}
      <span>{c.k < 0 ? "Descansando. Ande pra levantar" : c.name}</span>
      {c.k >= 0 && <i><u style={{ transform: `scaleX(${c.k})` }} /></i>}
    </div>
  );
}

export const MENU: [WinId, string, string, string][] = [
  ["personagem", "personagem", "Personagem", "C"], ["habilidades", "batalha", "Habilidades", "K"], ["mochila", "mochila", "Mochila", "B"], ["oficios", "oficios", "Ofícios", "O"], ["montarias", "montarias", "Montarias", "J"], ["fantasias", "fantasias", "Fantasias", "T"], ["conquistas", "conquistas", "Conquistas", "U"], ["faccao", "faccao", "Facção", "Y"], ["social", "social", "Social", "P"], ["masmorras", "masmorras", "Masmorras", "N"], ["arena", "arena", "Arena", "V"], ["missoes", "missoes", "Missões", "L"], ["mapa", "mapa", "Mapa", "M"], ["opcoes", "opcoes", "Opções", "Esc"],
];
export function Menu({ hud, open, toggle }: { hud: Hud; open: WinId[]; toggle: (w: WinId) => void }) {
  const ready = hud.quests.some((q) => q.ready), left: Partial<Record<WinId, number>> = { personagem: hud.points, habilidades: hud.sp };
  return (
    <nav className="micro" aria-label="Janelas">
      {MENU.map(([id, icon, name, key]) => (
        <button key={id} className={`m-${id}${open.includes(id) ? " on" : ""}`} aria-label={name} aria-pressed={open.includes(id)} onClick={() => (hideTip(), toggle(id))} {...tipFor(() => <><h5>{name}</h5>{key && teclaLivre("Key" + key) && <p>Tecla {key}</p>}{!!left[id] && <p className="good">{left[id] === 1 ? "1 ponto" : `${left[id]} pontos`} pra gastar</p>}</>)}>
          <Icon of="menu" id={icon} />
          {!!left[id] && <b>{left[id]}</b>}
          {id === "missoes" && ready && <b>!</b>}
          {id === "faccao" && hud.faccao.chama && <b>!</b>}
          {id === "conquistas" && hud.conquistas > 0 && <b>{hud.conquistas}</b>}
        </button>
      ))}
    </nav>
  );
}

// a montaria sempre à mão: um toque sobe, outro desce
export function Sela({ game, hud }: P) {
  const q = hud.montaria, usa = q.usa ?? q.tem[0];
  if (!usa) return null;
  const nome = q.montado ? "Descer da montaria" : "Montar";
  return <button className={`sela${q.montado ? " on" : ""}`} aria-label={nome} onClick={() => (hideTip(), game.montaria())} {...tipFor(() => <><h5>{nome}</h5><p>{teclaLivre("KeyR") && "Tecla R. "}Dá pra chamar andando; em luta, ela vem quando a luta acabar.</p></>)}><Icon of="montarias" id={usa} />{teclaLivre("KeyR") && <kbd>R</kbd>}</button>;
}

export function Toasts({ hud }: { hud: Hud }) {
  return (
    <div className="toasts" aria-live="polite">
      {hud.toasts.map((t) => (
        <div key={t.id} style={{ opacity: Math.min(1, (4 - t.t) * 2) }}>
          <Icon of={t.sheet} id={t.icon} />
          <span style={{ color: t.color }}>{t.text}</span>
        </div>
      ))}
    </div>
  );
}

type Aba = "tudo" | "geral" | "local" | "grupo" | "guilda" | "faccao" | "sussurro" | "comercio" | "combate";
const ABAS: [Aba, string][] = [["tudo", "Tudo"], ["geral", "Geral"], ["local", "Perto"], ["grupo", "Grupo"], ["guilda", "Guilda"], ["faccao", "Facção"], ["sussurro", "Sussurros"], ["comercio", "Comércio"], ["combate", "Combate"]];
// a fala com os itens citados virando botão, na cor da raridade
function Fala({ l, abre }: { l: LogLine; abre: (it: ItemInstance) => void }) {
  if (!l.itens?.length) return <>{l.text}</>;
  return <>{l.text.split(/(‹[^›]*›)/).map((q, i) => { const it = l.itens!.find((k) => citado(k) === q); return it ? <button key={i} className="citado" style={{ color: corItem(it) }} onClick={(e) => (e.stopPropagation(), sfx.click(), abre(it))}>[{q.slice(1, -1)}]</button> : q; })}</>;
}

export function Chat({ game, hud, big }: P & { big?: boolean }) {
  const [vendo, setVendo] = useState<ItemInstance | null>(null);
  const [tab, setTab] = useState<Aba>("tudo"), [text, setText] = useState(""), [viu, setViu] = useState<Partial<Record<Aba, number>>>({});
  const box = useRef<HTMLDivElement>(null), campo = useRef<HTMLInputElement>(null);
  const lines = hud.log.filter((l) => tab === "tudo" || l.ch === tab), last = lines[lines.length - 1]?.id;
  const ultima = (k: Aba) => { for (let i = hud.log.length - 1; i >= 0; i--) if (hud.log[i].ch === k) return hud.log[i].id; return -1; };
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
    setViu((v) => ({ ...v, [tab]: last ?? -1 }));
  }, [last, tab]);
  // "Sussurrar", num menu qualquer, já deixa a linha começada aqui
  useEffect(() => {
    const f = (e: Event) => (setText((e as CustomEvent<string>).detail), campo.current?.focus());
    const g = () => rascunho.texto && (setText(junta), setTimeout(() => campo.current?.focus(), 0));
    g(), window.addEventListener("valdera-fala", f), window.addEventListener("aurem-link", g);
    return () => (window.removeEventListener("valdera-fala", f), window.removeEventListener("aurem-link", g));
  }, []);
  // sem grupo não há aba de grupo; sussurro só aparece depois do primeiro
  const abas = ABAS.filter(([k]) => tab === k || k === "tudo" || k === "geral" || k === "local" || k === "combate" || k === "comercio" || (k === "grupo" && hud.social.grupo) || (k === "guilda" && hud.social.guilda) || (k === "faccao" && hud.faccao.lado) || (k === "sussurro" && ultima(k) >= 0));
  const canal: Canal = tab === "tudo" || tab === "combate" ? "geral" : tab;
  return (
    <div className={`chat${big ? " big" : ""}${text.includes("‹") ? " citando" : ""}`}>
      {vendo && <div className="card fine citado-ficha"><button className="x" aria-label="Fechar" onClick={() => setVendo(null)} /><Comparada game={game} hud={hud} it={vendo} from="loja" /></div>}
      <nav>
        {abas.map(([k, nome]) => (
          <button key={k} className={`${tab === k ? "on" : ""}${tab !== k && tab !== "tudo" && k !== "tudo" && k !== "combate" && ultima(k) > (viu[k] ?? viu.tudo ?? -1) ? " novo" : ""}`} onClick={() => setTab(k)}>{nome}</button>
        ))}
      </nav>
      <div className="lines" ref={box}>
        {lines.map((l) => (
          <p key={l.id} style={{ color: l.color }}>
            <s>{l.time}</s> {l.de && l.text.includes(`${l.de}`) ? <><button onClick={() => (setText(`/s ${l.de} `), campo.current?.focus())} title={`Sussurrar pra ${l.de}`}>{ehGM(l.de) ? <>{l.text.slice(0, l.text.indexOf(l.de))}<span className="gm"><kbd className="gm-selo">GM</kbd>{l.de.slice(2)}</span></> : l.text.slice(0, l.text.indexOf(l.de) + l.de.length)}</button><Fala l={{ ...l, text: l.text.slice(l.text.indexOf(l.de) + l.de.length) }} abre={setVendo} /></> : <Fala l={l} abre={setVendo} />}
          </p>
        ))}
      </div>
      <input
        ref={campo}
        value={text}
        maxLength={200}
        style={{ color: COR_CANAL[/^\/gu\s/i.test(text) ? "guilda" : /^\/g\s/i.test(text) ? "grupo" : /^\/f\s/i.test(text) ? "faccao" : /^\/c\s/i.test(text) ? "comercio" : /^\/[sr]\s/i.test(text) ? "sussurro" : canal] }}
        placeholder={canal === "grupo" ? "Falar com o grupo" : canal === "guilda" ? "Falar com a guilda" : canal === "faccao" ? "Falar com a sua facção" : canal === "comercio" ? "Anunciar no comércio" : canal === "sussurro" ? "Responder ao último sussurro" : canal === "local" ? "Falar com quem está perto" : big ? "Falar com todo mundo" : "Enter: falar com todo mundo"}
        aria-label="Mensagem"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            game.speak(text, canal, [...rascunho.itens].filter(([c]) => text.includes(c)).map(([, uid]) => uid).slice(0, 3));
            rascunho.itens.clear();
            setText("");
            e.currentTarget.blur();
          } else if (e.key === "Escape") e.currentTarget.blur();
          e.stopPropagation();
        }}
      />
    </div>
  );
}

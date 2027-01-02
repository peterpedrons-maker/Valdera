import { LADOS } from "@/sim/faccoes";
import { REGRA_MAPA } from "@/sim/regra-mapa";
import { BrasaoFaccao, useGuerra } from "./Faccao";
import { useEffect, useRef, useState } from "react";
import { CONJUNTO, LISO, conjuntoDe } from "@/sim/data/conjuntos";
import { TERRAS } from "@/game/terras";
import { FLOORS, floorAt } from "@/sim/data/caves";
import { NV_MAPA, entraEm } from "@/sim/data/passagens";
import { REGIOES_M, SAIDAS, TERRAS_M, VISTA_MUNDO, contornoM, meioDe, quadro, regiaoDe, type RegiaoM, type TerraId } from "@/sim/data/mundo";
import { NIVEL_T, OFICIOS } from "@/sim/data/oficios";
import type { Mapa } from "@/sim/data/passagens";
import { MARCOS, PEDRAS, PORTAL_GRUPO, VIAGEM } from "@/sim/data/pedras";
import { PORTAO_TERRA } from "@/sim/data/terreno";
import { ENTRADAS, LUG } from "@/sim/data/entradas";
import { PEOPLE } from "@/sim/data/people";
import { doNivel, meio } from "@/sim/data/versoes";
import { ferozVale, LIDER_A_CADA, MODO, RENDA, type SpawnZone } from "@/sim/data/spots";
import { ZONAS } from "@/sim/data/lugares";
import { ACIMA_LIVRE, FEROZ_CONTA, xpPorNivel } from "@/sim/progression";
import { threat, type P } from "./Hud";
import { Btn, Icon, hideTip, tipFor } from "./kit";
import { focoDe } from "./foco";
import { poePino, usePino } from "./Onde";
import { regioesDe } from "./Oficios";
import { EscudoPvp, Marca, ORDEM, SINAL, sinalDe, type Sinal } from "./sinais";

// O MAPA (tecla M), em andares: Mundo → terra → região. Clicar entra, o botão direito volta, e o caminho em cima leva a qualquer um.
// O que se vê sai da mesma planta em que se anda (sim/data/mundo.ts e contornos.ts). Os desenhos são gravados por tools/mundo.mjs.
const IMG = import.meta.glob("../assets/mapa/*.webp", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const img = (n: string) => IMG[`../assets/mapa/${n}.webp`];
type Vista = { k: "mundo" } | { k: "terra"; id: TerraId } | { k: "regiao"; m: Mapa } | { k: "andar" };

const cz = (m: Mapa) => (m === "vale" ? 0 : TERRAS[m].cz);
const zonas = (m: Mapa): SpawnZone[] => ZONAS[m];
const quem = (z: SpawnZone) => z.mix ?? [[z.monster, z.groupSize[1]] as [string, number]];
const CONTORNO = new Map(REGIOES_M.map((r) => [r.id, contornoM(r)])), MEIO = new Map(REGIOES_M.map((r) => [r.id, meioDe(r)]));
const traco = (r: RegiaoM) => `M${CONTORNO.get(r.id)!.map((q) => q.join(" ")).join("L")}Z`;

export function MapaJogo({ game, hud }: P) {
  const guerra = useGuerra(game);
  const andar = FLOORS[floorAt(hud.x, hud.z)], aqui = hud.mapa, casa: Vista = andar ? { k: "andar" } : { k: "regiao", m: aqui };
  const pino = usePino(), [v, setV] = useState<Vista>(() => (pino ? { k: "regiao", m: pino.mapa } : casa)), [aviso, setAviso] = useState("");
  const vai = (n: Vista) => (hideTip(), setAviso(""), setV(n));
  // mudou de lugar com o mapa aberto: acompanha
  const onde = andar ? andar.id : aqui;
  const primeira = useRef(true);
  useEffect(() => { if (primeira.current) primeira.current = false; else vai(casa); }, [onde]); // eslint-disable-line react-hooks/exhaustive-deps
  // procurando alguém (Onde.tsx): o mapa abre na região dessa pessoa, com um pino nela. Fechou o mapa, o pino some
  useEffect(() => { if (pino) vai({ k: "regiao", m: pino.mapa }); }, [pino]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => poePino(null), []);
  const viu = (m?: Mapa) => !!m && (m === "vale" || m === aqui || !!game.ch.d.viu?.includes(m));
  const r0 = regiaoDe(aqui), eu: [number, number] = andar ? [r0.x, r0.z] : [r0.x + hud.x / (r0.e ?? 1), r0.z + (hud.z - cz(aqui)) / (r0.e ?? 1)];
  const terra: TerraId | null = v.k === "terra" ? v.id : v.k === "regiao" ? regiaoDe(v.m).terra : v.k === "andar" ? r0.terra : null;
  const volta = () => (v.k === "andar" ? vai({ k: "regiao", m: aqui }) : v.k === "regiao" ? vai({ k: "terra", id: terra! }) : v.k === "terra" ? vai({ k: "mundo" }) : undefined);
  const abre = (r: RegiaoM) => (viu(r.mapa) ? vai({ k: "regiao", m: r.mapa! }) : setAviso(r.mapa ? `Você ainda não esteve em ${r.nome}.` : `${r.nome}: ainda não abriu.${REGIOES_M.some((q) => q.terra === r.terra && q.mapa) ? "" : ` Quando abrir: ${TERRAS_M[r.terra].chega[0].toLowerCase()}${TERRAS_M[r.terra].chega.slice(1)}`}`));
  const mr = v.k === "regiao" ? regiaoDe(v.m) : null, prontas = hud.quests.filter((q) => q.ready && q.gmapa);
  // a lista ao lado: clicar mostra a área da missão no mapa (abre a região dela, se for outra); clicar de novo limpa
  const [, mexe] = useState(0), ativas = hud.quests.filter((q) => !q.done), foco = v.k === "regiao" ? focoDe(game, hud, v.m) : null;
  const ondeQ = (q: (typeof ativas)[number]) => (q.areas[aqui]?.length ? aqui : (Object.keys(q.areas)[0] as Mapa | undefined) ?? null);
  const mostra = (q: (typeof ativas)[number]) => {
    const la = q.ready ? q.gmapa : ondeQ(q); hideTip(), setAviso("");
    if (!q.ready) { if (!la) return setAviso(q.falta); game.noMapa = q.id === foco?.id ? "" : q.id; mexe((n) => n + 1); }
    if (la && v.k === "regiao" && la !== v.m && !(!q.ready && q.areas[v.m]?.length)) viu(la) ? vai({ k: "regiao", m: la }) : setAviso(`É em ${regiaoDe(la).nome}: você ainda não esteve lá.`);
  };
  return (
    <div className={v.k === "regiao" ? "com-lista" : ""} onContextMenu={(e) => (e.preventDefault(), volta())}>
      <nav className="trilha" aria-label="Andares do mapa">
        <button aria-current={v.k === "mundo"} onClick={() => vai({ k: "mundo" })}>Mundo</button>
        {terra && <><i>›</i><button aria-current={v.k === "terra"} onClick={() => vai({ k: "terra", id: terra })}>{TERRAS_M[terra].nome}</button></>}
        {(mr || v.k === "andar") && <><i>›</i><button aria-current={v.k === "regiao"} onClick={() => vai({ k: "regiao", m: mr ? mr.mapa! : aqui })}>{(mr ?? r0).nome}</button></>}
        {v.k === "andar" && <><i>›</i><button aria-current>{andar?.name}</button></>}
        {JSON.stringify(v) !== JSON.stringify(casa) && <button className="aqui" onClick={() => vai(casa)}>Onde estou</button>}
      </nav>
      {v.k === "andar" ? (andar && <Andar game={game} hud={hud} />) : v.k === "regiao" ? (
        <Regiao key={v.m} game={game} hud={hud} m={v.m} viu={viu} vai={(m) => vai({ k: "regiao", m })} avisa={setAviso} />
      ) : (
        <Quadro nome={v.k === "mundo" ? "mundo" : v.id} vista={v.k === "mundo" ? VISTA_MUNDO : TERRAS_M[v.id].vista}>
          {(pos, vb) => (
            <>
              <svg viewBox={vb}>
                {v.k === "mundo"
                  ? (Object.keys(TERRAS_M) as TerraId[]).map((id) => (
                      <g key={id} className="reg" role="button" tabIndex={0} aria-label={`Abrir ${TERRAS_M[id].nome}`} onClick={() => vai({ k: "terra", id })} onKeyDown={(e) => e.key === "Enter" && vai({ k: "terra", id })} {...tipFor(() => <><h5>{TERRAS_M[id].nome}</h5><p>Níveis {TERRAS_M[id].niveis.join(" a ")}</p>{REGIOES_M.some((r) => r.terra === id && r.mapa) ? <p>{TERRAS_M[id].chega}</p> : <p className="dim">Ainda não abriu. Quando abrir: {TERRAS_M[id].chega[0].toLowerCase() + TERRAS_M[id].chega.slice(1)}</p>}</>)}>
                        {REGIOES_M.filter((r) => r.terra === id).map((r) => <path key={r.id} d={traco(r)} />)}
                      </g>
                    ))
                  : REGIOES_M.filter((r) => r.terra === v.id).map((r) => (
                      <path key={r.id} className={`reg ${viu(r.mapa) ? "" : "veu"} ${r.mapa === aqui ? "sua" : ""}`} d={traco(r)} role="button" tabIndex={0} aria-label={`Abrir ${r.nome}`} onClick={() => abre(r)} onKeyDown={(e) => e.key === "Enter" && abre(r)}
                        {...tipFor(() => <><h5>{r.nome}</h5><p>{r.niveis.startsWith("guerra") ? "Terra de guerra entre as nações" : `Níveis ${r.niveis.replace("–", " a ")}`}</p>{viu(r.mapa) ? <><p>{zonas(r.mapa!).filter((z) => z.spot).length} lugares de caça</p>{ENTRADAS.filter((e) => e[0] === r.mapa).map((e) => <p key={e[1]} className="good">{e[1]}</p>)}</> : <p className="dim">{r.mapa ? "Você ainda não esteve aqui" : "Ainda não abriu"}</p>}</>)} />
                    ))}
              </svg>
              {v.k === "mundo"
                ? (Object.keys(TERRAS_M) as TerraId[]).map((id) => <span key={id} className="nome t" style={pos(...TERRAS_M[id].rotulo)}>{TERRAS_M[id].nome}<b>{TERRAS_M[id].niveis.join("–")}</b></span>)
                : REGIOES_M.filter((r) => r.terra === v.id).map((r) => <span key={r.id} className={`nome ${viu(r.mapa) ? "" : "off"}`} style={pos(...MEIO.get(r.id)!)}>{r.nome}<b>{r.niveis}</b>{r.mapa && REGRA_MAPA[r.mapa] !== "seguro" && <span className="guerra-m"><EscudoPvp r={REGRA_MAPA[r.mapa]} />{guerra?.dono[r.mapa] && <BrasaoFaccao l={guerra.dono[r.mapa]!} size={19} label={`Terra de ${LADOS[guerra.dono[r.mapa]!].nome}`} />}</span>}</span>)}
              {v.k === "mundo" && <><span className="nome titulo" style={pos(-930, -1830)}>Valdera</span><span className="nome mar" style={pos(150, 480)}>Mar Partido</span></>}
              {hud.grupo.flatMap((q) => { const r = q.mapa === "masmorra" ? null : regiaoDe(q.mapa as Mapa); return r && (v.k === "mundo" || v.id === r.terra) ? [<span key={q.id} className="amigo" style={pos(r.x + q.x / (r.e ?? 1), r.z + (q.z - cz(q.mapa as Mapa)) / (r.e ?? 1))}><b>{q.nome}</b></span>] : []; })}
              {REGIOES_M.filter((r) => r.mapa && (v.k === "mundo" || v.id === r.terra)).flatMap((r) => { const l = prontas.filter((q) => q.gmapa === r.mapa); return l.length ? [<span key={"e" + r.id} className={`qm entrega${l.every((q) => q.dia) ? " dia" : ""}`} style={pos(r.x + l[0].gx / (r.e ?? 1), r.z + (l[0].gz - cz(r.mapa!)) / (r.e ?? 1))}>?{l.length > 1 && <b>{l.length}</b>}</span>] : []; })}
              {(v.k === "mundo" || v.id === r0.terra) && <span className="you" style={{ ...pos(...eu), rotate: `${Math.PI - hud.facing}rad` }} />}
            </>
          )}
        </Quadro>
      )}
      {v.k === "regiao" && ativas.length > 0 && (
        <section className="qlista" aria-label="Suas missões">
          <h5>Missões</h5>
          <ul>{ativas.map((q) => { const fora = q.ready ? q.gmapa !== v.m : !q.areas[v.m]?.length, la = q.ready ? q.gmapa : ondeQ(q); return (
            <li key={q.id}><button className={`${q.dia ? "dia" : ""}${q.ready ? " pronta" : ""}`} aria-pressed={q.id === foco?.id} onClick={() => mostra(q)}>
              <i>{q.ready ? "?" : q.num}</i><span><b>{q.title}</b><small>{q.ready ? `Fale com ${q.giver}` : q.need > 1 && !q.passos ? `${q.name}: ${q.n} de ${q.need}` : q.passos ? `Etapa ${q.n + 1} de ${q.need + 1}` : q.name}{fora && la ? ` · ${regiaoDe(la).nome}` : ""}</small></span>
            </button></li>); })}</ul>
        </section>
      )}
      <p className="legend" role="status">{aviso || (pino && v.k === "regiao" && v.m === pino.mapa ? `${pino.nome} fica em ${pino.lugar}, ${regiaoDe(pino.mapa).nome}: siga o pino. ${pino.mapa === aqui ? "" : "Vá a pé, de carroça ou de grifo, ou use o Retorno."}` : v.k === "mundo" ? "Clique numa terra pra ver as regiões dela." : v.k === "terra" ? "Clique numa região pra abrir o mapa dela. Pra voltar: os nomes em cima ou o botão direito." : v.k === "andar" ? `${andar?.name}, ${-(andar?.depth ?? 0)}º andar. ▲ sobe${andar?.down ? ", ▼ desce" : ""}.` : v.m === aqui && !andar && hud.pedra ? `Você está numa Pedra de Viagem: ${toque() ? "toque" : "clique"} noutra pedra do mapa pra viajar até ela.` : v.m === aqui && !andar ? (toque() ? "Aproxime com dois dedos. Toque num lugar pra ver o que é." : "Role pra aproximar e arraste pra mover. Clique num lugar pra andar até lá.") : "Você não está nesta região. As setas abrem o mapa vizinho.")}</p>
    </div>
  );
}

function Quadro({ nome, vista: [x0, z0, L], children, onClick }: { nome: string; vista: [number, number, number]; children: (pos: (x: number, z: number) => { left: string; top: string }, vb: string) => React.ReactNode; onClick?: (x: number, z: number) => void }) {
  return (
    <div className="chart" onClick={(e) => { if (!onClick || (e.target as HTMLElement).closest("button")) return; const r = e.currentTarget.getBoundingClientRect(); onClick(x0 + ((e.clientX - r.left) / r.width) * L, z0 + ((e.clientY - r.top) / r.height) * L); }}>
      <img src={img(nome)} alt="" draggable={false} width={1200} height={1200} />
      {children((x, z) => ({ left: `${((x - x0) / L) * 100}%`, top: `${((z - z0) / L) * 100}%` }), `${x0} ${z0} ${L} ${L}`)}
    </div>
  );
}

// A LUPA: a folha da região aproxima (rolagem, dois dedos, botões) e se arrasta. `x` e `y` são o canto de cima, em partes da folha inteira.
// Só a folha cresce: marca, ícone e nome ficam do mesmo tamanho, então o que estava junto se separa e cada um aparece no lugar dele.
export interface Cam { z: number; x: number; y: number; suave?: boolean }
const INTEIRA: Cam = { z: 1, x: 0, y: 0 }, PERTO = 72; // metade do lado da foto de perto (tools/mundo.mjs, "cidades")
const prende = (c: Cam, max: number): Cam => { const z = Math.max(1, Math.min(max, c.z)), t = 1 - 1 / z; return { z, x: Math.max(0, Math.min(t, c.x)), y: Math.max(0, Math.min(t, c.y)), suave: c.suave }; };
const mira = ([x0, z0, L]: [number, number, number], x: number, z: number, lado: number): Cam => { const k = L / lado, t = Math.max(0, L / 2 / 1.09 + 10 - lado / 2); (x = Math.max(-t, Math.min(t, x))), (z = Math.max(-t, Math.min(t, z))); return { z: k, x: (x - x0) / L - 0.5 / k, y: (z - z0) / L - 0.5 / k, suave: true }; };
function Lupa({ nome, vista, cam, muda, max, largura, children, onClick }: { nome: string; vista: [number, number, number]; cam: Cam; muda: (f: (c: Cam) => Cam) => void; max: number; largura: (w: number) => void; children: (pos: (x: number, z: number) => { left: string; top: string }, vb: string) => React.ReactNode; onClick?: (x: number, z: number) => void }) {
  const [x0, z0, L] = vista, ref = useRef<HTMLDivElement>(null), dedos = useRef(new Map<number, [number, number]>()), andou = useRef(0), vale = useRef(muda);
  vale.current = muda;
  const zoom = (fx: number, fy: number, k: number, suave = false) => vale.current((c) => { const z = Math.max(1, Math.min(max, c.z * k)); return prende({ z, x: c.x + fx / c.z - fx / z, y: c.y + fy / c.z - fy / z, suave }, max); });
  useEffect(() => {
    const el = ref.current!, ob = new ResizeObserver(() => largura(el.clientWidth)); ob.observe(el), largura(el.clientWidth);
    const roda = (e: WheelEvent) => { e.preventDefault(), hideTip(); const r = el.getBoundingClientRect(); zoom((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, Math.exp(-Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode ? 30 : 1))) * 0.0032)); };
    el.addEventListener("wheel", roda, { passive: false });
    return () => (ob.disconnect(), el.removeEventListener("wheel", roda));
  }, [max]); // eslint-disable-line react-hooks/exhaustive-deps
  const some = (e: React.PointerEvent) => void dedos.current.delete(e.pointerId);
  return (
    <div ref={ref} className={`chart lupa${cam.z > 1 ? " perto" : ""}`}
      onPointerDown={(e) => { if (e.button === 2) return; if (!dedos.current.size) andou.current = 0; dedos.current.set(e.pointerId, [e.clientX, e.clientY]); }}
      onPointerMove={(e) => {
        const l = dedos.current, a = l.get(e.pointerId); if (!a) return;
        if (e.pointerType === "mouse" && !e.buttons) return void l.clear();
        const r = ref.current!.getBoundingClientRect(), dx = e.clientX - a[0], dy = e.clientY - a[1], outro = [...l].find(([k]) => k !== e.pointerId)?.[1];
        if (l.size === 1 && andou.current + Math.hypot(dx, dy) < 5) return; // tremidinha de clique não arrasta
        andou.current += Math.hypot(dx, dy) + 5, l.set(e.pointerId, [e.clientX, e.clientY]), hideTip();
        if (outro) { const era = Math.hypot(a[0] - outro[0], a[1] - outro[1]), foi = Math.hypot(e.clientX - outro[0], e.clientY - outro[1]); zoom(((e.clientX + outro[0]) / 2 - r.left) / r.width, ((e.clientY + outro[1]) / 2 - r.top) / r.height, foi / Math.max(20, era)); }
        muda((c) => prende({ z: c.z, x: c.x - dx / (outro ? 2 : 1) / r.width / c.z, y: c.y - dy / (outro ? 2 : 1) / r.height / c.z }, max));
      }}
      onPointerUp={some} onPointerCancel={some} onPointerLeave={some}
      onClickCapture={(e) => { if (andou.current > 5) e.stopPropagation(), e.preventDefault(), (andou.current = 0); }}
      onContextMenu={(e) => { if (cam.z > 1) e.preventDefault(), e.stopPropagation(), muda(() => ({ ...INTEIRA, suave: true })); }}>
      <div className={`folha-m${cam.suave ? " suave" : ""}`} style={{ width: `${cam.z * 100}%`, height: `${cam.z * 100}%`, left: `${-cam.x * cam.z * 100}%`, top: `${-cam.y * cam.z * 100}%` }}
        onClick={(e) => { if (!onClick || (e.target as HTMLElement).closest("button")) return; const r = e.currentTarget.getBoundingClientRect(); onClick(x0 + ((e.clientX - r.left) / r.width) * L, z0 + ((e.clientY - r.top) / r.height) * L); }}>
        <img src={img(nome)} alt="" draggable={false} width={1200} height={1200} />
        {children((x, z) => ({ left: `${((x - x0) / L) * 100}%`, top: `${((z - z0) / L) * 100}%` }), `${x0} ${z0} ${L} ${L}`)}
      </div>
      <div className="zoom" role="group" aria-label="Aproximar o mapa">
        <button aria-label="Aproximar" disabled={cam.z >= max * 0.99} onClick={() => (hideTip(), zoom(0.5, 0.5, 1.7, true))}>+</button>
        <button aria-label="Afastar" disabled={cam.z <= 1} onClick={() => (hideTip(), zoom(0.5, 0.5, 1 / 1.7, true))}>−</button>
      </div>
    </div>
  );
}
// os serviços de cada cidade: cada um no lugar dele. De meio longe, some o que ficaria em cima de outro; de perto aparecem todos, e quem está colado se afasta um pouco
interface Posto { k: string; s: Sinal; rot: string; nome: string; papel: string; x: number; z: number }
function postos(l: Posto[], m: number, lado: number): (Posto & { X: number; Z: number; t: boolean })[] { // `m`: pontos da tela por passo
  const d = lado / m, tudo = m >= 3.4, r: (Posto & { X: number; Z: number; t: boolean })[] = [];
  for (const q of l) if (tudo || !r.some((k) => Math.abs(k.x - q.x) < d && Math.abs(k.z - q.z) < d)) r.push({ ...q, X: q.x, Z: q.z, t: tudo });
  if (tudo) for (let v = 0; v < 14; v++) for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) { const a = r[i], b = r[j], dx = b.X - a.X || 0.01 * (i + 1), dz = b.Z - a.Z || 0.01, h = Math.hypot(dx, dz); if (h < d) { const f = (d - h) / 2 / h; (a.X -= dx * f), (a.Z -= dz * f), (b.X += dx * f), (b.Z += dz * f); } }
  // o nome embaixo só entra onde não cobre ícone nem outro nome
  const caixas = r.map((q): Caixa => [q.X * m, q.Z * m, lado / 2, lado / 2]);
  for (const q of r) { const c: Caixa = [q.X * m, q.Z * m + lado / 2 + 8, q.rot.length * 3.7, 7]; q.t = tudo && !caixas.some((k) => cobre(c, k) > 6); if (q.t) caixas.push(c); }
  return r;
}

const OFICINA: Record<string, string> = { cozinha: "Cozinha", costura: "Costura" }, rotulo = (id: string) => { const s = sinalDe(id)!; return (s === "oficina" && OFICINA[PEOPLE[id].oficina ?? ""]) || SINAL[s].nome; };
const portalDe = (p: { mapa: string; x: number; z: number }) => PORTAL_GRUPO.find((q) => q.mapa === p.mapa && Math.hypot(q.x - p.x, q.z - p.z) < 75);
// nomes sem encavalar: cada um procura, em volta do seu ponto, o lugar que menos cobre sinais e outros nomes (contas em % do quadro)
type Caixa = [number, number, number, number]; // meio, meia-largura, meia-altura
const cobre = (a: Caixa, b: Caixa) => Math.max(0, a[2] + b[2] - Math.abs(a[0] - b[0])) * Math.max(0, a[3] + b[3] - Math.abs(a[1] - b[1]));
function arruma(sinais: Caixa[], nomes: { t: string; x: number; y: number; d: number }[], F = 100): [number, number][] {
  const postos = [...sinais];
  return nomes.map(({ t, x, y, d }) => {
    const maior = Math.max(...t.split(" ").map((q) => q.length)), linhas = Math.ceil(t.length / Math.max(15, maior)), w = Math.min(t.length, Math.max(15, maior)) * 0.56, h = linhas * 1.15, dy = d + h, dx = d + w;
    let melhor: [number, number] = [x, y], menor = 1e9;
    for (const [i, j, custo] of [[0, d ? dy : 0, 0], [0, -dy, 0.4], [dx, 0, 0.8], [-dx, 0, 0.8], [dx * 0.7, dy, 1], [-dx * 0.7, dy, 1], [dx * 0.7, -dy, 1.2], [-dx * 0.7, -dy, 1.2], [0, dy * 1.9, 2.4], [0, -dy * 1.9, 2.6]]) {
      const X = Math.max(w + 0.6, Math.min(F - 0.6 - w, x + i)), Y = Math.max(h + 0.6, Math.min(F - 0.6 - h, y + j)), k = custo + postos.reduce((a, b) => a + cobre([X, Y, w, h], b), 0);
      if (k < menor) (menor = k), (melhor = [X, Y]);
    }
    postos.push([...melhor, w, h]);
    return melhor;
  });
}

// o que aparece na folha: cada um liga e desliga, e o navegador lembra. A coleta começa desligada: são dezenas de ferramentas
type Filtro = "caca" | "coleta" | "gente" | "servico";
const FILTROS: [Filtro, string][] = [["caca", "Caça"], ["servico", "Serviços"], ["gente", "Missões"], ["coleta", "Coleta"]], GUARDA = "aurem-mapa";
const leFiltros = (): Record<Filtro, boolean> => { const d = { caca: true, coleta: false, gente: true, servico: true }; try { return { ...d, ...JSON.parse(localStorage.getItem(GUARDA) ?? "{}") }; } catch { return d; } };
// sinais encostados viram um só, com a conta
function junta<T extends { x: number; z: number }>(l: T[], d: number) { const g: { x: number; z: number; n: number }[] = []; for (const q of l) { const a = g.find((k) => Math.hypot(k.x - q.x, k.z - q.z) < d); if (a) a.n++; else g.push({ x: q.x, z: q.z, n: 1 }); } return g; }
const toque = () => matchMedia("(hover: none), (max-width: 979px), (max-height: 559px)").matches; // celular (a mesma medida da tela, em App.tsx) ou sem mouse

// uma região: tudo que ela tem. Só dá pra mandar andar na que se está
function Regiao({ game, hud, m, viu, vai, avisa }: P & { m: Mapa; viu: (m: Mapa) => boolean; vai: (m: Mapa) => void; avisa: (t: string) => void }) {
  const pino = usePino();
  const [ve, setVe] = useState(leFiltros), [sel, setSel] = useState<string | null>(null), liga = (k: Filtro) => { const n = { ...ve, [k]: !ve[k] }; setVe(n), setSel(null); try { localStorage.setItem(GUARDA, JSON.stringify(n)); } catch { /* sem guardar, vale até fechar */ } };
  const c = cz(m), aqui = hud.mapa === m && floorAt(hud.x, hud.z) < 0, vista = quadro(m), L = vista[2];
  const spots = zonas(m).filter((z) => z.spot).sort((a, b) => a.levels[0] - b.levels[0] || a.levels[1] - b.levels[1]);
  const max = L / 85, [cam, setCam] = useState<Cam>(() => (pino?.mapa === m ? prende({ ...mira(vista, pino.x, pino.z - c, 190), suave: false }, max) : INTEIRA)), [W, setW] = useState(700), F = cam.z, ppm = (W * F) / L, longe = ppm < 1.7; // `ppm`: pontos da tela por passo
  useEffect(() => { if (pino?.mapa === m) setCam(prende(mira(vista, pino.x, pino.z - c, 190), max)); }, [pino]); // eslint-disable-line react-hooks/exhaustive-deps
  // (`longe`: a cidade ainda é um ícone só)
  const cheio = F < 2.2 && spots.filter((z) => !z.feroz).length > 16; // região grande: o nome do lugar de caça fica na dica, e na folha só cidade, marco e gruta
  const areas = LUG[m].filter((a) => !(longe && ve.servico && PEDRAS.some((p) => p.mapa === m && Math.hypot(p.x - a.x, p.z - a.z) < 48)) && !spots.some((s) => s.spot!.name === a.name) && !ENTRADAS.some((e) => e[1] === a.name));
  const pct = (x: number, z: number): [number, number] => [((x - vista[0]) / L) * 100 * F, ((z - vista[1]) / L) * 100 * F]; // em partes da tela, não da folha
  const coletas = (ve.coleta ? regioesDe(m) : []).map((r) => ({ r, p: spots.some((s) => Math.hypot(s.x - r.x, s.z - r.z) < (L * 0.05) / F) ? (L * 0.045) / F : 0 })), entradas = ENTRADAS.filter((e) => e[0] === m); // `p`: sai de baixo do número do lugar de caça
  // A ÁREA DA MISSÃO: só a da escolhida (ui/foco.ts), uma por região onde o alvo vive, com o número dela no centro
  const foco = focoDe(game, hud, m), marcasQ = (foco?.areas[m] ?? []).map((a) => ({ ...a, q: foco! })), passoQ = (L * 0.046) / F;
  const sobQ = (x: number, z: number) => marcasQ.some((a) => Math.abs(a.x - x) < passoQ && Math.abs(a.z - z) < passoQ * 0.8); // o ponto que ficaria embaixo do número some; os níveis vão pra dica dele
  const nivelQ = (a: { x: number; z: number; r: number }) => { const l = spots.filter((z) => !z.feroz && Math.hypot(z.x - a.x, z.z - a.z) < a.r); return l.length ? `Níveis ${Math.min(...l.map((z) => z.levels[0]))} a ${Math.max(...l.map((z) => z.levels[1]))}` : ""; };
  // lugar de caça é um pontinho da cor do perigo; o do seu nível tem um anel dourado. O número do nível só de perto, ou na dica
  const meu = (z: SpawnZone) => { const k = (z.levels[0] + z.levels[1]) / 2; return (k >= hud.level - 1.5 && k <= hud.level + 1.5); };
  const escolhido = spots.find((z) => z.spot!.id === sel), ficha = (z: SpawnZone) => {
    const s = z.spot!, vivo = game.world.spots.find((q) => q.id === s.id);
    return (
      <>
        <h5>{s.name}</h5>
        <p>Níveis {z.levels[0]} a {z.levels[1]} · {z.feroz ? "um só, que volta depois de cair" : `${z.groups} bandos`}</p>
        {!z.feroz && <p>{quem(z).map(([n, k]) => `${k > 1 ? `${k} × ` : ""}${doNivel(n, meio(z)).name}`).join(", ")}</p>}
        <p className="good">{z.feroz ? `Muito mais forte, e vale ${Math.round(ferozVale(z.levels[0]))} vezes a experiência do comum` : RENDA[s.renda].nome}</p>
        {(() => { const k = xpPorNivel(hud.level, z.levels[1] - (z.feroz ? FEROZ_CONTA : 0)); const alto = z.levels[1] - hud.level > ACIMA_LIVRE; return alto ? <p className="bad">Muito acima do seu nível: você tira menos dano deles e apanha mais</p> : k < 1 && <p className="dim">Abaixo do seu nível: rende só {Math.round(k * 100)}% da experiência</p>; })()}
        <p>O que mais cai aqui: <b>{[...new Set([conjuntoDe(z.levels[0]), conjuntoDe(z.levels[1])])].map((k) => (k ? `Conjunto ${CONJUNTO[k].de}` : `equipamento de nível ${LISO}`)).join(" e ")}</b></p>
        <p>{MODO[s.modo]}. {s.dica}</p>
        {!z.feroz && <p className="dim">Líder: {s.lider}{vivo?.boss ? ", está lá agora!" : ` (${vivo ? (vivo.due ? LIDER_A_CADA : vivo.kills) : 0}/${LIDER_A_CADA} abates)`}</p>}
      </>
    );
  };
  // cidade e vilarejo: a pedra, e o que se faz ali. Quem está a até 75 passos dela é de lá
  const cidades = PEDRAS.filter((p) => p.mapa === m).map((p) => ({ p, gente: game.moradores.filter((n) => sinalDe(n.id) && Math.hypot(n.x - p.x, n.z - p.z) < 75).sort((a, b) => ORDEM.indexOf(sinalDe(a.id)!) - ORDEM.indexOf(sinalDe(b.id)!)) }));
  const chega = (p: { x: number; z: number }, gente: { x: number; z: number }[]) => { const X = [p, ...gente].map((q) => q.x), Z = [p, ...gente].map((q) => q.z - c), a = Math.min(...X), b = Math.max(...X), d = Math.min(...Z), e = Math.max(...Z); setSel(null), hideTip(), setCam(prende(mira(vista, (a + b) / 2, (d + e) / 2, Math.max(95, Math.max(b - a, e - d) + 26)), max)); };
  const servicos = !ve.servico ? [] : cidades.flatMap(({ p, gente }) => { const o = portalDe(p); return postos([{ k: "pedra:" + p.id, s: "pedra" as Sinal, rot: longe ? p.nome : SINAL.pedra.nome, nome: p.nome, papel: "Pedra de Retorno", x: p.x, z: p.z - c }, ...(longe ? [] : [...(o ? [{ k: "portal", s: "portal" as Sinal, rot: "Masmorras", nome: "Portal das masmorras", papel: "Achar grupo e entrar", x: o.x, z: o.z - c }] : []), ...(p.id === "vale" ? [{ k: "terreno", s: "terreno" as Sinal, rot: "Campo Novo", nome: "Porteira do Campo Novo", papel: "O seu terreno", x: PORTAO_TERRA.x, z: PORTAO_TERRA.z - c }] : []), ...gente.map((n) => ({ k: n.id, s: sinalDe(n.id)!, rot: rotulo(n.id), nome: n.nome, papel: n.papel, x: n.x, z: n.z - c }))])], ppm, toque() ? 30 : 36).map((q) => ({ ...q, longe, ir: () => chega(p, [...gente, ...(o ? [o] : [])]), tem: gente })); });
  const servico = servicos.find((q) => "s:" + q.k === sel);
  const saidas = SAIDAS[m].map(([x, z, to]): [number, number, Mapa] => { const k = PEDRAS.some((p) => p.mapa === m && Math.hypot(p.x - x, p.z - c - z) < 48) ? (L * 0.036) / F : 0; return Math.abs(x) > Math.abs(z) ? [x + Math.sign(x) * k, z, to] : [x, z + Math.sign(z) * k, to]; }) // sai de baixo do ícone da cidade
    .map(([x, z, to]) => ({ to, x: Math.max(vista[0] + L * 0.16, Math.min(vista[0] + L * 0.84, x)), z, seta: Math.abs(x) > Math.abs(z) ? (x > 0 ? "→" : "←") : z > 0 ? "↓" : "↑" }));
  // PEDRAS DE VIAGEM: todas no mapa, sempre. Perto de uma, todas acendem e o clique já leva
  const daqui = aqui ? VIAGEM.find((p) => p.id === hud.pedra) : undefined, destinos = daqui ? VIAGEM.filter((p) => p.mapa === m && p !== daqui) : [];
  // nenhuma pedra fica em cima de outro sinal (dono, 02/01/2027): a da cidade, quando dá pra viajar, entra no lugar do ícone da cidade; as outras dão um passo pro lado, e o nome vai pra cima ou pra baixo
  const naVista = servicos.filter((q) => !destinos.some((p) => q.k === "pedra:" + p.id)), lado = toque() ? 17 : 20, tela = (x: number, z: number) => pct(x, z).map((v) => (v * W) / 100) as [number, number];
  const cheios: Caixa[] = [...naVista.map((q): Caixa => [...tela(q.X, q.Z), lado, lado]), ...entradas.map((e): Caixa => { const [a, b] = tela(e[2][0], e[2][1] - c); return [a, b, 12, 12]; }), ...(ve.caca ? spots : []).map((z): Caixa => [...tela(z.x, z.z - c), cheio ? 6 : 19, cheio ? 6 : 10]), ...coletas.map(({ r, p }): Caixa => [...tela(r.x + p, r.z - c + p * 0.8), 11, 11]), ...saidas.map((q): Caixa => [...tela(q.x, q.z), (regiaoDe(q.to).nome.length + 2) * 4, 12])];
  const pedras = [...destinos.filter((p) => !MARCOS.includes(p)), ...MARCOS.filter((p) => p.mapa === m)].map((p) => {
    const [x, y] = tela(p.x, p.z - c), fixa = !MARCOS.includes(p), custa = (b: Caixa) => cheios.reduce((t, k) => t + cobre(b, k), 0); let bom: [number, number] = [x, y], menor = custa([x, y, lado, lado]);
    if (!fixa) for (const r of [14, 22, 30, 38, 46]) { if (menor < 1) break; for (let i = 0; i < 12; i++) { const X = x + Math.cos(i * 0.5236) * r, Y = y + Math.sin(i * 0.5236) * r, k = custa([X, Y, lado, lado]); if (k < menor - 20 || (k < 1 && menor >= 1)) (menor = k), (bom = [X, Y]); } }
    cheios.push([...bom, lado, lado]);
    return { p, x: bom[0], y: bom[1] };
  }).map((q, _, l) => { if (!daqui || q.p === daqui) return { ...q, cima: false }; const w = q.p.nome.length * 3.7, outros = [...cheios, ...l.filter((k) => k !== q).map((k): Caixa => [k.x, k.y + lado + 10, k.p.nome.length * 3.7, 7])], custa = (y: number) => outros.reduce((t, k) => t + cobre([q.x, y, w, 7], k), 0); return { ...q, cima: custa(q.y - lado - 10) < custa(q.y + lado + 10) }; });
  const nomes = [...entradas.map((e) => ({ t: e[1], c: "mas", p: pct(e[2][0], e[2][1] - c), d: 1.7 })), ...(cheio || !ve.caca ? [] : spots.filter((z) => !z.feroz).map((z) => ({ t: z.spot!.name, c: "", p: pct(z.x, z.z - c), d: 2.1 }))), ...areas.filter((a) => !saidas.some((q) => Math.hypot(q.x - a.x, q.z - a.z + c) < (L * 0.07) / F)).map((a) => ({ t: a.name, c: "", p: pct(a.x, a.z - c), d: 0 }))].filter((n) => !destinos.some((p) => p.nome === n.t)); // a pedra acesa já leva o nome do lugar
  const lugar = arruma(
    [...pedras.flatMap(({ p, x, y, cima }): Caixa[] => { const u = 100 / W; return [[x * u, y * u, (lado + 2) * u, (lado + 2) * u], ...(daqui && p !== daqui ? [[x * u, (y + (cima ? -1 : 1) * (lado + 10)) * u, p.nome.length * 3.7 * u, 8 * u] as Caixa] : [])]; }), ...servicos.map((q): Caixa => [...pct(q.X, q.Z), 1900 / W, 1900 / W]), ...servicos.filter((q) => q.longe).map((q): Caixa => { const [a, b] = pct(q.X, q.Z); return [a, b + (b > 100 * F - 9 ? -2900 : 2900) / W, (q.rot.length * 400) / W, 900 / W]; }), ...(ve.caca ? spots : []).map((z): Caixa => [...pct(z.x, z.z - c), cheio ? 1 : 3.1, cheio ? 1 : 1.6]), ...entradas.map((e): Caixa => [...pct(e[2][0], e[2][1] - c), 1.4, 1.4]), ...coletas.map(({ r, p }): Caixa => [...pct(r.x + p, r.z - c + p * 0.8), cheio ? 1.2 : 1.7, cheio ? 1.2 : 1.7]), ...saidas.map((q): Caixa => [...pct(q.x, q.z), (regiaoDe(q.to).nome.length + 2) * 0.6, 2])],
    nomes.map((n) => ({ t: n.t, x: n.p[0], y: n.p[1], d: n.d })), 100 * F,
  );
  const viaja = (p: (typeof VIAGEM)[number]) => (setSel(null), hideTip(), game.teleporta(p.id));
  const anda = (x: number, z: number) => (aqui ? game.walk(Math.round(x), Math.round(z)) : avisa("Você não está nesta região: vá até ela primeiro, a pé, de carroça ou de grifo."));
  return (
    <>
    <Lupa nome={`r-${m}`} vista={vista} cam={cam} muda={setCam} max={max} largura={setW} onClick={aqui ? (x, z) => (sel ? setSel(null) : anda(x, z + c)) : undefined}>
      {(pos, vb) => (
        <>
          {F > 1.9 && cidades.map(({ p }) => { const u = img(`c-${p.id}`); return u && <img key={"c" + p.id} className="de-perto" src={u} alt="" draggable={false} style={{ ...pos(p.x - PERTO, p.z - c - PERTO), width: `${((PERTO * 2) / L) * 100}%` }} />; })}
          <svg viewBox={vb} className="so">
            {marcasQ.map((a, i) => <circle key={i} cx={a.x} cy={a.z - c} r={a.r} className={`missao${a.q.dia ? " dia" : ""}`} />)}
          </svg>
          {nomes.map((n, i) => <span key={n.t} className={`area ${n.c}${cheio ? " cheia" : ""}`} style={{ left: `${lugar[i][0] / F}%`, top: `${lugar[i][1] / F}%` }}>{n.t}</span>)}
          {entradas.map(([, n, [x, z], t]) => <button key={n} className="cave" aria-label={`${n}. Ir até lá`} style={pos(x, z - c)} onClick={() => anda(x, z)} {...tipFor(() => <><h5>{n}</h5><p>{t}</p></>)}><i /></button>)}
          {coletas.map(({ r, p }, i) => {
            return (
              <button key={"r" + i} className={cheio ? "coleta mini" : "coleta"} style={pos(r.x + p, r.z - c + p * 0.8)} aria-label={`${OFICIOS[r.of].ponto[r.tier]}. Ir até lá`} onClick={() => anda(r.x, r.z)} {...tipFor(() => <><h5>{OFICIOS[r.of].ponto[r.tier]}</h5><p>{OFICIOS[r.of].nome}, a partir do nível {NIVEL_T[r.tier]}</p><p className="dim">{r.r ? "Sempre tem um pouco aqui. De meia em meia hora, outra área do mapa fica farta." : "Sempre tem aqui."}</p></>)}>
                <Icon of="itens" id={`ferr-${r.of}-1`} />
              </button>
            );
          })}
          {ve.caca && spots.filter((z) => z.spot!.id === sel || !sobQ(z.x, z.z)).map((z) => {
            const s = z.spot!, grande = !cheio || sel === s.id;
            return (
              <button key={s.id} className={`spot${z.feroz ? " feroz" : ""}${grande ? "" : " longe"}${meu(z) ? " meu" : ""}${sel === s.id ? " on" : ""}`} style={{ ...pos(z.x, z.z - c), "--c": threat(z.levels[1], hud.level) } as React.CSSProperties} aria-label={`${s.name}${z.feroz ? ", ferozes" : ""}, níveis ${z.levels.join(" a ")}. ${toque() ? "Ver" : "Ir até lá"}`} onClick={() => (toque() ? setSel(sel === s.id ? null : s.id) : anda(z.x, z.z))} {...(toque() ? {} : tipFor(() => ficha(z)))}>
                {grande ? <b>{z.levels[0]}–{z.levels[1]}</b> : <i />}
              </button>
            );
          })}
          {naVista.map((q) => (
            <button key={q.k} className={`servico${sel === "s:" + q.k ? " on" : ""}${q.longe ? " longe" : ""}${pct(q.X, q.Z)[1] > 100 * F - 9 ? " cima" : ""}`} style={pos(q.X, q.Z)} aria-label={q.longe ? `Aproximar ${q.nome}` : `${q.nome}, ${q.papel}. ${toque() ? "Ver" : "Ir até lá"}`}
              onClick={() => (q.longe ? q.ir() : toque() ? setSel(sel === "s:" + q.k ? null : "s:" + q.k) : anda(q.x, q.z + c))}
              {...(toque() ? {} : tipFor(() => (q.longe ? <><h5>{q.nome}</h5>{q.tem.map((n) => <p key={n.id} className="quem"><Marca s={sinalDe(n.id)!} />{n.nome}, {n.papel.toLowerCase()}</p>)}<p className="dim">Clique pra aproximar</p></> : <><h5>{q.nome}</h5><p>{q.papel}</p>{aqui && <p className="dim">Clique pra andar até lá</p>}</>)))}>
              <Marca s={q.s} />{(q.t || q.longe) && <b>{q.rot}</b>}
            </button>
          ))}
          {pedras.map(({ p, x, y, cima }) => (
            <button key={p.id} className={`servico pdv${daqui && p !== daqui ? " acesa longe" : ""}${cima ? " cima" : ""}`} style={{ left: `${(x / (W * F)) * 100}%`, top: `${(y / (W * F)) * 100}%` }} aria-label={`Pedra de Viagem, ${p.nome}. ${daqui && p !== daqui ? "Viajar pra lá" : "Ir até lá"}`}
              onClick={() => (daqui && p !== daqui ? viaja(p) : anda(p.x, p.z + 1))} {...(toque() ? {} : tipFor(() => <><h5>{p.nome}</h5><p>Pedra de Viagem</p><p className={daqui ? "good" : "dim"}>{p === daqui ? "Você está aqui" : daqui ? "Clique pra viajar" : "Chegue perto de qualquer pedra deste mapa pra viajar até aqui"}</p></>))}>
              <Marca s="viagem" />{daqui && p !== daqui && <b>{p.nome}</b>}
            </button>
          ))}
          {saidas.map(({ x, z, to, seta }) => {
            const r = regiaoDe(to);
            return <button key={to} className="saida" style={pos(x, z)} onClick={() => (viu(to) ? vai(to) : avisa(`Você ainda não esteve em ${r.nome}. A passagem é por aqui.`))} {...tipFor(() => <><h5>{r.nome}</h5><p>Níveis {r.niveis.replace("–", " a ")}</p>{!entraEm(game.ch.d, to) && <p className="risk">Abre no nível {NV_MAPA[to]}</p>}<p className="dim">{viu(to) ? "Clique pra abrir o mapa" : "Você ainda não esteve lá"}</p></>)}>{seta} {r.nome}</button>;
          })}
          {aqui && ve.gente && [false, true].flatMap((dia) => junta(hud.dots.filter((d) => d.k === "offer" && !!d.dia === dia), (L * 0.045) / F).map((d, i) => <span key={"o" + dia + i} className={`qm${dia ? " dia" : ""}${!longe ? " alto" : ""}`} style={pos(d.x, d.z - c)}>!{d.n > 1 && <b>{d.n}</b>}</span>))}
          {marcasQ.map((a, i) => <button key={"a" + i} className={`nq${a.q.dia ? " dia" : ""}`} style={pos(a.x, a.z - c)} aria-label={`Missão ${a.q.num}, ${a.q.title}. Ir pra perto`} onClick={() => anda(a.x, a.z)} {...tipFor(() => <><h5>{a.q.num}. {a.q.title}</h5><p>{a.q.falta}</p>{a.q.need > 1 && !a.q.passos && <p className="good">{a.q.n} de {a.q.need}</p>}{nivelQ(a) && <p>{nivelQ(a)}</p>}<p className="dim">Está em algum lugar desta área</p></>)}>{a.q.num}</button>)}
          {hud.quests.filter((q) => q.ready && q.gmapa === m).map((q) => <button key={"e" + q.id} className={`qm entrega${q.dia ? " dia" : ""}${!longe ? " alto" : ""}`} aria-label={`Entregar ${q.title} a ${q.giver}. Ir até lá`} style={pos(q.gx, q.gz - c)} onClick={() => anda(q.gx, q.gz)} {...tipFor(() => <><h5>{q.giver}</h5><p>Entregar: {q.title}</p></>)}>?</button>)}
          {hud.grupo.filter((q) => q.mapa === m).map((q) => <span key={q.id} className="amigo" style={pos(q.x, q.z - c)}><b>{q.nome}</b></span>)}
          {pino?.mapa === m && <span className="pino" style={pos(pino.x, pino.z - c)}><b>{pino.nome}</b></span>}
          {aqui && <span className="you" style={{ ...pos(hud.x, hud.z - c), rotate: `${Math.PI - hud.facing}rad` }} />}
        </>
      )}
    </Lupa>
    <div className="filtros" role="group" aria-label="O que mostrar">{FILTROS.map(([k, t]) => <button key={k} aria-pressed={ve[k]} onClick={() => liga(k)}>{t}</button>)}</div>
    {servico && <div className="lugar"><h5>{servico.nome}</h5><p>{servico.papel}</p><Btn small main onClick={() => (setSel(null), anda(servico.x, servico.z + c))}>Andar até lá</Btn></div>}
    {escolhido && <div className="lugar">{ficha(escolhido)}<Btn small main onClick={() => (setSel(null), anda(escolhido.x, escolhido.z))}>Andar até lá</Btn></div>}
    </>
  );
}

// dentro de caverna e masmorra: a planta do andar, como sempre foi
function Andar({ game, hud }: P) {
  const ref = useRef<HTMLCanvasElement>(null), mp = game.mini, S = mp.canvas.width, fl = FLOORS[floorAt(hud.x, hud.z)];
  useEffect(() => {
    const c = ref.current!.getContext("2d")!;
    c.imageSmoothingEnabled = true;
    c.clearRect(0, 0, 960, 960);
    c.filter = "sepia(.5) brightness(1.5)";
    c.drawImage(mp.canvas, 0, 0, 960, 960);
    c.filter = "none";
  }, [mp.canvas]);
  const pos = (x: number, z: number) => ({ left: `${((x - mp.ox) / S) * 100}%`, top: `${((z - mp.oz) / S) * 100}%` });
  return (
    <div className="chart andar">
      <canvas ref={ref} width={960} height={960} aria-label="Clique pra andar até lá" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); game.walk(Math.round(mp.ox + ((e.clientX - r.left) / r.width) * S), Math.round(mp.oz + ((e.clientY - r.top) / r.height) * S)); }} />
      <span className="stair" style={pos(...fl.up)}>▲</span>
      {fl.down && <span className="stair" style={pos(...fl.down)}>▼</span>}
      {hud.grupo.filter((q) => q.aqui).map((q) => <span key={q.id} className="amigo" style={pos(q.x, q.z)}><b>{q.nome}</b></span>)}
      <span className="you" style={{ ...pos(hud.x, hud.z), rotate: `${Math.PI - hud.facing}rad` }} />
    </div>
  );
}

import { LADOS } from "@/sim/faccoes";
import { REGRA_MAPA } from "@/sim/regra-mapa";
import { BrasaoFaccao, useGuerra } from "./Faccao";
import { useEffect, useRef, useState } from "react";
import { CONJUNTO, LISO, conjuntoDe } from "@/sim/data/conjuntos";
import { TERRAS } from "@/game/terras";
import { CAVE_ENTRANCES, FLOORS, floorAt } from "@/sim/data/caves";
import { LUGARES_B } from "@/sim/data/baixada";
import { LUGARES_A } from "@/sim/data/altamonte";
import { LUGARES_K } from "@/sim/data/garganta";
import { LUGARES_N } from "@/sim/data/passo";
import { LUGARES_S } from "@/sim/data/salinas";
import { LUGARES_H } from "@/sim/data/floresta";
import { LUGARES_G } from "@/sim/data/ferrovale";
import { LUGARES_F } from "@/sim/data/brejo";
import { LUGARES_D } from "@/sim/data/breu";
import { CELEIRO_ENTRADA } from "@/sim/data/celeiro";
import { CRIPTA_ENTRADA } from "@/sim/data/cripta";
import { ESCONDERIJO_ENTRADA } from "@/sim/data/esconderijo";
import { LUGARES } from "@/sim/data/estrada";
import { FORTIM_ENTRADA } from "@/sim/data/fortim";
import { MINA_ENTRADA } from "@/sim/data/mina";
import { CASTELO_ENTRADA } from "@/sim/data/castelo";
import { PEDREIRA_ENTRADA } from "@/sim/data/pedreira";
import { FORTE_ENTRADA } from "@/sim/data/forte";
import { POCOS_ENTRADA } from "@/sim/data/pocos";
import { PORAO_ENTRADA } from "@/sim/data/porao";
import { CASULOS_ENTRADA } from "@/sim/data/casulos";
import { SERRARIA_ENTRADA } from "@/sim/data/serraria";
import { MOINHO_ENTRADA } from "@/sim/data/moinho";
import { MONSTERS } from "@/sim/data/monsters";
import { LUGARES_M } from "@/sim/data/morro";
import { REGIOES_M, SAIDAS, TERRAS_M, VISTA_MUNDO, contornoM, meioDe, quadro, regiaoDe, type RegiaoM, type TerraId } from "@/sim/data/mundo";
import { NIVEL_T, OFICIOS } from "@/sim/data/oficios";
import type { Mapa } from "@/sim/data/passagens";
import { PEDRAS, PORTAL_GRUPO } from "@/sim/data/pedras";
import { QUESTS, alvosDe } from "@/sim/data/people";
import { ferozVale, LIDER_A_CADA, MODO, RENDA, type SpawnZone } from "@/sim/data/spots";
import { ZONAS } from "@/sim/data/lugares";
import { ACIMA_LIVRE, FEROZ_CONTA, xpPorNivel } from "@/sim/progression";
import { AREAS, type Area } from "@/sim/data/vale";
import { threat, type P } from "./Hud";
import { Btn, Icon, hideTip, tipFor } from "./kit";
import { poePino, usePino } from "./Onde";
import { regioesDe } from "./Oficios";
import { EscudoPvp, Marca, ORDEM, sinalDe } from "./sinais";

// O MAPA (tecla M), em andares: Mundo → terra → região. Clicar entra, o botão direito volta, e o caminho em cima leva a qualquer um.
// O que se vê sai da mesma planta em que se anda (sim/data/mundo.ts e contornos.ts). Os desenhos são gravados por tools/mundo.mjs.
const IMG = import.meta.glob("../assets/mapa/*.webp", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const img = (n: string) => IMG[`../assets/mapa/${n}.webp`];
type Vista = { k: "mundo" } | { k: "terra"; id: TerraId } | { k: "regiao"; m: Mapa } | { k: "andar" };

const cz = (m: Mapa) => (m === "vale" ? 0 : TERRAS[m].cz);
const LUG: Record<Mapa, Area[]> = { vale: AREAS, estrada: LUGARES, morro: LUGARES_M, baixada: LUGARES_B, breu: LUGARES_D, brejo: LUGARES_F, altamonte: LUGARES_A, ferrovale: LUGARES_G, floresta: LUGARES_H, salinas: LUGARES_S, passo: LUGARES_N, garganta: LUGARES_K };
const zonas = (m: Mapa): SpawnZone[] => ZONAS[m];
const quem = (z: SpawnZone) => z.mix ?? [[z.monster, z.groupSize[1]] as [string, number]];
// masmorras e cavernas: onde se entra e o que tem lá
const ENTRADAS: [Mapa, string, [number, number], string][] = [
  ...CAVE_ENTRANCES.map((a): [Mapa, string, [number, number], string] => ["vale", a.name, [a.x, a.z], "Entrada de caverna"]),
  ["vale", "Porão dos Palheiros", PORAO_ENTRADA, "Porão de ratazanas, níveis 1 a 5, dois andares"],
  ["estrada", "Mina do Corvo", MINA_ENTRADA, "Masmorra, níveis 14 a 18, três andares e três chefes"],
  ["estrada", "Celeiro Abandonado", CELEIRO_ENTRADA, "Masmorra de garimpo, níveis 17 a 20, três andares e três chefes. Cai muito bronze e ferro"],
  ["morro", "Esconderijo dos Bandidos", ESCONDERIJO_ENTRADA, "Masmorra, níveis 23 a 25, três andares e quatro chefes. Armas do Cofre (dano crítico) e o conjunto do Carcereiro"],
  ["morro", "Fortim Abandonado", FORTIM_ENTRADA, "Masmorra de desafio, níveis 25 a 28, três andares e quatro chefes. Cada chefe aparece uma vez por dia, com Cinzel e pergaminho raro"],
  ["baixada", "Cripta da Vila Velha", CRIPTA_ENTRADA, "Masmorra, níveis 20 a 22, três andares e quatro chefes. Armas mágicas e o conjunto do Caminhante"],
  ["breu", "Serraria Velha", SERRARIA_ENTRADA, "Masmorra de garimpo, níveis 30 a 32, três andares e quatro chefes. Cai muito aço, e o conjunto do Vigia"],
  ["altamonte", "Castelo dos Desertores", CASTELO_ENTRADA, "Masmorra, níveis 38 a 40, três andares e quatro chefes. Escudos e armas do Castelo, e o conjunto do Desertor"],
  ["salinas", "Pedreira de Salgema", PEDREIRA_ENTRADA, "Masmorra de garimpo, níveis 43 a 45, três andares e quatro chefes. Muito equipamento, pedra de refino e Aço Temperado"],
  ["garganta", "Forte dos Saqueadores", FORTE_ENTRADA, "Masmorra, níveis 47 a 50, três andares e quatro chefes. Conjuntos do Saqueador (força) e da Alcateia (velocidade)"],
  ["ferrovale", "Poços de Ferrovale", POCOS_ENTRADA, "Masmorra, níveis 45 a 48, três andares e quatro chefes. Armas pesadas de Ferrovale (penetração)"],
  ["breu", "Casulos do Breu", CASULOS_ENTRADA, "Masmorra, níveis 33 a 35, três andares e quatro chefes. Arcos e bestas da Cordoaria, e o conjunto da Caçada"],
  ["brejo", "Moinho Submerso", MOINHO_ENTRADA, "Masmorra de desafio, níveis 34 a 37, três andares e quatro chefes. Cada chefe aparece uma vez por dia, com Cinzel e pergaminho raro"],
];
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
  return (
    <div onContextMenu={(e) => (e.preventDefault(), volta())}>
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
      {prontas.length > 0 && (
        <div className="entregas">
          <h5>Pronto pra entregar</h5>
          <ul>{prontas.map((q) => <li key={q.id}><button className={q.dia ? "dia" : ""} aria-pressed={v.k === "regiao" && v.m === q.gmapa} onClick={() => vai({ k: "regiao", m: q.gmapa! })}><i>?</i><span><b>{q.title}</b><small>{q.giver}, {regiaoDe(q.gmapa!).nome}</small></span></button></li>)}</ul>
        </div>
      )}
      <p className="legend" role="status">{aviso || (pino && v.k === "regiao" && v.m === pino.mapa ? `${pino.nome} fica em ${pino.lugar}, ${regiaoDe(pino.mapa).nome}: siga o pino. ${pino.mapa === aqui ? "" : "Vá a pé, de carroça ou de grifo, ou use o Retorno."}` : v.k === "mundo" ? "Clique numa terra pra ver as regiões dela." : v.k === "terra" ? "Clique numa região pra abrir o mapa dela. Pra voltar: os nomes em cima ou o botão direito." : v.k === "andar" ? `${andar?.name}, ${-(andar?.depth ?? 0)}º andar. ▲ sobe${andar?.down ? ", ▼ desce" : ""}.` : v.m === aqui && !andar ? (toque() ? "Toque num lugar de caça pra ver quem mora lá." : "Clique num lugar pra andar até lá. Com número: caça do seu nível.") : "Você não está nesta região. As setas abrem o mapa vizinho.")}</p>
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

const portalDe = (p: { mapa: string; x: number; z: number }) => PORTAL_GRUPO.find((q) => q.mapa === p.mapa && Math.hypot(q.x - p.x, q.z - p.z) < 75);
// nomes sem encavalar: cada um procura, em volta do seu ponto, o lugar que menos cobre sinais e outros nomes (contas em % do quadro)
type Caixa = [number, number, number, number]; // meio, meia-largura, meia-altura
const cobre = (a: Caixa, b: Caixa) => Math.max(0, a[2] + b[2] - Math.abs(a[0] - b[0])) * Math.max(0, a[3] + b[3] - Math.abs(a[1] - b[1]));
function arruma(sinais: Caixa[], nomes: { t: string; x: number; y: number; d: number }[]): [number, number][] {
  const postos = [...sinais];
  return nomes.map(({ t, x, y, d }) => {
    const maior = Math.max(...t.split(" ").map((q) => q.length)), linhas = Math.ceil(t.length / Math.max(15, maior)), w = Math.min(t.length, Math.max(15, maior)) * 0.56, h = linhas * 1.15, dy = d + h, dx = d + w;
    let melhor: [number, number] = [x, y], menor = 1e9;
    for (const [i, j, custo] of [[0, d ? dy : 0, 0], [0, -dy, 0.4], [dx, 0, 0.8], [-dx, 0, 0.8], [dx * 0.7, dy, 1], [-dx * 0.7, dy, 1], [dx * 0.7, -dy, 1.2], [-dx * 0.7, -dy, 1.2], [0, dy * 1.9, 2.4], [0, -dy * 1.9, 2.6]]) {
      const X = Math.max(w + 0.6, Math.min(99.4 - w, x + i)), Y = Math.max(h + 0.6, Math.min(99.4 - h, y + j)), k = custo + postos.reduce((a, b) => a + cobre([X, Y, w, h], b), 0);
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
  const cheio = spots.filter((z) => !z.feroz).length > 16; // região grande: o nome do lugar de caça fica na dica, e na folha só cidade, marco e gruta
  const areas = LUG[m].filter((a) => !spots.some((s) => s.spot!.name === a.name) && !ENTRADAS.some((e) => e[1] === a.name));
  const pct = (x: number, z: number): [number, number] => [((x - vista[0]) / L) * 100, ((z - vista[1]) / L) * 100];
  const coletas = (ve.coleta ? regioesDe(m) : []).map((r) => ({ r, p: spots.some((s) => Math.hypot(s.x - r.x, s.z - r.z) < L * 0.05) ? L * 0.045 : 0 })), entradas = ENTRADAS.filter((e) => e[0] === m); // `p`: sai de baixo do número do lugar de caça
  // do seu nível (ou da sua missão): a marca com o número. Os outros ficam num pontinho da cor do perigo
  const alvos = new Set(hud.quests.filter((e) => !e.done && !e.ready).flatMap((q) => alvosDe(QUESTS.find((d) => d.id === q.id)!)));
  const meu = (z: SpawnZone) => { const k = (z.levels[0] + z.levels[1]) / 2; return (k >= hud.level - 1.5 && k <= hud.level + 1.5) || quem(z).some(([n]) => alvos.has(n)); };
  const escolhido = spots.find((z) => z.spot!.id === sel), ficha = (z: SpawnZone) => {
    const s = z.spot!, vivo = game.world.spots.find((q) => q.id === s.id);
    return (
      <>
        <h5>{s.name}</h5>
        <p>Níveis {z.levels[0]} a {z.levels[1]} · {z.feroz ? "um só, que volta depois de cair" : `${z.groups} bandos`}</p>
        {!z.feroz && <p>{quem(z).map(([n, k]) => `${k > 1 ? `${k} × ` : ""}${MONSTERS[n].name}`).join(", ")}</p>}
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
  const cidade = cidades.find((q) => q.p.id === sel);
  const saidas = SAIDAS[m].map(([x, z, to]) => ({ to, x: Math.max(vista[0] + L * 0.16, Math.min(vista[0] + L * 0.84, x)), z, seta: Math.abs(x) > Math.abs(z) ? (x > 0 ? "→" : "←") : z > 0 ? "↓" : "↑" }));
  const nomes = [...entradas.map((e) => ({ t: e[1], c: "mas", p: pct(e[2][0], e[2][1] - c), d: 1.7 })), ...(cheio || !ve.caca ? [] : spots.filter((z) => !z.feroz).map((z) => ({ t: z.spot!.name, c: "", p: pct(z.x, z.z - c), d: 2.1 }))), ...areas.filter((a) => !saidas.some((q) => Math.hypot(q.x - a.x, q.z - a.z + c) < L * 0.07)).map((a) => ({ t: a.name, c: "", p: pct(a.x, a.z - c), d: 0 }))];
  const lugar = arruma(
    [...(ve.caca ? spots : []).map((z): Caixa => [...pct(z.x, z.z - c), meu(z) || !cheio ? 3.1 : 1, meu(z) || !cheio ? 1.6 : 1]), ...entradas.map((e): Caixa => [...pct(e[2][0], e[2][1] - c), 1.4, 1.4]), ...coletas.map(({ r, p }): Caixa => [...pct(r.x + p, r.z - c + p * 0.8), cheio ? 1.2 : 1.7, cheio ? 1.2 : 1.7]), ...saidas.map((q): Caixa => [...pct(q.x, q.z), (regiaoDe(q.to).nome.length + 2) * 0.6, 2])],
    nomes.map((n) => ({ t: n.t, x: n.p[0], y: n.p[1], d: n.d })),
  );
  const anda = (x: number, z: number) => (aqui ? game.walk(Math.round(x), Math.round(z)) : avisa("Você não está nesta região: vá até ela primeiro, a pé, de carroça ou de grifo."));
  return (
    <>
    <Quadro nome={`r-${m}`} vista={vista} onClick={aqui ? (x, z) => (sel ? setSel(null) : anda(x, z + c)) : undefined}>
      {(pos, vb) => (
        <>
          <svg viewBox={vb} className="so">
            {hud.quests.filter((e) => !e.done && !e.ready).flatMap((q) => spots.filter((z) => quem(z).some(([n]) => alvosDe(QUESTS.find((d) => d.id === q.id)!).includes(n))).map((z) => <circle key={q.id + z.spot!.id} cx={z.x} cy={z.z - c} r={z.radius} className="caca" />))}
          </svg>
          {nomes.map((n, i) => <span key={n.t} className={`area ${n.c}${cheio ? " cheia" : ""}`} style={{ left: `${lugar[i][0]}%`, top: `${lugar[i][1]}%` }}>{n.t}</span>)}
          {entradas.map(([, n, [x, z], t]) => <button key={n} className="cave" aria-label={`${n}. Ir até lá`} style={pos(x, z - c)} onClick={() => anda(x, z)} {...tipFor(() => <><h5>{n}</h5><p>{t}</p></>)}><i /></button>)}
          {coletas.map(({ r, p }, i) => {
            return (
              <button key={"r" + i} className={cheio ? "coleta mini" : "coleta"} style={pos(r.x + p, r.z - c + p * 0.8)} aria-label={`${OFICIOS[r.of].ponto[r.tier]}. Ir até lá`} onClick={() => anda(r.x, r.z)} {...tipFor(() => <><h5>{OFICIOS[r.of].ponto[r.tier]}</h5><p>{OFICIOS[r.of].nome}, a partir do nível {NIVEL_T[r.tier]}</p></>)}>
                <Icon of="itens" id={`ferr-${r.of}-1`} />
              </button>
            );
          })}
          {ve.caca && spots.map((z) => {
            const s = z.spot!, grande = meu(z) || !cheio || sel === s.id;
            return (
              <button key={s.id} className={`spot${z.feroz ? " feroz" : ""}${grande ? "" : " longe"}${sel === s.id ? " on" : ""}`} style={{ ...pos(z.x, z.z - c), "--c": threat(z.levels[1], hud.level) } as React.CSSProperties} aria-label={`${s.name}${z.feroz ? ", ferozes" : ""}, níveis ${z.levels.join(" a ")}. ${toque() ? "Ver" : "Ir até lá"}`} onClick={() => (toque() ? setSel(sel === s.id ? null : s.id) : anda(z.x, z.z))} {...(toque() ? {} : tipFor(() => ficha(z)))}>
                {grande ? <b>{z.levels[0]}–{z.levels[1]}</b> : <i />}
              </button>
            );
          })}
          {ve.servico && cidades.map(({ p, gente }) => (
            <button key={"p" + p.id} className={`cidade${sel === p.id ? " on" : ""}`} style={pos(p.x, p.z - c)} aria-label={`${p.nome}: o que tem lá`} onClick={() => setSel(sel === p.id ? null : p.id)} {...(toque() ? {} : tipFor(() => <><h5>{p.nome}</h5>{gente.map((n) => <p key={n.id} className="quem"><Marca s={sinalDe(n.id)!} />{n.nome}, {n.papel.toLowerCase()}</p>)}<p className="dim">Clique pra escolher aonde ir</p></>))}>
              <Marca s="pedra" /><span>{portalDe(p) && <Marca s="portal" />}{[...new Set(gente.map((n) => sinalDe(n.id)!))].map((s) => <Marca key={s} s={s} />)}</span>
            </button>
          ))}
          {saidas.map(({ x, z, to, seta }) => {
            const r = regiaoDe(to);
            return <button key={to} className="saida" style={pos(x, z)} onClick={() => (viu(to) ? vai(to) : avisa(`Você ainda não esteve em ${r.nome}. A passagem é por aqui.`))} {...tipFor(() => <><h5>{r.nome}</h5><p>Níveis {r.niveis.replace("–", " a ")}</p><p className="dim">{viu(to) ? "Clique pra abrir o mapa" : "Você ainda não esteve lá"}</p></>)}>{seta} {r.nome}</button>;
          })}
          {aqui && ve.gente && [false, true].flatMap((dia) => junta(hud.dots.filter((d) => d.k === "offer" && !!d.dia === dia), L * 0.045).map((d, i) => <span key={"o" + dia + i} className={`qm${dia ? " dia" : ""}`} style={pos(d.x, d.z - c)}>!{d.n > 1 && <b>{d.n}</b>}</span>))}
          {hud.quests.filter((q) => q.ready && q.gmapa === m).map((q) => <button key={"e" + q.id} className={`qm entrega${q.dia ? " dia" : ""}`} aria-label={`Entregar ${q.title} a ${q.giver}. Ir até lá`} style={pos(q.gx, q.gz - c)} onClick={() => anda(q.gx, q.gz)} {...tipFor(() => <><h5>{q.giver}</h5><p>Entregar: {q.title}</p></>)}>?</button>)}
          {hud.grupo.filter((q) => q.mapa === m).map((q) => <span key={q.id} className="amigo" style={pos(q.x, q.z - c)}><b>{q.nome}</b></span>)}
          {pino?.mapa === m && <span className="pino" style={pos(pino.x, pino.z - c)}><b>{pino.nome}</b></span>}
          {aqui && <span className="you" style={{ ...pos(hud.x, hud.z - c), rotate: `${Math.PI - hud.facing}rad` }} />}
        </>
      )}
    </Quadro>
    <div className="filtros" role="group" aria-label="O que mostrar">{FILTROS.map(([k, t]) => <button key={k} aria-pressed={ve[k]} onClick={() => liga(k)}>{t}</button>)}</div>
    {cidade && (
      <div className="lugar">
        <h5>{cidade.p.nome}</h5>
        <ul className="servicos">
          <li><button onClick={() => (setSel(null), anda(cidade.p.x, cidade.p.z))}><Marca s="pedra" />Pedra de Retorno</button></li>
          {portalDe(cidade.p) && <li><button onClick={() => { const q = portalDe(cidade.p)!; setSel(null), anda(q.x, q.z); }}><Marca s="portal" />Portal das masmorras<small>Achar grupo e entrar</small></button></li>}
          {cidade.gente.map((n) => <li key={n.id}><button onClick={() => (setSel(null), anda(n.x, n.z))}><Marca s={sinalDe(n.id)!} />{n.nome}<small>{n.papel}</small></button></li>)}
        </ul>
      </div>
    )}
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

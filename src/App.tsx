import { TITULO_T, TerrenoWin, type TelaT } from "@/ui/Terreno";
import { VaultWin } from "@/ui/Craft";
import { Arena, ChamadaArena, NaFilaArena, PlacarArena } from "./ui/Arena";
import { linkaItem } from "@/ui/citar";
import { atalhoAgora } from "@/ui/atalhos";
import { Acoes, Direcional, Escolhe, MenuToque } from "@/ui/Toque";
import { MapaJogo } from "@/ui/Mapa";
import { EscudoPvp } from "@/ui/sinais";
import { REGRA_TEXTO } from "@/sim/pvp";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Start, { Loading, type Rede } from "./Start";
import { useLinha } from "@/ui/Online";
import type { Linha } from "@/rede/linha";
import { sfx } from "@/game/audio";
import { ANUNCIO, BANNER, Game, type Hud } from "@/game/Game";
import type { CharacterData } from "@/sim/character";
import { tpl } from "@/sim/data/items";
import type { EquipSlot } from "@/sim/types";
import { Sela, CastBar, Emote, Luta, Chat, Hotbar, Me, Menu, MiniMap, Nearby, Target, Toasts, NotaBox, SpotBox, Tracker } from "@/ui/Hud";
import { Skills } from "@/ui/Skills";
import { Btn, corte, sela, TipLayer, Win, hideTip, useDrag, type Drag } from "@/ui/kit";
import { Counter, praVender } from "@/ui/Balcao";
import { naBigorna } from "@/ui/Craft";
import { noBalcao } from "@/ui/Leilao";
import { Oficios, ReceitaFixa } from "@/ui/Oficios";
import { Prova } from "@/ui/Prova";
import { Teste } from "@/ui/Teste";
import { Admin } from "@/ui/Admin";
import { PrimeiraVez } from "@/ui/Dicas";
import { AlvoJogador, BarracaDele, Chamados, Inspecao, MinhaBarraca, PainelGrupo, Social, TrocaJanela, type Monta } from "@/ui/Social";
import { Chamada, Masmorras, NaFila } from "@/ui/Masmorras";
import { BANCA_VAGAS } from "@/sim/social/regras";
import { Conquistas } from "@/ui/Conquistas";
import { Faccao } from "@/ui/Faccao";
import { Fantasias, Presente } from "@/ui/Fantasias";
import { presenteDe } from "@/sim/data/fantasias";
import { Bag, Character, Help, ItemCard, Loot, Montarias, Options, Quests, Talk, type WinId } from "@/ui/Windows";

export default function App() {
  const [char, setChar] = useState<{ d: CharacterData; rede?: Rede } | null>(null), linha = useRef<Linha | null>(null);
  return char ? <Play data={char.d} rede={char.rede} onExit={() => ((linha.current = char.rede?.l ?? null), setChar(null))} /> : <Start linha={linha.current} onStart={(d, rede) => setChar({ d, rede })} />;
}

type Mode = "desk" | "port" | "land";
const mode = (): Mode => (innerWidth >= 980 && innerHeight >= 560 ? "desk" : innerWidth > innerHeight ? "land" : "port");
const KEY: Record<string, WinId> = { KeyC: "personagem", KeyK: "habilidades", KeyB: "mochila", KeyI: "mochila", KeyO: "oficios", KeyJ: "montarias", KeyT: "fantasias", KeyU: "conquistas", KeyP: "social", KeyN: "masmorras", KeyV: "arena", KeyY: "faccao", KeyL: "missoes", KeyM: "mapa", KeyH: "ajuda" };
const TITLE: Record<WinId, string> = { admin: "Modo admin", teste: "Campo de Teste", terreno: "Campo Novo", personagem: "Personagem", habilidades: "Habilidades", mochila: "Mochila", oficios: "Ofícios", montarias: "Montarias", fantasias: "Fantasias", conquistas: "Conquistas", faccao: "Facção", social: "Social", masmorras: "Masmorras de grupo", arena: "Arena", missoes: "Missões", mapa: "Mapa", opcoes: "Opções", conversa: "Conversa", ajuda: "Como jogar", prova: "Campo de Prova" };

// a ligação com o servidor, por cima do jogo: caiu e está voltando, ou acabou de vez
function Ligacao({ l, sai }: { l: Linha; sai: () => void }) {
  useLinha(l);
  const [, tic] = useState(0), conta = l.estado === "ligada" && l.reinicia > 0;
  useEffect(() => { if (!conta) return; const t = setInterval(() => tic((n) => n + 1), 500); return () => clearInterval(t); }, [conta]);
  if (conta) { const s = Math.max(0, Math.round((l.reinicia - performance.now()) / 1000)); return <div className={`ligacao conta${s <= 60 ? " perto" : ""}`} role="status">{s > 10 ? <>Atualização em <b>{Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}</b></> : "Guardando o seu personagem…"}</div>; }
  if (l.estado === "ligada") return null;
  if (l.estado !== "fora" && l.atualizando) return <div className="ligacao fim" role="status"><div className="box mpanel"><h2>Atualizando o jogo</h2><p>O seu personagem já está guardado.</p><p className="dim">Leva perto de um minuto. Você volta sozinho, no mesmo lugar.</p></div></div>;
  if (l.estado !== "fora") return <div className="ligacao" role="status"><i />Sem ligação com o servidor. Voltando…</div>;
  return <div className="ligacao fim" role="alertdialog" aria-label="Ligação encerrada"><div className="box mpanel"><h2>Você saiu do mundo</h2><p>{l.erro || "A ligação com o servidor acabou."}</p><p className="dim">O seu personagem está guardado lá.</p><button className="plate main" onClick={sai}>Voltar pro início</button></div></div>;
}

function Play({ data, rede, onExit }: { data: CharacterData; rede?: Rede; onExit: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const [game, setGame] = useState<Game | null>(null);
  corte.cls = data.cls;
  const [hud, setHud] = useState<Hud | null>(null);
  const [carga, setCarga] = useState(0);
  const [m, setM] = useState<Mode>(mode);
  const [open, setOpen] = useState<WinId[]>(() => (rede?.l.dono && location.hash.includes("admin") ? ["admin"] : rede?.l.teste ? (mode() === "desk" ? ["teste"] : []) : data.prova ? (mode() === "desk" ? ["prova"] : []) : data.level === 1 && data.xp === 0 ? ["ajuda"] : [])); // a última é a da frente
  const [sel, setSel] = useState<Drag | null>(null);
  const [near, setNear] = useState(true);
  const [insp, setInsp] = useState<string | null>(null), [barracaDe, setBarracaDe] = useState<string | null>(null), [minha, setMinha] = useState(false), [monta, setMonta] = useState<Monta>({ nome: "", itens: [] });
  const [placing, setPlacing] = useState<string | null>(null); // escolhendo o atalho com um toque
  const g = useRef<Game | null>(null);

  useEffect(() => {
    // a montagem do vale trava a página por alguns segundos: deixa a tela de carregar aparecer antes
    let poll = 0;
    const boot = window.setTimeout(() => {
      const q = (g.current = new Game(host.current!, data, rede && { l: rede.l, rev: rede.rev }));
      setGame(q);
      void q.start((k) => setCarga(k));
      poll = window.setInterval(() => q.pronto && setHud(q.getHud()), 80);
    }, 120);
    const rs = () => setM(mode());
    const hide = () => g.current?.save();
    window.addEventListener("resize", rs);
    window.addEventListener("pagehide", hide);
    return () => {
      clearTimeout(boot);
      clearInterval(poll);
      window.removeEventListener("resize", rs);
      window.removeEventListener("pagehide", hide);
      g.current?.dispose();
      g.current = null;
      if (rede?.l.eu) rede.l.saiDoMundo(); // depois do dispose, que manda o personagem pela última vez
    };
  }, [data, rede]);

  // a luta da arena começa com a tela livre: nenhuma janela aberta tapa o pátio
  const naArena = !!hud?.arena;
  useEffect(() => { if (naArena) hideTip(), setSel(null), setOpen([]); }, [naArena]);
  const close = useCallback((w: WinId) => (sfx.close(), hideTip(), setOpen((o) => o.filter((q) => q !== w))), []);
  const toggle = useCallback((w: WinId) => {
    setOpen((o) => {
      const on = o.includes(w);
      on ? sfx.close() : sfx.open();
      return on ? o.filter((q) => q !== w) : mode() === "desk" ? [...o, w] : [w]; // no celular, uma por vez
    });
    hideTip();
    setSel(null);
  }, []);
  const [missao, setMissao] = useState<{ id: string; vez: number } | null>(null);
  const abreMissao = (id: string) => { const igual = missao?.id === id && open.includes("missoes"); setMissao((q) => ({ id, vez: (q?.vez ?? 0) + 1 })); if (igual || !open.includes("missoes")) toggle("missoes"); }; // outra missão com o livro aberto: só muda de página
  const front = (w: WinId) => setOpen((o) => (o[o.length - 1] === w ? o : [...o.filter((q) => q !== w), w]));

  // Esc desfaz de fora pra dentro: cartão → conversa/saque → alvo → janela da frente → abre as opções
  const live = useRef({ sel, open, hud, placing });
  live.current = { sel, open, hud, placing };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const { sel, open, hud, placing } = live.current;
      if ((e.target as HTMLElement).tagName === "INPUT" || e.repeat || !hud) return;
      if (e.code === "Escape") {
        if (placing) setPlacing(null);
        else if (sel) setSel(null);
        else if (hud.talk) g.current!.closeTalk();
        else if (hud.corpse) g.current!.closeCorpse();
        else if (hud.target) g.current!.escape(); // com alvo marcado, o ESC larga o alvo antes de qualquer janela
        else if (open.length) close(open[open.length - 1]);
        else if (hud.alvoJog) g.current!.social.escolhe(null);
        else toggle("opcoes");
      } else if (e.code === "Enter") {
        const i = document.querySelector<HTMLInputElement>(".chat input");
        if (i && !(e.target as HTMLElement).closest("button")) i.focus(), e.preventDefault();
      } else if (KEY[e.code] && !e.ctrlKey && !e.metaKey && atalhoAgora(e, g.current!.ch.d.bar) < 0) toggle(KEY[e.code]);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [close, toggle]);

  const [viuPresente, setViuPresente] = useState(false);
  // o presente de fim de ano: abre assim que entra, com a tela em paz
  const presente = game && hud && !data.prova && !rede?.l.teste && !naArena && !hud.luta && !hud.dead && !hud.voando && !hud.viagem && !hud.talk && !open.length && !insp && !viuPresente ? presenteDe(game.ch.d) : null;
  // a janela de fantasias e a de inspecionar usam o mesmo palco do boneco: uma por vez
  useEffect(() => { if (insp) setOpen((o) => o.filter((q) => q !== "fantasias")); }, [insp]);
  const nasFantasias = open.includes("fantasias");
  useEffect(() => { if (nasFantasias) setInsp(null); }, [nasFantasias]);
  // chegou no nível da escolha: a janela da facção abre sozinha uma vez por dia, em hora calma, até a pessoa escolher
  const chamaFaccao = !!hud?.faccao.chama && !presente && !naArena && !hud.luta && !hud.dead && !hud.social.dentro && !hud.talk && !hud.target && !open.length;
  useEffect(() => {
    if (!chamaFaccao) return;
    const hoje = new Date().toDateString(), k = "valdera-faccao-viu"; let viu: string | null = hoje; try { viu = localStorage.getItem(k); } catch { /* sem armazenamento: fica só o aviso no menu */ }
    if (viu === hoje) return;
    const t = setTimeout(() => { try { localStorage.setItem(k, hoje); } catch { /* segue */ } sfx.open(), setOpen((o) => (o.includes("faccao") ? o : mode() === "desk" ? [...o, "faccao"] : ["faccao"])); }, 2500);
    return () => clearTimeout(t);
  }, [chamaFaccao]);
  // item citado na conversa: no celular a janela dela abre, já com o item na linha
  // do portal, ou da plaquinha de quem está na fila: a janela das masmorras
  const masmorras = useCallback(() => setOpen((o) => [...(mode() === "desk" ? o.filter((q) => q !== "masmorras") : []), "masmorras"]), []);
  // o guia de onde fazer cada coisa, e o mapa com o pino de quem se procura (ui/Onde.tsx)
  const [guia, setGuia] = useState(false);
  useEffect(() => {
    const abre = (w: WinId) => (setSel(null), setOpen((o) => (mode() === "desk" ? [...o.filter((q) => q !== w), w] : [w]))), g = () => (setGuia(true), abre("ajuda")), k = () => abre("mapa"), vai = () => (setSel(null), setOpen((o) => (mode() === "desk" ? o.filter((q) => q !== "ajuda" && q !== "mapa") : [])));
    window.addEventListener("aurem-indo", vai), window.addEventListener("aurem-guia", g), window.addEventListener("aurem-mapa", k);
    return () => (window.removeEventListener("aurem-indo", vai), window.removeEventListener("aurem-guia", g), window.removeEventListener("aurem-mapa", k));
  }, []);
  // o terreno próprio: a mesma janela pra plantar, construir, cozinhar e abrir o baú. Saiu de perto do terreno, ela fecha
  const [telaT, setTelaT] = useState<TelaT>("ida");
  useEffect(() => { const f = (e: Event) => { const t = (e as CustomEvent).detail as TelaT | "fecha"; if (t === "fecha") return setOpen((o) => o.filter((q) => q !== "terreno")); sfx.open(), setSel(null), setTelaT(t), setOpen((o) => (mode() === "desk" ? [...o.filter((q) => q !== "terreno" && q !== "mochila"), ...(t === "bau" ? ["mochila" as const] : []), "terreno"] : ["terreno"])); }; window.addEventListener("aurem-terra", f); return () => window.removeEventListener("aurem-terra", f); }, []);
  const naMasmorra = !!hud?.social.dentro;
  useEffect(() => { if (naMasmorra) setOpen((o) => o.filter((q) => q === "conversa")); }, [naMasmorra]); // o portal abriu: nada na frente da sala
  useEffect(() => { window.addEventListener("aurem-masmorras", masmorras); return () => window.removeEventListener("aurem-masmorras", masmorras); }, [masmorras]);
  useEffect(() => {
    const f = () => { if (mode() !== "desk") setSel(null), setOpen((o) => [...o.filter((q) => q !== "conversa" && q !== "mochila" && q !== "personagem"), "conversa"]); };
    window.addEventListener("aurem-link", f);
    return () => window.removeEventListener("aurem-link", f);
  }, []);

  // entrou numa loja: a mochila abre junto, pra comparar e vender
  const shop = !!hud?.talk?.sells.length || !!hud?.talk?.buys || !!hud?.talk?.service || !!hud?.talk?.oficina, balcao = shop && !["armazem", "leilao"].includes(hud?.talk?.service ?? ""), mesa = (shop && !balcao) || !!hud?.social.troca || (minha && !hud?.social.banca);
  useEffect(() => {
    if (!mesa || mode() !== "desk") return;
    let mine = false; // foi a loja que abriu? então fecha junto com ela
    setOpen((o) => ((mine = !o.includes("mochila")) ? [...o, "mochila"] : o));
    return () => {
      if (mine) setOpen((o) => o.filter((q) => q !== "mochila"));
    };
  }, [mesa]);

  const drop = (d: Drag, where: string) => {
    const q = g.current!, [k, v] = where.split(":"), uid = d.it.uid;
    if (d.ref) {
      const from = d.from.startsWith("bar:") ? +d.from.slice(4) : -1;
      if (k === "bar") from >= 0 ? q.swapBar(from, +v) : q.setBar(+v, d.ref);
      else if (from >= 0) q.setBar(from, null); // arrastou pra fora: esvazia o atalho
      return sfx.click();
    }
    const slot = tpl(d.it.tpl).slot;
    if (k === "forja") return naBigorna.poe?.(uid);
    if (k === "leilao") return noBalcao.poe?.(uid);
    if (k === "bar") return tpl(d.it.tpl).kind === "potion" && d.from === "bag" ? (q.setBar(+v, "i:" + d.it.tpl), sfx.click()) : undefined;
    if (d.from === "loot") return k === "bag" || k === "eq" ? q.take(uid) : undefined;
    if (d.from === "bag") {
      if (k === "troca") q.pedeSocial({ t: "troca.poe", uid });
      else if (k === "barraca") sfx.click(), setMonta((m) => (m.itens.some((i) => i.item.uid === uid) || m.itens.length >= BANCA_VAGAS ? m : { ...m, itens: [...m.itens, { item: d.it, preco: 0 }] }));
      else if (k === "bag") q.moveItem(uid, ...(v.split(",").map(Number) as [number, number]));
      else if (k === "eq" && slot) q.use(uid, v as EquipSlot);
      else if (k === "cofre") q.deposit(uid);
      else if (k === "venda") praVender.poe?.(uid);
      else if (k === "chao") setSel(d); // soltou no chão: pergunta antes de jogar fora
    } else if (d.from === "cofre") {
      if (k === "bag") q.withdraw(uid);
    } else if (k === "bag") q.unequip(d.from as EquipSlot);
  };
  const put = (i: number) => (g.current!.setBar(i, placing), sfx.click(), setPlacing(null));
  const place = (ref: string) => (setPlacing(ref), mode() !== "desk" && setOpen([]));
  const { drag, start: pega, startRef, ghost } = useDrag(drop, (d) => {
    if (!d.ref && d.from === "loot") return g.current!.take(d.it.uid); // no saque, um toque já pega
    if (!d.ref) return sfx.click(), setSel(d);
    if (!d.from.startsWith("bar:")) return;
    const i = +d.from.slice(4);
    placing ? put(i) : g.current!.hotkey(i);
  });

  if (game) game.toque = m !== "desk";
  if (hud) sela.id = hud.montaria.usa ?? hud.montaria.tem[0] ?? "monta-baio";
  const ui = game && hud ? { game, hud } : null;
  const start: typeof pega = (it, from) => { const f = pega(it, from); return (e) => (e.shiftKey && from !== "loot" ? (e.preventDefault(), linkaItem(it)) : f(e)); }; // Shift e clique: mostra na conversa
  const body = (w: WinId): ReactNode => {
    const p = ui!;
    if (w === "mochila") return <><Bag {...p} start={start} drag={drag} /><div className="abre-barraca"><Btn small onClick={() => setMinha(true)}>{p.hud.social.banca ? "Ver minha barraca" : "Montar barraca"}</Btn></div></>;
    if (w === "personagem") return <Character {...p} start={start} drag={drag} />;
    if (w === "habilidades") return <Skills {...p} start={startRef} place={place} />;
    if (w === "terreno") return telaT === "bau" ? <VaultWin {...p} start={start} drag={drag} withBag={m !== "desk"} /> : <TerrenoWin key={telaT} {...p} tela={telaT} fecha={() => close(w)} />;
    if (w === "oficios") return <Oficios {...p} />;
    if (w === "social") return <Social {...p} abreMasmorras={masmorras} />;
    if (w === "masmorras") return <Masmorras {...p} />;
    if (w === "arena") return <Arena {...p} />;
    if (w === "montarias") return <Montarias {...p} start={startRef} place={place} />;
    if (w === "fantasias") return <Fantasias {...p} />;
    if (w === "conquistas") return <Conquistas {...p} />;
    if (w === "faccao") return <Faccao {...p} />;
    if (w === "missoes") return <Quests {...p} abreEm={missao?.id} vez={missao?.vez} />;
    if (w === "mapa") return <MapaJogo {...p} />;
    if (w === "conversa") return <Chat {...p} big />;
    if (w === "prova") return <Prova {...p} />;
    if (w === "teste") return <Teste {...p} />;
    if (w === "admin") return rede?.l.dono ? <Admin {...p} /> : null;
    if (w === "ajuda") return <Help {...p} guia={guia} touch={m !== "desk"} close={() => close(w)} />;
    return <Options {...p} near={near} setNear={setNear} help={() => (setGuia(false), close(w), toggle("ajuda"))} exit={onExit} close={() => close(w)} />;
  };

  return (
    <div className={`play ${m}${hud?.voando ? " voando" : ""}${open.length || shop ? " busy" : ""}`}>
      <Loading name={data.name} gone={!!hud} k={carga} />
      {rede && <Ligacao l={rede.l} sai={onExit} />}
      <div className="canvas" ref={host} />
      {ui && (
        <div className={hud!.luta ? "hud chefe" : naArena ? "hud no-patio" : "hud"}>
          {hud!.viagem && <div className={hud!.voando ? "viagem nuvem" : "viagem"}><strong>{hud!.viagem}</strong><span>{hud!.voando ? "Atravessando a nuvem" : "Viajando…"}</span></div>}
          {hud!.fade > 0 && <div className="fade" style={{ opacity: hud!.fade }} />}
          {hud!.hp / hud!.hpMax < 0.3 && !hud!.dead && <div className="danger" />}
          <Me {...ui} />
          <Target {...ui} />
          <PainelGrupo {...ui} />
          <AlvoJogador {...ui} inspeciona={setInsp} barraca={setBarracaDe} />
          <Chamados {...ui} />
          <Chamada {...ui} />
          <NaFila hud={hud!} abre={masmorras} />
          <NaFilaArena hud={hud!} abre={() => !open.includes("arena") && toggle("arena")} />
          <ChamadaArena game={game!} hud={hud!} />
          <PlacarArena game={game!} hud={hud!} />
          <div className="right">
            <MiniMap {...ui} size={m === "desk" ? 158 : 84} onMap={() => toggle("mapa")} />
            {!data.prova && !rede?.l.teste && m === "desk" && <><SpotBox hud={hud!} /><Tracker {...ui} open={abreMissao} /><PrimeiraVez {...ui} /><div className="tracker"><ReceitaFixa game={ui.game} abre={() => toggle("oficios")} /></div></>}
            {near && <Nearby {...ui} />}
          </div>
          {(hud!.luta || hud!.emote) && (
            <div className="topo">
              {hud!.luta && <Luta game={ui.game} q={hud!.luta} />}
              {hud!.emote && <Emote q={hud!.emote} />}
            </div>
          )}
          {hud!.anuncio && <div className="anuncio" role="alert" style={{ opacity: Math.min(1, hud!.anuncio.k * 5, (ANUNCIO - hud!.anuncio.k) * 1.5), scale: String(1 + 0.35 * Math.max(0, 1 - hud!.anuncio.k * 5)) }}><h2>{hud!.anuncio.text}</h2></div>}
          {hud!.banner && (
            <div className={`banner ${hud!.banner.tom ?? ""} ${hud!.banner.regra ?? ""}`} role={hud!.banner.tom ? "status" : undefined} style={{ opacity: Math.min(1, hud!.banner.k * 4, (BANNER[hud!.banner.tom ?? ""] - hud!.banner.k) * 2) }}>
              <h2>{hud!.banner.text}</h2>
              <i />
              {hud!.banner.sub && <p>{hud!.banner.sub}</p>}
              {hud!.banner.regra && <div className="regra"><EscudoPvp r={hud!.banner.regra} /><b>{REGRA_TEXTO[hud!.banner.regra].nome}</b><span>{REGRA_TEXTO[hud!.banner.regra].diz}</span></div>}
            </div>
          )}
          {m === "desk" && <Chat {...ui} />}
          {!data.prova && !rede?.l.teste && m !== "desk" && <div className={`lado${hud!.target || hud!.luta ? " luta" : ""}`}><SpotBox hud={hud!} /><Tracker {...ui} open={abreMissao} /><PrimeiraVez {...ui} /><div className="tracker"><ReceitaFixa game={ui.game} abre={() => toggle("oficios")} /></div></div>}
          <Escolhe {...ui} />
          {hud!.duelo && <div className="emduelo"><span>Duelo com <b>{hud!.duelo}</b></span><Btn small onClick={() => game!.pedeSocial({ t: "duelo.desiste" })}>Desistir</Btn></div>}
          {(hud!.faccao.prot > 0 || hud!.faccao.briga > 0) && !hud!.duelo && !naArena && <div className={`emduelo guerra${hud!.faccao.briga ? " briga" : ""}`} role="status">{hud!.faccao.briga ? <span>Em briga com jogador <b>{hud!.faccao.briga}</b></span> : <span>Protegido por <b>{hud!.faccao.prot} s</b>. Atacar tira a proteção</span>}</div>}
          {m !== "desk" && !hud!.voando && <Direcional game={ui.game} />}
          <Toasts hud={hud!} />
          <div className="dock">
            <NotaBox hud={hud!} />
            {hud!.warn && <div className="warn" role="status">{hud!.warn}</div>}
            <CastBar hud={hud!} />
            {placing && <div className="warn put">Toque no atalho onde quer pôr</div>}
            {m === "desk" && <Hotbar {...ui} wide start={startRef} placing={placing} place={put} />}
          </div>
          {rede?.l.teste && !open.includes("teste") && <div className="provaBtn"><Btn main onClick={() => toggle("teste")}>Nível e inimigos</Btn></div>}
          {rede?.l.dono && !open.includes("admin") && <div className={`provaBtn adminBtn${rede.l.teste && !open.includes("teste") ? " dois" : ""}`}><Btn onClick={() => toggle("admin")}>Modo admin</Btn></div>}
          {data.prova && !open.includes("prova") && <div className="provaBtn"><Btn main onClick={() => toggle("prova")}>Escolher monstro</Btn></div>}
          {m === "desk" ? <><Menu hud={hud!} open={open} toggle={toggle} /><Sela {...ui} /></> : <><Acoes {...ui} placing={placing} place={put} /><MenuToque {...ui} abre={toggle} lendo={open.includes("conversa")} /></>}

          {open.map((w, i) => (
            <Win key={w} id={w} className={w === "terreno" ? `t-${telaT.split(":")[0]}` : ""} title={w === "terreno" ? TITULO_T(telaT) : TITLE[w]} paper={w === "missoes" || w === "mapa" || w === "ajuda"} z={i} onClose={() => close(w)} onFocus={() => front(w)}>
              {body(w)}
            </Win>
          ))}
          {presente && <Presente game={ui.game} f={presente} fecha={() => setViuPresente(true)} />}
          <TrocaJanela {...ui} />
          {minha && <MinhaBarraca {...ui} m={monta} setM={setMonta} close={() => setMinha(false)} />}
          {barracaDe && <BarracaDele {...ui} id={barracaDe} close={() => setBarracaDe(null)} />}
          {insp && <Inspecao {...ui} id={insp} close={() => setInsp(null)} />}
          {hud!.corpse && <Win id="saque" title={hud!.corpse.name} onClose={() => game!.closeCorpse()} z={12}><Loot {...ui} start={start} /></Win>}
          {hud!.talk && (shop && !hud!.talk.quest ? (
            <Win id="loja" className={balcao ? "oficina" : hud!.talk.service ?? ""} title={hud!.talk.service === "armazem" ? "Armazém de Tresvias" : hud!.talk.service === "leilao" ? "Leilão de Tresvias" : hud!.talk.name} onClose={() => game!.closeTalk()} z={11}><Counter key={hud!.talk.id} {...ui} start={start} drag={drag} withBag={m !== "desk"} /></Win>
          ) : (
            <Win id="fala" title="Conversa" paper onClose={() => game!.closeTalk()} z={11}><Talk {...ui} montarias={() => !open.includes("montarias") && toggle("montarias")} /></Win>
          ))}
          {hud!.dead && !hud!.arena && (
            <div className="modal">
              <Win id="morte" title="Você caiu" paper>
                <p>{hud!.dead.by} {hud!.dead.gente ? "derrubou você." : "foi forte demais."} {hud!.dead.gente ? `Pra outro jogador não se perde experiência.${hud!.dead.itens ? ` Pelo nome sujo, ${hud!.dead.itens === 1 ? "caiu 1 coisa sua" : `caíram ${hud!.dead.itens} coisas suas`} no chão.` : " Você continua com tudo que carregava."}` : data.prova ? "Aqui não se perde nada: tente de novo." : `Você perdeu ${hud!.dead.loss.toLocaleString("pt-BR")} de experiência, mas continua com tudo que carregava.`}</p>
                {hud!.dead.reviver >= 0 && <Btn main disabled={hud!.dead.reviver > 0} onClick={() => game!.reviver()}>{hud!.dead.reviver > 0 ? `Reviver em ${Math.floor(hud!.dead.reviver / 60)}:${String(Math.floor(hud!.dead.reviver % 60)).padStart(2, "0")}` : "Reviver aqui, sem perder experiência"}</Btn>}
                {hud!.social.dentro && <p>O Clérigo do grupo pode levantar você. Se todos caírem, vocês voltam juntos pra onde estavam.</p>}
                <Btn main={hud!.dead.reviver !== 0} onClick={() => game!.respawn()}>{data.prova ? "Levantar" : hud!.social.dentro ? "Desistir e sair da masmorra" : hud!.vila ?? { vale: "Acordar no portão", estrada: "Acordar no Posto", morro: "Acordar no Pouso", baixada: "Acordar na Porteira", breu: "Acordar na Lanterna", brejo: "Acordar no Porto", altamonte: "Acordar na Penhora", ferrovale: "Acordar em Bocaferro", floresta: "Acordar em Marco Zero", salinas: "Acordar em Maré Baixa", passo: "Acordar em Trinta e Uma", garganta: "Acordar em Sombra Grande" }[hud!.mapa]}</Btn>
              </Win>
            </div>
          )}
          {sel && <ItemCard {...ui} sel={sel} place={place} close={() => setSel(null)} />}
          {ghost}
          <TipLayer />
        </div>
      )}
    </div>
  );
}

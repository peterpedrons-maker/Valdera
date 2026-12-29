import { MECANICAS } from "@/sim/data/mecanicas";
import { useEffect, useRef, useState } from "react";
import bg from "@/assets/menu/tresvias.webp";
import logo from "@/assets/menu/logo.webp";
import guerreiro from "@/assets/menu/guerreiro.webp";
import paladino from "@/assets/menu/paladino.webp";
import cacador from "@/assets/menu/cacador.webp";
import barbaro from "@/assets/menu/barbaro.webp";
import mago from "@/assets/menu/mago.webp";
import ladino from "@/assets/menu/ladino.webp";
import bardo from "@/assets/menu/bardo.webp";
import clerigo from "@/assets/menu/clerigo.webp";
import { sfx, unlockAudio } from "@/game/audio";
import { musica } from "@/game/musica";
import { caminho, instala, useInstalacao } from "@/instala";
import { Som } from "@/ui/Som";
import { Icon } from "@/ui/kit";
import { Boneco, Escolhas } from "@/ui/Criador";
import { PADRAO, nomeClasse, type Aparencia } from "@/sim/data/aparencia";
import { deleteCharacter, loadCharacter, newCharacter, saveCharacter, type CharacterData } from "@/sim/character";
import { fighter } from "@/sim/prova";
import { MONSTERS } from "@/sim/data/monsters";
import { CLASSES, PRIMARY_NAMES } from "@/sim/data/classes";
import { SKILLS, describe } from "@/sim/data/skills";
import type { ClassId, Primary } from "@/sim/types";

// Tela de início. Toda a arte (vila, letreiro e heróis) foi fotografada dos modelos do próprio
// jogo em tools/estudio.html — quando o visual mudar, é só fotografar de novo.
// os que o Campo de Prova oferece: todos, menos os que só nascem da quebra de outro
const FOES = Object.values(MONSTERS).filter((t) => t.map || t.boss || ["ratazana", "morcego", "aranha", "esqueleto"].includes(t.id));
const ART: Record<ClassId, string> = { guerreiro, paladino, cacador, barbaro, mago, clerigo, bardo, ladino };
const EPITHET: Record<ClassId, string> = { guerreiro: "Quem bate primeiro e mais forte", paladino: "Quem fica de pé quando os outros caem", cacador: "Quem acerta antes de aparecer", barbaro: "Quem ri quando a coisa fica feia", mago: "Quem apaga o bando inteiro de uma vez", clerigo: "Quem não deixa ninguém ficar pra trás", bardo: "Quem faz a luta caber numa canção", ladino: "Quem já estava atrás de você" };

// fagulhas da forja subindo na frente da vila
function Embers() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cv = ref.current!, c = cv.getContext("2d")!;
    const mk = (y = 1.05) => ({ x: Math.random(), y: y === 1.05 ? 1.05 : Math.random(), v: 0.03 + Math.random() * 0.06, s: 0.8 + Math.random() * 1.9, p: Math.random() * 7 });
    const list = Array.from({ length: 46 }, () => mk(0));
    let raf = 0, last = performance.now();
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (t - last) / 1000), W = (cv.width = cv.clientWidth), H = (cv.height = cv.clientHeight);
      last = t;
      list.forEach((q, i) => {
        q.y -= q.v * dt;
        q.x += Math.sin(t / 1400 + q.p) * 0.012 * dt;
        if (q.y < -0.03) list[i] = mk();
        const a = Math.max(0, Math.min(1, (1 - q.y) * 5, q.y * 1.8)) * (0.45 + 0.35 * Math.sin(t / 260 + q.p));
        c.fillStyle = `rgba(255, ${150 + Math.round(60 * Math.sin(q.p))}, 70, ${a})`;
        c.beginPath();
        c.arc(q.x * W, q.y * H, q.s, 0, 7);
        c.fill();
      });
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className="embers" aria-hidden="true" />;
}

export function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <img src={bg} alt="" />
      <Embers />
    </div>
  );
}

// enquanto o vale é montado
export function Loading({ name, gone, k }: { name: string; gone: boolean; k: number }) {
  // depois de sumir sai da página: escondida, ela continuava animando em tela cheia durante o jogo inteiro
  const [fora, setFora] = useState(false);
  useEffect(() => {
    if (!gone) return;
    const t = setTimeout(() => setFora(true), 900);
    return () => clearTimeout(t);
  }, [gone]);
  if (fora) return null;
  return (
    <div className={`start loading-screen${gone ? " gone" : ""}`}>
      <Backdrop />
      <img className="logo" src={logo} alt="Valdera" />
      <div className="load-bar">
        <i style={k ? { width: `${Math.round(k * 100)}%`, animation: "none" } : undefined} />
      </div>
      <p>Abrindo os portões de Tresvias para {name}…</p>
    </div>
  );
}

export function Controls({ touch }: { touch: boolean }) {
  return (
    <dl className="controls">
      <dt>Andar</dt>
      <dd>{touch ? "toque no chão; segure pra ir andando" : "WASD ou setas (Q e E nas diagonais), ou clique no chão"}</dd>
      <dt>Atacar</dt>
      <dd>{touch ? "toque no monstro; ele bate sozinho" : "clique no monstro ou aperte Espaço; ele bate sozinho"}</dd>
      <dt>Golpes</dt>
      <dd>{touch ? "botões embaixo da tela" : "teclas 1 a 0, e Shift + número pra segunda fileira"}</dd>
      <dt>Atalhos</dt>
      <dd>{touch ? "em Habilidades, escolha uma e toque em Pôr no atalho" : "arraste habilidades e poções pra barra"}</dd>
      <dt>Saque</dt>
      <dd>{touch ? "toque no corpo do monstro" : "clique no corpo, ou G pega tudo por perto"}</dd>
      <dt>Conversar</dt>
      <dd>{touch ? "toque na pessoa" : 'clique na pessoa, ou diga "oi" no chat (Enter)'}</dd>
      {!touch && (
        <>
          <dt>Janelas</dt>
          <dd>C personagem, K habilidades, B mochila, O ofícios, J montarias, P social, L missões, M mapa, Esc opções</dd>
        </>
      )}
      <dt>Montar</dt>
      <dd>{touch ? "botão do cavalo embaixo da tela" : "R chama a montaria e desce dela"}; os tratadores de grifo vendem, a partir do nível 20</dd>
      <dt>Gente</dt>
      <dd>{touch ? "toque" : "clique"} num jogador pra chamar pro grupo, trocar ou sussurrar; no Campo de Prova dá pra testar com jogadores de ensaio</dd>
      <dt>Coletar</dt>
      <dd>{touch ? "toque" : "clique"} no veio, na árvore de fita vermelha ou na erva; a ferramenta se compra com o Nilo</dd>
      <dt>Casas</dt>
      <dd>ande até a porta ou clique na casa; as lojas ficam lá dentro</dd>
      <dt>Cavernas</dt>
      <dd>ande até o buraco pra descer e até a escada pra subir</dd>
    </dl>
  );
}

// o equipamento com que cada classe começa, pra vestir o boneco
const NOVOS: Partial<Record<ClassId, CharacterData>> = {};
const novo = (c: ClassId) => (NOVOS[c] ??= newCharacter("Novo", c));
type Page = "home" | "create" | "cara" | "how" | "som" | "instala";
export default function Start({ onStart }: { onStart: (d: CharacterData) => void }) {
  const [saved, setSaved] = useState(() => loadCharacter());
  const [page, setPage] = useState<Page>("home");
  const [name, setName] = useState("");
  const [cls, setCls] = useState<ClassId>("guerreiro");
  const [sure, setSure] = useState(false);
  // a aparência fica guardada por classe: dar uma olhada noutra não perde o que se montou
  const [caras, setCaras] = useState<Partial<Record<ClassId, Aparencia>>>({}), [aba, setAba] = useState<"classe" | "cara">("classe"), [muda, setMuda] = useState<Aparencia | null>(null);
  // homem ou mulher vale pra todas as classes depois que a pessoa escolhe
  const [fem, setFem] = useState<boolean | null>(null), caraDe = (c: ClassId) => caras[c] ?? PADRAO[c][(fem ?? c === "cacador") ? 1 : 0];
  const ap = caraDe(cls), poeCara = (a: Aparencia) => setCaras((q) => ({ ...q, [cls]: a }));
  // trocou de corpo sem ter mexido em mais nada: vem a cara pensada pra ele
  const troca = (a: Aparencia) => { const de = PADRAO[cls][ap.fem ? 1 : 0]; if (a.fem !== ap.fem) setFem(a.fem), setCaras((q) => Object.fromEntries(Object.entries(q).filter(([, v]) => v.fem === a.fem))); poeCara(a.fem !== ap.fem && JSON.stringify(ap) === JSON.stringify(de) ? PADRAO[cls][a.fem ? 1 : 0] : a); };
  const inst = useInstalacao();
  const ok = name.trim().length >= 3;
  const go = (d: CharacterData) => {
    unlockAudio();
    onStart(d);
  };
  const create = () => {
    if (!ok) return;
    if (saved && !sure) return setSure(true);
    if (saved) deleteCharacter(), setSaved(null);
    const d = newCharacter(name.trim(), cls, ap);
    saveCharacter(d);
    go(d);
  };
  const back = () => (setPage("home"), setSure(false), setMuda(null), setAba("classe"));
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && back();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  // o tema do Valdera entra no primeiro toque (antes disso o navegador não deixa) e fica até entrar no mundo
  useEffect(() => {
    musica("menu");
    const toque = (e: Event) => (unlockAudio(), e.type === "pointerdown" && (e.target as Element).closest?.("button, input[type=range]") && sfx.click());
    window.addEventListener("pointerdown", toque);
    window.addEventListener("keydown", toque);
    return () => (window.removeEventListener("pointerdown", toque), window.removeEventListener("keydown", toque));
  }, []);

  const C = CLASSES[cls];
  return (
    <div className={`start p-${page === "cara" ? "create p-cara" : page}`}>
      <Backdrop />
      <img className="logo" src={logo} alt="Valdera" />
      {page === "create" || (page === "cara" && saved) ? (
        <div className="heroes vivo"><Boneco d={page === "cara" ? { ...saved!, ap: muda ?? saved!.ap } : { ...novo(cls), ap }} perto={page === "cara" || aba === "cara"} reserva={ART[page === "cara" ? saved!.cls : cls]} /></div>
      ) : (
        <div className="heroes" aria-hidden="true">
          {saved?.ap ? <Boneco d={saved} perto={false} reserva={ART[saved.cls]} /> : saved ? <img className="solo" src={ART[saved.cls]} alt="" /> : (["clerigo", "bardo", "ladino", "mago", "cacador", "barbaro", "paladino", "guerreiro"] as ClassId[]).map((c) => <img key={c} className={`h-${c}`} src={ART[c]} alt="" />)}
        </div>
      )}

      {page === "home" && (
        <nav className="menu">
          {saved && (
            <button className="plate main" onClick={() => go(saved)}>
              Continuar
              <small>
                {saved.name} · {nomeClasse(saved.cls, saved.ap)} nível {saved.level}
              </small>
            </button>
          )}
          <button className={`plate${saved ? "" : " main"}`} onClick={() => setPage("create")}>
            {saved ? "Novo personagem" : "Começar aventura"}
          </button>
          {saved && (
            <button className="plate" onClick={() => (setMuda(saved.ap ?? PADRAO[saved.cls][saved.cls === "cacador" ? 1 : 0]), setPage("cara"))}>
              Mudar aparência
            </button>
          )}
          <button className="plate" onClick={() => go(fighter(saved?.cls ?? "guerreiro", 14))}>
            Campo de Prova
            <small>lute com {FOES.length} monstros, {FOES.filter((t) => t.boss).length} deles chefes</small>
          </button>
          <button className="plate" onClick={() => setPage("how")}>
            Como jogar
          </button>
          <button className="plate" onClick={() => setPage("som")}>
            Som
          </button>
          {!inst.app && (
            <button className="plate" onClick={() => void instala().then((ok) => ok || setPage("instala"))}>
              Instalar o jogo
              <small>vira um aplicativo e abre sem internet</small>
            </button>
          )}
          {inst.k !== null && <p className="baixou" role="status">{inst.k < 1 ? `Guardando o jogo no aparelho: ${Math.floor(inst.k * 100)}%` : "Pronto: já dá pra jogar sem internet"}</p>}
        </nav>
      )}

      {page === "som" && (
        <section className="box mpanel">
          <h2>Som</h2>
          <Som />
          <button className="plate" onClick={back}>
            Voltar
          </button>
        </section>
      )}

      {page === "instala" && (
        <section className="box mpanel instala">
          <h2>Instalar o jogo</h2>
          <p className="epithet">{caminho().onde}</p>
          <ol>{caminho().passos.map((p) => <li key={p}>{p}</li>)}</ol>
          {caminho().aviso && <p>{caminho().aviso}</p>}
          <button className="plate" onClick={back}>
            Voltar
          </button>
        </section>
      )}

      {page === "how" && (
        <section className="box mpanel">
          <h2>Como jogar</h2>
          <Controls touch={matchMedia("(pointer: coarse)").matches} />
          <button className="plate" onClick={back}>
            Voltar
          </button>
        </section>
      )}

      {page === "cara" && saved && muda && (
        <section className="box mpanel create cara">
          <div className="scroll">
            <h2>{saved.name}</h2>
            <Escolhas a={muda} poe={setMuda} />
          </div>
          <div className="row">
            <button className="plate" onClick={back}>Voltar</button>
            <button className="plate main" onClick={() => { const d = { ...saved, ap: muda }; saveCharacter(d), setSaved(d), back(); }}>Ficar assim</button>
          </div>
        </section>
      )}

      {page === "create" && (
        <section className="box mpanel create">
          <div className="scroll">
            <h2>Novo personagem</h2>
            <div className="abas" role="tablist">
              <button type="button" role="tab" aria-selected={aba === "classe"} className={aba === "classe" ? "on" : ""} onClick={() => setAba("classe")}>Classe</button>
              <button type="button" role="tab" aria-selected={aba === "cara"} className={aba === "cara" ? "on" : ""} onClick={() => setAba("cara")}>Aparência</button>
            </div>
            {aba === "cara" ? <Escolhas a={ap} poe={troca} /> : <>
            <div className="picks" role="radiogroup" aria-label="Classe">
              {(Object.keys(CLASSES) as ClassId[]).map((c) => (
                <button key={c} role="radio" aria-checked={cls === c} className={`pick${cls === c ? " on" : ""}`} onClick={() => setCls(c)}>
                  <span className="face">
                    <img src={ART[c]} alt="" className={c} />
                  </span>
                  <span>{nomeClasse(c, caraDe(c))}</span>
                </button>
              ))}
            </div>
            <p className="epithet">{EPITHET[cls]}</p>
            <p>{C.desc}</p>
            <p className="mecanica"><b>{MECANICAS[cls].nome}</b>{MECANICAS[cls].desc}</p>
            <div className="attrs">
              {(["for", "vit", "des", "int"] as Primary[]).map((k) => (
                <div key={k}>
                  <span>{PRIMARY_NAMES[k]}</span>
                  <i>
                    <u style={{ transform: `scaleX(${C.base[k] / 15})` }} />
                  </i>
                  <b>{C.base[k]}</b>
                </div>
              ))}
            </div>
            <ul className="moves">
              {SKILLS.filter((s) => s.cls === cls && s.lv === 1).map((s) => (
                <li key={s.id}>
                  <Icon of="golpes" id={s.id} />
                  <div>
                    <b>{s.name}</b>
                    {describe(s, 1)}
                  </div>
                </li>
              ))}
            </ul>
            </>}
          </div>
          <label>
            Nome do personagem
            <input value={name} maxLength={14} onChange={(e) => (setName(e.target.value), setSure(false))} onKeyDown={(e) => e.key === "Enter" && create()} placeholder="3 a 14 letras" />
          </label>
          {sure && saved && (
            <p className="alert">
              {saved.name} (nível {saved.level}) será apagado. Toque de novo pra confirmar.
            </p>
          )}
          <div className="row">
            <button className="plate" onClick={back}>
              Voltar
            </button>
            <button className="plate main" disabled={!ok} onClick={create}>
              {sure ? "Apagar e entrar" : "Entrar no mundo"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

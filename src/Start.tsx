import { MECANICAS } from "@/sim/data/mecanicas";
import { useEffect, useMemo, useState } from "react";
import { Linha, endereco } from "@/rede/linha";
import { Online, nomeVale, useLinha } from "@/ui/Online";
import logo from "@/assets/menu/logo.webp";
import { sfx, unlockAudio } from "@/game/audio";
import { musica } from "@/game/musica";
import { caminho, instala, useInstalacao } from "@/instala";
import { Som } from "@/ui/Som";
import { Icon } from "@/ui/kit";
import { Boneco, Escolhas } from "@/ui/Criador";
import { Backdrop, Palco } from "@/ui/Palco";
import { PAPEL, PAPEL_DE } from "@/sim/social/regras";
import { PADRAO, nomeClasse, type Aparencia } from "@/sim/data/aparencia";
import { deleteCharacter, loadCharacter, newCharacter, saveCharacter, type CharacterData } from "@/sim/character";
import { fighter } from "@/sim/prova";
import { MONSTERS } from "@/sim/data/monsters";
import { CLASSES, PRIMARY_NAMES } from "@/sim/data/classes";
import { SKILLS, describe } from "@/sim/data/skills";
import type { ClassId, Primary } from "@/sim/types";
import { chegada, escolhe } from "./mudanca";

// Tela de início: capa pintada com o letreiro, e a criação de personagem com ele de pé no cenário da classe (ui/Palco.tsx).
// os que o Campo de Prova oferece: todos, menos os que só nascem da quebra de outro
const FOES = Object.values(MONSTERS).filter((t) => t.map || t.boss || ["ratazana", "morcego", "aranha", "esqueleto"].includes(t.id));
const imgs = import.meta.glob("@/assets/menu/{heroi,rosto}-*.webp", { eager: true, import: "default", query: "?url" }) as Record<string, string>;
const arte = (k: string) => Object.entries(imgs).find(([p]) => p.endsWith(`/${k}.webp`))![1];
const NOMES: ClassId[] = ["guerreiro", "paladino", "barbaro", "ladino", "cacador", "mago", "clerigo", "bardo"];
const EPITHET: Record<ClassId, string> = { guerreiro: "Quem bate primeiro e mais forte", paladino: "Quem fica de pé quando os outros caem", cacador: "Quem acerta antes de aparecer", barbaro: "Quem ri quando a coisa fica feia", mago: "Quem apaga o bando inteiro de uma vez", clerigo: "Quem não deixa ninguém ficar pra trás", bardo: "Quem faz a luta caber numa canção", ladino: "Quem já estava atrás de você" };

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
      <img className="logo" src={logo} alt="Aurem" />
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
type Page = "online" | "home" | "create" | "cara" | "how" | "som" | "instala";
export type Rede = { l: Linha; rev: number };
// `linha` já vem ligada quando se volta do mundo online: cai direto na escolha de personagem
export default function Start({ onStart, linha }: { onStart: (d: CharacterData, rede?: Rede) => void; linha?: Linha | null }) {
  const [saved, setSaved] = useState(() => loadCharacter()), [duas, setDuas] = useState(chegada.duas);
  const [page, setPage] = useState<Page>(linha?.estado === "ligada" ? "online" : "home"), [L, setL] = useState<Linha | null>(linha ?? null), [online, setOnline] = useState(!!linha), [erro, setErro] = useState(""), [indo, setIndo] = useState(false), onde = useMemo(() => endereco(), []);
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
  useLinha(L);
  const inst = useInstalacao();
  const ok = online ? nomeVale(name) : name.trim().length >= 3;
  const go = (d: CharacterData) => {
    unlockAudio();
    onStart(d);
  };
  // ---- online: a mesma tela de criação, mas quem cria e guarda é o servidor
  const abreOnline = () => { if (!onde) return; const l = L ?? new Linha(onde); setL(l), setOnline(true), setPage("online"), l.liga(); };
  const entra = async (id: string) => { const r = await L!.entra(id); if (typeof r === "string") return r; unlockAudio(), onStart(r.d, { l: L!, rev: r.rev }); return null; };
  const criaOnline = async () => {
    if (indo) return;
    setIndo(true), setErro("");
    const antes = new Set(L!.bonecos.map((q) => q.id)), e = await L!.pede({ t: "boneco.cria", nome: name.trim(), cls, ap }), meu = L!.bonecos.find((q) => !antes.has(q.id));
    const f = e ?? (meu ? await entra(meu.id) : "Não deu pra criar.");
    if (f) setErro(f), setIndo(false);
  };
  const create = () => {
    if (!ok) return;
    if (online) return void criaOnline();
    if (saved && !sure) return setSure(true); // só fora do online: lá cabem oito
    if (saved) deleteCharacter(), setSaved(null);
    const d = newCharacter(name.trim(), cls, ap);
    saveCharacter(d);
    go(d);
  };
  const back = () => {
    setSure(false), setMuda(null), setAba("classe"), setErro("");
    if (online && page === "create" && L?.bonecos.length) return setPage("online");
    if (online) L?.desliga(), setOnline(false);
    setPage("home");
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && back();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }); // sem lista: `back` depende da página em que se está
  // caiu enquanto criava alguém: volta pra tela que explica
  useEffect(() => L?.olha(() => L.estado === "fora" && setPage((q) => (q === "create" ? "online" : q))), [L]);

  // o tema do jogo entra no primeiro toque (antes disso o navegador não deixa) e fica até entrar no mundo
  useEffect(() => {
    musica("menu");
    const toque = (e: Event) => (unlockAudio(), e.type === "pointerdown" && (e.target as Element).closest?.("button, input[type=range]") && sfx.click());
    window.addEventListener("pointerdown", toque);
    window.addEventListener("keydown", toque);
    return () => (window.removeEventListener("pointerdown", toque), window.removeEventListener("keydown", toque));
  }, []);

  // o retrato pronto só vale enquanto a cara é a de fábrica; de cara mexida, espera o boneco
  const vestido = page === "cara" ? muda ?? saved?.ap : ap;
  const C = CLASSES[cls], monta = page === "create" || (page === "online" && L?.estado === "ligada" && !!L.bonecos.length) || (page === "cara" && !!saved), quem = page === "cara" && saved ? saved.cls : cls, perto = page === "cara" || aba === "cara", fabrica = page === "create" && PADRAO[quem].some((q) => JSON.stringify(q) === JSON.stringify(vestido)), retrato = arte(`heroi-${quem}-${vestido?.fem ? "m" : "h"}`);
  return (
    <div className={`start p-${monta ? "create" : page}${page === "online" ? " p-online" : ""}${page === "cara" ? " p-cara" : ""}`}>
      {page === "online" && monta ? null : monta ? (
        <Palco cls={quem} perto={perto}><Boneco d={page === "cara" ? { ...saved!, ap: muda ?? saved!.ap } : { ...novo(cls), ap }} perto={perto} reserva={retrato} fabrica={fabrica} /></Palco>
      ) : <Backdrop />}
      <img className="logo" src={logo} alt="Aurem, o mundo partido" />

      {page === "home" && duas && (
        <section className="box mpanel" aria-label="Qual personagem fica">
          <h2>Qual personagem fica?</h2>
          <p>Você tem um personagem aqui e outro no endereço antigo do jogo. Só um continua. O outro fica guardado neste navegador.</p>
          {([[false, duas.daqui, "o que está aqui"], [true, duas.deLa, "o do endereço antigo"]] as const).map(([deLa, d, texto]) => (
            <button key={texto} className="plate main" onClick={() => { escolhe(deLa), setDuas(null), setSaved(loadCharacter()); if (deLa) location.reload(); }}>
              {d.name}
              <small>{nomeClasse(d.cls, d.ap)} nível {d.level}, {texto}</small>
            </button>
          ))}
        </section>
      )}
      {page === "home" && !duas && (
        <nav className="menu">
          {chegada.boneco && <p className="chegou" role="status">O Aurem agora mora neste endereço. {chegada.boneco} veio junto. Se você tinha um atalho, troque por este.</p>}
          {/* quem veio por convite, e nunca jogou, veio pelo online: ele vem na frente */}
          {onde && !saved && <button className="plate main" onClick={abreOnline}>Jogar online<small>com seus amigos; crie a sua conta</small></button>}
          {saved && (
            <button className="plate main" onClick={() => go(saved)}>
              Continuar
              <small>
                {saved.name} · {nomeClasse(saved.cls, saved.ap)} nível {saved.level}
              </small>
            </button>
          )}
          <button className={`plate${saved || onde ? "" : " main"}`} onClick={() => setPage("create")}>
            {saved ? "Novo personagem" : "Começar aventura"}
            {onde && !saved && <small>sozinho, sem conta</small>}
          </button>
          {saved && (
            <button className="plate" onClick={() => (setMuda(saved.ap ?? PADRAO[saved.cls][saved.cls === "cacador" ? 1 : 0]), setPage("cara"))}>
              Mudar aparência
            </button>
          )}
          {onde && saved && <button className="plate" onClick={abreOnline}>Jogar online<small>com outras pessoas</small></button>}
          <button className="plate" onClick={() => go(fighter(saved?.cls ?? "guerreiro", 14))}>
            Campo de Prova
            <small>lute com {FOES.length} monstros, {FOES.filter((t) => t.boss).length} deles chefes</small>
          </button>
          <button className="plate meia" onClick={() => setPage("how")}>
            Como jogar
          </button>
          <button className="plate meia" onClick={() => setPage("som")}>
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

      {page === "online" && L && <Online l={L} volta={back} novo={() => (setName(""), setPage("create"))} entra={(q) => entra(q.id)} />}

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
        <>
          <header className="titulo"><h1>{saved.name}</h1></header>
          <section className="box mpanel ficha"><div className="scroll"><Escolhas a={muda} poe={setMuda} /></div></section>
          <footer className="base">
            <button className="plate" onClick={back}>Voltar</button>
            <button className="plate main" onClick={() => { const d = { ...saved, ap: muda }; saveCharacter(d), setSaved(d), back(); }}>Ficar assim</button>
          </footer>
        </>
      )}

      {page === "create" && (
        <>
          <header className="titulo" key={cls}>
            <h1>{nomeClasse(cls, ap)}</h1>
            {aba === "classe" && <p>{EPITHET[cls]}</p>}
          </header>
          <div className="picks" role="radiogroup" aria-label="Classe">
            {NOMES.map((c) => (
              <button key={c} role="radio" aria-label={nomeClasse(c, caraDe(c))} aria-checked={cls === c} className={`pick${cls === c ? " on" : ""}`} onClick={() => setCls(c)}>
                <img src={arte(`rosto-${c}-${caraDe(c).fem ? "m" : "h"}`)} alt="" />
                <span>{nomeClasse(c, caraDe(c))}<small>{PAPEL[PAPEL_DE[c]]}</small></span>
              </button>
            ))}
          </div>
          <section className="box mpanel ficha">
            <div className="abas" role="tablist">
              <button type="button" role="tab" aria-selected={aba === "classe"} className={aba === "classe" ? "on" : ""} onClick={() => setAba("classe")}>Classe</button>
              <button type="button" role="tab" aria-selected={aba === "cara"} className={aba === "cara" ? "on" : ""} onClick={() => setAba("cara")}>Aparência</button>
            </div>
            <div className="scroll" key={aba}>
              {aba === "cara" ? <Escolhas a={ap} poe={troca} /> : <>
                <p>{C.desc}</p>
                <p className="mecanica"><b>{MECANICAS[cls].nome}</b>{MECANICAS[cls].desc}</p>
                <div className="attrs">
                  {(["for", "vit", "des", "int"] as Primary[]).map((k) => (
                    <div key={k}>
                      <span>{PRIMARY_NAMES[k]}</span>
                      <i><u style={{ transform: `scaleX(${C.base[k] / 15})` }} /></i>
                      <b>{C.base[k]}</b>
                    </div>
                  ))}
                </div>
                <ul className="moves">
                  {SKILLS.filter((s) => s.cls === cls && s.lv === 1).map((s) => (
                    <li key={s.id}>
                      <Icon of="golpes" id={s.id} />
                      <div><b>{s.name}</b>{describe(s, 1)}</div>
                    </li>
                  ))}
                </ul>
              </>}
            </div>
          </section>
          <footer className="base">
            {sure && saved && <p className="alert">{saved.name} (nível {saved.level}) será apagado. Toque de novo pra confirmar.</p>}
            <button className="plate" onClick={back}>Voltar</button>
            {erro && <p className="alert" role="alert">{erro}</p>}
            <input value={name} maxLength={14} aria-label="Nome do personagem" onChange={(e) => (setName(e.target.value), setSure(false))} onKeyDown={(e) => e.key === "Enter" && create()} placeholder="Nome do personagem" />
            <button className="plate main" disabled={!ok || indo} onClick={create}>{indo ? "Entrando…" : sure ? "Apagar e entrar" : "Entrar no mundo"}</button>
          </footer>
        </>
      )}
    </div>
  );
}

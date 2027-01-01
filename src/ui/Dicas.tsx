import { useEffect, useRef, useState } from "react";
import { sfx } from "@/game/audio";
import { lendaDe } from "@/sim/craft";
import { iconOf, tpl } from "@/sim/data/items";
import { quemFaz, type Serv } from "@/sim/data/onde";
import { RECURSO, type OficioId } from "@/sim/data/oficios";
import type { ItemInstance } from "@/sim/types";
import type { P } from "./Hud";
import { Btn, Icon } from "./kit";
import { acha, vai } from "./Onde";

// NA PRIMEIRA VEZ (REGRAS.md, "Missões que ensinam"): pegou uma coisa que nunca tinha pegado, aparece um cartão curto dizendo o que é, pra que serve e quem usa, com o botão de
// ir. Um de cada vez, nunca no meio da luta. O que já apareceu fica guardado por personagem neste aparelho; o que a pessoa já tinha ao entrar não vira cartão
interface Dica { id: string; de: (it: ItemInstance) => boolean; titulo: string; txt: string; serv?: Serv }
const k = (it: ItemInstance) => it.tpl.replace(/-(baixo|medio|alto)$/, "");
const DICAS: Dica[] = [
  { id: "lenda", de: (it) => !!lendaDe(it.tpl), titulo: "Um item lendário!", txt: "Ele cai adormecido. Em cinco passos, com um ferreiro de reforço, acorda e solta um poder só dele.", serv: "lendaria" },
  { id: "encaixe", de: (it) => !!tpl(it.tpl).slot && !!it.sockets, titulo: "Esta peça tem encaixe", txt: "O quadradinho vazio na ficha dela recebe uma runa, que dá um atributo a mais.", serv: "runa" },
  { id: "roupa", de: (it) => ["weapon", "armor", "shield"].includes(tpl(it.tpl).kind), titulo: "Peça nova", txt: "Pare o mouse nela na mochila: a ficha compara com a que você usa. Botão direito veste. A que sobrar, venda, leiloe ou desmanche." },
  { id: "acessorio", de: (it) => tpl(it.tpl).kind === "acc", titulo: "Acessório", txt: "Anel, colar, brinco, bracelete e capa não se reforçam nem recebem runa. As melhores caem prontas, de inimigo mais forte, e bem mais em masmorra e de chefe." },
  { id: "pedra-refino", de: (it) => k(it) === "pedra-refino", titulo: "Pedra de Refino", txt: "Serve pra reforçar arma, escudo e roupa, de +1 até +15. O nome dela diz os materiais em que serve, e a ficha da peça diz qual pedra usa.", serv: "reforco" },
  { id: "nucleo", de: (it) => k(it) === "nucleo", titulo: "Um Núcleo de Reforço!", txt: "Do +7 em diante, todo reforço pede Núcleo. É raro e ninguém vende: cai de inimigo, e bem mais em masmorra e de chefe.", serv: "reforco" },
  { id: "runa", de: (it) => !!tpl(it.tpl).engrave, titulo: "Uma runa", txt: "Entra no encaixe de uma peça do mesmo nível e dá um atributo a mais. Pra prender, gasta Essência Rúnica.", serv: "runa" },
  { id: "essencia", de: (it) => k(it) === "essencia", titulo: "Essência Rúnica", txt: "É o que prende a runa no encaixe. Guarde: usar dez de uma vez quase nunca falha.", serv: "runa" },
  { id: "essencia-pura", de: (it) => k(it) === "essencia-pura", titulo: "Essência Pura", txt: "Rara, só de chefe. Sem ela, uma runa nunca chega ao nível 4. Guarde pra runa que valer a pena.", serv: "runa" },
  { id: "reliquia", de: (it) => k(it) === "reliquia", titulo: "Uma Relíquia", txt: "É pedaço de coisa antiga, material de runa: não se abre. Com ela se fazem as runas mais fortes, e do +13 em diante o reforço pede uma.", serv: "runas" },
  { id: "cinzel", de: (it) => k(it) === "cinzel", titulo: "Um Cinzel", txt: "Abre mais um encaixe numa peça. Nunca falha, mas cada peça só aceita um na vida: use numa que vá durar.", serv: "runa" },
  { id: "solvente", de: (it) => k(it) === "solvente", titulo: "Solvente", txt: "Limpa um encaixe, pra pôr outra runa. A que estava nele se perde.", serv: "runa" },
  { id: "pergaminho", de: (it) => ["bencao", "precisao", "oleo-tempera"].includes(k(it)), titulo: "Ajuda pra reforçar", txt: "Entra na bigorna junto com a pedra. A Bênção não deixa a peça voltar de nível; a Precisão e o Óleo aumentam a chance. Guarde pro +7 em diante.", serv: "reforco" },
  { id: "martelo", de: (it) => it.tpl === "martelo-desmanche", titulo: "Martelo de Desmanche", txt: "Com ele na mochila, dá pra desmanchar peça em qualquer lugar: aba Desmanchar da mochila. Vira material pro seu ofício." },
  { id: "bolsa", de: (it) => !!tpl(it.tpl).bolsa, titulo: "Uma bolsinha de prêmio", txt: "Botão direito nela, na mochila, e ela abre." },
  { id: "comida", de: (it) => { const t = tpl(it.tpl); return !!(t.comida || t.petisco || t.tonico); }, titulo: "Coisa de comer e de beber", txt: "Dá força por um tempo. Arraste pra barra de atalhos e use antes da luta difícil.", serv: "cozinha" },
];
const DE_OFICIO: Record<OficioId, { titulo: string; txt: string; serv: Serv }> = {
  mineracao: { titulo: "Seu primeiro minério", txt: "Vira lingote, e o lingote vira arma, placa e ferramenta melhor. Fica na aba Recursos da mochila, sem ocupar espaço.", serv: "forja" },
  lenhador: { titulo: "Sua primeira madeira", txt: "Vira carvão, cabo de arma, arco e cajado. Fica na aba Recursos da mochila, sem ocupar espaço.", serv: "forja" },
  ervas: { titulo: "Sua primeira erva", txt: "Vira poção, tônico e tinta de runa. Fica na aba Recursos da mochila, sem ocupar espaço.", serv: "ervas" },
  couro: { titulo: "Seu primeiro couro", txt: "Curtido, vira roupa. Também entra nos pergaminhos de refino. Fica na aba Recursos da mochila.", serv: "costura" },
  pesca: { titulo: "Seu primeiro peixe", txt: "Na taverna vira prato, que dá força por um tempo. Fica na aba Recursos da mochila.", serv: "cozinha" },
  cozinha: { titulo: "Ingrediente de cozinha", txt: "Entra nos pratos do fogão. Fica na aba Recursos da mochila, sem ocupar espaço.", serv: "cozinha" },
  plantio: { titulo: "Sua primeira colheita", txt: "Vai pro fogão: sopa, pão, torta. Trigo passa antes pelo moinho, e vira farinha. Fica na aba Recursos da mochila.", serv: "cozinha" },
};
export interface Cartao { id: string; icone: string; titulo: string; txt: string; serv?: Serv }
// o que cada coisa ensina; null = nada
export const cartaoDe = (it: ItemInstance): Cartao | null => { const d = DICAS.find((q) => q.de(it)); return d ? { id: d.id, icone: iconOf(it.tpl), titulo: d.titulo, txt: d.txt, serv: d.serv } : null; };
export const cartaoRec = (id: string): Cartao | null => { const q = RECURSO[id]; return q && !q.feito ? { id: "of-" + q.of, icone: id, ...DE_OFICIO[q.of] } : null; };

const DESLIGA = "aurem-sem-dicas";
const le = (c: string): string[] | null => { try { const l = JSON.parse(localStorage.getItem(c) ?? "null"); return Array.isArray(l) ? l : null; } catch { return null; } };
export function PrimeiraVez(p: P) {
  const { game, hud } = p, chave = "aurem-dicas-" + game.ch.d.name, vistas = useRef<Set<string> | null>(null), feitos = useRef<Set<string>>(new Set()), [fila, setFila] = useState<Cartao[]>([]);
  const [fora, setFora] = useState(() => { try { return localStorage.getItem(DESLIGA) === "1"; } catch { return false; } });
  const inv = game.ch.d.inv, rec = game.ch.d.rec ?? {}, sinal = inv.map((e) => e.item.uid).join() + "|" + Object.keys(rec).join(); // só trabalha quando entra ou sai coisa
  useEffect(() => {
    if (fora) return;
    const entrou = !vistas.current, v = (vistas.current ??= new Set(le(chave) ?? [])), novos: Cartao[] = [];
    // `feitos`: cada peça se olha uma vez só, e o que já estava na mochila ao entrar não conta como achado
    const olha = (uid: string, c: () => Cartao | null) => { if (feitos.current.has(uid)) return; feitos.current.add(uid); const q = c(); if (!q || v.has(q.id)) return; v.add(q.id); if (!entrou) novos.push(q); };
    for (const e of inv) olha(e.item.uid, () => cartaoDe(e.item));
    for (const id of Object.keys(rec)) olha("r:" + id, () => cartaoRec(id));
    try { localStorage.setItem(chave, JSON.stringify([...v])); } catch { /* sem guardar: pode repetir na próxima vez */ }
    if (novos.length) setFila((f) => [...f, ...novos]);
  }, [sinal, fora]); // eslint-disable-line react-hooks/exhaustive-deps
  const c = fila[0], calmo = !hud.luta && !hud.dead && !hud.talk && !hud.corpse && !(hud.target && hud.target.hp > 0) && !hud.social.dentro && !hud.voando;
  if (!c || fora || !calmo) return null;
  const q = c.serv ? acha(p, quemFaz(c.serv)) : null, passa = () => (sfx.click(), setFila((f) => f.slice(1)));
  return (
    <aside className="primeira" role="status" key={c.id}>
      <header><Icon of="itens" id={c.icone} /><div><small>Primeira vez</small><b>{c.titulo}</b></div></header>
      <p>{c.txt}</p>
      {q && <p className="quem">{q.nome}, {q.papel.toLowerCase()}. {q.lugar}</p>}
      <div className="row">{q && <Btn small main onClick={() => (passa(), vai(p, q))}>{q.aqui ? "Ir até lá" : "Ver no mapa"}</Btn>}<Btn small onClick={passa}>{fila.length > 1 ? `Entendi (mais ${fila.length - 1})` : "Entendi"}</Btn></div>
      <button className="nunca" onClick={() => { setFora(true); try { localStorage.setItem(DESLIGA, "1"); } catch { /* vale até fechar */ } }}>Não mostrar mais dicas</button>
    </aside>
  );
}

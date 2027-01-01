import type { ClassId } from "../types";
import type { PathId, Skill } from "./skills";

// MOLDE CLÁSSICO (dono, 01/01/2027): cada classe refeita tem uma BASE curta, do nível 1 ao 14, e no 15 escolhe UMA subclasse, que traz as outras. A base já tem dano em área; uma
// subclasse aperta num inimigo só, a outra em área ou em grupo. Trocar de subclasse custa ouro (a primeira é de graça). As passivas dela sobem sozinhas com o nível, sem ponto pra gastar.
// Uma classe por vez entra aqui: as que ainda não entraram continuam com os dois caminhos de antes.
type Muda = Partial<Skill>;
interface Molde { base: [id: string, lv: number][]; treino: string[]; sub: Partial<Record<PathId, { hab: [id: string, lv: number][]; pas: [id: string, lvs: [number, number, number]][] }>> }
export const SUB_NV = 15;
export const MOLDE: Partial<Record<ClassId, Molde>> = {
  ladino: {
    base: [["talho", 1], ["arremate", 1], ["corpo-mole", 1], ["danca-laminas", 4], ["passo-costas", 5], ["rasgo", 7], ["cortina", 10], ["areia", 13]],
    treino: ["pelas-costas", "couro-silencioso"],
    sub: {
      emboscada: {
        hab: [["punhalada", 15], ["sangue-frio", 18], ["fura-couraca", 22], ["leque-facas", 26], ["passo-sombras", 30], ["sombra-dupla", 40], ["misericordia", 50]],
        pas: [["maestria-emboscada", [15, 25, 35]], ["embalo-sombra", [20, 30, 40]]],
      },
      veneno: {
        hab: [["lamina-verde", 15], ["bomba-veneno", 18], ["estrepes", 22], ["colheita", 26], ["praga", 30], ["frasco-verde", 40], ["mare-verde", 50]],
        pas: [["maestria-veneno", [15, 25, 35]], ["antidoto", [20, 30, 40]]],
      },
    },
  },
  cacador: {
    base: [["certeiro", 1], ["recuo", 1], ["veneno", 3], ["tiro-leque", 4], ["marca", 5], ["chuva", 7], ["perna", 10], ["espinhos", 12]],
    treino: ["olho", "couro-leve"],
    sub: {
      atirador: {
        hab: [["mirado", 15], ["aguia", 18], ["trio", 22], ["perfurante", 26], ["folego-arq", 30], ["rajada", 40], ["abate", 50]],
        pas: [["maestria-atirador", [15, 25, 35]], ["cadencia", [20, 30, 40]]],
      },
      sombra: {
        hab: [["lobo", 15], ["uivo", 18], ["explosiva", 22], ["rede", 26], ["ricochete", 30], ["bote", 40], ["matilha", 50]],
        pas: [["maestria-sombra", [15, 25, 35]], ["presa-forte", [20, 30, 40]]],
      },
    },
  },
  guerreiro: {
    base: [["brutal", 1], ["investida", 1], ["giro", 4], ["grito", 5], ["peso-ferro", 7], ["provocar", 9], ["rasteira", 11], ["abrir-guarda", 13]],
    treino: ["aparar", "armadura"],
    sub: {
      lamina: {
        hab: [["triplo", 15], ["golpe-armado", 18], ["sangria", 22], ["linha", 26], ["salto-cortante", 30], ["sede", 40], ["golpe-misericordia", 50]],
        pas: [["maestria-lamina", [15, 25, 35]], ["ritmo-batalha", [20, 30, 40]]],
      },
      fortaleza: {
        hab: [["ombro", 15], ["chamado", 18], ["pele", 22], ["abalo", 26], ["lamina-cravada", 30], ["folego", 40], ["muralha", 50]],
        pas: [["maestria-fortaleza", [15, 25, 35]], ["cercado", [20, 30, 40]]],
      },
    },
  },
  mago: {
    base: [["dardo", 1], ["nova", 1], ["passo-arcano", 1], ["escudo-magico", 3], ["bola", 5], ["raios", 8], ["runa-partilhada", 11], ["peso-ar", 13]],
    treino: ["concentracao", "ponto-fraco"],
    sub: {
      elemental: {
        hab: [["redemoinho-fogo", 15], ["meteoro", 18], ["geada", 22], ["contagio", 26], ["prisma", 30], ["brasa-viva", 40], ["tempestade-raios", 50]],
        pas: [["maestria-elemental", [15, 25, 35]], ["faisca", [20, 30, 40]]],
      },
      arcano: {
        hab: [["familiar", 15], ["orbe", 18], ["dreno-arcano", 22], ["prisao", 26], ["contra-magia", 30], ["eco", 40], ["cinzas", 50]],
        pas: [["maestria-arcano", [15, 25, 35]], ["familiar-fiel", [20, 30, 40]]],
      },
    },
  },
};
export const ehClassica = (cls: ClassId) => !!MOLDE[cls];
// o que muda nas que já existiam, quando entram no molde
const MUDA: Record<string, Muda> = {
  punhalada: { name: "Emboscada", power: 2.5, cd: 8, desc: "Causa {p} de dano. Em alvo desprevenido, 60% mais forte e abre 2 brechas a mais. É o melhor golpe pra sair da Cortina de Fumaça." },
  cortina: { cd: 30, dur: 8, desc: "Some numa nuvem de fumaça por 8 segundos, e todo mundo larga você. O primeiro golpe sai {v} mais forte, com o alvo desprevenido, e a fumaça acaba." },
  "frasco-verde": { name: "Nuvem Verde", r: 2, cd: 20, dur: 6, power: 0.4, desc: "Cria uma nuvem de veneno de 5 × 5 por 6 segundos, a até 5 quadrados: {p} de dano por segundo, e quem está nela anda 40% mais devagar." },
  "tiro-leque": { power: 2.1 },
  ricochete: { power: 1.25 },
  // Guerreiro: o Gladiador aperta mais num inimigo só
  triplo: { power: 0.98 }, sangria: { power: 1.7 }, "golpe-armado": { cd: 11 },
  // Mago: as mesmas magias, com menos espera entre as de área, já que agora são menos
  nova: { power: 1.45 }, bola: { cd: 7, power: 2.55 }, raios: { cd: 7 }, "redemoinho-fogo": { power: 3, cd: 11 }, meteoro: { power: 4.7, cd: 13 }, geada: { power: 0.5, cd: 14 }, orbe: { cd: 8 }, "dreno-arcano": { power: 2.1, cd: 9 },
  explosiva: { power: 1.65,  desc: "A flecha explode numa área de 3 × 3, no lugar que você apontar: {p} de dano." },
};
const L = "ladino" as const, C = "cacador" as const;
export const NOVAS_CLASSICAS: Skill[] = [
  { id: "praga", name: "Praga", cls: L, group: "veneno", lv: 30, kind: "melee", so: true, mp: 20, cd: 14, power: 1.1, range: 1, val: [60, 100], valName: "Força do que passa", color: "#a4e04a", desc: "Causa {p} de dano, e todo veneno e sangramento do alvo passa pra quem estiver a até 3 quadrados dele, com {v} da força." },
  { id: "mirado", name: "Tiro Mirado", cls: C, group: "atirador", lv: 15, kind: "bolt", conj: 1.5, canta: true, so: true, mp: 20, cd: 9, power: 5.2, range: 7, color: "#fff0a8", desc: "Mira com calma e solta um tiro só: {p} de dano num alvo a até 7 quadrados." },
  { id: "lobo", name: "Lobo", cls: C, group: "sombra", lv: 15, kind: "buff", mp: 20, cd: 90, dur: 60, val: [32, 60], valName: "Dano de cada mordida", color: "#b8c4d0", desc: "Chama o seu lobo, que luta com você por 60 segundos: morde o seu alvo a cada 1,5 segundo, com {v} de dano. Inimigo nenhum ataca o lobo." },
  { id: "uivo", name: "Uivo", cls: C, group: "sombra", lv: 18, kind: "buff", mp: 18, cd: 60, dur: 10, val: [22, 42], valName: "Dano a mais", color: "#a8c8f0", desc: "Por 10 segundos, você causa {v} a mais de dano, e o lobo morde em metade do tempo." },
  { id: "bote", name: "Bote do Lobo", cls: C, group: "sombra", lv: 40, kind: "bolt", so: true, mp: 20, cd: 18, power: 2.4, range: 7, stun: 2, color: "#d0d8e8", desc: "O lobo salta num alvo a até 7 quadrados e derruba ele por 2 segundos: {p} de dano." },
  { id: "matilha", name: "Matilha", cls: C, group: "sombra", lv: 50, kind: "buff", mp: 30, cd: 75, dur: 12, power: 0.45, color: "#8fb0d8", desc: "Por 12 segundos, três lobos atacam tudo a até 2 quadrados do seu alvo: {p} de dano por segundo em cada inimigo." },
];
// põe cada classe refeita no molde: o nível e o grupo novos, e as que ficaram de fora marcadas como `velha` (continuam existindo pras regras, mas ninguém aprende)
export function noMolde(l: Skill[]): Skill[] {
  const onde = new Map<string, { group: Skill["group"]; lv: number }>();
  for (const m of Object.values(MOLDE)) { for (const [id, lv] of m!.base) onde.set(id, { group: "basica", lv }); for (const [via, s] of Object.entries(m!.sub)) for (const [id, lv] of s!.hab) onde.set(id, { group: via as PathId, lv }); }
  return l.map((s) => {
    const m = s.cls && MOLDE[s.cls];
    if (!m) return s;
    if (s.group === "passiva") return m.treino.includes(s.id) ? s : { ...s, velha: true };
    const q = onde.get(s.id);
    return q ? { ...s, ...MUDA[s.id], ...q } : { ...s, velha: true };
  });
}
// as passivas da subclasse, no grau que o nível dá
export const passivasDe = (cls: ClassId, sub: PathId | null | undefined, nivel: number): Record<string, number> =>
  Object.fromEntries((sub ? MOLDE[cls]?.sub[sub]?.pas ?? [] : []).map(([id, lvs]) => [id, lvs.filter((n) => nivel >= n).length] as const).filter(([, n]) => n > 0));
export const abrePassiva = (cls: ClassId, sub: PathId, id: string) => MOLDE[cls]?.sub[sub]?.pas.find((p) => p[0] === id)?.[1];
export const subDa = (cls: ClassId, sub: unknown): PathId | null => (typeof sub === "string" && Object.prototype.hasOwnProperty.call(MOLDE[cls]?.sub ?? {}, sub) ? (sub as PathId) : null);
export const precoSub = (nivel: number) => 100 * nivel; // ouro pra trocar de subclasse
// o lobo: de quanto em quanto tempo morde, até onde vai, e quanto fica quando vem só pro Bote. Ele não segura inimigo nem é alvo de ninguém (pedido do dono, 01/01/2027)
export const LOBO = { cada: 1.5, longe: 9, bote: 4, matilha: 1, volta: 2 };

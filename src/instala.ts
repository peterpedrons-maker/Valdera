import { useSyncExternalStore } from "react";

// Instalar o jogo: vira um aplicativo com ícone próprio, sem a barra do navegador, e abre sem internet.
// O navegador avisa quando dá pra instalar (`beforeinstallprompt`); onde ele não avisa, a tela de início ensina o caminho.
// Os arquivos ficam guardados por tools/sw.js, que só existe na versão publicada.
interface Convite extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> }
export interface Instalacao { app: boolean; pode: boolean; k: number | null } // app: já aberto como aplicativo; k: quanto já baixou (1 = joga sem internet)
let estado: Instalacao = { app: false, pode: false, k: null }, convite: Convite | null = null;
const ouvem = new Set<() => void>();
const muda = (o: Partial<Instalacao>) => ((estado = { ...estado, ...o }), ouvem.forEach((f) => f()));
const comoApp = () => matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || (navigator as { standalone?: boolean }).standalone === true;
export const useInstalacao = () => useSyncExternalStore((f) => (ouvem.add(f), () => void ouvem.delete(f)), () => estado);

// baixa o jogo inteiro pra jogar sem internet, e pede ao navegador que não apague o personagem pra abrir espaço
async function baixa() {
  if (!("serviceWorker" in navigator)) return;
  void navigator.storage?.persist?.();
  (await navigator.serviceWorker.ready).active?.postMessage("baixa");
}
export async function instala(): Promise<boolean> {
  if (!convite) return false;
  const c = convite;
  await c.prompt();
  const ok = (await c.userChoice).outcome === "accepted";
  if (ok) (convite = null), muda({ pode: false });
  return true;
}
export function preparaInstalacao() {
  muda({ app: comoApp() });
  addEventListener("beforeinstallprompt", (e) => (e.preventDefault(), (convite = e as Convite), muda({ pode: true })));
  addEventListener("appinstalled", () => ((convite = null), muda({ pode: false }), void baixa()));
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  navigator.serviceWorker.addEventListener("message", (e) => typeof e.data?.k === "number" && muda({ k: e.data.k < 0 ? null : e.data.k }));
  addEventListener("load", () => void navigator.serviceWorker.register("./sw.js").then(() => { if (estado.app) setTimeout(baixa, 4000); }).catch(() => {}));
}

// o caminho em cada navegador, pra quando ele não oferece sozinho
export function caminho(): { onde: string; passos: string[]; aviso?: string } {
  const u = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1), droid = /Android/.test(u);
  if (ios) return { onde: "No iPhone ou iPad, pelo Safari", passos: ["Toque no botão Compartilhar (o quadrado com a seta pra cima).", "Escolha “Adicionar à Tela de Início”.", "Toque em Adicionar. O Valdera aparece junto dos outros aplicativos."], aviso: "O aplicativo guarda os personagens separado do Safari: um personagem que já existe aqui não vai junto." };
  if (droid) return { onde: "No Android, pelo Chrome", passos: ["Abra o menu do navegador (os três pontinhos).", "Toque em “Instalar app” ou “Adicionar à tela inicial”.", "Confirme. O Valdera aparece junto dos outros aplicativos."] };
  if (/Firefox/.test(u)) return { onde: "O Firefox no computador não instala jogos", passos: ["Abra esta mesma página no Chrome ou no Edge.", "Clique em “Instalar o jogo” na tela de início."], aviso: "O personagem fica guardado em cada navegador: um que já existe aqui não vai junto." };
  if (/Macintosh/.test(u) && !/Chrome|Edg/.test(u)) return { onde: "No Mac, pelo Safari", passos: ["Abra o menu Arquivo.", "Escolha “Adicionar ao Dock”.", "Clique em Adicionar."], aviso: "O aplicativo guarda os personagens separado do Safari." };
  return { onde: "No computador, pelo Chrome ou Edge", passos: ["Olhe no fim da barra de endereço: tem um ícone de tela com uma seta.", "Se não aparecer, abra o menu do navegador e procure “Instalar Valdera” (no Edge, fica em Aplicativos).", "Clique em Instalar. O jogo ganha janela e ícone próprios."], aviso: "Se o Valdera já está instalado, o navegador não oferece de novo: abra pelo ícone dele." };
}

import { PAGINA_TESTE } from "@/rede/linha";
// O jogo é do navegador: a tela de início não oferece instalar, e o navegador também não fica pedindo. Quem já tinha instalado continua com o ícone.
// O arquivo de apoio (tools/sw.js, só na versão publicada) guarda o que já baixou, então o jogo abre rápido da segunda vez em diante.
const comoApp = () => matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || (navigator as { standalone?: boolean }).standalone === true;
export function preparaInstalacao() {
  addEventListener("beforeinstallprompt", (e) => e.preventDefault());
  if (!import.meta.env.PROD || !("serviceWorker" in navigator) || PAGINA_TESTE) return; // a de teste não guarda nada: o que ela baixa não tira o lugar do jogo
  addEventListener("load", () => void navigator.serviceWorker.register("./sw.js").then(() => {
    if (comoApp()) setTimeout(() => void navigator.serviceWorker.ready.then((r) => r.active?.postMessage("baixa")), 4000);
  }).catch(() => {}));
}

import { useEffect, useRef, useState, type ReactNode } from "react";
import inicio from "@/assets/menu/inicio.webp";
import type { LuzBoneco } from "@/game/doll";
import type { ClassId } from "@/sim/types";

// PALCO: o cenário pintado da tela de início e da criação (VISUAL.md, "Tela de início"). As imagens saem de tools/blender/cenas.py, todas
// com a mesma câmera, então o pé e a cabeça do personagem caem sempre no mesmo ponto e ele fica DE PÉ no chão da pintura.
const de = (m: Record<string, unknown>) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k.replace(/^.*\/(.*)\.webp$/, "$1"), v as string]));
export const CENAS = de(import.meta.glob("@/assets/menu/cena-*.webp", { eager: true, import: "default", query: "?url" }));
const HEROIS = de(import.meta.glob("@/assets/menu/heroi-*.webp", { eager: true, import: "default", query: "?url" }));
export const heroi = (c: ClassId, fem: boolean) => HEROIS[`heroi-${c}-${fem ? "m" : "h"}`];
export const PE = 0.8291, CABECA = 0.3651; // fração da altura da imagem: sola do pé e topo da cabeça (1,80)
export const cena = (c: ClassId, longe = false) => CENAS[`cena-${c}${longe ? "-longe" : ""}`];

type Ar = { cor: [number, number, number]; n: number; v: number; vento: number; raio: number; pisca: number };
const FAGULHA: Ar = { cor: [255, 160, 70], n: 34, v: -0.05, vento: 0.012, raio: 1.5, pisca: 260 };
// cada cenário tem a sua luz (a mesma que o pintor usou), pra o personagem parecer estar lá dentro, e o que voa no ar dele
export const CENA: Record<ClassId, { luz: LuzBoneco; ar: Ar }> = {
  guerreiro: { luz: { chave: ["#ffd2a0", 2.5, -4, 6, 7], contra: ["#ff9a50", 2.4, 5, 5, -5], ceu: "#e8c8b0", chao: "#7a5038", ambiente: 1.25 }, ar: FAGULHA },
  paladino: { luz: { chave: ["#fff2d8", 2.5, -3, 7, 7], contra: ["#ffe9b8", 3.0, 1, 7, -6], ceu: "#fff4e0", chao: "#a89a80", ambiente: 1.5 }, ar: { cor: [255, 236, 180], n: 30, v: 0.012, vento: 0.02, raio: 1.2, pisca: 900 } },
  cacador: { luz: { chave: ["#f0ffc8", 2.0, -4, 8, 6], contra: ["#e8ff9a", 2.6, 4, 7, -6], ceu: "#c8e8a0", chao: "#5a6030", ambiente: 1.3 }, ar: { cor: [240, 255, 170], n: 34, v: 0.01, vento: 0.03, raio: 1.3, pisca: 700 } },
  barbaro: { luz: { chave: ["#ffb070", 2.7, 6, 3, 5], contra: ["#7ab0ff", 2.4, -5, 6, -4], ceu: "#a8c8ff", chao: "#c8b0a8", ambiente: 1.25 }, ar: { cor: [235, 244, 255], n: 60, v: 0.05, vento: 0.05, raio: 1.6, pisca: 0 } },
  mago: { luz: { chave: ["#e0c8ff", 1.9, -4, 6, 7], contra: ["#58d0ff", 2.8, 4, 3, -5], ceu: "#9a8cff", chao: "#48c8ff", ambiente: 1.45 }, ar: { cor: [120, 220, 255], n: 36, v: -0.03, vento: 0.015, raio: 1.5, pisca: 420 } },
  clerigo: { luz: { chave: ["#ffe0b0", 2.4, -4, 5, 7], contra: ["#ffb060", 2.8, 5, 6, -5], ceu: "#f0d0b0", chao: "#a07848", ambiente: 1.3 }, ar: { cor: [255, 220, 150], n: 30, v: -0.02, vento: 0.015, raio: 1.3, pisca: 600 } },
  bardo: { luz: { chave: ["#ffc080", 2.5, 5, 4, 6], contra: ["#c080ff", 2.0, -5, 6, -4], ceu: "#c8a0e0", chao: "#8a5030", ambiente: 1.25 }, ar: FAGULHA },
  ladino: { luz: { chave: ["#ffc078", 1.7, 5, 5, 6], contra: ["#90b8ff", 3.2, -5, 7, -5], ceu: "#90a8f0", chao: "#4a5080", ambiente: 1.3 }, ar: { cor: [190, 210, 255], n: 22, v: 0.008, vento: 0.04, raio: 1.1, pisca: 1100 } },
};

// Sem placa de vídeo, tudo que se mexe na tela é pintado pelo processador, e o personagem fica sem vez pra ser esculpido (já passou de um minuto).
// Mede a fluidez: se a tela não acompanha, para o que é só enfeite (partículas aqui, cenário e letreiro no index.css, `.lento`).
let lenta = false;
const paraEnfeite = () => ((lenta = true), document.documentElement.classList.add("lento"));
function Ares({ ar }: { ar: Ar }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (lenta || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cv = ref.current!, c = cv.getContext("2d")!, cor = ar.cor.join(",");
    const l = Array.from({ length: ar.n }, () => ({ x: Math.random(), y: Math.random(), v: 0.5 + Math.random(), s: ar.raio * (0.6 + Math.random()), p: Math.random() * 7 }));
    let raf = 0, last = 0, ant = 0, ruins = 0;
    const loop = (t: number) => {
      // um engasgo ou outro é normal; só conta quando a maioria dos quadros vem atrasada
      if (ant) ruins = Math.max(0, ruins + (t - ant > 55 ? 1 : -1));
      ant = t;
      if (ruins > 14 && !document.hidden) return c.clearRect(0, 0, cv.width, cv.height), paraEnfeite();
      raf = requestAnimationFrame(loop);
      if (t - last < 33) return;
      const dt = Math.min(0.1, (t - last) / 1000), W = cv.clientWidth, H = cv.clientHeight;
      if (cv.width !== W || cv.height !== H) (cv.width = W), (cv.height = H);
      last = t;
      c.clearRect(0, 0, W, H);
      for (const q of l) {
        q.y = (q.y + ar.v * q.v * dt + 1) % 1;
        q.x = (q.x + Math.sin(t / 1700 + q.p) * ar.vento * dt + 1) % 1;
        const a = Math.min(1, q.y * 4, (1 - q.y) * 4) * (ar.pisca ? 0.42 + 0.34 * Math.sin(t / ar.pisca + q.p) : 0.75);
        c.fillStyle = `rgba(${cor},${Math.max(0, a).toFixed(2)})`;
        c.beginPath(), c.arc(q.x * W, q.y * H, q.s, 0, 7), c.fill();
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [ar]);
  return <canvas ref={ref} className="ares" aria-hidden="true" />;
}

// a imagem nova só entra depois de pronta, por cima da velha: nunca pisca preto entre duas classes
function Fundo({ src, className = "" }: { src: string; className?: string }) {
  const [l, setL] = useState([src]);
  useEffect(() => {
    let vivo = true, fim = 0;
    const im = new Image();
    im.src = src;
    const entra = () => { if (!vivo) return; setL((q) => (q[q.length - 1] === src ? q : [q[q.length - 1], src])); fim = window.setTimeout(() => setL([src]), 650); };
    im.decode().then(entra, entra);
    return () => ((vivo = false), clearTimeout(fim));
  }, [src]);
  return <div className={`fundo ${className}`} aria-hidden="true">{l.map((s) => <img key={s} src={s} alt="" />)}</div>;
}

export function Backdrop() {
  return <div className="backdrop" aria-hidden="true"><img src={inicio} alt="" /><Ares ar={FAGULHA} /></div>;
}
let veio = false;
export function Palco({ cls, perto, children }: { cls: ClassId; perto: boolean; children: ReactNode }) {
  // as outras cenas vêm vindo enquanto a pessoa lê, pra troca de classe ser na hora
  useEffect(() => {
    if (veio) return;
    const t = setTimeout(() => ((veio = true), [...Object.values(CENAS), ...Object.values(HEROIS)].forEach((s) => (new Image().src = s))), 600);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className={`palco${perto ? " perto" : ""}`}>
      <Fundo src={cena(cls)} />
      <Fundo src={cena(cls, true)} className="longe" />
      <i className="sombra" style={{ top: `${PE * 100}%` }} aria-hidden="true" />
      {children}
      <Ares ar={CENA[cls].ar} />
    </div>
  );
}

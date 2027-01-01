import { PEOPLE } from "@/sim/data/people";
import { REGRA_TEXTO, type RegraPvp } from "@/sim/pvp";
import type { CSSProperties } from "react";
import ATLAS from "@/atlas.json";
import menu from "@/assets/ui/menu.webp";
import { Icon } from "./kit";

// SINAIS: o que cada morador faz, num desenho só, igual no minimapa, no mapa e nas listas. Serviço novo: uma linha em SINAL e a regra em `sinalDe`.
export type Sinal = "leilao" | "forja" | "bau" | "runa" | "pocao" | "joia" | "arma" | "loja" | "oficina" | "grifo" | "carroca" | "pedra" | "viagem" | "portal" | "terreno";
// `i`: o desenho, na folha do menu (feitos no Blender: tools/blender/servicos.py)
export const SINAL: Record<Sinal, { nome: string; cor: string; i: string }> = {
  pedra: { nome: "Pedra de Retorno", cor: "#5fe6d4", i: "sv-pedra" },
  viagem: { nome: "Pedra de Viagem", cor: "#8fd0ff", i: "sv-pedra" },
  portal: { nome: "Portal das masmorras", cor: "#6fc4ff", i: "masmorras" },
  terreno: { nome: "Campo Novo", cor: "#9be08a", i: "sv-terreno" },
  leilao: { nome: "Leilão", cor: "#ffd257", i: "sv-leilao" },
  forja: { nome: "Reforço", cor: "#ff9a4a", i: "sv-forja" },
  pocao: { nome: "Poções", cor: "#ff6a62", i: "sv-pocao" },
  joia: { nome: "Joalheiro", cor: "#ff7ac0", i: "sv-joia" },
  arma: { nome: "Armeiro", cor: "#c9d4e0", i: "sv-arma" },
  loja: { nome: "Mercador", cor: "#f0c060", i: "sv-loja" },
  bau: { nome: "Armazém", cor: "#d89a5a", i: "sv-bau" },
  runa: { nome: "Runas", cor: "#c48cff", i: "sv-runa" },
  oficina: { nome: "Oficina", cor: "#b4dc80", i: "oficios" },
  grifo: { nome: "Grifo", cor: "#f2dca8", i: "sv-grifo" },
  carroca: { nome: "Carroça", cor: "#cfa676", i: "sv-carroca" },
};
export const ORDEM = Object.keys(SINAL) as Sinal[];
export function sinalDe(id: string): Sinal | null {
  const p = PEOPLE[id];
  if (!p) return null;
  if (p.service) return p.service === "refino" ? "forja" : p.service === "armazem" ? "bau" : p.service === "leilao" ? "leilao" : "runa";
  if (p.viagem?.length) return p.viagem.some((v) => v.voo) ? "grifo" : "carroca";
  if (p.sells?.length) return p.sells.some((k) => k.startsWith("pocao-")) ? "pocao" : p.sells.some((k) => k.startsWith("anel-")) ? "joia" : p.sells.some((k) => k.startsWith("montante-")) ? "arma" : "loja";
  return p.oficina ? "oficina" : p.buys ? "loja" : null;
}
export const Marca = ({ s }: { s: Sinal }) => <i className="sinal" style={{ "--c": SINAL[s].cor } as CSSProperties} aria-hidden="true"><Icon of="menu" id={SINAL[s].i} /></i>;

// no minimapa: a mesma medalha, pintada direto da folha de ícones
const folha = typeof Image === "undefined" ? null : Object.assign(new Image(), { src: menu }), A = ATLAS.menu as { cols: number; map: Record<string, number> };
export function pintaSinal(c: CanvasRenderingContext2D, s: Sinal, x: number, y: number, r: number) {
  c.beginPath(), c.arc(x, y, r, 0, 7), (c.fillStyle = "#1c0f07e0"), c.fill(), (c.strokeStyle = SINAL[s].cor), (c.lineWidth = 2), c.stroke();
  if (folha?.complete && folha.naturalWidth) { const n = A.map[SINAL[s].i], t = folha.naturalWidth / A.cols, q = r * 0.94; c.drawImage(folha, (n % A.cols) * t, Math.floor(n / A.cols) * t, t, t, x - q, y - q, q * 2, q * 2); }
  (c.strokeStyle = "#1a0f08"), (c.lineWidth = 2);
}
// a regra de PvP num desenho só: escudo inteiro, escudo com espada, espadas cruzadas
const PVP_D: Record<RegraPvp, string> = {
  seguro: "M12 2l8 3v6c0 5.500-3.500 9-8 11-4.500-2-8-5.500-8-11V5zM10.800 15.500l6-6.500-1.600-1.500-4.400 4.800-2.200-2.200L7 11.700z",
  disputado: "M12 2l8 3v6c0 5.500-3.500 9-8 11-4.500-2-8-5.500-8-11V5zM11 6v7H8.500v2H11v3h2v-3h2.500v-2H13V6l-1-1.500z",
  aberto: "M3 2l4 .600 5 6.200 5-6.200L21 2l-.600 4-6.600 6.200 3.500 3.600 1.600-1 1.300 1.300-2.200 2.200 2.500 2.500-1.500 1.500-2.500-2.500-2.200 2.200-1.300-1.300 1-1.600-3-3.300-3 3.300 1 1.600-1.300 1.300-2.200-2.200L4 23l-1.500-1.500L5 19l-2.200-2.200 1.300-1.300 1.600 1 3.500-3.600L2.600 6z",
};
export const EscudoPvp = ({ r }: { r: RegraPvp }) => <svg className="escudo-pvp" viewBox="0 0 24 24" role="img" aria-label={REGRA_TEXTO[r].nome}><path d={PVP_D[r]} fill={REGRA_TEXTO[r].cor} fillRule="evenodd" /></svg>;

import { PEOPLE } from "@/sim/data/people";
import { REGRA_TEXTO, type RegraPvp } from "@/sim/pvp";

// SINAIS: o que cada morador faz, num desenho só, igual no minimapa, no mapa e nas listas. Serviço novo: uma linha em SINAL e a regra em `sinalDe`.
export type Sinal = "leilao" | "forja" | "bau" | "runa" | "pocao" | "joia" | "arma" | "loja" | "oficina" | "grifo" | "carroca" | "pedra" | "portal";
export const SINAL: Record<Sinal, { nome: string; cor: string; d: string }> = {
  pedra: { nome: "Pedra de Retorno", cor: "#7ff0e0", d: "M8 18V9c0-3.500 1.800-6 4-6s4 2.500 4 6v9h3v3H5v-3z" },
  portal: { nome: "Portal das masmorras", cor: "#7fd0ff", d: "M12 2c5 0 8 4.500 8 10v9h-4v-9c0-3.500-1.500-6-4-6s-4 2.500-4 6v9H4v-9C4 6.500 7 2 12 2zM12 8.500c1.500 0 2.200 1.700 2.200 3.500v8H9.800v-8c0-1.800.700-3.500 2.200-3.500z" },
  leilao: { nome: "Leilão", cor: "#ffd257", d: "M13.500 3l6 6-1.800 1.800-1-1-4.200 4.200 1 1L11.700 17l-6-6 1.800-1.800 1 1 4.200-4.200-1-1zM7.500 14.500l2 2L5 21l-2-2zM12 19h9v2.500h-9z" },
  forja: { nome: "Ferreiro de reforço", cor: "#ffb46a", d: "M3 8h5V6h13v4c-3 0-5 1.500-6 4v2h3v4H7v-4h3v-2C7 14 3.500 12 3 8z" },
  pocao: { nome: "Poções", cor: "#ff9a8a", d: "M9 3h6v2h-1v4.200l4.600 8C19.600 19 18.500 21 16.600 21H7.400C5.500 21 4.400 19 5.400 17.200L10 9.200V5H9z" },
  joia: { nome: "Joalheiro", cor: "#ff9ad6", d: "M8.500 2h7l2.500 3.200-4.100 4.100A6.700 6.700 0 1 1 10.100 9.300L6 5.200zM12 11.400a4.200 4.200 0 1 0 0 8.400a4.200 4.200 0 0 0 0-8.400z" },
  arma: { nome: "Armeiro", cor: "#d5dde6", d: "M21 2.500l-.700 4.700L10.400 17l2 2-1.700 1.700-2.700-2.700-3.300 3.300-2-2L6 16l-2.700-2.700L5 11.600l2 2L16.800 3.700z" },
  loja: { nome: "Mercador", cor: "#ffe08a", d: "M8.500 3h7L14 6.500c3.500 2 6 6 6 9.700 0 3.300-2.500 4.800-8 4.800s-8-1.500-8-4.800c0-3.700 2.500-7.700 6-9.700z" },
  bau: { nome: "Armazém", cor: "#e8bc80", d: "M4 9c0-2.800 1.800-4 4-4h8c2.200 0 4 1.200 4 4v2h-6.500v-1h-3v1H4zM4 12.500h6.500V15h3v-2.500H20V19H4z" },
  runa: { nome: "Gravador", cor: "#cfa6ff", d: "M7 2C5.500 2 5 3 5 4v18h14V4c0-1-.500-2-2-2zM10.800 19V10.800L8 13.500V10l4-4.500 4 4.500v3.500l-2.800-2.700V19z" },
  oficina: { nome: "Oficina", cor: "#c0e48e", d: "M13.500 3l6.500 6.500-2.500 2.500-1.800-1.800-8.500 8.500a2 2 0 0 1-2.900-2.900l8.500-8.500L11 5.500z" },
  grifo: { nome: "Grifo e montarias", cor: "#9ad8ff", d: "M3 5c6 0 10 1.500 13 4.500 2 2 3 5 5 9-3 .500-5-.500-6.500-2-1 .300-3 0-4-1.500-1.500 0-3-.800-3.700-2.500C5 12 3.500 9.500 3 5z" },
  carroca: { nome: "Carroça", cor: "#dccfa8", d: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 6a6 6 0 1 1 0 12a6 6 0 0 1 0-12zM11 6v12h2V6zM6 11v2h12v-2z" },
};
export const ORDEM = Object.keys(SINAL) as Sinal[];
export function sinalDe(id: string): Sinal | null {
  const p = PEOPLE[id];
  if (!p) return null;
  if (p.service) return p.service === "refino" ? "forja" : p.service === "armazem" ? "bau" : p.service === "leilao" ? "leilao" : "runa";
  if (p.viagem?.length) return p.viagem.some((v) => v.voo) ? "grifo" : "carroca";
  if (p.sells?.length) return p.sells.some((k) => k.startsWith("pocao-")) ? "pocao" : p.sells.some((k) => k.startsWith("anel-")) ? "joia" : p.sells.some((k) => k.startsWith("espada-")) ? "arma" : "loja";
  return p.oficina ? "oficina" : p.buys ? "loja" : null;
}
export const Marca = ({ s }: { s: Sinal }) => <svg className="sinal" viewBox="0 0 24 24" aria-hidden="true"><path d={SINAL[s].d} fill={SINAL[s].cor} /></svg>;

// no minimapa: uma medalhinha escura com o desenho dentro
const prontos = new Map<Sinal, Path2D>();
export function pintaSinal(c: CanvasRenderingContext2D, s: Sinal, x: number, y: number, r: number) {
  let p = prontos.get(s);
  if (!p) prontos.set(s, (p = new Path2D(SINAL[s].d)));
  c.beginPath(), c.arc(x, y, r, 0, 7), (c.fillStyle = "#1c0f07e8"), c.fill(), (c.strokeStyle = "#f6e6bf"), (c.lineWidth = 1.5), c.stroke();
  c.save(), c.translate(x - r * 0.72, y - r * 0.72), c.scale((r * 1.44) / 24, (r * 1.44) / 24), (c.fillStyle = SINAL[s].cor), c.fill(p), c.restore();
  (c.strokeStyle = "#1a0f08"), (c.lineWidth = 2);
}
// a regra de PvP num desenho só: escudo inteiro, escudo com espada, espadas cruzadas
const PVP_D: Record<RegraPvp, string> = {
  seguro: "M12 2l8 3v6c0 5.500-3.500 9-8 11-4.500-2-8-5.500-8-11V5zM10.800 15.500l6-6.500-1.600-1.500-4.400 4.800-2.200-2.200L7 11.700z",
  disputado: "M12 2l8 3v6c0 5.500-3.500 9-8 11-4.500-2-8-5.500-8-11V5zM11 6v7H8.500v2H11v3h2v-3h2.500v-2H13V6l-1-1.500z",
  aberto: "M3 2l4 .600 5 6.200 5-6.200L21 2l-.600 4-6.600 6.200 3.500 3.600 1.600-1 1.300 1.300-2.200 2.200 2.500 2.500-1.500 1.500-2.500-2.500-2.200 2.200-1.300-1.300 1-1.600-3-3.300-3 3.300 1 1.600-1.300 1.300-2.200-2.200L4 23l-1.500-1.500L5 19l-2.200-2.200 1.300-1.300 1.600 1 3.500-3.600L2.600 6z",
};
export const EscudoPvp = ({ r }: { r: RegraPvp }) => <svg className="escudo-pvp" viewBox="0 0 24 24" role="img" aria-label={REGRA_TEXTO[r].nome}><path d={PVP_D[r]} fill={REGRA_TEXTO[r].cor} fillRule="evenodd" /></svg>;

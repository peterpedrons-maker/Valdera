// PADRÃO VISUAL — perspectiva dos personagens. A câmera olha o chão de cima (57°), mas gente e
// bicho são mostrados como nos clássicos de quadrados: quase de frente, com o corpo inclinado pra
// câmera. Quem anda vira pra direção exata do passo, num giro macio (jogador, bicho e morador);
// só o morador PARADO usa a pose de três quartos (facing4), que mostra melhor o rosto e a roupa.

export const COSTAS = typeof location !== "undefined" && location.search.includes("costas"); // TESTE: câmera atrás do personagem
export const LEAN = COSTAS ? 0 : 0.46; // ≈ 26°: gente
export const LEAN_BEAST = COSTAS ? 0 : 0.2; // bicho de quatro patas (inclinar mais afundaria a garupa)

// onde fica o alto da cabeça de quem está inclinado (nome, vida e balão vão aqui)
export const headAt = (z: number, h: number, lean = LEAN): [number, number] => [h * Math.cos(lean), z - h * Math.sin(lean)];

const VIEW = [0.3, Math.PI / 2 - 0.42, Math.PI - 0.3, -Math.PI / 2 + 0.42]; // S, L, N, O
// na diagonal vence o lado (leste/oeste): é onde se vê a passada e a arma
export function side(a: number): 0 | 1 | 2 | 3 {
  const s = Math.sin(a), c = Math.cos(a);
  if (Math.abs(s) >= Math.abs(c) - 0.02) return s > 0 ? 1 : 3;
  return c > 0 ? 0 : 2;
}
export const facing4 = (a: number) => VIEW[side(a)];
export const turnTo = (from: number, to: number, k: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from)) * Math.min(1, k);

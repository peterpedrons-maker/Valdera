import { Component, type ReactNode } from "react";

// Um erro no desenho de uma janela derrubava a tela inteira (preto, e fora do jogo). Agora ele para aqui: só aquela janela avisa, e o jogo continua.
export class Barreira extends Component<{ children: ReactNode; tudo?: boolean }, { caiu: boolean }> {
  state = { caiu: false };
  static getDerivedStateFromError() { return { caiu: true }; }
  componentDidCatch(e: unknown) { console.error("Janela com defeito", e); }
  render() {
    if (!this.state.caiu) return this.props.children;
    if (!this.props.tudo) return <p className="dim">Esta janela deu um defeito. O jogo continua: feche e abra de novo.</p>;
    return <div className="tropeco"><h2>O jogo tropeçou</h2><p>Seu personagem está salvo.</p><button className="btn main" onClick={() => location.reload()}>Voltar ao jogo</button></div>;
  }
}

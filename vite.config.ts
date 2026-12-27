import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import fs from "node:fs";

// jogo instalável: o build escreve o sw.js com a lista de arquivos desta versão (tools/sw.js explica o resto)
const instalavel = (): Plugin => ({
  name: "instalavel",
  apply: "build",
  generateBundle(_, bundle) {
    const lista = [...Object.keys(bundle).filter((f) => f.startsWith("assets/")), ...fs.readdirSync(path.resolve(__dirname, "public"))].sort();
    this.emitFile({ type: "asset", fileName: "sw.js", source: fs.readFileSync(path.resolve(__dirname, "tools/sw.js"), "utf8").replace("const LISTA = []", `const LISTA = ${JSON.stringify(lista)}`) });
  },
});

export default defineConfig({
  // caminho relativo: funciona em qualquer endereço em que o jogo for publicado
  base: "./",
  server: {
    host: "::",
    port: 8085,
  },
  plugins: [react(), instalavel()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});

// Abre o jogo num navegador de verdade e entra com um personagem: falha se a placa de vídeo cair, se der erro ou se a tela de
// carregar não acabar. Roda no Windows do GitHub (.github/workflows/windows.yml), porque é lá que mora o compilador de programas de
// vídeo que já derrubou o jogo: no Linux tudo passava. Uso: node tools/abre-windows.mjs <endereço> <classe> <mapa | masmorras | chefes | habilidades>
// `habilidades` usa todas da classe, com as duas armas, no gráfico Alto, e reprova se um pedaço da tela sair preto.
// `masmorras` entra em todos os andares; `chefes` solta cada um no Campo de Prova e deixa ele bater. NAVEGADOR=firefox troca o Chrome.
import { build } from "esbuild";
import { chromium, firefox } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const [url, cls = "guerreiro", mapa = "vale"] = process.argv.slice(2);
mkdirSync("teste", { recursive: true });
await build({ stdin: { contents: `import { newCharacter, saveCharacter } from "./src/sim/character.ts"; import { sorteia } from "./src/sim/data/aparencia.ts"; import { FLOORS, PORTALS } from "./src/sim/data/caves.ts"; import { MONSTERS } from "./src/sim/data/monsters.ts"; import { SKILL } from "./src/sim/data/skills.ts"; import { MONTARIAS } from "./src/sim/data/montarias.ts"; export const montarias = MONTARIAS.map((m) => m.id); export const golpes = (c) => Object.values(SKILL).filter((s) => (s.cls === c || !s.cls) && !s.soon && s.kind !== "passive").map((s) => s.id); export const andares = FLOORS.filter((f) => f.id !== "prova").map((f) => [f.id, FLOORS.indexOf(f), (PORTALS.find((p) => p.dir === "down" && p.floor === FLOORS.indexOf(f))?.to ?? [f.up[0], f.up[1] - 1])]); export const chefes = Object.keys(MONSTERS).filter((k) => MONSTERS[k].boss); export function salva(c, m) { const q = newCharacter("Teste", c, sorteia()); q.mapa = m; saveCharacter(q); }`, resolveDir: process.cwd(), loader: "ts" }, bundle: true, format: "esm", platform: "node", outfile: "teste/save.mjs", alias: { "@": resolve("src") }, loader: { ".webp": "empty", ".png": "empty" }, logLevel: "error" });
const guarda = {};
globalThis.localStorage = { getItem: (k) => guarda[k] ?? null, setItem: (k, v) => void (guarda[k] = String(v)), removeItem: (k) => void delete guarda[k] };
const dados = await import(pathToFileURL(resolve("teste/save.mjs")).href), alto = mapa === "habilidades", prova = alto || mapa === "chefes";
dados.salva(cls, mapa === "masmorras" || prova ? "vale" : mapa);
const ultra = process.env.ULTRA === "1"; // o nível Ultra tem programas de vídeo só dele (src/game/cine.ts)
const windows = process.platform === "win32";
const b = await (process.env.NAVEGADOR === "firefox" ? firefox.launch({ firefoxUserPrefs: { "webgl.force-enabled": true, "media.volume_scale": "0.0" } }) : chromium.launch(windows ? { channel: "chrome", args: ["--use-gl=angle", "--use-angle=d3d11-warp", "--ignore-gpu-blocklist", "--mute-audio"] } : { args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--mute-audio"], executablePath: process.env.CHROMIUM }));
const p = await b.newPage({ viewport: { width: 640, height: 360 } }), erros = [];
p.on("pageerror", (e) => erros.push(e.message));
await p.addInitScript(([g, q, u]) => { for (const [k, v] of Object.entries(g)) if (!localStorage.getItem(k)) localStorage.setItem(k, v); localStorage.setItem("valdera-graficos", JSON.stringify({ modo: q, auto: q, v: 3, ultra: u })); }, [guarda, alto || ultra ? 0 : 3, ultra]);
await p.goto(url + "#teste");
console.log("placa:", await p.evaluate(() => { const g = document.createElement("canvas").getContext("webgl2"), x = g?.getExtension("WEBGL_debug_renderer_info"); return g ? g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER) : "sem webgl2"; }));
// tela de criação: o boneco ao vivo aparece, muda de cara e de corpo e some sem deixar nada pra trás
if (mapa === "vale") {
  await p.getByRole("button", { name: /Novo personagem/ }).click({ timeout: 60000 });
  await p.waitForSelector(".boneco.pronto", { timeout: 90000 });
  for (const n of ["Paladino", "Mago", "Bardo"]) await p.getByRole("radio", { name: n }).click(), await new Promise((r) => setTimeout(r, 1200)); // cada classe tem o seu cenário
  await p.waitForSelector(".boneco.pronto", { timeout: 90000 });
  await p.screenshot({ path: `teste/classe-${cls}.jpg`, type: "jpeg" });
  await p.getByRole("tab", { name: "Aparência" }).click();
  await p.waitForSelector(".boneco.pronto", { timeout: 90000 });
  for (const n of ["Mulher", "Homem", "Sortear uma cara"]) await p.getByText(n, { exact: true }).click(), await new Promise((r) => setTimeout(r, 1500));
  await p.screenshot({ path: `teste/criacao-${cls}.jpg`, type: "jpeg" });
  await p.getByRole("button", { name: "Voltar" }).click();
  if (erros.length) throw new Error("criação: " + erros.join(" | "));
  console.log("criação ok");
}
await p.getByRole("button", { name: prova ? /Campo de Prova/ : /^(Entrar|Continuar|Jogar)/ }).first().click({ timeout: 60000 });
const t0 = Date.now(), ve = () => p.evaluate(() => ({ caiu: !!document.querySelector(".sem-placa"), barra: document.querySelector(".loading-screen .load-bar i")?.style.width, fora: !document.querySelector(".loading-screen") }));
let q, ant = "";
for (;;) {
  q = await ve();
  if (q.barra !== ant) console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s, barra ${q.barra ?? "-"}`), (ant = q.barra);
  if (q.caiu || q.fora || Date.now() - t0 > 420000) break;
  await new Promise((r) => setTimeout(r, 500));
}
const espera = (ms) => new Promise((r) => setTimeout(r, ms)), quadro = () => p.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok()))));
let onde = "";
if (q.fora && mapa === "masmorras")
  for (const [id, i, up] of dados.andares) {
    onde = id;
    await p.evaluate(([i, up]) => { const G = window.__game; G.world.moveTo(...up), G.setFloor(i); }, [i, up]);
    await espera(1500), await quadro(), (q = await ve());
    if (q.caiu || erros.length) break;
    console.log("andar", id);
  }
else if (q.fora && alto) {
  // toca o jogo na mão, um quadro de cada vez, e conta os pontos totalmente pretos de cada foto
  const r = await p.evaluate(async ({ ids, cls }) => {
    const G = window.__game, W = G.world, v = document.createElement("canvas"), x = v.getContext("2d", { willReadFrequently: true }), ruim = [];
    (v.width = 320), (v.height = 180), cancelAnimationFrame(G.raf), (G.watchFps = () => {});
    let T = performance.now() + 1e5, n = 0;
    const desenha = G.pr.render, passo = (dt, on) => { (G.last = T), (T += dt * 1000), (G.pr.render = on ? desenha : () => {}), G.frame(T), cancelAnimationFrame(G.raf), (G.pr.render = desenha); };
    const preto = () => { x.drawImage(G.canvas, 0, 0, 320, 180); const d = x.getImageData(0, 0, 320, 180).data; let k = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] === 0) k++; return k; };
    for (const outra of [false, true]) {
      G.provaVeste.outra = outra, G.become(cls, 40);
      for (let i = 0; i < 40; i++) passo(0.03), await new Promise((k) => setTimeout(k, 25));
      for (const id of ids) {
        for (const m of [...W.mobs]) W.remove(m);
        G.release("lobo", 20, 2, false), (W.updateMob = () => {});
        W.mobs.forEach((m, i) => { (m.sim.hp = m.sim.hpMax = 1e7), W.slide(m, W.me.x + 1, W.me.z - i, 0.01), (m.brecha = 5), (m.brechaT = 99), (m.angry = true); });
        for (let i = 0; i < 12; i++) passo(0.04);
        (W.target = W.mobs[0]), (W.auto = false), (W.cds = {}), (W.gcd = 0), (G.ch.d.mp = 9999), (G.ch.d.hp = G.ch.stats.hpMax * 0.5), W.cast(id);
        for (let i = 0; i < 11; i++) { passo(0.03), passo(0.03, true); const k = preto(); n++; if (k > 40) { ruim.push(`${id} (${k} pontos)`); break; } }
        for (let i = 0; i < 20; i++) passo(0.06);
        await new Promise((k) => setTimeout(k));
      }
    }
    return { n, ruim };
  }, { ids: dados.golpes(cls), cls });
  console.log(`${dados.golpes(cls).length} habilidades, ${r.n} fotos`), (q = await ve());
  if (r.ruim.length) erros.push("saiu preto: " + r.ruim.join(", "));
  if (r.n < 50) erros.push("o teste das habilidades não chegou a desenhar");
} else if (q.fora && prova) {
  // jogadores de ensaio: chegam os oito, dois entram no grupo, e a tela aguenta
  onde = "ensaio";
  const r = await p.evaluate(async () => {
    const G = window.__game, t0 = Date.now(), dorme = (ms) => new Promise((k) => setTimeout(k, ms)), corpos = () => [...G.social.vistos.values()].filter((o) => o.h.ready).length;
    G.become("guerreiro", 40), G.ensaia(true), G.pedeSocial({ t: "grupo.convida", nome: "Ravena" }), G.pedeSocial({ t: "grupo.convida", nome: "Baltasar" });
    while ((corpos() < 3 || G.social.visao.grupo?.membros.length !== 3) && Date.now() - t0 < 120000) await dorme(150);
    const n = [G.social.ensaio.gente.length, corpos(), G.social.visao.grupo?.membros.length ?? 0];
    // masmorra de grupo: o chefe cresce, os amigos dão reforço e alguém segura (o prazo é no relógio do jogo)
    const W = G.world;
    G.pedeSocial({ t: "grupo.modo", modo: "grupo" }), G.release("cunha", G.ch.d.level, 1, false);
    const m = W.mobs[0], de = W.time, r0 = Date.now();
    let deu = 0, tanque = 0;
    W.attack(m);
    while ((!deu || !tanque) && W.time - de < 20 && Date.now() - r0 < 150000) { await dorme(100); if (G.social.ensaio.gente.some((b) => b.ap.l.length)) deu = 1; if (m.foco?.id === "e-ravena") tanque = 1; G.ch.d.hp = G.ch.stats.hpMax; }
    n.push((m.porte?.hp ?? 1) > 1 ? 1 : 0, deu, tanque);
    return G.ensaia(false), n;
  });
  console.log("ensaio: pessoas, corpos, grupo, chefe de grupo, reforço, tanque", r.join(" ")), (q = await ve());
  if (r.slice(3).includes(0)) erros.push("a masmorra de grupo não funcionou: " + r.join(" "));
  if (r[0] !== 8 || r[1] < 3 || r[2] !== 3) erros.push("o ensaio não montou: " + r.join(" "));
  if (!q.caiu && !erros.length)
  for (const id of dados.chefes) {
    onde = id;
    await p.evaluate((id) => { const G = window.__game; G.release(id, 40, 1, false); G.ch.d.hp = G.ch.stats.hpMax; }, id);
    await espera(2200), await quadro(), (q = await ve());
    if (q.caiu || erros.length) break;
    console.log("chefe", id);
  }
} else if (q.fora) {
  await espera(9000), (q = await ve()); // joga um pouco, e monta em cada uma das montarias
  if (!q.caiu && !erros.length) {
    const r = await p.evaluate(async (ids) => {
      // o prazo é no relógio do jogo (4 s, e montar leva 1,15): na placa simulada do teste um segundo do jogo pode levar vinte
      const G = window.__game, W = G.world, dorme = (ms) => new Promise((k) => setTimeout(k, ms)), nao = [], t0 = Date.now();
      while (G.viagem && Date.now() - t0 < 60000) await dorme(100);
      G.ch.d.montarias = ids;
      for (const id of ids) {
        G.escolheMontaria(id), W.apeia(), (W.combatT = 0), (W.target = null), W.mobs.forEach((m) => (m.angry = false)), G.montaria();
        const chamou = !!W.montando, de = W.time, r0 = Date.now();
        while (W.montado?.id !== id && W.time - de < 4 && Date.now() - r0 < 120000) await dorme(60);
        if (W.montado?.id !== id) { nao.push(`${id} (chamou ${chamou}, ${(W.time - de).toFixed(1)} s de jogo em ${((Date.now() - r0) / 1000).toFixed(0)} s, luta ${W.combatT.toFixed(1)}, aviso "${G.warnText}")`); continue; }
        await dorme(500), G.montaria();
      }
      return nao;
    }, dados.montarias);
    console.log("montarias:", dados.montarias.length - r.length, "de", dados.montarias.length), (q = await ve());
    if (r.length) erros.push("não montou: " + r.join(", "));
  }
}
// o retrato do canto e a janela do personagem: uma foto vazia tem 2 mil letras, uma com gente dentro passa de 20 mil
if (q.fora && !q.caiu) { const r = await p.evaluate(() => window.__game.portrait.length); console.log("retrato:", r); if (r < 6000) erros.push("o retrato do personagem saiu vazio"); }
await p.screenshot({ path: `teste/${cls}-${mapa}.png`, timeout: 60000 }).catch(() => {});
const ok = q.fora && !q.caiu && !erros.length;
console.log(ok ? `ENTROU: ${cls}, ${mapa}` : `FALHOU: ${cls}, ${mapa} ${onde}: ${q.caiu ? "a placa de vídeo caiu, barra em " + q.barra : q.fora ? "" : "não terminou de carregar, barra em " + q.barra} ${erros.slice(0, 3).join(" | ")}`);
writeFileSync(`teste/${cls}-${mapa}.txt`, ok ? "ok" : "falhou");
await b.close();
process.exit(ok ? 0 : 1);

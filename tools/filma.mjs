// Habilidades no boneco de treino, em foto ou em vídeo com som. Precisa do `npm run dev` no ar e do Playwright (e do ffmpeg, pro vídeo).
//   node tools/filma.mjs foto  saida.jpg classe "adaga:4,leque-facas:2" "0.1,0.2,0.3,0.45"
//   node tools/filma.mjs video saida.mp4 classe "adaga:4:1.6,leque-facas:2:1.5"          (id:distância:segundos)
// O relógio é o do jogo, um quadro de cada vez: o vídeo sai liso mesmo em máquina lenta. LINHAS = altura da cena, em metros; OUTRA=1 = a segunda arma; ZOOM = aproxima a foto.
// BANDO=lobo-negro põe quatro bichos vivos no lugar do boneco, juntos e distraídos, e a briga corre solta; DEPOIS="talho@3,arremate@4.2" emenda outras.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const require = createRequire(process.env.PW_HOME ?? import.meta.url), { chromium } = require("playwright");
const [modo, saida, cls, lista, ts = "0.1,0.18,0.26,0.36,0.5,0.75"] = process.argv.slice(2), FPS = 30, video = modo === "video";
const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
const p = await b.newPage({ viewport: video ? { width: 1280, height: 720 } : { width: 960, height: 540 } });
p.setDefaultTimeout(110000), p.on("pageerror", (e) => console.log("ERRO", e.message));
await p.addInitScript((q) => {
  localStorage.setItem("valdera-graficos", JSON.stringify({ modo: q, auto: q, v: 3 }));
  // som: o relógio passa a ser o do vídeo, e cada gravação tocada fica anotada pra ser mixada no fim
  const V = (window.__v = { t: 0, on: false, log: [] }), A = window.AudioContext;
  window.AudioContext = class extends A { get currentTime() { return V.t; } };
  const st = (window.__toca = AudioBufferSourceNode.prototype.start), co = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (n, ...r) { if (this instanceof AudioBufferSourceNode) this.__g = n; return co.call(this, n, ...r); };
  AudioBufferSourceNode.prototype.start = function (w = 0, o = 0) { if (V.on && this.buffer.duration < 20) V.log.push([this.buffer, w, o, this.playbackRate.value, this.__g?.gain?.value ?? 1]); st.call(this, 0, o); };
}, +(process.env.QUALIDADE ?? 1));
await p.routeWebSocket(/.*/, () => {}); // sem o aviso do vite: um arquivo salvo enquanto filma recomeçava a cena
await p.goto(`http://127.0.0.1:${process.env.PORTA ?? 8085}/`);
await p.getByRole("button", { name: /Campo de Prova/ }).click();
await p.waitForFunction(() => window.__game?.world && !document.querySelector(".loading-screen"));
await p.evaluate(async ([cls, outra, linhas, video, bando, depois]) => {
  const G = window.__game, W = G.world, V = window.__v, A = await import("/src/game/audio.ts"), { PROVA_AT } = await import("/src/sim/data/caves.ts"), { SKILL } = await import("/src/sim/data/skills.ts");
  cancelAnimationFrame(G.raf), (G.watchFps = G.save = () => {});
  let T = 1e6; const render = G.pr.render, dorme = (ms) => new Promise((r) => setTimeout(r, ms));
  const fr = (dt, on) => { (G.last = T), (T += dt * 1000), V.on && (V.t += dt), (G.pr.render = on ? render : () => {}), G.frame(T), cancelAnimationFrame(G.raf), (G.pr.render = render); };
  A.unlockAudio(), (G.provaVeste.outra = outra), G.become(cls, 40);
  for (let i = 0; i < 400 && (i < 60 || !G.hero.ready); i++) fr(0.02), await dorme(20);
  G.ch.skillLv = () => 5, G.release("boneco-treino", 40, 1, false);
  for (let i = 0; i < 80; i++) fr(0.02), await dorme(25);
  const st = document.createElement("style"); st.textContent = `.play>*:not(.canvas){display:none!important}.npc-tag{display:none!important}#vn{position:fixed;left:50%;bottom:34px;translate:-50% 0;z-index:99;padding:10px 26px;background:#1a110bd9;border-radius:10px;box-shadow:0 0 0 2px #7d5a26;font:700 32px/1 Alegreya,serif;color:#fff0cf}`; document.head.append(st);
  const nome = document.createElement("div"); nome.id = "vn", video && document.body.append(nome);
  let meio = null; G.camAt.lerp = function () { return meio ? this.set(meio[0], 0, meio[1]) : this; };
  window.__arma = async (id, d) => {
    V.on = false; for (const m of [...W.mobs]) W.remove(m); W.corpses.length = 0, G.cena.limpa(), G.golpes.clear(), (W.props = []), (W.zoneFx = []), (W.pools = []), (W.buffs = []), (W.marks = []), (W.pendingHit = []);
    const [x, z] = [PROVA_AT[0] - Math.floor(d / 2), PROVA_AT[1]]; W.moveTo(x, z), G.pos.set(x, 0, z), (meio = [x + d / 2, z - 0.1]);
    W.place(bando || "boneco-treino", bando ? 30 : 40, x + d, z - 6, bando ? 4 : 1);
    W.mobs.forEach((m, i) => { const [a, b] = [[0, 0], [2, -2], [2, 1], [3, 0]][i]; W.slide(m, x + d + a, z + b, 0.01), m.sim.pos.set?.(x + d + a, 0, z + b), m.pos.set(x + d + a, 0, z + b), (m.home = [x + d + a, z + b]), (m.facing = [0.6, 2.4, -0.4, 1.6][i]), (m.wait = 99), (m.angry = false), (m.group = 77); if (!bando) m.sim.hp = m.sim.hpMax = 1e7; });
    const m = W.mobs[0];
    (G.rows = G.rowsT = linhas || Math.max(4.4, d * 1.05 + 1.6)), (G.clock = 11 / 24), (W.target = null), W.face(W.me, m.x, m.z), (nome.textContent = SKILL[id].name);
    for (let i = 0; i < (bando ? 6 : 40); i++) (W.me.atk = 9), fr(0.04); await dorme(60); (V.on = true), (window.__s = { id, m, t: 0, foi: false });
  };
  window.__anda = (dt, antes) => {
    const s = window.__s; bando ? (G.ch.d.hp = G.ch.stats.hpMax) : (W.me.atk = Math.max(W.me.atk, 5));
    if (!s.foi && s.t >= antes - 1e-6) (s.foi = true), (W.cds = {}), (W.gcd = 0), (G.ch.d.mp = 9999), (G.ch.d.hp = G.ch.stats.hpMax * (id0(s.id) ? 0.4 : 1)), (W.combatT = bando ? 0 : 9), (W.target = s.m), (W.auto = false), cls === "barbaro" && (W.mec.n = 100), s.id === "contagio" && ((s.m.elem = "fogo"), (s.m.elemT = 8)), ["acorde-final", "coro-povo"].includes(s.id) && !W.cancao && W.buffs.push({ id: "marcha", name: "Marcha", t: 1e6, max: 1e6, v: 8 }), !bando && ((s.m.brecha = 5), (s.m.brechaT = 99)), bando && (W.me.atk = 0), W.cast(s.id), (s.fila = depois ? depois.split(",").map((q) => q.split("@")) : []), (s.aviso = W.events.find((e) => e.k === "warn")?.text);
    if (s.fila?.[0] && s.t - antes >= +s.fila[0][1]) { const [q] = s.fila.shift(); (W.cds = {}), (W.gcd = 0), (G.ch.d.mp = 9999), W.cast(q), (nome.textContent = SKILL[q].name); }
    fr(dt, true), (s.t += dt); return s.aviso;
  };
  const id0 = (id) => id === "frenesi";
}, [cls, process.env.OUTRA === "1", +(process.env.LINHAS ?? 0), video, process.env.BANDO ?? "", process.env.DEPOIS ?? ""]);
const itens = lista.split(",").map((q) => q.split(":")).map(([id, d = 1, s = 1.6]) => [id, +d, +s]);
if (!video) {
  const TS = ts.split(",").map(Number), im = await p.evaluate(async ([itens, TS, Z]) => {
    const G = window.__game, w = 480, h = 270, v = document.createElement("canvas"), x = v.getContext("2d"); (v.width = w * TS.length), (v.height = h * itens.length);
    for (const [r, [id, d]] of itens.entries()) {
      await window.__arma(id, d); let av; const s = window.__s;
      for (const [c, t] of TS.entries()) { while (s.t < t + 0.1 - 1e-4) { const q = window.__anda(1 / 60, 0.1); av ??= q; } /* recusada, a cena anda do mesmo jeito: com `av ??= __anda()` o laço nunca acabava */ { const W0 = G.canvas.width, H0 = G.canvas.height; x.drawImage(G.canvas, (W0 - W0 / Z) / 2, (H0 - H0 / Z) / 2, W0 / Z, H0 / Z, c * w, r * h, w, h); } }
      (x.fillStyle = "#fff"), (x.font = "bold 18px sans-serif"), x.fillText(id + (av ? ": " + av : ""), 8, r * h + 22);
    }
    return v.toDataURL("image/jpeg", 0.85);
  }, [itens, TS, +(process.env.ZOOM ?? 1)]);
  writeFileSync(saida, Buffer.from(im.split(",")[1], "base64"));
} else {
  const dir = mkdtempSync(join(tmpdir(), "filma-")); let n = 0;
  await p.evaluate((itens) => itens.reduce((q, [id, d]) => q.then(async () => { await window.__arma(id, d); for (let i = 0; i < 50; i++) window.__anda(0.03, 0.05); await new Promise((r) => setTimeout(r, 250)); }), Promise.resolve()).then(() => { (window.__v.log.length = 0), (window.__v.t = 0); }), itens); // esquenta os sons e os efeitos
  for (const [id, d, s] of itens) { await p.evaluate(([id, d]) => window.__arma(id, d), [id, d]); for (let i = 0; i < s * FPS; i++) { await p.evaluate((q) => { window.__anda(q, 0.35), window.__anda(q, 0.35); }, 0.5 / FPS); await p.screenshot({ path: join(dir, `${String(n++).padStart(5, "0")}.jpg`), type: "jpeg", quality: 92 }); } }
  const pcm = await p.evaluate(async (dur) => {
    const c = new OfflineAudioContext(2, Math.ceil(48000 * dur), 48000);
    for (const [bf, w, o, r, g] of window.__v.log) { const s = c.createBufferSource(), k = c.createGain(); (s.buffer = bf), (s.playbackRate.value = r), (k.gain.value = g * 0.8), s.connect(k), k.connect(c.destination), window.__toca.call(s, w, o); }
    const q = await c.startRendering(), L = q.getChannelData(0), R = q.getChannelData(1), u = new Uint8Array(L.length * 4), dv = new DataView(u.buffer);
    for (let i = 0; i < L.length; i++) dv.setInt16(i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true), dv.setInt16(i * 4 + 2, Math.max(-1, Math.min(1, R[i])) * 32767, true);
    let t = ""; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768));
    return btoa(t);
  }, n / FPS);
  writeFileSync(join(dir, "som.pcm"), Buffer.from(pcm, "base64"));
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(dir, "%05d.jpg"), "-f", "s16le", "-ar", "48000", "-ac", "2", "-i", join(dir, "som.pcm"), "-af", "loudnorm=I=-17:TP=-1.5", "-ar", "48000", "-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", saida]);
  console.log(n, "quadros,", await p.evaluate(() => window.__v.log.length), "sons");
  rmSync(dir, { recursive: true });
}
await b.close();

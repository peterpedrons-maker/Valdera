// node tools/previa/filma.mjs foto|video <classe> <saida>   (foto: TS="1,2,3")
import { createRequire } from "node:module"; import { execFileSync } from "node:child_process"; import { mkdtempSync, rmSync, writeFileSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
const require = createRequire(import.meta.url); let pw; try { pw = require("playwright"); } catch { pw = createRequire("/opt/node-tools/node_modules/x.js")("playwright"); }
const [modo, arq, saida] = process.argv.slice(2), cls = arq.replace(/^c-/, ""), GRUPO = { "c-clerigo": ["guerreiro", "mago", "ladino"], "c-bardo": ["guerreiro", "ladino", "mago"] }[arq] ?? [], video = modo === "video", FPS = 30;
const b = await pw.chromium.launch({ args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
const p = await b.newPage({ viewport: video ? { width: 1280, height: 720 } : { width: 800, height: 450 } }); p.setDefaultTimeout(110000); p.on("pageerror", (e) => console.log("ERRO", e.message, (e.stack ?? "").split("\n")[1] ?? "")); p.on("console", (m) => m.type() === "error" && !/404|WebSocket/.test(m.text()) && console.log("console", m.text().slice(0, 300)));
await p.addInitScript((q) => { localStorage.setItem("valdera-graficos", JSON.stringify({ modo: q, auto: q, v: 3 }));
  const V = (window.__v = { t: 0, on: false, log: [] }), A = window.AudioContext; window.AudioContext = class extends A { get currentTime() { return V.t; } };
  const st = (window.__toca = AudioBufferSourceNode.prototype.start), co = AudioNode.prototype.connect; AudioNode.prototype.connect = function (n, ...r) { if (this instanceof AudioBufferSourceNode) this.__g = n; return co.call(this, n, ...r); };
  AudioBufferSourceNode.prototype.start = function (w = 0, o = 0) { if (V.on && this.buffer.duration < 20) V.log.push([this.buffer, w, o, this.playbackRate.value, this.__g?.gain?.value ?? 1]); st.call(this, 0, o); }; }, 1);
await p.routeWebSocket(/.*/, () => {}); await p.goto(`http://127.0.0.1:${process.env.PORTA ?? 8086}/`); await p.getByRole("button", { name: /Campo de Prova/ }).click(); await p.waitForFunction(() => window.__game?.world && !document.querySelector(".loading-screen"));
const dur = await p.evaluate(async ([cls, video, veste, arq, GRUPO]) => {
  const G = window.__game, W = G.world, V = window.__v, A = await import("/src/game/audio.ts"), dorme = (ms) => new Promise((r) => setTimeout(r, ms)); cancelAnimationFrame(G.raf), (G.watchFps = G.save = () => {});
  const render = G.pr.render; let T = 1e5; const fr = (dt) => { (G.last = T), (T += dt * 1000), (G.pr.render = () => {}), G.frame(T), cancelAnimationFrame(G.raf), (G.pr.render = render); };
  A.unlockAudio(); let roupa = null; const so = G.hero.setOutfit.bind(G.hero); G.hero.setOutfit = (...a) => ((roupa = a), so(...a)); Object.assign(G.provaVeste, veste);
  window.__roupas = {}; for (const g of GRUPO) { G.become(g, 50); for (let i = 0; i < 30; i++) fr(0.02), await dorme(10); window.__roupas[g] = roupa.map((q) => (q && typeof q === "object" ? structuredClone(q) : q)); }
  G.become(cls === "arqueiro" ? "cacador" : cls, 50); for (let i = 0; i < 400 && (i < 50 || !G.hero.ready); i++) fr(0.02), await dorme(15);
  for (const m of [...W.mobs]) W.remove(m); for (let i = 0; i < 10; i++) fr(0.02), await dorme(10);
  const K = await import(`/tools/previa/${arq}.ts`), M = K.M; M.guardaRoupa(roupa); K.cena(); window.__P = M;
  // esculpe e abre os sons antes: roda a cena de longe? não: só deixa os corpos ficarem prontos
  for (let i = 0; i < 60; i++) { const s = M.S.ritmo; M.S.ritmo = 0.0001; M.passo(1 / 30, false); M.S.ritmo = s; await dorme(25); }
  const { deixaPronto } = A; deixaPronto([...Object.values((await import("/src/sim/data/skills.ts")).SKILL)].filter((s) => s.cls === (cls === "arqueiro" ? "cacador" : cls)).map((s) => s.id), false); A.prepara(K.sons ?? []); A.prepara("vulto sopro gongo trovao pancada pancada-forte corte corte-forte cristal pano passo-corre ar ar-pesado explosao chao desaba tremor raio magia magia-grave magia-leve fogo fogo-sopra rugido sino-grande vidro-quebra racha gelo lamina-canta flechada arco ave asas".split(" ")); await dorme(1500);
  V.t = 0; V.log.length = 0; V.on = true; return K.dur;
}, [cls, video, JSON.parse(process.env.VESTE ?? "{}"), arq, GRUPO]);
if (!video) {
  const TS = (process.env.TS ?? "").split(",").map(Number); const im = await p.evaluate(async (TS) => { let t = 0; for (const q of TS.slice(0, 1)) while (t < q) window.__P.passo(1 / 30, false), (t += 1 / 30); return t; }, [0]); let t = 0; const dir = mkdtempSync(join(tmpdir(), "pv-")); let i = 0;
  for (const q of TS) { await p.evaluate(([t, q]) => { while (t < q - 1 / 30) window.__P.passo(1 / 30, false), (t += 1 / 30); window.__P.passo(1 / 30, true); }, [t, q]); t = q; await p.screenshot({ path: join(dir, `${i++}.png`) }); }
  const col = Math.min(4, TS.length); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", join(dir, "%d.png"), "-vf", `scale=560:-1,tile=${col}x${Math.ceil(TS.length / col)}`, "-frames:v", "1", saida]); rmSync(dir, { recursive: true });
} else {
  const dir = mkdtempSync(join(tmpdir(), "pv-")), N = Math.round(dur * FPS); const t0 = Date.now();
  for (let n = 0; n < N; n++) { await p.evaluate(() => window.__P.passo(1 / 30)); await p.screenshot({ path: join(dir, `${String(n).padStart(5, "0")}.jpg`), type: "jpeg", quality: 93 }); if (n % 60 === 0) console.log(n, "de", N, ((Date.now() - t0) / 1000).toFixed(0) + "s"); }
  const pcm = await p.evaluate(async (dur) => { const c = new OfflineAudioContext(2, Math.ceil(48000 * dur), 48000); for (const [bf, w, o, r, g] of window.__v.log) { const s = c.createBufferSource(), k = c.createGain(); (s.buffer = bf), (s.playbackRate.value = r), (k.gain.value = g * 0.8), s.connect(k), k.connect(c.destination), window.__toca.call(s, w, o); } const q = await c.startRendering(), L = q.getChannelData(0), R = q.getChannelData(1), u = new Uint8Array(L.length * 4), dv = new DataView(u.buffer); for (let i = 0; i < L.length; i++) dv.setInt16(i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true), dv.setInt16(i * 4 + 2, Math.max(-1, Math.min(1, R[i])) * 32767, true); let t = ""; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(t); }, N / FPS);
  writeFileSync(join(dir, "som.pcm"), Buffer.from(pcm, "base64")); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(dir, "%05d.jpg"), "-f", "s16le", "-ar", "48000", "-ac", "2", "-i", join(dir, "som.pcm"), "-af", `loudnorm=I=-16:TP=-1.5,afade=t=out:st=${N / FPS - 0.5}:d=0.5`, "-ar", "48000", "-c:v", "libx264", "-preset", "slow", "-crf", "19", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", "-shortest", saida]);
  console.log("PRONTO", saida, N, "quadros", await p.evaluate(() => window.__v.log.length), "sons"); rmSync(dir, { recursive: true });
}
await b.close();

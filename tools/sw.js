// Jogo instalado: guarda os arquivos do jogo no aparelho. Gerado no build (vite.config.ts), que troca LISTA pelos arquivos da versão.
// A página vem da rede quando há rede, então quem está conectado joga sempre a versão nova; sem rede, abre a última que guardou.
// Os outros arquivos têm o nome trocado a cada mudança: o que já está guardado nunca envelhece, e o que a versão nova não usa é apagado.
const LISTA = [], CASA = "valdera", PRONTO = "./completo";
const abs = (p) => new URL(p, self.registration.scope).href;
let baixando = null;
async function baixa(avisa) {
  const c = await caches.open(CASA), tem = new Set((await c.keys()).map((r) => r.url)), falta = LISTA.map(abs).filter((u) => !tem.has(u));
  let n = LISTA.length - falta.length;
  const um = async () => {
    for (let u; (u = falta.shift()); ) { const r = await fetch(u); if (!r.ok) throw new Error(u); await c.put(u, r); avisa?.(++n / LISTA.length); }
  };
  await Promise.all([um(), um(), um(), um()]);
  await c.put(abs(PRONTO), new Response("1"));
  avisa?.(1);
}
self.addEventListener("install", (e) => e.waitUntil((async () => {
  const c = await caches.open(CASA);
  await c.put(abs("./"), await fetch(abs("./"), { cache: "reload" }));
  if (await c.match(abs(PRONTO))) await baixa().catch(() => {}); // já tinha o jogo inteiro: continua tendo
})()));
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  const c = await caches.open(CASA), fica = new Set([...LISTA, "./", PRONTO].map(abs));
  for (const r of await c.keys()) if (!fica.has(r.url)) await c.delete(r);
  await self.clients.claim();
})()));
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || !u.href.startsWith(self.registration.scope) || r.headers.has("range")) return;
  if (u.pathname.includes("/teste/")) return; // o mundo de teste é outra página
  if (r.mode === "navigate" && u.pathname.includes("/convite")) return; // a página de convite não é o jogo: não pode ficar guardada no lugar dele
  if (r.mode === "navigate") {
    return e.respondWith((async () => {
      const c = await caches.open(CASA);
      try {
        const n = await fetch(r);
        if (n.ok) e.waitUntil(c.put(abs("./"), n.clone()));
        return n;
      } catch (x) {
        const g = await c.match(abs("./"));
        if (g) return g;
        throw x;
      }
    })());
  }
  if (!u.pathname.includes("/assets/") && !LISTA.some((p) => abs(p) === u.href)) return;
  e.respondWith((async () => {
    const c = await caches.open(CASA), g = await c.match(u.href);
    if (g) return g;
    const n = await fetch(r);
    if (n.status === 200) e.waitUntil(c.put(u.href, n.clone()));
    return n;
  })());
});
self.addEventListener("message", (e) => {
  if (e.data !== "baixa") return;
  const conta = async (k) => { for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage({ k }); };
  baixando ??= baixa(conta).catch(() => conta(-1)).finally(() => (baixando = null));
  e.waitUntil(baixando);
});

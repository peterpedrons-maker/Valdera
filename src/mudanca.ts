import { loadCharacter } from "@/sim/character";

// O JOGO MUDOU DE ENDEREÇO. O que fica salvo no navegador é preso ao endereço, então a página antiga leva a pessoa pra nova com o personagem junto, no
// pedaço do link depois do `#`, que nunca sai do aparelho. Se já houver alguém lá, fica quem está, e o que veio é guardado de lado.
// As chaves `valdera-…` continuam as mesmas nos dois lados.
export const CASA_NOVA = "https://jogaraurem.github.io/";
const ANTIGA = (l: { hostname: string; pathname: string }) => l.hostname === "peterpedrons-maker.github.io" && /^\/valdera(\/|$)/i.test(l.pathname);
const BONECO = "valdera-classico:personagem:v1", VAO = [BONECO, "valdera-classico:armazem:v1", "valdera-classico:social:v1", "valdera-classico:som:v1", "valdera-graficos", "valdera-janelas"]; // a entrada do online fica: senha se põe de novo
const VEIO = "valdera-mudanca", GUARDEI = "valdera-antes-da-mudanca", MAX = 3e6;
type Mala = Record<string, string>;
const le = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, poe = (k: string, v: string | null) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* navegador sem armazenamento */ } };
const b64 = (u: Uint8Array) => { let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const de64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const passa = async (u: Uint8Array, t: GenericTransformStream) => new Uint8Array(await new Response(new Blob([u as BlobPart]).stream().pipeThrough(t as unknown as TransformStream<Uint8Array, Uint8Array>)).arrayBuffer());
export async function fechaMala(m: Mala): Promise<string> { const u = new TextEncoder().encode(JSON.stringify(m)); return typeof CompressionStream === "undefined" ? "p" + b64(u) : "z" + b64(await passa(u, new CompressionStream("deflate"))); }
export async function abreMala(s: string): Promise<Mala | null> {
  try {
    if (s.length > MAX) return null;
    const u = de64(s.slice(1)), m = JSON.parse(new TextDecoder().decode(s[0] === "z" ? await passa(u, new DecompressionStream("deflate")) : u)) as Mala, o: Mala = {};
    for (const k of VAO) if (typeof m[k] === "string" && m[k].length < MAX) JSON.parse(m[k]), (o[k] = m[k]);
    return o;
  } catch { return null; }
}
const marca = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return `${s.length}-${h}`; };

function guarda(m: Mala) { for (const [k, v] of Object.entries(m)) poe(k, v); }
// roda antes de o jogo abrir. Devolve false quando a página está de saída pro endereço novo
export async function mudanca(): Promise<boolean> {
  if (ANTIGA(location)) {
    // sem internet, ou com a casa nova fora do ar, continua jogando aqui mesmo
    if (!(await fetch(CASA_NOVA + "manifest.webmanifest", { mode: "no-cors", cache: "no-store", signal: AbortSignal.timeout(6000) }).then(() => true, () => false))) return true;
    const m: Mala = {}; for (const k of VAO) { const v = le(k); if (v !== null) m[k] = v; }
    const resto = location.hash.slice(1), partes = [resto, m[BONECO] ? "mudanca=" + (await fechaMala(m)) : ""].filter(Boolean);
    location.replace(CASA_NOVA + (partes.length ? "#" + partes.join("&") : ""));
    return false;
  }
  const q = /(?:^#|&)mudanca=([\w-]+)/.exec(location.hash);
  if (!q) return true;
  const resto = location.hash.slice(1).split("&").filter((p) => !p.startsWith("mudanca=")).join("&");
  history.replaceState(null, "", location.pathname + location.search + (resto ? "#" + resto : ""));
  const m = await abreMala(q[1]), novo = m?.[BONECO];
  if (!m || !novo || le(VEIO) === marca(novo)) return true; // já veio antes: quem usa o atalho antigo não perde o que jogou aqui
  const era = le(BONECO), daqui = loadCharacter();
  poe(BONECO, novo); const deLa = loadCharacter(); poe(BONECO, era); // confere com a mesma régua do jogo antes de aceitar
  if (!deLa) return true;
  if (era === novo) return poe(VEIO, marca(novo)), true;
  if (daqui) return le(GUARDEI) === null && poe(GUARDEI, JSON.stringify(m)), poe(VEIO, marca(novo)), true;
  guarda(m), poe(VEIO, marca(novo));
  return location.reload(), false; // som e gráfico são lidos quando a página abre: abre de novo, já com os da pessoa
}

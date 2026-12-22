import * as THREE from "three";
import grassUrl from "../assets/tex/grass.jpg";
import dirtUrl from "../assets/tex/dirt.jpg";
import forestUrl from "../assets/tex/forest.jpg";
import mossUrl from "../assets/tex/moss.jpg";
import rockUrl from "../assets/tex/rock.jpg";
import barkUrl from "../assets/tex/bark.jpg";
import woodUrl from "../assets/tex/wood.jpg";
import plasterUrl from "../assets/tex/plaster.jpg";
import roofUrl from "../assets/tex/roof.jpg";

// Texturas de foto (ambientCG, CC0) usadas como "detalhe": cada uma é normalizada pela própria
// cor média (fica em volta de 50%), então ela traz a estrutura e a variação de cor da foto —
// folhinhas, pedrinhas, veios — mas quem manda na cor final continua sendo a pintura do jogo.
// Ficam numa textura-array 512×512; enquanto as imagens carregam, as camadas ficam neutras.

export const PHOTO = {
  grass: 0,
  dirt: 1,
  forest: 2,
  moss: 3,
  rock: 4,
  bark: 5,
  wood: 6,
  plaster: 7,
  roof: 8,
} as const;
const URLS = [grassUrl, dirtUrl, forestUrl, mossUrl, rockUrl, barkUrl, woodUrl, plasterUrl, roofUrl];
// quanto da cor própria da foto fica (0 = só claro/escuro, 1 = cor inteira da foto)
const CHROMA = [0.75, 0.7, 0.7, 0.8, 0.55, 0.5, 0.45, 0.3, 0.4];
const S = 512;

let tex: THREE.DataArrayTexture | null = null;

export function photoTexture(): THREE.DataArrayTexture {
  if (tex) return tex;
  const n = URLS.length;
  const data = new Uint8Array(S * S * 4 * n).fill(128);
  tex = new THREE.DataArrayTexture(data, S, S, n);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  const t = tex;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const ctx = cv.getContext("2d", { willReadFrequently: true })!;
  URLS.forEach((url, i) => {
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, S, S);
      const px = ctx.getImageData(0, 0, S, S).data;
      let mr = 0, mg = 0, mb = 0;
      for (let k = 0; k < px.length; k += 4) {
        mr += px[k];
        mg += px[k + 1];
        mb += px[k + 2];
      }
      const cnt = px.length / 4;
      mr /= cnt;
      mg /= cnt;
      mb /= cnt;
      const ml = (mr + mg + mb) / 3;
      const c = CHROMA[i];
      const off = i * S * S * 4;
      for (let k = 0; k < px.length; k += 4) {
        const l = (px[k] + px[k + 1] + px[k + 2]) / 3 / ml;
        const rr = l + (px[k] / mr - l) * c;
        const gg = l + (px[k + 1] / mg - l) * c;
        const bb = l + (px[k + 2] / mb - l) * c;
        t.image.data[off + k] = Math.min(255, rr * 128);
        t.image.data[off + k + 1] = Math.min(255, gg * 128);
        t.image.data[off + k + 2] = Math.min(255, bb * 128);
        t.image.data[off + k + 3] = 255;
      }
      t.needsUpdate = true;
    };
    img.src = url;
  });
  return tex;
}

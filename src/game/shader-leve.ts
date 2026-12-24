import * as THREE from "three";

// Contas de luz e sombra do three, com a mesma imagem e menos trabalho por pixel.
const C = THREE.ShaderChunk;
const troca = (k: "lights_fragment_begin" | "shadowmap_pars_fragment" | "gradientmap_pars_fragment", de: string | RegExp, por: string) => {
  const s = C[k].replace(de, () => por);
  if (s === C[k] && import.meta.env.DEV) console.warn("shader-leve: não achou o trecho em " + k);
  C[k] = s;
};

// luz de fogueira ou de golpe: o pixel fora do alcance nem começa a conta
{
  const s = C.lights_fragment_begin, a = s.indexOf("getPointLightInfo("), re = s.indexOf("RE_Direct(", a), fim = s.indexOf(";", re) + 1;
  if (a > 0 && re > a)
    C.lights_fragment_begin = s.slice(0, a) + "vec3 lpv = pointLight.position - geometryPosition;\n\t\tif ( dot( lpv, lpv ) < pointLight.distance * pointLight.distance ) {\n\t\t" + s.slice(a, fim) + "\n\t\t}" + s.slice(fim);
  C.lights_fragment_begin = C.lights_fragment_begin.replace("vec3 lpv = pointLight.position - geometryPosition;", "lpv = pointLight.position - geometryPosition;").replace("PointLight pointLight;", "PointLight pointLight;\n\tvec3 lpv;");
}
troca("gradientmap_pars_fragment", "texture2D( gradientMap, coord )", "textureLod( gradientMap, coord, 0.0 )");

// sombra: eram 17 leituras em todo pixel da tela. Se os 4 cantos concordam (tudo sol ou tudo sombra), acabou; as outras
// 13 ficam só pra borda da sombra, que é onde elas aparecem
{
  const linha = (x: string, y: string) => `texture2DCompare( shadowMap, shadowCoord.xy + vec2( ${x}, ${y} ), shadowCoord.z )`;
  const cantos = [["dx0", "dy0"], ["dx1", "dy0"], ["dx0", "dy1"], ["dx1", "dy1"]].map(([x, y]) => linha(x, y));
  const s = C.shadowmap_pars_fragment, a = s.indexOf("shadow = ("), b = s.indexOf("* ( 1.0 / 17.0 );", a);
  if (a > 0 && b > a) {
    let resto = s.slice(a, b);
    for (const c of cantos) resto = resto.replace(c, "0.0");
    C.shadowmap_pars_fragment = s.slice(0, a) + `float cantos = ${cantos.join(" + ")};
			if ( cantos < 0.5 ) shadow = 0.0;
			else if ( cantos > 3.5 ) shadow = 1.0;
			else ` + resto.replace("shadow = (", "shadow = ( cantos +") + s.slice(b);
  } else if (import.meta.env.DEV) console.warn("shader-leve: não achou a sombra PCF");
}

// O visual de anime: duas faixas de luz, sombra azulada, brilho no cabelo e contorno escuro. Vale para a prévia e para as fases em 3D.
import * as T from 'three';
import { GLTFLoader } from './lib/GLTFLoader.js';
// cor na luz, cor na sombra, grossura do contorno
const CORES = { branco: ['#fffdfb', '#b9bfdd', 1], branco2: ['#ffffff', '#a9b0d2', .8], vermelho: ['#c4202c', '#76122a', .8], vermelho2: ['#a5182a', '#5e0e24', .7], fita: ['#e0283a', '#8a1230', .7], escuro: ['#3a2430', '#1c1018', .6], pele: ['#ffe3d2', '#e3a192', .6], rosto: ['#ffffff', '#dfaaa6', .7], cabelo: ['#2b2436', '#110d1b', .8], ouro: ['#f0c060', '#94602a', .5], lamina: ['#e2f4ff', '#58b0ff', .5] };
export const relogio = { value: 0 }, vento = { value: 1 };
export const corrida = { value: 0 }, passada = { value: 0 };   // 0 parada a 1 correndo; e em que ponto do passo ela está
const MEXE = `uniform float t, vento, solto, saia, corrida, passada; vec3 mexe(vec3 p){
  if (solto > .5) { float k = smoothstep(1.46, .60, p.y), f = p.x * 5. + p.y * 3.2; p.x += k * vento * (.030 * sin(t * 1.5 + f) + .010 * sin(t * 3.7 + f * 2.)) * (1. + corrida); p.z += k * vento * (-.030 + .022 * sin(t * 1.2 + p.y * 4.)); p.z -= k * corrida * (.50 + .07 * sin(t * 9. + p.y * 7. + p.x * 4.)); p.y += k * k * corrida * (.30 + .05 * sin(t * 8. + p.x * 9.)); }
  if (saia > .5) { float k = smoothstep(.92, .05, p.y), l = smoothstep(-.09, .09, p.x) * 2. - 1.; p.z += k * corrida * (.27 * sin(passada) * l * (p.z > 0. ? 1. : .5) - .11 + .025 * sin(t * 11. + p.x * 14.)); p.y += k * corrida * (.05 + .05 * max(0., sin(passada) * l)); p.x *= 1. + .16 * k * corrida; }
  return p; }`;
const VS = `#include <skinning_pars_vertex>
${MEXE} varying vec3 vN, vP; varying vec2 vU; uniform float borda; void main(){ vU = uv; vec3 transformed = mexe(position), objectNormal = normal;
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
vN = normalize(normalMatrix * objectNormal); vec4 m = modelViewMatrix * vec4(transformed, 1.); vP = m.xyz; m.xyz += vN * borda * clamp(-m.z, .4, 14.); gl_Position = projectionMatrix * m; }`;
const FS = `varying vec3 vN, vP; varying vec2 vU; uniform vec3 luz, sombra, sol; uniform sampler2D mapa; uniform float temMapa, cabelo, lamina; void main(){
  vec3 n = normalize(vN), v = normalize(-vP); if (!gl_FrontFacing) n = -n; vec3 l = normalize((viewMatrix * vec4(sol, 0.)).xyz); float d = dot(n, l) * .5 + .5, k = smoothstep(.44, .47, d); vec3 base = temMapa > .5 ? texture2D(mapa, vU).rgb : vec3(1.);
  if (temMapa > .5) k = smoothstep(.20, .26, d); if (cabelo > .5 && !gl_FrontFacing) k = 0.; vec3 c = mix(base * sombra, base * luz, k); if (temMapa < .5 && cabelo < .5) c = mix(c, mix(base * sombra, base * luz, .72), k * (1. - smoothstep(.66, .70, d))); float r = pow(1. - max(0., dot(n, v)), 3.); c += r * vec3(.30, .34, .52) * (.25 + .55 * k) * (cabelo > .5 ? (gl_FrontFacing ? .28 : 0.) : .30);
  if (cabelo > .5) { vec3 h = normalize(l * .4 + v + vec3(0., .55, 0.)); float s = dot(n, h); c += smoothstep(.955, .975, s) * vec3(.42, .36, .56) * .7; }
  if (lamina > .5) c = mix(c, vec3(.35, .72, 1.), .35) + r * vec3(.2, .5, 1.);
  gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n
}`;
const sol = new T.Vector3(-.72, .62, .55).normalize();
export function veste(cena, mapa) {
  const novos = []; cena.traverse(o => { if (!o.isMesh) return; const m = o.material.name.split('.')[0], [a, b, g] = CORES[m], cor = x => new T.Color(x), u = { t: relogio, vento, corrida, passada, solto: { value: o.name.startsWith('solto') ? 1 : 0 }, saia: { value: o.name.startsWith('saia') ? 1 : 0 }, borda: { value: 0 }, luz: { value: cor(a) }, sombra: { value: cor(b) }, sol: { value: sol }, mapa: { value: mapa }, temMapa: { value: m === 'rosto' ? 1 : 0 }, cabelo: { value: m === 'cabelo' ? 1 : 0 }, lamina: { value: m === 'lamina' ? 1 : 0 } };
    o.material = new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, side: T.DoubleSide }); o.frustumCulled = false;
    const c = new (o.isSkinnedMesh ? T.SkinnedMesh : T.Mesh)(o.geometry, new T.ShaderMaterial({ uniforms: { ...u, borda: { value: .0011 * g } }, vertexShader: VS, fragmentShader: `void main(){ gl_FragColor = vec4(${m === 'pele' || m === 'rosto' ? '.30,.09,.09' : m === 'cabelo' ? '.012,.008,.025' : '.07,.03,.07'}, 1.);\n#include <colorspace_fragment>\n }`, side: T.BackSide })); if (o.isSkinnedMesh) c.bind(o.skeleton, o.bindMatrix); c.frustumCulled = false; novos.push([o, c]); });
  for (const [o, c] of novos) o.add(c); return cena;
}
export async function carregaAya(base = '') { const [g, mapa] = await Promise.all([new GLTFLoader().loadAsync(base + 'aya.glb'), new T.TextureLoader().loadAsync(base + 'rosto.svg')]); mapa.colorSpace = T.SRGBColorSpace; mapa.flipY = false; mapa.anisotropy = 8; return veste(g.scene, mapa); }

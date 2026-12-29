// O corpo da Aya em movimento: parada, correndo e cortando. Gira os ossos que vieram do Blender.
import * as T from 'three'; import { corrida, passada } from './desenho.js';
const q = new T.Quaternion(), qi = new T.Quaternion(), alvo = new T.Quaternion(), e = new T.Euler(), suave = x => x * x * (3 - 2 * x), mistura = (a, b, k) => a + (b - a) * k;
export function corpo(cena) {
  const O = {}; cena.updateMatrixWorld(true); const raiz = cena.getWorldQuaternion(new T.Quaternion()).invert();
  cena.traverse(o => { if (o.isBone) O[o.name] = { o, r: o.quaternion.clone(), p: o.position.clone(), pai: raiz.clone().multiply(o.parent.getWorldQuaternion(new T.Quaternion())) }; });
  // gira o osso nos eixos do corpo: x = para trás ou para a frente, y = para os lados, z = inclina
  const gira = (n, x, y, z, ordem = 'YXZ') => { const b = O[n]; q.setFromEuler(e.set(x, y, z, ordem)); qi.copy(b.pai).invert(); b.o.quaternion.copy(qi.multiply(q).multiply(alvo.copy(b.pai)).multiply(b.r)); };
  let c = 0, fase = 0, golpe = 1, lado = 1, dor = 0;
  return {
    corta(l) { golpe = 0; lado = l; }, apanha() { dor = 1; }, get golpe() { return golpe; }, get lado() { return lado; },
    passo(dt, anda, t) {
      c += (anda - c) * Math.min(1, dt * 9); fase += dt * mistura(2, 11.5, c); golpe = Math.min(1, golpe + dt / .40); dor = Math.max(0, dor - dt * 3); corrida.value = c; passada.value = fase; const s = Math.sin(fase), resp = Math.sin(t * 1.7) * (1 - c);
      // o corte: puxa rápido, passa e volta. g vai de -1 (braço para trás) a 1 (passou)
      const k = golpe < 1 ? suave(Math.min(1, golpe / .14)) * (1 - suave(Math.max(0, (golpe - .62) / .38))) : 0, g = (suave(Math.min(1, golpe / .48)) * 2 - 1) * lado;
      gira('quadril', c * .10, k * g * .22, s * c * .03); O.quadril.o.position.copy(O.quadril.p); O.quadril.o.position.y += c * (Math.abs(Math.cos(fase)) * .055 - .03);
      gira('coluna', c * .22 + resp * .008 - dor * .35, s * c * .10 * (1 - k) + k * g * .55, 0); gira('cabeca', -c * .24 + dor * .2 + resp * .01, -s * c * .06 - k * g * .45, 0);
      gira('bracoD', mistura(c * (.80 - s * .10) + resp * .015, -.78, k), mistura(-c * .10, g * 1.15 + .15, k), mistura(-c * .16, 0, k)); gira('anteD', mistura(c * .55, -.05, k), k * g * .25, 0); gira('maoD', mistura(c * .25, .10, k), k * g * .35, 0);
      gira('bracoE', mistura(c * (.85 + s * .10) - resp * .015, .55, k), 0, mistura(c * .16, .25, k)); gira('anteE', mistura(c * .60, .1, k), 0, 0); gira('maoE', c * .2, 0, 0);
      gira('peE', -s * c * .50 + c * .10, 0, 0); gira('peD', s * c * .50 + c * .10, 0, 0);
    },
  };
}

// A fase bônus da Aya, aberta por cima do jogo principal (src/main.js). Fechar devolve tudo como estava.
import * as T from 'three'; import { carregaAya, relogio } from './desenho.js'; import { corpo as fazCorpo } from './mexer.js'; import { fazPartida } from './partida.js';
export async function abreFase(raiz, sair) {
  const tela = document.createElement('canvas'), r = new T.WebGLRenderer({ canvas: tela, antialias: true }), base = new URL('.', import.meta.url).href; let p = null;
  let foi = false; const some = () => { if (foi) return; foi = true; r.setAnimationLoop(null); p?.some(); r.dispose(); r.forceContextLoss(); };
  try { const aya = await carregaAya(base); p = await fazPartida({ raiz, r, aya, corpo: fazCorpo(aya), base, sair: () => { some(); sair(); } }); } catch (e) { some(); throw e; }
  return { jogo: p.jogo, some, comeca() { raiz.prepend(tela); p.comeca(); r.setAnimationLoop(ms => { relogio.value = ms / 1000; p.quadro(ms, window.__robo3d); }); } };
}

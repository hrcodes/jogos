// Worker do hrogamesx.com.br: serve os arquivos do site, atende o robô do Instagram e roda as coletas diárias.
import { CAMINHO, criarRobo } from './robo/robo.js';
import { rodarColetas } from './coletas/agenda.js';

export default {
  async fetch(request, env, ctx) {
    const u = new URL(request.url);
    if (u.pathname === CAMINHO) return criarRobo(env).atender(request, ctx);
    return env.ASSETS.fetch(request);
  },
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(
      rodarColetas(env, new Date(controller.scheduledTime))
        .then((r) => r.feito && console.log('[coletas]', JSON.stringify(r)))
        .catch((e) => console.error('[coletas] falhou:', e.message)),
    );
  },
};

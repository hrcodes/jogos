// Worker do site hrogamesx.com.br. Os arquivos do site saem direto dos assets;
// só o que não é arquivo chega aqui: a rota do robô do Instagram e, no resto, os assets (404 do site).
import { CAMINHO, criarRobo } from './robo/robo.js';

export default {
  async fetch(request, env, ctx) {
    const u = new URL(request.url);
    if (u.pathname === CAMINHO) return criarRobo(env).atender(request, ctx);
    return env.ASSETS.fetch(request);
  },
};

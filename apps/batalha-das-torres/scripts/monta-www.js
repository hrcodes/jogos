/* Monta a pasta www/ do app a partir do jogo do site (../../batalha-das-torres), sem mexer nele:
   - tira o Umami (o app não manda dados para fora; a ficha "Segurança dos dados" fica simples)
   - tira o convite do site (link para encomendar jogo pelo WhatsApp)
   - põe loja.js (mundo 1 grátis + compra única) e nativo.js (botão voltar) antes do main.js
   Rodar: npm run web  (ou npm run sync, que já copia para o projeto Android) */
const fs = require('node:fs');
const path = require('node:path');

const app = path.join(__dirname, '..');
const jogo = path.join(app, '..', '..', 'batalha-das-torres');
const www = path.join(app, 'www');

function adapta(html) {
  let h = html.replace(/<script[^>]*cloud\.umami\.is[^>]*><\/script>\s*/g, '');
  h = h.replace(/<script src="\.\.\/comum\/convite\.js[^"]*"><\/script>\s*/g, '');
  h = h.replace(/<meta property="og:[^>]*>\s*|<meta name="twitter:[^>]*>\s*|<!-- cartão do link[^>]*-->\s*/g, '');
  const main = h.search(/<script src="src\/main\.js/);
  if (main < 0) throw new Error('main.js não encontrado no index.html do jogo');
  h = h.slice(0, main) + '<script src="loja.js"></script>\n<script src="nativo.js"></script>\n' + h.slice(main);
  if (/https?:\/\//.test(h.replace(/<meta[^>]*>/g, ''))) throw new Error('sobrou endereço externo no index.html do app');
  return h;
}

function monta() {
  fs.rmSync(www, { recursive: true, force: true });
  fs.mkdirSync(www, { recursive: true });
  fs.cpSync(path.join(jogo, 'src'), path.join(www, 'src'), { recursive: true });
  fs.cpSync(path.join(jogo, 'lib'), path.join(www, 'lib'), { recursive: true });
  fs.copyFileSync(path.join(app, 'loja.js'), path.join(www, 'loja.js'));
  fs.copyFileSync(path.join(app, 'nativo.js'), path.join(www, 'nativo.js'));
  fs.writeFileSync(path.join(www, 'index.html'), adapta(fs.readFileSync(path.join(jogo, 'index.html'), 'utf8')));
}

if (require.main === module) { monta(); console.log('www/ pronto'); }
module.exports = { adapta, monta };

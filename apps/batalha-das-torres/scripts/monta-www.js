/* Monta a pasta www/ do app a partir do jogo do site (../../batalha-das-torres), sem mexer nele:
   - tira o Umami (o app não manda dados para fora; a ficha "Segurança dos dados" fica simples)
   - tira o convite do site (link para encomendar jogo pelo WhatsApp)
   - tira o que é só do site: instalar como app (PWA), loja do site e a biblioteca do Supabase; usa o logica.js completo
   - põe edicao.js (qual edição é), loja.js (fases grátis + compra única), atualiza.js (atualização obrigatória
     da edição de teste) e nativo.js (botão voltar) antes do main.js
   Edições: loja (padrão: 11 fases grátis e compra única) e teste (até a fase 90, sem compra, trava se houver
   versão nova na Play Store). Rodar: npm run web (ou EDICAO=teste npm run web; npm run sync copia para o Android) */
const fs = require('node:fs');
const path = require('node:path');

const app = path.join(__dirname, '..');
const jogo = path.join(app, '..', '..', 'batalha-das-torres');
const www = path.join(app, 'www');
// a versão do app vem daqui (o build.gradle lê do edicao.js copiado): edição e versionCode nunca se desencontram.
// O teste tem versionCode menor que o da loja, para a Play oferecer a atualização a quem está no teste.
const EDICOES = {
  loja: { nome: 'loja', versaoCodigo: 6, versaoNome: '1.3.0' },
  teste: { nome: 'teste', ateFase: 90, exigeAtualizacao: true, versaoCodigo: 5, versaoNome: '1.2.0-teste' },
};

function adapta(html) {
  let h = html.replace(/<script[^>]*cloud\.umami\.is[^>]*><\/script>\s*/g, '');
  h = h.replace(/<script src="\.\.\/comum\/convite\.js[^"]*"><\/script>\s*/g, '');
  // coisas só do site: instalar como app (PWA), códigos e loja do site (no app quem cobra é a Play); o botão de tela cheia é do navegador
  h = h.replace(/<script src="(?:\.\.\/comum\/(?:instalar|devolucao|marca|tela-cheia)\.js|lib\/supabase-[^"]*|src\/loja-site\.js)[^"]*"[^>]*><\/script>\s*/g, '');
  // o site carrega só as fases grátis (logica-site.js); o app leva o jogo inteiro e roda sem internet
  h = h.replace(/<script src="src\/logica-site\.js[^"]*"><\/script>/, '<script src="src/logica.js"></script>');
  h = h.replace(/<link rel="(?:manifest|apple-touch-icon)"[^>]*>\s*|<meta name="(?:apple-mobile-web-app-[\w-]+|mobile-web-app-capable)"[^>]*>\s*|<!-- app \(PWA\)[^>]*-->\s*/g, '');
  h = h.replace(/<meta property="og:[^>]*>\s*|<meta name="twitter:[^>]*>\s*|<!-- cartão do link[^>]*-->\s*/g, '');
  const main = h.search(/<script src="src\/main\.js/);
  if (main < 0) throw new Error('main.js não encontrado no index.html do jogo');
  h = h.slice(0, main) + '<script src="edicao.js"></script>\n<script src="loja.js"></script>\n<script src="atualiza.js"></script>\n<script src="nativo.js"></script>\n' + h.slice(main);
  if (/https?:\/\//.test(h.replace(/<meta[^>]*>/g, ''))) throw new Error('sobrou endereço externo no index.html do app');
  return h;
}

function monta(edicao = process.env.EDICAO || 'loja') {
  const E = EDICOES[edicao];
  if (!E) throw new Error(`edição desconhecida: ${edicao} (use ${Object.keys(EDICOES).join(' ou ')})`);
  fs.rmSync(www, { recursive: true, force: true });
  fs.mkdirSync(www, { recursive: true });
  fs.cpSync(path.join(jogo, 'src'), path.join(www, 'src'), { recursive: true });
  fs.cpSync(path.join(jogo, 'lib'), path.join(www, 'lib'), { recursive: true });
  fs.copyFileSync(path.join(app, 'loja.js'), path.join(www, 'loja.js'));
  fs.copyFileSync(path.join(app, 'nativo.js'), path.join(www, 'nativo.js'));
  fs.copyFileSync(path.join(app, 'atualiza.js'), path.join(www, 'atualiza.js'));
  fs.writeFileSync(path.join(www, 'edicao.js'), `window.EDICAO = ${JSON.stringify(E)};\n`);
  fs.writeFileSync(path.join(www, 'index.html'), adapta(fs.readFileSync(path.join(jogo, 'index.html'), 'utf8')));
}

if (require.main === module) { monta(); console.log(`www/ pronto (edição ${process.env.EDICAO || 'loja'})`); }
module.exports = { adapta, monta, EDICOES };

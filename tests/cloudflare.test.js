// A cópia do site que vai para a Cloudflare.  Rodar: node --test tests/cloudflare.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const raiz = path.join(__dirname, '..');
const carrega = () => import('../ferramentas/monta-cloudflare.mjs');

test('cloudflare: nada interno, secreto ou com as fases pagas vai junto', async () => {
  const { lista, vai } = await carrega(), l = lista();
  for (const f of ['.env', '.gitignore', 'CNAME', 'servidor/supabase/functions/pagamento-aviso/index.ts', 'docs/decisoes.md', 'tests/pagina.test.js',
    'batalha-das-torres/src/logica.js', 'barquinho-3d/src/logica.js', 'batalha-das-torres/apk/batalha-das-torres-1.3.0.apk', 'torre/README.md']) assert.equal(vai(f), false, f);
  assert.ok(!l.some(f => /\.(apk|sql|ts|md|mjs)$/.test(f)));
  for (const f of ['index.html', 'sw.js', 'torre/index.html', 'batalha-das-torres/src/logica-site.js', 'ataque-dos-monstros/src/logica.js', 'cobra/index.html']) assert.ok(l.includes(f), f);
});

test('cloudflare: tudo o que as páginas e o sw.js pedem está na cópia', async () => {
  const { lista } = await carrega(), l = new Set(lista());
  const tem = (f, de) => assert.ok(l.has(f) || l.has(path.posix.join(f, 'index.html')), `${de} pede ${f}`);
  let vistos = 0;
  for (const pag of [...l].filter(f => f.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(raiz, pag), 'utf8').replace(/<script(?![^>]*\ssrc=)[^>]*>[\s\S]*?<\/script>/g, '');
    for (const [, u] of html.matchAll(/\s(?:src|href|poster)="([^"#?]+)[^"]*"/g)) {
      if (/^([a-z]+:|\/\/)/i.test(u)) continue;
      tem(path.posix.normalize(path.posix.join(path.posix.dirname(pag), u)).replace(/\/$/, '').replace(/^\.$/, 'index.html'), pag); vistos++;
    }
  }
  assert.ok(vistos > 80, `só ${vistos} endereços conferidos`);
  for (const [, dir] of fs.readFileSync(path.join(raiz, 'index.html'), 'utf8').matchAll(/data-video="([^"]+)"/g))
    for (const v of ['propaganda.mp4', 'propaganda-16x9.mp4', 'capa-9x16.jpg', 'capa-16x9.jpg']) tem(dir + v, 'vitrine');
  const instala = fs.readFileSync(path.join(raiz, 'sw.js'), 'utf8').match(/const INSTALA = (\[[\s\S]*?\n\]);/)[1];
  for (const u of Function(`return ${instala}`)()) tem(u === './' ? 'index.html' : u.replace(/\/$/, ''), 'sw.js');
});

/* Service worker da HRO Games X (escopo: todo o site /jogos/). Deixa o site e os jogos instaláveis e jogáveis sem internet.
   Estratégia: rede primeiro (o site no ar sempre vence, então mudança publicada chega na hora); sem rede ou com rede
   lenta, usa o que já foi guardado. Cada arquivo do site que o navegador pede fica guardado (menos vídeos, APKs as Lendárias da Cobra e os chefões do Ninja, que
   são grandes). Endereços de fora (fontes do Google, Umami) passam direto, sem guardar.
   Mudou a lista do INSTALA? Aumente a VERSAO. */
const VERSAO = 'hro-v19-compartilhar';
const LIMITE = 4000;                       // ms esperando a rede numa página antes de usar a cópia guardada
const INSTALA = [                          // guardados ao instalar, para o Batalha das Torres abrir sem internet
  './', 'manifest.webmanifest', 'img/app/hro-192.png', 'comum/instalar.js', 'comum/compartilhar.js', 'comum/convite.js', 'comum/marca.js', 'comum/tela-cheia.js', 'comum/devolucao.js', 'comum/nuvem.js',
  'batalha-das-torres/', 'batalha-das-torres/manifest.webmanifest', 'batalha-das-torres/icone-192.png',
  'batalha-das-torres/lib/three-0.170.0.min.js', 'batalha-das-torres/lib/supabase-2.121.0.min.js',
  ...['logica-site', 'biomas', 'tutorial', 'final', 'abertura', 'loja-site', 'main'].map(n => `batalha-das-torres/src/${n}.js`),
];
const guardavel = url => url.origin === self.location.origin && !/\.(mp4|apk|aab|zip|patch|bundle|bin)$/i.test(url.pathname) && !url.pathname.includes('/ninja-das-sombras/chefes/');

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => Promise.all(INSTALA.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function daRede(req, pagina) {
  const cache = await caches.open(VERSAO);
  // página é guardada sem o que vem depois do "?": a volta do pagamento traz o e-mail ali
  const rede = fetch(req).then(r => { if (r.ok && r.type === 'basic') cache.put(pagina ? req.url.split('?')[0] : req, r.clone()); return r; });
  const guardado = () => cache.match(req).then(r => r || cache.match(req, { ignoreSearch: true }));
  if (!pagina) return rede.catch(async () => (await guardado()) || Response.error());
  // página: se a rede demorar, mostra a cópia guardada (a rede segue e atualiza a cópia para a próxima vez)
  const espera = new Promise(ok => setTimeout(ok, LIMITE)).then(guardado);
  try { return await Promise.race([rede, espera.then(r => r || rede)]); }
  catch (e) { return (await guardado()) || Response.error(); }
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!guardavel(url)) return;
  e.respondWith(daRede(req, req.mode === 'navigate'));
});

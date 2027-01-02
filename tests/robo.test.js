// Robô do Instagram no Worker da Cloudflare.  Rodar: node --test tests/robo.test.js
const test = require('node:test');
const assert = require('node:assert');
const robo = () => import('../servidor/robo/robo.js');

test('robô: cada palavra manda o seu jogo, inteira e sem acento', async () => {
  const { jogoDoTexto } = await robo();
  const id = (t) => jogoDoTexto(t)?.id ?? null;
  assert.equal(id('Quero JOGAR!'), 'batalha');
  assert.equal(id('jogaram muito'), null);
  assert.equal(id('KRAKEN'), 'barquinho');
  assert.equal(id('monstro'), 'monstros');
  assert.equal(id('cobrinha 🐍'), 'cobra');
  assert.equal(id('Capivara'), 'capivara');
  assert.equal(id('NINJA'), 'ninja');
  assert.equal(id('torre'), 'torre');
  assert.equal(id('conta'), 'conta');
  assert.equal(id('kraken e jogar'), 'barquinho');   // a palavra própria vence a geral
});

test('robô: JOGAR num post segue o jogo da legenda', async () => {
  const { jogoDaLegenda } = await robo();
  assert.equal(jogoDaLegenda('Só 1% chega no Kraken 🐙')?.id, 'barquinho');
  assert.equal(jogoDaLegenda('Quantos andares você aguenta? Comenta TORRE')?.id, 'torre');
  assert.equal(jogoDaLegenda('Jogo de estratégia sem anúncio'), null);
});

test('robô: assinatura da Meta', async () => {
  const { assinaturaValida } = await robo();
  const corpo = new TextEncoder().encode('{"a":1}');
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode('segredo'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = [...new Uint8Array(await crypto.subtle.sign('HMAC', k, corpo))].map((b) => b.toString(16).padStart(2, '0')).join('');
  assert.equal(await assinaturaValida(corpo, `sha256=${sig}`, 'segredo'), true);
  assert.equal(await assinaturaValida(corpo, `sha256=${sig}`, 'outro'), false);
  assert.equal(await assinaturaValida(corpo, undefined, 'segredo'), false);
});

test('robô: comentário com CAPIVARA manda direct e responde uma vez só', async () => {
  const { criarRobo } = await robo();
  const chamadas = [], vistos = new Set(), marcas = [];
  const buscar = async (url, init) => { chamadas.push([url, JSON.parse(init?.body || '{}')]); return new Response('{}', { status: 200 }); };
  const registro = { primeiraVez: async (d) => (vistos.has(d.id) ? false : (vistos.add(d.id), true)), marcar: async (id, c) => marcas.push([id, c]) };
  const env = { IG_TOKEN: 't', IG_CONTA_ID: '17841', IG_APP_SECRET: 's', IG_VERIFY_TOKEN: 'v', SUPABASE_URL: 'https://x.supabase.co', SUPABASE_KEY: 'k' };
  const r = criarRobo(env, { buscar, registro });
  const ev = { object: 'instagram', entry: [{ id: '17841', changes: [{ field: 'comments', value: { id: '99', text: 'CAPIVARA!', from: { id: '5', username: 'fulano' }, media: { id: 'm1' } } }] }] };
  await r.processar(ev);
  await r.processar(ev);   // a Meta reenviou: não responde de novo
  assert.equal(chamadas.length, 2);
  assert.match(chamadas[0][0], /graph\.facebook\.com\/v22\.0\/17841\/messages$/);
  assert.match(JSON.stringify(chamadas[0][1]), /capivara-street/);
  assert.match(chamadas[1][0], /\/99\/replies$/);
  assert.deepEqual(marcas, [['c:99', { direct: true, resposta: true, erro: null }]]);
});

test('robô: verificação do webhook e assinatura errada', async () => {
  const { criarRobo } = await robo();
  const env = { IG_TOKEN: 't', IG_APP_SECRET: 's', IG_VERIFY_TOKEN: 'v', SUPABASE_URL: 'https://x', SUPABASE_KEY: 'k' };
  const r = criarRobo(env, { registro: {} });
  const ok = await r.atender(new Request('https://hrogamesx.com.br/robo/instagram?hub.mode=subscribe&hub.verify_token=v&hub.challenge=123'), {});
  assert.equal(await ok.text(), '123');
  const nao = await r.atender(new Request('https://hrogamesx.com.br/robo/instagram?hub.mode=subscribe&hub.verify_token=x&hub.challenge=123'), {});
  assert.equal(nao.status, 403);
  const post = await r.atender(new Request('https://hrogamesx.com.br/robo/instagram', { method: 'POST', body: '{}', headers: { 'x-hub-signature-256': 'sha256=00' } }), { waitUntil() {} });
  assert.equal(post.status, 403);
});

test('robô: aceita os nomes do Supabase do painel antigo', async () => {
  const { supabaseDe } = await robo();
  assert.deepEqual(supabaseDe({ SUPABASE_HRO_URL: 'https://a', SUPABASE_HRO_KEY: 'k1', SUPABASE_KEY: 'k2' }), { url: 'https://a', chave: 'k1' });
  assert.deepEqual(supabaseDe({ SUPABASE_URL: 'https://b', SUPABASE_KEY: 'k2' }), { url: 'https://b', chave: 'k2' });
});

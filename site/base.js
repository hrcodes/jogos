// HRO Games X, página inicial: dados dos jogos, a janela do jogo (vídeo, fotos, o que é, Jogar) e a do jogo personalizado
const WPP = 'https://wa.me/5515991641573?text=Oi%20Helder!%20Tenho%20interesse%20no%20meu%20jogo%20personalizado';

const JOGOS = [
  { id: 'ninja-das-sombras', nome: 'Ninja das Sombras', tipo: 'pago', novo: true, cor: '#ff6b57',
    frase: 'Um contra milhares. Salve Aya!',
    sobre: 'Sobreviva a milhares de inimigos e salve Aya, a irmã de Ren.',
    fatos: ['Um contra milhares', 'Ação sem parar', 'Comece grátis'] },
  { id: 'ataque-dos-monstros', nome: 'Ataque dos Monstros', tipo: 'pago', cor: '#9b7bff',
    frase: 'Proteja a criança dos monstros do quarto.',
    sobre: 'Os brinquedos protegem o sono da criança contra os monstros do quarto.',
    fatos: ['30 fases', 'Um chefão no fim', 'Comece grátis'] },
  { id: 'batalha-das-torres', nome: 'Batalha das Torres', tipo: 'pago', cor: '#4fd1ff',
    frase: 'Ligue seus castelos e conquiste a ilha.',
    sobre: 'Estratégia rápida: ligue seus castelos, mande tropas e vença as outras cores.',
    fatos: ['100 fases', '10 mundos', 'Comece grátis'] },
  { id: 'barquinho-3d', nome: 'Barquinho 3D', tipo: 'pago', cor: '#3be27a',
    frase: 'Atravesse 7 mares e derrote o Kraken.',
    sobre: 'Ajude o capitão pato a driblar os piratas. No último mar, o Kraken espera.',
    fatos: ['7 mares', 'Chefão Kraken', 'Comece grátis'] },
  { id: 'conta-relampago', nome: 'Conta Relâmpago', tipo: 'gratis', novo: true, cor: '#3be27a',
    frase: 'Certa ou errada? Responda antes do tempo acabar.',
    sobre: 'Um jogo rápido de contas: bata o olho, decida se está certa e corra contra o relógio.',
    fatos: ['Tabuada e contas', 'Contra o tempo', '100% grátis'] },
  { id: 'capivara-street', nome: 'Capivara Street', tipo: 'gratis', cor: '#ffd166',
    frase: 'Leve a capivara de volta para a família.',
    sobre: 'Atravesse ruas, rios e trilhos com a capivara mais calma do mundo.',
    fatos: ['1000 fases', 'Trem, rio e jacaré', '100% grátis'] },
  { id: 'cobra', nome: 'Cobra', tipo: 'gratis', cor: '#ff6b57',
    frase: 'A cobrinha de sempre, de um jeito novo.',
    sobre: 'O clássico da cobrinha com mundos novos e cobras lendárias para desbloquear.',
    fatos: ['Cobras lendárias', 'Vários mundos', '100% grátis'] },
  { id: 'torre', nome: 'Torre', tipo: 'gratis', cor: '#ffd166',
    frase: 'Quantos andares você aguenta?',
    sobre: 'Solte cada andar na hora certa. Errou a mira, a torre afina.',
    fatos: ['Um toque só', 'Bata o recorde', '100% grátis'] },
  { id: 'julia-naruta', nome: 'Julia-Naruta', tipo: 'pers', cor: '#ff9f43',
    frase: 'Resgate os amigos da Julia.',
    sobre: 'A Julia virou heroína do próprio jogo: os amigos dela viraram ninjas malvados e ela vai salvá-los.',
    fatos: ['Jogo personalizado', 'Personagem de verdade', 'Grátis para jogar'] },
  { id: 'piscina-do-douglinhas', nome: 'Piscina do Douglinhas', tipo: 'pers', cor: '#4fd1ff',
    frase: 'Derrote o bug e vá para a piscina.',
    sobre: 'Um tech lead de verdade virou personagem: derrote o bug em produção e, enfim, descanse.',
    fatos: ['Jogo personalizado', 'Personagem de verdade', 'Grátis para jogar'] },
];

const TIPO = { pago: 'Comece grátis', gratis: '100% grátis', pers: 'Com a sua cara' };
const PRECO = { pago: 'Primeiras fases grátis. Jogo completo por R$ 4,90.', gratis: 'Grátis, sem cadastro e sem anúncios.', pers: 'Quer o seu? A partir de R$ 79,90.' };

// vídeos do site, todos com som: img/site/<jogo>-g.mp4 (em pé) e <jogo>.mp4 (deitado), com as capas .jpg

// prints de cada jogo, em HD: img/site/fotos/<jogo>/01.jpg em diante
const FOTOS = { 'ninja-das-sombras': 11, 'ataque-dos-monstros': 11, 'batalha-das-torres': 11, 'barquinho-3d': 11, 'conta-relampago': 11, 'capivara-street': 10, cobra: 10, torre: 10, 'julia-naruta': 11, 'piscina-do-douglinhas': 11 };
const foto = (id, k) => `img/site/fotos/${id}/${String(k + 1).padStart(2, '0')}.jpg`;
const m = (id, s = '') => `img/site/${id}${s}`;
const url = j => j.id + '/';
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

// toca só os vídeos que estão na tela (poupa bateria e dados no celular)
function tocarVisiveis(raiz = document) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting && !calmo) v.play().catch(() => {}); else v.pause();
  }), { threshold: .35 });
  raiz.querySelectorAll('video[data-auto]').forEach(v => io.observe(v));
  return io;
}

// janela do jogo
const janela = document.createElement('dialog');
janela.className = 'janela';
janela.innerHTML = `
  <div class="j-caixa">
    <button class="j-fechar" type="button" aria-label="Fechar">✕</button>
    <div class="j-video"><video playsinline loop preload="none"></video>
      <button class="j-som" type="button">Ligar o som</button></div>
    <div class="j-texto">
      <span class="j-tag"></span>
      <h2 class="j-nome"></h2>
      <p class="j-sobre"></p>
      <ul class="j-fatos"></ul>
      <div class="j-fotos" tabindex="0" aria-label="Fotos do jogo"></div>
      <p class="j-preco"></p>
    </div>
    <div class="j-acao"><a class="j-jogar">Jogar agora</a></div>
  </div>`;
document.body.append(janela);
const jv = janela.querySelector('video'), som = janela.querySelector('.j-som');

function abrir(id) {
  const j = JOGOS.find(x => x.id === id);
  if (!j) return;
  janela.style.setProperty('--cor', j.cor);
  janela.dataset.tipo = j.tipo;
  jv.src = m(j.id, '-g.mp4'); jv.poster = m(j.id, '-p.jpg'); jv.muted = true;
  som.textContent = 'Ligar o som'; som.hidden = false;
  janela.querySelector('.j-tag').textContent = TIPO[j.tipo];
  janela.querySelector('.j-nome').textContent = j.nome;
  janela.querySelector('.j-sobre').textContent = j.sobre;
  janela.querySelector('.j-fatos').innerHTML = j.fatos.slice(0, 2).map(f => `<li>${f}</li>`).join('');
  janela.querySelector('.j-fotos').innerHTML = Array.from({ length: FOTOS[j.id] || 0 }, (_, k) => `<button type="button" data-foto="${k}" aria-label="Ver a tela ${k + 1} do ${j.nome} em tela cheia"><img src="${foto(j.id, k)}" alt="Tela do ${j.nome}" loading="lazy"></button>`).join('');
  janela.querySelector('.j-fotos').scrollLeft = 0;
  janela.dataset.id = j.id;
  janela.querySelector('.j-preco').textContent = PRECO[j.tipo];
  janela.querySelector('.j-jogar').href = url(j);
  janela.showModal();
  if (!calmo) jv.play().catch(() => {});
  if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
}
function fechar() { janela.close(); }
janela.addEventListener('close', () => { jv.pause(); jv.removeAttribute('src'); jv.load(); history.replaceState(null, '', location.pathname); });
janela.addEventListener('click', e => { if (e.target === janela || e.target.closest('.j-fechar')) fechar(); });
// foto em tela cheia: toque abre, deslize ou setas passam, toque fora, ✕ ou Esc fecham
const visor = document.createElement('dialog');
visor.className = 'visor'; visor.setAttribute('aria-label', 'Tela do jogo');
visor.innerHTML = `<img alt=""><button class="v-fechar" type="button" aria-label="Fechar">✕</button><button class="v-seta" data-v="-1" type="button" aria-label="Tela anterior">‹</button><button class="v-seta" data-v="1" type="button" aria-label="Próxima tela">›</button><div class="v-conta"></div>`;
document.body.append(visor);
let vk = 0;
const vimg = visor.querySelector('img'), mostraFoto = k => { const id = janela.dataset.id, n = FOTOS[id] || 1; vk = (k + n) % n; vimg.src = foto(id, vk); visor.querySelector('.v-conta').textContent = `${vk + 1} de ${n}`; new Image().src = foto(id, (vk + 1) % n); };
janela.querySelector('.j-fotos').addEventListener('click', e => { const b = e.target.closest('[data-foto]'); if (!b) return; mostraFoto(+b.dataset.foto); visor.showModal(); });
visor.addEventListener('click', e => { const s = e.target.closest('[data-v]'); if (s) return mostraFoto(vk + +s.dataset.v); if (e.target === visor || e.target.closest('.v-fechar')) visor.close(); });
visor.addEventListener('keydown', e => { if (e.key === 'ArrowRight') mostraFoto(vk + 1); if (e.key === 'ArrowLeft') mostraFoto(vk - 1); });
let vx = null;
visor.addEventListener('pointerdown', e => { vx = e.clientX; });
visor.addEventListener('pointerup', e => { if (vx === null) return; const d = e.clientX - vx; vx = null; if (Math.abs(d) > 40) { mostraFoto(vk + (d < 0 ? 1 : -1)); visor.dataset.solto = Date.now(); } });
visor.addEventListener('click', e => { if (Date.now() - (+visor.dataset.solto || 0) < 300) e.stopImmediatePropagation(); }, true);

som.addEventListener('click', () => { jv.muted = !jv.muted; som.textContent = jv.muted ? 'Ligar o som' : 'Desligar o som'; jv.play().catch(() => {}); });

// janela do jogo personalizado
const enc = document.createElement('dialog');
enc.className = 'janela enc';
enc.innerHTML = `
  <div class="j-caixa">
    <button class="j-fechar" type="button" aria-label="Fechar">✕</button>
    <div class="e-topo"><img src="img/helder.jpg" alt="Foto do Helder" width="72" height="72"><div><b>Olá, meu nome é Helder!</b><span>Desenvolvo sistemas há mais de 20 anos.</span></div></div>
    <p class="e-texto">Transformo você, ou quem você ama, em personagem de um jogo de verdade. Um presente para guardar e jogar junto.</p>
    <div class="e-oferta"><div class="e-preco"><small>a partir de</small><span><i>R$</i>79,90</span></div><p>3 fases e um chefão garantidos.<br>Jogo maior? Consulte os preços.</p></div>
    <ol class="e-passos"><li>Você manda a foto pelo WhatsApp</li><li>Eu crio o personagem e o jogo</li><li>Você recebe o link para jogar e compartilhar</li></ol>
    <div class="e-ocasioes" role="group" aria-label="Ideias de tema"><span>🎂 Aniversário</span><span>💘 Namoro</span><span>👨‍👩‍👧 Família</span><span>💼 Time do trabalho</span><span>🏫 Escola</span><span>🏢 Empresa</span><span>🤝 Clientes</span></div>
    <div class="e-acao"><a class="e-quero" data-umami-event="WhatsApp: Quero o meu" href="https://wa.me/5515991641573?text=Oi%20Helder!%20Tenho%20interesse%20no%20meu%20jogo%20personalizado" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg><span>Quero o meu</span></a><div class="e-links"><a href="https://www.instagram.com/hrogamesx/" aria-label="Instagram" title="Instagram" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg></a>
      <a href="https://www.linkedin.com/in/helder-ramos" aria-label="LinkedIn" title="LinkedIn" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.2c0-1.2 0-2.9-1.8-2.9s-2 1.4-2 2.8V21h-4z"/></svg></a>
      <a href="https://www.youtube.com/@HROGAMESX" aria-label="YouTube" title="YouTube" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3z"/></svg></a>
      <a href="https://www.tiktok.com/@hrogamesx" aria-label="TikTok" title="TikTok" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 3c.4 2 1.7 3.4 3.9 3.6v3a7 7 0 0 1-3.9-1.2v6.3a5.6 5.6 0 1 1-5.6-5.6c.3 0 .6 0 .9.1v3.1a2.6 2.6 0 1 0 1.8 2.5V3z"/></svg></a>
      <a href="mailto:hrogamesx@gmail.com" aria-label="E-mail" title="E-mail"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg></a></div></div>
  </div>`;
document.body.append(enc);
enc.addEventListener('click', e => { if (e.target === enc || e.target.closest('.j-fechar')) enc.close(); });

// qualquer elemento com data-jogo abre o jogo; data-encomenda abre o personalizado
document.addEventListener('click', e => {
  if (e.target.closest('[data-encomenda]')) { e.preventDefault(); enc.showModal(); return; }
  const link = e.target.closest('a[href]');
  if (link && !link.hasAttribute('data-jogo')) return;
  const a = e.target.closest('[data-jogo]');
  if (a) { e.preventDefault(); abrir(a.dataset.jogo); return; }
  if (e.target.closest('[data-encomenda]')) { e.preventDefault(); enc.showModal(); }
});
// quem vem de um jogo querendo a versão personalizada chega com #encomenda
addEventListener('load', () => { const h = location.hash.slice(1); if (h === 'encomenda') enc.showModal(); else if (JOGOS.some(j => j.id === h)) abrir(h); });

const REDES = [
  ['Instagram', 'https://www.instagram.com/hrogamesx/', '<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.5" r="1.2"/>'],
  ['TikTok', 'https://www.tiktok.com/@hrogamesx', '<path d="M16.6 3c.4 2 1.7 3.4 3.9 3.6v3a7 7 0 0 1-3.9-1.2v6.3a5.6 5.6 0 1 1-5.6-5.6c.3 0 .6 0 .9.1v3.1a2.6 2.6 0 1 0 1.8 2.5V3z"/>'],
  ['YouTube', 'https://www.youtube.com/@HROGAMESX', '<path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3z"/>'],
];
const redes = () => REDES.map(([n, h, p]) => `<a href="${h}" target="_blank" rel="noopener" aria-label="${n}" title="${n}"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${p}</svg></a>`).join('');

// botões de cada jogo: jogar já, ou saber mais
const ICO = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>',
  info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 11v6M12 7.4v.2" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
};
const jogar = (j, txt = 'Jogar') => `<a class="bt-jogar" href="${url(j)}" aria-label="Jogar ${j.nome}" data-umami-event="Jogar: ${j.nome}">${ICO.play}<span>${txt}</span></a>`;
const info = j => `<button class="bt-info" type="button" data-jogo="${j.id}" aria-label="Saber mais sobre ${j.nome}">${ICO.info}</button>`;
const vid = (j, k = '-g', extra = '') => `<video data-auto muted loop playsinline preload="metadata" poster="${m(j.id, k + '.jpg')}" src="${m(j.id, k + '.mp4')}" ${extra}></video>`;

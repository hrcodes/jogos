/* Final do jogo: a comemoração de quem vence a fase 100.
 * Mostra "Você conquistou as 100 ilhas!", o total de estrelas, o "Em breve: Batalha das Torres 2"
 * e os botões do Instagram, do YouTube e do TikTok da HRO Games X (abreLink, também usada pelos ícones do menu).
 * As funções puras (estrelas) rodam no Node para os testes; mostra() e abreLink() só rodam no navegador. */
(function (root) {
  'use strict';
  const INSTAGRAM = 'https://www.instagram.com/hrogamesx/';
  const PLAY = 'https://play.google.com/store/apps/developer?id=HRO+Games';   // usar quando o primeiro jogo estiver publicado
  const SITE = 'https://hrogamesx.com.br/';
  const TIKTOK = 'https://www.tiktok.com/@hrogamesx';
  const YOUTUBE = 'https://www.youtube.com/@HROGAMESX';                            // endereço do canal da HRO Games X (preencher quando o canal existir)

  // melhores estrelas por fase: { "12": 3, "13": 2, ... } (só guarda se melhorou)
  const anotaEstrela = (tab, f, est) => {
    const t = Object.assign({}, tab || {});
    if (est > (t[f] || 0)) t[f] = est;
    return t;
  };
  const totalEstrelas = tab => Object.values(tab || {}).reduce((s, v) => s + (+v || 0), 0);

  const CSS = `
#final{z-index:30}
#final .cartao{width:min(400px,92vw)}
#final h2{font-size:30px;line-height:1.1;color:#3d8bfd;margin:4px 0 6px}
#final .trofeu{font-size:64px;line-height:1;animation:finalPula 1.2s ease-in-out infinite alternate}
#final .total{font-size:22px;font-weight:900;color:#f2a900;margin:8px 0 2px}
#final .breve{margin:14px 0 4px;padding:12px;border-radius:18px;background:#0d3a5a;color:#ffd166;font-weight:900;font-size:19px;line-height:1.25}
#final .breve small{display:block;color:#cfe7ff;font-weight:600;font-size:14px;margin-top:4px}
#final .fogos{position:fixed;inset:0;pointer-events:none;overflow:hidden}
#final .fogos i{position:absolute;width:10px;height:10px;border-radius:50%;opacity:0;animation:finalFogo 1.6s ease-out infinite}
@keyframes finalPula{to{transform:translateY(-8px) scale(1.06)}}
@keyframes finalFogo{0%{opacity:1;transform:translate(0,0) scale(1)}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(.3)}}
@media (prefers-reduced-motion:reduce){#final *{animation:none!important}}`;

  function poeCss(d) {
    if (!d.getElementById('finalCss')) { const s = d.createElement('style'); s.id = 'finalCss'; s.textContent = CSS; d.head.appendChild(s); }
  }

  // rede social: abre direto. app: true no app Android (lá o Android abre o Instagram ou o YouTube fora do jogo)
  function abreLink(url, app) { if (app) root.location.href = url; else root.open(url, '_blank', 'noopener'); }

  function fogos(div, rnd) {
    const cores = ['#3d8bfd', '#ffd166', '#ff5a5f', '#7cc95e', '#c77dff'];
    let html = '';
    for (let k = 0; k < 6; k++) {                                   // 6 explosões espalhadas pela tela
      const x = 10 + rnd() * 80, y = 10 + rnd() * 45, atraso = (k * 0.35).toFixed(2);
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2, r = 60 + rnd() * 50;
        html += `<i style="left:${x}%;top:${y}%;background:${cores[(k + i) % cores.length]};--dx:${Math.round(Math.cos(ang) * r)}px;--dy:${Math.round(Math.sin(ang) * r)}px;animation-delay:${atraso}s"></i>`;
      }
    }
    div.innerHTML = html;
  }

  // opts: { estrelas, max, app (true no app Android), aoFechar }
  function mostra(opts) {
    const d = root.document, rnd = Math.random;
    poeCss(d);
    let tela = d.getElementById('final');
    if (tela) tela.remove();
    tela = d.createElement('div');
    tela.className = 'tela'; tela.id = 'final';
    tela.innerHTML = `<div class="fogos"></div><div class="cartao">
      <div class="trofeu">🏆</div>
      <h2>Você conquistou as 100 ilhas!</h2>
      <p class="sub">Do Jardim à Cidadela nas Nuvens, todas as torres são suas.</p>
      <p class="total">★ ${opts.estrelas} de ${opts.max} estrelas</p>
      <div class="breve">Em breve: Batalha das Torres 2<small>Siga a HRO Games X para saber primeiro</small></div>
      <button class="btn" id="fInsta">Seguir no Instagram</button>
      ${YOUTUBE ? '<button class="btn" id="fYoutube">Ver no YouTube</button>' : ''}
      ${TIKTOK ? '<button class="btn" id="fTiktok">Seguir no TikTok</button>' : ''}
      <button class="btn cinza" id="fFecha">Continuar</button></div>`;
    d.body.appendChild(tela);
    fogos(tela.querySelector('.fogos'), rnd);

    const vai = url => abreLink(url, opts.app);
    if (YOUTUBE) tela.querySelector('#fYoutube').onclick = () => vai(YOUTUBE);
    if (TIKTOK) tela.querySelector('#fTiktok').onclick = () => vai(TIKTOK);
    tela.querySelector('#fInsta').onclick = () => vai(INSTAGRAM);
    tela.querySelector('#fFecha').onclick = () => { tela.remove(); if (opts.aoFechar) opts.aoFechar(); };
  }

  const api = { anotaEstrela, totalEstrelas, mostra, abreLink, INSTAGRAM, YOUTUBE, TIKTOK, PLAY, SITE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Final = api;
})(typeof window !== 'undefined' ? window : globalThis);

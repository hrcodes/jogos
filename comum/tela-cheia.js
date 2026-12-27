/* Botão de tela cheia da HRO Games X: um ícone pequeno no canto, igual em todos os jogos, para quem quiser jogar em tela cheia.
 * Pedido do Helder em 2026-12-27. Liga e desliga; o ícone muda quando a tela cheia entra ou sai (também pelo Esc ou pelo voltar do celular).
 * No iPhone, que não deixa página nenhuma ficar em tela cheia, o botão mostra como pôr o jogo na Tela de Início (abre sem a barra do Safari).
 * Em outros navegadores que não deixam (alguns dentro de apps), o botão nem aparece. Aberto como app (pela Tela de Início), também não.
 *
 * Entra como script no fim do body (../comum/tela-cheia.js?v=1). Opções, na própria tag:
 *   data-canto="direita-cima"  onde fica: direita-cima (padrão), esquerda-cima, direita-baixo, esquerda-baixo
 *   data-junto="#pausa,#som"   botões do jogo nesse canto: quando um deles está no lugar do botão (celular), o botão vai para o lado dele
 *   data-lado="abaixo"         vai para baixo do botão do jogo, em vez da esquerda (quando à esquerda tem barra ou placar) */
(function () {
  'use strict';
  const d = document, raiz = d.documentElement;
  const pede = raiz.requestFullscreen || raiz.webkitRequestFullscreen;
  const sai = d.exitFullscreen || d.webkitExitFullscreen;
  const pode = !!(d.fullscreenEnabled || d.webkitFullscreenEnabled) && !!pede && !!sai;
  const app = !!(window.matchMedia && matchMedia('(display-mode: fullscreen)').matches);
  const cheia = () => !!(d.fullscreenElement || d.webkitFullscreenElement);
  // iPhone: não deixa página em tela cheia; o botão ensina a pôr o jogo na Tela de Início, que abre sem a barra do Safari
  const nav = navigator, iphone = /iPhone|iPod/.test(nav.userAgent || '') && nav.standalone !== true;
  const ensina = !pode && iphone;
  window.TelaCheia = { pode: pode && !app, cheia, ensina: ensina && !app };
  if ((!pode && !ensina) || app) return;

  const ds = (d.currentScript || { dataset: {} }).dataset;
  const [lado, alto] = (ds.canto || 'direita-cima').split('-'), esq = lado === 'esquerda', baixo = alto === 'baixo';
  const junto = (ds.junto || '').split(',').map(s => s.trim()).filter(Boolean), abaixo = ds.lado === 'abaixo';
  const T = 38, B = 10, V = 8;                               // T: tamanho; B: distância da borda; V: vão até o botão do jogo
  const ABRE = '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>';
  const FECHA = '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/>';
  const b = d.createElement('button');
  b.id = 'tela-cheia-hro'; b.type = 'button';
  b.style.cssText = `position:fixed;z-index:40;width:${T}px;height:${T}px;margin:0;padding:0;border:0;border-radius:11px;background:rgba(0,0,0,.32);color:#fff;`
    + 'display:grid;place-items:center;cursor:pointer;opacity:.8;touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;box-shadow:none;outline:none';
  const canto = () => {
    b.style.left = esq ? `calc(${B}px + env(safe-area-inset-left))` : 'auto';
    b.style.right = esq ? 'auto' : `calc(${B}px + env(safe-area-inset-right))`;
    b.style.top = baixo ? 'auto' : `calc(${B}px + env(safe-area-inset-top))`;
    b.style.bottom = baixo ? `calc(${B}px + env(safe-area-inset-bottom))` : 'auto';
  };
  const ao = r => {                                           // ao lado (ou abaixo) do botão do jogo r
    b.style.top = `${abaixo ? r.bottom + V : r.top + (r.height - T) / 2}px`; b.style.bottom = 'auto';
    if (esq) { b.style.left = `${abaixo ? r.left : r.right + V}px`; b.style.right = 'auto'; }
    else { b.style.right = `${raiz.clientWidth - (abaixo ? r.right : r.left - V)}px`; b.style.left = 'auto'; }
  };
  // começa no canto; se um botão do jogo (visível) está no lugar, vai para o lado dele, e repete enquanto encostar em outro
  function posiciona() {
    if (!junto.length || !b.isConnected) return;
    canto();
    const livres = junto.map(s => d.querySelector(s)).filter(e => {
      if (!e) return false; const q = e.getBoundingClientRect();
      return q.width && q.height && q.bottom > 0 && q.top < innerHeight && getComputedStyle(e).visibility !== 'hidden';
    });
    for (let mudou = true; mudou;) {
      mudou = false; const c = b.getBoundingClientRect();
      for (const [i, e] of livres.entries()) {
        const q = e.getBoundingClientRect();
        if (q.left < c.right + V && q.right > c.left - V && q.top < c.bottom + V && q.bottom > c.top - V) { ao(q); livres.splice(i, 1); mudou = true; break; }
      }
    }
  }
  const desenha = () => {
    const c = cheia();
    b.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (c ? FECHA : ABRE) + '</svg>';
    b.title = c ? 'Sair da tela cheia' : 'Tela cheia';
    b.setAttribute('aria-label', b.title);
  };
  // o toque no botão não vira jogada: não passa para o jogo e não deixa o botão com o foco (senão a barra de espaço o apertaria de novo)
  for (const ev of ['pointerdown', 'touchstart', 'mousedown']) b.addEventListener(ev, e => { e.stopPropagation(); if (ev === 'mousedown') e.preventDefault(); }, { passive: ev !== 'mousedown' });
  b.addEventListener('keydown', e => e.stopPropagation());
  // os passos do iPhone, numa folha embaixo; tocar fora ou em Entendi fecha
  function passos() {
    if (d.getElementById('tela-cheia-passos')) return;
    const f = d.createElement('div'); f.id = 'tela-cheia-passos';
    f.setAttribute('role', 'dialog'); f.setAttribute('aria-label', 'Como jogar em tela cheia no iPhone');
    f.style.cssText = 'position:fixed;inset:0;z-index:61;display:flex;align-items:flex-end;justify-content:center;background:rgba(3,18,30,.75);font-family:system-ui,sans-serif';
    f.innerHTML = '<div style="background:#fff;color:#22304a;border-radius:22px 22px 0 0;padding:22px 20px calc(22px + env(safe-area-inset-bottom));width:min(480px,100%);text-align:left;line-height:1.45;font-size:17px">'
      + '<b style="font-size:20px;display:block;margin-bottom:10px">Jogue em tela cheia no iPhone</b>'
      + '<ol style="margin:0 0 14px 20px;padding:0"><li>Toque em <b>Compartilhar</b> (o quadrado com a seta para cima) na barra do navegador.</li>'
      + '<li>Escolha <b>Adicionar à Tela de Início</b> e toque em <b>Adicionar</b>.</li>'
      + '<li>Abra o jogo pelo ícone novo: ele abre sem a barra do Safari.</li></ol>'
      + '<button type="button" style="width:100%;border:0;border-radius:14px;padding:13px;font:700 17px system-ui,sans-serif;background:#ffd166;color:#06263d;cursor:pointer">Entendi</button></div>';
    for (const ev of ['pointerdown', 'touchstart', 'mousedown', 'keydown']) f.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    f.addEventListener('click', e => { e.stopPropagation(); if (e.target === f || e.target.tagName === 'BUTTON') f.remove(); });
    d.body.appendChild(f);
  }
  b.addEventListener('click', e => {
    e.stopPropagation(); b.blur();
    if (ensina) return passos();
    try {
      const r = cheia() ? sai.call(d) : pede.call(raiz, { navigationUI: 'hide' });
      if (r && r.catch) r.catch(() => {});
    } catch (erro) { /* o navegador recusou: segue sem tela cheia */ }
  });
  const muda = () => { desenha(); posiciona(); };
  d.addEventListener('fullscreenchange', muda); d.addEventListener('webkitfullscreenchange', muda);
  desenha(); canto();
  d.body.appendChild(b);
  // os botões do jogo aparecem e somem conforme a tela (menu, partida, pausa): confere de vez em quando
  if (junto.length) { posiciona(); addEventListener('resize', posiciona); setInterval(posiciona, 400); }
})();

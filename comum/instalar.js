/* Instalar o site ou o jogo como app (PWA). Igual em todas as páginas que podem ser instaladas.
   - Android/Chrome: guarda o pedido do navegador (beforeinstallprompt) e abre ele no clique.
   - iPhone/iPad (Safari): não existe pedido; mostra os passos (Compartilhar > Adicionar à Tela de Início).
   - Já aberto como app: não oferece nada.
   Também registra o service worker do site (../sw.js ou ./sw.js), que deixa jogar sem internet.
   Uso: <script src="../comum/instalar.js"></script>, depois Instalar.botao(el) mostra/esconde um botão. */
(function (root) {
  'use strict';
  const d = root.document, nav = root.navigator;
  const app = () => root.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || nav.standalone === true;
  const ios = () => /iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
  let pedido = null;
  const ouvintes = [];
  const avisa = () => ouvintes.forEach(f => { try { f(); } catch (e) { /* segue */ } });

  // service worker: só em https (no GitHub Pages) ou no localhost; o sw.js fica na raiz do site
  if ('serviceWorker' in nav && (root.location.protocol === 'https:' || root.location.hostname === 'localhost')) {
    const sw = new URL((d.currentScript && d.currentScript.src) || root.location.href);
    root.addEventListener('load', () => nav.serviceWorker.register(new URL('../sw.js', sw).href).catch(() => {}));
  }
  root.addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedido = e; avisa(); });
  root.addEventListener('appinstalled', () => { pedido = null; avisa(); });

  const pode = () => !app() && (!!pedido || ios());

  function passosIos() {
    const velho = d.getElementById('instalarIos'); if (velho) velho.remove();
    const t = d.createElement('div');
    t.id = 'instalarIos';
    t.setAttribute('role', 'dialog'); t.setAttribute('aria-label', 'Como instalar no iPhone');
    t.style.cssText = 'position:fixed;inset:0;z-index:60;display:flex;align-items:flex-end;justify-content:center;background:rgba(3,18,30,.75);font-family:system-ui,sans-serif';
    t.innerHTML = `<div style="background:#fff;color:#22304a;border-radius:22px 22px 0 0;padding:22px 20px calc(22px + env(safe-area-inset-bottom));width:min(480px,100%);text-align:left;line-height:1.45;font-size:17px">
      <b style="font-size:20px;display:block;margin-bottom:10px">Instale no seu iPhone</b>
      <ol style="margin:0 0 14px 20px;padding:0"><li>Toque em <b>Compartilhar</b> (o quadrado com a seta para cima) na barra do Safari.</li>
      <li>Escolha <b>Adicionar à Tela de Início</b>.</li><li>Toque em <b>Adicionar</b>. O ícone aparece junto dos seus apps.</li></ol>
      <button type="button" style="width:100%;border:0;border-radius:14px;padding:13px;font:700 17px system-ui,sans-serif;background:#ffd166;color:#06263d;cursor:pointer">Entendi</button></div>`;
    t.addEventListener('click', e => { if (e.target === t || e.target.tagName === 'BUTTON') t.remove(); });
    d.body.appendChild(t);
  }

  async function abre() {
    if (pedido) { const p = pedido; pedido = null; p.prompt(); try { await p.userChoice; } catch (e) { /* segue */ } avisa(); return; }
    if (ios()) passosIos();
  }

  // liga um botão: aparece só quando dá para instalar; o clique instala ou mostra os passos do iPhone
  function botao(el) {
    if (!el) return;
    const rot = () => { el.hidden = !pode(); };
    el.addEventListener('click', abre);
    ouvintes.push(rot); rot();
  }

  root.Instalar = { pode, abre, botao, app, ios, aoMudar: f => ouvintes.push(f) };
})(window);

/* Convite do final, igual em todos os jogos: quem zera vê onde clicar no site para pedir o próprio jogo.
 *
 *   if (window.Convite) Convite.mostra(() => aindaNaTelaFinal);
 *
 * Espera um pouco, para a pessoa curtir o final, e só abre se ela ainda estiver nele. */
(function (root) {
  'use strict';
  const ESPERA = 3500;                                         // ms
  const script = root.document && document.currentScript;
  const site = script ? new URL('../', script.src).href : '../';

  const CSS = `
.convite{box-sizing:border-box;margin:auto;width:min(372px,calc(100vw - 20px));max-height:calc(100dvh - 16px);overflow:auto;padding:20px 18px 12px;border:2px solid #ffd166;border-radius:24px;background:#0d3a5a;color:#eef8ff;text-align:center;font:500 18px/1.35 Fredoka,system-ui,sans-serif;letter-spacing:0;box-shadow:0 20px 60px #0008;touch-action:auto}
.convite::backdrop{background:#031220cc}
.convite *{box-sizing:border-box;margin:0;font-family:inherit;letter-spacing:0;text-shadow:none}
.convite h2{font-size:29px;line-height:1.1;font-weight:700;color:#ffd166;outline:0}
.convite p{font-size:18px;line-height:1.35;color:#eef8ff;margin-top:8px}.convite p b{color:#ffd166}
.convite .cv-site{position:relative;display:block;margin-top:14px;text-decoration:none;color:#eef8ff}
.convite .cv-tela{overflow:hidden;border:3px solid #eef8ff;border-radius:14px;background:#06263d;text-align:left}
.convite .cv-url{padding:3px 0 5px;background:#eef8ff;color:#06263d;font-size:13px;font-weight:600;line-height:1.3;text-align:center}
.convite .cv-nome{display:flex;align-items:center;gap:8px;word-spacing:-.62em;padding:12px 12px 0;font:400 16px/1 'Press Start 2P',Fredoka,system-ui,sans-serif;color:#4fd1ff;text-shadow:2px 2px 0 #021019;opacity:.55}.convite .cv-nome img{width:30px;height:31px}
.convite .cv-faixa{display:flex;align-items:center;gap:8px;margin:12px 10px 14px;padding:7px 8px;border:1px solid #ffd16655;border-radius:14px;font-size:13px;line-height:1.2}
.convite .cv-faixa img{width:32px;height:32px;border-radius:50%;opacity:.45}.convite .cv-faixa span{flex:1;opacity:.45}
.convite .cv-faixa b{padding:8px 12px;border-radius:30px;background:#ffd166;color:#06263d;font-size:14px;font-weight:700;white-space:nowrap;outline:3px solid #ff6b57;outline-offset:3px;animation:cv-pulsa 1.4s infinite}
.convite .cv-dedo{position:absolute;right:36px;bottom:-9px;font-size:34px;line-height:1;animation:cv-toca 1.4s infinite}
.convite .cv-ir{display:grid;place-items:center;min-height:54px;margin-top:20px;border-radius:40px;background:#ffd166;color:#06263d;font-size:22px;font-weight:700;text-decoration:none;box-shadow:0 5px 0 #c9962f}
.convite .cv-segue{min-height:44px;margin-top:10px;padding:0 24px;border:0;background:none;color:#b3cfe2;font-size:17px;font-weight:500;cursor:pointer;box-shadow:none}
.convite a:focus-visible,.convite button:focus-visible{outline:3px solid #4fd1ff;outline-offset:3px}
@keyframes cv-pulsa{0%{box-shadow:0 0 0 5px #ff6b57aa}70%,100%{box-shadow:0 0 0 13px #ff6b5700}}
@keyframes cv-toca{0%,60%,100%{transform:translateY(5px)}80%{transform:none}}
@media (orientation:landscape) and (max-height:620px){.convite{width:min(720px,calc(100vw - 20px));padding:14px 18px 8px}.convite h2{font-size:clamp(21px,3.7vw,29px)}.convite p{font-size:clamp(15px,2.3vw,18px)}.convite[open]{display:grid;grid-template-columns:1fr minmax(0,46%);gap:0 18px;align-items:center}.convite .cv-site{grid-area:1/2/3/3;margin:0}.convite .cv-texto{text-align:left}.convite .cv-ir{margin-top:12px;min-height:48px}.convite .cv-segue{margin-top:6px}}
@media (orientation:landscape) and (max-width:639px){.convite .cv-faixa span{visibility:hidden;height:32px}}
@media (prefers-reduced-motion:reduce){.convite *{animation:none!important}}`;

  const HTML = `
<div class="cv-texto"><h2 tabindex="-1" autofocus>Parabéns! Você chegou ao final!</h2><p>Quer um jogo com a sua cara? Entre no nosso site e clique em <b>Quero o meu</b>.</p></div>
<a class="cv-site" href="${site}" tabindex="-1" aria-hidden="true" data-umami-event="Convite do final: ir para o site"><div class="cv-tela"><div class="cv-url">hrcodes.github.io/jogos</div><div class="cv-nome"><img src="${site}img/marca/logo.svg" alt="">HRO GAMES X</div>
<div class="cv-faixa"><img src="${site}img/helder.jpg" alt=""><span>Quer um jogo com a sua cara?</span><b>Quero o meu</b></div></div><div class="cv-dedo">👆</div></a>
<div><a class="cv-ir" href="${site}" data-umami-event="Convite do final: ir para o site">Ir para o site</a><button class="cv-segue" type="button">Continuar</button></div>`;

  let dlg = null;
  function cria() {
    const fonte = document.createElement('link'); fonte.rel = 'stylesheet';
    fonte.href = 'https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Press+Start+2P&display=swap';
    const estilo = document.createElement('style'); estilo.textContent = CSS;
    document.head.append(fonte, estilo);
    dlg = document.createElement('dialog'); dlg.className = 'convite'; dlg.innerHTML = HTML; document.body.append(dlg);
    dlg.querySelector('.cv-segue').addEventListener('click', () => dlg.close());
    // tecla e toque aqui não chegam ao jogo que está atrás
    for (const ev of ['keydown', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown']) dlg.addEventListener(ev, e => e.stopPropagation());
  }
  function abre() {
    if (!dlg) cria();
    if (dlg.open || typeof dlg.showModal !== 'function') return;
    root.dispatchEvent(new Event('blur'));                     // os jogos soltam teclas e direcional no blur: nada fica preso
    dlg.showModal();
    dlg.style.pointerEvents = 'none';                          // quem estava apertando tudo no jogo não clica sem querer
    setTimeout(() => { dlg.style.pointerEvents = ''; }, 700);
  }
  let vez = 0;
  function mostra(aindaNoFim, espera = ESPERA) {
    const eu = ++vez; setTimeout(() => { if (eu === vez && aindaNoFim()) abre(); }, espera);
  }

  const api = { mostra };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Convite = api;
})(typeof window !== 'undefined' ? window : globalThis);

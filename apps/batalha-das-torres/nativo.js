/* Botão "voltar" do Android: na partida abre o menu; numa tela por cima, fecha a tela; no menu, sai do app. */
(function () {
  'use strict';
  const cap = window.Capacitor;
  if (!(cap && cap.isNativePlatform && cap.isNativePlatform())) return;
  const App = cap.registerPlugin ? cap.registerPlugin('App') : cap.Plugins && cap.Plugins.App;
  if (!App) return;
  const $ = id => document.getElementById(id);
  const aberta = id => $(id) && !$(id).hidden;
  App.addListener('backButton', () => {
    if ($('atualizar')) { App.exitApp(); return; }   // edição de teste travada pedindo atualização: voltar só sai
    if (aberta('virada')) return;                    // transição de mundo: dura 3 s, deixa terminar
    if (aberta('abertura') && !$('abertura').classList.contains('sai')) { $('abertura').dispatchEvent(new Event('pointerdown')); return; }   // pula a abertura (já saindo: o voltar vale para o menu)
    if (aberta('portao')) { $('portao').remove(); return; }                                    // fecha a trava para adultos
    if (aberta('loja')) $('bLojaVolta').click();
    else if (aberta('fim')) $('bVoltaMenu').click();
    else if (aberta('hud')) $('bMenu').click();
    else App.exitApp();
  });
})();

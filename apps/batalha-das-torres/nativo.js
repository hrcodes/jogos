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
    if (aberta('virada')) return;                    // transição de mundo: dura 3 s, deixa terminar
    if (aberta('loja')) $('bLojaVolta').click();
    else if (aberta('fim')) $('bVoltaMenu').click();
    else if (aberta('hud')) $('bMenu').click();
    else App.exitApp();
  });
})();

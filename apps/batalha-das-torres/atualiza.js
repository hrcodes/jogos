/* Atualização obrigatória — só na edição de teste do app (window.EDICAO.exigeAtualizacao, ver scripts/monta-www.js).
   Ao abrir e ao voltar para o app, pergunta à Play Store (@capawesome/capacitor-app-update) se há versão maior.
   Se houver, guarda o número dela e trava o jogo com a tela "Atualizar". Como o número fica salvo, o jogo continua
   travado mesmo sem internet, até instalar uma versão igual ou maior. Se a Play depois responder que não há versão
   nova (lançamento pausado, aparelho fora do teste), a trava sai: a criança nunca fica presa sem saída.
   Só funciona em app instalado pela Play Store: em APK instalado à mão a Play responde com erro e o jogo segue normal. */
(function () {
  'use strict';
  const CHAVE = 'torrinhas.atualizar';           // versionCode da versão nova que a Play já mostrou
  const SEM_NOVA = 1, DISPONIVEL = 2;            // AppUpdateAvailability: UPDATE_NOT_AVAILABLE, UPDATE_AVAILABLE
  const num = v => { const n = parseInt(v, 10); return Number.isFinite(n) && n > 0 ? n : 0; };
  // trava quando a versão vista na Play é maior que a instalada; sem saber a instalada, vale o que foi visto
  const precisa = (atual, visto) => num(visto) > 0 && (num(atual) === 0 || num(visto) > num(atual));
  // versão nova que a Play oferece (0 = nenhuma)
  const novaVersao = info => (info && info.updateAvailability === DISPONIVEL && num(info.availableVersionCode) > num(info.currentVersionCode)
    ? num(info.availableVersionCode) : 0);

  const A = window.Atualiza = { precisa, novaVersao, travado: false, pronto: Promise.resolve() };
  const E = window.EDICAO || {};
  const cap = window.Capacitor;
  if (!E.exigeAtualizacao || !(cap && cap.isNativePlatform && cap.isNativePlatform())) return;
  const pega = nome => (cap.registerPlugin ? cap.registerPlugin(nome) : cap.Plugins && cap.Plugins[nome]);
  const App = pega('App'), Play = pega('AppUpdate');
  const guarda = {
    le: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    poe: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sem storage */ } },
    tira: k => { try { localStorage.removeItem(k); } catch (e) { /* sem storage */ } },
  };

  let imediata = false;
  async function atualiza() {
    try { if (imediata) { await Play.performImmediateUpdate(); return; } } catch (e) { /* cai para a página da loja */ }
    try { await Play.openAppStore(); } catch (e) { /* sem Play: nada a fazer */ }
  }
  function destrava() {
    A.travado = false;
    const el = typeof document !== 'undefined' && document.getElementById('atualizar');
    if (el && el.remove) el.remove();
  }
  function trava() {
    A.travado = true;
    if (typeof document === 'undefined' || !document.body || document.getElementById('atualizar')) return;
    const hud = document.getElementById('hud'), menu = document.getElementById('bMenu');
    if (hud && !hud.hidden && menu) menu.click();            // pausa a partida que estiver rolando por baixo
    const div = document.createElement('div');
    div.className = 'tela'; div.id = 'atualizar';
    div.style.cssText = 'z-index:9999;position:fixed;inset:0';
    div.innerHTML = `<div class="cartao"><h2>Tem versão nova!</h2>
      <p class="sub">Você tem que atualizar o jogo para poder continuar. A versão nova vai até a fase 100.</p>
      <button class="btn" id="bAtualizar">Atualizar</button></div>`;
    document.body.appendChild(div);
    document.getElementById('bAtualizar').onclick = atualiza;
  }

  async function confere() {
    let atual = 0;
    try { atual = num((await App.getInfo()).build); } catch (e) { /* segue com o que a Play disser */ }
    const visto = guarda.le(CHAVE);
    if (precisa(atual, visto)) trava();                      // sem internet: vale o que já foi visto
    else if (visto) guarda.tira(CHAVE);                       // já atualizou (ou valor inválido)
    let info;
    try { info = await Play.getAppUpdateInfo(); } catch (e) { return; }   // sem rede ou instalado fora da Play: fica como está
    const nova = novaVersao(info);
    if (nova) { imediata = !!info.immediateUpdateAllowed; guarda.poe(CHAVE, String(nova)); trava(); }
    else if (info && info.updateAvailability === SEM_NOVA) { guarda.tira(CHAVE); destrava(); }   // a Play disse que não há versão nova: solta
  }

  let rodando = null;                                         // uma consulta por vez
  const reconfere = () => (rodando = rodando || confere().finally(() => { rodando = null; }));
  A.pronto = reconfere();
  if (typeof document !== 'undefined' && document.addEventListener)
    document.addEventListener('visibilitychange', () => { if (!document.hidden) A.pronto = reconfere(); });
})();

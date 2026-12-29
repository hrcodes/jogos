/* Final do jogo: a comemoração de quem vence a fase 100.
 * Mostra "Você conquistou as 100 ilhas!", o total de estrelas, o "Em breve: Batalha das Torres 2"
 * e os botões do Instagram e do YouTube da HRO Games X atrás de uma trava para adultos.
 * A trava (portao) também é usada pelos ícones do menu: todo link de rede social passa por ela (o pagamento, não).
 * As funções puras (estrelas e trava) rodam no Node para os testes; mostra() e portao() só rodam no navegador. */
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

  // trava para adultos: uma conta de vezes com 3 respostas, só uma certa
  const pergunta = (rnd = Math.random) => {
    const a = 6 + Math.floor(rnd() * 4), b = 6 + Math.floor(rnd() * 4), certa = a * b;   // 6 a 9: criança pequena não faz de cabeça
    const outras = [certa + a, certa - b].filter(n => n !== certa);
    const opcoes = [certa, ...outras].sort(() => rnd() - 0.5);
    return { texto: `${a} × ${b}`, certa, opcoes };
  };

  // errou a conta: espera uns segundos e vem outra conta (chutar até acertar fica lento para a criança)
  const ESPERA = 5000;
  const podeTentar = (agora, travadoAte) => agora >= travadoAte;
  let travadoAte = 0;

  const CSS = `
#final{z-index:30}
#final .cartao{width:min(400px,92vw)}
#final h2{font-size:30px;line-height:1.1;color:#3d8bfd;margin:4px 0 6px}
#final .trofeu{font-size:64px;line-height:1;animation:finalPula 1.2s ease-in-out infinite alternate}
#final .total{font-size:22px;font-weight:900;color:#f2a900;margin:8px 0 2px}
#final .breve{margin:14px 0 4px;padding:12px;border-radius:18px;background:#0d3a5a;color:#ffd166;font-weight:900;font-size:19px;line-height:1.25}
#final .breve small{display:block;color:#cfe7ff;font-weight:600;font-size:14px;margin-top:4px}
#portao{z-index:40}
#portao .cartao{width:min(340px,90vw);padding:20px 18px}
#portao p{margin:0 0 10px;font-weight:800;font-size:18px}
#portao .opcoes{display:flex;gap:8px}
#portao .opcoes .btn{margin-top:0;padding:12px 0;font-size:22px}
#final .fogos{position:fixed;inset:0;pointer-events:none;overflow:hidden}
#final .fogos i{position:absolute;width:10px;height:10px;border-radius:50%;opacity:0;animation:finalFogo 1.6s ease-out infinite}
@keyframes finalPula{to{transform:translateY(-8px) scale(1.06)}}
@keyframes finalFogo{0%{opacity:1;transform:translate(0,0) scale(1)}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(.3)}}
@media (prefers-reduced-motion:reduce){#final *{animation:none!important}}`;

  function poeCss(d) {
    if (!d.getElementById('finalCss')) { const s = d.createElement('style'); s.id = 'finalCss'; s.textContent = CSS; d.head.appendChild(s); }
  }

  // link para fora: só abre se um adulto acertar a conta (regra da Play Store para jogos infantis)
  // app: true no app Android (lá o Android abre o Instagram ou o YouTube fora do jogo)
  function portao(url, app) {
    const d = root.document;
    poeCss(d);
    const velho = d.getElementById('portao'); if (velho) velho.remove();
    const tela = d.createElement('div');
    tela.className = 'tela'; tela.id = 'portao';
    d.body.appendChild(tela);
    let relogio = null;
    const fecha = () => { clearInterval(relogio); tela.remove(); };
    // errou: avisa, conta os segundos e traz outra conta sozinha (a espera evita chutar até acertar)
    const espera = () => {
      const fim = travadoAte;
      const conta = () => {
        const falta = Math.ceil((fim - Date.now()) / 1000);
        if (falta <= 0) { clearInterval(relogio); mostra(); return; }
        tela.innerHTML = `<div class="cartao"><p>Não é essa. Peça ajuda a um adulto.</p>
      <p class="sub" style="font-weight:700;font-size:15px">Outra conta em ${falta}…</p>
      <button class="btn cinza" data-n="">Voltar</button></div>`;
        tela.querySelector('button').onclick = e => { e.stopPropagation(); fecha(); };
      };
      conta(); relogio = setInterval(conta, 250);
    };
    const mostra = () => {
      if (!podeTentar(Date.now(), travadoAte)) { espera(); return; }
      const q = pergunta();
      tela.innerHTML = `<div class="cartao"><p>Para adultos: quanto é ${q.texto}?</p>
      <div class="opcoes">${q.opcoes.map(n => `<button class="btn cinza" data-n="${n}">${n}</button>`).join('')}</div>
      <button class="btn cinza" data-n="">Voltar</button></div>`;
      tela.querySelectorAll('button').forEach(b => { b.onclick = e => {
        e.stopPropagation();
        if (b.dataset.n === '') { fecha(); return; }
        if (+b.dataset.n === q.certa) { fecha(); if (app) root.location.href = url; else root.open(url, '_blank', 'noopener'); }
        else { travadoAte = Date.now() + ESPERA; espera(); }
      }; });
    };
    mostra();
    tela.onclick = e => { if (e.target === tela) fecha(); };   // tocar fora fecha
  }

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

    const trava = url => portao(url, opts.app);
    if (YOUTUBE) tela.querySelector('#fYoutube').onclick = () => trava(YOUTUBE);
    if (TIKTOK) tela.querySelector('#fTiktok').onclick = () => trava(TIKTOK);
    tela.querySelector('#fInsta').onclick = () => trava(INSTAGRAM);
    tela.querySelector('#fFecha').onclick = () => { tela.remove(); if (opts.aoFechar) opts.aoFechar(); };
  }

  const api = { anotaEstrela, totalEstrelas, pergunta, podeTentar, ESPERA, mostra, portao, INSTAGRAM, YOUTUBE, TIKTOK, PLAY, SITE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Final = api;
})(typeof window !== 'undefined' ? window : globalThis);

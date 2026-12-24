/* "Desafiar um amigo": o link que leva o resultado, o texto pronto, a imagem e o envio.
 * O link abre o jogo na tela de desafio: ?d=<andares>. */
(function (root) {
  'use strict';
  const andares = n => `${n} ${n === 1 ? 'andar' : 'andares'}`;
  const le = busca => { const d = new URLSearchParams(busca).get('d'); return /^[1-9]\d{0,2}$/.test(d || '') ? +d : 0; };
  const link = (pagina, n) => { const u = new URL(pagina); u.search = `?d=${n}`; u.hash = ''; return u.href; };
  const texto = n => `Fiz ${andares(n)} na Torre! 🏗️ Consegue passar?`;

  // a imagem: o céu e a torre que a pessoa montou, o resultado e a marca. `torre(l, a)` devolve um canvas com a torre
  function desenha(canvas, { n, ceu, torre, logo }) {
    const L = canvas.width = 1080, A = canvas.height = 1350, x = canvas.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, A); g.addColorStop(0, ceu[0]); g.addColorStop(1, ceu[1]); x.fillStyle = g; x.fillRect(0, 0, L, A);
    x.drawImage(torre(L, 860), 0, 330, L, 860);
    x.textAlign = 'center'; x.fillStyle = '#fff'; x.shadowColor = '#0005'; x.shadowOffsetY = 6;
    x.font = '700 190px Fredoka, sans-serif'; x.fillText(n, L / 2, 215);
    x.font = '700 58px Fredoka, sans-serif'; x.fillText(`${n === 1 ? 'andar' : 'andares'} na Torre`, L / 2, 292);
    x.shadowColor = 'transparent';
    x.fillStyle = '#06263d'; x.fillRect(0, 1150, L, 200);
    x.fillStyle = '#ffd166'; x.font = '700 62px Fredoka, sans-serif'; x.fillText('Consegue passar?', L / 2, 1232);
    x.fillStyle = '#fff'; x.font = '600 36px Fredoka, sans-serif'; const t = 'HRO Games X  ·  hrcodes.github.io/jogos', w = x.measureText(t).width;
    x.fillText(t, L / 2 + 28, 1304); if (logo) x.drawImage(logo, L / 2 - w / 2 - 40, 1264, 56, 57);
    return canvas;
  }

  // manda a imagem com o texto pelo próprio celular; sem isso, só o texto; sem nada, abre o WhatsApp com o texto pronto
  async function manda({ n, pagina, imagem, nav, abre }) {
    const msg = `${texto(n)}\n${link(pagina, n)}`, zap = () => { abre(`https://wa.me/?text=${encodeURIComponent(msg)}`); return 'whatsapp'; };
    if (!nav.share) return zap();
    const comFoto = imagem && nav.canShare && nav.canShare({ files: [imagem] });
    try { await nav.share(comFoto ? { files: [imagem], text: msg } : { text: msg }); return comFoto ? 'imagem' : 'texto'; }
    catch (e) { return e && e.name === 'AbortError' ? 'desistiu' : 'falhou'; }   // o iPhone bloqueia abrir o WhatsApp aqui: quem chama pede outro toque
  }

  const api = { andares, le, link, texto, desenha, manda };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Desafio = api;
})(typeof window !== 'undefined' ? window : globalThis);

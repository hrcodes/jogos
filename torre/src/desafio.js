/* "Desafiar um amigo": o link que leva o resultado, o texto pronto, a imagem e o envio.
 * O link abre o jogo na tela de desafio: ?d=<código dos andares>. */
(function (root) {
  'use strict';
  const andares = n => `${n} ${n === 1 ? 'andar' : 'andares'}`;
  // o link leva um código no lugar do número, para ninguém trocar 27 por 99 só de olhar; código mexido não abre desafio.
  // Não é segredo (o arquivo é público): é brincadeira entre amigos, não um ranking.
  function codigo(n) {
    let h = 0x811c9dc5; for (const c of `torre#${n}#hro`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0).toString(36).padStart(7, '0');
  }
  const MAX = 9999;
  function le(busca) { const d = new URLSearchParams(busca).get('d'); if (d) for (let n = 1; n <= MAX; n++) if (codigo(n) === d) return n; return 0; }
  const link = (pagina, n) => { const u = new URL(pagina); u.search = `?d=${codigo(Math.min(n, MAX))}`; u.hash = ''; return u.href; };
  const texto = (n, recorde) => `${recorde ? `Olha o meu recorde no jogo da Torre: ${andares(n)}!` : `Fiz ${andares(n)} no jogo da Torre!`} 🏗️\nDuvido que você consiga me passar 😏`;

  // a imagem: a torre que a pessoa montou à esquerda, o número bem grande à direita e a marca embaixo. `torre(l, a)` devolve um canvas
  function desenha(canvas, { n, recorde, ceu, torre, logo }) {
    const L = canvas.width = 1080, A = canvas.height = 1080, x = canvas.getContext('2d'), CX = 765, PE = 910;
    const g = x.createLinearGradient(0, 0, 0, PE); g.addColorStop(0, ceu[0]); g.addColorStop(1, ceu[1]); x.fillStyle = g; x.fillRect(0, 0, L, A);
    x.drawImage(torre(520, PE), 0, 0, 520, PE);
    const escreve = (t, y, tam, cabe, cor = '#fff') => { x.font = `700 ${tam}px Fredoka, sans-serif`; const w = x.measureText(t).width; if (w > cabe) x.font = `700 ${Math.floor(tam * cabe / w)}px Fredoka, sans-serif`; x.fillStyle = cor; x.fillText(t, CX, y); };
    x.textAlign = 'center'; x.shadowColor = '#0006'; x.shadowOffsetY = 9;
    if (recorde) escreve('Meu recorde', 235, 66, 560);
    escreve(String(n), 540, 370, 580); x.shadowOffsetY = 5; escreve(n === 1 ? 'andar' : 'andares', 650, 92, 560);
    x.shadowColor = 'transparent'; x.fillStyle = '#ffd166'; x.beginPath(); x.roundRect(CX - 260, 725, 520, 104, 52); x.fill(); escreve('Consegue me passar?', 794, 52, 460, '#06263d');
    x.fillStyle = '#06263d'; x.fillRect(0, PE, L, A - PE);
    x.fillStyle = '#fff'; x.font = '700 58px Fredoka, sans-serif'; const t = 'HRO Games X', w = x.measureText(t).width; x.fillText(t, L / 2 + 44, 985);
    if (logo) x.drawImage(logo, L / 2 - w / 2 - 44, 932, 70, 71);
    x.font = '600 36px Fredoka, sans-serif'; x.fillStyle = '#4fd1ff'; x.fillText('hrcodes.github.io/jogos', L / 2, 1044);
    return canvas;
  }

  // manda a imagem com o texto pelo próprio celular; sem isso, só o texto; sem nada, abre o WhatsApp com o texto pronto
  async function manda({ n, recorde, pagina, imagem, nav, abre }) {
    const msg = `${texto(n, recorde)}\n${link(pagina, n)}`, zap = () => { abre(`https://wa.me/?text=${encodeURIComponent(msg)}`); return 'whatsapp'; };
    if (!nav.share) return zap();
    const comFoto = imagem && nav.canShare && nav.canShare({ files: [imagem] });
    try { await nav.share(comFoto ? { files: [imagem], text: msg } : { text: msg }); return comFoto ? 'imagem' : 'texto'; }
    catch (e) { return e && e.name === 'AbortError' ? 'desistiu' : 'falhou'; }   // o iPhone bloqueia abrir o WhatsApp aqui: quem chama pede outro toque
  }

  const api = { andares, codigo, le, link, texto, desenha, manda };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Desafio = api;
})(typeof window !== 'undefined' ? window : globalThis);

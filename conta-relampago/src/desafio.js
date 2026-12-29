/* "Desafiar um amigo": o link que leva as mesmas contas, o texto, a imagem e o envio.
 * ?d=versao.semente.fases.total.acertos.tempo.conferência (tudo em base 36; o tempo em décimos de segundo). */
(function (root) {
  'use strict';
  const VERSAO = 1;                                              // a mesma de logica.js: outra versão sorteia outras contas
  // código mexido não abre desafio. Não é segredo (o arquivo é público): é brincadeira entre amigos, não um ranking
  function confere(t) {
    let h = 0x811c9dc5; for (const c of `conta#${t}#hro`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0).toString(36).padStart(7, '0');
  }
  function codigo({ semente, fases, total, acertos, ds }) {
    const t = [VERSAO, semente >>> 0, fases.reduce((m, f) => m | 1 << f, 0), total, acertos, ds].map(n => n.toString(36)).join('.');
    return `${t}.${confere(t)}`;
  }
  function le(busca) {
    const d = new URLSearchParams(busca).get('d') || '', i = d.lastIndexOf('.');
    if (i < 0 || confere(d.slice(0, i)) !== d.slice(i + 1)) return null;
    const [v, semente, mapa, total, acertos, ds] = d.slice(0, i).split('.').map(x => parseInt(x, 36));
    const fases = []; for (let f = 0; f < 10; f++) if (mapa >> f & 1) fases.push(f);
    if (v !== VERSAO || !fases.length || ![10, 20, 50, 100].includes(total) || !(acertos >= 0 && acertos <= total) || !(ds >= 0)) return null;
    return { semente, fases, total, acertos, ds };
  }
  const link = (pagina, r) => { const u = new URL(pagina); u.search = `?d=${codigo(r)}`; u.hash = ''; return u.href; };
  // exato: com os décimos, para quando a disputa foi decidida neles
  const tempo = (ds, exato) => { const s = exato ? ds / 10 : Math.round(ds / 10), n = v => (exato ? v.toFixed(1).replace('.', ',') : String(v)); return s < 60 ? `${n(s)} s` : `${Math.floor(s / 60)} min ${n(s % 60).padStart(exato ? 4 : 2, '0')} s`; };
  const texto = (r, venceu) => `${venceu ? 'TE VENCI! ' : ''}Acertei ${r.acertos} de ${r.total} contas no Conta Relâmpago, em ${tempo(r.ds)} ⚡\n${venceu ? 'Quer revanche? São as mesmas contas 😏' : 'Você vai receber as mesmas contas. Duvido me passar 😏'}`;

  function desenha(canvas, { r, pct, venceu, logo }) {
    const L = canvas.width = 1080, A = canvas.height = 1080, x = canvas.getContext('2d'), PE = 910;
    const g = x.createLinearGradient(0, 0, 0, PE); g.addColorStop(0, '#5f3dc4'); g.addColorStop(1, '#3b1d8f'); x.fillStyle = g; x.fillRect(0, 0, L, A);
    const escreve = (t, y, tam, cor = '#fff', cabe = 940, em = L / 2) => { x.font = `700 ${tam}px Fredoka, sans-serif`; const w = x.measureText(t).width; if (w > cabe) x.font = `700 ${Math.floor(tam * cabe / w)}px Fredoka, sans-serif`; x.fillStyle = cor; x.fillText(t, em, y); };
    x.textAlign = 'center';
    [['+', 120, 250], ['×', 960, 260], ['÷', 110, 640], ['−', 975, 620]].forEach(([t, a, b]) => escreve(t, b, 210, 'rgba(255,255,255,.12)', 400, a));
    escreve(venceu ? 'TE VENCI!' : 'Conta Relâmpago', 170, 104, '#ffd43b');
    x.fillStyle = '#fff'; x.beginPath(); x.roundRect(200, 225, 680, 440, 60); x.fill();
    escreve(`${pct}%`, 500, 280, '#2b8a3e', 600); escreve(`${r.acertos} de ${r.total} contas em ${tempo(r.ds)}`, 610, 52, '#241a4e', 600);
    x.fillStyle = '#ffd43b'; x.beginPath(); x.roundRect(190, 730, 700, 110, 55); x.fill(); escreve('Consegue me passar?', 804, 58, '#241a4e', 620);
    x.fillStyle = '#06263d'; x.fillRect(0, PE, L, A - PE);
    x.fillStyle = '#fff'; x.font = '700 58px Fredoka, sans-serif'; const t = 'HRO Games X', w = x.measureText(t).width; x.fillText(t, L / 2 + 44, 985);
    if (logo) x.drawImage(logo, L / 2 - w / 2 - 44, 932, 70, 71);
    x.font = '600 36px Fredoka, sans-serif'; x.fillStyle = '#4fd1ff'; x.fillText('hrogamesx.com.br', L / 2, 1044);
    return canvas;
  }

  // a imagem com o texto pelo próprio celular; sem isso, só o texto; sem nada, abre o WhatsApp
  async function manda({ r, venceu, pagina, imagem, nav, abre }) {
    const msg = `${texto(r, venceu)}\n${link(pagina, r)}`;
    if (!nav.share) { abre(`https://wa.me/?text=${encodeURIComponent(msg)}`); return 'whatsapp'; }
    const comFoto = imagem && nav.canShare && nav.canShare({ files: [imagem] });
    try { await nav.share(comFoto ? { files: [imagem], text: msg } : { text: msg }); return comFoto ? 'imagem' : 'texto'; }
    catch (e) { return e && e.name === 'AbortError' ? 'desistiu' : 'falhou'; }
  }

  const api = { VERSAO, codigo, le, link, tempo, texto, desenha, manda };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Desafio = api;
})(typeof window !== 'undefined' ? window : globalThis);

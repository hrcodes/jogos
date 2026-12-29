// Botão de compartilhar dos cartões da página inicial: manda o link do jogo, com uma frase curta.
// Celular: janela de compartilhar do aparelho. Computador (ou sem essa janela): copia o link.
(function (janela) {
  const ICONE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/></svg>';

  // devolve 'mandou', 'desistiu', 'copiou' ou 'falhou'
  async function manda({ nome, url, nav, toque }) {
    if (toque && nav.share) {
      try { await nav.share({ title: nome, text: `Olha esse jogo: ${nome}`, url }); return 'mandou'; }
      catch (e) { if (e && e.name === 'AbortError') return 'desistiu'; }   // outro erro: copia o link
    }
    try { await nav.clipboard.writeText(url); return 'copiou'; } catch { return 'falhou'; }
  }

  function cartoes(doc, raiz = janela) {
    for (const c of doc.querySelectorAll('.card-video')) {
      const a = c.querySelector('a'), nome = a.querySelector('b').textContent, b = doc.createElement('button'), aviso = doc.createElement('span');
      b.type = 'button'; b.className = 'manda'; b.innerHTML = ICONE; b.setAttribute('aria-label', `Compartilhar ${nome}`);
      aviso.className = 'copiado'; aviso.setAttribute('role', 'status');
      c.querySelector('.previa').append(b, aviso);
      let ocupado = false, relogio;
      b.addEventListener('click', async () => {
        if (ocupado) return;
        ocupado = true; b.setAttribute('aria-busy', 'true');
        try { if (raiz.umami) raiz.umami.track(`Compartilhar: ${nome}`); } catch { /* medição nunca atrapalha */ }
        const r = await manda({ nome, url: a.href, nav: raiz.navigator, toque: raiz.matchMedia('(pointer: coarse)').matches });
        ocupado = false; b.removeAttribute('aria-busy');
        if (r === 'falhou') raiz.prompt('Copie o link:', a.href);
        if (r !== 'copiou') return;
        aviso.textContent = 'Copiado'; aviso.classList.add('ver');
        clearTimeout(relogio); relogio = setTimeout(() => { aviso.classList.remove('ver'); aviso.textContent = ''; }, 2000);
      });
    }
  }

  const api = { manda, cartoes };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else janela.Compartilhar = api;
})(typeof window !== 'undefined' ? window : globalThis);

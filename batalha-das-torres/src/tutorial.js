/* Tutorial da fase 1: lições em ordem. Cada uma diz o que mostrar (foco, mão, texto) e quando acabou.
 * Sem desenho: o main.js lê o passo atual e chama avanca() a cada quadro. Roda no navegador (window.Tutorial) e no Node (testes).
 * Ids dos prédios no mapa do tutorial (logica.js, FASES[0]): 0 castelo, 1 casa A, 2 casa B, 3 torre, 4 inimigo. */
(function (root) {
  'use strict';
  const L = root.Logica || (typeof require !== 'undefined' ? require('./logica.js') : null);
  const EU = 1, CASTELO = 0, TORRE = 3;
  const ev = (J, f) => J.eventos.some(f);
  const estrada = J => J.caminhos.find(c => c.de === CASTELO && c.dono === EU);

  // pausa: o jogo para enquanto ensina (o toque continua valendo). botao: espera "Entendi". so: única ajuda ativa
  const PASSOS = [
    { id: 'oi', pausa: true, botao: 'Vamos lá', foco: [CASTELO],
      texto: 'Este é o seu castelo. O número é o nível: quantas tropas ele tem.' },
    { id: 'liga', pausa: true, foco: [CASTELO, 1], mao: [CASTELO, 1],
      texto: 'Arraste do seu castelo até a casa cinza.',
      feito: J => ev(J, e => e.tipo === 'caminho' && e.dono === EU) || !!estrada(J) },   // ligou antes da hora: vale
    { id: 'conquista',
      texto: 'As tropas marcham pela estrada. Casa cinza é de ninguém: conquiste!',
      feito: J => ev(J, e => e.tipo === 'captura' && e.dono === EU) || J.predios[1].dono === EU },
    { id: 'corta', pausa: true, foco: ['estrada'], mao: ['estrada'],
      texto: 'É sua! Castelo com estrada manda tropas e não cresce. Passe o dedo sobre a estrada para cortá-la.',
      feito: J => ev(J, e => e.tipo === 'corte' && e.dono === EU && e.f > 0) || !estrada(J) },
    { id: 'cresce', cresceX: 3, foco: [CASTELO], escuro: false, volta: J => !!estrada(J),   // ligou de novo: sem cortar não cresce
      texto: 'Sem estrada, o castelo cresce sozinho. Espere ele chegar ao nível 10.',
      feito: J => J.predios[CASTELO].nivel >= 10 },
    { id: 'duas', pausa: true, foco: [CASTELO, 2, TORRE], mao: [CASTELO, 2],
      texto: 'Nível 10: agora ele puxa 2 estradas (veja as bolinhas no número). Ligue a casa e a torre.',
      feito: J => L.saindo(J, J.predios[CASTELO]).length >= 2 },
    { id: 'max', pausa: true, botao: 'Entendi', foco: [CASTELO],
      texto: 'No nível 30 são 3 estradas. No MAX (64) ele para de crescer, e as tropas que chegam passam direto, mais rápidas e com armadura.' },
    { id: 'torre', foco: [TORRE], escuro: false, limite: 15,
      texto: 'A torre atira nas tropas inimigas dentro do círculo. Conquiste a torre!',
      feito: J => J.predios[TORRE].dono === EU },
    { id: 'ajudas', pausa: true, foco: ['ajudas'], so: 'reforco',
      texto: 'Ajudas: 💣 tira metade de um inimigo, 💪 dá +10 aos seus castelos e ❄️ congela os inimigos. Cada uma vale 1 vez por mundo. Aqui é grátis: toque no +10.',
      feito: J => ev(J, e => e.tipo === 'reforco') },
    { id: 'ataque', luta: true, escuro: false, segundos: 5,
      texto: 'Agora derrote o castelo vermelho!' },
  ];

  const novo = () => ({ i: 0, t: 0, ok: false });
  const passo = T => PASSOS[Math.min(T.i, PASSOS.length - 1)];
  const final = T => T.i >= PASSOS.length - 1;

  function entra(T, J) {                               // efeitos de começar o passo
    const p = passo(T);
    T.t = 0; T.ok = false;
    J.cresceX = p.cresceX || 1;
    if (p.luta) L.luta(J);
  }
  // confere o passo atual com os eventos deste quadro; devolve true se mudou de passo
  function avanca(T, J, dt = 0) {
    if (final(T)) return false;
    const p = passo(T); T.t += dt;
    if (p.volta && p.volta(J)) { T.i--; entra(T, J); return true; }
    const acabou = p.botao ? T.ok : p.feito ? p.feito(J) || (p.limite && T.t >= p.limite) : false;
    if (!acabou) return false;
    T.i++; entra(T, J);
    return true;
  }

  const Tut = { PASSOS, novo, passo, final, avanca, estrada };
  if (typeof module !== 'undefined' && module.exports) module.exports = Tut; else root.Tutorial = Tut;
})(typeof window !== 'undefined' ? window : globalThis);

/* Abertura do jogo: a câmera desce do céu, mergulha numa batalha de verdade (o mesmo motor do jogo, sem vídeo),
 * passa rente à torre azul, voa baixo sobre as tropas, tanques e aviões e sobe até a vista que gira atrás do menu.
 * Aqui ficam só o roteiro e as contas (rodam no Node para os testes); o desenho fica em main.js. */
(function (root) {
  'use strict';
  const DURACAO = 8.5;                  // segundos
  const ANTES = 2.5;                    // segundos de batalha simulados antes do primeiro quadro (já começa com tropa na estrada)
  const ORBITA = { r: 18, y: 16, ang: 0.62, alvo: [0, -1, 0] };   // vista do menu (main.js gira a partir daqui)

  // batalha de mentira: azul embaixo, vermelho em cima, tropas marchando por poucas estradas fixas no Jardim
  // p: [tipo, x, z, dono, nível, tropa]  tropa 2 = tanques, 4 = aviões
  const FASE = {
    nome: 'Abertura',
    p: [
      ['c', 0, 5.4, 1, 44], ['c', -3.3, 4.6, 1, 34, 2], ['c', 3.3, 4.8, 1, 34, 4], ['t', -1.7, 2.5, 1, 36],
      ['c', 0, -5.4, 2, 44], ['c', 3.3, -4.6, 2, 34, 2], ['c', -3.3, -4.8, 2, 30], ['t', 1.7, -2.5, 2, 36],
      ['c', -3.4, -1.3, 0, 6], ['c', 3.2, 0.3, 0, 6], ['c', 1.5, 0.5, 0, 9],
    ],
    ia: {},                                       // sem IA: só as estradas de ESTRADAS (tela limpa, nada abarrotado)
    pedras: [],
  };
  // estradas abertas antes do primeiro quadro: [de, para, dono]
  const ESTRADAS = [[0, 4, 1], [4, 0, 2], [1, 8, 1], [5, 9, 2], [2, 4, 1]];   // castelos azul e vermelho frente a frente: os exércitos se chocam no meio

  // chaves da câmera: [segundo, posição, para onde olha]
  const orbita = a => [Math.sin(a) * ORBITA.r, ORBITA.y, Math.cos(a) * ORBITA.r];
  const CHAVES = [
    [0.0, [0, 75, 62], [0, 0, 0]],                // bem alto, acima das nuvens: a ilha é um pontinho no mar
    [2.4, [-7.6, 6.6, 8.2], [-1.7, 1.5, 2.5]],       // mergulho por trás do exército azul, mirando a torre
    [3.8, [-5.6, 3.6, 1.0], [-1.7, 1.6, 2.5]],    // passa ao lado da torre azul, na altura das ameias
    [5.2, [-1.5, 3.3, 0.8], [0.6, 0.2, -3.2]],    // voo baixo no meio da batalha: soldados e tanques embaixo
    [6.6, [4.0, 5.2, 1.2], [1.2, 0.8, -3.0]],     // vira para a torre vermelha, aviões passando
    [DURACAO, orbita(ORBITA.ang), ORBITA.alvo],   // sobe até a vista do menu
  ];

  // curva suave (Hermite com tangentes de Catmull-Rom, respeitando o tempo de cada trecho); começa e termina parada
  function curva(t, k) {
    const n = CHAVES.length;
    t = Math.max(0, Math.min(DURACAO, t));
    let i = 0;
    while (i < n - 2 && t > CHAVES[i + 1][0]) i++;
    const [t0, , ] = CHAVES[i], [t1] = CHAVES[i + 1], h = t1 - t0, u = (t - t0) / h;
    const tan = j => {
      if (j === 0 || j === n - 1) return [0, 0, 0];
      const a = CHAVES[j - 1], b = CHAVES[j + 1], dt = b[0] - a[0];
      return [0, 1, 2].map(e => (b[k][e] - a[k][e]) / dt);
    };
    const p0 = CHAVES[i][k], p1 = CHAVES[i + 1][k], m0 = tan(i), m1 = tan(i + 1);
    const u2 = u * u, u3 = u2 * u;
    const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
    return [0, 1, 2].map(e => h00 * p0[e] + h10 * h * m0[e] + h01 * p1[e] + h11 * h * m1[e]);
  }
  // lente: abre no mergulho (mais sensação de voo) e volta à do jogo (34°) para casar com o menu
  const LENTE = { jogo: 34, voo: 58 };
  const suave = (a, b, t) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
  const lente = t => LENTE.jogo + (LENTE.voo - LENTE.jogo) * (suave(0.8, 2.6, t) - suave(6.4, DURACAO, t));
  const pose = t => ({ pos: curva(t, 1), alvo: curva(t, 2), fov: lente(t) });

  // opacidade dos letreiros e do véu (0 a 1)
  const sobeDesce = (t, a, b, c, d) => t <= a || t >= d ? 0 : t < b ? (t - a) / (b - a) : t <= c ? 1 : (d - t) / (d - c);
  const nuvens = t => Math.max(0, 1 - t / 1.8);                                  // atravessa as nuvens no começo do mergulho
  const apresenta = t => sobeDesce(t, 0.3, 0.9, 1.9, 2.5);                       // "HRO Games X apresenta"
  const titulo = t => sobeDesce(t, 6.4, 7.1, DURACAO + 1, DURACAO + 2);          // "Batalha das Torres" fica até o fim
  const VEU = 0.5;                                                               // clareia nos últimos 0,5 s, troca para o menu e some
  const veu = t => Math.max(0, Math.min(1, (t - (DURACAO - VEU)) / VEU));
  const pula = t => Math.max(t, DURACAO - VEU);                                  // tocar na tela: vai direto para o final suave

  // som do vento: acompanha a velocidade da câmera (forte no mergulho, some no véu do final)
  const velocidade = t => { const a = curva(t, 1), b = curva(t + 0.05, 1); return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.05; };
  const vento = t => { const v = velocidade(t); return { vol: Math.min(0.32, 0.04 + v * 0.012) * (1 - veu(t)), freq: 260 + Math.min(v, 30) * 40 }; };
  // espada: mais alto quando a briga é perto da câmera
  const espada = dist => 0.16 * Math.max(0, 1 - dist / 16);

  // com "reduzir movimento" ligado no sistema, vai direto para o menu
  const toca = reduzMovimento => !reduzMovimento;

  const api = { DURACAO, ANTES, ORBITA, LENTE, vento, espada, FASE, ESTRADAS, CHAVES, pose, nuvens, apresenta, titulo, veu, pula, toca, orbita };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Abertura = api;
})(typeof window !== 'undefined' ? window : globalThis);

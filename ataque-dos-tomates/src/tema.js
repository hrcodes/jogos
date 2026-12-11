/* TEMA do jogo: TUDO que muda quando trocamos os personagens fica aqui.
 * - defensores: quem a gente planta no quintal (custo, vida, recarga, tiro) + o boneco 3D
 * - invasores: quem vem da direita (vida, velocidade, mordida) + o boneco 3D
 * - energia: o que cai do céu e paga os defensores
 * - fases: quantos invasores vêm e quando
 * - TEXTOS e CORES: título, frases das telas e as cores de suco/mancha
 * O que NÃO está aqui: o cenário (casa, horta, cerca) fica em cenario.js.
 * Para trocar de tema: copie este arquivo (ex.: tema-espaco.js), mude nomes, números e os `modelo`,
 * e aponte o <script> do index.html para ele. As regras (logica.js) e o jogo (main.js) não mudam.
 *
 * Os `modelo(K)` recebem um kit K de peças prontas (K.bola, K.cano, K.caixa, K.cone, K.olhos...)
 * e devolvem um grupo 3D. Peças com nome têm animação automática:
 *   'corpo' respira · 'braco' dá o tranco do tiro · 'pe-e'/'pe-d' andam · 'brilho' pisca.
 * Medidas: 1 quadrado do quintal ≈ 2 unidades; o chão é y = 0. */
(function (root) {
  'use strict';

  // ---------- pessoas (defensores) ----------
  function pessoa(K, { camisa, calca, pele = '#f2c29b', cabelo = '#4a2c1a', chapeu = null, largura = 1 }) {
    const g = K.grupo();
    const corpo = K.grupo('corpo');
    // pernas e sapatos
    for (const s of [-1, 1]) {
      corpo.add(K.cano(0.17, 0.15, 0.55, calca, [0.2 * s * largura, 0.32, 0]));
      corpo.add(K.bola(0.2, '#3b2a20', [0.2 * s * largura, 0.07, 0.08], [1, 0.55, 1.35]));
    }
    // tronco e cabeça
    corpo.add(K.bola(0.5, camisa, [0, 0.95, 0], [largura, 1.1, 0.85]));
    corpo.add(K.bola(0.42, pele, [0, 1.72, 0]));
    corpo.add(K.bola(0.44, cabelo, [0, 1.84, -0.06], [1, 0.75, 1]));
    corpo.add(K.olhos(0.42, 1.74, pele));
    corpo.add(K.bola(0.06, '#e88a7a', [0, 1.62, 0.41], [1.6, 0.7, 0.6])); // sorrisinho
    if (chapeu) corpo.add(chapeu);
    g.add(corpo);
    return g;
  }

  const DEFENSORES = {
    coletora: {
      nome: 'Coletora', custo: 50, recarga: 7, vida: 300,
      gera: { primeiro: 6, cada: 16, valor: 25 },           // solta energia de tempos em tempos
      modelo(K) {
        const chapeu = K.grupo();
        chapeu.add(K.cano(0.78, 0.78, 0.06, '#f3d27a', [0, 2.06, 0]));
        chapeu.add(K.cano(0.36, 0.42, 0.3, '#f3d27a', [0, 2.2, 0]));
        chapeu.add(K.cano(0.43, 0.43, 0.08, '#e0604f', [0, 2.12, 0]));
        const g = pessoa(K, { camisa: '#ff8fb1', calca: '#5b7fd1', cabelo: '#7a3b1e', chapeu });
        // pote de vagalumes que brilha
        const braco = K.grupo('braco');
        braco.add(K.cano(0.1, 0.1, 0.55, '#ff8fb1', [0.5, 1.05, 0.15], [0, 0, 0.5]));
        braco.add(K.cano(0.22, 0.2, 0.36, '#bfe8ff', [0.62, 0.78, 0.3], [0, 0, 0], 0.55));
        braco.add(K.bola(0.15, '#ffe46b', [0.62, 0.78, 0.3], [1, 1, 1], { brilho: 1.2, nome: 'brilho' }));
        braco.add(K.cano(0.16, 0.16, 0.06, '#8a5a35', [0.62, 0.98, 0.3]));
        g.getObjectByName('corpo').add(braco);
        return g;
      },
    },
    atirador: {
      nome: 'Atirador', custo: 100, recarga: 7, vida: 300,
      tiro: { cada: 1.4, dano: 20, vel: 7 },                 // vel em quadrados por segundo
      modelo(K) {
        const bone = K.grupo();
        bone.add(K.bola(0.45, '#2f7de1', [0, 1.92, -0.02], [1, 0.62, 1]));
        bone.add(K.caixa(0.6, 0.06, 0.4, '#2f7de1', [0, 1.9, 0.38]));
        const g = pessoa(K, { camisa: '#ffd23f', calca: '#3b4a6b', cabelo: '#2a1a12', chapeu: bone, pele: '#c98a5e' });
        // estilingue
        const braco = K.grupo('braco');
        braco.add(K.cano(0.1, 0.1, 0.6, '#ffd23f', [0.45, 1.1, 0.3], [1.2, 0, 0.3]));
        braco.add(K.cano(0.05, 0.05, 0.5, '#8a5a35', [0.55, 1.2, 0.72], [0.2, 0, 0]));
        braco.add(K.cano(0.04, 0.04, 0.3, '#8a5a35', [0.47, 1.5, 0.76], [0.2, 0, 0.5]));
        braco.add(K.cano(0.04, 0.04, 0.3, '#8a5a35', [0.63, 1.5, 0.76], [0.2, 0, -0.5]));
        g.getObjectByName('corpo').add(braco);
        return g;
      },
      projetil(K) { // a semente que voa
        const g = K.grupo();
        g.add(K.bola(0.24, '#7ddc4a', [0, 0, 0], [1, 1, 1], { brilho: 0.25 }));
        g.add(K.bola(0.1, '#c8f59a', [-0.08, 0.1, 0.12]));
        return g;
      },
    },
    grandao: {
      nome: 'Grandão', custo: 50, recarga: 20, recargaInicial: 12, vida: 4000,
      modelo(K) {
        const g = pessoa(K, { camisa: '#5fae4e', calca: '#6b4b2e', cabelo: '#111', largura: 1.35, pele: '#e0a77f' });
        const braco = K.grupo('braco');
        // escudo de madeira com faixa de metal
        braco.add(K.caixa(1.3, 1.25, 0.18, '#b7773f', [0, 1.0, 0.7]));
        braco.add(K.caixa(1.34, 0.16, 0.22, '#8e98a3', [0, 1.3, 0.7]));
        braco.add(K.caixa(1.34, 0.16, 0.22, '#8e98a3', [0, 0.7, 0.7]));
        g.getObjectByName('corpo').add(braco);
        return g;
      },
    },
  };

  // ---------- tomates (invasores) ----------
  function tomate(K, { r, cor = '#e8322b', bravo = true, extra }) {
    const g = K.grupo();
    for (const [s, nome] of [[-1, 'pe-e'], [1, 'pe-d']]) {
      const pe = K.grupo(nome);
      pe.add(K.cano(0.07 * r, 0.07 * r, 0.5 * r, '#3f8a2c', [0, 0.3 * r, 0]));
      pe.add(K.bola(0.15 * r, '#2f6b22', [0, 0.06 * r, 0.06 * r], [1, 0.6, 1.4]));
      pe.position.x = 0.35 * r * s;
      g.add(pe);
    }
    const corpo = K.grupo('corpo');
    corpo.add(K.bola(r, cor, [0, 1.35 * r, 0], [1.08, 0.9, 1], { brilhoso: true }));
    corpo.add(K.bola(0.22 * r, '#fff', [-0.42 * r, 1.65 * r, 0.65 * r], [1, 0.6, 0.4], { opaco: 0.35 }));
    // folhinhas em estrela
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      corpo.add(K.bola(0.3 * r, '#3c9a2d', [Math.cos(a) * 0.28 * r, 2.15 * r, Math.sin(a) * 0.28 * r], [0.35, 0.12, 1], null, [0, -a + Math.PI / 2, 0]));
    }
    corpo.add(K.cano(0.05 * r, 0.07 * r, 0.3 * r, '#2e7a22', [0, 2.28 * r, 0]));
    corpo.add(K.olhos(r * 0.95, 1.45 * r, cor, { escala: r, bravo }));
    corpo.add(K.bola(0.16 * r, '#5a0f0c', [0, 1.05 * r, 0.9 * r], [1.4, 0.55, 0.4])); // boca
    if (extra) corpo.add(extra(K, r));
    g.add(corpo);
    return g; // de frente para +z, como as pessoas; o jogo vira cada um para o seu lado
  }

  const INVASORES = {
    tomate: { nome: 'Tomate', vida: 190, vel: 0.22, mordida: 60, modelo: K => tomate(K, { r: 0.62 }) },
    cereja: { nome: 'Tomate-cereja', vida: 80, vel: 0.5, mordida: 35, modelo: K => tomate(K, { r: 0.4, cor: '#ff4a3d' }) },
    tomatao: {
      nome: 'Tomatão', vida: 650, vel: 0.15, mordida: 110,
      modelo: K => tomate(K, {
        r: 0.85, cor: '#c8221d',
        extra: (K, r) => { // panela na cabeça
          const g = K.grupo();
          g.add(K.cano(0.62 * r, 0.7 * r, 0.42 * r, '#9aa5b1', [0, 2.1 * r, 0], [0, 0, 0.15], 1, { brilhoso: true }));
          g.add(K.caixa(0.75 * r, 0.08 * r, 0.14 * r, '#6c7680', [0.85 * r, 2.08 * r, 0], [0, 0, 0.15]));
          return g;
        },
      }),
    },
  };

  // ---------- energia que cai do céu ----------
  const ENERGIA = {
    nome: 'Brilho', inicial: 150,
    ceu: { primeiro: 4, cada: [7, 10], valor: 25 },          // de quanto em quanto tempo cai uma (sorteado no intervalo)
    some: 12,                                               // segundos no chão até sumir
    cor: '#ffd23f',
  };

  // ---------- fases ----------
  // cada onda: em (segundos desde o começo) + quantos de cada invasor. `grande` = onda final com aviso.
  const FASES = [
    {
      nome: 'Fase 1 · O quintal', ondas: [
        { em: 22, tomate: 1 }, { em: 42, tomate: 1 }, { em: 58, tomate: 2 }, { em: 76, tomate: 2 },
        { em: 92, tomate: 1, cereja: 1 }, { em: 110, tomate: 3 }, { em: 128, tomate: 2, tomatao: 1 },
        { em: 155, tomate: 5, cereja: 2, tomatao: 1, grande: true },
      ],
    },
    {
      nome: 'Fase 2 · A feira', ondas: [
        { em: 20, tomate: 1 }, { em: 36, cereja: 2 }, { em: 52, tomate: 2 }, { em: 68, tomate: 2, cereja: 1 },
        { em: 86, tomatao: 1, tomate: 1 }, { em: 104, tomate: 3, cereja: 2 }, { em: 122, tomatao: 1, tomate: 3 },
        { em: 150, tomate: 7, cereja: 3, tomatao: 2, grande: true },
      ],
    },
    {
      nome: 'Fase 3 · O molho', ondas: [
        { em: 20, tomate: 1 }, { em: 38, cereja: 1 }, { em: 52, tomate: 2 }, { em: 66, cereja: 2, tomate: 1 }, { em: 80, tomatao: 1, cereja: 1 },
        { em: 96, tomate: 4, cereja: 1 }, { em: 110, tomatao: 2, tomate: 2 }, { em: 124, tomate: 4, cereja: 3 },
        { em: 140, tomatao: 2, tomate: 3, cereja: 2 }, { em: 165, tomate: 9, cereja: 4, tomatao: 3, grande: true },
      ],
    },
  ];

  // ---------- textos e cores do jogo ----------
  const TEXTOS = {
    titulo: ['Ataque', 'dos Tomates'],           // 2ª parte sai embaixo, em amarelo
    frase: 'Pegue as estrelas e defenda o quintal!',
    venceu: ['Quintal', 'salvo!'], venceuTudo: ['Você', 'salvou tudo!'], perdeu: ['Ih, eles', 'invadiram!'],
    fraseVenceu: 'Os tomates viraram molho.', frasePerdeu: 'Tente outro jeito de plantar.',
    ondaGrande: 'Onda gigante!',
  };
  // suco: espirra quando o invasor apanha; mancha: fica no chão quando ele cai; folha: pedacinhos extras
  const CORES = { suco: '#e8322b', mancha: '#c21f1a', folha: '#3c9a2d', tiro: '#7ddc4a', terra: '#8a5a35' };

  const TEMA = { id: 'tomates', nome: 'Ataque dos Tomates', DEFENSORES, INVASORES, ENERGIA, FASES, TEXTOS, CORES };
  if (typeof module !== 'undefined' && module.exports) module.exports = TEMA; else root.TEMA = TEMA;
})(typeof window !== 'undefined' ? window : this);

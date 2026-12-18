// Ambientes por bloco de 10 fases: só visual (cores, texturas desenhadas no código, árvores, clima, mar e luz).
// As regras não mudam. Cada campo ausente usa o valor do Jardim.
(function (root) {
  'use strict';
  // ---------- pincéis para as texturas (recebem contexto 2D, sorteio r() e tamanho) ----------
  function manchas(x, r, w, h, cores, qtd, rmin, rmax, alfa = 0.5) {
    for (let i = 0; i < qtd; i++) { x.globalAlpha = alfa * (0.4 + r() * 0.6); x.fillStyle = cores[(r() * cores.length) | 0]; x.beginPath(); x.ellipse(r() * w, r() * h, rmin + r() * (rmax - rmin), (rmin + r() * (rmax - rmin)) * (0.5 + r() * 0.5), r() * 3, 0, 7); x.fill(); }
    x.globalAlpha = 1;
  }
  function graos(x, r, w, h, cores, qtd, tam = 1.5) { for (let i = 0; i < qtd; i++) { x.fillStyle = cores[(r() * cores.length) | 0]; x.fillRect(r() * w, r() * h, tam * (0.5 + r()), tam * (0.5 + r())); } }
  function capim(x, r, w, h, cores, qtd, l0 = 3, l1 = 8) {
    x.lineWidth = 1.3; for (let i = 0; i < qtd; i++) { const a = r() * w, b = r() * h, l = l0 + r() * (l1 - l0); x.strokeStyle = cores[(r() * cores.length) | 0]; x.beginPath(); x.moveTo(a, b); x.lineTo(a + (r() - 0.5) * 4, b - l); x.stroke(); }
  }
  function cantaria(x, r, w, h, base, junta, bh = 32, vari = 26, trinca = 0.2) {
    x.fillStyle = junta; x.fillRect(0, 0, w, h);
    for (let y = 0, l = 0; y < h; y += bh, l++) {
      let k = -(l % 2) * 28;
      while (k < w) {
        const bw = 44 + r() * 30, g = (r() - 0.5) * vari, [R, G, B] = base.map(c => Math.max(0, Math.min(255, c + g)));
        x.fillStyle = `rgb(${R | 0},${G | 0},${B | 0})`; x.fillRect(k + 3, y + 3, bw - 6, bh - 6);
        x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(k + 3, y + 3, bw - 6, 3);
        for (let i = 0; i < 12; i++) { x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.08)'; x.fillRect(k + 3 + r() * (bw - 8), y + 3 + r() * (bh - 8), 2 + r() * 3, 2 + r() * 3); }
        if (r() < trinca) { x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 1; x.beginPath(); let a = k + 6 + r() * (bw - 12), b = y + 4; x.moveTo(a, b); for (let s = 0; s < 4; s++) { a += (r() - 0.5) * 8; b += (bh - 8) / 4; x.lineTo(a, b); } x.stroke(); }
        k += bw;
      }
    }
  }
  function barranco(x, r, w, h, cores) {
    for (let y = 0; y < h; y += 10 + (r() * 10 | 0)) { x.fillStyle = cores[(r() * cores.length) | 0]; x.fillRect(0, y, w, 22); }
    for (let i = 0; i < 90; i++) { const a = r() * w, b = r() * h, s = 5 + r() * 16; x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.2)' : 'rgba(255,255,255,.12)'; x.beginPath(); x.moveTo(a, b); x.lineTo(a + s, b + s * 0.3); x.lineTo(a + s * 0.6, b + s * 0.8); x.closePath(); x.fill(); }
    graos(x, r, w, h, ['rgba(0,0,0,.22)', 'rgba(255,255,255,.14)'], 900, 2);
  }
  function seixos(x, r, w, h, fundo, cores, qtd = 280) {
    x.fillStyle = fundo; x.fillRect(0, 0, w, h);
    for (let i = 0; i < qtd; i++) { x.fillStyle = cores[(r() * cores.length) | 0]; x.beginPath(); x.ellipse(r() * w, r() * h, 2 + r() * 5, 1.5 + r() * 3, r() * 3, 0, 7); x.fill(); }
  }
  function rachaduras(x, r, w, h, cor, qtd, larg = 2) {
    x.strokeStyle = cor; x.lineCap = 'round';
    for (let i = 0; i < qtd; i++) { let a = r() * w, b = r() * h; x.lineWidth = larg * (0.5 + r()); x.beginPath(); x.moveTo(a, b); for (let s = 0; s < 6; s++) { a += (r() - 0.5) * 40; b += (r() - 0.5) * 40; x.lineTo(a, b); } x.stroke(); }
  }
  const T512 = [0.22, 0.22], T256 = [0.5, 0.5], AREIA = [0.3, 0.3], PAREDE = [3, 2];

  const BIOMAS = [
    { id: 'jardim', nome: 'Jardim', ao: 'ao', cor: '#5fb340' },
    {
      id: 'gelo', nome: 'Terras Geladas', ao: 'às', cor: '#8fc7e6',
      fundo: 0x4f7ea0, raso: 0xc4ebf4, mar: 0x3a7aa2, espuma: 0.8, modo: 1,
      ceu: 0xe8f2ff, chaoLuz: 0x5a6f8a, amb: 1.0, sol: 0xfff6ea, solI: 2.3,
      m: { parede: 0xf4f8fc, pedra: 0xd0dae3, folha: 0x24493f, folha2: 0xe6eef6, folha3: 0x9fd8f0, rocha: 0x9aa7b4, madeira: 0x6a4e38 },
      flores: [0xffffff, 0xd8ecff, 0xb8dcff, 0xffffff], arvore: 'pinheiro', neveTeto: true,
      clima: { tipo: 'neve', n: 320, cor: 0xffffff, tam: 0.09 },
      tx: {
        grama: [512, 512, (x, r, w, h) => { x.fillStyle = '#eef3f8'; x.fillRect(0, 0, w, h); manchas(x, r, w, h, ['#d4e0ea', '#f8fbfd', '#c4d4e2'], 120, 20, 70, 0.6); manchas(x, r, w, h, ['#7a8a62', '#62724a'], 26, 5, 16, 0.5); capim(x, r, w, h, ['#6a7a52', '#8a9a72', '#a8b4b0'], 700, 2, 6); graos(x, r, w, h, ['#ffffff', '#c8d6e2', '#aebccc'], 3200, 1.5); }, T512],
        terra: [256, 256, (x, r, w, h) => { barranco(x, r, w, h, ['#5a5e66', '#6a6e76', '#4e525a', '#767a80']); x.fillStyle = '#f2f6fa'; for (let k = 0; k < w; k += 6) x.fillRect(k, 0, 6, 10 + r() * 18); }, T256],
        areia: [256, 256, (x, r, w, h) => seixos(x, r, w, h, '#8a9098', ['#6a7078', '#a8aeb6', '#eef3f8', '#56606a']), AREIA],
        tijolo: [256, 256, (x, r, w, h) => cantaria(x, r, w, h, [214, 224, 234], '#8a9aaa', 32, 24, 0.15), PAREDE],
      },
    },
    {
      id: 'deserto', nome: 'Dunas do Sol', ao: 'às', cor: '#e8b860',
      fundo: 0x2a98ac, raso: 0x84ecd8, mar: 0x1688a0, espuma: 0.9,
      ceu: 0xffe8c4, chaoLuz: 0x9a7048, amb: 0.8, sol: 0xffe2b0, solI: 3.0, solP: [-10, 12, 4],
      m: { parede: 0xf2dcae, pedra: 0xdcbc84, folha: 0x4f8a42, folha2: 0xc8a860, folha3: 0x6a9a3a, rocha: 0xc8966a, madeira: 0xa07040 },
      flores: [0xff9a3a, 0xffd04a, 0xe8503a, 0xffffff], arvore: 'cacto',
      clima: { tipo: 'poeira', n: 120, cor: 0xf0d8a8, tam: 0.06 },
      tx: {
        grama: [512, 512, (x, r, w, h) => {
          x.fillStyle = '#e6c27e'; x.fillRect(0, 0, w, h); manchas(x, r, w, h, ['#d8b06a', '#f0d098', '#caa060'], 70, 30, 100, 0.5);
          for (let y = 0; y < h; y += 7) { x.strokeStyle = y % 14 ? 'rgba(150,100,50,.18)' : 'rgba(255,240,210,.35)'; x.lineWidth = 2; x.beginPath(); for (let k = 0; k <= w; k += 8) x.lineTo(k, y + Math.sin(k * 0.03 + y * 0.11) * 6); x.stroke(); }
          capim(x, r, w, h, ['#8a8a3a', '#a89a4a', '#6f7a30'], 500, 3, 7); graos(x, r, w, h, ['rgba(120,80,40,.35)', 'rgba(255,250,230,.5)'], 2500, 1.4);
        }, T512],
        terra: [256, 256, (x, r, w, h) => barranco(x, r, w, h, ['#c8783c', '#d88a48', '#b06530', '#e0a060']), T256],
        areia: [256, 256, (x, r, w, h) => { x.fillStyle = '#f4dca8'; x.fillRect(0, 0, w, h); graos(x, r, w, h, ['rgba(190,140,80,.4)', 'rgba(255,255,240,.6)'], 3000, 1.5); }, AREIA],
        tijolo: [256, 256, (x, r, w, h) => cantaria(x, r, w, h, [236, 210, 160], '#a8804e', 28, 22, 0.1), PAREDE],
      },
    },
    {
      id: 'noite', nome: 'Noite de Lua', ao: 'à', cor: '#4a5aa8',
      fundo: 0x0a1630, raso: 0x1f5f78, mar: 0x0c2a4a, espuma: 0.45,
      ceu: 0x8fa8f0, chaoLuz: 0x1c2644, amb: 0.75, sol: 0xb8ccff, solI: 1.8, solP: [8, 14, -4], exp: 1.2,
      m: { grama: 0xb4c8d8, folha: 0x2a6040, folha2: 0x3a6a4a, folha3: 0x2a5038, parede: 0xd8dcea, pedra: 0xb8bccc },
      janela: [0xffb24a, 1.8], flores: [0xc8d8ff, 0xffffff, 0xa8b8ff, 0xffe8a0], arvore: 'normal',
      clima: { tipo: 'vagalume', n: 70, cor: 0xfff07a, tam: 0.12 },
    },
    {
      id: 'coral', nome: 'Mar de Coral', ao: 'ao', cor: '#2ec8d8',
      fundo: 0x16a0c8, raso: 0x7af4e4, mar: 0x0ea2c4, espuma: 1.1,
      ceu: 0xfff4e0, chaoLuz: 0x3a9aa8, amb: 0.9, sol: 0xfff0d8, solI: 2.9,
      m: { parede: 0xfff8ec, pedra: 0xf0d8c4, folha: 0x2f9a4a, folha2: 0x5ec850, folha3: 0x3fae5a, rocha: 0xe8a898, madeira: 0xc89a68 },
      flores: [0xff6a9a, 0xffd04a, 0xff8a4a, 0xffffff], arvore: 'palmeira',
      tx: {
        grama: [512, 512, (x, r, w, h) => { x.fillStyle = '#4fb84a'; x.fillRect(0, 0, w, h); manchas(x, r, w, h, ['#f4e2b0', '#e8d098'], 22, 18, 50, 0.7); manchas(x, r, w, h, ['#3fa83a', '#6fd060', '#58c050'], 80, 20, 60, 0.5); capim(x, r, w, h, ['#3a9a30', '#7ad860', '#2f8a2a', '#9ae878'], 5500, 4, 9); }, T512],
        terra: [256, 256, (x, r, w, h) => { barranco(x, r, w, h, ['#e8a898', '#f0b8a8', '#d89080', '#f8c8b8']); for (let i = 0; i < 140; i++) { x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(r() * w, r() * h, 1 + r() * 3, 0, 7); x.fill(); } }, T256],
        areia: [256, 256, (x, r, w, h) => { x.fillStyle = '#fbf2dc'; x.fillRect(0, 0, w, h); graos(x, r, w, h, ['rgba(220,190,140,.4)', 'rgba(255,255,255,.7)', 'rgba(255,170,170,.3)'], 2800, 1.4); }, AREIA],
      },
    },
    {
      id: 'outono', nome: 'Bosque de Outono', ao: 'ao', cor: '#e07a2a',
      fundo: 0x3a6a78, raso: 0x6ab4a6, mar: 0x285c6c, espuma: 0.8,
      ceu: 0xffdcb4, chaoLuz: 0x5a4434, amb: 0.85, sol: 0xffcf98, solI: 2.6, solP: [-9, 10, 5],
      m: { folha: 0xd8582a, folha2: 0xd8a040, folha3: 0xe8c040, madeira: 0x6a4a30, rocha: 0x9a8f84, parede: 0xf4ead8 },
      flores: [0xe8502a, 0xf0a020, 0xffd040, 0xa8302a], arvore: 'outono',
      clima: { tipo: 'folhas', n: 120, cor: 0xe8782a, tam: 0.11 },
      tx: {
        grama: [512, 512, (x, r, w, h) => { x.fillStyle = '#7a9a3a'; x.fillRect(0, 0, w, h); manchas(x, r, w, h, ['#8aa040', '#6a8a30', '#9a9a3a'], 60, 20, 60, 0.5); capim(x, r, w, h, ['#6a8a30', '#9aa84a', '#5a7a28'], 3500); for (let i = 0; i < 1100; i++) { x.fillStyle = ['#e0642a', '#f0a030', '#c8402a', '#f4c84a', '#a8582a'][(r() * 5) | 0]; x.save(); x.translate(r() * w, r() * h); x.rotate(r() * 6); x.beginPath(); x.ellipse(0, 0, 4, 2, 0, 0, 7); x.fill(); x.restore(); } }, T512],
        terra: [256, 256, (x, r, w, h) => barranco(x, r, w, h, ['#7a5236', '#8a6040', '#6a4630', '#9a7050']), T256],
      },
    },
    {
      id: 'pantano', nome: 'Pântano Sombrio', ao: 'ao', cor: '#5a7a3a',
      fundo: 0x24342c, raso: 0x5a7448, mar: 0x2c4434, espuma: 0.25,
      ceu: 0xd4e4b8, chaoLuz: 0x34442e, amb: 0.9, sol: 0xeaf4cc, solI: 2.1, exp: 1.1,
      m: { folha: 0x4a5a2a, folha2: 0x5a6a32, folha3: 0x6a5a3a, madeira: 0x4a3a2a, rocha: 0x5a665a, parede: 0xc8ccb8, pedra: 0xa8ae98 },
      brilho: 0x6aff9a, flores: [0x9aff9a, 0xd8ffa8, 0x6ad8ff, 0xc8c8a0], arvore: 'morta',
      clima: { tipo: 'vagalume', n: 90, cor: 0x8aff9a, tam: 0.1 },
      tx: {
        grama: [512, 512, (x, r, w, h) => { x.fillStyle = '#4a5f32'; x.fillRect(0, 0, w, h); manchas(x, r, w, h, ['#3a4f28', '#5a6f3a', '#2f4024'], 90, 20, 70, 0.6); manchas(x, r, w, h, ['#2a3a30', '#34483c'], 24, 14, 40, 0.8); capim(x, r, w, h, ['#3a5028', '#6a7f40', '#2a3a20', '#7a8a4a'], 4500, 4, 10); }, T512],
        terra: [256, 256, (x, r, w, h) => barranco(x, r, w, h, ['#3a3a2a', '#4a4632', '#2f2f24', '#56523c']), T256],
        areia: [256, 256, (x, r, w, h) => seixos(x, r, w, h, '#4a4a38', ['#3a3a2c', '#5a5a44', '#6a6a50']), AREIA],
        tijolo: [256, 256, (x, r, w, h) => { cantaria(x, r, w, h, [200, 204, 184], '#5a6048', 32, 30, 0.3); manchas(x, r, w, h, ['#4a6a2a', '#3a5a24'], 30, 6, 22, 0.5); }, PAREDE],
      },
    },
    {
      id: 'fogo', nome: 'Terra do Fogo', ao: 'à', cor: '#e04a1a',
      fundo: 0x24100c, raso: 0xff7a2a, mar: 0x4a1208, espuma: 0, modo: 2,
      ceu: 0xffb08a, chaoLuz: 0x3a1010, amb: 0.65, sol: 0xffb070, solI: 2.2, exp: 1.0,
      m: { parede: 0x5a4c48, pedra: 0x6a5a54, folha: 0x2a2222, folha2: 0x5a3a2a, folha3: 0x3a2a2a, rocha: 0x3a3030, madeira: 0x3a2a20, escuro: 0x1a1414 },
      brilho: 0xff6a1a, lavaPedra: true, flores: [0xff7a2a, 0xffb040, 0xff4a1a, 0x5a4a4a], arvore: 'lava',
      clima: { tipo: 'brasa', n: 170, cor: 0xff8a3a, tam: 0.08 },
      tx: {
        grama: [512, 512, (x, r, w, h) => { x.fillStyle = '#3a3230'; x.fillRect(0, 0, w, h); manchas(x, r, w, h, ['#2a2422', '#4a403c', '#56483e'], 90, 20, 70, 0.6); rachaduras(x, r, w, h, 'rgba(255,110,30,.75)', 26, 2.2); rachaduras(x, r, w, h, 'rgba(255,200,90,.6)', 14, 0.8); graos(x, r, w, h, ['#6a5a50', '#1a1614'], 2500, 1.6); }, T512],
        terra: [256, 256, (x, r, w, h) => { x.fillStyle = '#1e1a1a'; x.fillRect(0, 0, w, h); for (let k = 0; k < w; k += 18) { x.fillStyle = ['#2a2424', '#342c2c', '#221e1e'][(r() * 3) | 0]; x.fillRect(k + 1, 0, 16, h); x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(k + 1, 0, 3, h); } rachaduras(x, r, w, h, 'rgba(255,100,30,.6)', 10, 1.5); }, T256],
        areia: [256, 256, (x, r, w, h) => { x.fillStyle = '#2a2626'; x.fillRect(0, 0, w, h); graos(x, r, w, h, ['#4a4444', '#141212', '#6a5a50'], 3000, 1.6); }, AREIA],
        tijolo: [256, 256, (x, r, w, h) => cantaria(x, r, w, h, [120, 104, 98], '#241c1a', 32, 24, 0.5), PAREDE],
      },
    },
    {
      id: 'tempestade', nome: 'Tempestade', ao: 'à', cor: '#5a6a80',
      fundo: 0x1c2733, raso: 0x4a7486, mar: 0x1a364a, espuma: 1.3,
      ceu: 0xa8b8c8, chaoLuz: 0x283240, amb: 0.65, sol: 0xc8d4e0, solI: 1.5, raio: true,
      m: { grama: 0xa8b8b0, folha: 0x2a5038, folha2: 0x3a6044, folha3: 0x24442e, parede: 0xd4d8dc, pedra: 0xb0b4b8, rocha: 0x7a7f86 },
      janela: [0xffcf7a, 1.1], flores: [0xd8e0e8, 0xffffff, 0xa8b8c8, 0xc8d0d8], arvore: 'pinheiro',
      clima: { tipo: 'chuva', n: 420, cor: 0xbcd4e8, tam: 0.05 },
    },
    {
      id: 'nuvens', nome: 'Cidadela nas Nuvens', ao: 'à', cor: '#f2b8d8',
      fundo: 0x9cc4ec, raso: 0xffffff, mar: 0x9cc4ec, espuma: 0, modo: 3,
      ceu: 0xfff8f0, chaoLuz: 0xb8c8e8, amb: 1.0, sol: 0xfff0d8, solI: 2.6,
      m: { parede: 0xfcfaf4, pedra: 0xece6dc, tinta: 0xe8b830, folha: 0xf2a6c8, folha2: 0x8fc870, folha3: 0xffc8e0, rocha: 0xe0dcd4, madeira: 0x8a6a5a },
      flores: [0xffc8e0, 0xffffff, 0xffe08a, 0xd8c8ff], arvore: 'cerejeira',
      clima: { tipo: 'petalas', n: 130, cor: 0xffb8d8, tam: 0.09 },
      tx: {
        grama: [512, 512, (x, r, w, h) => { x.fillStyle = '#86c860'; x.fillRect(0, 0, w, h); manchas(x, r, w, h, ['#9ad870', '#78b850', '#a8e080'], 70, 20, 60, 0.5); capim(x, r, w, h, ['#6ab048', '#a8e080', '#88c860', '#c8f0a0'], 5000); for (let i = 0; i < 400; i++) { x.fillStyle = ['#ffc8e0', '#ffffff', '#ffd8ea'][(r() * 3) | 0]; x.beginPath(); x.ellipse(r() * w, r() * h, 2.5, 1.5, r() * 3, 0, 7); x.fill(); } }, T512],
        terra: [256, 256, (x, r, w, h) => { barranco(x, r, w, h, ['#e8e4dc', '#f4f0e8', '#dcd6cc', '#fbf8f2']); x.fillStyle = '#e8b830'; x.fillRect(0, 0, w, 6); }, T256],
        areia: [256, 256, (x, r, w, h) => { x.fillStyle = '#f8f6f2'; x.fillRect(0, 0, w, h); manchas(x, r, w, h, ['#e8ecf6', '#ffffff'], 60, 10, 40, 0.6); }, AREIA],
        tijolo: [256, 256, (x, r, w, h) => { cantaria(x, r, w, h, [246, 242, 234], '#c8b890', 32, 10, 0); x.strokeStyle = 'rgba(160,150,140,.25)'; x.lineWidth = 1; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(r() * w, r() * h); x.bezierCurveTo(r() * w, r() * h, r() * w, r() * h, r() * w, r() * h); x.stroke(); } }, PAREDE],
      },
    },
  ];
  const POR_BLOCO = 10;
  const bloco = f => Math.max(0, Math.min(BIOMAS.length - 1, Math.floor(f / POR_BLOCO)));
  const bioma = f => BIOMAS[bloco(f)];
  const bemVindo = b => `Bem-vindo ${b.ao} ${b.nome}`;            // título da transição entre mundos
  // a transição toca na primeira fase de um mundo que ainda não apareceu nesta sessão (recomeçar não repete)
  const abreMundo = (f, visto) => f > 0 && f % POR_BLOCO === 0 && bloco(f) !== visto;
  const B = { BIOMAS, POR_BLOCO, bloco, bioma, bemVindo, abreMundo };
  if (typeof module !== 'undefined' && module.exports) module.exports = B; else root.Biomas = B;
})(typeof self !== 'undefined' ? self : this);

/* Julia-Naruta — dados das fases. wy = distância no caminho (velocidade base 150/s).
 * Fase 1 "Floresta": no alto das árvores, correndo nos galhos e pulando os vãos entre eles.
 * Entrega 1 vai até o pergaminho e um pouco depois. */
(function (root) {
  'use strict';
  const E = [];
  const tronco = (wy, x, w) => E.push({ type: 'tronco', wy, x, w });
  const kunai = (wy, x) => E.push({ type: 'kunai', wy, x });
  const star = (wy, from, alt) => E.push({ type: 'shuriken', wy, from, alt, x: from === 'R' ? 400 : -40 });
  const birds = (wy, x, w) => E.push({ type: 'passaros', wy, x, w: w || 90 });
  const lamen = (wy, x) => E.push({ type: 'lamen', wy, x });
  const chuva = wy => E.push({ type: 'cortina', wy, period: 1.8, onT: 0.45 });
  const hard = () => { E[E.length - 1].hard = true; };   // o último obstáculo só aparece no Impossível

  // galhos: trecho [wy0, wy1] e largura [x0, x1]; entre um e outro, um vão para pular
  const branches = [
    { wy0: 0, wy1: 700, x0: 60, x1: 300 },
    { wy0: 760, wy1: 1250, x0: 70, x1: 290 },
    { wy0: 1310, wy1: 1900, x0: 90, x1: 270 },
    { wy0: 1960, wy1: 2750, x0: 60, x1: 300 },
    { wy0: 2810, wy1: 3300, x0: 50, x1: 210 },     // mais para a esquerda
    { wy0: 3360, wy1: 3950, x0: 150, x1: 310 },    // mais para a direita: ajeite-se no ar
    { wy0: 4010, wy1: 4700, x0: 60, x1: 300 },
    { wy0: 4760, wy1: 5150, x0: 70, x1: 290 },
    // 5150..5750: ponte de cordas entre duas árvores
    { wy0: 5750, wy1: 6000, x0: 80, x1: 280 },
    { wy0: 6060, wy1: 6900, x0: 60, x1: 300 },
    { wy0: 6960, wy1: 7400, x0: 70, x1: 290 },
  ];

  // 1) aquecimento: vãos, troncos e o primeiro lamen
  tronco(400, 180, 240);
  lamen(560, 120);
  tronco(950, 125, 110); tronco(1100, 235, 110);
  tronco(1550, 180, 180);
  lamen(1750, 140);

  // 2) kunais caindo (desviar para o lado) e shurikens (pular baixa / abaixar alta)
  kunai(2100, 120); kunai(2220, 240); kunai(2340, 180);
  star(2500, 'L', 'low');
  kunai(2620, 100); kunai(2620, 260);
  star(2950, 'R', 'high');
  kunai(3100, 130); tronco(3220, 130, 160);
  star(3500, 'L', 'high'); kunai(3650, 230);
  star(3800, 'R', 'low');
  lamen(3900, 230);

  // 3) pássaros em voo rasante (abaixar ou desviar) com troncos
  birds(4150, 120); birds(4300, 240);
  tronco(4450, 180, 240);
  birds(4600, 180, 140);
  kunai(4850, 110); kunai(4900, 250);

  // 4) ponte de cordas que desaba atrás: acelere!
  E.push({ type: 'ponte', wy: 5150, wy1: 5750, x0: 135, x1: 225 });
  lamen(5880, 180);

  // 5) chuva de kunais em ritmo: freie e passe na hora certa
  chuva(6200); chuva(6350); chuva(6500); chuva(6650);
  tronco(6820, 180, 240);

  // extras do Impossível
  kunai(620, 200); hard();
  star(1050, 'L', 'high'); hard();
  kunai(1450, 150); hard(); kunai(1460, 230); hard();
  birds(1800, 200); hard();
  kunai(2450, 200); hard();
  star(2700, 'R', 'low'); hard();
  birds(3000, 120); hard();
  kunai(3450, 260); hard(); star(3700, 'L', 'low'); hard();
  star(4200, 'R', 'high'); hard();
  kunai(4520, 140); hard(); kunai(4520, 240); hard();
  star(4980, 'L', 'high'); hard();
  kunai(5850, 150); hard(); kunai(5900, 220); hard();
  star(6750, 'R', 'high'); hard();
  kunai(7150, 140); hard(); kunai(7180, 230); hard();

  // 6) pergaminho (save) e fim da entrega 1
  E.push({ type: 'pergaminho', wy: 7050, x: 180 });
  E.push({ type: 'fim', wy: 7250 });

  E.sort((a, b) => a.wy - b.wy);
  const PHASES = [{ id: 1, name: 'FLORESTA', entities: E, branches, end: 7250 }];

  const api = { PHASES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Levels = api;
})(typeof window !== 'undefined' ? window : this);

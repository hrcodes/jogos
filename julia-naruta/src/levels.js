/* Julia-Naruta — dados das fases. wy = distância no caminho (velocidade base 150/s).
 * Fase 1 "Floresta": entrega 1 vai até o pergaminho e um pouco depois. */
(function (root) {
  'use strict';
  const E = [];
  const tronco = (wy, x, w) => E.push({ type: 'tronco', wy, x, w });
  const kunai = (wy, x) => E.push({ type: 'kunai', wy, x });
  const star = (wy, from, alt, trig) => E.push({ type: 'shuriken', wy, from, alt, trig, x: from === 'R' ? 400 : -40 });
  const birds = (wy, x, w) => E.push({ type: 'passaros', wy, x, w: w || 90 });
  const lamen = (wy, x) => E.push({ type: 'lamen', wy, x });
  const chuva = (wy, period, offset) => E.push({ type: 'cortina', wy, period, offset, onT: 0.45 });

  // 1) aquecimento: troncos (pular) e o primeiro lamen
  tronco(500, 180, 280);
  tronco(820, 110, 140); tronco(820, 290, 60);
  tronco(1150, 250, 140);
  lamen(1300, 110);
  tronco(1450, 180, 280);
  tronco(1700, 130, 180); tronco(1760, 250, 140);

  // 2) kunais caindo (desviar para o lado) e shurikens (pular baixa / abaixar alta)
  kunai(2100, 120); kunai(2200, 240); kunai(2320, 180);
  star(2550, 'L', 'low');
  kunai(2700, 90); kunai(2700, 270);
  star(2900, 'R', 'high');
  kunai(3050, 180); tronco(3150, 180, 280);
  star(3350, 'L', 'high'); kunai(3480, 130);
  star(3650, 'R', 'low');
  lamen(3800, 250);

  // 3) pássaros em voo rasante (abaixar ou desviar) com troncos
  birds(4050, 120); birds(4250, 240);
  tronco(4400, 180, 280);
  birds(4600, 180, 140);
  kunai(4700, 90); kunai(4760, 270);
  birds(4900, 110); birds(4900, 260);

  // 4) ponte de cordas que desaba atrás: acelere!
  E.push({ type: 'ponte', wy: 5150, wy1: 5750, x0: 135, x1: 225 });
  lamen(5900, 180);

  // 5) chuva de kunais em ritmo: freie e passe na hora certa
  chuva(6150, 1.8, 0); chuva(6300, 1.8, 0.6); chuva(6450, 1.8, 1.2); chuva(6600, 1.8, 0.3);
  tronco(6800, 180, 280);

  // 6) pergaminho (save) e fim da entrega 1
  E.push({ type: 'pergaminho', wy: 7000, x: 180 });
  E.push({ type: 'fim', wy: 7250 });

  E.sort((a, b) => a.wy - b.wy);
  const PHASES = [{ id: 1, name: 'FLORESTA', entities: E, end: 7250 }];

  const api = { PHASES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Levels = api;
})(typeof window !== 'undefined' ? window : this);

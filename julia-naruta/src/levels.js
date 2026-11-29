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
    { wy0: 6960, wy1: 7600, x0: 70, x1: 290 },
    // segunda metade
    { wy0: 7660, wy1: 8300, x0: 60, x1: 300 },
    { wy0: 8360, wy1: 8900, x0: 40, x1: 200 },     // esquerda
    { wy0: 8960, wy1: 9500, x0: 160, x1: 320 },    // direita
    { wy0: 9560, wy1: 9780, x0: 100, x1: 260 },    // galho curto: dois vãos seguidos
    { wy0: 9840, wy1: 10400, x0: 60, x1: 300 },
    // 10400..10800: segunda ponte
    { wy0: 10800, wy1: 11500, x0: 70, x1: 290 },
    { wy0: 11560, wy1: 12200, x0: 60, x1: 300 },
    { wy0: 12260, wy1: 12800, x0: 80, x1: 280 },
    { wy0: 12860, wy1: 13800, x0: 20, x1: 340 },    // arena no alto da árvore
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

  // 6) pergaminho (save) no meio da fase
  E.push({ type: 'pergaminho', wy: 7050, x: 180 });

  // ---- segunda metade: tudo junto ----
  // 7) combos: tronco + shuriken, kunais em par
  tronco(7800, 180, 240); star(7800, 'L', 'high');
  kunai(8000, 110); kunai(8000, 250);
  star(8150, 'R', 'low'); kunai(8250, 180);
  // 8) galhos em zigue-zague com shurikens
  star(8550, 'L', 'high'); tronco(8750, 120, 160);
  kunai(9100, 220); star(9300, 'R', 'low');
  lamen(9620, 180);
  // 9) pássaros e chuva de kunais juntos
  birds(9950, 180, 140);
  chuva(10100); birds(10250, 120); chuva(10330);
  // 10) segunda ponte (mais curta)
  E.push({ type: 'ponte', wy: 10400, wy1: 10800, x0: 140, x1: 220 });
  // 11) shurikens em sequência: alta, baixa, alta
  star(11000, 'L', 'high'); star(11150, 'R', 'low'); star(11300, 'L', 'high');
  kunai(11450, 130);
  // 12) chuva + troncos + kunais
  chuva(11700); tronco(11850, 180, 240); chuva(12000); kunai(12120, 250);
  // 13) último lamen e o pergaminho antes da chefona
  lamen(12400, 180);
  E.push({ type: 'pergaminho', wy: 12600, x: 180 });
  // extras do Impossível na segunda metade
  kunai(7900, 180); hard(); birds(8450, 120); hard(); star(9050, 'L', 'high'); hard();
  kunai(9850, 120); hard(); kunai(9850, 240); hard(); star(10950, 'R', 'low'); hard();
  birds(11600, 180); hard(); star(12300, 'L', 'high'); hard();
  // 14) chefona: Yorukage
  E.push({ type: 'arena', wy: 13000 });

  E.sort((a, b) => a.wy - b.wy);

  /* Fase 2 "Mar": correndo sobre a água (sem vãos). Peixe alto = abaixe, peixe rasante e
   * barbatana = pule, tubarão = saia da sombra ou freie, troncos boiando = pule, correnteza
   * empurra de lado. Entrega 2 vai até o pergaminho do meio. */
  const M = [];
  const log = (wy, x, w, vx) => M.push({ type: 'tronco', wy, x, w, vx: vx || 0 });
  const fish = (wy, from, alt) => M.push({ type: 'peixe', wy, from, alt, x: from === 'R' ? 400 : -40 });
  const fin = (wy, from) => M.push({ type: 'barbatana', wy, from, x: from === 'R' ? 400 : -40 });
  const shark = (wy, x, w) => M.push({ type: 'tubarao', wy, x, w: w || 180 });
  const birds2 = (wy, x, w) => M.push({ type: 'passaros', wy, x, w: w || 90 });
  const lamen2 = (wy, x) => M.push({ type: 'lamen', wy, x });
  const current = (wy, wy1, vx) => M.push({ type: 'correnteza', wy, wy1, vx });
  const hard2 = () => { M[M.length - 1].hard = true; };

  // 1) aquecimento: troncos boiando (alguns andam na correnteza)
  log(450, 180, 200); lamen2(650, 110);
  log(950, 120, 130, 40); log(1200, 240, 130, -40);
  shark(1350, 240, 160);                                    // primeiro tubarão logo no começo
  // 2) barbatanas cortando a água (pule)
  fin(1500, 'L'); fin(1750, 'R'); log(1950, 180, 150, 30); shark(2080, 110, 170); fin(2200, 'L');
  // 3) peixes: alto (abaixe) e rasante (pule)
  fish(2500, 'R', 'high'); fish(2700, 'L', 'low'); fish(2900, 'R', 'high');
  lamen2(3050, 250);
  // 4) correnteza para a direita com tronco e peixe
  current(3250, 3950, 75);
  log(3450, 150, 140); fish(3700, 'L', 'high'); log(3900, 220, 120, -30);
  // 5) pássaros em voo rasante (abaixe) e barbatana
  birds2(4200, 120); birds2(4350, 240); fin(4550, 'R'); birds2(4750, 180, 140);
  // 6) tubarões saltando: saia da sombra (ou freie)
  shark(5050, 110, 180); shark(5350, 250, 180); log(5550, 180, 200); shark(5800, 180, 200);
  // 7) correnteza para a esquerda com peixes
  current(6000, 6500, -75); fish(6150, 'L', 'low'); fish(6350, 'R', 'high');
  lamen2(6550, 180);
  // extras do Impossível
  fin(800, 'R'); hard2(); fish(1350, 'L', 'high'); hard2(); shark(2350, 250, 160); hard2();
  fin(3250, 'R'); hard2(); birds2(4050, 200); hard2(); fish(5200, 'L', 'low'); hard2();
  fin(5650, 'L'); hard2(); shark(6250, 250, 160); hard2();
  // 8) pergaminho do meio
  M.push({ type: 'pergaminho', wy: 6750, x: 180 });

  // ---- segunda metade: tudo junto ----
  // 9) troncos em fila andando e barbatanas
  log(7050, 120, 130, 50); fin(7200, 'R'); log(7350, 240, 130, -50); fin(7500, 'L');
  // 10) peixes em sequência: alto, rasante, alto
  fish(7750, 'L', 'high'); fish(7900, 'R', 'low'); fish(8050, 'L', 'high');
  lamen2(8250, 120);
  // 11) tubarões dentro da correnteza, tronco no fim
  current(8450, 9250, 70); shark(8650, 110, 170); shark(8950, 260, 160); log(9150, 180, 160);
  // 12) pássaros e peixes juntos
  birds2(9450, 120); fish(9600, 'R', 'low'); birds2(9750, 240); fin(9900, 'L');
  // 13) tubarões em zigue-zague
  shark(10150, 250, 200); shark(10400, 110, 200); shark(10650, 250, 200);
  // 14) correnteza forte para a esquerda com troncos, barbatana e peixe
  current(10850, 11450, -90); log(11000, 200, 120, 40); fin(11200, 'R'); fish(11350, 'L', 'high');
  // 15) último lamen e o pergaminho antes da chefona
  lamen2(11550, 180);
  M.push({ type: 'pergaminho', wy: 11750, x: 180 });
  // extras do Impossível na segunda metade
  fish(7350, 'R', 'high'); hard2(); shark(7650, 180, 160); hard2(); fin(8150, 'R'); hard2();
  fish(9050, 'L', 'low'); hard2(); shark(9300, 250, 150); hard2(); birds2(10000, 180); hard2();
  fin(10500, 'L'); hard2(); fish(11100, 'R', 'low'); hard2();
  // 16) chefona: Momohana
  M.push({ type: 'arena', wy: 12000 });
  M.sort((a, b) => a.wy - b.wy);

  const PHASES = [
    { id: 1, name: 'FLORESTA', entities: E, branches, end: 13000 },
    { id: 2, name: 'MAR', entities: M, bounds: [24, 336], water: true, boss: 'momo', end: 12000 },
  ];

  const api = { PHASES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Levels = api;
})(typeof window !== 'undefined' ? window : this);

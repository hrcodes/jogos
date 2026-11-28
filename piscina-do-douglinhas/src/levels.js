/* Fases do Piscina do Douglinhas. x = posição no mundo (px lógicos).
 * Tipos: pr (caixa, stack = andar), chamado (cai do teto), deploy (foguete),
 * cafe, gartic, rollback, sp (value), checkpoint. `alt` = altura do item acima do chão. */
(function (root) {
  'use strict';

  const PHASES = [
    {
      id: 1, name: 'Daily', subtitle: 'Open space', prize: 'Toquinha', scene: 'office',
      guard: 'Sem toquinha não entra!',
      end: 7000,
      entities: [
        { type: 'sp', x: 560, value: 1, alt: 10 },
        { type: 'pr', x: 800 },
        { type: 'sp', x: 1080, value: 2, alt: 70 },
        { type: 'pr', x: 1300 }, { type: 'pr', x: 1344 },
        { type: 'chamado', x: 1620 },
        { type: 'cafe', x: 1880, alt: 40 },
        { type: 'pr', x: 2120 }, { type: 'pr', x: 2120, stack: 1 },
        { type: 'deploy', x: 2500 },
        { type: 'pr', x: 2760 }, { type: 'sp', x: 2771, value: 3, alt: 70 },
        { type: 'chamado', x: 3020 }, { type: 'chamado', x: 3130, trigger: 140 },
        { type: 'gartic', x: 3360, alt: 30 },
        { type: 'checkpoint', x: 3560 },
        { type: 'deploy', x: 3820 },
        { type: 'pr', x: 4000 }, { type: 'pr', x: 4000, stack: 1 }, { type: 'pr', x: 4044 },
        { type: 'sp', x: 4250, value: 5, alt: 110 },
        { type: 'chamado', x: 4420 }, { type: 'chamado', x: 4500, trigger: 120 },
        { type: 'deploy', x: 4820 }, { type: 'pr', x: 4960 },
        { type: 'rollback', x: 5200, alt: 90 },
        { type: 'chamado', x: 5420 }, { type: 'pr', x: 5480 },
        { type: 'deploy', x: 5760 },
        { type: 'pr', x: 5980 }, { type: 'pr', x: 5980, stack: 1 }, { type: 'pr', x: 6024 },
        { type: 'sp', x: 6230, value: 8, alt: 140 },
        { type: 'chamado', x: 6380 }, { type: 'chamado', x: 6470, trigger: 130 },
        { type: 'sp', x: 6700, value: 3, alt: 10 },
      ],
    },
    { id: 2, name: 'Reunião', subtitle: 'Call que podia ser um e-mail', prize: 'Óculos de natação', soon: true },
    { id: 3, name: 'Pipeline', subtitle: 'CI/CD', prize: 'Boias de braço', soon: true },
    { id: 4, name: 'Sexta, 17h59', subtitle: 'Produção em alerta', prize: 'Pé de pato', soon: true },
    { id: 5, name: 'Quintal do Douglas', subtitle: 'A piscina!', prize: 'Boia de patinho', soon: true },
  ];

  const api = { PHASES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Levels = api;
})(this);

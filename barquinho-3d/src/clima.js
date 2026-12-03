/* Um clima por fase: céu (horizonte, meio, topo), brilho do sol ou da lua, água (fundo, meio, raso),
 * luzes [cor, força], pedras [topo, molhada, média, seca] e o que enfeita as margens. */
'use strict';
const CLIMAS = [
  { ceu: ['#ffe0bd', '#7fd0ee', '#2384d6'], brilho: [1, .7, .4], agua: [[.002, .105, .235], [.004, .3, .42], [.07, .66, .62]], espuma: [1, 1, 1],
    luz: ['#ffe2b0', 3.1], ar: ['#dff3ff', '#2a9aa8', 1.9], apoio: 1.7, nuvem: '#ffffff', pedra: ['#7dbb3f', '#574a5e', '#8d7878', '#c9a78c'], margem: 'palma' },
  { ceu: ['#fff3c4', '#a9e3cf', '#45acc9'], brilho: [1, .85, .4], agua: [[.004, .11, .1], [.01, .29, .24], [.22, .62, .34]], espuma: [1, 1, .95],
    luz: ['#fff0b8', 3.1], ar: ['#f2ffe6', '#3a9a6a', 1.9], apoio: 1.6, nuvem: '#fffdf0', pedra: ['#5fae3c', '#4a4a3a', '#7a735a', '#b5a078'], margem: 'palma' },
  { ceu: ['#ffb070', '#ff8d8a', '#6a5bc9'], brilho: [1, .5, .2], agua: [[.01, .05, .17], [.02, .18, .33], [.3, .42, .48]], espuma: [1, .88, .82],
    luz: ['#ffb071', 3.2], ar: ['#ffd9d2', '#4a5aa8', 1.7], apoio: 1.5, nuvem: '#ffc9b0', pedra: ['#ff9478', '#6d3f5c', '#a85c6e', '#e8b48a'], margem: 'palma' },
  { ceu: ['#f4fbff', '#bfe4f5', '#68aee0'], brilho: [.7, .8, .9], agua: [[.008, .1, .18], [.02, .29, .4], [.4, .78, .84]], espuma: [1, 1, 1],
    luz: ['#fff6e6', 2.7], ar: ['#ffffff', '#7cc4e0', 2], apoio: 1.3, nuvem: '#ffffff', pedra: ['#ffffff', '#3f8fb8', '#8fd0e6', '#d4effa'], margem: 'gelo', cai: 'neve' },
  { ceu: ['#4a64b0', '#263a82', '#0b1440'], brilho: [.45, .55, .9], agua: [[.002, .018, .07], [.006, .06, .17], [.03, .36, .48]], espuma: [.62, .74, 1],
    luz: ['#b9ccff', 2.5], ar: ['#8fa8ff', '#1d3d78', 1.9], apoio: 1.5, nuvem: '#6f82c4', pedra: ['#5f9a5a', '#3a3558', '#665f8a', '#9a92b8'], margem: 'navio', estrelas: 1.5, lanterna: 30 },
  { ceu: ['#c9b28a', '#5f7078', '#272c42'], brilho: [.5, .5, .25], agua: [[.004, .04, .06], [.01, .13, .15], [.12, .42, .34]], espuma: [.86, .92, .86],
    luz: ['#ffe0a8', 2.3], ar: ['#c4d4dc', '#2d5a5a', 1.7], apoio: 1.5, nuvem: '#6c7280', pedra: ['#6d7a4c', '#2c2736', '#544a5c', '#8a7a78'], margem: 'pico', cai: 'chuva', raios: true, lanterna: 14 },
  { ceu: ['#ff9a52', '#b8404a', '#3a1636'], brilho: [1, .4, .12], agua: [[.035, .008, .05], [.1, .022, .085], [.8, .2, .03]], espuma: [1, .74, .5],
    luz: ['#ffab6a', 2.9], ar: ['#ffc2a4', '#6a1f2e', 1.9], apoio: 1.6, nuvem: '#7a3a48', pedra: ['#ff7a2e', '#2a1a2a', '#523440', '#7d5450'], margem: 'vulcao', cai: 'neve', corCai: '#ffb45e', lanterna: 14 },
];

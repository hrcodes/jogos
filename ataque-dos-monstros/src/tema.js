/* Quem é quem no jogo: números, textos e cores. O desenho de cada um está em modelos.js (feito em oficina/). */
(function (root) {
  'use strict';
  const { FASES, ESTREIAS, NIVEIS } = root.Fases || (typeof require !== 'undefined' ? require('./fases.js') : {});

  // vel em quadrados por segundo; mordida em vida por segundo; recarga em segundos
  // desde: fase em que chega; limite: quantos por fase (maisEm: a partir dessa fase, mais um)
  // niveis: o que muda do nível 2 ao 6 (em que fase, ver fases.js); no 6 ele ganha outro nome. Do 4 em diante, vazio: chega do banco
  const DEFENSORES = {
    abajur: { nome: 'Abajur', oque: 'dá luz', dica: 'Dá luz para chamar os outros. Ponha lá atrás, perto da cama.', custo: 50, recarga: 7, vida: 300, gera: { primeiro: 6, cada: 12, valor: 25 }, escala: 0.78, fraseNivel: 'Dá luz mais rápido.', niveis: [
      ...[11.5, 11].map(cada => ({ gera: { primeiro: 6, cada, valor: 25 } })), {}, {}, {}] },
    soldado: { nome: 'Soldadinho', oque: 'atira rolhas', dica: 'Atirador: acerta só a linha dele. Ponha atrás do Urso.', custo: 100, recarga: 5, vida: 300, tiro: { cada: 1.4, dano: 20, vel: 7 }, escala: 0.8, fraseNivel: 'As rolhas batem mais forte.', niveis: [
      ...[22, 24].map(dano => ({ tiro: { cada: 1.4, dano, vel: 7 } })), {}, {}, {}] },
    urso: { nome: 'Urso', oque: 'segura os monstros', dica: 'Tanque: só defende e demora a cair. Ponha na frente.', custo: 50, recarga: 20, recargaInicial: 10, vida: 4000, segura: true, escala: 0.76, fraseNivel: 'Aguenta mais mordidas.', niveis: [
      ...[4600, 5200].map(vida => ({ vida })), {}, {}, {}] },
    robo: { nome: 'Robô', oque: 'soca quem chega perto', dica: 'Lutador: soca forte, mas só quem chega perto.', frase: 'Soca forte quem chega perto.', desde: 6, limite: 2, custo: 125, recarga: 8, vida: 1200, soco: { alcance: 1.7, dano: 95, cada: 1.3 }, escala: 0.8 },
    lanterna: { nome: 'Lanterna', oque: 'ilumina a linha inteira', dica: 'Acerta todos da linha de uma vez. Boa contra bando.', frase: 'O facho acerta a linha inteira.', desde: 10, limite: 2, custo: 150, recarga: 10, vida: 300, facho: { dano: 13, cada: 0.6 }, escala: 0.78 },
    foguete: { nome: 'Foguete', oque: 'limpa uma linha', dica: 'Uso único: limpa a linha inteira. Guarde para o aperto.', frase: 'Decola e limpa a linha!', desde: 16, limite: 1, custo: 150, recarga: 10, vida: 600, lanca: { espera: 1.3, dano: 1500 }, escala: 0.8 },
  };
  const AJUDAS = {
    pocao: { nome: 'Poção Soneca', oque: 'deixa os monstros lentos', dica: 'Deixa os monstros lentos por 9 segundos.', frase: 'Deixa todos os monstros lentos.', desde: 2, limite: 1, maisEm: 18, dura: 9, fator: 0.4 },
    raio: { nome: 'Super Rolha', oque: 'tiros com o dobro da força', dica: 'Brinquedos batem em dobro por 9 segundos.', frase: 'Seus brinquedos batem em dobro.', desde: 4, limite: 1, maisEm: 24, dura: 9, dano: 2 },
  };
  // na ordem em que estreiam, do mais fraco para o mais forte
  const INVASORES = {
    fantasminha: { nome: 'Fantasminha', boneco: 'fantasma', vida: 80, vel: 0.42, mordida: 35, escala: 0.56, flutua: true },
    fantasma: { nome: 'Fantasma', frase: 'Anda devagar, mas vem em bando.', vida: 190, vel: 0.2, mordida: 60, escala: 0.84, flutua: true },
    morcego: { nome: 'Morcego', frase: 'Rápido, e voa por cima do Urso!', vida: 110, vel: 0.4, mordida: 50, escala: 0.8, flutua: true, voa: true },
    abobora: { nome: 'Abóbora', frase: 'Casca grossa e mordida forte.', vida: 360, vel: 0.22, mordida: 90, escala: 0.86 },
    mula: { nome: 'Mula sem cabeça', frase: 'Passa galopando. Não pisque!', vida: 300, vel: 0.42, mordida: 80, escala: 0.92, galopa: true },
    esqueleto: { nome: 'Esqueleto', frase: 'Desmonta… e levanta de novo.', vida: 320, vel: 0.22, mordida: 80, escala: 0.9, remonta: { vida: 0.6, espera: 2 } },
    // daqui para baixo, só o que o menu mostra: a força e os poderes chegam do banco para quem comprou (completa)
    mumia: { nome: 'Múmia', escala: 0.88 },
    aranha: { nome: 'Aranha', escala: 0.8 },
    bruxa: { nome: 'Bruxa', escala: 0.86, flutua: true },
    lobo: { nome: 'Lobo Mau', escala: 0.88 },
    cuca: { nome: 'Cuca', escala: 0.86 },
    palhaco: { nome: 'Palhaço', escala: 0.86 },
    vampiro: { nome: 'Vampiro', escala: 0.88 },
    franken: { nome: 'Frankenstein', escala: 0.92 },
    boitata: { nome: 'Boitatá', escala: 0.84 },
    papao: { nome: 'Bicho-Papão', escala: 0.87 },
    rei: { nome: 'Rei Papão', boneco: 'papao', escala: 1.25, chefe: true },
  };
  const ENERGIA = { nome: 'Luz', inicial: 150, ceu: { primeiro: 4, cada: [7, 10], valor: 25 }, some: 12, cor: '#ffd23f' };

  const TEXTOS = {
    titulo: ['Ataque', 'dos Monstros'], frase: 'Proteja o sono da criança!',
    venceu: ['Dormiu', 'em paz!'], venceuTudo: ['Amanheceu!', 'Você venceu'], perdeu: ['Buuu!', 'Acordou'],
    fraseVenceu: 'Nenhum monstro chegou na cama.', fraseVenceuTudo: 'O Rei Papão voltou para o armário.', frasePerdeu: 'Um monstro chegou na cama.', ondaGrande: 'Lá vêm eles!',
  };
  const CORES = { suco: '#b9a4ff', fumaca: '#e9e2ff', tiro: '#e2ac74', pano: '#ffd9a0', raiva: '#ff3b2f' };

  // cor do tapete e da luz do armário em cada noite
  const CLIMAS = [
    { tapete: ['#7fb2f5', '#a5cdfc'], borda: '#f7a8c4', armario: '#8dff5a', parede: '#ffffff' }, { tapete: ['#8f9bf2', '#b4bcff'], borda: '#ffc27a', armario: '#ff8a3c', parede: '#ffd9e6' },
    { tapete: ['#6fc3b8', '#9adfd2'], borda: '#ffe08a', armario: '#ffe14a', parede: '#c9fff0' }, { tapete: ['#a08be6', '#c4b2ff'], borda: '#ff9ab8', armario: '#5ad0ff', parede: '#d9d0ff' },
    { tapete: ['#d987b5', '#f3b0d2'], borda: '#a5cdfc', armario: '#ff3d5e', parede: '#ffc4d6' }, { tapete: ['#6d86d8', '#93a9f0'], borda: '#b98cff', armario: '#c14bff', parede: '#b9b4ff' },
  ];

  // junta a parte paga { fases, monstros, niveis }, que o banco só manda para quem comprou. Devolve se deu certo; pela metade, não mexe em nada
  function completa(p) {
    const gratis = FASES.findIndex(f => f.paga), falta = FASES.length - gratis;
    if (gratis < 0) return true;
    if (!p || !Array.isArray(p.fases) || p.fases.length !== falta || !p.fases.every(f => f && Array.isArray(f.ondas) && f.nivel) || !p.monstros || !p.niveis) return false;
    if (!Object.keys(INVASORES).every(k => INVASORES[k].vida || (p.monstros[k] && ['vida', 'vel', 'mordida'].every(n => p.monstros[k][n] > 0))) || !Object.keys(DEFENSORES).filter(k => DEFENSORES[k].niveis).every(k => Array.isArray(p.niveis[k]) && p.niveis[k].length === 3)) return false;
    p.fases.forEach((f, i) => { FASES[gratis + i] = f; });
    for (const k in INVASORES) if (p.monstros[k]) Object.assign(INVASORES[k], p.monstros[k]);
    for (const k in p.niveis) if (DEFENSORES[k] && DEFENSORES[k].niveis) DEFENSORES[k].niveis.splice(2, 3, ...p.niveis[k]);
    return true;
  }

  const TEMA = { id: 'monstros', nome: 'Ataque dos Monstros', DEFENSORES, AJUDAS, INVASORES, ENERGIA, FASES, ESTREIAS, NIVEIS, TEXTOS, CORES, CLIMAS, completa };
  if (typeof module !== 'undefined' && module.exports) module.exports = TEMA; else root.TEMA = TEMA;
})(typeof window !== 'undefined' ? window : globalThis);

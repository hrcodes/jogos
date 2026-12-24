/* Tutorial da fase 1 e a lição de cada presente (na fase em que ele chega): lições em ordem. Cada uma diz o que mostrar (foco), o que pode ser feito (so) e quando acabou.
 * Sem desenho: o main.js lê o passo atual e chama avanca() a cada quadro. Durante as lições J.calmo segura as ondas. */
(function (root) {
  'use strict';
  const L = root.Logica || (typeof require !== 'undefined' ? require('./logica.js') : null);
  const LINHA = 2;
  const tem = (J, tipo) => J.defs.some(d => d.tipo === tipo);
  const pronto = (J, tipo) => { J.recarga[tipo] = 0; J.energia = Math.max(J.energia, J.tema.DEFENSORES[tipo].custo); };

  // pausa: os monstros param enquanto ensina (o toque vale). botao: espera o toque nele. so: o único brinquedo e lugar que valem (texto2: depois de escolher)
  const PASSOS = [
    { id: 'cama', pausa: true, botao: 'Vamos!', foco: 'cama', texto: 'Shhh… Não deixe nenhum monstro chegar na cama!' },
    { id: 'estrela', pausa: true, foco: 'gota', texto: 'Toque na estrela para ganhar luz.',
      entra: J => { const g = L.soltaGota(J, 3, LINHA, 25, 'ceu'); g.idade = g.queda; return [{ tipo: 'gota', g }]; },
      feito: J => !J.gotas.length },
    { id: 'abajur', pausa: true, so: { tipo: 'abajur', l: LINHA, c: 0 }, texto: 'O Abajur dá luz. Toque nele!', texto2: 'Agora toque aqui.',
      entra: J => { pronto(J, 'abajur'); }, feito: J => tem(J, 'abajur') },
    { id: 'soldado', pausa: true, so: { tipo: 'soldado', l: LINHA, c: 1 }, texto: 'Um fantasma! Chame o Soldadinho.', texto2: 'Ele só atira reto: ponha na linha do fantasma.',
      entra: J => { pronto(J, 'soldado'); return [{ tipo: 'surgiu', inv: L.poeMonstro(J, 'fantasma', LINHA, 8) }]; }, feito: J => tem(J, 'soldado') },
    { id: 'atira', texto: 'Boa! Ele atira sozinho.', feito: J => !J.invs.length || J.invs[0].vida <= 130 },
    { id: 'urso', pausa: true, so: { tipo: 'urso', l: LINHA, c: 4 }, texto: 'O Urso segura os monstros com o escudo.', texto2: 'Ponha na frente do Soldadinho.',
      entra: J => { pronto(J, 'urso'); }, feito: J => tem(J, 'urso') },
    { id: 'vence', texto: 'Agora espere o fantasma sumir.', feito: J => !J.invs.length },
    { id: 'linhas', pausa: true, botao: 'Entendi', foco: 'tapete', texto: 'Eles vêm pelas 5 linhas. Se um só passar, a criança acorda!' },
    { id: 'rapido', pausa: true, botao: 'Jogar', foco: 'rapido', texto: 'Com pressa? Acelere aqui.' },
    { id: 'fim', entra: J => { J.calmo = false; J.energia = Math.max(J.energia, 150); for (const k in J.recarga) J.recarga[k] = 0; } },
  ];

  // presentes: uma demonstração curta. No fim os monstros da lição somem e a fase começa com a luz normal.
  // O brinquedo ensinado fica no tapete e conta no limite; a ajuda e o foguete voltam, porque foram gastos na lição
  const monstros = (J, ...xs) => xs.map(x => ({ tipo: 'surgiu', inv: L.poeMonstro(J, 'fantasma', LINHA, x) }));
  const brinquedo = (tipo, c, xs, texto, texto2, depois) => [
    { id: tipo, pausa: true, so: { tipo, l: LINHA, c }, texto, texto2, entra: J => { pronto(J, tipo); return monstros(J, ...xs); }, feito: J => tem(J, tipo) },
    { id: 'olha', texto: depois, feito: J => !J.invs.length }];
  const ajuda = (k, prepara, texto, depois) => [
    { id: k, pausa: true, ajuda: k, foco: 'ajuda-' + k, texto, entra: prepara, feito: J => J.efeito[k] > 0 },
    { id: 'olha', texto: depois, feito: J => J.efeito[k] < J.tema.AJUDAS[k].dura - 4.5 }];
  const PRESENTES = {
    pocao: ajuda('pocao', J => monstros(J, 6, 7.5), 'Muitos monstros? Toque na poção!', 'Olha só: eles ficam bem lentos.'),
    raio: ajuda('raio', J => { pronto(J, 'soldado'); const { def } = L.planta(J, 'soldado', LINHA, 1); return [{ tipo: 'plantou', def }, ...monstros(J, 6, 7.5)]; }, 'Toque no raio para atirar mais forte!', 'Cada rolha vale por duas.'),
    robo: brinquedo('robo', 3, [5.2], 'O Robô soca forte. Toque nele!', 'Ponha perto do monstro.', 'Ele só soca quem chega perto.'),
    lanterna: brinquedo('lanterna', 1, [5, 6.2, 7.4], 'A Lanterna ilumina a linha. Toque nela!', 'Ponha atrás, longe deles.', 'O facho acerta todos de uma vez.'),
    foguete: brinquedo('foguete', 1, [4, 5.2, 6.4, 7.6], 'Linha cheia? Chame o Foguete!', 'Ponha na linha deles.', 'Ele limpa a linha e vai embora.'),
  };
  const fimDoPresente = (k, antes) => ({ id: 'fim', entra: J => {
    const ev = J.invs.splice(0).map(inv => ({ tipo: 'morreu', inv }));
    J.tiros.splice(0).forEach(tiro => ev.push({ tipo: 'tiroSumiu', tiro }));
    for (const def of J.defs.filter(d => J.tema.AJUDAS[k] || J.tema.DEFENSORES[d.tipo].lanca)) { L.remove(J, def.l, def.c); ev.push({ tipo: 'guardou', def }); }   // o soldadinho da lição do raio, ou o foguete se pulou antes de decolar
    for (const a in J.efeito) J.efeito[a] = 0;
    J.calmo = false; J.energia = antes.energia; J.recarga = antes.recarga;
    if (J.tema.AJUDAS[k] || J.tema.DEFENSORES[k].lanca) J.restam[k] = antes.restam[k];
    return ev; } });

  const passo = T => T.passos[T.i];
  const acabou = T => T.i >= T.passos.length - 1;
  function novo(J, presente) {
    const antes = { energia: J.energia, recarga: { ...J.recarga }, restam: { ...J.restam } };
    J.calmo = true; const T = { i: 0, ok: false, passos: presente ? [...PRESENTES[presente], fimDoPresente(presente, antes)] : PASSOS }; T.eventos = entra(T, J); return T; }
  function entra(T, J) { T.ok = false; const p = passo(T); return (p.entra && p.entra(J)) || []; }
  // confere a lição atual; devolve os eventos para desenhar (null se nada mudou)
  function avanca(T, J) {
    if (acabou(T)) return null;
    const p = passo(T);
    if (!(p.botao ? T.ok : p.feito(J))) return null;
    T.i++; return entra(T, J);
  }
  function pula(T, J) { T.i = T.passos.length - 1; return entra(T, J); }
  // o que a lição deixa colocar agora
  const pode = (T, tipo, l, c) => { if (acabou(T)) return true; const s = passo(T).so; return !!s && s.tipo === tipo && (l === undefined || (s.l === l && s.c === c)); };

  const podeAjuda = (T, k) => acabou(T) || passo(T).ajuda === k;

  const api = { PASSOS, PRESENTES, podeAjuda, novo, passo, acabou, avanca, pula, pode };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Tutorial = api;
})(typeof window !== 'undefined' ? window : globalThis);

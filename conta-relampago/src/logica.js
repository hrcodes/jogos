/* As contas do Conta Relâmpago: fases, sorteio e relatório. Sem tela, para dar para testar.
 * Mudar o sorteio (sorteia, plano, mostra ou uma fase) muda as contas dos desafios já enviados: aumente VERSAO, e o link antigo vira um jogo comum. */
(function (root) {
  'use strict';
  const VERSAO = 1;
  // número aleatório que se repete a partir da mesma semente: é o que faz o amigo receber as mesmas contas
  function dado(semente) {
    let s = semente >>> 0;
    const r = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    r.de = (a, b) => a + Math.floor(r() * (b - a + 1));          // inteiro de a até b
    r.um = l => l[Math.floor(r() * l.length)];
    r.mistura = l => { const c = [...l]; for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c; };
    return r;
  }

  /* Uma conta: { tipo, chave, ... }. `chave` diz se é a mesma conta (3 × 7 e 7 × 3 são).
   *   igual  { t: '7 + 5', v: 12, e: [erros que enganam] }
   *   falta  { t: '7 + ? = 12', v: 5, e }
   *   maior  { a: '6 × 7', b: '5 × 9', va, vb } */
  const par = (a, b) => (a < b ? `${a},${b}` : `${b},${a}`);
  const vira = (r, a, b) => (r() < 0.5 ? [a, b] : [b, a]);
  const vezes = (r, t, n) => {
    const [a, b] = vira(r, t, n), v = t * n;
    const e = t === 0 ? [n, n, 1] : t === 1 ? [n + 1, n - 1, 1] : [v + t, v - t, v + n, v - n, v + 1, v - 1, v + 2];
    return { tipo: 'igual', chave: `x${par(t, n)}`, t: `${a} × ${b}`, v, e };
  };

  // p vai de 0 (começo) a 1 (fim da fase): os números crescem. v é a variação (qual tabuada, qual sinal), igual para os dois na tela dividida
  const FASES = [
    { nome: 'Soma', sinal: '+', cor: ['#1971c2', '#0b3d78'], tempo: 6, vars: [0], conta(r, p) {
      const m = 9 + Math.round(6 * p), a = r.de(1, m), b = r.de(2, m), v = a + b;
      return { tipo: 'igual', chave: `+${par(a, b)}`, t: `${a} + ${b}`, v, e: [v + 1, v - 1, v + 2, v - 2, v > 15 ? v + 10 : v + 1] };
    } },
    { nome: 'Subtração', sinal: '−', cor: ['#c2255c', '#771240'], tempo: 6.5, vars: [0], conta(r, p) {
      const a = r.de(5, 12 + Math.round(12 * p)), b = r.de(1, a - 1), v = a - b;
      return { tipo: 'igual', chave: `-${a},${b}`, t: `${a} − ${b}`, v, e: [v + 1, v - 1, v + 2, v - 2] };
    } },
    { nome: 'Tabuada do 1 ao 5', sinal: '×', cor: ['#087f5b', '#044a35'], tempo: 6.5, vars: [1, 2, 3, 4, 5], conta: (r, p, t) => vezes(r, t, r.de(t === 1 ? 2 : 1, 10)) },
    { nome: 'Tabuada do 6 ao 10 e do zero', sinal: '×', cor: ['#d9480f', '#862a05'], tempo: 7.5, vars: [0, 6, 7, 8, 9, 10], conta: (r, p, t) => vezes(r, t, r.de(t ? 1 : 2, 10)) },
    { nome: 'Divisão', sinal: '÷', cor: ['#5f3dc4', '#3b1d8f'], tempo: 8, vars: [0], conta(r, p) {
      const b = r.de(2, 6 + Math.round(4 * p)), v = r.de(1, 10), a = b * v;
      return { tipo: 'igual', chave: `/${a},${b}`, t: `${a} ÷ ${b}`, v, e: [v + 1, v - 1, v + 2, v - 2, b] };
    } },
    { nome: 'Número escondido', sinal: '?', cor: ['#0c8599', '#064b57'], tempo: 9, vars: ['+', '−', '×'], conta(r, p, s) {
      let a, v, t;
      if (s === '+') { a = r.de(2, 12 + Math.round(8 * p)); v = r.de(2, 12); t = `${a} + ? = ${a + v}`; }
      else if (s === '−') { v = r.de(2, 10); a = v + r.de(1, 10 + Math.round(5 * p)); t = `${a} − ? = ${a - v}`; }
      else { a = r.de(2, 6 + Math.round(3 * p)); v = r.de(2, 10); t = `${a} × ? = ${a * v}`; }
      return { tipo: 'falta', chave: `?${t}`, t, v, e: [v + 1, v - 1, v + 2, v - 2] };
    } },
    { nome: 'Qual é maior', sinal: '>', cor: ['#2b8a3e', '#0f4a1c'], tempo: 10, vars: ['+', '×'], conta(r, p, s) {
      for (;;) {
        const lado = () => (s === '+' ? [r.de(3, 14 + Math.round(10 * p)), r.de(3, 14)] : [r.de(2, 6 + Math.round(3 * p)), r.de(2, 9)]);
        const A = lado(), B = lado(), f = ([a, b]) => (s === '+' ? a + b : a * b), va = f(A), vb = f(B);
        if (va === vb || Math.abs(va - vb) > 8) continue;
        const chave = `>${s}${[par(...A), par(...B)].sort().join('|')}`;
        return { tipo: 'maior', chave, a: A.join(` ${s} `), b: B.join(` ${s} `), va, vb };
      }
    } },
    { nome: 'Duas operações', sinal: '×+', cor: ['#862e9c', '#4a1259'], tempo: 11, vars: [0, 1, 2], conta(r, p, s) {
      const a = r.de(2, 5 + Math.round(4 * p)), b = r.de(2, 6 + Math.round(3 * p)), m = a * b;
      if (s === 2) { const c = r.de(1, Math.min(9, m - 1)), v = m - c; return { tipo: 'igual', chave: `2${par(a, b)}-${c}`, t: `${a} × ${b} − ${c}`, v, e: [m + c, v + 1, v - 1, v + 10] }; }
      const c = r.de(2, 9), v = m + c;                              // 5 + 3 × 4: quem soma antes erra
      return s ? { tipo: 'igual', chave: `2${par(a, b)}+${c}`, t: `${c} + ${a} × ${b}`, v, e: [(c + a) * b, (c + a) * b, v + 1, v - 1] }
        : { tipo: 'igual', chave: `2${par(a, b)}+${c}`, t: `${a} × ${b} + ${c}`, v, e: [v + 1, v - 1, v + a, v + 10] };
    } },
    { nome: 'Contas grandes', sinal: '99', cor: ['#364fc7', '#152663'], tempo: 13, vars: ['+', '−'], conta(r, p, s) {
      const m = 50 + Math.round(49 * p);
      if (s === '+') { const a = r.de(12, m), b = r.de(12, m), v = a + b; return { tipo: 'igual', chave: `+${par(a, b)}`, t: `${a} + ${b}`, v, e: [v + 10, v - 10, v + 1, v - 1] }; }
      const b = r.de(11, m - 12), a = b + r.de(6, m - b), v = a - b;
      return { tipo: 'igual', chave: `-${a},${b}`, t: `${a} − ${b}`, v, e: [v + 10, v - 10, v + 1, v - 1] };
    } },
    { nome: 'Relâmpago', sinal: '⚡', cor: ['#e03131', '#6d0f0f'], tempo: 0, vars: [0, 1, 2, 3, 4, 5, 6, 7, 8], conta: null },   // tudo misturado, com menos tempo
  ];
  const RAIO = FASES.length - 1, TODAS = FASES.map((_, i) => i), QUANTAS = [10, 20, 50, 100];

  // o que vai cair, sem os números: a fase, a variação e o tempo de cada conta. As variações vêm de um saco, então toda tabuada aparece
  function plano(r, fases, total) {
    const lista = [], cada = Math.floor(total / fases.length), sobra = total % fases.length;
    const sacos = {}, tira = (nome, l) => { if (!sacos[nome] || !sacos[nome].length) sacos[nome] = r.mistura(l); return sacos[nome].pop(); };
    fases.forEach((f, k) => {
      const n = cada + (k < sobra ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const p = n > 1 ? i / (n - 1) : 0.5, de = f === RAIO ? tira('raio', FASES[f].vars) : f;
        const seg = FASES[de].tempo * (f === RAIO ? 0.6 - 0.12 * p : 1 - 0.35 * p);
        lista.push({ fase: f, de, v: tira(de, FASES[de].vars), p, tempo: Math.round(seg * 10) / 10 });
      }
    });
    return lista;
  }

  // sorteia o que aparece na tela: metade das vezes certo, metade errado (nunca 5 iguais seguidas)
  function mostra(conta, r, forca) {
    const ok = forca === undefined ? r() < 0.5 : forca;
    if (conta.tipo === 'maior') {
      const maiorNoA = conta.va > conta.vb, [x, y] = maiorNoA === ok ? [conta.a, conta.b] : [conta.b, conta.a];
      const [g, vg, vq] = maiorNoA ? [conta.a, conta.va, conta.vb] : [conta.b, conta.vb, conta.va];
      return { ok, linhas: [x, 'é maior que', y], disse: `${x} é maior que ${y}`, certo: `O maior é ${g}: ${vg} contra ${vq}` };
    }
    const erros = conta.e.filter(n => n >= 0 && n !== conta.v), n = ok ? conta.v : r.um(erros);
    return conta.tipo === 'falta' ? { ok, linhas: [conta.t, `? = ${n}`], disse: `${conta.t}, ? = ${n}`, certo: `O certo é ${conta.v}`, n }
      : { ok, linhas: [conta.t, `= ${n}`], disse: `${conta.t} = ${n}`, certo: `O certo é ${conta.v}`, n };
  }

  // uma pergunta pronta. `mesa` guarda as contas que já saíram (os dois jogadores dividem a mesma), `oks` é de cada jogador
  function pergunta(r, q, mesa, oks) {
    const nova = () => FASES[q.de].conta(r, q.p, q.v); let c = nova();
    for (let i = 0; i < 400 && mesa.usadas.has(c.chave); i++) c = nova();
    // acabaram as contas novas (ex.: 100 só de tabuada): repete, mas nunca uma das últimas
    for (let i = 0; i < 400 && mesa.ultimas.includes(c.chave); i++) c = nova();
    mesa.usadas.add(c.chave); mesa.ultimas = [...mesa.ultimas.slice(-7), c.chave];
    const u = oks.slice(-4), igual = u.length === 4 && u.every(o => o === u[0]), m = mostra(c, r, igual ? !u[0] : undefined);
    oks.push(m.ok);
    return { fase: q.fase, tempo: q.tempo, plano: q, conta: c, ...m };
  }
  // quem pausou já viu a conta: troca por outra da mesma fase, que não esteja em nenhuma das listas
  const troca = (semente, q, listas) => pergunta(dado(semente), q.plano, { usadas: new Set(listas.flat().map(x => x.conta.chave)), ultimas: [q.conta.chave] }, []);
  // devolve uma lista por jogador. Dois jogadores: mesma fase, mesma variação e mesmo tempo, com contas diferentes, para um não colar do outro
  function sorteia(semente, fases, total, jogadores = 1) {
    const r = dado(semente), mesa = { usadas: new Set(), ultimas: [] }, listas = Array.from({ length: jogadores }, () => []), oks = listas.map(() => []);
    for (const q of plano(r, fases, total)) listas.forEach((l, i) => l.push(pergunta(r, q, mesa, oks[i])));
    return listas;
  }
  // treino: as mesmas contas que errou, em outra ordem e com o resultado sorteado de novo
  const treino = (semente, erradas) => { const r = dado(semente); return r.mistura(erradas).map(q => ({ fase: q.fase, tempo: q.tempo, plano: q.plano, conta: q.conta, ...mostra(q.conta, r) })); };

  // respostas: [{ q, disse: true | false | null (acabou o tempo), ms }]
  const acertou = x => x.disse === x.q.ok;
  function relatorio(resp) {
    const total = resp.length, certas = resp.filter(acertou), erradas = resp.filter(x => !acertou(x));
    const pc = (n, de) => { if (!de) return 0; const v = Math.round(n / de * 100); return n && n < de ? Math.min(99, Math.max(1, v)) : v; };   // 100% só com tudo certo
    const pA = pc(certas.length, total);
    const fases = [...new Set(resp.map(x => x.q.fase))].map(f => { const d = resp.filter(x => x.q.fase === f), a = d.filter(acertou).length; return { fase: f, total: d.length, acertos: a, pct: pc(a, d.length) }; });
    return { total, acertos: certas.length, erros: erradas.length, pctAcertos: pA, pctErros: total ? 100 - pA : 0, ms: resp.reduce((s, x) => s + x.ms, 0), fases, certas, erradas };
  }
  // quem ganha: mais acertos; no empate, o mais rápido. Devolve 1 (a), -1 (b) ou 0
  const compara = (a, b) => Math.sign(a.acertos - b.acertos) || Math.sign(b.ds - a.ds) || 0;

  // tic-tac: quantos ms até o próximo, conforme a parte do tempo que resta (1 = cheio, 0 = acabou)
  const tique = k => 170 + 480 * Math.min(1, Math.max(0, k)) ** 0.8;

  const api = { tique, VERSAO, FASES, RAIO, TODAS, QUANTAS, dado, plano, sorteia, troca, treino, mostra, acertou, relatorio, compara };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Logica = api;
})(typeof window !== 'undefined' ? window : globalThis);

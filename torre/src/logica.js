/* Regras da Torre, sem desenho. Medidas em "blocos" do mundo 3D; o andar 0 é a base. */
(function (root) {
  'use strict';
  const LADO = 3, ALTO = 0.8;                    // tamanho do primeiro andar e altura de cada um
  const VAI = 4.2;                               // até onde o andar vai para cada lado
  const SEGUIDOS = 5, CRESCE = 0.3;              // a partir do 5º perfeito seguido, a torre recupera um pouco
  const { min, max, abs, exp, sign } = Math;

  // quanto mais alta a torre, mais rápido: começa calmo, sobe bastante até uns 40 andares e, do 60 em diante, sobe sempre, sem teto
  const velocidade = n => 3.4 + 4.6 * (1 - exp(-n / 35)) + 0.035 * max(0, n - 60);
  // folga do "perfeito": cresce com a velocidade, para o acerto pedir o mesmo reflexo, só até uns 60 andares; dali em diante fica cada vez mais difícil
  const folga = n => min(0.2, max(0.13, velocidade(n) * 0.028));

  function proximo(S) {
    const lado = S.n % 4 < 2 ? -1 : 1;           // chega ora de um lado, ora do outro
    S.vez = { eixo: S.n % 2 ? 'z' : 'x', pos: lado * VAI, dir: -lado };
  }
  function novo() {
    const S = { n: 0, seguidos: 0, perfeitos: 0, acabou: false, topo: { x: 0, z: 0, w: LADO, d: LADO }, vez: null };
    proximo(S); return S;
  }
  function passo(S, dt) {
    if (S.acabou) return;
    const v = S.vez; v.pos += v.dir * velocidade(S.n) * dt;
    if (abs(v.pos) > VAI) { v.pos = sign(v.pos) * (2 * VAI - min(abs(v.pos), 2 * VAI)); v.dir = -sign(v.pos); }
  }
  // solta o andar. Volta o que aconteceu: { tipo: 'perfeito' | 'cortou' | 'errou', fica, sobra, cresceu }
  function solta(S) {
    if (S.acabou) return null;
    const { eixo, pos } = S.vez, t = S.topo, lado = eixo === 'x' ? 'w' : 'd', L = t[lado], e = pos;
    if (abs(e) >= L && !S.n) return null;        // no primeiro andar, toque fora da hora (ou duplo no "Jogar") não faz perder
    if (abs(e) >= L) { S.acabou = true; return { tipo: 'errou', eixo, solto: { ...t, [eixo]: t[eixo] + e } }; }
    const r = { eixo };
    if (abs(e) <= folga(S.n)) {
      S.seguidos++; S.perfeitos++; r.tipo = 'perfeito'; r.fica = { ...t };
      if (S.seguidos >= SEGUIDOS && L < LADO) { r.fica[lado] = min(LADO, L + CRESCE); r.cresceu = true; }
    } else {
      S.seguidos = 0; r.tipo = 'cortou'; r.lado = sign(e);
      r.fica = { ...t, [eixo]: t[eixo] + e / 2, [lado]: L - abs(e) };
      r.sobra = { ...t, [eixo]: t[eixo] + sign(e) * L / 2 + e / 2, [lado]: abs(e) };
    }
    S.topo = r.fica; S.n++; proximo(S);
    return r;
  }

  const api = { LADO, ALTO, VAI, SEGUIDOS, velocidade, folga, novo, passo, solta };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Logica = api;
})(typeof window !== 'undefined' ? window : globalThis);

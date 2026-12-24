/* As historinhas: a criança indo dormir (antes da fase 1), a manhã seguinte (depois do Rei Papão) o susto (quando um monstro chega) e o armário (tela de pagar).
 * Cada uma é uma função do tempo: anda(t) põe tudo no lugar para aquele segundo. main.js cuida do relógio e de pular. */
(function () {
  'use strict';
  const T = window.THREE, C = window.Cenario, { sin, cos, PI, min, max, abs } = Math;
  const V = (x, y, z) => new T.Vector3(x, y, z), k01 = x => min(1, max(0, x)), macio = x => { x = k01(x); return x * x * (3 - 2 * x); };
  const trecho = (t, a, b) => k01((t - a) / (b - a)), mistura = (a, b, k) => a.clone().lerp(b, k);
  const CAMA = V(-10.72, -0.27, -0.1), DEITA = V(-10.72, 0.98, -1.35), CHAO = V(-8.9, -0.25, 1.1), PORTA = V(-9.4, -0.25, 7.6);
  const rosto = [V(-6.1, 4.9, 7.6), V(-10.2, 1.5, -0.3)];         // câmera perto da cama

  // a parede da esquerda, com janela: só aparece nas historinhas (no jogo a câmera não chega lá)
  let lado = null;
  function janela(cena) {
    if (!lado) {
      const m = (w, h, cor, x, y, z, luz) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), luz ? new T.MeshBasicMaterial({ color: cor }) : new T.MeshStandardMaterial({ color: cor, roughness: 0.8 })); p.position.set(x, y, z); p.rotation.y = PI / 2; lado.add(p); return p; };
      lado = new T.Group(); const parede = m(24, 12, '#4b45a8', -14.4, 5.6, 3.6); m(24, 0.8, '#d9d2ff', -14.35, 0.1, 3.6);
      m(4, 4, '#f1ecff', -14.3, 3.9, -4.7); const vidro = m(3.4, 3.4, '#fff', -14.25, 3.9, -4.7, true), astro = m(1, 1, '#fff', -14.2, 4.5, -4.2, true); astro.geometry.dispose(); astro.geometry = new T.CircleGeometry(0.55, 28);
      m(0.16, 3.4, '#f1ecff', -14.15, 3.9, -4.7); m(3.4, 0.16, '#f1ecff', -14.15, 3.9, -4.7);
      const cor = (a, b) => [new T.Color(a), new T.Color(b)], P = cor('#4b45a8', '#8f84ea'), W = cor('#1c2466', '#9fdcff'), A = cor('#fff3c4', '#ffd23a');
      lado.userData.dia = k => { for (const [x, c] of [[parede, P], [vidro, W], [astro, A]]) x.material.color.copy(c[0]).lerp(c[1], k); };
    }
    lado.userData.dia(0); cena.add(lado); return lado;
  }

  function abertura(cena, mundo, jogo) {
    const g = C.monta('crianca'); g.scale.setScalar(0.92); cena.add(g); mundo.cama(0, false); const jan = janela(cena);
    const luz = new T.PointLight('#ffd9a0', 0, 16, 1.3); luz.position.set(-8.6, 3.4, 5.5); cena.add(luz);
    const anda = t => {
      const u = g.userData.u.uAnda.value; u.z = 0; g.visible = t < 4.75;
      if (t < 2.6) { const k = trecho(t, 0.2, 2.5); g.position.copy(mistura(PORTA, CHAO, k)); g.position.y += abs(sin(t * 9)) * 0.06; g.rotation.set(0, PI + 0.15 + sin(t * 9) * 0.05, sin(t * 9) * 0.05); u.y = t * 9; u.z = k < 1 ? 1.1 : 0; }   // entra
      else if (t < 3.0) { const k = trecho(t, 2.6, 3.0); g.position.copy(CHAO); g.rotation.set(0, PI + 0.15 - 0.95 * k * -1, 0); g.scale.set(0.92 * (1 + 0.08 * sin(k * PI)), 0.92 * (1 - 0.14 * sin(k * PI)), 0.92); }        // toma impulso
      else if (t < 3.7) { const k = trecho(t, 3.0, 3.7); g.scale.setScalar(0.92); g.position.copy(mistura(CHAO, V(-10.72, 0.75, 0.2), k)); g.position.y += sin(k * PI) * 1.3; g.rotation.set(0, PI * 1.35 - k * PI * 1.35, 0); u.z = 0.6; u.y = t * 16; } // pula na cama
      else { const k = macio(trecho(t, 3.85, 4.65)); g.position.copy(mistura(V(-10.72, 0.75, 0.2), V(-10.72, 1.05, -0.1), k)); g.position.y += abs(sin(trecho(t, 3.7, 3.9) * PI)) * -0.12; g.rotation.set(-PI / 2 * k, 0, 0); }   // deita
      if (t >= 4.7) mundo.cama(macio(trecho(t, 4.8, 5.9)), true); else mundo.cama(0, false);                                          // se cobre
      luz.intensity = t < 6.2 ? 42 * k01(t * 2) : 42 * (1 - macio(trecho(t, 6.2, 6.9)));                                             // a luz do corredor apaga
      mundo.escuro(1 - 0.35 * macio(trecho(t, 6.2, 6.9)) + 0.35 * macio(trecho(t, 9.6, 11)));
      mundo.zzz(t > 7);
      const deitada = macio(trecho(t, 0, 5)), vai = macio(trecho(t, 7.9, 9.4)), volta = macio(trecho(t, 10.3, 11.6)), casa = jogo();
      const armario = [V(3.2, 5.2, 9.2), V(12, 2.6, -0.3)], a = [mistura(V(-5.4, 4.2, 9.4), rosto[0], deitada), mistura(V(-9.6, 1.4, 1.8), rosto[1], deitada)];
      return [0, 1].map(i => mistura(mistura(a[i], armario[i], vai), casa[i], volta));
    };
    return { dura: 11.7, sons: [[0.5, 'passo'], [0.85, 'passo'], [1.2, 'passo'], [1.55, 'passo'], [1.9, 'passo'], [2.25, 'passo'], [3.0, 'pula'], [3.7, 'planta'], [4.9, 'pano'], [6.2, 'clique'], [8.7, 'range'], [9.6, 'grande']], anda,
      fim() { cena.remove(g, luz, jan); g.material.dispose(); luz.dispose(); mundo.cama(1, true); mundo.escuro(1); mundo.zzz(true); } };
  }

  // t = 0: o Rei Papão levou o último golpe (rei = onde ele estava). `brinquedos` são os que ficaram no tapete
  function manha(cena, mundo, jogo, rei, brinquedos, parts) {
    const g = C.monta('papao'); g.rotation.y = -0.62; cena.add(g); const coroa = C.monta('coroa'); cena.add(coroa);
    const e = 1.25, topo = C.geo('papao').boundingBox.max.y * e, x0 = rei.x, z0 = rei.z, menino = C.monta('crianca'), feliz = C.monta('feliz'), jan = janela(cena); for (const m of [menino, feliz]) { m.scale.setScalar(0.8); m.visible = false; cena.add(m); }
    const tontas = [0, 1, 2, 3].map(() => { const s = C.monta('estrela'); s.scale.setScalar(0.5); cena.add(s); return s; });
    // a turma que comemora ao lado da cama (só onde não sobrou brinquedo do jogador)
    const turma = [['abajur', -8, -2.2], ['soldado', -6, -1.7], ['urso', -4, -1.2]].filter(([, x, z]) => !brinquedos.some(b => abs(b.position.x - x) < 1.4 && abs(b.position.z - z) < 1.4)).map(([k, x, z]) => { const m = C.monta(k + '@6'); m.position.set(x, 0, z); m.visible = false; cena.add(m); return m; });
    const lugar = brinquedos.map(b => ({ g: b, y: 0, x: b.position.x, f: b.position.x * 0.7 + b.position.z })); let estouros = 0;
    const anda = t => {
      // cambaleia, a coroa cai, ele encolhe e foge para o armário
      const tonto = trecho(t, 0, 2.2), cai = macio(trecho(t, 2.2, 2.7)), encolhe = macio(trecho(t, 3.1, 4.0)), foge = trecho(t, 4.0, 5.4), s = e * (1 - 0.72 * encolhe);
      g.visible = t < 5.4; g.scale.set(s * (1 + 0.12 * sin(cai * PI)), s * (1 - 0.16 * sin(cai * PI)), s);
      g.position.set(x0 + (10.6 - x0) * foge, abs(sin(foge * PI * 6)) * 0.7 * (foge > 0 ? 1 : 0), z0 * (1 - foge)); g.rotation.set(-0.5 * cai * (1 - encolhe), -0.62 + (foge > 0 ? 2.2 : 0), sin(t * 9) * 0.22 * (1 - cai) * tonto);
      g.userData.u.uPisca.value.set(1, 1, 1, t < 2.2 ? max(0, sin(t * 22)) * 0.45 : 0); g.userData.u.uAnda.value.set(1, t * 30, foge > 0 ? 1 : 0.4);
      const c = trecho(t, 1.6, 2.7); coroa.scale.setScalar(1.4); coroa.position.set(x0 - 2.1 * c, max(0.18, topo + 1.4 * c - 5.2 * c * c), z0 + 1.5 * c); coroa.rotation.set(c * 7, 0, c * 5);
      tontas.forEach((s, i) => { const a = t * 5 + i * PI / 2; s.visible = t > 1.7 && t < 4.0; s.position.set(x0 + cos(a) * 1.35, g.scale.y / e * topo + 0.35 + sin(t * 7 + i) * 0.1, z0 + sin(a) * 1.0); s.rotation.y = a; });
      while (estouros < 7 && t > 0.25 + estouros * 0.3) { parts.espirra(V(x0 + sin(estouros * 4) * 1, 1.2 + (estouros % 3) * 0.7, z0 + 0.7), estouros % 2 ? '#ffd83a' : '#e9e2ff', 12, 3, 0.16, 1.6); estouros++; }
      if (estouros === 7 && t > 5.35) { parts.espirra(V(10.4, 0.8, 0), '#c9a8ff', 26, 3, 0.26, 1.6); estouros = 8; }
      // amanhece
      const dia = macio(trecho(t, 6.0, 8.6)); mundo.dia(dia); jan.userData.dia(dia); mundo.zzz(t < 7.4);
      // acorda, espreguiça e comemora
      const acorda = t > 8.8; mundo.cama(acorda ? 1 - 0.45 * macio(trecho(t, 8.8, 9.5)) : 1, !acorda); const festa = t > 10.3; menino.visible = acorda && !festa; feliz.visible = festa;
      if (acorda) { const n = trecho(t, 8.8, 9.3); menino.position.set(-10.72, 0.1 + n * 0.62, -0.55); menino.rotation.set(0, 0.35 + sin(t * 2) * 0.12, sin((t - 9.3) * 3) * 0.1); menino.scale.y = 0.8 * (1 + 0.12 * sin(trecho(t, 9.3, 10.3) * PI)); }
      if (festa) { feliz.position.set(-10.72, 0.72 + abs(sin((t - 10.3) * 4.4)) * 0.5, -0.55); feliz.rotation.set(0, 0.45, sin(t * 4.4) * 0.05); }
      if (acorda) for (const l of lugar) l.g.position.y = abs(sin(t * 4.4 + l.f)) * 0.4;     // os brinquedos festejam
      turma.forEach((m, i) => { const n = trecho(t, 8.8 + i * 0.2, 9.3 + i * 0.2); m.visible = n > 0; m.scale.setScalar(max(0.01, 0.8 * macio(n))); m.position.y = abs(sin(t * 4.4 + i * 1.1)) * 0.4; m.rotation.y = 0.3; });
      const casa = jogo(), perto = [V(x0 - 1.5, 5.9, z0 + 13), V(x0, 2.3, z0)], a = macio(trecho(t, 0, 0.9)), b = macio(trecho(t, 4.1, 5.6)), d = macio(trecho(t, 7.2, 8.8)), f = [V(-5.6, 4.2, 9.4), V(-8.3, 1.9, -0.8)];
      return [0, 1].map(i => mistura(mistura(mistura(casa[i], perto[i], a), casa[i], b), f[i], d));
    };
    return { dura: 14.5, balao: [10.6, 'Dormi tão bem! Obrigado por me proteger!'], sons: [[0.05, 'furia'], [0.9, 'acerto'], [1.6, 'nao'], [2.3, 'comido'], [3.1, 'encolhe'], [5.35, 'puf'], [6.6, 'manha'], [9.0, 'pano'], [10.4, 'venceu']], anda,
      fim() { const meus = [g, coroa, menino, feliz, ...tontas, ...turma]; cena.remove(jan, ...meus); for (const o of meus) o.material.dispose(); mundo.dia(0); mundo.cama(1, true); mundo.zzz(true); } };
  }
  // t = 0: um monstro chegou na cama (bicho = o boneco dele). Ele faz "buu", a criança pula da cama e fica tremendo
  function susto(cena, mundo, jogo, bicho) {
    const jan = janela(cena), m = C.monta('susto'); m.scale.setScalar(0.8); m.visible = false; cena.add(m);
    const de = bicho ? bicho.position.clone() : V(-9, 0, 0), e = bicho ? bicho.scale.x : 1, giro = bicho ? bicho.rotation.y : 0, ao = V(-7.7, 0, -1.3);
    const anda = t => {
      if (bicho) { const k = macio(trecho(t, 0, 0.6)), buu = sin(trecho(t, 0.65, 1.25) * PI), ri = t > 1.25 ? abs(sin((t - 1.25) * 7)) : 0; bicho.visible = true; bicho.position.copy(mistura(de, ao, k)); bicho.position.y = buu * 0.7 + ri * 0.14; bicho.scale.set(e * (1 + buu * 0.12), e * (1 + buu * 0.22), e * (1 + buu * 0.12)); bicho.rotation.set(0, giro, 0); }
      const acorda = t > 0.9, pulo = trecho(t, 0.9, 1.7), treme = t > 1.7 ? sin(t * 46) * 0.035 : 0;
      mundo.cama(acorda ? 0.42 : 1, !acorda); mundo.zzz(t < 0.7); mundo.dia(0.4 * macio(trecho(t, 0.9, 1.2))); m.visible = acorda;
      m.position.set(-10.72 + treme, 0.72 + sin(pulo * PI) * 0.75, -0.55); m.rotation.set(0, 0.6, treme * 1.5); m.scale.set(0.8, 0.8 * (1 + 0.16 * sin(pulo * PI)), 0.8);
      const casa = jogo(), f = [V(-5.9, 4.2, 9.2), V(-9.0, 1.9, -0.8)], k = macio(trecho(t, 0, 0.75));
      return [0, 1].map(i => mistura(casa[i], f[i], k));
    };
    return { dura: 2.9, soBotao: true, aoPular: 'perdeu', balao: [1.6, 'Aaaaah!'], sons: [[0.65, 'furia'], [0.92, 'susto'], [2.2, 'perdeu']], anda,
      fim() { cena.remove(m, jan); m.material.dispose(); mundo.dia(0); mundo.cama(1, true); mundo.zzz(true); } };
  }
  // atrás da tela de pagar: o monstro da fase sai do armário e fica rondando; os outros espiam lá do escuro, em turnos
  function armario(cena, mundo, jogo, bicho, escala, curiosos = []) {   // curiosos: [boneco, z, altura]
    const e = escala, coroa = bicho.children.length > 0, luz = new T.PointLight('#fff0d8', 45, 14, 1.3); luz.position.set(5.6, 4.2, 5); const outros = curiosos.map(c => c[0]); cena.add(bicho, luz, ...outros); for (const c of outros) c.material.color.setScalar(0.62); mundo.zzz(false);
    const anda = t => {
      const k = trecho(t, 0.5, 2.6), chega = t > 2.6, passo = t * 6, buu = sin(trecho(t, 2.6, 3.2) * PI); bicho.position.set(14.2 - 4.6 * k, chega ? buu * 0.4 : abs(sin(passo)) * 0.08, -0.2); bicho.rotation.set(0, -0.75, chega ? sin(t * 2) * 0.03 : sin(passo) * 0.05); bicho.scale.set(e, e * (1 + buu * 0.12 + sin(t * 2.4) * 0.015), e);
      bicho.userData.u.uAnda.value.set(bicho.userData.u.uAnda.value.x, passo, chega ? 0.12 : 1);
      curiosos.forEach(([c, z, y], i) => { const olha = macio(trecho(t, 1.2 + i * 0.35, 2.2 + i * 0.35)) * (0.95 + 0.05 * sin(t * 0.9 + i * 2.1)); c.position.set(13.7 - 2.55 * olha, y + sin(t * 1.7 + i) * 0.06, z); c.rotation.set(0, -0.85, sin(t * 1.3 + i * 1.9) * 0.08); c.scale.setScalar(0.66); });
      const a = jogo(), longe = coroa ? 1.8 : 0, f = [V(2.7 - longe * 0.6, 3.4 + longe * 0.4, 9.7 + longe), V(6.8 - longe * 0.2, 2.35 + longe * 0.15, 0)], m = macio(trecho(t, 0, 1.3)); return [0, 1].map(i => mistura(a[i], f[i], m));
    };
    return { dura: 3.2, sons: [[0.1, 'range'], [2.6, 'furia']], anda, fim() { cena.remove(bicho, luz, ...outros); luz.dispose(); for (const b of [bicho, ...outros]) b.traverse(o => { if (o.material) o.material.dispose(); }); mundo.zzz(true); } };
  }
  window.Animacoes = { abertura, manha, susto, armario };
})();

// Esculpe os bonecos (bonecos.js e quarto.js) e grava src/modelos.js, que é o que o jogo carrega.
//   node ataque-dos-monstros/oficina/gera.mjs            todos (cada um num processador)
//   node ataque-dos-monstros/oficina/gera.mjs lobo       só um, mantendo os outros
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { simplifica } from './simplifica.mjs';

const aqui = path.dirname(fileURLToPath(import.meta.url)), destino = path.join(aqui, '../src/modelos.js');
const ler = f => fs.readFileSync(path.join(aqui, f), 'utf8');
const NOMES = ['fantasma', 'mula', 'mumia', 'lobo', 'vampiro', 'papao', 'abajur', 'soldado', 'urso', 'quarto', 'estrela', 'rolha', 'coroa', 'coberta', 'dorminhoco', 'pocao', 'raio',
  'morcego', 'abobora', 'esqueleto', 'aranha', 'bruxa', 'cuca', 'palhaco', 'franken', 'boitata', 'robo', 'lanterna', 'foguete', 'crianca', 'feliz', 'susto',
  'abajur2', 'abajur3', 'abajur4', 'abajur5', 'abajur6', 'soldado2', 'soldado3', 'soldado4', 'soldado5', 'soldado6', 'urso2', 'urso3', 'urso4', 'urso5', 'urso6'];
const GRAO = 1.5;       // tamanho do triângulo ao esculpir; depois simplifica até o ALVO
const ALVO = { fantasma: 1800, mula: 3000, mumia: 3000, lobo: 5200, vampiro: 5600, papao: 5600, abajur: 2400, soldado: 4600, urso: 3600, quarto: 9000, estrela: 400, rolha: 140, coroa: 700, coberta: 900, dorminhoco: 1500, pocao: 900, raio: 200,
  morcego: 2600, abobora: 2600, esqueleto: 3400, aranha: 3400, bruxa: 3600, cuca: 4200, palhaco: 4200, franken: 3600, boitata: 3800, robo: 2800, lanterna: 2200, foguete: 1800, crianca: 2600, feliz: 2600, susto: 2800 };   // triângulos por boneco

function esculpe(SO) {
  const T = new Function(ler('../../barquinho-3d/lib/three-0.170.0.min.js') + ';return THREE')(), SAIDA = {};
  new Function('T', 'SO', 'GRAO', 'SAIDA', ler('bonecos.js') + '\n' + ler('bonecos2.js') + '\n' + ler('quarto.js') + '\n' + ler('enfeites.js'))(T, SO, GRAO, SAIDA);
  const g = SAIDA[SO]; g.updateMatrixWorld(true);
  // junta tudo numa malha só; cada ponto leva cor, aspereza, brilho próprio e a faixa da múmia
  const P = [], N = [], C = [], M = [], F = [], I = [], v = new T.Vector3(), nm = new T.Matrix3(), c = new T.Color();
  g.traverse(o => {
    if (!o.isMesh) return;
    const a = o.geometry.attributes, base = P.length / 3, chapado = !!o.material.isMeshBasicMaterial, avesso = o.material.side === T.BackSide || o.matrixWorld.determinant() < 0;
    nm.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < a.position.count; i++) {
      v.fromBufferAttribute(a.position, i).applyMatrix4(o.matrixWorld); P.push(v.x, v.y, v.z);
      v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); if (o.material.side === T.BackSide) v.negate(); N.push(v.x, v.y, v.z);
      c.copy(o.material.color); if (a.color) c.multiply(new T.Color(a.color.getX(i), a.color.getY(i), a.color.getZ(i))); c.convertLinearToSRGB(); C.push(c.r, c.g, c.b);
      M.push(chapado ? 1 : o.material.roughness, chapado ? 1 : o.userData.brilha || 0); F.push(a.faixa ? a.faixa.getX(i) : -9);
    }
    const ix = o.geometry.index ? o.geometry.index.array : Array.from({ length: a.position.count }, (_, i) => i);
    for (let i = 0; i < ix.length; i += 3) avesso ? I.push(base + ix[i], base + ix[i + 2], base + ix[i + 1]) : I.push(base + ix[i], base + ix[i + 1], base + ix[i + 2]);
  });
  // pontos iguais viram um só
  const mapa = new Map(), novo = [], quem = []; const n = P.length / 3; let alto = 0; for (const x of P) alto = Math.max(alto, Math.abs(x));
  const k16 = 32767 / alto;
  for (let i = 0; i < n; i++) {
    const k = [0, 1, 2].map(j => Math.round(P[i * 3 + j] * k16)).concat([0, 1, 2].map(j => Math.round(N[i * 3 + j] * 127)), [0, 1, 2].map(j => Math.round(C[i * 3 + j] * 255)), [Math.round(M[i * 2] * 255), Math.round(M[i * 2 + 1] * 255), Math.round(F[i] * 1000)]), s = k.join();
    if (!mapa.has(s)) { mapa.set(s, novo.length); novo.push(k); } quem.push(mapa.get(s));
  }
  const tri = []; for (let i = 0; i < I.length; i += 3) { const [x, y, z] = [quem[I[i]], quem[I[i + 1]], quem[I[i + 2]]]; if (x !== y && y !== z && x !== z) tri.push(x, y, z); }
  const menos = simplifica(novo.flatMap(k => k.slice(0, 3).map(x => x / k16)), novo.flatMap(k => k.slice(6, 9).map(x => x / 255)), tri, ALVO[SO] || 1400);
  const usa = new Map(), fica = []; tri.length = 0; for (const i of menos) { if (!usa.has(i)) { usa.set(i, fica.length); fica.push(novo[i]); } tri.push(usa.get(i)); } novo.length = 0; for (const k of fica) novo.push(k);
  if (novo.length > 65535) throw new Error(`${SO}: pontos demais (${novo.length})`);
  const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64'), col = (T, de, ate) => T.from(novo.flatMap(k => k.slice(de, ate)));
  return { nome: SO, e: +(alto / 32767).toPrecision(7), v: novo.length, t: tri.length / 3, p: b64(col(Int16Array, 0, 3)), n: b64(col(Int8Array, 3, 6)), c: b64(col(Uint8Array, 6, 9)), m: b64(col(Uint8Array, 9, 11)), f: novo.some(k => k[11] > -9000) ? b64(col(Int16Array, 11, 12)) : '', i: b64(Uint16Array.from(tri)) };
}

if (!isMainThread) parentPort.postMessage(esculpe(workerData));
else {
  const so = process.argv.slice(2), fila = so.length ? so : [...NOMES], prontos = {};
  if (so.length) Object.assign(prontos, new Function('window', ler('../src/modelos.js') + ';return window.MODELOS')({}));
  const trabalha = async () => { while (fila.length) { const nome = fila.shift(); prontos[nome] = await new Promise((ok, erro) => new Worker(fileURLToPath(import.meta.url), { workerData: nome }).once('message', ok).once('error', erro)); console.log(nome.padEnd(9), prontos[nome].v, 'pontos', prontos[nome].t, 'triângulos'); } };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(8, os.cpus().length - 2)) }, trabalha));
  fs.writeFileSync(destino, `/* GERADO por oficina/gera.mjs. Não edite aqui. */\nwindow.MODELOS = {\n${NOMES.map(n => `${n}: ${JSON.stringify(prontos[n])}`).join(',\n')}\n};\n`);
  console.log('src/modelos.js', (fs.statSync(destino).size / 1024).toFixed(0), 'KB');
}

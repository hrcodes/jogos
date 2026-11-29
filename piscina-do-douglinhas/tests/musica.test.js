const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../src/musica.js');

test('música tema está bem escrita (16 tempos por compasso, notas e acordes válidos)', () => {
  assert.deepEqual(M.validate(M.TEMA), []);
});

test('validate acusa compasso com tempo a mais e nota inválida', () => {
  const ruim = { ...M.TEMA, lead: [...M.TEMA.lead] };
  ruim.lead[0] = 'C5 . . . . . . . . . . . . . . . .';
  ruim.lead[1] = 'H5 . . . . . . . . . . . . . . .';
  const err = M.validate(ruim);
  assert.ok(err.some(e => e.includes('compasso 1 tem 17')));
  assert.ok(err.some(e => e.includes('nota inválida no compasso 2')));
});

test('dura 30 s exatos — o tamanho do vídeo de propaganda', () => {
  assert.equal(M.duration(M.TEMA), 30);
});

test('notas: A4 = 69, C4 = 60, sustenido e bemol', () => {
  assert.equal(M.noteMidi('A4'), 69);
  assert.equal(M.noteMidi('C4'), 60);
  assert.equal(M.noteMidi('F#5'), 78);
  assert.equal(M.noteMidi('Bb3'), 58);
  assert.equal(M.noteMidi('X9'), null);
});

test('"-" segura a nota anterior em vez de tocar de novo', () => {
  const { lead } = M.events(M.TEMA);
  const g5 = lead.find(e => e.at === 16 + 8);          // compasso 2: "G5 - - ."
  assert.equal(g5.midi, M.noteMidi('G5'));
  assert.equal(g5.len, 3);
});

test('render: tamanho certo, nunca estoura, tem som e é sempre igual', () => {
  const sr = 8000;
  const a = M.render(M.TEMA, sr), b = M.render(M.TEMA, sr);
  assert.equal(a.length, 30 * sr);
  let peak = 0, sum = 0;
  for (const v of a) { peak = Math.max(peak, Math.abs(v)); sum += v * v; }
  assert.ok(peak <= 1, `pico ${peak}`);
  assert.ok(Math.sqrt(sum / a.length) > 0.05, 'música quase muda');
  assert.deepEqual(a.slice(0, 2000), b.slice(0, 2000));
  assert.deepEqual(a.slice(-2000), b.slice(-2000));
});

test('toWav: cabeçalho RIFF/WAVE 16 bits mono', () => {
  const wav = M.toWav(new Float32Array([0, 1, -1]), 44100);
  const v = new DataView(wav.buffer);
  assert.equal(String.fromCharCode(...wav.slice(0, 4)), 'RIFF');
  assert.equal(String.fromCharCode(...wav.slice(8, 12)), 'WAVE');
  assert.equal(v.getUint32(24, true), 44100);
  assert.equal(v.getUint16(34, true), 16);
  assert.equal(wav.length, 44 + 6);
  assert.equal(v.getInt16(46, true), 32767);
  assert.equal(v.getInt16(48, true), -32767);
});

test('no jogo: toca jogando/no menu; cala sem som, pausado ou no fim de jogo', () => {
  assert.equal(M.deveTocar('title', false), true);
  assert.equal(M.deveTocar('play', false), true);
  assert.equal(M.deveTocar('cut', false), true);
  assert.equal(M.deveTocar('play', true), false);
  assert.equal(M.deveTocar('pause', false), false);
  assert.equal(M.deveTocar('gameover', false), false);
  assert.equal(M.deveTocar('loading', false), false);
});

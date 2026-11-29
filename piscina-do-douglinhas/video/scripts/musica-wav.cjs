/* Grava a música tema (../src/musica.js) em public/tema.wav — a mesma que toca no jogo. */
const fs = require('fs');
const path = require('path');
const M = require('../../src/musica.js');

const out = path.join(__dirname, '..', 'public', 'tema.wav');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, M.toWav(M.render(M.TEMA, 44100), 44100));
console.log('ok:', path.relative(process.cwd(), out), `(${M.duration(M.TEMA)} s)`);

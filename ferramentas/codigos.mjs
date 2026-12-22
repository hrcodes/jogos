// Gera códigos de desbloqueio do Batalha das Torres para o site.
// Uso (na raiz do repositório):  node ferramentas/codigos.mjs 50
// - acrescenta o resumo (SHA-256) de cada código novo em batalha-das-torres/codigos.js (vai para o GitHub, é público);
// - grava os códigos em si FORA do repositório, em ~/hro-games/codigos-batalha.txt (ou no caminho de CODIGOS_ARQUIVO).
//   Esse arquivo é a sua lista para mandar a quem pagar: um código por venda, risque o que já mandou.
// Depois: git add batalha-das-torres/codigos.js, commit e push. Os códigos só valem no site depois do push.
import { randomInt, createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ALFABETO = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';   // sem 0/O, 1/I/L: ninguém confunde ao digitar
const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const arqHash = path.join(raiz, 'batalha-das-torres', 'codigos.js');
const arqCodigos = process.env.CODIGOS_ARQUIVO || path.join(os.homedir(), 'hro-games', 'codigos-batalha.txt');

export const normaliza = c => String(c).toUpperCase().replace(/[^A-Z0-9]/g, '');
export const resumo = c => createHash('sha256').update('hro:' + normaliza(c)).digest('hex');
export function novoCodigo() {
  const bloco = () => Array.from({ length: 4 }, () => ALFABETO[randomInt(ALFABETO.length)]).join('');
  return `HRO-${bloco()}-${bloco()}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const n = Math.max(1, Math.min(500, +process.argv[2] || 20));
  const texto = fs.readFileSync(arqHash, 'utf8');
  const existentes = new Set(texto.match(/[0-9a-f]{64}/g) || []);
  const novos = [];
  while (novos.length < n) { const c = novoCodigo(); if (!existentes.has(resumo(c))) { existentes.add(resumo(c)); novos.push(c); } }
  const linhas = novos.map(c => `  '${resumo(c)}',`).join('\n') + '\n';
  fs.writeFileSync(arqHash, texto.replace(/\n\];\s*$/, '\n' + linhas + '];\n').replace('[\n\n', '[\n'));
  fs.mkdirSync(path.dirname(arqCodigos), { recursive: true });
  const data = new Date().toISOString().slice(0, 10);
  fs.appendFileSync(arqCodigos, novos.map(c => `${c}  (gerado em ${data})`).join('\n') + '\n');
  console.log(`${n} códigos novos. Lista para mandar: ${arqCodigos}\nAgora faça commit e push de batalha-das-torres/codigos.js.`);
}

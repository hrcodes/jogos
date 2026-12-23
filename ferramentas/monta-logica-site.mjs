// Monta batalha-das-torres/src/logica-site.js: a mesma lógica do jogo, mas só com as fases grátis (1 a 20).
// As fases 21 a 100 ficam no banco (Supabase, tabela batalha_fases) e só chegam para quem comprou (src/loja-site.js).
// O gerador de fases (gera e VARIANTES) sai do arquivo do site, para as fases pagas não poderem ser refeitas no navegador.
// Rodar sempre que mudar src/logica.js:  node ferramentas/monta-logica-site.mjs
// (o app Android continua usando o logica.js completo, que roda sem internet).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export const GRATIS = 20;
const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const origem = path.join(raiz, 'batalha-das-torres/src/logica.js');
const destino = path.join(raiz, 'batalha-das-torres/src/logica-site.js');

export function monta() {
  const texto = fs.readFileSync(origem, 'utf8');
  const L = createRequire(import.meta.url)(origem);
  const ini = texto.indexOf('  // ---- fases 9 a 100');
  const marca = '  for (let n = FEITAS + 1; n <= TOTAL; n++) FASES.push(gera(n, VARIANTES[n - FEITAS - 1]));\n';
  const fim = texto.indexOf(marca);
  if (ini < 0 || fim < 0) throw new Error('logica.js mudou: não achei o bloco das fases geradas');
  const extras = L.FASES.slice(L.FEITAS, GRATIS);
  const bloco = `  // ---- site: só as fases grátis vêm neste arquivo; as pagas chegam do servidor para quem comprou (loja-site.js) ----
  const TOTAL = ${L.TOTAL}, VARIANTES = [], gera = undefined, FEITAS = FASES.length;
  FASES.push(...${JSON.stringify(extras)});
  for (let n = FASES.length + 1; n <= TOTAL; n++) FASES.push({ nome: 'Fase ' + n, bloqueada: true, ia: {}, pedras: [], p: [] });
`;
  const saida = '/* GERADO por ferramentas/monta-logica-site.mjs a partir de logica.js. Não edite aqui. */\n' +
    texto.slice(0, ini) + bloco + texto.slice(fim + marca.length);
  fs.writeFileSync(destino, saida);
  return saida;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) { monta(); console.log('logica-site.js pronto'); }

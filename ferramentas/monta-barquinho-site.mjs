// Monta barquinho-3d/src/logica-site.js: a mesma lógica do Barquinho, mas sem o 7º mar (o do Kraken).
// O que é só da fase 7 (a fase, o sorteio do mapa e a força do Kraken) fica no banco (Supabase, tabela
// barquinho_fases, número 7) e só chega para quem comprou (src/loja-site.js). Os testes usam o logica.js completo.
// Rodar sempre que mudar barquinho-3d/src/logica.js:  node ferramentas/monta-barquinho-site.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export const GRATIS = 6;                                  // mares 1 a 6 grátis; o 7º (Kraken) é pago
const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const origem = path.join(raiz, 'barquinho-3d/src/logica.js');
const destino = path.join(raiz, 'barquinho-3d/src/logica-site.js');

// o que vai para o banco: tudo que só a fase 7 usa
export function pago() {
  const L = createRequire(import.meta.url)(origem);
  const sementes = {}; for (const m in L.SEMENTES) sementes[m] = L.SEMENTES[m][GRATIS];
  return { fase: L.FASES[GRATIS], sementes, kraken: L.KRAKEN };
}

export function monta() {
  let t = fs.readFileSync(origem, 'utf8');
  const troca = (re, por, nome) => { if (!re.test(t)) throw new Error(`logica.js mudou: não achei ${nome}`); t = t.replace(re, por); };
  troca(/^    \{ nome: 'Mar do Kraken'.*\n/m, "    { nome: 'Mar do Kraken', bloqueada: true },   // site: o 7º mar chega do banco para quem comprou\n", 'a fase 7');
  troca(/(const SEMENTES = \{[^\n]*)/, l => l.replace(/, \d+\]/g, ']'), 'as sementes');
  troca(/const KRAKEN = \{[\s\S]*?\n  \};/, 'const KRAKEN = {};                                 // site: a força do Kraken chega do banco para quem comprou', 'o KRAKEN');
  const saida = '/* GERADO por ferramentas/monta-barquinho-site.mjs a partir de logica.js. Não edite aqui. */\n' + t;
  fs.writeFileSync(destino, saida);
  return saida;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) { monta(); console.log('barquinho-3d/src/logica-site.js pronto'); }

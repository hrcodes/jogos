/* Junta o jogo num HTML só, para abrir com dois cliques, sem servidor. Todas as fases abertas; sem estatística e sem o convite do final.
 * Uso: node ataque-dos-monstros/oficina/previa.mjs <arquivo.html>   [pago.json]   (não publicar: é só para testar no PC)
 * pago.json é a parte paga, do repositório privado; sem ele, só as 10 fases grátis abrem. */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const pago = process.argv[3];
const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), saida = process.argv[2];
if (!saida) { console.error('Diga onde gravar: node oficina/previa.mjs <arquivo.html>'); process.exit(1); }
let html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8').replace(/<script defer src="https:\/\/cloud\.umami[^>]*><\/script>\n?/, '').replace(/<script src="[^"]*(convite|supabase-[\d.]+min|loja-conta|loja-tela)\.js[^"]*"><\/script>\n?/g, '');
if (pago) html = html.replace('<script src="src/modelos.js', () => '<script>window.PAGO = ' + fs.readFileSync(pago, 'utf8').trim().replace(/</g, '\\u003c') + '</script>\n<script src="src/modelos.js');
html = html.replace(/<script src="([^"?]+)[^"]*"><\/script>/g, (_, f) => {
  let js = fs.readFileSync(path.join(raiz, f), 'utf8');
  return '<script>\n' + js.replace(/<\/script/gi, '<\\/script') + '\n</script>';
});
fs.writeFileSync(saida, html); console.log(saida, Math.round(html.length / 1024) + ' KB');

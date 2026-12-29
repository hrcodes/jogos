// Monta .site/: a cópia do site que vai para a Cloudflare, só com o que o navegador usa.
// Ficam de fora: servidor, testes, documentos, fontes dos vídeos, APKs e as lógicas completas (com as fases pagas).
// Rodar antes de publicar:  node ferramentas/monta-cloudflare.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const LIMITE = 25 * 1024 * 1024;    // tamanho máximo de um arquivo na Cloudflare
const FORA = [
  /^(apps|docs|ferramentas|servidor|tests)\//,
  /^[^/]+\/(apk|docs|oficina|tests)\//,
  /^[^/]+\/video\/(?!saida\/)/,             // do vídeo, só o pronto
  /(^|\/)(\.[^/]+|CNAME|README\.md)$/,
  /^(batalha-das-torres|barquinho-3d)\/src\/logica\.js$/,
];
// o endereço de teste não pode aparecer no Google no lugar do site de verdade
const CABECALHOS = "https://:projeto.:conta.workers.dev/*\n  X-Robots-Tag: noindex\n" +
  // vídeos das redes: o Chrome do Held puxa o arquivo cheio de dentro do TikTok e do YouTube Studio
  "/midia/*\n  Access-Control-Allow-Origin: *\n";
export const vai = f => !FORA.some(r => r.test(f));

// só o que está no git: arquivo solto na pasta (.env, rascunho) nunca é publicado
export const lista = () => execFileSync('git', ['ls-files', '-z'], { cwd: raiz, encoding: 'utf8' }).split('\0').filter(f => f && vai(f));

export function monta(destino = path.join(raiz, '.site')) {
  const arquivos = lista();
  const grande = arquivos.find(f => fs.statSync(path.join(raiz, f)).size > LIMITE);
  if (grande) throw new Error(`${grande} passa de 25 MB, o limite da Cloudflare`);
  fs.rmSync(destino, { recursive: true, force: true });
  for (const f of arquivos) {
    fs.mkdirSync(path.dirname(path.join(destino, f)), { recursive: true });
    fs.copyFileSync(path.join(raiz, f), path.join(destino, f));
  }
  fs.writeFileSync(path.join(destino, "_headers"), CABECALHOS);
  return arquivos;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(`.site/ pronta: ${monta().length} arquivos`);

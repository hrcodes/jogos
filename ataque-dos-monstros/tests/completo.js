// O tema com as 30 fases, para os testes: junta a parte paga, que só existe no computador do Helder (repositório privado helder-env).
// Sem ela (alguém clonou só o repositório público), TEMA fica com as 10 fases grátis e os testes que precisam do resto são pulados.
const fs = require('node:fs'), path = require('node:path');
const TEMA = require('../src/tema.js');
function acha() {
  if (process.env.MONSTROS_PAGO !== undefined) return process.env.MONSTROS_PAGO || null;   // vazio: testa como quem só tem o público
  for (let d = __dirname; d !== path.dirname(d); d = path.dirname(d)) { const f = path.join(d, 'Ideias/brinquedos-x-monstros/fonte-paga/pago.json'); if (fs.existsSync(f)) return f; }
  return null;
}
const arquivo = acha(), PAGO = arquivo && JSON.parse(fs.readFileSync(arquivo, 'utf8')), GRATIS = JSON.parse(JSON.stringify(TEMA.FASES));
const cheio = !!PAGO && TEMA.completa(JSON.parse(JSON.stringify(PAGO)));
if (PAGO && !cheio) throw new Error('pago.json não encaixa no tema: rode monta.mjs');
module.exports = { TEMA, PAGO, arquivo, GRATIS, pula: cheio ? false : 'precisa da parte paga (repositório privado)' };

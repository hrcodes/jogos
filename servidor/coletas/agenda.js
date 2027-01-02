// Agenda das coletas: o cron do Worker chama a cada 10 min e cada vez faz no máximo uma coisa,
// porque o Worker grátis aceita 50 chamadas externas por vez.
// - Umami: depois da 0h05 de SP, cada dia fechado dos últimos 14 que falta (até 4 por vez);
// - marketing: depois da 0h10 de SP, uma vez por dia, a foto dos posts e as vendas de ontem;
// - status: depois das 7h de SP, uma vez por dia;
// - nutrição: de hora em hora, o dia de hoje (e ontem, para fechar o dia que virou).
import { banco, diaSP, minutoSP, somarDia } from './banco.js';
import { clienteUmami } from './umami.js';
import { fontesMarketing } from './marketing.js';
import { conferirProjetos } from './status.js';
import { clienteNutri } from './nutri.js';

export const DIAS_UMAMI = 14;
const POR_VEZ = 4;

export async function rodarColetas(env, agora = new Date(), buscar = fetch) {
  const db = banco(env, buscar);
  if (!db.pronto) return { feito: null, motivo: 'sem Supabase' };
  const hoje = diaSP(agora);
  const minuto = minutoSP(agora);
  const linhasExec = await db.ler('coleta_execucoes', 'select=id,dia,em');
  const exec = Object.fromEntries(linhasExec.map((e) => [e.id, e.dia]));
  const emDe = Object.fromEntries(linhasExec.map((e) => [e.id, Date.parse(e.em)]));
  const marcar = (id, detalhes = {}) => db.gravar('coleta_execucoes', [{ id, dia: hoje, em: agora.toISOString(), detalhes }]);

  const umami = clienteUmami(env.UMAMI_SHARE_URL, buscar);
  if (umami.configurado && minuto >= 5) {
    const de = somarDia(hoje, -DIAS_UMAMI);
    const tem = new Set((await db.ler('umami_dias', `select=dia&dia=gte.${de}`)).map((d) => d.dia));
    const faltam = Array.from({ length: DIAS_UMAMI }, (_, i) => somarDia(hoje, -1 - i)).filter((d) => !tem.has(d)).slice(0, POR_VEZ);
    if (faltam.length) {
      const linhas = [];
      for (const d of faltam) linhas.push({ ...(await umami.dia(d)), coletado_em: agora.toISOString() });
      await db.gravar('umami_dias', linhas);
      await marcar('umami', { dias: faltam });
      return { feito: 'umami', dias: faltam };
    }
  }

  if (minuto >= 10 && exec.marketing !== hoje) {
    const ontem = somarDia(hoje, -1);
    const f = await fontesMarketing(env, db, buscar).foto(ontem);
    await db.gravar('marketing_dias', [{ ...f, coletado_em: agora.toISOString() }]);
    await marcar('marketing', { dia: ontem, avisos: f.avisos });
    return { feito: 'marketing', dia: ontem, avisos: f.avisos };
  }

  if (minuto >= 7 * 60 && exec.status !== hoje) {
    const r = await conferirProjetos(env, db, agora, buscar);
    await marcar('status', r);
    return { feito: 'status', ...r };
  }

  const nutri = clienteNutri(env, buscar);
  if (nutri.configurado && !(agora.getTime() - (emDe.nutri || 0) < 55 * 60_000)) {
    const dias = [somarDia(hoje, -1), hoje];
    const linhas = [];
    for (const d of dias) linhas.push({ ...(await nutri.dia(d)), coletado_em: agora.toISOString() });
    await db.gravar('nutri_dias', linhas);
    await marcar('nutri', { dias });
    return { feito: 'nutri', dias };
  }
  return { feito: null };
}

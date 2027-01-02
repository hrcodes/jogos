// Supabase hro-games pela API REST, com a chave de serviço do Worker (as tabelas têm RLS e nenhuma política).
import { supabaseDe } from '../robo/robo.js';

export function banco(env, buscar = fetch) {
  const sb = supabaseDe(env);
  const h = { apikey: sb.chave, Authorization: `Bearer ${sb.chave}`, 'Content-Type': 'application/json' };
  const url = (tabela, q = '') => `${sb.url}/rest/v1/${tabela}${q ? `?${q}` : ''}`;
  const checar = async (r, tabela) => {
    if (!r.ok) throw new Error(`Supabase ${tabela} respondeu ${r.status}`);
    return r;
  };
  return {
    pronto: !!(sb.url && sb.chave),
    async ler(tabela, q = '') {
      return (await checar(await buscar(url(tabela, q), { headers: h }), tabela)).json();
    },
    /** Grava ou substitui pela chave primária. */
    async gravar(tabela, linhas) {
      if (!linhas.length) return;
      await checar(await buscar(url(tabela), { method: 'POST', headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(linhas) }), tabela);
    },
    async apagar(tabela, q) {
      await checar(await buscar(url(tabela, q), { method: 'DELETE', headers: { ...h, Prefer: 'return=minimal' } }), tabela);
    },
  };
}

// ---- datas em São Paulo (sem horário de verão desde 2019) ----
const SP = -3 * 3600_000;
export const diaSP = (d) => new Date(d.getTime() + SP).toISOString().slice(0, 10);
export const minutoSP = (d) => { const x = new Date(d.getTime() + SP); return x.getUTCHours() * 60 + x.getUTCMinutes(); };
export const somarDia = (dia, n) => new Date(Date.parse(`${dia}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
export function limitesDia(dia) {
  const inicio = Date.parse(`${dia}T00:00:00Z`) - SP;
  return { inicio, fim: inicio + 86_400_000 - 1 };
}

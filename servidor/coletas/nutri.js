// Nutrição do dia (FocoNutriApp), de hora em hora, em nutri_dias no Supabase. Veio do painel antigo (apps/api/src/nutri.ts).
// Sai só o que a visão mostra: metas, totais, refeições e itens (nome, quantidade, macros). Nada do perfil (e-mail, nome, peso).
const TEMPO = 15_000;
const ORDEM = ['breakfast', 'lunch', 'dinner', 'snack'];
const MAX_LANC = 60;
const MAX_ITENS = 40;

const n = (v) => (v === null || v === '' || typeof v === 'boolean' || !Number.isFinite(Number(v)) || Number(v) < 0 ? undefined : Number(v));
const r1 = (v) => Math.round((v ?? 0) * 10) / 10;
const txt = (v, max) => (typeof v === 'string' ? v.replace(/[\p{Cc}\p{Cf}]/gu, '').trim().slice(0, max) || undefined : undefined);
const tipoOk = (t) => (typeof t === 'string' && /^[a-z_]{1,20}$/.test(t.toLowerCase()) ? t.toLowerCase() : null);
const pos = (t) => (t && ORDEM.includes(t) ? ORDEM.indexOf(t) : ORDEM.length);

export function horaSP(iso, dia) {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return null;
  const sp = new Date(d.getTime() - 3 * 3600_000).toISOString();
  const hora = sp.slice(11, 16);
  return dia && sp.slice(0, 10) !== dia ? `${sp.slice(8, 10)}/${sp.slice(5, 7)} ${hora}` : hora;
}

export function agregarDia(dia, cru) {
  if (!cru || typeof cru !== 'object' || !Array.isArray(cru.foodLogs)) throw new Error('FocoNutri: resposta inválida');
  const alvo = cru.profile?.targets ?? {};
  const meta = (v) => (n(v) ? Math.round(n(v)) : null);
  const soma = { kcal: 0, proteina: 0, carbo: 0, gordura: 0 };
  const porTipo = new Map();
  const logs = cru.foodLogs.filter((l) => l && typeof l === 'object');
  for (const l of logs) {
    const t = l.totals ?? {};
    soma.kcal += n(t.kcal) ?? 0; soma.proteina += n(t.proteinG) ?? 0; soma.carbo += n(t.carbsG) ?? 0; soma.gordura += n(t.fatG) ?? 0;
    const tipo = tipoOk(l.mealType);
    if (tipo) porTipo.set(tipo, (porTipo.get(tipo) ?? 0) + (n(t.kcal) ?? 0));
  }
  const minuto = (iso) => { const x = iso ? Date.parse(iso) : NaN; return Number.isNaN(x) ? Number.MAX_SAFE_INTEGER : Math.floor(x / 60_000); };
  const lancamentos = logs
    .map((l) => ({ l, o: minuto(l.createdAt), tipo: tipoOk(l.mealType) }))
    .sort((a, b) => a.o - b.o || pos(a.tipo) - pos(b.tipo))
    .slice(0, MAX_LANC)
    .map(({ l, tipo }) => ({
      tipo, hora: horaSP(l.createdAt, dia), kcal: Math.round(n(l.totals?.kcal) ?? 0),
      itens: (Array.isArray(l.items) ? l.items : []).filter((i) => i && (txt(i.name, 80) || n(i.kcal))).slice(0, MAX_ITENS).map((i) => ({
        nome: txt(i.name, 80) ?? 'item sem nome', qtd: n(i.qty) ?? null, unidade: txt(i.unit, 12) ?? null,
        kcal: Math.round(n(i.kcal) ?? 0), proteina: r1(n(i.proteinG)), carbo: r1(n(i.carbsG)), gordura: r1(n(i.fatG)),
      })),
    }));
  const tot = cru.totals ?? {};
  return {
    dia,
    metas: { kcal: meta(alvo.kcal), proteina: meta(alvo.proteinG), carbo: meta(alvo.carbsG), gordura: meta(alvo.fatG) },
    consumido: {
      kcal: Math.round(n(tot.kcalConsumed) ?? soma.kcal), proteina: Math.round(n(tot.proteinG) ?? soma.proteina),
      carbo: Math.round(n(tot.carbsG) ?? soma.carbo), gordura: Math.round(n(tot.fatG) ?? soma.gordura),
    },
    gasto_kcal: Math.round(n(tot.kcalBurned) ?? 0),
    refeicoes: [...porTipo].sort(([a], [b]) => pos(a) - pos(b)).map(([tipo, kcal]) => ({ tipo, kcal: Math.round(kcal) })),
    lancamentos,
  };
}

export function clienteNutri(env, buscar = fetch) {
  let base = null;
  try {
    const u = new URL(env.FOCONUTRI_BASE_URL);
    if (u.protocol === 'https:' && !u.username && !u.password) base = env.FOCONUTRI_BASE_URL.replace(/\/+$/, '');
  } catch { /* sem base válida */ }
  return {
    configurado: !!(base && env.FOCONUTRI_TOKEN),
    async dia(dia) {
      const r = await buscar(`${base}/dashboard/today?date=${dia}`, { headers: { Authorization: `Bearer ${env.FOCONUTRI_TOKEN}`, Accept: 'application/json' }, signal: AbortSignal.timeout(TEMPO) });
      if (!r.ok) throw new Error(`FocoNutri respondeu ${r.status}`);
      return agregarDia(dia, await r.json());
    },
  };
}

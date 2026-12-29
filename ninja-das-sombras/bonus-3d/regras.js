// Regras da fase em 3D: sem tela e sem som, para poder testar. Medidas em metros; o centro da praça é 0,0.
export const PRACA = 17, ALTAR = 1.9, DURA = 75, VIDA = 5, ALCANCE = 3.1, ABRE = 1.5, ENTRE = .45, CHAMA = 25, CURA = 2, PARADA = 1.5, FECHA = .2;
// a Lanterna Faminta chega quando o tempo acaba. Golpes em sequência: língua (linha), garras (dois círculos) e apagar as luzes (fogo cai no escuro)
export const CHEFE = { vida: 32, corpo: 1.5, v: 2.6, lingua: 11, larga: .85, garra: 2.7, brasa: 1.9, golpes: ['lingua', 'garras', 'escuro'] };
const LIM = 190, dist = Math.hypot, volta = a => Math.atan2(Math.sin(a), Math.cos(a));
// no chefe: quem perdeu para o chefão recomeça nele, com a vida cheia
export function nova(rnd = Math.random, noChefe = false) { const S = { rnd, t: 0, fase: 'jogando', aya: { x: 0, z: 6, ang: Math.PI, vida: VIDA, inv: 0, anda: 0, para: 0 }, ini: [], golpe: .4, lado: 1, onda: null, mortes: 0, aneis: 0, carga: 0, grande: 22, nasce: 0, chefe: null, avisos: [], escuro: 0, ev: [] }; if (noChefe) S.t = DURA; return S; }
// quantas sombras a praça tem em cada momento: começa calma e aperta até o fim
export const horda = t => Math.min(LIM, 8 + t * 1.2 + (t / 20) ** 3 * 1.5);
function nasce(S, grande) { const a = S.rnd() * 6.283, r = PRACA + 2 + S.rnd() * 3; S.ini.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, v: grande ? 2.4 : 1.9 + S.rnd() * 1.2 + (S.chefe ? 0 : S.t * .008), vida: grande ? 5 : 1, tam: grande ? 1.75 : .88 + S.rnd() * .26, fase: S.rnd() * 6.283, ang: a + Math.PI, dor: 0, sobe: 0 }); }
function fere(S, e, n) { e.vida -= n; e.dor = .16; if (e.vida > 0) return; e.morto = true; S.mortes++; S.carga++; S.ev.push({ k: 'morte', x: e.x, z: e.z, tam: e.tam }); }
function fora(o, r, a = ALTAR) { let d = dist(o.x, o.z); if (d < a && d > 1e-6) { o.x *= a / d; o.z *= a / d; } if (d > r) { o.x *= r / d; o.z *= r / d; } }
// Aya leva um golpe; devolve true se foi o último
function leva(S) { const A = S.aya; if (A.inv || S.fase !== 'jogando') return false; A.vida--; A.inv = 1.8; S.ev.push({ k: 'dor' }); for (const o of S.ini) if (dist(o.x - A.x, o.z - A.z) < 2.4) o.dor = .45; if (A.vida > 0) return false; S.fase = 'perdeu'; S.onda = null; S.avisos = []; S.ev.push({ k: 'perdeu' }); return true; }
const modo = (c, m, dur) => { c.modo = m; c.rel = c.dur = dur; };
const poe = (S, o) => S.avisos.push({ t: 0, ...o });
function chega(S) { for (const e of S.ini) S.ev.push({ k: 'morte', x: e.x, z: e.z, tam: e.tam }); S.ini = []; const A = S.aya, s = A.z > 0 ? -1 : 1; A.vida = Math.min(VIDA, A.vida + 2); S.chefe = { x: 0, z: s * 7, ang: s < 0 ? 0 : Math.PI, vida: CHEFE.vida, dor: 0, vez: 0, golpe: null, modo: '', rel: 0, dur: 1 }; modo(S.chefe, 'chega', 2.2); S.ev.push({ k: 'chega' }); }
function fereChefe(S, n) { const c = S.chefe; if (!c || c.modo === 'chega') return; c.vida -= n; c.dor = .14; S.ev.push({ k: 'acerta' }); if (c.vida > 0) return; c.vida = 0; c.modo = 'cai'; S.fase = 'venceu'; S.onda = null; S.avisos = []; S.escuro = 0; for (const e of S.ini) S.ev.push({ k: 'morte', x: e.x, z: e.z, tam: e.tam }); S.ini = []; S.ev.push({ k: 'venceu' }); }
// marca no chão onde o golpe vai cair, sempre antes
function prepara(S) {
  const c = S.chefe, A = S.aya, k = c.golpe = CHEFE.golpes[c.vez++ % 3], raiva = c.vida < CHEFE.vida / 2, sx = Math.sin(c.ang), cz = Math.cos(c.ang);
  if (k === 'lingua') { const d = raiva ? .85 : 1.05; modo(c, 'mira', d); poe(S, { k: 'linha', x: c.x, z: c.z, ang: c.ang, L: CHEFE.lingua, larg: CHEFE.larga, dur: d }); }
  else if (k === 'garras') { modo(c, 'mira', 1); for (const [s, d] of [[1, 1], [-1, 1.45]]) poe(S, { k: 'roda', x: c.x + sx * 3 + cz * s * 1.5, z: c.z + cz * 3 - sx * s * 1.5, r: CHEFE.garra, dur: d, garra: s }); }
  else { modo(c, 'mira', 1.1); S.ev.push({ k: 'apaga' }); for (let i = 0; i < (raiva ? 7 : 5); i++) poe(S, { k: 'roda', segue: 1, x: A.x, z: A.z, r: CHEFE.brasa, dur: 1.9 + i * .62, nasce: .9 + i * .62 }); }
}
function chefao(S, dt) {
  const c = S.chefe, A = S.aya; if (!c) return; c.rel -= dt; c.dor = Math.max(0, c.dor - dt); const dx = A.x - c.x, dz = A.z - c.z, d = dist(dx, dz) || 1, vira = q => { c.ang += Math.max(-q * dt, Math.min(q * dt, volta(Math.atan2(dx, dz) - c.ang))); };
  if (c.modo === 'chega') { if (c.rel <= 0) modo(c, 'anda', 1); return; }
  if (c.modo === 'anda') { vira(2.6); if (d > 3.4) { c.x += Math.sin(c.ang) * CHEFE.v * dt; c.z += Math.cos(c.ang) * CHEFE.v * dt; } const r = dist(c.x, c.z); if (r < ALTAR + 1.3) { c.x += -c.z / (r || 1) * CHEFE.v * dt; c.z += c.x / (r || 1) * CHEFE.v * dt; } fora(c, PRACA - 1, ALTAR + 1.2); if (c.rel <= 0) prepara(S); }
  else if (c.rel <= 0) { if (c.modo === 'mira') modo(c, 'bate', c.golpe === 'escuro' ? 3.4 : c.golpe === 'garras' ? .85 : .5); else if (c.modo === 'bate') modo(c, 'cansa', 1.5); else modo(c, 'anda', c.vida < CHEFE.vida / 2 ? .9 : 1.4); }
  const quer = c.golpe === 'escuro' && (c.modo === 'mira' || c.modo === 'bate') ? 1 : 0; S.escuro += Math.max(-dt * 1.2, Math.min(dt * 1.2, quer - S.escuro));
  if (d < CHEFE.corpo + .3) { A.x = c.x + dx / d * (CHEFE.corpo + .3); A.z = c.z + dz / d * (CHEFE.corpo + .3); fora(A, PRACA); }
}
// true se o golpe pega a Aya
const dentro = (o, A) => { const dx = A.x - o.x, dz = A.z - o.z; if (o.k === 'roda') return dist(dx, dz) < o.r; const f = dx * Math.sin(o.ang) + dz * Math.cos(o.ang), l = dx * Math.cos(o.ang) - dz * Math.sin(o.ang); return f > 0 && f < o.L && Math.abs(l) < o.larg + .2; };
function marcas(S, dt) { for (const o of S.avisos) { o.t += dt; if (o.segue && o.t < o.nasce) { o.x = S.aya.x; o.z = S.aya.z; } if (o.t < o.dur) continue; o.foi = true; S.ev.push({ k: 'cai', de: o }); if (dentro(o, S.aya) && leva(S)) return; } S.avisos = S.avisos.filter(o => !o.foi); }
export function passo(S, dt, mx = 0, mz = 0) {
  S.ev = []; if (S.fase !== 'jogando') return S.ev; const A = S.aya; S.t += dt; A.inv = Math.max(0, A.inv - dt);
  const m = dist(mx, mz), f = m > 1 ? 1 / m : 1; A.anda = Math.min(1, m); A.para = m > .08 ? 0 : A.para + dt; A.x += mx * f * 6 * dt; A.z += mz * f * 6 * dt; fora(A, PRACA); if (m > .08) A.ang += volta(Math.atan2(mx, mz) - A.ang) * Math.min(1, dt * 14);
  if (!S.chefe && S.t >= DURA) chega(S); chefao(S, dt); marcas(S, dt); if (S.fase !== 'jogando') return S.ev;
  // com o chefão na praça, só umas poucas sombras: servem para encher a chama
  const cabe = S.chefe ? 9 : horda(S.t); S.nasce += dt * (S.chefe ? 1.1 : 3 + S.t * .4); while (S.nasce >= 1) { S.nasce--; if (S.ini.length < cabe && S.chefe?.modo !== 'chega') nasce(S); } if (S.t > S.grande && !S.chefe) { S.grande += 7; nasce(S, true); }
  const caixa = new Map(); for (const e of S.ini) { const k = Math.floor(e.x) * 512 + Math.floor(e.z); (caixa.get(k) || caixa.set(k, []).get(k)).push(e); }
  let perto = null, pd = 99;
  for (const e of S.ini) {
    e.sobe = Math.min(1, e.sobe + dt * 2.2); e.dor = Math.max(0, e.dor - dt); let dx = A.x - e.x, dz = A.z - e.z; const d = dist(dx, dz) || 1; e.ang += volta(Math.atan2(dx, dz) - e.ang) * Math.min(1, dt * 6); dx /= d; dz /= d; let px = 0, pz = 0; const cx = Math.floor(e.x), cz = Math.floor(e.z);
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of caixa.get((cx + i) * 512 + cz + j) || []) { if (o === e) continue; const ax = e.x - o.x, az = e.z - o.z, q = dist(ax, az), r = .46 * (e.tam + o.tam); if (q < r && q > 1e-5) { px += ax / q * (r - q); pz += az / q * (r - q); } }
    const v = e.v * e.sobe * (e.dor > 0 ? -.6 : 1) * (d < .30 + .28 * e.tam ? 0 : 1); e.x += dx * v * dt + px * 5 * dt; e.z += dz * v * dt + pz * 5 * dt; const c = dist(e.x, e.z); if (c < ALTAR && c > 1e-6) { e.x *= ALTAR / c; e.z *= ALTAR / c; }
    if (d < pd) { pd = d; perto = e; }
    if (d < .42 + .30 * e.tam && e.sobe === 1 && leva(S)) return S.ev;
  }
  // o chefão conta como o alvo mais perto pela beira do corpo
  const C = S.chefe, cd = C && C.modo !== 'chega' ? dist(C.x - A.x, C.z - A.z) - CHEFE.corpo : 99; if (cd < pd) { pd = cd; perto = C; }
  // parada por mais de 1,5 s, o corte se estreita: sem isso, vencia quem largasse o controle
  const abre = A.para > PARADA ? FECHA : ABRE; S.golpe -= dt; if (S.golpe <= 0 && perto && pd < ALCANCE + .4) { const a = Math.atan2(perto.x - A.x, perto.z - A.z); S.golpe = ENTRE; S.lado *= -1; if (A.anda < .08) A.ang = a; S.ev.push({ k: 'corte', ang: a, lado: S.lado, fino: abre === FECHA }); for (const e of S.ini) { const dx = e.x - A.x, dz = e.z - A.z; if (dist(dx, dz) < ALCANCE + .2 * e.tam && Math.abs(volta(Math.atan2(dx, dz) - a)) < abre) fere(S, e, 1); } if (cd < ALCANCE && Math.abs(volta(Math.atan2(C.x - A.x, C.z - A.z) - a)) < Math.max(abre, .45)) fereChefe(S, 1); if (S.fase !== 'jogando') return S.ev; }
  // a cada 25 sombras, a chama que Aya guarda se abre num anel de fogo; a cada dois anéis, devolve uma vida
  if (S.carga >= CHAMA && !S.onda) { S.carga -= CHAMA; S.onda = { x: A.x, z: A.z, r: .5, foi: new Set() }; S.ev.push({ k: 'chama' }); if (++S.aneis % CURA === 0 && A.vida < VIDA) { A.vida++; S.ev.push({ k: 'cura' }); } }
  if (S.onda) { const o = S.onda, r = o.r; o.r += dt * 13; for (const e of S.ini) if (!e.morto && !o.foi.has(e)) { const d = dist(e.x - o.x, e.z - o.z); if (d >= r - .3 && d < o.r) { o.foi.add(e); fere(S, e, 3); } } if (C && !o.foi.has(C) && dist(C.x - o.x, C.z - o.z) - CHEFE.corpo < o.r) { o.foi.add(C); fereChefe(S, 4); if (S.fase !== 'jogando') return S.ev; } if (o.r > 7.5) S.onda = null; }
  S.ini = S.ini.filter(e => !e.morto); return S.ev;
}

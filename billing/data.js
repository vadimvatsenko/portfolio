// Усі дані вигадані й обчислюються тут же з псевдовипадкових чисел: файлів із даними немає.
export const now = new Date();
export const frac = Math.min(0.98, Math.max(0.05, (now.getHours() + now.getMinutes() / 60) / 24));
export const dateOf = d => new Date(now.getFullYear(), now.getMonth(), now.getDate() + d);
export const off = s => { const x = new Date(`${s}T00:00`); return isNaN(x) ? 0 : Math.round((x - dateOf(0)) / 864e5); };
export const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
export const total = (l, f = x => x) => l.reduce((n, x) => n + f(x), 0);
export const RATE = 42;
export const MONTH0 = 1 - now.getDate();
function rnd(...k) { let h = 2166136261; for (const c of k.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^ h >>> 16) >>> 0) / 4294967296; }

export const OWNERS = ['Команда А', 'Команда Б', 'Команда В'];
export const PAYERS = [['Платник «Альфа»', 6000000], ['Платник «Бета»', 5000000], ['Платник «Гамма»', 4000000], ['Платник «Дельта»', 6000000]].map(([n, limit], i) => ({ n, limit, used: Math.round(limit * [0.52, 0.76, 0.96, 0.3][i]) }));
export const CARDS = [['Демо Банк', 0, 700000], ['Демо Банк', 0, 700000], ['Приклад Банк', 1, 400000], ['Приклад Банк', 1, 400000], ['Зразок Банк', 2, 250000], ['Зразок Банк', 2, 250000], ['Тест Банк', 3, 700000], ['Тест Банк', 3, 500000]].map(([bank, payer, limit], i) => ({ n: `${bank} *000${i + 1}`, last4: `000${i + 1}`, bank, payer, limit }));
//            назва, власник, витрата/день $, поріг $, день, картка, ліміт витрат, оплата
export const ACC = [['Кав’ярня «Ранок»', 0, 62, 300, 5, 0, 0], ['Меблі «Дуб»', 0, 145, 500, 12, 0, 0], ['Одяг «Льон»', 1, 210, 750, 20, 1, 4200], ['Квіти «Мальва»', 1, 38, 200, 28, 2, 0], ['Курси «Старт»', 2, 96, 400, 1, 2, 0], ['Взуття «Крок»', 0, 178, 750, 15, 3, 0], ['Стоматологія «Перлина»', 2, 74, 300, 8, 4, 900], ['Доставка «Стрибок»', 1, 255, 900, 25, 1, 0], ['Іграшки «Дзиґа»', 0, 51, 250, 18, 4, 0], ['Фітнес «Рух»', 2, 88, 400, 3, 5, 0], ['Техніка «Іскра»', 1, 320, 900, 10, 6, 0], ['Косметика «Роса»', 2, 132, 500, 22, 7, 0], ['Готель «Обрій»', 0, 190, 0, 0, null, 0, 'credit'], ['Автошкола «Вираж»', 1, 45, 0, 0, null, 0, 'prepaid']].map(([n, o, day, thr, bill, card, cap, pay = 'card'], i) => ({ i, id: `act_demo_${String(i + 1).padStart(2, '0')}`, n, o, day, thr, bill, card, cap, pay }));

export const spend = (a, d) => { const w = dateOf(d).getDay(); return r2(a.day * (0.7 + 0.6 * rnd(a.id, d)) * (w === 0 || w === 6 ? 0.8 : 1.05) * (rnd('stop', a.id, d) < 0.02 ? 0.1 : 1)); };
const billOn = (day, d) => { const x = dateOf(d), last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); return day > 0 && x.getDate() === Math.min(day, last); };
// Борг росте з витратою: дійшов до порога або настала щомісячна дата — списання.
function walk({ debt, thr, bill, from, to, start = 0, end = 1, perDay, push }) {
  for (let d = from; d <= to; d++) {
    if ((d > from || !start) && billOn(bill, d) && debt >= 1) { push({ d, h: 0.02, sum: r2(debt), why: 'дата' }); debt = 0; }
    const t0 = d === from ? start : 0, t1 = d === to ? end : 1, day = perDay(d), can = day * (t1 - t0);
    let used = 0;
    for (let k = 0; thr > 0 && day > 0 && k < 20 && debt + can - used >= thr; k++) { used += Math.max(0, thr - debt); push({ d, h: Math.min(0.99, t0 + used / day), sum: r2(Math.max(debt, thr)), why: 'поріг' }); debt = 0; }
    debt += can - used;
  }
  return r2(debt);
}
export const HIST = ACC.map(a => {
  const l = []; if (a.pay !== 'card') return { l, debt: 0 };
  const debt = walk({ debt: a.thr * rnd('d', a.id), thr: a.thr, bill: a.bill, from: -75, to: 0, end: frac, perDay: d => spend(a, d), push: c => l.push({ ...c, a: a.i, card: a.card, code: 'DEMO' + Math.floor(rnd(a.id, c.d, c.h) * 1e8).toString(36).toUpperCase().padStart(6, '0') }) });
  return { l, debt };
});
export const PAID = HIST.flatMap(h => h.l).sort((x, y) => y.d - x.d || y.h - x.h);
export const BASIS = [['avg7', 'середнє 7 днів'], ['avg3', 'середнє 3 дні'], ['max7', 'максимум 7 днів'], ['month', 'середнє 30 днів']];
export function rate(a, basis) { const n = { avg3: 3, month: 30 }[basis] ?? 7, l = Array.from({ length: n }, (_, i) => spend(a, -1 - i)); return r2(basis === 'max7' ? Math.max(...l) : total(l) / n); }

// ---------- Стан відвідувача ----------
const KEY = 'ads-billing-demo-v1', DAY = now.toLocaleDateString('sv');
export let S;
export const cfg = a => ({ thr: a.thr, bill: a.bill, card: a.card, on: true, note: '', ...S.set[a.i] });
export function forecast(a, basis, days) {
  const c = cfg(a), l = []; if (a.pay !== 'card' || !c.on) return l;
  const r = rate(a, basis);
  walk({ debt: HIST[a.i].debt, thr: c.thr, bill: c.bill, from: 0, to: days, start: frac, perDay: () => r, push: x => l.push({ ...x, a: a.i, ext: a.cap > 0 && r * (x.d + x.h - frac) > a.cap }) });
  return l;
}
export const allForecast = (basis, days) => ACC.flatMap(a => forecast(a, basis, days)).sort((x, y) => x.d - y.d || x.h - y.h);
function fresh() {
  S = { set: {}, tops: [], plan: [], notes: [], done: [], open: [] };
  let id = 1;
  allForecast('avg7', 14).forEach((c, i) => { if (i % 13 === 4) return; const p = { id: id++, a: c.a, d: c.d, sum: c.sum, card: i % 3 ? ACC[c.a].card : null, st: 'plan' }; if (i % 11 === 2) p.d = Math.min(14, p.d + 2); if (i % 12 === 5) p.sum = Math.round(p.sum * 1.25); S.plan.push(p); });
  S.plan.push({ id: id++, a: 3, d: 6, sum: 480, card: 2, st: 'plan' }, { id: id++, a: 8, d: 3, sum: 150, card: 4, st: 'fix' });
  // Залишки на початок місяця: частині карток навмисно не вистачає на план.
  S.open = CARDS.map((c, i) => { const spent = total(PAID.filter(p => p.card === i && p.d >= MONTH0), p => p.sum), plan = total(allForecast('avg7', 14).filter(p => ACC[p.a].card === i), p => p.sum); return Math.round((spent + plan * [1.5, 0.7, 1.3, 1.5, 0.8, 1.4, 1.2, 2][i] + 60) * RATE / 100) * 100; });
  S.tops = CARDS.slice(0, 5).map((c, i) => ({ c: i, d: Math.max(MONTH0, -i - 1), sum: 5000 + i * 1000 }));
  S.notes = [{ d: 0, t: 'Поповнити картку, якій не вистачає на план', ok: false }, { d: -1, t: 'Звірити виписку з платежами', ok: true }];
}
export function load() { try { const x = JSON.parse(localStorage.getItem(KEY)); if (x?.day === DAY) { S = x.s; return; } } catch { /* сховище недоступне */ } fresh(); }
export function save() { try { localStorage.setItem(KEY, JSON.stringify({ day: DAY, s: S })); } catch { /* працюємо без збереження */ } }
export function reset() { try { localStorage.removeItem(KEY); } catch { /* нічого скидати */ } fresh(); }

// ---------- Картки ----------
export function cardState(i, basis = 'avg7', days = 14) {
  const spent = total(PAID.filter(p => p.card === i && p.d >= MONTH0), p => p.sum * RATE), last30 = total(PAID.filter(p => p.card === i && p.d > -30), p => p.sum * RATE), tops = total(S.tops.filter(t => t.c === i), t => t.sum), plan = total(allForecast(basis, days).filter(p => cfg(ACC[p.a]).card === i), p => p.sum * RATE), cur = S.open[i] + tops - spent;
  return { open: S.open[i], tops, spent, last30, plan, now: r2(cur), after: r2(cur - plan), free: r2(CARDS[i].limit - last30) };
}
// Розподіл: спершу своя картка, далі та, де найбільше вільного; дивимось залишок, ліміт картки й ліміт платника.
export function allocate(spare) {
  const st = CARDS.map((c, i) => { const x = cardState(i); return { money: x.now, free: x.free }; }), pay = PAYERS.map(p => p.limit - p.used), k = 1 + spare / 100;
  return S.plan.filter(p => p.st === 'plan' && p.d >= 0).sort((a, b) => a.d - b.d || a.id - b.id).map(p => {
    const need = p.sum * RATE * k, own = cfg(ACC[p.a]).card, why = i => st[i].money < need ? 'бракує грошей' : st[i].free < need ? 'вичерпано ліміт картки' : pay[CARDS[i].payer] < need ? 'вичерпано ліміт платника' : '';
    const order = [own, ...CARDS.map((_, i) => i).filter(i => i !== own).sort((x, y) => Math.min(st[y].money, st[y].free) - Math.min(st[x].money, st[x].free))].filter(i => i !== null), to = order.find(i => !why(i));
    if (to === undefined) return { p, card: null, why: `на жодній картці немає місця; своя: ${why(own)}` };
    st[to].money -= need; st[to].free -= need; pay[CARDS[to].payer] -= need;
    return { p, card: to, why: to === own ? 'своя картка' : `своя не підходить: ${why(own)}` };
  });
}
// План проти свіжого розрахунку: пара — той самий кабінет і найближча дата в межах 10 днів.
export function compare(basis, days = 14) {
  const rows = S.plan.filter(p => p.st === 'plan' && p.d >= 0 && p.d <= days), res = { ok: [], fix: [], add: [], extra: [], fixed: S.plan.filter(p => p.st === 'fix') };
  for (const a of ACC) {
    const left = rows.filter(r => r.a === a.i);
    for (const c of forecast(a, basis, days)) {
      const best = left.filter(r => Math.abs(r.d - c.d) <= 10).sort((x, y) => Math.abs(x.d - c.d) - Math.abs(y.d - c.d))[0];
      if (!best) { res.add.push({ c }); continue; }
      left.splice(left.indexOf(best), 1);
      res[best.d !== c.d || Math.abs(best.sum - c.sum) > Math.max(1, c.sum * 0.05) ? 'fix' : 'ok'].push({ p: best, c });
    }
    left.forEach(p => res.extra.push({ p }));
  }
  return res;
}
// ---------- Виписка банку ----------
export function statement(card) {
  const l = PAID.filter(p => p.card === card && p.d > -30 && p.d < 0).map((p, i) => { const r = r2(RATE + 0.1 + rnd(p.code) * 0.7); return { d: i % 9 === 4 ? p.d + 1 : p.d, usd: i % 11 === 6 ? r2(p.sum + 12.5) : p.sum, rate: r, code: p.code, skip: i % 10 === 8 }; }).filter(x => !x.skip);
  l.push({ d: -4, usd: 64.2, rate: 42.35, code: 'DEMO-ІНШЕ' });
  return l.sort((a, b) => b.d - a.d).map(x => ({ ...x, id: `${card}:${x.code}`, uah: r2(x.usd * x.rate) }));
}
export function reconcile(card) {
  const bank = statement(card), rows = [], left = PAID.filter(p => p.card === card && p.d > -30 && p.d < 0);
  const take = f => { const i = left.findIndex(f); return i < 0 ? null : left.splice(i, 1)[0]; };
  const pass = (kind, f) => { for (const b of bank) if (!b.pair) { const p = take(x => f(x, b)); if (p) { b.pair = p; rows.push({ kind, b, p }); } } };
  pass('ok', (x, b) => x.d === b.d && x.sum === b.usd); pass('date', (x, b) => x.sum === b.usd && Math.abs(x.d - b.d) <= 3); pass('sum', (x, b) => x.d === b.d);
  for (const b of bank) if (!b.pair) rows.push({ kind: 'bank', b });
  for (const p of left) rows.push({ kind: 'meta', p });
  return rows.sort((x, y) => (y.b ?? y.p).d - (x.b ?? x.p).d);
}

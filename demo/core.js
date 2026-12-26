// Міні-демо: дані з JSON, правки зберігаються лише в localStorage цього браузера.
export const $ = s => document.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
const nf = new Intl.NumberFormat('uk-UA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money = n => nf.format(r2(n) || 0);
export const num = n => String(n).replace('.', ',');
export const plural = (n, one, few, many) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? one : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? few : many}`;
export const cap = s => s[0].toUpperCase() + s.slice(1);

// Дати в даних — зсув у днях від сьогодні, тому демо не старіє.
export const now = new Date();
export const dateOf = d => new Date(now.getFullYear(), now.getMonth(), now.getDate() + d);
export const dm = d => dateOf(d).toLocaleDateString('uk-UA', { day: '2-digit', month: '2-digit' });
export const dmy = d => dateOf(d).toLocaleDateString('uk-UA', { day: '2-digit', month: '2-digit', year: 'numeric' });
export const iso = d => dateOf(d).toLocaleDateString('sv');
export const off = s => { const x = new Date(`${s}T00:00`); return isNaN(x) ? 0 : Math.round((x - dateOf(0)) / 864e5); };
export const monthRange = m => { const y = now.getFullYear(), k = now.getMonth() + m; return [Math.round((new Date(y, k, 1) - dateOf(0)) / 864e5), Math.round((new Date(y, k + 1, 0) - dateOf(0)) / 864e5)]; };

export const STATUS = { new: 'Новий', buy: 'Докупівля', ok: 'Погоджено', done: 'Доставлено', adv: 'Авансовий рахунок', paid: 'Сплачено', cancel: 'Скасовано' };
export const PAY = { 1: 'Готівковий розрахунок', 2: 'Інтернет-оплата (Visa / MasterCard)', 3: 'На розрахунковий рахунок', 4: 'Банківською картою (POS-термінал)', 5: 'На розрахунковий рахунок (для юр. осіб)' };
export const INCOME = 'Оплата замовлень', GOODS = 'Склад';
const KEY = 'shop-demo-v2', DAY = now.toLocaleDateString('sv');

export let P, SUP, D; // товари, постачальники, змінні дані
export const ui = { week: 0, m: 0, q: '', st: '', org: '', sup: 0, left: '', right: '', cq: '', only: false, sel: new Set(), mt: 0, it: 'open', skip: {}, day: 1, ds: '', pane: 0, cur: [0, 0], open: new Set() };
export const undo = [];
export const PAGES = {}, ACT = {}, CH = {}, FORM = {};

export async function load() {
  const [a, orders, m, office] = await Promise.all(['products', 'orders', 'money', 'office'].map(async n => {
    const r = await fetch(`data/${n}.json`);
    if (!r.ok) throw new Error(n);
    return r.json();
  }));
  P = a.products; SUP = a.suppliers;
  D = { orders, ...m, ...office, matches: a.matches, place: P.map(p => p.f), folders: folderList(P.map(p => p.c)) };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.day === DAY) D = saved.data; else localStorage.removeItem(KEY);
  } catch { /* сховище недоступне: працюємо без збереження */ }
}
export function save() { try { localStorage.setItem(KEY, JSON.stringify({ day: DAY, data: D })); } catch { /* без збереження */ } }
export function clear() { try { localStorage.removeItem(KEY); } catch { /* нічого скидати */ } }
export function folderList(paths) {
  const set = new Set();
  for (const p of paths) if (p) p.split(' / ').forEach((_, i, a) => set.add(a.slice(0, i + 1).join(' / ')));
  return [...set].sort((a, b) => a.localeCompare(b, 'uk'));
}
let timer;
export function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(timer); timer = setTimeout(() => e.classList.remove('show'), 2600); }
let draw = () => {};
export const onRender = f => { draw = f; };
export const render = () => draw();
export const commit = text => { save(); render(); if (text) toast(text); };

export const total = (list, f) => list.reduce((n, o) => n + f(o), 0);
export const live = o => o.st !== 'cancel';
export const sale = o => r2(total(o.l, l => r2(l[1] * l[2])));
export const cost = o => r2(total(o.l, l => r2(l[1] * l[3])) + (o.loss ?? 0));
export const pct = (m, s) => s ? (m / s * 100).toFixed(1).replace('.', ',') + '%' : '—';
export const order = id => D.orders.find(o => o.id === +id);
export const nextId = l => Math.max(0, ...l.map(x => x.id)) + 1;
export const findProduct = text => { const t = text.trim().toLowerCase(); if (!t) return -1; const i = P.findIndex(p => `${p.n} (${p.a})`.toLowerCase() === t || p.a.toLowerCase() === t); return i >= 0 ? i : P.findIndex(p => p.n.toLowerCase().includes(t)); };

// ---------- Розмітка ----------
export const ic = n => `<i class="bi bi-${n}" aria-hidden="true"></i>`;
export const sup = i => `<span class="sup" style="background:${SUP[i].color}" title="${esc(SUP[i].name)}">${SUP[i].code}</span>`;
export const pic = i => P[i].u === 'послуга' ? '<span class="pic letter">П</span>' : `<img class="pic" src="img/${i}.jpg" alt="" loading="lazy" width="44" height="44">`;
export const badge = st => `<span class="st ${st}">${STATUS[st]}</span>`;
export const tile = (t, v, cls = '') => `<div class="tile ${cls}"><span>${t}</span>${v}</div>`;
export const opts = (list, cur) => list.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(cur ?? '') ? ' selected' : ''}>${esc(t)}</option>`).join('');
export const btn = (act, text, cls = '', extra = '') => `<button type="button" class="btn ${cls}" data-act="${act}" ${extra}>${text}</button>`;
export const monthNav = () => `<div class="week-nav">${btn('month', ic('chevron-left'), '', 'data-v="-1" aria-label="Попередній місяць"')}<b>${cap(new Date(now.getFullYear(), now.getMonth() + ui.m, 1).toLocaleDateString('uk-UA', { month: 'long', year: 'numeric' }).replace(' р.', ''))}</b>${btn('month', ic('chevron-right'), '', `data-v="1" aria-label="Наступний місяць"${ui.m >= 0 ? ' disabled' : ''}`)}</div>`;

// Комірка довідника, що зберігається одразу: шлях c (напр. "lists.0.v"), рядок i, поле k.
const at = c => c.split('.').reduce((x, k) => x[k], D);
export function edit(c, i, k, kind = 'text', label = '', options = []) {
  const v = at(c)[i][k], base = `id="ed-${c}-${i}-${k}" data-ch="ed" data-c="${c}" data-i="${i}" data-k="${k}" data-t="${kind}" aria-label="${esc(label || k)}"`;
  if (kind === 'check') return `<input type="checkbox" ${base} ${v ? 'checked' : ''}>`;
  if (kind === 'pick') return `<select ${base}>${opts(options, v)}</select>`;
  if (kind === 'num') return `<input type="number" step="0.01" class="num wide" ${base} value="${v ?? 0}">`;
  if (kind === 'date') return `<input type="date" ${base} value="${iso(v)}">`;
  return `<input ${base} value="${esc(v)}">`;
}
const FIXED = [INCOME, GOODS];
CH.ed = e => {
  const { c, i, k, t } = e.dataset, x = at(c)[+i], old = x[k], v = t === 'check' ? e.checked : t === 'num' ? r2(+e.value) : t === 'date' ? off(e.value) : t === 'pick' && /^\d+$/.test(e.value) ? +e.value : e.value.trim();
  if (k === 'n') {
    if (!v) { toast('Назва не може бути порожня'); return render(); }
    if (['items', 'wallets'].includes(c) && FIXED.includes(old)) { toast('Цю назву використовує програма, її не змінюють'); return render(); }
    // Назви статей і уточнень записані в операціях — перейменовуємо разом.
    if (c === 'items') { for (const o of [...D.ops, ...D.rules]) if (o.item === old) o.item = v; }
    if (c === 'buyers') { for (const o of D.orders) if (o.b === +i) o.who = v; }
    if (c.startsWith('lists.')) { for (const o of D.ops) if (o.ch === old) o.ch = v; }
  }
  x[k] = v; commit('Збережено');
};
// На ці рядки посилаються за номером: видаляємо лише невикористані й зсуваємо решту посилань.
const REFS = { orgs: () => [[D.orders, 'org'], [D.contracts, 'org'], [D.wallets, 'org']], buyers: () => [[D.orders, 'b'], [D.contracts, 'b'], [D.chats, 'b']], wallets: () => [[D.ops, 'w'], [D.ops, 'to'], [D.bank, 'acc']], cars: () => [[D.repairs, 'car']] };
ACT.del = v => {
  const l = at(v.c), i = +v.i, x = l[i], refs = REFS[v.c]?.() ?? [];
  if (refs.some(([list, k]) => list.some(o => o[k] === i)) || (v.c === 'items' && [...D.ops, ...D.rules].some(o => o.item === x.n)) || (['items', 'wallets'].includes(v.c) && FIXED.includes(x.n))) return toast('Використовується в інших записах. Можна зняти галочку «Активна».');
  l.splice(i, 1);
  for (const [list, k] of refs) for (const o of list) if (o[k] > i) o[k]--;
  if (v.c === 'buyers' || v.c === 'orgs') ui.no = undefined;
  ui.op = ui.rpo = ui.byOpen = undefined; commit('Видалено');
};

// Сума прописом для документів.
export function words(sum) {
  const ones = ['', 'один', 'два', 'три', 'чотири', 'п’ять', 'шість', 'сім', 'вісім', 'дев’ять', 'десять', 'одинадцять', 'дванадцять', 'тринадцять', 'чотирнадцять', 'п’ятнадцять', 'шістнадцять', 'сімнадцять', 'вісімнадцять', 'дев’ятнадцять'], tens = ['', '', 'двадцять', 'тридцять', 'сорок', 'п’ятдесят', 'шістдесят', 'сімдесят', 'вісімдесят', 'дев’яносто'], hund = ['', 'сто', 'двісті', 'триста', 'чотириста', 'п’ятсот', 'шістсот', 'сімсот', 'вісімсот', 'дев’ятсот'];
  const three = (n, fem) => [hund[Math.floor(n / 100)], ...(n % 100 < 20 ? [ones[n % 100]] : [tens[Math.floor(n % 100 / 10)], ones[n % 10]])].map(w => fem && w === 'один' ? 'одна' : fem && w === 'два' ? 'дві' : w).filter(Boolean).join(' ');
  const cents = Math.round(sum * 100), n = Math.floor(cents / 100), form = (x, f) => plural(x, ...f).split(' ')[1], parts = [], mln = Math.floor(n / 1e6), th = Math.floor(n % 1e6 / 1000);
  if (mln) parts.push(three(mln), form(mln, ['мільйон', 'мільйони', 'мільйонів']));
  if (th) parts.push(three(th, true), form(th, ['тисяча', 'тисячі', 'тисяч']));
  if (n % 1000) parts.push(three(n % 1000, true));
  return `${cap((parts.join(' ') || 'нуль') + ' ' + form(n, ['гривня', 'гривні', 'гривень']))} ${String(cents % 100).padStart(2, '0')} ${form(cents % 100, ['копійка', 'копійки', 'копійок'])}`;
}

// ---------- Спільні дії ----------
ACT.month = v => { ui.m += +v.v; render(); };
ACT.print = () => print();
ACT.csv = () => {
  const cell = c => { const i = c.querySelector('input,select'); return (i ? i.type === 'checkbox' ? (i.checked ? 'так' : '') : i.value : c.textContent).replace(/\s+/g, ' ').trim(); };
  const rows = [...document.querySelectorAll('#app table')].flatMap(t => [...[...t.rows].map(r => [...r.cells].flatMap(c => [cell(c), ...Array(c.colSpan - 1).fill('')])), []]);
  const text = '\ufeff' + rows.map(r => r.map(c => `"${(/^[=@]/.test(c) ? "'" : '') + c.replaceAll('"', '""')}"`).join(';')).join('\r\n'), a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })); a.download = `${$('#app h1').textContent.trim().slice(0, 60).replace(/[\\/:*?"<>|]/g, ' ')}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Таблицю збережено, відкривається в Excel');
};
CH.set = e => { ui[e.dataset.k] = e.dataset.n ? +e.value : e.value; render(); };
CH.flag = e => { ui[e.dataset.k] = e.checked; render(); };
CH.date = e => { ui[e.dataset.k] = off(e.value); render(); };
CH.byTo = e => { ui.byTo = off(e.value); render(); };
ACT.byOpen = v => { ui.byOpen = ui.byOpen === +v.v ? undefined : +v.v; render(); };

// Каса, банк, взаєморозрахунки, маржа, звіт. Усе рахується з однієї книги операцій D.ops.
import { P, SUP, D, ui, ACT, CH, FORM, PAGES, $, esc, r2, num, money, plural, dm, dmy, dateOf, cap, iso, off, sale, cost, pct, sup, order, opts, btn, ic, tile, live, total, monthRange, monthNav, commit, render, toast, edit, words, INCOME, GOODS, nextId } from './core.js';

const item = n => D.items.find(i => i.n === n);
const wallet = i => D.wallets[i]?.n ?? '—';
const effect = (o, w) => (o.w === w ? (o.k === 'in' ? o.sum : -o.sum) : 0) + (o.k === 'move' && o.to === w ? o.sum : 0);
export const balance = (w, till = Infinity) => r2(D.wallets[w].open + total(D.ops.filter(o => o.d <= till), o => effect(o, w)));
const bankBalance = (w, till = Infinity) => r2(D.wallets[w].open + total(D.bank.filter(b => b.acc === w && b.d <= till), b => b.sum));
export const stock = () => { const got = total(D.ops.filter(o => o.k === 'out' && o.item === GOODS), o => o.sum), used = total(D.orders.filter(o => live(o) && o.d <= 0), cost); return { got, used, left: D.wallets.find(w => w.n === GOODS).open + got - used }; };
const moneyWallets = () => D.wallets.map((w, i) => i).filter(i => D.wallets[i].n !== GOODS);

export function payOrder(o, op) {
  op.o = o.id; op.item = INCOME;
  if (o.st !== 'paid') { o.prev = o.st; o.st = 'paid'; }
}
export function addOp(v) { const op = { id: nextId(D.ops), d: 0, txt: '', item: '', ...v }; D.ops.push(op); return op; }
function dropOp(op) {
  D.ops.splice(D.ops.indexOf(op), 1);
  for (const b of D.bank) if (b.op === op.id) delete b.op;
  const o = op.o && order(op.o);
  if (o && !D.ops.some(x => x.o === o.id)) { o.st = o.prev ?? 'done'; delete o.prev; }
}

// ---------- Взаєморозрахунки ----------
function ledger(b, from, to) {
  const rows = [...D.orders.filter(o => o.b === b && live(o) && o.d <= to).map(o => ({ d: o.d, t: `Реалізація, замовлення № ${o.id}`, o: o.id, debit: sale(o), credit: 0 })), ...D.ops.filter(x => x.o && x.d <= to && order(x.o)?.b === b).map(x => ({ d: x.d, t: `Оплата, ${wallet(x.w)}`, o: x.o, debit: 0, credit: x.sum }))].sort((x, y) => x.d - y.d);
  const start = r2(D.buyers[b].open + total(rows.filter(r => r.d < from), r => r.debit - r.credit)), list = rows.filter(r => r.d >= from), debit = r2(total(list, r => r.debit)), credit = r2(total(list, r => r.credit));
  return { start, list, debit, credit, end: r2(start + debit - credit) };
}
const saldo = () => D.buyers.map((_, i) => ledger(i, -1e6, 0).end);
PAGES.buyers = () => {
  const q = (ui.byq ?? '').toLowerCase(), to = ui.byTo ?? 0;
  const list = D.buyers.map((b, i) => ({ b, i, x: ledger(i, -1e6, to) })).filter(({ b, x }) => (!q || `${b.n} ${b.inn}`.toLowerCase().includes(q)) && (!ui.byNz || x.end)).sort((a, z) => a.b.n.localeCompare(z.b.n, 'uk'));
  return `<div><h1>Взаєморозрахунки з покупцями</h1><p class="lead">Сальдо = залишок на дату початку + відвантажено (крім скасованих) − оплачено. Плюс: покупець винен нам, мінус: аванс покупця.</p></div>
  <div class="bar"><label>сальдо станом на <input type="date" id="byTo" data-ch="byTo" value="${iso(to)}"></label><input type="search" id="byq" data-in="byq" value="${esc(ui.byq)}" placeholder="Пошук покупця / ІПН" aria-label="Пошук покупця"><label><input type="checkbox" id="byNz" data-ch="flag" data-k="byNz" ${ui.byNz ? 'checked' : ''}> лише з ненульовим сальдо</label></div>
  <div class="scroll"><table class="cards"><thead><tr><th>Покупець</th><th class="r">Залишок на ${dmy(-90)}</th><th class="r">Відвантажено</th><th class="r">Оплачено</th><th class="r">Сальдо на ${dmy(to)}</th></tr></thead><tbody>${list.map(({ b, i, x }) => `<tr><td class="name"><button type="button" class="link" data-act="byOpen" data-v="${i}" id="by${i}" aria-expanded="${ui.byOpen === i}">${ic(ui.byOpen === i ? 'chevron-down' : 'chevron-right')} ${esc(b.n)}</button> <span class="dim small">${b.inn}</span> <a class="small" href="#recact/${i}">${ic('file-earmark-text')} акт звірки</a></td><td class="r" data-l="Залишок">${edit('buyers', i, 'open', 'num', 'Залишок на початок')}</td><td class="r" data-l="Відвантажено">${money(x.debit)}</td><td class="r" data-l="Оплачено">${money(x.credit)}</td><td class="r ${x.end > 0 ? 'bad' : x.end < 0 ? 'good' : ''}" data-l="Сальдо"><b>${money(x.end)}</b></td></tr>${ui.byOpen === i ? x.list.slice(-12).reverse().map(r => `<tr class="sub"><td>${dmy(r.d)} ${r.t} <a href="#order/${r.o}">відкрити</a></td><td class="hide"></td><td class="r" data-l="Відвантажено">${r.debit ? money(r.debit) : ''}</td><td class="r" data-l="Оплачено">${r.credit ? money(r.credit) : ''}</td><td class="hide"></td></tr>`).join('') : ''}`).join('')}</tbody><tfoot><tr><td>Разом</td><td class="r">${money(total(list, r => r.b.open))}</td><td class="r">${money(total(list, r => r.x.debit))}</td><td class="r">${money(total(list, r => r.x.credit))}</td><td class="r">${money(total(list, r => r.x.end))}</td></tr></tfoot></table></div>`;
};
PAGES.recact = arg => {
  const b = D.buyers[+arg]; if (!b) return '<h1>Покупця не знайдено</h1>';
  const from = ui.raFrom ?? -90, to = ui.raTo ?? 0, x = ledger(+arg, from, to), last = D.orders.filter(o => o.b === +arg).at(-1), org = D.orgs[last?.org ?? 0], c = D.contracts.find(c => c.b === +arg);
  return `<p class="noprint"><a href="#buyers">← Взаєморозрахунки з покупцями</a></p>
  <div class="bar noprint"><label>Період з <input type="date" id="raFrom" data-ch="date" data-k="raFrom" value="${iso(from)}"></label><label>по <input type="date" id="raTo" data-ch="date" data-k="raTo" value="${iso(to)}"></label>${btn('print', `${ic('printer')} Друк / PDF`, 'main')}${btn('csv', `${ic('download')} Excel`)}</div>
  <div class="doc"><h1>Акт звірки взаєморозрахунків</h1><p>за період з ${dmy(from)} по ${dmy(to)} між ${esc(org.n)} та ${esc(b.n)}${c ? `, ${esc(c.n)}` : ''}</p>
  <table><thead><tr><th>Дата</th><th>Документ</th><th class="r">Дебет</th><th class="r">Кредит</th></tr></thead><tbody><tr><td colspan="2"><b>Сальдо початкове</b></td><td class="r">${x.start > 0 ? money(x.start) : ''}</td><td class="r">${x.start < 0 ? money(-x.start) : ''}</td></tr>${x.list.map(r => `<tr><td>${dmy(r.d)}</td><td>${r.credit ? `Оплата згідно рахунку № ${r.o}` : `Видаткова накладна № ${r.o}`}</td><td class="r">${r.debit ? money(r.debit) : ''}</td><td class="r">${r.credit ? money(r.credit) : ''}</td></tr>`).join('')}<tr><td colspan="2"><b>Обороти за період</b></td><td class="r"><b>${money(x.debit)}</b></td><td class="r"><b>${money(x.credit)}</b></td></tr><tr><td colspan="2"><b>Сальдо кінцеве</b></td><td class="r"><b>${x.end > 0 ? money(x.end) : ''}</b></td><td class="r"><b>${x.end < 0 ? money(-x.end) : ''}</b></td></tr></tbody></table>
  <p>${x.end === 0 ? 'Заборгованість відсутня.' : `Станом на ${dmy(to)} заборгованість на користь ${esc(x.end > 0 ? org.n : b.n)}: <b>${money(Math.abs(x.end))} грн</b> (${words(Math.abs(x.end))}).`}</p><div class="signs"><div>Від ${esc(org.n)}</div><div>Від ${esc(b.n)}</div></div></div>`;
};

// ---------- Операції каси ----------
const KIND = { out: ['Витрата', 'гроші пішли', 'arrow-up'], in: ['Прихід', 'гроші прийшли', 'arrow-down'], move: ['Переміщення', 'між гаманцями', 'arrow-left-right'] };
function blank(k = 'out') { return { k, d: 0, sum: '', w: 1, to: 0, item: '', ch: '', txt: '' }; }
PAGES.ops = () => {
  const f = ui.op ??= blank(), [a, b] = monthRange(ui.m), q = (ui.oq ?? '').toLowerCase(), debt = saldo(), owe = total(debt.filter(x => x > 0), x => x), adv = total(debt.filter(x => x < 0), x => x), mw = moneyWallets(), all = total(mw, i => balance(i)), s = stock();
  const list = D.ops.filter(o => o.d >= a && o.d <= b && (!ui.ok || o.k === ui.ok) && (!ui.ow || o.w === +ui.ow || o.to === +ui.ow) && (!ui.oi || o.item === ui.oi) && (!q || `${o.txt} ${o.ch ?? ''} ${o.o ?? ''} ${o.sum}`.toLowerCase().includes(q))).sort((x, y) => y.d - x.d || y.id - x.id);
  const sumK = k => total(list.filter(o => o.k === k), o => o.sum), cnt = k => list.filter(o => o.k === k).length;
  const freq = [...Map.groupBy(D.ops.filter(o => o.k === f.k && o.item), o => o.item)].sort((x, y) => y[1].length - x[1].length).map(x => x[0]).slice(0, 7), ch = D.lists.find(l => l.n === item(f.item)?.list);
  const fld = (t, h) => `<label class="fld"><span>${t}</span>${h}</label>`, sel = (k, l, v) => `<select data-ch="op" data-k="${k}" id="op-${k}">${opts(l, v)}</select>`;
  let body = '';
  for (const [d, day] of Map.groupBy(list.slice(0, 250), o => o.d)) {
    body += `<tr class="dayrow"><td colspan="5">${ic('calendar3')} ${dmy(d)}, ${dateOf(d).toLocaleDateString('uk-UA', { weekday: 'long' })}, ${day.length} опер.</td><td class="r good">${money(total(day.filter(o => o.k === 'in'), o => o.sum))}</td><td class="r bad">${money(total(day.filter(o => o.k === 'out'), o => o.sum))}</td><td></td></tr>` + day.map(o => `<tr class="k-${o.k}"><td>${dm(o.d)}</td><td class="hide"><span class="kind ${o.k}">${ic(KIND[o.k][2])} ${KIND[o.k][0]}</span></td><td data-l="Гаманець">${esc(wallet(o.w))}${o.k === 'move' ? ' → ' + esc(wallet(o.to)) : ''}</td><td data-l="Стаття">${esc(o.item || (o.k === 'move' ? '' : 'без статті'))}${o.ch ? `, ${esc(o.ch)}` : ''}${o.o ? ` <a href="#order/${o.o}">№ ${o.o}</a>` : ''}</td><td class="small">${esc(o.txt)}</td><td class="r good ${o.k === 'in' ? '' : 'hide'}" data-l="Прихід">${o.k === 'in' ? '+' + money(o.sum) : ''}</td><td class="r ${o.k === 'out' ? 'bad' : 'hide'}" data-l="Витрата">${o.k === 'out' ? '−' + money(o.sum) : money(o.sum)}</td><td><div class="bar tight">${btn('opCopy', ic('copy'), 'sm', `data-id="${o.id}" title="Копіювати" aria-label="Копіювати"`)}${btn('opEdit', ic('pencil'), 'sm', `data-id="${o.id}" title="Змінити" aria-label="Змінити"`)}${btn('opDel', ic('x-lg'), 'no sm', `data-id="${o.id}" title="Видалити" aria-label="Видалити"`)}</div></td></tr>`).join('');
  }
  return `<div><h1>Операції каси</h1><p class="lead">Витрати, приходи й переміщення між гаманцями. Гаманці, статті та уточнення змінюються в <a href="#wallets">Довідниках</a>.</p></div>
  <div class="tiles">${mw.map(i => { const w = D.wallets[i], open = D.bank.filter(x => x.acc === i && !x.op && !x.hid), diff = i ? r2(balance(i) - bankBalance(i)) : 0; return tile(esc(w.n), `<b>${money(balance(i))}</b>${diff ? `<div class="small bad">≠ банк ${money(bankBalance(i))}, різниця ${money(diff)}</div>` : ''}${open.length ? `<a class="small" href="#bank">не рознесено: ${open.length}</a>` : ''}`); }).join('')}${tile('Разом', `<b>${money(all)}</b>`)}${tile('Сальдо покупців', `<b>${money(owe + adv)}</b><div class="small good">винні нам ${money(owe)}</div><div class="small bad">аванси ${money(-adv)}</div>`)}${tile('Разом із сальдо', `<b>${money(all + owe + adv)}</b>`)}${tile(`${ic('box-seam')} Склад, товару на`, `<b>${money(s.left)}</b><div class="small good">надійшло ${money(s.got)}</div><div class="small bad">на замовлення ${money(s.used)}</div>`)}</div>
  <form class="opform ${f.k}" data-form="op"><div class="bar">${Object.entries(KIND).map(([k, [t, sub, i]]) => `<button type="button" class="opkind ${k} ${f.k === k ? 'on' : ''}" data-act="opKind" data-v="${k}" aria-pressed="${f.k === k}">${ic(i)}<span><b>${t}</b><small>${sub}</small></span></button>`).join('')}</div>
  <div class="bar end">${fld('Дата', `<input type="date" id="op-d" data-ch="op" data-k="d" value="${iso(f.d)}">`)}${fld('Сума', `<input type="number" min="0.01" step="0.01" class="num wide" id="op-sum" data-ch="op" data-k="sum" value="${f.sum}" placeholder="0,00" required>`)}${fld(f.k === 'in' ? 'Куди (гаманець)' : 'Звідки (гаманець)', sel('w', mw.map(i => [i, wallet(i)]), f.w))}${f.k === 'move' ? fld('Куди', sel('to', mw.map(i => [i, wallet(i)]), f.to)) : fld('Стаття', sel('item', [['', '— оберіть статтю —'], ...D.items.filter(i => i.on && i.inc === (f.k === 'in')).map(i => [i.n, i.n])], f.item))}${ch && f.k !== 'move' ? fld(esc(ch.n), sel('ch', [['', '—'], ...ch.v.filter(v => v.on).map(v => [v.n, v.n])], f.ch)) : ''}${fld('Коментар', `<input id="op-txt" data-ch="op" data-k="txt" value="${esc(f.txt)}">`)}<button class="btn go">${f.id ? 'Зберегти зміни' : `Записати ${{ out: 'витрату', in: 'прихід', move: 'переміщення' }[f.k]}`}</button>${f.id ? btn('opKind', 'Скасувати', '', `data-v="${f.k}"`) : ''}</div>
  ${f.k === 'move' ? '' : `<div class="bar"><span class="cap">часто</span>${freq.map(x => btn('opItem', esc(x), 'sm pill', `data-v="${esc(x)}"`)).join('')}</div>`}</form>
  <div class="bar">${monthNav()}<select data-ch="set" data-k="ok" id="ok" aria-label="Вид">${opts([['', 'усі види'], ['out', 'витрати'], ['in', 'приходи'], ['move', 'переміщення']], ui.ok)}</select><select data-ch="set" data-k="ow" id="ow" aria-label="Гаманець">${opts([['', 'усі гаманці'], ...mw.map(i => [i, wallet(i)])], ui.ow)}</select><select data-ch="set" data-k="oi" id="oi" aria-label="Стаття">${opts([['', 'усі статті'], ...D.items.map(i => [i.n, i.n])], ui.oi)}</select><input type="search" id="oq" data-in="oq" value="${esc(ui.oq)}" placeholder="Пошук: коментар, уточнення" aria-label="Пошук операцій"></div>
  <div class="tiles flow">${tile(`↓ Прихід, ${cnt('in')}`, `<b class="good">+${money(sumK('in'))}</b>`)}${tile(`↑ Витрата, ${cnt('out')}`, `<b class="bad">−${money(sumK('out'))}</b>`)}${tile('Різниця', `<b>${money(sumK('in') - sumK('out'))}</b>`)}${tile(`⇄ Переміщено, ${cnt('move')}`, `<b>${money(sumK('move'))}</b>`)}</div>
  ${body ? `<div class="scroll"><table class="cards"><thead><tr><th>Дата</th><th>Вид</th><th>Гаманець</th><th>Стаття / уточнення</th><th>Коментар</th><th class="r">Прихід</th><th class="r">Витрата</th><th></th></tr></thead><tbody>${body}</tbody></table></div>` : '<p class="empty">Операцій не знайдено.</p>'}`;
};
ACT.opKind = v => { ui.op = { ...blank(v.v), ...(ui.op.id ? {} : { d: ui.op.d, sum: ui.op.sum, w: ui.op.w, txt: ui.op.txt }) }; render(); };
ACT.opItem = v => { ui.op.item = v.v; ui.op.ch = ''; render(); $('#op-sum').focus(); };
const opById = id => D.ops.find(o => o.id === +id);
ACT.opCopy = v => { const o = opById(v.id); ui.op = { ...blank(o.k), sum: o.sum, w: o.w, to: o.to ?? 0, item: o.item, ch: o.ch ?? '', txt: o.txt }; render(); scrollTo(0, 0); toast('Скопійовано у форму'); };
ACT.opEdit = v => { ui.op = { ...blank(), ch: '', to: 0, ...opById(v.id) }; render(); scrollTo(0, 0); };
ACT.opDel = v => { dropOp(opById(v.id)); commit('Операцію видалено'); };
CH.op = e => { const k = e.dataset.k; ui.op[k] = k === 'd' ? off(e.value) : ['w', 'to'].includes(k) ? +e.value : k === 'sum' ? r2(+e.value) : e.value; if (k === 'item') ui.op.ch = ''; if (k !== 'sum' && k !== 'txt') render(); };
FORM.op = () => {
  const f = ui.op; f.sum = r2(+$('#op-sum').value); f.txt = $('#op-txt').value.trim();
  if (!(f.sum > 0)) return toast('Введіть суму');
  if (f.k === 'move' ? f.w === f.to : !f.item) return toast(f.k === 'move' ? 'Оберіть різні гаманці' : 'Оберіть статтю');
  const v = { d: f.d, k: f.k, sum: f.sum, w: f.w, to: f.k === 'move' ? f.to : undefined, item: f.k === 'move' ? '' : f.item, ch: f.ch || undefined, txt: f.txt };
  if (f.id) Object.assign(opById(f.id), v); else addOp(v);
  const text = f.id ? 'Зміни збережено' : 'Операцію записано'; ui.op = blank(f.k); commit(text);
};

// ---------- Звірка з банком ----------
PAGES.reconcile = () => {
  const [a, b0] = monthRange(ui.m), b = Math.min(b0, 0), w = ui.rw ?? 1, rows = [];
  let prev = r2(balance(w, a - 1) - bankBalance(w, a - 1));
  for (let d = a; d <= b; d++) {
    const bl = D.bank.filter(x => x.acc === w && x.d === d), ol = D.ops.filter(o => o.d === d).map(o => effect(o, w)), pos = l => total(l.filter(x => x > 0), x => x), neg = l => -total(l.filter(x => x < 0), x => x), bb = bankBalance(w, d), kb = balance(w, d), diff = r2(kb - bb);
    rows.push({ d, bp: pos(bl.map(x => x.sum)), bn: neg(bl.map(x => x.sum)), kp: pos(ol), kn: neg(ol), bb, kb, diff, warn: diff !== prev, open: bl.filter(x => !x.op && !x.hid).length }); prev = diff;
  }
  const last = rows.at(-1), first = rows.find(r => r.diff);
  return `<div><h1>Звірка каси з банком</h1><p class="lead">По днях: залишок гаманця в касі й рахунку в банку на кінець дня. День, де різниця змінилась, позначено ⚠: там шукайте не рознесений рядок виписки, іншу суму чи дату.</p></div>
  <div class="bar"><select id="rw" data-ch="set" data-k="rw" data-n="1" aria-label="Рахунок">${opts([[1, wallet(1)], [2, wallet(2)]], w)}</select>${monthNav()}</div>
  ${last ? `<p>На кінець ${dm(last.d)}: банк <b>${money(last.bb)}</b>, каса <b>${money(last.kb)}</b>, ${last.diff ? `<b class="bad">різниця ${money(last.diff)}</b>, перше розходження: ${dm(first.d)}. <a href="#bank">Рознести рядки виписки</a>` : '<b class="good">сходиться</b>'}</p>
  <div class="scroll"><table class="cards"><thead><tr><th>Дата</th><th class="r">Банк +</th><th class="r">Банк −</th><th class="r">Каса +</th><th class="r">Каса −</th><th class="r">Залишок банк</th><th class="r">Залишок каса</th><th class="r">Різниця</th><th class="r">Не рознесено</th></tr></thead><tbody>${rows.map(r => `<tr><td>${dm(r.d)}, ${dateOf(r.d).toLocaleDateString('uk-UA', { weekday: 'short' })}</td>${[['Банк +', r.bp, 'good'], ['Банк −', r.bn, 'bad'], ['Каса +', r.kp, 'good'], ['Каса −', r.kn, 'bad']].map(([l, x, c]) => `<td class="r ${c}" data-l="${l}">${x ? money(x) : ''}</td>`).join('')}<td class="r" data-l="Залишок банк">${money(r.bb)}</td><td class="r" data-l="Залишок каса">${money(r.kb)}</td><td class="r ${r.diff ? 'bad' : 'good'}" data-l="Різниця">${r.warn && r.diff ? '⚠ ' : ''}${r.diff ? money(r.diff) : '✓'}</td><td class="r" data-l="Не рознесено">${r.open || ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">За цей місяць ще немає даних.</p>'}`;
};

// ---------- Прив'язка приходів ----------
const unlinked = () => D.ops.filter(o => o.k === 'in' && !o.o && (!o.item || item(o.item)?.n === INCOME));
function candidates(op) {
  return D.orders.filter(o => live(o) && o.st !== 'paid' && o.d <= 0).map(o => ({ o, why: [op.txt.includes(String(o.id)) && 'номер у призначенні', Math.abs(sale(o) - op.sum) < 0.01 && 'сума'].filter(Boolean) })).filter(x => x.why.length).sort((a, b) => b.why.length - a.why.length);
}
PAGES.link = () => {
  const list = unlinked().map(op => ({ op, c: candidates(op) })).filter(x => ui.lkAll || x.c.length), pick = list.filter(x => x.c.length);
  return `<div><h1>Прив’язка приходів до замовлень</h1><p class="lead">Приходи в касі, ще не прив’язані до замовлення, і замовлення, які підходять: за номером у призначенні чи сумою. Прихід стане оплатою, а замовлення сплаченим.</p></div>
  <div class="bar">${btn('linkAll', `${ic('link-45deg')} Прив’язати обрані (${pick.length})`, 'yes', pick.length ? '' : 'disabled')}<label><input type="checkbox" id="lkAll" data-ch="flag" data-k="lkAll" ${ui.lkAll ? 'checked' : ''}> показати й без підібраних</label></div>
  ${list.length ? `<div class="scroll"><table class="cards"><thead><tr><th>Дата</th><th>Гаманець</th><th>Призначення</th><th class="r">Сума</th><th>Замовлення</th><th></th></tr></thead><tbody>${list.map(({ op, c }) => `<tr><td>${dmy(op.d)}</td><td data-l="Гаманець">${esc(wallet(op.w))}</td><td>${esc(op.txt)}</td><td class="r good" data-l="Сума">${money(op.sum)}</td><td><div>${c.length ? `<a href="#order/${c[0].o.id}">№ ${c[0].o.id}</a> ${esc(c[0].o.who)}, ${money(sale(c[0].o))}<div class="small good">збіг: ${c[0].why.join(', ')}</div>` : '<span class="dim">не знайдено</span>'}</div></td><td>${c.length ? btn('link', 'Прив’язати', 'sm yes', `data-id="${op.id}"`) : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">Усі приходи вже прив’язані до замовлень.</p>'}`;
};
const linkOne = op => { const c = candidates(op)[0]; if (c) payOrder(c.o, op); return !!c; };
ACT.link = v => { linkOne(opById(v.id)); commit('Прив’язано, замовлення сплачене'); };
ACT.linkAll = () => { const n = unlinked().filter(linkOne).length; commit(`Прив’язано: ${n}`); };

// ---------- Маржа ----------
const TABS = [['order', 'По замовленнях'], ['client', 'По клієнтах'], ['shop', 'По магазинах']];
PAGES.margin = () => {
  const [a, b] = monthRange(ui.m), list = D.orders.filter(o => live(o) && o.d >= a && o.d <= b).sort((x, y) => x.d - y.d || x.id - y.id), S = total(list, sale), C = total(list, cost), tab = ui.mg ?? 'order';
  const by = o => { const r = SUP.map(() => 0); for (const l of o.l) r[P[l[0]].s] += r2(l[1] * l[3]); return r; };
  const addAll = l => l.map(by).reduce((x, y) => x.map((v, i) => v + y[i]), SUP.map(() => 0)), all = addAll(list), used = SUP.map((_, i) => i).filter(i => all[i]), loss = total(list, o => o.loss ?? 0);
  const cells = l => { const r = addAll(l), s = total(l, sale), c = total(l, cost); return `${used.map(i => `<td class="r supc">${r[i] ? money(r[i]) : ''}</td>`).join('')}${loss ? `<td class="r bad">${total(l, o => o.loss ?? 0) ? money(total(l, o => o.loss ?? 0)) : ''}</td>` : ''}<td class="r"><b>${money(c)}</b></td><td class="r"><b>${money(s)}</b></td><td class="r good"><b>${money(s - c)}</b></td><td class="r">${pct(s - c, s)}</td>`; };
  const heads = `${used.map(i => `<th class="r"><span class="dot" style="background:${SUP[i].color}"></span>${esc(SUP[i].name)}</th>`).join('')}${loss ? '<th class="r">Збитки</th>' : ''}<th class="r">Закупка</th><th class="r">Продаж</th><th class="r">Маржа</th><th class="r">%</th>`;
  let table;
  if (tab === 'order') table = `<thead><tr><th>Дата</th><th>№</th><th>Відправник</th><th>Одержувач</th>${heads}</tr></thead><tbody>${[...Map.groupBy(list, o => o.d)].map(([d, l]) => `<tr class="dayrow"><td colspan="4">${ic('calendar3')} ${dmy(d)}, ${plural(l.length, 'замовлення', 'замовлення', 'замовлень')}</td>${cells(l)}</tr>${l.map(o => `<tr><td>${dm(d)}</td><td><a href="#order/${o.id}">${o.id}</a></td><td class="nw">${esc(D.orgs[o.org].n)}</td><td class="nw">${esc(o.who)}</td>${cells([o])}</tr>`).join('')}`).join('')}</tbody>`;
  else if (tab === 'client') table = `<thead><tr><th>Покупець</th><th class="r">Замовлень</th>${heads}</tr></thead><tbody>${[...Map.groupBy(list, o => o.who)].sort((x, y) => total(y[1], o => sale(o) - cost(o)) - total(x[1], o => sale(o) - cost(o))).map(([k, l]) => `<tr><td class="nw">${esc(k)}</td><td class="r">${l.length}</td>${cells(l)}</tr>`).join('')}</tbody>`;
  else table = `<thead><tr><th>Магазин</th><th class="r">Замовлень</th><th class="r">Закупка</th><th class="r">Продаж</th><th class="r">Маржа</th><th class="r">%</th></tr></thead><tbody>${SUP.map((s, i) => { const ls = list.flatMap(o => o.l.filter(l => P[l[0]].s === i)), sv = total(ls, l => r2(l[1] * l[2])), c = total(ls, l => r2(l[1] * l[3])); return ls.length ? `<tr><td>${sup(i)} ${esc(s.name)}</td><td class="r">${list.filter(o => o.l.some(l => P[l[0]].s === i)).length}</td><td class="r">${money(c)}</td><td class="r">${money(sv)}</td><td class="r good"><b>${money(sv - c)}</b></td><td class="r">${pct(sv - c, sv)}</td></tr>` : ''; }).join('')}</tbody>`;
  return `<div><h1>Маржа</h1><p class="lead">Замовлення за датою відвантаження: закупка окремо по кожному постачальнику, продаж і маржа. Скасовані не враховуються.</p></div>
  <div class="bar">${monthNav()}${btn('csv', `${ic('download')} Excel`)}</div>
  <div class="tiles">${tile('Продаж', `<b>${money(S)}</b><div class="small dim">${plural(list.length, 'замовлення', 'замовлення', 'замовлень')}</div>`)}${tile('Закупка', `<b>${money(C)}</b>`)}${tile('Маржа', `<b class="good">${money(S - C)}</b><div class="small dim">${pct(S - C, S)} від продажу</div>`, 'green')}${tile('Закупка по постачальниках', `<div class="stack">${used.map(i => `<i style="flex:${all[i]};background:${SUP[i].color}" title="${esc(SUP[i].name)}: ${money(all[i])}"></i>`).join('')}</div><div class="small">${used.map(i => `<span class="nw"><span class="dot" style="background:${SUP[i].color}"></span>${esc(SUP[i].name)} ${Math.round(all[i]).toLocaleString('uk-UA')}</span>`).join(' ')}</div>`, 'big')}</div>
  <div class="seg">${TABS.map(([v, t]) => btn('mg', t, tab === v ? 'on' : '', `data-v="${v}" aria-pressed="${tab === v}"`)).join('')}</div>
  ${list.length ? `<div class="scroll"><table class="mg">${table}</table></div>` : '<p class="empty">За цей місяць замовлень немає.</p>'}`;
};
ACT.mg = v => { ui.mg = v.v; render(); };

// ---------- Звіт ----------
PAGES.report = () => {
  const done = D.orders.filter(o => live(o) && o.d <= 0), ym = d => { const x = dateOf(d); return x.getFullYear() * 12 + x.getMonth(); };
  const months = [...new Set([...done, ...D.ops].map(x => ym(x.d)))].sort((a, b) => a - b), name = m => new Date(Math.floor(m / 12), m % 12, 1).toLocaleDateString('uk-UA', { month: 'short' }).replace('.', '') + ' ' + String(Math.floor(m / 12)).slice(2);
  const row = (title, val, cls = '', fmt = x => x ? money(x) : '—') => `<tr class="${cls}"><td>${title}</td>${[...months.map(m => o => ym(o.d) === m), () => true].map(f => { const x = val(f); return `<td class="r ${x < 0 && cls === 'net' ? 'bad' : ''}">${fmt(x)}</td>`; }).join('')}</tr>`;
  const S = f => total(done.filter(f), sale), C = f => total(done.filter(f), cost), out = (f, t) => total(D.ops.filter(o => o.k === 'out' && f(o) && t(o)), o => o.sum), opex = o => (item(o.item)?.kind ?? 'opex') === 'opex', E = f => out(f, opex), profit = f => S(f) - C(f) - E(f);
  const th = `<th></th>${months.map(m => `<th class="r">${name(m)}</th>`).join('')}<th class="r">Разом</th>`, all = () => true, p = profit(all), items = D.items.filter(i => !i.inc && i.kind === 'opex' && out(all, o => o.item === i.n));
  return `<div><h1>Звіт: прибуток і витрати</h1><p class="lead">По місяцях: маржа замовлень мінус операційні витрати = чистий прибуток. Закупка товару прибуток не зменшує, вона в блоці «Рух грошей». Вид статті змінюється в <a href="#items">Статтях витрат</a>.</p></div>
  <div class="bar">${btn('csv', `${ic('download')} Excel`)}</div>
  <div class="tiles">${tile('Продаж', `<b>${money(S(all))}</b>`)}${tile('Маржа', `<b>${money(S(all) - C(all))}</b> ${pct(S(all) - C(all), S(all))}`)}${tile('Операційні витрати', `<b class="bad">${money(E(all))}</b>`)}${tile('Чистий прибуток', `<b class="${p < 0 ? 'bad' : 'good'}">${money(p)}</b>`)}</div>
  <div class="scroll"><table class="kr"><thead><tr>${th}</tr></thead><tbody>${row('Замовлень', f => done.filter(f).length, '', x => x)}${row('Продаж', S)}${row('Закупка', C)}${row('Маржа', f => S(f) - C(f), 'm')}${row('Операційні витрати', f => -E(f), 'ex')}${row('Чистий прибуток', profit, 'net')}${row('% від продажу', f => S(f) ? profit(f) / S(f) : 0, 'dim small', x => (x * 100).toFixed(1).replace('.', ',') + '%')}<tr class="dim small"><td colspan="${months.length + 2}">Рух грошей (у прибуток не входить)</td></tr>${row('Не операційні витрати', f => -out(f, o => !opex(o)))}${row('Прихід у касу', f => total(D.ops.filter(o => o.k === 'in' && f(o)), o => o.sum))}</tbody></table></div>
  <h2>Витрати по статтях</h2><div class="scroll"><table class="kr"><thead><tr>${th}</tr></thead><tbody>${[...Map.groupBy(items, i => i.g || 'Без групи')].map(([g, l]) => row(esc(g), f => out(f, o => l.some(i => i.n === o.item)), 'g') + l.map(i => row(esc(i.n), f => out(f, o => o.item === i.n), 'it') + (i.list ? [...new Set(D.ops.filter(o => o.item === i.n && o.ch).map(o => o.ch))].map(c => row(esc(c), f => out(f, o => o.item === i.n && o.ch === c), 'it2')).join('') : '')).join('')).join('')}</tbody></table></div>`;
};

// ---------- Банк ----------
// Підказка: оплата замовлення (номер + сума) або витрата за правилом.
function hint(b) {
  if (b.sum > 0) { const o = D.orders.find(o => live(o) && o.st !== 'paid' && (b.o === o.id || b.txt.includes(String(o.id))) && Math.abs(sale(o) - b.sum) < 0.01) ?? (b.o && order(b.o)?.st !== 'paid' ? order(b.o) : null); return o ? { o } : null; }
  const r = D.rules.find(r => r.on && r.text && `${b.who} ${b.txt}`.toLowerCase().includes(r.text.toLowerCase()));
  return r ? { item: r.item } : null;
}
export const openLines = () => D.bank.filter(b => !b.op && !b.hid);
function post(b) {
  const h = hint(b), op = addOp({ d: b.d, k: b.sum > 0 ? 'in' : 'out', sum: Math.abs(b.sum), w: b.acc, item: h?.item ?? '', txt: b.txt });
  if (h?.o) payOrder(h.o, op);
  b.op = op.id;
}
PAGES.bank = () => {
  const [a, z] = monthRange(ui.m), q = (ui.bq ?? '').toLowerCase(), open = openLines(), ready = open.filter(hint), run = D.wallets.map(w => w.open);
  const all = D.bank.map(b => ({ b, bal: run[b.acc] = r2(run[b.acc] + b.sum) })).reverse(), month = all.filter(({ b }) => b.d >= a && b.d <= z);
  const list = month.filter(({ b }) => (!ui.ba || b.acc === +ui.ba) && (ui.bs === 'hid' ? b.hid : !b.hid) && (ui.bs !== 'open' || !b.op) && (!q || `${b.who} ${b.txt} ${Math.abs(b.sum)} ${money(Math.abs(b.sum))}`.toLowerCase().includes(q)));
  const pill = (v, t, l) => `<button type="button" class="bs-bank" data-act="ba" data-v="${v}" aria-pressed="${(ui.ba ?? '') === v}">${esc(t)}${l.length ? ` <i>${l.length}</i>` : ''}</button>`, flow = (w, s) => money(Math.abs(total(month.filter(({ b }) => b.acc === w && Math.sign(b.sum) === s), x => x.b.sum)));
  return `<div><h1>Виписка банку</h1><p class="lead">Рядки виписки приходять самі, але в <a href="#ops">касу</a> потрапляють лише після підтвердження. Програма підказує оплату замовлення або статтю за <a href="#rules">правилом</a>.</p></div>
  <div class="bar">${pill('', 'Усі рахунки', open)}${[1, 2].map(i => pill(String(i), wallet(i), open.filter(b => b.acc === i))).join('')}</div>
  <div class="bar">${[1, 2].map(i => { const x = open.filter(b => b.acc === i).length; return `<div class="bs-tile">${esc(wallet(i))}<b>${money(run[i])}</b><span class="good">+${flow(i, 1)}</span> <span class="bad">−${flow(i, -1)}</span> за місяць<br>${x ? `<span class="hint">не рознесено: ${x}</span>` : '<span class="good">усе рознесено</span>'}</div>`; }).join('')}</div>
  <div class="bar">${monthNav()}<select id="bs" data-ch="set" data-k="bs" aria-label="Рядки">${opts([['', 'усі рядки'], ['open', 'не рознесені'], ['hid', 'сховані']], ui.bs)}</select><input type="search" id="bq" data-in="bq" value="${esc(ui.bq)}" placeholder="Контрагент, призначення, сума" aria-label="Пошук у виписці">${btn('csv', `${ic('download')} Excel`)}<span class="dim small">рядків: ${list.length}</span></div>
  ${ready.length ? `<div class="hint-bar">${ic('lightbulb')} З підказкою: <b>${plural(ready.length, 'рядок', 'рядки', 'рядків')}</b> на суму ${money(total(ready, b => Math.abs(b.sum)))}${btn('postall', `${ic('check-lg')} Внести за підказками (${ready.length})`, 'yes sm')}</div>` : ''}
  ${list.length ? `<div class="scroll"><table class="cards"><thead><tr><th>Дата</th><th>Рахунок</th><th>Контрагент / призначення</th><th class="r">Надходження</th><th class="r">Списання</th><th class="r">Залишок</th><th>Каса</th></tr></thead><tbody>${list.map(({ b, bal }) => { const h = b.op ? null : hint(b), op = b.op && opById(b.op); return `<tr><td class="nw" data-l="Дата"><span><b>${dm(b.d)}</b> <span class="dim">${b.t}</span></span></td><td class="hide"><span class="tag ${b.acc === 2 ? 'done' : 'dark'}">${esc(wallet(b.acc))}</span></td><td class="name">${esc(b.who)}<div class="dim small">${esc(b.txt)}</div></td><td class="r good ${b.sum > 0 ? '' : 'hide'}" data-l="Надходження">${b.sum > 0 ? '+' + money(b.sum) : ''}</td><td class="r bad ${b.sum < 0 ? '' : 'hide'}" data-l="Списання">${b.sum < 0 ? '−' + money(-b.sum) : ''}</td><td class="r dim hide">${money(bal)}</td><td><div class="bar tight">${op ? `<span class="good small">${ic('check-lg')} в касі</span>${op.o ? `<a class="small" href="#order/${op.o}">№ ${op.o}</a>` : ''}${btn('unpost', 'відв’язати', 'sm bare', `data-id="${b.id}"`)}` : b.hid ? btn('hide', 'показати', 'sm', `data-id="${b.id}"`) : `${h ? `<span class="hint ${h.o ? '' : 'out'}">${h.o ? `Оплата № ${h.o.id}` : esc(h.item)}</span>` : ''}${btn('post', h ? `${ic('check-lg')} В касу` : '→ В касу без статті', h ? 'yes sm' : 'sm', `data-id="${b.id}"`)}${btn('hide', 'сховати', 'sm bare', `data-id="${b.id}"`)}`}</div></td></tr>`; }).join('')}</tbody></table></div>` : '<p class="empty">Рядків не знайдено.</p>'}`;
};
const line = id => D.bank.find(b => b.id === +id);
ACT.ba = v => { ui.ba = v.v; render(); };
ACT.post = v => { post(line(v.id)); commit('Рядок внесено в касу'); };
ACT.postall = () => { const l = openLines().filter(hint); l.forEach(post); commit(`Внесено рядків: ${l.length}`); };
ACT.unpost = v => { const b = line(v.id), op = opById(b.op); if (op) dropOp(op); delete b.op; commit('Операцію прибрано з каси'); };
ACT.hide = v => { const b = line(v.id); b.hid = !b.hid; commit(b.hid ? 'Рядок сховано' : 'Рядок повернуто'); };

PAGES.rules = () => `<div><h1>Правила рознесення виписки</h1><p class="lead">Правило каже, яку статтю поставити рядку виписки, якщо в контрагенті чи призначенні є потрібний текст.</p></div>
  <form class="card bar end" data-form="rule"><label class="fld"><span>Текст у контрагенті / призначенні</span><input id="rText" required></label><label class="fld"><span>Стаття</span><select id="rItem">${opts(D.items.filter(i => !i.inc).map(i => [i.n, i.n]), '')}</select></label><label class="fld"><span>Примітка</span><input id="rNote"></label><button class="btn main">+ Додати правило</button></form>
  <div class="scroll"><table class="cards"><thead><tr><th>Текст</th><th>Стаття витрати</th><th class="r">Підходить рядків</th><th>Примітка</th><th>Активне</th><th></th></tr></thead><tbody>${D.rules.map((r, i) => `<tr><td data-l="Текст">${edit('rules', i, 'text')}</td><td data-l="Стаття"><select id="ed-rules-${i}-item" data-ch="ed" data-c="rules" data-i="${i}" data-k="item" aria-label="Стаття">${opts(D.items.filter(x => !x.inc).map(x => [x.n, x.n]), r.item)}</select></td><td class="r" data-l="Підходить">${D.bank.filter(b => b.sum < 0 && r.text && `${b.who} ${b.txt}`.toLowerCase().includes(r.text.toLowerCase())).length}</td><td data-l="Примітка">${edit('rules', i, 'note')}</td><td data-l="Активне">${edit('rules', i, 'on', 'check')}</td><td>${btn('del', ic('x-lg'), 'no sm', `data-c="rules" data-i="${i}" aria-label="Видалити"`)}</td></tr>`).join('')}</tbody></table></div>`;
FORM.rule = () => { D.rules.push({ text: $('#rText').value.trim(), item: $('#rItem').value, note: $('#rNote').value.trim(), on: true }); commit('Правило додано'); };

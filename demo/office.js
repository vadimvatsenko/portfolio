// Чати, акти, документи, замовлення постачальникам, автомобілі, довідники.
import { P, SUP, D, ui, ACT, CH, FORM, PAGES, $, esc, r2, num, money, plural, dm, dmy, dateOf, iso, off, sale, cost, pct, sup, pic, order, opts, btn, ic, tile, live, total, commit, render, toast, edit, words, findProduct, nextId, STATUS, PAY, GOODS } from './core.js';
import { addOp, balance, stock } from './cash.js';

const longDate = d => dateOf(d).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' });
const isService = l => P[l[0]].u === 'послуга';

// ---------- Повідомлення ----------
PAGES.messages = arg => {
  const q = (ui.mq ?? '').toLowerCase(), last = c => c.m.at(-1), list = D.chats.map((c, i) => ({ c, i, b: D.buyers[c.b] })).filter(x => !q || `${x.b.n} ${x.c.m.map(m => m.t).join(' ')}`.toLowerCase().includes(q)).sort((x, y) => last(x.c).a - last(y.c).a);
  const at = a => { const t = new Date(Date.now() - a * 6e4); return t.toDateString() === new Date().toDateString() ? t.toTimeString().slice(0, 5) : t.toLocaleDateString('uk-UA', { day: '2-digit', month: '2-digit' }); };
  const c = arg === undefined || arg === '' ? null : D.chats[+arg], b = c && D.buyers[c.b];
  if (c?.un) { c.un = 0; queueMicrotask(() => commit()); }
  return `<h1>Повідомлення</h1><div class="chat ${c ? 'has' : ''}"><div class="threads"><input type="search" id="mq" data-in="mq" value="${esc(ui.mq)}" placeholder="Пошук: ім’я, текст" aria-label="Пошук чатів">${list.map(({ c: x, i, b }) => `<a class="thread ${x === c ? 'cur' : ''}" href="#messages/${i}">${ic(x.site ? 'globe2' : 'telegram')}<span class="n"><b>${esc(b.n)}</b><small>${last(x).out ? 'Ви: ' : ''}${esc(last(x).t)}</small></span><span class="small dim">${at(last(x).a)}${x.un ? `<i class="cnt">${x.un}</i>` : ''}</span></a>`).join('')}</div>
  ${c ? `<div class="talk"><div class="talk-head"><a class="back" href="#messages" aria-label="До списку">←</a><b>${esc(b.n)}</b> <span class="tag">${c.site ? 'Сайт' : 'Telegram'}</span> <span class="small dim">${esc(b.ph)}</span></div><div class="bubbles" id="bub">${c.m.map(m => `<div class="msg ${m.out ? 'out' : ''}">${esc(m.t)}<small>${m.out ? 'demo, ' : ''}${at(m.a)}</small></div>`).join('')}</div><form class="bar" data-form="msg" data-i="${arg}"><input id="msg" placeholder="Відповідь… (Enter: надіслати)" aria-label="Відповідь" autocomplete="off" style="flex:1"><button class="btn main">Надіслати</button></form></div>
  <div class="who"><div class="cap">Покупець</div><p><b>${esc(b.n)}</b><br>${esc(b.ph)}<br><a href="#contractors">у довіднику</a></p><div class="cap">Замовлення</div>${D.orders.filter(o => o.b === c.b).slice(-9).reverse().map(o => `<div class="small"><a href="#order/${o.id}">№ ${o.id}</a>, ${dm(o.d)}, ${money(sale(o))}<br><span class="dim">${STATUS[o.st]}</span></div>`).join('')}</div>` : '<p class="empty">Оберіть чат ліворуч.</p>'}</div>`;
};
FORM.msg = f => { const t = $('#msg').value.trim(); if (!t) return; $('#msg').value = ''; D.chats[+f.dataset.i].m.push({ a: 0, out: 1, t }); commit('У демо повідомлення нікому не надсилається'); const x = $('#bub'); x.scrollTop = x.scrollHeight; $('#msg').focus(); };

// ---------- Друковані документи ----------
const KINDS = { order: 'Замовлення покупця', invoice: 'Рахунок на оплату', waybill: 'Видаткова накладна', act: 'Акт наданих послуг' };
PAGES.print = (id, kind) => {
  const o = order(id); if (!o || !KINDS[kind]) return '<h1>Документ не знайдено</h1>';
  const org = D.orgs[o.org], b = D.buyers[o.b], c = o.firm && D.contracts.find(c => c.b === o.b), act = D.acts.find(a => a.o === o.id);
  const lines = o.l.filter(l => kind === 'act' ? isService(l) : kind === 'waybill' ? !isService(l) : true), sum = total(lines, l => r2(l[1] * l[2]));
  const title = kind === 'invoice' ? `Рахунок на оплату по замовленню № ${o.id} від ${longDate(o.cd)}` : kind === 'waybill' ? `Видаткова накладна № ${o.id} від ${longDate(o.d)}` : kind === 'act' ? `Акт надання послуг № ${act?.no ?? '—'} від ${longDate(act?.d ?? o.d)}` : `Замовлення № ${o.id} від ${longDate(o.cd)}`;
  const kv = (k, v) => `<div class="kv"><u>${k}</u><div>${v}</div></div>`;
  return `<div class="bar noprint"><a href="${kind === 'act' ? '#acts' : `#order/${o.id}`}">← ${kind === 'act' ? 'До актів' : 'До замовлення'}</a>${btn('print', `${ic('printer')} Друк`, 'main')}<label><input type="checkbox" id="stamp" data-ch="flag" data-k="stamp" ${ui.stamp ? 'checked' : ''}> З печаткою</label>${btn('print', 'Зберегти у PDF')}${btn('csv', 'Зберегти у Excel')}${Object.entries(KINDS).filter(([k]) => k !== kind && (k !== 'act' || act)).map(([k, t]) => `<a class="btn sm" href="#print/${o.id}/${k}">${t}</a>`).join('')}</div>
  <div class="doc"><h1>${title}</h1>${kv(kind === 'act' ? 'Виконавець:' : 'Постачальник:', `<b>${esc(org.n)}</b><br>П/р ${org.iban}, у банку ${esc(org.bank)}, МФО ${org.mfo},<br>юр. адреса: ${esc(org.ad)},<br>ІПН ${org.inn}`)}${kv(kind === 'act' ? 'Замовник:' : 'Покупець:', `<b>${esc(o.who)}</b><br>Тел.: ${esc(o.ph)}${kind === 'act' ? '' : `<br>Адреса доставки: ${esc(o.ad)}<br>Доставка: ${dmy(o.d)}`}${b.inn ? `<br>ІПН ${b.inn}` : ''}`)}${kind === 'act' ? '' : kv('Спосіб оплати:', PAY[o.pay])}${kv('Договір:', c ? esc(c.n) : 'Без договору')}
  <table><thead><tr><th>№</th>${kind === 'order' ? '<th></th>' : ''}<th>Артикул</th><th>${kind === 'act' ? 'Найменування послуг' : 'Товари (роботи, послуги)'}</th><th>Кількість</th><th>Од.</th><th>Ціна</th><th>Сума</th></tr></thead><tbody>${lines.map((l, i) => `<tr><td>${i + 1}</td>${kind === 'order' ? `<td>${pic(l[0])}</td>` : ''}<td>${P[l[0]].a}</td><td>${esc(P[l[0]].n)}</td><td class="r">${num(l[1])}</td><td>${P[l[0]].u}</td><td class="r">${money(l[2])}</td><td class="r">${money(l[1] * l[2])}</td></tr>`).join('')}</tbody></table>
  <p class="r"><b>Разом: ${money(sum)}</b></p><p>Всього найменувань ${lines.length}, на суму ${money(sum)} грн.<br><b>${words(sum)}</b></p>${kind === 'act' ? '<p>Сторони претензій одна до одної не мають.</p>' : ''}
  <div class="signs"><div>${kind === 'waybill' ? 'Відвантажив' : kind === 'act' ? 'Від виконавця' : 'Виписав(ла)'}: ${esc(org.who)}${ui.stamp ? '<span class="stamp">ЗРАЗОК<br>демо</span>' : ''}</div>${['waybill', 'act'].includes(kind) ? `<div>${kind === 'act' ? 'Від замовника' : 'Отримав(ла)'}:</div>` : ''}</div></div>`;
};
export const printLinks = o => ['order', 'invoice', 'waybill'].map(k => `<a class="btn" href="#print/${o.id}/${k}">${KINDS[k]}</a>`).join('') + (o.l.some(isService) ? btn('act', KINDS.act, '', `data-id="${o.id}"`) : '');

// ---------- Акти ----------
PAGES.acts = () => {
  const all = D.orders.filter(o => live(o) && o.l.some(isService)).map(o => ({ o, a: D.acts.find(a => a.o === o.id) })).sort((x, y) => !!x.a - !!y.a || y.o.d - x.o.d), n = all.filter(x => x.a).length, t = ui.at ?? 'all', list = all.filter(x => t === 'all' || (t === 'yes') === !!x.a);
  return `<div><h1>Акти наданих послуг</h1><p class="lead">Замовлення, де є послуги. На послуги друкується акт приймання-передачі: у видатковій накладній їх немає, у рахунку є. Номер і дату акта можна змінити.</p></div>
  <div class="seg">${[['all', `Усі (${all.length})`], ['no', `Без акта (${all.length - n})`], ['yes', `З актом (${n})`]].map(([v, x]) => btn('at', x, t === v ? 'on' : '', `data-v="${v}" aria-pressed="${t === v}"`)).join('')}</div>
  <div class="scroll"><table class="cards"><thead><tr><th>Акт №</th><th>Дата акта</th><th>Замовлення</th><th>Замовник</th><th>Послуги</th><th class="r">Сума</th><th></th></tr></thead><tbody>${list.map(({ o, a }) => { const l = o.l.filter(isService), i = D.acts.indexOf(a); return `<tr class="${a ? '' : 'todo'}"><td data-l="Акт №">${a ? edit('acts', i, 'no', 'num', 'Номер акта') : '—'}</td><td data-l="Дата">${a ? edit('acts', i, 'd', 'date', 'Дата акта') : '—'}</td><td data-l="Замовлення"><span><a href="#order/${o.id}">${o.id}</a> від ${dmy(o.d)}</span></td><td class="name">${esc(o.who)}</td><td class="small">${[...new Set(l.map(x => esc(P[x[0]].n)))].join('; ')}</td><td class="r" data-l="Сума">${money(total(l, x => r2(x[1] * x[2])))}</td><td><div class="bar tight">${a ? `<a class="btn sm" href="#print/${o.id}/act">Відкрити / друк</a>${btn('del', ic('x-lg'), 'no sm', `data-c="acts" data-i="${i}" aria-label="Видалити акт"`)}` : btn('act', 'Створити акт', 'main sm', `data-id="${o.id}"`)}</div></td></tr>`; }).join('') || '<tr><td colspan="7" class="empty">Порожньо.</td></tr>'}</tbody></table></div>`;
};
ACT.at = v => { ui.at = v.v; render(); };
ACT.act = v => { const o = order(v.id); if (!D.acts.some(a => a.o === o.id)) { D.acts.push({ no: Math.max(0, ...D.acts.map(a => a.no)) + 1, o: o.id, d: Math.min(0, o.d) }); commit('Акт створено'); } location.hash = `#print/${o.id}/act`; };

// ---------- Картка товару ----------
PAGES.product = id => {
  const p = P[+id]; if (!p) return '<h1>Товар не знайдено</h1>';
  const used = D.orders.filter(o => live(o) && o.l.some(l => l[0] === +id)), hist = [0, 14, 28, 42, 56].map((d, i) => ({ d: -d, p: r2(p.p * (1 - i * 0.015)) })), pair = D.matches.filter(m => m.st !== 2 && (m.a === +id || m.b === +id)).map(m => m.a === +id ? m.b : m.a);
  const kv = (k, v) => `<tr><td><b>${k}</b></td><td>${v}</td></tr>`;
  return `<p class="dim small"><a href="#catalog">Командер каталогу</a> / ${esc(SUP[p.s].name)} / ${p.a}</p><h1>${esc(p.n)}</h1><div class="product">${p.u === 'послуга' ? '<div class="photo">П</div>' : `<img class="photo" src="img/${+id}.jpg" alt="${esc(p.n)}">`}<div><table class="plain">${kv('Артикул магазину', p.a)}${kv('Постачальник', `${sup(p.s)} ${esc(SUP[p.s].name)}`)}${kv('Категорія', esc(p.c))}${kv('Наш каталог', D.place[+id] ? esc(D.place[+id]) : '<span class="bad">не розкладено</span>')}${p.b ? kv('Бренд', esc(p.b)) : ''}${kv('Одиниця', p.u)}${kv('Ціна закупівлі', money(p.p))}${kv('Ціна продажу (+32%)', `<b>${money(p.p * 1.32)}</b>`)}${kv('Продано', `${num(r2(total(used, o => total(o.l.filter(l => l[0] === +id), l => l[1]))))} ${p.u} у ${used.length} замовленнях`)}</table>
  <h2>Історія цін</h2><div class="scroll"><table><thead><tr><th>Дата</th><th class="r">Ціна</th><th class="r">Зміна</th></tr></thead><tbody>${hist.map((h, i) => `<tr><td>${dmy(h.d)}</td><td class="r">${money(h.p)}</td><td class="r ${hist[i + 1] ? 'bad' : 'dim'}">${hist[i + 1] ? '+' + money(h.p - hist[i + 1].p) : 'перший запис'}</td></tr>`).join('')}</tbody></table></div>
  ${pair.length ? `<h2>Такий самий в інших постачальників</h2>${pair.map(i => `<p>${sup(P[i].s)} <a href="#product/${i}">${esc(P[i].n)}</a>, ${money(P[i].p)}</p>`).join('')}` : ''}</div></div>`;
};

// ---------- Замовлення постачальникам ----------
const sourceOrders = s => D.orders.filter(o => live(o) && s.ship.includes(o.d) && o.l.some(l => !s.sup || s.sup.includes(P[l[0]].s)));
const sourceLines = (s, o) => o.l.filter(l => !s.sup || s.sup.includes(P[l[0]].s));
PAGES.sorders = () => `<div class="head"><div><h1>Замовлення постачальникам</h1><p class="dim">Збираються із замовлень покупців. Постачальники = магазини.</p></div><a class="btn main" href="#sordernew">+ Нове замовлення постачальнику</a></div>
  <div class="scroll"><table class="cards"><thead><tr><th>Дата закупівлі</th><th>Відвантаження</th><th>Постачальники</th><th class="r">Замовлень</th><th class="r">Рядків</th><th class="r">Сума</th><th></th></tr></thead><tbody>${D.sorders.map((s, i) => ({ s, i })).sort((a, b) => b.s.buy - a.s.buy || b.s.id - a.s.id).map(({ s, i }) => { const l = sourceOrders(s).flatMap(o => sourceLines(s, o)); return `<tr data-go="#sorder/${s.id}"><td><a href="#sorder/${s.id}"><b>${dmy(s.buy)}</b></a></td><td data-l="Відвантаження">${s.ship.map(dmy).join(', ')}</td><td><span>${[...new Set(l.map(x => P[x[0]].s))].sort().map(sup).join(' ')}</span></td><td class="r" data-l="Замовлень">${sourceOrders(s).length}</td><td class="r" data-l="Рядків">${l.length}</td><td class="r" data-l="Сума">${money(total(l, x => r2(x[1] * x[3])))}</td><td>${btn('del', 'Видалити', 'no sm', `data-c="sorders" data-i="${i}"`)}</td></tr>`; }).join('')}</tbody></table></div>`;
PAGES.sorder = id => {
  const s = D.sorders.find(s => s.id === +id); if (!s) return '<h1>Замовлення не знайдено</h1><p><a href="#sorders">До списку</a></p>';
  const src = sourceOrders(s), sups = [...new Set(src.flatMap(o => sourceLines(s, o).map(l => P[l[0]].s)))].sort(), all = ui.soAll;
  const head = '<thead><tr><th>№</th><th></th><th>Артикул</th><th>Найменування</th><th class="r">Кількість</th><th class="r">Ціна</th><th class="r">Сума</th></tr></thead>', row = (i, q, p, n) => `<tr><td>${n}</td><td>${pic(i)}</td><td class="small">${P[i].a}</td><td class="name">${esc(P[i].n)}</td><td class="r" data-l="Кількість"><b>${num(q)} ${P[i].u}</b></td><td class="r" data-l="Ціна">${p ? money(p) : '—'}</td><td class="r" data-l="Сума">${p ? money(q * p) : '—'}</td></tr>`;
  const block = v => {
    if (all) { const m = new Map(); for (const o of src) for (const l of sourceLines(s, o)) if (P[l[0]].s === v) { const x = m.get(l[0]) ?? [0, l[3]]; m.set(l[0], [r2(x[0] + l[1]), l[3]]); } return [...m].map(([i, [q, p]], n) => row(i, q, p, n + 1)).join(''); }
    return src.map(o => { const l = sourceLines(s, o).filter(l => P[l[0]].s === v); return l.length ? `<tr class="pick"><td colspan="7">${esc(o.who)}, ${esc(o.ad)} <small>замовлення САЙТ-${String(o.id).padStart(6, '0')}</small></td></tr>${l.map((x, n) => row(x[0], x[1], x[3], n + 1)).join('')}` : ''; }).join('');
  };
  return `<p class="noprint"><a href="#sorders">← До списку замовлень постачальникам</a></p><h1>Замовлення постачальнику від ${dmy(s.buy)}</h1>
  <div class="bar noprint">${btn('print', `${ic('printer')} Друк`, 'main')}${btn('csv', `${ic('download')} Excel`)}</div><div class="tiles">${tile('Дата закупівлі', `<b>${dmy(s.buy)}</b>`)}${tile('Дати відвантаження', `<b>${s.ship.map(dmy).join(', ')}</b>`)}${tile('Замовлень-джерел', `<b>${src.length}</b>`)}${tile('Сума', `<b>${money(total(src, o => total(sourceLines(s, o), l => r2(l[1] * l[3]))))}</b>`)}</div>
  <div class="seg noprint">${btn('soAll', 'З покупцями', all ? '' : 'on', 'data-v=""')}${btn('soAll', 'Загальний список', all ? 'on' : '', 'data-v="1"')}</div>${sups.map(v => `<section><h2>${sup(v)} ${esc(SUP[v].name)}</h2><div class="scroll"><table class="cards">${head}<tbody>${block(v)}</tbody></table></div></section>`).join('') || '<p class="empty">На ці дати замовлень немає.</p>'}`;
};
ACT.soAll = v => { ui.soAll = v.v; render(); };
PAGES.sordernew = () => {
  const f = ui.sn ??= { buy: 0, ship: [1], sup: SUP.map((_, i) => i).filter(i => SUP[i].name !== 'Послуги') }, n = sourceOrders(f).length;
  return `<p><a href="#sorders">← До списку замовлень постачальникам</a></p><h1>Нове замовлення постачальнику</h1><form data-form="sorder" class="card">
  <div class="bar end"><label class="fld"><span>Дата закупівлі</span><input type="date" id="snBuy" data-ch="snBuy" value="${iso(f.buy)}"></label></div>
  <div><div class="cap">Дати відвантаження</div><div class="bar">${[-1, 0, 1, 2, 3].map(d => `<label class="check"><input type="checkbox" id="sd${d}" data-ch="snShip" data-v="${d}" ${f.ship.includes(d) ? 'checked' : ''}> ${dm(d)} (${D.orders.filter(o => live(o) && o.d === d).length})</label>`).join('')}</div></div>
  <div><div class="cap">Постачальники</div><div class="bar">${SUP.map((s, i) => `<label class="check"><input type="checkbox" id="ss${i}" data-ch="snSup" data-v="${i}" ${f.sup.includes(i) ? 'checked' : ''}> ${esc(s.name)}</label>`).join('')}</div></div>
  <p>Підходить: <b>${plural(n, 'замовлення', 'замовлення', 'замовлень')}</b> покупців</p><div><button class="btn main" ${n ? '' : 'disabled'}>Сформувати замовлення постачальнику</button></div></form>`;
};
CH.snBuy = e => { ui.sn.buy = off(e.value); };
const toggle = (l, v) => { const i = l.indexOf(v); i < 0 ? l.push(v) : l.splice(i, 1); };
CH.snShip = e => { toggle(ui.sn.ship, +e.dataset.v); render(); };
CH.snSup = e => { toggle(ui.sn.sup, +e.dataset.v); render(); };
FORM.sorder = () => { const s = { id: nextId(D.sorders), ...ui.sn, ship: [...ui.sn.ship].sort((a, b) => a - b) }; D.sorders.push(s); ui.sn = undefined; commit('Замовлення постачальнику сформовано'); location.hash = `#sorder/${s.id}`; };

// ---------- Нове замовлення ----------
PAGES.new = () => {
  const f = ui.no ??= { org: 0, b: '', d: 1, ad: '', note: '', l: [] }, b = D.buyers[f.b];
  return `<p><a href="#orders">← До списку замовлень</a></p><h1>Нове замовлення</h1>
  <form class="card" data-form="order"><div class="grid2"><label class="fld"><span>Відвантажувач (продавець)</span><select id="noOrg" data-ch="no" data-k="org">${opts(D.orgs.map((o, i) => [i, o.n]), f.org)}</select></label><label class="fld"><span>Покупець</span><select id="noB" data-ch="no" data-k="b" required>${opts([['', '— оберіть —'], ...D.buyers.map((x, i) => [i, x.n]).sort((x, y) => x[1].localeCompare(y[1], 'uk'))], f.b)}</select></label><label class="fld"><span>Дата відвантаження</span><input type="date" id="noD" data-ch="no" data-k="d" value="${iso(f.d)}"></label><label class="fld"><span>Адреса доставки</span><input id="noAd" data-ch="no" data-k="ad" value="${esc(f.ad)}"></label><label class="fld wide2"><span>Коментар клієнта</span><input id="noNote" data-ch="no" data-k="note" value="${esc(f.note)}"></label></div></form>
  <h2>Товари</h2><div class="scroll"><table class="cards"><thead><tr><th>№</th><th></th><th>Артикул</th><th>Найменування</th><th class="r">Кількість</th><th class="r">Ціна</th><th class="r">Сума</th><th></th></tr></thead><tbody>${f.l.map((l, i) => `<tr><td>${i + 1}</td><td>${pic(l[0])}</td><td class="small">${P[l[0]].a}</td><td class="name">${esc(P[l[0]].n)}</td><td class="r" data-l="Кількість"><span><input class="num" type="number" min="0.1" step="${P[l[0]].u === 'кг' ? 0.1 : 1}" value="${l[1]}" id="nq${i}" data-ch="noQ" data-i="${i}" aria-label="Кількість"> ${P[l[0]].u}</span></td><td class="r" data-l="Ціна">${money(l[2])}</td><td class="r" data-l="Сума"><b>${money(l[1] * l[2])}</b></td><td>${btn('noDel', ic('x-lg'), 'no sm', `data-i="${i}" aria-label="Прибрати"`)}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="6">Разом</td><td class="r">${money(total(f.l, l => r2(l[1] * l[2])))}</td><td></td></tr></tfoot></table></div>
  <form class="bar" data-form="noAdd"><input type="search" id="noAdd" list="goods" placeholder="Пошук товару: назва або артикул" aria-label="Товар" style="width:min(460px,100%)"><datalist id="goods">${P.map(p => `<option value="${esc(`${p.n} (${p.a})`)}">`).join('')}</datalist><button class="btn">${ic('plus-lg')} Додати</button></form>
  <div class="bar">${btn('noSave', 'Створити замовлення', 'main', b && f.l.length ? '' : 'disabled')}${b && f.l.length ? '' : '<span class="dim">Оберіть покупця й додайте товар.</span>'}</div>`;
};
CH.no = e => { const k = e.dataset.k, f = ui.no; f[k] = k === 'd' ? off(e.value) : k === 'org' ? +e.value : k === 'b' ? (e.value === '' ? '' : +e.value) : e.value; if (k === 'b' && f.b !== '') f.ad = D.buyers[f.b].ad[0]?.replace(/^Київ, /, '') ?? ''; render(); };
CH.noQ = e => { const v = r2(+e.value); if (v > 0) ui.no.l[+e.dataset.i][1] = v; else toast('Введіть додатне число'); render(); };
ACT.noDel = v => { ui.no.l.splice(+v.i, 1); render(); };
FORM.order = () => ACT.noSave();
FORM.noAdd = () => { const i = findProduct($('#noAdd').value); if (i < 0) return toast('Такого товару немає'); const x = ui.no.l.find(l => l[0] === i); if (x) x[1] = r2(x[1] + 1); else ui.no.l.push([i, 1, P[i].u === 'послуга' ? 350 : r2(P[i].p * 1.32), P[i].p]); $('#noAdd').value = ''; render(); };
ACT.noSave = () => {
  const f = ui.no, b = D.buyers[f.b]; if (!b || !f.l.length) return toast('Оберіть покупця й додайте товар');
  const o = { id: nextId(D.orders), d: f.d, cd: 0, t: new Date().toTimeString().slice(0, 5), who: b.n, b: f.b, firm: b.firm, org: f.org, ph: b.ph, ad: f.ad, pay: b.firm ? 5 : 1, st: 'new', note: f.note || undefined, l: f.l };
  D.orders.push(o); ui.no = undefined; commit(`Замовлення № ${o.id} створено`); location.hash = `#order/${o.id}`;
};

// ---------- Автомобілі ----------
const repairSum = r => total(r.l, x => r2(x.q * x.p));
PAGES.repairs = () => {
  const q = (ui.rq ?? '').toLowerCase(), list = D.repairs.map((r, i) => ({ r, i })).filter(({ r }) => (!ui.rc || r.car === +ui.rc) && (!q || `${r.n} ${r.sup} ${r.no} ${r.l.map(x => x.n).join(' ')}`.toLowerCase().includes(q))).sort((a, b) => b.r.d - a.r.d);
  return `<div class="head"><h1>Ремонти</h1><a href="#cars">Машини →</a></div>
  <details class="card" ${ui.rOpen ? 'open' : ''}><summary><b>+ Новий ремонт</b></summary><form class="bar end" data-form="repair"><label class="fld"><span>Дата</span><input type="date" id="rpD" value="${iso(0)}"></label><label class="fld"><span>Машина</span><select id="rpC">${opts(D.cars.map((c, i) => [i, c.n]), 0)}</select></label><label class="fld"><span>Пробіг, км</span><input type="number" id="rpK" class="num wide" min="0" required></label><label class="fld"><span>Опис роботи</span><input id="rpN" required></label><label class="fld"><span>СТО</span><input id="rpS"></label><label class="fld"><span>Сума</span><input type="number" step="0.01" min="0.01" id="rpP" class="num wide" required></label><label class="check"><input type="checkbox" id="rpO" checked> записати витрату в касу</label><button class="btn main">Зберегти</button></form></details>
  <div class="bar"><select id="rc" data-ch="set" data-k="rc" aria-label="Машина">${opts([['', 'Усі машини'], ...D.cars.map((c, i) => [i, c.n])], ui.rc)}</select><input type="search" id="rq" data-in="rq" value="${esc(ui.rq)}" placeholder="Опис, запчастина, СТО, №" aria-label="Пошук ремонтів"><span>Ремонтів: ${list.length}, разом: <b>${money(total(list, x => repairSum(x.r)))} грн</b></span></div>
  <div class="scroll"><table class="cards"><thead><tr><th>Дата</th><th>Машина</th><th class="r">Пробіг, км</th><th>Опис</th><th>СТО / продавець</th><th class="r">Сума, грн</th><th></th></tr></thead><tbody>${list.map(({ r, i }) => `<tr><td data-l="Дата">${dmy(r.d)}</td><td class="name">${esc(D.cars[r.car]?.n ?? '—')} <span class="dim small">${esc(D.cars[r.car]?.plate ?? '')}</span></td><td class="r" data-l="Пробіг">${r.km.toLocaleString('uk-UA')}</td><td><div>${esc(r.n)}<br><button type="button" class="link small" data-act="rpo" data-v="${i}" id="rp${i}" aria-expanded="${ui.rpo === i}">${ic(ui.rpo === i ? 'chevron-down' : 'chevron-right')} роботи й запчастини: ${r.l.length}</button></div></td><td class="small">${esc(r.sup)} <span class="dim">${esc(r.no)}</span></td><td class="r" data-l="Сума"><b>${money(repairSum(r))}</b></td><td>${btn('del', ic('x-lg'), 'no sm', `data-c="repairs" data-i="${i}" aria-label="Видалити"`)}</td></tr>${ui.rpo === i ? r.l.map(x => `<tr class="sub"><td class="hide"></td><td colspan="4">${ic(x.work ? 'wrench' : 'gear')} ${esc(x.n)}, ${num(x.q)} × ${money(x.p)}</td><td class="r">${money(x.q * x.p)}</td><td class="hide"></td></tr>`).join('') : ''}`).join('')}</tbody></table></div>`;
};
ACT.rpo = v => { ui.rpo = ui.rpo === +v.v ? undefined : +v.v; render(); };
FORM.repair = () => {
  const v = id => $(id).value.trim(), sum = r2(+v('#rpP')), car = +v('#rpC'), d = off(v('#rpD'));
  D.repairs.unshift({ car, d, km: +v('#rpK'), n: v('#rpN'), sup: v('#rpS'), no: '', l: [{ n: v('#rpN'), work: 1, q: 1, p: sum }] });
  if ($('#rpO').checked) addOp({ d, k: 'out', sum, w: 0, item: 'Ремонт авто', ch: D.cars[car].n, txt: v('#rpN') });
  ui.rpo = undefined; commit('Ремонт збережено');
};

// ---------- Довідники ----------
// col: [ключ, заголовок, вид, варіанти]
function directory({ title, lead, c, list, cols, form, guard = '', extra }) {
  const q = (ui.dq?.[c] ?? '').toLowerCase(), rows = list().map((x, i) => ({ x, i })).filter(({ x }) => !q || JSON.stringify(x).toLowerCase().includes(q));
  return `<div><h1>${title}</h1><p class="lead">${lead}</p></div>${form ? `<form class="card bar end" data-form="dir" data-c="${c}">${form}<button class="btn main">+ Додати</button></form>` : ''}
  <div class="bar"><input type="search" id="dq" data-in="dq" data-c="${c}" value="${esc(ui.dq?.[c])}" placeholder="Пошук" aria-label="Пошук"><span class="dim small">Усього: ${rows.length}</span></div>
  <div class="scroll"><table class="cards dir"><thead><tr>${cols.map(k => `<th class="${k[2] === 'num' ? 'r' : ''}">${k[1]}</th>`).join('')}${extra ? `<th>${extra[0]}</th>` : ''}<th>Активна</th><th></th></tr></thead><tbody>${rows.map(({ x, i }) => `<tr>${cols.map(([k, t, kind, o]) => `<td data-l="${t}" class="${kind === 'num' ? 'r' : ''}">${edit(c, i, k, kind, t, o)}</td>`).join('')}${extra ? `<td data-l="${extra[0]}">${extra[1](x, i)}</td>` : ''}<td data-l="Активна">${edit(c, i, 'on', 'check')}</td><td>${btn('del', ic('x-lg'), 'no sm', `data-c="${c}" data-i="${i}" data-g="${guard}" aria-label="Видалити"`)}</td></tr>`).join('')}</tbody></table></div>`;
}
const inp = (k, t, req = '', type = 'text') => `<label class="fld"><span>${t}</span><input name="${k}" type="${type}" ${req}></label>`, pick = (k, t, o) => `<label class="fld"><span>${t}</span><select name="${k}">${opts(o, '')}</select></label>`;
const orgOpts = () => D.orgs.map((o, i) => [i, o.n]), buyerOpts = () => D.buyers.map((b, i) => [i, b.n]), listOpts = () => [['', '— не треба —'], ...D.lists.map(l => [l.n, l.n])];
PAGES.orgs = () => directory({ title: 'Організації', lead: 'Від імені яких виписуються документи. Змініть назву чи рахунок, і вони зміняться в рахунках та накладних.', c: 'orgs', guard: 'org', list: () => D.orgs, cols: [['n', 'Ім’я'], ['inn', 'ІНН'], ['ad', 'Юридична адреса'], ['ph', 'Телефон'], ['iban', 'Рахунок'], ['bank', 'Банк'], ['who', 'Відповідальна особа']], form: inp('n', 'Ім’я', 'required') + inp('inn', 'ІНН') + inp('ad', 'Юридична адреса') + inp('ph', 'Телефон') });
PAGES.contractors = () => directory({ title: 'Контрагенти', lead: 'Довідник покупців: адреси, відповідальні особи, телефони.', c: 'buyers', guard: 'b', list: () => D.buyers, cols: [['n', 'Назва'], ['firm', 'Юр. особа', 'check'], ['inn', 'ІНН'], ['ph', 'Телефон'], ['em', 'E-mail']], extra: ['Адреси та особи', x => `<span class="small">${[...x.ad, ...x.who].map(esc).join('<br>') || '—'}</span>`], form: inp('n', 'Назва', 'required') + inp('inn', 'ІНН') + inp('ph', 'Телефон') + inp('em', 'E-mail') + inp('ad', 'Адреса') });
PAGES.contracts = () => directory({ title: 'Договори', lead: 'Договір підставляється в документи покупця.', c: 'contracts', list: () => D.contracts, cols: [['no', 'Договір №'], ['org', 'Організація', 'pick', orgOpts()], ['b', 'Контрагент', 'pick', buyerOpts()], ['n', 'Назва'], ['d', 'Дата укладення', 'date']], form: inp('no', 'Договір №', 'required') + pick('org', 'Організація', orgOpts()) + pick('b', 'Контрагент', buyerOpts()) + inp('n', 'Назва', 'required') });
PAGES.wallets = () => directory({ title: 'Гаманці', lead: 'Де лежать гроші: рахунки й готівка. Залишок = залишок на початок + приходи − витрати ± переміщення.', c: 'wallets', guard: 'w', list: () => D.wallets, cols: [['n', 'Гаманець'], ['open', 'Залишок на початок', 'num'], ['note', 'Примітка']], extra: ['Зараз', (x, i) => `<b class="nw">${money(x.n === GOODS ? stock().left : balance(i))}</b>`], form: inp('n', 'Новий гаманець', 'required') + inp('open', 'Залишок на початок', 'step="0.01"', 'number') });
PAGES.items = () => directory({ title: 'Статті витрат і приходів', lead: 'Довідник статей каси. «Не операційні» статті не зменшують прибуток у звіті.', c: 'items', guard: 'item', list: () => D.items, cols: [['n', 'Стаття'], ['g', 'Група'], ['list', 'Уточнення', 'pick', listOpts()], ['kind', 'Вид у звіті', 'pick', [['opex', 'Операційні'], ['nonop', 'Не операційні']]], ['inc', 'Прихід', 'check'], ['note', 'Примітка']], form: inp('n', 'Нова стаття', 'required') + inp('g', 'Група') + pick('list', 'Уточнення', listOpts()) });
PAGES.cars = () => directory({ title: 'Машини', lead: 'Довідник для розділу «Ремонти».', c: 'cars', guard: 'car', list: () => D.cars, cols: [['n', 'Назва'], ['plate', 'Держномер'], ['vin', 'VIN'], ['note', 'Примітка']], form: inp('n', 'Назва', 'required') + inp('plate', 'Держномер') + inp('vin', 'VIN') });
PAGES.lists = () => {
  const i = Math.min(ui.li ?? 0, D.lists.length - 1), l = D.lists[i];
  return `<div><h1>Списки для уточнення</h1><p class="lead">Списки, з яких обирається уточнення до статті: кому зарплата, яку машину заправили. Прив’язка до статті в <a href="#items">Статтях витрат</a>.</p></div>
  <div class="split"><div class="card"><b>Списки</b><form class="bar" data-form="list"><input id="liN" placeholder="напр. Співробітники" aria-label="Новий список" required style="flex:1;min-width:0"><button class="btn main" aria-label="Додати список">+</button></form>${D.lists.map((x, n) => btn('li', `<span style="flex:1;text-align:left">${esc(x.n)}</span><span class="cnt grey">${x.v.length}</span>`, n === i ? 'on' : '', `data-v="${n}"`)).join('')}</div>
  ${l ? `<div class="card"><div class="head"><b>${esc(l.n)}</b><span class="dim small">Статті: ${D.items.filter(x => x.list === l.n).map(x => esc(x.n)).join(', ') || '—'}</span></div><form class="bar" data-form="dir" data-c="lists.${i}.v"><input name="n" placeholder="нове значення" aria-label="Нове значення" required><button class="btn">+ Додати</button></form><div class="scroll"><table class="dir"><thead><tr><th>Значення</th><th>Примітка</th><th>Активне</th><th></th></tr></thead><tbody>${l.v.map((_, n) => `<tr><td>${edit(`lists.${i}.v`, n, 'n')}</td><td>${edit(`lists.${i}.v`, n, 'note')}</td><td>${edit(`lists.${i}.v`, n, 'on', 'check')}</td><td>${btn('del', ic('x-lg'), 'no sm', `data-c="lists.${i}.v" data-i="${n}" aria-label="Видалити"`)}</td></tr>`).join('')}</tbody></table></div></div>` : ''}</div>`;
};
ACT.li = v => { ui.li = +v.v; render(); };
FORM.list = () => { D.lists.push({ n: $('#liN').value.trim(), v: [] }); ui.li = D.lists.length - 1; commit('Список додано'); };
const NEW = { buyers: () => ({ firm: 0, who: [], open: 0 }), items: () => ({ kind: 'opex', inc: false, note: '' }), wallets: () => ({ note: '' }), orgs: () => ({ iban: '—', bank: '—', mfo: '—', who: '' }), contracts: () => ({ d: 0 }), cars: () => ({ note: '' }) };
FORM.dir = f => {
  const c = f.dataset.c, v = Object.fromEntries([...new FormData(f)].map(([k, x]) => [k, x.trim()])), l = c.split('.').reduce((x, k) => x[k], D);
  if (l.some(x => x.n && x.n === v.n)) return toast('Така назва вже є');
  if (c === 'buyers') v.ad = v.ad ? [v.ad] : [];
  if (c === 'wallets') v.open = +v.open || 0;
  if (c === 'contracts') { v.org = +v.org; v.b = +v.b; }
  l.push({ note: '', ...NEW[c]?.(), ...v, on: true }); commit('Додано');
};

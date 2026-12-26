// Головна, замовлення, автозамовлення, командер каталогу, однакові товари, накладні.
import { P, SUP, D, ui, undo, ACT, CH, FORM, PAGES, $, esc, r2, num, money, plural, dm, dmy, dateOf, now, cap, sale, cost, pct, sup, pic, badge, order, opts, btn, ic, tile, live, total, commit, render, toast, folderList, findProduct, nextId, STATUS, PAY, INCOME, GOODS } from './core.js';
import { addOp, balance, payOrder, openLines } from './cash.js';
import { printLinks } from './office.js';

export const counts = () => ({ orders: D.orders.filter(o => o.st === 'new').length, messages: total(D.chats, c => c.un), matches: D.matches.filter(m => !m.st).length, invoices: D.invoices.filter(i => !i.st).length, bank: openLines().length });
// ---------- Головна ----------
PAGES.home = home; function home() {
  const earn = l => total(l, o => sale(o) - cost(o)), day = d => D.orders.filter(o => live(o) && o.d === d), span = w => { const [a, b] = weekRange(w); return D.orders.filter(o => live(o) && o.d >= a && o.d <= b); };
  const n = counts(), today = day(0), next = day(1), week = span(0), prev = span(-1), days = Array.from({ length: 14 }, (_, i) => i - 13).map(d => ({ d, l: day(d), v: earn(day(d)) })), max = Math.max(1, ...days.map(x => x.v));
  const cash = total(D.wallets.map((w, i) => i).filter(i => D.wallets[i].n !== GOODS), i => balance(i)), free = D.place.filter(f => f === null).length;
  const kpi = (i, t, v, sub, h) => `<a class="kpi" href="#${h}">${ic(i)}<span>${t}</span><b>${v}</b><small>${sub}</small></a>`;
  const todo = [['orders', 'bag-check', 'Нові замовлення', n.orders], ['messages', 'chat-dots', 'Непрочитані повідомлення', n.messages], ['invoices', 'telegram', 'Накладні чекають перевірки', n.invoices], ['bank', 'bank', 'Рядки виписки не рознесені', n.bank], ['matches', 'intersect', 'Пари товарів на перевірку', n.matches], ['catalog', 'columns-gap', 'Товари без папки', free]].filter(x => x[3]);
  const near = D.orders.filter(o => live(o) && o.d >= 0).sort((a, b) => a.d - b.d || b.id - a.id).slice(0, 6);
  const buy = SUP.map((s, i) => ({ s, i, v: total(week, o => total(o.l.filter(l => P[l[0]].s === i), l => r2(l[1] * l[3]))) })).filter(x => x.v).sort((a, b) => b.v - a.v), top = buy[0]?.v ?? 1;
  const go = [['orders', 'bag-check', 'Замовлення', 'список, картка, документи'], ['auto', 'magic', 'Автозамовлення', 'що купити на завтра'], ['catalog', 'columns-gap', 'Командер каталогу', 'товари по папках'], ['matches', 'intersect', 'Однакові товари', 'де дешевше'], ['ops', 'journal-arrow-down', 'Операції каси', 'витрати й приходи'], ['bank', 'list-columns-reverse', 'Виписка банку', 'рознесення за підказкою'], ['margin', 'graph-up', 'Маржа', 'по постачальниках'], ['report', 'table', 'Звіт: прибуток', 'по місяцях']];
  return `<section class="hero"><div><p>${cap(now.toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' }))}</p><h1>Робоче місце</h1><p class="big-line">${today.length ? `Сьогодні ${plural(today.length, 'доставка', 'доставки', 'доставок')} на ${money(total(today, sale))} грн` : 'Сьогодні доставок немає'}</p></div><div class="bar"><a class="btn gold" href="#new">${ic('plus-lg')} Нове замовлення</a><a class="btn" href="#auto">${ic('magic')} Закупівля на завтра</a></div></section>
  <div class="kpis">${kpi('graph-up', 'Заробіток тижня', money(earn(week)), `минулого тижня ${money(earn(prev))}`, 'margin')}${kpi('cart-check', 'Продаж тижня', money(total(week, sale)), plural(week.length, 'замовлення', 'замовлення', 'замовлень'), 'orders')}${kpi('truck', 'На завтра', next.length, `на ${money(total(next, sale))} грн`, 'auto')}${kpi('wallet2', 'У гаманцях', money(cash), 'готівка, картка, рахунок', 'ops')}</div>
  <div class="dash"><section class="panel"><div class="head"><h2>Заробіток за 14 днів, грн</h2><a href="#margin">Усі цифри</a></div><div class="cols">${days.map(x => `<div class="col" tabindex="0" role="img" aria-label="${dm(x.d)}: заробіток ${money(x.v)} грн"><span class="tip"><b>${money(x.v)} грн</b>${dm(x.d)}, ${plural(x.l.length, 'замовлення', 'замовлення', 'замовлень')}</span><em>${x.v === max ? Math.round(x.v).toLocaleString('uk-UA') : ''}</em><i style="height:${(Math.max(0, x.v) / max * 100).toFixed(1)}%"></i><small>${dateOf(x.d).getDate()}</small></div>`).join('')}</div></section>
  <section class="panel"><h2>Потребує уваги</h2>${todo.map(([h, i, t, c]) => `<a class="todo-row" href="#${h}">${ic(i)}<span>${t}</span><b>${c}</b>${ic('chevron-right')}</a>`).join('') || `<p class="good">${ic('check-circle-fill')} Усе зроблено</p>`}</section>
  <section class="panel"><div class="head"><h2>Найближчі доставки</h2><a href="#orders">Усі замовлення</a></div>${near.map(o => `<a class="near" href="#order/${o.id}"><span class="when">${o.d === 0 ? 'Сьогодні' : o.d === 1 ? 'Завтра' : dm(o.d)}</span><span class="n"><b>${esc(o.who)}</b><small>№ ${o.id}, ${esc(o.ad)}</small></span>${badge(o.st)}<b class="r">${money(sale(o))}</b></a>`).join('') || '<p class="empty">Доставок не заплановано.</p>'}</section>
  <section class="panel"><h2>Закупівля тижня, грн</h2>${buy.map(x => `<div class="hbar"><span>${sup(x.i)} ${esc(x.s.name)}</span><b>${money(x.v)}</b><i><u style="width:${(x.v / top * 100).toFixed(1)}%"></u></i></div>`).join('')}</section></div>
  <h2>Розділи</h2><div class="go-grid">${go.map(([h, i, t, d]) => `<a class="go-card" href="#${h}">${ic(i)}<span><b>${t}</b><small>${d}</small></span></a>`).join('')}</div>`;
}

// ---------- Замовлення ----------
function weekRange(w = ui.week) { const mon = -((now.getDay() + 6) % 7) + w * 7; return [mon, mon + 6]; }
PAGES.orders = orders; function orders() {
  const [a, b] = weekRange(), q = ui.q.trim().toLowerCase();
  // Пошук іде по всіх замовленнях, без пошуку — лише обраний тиждень.
  const list = D.orders.filter(o => (q ? `${o.id} ${o.who} ${o.ph} ${o.ad}`.toLowerCase().includes(q) : o.d >= a && o.d <= b) && (!ui.st || o.st === ui.st) && (ui.org === '' || o.org === +ui.org)).sort((x, y) => y.d - x.d || y.id - x.id);
  const act = list.filter(live), s = total(act, sale), m = s - total(act, cost);
  let body = '';
  for (const [d, day] of Map.groupBy(list.slice(0, 150), o => o.d)) {
    const l = day.filter(live), ds = total(l, sale), dc = total(l, cost);
    body += `<section><div class="day-heading"><b>${cap(dateOf(d).toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' }))}</b><span>${plural(day.length, 'замовлення', 'замовлення', 'замовлень')}</span><span>закупівля: ${money(dc)}</span><span class="cash">заробіток: ${money(ds - dc)} (${pct(ds - dc, ds)})</span><span class="total">${money(ds)}</span></div>
    <div class="scroll"><table class="cards"><thead><tr><th class="hide"></th><th>Статус</th><th>№ вхідного</th><th class="r">Закупівля</th><th class="r order-sum">Сума</th><th class="r">Заробіток</th><th class="r hide">Маржа</th><th class="hide">Час</th><th>Одержувач</th><th class="hide">Відправник</th><th class="hide">Адреса доставки</th><th class="hide">Коментар</th><th class="hide"></th></tr></thead><tbody>${day.map(o => { const os = sale(o), c = cost(o); return `<tr data-go="#order/${o.id}" class="${live(o) ? '' : 'off'}"><td class="hide dim">${ic('eye')}</td><td data-l="Статус">${badge(o.st)}</td><td data-l="№ вхідного"><a href="#order/${o.id}"><b>${o.id}</b></a></td><td class="r good" data-l="Закупівля">${money(c)}</td><td class="r order-sum" data-l="Сума"><span>${money(os)}${live(o) ? `<span class="pay ${o.st === 'paid' ? 'ok' : ''}">${o.st === 'paid' ? 'оплачено' : 'не оплачено'}</span>` : ''}</span></td><td class="r" data-l="Заробіток"><b>${money(os - c)}</b></td><td class="r hide">${pct(os - c, os)}</td><td class="hide">${o.t}</td><td data-l="Одержувач" class="cut" title="${esc(o.who)}"><b>${esc(o.who)}</b></td><td class="hide cut" title="${esc(D.orgs[o.org].n)}">${esc(D.orgs[o.org].n)}</td><td class="hide cut" title="${esc(o.ad)}">${esc(o.ad)}</td><td class="hide small dim cut" title="${esc(o.note ?? '')}">${esc(o.note ?? '—')}</td><td class="hide">${btn('copy', ic('copy'), 'sm', `data-id="${o.id}" title="Копіювати замовлення" aria-label="Копіювати замовлення"`)}</td></tr>`; }).join('')}</tbody></table></div></section>`;
  }
  return `<div class="head"><div><h1>Замовлення покупців</h1><p class="dim">${q ? `Знайдено: ${list.length}${list.length > 150 ? ', показано перші 150' : ''}` : `${plural(list.length, 'замовлення', 'замовлення', 'замовлень')} за тиждень`}</p></div>
   <div class="week-nav">${btn('week', ic('chevron-left'), '', 'data-v="-1" aria-label="Попередній тиждень"')}<b>${dm(a)} – ${dmy(b)}</b>${btn('week', ic('chevron-right'), '', `data-v="1" aria-label="Наступний тиждень"${ui.week >= 1 ? ' disabled' : ''}`)}${btn('week', 'Цей тиждень', '', 'data-v="0"')}<a class="btn gold" href="#new">+ Нове замовлення</a></div></div>
  <div class="bar"><input type="search" id="q" data-in="q" value="${esc(ui.q)}" placeholder="Одержувач, номер, телефон" aria-label="Пошук замовлень"><select data-ch="st" id="st" aria-label="Статус">${opts([['', 'Усі статуси'], ...Object.entries(STATUS)], ui.st)}</select><select data-ch="set" data-k="org" id="org" aria-label="Відправник">${opts([['', 'Усі відправники'], ...D.orgs.map((o, i) => [i, o.n])], ui.org)}</select><span class="dim">Разом: <b>${money(s)}</b></span><span class="good">заробіток: <b>${money(m)}</b> (${pct(m, s)})</span><a class="btn sm" href="#margin">Маржа за місяць</a></div>
  ${body || '<p class="empty">Замовлень не знайдено. Змініть тиждень, статус або пошук.</p>'}`;
}
PAGES.order = orderCard; function orderCard(id) {
  const o = order(id);
  if (!o) return '<h1>Замовлення не знайдено</h1><p><a href="#orders">← До списку замовлень</a></p>';
  const s = sale(o), c = cost(o), inv = D.invoices.filter(i => i.o === o.id), con = o.firm && D.contracts.find(x => x.b === o.b), ops = D.ops.filter(x => x.o === o.id);
  const field = (i, k, v, step, min, label) => `<input class="num" type="number" min="${min}" step="${step}" value="${v}" id="f${k}-${i}" data-ch="line" data-id="${o.id}" data-i="${i}" data-k="${k}" aria-label="${label}">`;
  const bySup = [...Map.groupBy(o.l, l => P[l[0]].s)];
  return `<p><a href="#orders">← До списку замовлень</a></p><h1>Замовлення САЙТ-${String(o.id).padStart(6, '0')}</h1>
  <div class="head"><div class="bar">${tile('Продавець', `<b>${esc(D.orgs[o.org].n)}</b>`, 'party')}<span class="dim">→</span>${tile('Покупець', `<b>${esc(o.who)}</b>`, 'party')}</div><div class="bar">${printLinks(o)}${btn('copy', `${ic('copy')} Копіювати`, '', `data-id="${o.id}"`)}</div></div>
  <div class="tiles">${tile('Статус', o.st === 'paid' ? badge('paid') : `<select data-ch="status" id="status" data-id="${o.id}" aria-label="Статус замовлення">${opts(Object.entries(STATUS).filter(([k]) => k !== 'paid'), o.st)}</select>`)}${tile('Спосіб оплати', `<b>${PAY[o.pay]}</b>`)}${tile('Договір', `<b>${con ? esc(con.no) : 'Без договору'}</b>`)}${tile('Закупівля', `<b class="good">${money(c)} грн</b>`)}${tile('Збитки', `<div class="bar tight"><input class="num" type="number" min="0" step="0.01" id="loss" data-ch="loss" data-id="${o.id}" value="${o.loss ?? 0}" aria-label="Збитки">${o.lossNote ? `<small class="bad">${esc(o.lossNote)}</small>` : ''}</div>`)}${tile('Сума', `<b>${money(s)} грн</b>`)}${tile('Заробіток', `<b class="${s < c ? 'bad' : 'good'}">${money(s - c)} грн</b> ${pct(s - c, s)}`)}</div>
  <div class="tiles">${tile('Оплата', o.st === 'paid' ? `<b class="good">${ic('check-circle-fill')} оплачено</b>${ops.map(x => `<div class="small">${dmy(x.d)}, ${esc(D.wallets[x.w].n)}: ${money(x.sum)}</div>`).join('')}${btn('unpay', 'Скасувати оплату', 'sm', `data-id="${o.id}"`)}` : o.st === 'cancel' ? '<b>скасовано</b>' : `<div class="bar"><b>не оплачено</b>${btn('pay', 'Оплачено готівкою', 'yes sm', `data-id="${o.id}" data-w="0"`)}${btn('pay', 'На рахунок', 'sm', `data-id="${o.id}" data-w="${o.org + 1}"`)}</div>`)}${tile('Дата відвантаження', `<b>${dmy(o.d)}</b>`)}${tile('Дата оформлення', `<b>${dmy(o.cd)} ${o.t}</b>`)}${tile('Телефон', esc(o.ph))}${tile('Адреса', `Київ, ${esc(o.ad)}`)}</div>
  <div class="tiles">${tile('Коментар клієнта', esc(o.note ?? '—'))}${tile('Внутрішня нотатка', `<input id="own" data-ch="own" data-id="${o.id}" value="${esc(o.own)}" placeholder="бачать лише працівники" aria-label="Внутрішня нотатка" style="width:100%">`)}</div>
  ${inv.length ? `<p>${ic('telegram')} Накладні: ${inv.map(i => `<a href="#invoices/${i.id}">${esc(i.no)}</a>${i.st ? '' : ' (ще не застосована)'}`).join(', ')}</p>` : ''}
  <div class="head"><h2>Товари</h2><form class="bar" data-form="markup" data-id="${o.id}"><label>Націнка для всіх рядків <input class="num" type="number" id="mk" min="0" max="500" value="32"> %</label><button class="btn sm">${ic('calculator')} Перерахувати ціни</button></form></div>
  <div class="scroll"><table class="cards"><thead><tr><th>№</th><th></th><th>Артикул</th><th>Найменування</th><th>Група</th><th class="r">К-сть</th><th class="r">Закуп.</th><th class="r">%</th><th class="r">Ціна</th><th class="r">Сума закуп.</th><th class="r order-sum">Сума</th><th></th></tr></thead><tbody>
  ${o.l.map((l, i) => { const p = P[l[0]], step = p.u === 'кг' ? 0.1 : 1; return `<tr><td class="hide">${i + 1}</td><td class="hide">${pic(l[0])}</td><td class="hide small nw">${p.a}</td><td class="name"><a class="plainlink" href="#product/${l[0]}">${esc(p.n)}</a></td><td data-l="Постачальник">${sup(p.s)}</td><td class="r" data-l="Кількість"><span class="qty">${btn('step', '−', 'sm', `data-id="${o.id}" data-i="${i}" data-v="${-step}" aria-label="Менше"`)}${field(i, 1, l[1], step, step, 'Кількість')}${btn('step', '+', 'sm', `data-id="${o.id}" data-i="${i}" data-v="${step}" aria-label="Більше"`)} ${p.u}</span></td><td class="r" data-l="Закупівля">${field(i, 3, l[3], 0.01, 0, 'Ціна закупівлі')}</td><td class="r ${l[2] < l[3] ? 'bad' : ''}" data-l="Націнка">${l[3] ? Math.round((l[2] / l[3] - 1) * 100) + '%' : '—'}</td><td class="r" data-l="Ціна">${field(i, 2, l[2], 0.01, 0, 'Ціна продажу')}</td><td class="r" data-l="Сума закуп.">${money(l[1] * l[3])}</td><td class="r order-sum" data-l="Сума">${money(l[1] * l[2])}</td><td><div class="bar tight">${btn('delline', ic('x-lg'), 'no sm', `data-id="${o.id}" data-i="${i}" aria-label="Прибрати товар" title="Прибрати товар"`)}${btn('toloss', '💸', 'sm', `data-id="${o.id}" data-i="${i}" aria-label="Прибрати у збитки" title="Прибрати у збитки: товар зіпсовано"`)}</div></td></tr>`; }).join('') || '<tr><td colspan="12" class="empty">У замовленні немає товарів.</td></tr>'}
  </tbody><tfoot><tr><td colspan="9">Разом</td><td class="r">${money(c)}</td><td class="r">${money(s)}</td><td></td></tr>${bySup.map(([g, l]) => `<tr class="dim small"><td colspan="9">у т. ч. ${esc(SUP[g].name)} (${l.length} поз.)</td><td class="r">${money(total(l, x => r2(x[1] * x[3])))}</td><td class="r">${money(total(l, x => r2(x[1] * x[2])))}</td><td></td></tr>`).join('')}</tfoot></table></div>
  <form class="bar" data-form="add" data-id="${o.id}"><input type="search" id="add" list="goods" placeholder="Пошук товару: назва або артикул" aria-label="Товар" style="width:min(460px,100%)"><datalist id="goods">${P.map(p => `<option value="${esc(`${p.n} (${p.a})`)}">`).join('')}</datalist><button class="btn main">${ic('plus-lg')} Додати</button></form>`;
}

// ---------- Автозамовлення ----------
PAGES.auto = auto; function auto() {
  const days = [0, 1, 2], of = d => D.orders.filter(o => live(o) && o.d === d), list = of(ui.day), g = new Map();
  for (const o of list) for (const l of o.l) { const s = P[l[0]].s; if (!g.has(s)) g.set(s, new Map()); const m = g.get(s), x = m.get(l[0]) ?? { q: 0, sum: 0, who: [] }; x.q = r2(x.q + l[1]); x.sum += r2(l[1] * l[3]); x.who.push([o, l[1]]); m.set(l[0], x); }
  const sups = [...g].sort((a, b) => a[0] - b[0]), sel = g.has(+ui.ds) && ui.ds !== '' ? +ui.ds : null;
  return `<div><h1>Автозамовлення</h1><p class="lead">Замовлення постачальникам, зібрані автоматично із замовлень покупців за датою відвантаження. Скасовані не враховуються.</p></div>
  <div class="seg">${days.map(d => btn('day', `${['Сьогодні', 'Завтра', 'Післязавтра'][d]} ${dm(d)} (${of(d).length})`, ui.day === d ? 'on' : '', `data-v="${d}" aria-pressed="${ui.day === d}"`)).join('')}</div>
  <div class="tiles">${tile('Дата відвантаження', `<b>${dmy(ui.day)}</b>`)}${tile('Замовлень покупців', `<b>${list.length}</b>`)}${tile('Постачальників', `<b>${sups.length}</b>`)}${tile('Сума закупівлі', `<b>${money(total(list, cost))}</b>`)}</div>
  <div class="bar">${btn('ds', 'Усі', `sm ${sel === null ? 'on' : ''}`, 'data-v=""')}${sups.map(([s, m]) => btn('ds', `${esc(SUP[s].name)} (${m.size})`, `sm ${sel === s ? 'on' : ''}`, `data-v="${s}"`)).join('')}</div>
  <div class="bar">${btn('autoSave', `${ic('check-lg')} Зберегти як замовлення постачальнику`, 'main sm', sups.length ? '' : 'disabled')}${btn('print', `${ic('printer')} Друк`, 'sm')}${btn('csv', `${ic('download')} Excel`, 'sm')}</div>
  ${sups.filter(([s]) => sel === null || sel === s).map(([s, m]) => `<section><div class="bar"><h2>${esc(SUP[s].name)}</h2><span class="dim small">${m.size} поз., ${money([...m.values()].reduce((n, x) => n + x.sum, 0))} грн</span></div><div class="scroll"><table class="cards"><thead><tr><th>№</th><th></th><th>Артикул</th><th>Найменування</th><th class="r">Кількість</th><th class="r">Сума</th></tr></thead><tbody>${[...m].map(([i, x], n) => `<tr><td class="hide">${n + 1}</td><td class="hide">${pic(i)}</td><td class="hide small">${P[i].a}</td><td class="name">${esc(P[i].n)}<div>${x.who.map(([o, q]) => `<a class="chip" href="#order/${o.id}">${esc(o.who)}, № ${o.id}: ${num(q)} ${P[i].u}</a>`).join('')}</div></td><td class="r" data-l="Кількість"><b>${num(x.q)} ${P[i].u}</b></td><td class="r" data-l="Сума">${money(x.sum)}</td></tr>`).join('')}</tbody></table></div></section>`).join('') || '<p class="empty">На цей день замовлень немає.</p>'}`;
}

// ---------- Командер каталогу ----------
const kids = (all, at) => all.filter(f => at ? f.startsWith(at + ' / ') && !f.slice(at.length + 3).includes(' / ') : !f.includes(' / '));
const under = (path, at) => path !== null && (path === at || path.startsWith(at + ' / '));
const leaf = f => f.split(' / ').at(-1);
const parent = f => f.split(' / ').slice(0, -1).join(' / ');
// Рядки панелі: { k: 'up' | 'dir' | 'item', v }
function paneRows(n) {
  if (n === 1) return [...(ui.right ? [{ k: 'up', v: parent(ui.right) }] : []), ...kids(D.folders, ui.right).map(v => ({ k: 'dir', v })), ...(ui.right ? P.map((p, i) => i).filter(i => D.place[i] === ui.right).map(v => ({ k: 'item', v })) : [])];
  const q = ui.cq.trim().toLowerCase(), mine = P.map((p, i) => i).filter(i => P[i].s === ui.sup), flat = q || ui.only;
  const items = mine.filter(i => (flat || P[i].c === ui.left) && (!q || `${P[i].n} ${P[i].a}`.toLowerCase().includes(q)) && (!ui.only || D.place[i] === null)).map(v => ({ k: 'item', v }));
  return flat ? items : [...(ui.left ? [{ k: 'up', v: parent(ui.left) }] : []), ...kids(folderList(mine.map(i => P[i].c)), ui.left).map(v => ({ k: 'dir', v })), ...items];
}
PAGES.catalog = catalog; function catalog() {
  const free = D.place.filter(f => f === null).length, sel = ui.sel.size;
  const pane = n => {
    const rows = paneRows(n), at = n ? ui.right : ui.left;
    ui.cur[n] = Math.max(0, Math.min(ui.cur[n], rows.length - 1));
    const body = rows.map((r, i) => {
      const at = `data-act="row" data-p="${n}" data-i="${i}"`, cur = i === ui.cur[n] ? 'cursor' : '';
      if (r.k === 'up') return `<div class="row ${cur}" ${at}>${ic('arrow-up')}<span class="n">..</span></div>`;
      if (r.k === 'dir') {
        const all = P.map((p, i) => i).filter(i => n ? under(D.place[i], r.v) : P[i].s === ui.sup && under(P[i].c, r.v)), x = all.filter(i => D.place[i] === null).length;
        const info = n ? [...Map.groupBy(all, i => P[i].s)].sort((a, b) => a[0] - b[0]).map(([s, l]) => `${sup(s)} ${l.length}`).join(' ') : `${all.length}${x ? `, <span class="bad">нових ${x}</span>` : ''}`;
        return `<div class="row ${cur}" ${at}>${ic('folder-fill')}<span class="n">${esc(leaf(r.v))}</span><span class="i ${n ? 'plain' : ''}">${info}</span></div>`;
      }
      const p = P[r.v], to = D.place[r.v];
      return `<div class="row ${cur} ${ui.sel.has(r.v) && !n ? 'sel' : ''}" ${at}>${n ? '' : `<input type="checkbox" tabindex="-1" ${ui.sel.has(r.v) ? 'checked' : ''} aria-label="Позначити">`}${pic(r.v)}<span class="n">${esc(p.n)}</span><span class="i ${n ? 'plain' : to === null ? 'hint' : ''}">${n ? sup(p.s) + ' ' + money(p.p) : to === null ? `підказка: ${esc(leaf(p.c))}` : '→ ' + esc(leaf(to))}</span></div>`;
    }).join('');
    const head = n ? `<b>${ic('columns-gap')} Наш каталог</b><span class="path">\\${esc(at.replaceAll(' / ', '\\'))}</span>` : `<select data-ch="sup" id="sup" aria-label="Постачальник">${opts(SUP.map((s, i) => [i, s.name]), ui.sup)}</select><span class="path">\\${esc(at.replaceAll(' / ', '\\'))}</span>`;
    const second = n ? `<form class="bar" data-form="folder" style="flex:1"><input id="folder" maxlength="60" placeholder="Нова папка" aria-label="Назва нової папки"><button class="btn sm">Створити</button></form>` : `<input type="search" id="cq" data-in="cq" value="${esc(ui.cq)}" placeholder="Пошук скрізь: назва, артикул" aria-label="Пошук товару"><label><input type="checkbox" id="only" data-ch="only" ${ui.only ? 'checked' : ''}> лише нерозкладене</label>`;
    return `<section class="pane ${ui.pane === n ? 'active' : ''}" aria-label="${n ? 'Наш каталог' : 'Товари постачальника'}"><div class="pane-head">${head}</div><div class="pane-head">${second}</div><div class="list" id="l${n}" tabindex="0">${body || '<p class="empty">Тут порожньо.</p>'}</div><div class="pane-foot">${rows.filter(r => r.k === 'dir').length} папок, ${rows.filter(r => r.k === 'item').length} товарів${!n && sel ? `, позначено ${sel}` : ''}</div></section>`;
  };
  return `<div><h1>Командер каталогу</h1><p class="lead">Позначте товари ліворуч, відкрийте потрібну папку праворуч і перемістіть. З клавіатури: стрілки, <kbd>Enter</kbd> відкрити, <kbd>Пробіл</kbd> позначити, <kbd>Tab</kbd> інша панель.</p></div>
  <div class="cmd"><div class="cmd-menu"><div class="cmd-sec"><span>Магазин</span>${btn('move', `<kbd>F6</kbd> Перемістити${sel ? ` (${sel})` : ''} →`, 'main', !sel || !ui.right ? 'disabled' : '')}${btn('newdir', '<kbd>F7</kbd> Нова папка')}${btn('view', '<kbd>F3</kbd> Картка товару', '', paneRows(ui.pane)[ui.cur[ui.pane]]?.k === 'item' ? '' : 'disabled')}${btn('unplace', '<kbd>F8</kbd> Прибрати з папки', 'no', ui.pane === 1 && paneRows(1)[ui.cur[1]]?.k === 'item' ? '' : 'disabled')}</div>
  <div class="cmd-sec"><span>Нові товари</span>${btn('hints', `${ic('lightbulb')} Прийняти підказки (${free})`, 'yes', free ? '' : 'disabled')}</div><div class="cmd-sec"><span>Історія</span>${btn('undo', `${ic('arrow-counterclockwise')} Скасувати`, '', undo.length ? '' : 'disabled')}</div>
  <div class="cmd-sec"><span>Розкладено</span><b>${P.length - free} з ${P.length}</b>${sel && !ui.right ? '<small class="bad">Відкрийте папку праворуч</small>' : ''}</div></div><div class="panes">${pane(0)}${pane(1)}</div></div>`;
}

// ---------- Однакові товари ----------
PAGES.matches = matches; function matches() {
  const n = [0, 1, 2].map(s => D.matches.filter(m => m.st === s).length);
  const rows = D.matches.map((m, i) => [m, i]).filter(([m]) => m.st === ui.mt).map(([m, i]) => {
    const cell = (id, other) => { const x = P[id], best = x.p < P[other].p; return `<td data-l="${esc(SUP[x.s].name)}" ${best ? 'style="background:#e3f6ea"' : ''}><div class="bar" style="flex-wrap:nowrap">${pic(id)}<span>${esc(x.n)}<br><span class="small">${sup(x.s)} <b>${money(x.p)}</b>${best ? ' <span class="good">дешевше</span>' : ''}</span></span></div></td>`; };
    return `<tr><td data-l="Збіг"><span class="tag ${m.k >= 0.75 ? 'done' : 'warn'}">${m.k.toFixed(2).replace('.', ',')}</span></td>${cell(m.a, m.b)}${cell(m.b, m.a)}<td class="r" data-l="Різниця">${pct(Math.abs(P[m.a].p - P[m.b].p), Math.max(P[m.a].p, P[m.b].p))}</td><td><div class="bar">${ui.mt ? btn('match', 'Повернути', 'sm', `data-i="${i}" data-v="0"`) : btn('match', 'Так', 'yes sm', `data-i="${i}" data-v="1"`) + btn('match', 'Ні', 'no sm', `data-i="${i}" data-v="2"`)}</div></td></tr>`;
  }).join('');
  return `<div><h1>Однакові товари в магазинах</h1><p class="lead">Пари підібрано за назвою, брендом і фасуванням. Збіг від 0,75 майже завжди той самий товар, нижчий варто перевірити. Після «Так» на сайті лишиться одна картка.</p></div>
  <div class="seg">${['На перевірку', 'Підтверджені', 'Відхилені'].map((t, i) => btn('mt', `${t} (${n[i]})`, ui.mt === i ? 'on' : '', `data-v="${i}" aria-pressed="${ui.mt === i}"`)).join('')}</div>
  ${rows ? `<div class="scroll"><table class="cards"><thead><tr><th>Збіг</th><th>Товар</th><th>Такий самий</th><th class="r">Різниця</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="empty">У цьому списку пар немає.</p>'}`;
}

// ---------- Накладні з Telegram ----------
function diff(inv) {
  const o = order(inv.o);
  return inv.l.map((l, i) => {
    const line = o.l.find(x => x[0] === l.i);
    if (!line) return { i, l, kind: 'gone' };
    return { i, l, line, kind: l.x ? 'del' : line[1] !== l.q || line[3] !== l.p ? 'set' : 'same' };
  });
}
PAGES.invoices = invoices; function invoices(id) {
  const list = [...D.invoices].filter(i => ui.it === 'all' || (ui.it === 'open' ? !i.st : i.st)).sort((a, b) => b.d - a.d || b.id - a.id);
  const inv = D.invoices.find(i => i.id === +id) ?? list[0], n = D.invoices.filter(i => !i.st).length;
  const docs = list.map(i => `<tr data-go="#invoices/${i.id}" class="${i === inv ? 'cur' : ''}"><td class="nw">${dm(i.d)}</td><td><span class="tag">накладна</span> <a href="#invoices/${i.id}">${esc(i.no)}</a><div class="small">${esc(SUP[i.s].name)}</div></td><td class="nw">№ ${i.o}</td><td><span class="tag ${i.st ? 'done' : 'warn'}">${i.st ? 'готово' : 'чернетка'}</span></td></tr>`).join('');
  let detail = '<div class="box"><p class="empty">Оберіть документ зі списку.</p></div>';
  if (inv) {
    const o = order(inv.o), rows = inv.l.filter(l => !l.x), ds = diff(inv), can = ds.some(d => ['set', 'del'].includes(d.kind));
    const chk = d => !inv.st && ['set', 'del'].includes(d.kind) ? `<input type="checkbox" id="d${d.i}" data-ch="skip" data-k="${inv.id}:${d.i}" ${ui.skip[`${inv.id}:${d.i}`] ? '' : 'checked'} aria-label="Застосувати рядок">` : '';
    const chg = (a, b, f) => a === b ? `= ${f(b)}` : `${f(a)} → <b>${f(b)}</b>`;
    detail = `<div class="box"><div class="head"><h2>Пост #${inv.id}, ${dmy(inv.d)} <span class="tag ${inv.st ? 'done' : 'warn'}">${inv.st ? 'застосовано' : 'чернетка'}</span></h2>${inv.st ? '' : btn('apply', can ? `${ic('check-lg')} Застосувати позначене` : 'Усе збігається, закрити', 'main', `data-id="${inv.id}"`)}</div>
    <div class="desk-photo"><div class="paper"><h2>Видаткова накладна № ${esc(inv.no)}</h2><p class="small">від ${dmy(inv.d)}<br>Постачальник: ${esc(SUP[inv.s].name)}<br>Одержувач: ${esc(o.who)}</p><table><thead><tr><th>Товар</th><th class="r">К-сть</th><th class="r">Ціна</th><th class="r">Сума</th></tr></thead><tbody>${rows.map(l => `<tr><td>${esc(P[l.i].n)}</td><td class="r">${num(l.q)}</td><td class="r">${money(l.p)}</td><td class="r">${money(l.q * l.p)}</td></tr>`).join('')}</tbody></table><p class="tot">Разом: ${money(total(rows, l => r2(l.q * l.p)))} грн</p></div></div>
    <p>Замовлення: <a href="#order/${o.id}">№ ${o.id}</a>, ${esc(o.who)}, ${money(sale(o))} грн. Заробіток зараз: <b class="good">${money(sale(o) - cost(o))}</b> (${pct(sale(o) - cost(o), sale(o))})</p>
    <div class="scroll"><table class="cards"><thead><tr><th>У документі</th><th>У замовленні</th><th class="r">К-сть</th><th class="r">Закупка</th><th></th></tr></thead><tbody>${ds.map(d => { const u = P[d.l.i].u; return `<tr><td class="name">${esc(P[d.l.i].n)}<div class="small dim">${d.l.x ? '<span class="bad">немає в накладній</span>' : `${num(d.l.q)} ${u} × ${money(d.l.p)}`}</div></td><td data-l="У замовленні">${d.line ? `${num(d.line[1])} ${u} × ${money(d.line[3])}` : 'немає'}</td><td class="r" data-l="К-сть">${d.kind === 'del' ? '<span class="bad">прибрати</span>' : d.line ? chg(d.line[1], d.l.q, num) : '—'}</td><td class="r" data-l="Закупка">${d.kind === 'del' || !d.line ? '—' : chg(d.line[3], d.l.p, money)}</td><td>${chk(d)}</td></tr>`; }).join('')}</tbody></table></div></div>`;
  }
  return `<div><h1>${ic('telegram')} Накладні з Telegram</h1><p class="lead">У справжній системі фото накладної надсилають у канал, а програма розпізнає рядки й знаходить замовлення. Тут розпізнавання вже виконано. Замовлення змінюється лише після «Застосувати позначене».</p></div>
  <div class="seg">${[['open', `Потребують уваги (${n})`], ['done', 'Застосовані'], ['all', 'Усі']].map(([v, t]) => btn('it', t, ui.it === v ? 'on' : '', `data-v="${v}" aria-pressed="${ui.it === v}"`)).join('')}</div>
  <div class="inv"><div class="scroll docs" id="il"><table><thead><tr><th>Дата</th><th>Документ</th><th>Замовлення</th><th>Стан</th></tr></thead><tbody>${docs || '<tr><td colspan="4" class="empty">Усе опрацьовано.</td></tr>'}</tbody></table></div>${detail}</div>`;
}

const remember = () => { undo.push(JSON.stringify([D.place, D.folders])); if (undo.length > 30) undo.shift(); };
function openRow(n, i) {
  const r = paneRows(n)[i];
  ui.pane = n; ui.cur[n] = i;
  if (!r) return render();
  if (r.k !== 'item') {
    const from = n ? ui.right : ui.left;
    ui[n ? 'right' : 'left'] = r.v;
    ui.cur[n] = r.k === 'up' ? Math.max(0, paneRows(n).findIndex(x => x.v === from)) : 0;
  } else if (!n) ui.sel[ui.sel.has(r.v) ? 'delete' : 'add'](r.v);
  render();
}
function enabled(act) { return $(`[data-act="${act}"]:not(:disabled)`); }

Object.assign(ACT, {
  week: v => { ui.week = +v.v ? ui.week + +v.v : 0; ui.q = ''; render(); },
  delline: v => { order(v.id).l.splice(+v.i, 1); commit('Товар прибрано'); },
  day: v => { ui.day = +v.v; ui.ds = ''; render(); },
  ds: v => { ui.ds = v.v; render(); },
  row: v => { openRow(+v.p, +v.i); $(`#l${v.p}`)?.focus({ preventScroll: true }); },
  move: () => { remember(); for (const i of ui.sel) D.place[i] = ui.right; const n = ui.sel.size; ui.sel.clear(); commit(`${plural(n, 'товар', 'товари', 'товарів')} → ${leaf(ui.right)}`); },
  newdir: () => $('#folder').focus(),
  hints: () => { remember(); let n = 0; D.place.forEach((f, i) => { if (f === null) { D.place[i] = P[i].c; n++; } }); D.folders = folderList([...D.folders, ...D.place]); ui.sel.clear(); commit(`Розкладено: ${n}`); },
  unplace: () => { const r = paneRows(1)[ui.cur[1]]; if (r?.k !== 'item') return; remember(); D.place[r.v] = null; commit('Товар прибрано з папки'); },
  undo: () => { [D.place, D.folders] = JSON.parse(undo.pop()); if (!D.folders.includes(ui.right)) ui.right = ''; commit('Останню дію скасовано'); },
  match: v => { D.matches[+v.i].st = +v.v; commit(['Пару повернуто на перевірку', 'Пару підтверджено', 'Пару відхилено'][+v.v]); },
  mt: v => { ui.mt = +v.v; render(); },
  it: v => { ui.it = v.v; history.replaceState(null, '', '#invoices'); render(); },
  apply: v => {
    const inv = D.invoices.find(i => i.id === +v.id), o = order(inv.o); let n = 0;
    for (const d of diff(inv)) {
      if (!['set', 'del'].includes(d.kind) || ui.skip[`${inv.id}:${d.i}`]) continue;
      if (d.kind === 'del') o.l.splice(o.l.indexOf(d.line), 1); else { d.line[1] = d.l.q; d.line[3] = d.l.p; }
      n++;
    }
    inv.st = 1; history.replaceState(null, '', `#invoices/${inv.id}`); commit(n ? `Застосовано змін: ${n}` : 'Накладну закрито без змін');
  },
});
Object.assign(CH, {
  st: e => { ui.st = e.value; render(); },
  line: e => { const l = order(e.dataset.id).l[+e.dataset.i], k = +e.dataset.k, v = r2(+e.value); if (e.value !== '' && (k === 1 ? v > 0 : v >= 0)) l[k] = v; else toast('Введіть додатне число'); save(); render(); },
  sup: e => { ui.sup = +e.value; ui.left = ''; ui.cur[0] = 0; ui.sel.clear(); render(); },
  only: e => { ui.only = e.checked; ui.cur[0] = 0; render(); },
  skip: e => { ui.skip[e.dataset.k] = !e.checked; },
});
Object.assign(FORM, {
  folder: () => {
    const t = $('#folder').value.replaceAll('/', ' ').replace(/\s+/g, ' ').trim(); if (!t) return toast('Введіть назву папки');
    const path = ui.right ? `${ui.right} / ${t}` : t; if (D.folders.includes(path)) return toast('Така папка вже є');
    remember(); D.folders = folderList([...D.folders, path]); ui.right = path; ui.cur[1] = 0; commit('Папку створено');
  },
});
// ---------- Дії із замовленням ----------
ACT.pay = v => { const o = order(v.id); payOrder(o, addOp({ k: 'in', sum: sale(o), w: +v.w, txt: `Оплата замовлення № ${o.id}` })); commit('Оплату записано в касу'); };
ACT.unpay = v => {
  const o = order(v.id), ids = D.ops.filter(x => x.o === o.id).map(x => x.id);
  D.ops = D.ops.filter(x => x.o !== o.id); for (const b of D.bank) if (ids.includes(b.op)) delete b.op;
  o.st = o.prev ?? 'done'; delete o.prev; commit('Оплату скасовано, операцію прибрано з каси');
};
ACT.copy = v => {
  const o = order(v.id), n = { ...structuredClone(o), id: nextId(D.orders), d: 1, cd: 0, t: new Date().toTimeString().slice(0, 5), st: 'new' };
  delete n.prev; delete n.loss; delete n.lossNote; D.orders.push(n); commit(`Створено копію: № ${n.id}`); location.hash = `#order/${n.id}`;
};
ACT.step = v => { const l = order(v.id).l[+v.i], q = r2(l[1] + +v.v); if (q > 0) { l[1] = q; commit(); } };
ACT.toloss = v => { const o = order(v.id), [l] = o.l.splice(+v.i, 1); o.loss = r2((o.loss ?? 0) + l[1] * l[3]); o.lossNote = [o.lossNote, P[l[0]].n].filter(Boolean).join('; '); commit('Товар прибрано, закупівлю записано у збитки'); };
ACT.autoSave = () => { const s = { id: nextId(D.sorders), buy: ui.day - 1, ship: [ui.day], ...(ui.ds === '' ? {} : { sup: [+ui.ds] }) }; D.sorders.push(s); commit('Замовлення постачальнику збережено'); location.hash = `#sorder/${s.id}`; };
ACT.view = () => { const r = paneRows(ui.pane)[ui.cur[ui.pane]]; if (r?.k === 'item') location.hash = `#product/${r.v}`; };
CH.status = e => { order(e.dataset.id).st = e.value; commit(`Статус: ${STATUS[e.value]}`); };
CH.loss = e => { const o = order(e.dataset.id), v = r2(+e.value); if (v > 0) o.loss = v; else { delete o.loss; delete o.lossNote; } commit('Збитки записано'); };
CH.own = e => { order(e.dataset.id).own = e.value.trim() || undefined; commit('Нотатку збережено'); };
FORM.markup = f => { const p = +$('#mk').value; if (!(p >= 0)) return toast('Введіть відсоток'); for (const l of order(f.dataset.id).l) if (l[3]) l[2] = r2(l[3] * (1 + p / 100)); commit(`Ціни перераховано: +${p}%`); };
FORM.add = f => {
  const i = findProduct($('#add').value); if (i < 0) return toast('Такого товару немає');
  const o = order(f.dataset.id), l = o.l.find(x => x[0] === i); if (l) l[1] = r2(l[1] + 1); else o.l.push([i, 1, P[i].u === 'послуга' ? 350 : r2(P[i].p * 1.32), P[i].p]);
  $('#add').value = ''; commit('Товар додано');
};
// Клавіші командера — як у справжній програмі.
document.addEventListener('keydown', e => {
  if (!$('.cmd') || e.ctrlKey || e.altKey || e.metaKey) return;
  const f = { F3: 'view', F6: 'move', F7: 'newdir', F8: 'unplace' }[e.key];
  if (f) { e.preventDefault(); return enabled(f)?.click(); }
  const list = e.target.closest?.('.list'); if (!list) return;
  const n = +list.id[1], rows = paneRows(n), step = { ArrowDown: 1, ArrowUp: -1, PageDown: 15, PageUp: -15, Home: -1e4, End: 1e4 }[e.key];
  if (step) { ui.pane = n; ui.cur[n] = Math.max(0, Math.min(rows.length - 1, ui.cur[n] + step)); render(); $(`#l${n} .cursor`)?.scrollIntoView({ block: 'nearest' }); }
  else if (e.key === 'Tab' && !e.shiftKey && n === 0) { ui.pane = 1; render(); $('#l1').focus(); }
  else if (e.key === 'Tab' && e.shiftKey && n === 1) { ui.pane = 0; render(); $('#l0').focus(); }
  else if (e.key === 'Enter') openRow(n, ui.cur[n]);
  else if (e.key === ' ') { if (rows[ui.cur[n]]?.k === 'item') openRow(n, ui.cur[n]); }
  else if (e.key === 'Backspace') { if (rows[0]?.k === 'up') openRow(n, 0); }
  else return;
  e.preventDefault();
});

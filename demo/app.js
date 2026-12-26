// Каркас: меню, маршрути, обробка подій.
import { ui, PAGES, ACT, CH, FORM, $, ic, load, clear, render, onRender } from './core.js';
import { counts } from './shop.js';
import './cash.js';
import './office.js';

const MENU = [
  ['Замовлення сайту', 'cart-check', [['orders', 'Замовлення з сайту', 'bag-check'], ['messages', 'Повідомлення', 'chat-dots'], ['invoices', 'Накладні з Telegram', 'telegram'], ['acts', 'Акти наданих послуг', 'file-earmark-check']]],
  ['Постачальники сайту', 'truck', [['sorders', 'Замовлення', 'journal-text'], ['auto', 'Автозамовлення', 'magic']]],
  ['Каталог магазинів', 'columns-gap', [['catalog', 'Командер каталогу', 'columns-gap'], ['matches', 'Однакові товари', 'intersect']]],
  ['Каса', 'cash-stack', [['ops', 'Операції', 'journal-arrow-down'], ['reconcile', 'Звірка з банком', 'check2-square'], ['link', 'Прив’язка приходів до замовлень', 'link-45deg'], ['buyers', 'Взаєморозрахунки з покупцями', 'people'], ['report', 'Звіт: прибуток', 'table'], ['margin', 'Маржа', 'graph-up']]],
  ['Банк', 'bank', [['bank', 'Виписка', 'list-columns-reverse'], ['rules', 'Правила рознесення', 'signpost-split']]],
  ['Автомобілі', 'car-front', [['repairs', 'Ремонти', 'wrench'], ['cars', 'Машини', 'truck']]],
  ['Довідники', 'building', [['orgs', 'Організації', 'building'], ['contractors', 'Контрагенти', 'person-lines-fill'], ['contracts', 'Договори', 'file-text'], ['wallets', 'Гаманці', 'wallet2'], ['items', 'Статті витрат і приходів', 'folder2-open'], ['lists', 'Списки для уточнення', 'list-task']]],
];
// Сторінки без власного пункту меню підсвічують батьківський.
const PARENT = { order: 'orders', new: 'orders', print: 'orders', product: 'catalog', sorder: 'sorders', sordernew: 'sorders', recact: 'buyers' };

function menu(cur) {
  const n = counts(), cnt = x => x ? `<span class="cnt">${x}</span>` : '', link = (h, t, i) => `<a class="nav-link" href="#${h}"${h === cur ? ' aria-current="page"' : ''}>${ic(i)}<span>${t}</span>${cnt(n[h])}</a>`;
  return link('home', 'Головна', 'house-door-fill') + MENU.map(([t, i, items], g) => {
    const open = ui.open.has(g);
    return `<div class="nav-group ${open ? 'open' : ''}"><button type="button" class="nav-group-head" id="g${g}" data-act="group" data-v="${g}" aria-expanded="${open}"><span class="nav-group-icon">${ic(i)}</span><span>${t}</span>${open ? '' : cnt(items.reduce((s, [h]) => s + (n[h] ?? 0), 0))}<i class="bi bi-chevron-down chev" aria-hidden="true"></i></button>${open ? items.map(x => link(...x)).join('') : ''}</div>`;
  }).join('') + `<div class="nav-user"><span>D</span><div><b>demo</b><small>користувач</small></div></div>
  <button type="button" class="nav-link" data-act="reset">${ic('arrow-counterclockwise')}<span>Почати спочатку</span></button><a class="nav-link" href="../">${ic('box-arrow-left')}<span>До опису кейсу</span></a>`;
}
let shown;
onRender(() => {
  const [name, ...args] = (location.hash.slice(1) || 'home').split('/'), page = Object.hasOwn(PAGES, name) ? name : 'home', cur = PARENT[page] ?? page;
  const el = document.activeElement, keep = el?.id && el.id !== 'app' ? [el.id, el.type === 'search' ? el.selectionStart : null] : null;
  const moved = shown !== location.hash, first = shown === undefined, before = shown?.split('/')[0], scroll = ['l0', 'l1', 'il'].map(i => [i, document.getElementById(i)?.scrollTop]);
  if (moved) {
    const g = MENU.findIndex(m => m[2].some(x => x[0] === cur));
    if (g >= 0 && before !== location.hash.split('/')[0]) { ui.open.clear(); ui.open.add(g); }
    $('#nav').classList.remove('show'); $('#menu').setAttribute('aria-expanded', 'false');
  }
  const top = $('#nav').scrollTop;
  $('#app').innerHTML = PAGES[page](...args);
  $('#nav').innerHTML = menu(cur); $('#nav').scrollTop = top;
  document.title = `${$('#app h1').textContent.trim()} – демо`;
  shown = location.hash;
  for (const [i, t] of scroll) { const x = document.getElementById(i); if (x && t) x.scrollTop = t; }
  if (!first && moved && before !== location.hash.split('/')[0]) { scrollTo(0, 0); $('#app').focus({ preventScroll: true }); }
  else if (keep) { const x = document.getElementById(keep[0]); x?.focus({ preventScroll: true }); if (keep[1] !== null) x?.setSelectionRange?.(keep[1], keep[1]); }
});

ACT.group = v => { const g = +v.v; ui.open[ui.open.has(g) ? 'delete' : 'add'](g); render(); };
ACT.reset = () => { clear(); history.replaceState(null, '', location.pathname); location.reload(); };
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]');
  if (a) return ACT[a.dataset.act](a.dataset);
  const g = e.target.closest('[data-go]');
  if (g && !e.target.closest('a')) location.hash = g.dataset.go;
});
document.addEventListener('change', e => CH[e.target.dataset.ch]?.(e.target));
document.addEventListener('input', e => {
  const { in: k, c } = e.target.dataset; if (!k) return;
  if (k === 'dq') (ui.dq ??= {})[c] = e.target.value; else ui[k] = e.target.value;
  render();
});
document.addEventListener('submit', e => { e.preventDefault(); FORM[e.target.dataset.form]?.(e.target); });
$('#menu').addEventListener('click', () => { const on = $('#nav').classList.toggle('show'); $('#menu').setAttribute('aria-expanded', on); });
addEventListener('hashchange', render);

load().then(render).catch(err => { console.error(err); $('#app').innerHTML = '<h1>Не вдалося завантажити дані</h1><p>Оновіть сторінку. Якщо ви відкрили файл із диска, запустіть його через локальний сервер.</p>'; });

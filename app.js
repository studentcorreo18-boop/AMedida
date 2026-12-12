// Capa de presentación: vistas, formularios y eventos. Las reglas de negocio viven en domain.js.
import { STATUS, nextStates, totals, canChange, validateClient, validateCatalog, validateOrder, validatePayment } from './domain.js';
import { db, uid } from './data.js';

const S = { ...db.load(), view: 'orders', q: '', filter: '' };
const $ = (sel) => document.querySelector(sel);
const money = (n) => n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
const today = () => new Date().toLocaleDateString('en-CA');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clientName = (id) => S.clients.find((c) => c.id === id)?.name ?? '—';
const isOpen = (o) => !['Entregado', 'Cancelado'].includes(o.status);

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.hidden = true), 2500);
}

function persist() {
  if (!db.save({ clients: S.clients, orders: S.orders, catalog: S.catalog })) toast('No se pudo guardar. Revisa el espacio del dispositivo.');
}

/* ---------- Vistas ---------- */
function listOrders() {
  const q = S.q.toLowerCase();
  const match = (o) =>
    (!S.filter || (S.filter === 'saldo' ? o.status !== 'Cancelado' && totals(o).balance > 0 : o.status === S.filter)) &&
    (clientName(o.clientId) + ' ' + o.title).toLowerCase().includes(q);
  const rows = S.orders.filter(match).sort((a, b) => a.delivery.localeCompare(b.delivery));
  return (
    rows
      .map((o) => {
        const late = isOpen(o) && o.delivery < today();
        return `<button class="card" data-order="${o.id}"><b>${esc(o.title)}</b><span>${esc(clientName(o.clientId))}</span>
          <span class="chip" data-s="${STATUS.indexOf(o.status)}">${o.status}</span>${STATUS.indexOf(o.status) < 5 ? `<i class="prog" style="--p:${(STATUS.indexOf(o.status) + 1) * 20}%"></i>` : ''}
          <small class="${late ? 'late' : ''}">Entrega: ${o.delivery}${late ? ' (vencido)' : ''}</small>
          <small>Saldo: ${money(totals(o).balance)}</small></button>`;
      })
      .join('') || '<p class="empty">No hay pedidos. Toca + para crear una cotización.</p>'
  );
}

const vOrders = () => `<div class="tools">
  <input id="q" type="search" placeholder="Buscar cliente o pedido" aria-label="Buscar" value="${esc(S.q)}">
  <select id="flt" aria-label="Filtrar pedidos"><option value="">Todos</option>
    <option value="saldo"${S.filter === 'saldo' ? ' selected' : ''}>Con saldo</option>
    ${STATUS.map((s) => `<option${S.filter === s ? ' selected' : ''}>${s}</option>`).join('')}</select></div>
  <div id="list">${listOrders()}</div>`;

const vClients = () =>
  S.clients
    .map((c) => `<div class="card"><b>${esc(c.name)}</b><span>${esc(c.phone) || 'Sin teléfono'}</span>
      <small>${S.orders.filter((o) => o.clientId === c.id).length} pedido(s)</small>
      <button class="ghost" data-delc="${c.id}">Eliminar cliente</button></div>`)
    .join('') || '<p class="empty">Aún no hay clientes. Toca + para agregar el primero.</p>';

const vCatalog = () =>
  S.catalog
    .map((i) => `<div class="card"><b>${esc(i.name)}</b><span>${money(i.price)}</span>
      <button class="ghost" data-deli="${i.id}">Eliminar</button></div>`)
    .join('') || '<p class="empty">El catálogo está vacío. Toca + para agregar un producto o servicio.</p>';

function vSummary() {
  const live = S.orders.filter((o) => o.status !== 'Cancelado');
  const sum = (k) => live.reduce((acc, o) => acc + totals(o)[k], 0);
  return `<div class="grid"><div class="card"><span>Cobrado</span><b class="big">${money(sum('paid'))}</b></div>
    <div class="card"><span>Por cobrar</span><b class="big">${money(sum('balance'))}</b></div></div><p></p>
    <div class="card"><span>Pedidos activos</span><b class="big">${S.orders.filter(isOpen).length}</b></div>`;
}

function render() {
  $('#main').innerHTML = { orders: vOrders, clients: vClients, catalog: vCatalog, summary: vSummary }[S.view]();
  document.querySelectorAll('nav button').forEach((b) => b.setAttribute('aria-current', b.dataset.view === S.view));
  $('#fab').hidden = S.view === 'summary';
}

/* ---------- Formularios ---------- */
function openForm(title, body, onSubmit) {
  const d = $('#dlg');
  d.onclick = null;
  d.innerHTML = `<form method="dialog"><h2>${title}</h2>${body}<p id="err" role="alert"></p>
    <div class="row"><button value="x" formnovalidate class="ghost">Cancelar</button><button value="ok" class="primary">Guardar</button></div></form>`;
  d.querySelector('form').onsubmit = (e) => {
    e.preventDefault();
    if (e.submitter?.value === 'x') return d.close();
    const err = onSubmit(new FormData(e.target));
    if (err) return ($('#err').textContent = err);
    d.close();
    persist();
    render();
  };
  d.showModal();
}

const formClient = () =>
  openForm('Nuevo cliente', `<label>Nombre<input name="name" required maxlength="60"></label>
    <label>Teléfono<input name="phone" type="tel" inputmode="tel"></label>`, (f) => {
    const c = { id: uid(), name: f.get('name').trim(), phone: f.get('phone').trim() };
    const err = validateClient(c);
    if (!err) S.clients.push(c);
    return err;
  });

const formCatalog = () =>
  openForm('Nuevo producto o servicio', `<label>Nombre<input name="name" required maxlength="60"></label>
    <label>Precio<input name="price" type="number" min="0.01" step="0.01" inputmode="decimal" required></label>`, (f) => {
    const item = { id: uid(), name: f.get('name').trim(), price: +f.get('price') };
    const err = validateCatalog(item);
    if (!err) S.catalog.push(item);
    return err;
  });

function formOrder() {
  if (!S.clients.length) return toast('Primero registra un cliente.');
  const rows = [1, 2, 3].map((i) => `<fieldset><legend>Concepto ${i}</legend>
    <input name="d${i}" placeholder="Descripción" aria-label="Descripción ${i}">
    <div class="row"><input name="q${i}" type="number" min="1" value="1" inputmode="numeric" aria-label="Cantidad ${i}">
    <input name="p${i}" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Precio" aria-label="Precio ${i}"></div></fieldset>`).join('');
  openForm('Nueva cotización', `
    <label>Cliente<select name="client">${S.clients.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label>
    <label>Título del pedido<input name="title" required maxlength="80"></label>
    <label>Fecha de entrega<input name="delivery" type="date" min="${today()}" required></label>
    ${S.catalog.length ? `<label>Agregar del catálogo<select id="cat"><option value="">Elegir…</option>${S.catalog.map((i) => `<option value="${i.id}">${esc(i.name)}</option>`).join('')}</select></label>` : ''}
    ${rows}<label>Descuento (opcional)<input name="disc" type="number" min="0" step="0.01" inputmode="decimal"></label>`, (f) => {
    const items = [1, 2, 3].map((i) => ({ desc: f.get('d' + i).trim(), qty: +f.get('q' + i), price: +f.get('p' + i) })).filter((i) => i.desc);
    const o = { id: uid(), clientId: f.get('client'), title: f.get('title').trim(), delivery: f.get('delivery'), items,
      discount: +f.get('disc') || 0, payments: [], status: 'Cotizado', created: today(), log: [{ to: 'Cotizado', at: today() }] };
    const err = validateOrder(o);
    if (!err) S.orders.push(o);
    return err;
  });
  $('#cat')?.addEventListener('change', (e) => {
    const item = S.catalog.find((i) => i.id === e.target.value);
    const slot = [1, 2, 3].find((i) => !$(`[name=d${i}]`).value);
    if (!item || !slot) return;
    $(`[name=d${slot}]`).value = item.name;
    $(`[name=p${slot}]`).value = item.price;
    e.target.value = '';
  });
}

function openOrder(id) {
  const o = S.orders.find((x) => x.id === id);
  const t = totals(o);
  const d = $('#dlg');
  const states = nextStates(o.status);
  d.innerHTML = `<h2>${esc(o.title)}</h2>
    <p>${esc(clientName(o.clientId))} · <b>${o.status}</b><br>Entrega: ${o.delivery}</p>
    <ul>${o.items.map((i) => `<li>${i.qty} × ${esc(i.desc)}: ${money(i.qty * i.price)}</li>`).join('')}</ul>
    <p>Total: ${money(t.total)}<br>Pagado: ${money(t.paid)}<br><b>Saldo: ${money(t.balance)}</b></p>
    ${t.balance > 0 && states.length ? `<div class="row"><input id="amt" type="number" min="0.01" step="0.01" inputmode="decimal" placeholder="Monto" aria-label="Monto del pago"><button class="primary" data-pay>Registrar pago</button></div>` : ''}
    <div class="row wrap">${states.map((s) => `<button data-to="${s}" class="${s === 'Cancelado' ? 'danger' : ''}">${s}</button>`).join('')}</div>
    <p id="err" role="alert"></p><button class="ghost" data-close>Cerrar</button>`;
  d.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if ('close' in b.dataset) { d.close(); return render(); }
    let err = null;
    if ('pay' in b.dataset) {
      const amount = +$('#amt').value;
      err = validatePayment(o, amount);
      if (!err) o.payments.push({ amount, at: today() });
    } else if (b.dataset.to) {
      if (b.dataset.to === 'Cancelado' && !confirm('¿Cancelar este pedido?')) return;
      err = canChange(o, b.dataset.to);
      if (!err) { o.status = b.dataset.to; o.log.push({ to: o.status, at: today() }); }
    }
    if (err) return ($('#err').textContent = err);
    persist();
    openOrder(id);
  };
  if (!d.open) d.showModal();
}

/* ---------- Eventos ---------- */
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.view) { S.view = d.view; render(); }
  else if (b.id === 'fab') ({ orders: formOrder, clients: formClient, catalog: formCatalog }[S.view])();
  else if (d.order) openOrder(d.order);
  else if (d.delc) {
    if (S.orders.some((o) => o.clientId === d.delc)) return toast('No se puede eliminar: el cliente tiene pedidos.');
    S.clients = S.clients.filter((c) => c.id !== d.delc);
    persist(); render();
  } else if (d.deli) { S.catalog = S.catalog.filter((i) => i.id !== d.deli); persist(); render(); }
});
document.addEventListener('input', (e) => { if (e.target.id === 'q') { S.q = e.target.value; $('#list').innerHTML = listOrders(); } });
document.addEventListener('change', (e) => { if (e.target.id === 'flt') { S.filter = e.target.value; $('#list').innerHTML = listOrders(); } });

const showNet = () => ($('#net').hidden = navigator.onLine);
addEventListener('online', showNet);
addEventListener('offline', showNet);
addEventListener('error', () => toast('Ocurrió un error inesperado. Tus datos están a salvo.'));
addEventListener('unhandledrejection', () => toast('Ocurrió un error inesperado. Tus datos están a salvo.'));
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

showNet();
render();

// Capa de dominio: reglas de negocio puras (sin DOM ni almacenamiento).
export const STATUS = ['Cotizado', 'Anticipo recibido', 'En producción', 'Listo para entrega', 'Entregado', 'Cancelado'];

const NEXT = {
  'Cotizado': ['Anticipo recibido', 'Cancelado'],
  'Anticipo recibido': ['En producción', 'Cancelado'],
  'En producción': ['Listo para entrega', 'Cancelado'],
  'Listo para entrega': ['Entregado', 'Cancelado'],
  'Entregado': [],
  'Cancelado': [],
};

export const nextStates = (status) => NEXT[status] ?? [];

/** Total, pagado y saldo de un pedido. El saldo nunca se guarda: siempre se calcula. */
export function totals(order) {
  const subtotal = order.items.reduce((sum, i) => sum + i.qty * i.price, 0);
  const total = Math.max(0, subtotal - (order.discount || 0));
  const paid = order.payments.reduce((sum, p) => sum + p.amount, 0);
  return { subtotal, total, paid, balance: Math.max(0, total - paid) };
}

/** Devuelve un mensaje de error o null si la transición es válida. */
export function canChange(order, to) {
  if (!nextStates(order.status).includes(to)) return 'Ese cambio de estado no está permitido.';
  const t = totals(order);
  if (to === 'Anticipo recibido' && t.paid <= 0) return 'Registra un anticipo antes de cambiar el estado.';
  if (to === 'Entregado' && t.balance > 0) return 'No se puede entregar: aún hay saldo pendiente.';
  return null;
}

export function validateClient(c) {
  if (!c.name) return 'El nombre es obligatorio.';
  if (c.phone && !/^[0-9+\s-]{7,15}$/.test(c.phone)) return 'El teléfono no es válido.';
  return null;
}

export function validateCatalog(item) {
  if (!item.name) return 'El nombre es obligatorio.';
  if (!(item.price > 0)) return 'El precio debe ser mayor a 0.';
  return null;
}

export function validateOrder(o) {
  if (!o.clientId) return 'Elige un cliente.';
  if (!o.title) return 'El título es obligatorio.';
  if (!o.delivery) return 'Indica la fecha de entrega.';
  if (o.delivery < o.created) return 'La entrega no puede ser anterior a hoy.';
  if (o.items.length === 0) return 'Agrega al menos un concepto.';
  if (o.items.some((i) => !(i.qty > 0) || !(i.price > 0))) return 'Cantidad y precio deben ser mayores a 0.';
  if (o.discount < 0 || o.discount > totals({ ...o, discount: 0 }).subtotal) return 'El descuento no es válido.';
  return null;
}

export function validatePayment(order, amount) {
  if (!(amount > 0)) return 'Escribe un monto mayor a 0.';
  if (amount > totals(order).balance) return 'El pago no puede ser mayor al saldo.';
  return null;
}

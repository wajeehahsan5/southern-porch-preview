/** Same shape as store.js, kept in memory. For tests and the local preview. */
export function memoryStore({ bags = [], stops = [], settings = { ordering_open: true, tax_rate: 0 } } = {}, now = Date.now) {
  const t = { orders: [], bookings: [], logins: [] };
  const add = (k, v) => { const row = { id: crypto.randomUUID(), created_at: new Date(now()).toISOString(), ...v }; t[k].push(row); return structuredClone(row); };
  const patch = (list, id, v) => { const r = list.find((x) => x.id === id); if (r) Object.assign(r, v); };
  const copy = (v) => (v ? structuredClone(v) : undefined);
  return {
    tables: t,
    shop: async () => copy({ bags, stops, settings }),
    saveBag: async (b) => patch(bags, b.id, b),
    saveStop: async (s) => { const id = s.id || crypto.randomUUID(); if (stops.some((x) => x.id === id)) patch(stops, id, s); else stops.push({ ...s, id }); },
    removeStop: async (id) => { const i = stops.findIndex((s) => s.id === id); if (i > -1) stops.splice(i, 1); },
    saveSettings: async (s) => { Object.assign(settings, s); },
    createOrder: async (o) => add('orders', { number: 101 + t.orders.length, ...o }),
    updateOrder: async (id, v) => patch(t.orders, id, v),
    orderById: async (id) => copy(t.orders.find((o) => o.id === id)),
    orderByCheckout: async (id) => copy(t.orders.find((o) => o.checkout_id === id)),
    claimNotice: async (id) => { const o = t.orders.find((x) => x.id === id); if (o.notified_at) return false; o.notified_at = new Date(now()).toISOString(); return true; },
    listOrders: async () => copy(t.orders.filter((o) => o.status !== 'pending').reverse()),
    createBooking: async (b) => { add('bookings', b); },
    updateBooking: async (id, v) => patch(t.bookings, id, v),
    listBookings: async () => copy([...t.bookings].reverse()),
    failedLogin: async () => { add('logins', {}); },
    countSince: async (k, ms) => t[k].filter((r) => Date.parse(r.created_at) >= ms).length,
  };
}

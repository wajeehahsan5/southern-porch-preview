import { hmacHex, same } from './crypto.js';
import { cutoffMs, describeStop, endMs } from './time.js';

const CALL = 'Please call or text 404-786-7696.';
class Problem extends Error {
  constructor(status, message, extra) { super(message); this.status = status; this.extra = extra; }
}
const text = (v, max = 120) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const phoneOf = (v) => {
  const d = String(v ?? '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  return d.length === 10 ? d : '';
};
const emailOf = (v) => (/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(text(v)) ? text(v) : '');
const isDate = (v) => /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);
const isTime = (v) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

export function createApp({ store, clover, mail, env, now = Date.now }) {
  const origins = (env.ALLOWED_ORIGINS || env.SITE_URL || '').split(',').map((s) => s.trim());
  const adminKey = () => `${env.SESSION_SECRET}|${env.ADMIN_PASSWORD}`;
  const today = () => new Date(now()).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });

  async function shop() {
    const { bags, stops, settings } = await store.shop();
    return {
      open: settings.ordering_open, taxRate: Number(settings.tax_rate),
      bags: bags.filter((b) => b.price > 0),
      stops: stops.filter((s) => endMs(s) > now()).sort((a, b) => endMs(a) - endMs(b)).map((s) => ({ ...s, ordering: s.pickup && cutoffMs(s) > now(), closes: s.date ? cutoffMs(s) : null })),
    };
  }

  async function order(body) {
    if (body.website) return { url: `${env.SITE_URL}/` };
    const s = await shop();
    if (!s.open) throw new Problem(409, `Online orders are closed right now. ${CALL}`);
    const items = [];
    for (const [id, n] of Object.entries(body.items || {})) {
      const qty = Number(n);
      if (qty === 0) continue;
      if (!Number.isInteger(qty) || qty < 0 || qty > 20) throw new Problem(400, `For more than 20 bags of one size, ${CALL.toLowerCase()}`);
      const bag = s.bags.find((b) => b.id === id);
      if (!bag?.on_sale) throw new Problem(409, `${bag?.name || 'That bag'} just sold out. Take it out of your order to carry on.`, { shop: s });
      items.push({ id, name: bag.name, price: bag.price, qty });
    }
    if (!items.length) throw new Problem(400, 'Pick at least one bag.');
    const stop = s.stops.find((x) => x.id === body.stop);
    if (!stop?.ordering) throw new Problem(409, 'Orders for that pickup have closed. Please choose another.', { shop: s });
    const name = text(body.name, 80), email = emailOf(body.email), phone = phoneOf(body.phone);
    if (!name || !email || !phone) throw new Problem(400, 'Check your name, email and 10-digit phone number.');
    const subtotal = items.reduce((t, i) => t + i.price * i.qty, 0);
    const total = subtotal + Math.round((subtotal * s.taxRate) / 100);
    if (Number(body.total) !== total) throw new Problem(409, 'Our prices just changed. Check your new total, then pay.', { shop: s });
    if ((await store.countSince('orders', now() - 600000)) > 60) throw new Problem(429, `We’re swamped right now. ${CALL}`);

    const o = await store.createOrder({ name, email, phone, items, total, method: 'pickup', stop_id: stop.id, stop_text: describeStop(stop), status: 'pending' });
    let page;
    try { page = await clover.checkout(o, s.taxRate); } catch (err) {
      console.error(err);
      throw new Problem(502, `We couldn’t open the payment page. You haven’t been charged. Try again, or ${CALL.toLowerCase()}`);
    }
    await store.updateOrder(o.id, { checkout_id: page.checkoutId });
    return { url: page.url };
  }

  async function webhook(req) {
    const msg = await clover.readWebhook(req.headers.get('clover-signature'), await req.text());
    if (!msg) throw new Problem(401, 'Bad signature');
    if (!msg.approved) return { ok: true };
    const o = await store.orderByCheckout(msg.checkoutId);
    if (!o) { await mail.unmatchedPayment(msg.checkoutId); return { ok: true }; }
    if (o.status === 'pending') await store.updateOrder(o.id, { status: 'paid', paid_at: new Date(now()).toISOString() });
    if (!(await store.claimNotice(o.id))) return { ok: true };
    try { await mail.orderToOwner(o); } catch (err) {
      await store.updateOrder(o.id, { notified_at: null });
      throw err; // Clover gets an error back and tries again
    }
    await mail.orderToCustomer(o).catch((err) => console.error(err));
    return { ok: true };
  }

  async function receipt(id) {
    const o = /^[0-9a-f-]{36}$/i.test(id || '') && (await store.orderById(id));
    if (!o) throw new Problem(404, 'We can’t find that order.');
    return { paid: o.status !== 'pending', number: o.number, name: o.name.split(' ')[0], items: o.items.map(({ name, qty }) => ({ name, qty })), total: o.total, pickup: o.stop_text };
  }

  async function book(body) {
    if (body.website) return { ok: true };
    const b = {
      kind: text(body.kind, 40), guests: Number(body.guests), city: text(body.city, 80), date: text(body.date, 10),
      setting: ['indoors', 'outdoors'].includes(body.setting) ? body.setting : 'not sure yet',
      name: text(body.name, 80), email: emailOf(body.email), phone: phoneOf(body.phone), note: text(body.note, 1500), status: 'new',
    };
    if (!b.kind || !b.city || !b.name || !b.email || !b.phone || !Number.isInteger(b.guests) || b.guests < 1 || b.guests > 1000000 || !isDate(b.date) || b.date < today()) {
      throw new Problem(400, 'Check the date, guest count, email and 10-digit phone number.');
    }
    if ((await store.countSince('bookings', now() - 3600000)) > 30) throw new Problem(429, `We’re swamped right now. ${CALL}`);
    await store.createBooking(b); // saved first, so a mail problem never loses a request
    await mail.bookingToOwner(b).catch((err) => console.error(err));
    return { ok: true };
  }

  /* ---- Corey's page ---- */
  async function login(body) {
    if ((await store.countSince('logins', now() - 900000)) >= 10) throw new Problem(429, 'Too many tries. Wait 15 minutes.');
    if (!env.ADMIN_PASSWORD || !(await same(body.password, env.ADMIN_PASSWORD))) {
      await store.failedLogin();
      throw new Problem(401, 'That password isn’t right.');
    }
    const until = String(now() + 12 * 3600000);
    return { token: `${until}.${await hmacHex(adminKey(), until)}` };
  }
  async function guard(req) {
    const [until, sig] = (req.headers.get('authorization') || '').replace('Bearer ', '').split('.');
    if (!env.SESSION_SECRET || !env.ADMIN_PASSWORD || !(Number(until) > now()) || !(await same(sig, await hmacHex(adminKey(), until)))) throw new Problem(401, 'Please sign in again.');
  }
  async function overview() {
    const [{ bags, stops, settings }, orders, bookings] = await Promise.all([store.shop(), store.listOrders(), store.listBookings()]);
    return { bags, stops: stops.filter((s) => endMs(s) > now() - 7 * 86400000), settings, orders, bookings };
  }
  const admin = {
    async bag(b) {
      const price = Math.round(Number(b.price));
      if (!text(b.name, 40) || !(price >= 0 && price <= 50000)) throw new Problem(400, 'A bag needs a name and a price.');
      await store.saveBag({ id: text(b.id, 40), name: text(b.name, 40), price, on_sale: Boolean(b.on_sale) });
    },
    async stop(s) {
      const v = { id: text(s.id, 40) || undefined, name: text(s.name, 80), place: text(s.place, 80), date: s.date || null, start: s.date ? s.start : null, end: s.date ? s.end : null, cutoff_hours: Math.round(Number(s.cutoff_hours ?? 24)), pickup: Boolean(s.pickup) };
      if (!v.name || !v.place) throw new Problem(400, 'Add a name and a place.');
      if (v.date && !(isDate(v.date) && isTime(v.start) && isTime(v.end) && v.start < v.end)) throw new Problem(400, 'Check the date, and that it ends after it starts.');
      if (!(v.cutoff_hours >= 0 && v.cutoff_hours <= 336)) throw new Problem(400, 'Close orders between 0 and 336 hours before.');
      await store.saveStop(v);
    },
    async 'stop-remove'(s) { await store.removeStop(text(s.id, 40)); },
    async settings(s) {
      const tax_rate = Number(s.tax_rate);
      if (!(tax_rate >= 0 && tax_rate <= 15)) throw new Problem(400, 'Tax should be between 0 and 15 percent.');
      await store.saveSettings({ ordering_open: Boolean(s.ordering_open), tax_rate });
    },
    async order(o) {
      if (!['paid', 'collected'].includes(o.status)) throw new Problem(400, 'Unknown status.');
      const row = await store.orderById(text(o.id, 40));
      if (!row || row.status === 'pending') throw new Problem(400, 'That order hasn’t been paid.');
      await store.updateOrder(row.id, { status: o.status });
    },
    async booking(b) {
      if (!['new', 'done'].includes(b.status)) throw new Problem(400, 'Unknown status.');
      await store.updateBooking(text(b.id, 40), { status: b.status });
    },
  };

  async function route(req) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/^.*?\/(porch|api)(?=\/|$)/, '').replace(/\/$/, '');
    const key = `${req.method} ${path}`;
    const body = async () => {
      const raw = await req.text();
      if (raw.length > 20000) throw new Problem(413, 'Too long.');
      try { const v = JSON.parse(raw); if (v && typeof v === 'object') return v; } catch { /* falls through */ }
      throw new Problem(400, 'We couldn’t read that.');
    };
    if (key === 'GET /shop') return shop();
    if (key === 'GET /order') return receipt(url.searchParams.get('id'));
    if (key === 'POST /order') return order(await body());
    if (key === 'POST /book') return book(await body());
    if (key === 'POST /clover') return webhook(req);
    if (key === 'POST /admin/login') return login(await body());
    if (path.startsWith('/admin/')) {
      await guard(req);
      if (key === 'GET /admin/overview') return overview();
      const act = req.method === 'POST' && Object.hasOwn(admin, path.slice(7)) && admin[path.slice(7)];
      if (act) { await act(await body()); return overview(); }
    }
    throw new Problem(404, 'Not found');
  }

  return async function handle(req) {
    const origin = req.headers.get('origin');
    const headers = { 'content-type': 'application/json', 'cache-control': 'no-store', vary: 'Origin' };
    if (origins.includes(origin)) {
      headers['access-control-allow-origin'] = origin;
      headers['access-control-allow-headers'] = 'content-type, authorization';
      headers['access-control-allow-methods'] = 'GET, POST, OPTIONS';
    }
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    try {
      return new Response(JSON.stringify(await route(req)), { headers });
    } catch (err) {
      if (!(err instanceof Problem)) console.error(err);
      const status = err.status || 500;
      return new Response(JSON.stringify({ error: err instanceof Problem ? err.message : `Something went wrong. ${CALL}`, ...err.extra }), { status, headers });
    }
  };
}

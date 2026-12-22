/* Shareable preview only. Runs the real ordering code inside the visitor's own browser with sample data.
   Nothing typed here is sent anywhere, and no money moves. */
(() => {
  const BASE = '/southern-porch-preview', KEY = 'porch-preview', DAY = 86400000;
  const inDays = (n) => new Date(Date.now() + n * DAY).toISOString().slice(0, 10);
  const at = () => new Date().toISOString();
  const fresh = () => ({
    made: Date.now(), sessions: {}, logins: [],
    bags: [{ id: 'small', name: 'Small', price: 800, on_sale: true }, { id: 'medium', name: 'Medium', price: 1200, on_sale: true }, { id: 'porch', name: 'Porch size', price: 1800, on_sale: true }],
    stops: [
      { id: 'market', name: 'Sample market', place: 'Alpharetta', date: inDays(9), start: '09:00', end: '13:00', cutoff_hours: 24, pickup: true },
      { id: 'fair', name: 'Sample street fair', place: 'Johns Creek', date: inDays(17), start: '11:00', end: '16:00', cutoff_hours: 24, pickup: true },
      { id: 'office', name: 'Pick up from us', place: 'Alpharetta', date: null, start: null, end: null, cutoff_hours: 24, pickup: true },
    ],
    settings: { ordering_open: true, tax_rate: 0 },
    orders: [{ id: crypto.randomUUID(), created_at: at(), number: 101, name: 'Sample Customer', email: 'sample@example.com', phone: '4045550100', items: [{ id: 'medium', name: 'Medium', price: 1200, qty: 2 }], total: 2400, method: 'pickup', stop_id: 'office', stop_text: 'Pick up from us, Alpharetta. We’ll agree a time with you', status: 'paid' }],
    bookings: [{ id: crypto.randomUUID(), created_at: at(), kind: 'wedding', guests: 120, city: 'Milton', date: inDays(60), setting: 'outdoors', name: 'Sample Customer', email: 'sample@example.com', phone: '4045550101', note: 'A sample request, so you can see how one looks.', status: 'new' }],
  });
  const load = () => {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Date.now() - s.made < DAY) return s; } catch { /* start again */ }
    return fresh();
  };
  const code = Promise.all(['app', 'clover', 'mail', 'crypto', 'memory-store'].map((f) => import(`${BASE}/preview/${f}.js`))).then((m) => Object.assign({}, ...m));
  const env = { SITE_URL: location.origin + BASE, CLOVER_MERCHANT_ID: 'preview', CLOVER_PRIVATE_KEY: 'preview', CLOVER_WEBHOOK_SECRET: 'preview', RESEND_API_KEY: 'preview', MAIL_FROM: 'preview@example.com', OWNER_EMAIL: 'preview@example.com', ADMIN_PASSWORD: 'preview', SESSION_SECRET: 'preview' };

  async function run(url, init) {
    const { createApp, createClover, createMail, memoryStore } = await code, s = load();
    const store = memoryStore(s);
    for (const k of ['orders', 'bookings', 'logins']) store.tables[k].push(...s[k]);
    const outside = async (to, req) => {
      if (to.includes('resend')) return Response.json({}); // no email leaves the preview
      const id = crypto.randomUUID();
      s.sessions[id] = JSON.parse(req.body);
      return Response.json({ href: `${env.SITE_URL}/pay?id=${id}`, checkoutSessionId: id });
    };
    const app = createApp({ env, store, clover: createClover(env, outside), mail: createMail(env, outside) });
    const res = await app(new Request(new URL(url, location.origin), init));
    localStorage.setItem(KEY, JSON.stringify({ ...s, ...store.tables }));
    return res;
  }

  const real = window.fetch.bind(window);
  window.fetch = (url, init) => (typeof url === 'string' && url.startsWith('/api/') ? run(url, init) : real(url, init));

  window.PREVIEW = {
    payment: (id) => load().sessions[id],
    async finish(id, status) {
      const { hmacHex } = await code, s = load().sessions[id], raw = JSON.stringify({ status, type: 'PAYMENT', data: id });
      await run('/api/clover', { method: 'POST', body: raw, headers: { 'clover-signature': `t=1,v1=${await hmacHex('preview', `1.${raw}`)}` } });
      location.assign(status === 'APPROVED' ? s.redirectUrls.success : s.redirectUrls.failure);
    },
  };
})();

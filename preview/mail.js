import { dayName } from './time.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const money = (c) => `$${(c / 100).toFixed(2).replace(/\.00$/, '')}`;
const row = (k, v) => (v ? `<tr><td style="padding:6px 18px 6px 0;color:#664740">${k}</td><td style="padding:6px 0"><b>${v}</b></td></tr>` : '');
const wrap = (title, body) => `<div style="background:#fffaf0;padding:28px;font:17px/1.5 Georgia,serif;color:#2f1512"><h1 style="font-size:26px;color:#7a1626;margin:0 0 16px">${title}</h1>${body}</div>`;

export function createMail(env, fetcher = fetch) {
  async function send(msg) {
    const res = await fetcher('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env.MAIL_FROM, ...msg }),
    });
    if (!res.ok) throw new Error(`Email failed: ${res.status}`);
  }
  const items = (o) => o.items.map((i) => `${i.qty} × ${esc(i.name)}`).join('<br>');
  const owner = () => env.OWNER_EMAIL.split(',').map((s) => s.trim());

  return {
    orderToOwner: (o) => send({
      to: owner(), reply_to: o.email, subject: `Paid order ${o.number}: ${o.name}, ${money(o.total)}`,
      html: wrap(`Order ${o.number} is paid`, `<table>${row('Bags', items(o))}${row('Paid', money(o.total))}${row('Pickup', esc(o.stop_text))}${row('Name', esc(o.name))}${row('Phone', esc(o.phone))}${row('Email', esc(o.email))}</table>`),
    }),
    orderToCustomer: (o) => send({
      to: [o.email], reply_to: owner()[0], subject: `Your kettle corn order ${o.number}`,
      html: wrap(`Thanks, ${esc(o.name.split(' ')[0])}`, `<p>Your order is paid. Give your name or order number <b>${o.number}</b> when you pick up.</p><table>${row('Bags', items(o))}${row('Paid', money(o.total))}${row('Pickup', esc(o.stop_text))}</table><p>Need to change something? Call or text 404-786-7696.</p>`),
    }),
    bookingToOwner: (b) => send({
      to: owner(), reply_to: b.email, subject: `Booking request: ${b.kind}, ${dayName(b.date, { month: 'short', day: 'numeric', year: 'numeric' })}, ${b.city}`,
      html: wrap('New booking request', `<table>${row('Event', esc(b.kind))}${row('Date', dayName(b.date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }))}${row('City', esc(b.city))}${row('Guests', b.guests)}${row('Setting', esc(b.setting))}${row('Name', esc(b.name))}${row('Phone', esc(b.phone))}${row('Email', esc(b.email))}${row('Note', esc(b.note))}</table>`),
    }),
    unmatchedPayment: (checkoutId) => send({
      to: owner(), subject: 'A Clover payment we can’t match to an order',
      html: wrap('Please check Clover', `<p>Clover says a payment went through, but it doesn’t match an order on the website. If it isn’t one of your own payment links, look it up in your Clover dashboard.</p><p>Reference: ${esc(checkoutId)}</p>`),
    }),
  };
}

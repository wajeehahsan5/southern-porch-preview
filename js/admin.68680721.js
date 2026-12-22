/* Corey's page: orders to hand over, booking requests, dates, prices. */
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const money = (c) => `$${(c / 100).toFixed(2)}`;
const day = (d, o = { weekday: 'short', month: 'short', day: 'numeric' }) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
const clock = (t) => new Date(`2000-01-01T${t}:00Z`).toLocaleTimeString('en-US', { timeZone: 'UTC', hour: 'numeric', minute: '2-digit' });
const KEY = 'porch-admin';
let data, tab = 'orders', editing = null, token = localStorage.getItem(KEY);

async function call(path, body) {
  let res, out;
  try {
    res = await fetch(`${window.PORCH.api}/admin/${path}`, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) });
    out = await res.json();
  } catch { throw new Error('No connection. Nothing was saved. Try again.'); }
  if (res.status === 401 && path !== 'login') signOut();
  if (!res.ok) throw new Error(out.error);
  return out;
}
function signOut() { localStorage.removeItem(KEY); token = null; $('#app').hidden = $('#out').hidden = true; $('#login').hidden = false; }
function say(text, bad) { $('#msg').textContent = text; $('#msg').classList.toggle('bad', Boolean(bad)); }

const contact = (o) => `<p><a href="tel:+1${esc(o.phone)}">${esc(o.phone.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3'))}</a> &nbsp; <a href="mailto:${esc(o.email)}">${esc(o.email)}</a></p>`;
const bagsOf = (o) => o.items.map((i) => `${i.qty} × ${esc(i.name)}`).join(', ');
const views = {
  orders() {
    const open = data.orders.filter((o) => o.status === 'paid'), done = data.orders.filter((o) => o.status === 'collected');
    const row = (o) => `<li${o.status === 'collected' ? ' class="gone"' : ''}><div><h3>${o.number}. ${esc(o.name)}</h3><p>${bagsOf(o)}. Paid ${money(o.total)}</p>${contact(o)}</div><button type="button" data-do="order" data-id="${o.id}" data-status="${o.status === 'paid' ? 'collected' : 'paid'}">${o.status === 'paid' ? 'Handed over' : 'Undo'}</button></li>`;
    const by = Object.groupBy ? Object.groupBy(open, (o) => o.stop_text) : open.reduce((m, o) => ((m[o.stop_text] ||= []).push(o), m), {});
    return (Object.entries(by).map(([stop, list]) => {
      const sums = {};
      list.forEach((o) => o.items.forEach((i) => { sums[i.name] = (sums[i.name] || 0) + i.qty; }));
      return `<h2>${esc(stop)}</h2><p>Bring ${Object.entries(sums).map(([n, q]) => `${q} ${esc(n)}`).join(', ')}.</p><ul class="rows">${list.map(row).join('')}</ul>`;
    }).join('') || '<p class="none">No orders waiting. Paid orders show up here and in your email.</p>') + (done.length ? `<h2>Handed over</h2><ul class="rows">${done.map(row).join('')}</ul>` : '');
  },
  bookings() {
    const row = (b) => `<li${b.status === 'done' ? ' class="gone"' : ''}><div><h3>${esc(b.kind)}, ${day(b.date, { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' })}</h3><p>${b.guests} guests, ${esc(b.city)}, ${esc(b.setting)}</p><p>${esc(b.name)}</p>${contact(b)}${b.note ? `<p>“${esc(b.note)}”</p>` : ''}</div><button type="button" data-do="booking" data-id="${b.id}" data-status="${b.status === 'new' ? 'done' : 'new'}">${b.status === 'new' ? 'I’ve replied' : 'Undo'}</button></li>`;
    const open = data.bookings.filter((b) => b.status === 'new'), done = data.bookings.filter((b) => b.status === 'done');
    return `<h2>Waiting for a reply</h2>${open.length ? `<ul class="rows">${open.map(row).join('')}</ul>` : '<p class="none">Nobody is waiting on you.</p>'}${done.length ? `<h2>Replied</h2><ul class="rows">${done.map(row).join('')}</ul>` : ''}`;
  },
  dates() {
    const s = data.stops.find((x) => x.id === editing) || { pickup: true, cutoff_hours: 24 };
    const list = [...data.stops].sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
    return `<h2>Where you’ll be</h2><ul class="rows">${list.map((x) => `<li><div><h3>${esc(x.name)}, ${esc(x.place)}</h3><p>${x.date ? `${day(x.date)}, ${clock(x.start)} to ${clock(x.end)}` : 'No date, you agree a time by phone'}</p><p>${x.pickup ? `Order pickup${x.date ? `, orders close ${x.cutoff_hours} hours before` : ''}` : 'No order pickup'}</p></div><button type="button" data-edit="${esc(x.id)}">Change</button><button type="button" data-do="stop-remove" data-id="${esc(x.id)}" data-ask="Yes, remove it">Remove</button></li>`).join('') || '<li class="none">No dates yet.</li>'}</ul>
      <h2 id="formTitle">${editing ? 'Change this date' : 'Add a date'}</h2><form data-save="stop" class="fields"><input type="hidden" name="id" value="${esc(s.id)}">
      <label>Event or place name<input name="name" value="${esc(s.name)}" required maxlength="80"></label><label>Town<input name="place" value="${esc(s.place)}" required maxlength="80"></label>
      <label class="full">Date<input type="date" name="date" value="${esc(s.date)}"></label>
      <label>Starts<input type="time" name="start" value="${esc(s.start)}"></label><label>Ends<input type="time" name="end" value="${esc(s.end)}"></label>
      <label class="tick full"><input type="checkbox" name="pickup"${s.pickup ? ' checked' : ''}>People can pick up online orders here</label>
      <label class="full">Stop taking orders this many hours before<input type="number" name="cutoff_hours" min="0" max="336" value="${s.cutoff_hours}"></label>
      <p class="full" style="margin:0">Leave the date empty for pickup by arrangement.</p>
      <button class="main">${editing ? 'Save changes' : 'Add date'}</button>${editing ? '<button type="button" data-edit="">Cancel</button>' : ''}</form>`;
  },
  bags() {
    return `<h2>Bags and prices</h2>${data.bags.map((b) => `<form data-save="bag" class="bag"><input type="hidden" name="id" value="${esc(b.id)}"><label>Name<input name="name" value="${esc(b.name)}" required maxlength="40"></label><label>Price in dollars<input name="price" type="number" min="0" max="500" step="0.01" value="${(b.price / 100).toFixed(2)}" required></label><label class="tick"><input type="checkbox" name="on_sale"${b.on_sale ? ' checked' : ''}>In stock</label><button>Save</button></form>`).join('')}<p>A bag at $0 isn’t sold online.</p>
      <h2>Online orders</h2><form data-save="settings" class="fields"><label class="tick full"><input type="checkbox" name="ordering_open"${data.settings.ordering_open ? ' checked' : ''}>Take orders on the website</label><label>Sales tax percent<input name="tax_rate" type="number" min="0" max="15" step="0.001" value="${Number(data.settings.tax_rate)}" required></label><button class="main full">Save</button></form>`;
  },
};
function draw() {
  $('#login').hidden = true; $('#app').hidden = $('#out').hidden = false;
  const n = (k, s) => data[k].filter((x) => x.status === s).length;
  $('[data-tab=orders]').textContent = `Orders (${n('orders', 'paid')})`;
  $('[data-tab=bookings]').textContent = `Bookings (${n('bookings', 'new')})`;
  document.querySelectorAll('[data-tab]').forEach((b) => (b.dataset.tab === tab ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
  $('#view').innerHTML = views[tab]();
}
async function save(path, body, done) {
  try { data = await call(path, body); editing = null; draw(); say(done); } catch (e) { say(e.message, true); }
  scrollTo({ top: 0 });
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'out') return signOut();
  if (b.dataset.tab) { tab = b.dataset.tab; editing = null; say(''); draw(); }
  if (b.dataset.edit !== undefined) { editing = b.dataset.edit || null; draw(); if (editing) { $('#formTitle').scrollIntoView(); $('[data-save] [name=name]').focus(); } }
  if (b.dataset.do) {
    if (b.dataset.ask && b.textContent !== b.dataset.ask) { b.textContent = b.dataset.ask; return; }
    b.disabled = true;
    save(b.dataset.do, { id: b.dataset.id, status: b.dataset.status }, b.dataset.do === 'stop-remove' ? 'Removed from the site.' : 'Saved.');
  }
});
document.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target, v = Object.fromEntries(new FormData(f)), btn = $('button', f);
  if (f.id === 'loginForm') {
    btn.disabled = true;
    try { ({ token } = await call('login', v)); localStorage.setItem(KEY, token); f.reset(); $('.err', f).textContent = ''; data = await call('overview'); draw(); } catch (x) { $('.err', f).textContent = x.message; }
    btn.disabled = false;
    return;
  }
  f.querySelectorAll('[type=checkbox]').forEach((c) => { v[c.name] = c.checked; });
  if (f.dataset.save === 'bag') v.price = Math.round(Number(v.price) * 100);
  save(f.dataset.save, v, 'Saved. The site is up to date.');
});
if (token) call('overview').then((d) => { data = d; draw(); }).catch((e) => { $('#loginForm .err').textContent = e.message; });

/* The front table: bags, the order pad and the kettle. */
const LOOK = { small: { h: 0.56, ar: 0.7, seed: 311 }, medium: { h: 0.76, ar: 0.58, seed: 87 }, porch: { h: 1, ar: 0.5, seed: 4242 } };
const cart = Object.fromEntries(Object.entries(store.get('porch-cart') || {}).filter(([id, n]) => LOOK[id] && n > 0 && n <= 20));
let shop = { open: false, bags: [], stops: [], taxRate: 0 };

const bagOf = (id) => shop.bags.find((b) => b.id === id);
const inCart = () => shop.bags.filter((b) => cart[b.id]);
const count = () => inCart().reduce((n, b) => n + cart[b.id], 0);
const subtotal = () => inCart().reduce((n, b) => n + cart[b.id] * b.price, 0);
const tax = () => Math.round((subtotal() * shop.taxRate) / 100);
const total = () => subtotal() + tax();
const bagsText = (n) => `${n} ${n === 1 ? 'bag' : 'bags'}`;
const icon = (n) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14${n === 'plus' ? 'M12 5v14' : ''}"/></svg>`;

$$('.item').forEach((el) => {
  const look = LOOK[el.dataset.id];
  $('.grab', el).style.setProperty('--h', look.h);
  Popcorn.bag($('canvas', el), { ...look, piece: small ? 27 : 36 });
});
const pop = $('#pop');
const kettle = Popcorn.kettle(pop, Popcorn.mouthOf($('#mouth'), pop), { rate: small ? 6 : 9, size: small ? 22 : 34, power: 0.78, spread: small ? 170 : 340 });

function stepper(id) {
  const b = bagOf(id), n = cart[id] || 0;
  if (!shop.open || !b) return `<a class="add" href="${TEL}">Call to order</a>`;
  const label = esc(b.name.toLowerCase());
  if (!b.on_sale && !n) return '<span class="add">Sold out</span>';
  return n
    ? `<button type="button" data-less="${id}" aria-label="One less ${label} bag">${icon('minus')}</button><output>${n}</output><button type="button" data-add="${id}" aria-label="One more ${label} bag">${icon('plus')}</button>`
    : `<button type="button" class="add" data-add="${id}" aria-label="Add a ${label} bag">Add</button>`;
}

function render(focus) {
  $$('.item').forEach((el) => {
    const b = bagOf(el.dataset.id);
    if (b) $('h2', el).textContent = b.name;
    $('[data-price]', el).textContent = b ? money(b.price) : '';
    $('.grab', el).disabled = !(shop.open && b?.on_sale);
    $('.grab .vh', el).textContent = b ? `Add a ${b.name.toLowerCase()} bag, ${money(b.price)}` : 'A bag of kettle corn';
    $('.qty', el).innerHTML = stepper(el.dataset.id);
  });
  const n = shop.open ? count() : 0;
  $('#lines').innerHTML = inCart().map((b) => `<li><span>${esc(b.name)}</span><div class="qty" data-line="${b.id}">${stepper(b.id)}</div><span class="p">${money(cart[b.id] * b.price)}</span></li>`).join('');
  $('#empty').hidden = n > 0;
  $('#sum').hidden = !n;
  $('#tax').hidden = !(n && tax());
  $('#tax b').textContent = money(tax());
  $('#total').textContent = money(total());
  $('#pay').textContent = n ? `Pay ${money(total())} by card` : 'Pay by card';
  $('#tray').classList.toggle('on', n > 0);
  $('#tray').toggleAttribute('inert', !n);
  $('#trayText').textContent = `${bagsText(n)}, ${money(total())}`;
  $$('[data-count]').forEach((el) => { el.textContent = n ? ` (${n})` : ''; });
  if (focus) {
    const el = $(focus);
    (el?.offsetParent ? el : $('#lines button') || $('#bagsLink')).focus({ preventScroll: true });
  }
}

function setShop(next) {
  shop = next;
  const stops = shop.stops.filter((s) => s.ordering);
  const ready = shop.open && stops.length && shop.bags.some((b) => b.on_sale);
  shop.open = Boolean(ready);
  const picked = $('[name=stop]:checked')?.value || new URLSearchParams(location.search).get('stop') || (stops.length === 1 ? stops[0].id : '');
  $$('.stop').forEach((el) => el.remove());
  $('#stops').insertAdjacentHTML('beforeend', stops.map((s) => `<label class="stop"><input type="radio" name="stop" value="${esc(s.id)}"${s.id === picked ? ' checked' : ''}>
    <span class="when"><b>${s.date ? dayName(s.date, { month: 'short', day: 'numeric' }) : 'Any day'}</b>${s.date ? dayName(s.date, { weekday: 'short' }) : 'By phone'}</span>
    <span><b>${esc(s.name)}</b>${esc(s.place)}, ${s.date ? hours(s) : 'we’ll agree a time with you'}${s.closes ? `<small>Order by ${new Date(s.closes).toLocaleString('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: '2-digit' }).replace(':00', '')}</small>` : ''}</span></label>`).join(''));
  $('#orderForm').hidden = !ready;
  $('#closed').hidden = Boolean(ready);
  render();
}

document.addEventListener('click', (e) => {
  const add = e.target.closest('[data-add]'), less = e.target.closest('[data-less]');
  if (!add && !less) return;
  const id = (add || less).dataset[add ? 'add' : 'less'], b = bagOf(id);
  if (add && !b.on_sale) return;
  cart[id] = Math.min(20, Math.max(0, (cart[id] || 0) + (add ? 1 : -1)));
  store.set('porch-cart', cart);
  const from = add || less;
  const zone = from.closest('[data-line]') ? `[data-line="${id}"]` : from.closest('.grab') ? null : `[data-qty="${id}"]`;
  render(zone && `${zone} [data-${add || !cart[id] ? 'add' : 'less'}]`);
  $('#say').textContent = cart[id] === 20 && add ? `20 is the most we can take online. For more, call ${PHONE}.` : `${cart[id]} ${b.name.toLowerCase()} in your order. Total ${money(total())}.`;
  if (add?.closest('.item')) {
    const g = $('.grab', add.closest('.item')), r = g.getBoundingClientRect(), c = pop.getBoundingClientRect();
    kettle.burst(r.left - c.left + r.width / 2, r.bottom - c.top - r.height * LOOK[id].h, 7);
    g.getAnimations().forEach((a) => a.cancel());
    if (!Popcorn.still) g.animate([{ transform: 'none' }, { transform: 'translateY(-16px) rotate(-3deg)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
});

$$('.places button').forEach((b) => b.addEventListener('click', () => { setPlace(b.dataset.s); $('#kind').value = b.dataset.s; }));

$('#orderForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target, f = form.elements, btn = $('#pay');
  $('#orderErr').textContent = '';
  $('#notice').textContent = '';
  if (!count()) { $('#notice').textContent = 'Pick at least one bag first.'; $('#bagsLink').focus(); return; }
  if (!check(form, [
    ['stop', $('[name=stop]:checked', form), 'Choose where you’ll pick it up.'],
    ['oname', f.oname.value.trim(), 'Add a name so we know whose bag it is.'],
    ['ophone', phoneOk(f.ophone.value), 'Add a 10-digit phone number.'],
    ['oemail', emailOk(f.oemail.value), 'Add an email for your receipt.'],
  ])) return;
  btn.disabled = true;
  btn.textContent = 'Opening secure payment…';
  try {
    const { url } = await api('/order', { items: Object.fromEntries(inCart().map((b) => [b.id, cart[b.id]])), total: total(), stop: f.stop.value, name: f.oname.value, phone: f.ophone.value, email: f.oemail.value, website: f.website.value });
    location.assign(url);
  } catch (x) {
    btn.disabled = false;
    if (x.shop) setShop(x.shop); else render();
    $(shop.open ? '#orderErr' : '#closedText').textContent = x.message;
  }
});
/* coming back from Clover with the back button */
addEventListener('pageshow', (e) => { if (e.persisted) { $('#pay').disabled = false; render(); } });

/* the tray steps aside at the order pad */
new IntersectionObserver(([e]) => $('#tray').classList.toggle('away', e.isIntersecting), { rootMargin: '0px 0px -25% 0px' }).observe($('#order'));

render();
api('/shop').then((s) => {
  setShop(s);
  if (new URLSearchParams(location.search).get('payment') === 'failed') $('#notice').textContent = 'That payment didn’t go through. Your bags are still here, so you can try again.';
  if (location.hash === '#order') $('#order').scrollIntoView();
}).catch((err) => { $('#closedText').textContent = err.message; });

/* Shared by every page: small helpers, the pinned awning, the menu and the booking form. */
const { api: API, tel: TEL, phone: PHONE } = window.PORCH;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const small = matchMedia('(max-width: 820px)').matches;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const money = (c) => `$${(c / 100).toFixed(2).replace(/\.00$/, '')}`;
const phoneOk = (v) => v.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '').length === 10;
const emailOk = (v) => /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(v.trim());
const dayName = (d, opts) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', ...opts });
const clock = (t) => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'am' : 'pm'}`; };
const hours = (s) => `${clock(s.start)} to ${clock(s.end)}`;
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } },
};

async function api(path, body) {
  const lost = `We couldn’t connect. Check your signal and try again, or call ${PHONE}.`;
  if (!API) throw new Error(`Please call or text ${PHONE}.`);
  let res, out;
  try {
    res = await fetch(API + path, body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    out = await res.json();
  } catch { throw new Error(lost); }
  if (!res.ok) throw Object.assign(new Error(out.error || lost), out, { status: res.status });
  return out;
}

/** Marks what is missing, focuses the first one, and returns true when all is well. */
function check(form, rules) {
  let first = null;
  for (const [name, ok, msg = ''] of rules) {
    const el = $(`[name=${name}]`, form), note = $(`[data-for="${name}"]`, form);
    if (ok) el.removeAttribute('aria-invalid'); else el.setAttribute('aria-invalid', 'true');
    if (note) note.textContent = ok ? '' : msg;
    if (!ok) first ??= el;
  }
  first?.focus();
  return !first;
}

/* the awning follows you down the page */
new IntersectionObserver(([e]) => { $('#bar').classList.toggle('on', !e.isIntersecting); $('#bar').toggleAttribute('inert', e.isIntersecting); }).observe($('.awning'));
document.addEventListener('click', (e) => $$('.menu[open]').forEach((m) => { if (!m.contains(e.target) || e.target.closest('a')) m.open = false; }));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $$('.menu[open]').forEach((m) => { m.open = false; $('summary', m).focus(); }); });

/* where the stand is set up */
const SCENES = { festival: 'festival', fair: 'festival', wedding: 'wedding', school: 'school', office: 'office', market: 'market', community: 'yard', birthday: 'yard' };
function setPlace(kind) {
  if (SCENES[kind]) document.body.dataset.scene = SCENES[kind];
  const btn = $(`.places [data-s="${kind}"]`);
  if (!btn) return;
  $('#what').textContent = kind;
  $$('.places button').forEach((b) => b.setAttribute('aria-pressed', b === btn));
}

/* booking */
const bookForm = $('#bookForm');
if (bookForm) {
  const f = bookForm.elements, today = new Date();
  f.date.min = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const asked = new URLSearchParams(location.search).get('for');
  if (asked && [...f.kind.options].some((o) => o.value === asked)) { f.kind.value = asked; setPlace(asked); }
  f.kind.addEventListener('change', () => setPlace(f.kind.value));
  bookForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#bookErr'), btn = $('[type=submit]', bookForm);
    err.textContent = '';
    if (!check(bookForm, [
      ['guests', +f.guests.value > 0], ['city', f.city.value.trim()], ['date', f.date.value >= f.date.min],
      ['name', f.name.value.trim()], ['phone', phoneOk(f.phone.value)], ['email', emailOk(f.email.value)],
    ])) { err.textContent = 'Fill in the blanks we’ve marked. We need a future date, a 10-digit phone number and an email.'; return; }
    btn.disabled = true;
    btn.textContent = 'Sending…';
    try {
      await api('/book', { ...Object.fromEntries(new FormData(bookForm)), kind: f.kind.selectedOptions[0].text.replace(/^an? /, '') });
      const when = dayName(f.date.value, { weekday: 'long', month: 'long', day: 'numeric' });
      $('#bookedTitle').textContent = `Thanks, ${f.name.value.trim().split(' ')[0]}`;
      $('#bookedText').textContent = `This is a preview, so nothing was sent. On the live site, Corey will reply within one to two business days about ${when} in ${f.city.value.trim()}. Your date isn’t held until you’ve spoken.`;
      bookForm.hidden = true;
      $('#booked').hidden = false;
      $('#bookedTitle').focus();
    } catch (x) { err.textContent = x.message; }
    btn.disabled = false;
    btn.textContent = 'Check my date';
  });
}

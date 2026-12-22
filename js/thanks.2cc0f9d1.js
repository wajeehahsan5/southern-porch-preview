const box = $('#receipt'), id = new URLSearchParams(location.search).get('order');
const show = (title, html) => { box.innerHTML = `<h1>${esc(title)}</h1>${html}`; };
const call = `<a class="btn" href="${TEL}">Call ${PHONE}</a>`;
let tries = 0;
async function look() {
  let o;
  try { o = await api(`/order?id=${encodeURIComponent(id || '')}`); } catch (x) {
    if (x.status === 404) return show('We can’t find that order', `<p>If you just paid, call or text and we’ll sort it out.</p>${call}`);
  }
  if (o?.paid) {
    store.set('porch-cart', {});
    return show(`Thanks, ${o.name}`, `<p>You’re paid up. Give your name or order number <b>${o.number}</b> when you pick up.</p>
      <ul class="got">${o.items.map((i) => `<li>${i.qty} × ${esc(i.name)}</li>`).join('')}<li class="sum"><span>Paid</span><b>${money(o.total)}</b></li></ul>
      <p>${esc(o.pickup)}.</p><p>This is a preview, so no money was taken and no email was sent. Need to change something? Call or text ${PHONE}.</p><a class="btn" href="/southern-porch-preview/">Back to the stand</a>`);
  }
  if (++tries === 12) show('Still waiting on Clover', `<p>We haven’t had word of your payment yet. This page will update by itself. If you don’t get an email from us soon, please call before paying again.</p>${call}`);
  if (tries < 60) setTimeout(look, tries < 12 ? 2000 : 6000);
}
look();

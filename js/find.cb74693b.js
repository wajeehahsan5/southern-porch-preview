const listEl = $('#stopsList');
const none = (t) => `<li class="none"><p>${t}</p><a href="${TEL}">${PHONE}</a></li>`;
api('/shop').then((s) => {
  const stops = s.stops.filter((x) => x.date);
  listEl.innerHTML = stops.map((x) => `<li><time datetime="${x.date}"><b>${dayName(x.date, { day: 'numeric' })}</b>${dayName(x.date, { month: 'short' })}</time>
    <div><h3>${esc(x.name)}</h3><p>${esc(x.place)}<br>${dayName(x.date, { weekday: 'long' })}, ${hours(x)}</p>${s.open && x.ordering ? `<a href="/southern-porch-preview/?stop=${encodeURIComponent(x.id)}#order">Order a bag for this stop</a>` : ''}</div></li>`).join('')
    || none('New dates go up as soon as an event books us. Call or text to ask where we’ll be next.');
}).catch(() => { listEl.innerHTML = none('Call or text to ask where we’ll be next.'); });

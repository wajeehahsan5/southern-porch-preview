/* The river changes light with each chapter, and the kettle pops when the story does. */
const legendEl = $('.legend');
const light = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) legendEl.dataset.mood = e.target.dataset.mood; }), { rootMargin: '-55% 0px -43% 0px' });
$$('.chapter').forEach((el) => light.observe(el));

const heat = { rate: 0, size: small ? 13 : 20, power: small ? 0.5 : 0.62, spread: small ? 80 : 150, noHeap: true };
Popcorn.kettle($('#fire'), Popcorn.mouthOf($('.stage .mouth'), $('#fire')), heat);
let cool;
const pops = new IntersectionObserver((list) => list.forEach((e) => {
  if (!e.isIntersecting) return;
  e.target.classList.add('go');
  heat.rate = 14;
  clearTimeout(cool);
  cool = setTimeout(() => { heat.rate = 0; }, 3200);
}), { rootMargin: '-20% 0px -20% 0px' });
$$('.pop').forEach((el) => pops.observe(el));

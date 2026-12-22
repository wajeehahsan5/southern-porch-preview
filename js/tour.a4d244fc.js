/* The stand on the left packs up and moves as you read. */
const seen = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) document.body.dataset.scene = e.target.dataset.scene; }), { rootMargin: small ? '-62% 0px -36% 0px' : '-49% 0px -49% 0px' });
$$('.steps article').forEach((el) => seen.observe(el));

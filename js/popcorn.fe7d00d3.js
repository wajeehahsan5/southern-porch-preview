/* Popcorn drawn in code: single pieces, a popping kettle, and clear bags. */
window.Popcorn = (function () {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  function sprite(seed, size) {
    const r = rng(seed * 7919 + 11);
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const mid = size / 2;
    const lobes = [];
    const n = 5 + Math.floor(r() * 3);
    const start = r() * Math.PI * 2;
    for (let i = 0; i < n; i++) {
      const a = start + (i / n) * Math.PI * 2 + (r() - 0.5) * 0.5;
      const d = size * (0.17 + r() * 0.09);
      lobes.push([mid + Math.cos(a) * d, mid + Math.sin(a) * d, size * (0.15 + r() * 0.075)]);
    }
    lobes.sort((a, b) => a[1] - b[1]);
    lobes.push([mid + (r() - 0.5) * size * 0.08, mid + (r() - 0.5) * size * 0.08, size * 0.2]);
    for (const [x, y, rad] of lobes) {
      const f = g.createRadialGradient(x - rad * 0.35, y - rad * 0.45, rad * 0.1, x, y, rad);
      f.addColorStop(0, '#fffef8');
      f.addColorStop(0.42, '#fff4d4');
      f.addColorStop(0.76, '#f7d58a');
      f.addColorStop(1, '#c98328');
      g.fillStyle = f;
      g.beginPath();
      g.ellipse(x, y, rad, rad * (0.86 + r() * 0.2), r() * 3, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 3; i++) {
      const from = r() * 6;
      g.strokeStyle = i ? 'rgba(205,130,40,.5)' : 'rgba(140,72,18,.75)';
      g.lineWidth = size * (i ? 0.018 : 0.03);
      g.lineCap = 'round';
      g.beginPath();
      g.arc(mid + (r() - 0.5) * size * 0.3, mid + (r() - 0.5) * size * 0.3, size * (0.04 + r() * 0.06), from, from + 1.5);
      g.stroke();
    }
    return c;
  }
  const sprites = Array.from({ length: 10 }, (_, i) => sprite(i + 1, 180));

  function fit(canvas) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return [g, w, h];
  }

  function piece(g, k, x, y, a, s) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.drawImage(sprites[k % 10], -s / 2, -s / 2, s, s);
    g.restore();
  }

  /* source() gives the kettle mouth as {x, y, w} in canvas pixels. o.rate can be changed while it runs. */
  function kettle(canvas, source, o) {
    const bits = [];
    const heap = Array.from({ length: 54 }, (_, i) => {
      const u = Math.random() * 2 - 1;
      return [u, Math.random() * (1 - u * u), Math.random() * 6, i];
    }).sort((a, b) => b[1] - a[1]);
    let last = 0, owed = 0, visible = true;

    function add(x, y, up, spread, life) {
      bits.push({
        x, y, s: o.size * (0.7 + Math.random() * 0.6),
        vx: (Math.random() - 0.5) * spread, vy: -up * (0.6 + Math.random() * 0.5),
        a: Math.random() * 6, va: (Math.random() - 0.5) * 8, k: Math.floor(Math.random() * 10), t: life || 0,
      });
      if (bits.length > 90) bits.shift();
    }
    function mound(g, src) {
      const z = src.w * 0.2;
      for (const [u, v, a, k] of heap) piece(g, k, src.x + u * src.w * 0.5, src.y - v * src.w * 0.18, a, z);
    }
    function step(dt, g, w, h, src) {
      owed += dt * o.rate;
      while (owed > 1) {
        owed--;
        add(src.x + (Math.random() - 0.5) * src.w * 0.7, src.y, Math.sqrt(2200 * Math.max(src.y, 160)) * o.power, o.spread);
      }
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i];
        b.t += dt; b.vy += 1100 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
        if (b.y > h + 60) { bits.splice(i, 1); continue; }
        if (g) piece(g, b.k, b.x, b.y, b.a, b.s * Math.min(1, 0.25 + b.t * 7));
      }
    }
    function draw(now) {
      requestAnimationFrame(draw);
      const dt = Math.min((now - last) / 1000, 0.04);
      last = now;
      if (!visible) return;
      const [g, w, h] = fit(canvas);
      g.clearRect(0, 0, w, h);
      const src = source();
      step(dt, g, w, h, src);
      if (!o.noHeap) mound(g, src);
    }
    if (still) {
      const paint = () => { const [g, w, h] = fit(canvas); g.clearRect(0, 0, w, h); if (!o.noHeap) mound(g, source()); };
      paint();
      addEventListener('resize', paint);
      return { burst() {} };
    }
    new IntersectionObserver((e) => (visible = e[0].isIntersecting)).observe(canvas);
    const [, w, h] = fit(canvas);
    for (let i = 0; i < 70; i++) step(0.033, null, w, h, source());
    requestAnimationFrame((t) => { last = t; draw(t); });
    return { burst(x, y, n) { for (let i = 0; i < n; i++) add(x, y, 560, 520, 0.05); } };
  }

  /* A tied clear bag. o.h = share of the canvas height, o.ar = width / height */
  function bag(canvas, o) {
    const r = rng(o.seed || 4242);
    const seeds = Array.from({ length: 700 }, () => [r(), r(), r(), r()]);
    function paint() {
      const [g, W, H] = fit(canvas);
      if (!W) return;
      g.clearRect(0, 0, W, H);
      const h = H * o.h - 4, w = Math.min(W * 0.9, h * o.ar);
      const cx = W / 2, x = cx - w / 2, bottom = H - 3, top = bottom - h;
      const rh = Math.min(h * 0.15, 30), neck = top + rh, n = w * 0.13;

      // gathered cellophane above the tie
      g.beginPath();
      g.moveTo(cx - n, neck);
      g.quadraticCurveTo(cx - n * 1.2, top + rh * 0.4, cx - n * 2.3, top + 3);
      for (let i = 1; i <= 8; i++) g.lineTo(cx - n * 2.3 + (n * 4.6 * i) / 8, top + (i % 2 ? 0 : rh * 0.2));
      g.quadraticCurveTo(cx + n * 1.2, top + rh * 0.4, cx + n, neck);
      g.closePath();
      g.fillStyle = 'rgba(255,255,255,.62)';
      g.fill();
      g.strokeStyle = 'rgba(120,85,55,.4)';
      g.lineWidth = 1.2;
      g.stroke();
      for (let i = -2; i <= 2; i++) {
        g.beginPath(); g.moveTo(cx + i * n * 0.35, neck); g.lineTo(cx + i * n * 0.95, top + rh * 0.22); g.stroke();
      }

      const body = new Path2D();
      const sh = Math.min(h * 0.2, w * 0.36);
      body.moveTo(cx - n, neck);
      body.bezierCurveTo(cx - n * 1.3, neck + sh * 0.5, x, neck + sh * 0.35, x + w * 0.01, neck + sh);
      body.bezierCurveTo(x - w * 0.02, bottom - h * 0.3, x + w * 0.02, bottom - h * 0.12, x + w * 0.05, bottom - 7);
      body.quadraticCurveTo(x + w * 0.07, bottom, x + w * 0.15, bottom);
      body.lineTo(x + w * 0.85, bottom);
      body.quadraticCurveTo(x + w * 0.93, bottom, x + w * 0.95, bottom - 7);
      body.bezierCurveTo(x + w * 0.98, bottom - h * 0.12, x + w * 1.02, bottom - h * 0.3, x + w * 0.99, neck + sh);
      body.bezierCurveTo(x + w, neck + sh * 0.35, cx + n * 1.3, neck + sh * 0.5, cx + n, neck);
      body.closePath();

      g.save();
      g.clip(body);
      g.fillStyle = '#e9b964';
      g.fillRect(x - 4, neck, w + 8, h);
      const p = o.piece, dx = p * 0.56, dy = p * 0.5;
      let i = 0;
      for (let row = Math.ceil(h / dy); row >= 0; row--)
        for (let c = -1; c <= w / dx + 1; c++) {
          const s = seeds[i++ % 700];
          const py = bottom - row * dy + (s[1] - 0.5) * p * 0.3;
          if (py < neck + sh * 0.42) continue;
          piece(g, Math.floor(s[2] * 10), x + (c + (row % 2) * 0.5) * dx + (s[0] - 0.5) * p * 0.3, py, s[2] * 6.3, p * (0.95 + s[3] * 0.35));
        }
      const l = g.createLinearGradient(x, 0, x + w, 0);
      l.addColorStop(0, 'rgba(110,50,10,.42)');
      l.addColorStop(0.1, 'rgba(110,50,10,.06)');
      l.addColorStop(0.15, 'rgba(255,255,255,.62)');
      l.addColorStop(0.22, 'rgba(255,255,255,0)');
      l.addColorStop(0.72, 'rgba(110,50,10,0)');
      l.addColorStop(1, 'rgba(110,50,10,.46)');
      g.fillStyle = l;
      g.fillRect(x - 4, neck, w + 8, h);
      const f = g.createLinearGradient(0, bottom - h * 0.22, 0, bottom);
      f.addColorStop(0, 'rgba(110,50,10,0)');
      f.addColorStop(1, 'rgba(110,50,10,.32)');
      g.fillStyle = f;
      g.fillRect(x - 4, neck, w + 8, h);
      // creases in the plastic
      g.lineCap = 'round';
      for (const [a, b, c2, d, alpha] of [[0.3, 0.1, 0.18, 0.3, 0.75], [0.7, 0.09, 0.84, 0.28, 0.6], [0.88, 0.42, 0.9, 0.72, 0.5], [0.5, 0.07, 0.5, 0.2, 0.5]]) {
        g.strokeStyle = `rgba(255,255,255,${alpha})`;
        g.lineWidth = Math.max(1.5, w * 0.018);
        g.beginPath();
        g.moveTo(x + w * a, neck + h * b);
        g.quadraticCurveTo(x + w * (a + c2) / 2 + 4, neck + h * (b + d) / 2, x + w * c2, neck + h * d);
        g.stroke();
      }
      g.restore();
      g.strokeStyle = 'rgba(150,95,45,.55)';
      g.lineWidth = 1.4;
      g.stroke(body);

      g.fillStyle = '#7a1626';
      g.beginPath();
      g.roundRect(cx - n * 1.25, neck - 4, n * 2.5, 8, 4);
      g.fill();
    }
    paint();
    new ResizeObserver(paint).observe(canvas);
  }

  /** Where an element sits inside a canvas, in the shape kettle() wants. */
  const mouthOf = (el, canvas) => () => {
    const m = el.getBoundingClientRect(), c = canvas.getBoundingClientRect();
    return { x: m.left - c.left + m.width / 2, y: m.top - c.top + m.height * 0.55, w: m.width * 0.9 };
  };

  return { kettle, bag, mouthOf, still };
})();

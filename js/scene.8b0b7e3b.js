/* Everything drawn in code. Any <svg data-draw="name"> on the page is filled in below. */
(function () {
  const draw = {};
  const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const N = (v) => v.toFixed(1);
  const circle = (x, y, r) => `M${N(x - r)} ${N(y)}a${N(r)} ${N(r)} 0 1 0 ${N(r * 2)} 0a${N(r)} ${N(r)} 0 1 0 ${N(-r * 2)} 0z`;

  // a line of trees: rounded crowns with a lit side
  function trees(seed, y, lo, hi, fill, lit) {
    const r = rng(seed);
    let a = '', b = '';
    for (let x = -40; x < 1640;) {
      const s = lo + r() * (hi - lo), cy = y - s * (0.5 + r() * 0.5);
      a += circle(x, cy, s) + circle(x + s * 0.7, cy + s * 0.45, s * 0.75) + circle(x - s * 0.6, cy + s * 0.5, s * 0.7);
      b += circle(x - s * 0.28, cy - s * 0.32, s * 0.5) + circle(x + s * 0.5, cy + s * 0.2, s * 0.34);
      x += s * (1.1 + r() * 0.5);
    }
    return `<path d="${a}M-60 ${y}H1660V900H-60z" fill="var(${fill})"/><path d="${b}" fill="var(${lit})"/>`;
  }

  const cloud = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 40C-26 40-30 8 0 6 4-22 46-26 56-4 74-20 106-8 102 14 128 14 128 40 104 40z" fill="#fff"/>`;

  function booth(x, y, s, color) {
    let stripes = '';
    for (let i = 0; i < 4; i++) stripes += `<path d="M60 -96L${i * 30} -40h15z" fill="${color}"/>`;
    let hem = '';
    for (let i = 0; i < 8; i++) hem += `<path d="M${i * 15} -40h15a7.5 9 0 0 1-15 0" fill="${i % 2 ? '#fffdf6' : color}"/>`;
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M6 -40h108V0H6z" fill="#e8dcc0"/><path d="M6 -40h108v16H6z" fill="#6b4a35" opacity=".35"/><path d="M6 -14h108V0H6z" fill="${color}"/><path d="M60 -96L0 -40H120z" fill="#fffdf6"/>${stripes}${hem}<path d="M60 -96v-20" stroke="#6b5a45" stroke-width="2.5"/><path d="M60 -116l20 7-20 7z" fill="#f3b53c"/></g>`;
  }

  function wheel() {
    let spokes = '', cabins = '';
    const c = ['#7a1626', '#f3b53c', '#fffdf6', '#2f6b3c'];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, x = Math.cos(a) * 150, y = Math.sin(a) * 150;
      spokes += `M0 0L${N(x)} ${N(y)}`;
      cabins += `<circle cx="${N(x)}" cy="${N(y)}" r="17" fill="${c[i % 4]}"/><path d="M${N(x - 17)} ${N(y)}h34" stroke="#4a2a22" stroke-width="2" opacity=".4"/>`;
    }
    return `<g transform="translate(168 508)"><path d="M0 0L-74 262M0 0L74 262" stroke="#8a4a3f" stroke-width="11" stroke-linecap="round"/><g class="spin"><path d="${spokes}" stroke="#fffdf6" stroke-width="3.5"/><circle r="150" fill="none" stroke="#fffdf6" stroke-width="7"/><circle r="104" fill="none" stroke="#fffdf6" stroke-width="3"/>${cabins}</g><circle r="16" fill="#7a1626"/></g>`;
  }

  // the porch from the logo, with its lights on
  function house(x, y, s) {
    const cols = [0, 62, 124, 206, 268, 330].map((v) => `<path d="M${v} -98h12V0H${v}z" fill="#f4ead6"/>`).join('');
    const win = [[30, -80], [82, -80], [230, -80], [282, -80], [70, -164], [159, -164], [248, -164]]
      .map(([a, b]) => `<path d="M${a} ${b}h26v42h-26z" fill="#ffd77a"/><path d="M${a + 13} ${b}v42M${a} ${b + 21}h26" stroke="#8c6a3a" stroke-width="2"/>`).join('');
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M20 -186h304V0H20z" fill="#cdbfb0"/>${win}<path d="M155 -86h36V0h-36z" fill="#7a1626"/><path d="M-4 -186L90 -250H254L348 -186z" fill="#5a3a3c"/><path d="M284 -270h26v50h-26z" fill="#8a4a3f"/><path d="M-16 -98L14 -122H330L360 -98z" fill="#6d474a"/>${cols}<path d="M-12 0h368v14H-12z" fill="#8f7a6a"/><path d="M0 -36h62M280 -36h62M74 -36h50M218 -36h50" stroke="#f4ead6" stroke-width="5"/></g>`;
  }

  function arch(x, y) {
    const r = rng(77), c = ['#fffdf6', '#f3a9a0', '#f7cfa2', '#5e8a5a', '#3f6b48'];
    let f = '';
    for (let i = 0; i < 74; i++) {
      const a = Math.PI + (i / 73) * Math.PI, d = 104 + (r() - 0.5) * 24;
      f += `<circle cx="${N(Math.cos(a) * d)}" cy="${N(-150 + Math.sin(a) * d)}" r="${N(7 + r() * 9)}" fill="${c[Math.floor(r() * 5)]}"/>`;
    }
    return `<g transform="translate(${x} ${y})"><path d="M-104 0V-150A104 104 0 0 1 104 -150V0" fill="none" stroke="#d9c7a8" stroke-width="10"/>${f}</g>`;
  }

  const post = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="#ffd23f" stroke-width="11" stroke-linecap="round"><path d="M0 0V-110M-84 -250V-110H84V-250"/><path d="M-84 -250l20 8M84 -250l20 8" stroke="#7a1626" stroke-width="7"/></g>`;

  function floodlight(x, y, s) {
    let l = '';
    for (let i = 0; i < 12; i++) l += `<circle cx="${(i % 4) * 26 - 39}" cy="${Math.floor(i / 4) * 24 - 24}" r="9.5" fill="#fffbe0"/>`;
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0V-430" stroke="#5c6166" stroke-width="11"/><g transform="translate(0 -440)"><circle r="120" fill="#fff6c9" opacity=".28"/><path d="M-58 -42H58V42H-58z" fill="#42484d"/>${l}</g></g>`;
  }

  function stands(x, y) {
    let s = '';
    const r = rng(5), c = ['#7a1626', '#f3b53c', '#fffdf6', '#2f6b3c', '#c9764b'];
    for (let i = 0; i < 5; i++) {
      s += `<path d="M${i * 26} ${-i * 30 - 30}h${300 - i * 26}v30h-${300 - i * 26}z" fill="${i % 2 ? '#b9c0c4' : '#d6dbdd'}"/>`;
      for (let j = i * 26 + 14; j < 290; j += 21) if (r() > 0.22) s += `<circle cx="${j}" cy="${-i * 30 - 38}" r="8" fill="${c[Math.floor(r() * 5)]}"/>`;
    }
    return `<g transform="translate(${x} ${y})">${s}</g>`;
  }

  function city() {
    const r = rng(31);
    let s = '';
    for (let x = -30; x < 1640;) {
      const w = 62 + r() * 62, h = 150 + r() * 250 + (Math.abs(x - 800) > 420 ? 90 : 0), y = 720 - h, tone = r() > 0.5 ? '#7fa8b8' : '#6c93a8';
      s += `<path d="M${N(x)} ${N(y)}h${N(w)}V760H${N(x)}z" fill="${tone}"/>`;
      if (r() > 0.6) s += `<path d="M${N(x + w / 2)} ${N(y - 52)}l${N(w * 0.3)} 52h${N(-w * 0.6)}z" fill="${tone}"/>`;
      let win = '';
      for (let a = x + 11; a < x + w - 12; a += 17) for (let b = y + 16; b < 690; b += 25) if (r() > 0.25) win += `M${N(a)} ${N(b)}h8v13h-8z`;
      s += `<path d="${win}" fill="#e8f5f4" opacity=".6"/>`;
      x += w + r() * 12;
    }
    return s;
  }

  let stars = '';
  const rs = rng(9);
  for (let i = 0; i < 70; i++) stars += circle(rs() * 1600, rs() * 420, 0.8 + rs() * 1.8);

  // market produce, and a front yard set up for a party
  function crates(x, y) {
    const r = rng(19);
    let s = '';
    [['#c9473a', '#e0705c'], ['#f3b53c', '#ffd77a'], ['#4f8f4a', '#7db56d']].forEach(([a, b], i) => {
      for (let j = 0; j < 14; j++) s += `<circle cx="${N(i * 92 + 12 + (j % 7) * 11 + r() * 4)}" cy="${j < 7 ? -46 : -54}" r="9" fill="${j % 3 ? a : b}"/>`;
      s += `<path d="M${i * 92} -44h84V0h-84z" fill="#b07a42"/><path d="M${i * 92} -30h84M${i * 92} -14h84" stroke="#7d522a" stroke-width="3"/>`;
    });
    return `<g transform="translate(${x} ${y})">${s}</g>`;
  }
  function balloons(x, y) {
    const c = ['#7a1626', '#f3b53c', '#fffdf6', '#2f6b3c', '#c9764b'];
    let s = '';
    [[-46, -210], [0, -246], [44, -204], [-20, -170], [24, -160]].forEach(([a, b], i) => { s += `<path d="M0 0Q${a / 3} ${b / 2} ${a} ${b + 34}" fill="none" stroke="#6b5a45" stroke-width="2"/><ellipse cx="${a}" cy="${b}" rx="27" ry="34" fill="${c[i]}"/><ellipse cx="${a - 9}" cy="${b - 12}" rx="6" ry="10" fill="#fff" opacity=".45"/>`; });
    return `<g transform="translate(${x} ${y})">${s}</g>`;
  }
  let fence = '';
  for (let x = -10; x < 1610; x += 30) fence += `M${x} 806v-50l9-11 9 11v50z`;

  draw.land = (el) => { el.innerHTML = `
    <g class="sc wedding"><path d="${stars}" fill="#fff" opacity=".85"/><circle cx="1392" cy="138" r="78" fill="#fff3cf" opacity=".12"/><circle cx="1392" cy="138" r="46" fill="#fff3cf"/></g>
    <g class="sc festival office market yard"><g class="drift">${cloud(90, 120, 1.15)}${cloud(1330, 80, 1.35)}</g></g>
    <g class="sc school"><circle cx="1400" cy="300" r="64" fill="#fff4c4"/></g>
    <g class="sc office">${city()}</g>
    ${trees(12, 650, 40, 74, '--t1', '--t1l')}
    <g class="sc festival">${wheel()}${booth(640, 668, 0.8, '#2f6b3c')}${booth(748, 668, 0.8, '#c9764b')}${booth(856, 668, 0.8, '#7a1626')}</g>
    <g class="sc market">${[420, 528, 636, 744, 852, 960].map((x, i) => booth(x, 672, 0.8, ['#2f6b3c', '#c9764b', '#7a1626'][i % 3])).join('')}</g>
    <g class="sc yard">${house(600, 696, 0.6)}${house(980, 700, 0.5)}</g>
    <g class="sc wedding">${house(680, 700, 0.62)}</g>
    <g class="sc school">${post(800, 716, 0.72)}</g>
    ${trees(41, 742, 22, 46, '--t2', '--t2l')}
    <path d="M0 738C300 716 520 748 800 738S1320 722 1600 742V900H0z" fill="var(--g1)"/>
    <path d="M0 800C340 780 620 812 900 800S1400 790 1600 806V900H0z" fill="var(--g2)"/>
    <g class="sc festival">${booth(1348, 806, 1.75, '#7a1626')}</g>
    <g class="sc wedding">${house(1306, 792, 0.86)}${arch(170, 806)}</g>
    <g class="sc market">${booth(20, 806, 1.75, '#2f6b3c')}${crates(262, 822)}${booth(1348, 806, 1.75, '#c9764b')}</g>
    <g class="sc yard"><path d="${fence}M-10 766h1620v8H-10zM-10 788h1620v8H-10z" fill="#fffdf6"/>${house(20, 792, 0.8)}${balloons(372, 806)}${balloons(1380, 806)}</g>
    <g class="sc school">${floodlight(96, 800, 1)}${post(214, 802, 1)}${stands(1330, 806)}</g>`; };

  // bunting, bulbs and pennants along the front of the tent
  const sag = (x) => 16 + 62 * (1 - Math.pow(((x % 360) / 360) * 2 - 1, 2));
  const cord = [0, 360, 720].map((s) => `M${s} 16Q${s + 180} 140 ${s + 360} 16`).join('');
  const out = { festival: '', wedding: '', school: '', office: '' };
  for (let x = 12; x < 1080; x += 36) {
    const y = sag(x + 14), i = Math.round(x / 36);
    out.festival += `<path d="M${x} ${N(y)}h28l-14 36z" fill="${['#7a1626', '#fffdf6', '#f3b53c', '#2f6b3c'][i % 4]}"/>`;
    out.school += `<path d="M${x} ${N(y)}h28v27l-14 10-14-10z" fill="${['#7a1626', '#fffdf6'][i % 2]}"/>`;
    out.wedding += `<circle cx="${x + 14}" cy="${N(y + 10)}" r="20" fill="#ffd77a" opacity=".24"/><circle cx="${x + 14}" cy="${N(y + 10)}" r="6.5" fill="#fff3c8"/>`;
    if (i % 2) out.office += `<circle cx="${x + 14}" cy="${N(y + 18)}" r="17" fill="${['#f3b53c', '#fffdf6', '#7a1626'][Math.floor(i / 2) % 3]}"/><path d="M${x - 1} ${N(y + 18)}h30M${x + 2} ${N(y + 10)}h24M${x + 2} ${N(y + 26)}h24" stroke="#4a2a22" stroke-width="1.5" opacity=".28"/>`;
  }
  const also = { festival: ' market', office: ' yard' };
  draw.bunting = (el) => { el.innerHTML = `<path d="${cord}" fill="none" stroke="#6b5a45" stroke-width="2"/>` +
    Object.entries(out).map(([k, v]) => `<g class="sc ${k}${also[k] || ''}">${v}</g>`).join(''); };

  // tablecloth: folds that widen towards a wavy hem
  let hem = 'M0 0H1000L1008 226', folds = '';
  for (let i = 0; i < 14; i++) hem += `q-18 ${i % 2 ? -14 : 14} -36 0t-36.6 0`;
  const rf = rng(63);
  for (let x = 24; x < 990; x += 46 + rf() * 40) {
    const w = 10 + rf() * 16, t = rf() * 60;
    folds += `<path d="M${N(x)} ${N(t)}L${N(x - w)} 236H${N(x + 3)}z" fill="#6b3a3a" opacity=".1"/><path d="M${N(x)} ${N(t)}L${N(x + 3)} 236H${N(x + w * 0.9)}z" fill="#fff" opacity=".8"/>`;
  }
  const cloth = `<defs><clipPath id="hem"><path d="${hem}L-14 226z"/></clipPath><linearGradient id="cl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9ddd0"/><stop offset=".12" stop-color="#fbf5ea"/><stop offset="1" stop-color="#f1e7da"/></linearGradient></defs><g clip-path="url(#hem)"><path d="M-20 0H1020V250H-20z" fill="url(#cl)"/>${folds}</g>`;
  draw.cloth = (el) => { el.innerHTML = cloth; };

  // popcorn in flat shapes, for places too small for the real sprites
  function heap(x, y, w, h, size, seed) {
    const r = rng(seed);
    let s = '';
    for (let i = 0; i < (w * h) / (size * size) * 2.6; i++) {
      const u = r() * 2 - 1, v = r() * (1 - u * u);
      s += `<circle cx="${N(x + u * w / 2)}" cy="${N(y - v * h)}" r="${N(size * (0.6 + r() * 0.5))}" fill="${['#fff4d4', '#fffaf0', '#f7d58a', '#f1c062'][Math.floor(r() * 4)]}"/>`;
    }
    return s;
  }
  function sack(x, y, w, h, seed) {
    const r = rng(seed);
    let s = '';
    for (let i = 0; i < (w * h) / 34; i++) s += `<circle cx="${N(x + 6 + r() * (w - 12))}" cy="${N(y - 5 - r() * (h - 16))}" r="${N(3.6 + r() * 2)}" fill="${['#fff4d4', '#fffaf0', '#f7d58a', '#eab95c'][Math.floor(r() * 4)]}"/>`;
    return `<path d="M${x} ${y - 4}V${y - h + 14}q0 -10 ${w / 2 - 7} -14h14q${w / 2 - 7} 4 ${w / 2 - 7} 14V${y - 4}q0 4 -6 4H${x + 6}q-6 0 -6 -4z" fill="#e9b964" stroke="#a3703a" stroke-width="1.5"/>${s}<path d="M${x + w / 2 - 14} ${y - h - 18}l5 16h18l5 -16 -7 5 -7 -5 -7 5z" fill="#fff" opacity=".8"/><path d="M${x + w / 2 - 11} ${y - h - 4}h22v6h-22z" fill="#7a1626"/>`;
  }

  draw.minitent = (el) => {
    let hem = '', gold = '';
    for (let i = 0; i < 15; i++) { hem += `M${30 + i * 38.7} 208h38.7a19.3 17 0 0 1 -38.7 0`; gold += `M${30 + i * 38.7} 213h38.7a19.3 17 0 0 1 -38.7 0`; }
    el.innerHTML = `<path d="M70 200H570V400H70z" fill="#3a1814" opacity=".3"/>
      <path d="M64 170h11V506H64zM565 170h11V506h-11z" fill="#d9dee0"/><path d="M56 502h27v7H56zM557 502h27v7h-27z" fill="#5d6468"/>
      <path d="M320 6C250 60 120 120 30 160H610C520 120 390 60 320 6z" fill="#fffdf6"/><path d="M320 6C250 60 120 120 30 160H165z" fill="#7d8fa6" opacity=".34"/><path d="M320 6L490 160H610C520 120 390 60 320 6z" fill="#7d8fa6" opacity=".2"/>
      <path d="${gold}" fill="#f3b53c"/><path d="M30 158H610V209H30z${hem}" fill="#7a1626"/>
      <image href="/southern-porch-preview/img/logo.webp" x="272" y="66" width="96" height="96"/>
      <path d="M128 372v30M252 372v30M128 384h124" stroke="#3f4548" stroke-width="7"/>
      <path d="M112 312v46c0 12 34 18 78 18s78 -6 78 -18v-46z" fill="#aeb7ba"/><path d="M130 316v52M146 318v55" stroke="#f3f6f6" stroke-width="9" opacity=".8"/><path d="M250 316v52" stroke="#7d868a" stroke-width="12" opacity=".5"/>
      <ellipse cx="190" cy="312" rx="78" ry="14" fill="#e6eaeb"/><ellipse class="mouth" cx="190" cy="313" rx="70" ry="10" fill="#4a3320"/>${heap(190, 314, 134, 24, 8, 5)}
      ${sack(330, 400, 50, 72, 31)}${sack(406, 400, 56, 98, 57)}${sack(488, 400, 60, 126, 83)}
      <svg x="86" y="396" width="470" height="112" viewBox="-10 0 1020 250" preserveAspectRatio="none">${cloth}</svg>
      <text x="320" y="462" text-anchor="middle" font-family="Holtwood One SC, serif" font-size="30" fill="#7a1626">Kettle corn</text>`;
  };
  draw.topcorn = (el) => {
    const r = rng(8);
    let s = '';
    for (let i = 0; i < 90; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * 40; s += `<circle cx="${N(Math.cos(a) * d)}" cy="${N(Math.sin(a) * d)}" r="${N(5 + r() * 4)}" fill="${['#fff4d4', '#fffaf0', '#f7d58a', '#f1c062'][i % 4]}"/>`; }
    el.innerHTML = s;
  };

  draw.crate = (el) => {
    let f = '';
    for (const [x, y, k] of [[44, 48, 1], [112, 32, 1.15], [154, 80, 0.85], [82, 92, 0.95]]) {
      let p = '';
      for (let i = 0; i < 14; i++) p += `<ellipse cx="0" cy="-22" rx="6.5" ry="14" fill="${i % 2 ? '#f3b53c' : '#ffcf5a'}" transform="rotate(${(i * 360) / 14})"/>`;
      f += `<g transform="translate(${x} ${y}) scale(${k})">${p}<circle r="13.5" fill="#4a2716"/><circle r="8" fill="#6b3b20"/></g>`;
    }
    el.innerHTML = `<path d="M62 130C60 90 52 70 44 52M98 130C100 80 106 56 112 34M128 132C134 100 146 90 154 82" stroke="#3f6b38" stroke-width="6" fill="none"/>${f}<g fill="#c9935a" stroke="#7d522a" stroke-width="2.5"><path d="M18 128H172V158H18zM18 164H172V194H18zM18 200H172V230H18z"/></g><path d="M18 126h16v106H18zM156 126h16v106h-16z" fill="#b07a42" stroke="#7d522a" stroke-width="2.5"/>`;
  };

  draw.lights = (el) => {
    el.querySelector('svg').innerHTML = '<path d="' + [0, 270, 540, 810].map((x) => `M${x} 4Q${x + 135} 92 ${x + 270} 4`).join('') + '" fill="none" stroke="#5c6a92" stroke-width="2" vector-effect="non-scaling-stroke"/>';
    for (let i = 1; i < 32; i++) {
      const t = ((i / 32) * 4) % 1, b = document.createElement('i');
      b.style.cssText = `left:${(i / 32) * 100}%;top:${4 + 176 * t * (1 - t)}px`;
      el.append(b);
    }
  };

  /* The bend in the river. Colours come from the chapter's mood in site.css. */
  draw.river = (el) => {
    const r = rng(23);
    let far = '', near = '', leaves = '', glints = '', sky = '';
    for (let x = -20; x < 940;) { const s = 26 + r() * 26; far += circle(x, 560 - s * 0.5, s); x += s * 1.1; }
    for (const [x0, n, dir] of [[-30, 9, 1], [930, 7, -1]]) for (let i = 0; i < n; i++) {
      const x = x0 + dir * i * 34, s = 96 - i * 7;
      near += circle(x, 520 - (n - i) * 26 + r() * 30, s);
      leaves += circle(x - 18, 500 - (n - i) * 26 + r() * 30, s * 0.5);
    }
    for (let i = 0; i < 34; i++) { const y = 590 + r() * 400, spread = (y - 560) * 0.9, x = 330 - (y - 560) * 0.35 + (r() - 0.5) * spread; glints += `M${N(x)} ${N(y)}h${N(14 + r() * (y - 540) * 0.16)}`; }
    for (let i = 0; i < 60; i++) sky += circle(r() * 900, r() * 400, 0.8 + r() * 1.7);
    const pouch = (x, c) => `<g transform="translate(${x} 905)"><path d="M-17 0c-10-20 2-30 10-34h14c8 4 20 14 10 34z" fill="${c}"/><path d="M-9 -34l-4-11h26l-4 11z" fill="${c}"/><path d="M-9 -35h18" stroke="#7a1626" stroke-width="4"/></g>`;
    el.innerHTML = `<defs><linearGradient id="rsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--k1)"/><stop offset="1" style="stop-color:var(--k2)"/></linearGradient><linearGradient id="rwater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--k2)"/><stop offset="1" style="stop-color:var(--k1)"/></linearGradient><radialGradient id="glow"><stop offset="0" stop-color="#ffb14a" stop-opacity=".75"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient></defs>
      <path d="M0 0H900V620H0z" fill="url(#rsky)"/><path class="stars" d="${sky}" fill="#fff"/><circle class="orb" cx="560" cy="230" r="44"/>
      <path d="M-10 500C120 430 240 470 360 500S620 430 910 490V600H-10z" fill="var(--f1)"/><path d="${far}M-20 528H920V620H-20z" fill="var(--f2)"/>
      <path d="M0 580H900V1000H0z" fill="var(--f3)"/>
      <path d="M420 580C520 582 520 600 440 632S180 720 60 820 -20 1000 -20 1000H470C470 900 520 790 600 700S640 590 560 580z" fill="url(#rwater)"/><path d="${glints}" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".28"/>
      <path d="M12 380h34V700H12zM850 380h36V680h-36z" fill="var(--trunk)"/><path d="${near}" fill="var(--l1)"/><path d="${leaves}" fill="var(--l2)"/>
      <path d="M380 1000C420 880 560 800 910 790V1000z" fill="var(--b1)"/>
      <circle class="glow" cx="690" cy="860" r="230" fill="url(#glow)"/>
      <path d="M690 640L590 890M690 640L790 890M690 640L700 880" stroke="#3b2618" stroke-width="10" stroke-linecap="round"/><path d="M690 650V742" stroke="#1d1a1a" stroke-width="5" stroke-dasharray="9 5"/>
      <g class="flame"><path d="M640 890c-8-40 22-44 18-84 28 26 26 40 34 56 4-16 2-28 14-40 6 26 34 34 22 68z" fill="#f08a24"/><path d="M660 890c-4-22 12-26 12-46 16 16 14 24 20 32 4-8 4-12 10-18 4 14 14 18 8 32z" fill="#ffd77a"/></g>
      <path d="M622 892l130-14M628 876l120 20" stroke="#4a2f1d" stroke-width="15" stroke-linecap="round"/>
      <path d="M628 748c0 74 20 92 62 92s62-18 62-92z" fill="#26221f"/><path d="M640 760c2 44 12 62 26 70" stroke="#5a534d" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M630 752C630 690 750 690 750 752" fill="none" stroke="#26221f" stroke-width="6"/>
      <ellipse cx="690" cy="748" rx="66" ry="13" fill="#3a3430"/><ellipse class="mouth" cx="690" cy="749" rx="56" ry="9" fill="#120e0c"/>
      <path d="M470 906h110a16 16 0 0 1 0 34H470a17 17 0 0 1 0-34z" fill="#5c3b25"/><ellipse cx="470" cy="923" rx="10" ry="17" fill="#8a6040"/><g class="pouches">${pouch(508, '#e8dcc0')}${pouch(550, '#cdb68c')}</g>`;
  };

  for (const el of document.querySelectorAll('[data-draw]')) draw[el.dataset.draw](el);
})();

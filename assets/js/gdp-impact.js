/* GDP impact tool: brick wall. Relies on script.js for theme toggle, nav and background. */
(function () {
  const $ = (id) => document.getElementById(id);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const st = { mode: 'annual', gdp: 0, pt: 1 };

  /* ── regional averages (annual, local currency) ───────────────────── */
  const parse = (s) => Object.fromEntries(s.split(',').map((p) => { const [n, v] = p.split('|'); return [n, +v]; }));
  const wk = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v * 52)]));
  const REG = {
    AUD: { src: 'Average full-time adult ordinary-time earnings by state, ABS, May 2026 (weekly × 52).', def: 'Queensland',
      d: wk({ 'Australia (national)': 2083.7, 'New South Wales': 2108.8, 'Victoria': 2041.1, 'Queensland': 2039.7, 'South Australia': 1970.2, 'Western Australia': 2227.4, 'Tasmania': 1846.3, 'Northern Territory': 1984.1, 'Australian Capital Territory': 2290.2 }) },
    USD: { src: 'Per capita personal income by state, US Bureau of Economic Analysis, 2025.', def: 'United States (national)',
      d: parse('United States (national)|76393,Alabama|59677,Alaska|80175,Arizona|68283,Arkansas|61752,California|91116,Colorado|86181,Connecticut|98879,Delaware|71357,District of Columbia|116121,Florida|76440,Georgia|65382,Hawaii|76592,Idaho|64846,Illinois|77772,Indiana|66292,Iowa|68326,Kansas|69510,Kentucky|60673,Louisiana|63940,Maine|71662,Maryland|81834,Massachusetts|97456,Michigan|66556,Minnesota|78538,Mississippi|54531,Missouri|67587,Montana|72340,Nebraska|75858,Nevada|73156,New Hampshire|86959,New Jersey|88223,New Mexico|61645,New York|88847,North Carolina|68511,North Dakota|75157,Ohio|67291,Oklahoma|66660,Oregon|73678,Pennsylvania|74231,Rhode Island|73992,South Carolina|63179,South Dakota|79297,Tennessee|69131,Texas|72364,Utah|69991,Vermont|74580,Virginia|80291,Washington|89396,West Virginia|57932,Wisconsin|70570,Wyoming|89806') },
    GBP: { src: 'Median annual pay, all employees by region, ONS Annual Survey of Hours and Earnings, 2025.', def: 'United Kingdom (national)',
      d: parse('United Kingdom (national)|32890,North East|29584,North West|31330,Yorkshire and The Humber|30682,East Midlands|30690,West Midlands|31345,East of England|34104,London|39778,South East|35215,South West|31432,Wales|30732,Scotland|33061,Northern Ireland|31252') },
    INR: { src: 'Per capita net state domestic product (current prices), 2023-24, RBI Handbook of Statistics. This is output per person, not take-home pay.', def: 'India (national)',
      d: parse('India (national)|188892,Andaman and Nicobar Islands|275758,Andhra Pradesh|237951,Arunachal Pradesh|220209,Assam|139783,Bihar|60180,Chandigarh|430119,Chhattisgarh|148922,Delhi|459408,Goa|585953,Gujarat|297722,Haryana|319363,Himachal Pradesh|234782,Jammu and Kashmir|139880,Jharkhand|105274,Karnataka|339813,Kerala|279751,Madhya Pradesh|139713,Maharashtra|278681,Manipur|128925,Meghalaya|136948,Mizoram|235823,Nagaland|158730,Odisha|165068,Puducherry|267124,Punjab|195031,Rajasthan|166647,Sikkim|587743,Tamil Nadu|315220,Telangana|346457,Tripura|176943,Uttar Pradesh|93422,Uttarakhand|246178,West Bengal|149515') },
  };
  const LOCALE = { AUD: 'en-AU', USD: 'en-US', GBP: 'en-GB', INR: 'en-IN', EUR: 'en-IE' };

  /* ── money ── */
  const hoursPerYear = () => (parseFloat($('hours').value) || 38) * 52;
  const annual = () => { const v = parseFloat($('income').value) || 0; return st.mode === 'annual' ? v : v * hoursPerYear(); };
  const cur = () => $('cur').value;
  const fmt = (n, dec) => { try { return new Intl.NumberFormat(LOCALE[cur()], { style: 'currency', currency: cur(), maximumFractionDigits: dec || 0 }).format(n); } catch (e) { return String(Math.round(n)); } };
  const short = (n) => { try { return new Intl.NumberFormat(LOCALE[cur()], { style: 'currency', currency: cur(), notation: 'compact', maximumFractionDigits: 1 }).format(n); } catch (e) { return fmt(n); } };
  const sgn = (n, dec) => (n > 0.005 ? '+' : n < -0.005 ? '−' : '') + fmt(Math.abs(n), dec);
  const delta = () => st.gdp / 100 * st.pt;
  const avg = () => { const r = REG[cur()]; return r ? r.d[$('region').value] : null; };

  /* ── canvas ── */
  const cv = $('cv'), ctx = cv.getContext('2d');
  const COLS = 8;
  let W, H, dpr, padL, ww, bw, bh, bBot, cap, col = {};
  const sh = { inc: 0, base: 0, unit: 1, avg: 0 };

  function readColors() {
    const s = getComputedStyle(document.body), g = (k) => s.getPropertyValue(k).trim();
    col = { base: g('--ink-faint'), gain: g('--gain'), loss: g('--loss'), accent: g('--accent-bg'), accentTx: g('--accent'), dim: g('--ink-dim'), ink: g('--ink'), line: g('--line-strong'), mono: g('--mono') || 'monospace' };
  }
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = cv.getBoundingClientRect(); W = r.width; H = r.height;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    padL = 18; ww = Math.max(150, Math.min(W - padL - 128, 300)); bw = ww / COLS; bh = bw * 0.42;
    bBot = H - 22; cap = Math.max(6, Math.floor((H - 22 - 40) / bh));
  }
  const NICE = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  function niceCeil(x) { const e = Math.pow(10, Math.floor(Math.log10(x))); for (const m of NICE) if (m * e >= x) return m * e; return 10 * e; }
  const unitTarget = () => {
    const a = annual(), top = Math.max(a, a * (1 + delta()), avg() || 0) * 1.06;
    return niceCeil(Math.max(top, 1) / (COLS * cap));
  };

  function brick(x, y, w, h, color, alpha) {
    ctx.globalAlpha = alpha == null ? 1 : alpha; ctx.fillStyle = color;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, 1.5); else ctx.rect(x, y, w, h);
    ctx.fill(); ctx.globalAlpha = 1;
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    const u = sh.unit, nb = sh.base / u, nc = sh.inc / u, top = Math.max(nb, nc), m = Math.min(nb, nc);
    const courses = Math.ceil(top / COLS);
    for (let c = 0; c < courses; c++) {
      const y = bBot - (c + 1) * bh, odd = c % 2 === 1;
      const spans = odd ? [[0, .5]].concat(Array.from({ length: COLS - 1 }, (_, k) => [k + .5, k + 1.5]), [[COLS - .5, COLS]]) : Array.from({ length: COLS }, (_, k) => [k, k + 1]);
      for (const [s, e] of spans) {
        const u0 = c * COLS + s, u1 = c * COLS + e, x0 = padL + s * bw + 1, wFull = (e - s) * bw - 2;
        const part = (a, b) => { const lo = Math.max(a, u0), hi = Math.min(b, u1); return hi > lo ? [x0 + (lo - u0) / (u1 - u0) * wFull, (hi - lo) / (u1 - u0) * wFull] : null; };
        let p = part(0, m); if (p) brick(p[0], y + 1, p[1], bh - 2, col.base);
        if (nc > nb && (p = part(nb, nc))) brick(p[0], y + 1, p[1], bh - 2, col.gain);
        if (nc < nb && (p = part(nc, nb))) { brick(p[0], y + 1, p[1], bh - 2, col.loss, .16); ctx.strokeStyle = col.loss; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.strokeRect(p[0] + .5, y + 1.5, p[1] - 1, bh - 3); ctx.setLineDash([]); }
      }
    }
    // ground
    ctx.strokeStyle = col.line; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(padL - 6, bBot + .75); ctx.lineTo(padL + ww + 6, bBot + .75); ctx.stroke();
    // labels on the right, nudged apart so they never overlap
    const yOf = (v) => bBot - (v / u / COLS) * bh, lx = padL + ww + 12, L = [];
    const d = sh.inc - sh.base, up = d > 0.5, down = d < -0.5;
    if (up || down) L.push({ y: yOf(Math.max(sh.inc, sh.base)), a: 'today', b: short(sh.base), c: col.dim, tick: false }, { y: yOf(sh.inc), a: up ? '▲ new' : '▼ new', b: short(sh.inc) + ' (' + (up ? '+' : '−') + Math.abs(d / (sh.base || 1) * 100).toFixed(1) + '%)', c: up ? col.gain : col.loss, tick: true, bold: true });
    else L.push({ y: yOf(sh.base), a: 'today', b: short(sh.base), c: col.ink, tick: true, bold: true });
    if (up || down) L[0].y = yOf(sh.base);
    const A = avg(); if (A) L.push({ y: yOf(A), a: 'avg ' + ($('region').value.replace(/ \(national\)/, '').slice(0, 14)), b: short(A), c: col.accentTx, avg: true, tick: true });
    if (A) { const ya = yOf(A); ctx.strokeStyle = col.accent; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(padL - 6, ya); ctx.lineTo(W - 6, ya); ctx.stroke(); ctx.setLineDash([]); }
    L.sort((p, q) => p.y - q.y); for (let i = 1; i < L.length; i++) if (L[i].y - L[i - 1].y < 28) L[i].y = L[i - 1].y + 28;
    ctx.textAlign = 'left';
    for (const l of L) {
      const ly = Math.max(14, Math.min(l.y, H - 30));
      ctx.font = '10.5px ' + col.mono; ctx.fillStyle = l.avg ? col.accentTx : col.dim; ctx.fillText(l.a, lx, ly - 2);
      ctx.font = (l.bold ? '600 ' : '') + '12px ' + col.mono; ctx.fillStyle = l.c; ctx.fillText(l.b, lx, ly + 11);
    }
  }

  function paint() {
    const dlt = sh.inc - sh.base, cls = dlt > 0.5 ? 'up' : dlt < -0.5 ? 'down' : '';
    $('newInc').textContent = fmt(sh.inc);
    [['dYear', dlt, 0], ['dMonth', dlt / 12, 0], ['dHour', dlt / hoursPerYear(), 2]].forEach(([id, v, dc]) => { $(id).textContent = sgn(v, dc); $(id).className = 'hero-stat-val ' + cls; });
    $('newInc').className = 'hero-stat-val ' + cls;
  }
  function loop() {
    readColors();
    const an = annual(), tInc = an * (1 + delta()), k = reduce ? 1 : 0.14;
    sh.inc += (tInc - sh.inc) * k; sh.base += (an - sh.base) * k;
    const ut = unitTarget(); sh.unit = reduce ? ut : Math.exp(Math.log(sh.unit) + (Math.log(ut) - Math.log(sh.unit)) * 0.12);
    if (Math.abs(tInc - sh.inc) < 0.5) sh.inc = tInc; if (Math.abs(an - sh.base) < 0.5) sh.base = an;
    paint(); draw(); requestAnimationFrame(loop);
  }

  /* ── notes ── */
  function notes() {
    const a = annual(), n = a * (1 + delta()), A = avg(), r = $('region').value;
    $('brickNote').textContent = '1 brick ≈ ' + fmt(unitTarget());
    $('cmp').textContent = A ? 'Your estimate is ' + (Math.abs(n / A - 1) < .005 ? 'about equal to' : Math.abs(n / A * 100 - 100).toFixed(0) + '% ' + (n > A ? 'above' : 'below')) + ' the ' + r.replace(' (national)', ' national') + ' average (' + fmt(A) + ').' : 'No regional average for this currency.';
    $('srcNote').textContent = REG[cur()] ? 'Average line: ' + REG[cur()].src : '';
  }
  function fillRegions() {
    const R = REG[cur()], f = $('regionField'); f.hidden = !R; if (!R) return;
    const sel = $('region'); sel.innerHTML = '';
    Object.keys(R.d).forEach((n) => { const o = document.createElement('option'); o.textContent = n; sel.appendChild(o); });
    sel.value = R.def;
  }

  /* ── controls ── */
  function fillRange(el) {
    const min = +el.min, max = +el.max, p = (v) => ((v - min) / (max - min)) * 100, mid = el.id === 'gdp' ? p(0) : p(100), c = p(+el.value);
    el.style.setProperty('--l', Math.min(mid, c) + '%'); el.style.setProperty('--r', Math.max(mid, c) + '%');
  }
  function setMode(m) {
    const an = annual(); st.mode = m;
    $('income').value = m === 'annual' ? Math.round(an) : Math.round(an / hoursPerYear() * 100) / 100;
    ['Annual', 'Hourly'].forEach((n) => { const on = (m === 'annual') === (n === 'Annual'); $('m' + n).classList.toggle('active', on); $('m' + n).setAttribute('aria-pressed', on); });
    $('incLab').textContent = m === 'annual' ? 'annual income' : 'hourly income'; notes();
  }
  $('mAnnual').onclick = () => setMode('annual'); $('mHourly').onclick = () => setMode('hourly');
  $('gdp').addEventListener('input', function () {
    st.gdp = parseFloat(this.value); const t = $('gdpVal');
    t.textContent = (st.gdp > 0 ? '+' : st.gdp < 0 ? '−' : '') + Math.abs(st.gdp).toFixed(1) + '%';
    t.className = 'gdp-big ' + (st.gdp > 0 ? 'up' : st.gdp < 0 ? 'down' : ''); fillRange(this); notes();
  });
  $('pt').addEventListener('input', function () { st.pt = this.value / 100; $('ptVal').textContent = this.value + '%'; fillRange(this); notes(); });
  ['income', 'hours', 'region'].forEach((id) => $(id).addEventListener('input', notes));
  $('cur').addEventListener('change', () => { fillRegions(); notes(); });
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { resize(); }, 120); });

  readColors(); fillRange($('gdp')); fillRange($('pt')); fillRegions(); resize(); notes();
  sh.inc = sh.base = annual(); sh.unit = unitTarget();
  requestAnimationFrame(loop);
})();

/* ==========================================================================
   Vishwa Vijaysheel — Portfolio
   ========================================================================== */

/* ── Theme toggle (persisted, shared across pages) ───────────────────── */
(function () {
  function syncToggles(dark) {
    document.querySelectorAll('.theme-checkbox').forEach(cb => { cb.checked = dark; });
  }
  const dark = localStorage.getItem('theme') === 'dark';
  if (dark) document.body.classList.add('dark');
  syncToggles(dark);
  document.addEventListener('change', (e) => {
    if (e.target && e.target.classList.contains('theme-checkbox')) {
      const isDark = e.target.checked;
      document.body.classList.toggle('dark', isDark);
      localStorage.setItem('theme', isDark ? 'dark' : 'light');
      syncToggles(isDark);
    }
  });
})();

/* ── Nav: active link, Projects dropdown, mobile menu ──────────────── */
(function () {
  const menu = document.querySelector('.nav-menu');
  if (!menu) return;
  const toggle = document.querySelector('.nav-toggle');
  const dd = menu.querySelector('.has-dropdown');
  const ddBtn = dd && dd.querySelector('.nav-dd-toggle');

  // Highlight the current page
  const slug = (href) => (href || '').split(/[?#]/)[0].split('/').pop().replace(/\.html$/, '') || 'index';
  const page = slug(location.pathname);
  menu.querySelectorAll('a').forEach(a => {
    if (slug(a.getAttribute('href')) !== page) return;
    const inDropdown = !!a.closest('.nav-dd');
    a.classList.add(inDropdown ? 'current' : 'active');
    if (inDropdown && ddBtn) ddBtn.classList.add('active');
  });

  function setDd(open) {
    if (!dd) return;
    dd.classList.toggle('open', open);
    ddBtn.setAttribute('aria-expanded', open);
  }
  function setMenu(open) {
    if (!toggle) return;
    menu.classList.toggle('open', open);
    toggle.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open);
    if (!open) setDd(false);
  }

  if (ddBtn) ddBtn.addEventListener('click', () => setDd(!dd.classList.contains('open')));
  if (toggle) toggle.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });

  document.addEventListener('click', (e) => {
    if (dd && !dd.contains(e.target)) setDd(false);
    if (!e.target.closest('nav')) setMenu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (dd && dd.classList.contains('open')) { setDd(false); ddBtn.focus(); }
    else if (menu.classList.contains('open')) { setMenu(false); toggle.focus(); }
  });

  // Resizing to desktop shouldn't leave the mobile menu stuck open
  window.matchMedia('(min-width: 781px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });
})();

/* ── Scroll-reveal (generic) ──────────────────────────────────────── */
(function () {
  const els = document.querySelectorAll('.timeline-item, .dash-card, .post-row, .post-featured');
  if (!els.length) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('visible');
      // clear the stagger delay afterwards so hover effects aren't delayed
      e.target.addEventListener('transitionend', () => { e.target.style.transitionDelay = ''; }, { once: true });
      io.unobserve(e.target);
    });
  }, { threshold: 0.12 });
  els.forEach((el, i) => { el.style.transitionDelay = (i % 6) * 0.05 + 's'; io.observe(el); });
})();

/* ── Hero terminal: types out a single SQL "self-query" once ─────────── */
(function () {
  const body = document.getElementById('terminalBody');
  if (!body) return;

  const script = [
    { type: 'line', prompt: '~', text: 'run --profile vishwa' },
    { type: 'out', text: 'connecting to career_history…' },
    { type: 'line', prompt: 'sql', kw: 'SELECT', rest: ' clarity' },
    { type: 'line', prompt: '', kw: 'FROM', rest: ' chaos' },
    { type: 'line', prompt: '', kw: 'WHERE', rest: ' signal > noise' },
    { type: 'line', prompt: '', kw: 'ORDER BY', rest: ' impact DESC;' },
    { type: 'out', text: '5 rows in 0.09s — see below ↓' },
  ];

  let cursorHost;

  function typeText(el, text, speed, done) {
    let i = 0;
    (function step() {
      el.textContent = text.slice(0, i);
      i++;
      if (i <= text.length) {
        setTimeout(step, speed);
      } else if (done) done();
    })();
  }

  function runScript(idx) {
    if (idx >= script.length) {
      if (cursorHost) {
        const c = document.createElement('span');
        c.className = 'cursor';
        cursorHost.appendChild(c);
      }
      return;
    }
    const item = script[idx];
    const row = document.createElement('div');

    if (item.type === 'out') {
      row.className = 'terminal-out';
      body.appendChild(row);
      typeText(row, item.text, 14, () => setTimeout(() => runScript(idx + 1), 220));
      return;
    }

    row.className = 'terminal-line';
    const promptEl = document.createElement('span');
    promptEl.className = 'prompt';
    promptEl.textContent = item.prompt || ' ';
    const codeEl = document.createElement('span');
    row.appendChild(promptEl);
    row.appendChild(codeEl);
    body.appendChild(row);
    cursorHost = row;

    if (item.kw) {
      const kwSpan = document.createElement('span');
      kwSpan.className = 'code-kw';
      codeEl.appendChild(kwSpan);
      const restSpan = document.createElement('span');
      restSpan.className = 'code-str';
      codeEl.appendChild(restSpan);
      typeText(kwSpan, item.kw, 26, () => {
        typeText(restSpan, item.rest, 20, () => setTimeout(() => runScript(idx + 1), 160));
      });
    } else {
      typeText(codeEl, item.text || '', 20, () => setTimeout(() => runScript(idx + 1), 160));
    }
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) { runScript(0); io.disconnect(); }
    });
  }, { threshold: 0.3 });
  io.observe(body);
})();

/* ── Hero role cycler ──────────────────────────────────────────────── */
(function () {
  const roles = document.querySelectorAll('.hero-role');
  if (!roles.length) return;
  let idx = 0;
  setInterval(() => {
    roles[idx].classList.remove('active');
    idx = (idx + 1) % roles.length;
    roles[idx].classList.add('active');
  }, 2400);
})();

/* ── Skills matrix ─────────────────────────────────────────────────── */
const SKILLS = [
  { name: 'SQL', pct: 92, cat: 'lang' },
  { name: 'Python', pct: 78, cat: 'lang' },
  { name: 'DAX', pct: 88, cat: 'lang' },
  { name: 'M Query', pct: 82, cat: 'lang' },
  { name: 'R', pct: 75, cat: 'lang' },
  { name: 'Power BI', pct: 95, cat: 'viz' },
  { name: 'Tableau', pct: 80, cat: 'viz' },
  { name: 'Excel', pct: 93, cat: 'viz' },
  { name: 'R Shiny', pct: 70, cat: 'viz' },
  { name: 'MS Fabric', pct: 85, cat: 'platform' },
  { name: 'SharePoint', pct: 80, cat: 'platform' },
  { name: 'SAP Ariba', pct: 72, cat: 'platform' },
  { name: 'Azure', pct: 68, cat: 'platform' },
  { name: 'Data Modelling', pct: 90, cat: 'method' },
  { name: 'ETL Pipelines', pct: 85, cat: 'method' },
  { name: 'Statistical Analysis', pct: 78, cat: 'method' },
  { name: 'Process Automation', pct: 82, cat: 'method' },
];

const SKILL_CATEGORY_LABELS = { lang: 'Languages', viz: 'Visualisation', platform: 'Platforms', method: 'Methods' };
const SKILL_CATEGORY_ORDER = ['lang', 'viz', 'platform', 'method'];

/* Interactive skills: pick a category, then hover / focus / tap a skill to reveal its level */
function renderSkills() {
  const root = document.getElementById('skillList');
  if (!root) return;

  root.innerHTML = `
    <div class="skills-cats" role="tablist" aria-label="Skill categories">
      ${SKILL_CATEGORY_ORDER.map(cat => `
        <button type="button" class="skills-cat" role="tab" aria-selected="false" data-cat="${cat}">
          <span class="skills-cat-name">${SKILL_CATEGORY_LABELS[cat]}</span>
          <span class="skills-cat-count mono">${String(SKILLS.filter(s => s.cat === cat).length).padStart(2, '0')}</span>
        </button>`).join('')}
    </div>
    <div class="skills-stage" role="tabpanel" aria-live="polite">
      <p class="skills-hint mono"><span class="skills-hint-arrow"></span> select a category</p>
    </div>`;

  const cats = root.querySelectorAll('.skills-cat');
  const stage = root.querySelector('.skills-stage');

  function show(cat) {
    cats.forEach(c => {
      const on = c.dataset.cat === cat;
      c.classList.toggle('active', on);
      c.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    const items = SKILLS.filter(s => s.cat === cat);
    const avg = Math.round(items.reduce((n, s) => n + s.pct, 0) / items.length);
    stage.innerHTML = `
      <div class="skills-chips">
        ${items.map((s, i) => `
          <button type="button" class="skill-chip" style="--pct:${s.pct}%; --i:${i}" aria-pressed="false">
            <span class="skill-chip-fill"></span>
            <span class="skill-chip-name">${s.name}</span>
            <span class="skill-chip-pct mono">${s.pct}%</span>
          </button>`).join('')}
      </div>
      <p class="skills-avg mono">avg ${avg}% across ${items.length} skills</p>`;
    stage.querySelectorAll('.skill-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const on = !chip.classList.contains('on');
        chip.classList.toggle('on', on);
        chip.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    });
  }

  cats.forEach((c, i) => {
    c.addEventListener('click', () => show(c.dataset.cat));
    c.addEventListener('keydown', e => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const n = cats[(i + d + cats.length) % cats.length];
      n.focus(); show(n.dataset.cat);
    });
  });
}
renderSkills();

/* ── History toggle (Experience / Education) ─────────────────────── */
(function () {
  const tabs = document.querySelectorAll('.history-toggle-btn');
  const panels = document.querySelectorAll('.history-panel');
  if (!tabs.length) return;
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const target = tab.dataset.panel;
      panels.forEach(p => p.classList.toggle('active', p.id === 'panel-' + target));
    });
  });
})();

/* ── Dashboards filter ────────────────────────────────────────────── */
(function () {
  const cards = document.querySelectorAll('.dash-card');
  const btns = document.querySelectorAll('.filter-btn');
  if (!btns.length) return;
  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      btns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.dataset.filter;
      cards.forEach(card => {
        const match = filter === 'all' || card.dataset.category === filter;
        card.style.display = match ? '' : 'none';
      });
    });
  });
})();

/* ── Floating data background ─────────────────────────────────────── */
(function () {
  const canvas = document.getElementById('bgCanvas');
  if (!canvas) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { canvas.remove(); return; }
  const ctx = canvas.getContext('2d');

  const TOKENS = [
    '92%', '∑', 'μ', 'σ', '∅', '//', '{}', '[]',
    'SELECT', 'JOIN', 'WHERE', 'GROUP BY', 'AVG()', 'SUM()', 'COUNT()',
    '0', '1', 'null', 'true', 'Power BI', 'Fabric', 'SQL', 'DAX', 'KPI',
    '↑12%', '→', '≈', 'Δ', '∞', '2024', '2025', 'Q3', 'YTD',
    '3.14', '0.98', '1.0', 'n+1',
  ];
  const SIZES = [10, 12, 14, 16, 18];
  const rand = (n) => Math.random() * n;
  const token = () => TOKENS[rand(TOKENS.length) | 0];

  let W, H, frameMs, particles = [], last = 0, resizeTimer;

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
    frameMs = W < 780 ? 33 : 16;           // ~30fps on phones
  }

  function init() {
    resize();
    const count = W < 780 ? 24 : 45;
    particles = Array.from({ length: count }, (_, i) => ({
      text: token(), size: SIZES[i % SIZES.length],
      x: rand(W), y: rand(H),
      speed: 0.18 + rand(0.22), drift: (rand(1) - 0.5) * 0.18,
      opacity: 0.045 + rand(0.07),
      phase: rand(Math.PI * 2), freq: 0.0004 + rand(0.0004),
    })).sort((a, b) => a.size - b.size);   // grouped by size → fewer font changes
  }

  function draw(now) {
    requestAnimationFrame(draw);
    const dt = now - last;
    if (dt < frameMs - 2) return;
    last = now;
    const k = Math.min(dt, 64) / 16.67;    // keep speed constant at any frame rate

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = document.body.classList.contains('dark') ? '#ffc400' : '#b47f00';

    let size = 0;
    for (const p of particles) {
      p.y -= p.speed * k;
      p.x += (p.drift + Math.sin(now * p.freq * 16.7 + p.phase) * 0.12) * k;
      if (p.size !== size) {
        size = p.size;
        ctx.font = `500 ${size}px 'JetBrains Mono', ui-monospace, monospace`;
      }
      ctx.globalAlpha = p.opacity;
      ctx.fillText(p.text, p.x, p.y);
      if (p.y < -30) { p.text = token(); p.x = rand(W); p.y = H + 40; }
    }
  }

  // Mobile address bars fire resize on scroll; only react to real changes
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (window.innerWidth !== W || window.innerHeight > H) resize();
    }, 150);
  });

  init();
  requestAnimationFrame(draw);
})();

/* ── Live reader counter (article pages) ──────────────────────────── */
(function () {
  const el = document.getElementById('articleViewCount');
  if (!el) return;

  // One namespace for the whole site, one key per article (set via
  // data-article-key on <body>). Swap NAMESPACE for your own domain
  // if you want the counters isolated to your site only.
  const API = 'https://abacus.jasoncameron.dev';
  const NAMESPACE = 'vishwavijaysheel-portfolio';
  const KEY = document.body.dataset.articleKey;
  if (!KEY) return;

  const SESSION_FLAG = 'counted:' + KEY;

  function render(n) {
    if (typeof n !== 'number' || Number.isNaN(n)) return;
    el.textContent = n.toLocaleString();
  }

  // Only increment once per browser session per article; repeat views
  // in the same session just re-fetch the current value.
  const alreadyCounted = sessionStorage.getItem(SESSION_FLAG);
  const initialEndpoint = alreadyCounted
    ? `${API}/get/${NAMESPACE}/${KEY}`
    : `${API}/hit/${NAMESPACE}/${KEY}`;

  fetch(initialEndpoint)
    .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
    .then(data => {
      render(data.value);
      if (!alreadyCounted) sessionStorage.setItem(SESSION_FLAG, '1');

      // Stay live: subscribe to updates so the number moves in real
      // time as other people land on the page, without a refresh.
      try {
        const stream = new EventSource(`${API}/stream/${NAMESPACE}/${KEY}`);
        stream.onmessage = (e) => {
          try { render(JSON.parse(e.data).value); } catch (_) { /* ignore malformed frame */ }
        };
        stream.onerror = () => stream.close();
      } catch (_) { /* SSE unsupported — static count above still stands */ }
    })
    .catch(() => { el.textContent = '—'; });
})();

/* ── Newsletter form ───────────────────────────────────────────────
   Fully custom: live hint text as you type, then a real POST to our
   own Worker (see newsletter-worker/), which sends a custom email
   the moment someone subscribes. No third-party form or widget. ──── */
(function () {
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const DEFAULT_HINT = "We'll email you when something new goes up — nothing else.";

  // Your deployed Worker's URL (see newsletter-worker/worker.js).
  const SUBSCRIBE_ENDPOINT = 'https://newsletter-subscribe.aarav7509.workers.dev/subscribe';

  document.querySelectorAll('.newsletter-form').forEach((form) => {
    const input = form.querySelector('.newsletter-input');
    const btn = form.querySelector('.newsletter-btn');
    const hint = form.querySelector('.newsletter-hint');
    if (!input || !btn || !hint) return;

    let touched = false;

    function setHint(text, state) {
      hint.textContent = text;
      hint.classList.remove('valid', 'invalid', 'sent');
      if (state) hint.classList.add(state);
    }

    function validate() {
      const value = input.value.trim();
      if (!value) {
        input.classList.remove('invalid');
        setHint(DEFAULT_HINT, null);
        return null;
      }
      const isValid = EMAIL_RE.test(value);
      input.classList.toggle('invalid', touched && !isValid);
      if (isValid) {
        setHint('Looks good — one click and you\'re in.', 'valid');
      } else if (touched) {
        setHint('That doesn\'t look like a full email address yet.', 'invalid');
      } else {
        setHint(DEFAULT_HINT, null);
      }
      return isValid;
    }

    input.addEventListener('input', validate);
    input.addEventListener('blur', () => { touched = true; validate(); });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      touched = true;
      const isValid = validate();
      const email = input.value.trim();

      if (!isValid) {
        input.focus();
        return;
      }

      btn.disabled = true;
      btn.textContent = 'Sending…';
      setHint('Sending you something…', null);

      fetch(SUBSCRIBE_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
        .then(r => r.json().catch(() => ({})).then(data => ({ ok: r.ok, data })))
        .then(({ ok, data }) => {
          if (ok && (data.status === 'subscribed' || data.status === 'already_subscribed')) {
            btn.textContent = 'Subscribed ✓';
            input.value = '';
            touched = false;
            setHint('Check your inbox — just sent you something.', 'sent');
          } else {
            btn.disabled = false;
            btn.textContent = 'Subscribe';
            setHint(data.error || 'Something went wrong — try again.', 'invalid');
          }
        })
        .catch(() => {
          btn.disabled = false;
          btn.textContent = 'Subscribe';
          setHint('Network error — try again.', 'invalid');
        })
        .finally(() => {
          setTimeout(() => {
            if (btn.textContent === 'Subscribed ✓') {
              btn.disabled = false;
              btn.textContent = 'Subscribe';
              setHint(DEFAULT_HINT, null);
            }
          }, 4000);
        });
    });
  });
})();

/* ── Horizontal timeline: built from the existing .timeline markup ─── */
(function () {
  const panels = document.querySelectorAll('.history-panel');
  if (!panels.length) return;

  const ARROW_L = '<svg viewBox="0 0 12 12"><path d="M7.5 2 3.5 6l4 4"/></svg>';
  const ARROW_R = '<svg viewBox="0 0 12 12"><path d="M4.5 2l4 4-4 4"/></svg>';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  panels.forEach((panel, p) => {
    const source = panel.querySelector('.timeline');
    if (!source) return;
    const entries = [...source.querySelectorAll('.timeline-item')].map(item => ({
      year: (item.querySelector('.marker-num') || {}).textContent || '',
      title: (item.querySelector('.timeline-header h3') || {}).textContent || '',
      company: (item.querySelector('.timeline-company') || {}).textContent || '',
      content: item.querySelector('.timeline-content')
    })).filter(e => e.content);
    if (!entries.length) return;

    const root = document.createElement('div');
    root.className = 'htl';
    root.innerHTML = `
      <div class="htl-rail" role="tablist" aria-label="Timeline"></div>
      <div class="htl-detail" role="tabpanel" aria-live="polite">
        <div class="htl-bar">
          <button type="button" class="htl-arrow" data-dir="-1" aria-label="Previous role">${ARROW_L}</button>
          <button type="button" class="htl-arrow" data-dir="1" aria-label="Next role">${ARROW_R}</button>
          <span class="htl-count"></span>
        </div>
        <div class="htl-body"></div>
      </div>`;
    const rail = root.querySelector('.htl-rail');
    const body = root.querySelector('.htl-body');
    const count = root.querySelector('.htl-count');
    const prev = root.querySelector('[data-dir="-1"]');
    const next = root.querySelector('[data-dir="1"]');

    const nodes = entries.map((e, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'htl-node';
      b.setAttribute('role', 'tab');
      b.id = `htl-${p}-${i}`;
      ['htl-dot', 'htl-year', 'htl-title', 'htl-co'].forEach((cls, k) => {
        const s = document.createElement('span');
        s.className = cls;
        if (k) s.textContent = [null, e.year, e.title, e.company][k];
        if (!k) s.setAttribute('aria-hidden', 'true');
        b.appendChild(s);
      });
      b.addEventListener('click', () => select(i, true));
      rail.appendChild(b);
      return b;
    });

    let current = -1;
    function select(i, scroll) {
      if (i < 0 || i >= entries.length || i === current) return;
      current = i;
      nodes.forEach((n, k) => {
        n.setAttribute('aria-selected', k === i ? 'true' : 'false');
        n.tabIndex = k === i ? 0 : -1;
      });
      const clone = entries[i].content.cloneNode(true);
      clone.querySelectorAll('li').forEach((li, k) => li.style.setProperty('--i', k));
      body.replaceChildren(clone);                    // new nodes → animations replay
      root.querySelector('.htl-detail').setAttribute('aria-labelledby', nodes[i].id);
      count.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(entries.length).padStart(2, '0');
      prev.disabled = i === 0;
      next.disabled = i === entries.length - 1;
      requestAnimationFrame(notch);
      if (scroll) {
        const n = nodes[i];
        rail.scrollTo({ left: n.offsetLeft - (rail.clientWidth - n.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
      }
    }

    const detailEl = root.querySelector('.htl-detail');
    function notch() {
      const n = nodes[current]; if (!n) return;
      const r = n.firstChild.getBoundingClientRect(), d = detailEl.getBoundingClientRect();
      detailEl.style.setProperty('--notch', (r.left + r.width / 2 - d.left) + 'px');
    }
    window.addEventListener('resize', notch);
    prev.addEventListener('click', () => select(current - 1, true));
    next.addEventListener('click', () => select(current + 1, true));
    rail.addEventListener('keydown', (e) => {
      const map = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: entries.length - 1 };
      if (!(e.key in map)) return;
      e.preventDefault();
      const t = Math.max(0, Math.min(entries.length - 1, map[e.key]));
      select(t, true);
      nodes[t].focus();
    });

    source.parentNode.insertBefore(root, source);
    panel.classList.add('has-htl');
    select(0, false);
  });
})();

/* ── Brand: collapse the name to a "VV" monogram after a few seconds ─── */
(function () {
  const root = document.documentElement;
  if (!document.querySelector('.nav-brand')) return;
  if (root.classList.contains('brand-mono')) return;     // already collapsed earlier this session
  setTimeout(() => {
    root.classList.add('brand-mono');
    try { sessionStorage.setItem('brandMono', '1'); } catch (_) { /* storage blocked: fine */ }
  }, 3500);
})();

/* ── Location map: circular popup, real map, zooms in to Brisbane ─────
   Leaflet is loaded lazily on first click, so it costs nothing until used.
   Tiles: CARTO basemaps (OpenStreetMap data), light/dark to match the theme. */
(function () {
  const btn = document.querySelector('.nav-map-btn');
  if (!btn) return;

  const PLACE = { name: 'Brisbane, QLD', lat: -27.4698, lng: 153.0251, zoom: 13 };
  const START = { lat: -25, lng: 134, zoom: 3 };            // wide view of Australia, then fly in
  const LEAFLET_CSS = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
  const LEAFLET_JS  = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
  const tileUrl = (style) => `https://{s}.basemaps.cartocdn.com/${style}/{z}/{x}/{y}{r}.png`;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let pop, mapEl, closeBtn, map, tiles = {}, loading, flyTimer, lastFocus;

  function loadLeaflet() {
    if (window.L) return Promise.resolve();
    if (loading) return loading;
    const css = new Promise((res, rej) => {
      const l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = LEAFLET_CSS; l.onload = res; l.onerror = rej;
      document.head.appendChild(l);
    });
    const js = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = LEAFLET_JS; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
    loading = Promise.all([css, js]).catch((err) => { loading = null; throw err; });
    return loading;
  }

  function build() {
    if (pop) return;
    pop = document.createElement('div');
    pop.className = 'map-pop';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-modal', 'true');
    pop.setAttribute('aria-label', 'Map showing ' + PLACE.name);
    pop.innerHTML = `
      <div class="map-pop-backdrop"></div>
      <div class="map-pop-card">
        <button type="button" class="map-pop-close" aria-label="Close map">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
        </button>
        <div class="map-pop-circle"><div class="map-pop-map"></div></div>
        <p class="map-pop-cap">${PLACE.name}
          <small>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors · © <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a></small>
        </p>
      </div>`;
    document.body.appendChild(pop);
    mapEl = pop.querySelector('.map-pop-map');
    closeBtn = pop.querySelector('.map-pop-close');

    closeBtn.addEventListener('click', close);
    pop.addEventListener('click', (e) => { if (e.target.classList.contains('map-pop-backdrop') || e.target === pop) close(); });
    pop.addEventListener('keydown', (e) => {                  // keep Tab inside the dialog
      if (e.key !== 'Tab') return;
      const f = [...pop.querySelectorAll('button, a[href], [tabindex="0"]')].filter(el => el.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  function setTiles(dark) {
    if (!map) return;
    const want = dark ? tiles.dark : tiles.light, other = dark ? tiles.light : tiles.dark;
    if (map.hasLayer(other)) map.removeLayer(other);
    if (!map.hasLayer(want)) want.addTo(map);
  }

  function showMap() {
    if (!map) {
      map = L.map(mapEl, { zoomControl: false, attributionControl: false, worldCopyJump: true, minZoom: 2 });
      const opts = { subdomains: 'abcd', maxZoom: 19 };
      tiles.light = L.tileLayer(tileUrl('light_all'), opts);
      tiles.dark  = L.tileLayer(tileUrl('dark_all'), opts);
      L.marker([PLACE.lat, PLACE.lng], {
        interactive: false, keyboard: false,
        icon: L.divIcon({ className: 'map-pin-wrap', html: '<span class="map-pin"></span>', iconSize: [16, 16], iconAnchor: [8, 8] })
      }).addTo(map);
    }
    setTiles(document.body.classList.contains('dark'));
    map.invalidateSize(false);
    map.setView([START.lat, START.lng], START.zoom, { animate: false });
    clearTimeout(flyTimer);
    if (reduce) { map.setView([PLACE.lat, PLACE.lng], PLACE.zoom, { animate: false }); return; }
    flyTimer = setTimeout(() => map.flyTo([PLACE.lat, PLACE.lng], PLACE.zoom, { duration: 2.6, easeLinearity: 0.2 }), 500);
  }

  function showFallback() {
    mapEl.innerHTML = `<a class="map-pop-fallback" target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=${PLACE.lat}&mlon=${PLACE.lng}#map=${PLACE.zoom}/${PLACE.lat}/${PLACE.lng}">Couldn’t load the map. Open ${PLACE.name} in OpenStreetMap</a>`;
  }

  function open() {
    build();
    lastFocus = document.activeElement;
    pop.classList.add('open');
    document.documentElement.classList.add('map-open');
    btn.setAttribute('aria-expanded', 'true');
    closeBtn.focus({ preventScroll: true });
    loadLeaflet().then(() => { if (pop.classList.contains('open')) showMap(); }).catch(showFallback);
  }

  function close() {
    if (!pop || !pop.classList.contains('open')) return;
    pop.classList.remove('open');
    document.documentElement.classList.remove('map-open');
    btn.setAttribute('aria-expanded', 'false');
    clearTimeout(flyTimer);
    if (map) map.stop();
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  btn.addEventListener('click', () => (pop && pop.classList.contains('open') ? close() : open()));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  document.addEventListener('change', (e) => {               // theme toggled while the map is open
    if (map && e.target && e.target.classList.contains('theme-checkbox')) setTiles(e.target.checked);
  });
})();

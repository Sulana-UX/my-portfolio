// ===== Hero: circuit traces with light pulses travelling along them + mouse parallax =====
(function heroCircuit() {
  const svg = document.getElementById('circuit');
  const hero = document.getElementById('home');
  if (!svg || !hero) return;
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const el = (tag, attrs, parent = svg) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    parent.appendChild(e); return e;
  };

  // PCB-style traces: run in from the edge, bend 45°, run toward the portrait
  const CX = 720, traces = [];
  function trace(side, y0, i) {
    const s = side; // -1 left, 1 right
    const xEdge = s < 0 ? -10 : 1450;
    const x1 = CX + s * (520 - rnd() * 160);          // first bend
    const y1 = 250 + rnd() * 520;                    // target height near portrait
    const dy = y1 - y0;
    const x2 = x1 - s * Math.abs(dy);               // after the 45° run
    const xEnd = CX + s * (150 + rnd() * 120);       // stop behind the portrait
    const pts = [[xEdge, y0], [x1, y0], [x2, y1]];
    if ((s < 0 && x2 < xEnd) || (s > 0 && x2 > xEnd)) pts.push([xEnd, y1]);
    return pts;
  }
  const g = el('g', { class: 'traces' });
  const N = 9;
  for (const side of [-1, 1]) {
    for (let i = 0; i < N; i++) {
      const y0 = 120 + (i / (N - 1)) * 700 + (rnd() - .5) * 40;
      const pts = trace(side, y0, i);
      const id = `tr${side < 0 ? 'l' : 'r'}${i}`;
      const d = 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' L');
      el('path', { id, d, class: 'trace' + (i % 3 === 0 ? ' lit' : '') }, g);
      const end = pts[pts.length - 1];
      el('circle', { cx: end[0], cy: end[1], r: 3.5, class: 'pad' }, g);
      // a small via on the first bend
      el('circle', { cx: pts[1][0], cy: pts[1][1], r: 2, class: 'pad' }, g);
      traces.push(id);
    }
  }
  // pulses
  if (!reduce) {
    traces.forEach((id, i) => {
      if (i % 4 === 3) return; // not every trace at once
      const p = el('g', {});
      el('circle', { r: 7, class: 'pulse-glow' }, p);
      el('circle', { r: 2.2, class: 'pulse-core' }, p);
      const dur = 2.6 + rnd() * 2.6;
      const anim = el('animateMotion', {
        dur: dur + 's', begin: (rnd() * 4).toFixed(2) + 's', repeatCount: 'indefinite',
        keyPoints: '0;1', keyTimes: '0;1', calcMode: 'spline', keySplines: '.5 0 .5 1',
      }, p);
      const mp = el('mpath', {}, anim);
      mp.setAttribute('href', '#' + id);
      mp.setAttributeNS('http://www.w3.org/1999/xlink', 'href', '#' + id);
    });
  }

  // mouse parallax: name, portrait and circuit move at different depths
  if (reduce || !window.matchMedia('(pointer: fine)').matches) return;
  const words = hero.querySelectorAll('.hero-word .w');
  const person = hero.querySelector('.hero-person');
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
  hero.addEventListener('mousemove', e => {
    const r = hero.getBoundingClientRect();
    tx = (e.clientX - r.left) / r.width - .5;
    ty = (e.clientY - r.top) / r.height - .5;
    if (!raf) raf = requestAnimationFrame(tick);
  });
  hero.addEventListener('mouseleave', () => { tx = ty = 0; if (!raf) raf = requestAnimationFrame(tick); });
  function tick() {
    cx += (tx - cx) * .08; cy += (ty - cy) * .08;
    words.forEach(w => (w.style.transform = `translate(${-cx * 28}px, ${-cy * 14}px)`));
    person.style.translate = `${cx * 16}px ${cy * 6}px`;
    svg.style.transform = `translate(${-cx * 12}px, ${-cy * 10}px) scale(1.02)`;
    raf = Math.abs(tx - cx) + Math.abs(ty - cy) > .001 ? requestAnimationFrame(tick) : 0;
  }
})();

// ===== Services bento: small live visuals =====
(function bento() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seed = 5;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const onView = (el, fn) => el && new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); fn(); } }, { threshold: .35 }).observe(el);

  // seat map: 7 rows x 14 cols with an aisle; seats get picked one by one
  const map = document.getElementById('seatMap');
  const count = document.getElementById('seatCount');
  if (map) {
    const seats = [];
    for (let r = 0; r < 7; r++) for (let c = 0; c < 14; c++) {
      const i = document.createElement('i');
      if (c === 3 || c === 10) i.className = 'gap';
      else {
        if (r >= 5) i.classList.add('vip');
        if (rnd() < .3) i.classList.add('taken');
        else seats.push(i);
      }
      map.appendChild(i);
    }
    const sel = [];
    const pick = () => {
      if (sel.length >= 4) sel.shift().classList.remove('sel');
      const free = seats.filter(s => !s.classList.contains('sel'));
      const s = free[Math.floor(Math.random() * free.length)];
      s.classList.add('sel'); sel.push(s);
      count.textContent = sel.length;
    };
    pick(); pick();
    if (!reduce) onView(map, () => setInterval(pick, 1600));
  }

  // terminal: lines appear one by one, then loop
  const term = document.getElementById('term');
  if (term) {
    const lines = [...term.children];
    term.classList.add('js');
    const run = () => {
      lines.forEach(l => l.classList.remove('on'));
      lines.forEach((l, i) => setTimeout(() => l.classList.add('on'), 300 + i * (i === lines.length - 1 ? 650 : 520)));
    };
    if (reduce) lines.forEach(l => l.classList.add('on'));
    else onView(term, () => { run(); setInterval(run, 7000); });
  }

  // table: highlight rows in turn
  const rows = document.querySelectorAll('.table .tr:not(.th)');
  if (rows.length && !reduce) {
    let k = 0;
    onView(rows[0], () => setInterval(() => {
      rows.forEach(r => r.classList.remove('hl'));
      rows[k++ % rows.length].classList.add('hl');
    }, 1400));
  }

  // scatter: two clusters + three anomalies with pulsing rings
  const sc = document.getElementById('scatter');
  if (sc) {
    const NS = 'http://www.w3.org/2000/svg';
    const add = (tag, a) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); sc.appendChild(e); return e; };
    add('line', { x1: 10, y1: 140, x2: 315, y2: 140, class: 'axis' });
    add('line', { x1: 10, y1: 10, x2: 10, y2: 140, class: 'axis' });
    const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
    [[100, 92, 62, 34, ''], [215, 66, 60, 30, 'c2']].forEach(([cx, cy, sx, sy, cls]) => {
      for (let i = 0; i < 30; i++) add('circle', { cx: (cx + gauss() * sx).toFixed(1), cy: (cy + gauss() * sy).toFixed(1), r: 3, class: 'pt ' + cls });
    });
    [[285, 22], [40, 26], [258, 128]].forEach(([x, y], i) => {
      add('circle', { cx: x, cy: y, r: 6, class: 'ring', style: `animation-delay:${i * .6}s` });
      add('circle', { cx: x, cy: y, r: 3.6, class: 'anom' });
    });
  }
})();

// ===== Project videos: play only while on screen =====
(function projectVideos() {
  const vids = document.querySelectorAll('.proj-video');
  if (!vids.length) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    vids.forEach(v => { v.controls = true; v.preload = 'metadata'; });
    return;
  }
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) { if (v.preload === 'none') v.preload = 'auto'; v.play().catch(() => {}); }
    else v.pause();
  }), { threshold: .25 });
  vids.forEach(v => io.observe(v));
})();

// ===== Project architecture diagrams (modal) =====
(function architecture() {
  const modal = document.getElementById('archModal');
  if (!modal) return;
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const W = 1000, H = 520, NW = 164, NH = 62;

  // icon: a logo file in assets/logos, or a built-in glyph (g:name)
  const ARCH = {
    cineverse: {
      title: 'Cineverse', summary: 'React single-page app talking to an Express API, with Supabase for data and auth, PayHere for payments and emailed QR e-tickets.',
      nodes: [
        { id: 'user', x: 95, y: 260, t: 'Moviegoer', s: 'Browser', i: 'g:user' },
        { id: 'web', x: 330, y: 260, t: 'React + Vite', s: 'SPA · Vercel', i: 'react' },
        { id: 'api', x: 575, y: 260, t: 'Express API', s: 'Node.js · Vercel', i: 'express' },
        { id: 'db', x: 860, y: 110, t: 'Supabase', s: 'PostgreSQL · Auth', i: 'supabase' },
        { id: 'pay', x: 860, y: 260, t: 'PayHere', s: 'Payments', i: 'g:card' },
        { id: 'mail', x: 860, y: 410, t: 'Email', s: 'QR e-tickets', i: 'g:mail' },
        { id: 'ci', x: 575, y: 440, t: 'GitHub Actions', s: 'Tests on push', i: 'githubactions' },
      ],
      edges: [['user', 'web', 'HTTPS', 2], ['web', 'api', 'REST', 2], ['api', 'db', 'SQL', 2], ['api', 'pay', 'checkout', 2], ['api', 'mail', 'e-ticket', 1], ['ci', 'api', 'CI', 0]],
    },
    dineai: {
      title: 'Dine AI', summary: 'Next.js front-end, a NestJS API pushing live orders over Socket.IO, and a separate FastAPI service that uses Gemini and scikit-learn.',
      nodes: [
        { id: 'guest', x: 115, y: 150, t: 'Guest phone', s: 'Scans table QR', i: 'g:phone' },
        { id: 'staff', x: 115, y: 380, t: 'Kitchen & waiters', s: 'KDS · staff PWA', i: 'g:users' },
        { id: 'web', x: 335, y: 260, t: 'Next.js 16', s: 'Frontend · Vercel', i: 'nextjs' },
        { id: 'api', x: 585, y: 260, t: 'NestJS 11', s: 'API · Azure', i: 'nestjs' },
        { id: 'ai', x: 860, y: 100, t: 'FastAPI AI', s: 'Gemini · scikit-learn', i: 'fastapi' },
        { id: 'db', x: 860, y: 260, t: 'PostgreSQL', s: 'Prisma · Supabase', i: 'postgresql' },
        { id: 'pay', x: 860, y: 420, t: 'PayHere', s: 'Payments', i: 'g:card' },
      ],
      edges: [['guest', 'web', 'HTTPS', 2], ['staff', 'web', 'HTTPS', 2], ['web', 'api', 'REST', 2], ['api', 'staff', 'Socket.IO', 1, 'low'], ['api', 'ai', 'upsell · forecast', 2], ['api', 'db', 'Prisma', 2], ['api', 'pay', 'checkout', 2]],
    },
    lankara: {
      title: 'LANKARA', summary: 'A Next.js App Router site that reads and writes through Supabase: auth, a Postgres database protected by Row Level Security, and storage for listing photos.',
      nodes: [
        { id: 'trav', x: 105, y: 170, t: 'Traveller', s: 'Browser', i: 'g:user' },
        { id: 'admin', x: 105, y: 370, t: 'Admin', s: '/admin dashboard', i: 'g:shield' },
        { id: 'next', x: 420, y: 270, t: 'Next.js 16', s: 'App Router · RSC', i: 'nextjs' },
        { id: 'auth', x: 800, y: 110, t: 'Supabase Auth', s: 'Email confirmation', i: 'supabase' },
        { id: 'db', x: 800, y: 270, t: 'PostgreSQL', s: 'RLS · bookings', i: 'postgresql' },
        { id: 'store', x: 800, y: 430, t: 'Storage', s: 'Listing photos', i: 'supabase' },
      ],
      edges: [['trav', 'next', 'HTTPS', 2], ['admin', 'next', 'HTTPS', 2], ['next', 'auth', 'session', 2], ['next', 'db', 'RLS queries', 2], ['next', 'store', 'uploads', 1]],
    },
    monsoon: {
      title: 'Monsoon Ridge', summary: 'React app on Firebase Hosting with Firebase Auth, an Express API on Render that uses Firestore transactions, Cloudinary for images and Brevo for email.',
      nodes: [
        { id: 'guest', x: 95, y: 170, t: 'Guest', s: 'Booking site', i: 'g:user' },
        { id: 'staff', x: 95, y: 360, t: 'Front desk', s: 'Staff dashboard', i: 'g:users' },
        { id: 'web', x: 305, y: 265, t: 'React + Vite', s: 'Firebase Hosting', i: 'react' },
        { id: 'auth', x: 590, y: 85, t: 'Firebase Auth', s: 'Email · Google', i: 'firebase' },
        { id: 'api', x: 590, y: 265, t: 'Express API', s: 'Node.js · Render', i: 'express' },
        { id: 'tests', x: 590, y: 445, t: 'Playwright', s: 'E2E + API tests', i: 'playwright' },
        { id: 'db', x: 860, y: 140, t: 'Firestore', s: 'Transactions', i: 'firebase' },
        { id: 'img', x: 860, y: 290, t: 'Cloudinary', s: 'Room images', i: 'cloudinary' },
        { id: 'mail', x: 860, y: 440, t: 'Brevo', s: 'Emails · invoices', i: 'brevo' },
      ],
      edges: [['guest', 'web', 'HTTPS', 2], ['staff', 'web', 'HTTPS', 2], ['web', 'auth', 'sign-in', 2], ['web', 'api', 'REST', 2], ['api', 'db', 'pricing · bookings', 2], ['api', 'img', 'images', 1], ['api', 'mail', 'email', 1], ['tests', 'api', 'CI', 0]],
    },
    tracemind: {
      title: 'TraceMind AI', summary: 'A local-first pipeline: logs are streamed, correlated into an attack lifecycle, scored for anomalies, graphed, and explored in Streamlit with hashed reports.',
      nodes: [
        { id: 'logs', x: 115, y: 130, t: 'Log sources', s: 'auth · net · DNS', i: 'g:file' },
        { id: 'parse', x: 115, y: 390, t: 'Stream parsers', s: 'Pandas · 8 GB RAM', i: 'pandas' },
        { id: 'corr', x: 385, y: 260, t: 'Correlation', s: 'Attack lifecycle', i: 'python' },
        { id: 'ml', x: 640, y: 120, t: 'Isolation Forest', s: 'Anomaly triage', i: 'scikitlearn' },
        { id: 'graph', x: 640, y: 400, t: 'Entity graph', s: 'NetworkX · Plotly', i: 'plotly' },
        { id: 'ui', x: 885, y: 230, t: 'Streamlit UI', s: 'Investigation', i: 'streamlit' },
        { id: 'rep', x: 885, y: 430, t: 'Reports', s: 'SHA-256 · PDF/JSON', i: 'g:shield' },
      ],
      edges: [['logs', 'parse', 'stream', 1], ['parse', 'corr', 'events', 1], ['corr', 'ml', 'features', 1], ['corr', 'graph', 'entities', 1], ['ml', 'ui', 'scores', 1], ['graph', 'ui', 'graph', 1], ['ui', 'rep', 'export', 1]],
    },
    expensewise: {
      title: 'ExpenseWise', summary: 'A Flutter client calling a FastAPI backend that validates input with Pydantic, hashes passwords with Argon2id, issues short-lived JWTs and isolates each user\'s data.',
      nodes: [
        { id: 'app', x: 120, y: 260, t: 'Flutter app', s: 'Mobile & web', i: 'flutter' },
        { id: 'api', x: 430, y: 260, t: 'FastAPI', s: 'Pydantic validation', i: 'fastapi' },
        { id: 'auth', x: 430, y: 90, t: 'Auth layer', s: 'Argon2id · JWT', i: 'g:shield' },
        { id: 'orm', x: 700, y: 260, t: 'SQLAlchemy', s: 'Per-user isolation', i: 'python' },
        { id: 'db', x: 900, y: 260, t: 'Database', s: 'Transactions', i: 'g:db' },
        { id: 'tests', x: 430, y: 430, t: 'Pytest', s: '23 security tests', i: 'pytest' },
      ],
      edges: [['app', 'api', 'REST + JWT', 2], ['api', 'auth', 'verify', 2], ['api', 'orm', 'queries', 2], ['orm', 'db', 'SQL', 2], ['tests', 'api', 'tests', 0]],
    },
  };

  const GLYPH = {
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
    phone: '<rect x="6.5" y="2" width="11" height="20" rx="2.5"/><path d="M11 18h2"/>',
    card: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/>',
    mail: '<rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/><path d="m3 6.5 9 7 9-7"/>',
    shield: '<path d="M12 2.5 4.5 5.5v6c0 4.6 3.2 8.6 7.5 10 4.3-1.4 7.5-5.4 7.5-10v-6L12 2.5z"/><path d="m9 12 2 2 4-4"/>',
    file: '<path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8z"/><path d="M14 2.5V8h5.5M8 13h8M8 17h5"/>',
    db: '<ellipse cx="12" cy="5.5" rx="7.5" ry="3"/><path d="M4.5 5.5v13c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-13M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"/>',
  };
  const MONO = ['express', 'nextjs', 'prisma', 'render', 'vercel', 'pandas', 'socketio'];

  const el = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };

  // point where the line from a node's centre towards (tx,ty) leaves its box
  function exitPoint(n, tx, ty) {
    const dx = tx - n.x, dy = ty - n.y;
    const sx = ((n.w || NW) / 2) / Math.abs(dx || 1e-6), sy = (NH / 2) / Math.abs(dy || 1e-6);
    const s = Math.min(sx, sy);
    return [n.x + dx * s, n.y + dy * s, sx < sy ? 'h' : 'v'];
  }

  function render(key) {
    const d = ARCH[key];
    const svg = modal.querySelector('.arch-svg');
    svg.innerHTML = '';
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const byId = Object.fromEntries(d.nodes.map(n => [n.id, n]));
    const gEdges = el('g', { class: 'a-edges' }, svg);
    const gPk = el('g', { class: 'a-packets' }, svg);
    const gLbl = el('g', { class: 'a-labels' }, svg);
    const gNodes = el('g', { class: 'a-nodes' }, svg);

    d.nodes.forEach(n => {
      const g = el('g', { class: 'a-node', 'data-id': n.id, transform: `translate(${n.x - NW / 2},${n.y - NH / 2})`, tabindex: 0 }, gNodes);
      el('rect', { width: NW, height: NH, rx: 14, class: 'a-box' }, g);
      el('rect', { x: 12, y: 15, width: 32, height: 32, rx: 9, class: 'a-ico-bg' }, g);
      if (n.i.startsWith('g:')) {
        const ic = el('g', { class: 'a-glyph', transform: 'translate(18,21) scale(.83)' }, g);
        ic.innerHTML = GLYPH[n.i.slice(2)];
      } else {
        el('image', { href: `assets/logos/${n.i}.svg`, x: 18, y: 21, width: 20, height: 20, class: MONO.includes(n.i) ? 'mono' : '' }, g);
      }
      const t1 = el('text', { x: 54, y: 28, class: 'a-title' }, g); t1.textContent = n.t;
      const t2 = el('text', { x: 54, y: 45, class: 'a-sub' }, g); t2.textContent = n.s;
      let tw = 0;
      try { tw = Math.max(t1.getComputedTextLength(), t2.getComputedTextLength()); } catch (e) {}
      n.w = Math.max(NW, Math.ceil(tw) + 54 + 16);
      g.setAttribute('transform', `translate(${n.x - n.w / 2},${n.y - NH / 2})`);
      g.querySelector('.a-box').setAttribute('width', n.w);
      const on = () => highlight(svg, n.id), off = () => highlight(svg, null);
      g.addEventListener('mouseenter', on); g.addEventListener('mouseleave', off);
      g.addEventListener('focus', on); g.addEventListener('blur', off);
    });

    d.edges.forEach(([a, b, label, mode, bend], i) => {
      const A = byId[a], B = byId[b];
      const [x1, y1, o1] = exitPoint(A, B.x, B.y);
      const [x2, y2, o2] = exitPoint(B, A.x, A.y);
      let c1x, c1y, c2x, c2y;
      const k = .5;
      if (o1 === 'h') { c1x = x1 + (x2 - x1) * k; c1y = y1; } else { c1x = x1; c1y = y1 + (y2 - y1) * k; }
      if (o2 === 'h') { c2x = x2 - (x2 - x1) * k; c2y = y2; } else { c2x = x2; c2y = y2 - (y2 - y1) * k; }
      if (bend === 'low') { c1y += 70; c2y += 70; }
      const id = `ae-${key}-${i}`;
      const dash = mode === 0;
      el('path', { id, d: `M${x1},${y1} C${c1x},${c1y} ${c2x},${c2y} ${x2},${y2}`, class: 'a-edge' + (dash ? ' dash' : ''), 'data-a': a, 'data-b': b }, gEdges);

      // label at the bezier midpoint
      const mx = .125 * x1 + .375 * c1x + .375 * c2x + .125 * x2;
      const my = .125 * y1 + .375 * c1y + .375 * c2y + .125 * y2;
      const lg = el('g', { class: 'a-label', 'data-a': a, 'data-b': b, transform: `translate(${mx},${my})` }, gLbl);
      const tw = label.length * 6.6 + 16;
      el('rect', { x: -tw / 2, y: -10, width: tw, height: 20, rx: 10 }, lg);
      el('text', { x: 0, y: .5 }, lg).textContent = label;

      if (reduce) return;
      const dirs = mode === 2 ? [false, true] : [false];
      dirs.forEach((back, j) => {
        const p = el('g', { class: 'a-pk' + (back ? ' back' : '') + (dash ? ' slow' : '') }, gPk);
        el('circle', { r: 6.5, class: 'a-pk-glow' }, p);
        el('circle', { r: 3, class: 'a-pk-core' }, p);
        const dur = (dash ? 4.2 : 2.2) + (i % 3) * .35;
        const anim = el('animateMotion', {
          dur: dur + 's', begin: (j * dur / 2 + i * .27).toFixed(2) + 's', repeatCount: 'indefinite',
          keyPoints: back ? '1;0' : '0;1', keyTimes: '0;1', calcMode: 'spline', keySplines: '.45 0 .55 1',
        }, p);
        const mp = el('mpath', {}, anim);
        mp.setAttribute('href', '#' + id);
        mp.setAttributeNS('http://www.w3.org/1999/xlink', 'href', '#' + id);
      });
    });

    modal.querySelector('.arch-title').textContent = d.title;
    modal.querySelector('.arch-summary').textContent = d.summary;
  }

  function highlight(svg, id) {
    svg.classList.toggle('focus', !!id);
    svg.querySelectorAll('[data-a]').forEach(e => e.classList.toggle('hl', !!id && (e.dataset.a === id || e.dataset.b === id)));
    svg.querySelectorAll('.a-node').forEach(n => {
      const linked = id && (n.dataset.id === id || svg.querySelector(`.a-edge.hl[data-a="${n.dataset.id}"], .a-edge.hl[data-b="${n.dataset.id}"]`));
      n.classList.toggle('hl', !!linked);
    });
  }

  let lastBtn = null;
  document.querySelectorAll('[data-arch]').forEach(btn => btn.addEventListener('click', e => {
    e.preventDefault();
    lastBtn = btn;
    if (typeof modal.showModal === 'function') modal.showModal();
    else { modal.setAttribute('open', ''); modal.classList.add('fallback'); }
    render(btn.dataset.arch);
    document.documentElement.classList.add('modal-open');
  }));
  const close = () => {
    if (typeof modal.close === 'function') modal.close();
    else { modal.removeAttribute('open'); modal.classList.remove('fallback'); modal.dispatchEvent(new Event('close')); }
  };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && modal.hasAttribute('open')) close(); });
  modal.querySelector('.arch-close').addEventListener('click', close);
  modal.addEventListener('click', e => { if (e.target === modal) close(); }); // backdrop
  modal.addEventListener('close', () => {
    document.documentElement.classList.remove('modal-open');
    if (lastBtn) lastBtn.focus();
  });
})();

// ===== Copy email on click, with a toast =====
(function copyEmail() {
  const toast = document.getElementById('toast');
  if (!toast) return;
  const msg = toast.querySelector('.toast-msg');
  let timer;
  const show = (text, ok) => {
    msg.textContent = text;
    toast.classList.toggle('err', !ok);
    toast.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => toast.classList.remove('show'), 4000);
  };
  const copy = text => {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise((res, rej) => {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy'); ta.remove();
      ok ? res() : rej();
    });
  };
  document.querySelectorAll('a[href^="mailto:"]:not([data-mail-direct])').forEach(a => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const email = a.getAttribute('href').slice(7).split('?')[0];
    e.preventDefault();
    copy(email).then(() => show(`Email copied: ${email}`, true)).catch(() => { window.location.href = a.href; });
  }));
})();

// ===== Live GitHub activity =====
(function githubActivity() {
  const heat = document.getElementById('ghHeat');
  if (!heat) return;
  const USER = 'Sulana-UX';
  const LANG = { TypeScript: '#3178c6', JavaScript: '#f1e05a', Python: '#3572a5', Dart: '#00b4ab', CSS: '#663399', HTML: '#e34c26', Java: '#b07219' };
  const fail = () => { document.getElementById('ghError').hidden = false; };

  // cache for 30 minutes so reloads don't use up GitHub's rate limit
  async function getJSON(url, key) {
    try {
      const c = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (c && Date.now() - c.t < 30 * 60 * 1000) return c.d;
    } catch (e) {}
    const r = await fetch(url);
    if (!r.ok) throw new Error(r.status);
    const d = await r.json();
    try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), d })); } catch (e) {}
    return d;
  }
  const ago = iso => {
    const s = (Date.now() - new Date(iso)) / 1000;
    const u = [[31536000, 'year'], [2592000, 'month'], [604800, 'week'], [86400, 'day'], [3600, 'hour'], [60, 'minute']];
    for (const [n, w] of u) if (s >= n) { const v = Math.floor(s / n); return `${v} ${w}${v > 1 ? 's' : ''} ago`; }
    return 'just now';
  };
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const fmtDate = d => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  function drawCalendar(data) {
    const days = data.contributions;
    const frag = document.createDocumentFragment();
    const pad = new Date(days[0].date + 'T00:00:00').getDay(); // start column on Sunday
    for (let i = 0; i < pad; i++) { const e = document.createElement('i'); e.style.visibility = 'hidden'; frag.appendChild(e); }
    days.forEach((d, i) => {
      const e = document.createElement('i');
      if (d.level) e.className = 'l' + d.level;
      e.title = `${d.count} contribution${d.count === 1 ? '' : 's'} on ${fmtDate(d.date)}`;
      e.style.transitionDelay = (Math.floor((i + pad) / 7) * 12) + 'ms';
      frag.appendChild(e);
    });
    heat.appendChild(frag);
    const weeks = Math.ceil((days.length + pad) / 7);
    heat.parentElement.style.setProperty('--weeks', weeks);
    const months = document.getElementById('ghMonths');
    let last = -1;
    for (let w = 0; w < weeks; w++) {
      const d = days[Math.max(0, w * 7 - pad)];
      const m = new Date(d.date + 'T00:00:00').getMonth();
      if (m !== last && w < weeks - 2) {
        const sp = document.createElement('span');
        sp.style.gridColumn = (w + 1) + ' / span 3';
        sp.textContent = new Date(d.date + 'T00:00:00').toLocaleDateString('en-GB', { month: 'short' });
        if (last !== -1 || w === 0) months.appendChild(sp);
        last = m;
      }
    }
    const wrap = heat.closest('.gh-heat-wrap'); wrap.scrollLeft = wrap.scrollWidth; // newest weeks visible on small screens

    const total = days.reduce((a, d) => a + d.count, 0);
    let streak = 0;
    for (let i = days.length - 1; i >= 0; i--) {
      if (days[i].count > 0) streak++;
      else if (i === days.length - 1) continue; // today may not have activity yet
      else break;
    }
    const month = days.slice(-30).reduce((a, d) => a + d.count, 0);
    const best = days.reduce((a, d) => (d.count > a.count ? d : a), days[0]);
    document.getElementById('ghTotal').textContent = total;
    document.getElementById('ghStreak').textContent = streak;
    document.getElementById('ghMonth').textContent = month;
    if (best.count) document.getElementById('ghBusiest').textContent = `Busiest day: ${fmtDate(best.date)} (${best.count})`;

    const reveal = () => requestAnimationFrame(() => requestAnimationFrame(() => heat.classList.add('in')));
    const r = heat.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) reveal();
    else {
      const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { reveal(); io.disconnect(); } }));
      io.observe(heat);
    }
  }

  function drawLangs(repos) {
    const count = {};
    repos.filter(r => !r.fork && r.language).forEach(r => { count[r.language] = (count[r.language] || 0) + 1; });
    const total = Object.values(count).reduce((a, b) => a + b, 0);
    if (!total) return;
    const top = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const bar = document.getElementById('ghBar');
    bar.innerHTML = top.map(([l]) => `<span style="background:${LANG[l] || '#8b98ad'}" title="${esc(l)}"></span>`).join('');
    document.getElementById('ghLangList').innerHTML = top.map(([l, n]) =>
      `<li><i style="background:${LANG[l] || '#8b98ad'}"></i>${esc(l)}<b>${Math.round(n / total * 100)}%</b></li>`).join('');
    document.getElementById('ghLangs').hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() =>
      [...bar.children].forEach((s, i) => { s.style.width = (top[i][1] / total * 100) + '%'; })));
  }

  function drawRepos(repos) {
    drawLangs(repos);
    const list = document.getElementById('ghRepos');
    list.innerHTML = repos.filter(r => !r.fork).slice(0, 4).map(r => `
      <li><a href="${esc(r.html_url)}" target="_blank" rel="noopener">
        <div class="gh-repo-top"><span class="gh-repo-name">${esc(r.name)}</span><span class="gh-when">${ago(r.pushed_at)}</span></div>
        <p class="gh-desc">${esc(r.description || 'No description')}</p>
        <div class="gh-meta">
          ${r.language ? `<span class="gh-lang"><i style="background:${LANG[r.language] || '#8b98ad'}"></i>${esc(r.language)}</span>` : ''}
          <span>★ ${r.stargazers_count}</span>
        </div>
      </a></li>`).join('');
  }

  let started = false;
  const start = () => {
    if (started) return; started = true;
    getJSON(`https://github-contributions-api.jogruber.de/v4/${USER}?y=last`, 'gh-cal').then(drawCalendar).catch(() => { heat.closest('.gh-cal').hidden = true; fail(); });
    getJSON(`https://api.github.com/users/${USER}/repos?sort=pushed&per_page=50`, 'gh-repos2').then(drawRepos).catch(() => { document.querySelector('.gh-repos').hidden = true; fail(); });
  };
  // fetch only when the section gets close to the screen
  const sec = document.getElementById('activity');
  new IntersectionObserver((es, o) => es.forEach(en => { if (en.isIntersecting) { start(); o.disconnect(); } }), { rootMargin: '600px 0px' }).observe(sec);
})();

// ===== Contact: canvas particle network (dots + connecting lines) =====
(function contactCanvas() {
  const canvas = document.getElementById('contactCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let w, h, dpr, pts = [], mouse = { x: -999, y: -999 }, running = false;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round((w * h) / 9000);
    pts = Array.from({ length: count }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4,
    }));
  }

  function frame() {
    if (!running) return;
    ctx.clearRect(0, 0, w, h);
    for (const p of pts) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
    }
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      for (let j = i + 1; j < pts.length; j++) {
        const b = pts[j];
        const dx = a.x - b.x, dy = a.y - b.y, d = dx * dx + dy * dy;
        if (d < 14000) {
          ctx.strokeStyle = `rgba(124,200,255,${0.18 * (1 - d / 14000)})`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      const mx = a.x - mouse.x, my = a.y - mouse.y, md = mx * mx + my * my;
      if (md < 26000) {
        ctx.strokeStyle = `rgba(0,185,241,${0.5 * (1 - md / 26000)})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(160,215,255,.75)';
      ctx.beginPath(); ctx.arc(a.x, a.y, 1.6, 0, Math.PI * 2); ctx.fill();
    }
    requestAnimationFrame(frame);
  }

  canvas.parentElement.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  });
  canvas.parentElement.addEventListener('mouseleave', () => (mouse.x = mouse.y = -999));
  window.addEventListener('resize', resize);
  resize();

  // only animate while visible
  new IntersectionObserver(([e]) => {
    const was = running;
    running = e.isIntersecting && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (running && !was) requestAnimationFrame(frame);
  }).observe(canvas);
})();

// ===== Nav: scrolled state, mobile menu, active link =====
(function nav() {
  const nav = document.getElementById('nav');
  const burger = document.getElementById('burger');
  const links = document.getElementById('navLinks');
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 10);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  burger.addEventListener('click', () => {
    burger.classList.toggle('open');
    links.classList.toggle('open');
  });
  links.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => {
    burger.classList.remove('open');
    links.classList.remove('open');
  }));

  const map = {};
  links.querySelectorAll('a[href^="#"]').forEach((a) => (map[a.getAttribute('href').slice(1)] = a));
  const activeObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      Object.values(map).forEach((a) => a.classList.remove('active'));
      if (map[e.target.id]) map[e.target.id].classList.add('active');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('section[id]').forEach((s) => activeObs.observe(s));
})();

// ===== Reveal on scroll + stat counters =====
(function reveal() {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      e.target.querySelectorAll('[data-count]').forEach(countUp);
      io.unobserve(e.target);
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('.reveal').forEach((el) => {
    // stagger siblings in grids
    const sibs = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
    el.style.transitionDelay = Math.min(sibs.indexOf(el) * 90, 450) + 'ms';
    io.observe(el);
  });

  function countUp(el) {
    const end = +el.dataset.count, suffix = el.dataset.suffix || '';
    const t0 = performance.now(), dur = 1400;
    (function tick(t) {
      const p = Math.min((t - t0) / dur, 1);
      const v = Math.round(end * (1 - Math.pow(1 - p, 3)));
      el.textContent = String(v).padStart(2, '0') + (p === 1 ? suffix : '');
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }
})();

// ===== Process timeline: dot travels down the line as you scroll =====
(function timeline() {
  const tl = document.getElementById('timeline');
  const fill = document.getElementById('tlFill');
  const dot = document.getElementById('tlDot');
  if (!tl) return;
  const update = () => {
    const r = tl.getBoundingClientRect();
    const start = window.innerHeight * 0.6;
    const p = Math.max(0, Math.min(1, (start - r.top) / r.height));
    fill.style.height = p * 100 + '%';
    dot.style.top = p * 100 + '%';
  };
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
})();

// ===== Sketch: the engraving is re-drawn stroke by stroke with a tapered brush.
// Each stroke paints with the original print's ink (canvas pattern), so the final
// artwork keeps the natural engraving tones while every line stays a visible brush line.
(function sketch() {
  const paper = document.getElementById('sketchPaper');
  const canvas = document.getElementById('sketchCanvas');
  const pen = document.getElementById('pen');
  const status = document.getElementById('sketchStatus');
  const caption = status && status.parentElement;
  const data = window.SKETCH;
  if (!paper || !canvas || !data) return;
  const ctx = canvas.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches || location.search.includes('sketch=instant');

  const OUTLINE_MS = 4200, FILL_START = 3400, FILL_MS = 6000;
  const ink = new Image();
  ink.src = 'assets/tower.png';

  // deterministic randomness so every redraw has the same "hand"
  let seed = 42;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const strokes = data.o.map(arr => {
    const pts = [];
    for (let i = 0; i < arr.length; i += 2) pts.push([arr[i] + (rnd() - .5) * .5, arr[i + 1] + (rnd() - .5) * .5]);
    let len = 0; const cum = [0];
    for (let i = 1; i < pts.length; i++) { len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); cum.push(len); }
    return { pts, cum, len, w: data.ow * (.7 + rnd() * .45), a: .85 + rnd() * .15 };
  });
  const totalLen = strokes.reduce((s, k) => s + k.len, 0);
  const fills = data.f.map(([x1, y1, x2, y2]) => ({
    x1, y1, x2, y2,
    w: data.fw * (.62 + rnd() * .3),  // narrower than spacing -> fine paper gaps between lines
    a: .8 + rnd() * .2,               // pressure variation
    bend: (rnd() - .5) * 1.2,
  }));

  let scale = 1, raf = 0, startT = 0, drawnLen = 0, sIdx = 0, sPos = 0, fIdx = 0, started = false, pattern = null;

  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(paper.clientWidth * dpr);
    canvas.height = Math.round(paper.clientHeight * dpr);
    scale = paper.clientWidth / data.w;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    pattern = ctx.createPattern(ink, 'no-repeat');
  }
  const movePen = (x, y) => { pen.style.transform = `translate(${x * scale}px, ${y * scale}px)`; };
  const setStatus = (txt, cls) => { status.textContent = txt; caption.className = 'sketch-caption ' + (cls || ''); };
  // brush taper: thin at both ends, full in the middle
  const taper = t => .35 + .65 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), .55);

  function pointAt(s, d) {
    let i = 1; while (i < s.cum.length - 1 && s.cum[i] < d) i++;
    const a = s.pts[i - 1], b = s.pts[i], seg = s.cum[i] - s.cum[i - 1] || 1;
    const t = Math.max(0, Math.min(1, (d - s.cum[i - 1]) / seg));
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }

  // outline: drawn in small steps so width can taper along the stroke
  function drawOutlinesTo(target) {
    let last = null;
    ctx.strokeStyle = pattern;
    while (sIdx < strokes.length && drawnLen < target) {
      const s = strokes[sIdx];
      const end = Math.min(s.len, sPos + (target - drawnLen));
      ctx.globalAlpha = s.a;
      let d = sPos, p = pointAt(s, d);
      while (d < end) {
        const nd = Math.min(end, d + 3);
        const q = pointAt(s, nd);
        ctx.lineWidth = s.w * taper((d + nd) / 2 / (s.len || 1));
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
        d = nd; p = q;
      }
      last = p;
      drawnLen += end - sPos; sPos = end;
      if (sPos >= s.len - 1e-6) { sIdx++; sPos = 0; }
    }
    ctx.globalAlpha = 1;
    return last;
  }

  // engraving lines: each one a tapered brush stroke with a slight bow
  function drawFillsTo(target) {
    let last = null;
    ctx.strokeStyle = pattern;
    const N = 5;
    for (; fIdx < target; fIdx++) {
      const f = fills[fIdx];
      ctx.globalAlpha = f.a;
      let px = f.x1, py = f.y1;
      for (let k = 1; k <= N; k++) {
        const t = k / N;
        const x = f.x1 + (f.x2 - f.x1) * t + Math.sin(Math.PI * t) * f.bend;
        const y = f.y1 + (f.y2 - f.y1) * t;
        ctx.lineWidth = f.w * taper(t - .5 / N);
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
        px = x; py = y;
      }
      last = [f.x2, f.y2];
    }
    ctx.globalAlpha = 1;
    return last;
  }

  const easeOut = t => 1 - Math.pow(1 - t, 1.7);
  const easeInOut = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  function frame(now) {
    const t = now - startT;
    let p = null;
    if (sIdx < strokes.length) {
      p = drawOutlinesTo(totalLen * easeOut(Math.min(1, t / OUTLINE_MS)));
      if (t < FILL_START) setStatus('Sketching the outline…', 'active');
    }
    if (t > FILL_START) {
      const hp = drawFillsTo(Math.floor(fills.length * easeInOut(Math.min(1, (t - FILL_START) / FILL_MS))));
      if (hp && sIdx >= strokes.length) p = hp;
      setStatus('Engraving light and shadow…', 'active');
    }
    if (p) { movePen(p[0], p[1]); pen.classList.add('on'); }
    if (sIdx >= strokes.length && fIdx >= fills.length) {
      pen.classList.remove('on');
      setStatus('Finished — drawn line by line.', 'finished');
      return;
    }
    raf = requestAnimationFrame(frame);
  }

  function reset() {
    cancelAnimationFrame(raf);
    size();
    ctx.clearRect(0, 0, data.w, data.h);
    drawnLen = 0; sIdx = 0; sPos = 0; fIdx = 0; seed = 42;
  }

  function start() {
    const go = () => {
      reset();
      if (reduce) { drawOutlinesTo(Infinity); drawFillsTo(fills.length); setStatus('Finished — drawn line by line.', 'finished'); return; }
      startT = performance.now();
      raf = requestAnimationFrame(frame);
    };
    ink.complete && ink.naturalWidth ? go() : ink.addEventListener('load', go, { once: true });
  }

  new IntersectionObserver(([e], obs) => {
    if (e.isIntersecting && !started) { started = true; obs.disconnect(); setTimeout(start, 350); }
  }, { threshold: 0.35 }).observe(paper);

  document.getElementById('redraw').addEventListener('click', () => { started = true; start(); });

  let rt;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      if (!started) return;
      if (fIdx >= fills.length) { reset(); drawOutlinesTo(Infinity); drawFillsTo(fills.length); }
      else start();
    }, 200);
  });
})();

// ===== Theme toggle (dark by default, remembered) =====
(function theme() {
  const btn = document.getElementById('themeToggle');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!btn) return;
  const root = document.documentElement;
  const sync = () => {
    const dark = root.getAttribute('data-theme') === 'dark';
    btn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    if (meta) meta.setAttribute('content', dark ? '#060d1b' : '#f8fbfe');
  };
  sync();
  btn.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.classList.add('theme-anim');
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    sync();
    setTimeout(() => root.classList.remove('theme-anim'), 400);
  });
})();

document.getElementById('year').textContent = new Date().getFullYear();

// ===== Live code: a component is typed in the editor and renders in the preview =====
(function liveCode() {
  const root = document.getElementById('liveCode');
  if (!root) return;
  const codeEl = document.getElementById('lcCode');
  const posEl = document.getElementById('lcPos');
  const toast = document.getElementById('lcToast');
  const canvas = document.getElementById('lcCanvas');
  const tabs = [...root.querySelectorAll('.lc-tab')];
  const scenes = [...root.querySelectorAll('.lc-scene')];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // seat grid for the SeatPicker preview: 5 rows x 8 seats
  const grid = root.querySelector('.pv-grid');
  const SOLD = [3, 4, 11, 27], PICKED = [19, 20];
  for (let i = 0; i < 40; i++) {
    const seat = document.createElement('i');
    if (SOLD.includes(i)) seat.className = 'sold';
    if (PICKED.includes(i)) seat.className = 'picked';
    seat.style.setProperty('--i', i);
    grid.appendChild(seat);
  }

  // each line: [text, step revealed in the preview when the line is finished]
  const FILES = [
    [
      ["export default function ProfileCard() {"],
      ["  return ("],
      ["    <Card glow>", 'card'],
      ['      <Avatar src="/me.webp" status="online" />', 'avatar'],
      ["      <h3>Sulana Uduwana</h3>", 'name'],
      ["      <p>Software Engineer</p>", 'role'],
      ["      <Stack tags={['React', 'Node', 'Python']} />", 'tags'],
      ["      <Button onClick={hire}>Let's build →</Button>", 'btn'],
      ["    </Card>"],
      ["  );"],
      ["}"],
    ],
    [
      ["export function SeatPicker() {"],
      ["  const [picked, pick] = useState([19, 20]);"],
      ["  return ("],
      ["    <>"],
      ['      <Screen label="Screen 1" />', 'screen'],
      ["      <SeatGrid rows={5} cols={8}"],
      ["        sold={[3, 4, 11, 27]} picked={picked} />", 'seats'],
      ["      <Total seats={picked} price={1200} />", 'total'],
      ["      <Button>Book 2 seats</Button>", 'btn'],
      ["    </>"],
      ["  );"],
      ["}"],
    ],
    [
      ["const spend = useExpenses({ month: 'Nov' });"],
      [""],
      ["export function SpendChart() {"],
      ["  return ("],
      ['    <Panel title="November spending">', 'panel'],
      ["      <Total value={spend.total} trend={-12} />", 'total'],
      ["      <Bars data={spend.byWeek} />", 'bars'],
      ["      <Legend items={spend.categories} />", 'legend'],
      ["    </Panel>"],
      ["  );"],
      ["}"],
    ],
  ];

  // ---------- tiny JSX highlighter: line -> [[class, text], ...] ----------
  const RX = /(\/\/.*$)|('[^']*'|"[^"]*"|`[^`]*`)|(<\/?)([A-Za-z][\w.]*)?|(\/?>)|\b(export|default|function|return|const|let|import|from)\b|\b(useState|useExpenses)\b|([A-Za-z]+)(?==)|\b(\d+)\b|([{}()[\]=>])/g;
  function tokens(line) {
    const out = [];
    let last = 0, m;
    RX.lastIndex = 0;
    while ((m = RX.exec(line))) {
      if (m.index > last) out.push(['', line.slice(last, m.index)]);
      if (m[1]) out.push(['c', m[1]]);
      else if (m[2]) out.push(['s', m[2]]);
      else if (m[3]) { out.push(['p', m[3]]); if (m[4]) out.push([/^[A-Z]/.test(m[4]) ? 'cmp' : 't', m[4]]); }
      else if (m[5]) out.push(['p', m[5]]);
      else if (m[6]) out.push(['k', m[6]]);
      else if (m[7]) out.push(['f', m[7]]);
      else if (m[8]) out.push(['a', m[8]]);
      else if (m[9]) out.push(['n', m[9]]);
      else if (m[10]) out.push(['p', m[10]]);
      last = RX.lastIndex;
      if (m[0] === '') RX.lastIndex++;
    }
    if (last < line.length) out.push(['', line.slice(last)]);
    return out;
  }
  const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function render(toks, n) {
    let html = '', left = n;
    for (const [cls, text] of toks) {
      if (left <= 0) break;
      const part = esc(text.slice(0, left));
      left -= text.length;
      html += cls ? `<span class="tk-${cls}">${part}</span>` : part;
    }
    return html;
  }

  // ---------- state ----------
  let file = 0, line = 0, col = 0, lines = [], timer = 0, visible = false, done = false;
  const CARET = '<span class="lc-caret"></span>';

  function lineEl(i) {
    const el = document.createElement('span');
    el.className = 'lc-line';
    el.innerHTML = `<span class="lc-ln">${i + 1}</span><span class="lc-txt"></span>`;
    codeEl.appendChild(el);
    return el.lastChild;
  }
  function reveal(step) {
    if (!step) return;
    scenes[file].querySelectorAll(`[data-s="${step}"]`).forEach(el => el.classList.add('on'));
    canvas.classList.add('started');
    root.classList.remove('lc-pulse'); void root.offsetWidth; root.classList.add('lc-pulse');
    toast.querySelector('span').textContent = 8 + Math.floor(Math.random() * 14);
    toast.classList.remove('show'); void toast.offsetWidth; toast.classList.add('show');
  }
  function open(i) {
    clearTimeout(timer);
    file = i; line = 0; col = 0; done = false;
    tabs.forEach((t, k) => t.classList.toggle('active', k === i));
    scenes.forEach((s, k) => {
      s.classList.toggle('active', k === i);
      s.querySelectorAll('[data-s]').forEach(el => el.classList.remove('on'));
    });
    canvas.classList.remove('started');
    codeEl.innerHTML = '';
    lines = FILES[i].map(([text, step], k) => ({ text, step, toks: tokens(text), el: lineEl(k) }));
    if (reduce) {
      lines.forEach(l => { l.el.innerHTML = render(l.toks, l.text.length); reveal(l.step); });
      done = true;
      return;
    }
    schedule(350);
  }
  function schedule(ms) { clearTimeout(timer); if (visible) timer = setTimeout(tick, ms); }

  function tick() {
    const l = lines[line];
    if (!l) { // finished: hold, then the next file
      done = true;
      lines[lines.length - 1].el.innerHTML = render(lines[lines.length - 1].toks, 99);
      timer = setTimeout(() => open((file + 1) % FILES.length), 4200);
      return;
    }
    if (col === 0) col = l.text.length - l.text.trimStart().length; // indentation appears at once
    if (col < l.text.length) {
      col++;
      l.el.innerHTML = render(l.toks, col) + CARET;
      posEl.textContent = `Ln ${line + 1}, Col ${col + 1}`;
      const ch = l.text[col - 1];
      schedule(ch === ' ' ? 18 : 26 + Math.random() * 38);
    } else {
      l.el.innerHTML = render(l.toks, col);
      reveal(l.step);
      line++; col = 0;
      if (lines[line]) lines[line].el.innerHTML = CARET;
      schedule(l.step ? 420 : 140);
    }
  }

  tabs.forEach((t, i) => t.addEventListener('click', () => open(i)));

  new IntersectionObserver(es => es.forEach(e => {
    visible = e.isIntersecting;
    if (visible && !done) schedule(250);
    else if (visible && done && !reduce) timer = setTimeout(() => open((file + 1) % FILES.length), 4200);
    else clearTimeout(timer);
  }), { threshold: 0.25 }).observe(root);

  open(0);
})();

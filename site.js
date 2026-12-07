const buttons = document.querySelectorAll('[data-set]');
function setLang(l) {
  document.documentElement.lang = l;
  buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.set === l));
}
let saved;
try { saved = localStorage.getItem('lang'); } catch (e) {}
setLang(saved === 'de' || saved === 'en' ? saved : navigator.language.startsWith('de') ? 'de' : 'en');
buttons.forEach(b => b.onclick = () => {
  setLang(b.dataset.set);
  try { localStorage.setItem('lang', b.dataset.set); } catch (e) {}
});

const zoom = document.getElementById('zoom');
document.querySelectorAll('.shot').forEach(b => b.onclick = () => {
  const from = b.querySelector('img'), to = zoom.querySelector('img');
  to.src = from.src;
  to.alt = from.alt;
  zoom.showModal();
});
zoom.onclick = e => { if (e.target === zoom) zoom.close(); };

// YouTube is only contacted after this click
const play = document.getElementById('play');
if (play) play.onclick = () => {
  // opened as a local file there is no referrer, so YouTube refuses to embed (error 153)
  if (location.protocol === 'file:') return void window.open('https://www.youtube.com/watch?v=iYEsuYKZOZw', '_blank', 'noopener');
  const f = document.createElement('iframe');
  f.src = 'https://www.youtube-nocookie.com/embed/iYEsuYKZOZw?autoplay=1';
  f.title = 'Stadtpuls Trailer';
  f.allow = 'autoplay; fullscreen; encrypted-media';
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  play.parentElement.replaceChildren(f);
};

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// fade sections in while scrolling; without JS or with reduced motion everything is simply visible
if (!calm && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
  document.documentElement.classList.add('js');
}

const typed = document.getElementById('typed');
if (typed) {
  let word = 0, len = 0, step = 1;
  (function tick() {
    const words = typed.dataset[document.documentElement.lang].split('|');
    const w = words[word % words.length];
    if (calm) { typed.textContent = words[0]; return; }
    len += step;
    typed.textContent = w.slice(0, len);
    let wait = step > 0 ? 90 : 45;
    if (len >= w.length) { step = -1; wait = 1600; }
    else if (len <= 0) { step = 1; word++; }
    setTimeout(tick, wait);
  })();
}

document.querySelectorAll('[data-filter]').forEach(b => b.onclick = () => {
  document.querySelectorAll('[data-filter]').forEach(x => x.setAttribute('aria-pressed', x === b));
  document.querySelectorAll('[data-kind]').forEach(li => {
    li.hidden = b.dataset.filter !== 'all' && li.dataset.kind !== b.dataset.filter;
    li.classList.add('in');
  });
});

const bar = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'progress' }));
addEventListener('scroll', () => {
  bar.style.transform = `scaleX(${scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)})`;
}, { passive: true });

if (!calm && matchMedia('(pointer: fine)').matches) {
  const glow = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'glow' }));
  addEventListener('pointermove', e => { glow.style.opacity = 1; glow.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; });
  document.querySelectorAll('.tilt').forEach(el => {
    el.onpointermove = e => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.style.transform = `perspective(800px) rotateX(${-y * 8}deg) rotateY(${x * 8}deg)`;
    };
    el.onpointerleave = () => el.style.transform = '';
  });
}

// numbers count up once when they come into view; the real value is already in the HTML
if (!calm && 'IntersectionObserver' in window) {
  const co = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    co.unobserve(e.target);
    const end = +e.target.dataset.count, t0 = performance.now();
    requestAnimationFrame(function f(now) {
      const k = Math.min(1, Math.max(0, (now - t0) / 1200));
      e.target.textContent = Math.round(end * (1 - (1 - k) ** 3));
      if (k < 1) requestAnimationFrame(f);
    });
  }));
  document.querySelectorAll('[data-count]').forEach(el => co.observe(el));
}

// moving transit network behind the intro: stations, lines, and the mouse as one more station
const net = document.getElementById('net');
if (net) {
  const g = net.getContext('2d'), mouse = { x: -999, y: -999 };
  let w, h, pts, visible = true;
  const size = () => {
    w = net.width = net.offsetWidth; h = net.height = net.offsetHeight;
    pts = Array.from({ length: Math.min(70, Math.round(w / 18)) }, () => ({
      x: Math.random() * w, y: Math.random() * h, dx: (Math.random() - .5) * .35, dy: (Math.random() - .5) * .35 }));
  };
  const draw = () => {
    g.clearRect(0, 0, w, h);
    for (const p of pts) {
      if (!calm) { p.x += p.dx; p.y += p.dy; }
      if (p.x < 0 || p.x > w) p.dx *= -1;
      if (p.y < 0 || p.y > h) p.dy *= -1;
      g.fillStyle = '#a78bfa99';
      g.beginPath(); g.arc(p.x, p.y, 2, 0, 7); g.fill();
    }
    const all = [...pts, mouse];
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < 130) {
        g.strokeStyle = `rgba(167,139,250,${.35 * (1 - d / 130)})`;
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
      }
    }
  };
  size();
  addEventListener('resize', () => { size(); draw(); });
  net.parentElement.onpointermove = e => { const r = net.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; };
  new IntersectionObserver(es => visible = es[0].isIntersecting).observe(net);
  draw();
  if (!calm) (function loop() { if (visible) draw(); requestAnimationFrame(loop); })();
}

document.querySelectorAll('.thumbs button').forEach(b => b.onclick = () => {
  const media = b.closest('.media'), big = media.querySelector('.shot img');
  big.src = b.dataset.src;
  big.alt = b.getAttribute('aria-label');
  media.querySelectorAll('.thumbs button').forEach(x => x.setAttribute('aria-pressed', x === b));
});

const mailform = document.getElementById('mailform');
if (mailform) mailform.onsubmit = e => {
  e.preventDefault();
  const d = new FormData(mailform);
  const body = `${d.get('msg')}

${d.get('name')}`;
  location.href = `mailto:finn.rosner@outlook.com?subject=${encodeURIComponent(d.get('topic'))}&body=${encodeURIComponent(body)}`;
};

const say = (el, de, en) => {
  el.innerHTML = '';
  for (const [lang, text] of [['de', de], ['en', en]]) el.append(Object.assign(document.createElement('span'), { lang, textContent: text }));
};

// chess: mate in one. Squares like "e1"; capital letters are white.
const pzBoard = document.getElementById('pz-board');
if (pzBoard) {
  const puzzles = [
    { pieces: { g1: 'K', e1: 'R', g8: 'k', f7: 'p', g7: 'p', h7: 'p' }, from: 'e1', to: 'e8' },
    { pieces: { g1: 'K', g5: 'N', h8: 'k', g8: 'r', g7: 'p', h7: 'p' }, from: 'g5', to: 'f7' },
    { pieces: { g1: 'K', h6: 'Q', f6: 'B', g8: 'k', f8: 'r', f7: 'p', g6: 'p', h7: 'p' }, from: 'h6', to: 'g7' },
  ];
  const glyph = { k: '\u265A', q: '\u265B', r: '\u265C', b: '\u265D', n: '\u265E', p: '\u265F' };
  const msg = document.getElementById('pz-msg');
  let nr = 0, pos, sel, solved;
  const draw = () => {
    pzBoard.innerHTML = '';
    for (let rank = 8; rank >= 1; rank--) for (let f = 0; f < 8; f++) {
      const sq = 'abcdefgh'[f] + rank, piece = pos[sq], b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', sq + (piece ? ' ' + (piece === piece.toUpperCase() ? 'white ' : 'black ') + piece.toUpperCase() : ''));
      b.className = [(f + rank) % 2 ? 'd' : '', piece ? (piece === piece.toUpperCase() ? 'wh' : 'bk') : '', sq === sel ? 'sel' : '', solved && sq === puzzles[nr].to ? 'ok' : ''].join(' ');
      if (piece) b.textContent = glyph[piece.toLowerCase()] + '\uFE0E';
      b.onclick = () => click(sq);
      pzBoard.append(b);
    }
  };
  const click = sq => {
    if (solved) return;
    const piece = pos[sq];
    if (piece && piece === piece.toUpperCase()) { sel = sq; say(msg, 'Und wohin?', 'Where to?'); }
    else if (sel) {
      if (sel === puzzles[nr].from && sq === puzzles[nr].to) {
        pos[sq] = pos[sel]; delete pos[sel]; solved = true;
        say(msg, 'Schachmatt! Richtig gelöst.', 'Checkmate! Well done.');
      } else say(msg, 'Das ist noch kein Matt. Versuch es noch einmal.', 'That is not mate yet. Try again.');
      sel = null;
    }
    draw();
  };
  const load = () => {
    pos = { ...puzzles[nr].pieces }; sel = null; solved = false;
    document.getElementById('pz-nr').textContent = `(${nr + 1}/${puzzles.length})`;
    say(msg, 'Weiß ist am Zug. Klicke eine Figur, dann das Zielfeld.', 'White to move. Click a piece, then the target square.');
    draw();
  };
  document.getElementById('pz-next').onclick = () => { nr = (nr + 1) % puzzles.length; load(); };
  load();
}

// mini game: connect all districts with one line
const game = document.querySelector('#linegame svg');
if (game) {
  const places = [['Bahnhof', 80, 260], ['Altstadt', 190, 120], ['Hafen', 90, 60], ['Campus', 330, 60], ['Markt', 300, 220], ['Park', 450, 160], ['Werk', 530, 280]];
  const dist = (a, b) => Math.hypot(places[a][1] - places[b][1], places[a][2] - places[b][2]);
  const length = path => path.slice(1).reduce((sum, p, i) => sum + dist(path[i], p), 0);
  // shortest possible line, found by trying every order once
  let best = Infinity;
  (function search(path, rest, len) {
    if (len >= best) return;
    if (!rest.length) { best = len; return; }
    rest.forEach((n, i) => search([...path, n], rest.filter((_, j) => j !== i), len + (path.length ? dist(path[path.length - 1], n) : 0)));
  })([], places.map((_, i) => i), 0);

  const make = (tag, attrs) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  };
  const line = game.appendChild(make('polyline', { points: '' }));
  const score = document.getElementById('linescore');
  let path = [];
  const update = () => {
    line.setAttribute('points', path.map(i => `${places[i][1]},${places[i][2]}`).join(' '));
    game.querySelectorAll('g').forEach((g, i) => g.classList.toggle('on', path.includes(i)));
    const km = n => (n / 100).toFixed(1);
    if (path.length < places.length) say(score, `${path.length} von ${places.length} verbunden, ${km(length(path))} km`, `${path.length} of ${places.length} connected, ${km(length(path))} km`);
    else if (length(path) <= best + .5) say(score, `Perfekt! Kürzeste Linie: ${km(best)} km.`, `Perfect! Shortest line: ${km(best)} km.`);
    else say(score, `Geschafft mit ${km(length(path))} km. Es geht in ${km(best)} km.`, `Done in ${km(length(path))} km. It can be done in ${km(best)} km.`);
  };
  places.forEach(([name, x, y], i) => {
    const g = game.appendChild(make('g', { tabindex: 0, role: 'button', 'aria-label': name }));
    g.append(make('circle', { cx: x, cy: y, r: 16 }), Object.assign(make('text', { x, y: y + 40 }), { textContent: name }));
    const add = () => { if (!path.includes(i)) { path.push(i); update(); } };
    g.onclick = add;
    g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); add(); } };
  });
  document.getElementById('linereset').onclick = () => { path = []; update(); };
  update();
}

{
const E = window.Engine, LEVELS = window.LEVELS, $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const STATIONS = [['Churchgate', 'चर्चगेट', 'Learn the racks.'], ['Marine Lines', 'मरीन लाईन्स', 'Trains leave in order.'], ['Charni Road', 'चर्नी रोड', 'More tins, same trains.'],
  ['Grant Road', 'ग्रँट रोड', 'Some tins come wrapped.'], ['Mumbai Central', 'मुंबई सेंट्रल', 'Wrapped tins and strict trains.'], ['Mahalaxmi', 'महालक्ष्मी', 'One rack is only half height.'],
  ['Lower Parel', 'लोअर परळ', 'Eight colours at once.'], ['Prabhadevi', 'प्रभादेवी', 'Two half racks, strict trains.'], ['Matunga Road', 'माटुंगा रोड', 'Nine colours, many wrapped.'], ['Mahim', 'माहीम', 'Everything together.']];
const TIPS = { 0: 'Tap a rack to lift its top tins, then tap the rack where they should go.', 1: 'Tins only land on the same colour or in an empty rack.', 2: 'Four of a kind makes a full dabba, and it goes straight to the train.',
  12: 'Trains now leave in order. A full dabba waits on its rack until its train is in.', 36: 'Wrapped tins show their colour once nothing sits on top of them.', 60: 'The half rack holds two tins. It can never finish a dabba.' };

/* ---------- saved progress ---------- */
const KEY = 'dabba-line-1';
const isDay = d => /^\d{4}-\d\d-\d\d$/.test(d), int = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
function clean(o) {
  const s = { v: 1, best: {}, daily: {}, rush: 0, muted: false, cur: null, day: null };
  if (!o || typeof o !== 'object') return s;
  for (const [k, r] of Object.entries(o.best || {})) if (int(+k, 0, LEVELS.length - 1) && Array.isArray(r) && int(r[0], 1, 9999) && int(r[1], 1, 3)) s.best[+k] = [r[0], r[1]];
  for (const [k, r] of Object.entries(o.daily || {})) if (isDay(k) && Array.isArray(r) && int(r[0], 1, 9999) && int(r[1], 1, 3)) s.daily[k] = [r[0], r[1]];
  if (int(o.rush, 0, 99999)) s.rush = o.rush;
  s.muted = o.muted === true;
  const c = o.cur, d = o.day;
  if (c && int(c.level, 0, LEVELS.length - 1) && Array.isArray(c.path)) s.cur = c;
  if (d && isDay(d.day) && Array.isArray(d.path)) s.day = d;
  return s;
}
let save; try { save = clean(JSON.parse(localStorage.getItem(KEY))); } catch { save = clean(); }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode: play on without saving */ } };
const dayName = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const pretty = d => { const [y, m, n] = d.split('-').map(Number); return new Date(y, m - 1, n).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); };
function streak() {
  const d = new Date(); let n = 0;
  if (!save.daily[dayName(d)]) d.setDate(d.getDate() - 1);
  while (save.daily[dayName(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
const cleared = i => !!save.best[i];
const nextLevel = () => { for (let i = 0; i < LEVELS.length; i++) if (!cleared(i)) return i; return LEVELS.length - 1; };
const open = i => i <= nextLevel() + 2 || cleared(i);

/* ---------- sound, made in the browser ---------- */
let ac;
function tone(f, at, len, type, vol, to) {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
}
const SOUND = {
  lift: () => tone(1150, 0, .09, 'triangle', .1), drop: n => { for (let i = 0; i < n; i++) { tone(820 - i * 60, i * .05, .16, 'triangle', .16); tone(2140, i * .05, .06, 'sine', .05); } },
  no: () => tone(170, 0, .13, 'square', .05, 110), full: () => { tone(1320, 0, .3, 'sine', .14); tone(1980, .05, .35, 'sine', .08); },
  horn: () => { tone(311, 0, .5, 'sawtooth', .035); tone(392, 0, .5, 'sawtooth', .035); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .11, .4, 'triangle', .13)), end: () => [440, 370, 294].forEach((f, i) => tone(f, i * .16, .35, 'triangle', .13))
};
function play(name, arg) {
  if (save.muted) return;
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); SOUND[name](arg); } catch { /* no audio here */ }
}
function setMuted(m) {
  save.muted = m; store(); $('g-sound').innerHTML = `<svg><use href="#i-${m ? 'mute' : 'sound'}"/></svg>`; $('g-sound').setAttribute('aria-pressed', String(!m)); $('s-sound').textContent = m ? 'Turn sound on' : 'Turn sound off';
}

/* ---------- small helpers ---------- */
let toastTimer;
function toast(t, ms = 2600) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('on'), ms); }
function ask(title, text, yes, no, act, other) {
  $('ask-title').textContent = title; $('ask-text').textContent = text; $('ask-yes').textContent = yes; $('ask-no').textContent = no;
  $('ask-yes').onclick = () => { $('d-ask').close(); act(); }; $('ask-no').onclick = () => { $('d-ask').close(); other && other(); };
  if (!$('d-ask').open) $('d-ask').showModal();
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const t = document.createElement('textarea'); t.value = text; (document.querySelector('dialog[open]') || document.body).append(t); t.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch { /* blocked */ } t.remove(); return ok;
  }
}
const starRow = n => [1, 2, 3].map(k => `<svg class="${k > n ? 'none' : ''}"><use href="#star"/></svg>`).join('');

/* ---------- board ---------- */
let G = null;              // the game in play
let sel = -1, unit = 1, spots = [], racks = [], token = 0;
const tins = new Map();    // tin id -> element
const stage = $('stage');

function layout() {
  if (!G) return;
  const w = stage.clientWidth, h = stage.clientHeight, n = G.s.carts.length;
  if (!w || !h) return;
  let rows = 1, W = 0;
  for (let r = 1; r <= 4; r++) { const per = Math.ceil(n / r), t = Math.min(w / per / 1.34, h / r / 2.92, 128); if (t > W + .5) { W = t; rows = r; } }
  unit = W / 100;
  const per = Math.ceil(n / rows), cw = Math.min(w / per, W * 1.6), ch = Math.min(h / rows, W * 3.1), y0 = (h - ch * rows) / 2;
  spots = G.s.carts.map((_, i) => {
    const r = Math.floor(i / per), inRow = Math.min(per, n - r * per), x0 = (w - cw * inRow) / 2;
    return { x: x0 + cw * (i % per) + (cw - 126 * unit) / 2, y: y0 + ch * r + (ch - 276 * unit) / 2 };
  });
  racks.forEach((b, i) => Object.assign(b.style, { left: spots[i].x + 'px', top: spots[i].y + 'px', width: 126 * unit + 'px', height: 276 * unit + 'px' }));
}
const at = (i, d) => ({ x: spots[i].x + 13 * unit, y: spots[i].y + (252 - 46 * (d + 1)) * unit });
const tr = p => `translate(${p.x}px,${p.y}px)`;

function buildBoard() {
  token++; sel = -1; tins.clear(); stage.textContent = '';
  racks = G.s.carts.map((_, i) => {
    const b = document.createElement('button'); b.className = 'rack'; b.type = 'button'; b.innerHTML = Art.rack(G.s.caps[i]); b.onclick = () => tap(i); stage.append(b); return b;
  });
  layout(); paint();
}
function tinEl(t) {
  const id = t >> 5; let e = tins.get(id);
  if (!e) { e = document.createElement('div'); e.className = 'tin'; e.append(document.createElement('div')); stage.append(e); tins.set(id, e); }
  const face = E.wrapped(t) ? -1 : E.col(t);
  if (e.face !== face) { e.face = face; e.firstChild.innerHTML = Art.tin(face); }
  e.style.width = 100 * unit + 'px'; e.style.height = 46 * unit + 'px';
  return e;
}
/* Draw the current state. `extra` = carriers already loaded by the rules but still on screen. */
function paint(moved = [], extra = []) {
  const seen = new Set(extra.flatMap(l => l.tins.map(t => t >> 5)));
  const put = (t, i, d) => {
    const e = tinEl(t), p = at(i, d), old = e.p; seen.add(t >> 5);
    e.classList.remove('up'); e.style.transform = tr(p); e.style.zIndex = 1; e.p = p;
    const k = moved.indexOf(t);
    if (k >= 0 && old && !still.matches) {
      const top = Math.min(old.y, p.y) - 46 * unit;
      e.style.zIndex = 4;
      e.animate([{ transform: tr({ x: old.x, y: old.y - 15 * unit }) }, { transform: tr({ x: old.x + (p.x - old.x) * .25, y: top }), offset: .35 }, { transform: tr({ x: p.x, y: top }), offset: .65 }, { transform: tr(p) }],
        { duration: 270, delay: (moved.length - 1 - k) * 45, easing: 'ease-in-out', fill: 'backwards' }).onfinish = () => e.style.zIndex = 1;
    }
  };
  extra.forEach(l => l.tins.forEach((t, d) => put(t, l.cart, d)));
  G.s.carts.forEach((c, i) => c.forEach((t, d) => put(t, i, d)));
  for (const [id, e] of tins) if (!seen.has(id)) { e.remove(); tins.delete(id); }
  racks.forEach((b, i) => {
    const c = G.s.carts[i], full = E.complete(c);
    b.classList.toggle('done', full); b.classList.remove('can', 'pulse');
    b.setAttribute('aria-label', `Rack ${i + 1}, ${G.s.caps[i] === 2 ? 'half height, ' : ''}` + (full ? `full dabba for ${DEST[E.col(c[0])].name}, waiting for its train` : c.length ? 'from the top: ' + c.slice().reverse().map(t => E.wrapped(t) ? 'wrapped' : DEST[E.col(t)].name).join(', ') : 'empty'));
    b.setAttribute('aria-pressed', 'false');
  });
  header();
}
function select(i) {
  sel = i;
  const c = G.s.carts[i] || [], run = i < 0 ? 0 : E.runLength(c);
  tins.forEach(e => e.classList.remove('up'));
  if (i >= 0) c.slice(-run).forEach(t => tinEl(t).classList.add('up'));
  racks.forEach((b, j) => { b.classList.remove('pulse'); b.classList.toggle('can', i >= 0 && E.canMove(G.s, i, j)); b.setAttribute('aria-pressed', String(j === i)); });
}
function shake(i) { const b = racks[i]; b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); play('no'); }

function tap(i) {
  if (!G || G.over || G.wait) return;
  const c = G.s.carts[i];
  if (sel < 0) {
    if (!c.length) return;
    if (E.complete(c)) { shake(i); toast(`This one waits for the ${DEST[E.col(c[0])].name} train.`); return; }
    play('lift'); select(i); return;
  }
  if (sel === i) { select(-1); play('lift'); return; }
  if (E.canMove(G.s, sel, i)) { step(sel, i); return; }
  if (c.length && !E.complete(c)) { play('lift'); select(i); return; }
  shake(i); select(-1);
}

function step(i, j, quiet) {
  const r = E.move(G.s, i, j);
  if (!r) return false;
  G.history.push(G.s); G.path.push([i, j]);
  const shown = G.s.sent.length;
  G.s = r.state; sel = -1;
  if (quiet) return true;
  if (G.mode === 'rush' && r.loads.length) { G.history = []; G.path = []; G.score += r.loads.length; G.left += r.loads.length * G.bonus; }
  paint(r.moved, r.loads); play('drop', r.moved.length);
  r.loads.forEach((l, n) => dispatch(l, n, shown + n));
  if (E.solved(G.s)) finish(r.loads.length);
  else { keep(); if (E.legalMoves(G.s).every(m => E.pointless(G.s, ...m))) stuck(); else coach(); }
  return true;
}
const slot = () => G.mode === 'daily' ? 'day' : 'cur';
function keep() {
  if (!G || G.mode === 'rush') return;
  save[slot()] = G.path.length && !G.over ? { level: G.level, day: G.day, path: G.path, helped: G.helped } : null; store();
}

/* ---------- the train ---------- */
const dest = n => G.s.order ? G.s.order[Math.min(n, G.s.order.length - 1)] : null;
const coach1 = () => $('train').clientHeight / 200 * 420 || 200;
const sideCars = () => Math.ceil($('scene').clientWidth / 2 / coach1());
function showTrain(n) { $('train').innerHTML = Art.train(dest(n), sideCars()); $('train').n = n; }
function dispatch(load, n, index) {
  const my = token, lift = still.matches ? 0 : 330 + n * 620;
  setTimeout(() => {
    if (my !== token) return;
    play('full');
    const g = document.createElement('div'), p = spots[load.cart], w = 126 * unit, h = 276 * unit;
    g.className = 'ghost'; g.style.cssText = `width:${w}px;height:${h}px`;
    g.innerHTML = `<svg viewBox="0 0 126 60" style="left:0;top:${10 * unit}px;width:${w}px;height:${60 * unit}px"><use href="#lid"/></svg>`;
    load.tins.forEach((t, d) => {
      const b = document.createElement('div'); b.style.cssText = `position:absolute;left:${13 * unit}px;top:${(252 - 46 * (d + 1)) * unit}px;width:${100 * unit}px;height:${46 * unit}px`;
      b.innerHTML = Art.tin(E.col(t)); g.append(b); const e = tins.get(t >> 5); if (e) { e.remove(); tins.delete(t >> 5); }
    });
    if (still.matches) { showTrain(index + 1); return; }
    $('game').append(g);
    const S = stage.getBoundingClientRect(), R = $('game').getBoundingClientRect(), D = $('scene').getBoundingClientRect();
    const a = { x: p.x + S.left - R.left, y: p.y + S.top - R.top }, b = { x: R.width / 2 - w / 2, y: D.bottom - R.top - h * .68 };
    g.animate([{ transform: tr(a) }, { transform: tr({ x: a.x, y: a.y - 18 * unit }), offset: .25 }, { transform: tr(b) + ' scale(.36)', opacity: 1, offset: .92 }, { transform: tr(b) + ' scale(.3)', opacity: 0 }], { duration: 520, easing: 'ease-in-out' })
      .onfinish = () => { g.remove(); if (my === token) depart(index + 1); };
  }, lift);
}
function depart(n) {
  const my = token, t = $('train'); play('horn');
  const far = $('scene').clientWidth / 2 + (sideCars() + .6) * coach1();
  t.getAnimations().forEach(a => a.cancel());
  t.animate([{ transform: 'none' }, { transform: `translateX(${-far}px)` }], { duration: 430, easing: 'cubic-bezier(.6,0,1,.6)' }).onfinish = () => {
    if (my !== token) return;
    showTrain(n); queue(n);
    t.animate([{ transform: `translateX(${far}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(0,.5,.3,1)' });
  };
}
function queue(n) {
  const rest = G.s.order ? G.s.order.slice(n + 1) : [];
  $('queue').innerHTML = rest.length ? 'Next' + rest.map(Art.chip).join('') : '';
  if (rest.length) { $('queue').setAttribute('role', 'img'); $('queue').setAttribute('aria-label', 'Next trains: ' + rest.map(c => DEST[c].name).join(', ')); }
}

/* ---------- starting, ending ---------- */
function begin(g) {
  G = Object.assign({ history: [], path: [], helped: false, over: false }, g); G.start = G.s;
  document.querySelectorAll('.ghost').forEach(e => e.remove()); $('train').getAnimations().forEach(a => a.cancel());
  $('t-again').lastElementChild.textContent = G.mode === 'rush' ? 'Swap board' : 'Restart'; $('t-hint').hidden = G.mode === 'rush';
  buildBoard(); showTrain(G.s.sent.length); queue(G.s.sent.length); coach();
}
function replay(cur) { for (const m of cur.path) if (!Array.isArray(m) || E.solved(G.s) || !step(m[0], m[1], true)) return false; G.helped = cur.helped === true; return true; }
function startLevel(i) {
  const { state, par } = E.decode(LEVELS[i]), g = () => ({ mode: 'level', level: i, s: state, par }), c = save.cur;
  $('g-title').textContent = 'Stop ' + (i + 1); $('tip').textContent = TIPS[i] || '';
  begin(g()); if (c && c.level === i && c.path.length) resume(c, g);
}
function startDaily() {
  const day = dayName(), { state, par } = E.daily(day), g = () => ({ mode: 'daily', day, s: state, par }), c = save.day;
  $('g-title').textContent = pretty(day); $('tip').textContent = save.daily[day] ? 'Already delivered today. This is practice, your first result stands.' : '';
  begin(g()); if (c && c.day === day && c.path.length) resume(c, g);
}
function resume(c, g) {
  if (!replay(c) || E.solved(G.s)) { save[slot()] = null; store(); begin(g()); return; }
  buildBoard(); showTrain(G.s.sent.length); queue(G.s.sent.length); coach();
}
function startRush() {
  const seed = Math.floor(Math.random() * 1e9), b = E.rush(0, seed);
  $('g-title').textContent = 'Rush hour'; $('tip').textContent = 'Every full dabba buys more time.';
  begin({ mode: 'rush', s: b.state, seed, round: 0, score: 0, left: 60, bonus: 6 });
  clock();
}
function nextRush() {
  G.round++; const b = E.rush(G.round, G.seed);
  G.bonus = Math.max(2, 6 - Math.floor(G.round / 3)); G.s = b.state; G.history = []; G.path = []; $('tip').textContent = '';
  buildBoard(); showTrain(0);
}
let ticker;
function clock() {
  clearInterval(ticker); let last = performance.now();
  ticker = setInterval(() => {
    const now = performance.now(), dt = (now - last) / 1000; last = now;
    if (!G || G.mode !== 'rush' || G.over) { clearInterval(ticker); return; }
    if (G.wait || document.hidden || document.querySelector('dialog[open]')) return;
    G.left -= Math.min(dt, 1); header();
    if (G.left <= 0) endRush();
  }, 200);
}
function endRush() {
  G.over = true; clearInterval(ticker); select(-1); play('end');
  const best = G.score > save.rush; if (best) { save.rush = G.score; store(); }
  $('win-title').textContent = 'Last train gone'; $('win-stars').innerHTML = '';
  $('win-text').textContent = `You sent ${G.score} ${G.score === 1 ? 'dabba' : 'dabbas'}. ` + (best ? 'That is your best rush yet.' : `Your best is ${save.rush}.`);
  buttons('Go again', () => go('rush', true), `Dabba Line, rush hour: ${G.score} dabbas sent.`, null);
}
function finish(loads) {
  if (G.mode === 'rush') { const my = token; G.wait = true; setTimeout(() => { if (my === token) { G.wait = false; nextRush(); } }, still.matches ? 200 : 350 + loads * 400); return; }
  G.over = true;
  const moves = G.path.length, n = E.stars(moves, G.par, G.helped), my = token; let text, next, act, first = false;
  const count = `${moves} moves. A three star run is ${G.par + 2} or fewer`;
  if (G.mode === 'level') {
    const b = save.best[G.level]; save.best[G.level] = b ? [Math.min(b[0], moves), Math.max(b[1], n)] : [moves, n];
    text = count + (G.helped ? ', without hints.' : '.');
    const last = G.level === LEVELS.length - 1; next = last ? 'All stops' : 'Next stop'; const lv = G.level + 1; act = () => last ? go('stops') : openLevel(lv);
    if (last) text += ' That was the last stop on the line.';
  } else {
    first = !save.daily[G.day]; if (first) save.daily[G.day] = [moves, n];
    const k = streak(); text = count + (G.helped ? ', without hints. ' : '. ') + (k > 1 ? `${k} days in a row.` : 'Come back tomorrow for the next one.');
    next = 'Home'; act = () => go('home');
  }
  save[slot()] = null; store();
  const label = G.mode === 'level' ? 'stop ' + (G.level + 1) : pretty(G.day), r = G.mode === 'daily' ? save.daily[G.day] : [moves, n];
  const share = `Dabba Line, ${label}\n${'★'.repeat(r[1])}${'☆'.repeat(3 - r[1])} in ${r[0]} moves` + (G.mode === 'daily' && streak() > 1 ? `\n${streak()} days in a row` : '');
  setTimeout(() => {
    if (my !== token) return;
    play('win'); $('win-title').textContent = n === 3 ? 'Right on time' : n === 2 ? 'Lunch delivered' : 'Got there in the end'; $('win-stars').innerHTML = starRow(n);
    $('win-text').textContent = text; buttons(next, act, share, restart);
  }, still.matches ? 100 : 950 + loads * 620);
}
function buttons(next, act, share, again) {
  $('win-next').textContent = next; $('win-next').onclick = () => { $('d-win').close(); act(); };
  const url = /\.(github\.io|vercel\.app|netlify\.app)$/.test(location.hostname) ? '\n' + location.origin + location.pathname : '';
  $('win-share').textContent = 'Copy result'; $('win-share').onclick = async () => { $('win-share').textContent = await copy(share + url) ? 'Copied' : 'Could not copy'; };
  $('win-again').hidden = !again; $('win-again').onclick = () => { $('d-win').close(); again(); };
  if (!$('d-win').open) $('d-win').showModal();
}
$('d-win').addEventListener('cancel', e => { e.preventDefault(); $('win-next').click(); });

/* ---------- tools ---------- */
function header() {
  if (G.mode === 'rush') { const s = Math.max(0, Math.ceil(G.left)); $('g-count').innerHTML = `${s}s<small>${G.score} sent</small>`; }
  else $('g-count').innerHTML = `${G.path.length} ${G.path.length === 1 ? 'move' : 'moves'}<small>${G.par + 2} for 3 stars</small>`;
  $('t-undo').disabled = !G.history.length || G.over; $('t-again').disabled = G.over || (G.mode !== 'rush' && !G.path.length); $('t-hint').disabled = G.over;
}
function rewind(n) {
  if (!G || G.over || !G.history.length) return;
  while (n-- > 0 && G.history.length) { G.s = G.history.pop(); G.path.pop(); }
  document.querySelectorAll('.ghost').forEach(e => e.remove()); $('train').getAnimations().forEach(a => a.cancel());
  buildBoard(); showTrain(G.s.sent.length); queue(G.s.sent.length); keep(); coach();
}
function restart() {
  if (!G) return;
  if (G.mode === 'rush') {
    if (G.over || G.wait) return;
    if (G.left <= 10) { toast('Not enough time left to swap.'); return; }
    G.left -= 10; toast('New board, 10 seconds gone.'); nextRush(); return;
  }
  const g = { mode: G.mode, level: G.level, day: G.day, s: G.start, par: G.par, helped: G.mode === 'daily' && G.helped };
  save[slot()] = null; store(); begin(g);
}
function hint() {
  if (!G || G.over || G.mode === 'rush') return;
  const r = E.solve(G.s, { weight: 2, limit: 40000 });
  if (r.status === 'solved') { G.helped = true; keep(); point(r.path[0]); toast(`Rack ${r.path[0][0] + 1} to rack ${r.path[0][1] + 1}. Hints cap this run at two stars.`); return; }
  let n = 0;
  for (let k = G.history.length - 1; k >= 0; k--) { n++; if (E.solve(G.history[k], { weight: 2, limit: 40000 }).status === 'solved') break; }
  ask('Wrong platform', `The board can’t be finished from here. It still could ${n === 1 ? 'one move' : n + ' moves'} ago.`, n === 1 ? 'Go back one move' : `Go back ${n} moves`, 'Keep looking', () => { if (G) { G.helped = true; rewind(n); } });
}
function point([i, j]) { select(-1); racks[i].classList.add('pulse'); racks[j].classList.add('pulse'); }
/* The first stop walks a new player through its opening moves. */
function coach() {
  if (!G || G.mode !== 'level' || G.level !== 0 || cleared(0) || G.over) return;
  const r = E.solve(G.s, { weight: 1 }); if (r.path && r.path.length) point(r.path[0]);
}
function stuck() {
  if (G.mode === 'rush') { toast('No moves left. Undo or swap the board.'); return; }
  const my = token;
  setTimeout(() => { if (my === token && G && !G.over && !document.querySelector('dialog[open]')) ask('No moves left', 'Every rack is blocked. Step back and try another way.', 'Undo last move', 'Restart', () => rewind(1), restart); }, still.matches ? 50 : 500);
}

/* ---------- screens ---------- */
let pending = null;
const SCREENS = ['home', 'stops', 'play', 'daily', 'rush'];
function openLevel(i) { pending = i; go('play', true); }
function go(name, force) { if (location.hash.slice(1) === name || (name === 'home' && !location.hash)) { if (force || shown !== name) show(name); } else location.hash = name; }
let shown;
function show(name) {
  shown = name; token++; clearInterval(ticker); G = null;
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
  const id = name === 'home' || name === 'stops' ? name : 'game';
  for (const s of ['home', 'stops', 'game']) $(s).hidden = s !== id;
  if (name === 'home') home(); else if (name === 'stops') stops();
  else if (name === 'daily') startDaily(); else if (name === 'rush') startRush();
  else { const c = save.cur; startLevel(pending ?? (c && int(c.level, 0, LEVELS.length - 1) && open(c.level) ? c.level : nextLevel())); pending = null; }
  if (id !== 'stops') scrollTo(0, 0);
}
function home() {
  const n = Object.keys(save.best).length, c = save.cur, d = save.daily[dayName()], k = streak();
  $('play-note').textContent = c && int(c.level, 0, LEVELS.length - 1) ? `Carry on with stop ${c.level + 1}` : n === LEVELS.length ? 'Every stop cleared' : `Stop ${nextLevel() + 1} of ${LEVELS.length}`;
  $('daily-note').textContent = d ? `Delivered in ${d[0]} moves` : k ? `${k} ${k === 1 ? 'day' : 'days'} in a row so far` : 'New puzzle every day';
  $('rush-note').textContent = save.rush ? `Your best is ${save.rush}` : 'Beat the clock';
}
function stops() {
  const total = Object.values(save.best).reduce((a, b) => a + b[1], 0), nx = nextLevel();
  $('star-total').textContent = `${total} of ${LEVELS.length * 3} stars`;
  $('stop-list').innerHTML = STATIONS.map(([n, hi, about], s) => `<section class="stn"><h3>${n} <span lang="mr">${hi}</span></h3><p>${about}</p><div class="grid">${Array.from({ length: 12 }, (_, k) => {
    const i = s * 12 + k, b = save.best[i], ok = open(i);
    return `<button data-level="${i}" ${ok ? '' : 'disabled'} class="${i === nx && !b ? 'next' : ''}" aria-label="Stop ${i + 1}, ${b ? b[1] + ' stars' : ok ? 'open' : 'locked'}">${i + 1}${b ? `<i>${starRow(b[1])}</i>` : ''}</button>`;
  }).join('')}</div></section>`).join('');
  const e = document.querySelector('.grid .next'); if (e) e.scrollIntoView({ block: 'center' });
}
$('stop-list').onclick = e => { const b = e.target.closest('[data-level]'); if (b && !b.disabled) openLevel(+b.dataset.level); };
function leave() { if (G && G.mode === 'rush' && !G.over && G.score) ask('Leave rush hour?', 'This run will not be saved.', 'Leave', 'Keep going', () => go('home')); else go(G && G.mode === 'level' ? 'stops' : 'home'); }

$('b-play').onclick = () => go('play'); $('b-daily').onclick = () => go('daily'); $('b-rush').onclick = () => go('rush'); $('b-stops').onclick = () => go('stops');
$('b-how').onclick = () => $('d-how').showModal(); $('b-settings').onclick = () => { $('s-msg').textContent = ''; $('s-code').value = ''; $('d-settings').showModal(); };
$('g-back').onclick = leave; $('t-undo').onclick = () => rewind(1); $('t-hint').onclick = hint; $('t-again').onclick = restart;
$('g-sound').onclick = $('s-sound').onclick = () => { setMuted(!save.muted); play('lift'); };
document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go)); document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());

const pack = () => btoa(JSON.stringify({ v: 1, best: save.best, daily: save.daily, rush: save.rush }));
$('s-copy').onclick = async () => { const c = pack(); if (await copy(c)) $('s-msg').textContent = 'Code copied.'; else { $('s-code').value = c; $('s-code').select(); $('s-msg').textContent = 'Copy it from the box below.'; } };
$('s-load').onclick = () => {
  let o; try { o = JSON.parse(atob($('s-code').value.trim())); } catch { /* reported below */ }
  if (!o || o.v !== 1) { $('s-msg').textContent = 'That code doesn’t work. Copy the whole code and try again.'; return; }
  /* keep the better of the two, so loading an old code never loses anything */
  const n = clean(o);
  for (const [k, r] of Object.entries(n.best)) { const b = save.best[k]; save.best[k] = b ? [Math.min(b[0], r[0]), Math.max(b[1], r[1])] : r; }
  save.daily = { ...n.daily, ...save.daily }; save.rush = Math.max(save.rush, n.rush); store(); home(); $('s-code').value = ''; $('s-msg').textContent = 'Progress loaded.';
};
$('s-reset').onclick = () => { $('d-settings').close(); ask('Erase everything?', 'Your stars, daily results and rush best will be gone for good.', 'Erase', 'Keep them', () => { const m = save.muted; save = clean(); save.muted = m; store(); home(); toast('Progress erased.'); }); };

addEventListener('keydown', e => {
  if (!G || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
  const k = e.key.toLowerCase(), n = '1234567890-='.indexOf(k);
  if (n >= 0 && n < racks.length) tap(n); else if (k === 'u') rewind(1); else if (k === 'h') hint(); else if (k === 'r' && !$('t-again').disabled) restart(); else if (k === 'escape') { if (sel >= 0) select(-1); else leave(); }
});
const resized = new ResizeObserver(() => { if (G) { const s = sel; layout(); paint(); showTrain($('train').n || 0); if (s >= 0) select(s); else coach(); } }); resized.observe(stage);
addEventListener('hashchange', () => { const h = location.hash.slice(1); show(SCREENS.includes(h) ? h : 'home'); });
/* A new day while the home screen sits open. */
document.addEventListener('visibilitychange', () => { if (!document.hidden && shown === 'home') home(); });

$('poster').innerHTML = Art.poster(); $('skyline').innerHTML = Art.skyline();
const mini = (...t) => `<svg viewBox="0 0 100 ${t.length * 46}">${t.map((i, k) => `<svg y="${k * 46}" width="100" height="46" style="color:${i < 0 ? '#d9b98a' : DEST[i].c}"><use href="#tin"/></svg>` + (i < 0 ? '' : `<circle cx="50" cy="${k * 46 + 26}" r="13" fill="#fff8e6"/><svg x="41" y="${k * 46 + 17}" width="18" height="18" style="color:${markInk(i)}"><use href="#m${i}"/></svg>`)).join('')}</svg>`;
$('rules').innerHTML = [[mini(0, 0), 'Tap a rack to lift its top tins. Tap another to set them down on the same colour, or in an empty rack.'], [mini(2, 2, 2, 2), 'Four matching tins make a full dabba. It leaves by train and frees the rack.'],
  [mini(4, 6), 'When trains run in order, a dabba finished early sits and waits. Plan for the space.'], [mini(-1), 'Wrapped tins show their colour when they reach the top.']].map(([a, b]) => `<li>${a}<span>${b}</span></li>`).join('');
setMuted(save.muted);
const h0 = location.hash.slice(1); show(SCREENS.includes(h0) ? h0 : 'home');
}

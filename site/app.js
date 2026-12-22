/* Screens, input, saving, missions and sound. */
{
const $ = id => document.getElementById(id), KEY = 'runaway-rickshaw-1', RIDES = Object.keys(Sim.RIDES), UPS = Object.keys(Sim.UPGRADES);
const int = (n, lo, hi, or = lo) => Number.isInteger(n) && n >= lo && n <= hi ? n : or;
const MISSIONS = [
  { text: n => `Travel ${n} m in one run`, goal: l => 600 + 350 * l, run: S => Math.floor(S.p.d) }, { text: n => `Smash ${n} stalls and crates`, goal: l => 12 + 10 * l, sum: 'smash' },
  { text: n => `Do ${n} flips in one run`, goal: l => 2 + l, run: S => S.stats.flips }, { text: n => `Squeeze past ${n} obstacles`, goal: l => 10 + 8 * l, sum: 'near' },
  { text: n => `Earn ${n} coins in one run`, goal: l => 150 + 120 * l, run: S => S.stats.coins }, { text: n => `Bounce off ${n} roofs`, goal: l => 2 + 2 * l, sum: 'bounce' },
  { text: n => `Boost ${n} times in one run`, goal: l => 2 + l, run: S => S.stats.boosts }, { text: n => `Grab ${n} power-ups`, goal: l => 4 + 3 * l, sum: 'powers' },
  { text: n => `Reach a combo of ${n}`, goal: l => 10 + 4 * l, run: S => S.stats.best }];
const pays = l => 120 + 60 * l, GIFTS = [100, 150, 200, 300, 400, 500, 1000];

/* ---------- saving ---------- */
function clean(o) {
  o = o && typeof o === 'object' ? o : {}; const s = { coins: int(o.coins, 0, 1e9), best: int(o.best, 0, 1e7), runs: int(o.runs, 0, 1e9), muted: o.muted === true, up: {}, own: ['auto'], ride: 'auto', gift: { day: '', n: 0 }, mis: [] };
  for (const k of UPS) s.up[k] = int(o.up && o.up[k], 0, Sim.UPGRADES[k].max);
  if (Array.isArray(o.own)) s.own = RIDES.filter(r => r === 'auto' || o.own.includes(r)); if (s.own.includes(o.ride)) s.ride = o.ride;
  if (o.gift && /^\d{4}-\d\d-\d\d$/.test(o.gift.day)) s.gift = { day: o.gift.day, n: int(o.gift.n, 0, 7) };
  if (Array.isArray(o.mis)) for (const m of o.mis) if (m && int(m.i, 0, MISSIONS.length - 1, -1) >= 0 && !s.mis.some(x => x.i === m.i) && s.mis.length < 3) s.mis.push({ i: m.i, l: int(m.l, 0, 999), n: int(m.n, 0, 1e7) });
  for (let i = 0; s.mis.length < 3; i++) if (!s.mis.some(m => m.i === i)) s.mis.push({ i, l: 0, n: 0 });
  return s;
}
let save; try { save = clean(JSON.parse(localStorage.getItem(KEY))); } catch { save = clean(); }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* blocked storage: play on unsaved */ } };
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const num = n => n.toLocaleString('en-IN');

/* ---------- sound: everything is synthesised ---------- */
const Snd = {
  ac: null,
  wake() { if (save.muted) return; try { if (!this.ac) this.build(); if (this.ac.state === 'suspended') this.ac.resume(); } catch { this.ac = null; } },
  build() {
    const a = this.ac = new (window.AudioContext || window.webkitAudioContext)(); this.out = a.createGain(); this.out.gain.value = .75; const lim = a.createDynamicsCompressor(); this.out.connect(lim).connect(a.destination);
    const b = this.noise = a.createBuffer(1, a.sampleRate * .5, a.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
    this.eng = a.createOscillator(); this.eng.type = 'sawtooth'; this.eng.frequency.value = 60; const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; this.engG = a.createGain(); this.engG.gain.value = 0; this.eng.connect(f).connect(this.engG).connect(this.out); this.eng.start(); this.next = 0; this.beat = 0;
  },
  tone(f, at, len, type, v, to) { const a = this.ac, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.0001, at + len); o.connect(g).connect(this.out); o.start(at); o.stop(at + len + .02); },
  hiss(at, len, v, freq) { const a = this.ac, s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter(); s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.0001, at + len); s.connect(f).connect(g).connect(this.out); s.start(at, 0, len); },
  play(k, n = 0) {
    if (save.muted || !this.ac || this.ac.state !== 'running') return; const t = this.ac.currentTime, T = (...x) => this.tone(...x);
    ({ coin: () => T(880 * Math.pow(1.0595, Math.min(12, n)), t, .11, 'square', .035), smash: () => { this.hiss(t, .22, .5, 900); T(190, t, .15, 'square', .1, 60); }, crash: () => { this.hiss(t, .45, .9, 420); T(150, t, .4, 'sawtooth', .22, 38); }, boost: () => { this.hiss(t, .5, .35, 1500); T(190, t, .5, 'sawtooth', .1, 760); },
      flip: () => T(330, t, .3, 'sine', .12, 880), good: () => [660, 880, 1320].forEach((f, i) => T(f, t + i * .06, .16, 'triangle', .12)), near: () => T(1250, t, .1, 'sine', .07, 1900), land: () => { this.hiss(t, .1, .3, 240); T(100, t, .12, 'sine', .22, 50); }, bounce: () => T(240, t, .25, 'triangle', .2, 720),
      power: () => [523, 659, 784, 1047].forEach((f, i) => T(f, t + i * .05, .18, 'square', .06)), moo: () => { T(150, t, .55, 'sawtooth', .13, 118); T(225, t, .5, 'triangle', .1, 175); }, buy: () => [784, 988, 1175, 1568].forEach((f, i) => T(f, t + i * .07, .2, 'triangle', .13)), over: () => [392, 330, 262, 196].forEach((f, i) => T(f, t + i * .15, .3, 'triangle', .15)), tap: () => T(520, t, .06, 'triangle', .1) })[k]();
  },
  /* A small dhol loop with a bright pentatonic line, scheduled a little ahead. */
  tick(run, v, boost) {
    if (!this.ac || this.ac.state !== 'running') return; const a = this.ac, t = a.currentTime;
    this.engG.gain.setTargetAtTime(run && !save.muted ? .05 : 0, t, .08); this.eng.frequency.setTargetAtTime(48 + v * 1.7 + (boost ? 45 : 0), t, .1); if (save.muted) return;
    if (this.next < t) this.next = t + .05; const S = 60 / 118 / 4, N = [0, 3, 5, 7, 10, 12, 15];
    while (this.next < t + .15) {
      const b = this.beat++ % 64, s = b % 16, at = this.next, q = run ? 1 : .55; this.next += S;
      if ([0, 3, 6, 10, 12].includes(s)) this.tone(118, at, .2, 'sine', .3 * q, 46); if ([2, 5, 8, 11, 14, 15].includes(s)) { this.hiss(at, .05, .16 * q, 2600); this.tone(330, at, .06, 'triangle', .07 * q, 240); }
      const root = [110, 110, 98, 130.8][b >> 4]; if (s % 4 === 0 || s === 14) this.tone(root, at, .2, 'triangle', .13 * q);
      const mel = [0, -1, 3, -1, 4, 3, -1, 2, 3, -1, 5, -1, 4, -1, 2, 3][(s + (b >> 5) * 5) % 16]; if (mel >= 0 && (run || b % 2 === 0)) this.tone(root * 4 * Math.pow(2, N[mel] / 12), at, .15, 'square', .02 * q);
    }
  }
};
function soundLabel() { $('b-sound').innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.500h4l5-4.500v14l-5-4.500H4z" fill="currentColor"/><path d="${save.muted ? 'M17 9.500l5 5M22 9.500l-5 5' : 'M16.500 9q2 3 0 6M19.300 6.500q3.700 5.500 0 11'}"/></svg>`; $('b-sound').setAttribute('aria-pressed', String(!save.muted)); $('p-sound').textContent = save.muted ? 'Sound on' : 'Sound off'; }
function mute() { save.muted = !save.muted; store(); soundLabel(); if (save.muted) { if (Snd.ac) Snd.ac.suspend(); } else Snd.wake(); }

/* ---------- state ---------- */
let view, S, screen = 'home', paused = false, slow = 0, acc = 0, last = 0, banked = true, startN, told = {}, garageRide, streakN = 0, streakT = 0, overAt = 0;
const input = { to: null, steer: 0, dive: false }, keys = {};
const parked = () => { S = Sim.create({ seed: 5 }); S.objs = []; S.p.d = 24; S.p.y = Sim.ground(24); S.p.v = 0; };
function show(s) {
  screen = s; document.body.dataset.screen = s; document.querySelectorAll('dialog[open]').forEach(d => d.close()); $('tip').classList.remove('on');
  if (s !== 'run') { parked(); view.reset(); view.mode = s === 'garage' ? 'garage' : 'menu'; view.setRide(save.ride); view.fov = 50; }
  document.querySelectorAll('.bank').forEach(b => b.textContent = num(save.coins)); if (s === 'home') home(); if (s === 'garage') { garageRide = save.ride; garage(); }
}
function home() {
  $('home-best').textContent = save.best ? `Best ${num(save.best)} m` : 'Himalaya to Goa, no brakes'; $('b-gift').classList.toggle('new', giftReady());
  $('b-garage').classList.toggle('new', UPS.some(k => save.up[k] < Sim.UPGRADES[k].max && save.coins >= Sim.cost(k, save.up[k])) || RIDES.some(r => !save.own.includes(r) && save.coins >= Sim.RIDES[r].cost));
}
function start() {
  Snd.wake(); S = Sim.create({ seed: Math.floor(Math.random() * 1e9), up: save.up, ride: save.ride }); banked = false; paused = false; slow = 0; acc = 0; told = {}; overAt = 0; startN = save.mis.map(m => m.n);
  Object.assign(input, { to: null, steer: 0, dive: false }); for (const k in keys) keys[k] = false; view.reset(); view.setRide(save.ride); view.mode = 'run'; document.querySelectorAll('dialog[open]').forEach(d => d.close()); screen = 'run'; document.body.dataset.screen = 'run';
  view.ride.rotation.set(0, 0, 0); lastHud = {}; hud(); if (save.runs < 2) tip(coarse ? 'Drag left or right to steer' : 'Steer with the arrow keys or drag', 3200);
}
const coarse = matchMedia('(pointer: coarse)').matches;
function missionNow(k) { const m = save.mis[k], M = MISSIONS[m.i]; return Math.min(M.goal(m.l), M.run ? M.run(S) : startN[k] + S.stats[M.sum]); }
function bank() {
  if (banked) return null; banked = true; const earned = S.stats.coins, d = Math.floor(S.p.d), done = [];
  save.mis.forEach((m, k) => { const M = MISSIONS[m.i], g = M.goal(m.l), n = missionNow(k); if (n >= g) { done.push([M.text(g), pays(m.l)]); save.coins += pays(m.l); } else if (M.sum) m.n = n; });
  const busy = save.mis.map(x => x.i);
  save.mis = save.mis.map((m, k) => { const M = MISSIONS[m.i]; if (missionNowDone(m, k, M)) { let i = m.i; do i = (i + 1) % MISSIONS.length; while (busy.includes(i)); busy.push(i); return { i, l: m.l + (i < m.i ? 1 : 0), n: 0 }; } return m; });
  const first = d > save.best; if (first) save.best = d; save.coins += earned; save.runs++; store(); return { earned, d, done, first };
}
function missionNowDone(m, k, M) { return (M.run ? M.run(S) : startN[k] + S.stats[M.sum]) >= M.goal(m.l); }
function results(quit) {
  const r = bank(); if (!r) return; $('o-title').textContent = quit ? 'Run ended' : ['Wheels off!', 'What a wreck!', 'End of the road'][save.runs % 3]; $('o-dist').textContent = num(r.d);
  $('o-best').textContent = r.first ? 'New best!' : `Best ${num(save.best)} m`; $('o-best').className = r.first ? 'new' : '';
  $('o-list').innerHTML = r.done.map(([t, p]) => `<li class="done"><span>${t}</span><span>+${p}</span></li>`).join('') + `<li><span>Flips and smashes</span><span>${S.stats.flips} and ${S.stats.smash}</span></li><li><span>Near misses</span><span>${S.stats.near}</span></li>`;
  const total = r.earned + r.done.reduce((a, b) => a + b[1], 0); count($('o-coins'), total); if (!$('d-over').open) $('d-over').showModal(); $('o-again').focus();
}
function count(el, n) { const t0 = performance.now(), f = () => { const k = Math.min(1, (performance.now() - t0) / 700); el.textContent = '+' + num(Math.round(n * k)); if (k < 1) requestAnimationFrame(f); }; f(); }

/* ---------- on-screen words ---------- */
let popT = 0, tipT, toastT, lastHud = {};
function pop(t, big) { const now = performance.now(); if (!big && now - popT < 320) return; popT = now; const e = $('pop'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
function tip(t, ms = 2600) { $('tip').textContent = t; $('tip').classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => $('tip').classList.remove('on'), ms); }
function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 2400); }
const once = (k, t) => { if (!told[k] && save.runs < 3) { told[k] = 1; tip(t); } };
function set(k, v, f) { if (lastHud[k] !== v) { lastHud[k] = v; f(v); } }
function hud() {
  const p = S.p; set('d', Math.floor(p.d), v => $('h-dist').textContent = num(v)); set('c', S.stats.coins, v => $('h-coins').textContent = num(v));
  set('h', p.hearts, v => { $('h-hearts').innerHTML = Array.from({ length: S.maxHearts }, (_, i) => `<svg class="${i < v ? '' : 'gone'}"><use href="#tyre"/></svg>`).join(''); $('h-hearts').setAttribute('aria-label', `${v} of ${S.maxHearts} tyres left`); });
  const m = S.mult(); set('m', m, v => { $('h-mult').classList.toggle('on', v > 1); $('h-mult').firstElementChild.textContent = '×' + v; }); if (m > 1) $('h-mult').lastElementChild.style.transform = `scaleX(${Math.max(0, p.comboT / 4)})`;
  set('b', Math.round((p.boost > 0 ? 1 : p.meter) * 50), v => $('b-act').style.setProperty('--m', v / 50)); const fl = S.jumpable() && p.kite <= 0, rd = p.meter >= 1 && p.boost <= 0;
  set('a', fl ? 'Flip' : 'Boost', v => { $('b-act').firstElementChild.textContent = v; $('b-act').classList.toggle('flip', v === 'Flip'); }); set('r', rd && !fl, v => $('b-act').classList.toggle('ready', v));
  set('p', [['Magnet', p.magnet], ['Shield', p.shield], ['Kite', p.kite]].filter(x => x[1] > 0).map(x => `<span>${x[0]} ${Math.ceil(x[1])}</span>`).join(''), v => $('h-power').innerHTML = v);
}
const COL = { pots: ['#c2542a', '#e58a57'], hay: ['#e9b949', '#f3cf73'], crates: ['#ff9f1c', '#e63946', '#b07a42'], cart: ['#3f9b35', '#ffffff', '#ff4d6d'], gift: ['#ffd23f', '#7c3aed', '#ffffff'] };
function react(e) {
  const p = S.p, x = e.x, y = e.d != null ? Sim.ground(e.d) + 1 : p.y + 1, z = e.d != null ? -e.d : -p.d;
  switch (e.t) {
    case 'coin': streakN = streakT > 0 ? streakN + 1 : 0; streakT = .4; Snd.play('coin', streakN); view.burst(x, y + e.y - 1, z, 2, ['#ffe27a'], 2, 3); break;
    case 'smash': Snd.play('smash'); view.burst(x, y, z, e.big ? 22 : 15, COL[e.k] || ['#94a3b8', '#ffffff', '#ff7a1a'], 9, 9); view.shake = Math.max(view.shake, .45); view.squash = 1; if (e.big) { view.fling(e.k, x, e.d, p.v); pop('Wallop!'); } else if (e.k === 'gift') { pop('Jackpot!', 1); Snd.play('good'); } break;
    case 'crash': Snd.play('crash'); view.burst(x, y, z, 24, ['#ff7a1a', '#1b2030', '#ffd23f'], 10, 10); view.fling(e.k === 'cow' ? 'crates' : e.k, x, e.d, p.v * .4); view.shake = 1.6; view.squash = 1; slow = .22; if (p.hearts === 1) toast('Last tyre!'); try { navigator.vibrate && navigator.vibrate(60); } catch { /* not allowed */ } break;
    case 'shieldBreak': Snd.play('crash'); view.fling(e.k === 'cow' ? 'crates' : e.k, x, e.d, p.v); view.burst(x, y, z, 20, ['#7dd3fc', '#ffffff'], 9, 9); view.shake = .8; pop('Saved!', 1); break;
    case 'near': Snd.play('near'); pop('Close!'); break; case 'flipDone': Snd.play('good'); pop('Flip!', 1); break; case 'flip': Snd.play('flip'); break;
    case 'fumble': Snd.play('crash'); view.shake = .7; view.squash = 1; pop('Bad landing', 1); break; case 'land': Snd.play('land'); view.squash = .8; view.burst(p.x, p.y, -p.d, 8, ['#ffffff'], 5, 3); break;
    case 'slam': Snd.play('land'); view.squash = 1; view.shake = .6; view.burst(p.x, p.y, -p.d, 18, ['#ffffff', '#ffd23f'], 10, 5); break; case 'bounce': Snd.play('bounce'); view.squash = 1; pop('Boing!', 1); break;
    case 'boost': Snd.play('boost'); pop('Boost!', 1); break; case 'mult': pop('Coins ×' + e.n, 1); Snd.play('good'); break; case 'moo': Snd.play('moo'); pop('Moo!', 1); break;
    case 'power': Snd.play('power'); pop({ magnet: 'Magnet!', shield: 'Shield!', kite: 'Kite ride!', rocket: 'Rocket!' }[e.k], 1); break;
    case 'zone': Snd.play('good'); pop(ZONE_NAMES[e.n % 5] + '!', 1); for (const s of [-6, 6]) view.burst(s, p.y + 5, -p.d - 12, 24, ['#ff3d3d', '#ffd23f', '#2f7fd6', '#22c55e', '#ffffff'], 6, 8); break;
    case 'ready': once('boost', coarse ? 'Swipe up to boost' : 'Press space to boost'); break; case 'over': Snd.play('over'); slow = 1.1; overAt = 1.5; break;
  }
}

/* ---------- loop ---------- */
function frame(now) {
  requestAnimationFrame(frame); const real = Math.min(.1, (now - last) / 1000 || 0), dt = Math.min(.05, real); last = now; if (document.hidden) return;
  if (screen === 'run' && !paused) {
    let sp = 1; if (slow > 0) { slow -= dt; sp = .22; } streakT -= dt; acc += dt * sp; input.steer = (keys.right ? 1 : 0) - (keys.left ? 1 : 0); if (input.steer) input.to = null;
    while (acc >= 1 / 120 && !S.over) { acc -= 1 / 120; S.step(1 / 120, input); } if (!S.p.air) { input.dive = !!keys.down; }
    const ev = S.events; S.events = []; ev.forEach(react); if (S.p.kite > 0) { /* nothing to teach up there */ } else if (S.p.air && S.p.airT > .35 && !told.flip) once('flip', coarse ? 'In the air? Swipe up to flip' : 'In the air? Press space to flip'); else if (told.flip && S.p.air && S.p.airT > .5 && S.p.flip === null) once('dive', coarse ? 'Swipe down to slam' : 'Press the down arrow to slam');
    save.mis.forEach((m, k) => { if (!told['m' + k] && missionNowDone(m, k, MISSIONS[m.i])) { told['m' + k] = 1; toast('Mission done: ' + MISSIONS[m.i].text(MISSIONS[m.i].goal(m.l))); } });
    hud(); if (S.over && overAt > 0 && (overAt -= dt) <= 0) results();
  }
  view.draw(S, paused ? 0 : dt * (slow > 0 ? .3 : 1), screen === 'run' ? save.best : 0); if (!paused) view.pace(real * 1000);
  Snd.tick(screen === 'run' && !paused && !S.over, S.p.v, S.p.boost > 0);
}
function pause() { if (screen !== 'run' || paused || S.over) return; paused = true; $('d-pause').showModal(); if (Snd.ac) Snd.ac.suspend(); }
function resume() { if (!paused) return; paused = false; $('d-pause').close(); acc = 0; Snd.wake(); }

/* ---------- input ---------- */
let ptr = null;
$('touch').addEventListener('pointerdown', e => { if (ptr) return; Snd.wake(); ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, base: S.p.x, ay: e.clientY, at: e.timeStamp, used: false }; try { $('touch').setPointerCapture(e.pointerId); } catch { /* synthetic event */ } });
$('touch').addEventListener('pointermove', e => {
  if (!ptr || e.pointerId !== ptr.id) return; const dx = e.clientX - ptr.x, scale = 16 / Math.min(innerWidth, 460); let to = ptr.base + dx * scale; if (Math.abs(to) > Sim.HALF) { ptr.x = e.clientX; ptr.base = to = Math.sign(to) * Sim.HALF; } if (Math.abs(dx) > 4) input.to = to;
  if (e.timeStamp - ptr.at > 220) { ptr.at = e.timeStamp; ptr.ay = e.clientY; ptr.used = false; } const dy = e.clientY - ptr.ay; if (!ptr.used && dy < -42) { ptr.used = true; act(); } if (!ptr.used && dy > 42) { ptr.used = true; if (S.p.air) input.dive = true; }
});
const lift = e => { if (ptr && e.pointerId === ptr.id) { ptr = null; input.to = null; } }; for (const t of ['pointerup', 'pointercancel']) $('touch').addEventListener(t, lift);
function act() { if (screen === 'run' && !paused && !S.act() && !S.p.air && S.p.boost <= 0 && S.p.kite <= 0) pop('Not charged'); }
$('b-act').addEventListener('pointerdown', e => { e.preventDefault(); act(); }); $('b-act').addEventListener('click', e => { if (e.detail === 0 && e.pointerType === '') act(); });
const MAP = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right', ArrowDown: 'down', s: 'down', S: 'down' };
addEventListener('keydown', e => {
  if (screen !== 'run' || document.querySelector('dialog[open]')) return; if (MAP[e.key]) { e.preventDefault(); keys[MAP[e.key]] = true; if (MAP[e.key] === 'down' && S.p.air) input.dive = true; return; }
  if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); if (!e.repeat) act(); } else if (e.key === 'Escape' || e.key === 'p') { e.preventDefault(); pause(); }
});
addEventListener('keyup', e => { if (MAP[e.key]) keys[MAP[e.key]] = false; if (e.key === ' ' && screen === 'run' && !document.querySelector('dialog[open]')) e.preventDefault(); }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); if (Snd.ac) Snd.ac.suspend(); } else if (!paused) Snd.wake(); });
addEventListener('pagehide', () => { if (screen === 'run' && !banked) bank(); }); addEventListener('pageshow', e => { if (e.persisted && screen === 'run' && banked) show('home'); });

/* ---------- garage, missions, gift ---------- */
function garage() {
  const r = garageRide, R = Sim.RIDES[r], own = save.own.includes(r); document.querySelectorAll('.bank').forEach(b => b.textContent = num(save.coins)); $('r-name').textContent = R.name; $('r-about').textContent = R.about;
  $('r-buy').textContent = own ? (save.ride === r ? 'In use' : 'Use this one') : save.coins >= R.cost ? `Buy for ${num(R.cost)}` : `${num(R.cost - save.coins)} coins to go`; $('r-buy').disabled = own ? save.ride === r : save.coins < R.cost;
  $('ups').innerHTML = UPS.map(k => { const U = Sim.UPGRADES[k], l = save.up[k], c = Sim.cost(k, l), max = l >= U.max; return `<li><b>${U.name}</b><p>${U.about}</p><div class="pips" role="img" aria-label="Level ${l} of ${U.max}">${Array.from({ length: U.max }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</div><button data-up="${k}" ${max || save.coins < c ? 'disabled' : ''} aria-label="${max ? U.name + ' is full' : `Upgrade ${U.name} for ${c} coins`}">${max ? 'Full' : `<svg><use href="#coin"/></svg>${num(c)}`}</button></li>`; }).join('');
}
$('ups').onclick = e => { const b = e.target.closest('[data-up]'); if (!b || b.disabled) return; const k = b.dataset.up, c = Sim.cost(k, save.up[k]); if (save.up[k] >= Sim.UPGRADES[k].max || save.coins < c) return; save.coins -= c; save.up[k]++; store(); Snd.wake(); Snd.play('buy'); view.pop = 1; garage(); const n = document.querySelector(`[data-up="${k}"]`); if (n && !n.disabled) n.focus({ preventScroll: true }); };
const turn = n => { garageRide = RIDES[(RIDES.indexOf(garageRide) + n + RIDES.length) % RIDES.length]; view.setRide(garageRide); Snd.wake(); Snd.play('tap'); garage(); }; $('r-prev').onclick = () => turn(-1); $('r-next').onclick = () => turn(1);
$('r-buy').onclick = () => { const r = garageRide, c = Sim.RIDES[r].cost; if (!save.own.includes(r)) { if (save.coins < c) return; save.coins -= c; save.own.push(r); Snd.wake(); Snd.play('buy'); view.pop = 1; } save.ride = r; store(); garage(); };
function missions() { $('m-list').innerHTML = save.mis.map(m => { const M = MISSIONS[m.i], g = M.goal(m.l), n = M.run ? 0 : Math.min(g, m.n); return `<li><span>${M.text(g)}</span><em><svg><use href="#coin"/></svg>${pays(m.l)}</em>${M.sum ? `<div class="meter" role="img" aria-label="${n} of ${g}"><i style="transform:scaleX(${n / g})"></i></div>` : ''}</li>`; }).join(''); $('d-missions').showModal(); }
const giftReady = () => dayKey() > save.gift.day;
function giftStep() { const y = new Date(); y.setDate(y.getDate() - 1); return save.gift.day === dayKey(y) ? save.gift.n % 7 : 0; }
function gift() { const ready = giftReady(), n = ready ? giftStep() : save.gift.n; $('g-days').innerHTML = GIFTS.map((g, i) => `<li class="${i < n ? 'got' : ready && i === n ? 'now' : ''}">Day ${i + 1}<b>${g}</b></li>`).join(''); $('g-text').textContent = ready ? 'Come back every day and it grows. Miss a day and it starts over.' : 'Collected. The next one opens tomorrow.'; $('g-claim').textContent = ready ? `Collect ${GIFTS[n]}` : 'Close'; if (!$('d-gift').open) $('d-gift').showModal(); }
$('g-claim').onclick = () => { if (giftReady()) { const n = giftStep(); save.coins += GIFTS[n]; save.gift = { day: dayKey(), n: n + 1 }; store(); Snd.wake(); Snd.play('buy'); view.pop = 1; document.querySelectorAll('.bank').forEach(b => b.textContent = num(save.coins)); home(); gift(); } else $('d-gift').close(); };

$('b-play').onclick = $('o-again').onclick = start; $('b-garage').onclick = $('o-garage').onclick = () => { Snd.wake(); show('garage'); }; $('b-missions').onclick = missions; $('b-gift').onclick = gift; $('b-sound').onclick = $('p-sound').onclick = mute; $('b-pause').onclick = pause;
$('p-go').onclick = resume; $('d-pause').addEventListener('cancel', e => { e.preventDefault(); resume(); }); $('p-quit').onclick = () => { paused = false; $('d-pause').close(); S.over = true; Snd.wake(); results(true); };
$('o-home').onclick = () => show('home'); $('d-over').addEventListener('cancel', e => { e.preventDefault(); show('home'); }); document.querySelectorAll('[data-home]').forEach(b => b.onclick = () => show('home')); document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());

try {
  view = new View($('c')); soundLabel(); show('home'); addEventListener('resize', () => view.resize()); $('c').addEventListener('webglcontextlost', e => { e.preventDefault(); pause(); }); requestAnimationFrame(frame);
  window.RR = { get S() { return S; }, get save() { return save; }, view };
} catch (e) { console.error(e); $('fail').hidden = false; }
}

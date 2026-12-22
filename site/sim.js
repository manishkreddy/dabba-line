/* Runaway Rickshaw: the rules, with no drawing. window.Sim in the page, module.exports in Node.
   d = metres down the road, x = across it (-6..6), y = height. */
(function (root) {
  const G = 24, HALF = 6.1, LANES = [-5, -2.5, 0, 2.5, 5], ZONE = 700, ZONES = 5;
  const HARD = {
    rock: { w: 1.1, l: 1, top: 1.7 }, truck: { w: 1.25, l: 3, top: 3 }, cow: { w: .9, l: 1.2, top: 1.6 },
    barrier: { w: 1.2, l: .4, top: 1.1 }, bus: { w: 1.3, l: 4, top: 3.2 }
  };
  const SOFT = { pots: { w: 1.1, l: .8, top: 1.4 }, hay: { w: 1.2, l: 1.1, top: 1.8 }, crates: { w: 1.1, l: .9, top: 1.9 }, cart: { w: 1.2, l: 1.2, top: 2 }, gift: { w: 1.25, l: 2.4, top: 2.6 } };
  const SIZE = Object.assign({ ramp: { w: 1.9, l: 4.5, top: 0 } }, HARD, SOFT);
  const POWER = ['magnet', 'shield', 'kite', 'rocket'];
  const UPGRADES = {
    armour: { name: 'Spare tyres', about: 'Take one more crash per run.', max: 3, base: 400, grow: 2.6 },
    boost: { name: 'Bigger engine', about: 'Boost lasts longer.', max: 6, base: 80, grow: 1.7 },
    wings: { name: 'Roof wings', about: 'Glide further off every jump.', max: 6, base: 70, grow: 1.7 },
    magnet: { name: 'Coin magnet', about: 'Pull coins from further away.', max: 6, base: 60, grow: 1.7 },
    luck: { name: 'Lucky lemon', about: 'Power-ups last longer and turn up more often.', max: 6, base: 90, grow: 1.7 }
  };
  const RIDES = {
    auto: { name: 'Auto-rickshaw', about: 'Light and quick to turn.', cost: 0, turn: 1.1 },
    taxi: { name: 'Bombay taxi', about: 'Near misses fill the boost twice as fast.', cost: 1500, near: 2 },
    lorry: { name: 'Painted lorry', about: 'Starts each run with one extra crash.', cost: 4000, hearts: 1, turn: .9 },
    elephant: { name: 'Festival elephant', about: 'Every coin counts double.', cost: 9000, coin: 2 }
  };
  const cost = (k, lv) => Math.round(UPGRADES[k].base * Math.pow(UPGRADES[k].grow, lv) / 10) * 10;

  const ease = d => Math.min(1, Math.max(0, (d - 10) / 60));
  const ground = d => -.13 * d + ease(d) * (3.2 * Math.sin(d / 34) + 1.6 * Math.sin(d / 13.7 + 1));
  const slope = d => (ground(d + .2) - ground(d - .2)) / .4;
  const zoneAt = d => Math.floor(Math.max(0, d) / ZONE) % ZONES;

  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  function create(opt = {}) {
    const up = Object.assign({ armour: 0, boost: 0, wings: 0, magnet: 0, luck: 0 }, opt.up), ride = RIDES[opt.ride] || RIDES.auto, r = rng(opt.seed || 1);
    const p = { d: 0, x: 0, y: ground(0), v: 12, vy: 0, vx: 0, air: false, airT: 0, flip: null, dived: false, boost: 0, meter: .35, hearts: 2 + up.armour + (ride.hearts || 0), inv: 0, magnet: 0, shield: 0, kite: 0, combo: 0, comboT: 0 };
    const S = { p, objs: [], rows: [], events: [], over: false, t: 0, next: 55, lane: 2, soft: 0, id: 0, zone: 0,
      stats: { coins: 0, smash: 0, near: 0, flips: 0, boosts: 0, air: 0, bounce: 0, powers: 0, best: 0 } };
    S.maxHearts = p.hearts;
    const emit = (t, o) => S.events.push(Object.assign({ t }, o));
    const add = (k, x, d, extra) => { const o = Object.assign({ id: ++S.id, k, x, d, y: 0, hit: false }, extra); S.objs.push(o); return o; };
    const pick = a => a[Math.floor(r() * a.length)];
    const cruise = d => 22 + 22 * (1 - Math.exp(-d / 3000)) + d / 700 + Math.max(0, d - 3000) / 420;
    const mult = () => Math.min(5, 1 + Math.floor(p.combo / 5));
    const combo = n => { const m = mult(); p.combo += n; p.comboT = 4; S.stats.best = Math.max(S.stats.best, p.combo); if (mult() > m) emit('mult', { n: mult() }); };
    const fill = n => { const was = p.meter; p.meter = Math.min(1, p.meter + n); if (was < 1 && p.meter >= 1) emit('ready'); };

    function coins(x0, x1, d0, d1, y) { const n = Math.max(3, Math.round((d1 - d0) / 2.6)); for (let i = 0; i < n; i++) { const t = (i + .5) / n, e = t * t * (3 - 2 * t); add('coin', x0 + (x1 - x0) * e, d0 + (d1 - d0) * t, { y: typeof y === 'function' ? y(t) : y || .8 }); } }

    function row() {
      const d = S.next, z = zoneAt(d), hardness = Math.min(1, d / 3500), old = S.lane, gap = cruise(d) * Math.max(.4, 1.1 - d / 7500);
      /* The open lane drifts by one or two lanes a row, so there is always a way through. */
      const step = r() < .25 ? 0 : r() < .8 - .3 * hardness ? 1 : 2; S.lane = Math.max(0, Math.min(4, old + (r() < .5 ? -step : step)));
      const safe = LANES[S.lane], roll = r(); let quiet = S.soft > 0; if (quiet) S.soft--;
      S.rows.push({ d, lane: S.lane });
      if (r() < .62) coins(LANES[old], safe, d - gap * .75, d - gap * .1);
      if (!quiet && roll < .13 && d > 110) {
        add('ramp', safe, d); const v = cruise(d), top = v * .4; coins(safe, safe, d + 6, d + 6 + v * .85, t => 2 + top * t * .85 - 9 * t * t); S.soft = 2;
      } else if (roll < .19 + up.luck * .012) {
        add(pick(POWER), safe, d, { y: 1 }); quiet || block(1, safe, d, z);
      } else if (roll < .25) {
        add('gift', LANES[(S.lane + 1 + Math.floor(r() * 4)) % 5], d);
      } else block(1 + Math.floor(r() * (2 + 2.1 * hardness + Math.min(1, Math.max(0, d - 3500) / 3000))), safe, d, z, quiet);
      S.next = d + gap;
    }
    function block(n, safe, d, z, quiet) {
      const free = LANES.filter(l => l !== safe);
      for (let i = 0; i < n && free.length; i++) {
        const x = free.splice(Math.floor(r() * free.length), 1)[0];
        const soft = quiet || r() < .5 - .2 * Math.min(1, d / 3500);
        const k = soft ? pick(['pots', 'hay', 'crates', 'cart']) : pick([['rock', 'rock', 'barrier'], ['rock', 'truck', 'cow'], ['rock', 'truck', 'cow'], ['truck', 'bus', 'barrier', 'cow'], ['truck', 'barrier', 'cow']][z]);
        add(k, x, d, { kick: 0 });
      }
    }
    function surface(d, x) {
      let y = ground(d);
      for (const o of S.objs) if (o.k === 'ramp' && Math.abs(x - o.x) < 2.3 && d > o.d - 4.5 && d < o.d + 4.5) y = Math.max(y, ground(d) + (d - o.d + 4.5) * .37);
      return y;
    }
    function smash(o, big) { o.hit = true; S.stats.smash++; const n = o.k === 'gift' ? 25 : big ? 6 : 3; pay(n); combo(1); fill(o.k === 'gift' ? .15 : .06); emit('smash', { k: o.k, x: o.x, d: o.d, n, big }); }
    function pay(n) { S.stats.coins += n * mult() * (ride.coin || 1); }
    function crash(o) {
      o.hit = true; if (p.shield > 0) { p.shield = 0; p.inv = 1; emit('shieldBreak', { k: o.k, x: o.x, d: o.d }); return; }
      p.hearts--; p.v *= .45; p.inv = 1.7; p.combo = 0; p.flip = null; emit('crash', { k: o.k, x: o.x, d: o.d });
      if (p.hearts <= 0) { S.over = true; emit('over'); }
    }

    S.act = () => {
      if (S.over || p.kite > 0) return false;
      if (p.air && p.airT > .06) { if (p.flip === null) { p.flip = 0; emit('flip'); return true; } return false; }
      if (p.meter >= 1 && p.boost <= 0) { p.meter = 0; p.boost = 2.2 + .35 * up.boost; S.stats.boosts++; emit('boost'); return true; }
      return false;
    };
    S.jumpable = () => p.air && p.airT > .06;
    S.mult = mult;
    /* input: { steer: -1..1, to: x to head for or null, dive: bool } */
    S.step = (dt, input) => {
      if (S.over) return; S.t += dt;
      while (S.next < p.d + 240) row();
      const target = cruise(p.d) * (p.boost > 0 ? 1.55 : 1); p.v += (target - p.v) * Math.min(1, dt * (p.boost > 0 ? 3 : .9));
      for (const k of ['boost', 'inv', 'magnet', 'shield']) if (p[k] > 0) { p[k] = Math.max(0, p[k] - dt); if (k === 'boost' && !p[k]) p.inv = Math.max(p.inv, .5); }
      if (p.comboT > 0 && (p.comboT -= dt) <= 0) { p.combo = 0; emit('comboEnd'); }
      const lat = 17 * (ride.turn || 1) * (p.air ? .85 : 1);
      const want = input.to != null ? Math.max(-lat, Math.min(lat, (input.to - p.x) * 14)) : (input.steer || 0) * lat * .8;
      p.vx += (want - p.vx) * Math.min(1, dt * 16); p.x += p.vx * dt;
      if (Math.abs(p.x) > HALF) { p.x = Math.sign(p.x) * HALF; p.vx = 0; }
      const from = p.d; p.d += p.v * dt;
      const floor = surface(p.d, p.x), was = p.y;
      if (p.kite > 0) {
        p.kite -= dt; p.y += (ground(p.d) + 7 - p.y) * Math.min(1, dt * 5); p.air = true; p.airT = 1; p.vy = 0; p.flip = null;
        if (p.kite <= 0) { p.kite = 0; p.inv = Math.max(p.inv, 1.2); }
      } else {
        const dive = input.dive && p.air; if (dive) p.dived = true;
        p.vy -= G * (dive ? 3.4 : p.vy < slope(p.d) * p.v ? .8 - .045 * up.wings : 1) * dt; p.y += p.vy * dt;
        if (p.y <= floor + (p.air ? 0 : .015)) {
          if (p.air) land(floor);
          p.y = floor; p.vy = Math.max(p.vy, (floor - was) / dt); if (!isFinite(p.vy)) p.vy = 0; p.vy = Math.min(p.vy, p.v * .4); p.air = false; p.airT = 0;
        } else { if (!p.air) { p.air = true; p.airT = 0; } p.airT += dt; if (p.airT > .25) S.stats.air += dt; }
      }
      if (p.flip !== null && (p.flip += dt / .6) >= 1) { p.flip = null; S.stats.flips++; combo(2); fill(.3); pay(5); emit('flipDone'); }
      touch(from);
      const z = Math.floor(p.d / ZONE); if (z > S.zone) { S.zone = z; pay(20); emit('zone', { n: z }); }
    };
    function land() {
      if (p.flip !== null) { if (p.flip < .7) { p.v *= .6; p.combo = 0; emit('fumble'); } else { S.stats.flips++; combo(2); fill(.3); emit('flipDone'); } p.flip = null; }
      if (p.dived && p.airT > .3) { fill(.06); for (const o of S.objs) if (!o.hit && SOFT[o.k] && Math.abs(o.d - p.d) < 6 && Math.abs(o.x - p.x) < 4) smash(o); emit('slam'); }
      else if (p.airT > .3) emit('land'); p.dived = false;
    }
    function touch(from) {
      const pull = p.magnet > 0 ? 9 : 1.3 + .38 * up.magnet;
      for (const o of S.objs) {
        if (o.hit) continue;
        if (o.k === 'coin') {
          const dx = o.x - p.x, dd = o.d - p.d, dy = ground(o.d) + o.y - p.y - .8;
          if (dd < 1.4 && dd > -(p.d - from) - 1.4 && Math.abs(dx) < pull && Math.abs(dy) < pull + 1) { o.hit = true; pay(1); fill(.006); emit('coin', { x: o.x, d: o.d, y: o.y }); }
          continue;
        }
        if (o.k === 'ramp') continue;
        const isPower = POWER.includes(o.k), s = SIZE[o.k] || { w: 1, l: 1, top: 3 }, dx = Math.abs(o.x - p.x), h = p.y - ground(o.d);
        if (o.d + s.l < from - 1.2) { if (HARD[o.k] && !o.near) { o.near = true; if (dx < s.w + 1.75 && h < s.top + 1.2 && p.inv <= 0) { S.stats.near++; combo(1); fill(.1 * (ride.near || 1)); emit('near', { x: o.x }); } } continue; }
        if (o.d - s.l > p.d + 1.2 || dx > s.w + .72) continue;
        if (isPower) { if (h < 3.2) { o.hit = true; power(o.k); } continue; }
        if (h > s.top) continue;
        if (p.kite > 0) continue;
        if (p.air && p.vy < 0 && h > s.top - .9 && o.k !== 'barrier') { p.vy = 12; p.airT = .07; p.flip = null; p.dived = false; p.y = Math.max(p.y, ground(o.d) + s.top + .05); S.stats.bounce++; combo(2); fill(.12); emit('bounce', { x: o.x, d: o.d }); if (SOFT[o.k]) smash(o); else o.near = true; continue; }
        if (SOFT[o.k]) { smash(o); continue; }
        if (p.inv > 0 && p.boost <= 0) continue;
        if (o.k === 'cow' && p.boost > 0) { o.near = true; p.y += .1; p.vy = 14; p.air = true; p.airT = .07; combo(1); emit('moo'); continue; }
        if (p.boost > 0) { smash(o, true); continue; }
        if (p.air && h > s.top - .35) { continue; }
        crash(o); if (S.over) return;
      }
      if (S.objs.length && S.objs[0].d < p.d - 30) { S.objs = S.objs.filter(o => o.d > p.d - 25); S.rows = S.rows.filter(o => o.d > p.d - 25); }
    }
    function power(k) {
      S.stats.powers++; const len = 6 + up.luck; combo(1); emit('power', { k });
      if (k === 'magnet') p.magnet = len + 2; if (k === 'shield') p.shield = len + 8; if (k === 'rocket') { p.boost = 2.5 + .35 * up.boost; }
      if (k === 'kite') { p.kite = Math.min(8, len * .75); const L = p.kite * cruise(p.d); let x = p.x; for (let d = p.d + 25; d < p.d + L; d += 40) { const n = pick(LANES); coins(x, n, d, d + 40, 7.8); x = n; } S.objs.sort((a, b) => a.d - b.d); }
    }
    for (let i = 0; i < 6; i++) row();
    return S;
  }
  const api = { create, ground, slope, zoneAt, cost, rng, HARD, SOFT, SIZE, POWER, UPGRADES, RIDES, LANES, ZONE, ZONES, HALF };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Sim = api;
})(this);

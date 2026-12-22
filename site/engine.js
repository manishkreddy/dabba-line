/* Dabba Line rules, solver and generator. Plain script: window.Engine in the page, module.exports in Node.
   A tin is an integer: colour (bits 0-3), wrapped flag (bit 4), id (bits 5+).
   A state is { carts: [[tin, ...bottom to top]], caps: [4 | 2], order: [colour...] | null, sent: [colour...] } */
(function (root) {
  const FULL = 4, WRAP = 16;
  const col = t => t & 15;
  const wrapped = t => (t & WRAP) !== 0;

  const clone = s => ({ carts: s.carts.map(c => c.slice()), caps: s.caps, order: s.order, sent: s.sent.slice() });

  function complete(cart) {
    return cart.length === FULL && cart.every(t => col(t) === col(cart[0]));
  }
  function runLength(cart) {
    if (!cart.length) return 0;
    const c = col(cart[cart.length - 1]);
    let n = 1;
    while (n < cart.length) {
      const t = cart[cart.length - 1 - n];
      if (col(t) !== c || wrapped(t)) break;
      n++;
    }
    return n;
  }
  function canMove(s, i, j) {
    if (i === j) return false;
    const a = s.carts[i], b = s.carts[j];
    if (!a || !b || !a.length || complete(a) || b.length >= s.caps[j]) return false;
    return !b.length || col(b[b.length - 1]) === col(a[a.length - 1]);
  }
  const nextTrain = s => s.order ? s.order[s.sent.length] : null;

  /* Lift the lid off newly exposed tins, then load every carrier whose train is in. */
  function settle(s) {
    const loads = [];
    for (const c of s.carts) {
      if (complete(c)) for (let k = 0; k < c.length; k++) c[k] &= ~WRAP;
      else if (c.length) c[c.length - 1] &= ~WRAP;
    }
    for (let again = true; again;) {
      again = false;
      for (let i = 0; i < s.carts.length; i++) {
        const c = s.carts[i];
        if (!complete(c)) continue;
        if (s.order && nextTrain(s) !== col(c[0])) continue;
        loads.push({ cart: i, colour: col(c[0]), tins: c.slice() });
        s.sent.push(col(c[0]));
        s.carts[i] = [];
        again = true;
        break;
      }
    }
    return loads;
  }
  function move(s, i, j) {
    if (!canMove(s, i, j)) return null;
    const n = clone(s), a = n.carts[i], b = n.carts[j];
    const k = Math.min(runLength(a), n.caps[j] - b.length);
    const moved = a.splice(a.length - k, k);
    for (const t of moved) b.push(t);
    return { state: n, moved, loads: settle(n) };
  }
  const solved = s => s.carts.every(c => !c.length);
  function legalMoves(s) {
    const out = [];
    for (let i = 0; i < s.carts.length; i++) for (let j = 0; j < s.carts.length; j++)
      if (canMove(s, i, j)) out.push([i, j]);
    return out;
  }
  /* Shuffling a one-colour stack into an equal empty cart changes nothing. */
  function pointless(s, i, j) {
    const a = s.carts[i];
    return !s.carts[j].length && runLength(a) === a.length && a.length <= s.caps[j] && s.caps[j] <= s.caps[i];
  }

  const key = s => s.carts.map((c, i) => s.caps[i] + String.fromCharCode(...c.map(t => 65 + (t & 31)))).sort().join('/');
  function estimate(s) {
    let h = 0; const base = {};
    for (const c of s.carts) {
      if (!c.length) continue;
      const b = col(c[0]);
      if (base[b]) h++;
      base[b] = 1;
      for (let k = 1; k < c.length; k++) if (col(c[k]) !== col(c[k - 1])) h++;
    }
    return h;
  }
  /* Weighted A*. status: 'solved' | 'dead' (proved, whole space searched) | 'limit'. */
  function solve(start, opt) {
    const weight = opt && opt.weight || 1.5, limit = opt && opt.limit || 60000;
    if (solved(start)) return { status: 'solved', path: [], nodes: 0 };
    const buckets = [], best = new Map();
    const push = n => { const f = Math.round(n.g + weight * n.h); (buckets[f] = buckets[f] || []).push(n); };
    best.set(key(start), 0);
    push({ s: start, g: 0, h: estimate(start), p: null, m: null });
    let nodes = 0;
    for (let f = 0; f < buckets.length;) {
      const q = buckets[f];
      if (!q || !q.length) { f++; continue; }
      const n = q.pop();
      if (best.get(key(n.s)) < n.g) continue;
      if (++nodes > limit) return { status: 'limit', path: null, nodes };
      for (const [i, j] of legalMoves(n.s)) {
        if (pointless(n.s, i, j)) continue;
        const r = move(n.s, i, j), g = n.g + 1, k = key(r.state);
        if (best.has(k) && best.get(k) <= g) continue;
        best.set(k, g);
        const child = { s: r.state, g, h: estimate(r.state), p: n, m: [i, j] };
        if (solved(r.state)) {
          const path = [];
          for (let x = child; x.p; x = x.p) path.unshift(x.m);
          return { status: 'solved', path, nodes };
        }
        push(child);
        const cf = Math.round(g + weight * child.h);
        if (cf < f) f = cf;
      }
    }
    return { status: 'dead', path: null, nodes };
  }

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shuffle(a, r) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  /* spec: { n colours, spare: [caps], ordered, wrap: 0..1 }. Only returns boards the solver finished. */
  function generate(spec, seed) {
    for (let k = 0; k < 400; k++) {
      const r = rng(seed + k * 7919);
      const colours = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8], r).slice(0, spec.n);
      const bag = shuffle(colours.flatMap(c => [c, c, c, c]), r);
      const carts = [];
      for (let i = 0; i < spec.n; i++) carts.push(bag.slice(i * 4, i * 4 + 4));
      if (carts.some(complete)) continue;
      const s = build(carts.map(c => c.map((t, d) => d < 3 && r() < (spec.wrap || 0) ? t | WRAP : t)),
        spec.spare, spec.ordered ? shuffle(colours.slice(), r) : null);
      const sol = solve(s, { weight: spec.weight || 1.6, limit: spec.limit || 25000 });
      if (sol.status === 'solved') return { state: s, par: sol.path.length, path: sol.path, nodes: sol.nodes };
    }
    return null;
  }
  function build(carts, spare, order) {
    let id = 1;
    const s = {
      carts: carts.map(c => c.map(t => t & 31 | id++ << 5)).concat(spare.map(() => [])),
      caps: carts.map(() => FULL).concat(spare), order, sent: []
    };
    return s;
  }
  /* Text form: "0123,4a21|42|3012|17" = carts (a-i wrapped), spare caps, train order, par. */
  function encode(s, par) {
    const full = s.carts.filter(c => c.length);
    return [full.map(c => c.map(t => wrapped(t) ? String.fromCharCode(97 + col(t)) : col(t)).join('')).join(','),
      s.caps.slice(full.length).join(''), s.order ? s.order.join('') : '', par].join('|');
  }
  function decode(str) {
    const [c, spare, order, par] = str.split('|');
    const carts = c.split(',').map(x => [...x].map(ch => ch >= 'a' ? ch.charCodeAt(0) - 97 | WRAP : +ch));
    return { state: build(carts, [...spare].map(Number), order ? [...order].map(Number) : null), par: +par };
  }
  const daySeed = d => { const [y, m, day] = d.split('-').map(Number); return (y * 372 + m * 31 + day) * 104729; };
  const daily = d => generate({ n: 7, spare: [4, 4], ordered: true, wrap: 0.2 }, daySeed(d));
  const rush = (round, seed) => generate({ n: Math.min(3 + Math.floor(round / 2), 6), spare: [4, 4], ordered: false, wrap: 0, weight: 2.5 }, seed + round * 15485863);
  const stars = (moves, par, helped) => {
    const n = moves <= par + 2 ? 3 : moves <= Math.ceil(par * 1.4) + 1 ? 2 : 1;
    return helped ? Math.min(n, 2) : n;
  };

  const api = { col, wrapped, clone, complete, runLength, canMove, move, solved, legalMoves, pointless, nextTrain, solve, generate, encode, decode, daily, rush, stars, FULL };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(this);

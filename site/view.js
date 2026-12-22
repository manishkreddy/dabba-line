/* Draws the sim: endless curved world, vehicles, particles and camera. */
(function () {
  const T = THREE, Z = Sim.ZONE;
  const LOOK = [
    { sky: ['#2f7fd6', '#d3edff'], ground: '#f2f8ff', side: '#dcebfa', road: '#8c9bb0', edge: '#ffffff', sun: '#fff4e0', sunK: 2.5, hemi: 1.35, decor: [['snowpine', .5], ['icerock', .2], ['flags', .12]], far: 'peak' },
    { sky: ['#1f93c9', '#e7f7d3'], ground: '#63bf4f', side: '#7ed063', road: '#c98f5c', edge: '#e9c08e', sun: '#fff0c8', sunK: 2.6, hemi: 1.2, decor: [['tea', .45], ['pine', .3], ['hut', .1]] },
    { sky: ['#ef7a45', '#ffe0a3'], ground: '#f0b45f', side: '#f7c67a', road: '#d4894a', edge: '#ffe2ad', sun: '#ffd9a0', sunK: 2.8, hemi: 1.1, decor: [['cactus', .4], ['camel', .14], ['fort', .08]] },
    { sky: ['#3557b7', '#ffb98a'], ground: '#b9aa9c', side: '#cdbfb0', road: '#4a5060', edge: '#ffd23f', sun: '#ffcfa6', sunK: 2.5, hemi: 1.25, decor: [['house1', .3], ['house2', .26], ['house3', .2], ['house4', .24], ['lamp', .3]] },
    { sky: ['#0fa3d8', '#d6fbf4'], ground: '#ffe3a1', side: '#ffecc0', road: '#e0b06a', edge: '#ffffff', sun: '#fff6dc', sunK: 2.7, hemi: 1.35, decor: [['palm', .45], ['brolly', .3], ['boat', .1]] }];
  const NAMES = ['Himalaya', 'Tea hills', 'Thar desert', 'Mumbai lanes', 'Goa beach'];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bend = { value: new T.Vector2(0, -.0011) };
  function bendy(m) {
    m.onBeforeCompile = s => { s.uniforms.uBend = bend; s.vertexShader = 'uniform vec2 uBend;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n float bz = max(0., -mvPosition.z - 12.); mvPosition.xy += uBend * bz * bz; gl_Position = projectionMatrix * mvPosition;'); };
    return m;
  }
  const mat = bendy(new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  const tintMat = bendy(new T.MeshLambertMaterial({ flatShading: true }));

  function sideY(x, d) { const a = Math.max(0, Math.abs(x) - 8); return Sim.ground(d) - .1 + a * (.1 + .09 * Math.sin(d / 41 + (x > 0 ? 2 : 0))) + (a > 6 ? 1.2 * Math.sin(d / 17 + x) : 0); }
  const beachSea = (x, d) => Sim.zoneAt(d) === 4 && x > 15;

  class View {
    constructor(canvas) {
      this.gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = T.PCFShadowMap; this.gl.toneMapping = T.NoToneMapping;
      this.ratio = Math.min(window.devicePixelRatio || 1, 2); this.scene = new T.Scene(); this.scene.fog = new T.Fog('#fff', 90, 235); this.cam = new T.PerspectiveCamera(60, 1, .3, 420);
      this.hemi = new T.HemisphereLight('#ffffff', '#b8a894', 1.3); this.sun = new T.DirectionalLight('#fff', 2.5); this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.bias = -.0015; this.sun.shadow.normalBias = .04;
      Object.assign(this.sun.shadow.camera, { left: -16, right: 16, top: 40, bottom: -14, near: 1, far: 110 }); this.scene.add(this.hemi, this.sun, this.sun.target);
      this.skyU = { a: { value: new T.Color() }, b: { value: new T.Color() }, s: { value: new T.Color('#fff') } };
      this.sky = new T.Mesh(new T.SphereGeometry(380, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: this.skyU, vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: 'varying vec3 v; uniform vec3 a, b, s; void main(){ vec3 n = normalize(v); float h = smoothstep(-.12, .55, n.y); vec3 c = mix(b, a, h); float g = max(0., dot(n, normalize(vec3(-.35, .28, -.9)))); c = mix(c, s, smoothstep(.9972, .9979, g) * .95 + pow(g, 18.) * .28); gl_FragColor = vec4(c, 1.); \n#include <colorspace_fragment>\n }' }));
      this.sky.renderOrder = -1; this.scene.add(this.sky);
      this.pool = {}; for (const [k, f] of Object.entries(Models.things)) this.inst(k, f().build(), k === 'coin' ? 420 : k === 'bit' ? 260 : 70, k === 'bit');
      for (const [k, f] of Object.entries(Models.decor)) this.inst(k, f().build(), k === 'peak' ? 16 : 90);
      this.chunks = new Map(); this.bits = []; this.flung = []; this.ride = new T.Group(); this.body = new T.Group(); this.ride.add(this.body); this.scene.add(this.ride); this.rideGeo = {};
      this.bubble = new T.Mesh(new T.IcosahedronGeometry(2.1, 2), new T.MeshBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: .3, depthWrite: false })); this.bubble.position.y = 1.1; this.ride.add(this.bubble);
      this.wings = new T.Mesh(new Models.Kit().box(5.2, .1, 1, '#ff4d6d', 0, 2.45, .2).box(5.2, .12, .22, '#ffffff', 0, 2.45, -.3).build(), mat); this.body.add(this.wings);
      this.kite = new T.Mesh(new Models.Kit().box(3, 3, .1, '#ec4899', 0, 5.6, .6, -.7, 0, .78).box(1.5, 1.5, .14, '#fde047', 0, 5.6, .6, -.7, 0, .78).box(.04, 3.4, .04, '#ffffff', 0, 3.7, .5, .12).build(), mat); this.ride.add(this.kite);
      this.gates = new Map(); this.shake = 0; this.t = 0; this.fov = 60; this.mode = 'menu'; this.camP = new T.Vector3(); this.look = new T.Vector3(); this.first = true; this.slow = 0; this.setRide('auto'); this.resize();
    }
    inst(k, g, n, tint) { const m = new T.InstancedMesh(g, tint ? tintMat : mat, n); m.frustumCulled = false; m.castShadow = k !== 'coin' && k !== 'bit' && k !== 'peak'; m.receiveShadow = k === 'ramp'; m.count = 0; if (tint) m.setColorAt(0, new T.Color()); this.pool[k] = m; this.scene.add(m); }
    setRide(k) { this.rideGeo[k] = this.rideGeo[k] || Models.rides[k]().build(); if (this.rideMesh) this.body.remove(this.rideMesh); this.rideMesh = new T.Mesh(this.rideGeo[k], mat); this.rideMesh.castShadow = true; this.body.add(this.rideMesh); this.rideKey = k; this.pop = 1; }
    resize() { const w = innerWidth, h = innerHeight; this.gl.setPixelRatio(this.ratio); this.gl.setSize(w, h, false); this.cam.aspect = w / h; this.tall = w < h; this.cam.updateProjectionMatrix(); }
    reset() { for (const c of this.chunks.values()) { this.scene.remove(c.mesh); c.mesh.geometry.dispose(); } this.chunks.clear(); for (const g of this.gates.values()) this.drop(g); this.gates.clear(); this.bits = []; this.flung = []; this.first = true; this.dirty = true; }

    chunk(i) {
      const L = 40, d0 = i * L, look = LOOK[Sim.zoneAt(d0 + 1)], P = [], N = [], C = [], col = new T.Color(), r = Sim.rng(i * 9176 + 11), nz = 10;
      const xs = [-95, -52, -30, -17, -9.5, -7.6, -6.9, 6.9, 7.6, 9.5, 17, 30, 52, 95], hue = x => { const a = Math.abs(x); return a < 6.9 ? look.road : a < 7.6 ? look.edge : a < 17 ? look.ground : look.side; };
      const quad = (a, b, c, d, color, k = 1) => { col.set(color).multiplyScalar(k); const n = new T.Vector3().subVectors(b, a).cross(new T.Vector3().subVectors(c, a)).normalize(); for (const v of [a, b, c, b, d, c]) { P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); C.push(col.r, col.g, col.b); } };
      const at = (x, d) => new T.Vector3(x, Math.abs(x) <= 7.6 ? Sim.ground(d) + (Math.abs(x) > 6.9 ? .06 : 0) : beachSea(x, d0 + 1) ? Sim.ground(d) - 1.2 : sideY(x, d), -d);
      for (let s = 0; s < nz; s++) { const a = d0 + s * L / nz, b = a + L / nz; for (let j = 0; j < xs.length - 1; j++) { const x0 = xs[j], x1 = xs[j + 1], m = (x0 + x1) / 2, sea = beachSea(m, d0 + 1); quad(at(x0, a), at(x1, a), at(x0, b), at(x1, b), sea ? (m > 23 ? '#17a7c9' : '#5fd6d6') : hue(m), sea ? 1 : .96 + r() * .07); } }
      for (let s = 0; s < 5; s++) for (const x of [-1.25, 1.25]) { const a = d0 + s * 8 + 1; const p = (X, D) => new T.Vector3(X, Sim.ground(D) + .035, -D); quad(p(x - .1, a), p(x + .1, a), p(x - .1, a + 2.6), p(x + .1, a + 2.6), look.edge); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
      const mesh = new T.Mesh(g, mat); mesh.receiveShadow = true; mesh.frustumCulled = false; this.scene.add(mesh);
      const items = [], city = look === LOOK[3];
      for (const side of [-1, 1]) {
        for (let s = 0; s < (city ? 5 : 7); s++) {
          const d = d0 + (s + (city ? .5 : r())) * (city ? 8 : 5.7); let x = side * (city ? 13.6 : 10.5 + r() * r() * 34), roll = r() * (city ? .99 : 1.1), pick = null;
          for (const [k, w] of look.decor) { if (roll < w) { pick = k; break; } roll -= w; }
          if (city && s === 2 && pick) items.push({ k: 'lamp', x: side * 8.6, y: sideY(8.6, d), d, ry: side > 0 ? Math.PI : 0, s: 1 });
          if (!pick || (beachSea(x, d) && pick !== 'boat')) continue; if (pick === 'lamp') x = side * 8.6; if (pick === 'fort' || pick === 'hut') x += side * 9; if (pick === 'boat') x = 22 + r() * 25; if (pick === 'tea') x += side * 2;
          const sea = beachSea(x, d); items.push({ k: pick, x, y: sea ? Sim.ground(d) - 1.3 : sideY(x, d) - .15, d, ry: city ? (side > 0 ? Math.PI / 2 : -Math.PI / 2) : pick === 'fort' ? -side * Math.PI / 2 : r() * 6.3, s: city ? 1 : .8 + r() * .55 });
        }
        if (look.far === 'peak' && i % 2 === 0) items.push({ k: 'peak', x: side * (62 + r() * 24), y: Sim.ground(d0) - 4, d: d0 + r() * 30, ry: r() * 6, s: .8 + r() * .8 });
      }
      this.chunks.set(i, { mesh, items }); this.dirty = true;
    }
    banner(text, bg, fg) {
      const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 1024, 160); x.fillStyle = fg; x.font = '110px "Lilita One", "Arial Black", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 512, 86, 980);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const g = new T.Group(), m = new T.Mesh(new T.PlaneGeometry(15.4, 2.4), bendy(new T.MeshBasicMaterial({ map: t }))); m.position.y = 7.4;
      g.add(m, new T.Mesh(new Models.Kit().cyl(.28, .32, 8.8, '#ffffff', -7.9, 4.2, 0).cyl(.28, .32, 8.8, '#ffffff', 7.9, 4.2, 0).ball(.5, bg, -7.9, 8.8, 0).ball(.5, bg, 7.9, 8.8, 0).build(), mat)); return g;
    }
    gate(id, d, text, bg, fg) { if (this.gates.has(id)) return; const g = this.banner(text, bg, fg); g.position.set(0, Sim.ground(d), -d); g.d = d; this.gates.set(id, g); this.scene.add(g); }
    drop(g) { this.scene.remove(g); for (const m of g.children) { m.geometry.dispose(); if (m.material !== mat) { m.material.map.dispose(); m.material.dispose(); } } }
    put(k, x, y, z, rx, ry, rz, s) { const m = this.pool[k]; if (!m || m.count >= m.instanceMatrix.count) return -1; O.position.set(x, y, z); O.rotation.set(rx, ry, rz); O.scale.setScalar(s); O.updateMatrix(); m.setMatrixAt(m.count, O.matrix); return m.count++; }
    burst(x, y, z, n, colors, sp = 8, up = 7, size = 1) { for (let i = 0; i < n && this.bits.length < 250; i++) this.bits.push({ x, y, z, vx: (Math.random() - .5) * sp * 2, vy: Math.random() * up + 2, vz: (Math.random() - .7) * sp * 1.6, t: .6 + Math.random() * .6, r: Math.random() * 6, s: (.4 + Math.random() * .9) * size, c: colors[i % colors.length] }); }
    fling(k, x, d, v) { this.flung.push({ k, x, y: Sim.ground(d) + .4, z: -d, vx: (Math.random() - .5) * 26, vy: 13 + Math.random() * 7, vz: -v * 1.1, r: 0, t: 1.6 }); }

    draw(S, dt, best) {
      this.t += dt; const p = S.p, d = p.d, L = 40, i0 = Math.floor((d - 30) / L), i1 = Math.floor((d + 245) / L);
      for (let i = i0, made = 0; i <= i1; i++) if (!this.chunks.has(i) && (this.first || made++ < 1)) this.chunk(i);
      for (const [i, c] of this.chunks) if (i < i0 || i > i1 + 1) { this.scene.remove(c.mesh); c.mesh.geometry.dispose(); this.chunks.delete(i); this.dirty = true; }
      if (this.dirty) { this.dirty = false; for (const k in Models.decor) this.pool[k].count = 0; for (const c of this.chunks.values()) for (const o of c.items) this.put(o.k, o.x, o.y, -o.d, 0, o.ry, 0, o.s); for (const k in Models.decor) this.pool[k].instanceMatrix.needsUpdate = true; }
      const nz = Math.floor((d + 235) / Z); if (nz > 0) this.gate('z' + nz, nz * Z, NAMES[nz % 5], ['#2f7fd6', '#2f9e44', '#e4572e', '#7c3aed', '#0891b2'][nz % 5], '#ffffff');
      if (best > 60 && best > d - 20 && best < d + 235) this.gate('best', best, 'Your best: ' + best + ' m', '#ffd23f', '#1b2030');
      for (const [k, g] of this.gates) if (g.d < d - 20) { this.drop(g); this.gates.delete(k); }

      for (const k in Models.things) this.pool[k].count = 0;
      for (const o of S.objs) {
        if (o.hit || o.d > d + 235) continue; const y = Sim.ground(o.d), z = -o.d;
        if (o.k === 'coin') this.put('coin', o.x, y + o.y, z, 0, this.t * 4 + o.d * .3, 0, 1);
        else if (Sim.POWER.includes(o.k)) this.put(o.k, o.x, y + 1.35 + Math.sin(this.t * 4) * .2, z, 0, this.t * 2.4, 0, 1.25);
        else this.put(o.k, o.x, y, z, o.k === 'ramp' ? Math.atan(Sim.slope(o.d)) : Math.atan(Sim.slope(o.d)), 0, 0, o.k === 'gift' ? 1 + Math.sin(this.t * 7) * .035 : 1);
      }
      this.flung = this.flung.filter(f => (f.t -= dt) > 0); for (const f of this.flung) { f.vy -= 24 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.r += dt * 9; this.put(f.k, f.x, f.y, f.z, f.r, f.r * .6, f.r * .8, 1); }
      const bm = this.pool.bit; this.bits = this.bits.filter(b => (b.t -= dt) > 0); for (const b of this.bits) { b.vy -= 20 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.r += dt * 8; const n = this.put('bit', b.x, b.y, b.z, b.r, b.r, 0, b.s * Math.min(1, b.t * 3)); if (n >= 0) bm.setColorAt(n, C2.set(b.c)); }
      if (bm.instanceColor) bm.instanceColor.needsUpdate = true; for (const k in Models.things) this.pool[k].instanceMatrix.needsUpdate = true;

      /* vehicle */
      const R = this.ride, B = this.body; R.position.set(p.x, p.y, -d);
      const pitch = p.air ? Math.max(-.5, Math.min(.45, p.vy * .022)) : Math.atan((Sim.ground(d + 1) - Sim.ground(d - 1)) / 2) + (p.y > Sim.ground(d) + .15 ? .35 : 0), k = Math.min(1, dt * 12);
      R.rotation.x += (pitch - R.rotation.x) * k; R.rotation.y += (-p.vx * .028 - R.rotation.y) * k; B.rotation.z += (-p.vx * .02 + (p.air ? 0 : Math.sin(this.t * 31) * .012) - B.rotation.z) * k;
      if (p.flip !== null) { B.position.y = 1.1 - Math.cos(-p.flip * 6.283) * 1.1; B.position.z = Math.sin(-p.flip * 6.283) * 1.1 * -1; B.rotation.x = p.flip * 6.283; } else { B.rotation.x = 0; B.position.set(0, p.air ? 0 : Math.abs(Math.sin(this.t * 24)) * .04, 0); }
      this.pop = Math.max(0, (this.pop || 0) - dt * 3); this.squash = Math.max(0, (this.squash || 0) - dt * 4); B.scale.set(1 + this.squash * .22 + this.pop * .2, 1 - this.squash * .28 + this.pop * .2, 1 + this.pop * .2);
      this.rideMesh.visible = !(p.inv > 0 && p.boost <= 0 && p.kite <= 0 && this.mode === 'run' && Math.floor(this.t * 14) % 2); this.wings.visible = p.air && p.kite <= 0 && this.mode === 'run'; this.bubble.visible = p.shield > 0 && (p.shield > 2 || Math.floor(this.t * 8) % 2 === 0); this.kite.visible = p.kite > 0;
      if (this.mode === 'run' && !S.over) { if (p.boost > 0) this.burst(p.x + (Math.random() - .5), p.y + .5, -d + 1.8, 2, ['#ffd23f', '#ff7a1a', '#ffffff'], 2.5, 2, .7); else if (!p.air && Math.random() < dt * 22) this.burst(p.x + (Math.random() < .5 ? -.7 : .7), p.y + .1, -d + 1.4, 1, [LOOK[Sim.zoneAt(d)].side], 1.5, 1.5, .5); }

      /* light and colour glide between places */
      const zi = Sim.zoneAt(d), a = LOOK[zi], b = LOOK[(zi + 1) % 5], f = Math.max(0, (d % Z - (Z - 110)) / 110) * (d > 0 ? 1 : 0);
      this.skyU.a.value.set(a.sky[0]).lerp(C2.set(b.sky[0]), f); this.skyU.b.value.set(a.sky[1]).lerp(C2.set(b.sky[1]), f); this.skyU.s.value.set(a.sun); this.scene.fog.color.copy(this.skyU.b.value);
      this.sun.color.set(a.sun).lerp(C2.set(b.sun), f); this.sun.intensity = a.sunK + (b.sunK - a.sunK) * f; this.hemi.intensity = a.hemi + (b.hemi - a.hemi) * f; this.hemi.groundColor.set(a.ground).lerp(C2.set(b.ground), f);
      this.sun.position.set(p.x - 22, p.y + 38, -d - 8); this.sun.target.position.set(p.x, p.y, -d - 13); if (!still) bend.value.x = Math.sin(d / 260) * .0011;

      /* camera */
      const gy = Sim.ground(d), P = this.camP, V = this.look;
      if (this.mode === 'run') {
        const back = this.tall ? 9.6 : 8, hi = this.tall ? 6.2 : 4.4, tx = p.x * .72, ty = gy + (p.y - gy) * .72 + hi;
        if (this.first) P.set(tx, ty, -d + back); P.x += (tx - P.x) * Math.min(1, dt * 9); P.y += (ty - P.y) * Math.min(1, dt * 10); P.z = -d + back; V.set(p.x * .8, Sim.ground(d + 14) + (p.y - gy) * .55 + 1.1, -d - 14);
        this.shake = Math.max(0, this.shake - dt * 2.4); const s = still ? 0 : this.shake * .5; this.cam.position.set(P.x + (Math.random() - .5) * s, P.y + (Math.random() - .5) * s, P.z);
        const want = (this.tall ? 68 : 58) + Math.min(10, (p.v - 20) * .3) + (p.boost > 0 && !still ? 13 : 0); this.fov += (want - this.fov) * Math.min(1, dt * 5);
      } else {
        const g = this.mode === 'garage', an = g ? this.t * (still ? 0 : .5) + .6 : .62 + (still ? 0 : Math.sin(this.t * .25) * .14), r = this.tall ? (g ? 9.5 : 9.8) : g ? 7.6 : 7.4; this.cam.position.set(p.x + Math.sin(an) * r, p.y + 2.5, -d - Math.cos(an) * r * (g ? 1 : 1)); V.set(p.x, p.y + 1.2, -d); this.fov = this.tall ? 52 : 46;
      }
      this.cam.fov = this.fov; this.cam.lookAt(V);
      /* menus cover part of the screen: slide the picture into the free part */
      const w = innerWidth, h = innerHeight; if (this.mode === 'run') this.cam.clearViewOffset(); else if (this.tall) this.cam.setViewOffset(w, h, 0, h * (this.mode === 'garage' ? .24 : .06), w, h); else this.cam.setViewOffset(w, h, w * (this.mode === 'garage' ? Math.min(220, w * .25) / w : -.2), 0, w, h);
      this.cam.updateProjectionMatrix(); this.sky.position.copy(this.cam.position); this.first = false; this.gl.render(this.scene, this.cam);
    }
    /* Drop resolution, then shadows, on phones that cannot keep up. */
    pace(ms) { this.slow = ms > 24 ? this.slow + 1 : Math.max(0, this.slow - .5); if (this.slow > 70) { this.slow = 0; if (this.ratio > 1) { this.ratio = Math.max(1, this.ratio - .5); this.resize(); } else if (this.sun.castShadow) this.sun.castShadow = false; else if (this.ratio > .7) { this.ratio = .7; this.resize(); } } }
  }
  const O = new T.Object3D(), C2 = new T.Color(); O.rotation.order = 'YXZ';
  window.View = View; window.ZONE_NAMES = NAMES;
})();

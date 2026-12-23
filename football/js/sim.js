/* Match engine: rules, ball physics, players and AI. No rendering and no DOM in here, so a whole
   match can be simulated in Node (see tools/simtest.mjs). Units are metres and seconds.
   x runs along the pitch, z across it (positive is towards the main camera), y is up. */
export const F = { HL: 35, HW: 23, GW: 4, GH: 3, BD: 11, BW: 12, R: .2, PEN: 9 };
const G = 18, ROLL = 5.2, { HL, HW, GW, GH, BD, BW, R } = F;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot, lerp = (a, b, t) => a + (b - a) * t;
const angd = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];

/* 1-2-2-1, as fractions of the half-length and half-width, for a side attacking towards +x */
const HOME = [[-.95, 0], [-.56, -.36], [-.56, .36], [-.08, -.58], [-.08, .58], [.28, 0]];
const ROLE = ['gk', 'df', 'df', 'mf', 'mf', 'fw'];
const LV = [
  { spd: .88, think: .42, tackle: .55, err: 1.7, gkD: .36, gkV: 6.0, press: 1, sup: .35, shoot: .75 },
  { spd: .97, think: .26, tackle: 1.0, err: 1.15, gkD: .24, gkV: 7.2, press: 1, sup: .6, shoot: 1 },
  { spd: 1.03, think: .17, tackle: 1.5, err: .85, gkD: .18, gkV: 8.0, press: 2, sup: .85, shoot: 1.15 },
  { spd: 1.09, think: .1, tackle: 2.1, err: .6, gkD: .13, gkV: 8.7, press: 2, sup: 1, shoot: 1.3 }
];
const MATE = { spd: 1, think: .2, tackle: .8, err: .9, gkD: .2, gkV: 7.6, press: 1, sup: 0, shoot: 1 };

export class Sim {
  /* user: side the person plays (0 or 1) or -1 to watch; half: real seconds in a half */
  constructor({ home, away, user = 0, level = 1, half = 100, golden = false, training = false }) {
    this.user = user; this.level = level; this.half = half; this.golden = golden; this.training = training;
    this.teams = [home, away].map((d, t) => ({
      d, t, dir: t ? -1 : 1, score: 0, energy: training ? 1 : .15, lv: user === t ? MATE : LV[level], press: 0,
      st: { shots: 0, on: 0, pass: 0, passOk: 0, tackles: 0, saves: 0, fouls: 0, corners: 0, poss: 0, supers: 0 },
      ps: ROLE.map((role, i) => ({
        t, i, role, name: d.names[i], x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, h: 0, stam: 1, lock: 0, act: null, buf: null, charge: -1,
        think: rnd(.3), tx: 0, tz: 0, run: false, cool: 0, contest: 0, froze: 0, mood: 0, react: 0, hold: 0,
        s: { spd: d.st[0] + (i === 5 ? 4 : 0), sht: d.st[1] + (i === 5 ? 5 : i < 3 ? -12 : 0), pas: d.st[2] + (i === 3 || i === 4 ? 3 : 0), def: d.st[3] + (i < 3 ? 5 : -6) },
        r: { g: 0, a: 0, p: 0, tk: 0, sv: 0, sh: 0 }
      }))
    }));
    this.all = [...this.teams[0].ps, ...this.teams[1].ps];
    this.ball = { x: 0, y: R, z: 0, vx: 0, vy: 0, vz: 0, o: null, last: null, prev: null, recv: null, cx: 0, cz: 0, ct: 0, sup: null, shot: null, air: 0, roll: 0 };
    this.in = { x: 0, z: 0, sprint: false, pass: false, passHeld: false, shoot: false, shootHeld: false, shootUp: false, lob: false, lobHeld: false, lobUp: false, super: false, any: false };
    this.time = 0; this.clock = 0; this.period = 1; this.ev = []; this.path = []; this.ctrl = user < 0 ? null : this.teams[user].ps[5]; this.manual = 0; this.lobT = 0; this.qte = null; this.goals = [];
    this.phase = 'wait'; this.pt = 0; this.rs = null; this.first = Math.random() < .5 ? 0 : 1;
    this.place('kickoff', this.first, 0, 0);
  }
  emit(k, o = {}) { this.ev.push({ k, ...o }); }
  opp(t) { return this.teams[1 - t]; }
  gx(t) { return this.teams[t].dir * HL; }
  dist(p, q) { return hyp(p.x - q.x, p.z - q.z); }
  give(t, v) { const T = this.teams[t], was = T.energy; T.energy = clamp(T.energy + v, 0, 1); if (was < 1 && T.energy >= 1) this.emit('full', { t }); }

  /* ------------------------------------------------------------ set pieces */
  start() { this.restart('kickoff', this.first, 0, 0); this.emit('whistle', { n: 1 }); if (this.training) this.open(); }
  /* training skips the kickoff ceremony: the ball is simply at your feet */
  open() { const p = this.teams[0].ps[5]; p.x = -4; p.z = 0; p.h = Math.PI / 2; this.phase = 'play'; this.ball.o = p; this.ball.x = p.x + .5; this.ball.z = 0; this.ctrl = p; }
  restart(kind, team, x, z) {
    const T = this.teams[team], b = this.ball; let taker;
    if (kind === 'goalkick') taker = T.ps[0];
    else if (kind === 'kickoff' || kind === 'penalty') taker = T.ps[5];
    else if (kind === 'corner') taker = T.ps[z < 0 ? 3 : 4];
    else taker = T.ps.slice(1).sort((a, c) => hyp(a.x - x, a.z - z) - hyp(c.x - x, c.z - z))[0];
    this.phase = 'restart'; this.pt = 0; this.rs = { kind, team, taker, x, z, wait: rnd(.5, 1.1), ready: false };
    Object.assign(b, { x, y: R, z, vx: 0, vy: 0, vz: 0, o: null, recv: null, sup: null, shot: null, ct: 0 });
    if (kind !== 'throwin' && kind !== 'goalkick') this.place(kind, team, x, z);
    if (team === this.user) this.ctrl = taker;
    for (const p of this.all) { p.act = null; p.buf = null; p.charge = -1; p.lock = 0; p.froze = 0; }
    this.emit('restart', { kind, t: team });
  }
  place(kind, team, x, z) {
    for (const T of this.teams) for (const p of T.ps) {
      const d = T.dir, own = T.t === team; let [hx, hz] = HOME[p.i], px = hx * HL * d, pz = hz * HW * d;
      if (kind === 'kickoff') { px = Math.min(hx, p.i === 5 ? -.16 : -.2) * HL * d; if (own && p.i === 5) { px = -.45 * d; pz = .0; } else if (own && p.i === 4) { px = -2.5 * d; pz = 6 * d; } }
      if (kind === 'corner') {
        const g = Math.sign(x) * HL, s = Math.sign(z), A = [[-.5, 0], [-.35, -.3], [.05, .3], [0, 0], [0, 0], [0, 0]];
        if (own) { if (p.i === 0) { px = -.92 * HL * d; pz = 0; } else if (p.i < 3) { px = A[p.i][0] * 20 * d; pz = A[p.i][1] * HW; } else { px = g - Math.sign(g) * [6, 7.5, 5][p.i - 3]; pz = [-3, 3.4, .4][p.i - 3]; } }
        else if (p.i === 0) { px = g - Math.sign(g) * .8; pz = s * .6; } else { px = g - Math.sign(g) * [0, 4, 5.2, 7, 9, 22][p.i]; pz = [0, .2, 2.6 * s, -2.4 * s, 3.5 * s, 0][p.i]; }
      }
      if (kind === 'penalty') { const g = Math.sign(x) * HL; if (!own && p.i === 0) { px = g - Math.sign(g) * .15; pz = 0; } else if (p.i !== 0) { px = g - Math.sign(g) * (BD + 2.5 + (p.i % 2) * 1.6); pz = (p.i - 3) * 3.6 + (own ? 0 : 1.7); } }
      if (kind === 'freekick') {
        px = clamp(px + x * .6, -HL + 2, HL - 2); pz += z * .3;
        if (p.i === 0) px = -.96 * HL * d;
        if (!own && (p.i === 1 || p.i === 2 || p.i === 3) && hyp(-HL * d - x, z) < 28) { const g = -HL * d, a = Math.atan2(-z, g - x), o = (p.i - 2) * .75; px = x + Math.cos(a) * 6.5 - Math.sin(a) * o; pz = z + Math.sin(a) * 6.5 + Math.cos(a) * o; }
        else if (!own && hyp(px - x, pz - z) < 6.5) px = x - 7 * d;
      }
      p.x = px; p.z = pz; p.y = p.vx = p.vz = p.vy = p.wx = p.wz = 0; p.act = null; p.h = Math.atan2(x - px || d, z - pz);
      if (kind === 'penalty' && p.i === 0 && !own) p.h = Math.atan2(-Math.sign(x), 0);
    }
    if (this.rs && kind !== 'wait') { const k = this.rs.taker, a = this.rsFace(kind, x, z, this.teams[team].dir); if (k) { k.x = x - Math.sin(a) * (kind === 'penalty' ? 1.6 : .7); k.z = z - Math.cos(a) * (kind === 'penalty' ? 1.6 : .7); k.h = a; } }
  }
  rsFace(kind, x, z, d) {
    if (kind === 'throwin') return z > 0 ? Math.PI : 0;
    if (kind === 'corner') return Math.atan2(-Math.sign(x) * 8, -z);
    if (kind === 'kickoff') return Math.atan2(-d * .4, d);
    return Math.atan2(d * HL - x, kind === 'goalkick' ? 0 : -z);
  }
  dead(kind, team, x, z, t = .8) { if (this.phase !== 'play') return; this.phase = 'dead'; this.pt = 0; this.next = { kind, team, x, z, t, wiped: false }; this.ball.shot = null; this.emit('out', { kind, t: team }); if (kind !== 'throwin') this.emit('whistle', { n: 1, soft: kind !== 'freekick' && kind !== 'penalty' }); }

  /* ------------------------------------------------------------ main step */
  step(dt) {
    this.time += dt; this.pt += dt;
    const b = this.ball, ph = this.phase;
    if (ph === 'wait' || ph === 'end') { this.in.any = false; return; }
    if (ph === 'super') { this.superStep(dt); this.clearIn(); return; }
    if ((ph === 'play' || ph === 'restart') && !this.training) {
      this.clock += dt;
      if (b.o) this.teams[b.o.t].st.poss += dt;
    }
    if (ph === 'play') for (const T of this.teams) this.give(T.t, dt * (this.training ? .25 : .0028));
    this.predict();
    if (this.user >= 0) this.pickCtrl(dt);
    for (const T of this.teams) this.assign(T);
    for (const p of this.all) this.player(p, dt);
    this.bodies();
    this.ballStep(dt);
    if (this.phase === 'play') { this.touches(dt); this.bounds(); }
    if (this.phase === 'dead') {
      const n = this.next, snap = n.kind !== 'throwin' && n.kind !== 'goalkick';
      if (snap && !n.wiped && this.pt > n.t) { n.wiped = true; this.emit('wipe', { kind: n.kind, t: n.team }); }
      if (this.pt > (snap ? n.t + .32 : n.t * .55)) this.restart(n.kind, n.team, n.x, n.z);
    }
    if (this.phase === 'restart') this.restartStep(dt);
    // the half ends only when nothing exciting is in the air
    if ((this.phase === 'play' || this.phase === 'restart') && !this.training && this.clock >= this.half && !b.sup && !b.shot) this.endHalf();
    this.clearIn();
  }
  clearIn() { const i = this.in; i.pass = i.shoot = i.shootUp = i.lob = i.lobUp = i.super = i.any = i.sw = false; }
  endHalf() {
    this.ball.o = null; this.emit('whistle', { n: this.period === 1 ? 2 : 3 });
    const [a, c] = this.teams;
    if (this.period === 1) { this.phase = 'wait'; this.emit('half'); }
    else if (this.golden && a.score === c.score) { this.phase = 'wait'; this.emit('golden'); }
    else { this.phase = 'end'; this.emit('end'); }
  }
  nextPeriod() {
    this.period++; this.clock = this.period > 2 ? this.half : 0;
    if (this.period > 2) this.half = 1e9;
    for (const T of this.teams) T.dir *= -1;
    for (const p of this.all) p.stam = 1;
    this.first = 1 - this.first; this.start();
  }
  /* called once the celebration and the replay are over */
  afterGoal() {
    if (this.period > 2) { this.phase = 'end'; this.emit('end'); return; }
    this.restart('kickoff', 1 - this.scored, 0, 0); this.emit('whistle', { n: 1 }); if (this.training) this.open();
  }

  /* where the loose ball will be over the next two and a half seconds */
  predict() {
    const b = this.ball; this.path.length = 0; if (b.o) return;
    let { x, y, z, vx, vy, vz } = b, ct = b.ct; const h = .05;
    for (let i = 0; i < 50; i++) {
      this.path.push(x, y, z);
      if (ct > 0) { vx += b.cx * h; vz += b.cz * h; ct -= h; }
      vy -= G * h; x += vx * h; y += vy * h; z += vz * h;
      if (y < R) { y = R; if (vy < -1.6) { vy *= -.52; vx *= .86; vz *= .86; } else { vy = 0; const s = hyp(vx, vz), n = Math.max(0, s - ROLL * h); if (s > 0) { vx *= n / s; vz *= n / s; } } }
    }
  }
  intercept(p, sp = 8) {
    const a = this.path; if (!a.length) return { x: this.ball.x, z: this.ball.z, t: 0 };
    for (let i = 0; i < a.length; i += 3) { const t = i / 60; if (a[i + 1] < 1.5 && hyp(a[i] - p.x, a[i + 2] - p.z) <= sp * t + .5) return { x: a[i], z: a[i + 2], t }; }
    const n = a.length - 3; return { x: a[n], z: a[n + 2], t: 2.5 + hyp(a[n] - p.x, a[n + 2] - p.z) / sp };
  }

  /* ------------------------------------------------------------ who the person controls */
  pickCtrl(dt) {
    const T = this.teams[this.user], b = this.ball, i = this.in; this.manual -= dt;
    if (this.phase === 'restart') { if (this.rs.team === this.user) this.ctrl = this.rs.taker; else if (this.ctrl.i === 0) this.ctrl = T.ps[5]; return; }
    if (b.o && b.o.t === this.user) { this.ctrl = b.o; return; }
    if (b.recv && b.recv.t === this.user && !b.o) { if (b.recv.i) this.ctrl = b.recv; return; }
    const cost = p => { const q = b.o ? { x: b.o.x + b.o.vx * .3, z: b.o.z + b.o.vz * .3 } : this.intercept(p); const d = b.o ? this.dist(p, q) : q.t * 8; return d + ((p.x - (b.o ? b.o.x : b.x)) * T.dir > 1 ? 3 : 0) + (p.act && p.act.k === 'fall' ? 8 : 0); };
    const list = T.ps.slice(1).map(p => [cost(p), p]).sort((x, y) => x[0] - y[0]);
    if (i.sw) { const cur = list.findIndex(e => e[1] === this.ctrl); this.ctrl = list[cur === 0 ? 1 : 0][1]; this.manual = 1.1; this.emit('switch'); return; }
    if (this.ctrl.i === 0) { this.ctrl = list[0][1]; return; }
    if (this.manual > 0) return;
    const mine = cost(this.ctrl); if (mine > list[0][0] * 1.45 + 2) this.ctrl = list[0][1];
  }

  /* pressing order and marking, once per step for each side */
  assign(T) {
    const b = this.ball, opp = this.opp(T.t), own = b.o ? b.o.t === T.t : b.recv ? b.recv.t === T.t : null;
    T.has = own; const list = T.ps.slice(1).filter(p => !(p.act && p.act.k === 'fall') && p.froze <= 0);
    if (own === true) { T.presser = null; for (const p of T.ps) p.mark = null; }
    else {
      const c = p => { if (b.o) return this.dist(p, b.o) + ((p.x - b.o.x) * T.dir > 0 ? 4 : 0) - (p === T.presser ? 1.5 : 0); return this.intercept(p).t * 8 - (p === T.presser ? 1 : 0); };
      const s = list.map(p => [c(p), p]).sort((x, y) => x[0] - y[0]);
      T.presser = s[0]?.[1]; T.second = T.lv.press > 1 && b.o && s[1]?.[0] < 12 ? s[1][1] : null;
      // everyone else takes the most dangerous free opponent near their own zone
      const free = opp.ps.slice(1).filter(o => o !== b.o); const used = new Set();
      for (const p of T.ps.slice(1)) { p.mark = null; if (p === T.presser || p === T.second) continue; let best = null, bs = 1e9; for (const o of free) { if (used.has(o)) continue; const hx = HOME[p.i][0] * HL * T.dir + b.x * .4, hz = HOME[p.i][1] * HW * T.dir; const q = hyp(o.x - hx, o.z - hz) + hyp(o.x + T.dir * HL, o.z) * .25; if (q < bs) { bs = q; best = o; } } if (best && bs < 26) { p.mark = best; used.add(best); } }
    }
    const ty = b.o ? b.o : b; let n = 1e9; for (const o of opp.ps) n = Math.min(n, this.dist(o, ty)); T.pressure = n;
  }
  pressureOn(p) { let n = 1e9; for (const o of this.opp(p.t).ps) if (!(o.act && o.act.k === 'fall') && o.froze <= 0) n = Math.min(n, this.dist(o, p)); return n; }
  lane(ax, az, bx, bz, t, pad = 2.3) {
    let risk = 0; const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    for (const o of this.opp(t).ps) { const u = ((o.x - ax) * dx + (o.z - az) * dz) / l2; if (u < .08 || u > 1.02) continue; const d = hyp(ax + dx * u - o.x, az + dz * u - o.z); risk = Math.max(risk, 1 - (d - .5) / (pad * (.45 + u * .75))); }
    return clamp(risk, 0, 1);
  }

  /* ------------------------------------------------------------ one player, one step */
  player(p, dt) {
    const b = this.ball, T = this.teams[p.t], me = this.ctrl === p && this.user === p.t;
    p.lock = Math.max(0, p.lock - dt); p.cool = Math.max(0, p.cool - dt); p.froze = Math.max(0, p.froze - dt); p.think -= dt;
    if (p.buf && (p.buf.t -= dt) <= 0) p.buf = null;
    p.wx = p.wz = 0; p.run = false;
    const a = p.act;
    if (a) {
      a.t += dt;
      if (a.fn && a.t >= a.at) { const f = a.fn; a.fn = null; f(); }
      if (a.k === 'slide') { const s = lerp(11.5, 0, clamp(a.t / a.d, 0, 1) ** 1.6); p.vx = Math.sin(p.h) * s; p.vz = Math.cos(p.h) * s; this.slideHit(p); }
      if (a.k === 'dive') { const k = clamp(a.t / a.reach, 0, 1); p.x = lerp(a.x0, a.x1, k); p.z = lerp(a.z0, a.z1, Math.sin(k * Math.PI / 2)); p.y = a.up * Math.sin(clamp(a.t / (a.reach * 1.7), 0, 1) * Math.PI); p.vx = p.vz = 0; }
      if (a.k === 'fall' || a.k === 'hurt') { p.vx *= 1 - 4 * dt; p.vz *= 1 - 4 * dt; }
      if (a.t >= a.d) { p.act = null; p.y = 0; }
    }
    if (p.vy || (p.y > 0 && !(p.act && p.act.k === 'dive'))) { p.y += p.vy * dt; p.vy -= 16 * dt; if (p.y <= 0) { p.y = 0; p.vy = 0; this.emit('land', { p }); } }
    const busy = p.act && ['slide', 'dive', 'fall', 'hurt', 'super', 'bike'].includes(p.act.k);
    if (p.froze > 0) { p.vx = p.vz = 0; p.x = clamp(p.x, -HL - 3, HL + 3); return; }
    if (!busy) {
      const live = this.phase === 'play' || this.phase === 'dead' || this.phase === 'restart';
      if (this.phase === 'goal') this.partyMove(p);
      else if (this.phase === 'restart' && this.rs.taker === p) this.takerMove(p);
      else if (me && live) this.userMove(p, dt);
      else if (p.i === 0) this.keeper(p, dt);
      else this.think(p, dt);
      this.move(p, dt);
    } else { p.x += (p.act?.k === 'dive') ? 0 : p.vx * dt; p.z += (p.act?.k === 'dive') ? 0 : p.vz * dt; }
    p.x = clamp(p.x, -HL - 2.4, HL + 2.4); p.z = clamp(p.z, -HW - 1.6, HW + 1.6);
  }
  move(p, dt) {
    const T = this.teams[p.t], b = this.ball, has = b.o === p; let m = hyp(p.wx, p.wz); if (m > 1) { p.wx /= m; p.wz /= m; m = 1; }
    const run = p.run && p.stam > .03 && m > .5;
    p.stam = clamp(p.stam + (run ? -.085 : .06) * dt, 0, 1);
    let max = (6.1 + (p.s.spd - 80) * .035) * (run ? 1.36 : 1) * T.lv.spd; if (has) max *= p.i === 5 ? .93 : .9; if (p.charge >= 0) max *= .72; if (p.act && ['pass', 'shoot', 'tackle', 'head', 'volley', 'throw'].includes(p.act.k)) max *= .55;
    if (this.phase === 'restart' && this.rs.kind !== 'throwin') max = Math.max(max, 7);
    const tx = p.wx * max, tz = p.wz * max, dx = tx - p.vx, dz = tz - p.vz, d = hyp(dx, dz), ac = (has ? 27 : 34) * dt;
    if (d <= ac) { p.vx = tx; p.vz = tz; } else { p.vx += dx / d * ac; p.vz += dz / d * ac; }
    p.x += p.vx * dt; p.z += p.vz * dt;
    const s = hyp(p.vx, p.vz); let want = null;
    if (p.face !== undefined) { want = p.face; p.face = undefined; } else if (s > .6) want = Math.atan2(p.vx, p.vz);
    if (want !== null) { const e = angd(p.h, want); p.h += clamp(e, -13 * dt, 13 * dt); }
    p.sprinting = run;
  }
  go(p, x, z, run = false, near = .35) { const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz); if (d < near) return d; const k = Math.min(1, d / 1.4); p.wx = dx / d * k; p.wz = dz / d * k; p.run = run && d > 2.5; return d; }

  /* ------------------------------------------------------------ the person's player */
  userMove(p, dt) {
    const i = this.in, b = this.ball, T = this.teams[p.t], has = b.o === p, m = hyp(i.x, i.z), live = this.phase === 'play';
    p.wx = i.x; p.wz = i.z; p.run = i.sprint;
    if (p.i === 0 && has) { // the keeper has it: aim, then throw or kick
      p.wx = p.wz = 0; p.hold += dt; if (m > .3) p.face = Math.atan2(i.x, i.z); else p.face = Math.atan2(T.dir, 0);
      if (i.pass || i.shootUp || p.hold > 6) return this.pass(p, 'ground', i.x, i.z); if (i.lob || i.shoot) return this.pass(p, 'lob', i.x || T.dir, i.z); return;
    }
    const dx = m > .25 ? i.x : Math.sin(p.h), dz = m > .25 ? i.z : Math.cos(p.h);
    if (has && live) {
      if (i.super && T.energy >= 1) return this.superStart(p);
      if (i.shoot || (p.charge < 0 && i.shootHeld && p.buf?.k !== 'shoot')) { if (p.charge < 0) p.charge = 0; }
      if (p.charge >= 0) { p.charge = Math.min(1, p.charge + dt / .85); if (i.shootUp || !i.shootHeld || p.charge >= 1) { const c = p.charge; p.charge = -1; return this.shoot(p, c, i.z, m > .3); } return; }
      if (i.pass) return this.pass(p, 'ground', dx, dz);
      if (i.lob) this.lobT = this.time; if (i.lobUp || (i.lobHeld && this.time - this.lobT > .28 && this.lobT)) { const long = this.time - this.lobT > .2; this.lobT = 0; return this.pass(p, long ? 'lob' : 'through', dx, dz); }
      return;
    }
    p.charge = -1;
    const ours = T.has === true || (!b.o && b.last && b.last.t === p.t && T.has !== false);
    if (!b.o && (b.recv === p || (ours && !b.shot && T.presser === p))) { // help the receiver meet the ball
      const q = this.intercept(p, 7.6), ddx = q.x - p.x, ddz = q.z - p.z, d = hyp(ddx, ddz) || 1, w = m > .3 ? .4 : 0;
      p.wx = ddx / d * Math.min(1, d) * (1 - w * .6) + i.x * w; p.wz = ddz / d * Math.min(1, d) * (1 - w * .6) + i.z * w; if (d > 3) p.run = p.run || true;
    }
    if (!live) return;
    if (ours || !b.o) {
      const near = this.dist(p, b) < 2.4;
      if (i.shoot || i.shootUp) { if (b.y > .75 && near && b.y < 3.2 && p.lock <= 0) return this.firstTime(p, 'shoot', .62); p.buf = { k: 'shoot', t: .75 }; if (!ours && !near) p.buf = null; }
      if (i.pass) { if (ours || near) p.buf = { k: 'pass', t: .6, x: dx, z: dz }; else i.sw = true; }
      if (i.lob && ours) p.buf = { k: 'lob', t: .6, x: dx, z: dz };
      if (!ours && i.lob && p.cool <= 0) this.slide(p, dx, dz);
      return;
    }
    if (i.shoot && p.cool <= 0) this.tackle(p, dx, dz);
    if (i.lob && p.cool <= 0) this.slide(p, dx, dz);
  }

  /* ------------------------------------------------------------ taking a set piece */
  takerMove(p) {
    const r = this.rs, a = this.rsFace(r.kind, r.x, r.z, this.teams[p.t].dir), back = r.kind === 'throwin' ? -.35 : r.kind === 'penalty' ? 1.6 : .7;
    const x = r.x - Math.sin(a) * Math.abs(back), z = r.z - Math.cos(a) * Math.abs(back);
    if (!r.ready) { const d = this.go(p, x, z, true, .25); if (d < .5 || this.pt > 2.2) { p.x = x; p.z = z; p.vx = p.vz = 0; r.ready = true; this.pt = 0; p.h = a; } return; }
    p.face = a; if (r.aim !== undefined) p.face = r.aim;
  }
  restartStep(dt) {
    const r = this.rs, p = r.taker, i = this.in, T = this.teams[r.team], b = this.ball; if (!r.ready) return;
    const mine = r.team === this.user, m = hyp(i.x, i.z);
    if (r.kind === 'throwin') { b.x = p.x + Math.sin(p.h) * .1; b.z = p.z + Math.cos(p.h) * .1; b.y = 1.95; } else { b.x = r.x; b.z = r.z; b.y = R; }
    const go = f => { this.phase = 'play'; this.rs = null; b.last = p; if (r.kind === 'throwin') { b.z = Math.sign(r.z) * (HW - .1); b.hang = { p, t: .17 }; } f(); };
    if (mine) {
      if (m > .3 && r.kind !== 'penalty') r.aim = Math.atan2(i.x, i.z);
      const h = r.aim ?? p.h, dx = Math.sin(h), dz = Math.cos(h), can = r.kind === 'penalty' || r.kind === 'freekick';
      if (can) {
        if (i.shoot && p.charge < 0) p.charge = 0;
        if (p.charge >= 0) { p.charge = Math.min(1, p.charge + dt / 1.0); if (i.shootUp || !i.shootHeld || p.charge >= 1) { const c = p.charge; p.charge = -1; return go(() => this.shoot(p, c, i.z, m > .3, r.kind)); } return; }
        if (r.kind === 'penalty') { if (this.pt > 9) go(() => this.shoot(p, .6, rnd(-1, 1), true, r.kind)); return; }
      }
      if (i.pass) return go(() => this.pass(p, r.kind === 'throwin' ? 'throw' : 'ground', dx, dz));
      if (i.lob || (i.shoot && !can)) return go(() => r.kind === 'corner' ? this.cross(p) : this.pass(p, r.kind === 'throwin' ? 'throw' : 'lob', dx, dz));
      if (this.pt > 7) return go(() => this.pass(p, r.kind === 'throwin' ? 'throw' : 'ground', dx, dz));
      return;
    }
    if (this.pt < r.wait + (r.kind === 'penalty' ? .9 : 0)) return;
    go(() => {
      const gd = hyp(this.gx(p.t) - r.x, r.z);
      if (r.kind === 'penalty') return this.shoot(p, rnd(.45, .72), pick([-1, 1]) * rnd(.6, 1), true, r.kind);
      if (r.kind === 'freekick' && gd < 24) return this.shoot(p, rnd(.6, .78), rnd(-1, 1), true, r.kind);
      if (r.kind === 'corner' && Math.random() < .75) return this.cross(p);
      const o = this.bestPass(p, true); this.passTo(p, o.m, r.kind === 'throwin' ? 'throw' : r.kind === 'goalkick' && (o.risk > .35 || Math.random() < .4) ? 'lob' : 'ground');
    });
  }
  cross(p) { const T = this.teams[p.t], c = T.ps.filter(m => m !== p && m.i > 2 || (m !== p && m.i > 0 && Math.abs(m.x - this.gx(p.t)) < 14)); const m = pick(c.length ? c : T.ps.slice(3).filter(q => q !== p)); this.passTo(p, m, 'cross'); }

  /* ------------------------------------------------------------ passing */
  pass(p, kind, dx, dz) { this.passTo(p, this.aimMate(p, kind, dx, dz), kind); }
  /* who a pass in this direction would go to */
  aimMate(p, kind, dx, dz) {
    const T = this.teams[p.t], l = hyp(dx, dz) || 1; dx /= l; dz /= l; let best = null, bs = 1e9;
    for (const m of T.ps) {
      if (m === p || m.froze > 0) continue; const vx = m.x - p.x, vz = m.z - p.z, d = hyp(vx, vz) || 1, ang = Math.acos(clamp((vx * dx + vz * dz) / d, -1, 1));
      let s = ang * 2.4 + Math.abs(d - 13) * .035 + this.lane(p.x, p.z, m.x, m.z, p.t) * (kind === 'lob' ? .15 : .55); if (m.i === 0) s += 1.5 + (ang > .5 ? 4 : 0); if (kind === 'lob') s -= d * .02; if (d < 3) s += 1;
      if (s < bs) { bs = s; best = m; }
    }
    return best;
  }
  passTo(p, m, kind) {
    const b = this.ball, T = this.teams[p.t], user = p.t === this.user;
    p.act = { k: kind === 'throw' ? 'throwin' : p.i === 0 && b.y > .5 ? 'throw' : 'pass', t: 0, d: .38, at: kind === 'throw' ? .16 : .075, fn: () => {
      if (b.o && b.o !== p) return; const T2 = kind === 'cross' ? { x: this.gx(p.t) - T.dir * rnd(4.5, 8), z: clamp(m.z * .6 + rnd(-1.5, 1.5), -5, 5) } : null;
      let tx = m.x, tz = m.z, v0 = 14, t = .6; const x0 = b.x, z0 = b.z, y0 = Math.max(R, b.y), err = (100 - p.s.pas) * .0011 * (user ? .8 : T.lv.err);
      for (let k = 0; k < 3; k++) { const d = hyp(tx - x0, tz - z0); if (kind === 'ground' || kind === 'through') { v0 = clamp(Math.sqrt(115 + 2 * ROLL * d), 12, 30); t = (v0 - Math.sqrt(Math.max(9, v0 * v0 - 2 * ROLL * d))) / ROLL; } else t = kind === 'throw' ? clamp(d / 13, .4, 1.1) : clamp(d / 16.5, .75, 1.75); tx = m.x + m.vx * t * .9; tz = m.z + m.vz * t * .9; if (kind === 'through') { const gd = this.gx(p.t) - m.x, l = hyp(gd, m.z * .5) || 1, a = clamp(4 + d * .22, 4, 9); tx += gd / l * a; tz += -m.z * .5 / l * a; } }
      if (T2) { tx = T2.x; tz = T2.z; t = clamp(hyp(tx - x0, tz - z0) / 17, .8, 1.5); }
      tx = clamp(tx, -HL + 1, HL - 1); tz = clamp(tz, -HW + 1, HW - 1);
      let dx = tx - x0, dz = tz - z0; const d = hyp(dx, dz) || 1, a = Math.atan2(dx, dz) + rnd(-1, 1) * err * 2.2; dx = Math.sin(a); dz = Math.cos(a);
      b.o = null; b.ct = 0; b.shot = null; p.lock = .32; b.prev = b.last; b.last = p; b.recv = m; b.passer = p; b.passT = this.time;
      if (kind === 'ground' || kind === 'through') { if (kind === 'through') v0 = clamp(v0 * .9, 11, 27); b.vx = dx * v0; b.vz = dz * v0; b.vy = 0; b.y = Math.max(R, Math.min(b.y, .5)); }
      else { const h = d / t; b.vx = dx * h; b.vz = dz * h; b.vy = ((kind === 'cross' ? 1.9 : .9) - y0) / t + .5 * G * t; }
      T.st.pass++; p.h = a; this.emit('pass', { p, to: m, kind }); if (user && m.i) this.ctrl = m;
    } };
  }

  /* ------------------------------------------------------------ shooting */
  shoot(p, c, aim, aimed, set) {
    const b = this.ball, T = this.teams[p.t], user = p.t === this.user, gx = this.gx(p.t), gk = this.opp(p.t).ps[0], high = b.y;
    const pr = this.pressureOn(p), d0 = hyp(gx - p.x, p.z), perfect = c >= .6 && c <= .78;
    // no stick: go for the side the keeper leaves open
    let tz = aimed && Math.abs(aim) > .25 ? clamp(aim * 1.35, -1, 1) * (GW - .55) : (gk.z > 0 ? -1 : 1) * (GW - 1); if (user && !aimed) tz *= .8;
    let ty = R + .1 + Math.pow(c, 1.7) * 3.35, sp = 20 + c * 13 + (p.s.sht - 80) * .09; if (perfect) { sp += 3; ty = Math.min(ty, GH - .42); }
    const skill = (118 - p.s.sht) * .012 * (user ? (perfect ? .35 : .85) : T.lv.err * (perfect ? .7 : 1)), e = skill * (.5 + d0 * .062) * (pr < 1.5 ? 1.55 : 1) * (set ? .7 : 1);
    tz += rnd(-1, 1) * e * 3.4; ty = Math.max(R, ty + rnd(-1, 1) * e * 1.5);
    const k = high > 1.45 ? 'head' : high > .6 ? 'volley' : 'shoot';
    p.act = { k, t: 0, d: k === 'shoot' ? .5 : .6, at: k === 'shoot' ? .12 : .08, fn: () => this.strike(p, gx, ty, tz, k === 'head' ? sp * .8 : sp, { perfect, how: k, top: ty > GH - .95 && Math.abs(tz) > GW - 1.35 }) };
    if (k === 'head') { p.vy = 4.2; p.y = Math.max(p.y, .02); }
    p.face = Math.atan2(gx - p.x, tz - p.z); p.h = p.face;
  }
  strike(p, gx, ty, tz, sp, info) {
    const b = this.ball, T = this.teams[p.t]; if (b.o && b.o !== p) return;
    const dx = gx - b.x, dz = tz - b.z, d = hyp(dx, dz) || 1, t = d / sp, ux = dx / d, uz = dz / d, curl = info.how === 'head' ? 0 : clamp(d - 8, 0, 14) * .62 * Math.sign(tz || 1) * Math.sign(gx);
    // curl bends the ball sideways and is cancelled in the launch, so it still arrives at (ty, tz)
    b.cx = -uz * curl * -1; b.cz = ux * curl; b.ct = t; b.vx = ux * sp - b.cx * t / 2; b.vz = uz * sp - b.cz * t / 2; b.vy = (ty - b.y) / t + .5 * G * t;
    b.o = null; b.recv = null; b.prev = b.last; b.last = p; p.lock = .4; b.shot = { p, t: this.time, on: Math.abs(tz) < GW && ty < GH, ty, tz, ...info };
    T.st.shots++; p.r.sh++; if (b.shot.on) { T.st.on++; this.give(p.t, .05); }
    this.opp(p.t).ps[0].react = 0; this.emit('shot', { p, ...info, sp });
  }
  firstTime(p, k, c, dx, dz) {
    const b = this.ball, T = this.teams[p.t]; p.buf = null;
    if (k === 'shoot') {
      const gx = this.gx(p.t), away = Math.cos(angd(p.h, Math.atan2(gx - p.x, -p.z))) < -.2; b.vx = b.vy = b.vz = 0;
      if (away && b.y > .7 && p.y === 0) { // back to goal: the bicycle kick
        const tz = pick([-1, 1]) * rnd(1.4, 3.2); p.act = { k: 'bike', t: 0, d: 1.05, at: .3, fn: () => this.strike(p, gx, rnd(.6, 2.6), tz, 27, { how: 'bike', perfect: true }) }; p.h = Math.atan2(p.x - gx, p.z); p.vy = 4.6; p.y = .02; p.vx *= .2; p.vz *= .2; b.hang = { p, t: .3 }; b.o = null; this.emit('bike', { p }); return;
      }
      const user = p.t === this.user; this.shoot(p, c, user ? this.in.z : rnd(-1, 1), user ? hyp(this.in.x, this.in.z) > .3 : true); b.hang = { p, t: .1 };
    } else this.pass(p, k === 'lob' ? 'lob' : 'ground', dx, dz);
  }

  /* ------------------------------------------------------------ winning it back */
  tackle(p, dx, dz) {
    const b = this.ball, o = b.o; p.cool = .55; p.act = { k: 'tackle', t: 0, d: .36, at: .1, fn: () => {
      if (!b.o || b.o.t === p.t || this.dist(p, b) > 1.75) return; const v = b.o, prot = Math.cos(angd(v.h, Math.atan2(p.x - v.x, p.z - v.z))); // shielding with the back helps
      const q = clamp(.5 + (p.s.def - v.s.def) * .008 + prot * .28 + (v.sprinting ? .12 : 0) - (v.stam > .5 ? 0 : -.08), .18, .95) * (p.t === this.user ? 1.08 : 1);
      if (Math.random() < q) this.steal(p, v); else this.emit('miss', { p });
    } };
    if (o) { const d = this.dist(p, o); if (d < 3) { const a = Math.atan2(b.x - p.x, b.z - p.z); p.h = a; p.vx = Math.sin(a) * 8.5; p.vz = Math.cos(a) * 8.5; } else p.h = Math.atan2(dx, dz); }
  }
  slide(p, dx, dz) {
    const b = this.ball; let a = Math.atan2(dx, dz); const t = b.o || b, ba = Math.atan2(t.x + (t.vx || 0) * .25 - p.x, t.z + (t.vz || 0) * .25 - p.z); if (Math.abs(angd(a, ba)) < 1.1) a = ba;
    p.h = a; p.cool = 1.3; p.act = { k: 'slide', t: 0, d: .85, hit: false }; this.emit('slide', { p });
  }
  slideHit(p) {
    const a = p.act, b = this.ball; if (a.hit || a.t > .6 || this.phase !== 'play') return; const fx = p.x + Math.sin(p.h) * .8, fz = p.z + Math.cos(p.h) * .8;
    if (b.y < .8 && hyp(b.x - fx, b.z - fz) < .85 && (!b.o || b.o.t !== p.t)) {
      a.hit = true; const v = b.o; if (v) { v.act = { k: 'hurt', t: 0, d: .5 }; v.lock = .6; this.win(p); }
      b.o = null; b.recv = null; b.shot = null; b.ct = 0; b.last = p; p.lock = .25; const s = rnd(7, 11), h = p.h + rnd(-.5, .5); b.vx = Math.sin(h) * s; b.vz = Math.cos(h) * s; b.vy = rnd(0, 2.5); this.emit('tackle', { p, slide: true }); return;
    }
    for (const v of this.opp(p.t).ps) if (hyp(v.x - fx, v.z - fz) < .7 && v.y < .4 && v === b.o) {
      a.hit = true; v.act = { k: 'fall', t: 0, d: 1.3 }; v.lock = 1.2; v.vx = Math.sin(p.h) * 5; v.vz = Math.cos(p.h) * 5; b.o = null; this.teams[p.t].st.fouls++; this.emit('foul', { p, v });
      const own = this.teams[p.t].dir * -HL, box = Math.abs(v.x - own) < BD && Math.abs(v.z) < BW; this.dead(box ? 'penalty' : 'freekick', v.t, box ? own - Math.sign(own) * F.PEN : v.x, box ? 0 : clamp(v.z, -HW + 1, HW - 1), 1.3); return;
    }
  }
  win(p) { this.teams[p.t].st.tackles++; p.r.tk++; this.give(p.t, .03); }
  steal(p, v) { const b = this.ball; v.lock = .7; v.act = { k: 'hurt', t: 0, d: .45 }; v.contest = 0; this.win(p); this.gain(p); this.emit('tackle', { p, v }); }

  /* ------------------------------------------------------------ outfield AI */
  think(p, dt) {
    const b = this.ball, T = this.teams[p.t], d = T.dir, L = T.lv, ph = this.phase;
    if (ph === 'dead') { this.go(p, p.x, p.z); return; }
    const hx = HOME[p.i][0], hz = HOME[p.i][1] * d;
    if (ph === 'restart') {
      const r = this.rs; if (r.kind === 'throwin' || r.kind === 'goalkick') { let x = clamp(hx * HL * d + r.x * .5, -HL + 3, HL - 3), z = hz * HW * .9 + r.z * .35; if (r.team !== p.t && hyp(x - r.x, z - r.z) < 6) { x = r.x - 7 * d; } this.go(p, x, z, true, 1); }
      p.face = Math.atan2(b.x - p.x, b.z - p.z); return;
    }
    if (b.o === p) return this.owner(p, dt);
    if (b.recv === p && !b.o) { const q = this.intercept(p, 7.6 * L.spd); this.go(p, q.x, q.z, true, .15); if (!p.buf && p.think <= 0) { p.think = .3; this.oneTouch(p, q); } return; }
    if (T.has === true) { // support: hold the shape, but look for the open pocket near it
      if (p.think <= 0) {
        p.think = .35 + rnd(.25); const c = b.o || b.recv || b, push = clamp(c.x * d / HL, -1, 1); let best = -1e9;
        const bx = clamp((hx + .24 + push * .5) * HL, -HL * .8, HL - (p.i === 5 ? 6 : 9)) * d, bz = clamp(hz * HW * (p.i < 3 ? .85 : 1.02) + c.z * .16, -HW + 2, HW - 2);
        for (let k = 0; k < 8; k++) { const x = clamp(bx + (k ? rnd(-7, 7) : 0), -HL + 3, HL - 3), z = clamp(bz + (k ? rnd(-6, 6) : 0), -HW + 1.5, HW - 1.5); let o = 9; for (const q of this.opp(p.t).ps) o = Math.min(o, hyp(q.x - x, q.z - z)); for (const q of T.ps) if (q !== p) o = Math.min(o, hyp(q.tx - x, q.tz - z) * .8); const s = o * 1.1 - this.lane(c.x, c.z, x, z, p.t) * 4 + (x * d) * .06 - hyp(x - bx, z - bz) * .22; if (s > best) { best = s; p.tx = x; p.tz = z; } }
        p.burst = p.i >= 3 && Math.random() < .4;
      }
      const far = this.go(p, p.tx, p.tz, p.burst, .8); if (far < .9) p.face = Math.atan2(b.x - p.x, b.z - p.z); return;
    }
    const you = this.user === p.t; // a person defends for this side, so the pressing teammate keeps some distance
    if (p === T.presser || p === T.second) {
      if (!b.o) { const q = this.intercept(p, 7.8 * L.spd); this.go(p, q.x, q.z, true, .1); return; }
      const o = b.o, gx = -d * HL, l = hyp(gx - o.x, o.z) || 1, off = p === T.second ? 2.8 : you && this.ctrl !== p ? 2.4 : clamp(1.75 - L.tackle * .5, .6, 1.7) * (Math.abs(o.x - gx) < 14 ? .6 : 1);
      const x = o.x + o.vx * .22 + (gx - o.x) / l * off, z = o.z + o.vz * .22 - o.z / l * off, dd = this.dist(p, o); this.go(p, x, z, dd > 2.2, .1);
      if (o.i && dd < 1.7 && p.cool <= 0 && p.think <= 0) { p.think = L.think; if (Math.random() < .2 * L.tackle) { const behind = Math.cos(angd(o.h, Math.atan2(p.x - o.x, p.z - o.z))) < -.3; if (!behind && Math.random() < .12 * L.tackle && o.sprinting) this.slide(p, o.x - p.x, o.z - p.z); else this.tackle(p, o.x - p.x, o.z - p.z); p.cool += .9 / L.tackle; } }
      return;
    }
    const gx = -d * HL; let x = clamp(hx * HL * d + (b.x) * .55 - d * 3, -HL + 4, HL - 4), z = hz * HW * .72 + b.z * .36;
    if (p.mark) { const m = p.mark, l = hyp(gx - m.x, m.z) || 1, k = (p.i < 3 ? .5 : .3) + this.teams[p.t].lv.tackle * .08; x = lerp(x, m.x + (gx - m.x) / l * 2.6, k); z = lerp(z, m.z - m.z / l * 2.6, k); }
    if (p.i < 3 && b.o && (b.o.x - x) * d < 0) x = b.o.x - d * 3; // never let the runner get behind the last line
    const far = this.go(p, clamp(x, -HL + 2, HL - 2), clamp(z, -HW + 1, HW - 1), hyp(x - p.x, z - p.z) > 5, .7); if (far < .8) p.face = Math.atan2(b.x - p.x, b.z - p.z);
  }
  oneTouch(p, q) { const gd = hyp(this.gx(p.t) - q.x, q.z), T = this.teams[p.t]; if (q.t < .7 && gd < 14 && Math.random() < .45 * T.lv.shoot) p.buf = { k: 'shoot', t: .9 }; }
  bestPass(p, any = false) {
    const T = this.teams[p.t], d = T.dir, gx = d * HL; let out = { m: null, s: -1e9, risk: 1 };
    for (const m of T.ps) {
      if (m === p || m.froze > 0 || (m.act && m.act.k === 'fall')) continue; const l = this.dist(p, m); if (l < 4 || l > 34) continue; const risk = this.lane(p.x, p.z, m.x, m.z, p.t, 3); let o = 9; for (const q of this.opp(p.t).ps) o = Math.min(o, this.dist(q, m));
      let s = (m.x - p.x) * d * .11 + o * .34 - risk * 4.6 - Math.abs(l - 13) * .03 + (hyp(gx - m.x, m.z) < 16 ? 1.1 : 0); if (m.i === 0) s -= any ? 1.5 : 3; if (m === this.ball.passer) s -= .35;
      if (s > out.s) out = { m, s, risk, o };
    }
    if (!out.m) out.m = T.ps[p.i === 5 ? 4 : 5];
    return out;
  }
  owner(p, dt) {
    const T = this.teams[p.t], L = T.lv, d = T.dir, gx = d * HL, gd = hyp(gx - p.x, p.z), pr = this.pressureOn(p); p.hold += dt;
    if (p.act) { p.wx = Math.sin(p.h) * .5; p.wz = Math.cos(p.h) * .5; return; }
    if (p.think <= 0 && this.phase === 'play') {
      p.think = L.think * rnd(.7, 1.3);
      if (T.energy >= 1 && gd < 27 && Math.random() < L.sup * .5) return this.superStart(p);
      const open = 1 - this.lane(p.x, p.z, gx, clamp(-p.z * .1, -2, 2), p.t, 1.6) * .8, ang = Math.abs(p.z) / Math.max(1, Math.abs(gx - p.x));
      const want = (gd < 9 ? 1 : gd < 14 ? .72 : gd < 20 ? .42 : gd < 26 ? .13 : 0) * open * L.shoot * (ang > 1.6 ? .3 : 1);
      if (Math.random() < want) return this.shoot(p, clamp(.38 + gd * .013 + rnd(-.12, .14), .25, .85), pick([-1, 1]) * rnd(.45, 1), true);
      const o = this.bestPass(p), need = p.hold < .35 ? 3.4 : pr < 1.6 ? .5 : pr < 3 ? 1.7 : p.hold > 2.6 ? 1.6 : 3;
      if (o.s > need && (o.risk < .5 || pr < 1.3) && Math.random() < .65) { const lead = (o.m.x - p.x) * d > 2 && o.o > 3 && Math.random() < .45, high = o.risk > .55; return this.passTo(p, o.m, high ? 'lob' : lead ? 'through' : 'ground'); }
      if (ang > 1 && gd < 17 && Math.abs(p.z) > 8 && Math.random() < .5) { const c = T.ps.filter(m => m !== p && m.i > 2 && Math.abs(m.x - gx) < 13); if (c.length) return this.passTo(p, pick(c), 'cross'); }
      // carry it: aim for goal, steer round whoever is close
      let vx = gx - d * 4 - p.x, vz = -p.z * (gd < 22 ? .9 : .25); const l = hyp(vx, vz) || 1; vx /= l; vz /= l;
      for (const q of this.opp(p.t).ps) { const ex = p.x - q.x, ez = p.z - q.z, e = hyp(ex, ez); if (e < 5.5) { const w = (5.5 - e) * .26, side = Math.sign(vx * ez - vz * ex) || 1; vx += ex / e * w * .5 - vz * side * w * -.7; vz += ez / e * w * .5 + vx * side * w * .7; } }
      if (p.z > HW - 3) vz -= 1; if (p.z < -HW + 3) vz += 1; if (Math.abs(p.x) > HL - 3) vx -= Math.sign(p.x) * 1.2;
      const n = hyp(vx, vz) || 1; p.dx = vx / n; p.dz = vz / n; p.burst = pr > 3 ? Math.random() < .6 : Math.random() < .35;
    }
    p.wx = p.dx ?? d; p.wz = p.dz ?? 0; p.run = p.burst;
  }

  /* ------------------------------------------------------------ goalkeeper */
  keeper(p, dt) {
    const b = this.ball, T = this.teams[p.t], L = T.lv, d = T.dir, gx = -d * HL;
    if (p.act && p.act.k !== 'throw' && p.act.k !== 'catch') return;
    if (b.o === p) {
      p.hold += dt; p.face = Math.atan2(d, 0); const you = p.t === this.user; if (you) return;
      if (p.hold > .9 && !p.act) { const o = this.bestPass(p, true); this.passTo(p, o.m, o.risk > .4 || Math.random() < .3 ? 'lob' : 'ground'); } return;
    }
    if (this.phase === 'restart' && this.rs.kind === 'penalty' && this.rs.team !== p.t) { p.z += Math.sin(this.time * 5) * dt * 1.2; p.face = Math.atan2(d, 0); return; }
    if (this.phase !== 'play' && this.phase !== 'dead') { this.go(p, gx + d * 1.2, 0, false, .4); p.face = Math.atan2(b.x - p.x, b.z - p.z); return; }
    // a shot on its way: read it, wait out the reaction time, then go
    if (!b.o && b.vx * -d > 7 && (b.shot || Math.abs(b.x - gx) < 14) && !b.sup) {
      const px = p.x, tt = (px - b.x) / b.vx;
      if (tt > 0 && tt < 1.6) {
        const cz = b.ct > 0 ? .5 * b.cz * Math.min(tt, b.ct) ** 2 : 0, z = b.z + b.vz * tt + cz; let y = b.y + b.vy * tt - .5 * G * tt * tt; if (y < R) y = R + Math.abs(y - R) * .3;
        const tg = (gx - b.x) / b.vx, zg = b.z + b.vz * tg + cz; p.react += dt;
        if (Math.abs(zg) < GW + .7 && y < GH + .7 && p.react > L.gkD * (b.shot?.perfect ? 1.25 : 1)) {
          const dz = z - p.z, side = Math.sign(dz) || 1, need = Math.abs(dz); p.face = Math.atan2(b.x - p.x, b.z - p.z);
          if (need < .75 && y < 2.1) { this.go(p, p.x, z, true, .05); return; }
          if (tt < .62) { const reach = clamp(tt, .16, .55), run = Math.min(Math.max(0, need - 1.15), L.gkV * reach); p.act = { k: 'dive', t: 0, d: Math.max(.95, reach + .5), reach, side, x0: p.x, z0: p.z, x1: p.x + d * .2, z1: p.z + side * run, up: clamp(y - .55, 0, 1.55), ty: y }; p.h = Math.atan2(d, 0); this.emit('dive', { p }); return; }
          this.go(p, p.x, p.z + dz * .6, true, .05); return;
        }
      }
      p.face = Math.atan2(b.x - p.x, b.z - p.z); return;
    }
    p.react = 0;
    const bd = hyp(b.x - gx, b.z); // come out for a loose ball, or to narrow the angle one on one
    if (!b.o && b.y < 2.4 && Math.abs(b.x - gx) < BD + 2 && Math.abs(b.z) < BW) { const me = this.intercept(p, 7.4), th = Math.min(...this.opp(p.t).ps.slice(1).map(o => this.intercept(o, 8).t)); if (me.t < th + .1) { this.go(p, me.x, me.z, true, .1); return; } }
    let out = clamp(1 + bd * .07, 1, 3.6); if (b.o && b.o.t !== p.t && bd < 13 && Math.abs(b.z) < 9) { const cover = T.ps.slice(1).some(q => (q.x - b.o.x) * d < 0 && this.dist(q, b.o) < 5); if (!cover) out = clamp(bd * .42, 1.2, 5.5); }
    const l = bd || 1; this.go(p, gx + (b.x - gx) / l * out + d * .15, clamp(b.z / l * out * 1.15, -GW + .4, GW - .4), bd < 16, .12); p.face = Math.atan2(b.x - p.x, b.z - p.z);
  }
  partyMove(p) {
    const s = this.scorer; if (p.t !== this.scored) { p.wx = p.wz = 0; return; }
    if (p === s) { const c = Math.sign(s.x || 1) * (HL - 5), z = (Math.sign(s.z) || 1) * (HW - 3); if (this.pt < 1.35) this.go(p, c, z, true, .5); else if (hyp(p.vx, p.vz) < 1) p.face = 0; return; }
    if (p.i) { const o = [1, 2, -1, -2, 3, -3][p.i - 1 >= s.i ? p.i - 2 : p.i - 1] ?? 3, d = this.go(p, s.x + o * 1.05, s.z - .15, true, .3); if (d < .5) p.face = 0; }
  }

  /* ------------------------------------------------------------ bodies and the ball */
  bodies() {
    const a = this.all; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) {
      const p = a[i], q = a[j], dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz); if (d > .8 || d < 1e-4 || p.act?.k === 'dive' || q.act?.k === 'dive' || p.act?.k === 'slide' || q.act?.k === 'slide') continue;
      const k = (.8 - d) / 2; p.x -= dx / d * k; p.z -= dz / d * k; q.x += dx / d * k; q.z += dz / d * k;
    }
  }
  gain(p) {
    const b = this.ball, T = this.teams[p.t], from = b.passer;
    if (from && from.t === p.t && from !== p && this.time - b.passT < 4 && b.recv) { T.st.passOk++; from.r.p++; this.give(p.t, .012); b.assist = { p: from, t: this.time }; }
    const saved = p.i === 0 && b.shot && b.shot.p.t !== p.t; if (b.last !== p) { b.prev = b.last; b.last = p; } b.o = p; b.recv = null; b.passer = null; b.ct = 0; b.shot = null; b.vx = b.vy = b.vz = 0; p.hold = 0; p.contest = 0; p.think = p.t === this.user ? p.think : Math.max(p.think, this.teams[p.t].lv.think * .7);
    for (const o of this.opp(p.t).ps) o.contest = 0; if (p.i === 0) b.y = 1.1; this.emit('gain', { p, saved });
    if (p.t === this.user && p.i) this.ctrl = p;
  }
  touches(dt) {
    const b = this.ball; if (b.sup) return;
    if (b.o) { // shoulder to shoulder: whoever stays on the ball long enough takes it
      const o = b.o; if (o.i === 0) return;
      for (const q of this.opp(o.t).ps) { if (q.act || q.froze > 0 || q.lock > 0) { q.contest = 0; continue; } const e = hyp(q.x - b.x, q.z - b.z); if (e < (q.i === 0 ? 1.25 : .8)) { q.contest += dt * (q.i === 0 ? 3.2 : q.t === this.user && this.ctrl === q ? 1.5 : .75 * this.teams[q.t].lv.tackle); if (q.contest > .5) { q.contest = 0; if (q.i === 0) { o.lock = .6; this.gain(q); this.give(q.t, .05); this.emit('smother', { p: q }); } else this.steal(q, o); return; } } else q.contest = Math.max(0, q.contest - dt); }
      return;
    }
    const s = hyp(b.vx, b.vy, b.vz); let best = null, bd = 1e9;
    for (const p of this.all) {
      if (p.lock > 0 || p.froze > 0 || (p.act && ['fall', 'hurt', 'slide', 'bike'].includes(p.act.k))) continue;
      if (p.i === 0 && Math.abs(p.x + this.teams[p.t].dir * HL) < BD && Math.abs(p.z) < BW) { if (this.save(p, s)) return; continue; }
      const d = hyp(p.x - b.x, p.z - b.z); if (d > .95 || b.y > 2.15 + p.y) continue; if (d < bd) { bd = d; best = p; }
    }
    if (!best) return; const p = best;
    if (p.buf) { const f = p.buf; if (b.y < 2.1) return this.firstTime(p, f.k, .6, f.x, f.z); }
    if (b.shot && b.shot.p.t === p.t && s > 15) return; // let a teammate's shot through
    if (b.recv === p ? s < 30 : s < 13.5) { if (b.y > 1.5 && b.recv !== p && s > 12) return; return this.gain(p); }
    if (bd < .46) { const h = Math.atan2(b.x - p.x, b.z - p.z) + rnd(-.7, .7), v = s * .34; b.vx = Math.sin(h) * v; b.vz = Math.cos(h) * v; b.vy = rnd(1, 4); if (Math.abs(b.x) > HL - 12 && p.x * this.teams[p.t].dir < 0 && Math.random() < .4) { b.vx = Math.sign(b.x) * rnd(9, 13); b.vz = (Math.sign(b.z) || 1) * rnd(5, 9); } b.ct = 0; b.shot = null; b.prev = b.last; b.last = p; b.recv = null; p.lock = .2; this.emit('block', { p }); }
  }
  /* the keeper's body and hands as one capsule: upright when standing, stretched when diving */
  save(p, s) {
    const b = this.ball, a = p.act, dx = Math.abs(b.x - p.x); let hit = false, stretch = false;
    if (dx > .75) return false;
    if (a?.k === 'dive') { const u = clamp((b.z - p.z) * a.side, -.3, 1.45), y = .45 + p.y * .9, e = hyp((b.z - p.z) - u * a.side, b.y - (y + u * .18)); hit = e < .55; stretch = u > .85; } else { const top = 2.25; hit = Math.abs(b.z - p.z) < .68 && b.y < top; }
    if (!hit) return false; const own = b.last && b.last.t === p.t && !b.shot; if (own && s < 20) { this.gain(p); return true; }
    const T = this.teams[p.t], shot = b.shot; if (shot && shot.p.t !== p.t) { T.st.saves++; p.r.sv++; this.give(p.t, .05); }
    if (s < 19 || (!stretch && s < 27 && Math.random() < .7)) { this.gain(p); if (!a) p.act = { k: 'catch', t: 0, d: .4 }; if (shot) this.emit('save', { p, hold: true }); return true; }
    const d = T.dir, side = Math.sign(b.z - p.z) || 1; b.vx = d * rnd(1, 8); b.vz = side * rnd(5, 11); b.vy = rnd(2, 6); if (Math.abs(b.z) > 1.6 && Math.random() < .5) { b.vx = -d * rnd(2, 4); b.vz = Math.sign(b.z) * rnd(10, 13); } b.ct = 0; b.shot = null; b.prev = b.last; b.last = p; b.recv = null; p.lock = .35; this.emit('save', { p, hold: false }); return true;
  }
  ballStep(dt) {
    const b = this.ball; if (b.hang) { const p = b.hang.p; b.hang.t -= dt; b.vx = b.vz = b.vy = 0; if (b.hang.t <= 0) b.hang = null; return; }
    if (b.sup) return this.superFly(dt);
    if (b.o) {
      const p = b.o, s = hyp(p.vx, p.vz), gk = p.i === 0, r = gk ? .42 : .55 + s * .055 + (s > 1 ? Math.sin(this.time * (8 + s * .8)) * .13 : 0), tx = p.x + Math.sin(p.h) * r, tz = p.z + Math.cos(p.h) * r, k = 1 - Math.exp(-(gk ? 30 : 20) * dt), ox = b.x, oz = b.z;
      b.x = lerp(b.x, tx, k); b.z = lerp(b.z, tz, k); b.y = lerp(b.y, gk ? 1.12 + p.y : R, 1 - Math.exp(-14 * dt)); b.vx = (b.x - ox) / dt; b.vz = (b.z - oz) / dt; b.vy = 0; return;
    }
    if (this.phase === 'restart') return;
    const n = hyp(b.vx, b.vz) > 14 ? 3 : 1, h = dt / n;
    for (let i = 0; i < n; i++) {
      if (b.ct > 0) { b.vx += b.cx * h; b.vz += b.cz * h; b.ct -= h; }
      b.vy -= G * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h;
      if (b.y < R) { b.y = R; if (b.vy < -1.6) { this.emit('bounce', { v: -b.vy }); b.vy *= -.52; b.vx *= .86; b.vz *= .86; } else { b.vy = 0; const s = hyp(b.vx, b.vz), q = Math.max(0, s - ROLL * h); if (s > 0) { b.vx *= q / s; b.vz *= q / s; } } }
      this.frame(b);
    }
    if (b.shot && (this.time - b.shot.t > 2 || hyp(b.vx, b.vz) < 7)) b.shot = null;
  }
  frame(b) {
    const s = Math.sign(b.x), ax = Math.abs(b.x); if (ax < HL - .6) return;
    const hit = (nx, ny, nz) => { const v = b.vx * nx + b.vy * ny + b.vz * nz; if (v >= 0) return; b.vx -= 1.65 * v * nx; b.vy -= 1.65 * v * ny; b.vz -= 1.65 * v * nz; b.ct = 0; if (v < -3) this.emit('post', { v: -v }); };
    if (b.y < GH) for (const pz of [-GW, GW]) { const dx = b.x - s * HL, dz = b.z - pz, d = hyp(dx, dz); if (d < R + .09 && d > 0) { b.x += dx / d * (R + .09 - d); b.z += dz / d * (R + .09 - d); hit(dx / d, 0, dz / d); } }
    if (Math.abs(b.z) < GW) { const dx = b.x - s * HL, dy = b.y - GH, d = hyp(dx, dy); if (d < R + .09 && d > 0) { b.x += dx / d * (R + .09 - d); b.y += dy / d * (R + .09 - d); hit(dx / d, dy / d, 0); } }
    if (ax > HL + .2 && Math.abs(b.z) < GW + .2 && b.y < GH + .1 && this.phase !== 'play') { // inside the net
      if (ax > HL + 1.9) { if (Math.abs(b.vx) > 4) this.emit('net', { x: b.x, y: b.y, z: b.z, v: Math.abs(b.vx) }); b.x = s * (HL + 1.9); b.vx *= -.12; b.vz *= .4; b.vy *= .5; } if (Math.abs(b.z) > GW - .25) { b.z = Math.sign(b.z) * (GW - .25); b.vz *= -.15; b.vx *= .6; } if (b.y > GH - .3) { b.y = GH - .3; b.vy = Math.min(0, b.vy); }
    }
  }
  bounds() {
    const b = this.ball, ax = Math.abs(b.x), s = Math.sign(b.x); if (b.sup || this.phase !== 'play') return;
    if (ax > HL + R && Math.abs(b.z) < GW && b.y < GH) return this.goal(s);
    const lt = b.last ? b.last.t : 0;
    if (ax > HL + R) { const def = this.teams[0].dir === -s ? 0 : 1; b.o = null; if (this.training) return this.dead('freekick', 0, this.teams[0].dir * 14, 0, .5); if (lt === def) { this.teams[1 - def].st.corners++; this.dead('corner', 1 - def, s * (HL - .4), Math.sign(b.z || 1) * (HW - .4)); } else this.dead('goalkick', def, s * (HL - 5), Math.sign(b.z || 1) * 3); return; }
    if (Math.abs(b.z) > HW + R) { b.o = null; this.dead('throwin', this.training ? 0 : 1 - lt, clamp(b.x, -HL + 1, HL - 1), Math.sign(b.z) * HW); }
  }
  goal(s) {
    const b = this.ball, t = this.teams[0].dir === s ? 0 : 1, T = this.teams[t]; let p = b.last, own = false;
    if (p.t !== t) { if (b.prev && b.prev.t === t && b.shotBy === b.prev) p = b.prev; else if (b.prev && b.prev.t === t && p.i === 0) p = b.prev; else own = true; }
    T.score++; const as = !own && b.assist && b.assist.p !== p && b.assist.p.t === t && this.time - b.assist.t < 9 ? b.assist.p : null; if (!own) p.r.g++; if (as) as.r.a++;
    const top = b.y > GH - 1 && Math.abs(b.z) > GW - 1.5; this.scored = t; this.scorer = own ? T.ps[5] : p; this.phase = 'goal'; this.pt = 0; b.o = null; b.shot = null; b.recv = null;
    for (const q of this.all) { q.charge = -1; q.buf = null; q.froze = 0; } this.give(1 - t, .22);
    const g = { t, p: this.scorer, own, as, top, min: this.minute(), sup: b.supGoal || null }; b.supGoal = null; this.goals.push(g); this.emit('goal', g);
  }
  minute() { const m = Math.floor(clamp(this.clock / this.half, 0, 1) * 45); return this.period === 1 ? m + 1 : this.period === 2 ? 45 + m + 1 : 90 + Math.floor((this.clock) / 4 % 30); }

  /* ------------------------------------------------------------ super shots */
  superStart(p) {
    const T = this.teams[p.t], b = this.ball; T.energy = 0; T.st.supers++; p.charge = -1; b.o = p; this.phase = 'super'; this.pt = 0;
    const gx = this.gx(p.t); p.h = Math.atan2(gx - p.x, -p.z); p.act = { k: 'super', t: 0, d: 2.35 }; p.vx = p.vz = 0;
    this.sup = { p, t: p.t, k: T.d.power.k, len: 2.05 };
    this.qte = this.user < 0 ? null : { t: 0, at: 1.62, win: .13, hit: null, side: this.user === p.t ? 'atk' : 'def' };
    this.emit('super', { p, power: T.d.power });
  }
  superStep(dt) {
    const s = this.sup, q = this.qte, p = s.p, b = this.ball; p.act.t += dt; b.x = p.x + Math.sin(p.h) * .62; b.z = p.z + Math.cos(p.h) * .62; b.y = lerp(b.y, R + (this.pt > .8 ? .55 : 0), 5 * dt);
    if (q) { q.t += dt; if (this.in.any && q.hit === null && q.t > .75) { const e = Math.abs(q.t - q.at); q.hit = e < .07 ? 1 : e < .16 ? .6 : 0; this.emit('qte', { v: q.hit }); } }
    if (this.pt < s.len) return;
    const gx = this.gx(p.t), T = this.teams[p.t], gk = this.opp(p.t).ps[0], d = hyp(gx - b.x, b.z), lvl = [.1, .3, .5, .72];
    const at = q?.side === 'atk' ? (q.hit ?? 0) : lvl[this.user < 0 ? 1 : this.level] * rnd(.5, 1.4), df = q?.side === 'def' ? (q.hit ?? 0) : lvl[this.user < 0 ? 1 : this.level] * rnd(.5, 1.4);
    const save = clamp(.26 + (df - at) * .42 + clamp((d - 14) / 26, 0, .32) - (p.i === 5 ? .08 : 0) - (p.s.sht - 80) * .006, .04, .93), saved = Math.random() < save;
    const tz = pick([-1, 1]) * rnd(1.1, 3.2), ty = rnd(.7, 2.4); b.o = null; b.prev = b.last; b.last = p; b.recv = null;
    b.sup = { p, k: s.k, t: 0, d: clamp(d / 27, .62, 1.5), x0: b.x, y0: b.y, z0: b.z, x1: gx, y1: ty, z1: tz, saved, hit: new Set(), seed: rnd(9) }; b.supGoal = T.d.power; p.lock = .6; T.st.shots++; T.st.on++; p.r.sh++;
    this.phase = 'play'; this.qte = null; this.emit('superkick', { p, how: s.k, saved });
    if (s.k === 'snow') { for (const o of this.opp(p.t).ps) if (this.dist(o, p) < 12 || o.i === 0) o.froze = o.i === 0 ? b.sup.d * .55 : 1.8; this.emit('freeze', { t: 1 - p.t }); }
    gk.react = 0;
  }
  superFly(dt) {
    const b = this.ball, s = b.sup, ox = b.x, oy = b.y, oz = b.z; s.t += dt; const u = Math.min(1, s.t / s.d), q = superPath(s, u); b.x = q.x; b.y = Math.max(R, q.y); b.z = q.z; b.vx = (b.x - ox) / dt; b.vy = (b.y - oy) / dt; b.vz = (b.z - oz) / dt;
    const opp = this.opp(s.p.t), gk = opp.ps[0], gx = this.gx(s.p.t);
    for (const o of opp.ps) if (o !== gk && !s.hit.has(o) && hyp(o.x - b.x, o.z - b.z) < 1.35 && b.y < 2.2) { s.hit.add(o); const side = Math.sign((o.z - b.z) || 1); o.act = { k: 'fall', t: 0, d: 1.5 }; o.vy = 4.5; o.y = .02; o.vx = Math.sign(b.vx) * 6; o.vz = side * 6; o.lock = 1.4; this.emit('knock', { p: o }); }
    // the keeper commits to the right side only when the shot is going to be saved
    if (gk.froze <= 0 && !(gk.act && gk.act.k === 'dive') && s.d - s.t < .42) { const z = s.saved ? s.z1 : -s.z1 * .7, side = Math.sign(z - gk.z) || 1, r = Math.max(.18, s.d - s.t); gk.act = { k: 'dive', t: 0, d: 1.2, reach: r, side, x0: gk.x, z0: gk.z, x1: gx - Math.sign(gx) * .8, z1: s.saved ? s.z1 - side * .8 : gk.z + side * 1.6, up: clamp(s.y1 - .5, 0, 1.5), ty: s.y1 }; gk.h = Math.atan2(-Math.sign(gx), 0); this.emit('dive', { p: gk }); }
    if (u < 1) return;
    b.sup = null; if (s.saved) { const T = this.teams[gk.t]; T.st.saves++; gk.r.sv++; this.give(gk.t, .25); b.supGoal = null; b.x = gx - Math.sign(gx) * .9; b.last = gk; gk.lock = .5; b.vx = -Math.sign(gx) * rnd(6, 11); b.vz = Math.sign(s.z1) * rnd(3, 9); b.vy = rnd(4, 7); this.emit('save', { p: gk, hold: false, sup: true }); return; }
    b.x = gx + Math.sign(gx) * .25; b.vx = Math.sign(gx) * 24; b.vz = 0; b.vy = 0; b.y = Math.min(b.y, GH - .3); this.goal(Math.sign(gx));
  }
  mvp() { const s = p => p.r.g * 3 + p.r.a * 1.6 + p.r.tk * .35 + p.r.p * .06 + p.r.sv * .8; return [...this.all].sort((a, b) => s(b) - s(a) + (this.teams[b.t].score - this.teams[a.t].score) * .6)[0]; }
}

/* Every super shot still ends at its target; what differs is the road it takes. */
export function superPath(s, u) {
  const e = u, x = lerp(s.x0, s.x1, e), k = Math.sin(u * Math.PI); let y = lerp(s.y0, s.y1, e), z = lerp(s.z0, s.z1, e);
  if (s.k === 'storm') { const a = u * 15 + s.seed; z += Math.cos(a) * 2.1 * k; y += (1 + Math.sin(a)) * .75 * k; }
  else if (s.k === 'dates') { z += Math.sin(u * 5 + s.seed) * 1.2 * k; y += k * 1.1; }
  else if (s.k === 'wave') y += Math.max(0, Math.sin(u * Math.PI * 2.5)) * 3.1 * (1 - u * .55);
  else if (s.k === 'fog') { z += Math.sin(u * Math.PI) * 4.6 * Math.sign(s.seed - 4.5); y += k * .5; }
  else if (s.k === 'snow') { z += Math.sin(u * Math.PI * 2) * 1.6 * (1 - u); y += k * 1.7; }
  else if (s.k === 'rock') y = lerp(s.y0, .2, Math.min(1, u * 3)) + Math.abs(Math.sin(u * Math.PI * 3)) * 1.7 * (1 - u) + s.y1 * Math.max(0, u - .7) / .3;
  else if (s.k === 'bolt') { const n = 5, i = Math.floor(u * n), f = u * n - i, o = j => j <= 0 || j >= n ? 0 : (j % 2 ? 1 : -1) * 2.7; z += lerp(o(i), o(i + 1), f); y += k * .6; }
  return { x, y, z };
}

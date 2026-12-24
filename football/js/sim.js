/* Match engine: rules, ball, players, AI. No drawing and no DOM, so whole matches can be run in Node (simtest.mjs).
   One unit is 1.3 metres: a pitch of 40 x 22 m, as big as a real five-a-side hall. x runs along the pitch,
   z from the near touchline (0) to the far one (D), y is up. */
export const U = 1.3, P = { L: 20 / U, D: 22 / U, G0: 8.6 / U, G1: 13.4 / U, GH: 1.95 / U, R: .098, BOX: 4.6 / U };
/* a shot starts at this strength the moment the button goes down: a short tap is a real shot */
const TAP = .34;
const { L, D, G0, G1, GH, R } = P, C = D / 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot, mix = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const toward = (v, w, d) => v < w ? Math.min(w, v + d) : Math.max(w, v - d);

/* the ground of each stadium: g = how hard the ball falls, roll = how fast it slows down, up and on = what a bounce keeps of
   its height and speed, sway = the pitch rocks on the water and carries a loose ball from one side to the other */
export const TURF = {
  grass: { g: 11, roll: 3.1, up: .5, on: .84, sway: 0 }, harbour: { g: 11, roll: 2.7, up: .52, on: .88, sway: 1.5 },
  clouds: { g: 6.6, roll: 3.5, up: .76, on: .9, sway: 0 }, roof: { g: 11.5, roll: 2.1, up: .66, on: .93, sway: 0 }
};
/* where each player likes to stand, for a side attacking towards +x: keeper, back, near wing, far wing, striker */
const HOME = [[-.95, .5], [-.5, .5], [-.1, .2], [-.08, .8], [.24, .5]].map(([x, z]) => [x, z * D]);
export const LEVELS = [
  { v: .92, think: .36, tackle: 1.1, win: .5, err: 1.25, gkD: .22, gkV: 4.1, gkS: 1, shoot: 1, press: .65 },
  { v: 1, think: .24, tackle: 2, win: .64, err: 1, gkD: .16, gkV: 4.9, gkS: 1.12, shoot: 1.2, press: .85 },
  { v: 1.09, think: .13, tackle: 3.2, win: .8, err: .7, gkD: .09, gkV: 5.8, gkS: 1.22, shoot: 1.45, press: 1 }
];
const MATE = { v: 1, think: .22, tackle: 1.2, win: .6, err: 1, gkD: .19, gkV: 4.5, gkS: .95, shoot: 1, press: .6 };

// every child also plays differently: v = pace, k = strength of the shot, w = winning the ball
const PLAY = [{ v: 1, k: 1, w: 1 }, { v: .97, k: 1.02, w: 1.14 }, { v: 1.05, k: .95, w: .95 }, { v: 1.03, k: .98, w: .98 }, { v: 1, k: 1.06, w: .94 }];

export class Sim {
  constructor({ user = 0, level = 1, half = 90, turf = 'grass' } = {}) {
    this.turf = TURF[turf] || TURF.grass; this.sway = 0;
    this.user = user; this.half = half; this.period = 1; this.clock = 0; this.time = 0; this.golden = false; this.gt = 0;
    this.teams = [0, 1].map(t => ({ t, dir: t ? -1 : 1, score: 0, ink: 0, lv: t === user ? MATE : LEVELS[level], st: { shots: 0, on: 0, pass: 0, ok: 0, tackles: 0, saves: 0, poss: 0 },
      ps: HOME.map((h, i) => ({ t, i, tr: PLAY[i], x: 0, y: 0, z: 0, vx: 0, vz: 0, wx: 0, wz: 0, wv: 0, face: t ? -1 : 1, ph: rnd(1), act: null, cool: 0, stam: 1, think: rnd(.3), tx: 0, tz: 0, tt: 0, goals: 0 })) }));
    this.all = this.teams.flatMap(T => T.ps); this.ev = []; this.goals = [];
    this.ball = { x: 0, y: R, z: C, vx: 0, vy: 0, vz: 0, a: 0, o: null, last: 0, by: null, recv: null, shot: null, net: false };
    this.lazy = 0; this.in = { x: 0, z: 0, sprint: false, a: false, c: false, ch: false, b: false, bd: false, bu: false };
    this.old = null; this.ctrl = user < 0 ? null : this.teams[user].ps[4]; this.manual = 0; this.swt = -9; this.mine = false; this.charge = -1; this.buf = null; this.phase = 'wait'; this.pt = 0; this.rs = null; this.first = Math.random() < .5 ? 0 : 1;
    this.kickoff(this.first); this.phase = 'wait';
  }
  emit(k, o = {}) { this.ev.push({ k, ...o }); }
  gx(t) { return this.teams[t].dir * L; }
  ink(t, v) { const T = this.teams[t], w = T.ink; T.ink = clamp(w + v * .62, 0, 1); if (w < 1 && T.ink >= 1) this.emit('full', { t }); }
  near(ps, x, z, skip) { let b = null, m = 1e9; for (const p of ps) { if (p === skip) continue; const d = hyp(p.x - x, p.z - z); if (d < m) { m = d; b = p; } } return [b, m]; }

  /* ---------------------------------------------------------------- restarts */
  start() { this.phase = 'restart'; this.pt = 0; this.emit('whistle', { n: 1 }); }
  kickoff(t) {
    for (const T of this.teams) for (const p of T.ps) { const h = HOME[p.i]; p.x = Math.min(h[0], p.i ? -.22 : -1) * L * T.dir; p.z = h[1]; p.vx = p.vz = p.y = 0; p.act = null; p.cool = 0; p.face = T.dir; p.stam = Math.max(p.stam, .7); }
    const k = this.teams[t].ps[4], m = this.teams[t].ps[2]; k.x = -.35 * this.teams[t].dir; k.z = C; m.x = -2.2 * this.teams[t].dir; m.z = C - 3.2;
    this.set('kickoff', t, 0, C, k);
  }
  set(kind, t, x, z, taker) {
    const b = this.ball, T = this.teams[t]; if (!taker) taker = kind === 'goalkick' ? T.ps[0] : this.near(T.ps.slice(1), x, z)[0];
    Object.assign(b, { x, y: R, z, vx: 0, vy: 0, vz: 0, o: null, recv: null, shot: null, net: false, by: null }); this.phase = 'restart'; this.pt = 0; this.charge = -1; this.buf = null;
    this.rs = { kind, t, p: taker, x, z, wait: rnd(.7, 1.2), ready: kind === 'kickoff' }; if (t === this.user) this.ctrl = taker; else if (this.user >= 0) this.pick(true);
  }
  dead(kind, t, x, z) { if (this.phase !== 'play') return; this.phase = 'dead'; this.pt = 0; this.next = [kind, t, x, z]; this.ball.shot = null; this.ball.o = null; this.charge = -1; this.emit('out', { kind, t }); }

  /* ---------------------------------------------------------------- step */
  step(dt) { this.idle(dt);
    this.time += dt; this.pt += dt; this.sway = this.turf.sway * Math.sin(this.time * .75); const b = this.ball, ph = this.phase, live = ph === 'play' || ph === 'restart';
    if (ph === 'wait' || ph === 'end') return this.clear();
    if (live && !this.golden) this.clock = Math.min(this.half, this.clock + dt); if (live && this.golden) { const g = this.gt; this.gt += dt; if (g < 25 && this.gt >= 25) this.emit('weary'); }
    if (ph === 'play') { if (b.o) this.teams[b.o.t].st.poss += dt; if (b.o) this.ink(b.o.t, dt * .008); }
    this.manual -= dt; if (this.user >= 0 && live) this.pick();
    for (const T of this.teams) this.plan(T, dt);
    for (const p of this.all) this.player(p, dt);
    this.bodies(); this.roll(dt);
    if (this.phase === 'play') { this.touch(); this.bounds(); }
    if (this.phase === 'restart') this.restart(dt);
    if (this.phase === 'dead' && this.pt > (this.next[0] === 'kickin' ? .35 : .7)) this.set(...this.next);
    if (this.phase === 'play' && !this.golden && this.clock >= this.half && !b.shot) this.endHalf();
    this.clear();
  }
  /* seconds since the player last touched the controls: a team-mate presses for a player who stands still */
  idle(dt) { const i = this.in; this.lazy = i.a || i.b || i.c || i.ch || i.bd || i.bu || i.sprint || hyp(i.x, i.z) > .1 ? 0 : this.lazy + dt; }
  clear() { const i = this.in; i.a = i.c = i.bd = i.bu = false; }
  endHalf() {
    const [A, B] = this.teams; this.charge = -1; this.emit('whistle', { n: this.period === 1 ? 2 : 3 });
    if (this.period === 1) { this.phase = 'wait'; this.emit('half'); } else if (A.score === B.score) { this.phase = 'wait'; this.emit('golden'); } else { this.phase = 'end'; this.emit('end'); }
  }
  /* a golden goal must not drag on: after 25 s both keepers slowly tire, 0 to 1 */
  get weary() { return this.golden ? clamp((this.gt - 25) / 40, 0, 1) : 0; }
  nextHalf() { this.period++; if (this.period > 2) this.golden = true; else this.clock = 0; for (const T of this.teams) T.dir *= -1; for (const p of this.all) p.stam = 1; this.first = 1 - this.first; this.kickoff(this.first); this.start(); }
  afterGoal() { if (this.golden) { this.phase = 'end'; this.emit('end'); return; } if (this.clock >= this.half) { this.endHalf(); return; } this.kickoff(1 - this.scored); this.start(); }

  /* the person always has the player who matters: the one on the ball, or the one who can reach it first */
  pick(force) {
    const T = this.teams[this.user], b = this.ball; if (this.phase === 'restart' && this.rs.t === this.user) { this.ctrl = this.rs.p; return; }
    const had = this.mine; this.mine = !!(b.o && b.o.t === this.user) || !!(b.recv && b.recv.t === this.user); if (had && !this.mine) { this.manual = 0; force = true; }
    if (b.o && b.o.t === this.user) { this.ctrl = b.o; return; } if (b.recv && b.recv.t === this.user) { this.ctrl = b.recv; return; }
    if (this.in.a && !force) { const c = this.ctrl, q = this.meet(c), o = T.ps.slice(1).filter(p => p !== c && !this.busy(p)).sort((p, r) => hyp(p.x - q.x, p.z - q.z) - hyp(r.x - q.x, r.z - q.z)); if (o[0]) { this.ctrl = o[0]; this.manual = 1.6; this.swt = this.time; this.emit('switch'); } this.in.a = false; return; }
    if (this.manual > 0 && !force) return; const f = T.ps.slice(1), d = p => { const q = this.meet(p); return hyp(p.x - q.x, p.z - q.z) + (this.busy(p) ? 1.5 : 0); }; let n = f[0]; for (const p of f) if (d(p) < d(n)) n = p;
    // never pull a child out of the person's hands: while they steer, control moves on its own only when somebody else is far better placed
    const gap = hyp(this.in.x, this.in.z) > .1 ? 4 : 1.3; if (n === this.ctrl) return; if (!this.ctrl || this.ctrl.i === 0 || force || this.busy(this.ctrl) || (this.time - this.swt > .9 && d(n) < d(this.ctrl) - gap)) { this.ctrl = n; this.swt = this.time; }
  }
  busy(p) { return !!p.act && p.act.k !== 'kick'; }
  /* the spot where p can meet the ball */
  meet(p) {
    const b = this.ball; if (b.recv && b.recv.t !== p.t && b.by && this.time < b.t0 + (this.user === p.t && p === this.ctrl ? 0 : .34)) return { x: b.by.x, z: b.by.z };   // the other side needs a moment to read a pass
    if (b.o) return { x: b.o.x + b.o.vx * .15, z: b.o.z + b.o.vz * .15 }; const v = hyp(b.vx, b.vz); if (v < .4) return { x: b.x, z: b.z };
    for (let t = .05; t < 2.5; t += .07) { const s = b.y > .3 ? 1 : Math.max(.3, 1 - this.turf.roll * t / v / 2), x = b.x + b.vx * t * s, z = b.z + b.vz * t * s; if (hyp(x - p.x, z - p.z) < 4.4 * t + .3) return { x: clamp(x, -L, L), z: clamp(z, 0, D) }; } return { x: clamp(b.x + b.vx * .6, -L, L), z: clamp(b.z + b.vz * .6, 0, D) };
  }

  /* ---------------------------------------------------------------- team shape: who chases, who covers, who runs */
  plan(T, dt) {
    const b = this.ball, d = T.dir, own = b.o ? b.o.t === T.t : b.recv ? b.recv.t === T.t : null, f = T.ps.slice(1), mine = T.t === this.user;
    if (!T.chase || (T.ct -= dt) < 0 || this.busy(T.chase)) { T.ct = .22; const c = p => { const q = this.meet(p); return hyp(p.x - q.x, p.z - q.z) + (this.busy(p) ? 2 : 0) + ((q.x - p.x) * d > 0 ? 0 : .3) - (p === T.chase ? .5 : 0); }; T.chase = mine && own !== true && this.ctrl.i && this.lazy < 1.4 ? this.ctrl : f.reduce((a, p) => c(p) < c(a) ? p : a); }
    // the third button without the ball: while it is held a team-mate runs at whoever has it
    T.help = mine && own === false && this.in.ch ? this.near(f.filter(p => p !== this.ctrl && p !== T.chase && !this.busy(p)), b.x, b.z)[0] : null;
    let k = 0; const free = this.teams[1 - T.t].ps.slice(1).filter(q => q !== b.o);
    for (const p of f) {
      p.role = 'shape'; const h = HOME[p.i]; let x = (h[0] * L + b.x * d * .58 + (own ? 2 : own === false ? -1.7 : 0)) * d, z = mix(h[1], b.z, own ? .1 : .36);
      if (this.phase === 'restart' && this.rs.kind === 'corner') { const a = this.rs.t === T.t, g = this.rs.x > 0 ? 1 : -1; x = g * (L - (a ? [0, 4.8, 1.5, 2.4, 1.1] : [0, 1.1, 2, 3.6, 1.6])[p.i]); z = C + (a ? [0, .4, -1.4, 1.5, .1] : [0, .2, 1.3, -.4, -1.3])[p.i]; }
      else if (own === false && p !== T.chase && p !== T.help) {
        const o = b.o || b, gx = -d * L; if (k++ === 0) { const a = Math.atan2(C - o.z, gx - o.x); x = o.x + Math.cos(a) * 3.6; z = o.z + Math.sin(a) * 3.6; }
        else { const c = q => q.x * d * .55 + hyp(q.x - p.x, q.z - p.z), e = free.sort((q, r) => c(q) - c(r)).shift(); if (e) {   // each marks somebody of their own
            x = e.x - d * 1.5; z = mix(e.z, C, .25); } }
      } else if (own && p !== b.o && p !== b.recv && this.phase === 'play' && p.i > 1) {   // find space ahead of the ball
        if ((p.tt -= dt) < 0) { p.tt = rnd(.35, .7); let best = -1e9; for (let i = 0; i < 9; i++) { const X = clamp(b.x + d * rnd(-1.2, 7.6), -L + .8, L - 1.2), Z = p.i === 2 ? rnd(.07, .42) * D : p.i === 3 ? rnd(.58, .93) * D : rnd(.28, .72) * D, [, q] = this.near(this.teams[1 - T.t].ps, X, Z), s = Math.min(q, 3) * .95 + (X - b.x) * d * .22 - Math.abs(hyp(X - b.x, Z - b.z) - 6.2) * .3 - Math.max(0, 4 - Math.min(...f.filter(q => q !== p).map(q => hyp(q.x - X, q.z - Z)))) * .8 - hyp(X - p.x, Z - p.z) * .16 + this.lane(b.x, b.z, X, Z, T.t) * .8; if (s > best) { best = s; p.tx = X; p.tz = Z; } } }
        x = p.tx; z = p.tz;
      }
      p.hx = clamp(x, -L + .5, L - .5); p.hz = clamp(z, .5, D - .5);
    }
    // nobody crowds a team-mate: two of the same side never aim for the same patch of grass
    if (this.phase === 'play') for (const p of f) if (p !== T.chase && p !== b.o && p !== b.recv) for (const q of f) { if (q === p) continue; const dx = p.hx - q.x, dz = p.hz - q.z, l = hyp(dx, dz) || .01, w = 4.2 - l; if (w > 0) { p.hx = clamp(p.hx + dx / l * w * .7 - d * w * .25, -L + .5, L - .5); p.hz = clamp(p.hz + (Math.abs(dz) > .1 ? dz / l : p.i === 2 ? -1 : 1) * w * .8, .5, D - .5); } }
  }
  /* 1 when nobody of the other side stands on the line, 0 when it is shut */
  lane(ax, az, bx, bz, t) { const l = hyp(bx - ax, bz - az) || 1; let m = 1; for (const p of this.teams[1 - t].ps) { const u = clamp(((p.x - ax) * (bx - ax) + (p.z - az) * (bz - az)) / l / l, 0, 1); if (u < .06) continue; m = Math.min(m, hyp(ax + (bx - ax) * u - p.x, az + (bz - az) * u - p.z) / (.5 + u * .55)); } return clamp(m, 0, 1); }

  /* ---------------------------------------------------------------- one player */
  player(p, dt) {
    // hands off the controls for four seconds: the child plays on alone until a button is touched
    const T = this.teams[p.t], b = this.ball, me = p === this.ctrl && this.user >= 0 && this.lazy < 4; p.cool -= dt; p.wx = p.wz = 0; p.wv = 4 * T.lv.v * p.tr.v;
    if (p.act) { const a = p.act; a.t += dt; if (a.k === 'kick' && !a.done && a.t >= (me ? .06 : .12)) { a.done = true; a.f(); } if (a.k === 'dive') this.diveMove(p, dt); if (a.t >= a.d) p.act = null; }
    const a = p.act;
    if (this.phase === 'goal') { if (!a) { const s = this.scorer; if (p.t === this.scored && p.i) { if (p !== s && s.t === p.t) { p.wx = s.x - p.x + (p.i - 2.5) * .7; p.wz = s.z - p.z + (p.i % 2 ? .7 : -.7); } if (hyp(p.wx, p.wz) < .9 || this.pt > 1.7) p.act = { k: 'joy', t: rnd(.2), d: 9 }; } else if (this.pt > .5) p.act = { k: p.t === this.scored ? 'joy' : 'sad', t: rnd(.2), d: 9 }; } }
    else if (a && a.k === 'slide') { const v = Math.max(0, 5.6 * (1 - a.t / .5)); p.vx = a.x * v; p.vz = a.z * v; if (!a.hit && a.t < .38 && this.phase === 'play') this.slideHit(p); }
    else if (a && a.k !== 'kick') { p.vx = toward(p.vx, 0, 9 * dt); p.vz = toward(p.vz, 0, 9 * dt); }
    else if (this.phase === 'restart' && this.rs.p === p) this.taker(p);
    else if (p.i === 0 && !(b.o === p)) this.keeper(p, dt);
    else if (b.o === p) me ? this.userBall(p, dt) : p.i === 0 ? this.gkBall(p, dt) : this.aiBall(p, dt);
    else if (me && this.phase !== 'dead') this.userFree(p, dt);
    else this.aiFree(p, dt);
    // legs
    if (!a || a.k === 'kick') {
      const m = hyp(p.wx, p.wz); let v = p.wv * (m > 1 ? 1 : m) * (b.o === p ? .95 : 1); if (a) v *= .35; const tx = m > .05 ? p.wx / m * v : 0, tz = m > .05 ? p.wz / m * v : 0, k = (me ? 60 : 26) * dt; const dx = tx - p.vx, dz = tz - p.vz, q = hyp(dx, dz); if (q > k) { p.vx += dx / q * k; p.vz += dz / q * k; } else { p.vx = tx; p.vz = tz; }
      if (!a) { if (Math.abs(p.vx) > .5) p.face = Math.sign(p.vx); else if (hyp(p.vx, p.vz) < .4 && b.o !== p && Math.abs(b.x - p.x) > .3) p.face = Math.sign(b.x - p.x); }
    }
    if (!p.run) p.stam = Math.min(1, p.stam + dt * .22); p.run = false;
    p.x = clamp(p.x + p.vx * dt, -L - .9, L + .9); p.z = clamp(p.z + p.vz * dt, -.5, D + .4); p.ph = (p.ph + hyp(p.vx, p.vz) * dt / 1.5) % 1;
  }
  sprint(p, dt) { if (p.stam < .03) p.tired = true; else if (p.stam > .3) p.tired = false; if (!p.tired) { p.wv *= 1.33; p.stam -= dt * .12; p.run = true; } }
  go(p, x, z, stop = .12) { const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz); if (d < stop) return d; const k = Math.min(1, d / .5); p.wx = dx / d * k; p.wz = dz / d * k; return d; }

  /* the person's player with the ball: pass on A, hold and release B to shoot */
  userBall(p, dt) {
    const i = this.in; let A = i.a; p.wx = i.x; p.wz = i.z; if (p.i === 0) { p.wx *= .5; p.wz *= .5; p.hold = (p.hold || 0) + dt; if (p.hold > 4) A = true; } if (i.sprint && this.charge < 0 && hyp(i.x, i.z) > .1) this.sprint(p, dt); if (p.act) return;
    if (this.buf && this.buf.t > this.time) { if (this.buf.k === 'a') { A = true; } else if (!i.b) { this.buf = null; return p.i ? this.shoot(p, .5, i.z) : this.punt(p); } else if (this.charge < 0) this.charge = TAP; this.buf = null; }
    if (A) { this.charge = -1; return this.pass(p, i.x, i.z); } if (i.c) { this.charge = -1; return p.i ? this.through(p, i.x, i.z) : this.punt(p); } if (i.bd) this.charge = TAP;
    if (this.charge >= 0) { this.charge = Math.min(1, this.charge + dt * 1.15); p.wv *= .86; if (i.bu || !i.b) { const c = this.charge; this.charge = -1; p.i ? this.shoot(p, c, i.z) : this.punt(p); } }
  }
  userFree(p, dt) {
    const i = this.in, b = this.ball; p.wx = i.x; p.wz = i.z; if (i.sprint && hyp(i.x, i.z) > .1) this.sprint(p, dt); const ours = b.recv === p || (!b.o && b.last === p.t && hyp(b.x - p.x, b.z - p.z) < 3);
    if (this.phase === 'play') {
      const q = this.meet(p), dx = q.x - p.x, dz = q.z - p.z, l = hyp(dx, dz) || .01, m = hyp(i.x, i.z), near = !b.o && !b.shot && hyp(b.x - p.x, b.z - p.z);
      if ((b.recv === p || (near !== false && near < 5 && b.last === p.t && this.old)) && this.led()) { this.go(p, q.x, q.z, .05); if (l > .8) this.sprint(p, dt); }   // still holding the direction the pass was played with: he goes to meet the ball. A new direction is obeyed at once
      else if (near !== false && m < .1 && near < 1.4) this.go(p, q.x, q.z, .05);
      else if (near !== false && near < 2.4 && m > .1 && (i.x * dx + i.z * dz) / l / m > .45) { p.wx = mix(i.x, dx / l * m, .6); p.wz = mix(i.z, dz / l * m, .6); }   // running roughly at a loose ball is running at it
      this.press(p, dt);
    }
    if (i.a && ours) this.buf = { k: 'a', t: this.time + .5 }; if (i.bd) { if (ours || (!b.o && b.y > .7 && hyp(b.x - p.x, b.z - p.z) < 2.5)) this.buf = { k: 'b', t: this.time + .6 }; else if (this.phase === 'play') this.slide(p, i.x, i.z); }
  }
  /* true while the stick has not been moved since the pass that is on its way was played */
  led() { const i = this.in, o = this.old, m = hyp(i.x, i.z); if (m < .1) { return true; } if (!o) return false; const n = hyp(o.x, o.z); if (n < .1 || (i.x * o.x + i.z * o.z) / m / n < .8) { this.old = null; return false; } return true; }
  /* standing tackle: shoulder to shoulder with whoever has the ball for a moment, and it is yours. No button */
  press(p, dt) {
    const b = this.ball, o = b.o; if (!o || o.t === p.t || o.i === 0 || this.busy(o) || p.cool > 0 || Math.min(hyp(b.x - p.x, b.z - p.z), hyp(o.x - p.x, o.z - p.z)) > .56) { p.close = Math.max(0, (p.close || 0) - dt * 1.5); return; }
    p.close = (p.close || 0) + dt * p.tr.w; if (p.close < .42) return; p.close = 0; o.cool = .7; o.vx *= .2; o.vz *= .2; b.o = null; this.teams[p.t].st.tackles++; this.ink(p.t, .1); this.emit('tackle', { p, o }); this.gain(p);
  }
  taker(p) {
    const r = this.rs, i = this.in, me = p === this.ctrl && this.user >= 0; if (!r.ready) { const s = Math.sign(r.x) || 1, X = r.kind === 'corner' ? r.x + s * .22 : r.kind === 'goalkick' ? r.x - this.teams[r.t].dir * .3 : r.x - this.teams[r.t].dir * .25, d = this.go(p, X, r.z + (r.kind === 'kickin' ? (r.z < 1 ? -.12 : .12) : 0), .1); p.wv *= 1.35; if (d < .15 || this.pt > 2.2) { r.ready = true; this.pt = Math.min(this.pt, .3); p.vx = p.vz = 0; } return; }
    if (this.pt < .35 || p.act) return; p.face = r.kind === 'corner' ? -Math.sign(r.x) : this.teams[r.t].dir;
    if (me && this.pt < 5) { if (i.x) p.face = Math.sign(i.x); if (i.a) return this.free(() => this.pass(p, i.x, i.z)); if (i.c) return this.free(() => r.kind === 'goalkick' ? this.punt(p) : r.kind === 'corner' ? this.cross(p) : this.through(p, i.x, i.z)); if (i.bu) return this.free(() => r.kind === 'corner' ? this.cross(p) : r.kind === 'goalkick' ? this.punt(p) : this.shoot(p, .6, i.z)); return; }
    if (this.pt > r.wait) this.free(() => r.kind === 'corner' && Math.random() < .6 ? this.cross(p) : r.kind === 'goalkick' && Math.random() < .35 ? this.punt(p) : this.pass(p, 0, 0));
  }
  free(f) { this.phase = 'play'; this.ball.o = this.rs.p; this.rs.p.hold = 0; f(); }
  restart() { const r = this.rs, b = this.ball; b.x = r.x; b.z = r.z; b.y = R; b.vx = b.vy = b.vz = 0; for (const q of this.teams[1 - r.t].ps) { const d = hyp(q.x - r.x, q.z - r.z); if (d < 2.4 && q.i) { const k = (2.4 - d) * .12 / (d || 1); q.x += (q.x - r.x) * k; q.z += (q.z - r.z) * k; } } }

  /* ---------------------------------------------------------------- kicks */
  kick(p, tx, f, d = .42) { p.act = { k: 'kick', t: 0, d, f: () => { if (this.ball.o !== p) return; this.ball.o = null; p.cool = .32; p.hold = 0; this.ball.by = p; this.ball.last = p.t; f(); } }; if (Math.abs(tx - p.x) > .15) p.face = Math.sign(tx - p.x); }
  /* the team-mate a pass would go to: the one in the direction you point, if he is free */
  choose(p, ax, az) {
    const T = this.teams[p.t], aim = hyp(ax, az) > .25, d0 = aim ? Math.atan2(az, ax) : Math.atan2(0, p.i ? p.face : T.dir); let best = null, bs = -1e9;
    for (const m of T.ps) { if (m === p || this.busy(m)) continue; const dx = m.x - p.x, dz = m.z - p.z, l = hyp(dx, dz); if (l < .6) continue; let da = Math.abs(Math.atan2(dz, dx) - d0); if (da > Math.PI) da = 2 * Math.PI - da; if (aim && da > 1.1) continue; const [, op] = this.near(this.teams[1 - p.t].ps, m.x, m.z), s = -da * (aim ? 2.6 : .7) - Math.abs(l - 5.5) * .07 + Math.min(op, 2) * .5 + this.lane(p.x, p.z, m.x, m.z, p.t) * .8 + dx * T.dir * .1 - (m.i ? 0 : 1.6); if (s > bs) { bs = s; best = m; } }
    return best;
  }
  /* everything a pass leaves behind: who runs for it, and which way the person was steering when it went */
  sent(p, q, l, t) { const b = this.ball; b.recv = q; b.t0 = this.time; b.rt = this.time + t + 1.4; this.old = p.t === this.user ? { x: this.in.x, z: this.in.z } : this.old; this.emit('pass', { p, l }); }
  roll2(x, z, end) { const b = this.ball, dx = x - b.x, dz = z - b.z, l = hyp(dx, dz) || 1, v = Math.min(15, Math.sqrt(end * end + 2 * this.turf.roll * l)); b.vx = dx / l * v; b.vz = dz / l * v; b.vy = .4; return l / v; }
  loft(x, z, vh) { const b = this.ball, dx = x - b.x, dz = z - b.z, l = hyp(dx, dz) || 1, t = l / vh; b.vx = dx / l * vh; b.vz = dz / l * vh; b.vy = this.turf.g * t / 2; return t; }
  pass(p, ax, az) {
    const T = this.teams[p.t], b = this.ball, best = this.choose(p, ax, az); T.st.pass++; if (!best) return this.space(p, ax, az);
    this.kick(p, best.x, () => {
      const l0 = hyp(best.x - b.x, best.z - b.z), t0 = l0 / 9, x = clamp(best.x + best.vx * t0 * .8, -L + .4, L - .4), z = clamp(best.z + best.vz * t0 * .8, .4, D - .4), l = hyp(x - b.x, z - b.z), open = this.lane(b.x, b.z, x, z, p.t);
      this.sent(p, best, l, !best.i ? this.roll2(x - (x - b.x) / (l || 1) * .5, z - (z - b.z) / (l || 1) * .5, 1.2) : open < .8 && l > 2.5 ? this.loft(x - (x - b.x) / l * Math.min(1.3, l * .16), z - (z - b.z) / l * Math.min(1.3, l * .16), 7.6) : this.roll2(x, z, 4.6));
    }, .32);
  }
  /* nobody stands where the person points: the ball goes there all the same, and the nearest team-mate runs for it */
  space(p, ax, az) { const b = this.ball, m = hyp(ax, az) || 1; this.kick(p, p.x + ax, () => { const x = clamp(b.x + ax / m * 6.5, -L + 1, L - 1), z = clamp(b.z + az / m * 6.5, .6, D - .6), q = this.near(this.teams[p.t].ps.slice(1), x, z, p)[0]; this.sent(p, q, 6.5, this.roll2(x, z, .8)); }, .32); }
  /* a ball into the run: ahead of the team-mate, towards the goal, for him to sprint on to */
  through(p, ax, az) {
    const T = this.teams[p.t], b = this.ball, d = T.dir, gx = d * L, c = T.ps.slice(1).filter(m => m !== p && !this.busy(m)), aim = hyp(ax, az) > .25, f = m => { const dx = m.x - p.x, dz = m.z - p.z, l = hyp(dx, dz) || 1; return dx * d * .16 + (aim ? (dx * ax + dz * az) / l * 1.5 : 0) + Math.min(3, this.near(this.teams[1 - p.t].ps, m.x + d * 3, m.z)[1]) * .3 - Math.max(0, l - 10) * .2; }, q = c.sort((m, n) => f(n) - f(m))[0]; if (!q) return this.pass(p, ax, az); T.st.pass++;
    this.kick(p, q.x + d, () => { const ld = clamp((gx - q.x) * d - 2.2, .6, 4.6), x = q.x + d * ld, z = clamp(q.z + (aim ? az * 1.6 : 0) + (C - q.z) * .16, .8, D - .8), l = hyp(x - b.x, z - b.z), t = Math.max(.45, ld / 5.6 + .15), open = this.lane(b.x, b.z, x, z, p.t); if (open < .75 && l > 3) this.sent(p, q, l, this.loft(x, z, clamp(l / t, 6, 9.5))); else { const v = clamp(l / t + this.turf.roll * t / 2, 5, 15); b.vx = (x - b.x) / l * v; b.vz = (z - b.z) / l * v; b.vy = .4; this.sent(p, q, l, t); } this.emit('through', { p }); }, .34);
  }
  shoot(p, c, az = 0) {
    const T = this.teams[p.t], b = this.ball, gx = T.dir * L, k = this.teams[1 - p.t].ps[0], sup = T.ink >= 1 && c >= .7 && (gx - p.x) * T.dir < 17, ai = !(p === this.ctrl && this.user >= 0); T.st.shots++;
    if (sup) { T.ink = 0; this.emit('super', { p }); }
    this.kick(p, gx, () => {
      const dist = hyp(gx - b.x, C - b.z), sp = (sup ? 22 : 11.5 + 7.5 * c) * p.tr.k, side = Math.abs(az) > .3 ? Math.sign(az) : (k.z > C ? -1 : 1) * (Math.random() < .8 ? 1 : -1), e = (sup ? .1 : .16 + dist * .026 + (this.near(this.teams[1 - p.t].ps, p.x, p.z)[1] < .7 ? .18 : 0)) * (ai ? T.lv.err : .85);
      const tz = C + side * (G1 - C - .42) + (rnd() + rnd() - 1) * e * 2, ty = sup ? rnd(.4, 1.15) : .2 + c * .9 + (rnd() + rnd() - 1) * e + (ai && c > .94 ? rnd(.1, .7) : 0), dx = gx - b.x, dz = tz - b.z, l = hyp(dx, dz) || 1, t = l / sp;
      b.vx = dx / l * sp; b.vz = dz / l * sp; b.vy = (Math.max(R, ty) - b.y + .5 * this.turf.g * t * t) / t; b.shot = { p, t: p.t, sup, at: this.time, z0: b.z, dist, seen: 0 }; b.recv = null; this.ink(p.t, .1); this.emit('shot', { p, c, sup });
    }, .46);
  }
  cross(p) { const b = this.ball, T = this.teams[p.t], m = T.ps.slice(1).filter(q => q !== p).sort((a, c) => Math.abs(a.x - T.dir * (L - 1.6)) - Math.abs(c.x - T.dir * (L - 1.6)))[0]; this.kick(p, m.x, () => { const x = m.x + rnd(-.3, .3), z = m.z + rnd(-.3, .3), l = hyp(x - b.x, z - b.z), t = l / 8; b.vx = (x - b.x) / t; b.vz = (z - b.z) / t; b.vy = this.turf.g * t / 2 + .5; this.sent(p, m, l, t); }); }
  punt(p) { const b = this.ball, d = this.teams[p.t].dir; this.kick(p, p.x + d, () => { const t = 1.5; b.vx = d * rnd(12, 16) / t; b.vz = (C + rnd(-5, 5) - b.z) / t; b.vy = this.turf.g * t / 2; this.emit('pass', { p, l: 9 }); }, .46); }
  slide(p, dx, dz) { if (p.cool > 0) return; const b = this.ball, ex = b.x + (b.o ? b.o.vx * .14 : b.vx * .1) - p.x, ez = b.z + (b.o ? b.o.vz * .14 : b.vz * .1) - p.z, l = hyp(ex, ez), m = hyp(dx, dz); let x = m > .2 ? dx / m : p.face, z = m > .2 ? dz / m : 0; if (l < 2.1 && (m < .2 || (x * ex + z * ez) / l > .2)) { x = ex / l; z = ez / l; } p.act = { k: 'slide', t: 0, d: .66, x, z }; p.face = Math.abs(x) > .12 ? Math.sign(x) : p.face; p.cool = .95; this.emit('slide', { p }); }
  slideHit(p) {
    const b = this.ball, o = b.o; if (hyp(b.x - p.x, b.z - p.z) > .62 || b.y > .6 || (o && (o.t === p.t || o.i === 0))) return; const a = p.act; a.hit = true;
    if (o) { const back = (p.x - o.x) * o.vx + (p.z - o.z) * o.vz < -.2, w = (p === this.ctrl && this.user >= 0 ? .9 : this.teams[p.t].lv.win) * (back ? .7 : 1) * p.tr.w; if (Math.random() > w) { this.emit('miss', { p }); return; } o.act = { k: 'trip', t: 0, d: .75 }; o.cool = 1; if (o === this.ctrl) this.charge = -1; this.teams[p.t].st.tackles++; this.ink(p.t, .14); this.emit('tackle', { p, o }); }
    b.o = null; b.recv = null; b.shot = null; b.last = p.t; b.by = p; b.vx = a.x * 3.4 + rnd(-.6, .6); b.vz = a.z * 3.4 + rnd(-.6, .6); b.vy = 1.2; p.act.d = .52; p.cool = .1; this.manual = 0;
  }

  /* ---------------------------------------------------------------- AI */
  aiFree(p, dt) {
    const T = this.teams[p.t], b = this.ball, opp = b.o && b.o.t !== p.t ? b.o : null; if (this.phase === 'restart' || this.phase === 'dead') { this.go(p, p.hx ?? p.x, p.hz ?? p.z, .25); return; }
    if (b.recv === p) { const q = this.meet(p); this.go(p, q.x, q.z, .05); this.sprint(p, dt); return; } const mate = this.user === p.t;
    if ((p === T.chase || p === T.help) && !(b.o && b.o.t === p.t)) {
      const q = this.meet(p); if (opp && opp.i === 0) { this.go(p, p.hx, p.hz, .3); return; }
      if (opp) { const g = -T.dir * L, a = Math.atan2(C - q.z, g - q.x), d = this.go(p, q.x + Math.cos(a) * .3, q.z + Math.sin(a) * .3, .05); p.wv *= mix(.86, 1, T.lv.press); if (d > 1.4 && Math.random() < T.lv.press) this.sprint(p, dt); if (d < 1.15 && Math.random() < T.lv.tackle * dt) this.slide(p, 0, 0); } else { this.go(p, q.x, q.z, .02); this.sprint(p, dt); } return;
    }
    if (mate && !b.o && hyp(b.x - p.x, b.z - p.z) < 1.8 && !b.shot) { const q = this.meet(p); this.go(p, q.x, q.z, .02); return; }
    const d = this.go(p, p.hx, p.hz, .25); if (d > 2.6 && p.stam > .4) this.sprint(p, dt); else p.wv *= d > 1 ? .96 : .75;
  }
  aiBall(p, dt) {
    const T = this.teams[p.t], d = T.dir, b = this.ball, gx = d * L, dg = hyp(gx - p.x, C - p.z), O = this.teams[1 - p.t].ps, [, op] = this.near(O, p.x, p.z);
    // who has been on one spot for a while passes, shoots or clears, whatever the odds
    if (p.qt !== b.since || hyp(p.x - p.qx, p.z - p.qz) > .9) { p.qt = b.since; p.qx = p.x; p.qz = p.z; p.still = 0; } else p.still += dt; const stuck = p.still > 1.3;
    const wide = Math.abs(C - p.z) > 1.9 && (gx - p.x) * d < 2.2;   // beside the goal he turns inside, he does not run along the line
    let ax = (wide ? gx - d * 2.6 : gx) - p.x, az = C - p.z + (p.i === 2 ? -3 : p.i === 3 ? 3 : 0) * clamp((dg - 5) / 6, 0, 1), l = hyp(ax, az); ax /= l; az /= l; for (const o of O) { const x = p.x - o.x, z = p.z - o.z, q = hyp(x, z); if (q < 2.1 && -x * ax - z * az > -.3) { const k = (2.1 - q) * .75, s = Math.sign(z || rnd(-1, 1)); ax += x / q * k * .45; az += s * k; } }
    if (p.z < .8) az = Math.max(az, .35); if (p.z > D - .8) az = Math.min(az, -.35); p.wx = ax; p.wz = az; const m = hyp(p.wx, p.wz) || 1; p.wx /= m; p.wz /= m; if (op > 1.2 || p.stam > .6) this.sprint(p, dt * .8); if (p.act) return;
    if ((p.think -= dt * (op < 1.15 ? 1 + T.lv.press : 1)) > 0) return; p.think = T.lv.think * rnd(.7, 1.3); const open = this.lane(p.x, p.z, gx, C, p.t);
    if (stuck && dg < 6.5 && Math.abs(gx - p.x) > .7) return this.shoot(p, clamp(.3 + dg * .05, 0, .8), Math.sign(C - O[0].z) || 1);
    if (dg < 8.5 && Math.abs(gx - p.x) > .7) { let w = (dg < 3.6 ? .85 : dg < 5.8 ? .42 : .1) * (.4 + open * .8) * T.lv.shoot * (1 + this.weary); if (T.ink >= 1 && dg < 8) w = .8; if (Math.random() < w) return this.shoot(p, T.ink >= 1 ? .85 : clamp(rnd(.25, .5) + dg * .04, 0, .88), Math.random() < .6 ? Math.sign(C - O[0].z) || 1 : 0); }
    let bs = -1; for (const q of T.ps) { if (q === p || !q.i || this.busy(q)) continue; const [, o] = this.near(O, q.x, q.z), s = (q.x - p.x) * d * .12 + Math.min(o, 2.6) * .3 + this.lane(p.x, p.z, q.x, q.z, p.t) * .6 - (op > 1.5 ? .95 : op > .9 ? .45 : -.1) - .75; if (s > bs) bs = s; } if (stuck || (bs > 0 && Math.random() < .35 + bs)) { p.still = 0; const up = T.ps.slice(1).some(q => q !== p && (q.x - p.x) * d > 1.5 && (gx - q.x) * d > 4 && this.near(O, q.x + d * 3, q.z)[1] > 1.8); up && Math.random() < .3 ? this.through(p, 0, 0) : this.pass(p, 0, 0); }
  }
  gkBall(p, dt) { const T = this.teams[p.t]; p.face = T.dir; p.hold = (p.hold || 0) + dt; if (p.act || p.hold < .9) return; const f = T.ps.slice(1).some(m => this.lane(p.x, p.z, m.x, m.z, p.t) > .8 && this.near(this.teams[1 - p.t].ps, m.x, m.z)[1] > 1.1); f || p.hold > 2.2 ? (f ? this.pass(p, 0, 0) : this.punt(p)) : 0; }
  keeper(p, dt) {
    const T = this.teams[p.t], b = this.ball, d = T.dir, gx = -d * L, s = b.shot, lv = T.lv; if (p.act) return; if (b.recv === p && this.phase === 'play') { const q = this.meet(p); this.go(p, clamp(q.x, Math.min(gx, gx + d * 6), Math.max(gx, gx + d * 6)), q.z, .03); return; }   // a pass back to him
    if (s && s.t !== p.t && b.vx * -d > 1 && this.phase === 'play') {
      s.seen += dt; const t = (p.x - b.x) / b.vx; if (t > 0) { const z = b.z + b.vz * t, y = b.y + b.vy * t - .5 * this.turf.g * t * t; if (z > G0 - .7 && z < G1 + .7) { const dz = z - p.z; if (s.seen > lv.gkD * (s.sup ? 1.5 : 1) + this.weary * .3) { if (Math.abs(dz) > .42 || y > 1) { if (t < .52) { const v = clamp(Math.abs(dz) / Math.max(t, .1), 1.2, lv.gkV); p.act = { k: Math.abs(dz) > .38 ? 'dive' : 'jump', t: 0, d: .95, vz: Math.sign(dz) * v, h: clamp(y - .55, .05, .6), s: Math.sign(dz) || 1 }; p.face = d; this.emit('dive', { p }); return; } } this.go(p, p.x, z, .06); p.wv = 3; return; } } } }
    const bd = hyp(b.x - gx, b.z - C), loose = !b.o && !b.recv && this.phase === 'play' && hyp(b.x - p.x, b.z - p.z) < 1.9 && Math.abs(b.x - gx) < 2.8 && hyp(b.vx, b.vz) < 6; if (loose) { this.go(p, b.x, b.z, .02); p.wv *= 1.2; return; }
    const out = .4 + clamp((6 - bd) * .22, 0, .85) * (b.o && b.o.t !== p.t ? 1 : .3); this.go(p, gx + d * out, clamp(C + (b.z - C) * clamp(1.5 / Math.max(1, bd * .5), .2, .52), G0 + .45, G1 - .45), .07); p.wv *= .82; if (hyp(p.wx, p.wz) < .5) p.face = d;
  }
  diveMove(p, dt) { const a = p.act; p.y = Math.max(0, a.h * Math.sin(Math.min(1, a.t / .62) * Math.PI)); if (a.t < .5) { p.vz = a.vz; p.vx = 0; } }

  /* ---------------------------------------------------------------- ball */
  bodies() { const a = this.all; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { const p = a[i], q = a[j], dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz * 1.25), m = .55; if (d < m && d > 0 && !(p.act && p.act.k === 'slide') && !(q.act && q.act.k === 'slide')) { const k = (m - d) / d / 2, w = p.i === 0 ? 0 : q.i === 0 ? 2 : 1; p.x -= dx * k * w; p.z -= dz * k * w; q.x += dx * k * (2 - w); q.z += dz * k * (2 - w); } } }
  roll(dt) {
    const b = this.ball, o = b.o; if (this.phase === 'restart') return;
    if (o) {
      const v = hyp(o.vx, o.vz), held = o.i === 0 && !(o.act && o.act.k === 'kick'); let ux = o.face, uz = 0; if (v > .6) { ux = o.vx / v; uz = o.vz / v; } const k = held ? .17 : .31 + (v > .6 ? .11 * Math.abs(Math.sin(o.ph * Math.PI * 2)) : 0), tx = o.x + (held ? o.face * .17 : ux * k + o.face * .08), tz = o.z + (held ? -.02 : uz * k * .75 - .03), f = 1 - Math.exp(-dt * 20), px = b.x;
      b.x += (tx - b.x) * f; b.z += (tz - b.z) * f; b.y += ((held ? .47 : R) - b.y) * f; b.vx = o.vx; b.vz = o.vz; b.vy = 0; b.a += (b.x - px) / R; return;
    }
    if (b.shot && b.shot.sup) b.z += Math.sin((this.time - b.shot.at) * 9) * 1.1 * dt * Math.min(1, (this.time - b.shot.at) * 3);
    b.vy -= this.turf.g * dt; const x0 = b.x; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += (b.x - x0) / R * (b.y > .3 ? .6 : 1);
    if (b.y < R) { b.y = R; if (b.vy < -1.1) { this.emit('bounce', { v: -b.vy }); b.vy *= -this.turf.up; b.vx *= this.turf.on; b.vz *= this.turf.on; } else { b.vy = 0; const v = hyp(b.vx, b.vz), n = Math.max(0, v - (b.net ? 9 : this.turf.roll) * dt); if (v > 0) { b.vx *= n / v; b.vz *= n / v; } if (this.turf.sway && !b.net && v > .25) b.vz += this.sway * dt; } }
    if (b.net) { const s = Math.sign(b.x), m = L + 1.04 - b.y * .36; if (Math.abs(b.x) > m) { b.x = s * m; b.vx *= -.12; b.vz *= .4; } if (Math.abs(b.x) < L + .15) { b.x = s * (L + .15); b.vx = 0; } if (b.z < G0 + .12 || b.z > G1 - .12) { b.z = clamp(b.z, G0 + .12, G1 - .12); b.vz *= -.2; } if (b.y > GH - .15) { b.y = GH - .15; b.vy = Math.min(0, b.vy); } }
    else {   // the boards round the pitch
      if (b.z > D + 1.05) { b.z = D + 1.05; b.vz *= -.4; } if (b.z < -1.1) { b.z = -1.1; b.vz *= -.3; } if (Math.abs(b.x) > L + 1.7) { b.x = Math.sign(b.x) * (L + 1.7); b.vx *= -.35; } }
    if (b.recv && (this.time > b.rt || (hyp(b.vx, b.vz) < 1 && b.y < .2 && hyp(b.x - b.recv.x, b.z - b.recv.z) > 1.4))) b.recv = null; if (b.shot && (this.time - b.shot.at > 1.8 || hyp(b.vx, b.vz) < 2.5)) b.shot = null;
  }
  touch() {
    const b = this.ball; if (b.o) return; const v = hyp(b.vx, b.vz); let best = null, m = 1e9;
    for (const p of this.all) {
      const T = this.teams[p.t], a = p.act, dx = b.x - p.x, dz = b.z - p.z, d = hyp(dx, dz);
      if (p.i === 0 && b.shot && b.shot.t !== p.t && !p.beat && (Math.abs(dx) < .3 || d < .5)) {   // the keeper meets the shot
        const dive = a && (a.k === 'dive' || a.k === 'jump'), reach = (dive ? 1.12 : .6) * (1 - this.weary * .4), top = dive ? 1.42 : 1.12; if (Math.abs(dz) < reach && b.y < top) { const s = b.shot, q = s.sup ? .24 : clamp(1.42 - (v - 9) * .043 - Math.abs(dz) * .28 + (s.dist > 5 ? .12 : 0), .18, .97) * T.lv.gkS * (1 - this.weary * .8); p.beat = this.time + .6; if (Math.random() < q) return this.save(p, v); b.vx *= .9; } } if (p.beat && p.beat < this.time) p.beat = 0;
      if (p.cool > 0 || (a && a.k !== 'kick') || b.y > (p.i ? 1.05 : 1.35)) continue; const r = p === b.recv ? .56 : p.i ? (b.recv && b.recv.t !== p.t ? .34 : .43) : .6; if (d > r) continue;
      if (b.shot && v > 7) { if (p.t === b.shot.t || p.i === 0) continue; if (b.shot.sup) { p.act = { k: 'trip', t: 0, d: .9 }; p.cool = 1; this.emit('knock', { p }); continue; } if (d < .34 && Math.random() < .55) { b.vx *= -.25; b.vz = b.vz * .4 + rnd(-2.5, 2.5); b.vy = rnd(1, 3.4); b.shot = null; b.last = p.t; p.cool = .3; this.emit('block', { p }); return; } p.cool = .25; continue; }
      if (d < m) { m = d; best = p; }
    }
    if (best) this.gain(best);
  }
  gain(p) { const b = this.ball, T = this.teams[p.t]; if (b.recv && b.recv.t === p.t && b.by && b.by.t === p.t && b.by !== p) { T.st.ok++; this.ink(p.t, .07); } b.o = p; b.since = this.time; b.recv = null; b.shot = null; b.last = p.t; p.hold = 0; p.think = T.lv.think * rnd(.5, 1); if (p.t === this.user) { this.ctrl = p; if (this.in.b && this.charge < 0 && p.i) this.charge = TAP; } this.emit('gain', { p }); }
  save(p, v) {
    const b = this.ball, T = this.teams[p.t], s = b.shot; T.st.saves++; this.teams[s.t].st.on++; this.ink(p.t, .12); b.last = p.t; b.shot = null;
    if (v < 13.2 && Math.random() < .62) { b.o = p; p.hold = 0; if (!p.act) p.act = { k: 'catch', t: 0, d: .45 }; b.vx = b.vy = b.vz = 0; if (p.t === this.user) this.ctrl = p; this.emit('catch', { p }); }
    else { b.vx = T.dir * rnd(1.4, 3.4); b.vz = (Math.sign(b.z - C) || 1) * rnd(2.4, 5); b.vy = rnd(1.5, 3.6); p.cool = .5; this.emit('save', { p }); }
  }
  bounds() {
    const b = this.ball, s = Math.sign(b.x), ax = Math.abs(b.x); if (b.o) { if (b.z < -.05 || b.z > D + .05) this.dead('kickin', 1 - b.o.t, clamp(b.x, -L + .3, L - .3), clamp(b.z, .02, D - .02)); return; }
    if (ax > L - .13 && ax < L + .13 && b.vx * s > 0) {   // woodwork
      for (const g of [G0, G1]) { const d = b.z - g; if (Math.abs(d) < R + .05 && b.y < GH + .06) { b.vx *= -.55; b.vz = Math.sign(d || 1) * (Math.abs(b.vz) * .5 + 1.6); b.x = s * (L - .14); b.shot = null; this.emit('post', {}); return; } }
      if (b.z > G0 && b.z < G1 && Math.abs(b.y - GH) < R + .05) { b.vx *= -.5; b.vy = b.y > GH ? 3 : -1; b.x = s * (L - .14); b.shot = null; this.emit('post', {}); return; }
    }
    if (ax > L + R) {
      const def = this.teams[0].dir === -s ? 0 : 1;
      if (b.z > G0 && b.z < G1 && b.y < GH) { const t = 1 - def, k = b.by || this.teams[t].ps[4], own = k.t !== t; b.net = true; this.teams[t].score++; if (b.shot) this.teams[t].st.on++; if (!own) k.goals++; this.scored = t; this.scorer = own ? this.near(this.teams[t].ps.slice(1), b.x, b.z)[0] : k; this.goals.push({ t, p: k, own, m: this.clock, per: this.period }); this.phase = 'goal'; this.pt = 0; this.charge = -1; b.recv = null; this.emit('goal', { t, p: this.scorer, own, sup: !!b.shot && b.shot.sup, v: hyp(b.vx, b.vz) }); return; }
      const z = b.z < C ? .12 : D - .12; b.last === def ? this.dead('corner', 1 - def, s * (L - .1), z) : this.dead('goalkick', def, s * (L - 1.1), C); return;
    }
    if (b.z < -R || b.z > D + R) this.dead('kickin', 1 - b.last, clamp(b.x, -L + .3, L - .3), b.z < C ? .02 : D - .02);
  }
}

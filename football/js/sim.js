/* Match engine: rules, ball, players, AI. No drawing and no DOM, so whole matches can be run in Node (simtest.mjs).
   One unit is 1.3 metres: a pitch of 40 x 22 m, as big as a real five-a-side hall. x runs along the pitch,
   z from the near touchline (0) to the far one (D), y is up. */
export const U = 1.3, P = { L: 20 / U, D: 22 / U, G0: 8.6 / U, G1: 13.4 / U, GH: 1.95 / U, R: .098, BOX: 4.6 / U, SPOT: 3.4 / U };
/* a shot starts at this strength the moment the button goes down: a short tap is a real shot */
const TAP = .34;
const { L, D, G0, G1, GH, R, BOX, SPOT } = P, C = D / 2;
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
/* v pace, think how long he waits before he decides, nick seconds shoulder to shoulder before he has the ball, tackle slides a second
   when he is near, gap how long he lets you settle after you won the ball, read how often the keeper guesses a penalty, pace speed of the whole match,
   head how good he is in the air, trick feints a second when he is pressed, fool how often a feint sends him the wrong way, smo a keeper who takes the ball off your foot */
export const LEVELS = [
  { v: .84, think: .5, tackle: .3, nick: 1.5, gap: 1.8, win: .5, err: 1.5, gkD: .3, gkV: 3.3, gkS: .8, shoot: .75, press: .4, read: .25, pace: .9, head: .3, trick: 0, fool: .95, smo: .3 },
  { v: .89, think: .41, tackle: .39, nick: 1.21, gap: 1.4, win: .55, err: 1.32, gkD: .25, gkV: 3.88, gkS: .9, shoot: .89, press: .56, read: .32, pace: .95, head: .45, trick: .16, fool: .85, smo: .4 },
  { v: .92, think: .36, tackle: .44, nick: 1.04, gap: 1.17, win: .58, err: 1.22, gkD: .22, gkV: 4.21, gkS: .95, shoot: .96, press: .65, read: .35, pace: .97, head: .55, trick: .3, fool: .74, smo: .46 }
];
/* the person's own side is helped more, the easier the match */
export const MATES = [
  { v: 1.02, think: .2, tackle: .3, nick: .4, gap: 0, win: .8, err: .8, gkD: .12, gkV: 5.2, gkS: 1.1, shoot: 1, press: .9, read: .5, ease: .5, grab: .2, head: .8, trick: .1, fool: .4, smo: .75 },
  { v: 1.01, think: .21, tackle: .33, nick: .47, gap: 0, win: .73, err: .9, gkD: .14, gkV: 5, gkS: 1.06, shoot: 1, press: .81, read: .46, ease: .62, grab: .26, head: .7, trick: .12, fool: .5, smo: .68 },
  { v: 1, think: .22, tackle: .35, nick: .53, gap: 0, win: .67, err: 1, gkD: .16, gkV: 4.8, gkS: 1.02, shoot: 1, press: .73, read: .43, ease: .72, grab: .3, head: .62, trick: .14, fool: .55, smo: .62 }
];

// every child also plays differently: v = pace, k = strength of the shot, w = winning the ball
const PLAY = [{ v: 1, k: 1, w: 1 }, { v: .97, k: 1.02, w: 1.14 }, { v: 1.05, k: .95, w: .95 }, { v: 1.03, k: .98, w: .98 }, { v: 1, k: 1.06, w: .94 }];

/* metres covered by two steps: the faster he runs, the longer they are, so the legs never race */
export const stride = v => Math.min(2.5, Math.max(.7, .42 + .365 * v));
export class Sim {
  constructor({ user = 0, level = 1, half = 90, turf = 'grass', tie = false } = {}) {   // tie: a league match may end level, all others go to the shoot-out
    this.turf = TURF[turf] || TURF.grass; this.sway = 0;
    this.user = user; this.tie = tie; this.half = half; this.period = 1; this.clock = 0; this.time = 0; this.so = null; this.winner = -1; this.level = level; this.pace = user < 0 ? 1 : LEVELS[level].pace;
    this.teams = [0, 1].map(t => ({ t, dir: t ? -1 : 1, score: 0, ink: 0, lv: t === user ? MATES[level] : LEVELS[level], st: { fouls: 0, cards: 0, shots: 0, on: 0, pass: 0, ok: 0, tackles: 0, saves: 0, poss: 0 },
      ps: HOME.map((h, i) => ({ t, i, tr: PLAY[i], x: 0, y: 0, z: 0, vx: 0, vz: 0, wx: 0, wz: 0, wv: 0, face: t ? -1 : 1, ph: rnd(1), act: null, cool: 0, stam: 1, think: rnd(.3), tx: 0, tz: 0, tt: 0, goals: 0, fouls: 0, yc: 0, off: false, runT: 0 })) }));
    this.all = this.teams.flatMap(T => T.ps); this.ev = []; this.goals = [];
    this.ball = { x: 0, y: R, z: C, vx: 0, vy: 0, vz: 0, a: 0, o: null, last: 0, by: null, recv: null, shot: null, net: false, land: null, spin: 0 };
    // the controls. a pass, c through ball, v high ball, f feint: true for one step when pressed, with h behind it while it is held; b is the shot
    this.lazy = 0; this.in = { x: 0, z: 0, sprint: false, a: false, ah: false, c: false, ch: false, v: false, vh: false, f: false, fh: false, b: false, bd: false, bu: false }; this.hold = null;
    this.old = null; this.ctrl = user < 0 ? null : this.teams[user].ps[4]; this.manual = 0; this.swt = -9; this.mine = false; this.charge = -1; this.buf = null; this.phase = 'wait'; this.pt = 0; this.rs = null; this.first = Math.random() < .5 ? 0 : 1;
    this.kickoff(this.first); this.phase = 'wait';
  }
  emit(k, o = {}) { this.ev.push({ k, ...o }); }
  gx(t) { return this.teams[t].dir * L; }
  ink(t, v) { const T = this.teams[t], w = T.ink; T.ink = clamp(w + v * .62, 0, 1); if (w < 1 && T.ink >= 1) this.emit('full', { t }); }
  near(ps, x, z, skip) { let b = null, m = 1e9; for (const p of ps) { if (p === skip || p.off) continue; const d = hyp(p.x - x, p.z - z); if (d < m) { m = d; b = p; } } return [b, m]; }

  /* ---------------------------------------------------------------- restarts */
  start() { this.phase = 'restart'; this.pt = 0; this.emit('whistle', { n: 1 }); }
  kickoff(t) {
    for (const T of this.teams) for (const p of T.ps) { if (p.off) continue; const h = HOME[p.i]; p.x = Math.min(h[0], p.i ? -.22 : -1) * L * T.dir; p.z = h[1]; p.vx = p.vz = p.y = 0; p.act = null; p.cool = 0; p.face = T.dir; p.cel = 0; p.stam = Math.max(p.stam, .7); }
    const on = this.teams[t].ps.filter(p => p.i && !p.off), k = on.at(-1), m = on[1] === k ? on[0] : on[1]; k.x = -.35 * this.teams[t].dir; k.z = C; m.x = -2.2 * this.teams[t].dir; m.z = C - 3.2;
    this.set('kickoff', t, 0, C, k);
  }
  set(kind, t, x, z, taker) {
    const b = this.ball, T = this.teams[t]; if (!taker) taker = kind === 'goalkick' ? T.ps[0] : kind === 'penalty' ? T.ps.filter(p => p.i && !p.off).at(-1) : this.near(T.ps.filter(p => p.i && !p.off), x, z)[0]; if (taker.act && !taker.off) taker.act = null; taker.cool = 0;
    Object.assign(b, { x, y: R, z, vx: 0, vy: 0, vz: 0, o: null, recv: null, shot: null, net: false, by: null, land: null, spin: 0 }); this.phase = 'restart'; this.pt = 0; this.charge = -1; this.buf = null; this.hold = null;
    this.rs = { kind, t, p: taker, x, z, wait: kind === 'penalty' ? 1.6 : kind === 'freekick' ? 1.3 : rnd(.7, 1.2), ready: kind === 'kickoff' }; if (t === this.user) this.ctrl = taker; else if (this.user >= 0) this.pick(true); if (kind !== 'kickoff') this.emit('restart', { kind, t, p: taker });
  }
  dead(kind, t, x, z) { if (this.phase !== 'play') return; this.phase = 'dead'; this.pt = 0; this.next = [kind, t, x, z]; this.ball.shot = null; this.ball.o = null; this.charge = -1; this.emit('out', { kind, t }); }

  /* ---------------------------------------------------------------- step */
  step(dt) { dt *= this.pace; this.idle(dt);
    if (this.user >= 0) this.teams[this.user].lv = this.lazy > 5 ? LEVELS[this.level] : MATES[this.level];   // hands off: the side still plays, but no better than the other one
    this.time += dt; this.pt += dt; this.sway = this.turf.sway * Math.sin(this.time * .75); const b = this.ball, ph = this.phase, live = ph === 'play' || ph === 'restart';
    if (ph === 'wait' || ph === 'end') return this.clear();
    if (live && !this.so && !(ph === 'restart' && this.rs.kind === 'penalty')) this.clock = Math.min(this.half, this.clock + dt);
    if (ph === 'play') { if (b.o) this.teams[b.o.t].st.poss += dt; if (b.o) this.ink(b.o.t, dt * .008); }
    this.manual -= dt; if (this.user >= 0 && live) this.pick();
    if (this.hold && !this.hold.pre && ph === 'play' && b.o !== this.ctrl) this.hold = null; for (const T of this.teams) this.plan(T, dt);
    for (const p of this.all) this.player(p, dt);
    this.bodies(); this.roll(dt);
    if (this.phase === 'play') { this.touch(); this.bounds(); }
    if (this.phase === 'restart') this.restart(dt);
    if (this.phase === 'dead' && this.pt > ({ throw: .45, freekick: 1.5, penalty: 1.9, so: 1.8 }[this.next[0]] ?? .7)) this.next[0] === 'so' ? this.soNext() : this.set(...this.next); if (this.so) this.soWatch(dt);
    if (this.phase === 'play' && !this.so && this.clock >= this.half && !b.shot) this.endHalf();
    this.clear();
  }
  /* seconds since the player last touched the controls: a team-mate presses for a player who stands still */
  idle(dt) { const i = this.in; this.lazy = i.a || i.b || i.c || i.v || i.f || i.ah || i.vh || i.fh || i.ch || i.bd || i.bu || i.sprint || hyp(i.x, i.z) > .1 ? 0 : this.lazy + dt; }
  clear() { const i = this.in; i.a = i.c = i.v = i.f = i.bd = i.bu = false; }
  endHalf() {
    const [A, B] = this.teams; this.charge = -1; this.emit('whistle', { n: this.period === 1 ? 2 : 3 });
    if (this.period === 1) { this.phase = 'wait'; this.emit('half'); } else if (A.score === B.score && !this.tie) { this.phase = 'wait'; this.emit('shootout'); } else { this.winner = A.score === B.score ? -1 : A.score > B.score ? 0 : 1; this.phase = 'end'; this.emit('end'); }
  }
  nextHalf() { this.period++; if (this.period > 2) return this.startSO(); this.clock = 0; for (const T of this.teams) T.dir *= -1; for (const p of this.all) p.stam = 1; this.first = 1 - this.first; this.kickoff(this.first); this.start(); }

  /* ---------------------------------------------------------------- penalty shoot-out: three each, then one each until somebody misses */
  startSO() { this.so = { res: [[], []], first: Math.random() < .5 ? 0 : 1, n: 0, t: 0, w: 0, gk: null }; for (const p of this.all) if (!p.off) p.act = null; this.soNext(); }
  soNext() {
    const s = this.so, t = s.t = s.n % 2 ? 1 - s.first : s.first; this.teams[t].dir = 1; this.teams[1 - t].dir = -1; s.gk = this.teams[1 - t].ps[0]; s.w = 0;
    for (const p of this.all) { if (p.off) continue; p.act = null; p.cool = 0; p.beat = 0; p.y = p.vx = p.vz = 0; p.x = p.hx = 2.4 + p.t * .5 - (p.i % 2) * .4; p.z = p.hz = C + (p.t ? 1 : -1) * (1 + p.i * 1.05); p.face = 1; }
    const f = this.teams[t].ps.filter(p => p.i && !p.off).reverse(), k = f[(s.n >> 1) % f.length], o = this.teams[t].ps[0]; Object.assign(k, { x: L - SPOT - 1.5, z: C - .3 }); Object.assign(o, { x: L - BOX - 1.6, z: .8 }); Object.assign(s.gk, { x: L - .22, z: C, face: -1 }); this.set('penalty', t, L - SPOT, C, k);
  }
  soWatch(dt) { const s = this.so, b = this.ball; if (this.phase !== 'play') return; s.w += dt; if (b.o && b.o !== this.rs.p) this.soEnd(false); else if (s.w > .8 && (s.w > 2.4 || (!b.o && hyp(b.vx, b.vz) < 1.2))) this.soEnd(false); }
  soEnd(ok) {
    const s = this.so; if (this.phase !== 'play') return; s.res[s.t].push(ok); this.phase = 'dead'; this.pt = 0; this.next = ['so']; this.charge = -1; this.emit('so', { t: s.t, ok, p: this.rs.p }); s.n++;
    const c = s.res.map(q => q.filter(Boolean).length), l = s.res.map(q => Math.max(0, 3 - q.length)), over = l[0] + l[1] ? c[0] > c[1] + l[1] || c[1] > c[0] + l[0] : s.res[0].length === s.res[1].length && c[0] !== c[1]; if (over) { this.winner = c[0] > c[1] ? 0 : 1; this.phase = 'end'; this.emit('end'); }
  }
  afterGoal() { if (this.clock >= this.half) { this.endHalf(); return; } this.kickoff(1 - this.scored); this.start(); }

  /* the person always has the player who matters: the one on the ball, or the one who can reach it first */
  pick(force) {
    const T = this.teams[this.user], b = this.ball; if (this.phase === 'restart' && this.rs.t === this.user) { this.ctrl = this.rs.p; return; } if (this.so || (this.phase === 'restart' && this.rs.kind === 'penalty')) { this.ctrl = this.rs.t === this.user ? this.rs.p : T.ps[0]; return; }
    const had = this.mine; this.mine = !!(b.o && b.o.t === this.user) || !!(b.recv && b.recv.t === this.user); if (had && !this.mine) { this.manual = 0; force = true; }
    if (b.o && b.o.t === this.user) { this.ctrl = b.o; return; } if (b.recv && b.recv.t === this.user) { this.ctrl = b.recv; return; }
    if (this.in.a && !force) { const c = this.ctrl, q = this.meet(c), o = T.ps.slice(1).filter(p => p !== c && !this.busy(p)).sort((p, r) => hyp(p.x - q.x, p.z - q.z) - hyp(r.x - q.x, r.z - q.z)); if (o[0]) { this.ctrl = o[0]; this.manual = 1.6; this.swt = this.time; this.emit('switch'); } this.in.a = false; return; }
    if (this.manual > 0 && !force) return; const f = T.ps.slice(1), d = p => { const q = this.meet(p); return hyp(p.x - q.x, p.z - q.z) + (this.busy(p) ? 1.5 : 0); }; let n = f[0]; for (const p of f) if (d(p) < d(n)) n = p;
    // never pull a child out of the person's hands: while they steer, control moves on its own only when somebody else is far better placed
    const gap = hyp(this.in.x, this.in.z) > .1 ? 4 : 1.3; if (n === this.ctrl) return; if (!this.ctrl || this.ctrl.i === 0 || force || this.busy(this.ctrl) || (this.time - this.swt > .9 && d(n) < d(this.ctrl) - gap)) { this.ctrl = n; this.swt = this.time; }
  }
  busy(p) { return p.off || (!!p.act && p.act.k !== 'kick'); }
  /* the spot where p can meet the ball */
  meet(p) {
    const b = this.ball; if (b.recv && b.recv.t !== p.t && b.by && this.time < b.t0 + (this.user === p.t && p === this.ctrl ? 0 : .34)) return { x: b.by.x, z: b.by.z };   // the other side needs a moment to read a pass
    if (b.o) return { x: b.o.x + b.o.vx * .15, z: b.o.z + b.o.vz * .15 }; if (b.land && this.time < b.land.at) return b.land; const v = hyp(b.vx, b.vz); if (v < .4) return { x: b.x, z: b.z };
    for (let t = .05; t < 2.5; t += .07) { const s = b.y > .3 ? 1 : Math.max(.3, 1 - this.turf.roll * t / v / 2), x = b.x + b.vx * t * s, z = b.z + b.vz * t * s; if (hyp(x - p.x, z - p.z) < 4.4 * t + .3) return { x: clamp(x, -L, L), z: clamp(z, 0, D) }; } return { x: clamp(b.x + b.vx * .6, -L, L), z: clamp(b.z + b.vz * .6, 0, D) };
  }

  /* ---------------------------------------------------------------- team shape: who chases, who covers, who runs */
  plan(T, dt) {
    const b = this.ball, d = T.dir, own = b.o ? b.o.t === T.t : b.recv ? b.recv.t === T.t : null, f = T.ps.slice(1), mine = T.t === this.user;
    if (!T.chase || (T.ct -= dt) < 0 || this.busy(T.chase)) { T.ct = .22; const c = p => { const q = this.meet(p); return hyp(p.x - q.x, p.z - q.z) + (this.busy(p) ? 2 : 0) + ((q.x - p.x) * d > 0 ? 0 : .3) - (p === T.chase ? .5 : 0); }; T.chase = mine && own !== true && this.ctrl.i && this.lazy < 1.4 ? this.ctrl : f.reduce((a, p) => c(p) < c(a) ? p : a); }
    // a team-mate always helps to win the ball back; while the third button is held a second one leaves his place and comes too
    T.help = T.help2 = null; if (mine && own === false) { const c = f.filter(p => p !== this.ctrl && p !== T.chase && !this.busy(p)); T.help = this.near(c, b.x, b.z)[0]; if (this.in.ch) T.help2 = this.near(c, b.x, b.z, T.help)[0]; }
    let k = 0; const free = this.teams[1 - T.t].ps.slice(1).filter(q => q !== b.o);
    const wing = own && b.o && b.o.i && this.phase === 'play' && this.wide(b.o), box = wing ? f.filter(p => p !== b.o && p.i > 1).sort((p, q) => q.x * d - p.x * d).slice(0, 2) : [];
    for (const p of f) {
      p.role = 'shape'; const slot = box.indexOf(p); p.box = slot >= 0; const h = HOME[p.i]; let x = (h[0] * L + b.x * d * .58 + (own ? 2 : own === false ? -1.7 : 0)) * d, z = mix(h[1], b.z, own ? .1 : .36);
      if (this.phase === 'restart' && this.rs.kind === 'corner') { const a = this.rs.t === T.t, g = this.rs.x > 0 ? 1 : -1; x = g * (L - (a ? [0, 4.8, 1.5, 2.4, 1.1] : [0, 1.1, 2, 3.6, 1.6])[p.i]); z = C + (a ? [0, .4, -1.4, 1.5, .1] : [0, .2, 1.3, -.4, -1.3])[p.i]; }
      else if (this.phase === 'restart' && this.rs.kind === 'penalty') { const g = this.rs.x > 0 ? 1 : -1; if (this.so) { x = p.hx; z = p.hz; } else { x = g * (L - BOX - 1.1 - (p.i % 2) * .5); z = C + (p.t ? .55 : -.55) + (p.i - 2.5) * 1.9; } }
      else if (this.phase === 'restart' && this.rs.kind === 'freekick' && this.rs.t !== T.t && hyp(-d * L - this.rs.x, C - this.rs.z) < 10 && (p.i === 1 || p.i === 4)) { const a = Math.atan2(C - this.rs.z, -d * L - this.rs.x), q = p.i === 1 ? .3 : -.3; x = this.rs.x + Math.cos(a) * 3 - Math.sin(a) * q; z = this.rs.z + Math.sin(a) * 3 + Math.cos(a) * q; }   // the wall
      else if (own === false && p !== T.chase && p !== T.help && p !== T.help2) {
        const o = b.o || b, gx = -d * L; if (k++ === 0) { const a = Math.atan2(C - o.z, gx - o.x); x = o.x + Math.cos(a) * 3.6; z = o.z + Math.sin(a) * 3.6; }
        else { const c = q => q.x * d * .55 + hyp(q.x - p.x, q.z - p.z), e = free.sort((q, r) => c(q) - c(r)).shift(); if (e) {   // each marks somebody of their own
            x = e.x - d * 1.5; z = mix(e.z, C, .25); } }
      } else if (p.box) { const s = Math.sign(C - b.z) || 1; x = d * (L - [1.5, 2.2][slot]); z = C + s * [1.5, -.8][slot]; }   // the ball is on the wing: one at the far post, one at the near post
      else if (own && p !== b.o && p !== b.recv && this.phase === 'play' && p.i > 1) {   // find space ahead of the ball
        if ((p.tt -= dt) < 0) { p.tt = rnd(.35, .7); let best = -1e9; for (let i = 0; i < 9; i++) { const X = clamp(b.x + d * rnd(-1.2, 7.6), -L + .8, L - 1.2), Z = p.i === 2 ? rnd(.07, .42) * D : p.i === 3 ? rnd(.58, .93) * D : rnd(.28, .72) * D, [, q] = this.near(this.teams[1 - T.t].ps, X, Z), s = Math.min(q, 3) * .95 + (X - b.x) * d * .22 - Math.abs(hyp(X - b.x, Z - b.z) - 6.2) * .3 - Math.max(0, 4 - Math.min(...f.filter(q => q !== p).map(q => hyp(q.x - X, q.z - Z)))) * .8 - hyp(X - p.x, Z - p.z) * .16 + this.lane(b.x, b.z, X, Z, T.t) * .8; if (s > best) { best = s; p.tx = X; p.tz = Z; } } }
        x = p.tx; z = p.tz;
      }
      p.hx = clamp(x, -L + .5, L - .5); p.hz = clamp(z, .5, D - .5);
    }
    // nobody crowds a team-mate: two of the same side never aim for the same patch of grass
    if (this.phase === 'play') for (const p of f) if (p !== T.chase && p !== b.o && p !== b.recv && !p.box) for (const q of f) { if (q === p) continue; const dx = p.hx - q.x, dz = p.hz - q.z, l = hyp(dx, dz) || .01, w = 4.2 - l; if (w > 0) { p.hx = clamp(p.hx + dx / l * w * .7 - d * w * .25, -L + .5, L - .5); p.hz = clamp(p.hz + (Math.abs(dz) > .1 ? dz / l : p.i === 2 ? -1 : 1) * w * .8, .5, D - .5); } }
  }
  /* 1 when nobody of the other side stands on the line, 0 when it is shut */
  lane(ax, az, bx, bz, t) { const l = hyp(bx - ax, bz - az) || 1; let m = 1; for (const p of this.teams[1 - t].ps) { if (p.off) continue; const u = clamp(((p.x - ax) * (bx - ax) + (p.z - az) * (bz - az)) / l / l, 0, 1); if (u < .06) continue; m = Math.min(m, hyp(ax + (bx - ax) * u - p.x, az + (bz - az) * u - p.z) / (.5 + u * .55)); } return clamp(m, 0, 1); }

  /* ---------------------------------------------------------------- one player */
  player(p, dt) {
    // hands off the controls for four seconds: the child plays on alone until a button is touched
    const T = this.teams[p.t], b = this.ball, me = p === this.ctrl && this.user >= 0 && this.lazy < 4; p.cool -= dt; p.wx = p.wz = 0; p.wv = 4 * T.lv.v * p.tr.v * (this.time < (p.fool || 0) ? .3 : this.time < (p.boost || 0) ? 1.12 : 1); p.aloft = false; if (p.off) { if (p.z > -1.7) { p.vz = -2.3; p.vx = 0; p.z -= 2.3 * dt; p.ph = (p.ph + 1.5 * dt) % 1; } else p.gone = true; return; } if (this.so && p !== this.rs.p && p !== this.so.gk) { p.vx = p.vz = 0; return; }
    if (p.act) { const a = p.act; a.t += dt; if ((a.k === 'kick' || a.k === 'throw') && !a.done && a.t >= (a.k === 'throw' ? .2 : me ? .06 : .12)) { a.done = true; a.f(); } if (a.k === 'dive') this.diveMove(p, dt); if (a.k === 'head') { p.y = .3 * Math.sin(Math.min(1, a.t / .4) * Math.PI); if (!a.done && a.t >= a.at) { a.done = true; const e = hyp(b.x - p.x, b.z - p.z); if (!b.o && this.phase === 'play' && e < .72 && b.y > .85 && b.y < 2) this.nod(p, a.go); } } if (a.t >= a.d) { if (a.k === 'head') p.y = 0; p.act = null; } }
    else if (p.i && this.phase === 'play' && !b.o && b.y > .8) this.leap(p);
    const a = p.act;
    if (this.phase === 'goal') { if (!a) { const s = this.scorer; if (p.t === this.scored && p.i) { if (p !== s && s.t === p.t) { p.wx = s.x - p.x + (p.i - 2.5) * .7; p.wz = s.z - p.z + (p.i % 2 ? .7 : -.7) + .5; } else if (p === s) { p.cel ||= 1 + this.goals.length % 3; p.wv = 4.5; p.wx = Math.sign(b.x) * L * .66 - p.x; p.wz = Math.min(3.1, p.z * .6 + .6) - p.z; }   // the scorer runs for the near corner, the others after him
        if (hyp(p.wx, p.wz) < .9 || this.pt > (p === s ? 1.55 : 2)) p.act = { k: 'joy', n: p === s && p.cel === 1 ? 'knees' : '', t: 0, d: 9 }; } else if (this.pt > .5) p.act = { k: p.t === this.scored ? 'joy' : 'sad', t: rnd(.2), d: 9 }; } else { const q = a.n === 'knees' ? 3.6 : 9; p.vx = toward(p.vx, 0, q * dt); p.vz = toward(p.vz, 0, q * dt); } }   // nobody glides on while he jumps or hangs his head
    else if (a && a.k === 'slide') { const v = Math.max(0, 5.6 * (1 - a.t / .5)); p.vx = a.x * v; p.vz = a.z * v; if (!a.hit && a.t < .38 && this.phase === 'play') this.slideHit(p); }
    else if (a && a.k === 'trick') this.dance(p, a);
    else if (a && a.k !== 'kick') { const q = a.n === 'knees' ? 3.6 : 9; p.vx = toward(p.vx, 0, q * dt); p.vz = toward(p.vz, 0, q * dt); }
    else if (this.phase === 'restart' && this.rs.p === p) this.taker(p, dt);
    else if (p.i === 0 && !(b.o === p)) this.keeper(p, dt);
    else if (this.so && p === this.rs.p && b.o !== p) { }
    else if (b.o === p) me ? this.userBall(p, dt) : p.i === 0 ? this.gkBall(p, dt) : this.aiBall(p, dt);
    else if (me && this.phase !== 'dead') this.userFree(p, dt);
    else this.aiFree(p, dt);
    // legs
    if (!a || a.k === 'kick') {
      const m = hyp(p.wx, p.wz); let v = p.wv * (m > 1 ? 1 : m) * (b.o === p ? .95 : 1); if (a) v *= .35; const tx = m > .05 ? p.wx / m * v : 0, tz = m > .05 ? p.wz / m * v : 0, k = (me ? 60 : 26) * dt; const dx = tx - p.vx, dz = tz - p.vz, q = hyp(dx, dz); if (q > k) { p.vx += dx / q * k; p.vz += dz / q * k; } else { p.vx = tx; p.vz = tz; }
      if (!a) { if (Math.abs(p.vx) > .5) p.face = Math.sign(p.vx); else if (hyp(p.vx, p.vz) < .4 && b.o !== p && Math.abs(b.x - p.x) > .3) p.face = Math.sign(b.x - p.x); }
    }
    if (!p.run) p.stam = Math.min(1, p.stam + dt * .22); p.run = false;
    p.x = clamp(p.x + p.vx * dt, -L - .9, L + .9); p.z = clamp(p.z + p.vz * dt, -.5, D + .4); { const v = hyp(p.vx, p.vz); p.ph = (p.ph + v * dt / stride(v)) % 1; }
  }
  sprint(p, dt) { if (p.stam < .03) p.tired = true; else if (p.stam > .3) p.tired = false; if (!p.tired) { p.wv *= 1.33; p.stam -= dt * .1; p.run = true; } }
  /* keep the stick in one direction for a moment and he runs; the button makes him run at once */
  legs(p, dt) { const i = this.in, m = hyp(i.x, i.z), c = m > .8 && (p.rx || 0) * i.x + (p.rz || 0) * i.z > .8 * m; p.runT = c ? p.runT + dt : 0; if (m > .1) { p.rx = i.x / m; p.rz = i.z / m; } if (m > .1 && (i.sprint || p.runT > .4)) this.sprint(p, dt); }
  go(p, x, z, stop = .12) { const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz); if (d < stop) return d; const k = Math.min(1, d / .5); p.wx = dx / d * k; p.wz = dz / d * k; return d; }

  /* the person's player with the ball. Pass, through ball and high ball leave when the button comes up: a tap finds the right strength
     by itself, a longer press sends them farther. The shot works the same way, and with the feint button held it curls */
  userBall(p, dt) {
    const i = this.in; let go = null; p.wx = i.x; p.wz = i.z; if (p.i === 0) { p.wx *= .5; p.wz *= .5; p.hold = (p.hold || 0) + dt; if (p.hold > 4) go = ['a', 0]; } if (this.charge < 0) this.legs(p, dt); if (p.act) { if (p.act.k === 'trick') this.early(dt); return; }
    if (i.f && p.i && this.charge < 0) { this.hold = null; if (this.trick(p, i.x, i.z)) return; }
    if (this.buf && this.buf.t > this.time) { const q = this.buf; this.buf = null; if (q.k !== 'b') go = [q.k, q.w]; else if (!i.b) return p.i ? this.shoot(p, .5, i.z, false, i.fh) : this.punt(p); else if (this.charge < 0) this.charge = TAP; }
    if (go ||= this.wind(dt)) { this.charge = -1; this.hold = null; return this.send(p, go[0], go[1]); } if (i.bd) { this.charge = TAP; this.hold = null; }
    if (this.charge >= 0) { this.charge = Math.min(1, this.charge + dt * 1.15); p.wv *= .86; if (i.bu || !i.b) { const c = this.charge; this.charge = -1; p.i ? this.shoot(p, c, i.z, false, i.fh) : this.punt(p); } }
  }
  /* which of the three was let go in this step, and how hard */
  wind(dt) {
    const i = this.in; for (const k of ['a', 'c', 'v']) if (i[k]) { this.charge = -1; if (!i[k + 'h']) { this.hold = null; return [k, 0]; } this.hold = { k, t: 0 }; }
    const h = this.hold; if (!h) return null; h.t += dt; h.pre = false; const w = this.power(); if (i[h.k + 'h'] && w < 1) return null; this.hold = null; return [h.k, w];
  }
  power() { return this.hold ? clamp((this.hold.t - .14) / .72, 0, 1) : 0; }
  /* pressed before the ball is there: kept, and played with the first touch */
  early(dt) { const i = this.in; for (const k of ['a', 'c', 'v']) if (i[k]) this.hold = { k, t: 0, pre: true }; const h = this.hold; if (h && h.pre) { h.t += dt; if (!i[h.k + 'h']) { this.buf = { k: h.k, w: this.power(), t: this.time + .7 }; this.hold = null; } } if (i.bd) this.buf = { k: 'b', t: this.time + .8 }; }
  send(p, k, w) { const { x, z } = this.in; return k === 'a' ? this.pass(p, x, z, w) : k === 'v' ? this.lob(p, x, z, w) : p.i ? this.through(p, x, z, w) : this.punt(p); }
  /* who the ball would go to right now */
  aimed() { const p = this.ball.o, w = this.power(), k = this.hold?.k; return p && this.choose(p, this.in.x, this.in.z, k === 'v' ? 5 + 13 * w : k === 'a' && w ? 3 + 13 * w : 0); }
  userFree(p, dt) {
    const i = this.in, b = this.ball; p.wx = i.x; p.wz = i.z; this.legs(p, dt); const ours = b.recv === p || (!b.o && b.last === p.t && hyp(b.x - p.x, b.z - p.z) < 3);
    if (this.phase === 'play') {
      const q = this.meet(p), dx = q.x - p.x, dz = q.z - p.z, l = hyp(dx, dz) || .01, m = hyp(i.x, i.z), near = !b.o && !b.shot && hyp(b.x - p.x, b.z - p.z);
      if ((b.recv === p || (near !== false && near < 5 && b.last === p.t && this.old)) && this.led()) { this.go(p, q.x, q.z, .05); if (l > .8) this.sprint(p, dt); }   // still holding the direction the pass was played with: he goes to meet the ball. A new direction is obeyed at once
      else if (near !== false && m < .1 && near < 1.4) this.go(p, q.x, q.z, .05);
      else if (near !== false && near < 2.4 && m > .1 && (i.x * dx + i.z * dz) / l / m > .45) { p.wx = mix(i.x, dx / l * m, .6); p.wz = mix(i.z, dz / l * m, .6); }   // running roughly at a loose ball is running at it
      this.press(p, dt);
    }
    if (ours || (!b.o && b.y > .7 && hyp(b.x - p.x, b.z - p.z) < 3.4)) this.early(dt); else { if (this.hold && this.hold.pre) this.hold = null; if (i.bd && this.phase === 'play') this.slide(p, i.x, i.z); }
  }
  /* true while the stick has not been moved since the pass that is on its way was played */
  led() { const i = this.in, o = this.old, m = hyp(i.x, i.z); if (m < .1) { return true; } if (!o) return false; const n = hyp(o.x, o.z); if (n < .1 || (i.x * o.x + i.z * o.z) / m / n < .8) { this.old = null; return false; } return true; }
  /* standing tackle: shoulder to shoulder with whoever has the ball for a moment, and it is yours. No button */
  press(p, dt) {
    const b = this.ball, o = b.o; if (!o || o.t === p.t || o.i === 0 || this.busy(o) || p.cool > 0 || Math.min(hyp(b.x - p.x, b.z - p.z), hyp(o.x - p.x, o.z - p.z)) > .56) { p.close = Math.max(0, (p.close || 0) - dt * 1.5); return; }
    p.close = (p.close || 0) + dt * p.tr.w; if (p.close < (p === this.ctrl && this.user === p.t ? this.teams[p.t].lv.grab : this.teams[p.t].lv.nick)) return; p.close = 0; o.cool = .7; o.vx *= .2; o.vz *= .2; b.o = null; this.teams[p.t].st.tackles++; this.ink(p.t, .1); this.emit('tackle', { p, o }); this.gain(p);
  }
  taker(p, dt) {
    const r = this.rs, i = this.in, me = p === this.ctrl && this.user >= 0, d0 = this.teams[r.t].dir, k = r.kind; if (!r.ready) { const s = Math.sign(r.x) || 1, X = k === 'corner' ? r.x + s * .22 : k === 'throw' ? r.x : k === 'penalty' ? r.x - d0 * .75 : r.x - d0 * .28, d = this.go(p, X, r.z + (k === 'throw' ? (r.z < 1 ? -.16 : .16) : 0), .1); p.wv *= 1.35; if (d < .15 || this.pt > 2.4) { r.ready = true; this.pt = Math.min(this.pt, .3); p.vx = p.vz = 0; } return; }
    if (this.pt < .35 || p.act) return; p.face = k === 'corner' ? -Math.sign(r.x) : k === 'throw' && !me ? p.face : d0; const go = f => this.free(f);
    if (me && this.pt < (k === 'penalty' ? 9 : 6)) {
      if (i.x && k !== 'penalty') p.face = Math.sign(i.x); const go2 = this.wind(dt), any = go2 || i.bu, w = go2 ? go2[1] : 0, q = go2 && go2[0]; if (i.bd) this.charge = k === 'freekick' ? TAP : -1; if (this.charge >= 0) this.charge = Math.min(1, this.charge + dt * 1.15);
      if (k === 'penalty') return any && go(() => this.shoot(p, .55, i.z, true)); if (k === 'throw') return any && go(() => this.throwIn(p, i.x, i.z, q !== 'a' || w > .4));
      if (q === 'a') return go(() => this.pass(p, i.x, i.z, w)); if (q) return go(() => k === 'corner' ? this.cross(p) : k === 'goalkick' ? (q === 'c' ? this.punt(p) : this.lob(p, i.x, i.z, w)) : q === 'c' ? this.through(p, i.x, i.z, w) : this.lob(p, i.x, i.z, w));
      if (i.bu) { const c = Math.max(.5, this.charge); this.charge = -1; return go(() => k === 'corner' ? this.cross(p) : k === 'goalkick' ? this.punt(p) : this.shoot(p, c, i.z, false, k === 'freekick')); } return;
    }
    if (this.pt > r.wait) go(() => k === 'penalty' ? this.shoot(p, .55, rnd(-1, 1), true) : k === 'throw' ? this.throwIn(p, 0, 0) : k === 'freekick' && hyp(d0 * L - r.x, C - r.z) < 8.5 && Math.random() < .7 ? this.shoot(p, rnd(.4, .7), rnd(-1, 1), false, Math.random() < .6) : k === 'corner' && Math.random() < .6 ? this.cross(p) : k === 'goalkick' && Math.random() < .35 ? this.punt(p) : this.pass(p, 0, 0));
  }
  free(f) { this.phase = 'play'; this.ball.o = this.rs.p; this.rs.p.hold = 0; f(); }
  restart() {
    const r = this.rs, b = this.ball, k = r.kind; b.x = r.x; b.z = r.z; b.y = k === 'throw' ? (r.ready ? 1.32 : .75) : R; if (k === 'throw') { b.x = r.p.x; b.z = r.p.z; } b.vx = b.vy = b.vz = 0; r.p.aloft = k === 'throw' && r.ready; if (this.so) return; const far = { kickoff: 2.3, throw: 1.5, freekick: 2.9, penalty: 3.2 }[k] ?? 2.4;
    for (const q of k === 'penalty' ? this.all : this.teams[1 - r.t].ps) { if (q === r.p || !q.i || q.off) continue; const d = hyp(q.x - r.x, q.z - r.z); if (d < far) { const m = (far - d) * .12 / (d || 1); q.x += (q.x - r.x) * m; q.z += (q.z - r.z) * m; } }
  }
  /* with both hands from behind the head, over the line where the ball went out */
  throwIn(p, ax, az, long) {
    const b = this.ball, T = this.teams[p.t], q = this.choose(p, ax, az) || this.near(T.ps.slice(1).filter(m => !this.busy(m)), p.x, p.z, p)[0]; T.st.pass++;
    p.act = { k: 'throw', t: 0, d: .5, f: () => { if (b.o !== p) return; b.o = null; b.by = p; b.last = p.t; p.cool = .5; const x = q.x + q.vx * .35 + (long ? T.dir * 1.6 : 0), z = clamp(q.z + q.vz * .35, .6, D - .6), l = hyp(x - b.x, z - b.z) || 1, k = Math.min(1, (long ? 9 : 7) / l), t = Math.max(.4, l * k / 6.6); b.y = 1.32; b.vx = (x - b.x) * k / t; b.vz = (z - b.z) * k / t; b.vy = (.25 - b.y + .5 * this.turf.g * t * t) / t; this.sent(p, q, l, t); } }; if (Math.abs(q.x - p.x) > .15) p.face = Math.sign(q.x - p.x);
  }

  /* ---------------------------------------------------------------- kicks */
  kick(p, tx, f, d = .42) { p.act = { k: 'kick', t: 0, d, f: () => { if (this.ball.o !== p) return; this.ball.o = null; p.cool = .32; p.hold = 0; this.ball.by = p; this.ball.last = p.t; this.ball.land = null; this.ball.spin = 0; f(); } }; if (Math.abs(tx - p.x) > .15) p.face = Math.sign(tx - p.x); }
  /* the team-mate a pass would go to: the one in the direction you point, if he is free; want: about how far away he should be */
  choose(p, ax, az, want = 0) {
    const T = this.teams[p.t], aim = hyp(ax, az) > .25, d0 = aim ? Math.atan2(az, ax) : Math.atan2(0, p.i ? p.face : T.dir); let best = null, bs = -1e9;
    for (const m of T.ps) { if (m === p || this.busy(m)) continue; const dx = m.x - p.x, dz = m.z - p.z, l = hyp(dx, dz); if (l < .6) continue; let da = Math.abs(Math.atan2(dz, dx) - d0); if (da > Math.PI) da = 2 * Math.PI - da; if (aim && da > 1.1) continue; const [, op] = this.near(this.teams[1 - p.t].ps, m.x, m.z), s = -da * (aim ? 2.6 : .7) - (want ? Math.abs(l - want) * .3 : Math.abs(l - 5.5) * .07) + Math.min(op, 2) * .5 + this.lane(p.x, p.z, m.x, m.z, p.t) * .8 + dx * T.dir * .1 - (m.i ? 0 : 1.6); if (s > bs) { bs = s; best = m; } }
    return best;
  }
  /* everything a pass leaves behind: who runs for it, and which way the person was steering when it went */
  sent(p, q, l, t) { const b = this.ball; b.recv = q; b.t0 = this.time; b.rt = this.time + t + 1.4; this.old = p.t === this.user ? { x: this.in.x, z: this.in.z } : this.old; this.emit('pass', { p, l }); }
  roll2(x, z, end) { const b = this.ball, dx = x - b.x, dz = z - b.z, l = hyp(dx, dz) || 1, v = Math.min(15, Math.sqrt(end * end + 2 * this.turf.roll * l)); b.vx = dx / l * v; b.vz = dz / l * v; b.vy = .4; return l / v; }
  /* through the air to a place, coming down there at height y */
  loft(x, z, vh, y = this.ball.y) { const b = this.ball, dx = x - b.x, dz = z - b.z, l = hyp(dx, dz) || 1, t = l / vh; b.vx = dx / l * vh; b.vz = dz / l * vh; b.vy = (y - b.y) / t + this.turf.g * t / 2; b.land = { x, z, at: this.time + t }; return t; }
  pass(p, ax, az, w = 0) {
    const T = this.teams[p.t], b = this.ball, far = w ? 3 + 13 * w : 0, best = this.choose(p, ax, az, far); T.st.pass++; if (!best) return this.space(p, ax, az, far || 6.5);
    this.kick(p, best.x, () => {
      const l0 = hyp(best.x - b.x, best.z - b.z), t0 = l0 / (9 + 3 * w), x = clamp(best.x + best.vx * t0 * .8, -L + .4, L - .4), z = clamp(best.z + best.vz * t0 * .8, .4, D - .4), l = hyp(x - b.x, z - b.z), open = this.lane(b.x, b.z, x, z, p.t);
      this.sent(p, best, l, !best.i ? this.roll2(x - (x - b.x) / (l || 1) * .5, z - (z - b.z) / (l || 1) * .5, 1.2) : open < .8 && l > 2.5 ? this.loft(x - (x - b.x) / l * Math.min(1.3, l * .16), z - (z - b.z) / l * Math.min(1.3, l * .16), 7.6) : this.roll2(x, z, 4.6 + 2.5 * w));
    }, .32);
  }
  /* nobody stands where the person points: the ball goes there all the same, and the nearest team-mate runs for it */
  space(p, ax, az, far = 6.5) { const b = this.ball, m = hyp(ax, az) || 1; this.kick(p, p.x + ax, () => { const x = clamp(b.x + ax / m * far, -L + 1, L - 1), z = clamp(b.z + az / m * far, .6, D - .6), q = this.near(this.teams[p.t].ps.slice(1), x, z, p)[0]; this.sent(p, q, far, this.roll2(x, z, .8)); }, .32); }
  /* a ball into the run: ahead of the team-mate, towards the goal, for him to sprint on to */
  through(p, ax, az, w = 0) {
    const T = this.teams[p.t], b = this.ball, d = T.dir, gx = d * L, c = T.ps.slice(1).filter(m => m !== p && !this.busy(m)), aim = hyp(ax, az) > .25, f = m => { const dx = m.x - p.x, dz = m.z - p.z, l = hyp(dx, dz) || 1; return dx * d * .16 + (aim ? (dx * ax + dz * az) / l * 1.5 : 0) + Math.min(3, this.near(this.teams[1 - p.t].ps, m.x + d * 3, m.z)[1]) * .3 - Math.max(0, l - 10) * .2; }, q = c.sort((m, n) => f(n) - f(m))[0]; if (!q) return this.pass(p, ax, az); T.st.pass++;
    this.kick(p, q.x + d, () => { const ld = clamp((gx - q.x) * d - 2.2, .6, 4.6 + 2.6 * w), x = q.x + d * ld, z = clamp(q.z + (aim ? az * 1.6 : 0) + (C - q.z) * .16, .8, D - .8), l = hyp(x - b.x, z - b.z), t = Math.max(.45, ld / (5.6 + .6 * w) + .15), open = this.lane(b.x, b.z, x, z, p.t); if (open < .75 && l > 3) this.sent(p, q, l, this.loft(x, z, clamp(l / t, 6, 9.5))); else { const v = clamp(l / t + this.turf.roll * t / 2, 5, 15); b.vx = (x - b.x) / l * v; b.vz = (z - b.z) / l * v; b.vy = .4; this.sent(p, q, l, t); } this.emit('through', { p }); }, .34);
  }
  shoot(p, c, az = 0, pen = false, curl = false) {
    const T = this.teams[p.t], b = this.ball, gx = T.dir * L, k = this.teams[1 - p.t].ps[0], sup = !pen && T.ink >= 1 && c >= .7 && (gx - p.x) * T.dir < 17, ai = !(p === this.ctrl && this.user >= 0); T.st.shots++;
    if (sup) { T.ink = 0; this.emit('super', { p }); }
    this.kick(p, gx, () => {
      const dist = hyp(gx - b.x, C - b.z), sp = pen ? 10.5 : (sup ? 22 : 11.5 + 7.5 * c) * p.tr.k, side = Math.abs(az) > .3 ? Math.sign(az) : (k.z > C ? -1 : 1) * (Math.random() < .8 ? 1 : -1), e = (sup ? .1 : .16 + dist * .026 + (this.near(this.teams[1 - p.t].ps, p.x, p.z)[1] < .7 ? .18 : 0)) * (ai ? T.lv.err : T.lv.ease ?? T.lv.err) * (pen ? .5 : 1);
      const cu = sup || pen || dist < 3 ? 0 : curl ? 1 : ai ? (dist > 5 && Math.random() < .25 ? .6 : 0) : c < .6 && Math.abs(az) > .3 && dist > 4 ? .5 : 0, tz = C + side * (G1 - C - .42 + .16 * cu) + (rnd() + rnd() - 1) * e * (2 - .9 * cu), ty = sup ? rnd(.4, 1.15) : .2 + c * .9 + (rnd() + rnd() - 1) * e + (ai && c > .94 ? rnd(.1, .7) : 0), dx = gx - b.x, dz = tz - b.z, l = hyp(dx, dz) || 1, t = l / sp / (1 - .1 * cu);
      // a curled shot starts out wide of the post and bends in
      b.spin = -Math.sign(tz - C || side) * 5 * cu; b.vx = dx / t; b.vz = dz / t - .5 * b.spin * t; b.vy = (Math.max(R, ty) - b.y + .5 * this.turf.g * t * t) / t; b.shot = { p, t: p.t, sup, pen, cu, at: this.time, z0: b.z, dist, seen: 0 }; if (pen) { const u = k.t === this.user && Math.abs(this.in.z) > .3 ? Math.sign(this.in.z) : 0; k.guess = u || (Math.random() < (k.t === this.user ? .3 : this.teams[k.t].lv.read) ? side : Math.random() < .5 ? -side : 0); k.beat = 0; } b.recv = null; this.ink(p.t, .1); this.emit('shot', { p, c, sup, curl: cu });
    }, .46);
  }
  /* on the wing, near the other side's goal line: from here a high ball is a cross */
  wide(p) { return Math.abs(C - p.z) > 2.4 && (this.gx(p.t) - p.x) * this.teams[p.t].dir < 6.5; }
  /* a high ball: over everybody to the team-mate you point at; from the wing or the corner into the middle, for a header. A tap finds the near post, a long press the far one */
  lob(p, ax, az, w = 0) {
    if (p.i && this.wide(p)) return this.cross(p, w); const T = this.teams[p.t], b = this.ball, m = hyp(ax, az), far = 5 + 13 * w || 8.5, q = this.choose(p, ax, az, w ? far : 8.5); T.st.pass++;
    this.kick(p, q ? q.x : p.x + (ax || T.dir), () => { const u = m > .2 ? [ax / m, az / m] : [T.dir, 0], l0 = q ? hyp(q.x - b.x, q.z - b.z) : far, t = clamp(l0 / 8.4, .75, 1.7), x = clamp(q ? q.x + q.vx * t * .6 : b.x + u[0] * far, -L + .7, L - .7), z = clamp(q ? q.z + q.vz * t * .6 : b.z + u[1] * far, .7, D - .7), l = hyp(x - b.x, z - b.z) || 1; this.sent(p, q || this.near(T.ps.slice(1), x, z, p)[0], l, this.loft(x, z, l / t, .8)); this.emit('lob', { p }); }, .4);
  }
  cross(p, w = Math.random()) {
    const T = this.teams[p.t], b = this.ball, d = T.dir, s = Math.sign(C - p.z) || 1, far = w > .4, X = d * (L - (far ? 1.7 : 2)), Z = C + s * (far ? 1.4 : -.7), m = this.near(T.ps.slice(1).filter(q => q !== p && !this.busy(q)), X, Z)[0]; if (!m) return this.pass(p, 0, 0); T.st.pass++;
    this.kick(p, X, () => { const x = X + rnd(-.3, .3), z = Z + rnd(-.3, .3), l = hyp(x - b.x, z - b.z) || 1, t = clamp(Math.max(l / 9.5, hyp(m.x - x, m.z - z) / 5), .7, 1.35); this.sent(p, m, l, this.loft(x, z, l / t, 1.22)); this.emit('lob', { p, cross: true }); }, .42);
  }

  /* ---------------------------------------------------------------- in the air */
  /* a ball at head height is about to come past: does he go up for it, and what for? The person decides with the buttons, or else it is taken down */
  leap(p) {
    const b = this.ball, q = .16, y = b.y + b.vy * q - .5 * this.turf.g * q * q; if (y < 1.04 || y > 1.78 || b.vy > 2.5 || (b.shot && !b.shot.head) || p.cool > 0 || p.lk === b.t0) return; const dx = b.x + b.vx * q - p.x - p.vx * q * .6, dz = b.z + b.vz * q - p.z - p.vz * q * .6; if (hyp(dx, dz) > .56) return;
    const T = this.teams[p.t], d = T.dir, me = p === this.ctrl && this.user >= 0, own = hyp(p.x + d * L, p.z - C), goal = hyp(d * L - p.x, C - p.z), foe = b.last !== p.t; let go = null; if (me && this.lazy < 4) { const k = this.buf && this.buf.t > this.time ? this.buf.k : this.hold?.k; if (k) { go = k === 'b' ? (goal < 9 ? 'shot' : 'clear') : 'pass'; this.buf = null; this.hold = null; } else if (own < 7 && foe) go = 'clear'; else return; }
    p.lk = b.t0; if (!go) { const [, op] = this.near(this.teams[1 - p.t].ps, p.x, p.z); if (own < 7.5 && foe) go = Math.random() < .35 + T.lv.head ? 'clear' : null; else if (goal < 5.6) go = Math.random() < .25 + T.lv.head ? 'shot' : null; else if (op < 1.1 && Math.random() < .5) go = 'pass'; } if (!go) return;
    p.act = { k: 'head', t: 0, d: .56, at: rnd(.13, .18) - (me ? .02 : 0), go }; if (Math.abs(dx) > .1) p.face = go === 'pass' ? p.face : go === 'shot' ? d : -Math.sign(this.gx(p.t) * -1) || d;
  }
  nod(p, go) {
    const b = this.ball, T = this.teams[p.t], d = T.dir, me = p === this.ctrl && this.user >= 0, az = me ? this.in.z : 0, ax = me ? this.in.x : 0; Object.assign(b, { o: null, recv: null, shot: null, land: null, spin: 0, by: p, last: p.t }); p.cool = .3; this.emit('head', { p, go }); if (p.t === this.user) this.manual = 0;
    if (go === 'shot') {
      const gx = d * L, k = this.teams[1 - p.t].ps[0], side = Math.abs(az) > .3 ? Math.sign(az) : k.z > C ? -1 : 1, dist = hyp(gx - b.x, C - b.z), e = (.3 + dist * .05) * (me ? (T.lv.ease ?? T.lv.err) + .25 : T.lv.err), z = C + side * (G1 - C - .5) + (rnd() + rnd() - 1) * e * 1.6, y = Math.max(R, rnd(.15, .85) + (rnd() + rnd() - 1) * e * .8), sp = rnd(9, 11) * p.tr.k, l = hyp(gx - b.x, z - b.z) || 1, t = l / sp;
      T.st.shots++; b.vx = (gx - b.x) / l * sp; b.vz = (z - b.z) / l * sp; b.vy = (y - b.y + .5 * this.turf.g * t * t) / t; b.shot = { p, t: p.t, sup: false, pen: false, head: true, at: this.time, z0: b.z, dist, seen: 0 }; this.ink(p.t, .1); this.emit('shot', { p, c: .25, head: true });
    } else if (go === 'clear') { b.vx = d * rnd(6, 9); b.vz = Math.sign(p.z - C || rnd(-1, 1)) * rnd(.5, 3.5); b.vy = rnd(3, 4.4); b.t0 = this.time; }
    else { const q = this.choose(p, ax, az, 4); T.st.pass++; if (!q) { b.vx = d * 5; b.vz = rnd(-2, 2); b.vy = 2; return; } const l = hyp(q.x - b.x, q.z - b.z) || 1, x = q.x + q.vx * .4, z = q.z + q.vz * .4; this.sent(p, q, l, this.loft(x, z, clamp(l / .7, 4, 9), .3)); }
  }

  /* ---------------------------------------------------------------- feints */
  /* step over and burst past him, cut to the side, turn round on the ball, or drag it back: which one depends on where you point against the way you run */
  trick(p, ax, az) {
    if (p.act || !p.i || this.time < (p.trk || 0) || p.stam < .06) return false; const v = hyp(p.vx, p.vz), ux = v > .6 ? p.vx / v : p.face, uz = v > .6 ? p.vz / v : 0, m = hyp(ax, az), c = m > .2 ? (ax * ux + az * uz) / m : 0, s = m > .2 ? (ux * az - uz * ax) / m : 0, n = m < .2 ? 'stop' : c < -.35 ? 'turn' : Math.abs(s) > .5 ? 'cut' : 'step';
    p.act = { k: 'trick', n, t: 0, d: { step: .38, cut: .3, turn: .46, stop: .36 }[n], x: n === 'stop' ? -ux : ax / m, z: n === 'stop' ? -uz : az / m, ux, uz, v, s: Math.sign(s) || 1 }; p.trk = this.time + 1; p.boost = this.time + p.act.d + .55; p.stam = Math.max(0, p.stam - .1); let hit = 0;
    for (const q of this.teams[1 - p.t].ps) { if (!q.i || q.off || this.busy(q) || (q === this.ctrl && this.user === q.t)) continue; const e = hyp(q.x - p.x, q.z - p.z); if (e < 2 && Math.random() < this.teams[q.t].lv.fool * (e < .45 ? .7 : 1)) { q.fool = this.time + p.act.d + .3; q.close = 0; q.cool = Math.max(q.cool, .6); hit++; } } this.emit('trick', { p, n, hit }); return true;
  }
  dance(p, a) {
    const u = Math.min(1, a.t / a.d), e = u * u * (3 - 2 * u); let x, z, v; if (a.n === 'stop') { x = a.x; z = a.z; v = u < .25 ? .6 : u < .7 ? 2 : .4; } else if (a.n === 'turn') { const g = Math.acos(clamp(a.ux * a.x + a.uz * a.z, -1, 1)) * a.s * e, c = Math.cos(g), s = Math.sin(g); x = a.ux * c - a.uz * s; z = a.uz * c + a.ux * s; v = mix(2.2, 4.4, e); } else { x = mix(a.ux, a.x, e); z = mix(a.uz, a.z, e); const l = hyp(x, z) || 1; x /= l; z /= l; v = a.n === 'step' ? (u < .45 ? Math.max(1.6, a.v * .7) : 5.2) : mix(3.4, 5, e); }
    p.vx = x * v; p.vz = z * v; if (a.n !== 'stop' && Math.abs(p.vx) > .5) p.face = Math.sign(p.vx);
  }
  punt(p) { const b = this.ball, d = this.teams[p.t].dir; this.kick(p, p.x + d, () => { const t = 1.5; b.vx = d * rnd(12, 16) / t; b.vz = (C + rnd(-5, 5) - b.z) / t; b.vy = this.turf.g * t / 2; this.emit('pass', { p, l: 9 }); }, .46); }
  slide(p, dx, dz) { if (p.cool > 0) return; const b = this.ball, ex = b.x + (b.o ? b.o.vx * .14 : b.vx * .1) - p.x, ez = b.z + (b.o ? b.o.vz * .14 : b.vz * .1) - p.z, l = hyp(ex, ez), m = hyp(dx, dz); let x = m > .2 ? dx / m : p.face, z = m > .2 ? dz / m : 0; if (l < 2.1 && (m < .2 || (x * ex + z * ez) / l > .2)) { x = ex / l; z = ez / l; } p.act = { k: 'slide', t: 0, d: .66, x, z }; p.face = Math.abs(x) > .12 ? Math.sign(x) : p.face; p.cool = .95; this.emit('slide', { p }); }
  /* a slide: ball first and from the front or the side is clean; from behind, or legs without the ball, is a foul */
  slideHit(p) {
    const b = this.ball, o = b.o, a = p.act, me = p === this.ctrl && this.user >= 0, db = hyp(b.x - p.x, b.z - p.z); if (o && (o.t === p.t || o.i === 0)) return;
    if (db > .62 || b.y > .6) { const [v, m] = this.near(this.teams[1 - p.t].ps.filter(q => q.i && !this.busy(q)), p.x, p.z); if (v && m < .36 && a.t > .08 && hyp(p.vx, p.vz) > 2.4) { a.hit = true; this.foul(p, v, false); } return; }
    a.hit = true;
    if (o) {
      const back = (p.x - o.x) * o.vx + (p.z - o.z) * o.vz < -.35 * (hyp(o.vx, o.vz) || 1) * .5 && hyp(o.vx, o.vz) > 1, w = (me ? .92 : this.teams[p.t].lv.win) * p.tr.w; if (back && Math.random() < (me && this.level === 0 ? .4 : .75)) return this.foul(p, o, true); if (Math.random() > w) { if (Math.random() < .4) return this.foul(p, o, false); this.emit('miss', { p }); return; }
      o.act = { k: 'trip', t: 0, d: .75 }; o.cool = 1; if (o === this.ctrl) this.charge = -1; this.teams[p.t].st.tackles++; this.ink(p.t, .14); this.emit('tackle', { p, o });
    }
    b.o = null; b.recv = null; b.shot = null; b.land = null; b.last = p.t; b.by = p; b.vx = a.x * 3.4 + rnd(-.6, .6); b.vz = a.z * 3.4 + rnd(-.6, .6); b.vy = 1.2; p.act.d = .52; p.cool = .1; this.manual = 0;
  }
  foul(p, o, hard) {
    const T = this.teams[p.t], b = this.ball, pen = Math.abs(o.x + T.dir * L) < BOX && o.z > BOX && o.z < D - BOX; o.act = { k: 'trip', t: 0, d: 1.1 }; o.cool = 1; p.cool = 1; p.fouls++; T.st.fouls++; let card = null;
    if ((hard && p.fouls > 1) || p.fouls > 2) { if (p.yc && T.ps.some(q => q.off)) { /* a side never drops below four */ } else { p.yc++; T.st.cards++; card = p.yc > 1 ? 'red' : 'yellow'; } }
    if (card === 'red') { p.off = true; p.act = { k: 'off', t: 0, d: 1e9 }; T.chase = T.help = T.help2 = null; }
    b.o = null; b.recv = null; b.shot = null; b.vx *= .2; b.vz *= .2; this.charge = -1; this.phase = 'dead'; this.pt = 0; this.next = [pen ? 'penalty' : 'freekick', o.t, pen ? -T.dir * (L - SPOT) : clamp(o.x, -L + .6, L - .6), pen ? C : clamp(o.z, .5, D - .5)]; this.emit('whistle', { n: 1 }); this.emit('foul', { p, o, pen, card });
  }

  /* ---------------------------------------------------------------- AI */
  aiFree(p, dt) {
    const T = this.teams[p.t], b = this.ball, opp = b.o && b.o.t !== p.t ? b.o : null; if (this.phase === 'restart' || this.phase === 'dead') { this.go(p, p.hx ?? p.x, p.hz ?? p.z, .25); return; }
    if (b.recv === p) { const q = this.meet(p); this.go(p, q.x, q.z, .05); this.sprint(p, dt); return; } const mate = this.user === p.t;
    if ((p === T.chase || p === T.help || p === T.help2) && !(b.o && b.o.t === p.t)) {
      const q = this.meet(p); if (opp && opp.i === 0) { this.go(p, p.hx, p.hz, .3); return; } if (opp && this.time - b.since < T.lv.gap) { const a = Math.atan2(C - q.z, -T.dir * L - q.x); this.go(p, q.x + Math.cos(a) * 1.9, q.z + Math.sin(a) * 1.9, .2); return; }
      if (opp) { const g = -T.dir * L, a = Math.atan2(C - q.z, g - q.x), d = this.go(p, q.x + Math.cos(a) * .3, q.z + Math.sin(a) * .3, .05); p.wv *= mix(.86, 1, T.lv.press); if (d > 1.4 && Math.random() < T.lv.press) this.sprint(p, dt); this.press(p, dt); if (d < 1.15 && d > .4 && Math.random() < T.lv.tackle * dt) this.slide(p, 0, 0); } else { this.go(p, q.x, q.z, .02); this.sprint(p, dt); } return;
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
    if (p.z < .8) az = Math.max(az, .35); if (p.z > D - .8) az = Math.min(az, -.35); p.wx = ax; p.wz = az; const m = hyp(p.wx, p.wz) || 1; p.wx /= m; p.wz /= m; if (op > 1.2 || p.stam > .6) this.sprint(p, dt * .8); if (p.act) return; if (op < 1.2 && T.lv.trick && Math.random() < T.lv.trick * dt && dg > 2) { const s = Math.random() < .5 ? 1 : -1; if (this.trick(p, -p.wz * s, p.wx * s)) return; }
    if ((p.think -= dt * (op < 1.15 ? 1 + T.lv.press : 1)) > 0) return; p.think = T.lv.think * rnd(.7, 1.3); const open = this.lane(p.x, p.z, gx, C, p.t);
    if (p.i && this.wide(p) && Math.abs(C - p.z) > 2.8 && Math.random() < .5 && T.ps.some(m => m !== p && m.i && !this.busy(m) && hyp(m.x - d * (L - 1.8), m.z - C) < 3.4)) return this.cross(p);
    if (stuck && dg < 6.5 && Math.abs(gx - p.x) > .7) return this.shoot(p, clamp(.3 + dg * .05, 0, .8), Math.sign(C - O[0].z) || 1);
    if (dg < 8.5 && Math.abs(gx - p.x) > .7) { let w = (dg < 3.6 ? .85 : dg < 5.8 ? .42 : .1) * (.4 + open * .8) * T.lv.shoot; if (T.ink >= 1 && dg < 8) w = .8; if (Math.random() < w) return this.shoot(p, T.ink >= 1 ? .85 : clamp(rnd(.25, .5) + dg * .04, 0, .88), Math.random() < .6 ? Math.sign(C - O[0].z) || 1 : 0); }
    let bs = -1; for (const q of T.ps) { if (q === p || !q.i || this.busy(q)) continue; const [, o] = this.near(O, q.x, q.z), s = (q.x - p.x) * d * .12 + Math.min(o, 2.6) * .3 + this.lane(p.x, p.z, q.x, q.z, p.t) * .6 - (op > 1.5 ? .95 : op > .9 ? .45 : -.1) - .75; if (s > bs) bs = s; } if (stuck || (bs > 0 && Math.random() < .35 + bs)) { p.still = 0; const up = T.ps.slice(1).some(q => q !== p && (q.x - p.x) * d > 1.5 && (gx - q.x) * d > 4 && this.near(O, q.x + d * 3, q.z)[1] > 1.8); up && Math.random() < .3 ? this.through(p, 0, 0) : this.pass(p, 0, 0); }
  }
  gkBall(p, dt) { const T = this.teams[p.t]; p.face = T.dir; p.hold = (p.hold || 0) + dt; if (p.act || p.hold < .9) return; const f = T.ps.slice(1).some(m => this.lane(p.x, p.z, m.x, m.z, p.t) > .8 && this.near(this.teams[1 - p.t].ps, m.x, m.z)[1] > 1.1); f || p.hold > 2.2 ? (f ? this.pass(p, 0, 0) : this.punt(p)) : 0; }
  keeper(p, dt) {
    const T = this.teams[p.t], b = this.ball, d = T.dir, gx = -d * L, s = b.shot, lv = T.lv; if (p.act) return; if (this.phase === 'restart' && this.rs.kind === 'penalty' && this.rs.t !== p.t) { this.go(p, gx + d * .15, C + Math.sin(this.time * 3) * .35, .03); p.wv *= .4; p.face = d; return; }
    if (s && s.pen && s.t !== p.t) { const g = p.guess || 0; p.act = { k: g ? 'dive' : 'jump', t: 0, d: 1, vz: g * 3.2, h: .22, s: g || 1 }; p.face = d; this.emit('dive', { p }); return; } if (b.recv === p && this.phase === 'play') { const q = this.meet(p); this.go(p, clamp(q.x, Math.min(gx, gx + d * 6), Math.max(gx, gx + d * 6)), q.z, .03); return; }   // a pass back to him
    if (s && s.t !== p.t && b.vx * -d > 1 && this.phase === 'play') {
      s.seen += dt; const t = (p.x - b.x) / b.vx; if (t > 0) { const z = b.z + b.vz * t + .5 * (b.spin || 0) * t * t * Math.min(1, lv.gkS * .8), y = b.y + b.vy * t - .5 * this.turf.g * t * t; if (z > G0 - .7 && z < G1 + .7) { const dz = z - p.z; if (s.seen > lv.gkD * (s.sup ? 1.5 : 1) + .1 * (s.cu || 0)) { if (Math.abs(dz) > .42 || y > 1) { if (t < .52) { const v = clamp(Math.abs(dz) / Math.max(t, .1), 1.2, lv.gkV); p.act = { k: Math.abs(dz) > .38 ? 'dive' : 'jump', t: 0, d: .95, vz: Math.sign(dz) * v, h: clamp(y - .55, .05, .6), s: Math.sign(dz) || 1 }; p.face = d; this.emit('dive', { p }); return; } } this.go(p, p.x, z, .06); p.wv = 3; return; } } } }
    const foe = b.o && b.o.t !== p.t ? b.o : null; if (foe && this.phase === 'play' && p.cool <= 0 && !this.busy(foe) && hyp(b.x - p.x, b.z - p.z) < .62) { p.cool = .9; if (Math.random() < lv.smo) { foe.cool = .7; foe.vx *= .3; foe.vz *= .3; if (foe === this.ctrl) this.charge = -1; this.gain(p); p.act = { k: 'catch', t: 0, d: .45 }; this.emit('catch', { p }); return; } }
    if (foe && p.t === this.user && this.in.vh && p !== this.ctrl && hyp(b.x - gx, b.z - C) < 8) { this.go(p, b.x + foe.vx * .1, b.z + foe.vz * .1, .02); p.wv *= 1.2; return; }
    const bd = hyp(b.x - gx, b.z - C), loose = !b.o && !b.recv && this.phase === 'play' && hyp(b.x - p.x, b.z - p.z) < 1.9 && Math.abs(b.x - gx) < 2.8 && hyp(b.vx, b.vz) < 6; if (loose) { this.go(p, b.x, b.z, .02); p.wv *= 1.2; return; }
    const out = .4 + clamp((6 - bd) * .22, 0, .85) * (b.o && b.o.t !== p.t ? 1 : .3); this.go(p, gx + d * out, clamp(C + (b.z - C) * clamp(1.5 / Math.max(1, bd * .5), .2, .52), G0 + .45, G1 - .45), .07); p.wv *= .82; if (hyp(p.wx, p.wz) < .5) p.face = d;
  }
  diveMove(p, dt) { const a = p.act; p.y = Math.max(0, a.h * Math.sin(Math.min(1, a.t / .62) * Math.PI)); if (a.t < .5) { p.vz = a.vz; p.vx = 0; } }

  /* ---------------------------------------------------------------- ball */
  bodies() { const a = this.all; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { const p = a[i], q = a[j]; if (p.off || q.off || this.so) continue; const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz * 1.25), m = .55; if (d < m && d > 0 && !(p.act && p.act.k === 'slide') && !(q.act && q.act.k === 'slide')) { const k = (m - d) / d / 2, w = p.i === 0 ? 0 : q.i === 0 ? 2 : 1; p.x -= dx * k * w; p.z -= dz * k * w; q.x += dx * k * (2 - w); q.z += dz * k * (2 - w); } } }
  roll(dt) {
    const b = this.ball, o = b.o; if (this.phase === 'restart') return;
    if (o) {
      const v = hyp(o.vx, o.vz), held = o.i === 0 && !(o.act && o.act.k === 'kick') && !o.feet; if (o.act && o.act.k === 'throw') { b.x = o.x; b.z = o.z; b.y = 1.32; b.vx = b.vz = b.vy = 0; return; } let ux = o.face, uz = 0; if (v > .6) { ux = o.vx / v; uz = o.vz / v; } const k = held ? .17 : .31 + (v > .6 ? .11 * Math.abs(Math.sin(o.ph * Math.PI * 2)) : 0), tx = o.x + (held ? o.face * .17 : ux * k + o.face * .08), tz = o.z + (held ? -.02 : uz * k * .75 - .03), f = 1 - Math.exp(-dt * 20), px = b.x;
      b.x += (tx - b.x) * f; b.z += (tz - b.z) * f; b.y += ((held ? .47 : R) - b.y) * f; b.vx = o.vx; b.vz = o.vz; b.vy = 0; b.a += (b.x - px) / R; return;
    }
    if (b.shot && b.shot.sup) b.z += Math.sin((this.time - b.shot.at) * 9) * 1.1 * dt * Math.min(1, (this.time - b.shot.at) * 3);
    if (b.shot && b.spin) b.vz += b.spin * dt; b.vy -= this.turf.g * dt; const x0 = b.x; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += (b.x - x0) / R * (b.y > .3 ? .6 : 1);
    if (b.y < R) { b.y = R; if (b.vy < -1.1) { this.emit('bounce', { v: -b.vy }); b.vy *= -this.turf.up; b.vx *= this.turf.on; b.vz *= this.turf.on; } else { b.vy = 0; const v = hyp(b.vx, b.vz), n = Math.max(0, v - (b.net ? 9 : this.turf.roll) * dt); if (v > 0) { b.vx *= n / v; b.vz *= n / v; } if (this.turf.sway && !b.net && v > .25) b.vz += this.sway * dt; } }
    if (b.net) { const s = Math.sign(b.x), m = L + 1.04 - b.y * .36; if (Math.abs(b.x) > m) { b.x = s * m; b.vx *= -.12; b.vz *= .4; } if (Math.abs(b.x) < L + .15) { b.x = s * (L + .15); b.vx = 0; } if (b.z < G0 + .12 || b.z > G1 - .12) { b.z = clamp(b.z, G0 + .12, G1 - .12); b.vz *= -.2; } if (b.y > GH - .15) { b.y = GH - .15; b.vy = Math.min(0, b.vy); } }
    else {   // the boards round the pitch
      if (b.z > D + 1.05) { b.z = D + 1.05; b.vz *= -.4; } if (b.z < -1.1) { b.z = -1.1; b.vz *= -.3; } if (Math.abs(b.x) > L + 1.7) { b.x = Math.sign(b.x) * (L + 1.7); b.vx *= -.35; } }
    if (b.recv && (this.time > b.rt || (hyp(b.vx, b.vz) < 1 && b.y < .2 && hyp(b.x - b.recv.x, b.z - b.recv.z) > 1.4))) b.recv = null; if (b.shot && (this.time - b.shot.at > 1.8 || hyp(b.vx, b.vz) < 2.5)) b.shot = null;
  }
  touch() {
    const b = this.ball; if (b.o) return; const v = hyp(b.vx, b.vz); let best = null, m = 1e9;
    for (const p of this.all) {
      if (p.off || (this.so && p !== this.so.gk)) continue; const T = this.teams[p.t], a = p.act, dx = b.x - p.x, dz = b.z - p.z, d = hyp(dx, dz);
      if (p.i === 0 && b.shot && b.shot.t !== p.t && !p.beat && (Math.abs(dx) < .3 || d < .5)) {   // the keeper meets the shot
        const dive = a && (a.k === 'dive' || a.k === 'jump'), reach = (dive ? 1.12 : .6), top = dive ? 1.42 : 1.12; if (Math.abs(dz) < reach && b.y < top) { const s = b.shot, q = s.sup ? .24 : clamp(1.42 - (v - 9) * .043 - Math.abs(dz) * .28 + (s.dist > 5 ? .12 : 0), .18, .97) * T.lv.gkS; p.beat = this.time + .6; if (Math.random() < q) return this.save(p, v); b.vx *= .9; } } if (p.beat && p.beat < this.time) p.beat = 0;
      if (p.cool > 0 || (a && a.k !== 'kick') || b.y > (p.i ? 1.05 : 1.35)) continue; const r = p === b.recv ? .56 : p.i ? (b.recv && b.recv.t !== p.t ? .34 : .43) : .6; if (d > r) continue;
      if (b.shot && v > 7) { if (p.t === b.shot.t || p.i === 0) continue; if (b.shot.sup) { p.act = { k: 'trip', t: 0, d: .9 }; p.cool = 1; this.emit('knock', { p }); continue; } if (d < .34 && Math.random() < .55) { b.vx *= -.25; b.vz = b.vz * .4 + rnd(-2.5, 2.5); b.vy = rnd(1, 3.4); b.shot = null; b.last = p.t; p.cool = .3; this.emit('block', { p }); return; } p.cool = .25; continue; }
      if (d < m) { m = d; best = p; }
    }
    if (best) this.gain(best);
  }
  gain(p) { const b = this.ball, T = this.teams[p.t]; p.feet = p.i === 0 && !!b.by && b.by.t === p.t && b.by !== p;   // a team-mate's pass back is played with the feet
    if (b.recv && b.recv.t === p.t && b.by && b.by.t === p.t && b.by !== p) { T.st.ok++; this.ink(p.t, .07); } b.o = p; b.since = this.time; b.recv = null; b.shot = null; b.land = null; b.spin = 0; b.last = p.t; p.hold = 0; p.think = T.lv.think * rnd(.5, 1); if (p.t === this.user) { this.ctrl = p; if (this.in.b && this.charge < 0 && p.i) this.charge = TAP; } this.emit('gain', { p }); }
  save(p, v) {
    const b = this.ball, T = this.teams[p.t], s = b.shot; T.st.saves++; this.teams[s.t].st.on++; this.ink(p.t, .12); b.last = p.t; b.shot = null;
    if (v < 13.2 && Math.random() < .62) { b.o = p; p.feet = false; p.hold = 0; if (!p.act) p.act = { k: 'catch', t: 0, d: .45 }; b.vx = b.vy = b.vz = 0; if (p.t === this.user) this.ctrl = p; this.emit('catch', { p }); }
    else { b.vx = T.dir * rnd(1.4, 3.4); b.vz = (Math.sign(b.z - C) || 1) * rnd(2.4, 5); b.vy = rnd(1.5, 3.6); p.cool = .5; this.emit('save', { p }); }
  }
  bounds() {
    const b = this.ball, s = Math.sign(b.x), ax = Math.abs(b.x); if (b.o) { if ((b.z < -.05 || b.z > D + .05) && !this.so) this.dead('throw', 1 - b.o.t, clamp(b.x, -L + .3, L - .3), b.z < C ? 0 : D); return; }
    if (ax > L - .13 && ax < L + .13 && b.vx * s > 0) {   // woodwork
      for (const g of [G0, G1]) { const d = b.z - g; if (Math.abs(d) < R + .05 && b.y < GH + .06) { b.vx *= -.55; b.vz = Math.sign(d || 1) * (Math.abs(b.vz) * .5 + 1.6); b.x = s * (L - .14); b.shot = null; this.emit('post', {}); return; } }
      if (b.z > G0 && b.z < G1 && Math.abs(b.y - GH) < R + .05) { b.vx *= -.5; b.vy = b.y > GH ? 3 : -1; b.x = s * (L - .14); b.shot = null; this.emit('post', {}); return; }
    }
    if (ax > L + R) {
      if (this.so) { const ok = b.z > G0 && b.z < G1 && b.y < GH; b.net = ok; return this.soEnd(ok); }
      const def = this.teams[0].dir === -s ? 0 : 1;
      if (b.z > G0 && b.z < G1 && b.y < GH) { const t = 1 - def, k = b.by || this.teams[t].ps[4], own = k.t !== t; b.net = true; this.teams[t].score++; if (b.shot) this.teams[t].st.on++; if (!own) k.goals++; this.scored = t; this.scorer = own ? this.near(this.teams[t].ps.slice(1), b.x, b.z)[0] : k; this.goals.push({ t, p: k, own, m: this.clock, per: this.period }); this.phase = 'goal'; this.pt = 0; this.charge = -1; b.recv = null; this.emit('goal', { t, p: this.scorer, own, sup: !!b.shot && b.shot.sup, v: hyp(b.vx, b.vz) }); return; }
      const z = b.z < C ? .12 : D - .12; b.last === def ? this.dead('corner', 1 - def, s * (L - .1), z) : this.dead('goalkick', def, s * (L - 1.1), C); return;
    }
    if (b.z < -R || b.z > D + R) this.so ? this.soEnd(false) : this.dead('throw', 1 - b.last, clamp(b.x, -L + .3, L - .3), b.z < C ? 0 : D);
  }
}

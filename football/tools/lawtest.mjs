// whole matches with a human-like beginner at the controls: he sees the match a third of a second late, steers roughly,
// presses late and sometimes the wrong thing. node lawtest.mjs [matches] [levels] [turf] [who: slow|good|ai]
import { Sim, P, LEVELS, MATES } from '../js/sim.js';
// trial settings: T=.3 puts level 0 a third of the way towards level 1
if (process.env.T) { const t = +process.env.T, m = (a, b) => Object.fromEntries(Object.keys(a).map(k => [k, a[k] + (b[k] - a[k]) * t])); const l = m(LEVELS[0], LEVELS[1]), q = m(MATES[0], MATES[1]); LEVELS[0] = l; MATES[0] = q; }
const N = +process.argv[2] || 10, LV = (process.argv[3] || '0,1,2').split(',').map(Number), turf = process.argv[4] || 'grass', who = process.argv[5] || 'slow'; let bad = 0;
const DELAY = who === 'good' ? 10 : 20, WOB = who === 'good' ? .25 : .6, H = 1 / 60;
for (const lv of LV) {
  const S = { w: 0, d: 0, l: 0, g0: 0, g1: 0, so: 0, sow: 0, foul0: 0, foul1: 0, pen0: 0, pen1: 0, y: 0, r: 0, free: 0, throw: 0, corner: 0, goalkick: 0, shots0: 0, shots1: 0, len: 0, stuck: 0, poss: 0, penGoals: 0, stolen: 0, slides1: 0 };
  for (let n = 0; n < N; n++) {
    const s = new Sim({ user: who === 'ai' ? -1 : 0, level: lv, half: 90, turf }); s.start(); let k = 0, still = 0, lx = 0, lz = 0, go = 0, past = [], hold = 0, wob = 0, plan = 0, lastPen = 0;
    while (s.phase !== 'end' && k++ < 60 * 900) {
      const b = s.ball, i = s.in, me = s.ctrl;
      if (who !== 'ai') {
        past.push({ b: { x: b.x, z: b.z, t: b.o ? b.o.t : -1, mine: b.o === me }, me: me && { x: me.x, z: me.z }, ph: s.phase, rs: s.rs && { t: s.rs.t, kind: s.rs.kind }, d: s.teams[0].dir, foe: s.teams[1].ps.filter(p => !p.off && p.i).map(p => [p.x, p.z]) }); if (past.length > DELAY) past.shift(); const q = past[0]; wob += (Math.random() - .5) * WOB * .5; wob *= .97;
        i.a = i.b = i.c = i.bu = i.bd = false; const h0 = hold; i.sprint = who === 'good'; if (hold > 0) { hold -= H; i.b = hold > 0; if (hold <= 0) i.bu = true; }
        if (q.me && k % 6 === 0) {
          const gx = q.d * P.L; let tx, tz; if (q.b.mine || (q.b.t === 0)) { tx = gx - q.me.x; tz = P.D / 2 - q.me.z; const f = q.foe.map(e => [e[0] - q.me.x, e[1] - q.me.z]).sort((a, c) => Math.hypot(...a) - Math.hypot(...c))[0]; if (f && Math.hypot(...f) < 1.6 && f[0] * q.d > -.2) { tz += f[1] > 0 ? -5 : 5; } } else { tx = q.b.x - q.me.x; tz = q.b.z - q.me.z; }
          const a = Math.atan2(tz, tx) + wob, m = Math.hypot(tx, tz) > .3 ? 1 : 0; i.x = Math.cos(a) * m; i.z = Math.sin(a) * m;
          if (q.b.mine && q.ph === 'play' && hold <= 0) { const far = Math.abs(gx - q.me.x), near = q.foe.some(e => Math.hypot(e[0] - q.me.x, e[1] - q.me.z) < 1.2); if (far < (who === 'good' ? 6.5 : 7.5) && Math.random() < .25) hold = .1 + Math.random() * .5; else if (near && Math.random() < (who === 'good' ? .2 : .1)) i.a = true; else if (Math.random() < .02) i.c = true; }
          else if (!q.b.mine && q.b.t === 1 && who !== 'good' && Math.random() < .012) { hold = .05; }   // slides at the wrong time now and then
          if (q.ph === 'restart' && q.rs && q.rs.t === 0 && Math.random() < .1) i.a = true;
        } if (h0 <= 0 && hold > 0) { i.bd = true; i.b = true; }
      }
      s.step(H); if (b.o && b.o.t === 0) S.poss++; else if (b.o) S.stolen++;
      for (const e of s.ev) {
        if (e.k === 'half' || e.k === 'shootout') { go = 1; if (e.k === 'shootout') S.so++; } if (e.k === 'foul') { S['foul' + e.p.t]++; if (e.card) S[e.card[0]]++; if (e.pen) S['pen' + e.o.t]++; } if (e.k === 'restart') S[e.kind === 'freekick' ? 'free' : e.kind]++; if (e.k === 'slide' && e.p.t) S.slides1++; if (e.k === 'so' && e.ok) S.penGoals++;
      } if (process.env.WHY) { for (const e of s.ev) { if (e.k === 'pass' || e.k === 'through' || e.k === 'shot') s.lastA = e.k + (e.p.t); if (e.k === 'tackle') s.lastA = 'tackle' + e.p.t; if (e.k === 'foul') s.lastA = 'foul' + e.p.t; if (e.k === 'gain') { if (e.p.t !== s.ownT) { const k = (e.p.t ? 'lost ' : 'won ') + s.lastA + ' ' + (e.p.i ? 'field' : 'keeper'); (S.why ||= {})[k] = (S.why[k] || 0) + 1; s.ownT = e.p.t; } if (e.p.t === 0) { s.t0 = s.time; s.x0 = e.p.x; } } } if (b.o === me && me && s.phase === 'play') { S.run = (S.run || 0) + 1; const g = Math.abs(s.teams[0].dir * P.L - me.x); if (g < 7.5) S.inRange = (S.inRange || 0) + 1; } } s.ev.length = 0; if (go) { go = 0; s.nextHalf(); } if (s.phase === 'goal' && s.pt > 1.2) s.afterGoal();
      for (const p of [...s.all, b]) if (!isFinite(p.x + p.z + p.y + p.vx + p.vz)) { console.log('NaN', lv, s.phase); bad++; k = 1e9; break; }
      if (Math.abs(b.x) > P.L + 6 || b.z < -5 || b.z > P.D + 5) { console.log('ball lost', b.x, b.z, s.phase); bad++; break; }
      if (Math.hypot(b.x - lx, b.z - lz) < .02) { if (++still === 60 * 13) { S.stuck++; bad++; console.log('stuck', lv, s.phase, s.rs && s.rs.kind, !!s.so, b.o && [b.o.t, b.o.i, b.o.act && b.o.act.k], b.x.toFixed(1), b.z.toFixed(1)); } } else still = 0; lx = b.x; lz = b.z;
    }
    if (s.phase !== 'end') { console.log('never ended', lv, s.phase, s.clock, s.so); bad++; continue; } S.len += k / 60; const [A, B] = s.teams; S.g0 += A.score; S.g1 += B.score; S.shots0 += A.st.shots; S.shots1 += B.st.shots; if (A.score === B.score) { S.d++; if (s.winner === 0) S.sow++; } else if (A.score > B.score) S.w++; else S.l++; if (s.winner !== 0 && s.winner !== 1) { console.log('no winner', s.winner); bad++; }
  }
  const f = v => +(v / N).toFixed(1); console.log(`[${lv}] won ${S.w} drawn ${S.d} (shoot-outs won ${S.sow}) lost ${S.l} | goals ${f(S.g0)}-${f(S.g1)} shots ${f(S.shots0)}-${f(S.shots1)} ball ${Math.round(S.poss / (S.poss + S.stolen) * 100)}% | fouls ${f(S.foul0)}-${f(S.foul1)} penalties ${f(S.pen0)}-${f(S.pen1)} yellow ${f(S.y)} red ${f(S.r)} | free ${f(S.free)} throws ${f(S.throw)} corners ${f(S.corner)} goalkicks ${f(S.goalkick)} slides1 ${f(S.slides1)} | ${Math.round(S.len / N)} s`); if (S.why) console.log(Object.entries(S.why).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + f(v)).join(', '), '| seconds on the ball', f(S.run / 60), 'near goal', f(S.inRange / 60));
}
if (process.env.WHY) console.log('.');
console.log(bad ? 'PROBLEMS ' + bad : 'all fine'); process.exit(bad ? 1 : 0);

/* Plays whole matches without graphics and prints the averages: node football/tools/simtest.mjs [matches] [level] */
import { Sim, F } from '../js/sim.js';
import { TEAMS } from '../js/teams.js';
const N = +process.argv[2] || 40, level = +(process.argv[3] ?? 1), sum = {}, add = (k, v) => sum[k] = (sum[k] || 0) + v; let bad = 0;
for (let i = 0; i < N; i++) {
  const s = new Sim({ home: TEAMS[i % 8], away: TEAMS[(i + 3) % 8], user: -1, level, half: 100 }); s.start(); let n = 0, still = 0, lx = 0, lz = 0, maxStill = 0;
  while (s.phase !== 'end' && n++ < 60 * 400) {
    s.step(1 / 60);
    if (s.phase === 'goal' && s.pt > 2) s.afterGoal(); if (s.phase === 'wait') s.nextPeriod();
    for (const e of s.ev) add('ev:' + e.k, 1); s.ev.length = 0;
    const b = s.ball; if (Math.hypot(b.x - lx, b.z - lz) < .02) still += 1 / 60; else still = 0; maxStill = Math.max(maxStill, still); lx = b.x; lz = b.z;
    if (![b.x, b.y, b.z, ...s.all.flatMap(p => [p.x, p.y, p.z, p.h])].every(Number.isFinite)) { console.log('NaN', s.phase, n); bad++; break; }
    if (Math.abs(b.x) > F.HL + 40 || b.y > 30) { console.log('ball lost', b); bad++; break; }
  }
  if (s.phase !== 'end') { bad++; console.log('did not finish', s.phase, s.rs); }
  if (maxStill > 6) { bad++; console.log('stuck ball', maxStill.toFixed(1)); }
  const [a, b] = s.teams; add('goals', a.score + b.score); for (const T of s.teams) for (const k in T.st) add(k, T.st[k]); add('zero', a.score + b.score === 0 ? 1 : 0); add('draw', a.score === b.score ? 1 : 0);
}
const keys = ['goals', 'zero', 'draw', 'shots', 'on', 'saves', 'supers', 'pass', 'passOk', 'tackles', 'fouls', 'corners', 'ev:out', 'ev:block', 'ev:smother', 'ev:post', 'ev:bike', 'ev:slide', 'ev:foul', 'poss'];
console.log('level', level, keys.map(k => k.replace('ev:', '') + ' ' + ((sum[k] || 0) / N).toFixed(1)).join(' | '), '| problems', bad); process.exit(bad ? 1 : 0);

// penalty shoot-outs only: do they always end, how long do they take, how often does each side score?
import { Sim } from '../js/sim.js';
let bad = 0; for (let level = 0; level < 3; level++) for (const who of ['person', 'idle', 'computer']) {
  const n = 90, k = [0, 0], g = [0, 0], T = []; let w = 0; for (let j = 0; j < n; j++) {
    const s = new Sim({ user: who === 'computer' ? -1 : 0, level, half: 1, turf: ['grass', 'harbour', 'clouds', 'roof'][j % 4] }); s.start(); s.startSO(); let c = 0, dir = 0, wait = 0; while (s.phase !== 'end' && c++ < 60 * 400) {
      if (who === 'person') { const i = s.in; if (s.phase === 'restart' && s.rs.ready && s.pt < .4) { dir = Math.random() < .5 ? 1 : -1; } i.x = 0; i.z = s.phase === 'dead' ? 0 : dir; i.bu = i.bd = false; if (s.phase === 'restart' && s.rs.t === 0 && s.pt > 1) i.bu = true; }
      s.step(1 / 60); for (const e of s.ev) if (e.k === 'so') { k[e.t]++; if (e.ok) g[e.t]++; } s.ev.length = 0; }
    if (s.phase !== 'end' || (s.winner !== 0 && s.winner !== 1)) { bad++; console.log('no end', level, who, s.phase, s.so.res); } const r = s.so.res.map(q => q.filter(Boolean).length); if (r[0] === r[1] || (r[0] > r[1] ? 0 : 1) !== s.winner) { bad++; console.log('wrong winner', r, s.winner); } if (s.winner === 0) w++; T.push(c / 60); }
  T.sort((a, b) => a - b); console.log(`[${level}] ${who}: mine in ${Math.round(g[0] / k[0] * 100)}%, theirs in ${Math.round(g[1] / k[1] * 100)}%, won ${Math.round(w / n * 100)}%, middle ${Math.round(T[n >> 1])} s, longest ${Math.round(T[n - 1])} s`);
} console.log(bad ? 'PROBLEMS ' + bad : 'all fine'); process.exit(bad ? 1 : 0);

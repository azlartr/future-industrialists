// plays matches with nobody, or somebody careless, at the controls and looks for a number that is none, and for matches that never end
import { Sim } from '../js/sim.js';
let bad = 0, so = 0, N = +process.argv[2] || 24;
for (let g = 0; g < N; g++) {
  const s = new Sim({ user: 0, level: g % 3, half: 12, turf: ['grass', 'harbour', 'clouds', 'roof'][g % 4] }); s.start(); let n = 0, goal = 0;
  while (s.phase !== 'end' && n++ < 60 * 600) {
    if (g % 2 && n % 400 < 40) { s.in.x = Math.sin(n); s.in.z = Math.cos(n * 1.7); if (n % 40 === 5) s.in.b = s.in.bd = true; if (n % 40 === 25) { s.in.b = false; s.in.bu = true; } if (n % 97 === 0) s.in.a = true; if (n % 83 === 0) s.in.f = true; } else { s.in.x = s.in.z = 0; }
    s.step(1 / 60); for (const e of s.ev) if (e.k === 'half' || e.k === 'shootout') { if (s.period === 2 || e.k === 'shootout') so++; s.nextHalf(); } s.ev.length = 0;
    if (s.phase === 'goal' && ++goal > 250) { goal = 0; s.afterGoal(); } if (s.period === 2 && !s.so) { s.teams[0].score = s.teams[1].score = 2; }
    const v = [s.ball.x, s.ball.y, s.ball.z, s.ball.vx, s.ball.vy, s.ball.vz, ...s.all.flatMap(p => [p.x, p.z, p.y, p.vx, p.vz, p.ph])]; if (v.some(q => !Number.isFinite(q))) { bad++; console.log('no number', g, n, s.phase, !!s.so); break; }
  }
  if (s.phase !== 'end') { bad++; console.log('no end', g, s.phase, n); }
}
console.log(bad ? 'FAIL ' + bad : 'all fine', 'matches', N, 'shoot-outs', so);

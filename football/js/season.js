/* League and cup: who meets whom, what the other teams play meanwhile, the table and the scorers. No screen in here, so it can be tested alone.
   A game is { a, b, sa, sb, ga, gb, p }: teams, goals, who scored them (index of the child), and the shoot-out if there was one. */
const pick = (w, r) => { let s = w.reduce((x, y) => x + y, 0) * r(); for (let i = 0; i < w.length; i++) if ((s -= w[i]) < 0) return i; return w.length - 1; };
const poisson = (l, r) => { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1; };
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const SHARE = [0, .13, .2, .3, .37], who = (n, r) => Array.from({ length: n }, () => pick(SHARE, r));
export const CUP = ['ربع النهائي', 'نصف النهائي', 'النهائي'];

/* near: teams that should come first among the opponents; ground: the stadium of each team */
export function start(kind, me, teams, near = [], r = Math.random) {
  const s = { v: 1, kind, me, round: 0, over: false, str: Array.from({ length: teams }, () => +(.78 + r() * .44).toFixed(2)), rounds: [] }, rest = shuffle([...Array(teams).keys()].filter(t => t !== me), r).sort((x, y) => near.includes(y) - near.includes(x));
  if (kind === 'cup') { const side = r() < .5; const line = [me, ...rest]; s.rounds = [[0, 1, 2, 3].map(i => i ? [line[i * 2], line[i * 2 + 1]] : side ? [line[0], line[1]] : [line[1], line[0]]).map(([a, b]) => ({ a, b }))]; return s; }
  /* everybody against everybody once: the first stays, the others go round the table */
  const ring = [...rest]; if (teams % 2) ring.push(-1); const n = ring.length, all = [];
  for (let d = 0; d < n; d++) { const g = [[me, ring[d]]]; for (let i = 1; i <= (n - 1) / 2; i++) g.push([ring[(d + i) % n], ring[(d - i + n) % n]]); all.push(g.filter(([a, b]) => a >= 0 && b >= 0).map(([a, b], i) => (d + i) % 2 ? { a: b, b: a } : { a, b })); }
  s.rounds = all; return s;
}
export const mine = s => s.over ? null : s.rounds[s.round]?.find(g => g.a === s.me || g.b === s.me) || null;
export const winner = g => g.sa === undefined ? -1 : g.sa !== g.sb ? (g.sa > g.sb ? g.a : g.b) : g.p ? (g.p[0] > g.p[1] ? g.a : g.b) : -1;
function dream(s, g, r) {
  const q = s.str[g.a] / s.str[g.b]; g.sa = Math.min(6, poisson(2.1 * q ** 1.2, r)); g.sb = Math.min(6, poisson(2 / q ** 1.2, r)); g.ga = who(g.sa, r); g.gb = who(g.sb, r);
  if (s.kind === 'cup' && g.sa === g.sb) { const w = r() < .5 * q ? 1 : 0, l = 1 + Math.floor(r() * 2); g.p = w ? [l + 1, l] : [l, l + 1]; }
}
/* the person's own match is over: mine/theirs goals, who scored, the shoot-out; the others play now, and the next round is drawn */
export function played(s, m, r = Math.random) {
  const g = mine(s); if (!g) return s; const h = g.a === s.me; Object.assign(g, h ? { sa: m.us, sb: m.them, ga: m.gus, gb: m.gthem } : { sa: m.them, sb: m.us, ga: m.gthem, gb: m.gus }); if (m.pens) g.p = h ? m.pens : [m.pens[1], m.pens[0]];
  for (const q of s.rounds[s.round]) if (q !== g) dream(s, q, r); next(s, r); return s;
}
function next(s, r) {
  if (s.kind === 'league') { if (++s.round >= s.rounds.length) { s.round = s.rounds.length - 1; s.over = true; s.best = table(s)[0].t; } return; }
  for (;;) { const w = s.rounds[s.round].map(winner); if (w.length === 1) { s.over = true; s.best = w[0]; return; } const n = []; for (let i = 0; i < w.length; i += 2) n.push(r() < .5 ? { a: w[i], b: w[i + 1] } : { a: w[i + 1], b: w[i] }); s.rounds.push(n); s.round++; if (w.includes(s.me)) return; for (const g of n) dream(s, g, r); }   // knocked out: the rest is played to the end
}
export function table(s) {
  const T = s.str.map((_, t) => ({ t, n: 0, w: 0, d: 0, l: 0, f: 0, g: 0, p: 0 })); for (const g of s.rounds.flat()) { if (g.sa === undefined) continue; for (const [t, x, y] of [[g.a, g.sa, g.sb], [g.b, g.sb, g.sa]]) { const q = T[t]; q.n++; q.f += x; q.g += y; if (x > y) { q.w++; q.p += 3; } else if (x === y) { q.d++; q.p++; } else q.l++; } }
  return T.sort((x, y) => y.p - x.p || (y.f - y.g) - (x.f - x.g) || y.f - x.f || x.t - y.t);
}
export function scorers(s, n = 6) { const o = {}; for (const g of s.rounds.flat()) if (g.sa !== undefined) for (const [t, l] of [[g.a, g.ga], [g.b, g.gb]]) for (const i of l) o[t + '.' + i] = (o[t + '.' + i] || 0) + 1; return Object.entries(o).map(([k, c]) => { const [t, i] = k.split('.').map(Number); return { t, i, c }; }).sort((x, y) => y.c - x.c || (y.t === s.me) - (x.t === s.me) || x.t - y.t).slice(0, n); }
/* what was stored may come from an older version or be broken: then there is no season */
export const good = (s, teams) => !!s && s.v === 1 && (s.kind === 'league' || s.kind === 'cup') && s.str?.length === teams && Array.isArray(s.rounds) && !!s.rounds[s.round] && s.me >= 0 && s.me < teams && (s.over || !!mine(s));

/* The director of the pictures between play: the teams come out, the scorer runs to the corner, the goal is shown again from
   close by, the winners jump. Every shot gives the camera (metres) and, where nobody is playing, the children as well (sim units). */
import { P, U } from './sim.js';
const L = P.L * U, D = P.D * U, C = D / 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, near = (a, b, dt, k) => a + (b - a) * (1 - Math.exp(-dt * k));
const kid = (t, i, x, z, o = {}) => ({ t, i, x: x / U, y: 0, z: z / U, face: t ? -1 : 1, stam: 1, f: 'idle', m: { a: null, vx: 0, vz: 0, ph: 0, up: false, held: false, gk: false, ...o.m }, want: o.want });
const REST = { x: 0, y: P.R, z: P.D / 2, a: 0, vx: 0, vz: 0, net: false, held: false, o: false };

/* the teams walk out side by side behind their keepers, then the camera goes along each of the two lines */
export const OUT = [2.9, 3, 3], OPENING = OUT[0] + OUT[1] + OUT[2];
export function opening(t, tall) {
  if (t < OUT[0]) { const v = 1.55, z = 19.4 - v * U * t, ph = (v * t * .62) % 1, ps = []; for (const k of [0, 1]) for (let i = 0; i < 5; i++) ps.push(kid(k, i, k ? .85 : -.85, z + i * 1.5 + k * .2, { m: { vz: -v, ph: (ph + i * .37 + k * .2) % 1 }, want: 0 })); return { s: { ps, b: REST }, who: null, k: 0, cam: { eye: [mix(-1.6, .5, t / OUT[0]), mix(.62, 1.3, sm(t / OUT[0])), z - mix(6.4, 4.1, sm(t / OUT[0]))], at: [mix(.1, 0, t / OUT[0]), 1.5, z + 1.5], fov: 36, wide: tall ? 34 : 0 } }; }
  const k = t < OUT[0] + OUT[1] ? 0 : 1, u = (t - OUT[0] - k * OUT[1]) / OUT[1 + k], ps = [], sd = k ? 1 : -1, z = 12; for (const j of [0, 1]) for (let i = 0; i < 5; i++) ps.push(kid(j, i, (j ? 1 : -1) * (1.5 + i * 1.12), z + (i % 2) * .12, { m: { line: i }, want: (j ? 1 : -1) * -6 + (i % 3 - 1) * 5 }));
  const x = sd * mix(tall ? 5.9 : 5.3, tall ? 1.6 : 2.2, u * .86 + sm(u) * .14), cam = { eye: [x + sd * .5, 1.42, z - (tall ? 3.7 : 4.0)], at: [x, 1.22, z], fov: 34, wide: tall ? 31 : 0, shift: tall ? 0 : .34 };
  for (const p of ps) p.want = clamp(toCam(p, cam) * .85, -44, 44) + (p.i % 3 - 1) * 4; return { s: { ps, b: REST }, who: k, k: k + 1, u, cam };
}

/* is somebody in the way of the camera? 0 nobody, 1 a child stands before the aim, 2 a head fills the picture; `skip` says who may */
const blocked = (cam, ps, ax, az, skip, close, all) => {
  const e = cam.eye, fx = cam.at[0] - e[0], fz = cam.at[2] - e[2], fl = Math.hypot(fx, fz) || 1, X = ax - e[0], Z = az - e[2], ad = Math.hypot(X, Z), aa = Math.atan2(Z, X); let r = 0;
  for (const p of ps) { if (p.gone || skip(p)) continue; const x = p.x * U - e[0], z = p.z * U - e[2], d = Math.hypot(x, z) || 1; if ((x * fx + z * fz) / fl / d < .7) continue; if (d < 2.3) { r = 2; close?.add(p.t * 9 + p.i); } else if ((!r || all) && d < ad - .5) { let a = Math.atan2(z, x) - aa; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (a < Math.atan(.34 / d)) { r ||= 1; if (all) close.add(p.t * 9 + p.i); } } }
  return r;
};

/* the scorer, from in front of him while he runs, then round him while he celebrates */
export class Glory {
  constructor(p, all = []) {
    this.t = 0; this.d = [Math.sign(p.vx || p.face) * .8, -.6]; this.a = null; this.hide = new Set(); this.s = 1;   // the other side stands still by now: whoever would be before the camera is left out
    const x0 = p.x * U, z0 = p.z * U, dx = Math.sign(p.vx || p.face) * L * .66 - x0, dz = Math.min(3.1 * U, z0 * .6 + .6 * U) - z0, l = Math.hypot(dx, dz) || 1, run = Math.min(l, 5.2), ux = l > 1 ? dx / l : this.d[0], uz = l > 1 ? dz / l : this.d[1]; let best = 99;
    for (const s of [1, -1]) { const h = new Set(); let n = s < 0 ? .5 : 0; for (const [u, w] of [[.5, .4], [.8, .45], [1, .5], [1, .62]]) { const c = Math.cos(w * s), q = Math.sin(w * s), x = x0 + ux * run * u, z = z0 + uz * run * u; n += blocked({ eye: [clamp(x + (ux * c - uz * q) * 4.9, -L - 4, L + 4), 1.15, clamp(z + (ux * q + uz * c) * 4.9, -2.7, D + 1.3)], at: [x, 1.3, z] }, all, x, z, o => o.t === p.t, h, true); } if (n < best) { best = n; this.s = s; this.hide = h; } }
  }
  cam(p, dt) {
    this.t += dt; const v = Math.hypot(p.vx, p.vz), x = p.x * U, z = p.z * U; if (v > 1.2) { this.d[0] = near(this.d[0], p.vx / v, dt, 3); this.d[1] = near(this.d[1], p.vz / v, dt, 3); } const l = Math.hypot(...this.d) || 1, w = this.s * (.34 + this.t * .07), c = Math.cos(w), s = Math.sin(w), dx = this.d[0] / l, dz = this.d[1] / l, q = [dx * c - dz * s, dx * s + dz * c], r = 4.9, low = p.act && p.act.n === 'knees';
    const want = [clamp(x + q[0] * r, -L - 4, L + 4), clamp(z + q[1] * r, -2.7, D + 1.3)], at = [x, low ? 1.0 : 1.36, z]; if (!this.a) this.a = { e: want, at }; const A = this.a; for (const i of [0, 1]) A.e[i] = near(A.e[i], want[i], dt, 4.5); for (const i of [0, 1, 2]) A.at[i] = near(A.at[i], at[i], dt, i === 1 ? 3 : 11);
    const e = [A.e[0], A.e[1]], gx = e[0] - x, gz = e[1] - z, g = Math.hypot(gx, gz) || 1; if (g < 3.5) { e[0] = x + gx / g * 3.5; e[1] = z + gz / g * 3.5; } return { eye: [e[0], low ? .9 : 1.15, e[1]], at: A.at.slice(), fov: 34, wide: 27 };
  }
}
/* how a child must stand to look into the camera */
export const toCam = (p, cam) => Math.atan2(cam.eye[0] - p.x * U, -(cam.eye[2] - p.z * U)) * 57.2958;

/* the goal again: first beside the attack or behind the shooter, then through the net */
export class Again {
  constructor(f, g, dir) {
    const s = this.s = clamp((f.length - 1) / Math.max(.1, f.at(-1).T - f[0].T), 12, 150) / 60;   // kept frames in a sixtieth of a second
    this.f = f; this.g = g; this.d = dir; let k = g; while (k > 0 && !f[k].b.o) k--; this.k = k; const b = f[k].b, far = Math.hypot(L - Math.abs(b.x * U), b.z * U - C), cross = f.slice(k, g).some(q => q.b.y > 1.5); this.behind = !cross && far < 15 && far > 5.5; this.from = b;
    this.runs = [{ a: Math.max(0, Math.min(k - 40 * s, g - 70 * s)), z: Math.min(f.length - 1, g + 22 * s), v: .74 }, { a: Math.max(0, Math.max(g - 44 * s, k - 10 * s)), z: Math.min(f.length - 1, g + 26 * s), v: .36 }]; this.n = 0; this.i = this.runs[0].a; this.b = null; this.cut = true; this.hide = this.pick();
  }
  /* tries the places a camera could stand in for this pass and keeps the one with the freest view; who is still close to the lens is left out */
  pick() {
    const R = this.runs[this.n], way = this.n ? [{ s: 0, h: 0 }, { s: 1.5, h: 0 }, { s: -1.5, h: 0 }, { s: 2.6, h: .5 }, { s: -2.6, h: .5 }] : this.behind ? [{ s: 1.1, h: 0 }, { s: -1.1, h: 0 }, { s: 2.2, h: .1 }, { s: -2.2, h: .1 }, { s: 1.4, h: .9 }, { s: -1.4, h: .9 }, { s: 0, h: 1.3 }] : [{ s: 0, h: 0 }, { s: 1.6, h: 0 }, { s: -1.6, h: .1 }, { s: 0, h: 1 }, { s: 2, h: 1 }], step = Math.max(1, Math.round((R.z - R.a) / 40)); let best = 1e9, keep = null;
    way.forEach((w, j) => { this.w = w; const h = new Set(); let c = j * .6; for (let i = R.a; i <= R.z; i += step) { const f = this.f[Math.min(this.f.length - 1, Math.floor(i))], b = f.b; this.i = i; this.b = [b.x * U, b.y * U, b.z * U]; const n = blocked(this.cam(b, 0, false), f.ps, b.x * U, b.z * U, p => Math.hypot(p.x - b.x, p.z - b.z) < .8, h); c += n > 1 ? 3 : n; } if (c < best) { best = c; keep = [w, h]; } });
    this.w = keep[0]; this.i = R.a; this.b = null; return keep[1];
  }
  /* moves on by dt; false when it is over */
  step(dt) { const r = this.runs[this.n]; this.i += dt * 60 * this.s * r.v * (this.n ? 1 : Math.abs(this.i - this.k) < 9 * this.s ? .62 : 1); this.cut = false; if (this.i < r.z) return true; if (++this.n >= this.runs.length) return false; this.i = this.runs[this.n].a; this.b = null; this.hide = this.pick(); return this.cut = true; }
  cam(b, dt, tall) {
    const x = b.x * U, y = b.y * U, z = b.z * U, d = this.d, W = this.w, q = this.b ||= [x, y, z]; q[0] = near(q[0], x, dt, 7); q[1] = near(q[1], y, dt, 5); q[2] = near(q[2], z, dt, 7);
    if (this.n) return { eye: [d * (L + 3.4), 1.7 + W.h, C + clamp((this.from.z * U - C) * -.3, -1.7, 1.7) + W.s], at: [d * Math.min(L - 3.2, d * q[0]), 1.0 + q[1] * .25, mix(C, q[2], .62)], fov: 42, wide: tall ? 36 : 0 };
    if (this.behind) { const X = this.from.x * U, Z = this.from.z * U, gx = d * L - X, gz = C - Z, l = Math.hypot(gx, gz), u = clamp((this.i - this.runs[0].a) / (this.g - this.runs[0].a), 0, 1); return { eye: [X - gx / l * mix(5.4, 4.2, u) - gz / l * W.s * d, 1.75 + W.h, clamp(Z - gz / l * mix(5.4, 4.2, u) + gx / l * W.s * d, -2.6, D + 1.2)], at: [mix(X, d * L, .62), 1.0, mix(Z, C, .62) + (q[2] - Z) * .16], fov: 36, wide: tall ? 32 : 0 }; }
    const ez = clamp(q[2] - 8.2, -2.6, 9); return { eye: [q[0] - d * (2.6 - W.s), 1.5 + W.h, ez], at: [q[0] + d * .5, .85 + q[1] * .35, q[2] + .4], fov: 33, wide: tall ? 30 : 0 };
  }
}

/* the winners together before the camera */
export function winners(t, team, best, tall, cup) { const ps = [], order = [0, 1, 2, 3, 4].filter(i => i !== best); order.splice(2, 0, best); order.forEach((i, j) => { const x = (j - 2) * 1.12, z = 12 + Math.abs(j - 2) * .5, q = kid(team, i, x, z, { m: { a: { k: 'joy', t: t + j * .13, d: 9, n: cup && i === best ? 'cup' : undefined } }, want: (2 - j) * 6 }), u = ((t + j * .13) * 1.25 + i * .37) % 1, w = Math.max(0, u - .2) / .8; q.y = cup && i === best ? 0 : .23 * 4 * w * (1 - w); ps.push(q); }); const a = mix(-.5, .42, sm(t / 4.2)), r = tall ? 6.4 : 5.4; return { s: { ps, b: { ...REST, x: 1.5, z: 8.4 } }, cam: { eye: [Math.sin(a) * r, .95 + t * .1, 12.3 - Math.cos(a) * r], at: [0, cup ? 1.55 : 1.32, 12.3], fov: cup ? 39 : 34, wide: tall ? 40 : 0 } }; }

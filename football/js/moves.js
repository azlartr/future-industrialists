/* What a 3D player does with his body at any moment: the same acts as the painted frames, but flowing instead of stepping. */
import { REST, blend, P3 } from './fig3d.js';
const mixA = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/* one leg and one arm through a running step; the other side does the same half a step later. [thigh, knee, foot] [arm, elbow] */
const LEG = [[44, 16, 14], [26, 40, 8], [0, 22, 8], [-26, 12, -26], [-30, 52, -34], [-8, 100, -24], [30, 112, -8], [60, 74, 4]], ARM = [[-48, 62], [-30, 76], [0, 84], [32, 92], [42, 92], [26, 88], [-6, 82], [-38, 66]];
const JOG = [[30, 14, 12], [18, 30, 8], [0, 14, 6], [-16, 10, -18], [-18, 38, -24], [-4, 66, -16], [18, 72, -4], [36, 46, 6]], SWG = [[-26, 34], [-16, 40], [0, 46], [18, 52], [26, 54], [16, 50], [-2, 44], [-20, 38]];
/* smooth way through a ring or a line of keys */
const ring = (K, u) => { const n = K.length, f = ((u % 1) + 1) % 1 * n, i = Math.floor(f), t = f - i, g = j => K[(i + j + n) % n]; return cat(g(-1), g(0), g(1), g(2), t); };
const cat = (a, b, c, d, t) => b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t));
export function run(u, fast) {   // u: 0..1 is two steps; fast: 0 a jog, 1 flat out
  const side = v => [mixA(ring(JOG, v), ring(LEG, v), fast), mixA(ring(SWG, v), ring(ARM, v), fast)], [l, a] = side(u), [r, b] = side(u + .5), s = Math.cos(u * 6.2832), air = Math.max(0, -Math.cos((u * 2 - .06) * 6.2832));
  return P3({ lean: 7 + 9 * fast, twist: -s * (9 + 9 * fast), hip: s * (6 + 7 * fast), roll: Math.sin(u * 6.2832) * 3, look: s * 3, nod: -5 - 5 * fast, tilt: Math.sin(u * 6.2832) * 2, thL: l[0], knL: Math.max(0, l[1]), ftL: l[2], thR: r[0], knR: Math.max(0, r[1]), ftR: r[2], arL: a[0], elL: a[1], arR: b[0], elR: b[1], ouL: 16, ouR: 16, abL: 1, abR: 1, y: air * (.05 + .09 * fast) });
}
export const IDLE = t => { const b = Math.sin(t * 2.6), s = Math.sin(t * .9); return P3({ lean: 7 + b * .8, thL: 14 + b, knL: 24 + b * 2, ftL: 9 + b, thR: 6 + b, knR: 20 + b * 2, ftR: 13 + b, abL: 10, abR: 10, arL: 8 + b * 2, elL: 46 + b * 3, ouL: 24, arR: 2 + b * 2, elR: 48 + b * 3, ouR: 24, look: s * 10, nod: -4, roll: s * 1.5 }); };
/* [time, pose] lines */
const line = (K, t) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const [a, A] = K[i], [b, B] = K[i + 1], u = Math.min(1, Math.max(0, (t - a) / (b - a))); return blend(A, B, u * u * (3 - 2 * u)); };
const SWING = P3({ lean: -2, twist: 26, hip: -22, thR: -50, knR: 96, ftR: -28, thL: 14, knL: 18, ftL: 6, arL: 52, elL: 30, ouL: 34, arR: -52, elR: 28, ouR: 34, nod: 10 });
const HIT = P3({ lean: -6, twist: 2, hip: 6, thR: 26, knR: 30, ftR: -34, thL: 0, knL: 14, ftL: 0, arL: 6, elL: 30, ouL: 40, arR: 4, elR: 26, ouR: 40, nod: 14 });
const AFTER = P3({ lean: -16, twist: -24, hip: 26, thR: 84, knR: 8, ftR: -20, thL: -8, knL: 8, ftL: -12, arL: -46, elL: 22, ouL: 36, arR: 60, elR: 20, ouR: 30, nod: 6, y: .05 });
const LAND = P3({ lean: 6, twist: -8, hip: 10, thR: 42, knR: 44, ftR: 2, thL: -6, knL: 22, ftL: 0, arL: -20, elL: 40, ouL: 26, arR: 30, elR: 40, ouR: 24 });
export const KICK = t => line([[0, SWING], [.08, HIT], [.17, AFTER], [.3, AFTER], [.46, LAND]], t);
const CROUCH = P3({ lean: 24, thL: 52, knL: 92, ftL: 40, thR: 52, knR: 92, ftR: 40, arL: -46, elL: 20, ouL: 18, arR: -46, elR: 20, ouR: 18, nod: -14 });
const FLY = P3({ lean: -8, thL: 22, knL: 62, ftL: -30, thR: -14, knR: 74, ftR: -34, arL: 158, elL: 16, ouL: 18, arR: 150, elR: 60, ouR: 16, nod: -14, y: .62 });
const CHEER = P3({ lean: -6, thL: 6, knL: 12, ftL: 6, thR: 6, knR: 12, ftR: 6, abL: 9, abR: 9, arL: 156, elL: 14, ouL: 20, arR: 156, elR: 14, ouR: 20, nod: -12 });
export const JOY = u => { const w = u < .22 ? 0 : (u - .22) / .78, h = 4 * w * (1 - w), p = u < .22 ? blend(CHEER, CROUCH, Math.sin(u / .22 * Math.PI)) : blend(blend(CHEER, FLY, Math.min(1, h * 1.6)), CROUCH, 0); p.y = .7 * h; return p; };
export const SAD = t => P3({ lean: 16, nod: 30, thL: 4, knL: 10, ftL: 6, thR: 4, knR: 10, ftR: 6, arL: 14, elL: 10, ouL: 5, arR: 14, elR: 10, ouR: 5, abL: 6, abR: 6, look: Math.sin(t * 1.3) * 9 });
export const SLIDE = P3({ pitch: -58, lean: 26, thR: 32, knR: 4, ftR: -6, thL: -4, knL: 74, ftL: -20, arL: -70, elL: 14, ouL: 50, arR: 40, elR: 30, ouR: 40, nod: 26 });
export const TRIP = P3({ pitch: 64, lean: -14, thL: -16, knL: 46, ftL: -30, thR: 26, knR: 62, ftR: -20, arL: 120, elL: 26, ouL: 26, arR: 108, elR: 34, ouR: 30, nod: -30 });
const DIVE = (s, u) => P3({ pitch: 6, lean: 4, thL: s > 0 ? 40 : 6, knL: s > 0 ? 62 : 16, thR: s > 0 ? 6 : 40, knR: s > 0 ? 16 : 62, ftL: -24, ftR: -24, arL: 160, elL: 8, ouL: 16, arR: 160, elR: 8, ouR: 16, nod: -10 });
const THROW = P3({ lean: -10, thL: 14, knL: 16, ftL: 2, thR: -14, knR: 16, ftR: -16, arL: 168, elL: 50, ouL: 14, arR: 168, elR: 50, ouR: 14, nod: -4 });
const HOLD = t => P3({ lean: 5, thL: 8, knL: 14, ftL: 6, thR: -2, knR: 8, ftR: 6, arL: 30, elL: 82, ouL: 2, arR: 30, elR: 82, ouR: 2, look: Math.sin(t) * 12 });
const READY = t => { const b = Math.sin(t * 5); return P3({ lean: 20, thL: 38 + b * 2, knL: 58 + b * 4, ftL: 20 + b * 2, thR: 38 + b * 2, knR: 58 + b * 4, ftR: 20 + b * 2, abL: 16, abR: 16, arL: 34, elL: 46, ouL: 36, arR: 34, elR: 46, ouR: 36, nod: -14 }); };
/* the body of one player: remembers which way he is turned and what he did last, so one movement melts into the next */
export class Body {
  constructor() { this.t = Math.random() * 9; this.yaw = null; this.kind = ''; this.from = null; this.u = 1; }
  step(p, dt) {
    const m = p.m, a = m.a, v = Math.hypot(m.vx, m.vz); this.t += dt; let k = a ? a.k : m.up ? 'up' : m.held ? 'held' : v > .35 ? 'run' : m.gk ? 'ready' : 'idle', q;
    let want = v > .5 && k !== 'joy' && k !== 'dive' && k !== 'jump' ? Math.atan2(m.vx, -m.vz) * 57.2958 : p.face * 46; if (k === 'joy' || k === 'sad') want = p.face * 24; if (k === 'kick') want = p.face * 82 + clampA(want - p.face * 90, 50) * .5;
    if (this.yaw === null) this.yaw = want; let d = ((want - this.yaw) % 360 + 540) % 360 - 180; this.yaw += d * (1 - Math.exp(-dt * (k === 'run' ? 15 : 9))); const bank = k === 'run' ? clampA(d * .12, 11) : 0;
    if (k === 'run') { q = run(m.ph, Math.min(1, Math.max(0, (v - 1.6) / 2.6))); q.roll += bank * .6; q.tilt += bank * .5; q.look += clampA(d * .3, 24); if (v < 1.2) q = blend(IDLE(this.t), q, Math.max(0, (v - .35) / .85)); }
    else if (k === 'kick') q = KICK(a.t); else if (k === 'joy') { q = JOY((a.t * 1.25 + (p.i || 0) * .21) % 1); q.y = p.y ? .12 : 0; }
    else if (k === 'slide') { q = a.t < .55 ? SLIDE : IDLE(this.t); k = a.t < .55 ? 'slide' : 'idle'; } else if (k === 'trip') { q = a.t < .62 ? TRIP : SAD(this.t); k = a.t < .62 ? 'trip' : 'sad'; } else if (k === 'sad') q = SAD(this.t);
    else if (k === 'dive') q = DIVE(a.s || 1, a.t); else if (k === 'jump' || k === 'up') q = CHEER; else if (k === 'throw') q = a.t < .24 ? THROW : LAND; else if (k === 'catch' || k === 'held') q = HOLD(this.t); else if (k === 'ready') q = READY(this.t); else if (k === 'off') q = run(m.ph, 0); else q = IDLE(this.t);
    if (k !== this.kind) { this.from = this.last; this.u = this.from ? 0 : 1; this.kind = k; } if (this.u < 1) { this.u = Math.min(1, this.u + dt / (k === 'kick' ? .06 : .13)); q = blend(this.from, q, this.u * this.u * (3 - 2 * this.u)); } return this.last = q;
  }
}
const clampA = (v, m) => v < -m ? -m : v > m ? m : v;

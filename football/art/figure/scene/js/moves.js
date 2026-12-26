/* What a 3D player does with his body at any moment: the same acts as the painted frames, but flowing instead of stepping. */
import { REST, blend, P3 } from './fig3d.js'; import { stride } from './sim.js';
/* Running, made from the ground up: the foot that stands stays on its spot of the grass while the body travels over it, the other foot is
   carried through behind and in front; the hip glides at almost one height, and thigh and knee follow from where hip and foot are.
   All lengths in figure units (a child is two units tall). */
const A = .2895, B = .3302, A0 = -4.4, B0 = -6.6, AN = .138, HEEL = -.12, TIP = .253, BALL = .253, UNIT = .725, d2 = 57.29578;
const lv = (K, v) => { let i = 0; while (i < K.length - 2 && v > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], t = Math.min(1, Math.max(0, (v - a[0]) / (b[0] - a[0]))); return a.slice(1).map((x, k) => x + (b[k + 1] - x) * t); };
/* speed: part of the cycle that a foot stands, share of that way in front of the hip, height of the hip, its rise and fall, lean, arm swing, elbow */
const GAIT = [[.9, .60, .46, .698, -.006, 4, 20, 26], [2, .43, .44, .700, .010, 7, 26, 58], [3.2, .31, .43, .698, .016, 10, 33, 78], [4.2, .26, .42, .690, .018, 13, 40, 86], [5.4, .22, .41, .684, .019, 16, 47, 90]];
/* the foot in the air: when, how far from the hip, how high the ankle, toe up or down */
const AIR1 = [[.17, -.47, .43, -84], [.36, -.29, .525, -88], [.55, .02, .50, -52], [.74, .31, .40, -14], [.9, .385, .265, 6]];
const AIRJ = [[.17, -.42, .33, -66], [.36, -.23, .37, -58], [.55, .02, .335, -30], [.74, .24, .28, -4], [.9, .315, .222, 9]], AIRW = [[.17, -.36, .27, -44], [.36, -.18, .262, -30], [.55, .02, .235, -14], [.74, .2, .212, 4], [.9, .29, .196, 14]];
const mix2 = (P, Q, t) => P.map((k, i) => k.map((x, j) => x + (Q[i][j] - x) * t));
function stand(w, zf, zb, soft) {   // w: 0 touches down .. 1 leaves the ground; the heel comes up over the ball of the foot
  const z = zf - (zf + zb) * w, up = Math.max(0, (w - .52) / .48), p = w < .16 ? soft * (1 - w / .16) : -46 * up * up * (1.6 - .6 * up), a = p / d2;
  if (p >= 0) { const c = Math.cos(a), s = Math.sin(a); return [z, AN * c - HEEL * s, p]; }   // on the heel
  const c = Math.cos(a), s = Math.sin(a); return [z + BALL - (BALL * c + (AN) * s), AN * c - BALL * s, p];
}
const sole = (y, p) => { const a = p / d2, c = Math.cos(a), s = Math.sin(a); return y - AN * c + Math.min(HEEL * s, TIP * s); };
function foot(u, sh, zf, zb, soft, K) {
  u = ((u % 1) + 1) % 1; if (u < sh) return stand(u / sh, zf, zb, soft);
  const w = (u - sh) / (1 - sh), P = [[0, ...stand(1, zf, zb, soft)], ...K, [1, ...stand(0, zf, zb, soft)]], n = P.length; let i = 0; while (i < n - 2 && w > P[i + 1][0]) i++;
  const e = (1 - sh) / sh, end = q => { const a = stand(q ? .04 : 1, zf, zb, soft), b = stand(q ? 0 : .96, zf, zb, soft); return [0, 1, 2].map(k => (a[k] - b[k]) / .04 * e * (k ? .5 : 1)); };   // it leaves and meets the ground at the speed of the ground
  const T = j => j === 0 ? end(0) : j === n - 1 ? end(1) : [1, 2, 3].map(k => (P[j + 1][k] - P[j - 1][k]) / (P[j + 1][0] - P[j - 1][0])), h = P[i + 1][0] - P[i][0], t = (w - P[i][0]) / h, a = T(i), b = T(i + 1), t2 = t * t, t3 = t2 * t;
  return [0, 1, 2].map(k => P[i][k + 1] * (2 * t3 - 3 * t2 + 1) + a[k] * h * (t3 - 2 * t2 + t) + P[i + 1][k + 1] * (3 * t2 - 2 * t3) + b[k] * h * (t3 - t2));
}
function limb(hip, f) {   // thigh, knee and ankle for a foot at this place
  const z = f[0], y = f[1] - hip, d = Math.min(A + B - .004, Math.max(.12, Math.hypot(z, y))), dir = Math.atan2(z, -y), p = Math.acos((A * A + d * d - B * B) / (2 * A * d)), q = Math.acos((B * B + d * d - A * A) / (2 * B * d)), th = (dir + p) * d2 - A0, sh = (dir - q) * d2 - B0; return [th, th - sh, f[2] - sh];
}
export function run(u, v) {   // u: 0..1 is two steps, v: metres a second
  const [sh, fr, h0, am, lean, arm, el] = lv(GAIT, v), way = sh * stride(v) / UNIT, zf = way * fr, zb = way - zf, soft = 13 - 11 * Math.min(1, Math.max(0, (v - 1) / 3)), K = v < 2.2 ? mix2(AIRW, AIRJ, Math.min(1, Math.max(0, (v - .9) / 1.3))) : mix2(AIRJ, AIR1, Math.min(1, (v - 2.2) / 2.6));
  const c2 = Math.cos((u - sh / 2) * 4 * Math.PI), hip = h0 - am * c2, L = foot(u, sh, zf, zb, soft, K), R = foot(u + .5, sh, zf, zb, soft, K), l = limb(hip, L), r = limb(hip, R), s = Math.cos((u - .02) * 6.28319), s1 = Math.sin((u - sh / 2) * 6.28319);
  const y = Math.max(0, Math.min(sole(L[1], L[2]), sole(R[1], R[2]))), a = -arm * s + arm * .06, b = arm * s + arm * .06, tw = 5 + arm * .24;
  return P3({ lean, twist: -s * tw, hip: s * tw * .42, roll: 0, tilt: -s1 * 1.2, look: s * tw * .5, nod: -lean * .55, thL: l[0], knL: l[1], ftL: l[2], thR: r[0], knR: r[1], ftR: r[2], arL: a, elL: el + a * .28, arR: b, elR: el + b * .28, ouL: 13, ouR: 13, abL: 1, abR: 1, y });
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
/* up for a header: down, up with the chest back, the head goes through the ball, down again */
const DIP = P3({ lean: 14, thL: 34, knL: 62, ftL: 26, thR: 26, knR: 60, ftR: 30, arL: -34, elL: 40, ouL: 24, arR: -34, elR: 40, ouR: 24, nod: -8 });
const ARCH = P3({ lean: -20, thL: -8, knL: 58, ftL: -34, thR: -18, knR: 70, ftR: -36, arL: 62, elL: 58, ouL: 44, arR: 62, elR: 58, ouR: 44, nod: -26, y: .12 });
const NOD = P3({ lean: 20, thL: 30, knL: 34, ftL: -26, thR: 24, knR: 30, ftR: -28, arL: -30, elL: 52, ouL: 40, arR: -30, elR: 52, ouR: 40, nod: 15, y: .1 });
const HEAD = (t, at) => line([[0, DIP], [at * .7, ARCH], [at + .03, NOD], [.34, NOD], [.5, LAND]], t);
/* feints: one foot goes round the ball while the shoulders lie, or the sole pulls the ball back */
const OVER = P3({ lean: 15, roll: -17, tilt: -7, twist: 16, hip: -10, thR: 46, knR: 40, ftR: 4, abR: 34, thL: 8, knL: 34, ftL: 18, abL: 6, arL: 34, elL: 56, ouL: 34, arR: -30, elR: 60, ouR: 40, nod: -4 });
const PLANT = P3({ lean: 18, roll: 18, tilt: 8, twist: -18, hip: 8, thR: 20, knR: 44, ftR: 20, abR: 26, thL: -10, knL: 40, ftL: 6, abL: 2, arL: -26, elL: 60, ouL: 34, arR: 40, elR: 54, ouR: 36, nod: -6 });
const SOLE = P3({ lean: -4, thR: 58, knR: 62, ftR: 14, thL: -4, knL: 22, ftL: 14, arL: 30, elL: 44, ouL: 40, arR: -18, elR: 44, ouR: 40, nod: 18 });
const DRAG = P3({ lean: 14, thR: 6, knR: 74, ftR: -10, thL: 12, knL: 34, ftL: 14, arL: -12, elL: 50, ouL: 38, arR: 28, elR: 50, ouR: 38, nod: 14 });
function TRICK(a, ph, v) {
  const u = Math.min(1, a.t / a.d), w = Math.sin(Math.min(1, u * 1.15) * Math.PI), r = run(ph, Math.max(1.5, v)); if (a.n === 'step') return blend(r, line([[0, OVER], [.14, OVER], [.26, PLANT], [.38, PLANT]], a.t), Math.min(1, w * 1.5) * .9); if (a.n === 'stop') return blend(r, line([[0, SOLE], [.1, SOLE], [.26, DRAG]], a.t), Math.min(1, w * 1.8));
  const q = run(ph, Math.max(2.2, v)); q.lean += 9 * w; q.ouL += 30 * w; q.ouR += 30 * w; q.arL += 14 * w; q.tilt += (a.s || 1) * 15 * w; q.roll += (a.s || 1) * 9 * w; q.look -= (a.s || 1) * 24 * (a.n === 'cut' ? 1 - u : w); return q;
}
/* the body of one player: remembers which way he is turned and what he did last, so one movement melts into the next */
/* the run after a goal: arms out like wings, a fist in the air, or both arms up */
const GLAD = (n, t) => n === 1 ? { ouL: 88 + Math.sin(t * 5) * 9, ouR: 88 - Math.sin(t * 5) * 9, arL: 4, arR: 4, elL: 8, elR: 8, tilt: Math.sin(t * 5) * 9 } : n === 2 ? { ouR: 158, arR: 12, elR: 16 + Math.sin(t * 14) * 14 } : { ouL: 146, ouR: 146, arL: 8, arR: 8, elL: 18, elR: 18 };
/* down on both knees over the grass, arms wide */
const DOWN = P3({ lean: -10, thL: 12, thR: 12, knL: 112, knR: 112, ftL: -62, ftR: -62, abL: 11, abR: 11, ouL: 122, ouR: 122, arL: 14, arR: 14, elL: 12, elR: 12, nod: -12, y: .13 });
/* the captain with the cup: one hand carries it up beside the head and keeps it there, the other one is a fist in the air */
export const LIFT = t => { const u = Math.min(1, Math.max(0, (t - .25) / .5)), k = u * u * (3 - 2 * u), w = Math.sin(t * 5) * k; return P3({ lean: 6 - k * 10, thL: 10, knL: 14 + w * 5, ftL: 4, thR: 6, knR: 12 - w * 5, ftR: 6, abL: 12, abR: 12, arL: 40 + k * 128, elL: 80 - k * 74, ouL: 16 + k * 22, arR: 30 + k * 116 + w * 6, elR: 80 - k * 34 - w * 10, ouR: 18 + k * 8, look: k * 8, nod: -4 - k * 6, roll: w * 2, tilt: -k * 4 }); };
export const KNEES = t => { const w = Math.sin(t * 9) * Math.max(0, 1 - Math.abs(t - 1.1)); return { ...DOWN, ouL: 122 + w * 16, ouR: 122 + w * 16, lean: -10 - Math.min(1, t * 1.5) * 8, cock: Math.sin(t * 3) * 4 }; };
/* in line before the match: everybody waits in a way of his own */
const calm = (t, o) => { const b = Math.sin(t * 2.2); return P3({ lean: 2 + b * .7, thL: 4, knL: 6, ftL: 2, thR: 2, knR: 5, ftR: 3, abL: 7, abR: 7, arL: 2, elL: 16, ouL: 13, arR: 2, elR: 16, ouR: 13, nod: -3 + b, look: Math.sin(t * .8) * 6, ...o }); };
export const LINE = [t => calm(t, { arL: -26, elL: 88, ouL: 46, arR: -26, elR: 88, ouR: 46 }), t => calm(t, { ouR: 150 + Math.sin(t * 9) * 13, arR: 10, elR: 22 + Math.sin(t * 9) * 12, tilt: 3, cock: 5 }), t => { const j = Math.abs(Math.sin(t * 4.4)); return calm(t, { thL: 8 + (1 - j) * 12, knL: 12 + (1 - j) * 22, ftL: 5 + (1 - j) * 10, thR: 8 + (1 - j) * 12, knR: 12 + (1 - j) * 22, ftR: 5 + (1 - j) * 10, elL: 74, elR: 74, arL: 10, arR: 10, ouL: 20, ouR: 20, y: j * .07 }); }, t => calm(t, { arL: 14, elL: 66, ouL: 3, arR: 14, elR: 66, ouR: 3, cock: -4 }), t => calm(t, { ouL: 20, ouR: 128, arR: 26, elR: 74 + Math.sin(t * 7) * 8, cock: 6, roll: 2 })];
export class Body {
  constructor() { this.t = Math.random() * 9; this.yaw = null; this.kind = ''; this.from = null; this.u = 1; }
  step(p, dt) {
    const m = p.m, a = m.a, v = Math.hypot(m.vx, m.vz); this.t += dt; let k = a ? a.k : m.up ? 'up' : m.held ? 'held' : v > .35 ? 'run' : m.gk ? 'ready' : 'idle', q;
    let want = v > .5 && k !== 'joy' && k !== 'dive' && k !== 'jump' ? Math.atan2(m.vx, -m.vz) * 57.2958 : p.face * 46; if (k === 'joy' || k === 'sad') want = p.face * 24; if (k === 'kick') want = p.face * 82 + clampA(want - p.face * 90, 50) * .5; if (k === 'head') want = p.face * 74; if (k === 'trick' && a.n === 'stop' && a.t < .12) want = this.yaw ?? want;
    if (p.want !== undefined) want = p.want; else if (a && a.n === 'knees') want = this.yaw ?? want;
    if (this.yaw === null) this.yaw = want; let d = ((want - this.yaw) % 360 + 540) % 360 - 180; this.yaw += d * (1 - Math.exp(-dt * (k === 'trick' ? 20 : k === 'run' ? 15 : 9))); const bank = k === 'run' ? clampA(d * .12, 11) : 0;
    
    if (m.line !== undefined && k !== 'run') { q = LINE[m.line % LINE.length](this.t); k = 'line'; } else if (k === 'run') { q = run(m.ph, v); if (m.cel) q = { ...q, ...GLAD(m.cel, this.t) }; q.roll += bank * .6; q.tilt += bank * .5; q.look += clampA(d * .3, 24); if (v < .9) q = blend(IDLE(this.t), q, Math.max(0, (v - .35) / .55)); }
    else if (k === 'kick') q = KICK(a.t); else if (k === 'head') q = HEAD(a.t, a.at || .16); else if (k === 'trick') q = TRICK(a, m.ph, v); else if (k === 'joy' && a.n === 'knees') q = KNEES(a.t); else if (k === 'joy' && a.n === 'cup') q = LIFT(a.t); else if (k === 'joy') { q = JOY((a.t * 1.25 + (p.i || 0) * .37) % 1); q.y = p.y ? .12 : 0; }
    else if (k === 'slide') { q = a.t < .55 ? SLIDE : IDLE(this.t); k = a.t < .55 ? 'slide' : 'idle'; } else if (k === 'trip') { q = a.t < .62 ? TRIP : SAD(this.t); k = a.t < .62 ? 'trip' : 'sad'; } else if (k === 'sad') q = SAD(this.t);
    else if (k === 'dive') q = DIVE(a.s || 1, a.t); else if (k === 'jump' || k === 'up') q = CHEER; else if (k === 'throw') q = a.t < .24 ? THROW : LAND; else if (k === 'catch' || k === 'held') q = HOLD(this.t); else if (k === 'ready') q = READY(this.t); else if (k === 'off') q = run(m.ph, 2.3); else q = IDLE(this.t);
    if (k !== this.kind) { this.from = this.last; this.u = this.from ? 0 : 1; this.kind = k; } if (this.u < 1) { this.u = Math.min(1, this.u + dt / (k === 'kick' || k === 'head' ? .06 : k === 'trick' ? .08 : .13)); q = blend(this.from, q, this.u * this.u * (3 - 2 * this.u)); } return this.last = q;
  }
}
const clampA = (v, m) => v < -m ? -m : v > m ? m : v;

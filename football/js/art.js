/* Everything painted: loading the pictures, giving each team its colour, and wet-paint blobs made in code. */
import { TEAMS, PATTERN, SHORTS, UNIT, OX, OY, pen } from './teams.js';
import { FRAMES } from './frames.js';
export const KITS = TEAMS;
export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const css = (h, a) => { const c = rgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function seeded(s) { return () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; }; }

const picture = src => new Promise(r => { const i = new Image(); i.decoding = 'async'; i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
/* fetched first: a picture that the page holds itself may be repainted in the team's kit, also inside a sandboxed frame */
export async function load(src) { try { const q = await fetch(src); if (q.ok) { const u = URL.createObjectURL(await q.blob()), i = await picture(u); URL.revokeObjectURL(u); if (i) return i; } } catch { /* the plain way, below */ } return picture(src); }

/* A wash of watercolour: many thin layers of one wobbly outline, a darker rim where the pigment dries, and grain. */
export function blob(w, h, color, { seed = 3, rough = 1, rim = 1, alpha = 1, shape = 'round', drops = 0 } = {}) {
  const c = canvas(w, h), x = c.getContext('2d'), R = seeded(seed * 7919 + 5), g = () => R() + R() + R() - 1.5; let base = []; const m = Math.min(w, h);
  if (shape === 'round') for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2, r = .84 + g() * .06 * rough; base.push([w / 2 + Math.cos(a) * w * .47 * r, h / 2 + Math.sin(a) * h * .47 * r]); }
  else if (shape === 'splat') { const n = 84, L = []; for (let i = 0; i < 9; i++) L.push([(i + g() * .5) / 9 * 6.283, .06 + R() * R() * .4, .1 + R() * .1]); for (let i = 0; i < n; i++) { const a = i / n * 6.283; let r = .56 + g() * .012; for (const [q, h, k] of L) { let e = Math.abs(a - q) % 6.283; if (e > 3.1416) e = 6.283 - e; r += h * Math.exp(-e * e / k / k); } base.push([w / 2 + Math.cos(a) * w * .48 * Math.min(1, r), h / 2 + Math.sin(a) * h * .48 * Math.min(1, r)]); } }
  else { const n = 9; for (let i = 0; i <= n; i++) base.push([w * (.03 + .94 * i / n), h * (.12 + g() * .05 * rough)]); for (let i = n; i >= 0; i--) base.push([w * (.03 + .94 * i / n) + g() * 3, h * (.88 + g() * .05 * rough)]); }
  const wob = (p, k, n) => { for (let j = 0; j < n; j++) { const o = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); o.push(a, [(a[0] + b[0]) / 2 + g() * l * k, (a[1] + b[1]) / 2 + g() * l * k]); } p = o; } return p; };
  const path = p => { x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); };
  if (shape !== 'splat') base = wob(base, .13 * rough, 2); const [r0, g0, b0] = rgb(color); x.fillStyle = `rgba(${r0},${g0},${b0},.11)`;
  for (let i = 0; i < 20; i++) { path(shape === 'splat' ? wob(base, .22, 1) : wob(base, .17 * rough, 3)); x.fill(); }
  for (let i = 0; i < 9; i++) { const X = w * (.2 + R() * .6), Y = h * (.2 + R() * .6), r = m * (.12 + R() * .26), q = x.createRadialGradient(X, Y, 0, X, Y, r), l = i % 2; q.addColorStop(0, l ? `rgba(255,250,232,.20)` : `rgba(${r0 * .55 | 0},${g0 * .5 | 0},${b0 * .55 | 0},.16)`); q.addColorStop(.8, l ? `rgba(255,250,232,.10)` : `rgba(${r0 * .5 | 0},${g0 * .45 | 0},${b0 * .5 | 0},.10)`); q.addColorStop(1, 'rgba(0,0,0,0)'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = q; x.fillRect(0, 0, w, h); }
  x.globalCompositeOperation = 'source-over'; if (rim) { path(wob(base, .1, 2)); x.strokeStyle = `rgba(${r0 * .62 | 0},${g0 * .55 | 0},${b0 * .6 | 0},.38)`; x.lineWidth = Math.max(1.2, m * .014 * rim); x.lineJoin = 'round'; x.stroke(); }
  x.fillStyle = css(color, .75); for (let i = 0; i < drops; i++) { const a = R() * 6.283, d = .47 + R() * .1, r = m * (.008 + R() * .022); x.beginPath(); x.arc(w / 2 + Math.cos(a) * w * d, h / 2 + Math.sin(a) * h * d, r, 0, 7); x.fill(); }
  const n = w * h / 60; x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { x.fillStyle = `rgba(0,0,0,${R() * .16})`; x.fillRect(R() * w, R() * h, 1 + R() * 1.6, 1 + R() * 1.6); }
  if (alpha < 1) { const o = canvas(w, h), y = o.getContext('2d'); y.globalAlpha = alpha; y.drawImage(c, 0, 0); return o; } return c;
}
export function grain(w, h) { const c = canvas(w, h), x = c.getContext('2d'), d = x.createImageData(w, h), R = seeded(7); for (let i = 0; i < w * h; i++) { const v = 232 + R() * 23; d.data[i * 4] = v; d.data[i * 4 + 1] = v; d.data[i * 4 + 2] = v - 3; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0); return c; }

/* The children are painted once in plain yellow. A team's kit is laid on afterwards: the pigment of the shirt, trim, shorts
   and socks is found by its hue and replaced, and the pattern hangs on the line from collar to hem, so it leans with the body. */
const sheet = (w, h, f, seed) => { const c = canvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); f(x, pen(x, seeded(seed))); return x.getImageData(0, 0, w, h).data; };
const cloth = {}; const fabric = kit => cloth[kit.id] ||= { shirt: PATTERN[kit.id] && sheet(300, 300, PATTERN[kit.id], 17), shorts: SHORTS[kit.id] && sheet(120, 120, SHORTS[kit.id], 23) };
export function dress(img, fr, kit, size, green, light) {
  const [sx, sy, sw, sh0, fx, fy, ax, ay, bx, by] = fr, M = FRAMES.size, z = size / M, W = Math.max(1, Math.ceil(sw * z)), H = Math.max(1, Math.ceil(sh0 * z)), c = canvas(W, H), x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high'; x.drawImage(img, sx, sy, sw, sh0, 0, 0, sw * z, sh0 * z); const D = x.getImageData(0, 0, W, H), d = D.data, { shirt, shorts } = fabric(kit);
  const Sh = rgb(kit.c), st = rgb(kit.s), tr = rgb(kit.trim), so = rgb(kit.k), gk = rgb(kit.g), dk = rgb(kit.d), dark = dk.map((v, i) => v * .72 + 46 * .28);
  const X0 = ax * size - fx * z, Y0 = ay * size - fy * z, ux = (bx - ax) * size, uy = (by - ay) * size, l2 = ux * ux + uy * uy || 1, t = [0, 0, 0];
  const put = (i, q, w) => { for (let j = 0; j < 3; j++) { let v = t[j] * q; if (q > 1) v = t[j] + (255 - t[j]) * Math.min(1, (q - 1) * .75); d[i + j] = d[i + j] * (1 - w) + Math.min(255, v) * w; } };
  const from = a => { t[0] = a[0]; t[1] = a[1]; t[2] = a[2]; };
  for (let i = 0, n = 0; i < d.length; i += 4, n++) {
    if (d[i + 3] < 8) continue; const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), s = mx ? (mx - mn) / mx : 0; if (mx < 46 || s < .12) continue; const e = mx - mn; let h = mx === r ? (g - b) / e : mx === g ? 2 + (b - r) / e : 4 + (r - g) / e; h *= 60; if (h < 0) h += 360;
    const lum = r * .3 + g * .59 + b * .11, py = n / W | 0, px = n - py * W;
    // along the ink lines the picture format thins the colour out: there the place on the body decides, not the strength of the colour
    const at = s < .5 && h > 38 && h < 186 ? ((px - X0) * ux + (py - Y0) * uy) / l2 : 0, thin = at > (green ? -.06 : .02) && at < 1.12;
    if (!green && h > 31 && h < 95 && (s > .5 && h < 62 || thin && h > 40 && s > .2)) {
      if (shirt) { const qx = px - X0, qy = py - Y0, u = (qx * ux + qy * uy) / l2, v = (qx * uy - qy * ux) / l2, a = OX + v * UNIT | 0, k = OY + u * UNIT | 0, m = ((k < 0 ? 0 : k > 299 ? 299 : k) * 300 + (a < 0 ? 0 : a > 299 ? 299 : a)) * 4; t[0] = shirt[m]; t[1] = shirt[m + 1]; t[2] = shirt[m + 2]; } else from(Sh);
      put(i, Math.pow(lum / 168, .72), Math.min(1, (h - 31) / 4) * (thin ? Math.min(1, (s - .2) / .1) : Math.min(1, (s - .5) / .1))); }
    else if (green && thin && h > 72 && h < 186 && s > .09) { from(gk); put(i, Math.pow(lum / 118, .8), Math.min(1, (s - .09) / .08)); }
    else if (h > 95 && h < 168 && s > .3) { from(green ? gk : tr); put(i, Math.pow(lum / (green ? 118 : 92), .8), Math.min(1, (s - .3) / .1)); }
    else if (!green && h >= 155 && h < 215 && s > .13) { if (shorts) { const qx = px - X0, qy = py - Y0, u = (qx * ux + qy * uy) / l2, v = (qx * uy - qy * ux) / l2, a = ((v * UNIT | 0) % 120 + 120) % 120, k = ((u * UNIT | 0) % 120 + 120) % 120, m = (k * 120 + a) * 4; t[0] = shorts[m]; t[1] = shorts[m + 1]; t[2] = shorts[m + 2]; } else from(st); put(i, Math.pow(lum / 132, .75), Math.min(1, (s - .13) / .08)); }
    else if (h > 288 && h < 322 && s > .34) { from(so); put(i, Math.pow(lum / 134, .8), Math.min(1, (s - .34) / .14)); }
    else if (h >= 322 && h < 345 && s > .5 && lum < 96) { from(dark); put(i, lum / 60, .5); }
  }
  x.putImageData(D, 0, 0);
  // the light of the stadium falls from above, a cool wash lies below, so everyone stands in the same sun
  x.globalCompositeOperation = 'source-atop'; const q = x.createLinearGradient(W * .15, H, W * .8, 0); q.addColorStop(0, light?.cool || 'rgba(38,52,86,.24)'); q.addColorStop(.5, 'rgba(90,80,60,.04)'); q.addColorStop(1, light?.warm || 'rgba(255,222,130,.16)'); x.fillStyle = q; x.fillRect(0, 0, W, H);
  return { c, x: fx / M, y: fy / M, w: W / size, h: H / size };
}
/* a shirt on its own, for choosing a team */
export function jersey(kit, w) {
  const c = canvas(w, w), x = c.getContext('2d'), k = w / 120, t = canvas(300, 300), y = t.getContext('2d'), R = seeded(17); PATTERN[kit.id](y, pen(y, R)); x.scale(k, k); x.lineJoin = 'round';
  const body = new Path2D('M43 17 C50 25 70 25 77 17 L93 24 L112 50 L96 61 L89 52 L90 106 C72 111 48 111 30 106 L31 52 L24 61 L8 50 L27 24 Z'); x.save(); x.clip(body); x.drawImage(t, 60, 38, 180, 232, 6, 10, 108, 102); const g = x.createLinearGradient(20, 20, 100, 110); g.addColorStop(0, 'rgba(255,250,225,.30)'); g.addColorStop(.5, 'rgba(255,250,225,0)'); g.addColorStop(1, 'rgba(38,30,60,.30)'); x.fillStyle = g; x.fillRect(0, 0, 120, 120);
  x.strokeStyle = kit.trim; x.lineWidth = 7; for (const p of ['M109 47 L96 58', 'M11 47 L24 58']) x.stroke(new Path2D(p)); x.restore(); x.strokeStyle = kit.trim; x.lineWidth = 5; x.stroke(new Path2D('M44 19 C51 27 69 27 76 19')); x.strokeStyle = '#2b2226'; x.lineWidth = 2.8; x.stroke(body); x.lineWidth = 2; x.stroke(new Path2D('M31 53 C32 47 32 43 31 39 M89 53 C88 47 88 43 89 39')); return c;
}
const BODY = ['run0', 'run1', 'run2', 'run3', 'run4', 'run5', 'run6', 'run7', 'kick1', 'kick3', 'kick4', 'kick5', 'joy0', 'joy1', 'cheer', 'idle', 'slide', 'trip', 'sad'], KEEP = ['kidle', 'kjump', 'kdive', 'kcatch', 'run0', 'run2', 'run4', 'run6', 'kick1', 'kick3', 'kick5', 'joy1', 'idle', 'sad'];
const raw = {}, wait = {};
export const loadKid = c => wait[c] ||= load(`img/kids/${c}.webp`).then(i => { if (i) raw[c] = i; else delete wait[c]; return i; });
export const loadTeam = k => Promise.all(KITS[k].kids.map(q => loadKid(q[0])));
// a picture that is missing is replaced by the nearest one of the same child, never by another child
const FALL = { kidle: 'run2', kjump: 'kidle', kdive: 'kick5', kcatch: 'kidle', idle: 'kidle', cheer: 'joy1', joy1: 'joy0', joy0: 'run2', sad: 'idle', trip: 'run0', slide: 'kick3', kick4: 'kick3', run2: 'run0' };
const own = (src, f) => { while (f && !src[f]) f = f === 'joy1' && src.kjump ? 'kjump' : FALL[f]; return src[f]; };
/* a team's clothes: each picture is dressed when it is first wanted, and `sew` does the rest a little at a time so nothing stutters */
let todo = [];
export function wardrobe(kit, size, light) {
  const out = {}; kit.kids.forEach(([c], n) => { const src = FRAMES[c], o = out[c] = {}; if (!raw[c] || !src) return; for (const f of n ? BODY : KEEP) { const i = own(src, f); if (!i) continue; const make = () => { const v = sticker(dress(raw[c], i, kit, size, !n, light), size); Object.defineProperty(o, f, { value: v }); return v; }; Object.defineProperty(o, f, { configurable: true, enumerable: true, get: make }); todo.push([o, f]); } }); return out;
}
export function sew(ms) { const end = performance.now() + ms; while (todo.length && performance.now() < end) { const [o, f] = todo.shift(); o[f]; } return todo.length; }
export const drop = out => { const s = new Set(Object.values(out)); todo = todo.filter(t => !s.has(t[0])); };
/* a thin white edge all round, as if cut out of paper: whoever wears it stands out from any ground */
const sticker = (p, size) => {
  const e = Math.max(2, Math.round(size * .0155)), w = p.c.width, h = p.c.height, c = canvas(w + 2 * e, h + 2 * e), x = c.getContext('2d'), m = canvas(w, h), y = m.getContext('2d'); y.drawImage(p.c, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#fffdf6'; y.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; x.drawImage(m, e + Math.cos(a) * e, e + Math.sin(a) * e); } x.drawImage(p.c, e, e); return { ...p, c, x: p.x - p.w * e / w, y: p.y - p.h * e / h, w: p.w * c.width / w, h: p.h * c.height / h };
};
const still = p => { const c = canvas(p.c.width, p.c.height); c.getContext('2d').drawImage(p.c, 0, 0); p.c = c; return p; };
/* the five of a team standing in their kit, from one small picture per team */
const face = {}; export const loadFaces = () => Promise.all(KITS.map(k => load(`img/teams/${k.id}.webp`).then(i => { if (i) face[k.id] = i; })));
export function portrait(kit, size) { const F = FRAMES.teams[kit.id]; return kit.kids.map((_, n) => face[kit.id] && F && F[n] ? dress(face[kit.id], F[n], kit, size, !n) : null); }

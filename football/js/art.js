/* Everything painted: loading the pictures, giving each team its colour, and wet-paint blobs made in code. */
export const KITS = [
  { id: 'lemon', n: 'الليمون', c: '#e0a51c', d: '#8a5a10', s: null, trim: null },
  { id: 'berry', n: 'التوت', c: '#3d63b8', d: '#22366e', s: '#efe6d2', trim: '#f4ecd8' },
  { id: 'pomegranate', n: 'الرمان', c: '#c8322f', d: '#7a1a1f', s: '#2f3c5c', trim: '#f4ecd8' },
  { id: 'orange', n: 'البرتقال', c: '#ec6f22', d: '#93400f', s: '#3a3440', trim: '#3a3440' },
  { id: 'grape', n: 'العنب', c: '#8247a8', d: '#4b2468', s: '#e9dcc0', trim: '#f0c23c' },
  { id: 'coconut', n: 'جوز الهند', c: '#f1ead9', d: '#5b4636', s: '#5b4636', trim: '#8a5a3a' }
];
export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const css = (h, a) => { const c = rgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function seeded(s) { return () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; }; }

export function load(src) { return new Promise(r => { const i = new Image(); i.decoding = 'async'; i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }); }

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

/* The children are painted once in yellow; other teams get their colour by moving only the shirt, trim and shorts pigments. */
const LEM = rgb('#dca22c');
export function dress(img, kit, size, green, hair) {
  const c = canvas(size, size), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, size, size); const D = x.getImageData(0, 0, size, size), d = D.data; let x0 = size, y0 = size, x1 = 0, y1 = 0;
  const sh = rgb(kit.c), st = kit.s && rgb(kit.s), tr = kit.trim && rgb(kit.trim), pale = kit.id === 'coconut', dk = rgb(kit.d), gk = sh.map((v, i) => v * .4 + dk[i] * .6);   // keepers wear a deeper shade of their team's colour
 
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 8) continue; const px = (i >> 2) % size, py = (i >> 2) / size | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; if (!kit.s && !green) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), s = mx ? (mx - mn) / mx : 0; if (mx < 46 || s < .12) continue; const e = mx - mn; let h = mx === r ? (g - b) / e : mx === g ? 2 + (b - r) / e : 4 + (r - g) / e; h *= 60; if (h < 0) h += 360;
    const put = (t, k, w) => { const f = v => v > 1 ? 255 - (255 - v * 255) * 0 : v, q = Math.max(0, k); for (let j = 0; j < 3; j++) { let v = t[j] * q; if (q > 1) v = t[j] + (255 - t[j]) * Math.min(1, (q - 1) * .9); d[i + j] = d[i + j] * (1 - w) + Math.min(255, v) * w; } };
    const lum = (r * .3 + g * .59 + b * .11);
    // the other side are different children: the girl is dark haired there, the boy fair
    if (hair === 'girl' && h > 9 && h < 30 && s > .56) { put([92, 55, 44], Math.pow(lum / 112, 1.15), Math.min(1, (s - .56) / .08)); continue; }
    if (hair === 'boy' && (h < 34 || h > 325) && s > .12 && s < .48 && mx > 34 && mx < 160) { put([222, 160, 78], Math.pow(lum / 104, .72), Math.min(1, (mx - 34) / 20) * Math.min(1, (160 - mx) / 14)); continue; }
    if (!green && h > 31 && h < 60 && s > .5) { const w = Math.min(1, (h - 31) / 4) * Math.min(1, (s - .5) / .1); put(sh, Math.pow(lum / 164, pale ? .55 : .85), w); }
    else if (h > 95 && h < 168 && s > .3) { if (green) { put(gk, Math.pow(lum / 118, .8), Math.min(1, (s - .3) / .1)); continue; } put(tr || sh, Math.pow(lum / 92, .8), Math.min(1, (s - .3) / .1)); }
    else if (h >= 155 && h < 215 && s > .13 && st && !green) put(st, Math.pow(lum / 128, .8), Math.min(1, (s - .13) / .08));
  }
  x.putImageData(D, 0, 0);
  // warm light from above, a cool wash below, so everyone stands in the same sun
  x.globalCompositeOperation = 'source-atop'; const q = x.createLinearGradient(size * .25, size * .9, size * .7, size * .1); q.addColorStop(0, 'rgba(38,52,86,.24)'); q.addColorStop(.5, 'rgba(90,80,60,.04)'); q.addColorStop(1, 'rgba(255,222,130,.16)'); x.fillStyle = q; x.fillRect(0, 0, size, size);
  const w = x1 - x0 + 3, H = y1 - y0 + 3, o = canvas(Math.max(1, w), Math.max(1, H)); o.getContext('2d').drawImage(c, -x0 + 1, -y0 + 1); return { c: o, x: (x0 - 1) / size, y: (y0 - 1) / size, w: w / size, h: H / size };
}
const BODY = ['run0', 'run1', 'run2', 'run3', 'run4', 'run5', 'run6', 'run7', 'kick1', 'kick3', 'kick4', 'kick5', 'joy0', 'joy1', 'joy2', 'idle', 'slide', 'trip', 'sad'], KEEP = ['kidle', 'kstep', 'kjump', 'kdive', 'kcatch', 'run0', 'run2', 'run4', 'run6', 'kick1', 'kick3', 'kick5', 'joy1', 'sad'];
export const CAST = ['keeper', 'boy', 'girl', 'jad'];
const raw = {};
export async function loadCast(tick) {
  const jobs = []; for (const c of CAST) for (const f of c === 'keeper' ? KEEP : BODY) jobs.push(load(`img/${c}/${f}.webp`).then(i => { if (i) (raw[c] ||= {})[f] = i; tick(); })); await Promise.all(jobs);
}
export const castCount = KEEP.length + 3 * BODY.length;
const FALL = { kidle: 'idle', kstep: 'run2', kjump: 'joy1', kdive: 'slide', kcatch: 'idle', idle: 'run2', sad: 'run2', trip: 'run0', slide: 'kick3' };
export function wardrobe(kit, size, team) {
  const out = {}; for (const c of CAST) { const src = raw[c] || raw.boy, o = out[c] = {}, keep = c === 'keeper'; for (const f of keep ? [...KEEP, 'idle'] : BODY) { const i = src[f] || src[FALL[f]] || raw.boy[f] || raw.boy[FALL[f]] || raw.boy.run2; o[f] = dress(i, kit, size, keep && !!raw.keeper, team ? c : ''); } } return out;
}
export const picture = (c, f) => raw[c]?.[f] || raw.boy?.[f];

/* Sound: real recordings (snd/, all public domain, sources in snd/CREDITS.txt). One sheet of short sounds, crowds that
   swell with the play, the air of each stadium, and a tune in the menu only. Nothing here is needed to play: a sound
   that has not arrived yet is simply skipped. */
const FX = {   // on the sheet: [starts at, lasts], several takes of each so that nothing repeats exactly
  kick: [[0.1, 0.302], [0.452, 0.302], [0.8041, 0.302], [1.1561, 0.302]],
  shot: [[1.5082, 0.422], [1.9802, 0.422], [2.4522, 0.422]],
  touch: [[2.9243, 0.162], [3.1363, 0.162], [3.3484, 0.162]],
  bounce: [[3.5604, 0.242], [3.8524, 0.242]],
  whistle: [[4.1445, 1.19], [5.3845, 2.4]],
  post: [[7.8345, 1.1362], [9.0207, 0.5465]],
  net: [[9.6172, 0.6], [10.2672, 0.6667]],
  tackle: [[10.9839, 0.46], [11.4939, 0.52]],
  slide: [[12.0639, 0.87]],
  save: [[12.9839, 0.302], [13.3359, 0.242]],
  splash: [[13.628, 1.85]],
  charge: [[15.528, 1.0]],
  drop: [[16.578, 0.85]],
  step: [[17.478, 0.17], [17.698, 0.17], [17.918, 0.17], [18.138, 0.17]],
  note: [[18.358, 1.6]],
  ui: [[20.008, 0.122]]
};
const AIR = { grass: .16, harbour: .5, clouds: .6, roof: .7 };
const LONG = ['bed', 'hype', 'goal0', 'goal1', 'aww', 'ooh', 'clap'], buf = {}, raw = {}, loops = {}, last = {};
let A = null, out, sfx, air, mus, on = true, halted = false, mode = '', place = '', ex = 0, tense = 0, shift = 0, side = 0;
const T = () => A.currentTime, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* files are fetched early and unpacked once the player has touched the page (browsers allow sound only then) */
const get = n => raw[n] ||= fetch(`snd/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
async function ready(n) { if (buf[n] || !A) return buf[n]; const d = await get(n); if (!d || buf[n]) return buf[n]; try { buf[n] = await new Promise((y, x) => A.decodeAudioData(d.slice(0), y, x)); raw[n] = null; } catch { return null; } if (n === 'fx') { const c = buf.fx.getChannelData(0), m = Math.min(c.length, buf.fx.sampleRate * .3); let i = 0; while (i < m && Math.abs(c[i]) < .3) i++; shift = i < m ? i / buf.fx.sampleRate - .1 : 0; } return buf[n]; }   // the sheet opens with a tick at 0.1 s: where it lands tells how much silence this browser's decoder adds
export function preload() { get('fx'); LONG.forEach(get); }
export function unlock() {
  if (A) { if (A.state === 'suspended' && !halted) A.resume(); return; } const K = window.AudioContext || window.webkitAudioContext; if (!K) return; A = new K({ latencyHint: 'interactive' });
  const c = A.createDynamicsCompressor(); c.threshold.value = -10; c.ratio.value = 6; c.attack.value = .004; c.release.value = .18; out = A.createGain(); out.gain.value = on ? .8 : 0; const lim = A.createDynamicsCompressor(); lim.threshold.value = -6; lim.knee.value = 3; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .09; const fin = A.createGain(); fin.gain.value = .8; out.connect(c); c.connect(lim); lim.connect(fin); fin.connect(A.destination);
  sfx = A.createGain(); sfx.gain.value = 1.4; sfx.connect(out); air = A.createGain(); air.connect(out); mus = A.createGain(); mus.gain.value = 0; mus.connect(out);
  ready('fx'); LONG.forEach(ready); if (mode === 'menu') ready('menu'); if (place) ready(place); setInterval(tick, 80);
}
export const setSound = v => { on = v; if (A) out.gain.setTargetAtTime(v ? .8 : 0, T(), .05); };
export const suspend = v => { halted = v; if (A) v ? A.suspend() : A.resume(); };

/* one take from the sheet; never the same take twice running */
function shot(n, v = 1, rate = 1, t = 0, pan = side) {
  const L = FX[n], b = buf.fx; if (!L || !b) return; let i = Math.random() * L.length | 0; if (L.length > 1 && i === last[n]) i = (i + 1) % L.length; last[n] = i; const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); let e = g; if (A.createStereoPanner && Math.abs(pan) > .03) { e = A.createStereoPanner(); e.pan.value = clamp(pan, -.7, .7); g.connect(e); } e.connect(sfx); s.start(T() + t, Math.max(0, L[i][0] + shift - .002), L[i][1]);
}
function piece(n, v = 1, rate = 1, t = 0) { const b = buf[n]; if (!b) return; const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); g.connect(air); s.start(T() + t); }
/* a recording that never ends: the next round fades in over the end of the last one */
function endless(n, dst, vol, X = 2) {
  const b = buf[n]; let l = loops[n]; if (!b) return; if (!l) { l = loops[n] = { g: A.createGain(), next: T(), first: true }; l.g.gain.value = 0; l.g.connect(dst); } l.g.gain.setTargetAtTime(vol, T(), .35);
  if (vol < .001) { if (l.src && T() > l.off) { l.src.stop(); l.src = null; l.next = 0; l.first = true; } return; } l.off = T() + 3;
  if (T() > l.next - .4) { const t = Math.max(T() + .02, l.next), s = A.createBufferSource(), g = A.createGain(), a = l.first ? Math.random() * (b.duration - 3 * X) * (n === 'menu' ? 0 : 1) : 0, d = b.duration - a; s.buffer = b; s.connect(g); g.connect(l.g); g.gain.setValueAtTime(l.first ? 1 : 0, t); if (!l.first) g.gain.linearRampToValueAtTime(1, t + X); g.gain.setValueAtTime(1, t + d - X); g.gain.linearRampToValueAtTime(0, t + d); s.start(t, a); l.src = s; l.first = false; l.next = t + d - X; }
}
const S = {
  kick: (v = .5) => shot('kick', .5 + v * .55, rnd(.94, 1.06)), shot: (v = .6) => { shot('shot', .55 + v * .5, rnd(.95, 1.04) - v * .06); if (v > .75) shot('kick', .4, .8); }, touch: () => shot('touch', .55, rnd(.92, 1.1)), bounce: (v = .5) => shot('bounce', .2 + v * .6, rnd(.92, 1.08)), step: (v = .2) => shot('step', v, rnd(.88, 1.12)),
  whistle: (n = 1) => { if (n < 2) FX.whistle && take('whistle', 0, .55); else { for (let i = 0; i < n - 1; i++) take('whistle', 0, .55, i * .5); take('whistle', 1, .6, (n - 1) * .5); } },
  post: () => shot('post', .95, rnd(.96, 1.04)), net: () => shot('net', .9, rnd(.94, 1.06), .05), tackle: () => shot('tackle', .85, rnd(.94, 1.06)), slide: () => shot('slide', .3, rnd(.92, 1.08)), save: () => shot('save', 1, rnd(.94, 1.04)),
  splash: () => { shot('splash', .42, rnd(.95, 1.08), .04); shot('drop', .3, 1, .5); }, charge: () => shot('charge', .8), full: () => [1, 1.26, 1.5, 2].forEach((r, i) => shot('note', .42, r, i * .085, 0)), ui: () => shot('ui', .8, 1, 0, 0), ok: () => { shot('note', .4, 1, 0, 0); shot('note', .4, 1.5, .09, 0); },
  roar: (k = 1) => { piece('goal' + (last.goal = +!last.goal), 1.05 * k); ex = 1; }, aww: () => { piece('aww', .95); ex = Math.min(ex, .25); }, ooh: (v = 1) => { if (T() - (last.ooh || -9) < 1.6) return; last.ooh = T(); piece('ooh', .85 * v, rnd(.95, 1.05)); ex = Math.max(ex, .55); }, clap: (v = .8) => piece('clap', v, 1, .3)
};
function take(n, i, v, t = 0) { const L = FX[n], b = buf.fx; if (!b) return; const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; g.gain.value = v; s.connect(g); g.connect(sfx); s.start(T() + t, Math.max(0, L[i][0] + shift), L[i][1]); }
export function play(n, ...a) { if (!A || A.state !== 'running') return; try { S[n]?.(...a); } catch { } }
/* where on the screen the next sounds happen: -1 left, 1 right */
export const at = v => { side = clamp(v, -1, 1) * .7; };
/* the crowd: a jolt that dies away, and how dangerous the ball's place is right now (0 to 1) */
export const crowd = v => { ex = Math.max(ex, v); };
export const tension = v => { tense = v; };
/* menu: the tune; match: only the stadium. where: the stadium's own air */
export const music = (m, where) => { mode = m; if (where) place = where; if (m === 'menu') get('menu'); if (A) { if (m === 'menu') ready('menu'); if (place) ready(place); } };
function tick() {
  if (A.state !== 'running') return; const M = mode === 'match', menu = mode === 'menu'; ex *= .985; const h = clamp(Math.max(ex, tense * .6), 0, 1);
  mus.gain.setTargetAtTime(menu ? .5 : 0, T(), menu ? .5 : .25); endless('menu', mus, menu ? 1 : 0, 3); endless('bed', air, M ? .95 + h * .4 : menu ? .16 : 0); endless('hype', air, M ? .06 + h * h * .9 : 0);
  for (const p of ['grass', 'harbour', 'clouds', 'roof']) if (p === place || loops[p]) endless(p, air, p === place && M ? AIR[p] * (1 - h * .5) : p === place && menu ? AIR[p] * .6 : 0);
}

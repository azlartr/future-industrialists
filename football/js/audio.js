/* All sound is made here: kicks, whistle, net, a breathing crowd, and a small plucked tune. */
let A = null, out, sfx, mus, noise, bed, bedF, ex = .15, on = true, halted = false, beat = 0, next = 0, mode = '';
const T = () => A.currentTime, rnd = (a, b) => a + Math.random() * (b - a);
export function unlock() {
  if (A) { if (A.state === 'suspended' && !halted) A.resume(); return; } const K = window.AudioContext || window.webkitAudioContext; if (!K) return; A = new K();
  const c = A.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; out = A.createGain(); out.gain.value = on ? .8 : 0; out.connect(c); c.connect(A.destination); sfx = A.createGain(); sfx.connect(out); mus = A.createGain(); mus.gain.value = .85; mus.connect(out);
  noise = A.createBuffer(1, A.sampleRate * 3, A.sampleRate); const d = noise.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = b * .96 + w * .16; d[i] = w * .5 + b; }
  bed = A.createGain(); bed.gain.value = 0; const s = A.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = .8; bedF = A.createBiquadFilter(); bedF.type = 'bandpass'; bedF.frequency.value = 560; bedF.Q.value = .9; s.connect(bedF); bedF.connect(bed); bed.connect(out); s.start(); setInterval(tick, 45);
}
export const setSound = v => { on = v; if (A) out.gain.setTargetAtTime(v ? .8 : 0, T(), .05); };
export const suspend = v => { halted = v; if (A) v ? A.suspend() : A.resume(); };
const env = (g, t, a, p, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
function tone(f0, f1, d, v = .3, type = 'sine', t = T(), dst = sfx, a = .004) { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); env(g, t, a, v, d); o.connect(g); g.connect(dst); o.start(t); o.stop(t + d + a + .05); }
function hiss(f0, f1, d, v = .3, q = 1, type = 'bandpass', t = T(), a = .005, dst = sfx) { const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + d); env(g, t, a, v, d); s.connect(f); f.connect(g); g.connect(dst); s.start(t, Math.random() * 2); s.stop(t + d + a + .05); }
const S = {
  kick: (v = .6) => { tone(170 + v * 60, 48, .13, .35 + v * .4); hiss(1800, 500, .05, .2 + v * .3, .8); }, touch: () => tone(150, 70, .06, .12), bounce: (v = .5) => tone(130, 60, .08, .08 + v * .1),
  whistle: (n = 1) => { for (let i = 0; i < n; i++) { const t = T() + i * .34, d = i === n - 1 && n > 1 ? .7 : .26, o = A.createOscillator(), l = A.createOscillator(), lg = A.createGain(), g = A.createGain(); o.type = 'square'; o.frequency.value = 2350; l.frequency.value = 32; lg.gain.value = 110; l.connect(lg); lg.connect(o.frequency); env(g, t, .015, .07, d); o.connect(g); g.connect(sfx); o.start(t); l.start(t); o.stop(t + d + .1); l.stop(t + d + .1); } },
  post: () => { for (const [f, v] of [[520, .3], [1370, .2], [2210, .12]]) tone(f, f * .985, .7, v); }, net: () => hiss(2600, 700, .34, .34, .7, 'bandpass', T(), .02), tackle: () => { hiss(900, 300, .12, .35, .8); tone(120, 60, .1, .3); }, slide: () => hiss(1400, 380, .42, .2, .7, 'bandpass', T(), .04),
  save: () => { tone(210, 90, .1, .4, 'triangle'); hiss(1200, 500, .09, .3); }, splash: () => { hiss(500, 2400, .3, .4, .8, 'bandpass', T(), .02); for (let i = 0; i < 5; i++) tone(rnd(500, 1100), rnd(900, 1700), .06, .07, 'sine', T() + .08 + i * .05); }, charge: () => hiss(300, 3200, .6, .3, 2, 'bandpass', T(), .2), full: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .2, .13, 'triangle', T() + i * .07)),
  ui: () => tone(620, 820, .05, .12, 'triangle'), ok: () => { tone(523, 523, .08, .15, 'triangle'); tone(784, 784, .16, .15, 'triangle', T() + .08); }, roar: (k = 1) => { hiss(420, 1050, 2.4 * k, .8 * k, .7, 'bandpass', T(), .18); hiss(900, 1500, 1.8 * k, .45 * k, .9, 'bandpass', T(), .25); ex = 1; }, ooh: () => { hiss(760, 340, .9, .45, 1.6, 'bandpass', T(), .12); ex = Math.max(ex, .6); }, clap: () => { for (let i = 0; i < 12; i++) hiss(rnd(1200, 2200), 900, .04, .12, 1, 'bandpass', T() + Math.random() * .9); }
};
export function play(n, ...a) { if (!A || A.state !== 'running') return; try { S[n]?.(...a); } catch { } }
export const crowd = v => { ex = Math.max(ex, v); };
export const music = m => { mode = m; };
/* a skipping tune in C, plucked, with a soft bass and brushed off-beats */
const N = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21], TUNE = [[5, , 4, , 3, , 4, 5, , 7, , 5, 4, , 3, ,], [2, , 3, , 4, , 3, 2, , 1, , 2, 3, , , ,], [5, , 4, , 3, , 4, 5, , 7, , 8, 7, , 5, ,], [4, , 3, , 2, , 1, 2, , 0, , , , , , ,]], BASS = [0, 9, 5, 7], f = n => 261.6 * Math.pow(2, n / 12);
function tick() {
  if (A.state !== 'running') return; const M = mode === 'match', t = T(); ex += ((M ? .16 : .03) - ex) * .014; bed.gain.setTargetAtTime((M ? .09 : .015) + ex * .38 + Math.sin(t * .7) * .012, t, .25); bedF.frequency.setTargetAtTime(520 + ex * 420, t, .3);
  if (!mode || mode === 'off') return; const st = 60 / (M ? 118 : 104) / 4; if (next < t) next = t + .05; while (next < t + .16) { const i = beat % 16, bar = (beat >> 4) % 4, v = M ? .035 : .12, n = TUNE[bar][i]; if (n !== undefined && !(M && (beat >> 6) % 2)) { tone(f(N[n]), f(N[n]), .28, v, 'triangle', next, mus); tone(f(N[n]) * 2, f(N[n]) * 2, .1, v * .35, 'sine', next, mus); } if (i % 8 === 0) tone(f(BASS[bar] - 24), f(BASS[bar] - 24), .4, M ? .1 : .2, 'triangle', next, mus); if (i % 4 === 2) hiss(5200, 3800, .045, M ? .05 : .08, 1, 'bandpass', next, .004, mus); if (i % 8 === 4) hiss(1700, 1000, .06, M ? .07 : .1, .9, 'bandpass', next, .004, mus); beat++; next += st; }
}

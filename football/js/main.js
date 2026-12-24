import { Sim, P } from './sim.js';
import { View, pose } from './view.js';
import { KITS, blob, load, loadCast, castCount, wardrobe } from './art.js';
import * as au from './audio.js';
const $ = id => document.getElementById(id), G = $('game'), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const NAMES = [['تيم', 'جاد', 'لانا', 'كنان'], ['نور', 'زيد', 'مايا', 'سامي']];
const mem = { get(k, d) { try { return JSON.parse(localStorage.getItem('paintpitch.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('paintpitch.' + k, JSON.stringify(v)); } catch { } } };
let V, sim, state = 'load', kitA = mem.get('a', 0), kitB = mem.get('b', 2), level = mem.get('lv', 0), sound = mem.get('snd', true), half = 60, acc = 0, slow = 0, stop = 0, hist = [], replay = null, goalT = 0, watch = null, mate = null, seen = mem.get('seen', 0), touch = matchMedia('(pointer:coarse)').matches, demo = false, lastPass = 0;
const wear = {}; const outfit = (k, t) => wear[k + '.' + t] ||= wardrobe(KITS[k], Math.min(460, Math.ceil(300 * (V ? V.k : 1) * 1.05)), t);

/* ------------------------------------------------------------------ screens */
const show = s => { state = s; G.dataset.s = s; for (const [id, on] of [['load', s === 'load'], ['menu', s === 'menu'], ['hud', s === 'play' || s === 'pause' || s === 'half'], ['pads', touch && (s === 'play')], ['pause', s === 'pause'], ['half', s === 'half'], ['end', s === 'end']]) $(id).hidden = !on; V && V.resize(); if (s === 'play') $('stick').classList.toggle('idle', touch); else $('stick').className = ''; };
const paint = (el, color, w, h, o) => { el.querySelector(':scope>canvas')?.remove(); const c = blob(w, h, color, o); c.setAttribute('aria-hidden', 'true'); el.prepend(c); };
let sayT = 0; function say(t, o = {}) { const d = document.createElement('div'); d.textContent = t; if (o.sm) d.className = 'sm'; if (o.k) d.style.setProperty('--k', o.k); if (o.sub) { const s = document.createElement('small'); s.textContent = o.sub; d.append(s); } $('say').replaceChildren(d); clearTimeout(sayT); sayT = setTimeout(() => { d.classList.add('out'); sayT = setTimeout(() => d.remove(), 300); }, o.ms || 1100); }
let tipT = 0; function tip(html, ms = 4200) { const e = $('tip'); e.replaceChildren(...html); e.classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => e.classList.remove('on'), ms); }
const kbd = t => { const k = document.createElement('kbd'); k.textContent = t; return k; };
const colour = k => KITS[k].id === 'coconut' ? '#8a5a3a' : KITS[k].c;

function pans(box, get, set, other) {
  KITS.forEach((k, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); const s = document.createElement('span'); s.textContent = k.n; b.append(blob(124, 124, k.c, { seed: 21 + i * 3, rough: .9, rim: 2 }), s); b.onclick = () => { if (i === other()) return; set(i); au.play('ui'); sync(); dressUp(); }; box.append(b); });
  return () => [...box.children].forEach((b, i) => { b.setAttribute('aria-checked', i === get()); b.disabled = i === other(); });
}
let syncA, syncB; const sync = () => { syncA(); syncB(); [...$('lv').children].forEach((b, i) => b.setAttribute('aria-checked', i === level)); };
let dressT = 0; const dressUp = () => { mem.set('a', kitA); mem.set('b', kitB); clearTimeout(dressT); dressT = setTimeout(() => { V.dress = [outfit(kitA, 0), outfit(kitB, 1)]; V.kits(KITS[kitA], KITS[kitB]); }, 30); };

function boot() {
  const T = castCount + 2; let n = 0; const tick = () => { n++; $('bar').style.width = Math.round(n / T * 100) + '%'; };
  const pics = Promise.all([load('img/stadium.webp').then(i => (tick(), i)), load('img/ball.webp').then(i => (tick(), i)), loadCast(tick), document.fonts.load('700 40px Marhey', 'ملعب').catch(() => 0)]);
  pics.then(([pano, ball]) => {
    if (!pano || !ball) { $('loadt').textContent = 'لم تصل الرسومات. تأكد من الاتصال ثم أعد فتح الصفحة.'; return; }
    V = new View($('c'), pano, ball); if (kitA === kitB) kitB = (kitA + 1) % 6; syncA = pans($('pa'), () => kitA, v => kitA = v, () => kitB); syncB = pans($('pb'), () => kitB, v => kitB = v, () => kitA); [...$('lv').children].forEach((b, i) => { paint(b, ['#4f9a45', '#e08a1c', '#c8322f'][i], 260, 104, { shape: 'bar', seed: 40 + i }); b.setAttribute('role', 'radio'); b.onclick = () => { level = i; mem.set('lv', i); au.play('ui'); sync(); }; }); sync();
    V.dress = [outfit(kitA, 0), outfit(kitB, 1)]; V.kits(KITS[kitA], KITS[kitB]); for (const b of document.querySelectorAll('.cta')) paint(b, '#c8322f', 420, 150, { shape: 'bar', seed: b.id.length + 4 });
    paint($('pshoot'), '#c8322f', 280, 280, { seed: 5, drops: 9 }); paint($('ppass'), '#e2821e', 220, 220, { seed: 8, drops: 7 }); paint($('prun'), '#4f8f3a', 200, 200, { seed: 13, drops: 6 }); torn(); $('bsound').classList.toggle('off', !sound); au.setSound(sound);
    addEventListener('resize', () => { V.resize(); torn(); }); toMenu(); requestAnimationFrame(loop); window.__ready = true;
  });
}
/* torn paper edges, cut to each sheet's own size */
function torn() { let s = 5; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (const e of document.querySelectorAll('.sheet,.card,#score,#edge')) { const n = e.id === 'score' ? 16 : 26, k = e.id === 'score' ? 1 : 1, p = []; const j = q => (R() * q).toFixed(2); for (let i = 0; i <= n; i++) p.push(`${i / n * 100}% ${j(7 * k)}px`); for (let i = 1; i <= n; i++) p.push(`calc(100% - ${j(7 * k)}px) ${i / n * 100}%`); for (let i = n - 1; i >= 0; i--) p.push(`${i / n * 100}% calc(100% - ${j(7 * k)}px)`); for (let i = n - 1; i > 0; i--) p.push(`${j(7 * k)}px ${i / n * 100}%`); e.style.setProperty('--torn', `polygon(${p.join()})`); } }

function toMenu() { demo = true; sim = new Sim({ user: -1, level: 1, half: 1e9 }); sim.start(); hist = []; replay = null; watch = null; V.stains = []; V.paint = 1; au.music('menu'); $('say').replaceChildren(); $('tip').classList.remove('on'); show('menu'); }
function newMatch() {
  demo = false; clearTimeout(dressT); V.dress = [outfit(kitA, 0), outfit(kitB, 1)]; V.kits(KITS[kitA], KITS[kitB]); sim = new Sim({ user: 0, level, half }); hist = []; replay = null; watch = null; V.trail = []; V.fx = []; V.paint = 0; V.cam = 0; G.style.setProperty('--mine', colour(kitA)); for (const k of Object.keys(held)) held[k] = false;
  for (const [id, k] of [['ta', kitA], ['tb', kitB]]) { const s = document.createElement('span'); s.textContent = KITS[k].n; const c = blob(48, 48, KITS[k].c, { seed: 21 + k * 3 }); id === 'ta' ? $(id).replaceChildren(c, s) : $(id).replaceChildren(s, c); } $('ia').style.setProperty('--k', colour(kitA)); $('ib').style.setProperty('--k', colour(kitB));
  hud(true); show('play'); torn(); au.music('match'); say(KITS[kitA].n + ' ضد ' + KITS[kitB].n, { sm: 1, ms: 1500, k: colour(kitA) }); state = 'intro'; setTimeout(() => { if (state === 'intro') { state = 'play'; sim.start(); if (seen < 2) coach(); mem.set('seen', ++seen); } }, 1900);
}
function coach() { touch ? tip(['حرّك بإصبعك اليسار، واضغط «تسديد» مطولاً لقوة أكبر']) : tip([kbd('↑↓←→'), 'حركة  ', kbd('Z'), 'تمرير  ', kbd('X'), 'تسديد  ', kbd('Shift'), 'ركض'], 6500); }
let hv = {}; const put = (id, k, v, f) => { if (hv[id + k] === v) return; hv[id + k] = v; f($(id), v); };
function hud(force) {
  if (force) hv = {}; const [A, B] = sim.teams, left = Math.max(0, Math.ceil(sim.half - sim.clock)), ct = sim.golden ? 'ذهبي' : `${left / 60 | 0}:${String(left % 60).padStart(2, '0')}`, set = (e, v) => { e.textContent = v; };
  put('sa', 't', A.score, set); put('sb', 't', B.score, set); put('clock', 't', ct, set); put('clock', 'h', left <= 10 || sim.golden, (e, v) => e.classList.toggle('hot', v)); for (const [id, T] of [['ia', A], ['ib', B]]) { put(id, 'v', Math.round(T.ink * 50) / 50, (e, v) => { e.style.setProperty('--v', v); e.classList.toggle('full', v >= 1); }); }
  const on = hasBall(), m = on ? 'on' : 'off'; put('pads', 'm', m, (e, v) => { e.dataset.m = v; $('ppass').lastElementChild.textContent = on ? 'تمرير' : 'تبديل'; $('pshoot').lastElementChild.textContent = on ? 'تسديد' : 'قطع'; $('prun').lastElementChild.textContent = 'ركض'; }); put('pshoot', 'r', on && A.ink >= 1, (e, v) => e.classList.toggle('ready', v));
}
const hasBall = () => { const b = sim.ball; return !!(b.o && b.o.t === 0) || !!(b.recv && b.recv.t === 0) || (sim.phase === 'restart' && sim.rs.t === 0); };

/* ------------------------------------------------------------------ input */
const held = {}, stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, edge = { a: false, b: false, bu: false };
const MOVE = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ShiftLeft: 'run', ShiftRight: 'run', KeyC: 'run', KeyL: 'run', KeyZ: 'a', KeyJ: 'a', KeyX: 'b', KeyK: 'b', Space: 'b' };
function press(k, on, src) { const w = held[k]; held[k] = on; if (on && !w) { if (k === 'a') edge.a = true; if (k === 'b') edge.b = true; } if (!on && w && k === 'b') edge.bu = true; }
addEventListener('keydown', e => { const k = MOVE[e.code]; if (state === 'play' || state === 'intro') { if (e.code === 'Escape' || e.code === 'KeyP') return pause(); if (k) { e.preventDefault(); if (touch) { touch = false; $('pads').hidden = true; $('stick').className = ''; delete G.dataset.touch; } if (e.repeat) return; if (replay && (k === 'a' || k === 'b')) return endReplay(); press(k, true); } } else if (state === 'pause' && e.code === 'Escape') resume(); });
addEventListener('keyup', e => { const k = MOVE[e.code]; if (k) press(k, false); }); addEventListener('blur', () => { for (const k in held) held[k] = false; stick.id = null; stick.x = stick.y = 0; if (state === 'play') pause(); });
document.addEventListener('visibilitychange', () => { au.suspend(document.hidden); if (document.hidden && state === 'play') pause(); });
addEventListener('pointerdown', e => { au.unlock(); if (e.pointerType === 'touch' && !touch) { touch = true; } if (touch) G.dataset.touch = 1; if (state === 'play' && touch) $('pads').hidden = false; }, true);
G.addEventListener('pointerdown', e => {
  if (state !== 'play' && state !== 'intro') return; if (e.target.closest('button')) return; if (replay) return endReplay(); if (!touch || stick.id !== null || e.clientX > innerWidth * .56) return; stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; const s = $('stick'); s.className = 'on'; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.firstChild.style.cssText = '';
});
addEventListener('pointermove', e => { if (e.pointerId !== stick.id) return; let x = e.clientX - stick.ox, y = e.clientY - stick.oy; const l = Math.hypot(x, y), m = 50; if (l > m) { x *= m / l; y *= m / l; } const i = $('stick').firstChild; i.style.setProperty('--x', x + 'px'); i.style.setProperty('--y', y + 'px'); stick.x = l < 9 ? 0 : x / m; stick.y = l < 9 ? 0 : y / m; });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; const s = $('stick'); s.className = 'idle'; s.style.left = s.style.top = ''; s.firstChild.style.cssText = ''; } });
for (const [id, k] of [['ppass', 'a'], ['pshoot', 'b'], ['prun', 'run']]) { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); if (replay) return endReplay(); try { b.setPointerCapture(e.pointerId); } catch { } press(k, true); b.classList.add('dn'); if (navigator.vibrate) try { navigator.vibrate(8); } catch { } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { press(k, false); b.classList.remove('dn'); }); b.addEventListener('contextmenu', e => e.preventDefault()); }
let padOld = []; function gamepad() { const g = [...(navigator.getGamepads?.() || [])].find(Boolean); if (!g) return null; const b = g.buttons.map(q => q.pressed), hit = i => b[i] && !padOld[i], up = i => !b[i] && padOld[i]; if (hit(0)) press('a', true); if (up(0)) press('a', false); if (hit(1) || hit(2)) press('b', true); if (up(1) || up(2)) press('b', false); if (hit(5) || hit(7)) press('run', true); if (up(5) || up(7)) press('run', false); if (hit(9)) state === 'play' ? pause() : state === 'pause' && resume(); padOld = b; const x = g.axes[0] + (b[15] ? 1 : 0) - (b[14] ? 1 : 0), y = g.axes[1] + (b[13] ? 1 : 0) - (b[12] ? 1 : 0); return Math.hypot(x, y) > .25 ? [x, y] : null; }
function readInput() {
  const i = sim.in, p = gamepad(); let x = (held.r ? 1 : 0) - (held.l ? 1 : 0) + stick.x, y = (held.d ? 1 : 0) - (held.u ? 1 : 0) + stick.y; if (p) { x += p[0]; y += p[1]; } const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } i.x = x; i.z = -y; i.sprint = !!held.run; i.b = !!held.b; if (edge.a) i.a = true; if (edge.b) i.bd = true; if (edge.bu) i.bu = true; edge.a = edge.b = edge.bu = false;
}

/* ------------------------------------------------------------------ what happens when things happen */
const now = () => V.t;
function events() {
  for (const e of sim.ev) {
    const b = sim.ball, quiet = demo; const P0 = (n, ...a) => quiet || au.play(n, ...a);
    if (e.k === 'pass') { P0('kick', .35); if (e.p.t === 0 && !demo) lastPass = now(); } else if (e.k === 'shot') { P0('kick', .5 + e.c * .5); V.burst(b.x, b.z, b.y + .1); V.puff(b.x, b.z, 5); au.crowd(quiet ? 0 : .55); if (e.sup) { V.shake = 9; stop = .06; V.splash(b.x, b.z, .3, KITS[e.p.t ? kitB : kitA].c, 26, 4, 1.4); } }
    else if (e.k === 'super') { slow = .34; if (!demo) { say('تسديدة اللون', { sm: 1, ms: 900, k: colour(e.p.t ? kitB : kitA) }); au.play('charge'); } }
    else if (e.k === 'bounce') { if (e.v > 1.6) P0('bounce', Math.min(1, e.v / 6)); } else if (e.k === 'gain') P0('touch'); else if (e.k === 'slide') { P0('slide'); V.puff(e.p.x, e.p.z, 6); }
    else if (e.k === 'tackle') { P0('tackle'); V.splash(e.o.x, e.o.z, .3, KITS[e.p.t ? kitB : kitA].c, 12, 2.4); V.shake = 3; stop = demo ? 0 : .05; } else if (e.k === 'knock' || e.k === 'block') { P0('tackle'); V.puff(e.p.x, e.p.z, 6); }
    else if (e.k === 'save' || e.k === 'catch') { P0('save'); P0('ooh'); V.splash(b.x, b.z, b.y, '#fff4cf', 9, 2.4); if (!demo) say(e.k === 'catch' ? 'أمسكها!' : 'تصدّي!', { sm: 1, ms: 750, k: colour(e.p.t ? kitB : kitA) }); stop = demo ? 0 : .05; }
    else if (e.k === 'post') { P0('post'); P0('ooh'); V.shake = 5; if (!demo) say('في القائم!', { sm: 1, ms: 800 }); } else if (e.k === 'full') { if (e.t === 0 && !demo) { au.play('full'); if (seen < 4) tip(touch ? ['فرشاتك امتلأت: اضغط «تسديد» مطولاً قرب المرمى'] : ['فرشاتك امتلأت: اضغط ', kbd('X'), ' مطولاً قرب المرمى']); } }
    else if (e.k === 'whistle') P0('whistle', e.n); else if (e.k === 'out' && !demo && e.kind === 'corner') say('ركنية', { sm: 1, ms: 700, k: colour(e.t ? kitB : kitA) });
    else if (e.k === 'goal') goal(e); else if (e.k === 'half') { if (demo) sim.nextHalf(); else card('half'); } else if (e.k === 'golden') { if (demo) sim.nextHalf(); else card('golden'); } else if (e.k === 'end') demo ? toMenu() : finish();
  } sim.ev.length = 0;
}
function goal(e) {
  const b = sim.ball, k = e.t ? kitB : kitA; goalT = 0; V.cheer = 3.6; V.shake = 8; V.splash(b.x, b.z, Math.max(.5, b.y), KITS[k].c, 44, 5, 1.7); V.splash(b.x, b.z, Math.max(.5, b.y), KITS[k].d, 14, 4, 1.2); V.stain(clamp(b.x * .82, -8, 8), 1.2 + Math.random() * 3, 0, e.t); watch = e.p; if (demo) return; stop = .09;
  au.play('net'); au.play('splash'); au.play('roar', e.t ? .45 : 1); if (!e.t) au.play('clap'); say(e.t ? 'هدف للخصم' : 'هدف!', { ms: 1700, sm: !!e.t, k: colour(k), sub: e.own ? 'بالخطأ في مرماه' : NAMES[e.t][e.p.i] }); const s = $(e.t ? 'sb' : 'sa'); hud(); s.classList.remove('pop'); void s.offsetWidth; s.classList.add('pop'); if (navigator.vibrate && !e.t) try { navigator.vibrate([30, 40, 60]); } catch { }
}
function card(k) { state = 'half'; $('tip').classList.remove('on'); const [A, B] = sim.teams; $('ht').textContent = k === 'half' ? 'نهاية الشوط الأول' : 'تعادل!'; $('hp').textContent = k === 'half' ? (A.score === B.score ? 'النتيجة متعادلة، وفي الشوط الثاني تتبادلان المرمى.' : A.score > B.score ? 'أنت متقدم. في الشوط الثاني تتبادلان المرمى.' : 'الخصم متقدم. في الشوط الثاني تتبادلان المرمى.') : 'الهدف القادم ينهي المباراة. هدف ذهبي.'; setTimeout(() => { if (state === 'half') show('half'); torn(); }, 700); }
function finish() {
  $('tip').classList.remove('on');
  state = 'over'; const [A, B] = sim.teams, win = A.score > B.score; au.play('roar', win ? 1 : .4); V.cheer = win ? 6 : 2; for (const p of sim.all) p.act = { k: (p.t === 0) === win ? 'joy' : 'sad', t: Math.random() * .3, d: 1e9 };
  $('et').textContent = win ? 'ربحت المباراة!' : 'فاز الخصم هذه المرة'; $('es').textContent = `${B.score} - ${A.score}`; $('ea').replaceChildren(blob(88, 88, KITS[kitA].c, { seed: 21 + kitA * 3 }), KITS[kitA].n); $('eb').replaceChildren(blob(88, 88, KITS[kitB].c, { seed: 21 + kitB * 3 }), KITS[kitB].n);
  const mine = sim.goals.filter(g => g.t === 0 && !g.own).reduce((o, g) => (o[NAMES[0][g.p.i]] = (o[NAMES[0][g.p.i]] || 0) + 1, o), {}); $('eg').textContent = Object.keys(mine).length ? 'أهدافك: ' + Object.entries(mine).map(([n, c]) => c > 1 ? `${n} ${c}` : n).join('، ') : 'لم تسجل هذه المرة. جرّب التسديد من مسافة أقرب.';
  const tp = A.st.poss + B.st.poss || 1, rows = [['تسديدات', A.st.shots, B.st.shots], ['تصديات', A.st.saves, B.st.saves], ['تمريرات وصلت', A.st.ok, B.st.ok], ['قطع الكرة', A.st.tackles, B.st.tackles], ['الاستحواذ', Math.round(A.st.poss / tp * 100), 100 - Math.round(A.st.poss / tp * 100), '%']];
  $('est').replaceChildren(...rows.map(([n, a, b, u = '']) => { const d = document.createElement('div'), t = document.createElement('dt'), x = document.createElement('dd'), y = document.createElement('dd'), i = document.createElement('i'); t.textContent = n; x.className = 'a'; x.textContent = a + u; y.className = 'b'; y.textContent = b + u; i.style.cssText = `--ka:${colour(kitA)};--kb:${colour(kitB)};--w:${a + b ? a / (a + b) * 100 : 0}%`; if (!(a + b)) i.style.setProperty('--kb', '#e6dbc2'); d.append(t, x, y, i); return d; })); setTimeout(() => { if (state === 'over') { show('end'); torn(); au.music('menu'); } }, 1900);
}
function pause() { if (state !== 'play') return; show('pause'); torn(); au.music('off'); } function resume() { show('play'); au.music('match'); last = 0; }
$('bpause').onclick = pause; $('bres').onclick = resume; $('bquit').onclick = $('bmenu').onclick = () => { au.play('ui'); toMenu(); torn(); }; $('bplay').onclick = $('bagain').onclick = () => { au.play('ok'); newMatch(); }; $('bhalf').onclick = () => { au.play('ok'); show('play'); sim.nextHalf(); hud(true); };
$('bhow').onclick = $('bhow2').onclick = () => { $('how').hidden = false; torn(); au.play('ui'); }; document.querySelector('[data-close]').onclick = () => { $('how').hidden = true; au.play('ui'); }; $('bsound').onclick = () => { sound = !sound; mem.set('snd', sound); au.setSound(sound); $('bsound').classList.toggle('off', !sound); };

/* ------------------------------------------------------------------ the loop */
function snap() { const b = sim.ball; return { ps: sim.all.map(p => pose(p, sim.time, b.o === p)), b: { x: b.x, y: b.y, z: b.z, a: b.a, vx: b.vx, net: b.net, held: !!b.o && b.o.i === 0 && !(b.o.act && b.o.act.k === 'kick'), o: !!b.o } }; }
function endReplay() { if (!replay) return; replay = null; V.trail = []; watch = null; $('say').replaceChildren(); if (sim.phase === 'goal') { sim.afterGoal(); V.fx = []; } }
let last = 0;
function loop(ts) { requestAnimationFrame(loop); const dt = Math.min(.05, last ? (ts - last) / 1000 : .016); last = ts; frame(dt); }
function frame(dt) {
  if (state === 'load') return; const run = state === 'play' || state === 'menu' || state === 'intro' || state === 'over'; if (state === 'intro') V.paint = Math.min(1, V.paint + dt / 1.7); else V.paint = 1; if (!run) { if (state === 'pause') dt = 0; }
  if (replay) return drawReplay(dt); let k = dt; if (stop > 0) { stop -= dt; k = dt * .04; } else if (slow > 0) { slow -= dt; k = dt * .28; }
  if (state === 'play') readInput(); if (state === 'play' || state === 'menu' || state === 'over') { acc += k; let n = 0; while (acc >= 1 / 60 && n++ < 5) { acc -= 1 / 60; if (state === 'over') for (const p of sim.all) p.act && (p.act.t += 1 / 60); else sim.step(1 / 60); events(); if (state === 'pause') break; } if (n >= 5) acc = 0; }
  const s = snap(), b = sim.ball; if (state === 'play' || state === 'menu') { if (b.shot) { V.mark(b, b.shot.t, b.shot.sup); } if (b.shot && b.shot.sup && Math.random() < .5) V.splash(b.x, b.z, b.y, KITS[b.shot.t ? kitB : kitA].c, 1, 1); }
  if (state === 'play') { hist.push(JSON.stringify(s)); if (hist.length > 200) hist.shift(); hud(); s.ctrl = sim.phase === 'goal' ? null : sim.ctrl; s.charge = sim.charge; s.ink = sim.teams[0].ink; if (b.o === sim.ctrl && b.o && !b.o.act) { s.mate = mate = sim.choose(b.o, sim.in.x, sim.in.z); } }
  let o = state === 'menu' && innerWidth > innerHeight ? { off: .19 } : {}; if (sim.phase === 'goal' && state !== 'over') { goalT += k; if (watch && goalT > .45) o = { focus: watch, zoom: 1.42, fast: 4 }; if (demo ? goalT > 2.6 : goalT > 2.7) { if (demo) { watch = null; sim.afterGoal(); } else { replay = { f: hist.splice(0).map(h => JSON.parse(h)), i: 0, t: sim.goals.at(-1).t }; const g = replay.f.findIndex(q => q.b.net); replay.g = g < 0 ? replay.f.length : g; replay.i = Math.max(0, replay.g - 95); replay.f.length = Math.min(replay.f.length, replay.g + 34); V.trail = []; say('إعادة', { sm: 1, ms: 700, k: '#2b2226' }); } } } else if (state === 'over') o = { zoom: 1.12 }; else watch = null;
  V.draw(s, dt || 1e-4, o);
}
function drawReplay(dt) { const r = replay, near = Math.abs(r.i - r.g) < 26; r.i += dt * 60 * (near ? .34 : .62); const i = Math.min(r.f.length - 1, r.i | 0), a = r.f[i], c = r.f[Math.min(r.f.length - 1, i + 1)], u = r.i - (r.i | 0), s = { ps: a.ps.map((p, j) => ({ ...p, x: p.x + (c.ps[j].x - p.x) * u, y: p.y + (c.ps[j].y - p.y) * u, z: p.z + (c.ps[j].z - p.z) * u })), b: { ...a.b, x: a.b.x + (c.b.x - a.b.x) * u, y: a.b.y + (c.b.y - a.b.y) * u, z: a.b.z + (c.b.z - a.b.z) * u } }; if (!a.b.o && !a.b.net) V.mark(s.b, r.t, true); if (a.b.net && !r.sp) { r.sp = 1; V.splash(s.b.x, s.b.z, Math.max(.4, s.b.y), KITS[r.t ? kitB : kitA].c, 34, 4.5, 1.6); au.play('net'); } V.draw(s, dt, { zoom: 1.22, focus: { x: s.b.x, z: s.b.z }, fast: 5, frame: 1 }); if (r.i >= r.f.length - 1) endReplay(); }
window.__game = { get sim() { return sim; }, get V() { return V; }, get state() { return state; }, frame, newMatch, set half(v) { half = v; }, kit: (a, b) => { kitA = a; kitB = b; sync(); dressUp(); }, toMenu };
boot();

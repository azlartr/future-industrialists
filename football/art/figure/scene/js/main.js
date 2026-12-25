import { Sim, P, U } from './sim.js';
import { SC } from './view.js';
import { View, pose } from './view.js';
import { Figures } from './fig3d.js'; import { KIDS3, THREE } from './kids3d.js'; import { IDLE } from './moves.js';
import { KITS, blob, load, loadTeam, loadFaces, wardrobe, sew, drop, portrait, jersey } from './art.js';
import { VENUES } from './teams.js';
import * as au from './audio.js';
const FRAME_MAX = 420, $ = id => document.getElementById(id), G = $('game'), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const names = k => KITS[k].kids.map(q => q[1]);
const mem = { get(k, d) { try { return JSON.parse(localStorage.getItem('paintpitch.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('paintpitch.' + k, JSON.stringify(v)); } catch { } } };
let V, sim, state = 'load', kitA = mem.get('team', 0), kitB = mem.get('rival', 2), place = mem.get('place', 0), worn = [0, 1], ball, level = mem.get('level', 0), sound = mem.get('snd', true), half = 90, acc = 0, slow = 0, stop = 0, hist = [], replay = null, goalT = 0, warned = false, watch = null, mate = null, seen = mem.get('seen', 0), touch = matchMedia('(pointer:coarse)').matches, demo = false, lastPass = 0;
if (!mem.get('alive', 0)) { kitA = 0; kitB = 2; mem.set('alive', 1); }   // the two teams that live first are the first ones everybody sees
const wear = {}, land = {}; const venue = v => land[v] ||= load(`img/places/${VENUES[v].id}.webp`).then(i => { if (!i) delete land[v]; return i; });
const outfit = (k, v) => wear[k + '.' + v] ||= wardrobe(KITS[k], Math.min(FRAME_MAX, Math.ceil(300 * (V ? V.k : 1) * 1.05)), VENUES[v]);

/* ------------------------------------------------------------------ screens */
const show = s => { state = s; G.dataset.s = s; for (const [id, on] of [['load', s === 'load'], ['menu', s === 'menu'], ['hud', s === 'play' || s === 'pause' || s === 'half'], ['pads', touch && (s === 'play')], ['map', s === 'play' || s === 'pause'], ['pause', s === 'pause'], ['half', s === 'half'], ['end', s === 'end']]) $(id).hidden = !on; layout(); if (s === 'play') $('stick').classList.toggle('idle', touch); else $('stick').className = ''; };
const paint = (el, color, w, h, o) => { el.querySelector(':scope>canvas')?.remove(); const c = blob(w, h, color, o); c.setAttribute('aria-hidden', 'true'); el.prepend(c); };
let sayT = 0; function say(t, o = {}) { const d = document.createElement('div'); d.textContent = t; if (o.sm) d.className = 'sm'; if (o.k) d.style.setProperty('--k', o.k); if (o.sub) { const s = document.createElement('small'); s.textContent = o.sub; d.append(s); } $('say').replaceChildren(d); clearTimeout(sayT); sayT = setTimeout(() => { d.classList.add('out'); sayT = setTimeout(() => d.remove(), 300); }, o.ms || 1100); }
let tipT = 0; function tip(html, ms = 4200) { const e = $('tip'); e.replaceChildren(...html); e.classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => e.classList.remove('on'), ms); }
const kbd = t => { const k = document.createElement('kbd'); k.textContent = t; return k; };
const colour = k => KITS[k].id === 'coconut' ? '#7a5236' : KITS[k].c;

const shirt = (k, w = 160) => { const c = jersey(KITS[k], w); c.setAttribute('aria-hidden', 'true'); return c; };
function shirts(box, get, set, other) {
  KITS.forEach((k, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'radio'); const s = document.createElement('span'); s.textContent = k.n; b.append(shirt(i), s); b.onclick = () => { if (i === other()) return; set(i); au.play('ui'); sync(); dressUp(); }; box.append(b); });
  return () => [...box.children].forEach((b, i) => { b.setAttribute('aria-checked', i === get()); b.disabled = i === other(); });
}
function places(box) {
  VENUES.forEach((v, i) => { const b = document.createElement('button'), m = new Image(), s = document.createElement('span'); b.type = 'button'; b.setAttribute('role', 'radio'); m.src = `img/places/${v.id}-s.webp`; m.alt = ''; s.textContent = v.n; b.append(m, s); b.onclick = () => { place = i; au.play('ui'); sync(); dressUp(); }; box.append(b); });
  return () => { [...box.children].forEach((b, i) => b.setAttribute('aria-checked', i === place)); $('vd').textContent = VENUES[place].d; };
}
/* the five children of the chosen team in their kit, tallest detail first: who they are */
function living(k) { if (!F3 || !THREE.has(KITS[k].id) || !KITS[k].kids.every(q => F3.figs[q[0]])) return null; const old = F3.cell; F3.cell = 0; F3.fit(400); F3.begin(); const P = KITS[k].kids.map(([id], i) => F3.put(id, IDLE(1 + i * 1.7), 24 - i * 9, { down: 9, span: 2.86 })); F3.shot(); const out = P.map(p => { const c = document.createElement('canvas'); c.width = c.height = F3.cell; c.getContext('2d').drawImage(F3.pic, p[0], p[1], p[2], p[3], 0, 0, F3.cell, F3.cell); return c; }); F3.cell = 0; F3.fit(old); return out; }
function five() {
  const k = KITS[kitA], w = 300, n = names(kitA); const L = living(kitA); $('five').replaceChildren(...portrait(k, w * 1.075).map((p, i) => { const f = document.createElement('figure'), c = document.createElement('canvas'), t = document.createElement('figcaption'); c.width = w * .5; c.height = w; if (L) { const S = w * 1.21; c.getContext('2d').drawImage(L[i], c.width / 2 - S / 2, w - 8 - S * .8, S, S); } else if (p) { const S = w * 1.075, x = c.getContext('2d'); x.drawImage(p.c, c.width / 2 - .47 * S + p.x * S, w - 6 - .911 * S + p.y * S, p.w * S, p.h * S); } t.textContent = n[i]; if (!i) { const e = document.createElement('small'); e.textContent = 'في المرمى'; t.append(e); } f.append(c, t); return f; }));
}
let syncA, syncB, syncV; const sync = () => { syncA(); syncB(); syncV(); five(); [...$('lv').children].forEach((b, i) => b.setAttribute('aria-checked', i === level)); };
/* living players, where both teams have them and the device can draw them; if not, the painted ones play */
let F3 = null; try { F3 = new Figures(256, 5, 4); F3.low = !!mem.get('low', 0) && !Figures.any; } catch { }
const wake = async k => { if (!F3 || !THREE.has(KITS[k].id)) return null; try { return await Promise.all(KITS[k].kids.map(async ([id], i) => { if (!F3.figs[id]) await F3.child(id, { ...KIDS3[id], head: id, kit: KITS[k].id, gk: !i }); return id; })); } catch { return null; } };
const alive = async (a, b) => { const w = await Promise.all([wake(a), wake(b)]); return w[0] && w[1] ? w : null; };
/* put the chosen teams and stadium on the pitch as soon as their pictures are here; a newer choice wins */
let turn = 0, ready = Promise.resolve(); const suit = (a, b, v, pano, who) => { worn = [a, b]; V.three(F3, who); V.dress = [outfit(a, v), outfit(b, v)]; for (const k in wear) if (k !== a + '.' + v && k !== b + '.' + v) { drop(wear[k]); delete wear[k]; } if (V.venue !== VENUES[v]) V.place(pano, VENUES[v]); V.kits(KITS[a], KITS[b]); V.who = [names(a), names(b)]; V.ink2 = [KITS[a].d, KITS[b].d]; cast(); five(); };
/* too slow for this device? first without the long shadows and in a coarser size, then the painted children take over */
let slowT = 0, okT = 0; const pace = dt => { if (!V.f3 || Figures.any || document.hidden) return; if (dt > .034) slowT += dt; else okT += dt; if (slowT + okT < 2.5) return; if (slowT > okT * 2) { if (F3.low) { V.f3 = null; THREE.clear(); five(); } else { F3.low = true; mem.set('low', 1); } } slowT = okT = 0; };
const cast = () => { if (sim) for (const p of sim.all) p.c = KITS[worn[p.t]].kids[p.i][0]; };
const dressUp = () => { mem.set('team', kitA); mem.set('rival', kitB); mem.set('place', place); const n = ++turn, a = kitA, b = kitB, v = place; return ready = Promise.all([venue(v), loadTeam(a), loadTeam(b), alive(a, b)]).then(([pano, , , who]) => { if (n !== turn) return ready; if (!pano) { if (v) { place = 0; sync(); return dressUp(); } return; } suit(a, b, v, pano, who); }); };

function boot() {
  let n = 0; const T = 5, tick = i => { n++; $('bar').style.width = Math.round(n / T * 100) + '%'; return i; };
  if (!KITS[kitA]) kitA = 0; if (!KITS[kitB] || kitA === kitB) kitB = (kitA + 1) % KITS.length; if (!VENUES[place]) place = 0;
  Promise.all([venue(place).then(i => i || venue(place = 0)).then(tick), load('img/ball.webp').then(tick), loadFaces().then(tick), loadTeam(kitA).then(tick), loadTeam(kitB).then(tick), document.fonts.load('700 40px Zain', 'ملعب').catch(() => 0), alive(kitA, kitB)]).then(([pano, b, , , , , who]) => {
    if (!pano || !b) { $('loadt').textContent = 'لم تصل الرسومات. تأكد من الاتصال ثم أعد فتح الصفحة.'; return; }
    ball = b; V = new View($('c'), pano, ball); syncA = shirts($('pa'), () => kitA, v => { if (v === kitB) kitB = kitA; kitA = v; }, () => -1); syncB = shirts($('pb'), () => kitB, v => kitB = v, () => kitA); syncV = places($('pv')); [...$('lv').children].forEach((b, i) => { paint(b, ['#4f9a45', '#e08a1c', '#c8322f'][i], 260, 104, { shape: 'bar', seed: 40 + i }); b.setAttribute('role', 'radio'); b.onclick = () => { level = i; mem.set('level', i); au.play('ui'); sync(); }; }); sync();
    suit(kitA, kitB, place, pano, who); for (const b of document.querySelectorAll('.cta')) paint(b, '#c8322f', 420, 150, { shape: 'bar', seed: b.id.length + 4 });
    paint($('pshoot'), '#c8322f', 280, 280, { seed: 5, drops: 9 }); paint($('ppass'), '#e2821e', 220, 220, { seed: 8, drops: 7 }); paint($('pthru'), '#2f7f7a', 220, 220, { seed: 13, drops: 7 }); paint($('plob'), '#7d4d98', 220, 220, { seed: 21, drops: 7 }); paint($('ptrick'), '#3f8f4c', 190, 190, { seed: 34, drops: 6 }); torn(); $('bsound').classList.toggle('off', !sound); au.setSound(sound);
    addEventListener('resize', () => { layout(); torn(); }); toMenu(); requestAnimationFrame(loop); window.__ready = true; au.preload();
  });
}
const step = n => { $('m1').hidden = n !== 1; $('m2').hidden = n !== 2; torn(); };
/* torn paper edges, cut to each sheet's own size */
function torn() { let s = 5; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (const e of document.querySelectorAll('.sheet,.card,#score,#c')) { const n = e.id === 'score' ? 16 : 26, k = e.id === 'score' ? 1 : 1, p = []; const j = q => (R() * q).toFixed(2); for (let i = 0; i <= n; i++) p.push(`${i / n * 100}% ${j(7 * k)}px`); for (let i = 1; i <= n; i++) p.push(`calc(100% - ${j(7 * k)}px) ${i / n * 100}%`); for (let i = n - 1; i >= 0; i--) p.push(`${i / n * 100}% calc(100% - ${j(7 * k)}px)`); for (let i = n - 1; i > 0; i--) p.push(`${j(7 * k)}px ${i / n * 100}%`); e.style.setProperty('--torn', `polygon(${p.join()})`); } }

function toMenu(n = 1) { demo = true; V.names = 0; sim = new Sim({ user: -1, level: 1, half: 1e9 }); cast(); sim.start(); hist = []; replay = null; watch = null; V.stains = []; V.paint = 1; au.music('menu', VENUES[place].id); $('say').replaceChildren(); $('tip').classList.remove('on'); show('menu'); step(n); }
let starting = false; async function newMatch() {
  if (starting) return; starting = true; const wait = setTimeout(() => say('الفريقان في الطريق', { sm: 1, ms: 9e3 }), 350); await dressUp(); clearTimeout(wait); $('say').replaceChildren(); starting = false;
  demo = false; sim = new Sim({ user: 0, level, half, turf: VENUES[place].id }); cast(); V.stains = []; V.sway = 0; hist = []; replay = null; watch = null; V.trail = []; V.fx = []; V.paint = 0; V.cam = 0; V.cy = V.pr(0, P.D / 2)[1]; V.names = 4.2; warned = false; G.style.setProperty('--mine', colour(kitA)); for (const k of Object.keys(held)) held[k] = false;
  for (const [id, k] of [['ta', kitA], ['tb', kitB]]) { const s = document.createElement('span'); s.textContent = KITS[k].n; const c = shirt(k, 64); id === 'ta' ? $(id).replaceChildren(c, s) : $(id).replaceChildren(s, c); } $('ia').style.setProperty('--k', colour(kitA)); $('ib').style.setProperty('--k', colour(kitB));
  hud(true); show('play'); torn(); au.music('match', VENUES[place].id); say(KITS[kitA].n + ' ضد ' + KITS[kitB].n, { sm: 1, ms: 1500, k: colour(kitA), sub: place ? VENUES[place].d : '' }); state = 'intro'; setTimeout(() => { if (state === 'intro') { state = 'play'; sim.start(); V.attack(sim.teams[0].dir); nextTip = now() + (seen < 2 ? 12 : 5); if (seen < 2) coach(); mem.set('seen', ++seen); } }, 1900);
}
function coach() { touch ? tip(['حرّك بإصبعك اليسار، وادفع العصا للآخر لتركض'], 5200) : tip([kbd('↑↓←→'), 'حركة  ', kbd('Z'), 'تمرير  ', kbd('X'), 'تسديد  ', kbd('C'), 'بينية  ', kbd('V'), 'عالية  ', kbd('المسافة'), 'مراوغة  ', kbd('Shift'), 'ركض'], 8000); }
let hv = {}; const put = (id, k, v, f) => { if (hv[id + k] === v) return; hv[id + k] = v; f($(id), v); };
function hud(force) {
  if (force) hv = {}; const [A, B] = sim.teams, left = Math.max(0, Math.ceil(sim.half - sim.clock)), ct = sim.so ? 'ترجيح' : `${left / 60 | 0}:${String(left % 60).padStart(2, '0')}`, set = (e, v) => { e.textContent = v; };
  put('sa', 't', A.score, set); put('sb', 't', B.score, set); put('clock', 't', ct, set); put('clock', 'h', left <= 10 || !!sim.so, (e, v) => e.classList.toggle('hot', v)); for (const [id, T] of [['ia', A], ['ib', B]]) { put(id, 'v', Math.round(T.ink * 50) / 50, (e, v) => { e.style.setProperty('--v', v); e.classList.toggle('full', v >= 1); }); }
  put('so', 'r', sim.so ? sim.so.res.map(r => r.map(q => q ? 1 : 0).join('')).join('-') + '.' + sim.so.t : '', (e, v) => { e.hidden = !v; if (!v) return; e.replaceChildren(...sim.so.res.map((r, t) => { const g = document.createElement('span'); g.style.setProperty('--k', colour(t ? kitB : kitA)); for (let i = 0; i < Math.max(3, r.length + (sim.so.t === t && r.length >= 3 ? 1 : 0)); i++) { const d = document.createElement('i'); d.className = r[i] === undefined ? '' : r[i] ? 'ok' : 'no'; g.append(d); } return g; })); });
  const thr = sim.phase === 'restart' && sim.rs.kind === 'throw' && sim.rs.t === 0, on = hasBall(), m = thr ? 'throw' : on ? 'on' : 'off'; put('pads', 'm', m, (e, v) => { e.dataset.m = v === 'off' ? v : 'on'; $('ppass').lastElementChild.textContent = thr ? 'ارمِ' : on ? 'تمرير' : 'تبديل'; $('pshoot').lastElementChild.textContent = thr ? 'بعيدة' : on ? 'تسديد' : 'زحلقة'; $('pthru').lastElementChild.textContent = thr ? 'بعيدة' : on ? 'بينية' : 'ضغط'; $('ptrick').hidden = v !== 'on'; }); const cr = on && sim.ball.o?.t === 0 && sim.wide(sim.ball.o); put('plob', 'x', thr ? 'بعيدة' : on ? cr ? 'عرضية' : 'عالية' : 'الحارس', (e, v) => { e.lastElementChild.textContent = v; }); put('pshoot', 'r', on && A.ink >= 1, (e, v) => e.classList.toggle('ready', v));
}
const hasBall = () => { const b = sim.ball; return !!(b.o && b.o.t === 0) || !!(b.recv && b.recv.t === 0) || (sim.phase === 'restart' && sim.rs.t === 0); };

/* ------------------------------------------------------------------ input */
const held = {}, stick = { id: null, x: 0, y: 0, ox: 0, oy: 0, run: false }, edge = { a: false, b: false, c: false, v: false, f: false, bu: false };
const MOVE = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ShiftLeft: 'run', ShiftRight: 'run', KeyC: 'c', KeyL: 'c', KeyZ: 'a', KeyJ: 'a', KeyX: 'b', KeyK: 'b', KeyV: 'v', KeyI: 'v', Space: 'f' };
function press(k, on, src) { const w = held[k]; held[k] = on; if (on && !w && k in edge) edge[k] = true; if (!on && w && k === 'b') edge.bu = true; }
addEventListener('keydown', e => { const k = MOVE[e.code]; if (state === 'play' || state === 'intro') { if (e.code === 'Escape' || e.code === 'KeyP') return pause(); if (k) { e.preventDefault(); if (touch) { touch = false; layout(); $('pads').hidden = true; $('stick').className = ''; delete G.dataset.touch; } if (e.repeat) return; if (replay && k in edge) return endReplay(); press(k, true); } } else if (state === 'pause' && e.code === 'Escape') resume(); });
addEventListener('keyup', e => { const k = MOVE[e.code]; if (k) press(k, false); }); addEventListener('blur', () => { for (const k in held) held[k] = false; stick.id = null; stick.x = stick.y = 0; stick.run = false; if (state === 'play') pause(); });
document.addEventListener('visibilitychange', () => { au.suspend(document.hidden); if (document.hidden && state === 'play') pause(); });
addEventListener('pointerdown', e => { au.unlock(); if (e.pointerType === 'touch' && !touch) { touch = true; layout(); } if (touch) G.dataset.touch = 1; if (state === 'play' && touch) $('pads').hidden = false; }, true);
/* a place on the screen, also when the stage lies on its side */
const at = e => turned ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY], thumbs = {};
G.addEventListener('pointerdown', e => {
  if (state !== 'play' && state !== 'intro') return; if (e.target.closest('button')) return; if (replay) return endReplay(); if (!touch) return; const [x, y] = at(e);
  if (x > G.clientWidth * .5) {   // the right half belongs to the buttons: the nearest one answers
    const d = id => { const r = $(id).getBoundingClientRect(); return Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY) / r.width; }, id = Object.keys(PAD).filter(i => !$(i).hidden).sort((a, b) => d(a) - d(b))[0]; if (state === 'play' && d(id) < 1.5) { thumbs[e.pointerId] = id; thumb(id, true); } return;
  }
  if (stick.id !== null) return; stick.id = e.pointerId; stick.ox = x; stick.oy = y; const s = $('stick'); s.className = 'on'; s.style.left = x + 'px'; s.style.top = y + 'px'; s.firstChild.style.cssText = '';
});
/* full speed at half the way, a sprint at the rim, and the ring follows a thumb that goes further, so turning back is instant */
addEventListener('pointermove', e => {
  if (e.pointerId !== stick.id) return; const [X, Y] = at(e), m = 46, s = $('stick'), i = s.firstChild; let x = X - stick.ox, y = Y - stick.oy; const l = Math.hypot(x, y); if (l > m) { const k = 1 - m / l; stick.ox += x * k; stick.oy += y * k; x *= m / l; y *= m / l; s.style.left = stick.ox + 'px'; s.style.top = stick.oy + 'px'; }
  i.style.setProperty('--x', x + 'px'); i.style.setProperty('--y', y + 'px'); const v = l < 7 ? 0 : Math.min(1, .5 + (l - 7) / 34), q = l || 1; stick.x = x / Math.min(q, m) * v; stick.y = y / Math.min(q, m) * v; stick.run = l > m * .86; s.classList.toggle('run', stick.run);
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { const b = thumbs[e.pointerId]; if (b) { delete thumbs[e.pointerId]; thumb(b, false); } if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; stick.run = false; const s = $('stick'); s.className = 'idle'; s.style.left = s.style.top = ''; s.firstChild.style.cssText = ''; } });
const PAD = { ppass: 'a', pthru: 'c', pshoot: 'b', plob: 'v', ptrick: 'f' }, thumb = (id, on) => { press(PAD[id], on); $(id).classList.toggle('dn', on); if (on && navigator.vibrate) try { navigator.vibrate(8); } catch { } };
for (const id in PAD) { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); if (replay) return endReplay(); try { b.setPointerCapture(e.pointerId); } catch { } thumb(id, true); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { if (b.classList.contains('dn')) thumb(id, false); }); b.addEventListener('contextmenu', e => e.preventDefault()); }
/* a phone held upright can lie the whole game on its side, also where the screen itself will not turn */
let turned = false, side = false; function layout() {
  const tall = innerHeight > innerWidth, S = $('stage'), can = touch && tall; turned = can && side; S.classList.toggle('turn', turned); S.style.cssText = turned ? `width:${innerHeight}px;height:${innerWidth}px;transform:translateX(${innerWidth}px) rotate(90deg)` : ''; $('bturn').hidden = !(can && (state === 'play' || state === 'intro')); $('bturn').lastElementChild.textContent = turned ? 'بالطول' : 'العب بالعرض'; V && V.resize();
}
$('bturn').onclick = () => { side = !turned; au.play('ui'); layout(); torn(); if (turned) say('اقلب جوالك', { sm: 1, ms: 1500 }); };
let padOld = []; function gamepad() { const g = [...(navigator.getGamepads?.() || [])].find(Boolean); if (!g) return null; const b = g.buttons.map(q => q.pressed), hit = i => b[i] && !padOld[i], up = i => !b[i] && padOld[i]; if (hit(0)) press('a', true); if (up(0)) press('a', false); if (hit(2)) press('b', true); if (up(2)) press('b', false); if (hit(1)) press('v', true); if (up(1)) press('v', false); if (hit(4) || hit(6)) press('f', true); if (up(4) || up(6)) press('f', false); if (hit(3)) press('c', true); if (up(3)) press('c', false); if (hit(5) || hit(7)) press('run', true); if (up(5) || up(7)) press('run', false); if (hit(9)) state === 'play' ? pause() : state === 'pause' && resume(); padOld = b; const x = g.axes[0] + (b[15] ? 1 : 0) - (b[14] ? 1 : 0), y = g.axes[1] + (b[13] ? 1 : 0) - (b[12] ? 1 : 0); return Math.hypot(x, y) > .25 ? [x, y] : null; }
function readInput() {
  const i = sim.in, p = gamepad(); let x = (held.r ? 1 : 0) - (held.l ? 1 : 0) + stick.x, y = (held.d ? 1 : 0) - (held.u ? 1 : 0) + stick.y; if (p) { x += p[0]; y += p[1]; } const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const c = sim.ctrl; [i.x, i.z] = c ? V.dir(c.x, c.z, x, -y) : [x, -y]; i.sprint = !!held.run || stick.run; i.b = !!held.b; for (const k of ['a', 'c', 'v', 'f']) { i[k + 'h'] = !!held[k]; if (edge[k]) i[k] = true; } if (edge.b) i.bd = true; if (edge.bu) i.bu = true; for (const k in edge) edge[k] = false; learn();
}

/* ------------------------------------------------------------------ what happens when things happen */
const now = () => V.t;
function events() {
  for (const e of sim.ev) {
    const b = sim.ball, quiet = demo; const P0 = (n, ...a) => quiet || au.play(n, ...a); au.at((V.pr(b.x, b.z)[0] - V.cam) / (V.W / 2 / V.zoom));
    if (e.k === 'pass') { P0('kick', .35); if (e.p.t === 0 && !demo) lastPass = now(); } else if (e.k === 'shot') { P0('shot', e.sup ? 1 : .35 + e.c * .6); V.burst(b.x, b.z, b.y + .1); V.puff(b.x, b.z, 5); au.crowd(quiet ? 0 : .55); if (e.sup) { V.shake = 9; stop = .06; V.splash(b.x, b.z, .3, KITS[e.p.t ? kitB : kitA].c, 26, 4, 1.4); } }
    else if (e.k === 'lob') { P0('kick', .7); if (e.p.t === 0 && !demo) lastPass = now(); if (e.cross && !quiet) au.crowd(.5); } else if (e.k === 'head') { P0('bounce', .9); P0('kick', .1); V.puff(b.x, b.z, 3); if (e.go === 'shot' && !demo) say('ضربة رأس!', { sm: 1, ms: 700, k: colour(e.p.t ? kitB : kitA) }); }
    else if (e.k === 'trick') { P0('touch'); V.puff(e.p.x, e.p.z, 5); if (e.hit && e.p.t === 0 && !demo) { P0('clap', .35); say('مراوغة!', { sm: 1, ms: 600, k: colour(kitA) }); } }
    else if (e.k === 'super') { slow = .34; if (!demo) { say('تسديدة اللون', { sm: 1, ms: 900, k: colour(e.p.t ? kitB : kitA) }); au.play('charge'); } }
    else if (e.k === 'bounce') { if (e.v > 1.6) P0('bounce', Math.min(1, e.v / 6)); } else if (e.k === 'through') { P0('kick', .55); if (e.p.t === 0 && !demo) { lastPass = now(); au.crowd(.4); } } else if (e.k === 'gain') { P0('touch'); if (e.p.t && e.p.i && !demo && !warned && seen < 5) { warned = true; tip(['التصق بصاحب الكرة لحظة لتأخذها منه'], 3800); } } else if (e.k === 'slide') { P0('slide'); V.puff(e.p.x, e.p.z, 6); }
    else if (e.k === 'tackle') { P0('tackle'); V.splash(e.o.x, e.o.z, .3, KITS[e.p.t ? kitB : kitA].c, 12, 2.4); V.shake = 3; stop = demo ? 0 : .05; } else if (e.k === 'knock' || e.k === 'block') { P0('tackle'); V.puff(e.p.x, e.p.z, 6); }
    else if (e.k === 'save' || e.k === 'catch') { P0('save'); if (Math.abs(b.x) > P.L * .6) P0('ooh'); if (e.p.t === 0) P0('clap', .5); V.splash(b.x, b.z, b.y, '#fff4cf', 9, 2.4); if (!demo) say(e.k === 'catch' ? 'أمسكها!' : 'تصدّي!', { sm: 1, ms: 750, k: colour(e.p.t ? kitB : kitA) }); stop = demo ? 0 : .05; }
    else if (e.k === 'post') { P0('post'); P0('ooh'); V.shake = 5; if (!demo) say('في القائم!', { sm: 1, ms: 800 }); } else if (e.k === 'full') { if (e.t === 0 && !demo) { au.play('full'); if (seen < 4) tip(touch ? ['فرشاتك امتلأت: اضغط «تسديد» مطولاً قرب المرمى'] : ['فرشاتك امتلأت: اضغط ', kbd('X'), ' مطولاً قرب المرمى']); } }
    else if (e.k === 'whistle') P0('whistle', e.n); else if (e.k === 'out') { if (!demo) say(CALL[e.kind], { sm: 1, ms: 1000, k: colour(e.t ? kitB : kitA), sub: e.t ? 'للخصم' : 'لك' }); } else if (e.k === 'foul') foul(e); else if (e.k === 'restart') { if (!demo) guide(e); } else if (e.k === 'so') shot11(e);
    else if (e.k === 'goal') goal(e); else if (e.k === 'half') { if (demo) sim.nextHalf(); else card('half'); } else if (e.k === 'shootout') { if (demo) sim.nextHalf(); else card('so'); } else if (e.k === 'end') demo ? toMenu() : finish();
  } sim.ev.length = 0; footsteps();
}
/* the referee: every call is written on the screen, with who gets the ball */
const CALL = { throw: 'رمية تماس', corner: 'ركنية', goalkick: 'ركلة مرمى' };
function foul(e) {
  V.puff(e.o.x, e.o.z, 6); V.shake = 3; if (e.card) V.book(e.p, e.card === 'red'); if (demo) return; au.play('ooh'); const mine = e.o.t === 0;
  say(e.pen ? 'ركلة جزاء!' : e.card === 'red' ? 'بطاقة حمراء' : e.card ? 'بطاقة صفراء' : 'خطأ', { sm: !e.pen, ms: 1700, k: e.card === 'red' ? '#d8262c' : e.card && !e.pen ? '#b98a00' : colour(mine ? kitA : kitB), sub: (e.card === 'red' ? names(e.p.t ? kitB : kitA)[e.p.i] + ' خارج الملعب. ' : '') + (e.pen ? (mine ? 'لك' : 'للخصم') : mine ? 'ركلة حرة لك' : 'ركلة حرة للخصم') });
}
/* what to do now: said the first times, and always at a penalty */
const told = mem.get('told', {}); function guide(e) {
  const k = e.kind + (e.t ? '-' : ''), T = { penalty: touch ? 'اختر الزاوية بالعصا، ثم «تسديد»' : ['اختر الزاوية بالسهم ', kbd('↑'), ' أو ', kbd('↓'), '، ثم ', kbd('X')], 'penalty-': touch ? 'أنت الحارس: ادفع العصا لفوق أو لتحت لتقفز' : ['أنت الحارس: ', kbd('↑'), ' أو ', kbd('↓'), ' لتقفز'], freekick: touch ? 'ركلة حرة: «تمرير» أو «تسديد»' : ['ركلة حرة: ', kbd('Z'), ' تمرير، ', kbd('X'), ' تسديد'], throw: touch ? 'وجّه نحو زميلك، ثم «تمرير»' : ['وجّه نحو زميلك، ثم ', kbd('Z')], corner: touch ? '«بينية» ترفع الكرة أمام المرمى' : [kbd('C'), ' ترفع الكرة أمام المرمى'] }[k]; if (!T) return;
  if (!k.startsWith('penalty')) { if ((told[k] || 0) >= 3) return; told[k] = (told[k] || 0) + 1; mem.set('told', told); } tip([].concat(T), k.startsWith('penalty') ? 5200 : 3200);
}
/* the finer things, each told where it helps and only the first times: who is on you, the cross from the wing, the header under a high ball */
let nextTip = 0; function learn() {
  const p = sim.ctrl, b = sim.ball; if (sim.phase !== 'play' || !p || now() < nextTip || $('tip').classList.contains('on')) return; const near = sim.teams[1].ps.some(q => q.i && !q.off && Math.hypot(q.x - p.x, q.z - p.z) < 1.8);
  const k = b.o === p ? sim.wide(p) ? 'cross' : near ? 'trick' : 'far' : !b.o && b.land && b.recv === p && Math.abs(p.x) > P.L * .6 ? 'head' : null; if (!k || (told[k] || 0) >= 2) return;
  told[k] = (told[k] || 0) + 1; mem.set('told', told); nextTip = now() + 14; tip([].concat({ cross: touch ? '«عرضية» ترفع الكرة أمام المرمى، ثم «تسديد» لضربة رأس' : [kbd('V'), ' عرضية أمام المرمى، ثم ', kbd('X'), ' ضربة رأس'], trick: touch ? 'زر «مراوغة» يمرّرك من أمام الخصم' : [kbd('المسافة'), ' مع اتجاه: مراوغة الخصم'], far: touch ? 'اضغط «تمرير» أطول لتصل الكرة أبعد' : ['اضغط ', kbd('Z'), ' أطول لتصل الكرة أبعد'], head: touch ? 'اضغط «تسديد» والكرة في الهواء' : ['اضغط ', kbd('X'), ' والكرة في الهواء'] }[k]), 3600);
}
/* one kick of the shoot-out */
function shot11(e) { const b = sim.ball, k = e.t ? kitB : kitA; hud(); if (e.ok) { V.cheer = 2; V.shake = 6; V.splash(b.x, b.z, Math.max(.5, b.y), KITS[k].c, 30, 4.5, 1.5); } if (demo) return; au.play(e.ok ? 'net' : 'ooh'); if (e.ok && !e.t) au.play('roar', .8); say(e.ok ? 'سجّل!' : 'ضاعت!', { sm: 1, ms: 1200, k: colour(k), sub: names(k)[e.p.i] }); $('tip').classList.remove('on'); }
/* the player's own running, and how near the ball is to a goal: the stands get louder there */
let ran = 0; function footsteps() { const p = sim.ctrl, b = sim.ball; au.tension(state === 'play' && !demo ? clamp((Math.abs(b.x) - P.L * .3) / (P.L * .6), 0, 1) : 0); if (demo || state !== 'play' || !p) return; const v = Math.hypot(p.vx || 0, p.vz || 0); if (v < 1) { ran = .5; return; } ran += v / 60; if (ran > 1.05) { ran = 0; au.play('step', v > 4.6 ? .34 : .22); } }
function goal(e) {
  const b = sim.ball, k = e.t ? kitB : kitA; goalT = 0; V.cheer = 3.6; V.shake = 8; V.splash(b.x, b.z, Math.max(.5, b.y), KITS[k].c, 44, 5, 1.7); V.splash(b.x, b.z, Math.max(.5, b.y), KITS[k].d, 14, 4, 1.2); V.stain(clamp(b.x * .82, -P.L * .84, P.L * .84), P.D * (.18 + Math.random() * .3), 0, e.t); watch = e.p; if (demo) return; stop = .09;
  au.play('net'); au.play('splash'); if (e.t) au.play('aww'); else { au.play('roar', 1); au.play('clap'); } say(e.t ? 'هدف للخصم' : 'هدف!', { ms: 1700, sm: !!e.t, k: colour(k), sub: e.own ? 'بالخطأ في مرماه' : names(e.t ? kitB : kitA)[e.p.i] }); const s = $(e.t ? 'sb' : 'sa'); hud(); s.classList.remove('pop'); void s.offsetWidth; s.classList.add('pop'); if (navigator.vibrate && !e.t) try { navigator.vibrate([30, 40, 60]); } catch { }
}
function card(k) { state = 'half'; $('tip').classList.remove('on'); const [A, B] = sim.teams; $('ht').textContent = k === 'half' ? 'نهاية الشوط الأول' : 'ركلات الترجيح'; $('hp').textContent = k === 'half' ? (A.score === B.score ? 'النتيجة متعادلة، وفي الشوط الثاني تتبادلان المرمى.' : A.score > B.score ? 'أنت متقدم. في الشوط الثاني تتبادلان المرمى.' : 'الخصم متقدم. في الشوط الثاني تتبادلان المرمى.') : 'تعادلتما. ثلاث ركلات لكل فريق، وإذا بقي التعادل فركلة لكل فريق حتى يخطئ أحدهما.'; setTimeout(() => { if (state === 'half') show('half'); torn(); }, 700); }
function finish() {
  $('tip').classList.remove('on');
  state = 'over'; const [A, B] = sim.teams, win = sim.winner === 0, pen = sim.so && sim.so.res.map(r => r.filter(Boolean).length); if (win) au.play('roar', 1); else au.play('aww'); au.play('clap', win ? 1 : .6); V.cheer = win ? 6 : 2; for (const p of sim.all) p.act = { k: (p.t === 0) === win ? 'joy' : 'sad', t: Math.random() * .3, d: 1e9 };
  $('et').textContent = win ? 'ربحت المباراة!' : 'فاز الخصم هذه المرة'; $('es').textContent = `${B.score} - ${A.score}`; if (pen) { const q = document.createElement('small'); q.textContent = `بالترجيح ${pen[1]} - ${pen[0]}`; $('es').append(q); } $('ea').replaceChildren(shirt(kitA, 120), KITS[kitA].n); $('eb').replaceChildren(shirt(kitB, 120), KITS[kitB].n);
  const mine = sim.goals.filter(g => g.t === 0 && !g.own).reduce((o, g) => (o[names(kitA)[g.p.i]] = (o[names(kitA)[g.p.i]] || 0) + 1, o), {}); $('eg').textContent = Object.keys(mine).length ? 'أهدافك: ' + Object.entries(mine).map(([n, c]) => c > 1 ? `${n} ${c}` : n).join('، ') : 'لم تسجل هذه المرة. جرّب التسديد من مسافة أقرب.';
  const tp = A.st.poss + B.st.poss || 1, rows = [['تسديدات', A.st.shots, B.st.shots], ['تصديات', A.st.saves, B.st.saves], ['تمريرات وصلت', A.st.ok, B.st.ok], ['قطع الكرة', A.st.tackles, B.st.tackles], ['أخطاء', A.st.fouls, B.st.fouls], ...(A.st.cards + B.st.cards ? [['بطاقات', A.st.cards, B.st.cards]] : []), ['الاستحواذ', Math.round(A.st.poss / tp * 100), 100 - Math.round(A.st.poss / tp * 100), '%']];
  $('est').replaceChildren(...rows.map(([n, a, b, u = '']) => { const d = document.createElement('div'), t = document.createElement('dt'), x = document.createElement('dd'), y = document.createElement('dd'), i = document.createElement('i'); t.textContent = n; x.className = 'a'; x.textContent = a + u; y.className = 'b'; y.textContent = b + u; i.style.cssText = `--ka:${colour(kitA)};--kb:${colour(kitB)};--w:${a + b ? a / (a + b) * 100 : 0}%`; if (!(a + b)) i.style.setProperty('--kb', '#e6dbc2'); d.append(t, x, y, i); return d; })); setTimeout(() => { if (state === 'over') { show('end'); torn(); au.music('menu', VENUES[place].id); } }, 1900);
}
function pause() { if (state !== 'play') return; show('pause'); torn(); au.music('off'); } function resume() { show('play'); au.music('match', VENUES[place].id); last = 0; }
$('bpause').onclick = pause; $('bres').onclick = resume; $('bquit').onclick = $('bmenu').onclick = () => { au.play('ui'); toMenu(); torn(); }; $('bnext').onclick = () => { au.play('ok'); step(2); }; $('bback').onclick = () => { au.play('ui'); step(1); }; $('bplay').onclick = $('bagain').onclick = () => { au.play('ok'); newMatch(); }; $('bhalf').onclick = () => { au.play('ok'); show('play'); sim.nextHalf(); hud(true); if (!sim.so) V.attack(sim.teams[0].dir); };
$('bhow').onclick = $('bhow2').onclick = () => { $('how').hidden = false; torn(); au.play('ui'); }; document.querySelector('[data-close]').onclick = () => { $('how').hidden = true; au.play('ui'); }; $('bsound').onclick = () => { sound = !sound; mem.set('snd', sound); au.setSound(sound); $('bsound').classList.toggle('off', !sound); };

/* ------------------------------------------------------------------ the loop */
/* the match runs in steps of 1/60 s; the picture shows the moment between two of them, so everything glides on any screen */
const keep = q => { q.px = q.x; q.py = q.y; q.pz = q.z; }, jump = q => q.px === undefined || Math.abs(q.x - q.px) + Math.abs(q.z - q.pz) > .9;
function snap(u = 1) { const b = sim.ball, B = jump(b) ? b : { x: b.px + (b.x - b.px) * u, y: b.py + (b.y - b.py) * u, z: b.pz + (b.z - b.pz) * u }; return { ps: sim.all.map(p => { const o = pose(p, sim.time, b.o === p); if (!jump(p)) { o.x = p.px + (p.x - p.px) * u; o.z = p.pz + (p.z - p.pz) * u; } return o; }), b: { x: B.x, y: B.y, z: B.z, a: b.a, vx: b.vx, net: b.net, held: !!b.o && b.o.i === 0 && !(b.o.act && b.o.act.k === 'kick'), o: !!b.o } }; }
function endReplay() { if (!replay) return; replay = null; V.trail = []; watch = null; $('say').replaceChildren(); if (sim.phase === 'goal') { sim.afterGoal(); V.fx = []; } }
let last = 0, beat = 0;
/* the small map: my children are dots, the others are diamonds, the lines show what the picture covers */
function radar() {
  if (++beat & 1) return; const c = $('map'), k = Math.min(3, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w) return; if (c.width !== Math.round(w * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); }
  const x = c.getContext('2d'), a = P.L, m = Math.min((w - 12) / (2 * a), (h - 10) / P.D), X = v => w / 2 + v * m, Y = z => h / 2 - (z - P.D / 2) * m; x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = '#4f8f45'; x.fillRect(0, 0, w, h);
  const zs = [V.depth(1), V.depth(-1)].map(z => clamp(z, -.6, P.D + .6)), q = V.W / 2 / V.zoom; x.fillStyle = '#ffffff33'; x.beginPath(); for (const [i, j] of [[0, -1], [0, 1], [1, 1], [1, -1]]) x.lineTo(X(clamp((V.cam + j * q) / SC(zs[i]), -a - .5, a + .5)), Y(zs[i])); x.fill();
  x.strokeStyle = '#fdf9efcc'; x.lineWidth = 1.2; x.strokeRect(X(-a), Y(P.D), 2 * a * m, P.D * m); x.beginPath(); x.moveTo(X(0), Y(0)); x.lineTo(X(0), Y(P.D)); x.moveTo(X(0) + 3 / U * m, Y(P.D / 2)); x.arc(X(0), Y(P.D / 2), 3 / U * m, 0, 7); x.stroke(); for (const g of [-1, 1]) x.strokeRect(g < 0 ? X(-a) : X(a - P.BOX), Y(P.D - P.BOX), P.BOX * m, (P.D - 2 * P.BOX) * m); for (const g of [-1, 1]) { const to = g === sim.teams[0].dir; x.fillStyle = to ? '#ffd34d' : '#fdf9ef'; x.fillRect(X(g * a) - (to ? 2.5 : 1.5), Y(P.G1), to ? 5 : 3, (P.G1 - P.G0) * m); if (to) { x.globalAlpha = .9; x.beginPath(); const q = (P.G1 - P.G0) * m * .42, u = X(g * (a - 3.1)); x.moveTo(u + g * q, h / 2); x.lineTo(u - g * q * .5, h / 2 - q); x.lineTo(u - g * q * .5, h / 2 + q); x.fill(); x.globalAlpha = 1; } }
  const R = Math.max(3, m * .5); x.strokeStyle = '#fdf9ef'; for (const p of sim.all) { if (p.off) continue; const u = X(clamp(p.x, -a, a)), v = Y(clamp(p.z, 0, P.D)); x.lineWidth = 1.3; x.fillStyle = colour(p.t ? kitB : kitA); x.beginPath(); if (p.t) { const q = R * 1.25; x.moveTo(u, v - q); x.lineTo(u + q, v); x.lineTo(u, v + q); x.lineTo(u - q, v); x.closePath(); } else x.arc(u, v, R, 0, 7); x.fill(); x.stroke(); if (p === sim.ctrl) { x.save(); x.strokeStyle = '#2b2226'; x.lineWidth = 2; x.beginPath(); x.arc(u, v, R + 2.2, 0, 7); x.stroke(); x.restore(); } }
  const b = sim.ball; x.fillStyle = '#fff'; x.strokeStyle = '#2b2226'; x.lineWidth = 1.6; x.beginPath(); x.arc(X(clamp(b.x, -a, a)), Y(clamp(b.z, 0, P.D)), R * .72, 0, 7); x.fill(); x.stroke();
}
function loop(ts) { requestAnimationFrame(loop); const dt = Math.min(.05, last ? (ts - last) / 1000 : .016); last = ts; frame(dt); sew(5); pace(dt); }
function frame(dt) {
  if (state === 'load') return; const run = state === 'play' || state === 'menu' || state === 'intro' || state === 'over'; if (state === 'intro') V.paint = Math.min(1, V.paint + dt / 1.7); else V.paint = 1; if (!run) { if (state === 'pause') dt = 0; }
  if (replay) return drawReplay(dt); let k = dt; if (stop > 0) { stop -= dt; k = dt * .04; } else if (slow > 0) { slow -= dt; k = dt * .28; }
  if (state === 'play') readInput(); if (state === 'play' || state === 'menu' || state === 'over') { acc += k; let n = 0; while (acc >= 1 / 60 && n++ < 5) { acc -= 1 / 60; if (state === 'over') for (const p of sim.all) p.act && (p.act.t += 1 / 60); else { keep(sim.ball); sim.all.forEach(keep); sim.step(1 / 60); } events(); if (state === 'pause') break; } if (n >= 5) acc = 0; }
  const s = snap(state === 'over' ? 1 : Math.min(1, acc * 60)), b = sim.ball; if (state === 'play' || state === 'menu') { if (b.shot) { V.mark(b, b.shot.t, b.shot.sup); } if (b.shot && b.shot.sup && Math.random() < .5) V.splash(b.x, b.z, b.y, KITS[b.shot.t ? kitB : kitA].c, 1, 1); }
  if (state === 'play') { hist.push(JSON.stringify(s)); if (hist.length > 200) hist.shift(); hud(); s.ctrl = sim.phase === 'goal' ? null : sim.ctrl; s.charge = sim.charge; s.hold = sim.hold && !sim.hold.pre && sim.power() > 0 ? { k: sim.hold.k, w: sim.power() } : null; s.ink = sim.teams[0].ink; if (b.o === sim.ctrl && b.o && !b.o.act) { s.mate = mate = sim.aimed(); } radar(); }
  let o = state === 'play' ? { lead: sim.teams[0].dir * (hasBall() ? 90 : -30) } : state === 'menu' && G.clientWidth > G.clientHeight ? { off: .19 } : {}; if (state === 'intro' && V.f3) o = { focus: { x: 0, z: P.D / 2 + .1 }, zoom: V.paint < .7 ? 2.35 : 1, snap: V.paint < .05 }; if (sim.turf.sway) o.sway = sim.sway / sim.turf.sway; if (sim.phase === 'goal' && state !== 'over') { goalT += k; if (watch && goalT > .45) o = { ...o, focus: watch, zoom: 1.75, fast: 4 }; if (demo ? goalT > 2.6 : goalT > 2.7) { if (demo) { watch = null; sim.afterGoal(); } else { replay = { f: hist.splice(0).map(h => JSON.parse(h)), i: 0, t: sim.goals.at(-1).t }; const g = replay.f.findIndex(q => q.b.net); replay.g = g < 0 ? replay.f.length : g; replay.i = Math.max(0, replay.g - 95); replay.f.length = Math.min(replay.f.length, replay.g + 34); V.trail = []; say('إعادة', { sm: 1, ms: 700, k: '#2b2226' }); } } } else if (state === 'over') o = { zoom: 1.2 }; else watch = null;
  V.draw(s, dt || 1e-4, o);
}
function drawReplay(dt) { const r = replay, near = Math.abs(r.i - r.g) < 26; r.i += dt * 60 * (near ? .34 : .62); const i = Math.min(r.f.length - 1, r.i | 0), a = r.f[i], c = r.f[Math.min(r.f.length - 1, i + 1)], u = r.i - (r.i | 0), s = { ps: a.ps.map((p, j) => ({ ...p, x: p.x + (c.ps[j].x - p.x) * u, y: p.y + (c.ps[j].y - p.y) * u, z: p.z + (c.ps[j].z - p.z) * u })), b: { ...a.b, x: a.b.x + (c.b.x - a.b.x) * u, y: a.b.y + (c.b.y - a.b.y) * u, z: a.b.z + (c.b.z - a.b.z) * u } }; if (!a.b.o && !a.b.net) V.mark(s.b, r.t, true); if (a.b.net && !r.sp) { r.sp = 1; V.splash(s.b.x, s.b.z, Math.max(.4, s.b.y), KITS[r.t ? kitB : kitA].c, 34, 4.5, 1.6); au.play('net'); } V.draw(s, dt, { zoom: 1.55, focus: { x: s.b.x, z: s.b.z }, fast: 5, frame: 1 }); if (r.i >= r.f.length - 1) endReplay(); }
window.__game = { get sim() { return sim; }, get V() { return V; }, get state() { return state; }, frame, newMatch, set half(v) { half = v; }, kit: (a, b, v = place) => { kitA = a; kitB = b; place = v; sync(); return dressUp(); }, toMenu, step };
boot();

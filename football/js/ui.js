/* The page around the pitch: score, captions, cut-ins and the wipe. Nothing here knows the rules. */
import { crestURL, drawFace, onColor, EX } from './paint.js';
import { mix } from './toon.js';
import * as inp from './input.js';
import * as THREE from 'three';
export const $ = q => document.querySelector(q); const el = {}; for (const i of ['hud', 's0', 's1', 'score', 'clock', 'tag', 'radar', 'say', 'tasks', 'cut', 'pow', 'qte', 'call', 'bars', 'wipe', 'aSuper', 'aPass', 'aShoot', 'aLob']) el[i] = document.getElementById(i);
const v3 = new THREE.Vector3(); let last = {}, sayT = 0, T, rt = 0, lab = '';
const txt = (e, t) => { if (e.textContent !== t) e.textContent = t; };
export function hud(teams, sim) { T = teams; last = {}; lab = ''; el.hud.hidden = false; teams.forEach((t, i) => { const s = el['s' + i]; s.querySelector('img').src = crestURL(t); s.querySelector('b').textContent = t.name; s.style.setProperty('--k', t.kit); s.style.setProperty('--kc', onColor(t.kit)); s.classList.remove('full'); }); score(sim); el.tasks.hidden = true; el.clock.hidden = sim.training; el.radar.style.visibility = 'visible'; }
export function score(sim) { txt(el.score, `${sim.teams[0].score} : ${sim.teams[1].score}`); }
export function clear() { el.hud.hidden = true; el.call.replaceChildren(); el.say.classList.remove('on'); cutoff(); power(null); qte(null); bars(false); }
export function say(t) { el.say.textContent = t; el.say.classList.add('on'); sayT = 2.1; }
export function call(t, { kind = '', sub = '', d = 1.4, c = '' } = {}) { const n = document.createElement('div'), b = document.createElement('b'); n.className = kind; b.textContent = t; n.append(b); if (sub) { const s = document.createElement('small'); s.textContent = sub; n.append(s); } if (c) n.style.setProperty('--cc', c); for (const o of el.call.children) o.remove(); el.call.append(n); setTimeout(() => { n.classList.add('out'); setTimeout(() => n.remove(), 220); }, d * 1000); }
export function wipe(team) { const w = el.wipe; w.style.setProperty('--w1', team?.kit || ''); w.style.setProperty('--w2', team?.kit2 || ''); w.classList.remove('on'); void w.offsetWidth; w.classList.add('on'); clearTimeout(wipe.t); wipe.t = setTimeout(() => w.classList.remove('on'), 1000); }
export function bars(on, rep, hint = '') { el.bars.classList.toggle('on', !!on); el.bars.classList.toggle('rep', !!rep); el.bars.querySelector('span').textContent = hint; el.hud.classList.toggle('mute', !!on); el.hud.style.visibility = on ? 'hidden' : ''; }
/* the strip with the eyes: same painter as the 3D face, at poster size */
export function cutin(h, team) {
  const c = el.cut.querySelector('canvas'), g = c.getContext('2d'), W = c.width, H = c.height, f = h.look; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = team.kit; g.fillRect(0, 0, W, H); g.fillStyle = mix(team.kit, '#ffffff', .22); for (let i = 0; i < 40; i++) { const y = Math.random() * H, w = 300 + Math.random() * 900; g.fillRect(Math.random() * W - 200, y, w, 2 + Math.random() * 9); }
  const S = 1080, x0 = W / 2 - S / 2, y0 = -S * .345; g.save(); g.fillStyle = f.skin; g.beginPath(); g.moveTo(x0 + 10, -10); g.quadraticCurveTo(x0 - 20, H * .7, x0 + 130, H + 20); g.lineTo(x0 + S - 130, H + 20); g.quadraticCurveTo(x0 + S + 20, H * .7, x0 + S - 10, -10); g.fill(); g.lineWidth = 14; g.strokeStyle = '#1a1322'; g.stroke(); g.translate(x0, y0); drawFace(g, S, { ...f, ex: EX.fierce, glow: team.glow }); g.restore();
  g.lineWidth = 11; g.strokeStyle = '#1a1322'; g.lineJoin = 'round'; for (let i = 0; i < 9; i++) { const x = x0 - 60 + i * (S + 120) / 8, l = H * (.17 + (i % 3) * .07) * (Math.abs(i - 4) > 2 ? 2.7 : 1), lean = team.hair === 'swept' ? -90 : (4 - i) * 14; g.fillStyle = i % 2 ? h.hc : mix(h.hc, '#ffffff', .14); g.beginPath(); g.moveTo(x - 92, -20); g.quadraticCurveTo(x - 50 + lean * .3, l * .5, x + lean, l); g.quadraticCurveTo(x + 66 + lean * .3, l * .45, x + 92, -20); g.fill(); g.stroke(); }
  el.cut.classList.remove('on'); void el.cut.offsetWidth; el.cut.classList.add('on'); clearTimeout(cutin.t); cutin.t = setTimeout(cutoff, 860);
}
const cutoff = () => el.cut.classList.remove('on');
export function power(t) { if (!t) return el.pow.classList.remove('on'); el.pow.textContent = t.power.name; el.pow.style.setProperty('--cc', t.kit); el.pow.classList.remove('on'); void el.pow.offsetWidth; el.pow.classList.add('on'); }
let Q = null; export function qte(q) { Q = q; el.qte.className = ''; if (q) el.qte.querySelector('b').textContent = q.side === 'def' ? 'صدّها لحظة الانطباق' : inp.isTouch() ? 'المس لحظة الانطباق' : 'اضغط لحظة الانطباق'; }
export function qteHit(v) { el.qte.classList.add('done', v ? 'good' : 'bad'); el.qte.querySelector('b').textContent = v === 1 ? 'في الصميم!' : v ? 'جيدة' : 'فاتت اللحظة'; }
export function task(i, n, k, d, v) { el.tasks.hidden = i < 0; if (i < 0) return; const s = i + k + d; if (last.task !== s) { last.task = s; el.tasks.innerHTML = '<b></b><span></span><progress max="1"></progress>'; el.tasks.children[0].textContent = `${i + 1} من ${n}: ${k}`; el.tasks.children[1].textContent = d; } el.tasks.children[2].value = v; }

const rg = el.radar.getContext('2d');
function radar(s) {
  const W = 260, H = 172, X = x => W / 2 + x * 3.45, Z = z => H / 2 + z * 3.45; rg.clearRect(0, 0, W, H); rg.fillStyle = 'rgba(26,19,34,.66)'; rg.fillRect(4, 3, W - 8, H - 6); rg.strokeStyle = 'rgba(255,255,255,.6)'; rg.lineWidth = 2; rg.strokeRect(X(-35), Z(-23), 70 * 3.45, 46 * 3.45); rg.beginPath(); rg.moveTo(X(0), Z(-23)); rg.lineTo(X(0), Z(23)); rg.stroke(); rg.strokeRect(X(-35), Z(-12), 38, 24 * 3.45); rg.strokeRect(X(35) - 38, Z(-12), 38, 24 * 3.45);
  for (const p of s.all) { rg.beginPath(); rg.arc(X(p.x), Z(p.z), p === s.ctrl ? 9 : 6.5, 0, 7); rg.fillStyle = p.i ? T[p.t].kit : T[p.t].gk; rg.fill(); rg.lineWidth = p === s.ctrl ? 4 : 2; rg.strokeStyle = p === s.ctrl ? '#fff' : '#1a1322'; rg.stroke(); } rg.beginPath(); rg.arc(X(s.ball.x), Z(s.ball.z), 5, 0, 7); rg.fillStyle = '#ffd21f'; rg.fill(); rg.lineWidth = 2; rg.strokeStyle = '#1a1322'; rg.stroke();
}
export function frame(m, dt) {
  const s = m.sim; if (sayT > 0 && (sayT -= dt) <= 0) el.say.classList.remove('on');
  const q = Math.floor(s.period > 2 ? 90 + (s.clock - 0) / 4 % 30 : (s.period - 1) * 45 + Math.min(45, s.clock / s.half * 45)), sec = s.period > 2 ? 0 : Math.floor((s.clock / s.half * 45 % 1) * 60), ck = s.period > 2 ? 'الهدف الذهبي' : `${String(q).padStart(2, '0')}:${String(Math.min(59, sec)).padStart(2, '0')}`; if (last.ck !== ck) txt(el.clock, last.ck = ck);
  s.teams.forEach((t, i) => { const e = Math.round(t.energy * 50) / 50; if (last['e' + i] !== e) { last['e' + i] = e; const n = el['s' + i]; n.querySelector('u').style.transform = `scaleX(${e})`; n.classList.toggle('full', e >= 1); if (i === s.user) el.aSuper.disabled = e < 1; } });
  const cine = m.mode === 'intro' || s.phase === 'super' || !!s.ball.sup || s.phase === 'goal'; if (last.cine !== cine) el.hud.classList.toggle('cine', last.cine = cine);
  const me = s.ctrl, tag = me && !cine && m.mode === 'play' && ['play', 'restart', 'dead'].includes(s.phase); el.tag.style.visibility = tag ? 'visible' : 'hidden'; if (tag) { v3.set(me.x, me.y + 2.95, me.z).project(m.cam); el.tag.style.transform = `translate(${((v3.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - v3.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%, -100%)`; if (last.nm !== me.name) txt(el.tag.firstElementChild, last.nm = me.name); const c = me.charge >= 0; el.tag.classList.toggle('chg', c); if (c) el.tag.querySelector('u').style.transform = `scaleX(${me.charge})`; }
  if (me && inp.isTouch()) { const atk = s.ball.o ? s.ball.o.t === s.user : s.phase === 'restart' ? s.rs.team === s.user : !s.ball.last || s.ball.last.t === s.user, k = atk ? 'a' : 'd'; if (k !== lab) { lab = k; txt(el.aPass, atk ? 'تمرير' : 'تبديل'); txt(el.aShoot, atk ? 'تسديد' : 'قطع'); txt(el.aLob, atk ? 'بينية' : 'زحلقة'); } }
  if (Q && s.phase === 'super') { const show = Q.t > .62; el.qte.classList.toggle('on', show); if (show && Q.hit === null) { const r = Math.max(.72, 1 + (Q.at - Q.t) * 1.7); el.qte.querySelector('.r').style.transform = `scale(${r})`; } }
  if (++rt % 3 === 0) radar(s);
}

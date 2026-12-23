/* The broadcast: runs the engine, moves the cameras, and turns events into sound, effects and captions. */
import * as THREE from 'three';
import { Sim, F } from './sim.js';
import { buildHero, POSE } from './hero.js';
import { Stadium } from './stadium.js';
import { SH } from './fx.js';
import { U } from './toon.js';
import { NUMS } from './teams.js';
import * as snd from './audio.js';
import * as inp from './input.js';
import * as ui from './ui.js';
const { HL, HW, GW, GH } = F, V = (x, y, z) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = t => t * t * (3 - 2 * t);
const FR = 4 + 12 * (5 + POSE), DT = 1 / 60, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SAY = {
  kick: ['انطلقت المباراة!', 'الصافرة، ونبدأ!'], shot: ['سدّد!', 'يجرّب من هنا!', 'تسديدة!'], save: ['الحارس في المكان الصح!', 'أبعدها الحارس!', 'يا سلام على الحارس!'], hold: ['أمسكها بكل هدوء.', 'في أحضان الحارس.'], post: ['العارضة ترد الكرة!', 'القائم! كانت هدف محقق!'], tackle: ['قطعها نظيفة!', 'افتكاك ممتاز!'], corner: ['ركنية خطيرة.', 'الكل في المنطقة، ركنية.'], bike: ['مقصّية!!'], full: ['الطاقة اكتملت!'], hold2: ['ما شاء الله على هذا الصد!'], foul: ['مخالفة واضحة.'], pen: ['ركلة جزاء! كل العيون على النقطة.'], miss: ['مرّت بجانب القائم!', 'فوق العارضة!']
};
/* the away side changes shirt when the two kits are hard to tell apart */
export function clash(h, a) { const v = c => new THREE.Color(c).toArray(), d = (x, y) => { const p = v(x), q = v(y); return Math.hypot((p[0] - q[0]) * .9, (p[1] - q[1]) * 1.2, (p[2] - q[2]) * .8); }; if (d(h.kit, a.kit) > .62) return a; return d(h.kit, a.kit2) > d(h.kit, a.kit) ? { ...a, kit: a.kit2, kit2: a.kit, shorts: a.kit, socks: a.kit2 } : a; }

export class Match {
  constructor(G, o) {
    this.G = G; this.o = o; const away = clash(o.home, o.away); this.T = [o.home, away]; this.fx = G.fx; this.cam = G.cam; U.dim.value = 0; this.fx.clear();
    if (G.stad && G.stadKey === `${o.stadium}|${o.home.id}|${o.away.id}`) this.st = G.stad; else { G.stad?.dispose(); this.st = G.stad = new Stadium(o.stadium, o.home, away, G.small); G.stadKey = `${o.stadium}|${o.home.id}|${o.away.id}`; G.scene.add(this.st.group); } G.renderer.setClearColor(this.st.top);
    this.sim = new Sim({ home: o.home, away, user: o.user ?? 0, level: o.level, half: o.half, golden: o.golden, training: o.training });
    this.H = this.sim.all.map(p => { const T = this.T[p.t], h = buildHero(T, p.i, { name: p.name, num: NUMS[p.i], gk: p.i === 0, hi: !G.small }); G.scene.add(h.root); return h; }); this.by = new Map(this.sim.all.map((p, i) => [p, this.H[i]]));
    this.acc = 0; this.ts = 1; this.slow = 0; this.slowTo = 1; this.mode = 'intro'; this.mt = 0; this.look = V(0, 0, 0); this.pos = V(0, 16, 40); this.fov = 34; this.cut = true; this.paused = false; this.rec = Array.from({ length: 170 }, () => new Float32Array(FR)); this.rn = 0; this.tick = 0; this.heat = .2; this.sayT = 0; this.done = false; this.tasks = o.training ? this.lesson() : null; this.moved = 0; this.recHold = false; this.hints = o.hints ? 0 : 99;
    ui.hud(this.T, this.sim); snd.music('match'); inp.setActive(true); this.follow(0); if (o.demo) { this.mode = 'play'; this.sim.start(); } else if (o.training) { this.mode = 'play'; this.sim.first = 0; this.sim.start(); } else ui.call(`${o.home.name} × ${o.away.name}`, { kind: 'mid2', sub: o.title || 'مباراة ودية', d: 2.6 });
  }
  dispose() { for (const h of this.H) { h.root.removeFromParent(); h.dispose(); } this.cup?.removeFromParent(); this.fx.clear(); U.dim.value = 0; ui.clear(); this.cam.clearViewOffset(); inp.setActive(false); }
  say(k, force) { if (this.o.demo || (this.sayT > 0 && !force)) return; ui.say(Array.isArray(SAY[k]) ? pick(SAY[k]) : k); this.sayT = 2.2; }
  slowmo(k, d) { this.slowTo = k; this.slow = d; }

  /* ------------------------------------------------------------ frame */
  update(dt) {
    if (this.paused) return; const s = this.sim, fx = this.fx; dt = Math.min(dt, .05); this.mt += dt; this.sayT -= dt; if (this.slow > 0) { this.slow -= dt; this.ts = this.slowTo; } else this.ts += (1 - this.ts) * Math.min(1, dt * 8); const gdt = dt * this.ts; U.time.value += gdt;
    inp.fill(s.in); const I = s.in;
    if (this.mode === 'intro') { if (this.mt > 3.4 || (this.mt > .5 && I.any)) { this.mode = 'play'; this.cut = true; ui.wipe(this.T[0]); s.start(); this.say('kick', true); } s.clearIn(); }
    else if (this.mode === 'replay') { if (I.any && this.mt > .4) this.rt = 1e9; s.clearIn(); this.replay(dt); this.finish(dt, gdt); return; }
    else if (this.mode === 'play') {
      if (this.pen() && s.rs.team === s.user) { const k = I.x; I.z = k * Math.sign(s.rs.x); I.x = 0; }
      this.acc += gdt; let n = 0; while (this.acc >= DT && n++ < 5) { this.acc -= DT; s.step(DT); this.events(); if (this.mode !== 'play') break; this.record(); inp.fill(I); if (this.pen() && s.rs.team === s.user) { const k = I.x; I.z = k * Math.sign(s.rs.x); I.x = 0; } } if (n > 5) this.acc = 0;
      if (this.tasks) this.teach(gdt);
      if (s.phase === 'goal') this.party(dt);
    }
    this.follow(gdt); this.finish(dt, gdt);
  }
  finish(dt, gdt) {
    const s = this.sim, fx = this.fx; this.camera(dt); const b = this.mode === 'replay' ? this.rb : s.ball; fx.update(this.mode === 'replay' ? gdt * .6 : gdt, this.cam, b, { real: dt }); if (U.dim.value !== this.dk) { this.dk = U.dim.value; this.G.renderer.setClearColor(new THREE.Color(this.st.top).multiplyScalar(1 - this.dk * .62)); }
    this.heat += ((s.phase === 'goal' ? 1 : cl(.12 + Math.max(0, Math.abs(s.ball.x) - 12) / 40)) - this.heat) * Math.min(1, dt * 1.4); const w = s.phase === 'goal' ? s.scored : -1; this.st.excite(w === 1 ? .05 : this.heat, w === 0 ? .05 : this.heat, dt); if (this.mode === 'play' && this.heat > .3) snd.crowd(this.heat * .55); this.st.update(gdt, this.cam);
    const me = s.ctrl, show = this.mode === 'play' && !!me && ['play', 'restart', 'dead'].includes(s.phase); fx.marker(me || s.all[0], dt, show); fx.land.visible = false;
    if (show && s.phase !== 'dead') { const has = s.ball.o === me || (s.phase === 'restart' && s.rs.taker === me && s.rs.kind !== 'penalty'); if (has) { const h = s.rs?.aim ?? me.h, i = s.in, m = Math.hypot(i.x, i.z) > .25; const t = s.aimMate(me, 'ground', m ? i.x : Math.sin(h), m ? i.z : Math.cos(h)); if (t) { fx.land.visible = true; fx.land.position.set(t.x, .03, t.z); } } else if (!s.ball.o && s.ball.y > 1.4 && !s.ball.sup) { const q = s.path; for (let k = 0; k < q.length; k += 3) if (q[k + 1] < .6) { fx.land.visible = true; fx.land.position.set(q[k], .03, q[k + 2]); break; } } }
    if (!this.o.demo) ui.frame(this, dt);
  }
  pen() { const s = this.sim; return s.phase === 'restart' && s.rs.kind === 'penalty' && s.rs.ready; }
  follow(dt) {
    const s = this.sim; for (let i = 0; i < 12; i++) { const p = s.all[i], h = this.H[i]; h.follow(p, dt, s); if (p.act?.k === 'slide' && Math.random() < dt * 40) this.fx.dust(p.x, p.z, 1, '#dcecc2', 1); else if (p.sprinting && Math.random() < dt * 5) this.fx.dust(p.x, p.z, 1, '#e3efcf', .8); }
    if (s.phase === 'super') this.fx.charge(s.sup.p, this.T[s.sup.t], s.pt);
  }

  /* ------------------------------------------------------------ events */
  events() {
    const s = this.sim, fx = this.fx, b = s.ball, mine = p => p && p.t === s.user;
    for (const e of s.ev) switch (e.k) {
      case 'whistle': snd.play('whistle', e.n, e.soft); break;
      case 'gain': if (!e.saved) snd.play('touch'); break;
      case 'pass': snd.play('kick', e.kind === 'ground' || e.kind === 'through' ? .22 : .5); fx.turf(b.x, b.z, 3, 2.5); this.count?.('pass', e.p); break;
      case 'shot': snd.play('kick', .95); fx.hit(b.x, b.y, b.z, e.perfect ? '#ffd21f' : '#ffffff', e.perfect ? 1.25 : .8); if (b.y < .7) fx.turf(b.x, b.z, 9, 4); fx.shake = Math.max(fx.shake, e.perfect ? .3 : .14); if (e.perfect && mine(e.p)) { snd.play('perfect'); ui.call('مثالية!', { kind: 'tip', d: .8 }); this.slowmo(.2, .07); } else this.say('shot'); snd.crowd(.7); break;
      case 'bike': this.slowmo(.3, .55); this.say('bike', true); fx.lines(.7); setTimeout(() => fx.lines(0), 700); this.hero2 = { p: e.p, t: 1.1 }; break;
      case 'bounce': snd.play('bounce', Math.min(1, e.v / 9)); if (e.v > 6) fx.dust(b.x, b.z, 2, '#e3efcf', 1); break;
      case 'post': snd.play('post'); snd.play('ooh'); fx.shake = .45; fx.hit(b.x, b.y, b.z, '#ffd21f', 1.1); this.say('post', true); break;
      case 'net': this.st.hitNet(e.x, e.y, e.z, e.v); snd.play('net'); break;
      case 'tackle': snd.play('tackle'); fx.hit(b.x, .4, b.z, '#ffffff', .6); fx.dust(b.x, b.z, 3); if (mine(e.p) && Math.random() < .35) this.say('tackle'); this.count?.('tackle', e.p); break;
      case 'slide': snd.play('slide'); break; case 'switch': snd.play('ui'); break;
      case 'foul': fx.hit(e.v.x, .5, e.v.z, '#ff6a6a', 1); snd.play('fall'); ui.call('خطأ!', { kind: 'tip', d: 1.1 }); this.say('foul', true); break;
      case 'out': { const n = { corner: 'ركنية', goalkick: 'ركلة مرمى', penalty: 'ركلة جزاء!', freekick: '' }[e.kind]; if (n) ui.call(n, { kind: e.kind === 'penalty' ? 'mid2' : 'tip', d: 1.1 }); if (e.kind === 'corner') this.say('corner', true); if (e.kind === 'penalty') this.say('pen', true); if (e.kind === 'goalkick' && s.time - (this.shotT || -9) < 2.4) { this.say('miss', true); snd.play('ooh'); } break; }
      case 'wipe': ui.wipe(this.T[e.t]); break; case 'restart': this.cut = e.kind !== 'throwin' && e.kind !== 'goalkick'; this.cam.clearViewOffset(); this.recHold = false; if (e.kind === 'kickoff') this.rn = 0; break;
      case 'dive': snd.play('dive'); break; case 'land': if (e.p.act?.k === 'fall') { snd.play('fall'); fx.dust(e.p.x, e.p.z, 5); } break;
      case 'save': snd.play(e.sup ? 'clash' : 'save'); fx.hit(b.x, b.y, b.z, '#ffffff', e.sup ? 2.4 : 1.1); if (e.sup) { fx.superStop(); fx.shake = 1; fx.flash('#ffffff', calm ? .2 : .8); this.slowmo(.18, .5); ui.call('تصدّى لها!', { kind: 'mid2', d: 1.5, c: this.T[e.p.t].kit }); this.say('hold2', true); snd.play('roar', .7); this.hero2 = { p: e.p, t: 1.6 }; } else { this.say(e.hold ? 'hold' : 'save', !e.hold); if (!e.hold) snd.play('ooh'); } break;
      case 'smother': case 'block': snd.play('save'); fx.hit(b.x, b.y, b.z, '#ffffff', .6); break;
      case 'full': if (e.t === s.user && !(this.tasks && this.step < 4)) { snd.play('full'); this.say(`طاقة ${this.T[e.t].name} اكتملت. أطلق ${this.T[e.t].power.name}!`, true); } break;
      case 'super': this.superIn(e); break; case 'qte': ui.qteHit(e.v); snd.play(e.v ? 'good' : 'bad'); break;
      case 'superkick': { const T = this.T[e.p.t]; snd.play('slam'); snd.play(T.power.k); fx.superGo(T); fx.flash(T.glow, calm ? .2 : 1); fx.shake = .9; fx.ring(b.x, b.z, T.glow, 9, .6); fx.ring(b.x, b.z, '#ffffff', 5, .4); fx.dust(b.x, b.z, 14, '#ffffff', 7); fx.lines(.95, '#ffffff', 0, .1); this.slowmo(.12, .16); ui.power(null); ui.qte(null); this.undim(); this.count?.('super', e.p); break; }
      case 'knock': snd.play('fall'); fx.hit(e.p.x, 1, e.p.z, '#ffffff', 1); this.by.get(e.p).flash = 1; break;
      case 'freeze': snd.play('freeze'); for (const p of s.teams[e.t].ps) if (p.froze > 0) { fx.many(8, 'snow', p.x, 1, p.z, () => ({ vx: rnd(-2, 2), vy: rnd(0, 3), vz: rnd(-2, 2), s: rnd(.2, .4), c: '#ffffff', d: .8 })); fx.ring(p.x, p.z, '#bfe9ff', 1.6, .8); } break;
      case 'goal': this.goal(e); break;
      case 'half': this.mode = 'wait'; this.o.onHalf?.(this); break; case 'golden': this.mode = 'wait'; this.o.onGolden?.(this); break; case 'end': this.over(); break;
    }
    if (s.ev.some(e => e.k === 'shot')) this.shotT = s.time; s.ev.length = 0;
  }
  undim() { U.dim.value = 0; if (this.lit) { this.lit.mat.uniforms.uDim = U.dim; this.lit = null; } }
  superIn(e) {
    const T = this.T[e.p.t], h = this.by.get(e.p); this.sc = { t: 0, p: e.p, T, side: Math.random() < .5 ? 1 : -1, name: 0 }; this.lit = h; h.mat.uniforms.uDim = { value: 0 }; snd.play('cut'); ui.cutin(h, T); const q = this.sim.qte; if (q) ui.qte(q); this.fx.lines(.8, T.glow); snd.play('charge'); snd.crowd(1);
  }

  /* ------------------------------------------------------------ goal, celebration, replay */
  goal(e) {
    const T = this.T[e.t], fx = this.fx, us = e.t === this.sim.user; this.g = e; this.pt = 0; this.recHold = 1.0; this.repl = false; this.slowmo(.3, .7); fx.shake = .7; fx.lines(.6, '#ffffff'); snd.play('roar', us || this.sim.user < 0 ? 1 : .6); setTimeout(() => fx.lines(0), 600); if (fx.sup) fx.superStop();
    ui.call(e.top ? 'في التسعين!' : 'هدددف!', { d: 1.5, c: T.kit }); this.later(1720, () => this.sim.phase === 'goal' && ui.call(e.own ? `هدف عكسي لصالح ${T.name}` : e.p.name, { kind: 'low', d: 2.1, c: T.kit, sub: e.own ? '' : `${e.sup ? `${e.sup.name} · ` : ''}${T.name}${e.as ? ` · صناعة ${e.as.name}` : ''}` })); ui.score(this.sim); fx.confetti([T.kit, T.kit2, '#ffffff'], this.sim.ball.x > 0 ? 4 : -30, this.sim.ball.x > 0 ? 30 : -4, this.G.small ? 80 : 160); this.count?.('goal', e.p);
  }
  party(dt) { this.pt += dt; if (this.repl) return; if (this.pt > 1.6 && this.sim.in.any) this.pt = Math.max(this.pt, 4); if (this.pt > 4.1) { this.repl = true; if (this.o.training || this.o.demo) { ui.wipe(this.T[this.g.t]); this.later(330, () => this.sim.afterGoal()); } else { ui.wipe(this.T[this.g.t]); this.later(330, () => this.startReplay()); } } }
  later(ms, f) { setTimeout(() => { if (this.G.match === this) f(); }, ms); }
  record() {
    const s = this.sim; if (this.recHold !== false) { this.recHold -= DT; if (this.recHold <= 0) return; } if (s.phase === 'super' || s.phase === 'restart' || ++this.tick % 2) return; const f = this.rec[this.rn++ % this.rec.length], b = s.ball; f[0] = b.x; f[1] = b.y; f[2] = b.z; f[3] = b.sup ? 1 : 0;
    this.H.forEach((h, i) => { const o = 4 + i * (5 + POSE), p = s.all[i]; f[o] = p.x; f[o + 1] = p.y; f[o + 2] = p.z; f[o + 3] = p.h; f[o + 4] = h.ex; f.set(h.q, o + 5); });
  }
  startReplay() {
    const N = this.rec.length, have = Math.min(this.rn, N), len = Math.min(have, 128); if (len < 30) { this.endReplay(); return; } this.mode = 'replay'; this.mt = 0; this.rt = 0; this.r0 = this.rn - len; this.rl = len - 1; this.rb = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, o: null }; this.rc = pick(['net', 'side', 'back', 'net']); this.cut = true; this.fx.clear(); ui.bars(true, true, inp.isTouch() ? 'المس للتخطي' : 'أي زر للتخطي'); inp.drop();
  }
  replay(dt) {
    const N = this.rec.length, near = this.rl - this.rt * 30; this.rt += dt * (near < 48 && near > 22 ? .38 : .85); const k = this.rt * 30; if (k >= this.rl) { if (!this.rend) { this.rend = true; ui.wipe(this.T[this.g.t]); this.later(330, () => { this.rend = false; this.endReplay(); }); } return; }
    const i = Math.floor(k), u = k - i, A = this.rec[(this.r0 + i) % N], B = this.rec[(this.r0 + i + 1) % N], b = this.rb, L = (j) => A[j] + (B[j] - A[j]) * u, x = L(0), y = L(1), z = L(2); b.vx = (B[0] - A[0]) * 30; b.vy = (B[1] - A[1]) * 30; b.vz = (B[2] - A[2]) * 30; b.x = x; b.y = y; b.z = z;
    this.H.forEach((h, n) => { const o = 4 + n * (5 + POSE); h.root.position.set(L(o), L(o + 1), L(o + 2)); let d = B[o + 3] - A[o + 3]; d = Math.atan2(Math.sin(d), Math.cos(d)); h.root.rotation.y = A[o + 3] + d * u; for (let j = 0; j < POSE; j++) h.q[j] = L(o + 5 + j); h.apply(); h.setFace(A[o + 4]); });
  }
  endReplay() { ui.bars(false); this.mode = 'play'; this.cut = true; this.mt = 0; this.fx.clear(); this.sim.afterGoal(); if (this.sim.phase === 'end') this.events(); }

  /* ------------------------------------------------------------ cameras */
  camera(dt) {
    const c = this.cam, s = this.sim, b = this.mode === 'replay' ? this.rb : s.ball, P = this.pos, L = this.look, tall = c.aspect < 1; let p, l, f = 34, k = 5, hard = this.cut, roll = 0; const ph = s.phase;
    if (this.mode === 'intro') { const t = sm(cl(this.mt / 3.4)), a = -1.15 + t * 1.5; p = V(Math.sin(a) * (30 - t * 8), 3.2 + t * 6, Math.cos(a) * (26 - t * 4)); l = V(0, 2.2 + t, -6 + t * 4); f = 46; hard = true; }
    else if (this.mode === 'over') { const t = this.mt, w = this.wx; p = V(w + Math.sin(-.35 + t * .05) * 7.4, 1.5 + Math.sin(t * .2) * .2, 6 + Math.cos(-.35 + t * .05) * 1.4); l = V(w, 1.35, 0); f = tall ? 46 : 36; hard = this.cut; k = 3; }
    else if (this.mode === 'replay') { const g = Math.sign(this.rec[(this.rn - 1) % this.rec.length][0]) || 1; if (this.rc === 'net') { p = V(g * (HL + 4.6), 3.6, b.z * .2 + 1.5); l = V(b.x, b.y * .7 + .5, b.z); f = 44; } else if (this.rc === 'side') { p = V(b.x - g * 4.5, 1.4, b.z + 8.5); l = V(b.x + g * 1.5, 1.1 + b.y * .4, b.z); f = 42; } else { p = V(b.x - g * 7.5, 2.7, b.z * .85 + 1.2); l = V(b.x + g * 6, 1 + b.y * .5, b.z * .6); f = 46; } k = 7; if (tall) f += 14; }
    else if (ph === 'super' && this.sc) { const q = this.sc, o = q.p, t = s.pt, h = o.h, fx = Math.sin(h), fz = Math.cos(h), rx = fz * q.side, rz = -fx * q.side; U.dim.value = cl(t * 3) * .9; if (t > .82 && !q.name) { q.name = 1; ui.power(q.T); snd.play('cut'); } this.fx.lineI = t < .8 ? .8 : .55;
      if (t < 1.36) { const z = 2.9 - cl((t - .7) / .66) * .55; p = V(o.x + fx * z + rx * 1.25, .75, o.z + fz * z + rz * 1.25); l = V(o.x, 1.42, o.z); f = tall ? 62 : 44; } else { const u = cl((t - 1.36) / .66); p = V(o.x - fx * (3.9 - u) + rx * 1.7, .8 + u * .3, o.z - fz * (3.9 - u) + rz * 1.7); l = V(o.x + fx * 3, 1.35, o.z + fz * 3); f = 54 + u * 6; roll = q.side * -.06; if (!q.c2) { q.c2 = 1; hard = true; } } k = 9; if (!q.c1) { q.c1 = 1; hard = true; } this.wasSup = true; }
    else if (b.sup && this.mode === 'play') { const g = Math.sign(s.gx(b.sup.p.t)), u = b.sup.t / b.sup.d; p = V(b.x - g * (5.6 - u * 1.4), 1.7 + b.y * .35, b.z * .8 + 1.1 * (this.sc?.side || 1)); l = V(b.x + g * 7, 1.2 + b.y * .25, b.z * .7); f = 62; k = 13; if (this.wasSup) { this.wasSup = false; hard = true; } this.fx.lineI = .85; this.endSup = .5; }
    else if (this.hero2 && this.hero2.t > 0 && ph === 'play') { const o = this.hero2.p; this.hero2.t -= dt; p = V(o.x + (o.x > 0 ? -5 : 5), 1.7, o.z + 5.4); l = V(o.x, 1.1 + o.y * .5, o.z); f = 44; k = 9; if (!this.hero2.c) { this.hero2.c = 1; hard = true; } if (this.hero2.t <= 0) { this.hero2 = null; this.cut = true; } }
    else if (ph === 'goal') { if (this.fx.lineI > .8) this.fx.lines(0); const o = s.scorer; if (this.pt < 1.0) { const g = Math.sign(b.x); p = V(g * (HL - 9), 3.4, b.z * .4 + 6.5); l = V(g * (HL + .5), 1.5, b.z * .6); f = 46; k = 4; if (!this.gc) { this.gc = 1; hard = true; } } else { const a = .3 + this.pt * .11; p = V(o.x + Math.sin(a) * 6.2, 1.5, o.z + Math.cos(a) * 6.2); l = V(o.x, 1.25, o.z); f = tall ? 52 : 42; k = 6; if (this.gc === 1) { this.gc = 2; hard = true; } } }
    else if (this.pen()) { const g = Math.sign(s.rs.x); p = V(s.rs.x - g * 7.2, 2.3, 1.15); l = V(g * HL, 1.35, .1); f = tall ? 62 : 40; hard = hard || !this.pc; this.pc = true; }
    else { // broadcast view from the main stand
      this.gc = 0; if (this.pc) { this.pc = false; this.pcT = .9; } if (this.pcT > 0) { this.pcT -= dt; return this.put(P, L, this.fov, 0, dt); } if (this.endSup > 0 && this.fx.lineI) { this.fx.lines(0); this.endSup = 0; this.cut = hard = true; }
      const lead = b.o ? b.o.vx * .42 : b.vx * .2, tx = cl(b.x + cl(lead, -6, 6), -HL + (tall ? 5 : 10), HL - (tall ? 5 : 10)), tz = cl(b.z * .42, -9, 8), near = cl((Math.abs(b.x) - 18) / 14); const dist = 22 - near * 2, high = 11.4 - near * 1.2; p = V(tx * .97, high + (tall ? 5 : 0), tz + dist); l = V(tx, .6, tz - 1.2); f = 34; k = 3.4; const need = 2 * Math.atan(Math.tan(.5) * .82 / Math.max(.45, c.aspect)) * 57.3; f = Math.max(f, Math.min(58, need)); }
    if (hard) { P.copy(p); L.copy(l); this.fov = f; this.cut = false; } else { const e = 1 - Math.exp(-k * dt); P.lerp(p, e); L.lerp(l, e); this.fov += (f - this.fov) * e; } this.put(P, L, this.fov, roll, dt);
  }
  put(P, L, f, roll, dt) { const c = this.cam, q = this.fx.shake * (calm ? .15 : 1), t = U.time.value * 47; c.position.set(P.x + Math.sin(t) * q * .22, Math.max(.35, P.y + Math.cos(t * 1.3) * q * .2), P.z); c.up.set(Math.sin(roll), Math.cos(roll), 0); c.lookAt(L); c.fov = f; c.updateProjectionMatrix(); }

  /* ------------------------------------------------------------ training */
  lesson() {
    this.step = 0; const n = { pass: 0, tackle: 0, goal: 0, super: 0 }; this.count = (k, p) => { if (p.t === 0) n[k]++; }; const T = inp.isTouch, t = (k, a, b, f, g) => ({ k, d: () => T() ? b : a, f, g });
    return { n, l: [t('تحرّك في الملعب', 'الأسهم أو WASD للحركة، و Shift للركض السريع.', 'حرّك إبهامك الأيسر. ابعده للطرف حتى يركض اللاعب بسرعة.', () => this.moved / 22), t('مرّر ثلاث كرات', 'زر Z أو J. الدائرة الصفراء تبيّن من يستلم.', 'زر «تمرير». الدائرة الصفراء تبيّن من يستلم.', () => n.pass / 3), t('سجّل هدفاً', 'اضغط X أو K مطولاً، وأفلته داخل المنطقة الصفراء.', 'اضغط «تسديد» مطولاً، وأفلته داخل المنطقة الصفراء.', () => n.goal), t('اقطع الكرة مرة', 'من دون الكرة: X أو K للقطع، و C أو L للزحلقة، و Z أو J لتبديل اللاعب.', 'من دون الكرة تتغير الأزرار إلى: قطع، زحلقة، تبديل.', () => n.tackle), t(`أطلق ${this.T[0].power.name}`, 'استلم الكرة ثم اضغط المسافة. اضغط مرة ثانية لحظة انطباق الحلقة.', 'استلم الكرة ثم اضغط زر البرق. المس الشاشة لحظة انطباق الحلقة.', () => n.super)] };
  }
  teach(dt) {
    const s = this.sim, L = this.tasks.l; s.teams[1].energy = 0; if (this.step < 4) s.teams[0].energy = 0; if (s.ctrl) this.moved += Math.hypot(s.ctrl.vx, s.ctrl.vz) * dt * (Math.hypot(s.in.x, s.in.z) > .3 ? 1 : 0); const q = L[this.step]; if (!q) return; const v = cl(q.f()); ui.task(this.step, L.length, q.k, q.d(), v);
    if (v >= 1) { this.step++; snd.play('good'); const n = this.tasks.n; if (this.step < 3) n.goal = 0; if (this.step < 4) n.tackle = 0; if (this.step === 4) { n.super = 0; s.give(0, 1); } if (this.step >= L.length) { ui.task(-1); ui.call('جاهز للملعب!', { kind: 'mid2', d: 2.2 }); this.later(5200, () => this.o.onEnd(this)); } else ui.call('ممتاز!', { kind: 'tip', d: .9 }); }
  }

  /* ------------------------------------------------------------ full time */
  over() {
    if (this.done) return; this.done = true; const s = this.sim, [a, b] = s.teams, w = a.score === b.score ? (s.user < 0 ? 0 : s.user) : a.score > b.score ? 0 : 1; this.win = a.score === b.score ? -1 : w; snd.play('roar', .8);
    ui.wipe(this.T[w]); this.later(330, () => {
      this.mode = 'over'; this.mt = 0; this.cut = true; this.fx.clear(); ui.clear(); this.wx = 0; s.phase = 'end'; s.ball.o = null; s.ball.x = 3.4; s.ball.z = 1; s.ball.y = .2; s.ball.vx = s.ball.vz = 0; s.scored = this.win;
      for (const p of s.all) { p.act = null; p.froze = 0; p.vx = p.vz = 0; p.y = 0; if (p.t === w) { const k = [5, 3, 4, 1, 2, 0].indexOf(p.i), o = [0, 1, -1, 2, -2, 3][k]; p.x = o * 1.08; p.z = -Math.abs(o) * .3; p.h = 0; p.party = this.win < 0 ? 'idle' : p.i === 5 ? (this.o.final && w === s.user ? 'trophy' : 'fist') : 'ardah'; } else { p.x = -9 + p.i * 3.4; p.z = -8 - (p.i % 2) * 2; p.h = rnd(-1, 1); p.party = this.win < 0 ? 'idle' : 'sad'; } }
      if (this.o.final && w === s.user && this.win >= 0) { this.trophy(this.H[w * 6 + 5]); snd.play('trophy'); } if (this.win >= 0) { this.fx.confetti([this.T[w].kit, this.T[w].kit2, '#ffd21f'], -9, 9, 200); this.fxT = 0; } this.o.onEnd(this);
    });
  }
  trophy(h) { const P = [[0, 0], [.2, 0], [.2, .06], [.07, .1], [.05, .24], [.14, .3], [.24, .46], [.27, .66], [.23, .66], [.2, .48], [0, .36]].map(([x, y]) => new THREE.Vector2(x, y)), g = new THREE.LatheGeometry(P, 18), G = this.cup = new THREE.Group(); const mt = this.G.toon({ color: '#ffc21f', rim: 1, side: THREE.DoubleSide }), hd = new THREE.TorusGeometry(.12, .025, 6, 14); for (const m of [mt, this.G.ink]) { G.add(new THREE.Mesh(g, m)); for (const s of [-1, 1]) { const q = new THREE.Mesh(hd, m); q.position.set(s * .27, .5, 0); G.add(q); } } G.position.set(0, 1.93, .05); h.root.add(G); }
  shift() { const c = this.cam, w = innerWidth, h = innerHeight; if (c.aspect < 1) c.setViewOffset(w, h, 0, h * .24, w, h); else c.setViewOffset(w, h, w * .2, 0, w, h); }
}

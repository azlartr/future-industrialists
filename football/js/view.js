/* Draws one moment of a match: the painted stadium, the children, the ball, wet paint. The stadium picture is half a
   pitch seen from high up in the stand; the other half is its mirror image. The camera follows the ball in both directions.
   Perspective numbers are the ones the picture was planned with (field.py); lengths in the sim are units of U metres. */
import { P, U } from './sim.js';
import { blob, grain, canvas, seeded } from './art.js';
import { Body } from './moves.js'; import { Scene, SIZE } from './scene3d.js'; import { handOf } from './fig3d.js';
/* UP: how much of the stands is painted above the grass. HART, WIDE: the size of the picture. HALF: from the centre line to its edge */
const SUN = [-.62, -.3], UP = 300, HZ = -3753 + UP, HC = 65.3, F = 6969, SN = 71, X0 = 64, WIDE = 1824, HALF = WIDE - X0, HART = 952 + UP, KID = 1.46, TALL = 1.24, LIVE = TALL * 1.17, { L, D, G0, G1, GH } = P;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, sm = t => t * t * (3 - 2 * t);
/* pixels per unit at a depth */
export const SC = z => U / (1 / SN + z * U / F);
export class View {
  constructor(cv, pano, ball) {
    this.cv = cv; this.x = cv.getContext('2d', { alpha: false }); this.pano = pano; this.ballImg = ball; this.cam = 0; this.cy = UP + 500; this.zoom = .8; this.fx = []; this.stains = []; this.t = 0; this.cheer = 0; this.shake = 0; this.trail = []; this.paint = 1; this.grain = grain(256, 256);
    const s = this.shadow = canvas(128, 40), q = s.getContext('2d'); q.scale(1, 40 / 128); const g = q.createRadialGradient(64, 64, 10, 64, 64, 62); g.addColorStop(0, 'rgba(18,44,44,.62)'); g.addColorStop(.7, 'rgba(18,48,46,.5)'); g.addColorStop(.86, 'rgba(14,40,42,.55)'); g.addColorStop(1, 'rgba(18,48,46,0)'); q.fillStyle = g; q.fillRect(0, 0, 128, 128);
    this.place(pano, { id: 'grass', rays: 1 });
    this.dots = {}; this.tier = 0; this.fine = +new URLSearchParams(location.search).get('fine') || 1; this.deep = false; this.aim = { x: 0, z: D / 2 }; this.resize();
  }
  home() { this.aim = { x: 0, z: D / 2 }; if (!this.deep) { this.cam = 0; this.cy = this.pr(0, D / 2)[1]; } }
  /* another stadium: its picture, the pale pencil sketch it is painted over at the start, and what moves in the crowd */
  place(pano, venue) {
    this.pano = pano; this.venue = venue; this.pale = null;
    this.stains = []; this.sway = 0;
  }
  get sketch() {
    if (this.pale) return this.pale; const pano = this.pano, p = this.pale = canvas(pano.width / 2 | 0, pano.height / 2 | 0), y = p.getContext('2d'); y.filter = this.venue.id === 'roof' ? 'grayscale(1) contrast(1.2) brightness(2.1)' : 'grayscale(1) contrast(1.5) brightness(1.55)'; y.drawImage(pano, 0, 0, p.width, p.height); y.filter = 'none'; y.globalAlpha = .45; y.fillStyle = '#f7f1e3'; y.fillRect(0, 0, p.width, p.height); return p;
  }
  resize() { const r = { width: this.cv.clientWidth, height: this.cv.clientHeight }; this.css = Math.max(.2, r.height / 720); const k = Math.min(window.devicePixelRatio || 1, 2, 1080 / Math.max(1, r.height)); this.cv.width = Math.max(2, Math.round(r.width * k)); this.cv.height = Math.max(2, Math.round(r.height * k)); this.H = 720; this.W = 720 * this.cv.width / this.cv.height; this.k = this.cv.height / 720;
    this.base = Math.max(720 / (HART - 60), Math.min(720 / clamp(r.height * 1.85, 640, 880), this.W / 960)); }   // a big screen shows almost the whole depth of the pitch, a small one comes closer so the children stay easy to see
  kits(a, b) { this.kit = [a, b]; this.splat = [a, b].map((k, i) => [0, 1, 2].map(j => blob(420, 420, k.c, { seed: 11 + i * 7 + j, shape: 'splat', drops: 26 }))); this.stains = []; this.drop = {}; for (const k of [a, b]) for (const c of [k.c, k.d]) this.drop[c] = [0, 1, 2].map(j => blob(56, 56, c, { seed: 60 + j, rough: 1.2 })); }
  hand(t, i) { const k = this.seen3?.find(q => q.t === t && q.i === i), f = k && this.f3?.figs[k.id]; return f ? handOf(f, k, SIZE, U) : null; }   // where this child's left hand was in the last picture
  pr(x, z, y = 0) { if (this.deep) return this.scene.pr(x, z, y, this.W, this.H); const s = SC(z); return [x * s, HZ + HC * s / U - y * s, s]; }

  /* the stick is held against the picture, not against the grass: which way must a child at x, z run so that he moves
     there on the screen? The lines of the pitch lean near the ends, so "up" is not simply "away". */
  dir(x, z, h, v) { const m = Math.hypot(h, v); if (m < .001) return [0, 0];
    if (this.deep) { const a = this.pr(x, z), b = this.pr(x + .2, z), c = this.pr(x, z + .2), p = b[0] - a[0], q = c[0] - a[0], r = b[1] - a[1], t = c[1] - a[1], e = p * t - q * r; if (Math.abs(e) > 1) { const dx = (h * t + v * q) / e, dz = (-v * p - h * r) / e, n = Math.hypot(dx, dz) || 1; return [dx / n * m, dz / n * m]; } return [h, v]; } const s = SC(z), dz = v * U * F / (HC * s), dx = h + x * s / F * dz, n = Math.hypot(dx, dz); return [dx / n * m, dz / n * m]; }

  /* the four corners of the grass that the picture shows, from the far left one round */
  corners() {
    const a = P.L * 1.2; if (this.deep) return [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => this.scene.ground(u, v, clamp)); const w = this.W / 2 / this.zoom, z = [this.depth(1), this.depth(-1)].map(z => clamp(z, -.6, D + .6)); return [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([j, i]) => [clamp((this.cam + j * w) / SC(z[i]), -a, a), z[i]]);
  }
  /* the depth on the grass that lies at the top (1) or bottom (-1) edge of the picture */
  depth(e) { const y = this.cy - e * this.H / 2 / this.zoom; return (1 / ((y - HZ) / HC) - 1 / SN) * F / U; }
  picture(img) { const x = this.x, k = img.width / WIDE, c = this.cam, w = this.W / this.zoom; for (const m of [1, -1]) { const a = Math.max(0, m > 0 ? c - w / 2 - 6 : -c - w / 2 - 6), b = Math.min(HALF, m > 0 ? c + w / 2 + 6 : -c + w / 2 + 6); if (b <= a) continue; x.save(); x.scale(m, 1); x.drawImage(img, (X0 + a) * k, 0, (b - a) * k, img.height, a - .4, 0, b - a + .8, HART); x.restore(); } }

  /* s: snapshot {ps:[...], b, ctrl, mate, charge}, dt: seconds since the last picture */
  draw(s, dt, o = {}) {
    if (this.blind) { this.t += dt; return; }
    this.close = false; const deep = !!this.f3 && this.tier < 2 && !this.flat; if (deep !== this.deep) { this.deep = deep; this.hit = null; if (deep) { if (!this.scene || this.scene.F !== this.f3) this.scene = new Scene(this.f3); this.tele(s.b, 1, { ...o, snap: 1 }); this.scene.look(this.lens, this.W / this.H); this.cam = this.W / 2; this.cy = this.H / 2; this.zoom = 1; } else { this.zoom = this.base; [this.cam, this.cy] = this.pr(s.b.x, s.b.z); } } if (deep) return this.live(s, dt, o);
    const x = this.x, W = this.W, H = this.H; this.t += dt; const b = s.b, [bx, by] = this.pr(b.x, b.z), Z = (o.zoom || 1) * this.base; if (!o.snap) this.zoom += (Z - this.zoom) * (1 - Math.exp(-dt * 4)); else this.zoom = Z;
    // look at the ball and a little ahead of it; a goal scorer or a replay has a focus of its own
    const hw = W / 2 / this.zoom, hh = H / 2 / this.zoom, f = o.focus && this.pr(o.focus.x, o.focus.z), fx = f ? f[0] : bx + clamp((b.vx || 0) * 13, -130, 130) + (o.off || 0) * W / this.zoom + (o.lead || 0), fy = f ? f[1] - 60 : by + clamp((b.vz || 0) * -7, -60, 60) - 24, limx = Math.max(0, HALF - 6 - hw), q = o.snap ? 1 : 1 - Math.exp(-dt * (o.fast || 3.6));
    this.cam = clamp(this.cam + (clamp(fx, -limx, limx) - this.cam) * q, -limx, limx); this.cy = clamp(this.cy + (clamp(fy, hh, HART - hh) - this.cy) * q, hh, HART - hh); const cy = this.cy;
    this.shake *= Math.exp(-dt * 7); this.sway += ((o.sway || 0) - this.sway) * Math.min(1, dt * 3); const sx = Math.sin(this.t * 71) * this.shake, sy = Math.cos(this.t * 63) * this.shake;
    x.setTransform(this.k * this.zoom, 0, 0, this.k * this.zoom, this.cv.width / 2 + (sx - this.cam * this.zoom) * this.k, this.cv.height / 2 + (sy - cy * this.zoom) * this.k); if (Math.abs(this.sway) > .01) { const f = 1 + Math.abs(this.sway) * .021; x.translate(this.cam, cy); x.rotate(this.sway * .0125); x.scale(f, f); x.translate(-this.cam, -cy); } x.imageSmoothingQuality = 'high';
    if (this.paint < 1) { this.picture(this.sketch); this.wash(); } else this.picture(this.pano);
    if (this.cheer > 0) { this.cheer -= dt; this.wave(); }
    for (const q of this.stains) { x.save(); const al = Math.min(1, (this.t - q.t) * 3) * q.a, g = Math.min(1, .55 + (this.t - q.t) * 1.6); x.translate(q.x, q.y); x.scale(q.w * g, q.h * g); x.rotate(q.r); x.globalAlpha = al * .72; x.drawImage(q.c, -.5, -.5, 1, 1); x.globalCompositeOperation = 'multiply'; x.globalAlpha = al * .4; x.drawImage(q.c, -.5, -.5, 1, 1); x.restore(); }
    if (b.net) this.bulge(b);
    if (this.f3) this.figures(s, dt);
    this.pan = this.cam; // everyone and everything, far to near
    for (const p of s.ps) if (!p.gone) this.disc(p); for (const p of s.ps) if (!p.gone) this.f3 && p.cast ? (this.shade(p.x, p.z, .2 * (1 - Math.min(.5, p.y * .5)), .7 - Math.min(.5, p.y * .4)), this.cast(p)) : this.shade(p.x, p.z, .31 * (1 - Math.min(.5, p.y * .5)) * (p.f === 'slide' || p.f === 'trip' || p.f === 'kdive' ? 1.6 : 1), .9 - Math.min(.5, p.y * .4)); this.shade(b.x, b.z, .135 * (1 + Math.min(.5, b.y * .25)), .95 - Math.min(.6, b.y * .22));
    if (s.ctrl) this.ring(s.ctrl, s); if (s.mate) this.target(s.mate);
    this.ribbon(); const list = [...s.ps.map(p => [p.z, 0, p]), [b.held ? b.z - .3 : b.z - .02, 1, b], [G0 + .01, 2, null]].sort((a, c) => c[0] - a[0]); for (const [, k, p] of list) k === 0 ? this.figure(p) : k === 1 ? this.football(b) : this.sideNet(b);
    if (s.ctrl) this.pointer(s.ctrl, s); if (this.names > 0) { this.names -= dt; this.tags(s); } this.effects(dt); this.sheetCard(dt);
    x.setTransform(this.k, 0, 0, this.k, 0, 0); this.rays(); if (this.venue.mist) this.mist(); if (o.frame) this.frame(o.frame);
    x.globalCompositeOperation = 'multiply'; x.fillStyle = this.gp ||= x.createPattern(this.grain, 'repeat'); x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over';
  }
  shade(X, Z, r, a) { const [x, y, s] = this.pr(X, Z), w = r * s * 2; this.x.save(); this.x.globalCompositeOperation = 'multiply'; this.x.globalAlpha = a; this.x.drawImage(this.shadow, x - w / 2 - w * .05, y - w * .24, w, w * .46); this.x.restore(); }
  /* who is who: names under the children for the first moments of a match */
  tags(s) {
    const x = this.x; x.save(); x.globalAlpha = Math.min(1, this.names / .5) * clamp((this.paint - .45) * 3, 0, 1); x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.lineJoin = 'round';
    for (const p of s.ps) { if (p.gone) continue; const [X, Y, k] = this.pr(p.x, p.z), n = this.who[p.t][p.i], h = Math.max(k * .2, 13 / this.css / this.zoom); x.font = `700 ${h}px Zain`; x.lineWidth = h * .34; x.strokeStyle = '#fbf6e9'; x.strokeText(n, X, Y + k * .1 + h * .7); x.fillStyle = this.ink2[p.t]; x.fillText(n, X, Y + k * .1 + h * .7); } x.restore();
  }
  /* 3D players: every one of them is turned, posed and lit in a cell of its own, then stands in line with everything else */
  three(F, who) { this.f3 = who ? F : null; this.who3 = who; this.body = {}; }
  /* the stadium camera: high beside the near touchline, it travels with the ball; o.cam: any other camera, for the pictures between play */
  tele(b, dt, o) {
    const asp = this.W / this.H, tall = asp < 1, f = o.focus, A = this.aim, q = o.snap ? 1 : 1 - Math.exp(-dt * (o.fast || 3.4)), fov = (tall ? 47 : asp > 1.95 ? 30 : 34) / (o.zoom || 1), half = Math.tan(fov * Math.PI / 360) * asp * 18 / U, lim = Math.max(0, L + 2.6 - half);
    const tx = f ? f.x : b.x + clamp((b.vx || 0) * .16, -1.6, 1.6) + (o.lead || 0) / 90 * (tall ? .5 : 1.3), tz = f ? f.z : b.z + clamp((b.vz || 0) * .1, -.7, .7); A.x += (clamp(tx, -lim, lim) - A.x) * q; A.z += (clamp(tz, 0, D) - A.z) * q; this.fov = o.snap || !this.fov ? fov : this.fov + (fov - this.fov) * (1 - Math.exp(-dt * 4));
    const x = A.x * U, z = (tall ? 11 + (A.z * U - 11) * .82 : 10.4 + (A.z * U - 11) * .52); return this.lens = { eye: [x * .985, 11.6, z - 17.4], at: [x, .5, z - (o.low || 0)], fov: this.fov, shift: (o.off || 0) * 2 };
  }
  live(s, dt, o) {
    const x = this.x, W = this.W, H = this.H, S = this.scene, F = this.f3, b = s.b, cv = this.cv, V = this.venue, cine = this.close = !!o.cam; this.t += dt; this.shake *= Math.exp(-dt * 7); this.sway += ((o.sway || 0) - this.sway) * Math.min(1, dt * 3);
    const cam = cine ? { ...o.cam } : { ...this.tele(b, dt, o) }, k = this.shake * .006; cam.at = [cam.at[0] + Math.sin(this.t * 71) * k, cam.at[1] + Math.cos(this.t * 63) * k, cam.at[2]]; cam.roll = (cam.roll || 0) + this.sway * .013; this.pan = cam.at[0] * 50; this.cam = W / 2; this.cy = H / 2; this.zoom = 1; if (this.cheer > 0) this.cheer -= dt;
    const kids = this.seen3 = []; for (const p of s.ps) { const id = this.who3[p.t]?.[p.i]; if (!id || p.gone || !p.m || (cine && o.hide?.has(p.t * 9 + p.i))) continue; const B = this.body[p.t * 9 + p.i] ||= new Body(); kids.push({ id, t: p.t, i: p.i, q: B.step(p, dt), yaw: p.yaw ?? B.yaw, x: p.x, y: p.y || 0, z: p.z }); }
    if (!b.net) this.hit = null; else this.hit ||= { t: this.t, x: b.x, y: Math.max(.3, b.y), z: b.z }; const h = this.hit, u = h ? this.t - h.t : 0, fine = this.fine * (this.tier ? .62 : 1), sc = { w: cv.width * fine, h: cv.height * fine, t: this.t, cheer: V.id === 'grass' ? Math.min(1, Math.max(0, this.cheer)) : 0, air: V.air, hard: V.hard, soft: cine ? .9 : .2, big: cine ? 1.04 : 1.26, net: h && { ...h, k: .8 * Math.exp(-u * 4.5) * Math.cos(u * 15) + .22 } };
    const put = () => x.drawImage(F.pic, 0, 0, cv.width, cv.height), full = () => { x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingQuality = 'high'; }, two = () => x.setTransform(this.k, 0, 0, this.k, 0, 0); full();
    if (this.paint < 1) {   // the picture is still a pencil sketch, and the colours run into it
      S.shoot(this.pano, kids, b, cam, sc); put(); x.save(); x.globalCompositeOperation = 'saturation'; x.fillStyle = '#888'; x.fillRect(0, 0, cv.width, cv.height); x.globalCompositeOperation = 'source-over'; x.globalAlpha = .58; x.fillStyle = V.hard ? '#cfc9c4' : '#f7f1e3'; x.fillRect(0, 0, cv.width, cv.height); x.restore(); two(); this.wash(() => { x.save(); full(); put(); x.restore(); });
    } else if (cine) { S.shoot(this.pano, kids, b, cam, sc); put(); two(); this.ribbon(); } else {
      S.shoot(this.pano, kids, b, cam, { ...sc, part: 1 }); put(); two();
      for (const q of this.stains) { const [X, Y] = this.pr(q.X, q.Z), A = this.pr(q.X + .5, q.Z), B = this.pr(q.X, q.Z - .5), g = Math.min(1, .55 + (this.t - q.t) * 1.6) * 2, al = Math.min(1, (this.t - q.t) * 3) * q.a; if (X < -4e3) continue; x.save(); x.transform((A[0] - X) * g * 3, (A[1] - Y) * g * 3, (B[0] - X) * g * 2.7, (B[1] - Y) * g * 2.7, X, Y); x.rotate(q.r); x.globalAlpha = al * .7; x.drawImage(q.c, -.5, -.5, 1, 1); x.globalCompositeOperation = 'multiply'; x.globalAlpha = al * .4; x.drawImage(q.c, -.5, -.5, 1, 1); x.restore(); }
      for (const p of s.ps) if (!p.gone) this.disc(p); if (s.ctrl) this.ring(s.ctrl, s); if (s.mate) this.target(s.mate); this.ribbon();
      S.shoot(this.pano, kids, b, cam, { ...sc, part: 2 }); full(); put(); two(); if (s.ctrl) this.pointer(s.ctrl, s); if (this.names > 0) { this.names -= dt; this.tags(s); }
    }
    this.effects(dt); this.sheetCard(dt); if (o.over) o.over(x); this.rays(); if (V.mist && !cine) this.mist(); if (o.frame) this.frame(o.frame); x.globalCompositeOperation = 'multiply'; x.fillStyle = this.gp ||= x.createPattern(this.grain, 'repeat'); x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over';
  }
  figures(s, dt) { const F = this.f3; F.fit(LIVE * 1.8 * SC(P.D * .4) * this.zoom * this.k); F.begin(); for (const p of s.ps) { p.cell = p.cast = null; const id = this.who3[p.t]?.[p.i]; if (!id || p.gone || !p.m) continue; const [X] = this.pr(p.x, p.z), w = this.W / 2 / this.zoom + 90; const B = this.body[p.t * 9 + p.i] ||= new Body(); const q = B.step(p, dt); if (Math.abs(X - this.cam) > w) continue; p.cell = F.put(id, q, B.yaw, { down: 17, span: 3.6 }); p.cast = F.low ? null : F.put(id, q, B.yaw, { down: 30, span: 3.6, cast: SUN }); } F.shot(); }
  /* the sun stands on the right, so everybody's own shape lies on the grass to the left of him */
  cast(p) { const c = p.cast; if (!c || p.gone) return; const up = p.y || 0, [X, Y, s] = this.pr(p.x + SUN[0] * up, p.z - SUN[1] * up), w = LIVE * 1.8 * s; this.x.globalAlpha = .42; this.x.drawImage(this.f3.pic, c[0], c[1], c[2], c[3], X - w / 2, Y - w * .8, w, w); this.x.globalAlpha = 1; }
  figure(p) { if (p.gone) return; if (this.f3 && p.cell) { const [X, Y, s] = this.pr(p.x, p.z, p.y), w = LIVE * 1.8 * s, c = p.cell; if (p.a !== undefined) this.x.globalAlpha = p.a; this.x.drawImage(this.f3.pic, c[0], c[1], c[2], c[3], X - w / 2, Y - w * .8, w, w); this.x.globalAlpha = 1; return; }
    const f = this.dress[p.t][p.c]; let i = f?.[p.f] || f?.idle; if (!i) return; const x = this.x, [X, Y, s] = this.pr(p.x, p.z, p.y), S = KID * s * (p.f === 'joy1' || p.f === 'kjump' ? 1.04 : 1) ; x.save(); x.translate(X, Y); x.scale(p.face * (p.sx || 1), p.sy || 1); if (p.rot) { x.translate(0, -S * .38); x.rotate(p.rot); x.translate(0, S * .38); } if (p.a !== undefined) x.globalAlpha = p.a; x.drawImage(i.c, (i.x - .47) * S, (i.y - .911) * S, i.w * S, i.h * S); x.restore();
  }
  football(b) { const x = this.x, [X, Y, s] = this.pr(b.x, b.z, b.y - P.R), r = P.R * s * 1.12; x.save(); x.translate(X, Y - r); x.fillStyle = '#1d1620'; x.beginPath(); x.arc(0, 0, r + (r * .1 + 1) / Math.max(1, this.zoom / 1.2), 0, 7); x.fill(); x.rotate(b.a % 6.2832); x.drawImage(this.ballImg, -r, -r, 2 * r, 2 * r); x.rotate(-(b.a % 6.2832)); x.globalCompositeOperation = 'multiply'; x.fillStyle = 'rgba(96,92,132,.34)'; x.beginPath(); x.arc(0, 0, r * .97, 0, 7); x.clip(); x.beginPath(); x.rect(-r, -r, 2 * r, 2 * r); x.arc(r * .34, -r * .36, r * .98, 0, 7, true); x.fill('evenodd'); x.restore(); }
  /* everybody stands on a patch of his team's colour: my side has a white rim, the other side a dark one with a gap in it */
  disc(p) { const x = this.x, [X, Y, s] = this.pr(p.x, p.z), r = .37 * s, q = Math.max(s / 135, .5 / this.css / this.zoom), mine = p.t === 0; x.save(); x.translate(X, Y - 1); x.scale(1, .5); x.globalAlpha = .82; x.fillStyle = this.mark1(p.t); x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.globalAlpha = 1; x.lineWidth = 5 * q; x.strokeStyle = mine ? '#fffdf6' : '#1d1620'; if (!mine) x.setLineDash([r * .9, r * .3]); x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); x.restore(); }
  /* the referee's card, held up over the child who earned it */
  book(p, red) { this.shown = { p, red, t: 0 }; }
  sheetCard(dt) { const c = this.shown; if (!c) return; c.t += dt; if (c.t > 1.9) { this.shown = null; return; } const x = this.x, [X, Y, s] = this.pr(c.p.x, c.p.z), k = Math.min(1, c.t * 5), h = .5 * s; x.save(); x.translate(X, Y - 1.5 * s - k * .35 * s); x.rotate(-.12 + Math.sin(c.t * 6) * .04); x.globalAlpha = Math.min(1, (1.9 - c.t) * 4); x.lineJoin = 'round'; x.lineWidth = .09 * s; x.strokeStyle = '#fffdf6'; x.strokeRect(-h * .35, -h / 2, h * .7, h); x.lineWidth = .035 * s; x.strokeStyle = '#1d1620'; x.strokeRect(-h * .35, -h / 2, h * .7, h); x.fillStyle = c.red ? '#d8262c' : '#ffd21f'; x.fillRect(-h * .35, -h / 2, h * .7, h); x.restore(); }
  /* an inked ring under the player you control, with the sprint left in the legs drawn as its length */
  ring(p) { const x = this.x, [X, Y, s] = this.pr(p.x, p.z), r = .5 * s, q = Math.max(s / 135, .8 / this.css / this.zoom * .5); x.save(); x.translate(X, Y - 2); x.scale(1, .55); x.lineCap = 'round'; x.lineWidth = 9 * q; x.strokeStyle = 'rgba(255,250,235,.55)'; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); x.lineWidth = 11 * q; x.strokeStyle = this.mark1(p.t); x.beginPath(); x.arc(0, 0, r, Math.PI / 2 - Math.PI * p.stam, Math.PI / 2 + Math.PI * p.stam); x.stroke(); x.restore(); }
  mark1(t) { const k = this.kit[t]; return k.id === 'coconut' ? '#7a5236' : k.c; }
  target(p) { const x = this.x, [X, Y, s] = this.pr(p.x, p.z); x.save(); x.translate(X, Y - 2); x.scale(1, .55); x.rotate(this.t * 1.4); x.setLineDash([.13 * s, .11 * s]); x.lineWidth = .05 * s; x.strokeStyle = 'rgba(255,250,235,.95)'; x.beginPath(); x.arc(0, 0, .46 * s, 0, 7); x.stroke(); x.restore(); }
  pointer(p, s) {
    const x = this.x, [X, Y, k] = this.pr(p.x, p.z, p.y), g = .82 / this.zoom, y = Y - (this.f3 ? 1.66 : 1.38) * k - 6 + Math.sin(this.t * 5) * 3, w = this.W / 2 / this.zoom - 40, h = this.H / 2 / this.zoom - 40, dx = X - this.cam, dy = Y - .6 * k - this.cy; x.save();
    if (Math.abs(dx) > w + 26 || Math.abs(dy) > h + 26) { const m = Math.min(w / Math.abs(dx || 1), h / Math.abs(dy || 1)), u = 1 + Math.sin(this.t * 7) * .012; x.translate(this.cam + dx * m * u, this.cy + dy * m * u); x.rotate(Math.atan2(dy, dx)); x.scale(1.5 * g, 1.5 * g); x.lineJoin = 'round'; x.beginPath(); x.moveTo(16, 0); x.lineTo(-10, -17); x.lineTo(-4, 0); x.lineTo(-10, 17); x.closePath(); x.lineWidth = 9; x.strokeStyle = '#2b2226'; x.stroke(); x.fillStyle = this.kit[p.t].c; x.fill(); x.restore(); return; }   // your player is outside the picture: this way
    x.translate(X, y); x.scale(g, g);
    if (s.hold) {   // how far the pass, the through ball or the high ball will go
      const w = 84, c = s.hold.w; x.lineCap = 'round'; x.lineWidth = 14; x.strokeStyle = 'rgba(38,28,30,.8)'; x.beginPath(); x.moveTo(-w / 2, 0); x.lineTo(w / 2, 0); x.stroke(); x.lineWidth = 9.5; x.strokeStyle = '#fbf4e2'; x.stroke(); x.lineWidth = 9.5; x.strokeStyle = { a: '#e2821e', c: '#2f7f7a', v: '#7d4d98' }[s.hold.k]; x.beginPath(); x.moveTo(-w / 2, 0); x.lineTo(-w / 2 + w * Math.max(.02, c), 0); x.stroke();
    } else if (s.charge >= 0) {   // the brush presses harder the longer you hold
      const w = 96, c = s.charge, hot = s.ink >= 1; x.lineCap = 'round'; x.lineWidth = 15; x.strokeStyle = 'rgba(38,28,30,.8)'; x.beginPath(); x.moveTo(-w / 2, 0); x.lineTo(w / 2, 0); x.stroke(); x.lineWidth = 10; x.strokeStyle = '#fbf4e2'; x.stroke(); if (hot) { x.strokeStyle = 'rgba(200,50,47,.45)'; x.lineWidth = 3; x.beginPath(); x.moveTo(-w / 2 + w * .7, -9); x.lineTo(-w / 2 + w * .7, 9); x.stroke(); }
      x.fillStyle = hot && c >= .7 ? (Math.sin(this.t * 30) > 0 ? '#ffd34d' : this.kit[p.t].c) : c > .94 ? '#c8322f' : this.mark1(p.t); x.beginPath(); x.moveTo(-w / 2, -1.5); x.lineTo(-w / 2 + w * c, -1.5 - 4.5 * c); x.arc(-w / 2 + w * c, 0, 1.5 + 4.5 * c, -1.57, 1.57); x.lineTo(-w / 2, 1.5); x.fill();
    } else { x.fillStyle = '#2b2226'; x.beginPath(); x.moveTo(-13, -13); x.quadraticCurveTo(0, -17, 13, -13); x.quadraticCurveTo(6, -2, 0, 5); x.quadraticCurveTo(-6, -2, -13, -13); x.fill(); x.fillStyle = this.kit[p.t].c; x.beginPath(); x.moveTo(-8, -11); x.quadraticCurveTo(0, -13.5, 8, -11); x.quadraticCurveTo(4, -3, 0, 1); x.quadraticCurveTo(-4, -3, -8, -11); x.fill(); } x.restore();
  }
  /* the near side of the net and the near post stand in front of a ball that is in the goal */
  sideNet(b) {
    const x = this.x, m = b.x < 0 ? -1 : 1, c = this.pano.width / WIDE; if (Math.abs(b.x) < L - 2) return; const n = this.pr(L, G0), t = this.pr(L, G0, GH), u = this.pr(L + .7 / U, G0, GH), v = this.pr(L + 1.5 / U, G0); x.save(); x.scale(m, 1);
    const clip = (pts, a) => { x.save(); x.globalAlpha = a; x.beginPath(); pts.forEach(p => x.lineTo(p[0], p[1])); x.closePath(); x.clip(); const l = t[0] - 14, h = t[1] - 14, W = v[0] - l + 20, H = n[1] - h + 20; x.drawImage(this.pano, (X0 + l) * c, h * c, W * c, H * c, l, h, W, H); x.restore(); };
    if (b.net) clip([t, u, v, n], .42); clip([[t[0] - 7, t[1] - 7], [t[0] + 7, t[1] - 7], [n[0] + 7, n[1] + 3], [n[0] - 7, n[1] + 3]], 1); x.restore();
  }
  bulge(b) { const g = b.hit = (b.hit ?? this.t), u = this.t - g; if (u > .9) return; const e = Math.exp(-u * 5) * Math.cos(u * 20), x = this.x, m = Math.sign(b.x), [X, Y] = this.pr(m * (L + .8), clamp(b.z, G0, G1), Math.min(1.1, b.y + .2)), r = 84; x.save(); x.beginPath(); for (const q of [[L, G0], [L, G0, GH], [L, G1, GH], [L + .7 / U, G1, GH], [L + 1.5 / U, G1], [L + 1.5 / U, G0]]) x.lineTo(this.pr(m * q[0], q[1], q[2])[0], this.pr(m * q[0], q[1], q[2])[1]); x.closePath(); x.clip(); x.beginPath(); x.ellipse(X, Y, r, r * .9, 0, 0, 7); x.clip(); x.translate(X, Y); x.scale(1 + e * .16, 1 + e * .16); x.translate(-X + m * e * 9, -Y); this.picture(this.pano); x.restore(); }
  /* after a goal the stands jump, strip by strip */
  wave() { const x = this.x, k = this.pano.width / WIDE, a = Math.min(1, this.cheer) * 8, w = 26, y0 = 18, y1 = UP - 52, vis = this.W / 2 / this.zoom; if (this.cy - this.H / 2 / this.zoom > y1) return; for (const m of [1, -1]) { x.save(); x.scale(m, 1); for (let u = 0; u < HALF - w; u += w) { if (Math.abs(m * u - this.cam) > vis + w) continue; const dy = Math.max(0, Math.sin(this.t * 9 - u * .022 * m)) * a; x.drawImage(this.pano, (X0 + u) * k, y0 * k, w * k, (y1 - y0) * k, u, y0 - dy, w + .6, y1 - y0 + dy); } x.restore(); } }
  wash(fill = () => this.picture(this.pano)) { const x = this.x, p = sm(clamp(this.paint, 0, 1)), R = seeded(9); x.save(); x.beginPath(); for (let j = 0; j < 7; j++) { const X = this.cam + (R() - .5) * this.W * 1.1, Y = this.cy + (R() - .5) * 800, r = p * (300 + R() * 560) * 1.35; x.moveTo(X + r, Y); for (let i = 1; i <= 26; i++) { const a = i / 26 * 6.2832, q = r * (1 + Math.sin(a * 5 + j) * .06 + Math.sin(a * 11 + j * 2) * .035 + Math.sin(a * 23 + j) * .015); x.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); } } x.clip(); fill(); x.restore(); }
  rays() { const x = this.x, t = this.t; if (!this.venue.rays) return this.bulbs(); const V = this.venue.rays; x.save(); x.globalCompositeOperation = 'screen'; x.translate(this.W + 60 - this.pan * .05, -70); x.rotate(2.32); for (let i = 0; i < 6; i++) { const a = V * (.085 + .05 * Math.sin(t * .9 + i * 1.9)), y = -170 + i * 66, h = x.createLinearGradient(0, 0, 940, 0); h.addColorStop(0, `rgba(255,216,120,${a * 1.5})`); h.addColorStop(1, 'rgba(255,190,80,0)'); x.fillStyle = h; x.beginPath(); x.moveTo(0, y); x.lineTo(1000, y * 1.35 - 16); x.lineTo(1000, y * 1.35 + 30 + i * 3); x.lineTo(0, y + 15 + i % 3 * 8); x.fill(); } x.restore(); }
  /* up in the clouds a few of them drift past in front of the pitch */
  mist() {
    const x = this.x, W = this.W; this.puffs ||= [0, 1, 2].map(j => { const c = canvas(520, 220), y = c.getContext('2d'), R = seeded(31 + j); for (let i = 0; i < 15; i++) { const u = i / 14, r = 30 + 62 * Math.sin(u * 3.14) * (.6 + R() * .5), X = 60 + u * 400, Y = 150 - r * .45 + R() * 20, g = y.createRadialGradient(X, Y - r * .2, r * .3, X, Y, r); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.72, 'rgba(250,252,255,.32)'); g.addColorStop(1, 'rgba(226,238,248,0)'); y.fillStyle = g; y.fillRect(X - r, Y - r, 2 * r, 2 * r); } return c; });
    for (let i = 0; i < 5; i++) { const w = 380 + i % 3 * 90, X = ((i * 437 + this.t * (13 + i * 4) - this.pan * 1.22) % (W + 700) + W + 700) % (W + 700) - 520, Y = i < 3 ? 622 + i * 16 : 4 + i * 9; x.globalAlpha = i < 3 ? .8 : .5; x.drawImage(this.puffs[i % 3], X, Y, w, w * .42); } x.globalAlpha = 1;
  }
  /* night on the roofs: the lamps breathe instead of the sun */
  bulbs() { const x = this.x, t = this.t; x.save(); x.globalCompositeOperation = 'screen'; for (let i = 0; i < 5; i++) { const X = ((i * 460 - this.pan * .8) % 2300 + 2300) % 2300 - 200, a = .16 + .05 * Math.sin(t * 1.3 + i * 2.1), g = x.createRadialGradient(X, 40, 4, X, 60, 330); g.addColorStop(0, `rgba(255,214,120,${a})`); g.addColorStop(1, 'rgba(255,190,80,0)'); x.fillStyle = g; x.fillRect(X - 340, -20, 680, 420); } x.restore(); }
  frame(a) { const x = this.x, W = this.W, H = 720, m = 22 * a; x.save(); x.strokeStyle = '#fbf5e6'; x.lineWidth = m * 2; x.strokeRect(0, 0, W, H); x.strokeStyle = 'rgba(43,34,38,.85)'; x.lineWidth = 2.6; x.lineJoin = 'round'; const R = seeded(5); x.beginPath(); for (const [p, q, X, Y] of [[m, m, W - m, m], [W - m, m, W - m, H - m], [W - m, H - m, m, H - m], [m, H - m, m, m]]) { x.moveTo(p, q); for (let i = 1; i <= 14; i++) x.lineTo(mix(p, X, i / 14) + (R() - .5) * 3, mix(q, Y, i / 14) + (R() - .5) * 3); } x.stroke(); x.restore(); }

  /* ---- paint that flies ---- */
  splash(X, Z, y, color, n = 16, v = 3.2, size = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = v * (.3 + Math.random()); this.fx.push({ k: 'd', x: X, y, z: Z, vx: Math.cos(a) * u, vz: Math.sin(a) * u * .5, vy: 1 + Math.random() * v * .9, r: (.018 + Math.random() * .05) * size, c: color, t: 0, d: .9 + Math.random() * .6 }); } }
  puff(X, Z, n = 5) { for (let i = 0; i < n; i++) this.fx.push({ k: 'p', x: X + (Math.random() - .5) * .3, y: .05, z: Z, vx: (Math.random() - .5) * 1.4, vz: 0, vy: .3 + Math.random() * .5, r: .07 + Math.random() * .08, c: '#e9e2b8', t: 0, d: .45 }); }
  burst(X, Z, y) { this.fx.push({ k: 'b', x: X, y, z: Z, t: 0, d: .16, vx: 0, vz: 0, vy: 0, r: .3, c: '#fff4cf' }); }
  stain(X, Z, y, team) { const [x, Y, s] = this.pr(X, Z, y), n = this.stains.length; this.stains.push({ X, Z, x, y: Y, w: 3 * s, h: 1.7 * s, r: n * 1.3, a: .8, c: this.splat[team][n % 3], t: this.t }); }
  effects(dt) {
    const x = this.x; this.fx = this.fx.filter(p => (p.t += dt) < p.d); for (const p of this.fx) {
      if (p.k === 'd') { p.vy -= 9 * dt; if (p.y <= 0 && p.vy < 0) { p.y = 0; p.vx = p.vy = p.vz = 0; } } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const [X, Y, s] = this.pr(p.x, clamp(p.z, -1, D + 2), p.y), u = p.t / p.d; x.globalAlpha = Math.min(1, (1 - u) * 2) * (p.k === 'p' ? .5 : .92);
      if (p.k === 'b') { x.save(); x.translate(X, Y); x.scale(s / 135, s / 135); x.strokeStyle = p.c; x.lineCap = 'round'; x.lineWidth = 7 * (1 - u) + 1; for (let i = 0; i < 9; i++) { const a = i * .698 + .2; x.beginPath(); x.moveTo(Math.cos(a) * (16 + u * 26), Math.sin(a) * (16 + u * 26)); x.lineTo(Math.cos(a) * (30 + u * 48), Math.sin(a) * (30 + u * 48)); x.stroke(); } x.restore(); }
      else { if (s <= 0 || s > 1400) continue; const r = Math.min(this.close ? 15 + p.r * 200 : 1e3, p.r * s * 1.35 * (p.k === 'p' ? 1 + u * 1.6 : 1)), sp = Math.hypot(p.vx, p.vy), D = this.drop?.[p.c]; if (D && r > 2.5) { const g = p.y <= 0 ? .5 : 1; x.save(); x.translate(X, Y); x.rotate(p.y <= 0 ? 0 : -Math.atan2(p.vy, p.vx || .01)); x.drawImage(D[p.r * 997 % 3 | 0], -r * 1.15 * (1 + Math.min(.9, sp * .14)), -r * 1.15 * g, 2.3 * r * (1 + Math.min(.9, sp * .14)), 2.3 * r * g); x.restore(); continue; } x.fillStyle = p.c; x.beginPath(); x.ellipse(X, Y, r * (1 + Math.min(.9, sp * .12)), p.y <= 0 && p.k === 'd' ? r * .45 : r, -Math.atan2(p.vy, p.vx || .01), 0, 7); x.fill(); } } x.globalAlpha = 1;
  }
  /* a brush stroke that follows a hard shot; the team's own colour, thick and dripping, behind a super shot */
  mark(b, team, sup) { this.trail.push({ x: b.x, y: b.y, z: b.z, t: this.t, s: sup, c: team }); }
  ribbon() {
    const x = this.x; this.trail = this.trail.filter(p => this.t - p.t < (p.s ? 1.3 : .32)); const n = this.trail.length; if (n < 2) return; x.save(); x.lineCap = 'round'; for (let i = 1; i < n; i++) { const a = this.trail[i - 1], b = this.trail[i]; if (b.t - a.t > .12) continue; const [X, Y, s] = this.pr(a.x, a.z, a.y), [U, V] = this.pr(b.x, b.z, b.y), age = (this.t - b.t) / (b.s ? 1.3 : .32), w = (b.s ? .2 : .13) * s * (1 - age * .55); if (b.s) { x.globalAlpha = (1 - age) * .9; x.strokeStyle = this.kit[b.c].c; x.lineWidth = w * (1.5 + Math.sin(i * 1.7) * .16); x.beginPath(); x.moveTo(X, Y); x.lineTo(U, V); x.stroke(); x.strokeStyle = this.kit[b.c].d; x.globalAlpha *= .5; x.lineWidth = w * .16; for (const o of [-.5, -.1, .38]) { x.beginPath(); x.moveTo(X, Y + o * w); x.lineTo(U, V + o * w); x.stroke(); } if (i % 5 === 0) { x.lineWidth = w * .2; x.strokeStyle = this.kit[b.c].c; x.globalAlpha = (1 - age) * .9; x.beginPath(); x.moveTo(X, Y + w * .5); x.lineTo(X, Y + w * .5 + age * 70); x.stroke(); } } else { x.globalAlpha = (1 - age) * .5; x.strokeStyle = '#fff8e2'; x.lineWidth = w; x.beginPath(); x.moveTo(X, Y); x.lineTo(U, V); x.stroke(); } } x.restore();
  }
}

/* which drawing shows what a player is doing */
export function pose(p, t, held) {
  const a = p.act, v = Math.hypot(p.vx, p.vz), k = p.i === 0, o = { t: p.t, i: p.i, c: p.c, x: p.x, z: p.z, y: p.y, face: p.face, stam: p.stam, f: 'idle', m: { a: a && { k: a.k, t: a.t, s: a.s, d: a.d, n: a.n, at: a.at }, cel: p.cel, vx: p.vx, vz: p.vz, ph: p.ph, up: p.aloft, held: k && held, gk: k } };
  if (a) {
    if (a.k === 'kick') o.f = a.t < .1 ? 'kick1' : a.t < .22 ? 'kick3' : a.t < .33 && !k ? 'kick4' : 'kick5';
    else if (a.k === 'slide') { o.f = a.t < .55 ? 'slide' : 'idle'; } else if (a.k === 'head') { o.f = 'joy1'; o.rot = (a.t < a.at ? -.12 : .16) * p.face; }
    else if (a.k === 'trick') { const u = a.t / a.d; o.f = a.n === 'stop' ? 'kick1' : 'run' + (Math.floor(p.ph * 8) % 8); if (a.n === 'step') o.rot = Math.sin(u * Math.PI * 2) * .13; else if (a.n === 'turn') o.face = Math.cos(u * Math.PI * 2) < 0 ? -p.face : p.face; else o.rot = Math.sin(u * Math.PI) * .12 * p.face; }
    else if (a.k === 'trip') o.f = a.t < .62 ? 'trip' : 'sad'; else if (a.k === 'sad') { o.f = 'sad'; o.sy = 1 + Math.sin(t * 2 + p.i) * .008; }
    else if (a.k === 'joy') { const u = (a.t * 1.25 + p.i * .37) % 1; if (k) { o.f = u < .3 ? 'kidle' : 'kjump'; } else o.f = u < .2 ? 'joy0' : p.i & 1 ? 'joy1' : 'cheer'; if (u > .2 && a.n !== 'knees') { const w = (u - .2) / .8; o.y = .23 * 4 * w * (1 - w); } }
    else if (a.k === 'dive') { if (a.t > .74) o.f = 'kidle'; else { o.f = 'kdive'; const g = p.face, near = a.s < 0; o.face = near ? g * -1 : g; const up = clamp(1 - a.t / .3, 0, 1) * .5; o.rot = (near ? .42 : -.42) + (near ? -up : -up * .4); if (a.t > .5) o.rot *= 1 - (a.t - .5) / .24; } }
    else if (a.k === 'throw') { o.f = a.t < .24 ? 'cheer' : 'run2'; } else if (a.k === 'off') { o.f = 'run' + (Math.floor(p.ph * 8) % 8); o.gone = p.gone; }
    else if (a.k === 'jump') o.f = a.t < .7 ? 'kjump' : 'kidle'; else if (a.k === 'catch') o.f = 'kcatch';
  } else if (p.aloft) o.f = 'cheer'; else if (k && held) o.f = 'kcatch';
  else if (v > (k ? 1.5 : .55)) { const i = Math.floor(p.ph * 8) % 8; o.f = 'run' + (k ? i & 6 : i); }
  else if (k) { o.f = v > .4 ? 'run' + (Math.floor(p.ph * 8) % 8 & 6) : 'kidle'; o.sy = 1 + Math.sin(t * 5) * .012; } else { o.f = 'idle'; o.sy = 1 + Math.sin(t * 3.4 + p.i * 1.7 + p.t) * .011; }
  return o;
}

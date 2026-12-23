/* 2D painting shared by the 3D model atlas and the menus: faces, kits, crests. */
import { mix } from './toon.js';
export const EX = { calm: 0, blink: 1, set: 2, shout: 3, joy: 4, sad: 5, shock: 6, fierce: 7 };
export const SKIN = ['#f1c9a0', '#e3b083', '#cf9565', '#a86f45'];
export const FONT = 'Lalezar, "Readex Pro", sans-serif';

/* s is the size of the square cell; the face is drawn as seen from the front */
export function drawFace(g, s, { eye, brow, skin, mark = 0, ex = 0, glow = null, thick = 1 }) {
  g.save(); g.scale(s / 256, s / 256); const ink = '#1c1220', sh = mix(skin, '#8a4a5e', .3); g.lineCap = g.lineJoin = 'round';
  const eyeAt = (cx, m) => {
    g.save(); g.translate(cx, 140); g.scale(m, 1); // m = -1 mirrors the right eye
    const wide = ex === EX.shock ? 1.18 : ex === EX.fierce ? .84 : ex === EX.set ? .92 : 1;
    if (ex === EX.blink || ex === EX.joy) { g.strokeStyle = ink; g.lineWidth = 8; g.beginPath(); if (ex === EX.joy) { g.moveTo(-27, 14); g.quadraticCurveTo(-2, -24, 27, 10); } else { g.moveTo(-26, 6); g.quadraticCurveTo(0, 22, 27, 3); } g.stroke(); }
    else {
      g.save(); g.beginPath(); g.moveTo(-23, -8 * wide); g.bezierCurveTo(-15, -36 * wide, 17, -40 * wide, 29, -12); g.bezierCurveTo(30, 16, 17, 34 * wide, 0, 33 * wide); g.bezierCurveTo(-16, 32 * wide, -25, 12, -23, -8 * wide); g.closePath(); g.fillStyle = '#ffffff'; g.fill(); g.clip();
      g.fillStyle = 'rgba(110,90,150,.38)'; g.fillRect(-40, -44, 80, 26);
      const r = ex === EX.shock ? 12 : 20, ic = eye; g.fillStyle = mix(ic, '#120818', .45); g.beginPath(); g.ellipse(2, 0, r, r * 1.35, 0, 0, 7); g.fill();
      g.fillStyle = ic; g.beginPath(); g.ellipse(2, 7, r * .84, r * 1.05, 0, 0, 7); g.fill(); g.fillStyle = mix(ic, '#ffffff', .5); g.beginPath(); g.ellipse(2, 16, r * .6, r * .45, 0, 0, 7); g.fill();
      if (ex !== EX.fierce) { g.fillStyle = ink; g.beginPath(); g.ellipse(2, 0, r * .4, r * .62, 0, 0, 7); g.fill(); } else { g.strokeStyle = glow || '#fff'; g.lineWidth = 5; g.beginPath(); g.ellipse(2, 0, r * .62, r * .9, 0, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(2, 0, 4, 13, 0, 0, 7); g.fill(); }
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-5 * m, -12, 7, 9, 0, 0, 7); g.fill(); g.beginPath(); g.arc(9 * m, 13, 4, 0, 7); g.fill(); g.restore();
      g.strokeStyle = ink; g.lineWidth = 9; g.beginPath(); g.moveTo(-25, -9 * wide); g.bezierCurveTo(-15, -38 * wide, 17, -42 * wide, 31, -11); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(28, -16); g.lineTo(38, -21); g.stroke();
      g.lineWidth = 3; g.beginPath(); g.moveTo(-9, 33 * wide); g.quadraticCurveTo(6, 36 * wide, 17, 27 * wide); g.stroke();
      if (ex === EX.sad) { g.fillStyle = '#a9defa'; g.beginPath(); g.ellipse(16, 38, 6, 10, .2, 0, 7); g.fill(); }
    }
    const [b0, b1, b2] = { [EX.set]: [-34, -45, -56], [EX.fierce]: [-26, -42, -60], [EX.shout]: [-40, -52, -58], [EX.sad]: [-64, -58, -44], [EX.shock]: [-66, -76, -70], [EX.joy]: [-46, -60, -52] }[ex] || [-50, -60, -54];
    g.fillStyle = brow; g.beginPath(); g.moveTo(-24, b0 + 5 * thick); g.quadraticCurveTo(4, b1 - 5 * thick, 36, b2); g.quadraticCurveTo(6, b1 + 7 * thick, -22, b0 + 14 * thick); g.closePath(); g.fill(); g.restore();
  };
  eyeAt(78, -1); eyeAt(178, 1);
  g.fillStyle = sh; g.beginPath(); g.moveTo(126, 174); g.lineTo(134, 182); g.lineTo(122, 183); g.closePath(); g.fill();
  g.fillStyle = 'rgba(236,92,92,.22)'; for (const x of [52, 204]) { g.beginPath(); g.ellipse(x, 186, 20, 10, 0, 0, 7); g.fill(); }
  g.strokeStyle = ink; g.lineWidth = 5; const mouth = (pts, fill) => { g.beginPath(); pts(); if (fill) { g.fillStyle = fill; g.fill(); } g.stroke(); };
  if (ex === EX.shout || ex === EX.joy) { mouth(() => { g.moveTo(104, 203); g.quadraticCurveTo(128, 196, 152, 203); g.quadraticCurveTo(148, ex === EX.joy ? 230 : 240, 128, ex === EX.joy ? 230 : 240); g.quadraticCurveTo(107, ex === EX.joy ? 230 : 240, 104, 203); }, '#7c1f2f'); g.fillStyle = '#fff'; g.fillRect(110, 203, 36, 7); g.fillStyle = '#ef7d83'; g.beginPath(); g.ellipse(128, 229, 12, 5, 0, 0, 7); g.fill(); }
  else if (ex === EX.fierce) { mouth(() => { g.moveTo(100, 205); g.quadraticCurveTo(128, 198, 158, 201); g.quadraticCurveTo(156, 224, 128, 225); g.quadraticCurveTo(104, 224, 100, 205); }, '#ffffff'); g.lineWidth = 3; g.beginPath(); g.moveTo(103, 213); g.lineTo(155, 212); for (const x of [115, 128, 141]) { g.moveTo(x, 203); g.lineTo(x, 223); } g.stroke(); }
  else if (ex === EX.shock) mouth(() => g.ellipse(128, 215, 9, 12, 0, 0, 7), '#7c1f2f'); else if (ex === EX.sad) mouth(() => { g.moveTo(110, 217); g.quadraticCurveTo(128, 203, 146, 217); }); else if (ex === EX.set) mouth(() => { g.moveTo(112, 211); g.quadraticCurveTo(132, 207, 146, 203); }); else mouth(() => { g.moveTo(110, 206); g.quadraticCurveTo(128, 217, 146, 206); });
  if (mark === 1) { g.fillStyle = '#fff3e2'; g.save(); g.translate(128, 170); g.rotate(-.12); g.fillRect(-19, -8, 38, 15); g.lineWidth = 3; g.strokeRect(-19, -8, 38, 15); g.restore(); }
  if (mark === 2) { g.strokeStyle = mix(skin, '#8a2f2f', .55); g.lineWidth = 5; g.beginPath(); g.moveTo(196, 176); g.lineTo(218, 200); g.moveTo(214, 178); g.lineTo(200, 196); g.stroke(); }
  g.restore();
}
/* Sadu weaving band: the triangles and diamonds of a Najdi tent strip */
export function sadu(g, x, y, w, h, a, b, n = 12) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = a; g.fillRect(x, y, w, h); const s = w / n; g.fillStyle = b; for (let i = 0; i < n; i++) { const c = x + (i + .5) * s, m = y + h / 2; g.beginPath(); if (i % 2) { g.moveTo(c - s * .42, m); g.lineTo(c, y + h * .12); g.lineTo(c + s * .42, m); g.lineTo(c, y + h * .88); } else { g.moveTo(c - s * .5, y + h * .1); g.lineTo(c, m); g.lineTo(c - s * .5, y + h * .9); g.moveTo(c + s * .5, y + h * .1); g.lineTo(c, m); g.lineTo(c + s * .5, y + h * .9); } g.fill(); } g.fillRect(x, y, w, h * .08); g.fillRect(x, y + h * .92, w, h * .08); g.restore(); }

export const onColor = c => { const n = parseInt(c.slice(1), 16), l = (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11; return l > 150 ? '#1a1322' : '#ffffff'; };
/* the shirt, unrolled: front centre at a quarter of the width, back centre at three quarters */
export function drawShirt(g, w, h, team, num, name, gk) {
  const A = gk ? team.gk : team.kit, B = gk ? mix(team.gk, '#1a1322', .72) : team.kit2, F = w * .25, K = w * .75, id = team.id; g.fillStyle = A; g.fillRect(0, 0, w, h); g.fillStyle = B;
  if (!gk) {
    if (id === 'riyadh') for (const c of [F, K]) { g.beginPath(); g.moveTo(c - w * .2, 0); g.lineTo(c - w * .11, 0); g.lineTo(c + w * .2, h); g.lineTo(c + w * .1, h); g.fill(); }
    if (id === 'qassim') sadu(g, 0, h * .3, w, h * .2, B, mix(A, '#000000', .35), 20);
    if (id === 'jeddah') for (let k = 0; k < 3; k++) { g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, h * (.62 + k * .15) + Math.sin(x / w * Math.PI * 12) * h * .035); for (let x = w; x >= 0; x -= 8) g.lineTo(x, h * (.68 + k * .15) + Math.sin(x / w * Math.PI * 12) * h * .035); g.fill(); }
    if (id === 'eastern') { for (const c of [F, K]) { g.beginPath(); g.moveTo(c - w * .25, h); g.lineTo(c - w * .25, h * .62); for (let i = 0; i <= 8; i++) g.lineTo(c - w * .25 + w * .5 * i / 8, h * (i % 2 ? .52 : .78)); g.lineTo(c + w * .25, h); g.fill(); } }
    if (id === 'asir') for (let i = 0; i < 10; i++) g.fillRect(w * (i / 10 + .03), 0, w * .022, h);
    if (id === 'tabuk') { g.fillRect(0, 0, w, h * .2); g.globalAlpha = .9; for (const c of [F, K]) { g.beginPath(); g.moveTo(c - w * .25, h * .2); g.lineTo(c, h * .46); g.lineTo(c + w * .25, h * .2); g.fill(); } g.globalAlpha = 1; }
    if (id === 'hail') for (let i = 0; i < 4; i++) g.fillRect(0, h * (.2 + i * .22), w, h * .07);
    if (id === 'jazan') { g.fillRect(0, 0, w * .02, h); for (const c of [F, K]) { g.beginPath(); g.moveTo(c + w * .06, 0); g.lineTo(c - w * .1, h * .52); g.lineTo(c - w * .01, h * .5); g.lineTo(c - w * .08, h); g.lineTo(c + w * .13, h * .4); g.lineTo(c + w * .04, h * .42); g.lineTo(c + w * .16, 0); g.fill(); } }
  } else for (let i = 0; i < 6; i++) { g.globalAlpha = .35; g.fillRect(0, h * (.1 + i * .16), w, h * .035); g.globalAlpha = 1; }
  sadu(g, 0, h * .9, w, h * .085, mix(A, '#000000', .25), B, 26);
  const T = onColor(A), text = (t, x, y, z) => { g.font = `${z}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = z * .16; g.strokeStyle = T === '#ffffff' ? '#1a1322' : '#ffffff'; g.strokeText(t, x, y); g.fillStyle = T; g.fillText(t, x, y); };
  text(name, K, h * .2, h * .15); text(num, K, h * .58, h * .52); text(num, F + w * .05, h * .42, h * .2);
  g.save(); g.translate(F - w * .055, h * .4); drawCrest(g, h * .2, team); g.restore();
}
/* one emblem per region, drawn in a 100 by 100 box */
const EMB = {
  riyadh: g => { g.beginPath(); g.moveTo(34, 82); g.lineTo(42, 18); g.quadraticCurveTo(50, 44, 58, 18); g.lineTo(66, 82); g.closePath(); g.fill(); g.fillRect(24, 78, 52, 7); },
  qassim: g => { g.beginPath(); g.moveTo(46, 84); g.quadraticCurveTo(50, 60, 47, 42); g.lineTo(54, 42); g.quadraticCurveTo(57, 60, 56, 84); g.fill(); for (const a of [-2.9, -2.45, -1.95, -1.2, -.7, -.25]) { g.save(); g.translate(50, 42); g.rotate(a); g.beginPath(); g.moveTo(0, -4); g.quadraticCurveTo(20, -11, 34, 5); g.quadraticCurveTo(18, 4, 0, 5); g.fill(); g.restore(); } },
  jeddah: g => { for (const y of [40, 58, 76]) { g.beginPath(); g.moveTo(18, y); g.quadraticCurveTo(30, y - 22, 46, y - 6); g.quadraticCurveTo(42, y - 12, 36, y - 8); g.quadraticCurveTo(44, y + 6, 56, y - 6); g.quadraticCurveTo(68, y - 20, 82, y - 2); g.lineTo(82, y + 5); g.quadraticCurveTo(50, y + 14, 18, y + 5); g.fill(); } },
  eastern: g => { g.beginPath(); g.moveTo(50, 14); g.bezierCurveTo(56, 34, 78, 42, 72, 64); g.bezierCurveTo(69, 80, 58, 86, 50, 86); g.bezierCurveTo(36, 86, 26, 76, 28, 60); g.bezierCurveTo(29, 50, 38, 48, 38, 36); g.bezierCurveTo(46, 40, 50, 30, 50, 14); g.fill(); },
  asir: g => { g.beginPath(); g.moveTo(14, 80); g.lineTo(36, 34); g.lineTo(48, 54); g.lineTo(62, 26); g.lineTo(88, 80); g.fill(); g.globalCompositeOperation = 'destination-out'; g.fillRect(10, 56, 60, 6); g.fillRect(34, 67, 60, 5); g.globalCompositeOperation = 'source-over'; },
  tabuk: g => { g.lineWidth = 7; g.lineCap = 'round'; g.strokeStyle = g.fillStyle; for (let i = 0; i < 6; i++) { g.save(); g.translate(50, 50); g.rotate(i * Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -34); g.moveTo(-10, -30); g.lineTo(0, -20); g.lineTo(10, -30); g.stroke(); g.restore(); } },
  hail: g => { g.beginPath(); g.moveTo(16, 70); g.lineTo(28, 36); g.lineTo(52, 20); g.lineTo(78, 32); g.lineTo(86, 62); g.lineTo(66, 82); g.lineTo(30, 82); g.fill(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 5; g.beginPath(); g.moveTo(52, 20); g.lineTo(46, 48); g.lineTo(66, 82); g.moveTo(46, 48); g.lineTo(16, 70); g.stroke(); g.globalCompositeOperation = 'source-over'; },
  jazan: g => { g.beginPath(); g.moveTo(58, 10); g.lineTo(26, 56); g.lineTo(46, 54); g.lineTo(38, 90); g.lineTo(74, 40); g.lineTo(54, 42); g.closePath(); g.fill(); }
};
const crests = {};
export function crestCanvas(team, s = 192) {
  if (crests[team.id]) return crests[team.id]; const c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'); g.scale(s / 100, s / 100);
  const e = document.createElement('canvas'); e.width = e.height = s; const q = e.getContext('2d'); q.scale(s / 100, s / 100); q.fillStyle = onColor(team.kit); EMB[team.id](q);
  const sh = k => { g.beginPath(); g.moveTo(50, 4 + k); g.lineTo(92 - k, 14 + k); g.lineTo(90 - k, 58); g.quadraticCurveTo(84 - k, 84 - k, 50, 97 - k); g.quadraticCurveTo(16 + k, 84 - k, 10 + k, 58); g.lineTo(8 + k, 14 + k); g.closePath(); };
  g.fillStyle = '#1a1322'; sh(0); g.fill(); g.fillStyle = '#ffffff'; sh(4); g.fill(); g.fillStyle = team.kit; sh(9); g.fill(); g.fillStyle = 'rgba(255,255,255,.16)'; g.save(); sh(9); g.clip(); g.fillRect(50, 0, 50, 100); g.restore(); g.drawImage(e, 22, 20, 56, 56); return crests[team.id] = c;
}
export const drawCrest = (g, s, team) => g.drawImage(crestCanvas(team), -s / 2, -s / 2, s, s);
export const crestURL = team => crestCanvas(team).toDataURL();

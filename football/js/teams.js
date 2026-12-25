/* The eight teams: their kit, taken from the fruit itself, and their five children (keeper, back, near wing, far wing, striker). */
const T = (id, n, c, d, s, trim, k, g, kids) => ({ id, n, c, d, s, trim, k, g, kids });
// c shirt, d deep ink, s shorts, trim collar and cuffs, k socks, g the keeper's shirt
export const TEAMS = [
  T('lemon', 'الليمون', '#f0c02c', '#7d5a0c', '#3f7040', '#4f8a3c', '#f6d65a', '#8a5cc0', [['puffs', 'نور'], ['jad', 'جاد'], ['coco1', 'زارا'], ['coco2', 'داني'], ['coco3', 'كاي']]),
  T('berry', 'التوت', '#3a4fa3', '#1f2b63', '#efe6d2', '#f4ecd8', '#5f4db0', '#7a57b8', [['berr3', 'ميلو'], ['bob', 'مايا'], ['berr1', 'ريان'], ['berr2', 'مينا'], ['berr4', 'لونا']]),
  T('pomegranate', 'الرمان', '#c22f3c', '#6f1722', '#6f1d33', '#f3dcae', '#f3e3c2', '#e0a35c', [['lemo2', 'كريم'], ['boy', 'كنان'], ['lemo1', 'ليلى'], ['lemo3', 'زين'], ['braids', 'سلمى']]),
  T('coconut', 'جوز الهند', '#f3ead6', '#4d3322', '#6b4a32', '#8a6242', '#f3ead6', '#6b4a32', [['keeper', 'تيم'], ['girl2', 'لانا'], ['oran1', 'نوح'], ['oran2', 'نينا'], ['spike2', 'سامي']]),
  T('orange', 'البرتقال', '#ef7a1c', '#8a3d0a', '#fff1d8', '#fff1d8', '#ef7a1c', '#fff1d8', [['wate3', 'ليو'], ['wate1', 'تارا'], ['wate2', 'روز'], ['drag4', 'كيرا'], ['ears', 'آدم']]),
  T('grape', 'العنب', '#8a55bd', '#43205f', '#4a2568', '#66983f', '#66983f', '#f0b93a', [['grap2', 'رامي'], ['grap5', 'سليم'], ['grap1', 'ميرا'], ['grap4', 'ديما'], ['grap3', 'بدر']]),
  T('melon', 'البطيخ', '#3f9350', '#1f5230', '#e04a4d', '#f6f0dc', '#8fcb62', '#e04a4d', [['pome1', 'يونس'], ['pome3', 'عمر'], ['pome2', 'يارا'], ['pome4', 'دانا'], ['pome5', 'فارس']]),
  T('dragon', 'فاكهة التنين', '#e6427f', '#7d1743', '#fbf6ea', '#a7d356', '#e6427f', '#ffd84a', [['drag5', 'تيتو'], ['big', 'زيد'], ['drag2', 'بيلا'], ['drag1', 'ريو'], ['drag3', 'غيث']])
];
/* Four stadiums. Each ground moves the ball in its own way (the numbers are in sim.js); warm and cool are the light on the children. */
export const VENUES = [
  { id: 'grass', n: 'المدرّج', d: 'عشب عادي، كرة مألوفة', warm: 'rgba(255,222,130,.16)', cool: 'rgba(38,52,86,.24)', rays: 1, air: ['#e3ebec', '#9cc6de'] },
  { id: 'harbour', n: 'الميناء', d: 'الموج يميل بالملعب، والكرة تنزلق معه', warm: 'rgba(255,190,96,.26)', cool: 'rgba(92,44,72,.26)', rays: 1.2, air: ['#f6e3bd', '#e9b48f'] },
  { id: 'clouds', n: 'الغيوم', d: 'الكرة خفيفة وتطير أعلى', warm: 'rgba(255,250,226,.18)', cool: 'rgba(44,96,130,.20)', rays: .5, mist: 1, still: 1, air: ['#7fd0dc', '#46aac6'] },
  { id: 'roof', n: 'السطوح', d: 'أرض صلبة، والكرة أسرع', warm: 'rgba(255,206,110,.24)', cool: 'rgba(26,24,84,.42)', rays: 0, still: 1, hard: 1, air: ['#34315a', '#1d1c3a'] }
];

/* Shirt patterns are drawn flat on a sheet 200 px to the length of the shirt: collar at y = 50, hem at y = 250, chest in the middle (x = 150). */
export const UNIT = 200, OX = 150, OY = 50;
const TAU = Math.PI * 2;
function pen(x, R) {
  const j = q => (R() - .5) * q;
  return {
    j, fill(c) { x.fillStyle = c; x.fillRect(-10, -10, 330, 330); },
    dot(X, Y, r, c, k = 1) { x.fillStyle = c; x.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, q = r * (1 + j(.1)); x.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q * k); } x.fill(); },
    drop(X, Y, r, a, c) { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = c; x.beginPath(); x.moveTo(0, -r * 1.5); x.quadraticCurveTo(r * 1.1, -r * .1, r * .72, r * .6); x.quadraticCurveTo(0, r * 1.35, -r * .72, r * .6); x.quadraticCurveTo(-r * 1.1, -r * .1, 0, -r * 1.5); x.fill(); x.restore(); },
    line(p, w, c) { x.strokeStyle = c; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); p.forEach(q => x.lineTo(q[0] + j(2), q[1] + j(2))); x.stroke(); }
  };
}
export const PATTERN = {
  // one big slice of lemon across the chest
  lemon(x, p) { p.fill('#f0c02c'); p.dot(158, 140, 66, '#dc8f12'); p.dot(158, 140, 59, '#fff7da'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2; x.save(); x.translate(158 + Math.cos(a) * 7, 140 + Math.sin(a) * 7); x.rotate(a); x.fillStyle = i % 2 ? '#f6d23a' : '#f9de5c'; x.beginPath(); x.moveTo(0, 0); x.lineTo(43, -16); x.quadraticCurveTo(52, 0, 43, 16); x.fill(); x.restore(); } },
  // berries piled on each other, each with its little crown
  berry(x, p) { p.fill('#263578'); const C = ['#3f66bd', '#6a4db4', '#3a4fa3', '#8a5cc4', '#4d8bcb']; let n = 0; for (let r = 0; r < 7; r++) for (let q = 0; q < 6; q++) { const X = 18 + q * 52 + (r % 2) * 26 + p.j(10), Y = 22 + r * 40 + p.j(8), c = C[(n += 1 + (q & 1)) % 5]; p.dot(X, Y, 29, '#1f2b63'); p.dot(X, Y, 26, c); p.dot(X - 9, Y - 10, 6, '#dfe6f7'); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; p.line([[X + 5, Y + 5], [X + 5 + Math.cos(a) * 9, Y + 5 + Math.sin(a) * 9]], 4, '#1f2b63'); } } },
  // a pomegranate broken open: seeds spill up from the hem
  pomegranate(x, p) { p.fill('#c22f3c'); x.fillStyle = '#f6dfb4'; x.beginPath(); x.moveTo(-10, 320); [[-10, 190], [30, 164], [52, 186], [84, 146], [112, 172], [140, 128], [168, 164], [196, 134], [222, 172], [256, 150], [310, 188], [310, 320]].forEach(q => x.lineTo(...q)); x.fill(); for (let r = 0; r < 6; r++) for (let q = 0; q < 12; q++) p.drop(8 + q * 26 + (r % 2) * 13 + p.j(5), 192 + r * 22 + p.j(4), 10.5, p.j(1), (q + r) % 3 ? '#a3122c' : '#d8344f'); for (const [X, Y] of [[74, 118], [128, 96], [176, 106], [226, 122], [150, 66], [204, 78], [100, 72]]) p.drop(X, Y, 10, p.j(1.4), '#f3b6a8'); },
  // segments fanning out from the shoulder
  orange(x, p) { p.fill('#ef7a1c'); const X = 78, Y = 40; for (let i = 0; i < 8; i++) { const a = -.12 + i * .27, b = a + .27; x.fillStyle = i % 2 ? '#f8a545' : '#ef7a1c'; x.beginPath(); x.moveTo(X, Y); x.arc(X, Y, 228, a, b); x.fill(); } for (let i = 0; i <= 8; i++) { const a = -.12 + i * .27; p.line([[X + Math.cos(a) * 22, Y + Math.sin(a) * 22], [X + Math.cos(a) * 228, Y + Math.sin(a) * 228]], 9, '#fff1d8'); } p.dot(X, Y, 24, '#fff1d8'); },
  // a bunch on the belly under a sash of vine leaves
  grape(x, p) { p.fill('#c9a9e2'); for (let r = 0; r < 6; r++) for (let q = 0; q < 6 - r; q++) { const X = 158 + (q - (5 - r) / 2) * 33 + p.j(3), Y = 116 + r * 28; p.dot(X, Y, 19, '#43205f'); p.dot(X, Y, 16.5, (q + r) % 2 ? '#7b44b0' : '#8f58c4'); p.dot(X - 5, Y - 6, 4.5, '#e6d3f5'); } p.line([[62, 44], [120, 80], [190, 104], [260, 150]], 15, '#4c7a2c'); for (const [X, Y, a] of [[92, 58, .3], [140, 86, .9], [186, 94, .1], [226, 128, 1]]) { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = '#6fa544'; x.beginPath(); for (let i = 0; i <= 10; i++) { const t = i / 10 * TAU, q = i % 2 ? 27 : 15; x.lineTo(Math.cos(t) * q, Math.sin(t) * q); } x.fill(); x.restore(); p.line([[X - 14, Y - 5], [X + 14, Y + 6]], 3, '#3f6b22'); } },
  // broken in half: the hairy shell behind, white flesh in front
  coconut(x, p) { p.fill('#f8f1e0'); x.fillStyle = '#7a5236'; x.beginPath(); x.moveTo(-10, -10); [[158, -10], [146, 40], [162, 86], [140, 132], [160, 176], [142, 222], [156, 320], [-10, 320]].forEach(q => x.lineTo(...q)); x.fill(); p.line([[158, -10], [146, 40], [162, 86], [140, 132], [160, 176], [142, 222], [156, 320]], 10, '#54351f'); for (let i = 0; i < 90; i++) { const X = 6 + i * 37 % 132, Y = i * 53 % 300; p.line([[X, Y], [X + 5 + p.j(9), Y + 22]], 3.4, i % 2 ? '#9c6f4a' : '#54351f'); } p.dot(222, 128, 7, '#e6d8ba'); p.dot(196, 200, 5, '#e6d8ba'); },
  // rind stripes that wriggle down the shirt
  melon(x, p) { p.fill('#9ed36c'); for (let i = 0; i < 8; i++) { const X = 6 + i * 41, q = []; for (let y = -10; y <= 310; y += 20) q.push([X + Math.sin(y * .08 + i) * 7, y]); p.line(q, 21, '#2c7a45'); for (let y = 4; y < 300; y += 26) { p.line([[X + 8, y], [X + 18, y + 7]], 5, '#2c7a45'); p.line([[X - 8, y + 12], [X - 17, y + 19]], 5, '#2c7a45'); } } },
  // pink scales with green tips
  dragon(x, p) { p.fill('#e6427f'); for (let r = 0; r < 7; r++) for (let q = 0; q < 6; q++) { const X = 8 + q * 58 + (r % 2) * 29, Y = 6 + r * 44; x.fillStyle = '#a91f58'; x.beginPath(); x.moveTo(X - 30, Y - 8); x.quadraticCurveTo(X - 22, Y + 30, X + 5, Y + 52); x.quadraticCurveTo(X + 24, Y + 26, X + 30, Y - 8); x.fill(); x.fillStyle = r % 2 ? '#ee5f95' : '#e6427f'; x.beginPath(); x.moveTo(X - 25, Y - 12); x.quadraticCurveTo(X - 18, Y + 24, X + 4, Y + 42); x.quadraticCurveTo(X + 19, Y + 20, X + 25, Y - 12); x.fill(); x.fillStyle = '#a7d356'; x.beginPath(); x.moveTo(X - 9, Y + 24); x.quadraticCurveTo(X - 2, Y + 36, X + 5, Y + 50); x.quadraticCurveTo(X + 13, Y + 35, X + 15, Y + 22); x.quadraticCurveTo(X + 3, Y + 32, X - 9, Y + 24); x.fill(); } }
};
/* shorts, a tile 120 px square */
export const SHORTS = {
  melon(x, p) { p.fill('#e04a4d'); for (const [X, Y, a] of [[22, 24, .4], [78, 14, -.3], [52, 58, .1], [104, 66, .5], [20, 90, -.4], [74, 104, .2]]) p.drop(X, Y, 8, a, '#2a1a1c'); },
  dragon(x, p) { p.fill('#fbf6ea'); for (let i = 0; i < 16; i++) p.dot((i * 47 + 9) % 116 + 2, (i * 29 + 13) % 112 + 4, 3.6 + i % 3, '#2b2226'); }
};
export { pen };

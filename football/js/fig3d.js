/* Living 3D players. One small WebGL picture holds a cell for each player of the moment; the view then draws that cell
   where it used to draw a painted frame, so the pitch, the ball and the order from far to near stay exactly as they were.
   A figure (img/fig/<id>/) is one skin with 19 bones; it stands in an A, two units tall, feet on 0, facing +z. */
const VS = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 t; layout(location=3) in vec4 w; layout(location=4) in uvec4 j;
uniform mat4 B[19]; uniform mat4 M; uniform mat3 R; uniform vec3 size, off, lo; uniform float span; uniform float grow, push; out vec3 N; out vec2 T; out float Y;
void main(){ mat4 S=w.x*B[j.x]+w.y*B[j.y]+w.z*B[j.z]+w.w*B[j.w]; vec4 q=S*vec4((lo+p*span)*size+off,1.); vec3 m=normalize(mat3(S)*(n/size)); Y=q.y; N=R*m; T=t; gl_Position=M*vec4(q.xyz+m*grow,1.); gl_Position.z+=push; }`;
const FS = `#version 300 es
precision highp float; in vec3 N; in vec2 T; in float Y; uniform sampler2D skin, mask; uniform vec4 flat_; uniform vec3 key, sky, ground, tone, shoe, lamp; out vec4 o;
void main(){ if(flat_.a>0.){ o=vec4(flat_.rgb,1.); return; } vec3 n=normalize(N), c=texture(skin,T).rgb, k3=texture(mask,T).rgb; c*=mix(mix(vec3(1.),tone,k3.r),shoe,k3.g); c=c*c; float d=dot(n,lamp), k=smoothstep(-.35,.75,d), r=pow(1.-max(n.z,0.),3.);
  vec3 l=mix(ground,sky,n.y*.5+.5)+key*k; c*=l*mix(.8,1.,smoothstep(0.,.5,Y)); c+=r*sky*.16*(.35+.65*smoothstep(-.2,.6,n.y)); o=vec4(sqrt(clamp(c,0.,1.)),1.); }`;
/* ---- small matrix kit: 3x3 as 9 numbers, by columns */
export const mul = (a, b) => { const o = new Array(9); for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]; return o; };
const app = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
const D = Math.PI / 180, X = a => { const c = Math.cos(a * D), s = Math.sin(a * D); return [1, 0, 0, 0, c, s, 0, -s, c]; }, Yr = a => { const c = Math.cos(a * D), s = Math.sin(a * D); return [c, 0, -s, 0, 1, 0, s, 0, c]; }, Z = a => { const c = Math.cos(a * D), s = Math.sin(a * D); return [c, s, 0, -s, c, 0, 0, 0, 1]; };
const axis = (u, a) => { const c = Math.cos(a * D), s = Math.sin(a * D), t = 1 - c, [x, y, z] = u; return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, t * x * y - s * z, t * y * y + c, t * y * z + s * x, t * x * z + s * y, t * y * z - s * x, t * z * z + c]; };
/* A pose is a flat set of angles in degrees. Legs and arms: from straight down, + is forward; knees + bend back; elbows + bend
   forward; out: away from the side. lean/twist/tilt: the chest; hip/roll: the pelvis; y: how far the body hangs in the air. */
export const REST = { lean: 0, twist: 0, tilt: 0, hip: 0, roll: 0, pitch: 0, nod: 0, look: 0, cock: 0, thL: 0, knL: 0, ftL: 0, abL: 3, thR: 0, knR: 0, ftR: 0, abR: 3, arL: 0, elL: 14, ouL: 12, arR: 0, elR: 14, ouR: 12, y: 0 };
export const blend = (a, b, t) => { const o = {}; for (const k in REST) o[k] = a[k] + (b[k] - a[k]) * t; return o; };
export const P3 = o => ({ ...REST, ...o });
export function bones(fig, q) {
  const J = fig.joints, n = fig.names, R = [], W = [], pos = [], loc = {}; const A = fig.arm;
  loc.hips = mul(Yr(q.hip), mul(X(q.pitch), Z(q.roll))); loc.spine = mul(Yr(q.twist * .45), mul(X(q.lean * .5), Z(q.tilt * .5))); loc.chest = mul(Yr(q.twist * .55), mul(X(q.lean * .5), Z(q.tilt * .5)));
  loc.neck = mul(Yr(q.look * .4), X(q.nod * .4)); loc.head = mul(Yr(q.look * .6), mul(X(q.nod * .6), Z(q.cock)));
  for (const [s, k] of [[1, 'L'], [-1, 'R']]) {
    loc['leg' + k] = mul(X(-q['th' + k]), Z(s * (q['ab' + k] - fig.leg))); loc['shin' + k] = X(q['kn' + k]); loc['foot' + k] = X(-q['ft' + k]); loc['toe' + k] = X(0);
    loc['arm' + k] = mul(X(-q['ar' + k]), Z(s * (q['ou' + k] - A))); const u = [-Math.cos(A * D), -s * Math.sin(A * D), 0]; loc['fore' + k] = axis([u[0], u[1], 0], q['el' + k]); loc['hand' + k] = axis([u[0], u[1], 0], q['el' + k] * .12);
  }
  let low = 9; for (let i = 0; i < n.length; i++) { const p = fig.parents[i], l = loc[n[i]]; if (p < 0) { W[i] = l; pos[i] = J[i].slice(); } else { W[i] = mul(W[p], l); const d = app(W[p], [J[i][0] - J[p][0], J[i][1] - J[p][1], J[i][2] - J[p][2]]); pos[i] = [pos[p][0] + d[0], pos[p][1] + d[1], pos[p][2] + d[2]]; } }
  for (const f of fig.soles) { const v = app(W[f.b], [f.p[0] - J[f.b][0], f.p[1] - J[f.b][1], f.p[2] - J[f.b][2]]); low = Math.min(low, pos[f.b][1] + v[1]); }
  const up = q.y - low, M = new Float32Array(n.length * 16); for (let i = 0; i < n.length; i++) { const w = W[i], v = app(w, J[i]), o = i * 16; M.set([w[0], w[1], w[2], 0, w[3], w[4], w[5], 0, w[6], w[7], w[8], 0, pos[i][0] - v[0], pos[i][1] - v[1] + up, pos[i][2] - v[2], 1], o); }
  return M;
}
/* where a hand is (sim units, unturned by the camera): k is a child as the scene gets it */
export function handOf(fig, k, size, U, n = 'handL') { const i = fig.names.indexOf(n), M = bones(fig, k.q), J = fig.joints[i], o = i * 16, p = [0, 1, 2].map(r => (M[o + r] * J[0] + M[o + 4 + r] * J[1] + M[o + 8 + r] * J[2] + M[o + 12 + r]) * size), c = Math.cos(k.yaw * Math.PI / 180), s = Math.sin(k.yaw * Math.PI / 180); return [k.x + (c * p[0] + s * p[2]) / U, k.z - (c * p[2] - s * p[0]) / U, k.y + p[1] / U]; }
const LAMP = [.4659, .6709, .5777];   // where the light comes from in the match picture: right, above, in front
/* the same skin with fewer corners, for a child seen from the stands and for a shadow: corners that share a small cube (and a spot of the picture) become one */
function coarse(ix, q, n, k, uv) {
  const seen = new Map(), to = new Uint16Array(n), out = []; for (let i = 0; i < n; i++) { let c = (Math.round(q[i * 4] * k) * 256 + Math.round(q[i * 4 + 1] * k)) * 256 + Math.round(q[i * 4 + 2] * k); if (uv) c = c * 1024 + (uv[i * 2] >> 11) * 32 + (uv[i * 2 + 1] >> 11); const s = seen.get(c); if (s === undefined) { seen.set(c, i); to[i] = i; } else to[i] = s; }
  for (let i = 0; i < ix.length; i += 3) { const a = to[ix[i]], b = to[ix[i + 1]], c = to[ix[i + 2]]; if (a !== b && b !== c && a !== c) out.push(a, b, c); } return Uint16Array.from(out);
}
export class Figures {
  static any = /3d/.test(location.search);   // for checks on a machine without a graphics chip
  constructor(cell = 256, cols = 5, rows = 3) {
    const cv = this.cv = self.OffscreenCanvas && !Figures.plain ? new OffscreenCanvas(2, 2) : document.createElement('canvas'); this.pic = cv; cv.width = cell * cols; cv.height = cell * rows; this.cell = cell; this.cols = cols; this.rows = rows; this.n = 0; this.figs = {};
    const g = this.g = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, failIfMajorPerformanceCaveat: !Figures.any, preserveDrawingBuffer: !cv.transferToImageBitmap }); if (!g) throw Error('no webgl2');
    const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(x)); return x; }, p = this.p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, VS)); g.attachShader(p, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p));
    this.u = {}; for (const k of ['B', 'M', 'R', 'grow', 'push', 'skin', 'flat_', 'key', 'sky', 'ground', 'tone', 'shoe', 'size', 'off', 'mask', 'lo', 'span', 'lamp']) this.u[k] = g.getUniformLocation(p, k); this.pics = {}; this.pieces = {}; this.none = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.none); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); g.useProgram(p); g.uniform1i(this.u.skin, 0); g.uniform1i(this.u.mask, 1); this.light = { key: [.95, .86, .7], sky: [.62, .66, .74], ground: [.36, .34, .3] };
  }
  /* sharp enough for the size the children have on the screen, no more */
  fit(px) { if (this.low) px = Math.min(px, 160); let c = 128; for (const v of [160, 192, 224, 256, 320, 384]) if (px > c * 1.04) c = v; if (c === this.cell || (c < this.cell && px > c * .9)) return; this.cell = c; this.cv.width = c * this.cols; this.cv.height = c * this.rows; }
  /* one picture of all cells, taken once a moment: cheaper to draw from than the living canvas */
  shot() { if (this.cv.transferToImageBitmap) { this.pic.close?.(); this.pic = this.cv.transferToImageBitmap(); } }
  async image(src) { const g = this.g, i = new Image; await new Promise((ok, no) => { i.onload = ok; i.onerror = no; i.src = src; }); const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, i); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); const ex = g.getExtension('EXT_texture_filter_anisotropic'); if (ex) g.texParameterf(g.TEXTURE_2D, ex.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; }
  tex(src) { return this.pics[src] ||= this.image(src).catch(e => { delete this.pics[src]; throw e; }); }
  piece(src) { return this.pieces[src] ||= this.mesh(src).catch(e => { delete this.pieces[src]; throw e; }); }
  async mesh(src) {
    const h = await fetch(src + '.json').then(r => r.json()), b = h.b ? Uint8Array.from(atob(h.b), c => c.charCodeAt(0)).buffer : await fetch(src + '.bin').then(r => r.arrayBuffer()); h.b = 0;
    const g = this.g, n = h.n, f = { ...h }, va = f.va = g.createVertexArray(); g.bindVertexArray(va); let o = 0; const put = (loc, k, T, type, norm, int) => { const a = new T(b, o, n * k), v = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, v); g.bufferData(g.ARRAY_BUFFER, a, g.STATIC_DRAW); g.enableVertexAttribArray(loc); int ? g.vertexAttribIPointer(loc, k, type, 0, 0) : g.vertexAttribPointer(loc, k, type, norm, 0, 0); o += a.byteLength; return a; };
    const q = put(0, 4, Uint16Array, g.UNSIGNED_SHORT, true); put(1, 4, Int8Array, g.BYTE, true); const uv = put(2, 2, Uint16Array, g.UNSIGNED_SHORT, true); put(3, 4, Uint8Array, g.UNSIGNED_BYTE, true); put(4, 4, Uint8Array, g.UNSIGNED_BYTE, false, 1); const ib = g.createBuffer(), all = new Uint16Array(b, o, h.f * 3), far = coarse(all, q, n, h.span / 65535 / .021, uv), dark = coarse(all, q, n, h.span / 65535 / .034), ix = new Uint16Array(all.length + far.length + dark.length); ix.set(all); ix.set(far, all.length); ix.set(dark, all.length + far.length); f.lod = [[0, all.length], [all.length, far.length], [all.length + far.length, dark.length]]; g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, ix, g.STATIC_DRAW);
    f.pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) f.pos[i * 3 + j] = h.lo[j] + q[i * 4 + j] / 65535 * h.span; g.bindVertexArray(null); return f;
  }
  /* a child: { head, kit, gk, tone: skin against the first boy's, shoe, wide, tall, big: size of the head } */
  async child(id, k, base = 'img/fig/') {
    const [B, H, bt, bm, ht] = await Promise.all([this.piece(base + 'body/body'), this.piece(base + 'heads/' + k.head), this.tex(base + 'body/' + k.kit + (k.gk ? '_gk' : '') + '.webp'), this.tex(base + 'body/mask' + (k.gk ? '_gk' : '') + '.png'), this.tex(base + 'heads/' + k.head + '.webp')]);
    const w = k.wide || 1, t = k.tall || 1, size = [w, t, w], J = B.joints.map(p => p.map((v, i) => v * size[i])), at = q => J[B.names.indexOf(q)], a = at('armL'), e = at('handL'), l = at('legL'), m = at('footL'), n0 = B.joints[B.names.indexOf('neck')], big = k.big || 1, nk = at('neck');
    const f = { names: B.names, parents: B.parents, joints: J, arm: Math.atan2(e[0] - a[0], a[1] - e[1]) / D, leg: Math.atan2(m[0] - l[0], l[1] - m[1]) / D, soles: [] };
    const h0 = J[B.names.indexOf('head')]; for (let i = 0; i < 3; i++) h0[i] = nk[i] + (B.joints[B.names.indexOf('head')][i] - n0[i]) * big;
    for (const q of ['L', 'R']) { const b = B.names.indexOf('foot' + q), s = q === 'L' ? 1 : -1, pt = [[0, 9, 9], [0, 0, -9]], P = B.pos; for (let i = 0; i < B.n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (x * s <= 0 || y > .12) continue; if (y < .03 && z < pt[0][2]) pt[0] = [x, y, z]; if (y < .05 && z > pt[1][2]) pt[1] = [x, y, z]; } for (const p of pt) f.soles.push({ b, p: p.map((v, i) => v * size[i]) }); }
    const lin = c => c || [1, 1, 1]; f.set = [{ va: B.va, lod: B.lod, lo: B.lo, span: B.span, tex: bt, mask: bm, size, off: [0, 0, 0], tone: H.skin && B.skin ? H.skin.map((v, i) => v / B.skin[i]) : lin(k.tone), shoe: lin(k.shoe) }, { va: H.va, lod: H.lod, lo: H.lo, span: H.span, tex: ht, mask: this.none, size: [big, big, big], off: n0.map((v, i) => nk[i] - v * big), tone: [1, 1, 1], shoe: [1, 1, 1] }]; return this.figs[id] = f;
  }
  begin() { const g = this.g; g.bindFramebuffer(g.FRAMEBUFFER, null); g.disable(g.SCISSOR_TEST); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.disable(g.CULL_FACE); this.lit(LAMP); this.n = 0; }
  lit(l) { const g = this.g; g.useProgram(this.p); for (const k in this.light) g.uniform3fv(this.u[k], this.light[k]); g.uniform3fv(this.u.lamp, l); g.uniform1f(this.u.grow, 0); g.uniform1f(this.u.push, 0); }
  /* draws a figure into the next cell: turned to yaw (0 faces us, 90 runs to the right), seen from `down` degrees above. The feet stand
     at 80% of the cell's height, in its middle, and a cell is `span` figure units high */
  put(id, pose, yaw, { down = 16, span = 3, spin = 0, lift = 0, cast = null } = {}) {
    const g = this.g, f = this.figs[id], i = this.n++, c = i % this.cols, r = i / this.cols | 0, C = this.cell; if (r >= this.rows) return null;
    g.viewport(c * C, (this.rows - 1 - r) * C, C, C); const turn = mul(Z(spin), Yr(yaw)), R = mul(X(down), cast ? mul([1, 0, 0, cast[0], 0, cast[1], 0, 0, 1], turn) : turn), k = 2 / span, M = [R[0] * k, R[1] * k, -R[2] * k * .3, 0, R[3] * k, R[4] * k, -R[5] * k * .3, 0, R[6] * k, R[7] * k, -R[8] * k * .3, 0, 0, -.6 - lift * k, -.2, 1];
    this.skin(f, bones(f, pose), M, R, cast ? [.07, .1, .13, 1] : [0, 0, 0, 0]); return [c * C, r * C, C, C];
  }
  /* the figure itself, wherever M puts it; flat: one plain colour, for shadows */
  skin(f, B, M, R, flat, lod = 0) {
    const g = this.g, u = this.u; g.uniformMatrix4fv(u.B, false, B); g.uniformMatrix4fv(u.M, false, M); g.uniformMatrix3fv(u.R, false, R); g.uniform4fv(u.flat_, flat);
    for (const q of f.set) { g.bindVertexArray(q.va); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, q.mask); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, q.tex); g.uniform3fv(u.size, q.size); g.uniform3fv(u.off, q.off); g.uniform3fv(u.lo, q.lo); g.uniform1f(u.span, q.span); g.uniform3fv(u.tone, q.tone); g.uniform3fv(u.shoe, q.shoe); g.drawElements(g.TRIANGLES, q.lod[lod][1], g.UNSIGNED_SHORT, q.lod[lod][0] * 2); }
  }
}

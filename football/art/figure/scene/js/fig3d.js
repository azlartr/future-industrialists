/* Living 3D players. One small WebGL picture holds a cell for each player of the moment; the view then draws that cell
   where it used to draw a painted frame, so the pitch, the ball and the order from far to near stay exactly as they were.
   A figure (img/fig/<id>/) is one skin with 19 bones; it stands in an A, two units tall, feet on 0, facing +z. */
const VS = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 t; layout(location=3) in vec4 w; layout(location=4) in uvec4 j;
uniform mat4 B[19]; uniform mat4 M; uniform mat3 R; uniform float grow, push; out vec3 N; out vec2 T; out float Y;
void main(){ mat4 S=w.x*B[j.x]+w.y*B[j.y]+w.z*B[j.z]+w.w*B[j.w]; vec4 q=S*vec4(p,1.); vec3 m=normalize(mat3(S)*n); Y=q.y; N=R*m; T=t; gl_Position=M*vec4(q.xyz+m*grow,1.); gl_Position.z+=push; }`;
const FS = `#version 300 es
precision highp float; in vec3 N; in vec2 T; in float Y; uniform sampler2D skin; uniform vec4 flat_; uniform vec3 key, sky, ground; out vec4 o;
void main(){ if(flat_.a>0.){ o=vec4(flat_.rgb,1.); return; } vec3 n=normalize(N), c=texture(skin,T).rgb; c=c*c; float d=dot(n,normalize(vec3(-.5,.72,.62))), k=smoothstep(-.35,.75,d), r=pow(1.-max(n.z,0.),3.);
  vec3 l=mix(ground,sky,n.y*.5+.5)+key*k; c*=l*mix(.8,1.,smoothstep(0.,.5,Y)); c+=r*sky*.16*(.35+.65*smoothstep(-.2,.6,n.y)); o=vec4(sqrt(clamp(c,0.,1.)),1.); }`;
/* ---- small matrix kit: 3x3 as 9 numbers, by columns */
const mul = (a, b) => { const o = new Array(9); for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]; return o; };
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
export class Figures {
  constructor(cell = 256, cols = 5, rows = 3) {
    const cv = this.cv = document.createElement('canvas'); cv.width = cell * cols; cv.height = cell * rows; this.cell = cell; this.cols = cols; this.rows = rows; this.n = 0; this.figs = {};
    const g = this.g = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!g) throw Error('no webgl2');
    const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(x)); return x; }, p = this.p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, VS)); g.attachShader(p, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p));
    this.u = {}; for (const k of ['B', 'M', 'R', 'grow', 'push', 'skin', 'flat_', 'key', 'sky', 'ground']) this.u[k] = g.getUniformLocation(p, k); this.light = { key: [.95, .86, .7], sky: [.62, .66, .74], ground: [.36, .34, .3] };
  }
  async load(id, base) {
    const [h, b, im] = await Promise.all([fetch(base + 'fig.json').then(r => r.json()), fetch(base + 'fig.bin').then(r => r.arrayBuffer()), new Promise((ok, no) => { const i = new Image; i.onload = () => ok(i); i.onerror = no; i.src = base + 'skin.webp'; })]);
    const g = this.g, n = h.n, f = { ...h }, va = f.va = g.createVertexArray(); g.bindVertexArray(va); let o = 0; const put = (loc, k, T, int) => { const a = new T(b, o, n * k), v = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, v); g.bufferData(g.ARRAY_BUFFER, a, g.STATIC_DRAW); g.enableVertexAttribArray(loc); int ? g.vertexAttribIPointer(loc, k, g.UNSIGNED_SHORT, 0, 0) : g.vertexAttribPointer(loc, k, g.FLOAT, false, 0, 0); o += a.byteLength; return a; };
    const pos = put(0, 3, Float32Array); put(1, 3, Float32Array); put(2, 2, Float32Array); put(3, 4, Float32Array); const own = put(4, 4, Uint16Array, 1); const ib = g.createBuffer(); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint32Array(b, o, h.f * 3), g.STATIC_DRAW); g.bindVertexArray(null);
    const t = f.tex = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); const ex = g.getExtension('EXT_texture_filter_anisotropic'); if (ex) g.texParameterf(g.TEXTURE_2D, ex.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    const J = h.joints, at = k => J[h.names.indexOf(k)], a = at('armL'), e = at('handL'), l = at('legL'), m = at('footL'); f.arm = Math.atan2(e[0] - a[0], a[1] - e[1]) / D; f.leg = Math.atan2(m[0] - l[0], l[1] - m[1]) / D;
    f.soles = []; for (const k of ['L', 'R']) { const b = h.names.indexOf('foot' + k), s = k === 'L' ? 1 : -1, pt = [[0, 9, 9], [0, 0, -9], [0, 0, 9]]; for (let i = 0; i < n; i++) { const y = pos[i * 3 + 1], z = pos[i * 3 + 2], x = pos[i * 3]; if (x * s <= 0 || y > .12) continue; if (y < .03 && z < pt[0][2]) pt[0] = [x, y, z]; if (y < .05 && z > pt[1][2]) pt[1] = [x, y, z]; } pt.length = 2; for (const p of pt) f.soles.push({ b, p }); }
    return this.figs[id] = f;
  }
  begin() { const g = this.g; g.bindFramebuffer(g.FRAMEBUFFER, null); g.disable(g.SCISSOR_TEST); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.enable(g.CULL_FACE); g.useProgram(this.p); for (const k in this.light) g.uniform3fv(this.u[k], this.light[k]); this.n = 0; }
  /* draws a figure into the next cell: turned to yaw (0 faces us, 90 runs to the right), seen from `down` degrees above. The feet stand
     at 80% of the cell's height, in its middle, and a cell is `span` figure units high */
  put(id, pose, yaw, { down = 16, span = 3, rim = .012, spin = 0, flip = 0 } = {}) {
    const g = this.g, f = this.figs[id], u = this.u, i = this.n++, c = i % this.cols, r = i / this.cols | 0, C = this.cell; if (r >= this.rows) return null;
    g.viewport(c * C, (this.rows - 1 - r) * C, C, C); const R = mul(X(down), mul(Z(spin), Yr(yaw))), k = 2 / span, M = [R[0] * k, R[1] * k, -R[2] * k * .3, 0, R[3] * k, R[4] * k, -R[5] * k * .3, 0, R[6] * k, R[7] * k, -R[8] * k * .3, 0, 0, -.6, -.2, 1];
    g.bindVertexArray(f.va); g.bindTexture(g.TEXTURE_2D, f.tex); g.uniformMatrix4fv(u.B, false, bones(f, pose)); g.uniformMatrix4fv(u.M, false, M); g.uniformMatrix3fv(u.R, false, R);
    if (rim) { g.cullFace(g.FRONT); g.uniform1f(u.grow, rim * span / 3); g.uniform1f(u.push, .45); g.uniform4f(u.flat_, .99, .97, .9, 1); g.drawElements(g.TRIANGLES, f.f * 3, g.UNSIGNED_INT, 0); }
    g.cullFace(g.BACK); g.uniform1f(u.grow, 0); g.uniform1f(u.push, 0); g.uniform4f(u.flat_, 0, 0, 0, 0); g.drawElements(g.TRIANGLES, f.f * 3, g.UNSIGNED_INT, 0); return [c * C, r * C, C, C];
  }
}

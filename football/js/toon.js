/* Cel shading. Colours are handled as plain sRGB from paint to screen, so a hex written here is the hex
   on screen. Shadows shift towards a cool tint in place of simply going darker, the way cel art is inked. */
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;
export const U = {
  sun: { value: new THREE.Vector3(-.45, .8, .42).normalize() }, shade: { value: new THREE.Color('#8f86c9') }, light: { value: new THREE.Color('#ffffff') },
  rim: { value: new THREE.Color('#ffffff') }, time: { value: 0 }, haze: { value: new THREE.Color('#cfe6f5') }, hazeK: { value: 0 }, ink: { value: new THREE.Color('#1a1024') }, dim: { value: 0 }, shadow: { value: new THREE.Vector4(.06, .12, .2, .42) }
};
const VS = `
#include <common>
#include <skinning_pars_vertex>
attribute vec2 aK; attribute vec3 aCol;
uniform vec2 uFace; varying vec2 vUv; varying vec3 vCol, vN, vV; varying float vSpec, vDist;
void main(){
  vUv = uv; vSpec = 0.; vCol = vec3(1.);
  #ifdef CHAR
    vUv += aK.x * uFace; vSpec = aK.y; vCol = aCol;
  #endif
  #ifdef VCOL
    vCol = aCol;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vCol *= instanceColor;
  #endif
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #ifdef CHAR
    objectNormal = normalize(mix(objectNormal, vec3(0., .12, 1.), .62 * aK.x)); // faces are lit almost flat, as in cel art
  #endif
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  mat4 M = modelMatrix;
  #ifdef USE_INSTANCING
    M = modelMatrix * instanceMatrix;
  #endif
  vec4 wp = M * vec4(transformed, 1.); vN = normalize(mat3(M) * objectNormal); vV = cameraPosition - wp.xyz; vDist = length(vV);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const FS = `
uniform sampler2D map; uniform vec3 uCol, uSun, uShade, uLight, uRim, uHaze, uFlash; uniform float uHazeK, uFlashK, uDim, uLit, uRimK;
varying vec2 vUv; varying vec3 vCol, vN, vV; varying float vSpec, vDist;
void main(){
  vec3 b = uCol * vCol;
  #ifdef MAP
    vec4 t = texture2D(map, vUv); if (t.a < .5) discard; b *= t.rgb;
  #endif
  vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.), v = normalize(vV);
  float d = dot(n, uSun), l = max(uLit, smoothstep(-.02, .05, d));
  vec3 c = mix(b * uShade, b * uLight, l);
  float f = 1. - max(0., dot(n, v)); c = mix(c, c + uRim * .35, uRimK * smoothstep(.62, .68, f) * step(-.25, d));
  if (vSpec > .01) { float h = dot(n, normalize(uSun + v)); c += vec3(.2, .2, .24) * vSpec * smoothstep(.88, .91, h) * l; }
  c = mix(c, uFlash, uFlashK); c = mix(c, uHaze, uHazeK * smoothstep(40., 150., vDist)); c *= 1. - uDim * .62;
  gl_FragColor = vec4(c, 1.);
}`;
const shared = () => ({ uSun: U.sun, uShade: U.shade, uLight: U.light, uRim: U.rim, uHaze: U.haze, uHazeK: U.hazeK, uDim: U.dim });
export function toon({ color = '#ffffff', map = null, char = false, vcol = false, lit = 0, rim = 0, side = THREE.FrontSide, dim = true } = {}) {
  const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side, uniforms: { ...shared(), uCol: { value: new THREE.Color(color) }, map: { value: map }, uFace: { value: new THREE.Vector2() }, uFlash: { value: new THREE.Color('#ffffff') }, uFlashK: { value: 0 }, uLit: { value: lit }, uRimK: { value: rim } }, defines: {} });
  if (map) m.defines.MAP = 1; if (char) m.defines.CHAR = 1; if (vcol) m.defines.VCOL = 1; if (!dim) m.uniforms.uDim = { value: 0 }; return m;
}
/* the ink line: the model again, inside out and slightly swollen; width follows distance so it stays a pen line */
export function outline(w = 1) {
  return new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uInk: U.ink, uW: { value: w } }, vertexShader: `
#include <common>
#include <skinning_pars_vertex>
uniform float uW;
void main(){
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  mat4 M = modelMatrix;
  #ifdef USE_INSTANCING
    M = modelMatrix * instanceMatrix;
  #endif
  vec4 wp = M * vec4(transformed, 1.); float d = distance(cameraPosition, wp.xyz);
  wp.xyz += normalize(mat3(M) * objectNormal) * uW * clamp(d * .00095, .0045, .027); gl_Position = projectionMatrix * viewMatrix * wp;
}`, fragmentShader: 'uniform vec3 uInk; void main(){ gl_FragColor = vec4(uInk, 1.); }' });
}
/* hard-edged cast shadow: the model flattened onto the grass along the sun, stencilled so overlaps do not darken twice */
export function groundShadow() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp, side: THREE.DoubleSide,
    uniforms: { uSun: U.sun, uC: U.shadow }, vertexShader: `
#include <common>
#include <skinning_pars_vertex>
uniform vec3 uSun;
void main(){
  #include <skinbase_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 wp = modelMatrix * vec4(transformed, 1.); float h = max(0., wp.y); wp.xz -= uSun.xz / max(.25, uSun.y) * h; wp.y = .015; gl_Position = projectionMatrix * viewMatrix * wp;
}`, fragmentShader: 'uniform vec4 uC; void main(){ gl_FragColor = uC; }' });
}
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function tex(c, { mip = true, repeat = false, aniso = 4 } = {}) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = aniso; if (!mip) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
export const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

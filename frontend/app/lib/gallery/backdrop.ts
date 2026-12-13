/**
 * Each room's backdrop: a quiet field of square dots behind the cards, drawing
 * the room's own idea in pixels (a bell curve for Inference, points around a
 * line for Relationships, a wave for Foundations). It is screen-sized whatever
 * the camera does, so its dots are the same size in a hub box, a picture and
 * full screen, and it drifts a little against the camera for depth. Dots
 * shimmer slowly, like a screen at rest.
 */
import * as THREE from 'three'
import type { Motif } from './config'

const MOTIFS: Record<Motif, number> = { bell: 0, scatter: 1, wave: 2 }

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.9999, 1.0); // fills whatever is being drawn, behind everything
  }
`

const fragment = /* glsl */ `
  uniform vec3 uGlow;
  uniform float uKind;
  uniform float uAspect;
  uniform vec2 uDrift;   // camera offset, for a little parallax
  uniform vec4 uFrame;   // the window the space is seen through: centre offset (uv), height (fraction of the view), shape (width / height)
  uniform float uTime;
  uniform float uOpacity;
  varying vec2 vUv;

  const float ROWS = 72.0;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

  // How lit the cell at c (screen units, height -0.5..0.5) is, 0..1.
  float field(vec2 c, float h) {
    if (uKind < 0.5) {
      // A bell curve, filled faintly, its edge bright.
      float x = c.x - 0.12 * uFrame.w;
      float top = -0.34 + 0.62 * exp(-x * x / (2.0 * 0.2 * 0.2));
      float edge = exp(-abs(c.y - top) * 70.0);
      float fill = c.y < top && c.y > -0.34 ? 0.22 : 0.0;
      float axis = abs(c.y + 0.34) < 0.008 ? 0.35 : 0.0;
      return max(max(edge, fill * step(0.35, h)), axis);
    } else if (uKind < 1.5) {
      // Points around a rising line, the line itself dotted.
      float y = 0.5 * c.x / uFrame.w - 0.04;
      float d = c.y - y;
      float near = exp(-d * d / 0.012);
      float pt = step(1.0 - 0.07 * near, h) * 0.55;
      float line = exp(-abs(d) * 90.0) * step(0.5, fract(c.x * ROWS * 0.5));
      return max(pt, line * 0.7);
    }
    // A wave settling down, its edge bright, filled faintly beneath.
    float x = c.x + 0.5 * uFrame.w;
    float top = 0.24 * exp(-x * 0.9) * sin(x * 9.0) - 0.05;
    float edge = exp(-abs(c.y - top) * 70.0);
    float fill = c.y < top && c.y > -0.3 ? 0.16 : 0.0;
    return max(edge, fill * step(0.4, h));
  }

  void main() {
    vec2 q = vec2((vUv.x - 0.5 - uFrame.x) * uAspect, vUv.y - 0.5 - uFrame.y) / uFrame.z + uDrift;
    vec2 cell = floor(q * ROWS);
    vec2 c = (cell + 0.5) / ROWS;
    float h = hash(cell);
    float v = field(c, h);
    v *= 0.7 + 0.3 * sin(uTime * 1.3 + h * 6.2832);
    vec2 f = abs(fract(q * ROWS) - 0.5);
    float size = 0.5 * sqrt(clamp(v, 0.0, 1.0)) * 0.8;
    float aa = fwidth(q.x * ROWS);
    float dotMask = 1.0 - smoothstep(-aa * 0.5, aa * 0.5, max(f.x, f.y) - size);
    gl_FragColor = vec4(uGlow, dotMask * v * 0.3 * uOpacity);
  }
`

export class Backdrop {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  private uniforms

  /** @param strength how strongly the motif shows (a room's is the boldest) */
  constructor(motif: Motif, glow: THREE.Vector3, private strength: number) {
    this.uniforms = {
      uGlow: { value: glow },
      uKind: { value: MOTIFS[motif] },
      uAspect: { value: 1 },
      uDrift: { value: new THREE.Vector2() },
      uFrame: { value: new THREE.Vector4(0, 0, 1, 1) },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    }
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: vertex, fragmentShader: fragment, transparent: true, depthTest: false, depthWrite: false }),
    )
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = -10 // under the lines and cards
  }

  /**
   * Per frame: the camera it's drawn with, how revealed the space is, the
   * clock, and the window it's seen through (so a hub box shows the whole
   * motif, not the patch of screen behind it).
   */
  update(camera: THREE.PerspectiveCamera, reveal: number, time: number, frame: THREE.Vector4) {
    const u = this.uniforms
    u.uFrame.value.copy(frame)
    u.uAspect.value = camera.aspect
    u.uDrift.value.set(camera.position.x * 0.012, camera.position.y * 0.012 - camera.position.z * 0.002)
    u.uTime.value = time
    u.uOpacity.value = reveal * this.strength
  }

  dispose() {
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}

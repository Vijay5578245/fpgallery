<script setup lang="ts">
/**
 * R1 · Least squares. Drag the line and watch the squared misses; the RSS bowl
 * over (b0, b1) in 3D with the two "flat" lines crossing at the bottom; then
 * the slope as signed rectangles around the mean point.
 */
import * as THREE from 'three'
import { GREY, INK, MUTE, ROSE, SOFT, alpha } from '~/lib/scenes/palette'
import { plot, pointerData } from '~/lib/scenes/plot'
import { randn, mean } from '~/lib/scenes/dist'
import { clamp, rng } from '~/lib/scenes/math'
import { useTweens } from '~/lib/scenes/anim'
import { createStage, type Stage3D } from '~/lib/scenes/stage3d'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'
import Slider from './kit/Slider.vue'

const props = defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'Squares of misses', caption: 'Each dot misses the line by a little (its **miss**). Turn each miss into a **square** (rose). **Drag the two handles** to move the line. The best line is the one whose squares add up to the **smallest pile**.' },
  { label: 'The pile as a bowl', caption: 'Every line is just two numbers: where it starts, $b_0$, and how steep it is, $b_1$. So every line is a **spot on the floor**. Stand there and the **height is the size of the pile**. All those heights make a **bowl**. **Drag to turn it**, slide $b_0$ and $b_1$, and look for the bottom.' },
  { label: 'Two flat directions', caption: 'At the bottom the bowl is flat **both ways**. The dark line is every spot where nudging $b_0$ changes nothing: $b_0 + b_1\\bar x = \\bar y$. The grey line is where nudging $b_1$ changes nothing. Where they cross is the best line. *"So $b_0 + b_1 \\bar x = \\bar y$ is not a general rule, it is just some equation that gets you the coordinate where $b_0$ change is zero."*' },
  { label: 'Slope as rectangles', caption: 'Move the cross to the middle of the data, $(\\bar x, \\bar y)$. Each dot draws a rectangle to it: **up-right and down-left count +** (accent), the others **−** (rose). Add up all the areas and divide by how spread out the $x$\'s are: that\'s the slope. **Drag any dot.** *"It is the sum of x diff times y diff divide by sum of x diff square."*' },
]
const step = ref(0)

// --- data --------------------------------------------------------------------
const r = rng(306)
const XS = [1, 2, 3, 4.5, 5.5, 6.5, 8, 9]
const pts = reactive(XS.map((x) => ({ x, y: clamp(2 + 0.6 * x + randn(r) * 1.1, 0.4, 9.6) })))
pts[2]!.y = 7.4 // one dot up-left of the middle, so a minus rectangle shows
const best = computed(() => {
  const xb = mean(pts.map((p) => p.x))
  const yb = mean(pts.map((p) => p.y))
  const sxy = pts.reduce((s, p) => s + (p.x - xb) * (p.y - yb), 0)
  const sxx = pts.reduce((s, p) => s + (p.x - xb) ** 2, 0)
  const b1 = sxy / sxx
  return { b0: yb - b1 * xb, b1, xb, yb, sxy, sxx }
})
const rssOf = (b0: number, b1: number) => pts.reduce((s, p) => s + (p.y - b0 - b1 * p.x) ** 2, 0)

// the line the reader moves (two handles) or the sliders (3D steps)
const XL = 0.5
const XR = 10
const yL = ref(4.5)
const yR = ref(5.5)
const b1 = computed(() => (yR.value - yL.value) / (XR - XL))
const b0 = computed(() => yL.value - b1.value * XL)
const rss = computed(() => rssOf(b0.value, b1.value))
const minRss = computed(() => rssOf(best.value.b0, best.value.b1))

const to = useTweens()
function snapBest() {
  to(yL, { value: best.value.b0 + best.value.b1 * XL, duration: 0.8, ease: 'power2.inOut' })
  to(yR, { value: best.value.b0 + best.value.b1 * XR, duration: 0.8, ease: 'power2.inOut' })
}
// sliders in the 3D steps write b0, b1 back into the handles
const b0Model = computed({ get: () => b0.value, set: (v: number) => setLine(v, b1.value) })
const b1Model = computed({ get: () => b1.value, set: (v: number) => setLine(b0.value, v) })
function setLine(nb0: number, nb1: number) { yL.value = nb0 + nb1 * XL; yR.value = nb0 + nb1 * XR }

// --- 2D picture --------------------------------------------------------------
const P = plot(720, 380, [0, 10.5], [0, 10], { l: 44, b: 40, r: 30 })
const svg = ref<SVGSVGElement>()
const drag = ref<null | { kind: 'L' | 'R' | 'pt'; i?: number }>(null)
function down(kind: 'L' | 'R' | 'pt', e: PointerEvent, i?: number) {
  drag.value = { kind, i }
  ;(e.target as Element).setPointerCapture(e.pointerId)
}
function move(e: PointerEvent) {
  if (!drag.value || !svg.value) return
  const { x, y } = pointerData(svg.value, e, P)
  const yy = clamp(y, 0.2, 9.8)
  if (drag.value.kind === 'L') yL.value = yy
  else if (drag.value.kind === 'R') yR.value = yy
  else { const p = pts[drag.value.i!]!; p.y = yy; p.x = clamp(x, 0.3, 10.2) }
}
function up() { drag.value = null }

const squares = computed(() => pts.map((p) => {
  const yh = b0.value + b1.value * p.x
  const top = Math.min(P.sy(p.y), P.sy(yh))
  const side = Math.abs(P.sy(p.y) - P.sy(yh))
  const left = P.sx(p.x) + side > P.W - P.pad.r ? P.sx(p.x) - side : P.sx(p.x)
  return { x: left, y: top, s: side, yh }
}))

// rectangles around the mean point
const rects = computed(() => pts.map((p) => {
  const { xb, yb } = best.value
  const a = (p.x - xb) * (p.y - yb)
  return {
    x: Math.min(P.sx(p.x), P.sx(xb)), y: Math.min(P.sy(p.y), P.sy(yb)),
    w: Math.abs(P.sx(p.x) - P.sx(xb)), h: Math.abs(P.sy(p.y) - P.sy(yb)), plus: a >= 0,
  }
}))
const plusArea = computed(() => pts.reduce((s, p) => { const a = (p.x - best.value.xb) * (p.y - best.value.yb); return a > 0 ? s + a : s }, 0))
const minusArea = computed(() => pts.reduce((s, p) => { const a = (p.x - best.value.xb) * (p.y - best.value.yb); return a < 0 ? s - a : s }, 0))
// the cross slides from the corner to the mean point when step 3 opens
const cross = reactive({ t: 0 })
watch(step, (s, prev) => {
  if (s === 3) { cross.t = 0; to(cross, { t: 1, duration: 1.1, delay: 0.2, ease: 'power2.inOut' }) }
  if (s === 0 && prev === 3) cross.t = 0
})
const cx = computed(() => P.sx(best.value.xb * cross.t))
const cy = computed(() => P.sy(best.value.yb * cross.t))

// --- 3D bowl -----------------------------------------------------------------
const host = ref<HTMLDivElement>()
let stage: Stage3D | null = null
const B0 = [-3, 7] as const
const B1 = [-0.3, 1.5] as const
const toWorld = (bb0: number, bb1: number, h: number) => new THREE.Vector3(
  ((bb0 - B0[0]) / (B0[1] - B0[0])) * 4 - 2, h, -(((bb1 - B1[0]) / (B1[1] - B1[0])) * 4 - 2),
)
const height = (bb0: number, bb1: number) => Math.min(2.6, (rssOf(bb0, bb1) - minRss.value) / 220)

let updateBowl: (() => void) | null = null
function buildStage() {
  const s = (stage = createStage(host.value!, { position: new THREE.Vector3(5.4, 4.2, 6.2), target: new THREE.Vector3(0, 0.7, 0) }))
  s.scene.add(new THREE.HemisphereLight('#ffffff', '#c8c8d0', 2.2))
  const sun = new THREE.DirectionalLight('#ffffff', 1.3)
  sun.position.set(3, 6, 4)
  s.scene.add(sun)
  const floor = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2)), new THREE.LineBasicMaterial({ color: SOFT }))
  s.scene.add(floor)
  s.label('$b_0$ (start) →', new THREE.Vector3(0, 0, 2.45), 'axis')
  s.label('$b_1$ (steepness) →', new THREE.Vector3(2.55, 0, 0), 'axis')

  const N = 60
  const geo = new THREE.PlaneGeometry(4, 4, N, N).rotateX(-Math.PI / 2)
  const mat = new THREE.MeshLambertMaterial({ color: new THREE.Color(ROSE).lerp(new THREE.Color('#ffffff'), 0.7), side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  const bowl = new THREE.Mesh(geo, mat)
  const grid = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: ROSE, transparent: true, opacity: 0.25 }))
  s.scene.add(bowl, grid)
  const fromWorldX = (X: number) => B0[0] + ((X + 2) / 4) * (B0[1] - B0[0])
  const fromWorldZ = (Z: number) => B1[0] + ((-Z + 2) / 4) * (B1[1] - B1[0])

  const lineMat0 = new THREE.LineBasicMaterial({ color: INK })
  const lineMat1 = new THREE.LineDashedMaterial({ color: GREY, dashSize: 0.12, gapSize: 0.08 })
  const flat0 = new THREE.Line(new THREE.BufferGeometry(), lineMat0)
  const flat1 = new THREE.Line(new THREE.BufferGeometry(), lineMat1)
  const bottom = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 14), new THREE.MeshBasicMaterial({ color: props.accent }))
  const me = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), new THREE.MeshBasicMaterial({ color: INK }))
  const stem = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: INK, dashSize: 0.06, gapSize: 0.05 }))
  s.scene.add(flat0, flat1, bottom, me, stem)
  const l0 = s.label('nudge $b_0$: no change', new THREE.Vector3(), 'note')
  const l1 = s.label('nudge $b_1$: no change', new THREE.Vector3(), 'note')
  const lb = s.label('best line', new THREE.Vector3(), 'note')

  function floorLine(line: THREE.Line, f: (bb1: number) => number) {
    const vs: THREE.Vector3[] = []
    for (let i = 0; i <= 60; i++) {
      const bb1 = B1[0] + ((B1[1] - B1[0]) * i) / 60
      const bb0 = f(bb1)
      if (bb0 < B0[0] || bb0 > B0[1]) continue
      vs.push(toWorld(bb0, bb1, 0.01))
    }
    line.geometry.dispose()
    line.geometry = new THREE.BufferGeometry().setFromPoints(vs)
    line.computeLineDistances()
    return vs
  }

  function rebuild() {
    const pos = geo.attributes.position!
    for (let i = 0; i < pos.count; i++) pos.setY(i, height(fromWorldX(pos.getX(i)), fromWorldZ(pos.getZ(i))))
    pos.needsUpdate = true
    geo.computeVertexNormals()
    const g: number[] = []
    for (let a = 0; a <= 10; a++) {
      const c = -2 + (4 * a) / 10
      for (let i = 0; i < 40; i++) {
        const u0 = -2 + (4 * i) / 40
        const u1 = -2 + (4 * (i + 1)) / 40
        g.push(u0, height(fromWorldX(u0), fromWorldZ(c)), c, u1, height(fromWorldX(u1), fromWorldZ(c)), c)
        g.push(c, height(fromWorldX(c), fromWorldZ(u0)), u0, c, height(fromWorldX(c), fromWorldZ(u1)), u1)
      }
    }
    grid.geometry.dispose()
    grid.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(g, 3))
    const { xb, yb } = best.value
    const sx = pts.reduce((t, p) => t + p.x, 0)
    const sxx = pts.reduce((t, p) => t + p.x * p.x, 0)
    const sxy = pts.reduce((t, p) => t + p.x * p.y, 0)
    const v0 = floorLine(flat0, (bb1) => yb - bb1 * xb)
    const v1 = floorLine(flat1, (bb1) => (sxy - bb1 * sxx) / sx)
    if (v0.length) l0.position.copy(v0[v0.length - 1]!).add(new THREE.Vector3(0, 0.15, 0))
    if (v1.length) l1.position.copy(v1[0]!).add(new THREE.Vector3(0, 0.15, 0))
    bottom.position.copy(toWorld(best.value.b0, best.value.b1, 0.02))
    lb.position.copy(bottom.position).add(new THREE.Vector3(0, 0.25, 0))
  }
  function place() {
    const h = height(b0.value, b1.value)
    me.position.copy(toWorld(b0.value, b1.value, h + 0.03))
    stem.geometry.dispose()
    stem.geometry = new THREE.BufferGeometry().setFromPoints([toWorld(b0.value, b1.value, 0), me.position])
    stem.computeLineDistances()
    const two = step.value === 2
    flat0.visible = flat1.visible = l0.visible = l1.visible = lb.visible = bottom.visible = two
  }
  rebuild()
  place()
  updateBowl = place
}
watch(step, async (s) => {
  if (s === 1 || s === 2) {
    if (!stage) { await nextTick(); buildStage() }
    updateBowl?.()
  }
  else if (stage) { stage.dispose(); stage = null; updateBowl = null }
})
watch([b0, b1], () => updateBowl?.())
onBeforeUnmount(() => stage?.dispose())
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <button v-if="step === 0" class="kit-btn" @click="snapBest">Show the best line</button>
      <template v-if="step === 1 || step === 2">
        <Slider v-model="b0Model" label="b₀" :min="B0[0]" :max="B0[1]" :step="0.05" :fmt="(v) => v.toFixed(2)" />
        <Slider v-model="b1Model" label="b₁" :min="B1[0]" :max="B1[1]" :step="0.01" :fmt="(v) => v.toFixed(2)" />
      </template>
      <p class="scene-readout">
        <template v-if="step < 3">pile of squares <b :style="{ color: ROSE }">{{ rss.toFixed(1) }}</b> · smallest possible <b :style="{ color: accent }">{{ minRss.toFixed(1) }}</b></template>
        <template v-else>(+ <b :style="{ color: accent }">{{ plusArea.toFixed(1) }}</b> − <b :style="{ color: ROSE }">{{ minusArea.toFixed(1) }}</b>) ÷ x-spread {{ best.sxx.toFixed(1) }} = slope <b :style="{ color: accent }">{{ best.b1.toFixed(3) }}</b></template>
      </p>
    </div>
    <svg v-if="step === 0 || step === 3" ref="svg" viewBox="0 0 720 380" class="block w-full touch-none select-none" @pointermove="move" @pointerup="up" @pointercancel="up">
      <Axis :p="P" :ticks="[0, 2, 4, 6, 8, 10]" label="x" y :y-ticks="[2, 4, 6, 8, 10]" />
      <template v-if="step === 0">
        <rect v-for="(q, i) in squares" :key="`s${i}`" :x="q.x" :y="q.y" :width="q.s" :height="q.s" :fill="alpha(ROSE, 0.16)" :stroke="ROSE" stroke-width="1" />
        <line v-for="(p, i) in pts" :key="`m${i}`" :x1="P.sx(p.x)" :x2="P.sx(p.x)" :y1="P.sy(p.y)" :y2="P.sy(squares[i]!.yh)" :stroke="ROSE" stroke-width="1.5" />
        <line :x1="P.sx(XL)" :x2="P.sx(XR)" :y1="P.sy(yL)" :y2="P.sy(yR)" :stroke="accent" stroke-width="2.5" />
        <circle v-for="(h, k) in (['L', 'R'] as const)" :key="h" :cx="P.sx(k ? XR : XL)" :cy="P.sy(k ? yR : yL)" r="9" fill="white" :stroke="accent" stroke-width="2.5" class="cursor-ns-resize" @pointerdown="down(h, $event)" />
        <text :x="P.sx(XL) + 14" :y="P.sy(yL) - 12" class="lbl" :fill="accent">drag</text>
      </template>
      <template v-else>
        <rect v-for="(q, i) in rects" :key="`r${i}`" :x="q.x" :y="q.y" :width="q.w" :height="q.h" :fill="alpha(q.plus ? accent : ROSE, 0.14 * cross.t)" :stroke="q.plus ? accent : ROSE" :stroke-opacity="cross.t" stroke-width="1" />
        <line :x1="P.pad.l" :x2="P.W - P.pad.r" :y1="cy" :y2="cy" :stroke="MUTE" stroke-dasharray="4 4" />
        <line :x1="cx" :x2="cx" :y1="P.pad.t" :y2="P.H - P.pad.b" :stroke="MUTE" stroke-dasharray="4 4" />
        <text :x="cx + 6" :y="P.pad.t + 12" class="lbl">x̄</text>
        <text :x="P.W - P.pad.r - 14" :y="cy - 6" class="lbl">ȳ</text>
        <line :x1="P.sx(0)" :x2="P.sx(10.5)" :y1="P.sy(best.b0)" :y2="P.sy(best.b0 + best.b1 * 10.5)" :stroke="accent" stroke-width="2" :opacity="cross.t" />
      </template>
      <circle v-for="(p, i) in pts" :key="i" :cx="P.sx(p.x)" :cy="P.sy(p.y)" :r="step === 3 ? 7 : 5" :fill="INK" :class="step === 3 ? 'cursor-grab' : ''" @pointerdown="step === 3 && down('pt', $event, i)" />
    </svg>
    <div v-else ref="host" class="relative h-[360px] w-full cursor-grab active:cursor-grabbing sm:h-[420px]" />
    <p v-if="step === 1 || step === 2" class="mt-1 text-center text-[13px] text-mute">the dark dot is your line · height = pile of squares</p>
  </SceneFrame>
</template>

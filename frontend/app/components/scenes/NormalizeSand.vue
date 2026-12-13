<script setup lang="ts">
/** F2 · Height isn't chance, area is. Every curve must hold exactly one cup of sand. */
import { AMBER, GREY, INK, MUTE, alpha } from '~/lib/scenes/palette'
import { plot, pointerData } from '~/lib/scenes/plot'
import { integrate } from '~/lib/scenes/dist'
import { clamp } from '~/lib/scenes/math'
import { useTweens } from '~/lib/scenes/anim'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'A shape', caption: 'Here is a shape: $g(\\pi) = \\pi$. Pour sand under it. It holds **half a cup** (the triangle\'s area is ½). A probability curve must hold **exactly one cup**, because something has to happen.' },
  { label: 'Normalize', caption: 'So stretch it taller until it holds one cup. Half a cup needs to be doubled: $2\\pi$. That stretching is called **normalizing**. The shape stays the same; only the height changes.' },
  { label: 'Same trick: a bell', caption: 'A bell shape $e^{-x^2/2}$ holds about $2.51$ cups. Divide by $2.51$ (that\'s $\\sqrt{2\\pi}$) and it holds one. That\'s where the $\\frac{1}{\\sqrt{2\\pi}}$ in the Normal comes from.' },
  { label: 'Same trick: a hump', caption: 'The hump $\\pi^2(1-\\pi)^4$ holds only $\\frac{1}{105}$ of a cup. That amount has a name: $B(3,5)$. Divide by it and you get the Beta curve. **$B(a,b)$ isn\'t the curve, it\'s the amount of sand.** *"The process of changing beta function to distribution already included normalization."*' },
  { label: 'Height ≠ chance', caption: '**Drag the window.** The chance of landing inside is the **sand inside the window**, not the height. The top of this curve is about $2.3$, more than 1, and that\'s fine: a height isn\'t a chance.' },
]
const step = ref(0)
const to = useTweens()

// one shape per step: unnormalized g, its sand, and the domain
const shapes = [
  { g: (x: number) => x, a: 0, b: 1 },
  { g: (x: number) => x, a: 0, b: 1 },
  { g: (x: number) => Math.exp(-x * x / 2), a: -3.5, b: 3.5 },
  { g: (x: number) => x * x * (1 - x) ** 4, a: 0, b: 1 },
  { g: (x: number) => 105 * x * x * (1 - x) ** 4, a: 0, b: 1 },
]
const shape = computed(() => shapes[step.value]!)
const sand = computed(() => integrate(shape.value.g, shape.value.a, shape.value.b))

// k = the stretch factor, tweened from 1 to 1/sand when normalizing
const k = reactive({ v: 1 })
watch(step, (s) => {
  k.v = 1
  if (s >= 1 && s <= 3) to(k, { v: 1 / sand.value, duration: 1.4, delay: s === 1 ? 0.3 : 0.9 })
}, { immediate: false })

const yMax = computed(() => [1.05, 2.1, 1.05, 2.6, 2.6][step.value]!)
const P = computed(() => plot(720, 320, [shape.value.a, shape.value.b], [0, yMax.value], { b: 44, l: 48 }))
const f = (x: number) => k.v * shape.value.g(x)
const held = computed(() => k.v * sand.value)

// step 5: the window
const win = reactive({ a: 0.15, b: 0.35 })
const inWin = computed(() => integrate(shape.value.g, win.a, win.b))
const svg = ref<SVGSVGElement>()
let dragOff: number | null = null
function down(e: PointerEvent) {
  if (step.value !== 4) return
  const { x } = pointerData(svg.value!, e, P.value)
  dragOff = x - win.a
  ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
}
function move(e: PointerEvent) {
  if (dragOff === null) return
  const w = win.b - win.a
  const a = clamp(pointerData(svg.value!, e, P.value).x - dragOff, 0, 1 - w)
  win.a = a
  win.b = a + w
}
const peakX = 2 / 6
const ticks = computed(() => (step.value === 2 ? [-3, -2, -1, 0, 1, 2, 3] : [0, 0.25, 0.5, 0.75, 1]))
const yTicks = computed(() => (yMax.value > 2 ? [1, 2] : [0.5, 1]))
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <p class="scene-readout">
        <template v-if="step < 4">sand under the curve: <b :style="{ color: Math.abs(held - 1) < 0.005 ? accent : AMBER }">{{ held.toFixed(held < 0.1 ? 4 : 2) }}</b> {{ Math.abs(held - 1) < 0.005 ? 'cup ✓' : 'cups' }}
          <span v-if="step > 0" class="ml-3">stretched × <b>{{ k.v.toFixed(2) }}</b></span>
        </template>
        <template v-else>chance of landing in the window: <b :style="{ color: accent }">{{ inWin.toFixed(2) }}</b> <span class="ml-3">height at the top: <b>{{ shape.g(peakX).toFixed(2) }}</b></span></template>
      </p>
    </div>
    <svg ref="svg" :viewBox="`0 0 ${P.W} ${P.H}`" class="block w-full touch-none select-none" @pointerdown="down" @pointermove="move" @pointerup="dragOff = null">
      <Axis :p="P" :ticks="ticks" y :y-ticks="yTicks" :label="step === 2 ? 'x' : 'π'" />
      <!-- the old shape, before stretching -->
      <path v-if="step >= 1 && step <= 3" :d="P.fn(shape.g)" fill="none" :stroke="GREY" stroke-width="1.4" stroke-dasharray="5 4" />
      <path :d="P.area(f, shape.a, shape.b)" :fill="alpha(AMBER, step === 4 ? 0.08 : 0.22)" />
      <path :d="P.fn(f)" fill="none" :stroke="accent" stroke-width="2.5" />
      <template v-if="step === 4">
        <path :d="P.area(f, win.a, win.b)" :fill="alpha(accent, 0.35)" class="cursor-grab" />
        <rect :x="P.sx(win.a)" :y="P.pad.t" :width="P.sx(win.b) - P.sx(win.a)" :height="P.H - P.pad.t - P.pad.b" fill="transparent" :stroke="accent" stroke-dasharray="3 4" class="cursor-grab" />
        <text :x="(P.sx(win.a) + P.sx(win.b)) / 2" :y="P.H - P.pad.b - 8" text-anchor="middle" class="lbl" fill="white">drag me</text>
        <line :x1="P.sx(peakX)" :x2="P.sx(peakX) + 50" :y1="P.sy(shape.g(peakX))" :y2="P.sy(shape.g(peakX))" :stroke="INK" stroke-dasharray="2 3" />
        <text :x="P.sx(peakX) + 56" :y="P.sy(shape.g(peakX)) + 4" class="lbl">height {{ shape.g(peakX).toFixed(2) }}, not a chance</text>
      </template>
      <text v-if="step === 3" :x="P.sx(0.6)" :y="P.sy(2.1)" class="lbl" :fill="MUTE">grey: π²(1−π)⁴ holds B(3,5) = 1/105</text>
    </svg>
  </SceneFrame>
</template>

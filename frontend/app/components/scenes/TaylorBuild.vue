<script setup lang="ts">
/** F9 · Copy a curve from one spot: height, then tilt, then bend… (and a curve this trick can't copy). */
import { AMBER, INK, MUTE, ROSE } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'
import Slider from './kit/Slider.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'Copy the height', caption: 'Stand at one spot on the curve $e^x$ (the amber dot) and try to copy the curve using only what you can measure **right there**. First, copy its **height**: a flat line. Right at the dot it\'s perfect; away from it, not so much.' },
  { label: 'Copy the tilt', caption: 'Add the **tilt** (the first derivative). Now the copy leans the same way as the curve. It hugs the curve a little longer.' },
  { label: 'Copy the bend', caption: 'Add the **bend** (the second derivative, divided by $2!$). The copy curves the same way. Each new piece is a power of $(x-a)$ that only **switches on** at its own level: the $x^2$ piece has no height and no tilt at $a$, only bend.' },
  { label: 'Keep adding', caption: '**Slide the number of pieces.** Every extra piece copies one more derivative, and the copy (accent) hugs $e^x$ (ink) further and further from the dot: $e^x = 1 + x + \\frac{x^2}{2!} + \\frac{x^3}{3!} + \\cdots$' },
  { label: 'Move the spot', caption: '**Drag the spot** $a$. The same recipe works from anywhere: $e^a\\left(1 + (x-a) + \\frac{(x-a)^2}{2!} + \\cdots\\right)$.' },
  { label: 'A curve it can\'t copy', caption: 'This curve is $0$ for $x \\le 0$ and $e^{-1/x^2}$ after. At $0$ it is **perfectly flat in every way**: height 0, tilt 0, bend 0, every derivative 0. So the copy from $0$ is the flat line $y=0$, forever. But the curve still rises! **Smooth is not the same as copyable** (mathematicians say: not *analytic*).' },
]
const step = ref(0)
const terms = ref(3)
const a = ref(0)
watch(step, (s) => {
  if (s <= 2) terms.value = s + 1
  if (s === 3) terms.value = 4
  if (s <= 3) a.value = 0
  if (s === 4) { terms.value = 3; a.value = 1 }
})

const P = plot(720, 320, [-3, 3], [-1.5, 10], { b: 44 })
const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1))
const taylor = (x: number) => {
  let s = 0
  for (let k = 0; k < terms.value; k++) s += ((x - a.value) ** k) / fact(k)
  return Math.exp(a.value) * s
}
const flat = (x: number) => (x <= 0 ? 0 : Math.exp(-1 / (x * x)))
const F = plot(720, 320, [-1.5, 3], [-0.15, 1], { b: 44 })
const termLabel = computed(() => ['height', 'height + tilt', 'height + tilt + bend'][terms.value - 1] ?? `${terms.value} pieces`)
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <template v-if="step < 5">
        <Slider v-if="step >= 3" v-model="terms" label="pieces" :min="1" :max="9" :step="1" />
        <Slider v-if="step === 4" v-model="a" label="spot a" :min="-2" :max="2" :step="0.05" :fmt="(v) => v.toFixed(2)" :accent="AMBER" />
        <p class="scene-readout">copying: <b :style="{ color: accent }">{{ termLabel }}</b></p>
      </template>
      <p v-else class="scene-readout">copy from 0: <b :style="{ color: ROSE }">y = 0</b> · the real curve at x = 2: <b>{{ flat(2).toFixed(2) }}</b></p>
    </div>
    <svg viewBox="0 0 720 320" class="block w-full select-none">
      <template v-if="step < 5">
        <Axis :p="P" :ticks="[-3, -2, -1, 0, 1, 2, 3]" />
        <path :d="P.fn(Math.exp)" fill="none" :stroke="INK" stroke-width="2.5" />
        <path :d="P.fn(taylor)" fill="none" :stroke="accent" stroke-width="2.5" />
        <circle :cx="P.sx(a)" :cy="P.sy(Math.exp(a))" r="7" :fill="AMBER" />
        <text :x="P.sx(2.4)" :y="P.sy(Math.exp(2.25))" class="lbl" :fill="INK">eˣ</text>
        <text :x="P.sx(a) + 10" :y="P.sy(Math.exp(a)) + 20" class="lbl" :fill="AMBER">a = {{ a.toFixed(1) }}</text>
      </template>
      <template v-else>
        <Axis :p="F" :ticks="[-1, 0, 1, 2, 3]" />
        <path :d="F.fn(flat)" fill="none" :stroke="INK" stroke-width="2.5" />
        <line :x1="F.sx(-1.5)" :x2="F.sx(3)" :y1="F.sy(0)" :y2="F.sy(0)" :stroke="ROSE" stroke-width="3" stroke-dasharray="8 6" />
        <circle :cx="F.sx(0)" :cy="F.sy(0)" r="7" :fill="AMBER" />
        <text :x="F.sx(1.7)" :y="F.sy(0.85)" class="lbl" :fill="INK">the real curve rises</text>
        <text :x="F.sx(-1.4)" :y="F.sy(0) - 12" class="lbl" :fill="ROSE">the copy from 0: flat forever</text>
        <text :x="F.sx(0) + 10" :y="F.sy(0) - 14" class="lbl" :fill="MUTE">every derivative here is 0</text>
      </template>
    </svg>
  </SceneFrame>
</template>

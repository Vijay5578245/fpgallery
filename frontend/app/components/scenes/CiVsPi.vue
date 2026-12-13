<script setup lang="ts">
/** R4 · Confidence band (where's the true mean line?) inside the prediction band (where's one new person?). Both narrowest at x̄; more data shrinks only one of them to zero. */
import { AMBER, INK, MUTE, ROSE, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { randn, mean, tQuantile } from '~/lib/scenes/dist'
import { rng } from '~/lib/scenes/math'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'
import Slider from './kit/Slider.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'Where is the mean?', caption: 'Question 1: at this $x$, where is the **average** $y$, the true line? Our line might be a bit off, so we draw a **thin band** (confidence interval) around it. **Slide $x_{new}$**: the band is thinnest in the middle, $\\bar x$, and flares out at the ends, where a tilt in the line matters most.' },
  { label: 'Where is one person?', caption: 'Question 2: where will **one new person** land? They have their own wobble on top of our line\'s uncertainty, so the band is much **wider** (prediction interval). Same centre, same shape, just fatter.' },
  { label: 'More data', caption: '**Slide $n$ up.** With lots of data our line gets pinned down, so the thin band shrinks to nothing. But the wide band **stops shrinking**: no amount of data tells you one person\'s own wobble. It settles at about $\\pm 2\\sigma$ (dashed).' },
]
const step = ref(0)
const r = rng(406)
const TRUE = { b0: 2, b1: 0.6 }
const SIGMA = 1.2
const ALL = Array.from({ length: 300 }, () => { const x = 0.5 + r() * 9; return { x, y: TRUE.b0 + TRUE.b1 * x + randn(r) * SIGMA } })
const n = ref(12)
watch(step, (s) => { if (s < 2) n.value = 12 })
const fit = computed(() => {
  const d = ALL.slice(0, n.value)
  const xb = mean(d.map((p) => p.x))
  const yb = mean(d.map((p) => p.y))
  const sxx = d.reduce((t, p) => t + (p.x - xb) ** 2, 0)
  const b1 = d.reduce((t, p) => t + (p.x - xb) * (p.y - yb), 0) / sxx
  const b0 = yb - b1 * xb
  const s = Math.sqrt(d.reduce((t, p) => t + (p.y - b0 - b1 * p.x) ** 2, 0) / (n.value - 2))
  return { d, xb, sxx, b0, b1, s, t: tQuantile(0.975, n.value - 2) }
})
const yhat = (x: number) => fit.value.b0 + fit.value.b1 * x
const ci = (x: number) => fit.value.t * fit.value.s * Math.sqrt(1 / n.value + (x - fit.value.xb) ** 2 / fit.value.sxx)
const pi = (x: number) => fit.value.t * fit.value.s * Math.sqrt(1 + 1 / n.value + (x - fit.value.xb) ** 2 / fit.value.sxx)
const xNew = ref(8.5)

const P = plot(720, 360, [0, 10], [-1, 11], { l: 40, b: 40, r: 30 })
const band = (half: (x: number) => number) => {
  const xs = Array.from({ length: 81 }, (_, i) => (10 * i) / 80)
  const top = xs.map((x) => [x, yhat(x) + half(x)] as [number, number])
  const bot = xs.reverse().map((x) => [x, yhat(x) - half(x)] as [number, number])
  return P.poly([...top, ...bot]) + 'Z'
}
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <Slider v-model="xNew" label="x_new" :min="0.2" :max="9.8" :step="0.1" :fmt="(v) => v.toFixed(1)" />
      <Slider v-if="step === 2" v-model="n" label="data points n" :min="5" :max="300" :step="1" />
      <p class="scene-readout">
        thin band ± <b :style="{ color: accent }">{{ ci(xNew).toFixed(2) }}</b>
        <template v-if="step >= 1"> · wide band ± <b :style="{ color: ROSE }">{{ pi(xNew).toFixed(2) }}</b></template>
      </p>
    </div>
    <svg viewBox="0 0 720 360" class="block w-full select-none">
      <Axis :p="P" :ticks="[0, 2, 4, 6, 8, 10]" label="x" y :y-ticks="[0, 2, 4, 6, 8, 10]" />
      <path v-if="step >= 1" :d="band(pi)" :fill="alpha(accent, 0.07)" :stroke="alpha(accent, 0.45)" stroke-dasharray="5 4" />
      <template v-if="step === 2">
        <line :x1="P.sx(0)" :x2="P.sx(10)" :y1="P.sy(TRUE.b0 + 1.96 * SIGMA)" :y2="P.sy(TRUE.b0 + TRUE.b1 * 10 + 1.96 * SIGMA)" :stroke="MUTE" stroke-dasharray="2 5" />
        <line :x1="P.sx(0)" :x2="P.sx(10)" :y1="P.sy(TRUE.b0 - 1.96 * SIGMA)" :y2="P.sy(TRUE.b0 + TRUE.b1 * 10 - 1.96 * SIGMA)" :stroke="MUTE" stroke-dasharray="2 5" />
      </template>
      <path :d="band(ci)" :fill="alpha(accent, 0.25)" />
      <circle v-for="(p, i) in fit.d" :key="i" :cx="P.sx(p.x)" :cy="P.sy(p.y)" :r="n > 60 ? 2.5 : 4.5" :fill="INK" :fill-opacity="n > 60 ? 0.5 : 1" />
      <line :x1="P.sx(0)" :x2="P.sx(10)" :y1="P.sy(yhat(0))" :y2="P.sy(yhat(10))" :stroke="accent" stroke-width="2.5" />
      <line :x1="P.sx(fit.xb)" :x2="P.sx(fit.xb)" :y1="P.sy(-1)" :y2="P.sy(-0.4)" :stroke="AMBER" stroke-width="2" />
      <text :x="P.sx(fit.xb) + 6" :y="P.sy(-0.55)" class="lbl" :fill="AMBER">x̄</text>
      <!-- the two intervals at x_new -->
      <line v-if="step >= 1" :x1="P.sx(xNew)" :x2="P.sx(xNew)" :y1="P.sy(yhat(xNew) - pi(xNew))" :y2="P.sy(yhat(xNew) + pi(xNew))" :stroke="ROSE" stroke-width="2" />
      <line :x1="P.sx(xNew)" :x2="P.sx(xNew)" :y1="P.sy(yhat(xNew) - ci(xNew))" :y2="P.sy(yhat(xNew) + ci(xNew))" :stroke="accent" stroke-width="6" stroke-linecap="round" />
      <text :x="P.sx(xNew) + (xNew > 7 ? -10 : 10)" :y="P.sy(yhat(xNew) + ci(xNew)) - 6" :text-anchor="xNew > 7 ? 'end' : 'start'" class="lbl" :fill="accent">mean line here</text>
      <text v-if="step >= 1" :x="P.sx(xNew) + (xNew > 7 ? -10 : 10)" :y="P.sy(yhat(xNew) + pi(xNew)) - 6" :text-anchor="xNew > 7 ? 'end' : 'start'" class="lbl" :fill="ROSE">one new person here</text>
    </svg>
  </SceneFrame>
</template>

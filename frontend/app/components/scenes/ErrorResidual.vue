<script setup lang="ts">
/** R3 · True error (from the hidden true line), residual (from the fitted line), and the error of a future person (a cloud with width s). */
import { AMBER, GREY, INK, MUTE, ROSE, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { randn, mean, normalPdf } from '~/lib/scenes/dist'
import { rng } from '~/lib/scenes/math'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'
import Slider from './kit/Slider.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'The true error', caption: 'Somewhere there\'s a **true line** (amber). Each dot misses it by its **error** $\\varepsilon$ (dashed rose). That\'s the truth, and we **never** get to see it, because we never see the true line.' },
  { label: 'The residual', caption: 'What we *can* do: fit our own line (accent) and measure each miss from **that**. That\'s the **residual** $e = y - \\hat y$ (solid rose). It\'s close to the true error, but not the same. Residuals always add up to exactly 0; true errors don\'t.' },
  { label: 'A new person', caption: 'Now someone **new** shows up at $x_{new}$. Before we meet them, their miss $\\tilde e$ could be anything in the grey cloud: a bell around our line with width $s$, the typical size of a residual. **Press Meet one.** *"So error is the truth, residual is error but calculated using yhat, and error tilde is estimate model of error."*' },
]
const step = ref(0)
const r = rng(9)
const TRUE = { b0: 2, b1: 0.55 }
const SD = 1.1
const XS = [1, 2, 3.5, 4.5, 6, 7, 8.5, 9.5]
const ys = XS.map((x) => TRUE.b0 + TRUE.b1 * x + randn(r) * SD)
const xb = mean(XS)
const yb = mean(ys)
const b1 = XS.reduce((s, x, i) => s + (x - xb) * (ys[i]! - yb), 0) / XS.reduce((s, x) => s + (x - xb) ** 2, 0)
const b0 = yb - b1 * xb
const fitted = (x: number) => b0 + b1 * x
const truth = (x: number) => TRUE.b0 + TRUE.b1 * x
const res = XS.map((x, i) => ys[i]! - fitted(x))
const errs = XS.map((x, i) => ys[i]! - truth(x))
const s = Math.sqrt(res.reduce((t, e) => t + e * e, 0) / (XS.length - 2))
const sumE = res.reduce((t, e) => t + e, 0)
const sumEps = errs.reduce((t, e) => t + e, 0)

const P = plot(720, 360, [0, 10.5], [0, 10], { l: 40, b: 40, r: 30 })
const xNew = ref(7.5)
const person = ref<number | null>(null)
const ghosts = ref<number[]>([])
function meet() {
  person.value = fitted(xNew.value) + randn(r) * SD
  ghosts.value = Array.from({ length: 40 }, () => randn(r) * s)
}
watch(xNew, () => { person.value = null })
// sideways bell: height → x offset in px
const bell = computed(() => {
  const yh = fitted(xNew.value)
  const pts: string[] = []
  for (let i = 0; i <= 60; i++) {
    const y = yh - 3 * s + (6 * s * i) / 60
    const w = normalPdf((y - yh) / s) * 90
    pts.push(`${i ? 'L' : 'M'}${(P.sx(xNew.value) + w).toFixed(1)},${P.sy(y).toFixed(1)}`)
  }
  return pts.join('')
})
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <template v-if="step === 2">
        <Slider v-model="xNew" label="x of the new person" :min="0.5" :max="9.5" :step="0.1" :fmt="(v) => v.toFixed(1)" />
        <button class="kit-btn" @click="meet">Meet one</button>
      </template>
      <p class="scene-readout">
        <template v-if="step === 0">sum of true errors <b :style="{ color: ROSE }">{{ sumEps.toFixed(2) }}</b> (but we can't see them)</template>
        <template v-else-if="step === 1">sum of residuals <b :style="{ color: ROSE }">{{ Math.abs(sumE) < 0.005 ? '0.00' : sumE.toFixed(2) }}</b> · sum of true errors {{ sumEps.toFixed(2) }}</template>
        <template v-else>typical miss s = <b :style="{ color: accent }">{{ s.toFixed(2) }}</b><template v-if="person !== null"> · this person's miss ẽ = <b :style="{ color: ROSE }">{{ (person - fitted(xNew)).toFixed(2) }}</b></template></template>
      </p>
    </div>
    <svg viewBox="0 0 720 360" class="block w-full select-none">
      <Axis :p="P" :ticks="[0, 2, 4, 6, 8, 10]" label="x" y :y-ticks="[2, 4, 6, 8, 10]" />
      <line :x1="P.sx(0)" :x2="P.sx(10.5)" :y1="P.sy(truth(0))" :y2="P.sy(truth(10.5))" :stroke="AMBER" stroke-width="2" stroke-dasharray="6 4" :opacity="step === 0 ? 1 : 0.45" />
      <text :x="P.sx(0.3)" :y="P.sy(truth(0.3)) + 22" class="lbl" :fill="AMBER">true line (hidden)</text>
      <template v-if="step >= 1">
        <line :x1="P.sx(0)" :x2="P.sx(10.5)" :y1="P.sy(fitted(0))" :y2="P.sy(fitted(10.5))" :stroke="accent" stroke-width="2.5" />
        <text :x="P.sx(0.3)" :y="P.sy(fitted(0.3)) - 12" class="lbl" :fill="accent">our fitted line</text>
      </template>
      <g v-for="(x, i) in XS" :key="i">
        <line v-if="step < 2" :x1="P.sx(x) - (step === 1 ? 5 : 0)" :x2="P.sx(x) - (step === 1 ? 5 : 0)" :y1="P.sy(truth(x))" :y2="P.sy(ys[i]!)" :stroke="ROSE" stroke-width="2" stroke-dasharray="4 3" :opacity="step === 1 ? 0.4 : 1" />
        <line v-if="step === 1" :x1="P.sx(x) + 5" :x2="P.sx(x) + 5" :y1="P.sy(fitted(x))" :y2="P.sy(ys[i]!)" :stroke="ROSE" stroke-width="2.5" />
        <circle :cx="P.sx(x)" :cy="P.sy(ys[i]!)" r="5" :fill="INK" />
      </g>
      <template v-if="step === 0">
        <text :x="P.sx(XS[2]!) + 8" :y="P.sy((ys[2]! + truth(XS[2]!)) / 2)" class="lbl" :fill="ROSE">ε</text>
      </template>
      <template v-if="step === 1">
        <text :x="P.sx(XS[2]!) + 12" :y="P.sy((ys[2]! + fitted(XS[2]!)) / 2)" class="lbl" :fill="ROSE">e (solid) vs ε (dashed)</text>
      </template>
      <template v-if="step === 2">
        <path :d="bell" fill="none" :stroke="GREY" stroke-width="1.5" />
        <circle v-for="(g, k) in ghosts" :key="`g${k}`" :cx="P.sx(xNew)" :cy="P.sy(fitted(xNew) + g)" r="4" :fill="alpha(GREY, 0.25)" />
        <line :x1="P.sx(xNew)" :x2="P.sx(xNew)" :y1="P.sy(fitted(xNew) - 2 * s)" :y2="P.sy(fitted(xNew) + 2 * s)" :stroke="alpha(GREY, 0.5)" stroke-width="10" stroke-linecap="round" />
        <text :x="P.sx(xNew) + 96" :y="P.sy(fitted(xNew)) + 4" class="lbl" :fill="MUTE">width s</text>
        <template v-if="person !== null">
          <line :x1="P.sx(xNew)" :x2="P.sx(xNew)" :y1="P.sy(fitted(xNew))" :y2="P.sy(person)" :stroke="ROSE" stroke-width="3" />
          <circle :cx="P.sx(xNew)" :cy="P.sy(person)" r="7" fill="white" :stroke="INK" stroke-width="2.5" />
          <text :x="P.sx(xNew) - 10" :y="P.sy(person) + 4" text-anchor="end" class="lbl" :fill="ROSE">ẽ</text>
        </template>
      </template>
    </svg>
  </SceneFrame>
</template>

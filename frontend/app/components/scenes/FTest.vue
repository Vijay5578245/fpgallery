<script setup lang="ts">
/** R6 · F-test: how much error does the extra coefficient remove, compared with the noise per leftover piece? With one coefficient, F = t². */
import { GREY, INK, MUTE, ROSE, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { randn, mean, tCdf } from '~/lib/scenes/dist'
import { rng } from '~/lib/scenes/math'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'
import Slider from './kit/Slider.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'Two models', caption: 'The **small model** says $x$ doesn\'t matter: just a flat line at $\\bar y$ (grey). The **big model** lets the line tilt (accent). Each model leaves a pile of squared misses: the **RSS** bars. The tilt always removes *some* error. The question is: **is it more than luck would?**' },
  { label: 'Removed vs. noise', caption: 'Split the work fairly. **Error removed per extra coefficient** (accent) against **noise per leftover piece of data**, $\\hat\\sigma^2 = \\text{RSS}_{big}/(n-2)$ (grey). Their ratio is $F$. If $x$ does nothing, $F$ is usually around 1. **Slide how much $x$ really matters** and watch $F$.' },
  { label: 'F = t²', caption: 'Testing one coefficient? Then the F-test and the t-test are the **same test**: $F = t^2$ exactly, and the p-values match. In my notes: $t = 4.10$ and $F = 16.80 = 4.10^2$. The F-test only adds something when we drop **several** coefficients at once.' },
]
const step = ref(0)
const N = 14
const r = rng(611)
const XS = Array.from({ length: N }, (_, i) => 0.5 + (9 * i) / (N - 1))
const NOISE = XS.map(() => randn(r) * 1.4)
const strength = ref(0.35)
const ys = computed(() => XS.map((x, i) => 3 + strength.value * x + NOISE[i]!))
const fit = computed(() => {
  const xb = mean(XS)
  const yb = mean(ys.value)
  const sxx = XS.reduce((t, x) => t + (x - xb) ** 2, 0)
  const b1 = XS.reduce((t, x, i) => t + (x - xb) * (ys.value[i]! - yb), 0) / sxx
  const b0 = yb - b1 * xb
  const rssF = ys.value.reduce((t, y, i) => t + (y - b0 - b1 * XS[i]!) ** 2, 0)
  const rssR = ys.value.reduce((t, y) => t + (y - yb) ** 2, 0)
  const s2 = rssF / (N - 2)
  const F = (rssR - rssF) / 1 / s2
  const t = b1 / Math.sqrt(s2 / sxx)
  const p = 2 * (1 - tCdf(Math.abs(t), N - 2))
  return { yb, b0, b1, rssF, rssR, s2, F, t, p }
})

const P = plot(720, 340, [0, 10], [-2, 12], { l: 40, r: 330, b: 40 })
// bar panel (right)
const BX = 430
const BY = 290
const bar = (v: number, max: number) => (v / max) * 230
const maxR = computed(() => Math.max(fit.value.rssR, 1))
const maxF = computed(() => Math.max(fit.value.rssR - fit.value.rssF, fit.value.s2, 1))
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <Slider v-if="step >= 1" v-model="strength" label="how much x really matters" :min="0" :max="1" :step="0.01" :fmt="(v) => v.toFixed(2)" />
      <p class="scene-readout">
        <template v-if="step === 0">RSS small <b>{{ fit.rssR.toFixed(1) }}</b> → big <b :style="{ color: accent }">{{ fit.rssF.toFixed(1) }}</b> · removed <b :style="{ color: accent }">{{ (fit.rssR - fit.rssF).toFixed(1) }}</b></template>
        <template v-else-if="step === 1">F = {{ (fit.rssR - fit.rssF).toFixed(1) }} / {{ fit.s2.toFixed(2) }} = <b :style="{ color: accent }">{{ fit.F.toFixed(2) }}</b> · p = <b>{{ fit.p < 0.001 ? '< 0.001' : fit.p.toFixed(3) }}</b></template>
        <template v-else>t = <b :style="{ color: accent }">{{ fit.t.toFixed(2) }}</b> · t² = <b :style="{ color: accent }">{{ (fit.t ** 2).toFixed(2) }}</b> · F = <b :style="{ color: accent }">{{ fit.F.toFixed(2) }}</b></template>
      </p>
    </div>
    <svg viewBox="0 0 720 340" class="block w-full select-none">
      <Axis :p="P" :ticks="[0, 5, 10]" label="x" y :y-ticks="[0, 4, 8, 12]" />
      <line v-for="(x, i) in XS" :key="`m${i}`" :x1="P.sx(x)" :x2="P.sx(x)" :y1="P.sy(ys[i]!)" :y2="P.sy(fit.b0 + fit.b1 * x)" :stroke="ROSE" stroke-width="1.5" opacity="0.6" />
      <line :x1="P.sx(0)" :x2="P.sx(10)" :y1="P.sy(fit.yb)" :y2="P.sy(fit.yb)" :stroke="GREY" stroke-width="2" stroke-dasharray="6 4" />
      <line :x1="P.sx(0)" :x2="P.sx(10)" :y1="P.sy(fit.b0)" :y2="P.sy(fit.b0 + fit.b1 * 10)" :stroke="accent" stroke-width="2.5" />
      <circle v-for="(x, i) in XS" :key="i" :cx="P.sx(x)" :cy="P.sy(ys[i]!)" r="4.5" :fill="INK" />
      <text :x="P.sx(0.2)" :y="P.sy(fit.yb) - 8" class="lbl" :fill="MUTE">small model: flat</text>

      <!-- bars -->
      <template v-if="step === 0">
        <text :x="BX" y="30" class="lbl" :fill="MUTE">pile of squared misses (RSS)</text>
        <rect :x="BX" :y="BY - bar(fit.rssR, maxR)" width="80" :height="bar(fit.rssR, maxR)" :fill="alpha(GREY, 0.5)" />
        <rect :x="BX + 130" :y="BY - bar(fit.rssF, maxR)" width="80" :height="bar(fit.rssF, maxR)" :fill="alpha(ROSE, 0.45)" />
        <rect :x="BX + 130" :y="BY - bar(fit.rssR, maxR)" width="80" :height="bar(fit.rssR - fit.rssF, maxR)" fill="none" :stroke="accent" stroke-width="2" stroke-dasharray="5 3" />
        <text :x="BX + 170" :y="BY - bar(fit.rssR, maxR) + 18" text-anchor="middle" class="lbl" :fill="accent">removed</text>
        <text :x="BX + 40" :y="BY + 20" text-anchor="middle" class="lbl">small</text>
        <text :x="BX + 170" :y="BY + 20" text-anchor="middle" class="lbl">big</text>
      </template>
      <template v-else>
        <text :x="BX" y="30" class="lbl" :fill="MUTE">{{ step === 1 ? 'fair shares' : 'same test, two outfits' }}</text>
        <rect :x="BX" :y="BY - bar(fit.rssR - fit.rssF, maxF)" width="80" :height="bar(fit.rssR - fit.rssF, maxF)" :fill="alpha(accent, 0.55)" />
        <rect :x="BX + 130" :y="BY - bar(fit.s2, maxF)" width="80" :height="bar(fit.s2, maxF)" :fill="alpha(GREY, 0.55)" />
        <text :x="BX + 40" :y="BY + 20" text-anchor="middle" class="lbl">removed / 1</text>
        <text :x="BX + 170" :y="BY + 20" text-anchor="middle" class="lbl">noise σ̂²</text>
        <text :x="BX + 105" y="70" text-anchor="middle" class="big" :fill="accent">F = {{ fit.F.toFixed(2) }}<tspan v-if="step === 2" :fill="INK"> = {{ fit.t.toFixed(2) }}²</tspan></text>
      </template>
    </svg>
  </SceneFrame>
</template>

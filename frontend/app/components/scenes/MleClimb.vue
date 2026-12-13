<script setup lang="ts">
/** I2 · Slide λ and watch the likelihood climb and fall; the top is where the slope is 0; least squares wins the same game. */
import { AMBER, GREY, INK, MUTE, ROSE, SOFT, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { poissonPmf, randn, range } from '~/lib/scenes/dist'
import { rng } from '~/lib/scenes/math'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'
import Slider from './kit/Slider.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'Try a rate', caption: 'Three days, and we counted **2, 0, 1** earthquakes. Pick a rate $\\lambda$ and each day\'s chart shows how likely its count was (black bar). Multiply the three: that\'s the **likelihood** of $\\lambda$. **Slide $\\lambda$** and watch it climb, then fall.' },
  { label: 'The top is flat', caption: 'At the very top the hill is **flat**: its slope is 0. For the log-likelihood the slope is $\\frac{\\sum y}{\\lambda} - n = \\frac{3}{\\lambda} - 3$, which is 0 at $\\lambda = 1$: **the average count**. That\'s how we find an MLE: take the derivative and set it to zero.' },
  { label: 'Same line, both games', caption: 'Hubble\'s galaxies: farther ones fly away faster. **Turn the line.** Least squares wants the smallest pile of squared misses (rose). Maximum likelihood with bell-shaped errors wants the highest likelihood (accent). **They pick the same line**, because the likelihood is $e^{-\\text{misses}^2/2\\sigma^2}$: fewer squared misses = higher likelihood.' },
]
const step = ref(0)
const lam = ref(2.2)
const DATA = [2, 0, 1]
const lik = (l: number) => DATA.reduce((p, y) => p * poissonPmf(y, l), 1)
const LK = plot(720, 360, [0, 4], [0, 0.03], { t: 170, b: 40, l: 52 })
const ks = range(6)
const MX = (i: number) => 60 + i * 220
const miniY = (p: number) => 130 - (p / 0.75) * 100
const slope = computed(() => 3 / lam.value - 3)

// Hubble-like data
const r = rng(61)
const gal = Array.from({ length: 14 }, () => {
  const d = 0.3 + r() * 1.7
  return [d, 61 * d + randn(r) * 14] as [number, number]
})
const b = ref(38)
const rss = (bb: number) => gal.reduce((s, [d, v]) => s + (v - bb * d) ** 2, 0)
const SIGMA = 14
const loglik = (bb: number) => -rss(bb) / (2 * SIGMA * SIGMA)
const bBest = gal.reduce((s, [d, v]) => s + d * v, 0) / gal.reduce((s, [d]) => s + d * d, 0)
const H = plot(400, 360, [0, 2.1], [0, 150], { l: 44, b: 40, r: 10 })
// the two small charts share the right half of the 720-wide frame
const RS = plot(720, 175, [25, 95], [0, rss(25) * 1.05], { l: 440, r: 20, t: 20, b: 26 })
const LL = plot(720, 360, [25, 95], [loglik(25) * 1.05, 0], { l: 440, r: 20, t: 200, b: 30 })
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <Slider v-if="step < 2" v-model="lam" label="rate λ" :min="0.1" :max="4" :step="0.01" :fmt="(v) => v.toFixed(2)" />
      <Slider v-else v-model="b" label="slope" :min="25" :max="95" :step="0.5" :fmt="(v) => v.toFixed(0)" />
      <p class="scene-readout">
        <template v-if="step === 0">likelihood = {{ DATA.map((y) => poissonPmf(y, lam).toFixed(3)).join(' × ') }} = <b :style="{ color: accent }">{{ lik(lam).toFixed(4) }}</b></template>
        <template v-else-if="step === 1">slope of log-likelihood: <b :style="{ color: Math.abs(slope) < 0.05 ? accent : ROSE }">{{ slope.toFixed(2) }}</b></template>
        <template v-else>misses² <b :style="{ color: ROSE }">{{ rss(b).toFixed(0) }}</b> · best slope <b :style="{ color: accent }">{{ bBest.toFixed(1) }}</b></template>
      </p>
    </div>
    <svg viewBox="0 0 720 360" class="block w-full select-none">
      <template v-if="step < 2">
        <g v-for="(y, i) in DATA" :key="i">
          <rect v-for="k in ks" :key="k" :x="MX(i) + k * 26" :y="miniY(poissonPmf(k, lam))" width="22" :height="130 - miniY(poissonPmf(k, lam))" :fill="k === y ? INK : alpha(GREY, 0.4)" rx="2" />
          <line :x1="MX(i) - 4" :x2="MX(i) + 156" y1="130" y2="130" :stroke="SOFT" />
          <text v-for="k in ks" :key="`t${k}`" :x="MX(i) + k * 26 + 11" y="145" text-anchor="middle" font-size="11" :fill="MUTE">{{ k }}</text>
          <text :x="MX(i) + 70" y="18" text-anchor="middle" class="lbl">day {{ i + 1 }}: saw {{ y }}</text>
        </g>
        <Axis :p="LK" :ticks="[0, 1, 2, 3, 4]" label="rate λ" />
        <path :d="LK.area(lik, 0, 4)" :fill="alpha(accent, 0.12)" />
        <path :d="LK.fn(lik, 0, 4)" fill="none" :stroke="accent" stroke-width="2.5" />
        <line :x1="LK.sx(lam)" :x2="LK.sx(lam)" :y1="LK.sy(0)" :y2="LK.sy(lik(lam))" :stroke="INK" stroke-dasharray="3 3" />
        <circle :cx="LK.sx(lam)" :cy="LK.sy(lik(lam))" r="6" :fill="INK" />
        <template v-if="step === 1">
          <line :x1="LK.sx(lam - 0.6)" :x2="LK.sx(lam + 0.6)" :y1="LK.sy(lik(lam) - 0.6 * lik(lam) * slope)" :y2="LK.sy(lik(lam) + 0.6 * lik(lam) * slope)" :stroke="AMBER" stroke-width="2" />
          <line :x1="LK.sx(1)" :x2="LK.sx(1)" :y1="LK.sy(0)" :y2="LK.pad.t" :stroke="AMBER" stroke-dasharray="3 4" />
          <text :x="LK.sx(1) + 6" :y="LK.pad.t + 12" class="lbl" :fill="AMBER">flat top at λ = ȳ = 1</text>
        </template>
      </template>
      <template v-else>
        <Axis :p="H" :ticks="[0, 1, 2]" label="distance" y :y-ticks="[50, 100, 150]" />
        <line v-for="([d, v], i) in gal" :key="`m${i}`" :x1="H.sx(d)" :x2="H.sx(d)" :y1="H.sy(v)" :y2="H.sy(b * d)" :stroke="ROSE" stroke-width="1.5" opacity="0.7" />
        <line :x1="H.sx(0)" :x2="H.sx(2.1)" :y1="H.sy(0)" :y2="H.sy(b * 2.1)" :stroke="accent" stroke-width="2.5" />
        <circle v-for="([d, v], i) in gal" :key="i" :cx="H.sx(d)" :cy="H.sy(v)" r="4.5" :fill="INK" />
        <text :x="H.pad.l + 6" :y="H.pad.t + 4" class="lbl">speed</text>
        <!-- the two games -->
        <path :d="RS.fn(rss, 25, 95)" fill="none" :stroke="ROSE" stroke-width="2" />
        <circle :cx="RS.sx(b)" :cy="RS.sy(rss(b))" r="5" :fill="ROSE" />
        <text :x="RS.pad.l" :y="RS.pad.t - 4" class="lbl" :fill="ROSE">misses² (want smallest)</text>
        <path :d="LL.fn(loglik, 25, 95)" fill="none" :stroke="accent" stroke-width="2" />
        <circle :cx="LL.sx(b)" :cy="LL.sy(loglik(b))" r="5" :fill="accent" />
        <text :x="LL.pad.l" :y="LL.pad.t - 6" class="lbl" :fill="accent">log-likelihood (want biggest)</text>
        <line :x1="RS.sx(bBest)" :x2="RS.sx(bBest)" :y1="RS.pad.t" :y2="LL.sy(LL.yd[0])" :stroke="AMBER" stroke-dasharray="3 4" />
        <text :x="RS.sx(bBest)" :y="LL.H - 10" text-anchor="middle" class="lbl" :fill="AMBER">same slope {{ bBest.toFixed(0) }}</text>
      </template>
    </svg>
  </SceneFrame>
</template>

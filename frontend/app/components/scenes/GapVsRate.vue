<script setup lang="ts">
/** I13 · Raise λ: the total gap S slides left while the rate r = n/S slides right. So the rejection side flips. */
import { AMBER, GREY, ROSE, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { gammaPdf, integrate, solve } from '~/lib/scenes/dist'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Slider from './kit/Slider.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'Two ways to measure', caption: 'Earthquakes arrive at rate $\\lambda$. We can record the **total gap** $S$ between 10 quakes, or the **rate** $r = 10/S$. Same data, two numbers. **Slide $\\lambda$ up** from 0.23 to 0.4: quakes come faster, so the gaps get **shorter** (top curve slides **left**) and the rate gets **bigger** (bottom curve slides **right**).' },
  { label: 'The flip', caption: 'Test $H_0: \\lambda = 0.23$ against "faster". Evidence for faster means **small gaps** but **big rates**. So the rejection region (rose) sits in the **left** tail for $S$ and the **right** tail for $r$. *"Here we compare different thing, gap and rate, so we need to change."* Same 5%, same decision, opposite sides.' },
]
const step = ref(0)
const lam = ref(0.23)
watch(step, (s) => { if (s === 1) lam.value = 0.23 })
const n = 10
const fS = (s: number, l = lam.value) => gammaPdf(s, n, l)
const fR = (r: number, l = lam.value) => (r <= 0 ? 0 : gammaPdf(n / r, n, l) * (n / (r * r)))
const TOP = plot(720, 340, [0, 100], [0, 0.07], { t: 20, b: 200 })
const BOT = plot(720, 340, [0, 0.9], [0, 9], { t: 180, b: 40 })
// H0 5% cutoffs
const cdfS0 = (x: number) => integrate((s) => fS(s, 0.23), 0, x, 300)
const cutS = solve((x) => cdfS0(x) - 0.05, 1, 100)
const cutR = n / cutS
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <Slider v-if="step === 0" v-model="lam" label="true rate λ" :min="0.15" :max="0.5" :step="0.005" :fmt="(v) => v.toFixed(3)" />
      <p v-else class="scene-readout">reject if S &lt; <b :style="{ color: ROSE }">{{ cutS.toFixed(1) }}</b> ⇔ r &gt; <b :style="{ color: ROSE }">{{ cutR.toFixed(3) }}</b></p>
    </div>
    <svg viewBox="0 0 720 340" class="block w-full select-none">
      <!-- top: total gap -->
      <line :x1="TOP.pad.l" :x2="TOP.W - TOP.pad.r" :y1="TOP.sy(0)" :y2="TOP.sy(0)" stroke="#d2d2d7" />
      <text :x="TOP.pad.l" :y="TOP.pad.t - 4" class="val" :fill="accent">total gap S (10 quakes)</text>
      <text v-for="v in [0, 25, 50, 75, 100]" :key="`s${v}`" :x="TOP.sx(v)" :y="TOP.sy(0) + 15" text-anchor="middle" font-size="11" fill="#6e6e73">{{ v }}</text>
      <path v-if="step === 1" :d="TOP.area((s) => fS(s, 0.23), 0, cutS)" :fill="alpha(ROSE, 0.4)" />
      <path :d="TOP.fn((s) => fS(s, 0.23), 0.1, 100)" fill="none" :stroke="GREY" stroke-width="1.6" stroke-dasharray="5 4" />
      <path v-if="step === 0" :d="TOP.fn((s) => fS(s), 0.1, 100)" fill="none" :stroke="accent" stroke-width="2.5" />
      <!-- bottom: rate -->
      <line :x1="BOT.pad.l" :x2="BOT.W - BOT.pad.r" :y1="BOT.sy(0)" :y2="BOT.sy(0)" stroke="#d2d2d7" />
      <text :x="BOT.pad.l" :y="BOT.pad.t - 4" class="val" :fill="AMBER">rate r = 10 / S</text>
      <text v-for="v in [0, 0.2, 0.4, 0.6, 0.8]" :key="`r${v}`" :x="BOT.sx(v)" :y="BOT.sy(0) + 15" text-anchor="middle" font-size="11" fill="#6e6e73">{{ v }}</text>
      <path v-if="step === 1" :d="BOT.area((r) => fR(r, 0.23), cutR, 0.9)" :fill="alpha(ROSE, 0.4)" />
      <path :d="BOT.fn((r) => fR(r, 0.23), 0.02, 0.9)" fill="none" :stroke="GREY" stroke-width="1.6" stroke-dasharray="5 4" />
      <path v-if="step === 0" :d="BOT.fn((r) => fR(r), 0.02, 0.9)" fill="none" :stroke="AMBER" stroke-width="2.5" />
      <text :x="TOP.W - 30" :y="TOP.pad.t + 20" text-anchor="end" class="lbl">grey dashed: λ = 0.23</text>
      <template v-if="step === 1">
        <text :x="TOP.sx(cutS) - 4" :y="TOP.sy(0.012)" text-anchor="end" class="lbl" :fill="ROSE">5%: short gaps</text>
        <text :x="BOT.sx(cutR) + 4" :y="BOT.sy(1.4)" class="lbl" :fill="ROSE">5%: high rates</text>
      </template>
    </svg>
  </SceneFrame>
</template>

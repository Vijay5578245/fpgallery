<script setup lang="ts">
/** I10 · Confidence: nets move around a still truth. Credible: one fixed posterior, the uncertainty is about π itself. */
import { AMBER, INK, ROSE, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { integrate, mean, randn, range, solve } from '~/lib/scenes/dist'
import { betaPdf, rng } from '~/lib/scenes/math'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'Two kinds of 95%', caption: '**Left, confidence:** the truth is one fixed number (amber line). The **nets** are the random part; 95% of throws catch it. **Right, credible:** we saw our data once. The curve is our belief about $\\pi$ itself, and 95% of that belief sits inside the shaded middle.' },
  { label: 'Throw again', caption: 'Press **Throw again**. On the left the nets jump around; the truth doesn\'t. On the right nothing changes, because we already have our data: the uncertainty is about $\\pi$, not about the interval. *"One is uncertainty of the interval we use to estimate itself, and another is uncertainty of the parameter."*' },
]
const step = ref(0)
const TRUE = 0.25
let seed = 5
const nets = ref<number[]>([])
function throwNets() {
  const r = rng(seed++ * 31)
  nets.value = range(14).map(() => mean(range(30).map(() => (r() < TRUE ? 1 : 0))) + randn(r) * 0.0001)
}
throwNets()
const half = (p: number) => 1.96 * Math.sqrt(Math.max(p * (1 - p), 0.01) / 30)
const L = plot(340, 320, [0, 0.6], [0, 15], { l: 20, r: 10, b: 40 })
const A = 1 + 8
const B = 1 + 22
const post = (x: number) => betaPdf(x, A, B)
const cdf = (x: number) => integrate(post, 1e-6, x, 300)
const lo = solve((x) => cdf(x) - 0.025, 0.001, 0.999)
const hi = solve((x) => cdf(x) - 0.975, 0.001, 0.999)
const R = plot(720, 320, [0, 0.6], [0, 6.5], { l: 380, r: 20, b: 40 })
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <button v-if="step === 1" class="kit-btn" @click="throwNets">Throw again</button>
      <p class="scene-readout">left: nets move · right: credible interval <b :style="{ color: accent }">{{ lo.toFixed(2) }} to {{ hi.toFixed(2) }}</b></p>
    </div>
    <svg viewBox="0 0 720 320" class="block w-full select-none">
      <!-- left: confidence -->
      <text x="20" y="18" class="val" :fill="INK">Confidence</text>
      <line :x1="L.sx(TRUE)" :x2="L.sx(TRUE)" :y1="L.sy(0)" :y2="L.sy(15)" :stroke="AMBER" stroke-width="2" />
      <g v-for="(p, i) in nets" :key="i">
        <line :x1="L.sx(Math.max(0, p - half(p)))" :x2="L.sx(p + half(p))" :y1="L.sy(14 - i)" :y2="L.sy(14 - i)" :stroke="Math.abs(p - TRUE) > half(p) ? ROSE : accent" stroke-width="3" stroke-linecap="round" style="transition: all 0.4s" />
        <circle :cx="L.sx(p)" :cy="L.sy(14 - i)" r="2.5" :fill="INK" style="transition: all 0.4s" />
      </g>
      <text :x="L.sx(TRUE)" :y="L.H - 22" text-anchor="middle" class="lbl" :fill="AMBER">fixed truth</text>
      <text :x="L.sx(0.5)" :y="L.H - 22" text-anchor="middle" class="lbl">nets: random</text>
      <line x1="360" x2="360" y1="20" y2="300" stroke="#e5e5ea" />
      <!-- right: credible -->
      <text x="390" y="18" class="val" :fill="INK">Credible</text>
      <path :d="R.area(post, lo, hi)" :fill="alpha(accent, 0.3)" />
      <path :d="R.fn(post, 0.001, 0.6)" fill="none" :stroke="accent" stroke-width="2.5" />
      <line :x1="R.pad.l" :x2="R.W - R.pad.r" :y1="R.sy(0)" :y2="R.sy(0)" stroke="#d2d2d7" />
      <text :x="R.sx((lo + hi) / 2)" :y="R.sy(1.2)" text-anchor="middle" class="lbl" fill="white">95% of belief</text>
      <text :x="R.sx(0.3)" :y="R.H - 22" text-anchor="middle" class="lbl">belief about π, from our one data set</text>
    </svg>
  </SceneFrame>
</template>

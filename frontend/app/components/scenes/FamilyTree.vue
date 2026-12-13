<script setup lang="ts">
/** F8 · Switch → counter (Binomial) → many tiny chances (Poisson) → "miss, miss, score" (Geometric). */
import { AMBER, GREY, INK, MUTE, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { poissonPmf, range } from '~/lib/scenes/dist'
import { binomPmf, rng } from '~/lib/scenes/math'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'
import Slider from './kit/Slider.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'A switch', caption: 'Start with one switch: it lands **on** with chance $\\pi$, **off** otherwise. That\'s a **Bernoulli**. It can only say 0 or 1.' },
  { label: 'A counter', caption: 'Flip $n$ switches and **count how many are on**. That count is a **Binomial**. Slide $n$ up: with 1,000 switches at $\\pi = 0.48$, the count lands near **480**, and the bars squeeze around it.' },
  { label: 'Many tiny chances', caption: 'Now keep the **expected count fixed** at 3, but use more and more switches, each with a tinier chance ($\\pi = 3/n$). The Binomial bars (accent) melt into the **Poisson** outline (amber). *"Isn\'t our distribution bin? It\'s just look like poi in large n."* Exactly.' },
  { label: 'Miss, miss, score', caption: 'A different question about the same switches: **how many tries until the first "on"?** You need every earlier try to miss: $(1-\\pi)^{k-1}\\pi$. That\'s the **Geometric**. Each bar is the one before times $(1-\\pi)$, so it shrinks in steady steps.' },
]
const step = ref(0)
const pi = ref(0.48)
const n = ref(10)
const m = ref(10) // Poisson step: number of switches
watch(step, (s) => {
  if (s === 1) { n.value = 10; pi.value = 0.48 }
  if (s === 3) pi.value = 0.3
})

const sw = ref<number[]>([])
let seed = 9
function flipSwitches() {
  const r = rng(seed++)
  sw.value = Array.from({ length: 20 }, () => (r() < pi.value ? 1 : 0))
}
flipSwitches()

const nShown = computed(() => Math.round(n.value))
const B = computed(() => {
  const N = nShown.value
  const sd = Math.sqrt(N * pi.value * (1 - pi.value))
  const lo = Math.max(0, Math.floor(N * pi.value - 4.5 * sd) - 1)
  const hi = Math.min(N, Math.ceil(N * pi.value + 4.5 * sd) + 1)
  const ks = range(hi - lo + 1, lo)
  const ps = ks.map((k) => binomPmf(k, N, pi.value))
  // x = share that are on (k/n), y = density (chance × n), so the bell visibly narrows as n grows
  const dens = ps.map((v) => v * N)
  return { ks, ps: dens, N, p: plot(720, 300, [0, 1], [0, Math.max(...dens) * 1.15], { b: 44 }) }
})
const ticksB: [number, string][] = [[0, '0%'], [0.25, '25%'], [0.48, '48%'], [0.75, '75%'], [1, '100%']]

const PO = plot(720, 300, [-0.7, 12.7], [0, 0.45], { b: 44 })
const kPo = range(13)
const tv = computed(() => kPo.reduce((s, k) => s + Math.abs(binomPmf(k, m.value, Math.min(1, 3 / m.value)) - poissonPmf(k, 3)), 0) / 2)

const GE = plot(720, 300, [0.3, 12.7], [0, 0.55], { b: 44 })
const kGe = range(12, 1)
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <template v-if="step === 0">
        <Slider v-model="pi" label="chance π" :min="0.05" :max="0.95" :step="0.01" :fmt="(v) => v.toFixed(2)" />
        <button class="kit-btn" @click="flipSwitches">Flip 20 switches</button>
      </template>
      <template v-else-if="step === 1">
        <Slider v-model="n" label="switches n" :min="1" :max="1000" :step="1" />
        <p class="scene-readout">expected count <b>{{ (n * pi).toFixed(0) }}</b></p>
      </template>
      <template v-else-if="step === 2">
        <Slider v-model="m" label="switches n" :min="4" :max="400" :step="1" />
        <p class="scene-readout">each chance <b>{{ (3 / m).toFixed(3) }}</b> · gap to Poisson <b :style="{ color: accent }">{{ (tv * 100).toFixed(1) }}%</b></p>
      </template>
      <template v-else>
        <Slider v-model="pi" label="chance π" :min="0.1" :max="0.8" :step="0.01" :fmt="(v) => v.toFixed(2)" />
      </template>
    </div>
    <svg :viewBox="`0 0 720 300`" class="block w-full select-none">
      <template v-if="step === 0">
        <g v-for="(s, i) in sw" :key="i">
          <rect :x="60 + (i % 10) * 62" :y="50 + Math.floor(i / 10) * 90" width="44" height="64" rx="22" :fill="s ? accent : alpha(GREY, 0.25)" />
          <circle :cx="82 + (i % 10) * 62" :cy="(s ? 72 : 92) + Math.floor(i / 10) * 90" r="16" fill="white" />
        </g>
        <text x="360" y="270" text-anchor="middle" class="val" :fill="INK">{{ sw.filter((s) => s).length }} of 20 on</text>
      </template>
      <template v-else-if="step === 1">
        <Axis :p="B.p" :ticks="ticksB" label="share of switches that are on" />
        <rect v-for="(k, i) in B.ks" :key="k" :x="B.p.sx((k - 0.4) / B.N)" :y="B.p.sy(B.ps[i]!)" :width="Math.max(1, B.p.sx((k + 0.4) / B.N) - B.p.sx((k - 0.4) / B.N))" :height="B.p.sy(0) - B.p.sy(B.ps[i]!)" :fill="accent" rx="1" />
      </template>
      <template v-else-if="step === 2">
        <Axis :p="PO" :ticks="kPo" label="how many happen" />
        <rect v-for="k in kPo" :key="k" :x="PO.sx(k - 0.35)" :y="PO.sy(binomPmf(k, m, Math.min(1, 3 / m)))" :width="PO.sx(k + 0.35) - PO.sx(k - 0.35)" :height="PO.sy(0) - PO.sy(binomPmf(k, m, Math.min(1, 3 / m)))" :fill="alpha(accent, 0.75)" rx="2" />
        <path :d="PO.poly(kPo.flatMap((k) => [[k - 0.42, poissonPmf(k, 3)], [k + 0.42, poissonPmf(k, 3)]] as [number, number][]))" fill="none" :stroke="AMBER" stroke-width="2.5" />
        <text :x="PO.sx(7)" :y="PO.sy(0.35)" class="lbl" :fill="accent">Binomial({{ m }}, {{ (3 / m).toFixed(3) }})</text>
        <text :x="PO.sx(7)" :y="PO.sy(0.31)" class="lbl" :fill="AMBER">Poisson(3)</text>
      </template>
      <template v-else>
        <Axis :p="GE" :ticks="kGe" label="tries until the first “on”" />
        <rect v-for="k in kGe" :key="k" :x="GE.sx(k - 0.35)" :y="GE.sy((1 - pi) ** (k - 1) * pi)" :width="GE.sx(k + 0.35) - GE.sx(k - 0.35)" :height="GE.sy(0) - GE.sy((1 - pi) ** (k - 1) * pi)" :fill="accent" rx="2" />
        <text v-for="k in kGe.slice(0, 3)" :key="`l${k}`" :x="GE.sx(k)" :y="GE.sy((1 - pi) ** (k - 1) * pi) - 8" text-anchor="middle" class="lbl" :fill="MUTE">{{ 'miss, '.repeat(k - 1) }}score</text>
      </template>
    </svg>
  </SceneFrame>
</template>

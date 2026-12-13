<script setup lang="ts">
/** I7 · The truth sits still; the net moves every time we fish. And a CI is every value a test wouldn't reject. */
import { AMBER, INK, ROSE, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { mean, normalQuantile, randn, range } from '~/lib/scenes/dist'
import { rng } from '~/lib/scenes/math'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'
import Chips from './kit/Chips.vue'
import Slider from './kit/Slider.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'Fishing with nets', caption: 'The true mean $\\mu = 10$ (amber) **never moves**. Each row is one sample of 10, and its **net** (interval) is thrown around its own average. Most nets catch 10; a few miss (rose). Press **Fish again**: the nets jump, the truth doesn\'t. "95%" is about the **net-throwing method**: 95 of every 100 throws catch it.' },
  { label: 'Wider nets', caption: 'Pick **99%**: nets get wider and miss less. Pick **90%**: narrower, more misses. You can\'t have narrow *and* sure.' },
  { label: 'Which values survive?', caption: 'Another way to see one interval. We saw $\\bar y = 10.8$. **Slide a guess $\\mu_0$** and test it. Guesses close to 10.8 survive (accent); far ones get rejected (rose). The interval is exactly **every guess a test wouldn\'t reject**.' },
]
const step = ref(0)
const MU = 10
const SD = 2
const N = 10
const ROWS = 40
let seed = 1
const samples = ref<number[]>([])
function fish() {
  const r = rng(seed++ * 7919)
  samples.value = range(ROWS).map(() => mean(range(N).map(() => MU + randn(r) * SD)))
}
fish()
const level = ref<number | string>(0.95)
watch(step, (s) => { if (s !== 1) level.value = 0.95 })
const z = computed(() => normalQuantile(1 - (1 - Number(level.value)) / 2))
const half = computed(() => (z.value * SD) / Math.sqrt(N))
const misses = computed(() => samples.value.filter((m) => Math.abs(m - MU) > half.value).length)

const PL = plot(720, 360, [7, 13], [0, ROWS + 1], { t: 12, b: 40 })
const rowY = (i: number) => PL.sy(ROWS - i)

// step 3
const YBAR = 10.8
const mu0 = ref(9)
const se = SD / Math.sqrt(N)
const zObs = computed(() => (YBAR - mu0.value) / se)
const survives = computed(() => Math.abs(zObs.value) < 1.96)
const T = plot(720, 360, [7, 13], [0, 1], { b: 40 })
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <template v-if="step < 2">
        <button class="kit-btn" @click="fish">Fish again</button>
        <Chips v-if="step === 1" v-model="level" :options="[{ label: '90%', value: 0.9 }, { label: '95%', value: 0.95 }, { label: '99%', value: 0.99 }]" />
        <p class="scene-readout">missed <b :style="{ color: ROSE }">{{ misses }}</b> of {{ ROWS }} · net half-width <b>{{ half.toFixed(2) }}</b></p>
      </template>
      <template v-else>
        <Slider v-model="mu0" label="guess μ₀" :min="7.5" :max="12.5" :step="0.01" :fmt="(v) => v.toFixed(2)" />
        <p class="scene-readout">z = <b>{{ zObs.toFixed(2) }}</b> → <b :style="{ color: survives ? accent : ROSE }">{{ survives ? 'not rejected' : 'rejected' }}</b></p>
      </template>
    </div>
    <svg viewBox="0 0 720 360" class="block w-full select-none">
      <template v-if="step < 2">
        <Axis :p="PL" :ticks="[7, 8, 9, 10, 11, 12, 13]" />
        <g v-for="(m, i) in samples" :key="i">
          <line :x1="PL.sx(m - half)" :x2="PL.sx(m + half)" :y1="rowY(i)" :y2="rowY(i)" :stroke="Math.abs(m - MU) > half ? ROSE : accent" stroke-width="3" stroke-linecap="round" style="transition: all 0.4s" />
          <circle :cx="PL.sx(m)" :cy="rowY(i)" r="2.5" :fill="INK" style="transition: all 0.4s" />
        </g>
        <line :x1="PL.sx(MU)" :x2="PL.sx(MU)" :y1="PL.sy(0)" :y2="PL.pad.t" :stroke="AMBER" stroke-width="2.5" />
      </template>
      <template v-else>
        <Axis :p="T" :ticks="[7, 8, 9, 10, 11, 12, 13]" label="guesses μ₀" />
        <rect :x="T.sx(YBAR - 1.96 * se)" :y="T.sy(0) - 26" :width="T.sx(YBAR + 1.96 * se) - T.sx(YBAR - 1.96 * se)" height="20" rx="10" :fill="alpha(accent, 0.25)" />
        <text :x="T.sx(YBAR)" :y="T.sy(0) - 34" text-anchor="middle" class="lbl" :fill="accent">every guess that survives = the 95% interval</text>
        <circle :cx="T.sx(YBAR)" :cy="T.sy(0) - 16" r="5" :fill="INK" />
        <text :x="T.sx(YBAR)" :y="T.sy(0.55)" text-anchor="middle" class="val" :fill="INK">we saw ȳ = 10.8</text>
        <line :x1="T.sx(mu0)" :x2="T.sx(mu0)" :y1="T.sy(0)" :y2="T.sy(0.8)" :stroke="survives ? accent : ROSE" stroke-width="3" />
        <text :x="T.sx(mu0)" :y="T.sy(0.84)" text-anchor="middle" class="val" :fill="survives ? accent : ROSE">μ₀ = {{ mu0.toFixed(2) }}</text>
      </template>
    </svg>
  </SceneFrame>
</template>

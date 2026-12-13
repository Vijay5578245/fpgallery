<script setup lang="ts">
/** I5 · A fair method still gives unlucky answers; it's only right on average. */
import { AMBER, INK, MUTE, ROSE, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { mean, range } from '~/lib/scenes/dist'
import { binomPmf, rng } from '~/lib/scenes/math'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'One sample', caption: 'Really, **5%** of carcasses are bad (amber line). We inspect **13** and report the share that are bad. Press **Inspect 13**. With 13, the only possible answers are 0%, 7.7%, 15.4%, 23.1%… so we can **never** say exactly 5%. Often we say 0%.' },
  { label: 'Many samples', caption: 'Inspect again and again. Single answers land all over: 0%, 7.7%, sometimes 23.1%. But their **average** (accent line) settles on **5%**. That\'s what **unbiased** means: right on average, not right every time. *"Even the sampling method is unbiased, there\'s just a chance that what we got is unusual."*' },
]
const step = ref(0)
const N = 13
const P = 0.05
let rand = rng(13)
const est = ref<number[]>([])
function inspect(k = 1) {
  const add: number[] = []
  for (let j = 0; j < k; j++) {
    let bad = 0
    for (let i = 0; i < N; i++) if (rand() < P) bad++
    add.push(bad / N)
  }
  est.value = [...est.value, ...add]
}
watch(step, (s) => { if (s === 0) { est.value = []; rand = rng(13) } })
const counts = computed(() => range(5).map((k) => est.value.filter((e) => Math.round(e * N) === k).length))
const avg = computed(() => (est.value.length ? mean(est.value) : null))
const last = computed(() => est.value[est.value.length - 1])
const PL = plot(720, 320, [-0.02, 0.33], [0, 1], { b: 44 })
const maxC = computed(() => Math.max(5, ...counts.value) * 1.12)
const ticks: [number, string][] = range(5).map((k) => [k / N, `${((k / N) * 100).toFixed(1)}%`])
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <button class="kit-btn" @click="inspect(1)">Inspect 13</button>
      <button v-if="step === 1" class="kit-btn ghost" @click="inspect(100)">Inspect 100 more times</button>
      <p class="scene-readout">
        samples <b>{{ est.length }}</b>
        <template v-if="last !== undefined"> · last answer <b :style="{ color: Math.abs(last - P) > 0.04 ? ROSE : INK }">{{ (last * 100).toFixed(1) }}%</b></template>
        <template v-if="avg !== null && step === 1"> · average <b :style="{ color: accent }">{{ (avg * 100).toFixed(2) }}%</b></template>
      </p>
    </div>
    <svg viewBox="0 0 720 320" class="block w-full select-none">
      <Axis :p="PL" :ticks="ticks" label="the share we report" />
      <rect v-for="(c, k) in counts" :key="k" :x="PL.sx(k / N) - 22" :y="PL.sy(c / maxC)" width="44" :height="PL.sy(0) - PL.sy(c / maxC)" :fill="alpha(INK, 0.75)" rx="3" />
      <text v-for="(c, k) in counts" :key="`c${k}`" v-show="c > 0" :x="PL.sx(k / N)" :y="PL.sy(c / maxC) - 6" text-anchor="middle" class="lbl">{{ c }}</text>
      <line :x1="PL.sx(P)" :x2="PL.sx(P)" :y1="PL.sy(0)" :y2="PL.pad.t" :stroke="AMBER" stroke-width="2" />
      <text :x="PL.sx(P) + 6" :y="PL.pad.t + 10" class="lbl" :fill="AMBER">truth: 5%</text>
      <template v-if="avg !== null && step === 1">
        <line :x1="PL.sx(avg)" :x2="PL.sx(avg)" :y1="PL.sy(0)" :y2="PL.pad.t + 24" :stroke="accent" stroke-width="2.5" stroke-dasharray="6 4" />
        <text :x="PL.sx(avg) + 6" :y="PL.pad.t + 34" class="lbl" :fill="accent">average of our answers</text>
      </template>
      <text v-if="step === 0" :x="PL.sx(0.18)" :y="PL.sy(0.8)" class="lbl" :fill="MUTE">chance of reporting 0%: {{ (binomPmf(0, N, P) * 100).toFixed(0) }}%</text>
    </svg>
  </SceneFrame>
</template>

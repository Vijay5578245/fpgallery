<script setup lang="ts">
/** R7 · Three species, four coefficients: slide along every exact fit, then pin one down with a rule (baseline, or my own "b0 = average"). */
import { GREY, INK, MUTE, ROSE, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { randn } from '~/lib/scenes/dist'
import { rng } from '~/lib/scenes/math'
import { useTweens } from '~/lib/scenes/anim'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'
import Slider from './kit/Slider.vue'
import Chips from './kit/Chips.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'Three heights', caption: 'Three penguin species, three average weights: **3700, 3800 and 5000 g**. Each species gets a 0/1 switch (a dummy). Our model: $y = \\beta_0 + \\beta_1 A + \\beta_2 C + \\beta_3 G$. That\'s **4 numbers** to explain **3 heights**.' },
  { label: 'Too many answers', caption: 'Every species\' height is shared floor $\\beta_0$ (grey) **plus** its own step (accent up, rose down). **Slide the floor**: the steps change to make up for it, and every species still lands exactly on its height. 3 equations, 4 unknowns: **infinitely many exact answers**.' },
  { label: 'Pick a rule', caption: 'We need **one more equation**. Rule 1, **baseline**: Adelie\'s step is 0, so $\\beta_0$ is Adelie\'s weight and the others are "how much heavier than Adelie". Rule 2, mine: **$\\beta_0$ = the average**, so the steps add up to 0. *"But what about we define b0 as all average, so that we have 4 equations for four variables."* Catch: it\'s the average of the three **species** means, not of all penguins, unless the groups are the same size.' },
]
const step = ref(0)
const SPECIES = [
  { name: 'Adelie', m: 3700 },
  { name: 'Chinstrap', m: 3800 },
  { name: 'Gentoo', m: 5000 },
]
const r = rng(7)
const birds = SPECIES.map((s) => Array.from({ length: 7 }, () => ({ dx: (r() - 0.5) * 60, y: s.m + randn(r) * 260 })))
const AVG = (3700 + 3800 + 5000) / 3
const floor = ref(AVG)
const to = useTweens()
const preset = ref<string>('C')
const presets = [
  { label: 'A: floor 0', value: 'A' },
  { label: 'B: baseline Adelie', value: 'B' },
  { label: 'C: floor = average', value: 'C' },
]
const rules = [
  { label: 'baseline Adelie', value: 'B' },
  { label: 'floor = average (mine)', value: 'C' },
]
const target = (k: string) => (k === 'A' ? 0 : k === 'B' ? 3700 : AVG)
watch(preset, (k) => to(floor, { value: target(k), duration: 0.9 }))
watch(step, (s) => { if (s === 2 && preset.value === 'A') preset.value = 'B' })

const P = plot(720, 360, [0, 3], [0, 5800], { l: 56, b: 44, r: 20 })
const cx = (i: number) => P.sx(i + 0.5)
const fmt = (v: number) => (Math.abs(v - Math.round(v)) < 0.01 ? Math.round(v).toString() : v.toFixed(2))
const sumSteps = computed(() => SPECIES.reduce((t, s) => t + (s.m - floor.value), 0))
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <template v-if="step === 1">
        <Slider v-model="floor" label="floor β₀" :min="0" :max="5400" :step="10" :fmt="(v) => v.toFixed(0)" />
        <Chips v-model="preset" :options="presets" />
      </template>
      <Chips v-if="step === 2" v-model="preset" :options="rules" label="rule" />
      <p v-if="step >= 1" class="scene-readout">
        β₀ = <b>{{ fmt(floor) }}</b> · β₁ = <b :style="{ color: accent }">{{ fmt(3700 - floor) }}</b> · β₂ = <b :style="{ color: accent }">{{ fmt(3800 - floor) }}</b> · β₃ = <b :style="{ color: accent }">{{ fmt(5000 - floor) }}</b>
        <template v-if="step === 2"> · steps add up to <b>{{ fmt(sumSteps) }}</b></template>
      </p>
    </div>
    <svg viewBox="0 0 720 360" class="block w-full select-none">
      <Axis :p="P" :ticks="[]" y :y-ticks="[[1000, '1000'], [2000, '2000'], [3000, '3000'], [4000, '4000'], [5000, '5000 g']]" />
      <g v-for="(s, i) in SPECIES" :key="s.name">
        <template v-if="step >= 1">
          <rect :x="cx(i) - 50" :y="P.sy(floor)" width="100" :height="P.sy(0) - P.sy(floor)" :fill="alpha(GREY, 0.35)" />
          <rect :x="cx(i) - 50" :y="P.sy(Math.max(s.m, floor))" width="100" :height="Math.abs(P.sy(s.m) - P.sy(floor))" :fill="alpha(s.m >= floor ? accent : ROSE, 0.45)" />
          <text :x="cx(i) + 58" :y="P.sy((s.m + floor) / 2) + 4" class="lbl" :fill="s.m >= floor ? accent : ROSE">{{ s.m - floor >= 0 ? '+' : '−' }}{{ fmt(Math.abs(s.m - floor)) }}</text>
        </template>
        <circle v-for="(b, k) in birds[i]" :key="k" :cx="cx(i) + b.dx" :cy="P.sy(b.y)" r="3.5" :fill="INK" :fill-opacity="step >= 1 ? 0.25 : 0.7" />
        <line :x1="cx(i) - 60" :x2="cx(i) + 60" :y1="P.sy(s.m)" :y2="P.sy(s.m)" :stroke="INK" stroke-width="2.5" />
        <text :x="cx(i)" :y="P.sy(s.m) - 10" text-anchor="middle" class="val" :fill="INK">{{ s.m }}</text>
        <text :x="cx(i)" :y="P.H - 18" text-anchor="middle" class="lbl">{{ s.name }}</text>
      </g>
      <template v-if="step >= 1">
        <line :x1="P.pad.l" :x2="P.W - P.pad.r" :y1="P.sy(floor)" :y2="P.sy(floor)" :stroke="MUTE" stroke-dasharray="5 4" />
        <text :x="P.pad.l + 6" :y="P.sy(floor) - 6" class="lbl">floor β₀</text>
      </template>
    </svg>
  </SceneFrame>
</template>

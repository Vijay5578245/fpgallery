<script setup lang="ts">
/** I6 · Polls sprinkle around the truth. One SE = their typical miss. Widen a net until it catches 95%: that's the margin of error. */
import { AMBER, INK, ROSE, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { randn } from '~/lib/scenes/dist'
import { rng } from '~/lib/scenes/math'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'
import Slider from './kit/Slider.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'Many polls', caption: 'Really, **52%** of people like the plan (amber). Each poll asks 400 people, so each poll misses a bit. Here are 300 polls. Most land near 52%; some miss by a lot.' },
  { label: 'One SE', caption: 'The **standard error** is the size of a **typical** miss: $\\sqrt{\\frac{0.52 \\times 0.48}{400}} \\approx 2.5$ points. It describes all the polls we *could* run. The **actual error** of *our* poll is just one of these misses, and we never know it.' },
  { label: 'Widen the net', caption: '**Widen the net** around the truth and count how many polls it catches. At about **2 SE** (1.96 to be exact) it catches **95%**. That width, $1.96 \\times SE \\approx 4.9$ points, is the **margin of error** you hear on the news.' },
]
const step = ref(0)
const TRUE = 0.52
const N = 400
const SE = Math.sqrt((TRUE * (1 - TRUE)) / N)
const r = rng(400)
const polls = Array.from({ length: 300 }, () => TRUE + randn(r) * SE)
const k = ref(1)
watch(step, () => (k.value = 1))
const caught = computed(() => polls.filter((p) => Math.abs(p - TRUE) <= k.value * SE).length / polls.length)
// stack dots by bin
const BW = 0.004
const stacks: Record<number, number> = {}
const dots = polls.map((p) => {
  const b = Math.round(p / BW)
  const h = (stacks[b] = (stacks[b] ?? 0) + 1) - 1
  return { p, x: b * BW, h }
})
const PL = plot(720, 320, [0.43, 0.61], [0, 1], { b: 44 })
const yOf = (h: number) => PL.sy(0) - 6 - h * 7.5
const showK = computed(() => (step.value === 1 ? 1 : k.value))
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <Slider v-if="step === 2" v-model="k" label="net width (× SE)" :min="0.25" :max="3" :step="0.01" :fmt="(v) => v.toFixed(2)" />
      <p class="scene-readout">
        SE = <b>{{ (SE * 100).toFixed(1) }} points</b>
        <template v-if="step === 2"> · net catches <b :style="{ color: accent }">{{ (caught * 100).toFixed(0) }}%</b> of polls · margin = <b>{{ (k * SE * 100).toFixed(1) }} points</b></template>
      </p>
    </div>
    <svg viewBox="0 0 720 320" class="block w-full select-none">
      <rect v-if="step >= 1" :x="PL.sx(TRUE - showK * SE)" :y="PL.pad.t" :width="PL.sx(TRUE + showK * SE) - PL.sx(TRUE - showK * SE)" :height="PL.sy(0) - PL.pad.t" :fill="alpha(accent, 0.1)" :stroke="accent" stroke-dasharray="4 4" />
      <Axis :p="PL" :ticks="[[0.44, '44%'], [0.48, '48%'], [0.52, '52%'], [0.56, '56%'], [0.6, '60%']]" label="what one poll says" />
      <circle v-for="(d, i) in dots" :key="i" :cx="PL.sx(d.x)" :cy="yOf(d.h)" r="3.2"
        :fill="step >= 1 && Math.abs(d.p - TRUE) > showK * SE ? ROSE : INK" :opacity="0.8" />
      <line :x1="PL.sx(TRUE)" :x2="PL.sx(TRUE)" :y1="PL.sy(0)" :y2="PL.pad.t" :stroke="AMBER" stroke-width="2" />
      <text :x="PL.sx(TRUE) + 6" :y="PL.pad.t + 10" class="lbl" :fill="AMBER">truth 52%</text>
      <text v-if="step === 1" :x="PL.sx(TRUE + SE) + 8" :y="PL.pad.t + 34" class="lbl" :fill="accent">± 1 SE: a typical miss</text>
    </svg>
  </SceneFrame>
</template>

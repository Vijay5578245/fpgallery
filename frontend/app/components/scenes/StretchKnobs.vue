<script setup lang="ts">
/** F3 · Stretch a Normal and it's still a Normal (two knobs). Stretch a chi-square and no chi-square fits (one knob). */
import { AMBER, GREY, ROSE, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { chi2Pdf, normalPdf } from '~/lib/scenes/dist'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'
import Slider from './kit/Slider.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'Stretch a bell', caption: '**Drag the stretch.** A Normal bell gets wider and lower, and still holds one cup. It is still a Normal, because a Normal has **two knobs**: where it sits ($\\mu$) and how wide it is ($\\sigma$). Stretching just turns the width knob.' },
  { label: 'Stretch a chi-square', caption: 'Now stretch a chi-square $\\chi^2_2$ by 2. Is it some other chi-square? Its middle moved to 4, so try $\\chi^2_4$ (dashed), which also has its middle at 4. **They don\'t match.** The stretched one is too spread out.' },
  { label: 'Only one knob', caption: 'Why? A chi-square has **only one knob**, $k$. Turning it moves the middle **and** the spread together: mean $k$, variance $2k$. A stretched chi-square needs mean 4 *and* variance 16, and no single $k$ gives both. *"So its because for chi mean and var is dependent."*' },
]
const step = ref(0)
const c = ref(1.6)
const k = ref(4)
watch(step, (s) => { if (s === 1) c.value = 2 })

const N = plot(720, 300, [-6, 6], [0, 0.45], { b: 44 })
const C = plot(720, 300, [0, 20], [0, 0.5], { b: 44 })
// density of c·X for X ~ chi2_2
const stretchedChi = (x: number) => chi2Pdf(x / c.value, 2) / c.value
const chiMean = computed(() => 2 * c.value)
const chiVar = computed(() => 4 * c.value * c.value)
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <Slider v-if="step < 2" v-model="c" label="stretch ×" :min="1" :max="3" :step="0.05" :fmt="(v) => v.toFixed(2)" />
      <Slider v-else v-model="k" label="the one knob k" :min="1" :max="12" :step="1" />
      <p class="scene-readout">
        <template v-if="step === 0">still a Normal: mean <b>0</b>, sd <b>{{ c.toFixed(2) }}</b></template>
        <template v-else-if="step === 1">stretched: mean <b>{{ chiMean.toFixed(1) }}</b>, var <b :style="{ color: ROSE }">{{ chiVar.toFixed(1) }}</b> · χ²<sub>{{ Math.round(chiMean) }}</sub>: var <b>{{ (2 * chiMean).toFixed(1) }}</b></template>
        <template v-else>χ²<sub>{{ k }}</sub>: mean <b>{{ k }}</b>, var <b>{{ 2 * k }}</b> (always twice)</template>
      </p>
    </div>
    <svg :viewBox="`0 0 ${N.W} ${N.H}`" class="block w-full select-none">
      <template v-if="step === 0">
        <Axis :p="N" :ticks="[-6, -4, -2, 0, 2, 4, 6]" />
        <path :d="N.fn((x) => normalPdf(x))" fill="none" :stroke="GREY" stroke-width="1.5" stroke-dasharray="5 4" />
        <path :d="N.area((x) => normalPdf(x, 0, c), -6, 6)" :fill="alpha(accent, 0.14)" />
        <path :d="N.fn((x) => normalPdf(x, 0, c))" fill="none" :stroke="accent" stroke-width="2.5" />
        <text :x="N.sx(0.7)" :y="N.sy(0.39)" class="lbl">original N(0, 1)</text>
      </template>
      <template v-else-if="step === 1">
        <Axis :p="C" :ticks="[0, 4, 8, 12, 16, 20]" />
        <path :d="C.fn((x) => chi2Pdf(x, 2), 0.01)" fill="none" :stroke="GREY" stroke-width="1.5" stroke-dasharray="5 4" />
        <path :d="C.fn((x) => chi2Pdf(x, Math.max(1, Math.round(chiMean))), 0.01)" fill="none" :stroke="AMBER" stroke-width="2" stroke-dasharray="7 5" />
        <path :d="C.fn(stretchedChi, 0.01)" fill="none" :stroke="accent" stroke-width="2.5" />
        <text :x="C.sx(9)" :y="C.sy(0.3)" class="lbl" :fill="accent">stretched χ²₂ × {{ c.toFixed(1) }}</text>
        <text :x="C.sx(9)" :y="C.sy(0.25)" class="lbl" :fill="AMBER">χ²{{ Math.round(chiMean) }}, same middle</text>
        <text :x="C.sx(9)" :y="C.sy(0.2)" class="lbl">grey: χ²₂ before stretching</text>
      </template>
      <template v-else>
        <Axis :p="C" :ticks="[0, 4, 8, 12, 16, 20]" />
        <path :d="C.area((x) => chi2Pdf(x, k), 0.01, 20)" :fill="alpha(accent, 0.14)" />
        <path :d="C.fn((x) => chi2Pdf(x, k), 0.01)" fill="none" :stroke="accent" stroke-width="2.5" />
        <line :x1="C.sx(k)" :x2="C.sx(k)" :y1="C.sy(0)" :y2="C.sy(0.48)" :stroke="AMBER" stroke-width="1.5" />
        <text :x="C.sx(k) + 6" :y="C.sy(0.46)" class="lbl" :fill="AMBER">middle = k</text>
        <line :x1="C.sx(Math.max(0, k - Math.sqrt(2 * k)))" :x2="C.sx(k + Math.sqrt(2 * k))" :y1="C.sy(0.02)" :y2="C.sy(0.02)" :stroke="ROSE" stroke-width="3" stroke-linecap="round" />
        <text :x="C.sx(k + Math.sqrt(2 * k)) + 6" :y="C.sy(0.02) + 4" class="lbl" :fill="ROSE">spread √(2k)</text>
      </template>
    </svg>
  </SceneFrame>
</template>

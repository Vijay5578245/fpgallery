<script setup lang="ts">
/** I12 · Two worlds, one cutoff. α and β trade off; power is the H_a area past the cutoff; the data dot changes no area. */
import { GREY, INK, MUTE, ROSE, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { normalCdf, normalPdf } from '~/lib/scenes/dist'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'
import Slider from './kit/Slider.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'Two worlds', caption: 'Two possible worlds. In $H_0$ the rate is $\\lambda = 0.23$ (grey curve); in $H_a$ it\'s $0.4$ (accent). We pick **one cutoff**: land past it and we say "$H_a$". Past the cutoff, the grey area is $\\alpha = 0.05$ (rose): saying $H_a$ when $H_0$ was true. The accent area is the **power**, $0.47$: catching $H_a$ when it\'s true.' },
  { label: 'Move the cutoff', caption: '**Drag the cutoff.** Move it right: fewer false alarms ($\\alpha$ shrinks) but more misses ($\\beta$, the grey part of $H_a$ before the cutoff, grows). You can\'t shrink both with the same data.' },
  { label: 'The data are a dot', caption: 'Our data are just **one dot** (black). It doesn\'t change either area; the areas were set when we chose the cutoff. The dot only says which side we landed on.' },
  { label: 'Power curve', caption: '**Slide the true rate.** The farther the truth is from 0.23, the more of its curve lands past the cutoff, so power climbs toward 1. Plotting power for every true rate draws the **power curve**.' },
]
const step = ref(0)
const SD = 0.1083
const cut = ref(0.23 + 1.645 * SD)
const truth = ref(0.4)
watch(step, (s) => { if (s === 0 || s === 2 || s === 3) cut.value = 0.23 + 1.645 * SD; if (s !== 3) truth.value = 0.4 })
const h0 = (x: number) => normalPdf(x, 0.23, SD)
const ha = (x: number) => normalPdf(x, truth.value, SD)
const alphaV = computed(() => 1 - normalCdf(cut.value, 0.23, SD))
const power = (l: number) => 1 - normalCdf(cut.value, l, SD)
const P = plot(720, 300, [-0.1, 0.9], [0, 4.2], { b: 44 })
const PW = plot(720, 300, [0.2, 0.9], [0, 1.05], { l: 470, r: 20, t: 30, b: 44 })
const P2 = plot(720, 300, [-0.1, 0.9], [0, 4.2], { r: 270, b: 44 })
const DOT = 0.33
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <Slider v-if="step === 1" v-model="cut" label="cutoff" :min="0.2" :max="0.65" :step="0.005" :fmt="(v) => v.toFixed(3)" />
      <Slider v-if="step === 3" v-model="truth" label="true rate λ" :min="0.23" :max="0.85" :step="0.005" :fmt="(v) => v.toFixed(2)" />
      <p class="scene-readout">α = <b :style="{ color: ROSE }">{{ alphaV.toFixed(3) }}</b> · power = <b :style="{ color: accent }">{{ power(truth).toFixed(2) }}</b> · β = <b>{{ (1 - power(truth)).toFixed(2) }}</b></p>
    </div>
    <svg viewBox="0 0 720 300" class="block w-full select-none">
      <template v-for="Q in [step === 3 ? P2 : P]" :key="step === 3 ? 'p2' : 'p'">
        <Axis :p="Q" :ticks="[0, 0.2, 0.4, 0.6, 0.8]" label="the rate our data suggest" />
        <path :d="Q.area(ha, -0.1, cut)" :fill="alpha(GREY, 0.25)" />
        <path :d="Q.area(ha, cut, 0.9)" :fill="alpha(accent, 0.3)" />
        <path :d="Q.area(h0, cut, 0.9)" :fill="alpha(ROSE, 0.45)" />
        <path :d="Q.fn(h0)" fill="none" :stroke="GREY" stroke-width="2.2" />
        <path :d="Q.fn(ha)" fill="none" :stroke="accent" stroke-width="2.5" />
        <line :x1="Q.sx(cut)" :x2="Q.sx(cut)" :y1="Q.sy(0)" :y2="Q.pad.t" :stroke="INK" stroke-width="2" />
        <text :x="Q.sx(cut) + 6" :y="Q.pad.t + 10" class="lbl">cutoff</text>
        <text :x="Q.sx(0.23)" :y="Q.sy(3.9)" text-anchor="middle" class="lbl" :fill="MUTE">H₀: 0.23</text>
        <text :x="Q.sx(truth)" :y="Q.sy(3.9) + 16" text-anchor="middle" class="lbl" :fill="accent">Hₐ: {{ truth.toFixed(2) }}</text>
        <template v-if="step === 2">
          <circle :cx="Q.sx(DOT)" :cy="Q.sy(0) - 10" r="8" :fill="INK" />
          <text :x="Q.sx(DOT)" :y="Q.sy(0) - 24" text-anchor="middle" class="val" :fill="INK">our data</text>
        </template>
      </template>
      <template v-if="step === 3">
        <path :d="PW.fn(power, 0.2, 0.9)" fill="none" :stroke="accent" stroke-width="2.5" />
        <circle :cx="PW.sx(truth)" :cy="PW.sy(power(truth))" r="6" :fill="accent" />
        <line :x1="PW.pad.l" :x2="PW.W - PW.pad.r" :y1="PW.sy(0.05)" :y2="PW.sy(0.05)" :stroke="ROSE" stroke-dasharray="3 3" />
        <line :x1="PW.pad.l" :x2="PW.W - PW.pad.r" :y1="PW.sy(0)" :y2="PW.sy(0)" stroke="#d2d2d7" />
        <text :x="PW.pad.l" :y="PW.pad.t - 10" class="lbl" :fill="accent">power curve</text>
        <text :x="PW.W - PW.pad.r" :y="PW.sy(0) + 16" text-anchor="end" class="lbl">true rate →</text>
        <text :x="PW.W - PW.pad.r" :y="PW.sy(0.05) - 4" text-anchor="end" font-size="11" :fill="ROSE">α</text>
      </template>
    </svg>
  </SceneFrame>
</template>

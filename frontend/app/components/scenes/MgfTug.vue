<script setup lang="ts">
/** F11 · MGF of an Exponential(λ = 1): t is a knob that survives the integral; past t = λ the area blows up. */
import { AMBER, GREY, MUTE, ROSE, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { integrate } from '~/lib/scenes/dist'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'
import Slider from './kit/Slider.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 't is a knob', caption: 'Take a waiting time with curve $e^{-x}$ (grey). Multiply it by $e^{tx}$ and add up the area (accent): that area is $M(t) = E[e^{tX}]$. Adding up over $x$ makes $x$ **disappear**, but $t$ is a **knob that stays**. *"We still need to keep the t a variable."* **Slide $t$**: each setting gives one number.' },
  { label: 'Tug-of-war', caption: 'Two curves pull against each other: the curve $e^{-x}$ pulls **down**, $e^{tx}$ lifts **up**. While $t < 1$, the pull-down wins and the area is finite: $\\frac{1}{1-t}$. Slide $t$ up to 1 and past it. *"If the e blows up faster than the pdf goes down, it will reach infinity."* So **$t$ has to stay below $\\lambda$**.' },
  { label: 'Moments fall out', caption: 'Now draw $M(t)$ itself. At $t = 0$ it is always 1 (all the sand). Its **slope** at $t=0$ is the mean $E[X] = 1$, and its **bend** gives $E[X^2] = 2$. Each derivative at 0 hands you one moment. That is why it\'s called the **moment generating** function.' },
]
const step = ref(0)
const t = ref(0.4)
watch(step, (s) => { if (s === 0) t.value = 0.4; if (s === 1) t.value = 0.7 })

const P = plot(720, 300, [0, 8], [0, 1.6], { b: 44 })
const pdf = (x: number) => Math.exp(-x)
const lift = (x: number) => Math.exp(t.value * x)
const prod = (x: number) => pdf(x) * lift(x)
const blown = computed(() => t.value >= 1)
const M = computed(() => (blown.value ? Infinity : 1 / (1 - t.value)))
const areaShown = computed(() => integrate(prod, 0, 8))

const G = plot(720, 300, [-2, 1], [0, 5], { b: 44, l: 52 })
const Mf = (s: number) => 1 / (1 - s)
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <Slider v-if="step < 2" v-model="t" label="knob t" :min="-2" :max="step === 0 ? 0.9 : 1.3" :step="0.01" :fmt="(v) => v.toFixed(2)" />
      <p class="scene-readout">
        <template v-if="step < 2">M({{ t.toFixed(2) }}) = <b :style="{ color: blown ? ROSE : accent }">{{ blown ? '∞ (no finite area)' : M.toFixed(3) }}</b></template>
        <template v-else>M(0) = <b>1</b> · slope at 0 = <b :style="{ color: accent }">E[X] = 1</b> · bend at 0 = <b>E[X²] = 2</b></template>
      </p>
    </div>
    <svg viewBox="0 0 720 300" class="block w-full select-none">
      <template v-if="step < 2">
        <Axis :p="P" :ticks="[0, 2, 4, 6, 8]" label="x (the waiting time)" />
        <path :d="P.area(prod, 0, 8)" :fill="alpha(blown ? ROSE : accent, 0.18)" />
        <path :d="P.fn(pdf)" fill="none" :stroke="GREY" stroke-width="1.8" stroke-dasharray="5 4" />
        <path v-if="step === 1" :d="P.fn(lift)" fill="none" :stroke="AMBER" stroke-width="1.8" stroke-dasharray="5 4" />
        <path :d="P.fn(prod)" fill="none" :stroke="blown ? ROSE : accent" stroke-width="2.5" />
        <text :x="P.sx(0.3)" :y="P.sy(0.95)" class="lbl" :fill="MUTE">e⁻ˣ pulls down</text>
        <text v-if="step === 1" :x="P.sx(4)" :y="P.sy(Math.min(1.5, lift(4))) - 8" class="lbl" :fill="AMBER">eᵗˣ lifts up</text>
        <text :x="P.sx(5.2)" :y="P.sy(1.3)" class="lbl" :fill="blown ? ROSE : accent">{{ blown ? 'never comes down: area ∞' : `area so far ${areaShown.toFixed(2)}` }}</text>
      </template>
      <template v-else>
        <Axis :p="G" :ticks="[-2, -1, 0, 1]" label="t" y :y-ticks="[1, 2, 3, 4, 5]" />
        <line :x1="G.sx(1)" :x2="G.sx(1)" :y1="G.sy(0)" :y2="G.pad.t" :stroke="ROSE" stroke-dasharray="4 4" />
        <text :x="G.sx(1) - 6" :y="G.pad.t + 12" text-anchor="end" class="lbl" :fill="ROSE">t → λ = 1: blows up</text>
        <path :d="G.fn(Mf, -2, 0.97)" fill="none" :stroke="accent" stroke-width="2.5" />
        <path :d="G.fn((s) => 1 + s, -0.7, 0.7)" fill="none" :stroke="AMBER" stroke-width="2" stroke-dasharray="6 4" />
        <circle :cx="G.sx(0)" :cy="G.sy(1)" r="6" :fill="AMBER" />
        <text :x="G.sx(-1.9)" :y="G.sy(2.2)" class="lbl" :fill="AMBER">dashed: slope 1 at t = 0 → mean 1</text>
      </template>
    </svg>
  </SceneFrame>
</template>

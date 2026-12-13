<script setup lang="ts">
/** R8 · Two overlapping circles: only the sliver of x_k the others can't predict teaches us β_k. VIF = 1/(1 − R²_k) and the estimate wobbles √VIF times more. */
import { AMBER, GREY, INK, MUTE, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { randn, solve } from '~/lib/scenes/dist'
import { rng } from '~/lib/scenes/math'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'
import Slider from './kit/Slider.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'Two circles', caption: 'The accent circle is everything $x_k$ does. The grey circle is everything the **other** $x$\'s do. Where they overlap, they move **together**, so we can\'t tell whose effect is whose. Only the **sliver** that moves on its own teaches us $\\beta_k$. Correlated isn\'t the same as identical: the regression learns from the times they move **differently**.' },
  { label: 'More overlap', caption: '**Slide the overlap** $R^2_k$, the share of $x_k$ the others can predict. The sliver shrinks to $1 - R^2_k$, and $\\text{VIF}_k = \\frac{1}{1-R^2_k}$ shoots up. At 90% overlap VIF is 10; at 98% it\'s 50.' },
  { label: 'A wobbly estimate', caption: 'Less to learn from means a shakier answer. Each grey dot is $\\hat\\beta_k$ from a different data set. VIF multiplies the **variance**, so the spread (SE) grows by $\\sqrt{\\text{VIF}}$: VIF 50 makes it about **7×** wider. Only **perfect** overlap (100%) makes it impossible.' },
]
const step = ref(0)
const r2 = ref(0.5)
watch(step, (s) => { if (s === 0) r2.value = 0.5 })
const vif = computed(() => 1 / (1 - r2.value))

// two equal circles whose overlap is r2 of each circle's area
const R = 92
const lensFrac = (d: number) => {
  if (d >= 2 * R) return 0
  const a = 2 * R * R * Math.acos(d / (2 * R)) - (d / 2) * Math.sqrt(4 * R * R - d * d)
  return a / (Math.PI * R * R)
}
const dist = computed(() => solve((d) => r2.value - lensFrac(d), 0, 2 * R, 40))
const C = { x: 180, y: 160 }
const kx = computed(() => C.x - dist.value / 2)
const ox = computed(() => C.x + dist.value / 2)

const V = plot(720, 320, [0, 1], [0, 50], { l: 430, r: 24, t: 30, b: 40 })
const vifFn = (x: number) => (x > 0.985 ? NaN : 1 / (1 - x))

// estimates strip
const rr = rng(88)
const Z = Array.from({ length: 70 }, () => ({ z: randn(rr), row: rr() }))
const S = plot(720, 320, [-2, 6], [0, 1], { l: 40, r: 330, t: 170, b: 40 })
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <Slider v-if="step >= 1" v-model="r2" label="overlap R²ₖ" :min="0" :max="0.98" :step="0.01" :fmt="(v) => `${Math.round(v * 100)}%`" />
      <p class="scene-readout">
        sliver 1 − R²ₖ = <b :style="{ color: accent }">{{ Math.round((1 - r2) * 100) }}%</b>
        <template v-if="step >= 1"> · VIF = <b :style="{ color: AMBER }">{{ vif.toFixed(1) }}</b></template>
        <template v-if="step === 2"> · SE × <b :style="{ color: AMBER }">{{ Math.sqrt(vif).toFixed(1) }}</b></template>
      </p>
    </div>
    <svg viewBox="0 0 720 320" class="block w-full select-none">
      <defs>
        <clipPath id="vif-other"><circle :cx="ox" :cy="C.y" :r="R" /></clipPath>
      </defs>
      <g :transform="step === 2 ? 'translate(0,-40) scale(0.62)' : ''" style="transition: transform 0.5s">
        <circle :cx="kx" :cy="C.y" :r="R" :fill="alpha(accent, 0.35)" :stroke="accent" stroke-width="2" />
        <circle :cx="ox" :cy="C.y" :r="R" :fill="alpha(GREY, 0.12)" :stroke="GREY" stroke-width="2" />
        <circle :cx="kx" :cy="C.y" :r="R" :fill="alpha(GREY, 0.55)" clip-path="url(#vif-other)" />
        <text v-if="step < 2" :x="kx - R / 2" :y="C.y + 4" text-anchor="middle" class="lbl" :fill="accent">sliver</text>
        <text v-if="step < 2" :x="kx" :y="C.y - R - 12" text-anchor="middle" class="lbl" :fill="accent">xₖ</text>
        <text v-if="step < 2" :x="ox" :y="C.y - R - 12" text-anchor="middle" class="lbl" :fill="MUTE">the other x's</text>
        <text v-if="r2 > 0.12 && step < 2" :x="C.x" :y="C.y + R + 20" text-anchor="middle" class="lbl" :fill="MUTE">shared: can't tell apart</text>
      </g>
      <template v-if="step >= 1">
        <Axis :p="V" :ticks="[[0, '0'], [0.5, '50%'], [1, '100%']]" label="overlap R²ₖ" y :y-ticks="[1, 10, 25, 50]" />
        <path :d="V.fn(vifFn, 0, 0.985, 300)" fill="none" :stroke="AMBER" stroke-width="2.5" />
        <circle :cx="V.sx(r2)" :cy="V.sy(Math.min(50, vif))" r="6" :fill="INK" />
        <text :x="V.pad.l + 8" :y="V.pad.t + 6" class="lbl" :fill="AMBER">VIF = 1 / (1 − R²ₖ)</text>
      </template>
      <template v-if="step === 2">
        <Axis :p="S" :ticks="[-2, 0, 2, 4, 6]" label="β̂ₖ from different data sets" />
        <circle v-for="(d, i) in Z" :key="i" :cx="S.sx(Math.max(-2, Math.min(6, 2 + d.z * 0.12 * Math.sqrt(vif))))" :cy="S.sy(0.12 + d.row * 0.75)" r="3.5" :fill="alpha(GREY, 0.6)" style="transition: cx 0.3s" />
        <line :x1="S.sx(2)" :x2="S.sx(2)" :y1="S.sy(0)" :y2="S.sy(1)" :stroke="AMBER" stroke-dasharray="3 4" />
        <text :x="S.sx(2) + 6" :y="S.sy(1) + 4" class="lbl" :fill="AMBER">true βₖ</text>
      </template>
    </svg>
  </SceneFrame>
</template>

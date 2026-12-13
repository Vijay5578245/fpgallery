<script setup lang="ts">
/** I3 · Sharp hill = the data know where the top is = small SE. More data, sharper hill. */
import { AMBER, ROSE, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { useTweens } from '~/lib/scenes/anim'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'
import Slider from './kit/Slider.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'A flat hill', caption: 'Ten flips, 3 heads. Here is the log-likelihood hill, measured as **how far you drop** from the top. It\'s **flat**: step a long way from 0.3 and you barely drop. The data don\'t really know where the top is.' },
  { label: 'More data, sharper', caption: '**Slide $n$ up** (keeping 30% heads). The hill gets **sharp**: a small step off the top drops you a lot. Sharp means the data pin the answer down. That sharpness is called **information**.' },
  { label: 'Sharpness → SE', caption: 'Near the top the hill is a parabola (amber). Its bend is the information $I$. The **standard error is $1/\\sqrt{I}$**: the step where you\'ve dropped by ½. Sharp hill, big $I$, small SE. For a coin, $I = \\frac{n}{\\pi(1-\\pi)}$.' },
]
const step = ref(0)
const to = useTweens()
const n = reactive({ v: 10 })
const nModel = computed({ get: () => Math.round(n.v), set: (v: number) => (n.v = v) })
watch(step, (s) => {
  if (s === 0) n.v = 10
  if (s === 1) to(n, { v: 200, duration: 2.2, delay: 0.3, ease: 'power1.inOut' })
})
const P0 = 0.3
const ll = (p: number) => {
  const N = n.v
  const y = P0 * N
  const top = y * Math.log(P0) + (N - y) * Math.log(1 - P0)
  return y * Math.log(p) + (N - y) * Math.log(1 - p) - top
}
const info = computed(() => n.v / (P0 * (1 - P0)))
const se = computed(() => 1 / Math.sqrt(info.value))
const parab = (p: number) => (-0.5 * (p - P0) ** 2) * info.value
const P = plot(720, 320, [0, 1], [-4, 0.4], { b: 44, l: 52 })
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <Slider v-if="step >= 1" v-model="nModel" label="flips n" :min="5" :max="500" :step="1" />
      <p class="scene-readout">n = <b>{{ Math.round(n.v) }}</b> · information <b>{{ info.toFixed(0) }}</b> · SE = 1/√I = <b :style="{ color: accent }">{{ se.toFixed(3) }}</b></p>
    </div>
    <svg viewBox="0 0 720 320" class="block w-full select-none">
      <Axis :p="P" :at="0" :ticks="[0, 0.2, 0.4, 0.6, 0.8, 1]" y :y-ticks="[[-1, '−1'], [-2, '−2'], [-3, '−3'], [-4, '−4']]" label="π" />
      <text :x="P.pad.l + 6" :y="P.sy(-3.7)" class="lbl">drop from the top ↓</text>
      <path :d="P.area((p) => Math.max(-4, ll(p)), 0.003, 0.997, 300, -4)" :fill="alpha(accent, 0.1)" />
      <path :d="P.fn((p) => (ll(p) < -4 ? NaN : ll(p)), 0.003, 0.997, 300)" fill="none" :stroke="accent" stroke-width="2.5" />
      <path v-if="step === 2" :d="P.fn(parab, 0, 1)" fill="none" :stroke="AMBER" stroke-width="2" stroke-dasharray="6 4" />
      <template v-if="step === 2">
        <line :x1="P.sx(P0 - se)" :x2="P.sx(P0 + se)" :y1="P.sy(-0.5)" :y2="P.sy(-0.5)" :stroke="ROSE" stroke-width="3" stroke-linecap="round" />
        <text :x="P.sx(P0 + se) + 8" :y="P.sy(-0.5) + 4" class="lbl" :fill="ROSE">± 1 SE: dropped by ½</text>
      </template>
      <line :x1="P.sx(P0)" :x2="P.sx(P0)" :y1="P.sy(0)" :y2="P.sy(-4)" :stroke="AMBER" stroke-dasharray="3 4" opacity="0.6" />
    </svg>
  </SceneFrame>
</template>

<script setup lang="ts">
/** I1 · Line up possible coins, ask each how likely it was to give what we saw, lay those heights side by side: the likelihood. */
import { AMBER, GREY, INK, MUTE, SOFT, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { integrate, range } from '~/lib/scenes/dist'
import { binomPmf } from '~/lib/scenes/math'
import { useTweens } from '~/lib/scenes/anim'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'
import Slider from './kit/Slider.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'Line up the coins', caption: 'We flipped a coin 10 times and saw **7 heads**. Which coin was it? Line up some possible coins, $\\pi = 0.2$ to $0.8$. Each little chart shows what that coin *would* give. The black bar is the chance that coin gives exactly **7**.' },
  { label: 'Lift out the heights', caption: 'Lift each black bar out and lay it at its coin\'s spot below. Join the dots, and fill in every coin in between: **that row of heights is the likelihood**. The coin that says "7? very likely!" wins: $\\pi = 0.7$. *"You find which one has the highest chance of getting the observed value you see."*' },
  { label: 'Not a probability curve', caption: 'The likelihood is not a probability curve over $\\pi$: its area is **$1/11$**, not 1. Each height came from a *different* coin\'s chart. **Slide what we saw**: the hill moves, and its top always sits at $y/10$.' },
  { label: 'Log keeps the top', caption: 'Taking the **log** squashes the shape (amber), but the top stays in the same place. That\'s why we can maximise the log-likelihood instead: sums are easier than products.' },
]
const step = ref(0)
const to = useTweens()
const N = 10
const y = ref(7)
watch(step, (s) => { if (s < 2) y.value = 7 })

const COINS = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]
const ks = range(N + 1)
// top row: one mini bar chart per coin
const MW = 88
const MX = (i: number) => 40 + i * 94
const MH = 96
const MTOP = 20
const mini = (i: number, k: number) => ({ x: MX(i) + k * (MW / 11), w: MW / 11 - 1.5 })
const miniY = (p: number) => MTOP + MH - (p / 0.45) * MH

const lik = (p: number) => binomPmf(y.value, N, p)
const peak = computed(() => binomPmf(y.value, N, y.value / N))
const L = computed(() => plot(720, 360, [0, 1], [0, Math.max(0.3, peak.value) * 1.12], { t: 150, b: 40 }))
const area = computed(() => integrate(lik, 0, 1))

const lift = reactive({ t: 0 })
watch(step, (s, old) => {
  if (s === 1 && old === 0) { lift.t = 0; to(lift, { t: 1, duration: 1.6, delay: 0.3 }) }
  else lift.t = s >= 1 ? 1 : 0
})
const dots = computed(() =>
  COINS.map((p, i) => {
    const m = mini(i, y.value)
    const fromX = m.x + m.w / 2
    const fromY = miniY(binomPmf(y.value, N, p))
    const e = Math.min(1, Math.max(0, lift.t * 1.4 - i * 0.06))
    return { x: fromX + (L.value.sx(p) - fromX) * e, y: fromY + (L.value.sy(binomPmf(y.value, N, p)) - fromY) * e, p }
  }),
)
// log-likelihood scaled into the same box (relative to its max)
const logScaled = (p: number) => {
  const v = Math.log(lik(p)) - Math.log(peak.value) // ≤ 0
  return peak.value * (1 + v / 12)
}
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <Slider v-if="step >= 2" v-model="y" label="heads we saw" :min="0" :max="10" :step="1" />
      <p class="scene-readout">
        saw <b>{{ y }}</b> heads out of 10 · best coin <b :style="{ color: accent }">π = {{ (y / 10).toFixed(1) }}</b>
        <template v-if="step >= 2"> · area under the likelihood <b :style="{ color: AMBER }">{{ area.toFixed(4) }}</b> (= 1/11)</template>
      </p>
    </div>
    <svg viewBox="0 0 720 360" class="block w-full select-none">
      <!-- the coins -->
      <g v-for="(p, i) in COINS" :key="p">
        <rect v-for="k in ks" :key="k" :x="mini(i, k).x" :y="miniY(binomPmf(k, N, p))" :width="mini(i, k).w" :height="MTOP + MH - miniY(binomPmf(k, N, p))"
          :fill="k === y ? INK : alpha(GREY, 0.45)" rx="1" />
        <line :x1="MX(i)" :x2="MX(i) + MW" :y1="MTOP + MH" :y2="MTOP + MH" :stroke="SOFT" />
        <text :x="MX(i) + MW / 2" :y="MTOP + MH + 16" text-anchor="middle" class="lbl">π = {{ p }}</text>
      </g>
      <!-- the likelihood -->
      <template v-if="step >= 1">
        <Axis :p="L" :ticks="[0, 0.2, 0.4, 0.6, 0.8, 1]" label="which coin (π)" />
        <path v-if="lift.t > 0.95" :d="L.area(lik, 0, 1)" :fill="alpha(accent, 0.12)" />
        <path v-if="lift.t > 0.95" :d="L.fn(lik, 0, 1)" fill="none" :stroke="accent" stroke-width="2.5" />
        <path v-if="step === 3" :d="L.fn(logScaled, 0.005, 0.995)" fill="none" :stroke="AMBER" stroke-width="2" stroke-dasharray="6 4" />
        <line :x1="L.sx(y / 10)" :x2="L.sx(y / 10)" :y1="L.sy(0)" :y2="L.pad.t" :stroke="AMBER" stroke-dasharray="3 4" />
        <text :x="L.sx(y / 10) + 6" :y="L.pad.t + 12" class="lbl" :fill="AMBER">top at {{ (y / 10).toFixed(1) }}</text>
      </template>
      <circle v-for="(d, i) in dots" v-show="step >= 1" :key="i" :cx="d.x" :cy="d.y" r="5" :fill="INK" />
      <text v-if="step === 3" :x="L.sx(0.03)" :y="L.sy(0.36)" class="lbl" :fill="AMBER">log-likelihood (squashed, same top)</text>
      <text v-if="step === 0" x="360" y="260" text-anchor="middle" class="lbl" :fill="MUTE">each coin's chance of giving exactly 7 heads is its black bar</text>
    </svg>
  </SceneFrame>
</template>

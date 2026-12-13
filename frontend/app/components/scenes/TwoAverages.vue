<script setup lang="ts">
/** F6 · The average of what *could* happen vs. what *did* happen; and arithmetic vs. geometric growth. */
import { AMBER, GREY, INK, MUTE, ROSE, SOFT, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { poissonPmf, mean, range } from '~/lib/scenes/dist'
import { rng } from '~/lib/scenes/math'
import { useTweens } from '~/lib/scenes/anim'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'What could happen', caption: 'How many emails arrive in a minute? Every possible count gets a bar, as tall as its chance. Balance the bars on a seesaw: it balances at **1**. That\'s the **theoretical** mean, $E[Y]$. It uses chances, not data.' },
  { label: 'What did happen', caption: 'Now actually watch 5 minutes. We saw a few counts, and their plain average is the **observed** mean $\\bar y$. Press **New 5 minutes**: $\\bar y$ jumps around, but $E[Y] = 1$ stays put. Formulas built from data use $\\bar y$; it is our guess for $E[Y]$.' },
  { label: 'Two kinds of growth average', caption: 'Money: \\$100 grows **+10%**, then **+50%**. It ends at **\\$165**. The plain average of 10% and 50% is 30%, but a steady +30% twice gives **\\$169**: too much. The steady rate that really lands on \\$165 is **28.5%**, the **geometric** mean $\\sqrt{1.1 \\times 1.5} - 1$.' },
]
const step = ref(0)
const to = useTweens()

const P = plot(720, 300, [-0.7, 6.7], [0, 0.44], { b: 60 })
const ks = range(7)
const probs = ks.map((k) => poissonPmf(k, 1))

let seed = 3
function sample() {
  const r = rng(seed++)
  return Array.from({ length: 5 }, () => {
    // Poisson(1) by inversion
    let u = r()
    let k = 0
    let p = Math.exp(-1)
    while (u > p) { u -= p; k++; p = (p * 1) / k }
    return k
  })
}
const seen = ref<number[]>([2, 1, 0, 3, 1])
const ybar = computed(() => mean(seen.value))
function again() { seen.value = sample() }

// growth race
const G = plot(720, 300, [0, 2], [95, 175], { b: 44, l: 56 })
const g = reactive({ t: 0 })
watch(step, (s) => {
  g.t = 0
  if (s === 2) to(g, { t: 2, duration: 2.4, delay: 0.3, ease: 'none' })
})
const actual = (t: number) => (t <= 1 ? 100 * (1 + 0.1 * t) : 110 * (1 + 0.5 * (t - 1)))
const arith = (t: number) => 100 * 1.3 ** t
const geo = (t: number) => 100 * Math.sqrt(1.65) ** t
const GEO = (Math.sqrt(1.65) - 1) * 100
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <button v-if="step === 1" class="kit-btn" @click="again">New 5 minutes</button>
      <p class="scene-readout">
        <template v-if="step === 0">theoretical mean <b :style="{ color: AMBER }">E[Y] = 1</b></template>
        <template v-else-if="step === 1">saw <b>{{ seen.join(', ') }}</b> → observed mean <b :style="{ color: accent }">ȳ = {{ ybar.toFixed(1) }}</b> · E[Y] still <b :style="{ color: AMBER }">1</b></template>
        <template v-else>real path <b>${{ actual(g.t).toFixed(0) }}</b> · steady 30% <b :style="{ color: ROSE }">${{ arith(g.t).toFixed(0) }}</b> · steady {{ GEO.toFixed(1) }}% <b :style="{ color: accent }">${{ geo(g.t).toFixed(0) }}</b></template>
      </p>
    </div>
    <svg :viewBox="`0 0 ${P.W} ${P.H}`" class="block w-full select-none">
      <template v-if="step < 2">
        <Axis :p="P" :ticks="ks" label="emails in one minute" />
        <rect v-for="k in ks" :key="k" :x="P.sx(k) - 22" :y="P.sy(probs[k]!)" width="44" :height="P.sy(0) - P.sy(probs[k]!)" rx="3"
          :fill="step === 0 ? alpha(GREY, 0.55) : alpha(GREY, 0.2)" />
        <text v-for="k in (step === 0 ? ks.slice(0, 5) : [])" :key="`p${k}`" :x="P.sx(k)" :y="P.sy(probs[k]!) - 6" text-anchor="middle" class="lbl">{{ probs[k]!.toFixed(2) }}</text>
        <path :d="`M${P.sx(1) - 11},${P.sy(0) + 38} L${P.sx(1) + 11},${P.sy(0) + 38} L${P.sx(1)},${P.sy(0) + 24} Z`" :fill="AMBER" />
        <template v-if="step === 1">
          <g v-for="(v, i) in seen" :key="`s${i}`">
            <circle :cx="P.sx(v)" :cy="P.sy(0) - 12 - seen.slice(0, i).filter((u) => u === v).length * 22" r="9" :fill="INK" />
          </g>
          <line :x1="P.sx(ybar)" :x2="P.sx(ybar)" :y1="P.sy(0)" :y2="P.pad.t + 10" :stroke="accent" stroke-width="2.5" />
          <text :x="P.sx(ybar) + 6" :y="P.pad.t + 22" class="val" :fill="accent">ȳ = {{ ybar.toFixed(1) }}</text>
        </template>
      </template>
      <template v-else>
        <Axis :p="G" :at="95" :ticks="[[0, 'start'], [1, 'year 1'], [2, 'year 2']]" y :y-ticks="[[100, '$100'], [130, '$130'], [165, '$165']]" />
        <line :x1="G.sx(0)" :x2="G.sx(2)" :y1="G.sy(165)" :y2="G.sy(165)" :stroke="SOFT" stroke-dasharray="3 4" />
        <path :d="G.fn(arith, 0, g.t, 80)" fill="none" :stroke="ROSE" stroke-width="2" stroke-dasharray="6 4" />
        <path :d="G.fn(geo, 0, g.t, 80)" fill="none" :stroke="accent" stroke-width="2.5" />
        <path :d="G.fn(actual, 0, g.t, 80)" fill="none" :stroke="INK" stroke-width="2.5" />
        <template v-if="g.t > 1.98">
          <text :x="G.sx(2) - 4" :y="G.sy(169) - 8" text-anchor="end" class="val" :fill="ROSE">$169 (+30% twice)</text>
          <text :x="G.sx(1.62) + 10" :y="G.sy(actual(1.62)) + 22" class="val" :fill="INK">real: $165, same as +{{ GEO.toFixed(1) }}% twice</text>
        </template>
        <text :x="G.sx(1) + 6" :y="G.sy(110) + 16" class="lbl" :fill="MUTE">+10%, then +50%</text>
      </template>
    </svg>
  </SceneFrame>
</template>


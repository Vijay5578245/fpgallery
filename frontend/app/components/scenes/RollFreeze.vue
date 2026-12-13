<script setup lang="ts">
/** F1 · A "maybe" (capital Y) flickers until you roll; then it freezes into a number (small y). */
import { AMBER, GREY, INK, MUTE, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { normalPdf, randn, mean } from '~/lib/scenes/dist'
import { rng } from '~/lib/scenes/math'
import { useTicker } from '~/lib/scenes/anim'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'A maybe', caption: 'Before you measure the next thing, its number is a **maybe**. It could land anywhere under the curve, so it keeps flickering. We call a maybe **capital** $Y$.' },
  { label: 'Roll', caption: 'Press **Roll**. Now it happened: one number, frozen, in black. A frozen number gets a **small** letter: $y$. Roll again and you get a different $y$, but $Y$, the maybe, never changes.' },
  { label: 'Averages are maybes too', caption: 'Take 5 maybes and average them. Before the data come in, that average $\\bar Y$ is a maybe too, and it flickers (a bit less, because averaging calms things down). Roll, and it freezes into $\\bar y$.' },
  { label: 'So is the line', caption: 'Same with a fitted line. Before the data, the best line is a maybe: it wobbles, so its slope $\\hat\\beta$ is random. Roll, and you get one line with plain numbers. *"I know Y varies, and so the best line will also varies."*' },
]
const step = ref(0)

const MU = 6
const SD = 1.2
const P = plot(720, 300, [1.5, 10.5], [0, 0.42], { b: 44 })
const L = plot(720, 300, [-0.3, 4.3], [0, 12], { b: 44 }) // line view

const rand = rng(11)
const frozen = ref<number[] | null>(null)
const live = ref<number[]>([MU, MU, MU, MU, MU])
const xs = [0.5, 1.5, 2, 3, 3.5]
const lineY = (x: number) => 3 + 1.5 * x
const draw = () => (step.value === 3 ? xs.map((x) => lineY(x) + randn(rand) * 1.4) : Array.from({ length: 5 }, () => MU + randn(rand) * SD))

let acc = 0
useTicker((dt) => {
  if (frozen.value) return
  acc += dt
  if (acc < 0.11) return
  acc = 0
  live.value = draw()
})
watch(step, () => { frozen.value = null; live.value = draw() })
function roll() { frozen.value = draw() }

const vals = computed(() => frozen.value ?? live.value)
const avg = computed(() => mean(vals.value))
const fitLine = computed(() => {
  const y = vals.value
  const xb = mean(xs)
  const yb = mean(y)
  const b1 = xs.reduce((s, x, i) => s + (x - xb) * (y[i]! - yb), 0) / xs.reduce((s, x) => s + (x - xb) ** 2, 0)
  return { b0: yb - b1 * xb, b1 }
})
const isFrozen = computed(() => !!frozen.value)
const curve = P.fn((x) => normalPdf(x, MU, SD))
const curveAvg = P.fn((x) => normalPdf(x, MU, SD / Math.sqrt(5)))
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <button v-if="step > 0" class="kit-btn" @click="frozen ? (frozen = null) : roll()">{{ frozen ? 'Unfreeze' : 'Roll' }}</button>
      <p class="scene-readout">
        <template v-if="step === 0">still a maybe: <b>Y</b></template>
        <template v-else-if="step === 1">{{ isFrozen ? 'frozen: ' : 'flickering: ' }}<b>{{ isFrozen ? 'y' : 'Y' }}{{ isFrozen ? ` = ${vals[0]!.toFixed(1)}` : '' }}</b></template>
        <template v-else-if="step === 2">{{ isFrozen ? 'frozen average: ' : 'average of 5 maybes: ' }}<b>{{ isFrozen ? `ȳ = ${avg.toFixed(2)}` : 'Ȳ' }}</b></template>
        <template v-else>{{ isFrozen ? 'one line, plain numbers: ' : 'the best line is a maybe: ' }}<b>{{ isFrozen ? `slope = ${fitLine.b1.toFixed(2)}` : 'β̂' }}</b></template>
      </p>
    </div>
    <svg :viewBox="`0 0 ${P.W} ${P.H}`" class="block w-full select-none">
      <template v-if="step < 3">
        <path :d="P.area((x) => normalPdf(x, MU, SD), 1.5, 10.5)" :fill="alpha(GREY, 0.14)" />
        <path :d="curve" fill="none" :stroke="GREY" stroke-width="1.6" />
        <path v-if="step === 2" :d="curveAvg" fill="none" :stroke="accent" stroke-width="2" stroke-dasharray="5 4" />
        <Axis :p="P" :ticks="[2, 4, 6, 8, 10]" label="what we might see" />
        <!-- the maybes / the frozen values -->
        <g v-if="step === 0 || step === 1">
          <circle :cx="P.sx(vals[0]!)" :cy="P.sy(0) - 12" r="9" :fill="isFrozen ? INK : GREY" :opacity="isFrozen ? 1 : 0.75" />
          <text :x="P.sx(vals[0]!)" :y="P.sy(0) - 32" text-anchor="middle" class="big" :fill="isFrozen ? INK : MUTE" font-style="italic">{{ isFrozen ? 'y' : 'Y' }}</text>
        </g>
        <g v-else>
          <circle v-for="(v, i) in vals" :key="i" :cx="P.sx(v)" :cy="P.sy(0) - 10 - i * 14" r="6" :fill="isFrozen ? INK : GREY" />
          <line :x1="P.sx(avg)" :x2="P.sx(avg)" :y1="P.sy(0)" :y2="P.sy(0) - 96" :stroke="accent" stroke-width="2.5" />
          <text :x="P.sx(avg)" :y="P.sy(0) - 104" text-anchor="middle" class="big" :fill="accent" font-style="italic">{{ isFrozen ? 'ȳ' : 'Ȳ' }}</text>
        </g>
        <text v-if="step === 2" :x="P.sx(MU + 0.9)" :y="P.sy(0.36)" class="lbl" :fill="accent">where averages land (narrower)</text>
      </template>
      <template v-else>
        <line :x1="L.sx(-0.2)" :x2="L.sx(4.2)" :y1="L.sy(lineY(-0.2))" :y2="L.sy(lineY(4.2))" :stroke="AMBER" stroke-width="1.5" stroke-dasharray="6 5" />
        <text :x="L.sx(-0.2)" :y="L.sy(lineY(-0.2)) + 22" class="lbl" :fill="AMBER">true line (we never see it)</text>
        <line :x1="L.sx(-0.2)" :x2="L.sx(4.2)" :y1="L.sy(fitLine.b0 + fitLine.b1 * -0.2)" :y2="L.sy(fitLine.b0 + fitLine.b1 * 4.2)" :stroke="isFrozen ? accent : GREY" stroke-width="2.5" />
        <circle v-for="(v, i) in vals" :key="i" :cx="L.sx(xs[i]!)" :cy="L.sy(v)" r="6" :fill="isFrozen ? INK : GREY" />
        <Axis :p="L" :ticks="[0, 1, 2, 3, 4]" label="x" />
      </template>
    </svg>
  </SceneFrame>
</template>


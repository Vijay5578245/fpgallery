<script setup lang="ts">
/** I4 · One bag of 74 → one average. Many bags → many averages, and those make the bell. Plus dice averages. */
import { AMBER, GREY, INK, MUTE, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { gammaPdf, mean, normalPdf } from '~/lib/scenes/dist'
import { rng } from '~/lib/scenes/math'
import { useTweens } from '~/lib/scenes/anim'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'
import Chips from './kit/Chips.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'One bag', caption: 'Everyone\'s score (grey curve) is lopsided: most near 60, a long tail of high scores. Grab a **bag of 74 people** and squash it into **one number**, its average. Press **Draw a bag**: 74 dots fly together into one dot, and it drops into the pile below.' },
  { label: 'Many bags', caption: 'Draw lots of bags. Each one gives **one** average. Those averages pile up into a **bell** (accent curve), even though the scores themselves are lopsided. *"Does it mean a bunch of groups of 74?"* Yes: the bell is about the **averages**, not the raw data.' },
  { label: 'Dice', caption: 'Same thing with dice. **One** die: flat, every face equal. Average of **2**: a triangle. Average of **30**: a bell. Pick each one. Averaging more things smooths the shape into a bell and squeezes it in.' },
  { label: 'Squeezing isn\'t enough', caption: 'Careful: **standardizing** (subtract the mean, divide by the spread) only **slides and squeezes**. A lopsided shape stays lopsided; it\'s the *averaging* that makes the bell, not the rescaling.' },
]
const step = ref(0)
const to = useTweens()

// population: 50 + Gamma(2, scale 10) → mean 70, sd ≈ 14.1
const popPdf = (x: number) => gammaPdf(x - 50, 2, 0.1)
const BAG = 74
const SE = Math.sqrt(200) / Math.sqrt(BAG)
let rand = rng(74)
const drawOne = () => 50 + 10 * (-Math.log(Math.max(rand(), 1e-12)) - Math.log(Math.max(rand(), 1e-12)))
const TOP = plot(720, 340, [45, 140], [0, 0.04], { t: 14, b: 210 })
const BOT = plot(720, 340, [64, 76], [0, 1], { t: 170, b: 40 })

const bag = ref<{ v: number; j: number }[]>([])
const fly = reactive({ t: 0 })
const means = ref<number[]>([])
const bagMean = computed(() => mean(bag.value.map((d) => d.v)))
function drawBag() {
  bag.value = Array.from({ length: BAG }, () => ({ v: drawOne(), j: rand() }))
  fly.t = 0
  to(fly, { t: 1, duration: 1.1, ease: 'power2.inOut', onComplete: () => { means.value = [...means.value, bagMean.value] } })
}
function drawMany(k: number) {
  const add: number[] = []
  for (let i = 0; i < k; i++) add.push(mean(Array.from({ length: BAG }, drawOne)))
  means.value = [...means.value, ...add]
}
watch(step, (s) => {
  if (s === 0) { means.value = []; bag.value = []; rand = rng(74) }
  if (s === 1 && means.value.length < 50) drawMany(300)
})
const BW = 0.4
const bins = computed(() => {
  const counts: Record<number, number> = {}
  for (const m of means.value) {
    const b = Math.floor(m / BW)
    counts[b] = (counts[b] ?? 0) + 1
  }
  return counts
})
const binMax = computed(() => Math.max(1, ...Object.values(bins.value)))
// normal curve scaled to histogram counts
const normalCount = (x: number) => normalPdf(x, 70, SE) * means.value.length * BW
const histTop = computed(() => Math.max(binMax.value, normalCount(70)) * 1.1)

// dice
const nd = ref<number | string>(1)
const dice = computed(() => {
  const n = Number(nd.value)
  let dist = [1]
  for (let i = 0; i < n; i++) {
    const next = Array(dist.length + 6).fill(0)
    dist.forEach((p, s) => { for (let f = 1; f <= 6; f++) next[s + f] += p / 6 })
    dist = next
  }
  return dist.map((p, s) => ({ m: s / n, p })).filter((d) => d.p > 0)
})
const DP = plot(720, 300, [0.5, 6.5], [0, 1], { b: 44 })
const diceTop = computed(() => Math.max(...dice.value.map((d) => d.p)) * 1.15)
const barW = computed(() => Math.max(1.5, (DP.sx(1 / Number(nd.value)) - DP.sx(0)) * 0.8))

// skew stays
const SK = plot(720, 300, [-2.2, 5], [0, 0.6], { b: 60 })
const zPdf = (z: number) => popPdf(70 + z * Math.sqrt(200)) * Math.sqrt(200)
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <template v-if="step < 2">
        <button class="kit-btn" @click="drawBag">Draw a bag</button>
        <button v-if="step === 1" class="kit-btn ghost" @click="drawMany(200)">Draw 200 bags</button>
        <p class="scene-readout">bags drawn <b>{{ means.length }}</b><template v-if="bag.length"> · last average <b :style="{ color: accent }">{{ bagMean.toFixed(1) }}</b></template></p>
      </template>
      <Chips v-else-if="step === 2" v-model="nd" :options="[{ label: '1 die', value: 1 }, { label: 'average of 2', value: 2 }, { label: 'average of 30', value: 30 }]" />
    </div>
    <svg viewBox="0 0 720 340" class="block w-full select-none">
      <template v-if="step < 2">
        <path :d="TOP.area(popPdf, 50, 140)" :fill="alpha(GREY, 0.15)" />
        <path :d="TOP.fn(popPdf, 50, 140)" fill="none" :stroke="GREY" stroke-width="1.6" />
        <Axis :p="TOP" :ticks="[50, 70, 90, 110, 130]" />
        <text :x="TOP.sx(100)" :y="TOP.sy(0.03)" class="lbl">everyone's scores (lopsided)</text>
        <circle v-for="(d, i) in bag" :key="i"
          :cx="TOP.sx(d.v + (bagMean - d.v) * fly.t)" :cy="TOP.sy(0) - 10 - d.j * 60 * (1 - fly.t)"
          r="3" :fill="INK" :opacity="fly.t < 1 ? 0.75 : 0" />
        <!-- averages pile -->
        <Axis :p="BOT" :ticks="[64, 66, 68, 70, 72, 74, 76]" label="the average of one bag of 74" />
        <rect v-for="(c, b) in bins" :key="b" :x="BOT.sx(Number(b) * BW) + 1" :y="BOT.sy(0) - (c / histTop) * (BOT.sy(0) - BOT.pad.t)"
          :width="BOT.sx(BW) - BOT.sx(0) - 2" :height="(c / histTop) * (BOT.sy(0) - BOT.pad.t)" :fill="alpha(INK, 0.75)" rx="1" />
        <path v-if="step === 1" :d="BOT.fn((x) => normalCount(x) / histTop)" fill="none" :stroke="accent" stroke-width="2.5" />
        <line :x1="BOT.sx(70)" :x2="BOT.sx(70)" :y1="BOT.sy(0)" :y2="BOT.pad.t" :stroke="AMBER" stroke-dasharray="3 4" />
        <text :x="BOT.sx(70) + 6" :y="BOT.pad.t + 12" class="lbl" :fill="AMBER">true mean 70</text>
      </template>
      <template v-else-if="step === 2">
        <Axis :p="DP" :ticks="[1, 2, 3, 4, 5, 6]" label="average of the dice" />
        <rect v-for="(d, i) in dice" :key="i" :x="DP.sx(d.m) - barW / 2" :y="DP.sy(d.p / diceTop)" :width="barW" :height="DP.sy(0) - DP.sy(d.p / diceTop)" :fill="accent" rx="1" />
      </template>
      <template v-else>
        <path :d="SK.fn(zPdf, -1.4, 5)" fill="none" :stroke="GREY" stroke-width="2.5" />
        <path :d="SK.fn((z) => normalPdf(z), -2.2, 5)" fill="none" :stroke="accent" stroke-width="1.6" stroke-dasharray="5 4" />
        <Axis :p="SK" :ticks="[[-2, '−2'], [0, '0'], [2, '2'], [4, '4']]" label="z-score" />
        <text v-for="([z, v]) in [[-1.4, 50], [0, 70], [1.4, 90], [2.8, 110], [4.2, 130]]" :key="z" :x="SK.sx(z)" :y="SK.H - 22" text-anchor="middle" font-size="11" :fill="MUTE">{{ v }}</text>
        <text :x="SK.sx(1.6)" :y="SK.sy(0.42)" class="lbl" :fill="MUTE">scores after standardizing: still lopsided</text>
        <text :x="SK.sx(-2.1)" :y="SK.sy(0.5)" class="lbl" :fill="accent">a real bell, for comparison</text>
      </template>
    </svg>
  </SceneFrame>
</template>

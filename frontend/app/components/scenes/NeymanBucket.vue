<script setup lang="ts">
/** I14 · Sort outcomes by how much better H_a explains them, drop them into the rejection bucket until the α budget is full. */
import { AMBER, GREY, INK, MUTE, ROSE, SOFT, alpha } from '~/lib/scenes/palette'
import { range } from '~/lib/scenes/dist'
import { binomPmf } from '~/lib/scenes/math'
import { useTweens } from '~/lib/scenes/anim'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'Score every outcome', caption: '10 flips. $H_0$: the coin is fair ($0.5$). $H_a$: it favours heads ($0.7$). Each possible number of heads gets a bar: its chance under $H_0$. Above it, a **score**: how many times better $H_a$ explains that outcome, $\\frac{L_a}{L_0}$. More heads, higher score.' },
  { label: 'Fill the bucket', caption: 'We may wrongly reject $H_0$ only 5% of the time: that\'s our **budget**. Take the outcome with the **best score** and drop it in the rejection bucket, then the next best… Stop before the budget overflows. 10 and 9 heads fit (1.1%). Adding 8 would cost 4.4% more: over budget.' },
  { label: 'Now the score disappears', caption: 'Look at what we built: "reject when heads $\\ge 9$". The scores only told us **which side** to fill from. *"Once we have the formula and find s, c doesn\'t matter anymore."* From here we just need $H_0$\'s distribution of the count to place the cutoff. Its power: $P_{a}(X \\ge 9) = 0.15$.' },
]
const step = ref(0)
const to = useTweens()
const N = 10
const xs = range(N + 1)
const p0 = xs.map((x) => binomPmf(x, N, 0.5))
const pa = xs.map((x) => binomPmf(x, N, 0.7))
const score = xs.map((x) => pa[x]! / p0[x]!)
const order = [...xs].sort((a, b) => score[b]! - score[a]!)
const inBucket = computed(() => {
  const chosen: number[] = []
  let used = 0
  for (const x of order) {
    if (used + p0[x]! > 0.05) break
    used += p0[x]!
    chosen.push(x)
  }
  return chosen
})
const used = computed(() => inBucket.value.reduce((s, x) => s + p0[x]!, 0))
const powerV = computed(() => inBucket.value.reduce((s, x) => s + pa[x]!, 0))
const fill = reactive({ t: 0 })
watch(step, (s, old) => {
  if (s === 1 && old === 0) { fill.t = 0; to(fill, { t: 1, duration: 2.2, delay: 0.4, ease: 'none' }) }
  else fill.t = s >= 1 ? 1 : 0
})
// layout
const BX = (x: number) => 40 + x * 46
const BASE = 280
const H = 900 // px per unit probability
const BUCKET = { x: 580, y: 120, w: 110, h: 160 }
const dropped = (x: number) => {
  const i = inBucket.value.indexOf(x)
  if (i < 0) return 0
  return Math.min(1, Math.max(0, fill.t * inBucket.value.length - i))
}
const fmtScore = (v: number) => (v >= 10 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v.toFixed(2))
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <p class="scene-readout">budget used <b :style="{ color: ROSE }">{{ (used * fill.t * 100).toFixed(1) }}%</b> of 5%<template v-if="step === 2"> · rule: heads ≥ <b>{{ Math.min(...inBucket) }}</b> · power <b :style="{ color: accent }">{{ powerV.toFixed(2) }}</b></template></p>
    </div>
    <svg viewBox="0 0 720 332" class="block w-full select-none">
      <line x1="30" :x2="BX(10) + 30" :y1="BASE" :y2="BASE" :stroke="SOFT" />
      <g v-for="x in xs" :key="x">
        <!-- the bar, flying to the bucket when chosen -->
        <rect
          :x="BX(x) + (BUCKET.x + 20 + inBucket.indexOf(x) * 36 - BX(x)) * dropped(x)"
          :y="BASE - p0[x]! * H + (BUCKET.y + BUCKET.h - 6 - (BASE)) * dropped(x)"
          width="30" :height="Math.max(2, p0[x]! * H)" rx="3"
          :fill="inBucket.includes(x) && fill.t > 0 ? ROSE : alpha(GREY, 0.55)" />
        <text :x="BX(x) + 15" :y="BASE + 16" text-anchor="middle" font-size="12" :fill="MUTE">{{ x }}</text>
        <text :x="BX(x) + 15" :y="BASE - p0[x]! * H - 8" text-anchor="middle" font-size="11" :fill="score[x]! > 1 ? accent : MUTE" font-weight="600">×{{ fmtScore(score[x]!) }}</text>
      </g>
      <text x="30" y="324" class="lbl">heads in 10 flips (bar = chance under H₀; × = how much better Hₐ explains it)</text>
      <!-- bucket -->
      <path :d="`M${BUCKET.x},${BUCKET.y} L${BUCKET.x + 8},${BUCKET.y + BUCKET.h} L${BUCKET.x + BUCKET.w - 8},${BUCKET.y + BUCKET.h} L${BUCKET.x + BUCKET.w},${BUCKET.y}`" fill="none" :stroke="INK" stroke-width="2" />
      <text :x="BUCKET.x + BUCKET.w / 2" :y="BUCKET.y - 12" text-anchor="middle" class="val" :fill="ROSE">reject bucket (5%)</text>
      <text v-if="step >= 1 && fill.t > 0.99" :x="BUCKET.x + BUCKET.w / 2" :y="BUCKET.y + 30" text-anchor="middle" class="lbl" :fill="MUTE">8 heads won't fit</text>
      <text v-if="step === 2" x="360" y="40" text-anchor="middle" class="big" :fill="AMBER">reject H₀ when heads ≥ 9</text>
    </svg>
  </SceneFrame>
</template>

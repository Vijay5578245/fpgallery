<script setup lang="ts">
/** I8 · Dividing by a wobbly S gives fat tails (t). And degrees of freedom: the last gap is forced. */
import { AMBER, GREY, INK, MUTE, ROSE, SOFT, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { mean, normalPdf, randn, range, tPdf } from '~/lib/scenes/dist'
import { rng } from '~/lib/scenes/math'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'
import Slider from './kit/Slider.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'A wobbly ruler', caption: 'To standardize an average we divide by its spread. If we knew the true $\\sigma$, we\'d get a Normal bell (grey dashed). But we use $S$ from the sample, and with only **4** data points $S$ **wobbles**. Sometimes it comes out tiny, and dividing by something tiny throws $T$ far out. Press **Draw 500 samples**: the pile has **fatter tails** than the bell.' },
  { label: 'More data, steadier', caption: 'That fat-tailed shape is the **t distribution**. **Slide the degrees of freedom up**: with more data $S$ wobbles less, and the t curve (accent) slims down into the Normal.' },
  { label: 'Degrees of freedom', caption: 'Why "$n-1$"? Gaps from the average **must add up to 0**. Move the first three gaps however you like; the fourth is **forced** (rose) to balance them. Only $n - 1 = 3$ of them are free. That\'s the degrees of freedom.' },
]
const step = ref(0)
const N = 4
let seed = 4
const ts = ref<number[]>([])
function draw(k = 500) {
  const r = rng(seed++ * 104729)
  const add = range(k).map(() => {
    const xs = range(N).map(() => randn(r))
    const m = mean(xs)
    const s = Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (N - 1))
    return m / (s / Math.sqrt(N))
  })
  ts.value = [...ts.value, ...add]
}
watch(step, (s) => { if (s === 0) ts.value = [] })
const BW = 0.4
const bins = computed(() => {
  const c: Record<number, number> = {}
  for (const t of ts.value) if (Math.abs(t) < 6) { const b = Math.floor(t / BW); c[b] = (c[b] ?? 0) + 1 }
  return c
})
const far = computed(() => ts.value.filter((t) => Math.abs(t) > 3).length)
const P = plot(720, 320, [-6, 6], [0, 0.45], { b: 44 })
const scale = computed(() => ts.value.length * BW)

const df = ref(3)

const g = reactive([1.2, -0.6, 0.9])
const forced = computed(() => -(g[0]! + g[1]! + g[2]!))
const G = plot(720, 320, [-1, 3.5], [-3.6, 3.6], { b: 30 })
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <template v-if="step === 0">
        <button class="kit-btn" @click="draw(500)">Draw 500 samples</button>
        <p class="scene-readout">T values <b>{{ ts.length }}</b> · beyond ±3: <b :style="{ color: ROSE }">{{ ts.length ? ((far / ts.length) * 100).toFixed(1) : '0' }}%</b> (a Normal: 0.3%)</p>
      </template>
      <template v-else-if="step === 1">
        <Slider v-model="df" label="degrees of freedom" :min="1" :max="60" :step="1" />
      </template>
      <template v-else>
        <Slider v-model="g[0]" label="gap 1" :min="-2" :max="2" :step="0.01" :fmt="(v) => v.toFixed(2)" />
        <Slider v-model="g[1]" label="gap 2" :min="-2" :max="2" :step="0.01" :fmt="(v) => v.toFixed(2)" />
        <Slider v-model="g[2]" label="gap 3" :min="-2" :max="2" :step="0.01" :fmt="(v) => v.toFixed(2)" />
      </template>
    </div>
    <svg viewBox="0 0 720 320" class="block w-full select-none">
      <template v-if="step < 2">
        <Axis :p="P" :ticks="[-6, -4, -2, 0, 2, 4, 6]" label="T" />
        <template v-if="step === 0">
          <rect v-for="(c, b) in bins" :key="b" :x="P.sx(Number(b) * BW) + 1" :y="P.sy(c / scale)" :width="P.sx(BW) - P.sx(0) - 2" :height="P.sy(0) - P.sy(c / scale)" :fill="alpha(INK, 0.7)" rx="1" />
          <path v-if="ts.length" :d="P.fn((x) => tPdf(x, N - 1))" fill="none" :stroke="accent" stroke-width="2.2" />
        </template>
        <path v-else :d="P.area((x) => tPdf(x, df), -6, 6)" :fill="alpha(accent, 0.12)" />
        <path v-if="step === 1" :d="P.fn((x) => tPdf(x, df))" fill="none" :stroke="accent" stroke-width="2.5" />
        <path :d="P.fn((x) => normalPdf(x))" fill="none" :stroke="GREY" stroke-width="1.8" stroke-dasharray="5 4" />
        <text :x="P.sx(2.2)" :y="P.sy(0.34)" class="lbl" :fill="MUTE">grey: Normal (if we knew σ)</text>
        <text v-if="step === 1 || ts.length" :x="P.sx(2.2)" :y="P.sy(0.3)" class="lbl" :fill="accent">t with {{ step === 1 ? df : N - 1 }} degrees of freedom</text>
      </template>
      <template v-else>
        <line :x1="G.pad.l" :x2="G.W - G.pad.r" :y1="G.sy(0)" :y2="G.sy(0)" :stroke="SOFT" stroke-width="1.5" />
        <text :x="G.pad.l" :y="G.sy(0) - 8" class="lbl">the average</text>
        <g v-for="i in 4" :key="i">
          <rect :x="G.sx(i - 1) - 34" :y="Math.min(G.sy(0), G.sy(i < 4 ? g[i - 1]! : forced))" width="68"
            :height="Math.abs(G.sy(i < 4 ? g[i - 1]! : forced) - G.sy(0))" rx="6"
            :fill="i < 4 ? alpha(INK, 0.7) : ROSE" />
          <text :x="G.sx(i - 1)" :y="G.H - 8" text-anchor="middle" class="lbl" :fill="i < 4 ? MUTE : ROSE">{{ i < 4 ? `gap ${i} (free)` : 'gap 4 (forced)' }}</text>
        </g>
        <text :x="G.sx(3)" :y="G.sy(Math.max(0, forced)) - 8" text-anchor="middle" class="val" :fill="ROSE">{{ forced.toFixed(2) }}</text>
        <text :x="G.W - 20" :y="30" text-anchor="end" class="val" :fill="AMBER">sum = 0, always</text>
      </template>
    </svg>
  </SceneFrame>
</template>

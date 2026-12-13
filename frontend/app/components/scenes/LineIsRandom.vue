<script setup lang="ts">
/** R2 · Pin the x's; the Y's bounce, the fitted line wobbles; freeze one data set and the coefficients become plain numbers. */
import { AMBER, GREY, INK, MUTE, SOFT, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { randn, mean } from '~/lib/scenes/dist'
import { rng } from '~/lib/scenes/math'
import { useTweens } from '~/lib/scenes/anim'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'One study', caption: 'The $x$\'s are **pinned** (we chose them). Each $Y$ is the true line (amber, which we never see) **plus a random wobble**. We fit a line to the dots (accent).' },
  { label: 'Run it again', caption: 'Press **New study**: same $x$\'s, new wobbles. The dots jump, so **the fitted line jumps too**. Keep pressing: the old lines stay in grey. The slope $\\hat\\beta_1$ is a **random variable**: it has its own pile (right), centred on the true slope.' },
  { label: 'Freeze one', caption: 'Now we actually collect our one data set. The wobbling stops, and $\\hat\\beta_1$ (a random variable) **becomes one plain number** $b_1$. The pile on the right is still there: it\'s what tells us how far $b_1$ might be from the truth.' },
]
const step = ref(0)
const XS = [1, 2, 3, 4, 5, 6, 7, 8, 9]
const TRUE = { b0: 1.5, b1: 0.6 }
const SD = 1.2
const r = rng(22)
const ys = reactive(XS.map((x) => TRUE.b0 + TRUE.b1 * x + randn(r) * SD))
const fit = (y: number[]) => {
  const xb = mean(XS)
  const yb = mean(y)
  const b1 = XS.reduce((s, x, i) => s + (x - xb) * (y[i]! - yb), 0) / XS.reduce((s, x) => s + (x - xb) ** 2, 0)
  return { b0: yb - b1 * xb, b1 }
}
const now = computed(() => fit(ys))
const past = ref<{ b0: number; b1: number }[]>([])
const to = useTweens()
function newStudy() {
  past.value = [...past.value, fit([...ys])].slice(-200)
  const next = XS.map((x) => TRUE.b0 + TRUE.b1 * x + randn(r) * SD)
  to(ys, { ...Object.fromEntries(next.map((v, i) => [i, v])), duration: 0.45, ease: 'power2.out' })
}
function many() { for (let k = 0; k < 40; k++) past.value.push(fit(XS.map((x) => TRUE.b0 + TRUE.b1 * x + randn(r) * SD))); newStudy() }
watch(step, (s) => { if (s === 0) past.value = [] })

const P = plot(720, 360, [0, 10], [-1, 9], { l: 40, r: 230, b: 40 })
// slope pile on the right
const H = plot(720, 360, [0.2, 1.0], [0, 1], { l: 530, r: 20, b: 40 })
const BW = 0.05
const bins = computed(() => {
  const m = new Map<number, number>()
  past.value.forEach((p) => { const k = Math.round(p.b1 / BW); m.set(k, (m.get(k) ?? 0) + 1) })
  return [...m.entries()].map(([k, c]) => ({ x: k * BW, c }))
})
const maxC = computed(() => Math.max(6, ...bins.value.map((b) => b.c)))
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <template v-if="step === 1">
        <button class="kit-btn" @click="newStudy">New study</button>
        <button class="kit-btn ghost" @click="many">Run 40 more</button>
      </template>
      <p class="scene-readout">
        <template v-if="step < 2">studies run {{ past.length + 1 }} · this slope <b :style="{ color: accent }">β̂₁ = {{ now.b1.toFixed(2) }}</b> · true slope <b :style="{ color: AMBER }">{{ TRUE.b1 }}</b></template>
        <template v-else>our data: <b :style="{ color: accent }">b₀ = {{ now.b0.toFixed(2) }}</b>, <b :style="{ color: accent }">b₁ = {{ now.b1.toFixed(2) }}</b> (just numbers now)</template>
      </p>
    </div>
    <svg viewBox="0 0 720 360" class="block w-full select-none">
      <Axis :p="P" :ticks="[0, 2, 4, 6, 8, 10]" label="x (pinned)" y :y-ticks="[0, 2, 4, 6, 8]" />
      <line v-for="(p, i) in past" :key="`p${i}`" :x1="P.sx(0)" :x2="P.sx(10)" :y1="P.sy(p.b0)" :y2="P.sy(p.b0 + p.b1 * 10)" :stroke="GREY" :stroke-opacity="step === 2 ? 0.06 : 0.22" />
      <line :x1="P.sx(0)" :x2="P.sx(10)" :y1="P.sy(TRUE.b0)" :y2="P.sy(TRUE.b0 + TRUE.b1 * 10)" :stroke="AMBER" stroke-width="2" stroke-dasharray="6 4" />
      <line :x1="P.sx(0)" :x2="P.sx(10)" :y1="P.sy(now.b0)" :y2="P.sy(now.b0 + now.b1 * 10)" :stroke="accent" stroke-width="2.5" />
      <line v-for="(x, i) in XS" :key="`g${i}`" :x1="P.sx(x)" :x2="P.sx(x)" :y1="P.sy(-1)" :y2="P.pad.t" :stroke="SOFT" stroke-opacity="0.5" />
      <circle v-for="(x, i) in XS" :key="i" :cx="P.sx(x)" :cy="P.sy(ys[i]!)" r="5" :fill="INK" />
      <text :x="P.sx(10) - 4" :y="P.sy(TRUE.b0 + TRUE.b1 * 10) + 18" text-anchor="end" class="lbl" :fill="AMBER">true line (hidden)</text>
      <!-- slope pile -->
      <Axis :p="H" :ticks="[0.2, 0.4, 0.6, 0.8, 1]" label="slope β̂₁" />
      <rect v-for="b in bins" :key="b.x" :x="H.sx(b.x - BW / 2) + 1" :y="H.sy(b.c / maxC)" :width="H.sx(BW) - H.sx(0) - 2" :height="H.sy(0) - H.sy(b.c / maxC)" :fill="alpha(GREY, 0.7)" />
      <line :x1="H.sx(TRUE.b1)" :x2="H.sx(TRUE.b1)" :y1="H.sy(0)" :y2="H.pad.t" :stroke="AMBER" stroke-dasharray="3 4" />
      <line :x1="H.sx(now.b1)" :x2="H.sx(now.b1)" :y1="H.sy(0)" :y2="H.sy(0.92)" :stroke="accent" stroke-width="3" />
      <text :x="H.sx(0.6)" :y="H.pad.t - 6" text-anchor="middle" class="lbl" :fill="MUTE">pile of slopes</text>
    </svg>
  </SceneFrame>
</template>

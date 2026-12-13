<script setup lang="ts">
/** I11 · α is a fence built before playing; the p-value is how far out the ball landed. Drag T_obs. */
import { INK, MUTE, ROSE, alpha } from '~/lib/scenes/palette'
import { plot, pointerData } from '~/lib/scenes/plot'
import { normalCdf, normalPdf } from '~/lib/scenes/dist'
import { clamp } from '~/lib/scenes/math'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'The fence', caption: 'Pretend $H_0$ is true: then the test number $T$ lands under this bell. **Before** looking at data we build a **fence**: the far 5% of the bell (rose). That fence is $\\alpha$. It never moves.' },
  { label: 'Where the ball landed', caption: '**Drag the ball** ($T_{obs}$). The **p-value** is the area from the ball **outward** (accent): how often $H_0$ would give something *at least this extreme*. *"If we are not measuring extreme to our T, then why does the extreme goes from our T to the end?"* Because "as extreme or more" means everything past it.' },
  { label: 'Both sides', caption: 'If "extreme" counts in **both** directions, the fence splits: 2.5% on each side ($\\pm1.96$). The p-value mirrors the ball to the other side and adds both tails: it **doubles**.' },
  { label: 'The decision', caption: 'Ball past the fence ⇔ p-value smaller than $\\alpha$ ⇒ **reject $H_0$**. *"If we find that the probability to go extreme is lower than what we set for a… we reject."* The fence is fixed; only the ball moves.' },
]
const step = ref(0)
const t = ref(1.2)
watch(step, (s) => { if (s === 1) t.value = 1.2; if (s === 3) t.value = 2.3 })
const twoSided = computed(() => step.value >= 2)
const fence = computed(() => (twoSided.value ? 1.96 : 1.645))
const p = computed(() => (twoSided.value ? 2 * (1 - normalCdf(Math.abs(t.value))) : 1 - normalCdf(t.value)))
const reject = computed(() => (twoSided.value ? Math.abs(t.value) > fence.value : t.value > fence.value))
const P = plot(720, 320, [-4, 4], [0, 0.45], { b: 50 })
const f = (x: number) => normalPdf(x)

const svg = ref<SVGSVGElement>()
const dragging = ref(false)
function down(e: PointerEvent) {
  if (step.value === 0) return
  dragging.value = true
  ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
  move(e)
}
function move(e: PointerEvent) {
  if (!dragging.value) return
  t.value = clamp(pointerData(svg.value!, e, P).x, -3.8, 3.8)
}
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <p class="scene-readout">
        fence α = <b :style="{ color: ROSE }">{{ twoSided ? '0.05 (2.5% + 2.5%)' : '0.05' }}</b>
        <template v-if="step > 0"> · T<sub>obs</sub> = <b>{{ t.toFixed(2) }}</b> · p-value = <b :style="{ color: accent }">{{ p.toFixed(3) }}</b></template>
        <template v-if="step === 3"> → <b :style="{ color: reject ? ROSE : accent }">{{ reject ? 'reject H₀' : 'keep H₀' }}</b></template>
      </p>
    </div>
    <svg ref="svg" viewBox="0 0 720 320" class="block w-full touch-none select-none" :class="step > 0 ? 'cursor-ew-resize' : ''" @pointerdown="down" @pointermove="move" @pointerup="dragging = false">
      <Axis :p="P" :ticks="[-3, -2, -1, 0, 1, 2, 3]" label="T, if H₀ were true" />
      <!-- fence -->
      <path :d="P.area(f, fence, 4)" :fill="alpha(ROSE, 0.22)" />
      <path v-if="twoSided" :d="P.area(f, -4, -fence)" :fill="alpha(ROSE, 0.22)" />
      <line :x1="P.sx(fence)" :x2="P.sx(fence)" :y1="P.sy(0)" :y2="P.sy(0.3)" :stroke="ROSE" stroke-width="2" stroke-dasharray="5 4" />
      <line v-if="twoSided" :x1="P.sx(-fence)" :x2="P.sx(-fence)" :y1="P.sy(0)" :y2="P.sy(0.3)" :stroke="ROSE" stroke-width="2" stroke-dasharray="5 4" />
      <text :x="P.sx(fence)" :y="P.sy(0.32)" text-anchor="middle" class="lbl" :fill="ROSE">fence {{ fence }}</text>
      <!-- p-value -->
      <template v-if="step > 0">
        <path v-if="!twoSided" :d="P.area(f, t, 4)" :fill="alpha(accent, 0.45)" />
        <template v-else>
          <path :d="P.area(f, Math.abs(t), 4)" :fill="alpha(accent, 0.45)" />
          <path :d="P.area(f, -4, -Math.abs(t))" :fill="alpha(accent, 0.45)" />
          <circle :cx="P.sx(-t)" :cy="P.sy(0) - 10" r="7" fill="white" :stroke="INK" stroke-width="2" stroke-dasharray="3 2" />
        </template>
      </template>
      <path :d="P.fn(f)" fill="none" :stroke="INK" stroke-width="2" />
      <g v-if="step > 0">
        <circle :cx="P.sx(t)" :cy="P.sy(0) - 10" r="9" :fill="INK" class="cursor-grab" />
        <text :x="P.sx(t)" :y="P.sy(0) - 26" text-anchor="middle" class="val" :fill="INK">T obs</text>
      </g>
      <text v-if="step === 1" :x="P.sx(-3.8)" :y="P.sy(0.4)" class="lbl" :fill="MUTE">drag the black ball</text>
    </svg>
  </SceneFrame>
</template>

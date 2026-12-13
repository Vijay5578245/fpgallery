<script setup lang="ts">
/** F7 · A shrinking crowd draws the exponential curve; a streak behind you doesn't change the next flip. */
import { AMBER, GREY, INK, MUTE, SOFT, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { rng } from '~/lib/scenes/math'
import { useTicker } from '~/lib/scenes/anim'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'The waiting room', caption: '100 people wait to be called. Every tick, **each person still waiting has a 10% chance** of being called. Press **Play**. Lots go early, because lots are still there. Later, fewer go, because fewer are left.' },
  { label: 'The curve it draws', caption: 'Count who is still waiting after each tick: 100, 90, 81, 73… Each tick keeps 90% of **whoever is left**. That falling curve is the **exponential**: $0.9^t$. Nobody gets "more due" the longer they wait; the chance stays 10% for everyone, every tick.' },
  { label: 'Someone is due?', caption: 'Flip a fair coin. It came up heads 10 times in a row. Is tails "due"? Press **Flip 1,000 times after a streak**: the next flip is still about **50/50**. The coin has no memory. The streak is frozen behind you; the future boxes are fresh.' },
]
const step = ref(0)

// --- waiting room ----------------------------------------------------------------
const N = 100
const R = plot(720, 320, [0, 30], [0, 105], { l: 380, b: 44 })
let rand = rng(4)
const calledAt = ref<number[]>(Array(N).fill(Infinity))
const tick = ref(0)
const playing = ref(false)
const left = computed(() => calledAt.value.filter((c) => c > tick.value).length)
const history = ref<number[]>([N])
function reset() {
  rand = rng(4 + Math.floor(Math.random() * 1000))
  calledAt.value = Array(N).fill(Infinity)
  tick.value = 0
  history.value = [N]
  playing.value = false
}
function stepOnce() {
  if (tick.value >= 30) { playing.value = false; return }
  const t = tick.value + 1
  calledAt.value = calledAt.value.map((c) => (c === Infinity && rand() < 0.1 ? t : c))
  tick.value = t
  history.value = [...history.value, calledAt.value.filter((c) => c > t).length]
}
let acc = 0
useTicker((dt) => {
  if (!playing.value) return
  acc += dt
  if (acc > 0.35) { acc = 0; stepOnce() }
})
watch(step, (s) => {
  if (s === 0) reset()
  if (s === 1 && tick.value < 30) playing.value = true
})
const dots = Array.from({ length: N }, (_, i) => ({ x: 40 + (i % 10) * 30, y: 40 + Math.floor(i / 10) * 26 }))

// --- streak ----------------------------------------------------------------------
const flips = ref<number | null>(null)
function flipMany() {
  const r = rng(Math.floor(Math.random() * 1e6))
  let h = 0
  for (let i = 0; i < 1000; i++) if (r() < 0.5) h++
  flips.value = h
}
watch(step, () => (flips.value = null))
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <template v-if="step < 2">
        <button class="kit-btn" @click="tick >= 30 ? reset() : (playing = !playing)">{{ tick >= 30 ? 'Again' : playing ? 'Pause' : 'Play' }}</button>
        <p class="scene-readout">tick <b>{{ tick }}</b> · still waiting <b :style="{ color: accent }">{{ left }}</b></p>
      </template>
      <template v-else>
        <button class="kit-btn" @click="flipMany">Flip 1,000 times after a streak</button>
        <p v-if="flips !== null" class="scene-readout">next flip was heads <b :style="{ color: accent }">{{ flips }}</b> times out of 1,000 ({{ (flips / 10).toFixed(1) }}%)</p>
      </template>
    </div>
    <svg :viewBox="`0 0 ${R.W} ${R.H}`" class="block w-full select-none">
      <template v-if="step < 2">
        <circle v-for="(d, i) in dots" :key="i" :cx="d.x" :cy="d.y" r="9"
          :fill="calledAt[i]! > tick ? INK : alpha(GREY, 0.25)"
          :style="{ transition: 'fill 0.3s' }" />
        <Axis :p="R" :ticks="[0, 10, 20, 30]" label="tick" y :y-ticks="[50, 100]" />
        <path v-if="step === 1" :d="R.fn((t) => 100 * 0.9 ** t, 0, 30)" fill="none" :stroke="accent" stroke-width="2" stroke-dasharray="5 4" />
        <path :d="R.poly(history.map((v, i) => [i, v]))" fill="none" :stroke="INK" stroke-width="2.2" />
        <circle v-for="(v, i) in history" :key="`h${i}`" :cx="R.sx(i)" :cy="R.sy(v)" r="2.5" :fill="INK" />
        <text v-if="step === 1" :x="R.sx(12)" :y="R.sy(100 * 0.9 ** 12) - 12" class="lbl" :fill="accent">0.9ᵗ × 100</text>
      </template>
      <template v-else>
        <g v-for="i in 10" :key="i">
          <circle :cx="40 + (i - 1) * 46" cy="140" r="18" :fill="INK" />
          <text :x="40 + (i - 1) * 46" y="145" text-anchor="middle" font-size="14" font-weight="600" fill="white">H</text>
        </g>
        <text x="22" y="100" class="lbl">behind you: frozen, already happened</text>
        <rect x="508" y="116" width="48" height="48" rx="10" fill="none" :stroke="accent" stroke-width="2.5" />
        <text x="532" y="146" text-anchor="middle" class="val" :fill="accent">?</text>
        <rect v-for="j in 3" :key="j" :x="508 + j * 58" y="116" width="48" height="48" rx="10" fill="none" :stroke="SOFT" stroke-width="2" />
        <text x="508" y="100" class="lbl">ahead: fresh, 50/50 each</text>
        <text x="532" y="196" text-anchor="middle" class="lbl" :fill="AMBER">P(H) = ½</text>
        <text x="360" y="260" text-anchor="middle" class="lbl" :fill="MUTE">The coin doesn't know what it did before.</text>
      </template>
    </svg>
  </SceneFrame>
</template>

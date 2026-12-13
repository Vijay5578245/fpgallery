<script setup lang="ts">
/** F10 · (1 + 1/n)^n creeping up to e, its shrinking pieces, and the geometric-series slide. */
import { AMBER, GREY, INK, MUTE, ROSE, SOFT, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { range } from '~/lib/scenes/dist'
import { choose } from '~/lib/scenes/math'
import { useTweens } from '~/lib/scenes/anim'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'
import Slider from './kit/Slider.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'Interest, sliced finer', caption: 'A bank doubles your \\$1 in a year (100% interest). Pay it in $n$ slices instead: $(1 + \\tfrac1n)^n$. **Slide $n$ up.** Twice a year gives \\$2.25, monthly \\$2.61, daily \\$2.71… It keeps growing, but it never passes **$e \\approx 2.718$**.' },
  { label: 'The pieces', caption: 'Open up $(1+\\tfrac1n)(1+\\tfrac1n)\\cdots$: pick "1" from every bracket (1 way), pick one $\\tfrac1n$ ($n$ ways), pick two ($\\binom n2$ ways)… Each piece (a bar) is smaller than the one before. *"The next term will always become smaller, but then that could give you a huge number too, like e."* Shrinking pieces can still add up to something real.' },
  { label: 'The slide trick', caption: 'Add up $S = 1 + r + r^2 + \\cdots + r^n$. Make a copy times $r$: every power moves one slot right. Slide it under $S$ and subtract: everything in the middle **cancels**. Only $1$ is left on the left, and an **extra $r^{n+1}$** pokes out on the right. *"Why, s will have an extra r to the power of n plus 1."* So $S(1-r) = 1 - r^{n+1}$.' },
]
const step = ref(0)
const to = useTweens()
const n = ref(2)
watch(step, (s) => { if (s === 0) n.value = 2; if (s === 1) n.value = 12 })

const P = plot(720, 300, [0, 100], [1.9, 2.8], { b: 44, l: 52 })
const pts = computed(() => range(Math.round(n.value), 1).map((k) => [k, (1 + 1 / k) ** k] as [number, number]))

const B = plot(720, 300, [-0.7, 8.7], [0, 1.1], { b: 44 })
const kTerms = range(9)
const term = (k: number, N: number) => choose(N, k) / N ** k
const partial = computed(() => range(Math.round(n.value) + 1).reduce((s, k) => s + term(k, Math.round(n.value)), 0))

// geometric slide
const NN = 5
const slide = reactive({ v: 0, cancel: 0 })
watch(step, (s) => {
  slide.v = 0
  slide.cancel = 0
  if (s === 2) {
    to(slide, { v: 1, duration: 1.2, delay: 0.5 })
    to(slide, { cancel: 1, duration: 0.8, delay: 1.9 })
  }
}, { immediate: false })
const SLOT = 82
const X0 = 70
const pow = (k: number) => (k === 0 ? '1' : k === 1 ? 'r' : `r${'⁰¹²³⁴⁵⁶⁷⁸⁹'[k]}`)
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <template v-if="step === 0">
        <Slider v-model="n" label="slices n" :min="1" :max="100" :step="1" />
        <p class="scene-readout">(1 + 1/{{ n }})<sup>{{ n }}</sup> = <b :style="{ color: accent }">${{ ((1 + 1 / n) ** n).toFixed(4) }}</b> · e = <b :style="{ color: AMBER }">2.7183</b></p>
      </template>
      <template v-else-if="step === 1">
        <Slider v-model="n" label="slices n" :min="2" :max="200" :step="1" />
        <p class="scene-readout">all pieces added: <b :style="{ color: accent }">{{ partial.toFixed(4) }}</b></p>
      </template>
      <p v-else class="scene-readout">S − rS = <b>1</b> − <b :style="{ color: ROSE }">r⁶</b> &nbsp;so&nbsp; S = (1 − r⁶) / (1 − r)</p>
    </div>
    <svg viewBox="0 0 720 300" class="block w-full select-none">
      <template v-if="step === 0">
        <Axis :p="P" :at="1.9" :ticks="[1, 25, 50, 75, 100]" label="slices per year" y :y-ticks="[2, 2.25, 2.5, 2.75]" />
        <line :x1="P.sx(0)" :x2="P.sx(100)" :y1="P.sy(Math.E)" :y2="P.sy(Math.E)" :stroke="AMBER" stroke-width="1.6" stroke-dasharray="6 5" />
        <text :x="P.sx(100)" :y="P.sy(Math.E) - 8" text-anchor="end" class="lbl" :fill="AMBER">e = 2.718…, never passed</text>
        <path :d="P.poly(pts)" fill="none" :stroke="accent" stroke-width="2" />
        <circle v-for="([x, y], i) in pts" :key="i" :cx="P.sx(x)" :cy="P.sy(y)" :r="i === pts.length - 1 ? 6 : 2.5" :fill="accent" />
      </template>
      <template v-else-if="step === 1">
        <Axis :p="B" :ticks="kTerms.map((k) => [k, `pick ${k}`] as [number, string])" />
        <rect v-for="k in kTerms" :key="k" :x="B.sx(k - 0.33)" :y="B.sy(term(k, Math.round(n)))" :width="B.sx(k + 0.33) - B.sx(k - 0.33)" :height="B.sy(0) - B.sy(term(k, Math.round(n)))" :fill="accent" rx="2" />
        <text v-for="k in kTerms.slice(0, 5)" :key="`t${k}`" :x="B.sx(k)" :y="B.sy(term(k, Math.round(n))) - 6" text-anchor="middle" class="lbl">{{ term(k, Math.round(n)).toFixed(3) }}</text>
        <text :x="B.sx(5)" :y="B.sy(0.9)" class="lbl" :fill="MUTE">each piece smaller, total still ≈ e</text>
      </template>
      <template v-else>
        <text x="20" y="96" class="big" :fill="INK" font-style="italic">S</text>
        <text x="20" y="186" class="big" :fill="accent" font-style="italic">rS</text>
        <g v-for="k in range(NN + 1)" :key="`s${k}`">
          <rect :x="X0 + k * SLOT" y="66" width="64" height="44" rx="10" :fill="k > 0 ? alpha(GREY, 0.18 * (1 - slide.cancel) + 0.02) : alpha(INK, 0.1)" :stroke="SOFT" />
          <text :x="X0 + k * SLOT + 32" y="95" text-anchor="middle" class="val" :fill="INK" :opacity="k > 0 ? 1 - 0.55 * slide.cancel : 1">{{ pow(k) }}</text>
        </g>
        <g v-for="k in range(NN + 1, 1)" :key="`r${k}`" :transform="`translate(${(1 - slide.v) * -SLOT}, 0)`">
          <rect :x="X0 + k * SLOT" y="156" width="64" height="44" rx="10" :fill="k === NN + 1 ? alpha(ROSE, 0.12 + 0.2 * slide.cancel) : alpha(accent, 0.12 * (1 - slide.cancel) + 0.02)" :stroke="k === NN + 1 ? ROSE : SOFT" />
          <text :x="X0 + k * SLOT + 32" y="185" text-anchor="middle" class="val" :fill="k === NN + 1 ? ROSE : accent" :opacity="k === NN + 1 ? 1 : 1 - 0.55 * slide.cancel">{{ pow(k) }}</text>
        </g>
        <g :opacity="slide.cancel">
          <line v-for="k in range(NN, 1)" :key="`c${k}`" :x1="X0 + k * SLOT + 8" :x2="X0 + k * SLOT + 56" y1="130" y2="136" :stroke="MUTE" stroke-width="1.5" />
          <text :x="X0 + 32" y="240" text-anchor="middle" class="val" :fill="INK">1</text>
          <text :x="X0 + (NN + 1) * SLOT + 32" y="240" text-anchor="middle" class="val" :fill="ROSE">extra r⁶</text>
          <text :x="X0 + 3.5 * SLOT" y="240" text-anchor="middle" class="lbl">the middle cancels</text>
        </g>
      </template>
    </svg>
  </SceneFrame>
</template>

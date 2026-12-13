<script setup lang="ts">
/** I15 · Near the top a log-likelihood is a parabola; W = 2 × drop. Squaring folds two Normal tails into one χ²₁ tail. Score vs Wald. X² = z². */
import { AMBER, GREY, INK, MUTE, ROSE, SOFT, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { chi2Cdf, chi2Pdf, normalCdf, normalPdf } from '~/lib/scenes/dist'
import { useTweens } from '~/lib/scenes/anim'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'
import Slider from './kit/Slider.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'Drop from the top', caption: '30 people, 6 said yes, so the best guess is $\\tilde\\pi = 0.2$. Here is the log-likelihood, measured as **drop from the top**. **Slide the null value $\\pi_0$.** Wilks\' statistic is $W = 2 \\times$ **the drop** from the peak down to $\\pi_0$. If $\\pi_0$ sits right at the top, $W = 0$. *"So 0 in chi means the best is exactly the null."*' },
  { label: 'Squaring folds the tails', caption: 'Why compare $W$ to $\\chi^2_1$? Near the top the hill is a parabola, so $W \\approx z^2$. **Squaring folds** the Normal\'s two tails onto one side: $-1.96$ and $+1.96$ both land on $1.96^2 = 3.84$. The two 2.5% tails become one 5% tail of $\\chi^2_1$.' },
  { label: 'Score vs. Wald', caption: 'Two ways to measure the spread of $\\tilde\\pi$ when testing $\\pi_0 = 0.35$. **Wald** uses the guess: $\\sqrt{0.2 \\times 0.8 / 30}$ (narrow, rose). **Score** pretends $H_0$ is true and uses $\\pi_0$: $\\sqrt{0.35 \\times 0.65 / 30}$ (wider, accent). Same centre, different width, **different p-value**. Building every test as if $H_0$ were true is the score idea.' },
  { label: 'X² = z²', caption: 'Pearson\'s $X^2$ compares counts with what $H_0$ expects: $\\sum \\frac{(O-E)^2}{E}$. With just **two categories** (yes / no), it comes out **exactly** equal to the score $z^2$. Same test, two outfits.' },
]
const step = ref(0)
const to = useTweens()
const n = 30
const y = 6
const pt = y / n
const pi0 = ref(0.35)
watch(step, () => (pi0.value = 0.35))
const ll = (p: number) => y * Math.log(p) + (n - y) * Math.log(1 - p) - (y * Math.log(pt) + (n - y) * Math.log(1 - pt))
const W = computed(() => -2 * ll(pi0.value))
const pW = computed(() => 1 - chi2Cdf(W.value, 1))
const LP = plot(720, 320, [0.02, 0.6], [-6, 0.5], { b: 44, l: 52 })
const parab = (p: number) => -0.5 * ((p - pt) ** 2) / (pt * (1 - pt) / n)

// fold panels
const fold = reactive({ t: 0 })
watch(step, (s) => { fold.t = 0; if (s === 1) to(fold, { t: 2, duration: 2.6, delay: 0.3, ease: 'none' }) })
const Z = plot(720, 300, [-3.5, 3.5], [0, 0.85], { l: 16, r: 488, b: 44 })
const A = plot(720, 300, [0, 3.5], [0, 0.85], { l: 268, r: 268, b: 44 })
const C = plot(720, 300, [0, 9], [0, 0.85], { l: 488, r: 16, b: 44 })

// score vs wald
const seW = Math.sqrt((pt * (1 - pt)) / n)
const seS = Math.sqrt((0.35 * 0.65) / n)
const pWald = 2 * (1 - normalCdf(Math.abs(pt - 0.35) / seW))
const pScore = 2 * (1 - normalCdf(Math.abs(pt - 0.35) / seS))
const SV = plot(720, 300, [0.05, 0.65], [0, 6], { b: 44 })

// pearson
const E1 = n * 0.35
const E2 = n * 0.65
const X2 = (y - E1) ** 2 / E1 + (n - y - E2) ** 2 / E2
const zS = (pt - 0.35) / seS
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <template v-if="step === 0">
        <Slider v-model="pi0" label="null value π₀" :min="0.05" :max="0.55" :step="0.005" :fmt="(v) => v.toFixed(3)" />
        <p class="scene-readout">W = <b :style="{ color: ROSE }">{{ W.toFixed(2) }}</b> · p = <b :style="{ color: accent }">{{ pW.toFixed(3) }}</b></p>
      </template>
      <p v-else-if="step === 2" class="scene-readout">Wald p = <b :style="{ color: ROSE }">{{ pWald.toFixed(3) }}</b> · score p = <b :style="{ color: accent }">{{ pScore.toFixed(3) }}</b></p>
      <p v-else-if="step === 3" class="scene-readout">X² = <b>{{ X2.toFixed(3) }}</b> · score z² = ({{ zS.toFixed(3) }})² = <b :style="{ color: accent }">{{ (zS * zS).toFixed(3) }}</b></p>
    </div>
    <svg :viewBox="`0 0 720 ${step === 0 ? 320 : 300}`" class="block w-full select-none">
      <template v-if="step === 0">
        <Axis :p="LP" :ticks="[0.1, 0.2, 0.3, 0.4, 0.5, 0.6]" y :y-ticks="[[-2, '−2'], [-4, '−4'], [-6, '−6']]" label="π" />
        <path :d="LP.fn(parab, 0.02, 0.6)" fill="none" :stroke="AMBER" stroke-width="1.6" stroke-dasharray="5 4" />
        <path :d="LP.fn(ll, 0.02, 0.6)" fill="none" :stroke="accent" stroke-width="2.5" />
        <line :x1="LP.sx(pi0)" :x2="LP.sx(pi0)" :y1="LP.sy(0)" :y2="LP.sy(ll(pi0))" :stroke="ROSE" stroke-width="3" />
        <line :x1="LP.sx(pt)" :x2="LP.sx(pi0)" :y1="LP.sy(0)" :y2="LP.sy(0)" :stroke="SOFT" stroke-dasharray="3 3" />
        <circle :cx="LP.sx(pi0)" :cy="LP.sy(ll(pi0))" r="5" :fill="ROSE" />
        <text :x="LP.sx(pi0) + 8" :y="LP.sy(ll(pi0) / 2) + 4" class="lbl" :fill="ROSE">drop {{ (-ll(pi0)).toFixed(2) }} → W = 2 × drop</text>
        <text :x="LP.sx(0.42)" :y="LP.sy(-5.2)" class="lbl" :fill="AMBER">dashed: the parabola near the top</text>
      </template>
      <template v-else-if="step === 1">
        <!-- Z -->
        <path :d="Z.area((x) => normalPdf(x), -3.5, -1.96)" :fill="alpha(ROSE, 0.45)" />
        <path :d="Z.area((x) => normalPdf(x), 1.96, 3.5)" :fill="alpha(ROSE, 0.45)" />
        <path :d="Z.fn((x) => normalPdf(x))" fill="none" :stroke="INK" stroke-width="2" />
        <Axis :p="Z" :ticks="[[-1.96, '−1.96'], [0, '0'], [1.96, '1.96']]" label="z" />
        <!-- |Z| -->
        <g :opacity="Math.min(1, fold.t)">
          <path :d="A.area((x) => 2 * normalPdf(x), 1.96, 3.5)" :fill="alpha(ROSE, 0.45)" />
          <path :d="A.fn((x) => 2 * normalPdf(x), 0, 3.5)" fill="none" :stroke="GREY" stroke-width="2" />
          <Axis :p="A" :ticks="[0, 1.96]" label="fold: |z|" />
        </g>
        <!-- Z^2 -->
        <g :opacity="Math.max(0, Math.min(1, fold.t - 1))">
          <path :d="C.area((x) => chi2Pdf(x, 1), 3.84, 9)" :fill="alpha(ROSE, 0.45)" />
          <path :d="C.fn((x) => chi2Pdf(x, 1), 0.05, 9)" fill="none" :stroke="accent" stroke-width="2.5" />
          <Axis :p="C" :ticks="[0, 3.84, 8]" label="square: z² ~ χ²₁" />
        </g>
        <text x="236" y="60" text-anchor="middle" class="lbl" :opacity="Math.min(1, fold.t)">→ fold</text>
        <text x="472" y="60" text-anchor="middle" class="lbl" :opacity="Math.max(0, fold.t - 1)">→ square</text>
        <text :x="C.sx(4.2)" :y="C.sy(0.2)" class="lbl" :fill="ROSE" :opacity="Math.max(0, fold.t - 1)">5%, one tail</text>
      </template>
      <template v-else-if="step === 2">
        <Axis :p="SV" :ticks="[0.1, 0.2, 0.3, 0.35, 0.4, 0.5, 0.6]" label="π̃ if H₀: π = 0.35 were true" />
        <path :d="SV.fn((x) => normalPdf(x, 0.35, seW))" fill="none" :stroke="ROSE" stroke-width="2.2" />
        <path :d="SV.fn((x) => normalPdf(x, 0.35, seS))" fill="none" :stroke="accent" stroke-width="2.5" />
        <path :d="SV.area((x) => normalPdf(x, 0.35, seS), 0.05, pt)" :fill="alpha(accent, 0.3)" />
        <path :d="SV.area((x) => normalPdf(x, 0.35, seW), 0.05, pt)" :fill="alpha(ROSE, 0.25)" />
        <circle :cx="SV.sx(pt)" :cy="SV.sy(0) - 10" r="7" :fill="INK" />
        <text :x="SV.sx(pt)" :y="SV.sy(0) - 24" text-anchor="middle" class="val" :fill="INK">we saw 0.2</text>
        <text :x="SV.sx(0.45)" :y="SV.sy(5.2)" class="lbl" :fill="ROSE">Wald: SD from 0.2 → {{ seW.toFixed(3) }}</text>
        <text :x="SV.sx(0.45)" :y="SV.sy(4.6)" class="lbl" :fill="accent">score: SD from 0.35 → {{ seS.toFixed(3) }}</text>
      </template>
      <template v-else>
        <g v-for="(cat, i) in [{ name: 'yes', o: y, e: E1 }, { name: 'no', o: n - y, e: E2 }]" :key="cat.name">
          <rect :x="160 + i * 260" :y="250 - cat.o * 7" width="70" :height="cat.o * 7" rx="4" :fill="alpha(INK, 0.75)" />
          <rect :x="240 + i * 260" :y="250 - cat.e * 7" width="70" :height="cat.e * 7" rx="4" fill="none" :stroke="AMBER" stroke-width="2" stroke-dasharray="5 3" />
          <text :x="195 + i * 260" :y="250 - cat.o * 7 - 8" text-anchor="middle" class="val" :fill="INK">{{ cat.o }}</text>
          <text :x="275 + i * 260" :y="250 - cat.e * 7 - 8" text-anchor="middle" class="val" :fill="AMBER">{{ cat.e }}</text>
          <text :x="235 + i * 260" y="272" text-anchor="middle" class="lbl">{{ cat.name }}</text>
        </g>
        <line x1="140" x2="600" y1="250" y2="250" :stroke="SOFT" />
        <text x="140" y="40" class="lbl" :fill="MUTE">black: what we saw · amber dashed: what H₀ (π = 0.35) expects</text>
      </template>
    </svg>
  </SceneFrame>
</template>

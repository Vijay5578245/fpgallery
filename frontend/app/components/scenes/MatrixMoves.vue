<script setup lang="ts">
/** F13 · Row × column, the transpose flip, deviation × deviation = covariance grid, shift vs. stretch. */
import { AMBER, GREY, INK, MUTE, SOFT, alpha } from '~/lib/scenes/palette'
import { mean, randn } from '~/lib/scenes/dist'
import { rng } from '~/lib/scenes/math'
import { useTweens } from '~/lib/scenes/anim'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Slider from './kit/Slider.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'Row × column', caption: 'To multiply matrices, take a **row** from the left one and a **column** from the right one, multiply the pairs and add. **Click any answer cell** to see which row and column made it. The inner sizes must match (3 and 3) — they **click together** and disappear; the outer sizes (2 and 2) give the answer\'s size.' },
  { label: 'Flip: the transpose', caption: 'The **transpose** $A^\\top$ flips the matrix across its diagonal: rows become columns. A $2\\times3$ becomes $3\\times2$. Now $A^\\top A$ is $3\\times3$ and $AA^\\top$ is $2\\times2$. *"If it\'s a 2 by 3 matrix then it\'s 33 or 22."*' },
  { label: 'Deviation × deviation', caption: 'Stack three variables\' gaps from their means into a column $d = X - \\mu$. Multiply by its own row $d^\\top$: every pair of gaps lands in a cell. The grid is **always $n \\times n$**, and it\'s a **mirror**: cell $(1,2)$ equals cell $(2,1)$. Average it over many draws and you get $\\mathrm{Cov}(X) = E[(X-\\mu)(X-\\mu)^\\top]$. *"Is cov(x) just the shorthand of cov(x, x)?"* Yes.' },
  { label: 'Shift vs. stretch', caption: '**Slide the shift**: every point moves, but the covariance numbers don\'t change, because gaps from the mean don\'t change. **Slide the stretch** by $a$: every number in the covariance grid is multiplied by $a^2$. $\\mathrm{Cov}(aX + c) = a^2\\,\\mathrm{Cov}(X)$.' },
]
const step = ref(0)
const to = useTweens()

const A = [[1, 2, 0], [3, 1, 2]]
const Bm = [[2, 1], [0, 1], [1, 3]]
const C = A.map((row) => Bm[0]!.map((_, j) => row.reduce((s, a, k) => s + a * Bm[k]![j]!, 0)))
const pick = ref<[number, number]>([0, 0])
const formula = computed(() => {
  const [i, j] = pick.value
  return A[i]!.map((a, k) => `${a}·${Bm[k]![j]}`).join(' + ') + ` = ${C[i]![j]}`
})

const CS = 46 // cell size
// transpose animation
const flip = reactive({ t: 0 })
watch(step, (s) => {
  flip.t = 0
  if (s === 1) to(flip, { t: 1, duration: 1.3, delay: 0.4 })
})

// deviation grid
const d = [1.5, -0.5, 2]
const hoverCell = ref<[number, number] | null>(null)

// shift / stretch cloud
const r = rng(21)
const base = Array.from({ length: 40 }, () => {
  const z1 = randn(r)
  const z2 = randn(r)
  return [z1, 0.7 * z1 + 0.7 * z2] as [number, number]
})
const shift = ref(0)
const scale = ref(1)
const pts = computed(() => base.map(([a, b]) => [scale.value * a + shift.value, scale.value * b + shift.value] as [number, number]))
const cov = computed(() => {
  const xs = pts.value.map((p) => p[0])
  const ys = pts.value.map((p) => p[1])
  const mx = mean(xs)
  const my = mean(ys)
  const c = (u: number[], mu: number, v: number[], mv: number) => u.reduce((s, ui, i) => s + (ui - mu) * (v[i]! - mv), 0) / (u.length - 1)
  return [[c(xs, mx, xs, mx), c(xs, mx, ys, my)], [c(ys, my, xs, mx), c(ys, my, ys, my)]]
})
const sxp = (v: number) => 160 + v * 24
const syp = (v: number) => 170 - v * 24
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div v-if="step === 3" class="scene-controls">
      <Slider v-model="shift" label="shift c" :min="-2" :max="2" :step="0.05" :fmt="(v) => v.toFixed(2)" />
      <Slider v-model="scale" label="stretch a" :min="0.4" :max="1.6" :step="0.01" :fmt="(v) => v.toFixed(2)" />
    </div>
    <svg viewBox="0 0 720 330" class="block w-full select-none">
      <!-- 1 · row × column -->
      <template v-if="step === 0">
        <g v-for="(row, i) in A" :key="`a${i}`">
          <g v-for="(v, k) in row" :key="k">
            <rect :x="40 + k * CS" :y="110 + i * CS" :width="CS - 4" :height="CS - 4" rx="8" :fill="pick[0] === i ? alpha(accent, 0.18) : '#f5f5f7'" />
            <text :x="40 + k * CS + 21" :y="110 + i * CS + 27" text-anchor="middle" class="val" :fill="INK">{{ v }}</text>
          </g>
        </g>
        <g v-for="(row, k) in Bm" :key="`b${k}`">
          <g v-for="(v, j) in row" :key="j">
            <rect :x="230 + j * CS" :y="86 + k * CS" :width="CS - 4" :height="CS - 4" rx="8" :fill="pick[1] === j ? alpha(AMBER, 0.2) : '#f5f5f7'" />
            <text :x="230 + j * CS + 21" :y="86 + k * CS + 27" text-anchor="middle" class="val" :fill="INK">{{ v }}</text>
          </g>
        </g>
        <text x="200" y="160" text-anchor="middle" class="big" :fill="MUTE">×</text>
        <text x="350" y="160" text-anchor="middle" class="big" :fill="MUTE">=</text>
        <g v-for="(row, i) in C" :key="`c${i}`">
          <g v-for="(v, j) in row" :key="j" class="cursor-pointer" @click="pick = [i, j]">
            <rect :x="380 + j * CS" :y="110 + i * CS" :width="CS - 4" :height="CS - 4" rx="8" :fill="pick[0] === i && pick[1] === j ? accent : '#f5f5f7'" />
            <text :x="380 + j * CS + 21" :y="110 + i * CS + 27" text-anchor="middle" class="val" :fill="pick[0] === i && pick[1] === j ? 'white' : INK">{{ v }}</text>
          </g>
        </g>
        <text x="40" y="80" class="lbl">2 × <tspan :fill="accent" font-weight="700">3</tspan></text>
        <text x="230" y="56" class="lbl"><tspan :fill="accent" font-weight="700">3</tspan> × 2</text>
        <text x="380" y="80" class="lbl">2 × 2</text>
        <text x="40" y="260" class="val" :fill="accent">{{ formula }}</text>
        <text x="40" y="290" class="lbl">row {{ pick[0] + 1 }} of the left × column {{ pick[1] + 1 }} of the right</text>
      </template>

      <!-- 2 · transpose -->
      <template v-else-if="step === 1">
        <line x1="60" y1="60" x2="240" y2="240" :stroke="SOFT" stroke-dasharray="4 4" />
        <g v-for="(row, i) in A" :key="`t${i}`">
          <g v-for="(v, k) in row" :key="k">
            <rect :x="60 + (k + (i - k) * flip.t) * CS" :y="60 + (i + (k - i) * flip.t) * CS" :width="CS - 4" :height="CS - 4" rx="8" :fill="i === k ? alpha(AMBER, 0.2) : alpha(accent, 0.12)" />
            <text :x="60 + (k + (i - k) * flip.t) * CS + 21" :y="60 + (i + (k - i) * flip.t) * CS + 27" text-anchor="middle" class="val" :fill="INK">{{ v }}</text>
          </g>
        </g>
        <text x="60" y="40" class="lbl">{{ flip.t < 0.5 ? 'A: 2 × 3' : 'Aᵀ: 3 × 2' }}</text>
        <g :opacity="flip.t">
          <text x="380" y="120" class="val" :fill="INK">AᵀA → 3×2 · 2×3 = <tspan :fill="accent">3 × 3</tspan></text>
          <text x="380" y="160" class="val" :fill="INK">AAᵀ → 2×3 · 3×2 = <tspan :fill="accent">2 × 2</tspan></text>
          <text x="380" y="200" class="lbl">the outside numbers decide the size</text>
        </g>
      </template>

      <!-- 3 · deviation grid -->
      <template v-else-if="step === 2">
        <g v-for="(v, i) in d" :key="`dc${i}`">
          <rect x="60" :y="100 + i * CS" :width="CS - 4" :height="CS - 4" rx="8" :fill="alpha(INK, 0.08)" />
          <text x="81" :y="100 + i * CS + 27" text-anchor="middle" class="val" :fill="INK">{{ v }}</text>
        </g>
        <g v-for="(v, j) in d" :key="`dr${j}`">
          <rect :x="140 + j * CS" y="40" :width="CS - 4" :height="CS - 4" rx="8" :fill="alpha(INK, 0.08)" />
          <text :x="140 + j * CS + 21" y="67" text-anchor="middle" class="val" :fill="INK">{{ v }}</text>
        </g>
        <text x="60" y="88" class="lbl">d</text>
        <text x="140" y="30" class="lbl">dᵀ</text>
        <g v-for="(vi, i) in d" :key="`g${i}`">
          <g v-for="(vj, j) in d" :key="j" @pointerenter="hoverCell = [i, j]" @pointerleave="hoverCell = null">
            <rect :x="140 + j * CS" :y="100 + i * CS" :width="CS - 4" :height="CS - 4" rx="8"
              :fill="i === j ? alpha(AMBER, 0.22) : hoverCell && ((hoverCell[0] === i && hoverCell[1] === j) || (hoverCell[0] === j && hoverCell[1] === i)) ? alpha(accent, 0.35) : alpha(accent, 0.1)" />
            <text :x="140 + j * CS + 21" :y="100 + i * CS + 27" text-anchor="middle" class="val" :fill="INK">{{ (vi * vj).toFixed(2).replace(/\.?0+$/, '') }}</text>
          </g>
        </g>
        <text x="320" y="130" class="lbl">3 gaps → a 3 × 3 grid (always n × n)</text>
        <text x="320" y="160" class="lbl" :fill="AMBER">diagonal: a gap times itself → variances</text>
        <text x="320" y="190" class="lbl" :fill="accent">hover a cell: its mirror lights up too</text>
      </template>

      <!-- 4 · shift vs stretch -->
      <template v-else>
        <line x1="20" x2="300" y1="170" y2="170" :stroke="SOFT" />
        <line x1="160" x2="160" y1="30" y2="310" :stroke="SOFT" />
        <circle v-for="(p, i) in pts" :key="i" :cx="sxp(p[0])" :cy="syp(p[1])" r="4" :fill="INK" opacity="0.8" />
        <text x="380" y="80" class="lbl">covariance grid</text>
        <g v-for="(row, i) in cov" :key="`cv${i}`">
          <g v-for="(v, j) in row" :key="j">
            <rect :x="380 + j * 96" :y="96 + i * 60" width="88" height="52" rx="10" :fill="i === j ? alpha(AMBER, 0.18) : alpha(accent, 0.12)" />
            <text :x="380 + j * 96 + 44" :y="96 + i * 60 + 32" text-anchor="middle" class="val" :fill="INK">{{ v.toFixed(2) }}</text>
          </g>
        </g>
        <text x="380" y="250" class="lbl">shift c: grid doesn't move</text>
        <text x="380" y="275" class="lbl">stretch a: grid × a² = × {{ (scale * scale).toFixed(2) }}</text>
        <text x="20" y="320" class="lbl" :fill="GREY">same cloud, moved and stretched</text>
      </template>
    </svg>
  </SceneFrame>
</template>

<script setup lang="ts">
/** F5 · Adding two dice = counting every pair that makes each total. Then the same with bells. */
import { GREY, INK, MUTE, SOFT, alpha } from '~/lib/scenes/palette'
import { plot } from '~/lib/scenes/plot'
import { normalPdf } from '~/lib/scenes/dist'
import { useTweens } from '~/lib/scenes/anim'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Axis from './kit/Axis.vue'

defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: '36 pairs', caption: 'Roll two dice. There are $6 \\times 6 = 36$ pairs, all equally likely. Each square is one pair: the first die across, the second die down. **Hover a square** to see its total.' },
  { label: 'Group by total', caption: 'Now slide every pair into a pile by its **total**. Six pairs make 7 (1+6, 2+5, …), only one makes 2. That pile shape *is* the distribution of the sum. Counting the pairs that make each total is the whole rule (its grown-up name is **convolution**).' },
  { label: 'Group by the bigger die', caption: 'Same 36 pairs, a different question: **which die was bigger?** Now the piles lean right: 11 pairs have a 6 as the bigger die, only 1 pair has a 1. Same squares, new grouping, new distribution.' },
  { label: 'Two bells', caption: 'Bells add the same way: pair up every value of one with every value of the other. Two $N(0,1)$ bells add up to a bell that is $\\sqrt2 \\approx 1.41$ times wider, $N(0,2)$. Widths don\'t add, **variances** do: $1 + 1 = 2$.' },
]
const step = ref(0)
const to = useTweens()

const W = 720
const H = 370
const pairs = Array.from({ length: 36 }, (_, i) => ({ a: (i % 6) + 1, b: Math.floor(i / 6) + 1 }))
const CELL = 30
const GAP = 4
// grid positions
const gx = (a: number) => 60 + (a - 1) * (CELL + GAP)
const gy = (b: number) => 70 + (b - 1) * (CELL + GAP)
// pile positions
function piles(key: (p: { a: number; b: number }) => number, x0: number, colW: number) {
  const count: Record<number, number> = {}
  return pairs.map((p) => {
    const k = key(p)
    const n = (count[k] = (count[k] ?? 0) + 1) - 1
    return { x: x0 + k * colW, y: H - 54 - n * (CELL * 0.7 + 3) - CELL * 0.7 }
  })
}
const SUMX = 112
const bySum = piles((p) => p.a + p.b, SUMX, 34)
const MAXX = 168
const byMax = piles((p) => Math.max(p.a, p.b), MAXX, 52)

const t = reactive({ v: 0 }) // 0 = grid, 1 = piles
watch(step, (s, old) => {
  if (s === 1 || s === 2) {
    if (old === 1 || old === 2) t.v = 0
    to(t, { v: 1, duration: 1.6, delay: 0.2, ease: 'power3.inOut' })
  } else t.v = 0
})
const target = computed(() => (step.value === 2 ? byMax : bySum))
const cells = computed(() =>
  pairs.map((p, i) => {
    const tgt = target.value[i]!
    const stagger = Math.min(1, Math.max(0, t.v * 1.6 - (i / 36) * 0.6))
    const e = stagger * stagger * (3 - 2 * stagger)
    const size = CELL + (CELL * 0.7 - CELL) * e
    return {
      ...p,
      x: gx(p.a) + (tgt.x - gx(p.a)) * e,
      y: gy(p.b) + (tgt.y - gy(p.b)) * e,
      size,
      key: step.value === 2 ? Math.max(p.a, p.b) : p.a + p.b,
    }
  }),
)
const hover = ref<number | null>(null)
const colour = (k: number, max: number) => alpha(INK, 0.15 + 0.75 * (k / max))
const B = plot(W, H, [-5, 5], [0, 0.42], { b: 44 })
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <svg :viewBox="`0 0 ${W} ${H}`" class="block w-full select-none">
      <template v-if="step < 3">
        <text v-if="step === 0" x="60" y="56" class="lbl">first die →</text>
        <g v-for="(c, i) in cells" :key="i" @pointerenter="hover = i" @pointerleave="hover = null">
          <rect :x="c.x" :y="c.y" :width="c.size" :height="c.size" rx="5"
            :fill="hover === i ? accent : (step === 2 ? colour(c.key, 6) : colour(c.key, 12))" />
          <text v-if="t.v < 0.05" :x="c.x + c.size / 2" :y="c.y + c.size / 2 + 4" text-anchor="middle" font-size="11" fill="white" pointer-events="none">{{ c.key }}</text>
        </g>
        <template v-if="step === 0">
          <text v-if="hover !== null" x="300" y="120" class="big" :fill="accent">{{ pairs[hover]!.a }} + {{ pairs[hover]!.b }} = {{ pairs[hover]!.a + pairs[hover]!.b }}</text>
          <text x="300" y="160" class="lbl">all 36 squares are equally likely: 1/36 each</text>
        </template>
        <g v-if="t.v > 0.9" :opacity="(t.v - 0.9) * 10">
          <template v-if="step === 1">
            <text v-for="s in 11" :key="s" :x="SUMX + (s + 1) * 34 + 10" :y="H - 34" text-anchor="middle" class="lbl">{{ s + 1 }}</text>
            <text :x="SUMX + 7 * 34 + 10" :y="H - 54 - 6 * 24.4 - 8" text-anchor="middle" class="val" :fill="accent">6 ways</text>
            <text x="20" y="30" class="lbl">total of the two dice</text>
          </template>
          <template v-else>
            <text v-for="m in 6" :key="m" :x="MAXX + m * 52 + 10" :y="H - 34" text-anchor="middle" class="lbl">{{ m }}</text>
            <text :x="MAXX + 6 * 52 + 10" :y="H - 54 - 11 * 24.4 - 8" text-anchor="middle" class="val" :fill="accent">11 ways</text>
            <text x="20" y="30" class="lbl">the bigger of the two dice</text>
          </template>
        </g>
        <line :x1="20" :x2="W - 20" :y1="H - 50" :y2="H - 50" :stroke="SOFT" :opacity="t.v" />
      </template>
      <template v-else>
        <Axis :p="B" :ticks="[-4, -2, 0, 2, 4]" />
        <path :d="B.fn((x) => normalPdf(x))" fill="none" :stroke="GREY" stroke-width="1.6" stroke-dasharray="5 4" />
        <path :d="B.area((x) => normalPdf(x, 0, Math.SQRT2), -5, 5)" :fill="alpha(accent, 0.14)" />
        <path :d="B.fn((x) => normalPdf(x, 0, Math.SQRT2))" fill="none" :stroke="accent" stroke-width="2.5" />
        <text :x="B.sx(0.5)" :y="B.sy(0.4)" class="lbl" :fill="MUTE">one N(0, 1)</text>
        <text :x="B.sx(1.6)" :y="B.sy(0.2)" class="lbl" :fill="accent">the sum: N(0, 2), √2 wider</text>
      </template>
    </svg>
  </SceneFrame>
</template>

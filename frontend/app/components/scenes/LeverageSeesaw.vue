<script setup lang="ts">
/**
 * R5 · The 3-point seesaw (First P.md). Drag a point up and watch the fitted
 * line tip; the moves at each spot are the hat matrix column for that point.
 */
import gsap from 'gsap'
import { AMBER, GREY, INK, MUTE, ROSE, SOFT } from '~/lib/scenes/palette'
import { fraction, linear } from '~/lib/scenes/math'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'

const props = defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  {
    label: 'Grab a point',
    caption: 'Three dots, one straight line through them. **Grab any dot and drag it up or down.** Watch how the line follows.',
  },
  {
    label: 'Lift the end',
    caption: 'Lift the **right** dot by 1. The line tips like a seesaw: its own spot goes up $\\tfrac56$, the middle up $\\tfrac13$, and the far end even dips **down** $\\tfrac16$.',
  },
  {
    label: 'Lift the middle',
    caption: 'Now lift the **middle** dot by 1. It sits right on the balance point, so nothing tips. The whole line just floats up $\\tfrac13$ everywhere.',
  },
  {
    label: 'The table',
    caption: 'Lift each dot by 1 and write down how far the line moved at every spot: that table is the **hat matrix** $P$. Its diagonal, how much a dot moves the line **at its own spot**, is that dot\'s **leverage**. They add up to $2$, the number of things the line can adjust (height and tilt).',
  },
  {
    label: 'Rate × distance',
    caption: 'Leverage is only a **rate**: how hard a dot *could* pull. The real pull is rate × how far the dot sits from the line made without it. Drag the right dot: at $y=2$ it sits on that line and pulls **0**; at $y=5$ it pulls $\\tfrac56 \\times 3 = 2.5$. Same leverage, very different pull. That pull is what **Cook\'s distance** measures.',
  },
]
const step = ref(0)

// --- geometry --------------------------------------------------------------
const W = 720
const H = 400
const X = [0, 1, 2]
const sx = linear([-0.6, 2.6], [70, W - 40])
const sy = linear([-1, 6], [H - 36, 24])

const BASE = [1, 1.5, 2]
const COOK_BASE = [0, 1, 2]
const ys = reactive([...BASE])
const lastLifted = ref(2)

function fit(y: number[]) {
  const ybar = (y[0]! + y[1]! + y[2]!) / 3
  const b1 = ((X[0]! - 1) * (y[0]! - ybar) + (X[2]! - 1) * (y[2]! - ybar)) / 2
  return { b0: ybar - b1, b1 }
}
const base = computed(() => (step.value === 4 ? COOK_BASE : BASE))
const now = computed(() => fit(ys))
const before = computed(() => fit(base.value))
const fittedNow = computed(() => X.map((x) => now.value.b0 + now.value.b1 * x))
const fittedBefore = computed(() => X.map((x) => before.value.b0 + before.value.b1 * x))
const moves = computed(() => X.map((_, i) => fittedNow.value[i]! - fittedBefore.value[i]!))
const lifts = computed(() => X.map((_, i) => ys[i]! - base.value[i]!))

// Hat matrix for x = 0, 1, 2 (rows: where you look, columns: which dot you lift).
const P = [
  [5 / 6, 1 / 3, -1 / 6],
  [1 / 3, 1 / 3, 1 / 3],
  [-1 / 6, 1 / 3, 5 / 6],
]

// Cook step: the line through dots 1 and 2 only (dot 3 removed): y = x.
const withoutThree = (x: number) => x
const gap = computed(() => ys[2]! - withoutThree(2))
const pull = computed(() => (5 / 6) * gap.value)

const line = (b0: number, b1: number) => {
  const x0 = -0.5
  const x1 = 2.5
  return { x1: sx(x0), y1: sy(b0 + b1 * x0), x2: sx(x1), y2: sy(b0 + b1 * x1) }
}

// --- steps drive the picture -------------------------------------------------
let tween: gsap.core.Tween | null = null
function setAll(vals: number[]) {
  tween?.kill()
  vals.forEach((v, i) => (ys[i] = v))
}
function animateLift(i: number, to: number, delay = 0.35) {
  tween?.kill()
  lastLifted.value = i
  tween = gsap.to(ys, { [i]: to, duration: 1.1, delay, ease: 'power2.inOut' })
}

watch(
  step,
  (s) => {
    if (s === 0) setAll(BASE)
    if (s === 1) { setAll(BASE); animateLift(2, BASE[2]! + 1) }
    if (s === 2) { setAll(BASE); animateLift(1, BASE[1]! + 1) }
    if (s === 3) { setAll(BASE); animateLift(0, BASE[0]! + 1) }
    if (s === 4) { setAll(COOK_BASE); animateLift(2, 5, 0.6) }
  },
)
onBeforeUnmount(() => tween?.kill())

// --- dragging ----------------------------------------------------------------
const svg = ref<SVGSVGElement>()
const dragging = ref<number | null>(null)
const canDrag = (i: number) => step.value !== 4 || i === 2

function toData(e: PointerEvent): number {
  const r = svg.value!.getBoundingClientRect()
  const py = ((e.clientY - r.top) / r.height) * H
  return Math.min(5.8, Math.max(-0.8, sy.invert(py)))
}
function down(i: number, e: PointerEvent) {
  if (!canDrag(i)) return
  tween?.kill()
  dragging.value = i
  lastLifted.value = i
  ;(e.target as Element).setPointerCapture(e.pointerId)
}
function move(e: PointerEvent) {
  if (dragging.value === null) return
  ys[dragging.value] = toData(e)
}
function up() {
  dragging.value = null
}

const fmt = (v: number) => (Math.abs(v) < 0.005 ? '0' : (v > 0 ? '+' : '−') + Math.abs(v).toFixed(2))
const onlyOneLifted = computed(() => lifts.value.filter((l) => Math.abs(l) > 0.01).length === 1)
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div>
      <svg
        ref="svg"
        :viewBox="`0 0 ${W} ${H}`"
        class="block w-full touch-none select-none"
        role="img"
        aria-label="Three points and their fitted line"
        @pointermove="move"
        @pointerup="up"
        @pointercancel="up"
      >
        <!-- axes -->
        <line :x1="sx(-0.6)" :x2="sx(2.6)" :y1="sy(0)" :y2="sy(0)" :stroke="SOFT" />
        <g v-for="x in X" :key="'t' + x">
          <line :x1="sx(x)" :x2="sx(x)" :y1="sy(-1)" :y2="sy(6)" :stroke="SOFT" stroke-dasharray="2 5" />
          <text :x="sx(x)" :y="H - 12" text-anchor="middle" class="lbl">x = {{ x }}</text>
        </g>
        <!-- balance point -->
        <path :d="`M ${sx(1) - 9} ${sy(-1) + 4} L ${sx(1)} ${sy(-1) - 10} L ${sx(1) + 9} ${sy(-1) + 4} Z`" :fill="SOFT" />
        <text :x="sx(1) + 14" :y="sy(-1)" class="lbl">balance point x̄ = 1</text>

        <!-- line before lifting (ghost) and now -->
        <line v-if="step !== 4" v-bind="line(before.b0, before.b1)" :stroke="GREY" stroke-width="1.5" stroke-dasharray="5 5" />
        <template v-if="step === 4">
          <line v-bind="line(0, 1)" :stroke="GREY" stroke-width="1.5" stroke-dasharray="5 5" />
          <text :x="sx(1.55)" :y="sy(1.55) + 22" text-anchor="middle" class="lbl">line without the right dot</text>
        </template>
        <line v-bind="line(now.b0, now.b1)" :stroke="accent" stroke-width="3" stroke-linecap="round" />

        <!-- how far the line moved at each spot -->
        <g v-if="step !== 4">
          <g v-for="(m, i) in moves" :key="'m' + i">
            <line
              v-if="Math.abs(m) > 0.02"
              :x1="sx(X[i]!) + 16" :x2="sx(X[i]!) + 16"
              :y1="sy(fittedBefore[i]!)" :y2="sy(fittedNow[i]!)"
              :stroke="accent" stroke-width="2" marker-end="url(#arrow)"
            />
            <text
              v-if="Math.abs(m) > 0.02"
              :x="i === 2 ? sx(X[i]!) - 8 : sx(X[i]!) + 26"
              :y="sy((fittedBefore[i]! + fittedNow[i]!) / 2) - 4"
              :text-anchor="i === 2 ? 'end' : 'start'"
              class="val" :fill="accent"
            >
              line {{ fmt(m) }}
              <tspan
                v-if="onlyOneLifted && Math.abs(lifts[lastLifted]!) > 0.05"
                :x="i === 2 ? sx(X[i]!) - 8 : sx(X[i]!) + 26" dy="17" class="sub" :fill="MUTE"
              >{{ fraction(m / lifts[lastLifted]!, 6) }} of the lift</tspan>
            </text>
          </g>
        </g>

        <!-- Cook: distance to the line without the dot, and the pull -->
        <g v-if="step === 4">
          <line :x1="sx(2) - 16" :x2="sx(2) - 16" :y1="sy(2)" :y2="sy(ys[2]!)" :stroke="ROSE" stroke-width="2" />
          <text :x="sx(2) - 24" :y="sy((2 + ys[2]!) / 2) + 4" text-anchor="end" class="val" :fill="ROSE">distance {{ gap.toFixed(2) }}</text>
          <line
            v-if="Math.abs(pull) > 0.05"
            :x1="sx(2) + 16" :x2="sx(2) + 16" :y1="sy(2)" :y2="sy(fittedNow[2]!)"
            :stroke="accent" stroke-width="2" marker-end="url(#arrow)"
          />
          <text :x="sx(2) + 24" :y="sy(2 + pull / 2) + 4" class="val" :fill="accent">pull {{ pull.toFixed(2) }}</text>
          <text :x="sx(-0.5)" :y="sy(5.6)" class="big" :fill="INK">
            pull = <tspan :fill="AMBER">5/6</tspan> × <tspan :fill="ROSE">{{ gap.toFixed(2) }}</tspan> = <tspan :fill="accent">{{ pull.toFixed(2) }}</tspan>
          </text>
        </g>

        <!-- the dots -->
        <g v-for="(x, i) in X" :key="'p' + i">
          <circle
            v-if="Math.abs(lifts[i]!) > 0.02 && step !== 4"
            :cx="sx(x)" :cy="sy(base[i]!)" r="6" fill="none" :stroke="GREY" stroke-width="1.5"
          />
          <circle
            :cx="sx(x)" :cy="sy(ys[i]!)" r="20" fill="transparent"
            :class="canDrag(i) ? 'cursor-grab' : ''"
            @pointerdown="down(i, $event)"
          />
          <circle :cx="sx(x)" :cy="sy(ys[i]!)" :r="dragging === i ? 10 : 8" :fill="INK" class="pointer-events-none transition-[r]" />
        </g>

        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" :fill="accent" />
          </marker>
        </defs>
      </svg>

      <!-- the P table -->
      <Transition name="fade">
        <div v-if="step === 3" class="flex flex-wrap items-center gap-x-10 gap-y-3 border-t border-black/5 px-5 py-4 sm:px-7">
          <table class="ptable">
            <thead>
              <tr>
                <th />
                <th v-for="j in 3" :key="j" :class="{ on: lastLifted === j - 1 }">lift {{ j }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, i) in P" :key="i">
                <th>at x={{ i }}</th>
                <td
                  v-for="(v, j) in row" :key="j"
                  :class="{ on: lastLifted === j, diag: i === j }"
                  :style="i === j ? { color: AMBER } : {}"
                >{{ fraction(v) }}</td>
              </tr>
            </tbody>
          </table>
          <div>
            <p class="t-small text-mute">Rows: where you look. Columns: which dot you lift by 1.</p>
            <p class="t-small mt-1 font-semibold" :style="{ color: AMBER }">Diagonal = leverage: 5/6 + 1/3 + 5/6 = 2</p>
            <p class="t-small mt-1 text-mute">Drag any dot to light up its column.</p>
          </div>
        </div>
      </Transition>
    </div>
  </SceneFrame>
</template>

<style scoped>
.lbl { font-size: 13px; fill: #86868b; }
.val { font-size: 14px; font-weight: 600; font-variant-numeric: tabular-nums; paint-order: stroke; stroke: white; stroke-width: 4px; }
.sub { font-size: 12.5px; font-weight: 500; }
.big { font-size: 20px; font-weight: 600; font-variant-numeric: tabular-nums; }
.ptable { border-collapse: collapse; font-variant-numeric: tabular-nums; font-size: 15px; }
.ptable th { font-weight: 500; color: #86868b; font-size: 12px; padding: 4px 8px; text-align: right; }
.ptable td { padding: 6px 10px; text-align: right; border-radius: 6px; transition: background 0.2s; }
.ptable td.on, .ptable th.on { background: color-mix(in srgb, var(--accent) 10%, transparent); }
.ptable td.diag { font-weight: 700; }
.fade-enter-active, .fade-leave-active { transition: opacity 0.3s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>

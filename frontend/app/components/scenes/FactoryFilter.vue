<script setup lang="ts">
/**
 * I9 · Bayes as filtering (OnHold, Worksheet 6.2). Thousands of pretend
 * factories with every dirtiness π. Inspect them all, keep only the ones
 * that showed what we saw, and the survivors ARE the posterior.
 */
import { AMBER, GREY, MUTE, SOFT, alpha } from '~/lib/scenes/palette'
import { betaPdf, linear, rng } from '~/lib/scenes/math'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'

const props = defineProps<{ accent: string }>()

const N = 6000
const INSPECT = 13
const BINS = 40
const SAFE = 0.1822

const seen = ref(1)
const seed = ref(7)

const steps = computed<SceneStep[]>(() => [
  {
    label: 'Pretend factories',
    caption: `Each dot is a pretend factory. Where it sits says **how dirty** it is: $\\pi$ = the chance one carcass is bad. We have no idea which kind ours is, so we spread ${N.toLocaleString()} factories **evenly** from clean (0) to filthy (1). That even spread is the **prior**.`,
  },
  {
    label: 'Inspect them all',
    caption: `Every factory checks ${INSPECT} carcasses. Dirty factories find lots of bad ones, clean ones find few. The coloured dots found exactly **${seen.value}**, the same as our real inspection.`,
  },
  {
    label: 'Keep the matches',
    caption: `Throw away every factory that didn't match what we saw. **Nobody moved and nobody changed.** We just looked only at the ones that could have given our result. The pile that's left is the **posterior**: mostly clean factories, because they're the ones likely to find only ${seen.value}.`,
  },
  {
    label: 'Is it safe?',
    caption: 'Call a factory safe if $\\pi \\le 0.18$. Before filtering, only 18% of factories were safe. **Among the matches**, far more are. That jump is what the observation taught us.',
  },
])
const step = ref(0)

// --- the factories -------------------------------------------------------------
interface Dot { pi: number; y: number; bin: number; x: number; py: number; a: number; tx: number; ty: number; ta: number }
let dots: Dot[] = []
/** Bumped whenever `dots` is rebuilt (it's a plain array, not reactive). */
const version = ref(0)

function makeDots() {
  const r = rng(seed.value)
  dots = Array.from({ length: N }, (_, i) => {
    const pi = (i + r()) / N
    let y = 0
    for (let k = 0; k < INSPECT; k++) if (r() < pi) y++
    return { pi, y, bin: Math.min(BINS - 1, Math.floor(pi * BINS)), x: 0, py: 0, a: 1, tx: 0, ty: 0, ta: 1 }
  })
  // Shuffle stacking order inside each bin so survivors aren't all on top.
  dots.sort(() => r() - 0.5)
  version.value++
}

const matches = computed(() => {
  void version.value
  return dots.filter((d) => d.y === seen.value).length
})
const safeBefore = computed(() => SAFE)
const safeAfter = computed(() => {
  void version.value
  const m = dots.filter((d) => d.y === seen.value)
  return m.length ? m.filter((d) => d.pi <= SAFE).length / m.length : 0
})

// --- layout ----------------------------------------------------------------------
const box = ref<HTMLDivElement>()
const canvas = ref<HTMLCanvasElement>()
const size = reactive({ w: 720, h: 380 })
const pad = { l: 28, r: 20, t: 46, b: 42 }

let pitch = 4
let cols = 3
let zoom = 1

function layout() {
  const plotW = size.w - pad.l - pad.r
  const plotH = size.h - pad.t - pad.b
  const binW = plotW / BINS
  const perBin = (N / BINS) * 1.12
  let best = 0
  for (let c = 1; c <= 8; c++) {
    const p = Math.min(binW / c, plotH / Math.ceil(perBin / c))
    if (p > best) { best = p; cols = c }
  }
  pitch = best

  const filtered = step.value >= 2
  const keep = (d: Dot) => d.y === seen.value
  const counts = new Array(BINS).fill(0)
  for (const d of dots) if (!filtered || keep(d)) counts[d.bin]++
  const maxRows = Math.max(1, ...counts.map((c) => Math.ceil(c / cols)))
  zoom = filtered ? Math.min(8, Math.max(1, (plotH * 0.82) / (maxRows * pitch))) : 1

  const fill = new Array(BINS).fill(0)
  const sxBin = linear([0, BINS], [pad.l, pad.l + plotW])
  for (const d of dots) {
    const visible = !filtered || keep(d)
    const k = visible ? fill[d.bin]++ : Math.floor(Math.random() * 40)
    const col = k % cols
    const row = Math.floor(k / cols)
    d.tx = sxBin(d.bin) + (col + 0.5) * (binW / cols)
    d.ty = visible ? size.h - pad.b - (row + 0.5) * pitch * zoom : size.h + 30
    d.ta = visible ? 1 : 0
  }
}

// --- drawing ---------------------------------------------------------------------
let raf = 0
let settled = false

function colourOf(d: Dot): string {
  if (step.value === 0) return GREY
  if (d.y === seen.value) return props.accent
  return alpha('#a1a1a6', 0.35)
}

function draw() {
  const c = canvas.value
  if (!c) return
  const ctx = c.getContext('2d')!
  const dpr = window.devicePixelRatio || 1
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, size.w, size.h)

  const plotW = size.w - pad.l - pad.r
  const sx = linear([0, 1], [pad.l, pad.l + plotW])

  // safe zone
  if (step.value === 3) {
    ctx.fillStyle = alpha(AMBER, 0.08)
    ctx.fillRect(sx(0), pad.t - 8, sx(SAFE) - sx(0), size.h - pad.b - pad.t + 8)
    ctx.strokeStyle = AMBER
    ctx.setLineDash([4, 4])
    ctx.beginPath(); ctx.moveTo(sx(SAFE), pad.t - 8); ctx.lineTo(sx(SAFE), size.h - pad.b); ctx.stroke()
    ctx.setLineDash([])
  }

  // dots
  let moving = false
  const r = Math.max(0.9, pitch * 0.4)
  for (const d of dots) {
    d.x += (d.tx - d.x) * 0.14
    d.py += (d.ty - d.py) * 0.14
    d.a += (d.ta - d.a) * 0.14
    if (Math.abs(d.tx - d.x) + Math.abs(d.ty - d.py) > 0.3 || Math.abs(d.ta - d.a) > 0.01) moving = true
    if (d.a < 0.02) continue
    ctx.globalAlpha = d.a
    ctx.fillStyle = colourOf(d)
    ctx.beginPath()
    ctx.arc(d.x, d.py, r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  // posterior curve over the survivors
  if (step.value >= 2) {
    const a = seen.value + 1
    const b = INSPECT - seen.value + 1
    const rowsPerUnitPdf = (matches.value / BINS) / cols * pitch * zoom
    ctx.strokeStyle = props.accent
    ctx.lineWidth = 2.5
    ctx.beginPath()
    for (let i = 0; i <= 200; i++) {
      const x = i / 200
      const y = size.h - pad.b - betaPdf(Math.min(0.999, Math.max(0.001, x)), a, b) * rowsPerUnitPdf
      i ? ctx.lineTo(sx(x), Math.max(pad.t - 20, y)) : ctx.moveTo(sx(x), y)
    }
    ctx.stroke()
  }

  // axis
  ctx.strokeStyle = SOFT
  ctx.lineWidth = 1
  ctx.beginPath(); ctx.moveTo(pad.l, size.h - pad.b + 0.5); ctx.lineTo(pad.l + plotW, size.h - pad.b + 0.5); ctx.stroke()
  ctx.fillStyle = MUTE
  ctx.font = '12px -apple-system, Inter, sans-serif'
  ctx.textAlign = 'center'
  for (const t of [0, 0.25, 0.5, 0.75, 1]) ctx.fillText(String(t), sx(t), size.h - pad.b + 17)
  ctx.fillText('how dirty the factory is (π)', pad.l + plotW / 2, size.h - 6)

  settled = !moving
  raf = settled ? 0 : requestAnimationFrame(draw)
}

function kick() {
  if (!raf) raf = requestAnimationFrame(draw)
}

function resize() {
  const el = box.value
  const c = canvas.value
  if (!el || !c) return
  size.w = el.clientWidth
  size.h = Math.max(300, Math.min(420, size.w * 0.52))
  const dpr = window.devicePixelRatio || 1
  c.width = size.w * dpr
  c.height = size.h * dpr
  c.style.height = `${size.h}px`
  layout()
  kick()
}

let ro: ResizeObserver | null = null
onMounted(() => {
  makeDots()
  resize()
  for (const d of dots) { d.x = d.tx; d.py = d.ty; d.a = d.ta }
  ro = new ResizeObserver(resize)
  if (box.value) ro.observe(box.value)
  kick()
})
onBeforeUnmount(() => {
  ro?.disconnect()
  cancelAnimationFrame(raf)
})

watch([step, seen], () => { layout(); kick() })
function runAgain() {
  seed.value++
  makeDots()
  layout()
  for (const d of dots) { d.x = d.tx; d.py = size.h + 20; d.a = 0 }
  kick()
}
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div ref="box" class="relative">
      <canvas ref="canvas" class="block w-full" role="img" aria-label="Pretend factories filtered by what we saw" />

      <div class="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-2 px-5 pt-3 sm:px-7">
        <div class="pointer-events-auto flex flex-wrap items-center gap-1.5 text-[13px] text-mute">
          We found
          <button
            v-for="k in 6" :key="k"
            class="chip" :class="{ on: seen === k - 1 }"
            :style="seen === k - 1 ? { background: accent, color: 'white' } : {}"
            @click="seen = k - 1"
          >{{ k - 1 }}</button>
          bad out of {{ INSPECT }}
        </div>
        <div class="text-right text-[13px] tabular-nums text-mute">
          <template v-if="step < 2">{{ N.toLocaleString() }} factories</template>
          <template v-else><span :style="{ color: accent }" class="font-semibold">{{ matches }}</span> of {{ N.toLocaleString() }} match</template>
          <div v-if="step === 3" class="mt-0.5 font-semibold" :style="{ color: AMBER }">
            safe: {{ Math.round(safeBefore * 100) }}% before → {{ Math.round(safeAfter * 100) }}% after
          </div>
          <button class="pointer-events-auto ml-auto mt-1 block underline decoration-black/20 underline-offset-2 hover:text-ink" @click="runAgain">Run again</button>
        </div>
      </div>
    </div>
  </SceneFrame>
</template>

<style scoped>
.chip {
  min-width: 1.6rem;
  height: 1.6rem;
  border-radius: 999px;
  background: var(--color-fill);
  color: var(--color-ink);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  transition: background 0.15s;
}
.chip:hover:not(.on) { background: #e8e8ed; }
</style>

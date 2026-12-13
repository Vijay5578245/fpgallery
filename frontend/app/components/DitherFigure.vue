<script setup lang="ts">
/**
 * A concept's figure as a lit screen: square dots on black, sized by how much
 * light the figure has there and tinted with the room's glow, the same
 * halftone the gallery cards use (lib/gallery/shaders.ts). Hover (or tap) and
 * it resolves cell by cell into the figure itself, each cell flashing as it
 * turns while a few bright pixels peel away and drift up.
 */
import { hexToRgb } from '~/lib/color'

const props = defineProps<{ src: string; glow: string; alt: string }>()

const ROWS = 64
const BASE = [0.03, 0.03, 0.035] // near-black: the one bold dark panel on the white page
const RESOLVE_SECONDS = 0.7

const canvas = ref<HTMLCanvasElement>()
const wrap = ref<HTMLElement>()
const aspect = ref(16 / 10)
const resolved = ref(false)

let ctx: CanvasRenderingContext2D | null = null
let crisp: HTMLCanvasElement | null = null
let cells: { v: number; rgb: string; h: number; peel: boolean }[] = []
let cols = 0
let r = 0 // how resolved, 0..1
let raf = 0
let last = 0
let reduced = false
let particles: { x: number; y: number; vx: number; vy: number; life: number; rgb: string }[] = []
const spawned = new Set<number>()

const luma = (c: number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453
  return s - Math.floor(s)
}
const css = (c: number[]) => `rgb(${c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255)).join(' ')})`

/** Paper to screen: flip how light each colour is but keep its hue, then lay it on the screen's black. */
function onScreen(c: number[]) {
  const k = 1 - 2 * luma(c)
  return c.map((v, i) => BASE[i]! + Math.min(1, Math.max(0, (v + k) * 1.15)) * (1 - BASE[i]!))
}

async function build() {
  const img = new Image()
  img.decoding = 'async'
  img.src = props.src
  await img.decode()
  aspect.value = img.naturalWidth / img.naturalHeight

  // The figure itself, flipped onto the screen (what each cell resolves into).
  crisp = document.createElement('canvas')
  crisp.width = img.naturalWidth
  crisp.height = img.naturalHeight
  const cx = crisp.getContext('2d')!
  cx.fillStyle = '#fff'
  cx.fillRect(0, 0, crisp.width, crisp.height)
  cx.drawImage(img, 0, 0)
  const full = cx.getImageData(0, 0, crisp.width, crisp.height)
  const d = full.data
  for (let i = 0; i < d.length; i += 4) {
    const s = onScreen([d[i]! / 255, d[i + 1]! / 255, d[i + 2]! / 255])
    d[i] = s[0]! * 255
    d[i + 1] = s[1]! * 255
    d[i + 2] = s[2]! * 255
  }
  cx.putImageData(full, 0, 0)

  // One averaged colour per cell: scale the flipped figure down to the grid.
  cols = Math.round(ROWS * aspect.value)
  const grid = document.createElement('canvas')
  grid.width = cols
  grid.height = ROWS
  const gx = grid.getContext('2d')!
  gx.imageSmoothingQuality = 'high'
  gx.drawImage(crisp, 0, 0, cols, ROWS)
  const g = gx.getImageData(0, 0, cols, ROWS).data
  const glow = hexToRgb(props.glow)
  const lb = luma(BASE)
  cells = []
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4
      const avg = [g[i]! / 255, g[i + 1]! / 255, g[i + 2]! / 255]
      // Thin lines average to little light; lift them so a one-pixel curve still draws.
      const v = Math.pow(Math.min(1, Math.max(0, ((luma(avg) - lb) / (1 - lb)) * 1.8)), 0.7)
      // Lit dots: the figure's own hue where it has one, the room's glow where it's grey, white at the brightest.
      const chroma = Math.max(...avg) - Math.min(...avg)
      const tint = avg.map((c, k) => glow[k]! + (c / Math.max(0.001, luma(avg)) * 0.6 - glow[k]!) * Math.min(1, chroma * 3))
      const rgb = tint.map((c) => c + (1 - c) * Math.max(0, v - 0.75) * 2.4)
      cells.push({ v, rgb: css(rgb), h: hash(x, y + 17), peel: v > 0.45 && hash(x + 3, y) < 0.25 })
    }
  }
  resize()
}

function resize() {
  const c = canvas.value
  if (!c || !cols) return
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  c.width = Math.round(c.clientWidth * dpr)
  c.height = Math.round(c.clientHeight * dpr)
  ctx = c.getContext('2d')
  draw()
}

function draw() {
  const c = canvas.value
  if (!ctx || !c || !crisp) return
  const W = c.width
  const H = c.height
  const cw = W / cols
  const ch = H / ROWS
  ctx.fillStyle = css(BASE)
  ctx.fillRect(0, 0, W, H)
  const glow = props.glow
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < cols; x++) {
      const cell = cells[y * cols + x]!
      const turned = Math.min(1, Math.max(0, (r * 1.06 - cell.h) / 0.06))
      if (turned > 0) {
        const sx = (x / cols) * crisp.width
        const sy = (y / ROWS) * crisp.height
        ctx.drawImage(crisp, sx, sy, crisp.width / cols + 0.5, crisp.height / ROWS + 0.5, x * cw, y * ch, cw + 0.5, ch + 0.5)
        const flash = 1 - Math.abs(turned * 2 - 1)
        if (flash > 0.02) {
          ctx.globalAlpha = flash * 0.35
          ctx.fillStyle = glow
          ctx.fillRect(x * cw, y * ch, cw + 0.5, ch + 0.5)
          ctx.globalAlpha = 1
        }
      }
      if (turned < 1 && cell.v > 0.06) {
        // Square dot, its area in step with the light at this cell.
        const s = Math.sqrt(cell.v) * 0.8 * Math.min(cw, ch)
        ctx.globalAlpha = 1 - turned
        ctx.fillStyle = cell.rgb
        ctx.fillRect(x * cw + (cw - s) / 2, y * ch + (ch - s) / 2, s, s)
        ctx.globalAlpha = 1
      }
    }
  }
  // Peeling pixels.
  for (const p of particles) {
    const s = Math.min(cw, ch) * 0.7 * p.life
    ctx.globalAlpha = p.life
    ctx.fillStyle = p.rgb
    ctx.fillRect(p.x * W - s / 2, p.y * H - s / 2, s, s)
  }
  ctx.globalAlpha = 1
}

function frame(t: number) {
  const dt = last ? Math.min(0.05, (t - last) / 1000) : 0
  last = t
  const target = resolved.value ? 1 : 0
  const was = r
  r = reduced ? target : r + Math.sign(target - r) * Math.min(Math.abs(target - r), dt / RESOLVE_SECONDS)
  // Cells turning this frame shed a pixel or two.
  if (!reduced && r > was) {
    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i]!
      if (cell.peel && !spawned.has(i) && r * 1.06 > cell.h) {
        spawned.add(i)
        const x = i % cols
        const y = Math.floor(i / cols)
        particles.push({ x: (x + 0.5) / cols, y: (y + 0.5) / ROWS, vx: (hash(x, y) - 0.5) * 0.05, vy: -0.06 - hash(y, x) * 0.08, life: 1, rgb: cell.rgb })
      }
    }
  }
  if (r === 0) spawned.clear()
  for (const p of particles) {
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.life -= dt / 0.9
  }
  particles = particles.filter((p) => p.life > 0)
  draw()
  if (r !== target || particles.length) raf = requestAnimationFrame(frame)
  else { raf = 0; last = 0 }
}

// Keyboard focus resolves it; a mouse click focuses it too, which shouldn't count.
let focused = false
function onFocus(e: FocusEvent) {
  focused = (e.target as HTMLElement).matches(':focus-visible')
  if (focused) setResolved(true)
}
function onBlur() {
  if (focused) setResolved(false)
  focused = false
}

function setResolved(v: boolean) {
  resolved.value = v
  if (!raf) raf = requestAnimationFrame(frame)
}

async function load() {
  try {
    await build()
  } catch {
    cells = [] // the image failed; the panel stays a plain dark screen
    cols = 0
  }
}

let ro: ResizeObserver | null = null
onMounted(() => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ro = new ResizeObserver(() => resize())
  if (wrap.value) ro.observe(wrap.value)
  load()
})
watch(() => [props.src, props.glow], () => {
  r = 0
  particles = []
  spawned.clear()
  load()
})
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  ro?.disconnect()
})
</script>

<template>
  <!-- Hover, tap, or focus with the keyboard (Enter/Space toggles) to bring it into focus. -->
  <figure
    ref="wrap"
    class="dither"
    tabindex="0"
    role="button"
    :aria-pressed="resolved"
    :aria-label="`${alt}. Press to bring it into focus.`"
    :style="{ aspectRatio: String(aspect) }"
    @pointerenter="(e) => e.pointerType === 'mouse' && setResolved(true)"
    @pointerleave="(e) => e.pointerType === 'mouse' && !focused && setResolved(false)"
    @click="(e) => (e as PointerEvent).pointerType !== 'mouse' && setResolved(!resolved)"
    @focus="onFocus"
    @blur="onBlur"
    @keydown.enter.prevent="setResolved(!resolved)"
    @keydown.space.prevent="setResolved(!resolved)"
  >
    <canvas ref="canvas" aria-hidden="true" class="size-full" />
  </figure>
</template>

<style scoped>
.dither {
  position: relative;
  overflow: hidden;
  width: 100%;
  max-height: 70vh;
  border-radius: var(--radius-card);
  background: #08080a;
  box-shadow: 0 20px 50px -28px rgb(0 0 0 / 0.5);
  cursor: crosshair;
}
.dither:focus-visible {
  outline: 2px solid var(--color-link);
  outline-offset: 4px;
}
canvas {
  display: block;
}
</style>

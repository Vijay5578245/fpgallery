<script setup lang="ts">
/**
 * The travel bar: a short pill on a hairline at the right edge. Drag it (or
 * use the arrow keys) to walk along a room's corridor or line; scrolling moves
 * it too. It shows where the camera is *headed*, not where it is, so it never
 * lags behind the pointer or snaps back when you let go.
 *
 * The engine calls draw() every frame (no reactivity in the hot path); the
 * bar reports where the user wants to go with `travel`.
 */
import type { FrameOverlay } from '~/lib/gallery/engine'

const emit = defineEmits<{ travel: [fraction: number] }>()

const THUMB_PX = 56
/** Seconds for the pill to glide most of the way to a new spot after a scroll. */
const GLIDE_SECONDS = 0.12
const KEY_STEPS: Record<string, number> = { ArrowDown: 0.1, PageDown: 0.25, ArrowUp: -0.1, PageUp: -0.25 }

const track = ref<HTMLElement>()
const thumb = ref<HTMLElement>()
const shown = ref(false)
const dragging = ref(false)
/** For screen readers: where the camera is headed, 0..100. Updated only when it changes by a whole step. */
const valueNow = ref(0)

let headed = 0
let drawnAt = 0
let dragFraction = 0
let lastFrame = 0
let lastY = ''

function draw(t: FrameOverlay['travel']) {
  const now = performance.now()
  const dt = Math.min(0.1, (now - lastFrame) / 1000)
  lastFrame = now
  if (t.shown && !shown.value) drawnAt = t.fraction // reappearing: start where it belongs
  if (shown.value !== t.shown) shown.value = t.shown
  headed = t.fraction
  const percent = Math.round(headed * 100)
  if (percent !== valueNow.value) valueNow.value = percent

  drawnAt = dragging.value ? dragFraction : drawnAt + (headed - drawnAt) * (1 - Math.exp(-dt / GLIDE_SECONDS))
  const el = thumb.value
  const bar = track.value
  if (!el || !bar) return
  const y = (drawnAt * (bar.clientHeight - THUMB_PX)).toFixed(1)
  if (y !== lastY) {
    lastY = y
    el.style.transform = `translate3d(0, ${y}px, 0)`
  }
}
defineExpose({ draw })

function fromPointer(e: PointerEvent) {
  const r = track.value!.getBoundingClientRect()
  dragFraction = Math.min(1, Math.max(0, (e.clientY - r.top - THUMB_PX / 2) / (r.height - THUMB_PX)))
  emit('travel', dragFraction)
}

function onDown(e: PointerEvent) {
  dragging.value = true
  track.value!.setPointerCapture(e.pointerId)
  fromPointer(e)
}

function onMove(e: PointerEvent) {
  if (dragging.value) fromPointer(e)
}

function onUp(e: PointerEvent) {
  if (dragging.value && e.type === 'pointerup') fromPointer(e) // end exactly where it was let go
  dragging.value = false
}

function onKey(e: KeyboardEvent) {
  const step = KEY_STEPS[e.key]
  if (step !== undefined) emit('travel', Math.min(1, Math.max(0, headed + step)))
  else if (e.key === 'Home') emit('travel', 0)
  else if (e.key === 'End') emit('travel', 1)
  else return
  e.preventDefault()
}
</script>

<template>
  <div
    ref="track"
    class="travel"
    :class="{ 'is-shown': shown, 'is-dragging': dragging }"
    role="slider"
    aria-orientation="vertical"
    aria-label="Walk along the path"
    :aria-valuenow="valueNow"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-valuetext="`${valueNow}% of the way along`"
    :aria-hidden="!shown"
    :tabindex="shown ? 0 : -1"
    @pointerdown="onDown"
    @pointermove="onMove"
    @pointerup="onUp"
    @pointercancel="onUp"
    @keydown="onKey"
  >
    <span class="travel-track" />
    <span ref="thumb" class="travel-thumb" :style="{ height: `${THUMB_PX}px` }" />
  </div>
</template>

<style scoped>
.travel {
  position: absolute;
  right: 16px;
  top: 50%;
  height: min(380px, 46vh);
  width: 32px;
  margin-top: calc(min(380px, 46vh) / -2);
  display: flex;
  justify-content: center;
  cursor: grab;
  touch-action: none;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.4s ease;
}
.travel.is-shown {
  opacity: 1;
  pointer-events: auto;
}
.travel.is-dragging {
  cursor: grabbing;
}
.travel:focus-visible {
  outline: none;
}
.travel-track {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: rgb(0 0 0 / 0.12);
}
/* The pill: dark like the pointer tag, a little wider while you hold or hover it. */
.travel-thumb {
  position: absolute;
  top: 0;
  width: 6px;
  border-radius: 999px;
  background: var(--color-ink);
  opacity: 0.9;
  transition: width 0.3s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s ease;
  will-change: transform;
}
.travel:hover .travel-thumb,
.travel.is-dragging .travel-thumb,
.travel:focus-visible .travel-thumb {
  width: 8px;
  opacity: 1;
}
.travel:focus-visible .travel-thumb {
  outline: 2px solid var(--color-link);
  outline-offset: 4px;
}
@media (min-width: 640px) {
  .travel {
    right: 52px;
  }
}
</style>

<script setup lang="ts">
/**
 * A black pill that trails the pointer: springs in and out, and follows
 * on a spring rather than sticking, so it feels attached but not rigid.
 * Its text only changes while it's showing, so it never switches mid-fade-out.
 */
import gsap from 'gsap'
import { Spring } from '~/lib/gallery/spring'

const props = defineProps<{ show: boolean }>()

const el = ref<HTMLElement>()
const x = new Spring(0, { duration: 0.3 })
const y = new Spring(0, { duration: 0.3 })
const shown = new Spring(0, { duration: 0.35, bounce: 0.18 })
const pointer = { x: 0, y: 0 }
let running = false

function track(e: PointerEvent) {
  pointer.x = e.clientX
  pointer.y = e.clientY
}

function tick(_time: number, deltaMs: number) {
  const dt = Math.min(deltaMs, 100) / 1000
  x.target = pointer.x + 14
  y.target = pointer.y + 20
  const px = x.step(dt)
  const py = y.step(dt)
  const v = shown.step(dt)
  if (el.value) {
    el.value.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) scale(${(0.9 + 0.1 * v).toFixed(3)})`
    el.value.style.opacity = String(Math.max(0, Math.min(1, v)))
  }
  if (shown.target === 0 && shown.settled) {
    gsap.ticker.remove(tick)
    running = false
  }
}

watch(
  () => props.show,
  (on) => {
    if (on && shown.value < 0.01) {
      // Appear where the pointer is, not fly in from where it last was.
      x.snap(pointer.x + 14)
      y.snap(pointer.y + 20)
    }
    shown.target = on ? 1 : 0
    if (!running) {
      gsap.ticker.add(tick)
      running = true
    }
  },
)

onMounted(() => window.addEventListener('pointermove', track, { passive: true }))
onBeforeUnmount(() => {
  window.removeEventListener('pointermove', track)
  gsap.ticker.remove(tick)
})
</script>

<template>
  <div ref="el" class="pointer-tag" aria-hidden="true"><slot /></div>
</template>

<style scoped>
.pointer-tag {
  position: absolute;
  left: 0;
  top: 0;
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 0.8rem 0.5rem 0.9rem;
  border-radius: 999px;
  /* A solid black pill: the label reads first over the light cards. */
  background: rgb(29 29 31 / 0.94);
  box-shadow: 0 6px 20px rgb(0 0 0 / 0.18);
  color: #ffffff;
  font-size: 13px;
  font-weight: 500;
  letter-spacing: -0.006em;
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
  transform-origin: 0 0;
  will-change: transform, opacity;
}
</style>

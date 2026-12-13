<script setup lang="ts">
/**
 * The persistent stage: the one WebGL canvas plus the DOM that takes part in
 * its transitions (hub labels, room/group titles, the travel bar, the opened
 * card's text, the pointer tag).
 *
 * It lives in app.vue, outside <NuxtPage>, so navigating never unmounts it.
 * The pages under / and /s/** are empty; the route is the state (see
 * lib/gallery/routes.ts), and this component hands it to the engine.
 */
import gsap from 'gsap'
import type { ConceptCard } from '~/utils/api'
import { ROOMS, conceptCount, findRoom, galleryTree, ideas, placeOfConcept, type RoomDef } from '~/lib/gallery/config'
import { SpacesEngine, type FrameOverlay, type HoverTarget, type Phase } from '~/lib/gallery/engine'
import { HUB_HEADLINE_GAP, type Rect } from '~/lib/gallery/geometry'
import { explanationUrl, urlOf, viewOf, type View } from '~/lib/gallery/routes'
import GalleryNav from './GalleryNav.vue'
import PointerTag from './PointerTag.vue'
import TravelBar from './TravelBar.vue'

const router = useRouter()

const root = ref<HTMLDivElement>()
const host = ref<HTMLDivElement>()
const hubChrome = ref<HTMLDivElement>()
const spaceChrome = ref<HTMLDivElement>()
const panel = ref<HTMLElement>()
const travelBar = ref<InstanceType<typeof TravelBar>>()

const phase = ref<Phase>('hub')
const hoveredBox = ref<string | null>(null)
const boxes = ref<Record<string, Rect>>({})
const concepts = shallowRef(new Map<string, ConceptCard>())
const apiError = ref(false)
/** This device can't run the WebGL gallery: show it as plain links instead. */
const noWebGL = ref(false)

// ---- Route ↔ view --------------------------------------------------------------

const view = computed(() => viewOf(router.currentRoute.value.path, router.currentRoute.value.query))

// The level whose titles show: the routed one, or (while fading back to the hub) the last one.
const shownPath = ref<string[]>([ROOMS[0]!.id])
watch(view, (v) => { if (v.kind === 'space') shownPath.value = v.path }, { immediate: true })
const room = computed<RoomDef>(() => findRoom(shownPath.value[0]) ?? ROOMS[0]!)
const group = computed(() => room.value.groups.find((g) => g.id === shownPath.value[1]) ?? null)
const concept = computed<ConceptCard | null>(() => {
  const v = view.value
  return v.kind === 'space' && v.concept ? concepts.value.get(v.concept) ?? null : null
})

let engine: SpacesEngine | null = null

/** Start the motion first, then update the URL (so nothing async sits between a click and the motion). */
function go(path: string[], concept: string | null = null, replace = false) {
  engine?.goTo(path.length ? { kind: 'space', path, concept } : { kind: 'hub' })
  const url = urlOf(path, concept)
  if (window.history.state?.back === url) router.back()
  else if (replace) router.replace(url)
  else router.push(url)
}

/** Close button and Esc: one level up (opened card → group → room → hub). */
function goUp() {
  const v = view.value
  if (v.kind !== 'space') return
  if (v.concept) go(v.path, null, true)
  else go(v.path.slice(0, -1))
}

function openConcept(slug: string) {
  const v = view.value
  if (v.kind !== 'space') return
  engine?.goTo({ ...v, concept: slug })
  router.push(urlOf(v.path, slug))
}

const openExplanation = (slug: string) => router.push(explanationUrl(slug))

function onKey(e: KeyboardEvent) {
  if (view.value.kind === 'page') return // an explanation page handles its own keys
  // Keyboard twin of clicking the opened picture.
  if (e.key === 'Enter' && concept.value && !(e.target as HTMLElement | null)?.closest('a, button, input, textarea, [role="slider"]')) {
    openExplanation(concept.value.slug)
  } else if (e.key === 'Escape') goUp()
}

// ---- Per-frame overlay (box outlines and the travel bar, written straight to the DOM) ------

const outlineEls = new Map<string, SVGPolygonElement>()
const lastOutline = new Map<string, string>()
const keepOutline = (key: string) => (el: unknown) => {
  if (el) outlineEls.set(key, el as SVGPolygonElement)
  else outlineEls.delete(key)
}

function drawOverlay(f: FrameOverlay) {
  travelBar.value?.draw(f.travel)
  for (const o of f.outlines) {
    const el = outlineEls.get(o.key)
    if (!el) continue
    let pts = ''
    for (let i = 0; i < o.poly.length; i += 2) pts += `${o.poly[i]!.toFixed(1)},${o.poly[i + 1]!.toFixed(1)} `
    const state = `${pts}|${o.opacity.toFixed(3)}`
    if (lastOutline.get(o.key) === state) continue
    lastOutline.set(o.key, state)
    el.setAttribute('points', pts)
    el.style.opacity = String(o.opacity)
  }
}

// ---- Pointer tag: what's under the pointer while browsing, "Open explanation" over the opened card --
// A concept shows its number and title (I-02 · Law of Large Numbers); a picture its group and size (Testing · 5 ideas).

const overOpenCard = ref(false)
const hoveredCard = ref<HoverTarget | null>(null)
const tagShows = computed(() => overOpenCard.value || !!hoveredCard.value)
const tagCard = ref<{ lead?: string; title: string; trail?: string } | null>(null)
watch(hoveredCard, (target) => {
  if (target?.kind === 'concept') {
    const c = concepts.value.get(target.slug)
    const place = placeOfConcept(target.slug)
    if (c && place) tagCard.value = { lead: `${place.room.prefix}-${pad(place.number)}`, title: c.title }
  } else if (target?.kind === 'level') {
    const g = findRoom(target.path[0])?.groups.find((x) => x.id === target.path[1])
    if (g) tagCard.value = { title: g.label, trail: ideas(g.concepts.length) }
  }
  // null: keep the last text while the tag fades out
})

// ---- Engine --------------------------------------------------------------------

/** An unknown room, or a gallery URL too broken to read, has nothing to show: back to the hub. */
const known = (v: View) => {
  if (v.kind === 'space') return !!findRoom(v.path[0])
  return v.kind === 'page' || router.currentRoute.value.path === '/'
}

function startEngine(): SpacesEngine | null {
  try {
    return new SpacesEngine(host.value!, { hub: hubChrome.value!, space: spaceChrome.value! }, galleryTree(), {
      onLayout: (list) => (boxes.value = Object.fromEntries(list.map((b) => [b.key, b.rect]))),
      onHover: (key) => (hoveredBox.value = key),
      onFrame: drawOverlay,
      onPhase: (p) => (phase.value = p),
      onOpenLevel: (path) => go(path),
      onOpenConcept: openConcept,
      onExplanation: openExplanation,
      onOpenCardHover: (on) => (overOpenCard.value = on),
      onCardHover: (target) => (hoveredCard.value = target),
    })
  } catch (err) {
    console.warn('WebGL is not available; showing the gallery as links.', err)
    noWebGL.value = true
    return null
  }
}

onMounted(async () => {
  window.addEventListener('keydown', onKey)
  if (!known(view.value)) router.replace('/')

  engine = startEngine()
  if (engine) {
    if (import.meta.dev) (window as unknown as { __fpg: SpacesEngine }).__fpg = engine
    engine.goTo(view.value)
  }
  watch(view, (v, old) => {
    if (!known(v)) return void router.replace('/')
    // Back from a page (an explanation): fade the stage in while the camera pulls back.
    if (old.kind === 'page' && v.kind !== 'page' && root.value) {
      gsap.fromTo(root.value, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power2.out' })
    }
    engine?.goTo(v)
  })

  try {
    const all = await $fetch<ConceptCard[]>('/api/concepts')
    concepts.value = new Map(all.map((c) => [c.slug, c]))
    await engine?.load(concepts.value)
  } catch (err) {
    console.error(err)
    apiError.value = true
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  engine?.destroy()
  engine = null
})

// Slide the concept text up from behind its masks each time one opens.
watch(concept, async (c) => {
  if (!c) return
  await nextTick()
  const lines = panel.value?.querySelectorAll('.mask-line > span')
  if (lines?.length) gsap.fromTo(lines, { yPercent: 110 }, { yPercent: 0, duration: 0.9, delay: 0.25, stagger: 0.06, ease: 'expo.out' })
})

// ---- Optional frame-time readout: add ?fps to any gallery URL ---------------
const showFps = computed(() => 'fps' in router.currentRoute.value.query)
const fps = ref('')
let fpsTimer: ReturnType<typeof setInterval> | undefined
watch(showFps, (on) => {
  clearInterval(fpsTimer)
  if (!on) return
  fpsTimer = setInterval(() => {
    const s = engine?.stats(120)
    if (s) fps.value = `${s.fps.toFixed(0)} fps · p95 ${s.p95.toFixed(1)} ms · max ${s.max.toFixed(1)} ms`
  }, 500)
}, { immediate: true })
onBeforeUnmount(() => clearInterval(fpsTimer))

// ---- Template helpers ------------------------------------------------------------

const pad = (n: number) => String(n).padStart(2, '0')
/** The level's own title and hint give way to an opened concept, and stay hidden while a page is up. */
const introHidden = computed(() => !!concept.value || view.value.kind === 'page')
const inside = computed(() => phase.value === 'inside')
const titleKey = computed(() => shownPath.value.slice(0, 2).join('/'))
const hint = computed(() =>
  group.value
    ? 'Click a picture to open it.'
    : `${room.value.layout === 'corridor' ? 'Scroll to walk the corridor.' : 'Scroll to follow the line.'} Click a picture to step inside.`,
)
const closeLabel = computed(() =>
  concept.value ? 'Close this concept (Esc)' : group.value ? `Back to ${room.value.label} (Esc)` : 'Back to all rooms (Esc)',
)
const conceptPlace = computed(() => (concept.value ? placeOfConcept(concept.value.slug) : null))
const headlineStyle = computed(() => {
  const first = boxes.value[ROOMS[0]!.id]
  return first ? { top: `${first.y0 - HUB_HEADLINE_GAP + 6}px`, transform: 'translateY(-100%)' } : { top: '48px' }
})
</script>

<template>
  <div ref="root" class="fixed inset-0 select-none bg-paper" :class="view.kind === 'page' ? 'invisible pointer-events-none' : ''">
    <div ref="host" class="absolute inset-0" />

    <!-- Box outlines: the entered one grows with its window and fades only near the end -->
    <svg class="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
      <polygon
        v-for="r in ROOMS"
        :key="r.id"
        :ref="keepOutline(r.id)"
        fill="none"
        stroke-width="1"
        vector-effect="non-scaling-stroke"
        class="transition-[stroke] duration-300"
        :stroke="(phase === 'hub' ? hoveredBox === r.id : shownPath[0] === r.id) ? 'rgb(0 0 0 / 0.1)' : 'rgb(0 0 0 / 0)'"
      />
    </svg>

    <!-- Hub: faded out as you step into a room -->
    <div ref="hubChrome" class="pointer-events-none absolute inset-0" :inert="phase !== 'hub'">
      <!-- The headline sits on top of the boxes (placed with them), so the two read as one block -->
      <h1 class="t-hero absolute left-4 right-4 text-ink sm:left-10" :style="headlineStyle">Statistics, from first principles.</h1>

      <template v-for="r in ROOMS" :key="r.id">
        <!-- Labels never take the pointer (the canvas hit-tests), so moving over one doesn't leave the box. -->
        <button
          v-if="boxes[r.id]"
          class="tile-label"
          :style="{ left: `${boxes[r.id]!.x0 + 24}px`, top: `${boxes[r.id]!.y1 - 22}px` }"
          :aria-label="`Enter ${r.label}`"
          @click="go([r.id])"
        >
          <span class="t-headline text-ink sm:text-[28px]">{{ r.label }}</span>
          <span class="t-small mt-1 text-mute">{{ r.course }}, {{ conceptCount(r) }} concepts</span>
          <span class="tile-pill" :class="{ 'is-on': hoveredBox === r.id }">
            Explore
            <svg viewBox="0 0 8 14" class="h-[9px] w-[5px]" aria-hidden="true">
              <path d="M1.5 1.5L6.5 7l-5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </span>
        </button>
      </template>
    </div>

    <!-- Inside a room or group: faded in at the end of stepping into a room -->
    <div ref="spaceChrome" class="pointer-events-none absolute inset-0 opacity-0" :inert="phase === 'hub'">
      <div class="absolute left-4 top-5 transition-opacity duration-500 sm:left-10 sm:top-8" :class="introHidden ? 'opacity-0' : 'opacity-100'">
        <Transition name="title" mode="out-in">
          <div :key="titleKey">
            <template v-if="group">
              <h1 class="t-title text-ink">{{ group.label }}</h1>
              <p class="t-small mt-2 text-mute">{{ ideas(group.concepts.length) }} in {{ room.label }}</p>
            </template>
            <template v-else>
              <h1 class="t-title text-ink">{{ room.label }}</h1>
              <p class="t-small mt-2 max-w-xs text-mute">{{ room.course }}. {{ room.tagline }}</p>
            </template>
          </div>
        </Transition>
      </div>

      <button class="close-btn absolute right-4 top-4 sm:right-8 sm:top-7" :class="{ 'pointer-events-auto': inside }" :aria-label="closeLabel" @click="goUp()">
        <svg viewBox="0 0 16 16" class="size-3.5" aria-hidden="true"><path d="M3.5 3.5l9 9m0-9l-9 9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg>
      </button>

      <TravelBar ref="travelBar" @travel="(f) => engine?.travelTo(f)" />

      <p class="t-small absolute bottom-6 left-4 text-mute transition-opacity duration-500 sm:left-10" :class="introHidden ? 'opacity-0' : 'opacity-100'">
        {{ hint }}
      </p>

      <!-- The opened concept -->
      <div v-if="concept" ref="panel" class="absolute inset-0">
        <div class="absolute left-4 top-5 sm:left-10 sm:top-8">
          <span class="mask-line t-title text-ink"><span>{{ concept.title }}</span></span>
          <span v-if="conceptPlace" class="mask-line t-small mt-2 text-mute">
            <span><span class="tabular-nums">{{ conceptPlace.room.prefix }}-{{ pad(conceptPlace.number) }}</span> in {{ conceptPlace.group.label }}</span>
          </span>
        </div>
        <div class="absolute bottom-6 right-4 max-w-sm text-right sm:bottom-10 sm:right-10">
          <span class="mask-line t-lead text-ink"><span>{{ concept.summary }}</span></span>
          <span class="mask-line t-small mt-2 text-mute"><span>{{ concept.tags.join(', ') }}</span></span>
        </div>
      </div>
    </div>

    <!-- The same levels as links: for the keyboard and screen readers, and the whole gallery without WebGL -->
    <GalleryNav v-if="view.kind !== 'page' && (noWebGL || view.kind === 'space')" :view="view" :concepts="concepts" :fallback="noWebGL" />

    <PointerTag :show="tagShows">
      <template v-if="!overOpenCard && tagCard">
        <span v-if="tagCard.lead" class="text-white/55 tabular-nums">{{ tagCard.lead }}</span>
        <span>{{ tagCard.title }}</span>
        <span v-if="tagCard.trail" class="text-white/55">{{ tagCard.trail }}</span>
      </template>
      <template v-else>
        Open explanation
        <svg viewBox="0 0 8 12" class="h-2.5 w-2" aria-hidden="true"><path d="M1.5 1.5L6 6l-4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </template>
    </PointerTag>

    <p v-if="apiError" class="t-small absolute inset-x-0 top-1/2 text-center text-danger" role="alert">
      Can't reach the API. Is the backend running on port 8000?
    </p>
    <p v-if="showFps" class="pointer-events-none absolute bottom-12 right-4 bg-white/90 px-2 py-1 font-mono text-[11px] text-ink">{{ fps }}</p>
  </div>
</template>

<style scoped>
.tile-label {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  text-align: left;
  transform: translateY(-100%);
  pointer-events: none;
}
/* Black pill under each room's name: the bold dark accent on the white hub. */
.tile-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 14px;
  padding: 7px 14px 7px 16px;
  border-radius: 999px;
  background: var(--color-ink);
  color: #fff;
  font-size: 14px;
  font-weight: 500;
  letter-spacing: -0.01em;
  transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.3s ease;
}
.tile-pill.is-on {
  background: #000;
  transform: scale(1.05);
}
.title-enter-active,
.title-leave-active {
  transition: opacity 0.35s ease, transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}
.title-enter-from {
  opacity: 0;
  transform: translateY(6px);
}
.title-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
.tile-label:focus-visible,
.close-btn:focus-visible {
  outline: 2px solid var(--color-link);
  outline-offset: 4px;
}
.close-btn {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 999px;
  color: #ffffff;
  background: var(--color-ink);
  transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.3s ease;
}
.close-btn:hover {
  transform: scale(1.06);
  background: #000;
}
@media (prefers-reduced-motion: reduce) {
  .close-btn,
  .tile-pill {
    transition: none;
  }
}
</style>

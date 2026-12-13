<script setup lang="ts">
import gsap from 'gsap'
import type { Concept } from '~/utils/api'
import { DEFAULT_ACCENT } from '~/lib/scenes/palette'
import { placeOfConcept } from '~/lib/gallery/config'
import { urlOf } from '~/lib/gallery/routes'
import SceneSlot from '~/components/scenes/SceneSlot.vue'
import DitherFigure from '~/components/DitherFigure.vue'

const route = useRoute()
const router = useRouter()
const slug = computed(() => String(route.params.slug))

const { data: concept, error } = await useFetch<Concept>(() => `/api/concepts/${encodeURIComponent(slug.value)}`)
if (error.value?.statusCode === 404) {
  throw createError({ statusCode: 404, statusMessage: 'No such concept', fatal: true })
}

const body = computed(() => (concept.value ? renderConceptBody(concept.value.body) : []))
useHead(() => ({ title: concept.value ? `${concept.value.title} · First Principles` : 'First Principles' }))

// Back goes to the group this concept lives in, with its card still open, not
// to the hub. If we came from there, pop history so Back/Forward stay tidy.
const place = computed(() => placeOfConcept(slug.value))
const accent = computed(() => place.value?.room.accent ?? DEFAULT_ACCENT)
const glow = computed(() => place.value?.room.glow ?? '#9aa3b5')
const backTo = computed(() => (place.value ? urlOf([place.value.room.id, place.value.group.id], slug.value) : '/'))

function goBack() {
  if (window.history.state?.back === backTo.value) router.back()
  else router.push(backTo.value)
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') goBack()
}

/** Links between concepts in the text navigate inside the app instead of reloading the page. */
function onArticleClick(e: MouseEvent) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const a = (e.target as HTMLElement | null)?.closest('a')
  const href = a?.getAttribute('href')
  if (!a || !href?.startsWith('/') || href.startsWith('//') || a.target) return
  e.preventDefault()
  router.push(href)
}
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

// Leaving (Esc, the back link, the browser's Back button): fade the page out
// first; the gallery then fades in and pulls back out of the picture.
const page = ref<HTMLElement>()
onBeforeRouteLeave(() => {
  const el = page.value
  if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  return new Promise<void>((resolve) => {
    gsap.to(el, { opacity: 0, scale: 0.985, duration: 0.3, ease: 'power2.in', onComplete: resolve })
  })
})

// Owner sees a shortcut to the compose page.
const isOwner = ref(false)
const header = ref<HTMLElement>()
const article = ref<HTMLElement>()

onMounted(() => {
  window.addEventListener('keydown', onKey)
  isOwner.value = Boolean(readOwnerToken())
  const parts = [...(header.value?.children ?? []), ...(article.value?.children ?? [])].slice(0, 8)
  if (parts.length) gsap.from(parts, { y: 24, opacity: 0, duration: 0.8, stagger: 0.07, ease: 'power3.out' })
})

const pad = (n: number) => String(n).padStart(2, '0')
</script>

<template>
  <div ref="page" class="min-h-dvh bg-paper">
    <nav class="sticky top-0 z-10 border-b border-black/5 bg-white/72 backdrop-blur-xl backdrop-saturate-150">
      <div class="mx-auto flex h-13 max-w-5xl items-center justify-between px-4 sm:px-8">
        <NuxtLink :to="backTo" class="flex items-center gap-1.5 text-[15px] text-link hover:underline" @click.prevent="goBack">
          <svg viewBox="0 0 8 12" class="h-3 w-2" aria-hidden="true"><path d="M6.5 1.5L2 6l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
          {{ place ? place.group.label : 'All rooms' }}
        </NuxtLink>
        <div class="flex items-center gap-5">
          <NuxtLink v-if="isOwner && concept" :to="{ path: '/compose', query: { slug: concept.slug } }" class="t-small text-link hover:underline">
            Post to X
          </NuxtLink>
          <button class="grid size-8 place-items-center rounded-full bg-ink text-white transition hover:scale-105 hover:bg-black" aria-label="Back to the gallery (Esc)" @click="goBack">
            <svg viewBox="0 0 16 16" class="size-3" aria-hidden="true"><path d="M3.5 3.5l9 9m0-9l-9 9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" /></svg>
          </button>
        </div>
      </div>
    </nav>

    <header v-if="concept">
      <div ref="header" class="mx-auto max-w-[680px] px-4 pb-12 pt-14 sm:pb-16 sm:pt-24">
        <h1 class="t-hero">{{ concept.title }}</h1>
        <p class="t-lead mt-4 text-mute">{{ concept.summary }}</p>
        <p class="t-small mt-3 text-mute">
          <span v-if="place"><span class="tabular-nums">{{ place.room.prefix }}-{{ pad(place.number) }}</span> in {{ place.room.label }} · </span>{{ concept.tags.join(', ') }}
        </p>
        <div v-if="concept.figure_url" class="mt-12 sm:-mx-20">
          <DitherFigure :src="concept.figure_url" :glow="glow" :alt="`Figure for ${concept.title}`" />
        </div>
      </div>
    </header>

    <div v-if="concept">
      <article ref="article" class="mx-auto max-w-[680px] px-4 pb-28 pt-4" @click="onArticleClick">
        <template v-for="(part, i) in body" :key="i">
          <!-- eslint-disable-next-line vue/no-v-html -->
          <div v-if="part.kind === 'html'" class="prose-fp" v-html="part.html" />
          <SceneSlot v-else :name="part.name" :accent="accent" />
        </template>
      </article>
    </div>

    <p v-if="error" class="t-small mt-24 text-center text-danger" role="alert">
      Couldn't load this concept. Is the backend running?
    </p>
  </div>
</template>

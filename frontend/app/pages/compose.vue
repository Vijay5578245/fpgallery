<script setup lang="ts">
/**
 * Owner-only page for posting a concept to X.
 * Not linked from the public gallery. The backend checks the owner token on
 * every request, so this page is useless without it.
 */
import type { Concept, ConceptCard, PostResult } from '~/utils/api'
import { placeOfConcept } from '~/lib/gallery/config'

useHead({ title: 'Compose · First Principles', meta: [{ name: 'robots', content: 'noindex' }] })

const route = useRoute()
const { data: concepts } = await useFetch<ConceptCard[]>('/api/concepts', { default: () => [] })

const token = ref('')
const slug = ref(String(route.query.slug ?? ''))
const text = ref('')
const includeFigure = ref(true)
const busy = ref(false)
const result = ref<PostResult | null>(null)
const problem = ref('')

/** "I-04 · " for concepts in the gallery. */
function label(slug: string) {
  const p = placeOfConcept(slug)
  return p ? `${p.room.prefix}-${String(p.number).padStart(2, '0')} · ` : ''
}

const chosen = computed(() => concepts.value.find((c) => c.slug === slug.value) ?? null)

onMounted(() => {
  token.value = readOwnerToken()
  if (!slug.value && concepts.value[0]) slug.value = concepts.value[0].slug
})

watch(token, saveOwnerToken)

// Prefill the text from the concept's `tweet:` front matter.
watch(
  slug,
  async (s, _old, onCleanup) => {
    let stale = false
    onCleanup(() => (stale = true)) // a newer pick replaces this one
    result.value = null
    if (!s) return
    try {
      const c = await $fetch<Concept>(`/api/concepts/${encodeURIComponent(s)}`)
      if (!stale) text.value = c.tweet ?? `${c.title}: ${c.summary} {link}`
    } catch {
      if (!stale) problem.value = `Couldn't load "${s}"`
    }
  },
  { immediate: true },
)

async function send(dryRun: boolean) {
  busy.value = true
  problem.value = ''
  result.value = null
  try {
    result.value = await $fetch<PostResult>('/api/x/post', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token.value}` },
      body: { slug: slug.value, text: text.value, include_figure: includeFigure.value, dry_run: dryRun },
    })
  } catch (e: unknown) {
    const err = e as { data?: { detail?: unknown }; message?: string }
    const detail = err.data?.detail
    problem.value = typeof detail === 'string' ? detail : err.message ?? 'Request failed'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="min-h-dvh px-4 py-6 sm:px-8 sm:py-8">
    <nav class="mx-auto flex max-w-2xl justify-between font-mono text-xs uppercase tracking-widest text-mute">
      <NuxtLink to="/" class="transition hover:text-ink">← Gallery</NuxtLink>
      <span>Owner only</span>
    </nav>

    <main class="mx-auto mt-12 max-w-2xl">
      <h1 class="t-title">Post to X</h1>
      <p class="mt-2 text-ink/70">
        <code class="font-mono text-sm">{link}</code> becomes the concept's page link. Preview never sends anything.
      </p>

      <div class="mt-10 space-y-6">
        <label class="block">
          <span class="font-mono text-[11px] uppercase tracking-widest text-mute">Owner token</span>
          <input
            v-model="token"
            type="password"
            autocomplete="off"
            placeholder="FPG_ADMIN_TOKEN from backend/.env"
            class="mt-2 w-full border-b border-rule bg-transparent py-2 font-mono text-sm outline-none focus:border-ink"
          >
        </label>

        <label class="block">
          <span class="font-mono text-[11px] uppercase tracking-widest text-mute">Concept</span>
          <select v-model="slug" class="mt-2 w-full border-b border-rule bg-transparent py-2 outline-none focus:border-ink">
            <option v-for="c in concepts" :key="c.slug" :value="c.slug">{{ label(c.slug) }}{{ c.title }}</option>
          </select>
        </label>

        <label class="block">
          <span class="font-mono text-[11px] uppercase tracking-widest text-mute">Text</span>
          <textarea
            v-model="text"
            rows="5"
            class="mt-2 w-full resize-y border border-rule bg-white/60 p-3 leading-relaxed outline-none focus:border-ink"
          />
        </label>

        <div class="flex flex-wrap items-center gap-6">
          <label class="flex items-center gap-2 text-sm">
            <input v-model="includeFigure" type="checkbox" class="accent-ink">
            Attach figure
          </label>
          <img v-if="includeFigure && chosen?.figure_url" :src="chosen.figure_url" alt="" class="h-16 w-auto">
        </div>

        <div class="flex gap-3">
          <button
            :disabled="busy || !slug"
            class="border border-ink px-5 py-2 font-mono text-xs uppercase tracking-widest transition hover:bg-ink hover:text-paper disabled:opacity-40"
            @click="send(true)"
          >
            Preview
          </button>
          <button
            :disabled="busy || !slug || !token"
            class="bg-ink px-5 py-2 font-mono text-xs uppercase tracking-widest text-paper transition hover:bg-black disabled:opacity-40"
            @click="send(false)"
          >
            Post to X
          </button>
        </div>

        <p v-if="problem" class="font-mono text-sm text-danger">{{ problem }}</p>

        <div v-if="result" class="border border-rule bg-white/60 p-4">
          <p class="font-mono text-[11px] uppercase tracking-widest" :class="result.sent ? 'text-emerald-700' : 'text-mute'">
            {{ result.sent ? 'Posted' : `Not sent: ${result.reason}` }} · {{ result.chars }}/280
          </p>
          <p class="mt-3 whitespace-pre-wrap leading-relaxed">{{ result.text }}</p>
          <p v-if="result.media" class="mt-2 font-mono text-xs text-mute">+ {{ result.media }}</p>
          <a v-if="result.url" :href="result.url" target="_blank" rel="noopener" class="mt-3 inline-block font-mono text-xs underline">
            View on X
          </a>
        </div>
      </div>
    </main>
  </div>
</template>

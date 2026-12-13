<script setup lang="ts">
/**
 * The gallery as plain links: what the canvas shows, for the keyboard and for
 * screen readers (the 3D cards can only be reached with a pointer), and the
 * whole gallery when the device can't run WebGL.
 *
 * Normally hidden; it appears when a link inside it gets keyboard focus.
 * With `fallback` it's always shown, as the page itself.
 */
import type { ConceptCard } from '~/utils/api'
import { ROOMS, conceptCount, findRoom, ideas, placeOfConcept } from '~/lib/gallery/config'
import { explanationUrl, urlOf, type View } from '~/lib/gallery/routes'

const props = defineProps<{ view: View; concepts: Map<string, ConceptCard>; fallback?: boolean }>()

interface Item {
  to: string
  label: string
  detail?: string
}

const pad = (n: number) => String(n).padStart(2, '0')

function conceptItem(slug: string): Item {
  const place = placeOfConcept(slug)
  return {
    to: explanationUrl(slug),
    label: props.concepts.get(slug)?.title ?? slug,
    detail: place ? `${place.room.prefix}-${pad(place.number)}` : undefined,
  }
}

const listing = computed<{ heading: string; up: Item | null; items: Item[] }>(() => {
  const v = props.view
  const room = v.kind === 'space' ? findRoom(v.path[0]) : null
  if (!room || v.kind !== 'space') {
    return {
      heading: 'Rooms',
      up: null,
      items: ROOMS.map((r) => ({ to: urlOf([r.id]), label: r.label, detail: `${conceptCount(r)} concepts` })),
    }
  }
  const group = room.groups.find((g) => g.id === v.path[1])
  if (!group) {
    return {
      heading: `Groups in ${room.label}`,
      up: { to: '/', label: 'All rooms' },
      items: room.groups.map((g) => ({ to: urlOf([room.id, g.id]), label: g.label, detail: ideas(g.concepts.length) })),
    }
  }
  return {
    heading: `${group.label}, in ${room.label}`,
    up: { to: urlOf([room.id]), label: room.label },
    items: group.concepts.map(conceptItem),
  }
})
</script>

<template>
  <nav class="gallery-nav" :class="{ 'is-fallback': fallback }" :aria-label="fallback ? 'Gallery' : 'Gallery links'">
    <p class="t-small text-mute">{{ listing.heading }}</p>
    <ul class="mt-2">
      <li v-for="item in listing.items" :key="item.to">
        <NuxtLink :to="item.to" class="nav-link">
          <span>{{ item.label }}</span>
          <span v-if="item.detail" class="t-small tabular-nums text-mute"><span class="sr-only">, </span>{{ item.detail }}</span>
        </NuxtLink>
      </li>
    </ul>
    <NuxtLink v-if="listing.up" :to="listing.up.to" class="nav-up t-small">
      <svg viewBox="0 0 8 12" class="h-2.5 w-2" aria-hidden="true"><path d="M6.5 1.5L2 6l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
      {{ listing.up.label }}
    </NuxtLink>
  </nav>
</template>

<style scoped>
/* Hidden (but reachable) until something inside it has focus. */
.gallery-nav:not(.is-fallback):not(:focus-within) {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.gallery-nav {
  position: absolute;
  left: 16px;
  bottom: 64px;
  z-index: 10;
  min-width: 260px;
  max-width: calc(100vw - 32px);
  padding: 16px 18px 14px;
  border-radius: var(--radius-card);
  background: #fff;
  box-shadow: 0 0 0 1px rgb(0 0 0 / 0.06), 0 18px 50px rgb(0 0 0 / 0.14);
  pointer-events: auto;
}
.gallery-nav.is-fallback {
  position: relative;
  left: auto;
  bottom: auto;
  margin: 160px auto 0;
  width: min(560px, calc(100vw - 32px));
  box-shadow: none;
  background: transparent;
}
.nav-link {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  padding: 7px 0;
  font-size: 17px;
  color: var(--color-ink);
  border-bottom: 1px solid rgb(0 0 0 / 0.06);
}
.nav-link:hover {
  color: var(--color-link);
}
.nav-up {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  color: var(--color-link);
}
@media (min-width: 640px) {
  .gallery-nav:not(.is-fallback) {
    left: 40px;
  }
}
</style>

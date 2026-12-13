<script setup lang="ts">
// The room or group is drawn by <GalleryStage> in app.vue; this page only gives the route a title.
import { findRoom } from '~/lib/gallery/config'

const route = useRoute()
const title = computed(() => {
  const [roomId, groupId] = [route.params.path].flat() as string[]
  const room = findRoom(roomId)
  return room?.groups.find((g) => g.id === groupId)?.label ?? room?.label
})
useHead(() => ({ title: title.value ? `${title.value} · First Principles` : 'First Principles' }))
</script>

<template>
  <h1 class="sr-only">{{ title ?? 'Gallery' }}</h1>
</template>

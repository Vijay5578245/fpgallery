<script setup lang="ts">
/** Places one named scene from the registry; loads it only in the browser. */
import type { Component } from 'vue'
import { SCENES } from '~/lib/scenes/registry'

const props = defineProps<{ name: string; accent: string }>()
const comp = shallowRef<Component | null>(null)
const missing = ref(false)

onMounted(async () => {
  const load = SCENES[props.name]
  if (!load) { missing.value = true; return }
  comp.value = markRaw(await load())
})
</script>

<template>
  <component :is="comp" v-if="comp" :accent="accent" />
  <div
    v-else
    class="my-12 grid h-[360px] place-items-center rounded-[var(--radius-card)] bg-fill text-[14px] text-faint sm:-mx-20"
  >
    {{ missing ? `No scene called "${name}"` : 'Loading animation…' }}
  </div>
</template>

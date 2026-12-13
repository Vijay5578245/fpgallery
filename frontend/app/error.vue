<script setup lang="ts">
/** Every error page (an unknown concept, a server error): plain, on the site's white paper. */
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

const notFound = computed(() => props.error.statusCode === 404)
useHead({ title: notFound.value ? 'Not found · First Principles' : 'Something went wrong · First Principles' })

const home = () => clearError({ redirect: '/' })
</script>

<template>
  <main class="grid min-h-dvh place-items-center bg-paper px-6 text-center">
    <div>
      <p class="t-small tabular-nums text-mute">{{ error.statusCode }}</p>
      <h1 class="t-title mt-2 text-ink">{{ notFound ? 'This page isn’t in the gallery.' : 'Something went wrong.' }}</h1>
      <p class="t-lead mt-3 text-mute">
        {{ notFound ? 'It may have moved, or the link has a typo.' : 'Try again in a moment.' }}
      </p>
      <button class="mt-8 rounded-full bg-ink px-5 py-2.5 text-[15px] font-medium text-white transition hover:bg-black" @click="home">
        Back to the gallery
      </button>
    </div>
  </main>
</template>

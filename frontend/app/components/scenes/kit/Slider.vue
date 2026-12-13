<script setup lang="ts">
/** A labelled range slider in the scene's accent colour. */
const props = withDefaults(defineProps<{ label: string; min: number; max: number; step?: number; fmt?: (v: number) => string; accent?: string }>(), { step: 0.01 })
const v = defineModel<number>({ required: true })
const shown = computed(() => (props.fmt ? props.fmt(v.value) : String(v.value)))
</script>

<template>
  <label class="flex min-w-[12rem] flex-1 items-center gap-3 text-[13px] text-mute">
    <span class="shrink-0">{{ label }}</span>
    <input
      v-model.number="v" type="range" :min="min" :max="max" :step="step"
      class="kit-range min-w-0 flex-1" :style="{ accentColor: accent ?? 'var(--accent)' }"
    >
    <span class="w-14 shrink-0 text-right font-semibold tabular-nums text-ink">{{ shown }}</span>
  </label>
</template>

<style scoped>
.kit-range { height: 1.25rem; cursor: pointer; }
</style>

<script setup lang="ts">
/** A row of pill buttons; one is picked. */
defineProps<{ options: { label: string; value: string | number }[]; label?: string }>()
const v = defineModel<string | number>({ required: true })
</script>

<template>
  <div class="flex flex-wrap items-center gap-1.5 text-[13px] text-mute">
    <span v-if="label" class="mr-0.5">{{ label }}</span>
    <button
      v-for="o in options" :key="o.value"
      class="kit-chip" :class="{ on: v === o.value }"
      @click="v = o.value"
    >{{ o.label }}</button>
  </div>
</template>

<style scoped>
.kit-chip {
  height: 1.75rem;
  padding: 0 0.75rem;
  border-radius: 999px;
  background: var(--color-fill);
  color: var(--color-ink);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  transition: background 0.15s, color 0.15s;
}
.kit-chip:hover:not(.on) { background: #e8e8ed; }
.kit-chip.on { background: var(--accent); color: white; }
</style>

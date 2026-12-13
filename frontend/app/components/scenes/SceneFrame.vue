<script setup lang="ts">
/**
 * The shared shell every animation sits in: the picture, a caption that
 * changes per step, and Back / Next. Scenes own the picture and react to
 * `step`; this owns the words and the buttons, so every scene reads the same.
 */
import type { SceneStep } from '~/lib/scenes/registry'

const props = defineProps<{ steps: SceneStep[]; accent: string }>()
const step = defineModel<number>('step', { default: 0 })

const caption = computed(() => renderMarkdown(props.steps[step.value]?.caption ?? ''))
const last = computed(() => props.steps.length - 1)

function go(i: number) {
  step.value = Math.min(last.value, Math.max(0, i))
}
</script>

<template>
  <figure class="scene my-12 sm:-mx-20" :style="{ '--accent': accent }">
    <div class="overflow-hidden rounded-[var(--radius-card)] bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_12px_40px_rgb(0_0_0/0.06)]">
      <div class="relative">
        <slot />
      </div>

      <div class="border-t border-black/5 px-5 pb-4 pt-4 sm:px-7">
        <div class="flex items-center justify-between gap-4">
          <p class="t-small font-medium" :style="{ color: accent }">
            Step {{ step + 1 }} of {{ steps.length }} · {{ steps[step]?.label }}
          </p>
          <div class="flex items-center gap-2">
            <button
              class="scene-btn"
              :disabled="step === 0"
              aria-label="Previous step"
              @click="go(step - 1)"
            >
              <svg viewBox="0 0 8 12" class="h-3 w-2" aria-hidden="true"><path d="M6.5 1.5L2 6l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
            </button>
            <button
              v-if="step < last"
              class="scene-btn scene-btn--primary"
              @click="go(step + 1)"
            >
              Next
              <svg viewBox="0 0 8 12" class="h-3 w-2" aria-hidden="true"><path d="M1.5 1.5L6 6l-4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
            </button>
            <button v-else class="scene-btn" @click="go(0)">Start over</button>
          </div>
        </div>
        <!-- eslint-disable-next-line vue/no-v-html -->
        <div class="scene-caption mt-2" v-html="caption" />
        <div class="mt-3 flex gap-1.5" role="tablist" aria-label="Steps">
          <button
            v-for="(s, i) in steps"
            :key="i"
            role="tab"
            :aria-selected="i === step"
            :title="s.label"
            class="h-1.5 flex-1 rounded-full transition-colors"
            :style="{ background: i <= step ? accent : '#e5e5ea' }"
            @click="go(i)"
          />
        </div>
      </div>
    </div>
  </figure>
</template>

<style scoped>
.scene-caption {
  font-family: var(--font-serif);
  font-size: 1.0625rem;
  line-height: 1.55;
  color: var(--color-ink);
  min-height: 3.1em;
}
.scene-caption :deep(p) {
  margin: 0;
}
.scene-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  height: 2rem;
  padding: 0 0.85rem;
  border-radius: 999px;
  font-size: 0.875rem;
  font-weight: 500;
  background: var(--color-fill);
  color: var(--color-ink);
  transition: background 0.15s, opacity 0.15s;
}
.scene-btn:hover:not(:disabled) {
  background: #e8e8ed;
}
.scene-btn:disabled {
  opacity: 0.35;
}
.scene-btn--primary {
  background: var(--accent);
  color: white;
}
.scene-btn--primary:hover:not(:disabled) {
  background: var(--accent);
  filter: brightness(1.08);
}
</style>

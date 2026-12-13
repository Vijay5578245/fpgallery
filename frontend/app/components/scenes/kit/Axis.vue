<script setup lang="ts">
/** Horizontal axis at y = `at` (default 0) with ticks and an optional label. */
import type { Plot } from '~/lib/scenes/plot'
import { MUTE, SOFT } from '~/lib/scenes/palette'

const props = withDefaults(defineProps<{
  p: Plot
  ticks?: (number | [number, string])[]
  label?: string
  at?: number
  y?: boolean
  yTicks?: (number | [number, string])[]
  yLabel?: string
}>(), { ticks: () => [], at: 0 })

const xt = computed(() => props.ticks.map((t) => (Array.isArray(t) ? t : [t, String(t).replace('-', '−')] as [number, string])))
const yt = computed(() => (props.yTicks ?? []).map((t) => (Array.isArray(t) ? t : [t, String(t).replace('-', '−')] as [number, string])))
const y0 = computed(() => props.p.sy(props.at))
</script>

<template>
  <g class="axis" font-size="12" :fill="MUTE">
    <line :x1="p.pad.l - 6" :x2="p.W - p.pad.r + 6" :y1="y0" :y2="y0" :stroke="SOFT" stroke-width="1.2" />
    <g v-for="[v, s] in xt" :key="`x${v}`">
      <line :x1="p.sx(v)" :x2="p.sx(v)" :y1="y0" :y2="y0 + 4" :stroke="SOFT" />
      <text :x="p.sx(v)" :y="y0 + 17" text-anchor="middle">{{ s }}</text>
    </g>
    <text v-if="label" :x="(p.pad.l + p.W - p.pad.r) / 2" :y="p.H - 6" text-anchor="middle">{{ label }}</text>
    <template v-if="y">
      <line :x1="p.pad.l" :x2="p.pad.l" :y1="p.pad.t - 6" :y2="p.H - p.pad.b" :stroke="SOFT" stroke-width="1.2" />
      <g v-for="[v, s] in yt" :key="`y${v}`">
        <line :x1="p.pad.l - 4" :x2="p.pad.l" :y1="p.sy(v)" :y2="p.sy(v)" :stroke="SOFT" />
        <text :x="p.pad.l - 8" :y="p.sy(v) + 4" text-anchor="end">{{ s }}</text>
      </g>
      <text v-if="yLabel" :x="p.pad.l + 6" :y="p.pad.t - 8">{{ yLabel }}</text>
    </template>
  </g>
</template>

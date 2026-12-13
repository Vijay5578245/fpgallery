<script setup lang="ts">
/**
 * F4 · The 3D breakthrough (OnHold, Worksheet 6.2): conditional slices each
 * hold area 1, so piling them up carries no weight. Weighting each slice by
 * the prior turns them into the joint; collapsing either way gives a marginal.
 */
import * as THREE from 'three'
import { AMBER, GREY, INK, SOFT } from '~/lib/scenes/palette'
import { betaPdf, binomPmf, lerp } from '~/lib/scenes/math'
import { createStage, type Stage3D } from '~/lib/scenes/stage3d'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'

const props = defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  {
    label: 'The slices',
    caption: 'Pick one dirtiness $\\pi$ and cut a slice: it shows the chances of finding $y = 0, 1, \\dots, 10$ bad carcasses. Every slice is a complete list of chances, so **every slice holds exactly 1**. Drag to turn the picture.',
  },
  {
    label: 'My squeeze',
    caption: 'My first idea: push all the slices together and read off $P(Y=y)$. But look at the back wall. Adding up each slice gives **1, 1, 1, …: a flat "square sheet"**. *"Every slice has an area of 1, so adding will have no weight."* The slices alone can\'t say which $\\pi$ is common.',
  },
  {
    label: 'Weigh by the prior',
    caption: 'The missing piece is the **prior** $p(\\pi)$: how common each kind of factory is. Multiply every slice by it. Common slices grow, rare ones shrink. Now the surface is the **joint**: $p(\\pi)\\,f(y\\mid\\pi)$. Try the buttons to change the prior.',
  },
  {
    label: 'Add along y',
    caption: 'Add up each weighted slice and the back wall shows the prior again. *"The area of the slices is the density of the thing you sliced on."*',
  },
  {
    label: 'Add along π',
    caption: 'Now squash along $\\pi$: the front wall is $P(Y=y)$. The grey line is my unweighted squeeze. **Same slice shapes, different prior, different answer.** That\'s why the prior has to be inside the integral: $P(Y=y)=\\int p(\\pi)\\,f(y\\mid\\pi)\\,d\\pi$.',
  },
]
const step = ref(0)

type PriorKey = 'clean' | 'even' | 'dirty'
const PRIORS: Record<PriorKey, { label: string; a: number; b: number }> = {
  clean: { label: 'Mostly clean', a: 2, b: 5 },
  even: { label: 'Even', a: 1, b: 1 },
  dirty: { label: 'Mostly dirty', a: 5, b: 2 },
}
const prior = ref<PriorKey>('clean')

// --- world layout ----------------------------------------------------------------
const NY = 10
const PIS = Array.from({ length: 15 }, (_, i) => 0.05 + i * (0.9 / 14))
const X0 = -1.6
const X1 = 1.6
const Z0 = -1.3
const Z1 = 1.3
const HS = 2.0 // height per unit probability
const wx = (pi: number) => lerp(X0, X1, pi)
const wz = (y: number) => lerp(Z1, Z0, y / NY)

const host = ref<HTMLDivElement>()
let stage: Stage3D | null = null

const factors = PIS.map(() => 1)
const targets = PIS.map(() => 1)
let backOpacity = 0
let leftOpacity = 0

function updateTargets() {
  const weighted = step.value >= 2
  const { a, b } = PRIORS[prior.value]
  PIS.forEach((pi, k) => (targets[k] = weighted ? betaPdf(pi, a, b) : 1))
}
watch([step, prior], updateTargets)

onMounted(() => {
  if (!host.value) return
  const s = (stage = createStage(host.value, { position: new THREE.Vector3(5.6, 3.0, 1.6), target: new THREE.Vector3(-0.3, 0.35, 0) }))
  const accent = new THREE.Color(props.accent)

  // floor grid + axes
  const floor = new THREE.Group()
  const lineMat = new THREE.LineBasicMaterial({ color: SOFT })
  const seg = (a: THREE.Vector3, b: THREE.Vector3, mat = lineMat) => {
    floor.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), mat))
  }
  seg(new THREE.Vector3(X0 - 0.2, 0, Z1 + 0.25), new THREE.Vector3(X1 + 0.2, 0, Z1 + 0.25))
  seg(new THREE.Vector3(X1 + 0.2, 0, Z1 + 0.25), new THREE.Vector3(X1 + 0.2, 0, Z0 - 0.2))
  s.scene.add(floor)
  s.label('← $\\pi$ how dirty', new THREE.Vector3(0, 0, Z1 + 0.55), 'axis')
  s.label('$y$ bad found →', new THREE.Vector3(X1 + 0.45, 0, -0.2), 'axis')
  s.label('0', new THREE.Vector3(wx(0), 0, Z1 + 0.42), 'tick')
  s.label('1', new THREE.Vector3(wx(1), 0, Z1 + 0.42), 'tick')

  // slices: a filled shape over y, in local (x = along y, y = height)
  const slices = PIS.map((pi) => {
    const shape = new THREE.Shape()
    shape.moveTo(0, 0)
    for (let y = 0; y <= NY; y++) shape.lineTo((y / NY) * (Z1 - Z0), binomPmf(y, NY, pi) * HS)
    shape.lineTo(Z1 - Z0, 0)
    shape.lineTo(0, 0)
    const g = new THREE.Group()
    const fill = new THREE.Mesh(
      new THREE.ShapeGeometry(shape),
      new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }),
    )
    const pts = Array.from({ length: NY + 1 }, (_, y) => new THREE.Vector3((y / NY) * (Z1 - Z0), binomPmf(y, NY, pi) * HS, 0))
    const outline = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: accent }))
    g.add(fill, outline)
    // local x runs along world -z (from y = 0 at the front to y = 10 at the back)
    g.rotation.y = Math.PI / 2
    g.position.set(wx(pi), 0, Z1)
    s.scene.add(g)
    return g
  })
  const areaLabels = [0, 7, 14].map((k) => s.label('area 1', new THREE.Vector3(wx(PIS[k]!), 1.45, Z1 - 0.2), 'note'))

  // back wall: each slice's total (area) at its π
  const BACK_Z = Z0 - 0.35
  const backMat = new THREE.LineBasicMaterial({ color: AMBER, transparent: true, opacity: 0 })
  const backGeom = new THREE.BufferGeometry().setFromPoints(PIS.map((pi) => new THREE.Vector3(wx(pi), 0, BACK_Z)))
  const backLine = new THREE.Line(backGeom, backMat)
  const backBars = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(PIS.flatMap((pi) => [new THREE.Vector3(wx(pi), 0, BACK_Z), new THREE.Vector3(wx(pi), 0, BACK_Z)])),
    new THREE.LineBasicMaterial({ color: AMBER, transparent: true, opacity: 0 }),
  )
  s.scene.add(backLine, backBars)
  const backLabel = s.label('add each slice → $p(\\pi)$', new THREE.Vector3(0, 1.75, BACK_Z), 'wall')

  // front wall (nearest the camera, so slices can't hide it): P(Y = y),
  // weighted (ink) and the unweighted squeeze (grey)
  const LEFT_X = X1 + 0.7
  const mk = (color: string) => {
    const m = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0 })
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: NY + 1 }, (_, y) => new THREE.Vector3(LEFT_X, 0, wz(y)))), m)
    s.scene.add(l)
    return l
  }
  const leftLine = mk(INK)
  const leftGhost = mk(GREY)
  const leftLabel = s.label('squash along $\\pi$ → $P(Y=y)$', new THREE.Vector3(LEFT_X, 0.95, 0.4), 'wall')

  const marginal = (weights: number[]) => {
    const tot = weights.reduce((a, b) => a + b, 0)
    return Array.from({ length: NY + 1 }, (_, y) => PIS.reduce((acc, pi, k) => acc + binomPmf(y, NY, pi) * weights[k]!, 0) / tot)
  }
  const LEFT_SCALE = HS * 2.2

  updateTargets()
  s.onFrame((dt) => {
    const k = 1 - Math.exp(-dt * 5)
    factors.forEach((f, i) => (factors[i] = f + (targets[i]! - f) * k))
    slices.forEach((g, i) => (g.scale.y = Math.max(0.0001, factors[i]!)))

    // back wall: slice areas = factors (each conditional slice sums to 1)
    const bp = backGeom.attributes.position as THREE.BufferAttribute
    const bb = backBars.geometry.attributes.position as THREE.BufferAttribute
    PIS.forEach((pi, i) => {
      const h = factors[i]! * 0.55
      bp.setXYZ(i, wx(pi), h, BACK_Z)
      bb.setXYZ(2 * i + 1, wx(pi), h, BACK_Z)
    })
    bp.needsUpdate = true
    bb.needsUpdate = true

    const m = marginal(factors)
    const flat = marginal(PIS.map(() => 1))
    const lp = leftLine.geometry.attributes.position as THREE.BufferAttribute
    const gp = leftGhost.geometry.attributes.position as THREE.BufferAttribute
    for (let y = 0; y <= NY; y++) {
      lp.setXYZ(y, LEFT_X, m[y]! * LEFT_SCALE, wz(y))
      gp.setXYZ(y, LEFT_X, flat[y]! * LEFT_SCALE, wz(y))
    }
    lp.needsUpdate = true
    gp.needsUpdate = true

    const wantBack = step.value >= 1 ? (step.value === 4 ? 0.35 : 1) : 0
    const wantLeft = step.value === 1 || step.value === 4 ? 1 : 0
    backOpacity += (wantBack - backOpacity) * k
    leftOpacity += (wantLeft - leftOpacity) * k
    backMat.opacity = backOpacity
    ;(backBars.material as THREE.LineBasicMaterial).opacity = backOpacity * 0.6
    ;(leftLine.material as THREE.LineBasicMaterial).opacity = step.value === 4 ? leftOpacity : 0
    ;(leftGhost.material as THREE.LineBasicMaterial).opacity = leftOpacity
    backLabel.element.style.opacity = String(backOpacity)
    leftLabel.element.style.opacity = String(leftOpacity)
    areaLabels.forEach((l) => (l.element.style.opacity = step.value <= 1 ? '1' : '0'))
  })
})

onBeforeUnmount(() => stage?.dispose())
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div ref="host" class="relative h-[360px] w-full cursor-grab active:cursor-grabbing sm:h-[440px]">
      <div
        v-if="step >= 2"
        class="absolute left-5 top-3 z-10 flex flex-wrap items-center gap-1.5 text-[13px] text-mute sm:left-7"
      >
        Prior:
        <button
          v-for="(p, key) in PRIORS" :key="key"
          class="chip" :style="prior === key ? { background: accent, color: 'white' } : {}"
          @click="prior = key"
        >{{ p.label }}</button>
      </div>
    </div>
  </SceneFrame>
</template>

<style scoped>
.chip {
  height: 1.6rem;
  padding: 0 0.7rem;
  border-radius: 999px;
  background: var(--color-fill);
  color: var(--color-ink);
  font-weight: 500;
  transition: background 0.15s;
}
:deep(.scene3d-label) { font-family: var(--font-sans); white-space: nowrap; }
:deep(.scene3d-label.axis) { font-size: 13px; color: #6e6e73; }
:deep(.scene3d-label.tick) { font-size: 12px; color: #86868b; }
:deep(.scene3d-label.note) { font-size: 12px; font-weight: 600; color: var(--accent); transition: opacity 0.4s; }
:deep(.scene3d-label.wall) { font-size: 13px; font-weight: 600; color: #1d1d1f; transition: opacity 0.2s; }
</style>

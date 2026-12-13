<script setup lang="ts">
/** F12 · A surface f(x, y): freeze y and walk along x (∂f/∂x), freeze x (∂f/∂y), zoom to the tangent plane, flat spots. */
import * as THREE from 'three'
import { AMBER, ROSE } from '~/lib/scenes/palette'
import { createStage, type Stage3D } from '~/lib/scenes/stage3d'
import type { SceneStep } from '~/lib/scenes/registry'
import SceneFrame from './SceneFrame.vue'
import Slider from './kit/Slider.vue'
import Chips from './kit/Chips.vue'

const props = defineProps<{ accent: string }>()

const steps: SceneStep[] = [
  { label: 'A surface', caption: 'A surface is a height for every spot on the floor: $f(x, y)$. **Drag to turn it.** It\'s a hill here; try the other shapes too.' },
  { label: 'Freeze y', caption: '**Freeze $y$** (the plane) and walk only along $x$. You\'re now on an ordinary curve. Its slope where you stand (the accent arrow) is $\\frac{\\partial f}{\\partial x}$. Move $x$ and $y$ and watch the arrow tilt.' },
  { label: 'Freeze x', caption: 'Now **freeze $x$** instead and walk along $y$. A different curve, a different slope: $\\frac{\\partial f}{\\partial y}$ (amber arrow). Two directions, two slopes.' },
  { label: 'Zoom in: flat', caption: 'Zoom in close enough and any smooth surface looks **flat**, like the Earth under your feet. That flat sheet is the **tangent plane**, and it\'s built from just the two arrows.' },
  { label: 'Flat spots', caption: 'Move to the top of the hill: **both arrows go flat**. That\'s a **stationary point**: $f_x = 0$ and $f_y = 0$. Now pick **saddle**: at the centre both arrows are flat too, but it goes up one way and down the other. Flat doesn\'t always mean top or bottom.' },
]
const step = ref(0)
type Shape = 'hill' | 'bowl' | 'saddle'
const shape = ref<Shape>('hill')
const x0 = ref(-0.9)
const y0 = ref(0.6)
watch(step, (s) => {
  if (s === 4) { x0.value = 0; y0.value = 0 }
  else if (s === 0) shape.value = 'hill'
})

const F: Record<Shape, { f: (x: number, y: number) => number; fx: (x: number, y: number) => number; fy: (x: number, y: number) => number }> = {
  hill: { f: (x, y) => 1.7 * Math.exp(-(x * x + y * y) / 2), fx: (x, y) => -x * 1.7 * Math.exp(-(x * x + y * y) / 2), fy: (x, y) => -y * 1.7 * Math.exp(-(x * x + y * y) / 2) },
  bowl: { f: (x, y) => 0.28 * (x * x + y * y), fx: (x) => 0.56 * x, fy: (_x, y) => 0.56 * y },
  saddle: { f: (x, y) => 0.9 + 0.28 * (x * x - y * y), fx: (x) => 0.56 * x, fy: (_x, y) => -0.56 * y },
}
const fx = computed(() => F[shape.value].fx(x0.value, y0.value))
const fy = computed(() => F[shape.value].fy(x0.value, y0.value))

const host = ref<HTMLDivElement>()
let stage: Stage3D | null = null
// world: x → X, y → −Z, height → Y
const W = (x: number, y: number, z: number) => new THREE.Vector3(x, z, -y)
const R = 2

onMounted(() => {
  const s = (stage = createStage(host.value!, { position: new THREE.Vector3(5.6, 4.4, 6.4), target: new THREE.Vector3(0, 0.5, 0) }))
  s.scene.add(new THREE.HemisphereLight('#ffffff', '#c8c8d0', 2.2))
  const sun = new THREE.DirectionalLight('#ffffff', 1.4)
  sun.position.set(3, 6, 4)
  s.scene.add(sun)

  const N = 48
  const surfGeo = new THREE.PlaneGeometry(2 * R, 2 * R, N, N)
  surfGeo.rotateX(-Math.PI / 2) // plane in XZ
  const surfMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(props.accent).lerp(new THREE.Color('#ffffff'), 0.72), side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
  const surf = new THREE.Mesh(surfGeo, surfMat)
  s.scene.add(surf)
  const gridMat = new THREE.LineBasicMaterial({ color: new THREE.Color(props.accent), transparent: true, opacity: 0.28 })
  const grid = new THREE.LineSegments(new THREE.BufferGeometry(), gridMat)
  s.scene.add(grid)

  // floor
  const floor = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(2 * R, 2 * R).rotateX(-Math.PI / 2)),
    new THREE.LineBasicMaterial({ color: '#d2d2d7' }),
  )
  floor.position.y = -0.45
  s.scene.add(floor)
  s.label('$x$ →', new THREE.Vector3(0, -0.45, R + 0.35), 'axis')
  s.label('$y$ →', new THREE.Vector3(R + 0.4, -0.45, 0), 'axis')

  function buildSurface() {
    const f = F[shape.value].f
    const pos = surfGeo.attributes.position!
    for (let i = 0; i < pos.count; i++) {
      const X = pos.getX(i)
      const Z = pos.getZ(i)
      pos.setY(i, f(X, -Z))
    }
    pos.needsUpdate = true
    surfGeo.computeVertexNormals()
    const pts: number[] = []
    const lines = 8
    for (let a = 0; a <= lines; a++) {
      const c = -R + (2 * R * a) / lines
      for (let i = 0; i < 40; i++) {
        const u0 = -R + (2 * R * i) / 40
        const u1 = -R + (2 * R * (i + 1)) / 40
        pts.push(u0, f(u0, c), -c, u1, f(u1, c), -c) // along x
        pts.push(c, f(c, u0), -u0, c, f(c, u1), -u1) // along y
      }
    }
    grid.geometry.dispose()
    grid.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
  }

  // slices + arrows + tangent plane
  const sliceX = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: props.accent }))
  const sliceY = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: AMBER }))
  const planeY = new THREE.Mesh(new THREE.PlaneGeometry(2 * R, 2.6), new THREE.MeshBasicMaterial({ color: props.accent, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false }))
  const planeX = new THREE.Mesh(new THREE.PlaneGeometry(2 * R, 2.6), new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false }))
  planeX.rotation.y = Math.PI / 2
  const arrowX = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1.1, new THREE.Color(props.accent).getHex(), 0.22, 0.13)
  const arrowY = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1.1, new THREE.Color(AMBER).getHex(), 0.22, 0.13)
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 14), new THREE.MeshBasicMaterial({ color: '#1d1d1f' }))
  const tangent = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ color: ROSE, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }))
  const tangentEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1.4, 1.4)), new THREE.LineBasicMaterial({ color: ROSE }))
  tangent.add(tangentEdge)
  s.scene.add(sliceX, sliceY, planeY, planeX, arrowX, arrowY, dot, tangent)
  const lx = s.label('', new THREE.Vector3(), 'note')
  const ly = s.label('', new THREE.Vector3(), 'amber')

  function curve(tube: THREE.Mesh, pts: THREE.Vector3[]) {
    tube.geometry.dispose()
    tube.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.017, 6)
  }
  function update() {
    const { f, fx: gx, fy: gy } = F[shape.value]
    const a = x0.value
    const b = y0.value
    const st = step.value
    const z = f(a, b)
    dot.position.copy(W(a, b, z))
    const along = Array.from({ length: 81 }, (_, i) => -R + (2 * R * i) / 80)
    curve(sliceX, along.map((u) => W(u, b, f(u, b) + 0.004)))
    curve(sliceY, along.map((u) => W(a, u, f(a, u) + 0.004)))
    planeY.position.set(0, 0.85, -b)
    planeX.position.set(a, 0.85, 0)
    const dx = new THREE.Vector3(1, gx(a, b), 0).normalize()
    const dy = new THREE.Vector3(0, gy(a, b), -1).normalize()
    arrowX.position.copy(dot.position)
    arrowX.setDirection(dx)
    arrowY.position.copy(dot.position)
    arrowY.setDirection(dy)
    lx.position.copy(dot.position.clone().addScaledVector(dx, 1.15))
    ly.position.copy(dot.position.clone().addScaledVector(dy, 1.15))
    lx.element.textContent = `slope along x: ${gx(a, b).toFixed(2)}`
    ly.element.textContent = `slope along y: ${gy(a, b).toFixed(2)}`
    // tangent plane: normal (−fx, 1, fy) in world coords (y ↦ −Z)
    const n = new THREE.Vector3(-gx(a, b), 1, gy(a, b)).normalize()
    tangent.position.copy(dot.position)
    tangent.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)

    const showX = st >= 1
    const showY = st >= 2
    sliceX.visible = planeY.visible = arrowX.visible = lx.visible = showX
    sliceY.visible = planeX.visible = arrowY.visible = ly.visible = showY
    planeY.visible = st === 1
    planeX.visible = st === 2
    dot.visible = st >= 1
    tangent.visible = st === 3 || st === 4
  }
  buildSurface()
  update()
  watch(shape, () => { buildSurface(); update() })
  watch([x0, y0, step], update)
})
onBeforeUnmount(() => stage?.dispose())
const shapes = [{ label: 'hill', value: 'hill' }, { label: 'bowl', value: 'bowl' }, { label: 'saddle', value: 'saddle' }]
</script>

<template>
  <SceneFrame v-model:step="step" :steps="steps" :accent="accent">
    <div class="scene-controls">
      <Chips v-model="shape" :options="shapes" label="shape" />
      <template v-if="step >= 1">
        <Slider v-model="x0" label="x" :min="-1.8" :max="1.8" :step="0.02" :fmt="(v) => v.toFixed(2)" />
        <Slider v-model="y0" label="y" :min="-1.8" :max="1.8" :step="0.02" :fmt="(v) => v.toFixed(2)" />
      </template>
      <p v-if="step >= 1" class="scene-readout">∂f/∂x = <b :style="{ color: accent }">{{ fx.toFixed(2) }}</b><template v-if="step >= 2"> · ∂f/∂y = <b :style="{ color: AMBER }">{{ fy.toFixed(2) }}</b></template>
        <template v-if="step === 4 && Math.abs(fx) < 0.01 && Math.abs(fy) < 0.01"> · <b :style="{ color: ROSE }">flat both ways</b></template>
      </p>
    </div>
    <div ref="host" class="relative h-[360px] w-full cursor-grab active:cursor-grabbing sm:h-[420px]" />
  </SceneFrame>
</template>

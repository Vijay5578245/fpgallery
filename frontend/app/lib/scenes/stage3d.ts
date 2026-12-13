/**
 * A small three.js stage for the 3D scenes: white paper, a camera you can
 * turn by dragging (no zoom, so the page still scrolls), KaTeX-ready HTML
 * labels, and a render loop that sleeps while the scene is off screen.
 */
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { CSS2DObject, CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js'
import katex from 'katex'

export interface Stage3D {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  /** Called every frame before rendering, with seconds since the last frame. */
  onFrame: (fn: (dt: number) => void) => void
  /** An HTML label pinned to a point in 3D. Text may contain $math$. */
  label: (text: string, pos: THREE.Vector3, cls?: string) => CSS2DObject
  dispose: () => void
}

export function texHtml(text: string): string {
  return text.replace(/\$([^$]+)\$/g, (_, tex) => katex.renderToString(tex, { throwOnError: false }))
}

export function createStage(host: HTMLElement, opts: { target?: THREE.Vector3; position?: THREE.Vector3 } = {}): Stage3D {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#ffffff')

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100)
  camera.position.copy(opts.position ?? new THREE.Vector3(5.2, 3.6, 6.2))

  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
  renderer.domElement.style.display = 'block'
  host.appendChild(renderer.domElement)

  const labels = new CSS2DRenderer()
  Object.assign(labels.domElement.style, { position: 'absolute', inset: '0', pointerEvents: 'none' })
  host.appendChild(labels.domElement)

  const controls = new OrbitControls(camera, renderer.domElement)
  controls.target.copy(opts.target ?? new THREE.Vector3(0, 0.6, 0))
  controls.enableZoom = false
  controls.enablePan = false
  controls.enableDamping = true
  controls.minPolarAngle = 0.25
  controls.maxPolarAngle = Math.PI / 2 - 0.05
  controls.update()

  const frameFns: ((dt: number) => void)[] = []
  let visible = true
  let raf = 0
  let last = performance.now()

  function resize() {
    const w = host.clientWidth
    const h = host.clientHeight
    renderer.setSize(w, h, false)
    renderer.domElement.style.width = `${w}px`
    renderer.domElement.style.height = `${h}px`
    labels.setSize(w, h)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }

  function tick(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    for (const fn of frameFns) fn(dt)
    controls.update()
    renderer.render(scene, camera)
    labels.render(scene, camera)
    raf = visible ? requestAnimationFrame(tick) : 0
  }

  const ro = new ResizeObserver(resize)
  ro.observe(host)
  const io = new IntersectionObserver(([e]) => {
    visible = !!e?.isIntersecting
    if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(tick) }
  })
  io.observe(host)
  resize()
  raf = requestAnimationFrame(tick)

  return {
    scene,
    camera,
    onFrame: (fn) => frameFns.push(fn),
    label(text, pos, cls = '') {
      const el = document.createElement('div')
      el.className = `scene3d-label ${cls}`
      el.innerHTML = texHtml(text)
      const obj = new CSS2DObject(el)
      obj.position.copy(pos)
      scene.add(obj)
      return obj
    },
    dispose() {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      controls.dispose()
      scene.traverse((o) => {
        const m = o as THREE.Mesh
        m.geometry?.dispose()
        const mat = m.material as THREE.Material | THREE.Material[] | undefined
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose())
        else mat?.dispose()
      })
      renderer.dispose()
      renderer.domElement.remove()
      labels.domElement.remove()
    },
  }
}

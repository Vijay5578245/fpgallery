/**
 * The one WebGL canvas behind the hub and every room and group. Created once
 * in the app shell and never rebuilt by navigation.
 *
 * The gallery is a tree of levels (see galleryTree() in config.ts). Every
 * level is a 3D space, and each level has one tween (0 = outside, 1 = inside;
 * stepping out is the same tween reversed). How you go in depends on where the
 * level sits:
 *   - a room is seen through its box on the hub (a flat window): the box grows
 *     to the screen and samples the room, drawn into a render target, at the
 *     same pixel;
 *   - a deeper level is a picture on a card in its parent's space (the level
 *     itself, rendered live into a texture). The card flies up out of the space
 *     until it fills the screen, showing the level live as its camera moves in.
 *     It stays a real card the whole way, so depth and layering never jump.
 *     The other cards break into pixels and blow away (and fly back together
 *     on the way out), so you're left looking at the one you chose.
 *
 * Drawing, per frame (one clock: gsap.ticker drives tweens and rendering): the
 * deepest fully-entered level is drawn straight to the screen (at the hub, every
 * room through its box), with the level being entered or left on top of it.
 * When the box or card covers the screen it shows exactly what drawing the level
 * directly would, so the hand-off is invisible.
 *
 * The route is the state: the shell calls goTo(view) when the route changes
 * (and before pushing a route on click, so nothing async sits between a click
 * and the motion starting). The engine then steps out of levels that aren't on
 * the way and into the ones that are, one at a time.
 */
import gsap from 'gsap'
import * as THREE from 'three'
import type { ConceptCard } from '~/utils/api'
import { TUNING, type GalleryNode } from './config'
import { MAX_WINDOW_VERTS, grownWindow, hubBoxes, hubCornerRadius, inRect, roundRectPoly, type Rect } from './geometry'
import { FOV, PICTURE_ASPECT } from './layouts'
import type { View } from './routes'
import { portalFragment, portalVertex } from './shaders'
import { Space } from './space'

export type { View }

export type Phase = 'hub' | 'entering' | 'inside' | 'leaving'

/** A DOM overlay the engine moves every frame. */
export interface FrameOverlay {
  /** The hub box outlines. */
  outlines: { key: string; poly: number[]; opacity: number }[]
  /** The travel bar: where you're headed along the level's path (0..1, kept from when last shown), and whether there's a path to travel. */
  travel: { fraction: number; shown: boolean }
}

/** The card under the pointer while browsing: a concept, or a picture that leads to a level. */
export type HoverTarget = { kind: 'concept'; slug: string } | { kind: 'level'; path: string[] }

/** The DOM layers that fade as you step into a room from the hub. */
export interface EngineChrome {
  hub: HTMLElement
  space: HTMLElement
}

export interface EngineHooks {
  /** Hub boxes changed (the screen resized), one per room in order. */
  onLayout(boxes: { key: string; rect: Rect }[]): void
  /** Pointer moved onto / off a hub box. */
  onHover(key: string | null): void
  onFrame(overlay: FrameOverlay): void
  onPhase(phase: Phase): void
  /** User clicked a hub box or a picture: go to this level. */
  onOpenLevel(path: string[]): void
  /** User clicked a concept card to open it. */
  onOpenConcept(slug: string): void
  /** User clicked the opened card: go to its explanation page. */
  onExplanation(slug: string): void
  /** Pointer moved onto / off the opened card. */
  onOpenCardHover(on: boolean): void
  /** Pointer moved onto a card while browsing (not an opened one), or off all cards (null). */
  onCardHover(target: HoverTarget | null): void
}

/** Pictures are drawn into textures this big (PICTURE_ASPECT wide). */
const PICTURE_W = 1024
const PICTURE_H = Math.round(PICTURE_W / PICTURE_ASPECT)
/**
 * The gallery is white paper: the stage (and the hub page) is pure white, and
 * hub boxes and picture cards are Apple's light grey, so they read as soft
 * panels on the page. As you step in, a box or picture lightens to the stage.
 * Raw sRGB numbers, stored the same on screen and in render targets (see clearTo).
 */
const STAGE = 1 // #ffffff
const TILE = 0.96 // #f5f5f7
const PICTURE_BG = 0.96 // #f5f5f7
/**
 * How far back a picture's level sits, as the window fraction it's drawn for
 * (see Space.update's peekFraction; bigger = closer, bigger cards).
 */
const PICTURE_PEEK = 0.8
/** The other cards have fully scattered by this point of stepping in (linear progress). */
const SCATTER_BY = 0.8
/** A room seen in its hub box sits this much closer than its window's size alone would put it. */
const BOX_ZOOM = 1.25
/** Hub boxes centre their room a little above the middle, clear of the label at the foot. */
const BOX_LIFT_PX = 36

/** One node of the gallery tree, alive: its space, its window, its enter tween. */
class Level {
  readonly children: Level[] = []
  /** Linear progress of stepping in (0 = outside, 1 = inside); eased for the motion. */
  readonly state = { t: 0 }
  readonly tween: gsap.core.Tween
  /** Which way the tween is running, or null when it's at rest. */
  dir: 'in' | 'out' | null = null
  /** This level rendered live, for its card in the parent (null for rooms, whose window is a hub box). Redrawn while hovered. */
  readonly picture: THREE.WebGLRenderTarget | null
  /** Frames left that the picture must be redrawn even though nothing hovers it. */
  dirty = 0
  /** How big its picture shows on screen, as CSS px per picture pixel (sizes the pixel art inside it). */
  pxScale = 1

  constructor(
    readonly node: GalleryNode,
    readonly parent: Level | null,
    /** Position among the parent's cards, or among the hub boxes. */
    readonly index: number,
    readonly space: Space,
    renderer: THREE.WebGLRenderer,
    onDone: (level: Level, reversed: boolean) => void,
  ) {
    this.picture = parent
      ? new THREE.WebGLRenderTarget(PICTURE_W, PICTURE_H, {
          generateMipmaps: true,
          minFilter: THREE.LinearMipmapLinearFilter,
          anisotropy: renderer.capabilities.getMaxAnisotropy(),
        })
      : null
    this.tween = gsap.to(this.state, {
      t: 1,
      duration: TUNING.enterSeconds,
      ease: 'none',
      paused: true,
      onComplete: () => onDone(this, false),
      onReverseComplete: () => onDone(this, true),
    })
  }

  get isLeaf() {
    return this.children.length === 0
  }

  dispose() {
    this.tween.kill()
    this.space.dispose()
    this.picture?.dispose()
  }
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

export class SpacesEngine {
  readonly renderer: THREE.WebGLRenderer
  readonly reduceMotion: boolean

  private host: HTMLElement
  private chrome: EngineChrome
  private hooks: EngineHooks
  private roots: Level[] = []
  private levels = new Map<string, Level>()
  private ease = gsap.parseEase(TUNING.enterEase)

  private rt: THREE.WebGLRenderTarget
  private overlay = new THREE.Scene()
  private overlayCam = new THREE.OrthographicCamera(0, 1, 0, 1, -1, 1) // y down, CSS px
  private portalGeo = new THREE.BufferGeometry()
  private portalPos = new Float32Array(MAX_WINDOW_VERTS * 3)
  private portalMat: THREE.ShaderMaterial
  private portalUniforms = {
    uMap: { value: null as THREE.Texture | null },
    uRes: { value: new THREE.Vector2(1, 1) },
    uBlur: { value: 0 },
  }

  private w = 1
  private h = 1
  private dpr = 1
  private boxes: Rect[] = []
  private radius = 24
  private mouse = new THREE.Vector2()
  private clickNdc = new THREE.Vector2()
  private relMouse = new THREE.Vector2()
  private pointer: { x: number; y: number } | null = null
  private downAt = { x: 0, y: 0 }
  private raycaster = new THREE.Raycaster()
  private grey = new THREE.Color()

  private view: View = { kind: 'page' }
  private started = false
  private paused = false
  private phase: Phase = 'hub'
  /** Levels stepped into (or being stepped into / out of), outermost first. */
  private open: Level[] = []
  /** Where the route wants to be. */
  private target: Level[] = []
  private hoveredBox: Level | null = null
  private hoveredPicture: Level | null = null
  private overOpenCard = false
  private hoveredCard: string | null = null
  private frame: FrameOverlay = { outlines: [], travel: { fraction: 0, shown: false } }
  /** The render target's size in device pixels. */
  private buf = new THREE.Vector2(1, 1)
  private uv = new THREE.Vector2(1, 1)
  private chromeCache = ''

  private frames = new Float32Array(600)
  private frameCount = 0

  constructor(host: HTMLElement, chrome: EngineChrome, tree: GalleryNode[], hooks: EngineHooks) {
    this.host = host
    this.chrome = chrome
    this.hooks = hooks
    this.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    this.renderer.setClearColor(0xffffff, 1)
    this.dpr = Math.min(window.devicePixelRatio, 2)
    this.renderer.setPixelRatio(this.dpr)
    host.appendChild(this.renderer.domElement)
    this.renderer.domElement.style.display = 'block'

    // Same MSAA as the canvas, so the window path matches the direct path.
    this.rt = new THREE.WebGLRenderTarget(1, 1, { samples: 4 })
    this.portalUniforms.uMap.value = this.rt.texture
    this.portalGeo.setAttribute('position', new THREE.BufferAttribute(this.portalPos, 3).setUsage(THREE.DynamicDrawUsage))
    const index: number[] = []
    for (let i = 1; i < MAX_WINDOW_VERTS - 1; i++) index.push(0, i, i + 1) // triangle fan (windows are convex)
    this.portalGeo.setIndex(index)
    this.portalMat = new THREE.ShaderMaterial({
      uniforms: this.portalUniforms,
      vertexShader: portalVertex,
      fragmentShader: portalFragment,
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false,
    })
    const portal = new THREE.Mesh(this.portalGeo, this.portalMat)
    portal.frustumCulled = false
    this.overlay.add(portal)

    // Every level exists from the start, so a deep link can land anywhere before cards load.
    this.roots = tree.map((node, i) => this.build(node, null, i))

    this.resize()
    this.renderer.compile(this.overlay, this.overlayCam)
    host.addEventListener('pointermove', this.onMove)
    host.addEventListener('pointerdown', this.onDown)
    host.addEventListener('pointerup', this.onUp)
    host.addEventListener('pointerleave', this.onLeave)
    host.addEventListener('wheel', this.onWheel, { passive: true })
    window.addEventListener('resize', this.resize)
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost)
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored)
    gsap.ticker.add(this.tick)
  }

  private build(node: GalleryNode, parent: Level | null, index: number): Level {
    const space = new Space(node.layout, node.accent, node.motif, node.backdrop)
    space.setAspect(this.w / this.h)
    const level = new Level(node, parent, index, space, this.renderer, this.onTweenDone)
    if (this.reduceMotion) level.tween.duration(0.45)
    this.levels.set(node.key, level)
    node.children.forEach((child, i) => level.children.push(this.build(child, level, i)))
    return level
  }

  /**
   * Build every level's cards, deepest first (a picture needs its level's
   * cards before it can be drawn), then fade the rooms in on the hub.
   */
  async load(concepts: Map<string, ConceptCard>) {
    const loadLevel = async (level: Level): Promise<void> => {
      await Promise.all(level.children.map(loadLevel))
      const sources = level.isLeaf
        ? level.node.concepts.map((slug) => ({ id: slug, image: concepts.get(slug)?.figure_url }))
        : level.children.map((c) => ({ id: c.node.path.at(-1)!, texture: c.picture!.texture, aspect: PICTURE_ASPECT }))
      await level.space.load(sources, this.renderer)
      for (const c of level.children) this.drawPicture(c, 0)
      level.space.warm(this.renderer, this.rt)
      if (level.parent) {
        level.space.peek.v = 1
        level.dirty = 90 // its cards fade in over ~0.6 s
      } else gsap.to(level.space.peek, { v: 1, duration: 1.1, ease: 'power2.out' })
      if (level === this.open.at(-1)) this.selectConcept(true)
    }
    await Promise.all(this.roots.map(loadLevel))
  }

  /** Make the canvas match a route. Safe to call repeatedly with the same view. */
  goTo(view: View) {
    const prev = this.view
    const instant = !this.started || prev.kind === 'page'
    // Back from an explanation page (not a fresh load): pull back out of the picture.
    const emerge = this.started && prev.kind === 'page' && view.kind === 'space' && !!view.concept
    this.view = view
    this.started = true

    this.setOverOpenCard(false)
    this.setHoveredCard(null)
    this.setPictureHover(null)
    this.open.at(-1)?.space.hover(-1)

    if (view.kind === 'page') {
      // Concept pages and /compose: stop drawing, but keep everything alive so coming back is instant.
      this.paused = true
      this.host.style.visibility = 'hidden'
      return
    }
    this.paused = false
    this.host.style.visibility = ''
    this.target = view.kind === 'space' ? this.levelsOn(view.path) : []

    if (instant) {
      this.jump()
      if (emerge && !this.reduceMotion) this.open.at(-1)?.space.emerge()
    } else this.advance()
  }

  /** The levels from the hub down to `path` (stops at the first unknown segment). */
  private levelsOn(path: string[]): Level[] {
    const out: Level[] = []
    for (let i = 1; i <= path.length; i++) {
      const level = this.levels.get(path.slice(0, i).join('/'))
      if (!level) break
      out.push(level)
    }
    return out
  }

  /**
   * One step toward the target: leave the deepest open level that isn't on the
   * way, else finish entering the current one, else enter the next. Called
   * again whenever a step finishes, until open === target.
   */
  private advance() {
    const open = this.open
    const target = this.target
    let same = 0
    while (same < open.length && same < target.length && open[same] === target[same]) same++

    const top = open.at(-1)
    if (top && open.length > same) {
      if (top.dir !== 'out') this.stepOut(top)
      return
    }
    if (top && top.state.t < 1) {
      if (top.dir !== 'in') this.stepIn(top)
      return
    }
    if (target.length > open.length) {
      const next = target[open.length]!
      open.push(next)
      this.stepIn(next)
      return
    }
    this.settle(false)
  }

  private stepIn(level: Level) {
    level.dir = 'in'
    if (!level.parent) {
      this.setHoverBox(null)
      for (const r of this.roots) this.setLive(r, r === level)
    }
    level.tween.play()
    this.setPhase('entering')
  }

  private stepOut(level: Level) {
    level.dir = 'out'
    level.space.select(-1)
    level.space.hover(-1)
    if (level.state.t === 0) {
      level.tween.pause()
      this.onTweenDone(level, true) // hadn't started growing: nothing to reverse
      return
    }
    level.tween.reverse()
    this.setPhase('leaving')
  }

  private onTweenDone = (level: Level, reversed: boolean) => {
    level.dir = null
    if (reversed) {
      if (this.open.at(-1) === level) this.open.pop()
      level.parent?.space.land(level.index)
      level.parent?.space.scatter(-1, 0)
      level.space.resetTravel()
      level.dirty = 2 // redraw its picture as it is now
    }
    this.advance()
  }

  /** Land on the target with no animation (first load, or coming back from a page). */
  private jump() {
    const on = new Set(this.target)
    for (const level of this.levels.values()) {
      const inside = on.has(level)
      level.dir = null
      level.tween.pause().progress(inside ? 1 : 0, true)
      level.space.select(-1, true)
      level.space.scatter(-1, 0)
      if (!inside) {
        level.space.resetTravel()
        level.parent?.space.land(level.index)
      }
      gsap.killTweensOf(level.space.live)
      level.space.live.v = !level.parent && inside ? 1 : 0
    }
    this.open = [...this.target]
    this.setHoverBox(null)
    this.settle(true)
  }

  /** At the target: open the route's concept and say where we are. */
  private settle(instant: boolean) {
    this.selectConcept(instant)
    this.setPhase(this.open.length ? 'inside' : 'hub')
    if (!this.open.length) this.updateHover(true)
  }

  /** The route's opened concept, on the level you're in (once you're fully in it). */
  private selectConcept(instant: boolean) {
    const top = this.open.at(-1)
    if (!top?.isLeaf || top.state.t < 1 || this.view.kind !== 'space') return
    top.space.select(top.space.indexOf(this.view.concept), instant)
  }

  // ---- hover & input -------------------------------------------------------

  private setPhase(p: Phase) {
    if (p === this.phase) return
    this.phase = p
    if (p !== 'inside') {
      this.setHoveredCard(null)
      this.setPictureHover(null)
    }
    this.hooks.onPhase(p)
    this.updateCursor(false)
  }

  private setLive(level: Level, on: boolean) {
    gsap.to(level.space.live, {
      v: on ? 1 : 0,
      duration: on ? TUNING.liveInSeconds : TUNING.liveOutSeconds,
      ease: on ? 'power2.out' : 'power2.inOut',
      overwrite: true,
    })
  }

  private setHoverBox(level: Level | null) {
    if (level === this.hoveredBox) return
    this.hoveredBox = level
    this.hooks.onHover(level?.node.key ?? null)
  }

  /** At the hub: the box under the pointer wakes up; the others settle back to still. */
  private updateHover(force = false) {
    if (this.phase !== 'hub') return
    const p = this.pointer
    const i = p ? this.boxes.findIndex((r) => inRect(p.x, p.y, r)) : -1
    const level = this.roots[i] ?? null
    if (level === this.hoveredBox && !force) return
    this.setHoverBox(level)
    for (const r of this.roots) this.setLive(r, r === level)
    this.updateCursor(false)
  }

  /** In a level with pictures: the picture under the pointer wakes up; the previous one settles. */
  private setPictureHover(level: Level | null) {
    if (level === this.hoveredPicture) return
    const prev = this.hoveredPicture
    if (prev) {
      this.setLive(prev, false)
      prev.dirty = Math.max(prev.dirty, 40) // keep drawing while it settles
    }
    if (level) this.setLive(level, true)
    this.hoveredPicture = level
  }

  private setOverOpenCard(on: boolean) {
    if (on === this.overOpenCard) return
    this.overOpenCard = on
    this.hooks.onOpenCardHover(on)
  }

  private setHoveredCard(target: HoverTarget | null) {
    const key = target ? (target.kind === 'concept' ? target.slug : target.path.join('/')) : null
    if (key === this.hoveredCard) return
    this.hoveredCard = key
    this.hooks.onCardHover(target)
  }

  private updateCursor(overCard: boolean) {
    const pointer = (this.phase === 'hub' && !!this.hoveredBox) || (this.phase === 'inside' && overCard)
    this.host.style.cursor = pointer ? 'pointer' : 'default'
  }

  /** The pointer in normalised device coordinates (-1..1, y up), written into `out`. */
  private ndc(e: PointerEvent, out: THREE.Vector2) {
    return out.set((e.clientX / this.w) * 2 - 1, -(e.clientY / this.h) * 2 + 1)
  }

  private onMove = (e: PointerEvent) => {
    this.pointer = { x: e.clientX, y: e.clientY }
    this.ndc(e, this.mouse)
    if (this.phase === 'hub') return this.updateHover()
    const top = this.open.at(-1)
    if (this.phase !== 'inside' || !top) return
    const hit = top.space.pick(this.mouse, this.raycaster)
    this.updateCursor(hit >= 0)
    top.space.hover(hit)
    if (top.isLeaf) {
      this.setOverOpenCard(hit >= 0 && hit === top.space.selected)
      this.setHoveredCard(hit >= 0 && top.space.selected < 0 ? { kind: 'concept', slug: top.space.cards[hit]!.id } : null)
    } else {
      const child = top.children[hit] ?? null
      this.setPictureHover(child)
      this.setHoveredCard(child ? { kind: 'level', path: child.node.path } : null)
    }
  }

  private onLeave = () => {
    this.pointer = null
    this.setOverOpenCard(false)
    this.setHoveredCard(null)
    this.setPictureHover(null)
    this.open.at(-1)?.space.hover(-1)
    this.updateHover()
  }

  private onDown = (e: PointerEvent) => {
    this.downAt = { x: e.clientX, y: e.clientY }
  }

  private onUp = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - this.downAt.x, e.clientY - this.downAt.y) > 6) return // a drag
    if (this.phase === 'hub') {
      this.pointer = { x: e.clientX, y: e.clientY }
      this.updateHover()
      if (this.hoveredBox) this.hooks.onOpenLevel(this.hoveredBox.node.path)
      return
    }
    const top = this.open.at(-1)
    if (this.phase !== 'inside' || !top) return
    // Only cards react. A picture steps you in; a concept card opens, and the
    // opened card leads to its explanation. Empty space does nothing.
    const space = top.space
    const hit = space.pick(this.ndc(e, this.clickNdc), this.raycaster)
    if (hit < 0) return
    if (!top.isLeaf) {
      this.setHoveredCard(null)
      this.hooks.onOpenLevel(top.children[hit]!.node.path)
    } else if (hit === space.selected) {
      this.setOverOpenCard(false)
      this.hooks.onExplanation(space.cards[hit]!.id)
    } else if (space.selected < 0) {
      this.setHoveredCard(null)
      this.hooks.onOpenConcept(space.cards[hit]!.id)
    }
  }

  /** The travel bar was dragged: move along the current level's path (0..1). */
  travelTo(fraction: number) {
    if (this.phase !== 'inside') return
    this.open.at(-1)?.space.travelTo(fraction)
    this.setHoveredCard(null)
  }

  private onWheel = (e: WheelEvent) => {
    if (this.phase !== 'inside') return
    this.open.at(-1)?.space.wheel(e.deltaY)
    // The cards slide away under a still pointer: drop the title tag until it moves again.
    this.setHoveredCard(null)
  }

  /**
   * The GPU dropped the canvas (a driver reset, too many tabs with WebGL).
   * Stop drawing until the browser gives it back; three re-uploads textures
   * and render targets on its own, and every picture is redrawn once.
   */
  private contextLost = false
  private onContextLost = (e: Event) => {
    e.preventDefault() // tells the browser we'll handle the restore
    this.contextLost = true
  }

  private onContextRestored = () => {
    this.contextLost = false
    for (const level of this.levels.values()) level.dirty = Math.max(level.dirty, 2)
  }

  private resize = () => {
    this.w = Math.max(1, window.innerWidth)
    this.h = Math.max(1, window.innerHeight)
    this.renderer.setSize(this.w, this.h)
    const buf = this.renderer.getDrawingBufferSize(new THREE.Vector2())
    this.rt.setSize(buf.x, buf.y)
    this.buf.copy(buf)
    this.portalUniforms.uRes.value.copy(buf)
    this.overlayCam.right = this.w
    this.overlayCam.bottom = this.h
    this.overlayCam.updateProjectionMatrix()
    for (const level of this.levels.values()) {
      level.space.setAspect(this.w / this.h)
      level.space.pxPerUnit = buf.y / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)))
      level.dirty = Math.max(level.dirty, 2)
    }
    this.boxes = hubBoxes(this.w, this.h, this.roots.length)
    this.radius = hubCornerRadius(this.w)
    this.hooks.onLayout(this.roots.map((r, i) => ({ key: r.node.key, rect: this.boxes[i]! })))
  }

  // ---- drawing ---------------------------------------------------------------

  /** Pointer relative to a rectangle's centre, -1..1 across it (0 when there's no pointer). */
  private mouseIn(r: Rect | null): THREE.Vector2 {
    const p = this.pointer
    if (!p || !r) return this.relMouse.set(0, 0)
    return this.relMouse.set(
      Math.max(-1, Math.min(1, ((p.x - (r.x0 + r.x1) / 2) / Math.max(1, r.x1 - r.x0)) * 2)),
      Math.max(-1, Math.min(1, (-(p.y - (r.y0 + r.y1) / 2) / Math.max(1, r.y1 - r.y0)) * 2)),
    )
  }

  /**
   * Clear colour: grey v as stored, wherever we're drawing. three converts a
   * clear colour to sRGB for the screen but not for a render target, so the
   * same raw number is named in the colour space that lands it unchanged.
   */
  private clearTo(v: number) {
    const toScreen = this.renderer.getRenderTarget() === null
    this.grey.setRGB(v, v, Math.min(1, v + 0.008), toScreen ? THREE.SRGBColorSpace : THREE.LinearSRGBColorSpace)
    this.renderer.setClearColor(this.grey, 1)
  }

  /** Clear the bound target to grey v and draw a space into it. */
  private renderSpace(space: Space, v: number) {
    this.clearTo(v)
    this.renderer.clear()
    this.renderer.render(space.scene, space.camera)
  }

  /**
   * Draw a room through its hub box at progress t (0 = resting in the box,
   * 1 = filling the screen): into the render target, then the box polygon
   * samples it at the same pixel. The room's camera starts centred on the box
   * and ends on the screen, so the room appears to sit behind the page.
   */
  private drawBox(room: Level, dt: number) {
    const r = this.boxes[room.index]
    if (!r) return
    const t = this.ease(room.state.t)
    const k = 1 - t
    const space = room.space
    space.camera.aspect = this.w / this.h
    space.enter = t
    // Resting, a hovered room drifts with the pointer within its box; once you step in, the whole screen.
    const mouse = this.open.includes(room) ? this.mouse : this.mouseIn(r)
    const fraction = Math.min((r.x1 - r.x0) / this.w, ((r.y1 - r.y0) / this.h) * 0.7) * BOX_ZOOM
    const sx = ((r.x0 + r.x1 - this.w) / 2) * k
    const sy = ((r.y0 + r.y1 - this.h) / 2 - BOX_LIFT_PX) * k
    const boxShape = (r.x1 - r.x0) / (r.y1 - r.y0)
    space.frame.set(sx / this.w, -sy / this.h, THREE.MathUtils.lerp((r.y1 - r.y0) / this.h, 1, t), THREE.MathUtils.lerp(boxShape, this.w / this.h, t))
    space.pxScale = 1
    space.update(dt, mouse, this.w, this.h, sx, sy, fraction)

    const R = this.renderer
    this.rt.viewport.set(0, 0, this.buf.x, this.buf.y)
    this.rt.scissorTest = false
    R.setRenderTarget(this.rt)
    this.renderSpace(space, THREE.MathUtils.lerp(TILE, STAGE, t))
    R.setRenderTarget(null)

    this.setPortal(grownWindow(r, this.radius, t, this.w, this.h))
    this.portalUniforms.uBlur.value = this.reduceMotion ? 0 : TUNING.blurPx * this.dpr * Math.sin(Math.PI * t)
    R.autoClear = false
    R.render(this.overlay, this.overlayCam)
    R.autoClear = true
  }

  /** Place a level's camera and cards for filling the screen (drawn after anything flying in it is placed). */
  private updateFull(level: Level, dt: number) {
    const space = level.space
    space.camera.aspect = this.w / this.h
    space.enter = 1
    space.pxScale = 1
    space.update(dt, this.mouse, this.w, this.h, 0, 0, 1)
  }

  /**
   * A level being stepped into or out of from its parent: its card flies
   * between its hook and the screen (Space.fly) while the level is drawn live,
   * at the card's current shape and on-screen size, into a corner of the
   * render target that the card shows. Call after updateFull(parent).
   */
  private drawFlight(level: Level, dt: number) {
    const parent = level.parent!.space
    const e = this.ease(level.state.t)
    const { aspect, heightFraction } = parent.fly(level.index, e)
    // The other cards are pixels blown away by the time this one is most of the way up.
    parent.scatter(level.index, clamp01(level.state.t / SCATTER_BY))
    let ph = Math.min(this.buf.y, Math.max(2, Math.ceil(heightFraction * this.buf.y * 1.25)))
    let pw = Math.ceil(ph * aspect)
    if (pw > this.buf.x) {
      pw = this.buf.x
      ph = Math.max(2, Math.ceil(pw / aspect))
    }
    parent.show(level.index, this.rt.texture, this.uv.set(pw / this.buf.x, ph / this.buf.y))

    this.drawPictures(level, dt) // its own pictures, if it has any
    const space = level.space
    space.camera.aspect = aspect
    space.enter = e
    space.pxScale = (heightFraction * this.h) / ph
    space.update(dt, this.mouse, pw, ph, 0, 0, PICTURE_PEEK)
    const R = this.renderer
    this.rt.viewport.set(0, 0, pw, ph)
    this.rt.scissor.set(0, 0, pw, ph)
    this.rt.scissorTest = true
    R.setRenderTarget(this.rt)
    this.renderSpace(space, THREE.MathUtils.lerp(PICTURE_BG, STAGE, e)) // the card's grey lightens to the stage as it fills the screen
    R.setRenderTarget(null)
    space.camera.aspect = this.w / this.h
  }

  /**
   * Redraw a level's picture (the texture on its parent's card): the level as
   * its card shows it at rest, on light grey, exactly how drawFlight starts.
   * A still picture keeps its last frame.
   */
  private drawPicture(level: Level, dt: number) {
    if (!level.picture) return
    this.drawPictures(level, dt) // its own pictures first, if it has any
    const space = level.space
    space.camera.aspect = PICTURE_ASPECT
    space.enter = 0
    space.pxScale = level.pxScale
    const rect = this.hoveredPicture === level ? level.parent!.space.screenRect(level.index, this.w, this.h) : null
    space.update(dt, this.mouseIn(rect), PICTURE_W, PICTURE_H, 0, 0, PICTURE_PEEK)
    this.renderer.setRenderTarget(level.picture)
    this.renderSpace(space, PICTURE_BG)
    this.renderer.setRenderTarget(null)
    space.camera.aspect = this.w / this.h
  }

  /** Redraw the pictures on a level's cards that need it: hovered, settling, or just loaded. */
  private drawPictures(level: Level, dt: number) {
    for (const child of level.children) {
      if (child.state.t > 0) continue // it's flying: drawFlight draws it live instead
      // Shown a lot bigger or smaller than when last drawn (a room growing out of its hub box): redraw, so its pixel art fits the new size.
      const r = level.space.screenRect(child.index, this.w, this.h)
      const scale = r ? Math.max(0.02, (r.y1 - r.y0) / PICTURE_H) : child.pxScale
      if (Math.abs(scale - child.pxScale) > child.pxScale * 0.1) {
        child.pxScale = scale
        child.dirty = Math.max(child.dirty, 2)
      }
      if (child.space.live.v > 0.001 || child.dirty > 0) {
        this.drawPicture(child, dt)
        if (child.dirty > 0) child.dirty--
      }
    }
  }

  private setPortal(poly: number[]) {
    const n = Math.min(poly.length / 2, MAX_WINDOW_VERTS)
    for (let i = 0; i < n; i++) {
      this.portalPos[i * 3] = poly[i * 2]!
      this.portalPos[i * 3 + 1] = poly[i * 2 + 1]!
      this.portalPos[i * 3 + 2] = 0
    }
    this.portalGeo.attributes.position!.needsUpdate = true
    this.portalGeo.setDrawRange(0, Math.max(0, n - 2) * 3)
  }

  /**
   * Hub chrome, box outlines: all follow the room being entered or left, in
   * seconds along its tween (not eased), so labels fade at the start and the
   * entered box's outline stays until its edges reach the screen.
   */
  private drawHubOverlay() {
    const room = this.open[0]
    const s = room ? room.state.t * room.tween.duration() : 0
    const D = room ? room.tween.duration() : 1
    const out = Math.min(TUNING.chromeOutSeconds, D)
    const inn = Math.min(TUNING.chromeInSeconds, D)
    const fadeLen = D * TUNING.outlineFadeFraction
    const hubOpacity = 1 - clamp01(s / out)
    const spaceOpacity = clamp01((s - (D - inn)) / inn)
    const outline = 1 - Math.pow(clamp01((s - (D - fadeLen)) / fadeLen), 2)

    const key = `${hubOpacity.toFixed(3)}|${spaceOpacity.toFixed(3)}`
    if (key !== this.chromeCache) {
      this.chromeCache = key
      this.chrome.hub.style.opacity = String(hubOpacity)
      this.chrome.space.style.opacity = String(spaceOpacity)
    }
    this.frame.outlines = this.roots.map((r, i) => ({
      key: r.node.key,
      poly: r === room ? grownWindow(this.boxes[i]!, this.radius, this.ease(r.state.t), this.w, this.h) : roundRectPoly(this.boxes[i]!, this.radius),
      opacity: r === room ? outline : room ? hubOpacity : 1,
    }))
  }

  private tick = (_time: number, deltaMs: number) => {
    this.frames[this.frameCount++ % this.frames.length] = deltaMs
    if (this.paused || this.contextLost) return
    const dt = Math.min(deltaMs, 100) / 1000 // cap after a tab switch
    const R = this.renderer

    // The deepest level that's fully in is the backdrop; the one after it (if any) is moving.
    let settled = 0
    while (settled < this.open.length && this.open[settled]!.state.t >= 1) settled++
    const base = this.open[settled - 1] ?? null
    const moving = this.open[settled] ?? null

    if (base) {
      // Inside a level: it fills the screen, with a picture flying in or out of it.
      this.drawPictures(base, dt)
      this.updateFull(base, dt)
      if (moving) this.drawFlight(moving, dt)
      R.setRenderTarget(null)
      this.clearTo(STAGE)
      R.render(base.space.scene, base.space.camera)
    } else {
      // The hub: the white page, every room in its box, the one being entered last (on top).
      R.setRenderTarget(null)
      this.clearTo(STAGE)
      R.clear()
      for (const room of this.roots) {
        if (room === moving || room.space.peek.v < 0.0005) continue
        this.drawPictures(room, dt)
        this.drawBox(room, dt)
      }
      if (moving) {
        this.drawPictures(moving, dt)
        this.drawBox(moving, dt)
      }
    }

    this.drawHubOverlay()
    const top = this.open.at(-1)
    this.frame.travel.shown = this.phase === 'inside' && !!top && top.space.travelMax > 0 && top.space.selected < 0
    if (this.frame.travel.shown) this.frame.travel.fraction = top!.space.travelFraction // hidden: hold still while it fades
    this.hooks.onFrame(this.frame)
  }

  /** Rolling frame stats over the last N frames (for the ?fps readout). */
  stats(n = 240) {
    const count = Math.min(n, this.frameCount, this.frames.length)
    const arr: number[] = []
    for (let i = 0; i < count; i++) arr.push(this.frames[(this.frameCount - 1 - i) % this.frames.length]!)
    const sorted = [...arr].sort((a, b) => a - b)
    const mean = arr.reduce((s, x) => s + x, 0) / (arr.length || 1)
    return { fps: 1000 / mean, p95: sorted[Math.floor(0.95 * (sorted.length - 1))] ?? 0, max: sorted.at(-1) ?? 0 }
  }

  destroy() {
    gsap.ticker.remove(this.tick)
    this.host.removeEventListener('pointermove', this.onMove)
    this.host.removeEventListener('pointerdown', this.onDown)
    this.host.removeEventListener('pointerup', this.onUp)
    this.host.removeEventListener('pointerleave', this.onLeave)
    this.host.removeEventListener('wheel', this.onWheel)
    window.removeEventListener('resize', this.resize)
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost)
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored)
    for (const level of this.levels.values()) level.dispose()
    this.rt.dispose()
    this.portalGeo.dispose()
    this.portalMat.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}

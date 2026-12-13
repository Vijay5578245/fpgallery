/**
 * One level's 3D space: its scene, camera, layout and cards.
 *
 * The engine owns the clock and decides when and where a space is drawn. A
 * space only knows how to place its cards and where its camera is, given
 *   - reveal (0..1): the cards fading in once loaded,
 *   - live   (0..1): its window is hovered, so the peek follows the pointer,
 *   - enter  (0..1): the camera moving from its peek pose to its inside pose.
 * Cards are figures drawn as pixel art (see artChunk in shaders.ts); hovering
 * one lifts it toward you and resolves it into the crisp figure. A card
 * that leads deeper can fly up to fill the screen (see fly()) while the others
 * break into pixels and blow away (see scatter()).
 *
 * Two things keep long corridors readable: depth fog (cards far ahead fade and
 * can't be clicked until you scroll closer) and near fade (cards dissolve as
 * the camera passes them instead of ballooning across the screen).
 */
import gsap from 'gsap'
import * as THREE from 'three'
import { hexToRgb } from '../color'
import { CARD_RADIUS, bakePrint } from './cards'
import { TUNING, type LayoutKind, type Motif } from './config'
import { Backdrop } from './backdrop'
import type { Rect } from './geometry'
import { FOV, PEEK_REF_FRACTION, makeLayout, type Placement, type SpaceLayout } from './layouts'
import { CardParticles, scatterUniforms, type ScatterUniforms } from './scatter'
import { cardFragment, cardVertex } from './shaders'
import { Spring } from './spring'

/** What a card shows: a figure to bake into a print, or a live texture (a deeper level's picture). */
export interface CardSource {
  id: string
  image?: string | null
  texture?: THREE.Texture
  aspect?: number
}

interface Card {
  id: string
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  uniforms: ScatterUniforms & {
    uTexture: { value: THREE.Texture | null }
    uOpacity: { value: number }
    uRadius: { value: number }
    uAspect: { value: number }
    uUvScale: { value: THREE.Vector2 }
    uArt: { value: number }
    uResolve: { value: number }
    uDots: { value: THREE.Vector2 }
    uDotLod: { value: number }
    uGlow: { value: THREE.Vector3 }
    uBase: { value: THREE.Vector3 }
  }
  home: Placement
  /** 0 → 1 once the texture is on the GPU. */
  ready: { v: number }
  /** 1 normally; fades to 0 for the other cards while one is open. */
  fade: { v: number }
  /** 0 at rest, 1 lifted toward the viewer (hover). */
  lift: Spring
  /** 0: pixel art, 1: the crisp figure (hovered or opened). */
  resolve: Spring
  /** Halftone rows it's drawn with now (follows its size on screen), and its print's height in pixels (0: no print). */
  rows: number
  texH: number
  /** Baked here (disposed with the space), as opposed to a texture lent by the engine. */
  ownsTexture: boolean
  /** What it shows at rest (fly() swaps in the live view while it flies). */
  restTexture: THREE.Texture | null
  /** Its pixels, once it has scattered or peeled at least once. */
  particles: CardParticles | null
}

const geometry = new THREE.PlaneGeometry(1, 1)
/** How far a hovered card rises toward the viewer, in world units. */
const LIFT = 0.22
const CORNERS = [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]] as const
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
/** How far in front of the camera a flown card sits once it fills the view. */
const FILL_DISTANCE = 1
const ONE = new THREE.Vector2(1, 1)
const IDENTITY = new THREE.Quaternion()
/** Halftone cells down a figure card (across follows its shape, so cells are square). */
const DOT_ROWS = 56
/** Smallest halftone cell, in CSS px on screen; a card too small for DOT_ROWS of these gets fewer, bigger dots (down to MIN_DOT_ROWS). */
const DOT_PX = 2.2
const MIN_DOT_ROWS = 14
/** Rows change in steps of this, so the grid jumps cleanly between resolutions instead of swimming. */
const DOT_STEP = 7
/** The cards' own surface, sRGB: Apple's light grey, like the pictures (engine PICTURE_BG). */
const CARD_BASE = new THREE.Vector3(0.96, 0.96, 0.968)

/** A hex colour as its sRGB numbers, untouched (the card shaders write sRGB straight out). */
const srgb = (hex: string) => new THREE.Vector3(...hexToRgb(hex))

/** How visible a card is at view depth d (from the inside camera): near fade × depth fog. */
function depthAlpha(d: number, fogged: boolean): number {
  const near = THREE.MathUtils.smoothstep(d, TUNING.nearFade[0], TUNING.nearFade[1])
  const fog = fogged ? 1 - THREE.MathUtils.smoothstep(d, TUNING.fog[0], TUNING.fog[1]) : 1
  return near * fog
}

export class Space {
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200)
  readonly layout: SpaceLayout
  cards: Card[] = []

  /** Tweened by the engine (see the class comment). */
  readonly peek = { v: 0 }
  readonly live = { v: 0 }
  enter = 0

  selected = -1
  private pendingSelect: number | null = null
  private focus = new THREE.Vector3()
  /** 0 = gallery view, 1 = camera facing the opened card. A spring, so open/close can be interrupted. */
  private focusMix = new Spring(0, { duration: 0.9 })
  /** 1 = camera right up against the opened card; springs to 0 when coming back from its page. */
  private emergeMix = new Spring(0, { duration: 1.0 })
  private hovered = -1
  private travel = 0
  private travelTarget = 0
  private mouse = new THREE.Vector2()
  private tmp = new THREE.Vector3()
  private m = new THREE.Matrix4()
  private q = new THREE.Quaternion()
  private s = new THREE.Vector3()
  private push = new THREE.Vector3()
  /** Device px per world unit at distance 1 on the screen (sizes the flying pixels). Set by the engine on resize. */
  pxPerUnit = 1000
  private alphas: number[] = []
  private decorate: ((alpha: number[], reveal: number) => void) | null = null

  private backdrop: Backdrop
  private clock = 0
  /**
   * The window this space is seen through, for its backdrop: centre offset
   * (uv), height (fraction of the view) and shape (width / height; 0 = the
   * camera's). Set by the engine before update(); the full view by default.
   */
  readonly frame = new THREE.Vector4(0, 0, 1, 0)
  private frameNow = new THREE.Vector4()
  /**
   * How many drawing units (the h given to update) make one CSS px on screen.
   * 1 when drawn straight to the screen; smaller when this space is drawn
   * into a picture that's then shown smaller. Set by the engine before update().
   */
  pxScale = 1

  /** @param backdrop how strongly the motif behind the cards shows */
  constructor(kind: LayoutKind, private accent: string, motif: Motif, backdrop: number) {
    this.layout = makeLayout(kind)
    this.camera.position.copy(this.layout.peek)
    this.backdrop = new Backdrop(motif, srgb(accent), backdrop)
    this.scene.add(this.backdrop.mesh)
  }

  /** Build the cards and upload every texture to the GPU before anyone looks. */
  async load(sources: CardSource[], renderer: THREE.WebGLRenderer): Promise<void> {
    const L = this.layout
    L.fit?.(this.camera.aspect, sources.length)
    const placements = L.place(sources.length)
    const H = L.cardHeight
    const glow = srgb(this.accent)

    this.cards = sources.map((src, i) => {
      const uniforms = {
        uTexture: { value: null as THREE.Texture | null },
        uOpacity: { value: 0 },
        uRadius: { value: 0 },
        uAspect: { value: 1 },
        uUvScale: { value: new THREE.Vector2(1, 1) },
        uArt: { value: src.texture ? 0 : 1 },
        uResolve: { value: 0 },
        uDots: { value: new THREE.Vector2(DOT_ROWS, DOT_ROWS) },
        uDotLod: { value: 0 },
        uGlow: { value: glow },
        uBase: { value: CARD_BASE },
        ...scatterUniforms(),
      }
      const mesh = new THREE.Mesh(
        geometry,
        new THREE.ShaderMaterial({ uniforms, vertexShader: cardVertex, fragmentShader: cardFragment, transparent: true, depthWrite: false }),
      )
      const home = placements[i]!
      mesh.position.copy(home.position)
      mesh.rotation.y = home.yaw
      mesh.scale.set(H, H, 1)
      mesh.userData.index = i
      mesh.visible = false
      this.scene.add(mesh)
      return {
        id: src.id,
        mesh,
        uniforms,
        home,
        ready: { v: 0 },
        fade: { v: 1 },
        lift: new Spring(0, { duration: 0.45, bounce: 0.12 }),
        resolve: new Spring(0, { duration: 0.7 }),
        rows: 0,
        texH: 0,
        ownsTexture: !src.texture,
        restTexture: null,
        particles: null,
      }
    })
    this.alphas = this.cards.map(() => 0)
    this.decorate = L.decorate?.(this.scene, placements, this.accent) ?? null

    // Compile the shader programs now, not on first sight (a compile is a 20–100 ms hitch).
    renderer.compile(this.scene, this.camera)

    const maxAniso = renderer.capabilities.getMaxAnisotropy()
    await Promise.all(
      this.cards.map(async (card, i) => {
        const src = sources[i]!
        let texture = src.texture
        let aspect = src.aspect ?? 1
        if (!texture && src.image) {
          const print = await bakePrint(src.image).catch((err: unknown) => {
            console.warn(`Couldn't load the figure for ${src.id}`, err) // that card stays hidden; the rest load
            return null
          })
          if (!print) return
          texture = print.texture
          aspect = print.aspect
          texture.anisotropy = maxAniso
          renderer.initTexture(texture) // upload now, so the first frame that shows it doesn't stall
          card.texH = print.texture.image.height // fitDots sizes its halftone from here on
        }
        if (!texture) return
        card.uniforms.uRadius.value = CARD_RADIUS
        card.uniforms.uAspect.value = aspect
        card.uniforms.uTexture.value = card.restTexture = texture
        card.mesh.scale.x = H * aspect
        card.mesh.visible = true
        gsap.to(card.ready, { v: 1, duration: 0.6, ease: 'power2.out' })
      }),
    )
    // A deep link asked for a card before the cards existed: open it now that they have their sizes.
    if (this.pendingSelect !== null) this.select(this.pendingSelect, true)
  }

  /** Draw every card once, off-screen, so the GPU's first-draw setup happens now instead of on first sight. */
  warm(renderer: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget) {
    const prev = this.cards.map((c) => [c.mesh.visible, c.uniforms.uOpacity.value] as const)
    for (const c of this.cards) {
      c.mesh.visible = c.uniforms.uTexture.value !== null
      c.uniforms.uOpacity.value = 0.001
    }
    renderer.setRenderTarget(target)
    renderer.render(this.scene, this.camera)
    renderer.setRenderTarget(null)
    this.cards.forEach((c, i) => {
      c.mesh.visible = prev[i]![0]
      c.uniforms.uOpacity.value = prev[i]![1]
    })
  }

  setAspect(aspect: number) {
    this.camera.aspect = aspect
    if (!this.layout.fit) return
    this.layout.fit(aspect, this.cards.length)
    // A new shape can change the arrangement (the grid's columns): move the cards to their new homes.
    this.layout.place(this.cards.length).forEach((p, i) => {
      const c = this.cards[i]!
      c.home.position.copy(p.position)
      c.home.yaw = p.yaw
      c.mesh.position.x = p.position.x
      c.mesh.position.y = p.position.y
      if (i !== this.selected) c.mesh.rotation.y = p.yaw
    })
    if (this.selected >= 0) this.placeFocus(this.cards[this.selected]!)
  }

  /** Lift the card under the pointer (-1: none); the others settle back. */
  hover(index: number) {
    if (index === this.hovered) return
    const prev = this.cards[this.hovered]
    if (prev) prev.lift.target = 0
    const next = this.cards[index]
    if (next) next.lift.target = 1
    this.hovered = index
  }

  /**
   * Where the camera sits for an opened card: facing it, about half the screen
   * tall, a little left of centre so the title and summary have room.
   */
  private placeFocus(card: Card) {
    const byHeight = card.mesh.scale.y / 0.5 / (2 * TAN)
    const byWidth = card.mesh.scale.x / 0.56 / (2 * TAN * this.camera.aspect)
    const p = card.home.position
    const d = Math.max(byHeight, byWidth)
    this.focus.set(p.x + card.mesh.scale.x * 0.12, p.y - 0.04, p.z + d)
  }

  /**
   * Position the camera and cards for this frame.
   * @param mouse  pointer in -1..1
   * @param shift  lens shift in CSS px moving the space's centre onto its window's centre
   * @param peekFraction the window's size as a fraction of the view; smaller windows peek from further back
   */
  update(dt: number, mouse: THREE.Vector2, w: number, h: number, shiftX: number, shiftY: number, peekFraction: number) {
    const L = this.layout
    const e = this.enter

    // Parallax follows a smoothed pointer (timed in seconds, so 60 Hz = 120 Hz);
    // slower while peeking, so a preview drifts rather than swings.
    const tau = THREE.MathUtils.lerp(TUNING.peekParallaxSeconds, TUNING.parallaxSeconds, e)
    this.mouse.lerp(mouse, 1 - Math.exp(-dt / tau))
    this.travel += (this.travelTarget - this.travel) * (1 - Math.exp(-dt / TUNING.travelSeconds))

    // At rest the peek is still; it only follows the pointer while live (hovered).
    const lv = this.live.v
    const ax = THREE.MathUtils.lerp(L.parallaxPeek.x * lv, L.parallaxInside.x, e)
    const ay = THREE.MathUtils.lerp(L.parallaxPeek.y * lv, L.parallaxInside.y, e)
    const cam = this.tmp.lerpVectors(L.peek, L.inside, e)
    // Depth is interpolated in 1/distance, which is what apparent size follows,
    // so the cards grow in step with the window instead of all at the end.
    const dPeek = (L.peek.z - L.front) * (PEEK_REF_FRACTION / Math.max(peekFraction, 0.05)) * (1 - TUNING.peekDolly * lv)
    const dIn = L.inside.z - L.front
    cam.z = L.front + 1 / THREE.MathUtils.lerp(1 / dPeek, 1 / dIn, e)
    cam.addScaledVector(L.travelDir, this.travel * e)
    cam.x += this.mouse.x * ax
    cam.y += this.mouse.y * ay
    const f = this.focusMix.step(dt)
    if (f !== 0) {
      const fx = this.focus.x + this.mouse.x * 0.08
      const fy = this.focus.y + this.mouse.y * 0.06
      cam.set(THREE.MathUtils.lerp(cam.x, fx, f), THREE.MathUtils.lerp(cam.y, fy, f), THREE.MathUtils.lerp(cam.z, this.focus.z, f))
    }
    const k = this.emergeMix.step(dt)
    if (k > 0 && this.selected >= 0) {
      // Start close enough that the picture overfills the screen, then pull back.
      const p = this.cards[this.selected]!.home.position
      const near = (this.focus.z - p.z) * 0.35
      cam.set(THREE.MathUtils.lerp(cam.x, p.x, k), THREE.MathUtils.lerp(cam.y, p.y, k), THREE.MathUtils.lerp(cam.z, p.z + near, k))
    }
    this.camera.position.copy(cam)
    if (shiftX !== 0 || shiftY !== 0) this.camera.setViewOffset(w, h, -shiftX, -shiftY, w, h)
    else this.camera.clearViewOffset() // exactly the inside projection
    this.camera.updateProjectionMatrix()

    // Fog and near fade are measured from where the camera *would be* inside,
    // so the peek shows the same cards you meet on entering.
    const insideZ = L.inside.z + L.travelDir.z * this.travel

    // Cards: staggered fade-in, drifting forward from slightly behind.
    const n = this.cards.length
    const stagger = 0.12
    this.cards.forEach((c, i) => {
      const r = THREE.MathUtils.clamp(this.peek.v * (1 + stagger * (n - 1)) - stagger * i, 0, 1)
      const rs = r * r * (3 - 2 * r)
      // An opened card ignores fog, so it never fades while you read it.
      const depth = i === this.selected ? 1 : depthAlpha(insideZ - c.home.position.z, L.fog !== false)
      const a = rs * c.ready.v * depth * c.fade.v
      const l = c.lift.step(dt)
      this.alphas[i] = a
      c.uniforms.uOpacity.value = a
      c.mesh.position.z = c.home.position.z - (1 - rs) * 2.5 + l * LIFT
      c.mesh.visible = c.uniforms.uTexture.value !== null && a > 0.002
      // Hovered or opened: the pixel art resolves into the figure, a few bright pixels peeling off.
      c.resolve.target = i === this.hovered || i === this.selected ? 1 : 0
      const res = (c.uniforms.uResolve.value = c.resolve.step(dt))
      if (c.uniforms.uArt.value > 0.5 && res > 0.001 && res < 0.999) this.peel(c, res, a)
      else if (c.particles && c.uniforms.uScatter.value === 0) c.particles.points.visible = false
    })
    this.decorate?.(this.alphas, this.peek.v)
    this.fitDots(h)
    this.clock += dt
    this.frameNow.copy(this.frame)
    if (this.frameNow.w === 0) this.frameNow.w = this.camera.aspect
    this.backdrop.update(this.camera, this.peek.v, this.clock, this.frameNow)
    this.frame.set(0, 0, 1, 0) // a window lasts one frame
  }

  /**
   * Size each pixel-art card's halftone to the card as it appears on screen:
   * cells at least DOT_PX across, MIN_DOT_ROWS to DOT_ROWS rows, in DOT_STEP
   * jumps (with a little slack, so a hovering card doesn't flicker between two).
   */
  private fitDots(h: number) {
    this.camera.updateMatrixWorld()
    const pxPerUnit = this.camera.projectionMatrix.elements[5]! * (h / 2) * this.pxScale
    for (const c of this.cards) {
      if (!c.texH || c.uniforms.uArt.value < 0.5) continue
      const depth = Math.max(0.1, -this.tmp.copy(c.mesh.position).applyMatrix4(this.camera.matrixWorldInverse).z)
      const want = (c.mesh.scale.y * pxPerUnit) / depth / DOT_PX
      if (c.rows && Math.abs(want - c.rows) < DOT_STEP * 0.75) continue
      const rows = THREE.MathUtils.clamp(Math.round(want / DOT_STEP) * DOT_STEP, MIN_DOT_ROWS, DOT_ROWS)
      if (rows === c.rows) continue
      c.rows = rows
      c.uniforms.uDots.value.set(Math.round(rows * c.uniforms.uAspect.value), rows)
      c.uniforms.uDotLod.value = Math.max(0, Math.log2(c.texH / rows) - 0.5)
    }
  }

  /** Index of the card under the pointer (ndc -1..1), or -1. Faint (fogged) cards can't be clicked. */
  pick(ndc: THREE.Vector2, raycaster: THREE.Raycaster): number {
    raycaster.setFromCamera(ndc, this.camera)
    const visible = this.cards.filter((c) => c.uniforms.uOpacity.value > 0.5).map((c) => c.mesh)
    const hit = raycaster.intersectObjects(visible, false)[0]
    return hit ? (hit.object.userData.index as number) : -1
  }

  indexOf(id: string | null): number {
    return id ? this.cards.findIndex((c) => c.id === id) : -1
  }

  /** Card i's screen bounds in CSS px as of the last update(), or null if there's no such card. */
  screenRect(i: number, w: number, h: number): Rect | null {
    const card = this.cards[i]
    if (!card) return null
    this.camera.updateMatrixWorld()
    card.mesh.updateMatrixWorld()
    const r = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
    for (const [cx, cy] of CORNERS) {
      const v = this.tmp.set(cx, cy, 0).applyMatrix4(card.mesh.matrixWorld).project(this.camera)
      const x = (v.x * 0.5 + 0.5) * w
      const y = (-v.y * 0.5 + 0.5) * h
      r.x0 = Math.min(r.x0, x)
      r.x1 = Math.max(r.x1, x)
      r.y0 = Math.min(r.y0, y)
      r.y1 = Math.max(r.y1, y)
    }
    return r
  }

  /**
   * Fly card i toward the camera, call after update(). At e = 0 it rests where
   * it hangs; at e = 1 it fills the view exactly, square to the camera. On the
   * way its screen position, size and depth move evenly (depth in 1/distance,
   * which is what apparent size follows), it turns to face you, and it widens
   * from its own shape to the screen's. It stays an ordinary card in the
   * scene, so nearer cards pass in front of it and nothing swaps mid-flight.
   *
   * Returns the card's shape this frame and its height as a fraction of the
   * view, for drawing what it shows (see show()).
   */
  fly(i: number, e: number): { aspect: number; heightFraction: number } {
    const c = this.cards[i]!
    c.mesh.updateMatrix() // its resting pose, from position / rotation / scale
    this.camera.updateMatrixWorld()
    this.m.multiplyMatrices(this.camera.matrixWorldInverse, c.mesh.matrix).decompose(this.tmp, this.q, this.s)
    const z0 = Math.max(-this.tmp.z, FILL_DISTANCE)
    const z = 1 / THREE.MathUtils.lerp(1 / z0, 1 / FILL_DISTANCE, e)
    const sx = THREE.MathUtils.lerp(this.tmp.x / z0, 0, e)
    const sy = THREE.MathUtils.lerp(this.tmp.y / z0, 0, e)
    const aw = THREE.MathUtils.lerp(this.s.x / z0, 2 * TAN * this.camera.aspect, e)
    const ah = THREE.MathUtils.lerp(this.s.y / z0, 2 * TAN, e)
    this.q.slerp(IDENTITY, e)
    this.m.compose(this.tmp.set(sx * z, sy * z, -z), this.q, this.s.set(aw * z, ah * z, 1)).premultiply(this.camera.matrixWorld)
    c.mesh.matrixAutoUpdate = false
    c.mesh.matrix.copy(this.m)
    c.mesh.matrixWorldNeedsUpdate = true

    const u = c.uniforms
    u.uAspect.value = aw / ah
    u.uRadius.value = CARD_RADIUS * (1 - e)
    u.uOpacity.value = THREE.MathUtils.lerp(this.alphas[i] ?? 0, 1, e)
    c.mesh.visible = true
    return { aspect: aw / ah, heightFraction: ah / (2 * TAN) }
  }

  /** A flying card shows `texture` (only its `uv` corner) in place of its picture. */
  show(i: number, texture: THREE.Texture, uv: THREE.Vector2) {
    const u = this.cards[i]!.uniforms
    u.uTexture.value = texture
    u.uUvScale.value.copy(uv)
  }

  /**
   * Every card but `focus` breaks into pixels that blow away from it
   * (p: 0 = whole, 1 = gone); p back to 0 and they're whole again. Call after
   * update() (and after fly(), so the focus card's pose is this frame's).
   */
  scatter(focus: number, p: number) {
    const from = this.cards[focus]?.home.position
    this.cards.forEach((c, i) => {
      const on = p > 0 && i !== focus
      c.uniforms.uScatter.value = on ? p : 0
      if (!on) {
        if (c.particles) c.particles.points.visible = false
        return
      }
      const particles = this.particlesOf(c)
      // Away from the focused card, a little toward the camera; the break-up starts on the side facing it.
      this.push.subVectors(c.home.position, from ?? this.tmp.set(0, 0, 0))
      this.push.z = 0
      if (this.push.lengthSq() < 1e-6) this.push.set(1, 0, 0)
      this.push.normalize()
      c.uniforms.uSweep.value.set(this.push.x, this.push.y).normalize()
      this.push.z = 0.35
      c.mesh.updateMatrixWorld()
      particles.update(c.mesh.matrixWorld, c.mesh.scale.y, this.push, c.uniforms.uOpacity.value, this.pxPerUnit, 0)
    })
  }

  private particlesOf(c: Card): CardParticles {
    if (!c.particles) {
      c.particles = new CardParticles(c.uniforms, c.mesh.scale.x / c.mesh.scale.y)
      this.scene.add(c.particles.points)
    }
    return c.particles
  }

  /** A few bright pixels lift off a figure while it resolves (and settle back as it returns to pixel art). */
  private peel(c: Card, resolve: number, alpha: number) {
    c.mesh.updateMatrixWorld()
    this.push.set(0, 0, 0)
    this.particlesOf(c).update(c.mesh.matrixWorld, c.mesh.scale.y, this.push, alpha, this.pxPerUnit, resolve)
  }

  /** Card i back on its hook, showing its picture again. */
  land(i: number) {
    const c = this.cards[i]
    if (!c || c.mesh.matrixAutoUpdate) return
    c.mesh.matrixAutoUpdate = true
    c.uniforms.uTexture.value = c.restTexture
    c.uniforms.uUvScale.value.copy(ONE)
    c.uniforms.uAspect.value = c.mesh.scale.x / c.mesh.scale.y
    c.uniforms.uRadius.value = CARD_RADIUS
  }

  /** Open (fly to and turn to face) or close (index -1) a card. */
  select(index: number, instant = false) {
    if (index >= 0 && !this.cards[index]) {
      this.pendingSelect = index // not built yet (a deep link): open it once they are
      return
    }
    this.pendingSelect = null
    if (index === this.selected) return
    this.selected = index
    const d = instant ? 0 : 1
    this.cards.forEach((c, i) => {
      const isOpen = i === index
      gsap.to(c.fade, { v: index < 0 || isOpen ? 1 : 0, duration: 0.6 * d, delay: 0.02 * i * d, ease: 'power2.out' })
      gsap.to(c.mesh.rotation, { y: isOpen ? 0 : c.home.yaw, duration: 0.9 * d, ease: 'expo.out' })
    })
    if (index >= 0) this.placeFocus(this.cards[index]!)
    if (instant) this.focusMix.snap(index >= 0 ? 1 : 0)
    else this.focusMix.target = index >= 0 ? 1 : 0
  }

  /** Coming back from the opened card's page: pull the camera back out of the picture. */
  emerge() {
    if (this.selected < 0) return
    this.emergeMix.snap(1)
    this.emergeMix.target = 0
  }

  wheel(deltaY: number) {
    if (this.selected >= 0) return
    this.travelTarget = THREE.MathUtils.clamp(this.travelTarget + deltaY * 0.01, 0, this.travelMax)
  }

  /** How far the camera can travel through this space (0: everything's in view at once). */
  get travelMax(): number {
    return this.layout.travel(this.cards.length)
  }

  /** Where the camera is headed along its travel, 0..1 (scrolling and the travel bar both set it). */
  get travelFraction(): number {
    const max = this.travelMax
    return max > 0 ? THREE.MathUtils.clamp(this.travelTarget / max, 0, 1) : 0
  }

  /** Send the camera to this point of its travel, 0..1 (it eases there, like scrolling). */
  travelTo(fraction: number) {
    if (this.selected >= 0) return
    this.travelTarget = THREE.MathUtils.clamp(fraction, 0, 1) * this.travelMax
  }

  resetTravel() {
    this.travel = this.travelTarget = 0
  }

  dispose() {
    gsap.killTweensOf([this.peek, this.live])
    this.backdrop.dispose()
    for (const c of this.cards) {
      gsap.killTweensOf([c.fade, c.ready, c.mesh.rotation])
      if (c.ownsTexture) c.restTexture?.dispose() // not uTexture: a flying card is showing the engine's target
      c.mesh.material.dispose()
      c.particles?.dispose()
    }
    // Scenery from the layout's decorate() (lines and their materials).
    this.scene.traverse((o) => {
      if (o instanceof THREE.Line) {
        o.geometry.dispose()
        ;(o.material as THREE.Material).dispose()
      }
    })
  }
}

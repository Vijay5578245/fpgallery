/**
 * A card's square pixels leaving it: blown away when another card is stepped
 * into (and flying back together), or a few peeling off while it resolves on
 * hover. The points for one card, built the first time either happens. See
 * scatterChunk in shaders.ts for how a card and its particles agree on which
 * cells are flying.
 */
import * as THREE from 'three'
import { particleFragment, particleVertex } from './shaders'

/** Cells down a card; across follows the card's shape, so cells are square. */
const ROWS = 34

export interface ScatterUniforms {
  uScatter: { value: number }
  uGrid: { value: THREE.Vector2 }
  uSweep: { value: THREE.Vector2 }
}

/** The uniforms a card's own shader needs to hide the cells that have flown. */
export function scatterUniforms(): ScatterUniforms {
  return { uScatter: { value: 0 }, uGrid: { value: new THREE.Vector2(1, ROWS) }, uSweep: { value: new THREE.Vector2(1, 0) } }
}

export class CardParticles {
  readonly points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>
  readonly uniforms

  /**
   * @param card the card's uniforms: the particles share its scatter and art
   *             uniforms (so both always agree) and read its texture
   */
  constructor(
    card: ScatterUniforms & {
      uTexture: { value: THREE.Texture | null }
      uUvScale: { value: THREE.Vector2 }
      uArt: { value: number }
      uGlow: { value: THREE.Vector3 }
      uBase: { value: THREE.Vector3 }
    },
    aspect: number,
  ) {
    const cols = Math.max(1, Math.round(ROWS * aspect))
    card.uGrid.value.set(cols, ROWS)
    const n = cols * ROWS
    const cells = new Float32Array(n * 2)
    const rand = new Float32Array(n * 3)
    for (let y = 0, i = 0; y < ROWS; y++) {
      for (let x = 0; x < cols; x++, i++) {
        cells[i * 2] = x
        cells[i * 2 + 1] = y
        rand[i * 3] = Math.random()
        rand[i * 3 + 1] = Math.random()
        rand[i * 3 + 2] = Math.random()
      }
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)) // unused; the shader places each cell
    geo.setAttribute('aCell', new THREE.BufferAttribute(cells, 2))
    geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 3))

    this.uniforms = {
      uScatter: card.uScatter,
      uGrid: card.uGrid,
      uSweep: card.uSweep,
      uTexture: card.uTexture,
      uUvScale: card.uUvScale,
      uArt: card.uArt,
      uGlow: card.uGlow,
      uBase: card.uBase,
      uPeel: { value: 0 },
      uLod: { value: 0 },
      uPush: { value: new THREE.Vector3(1, 0, 0) },
      uCell: { value: 0.05 },
      uPxPerUnit: { value: 1000 },
      uOpacity: { value: 1 },
    }
    this.points = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: particleVertex,
        fragmentShader: particleFragment,
        transparent: true,
        depthWrite: false,
      }),
    )
    this.points.frustumCulled = false
    this.points.matrixAutoUpdate = false
    this.points.visible = false
  }

  /**
   * Place this frame's particles on the card's current pose.
   * @param push world direction away from the focused card (scatter)
   * @param pxPerUnit device px per world unit at distance 1 (point size)
   * @param peel the card's resolve, when peeling rather than scattering
   */
  update(cardMatrix: THREE.Matrix4, cardHeight: number, push: THREE.Vector3, opacity: number, pxPerUnit: number, peel: number) {
    const u = this.uniforms
    u.uPeel.value = peel
    this.points.matrix.copy(cardMatrix)
    this.points.matrixWorldNeedsUpdate = true
    u.uPush.value.copy(push)
    u.uCell.value = cardHeight / ROWS
    u.uOpacity.value = opacity
    u.uPxPerUnit.value = pxPerUnit
    const tex = u.uTexture.value
    const h = (tex?.image as { height?: number } | undefined)?.height ?? 512
    u.uLod.value = Math.max(0, Math.log2(h / ROWS))
    this.points.visible = true
  }

  dispose() {
    this.points.geometry.dispose()
    this.points.material.dispose()
  }
}

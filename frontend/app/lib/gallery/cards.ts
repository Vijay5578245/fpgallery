/** Textures for the cards: a concept's figure baked once into a texture the card shader turns into pixel art. */
import * as THREE from 'three'

/** Corner radius of every card, as a fraction of its width (the card shader cuts the corners). */
export const CARD_RADIUS = 0.035

/** A figure on its white paper, mipmapped so the shader can average a halftone cell in one lookup. */
export async function bakePrint(src: string): Promise<{ texture: THREE.CanvasTexture; aspect: number }> {
  const img = new Image()
  img.decoding = 'async'
  img.src = src
  await img.decode()

  const W = img.naturalWidth
  const H = img.naturalHeight
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const g = canvas.getContext('2d')!
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, W, H)
  g.drawImage(img, 0, 0, W, H)

  const texture = new THREE.CanvasTexture(canvas)
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  return { texture, aspect: W / H }
}

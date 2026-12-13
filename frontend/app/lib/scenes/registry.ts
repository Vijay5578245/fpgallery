/**
 * Scenes a concept's Markdown can place with a line `::scene <name>`.
 *
 * Every component in components/scenes/ (except the Scene*.vue building
 * blocks) is a scene, named after its file: LeastSquares.vue is
 * `least-squares`. Adding a scene is adding a file. Each loads on demand, so
 * three.js only ships to pages that need it.
 */
import type { Component } from 'vue'
import { sceneComponentOf, sceneName } from './names'

export interface SceneStep {
  /** Short label for the step bar. */
  label: string
  /** Kid-language caption. Markdown with $math$. */
  caption: string
}

// Building blocks (Scene*.vue) are left out here too, so they don't become chunks of their own.
const files = import.meta.glob<{ default: Component }>(['../../components/scenes/*.vue', '!../../components/scenes/Scene*.vue'])

export const SCENES: Record<string, () => Promise<Component>> = Object.fromEntries(
  Object.entries(files).flatMap(([path, load]) => {
    const component = sceneComponentOf(path)
    return component ? [[sceneName(component), () => load().then((m) => m.default)]] : []
  }),
)

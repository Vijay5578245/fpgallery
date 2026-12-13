/** How a scene's file name becomes the name a concept uses in `::scene <name>`. */

/** `PValueFences` → `p-value-fences`, `TDist` → `t-dist`, `CiVsPi` → `ci-vs-pi`. */
export function sceneName(componentName: string): string {
  return componentName
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
    .toLowerCase()
}

/** Files in components/scenes/ named Scene*.vue (SceneFrame, SceneSlot) are building blocks, not scenes. */
export const isBuildingBlock = (componentName: string) => componentName.startsWith('Scene')

/** `…/components/scenes/LeastSquares.vue` → `LeastSquares` (null for building blocks). */
export function sceneComponentOf(path: string): string | null {
  const m = /\/([A-Za-z0-9]+)\.vue$/.exec(path)
  return m && !isBuildingBlock(m[1]!) ? m[1]! : null
}

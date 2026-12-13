// The gallery tree, the concept files and the scenes must agree with each other.
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { ROOMS, galleryTree, placeOfConcept } from '~/lib/gallery/config'
import { isBuildingBlock, sceneName } from '~/lib/scenes/names'
import { SCENE_LINE } from '~/utils/markdown'

const CONTENT = fileURLToPath(new URL('../../content/concepts/', import.meta.url))
const SCENES_DIR = fileURLToPath(new URL('../app/components/scenes/', import.meta.url))

const files = readdirSync(CONTENT).filter((f) => f.endsWith('.md'))
const slugsOnDisk = new Set(files.map((f) => f.slice(0, -3)))
const placed = ROOMS.flatMap((r) => r.groups.flatMap((g) => g.concepts))

describe('gallery tree', () => {
  it('has unique room, group and concept ids', () => {
    const ids = (xs: { id: string }[]) => new Set(xs.map((x) => x.id)).size === xs.length
    expect(ids(ROOMS)).toBe(true)
    for (const room of ROOMS) expect(ids(room.groups)).toBe(true)
    expect(new Set(placed).size).toBe(placed.length)
  })

  it('places every concept file, and only files that exist', () => {
    expect(placed.filter((s) => !slugsOnDisk.has(s))).toEqual([])
    expect([...slugsOnDisk].filter((s) => !placed.includes(s))).toEqual([])
  })

  it('numbers concepts through each room in group order', () => {
    const room = ROOMS[0]!
    const order = room.groups.flatMap((g) => g.concepts)
    order.forEach((slug, i) => expect(placeOfConcept(slug)?.number).toBe(i + 1))
    expect(placeOfConcept('not-a-concept')).toBeNull()
  })

  it('builds a tree with unique keys', () => {
    const keys: string[] = []
    const walk = (nodes: ReturnType<typeof galleryTree>) => nodes.forEach((n) => (keys.push(n.key), walk(n.children)))
    walk(galleryTree())
    expect(new Set(keys).size).toBe(keys.length)
  })
})

describe('scenes', () => {
  const sceneFiles = readdirSync(SCENES_DIR).filter((f) => f.endsWith('.vue')).map((f) => f.slice(0, -4))
  const scenes = sceneFiles.filter((c) => !isBuildingBlock(c))
  const available = new Set(scenes.map(sceneName))

  it('names scenes after their files', () => {
    expect(sceneName('PValueFences')).toBe('p-value-fences')
    expect(sceneName('TDist')).toBe('t-dist')
    expect(sceneName('CiVsPi')).toBe('ci-vs-pi')
    expect(sceneName('FTest')).toBe('f-test')
    expect(available.size).toBe(scenes.length) // no two files share a name
  })

  it('every ::scene line in the notes names a scene that exists', () => {
    const used = files.flatMap((f) => {
      const body = readFileSync(CONTENT + f, 'utf8')
      return [...body.matchAll(new RegExp(SCENE_LINE.source, 'gm'))].map((m) => ({ file: f, name: m[1]! }))
    })
    expect(used.length).toBeGreaterThan(0)
    expect(used.filter((u) => !available.has(u.name))).toEqual([])
  })
})

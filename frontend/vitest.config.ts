// Unit tests for the pure parts of the app (routing, geometry, maths, Markdown, the gallery tree).
// The WebGL engine and scenes are checked in the browser; see README "Tests".
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: { alias: { '~': fileURLToPath(new URL('./app', import.meta.url)) } },
  test: { include: ['test/**/*.test.ts'], environment: 'node' },
})

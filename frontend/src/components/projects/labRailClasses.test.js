/**
 * The project page ticks off a guide's lab steps by watching the bench's own
 * stage rail (workspaceState.js, useRailProgress). That only works while every
 * bench draws the rail with the shared classes, so a bench that drops them
 * would silently leave its lab steps unfinished for ever.
 */
import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const labs = readdirSync(here).filter((f) => /Lab\.jsx$/.test(f))

describe('every bench draws the shared stage rail', () => {
  it('finds the benches', () => {
    expect(labs.length).toBeGreaterThanOrEqual(23)
  })

  it.each(labs)('%s marks its stages with .qrng-rail-step and .is-done', (file) => {
    const src = readFileSync(join(here, file), 'utf8')
    expect(src).toMatch(/qrng-rail-step\$\{[^}]*is-done/)
  })
})

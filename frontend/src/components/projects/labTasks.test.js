/**
 * A brief may say exactly what finishes a guide step: "done": "code:3" or
 * "done": "lab:fault-run" (lib/projectProgress.js, autoDoneSteps). A code
 * number past the end of the track, or a milestone the bench never reports,
 * is a step that can never tick, and nothing on the page would say why.
 */
import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const briefDir = join(here, '../../../../backend/content/projects')
const registry = readFileSync(join(here, 'labRegistry.js'), 'utf8')

function labSourceFor(slug) {
  const name = new RegExp(`'${slug}':\\s*(\\w+)`).exec(registry)?.[1]
  return name ? readFileSync(join(here, `${name}.jsx`), 'utf8') : null
}

const briefs = readdirSync(briefDir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(join(briefDir, f), 'utf8')))
  .filter((b) => b.steps?.some((s) => s.done))

describe('exact step completion in the briefs', () => {
  it('covers the projects that have been gone through', () => {
    expect(briefs.length).toBeGreaterThanOrEqual(2)
  })

  it.each(briefs.map((b) => [b.slug, b]))('%s names only checks and milestones that exist', (slug, brief) => {
    const lab = labSourceFor(slug)
    for (const step of brief.steps) {
      if (!step.done) continue
      const m = /^(code|lab):(.+)$/.exec(step.done)
      expect(m, `${step.title}: "${step.done}"`).not.toBeNull()
      if (m[1] === 'code') {
        const k = Number(m[2])
        expect(Number.isInteger(k) && k >= 1 && k <= brief.codeTrack.length, `${step.title}: ${step.done}`).toBe(true)
      } else {
        expect(lab, `${slug} has no lab`).not.toBeNull()
        const block = /useLabTasks\(\{([\s\S]*?)\}\)/.exec(lab)?.[1] ?? ''
        const keys = [...block.matchAll(/^\s*'?([\w-]+)'?\s*:/gm)].map((x) => x[1])
        expect(keys, `${step.title}: ${step.done}`).toContain(m[2])
      }
    }
  })
})
